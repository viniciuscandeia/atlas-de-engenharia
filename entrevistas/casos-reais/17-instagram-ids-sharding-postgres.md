---
categoria: casos-reais
slug: instagram-ids-sharding-postgres
titulo: "Como o Instagram gera IDs e faz sharding lógico no Postgres"
empresa: "Instagram"
ano: 2012
dificuldade: senior
frequencia: alta
atlas: [banco-de-dados/18-sharding, banco-de-dados/16-particionamento, banco-de-dados/17-replicacao-e-replicas-de-leitura, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo, tempo-dinheiro-e-identificadores/11-identificadores-sequenciais, banco-de-dados/15-migrations-de-schema]
---

# Como o Instagram gera IDs e faz sharding lógico no Postgres

## Contexto e escala

O Instagram, rede de fotos, apresentou em abril de 2012 na reunião do grupo de usuários de PostgreSQL de São Francisco (SFPUG) a palestra "Sharding @ Instagram", de Mike Krieger, cofundador da empresa. Números dos slides: mais de 30 milhões de usuários em menos de 2 anos; a empresa começou em uma única máquina em Los Angeles, mudou para a EC2 (nuvem da Amazon) e chegou a um ponto em que a maior máquina disponível lá tinha 68 GB de RAM.

A pilha na época: PostgreSQL como dado canônico, Redis para feeds, listas e conjuntos, memcache como cache de objetos. A trajetória descrita nos slides tem três fases: tudo pelo ORM do Django; particionamento vertical (tabelas de fotos num banco próprio, por meio de roteadores de banco do Django); e, quando o banco de fotos passou de 60 GB, particionamento horizontal, o sharding.

Limitação das fontes: o post de blog "Sharding & IDs at Instagram" (instagram-engineering.com), de mesmo tema, não pôde ser aberto (a conexão foi recusada e o espelho no Medium respondeu 403). Os detalhes abaixo vêm só dos slides da palestra. O que os slides não explicam (por exemplo, por que cada alternativa de ID foi descartada) está marcado como lacuna ou **inferência**.

## O problema

Dois problemas, um na sequência do outro.

1. **Dividir os dados.** O banco de fotos crescia além do que uma máquina comportava, e a empresa tinha uma equipe pequena sem experiência em sharding ("surely we'll have hired someone experienced before we actually need to shard", diz um slide, e acrescenta que isso nunca acontece). Os requisitos que a palestra lista para a solução: baixa complexidade operacional e de código, expansão fácil de capacidade e baixo impacto de desempenho na aplicação.
2. **Gerar IDs únicos depois de dividir.** Com os dados em vários bancos, a sequência de auto incremento de um banco único deixa de servir. Os requisitos dos slides: o ID deve ser ordenável por tempo sem consulta, caber em 64 bits e ter baixa complexidade operacional.

## Por que a solução óbvia falhou

**Sharding.** O slide "evaluated solutions" cita: alternativas NoSQL, o proxy de sharding do Skype, particionamento por intervalo ou data, e fazer no próprio Postgres. A palestra afirma que, na época, nenhuma das soluções externas estava à altura de ser o banco primário. O desenho óbvio, um shard por máquina física, tem a falha clássica: para adicionar capacidade é preciso redistribuir os dados entre máquinas, e o mapeamento ficaria colado ao hardware.

**IDs.** Os slides listam as opções que pesquisaram: ticket servers, UUID, Snowflake do Twitter e IDs gerados na aplicação à la Mongo. A palestra não registra o motivo do descarte de cada uma. **Inferência** sobre os motivos, a partir dos requisitos dos próprios slides: UUID de 128 bits não cabe em 64 bits nem é ordenável por tempo; ticket servers e o serviço Snowflake acrescentam um componente a operar, contra o requisito de baixa complexidade operacional. O argumento positivo do slide é outro: "o banco já é bom em incrementar sequências".

## Solução recomendada

**Sharding lógico por schema.** A ideia dos slides: criar milhares de shards lógicos, mapeados em um número bem menor de servidores físicos.

