---
categoria: incidentes
slug: job-noturno-nao-terminou
titulo: "O job noturno não terminou ou rodou em duplicidade: como tornar o batch seguro para reexecutar?"
dificuldade: pleno
frequencia: alta
atlas: [mensageria-e-processamento-assincrono/12-jobs-em-background, mensageria-e-processamento-assincrono/14-agendamento-de-tarefas, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono, observabilidade-e-operacao/19-runbooks-e-automacao-operacional]
---

# O job noturno não terminou ou rodou em duplicidade: como tornar o batch seguro para reexecutar?

## Cenário

Todo dia às 02h, um job de faturamento processa 400 mil clientes: calcula o consumo do dia, gera a fatura e envia o e-mail. Às 08h, o time de dados percebe que a tabela de faturas do dia está com 60% dos clientes; a execução está "rodando" há 6 horas, sem erro visível. O engenheiro de plantão, preocupado, dispara o job de novo manualmente. Meia hora depois, o suporte recebe as primeiras reclamações de clientes com **duas faturas e dois e-mails**. O problema tem duas faces: o batch **não terminou** e, na tentativa de consertar, **rodou em duplicidade**. A pergunta pede o diagnóstico imediato e o desenho que torna o job seguro para reexecutar.

## Perguntas a fazer

- **O job está vivo, travado ou morto?** Processo ativo consumindo CPU e fazendo progresso, ou preso em lock/consulta/chamada externa, ou foi morto (OOM, despejo do pod, deploy no meio da execução).
- **O job é idempotente?** Reexecutá-lo produz o mesmo resultado, ou duplica efeitos (fatura, e-mail, cobrança, lançamento contábil)?
- **Qual é o efeito colateral de cada item?** Gravação no próprio banco (reversível) ou ação externa (e-mail, pagamento, chamada a parceiro) que não se desfaz?
- **Onde guarda o progresso?** Existe checkpoint? Se não, o recomeço é do zero.
- **O que mudou?** Volume de dados, plano de consulta, índice, versão, dependência, horário de verão ou fuso.
- **Quantos agendadores ou réplicas podem disparar o job?** Duas instâncias do agendador, uma réplica extra, um `retry` automático do orquestrador.
- **Qual o prazo de negócio?** Faturas precisam estar prontas às 9h? Decide quanto risco se aceita na recuperação.
- **Pular uma execução é aceitável?** Para alguns jobs, perder uma rodada é recuperável; para outros, duplicar é pior que atrasar.

## Mitigação imediata

Regra inspirada no capítulo de cron distribuído do Google SRE: quando não se sabe se o job é seguro para repetir, **atrasar é preferível a duplicar**. Um lançamento duplicado, como uma newsletter enviada duas vezes, pode ser impossível de desfazer; uma execução atrasada se recupera.

1. **Parar o segundo disparo e impedir novos**: desabilitar o agendamento (`kubectl patch cronjob faturamento -p '{"spec":{"suspend":true}}'`) e garantir que apenas uma instância execute. Antes de matar nada, confirmar quantas instâncias estão rodando (`kubectl get pods -l job=faturamento`, ou `ps`).
2. **Dimensionar o estrago da duplicidade antes de continuar:** contar duplicatas (consulta abaixo) e **pausar os efeitos irreversíveis** (envio de e-mail, cobrança): desligar o consumidor de notificações ou o envio por flag, mantendo a fila.
3. **Preservar evidência**: logs das duas execuções, thread dump ou `py-spy dump` do processo travado, estado das tabelas de controle, consultas ativas no banco (`SELECT pid, state, wait_event, query FROM pg_stat_activity WHERE state <> 'idle';`).
4. **Decidir sobre o processo original:** se está progredindo (contador crescendo), deixar terminar e *não* iniciar outro; se está travado e não há mais efeito parcial perigoso, encerrar de forma controlada (`SIGTERM`, não `kill -9`) para que ele salve o checkpoint.
5. **Comunicar**: o negócio sabe do atraso, do prazo estimado e de que alguns clientes receberam faturas duplicadas e como serão tratados.
6. **Corrigir as duplicatas** só depois de entender a causa (ver Solução recomendada), de forma idempotente e com *dry-run*.

Consulta para medir a duplicidade, assumindo faturas por cliente e dia:

```sql
SELECT cliente_id, dia, count(*) AS qtd
FROM faturas
WHERE dia = current_date
GROUP BY cliente_id, dia
HAVING count(*) > 1;
```

## Diagnóstico

Em duas partes: por que **não terminou** e por que **duplicou**.

**Por que não terminou (ordem de probabilidade)**

