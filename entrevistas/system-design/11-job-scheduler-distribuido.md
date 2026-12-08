---
categoria: system-design
slug: job-scheduler-distribuido
titulo: "Projete um agendador de jobs distribuído"
dificuldade: senior
frequencia: alta
atlas: [mensageria-e-processamento-assincrono/14-agendamento-de-tarefas, mensageria-e-processamento-assincrono/12-jobs-em-background, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, tempo-dinheiro-e-identificadores/04-aritmetica-de-calendario-e-recorrencia]
---

# Projete um agendador de jobs distribuído

## Pergunta

Projete um serviço em que equipes cadastram *jobs* para rodar agora, numa data futura ou de forma recorrente (cron), e o sistema os executa de forma confiável, em escala, sem perder execuções e sem rodar a mesma execução duas vezes por engano. Pense em um "cron como serviço" (Airflow simplificado, Quartz em cluster, Cloud Scheduler). A pergunta cobre três riscos que o entrevistador cava: **pontualidade** (executar perto do horário), **escala** (milhares de execuções por segundo) e **garantia de execução** (o que acontece quando um nó morre no meio).

Vocabulário: *task* é o trabalho abstrato ("enviar e-mail"); *job* é a definição agendada (task + parâmetros + horário); *execução* é cada disparo concreto de um job.

## Esclarecimentos

**Requisitos funcionais**
- Criar job único (imediato ou em data futura) e recorrente (expressão cron ou intervalo, com fuso horário).
- Consultar status e histórico de execuções; pausar, retomar, cancelar e disparar manualmente.
- Política de retentativa por job (tentativas máximas, backoff) e prazo máximo de execução (*timeout*).
- Política para execução anterior ainda em curso (permitir sobreposição, proibir, substituir) e para disparos perdidos (*misfire*).

**Requisitos não funcionais**
- **Pontualidade**: execução começa até 2 s depois do horário agendado (p99).
- **Escala**: 10 mil execuções por segundo na média (ponto de partida; vale perguntar ao entrevistador), picos de 3x.
- **Garantia**: *at-least-once* por padrão. Nenhuma execução agendada se perde, mesmo com queda de nós. Duplicatas são possíveis em falha e o contrato pede que a task seja idempotente.
- **Disponibilidade**: queda de qualquer nó (agendador, worker, shard) não para o sistema.
- **Isolamento**: um tenant com 5 milhões de jobs à meia-noite não pode atrasar os demais.

**Fora de escopo**: dependências entre jobs (DAGs), execução de código arbitrário de usuários (sandbox), multirregião ativa-ativa (cito como extensão).

## Estimativas

Premissas: 10 milhões de jobs recorrentes ativos, em média um disparo a cada 15 min, mais jobs únicos em volume desprezível; duração média de execução 5 s; payload de 1 KB.

- **Execuções**: 10 M / (15 × 60 s) = 10 M / 900 ≈ **11.100/s** na média. Arredondo para 10 mil/s; **pico de 3x ≈ 30 mil/s** (concentração em horas cheias).
- **Definições de jobs**: 10 M × 1 KB = **10 GB**. Cabe em memória de um nó; o motivo de particionar não é volume, é taxa de escrita.
- **Histórico de execuções**: 10.000/s × 86.400 = 864 milhões/dia × ~200 B = **~170 GB/dia**. Retenção quente de 7 dias = **~1,2 TB**; o resto vai para armazenamento frio (objeto) agregado.
- **Escritas no banco**: por execução, cerca de 3 (criar linha de execução, marcar em andamento, marcar concluída) mais 1 de reprogramação do job = ~4. 10.000 × 4 = **40 mil escritas/s** na média, 120 mil no pico. Com **64 shards**: ~625/s por shard na média, ~1.900/s no pico. Um banco relacional comum sustenta isso.
- **Concorrência de workers**: 10.000/s × 5 s = **50 mil execuções simultâneas** (Lei de Little). Com 200 execuções por worker (tarefas majoritariamente de E/S): **~250 workers**, ~400 com folga de 60%.
- **Varredura do agendador**: 64 shards, cada um consultado a cada 500 ms: 128 consultas de faixa por segundo no total, cada uma lendo ~300 jobs devidos (625/s ÷ 2). Barato, porque a consulta usa o índice `(shard, next_run_at)`.
- **Banda**: 10.000/s × 1 KB = 10 MB/s de mensagens na fila. Irrelevante.

## API

