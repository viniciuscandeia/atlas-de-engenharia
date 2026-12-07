---
categoria: incidentes
slug: banco-com-cpu-a-100-por-cento
titulo: "O banco de dados está com CPU a 100%: como você diagnostica queries e índices?"
dificuldade: senior
frequencia: media
atlas: [banco-de-dados/09-indices, banco-de-dados/10-otimizacao-de-consultas, banco-de-dados/13-locks-e-contencao-no-banco, escalabilidade-e-performance/05-profiling/04-tempo-fora-da-cpu-contencao-e-es, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/20-debugging-em-producao, observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao]
---

# O banco de dados está com CPU a 100%: como você diagnostica queries e índices?

## Cenário

São 14h de uma terça-feira. O alerta de latência p99 da API dispara; o painel do banco relacional principal (PostgreSQL ou MySQL, instância única com réplicas de leitura) mostra CPU a 100% há 12 minutos, a latência das queries subiu de 15 ms para segundos e o pool de conexões da aplicação está quase esgotado. O time de produto avisa que houve um deploy pela manhã e uma campanha de e-mail começou há meia hora. Você é o engenheiro de plantão. O entrevistador quer ver **a ordem das ações**: primeiro parar o sangramento, depois achar a causa.

## Perguntas a fazer

Antes de mexer em qualquer coisa, em poucos minutos:

- **O que mudou?** Deploy, migração, feature flag, campanha, job agendado, virada de índice, atualização de versão. Quase todo incidente de CPU de banco começa com uma mudança de carga ou de plano.
- **A carga de entrada cresceu ou o custo por requisição cresceu?** QPS da API estável com CPU subindo aponta para query mais cara (plano ruim, índice ausente); QPS subindo aponta para tráfego (campanha, bot, retry em loop).
- **Só o banco está saturado ou a aplicação também?** CPU alta no banco com CPU baixa nas aplicações é problema de query; escalar a aplicação só piora (mais conexões, mais concorrência sobre o mesmo recurso).
- **Qual é a pergunta de negócio?** Que fluxo está quebrado (checkout, login, relatório)? Isso decide o que pode ser sacrificado na mitigação.
- **Há réplicas saudáveis?** Se sim, leituras podem ser desviadas.
- **O banco é gerenciado?** Define se há acesso a `pg_stat_statements`/Performance Insights, e se escalar verticalmente é uma opção de minutos.

## Mitigação imediata

Regra: **mitigar antes de entender**. O objetivo dos primeiros 10 minutos é devolver CPU ao banco, não achar o culpado.

1. **Reverter a última mudança** se houver correlação temporal clara (deploy, flag, migração). Desligar a *feature flag* é mais rápido que reverter o deploy.
2. **Cortar o tráfego não essencial**: pausar jobs em lote e relatórios, desligar a campanha, aplicar *rate limit* ou *load shedding* em endpoints caros, desviar leituras analíticas para uma réplica.
3. **Matar as piores sessões, com critério.** Identifique as queries mais antigas e mais caras e cancele-as (`SELECT pg_cancel_backend(pid)` primeiro; `pg_terminate_backend(pid)` só se o cancelamento não bastar; no MySQL, `KILL QUERY <id>`). Cancele queries de leitura/relatório, nunca escritas que estejam no meio de uma transação crítica sem saber o efeito.
4. **Conter o efeito cascata**: reduzir o tamanho do pool de conexões das aplicações (mais conexões ativas competindo por CPU não aumentam vazão), e ativar *circuit breaker* ou resposta degradada nos clientes para parar a tempestade de *retries*.
5. **Comprar tempo com capacidade**: se o banco é gerenciado e o problema é carga legítima, subir a instância para uma classe maior ou adicionar réplica de leitura é válido como paliativo, desde que se declare que é paliativo.
6. **Comunicar**: abrir o incidente, nomear quem comanda, registrar a linha do tempo. O diagnóstico a seguir acontece em paralelo, não no lugar disso.

## Diagnóstico