**1. Crescimento de dados ou regressão de desempenho em uma consulta.** O job cresceu com o volume; um plano de execução mudou depois de uma atualização de estatísticas ou de um índice removido; surgiu uma consulta por item (N+1).
- Confirma: tempo por lote crescendo ao longo dos dias na métrica do job; `EXPLAIN (ANALYZE, BUFFERS)` da consulta principal; contagem de consultas por item nos logs do banco.

**2. Contenção (locks) ou espera em dependência.** O job espera um lock mantido por outra transação (migração, outro job), ou a API de uma dependência (e-mail, pagamento) está lenta ou limitando a taxa, e o job é sequencial.
- Confirma: `pg_stat_activity` com `wait_event_type = 'Lock'`; `pg_locks` com bloqueadores; latência e `429` da dependência; thread dump mostrando threads aguardando I/O de rede.

**3. Processo morto no meio (OOM, despejo do pod, deploy) sem retomada.** O pod foi reiniciado por falta de memória ou por um deploy durante a madrugada, e o job nem sabe onde parou; o orquestrador marcou a execução como "em andamento".
- Confirma: `kubectl describe pod` com `OOMKilled` ou `Evicted`; eventos do cluster; reinícios; log que simplesmente termina sem mensagem final; ausência de checkpoint recente.

**4. Pool de conexões ou memória esgotados, ou lote grande demais.** Carregar os 400 mil clientes em memória de uma vez; uma transação gigante que mantém locks e infla o log de transações.
- Confirma: curva de memória do processo; transação aberta por horas (`xact_start` antigo); tamanho do log de transações.

**5. Item "veneno".** Um registro que trava ou falha o tempo todo e o job tenta de novo indefinidamente, bloqueando os demais.
- Confirma: o mesmo ID repetindo no log; progresso parado em um offset.

**Por que duplicou (ordem de probabilidade)**

**1. Reexecução manual sem idempotência.** É o caso do cenário: o job foi disparado de novo e recomeçou do início, regravando tudo.
- Confirma: duplicatas com datas de criação em dois blocos distintos (a execução original e a manual).

**2. Duas instâncias simultâneas.** Duas réplicas do agendador, ou o orquestrador que reenfileira por timeout enquanto a primeira ainda roda; dois consumidores da mesma fila de "tarefa de faturar o cliente X".
- Confirma: dois identificadores de execução ativos ao mesmo tempo; logs com PIDs ou nomes de pod diferentes processando os mesmos clientes.

**3. Retentativa depois de falha parcial.** O job falhou no meio, o orquestrador reexecutou do início; o que já tinha sido gravado foi gravado de novo (sem chave única).
- Confirma: ausência de restrição `UNIQUE (cliente_id, dia)`; duas linhas com o mesmo cliente e carimbos de tempo de execuções diferentes.

**4. Efeito externo repetido.** Mesmo que a gravação seja idempotente, o e-mail ou a chamada ao parceiro não é: foi chamado de novo sem chave de idempotência.
- Confirma: contagem de envios no provedor de e-mail maior que a de faturas únicas.

**5. Relógio e fuso.** Mudança de horário de verão, ou agendador em fuso diferente, que dispara duas vezes na mesma noite ou define o "dia" de forma diferente entre execuções.
- Confirma: horários de disparo registrados; o "dia" lógico definido por `now()` em fusos distintos.

## Causas raiz comuns

- Job escrito como "faça tudo agora" em vez de "processe este período", sem noção de período, claim ou checkpoint.
- Efeitos colaterais sem chave natural de deduplicação (sem restrição única, sem chave de idempotência no parceiro).
- Falta de exclusão mútua: nada impede duas execuções do mesmo período.
- Lote único e longo, sem pontos de retomada.
- Ausência de monitoramento de "execução concluída": um job que não termina (ou nunca roda) é silencioso.
- Reexecução manual como "procedimento" sem runbook.

## Solução recomendada

**Decisão**: tornar o job **seguro para qualquer número de execuções** (idempotente por construção) em vez de tentar garantir "exatamente uma execução". A frase-chave: toda execução deve poder ser interrompida e reiniciada sem perder nem duplicar dados. O artigo da Encore sobre cron idempotente resume: agendamento é aproximado e "perder uma execução é pior que repetir uma", então a segurança está no job, não no agendador. As duas frases se conciliam assim: enquanto o job *não* é idempotente, atrasar ou pular é melhor que duplicar (regra do Google); depois de torná-lo idempotente, repetir passa a ser inofensivo e é a opção preferida.

Cinco peças, nesta ordem:

1. **Definir o trabalho por período explícito, não por "agora".** O job recebe `periodo = 2026-12-06` e calcula o conjunto de itens a partir dele. Reexecutar produz o mesmo conjunto, independentemente do horário em que roda. Datas no fuso do negócio.

