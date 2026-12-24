---
assunto: banco-de-dados
resumo: Modelagem, desempenho, concorrência, evolução, escala e operação de bancos de dados, com foco em sistemas transacionais e fronteira com análise.
quando_ler: Ao modelar ou alterar esquema, escrever consulta ou acesso a dados, diagnosticar lentidão, lock ou atraso de réplica, planejar migration, particionamento, sharding, CDC ou escolher o modelo de dados.
---

# Banco de dados: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist e antipadrões.

## Regras-núcleo

1. DEVE declarar chave em toda tabela, incluindo chaves candidatas alternativas com UNIQUE, porque tabela SQL é bag e duplicatas quebram agregações e junções. Ver [01](01-fundamentos-do-modelo-relacional.md), [04](04-chaves-e-integridade-referencial.md).
2. DEVE testar ausência com IS NULL ou IS [NOT] DISTINCT FROM e usar NOT EXISTS em vez de NOT IN com coluna anulável, porque a lógica de três valores devolve resultado vazio ou errado em silêncio. Ver [01](01-fundamentos-do-modelo-relacional.md).
3. DEVE levantar dependências funcionais a partir de regras de negócio e buscar BCNF (mínimo 3FN) em esquema transacional; relaxar só com evidência medida, porque redundância sem dono gera anomalias. Ver [03](03-modelagem-logica-e-normalizacao.md), [06](06-desnormalizacao-consciente.md).
4. DEVE usar FK em todo relacionamento dentro do mesmo banco, com índice na coluna filha e ação ON DELETE explícita, e manter NOT NULL e CHECK como padrão, porque o banco é a única barreira que vale para todo escritor. Ver [04](04-chaves-e-integridade-referencial.md).
5. DEVERIA escolher o menor tipo que cobre o domínio com folga, numérico exato para dinheiro, 64 bits para chave gerada por sequência e chave primária curta, estável e crescente em tabela clusterizada, porque a chave é copiada em todo índice secundário e estourá-la em produção exige reescrever a tabela. Ver [05](05-modelagem-fisica-e-tipos-de-dados.md).
6. DEVE projetar índices a partir das consultas reais: igualdade primeiro, intervalo depois, prefixo à esquerda, predicado sem função na coluna; criar sem bloqueio em tabela viva, porque índice errado custa escrita e não ajuda leitura. Ver [09](09-indices.md).
7. DEVE medir com plano real e comparar linhas estimadas e reais antes de otimizar; corrigir estatísticas antes de forçar plano; priorizar por tempo total acumulado, porque erro de cardinalidade é a causa dominante de plano ruim. Ver [10](10-otimizacao-de-consultas.md).
8. DEVE eliminar N+1 por caso de uso, parametrizar todo valor, paginar por keyset, dimensionar o pool pelo hardware do banco (pool pequeno com fila) e definir timeouts por papel, porque a aplicação satura o banco antes do hardware. Ver [11](11-acesso-a-dados-pela-aplicacao.md).
9. NUNCA presumir garantia pelo nome do nível de isolamento; DEVE tratar ler-calcular-escrever como lost update e invariante multilinha como write skew, porque o mesmo nome significa garantias diferentes entre bancos. Ver [12](12-transacoes-e-niveis-de-isolamento.md).
10. DEVE tratar deadlock, falha de serialização e timeout de lock como normais: repetir a transação inteira com limite, backoff e jitter; adquirir locks em ordem global; manter transações curtas e sem chamada externa. Ver [12](12-transacoes-e-niveis-de-isolamento.md), [13](13-locks-e-contencao-no-banco.md).
11. DEVE aplicar DDL com timeout curto de espera por lock e repetição, índice em modo concorrente, constraints em duas fases e mudança incompatível por expandir-migrar-contrair, porque DDL na fila de locks bloqueia todo o tráfego da tabela. Ver [15](15-migrations-de-schema.md), [13](13-locks-e-contencao-no-banco.md).
12. EVITAR lógica de negócio mutável em trigger; DEVERIA preferir constraint declarativa, coluna gerada, view, função, procedure e trigger, nesta ordem, porque trigger é efeito colateral invisível. Ver [14](14-logica-no-banco.md).
13. DEVE tratar réplica assíncrona como defasada: leitura que decide escrita vai ao líder, garantir ler as próprias escritas, cercar o líder antigo antes de escolher a réplica e promover só réplica alcançada, porque split-brain perde escritas. Ver [17](17-replicacao-e-replicas-de-leitura.md).
14. EVITAR particionar ou shardear sem evidência medida e sem esgotar índice, cache, réplica e hardware; chave de partição ou shard DEVE estar nas consultas dominantes e na PK, porque ambos removem junções, FKs e transações globais. Ver [16](16-particionamento.md), [18](18-sharding.md).
15. DEVE partir dos padrões de acesso e das garantias exigidas ao escolher o modelo de dados; relacional de uso geral é o padrão, e cache, busca e analítico são derivados reconstruíveis de uma fonte única de verdade. Ver [19](19-escolha-do-modelo-de-dados.md), [20](20-modelagem-nao-relacional.md), [23](23-cdc-captura-de-mudancas.md).
16. DEVE manter a limpeza de versões mortas ativa e monitorar horizonte preso, idade de IDs de transação e slots parados, porque transação longa causa bloat global e risco de parada de escrita. Ver [08](08-armazenamento-interno-e-motores.md), [24](24-operacao-e-saude-do-banco.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos do modelo relacional](01-fundamentos-do-modelo-relacional.md) | Chaves, dependências, álgebra, bags, NULL e lógica de três valores | Consulta com resultado estranho, NULL, junção externa, NOT IN |
| 02 | [Modelagem conceitual](02-modelagem-conceitual.md) | ER/EER, cardinalidade, participação, entidade associativa e fraca, especialização | Domínio novo, antes de criar tabelas |
| 03 | [Modelagem lógica e normalização](03-modelagem-logica-e-normalizacao.md) | Mapeamento ER para relacional, 1FN a 5FN e BCNF, decomposição | Converter modelo em tabelas, revisar redundância |
| 04 | [Chaves e integridade referencial](04-chaves-e-integridade-referencial.md) | Chave natural/substituta, UNIQUE, FK, CHECK, constraints adiáveis | Definir chaves e constraints, remover FK |
| 05 | [Modelagem física e tipos](05-modelagem-fisica-e-tipos-de-dados.md) | Tipos, chave física, enum x domínio, JSON, valores grandes, ordem de colunas | Escolher tipos e chave primária, tabela grande |
| 06 | [Desnormalização consciente](06-desnormalizacao-consciente.md) | Derivado x snapshot, políticas de atualização, visão materializada, contadores | Pensar em coluna redundante ou tabela de resumo |
| 07 | [Padrões de modelagem recorrentes](07-padroes-de-modelagem-recorrentes.md) | Árvores, herança, polimorfismo, EAV, temporal, estados, listas, grafos | Hierarquia, histórico, tipos variáveis, estados |
| 08 | [Armazenamento interno e motores](08-armazenamento-interno-e-motores.md) | Páginas, buffer, B-tree x LSM, WAL, checkpoint, MVCC, linha x coluna | Durabilidade, bloat, escolha de motor |
| 09 | [Índices](09-indices.md) | Composto, parcial, expressão, cobertura, estruturas, auditoria, criação online | Consulta lenta, criar ou remover índice |
| 10 | [Otimização de consultas](10-otimizacao-de-consultas.md) | Custo, estatísticas, planos, junções, sargabilidade, paginação, regressão de plano | Diagnosticar plano ruim |
| 11 | [Acesso a dados pela aplicação](11-acesso-a-dados-pela-aplicacao.md) | N+1, ORM, parametrização, pool, timeouts, paginação, lotes, upsert, roteamento | Código de persistência, pool, carga em lote |
| 12 | [Transações e isolamento](12-transacoes-e-niveis-de-isolamento.md) | ACID, anomalias, níveis, snapshot isolation, serializable, retentativa | Concorrência incorreta, escolher nível |
| 13 | [Locks e contenção](13-locks-e-contencao-no-banco.md) | Modos de lock, deadlock, SKIP LOCKED, versão otimista, fila de DDL | Bloqueios, deadlocks, fila no banco |
| 14 | [Lógica no banco](14-logica-no-banco.md) | Views, funções, procedures, triggers, colunas geradas, testes | Decidir banco x aplicação |
| 15 | [Migrations de schema](15-migrations-de-schema.md) | Expandir-contrair, DDL seguro, backfill, tabela sombra, CI | Qualquer mudança de esquema em produção |
| 16 | [Particionamento](16-particionamento.md) | Intervalo, lista, hash, pruning, índices locais, ciclo de vida, migração | Tabela muito grande, retenção por tempo |
| 17 | [Replicação e réplicas de leitura](17-replicacao-e-replicas-de-leitura.md) | Topologias, atraso, quórum, promoção, split-brain, roteamento | Réplicas, failover, leitura defasada |
| 18 | [Sharding](18-sharding.md) | Chave de shard, shards lógicos, co-localização, resharding online | Esgotado o vertical e o particionamento local |
| 19 | [Escolha do modelo de dados](19-escolha-do-modelo-de-dados.md) | Eixos de decisão, relacional com JSON, poliglota, ADR | Decidir tipo de banco |
| 20 | [Modelagem não relacional](20-modelagem-nao-relacional.md) | Agregados, chaves de partição, tabela única, grafos, versão de esquema | Já escolhido documento, chave-valor ou grafo |
| 21 | [OLTP, OLAP e colunar](21-oltp-olap-e-armazenamento-colunar.md) | Cargas, colunar, MPP, lakehouse, HTAP, isolar análise do OLTP | Análise pesando no banco transacional |
| 22 | [Modelagem dimensional](22-modelagem-dimensional.md) | Grão, fatos, estrela, dimensões conformadas, SCD, Data Vault | Montar warehouse ou mart |
| 23 | [CDC](23-cdc-captura-de-mudancas.md) | Log, snapshot incremental, ordem, ao menos uma vez, slots | Propagar mudanças a outro sistema |
| 24 | [Operação e saúde do banco](24-operacao-e-saude-do-banco.md) | Vacuum, wraparound, estatísticas, conexões, memória, upgrade | Rotina operacional, incidente, upgrade |

