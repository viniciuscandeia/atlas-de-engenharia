---
resumo: "Perguntas de entrevista técnica (system design, incidentes, orientação a objetos e conceituais) com a resposta modelo de cada uma, mais casos reais de empresas que resolveram problemas de forma criativa."
quando_ler: "ao se preparar para entrevista técnica ou ao treinar o raciocínio de projeto e de resposta a incidentes."
---
# Entrevistas técnicas

85 perguntas reais e 60 casos reais de engenharia. As perguntas foram levantadas em guias de entrevista, repositórios de perguntas e blogs de engenharia, cada uma com a resposta que um candidato sênior daria. Toda resposta tem uma **Solução recomendada** (uma escolha defendida, não um cardápio), liga para os tópicos do Atlas que aprofundam o assunto e cita só fontes abertas.

Frequência `alta`: a pergunta apareceu em 3 ou mais das fontes abertas na pesquisa. É contagem aproximada: sites de preparação se copiam entre si, e nos incidentes algumas fontes tratam o tema só de passagem. O formato de cada categoria está em [`_pesquisa/modelo-entrevista.md`](../_pesquisa/modelo-entrevista.md) e o verificador em [`_pesquisa/verificar_entrevistas.py`](../_pesquisa/verificar_entrevistas.py).

## System design (30)

Para projetar um sistema inteiro em 45 minutos: requisitos, estimativas, API, dados, arquitetura e trade-offs. Índice: [system-design/INDICE.md](system-design/INDICE.md).

| # | Pergunta | Dificuldade | Frequência |
|---|---|---|---|
| 01 | [Projete um encurtador de URL](system-design/01-encurtador-de-url.md) | pleno | alta |
| 02 | [Projete um limitador de taxa (rate limiter) de API](system-design/02-limitador-de-taxa.md) | pleno | alta |
| 03 | [Projete um feed de notícias (timeline de rede social)](system-design/03-feed-de-noticias.md) | senior | alta |
| 04 | [Projete um sistema de chat em tempo real (WhatsApp/Messenger)](system-design/04-chat-em-tempo-real.md) | senior | alta |
| 05 | [Projete um sistema de pagamentos (gateway estilo Stripe)](system-design/05-sistema-de-pagamentos.md) | senior | alta |
| 06 | [Projete um serviço de corrida por aplicativo (Uber)](system-design/06-ride-sharing.md) | senior | alta |
| 07 | [Projete uma plataforma de streaming de vídeo (YouTube/Netflix)](system-design/07-video-streaming.md) | senior | alta |
| 08 | [Projete um sistema de notificações (push, SMS, e-mail)](system-design/08-sistema-de-notificacoes.md) | pleno | alta |
| 09 | [Projete um serviço de armazenamento e sincronização de arquivos (Dropbox/Drive)](system-design/09-armazenamento-de-arquivos.md) | senior | alta |
| 10 | [Projete um autocomplete de busca (typeahead)](system-design/10-autocomplete-de-busca.md) | pleno | alta |
| 11 | [Projete um agendador de jobs distribuído](system-design/11-job-scheduler-distribuido.md) | senior | alta |
| 12 | [Projete um web crawler](system-design/12-web-crawler.md) | senior | alta |
| 13 | [Projete um cache distribuído](system-design/13-cache-distribuido.md) | senior | alta |
| 14 | [Projete uma fila de mensagens distribuída (estilo Kafka/RabbitMQ)](system-design/14-fila-de-mensagens-distribuida.md) | senior | alta |
| 15 | [Projete um banco chave-valor distribuído](system-design/15-key-value-store.md) | senior | alta |
| 16 | [Projete um sistema de coleta de métricas, monitoramento e alertas](system-design/16-metricas-e-monitoramento.md) | senior | alta |
| 17 | [Projete um serviço de top-K (itens mais vistos/vendidos por janela de tempo)](system-design/17-top-k-em-janelas-de-tempo.md) | senior | alta |
| 18 | [Projete um sistema de venda de ingressos com reserva de assentos (Ticketmaster/BookMyShow)](system-design/18-reserva-de-ingressos.md) | senior | alta |
| 19 | [Projete um editor de documentos colaborativo em tempo real (Google Docs)](system-design/19-edicao-colaborativa.md) | staff | alta |
| 20 | [Projete um leaderboard (ranking de jogadores em tempo real)](system-design/20-leaderboard-de-ranking.md) | pleno | alta |
| 21 | [Projete o checkout, os pedidos e o estoque de um e-commerce](system-design/21-ecommerce-pedidos-e-estoque.md) | senior | alta |
| 22 | [Projete um serviço de autenticação, autorização e SSO](system-design/22-autenticacao-e-sso.md) | senior | alta |
| 23 | [Projete um API gateway](system-design/23-api-gateway.md) | pleno | alta |
| 24 | [Projete uma rede de distribuição de conteúdo (CDN)](system-design/24-cdn.md) | senior | alta |
| 25 | [Projete um serviço de busca por proximidade (Yelp, amigos próximos)](system-design/25-busca-por-proximidade.md) | senior | alta |
| 26 | [Projete um agregador de cliques em anúncios](system-design/26-agregador-de-cliques-em-anuncios.md) | staff | alta |
| 27 | [Projete um sistema de transferências instantâneas e carteira digital (estilo PIX/UPI) com ledger](system-design/27-transferencias-instantaneas-e-carteira-digital.md) | senior | alta |
| 28 | [Projete comentários ao vivo e contador de curtidas em tempo real](system-design/28-comentarios-e-curtidas-ao-vivo.md) | senior | alta |
| 29 | [Projete um serviço de chat com LLM (estilo ChatGPT)](system-design/29-servico-de-chat-com-llm.md) | senior | alta |
| 30 | [Projete um gerador de IDs únicos distribuído](system-design/30-gerador-de-id-unico.md) | pleno | media |

