---
categoria: incidentes
slug: migracao-de-banco-travou-tabela
titulo: "Uma migração de banco travou a tabela em produção: como alterar tabelas grandes sem downtime?"
dificuldade: senior
frequencia: media
atlas: [banco-de-dados/15-migrations-de-schema, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/09-indices, entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao, entrega-continua/12-rollback-e-roll-forward, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao]
---

# Uma migração de banco travou a tabela em produção: como alterar tabelas grandes sem downtime?

## Cenário

Durante o deploy das 15h, o pipeline executa uma migração de schema num PostgreSQL de produção (tabela `pedidos`, ~40 milhões de linhas, ~200 requisições por segundo). A migração adiciona uma coluna `NOT NULL` e uma chave estrangeira. No ambiente de homologação, com a tabela pequena, ela levava 200 ms. Em produção, depois de 40 segundos, o alerta de erro 5xx dispara: a API de pedidos não responde, o pool de conexões esgota e o deploy está "pendurado". Nada foi derrubado pelo pipeline; as consultas simplesmente **pararam de andar**. É o padrão descrito no relato do dev.to, em que um `ADD COLUMN ... NOT NULL` em tabela de 38 milhões de linhas deixou a aplicação fora do ar por 42 minutos, e no do GoCardless, em que uma migração que rodava em centenas de milissegundos num backup causou ~15 s de indisponibilidade por conta de **espera de lock**, não de duração. O entrevistador quer duas respostas: como apagar o incêndio agora e como fazer o trabalho de forma segura da próxima vez.

## Perguntas a fazer

- **A migração ainda está rodando ou terminou?** Se está pendente na fila de locks, matá-la resolve; se está executando uma reescrita de tabela, o rollback também custa tempo.
- **O que ela está fazendo e qual lock pediu ou segura?** `ALTER TABLE` pede `ACCESS EXCLUSIVE` em quase todas as formas, o que bloqueia até `SELECT` simples.
- **Quem está segurando o lock que ela espera?** Uma transação longa (relatório, job, sessão `idle in transaction`) à frente na fila.
- **A migração é reversível?** Adicionar coluna sim; remover coluna ou alterar tipo com `USING` perde informação ou exige reescrita.
- **O código novo depende da mudança?** Se o deploy da aplicação já foi feito esperando a coluna, reverter só o schema quebra a aplicação.
- **Há réplicas, replicação lógica ou ferramentas de CDC** que podem travar ou atrasar com a migração?
- **Qual a janela de manutenção real e o RTO?** Se há janela, a abordagem pode ser mais simples; se for 24×7, a abordagem em fases é obrigatória.

## Mitigação imediata

Primeiro identifique o que está bloqueando o quê. No PostgreSQL:

```sql
-- sessões esperando lock e quem as bloqueia
SELECT pid, pg_blocking_pids(pid) AS bloqueado_por,
       wait_event_type, wait_event, now() - query_start AS espera, left(query, 90) AS query
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;

-- a migração em si e transações antigas que podem estar segurando locks
SELECT pid, state, now() - xact_start AS idade_transacao, left(query, 90) AS query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start;
```

Ações, em ordem:

1. **Cancelar a migração pendurada**: `SELECT pg_cancel_backend(<pid_da_migracao>)`; se não bastar, `pg_terminate_backend`. A fila de consultas atrás do `ALTER TABLE` começa a andar imediatamente. Se a migração estiver **dentro de uma transação**, ela faz rollback e solta os locks.
2. **Se a causa é uma transação longa à frente na fila** (a migração só espera por ela), cancelar a transação longa **ou** a migração, o que for menos arriscado: normalmente a migração, que é refeita depois.
3. **Se a migração já estava reescrevendo a tabela** (`ALTER COLUMN TYPE`, coluna com valor padrão volátil), pare e avalie: matar causa rollback que também leva tempo, e o banco pode ficar sob carga de I/O; o `pg_stat_progress_*` e o tamanho do WAL ajudam a decidir. Fora do ar, restaure o serviço por degradação (modo leitura, página de manutenção) enquanto a operação termina ou desfaz.
4. **Conter a cascata**: reduzir o pool, ativar *circuit breaker* na aplicação, pausar jobs que atingem a tabela; as conexões enfileiradas esgotam o pool e transformam um bloqueio de uma tabela em queda total.
5. **Reverter o deploy da aplicação** se ele depende do schema novo.
6. **Verificar rastros**: índice `INVALID` deixado por `CREATE INDEX CONCURRENTLY` cancelado (`SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid`), constraint pendente, versão da migração marcada como aplicada pela metade.
7. **Comunicar e registrar a linha do tempo**; a correção definitiva vem depois, planejada.