## Ordem de leitura sugerida

- Sistema novo: 02, 03, 04, 05, 09, 11, 12, 15, 19.
- Problema de performance: 10, 09, 11, 08, 24; depois 05 e 06 se o esquema for a causa.
- Bug de concorrência ou travamento: 12, 13, 11; depois 15 se envolver DDL.
- Resultado de consulta estranho: 01, depois 10.
- Crescimento de volume: 09, 10, 16, 17, 18, 21; antes de 18, esgote 09, 10 e 16.
- Mudança de esquema em produção: 15, 13, 04, 06.
- Hierarquia, histórico, tipos variáveis: 07, depois 05.
- Escolher ou trocar de modelo de dados: 19, 20, 08, 23.
- Análise e relatórios: 21, 22, 23, 17.
- Operação e incidente: 24, 08, 13, 17.
- Lógica no banco ou ORM: 14, 11, 04.

## Bibliografia essencial

Livros:

- Kleppmann, Designing Data-Intensive Applications. https://dataintensive.net/ (tópicos 08, 12, 13, 16, 17, 18, 19, 20, 21, 23)
- Karwin, SQL Antipatterns, Volume 1. https://pragprog.com/titles/bksap1/sql-antipatterns-volume-1/ (04, 05, 06, 07, 14)
- Winand, SQL Performance Explained e Use The Index, Luke. https://use-the-index-luke.com/ (09, 10, 11)
- Silberschatz, Korth, Sudarshan, Database System Concepts. https://www.db-book.com/ (01, 03)
- Petrov, Database Internals. https://www.databass.dev/ (08, 17, 18)
- Ambler e Sadalage, Refactoring Databases. https://databaserefactoring.com/ (14, 15)
- Kimball e Ross, The Data Warehouse Toolkit. https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/books/data-warehouse-dw-toolkit/ (21, 22)
- Sadalage e Fowler, NoSQL Distilled. https://www.martinfowler.com/books/nosql.html (19, 20)
- Suzuki, The Internals of PostgreSQL. https://www.interdb.jp/pg/ (08)