Primeiro classifique o gargalo. O guia da Atatus separa três tipos: *query-bound* (CPU alta por *full table scans* ou ordenações pesadas), *I/O-bound* (conjunto de dados maior que a memória, leituras de disco) e *connection-bound* (pool esgotado com banco ocioso). **CPU a 100% é, por definição do sintoma, quase sempre *query-bound*.** Aplique o método USE (utilização, saturação, erros) à CPU: além do percentual, olhe a fila de execução (`vmstat 1`, coluna `r`; `uptime` com load maior que o número de vCPUs), porque saturação não nula já justifica investigação.

```mermaid
flowchart TD
    A[CPU do banco a 100%] --> B{Mudou algo?<br/>deploy, flag, campanha, job}
    B -- sim --> C[Reverter ou desligar a mudança]
    B -- não / não resolveu --> D[Ver sessões ativas e top queries]
    C --> D
    D --> E{Poucas queries<br/>dominam o tempo total?}
    E -- sim --> F[EXPLAIN ANALYZE da pior]
    F --> G{Plano com scan sequencial<br/>ou estimativa muito errada?}
    G -- scan sem índice --> H[Criar índice sem bloquear]
    G -- estimativa errada --> I[ANALYZE / estatísticas]
    E -- não, milhares de queries curtas --> J[N+1, retry em loop, cache frio]
    E -- muitas conexões ativas --> K[Pool grande demais ou tempestade de conexões]
```

**Hipóteses em ordem de probabilidade, com o sinal que confirma cada uma:**

| # | Hipótese | Sinal / métrica que confirma |
|---|---|---|
| 1 | Query nova ou alterada sem índice (varredura sequencial) após deploy | Topo de `pg_stat_statements` por `total_exec_time` dominado por uma `queryid` com `shared_blks_read` ou `rows` altos; `EXPLAIN (ANALYZE, BUFFERS)` mostra `Seq Scan` com filtro descartando quase todas as linhas |
| 2 | Plano regrediu (estatísticas velhas, mudança de versão, parâmetro mudou) | Mesma query de sempre, `mean_exec_time` subiu de ms para segundos sem mudança de volume; `EXPLAIN` mostra estimativa de linhas muito diferente da real; `pg_stat_user_tables.last_analyze` antigo |
| 3 | N+1 ou *retry storm*: milhares de queries baratas | `calls` enorme com `mean_exec_time` baixo; o produto `calls × mean` domina; traces do APM mostram centenas de queries por requisição |
| 4 | Aumento legítimo de tráfego (campanha, bot, crawler) | QPS da API e conexões ativas crescem junto com a CPU; distribuição de queries é a normal, só maior |
| 5 | Job em lote ou relatório analítico no primário | Sessão `active` de longa duração (`now() - query_start` em minutos), agregação sobre tabela grande, com `usename` de um serviço de relatórios |
| 6 | Cache frio ou caído devolvendo toda a leitura ao banco | Taxa de acerto do cache despencou; leituras por chave que antes eram absorvidas aparecem no topo |
| 7 | Contenção (locks, muitas transações concorrentes) | Muitas sessões com `wait_event_type = 'Lock'`; CPU alta também por troca de contexto com centenas de conexões ativas |
| 8 | Manutenção em curso (autovacuum agressivo, criação de índice, replicação) | `pg_stat_progress_*`, processos de `autovacuum` em `pg_stat_activity`, backup rodando no primário |

**Comandos concretos (PostgreSQL; equivalentes MySQL ao final):**

```sql
-- 1. Quem está executando o quê agora, do mais antigo ao mais novo
SELECT pid, usename, state, wait_event_type, wait_event,
       now() - query_start AS duracao, left(query, 100) AS query
FROM pg_stat_activity
WHERE state = 'active' AND pid <> pg_backend_pid()
ORDER BY query_start;

-- 2. Onde o tempo total foi gasto (exige pg_stat_statements habilitado no servidor)
SELECT queryid, calls, round(total_exec_time) AS total_ms,
       round(mean_exec_time::numeric, 2) AS mean_ms, rows, shared_blks_read,
       left(query, 100) AS query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;

-- 3. O plano real da suspeita, com blocos lidos
EXPLAIN (ANALYZE, BUFFERS) SELECT ... ;

-- 4. Tabelas varridas sequencialmente com frequência
SELECT relname, seq_scan, seq_tup_read, idx_scan
FROM pg_stat_user_tables
ORDER BY seq_tup_read DESC
LIMIT 10;
```

