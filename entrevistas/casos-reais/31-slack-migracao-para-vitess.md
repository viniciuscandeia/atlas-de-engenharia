---
categoria: casos-reais
slug: slack-migracao-para-vitess
titulo: "Slack migra o MySQL para o Vitess"
empresa: "Slack"
ano: 2020
dificuldade: senior
frequencia: alta
atlas: [banco-de-dados/18-sharding, banco-de-dados/17-replicacao-e-replicas-de-leitura, multi-tenancy/02-modelos-de-isolamento-de-dados, integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, banco-de-dados/23-cdc-captura-de-mudancas]
---

# Slack migra o MySQL para o Vitess

## Contexto e escala

O Slack, plataforma de mensagens de trabalho, usou MySQL como mecanismo de armazenamento de todos os dados desde o início. Em 2020, o post de engenharia "Scaling Datastores at Slack with Vitess" reporta pico de **2,3 milhões de queries por segundo** (cerca de 2 milhões de leituras e 300 mil escritas), com latência mediana de 2 ms e p99 de 11 ms. Toda mensagem é persistida antes de seguir pelo websocket, então o armazenamento tem de ser muito rápido e muito confiável. No fim de 2016, o ponto de partida citado eram centenas de milhares de queries por segundo e milhares de hosts MySQL shardeados.

A arquitetura antiga, controlada pelo monólito "webapp": shards por **workspace id** (cada um com milhares de workspaces e todos os seus dados: mensagens, canais, DMs), uma tabela de lookup em um cluster de metadados (workspace → shard) e um "kitchen sink" para dados sem workspace (ex.: diretório de apps). Cada shard tinha ao menos duas instâncias MySQL em datacenters diferentes, em replicação assíncrona **active-active**: ambas aceitavam leitura e escrita; a aplicação escolhia um lado por hash e tentava o outro em caso de falha.

## O problema

O modelo "tudo de um workspace num shard" bateu em limites que o post lista:

- **Teto de hardware**: clientes grandes chegavam ao maior hardware disponível para um shard.
- **Hotspots**: grandes clientes concentravam carga em poucos hosts, enquanto a maior parte da frota ficava subutilizada. Dividir shards ou mover times era difícil, e a frota acabava superdimensionada.
- **Modelo de dados engessado**: Enterprise Grid e Slack Connect quebravam a premissa de que os dados de um time vivem no mesmo shard.
- **Disponibilidade acoplada**: a queda de um shard derrubava login, mensagens e entrada em canais de todos os clientes dele.
- **Operação**: configuração fora do padrão, muitas ferramentas internas e roteamento direto aos hosts, o que impedia usar réplicas com segurança.
- **Acoplamento com a aplicação**: contar mensagens de um canal dependia de premissas sobre o time dono; vários pontos do código consultavam múltiplos shards explicitamente.

## Por que a solução óbvia falhou

Duas "óbvias", ambas consideradas e recusadas no post:

1. **Construir o novo sharding flexível na própria aplicação** (por exemplo, shardear por channel id na camada de roteamento que já existia). Protótipos mostraram que já havia muito acoplamento entre a lógica da aplicação e o armazenamento; a opção não resolveria os problemas operacionais nem o uso de réplicas, e levaria muito tempo.
2. **Trocar de banco** (NoSQL como DynamoDB e Cassandra; NewSQL como Spanner e CockroachDB). Exigiria uma mudança enorme, já que milhares de queries e toda a prática operacional eram baseadas em MySQL.

Ficar como estava também não servia: o próprio post diz que, sem resharding e sem o Vitess, o crescimento de março de 2020 (queries +50% em uma semana) teria causado downtime para os maiores clientes.

## Solução recomendada

O Slack adotou o **Vitess**, sistema de clusterização de código aberto que escala MySQL horizontalmente. Em termos genéricos, ele põe entre a aplicação e os bancos um proxy que fala o protocolo MySQL e roteia cada query ao shard certo (VTGate), um agente junto de cada MySQL (VTTablet) e um serviço de topologia consistente (etcd, ZooKeeper ou Consul), conforme a documentação do projeto. Os motivos citados no post: reaproveita MySQL (anos de operação e confiança), shardeia sem lógica de sharding na aplicação, automatiza failover e backup, mantém a topologia fora da aplicação e é aberto, escrito em Go e ativo.

**Mudança de modelo de chave.** Em vez de shardear tudo por workspace, cada **keyspace** (coleção lógica de dados que escala pelo mesmo fator: usuários, times ou canais) tem sua chave; mensagens, por exemplo, passam a usar o id do canal. O post resume: "adeus a só shardear por time".

**Como migraram** (a partir de 2017, cerca de três anos):

1. **Prova de conceito** com um caso de produção ponta a ponta: integrar um feed RSS a um canal, o que obrigou a refazer provisionamento, service discovery, backup/restore, gestão de topologia e credenciais.
2. **Migração por tabela**, com um sistema genérico de backfill que clona as tabelas existentes, **double-writes** feitos pela aplicação na transição e **double-reads em paralelo com diff**, para garantir a mesma semântica dos bancos legados. Um estudo de caso separado detalha a migração de uma tabela com 20% da carga total de queries.
3. **Contribuições ao projeto**: topologia entre regiões, lacunas de compatibilidade com MySQL, ferramentas de migração e load test, integrações com Prometheus, Orchestrator e xtrabackup.