```http
POST /api/v1/jobs
Idempotency-Key: 4f2a...                 # repetir o POST devolve o mesmo job
{ "task": "enviar-relatorio",
  "payload": {"cliente_id": 42},
  "schedule": { "tipo": "cron", "expressao": "0 8 * * 1-5", "fuso": "America/Sao_Paulo" },
                                           # ou {"tipo":"uma-vez","em":"2027-03-01T10:00:00Z"}
  "retry": { "max_tentativas": 5, "backoff_inicial_s": 10 },
  "timeout_s": 300,
  "sobreposicao": "proibir",               # permitir | proibir | substituir
  "misfire": { "politica": "executar-uma-vez", "prazo_s": 3600 } }
→ 201 { "job_id": "job_01J...", "proxima_execucao": "2027-03-01T11:00:00Z" }
→ 422 expressão cron ou fuso inválido · 429 limite do tenant

GET    /api/v1/jobs/{job_id}                         → definição, estado, proxima_execucao
PATCH  /api/v1/jobs/{job_id}   { "estado": "pausado" }
DELETE /api/v1/jobs/{job_id}                         → 204 (não cancela execução em curso, a menos que ?abortar=true)
POST   /api/v1/jobs/{job_id}/execucoes               → 202 dispara agora (execução manual)
GET    /api/v1/jobs/{job_id}/execucoes?cursor=...    → página do histórico

# Contrato interno worker ↔ coordenação
POST /internal/execucoes/{job_id}/{scheduled_time}/lease      → 200 { "tentativa": 3, "lease_ate": ... } | 409 já em andamento/concluída
POST /internal/execucoes/{job_id}/{scheduled_time}/heartbeat  { "tentativa": 3 }
POST /internal/execucoes/{job_id}/{scheduled_time}/resultado  { "tentativa": 3, "status": "ok" | "falha", "erro": "..." }
```

O worker recebe a task com a chave de idempotência `job_id:scheduled_time`. É esse par, e não a hora real de início, que identifica "a execução de 08:00 de segunda".

## Modelo de dados

Banco relacional particionado em **64 shards** por `hash(job_id)`, onde cada shard tem um primário e réplicas. Escolha de projeto: transações curtas com bloqueio de linha dão exclusão mútua e atomicidade sem montar consenso próprio.

```
jobs
  job_id PK, tenant_id, task, payload, schedule_tipo, cron_expr, fuso,
  estado (ativo|pausado|removido), next_run_at, sobreposicao, misfire_politica,
  retry_max, retry_backoff_s, timeout_s, versao
  índice: (estado, next_run_at)  -- por shard; é o "índice de devidos"

execucoes
  job_id, scheduled_time           -- PK composta: no máximo UMA linha por disparo lógico
  tentativa, estado (pendente|em_andamento|ok|falha|morto)
  worker_id, lease_ate, retry_em, iniciou_em, terminou_em, erro
  índices: (estado, retry_em) para retentativas; (estado, lease_ate) para leases vencidos
```

Um job recorrente tem **uma única linha** em `jobs` cujo `next_run_at` avança. Não se materializam execuções futuras (um cron por minuto geraria 525 mil linhas por ano por job). A linha de `execucoes` só nasce quando o disparo é reivindicado.

## Solução recomendada

**Decisão**: **agendadores sem estado** que reivindicam jobs devidos por *polling* transacional no banco particionado, gravam a execução com **chave única `(job_id, scheduled_time)`** e a publicam numa **fila de trabalho**; **workers** pegam mensagens e adquirem um **lease** com contador de tentativa (*fencing*) antes de executar, estendendo-o com *heartbeat*. Garantia *at-least-once* com deduplicação por chave de idempotência.

```mermaid
flowchart LR
    API[API de jobs<br/>stateless] --> DB[(Banco particionado<br/>64 shards<br/>jobs + execucoes)]
    SCH1[Agendador 1] -->|reivindica devidos<br/>a cada 500 ms| DB
    SCH2[Agendador N] -->|reivindica devidos| DB
    SCH1 -->|publica execução| Q[[Fila de trabalho<br/>por classe e tenant]]
    SCH2 --> Q
    REAP[Reaper<br/>leases vencidos<br/>pendentes órfãs<br/>retentativas] --> DB
    REAP --> Q
    Q --> W[Workers<br/>pool de execução]
    W -->|lease, heartbeat,<br/>resultado| DB
    W --> DLQ[(Execuções mortas<br/>e alerta)]
    DB --> HIST[(Histórico frio<br/>armazenamento de objetos)]
```