- O shard lógico é um *schema* do PostgreSQL (o nível entre banco e tabela), criado em lote com o Fabric, uma ferramenta de execução paralela de tarefas. Cada máquina tem vários schemas (`shard0`, `shard1`, ...) com as mesmas tabelas (por exemplo, `photos_by_user`).
- A aplicação calcula `shard_key % número_de_shards_lógicos`; na maioria dos casos a chave é o `user_id`. Um mapa (`SHARD_TO_DB`) leva cada shard lógico a uma máquina. Em vez do ORM do Django, a empresa escreveu uma camada simples de acesso (`select`, `update`, `insert`, `delete`) que recebe a chave de shard.
- Consultas que cruzam shards na mesma máquina usam `UNION ALL`; a biblioteca divide as subconsultas por shard e por máquina e as executa em paralelo, no nível da máquina. A paralelização entre máquinas aparece como melhoria futura.

**Expansão sem remapear chaves.** Exemplo dos slides: 8 shards lógicos em 2 máquinas (A com 0 a 3, B com 4 a 7) passam a 4 máquinas. O procedimento mostrado é criar um standby por replicação de streaming da máquina (com `repmgr standby clone`), promovê-lo e atualizar o mapa, de modo que o shard lógico continua o mesmo e muda só a máquina que o hospeda. O PgBouncer (pool de conexões) esconde da aplicação a mudança de máquina. Condição: é preciso ter mais shards lógicos que físicos. Como cada schema é um conjunto de arquivos separado, apagar os schemas que sobraram na máquina de origem não gera I/O de varredura nem "queijo suíço" na tabela. Custo declarado: cerca de 30 segundos de manutenção para publicar o novo mapa (os slides sugerem um modo somente leitura para evitar isso).

**IDs dentro do Postgres.** Layout de 64 bits dos slides:

| Campo | Bits |
|---|---|
| Tempo em milissegundos desde uma época própria | 41 |
| ID do shard lógico | 13 |
| ID de sequência | 10 |

A função PL/pgSQL `insta5.next_id` (um exemplo do shard 5) lê o relógio com `clock_timestamp()`, tira o resto por 1024 do `nextval` da sequência do próprio schema, e compõe: `(agora - época) << 23 | shard_id << 10 | sequência`. A época do slide é 1314220021721 ms (24 de agosto de 2011, conta nossa). Cada schema tem sua sequência e carrega seu `shard_id` na própria função.

Contas com os números da fonte: 13 bits dão 2^13 = 8.192 shards lógicos; 10 bits dão 1.024 IDs por milissegundo por shard, ou cerca de 1,02 milhão por segundo por shard; 41 bits de milissegundos duram 2^41 ms ≈ 69,7 anos, até cerca de 2081 (**inferência** de cálculo, o slide não diz).

```mermaid
flowchart TD
    A[Aplicação\nshard_key, em geral user_id] --> B[shard lógico =\nshard_key mod N]
    B --> C[mapa SHARD_TO_DB\nlógico para físico]
    C --> D[PgBouncer\nabstrai a máquina]
    D --> E[Máquina A\nschemas shard0..shard3]
    D --> F[Máquina B\nschemas shard4..shard7]
    E --> G[insta_n.next_id\ntempo 41 + shard 13 + seq 10]
    F --> G
    G --> H[ID de 64 bits\nordenável e com o shard embutido]
```

O shard do ID: o slide mostra `shard_id = id ^ ((id >> 23) << 23)`, que na verdade isola os 23 bits baixos (shard e sequência juntos). Para obter só o shard seria `(id >> 10) & 0x1FFF` (**inferência**, correção minha ao slide). O timestamp se recupera com `época + (id >> 23)`.

Prós e contras do esquema de IDs, nos próprios slides: unicidade garantida em 64 bits e pouco custo de CPU; contra, IDs grandes desde o início. A palestra relata centenas de milhões de IDs gerados assim, sem problemas.

## Resultados

Os slides não trazem ganhos medidos de latência ou vazão do sharding. Os fatos medidos são de escala e de operação: mais de 30 milhões de usuários em menos de 2 anos com um banco de dados PostgreSQL como núcleo; centenas de milhões de IDs gerados pelo esquema sem problemas; economia de mais de 20 GB em alguns bancos ao reescrever tabelas em ordem de índice com a ferramenta pg_reorg (ganho de outro assunto, a compactação, citado no mesmo slide como alternativa antes de refazer o sharding); e manutenção de cerca de 30 segundos para publicar um novo mapa de shards. A conclusão da palestra: "não é preciso abrir mão da durabilidade e dos recursos do PostgreSQL para fazer sharding" e "não faça sharding até precisar, mas não superestime a dificuldade".

## Lição reaproveitável

Padrão: **shards lógicos em número muito maior que o de máquinas, mais ID que carrega o shard**.

