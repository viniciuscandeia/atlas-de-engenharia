---
resumo: "60 casos reais de engenharia: problemas que empresas resolveram de forma criativa, com a lição reaproveitável."
quando_ler: "ao procurar um exemplo real para citar numa entrevista ou para entender como um padrão funcionou em produção."
---
# Casos reais

Voltar para [entrevistas](../INDICE.md).

Problemas reais que empresas resolveram de forma criativa, contados como problema, por que a solução óbvia falhou, o que fizeram, resultados medidos e a lição reaproveitável. Cada caso cita ao menos uma fonte primária da empresa (blog de engenharia, paper ou palestra) e marca o que é inferência.

| # | Caso | Empresa | Ano | Dificuldade |
|---|---|---|---|---|
| 01 | [Instagram: contador de likes denormalizado + memcache lease contra thundering herd](01-instagram-contador-likes-denormalizado-memcache-lease.md) | Instagram | 2016 | pleno |
| 02 | [LinkedIn: distribuição de likes e comentários em live video via SSE + Akka + dispatchers](02-linkedin-live-video-likes-push-sse-akka.md) | LinkedIn | 2020 | senior |
| 03 | [Facebook Live: cache de borda e coalescing de requests contra thundering herd](03-facebook-live-video-edge-cache-request-coalescing.md) | Facebook | 2015 | senior |
| 04 | [Facebook: comentários ao vivo invertendo 'read locally, write globally'](04-facebook-live-commenting-write-locally-read-globally.md) | Facebook | 2011 | staff |
| 05 | [Facebook: contador 'I Voted' ao vivo com chave replicada e suavização no cliente](05-facebook-contador-eleicao-memcache-replicado.md) | Facebook | 2008 | pleno |
| 06 | [Twitter: timelines com fanout on write em Redis e híbrido para celebridades](06-twitter-timeline-fanout-on-write-hibrido.md) | Twitter | 2012 | senior |
| 07 | [Discord: fanout eficiente em guilds grandes com Manifold e FastGlobal](07-discord-fanout-manifold-guilds-grandes.md) | Discord | 2017 | senior |
| 08 | [Discord: sessions passivas e relays para servidores com milhões de membros (Midjourney)](08-discord-passive-sessions-relays-midjourney.md) | Discord | 2023 | staff |
| 09 | [Discord: lista de membros ordenada com SortedSet em Rust NIF](09-discord-member-list-sortedset-rust-nif.md) | Discord | 2019 | senior |
| 10 | [Slack: Flannel, edge cache de aplicação para clientes e reconnect storms](10-slack-flannel-edge-cache-reconnect-storm.md) | Slack | 2017 | senior |
| 11 | [Slack: mensagens em tempo real com Channel Servers e consistent hash ring](11-slack-real-time-messaging-channel-servers-hash-ring.md) | Slack | 2023 | staff |
| 12 | [Uber: plataforma de push RAMEN (de polling para SSE e gRPC bidirecional)](12-uber-ramen-push-platform-sse-grpc.md) | Uber | 2020 | senior |
| 13 | [WhatsApp: mais de 2 milhões de conexões TCP em um único servidor (Erlang/FreeBSD)](13-whatsapp-2-milhoes-conexoes-erlang-freebsd.md) | WhatsApp | 2012 | pleno |
| 14 | [Twitch: chat com camadas Edge e Pubsub e o caso TwitchPlaysPokemon](14-twitch-chat-edge-pubsub-fanout.md) | Twitch | 2015 | pleno |
| 15 | [LinkedIn: reações (likes) com modelo ator-objeto-verbo e cache para posts virais](15-linkedin-reactions-modelo-ator-objeto-verbo-cache.md) | LinkedIn | 2019 | pleno |
| 16 | [Como o Twitter gera IDs únicos e ordenáveis com o Snowflake](16-twitter-snowflake-ids.md) | Twitter | 2010 | pleno |
| 17 | [Como o Instagram gera IDs e faz sharding lógico no Postgres](17-instagram-ids-sharding-postgres.md) | Instagram | 2012 | senior |
| 18 | [Como o Google Spanner usa relógios atômicos e GPS (TrueTime) para consistência global](18-google-spanner-truetime.md) | Google | 2012 | staff |
| 19 | [Como o Uber indexa o mapa com hexágonos (H3)](19-uber-h3-indice-hexagonal.md) | Uber | 2018 | senior |
| 20 | [Como o Facebook conta valores distintos com ~1 KB usando HyperLogLog no Presto](20-facebook-hyperloglog-presto.md) | Facebook | 2018 | senior |
| 21 | [Como o Reddit conta views únicas de posts com HyperLogLog](21-reddit-contagem-views-hyperloglog.md) | Reddit | 2018 | senior |
| 22 | [Como o Figma faz colaboração em tempo real sem OT, com servidor autoritativo](22-figma-multiplayer-servidor-autoritativo.md) | Figma | 2019 | staff |
| 23 | [Como a Netflix escolhe a capa de cada título para cada usuário com bandits](23-netflix-personalizacao-artwork.md) | Netflix | 2018 | senior |
| 24 | [Como o Dropbox reescreveu o motor de sincronização (Nucleus) em Rust](24-dropbox-nucleus-motor-de-sincronizacao.md) | Dropbox | 2020 | staff |
| 25 | [Como o Stripe evita cobrança duplicada com chaves de idempotência](25-stripe-idempotency-keys.md) | Stripe | 2017 | pleno |
| 26 | [Como a Cloudflare faz rate limiting para milhões de domínios com janela deslizante aproximada](26-cloudflare-rate-limiting-janela-deslizante.md) | Cloudflare | 2017 | senior |
| 27 | [Como o Google Maglev balanceia carga em software com hashing consistente](27-google-maglev-hash-consistente.md) | Google | 2016 | staff |
| 28 | [Como o Discord armazena trilhões de mensagens](28-discord-trilhoes-de-mensagens.md) | Discord | 2023 | senior |
| 29 | [Como o Figma fez sharding horizontal do Postgres](29-figma-sharding-horizontal-postgres.md) | Figma | 2024 | staff |
| 30 | [Sharding do Postgres no Notion com 480 shards lógicos](30-notion-sharding-postgres.md) | Notion | 2021 | senior |
| 31 | [Slack migra o MySQL para o Vitess](31-slack-migracao-para-vitess.md) | Slack | 2020 | senior |
| 32 | [Schemaless: datastore do Uber sobre MySQL](32-uber-schemaless-mysql.md) | Uber | 2016 | staff |
| 33 | [Por que o Uber trocou Postgres por MySQL](33-uber-postgres-para-mysql.md) | Uber | 2016 | senior |
| 34 | [Magic Pocket: o Dropbox sai da nuvem](34-dropbox-magic-pocket.md) | Dropbox | 2016 | staff |
| 35 | [gh-ost: migração de schema online sem triggers](35-github-gh-ost-migracao-de-schema.md) | GitHub | 2016 | senior |
| 36 | [Migrações online no Stripe com dual-write](36-stripe-migracao-online-de-dados.md) | Stripe | 2017 | senior |
| 37 | [Mover lojas entre shards sem downtime na Shopify](37-shopify-balanceamento-de-shards.md) | Shopify | 2021 | senior |
| 38 | [TAO: o armazenamento de grafo do Facebook](38-facebook-tao-grafo-social.md) | Facebook | 2013 | staff |
| 39 | [Dynamo: KV sempre disponível da Amazon](39-amazon-dynamo.md) | Amazon | 2007 | staff |
| 40 | [OpenAI escala PostgreSQL para 800 milhões de usuários](40-openai-escalando-postgresql.md) | OpenAI | 2026 | staff |
| 41 | [f4: armazenamento de blobs mornos do Facebook](41-facebook-f4-armazenamento-warm.md) | Facebook | 2014 | staff |
| 42 | [Escalando o memcache no Facebook](42-facebook-memcache-em-escala.md) | Facebook | 2013 | staff |
| 43 | [Haystack: armazenamento de fotos do Facebook](43-facebook-haystack-fotos.md) | Facebook | 2010 | senior |
| 44 | [Quicksilver v2: KV global da Cloudflare](44-cloudflare-quicksilver-v2.md) | Cloudflare | 2025 | staff |
| 45 | [Espresso: document store distribuído do LinkedIn](45-linkedin-espresso.md) | LinkedIn | 2015 | senior |
| 46 | [Cloudflare: regex com backtracking derruba o edge inteiro e rollout em etapas](46-cloudflare-regex-backtracking-waf-2019.md) | Cloudflare | 2019 | pleno |
| 47 | [Cloudflare Pingora: substituir NGINX por proxy multithread em Rust para reaproveitar conexões](47-cloudflare-pingora-proxy-rust-pool-compartilhado.md) | Cloudflare | 2022 | staff |
| 48 | [Discord: eliminar picos de latência do GC portando Read States de Go para Rust](48-discord-read-states-go-para-rust-gc.md) | Discord | 2020 | pleno |
| 49 | [Meta Katran: load balancer L4 em XDP/eBPF que roda junto dos backends](49-meta-katran-l4-load-balancer-xdp-ebpf.md) | Meta (Facebook) | 2018 | staff |
| 50 | [Meta: comando de manutenção derruba o backbone e o DNS some da internet](50-meta-outage-2021-bgp-dns-backbone.md) | Meta (Facebook) | 2021 | senior |
| 51 | [AWS S3 us-east-1 2017: input errado remove capacidade e acelera o particionamento em células](51-aws-s3-outage-2017-comando-e-celulas.md) | Amazon (AWS) | 2017 | pleno |
| 52 | [AWS: shuffle sharding para isolar clientes ruidosos (Route 53)](52-aws-shuffle-sharding-isolamento-multitenant.md) | Amazon (AWS) | 2019 | senior |
| 53 | [AWS: timeouts, retries e backoff com jitter sem amplificar a sobrecarga](53-aws-timeouts-retries-backoff-jitter.md) | Amazon (AWS) | 2019 | pleno |
| 54 | [AWS: estabilidade estática com AZs, separando control plane de data plane](54-aws-static-stability-zonas-de-disponibilidade.md) | Amazon (AWS) | 2019 | staff |
| 55 | [GitHub: failover de MySQL em 10-13s com orchestrator/raft, Consul e proxy HAProxy](55-github-mysql-ha-orchestrator-raft-consul.md) | GitHub | 2018 | senior |
| 56 | [Google SRE: sobrecarga com throttling no cliente, criticidade e retry budgets](56-google-sre-handling-overload-throttling-criticidade.md) | Google | 2017 | senior |
| 57 | [Google SRE: falhas em cascata, load shedding e degradação graciosa](57-google-sre-cascading-failures-load-shedding.md) | Google | 2017 | staff |
| 58 | [Slack: migração para arquitetura celular após falha cinzenta de rede entre AZs](58-slack-arquitetura-celular-az-gray-failure.md) | Slack | 2023 | staff |
| 59 | [Uber Ringpop: sharding de aplicação com gossip SWIM e consistent hashing](59-uber-ringpop-gossip-consistent-hashing.md) | Uber | 2016 | senior |
| 60 | [Stack Overflow: escalar com poucos servidores, cache L1/L2 e monolito multi-tenant](60-stackoverflow-arquitetura-poucos-servidores.md) | Stack Overflow | 2016 | pleno |