**Fluxo do disparo (agendador)**
1. A cada 500 ms, para cada shard que ele atende, abre transação curta:
   `SELECT ... FROM jobs WHERE estado='ativo' AND next_run_at <= now() ORDER BY next_run_at LIMIT 500 FOR UPDATE SKIP LOCKED` (ou equivalente do banco). Dois agendadores nunca pegam a mesma linha.
2. Para cada job, aplica a política de sobreposição (se `proibir` e a execução anterior ainda roda, registra "pulada") e a de *misfire* (se o atraso passou do `prazo_s`, pula e registra).
3. Insere `execucoes(job_id, scheduled_time, estado='pendente')`. A chave primária impede segunda linha para o mesmo disparo, mesmo que um agendador repita o passo.
4. Calcula o próximo horário **a partir do horário agendado, não de `now()`** (sem *drift*), respeitando o fuso (ver aprofundamento 4), e faz `UPDATE jobs SET next_run_at=...`. Commit.
5. Após o commit, publica `{job_id, scheduled_time}` na fila e marca `enfileirada`. Se o agendador cair entre commit e publicação, o *reaper* republica pendentes antigas (padrão *outbox*). Pior caso: mensagem duplicada, que a chave idempotente absorve.

**Fluxo de execução (worker)**
1. Recebe a mensagem. Chama o lease: `UPDATE execucoes SET estado='em_andamento', tentativa=tentativa+1, worker_id=?, lease_ate=now()+timeout WHERE (job_id,scheduled_time)=? AND (estado IN ('pendente','enfileirada','falha_aguardando') OR (estado='em_andamento' AND lease_ate < now()))`. Zero linhas afetadas significa que outro worker já cuida ou terminou: descarta a mensagem.
2. Executa a task passando `job_id:scheduled_time` como chave de idempotência. Envia *heartbeat* que estende o lease.
3. No fim, `UPDATE ... SET estado='ok' WHERE ... AND tentativa = <a minha>`. Se outro worker assumiu depois de o lease vencer, a tentativa difere e o resultado antigo é rejeitado (**fencing**).
4. Falha ou *timeout*: o *reaper* calcula `retry_em` com backoff exponencial e jitter, ou marca `morto` após o máximo e alerta o dono do job.

```mermaid
sequenceDiagram
    participant S as Agendador
    participant D as Banco, shard k
    participant Q as Fila
    participant W as Worker
    S->>D: BEGIN; SELECT devidos FOR UPDATE SKIP LOCKED
    S->>D: INSERT execucao PK job_id e scheduled_time
    S->>D: UPDATE jobs SET next_run_at
    S->>D: COMMIT
    S-)Q: publica job_id e scheduled_time
    Q-)W: entrega mensagem
    W->>D: lease condicional, tentativa 1
    D-->>W: ok
    loop a cada timeout/3
        W->>D: heartbeat estende lease
    end
    W->>D: resultado se tentativa = 1
```

## Aprofundamentos

**1. Pontualidade de 2 s.** O atraso total é: espera até o próximo ciclo do agendador (≤ 500 ms) + transação (~10 ms) + fila (~10–50 ms) + espera por worker livre. O último termo é o que estoura o SLO, não o banco. Controles: métrica `lag = iniciou_em − scheduled_time` com alerta em p99 > 1 s; *autoscaling* dos workers por profundidade e idade da fila (a mensagem mais antiga, não só o tamanho); filas separadas por classe de prioridade para que um lote pesado não atrase jobs curtos. Para jobs de precisão alta (sub-segundo), o agendador pode carregar numa heap em memória os jobs devidos nos próximos 5 s e disparar no instante exato, mantendo o banco como fonte da verdade.

**2. Escalar para 10 mil/s sem ponto único de contenção.** O gargalo clássico é o lock de cluster: o Quartz em modo cluster usa banco compartilhado e lock por disparo, e a própria documentação adverte que o desempenho degrada ao somar nós e sugere particionar os jobs entre schedulers distintos quando há milhares de jobs curtos. A resposta aqui é a mesma, aplicada por construção: 64 shards independentes, cada um com seu índice de devidos, e `SKIP LOCKED` para que agendadores que concorrem no mesmo shard não se bloqueiem. Escalar é aumentar o número de shards (rebalanceamento por `hash(job_id)` com consistent hashing) e agendadores, sem coordenação entre eles. Para evitar o efeito manada às 00:00 (todos os jobs "diários" juntos), aplica-se jitter determinístico: o Google, no cron interno, estende o crontab com um curinga que escolhe o valor por um hash da configuração do job; aqui, `?` no campo de minuto escolhe `hash(job_id) mod 60`.

