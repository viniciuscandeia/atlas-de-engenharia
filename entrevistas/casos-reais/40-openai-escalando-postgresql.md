---
categoria: casos-reais
slug: openai-escalando-postgresql
titulo: "OpenAI escala PostgreSQL para 800 milhões de usuários"
empresa: "OpenAI"
ano: 2026
dificuldade: staff
frequencia: media
atlas: [banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/18-sharding, banco-de-dados/24-operacao-e-saude-do-banco, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao]
---

# OpenAI escala PostgreSQL para 800 milhões de usuários

## Contexto e escala

A OpenAI descreveu em 2026, no blog da empresa, como o PostgreSQL sustenta o ChatGPT e a API. Números do texto: 800 milhões de usuários do ChatGPT, milhões de consultas por segundo (sem valor exato divulgado) e carga de banco que cresceu mais de 10 vezes em um ano.

O desenho: **um único primário** (uma instância Azure PostgreSQL flexible server, de tamanho não divulgado) que recebe todas as escritas, com hot standby para alta disponibilidade, e quase 50 réplicas de leitura espalhadas por várias regiões. O texto afirma entregar latência p99 no cliente de "dezenas baixas" de milissegundos (low double-digit) e cinco noves de disponibilidade em produção.

## O problema

Com o crescimento, o primário único virou o ponto de pressão. O texto aponta três frentes:

1. **Escritas.** Todas vão a um só nó. O MVCC do PostgreSQL (cada atualização copia a linha em uma nova versão) causa amplificação de escrita e de leitura, inchaço de tabelas e índices e exige ajuste cuidadoso do autovacuum; por isso é menos eficiente para carga com muita escrita.
2. **Tempestades de requisições.** Um pico de miss no cache, uma consulta cara ou um lançamento viral sobrecarregam o banco; a OpenAI relata vários SEVs causados por sobrecarga do PostgreSQL, entre eles uma consulta que juntava 12 tabelas.
3. **Conexões e replicação.** Há um teto de 5.000 conexões por instância no Azure PostgreSQL, e o número de réplicas é limitado pelo custo de replicar a partir do primário (motivo pelo qual testam replicação em cascata).

## Por que a solução óbvia falhou

**Solução óbvia: fazer sharding do PostgreSQL inteiro.** O texto diz que particionar as cargas existentes seria "altamente complexo e demorado" e, como as cargas são majoritariamente de leitura e há folga de capacidade, não é prioridade de curto prazo; não é descartado, só adiado. **Inferência:** o custo escondido é a aplicação passar a rotear por shard em todo o código, enquanto o primário atual ainda dá conta se for protegido.

**Solução óbvia 2: só adicionar réplicas.** Ajuda nas leituras, mas não nas escritas. **Inferência** a partir do motivo declarado para a replicação em cascata (passar de 100 réplicas sem sobrecarregar o primário): cada réplica a mais custa ao primário o envio do log de replicação. A OpenAI testa replicação em cascata (réplicas que alimentam outras réplicas) para passar de 100 réplicas, mas o texto diz que isso ainda não foi para produção.

## Solução recomendada

A estratégia da OpenAI é **manter um primário e tirar trabalho dele**, em camadas:

- **Escritas pesadas saem do PostgreSQL.** Cargas com muita escrita e que podem ser particionadas migram para sistemas já shardados (o texto cita o Azure Cosmos DB como exemplo). Novas tabelas não são mais criadas no PostgreSQL; novas cargas usam o sistema shardado por padrão.
- **Leituras vão para réplicas**, com várias réplicas por região e margem de capacidade para que a perda de uma não derrube a região.
- **Cache com lock e lease.** Quando muitas requisições erram a mesma chave, só uma vai ao PostgreSQL e as demais esperam o cache ser preenchido. O texto não detalha o protocolo; **inferência:** é a mesma família do lease do memcache descrito pelo Facebook (referência abaixo).
- **Pooling de conexões com PgBouncer** em modo statement ou transaction, em deployments Kubernetes por réplica com vários pods. O tempo médio de conexão caiu de 50 ms para 5 ms nos benchmarks da equipe.
- **Limitação de taxa em quatro camadas:** aplicação, pooler de conexões, proxy e consulta; o ORM pode bloquear digests de consultas específicas.
- **Isolamento de cargas por prioridade:** tráfego de alta e de baixa prioridade vai para instâncias dedicadas, para que o barulhento não atrapalhe o crítico.
- **Disciplina de esquema:** mudanças com timeout de 5 s, backfills de campo que podem levar mais de uma semana com limites rígidos de taxa, `idle_in_transaction_session_timeout` configurado.

```mermaid
flowchart TB
    App[Aplicação] --> RL[Rate limiting<br/>app, pooler, proxy, consulta]
    RL --> Cache[Cache com lock/lease<br/>1 miss por chave vai ao banco]
    Cache -- miss --> PB[PgBouncer<br/>pooling de conexões]
    PB -- escritas --> P[(Primário PostgreSQL<br/>único, com hot standby)]
    PB -- leituras --> R[(Quase 50 réplicas<br/>em várias regiões)]
    P -. replicação .-> R
    App -- escrita pesada e particionável --> S[(Sistema shardado<br/>ex.: Cosmos DB)]
```

