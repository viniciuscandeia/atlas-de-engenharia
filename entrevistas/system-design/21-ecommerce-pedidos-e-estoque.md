---
categoria: system-design
slug: ecommerce-pedidos-e-estoque
titulo: "Projete o checkout, os pedidos e o estoque de um e-commerce"
dificuldade: senior
frequencia: alta
atlas: [sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, apis-e-contratos/12-idempotency-keys, banco-de-dados/13-locks-e-contencao-no-banco, concorrencia-e-estado/14-maquinas-de-estado-explicitas, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao]
---

# Projete o checkout, os pedidos e o estoque de um e-commerce

## Pergunta

Projete o núcleo transacional de uma loja online do porte de uma Amazon ou Mercado Livre: o cliente monta o carrinho, faz o checkout, paga, e o pedido segue até a entrega. O que o entrevistador quer ver não é o catálogo nem a busca. É como você **nunca vende o que não tem** (sem travar a loja), **nunca cobra duas vezes**, e **mantém pedido, estoque e pagamento coerentes** quando cada um vive num serviço com banco próprio e qualquer chamada pode falhar no meio.

## Esclarecimentos

**Requisitos funcionais**
- Carrinho (adicionar, remover, alterar quantidade), persistente para logados.
- Checkout: confirmar endereço e frete, **reservar estoque**, pagar, criar o pedido.
- Estoque por SKU e por depósito, com baixa na venda e devolução no cancelamento ou expiração.
- Consultar pedido e histórico de status; cancelar enquanto não despachado.
- Pagamento por provedor externo de pagamentos (PSP): cartão, Pix, boleto.

**Requisitos não funcionais**
- **Invariante forte**: nunca confirmar mais unidades do que existem (zero *overselling*). Aceito vender de menos por minutos (reserva abandonada) antes de vender de mais.
- **Nunca cobrar duas vezes** o mesmo pedido, mesmo com clique duplo, retentativa ou webhook repetido.
- Checkout com p99 abaixo de 1 s fora da chamada do PSP; disponibilidade de 99,95%.
- Pico de 10x em Black Friday, com **SKU quente** (um item em oferta relâmpago concentrando milhares de tentativas por segundo).
- Cada pedido é auditável: quem fez o quê e quando (histórico de status imutável).

**Fora de escopo**: catálogo e busca (servidos por cache e CDN), cálculo de frete e impostos (assumo um serviço que devolve valores), antifraude, logística de entrega, devoluções e estornos fora do cancelamento simples, promoções complexas.

## Estimativas

Premissas: 5 milhões de DAU, 1 milhão de pedidos por dia, 10 SKUs vendidos por segundo no pico de uma oferta relâmpago concentrada em um item.

- **Pedidos**: 1 M / 86.400 s ≈ **12 pedidos/s** na média; pico de 10x ≈ **120/s**. É uma carga **baixa de escrita**, o que permite banco relacional transacional.
- **Carrinho**: 5 M × 5 alterações por dia = 25 M/dia / 86.400 ≈ **290/s**; pico de 10x ≈ 2.900/s. Escrita barata, chave por cliente.
- **Leitura de catálogo** (para dimensionar o que fica fora do núcleo): 5 M × 30 páginas = 150 M/dia / 86.400 ≈ **1.740/s**; pico de 5x ≈ 8.700/s. Absorvido por cache e CDN; só a reserva de estoque chega ao núcleo.
- **SKU quente**: oferta de 1.000 unidades com 100.000 clientes tentando comprar em 60 s = 100.000 / 60 ≈ **1.700 tentativas/s sobre uma única linha de estoque**. Esse é o gargalo real do sistema, não o volume médio.
- **Armazenamento de pedidos**: 1 M × 365 = 365 M pedidos/ano. Cada pedido ≈ 1 KB de cabeçalho + 5 itens × 200 B = ~2 KB; 365 M × 2 KB ≈ **730 GB/ano**; 5 anos ≈ **3,7 TB** (mais histórico de status e índices, fator 2: ~7 TB).
- **Estoque**: 10 M SKUs × 5 depósitos × ~100 B = **5 GB**; cabe na memória de um banco; o que importa é contenção, não tamanho.
- **Eventos**: ~5 eventos por pedido (criado, reservado, pago, confirmado, enviado) × 1 M = 5 M/dia ≈ 60/s. Trivial para um log de eventos.
- **Reservas simultâneas**: 120 pedidos/s × TTL de 10 min = 120 × 600 = **72.000 reservas ativas** no pico. Pequeno.

