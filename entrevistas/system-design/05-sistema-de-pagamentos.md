---
categoria: system-design
slug: sistema-de-pagamentos
titulo: "Projete um sistema de pagamentos (gateway estilo Stripe)"
dificuldade: senior
frequencia: alta
atlas: [apis-e-contratos/12-idempotency-keys, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/09-consumo-de-webhooks-de-terceiros, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, concorrencia-e-estado/14-maquinas-de-estado-explicitas, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once]
---

# Projete um sistema de pagamentos (gateway estilo Stripe)

## Pergunta

Projete um sistema em que comerciantes (merchants) cobram clientes com cartão de crédito ou débito por uma API, como a de um gateway de pagamentos. O comerciante inicia a cobrança, o cliente paga, e o comerciante consulta o status (pendente, sucesso, falha). A pergunta mede se você entende que, em pagamentos, o problema não é throughput: é **nunca cobrar duas vezes, nunca perder uma cobrança e conseguir provar para onde cada centavo foi**, sobre redes externas (adquirentes, bandeiras) que dão timeout, repetem e mentem por omissão.

## Esclarecimentos

Perguntas que valem fazer antes de desenhar, e as respostas que vou assumir:

**Requisitos funcionais**
- Criar um pagamento (autorizar e capturar) com cartão tokenizado, valor e moeda.
- Consultar o status de um pagamento; receber **webhooks** de mudança de status.
- Estorno total ou parcial.
- Livro-razão (ledger) imutável e conciliação automática com os arquivos de liquidação do adquirente.
- Várias moedas (cada pagamento tem uma só moeda; sem conversão no caminho quente).

**Requisitos não funcionais**
- Latência de iniciação do pagamento com p99 abaixo de 500 ms no nosso lado (a chamada ao adquirente é a parte lenta e fora do nosso controle).
- Pico de ~10.000 pagamentos/s (ordem de grandeza usada em guias de entrevista deste problema).
- Disponibilidade de 99,99% para criar pagamentos (~52 min de indisponibilidade por ano).
- **Correção acima de tudo**: consistência forte por pagamento, durabilidade sem perda, trilha de auditoria completa.
- Dados de cartão nunca entram nos serviços de negócio: ficam num cofre de tokens isolado (reduz o escopo de conformidade PCI).

**Fora de escopo**: assinaturas recorrentes, repasses (payouts) aos comerciantes, disputas (chargebacks), antifraude detalhado (cito o ponto de integração), métodos alternativos como Pix e boleto (cito como extensão).

## Estimativas

Premissas: 50 milhões de pagamentos por dia, pico de 10x a média, 4 linhas de ledger por pagamento, 3 eventos de webhook por pagamento.

- Segundos por dia: 86.400.
- **Pagamentos/s**: 50 M / 86.400 ≈ **580/s** na média; pico de 10x ≈ **5.800/s**, abaixo do teto de 10.000/s que quero suportar com folga.
- **Ledger**: 50 M × 4 = 200 M linhas/dia ≈ **2.300 linhas/s** na média e ~23.000/s no pico. Cada linha ~200 B → 40 GB/dia ≈ **14,6 TB/ano**.
- **Registro de pagamento** (com tentativas e metadados): ~2 KB × 50 M = **100 GB/dia ≈ 36 TB/ano**. Com fator de replicação 3, ~110 TB/ano; cabe em dezenas de nós de banco particionado.
- **Chaves de idempotência**: 50 M por dia × ~1 KB (chave, hash dos parâmetros, resposta guardada) = **~50 GB** no conjunto de 24 h. Cabe em memória de um cluster pequeno, mas a fonte de verdade fica no banco.
- **Webhooks**: 50 M × 3 = 150 M/dia ≈ **1.700 entregas/s** na média (com retentativas, conte 2x).
- **Banda**: requisição de ~2 KB × 580/s ≈ 1,2 MB/s. Rede não é o gargalo; o gargalo é a latência do adquirente: com p99 de 2 s e 5.800 pagamentos/s no pico, o número de chamadas simultâneas em voo é ~5.800 × 2 s ≈ **11.600**. Daí a necessidade de I/O não bloqueante (nada de uma thread por chamada) e de limites de concorrência por adquirente.
- **Verificação de folga do banco**: 5.800 pagamentos/s × ~6 escritas (2 no pagamento, 4 no ledger) ≈ 35.000 escritas/s no pico. Um Postgres sozinho com SSD (ordem de 10^4 IOPS) não aguenta: isso força o particionamento (abaixo).

## API

