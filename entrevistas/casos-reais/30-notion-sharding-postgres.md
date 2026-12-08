---
categoria: casos-reais
slug: notion-sharding-postgres
titulo: "Sharding do Postgres no Notion com 480 shards lógicos"
empresa: "Notion"
ano: 2021
dificuldade: senior
frequencia: alta
atlas: [banco-de-dados/18-sharding, banco-de-dados/16-particionamento, banco-de-dados/24-operacao-e-saude-do-banco, banco-de-dados/12-transacoes-e-niveis-de-isolamento, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado]
---

# Sharding do Postgres no Notion com 480 shards lógicos

## Contexto e escala

O Notion, editor de documentos e bases de conhecimento em blocos, rodou por cinco anos num único PostgreSQL monolítico (em instância RDS), segundo o post de Garrett Fidalgo, líder de infraestrutura, publicado em 2021. Nesse período o volume de dados cresceu quatro ordens de magnitude. O modelo de dados gira em torno do **bloco** (`block`): texto, imagem, página, linha de tabela. Cada bloco pertence a exatamente um **workspace**, e tabelas como `collection` e `space` se alcançam a partir de `block` por chaves estrangeiras.

O post não informa quantos blocos ou usuários havia na época do corte, além de "bilhões de novos blocos, arquivos e espaços" a armazenar.

## O problema

O monólito começou a dar sinais de esgotamento: picos de CPU acordavam o plantão e migrações até só de catálogo viraram arriscadas. O problema central foi o `VACUUM`, rotina do Postgres que recupera o espaço das versões mortas de linha (*dead tuples*): passou a travar de forma consistente. Sem ele, o espaço não volta e, pior, o contador de transações não é "congelado".

O risco existencial era o **wraparound do ID de transação (TXID)**. A documentação do Postgres explica o mecanismo: o XID tem 32 bits e é comparado em aritmética módulo 2³², então cada transação tem cerca de 2 bilhões de IDs "no passado" e 2 bilhões "no futuro"; é preciso fazer `VACUUM` em toda tabela pelo menos a cada 2 bilhões de transações. Com menos de 3 milhões de IDs restantes, o servidor se recusa a atribuir novos XIDs e só aceita transações somente leitura. Para o Notion, o resultado seria o produto parar de gravar.

## Por que a solução óbvia falhou

**Solução óbvia: escalar verticalmente** (trocar a instância RDS por uma maior). O post a descarta como estratégia de longo prazo: a degradação de consultas e de manutenção (vacuum, migrações) começa antes do limite do hardware. Mais CPU e disco não resolvem um `VACUUM` que não termina numa tabela gigante; o que resolve é ter tabelas e bancos menores.

Outras saídas avaliadas e recusadas no post:

- Sharding gerenciado (Citus para Postgres, Vitess para MySQL): atraente pela simplicidade e pelas ferramentas entre shards, mas a lógica de clusterização é opaca e o Notion queria controle sobre a distribuição dos dados.
- DynamoDB: julgado arriscado demais para o caso de uso.
- Postgres em instâncias bare-metal com NVMe: rejeitado pelo custo de manter backups e replicação.

## Solução recomendada

O que o Notion fez, em quatro decisões:

1. **Sharding na aplicação**, com roteamento no código. Dados particionados: todas as tabelas alcançáveis a partir de `block`, para não deixar referências entre bancos diferentes.
2. **Chave de partição = `workspace_id`.** O espaço de UUIDs é dividido em buckets uniformes; como cada bloco pertence a um só workspace, a maioria das consultas fica dentro de um shard e evita joins entre shards.
3. **Capacidade planejada com limites explícitos**: no mínimo 60 mil IOPS no total, teto de 500 GB por tabela e 10 TB por banco físico. Resultado: **480 shards lógicos** em **32 bancos físicos**, 15 shards por banco. O número 480 foi escolhido por ter muitos divisores (permite 40, 48 hosts e outros), ao passo que 512 obrigaria a dobrar de 32 para 64 hosts.
4. **Shard lógico = schema do Postgres** (`schema001`, `schema002`...), cada um com suas tabelas `block`, `collection`, `space`. Usaram tabelas separadas em vez de particionamento nativo, para que o roteamento (workspace → shard) tenha uma única fonte de verdade, na aplicação.