## API

```http
POST /v1/carrinhos/{carrinho_id}/itens          { "sku": "TV55-A", "quantidade": 1 }   → 200 carrinho

POST /v1/pedidos
Idempotency-Key: 4f1c...                        # obrigatório; repetir devolve o mesmo pedido
{ "carrinho_id": "c-91", "endereco_id": "e-7", "total_esperado": { "valor": 459900, "moeda": "BRL" } }
→ 201 { "pedido_id": "p-2026-0008841", "status": "AGUARDANDO_PAGAMENTO",
        "reserva_expira_em": "2026-12-07T14:10:00Z", "pagamento": { "client_secret": "..." } }
→ 409 { "erro": "ESTOQUE_INSUFICIENTE", "itens": ["TV55-A"] }
→ 409 { "erro": "PRECO_ALTERADO", "total_atual": { "valor": 479900, "moeda": "BRL" } }
→ 422 endereço inválido · 429 limite excedido

GET  /v1/pedidos/{pedido_id}                    → 200 { status, itens, total, historico: [...] }
POST /v1/pedidos/{pedido_id}/cancelar           → 202 (idempotente; 409 se já despachado)

POST /webhooks/psp                               # chamado pelo PSP; assinatura verificada
{ "evento_id": "evt_81", "tipo": "pagamento.confirmado", "pedido_id": "p-2026-0008841", "valor": 459900 }
→ 200 (sempre que o evento já foi processado, para o PSP parar de repetir)
```

Dinheiro vai como **inteiro em menor unidade** (centavos) com a moeda, nunca como ponto flutuante. O cliente envia `total_esperado` para o servidor rejeitar o pedido se o preço mudou entre o carrinho e o checkout. O preço oficial é sempre o do servidor, copiado para o pedido (*snapshot*) na criação.

## Modelo de dados

Cada serviço é dono do seu banco. Banco relacional transacional em todos, porque a escrita é baixa e as invariantes são fortes.

```
# Serviço de Pedidos (shard por cliente_id; pedido_id carrega o shard, p.ex. prefixo)
pedidos          (pedido_id PK, cliente_id, status, total_centavos, moeda, criado_em, reserva_expira_em, versao)
itens_pedido     (pedido_id, sku, quantidade, preco_unitario_centavos)         -- preço copiado (snapshot)
historico_status (pedido_id, seq, de, para, motivo, em)                         -- imutável, só inserção
outbox           (id PK, tipo, chave, payload, criado_em, publicado_em NULL)   -- mesma transação do pedido
idempotencia     (cliente_id, chave, hash_requisicao, resposta, criado_em, PK(cliente_id, chave))
pagamentos       (pagamento_id PK, pedido_id UNIQUE, psp_ref, status, valor_centavos)

# Serviço de Estoque (shard por sku)
estoque  (sku, deposito, disponivel, reservado, versao, PK(sku, deposito), CHECK (disponivel >= 0))
reservas (reserva_id PK, pedido_id UNIQUE por sku, sku, deposito, quantidade, status, expira_em)
        -- status: ATIVA | CONFIRMADA | LIBERADA | EXPIRADA
inbox    (evento_id PK, processado_em)                                            -- dedupe do consumidor
```

`pagamentos.pedido_id UNIQUE` e `reservas (pedido_id, sku)` únicos são a última barreira contra duplicidade: mesmo que a lógica falhe, o banco recusa o segundo registro. `CHECK (disponivel >= 0)` é o cinto de segurança contra *overselling*.

## Solução recomendada

**Decisão**: **Pedidos** e **Estoque** são serviços separados, cada um com seu banco relacional. O checkout é uma **saga orquestrada pelo serviço de Pedidos** com uma **máquina de estados explícita**. A **reserva de estoque** é uma transação curta com decremento condicional (`UPDATE ... WHERE disponivel >= q`) e **validade de 10 minutos**; as mensagens entre serviços saem por **outbox transacional**, e todo consumidor é **idempotente** (tabela *inbox*). O pagamento usa o PSP com chave de idempotência derivada do `pedido_id`, e o **webhook do PSP é a fonte da verdade** de que o pagamento ocorreu.