```http
POST /v1/payments
Idempotency-Key: 6f1d2c9e-7a54-4b8e-9a53-0d7b1c2e8f10      # obrigatório; UUID v4 gerado pelo cliente
{ "amount": 10000,                  // menor unidade da moeda: R$ 100,00 = 10000
  "currency": "BRL",                // ISO 4217
  "payment_method": "tok_8f3a...",  // token do cofre; nunca o número do cartão
  "capture": true,
  "merchant_reference": "pedido-9921" }
→ 201 { "id": "pay_01HZ...", "status": "authorized" | "captured" | "declined" }
→ 202 { "id": "pay_01HZ...", "status": "processing" }      # sem resposta do adquirente dentro do prazo
→ 402 recusa de negócio · 409 mesma chave ainda em execução · 422 mesma chave com parâmetros diferentes · 429 limite de taxa

GET  /v1/payments/{id}                  → { "status": "...", "amount": ..., "events": [...] }
POST /v1/payments/{id}/capture          (Idempotency-Key)
POST /v1/payments/{id}/refunds          (Idempotency-Key) { "amount": 2500 }

POST {url do comerciante}               # webhook de saída
X-Signature: t=1733500000,v1=<HMAC-SHA256>
{ "event_id": "evt_...", "type": "payment.captured", "data": { "id": "pay_01HZ..." } }
```

Regras: `amount` é inteiro (nunca ponto flutuante). Se a mesma `Idempotency-Key` volta com parâmetros diferentes, a API recusa (422) em vez de executar. O `id` do pagamento embute o identificador do shard, para achar o banco certo sem consulta intermediária.

## Modelo de dados

```
payments        (payment_id PK, merchant_id, amount BIGINT, currency, status, payment_method_token,
                 acquirer_ref, version, created_at, updated_at)
payment_attempts(attempt_id PK, payment_id, acquirer, request_id, status, response_code, started_at, ended_at)
idempotency_keys(merchant_id, key, request_hash, payment_id, state, response_code, response_body,
                 locked_at, expires_at)             -- PK (merchant_id, key)
ledger_entries  (entry_id PK, journal_id, payment_id, account_id, amount BIGINT, currency, created_at)
                -- append-only; débito positivo, crédito negativo; soma por journal_id = 0
outbox          (event_id PK, aggregate_id, type, payload, created_at, published_at)
webhook_deliveries(delivery_id PK, event_id, endpoint_id, attempt, next_attempt_at, status)
recon_items     (id PK, source, external_ref, payment_id, expected_amount, actual_amount, state)
```

Máquina de estados do pagamento: `CREATED → PROCESSING → AUTHORIZED | DECLINED | UNKNOWN`; `AUTHORIZED → CAPTURED | VOIDED`; `CAPTURED → PARTIALLY_REFUNDED | REFUNDED`; `UNKNOWN → AUTHORIZED | DECLINED` somente pela reconciliação. Transições ilegais são rejeitadas por `UPDATE ... WHERE status = <esperado> AND version = <esperada>`.

Partição: a chave de shard é `hash(merchant_id, idempotency_key)`, escolhida na criação e embutida no `payment_id`. Assim o registro de idempotência, o pagamento, as linhas de ledger e o outbox de um pagamento vivem **no mesmo shard e na mesma transação local**, sem transação distribuída. Esta é uma escolha de projeto (alternativas em Trade-offs).

## Solução recomendada

**Decisão**: separar **aceitar** (síncrono, curto, protegido por idempotência) de **executar** (chamada ao adquirente com identificador estável, estado gravado antes e depois). Persistir a intenção (`PROCESSING`) antes de falar com o adquirente; tratar timeout como `UNKNOWN` e resolvê-lo por consulta e reconciliação, nunca por nova cobrança às cegas. O estado e o **ledger de partida dobrada** mudam na mesma transação local, e os eventos saem por **outbox** (padrão de publicação confiável) para Kafka e webhooks. A conciliação em três níveis é a rede de segurança final.

```mermaid
flowchart LR
    M[Comerciante / SDK] --> GW[API Gateway<br/>TLS, autenticação, limite de taxa]
    GW --> PS[Serviço de pagamentos<br/>stateless]
    PS -->|1. chave + PROCESSING<br/>transação local| DB[(Banco particionado<br/>payments, idempotency, ledger, outbox)]
    PS -->|2. detokeniza| VAULT[(Cofre de tokens<br/>isolado, escopo PCI)]
    PS -->|3. autoriza com request_id estável| EX[Executor de adquirentes<br/>roteamento + circuit breaker por adquirente]
    EX --> ACQ[Adquirentes / bandeiras]
    PS -->|4. estado final + linhas de ledger + outbox<br/>mesma transação| DB
    DB -->|outbox| REL[Relay do outbox]
    REL --> K[[Kafka: eventos de pagamento]]
    K --> WH[Entrega de webhooks<br/>backoff + jitter]
    K --> BAL[Projeção de saldos]
    WH --> M
    ACQ -. arquivos de liquidação .-> REC[Reconciliação<br/>3 níveis]
    DB --> REC
    REC -->|resolve UNKNOWN / exceções| PS
```