## Incidentes e problemas cotidianos (20)

Para investigar e resolver um problema em produção: mitigação, diagnóstico, causa raiz e prevenção. Índice: [incidentes/INDICE.md](incidentes/INDICE.md).

| # | Pergunta | Dificuldade | Frequência |
|---|---|---|---|
| 01 | [A API ficou lenta em produção: como você investiga?](incidentes/01-api-lenta-em-producao.md) | pleno | alta |
| 02 | [A memória do serviço só cresce até o OOM: como você encontra o vazamento?](incidentes/02-vazamento-de-memoria-em-producao.md) | pleno | alta |
| 03 | [O pool de conexões com o banco esgotou e o serviço retorna 503: o que fazer?](incidentes/03-pool-de-conexoes-esgotado.md) | senior | alta |
| 04 | [Uma chave quente do cache expirou e o banco caiu sob carga: como evitar o cache stampede?](incidentes/04-cache-stampede-apos-expiracao.md) | senior | alta |
| 05 | [O cliente foi cobrado duas vezes: como investigar e evitar com idempotência?](incidentes/05-cobranca-duplicada-no-pagamento.md) | senior | alta |
| 06 | [Erros 502 intermitentes atrás do load balancer: como você diagnostica?](incidentes/06-erro-502-intermitente.md) | pleno | media |
| 07 | [O deploy quebrou só parte dos usuários: rollback, feature flag ou correção para frente?](incidentes/07-deploy-quebrou-parte-dos-usuarios.md) | senior | alta |
| 08 | [Os dados ficaram inconsistentes entre microsserviços: como corrigir e prevenir?](incidentes/08-dados-inconsistentes-entre-servicos.md) | senior | alta |
| 09 | [O job noturno não terminou ou rodou em duplicidade: como tornar o batch seguro para reexecutar?](incidentes/09-job-noturno-nao-terminou.md) | pleno | alta |
| 10 | [Uma chave de API foi commitada no repositório: qual é a resposta ao incidente?](incidentes/10-segredo-vazado-no-repositorio.md) | pleno | alta |
| 11 | [Uma API de terceiros ficou lenta e derrubou seu serviço: timeouts, circuit breaker e bulkhead](incidentes/11-dependencia-externa-lenta-ou-fora.md) | senior | alta |
| 12 | [Retries em várias camadas amplificaram uma falha parcial: como conter a tempestade de retries?](incidentes/12-tempestade-de-retries.md) | senior | alta |
| 13 | [Uma mudança de configuração publicada globalmente derrubou tudo: como responder e prevenir?](incidentes/13-mudanca-de-configuracao-derrubou-tudo.md) | staff | alta |
| 14 | [O banco de dados está com CPU a 100%: como você diagnostica queries e índices?](incidentes/14-banco-com-cpu-a-100-por-cento.md) | senior | media |
| 15 | [A fila está acumulando mensagens e o consumer lag cresce: como investigar?](incidentes/15-fila-acumulando-consumer-lag.md) | senior | media |
| 16 | [O cache está servindo dado velho: como investigar invalidação e TTL?](incidentes/16-cache-servindo-dado-velho.md) | pleno | media |
| 17 | [Uma migração de banco travou a tabela em produção: como alterar tabelas grandes sem downtime?](incidentes/17-migracao-de-banco-travou-tabela.md) | senior | media |
| 18 | [A latência p99 subiu mas a média não: como você investiga a cauda?](incidentes/18-latencia-p99-sobe-media-nao.md) | senior | media |
| 19 | [Usuários não veem o que acabaram de gravar por causa do atraso da réplica: como resolver?](incidentes/19-leitura-de-replica-com-dado-atrasado.md) | senior | media |
| 20 | [Um certificado TLS expirou e derrubou a API: como prevenir e responder?](incidentes/20-certificado-tls-expirado.md) | pleno | media |