2. **Claim por período (exclusão mútua e registro de conclusão).** Uma linha por `(job, período)`; só quem conseguir criar (ou retomar, após o tempo de expiração) a linha trabalha. A linha registra também a conclusão, o que um lock avulso não faz:

```sql
INSERT INTO job_runs (job, periodo, status, started_at, versao)
VALUES ('faturamento', :periodo, 'running', now(), 1)
ON CONFLICT (job, periodo) DO UPDATE SET started_at = now(), versao = job_runs.versao + 1
  WHERE job_runs.status = 'running'
    AND job_runs.started_at < now() - interval '30 minutes'   -- lease: tomada de execução órfã
RETURNING periodo, versao;  -- versao: contador incrementado a cada tomada (fencing token)
-- nenhuma linha devolvida: já concluído ou em execução em outro lugar -> sair
```

O tempo de expiração deve exceder o lote mais lento normal; o job renova o *lease* periodicamente (`UPDATE job_runs SET started_at = now() WHERE job = 'faturamento' AND periodo = :periodo AND versao = :minha_versao`, e aborta se nenhuma linha for atualizada), e escritas importantes carregam um *fencing token* (a versão do claim) para que uma instância "zumbi" que perdeu o lease não consiga gravar. O Google SRE usa a mesma lógica: cada lançamento é identificado por nome do job mais horário agendado, o estado é registrado antes de proceder e quem perde a liderança deve parar de agir imediatamente.

3. **Idempotência por item, com chave natural e restrição única no armazenamento.** O resultado de processar um cliente é gravado com `INSERT ... ON CONFLICT (cliente_id, periodo) DO NOTHING`. Um reprocessamento só cria o que falta. Para efeitos externos, enviar uma **chave de idempotência determinística** (hash de cliente, período, tipo) ao provedor; ou, melhor, desacoplar com um *outbox*: o job grava "enviar e-mail X" na mesma transação da fatura, e um consumidor idempotente envia. Assim a duplicidade de e-mail deixa de depender do job.

4. **Checkpoint e retomada em lotes.** Processar em lotes de, por exemplo, 1.000 clientes por transação curta, gravando o último ID concluído (ou o status por registro: `pendente`, `concluido`, `falho`). Na retomada, continua do checkpoint; o status por registro permite reprocessar só os falhos. Lotes pequenos também evitam transações longas, uso excessivo de memória e blocos de locks. Para o catch-up: registrar o último período concluído e, a cada execução, processar todos os períodos pendentes até ontem, com um limite de retroatividade para não rodar horas depois de uma parada longa.

5. **Observabilidade e alerta pela ausência.** Métricas de itens processados, falhos e pendentes; duração; idade do último período concluído; alerta quando "o último período concluído" fica atrasado além do prazo (um job que nunca roda não gera erro); alerta de duração acima de um percentil histórico. A lição do guia de notas de system design: resetar a métrica de estado em um bloco `finally`, para refletir o estado final real.

**Por que não só um lock distribuído**: o lock evita a sobreposição, mas não protege contra a queda no meio, nem contra reexecução manual ou do orquestrador. A idempotência cobre todos esses casos; o claim é uma otimização e um registro, não a garantia.

**Plano de recuperação para o incidente atual** (com o desenho novo ainda inexistente): (a) manter suspenso o agendamento; (b) deduplicar as faturas por `(cliente_id, dia)` mantendo a mais antiga, em lotes, com *dry-run* e tabela de auditoria; (c) adicionar a restrição única e só então retomar o processamento dos clientes faltantes por checkpoint; (d) tratar os e-mails duplicados com uma mensagem de correção, se for o caso; (e) reabilitar o agendamento com o claim por período.

## Prevenção

- **Testes**: executar o job duas vezes seguidas e comparar o estado final (deve ser idêntico); matar o processo no meio e retomar; rodar duas instâncias concorrentes sobre o mesmo período (apenas uma trabalha); injetar um item "veneno".
- **Guardrails**: restrição `UNIQUE` no armazenamento para toda saída do job; `concurrencyPolicy: Forbid` no CronJob do Kubernetes como camada extra (escolha de projeto, não substitui o claim); limite de duração (timeout) do job com alerta; limite de retroatividade.
- **Runbook de reexecução**: como suspender, como verificar o estado do período, quando é seguro reexecutar, quem aprova; reexecução manual passa pelo mesmo claim, nunca por "rodar o script de novo".
- **Alertas**: atraso do último período concluído, duração, falhos acima de X%, retomadas por lease expirado (sinal de instabilidade).
- **Fusos e horário de verão**: definir o período em data do negócio, agendar em UTC ou com tratamento explícito, e testar nos dias de mudança de horário.
- **Capacidade**: acompanhar o crescimento do volume e do tempo do job, com revisão quando passar de 50% da janela disponível.

