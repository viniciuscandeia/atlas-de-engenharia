---
categoria: casos-reais
slug: uber-postgres-para-mysql
titulo: "Por que o Uber trocou Postgres por MySQL"
empresa: "Uber"
ano: 2016
dificuldade: senior
frequencia: alta
atlas: [banco-de-dados/08-armazenamento-interno-e-motores, banco-de-dados/09-indices, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/15-migrations-de-schema, banco-de-dados/24-operacao-e-saude-do-banco]
---

# Por que o Uber trocou Postgres por MySQL

## Contexto e escala

O Uber começou com um backend monolítico em Python sobre PostgreSQL. Com o tempo migrou para microsserviços e novas plataformas de dados; em muitos casos que antes usavam Postgres passou a usar o **Schemaless**, camada de sharding sobre MySQL (outro caso do Atlas). O post de Evan Klitzke, da equipe de infraestrutura, publicado em julho de 2016, explica as limitações do Postgres que pesaram na troca. A análise se baseia principalmente na série **Postgres 9.2** (o autor afirma que o design interno não mudou de forma significativa desde a 8.3). O Uber tinha master na Costa Oeste dos EUA e réplicas de recuperação de desastre na Costa Leste. O post não traz volume de dados nem QPS.

## O problema

O post lista problemas, todos ligados ao desenho físico do Postgres naquela época:

1. **Amplificação de escrita.** Uma linha atualizada vira uma **nova tupla** com novo `ctid` (posição física), e os índices apontam para o `ctid`. Atualizar um único campo exige no mínimo escrever a nova tupla e atualizar o índice da chave primária e todos os demais, mesmo os que cobrem colunas que não mudaram; tudo também vai ao WAL. Numa tabela com 12 índices, mudar um campo coberto por um só índice ainda propaga a mudança para os 12.
2. **Amplificação de replicação.** A replicação por streaming envia o WAL físico (mudanças em nível de byte). Entre costas, a banda era gargalo; em picos, o envio de WAL ao serviço de arquivos não acompanhava a taxa de geração.
3. **Corrupção de réplicas.** Um bug em algumas versões 9.2: na promoção de um novo master, réplicas tratavam errado a troca de timeline e aplicavam mal registros do WAL, deixando visíveis linhas que deveriam estar inativas (uma consulta por `id = 4` devolvia dois registros). A corrupção variava por réplica, e a correção foi ressincronizar todas a partir de um snapshot novo, retirando poucas por vez do balanceador. O bug está corrigido, mas o autor se preocupa por a replicação física propagar esse tipo de falha por toda a hierarquia.
4. **Sem MVCC pleno nas réplicas.** Como a réplica precisa aplicar o WAL, uma transação de leitura longa a bloqueia; passado um timeout, o Postgres cancela a transação. Resultado: réplicas segundos atrás do master e leituras canceladas (exemplo: transação aberta durante o envio de um e-mail, difícil de notar com ORMs).
5. **Upgrades caros.** A replicação física não funciona entre releases diferentes (master 9.3 com réplica 9.2). O processo de upgrade levou muitas horas; o Uber foi de 9.1 para 9.2 e não conseguiu repetir para 9.3, ficando com instâncias legadas em 9.2 enquanto a versão atual era a 9.5. O `pglogical` permite replicação lógica entre versões a partir da 9.4, mas não está na árvore principal.
6. **Um processo por conexão.** Passar de algumas centenas de conexões ativas era problemático; o pgbouncer ajudou, mas conexões "idle in transaction" causaram downtimes longos.
7. **Cache.** O Postgres depende do page cache do kernel; nas maiores réplicas, 768 GB de RAM, com cerca de 25 GB de RSS dos processos e mais de 700 GB no page cache. Cada leitura usa `lseek` e `read`, com troca de contexto.

## Por que a solução óbvia falhou

**Solução óbvia: ficar no Postgres e ajustar** (índices menos numerosos, mais réplicas, upgrade). O post descreve por que não bastava:

- os custos de amplificação e de replicação física estão no formato do armazenamento e do log, não numa configuração;
- o upgrade de versão com réplica física obrigava refazer todas as réplicas;
- o bug de corrupção mostrou que a mesma replicação física leva falhas a toda a árvore de réplicas.

**Nota de equilíbrio** (documentação do Postgres, não do post): o Postgres tem a otimização **HOT** (*heap-only tuples*), que evita novas entradas de índice quando nenhuma coluna indexada muda e há espaço na mesma página. O post não a menciona; é **inferência** minha que ela amenizaria parte do caso 1, mas não os pontos 2 a 5, e que a amplificação continua valendo quando a coluna alterada é indexada.

## Solução recomendada

O Uber passou os bancos principais para **MySQL com InnoDB**, geralmente por meio do Schemaless, e usa Cassandra em alguns casos especializados; instâncias legadas de Postgres continuam existindo. As vantagens do MySQL citadas no post:

- **Índice secundário aponta para a chave primária**, não para a posição física. Uma busca pelo índice secundário exige duas pesquisas (secundário, depois PK), pequena desvantagem. Em troca, atualizar uma linha mexe só nos índices dos campos alterados; mudanças em `birth_year` não tocam nos índices de nome. A documentação do MySQL confirma o desenho: cada registro de índice secundário contém as colunas da PK, e a PK é o índice clustered que guarda a linha.
- **Atualização no lugar** para tamanhos fixos; versões antigas vão para o *rollback segment*, e a limpeza (purge) é mais eficiente que as varreduras completas do autovacuum.
- **Replicação lógica** (por instrução, por linha ou mista): o log descreve linhas, não bytes. Rebalancear uma B-tree não corrompe o índice na réplica; falhas típicas são instruções puladas ou duplicadas, que causam inconsistência de dados mas não derrubam o banco. Réplicas têm MVCC verdadeiro, e leituras não bloqueiam a replicação. O formato muda raramente, então replicar entre versões e atualizar uma réplica por vez, promovendo uma delas, quase não gera downtime.
- **Buffer pool próprio** do InnoDB, com LRU em espaço de usuário, e **uma thread por conexão**, com menos overhead: o Uber chegava perto de 10 mil conexões concorrentes em algumas instâncias.

```mermaid
flowchart TD
    subgraph PG[Postgres 9.2 físico]
        U1[UPDATE de um campo] --> T1[nova tupla com novo ctid]
        T1 --> I1[atualiza TODOS os índices]
        I1 --> W1[WAL físico em bytes]
        W1 --> R1[réplica aplica bytes idênticos]
        R1 --> X1[bug de timeline = corrupção em cascata<br/>upgrade de versão exige refazer réplicas]
    end
    subgraph MY[MySQL InnoDB]
        U2[UPDATE de um campo] --> T2[linha alterada no lugar<br/>versão antiga no rollback segment]
        T2 --> I2[atualiza só índices dos campos alterados]
        I2 --> W2[log lógico: instruções ou linhas]
        W2 --> R2[réplica reaplica a mudança lógica<br/>entre versões diferentes]
    end
```

## Resultados

- O post **não traz** medidas antes e depois da migração (latência, vazão, tamanho de WAL). Os resultados são argumentos de desenho: menos escrita por UPDATE, replicação lógica, upgrades por réplica, mais conexões por instância (cerca de 10 mil em algumas).
- Dado concreto do lado Postgres: bug de réplicas em 9.2, upgrade de 9.1 para 9.2 que não foi repetido para 9.3.
- Cuidado ao citar: o artigo foi muito discutido depois; trate-o como a visão de uma empresa com carga e histórico específicos, não como veredito sobre o Postgres atual. As limitações são da série 9.2 usada na análise; a documentação do Postgres traz hoje recursos (como HOT e o pglogical citado, depois incorporado ao núcleo como replicação lógica, **inferência** a confirmar na documentação da versão em uso) que mudam parte do cenário.

