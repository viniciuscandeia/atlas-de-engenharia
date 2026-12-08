---
categoria: casos-reais
slug: uber-ramen-push-platform-sse-grpc
titulo: "Uber: plataforma de push RAMEN (de polling para SSE e gRPC bidirecional)"
empresa: "Uber"
ano: 2020
dificuldade: senior
frequencia: alta
atlas: [apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, integracao-e-legado/10-polling-e-sincronizacao-incremental, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app]
---

# Uber: plataforma de push RAMEN (de polling para SSE e gRPC bidirecional)

## Contexto e escala

O app do Uber precisa manter motorista, passageiro e backend sincronizados enquanto uma corrida avança: oferta de viagem, tempo de chegada, linha da rota, motoristas por perto. Os posts de engenharia da empresa (Uday Kiran Medisetty e Anirudh Raja, 2020, e um segundo post sobre a geração em gRPC) descrevem a plataforma RAMEN (Realtime Asynchronous MEssaging Network), que substituiu o polling por push.

Números do primeiro post: no auge do polling, **80% das requisições ao API gateway eram chamadas de polling**. A primeira geração do RAMEN, em Node.js, chegou a empurrar mais de 70 mil mensagens por segundo para três tipos de app, com até 600 mil conexões simultâneas. A geração seguinte operou com **mais de 1,5 milhão de conexões simultâneas e mais de 250 mil mensagens por segundo**, com 99,99% de confiabilidade do lado do servidor, atendendo mais de dez tipos de aplicativo em iOS, Android e Web.

## O problema

O app consultava o backend de tempos em tempos (polling). O post lista os efeitos:

- Carga alta no servidor, e qualquer bug na frequência de polling vira degradação do backend.
- Bateria, lentidão do app e congestionamento de rede, piores em redes 2G/3G, onde cada tentativa é repetida várias vezes.
- Crescimento desordenado de APIs: a cada feature, o time sobrecarregava uma API de polling existente ou criava outra; no auge o app consultava dezenas de APIs, que viraram "APIs de payload fatiado" difíceis de manter.
- Partida a frio: ao abrir o app, todas as features pediam o estado ao mesmo tempo, as chamadas competiam, e sem prioridade o tempo de carga crescia, pior com rede ruim.

## Por que a solução óbvia falhou

A solução óbvia era continuar com polling e ajustar frequências. O post explica por que não escalava: com mais features dinâmicas em tempo real, cada uma somava carga ao backend, e a frequência certa depende da taxa de mudança do dado, que varia de segundos a horas dentro do mesmo app. Polling rápido é desperdício quando nada mudou; polling lento deixa o app desatualizado.

Para o push em si, o post descreve as opções de protocolo em 2015: HTTP/1.1 com long polling, WebSockets ou Server-Sent Events (SSE). Escolheram SSE por segurança, suporte nos SDKs móveis, impacto no tamanho do binário e simplicidade sobre a pilha HTTP + JSON que o Uber já operava. O preço: SSE é unidirecional (servidor para app). Para garantir entrega pelo menos uma vez, foi preciso construir confirmação e retentativa por cima. E, com o tempo, essa escolha mostrou limites (seção seguinte).

## Solução recomendada

O que o Uber fez, em duas gerações do protocolo sobre a mesma arquitetura:

**Decidir o que e quando empurrar.** O **Fireball** é o microsserviço que decide quando empurrar: escuta eventos do sistema (ação do usuário, abertura do app, timer, evento de negócio, entrada ou saída de região) e, por configuração, determina quais mensagens vão a quais usuários. O **API gateway** decide o que empurrar: chama os serviços de domínio e monta o payload. A mesma lógica de negócio serve a chamada de pull e o push (um middleware "Push" intercepta a resposta de uma API de pull e a encaminha ao sistema de entrega), o que permitiu migrar endpoints de polling sem reescrevê-los.

**Metadados por mensagem.** Prioridade em três faixas (alta, média, baixa; ao conectar, as mensagens entram no socket em ordem decrescente de prioridade), TTL de poucos segundos a 30 minutos (o sistema persiste e retenta até expirar) e deduplicação (para a maioria dos casos basta a mensagem mais recente de cada tipo).

