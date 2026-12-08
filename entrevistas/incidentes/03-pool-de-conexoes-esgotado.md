---
categoria: incidentes
slug: pool-de-conexoes-esgotado
titulo: "O pool de conexões com o banco esgotou e o serviço retorna 503: o que fazer?"
dificuldade: senior
frequencia: alta
atlas: [concorrencia-e-estado/05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/12-load-shedding, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/18-gestao-de-incidentes]
---

# O pool de conexões com o banco esgotou e o serviço retorna 503: o que fazer?

## Cenário

Às 14h10, o serviço de pedidos começa a devolver 503 e `HikariPool-1 - Connection is not available, request timed out after 30000ms`. O tráfego está normal (cerca de 500 req/s). Os pods têm CPU baixa, o banco (PostgreSQL) também tem CPU baixa, mas a latência p99 foi de 80 ms para 30 s e o alerta de erro 5xx disparou. O gráfico do pool mostra `active = maximumPoolSize` e `pending` (threads esperando conexão) crescendo. Nada foi implantado na última hora, mas um relatório batch novo foi liberado para clientes na véspera.

## Perguntas a fazer

- Houve deploy, mudança de configuração, migração de esquema ou virada de feature flag nas últimas horas? Autoscaling subiu o número de réplicas?
- O tráfego mudou (volume, mix de endpoints, um cliente específico)?
- Todos os serviços que usam o mesmo banco sofrem, ou só um? (Só um aponta para o uso do pool; todos apontam para o banco ou para o limite global de conexões.)
- No lado do banco, as conexões estão ocupadas (consultas lentas, bloqueios) ou ociosas (`idle`, `idle in transaction`)? É a pergunta que separa "o banco está lento" de "o pool vaza".
- Quantas réplicas × tamanho do pool, comparado a `max_connections` do banco?
- Há retentativas automáticas nos clientes, na malha de serviços ou no gateway?

## Mitigação imediata

Parar a sangria antes de buscar a causa. Primeiro, **não aumente o pool às cegas**: mais conexões em um banco já saturado costumam piorar o tempo de cada consulta. Ordem de ações:

1. **Falhar rápido e proteger o banco.** Reduza o timeout de obtenção de conexão (de 30 s para 1 a 3 s) e o timeout do cliente/gateway, devolva 503 com `Retry-After` e, se houver, ative *load shedding* por prioridade (descartar o que é de baixo valor primeiro). Esperar 30 s por conexão segura threads, enche filas e converte uma falha localizada em queda total.
2. **Cortar a amplificação.** Desligue retentativas agressivas (gateway, malha, clientes) ou aplique orçamento de retentativas; retry em várias camadas multiplica a carga sobre o banco.
3. **Reverter ou desligar a causa provável**: o deploy mais recente, o relatório batch, o job de fila, por feature flag ou rollback.
4. **Liberar conexões presas.** No banco, encerre sessões `idle in transaction` há muito tempo (`SELECT pg_terminate_backend(pid) ...`) ou, no MySQL gerenciado, `mysql.rds_kill`; só em última instância reinicie pods com o pool vazado (isso libera as conexões daquele processo e dá minutos de fôlego, sem corrigir nada).
5. **Isolar o ofensor**: reduza o paralelismo do batch/consumidor que está abusando do banco, ou mova-o para um pool próprio.
6. **Comunicar** o impacto e o ritmo de atualização; designar um responsável pelo incidente separado de quem mexe nos comandos.

## Diagnóstico

Raciocínio-base, pela lei de Little: **conexões em uso = vazão × tempo de retenção por conexão**. Com 500 req/s e 40 ms de retenção, o serviço precisa de cerca de 20 conexões em uso. Se a retenção sobe para 2 s (consulta lenta, bloqueio, chamada externa dentro da transação), a demanda vira 500 × 2 = 1.000 conexões: o pool de 20 satura em segundos, sem que o tráfego tenha mudado. Por isso o esgotamento é quase sempre um problema de *tempo de retenção*, não de tamanho do pool.

Primeira bifurcação: o que as conexões do pool estão fazendo no banco?

```sql
-- PostgreSQL: estado das conexões por aplicação
SELECT application_name, state, count(*),
       max(now() - state_change) AS mais_antiga
FROM pg_stat_activity WHERE datname = 'pedidos'
GROUP BY 1, 2 ORDER BY 3 DESC;

-- Quem está bloqueando quem
SELECT pid, pg_blocking_pids(pid) AS bloqueado_por, wait_event_type, wait_event,
       now() - xact_start AS idade_tx, left(query, 80) AS consulta
FROM pg_stat_activity WHERE cardinality(pg_blocking_pids(pid)) > 0;

-- Limite global
SHOW max_connections;
```