## Lição reaproveitável

Padrão: **avaliar o motor de armazenamento pelo custo físico de escrita e pelo modelo de replicação, não só pelo SQL.**

- Pergunte: quantas escritas físicas custa um UPDATE com N índices? O índice aponta para posição física ou para a chave primária?
- Replicação física é simples e copia tudo (inclusive bugs); a lógica custa mais para o motor e permite versões diferentes entre master e réplica, o que viabiliza upgrade gradual.
- Avalie o processo de upgrade e de failover como requisito, não só desempenho em regime.
- Chave primária curta importa quando índices secundários a copiam (InnoDB).

**Quando aplicar:** tabelas com muitos índices e muita atualização, replicação entre regiões com banda limitada, necessidade de upgrade sem parar.

**Quando não aplicar:** cargas mais de leitura que de atualização, ou que usam bem HOT e replicação lógica atuais; trocar de motor é migração cara e só vale com a dor medida. Não use o post como argumento de "Postgres não escala".

## Como usar numa entrevista

Cite em: "Postgres ou MySQL?", "como a replicação funciona e quais seus riscos", "por que um UPDATE pode ser caro", "como você faria upgrade de banco sem downtime", "como escolher um banco para escrita pesada".

Frase pronta: "Eu compararia o custo físico do UPDATE e o tipo de replicação. O Uber relatou, no Postgres 9.2, que cada atualização escrevia nova tupla e atualizava todos os índices, e que a replicação física enviava bytes, o que ampliava o tráfego entre costas e impedia upgrade de versão com réplicas. No InnoDB o índice secundário guarda a PK e a replicação é lógica. Hoje eu checaria se HOT e replicação lógica já resolvem."

Aprofundamentos prováveis: o que é WAL e por que físico versus lógico; MVCC em réplica e cancelamento de consulta longa; índice secundário apontando para PK versus ctid; por que processo por conexão limita.

## Ligações com o Atlas

- [Armazenamento interno e motores](../../assuntos/banco-de-dados/08-armazenamento-interno-e-motores.md): tuplas, MVCC, rollback segment, buffer pool.
- [Índices](../../assuntos/banco-de-dados/09-indices.md): índice secundário apontando para PK ou para posição física.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): replicação física versus lógica e atraso de réplica.
- [Transações e níveis de isolamento](../../assuntos/banco-de-dados/12-transacoes-e-niveis-de-isolamento.md): MVCC e leitura longa.
- [Migrations de schema](../../assuntos/banco-de-dados/15-migrations-de-schema.md): evolução e upgrade sem parar.
- [Operação e saúde do banco](../../assuntos/banco-de-dados/24-operacao-e-saude-do-banco.md): autovacuum, conexões e page cache.
- Perguntas relacionadas: [Leitura de réplica com dado atrasado](../incidentes/19-leitura-de-replica-com-dado-atrasado.md), [Pool de conexões esgotado](../incidentes/03-pool-de-conexoes-esgotado.md), [SQL vs NoSQL](../conceituais/04-sql-vs-nosql.md).

## Referências

**Blogs**
- Evan Klitzke (Uber Engineering), *Why Uber Engineering Switched from Postgres to MySQL*, 2016 — https://www.uber.com/blog/postgres-to-mysql-migration/ — embasa: todos os problemas do Postgres 9.2, as vantagens do InnoDB e a conclusão (fonte primária da empresa)

**Sites/guias de referência**
- PostgreSQL Documentation, *Heap-Only Tuples (HOT)* — https://www.postgresql.org/docs/current/storage-hot.html — embasa: a otimização que evita novas entradas de índice quando nenhuma coluna indexada muda
- MySQL Reference Manual, *Clustered and Secondary Indexes* — https://dev.mysql.com/doc/refman/8.0/en/innodb-index-types.html — embasa: índice secundário contém as colunas da chave primária; PK como índice clustered
