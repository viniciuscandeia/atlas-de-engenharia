---
categoria: casos-reais
slug: linkedin-live-video-likes-push-sse-akka
titulo: "LinkedIn: distribuição de likes e comentários em live video via SSE + Akka + dispatchers"
empresa: "LinkedIn"
ano: 2020
dificuldade: senior
frequencia: alta
atlas: [apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, concorrencia-e-estado/04-modelos-de-concorrencia, resiliencia-e-tolerancia-a-falhas/18-arquitetura-multi-regiao]
---

# LinkedIn: distribuição de likes e comentários em live video via SSE + Akka + dispatchers

## Contexto e escala

O LinkedIn, rede profissional, oferece transmissões de vídeo ao vivo em que espectadores curtem e comentam em tempo real e todos os outros veem o efeito na hora. Akhilesh Gupta, líder técnico da infraestrutura de entrega em tempo real do LinkedIn, apresentou o desenho na QCon London (publicado pelo InfoQ em março de 2020).

Números dados na palestra: cerca de 100 likes por segundo publicados em um vídeo com 10 mil espectadores simultâneos, o que dá cerca de 1 milhão de likes por segundo a entregar (100 × 10.000). Em teste, uma máquina de frontend segurou cerca de 100 mil conexões abertas. O orador citou eventos maiores (uma semifinal de críquete com mais de 25 milhões de espectadores simultâneos); os números de audiência dele variam ao longo da fala, por isso este texto usa só os do exemplo acima. A infraestrutura é multi-datacenter.

## O problema

Cada like, comentário, indicador de digitação ou recibo de leitura precisa chegar a todos os clientes interessados em milissegundos, sem que o cliente pergunte. O desafio é duplo: o fanout multiplica a carga (1 evento publicado vira N entregas) e as conexões ficam abertas por muito tempo, então o servidor precisa de memória e de um modelo de concorrência baratos por conexão.

## Por que a solução óbvia falhou

A palestra descreve, em vez de um fracasso histórico, as alternativas que o desenho foi descartando:

- **Broadcast cego** (mandar cada like a todos os frontends): desperdício, sobretudo em vídeos pequenos. Daí a tabela de assinaturas por vídeo.
- **Um único dispatcher** (o serviço que recebe o like e o encaminha): virou gargalo e foi escalado horizontalmente.
- **Assinaturas replicadas entre datacenters**: rejeitadas em favor de publicar o evento nos datacenters pares; cada datacenter guarda só suas próprias assinaturas.
- **Kafka como canal até o frontend**: daria durabilidade mais forte, mas cada frontend teria de consumir todos os tópicos de vídeo ao vivo; os frontends deixariam de escalar horizontalmente e o sistema perderia velocidade.
- **WebSockets**: o orador menciona que às vezes são bloqueados por firewalls; SSE é uma requisição HTTP comum e, segundo ele, nunca se viu falhar na prática.

Polling não é discutido na palestra. **Inferência:** com 10 mil espectadores perguntando de poucos em poucos segundos, o custo seria dominado por respostas vazias, enquanto o push só gasta rede quando há evento.

## Solução recomendada

O que o LinkedIn construiu, segundo a palestra:

1. **Canal:** o cliente abre um HTTP GET longo com `Accept: text/event-stream`; o servidor responde 200 e mantém a conexão aberta, enviando eventos por *Server-Sent Events* (SSE). Navegadores usam a API EventSource; os apps móveis, bibliotecas leves equivalentes.
2. **Conexões:** controladores do framework Play aceitam a conexão e a convertem em stream; cada conexão ganha um **ator Akka** que guarda o estado e escreve os eventos nela. Um ator supervisor faz o broadcast aos filhos.
3. **Tabela de assinaturas em memória no frontend:** conexão → vídeos que ela assiste. É local e acompanha a vida da máquina.
4. **Dispatchers sem estado de assinatura:** recebem o like do backend por HTTP e o encaminham só aos frontends que têm assinantes. As assinaturas ficam num **armazenamento chave-valor compartilhado** (o palestrante não nomeia o do LinkedIn); assim, se um dispatcher cai, nada se perde. Cada dispatcher aguenta cerca de 5 mil eventos/s; 10 dispatchers dão cerca de 50 mil likes/s de entrada no frontend.
5. **Multi-datacenter:** o evento publicado vai aos dispatchers de todos os datacenters pares; cada um consulta suas assinaturas locais.
6. **Semântica fire-and-forget:** o frontend não espera confirmação do cliente, então um cliente lento não trava o envio. O LinkedIn não oferece garantia estrita de entrega: mede a taxa de descarte e corrige quando ela piora.