1. Desacople o endereço lógico do dado (shard lógico) do endereço físico (máquina). Reequilibrar vira copiar um shard lógico e trocar uma linha do mapa, sem recalcular a que shard cada chave pertence.
2. Embuta o shard no ID. Qualquer ID diz em que shard está, sem consulta ao diretório, e o tempo nos bits altos mantém a ordenação aproximada.
3. Gere o ID onde o dado mora (função no banco), reaproveitando a sequência do banco, em vez de operar um serviço de IDs separado.

**Quando aplicar:** uma equipe pequena com banco relacional que precisa crescer além de uma máquina, preservando transações e SQL dentro de um shard; acesso quase sempre por uma chave (como o usuário).

**Quando não aplicar:** consultas que atravessam muitos shards (os slides citam que o esquema não é bom para varreduras de intervalo entre shards); transações entre shards diferentes; ou quando a escala permite ficar numa só máquina com réplicas de leitura (sharding é complexidade que se paga). Hoje há ferramentas prontas de sharding transparente; ainda assim a ideia de shard lógico se mantém.

## Como usar numa entrevista

Cite em: "como fazer sharding de um banco relacional", "como escolher a chave de shard e reequilibrar", "projete um gerador de ID único", "como adicionar máquinas sem remapear tudo" e "hash consistente ou mapa de shards".

Frase pronta: "Eu criaria milhares de shards lógicos, um schema do Postgres por shard, mapeados em poucas máquinas por uma tabela de mapeamento. Assim, para crescer, clono o shard por replicação de streaming e atualizo o mapa. O ID tem 64 bits, com 41 de tempo, 13 de shard e 10 de sequência, gerado por função no próprio banco, como o Instagram fez em 2012."

Aprofundamentos prováveis: por que mapa explícito em vez de hash consistente (aqui o número de shards lógicos é fixo, só o mapa muda); escolha da chave de shard (usuário) e o problema de consultas que cruzam usuários; como o relógio de cada máquina afeta o ID (ordem só aproximada entre shards; a unicidade depende da sequência do shard, **inferência**); como evitar a janela de manutenção de 30 segundos.

## Ligações com o Atlas

- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): chave de shard, roteamento e reequilíbrio.
- [Particionamento](../../assuntos/banco-de-dados/16-particionamento.md): do particionamento vertical ao horizontal, passo a passo da trajetória do Instagram.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): a replicação de streaming usada para clonar um shard em outra máquina.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): a alternativa ao mapa explícito de shards lógicos.
- [Identificadores ordenáveis por tempo](../../assuntos/tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo.md): o formato de 41 bits de tempo.
- [Identificadores sequenciais](../../assuntos/tempo-dinheiro-e-identificadores/11-identificadores-sequenciais.md): a sequência do banco, que o ID reaproveita.
- [Migrations de schema](../../assuntos/banco-de-dados/15-migrations-de-schema.md): criar milhares de schemas idênticos em lote.
- Perguntas relacionadas: [Sharding vs replicação](../conceituais/05-sharding-vs-replicacao.md), [Consistent hashing](../conceituais/18-consistent-hashing.md), [Gerador de ID único](../system-design/30-gerador-de-id-unico.md).

## Referências

**Artigos/papers**
- Mike Krieger (Instagram), *Sharding @ Instagram*, SFPUG, abril de 2012, slides — https://media.postgresql.org/sfpug/instagram_sfpug.pdf — embasa: escala, fases, shards lógicos por schema, mapa lógico para físico, expansão por replicação, PgBouncer, layout 41/13/10, função PL/pgSQL, época, limitações (fonte primária da empresa)

**Blogs**
- Flickr Engineering, *Ticket Servers: Distributed Unique Primary Keys on the Cheap* — https://code.flickr.net/2010/02/08/ticket-servers-distributed-unique-primary-keys-on-the-cheap/ — embasa: alternativa de ticket servers (IDs ímpares e pares em dois bancos) que os slides listam como opção pesquisada (outra empresa)

**Sites/guias de referência**
- PostgreSQL, documentação oficial, *CREATE SEQUENCE* — https://www.postgresql.org/docs/current/sql-createsequence.html — embasa: `nextval` entrega valores distintos entre sessões e nunca é revertido; com `CACHE` maior que 1 só há garantia de valores distintos, não de ordem; geração de lacunas
- Wikipédia, *Snowflake ID* — https://en.wikipedia.org/wiki/Snowflake_ID — embasa: o Instagram aparece como adotante de uma variante do formato com 13 bits de shard