## Diagnóstico

O ponto central é uma **fila de locks**. Pelo manual do PostgreSQL, só um lock `ACCESS EXCLUSIVE` bloqueia um `SELECT` comum, e `ALTER TABLE` o pede por padrão ("unless explicitly noted"). Se alguém já segura um lock leve (uma consulta longa com `ACCESS SHARE`), o `ALTER TABLE` **espera**; e **toda consulta nova** sobre a tabela entra na fila atrás dele, porque o `ACCESS SHARE` de uma nova leitura conflita com o `ACCESS EXCLUSIVE` pendente. Uma migração que roda em 200 ms, esperando 30 s por uma transação longa, paralisa a tabela por 30 s. O relato do GoCardless descreve exatamente isso: um `SELECT` longo segurando `AccessShare`, o `ALTER TABLE` enfileirado, e todas as consultas seguintes atrás dele até estourar o timeout dos clientes.

```mermaid
sequenceDiagram
    participant L as Transação longa<br/>(relatório)
    participant M as Migração<br/>ALTER TABLE
    participant A as Consultas da API
    L->>L: SELECT na tabela (ACCESS SHARE)
    M->>M: pede ACCESS EXCLUSIVE, espera
    A->>A: pede ACCESS SHARE, entra na fila atrás de M
    Note over A: Toda a API parada<br/>até L terminar ou M cair
    M--xM: lock_timeout expira (se configurado)
    A->>A: consultas voltam a andar
```

**Hipóteses em ordem de probabilidade e sinais que confirmam:**

| # | Hipótese | Sinal / métrica que confirma |
|---|---|---|
| 1 | Migração esperando lock atrás de transação longa, bloqueando a fila inteira | `pg_stat_activity`: o `ALTER` em `wait_event_type = 'Lock'`; muitas sessões com `pg_blocking_pids` apontando para a migração; uma transação com `xact_start` antigo |
| 2 | Operação que **reescreve a tabela** sob `ACCESS EXCLUSIVE` | Migração em estado `active` (não esperando), consumindo I/O; tabela e índices sendo regravados; duração proporcional ao tamanho da tabela; coluna com `DEFAULT` volátil, `ALTER COLUMN TYPE`, `VACUUM FULL`, `CLUSTER` |
| 3 | Varredura longa de validação sob lock forte (`SET NOT NULL` ou constraint sem `NOT VALID`) | Migração ativa lendo a tabela inteira; `ADD CHECK`/`ADD FOREIGN KEY` sem `NOT VALID` |
| 4 | `CREATE INDEX` sem `CONCURRENTLY` | Escritas bloqueadas (`ROW EXCLUSIVE` conflita com `SHARE`); leituras passam; INSERT/UPDATE esperando |
| 5 | Chave estrangeira travando duas tabelas | Locks em tabela filha **e** pai; bloqueios cruzados |
| 6 | Deadlock com tráfego da aplicação | Erro `deadlock detected` nos logs; migração ou sessões abortadas |
| 7 | Backfill gigante num único `UPDATE`: transação longa, muitas linhas bloqueadas, WAL e lag de replicação | Uma única transação com milhões de linhas; lag de replicação subindo; bloat |
| 8 | Efeito colateral em réplicas / replicação | Lag de réplica após DDL; replicação lógica parada em DDL não suportado |

**Quais operações são perigosas** (ALTER TABLE, manual do PostgreSQL e relatos citados):