Duas observações de método. (a) O impacto de uma query é **frequência × custo**: uma query de 5 ms chamada 2 mil vezes por segundo pesa mais que uma de 2 s chamada uma vez por hora, e é por isso que se ordena por `total_exec_time`, não por `mean_exec_time`. (b) `EXPLAIN ANALYZE` **executa** a query: em produção sob CPU saturada, use `EXPLAIN` simples primeiro, ou rode o `ANALYZE` numa réplica, e cuidado com comandos que escrevem.

No MySQL: `SHOW FULL PROCESSLIST` (ou `performance_schema.events_statements_summary_by_digest` ordenado por `SUM_TIMER_WAIT`), `EXPLAIN ANALYZE`, slow query log com limite (por exemplo 100 ms, como sugere o guia da Atatus) e `sys.statement_analysis`.

## Causas raiz comuns

- **Índice ausente ou inadequado** para o novo padrão de acesso: filtro em coluna sem índice, índice composto com a ordem de colunas errada, função aplicada à coluna (`WHERE lower(email) = ...`) que impede o uso do índice, `LIKE '%termo'` com curinga à esquerda.
- **Regressão de plano**: estatísticas desatualizadas depois de carga em massa, mudança de versão, tabela que cruzou um limiar de tamanho e o otimizador trocou *index scan* por *seq scan* (ou o contrário).
- **N+1 e consultas em loop** introduzidas por uma funcionalidade nova (ORM com carregamento preguiçoso).
- **Tempestade de retries/conexões**: o banco fica lento, clientes dão timeout e repetem, a carga dobra. Um caso público documentado pela CNCF ("connection collapse") mostra o mesmo padrão em outro recurso: um pool com valores padrão deixou conexões ociosas acumularem até estourar `max_connections` e a latência foi de 1 s para minutos; a mitigação imediata foi matar conexões ociosas e a definitiva foi configurar explicitamente tamanho, ociosidade e vida máxima do pool.
- **Carga analítica no primário** (relatório, exportação, backfill) competindo com o tráfego transacional.
- **Cache removido ou invalidado em massa** (deploy que esvaziou o cache local, TTL curto demais) devolvendo toda a leitura ao banco.
- **Pool superdimensionado**: centenas de conexões ativas simultâneas fazem mais troca de contexto do que trabalho útil; o guia da Atatus recomenda dimensionar o pool pela concorrência real de pico, não pelo máximo que o banco aceita.
- **Hardware subdimensionado** para o crescimento orgânico: a causa é de capacidade, e o incidente apenas antecipou o dia em que ela estouraria.

## Solução recomendada

A correção definitiva depende da causa confirmada, mas o **procedimento** que defendo é sempre o mesmo, nesta ordem:

1. **Provar a causa antes de corrigir.** Uma query identificada por `queryid`, com plano coletado e hipótese explicando por que ficou cara. Sem isso, a "correção" é palpite que pode piorar o incidente.
2. **Corrigir no menor raio de impacto.** Para a causa mais provável (índice ausente), criar o índice **sem bloquear escritas**: no PostgreSQL, `CREATE INDEX CONCURRENTLY` (não roda dentro de transação, leva mais tempo e mais CPU/I/O, e se falhar deixa um índice `INVALID` que precisa ser removido e recriado; confira com `SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid`). Atenção: criar o índice **durante** a saturação de CPU consome ainda mais CPU. Em geral faço isso depois da mitigação ter baixado a carga, ou numa janela com a carga desviada. Para plano ruim por estatística velha, `ANALYZE` da tabela; para N+1, corrigir o carregamento (junção, `IN` em lote) e fazer *deploy*; para carga analítica, mover para réplica.
3. **Validar com número**: repetir `EXPLAIN (ANALYZE, BUFFERS)` e o ranking de `pg_stat_statements` (resetando com `pg_stat_statements_reset` para a `queryid` em questão), confirmar CPU, p99 e taxa de erro de volta ao normal.
4. **Só então** devolver o tráfego que foi cortado, em degraus, observando a CPU a cada degrau.
5. **Decisão defendida**: prefiro índice direcionado e correção da query a escalar a instância. Escalar compra tempo, mas esconde a causa e custa para sempre; só aceito como solução final quando a análise mostra que a carga é legítima e o plano já é bom.