## Erros comuns

- Reexecutar o job "para ver se resolve" sem saber se é idempotente.
- Matar o processo com `kill -9` no meio de uma transação longa, sem checkpoint.
- Confiar só em lock em memória, ou em lock sem expiração (se o processo morre, o job nunca mais roda) ou com expiração menor que o lote mais lento (duas instâncias trabalham).
- Trabalho definido por `now() - 24h`: cada execução vê um conjunto diferente.
- Uma única transação gigante para o lote inteiro.
- Efeitos externos dentro do loop sem chave de idempotência.
- Não alertar quando o job não roda ou não conclui.
- Usar o agendador como garantia de exclusão: a maioria dos agendadores garante "pelo menos uma vez" ou "no máximo uma vez", nunca "exatamente uma".

## Follow-ups do entrevistador

- **Pelo menos uma vez ou no máximo uma vez: qual escolher?** → Depende do efeito. Para um job idempotente (limpeza, recálculo), pelo-menos-uma-vez é melhor; para o que não dá para desfazer e não é idempotente (pagamento, e-mail em massa), o Google prefere "pular a execução" a duplicá-la. A resposta melhor é tornar o job idempotente e ficar com pelo-menos-uma-vez.
- **O que faz o lease expirado e uma instância "zumbi"?** → A instância lenta ainda grava depois de perder o lease. Contramedida: *fencing token* (número monotônico do claim) validado na escrita, de modo que o armazenamento rejeite escritas com token antigo.
- **Como paralelizar o batch com segurança?** → Particionar o período em fatias disjuntas (por faixa de ID ou hash do cliente), cada fatia com seu próprio claim e checkpoint; workers pegam fatias. A idempotência por item preserva a segurança se duas pegarem a mesma fatia.
- **Quando usar um orquestrador de workflow (execução durável) em vez de cron?** → Quando há muitas etapas dependentes, esperas longas, e é preciso retomada automática com estado persistido; para um passo único e simples, o claim por período já basta.
- **Como reprocessar um dia passado?** → Chamando o mesmo job com `periodo` explícito: se já concluído, o claim o recusa; para forçar, uma operação administrativa explícita que reabre o período e registra quem fez.
- **Como lidar com falhas por item?** → Contar e gravar como `falho` com motivo, seguir para o próximo item (não derrubar o lote), expor o número, e reprocessar apenas os falhos depois da correção. Acima de um limite de falhas, interromper e alertar.
- **E se o job precisa de dados "do momento" (preço atual)?** → Congelar um *snapshot* versionado na entrada do período e gravar a versão usada na saída, para que a reexecução produza o mesmo resultado.

## Ligações com o Atlas

- [Jobs em background](../../assuntos/mensageria-e-processamento-assincrono/12-jobs-em-background.md): modelo de execução, retentativas e fila de trabalho.
- [Agendamento de tarefas](../../assuntos/mensageria-e-processamento-assincrono/14-agendamento-de-tarefas.md): disparos aproximados, sobreposição e catch-up.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): chave de deduplicação na mesma transação do efeito.
- [Idempotência (conceito)](../../assuntos/resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md): por que repetir deve ser seguro.
- [Locks distribuídos, leases e fencing tokens](../../assuntos/concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md): lease com expiração e proteção contra instâncias zumbis.
- [Observabilidade de dependências e processamento assíncrono](../../assuntos/observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono.md): métricas de progresso e alerta pela ausência.
- [Runbooks e automação operacional](../../assuntos/observabilidade-e-operacao/19-runbooks-e-automacao-operacional.md): procedimento de reexecução segura.

## Referências

**Livros**
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 24 "Distributed Periodic Scheduling with Cron" — https://sre.google/sre-book/distributed-periodic-scheduling/ — embasa: preferir pular a duplicar o lançamento, jobs com idempotência diferente, identificação do lançamento por nome mais horário agendado, registro do estado antes de lançar, parar imediatamente ao perder a liderança, lançamento em várias etapas idempotente ou com consulta de estado.

**Blogs**
- Encore, "Idempotent cron jobs" — https://encore.dev/articles/idempotent-cron-jobs — embasa: claim por `(job, período)` com tomada após expiração, sobreposição tratada pelo mesmo claim, idempotência por item com `ON CONFLICT`, checkpoint e catch-up com limite, trabalho definido por período e não por "agora", alerta quando o último período concluído atrasa.
- "Batch job failure" (notas de system design) — https://notes-zeta-gold.vercel.app/docs/system-design/interview-scenarios/batch-job-failure — embasa: seguro para matar e reiniciar, chave determinística e upsert, checkpoint e marca d'água, manifesto de IDs, lock por lote que falha rápido, métricas e runbook para o plantão.