| Operação | Comportamento |
|---|---|
| `ADD COLUMN` com `DEFAULT` constante (não volátil) | Rápida: o padrão fica nos metadados, sem reescrita (PostgreSQL 11+); ainda pede `ACCESS EXCLUSIVE` por um instante |
| `ADD COLUMN` com `DEFAULT` volátil, coluna gerada armazenada, identity | Reescreve a tabela e os índices |
| `SET NOT NULL` | Varre a tabela inteira sob `ACCESS EXCLUSIVE`, **a menos que** exista uma `CHECK (col IS NOT NULL)` válida |
| `ADD CONSTRAINT CHECK` sem `NOT VALID` | Varre a tabela sob `ACCESS EXCLUSIVE` |
| `ADD FOREIGN KEY` | `SHARE ROW EXCLUSIVE` nas duas tabelas e varredura; com `NOT VALID` pula a varredura inicial |
| `ALTER COLUMN TYPE` | Normalmente reescreve a tabela e índices, podendo exigir até o dobro do espaço em disco |
| `CREATE INDEX` | Bloqueia escritas (`SHARE`) até terminar |
| `CREATE INDEX CONCURRENTLY` | Não bloqueia escritas; mais lento, fora de transação, pode deixar índice `INVALID` |
| `VALIDATE CONSTRAINT` | `SHARE UPDATE EXCLUSIVE`: não bloqueia leituras nem escritas comuns |
| `DROP COLUMN` | Rápido, mas o código que ainda a usa quebra |

## Causas raiz comuns

- **Testar a migração em banco pequeno**: o custo de varredura e reescrita é proporcional ao tamanho, e o comportamento de fila de locks só aparece sob tráfego real.
- **Sem `lock_timeout`** na sessão da migração: ela espera indefinidamente e derruba a aplicação. O GoCardless resume: é melhor abortar um deploy do que derrubar a aplicação.
- **Operação de reescrita ou varredura sob `ACCESS EXCLUSIVE`** numa tabela grande (`NOT NULL`, `CHECK`, `FOREIGN KEY` direto, mudança de tipo).
- **Transações longas** abertas (relatórios, sessões esquecidas `idle in transaction`) na mesma tabela.
- **Mudança e deploy acoplados**: schema incompatível com a versão antiga da aplicação, impossibilitando `rollback` e execução gradual.
- **`CREATE INDEX` sem `CONCURRENTLY`**.
- **Backfill em um único `UPDATE`**.
- **Migração automática no *startup* da aplicação**: várias instâncias disputando o mesmo DDL e executando no horário de pico.
- **Falta de revisão/lint** das migrações: ninguém olhou qual lock cada comando pede.

## Solução recomendada

**Decisão**: tratar toda mudança de schema em tabela grande como **sequência de passos pequenos, compatíveis para trás e cada um com seu próprio deploy** (padrão *expand/contract*), com **`lock_timeout` curto e retentativa** na sessão de DDL, **índices e constraints criados em modo não bloqueante** e **backfill em lotes**. Só recorro a ferramentas de tabela-sombra (gh-ost, pt-online-schema-change no MySQL; pgroll no PostgreSQL) quando a operação inevitavelmente reescreve a tabela.

**1. Guardrails da sessão de migração (sempre).**

```sql
-- no nível da transação/sessão da migração, não global (o manual desaconselha em postgresql.conf)
SET lock_timeout = '2s';          -- falha rápido se não obtiver o lock
SET statement_timeout = '30s';    -- DDL que não deveria demorar, não demora
```

O `lock_timeout` só atua na espera por lock: se expirar, a migração falha com SQLSTATE `55P03`, e o script de migração deve **tentar de novo** com pausa e *backoff*, em horário de menor tráfego. Falhar é barato; esperar enfileirando toda a API não é. Para não competir com transação longa, monitore `pg_stat_activity` antes de rodar e cancele/aguarde transações antigas. Registre `log_lock_waits` e `log_min_duration_statement` para evidenciar esperas.

**2. Expand/contract, cada etapa num deploy:**