Cuidado com o custo do índice: cada índice adiciona custo em `INSERT`/`UPDATE`/`DELETE` e armazenamento; o guia da Atatus recomenda o conjunto mínimo que atende aos padrões de acesso críticos. Um índice composto bem ordenado (igualdades primeiro, faixa/ordenação depois) costuma substituir dois ou três índices simples.

## Prevenção

- **Alertas antes do limite**: CPU do banco acima de ~70% sustentado (pelo método USE, utilização alta já gera filas), fila de execução, utilização do pool acima de ~80% (limiar citado pela Atatus), conexões ativas perto de `max_connections`, taxa de acerto do *buffer pool* abaixo de ~95%, lag de replicação.
- **Observabilidade de queries sempre ligada**: `pg_stat_statements` habilitado (exige `shared_preload_libraries` e reinício, por isso decida antes do incidente), `log_min_duration_statement` ou slow query log, `auto_explain` para capturar planos lentos, e o *query tag* da aplicação nos comentários SQL para ligar a query ao endpoint.
- **Revisão de queries no CI e em PR**: `EXPLAIN` das queries novas contra um banco com volume realista; falhar o pipeline para varredura sequencial em tabela grande. Teste de carga antes de campanhas.
- **Deploy gradual com *feature flags* e canário**, com *rollback* automático por métrica de banco.
- **Guardrails**: `statement_timeout` por papel (por exemplo 5 s para a API, mais alto para jobs), limites de conexão por serviço, pool com tamanho, ociosidade e vida máxima explícitos, relatórios apontados para réplica, *rate limiting* e *circuit breaker* nos clientes para evitar tempestade de retries.
- **Runbook e exercício**: documentar "CPU do banco alta" com as consultas acima e as ações de mitigação seguras, e treinar com *game day*.
- **Capacidade**: projeção de crescimento revisada por trimestre; margem de CPU para absorver picos.

## Erros comuns

- **Escalar a aplicação** (mais pods) quando o gargalo é o banco: mais conexões e mais concorrência sobre o recurso saturado.
- **Começar a "otimizar" sem medir** ou criar índices por intuição, inclusive vários de uma vez, sem confirmar o plano.
- **Criar índice sem `CONCURRENTLY`** em tabela grande em produção, bloqueando escritas e transformando lentidão em indisponibilidade.
- **`KILL` indiscriminado**: derrubar sessões de escrita críticas ou o próprio processo de replicação; ou matar a query e não impedir que o cliente a reexecute imediatamente.
- **Rodar `EXPLAIN ANALYZE` pesado no primário** durante o incidente.
- **Ordenar por tempo médio** em vez de tempo total e perder o N+1.
- **Corrigir o sintoma e não a causa**: reiniciar o banco devolve a CPU por alguns minutos (e ainda zera caches), e o problema volta.
- **Declarar resolvido sem validar** nem registrar *postmortem*.
- **Culpar a pessoa do deploy** em vez do processo que deixou a query passar sem revisão.

## Follow-ups do entrevistador