```mermaid
flowchart LR
    C[Cliente] --> GW[API Gateway<br/>autenticação, limite de taxa]
    GW --> CAR[Serviço de Carrinho<br/>chave por cliente]
    GW --> PED[Serviço de Pedidos<br/>orquestrador da saga]
    PED -->|reserva síncrona<br/>REST/gRPC com timeout| EST[Serviço de Estoque]
    PED --> PDB[(Banco de Pedidos<br/>pedidos, outbox, idempotência)]
    EST --> EDB[(Banco de Estoque<br/>estoque, reservas, inbox)]
    PED -->|cria cobrança<br/>Idempotency-Key = pedido_id| PSP[Provedor de pagamentos]
    PSP -->|webhook assinado| WH[Receptor de webhook]
    WH --> PED
    PDB -->|relay do outbox| LOG[[Log de eventos<br/>Kafka]]
    LOG --> EST
    LOG --> NOT[Notificações / Logística]
    JOB[Job de expiração e reconciliação] --> EDB
    JOB --> PED
    JOB -->|consulta pagamentos pendentes| PSP
```

**Máquina de estados do pedido** (transições só por regra explícita, cada uma gravada em `historico_status`):

```mermaid
stateDiagram-v2
    [*] --> CRIADO
    CRIADO --> ESTOQUE_RESERVADO: reserva OK
    CRIADO --> REJEITADO: estoque insuficiente
    ESTOQUE_RESERVADO --> AGUARDANDO_PAGAMENTO: cobrança criada no PSP
    AGUARDANDO_PAGAMENTO --> PAGO: webhook pagamento.confirmado
    AGUARDANDO_PAGAMENTO --> EXPIRADO: passou reserva_expira_em
    AGUARDANDO_PAGAMENTO --> CANCELADO: pagamento recusado ou cancelamento
    PAGO --> CONFIRMADO: baixa de estoque confirmada
    PAGO --> REEMBOLSO_PENDENTE: reserva perdida (pagamento tardio)
    CONFIRMADO --> ENVIADO
    EXPIRADO --> [*]
    CANCELADO --> [*]
    REEMBOLSO_PENDENTE --> CANCELADO: reembolso feito
    ENVIADO --> [*]
```

**Fluxo principal do checkout**
1. `POST /v1/pedidos` com `Idempotency-Key`. O serviço grava a chave e o hash da requisição na tabela `idempotencia`; se já existe com o mesmo hash, devolve a resposta salva; se existe com hash diferente, 422.
2. Valida preço (compara `total_esperado` com o total recalculado), endereço e itens. Cria o pedido em `CRIADO`, com `itens_pedido` copiados (preço fixo).
3. **Reserva**: chama o Estoque com `reserva_id` determinístico (`pedido_id` + `sku`). O Estoque, numa transação curta e com os SKUs ordenados (evita *deadlock* entre carrinhos com os mesmos itens):
   ```sql
   UPDATE estoque SET disponivel = disponivel - :q, reservado = reservado + :q, versao = versao + 1
    WHERE sku = :sku AND deposito = :dep AND disponivel >= :q;      -- 0 linhas: estoque insuficiente
   INSERT INTO reservas (reserva_id, pedido_id, sku, deposito, quantidade, status, expira_em)
        VALUES (:rid, :pid, :sku, :dep, :q, 'ATIVA', now() + interval '10 minutes')
        ON CONFLICT (reserva_id) DO NOTHING;                         -- repetição da chamada é inofensiva
   ```
   A leitura-e-escrita é **uma instrução atômica**: não existe "ler, decidir, gravar" separados.