## Orientação a objetos (low-level design) (15)

Para modelar classes, responsabilidades e padrões de projeto para um problema concreto. Índice: [orientacao-a-objetos/INDICE.md](orientacao-a-objetos/INDICE.md).

| # | Pergunta | Dificuldade | Frequência |
|---|---|---|---|
| 01 | [Projete as classes de um estacionamento](orientacao-a-objetos/01-estacionamento.md) | pleno | alta |
| 02 | [Projete o sistema de um elevador](orientacao-a-objetos/02-elevador.md) | pleno | alta |
| 03 | [Projete uma máquina de venda automática](orientacao-a-objetos/03-maquina-de-venda.md) | junior | alta |
| 04 | [Projete um sistema de divisão de despesas (Splitwise)](orientacao-a-objetos/04-splitwise-divisao-de-despesas.md) | senior | alta |
| 05 | [Projete um jogo da velha](orientacao-a-objetos/05-jogo-da-velha.md) | junior | alta |
| 06 | [Projete um jogo de xadrez](orientacao-a-objetos/06-xadrez.md) | senior | alta |
| 07 | [Projete um sistema de gerenciamento de biblioteca](orientacao-a-objetos/07-biblioteca.md) | pleno | alta |
| 08 | [Projete um caixa eletrônico (ATM)](orientacao-a-objetos/08-caixa-eletronico.md) | pleno | alta |
| 09 | [Projete um cache LRU](orientacao-a-objetos/09-cache-lru.md) | pleno | alta |
| 10 | [Projete um sistema de reservas de hotel](orientacao-a-objetos/10-reserva-de-hotel.md) | pleno | alta |
| 11 | [Projete um sistema de reserva de ingressos de cinema](orientacao-a-objetos/11-reserva-de-ingressos-de-cinema.md) | pleno | alta |
| 12 | [Projete um framework de logging](orientacao-a-objetos/12-logger.md) | junior | alta |
| 13 | [Projete um carrinho de compras com cupons de desconto](orientacao-a-objetos/13-carrinho-de-compras-com-cupons.md) | pleno | alta |
| 14 | [Projete um gerenciador de tarefas estilo Kanban/Trello](orientacao-a-objetos/14-gerenciador-de-tarefas-kanban.md) | pleno | alta |
| 15 | [Projete um sistema de armários de encomendas (Amazon Locker)](orientacao-a-objetos/15-armario-de-encomendas.md) | pleno | alta |

