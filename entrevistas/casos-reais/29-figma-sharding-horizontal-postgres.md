---
categoria: casos-reais
slug: figma-sharding-horizontal-postgres
titulo: "Como o Figma fez sharding horizontal do Postgres"
empresa: "Figma"
ano: 2024
dificuldade: staff
frequencia: alta
atlas: [banco-de-dados/18-sharding, banco-de-dados/16-particionamento, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/15-migrations-de-schema, entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao, infraestrutura-e-runtime/21-proxies-e-proxy-reverso]
---

# Como o Figma fez sharding horizontal do Postgres

## Contexto e escala

O Figma é uma ferramenta de design colaborativo na web. Dois posts de engenharia contam a história do banco: um de 2023 (partição vertical) e outro de 2024 (sharding horizontal). Segundo o post de 2024, a infraestrutura de banco cresceu "quase 100 vezes" desde 2020. Em 2020 era um único Postgres no maior servidor físico da AWS. No post de 2023: o tráfego de banco crescia cerca de 3 vezes por ano, com mais de 65% de CPU nos picos. A primeira reação foi tática: subir de `r5.12xlarge` para `r5.24xlarge`, adicionar réplicas de leitura, criar bancos novos para casos de uso novos e colocar PgBouncer (pool de conexões) na frente, com conexões na casa dos milhares.

## O problema

Até o fim de 2022, o Figma tinha cache, réplicas de leitura e uma dúzia de bancos particionados verticalmente (grupos de tabelas relacionadas, como "arquivos do Figma" e "organizações", cada um em seu banco). A partição vertical em si, descrita em 2023, moveu 2 tabelas na primeira operação e 50 na última (outubro de 2022) e deixou a maior partição com CPU em torno de 10%. Mas algumas tabelas chegaram a vários terabytes e bilhões de linhas: o `vacuum` passou a ameaçar a confiabilidade e as tabelas de maior escrita se aproximavam do limite de IOPS do Amazon RDS. A tabela é a menor unidade da partição vertical, então ela não resolve uma tabela só grande demais.

## Por que a solução óbvia falhou

- **Mais uma partição vertical ou um servidor maior.** Já estavam no maior servidor, e uma tabela isolada não se divide por tabela.
- **Trocar por banco já distribuído (CockroachDB, TiDB, Spanner, Vitess).** Cada um exigiria uma migração complexa de dados entre dois armazenamentos, jogando fora anos de expertise acumulada em Postgres no RDS, com só "meses de pista" até o limite.
- **Migrar para NoSQL.** Rejeitado porque o modelo relacional do Figma obrigaria a reescrever quase todo o backend, e as APIs NoSQL não têm a mesma versatilidade.
- **Em 2022 o Figma também rejeitou o sharding horizontal** (post de 2023), por compatibilidade com Postgres, complexidade de migração e custo operacional; passou a ser necessário depois, ao acabar o espaço da partição vertical.

## Solução recomendada

O que o Figma fez: construir sharding horizontal próprio sobre o RDS Postgres, com um subconjunto de funcionalidades do SQL sob medida. Uma equipe pequena não reconstruiria um banco relacional shardado genérico; adaptar à arquitetura do Figma permitiu menos funcionalidades.

**Chaves de shard.** `UserID`, `FileID` e `OrgID`; a maioria das tabelas cabe em uma delas. A chave é hasheada para rotear, porque IDs com auto-incremento ou Snowflake criariam pontos quentes.

**Colos.** Grupos de tabelas que compartilham a chave de shard e o layout físico. Dentro de um colo valem junções e transações completas, desde que restritas a uma chave.

**Sharding lógico antes do físico.** Primeiro, o shard lógico: views do Postgres sobre o banco ainda não dividido, liberadas por porcentagem com feature flags. O rollback é mudança de configuração. Só depois vem o shard físico (copiar dados entre bancos e redirecionar o tráfego), cujo rollback exige coordenação mais complexa. O custo das views, em teste de carga, ficou mínimo na maioria dos casos e abaixo de 10% no pior.

**DBProxy.** Serviço em Go entre a aplicação e o PgBouncer. Tem um parser que gera a AST da consulta, um planejador lógico que extrai o tipo da consulta e os IDs de shard lógico, e um planejador físico que mapeia shards para bancos e reescreve a consulta. Uma biblioteca de topologia mapeia tabelas para chaves de shard e shards lógicos para bancos físicos, com propagação de mudanças em menos de 1 s. O subconjunto de SQL suportado foi escolhido com "shadow planning" no tráfego real (os 90% de consultas mais comuns).

```mermaid
flowchart TD
    APP[Aplicação] --> PX[DBProxy<br/>parser + planejador lógico]
    PX --> PP[Planejador físico<br/>consulta topologia]
    TOPO[Topologia:<br/>tabela para chave de shard,<br/>shard lógico para banco físico] --> PP
    PP -->|com chave de shard| ONE[1 shard]
    PP -->|sem chave: scatter-gather| ALL[todos os shards]
    ONE --> PGB[PgBouncer]
    ALL --> PGB
    PGB --> DB[(RDS Postgres<br/>shards físicos)]
    subgraph Etapas
      L[Shard lógico:<br/>views, rollback por config] --> F[Shard físico:<br/>copia e reroteia]
    end
```