**3. At-least-once, o que isso custa e como se limita.** Existem três janelas de falha: (a) agendador cai depois do commit e antes de publicar → *reaper* republica (duplicata de mensagem, uma só execução lógica); (b) worker cai executando → o lease vence, outra tentativa roda a task de novo (a task pode ter produzido efeitos parciais); (c) worker lento, não morto: o lease vence, um segundo worker começa, e o primeiro ainda escreve efeitos. O *fencing* por `tentativa` protege o **estado do agendador**, mas não os efeitos externos. Por isso o contrato exige idempotência: a task recebe `job_id:scheduled_time` e o sistema de destino deduplica por ele (como em `Idempotency-Key`). Para tasks que **não** podem repetir (pagamento, e-mail em massa), oferece-se o modo `no-máximo-uma-vez`: sem retentativa automática após lease vencido; a execução vai a `incerta` e um humano ou um verificador de domínio decide. O Google cron faz a mesma escolha para jobs delicados: prefere pular um lançamento a duplicá-lo, porque desfazer duplicata é mais difícil que recuperar um disparo perdido.

**4. Tempo, cron e fuso.** Calcule o próximo disparo no fuso do job (nome IANA), não em offset fixo. No horário de verão há horários que não existem (pulo) e que ocorrem duas vezes (volta): defina a regra (executar uma vez, no primeiro instante válido) e teste ambos. Use o relógio do banco (`now()` do primário do shard) como única fonte de tempo para decidir "está devido" e para leases, em vez de comparar relógios de máquinas diferentes. O Quartz exige relógios sincronizados entre nós em cluster, com tolerância em torno de 1 s, justamente porque o horário local decide quem dispara. O *misfire* é decisão de produto: o Kubernetes expõe `startingDeadlineSeconds` e `concurrencyPolicy` (`Allow`, `Forbid`, `Replace`) para isso, e avisa que um CronJob pode criar duas execuções ou nenhuma em certas circunstâncias, logo os jobs devem ser idempotentes.

## Trade-offs e gargalos

- **Polling no banco vs. fila com atraso vs. roda de temporização (timing wheel).** Escolhi polling indexado: durável, simples de operar, e o índice `(shard, next_run_at)` dá a consulta barata. Uma fila com atraso nativo costuma limitar o prazo máximo de atraso e não permite consultar nem cancelar o que está "dormindo". Uma roda em memória é a mais precisa, mas perde estado na queda e exige reconstruir do banco; usei a ideia só como otimização de janela curta (aprofundamento 1).
- **Consenso próprio por shard (Raft/Paxos, como o cron do Google) vs. banco transacional.** O Google registra o início do lançamento no quórum de forma síncrona antes de lançar e fecha o líder antigo para impedir lançamentos concorrentes. Entregamos a mesma exclusão mútua via transação e lease no banco, às custas de depender da disponibilidade do primário do shard. Para 10 mil/s, é o mais simples que cumpre os requisitos; consenso próprio só se justifica se o banco virar o limite.
- **Armazenamento do histórico.** 170 GB/dia no banco transacional não cabe para sempre: arquivar execuções concluídas com mais de 7 dias em objeto frio, mantendo só agregados.
- **Consistência.** Criar/pausar um job é forte (mesma transação que lê `next_run_at`); a visão de status no painel pode vir de réplica com atraso de segundos.
- **Gargalos reais**: pico de horário cheio (jitter + autoscaling com antecedência), *reaper* sobrecarregado depois de uma queda grande (limitar taxa de republicação), tenant ruidoso (cotas e filas separadas por tenant ou classe).
- **Multirregião**: cada job pertence a uma região "dona" (o shard vive lá); a outra região só assume por failover explícito, para não rodar o mesmo job em duas.

## Erros comuns

- Um único processo "agendador" com `sleep` ou `cron` local: ponto único de falha, e ao reiniciar perde ou repete disparos.
- Lock distribuído sem fencing: o worker lento que perdeu o lease continua escrevendo.
- Prometer *exactly-once* sem dizer que depende da idempotência da task no destino.
- Calcular `next_run_at = now() + intervalo` (acumula *drift*) ou ignorar fuso horário e horário de verão.
- Materializar todas as execuções futuras em linhas.
- Esquecer política de sobreposição (job de 10 min agendado a cada 5 min se empilha sem limite) e de *misfire* (religar o sistema e disparar 3.000 execuções atrasadas de uma vez).
- Não separar prioridade e tenant na fila, de modo que um lote atrase tudo.
- Sem *timeout* e *heartbeat*: job travado segura o lease para sempre, ou é dado como morto cedo demais.