No MySQL: `SHOW PROCESSLIST;` (ou `performance_schema.threads`), `SHOW STATUS LIKE 'Threads_connected';`, `SHOW VARIABLES LIKE 'max_connections';`. Métricas do pool (Micrometer/Hikari): `hikaricp_connections_active`, `hikaricp_connections_pending`, `hikaricp_connections_timeout_total`, `hikaricp_connections_usage_seconds` (tempo de retenção) e `hikaricp_connections_acquire_seconds`. Em Go, `db.Stats()` expõe `InUse`, `Idle`, `WaitCount` e `WaitDuration`.

Hipóteses por probabilidade, com o sinal que confirma:

| # | Hipótese | Sinal que confirma |
|---|---|---|
| 1 | Consulta lenta ou bloqueio de linha aumentou o tempo de retenção | Muitas sessões `active` com a mesma consulta e `wait_event_type = Lock`; `pg_stat_statements` mostra tempo médio subindo; DB com I/O alto ou bloqueios longos |
| 2 | Conexões seguradas por transação aberta sem necessidade (chamada HTTP/fila dentro da transação, transação "para tudo") | Muitas sessões `idle in transaction` com `xact_start` antigo; o banco quase sem trabalho |
| 3 | Vazamento: conexão pega e não devolvida (falta `close`/`finally`, exceção no caminho) | `active` do pool no máximo, mas o banco mostra sessões `idle` (não `active`); `leakDetectionThreshold` aponta a pilha |
| 4 | Soma dos pools das réplicas passou de `max_connections` (autoscaling: 40 pods × 20 = 800 > 500) | Erros `too many connections` no banco; `Threads_connected` ou `numbackends` no teto; o problema aparece ao escalar |
| 5 | Pico de tráfego ou retentativas em cascata | Taxa de requisições e de retries (gateway/malha) subindo; a retenção por conexão normal |
| 6 | Conexões ociosas acumuladas por configuração padrão (sem `idleTimeout`/`maxLifetime`) | Centenas de sessões `sleep` ou `idle` por muito tempo (mil segundos ou mais) do mesmo usuário |
| 7 | Failover ou rede: conexões mortas ainda no pool | Erros de `connection reset`/timeout de socket logo após evento de rede; recuperação após reciclar conexões |

Procure sempre o **gatilho** (o que mudou) e o **fator de amplificação** (por que uma lentidão virou queda total). Um caso público típico: um serviço Java com configuração padrão de pool deixou conexões ociosas acumularem até estourar o `max_connections` do MySQL; o diagnóstico passou por gráficos de latência isolando o serviço, `SHOW processlist` mostrando centenas de sessões do usuário do serviço em `sleep`, e a mitigação foi matar essas sessões. A correção definitiva foi ajustar as propriedades do pool. Outro caso público: um serviço Go com requisições esperando quase 20 s por conexão, causado por muitas transações curtas desnecessárias, e não por uma consulta lenta; a causa só ficou clara depois de instrumentar o tempo de espera do pool como um trecho do trace.

## Causas raiz comuns

- Transação envolvendo mais do que o necessário (chamada de rede, `sleep`, processamento CPU-bound dentro de `@Transactional`).
- Pool dimensionado "no chute" (grande demais, multiplicado por réplicas) ou configuração padrão do pool nunca revisada.
- Consulta sem índice ou plano degradado após crescimento da tabela, aumentando o tempo de retenção.
- Cargas diferentes (interativo, batch, relatórios) compartilhando o mesmo pool, de modo que a mais pesada afoga a mais crítica.
- Sem timeouts adequados: obtenção de conexão e requisição de cliente com 30 s ou mais, transformando lentidão em fila.
- Retentativas empilhadas em várias camadas.
- Sem alertas de uso do pool ou de contagem de conexões no banco.

## Solução recomendada

**Decisão**: manter o pool **pequeno e correto**, impor **limites de tempo curtos em cada camada**, **isolar cargas** em pools separados (bulkhead) e proteger o banco com **controle de admissão**; usar um *pooler* externo (PgBouncer) quando a soma dos pools de muitas réplicas se tornar o problema. Subir o `maximumPoolSize` não é a solução.