4. Falha na reserva → pedido `REJEITADO`, resposta 409 com os itens sem estoque. Sucesso → pedido `ESTOQUE_RESERVADO`.
5. Cria a cobrança no PSP com `Idempotency-Key = pedido_id`; o cartão é tokenizado no navegador pelo SDK do PSP (os números do cartão nunca passam pelos nossos servidores). Pedido vai a `AGUARDANDO_PAGAMENTO`; a resposta 201 devolve o segredo de cliente e `reserva_expira_em`. Quando o cliente começa a pagar, **estenda a reserva** em alguns minutos para cobrir o tempo do 3-D Secure.
6. **Webhook** `pagamento.confirmado`: o receptor valida a assinatura e, numa **única transação**, deduplica por `evento_id`, muda o pedido para `PAGO` (só se estiver em `AGUARDANDO_PAGAMENTO`, `UPDATE ... WHERE status = ...`) e grava no `outbox` o evento `PedidoPago`. Repetir o webhook não muda nada.
7. O relay publica `PedidoPago` no log. O Estoque (consumidor idempotente, `inbox`) transforma a reserva em baixa definitiva (`reservas.status = CONFIRMADA`, `reservado -= q`) e emite `EstoqueBaixado`; o Pedidos move para `CONFIRMADO`.
8. **Caminhos de falha (compensações)**: pagamento recusado ou cancelamento → `PedidoCancelado` → Estoque devolve (`disponivel += q`, `reservado -= q`, reserva `LIBERADA`). Reserva vencida sem pagamento → o job a marca `EXPIRADA` e devolve. **Pagamento tardio** (webhook chega depois da expiração): o Pedidos tenta reservar de novo; se não houver estoque, vai a `REEMBOLSO_PENDENTE` e dispara reembolso automático.

## Aprofundamentos

**1. Como não vender o que não existe, sem travar a loja.** As opções para a reserva, em ordem de preferência:
- *`UPDATE` condicional atômico* (**escolhido**): `SET disponivel = disponivel - q WHERE disponivel >= q`. Uma instrução, lock de linha por poucos milissegundos, correção garantida pelo banco, sem *retry* da aplicação.
- *`SELECT ... FOR UPDATE` mantido durante todo o checkout*: rejeitado. Segura lock por minutos, aumenta *deadlocks* e contenção; o capítulo de reservas de hotel de Alex Xu e o guia do Hello Interview para ingressos recusam essa abordagem pelas mesmas razões.
- *Lock otimista com coluna de versão*: correto, mas sob contenção alta gera muitos conflitos e novas tentativas; o capítulo de hotel o recomenda porque ali a taxa de reservas é baixa. Em SKU quente, não.
- *Restrição `CHECK (disponivel >= 0)`*: serve como rede de segurança (a transação infratora é revertida), mas não como mecanismo principal, porque provoca muitas falhas sob carga e nem todo banco suporta.
A reserva é **separada** da baixa: o estoque "reservado" nunca é entregue a outro, mas ainda não saiu. Sem a validade, uma desistência prenderia unidades para sempre.

**2. Consistência entre Pedidos, Estoque e Pagamento: saga + outbox.** Duas chamadas entre serviços não cabem numa transação de banco, e o commit em duas fases (2PC) é bloqueante e raramente disponível. Usa-se **saga**: sequência de transações locais, cada uma com **compensação** explícita (liberar reserva, cancelar cobrança, reembolsar). Escolhi **orquestração** (o Pedidos comanda) em vez de coreografia porque o fluxo é linear, tem estado de negócio visível ao suporte, e a máquina de estados fica num lugar só; a coreografia espalharia a lógica em eventos. O **outbox transacional** resolve a escrita dupla: o evento é gravado na mesma transação que muda o pedido, e um relay o publica depois, em ordem; isso garante entrega *pelo menos uma vez*, por isso o consumidor deduplica pelo identificador do evento. A saga **não tem isolamento** (outro cliente enxerga estados intermediários): mitigue com o estado `ESTOQUE_RESERVADO` explícito e com reserva por validade, em vez de esperar isolamento.

**3. Pagamento sem cobrança dupla.** Três camadas: (a) chave de idempotência do cliente na criação do pedido; (b) chave de idempotência derivada do `pedido_id` na chamada ao PSP: o PSP guarda o primeiro resultado e devolve o mesmo nas repetições, rejeita parâmetros diferentes para a mesma chave, e pode descartar a chave após 24 h; (c) `pagamentos.pedido_id UNIQUE` no nosso banco. O **webhook** pode chegar duplicado, atrasado ou fora de ordem, então a transição é condicional (`WHERE status = ...`) e deduplicada. Como o webhook pode nunca chegar, um **job de reconciliação** consulta ao PSP, a cada poucos minutos, os pagamentos em `AGUARDANDO_PAGAMENTO` mais antigos que X, e uma conciliação diária compara o extrato do PSP com os pedidos.