**Fluxo de criação**
1. Gateway valida credencial e aplica limite de taxa por comerciante.
2. O serviço calcula o shard e, **numa transação local**, insere `idempotency_keys` (estado `em_execucao`, com `request_hash`) e `payments` em `PROCESSING`, mais uma linha em `payment_attempts`. Se a chave já existe: mesmo `request_hash` e concluída → devolve a resposta guardada; ainda em execução → 409; `request_hash` diferente → 422.
3. Detokeniza no cofre e chama o adquirente enviando `payment_id` (ou `attempt_id`) como referência única, para que uma repetição seja reconhecida do outro lado. A chamada tem prazo (ex.: 3 s) e circuit breaker por adquirente e por bandeira.
4. Resposta clara (aprovado/recusado): **numa transação local** atualiza o pagamento (com `version`), grava as linhas de ledger, o outbox e a resposta na chave de idempotência. Devolve 201.
5. Timeout ou resposta ambígua: marca `UNKNOWN`, devolve 202. **Não repete automaticamente.** Um trabalhador de recuperação consulta o adquirente pela referência (consulta de status) e, se o adquirente não responder, a conciliação resolve.
6. O relay publica o outbox no Kafka (pelo menos uma vez); consumidores deduplicam por `event_id`.

**Ledger de partida dobrada.** Captura de R$ 100,00 com taxa de 3%: débito de 10000 em "a receber do adquirente"; crédito de 9700 em "a pagar ao comerciante"; crédito de 300 em "receita de taxas". Soma = 0. Nada é atualizado ou apagado: estorno é um novo `journal` com lançamentos inversos. Saldos são **projeções** calculadas a partir das linhas (ou de um agregado mantido pelo consumidor), não colunas atualizadas no caminho quente: isso tira a contenção de "conta quente" do pagamento. Contas de compensação (clearing) devem zerar em regime estacionário; saldo residual indica problema.

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> PROCESSING: persistir intenção
    PROCESSING --> AUTHORIZED: aprovado
    PROCESSING --> DECLINED: recusado
    PROCESSING --> UNKNOWN: timeout / resposta ambígua
    UNKNOWN --> AUTHORIZED: consulta ou conciliação confirma
    UNKNOWN --> DECLINED: consulta ou conciliação nega
    AUTHORIZED --> CAPTURED: captura
    AUTHORIZED --> VOIDED: cancelamento
    CAPTURED --> PARTIALLY_REFUNDED
    CAPTURED --> REFUNDED
    PARTIALLY_REFUNDED --> REFUNDED