**A migração** foi planejada em quatro fases: double-write, backfill, verificação e cutover.

- **Double-write com audit log e catch-up.** Toda escrita nas tabelas migradas é registrada numa tabela de auditoria; um script de *catch-up* a aplica nos novos bancos. A replicação lógica do Postgres foi descartada porque não acompanhou o volume de escrita de `block` durante o snapshot inicial; além disso, a coluna de partição ainda não existia no banco antigo, e preenchê-la ali agravaria a carga do monólito (o post diz que a linha ganhava o `workspace_id` ao ser gravada nos shards). Prepararam também um audit log reverso para voltar ao monólito.
- **Backfill** numa instância `m5.24xlarge` de 96 CPUs, cerca de três dias em produção. O script compara versões dos registros e não sobrescreve os que já têm atualização mais nova, então a ordem entre backfill e catch-up é irrelevante.
- **Verificação** por amostragem de UUIDs aleatórios comparando faixas contíguas e por *dark reads* (a aplicação lê dos dois bancos, compara e descarta a cópia do shard, registrando divergências); os dark reads aumentaram a latência da API. Quem migrou e quem verificou foram pessoas diferentes.
- **Cutover** com cinco minutos de manutenção programada; o gargalo foi a vazão do catch-up.

```mermaid
flowchart TD
    A[Aplicação] -->|1. escreve| M[(Monólito Postgres)]
    A -->|2. registra a escrita| L[(Tabela de audit log)]
    L -->|3. catch-up aplica| R{Roteamento na aplicação:<br/>workspace_id → schema}
    BF[Backfill: 96 CPUs, ~3 dias<br/>compara versões, não sobrescreve o mais novo] --> R
    R --> S1[(Host 1: schema001 a 015)]
    R --> S2[(Host 2: schema016 a 030)]
    R --> S3[(... até 32 hosts e 480 schemas)]
    A -.->|dark read: lê dos dois e compara| M
    A -.->|dark read| R
```

## Resultados

- Cutover com cinco minutos de manutenção programada; sem necessidade de reverter.
- O post não traz métricas de desempenho depois da migração (latência, CPU, IOPS). Os resultados são qualitativos: usuários perceberam o produto mais rápido (o post cita um tuíte), e o risco de wraparound deixou de ser existencial por haver 480 tabelas `block` menores em vez de uma só. Esta última conclusão é **inferência** minha a partir da causa descrita; o post não mede o efeito sobre o vacuum.
- Capacidade reservada: 15 shards por banco permite subir de 32 para 40, 48 e outros números de hosts movendo schemas inteiros.
- **Acompanhamento em 2023** (outro post do Notion, "The Great Re-shard"): no fim de 2022 alguns shards passavam de 90% de CPU no pico e muitos estavam perto do limite de IOPS provisionado. Os 32 hosts viraram **96**, com instâncias e discos menores, e cada banco passou de 15 para 5 schemas lógicos, usando replicação lógica do Postgres (a sincronização caiu de 3 dias para 12 horas). Depois, o pico de CPU e de IOPS ficou em torno de 20% e o pior caso observado pelo usuário foi cerca de 1 segundo de spinner de "saving". É a única medição quantitativa do pós-sharding, e vem desse segundo post, não do de 2021. Mostra o valor dos shards lógicos: o número de schemas não mudou; só foram redistribuídos entre mais máquinas.

## Lição reaproveitável

Padrão: **muitos shards lógicos pequenos, poucos hosts físicos, roteamento por uma chave de tenant**, mais **migração com double-write + audit log + backfill idempotente por versão + dark reads**.