**Protocolo SSE com resumo por número de sequência.** Na primeira geração, o cliente abre a conexão com sequência 0 e o servidor responde `text/event-stream` e envia as pendências com números de sequência incrementais. Se a mensagem 3 não chegou, a conexão caiu ou expirou; o cliente reconecta informando o maior número que viu (2), e o servidor reenvia a partir do 3. Reconectar com número maior também confirma as anteriores, que o servidor então descarta. Para quem fica conectado por minutos, o app chama `/ramen/ack?seq=N` a cada 30 segundos. O servidor faz a maior parte da contabilidade; o cliente é simples, o que permitiu clientes em várias linguagens rapidamente.

**Sharding de conexões.** A primeira geração (Node.js) usava o Ringpop, framework próprio de sharding por hash consistente descentralizado, com sharding por UUID do usuário e Redis como persistência. Ele deixou de escalar: a convergência da associação por gossip piora com o tamanho do anel, e os workers single-thread de Node.js sofriam atraso no event loop, atrasando a convergência, o que gerava topologia inconsistente, perda de mensagem, timeouts e erros. No início de 2017 o servidor foi refeito com Netty, ZooKeeper, Apache Helix, Redis e Cassandra: a topologia passou a ser **centralizada** (Helix sobre ZooKeeper, com controladores dedicados e um front-end Streamgate que roteia cada requisição ao worker dono do shard), o Cassandra dá durabilidade com replicação entre regiões, e o Redis serve de cache de capacidade sobre o Cassandra para evitar thundering herd em deploys e failovers.

**Segunda geração, gRPC.** Iniciada no fim de 2019. A motivação (segundo post): o estado de entrega de uma mensagem era desconhecido por até 30 s (acks em lote a cada 30 s), SSE é texto (binário exigiria base64), heartbeats dividem o stream com mensagens (uma mensagem grande em rede lenta atrasa o heartbeat e derruba a conexão) e cada plataforma tinha um parser manual. O novo protocolo é um único RPC bidirecional em proto3: o servidor empurra mensagens e o cliente devolve **acks imediatos no mesmo stream**; heartbeats a cada 5 s; mensagens de controle. O backend Streamgate foi mantido (a mudança é na fachada, o que permite rollback), com proxy gRPC e roteamento sticky por ID de usuário, e há ferramenta de fallback rápido para o stack SSE em caso de falha do gRPC.

```mermaid
sequenceDiagram
    participant E as Evento de negócio
    participant F as Fireball (quando empurrar)
    participant G as API gateway (o que empurrar)
    participant S as Streamgate (dono do shard do usuário)
    participant A as App

    E->>F: motorista aceita oferta
    F->>G: gera payload (mesma lógica do pull)
    G->>S: mensagem com prioridade, TTL, dedup
    Note over S: persiste (Cassandra, cache Redis)
    A->>S: conecta (seq=0 ou último seq visto)
    S-->>A: pendências em ordem de prioridade, seq incremental
    A->>S: ack (gRPC: imediato no mesmo stream; SSE: /ramen/ack a cada 30 s)
    Note over A,S: queda: reconecta com último seq e o servidor reenvia o resto
```

## Resultados

Citados nas fontes:

- Primeiro post: mais de 1,5 milhão de conexões simultâneas, mais de 250 mil mensagens/s e 99,99% de confiabilidade do lado do servidor (a geração Node.js tinha chegado a 600 mil conexões e 70 mil mensagens/s).
- Segundo post (gRPC): latência de conexão **p95 melhorou em no mínimo 45%**; taxa de sucesso de push subiu em no mínimo 1 a 2% em todos os apps, com mais mensagens por sessão em média; acks em tempo real permitem medir RTT; uma só implementação para todos os clientes.
- O 45% é do protocolo gRPC; o post discute QUIC (experimentos anteriores deram 10 a 30% de melhoria em latências de cauda no tráfego HTTPS), mas **não atribui o 45% ao QUIC**. Não atribua o número ao QUIC numa entrevista.
- Sem número nas fontes: queda do volume de polling depois do push (o 80% é o estado antes) e efeito sobre a bateria.

## Lição reaproveitável

Padrão: **trocar polling por push com entrega confiável sobre um canal simples, em que o servidor guarda o estado e o cliente só reconecta com o "último que vi".**

1. Separe decidir (quando), montar (o quê) e entregar (como). Isso deixou o Uber trocar SSE por gRPC sem mexer no resto.
2. Entrega "pelo menos uma vez" = número de sequência + ack + retomada na reconexão + TTL + dedup. Na prática o consumidor precisa tolerar duplicata.
3. Prioridade e TTL por mensagem: em canal único e rede ruim, nem toda mensagem merece a mesma banda nem a mesma persistência.
4. Reaproveite a lógica de payload do pull no push para migrar aos poucos.

