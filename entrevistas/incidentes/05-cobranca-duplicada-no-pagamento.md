---
categoria: incidentes
slug: cobranca-duplicada-no-pagamento
titulo: "O cliente foi cobrado duas vezes: como investigar e evitar com idempotência?"
dificuldade: senior
frequencia: alta
atlas: [apis-e-contratos/12-idempotency-keys, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, sistemas-distribuidos-e-consistencia/15-saga, componentes-comuns-de-produto/22-coleta-de-pagamentos-e-inadimplencia, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter]
---

# O cliente foi cobrado duas vezes: como investigar e evitar com idempotência?

## Cenário

O suporte abre um incidente: 37 clientes relatam cobrança em duplicidade no cartão ao pagar um pedido, e o número cresce. O serviço de pagamentos recebe `POST /payments` do checkout, chama o provedor de pagamento (PSP, o gateway externo que processa o cartão), grava o resultado no banco e publica um evento de "pagamento confirmado". O PSP mostra duas capturas aprovadas para o mesmo pedido; o nosso banco só tem um registro "pago". O que você faz, como acha a causa e como garante que isso não aconteça de novo?

## Perguntas a fazer

- Quantos clientes, desde quando, com qual valor total? O problema está crescendo agora? (Decide se paramos algo já.)
- Qual a **distância de tempo** entre as duas cobranças? Milissegundos apontam duplo clique ou concorrência; segundos, timeout do cliente/gateway e retentativa; minutos, job de recuperação ou fila redelivery; horas, reprocessamento (DLQ, replay).
- As duas cobranças têm o mesmo identificador de idempotência no PSP, chaves diferentes, ou nenhuma?
- Houve deploy, mudança de timeout, incidente de infraestrutura (fila, banco, rede) ou degradação do PSP na janela?
- Quais caminhos disparam uma cobrança? Checkout, retry automático, recarga automática, reprocessamento manual, job de reconciliação, webhook do PSP?
- A cobrança duplicada vem do mesmo `order_id`? Do mesmo usuário em pedidos diferentes (aí pode não ser bug, e sim dois pedidos)?

## Mitigação imediata

Primeiro estancar, depois estimar o alcance, depois corrigir a causa. O princípio é **falhar de forma segura**: na dúvida, não cobrar.

1. **Parar a geração de novas duplicatas**: desligue por feature flag o caminho suspeito (retentativa automática de cobrança, job de recuperação, recarga automática). Se a causa ainda é desconhecida, coloque o fluxo em modo "só autorizar, capturar depois" ou pause cobranças automáticas. Um postmortem público de cobrança mostra o custo de não fazer isso: um sistema de recarga automática continuou a cobrar cartões repetidamente porque não conseguia ler nem gravar os saldos, e só parou quando a equipe desligou o faturamento.
2. **Comunicar** suporte e comunicação com clientes: mensagem curta, honesta, com prazo de estorno.
3. **Medir o alcance com consulta**, sem confiar no relato do suporte:

```sql
-- Mais de uma captura aprovada para o mesmo pedido
SELECT order_id, count(*) AS capturas, sum(amount) AS total,
       min(created_at) AS primeira, max(created_at) AS ultima
FROM payments
WHERE status = 'captured'
GROUP BY order_id HAVING count(*) > 1
ORDER BY ultima DESC;
```
   Faça o mesmo do lado do PSP (exportação de transações) e cruze: cobranças no PSP sem correspondente no nosso banco são as mais perigosas (o dinheiro saiu e não temos registro).
4. **Estornar o excedente**, de forma controlada: primeiro uma amostra, depois em lote por script idempotente (estornar uma vez por `charge_id` duplicado, registrando o estorno no livro-razão), com revisão de uma segunda pessoa. Estorno em massa feito às pressas também pode duplicar.
5. **Preservar evidência**: logs, ID de correlação, chaves de idempotência, linhas do banco e do PSP.
6. Se houve cartões bloqueados ou contas suspensas por efeito colateral (também ocorreu no caso público), tratar à parte.

## Diagnóstico

Pergunta central: **por que o sistema decidiu cobrar uma segunda vez**? Hipóteses por probabilidade, com o sinal que confirma:

| # | Hipótese | Sinal que confirma |
|---|---|---|
| 1 | Cliente/checkout reenvia a requisição (duplo clique, retry de rede, reenvio do app) e o servidor não tem chave de idempotência ou não a verifica | Duas requisições com mesmo `order_id`, intervalo de ms a poucos segundos; ausência de header `Idempotency-Key`; ID de requisição diferentes |
| 2 | Timeout do gateway/cliente abaixo do tempo real da cobrança: o cliente desiste, tenta de novo, enquanto a primeira ainda está em andamento | Primeira requisição terminou depois do timeout configurado (ver trace); `504`/cancelamento no cliente, sucesso no servidor |
| 3 | Nosso timeout/erro na chamada ao PSP seguido de retry com **chave nova** (ou sem chave): resultado desconhecido tratado como falha | Duas chamadas ao PSP para o mesmo pedido com chaves diferentes; log de `SocketTimeoutException` antes da segunda |
| 4 | Queda do processo depois de o PSP aprovar e antes de gravar o resultado local; o job de recuperação recobra | Cobrança no PSP sem linha local; reinício do pod no horário; job de recuperação executado minutos depois |
| 5 | Fila com entrega ao-menos-uma-vez e consumidor não idempotente (redelivery após timeout de visibilidade ou rebalanceamento) | Mesmo `message_id` processado duas vezes; ack tardio; rebalanceamento de consumidores no horário |
| 6 | Webhook do PSP duplicado ou fora de ordem gera nova cobrança/entrega | Mesmo `event_id` do PSP processado duas vezes |
| 7 | Verificação de idempotência não atômica (consulta e depois grava): duas requisições concorrentes passam pela checagem ao mesmo tempo | Diferença de milissegundos entre as duas; ausência de restrição única no banco; chave guardada em cache sem `SET NX` |
| 8 | Duas instâncias do agendador executando o mesmo job (sem eleição ou trava) | Mesma cobrança iniciada por dois hosts em segundos |
| 9 | Chave de idempotência gerada por tentativa em vez de por intenção do usuário | Cada tentativa tem UUID próprio no cliente |

Como investigar: pegue um caso, ordene por tempo tudo que tem o `order_id` (logs, traces com o mesmo ID de correlação, linhas de banco, eventos do PSP) e reconstrua a linha do tempo. A distância entre as duas cobranças e as chaves usadas quase sempre apontam a hipótese. Teste a hipótese reproduzindo em homologação (injetar timeout depois da resposta do PSP, matar o processo entre o PSP e o `COMMIT`, reentregar a mesma mensagem).

## Causas raiz comuns

- **Retry sem idempotência** em qualquer camada (cliente, gateway, malha, nossa chamada ao PSP). Retries também se multiplicam por camada, e "tentar de novo" só é seguro para operação idempotente.
- **Tratar "resultado desconhecido" como "falha"**: depois de um timeout, não se sabe se a cobrança aconteceu. O correto é consultar o PSP (ou repetir com a mesma chave), nunca recobrar às cegas.
- **Efeito externo e gravação local sem recuperação**: a chamada ao PSP e o `COMMIT` local não são atômicos; sem registro prévio da intenção e sem reconciliação, uma queda no meio gera duplicidade ou cobrança fantasma.
- **Verificação de idempotência não atômica** ("existe? não; então cobra") sem restrição única nem trava.
- **Mensageria ao-menos-uma-vez** com consumidores que não deduplicam.
- **Sem defesa final** no banco (nenhuma restrição única que impeça duas capturas para o mesmo pedido) e **sem reconciliação** que detecte a divergência.

## Solução recomendada

**Decisão**: uma **chave de idempotência por intenção de pagamento**, gerada pelo cliente e persistida do nosso lado, com **fases atômicas e pontos de recuperação** (uma pequena máquina de estados), **chave derivada propagada ao PSP**, **restrição única como última defesa** e **reconciliação** periódica contra o PSP. Em caso de resultado desconhecido, **consultar ou repetir com a mesma chave; nunca recobrar com chave nova**.

