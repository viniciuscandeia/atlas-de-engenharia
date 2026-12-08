---
categoria: casos-reais
slug: cloudflare-rate-limiting-janela-deslizante
titulo: "Como a Cloudflare faz rate limiting para milhões de domínios com janela deslizante aproximada"
empresa: "Cloudflare"
ano: 2017
dificuldade: senior
frequencia: media
atlas: [resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting, resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/20-cache-distribuido]
---

# Como a Cloudflare faz rate limiting para milhões de domínios com janela deslizante aproximada

## Contexto e escala

A Cloudflare é uma rede de borda (CDN e proteção) que fica na frente dos sites dos clientes. Em 2017 lançou o rate limiting para todos os planos: o cliente define uma regra que casa requisições HTTP, o sistema conta quantas o mesmo IP fez e bloqueia o cliente quando a contagem passa de um limite. Usos citados: proteção contra força bruta em login e ataques DDoS de camada 7.

Números do post de engenharia: o sistema precisa suportar "possivelmente milhões de domínios" e mais milhões de regras; já tratava "vários bilhões de requisições por dia" e mitigou ataques de até 400 mil requisições por segundo contra um único domínio, sem degradar o tráfego legítimo.

## O problema

Era preciso contar requisições por cliente, em tempo real, em milhares de servidores espalhados pelo mundo, e decidir em microssegundos se uma requisição passa. O limitador padrão do NGINX funciona bem em um único servidor, mas o tráfego de um domínio se espalha por muitos servidores. Duas restrições se somam: a contagem precisa ser compartilhada entre as máquinas de um mesmo ponto de presença (PoP), e o limite não pode adicionar latência nem virar ponto único de falha.

## Por que a solução óbvia falhou

Segundo o post, cada algoritmo simples falhava por um motivo concreto:

- **Banco central de contadores.** Resolve o compartilhamento, mas acrescenta latência a cada requisição e um ponto único de disponibilidade. A saída foi explorar o roteamento anycast: o tráfego de um IP cai quase sempre no mesmo PoP, então cada PoP pode ter seu sistema de contagem isolado. O post diz que isso resolve "quase" todo o problema de latência e melhora a disponibilidade.
- **Janela fixa.** O contador zera a cada período, então picos concentrados na virada da janela passam pelo limitador.
- **Log de timestamps.** É exato, mas guardar cada requisição exige muita memória e processamento, principalmente em janelas longas (o exemplo do post é 5.000 requisições por hora).
- **Leaky bucket (o do NGINX).** É exato e leve, mas tem dois parâmetros difíceis de calibrar (taxa média e rajada) e exige várias operações que não podem ser atômicas no memcached, que só oferecia `GET`, `SET` e `INCR`. A operação CAS existe, mas falharia com frequência sob a contenção de um ataque.

## Solução recomendada

O que a Cloudflare fez, em três peças:

**Peça 1: janela deslizante aproximada.** Cada cliente tem dois contadores: o da janela atual e o da anterior. A taxa estimada é a contagem anterior ponderada pela fração da janela anterior que ainda "cabe" na janela móvel, mais a contagem atual. Exemplo do post: limite de 50 por minuto, 18 requisições no minuto atual (iniciado 15 s atrás) e 42 no anterior: `42 × (60−15)/60 + 18 = 49,5`. Mais uma requisição no próximo segundo estouraria. A estimativa supõe taxa constante no período anterior, por isso é uma aproximação.

**Peça 2: contagem local por PoP, em um memcached particionado.** Cada contador guarda só dois números. O incremento é um único `INCR` e o cálculo da taxa é um `GET` que traz os dois contadores. Os servidores de cache de cada PoP ficam atrás de um proxy (twemproxy) com hash consistente, de modo que redimensionar o cluster move poucas chaves. O post não detalha TTL dos contadores.

**Peça 3: fora do caminho crítico.** Os incrementos rodam de forma assíncrona, sem atrasar a requisição. Quando a taxa passa do limite, grava-se uma marca ("mitigar este cliente") visível a todos os servidores do PoP, e o tratamento da requisição só consulta essa marca. Como o fim da mitigação é conhecido, cada servidor guarda esse prazo em memória e nem consulta o cache enquanto o cliente está bloqueado.

```mermaid
sequenceDiagram
    participant C as Cliente (IP)
    participant S as Servidor da borda (PoP)
    participant P as Proxy com hash consistente
    participant M as memcached do PoP

    C->>S: requisição HTTP
    S->>S: cliente em mitigação (cache local do prazo)?
    alt já mitigado
        S-->>C: bloqueia
    else passa
        S-->>C: encaminha ao site
        S-)P: INCR contador da janela atual (assíncrono)
        P->>M: INCR
        S-)P: GET janela atual e anterior (assíncrono)
        P->>M: GET
        M-->>S: contadores
        S->>S: taxa = anterior × fração restante + atual
        opt taxa maior que o limite
            S->>M: grava marca de mitigação no PoP
        end
    end
```