1. **Expandir**: adicionar a estrutura nova de forma compatível com o código atual (coluna nullable, tabela nova), sem remover nada.
2. **Escrever nos dois lugares** (*dual write*) ou preencher por *trigger*, mantendo o código antigo funcionando.
3. **Backfill em lotes** dos dados históricos: cerca de 1.000 linhas por vez, avançando por chave primária, com pausa entre lotes (por exemplo 100 ms), monitorando lag de replicação e carga; cada lote é uma transação curta, e o job pode ser retomado se cair. Nunca um `UPDATE` único na tabela inteira.
4. **Trocar as leituras** para a estrutura nova, com comparação paralela entre as duas fontes (o relato da Stripe usa a biblioteca Scientist para comparar resultados e alertar divergências sem afetar a aplicação) até a divergência chegar a zero.
5. **Contrair**: parar de escrever no formato antigo, e só depois de pelo menos um ciclo de release, remover coluna/tabela antiga.

**3. Os comandos com o lock mais fraco possível:**

```sql
-- coluna nova: nullable e, se precisar de padrão, constante (sem reescrita)
ALTER TABLE pedidos ADD COLUMN canal text;

-- índice sem bloquear escritas (fora de transação; confira indisvalid ao final)
CREATE INDEX CONCURRENTLY idx_pedidos_cliente ON pedidos (cliente_id);

-- NOT NULL sem varredura sob lock forte (padrão do manual)
ALTER TABLE pedidos ADD CONSTRAINT canal_nn CHECK (canal IS NOT NULL) NOT VALID; -- rápido
ALTER TABLE pedidos VALIDATE CONSTRAINT canal_nn;     -- SHARE UPDATE EXCLUSIVE, não bloqueia DML
ALTER TABLE pedidos ALTER COLUMN canal SET NOT NULL;  -- pula a varredura: há CHECK válida
ALTER TABLE pedidos DROP CONSTRAINT canal_nn;

-- chave estrangeira em duas etapas
ALTER TABLE pedidos ADD CONSTRAINT pedidos_cliente_fk
  FOREIGN KEY (cliente_id) REFERENCES clientes (id) NOT VALID;
ALTER TABLE pedidos VALIDATE CONSTRAINT pedidos_cliente_fk;

-- UNIQUE sem bloquear: índice concorrente e depois a constraint apontando para ele
CREATE UNIQUE INDEX CONCURRENTLY pedidos_numero_uq ON pedidos (numero);
ALTER TABLE pedidos ADD CONSTRAINT pedidos_numero_uk UNIQUE USING INDEX pedidos_numero_uq;
```

Detalhe importante: o passo `ADD CONSTRAINT ... NOT VALID` ainda pede `ACCESS EXCLUSIVE` por um instante, por isso é rápido **e** protegido por `lock_timeout`. Para chave estrangeira, o GoCardless observa que `NOT VALID` não elimina o lock na criação e por isso o `lock_timeout` continua indispensável.

**4. Mudança de tipo de coluna** (a reescrita inevitável): não faça `ALTER COLUMN TYPE` direto. Crie coluna nova com o tipo novo, sincronize por *dual write* e backfill em lotes, troque as leituras, depois remova a antiga (expand/contract). Em MySQL, para o que reescreve a tabela, use gh-ost (cópia em lotes para uma tabela-sombra, mudanças capturadas pelo *binary log* sem triggers, *cut-over* final adiável, *throttling* real) ou equivalente.

**5. Processo.** Lint de migrações no CI (ferramentas como Atlas citadas no relato do dev.to bloqueiam comandos perigosos antes do merge), ensaio contra cópia com volume realista, execução fora do *startup* da aplicação, revisão por quem entende locks, e plano de rollback escrito antes de rodar: com expand/contract, o rollback normalmente é só voltar a versão anterior do código, porque os dois formatos de schema são válidos em cada etapa.

## Prevenção

