---
categoria: casos-reais
slug: facebook-live-video-edge-cache-request-coalescing
titulo: "Facebook Live: cache de borda e coalescing de requests contra thundering herd"
empresa: "Facebook"
ano: 2015
dificuldade: senior
frequencia: alta
atlas: [escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/21-cache-http, escalabilidade-e-performance/22-cdn, dominios-especializados/05-midia-e-streaming-de-audio-e-video, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, escalabilidade-e-performance/02-latencia-percentis-e-cauda]
---

# Facebook Live: cache de borda e coalescing de requests contra thundering herd

## Contexto e escala

Em dezembro de 2015, os engenheiros Federico Larumbe e Abhishek Mathur descreveram no blog de engenharia do Facebook como funcionava a transmissão de vídeo ao vivo na plataforma. O recurso começou com figuras públicas verificadas (via Live for Facebook Mentions) e foi testado com uma pequena parcela de usuários de iPhone nos EUA. O post cita figuras públicas com milhões de seguidores (o exemplo é a transmissão do ator Vin Diesel) e fala em "um milhão de espectadores" ao discutir o efeito dos requests que vazam do cache.

A entrega usa HLS: o vídeo é fatiado em segmentos de 3 segundos que o player pede em sequência por HTTP. Esse formato foi escolhido porque, nas palavras do post, é baseado em HTTP e funciona com a infraestrutura de CDN existente.

## O problema

Vídeo sob demanda é assistido em momentos diferentes, e a carga se espalha. No ao vivo, uma multidão assiste ao mesmo trecho ao mesmo tempo. Quando um segmento novo é publicado, milhares ou milhões de players pedem exatamente a mesma URL quase no mesmo instante, antes de ela estar em qualquer cache. Esse pico de requests simultâneos pelo mesmo conteúdo é o *thundering herd* (manada trovejante): se todos chegarem ao servidor que processa aquele stream, o resultado é lag, quedas e desconexões.

## Por que a solução óbvia falhou

A solução óbvia era pôr cache na frente e confiar na taxa de acerto. O Facebook usou duas camadas: um cache de borda (*edge cache*) em cada data center próximo ao usuário e um cache de origem (*origin cache*) com a mesma arquitetura; só uma falta nas duas camadas chega ao servidor do stream. Funcionou: mais de 98% dos segmentos já estavam no cache de borda perto do usuário.

Mas, segundo o post, "em nossa escala houve algum vazamento": cerca de 1,8% dos requests passavam pelo cache de borda. Com um milhão de espectadores, mesmo isso é muito. **Cálculo meu, não do post:** 1,8% de 1 milhão são cerca de 18 mil requests simultâneos pelo mesmo segmento batendo no origin. Taxa de acerto alta não protege quando o miss é sincronizado: todos os players perdem o cache no mesmo momento, pelo mesmo item, e cada um dispara sua própria busca.

## Solução recomendada

O Facebook aplicou **request coalescing** (coalescência de requests) nas duas camadas:

1. O cache de borda devolve miss para o **primeiro** request do segmento e **enfileira** os demais pedidos da mesma chave.
2. Quando o segmento chega do servidor, ele é gravado no cache e os requests enfileirados são atendidos a partir dele, como hits.
3. O cache de origem aplica o mesmo mecanismo entre vários caches de borda (o post cita bordas como Chicago e Miami): vários edges perguntando o mesmo segmento resultam em um único request ao servidor do stream.

Resultado: no máximo uma ida ao servidor por segmento em cada camada, em vez de uma por espectador que errou o cache.

```mermaid
sequenceDiagram
    participant P1 as Player 1
    participant P2 as Player 2..N
    participant E as Cache de borda
    participant O as Cache de origem
    participant S as Servidor do stream

    P1->>E: GET segmento 42
    E-->>E: miss: libera só este request
    P2->>E: GET segmento 42
    E-->>E: enfileira (mesma chave em voo)
    E->>O: GET segmento 42
    O-->>O: miss (e coalesce pedidos de outras bordas)
    O->>S: GET segmento 42
    S-->>O: segmento 42
    O-->>E: segmento 42 (guarda no cache)
    E-->>P1: segmento 42
    E-->>P2: segmento 42 (da fila, como hit)
```

**Segunda decisão do post: latência.** Para transmissões interativas e pequenas, o time queria cortar o atraso entre transmissor e espectador para dois a três segundos. Em vez de HLS, usou RTMP: conexão TCP persistente, modelo push (o servidor envia continuamente em vez de o player pedir segmentos), vídeo e áudio em streams separados, divididos em *chunks* de 4 KB intercalados na mesma conexão. A 500 Kbps de vídeo, cada chunk equivale a cerca de 64 ms de vídeo, contra 3 segundos de um segmento HLS. O post afirma que push e chunks pequenos "reduzem o atraso entre transmissor e espectador em 5x". Para isso, o time modificou o módulo nginx-rtmp e criou um proxy RTMP. O post nota que HLS é popular justamente por ser HTTP e funcionar com CDNs existentes, e que o RTMP foi escolhido para construir o melhor produto de live.