```mermaid
sequenceDiagram
    participant App as Aplicação (webapp)
    participant Old as MySQL legado (shard por workspace)
    participant VT as VTGate + shards Vitess (chave por keyspace)

    Note over App,VT: 1. Clonagem
    Old-->>VT: backfill genérico copia a tabela
    Note over App,VT: 2. Double-write
    App->>Old: escreve
    App->>VT: escreve
    Note over App,VT: 3. Double-read com diff
    App->>Old: lê (inferência: legado como referência)
    App->>VT: lê em paralelo
    VT-->>App: resultado comparado com o legado, diferenças registradas
    Note over App,VT: 4. Corte da tabela
    App->>VT: lê e escreve só no Vitess
```

## Resultados

- Após três anos, **99% do tráfego MySQL do Slack roda no Vitess** (conclusão total prevista para o fim de 2020); a migração foi de 0 QPS a 2,3 milhões de QPS.
- Em março de 2020 (pandemia), as queries cresceram 50% em uma semana e um dos keyspaces mais carregados foi escalado horizontalmente com os fluxos de split do Vitess. Segundo o post, sem isso haveria downtime para os maiores clientes.
- Vitess passou a ser a camada de armazenamento de novos serviços e do International Data Residency (seis regiões), além do Slack Connect.
- O post **não traz** comparação de latência ou custo antes e depois; só os números de escala acima.

## Lição reaproveitável

Padrão: **tirar a lógica de sharding da aplicação para uma camada dedicada de roteamento, e migrar tabela a tabela com backfill + double-write + double-read com diff.**

- Shardear só pelo tenant é simples, mas o maior tenant vira teto e hotspot; ter **chaves diferentes por conjunto de dados** (canal para mensagens, por exemplo) equilibra a carga.
- Preservar a tecnologia de armazenamento (MySQL) e mudar só a camada acima reduz risco: a equipe reaproveita o que sabe operar.
- A migração por tabela e a leitura em paralelo com diff permitem avançar e voltar em passos pequenos, sem corte único.
- Resharding online precisa existir antes do pico: foi ele que absorveu os +50% de março de 2020.

**Quando aplicar:** monolito de dados já shardeado por uma chave que gera hotspots; time com muito conhecimento num banco e custo proibitivo de trocá-lo.

**Quando não aplicar:** carga que ainda cabe num primário com réplicas (a camada de roteamento tem custo operacional); dados em que transações atravessando shards são o caso comum (**inferência**: o post não discute transações distribuídas; a documentação do Vitess lista transações distribuídas como recurso à parte, com limites a conhecer).

## Como usar numa entrevista

Cite em: "como escalar um banco shardeado por tenant que tem clientes muito grandes", "como migrar de uma arquitetura de sharding para outra sem parar", "build vs buy da camada de sharding", "como escolher a chave de partição".

Frase pronta: "Shardear só por tenant gera hotspot no cliente grande. O Slack levou três anos para migrar a 99% do tráfego para o Vitess, com backfill, double-write e double-read com diff, e passou a usar o id do canal para mensagens. Eu manteria o banco e moveria o roteamento da aplicação para uma camada própria, migrando tabela a tabela."

Aprofundamentos prováveis: como validar a equivalência entre o banco antigo e o novo; escolha da chave por keyspace; como reshardear em crise; o que muda com réplicas de leitura.

## Ligações com o Atlas

- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): chave de partição, hotspots e resharding.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): o par active-active antigo e a dificuldade de usar réplicas.
- [Modelos de isolamento de dados](../../assuntos/multi-tenancy/02-modelos-de-isolamento-de-dados.md): shard por tenant e seus limites.
- [Coexistência e migração de dados do legado](../../assuntos/integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado.md): backfill, dupla escrita e dupla leitura.
- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): os riscos do double-write feito pela aplicação.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): como a chave espalha os dados.
- [CDC](../../assuntos/banco-de-dados/23-cdc-captura-de-mudancas.md): a replicação do MySQL como fonte de visões derivadas (o post cita VReplication como próximo investimento).
- Perguntas relacionadas: [Sharding vs replicação](../conceituais/05-sharding-vs-replicacao.md), [Banco com CPU a 100%](../incidentes/14-banco-com-cpu-a-100-por-cento.md).

## Referências

**Blogs**
- Slack Engineering, *Scaling Datastores at Slack with Vitess*, 2020 — https://slack.engineering/scaling-datastores-at-slack-with-vitess/ — embasa: escala, arquitetura antiga, problemas, alternativas recusadas, estratégia de migração e resultados (fonte primária da empresa)

**Sites/guias de referência**
- Vitess, *What is Vitess* — https://vitess.io/docs/overview/whatisvitess/ — embasa: papel do VTGate, VTTablet e do serviço de topologia, resharding sem downtime e suporte a esquemas de sharding plugáveis
- Vitess, *Sharding* — https://vitess.io/docs/reference/features/sharding/ — embasa: o conceito de keyspace e a escolha do esquema de sharding pelo Primary Vindex