**Trade-offs aceitos.** Sem transações atômicas entre shards (as falhas entre shards são contornadas na aplicação); junções só no mesmo colo e pela chave de shard; consulta sem chave de shard vira scatter-gather e soma carga proporcional a um banco sem shard por consulta; varreduras por intervalo na chave de shard ficam menos eficientes, porque o hash espalha chaves sequenciais.

## Resultados

Segundo o post: o trabalho começou no fim de 2022 e a primeira tabela shardada levou cerca de 9 meses. Entrou em produção em setembro de 2023, com a troca causando "dez segundos de disponibilidade parcial nos primários" e sem impacto nas réplicas, e sem regressões de latência ou disponibilidade depois. Do lado da partição vertical (post de 2023): cada operação teve cerca de 30 s de impacto parcial (~2% das requisições descartadas). O post de 2024 não traz outros números de desempenho e lista pendências: atualizações de esquema shardadas, IDs globalmente únicos, transações atômicas entre shards, índices únicos distribuídos, um ORM para sharding e resharding automático.

## Lição reaproveitável

**Padrão:** reduza o risco separando a lógica da física. Declare o shard lógico primeiro (views com feature flag, rollback instantâneo), valide o roteamento e as consultas, e só então mova dados. Outras decisões reutilizáveis: restrinja o produto a um subconjunto de SQL medido no tráfego real em vez de prometer SQL completo; agrupe tabelas que se juntam por uma mesma chave (colo); coloque um proxy de roteamento como único ponto que conhece a topologia.

**Quando aplicar:** banco relacional único no limite, mesmo após partição vertical, réplicas e hardware maior; equipe pequena sem apetite para reescrever o armazenamento; dados com uma chave natural (usuário, arquivo, organização) que cobre a maioria das consultas.

**Quando não aplicar:** antes de esgotar o mais simples (índices, réplicas, cache, partição vertical: o próprio Figma percorreu essa escada); dados sem chave dominante, em que quase tudo vira scatter-gather; times que precisam de transações entre shards e não aceitam contorná-las. Se houver folga de tempo e equipe, um banco distribuído pode valer; o Figma descartou por falta de pista e de expertise, não por ser errado em si (**inferência** sobre a decisão deles).

## Como usar numa entrevista

Cite em: "como escalar um banco relacional que não cabe mais em um servidor", "quando fazer sharding e como escolher a chave", "como migrar para shards sem parar" e "como fazer joins e transações com dados shardados".

Frase pronta: "Antes de shardar eu esgotaria réplicas, cache e partição vertical, como o Figma. Quando uma tabela passar do limite, escolho uma chave de shard hasheada que cubra a maioria das consultas, agrupo tabelas que se juntam na mesma chave (colos) e coloco um proxy que roteia. Primeiro faço o shard lógico com views e feature flag, com rollback por configuração, e só depois movo os dados. Aceito perder transações entre shards e junções sem a chave."

Aprofundamentos prováveis: como reshardar depois (o Figma lista resharding automático como pendência); IDs únicos globais; o que fazer com consultas sem chave de shard (scatter-gather); como medir o custo das views.

## Ligações com o Atlas

- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): escolha da chave, hash e o custo de consultas entre shards.
- [Particionamento](../../assuntos/banco-de-dados/16-particionamento.md): partição vertical e horizontal e o limite de cada uma.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): o primeiro degrau antes do sharding e por que ele não resolve escrita.
- [Migrations de schema](../../assuntos/banco-de-dados/15-migrations-de-schema.md): mudar o esquema com os dados em produção.
- [Migrations sem downtime coordenadas com a implantação](../../assuntos/entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao.md): rollout por porcentagem com feature flag e rollback rápido.
- [Proxies e proxy reverso](../../assuntos/infraestrutura-e-runtime/21-proxies-e-proxy-reverso.md): a camada intermediária que centraliza o roteamento (aqui, DBProxy sobre o pool de conexões).
- Perguntas relacionadas: [Sharding vs replicação](../conceituais/05-sharding-vs-replicacao.md), [Banco com CPU a 100%](../incidentes/14-banco-com-cpu-a-100-por-cento.md), [Migração de banco travou tabela](../incidentes/17-migracao-de-banco-travou-tabela.md).

## Referências

**Blogs**
- Figma, *How Figma's Databases Team Lived to Tell the Scale* (2024) — https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/ — embasa: crescimento de 100 vezes, alternativas rejeitadas, chaves de shard, colos, shard lógico com views, DBProxy, trade-offs e resultados da primeira tabela shardada (fonte primária da empresa)
- Figma, *How Figma Scaled to Multiple Databases* (2023) — https://www.figma.com/blog/how-figma-scaled-to-multiple-databases/ — embasa: 3 vezes de crescimento anual, 65% de CPU, r5.12xlarge para r5.24xlarge, PgBouncer, partição vertical, 30 s de impacto parcial por operação e rejeição inicial do sharding horizontal (fonte primária da empresa)

**Sites/guias de referência**
- PostgreSQL, documentação de `CREATE VIEW` — https://www.postgresql.org/docs/current/sql-createview.html — embasa: views simples aceitam INSERT, UPDATE e DELETE como tabelas, o que torna viável usar views como camada de roteamento do shard lógico (a relação com o desenho do Figma é **inferência**; o post só diz que usa views)