1. **Dimensionar o pool por núcleos e I/O**, não por número de requisições. O ponto de partida clássico, atribuído à documentação do PostgreSQL e citado no guia de dimensionamento do HikariCP, é `conexões ≈ (núcleos × 2) + discos efetivos`, ou seja, algumas dezenas no máximo; o guia relata um caso em que reduzir o pool de 2048 para 96 conexões baixou o tempo de resposta de cerca de 100 ms para 2 ms. Acima do ponto de saturação, mais conexões só adicionam troca de contexto e contenção no banco. Regra de ouro: `réplicas × maximumPoolSize ≤ ~80% de max_connections` (reservando espaço para migração, administração e outros serviços), e recalcule ao mudar o autoscaling.
2. **Timeouts em cascata coerentes**: tempo de obtenção de conexão (1 a 3 s) < tempo de consulta (`statement_timeout`) < timeout do cliente < timeout do gateway, de dentro para fora. O servidor não deve trabalhar para uma requisição que o cliente já abandonou.
3. **Transações curtas**: nenhuma chamada externa com a conexão em mãos; ler, fechar a transação, chamar o serviço, abrir outra para gravar. Defina `idle_in_transaction_session_timeout` no banco para derrubar transações esquecidas.
4. **Detecção de vazamento e reciclagem**: `leakDetectionThreshold` (por exemplo, 10 s) em homologação e produção, `maxLifetime` menor que qualquer timeout de ocioso do banco/firewall, `idleTimeout`/`minimumIdle` explícitos.
5. **Bulkhead**: pool separado (menor) para relatórios e batch, de modo que o ofensor consuma só o seu orçamento.
6. **Controle de admissão no serviço**: um semáforo de concorrência por endpoint caro e *load shedding* quando a fila de espera passa de um limite, devolvendo 503 rápido em vez de empilhar.
7. **PgBouncer em modo `transaction`** quando houver muitas réplicas: o servidor devolve a conexão ao pool ao fim de cada transação, multiplexando muitos clientes em poucas conexões reais. Ressalva: esse modo não preserva estado de sessão (`SET`, bloqueios consultivos, `LISTEN`) e o suporte a *prepared statements* depende da versão; mantenha `query_wait_timeout` finito para o cliente não ficar na fila indefinidamente.

```yaml
# Spring Boot + HikariCP: valores de partida para um pod de 4 vCPU (ajuste com medição)
spring:
  datasource:
    hikari:
      maximum-pool-size: 12          # ~ (4 núcleos x 2) + folga; pods x 12 <= 80% do max_connections
      minimum-idle: 12               # pool de tamanho fixo evita variação e picos de abertura
      connection-timeout: 2000       # falha rápida: 2 s esperando conexão
      max-lifetime: 1500000          # 25 min, abaixo do timeout de ociosidade do banco/firewall
      idle-timeout: 600000
      leak-detection-threshold: 10000
```

```mermaid
flowchart LR
    C[Cliente] --> GW["Gateway: timeout 3 s, retry com orçamento"]
    GW --> S["Serviço: semáforo por endpoint"]
    S -->|pool interativo 12| PB[(PgBouncer modo transaction)]
    S -->|pool batch 3| PB
    PB -->|"poucas conexões reais"| DB[(PostgreSQL)]
    S -. "fila cheia: 503 + Retry-After" .-> GW
```

## Prevenção

- **Alertas sobre o pool**: `pending > 0` por mais de 1 minuto, `active / max > 80%` sustentado, `timeout_total` crescendo, tempo de obtenção p99, e no banco `numbackends / max_connections > 70%` e contagem de `idle in transaction`.
- **Teste de carga e de falha**: incluir consulta lenta injetada e queda de réplica; validar que o serviço devolve 503 rápido e se recupera sozinho quando o banco volta.
- **Revisão de configuração padrão** do pool em todo serviço novo (modelo único de `hikari` com valores explicados), e checklist de prontidão: soma dos pools vs `max_connections`.
- **Orçamento de retentativas e timeouts** documentados por camada; teste que impede `retry` em mais de uma camada.
- **Consultas sob observação**: `pg_stat_statements`, plano de execução em revisão para consultas novas, índices.
- **Runbook** com as consultas de diagnóstico e o procedimento seguro para matar sessões.
- Postmortem com ações: o relato público do caso MySQL listou timeouts de frontend, alertas de conexões e revisão de padrões do pool como seguimentos.

## Erros comuns

- Aumentar o tamanho do pool (ou `max_connections`) como primeira reação: transfere o gargalo para o banco e piora a latência de todos.
- Reiniciar o banco como primeira ação; aumenta o estrago e tira o único estado de diagnóstico.
- Manter timeout de obtenção de conexão de 30 s ou mais: threads e filas se acumulam e o serviço inteiro para.
- Ignorar a soma das réplicas: o pool "de 20" parece pequeno até haver 60 pods.
- Segurar conexão durante chamada HTTP/mensageria.
- Tratar sintoma (matar sessões) sem achar o gatilho e sem ação definitiva.
- Retentativas sem orçamento: o cliente multiplica a carga justamente quando o banco está saturado. Três tentativas em cada uma de cinco camadas podem multiplicar a carga em até 243 vezes.
- Não separar o pool do batch do pool interativo.