Observação: o diagrama marca o `GET` como assíncrono por **inferência** a partir do texto ("jobs de incremento assíncronos" e "a requisição só checa a marca"); o post não desenha a sequência.

## Resultados

Medidos no post: teste com 400 milhões de requisições de 270 mil origens distintas. Apenas 0,003% das requisições foram permitidas ou limitadas por engano; a diferença média entre a taxa real e a aproximada foi de 6%; houve 3 falsos negativos (origens cuja taxa real passava do limite em menos de 15%) e nenhum falso positivo. Em produção: bilhões de requisições por dia e mitigação de ataques de 400 mil requisições por segundo a um domínio. O post não traz latência adicionada por requisição.

## Lição reaproveitável

**Padrão:** troque exatidão por um estado minúsculo e atômico. Quando a estrutura exata exige operações compostas que seu armazenamento não faz atomicamente, procure uma aproximação que caiba em `INCR` e `GET`. Complementos: (1) escolha o escopo da contagem pela topologia de roteamento (aqui, um sistema isolado por PoP em vez de um global); (2) tire a escrita do caminho crítico; (3) cacheie a decisão de bloqueio localmente, já que o prazo do bloqueio é conhecido.

**Quando aplicar:** limites por chave em muitos nós, com tolerância a pequenos erros, em que latência e disponibilidade importam mais que exatidão (APIs públicas, anti-abuso, login).

**Quando não aplicar:** cobrança ou cotas contratuais em que cada requisição conta e o erro tem custo financeiro; tráfego sem afinidade de roteamento (sem anycast ou hash por cliente, o mesmo cliente bate em PoPs diferentes e cada contagem vê só uma fração, cabendo então um contador compartilhado, o que é **inferência** minha). A aproximação também erra mais quando o tráfego da janela anterior foi muito irregular.

## Como usar numa entrevista

Cite em: "projete um limitador de taxa", "como limitar por usuário em vários servidores", "token bucket vs janela deslizante" e "como proteger um login contra força bruta".

Frase pronta: "Para limitar em escala eu não guardaria log de requisições nem faria leaky bucket em cache sem operação atômica. A Cloudflare usa janela deslizante aproximada: dois contadores por cliente, `taxa = anterior × fração da janela + atual`, com um `INCR` e um `GET`. Testaram 400 milhões de requisições e erraram 0,003%. Eu contaria por PoP ou região, incrementaria de forma assíncrona e guardaria a decisão de bloqueio em memória local."

Aprofundamentos prováveis: o que acontece quando os contadores de nós diferentes divergem (o post aceita a aproximação); como evitar hot key de um IP atacante (cache local do bloqueio); limites globais exatos (aí cabe um contador central ou sincronização periódica entre regiões, que o post não trata).

## Ligações com o Atlas

- [Algoritmos de rate limiting](../../assuntos/resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting.md): janela fixa, deslizante, token e leaky bucket e o que cada um custa.
- [Rate limiting como proteção](../../assuntos/resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao.md): o limitador como defesa contra abuso e sobrecarga.
- [Contrato de rate limiting e quotas](../../assuntos/apis-e-contratos/18-contrato-de-rate-limiting-e-quotas.md): como expor o limite ao cliente da API.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): por que o proxy do cache move poucas chaves ao redimensionar.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): um cache particionado usado como armazenamento de contadores.
- Perguntas relacionadas: [Limitador de taxa](../system-design/02-limitador-de-taxa.md), [Consistent hashing](../conceituais/18-consistent-hashing.md).

## Referências

**Blogs**
- Cloudflare, *How we built rate limiting capable of scaling to millions of domains* (título na listagem do blog; a página foi servida em `counting-things-a-lot-of-different-things`, 2017) — https://blog.cloudflare.com/counting-things-a-lot-of-different-things/ — embasa: o problema, os algoritmos descartados, a fórmula 42×(60−15)/60+18 = 49,5, o teste de 400 milhões de requisições, memcached com twemproxy, marca de mitigação e números de escala (fonte primária da empresa). A segunda URL do pesquisador (`how-we-built-rate-limiting-capable-of-scaling-to-millions-of-domains`) retornou 404; é o mesmo post sob outro título
- Cloudflare, *Cloudflare Rate Limiting: Insight, Control, and Mitigation against Layer 7 DDoS Attacks*, 2017 — https://blog.cloudflare.com/rate-limiting/ — embasa: o produto, o bloqueio no edge e os casos de uso (força bruta em login, DDoS de camada 7, abuso de API)

**Sites/guias de referência**
- NGINX, documentação do módulo `ngx_http_limit_req_module` — https://nginx.org/en/docs/http/ngx_http_limit_req_module.html — embasa: leaky bucket com parâmetros de taxa e rajada, estado em zona de memória de uma instância e sincronização entre instâncias só no recurso comercial