- **A CPU está alta mas nenhuma query individual é lenta. E agora?** → Procure volume: ordene por `total_exec_time` e olhe `calls`. Provável N+1, *retry storm* ou cache frio. Confirme com traces e com a taxa de requisições por endpoint.
- **O índice resolveu na réplica mas não no primário. Por quê?** → Estatísticas ou configuração diferentes, planos diferentes por volume de dados, ou o primário tem tráfego de escrita que torna o índice mais caro. Compare `EXPLAIN` nos dois e rode `ANALYZE`.
- **Como criar o índice sem derrubar a produção?** → `CREATE INDEX CONCURRENTLY` (PostgreSQL), fora de transação, acompanhando `pg_stat_progress_create_index`; verificar `indisvalid` ao final. No MySQL, DDL online com `ALGORITHM=INPLACE, LOCK=NONE` conforme a operação.
- **Quando você escalaria verticalmente em vez de otimizar?** → Quando as queries já estão com plano bom e o crescimento de carga é legítimo; ou como paliativo de minutos durante o incidente, com data para a correção real.
- **CPU alta no banco gerenciado sem acesso ao SO: como investigar?** → Pelas visões do próprio banco (`pg_stat_statements`, `pg_stat_activity`) e pelas métricas do provedor (Performance Insights ou equivalente, que mostram carga por *wait event* e por query).
- **Como evitar que a mitigação (matar queries) se repita a cada hora?** → Identificar o chamador pelo `application_name` ou comentário da query, aplicar `statement_timeout` e corrigir ou desligar o fluxo; matar só ganha tempo.
- **Como distinguir CPU por query de CPU por excesso de conexões?** → Veja o número de sessões `active` versus vCPUs; se for muito maior, reduza o pool e observe se a vazão sobe; é o argumento a favor de um pooler como PgBouncer.

## Ligações com o Atlas

- [Índices](../../assuntos/banco-de-dados/09-indices.md): como escolher colunas e ordem, e o custo de escrita de cada índice.
- [Otimização de consultas](../../assuntos/banco-de-dados/10-otimizacao-de-consultas.md): leitura de planos de execução, estatísticas e reescrita de queries.
- [Locks e contenção no banco](../../assuntos/banco-de-dados/13-locks-e-contencao-no-banco.md): quando a espera por lock, e não a CPU, é o problema real.
- [Tempo fora da CPU, contenção e E/S](../../assuntos/escalabilidade-e-performance/05-profiling/04-tempo-fora-da-cpu-contencao-e-es.md): distinguir tempo ocupado de tempo esperando.
- [Gestão de incidentes](../../assuntos/observabilidade-e-operacao/18-gestao-de-incidentes.md): papéis, comunicação e mitigação antes de causa raiz.
- [Debugging em produção](../../assuntos/observabilidade-e-operacao/20-debugging-em-producao.md): investigar sem piorar o sistema em produção.
- [Intervenções manuais seguras em produção](../../assuntos/observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao.md): como matar sessões e criar índices com rede de proteção.

## Referências

**Artigos/papers**
- Brendan Gregg, "The USE Method" — https://www.brendangregg.com/usemethod.html — embasa: utilização, saturação e erros por recurso, fila de execução da CPU, atenção a médias que escondem rajadas.
- CNCF, "Root Cause Chronicles: Connection collapse" — https://www.cncf.io/blog/2024/01/12/root-cause-chronicles-connection-collapse/ — embasa: caso real de pool com valores padrão esgotando `max_connections`, mitigação por matar conexões ociosas, correção por configuração explícita do pool.

**Blogs**
- Atatus, "How to Fix Database Bottlenecks" — https://api.atatus.com/guides/fix-database-bottlenecks/ — embasa: tipos de gargalo (query-bound, I/O-bound, connection-bound), slow query log, `EXPLAIN`, índices e seu custo de escrita, limiares de pool e de *buffer pool*.

**Sites/guias de referência**
- PostgreSQL, documentação de `pg_stat_statements` — https://www.postgresql.org/docs/current/pgstatstatements.html — embasa: colunas `total_exec_time`, `calls`, `mean_exec_time`, `shared_blks_read`, habilitação por `shared_preload_libraries`, reset por `queryid`.
- PostgreSQL, "The Cumulative Statistics System" (`pg_stat_activity`) — https://www.postgresql.org/docs/current/monitoring-stats.html — embasa: estados de sessão, `wait_event_type`/`wait_event`, `query_start` e `xact_start`.
- PostgreSQL, `CREATE INDEX` (Building Indexes Concurrently) — https://www.postgresql.org/docs/current/sql-createindex.html — embasa: funcionamento e limites de `CONCURRENTLY`, índices inválidos, `pg_stat_progress_create_index`.