## Follow-ups do entrevistador

- **Por que um pool menor pode ser mais rápido?** → Cada consulta ativa disputa CPU, E/S e bloqueios no banco; passando do ponto de saturação, mais concorrência só aumenta contenção e troca de contexto. Fila curta na aplicação, que é barata, ordena melhor do que fila dentro do banco.
- **Como dimensiona o pool de um serviço novo?** → Parto de `(núcleos do banco × 2) + discos` dividido entre as réplicas, confirmo com a lei de Little (vazão-alvo × tempo médio de retenção) e valido em teste de carga, observando a espera `pending`. Ajusto depois com métricas reais.
- **E se o banco for gerenciado e o `max_connections` pequeno?** → PgBouncer/RDS Proxy como multiplexador, reduzir réplicas × pool, e mover leituras para réplica.
- **Como evitar que um serviço derrube os vizinhos que compartilham o banco?** → Bulkhead: usuários/roles de banco por serviço com limite de conexões (`ALTER ROLE ... CONNECTION LIMIT`), pools separados e quotas.
- **O que você faz se o problema reaparece depois de reiniciar?** → Reiniciar só atrasa. Procuro o gatilho: vazamento (`leakDetectionThreshold`), transação longa, consulta lenta, ou crescimento de tráfego/retries, e corrijo o fator de amplificação.
- **E com um banco não relacional ou uma API HTTP em vez de SQL?** → O mesmo raciocínio vale para qualquer pool de recurso limitado (HTTP, threads): tamanho pequeno, timeout curto, bulkhead e *load shedding*.

## Ligações com o Atlas

- [E/S bloqueante × não bloqueante e dimensionamento de pools de threads](../../assuntos/concorrencia-e-estado/05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md): como dimensionar pools a partir de núcleos e tempo de bloqueio.
- [Falhas em cascata, sobrecarga e metaestabilidade](../../assuntos/resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md): como a saturação de um recurso vira queda geral e por que fica presa.
- [Timeouts e propagação de prazos](../../assuntos/resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md): escala de timeouts por camada e cancelamento de trabalho abandonado.
- [Retentativas com backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): orçamento de retentativas e amplificação por camadas.
- [Bulkhead e isolamento de recursos](../../assuntos/resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos.md): pools separados por carga.
- [Load shedding e controle de admissão](../../assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md): falhar rápido quando o recurso satura.
- [Seleção de sinais: o que medir em cada componente](../../assuntos/observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento.md): saturação e fila de espera como sinais de pools.
- [Gestão de incidentes](../../assuntos/observabilidade-e-operacao/18-gestao-de-incidentes.md): condução do incidente, papéis e comunicação.

## Referências

**Livros**
- Google SRE, *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: esgotamento de recursos, *load shedding* (503 acima de um limite de requisições em andamento), retentativas que amplificam a sobrecarga, vários níveis de retry.

**Artigos/papers**
- Amazon Builders' Library, "Timeouts, retries and backoff with jitter" — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: timeout em toda chamada remota, orçamento de retentativas com *token bucket*, multiplicação por camadas (243x no exemplo).

**Blogs**
- CNCF, "Root Cause Chronicles: Connection Collapse" — https://www.cncf.io/blog/2024/01/12/root-cause-chronicles-connection-collapse/ — embasa: diagnóstico por `SHOW processlist` e `max_connections`, conexões ociosas por padrões de pool, mitigação matando sessões, correção das propriedades do pool e ações de acompanhamento.
- incident.io, "Our journey to database performance" — https://incident.io/blog/database-performance — embasa: requisições esperando quase 20 s por conexão, instrumentação do tempo de espera no trace, causa em muitas transações curtas, timeout de bloqueio e retirada de transações desnecessárias.

**Sites/guias de referência**
- HikariCP, "About Pool Sizing" — https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing — embasa: fórmula `(núcleos × 2) + discos efetivos`, pool pequeno com fila na aplicação, caso de 2048 para 96 conexões.
- PgBouncer, documentação de configuração — https://www.pgbouncer.org/config.html — embasa: `pool_mode` (session/transaction/statement), `default_pool_size`, `max_client_conn`, `query_wait_timeout`.