- Shards lógicos em quantidade com muitos divisores (480) desacoplam "quantos shards" de "quantas máquinas": crescer vira mover schemas, não repartir dados.
- Escolher como chave de partição o limite natural de consistência (aqui, workspace) mantém quase toda consulta e transação dentro de um shard.
- Planeje com limites numéricos (GB por tabela, TB por banco, IOPS) antes de decidir o número de shards.
- Backfill que compara versões torna a ordem entre backfill e replicação irrelevante.
- Lição declarada no próprio post: shardar mais cedo. Esperar o banco ficar sobrecarregado limitou o que podiam fazer (inclusive usar replicação lógica).

**Quando aplicar:** dados com um dono bem definido (tenant, workspace, conta) e acessos majoritariamente dentro dele; banco único chegando a limites de manutenção, não só de CPU.

**Quando não aplicar:** consultas que atravessam tenants o tempo todo; dados cujo maior cliente cabe mal num shard (**inferência**: um workspace gigante não se divide com essa chave, o post não discute); casos em que uma otimização no monólito (tuning de autovacuum, particionamento nativo, instância maior) ainda dá folga.

## Como usar numa entrevista

Cite em: "como você shardaria um banco relacional que cresceu demais", "como migrar dados de um banco para outro sem downtime", "quantos shards escolher", "o que você faria se o Postgres estiver perto do wraparound".

Frase pronta: "Eu usaria o tenant como chave de partição e criaria muito mais shards lógicos que hosts: o Notion foi de um monólito Postgres para 480 shards lógicos em 32 hosts, número com muitos divisores para poder crescer movendo schemas. Para migrar, double-write com audit log, backfill que compara versões e dark reads antes do cutover."

Aprofundamentos prováveis: por que não replicação lógica; como o roteamento sabe o shard de um workspace; como lidar com consulta entre workspaces; como validar a migração sem confiar só no autor.

## Ligações com o Atlas

- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): chave de partição, roteamento e custos entre shards.
- [Particionamento](../../assuntos/banco-de-dados/16-particionamento.md): por que o Notion preferiu tabelas separadas ao particionamento nativo.
- [Operação e saúde do banco](../../assuntos/banco-de-dados/24-operacao-e-saude-do-banco.md): vacuum, bloat e sinais de esgotamento.
- [Transações e níveis de isolamento](../../assuntos/banco-de-dados/12-transacoes-e-niveis-de-isolamento.md): MVCC e IDs de transação, origem do wraparound.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): distribuir chaves uniformemente em buckets.
- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): riscos do double-write e por que um log intermediário ajuda.
- [Coexistência e migração de dados do legado](../../assuntos/integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado.md): backfill, dupla leitura e cutover.
- Perguntas relacionadas: [Sharding vs replicação](../conceituais/05-sharding-vs-replicacao.md), [Migração de banco travou tabela](../incidentes/17-migracao-de-banco-travou-tabela.md).

## Referências

**Artigos/papers**
- Garrett Fidalgo (Notion), *Herding elephants: Lessons learned from sharding Postgres at Notion*, 2021 — https://www.notion.com/blog/sharding-postgres-at-notion — embasa: motivação (vacuum, TXID), alternativas recusadas, 480 shards em 32 hosts, limites de capacidade, double-write, backfill, dark reads, cutover (fonte primária da empresa)

**Blogs**
- Notion Engineering, *The Great Re-shard*, 2023 — https://www.notion.com/blog/the-great-re-shard — embasa: passagem de 32 para 96 hosts, 15 para 5 schemas por banco e resultados medidos de CPU e IOPS (fonte primária da empresa)

**Sites/guias de referência**
- PostgreSQL Documentation, *Routine Vacuuming*, seção "Preventing Transaction ID Wraparound Failures" — https://www.postgresql.org/docs/current/routine-vacuuming.html — embasa: XID de 32 bits, 2 bilhões de IDs de margem, parada de novos XIDs com menos de 3 milhões restantes