## Resultados

Citados na fonte:

- p99 de dezenas baixas de milissegundos no cliente e disponibilidade de cinco noves em produção.
- Lag de replicação próximo de zero.
- Conexão média de 50 ms para 5 ms com PgBouncer (benchmarks da própria equipe).
- Nos 12 meses anteriores ao texto, um único incidente SEV-0 envolvendo o PostgreSQL, durante o lançamento viral do ImageGen: as escritas subiram mais de 10 vezes e houve mais de 100 milhões de novos cadastros em uma semana.

O texto não traz taxa de acerto do cache, valores dos limites de taxa nem o tamanho do primário. A frase "um primário aguenta 800 milhões de usuários" é, portanto, descrição de configuração, não de capacidade teórica.

## Lição reaproveitável

Padrão: **escalar um banco relacional de primário único removendo carga dele antes de dividi-lo**.

1. Tire do primário o que não precisa estar nele: leituras para réplicas, cargas com muita escrita e particionáveis para um sistema nativamente shardado, picos de miss para um cache com lease.
2. Proteja o primário em profundidade: pool de conexões, limites de taxa por camada, bloqueio de consultas problemáticas, isolamento por prioridade.
3. Trate o esquema como risco operacional (timeouts curtos, backfills lentos e limitados).

**Quando aplicar:** carga predominantemente de leitura, escritas que podem ser classificadas e movidas aos poucos, equipe que conhece bem o PostgreSQL e prefere reduzir superfície a migrar tudo.

**Quando não aplicar:** carga de escrita no próprio núcleo transacional que não pode ser movida (aí o primário único é teto, e o sharding vira obrigatório); equipes sem capacidade de operar dezenas de réplicas e camadas de proteção. Também não generalize o número de réplicas: o texto diz que a replicação em cascata, necessária para ir muito além de 50, ainda estava em teste.

## Como usar numa entrevista

Cite em: "como escalar um banco relacional", "quando fazer sharding", "réplicas de leitura e lag de replicação", "proteger o banco de picos de tráfego", "pool de conexões esgotado".

Frase pronta: "Eu adiaria o sharding: a OpenAI atende 800 milhões de usuários com um primário PostgreSQL e quase 50 réplicas, movendo as escritas pesadas e particionáveis para um sistema shardado e protegendo o primário com cache com lease, PgBouncer, limites de taxa em quatro camadas e isolamento por prioridade. Só faria sharding do banco quando a escrita no núcleo transacional não coubesse mais num nó."

O entrevistador pode puxar: como lidar com atraso de replicação em leituras logo após escrita (o texto relata lag perto de zero; em outro contexto, leia do primário ou espere o LSN); o que o transaction pooling proíbe (comandos de sessão como `SET`, `LISTEN`, `PREPARE` fora do protocolo); por que mais réplicas encarecem o primário e como a replicação em cascata alivia isso.

## Ligações com o Atlas

- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): primário único, réplicas por região e replicação em cascata.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): quando adiar e quando migrar escritas para um sistema shardado.
- [Operação e saúde do banco](../../assuntos/banco-de-dados/24-operacao-e-saude-do-banco.md): MVCC, autovacuum, timeouts e backfills controlados.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): cache com lock/lease contra tempestade de miss.
- [Bulkhead e isolamento de recursos](../../assuntos/resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos.md): instâncias separadas por prioridade.
- [Rate limiting como proteção](../../assuntos/resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao.md): limites em várias camadas.
- Perguntas relacionadas: [Pool de conexões esgotado](../incidentes/03-pool-de-conexoes-esgotado.md), [Sharding vs replicação](../conceituais/05-sharding-vs-replicacao.md), [Cache stampede após expiração](../incidentes/04-cache-stampede-apos-expiracao.md).

## Referências

**Blogs**
- OpenAI, post de engenharia sobre o escalonamento do PostgreSQL, 2026 — https://openai.com/index/scaling-postgresql/ — embasa: arquitetura (primário único, quase 50 réplicas, escritas pesadas em sistema shardado), PgBouncer 50 ms para 5 ms, rate limiting em quatro camadas, cache leasing, limites, incidentes e resultados (fonte primária da empresa; lido por extração automática da página, sem acesso ao texto integral)

**Artigos/papers**
- Rajesh Nishtala et al., *Scaling Memcache at Facebook*, NSDI 2013, seção 3.2.1 — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: o mecanismo de lease contra thundering herd (token por chave, um token a cada 10 s) que o cache locking/leasing da OpenAI lembra; a ligação entre os dois é **inferência**

**Sites/guias de referência**
- PostgreSQL, *High Availability, Load Balancing, and Replication*, documentação oficial — https://www.postgresql.org/docs/current/warm-standby.html — embasa: replicação por streaming assíncrona, standby em cascata, hot standby e risco de perda de dados no failover
- PgBouncer, *Features* — https://www.pgbouncer.org/features.html — embasa: modos de pooling (session, transaction, statement) e as restrições do transaction pooling