**Quando aplicar:** muitos clientes móveis, dados que mudam em ritmos muito diferentes, necessidade de entrega confiável e baixa latência.

**Quando não aplicar:** dado que muda raramente e tolera atraso (polling com cache ou conditional GET basta e é mais simples de operar), ou quando você não pode manter milhões de conexões longas. O push traz custos próprios (conexões abertas, tempestade de reconexão em deploy, estado por usuário no servidor). Se a ordem total e a entrega exata-uma-vez forem exigidas, esse protocolo não basta: ele garante pelo menos uma vez.

## Como usar numa entrevista

Cite em: "projete notificações em tempo real / atualização ao vivo de um app de corrida ou entrega", "polling versus long polling versus WebSocket versus SSE", "como garantir entrega e retomar depois de queda de conexão", "como fazer shard de conexões persistentes".

Frase pronta: "O Uber chegou a ter 80% das requisições do gateway em polling. Passaram a empurrar por uma conexão longa, SSE na primeira geração, com número de sequência por mensagem: o cliente reconecta dizendo o último que viu e o servidor reenvia o resto, com TTL e prioridade por mensagem. Depois migraram para gRPC bidirecional, com ack imediato no mesmo stream, e a latência p95 de conexão caiu pelo menos 45%. Eu faria igual: sequência, ack, retomada e dedup no consumidor."

Aprofundamentos prováveis: por que SSE e não WebSocket (simplicidade sobre HTTP, suporte nos SDKs); por que sair do gossip descentralizado para topologia central; como lidar com cliente lento (head-of-line blocking continua um limite listado no segundo post).

## Ligações com o Atlas

- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): escolha de transporte, retomada, entrega e escala de conexões.
- [Polling e sincronização incremental](../../assuntos/integracao-e-legado/10-polling-e-sincronizacao-incremental.md): o custo do polling e as alternativas.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): sharding de conexões por usuário.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): o Redis do Uber como cache de capacidade contra thundering herd em failover.
- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): a reconexão com backoff exponencial do cliente móvel.
- [Notificações push, SMS e in-app](../../assuntos/componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app.md): o push como componente de produto, entrega e preferências.
- [A ilusão do exactly-once](../../assuntos/sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md): por que "pelo menos uma vez" mais deduplicação é o que existe na prática.
- Perguntas relacionadas: [Chat em tempo real](../system-design/04-chat-em-tempo-real.md), [Sistema de notificações](../system-design/08-sistema-de-notificacoes.md).

## Referências

**Artigos/papers**
- WHATWG, *HTML Living Standard: Server-sent events* — https://html.spec.whatwg.org/multipage/server-sent-events.html — embasa: SSE é unidirecional (`text/event-stream`, UTF-8), cabeçalho `Last-Event-ID` e campo `id` para retomada, e `retry` para o tempo de reconexão (o mecanismo que o RAMEN reimplementou com número de sequência próprio)

**Blogs**
- Uday Kiran Medisetty e Anirudh Raja (Uber), *Uber's Real-Time Push Platform* (post original de engenharia, aberto pela cópia do Internet Archive de eng.uber.com) — https://web.archive.org/web/2020/https://eng.uber.com/real-time-push-platform/ — embasa: 80% de polling, Fireball, gateway, protocolo SSE com sequência e ack, Ringpop, Helix e ZooKeeper, 1,5 milhão de conexões e 250 mil mensagens/s (fonte primária da empresa; o endereço uber.com/en/blog/real-time-push-platform/ não pôde ser aberto aqui)
- Uber Engineering, *Uber's Next Gen Push Platform on gRPC* — https://www.uber.com/en/blog/ubers-next-gen-push-platform-on-grpc/ — embasa: limites do SSE, protocolo gRPC bidirecional, acks em tempo real, p95 de conexão 45% menor, aprendizados e limites da v1 (fonte primária da empresa)

**Sites/guias de referência**
- gRPC, *Core concepts, architecture and lifecycle* — https://grpc.io/docs/what-is-grpc/core-concepts/ — embasa: RPC com streaming bidirecional (dois streams independentes, ordem preservada) e deadlines