## Follow-ups do entrevistador

- **Como garantir que um job rode no máximo uma vez?** → Não se garante só com o agendador. Use o modo `no-máximo-uma-vez` (sem retentativa após lease vencido, estado `incerta`) e chave idempotente no destino; para efeitos críticos, grave a intenção e o resultado numa transação do próprio domínio.
- **E se dois agendadores pegarem o mesmo job?** → Não pegam: a reivindicação é transacional (`SKIP LOCKED`), e mesmo que um passo se repita, a chave `(job_id, scheduled_time)` rejeita a segunda linha.
- **Como evitar atraso quando o banco do shard cai?** → Failover do primário para a réplica (segundos); os disparos devidos nesse intervalo saem no ciclo seguinte e entram na política de *misfire*; os demais 63 shards seguem.
- **Como cancelar uma execução em curso?** → Marque `cancelar_solicitado` na linha; o worker vê no *heartbeat* e interrompe de forma cooperativa; a task deve tratar o sinal.
- **Como suportar dependências entre jobs?** → Camada acima: um orquestrador mantém o grafo e cria jobs "uma vez" quando as dependências concluem. O agendador continua só disparando.
- **Um tenant cria 5 milhões de jobs para a meia-noite.** → Cota de criação, jitter obrigatório acima de certo volume, fila e cota de concorrência por tenant, com back-pressure na API.
- **Como testar o horário de verão?** → Injete um relógio falso; teste os dias de pulo e de repetição em vários fusos, incluindo cron que cai no horário inexistente.

## Ligações com o Atlas

- [Agendamento de tarefas](../../assuntos/mensageria-e-processamento-assincrono/14-agendamento-de-tarefas.md): modelos de agendamento, disparo atrasado e recorrência em sistemas assíncronos.
- [Jobs em background](../../assuntos/mensageria-e-processamento-assincrono/12-jobs-em-background.md): ciclo de vida, timeout e estados de um job executado fora da requisição.
- [Locks distribuídos, leases e fencing tokens](../../assuntos/concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md): por que o lease precisa de token de tentativa para impedir o worker lento.
- [Execução exclusiva e eleição de líder na aplicação](../../assuntos/concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md): alternativas ao polling transacional para garantir um único executor.
- [Semânticas de entrega e confirmação](../../assuntos/mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao.md): at-least-once, ack e reentrega na fila de trabalho.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): como a task absorve a duplicata usando `job_id:scheduled_time`.
- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): política de retentativa das execuções e jitter anti-manada.
- [Aritmética de calendário e recorrência](../../assuntos/tempo-dinheiro-e-identificadores/04-aritmetica-de-calendario-e-recorrencia.md): cron, fusos e horário de verão no cálculo do próximo disparo.

## Referências

**Livros**
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 24 "Distributed Periodic Scheduling with Cron" — https://sre.google/sre-book/distributed-periodic-scheduling/ — embasa: preferir pular a duplicar lançamento, registro síncrono do início do lançamento antes de executar, líder único com réplicas Paxos, nomes de job com horário agendado para retomar lançamentos parciais, jitter por hash no crontab.

**Sites/guias de referência**
- Quartz Scheduler, "Configuring Clustering with JDBC-JobStore" — https://www.quartz-scheduler.org/documentation/quartz-2.3.0/configuration/ConfigJDBCJobStoreClustering.html — embasa: disparo por lock no banco compartilhado, recuperação de jobs de nós caídos, exigência de relógios sincronizados, degradação com mais nós e sugestão de particionar jobs.
- Kubernetes, "CronJob" — https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/ — embasa: `concurrencyPolicy`, `startingDeadlineSeconds`, aviso de que um CronJob pode criar duas execuções ou nenhuma, fuso horário por nome IANA.
- Hello Interview, "Design a Job Scheduler" — https://www.hellointerview.com/learn/system-design/problem-breakdowns/job-scheduler — embasa (somente a introdução aberta; o restante é de acesso pago): distinção task × job, requisitos de agendar e monitorar, meta de 10 mil jobs/s, aprofundamentos de pontualidade em até 2 s, escala e at-least-once.