```mermaid
stateDiagram-v2
    [*] --> iniciado: POST com Idempotency-Key
    iniciado --> pagamento_criado: grava intenção local (TX 1)
    pagamento_criado --> cobrando: trava a linha e chama o PSP com chave derivada
    cobrando --> capturado: PSP aprovou (TX 2)
    cobrando --> falhou: PSP recusou de forma definitiva
    cobrando --> desconhecido: timeout/queda
    desconhecido --> capturado: reconciliação consulta o PSP
    desconhecido --> falhou: reconciliação consulta o PSP
    capturado --> [*]
    falhou --> [*]
```

**Como funciona**

1. O cliente gera um UUID por *intenção* (não por tentativa) e o envia em `Idempotency-Key`; o mesmo valor é reutilizado em todo reenvio daquele pedido.
2. O servidor registra a chave numa tabela com restrição única `(usuário, chave)`, junto com um *fingerprint* dos parâmetros. Repetição com os mesmos parâmetros devolve a resposta guardada; com parâmetros diferentes, `409`/`422` (uso incorreto da chave). Uma requisição concorrente com a mesma chave em andamento recebe `409` (ou espera) em vez de executar de novo, graças a uma marca de trava (`locked_at`).
3. A cobrança é dividida em **fases atômicas**: cada gravação local é uma transação, e **cada mutação externa (a chamada ao PSP) é uma fase própria** logo depois de o estado local ter sido confirmado. O `recovery_point` é salvo na mesma transação da fase, de modo que um retry retoma exatamente do último ponto durável, sem repetir o que já foi feito.
4. A chamada ao PSP leva uma chave de idempotência **derivada** da nossa (por exemplo, `pay_<payment_id>`), de modo que se o processo cair no meio da chamada e o retry repetir, o PSP devolve a mesma cobrança em vez de criar outra. Na documentação da Stripe, por exemplo, a resposta da primeira requisição, inclusive erro 500, fica salva e é devolvida em repetições com a mesma chave; a chave aceita até 255 caracteres, o ambiente descarta chaves com mais de 24 horas e parâmetros diferentes para a mesma chave geram erro.
5. Resultado desconhecido (timeout, queda) deixa o pagamento em `desconhecido`; um *completer* (processo que retoma requisições paradas) e a reconciliação consultam o PSP por `payment_id` e movem para `capturado` ou `falhou`. Um *reaper* apaga chaves antigas depois de uma janela de retenção (o texto que usei como base sugere cerca de 72 horas) e um *enqueuer* publica eventos só depois do commit (padrão outbox).
6. **Defesa final no banco**: `UNIQUE (order_id) WHERE status = 'captured'`. Mesmo que toda a lógica acima falhe, o banco recusa a segunda captura.
7. Consumidores de eventos (fila, webhooks do PSP) gravam o `event_id` processado **na mesma transação** do efeito, com restrição única; entrega ao-menos-uma-vez + deduplicação dá o efeito de "exatamente uma vez" visto de fora.

```sql
CREATE TABLE idempotency_keys (
  user_id        BIGINT      NOT NULL,
  key            VARCHAR(255) NOT NULL,
  request_hash   CHAR(64)    NOT NULL,         -- fingerprint dos parâmetros
  recovery_point TEXT        NOT NULL DEFAULT 'iniciado',
  locked_at      TIMESTAMPTZ,
  response_code  INT,
  response_body  JSONB,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);
CREATE TABLE payments (
  id          UUID PRIMARY KEY,
  order_id    BIGINT NOT NULL,
  amount      BIGINT NOT NULL,                 -- centavos
  status      TEXT   NOT NULL,                 -- criado | cobrando | desconhecido | capturado | falhou
  psp_charge  TEXT
);
CREATE UNIQUE INDEX uq_pagamento_capturado ON payments(order_id) WHERE status = 'capturado';
```