```mermaid
flowchart LR
    B["Backend de likes"] -->|HTTP| D["Dispatchers sem estado"]
    D <-->|assinaturas por vídeo| KV[("Armazenamento chave-valor")]
    D -->|só frontends com assinantes| F1["Frontend 1: ator por conexão"]
    D -->|só frontends com assinantes| F2["Frontend 2: ator por conexão"]
    D -->|publica nos pares| DP["Dispatchers de outros datacenters"]
    F1 -- SSE --> C1["Cliente A"]
    F1 -- SSE --> C2["Cliente B"]
    F2 -- SSE --> C3["Cliente C"]
    C1 -. registra assinatura do vídeo .-> F1
    F1 -. repassa assinatura .-> D
```

A mesma plataforma serve comentários, indicador de digitação, recibos de leitura, mensagens instantâneas e presença (online/offline, construída sobre os eventos de ciclo de vida da conexão).

## Resultados

- Latência de ponta a ponta de 75 ms no p90, medida do momento em que o dispatcher publica até o envio pela conexão do cliente.
- Cerca de 100 mil conexões por máquina de frontend em teste.
- Cerca de 5 mil eventos/s por dispatcher.
- A palestra não traz número de taxa de descarte; só diz que ela é medida.

## Lição reaproveitável

Padrão: **push por conexão longa + tabela de assinaturas + dispatchers escaláveis, com entrega "melhor esforço"**.

1. Separe quem *sabe quem quer o quê* (assinaturas) de quem *entrega* (frontends com as conexões). Isso permite escalar cada camada de forma independente.
2. Prefira o transporte mais simples que cobre o caso: para fluxo só do servidor para o cliente, SSE é HTTP puro e o navegador reconecta sozinho.
3. Troque garantia por vazão onde o dado é perecível: um like perdido não importa, e esperar ACK de cliente lento custa mais que o erro.

**Quando aplicar:** eventos efêmeros, muitos leitores por evento, só servidor→cliente (likes, comentários, presença, placar).

**Quando não aplicar:** o evento precisa ser entregue com garantia e na ordem (pagamento, mensagem que não pode sumir): nesse caso é preciso confirmação, log durável e retomada por offset. Se o cliente também precisa enviar muito pelo mesmo canal, WebSocket pode ser melhor (o LinkedIn não discute esse caso).

## Como usar numa entrevista

Cite em: "projete curtidas e comentários ao vivo", "live streaming com chat", "notificações em tempo real", "como escalar milhões de conexões abertas" e "push versus polling".

Frase pronta: "Para likes ao vivo eu uso SSE: o LinkedIn chega a cerca de 1 milhão de likes por segundo com 10 mil espectadores usando um ator por conexão, uma tabela de assinaturas por vídeo e dispatchers que só mandam o evento aos frontends interessados. Entrega é fire-and-forget, porque um like perdido é barato e esperar cliente lento não é."

Aprofundamentos prováveis: por que não WebSocket ou Kafka até o frontend; o que acontece quando um frontend cai (assinaturas locais somem e o cliente reconecta; **inferência** a partir do ciclo de reconexão do SSE); como evitar que um cliente lento acumule buffer.

## Ligações com o Atlas

- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): escolha entre SSE, WebSocket e polling, ciclo de vida da conexão e clientes lentos.
- [Filas versus logs de eventos](../../assuntos/mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos.md): por que um log durável até o frontend não servia aqui.
- [Semânticas de entrega e confirmação](../../assuntos/mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao.md): o que significa abrir mão de garantia (no máximo uma vez).
- [Back-pressure e controle de fluxo](../../assuntos/mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo.md): proteger o envio de clientes lentos.
- [Modelos de concorrência](../../assuntos/concorrencia-e-estado/04-modelos-de-concorrencia.md): atores como alternativa a threads e locks para estado por conexão.
- [Arquitetura multi-região](../../assuntos/resiliencia-e-tolerancia-a-falhas/18-arquitetura-multi-regiao.md): publicar nos pares em vez de replicar assinaturas.
- Perguntas relacionadas: [Comentários e curtidas ao vivo](../system-design/28-comentarios-e-curtidas-ao-vivo.md), [Chat em tempo real](../system-design/04-chat-em-tempo-real.md).

## Referências

**Artigos/papers**
- Akhilesh Gupta (LinkedIn), palestra sobre a entrega em tempo real do LinkedIn com Play e Akka, QCon London (InfoQ) — https://www.infoq.com/presentations/linkedin-play-akka-distributed-systems — embasa: escala (100 likes/s, 10 mil espectadores, 100 mil conexões, 5 mil eventos/s, p90 de 75 ms), arquitetura e alternativas descartadas (fonte primária da empresa)

**Sites/guias de referência**
- WHATWG, *HTML Living Standard*, seção Server-sent events — https://html.spec.whatwg.org/multipage/server-sent-events.html — embasa: SSE é fluxo só do servidor para a página sobre HTTP, com reconexão automática e `Last-Event-ID`
- Akka, *Introduction to Akka* — https://doc.akka.io/libraries/akka-core/current/typed/guide/introduction.html — embasa: o modelo de atores permite comportamento concorrente sem travas ou átomos de baixo nível