**4. SKU quente (oferta relâmpago).** Com 1.700 tentativas/s numa só linha, o `UPDATE` serializa na linha, mas cada uma dura ~1 ms, então ~1.000/s por linha é o teto. Camadas, da mais barata à mais cara:
- *Controle de admissão na borda*: contador atômico em memória (Redis `DECR`) ou sala de espera deixa passar só ~1,2x o estoque para o checkout; o resto recebe "esgotado" sem tocar o banco. Serve só como **filtro**; a verdade continua sendo o banco do Estoque.
- *Estoque dividido em baldes*: em vez de uma linha, N linhas por SKU (ex.: 16 baldes de 62 unidades), cada reserva escolhe um balde ao acaso e tenta o próximo se vazio. A Shopify descreve a ideia de uma unidade por linha com `SKIP LOCKED`, em reservatórios de até 1.000 linhas por item e local, para concorrentes não esperarem a mesma linha.
- Lição de produção da mesma publicação: a Shopify **abandonou o Redis** para reservas porque a reserva (num sistema) e o livro de estoque (noutro) não podiam ser atômicos e isso causava venda a mais ou a menos; passou a manter as reservas no mesmo banco transacional do livro. Reforça a decisão: contador em memória na borda, sim; fonte da verdade, não.

## Trade-offs e gargalos

- **Quando reservar.** Ao adicionar ao carrinho prende estoque de quem só olha; ao iniciar o checkout (escolhido) prende só quem está comprando. Preço: o cliente pode ver "esgotado" no checkout depois de ter o item no carrinho; a mensagem precisa ser boa.
- **Estoque exibido vs estoque real.** A página de produto mostra "disponível" a partir de um cache com segundos de atraso; só a reserva é exata. Mostre faixas ("poucas unidades") em vez de números exatos.
- **Dois serviços vs um banco.** Um monólito modular com Pedidos e Estoque no mesmo banco relacional resolve tudo numa transação ACID, sem saga; Alex Xu usa essa saída no capítulo de reservas de hotel. É o ponto de partida mais barato e correto para 12 pedidos/s. Separei porque o Estoque tem perfil de contenção e escala distintos (SKU quente, vários depósitos) e porque a pergunta pede coerência entre serviços; o custo é saga, outbox e conciliação.
- **Síncrono vs assíncrono na reserva.** A reserva é chamada síncrona (o cliente precisa saber já se há estoque); a baixa e as notificações são assíncronas por eventos.
- **Venda a mais controlada.** Negócios aceitam *overbooking* de poucos por cento (o capítulo de hotel cita 110%) quando o custo de ocioso supera o de desculpas; aqui, para itens físicos únicos, não.
- **Reembolso vs recusar.** Pagamento tardio sem estoque obriga a estornar; é raro, caro em experiência, mas correto.
- **Gargalos reais**: linha do SKU quente, chamadas ao PSP (latência e indisponibilidade; use timeout, *retry* com a mesma chave e circuit breaker) e o relay do outbox sob pico (aumente partições e consumidores).

## Erros comuns

- Ler o estoque, decidir na aplicação e gravar depois (condição de corrida clássica).
- Segurar `SELECT FOR UPDATE` ou transação aberta durante o pagamento.
- Esquecer a **expiração da reserva** (estoque preso) ou confiar só no job, sem checar `expira_em` na confirmação.
- Dupla escrita (banco e fila) sem outbox, perdendo eventos quando o processo cai entre as duas.
- Consumidor sem deduplicação: o mesmo `PedidoPago` baixa o estoque duas vezes.
- Confiar no redirecionamento do navegador como prova de pagamento, em vez do webhook assinado e da reconciliação.
- Aceitar o preço enviado pelo cliente; calcular dinheiro em ponto flutuante.
- Cache como fonte da verdade do estoque.
- Propor commit em duas fases entre serviços sem discutir o custo.
- Não ter estado `PAGO` sem estoque nem plano para pagamento tardio.

## Follow-ups do entrevistador