## Resultados

- Mais de 98% dos segmentos já estavam no cache de borda (antes do coalescing).
- Vazamento de cerca de 1,8% dos requests pelo cache de borda, tratado com coalescing; o post não publica a taxa final nem a carga no origin depois dele.
- RTMP com chunks de 4 KB: atraso 5x menor entre transmissor e espectador. O post não dá latência absoluta antes e depois, só a meta de 2 a 3 segundos.

## Lição reaproveitável

Padrão: **cache em camadas com coalescência de requests em cada camada** (*single-flight*, *collapsed forwarding*).

1. Para conteúdo que muita gente pede ao mesmo tempo logo após ser criado (ao vivo, lançamento, notícia de última hora), taxa de acerto não basta: o problema é o miss simultâneo. Deixe passar um request por chave e segure os outros.
2. Replique a proteção em cada camada: cada nível de cache protege o seguinte, e o total ao servidor fica proporcional ao número de segmentos, não de espectadores.
3. Escolha o protocolo conforme o objetivo: HTTP em segmentos grandes aproveita CDN e cache; push em chunks pequenos reduz atraso, mas perde o cache HTTP padrão.

**Quando aplicar:** conteúdo idêntico pedido por muitos clientes na mesma janela; origem cara ou limitada; cache HTTP em camadas.

**Quando não aplicar:** conteúdo personalizado por usuário (não há chave comum a coalescer); se o request líder falha ou demora, todos os enfileirados falham ou esperam junto, então é preciso timeout e política para o líder lento (**inferência**; o nginx, por exemplo, libera os demais ao fim de um prazo configurável).

## Como usar numa entrevista

Cite em: "projete streaming de vídeo ao vivo", "projete uma CDN", "como evitar thundering herd/cache stampede", "o que acontece quando um evento viral derruba o origin" e "HLS versus baixa latência".

Frase pronta: "Cache de borda e de origem com request coalescing: o Facebook tinha mais de 98% de acerto na borda, mas cerca de 1,8% dos requests vazavam, e com um milhão de espectadores isso derrubaria o origin. O edge passa o primeiro request e enfileira os demais pelo mesmo segmento de 3 segundos, e o cache de origem repete o truque entre as bordas."

Aprofundamentos prováveis: o que fazer se o request líder travar (timeout e retry); por que segmentos HLS são cacheáveis e RTMP não; como isso muda o orçamento de latência.

## Ligações com o Atlas

- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): coalescência em voo único, trava e lease como defesas.
- [Cache HTTP](../../assuntos/escalabilidade-e-performance/21-cache-http.md): o que torna um segmento HLS cacheável por CDN e proxies.
- [CDN](../../assuntos/escalabilidade-e-performance/22-cdn.md): borda, origem e camadas de cache.
- [Mídia e streaming de áudio e vídeo](../../assuntos/dominios-especializados/05-midia-e-streaming-de-audio-e-video.md): HLS, segmentos e latência de transmissão.
- [Entrada de tráfego e borda](../../assuntos/infraestrutura-e-runtime/22-entrada-de-trafego-e-borda.md): proxies de borda como primeira linha de proteção.
- [Latência, percentis e cauda](../../assuntos/escalabilidade-e-performance/02-latencia-percentis-e-cauda.md): por que a latência do espectador que espera na fila é a que importa.
- Perguntas relacionadas: [Streaming de vídeo](../system-design/07-video-streaming.md), [CDN](../system-design/24-cdn.md), [Cache stampede após expiração](../incidentes/04-cache-stampede-apos-expiracao.md).

## Referências

**Blogs**
- Federico Larumbe e Abhishek Mathur (Facebook), *Under the hood: Broadcasting live video to millions*, 2015 — https://engineering.fb.com/2015/12/03/ios/under-the-hood-broadcasting-live-video-to-millions/ — embasa: segmentos HLS de 3 s, edge e origin cache, 98%, vazamento de 1,8%, request coalescing, RTMP em chunks de 4 KB e redução de 5x (fonte primária da empresa)

**Sites/guias de referência**
- IETF, *RFC 8216: HTTP Live Streaming* — https://www.rfc-editor.org/rfc/rfc8216 — embasa: HLS entrega segmentos por HTTP compatível com infraestrutura de cache em larga escala; playlist de live é recarregada e o tamanho do segmento é fixado pela duração-alvo
- nginx, *ngx_http_proxy_module*, diretivas `proxy_cache_lock` — https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_cache_lock — embasa: implementação de mercado da mesma ideia (um request por vez popula uma chave nova, os demais esperam até um prazo, padrão de 5 s); referência para a ressalva do request líder lento