## Perguntas conceituais (20)

Para explicar um conceito de arquitetura em 30 segundos e depois em profundidade. Índice: [conceituais/INDICE.md](conceituais/INDICE.md).

| # | Pergunta | Dificuldade | Frequência |
|---|---|---|---|
| 01 | [O que é o teorema CAP (e o PACELC) e como ele afeta suas escolhas?](conceituais/01-teorema-cap-e-pacelc.md) | pleno | alta |
| 02 | [Qual a diferença entre consistência eventual e consistência forte?](conceituais/02-consistencia-eventual-vs-forte.md) | pleno | alta |
| 03 | [O que é idempotência e como garanti-la em APIs e consumidores de mensagens?](conceituais/03-idempotencia.md) | pleno | alta |
| 04 | [Quando escolher um banco SQL e quando escolher NoSQL?](conceituais/04-sql-vs-nosql.md) | junior | alta |
| 05 | [Qual a diferença entre sharding (particionamento) e replicação de banco de dados?](conceituais/05-sharding-vs-replicacao.md) | pleno | alta |
| 06 | [Quais as estratégias de cache (cache-aside, write-through, write-behind) e como invalidar o cache?](conceituais/06-estrategias-de-cache.md) | pleno | alta |
| 07 | [Monolito ou microsserviços: quais os trade-offs de cada um?](conceituais/07-monolito-vs-microsservicos.md) | pleno | alta |
| 08 | [Qual a diferença entre fila de mensagens e publish/subscribe?](conceituais/08-filas-vs-pubsub.md) | pleno | alta |
| 09 | [Como manter consistência entre serviços: saga ou two-phase commit?](conceituais/09-saga-vs-2pc.md) | senior | alta |
| 10 | [Qual a diferença entre um load balancer de camada 4 e de camada 7?](conceituais/10-balanceador-l4-vs-l7.md) | pleno | alta |
| 11 | [Qual a diferença entre autenticação e autorização, e como funcionam OAuth2 e JWT?](conceituais/11-autenticacao-vs-autorizacao-oauth2-jwt.md) | pleno | alta |
| 12 | [Qual a diferença entre locking otimista e pessimista?](conceituais/12-locking-otimista-vs-pessimista.md) | pleno | alta |
| 13 | [O que são event sourcing e CQRS, e quando vale usá-los?](conceituais/13-event-sourcing-e-cqrs.md) | senior | alta |
| 14 | [É possível garantir entrega exactly-once em mensageria?](conceituais/14-entrega-exactly-once.md) | senior | alta |
| 15 | [Quais são os níveis de isolamento de transação e que anomalias cada um evita?](conceituais/15-niveis-de-isolamento-de-transacao.md) | pleno | alta |
| 16 | [Como funcionam os índices de banco de dados e quando eles atrapalham?](conceituais/16-indices-de-banco-de-dados.md) | pleno | alta |
| 17 | [Quando usar REST, gRPC ou GraphQL?](conceituais/17-rest-vs-grpc-vs-graphql.md) | pleno | alta |
| 18 | [O que é consistent hashing e que problema ele resolve?](conceituais/18-consistent-hashing.md) | pleno | media |
| 19 | [Como funciona o padrão circuit breaker e quando usá-lo?](conceituais/19-circuit-breaker.md) | pleno | media |
| 20 | [O que é deadlock e como preveni-lo?](conceituais/20-deadlock.md) | pleno | media |

## Casos reais (60)

Problemas reais que empresas resolveram de forma criativa, contados como problema, por que a solução óbvia falhou, o que fizeram, resultados medidos e a lição reaproveitável. Cada caso cita ao menos uma fonte primária da empresa (blog de engenharia, paper ou palestra) e marca o que é inferência. Úteis para citar dentro de uma resposta de system design ou de incidente. Índice: [casos-reais/INDICE.md](casos-reais/INDICE.md).