```ts
async function pay(userId: string, key: string, req: PayRequest): Promise<PayResponse> {
  const rec = await keys.acquire(userId, key, hash(req));        // INSERT ... ON CONFLICT; devolve resposta guardada ou 409
  if (rec.finished) return rec.response;                          // repetição: não executa de novo

  for (;;) {
    switch (rec.recoveryPoint) {
      case 'iniciado':                                            // fase local atômica
        await db.tx(async tx => {
          await payments.insert(tx, { id: rec.paymentId, orderId: req.orderId, status: 'criado' });
          await keys.advance(tx, rec, 'pagamento_criado');
        });
        break;
      case 'pagamento_criado': {                                  // fase externa, em fase própria
        await payments.markStatus(rec.paymentId, 'cobrando');
        try {
          const ch = await psp.charge({ amount: req.amount, token: req.card },
                                      { idempotencyKey: `pay_${rec.paymentId}` });  // chave derivada
          await db.tx(async tx => {
            await payments.capture(tx, rec.paymentId, ch.id);     // unique parcial é a última defesa
            await keys.finish(tx, rec, 200, { id: rec.paymentId });
          });
        } catch (e) {
          if (isDefinitiveDecline(e)) { await markFailed(rec); break; }
          await payments.markStatus(rec.paymentId, 'desconhecido'); // nunca recobrar com chave nova
          throw new RetryLaterError();                            // reconciliação/retry com a mesma chave
        }
        break;
      }
      default: return keys.responseOf(rec);
    }
    rec.recoveryPoint = (await keys.reload(rec)).recoveryPoint;
  }
}
```

Nada disso exige "exatamente uma vez" da infraestrutura: aceitamos entrega repetida e tornamos cada efeito idempotente.

## Prevenção

- **Métricas e alertas**: pagamentos com mais de uma captura por pedido (alerta imediato), tempo em estado `desconhecido`, taxa de estornos e de `409` de idempotência, divergência entre PSP e livro-razão.
- **Reconciliação** diária (ou horária) entre nosso livro-razão e o extrato do PSP, com alerta em qualquer cobrança sem correspondente. O caso público de recarga automática só foi corrigido porque havia um segundo banco com a contabilidade independente para restaurar os saldos.
- **Fail safe**: sem conseguir ler ou gravar o estado do pagamento/saldo, o sistema não cobra (nunca "tente cobrar assim mesmo").
- **Testes de falha** automatizados: matar o processo entre a chamada ao PSP e o commit; injetar timeout depois da resposta; reentregar a mesma mensagem duas vezes; duas requisições simultâneas com a mesma chave; verificar sempre uma única captura.
- **Retentativas**: um único ponto de retry na pilha, com orçamento (retries por camada se multiplicam) e só em operações idempotentes; timeouts coerentes entre cliente, gateway e PSP.
- **Contratos**: `Idempotency-Key` obrigatória em endpoints de cobrança (rejeitar sem ela), documentada e testada por contrato.
- **Runbook** de estorno e de investigação; postmortem sem culpados.

## Erros comuns

- Responder "vamos usar exactly-once da fila". Entrega exatamente-uma-vez fim a fim não existe; é ao-menos-uma-vez mais deduplicação.
- Chave de idempotência por tentativa (UUID novo a cada retry): não adianta nada.
- Checar a chave **depois** de processar, ou checar sem atomicidade (consulta, depois grava): duas requisições concorrentes passam.
- Guardar a chave só em cache com TTL curto: um evento ocorrido depois do TTL cobra de novo.
- Tratar timeout como falha e recobrar.
- Ignorar o PSP: não propagar a chave ao provedor e não reconciliar.
- Corrigir só o sintoma (estornar) sem a causa.
- Estornar em massa sem script idempotente e sem revisão.
- Confiar que o banco ou a fila "não duplicam" em vez de projetar para a duplicata.
- Esquecer o caso de duplo clique no front-end (desabilitar o botão ajuda, mas não substitui a idempotência no servidor).

## Follow-ups do entrevistador