- **E se o serviço de Pedidos cair entre reservar e cobrar?** → A reserva expira sozinha em 10 min e devolve o estoque; o `Idempotency-Key` do cliente permite repetir o `POST` e retomar o mesmo pedido; o job de reconciliação cuida de pedidos órfãos em `ESTOQUE_RESERVADO`.
- **E se o webhook do PSP nunca chegar?** → Reconciliação periódica consulta o PSP por `pedido_id`; ao achar `succeeded`, aplica a mesma transição que o webhook aplicaria (por isso ela é condicional e idempotente).
- **Como cancelar um pedido já pago?** → Transição `PAGO/CONFIRMADO → CANCELADO` por saga: pede o estorno ao PSP (com chave de idempotência própria), devolve o estoque se ainda não despachado e emite `PedidoCancelado`. Depois de despachado vira devolução, outro fluxo.
- **Como garantir ordem entre `PedidoPago` e `PedidoCancelado`?** → Eventos particionados por `pedido_id` chegam em ordem ao mesmo consumidor; a máquina de estados recusa transições inválidas (ex.: baixar estoque de pedido cancelado).
- **Como escalar o Estoque?** → Particionar por `sku` (acesso é sempre por SKU, uniforme, sem junções); SKU quente usa baldes; réplicas só para leitura de exibição, nunca para reservar.
- **Como lidar com vários depósitos?** → Linha de estoque por `(sku, deposito)`; a reserva escolhe o depósito (mais próximo com saldo) e tenta o seguinte se falhar; a escolha fica gravada na reserva.
- **Como provar que não houve venda a mais?** → Invariante verificável: `disponivel + reservado + baixado = recebido` por SKU; um job confere e alerta; o histórico imutável de reservas permite reconstituir qualquer divergência.

## Ligações com o Atlas

- [Saga](../../assuntos/sistemas-distribuidos-e-consistencia/15-saga.md): transações locais com compensação, orquestração vs coreografia e falta de isolamento.
- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): gravar o evento na mesma transação do pedido e publicar depois.
- [Reserva, reconciliação e invariantes entre serviços](../../assuntos/sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos.md): reserva com validade, conciliação e garantia da invariante de estoque entre serviços.
- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): chave no `POST /pedidos`, no PSP e comparação do hash da requisição.
- [Locks e contenção no banco](../../assuntos/banco-de-dados/13-locks-e-contencao-no-banco.md): `UPDATE` condicional, lock de linha curto e SKU quente.
- [Máquinas de estado explícitas](../../assuntos/concorrencia-e-estado/14-maquinas-de-estado-explicitas.md): ciclo de vida do pedido com transições condicionais.
- [Modelagem de dinheiro](../../assuntos/tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md): valores em menor unidade, moeda explícita e preço copiado no pedido.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): inbox para o mesmo evento não baixar o estoque duas vezes.

## Referências

**Livros**
- Alex Xu e Sahn Lam, *System Design Interview – Volume 2*, cap. "Hotel Reservation System" — https://bytebytego.com/courses/system-design-interview/hotel-reservation-system — embasa: dupla reserva, `reservation_id` como chave de idempotência, comparação entre lock pessimista, lock otimista e restrição de banco, particionamento por chave de consulta, 2PC vs saga e a opção de manter os dados no mesmo banco.

**Blogs**
- Shopify Engineering, "Scaling inventory reservations" — https://shopify.engineering/scaling-inventory-reservations — embasa: reserva curta durante o pagamento e baixa definitiva depois, linhas por unidade com `SKIP LOCKED`, limite de 1.000 linhas por item e local, abandono do Redis por falta de atomicidade com o livro de estoque, ordem fixa de locks.

**Sites/guias de referência**
- Hello Interview, "Ticketmaster" (problem breakdown) — https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster — embasa: rejeição de lock longo no banco, validade da reserva (cerca de 10 min), `SET NX EX` como lock com TTL, webhook de pagamento idempotente, controle otimista como última defesa.
- microservices.io, "Saga" — https://microservices.io/patterns/data/saga.html — embasa: transações locais, compensação, coreografia vs orquestração e ausência de isolamento.
- microservices.io, "Transactional outbox" — https://microservices.io/patterns/data/transactional-outbox.html — embasa: gravar a mensagem na mesma transação do dado de negócio, relay por polling ou log, entrega repetida e consumidor idempotente.
- Stripe, "Idempotent requests" — https://docs.stripe.com/api/idempotent_requests — embasa: chave de idempotência, resposta salva reaplicada nas repetições, erro para parâmetros diferentes, expiração de 24 h.