- **`lock_timeout` e `statement_timeout` na sessão de migração por padrão** (papel dedicado de migração com esses valores via `ALTER ROLE`), e retentativa automática ao receber `55P03`.
- **Lint de migrações no CI** que reprova `CREATE INDEX` sem `CONCURRENTLY`, `ADD COLUMN NOT NULL` com padrão volátil, `ALTER COLUMN TYPE`, `ADD FOREIGN KEY`/`CHECK` sem `NOT VALID`, e `DROP COLUMN` sem a etapa de contração.
- **Ensaio com volume e tráfego**: ambiente com cópia anonimizada de produção, medindo duração e locks (`log_lock_waits`).
- **Alertas** para: transações com mais de N minutos, sessões `idle in transaction`, sessões esperando lock por mais de alguns segundos, lag de replicação, índices inválidos.
- **Orçamento de transação**: `idle_in_transaction_session_timeout` na aplicação para impedir sessões esquecidas segurando locks.
- **Migração desacoplada do deploy**: executar como passo próprio do pipeline (uma vez), em horário de baixo tráfego, com `feature flags` controlando a leitura do campo novo, para que reverter o comportamento não exija reverter o schema.
- **Convenção de nomes e checklist** de migração (qual lock cada comando pede, tempo esperado, rollback, impacto em réplicas) revisado em PR.
- **Backup/ponto de recuperação** conferido antes de migrações destrutivas (o relato do dev.to recomenda `pg_dump` das tabelas afetadas antes de migração que altera dados).
- **Postmortem sem culpa** e runbook de "migração travada" com os comandos de diagnóstico acima.

## Erros comuns

- **Confiar que "é rápido em homologação"**: tamanho e concorrência mudam tudo.
- **Rodar `ALTER TABLE` sem `lock_timeout`.**
- **Pensar que "só leitura" não é bloqueada**: `ACCESS EXCLUSIVE` bloqueia até `SELECT`.
- **Ignorar a fila de locks**: a migração não precisa estar rodando para derrubar a tabela, basta estar esperando.
- **Criar índice sem `CONCURRENTLY`**, ou usar `CONCURRENTLY` dentro de transação (falha) ou sem verificar o índice `INVALID` depois.
- **`UPDATE` único para backfill.**
- **Fazer tudo num só deploy**, impossibilitando rollback; ou remover a coluna antiga no mesmo deploy que a substituiu.
- **Matar a migração no meio de uma reescrita sem entender o custo do rollback.**
- **Migração rodando no *startup* de N instâncias.**
- **Culpar quem escreveu a migração** em vez de consertar o processo que a deixou passar.

## Follow-ups do entrevistador

- **Adicionar coluna `NOT NULL` com valor padrão em tabela de 100 milhões de linhas. Como?** → Com padrão constante, `ADD COLUMN` é só metadados nas versões atuais do PostgreSQL e já sai `NOT NULL`. Com padrão que depende da linha ou volátil: coluna nullable, *backfill* em lotes, `CHECK ... NOT VALID`, `VALIDATE`, `SET NOT NULL`.
- **O que `lock_timeout` não resolve?** → Não limita execução (isso é `statement_timeout`); não evita que a migração falhe (exige retentativa); e não ajuda se a operação, uma vez com o lock, demora porque reescreve a tabela. Por isso se combina com operações de lock fraco.
- **Como renomear uma coluna sem downtime?** → O `RENAME` é rápido, mas quebra o código que usa o nome antigo. Use expand/contract: coluna nova, dual write, backfill, trocar leituras, remover antiga; ou uma *view* de compatibilidade durante a transição.
- **Posso rodar migração durante o pico se for de lock fraco?** → Prefiro o vale de tráfego, porque mesmo lock fraco disputa I/O e atrasa réplicas; e porque a probabilidade de encontrar transação longa à frente na fila é menor.
- **Como migrar tabela gigante de tipo `int` para `bigint`?** → Coluna `bigint` nova, trigger ou *dual write*, backfill em lotes, índice concorrente, troca de leitura/escrita, chave primária pelo `UNIQUE USING INDEX`, remoção da antiga. Estouro de `int` em chave é causa de incidentes públicos (GitHub, Heroku).
- **E se a migração falhar no meio?** → Cada passo é idempotente e reentrante (`IF NOT EXISTS`, verificação de índice inválido, backfill retomável por chave); rollback é voltar o código, não o schema.
- **E no MySQL?** → DDL online (`ALGORITHM=INPLACE, LOCK=NONE`) quando a operação suporta; senão, gh-ost ou pt-online-schema-change com tabela-sombra e *cut-over*. O raciocínio de expand/contract é o mesmo.
- **Como saber quem estava segurando o lock?** → `pg_blocking_pids(pid)` e `pg_stat_activity` na hora do incidente; `log_lock_waits` registra a espera depois do fato.