| # | Caso | Empresa | Ano | Dificuldade |
|---|---|---|---|---|
| 01 | [Instagram: contador de likes denormalizado + memcache lease contra thundering herd](casos-reais/01-instagram-contador-likes-denormalizado-memcache-lease.md) | Instagram | 2016 | pleno |
| 02 | [LinkedIn: distribuição de likes e comentários em live video via SSE + Akka + dispatchers](casos-reais/02-linkedin-live-video-likes-push-sse-akka.md) | LinkedIn | 2020 | senior |
| 03 | [Facebook Live: cache de borda e coalescing de requests contra thundering herd](casos-reais/03-facebook-live-video-edge-cache-request-coalescing.md) | Facebook | 2015 | senior |
| 04 | [Facebook: comentários ao vivo invertendo 'read locally, write globally'](casos-reais/04-facebook-live-commenting-write-locally-read-globally.md) | Facebook | 2011 | staff |
| 05 | [Facebook: contador 'I Voted' ao vivo com chave replicada e suavização no cliente](casos-reais/05-facebook-contador-eleicao-memcache-replicado.md) | Facebook | 2008 | pleno |
| 06 | [Twitter: timelines com fanout on write em Redis e híbrido para celebridades](casos-reais/06-twitter-timeline-fanout-on-write-hibrido.md) | Twitter | 2012 | senior |
| 07 | [Discord: fanout eficiente em guilds grandes com Manifold e FastGlobal](casos-reais/07-discord-fanout-manifold-guilds-grandes.md) | Discord | 2017 | senior |
| 08 | [Discord: sessions passivas e relays para servidores com milhões de membros (Midjourney)](casos-reais/08-discord-passive-sessions-relays-midjourney.md) | Discord | 2023 | staff |
| 09 | [Discord: lista de membros ordenada com SortedSet em Rust NIF](casos-reais/09-discord-member-list-sortedset-rust-nif.md) | Discord | 2019 | senior |
| 10 | [Slack: Flannel, edge cache de aplicação para clientes e reconnect storms](casos-reais/10-slack-flannel-edge-cache-reconnect-storm.md) | Slack | 2017 | senior |
| 11 | [Slack: mensagens em tempo real com Channel Servers e consistent hash ring](casos-reais/11-slack-real-time-messaging-channel-servers-hash-ring.md) | Slack | 2023 | staff |
| 12 | [Uber: plataforma de push RAMEN (de polling para SSE e gRPC bidirecional)](casos-reais/12-uber-ramen-push-platform-sse-grpc.md) | Uber | 2020 | senior |
| 13 | [WhatsApp: mais de 2 milhões de conexões TCP em um único servidor (Erlang/FreeBSD)](casos-reais/13-whatsapp-2-milhoes-conexoes-erlang-freebsd.md) | WhatsApp | 2012 | pleno |
| 14 | [Twitch: chat com camadas Edge e Pubsub e o caso TwitchPlaysPokemon](casos-reais/14-twitch-chat-edge-pubsub-fanout.md) | Twitch | 2015 | pleno |
| 15 | [LinkedIn: reações (likes) com modelo ator-objeto-verbo e cache para posts virais](casos-reais/15-linkedin-reactions-modelo-ator-objeto-verbo-cache.md) | LinkedIn | 2019 | pleno |
| 16 | [Como o Twitter gera IDs únicos e ordenáveis com o Snowflake](casos-reais/16-twitter-snowflake-ids.md) | Twitter | 2010 | pleno |
| 17 | [Como o Instagram gera IDs e faz sharding lógico no Postgres](casos-reais/17-instagram-ids-sharding-postgres.md) | Instagram | 2012 | senior |
| 18 | [Como o Google Spanner usa relógios atômicos e GPS (TrueTime) para consistência global](casos-reais/18-google-spanner-truetime.md) | Google | 2012 | staff |
| 19 | [Como o Uber indexa o mapa com hexágonos (H3)](casos-reais/19-uber-h3-indice-hexagonal.md) | Uber | 2018 | senior |
| 20 | [Como o Facebook conta valores distintos com ~1 KB usando HyperLogLog no Presto](casos-reais/20-facebook-hyperloglog-presto.md) | Facebook | 2018 | senior |
| 21 | [Como o Reddit conta views únicas de posts com HyperLogLog](casos-reais/21-reddit-contagem-views-hyperloglog.md) | Reddit | 2018 | senior |
| 22 | [Como o Figma faz colaboração em tempo real sem OT, com servidor autoritativo](casos-reais/22-figma-multiplayer-servidor-autoritativo.md) | Figma | 2019 | staff |
| 23 | [Como a Netflix escolhe a capa de cada título para cada usuário com bandits](casos-reais/23-netflix-personalizacao-artwork.md) | Netflix | 2018 | senior |
| 24 | [Como o Dropbox reescreveu o motor de sincronização (Nucleus) em Rust](casos-reais/24-dropbox-nucleus-motor-de-sincronizacao.md) | Dropbox | 2020 | staff |
| 25 | [Como o Stripe evita cobrança duplicada com chaves de idempotência](casos-reais/25-stripe-idempotency-keys.md) | Stripe | 2017 | pleno |
| 26 | [Como a Cloudflare faz rate limiting para milhões de domínios com janela deslizante aproximada](casos-reais/26-cloudflare-rate-limiting-janela-deslizante.md) | Cloudflare | 2017 | senior |
| 27 | [Como o Google Maglev balanceia carga em software com hashing consistente](casos-reais/27-google-maglev-hash-consistente.md) | Google | 2016 | staff |
| 28 | [Como o Discord armazena trilhões de mensagens](casos-reais/28-discord-trilhoes-de-mensagens.md) | Discord | 2023 | senior |
| 29 | [Como o Figma fez sharding horizontal do Postgres](casos-reais/29-figma-sharding-horizontal-postgres.md) | Figma | 2024 | staff |
| 30 | [Sharding do Postgres no Notion com 480 shards lógicos](casos-reais/30-notion-sharding-postgres.md) | Notion | 2021 | senior |
| 31 | [Slack migra o MySQL para o Vitess](casos-reais/31-slack-migracao-para-vitess.md) | Slack | 2020 | senior |
| 32 | [Schemaless: datastore do Uber sobre MySQL](casos-reais/32-uber-schemaless-mysql.md) | Uber | 2016 | staff |
| 33 | [Por que o Uber trocou Postgres por MySQL](casos-reais/33-uber-postgres-para-mysql.md) | Uber | 2016 | senior |
| 34 | [Magic Pocket: o Dropbox sai da nuvem](casos-reais/34-dropbox-magic-pocket.md) | Dropbox | 2016 | staff |
| 35 | [gh-ost: migração de schema online sem triggers](casos-reais/35-github-gh-ost-migracao-de-schema.md) | GitHub | 2016 | senior |
| 36 | [Migrações online no Stripe com dual-write](casos-reais/36-stripe-migracao-online-de-dados.md) | Stripe | 2017 | senior |
| 37 | [Mover lojas entre shards sem downtime na Shopify](casos-reais/37-shopify-balanceamento-de-shards.md) | Shopify | 2021 | senior |
| 38 | [TAO: o armazenamento de grafo do Facebook](casos-reais/38-facebook-tao-grafo-social.md) | Facebook | 2013 | staff |
| 39 | [Dynamo: KV sempre disponível da Amazon](casos-reais/39-amazon-dynamo.md) | Amazon | 2007 | staff |
| 40 | [OpenAI escala PostgreSQL para 800 milhões de usuários](casos-reais/40-openai-escalando-postgresql.md) | OpenAI | 2026 | staff |
| 41 | [f4: armazenamento de blobs mornos do Facebook](casos-reais/41-facebook-f4-armazenamento-warm.md) | Facebook | 2014 | staff |
| 42 | [Escalando o memcache no Facebook](casos-reais/42-facebook-memcache-em-escala.md) | Facebook | 2013 | staff |
| 43 | [Haystack: armazenamento de fotos do Facebook](casos-reais/43-facebook-haystack-fotos.md) | Facebook | 2010 | senior |
| 44 | [Quicksilver v2: KV global da Cloudflare](casos-reais/44-cloudflare-quicksilver-v2.md) | Cloudflare | 2025 | staff |
| 45 | [Espresso: document store distribuído do LinkedIn](casos-reais/45-linkedin-espresso.md) | LinkedIn | 2015 | senior |
| 46 | [Cloudflare: regex com backtracking derruba o edge inteiro e rollout em etapas](casos-reais/46-cloudflare-regex-backtracking-waf-2019.md) | Cloudflare | 2019 | pleno |
| 47 | [Cloudflare Pingora: substituir NGINX por proxy multithread em Rust para reaproveitar conexões](casos-reais/47-cloudflare-pingora-proxy-rust-pool-compartilhado.md) | Cloudflare | 2022 | staff |
| 48 | [Discord: eliminar picos de latência do GC portando Read States de Go para Rust](casos-reais/48-discord-read-states-go-para-rust-gc.md) | Discord | 2020 | pleno |
| 49 | [Meta Katran: load balancer L4 em XDP/eBPF que roda junto dos backends](casos-reais/49-meta-katran-l4-load-balancer-xdp-ebpf.md) | Meta (Facebook) | 2018 | staff |
| 50 | [Meta: comando de manutenção derruba o backbone e o DNS some da internet](casos-reais/50-meta-outage-2021-bgp-dns-backbone.md) | Meta (Facebook) | 2021 | senior |
| 51 | [AWS S3 us-east-1 2017: input errado remove capacidade e acelera o particionamento em células](casos-reais/51-aws-s3-outage-2017-comando-e-celulas.md) | Amazon (AWS) | 2017 | pleno |
| 52 | [AWS: shuffle sharding para isolar clientes ruidosos (Route 53)](casos-reais/52-aws-shuffle-sharding-isolamento-multitenant.md) | Amazon (AWS) | 2019 | senior |
| 53 | [AWS: timeouts, retries e backoff com jitter sem amplificar a sobrecarga](casos-reais/53-aws-timeouts-retries-backoff-jitter.md) | Amazon (AWS) | 2019 | pleno |
| 54 | [AWS: estabilidade estática com AZs, separando control plane de data plane](casos-reais/54-aws-static-stability-zonas-de-disponibilidade.md) | Amazon (AWS) | 2019 | staff |
| 55 | [GitHub: failover de MySQL em 10-13s com orchestrator/raft, Consul e proxy HAProxy](casos-reais/55-github-mysql-ha-orchestrator-raft-consul.md) | GitHub | 2018 | senior |
| 56 | [Google SRE: sobrecarga com throttling no cliente, criticidade e retry budgets](casos-reais/56-google-sre-handling-overload-throttling-criticidade.md) | Google | 2017 | senior |
| 57 | [Google SRE: falhas em cascata, load shedding e degradação graciosa](casos-reais/57-google-sre-cascading-failures-load-shedding.md) | Google | 2017 | staff |
| 58 | [Slack: migração para arquitetura celular após falha cinzenta de rede entre AZs](casos-reais/58-slack-arquitetura-celular-az-gray-failure.md) | Slack | 2023 | staff |
| 59 | [Uber Ringpop: sharding de aplicação com gossip SWIM e consistent hashing](casos-reais/59-uber-ringpop-gossip-consistent-hashing.md) | Uber | 2016 | senior |
| 60 | [Stack Overflow: escalar com poucos servidores, cache L1/L2 e monolito multi-tenant](casos-reais/60-stackoverflow-arquitetura-poucos-servidores.md) | Stack Overflow | 2016 | pleno |