- **Por que não basta uma verificação "existe esta chave?" antes de cobrar?** → Porque consulta e gravação em passos separados deixam uma janela: duas requisições concorrentes passam pela consulta. A reserva da chave tem de ser atômica (`INSERT` com restrição única ou `SET NX`), e o resultado, gravado de forma durável.
- **O PSP deu timeout. Cobrei ou não?** → Não sei, e por isso não recobro. Consulto o PSP pelo identificador (ou repito a chamada com a mesma chave de idempotência derivada) e só então decido; o pagamento fica `desconhecido` até a reconciliação.
- **Quanto tempo guardar a chave?** → O suficiente para cobrir toda a janela de retentativas e reprocessamentos (da ordem de 24 a 72 horas é comum; a Stripe descarta depois de 24 horas na v1). Para o caso de reprocessamentos mais longos, a restrição única por `order_id` continua protegendo.
- **E com Kafka/SQS no meio?** → Consumidor idempotente: grava `event_id` e o efeito na mesma transação; falha antes do ack leva à reentrega, que o `event_id` já gravado absorve; mensagens venenosas vão para DLQ.
- **E se o serviço de pagamentos e o de pedidos precisam concordar?** → Saga com compensação (estorno) e outbox para publicar eventos de forma atômica com a gravação; cada passo idempotente.
- **Como estorno com segurança, depois do fato?** → Estorno também é uma operação com chave de idempotência (por `charge_id`), em lote controlado, registrado no livro-razão e conciliado com o PSP.
- **Como provaria para o negócio que acabou?** → Consulta de duplicidades zerada por N dias, teste de caos verde na esteira e alerta de "capturas por pedido > 1" silencioso, além da reconciliação sem divergências.

## Ligações com o Atlas

- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): contrato da chave, escopo, janela de retenção e resposta repetida.
- [Idempotência como conceito de resiliência](../../assuntos/resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md): por que retry seguro exige operações idempotentes.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): deduplicar eventos na mesma transação do efeito.
- [Problema da escrita dupla e padrão outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): gravar estado e publicar evento sem perder nem duplicar.
- [A ilusão do exactly-once](../../assuntos/sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md): ao-menos-uma-vez com deduplicação.
- [Saga como padrão de consistência](../../assuntos/sistemas-distribuidos-e-consistencia/15-saga.md): compensação (estorno) entre serviços.
- [Coleta de pagamentos, retentativas, reembolsos e disputas](../../assuntos/componentes-comuns-de-produto/22-coleta-de-pagamentos-e-inadimplencia.md): retentativas de cobrança e reembolsos no produto.
- [Retentativas com backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): retries com orçamento e um único ponto na pilha.

## Referências

**Blogs**
- Brandur Leach, "Implementing Stripe-like Idempotency Keys in Postgres" — https://brandur.org/idempotency-keys — embasa: tabela de chaves, `recovery_point`, fases atômicas, chave derivada para a chamada externa, completer, reaper e enqueuer.
- Twilio, "Billing Incident Post-Mortem: Breakdown, Analysis and Root Cause" — https://www.twilio.com/blog/2013/07/billing-incident-post-mortem-breakdown-analysis-and-root-cause.html — embasa: caso real de cobranças repetidas por recarga automática com saldos ausentes, parada do faturamento, restauração a partir do livro-razão independente, princípio de falhar com segurança.

**Artigos/papers**
- Amazon Builders' Library, "Timeouts, retries and backoff with jitter" — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: não repetir chamadas com efeito colateral sem idempotência, tokens de idempotência, multiplicação de retries por camada.

**Sites/guias de referência**
- Stripe, "Idempotent requests" (API reference) — https://docs.stripe.com/api/idempotent_requests — embasa: chave por requisição, resposta guardada inclusive 500, limite de 255 caracteres, descarte após 24 h na v1, erro com parâmetros diferentes.
- PracHub, "Debug a payment service's charge flow against retries, crashes and timeouts" — https://prachub.com/interview-questions/debug-a-payment-services-charge-flow-against-retries-crashes-and-timeouts — embasa: enunciado típico da pergunta (retries, quedas e timeouts duplicando ou perdendo cobrança) e os pontos esperados: idempotência, máquina de estados e reconciliação de resultado desconhecido.
- Microservices Interview Guide, "Data Consistency" — https://nitinkc.github.io/microservices-interview/interview/04-data-consistency/ — embasa: tabela de resultados por chave, checar idempotência antes de processar, deduplicação por `event_id` na mesma transação, saga com compensação.