## Ligações com o Atlas

- [Migrations de schema](../../assuntos/banco-de-dados/15-migrations-de-schema.md): versionamento, ordem e estratégias de migração.
- [Locks e contenção no banco](../../assuntos/banco-de-dados/13-locks-e-contencao-no-banco.md): modos de lock, filas de espera e deadlocks.
- [Índices](../../assuntos/banco-de-dados/09-indices.md): custo e criação de índices em tabelas grandes.
- [Migrations sem downtime coordenadas com a implantação](../../assuntos/entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao.md): expand/contract acoplado ao pipeline de deploy.
- [Rollback e roll-forward](../../assuntos/entrega-continua/12-rollback-e-roll-forward.md): por que voltar o schema costuma ser pior que avançar.
- [Gestão de incidentes](../../assuntos/observabilidade-e-operacao/18-gestao-de-incidentes.md): mitigar primeiro, investigar depois.
- [Intervenções manuais seguras em produção](../../assuntos/observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao.md): cancelar sessões e executar DDL com rede de proteção.

## Referências

**Blogs**
- Alex Cloudstar (dev.to), "Zero-Downtime Postgres Migrations: The Mistakes That Locked My Production Database" — https://dev.to/alexcloudstar/zero-downtime-postgres-migrations-the-mistakes-that-locked-my-production-database-1id3 — embasa: caso do `ADD COLUMN NOT NULL` em 38 milhões de linhas, lista de operações perigosas, expand/contract em cinco etapas, `CREATE INDEX CONCURRENTLY` e índices inválidos, `NOT VALID`/`VALIDATE`, backfill em lotes de ~1000 linhas, `lock_timeout` de 5 s.
- GoCardless, "Zero-downtime Postgres migrations: the hard parts" — https://gocardless.com/blog/zero-downtime-postgres-migrations-the-hard-parts/ — embasa: incidente de ~15 s por fila de locks atrás de um `SELECT` longo, `lock_timeout`, `log_lock_waits`, `VALIDATE CONSTRAINT` com lock mais fraco, `CONCURRENTLY`.
- Stripe, "Online migrations at scale" — https://stripe.com/blog/online-migrations — embasa: dual write, backfill offline, comparação de leituras com Scientist, troca de escritas e remoção em fases, mudanças pequenas.

**Sites/guias de referência**
- PostgreSQL, `ALTER TABLE` — https://www.postgresql.org/docs/current/sql-altertable.html — embasa: `ADD COLUMN` com padrão constante sem reescrita, `SET NOT NULL` pulando varredura com `CHECK` válida, `NOT VALID`/`VALIDATE CONSTRAINT`, locks de `ADD FOREIGN KEY`, reescrita em `ALTER COLUMN TYPE`.
- PostgreSQL, "Explicit Locking" — https://www.postgresql.org/docs/current/explicit-locking.html — embasa: `ACCESS EXCLUSIVE` conflita com tudo (inclusive `SELECT`), tabela de conflitos, comandos que adquirem cada modo, deadlocks.
- PostgreSQL, `CREATE INDEX` (Building Indexes Concurrently) — https://www.postgresql.org/docs/current/sql-createindex.html — embasa: funcionamento de `CONCURRENTLY`, não roda em transação, índice `INVALID`, recuperação.
- PostgreSQL, "Client Connection Defaults" — https://www.postgresql.org/docs/current/runtime-config-client.html — embasa: semântica de `lock_timeout` e `statement_timeout`, recomendação de não defini-los globalmente, erro `55P03`.
- GitHub, projeto gh-ost — https://github.com/github/gh-ost — embasa: migração online no MySQL por tabela-sombra, binlog sem triggers, cut-over adiável, throttling.
- Dan Luu, coleção "post-mortems" — https://github.com/danluu/post-mortems — embasa: lista de incidentes públicos de migração de schema e lock de tabela (GitHub, GoCardless, Heroku) citados como exemplos.