```

## Aprofundamentos

**1. Idempotência de ponta a ponta (o ponto que mais se cava).** O cliente gera a chave (UUID v4, até 255 caracteres, sem dados sensíveis). O servidor guarda o `request_hash`, o código e o corpo da **primeira** resposta e devolve o mesmo resultado a qualquer repetição, inclusive um erro 500, como a API da Stripe documenta para a versão v1; guardar só depois que a execução começou (validação que falha não consome a chave) e expirar chaves após 24 h também são decisões documentadas lá. No meu desenho a linha da chave é gravada **na mesma transação** do pagamento, então não existe "pagamento criado sem chave" nem o inverso. A idempotência cobre o lado do cliente; para o lado do adquirente, o identificador estável enviado cobre a retentativa interna. As duas pontas juntas dão o efeito de "exatamente uma vez" sobre redes que só garantem pelo-menos-uma-vez. A retentativa do cliente usa backoff exponencial com jitter, para não gerar tempestade de requisições contra um servidor já degradado.

**2. Resposta ambígua e pagamento órfão.** O pior instante é entre "adquirente aprovou" e "gravei no banco": se o processo morre aí, houve cobrança sem registro. Duas defesas: (a) a intenção `PROCESSING` é persistida **antes** da chamada, então a cobrança possível sempre tem um registro para ser achado; (b) um detector varre pagamentos presos em `PROCESSING`/`UNKNOWN` além de um limite (ex.: 60 s), consulta o adquirente pela referência e resolve o estado. Recusas de negócio (saldo insuficiente, cartão bloqueado) **não** são repetidas; só erros transitórios (rede, 5xx) são, sempre com a mesma referência.

**3. Ledger e conciliação.** O ledger é a fonte de verdade financeira, imutável e auditável; a Stripe descreve o seu como log imutável usado como registro oficial, com partida dobrada permitindo provar a consistência, e correções feitas por reversão e reprocessamento, não por edição. Conciliação em três níveis, em lote (tipicamente diário): **interna** (pagamentos × ledger), **externa** (ledger × arquivos de liquidação do adquirente) e **bancária** (ledger × extrato). Divergências viram uma lista de exceções para revisão humana; correção automática de dinheiro é arriscada e só vale para casos de regra clara (ex.: `UNKNOWN` que o adquirente confirma como aprovado). Rode por segmento (adquirente, país, comerciante) para limitar o raio de impacto.

**4. Particionamento e conta quente.** Sharding por `payment_id` ou por `hash(merchant_id, chave)` espalha a carga uniformemente; sharding só por `merchant_id` cria shard quente para comerciantes grandes. O custo da minha escolha: consultas "todos os pagamentos do comerciante X" viram varredura em todos os shards, então elas saem de uma **visão de leitura** (índice de busca/armazém analítico alimentado pelo Kafka). A Uber relata o problema análogo de "entidade quente" no ledger de B2B e o resolveu com escrita em lote serializada (ganho de 10x); a minha alternativa é nem manter saldo no caminho quente.

## Trade-offs e gargalos

- **Síncrono vs assíncrono na resposta.** Responder 201 só após o adquirente dá melhor experiência (resultado imediato), mas amarra a latência a um terceiro. Escolhi esperar até um prazo curto e cair para 202 + webhook. Um modelo 100% assíncrono (sempre 202) simplifica, mas piora o checkout.
- **Kafka vs fila simples vs só o outbox no banco.** O outbox garante a atomicidade estado + evento; Kafka entrega ordem por chave (`payment_id`) e reprocessamento. Para volume menor, o próprio relay lendo o outbox e chamando os webhooks diretamente bastaria.
- **Saldo por coluna atualizada vs projeção.** Coluna atualizada dá saldo imediato, mas serializa escritas por conta (conta quente) e exige transação entre contas/shards. Projeção deixa o saldo defasado por segundos; para repasses uso margem de segurança (reserva) em vez de saldo "ao vivo".
- **Event sourcing completo vs estado + ledger.** Event sourcing reconstrói tudo dos eventos, porém impõe complexidade de leitura. O ledger append-only já entrega a auditoria que o domínio exige; guardo o estado atual na tabela de pagamentos.
- **Vários adquirentes.** Roteamento por bandeira/moeda/região e por taxa de aprovação melhora conversão e disponibilidade; custo: um conector por adquirente, normalização de códigos de erro e circuit breaker granular (por adquirente **e** por bandeira, pois falhas parciais são comuns).
- **Fail-open vs fail-closed.** Componentes acessórios (analytics, pontos de fidelidade) falham aberto; antifraude e triagem de sanções falham fechado: é melhor recusar do que aprovar sem checagem.
- **Gargalos reais**: latência e disponibilidade do adquirente, fila de webhooks quando um comerciante fica fora do ar (isolar por endpoint, backoff, e desativar após N dias), e a conciliação em volume.

## Erros comuns

- Guardar valor em ponto flutuante, ou sem moeda; esquecer que moedas têm expoentes diferentes (JPY sem casas, BRL com 2).
- Dizer "uso uma transação distribuída (2PC) com o adquirente": o adquirente é externo e não participa de 2PC; o que existe é idempotência + conciliação.
- Repetir automaticamente depois de timeout sem referência estável: cobrança em dobro.
- Não persistir a intenção antes de chamar o adquirente.
- Tratar idempotência como cache de resposta com TTL, sem gravar a chave na mesma transação do pagamento, ou sem validar que os parâmetros são os mesmos.
- Ledger com `UPDATE` de saldo e sem trilha, ou sem a regra "soma do lançamento é zero".
- Esquecer conciliação: sem ela, divergências com o adquirente só aparecem quando um cliente reclama.
- Colocar o número do cartão em logs ou nos serviços de negócio, em vez de um cofre isolado com token.
- Webhook sem assinatura, sem `event_id` para deduplicação ou sem política de retentativa.

## Follow-ups do entrevistador

- **E se o mesmo cliente enviar duas requisições simultâneas com a mesma chave?** → A inserção da chave tem restrição de unicidade: a segunda não consegue criar a linha, encontra a primeira em execução e recebe 409 (ou espera pela primeira, com prazo); nunca executa duas vezes.
- **O que acontece se o serviço cair depois do adquirente aprovar?** → A intenção `PROCESSING` já estava gravada. O detector acha o pagamento parado, consulta o adquirente pela referência e conclui o estado; o ledger só é escrito junto com a transição.
- **Como estornar parcialmente com segurança?** → Estorno é outro pagamento-filho com sua própria chave de idempotência; a soma dos estornos nunca passa do valor capturado, garantido por atualização condicional no pagamento (`captured_amount - refunded_amount >= valor`).
- **Como garantir que o webhook chega?** → Pelo-menos-uma-vez: outbox + retentativas com backoff e jitter, assinatura HMAC, `event_id` para o comerciante deduplicar, e o `GET` de status como fonte da verdade quando o webhook atrasa.
- **Como escala para 10x o volume?** → Mais shards (o `payment_id` embute o shard, então o roteamento é determinístico; remapear exige um nível de indireção ou "shards virtuais"), mais partições no Kafka e visão de leitura para consultas globais.
- **Como suportar Pix ou boleto?** → O fluxo vira assíncrono por natureza: `PROCESSING` fica aberto até uma notificação do arranjo de pagamento; os mesmos estado, ledger e reconciliação valem.
- **Como detectar um bug de ledger em produção?** → Alarme no desvio de soma por `journal` (deve ser zero), saldo residual em contas de compensação, e a conciliação diária interna.

## Ligações com o Atlas

- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): contrato da chave de idempotência, escopo, expiração e reuso com parâmetros diferentes.
- [Modelagem de dinheiro](../../assuntos/tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md): inteiros na menor unidade, moeda explícita e armadilhas de ponto flutuante.
- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): por que estado e evento precisam sair da mesma transação.
- [Reconciliação com sistemas externos](../../assuntos/integracao-e-legado/11-reconciliacao-com-sistemas-externos.md): comparar arquivos de liquidação com o ledger e tratar exceções.
- [Consumo de webhooks de terceiros](../../assuntos/integracao-e-legado/09-consumo-de-webhooks-de-terceiros.md): o lado do receptor (assinatura, deduplicação, ordem) dos webhooks que enviamos e recebemos.
- [Circuit breaker](../../assuntos/resiliencia-e-tolerancia-a-falhas/07-circuit-breaker.md): isolar um adquirente degradado por adquirente e por bandeira.
- [Máquinas de estado explícitas](../../assuntos/concorrencia-e-estado/14-maquinas-de-estado-explicitas.md): transições legais do pagamento e atualização condicional.
- [A ilusão do exactly-once](../../assuntos/sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md): idempotência mais pelo-menos-uma-vez como substituto do "exatamente uma vez".

## Referências

**Blogs**
- Stripe, artigo de engenharia sobre idempotência — https://stripe.com/blog/idempotency — embasa: chave enviada pelo cliente, resposta em cache para falha de resposta, retentativas com backoff exponencial e jitter.
- Stripe, artigo de engenharia sobre o Ledger (rastreamento e validação de movimentação de dinheiro) — https://stripe.dev/blog/ledger-stripe-system-for-tracking-and-validating-money-movement — embasa: ledger imutável como fonte de verdade, partida dobrada, contas de compensação que devem zerar, correção por reversão e reprocessamento.
- Uber Engineering, retrospectiva da plataforma de pagamentos — https://www.uber.com/blog/ubers-payments-platform/ — embasa: ordem monetária imutável com soma zero, partida dobrada, ajuste por nova ordem, problema de entidade quente e escrita em lote serializada.

**Sites/guias de referência**
- Stripe, documentação "Idempotent requests" — https://docs.stripe.com/api/idempotent_requests — embasa: chave de até 255 caracteres, resposta guardada inclusive 500, comparação de parâmetros, expiração após 24 h (API v1), resultado só guardado após início da execução.
- Hello Interview, breakdown de sistema de pagamentos (parte pública) — https://www.hellointerview.com/learn/system-design/problem-breakdowns/payment-system — embasa: escopo (iniciar pagamento, cartão, consultar status), meta de ~10.000 TPS no pico e temas de aprofundamento (durabilidade, integridade financeira, webhooks).
- Snowan, notas de estudo "Design Payment System" — https://snowan.gitbook.io/study-notes/ai-blogs/design-payment-system — embasa: estado UNKNOWN sem retentativa automática, conciliação em três níveis, tabela de pagamentos com valor inteiro, circuit breaker por adquirente e por bandeira, ledger de partida dobrada.