Artigos e papers:

- Berenson et al., A Critique of ANSI SQL Isolation Levels. https://arxiv.org/pdf/cs/0701157 (12)
- Ports e Grittner, Serializable Snapshot Isolation in PostgreSQL. https://www.vldb.org/pvldb/vol5/p1850_danrkports_vldb2012.pdf (12)
- Leis et al., How Good Are Query Optimizers, Really? https://www.vldb.org/pvldb/vol9/p204-leis.pdf (10)
- DeCandia et al., Dynamo. https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf (17, 18, 20)
- O'Neil et al., The Log-Structured Merge-Tree. https://www.cs.umb.edu/~poneil/lsmtree.pdf (08)
- Terry et al., Session Guarantees for Weakly Consistent Replicated Data. https://www.cs.cornell.edu/courses/cs734/2000fa/cached%20papers/SessionGuaranteesPDIS_1.html (17)
- Stonebraker e Pavlo, What Goes Around Comes Around... And Around. https://db.cs.cmu.edu/papers/2024/whatgoesaround-sigmodrec2024.pdf (19)
- Andreakis e Papapanagiotou, DBLog. https://arxiv.org/abs/2010.12597 (23)
- Birler e Neumann, IN/NOT IN com NULL. https://db.in.tum.de/~birler/papers/inpred.pdf (01)

Documentação e artigos de engenharia de referência:

- Documentação oficial de bancos relacionais, em especial https://www.postgresql.org/docs/current/ e https://dev.mysql.com/doc/refman/8.4/en/ (quase todos os tópicos).
- Fowler, Patterns of Enterprise Application Architecture e artigos sobre dados temporais. https://martinfowler.com/articles/bitemporal-history.html (07, 14, 15)
- Hermitage e Jepsen, testes independentes de isolamento. https://github.com/ept/hermitage e https://jepsen.io/analyses (12, 19)
- Curso CMU 15-445. https://15445.courses.cs.cmu.edu/fall2024/schedule.html (01, 08, 10)

Fontes completas por tópico: `_pesquisa/fontes/banco-de-dados.md`.
