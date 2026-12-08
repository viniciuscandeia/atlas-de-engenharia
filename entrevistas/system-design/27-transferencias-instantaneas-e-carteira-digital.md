---
categoria: system-design
slug: transferencias-instantaneas-e-carteira-digital
titulo: "Projete um sistema de transferências instantâneas e carteira digital (estilo PIX/UPI) com ledger"
dificuldade: senior
frequencia: alta
atlas: [componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas, apis-e-contratos/12-idempotency-keys, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos]
---

# Projete um sistema de transferências instantâneas e carteira digital (estilo PIX/UPI) com ledger

## Pergunta

Projete o backend de uma carteira digital de uma instituição de pagamento: o usuário tem saldo, envia dinheiro a outro usuário da mesma carteira ou a outra instituição por um trilho de pagamento instantâneo (estilo Pix ou UPI) e recebe transferências de fora. A transferência liquida em segundos, 24 horas por dia. O requisito que domina tudo: **nunca perder, duplicar ou inventar dinheiro**, mesmo com retentativas, quedas e timeouts. A pergunta mede se você modela o saldo como consequência de um **livro-razão** de partidas dobradas, trata idempotência como requisito de primeira classe e sabe o que fazer quando a resposta do outro lado não chega.

## Esclarecimentos

**Requisitos funcionais**
- Consultar saldo (disponível e total) e extrato paginado.
- Transferir entre carteiras da própria instituição (**on-us**), liquidando na hora.
- Enviar a outra instituição pelo trilho instantâneo e receber de fora (**off-us**).
- Estornar/devolver uma transferência já concluída (nova transferência no sentido inverso, nunca edição).
- Tarifa e limite por transferência (modelo simples: tarifa cobrada como lançamento próprio).

**Requisitos não funcionais**
- Correção acima de tudo: sem saldo negativo indevido, sem dupla cobrança, sem dinheiro "no ar" sem registro. Consistência forte dentro do livro-razão.
- Idempotência de ponta a ponta: repetir um pedido não repete o efeito.
- Transferência on-us concluída em poucos segundos (alvo: p99 abaixo de 1 s no servidor). Off-us depende do trilho (ver estimativas).
- Disponibilidade de 24x7 sem janela de manutenção; RPO zero para o livro-razão (nenhum lançamento confirmado pode sumir num failover).
- Auditoria: todo saldo precisa ser explicável a partir dos lançamentos; trilha imutável.

**Fora de escopo**: abertura de conta e KYC, antifraude em detalhe (cito onde entra), cartões, câmbio, chaves de endereçamento e diretório de contas, e regras regulatórias específicas.

## Estimativas

Premissas minhas (instituição grande, mas não o próprio sistema central): 50 milhões de carteiras, 10 milhões ativas por dia, 3 transferências por ativo por dia.

- **Transferências**: 10 M × 3 = **30 M/dia**; 30 M / 86.400 ≈ **350/s** na média. Pico de 5x: **~1.750/s**.
- **Lançamentos**: cada transferência gera 2 lançamentos (débito e crédito); com tarifa e etapas de liquidação, assumo 3 em média: 30 M × 3 = **90 M/dia**. A ~150 B por lançamento: **13,5 GB/dia**, ~4,9 TB/ano; com retenção de 5 anos (premissa), ~25 TB e ~75 TB com 3 réplicas.
- **Escritas no banco no pico**: por transferência, ~3 inserções de lançamento, 2 atualizações de saldo, 1 de transferência e 1 de registro de idempotência ≈ 7 escritas. 1.750 × 7 ≈ **12.000 escritas/s**: cabe num primário relacional bem dimensionado com réplica síncrona. **Não preciso de sharding no dia 1**; esse número é o argumento.
- **Saldos**: 50 M linhas × ~100 B = **5 GB**: cabe em memória do banco; é a tabela mais quente.
- **Idempotência**: 30 M/dia × 300 B = 9 GB/dia; guardar 7 dias quentes ≈ **63 GB**, depois arquivar.
- **Conta quente**: um comerciante que recebe 1.000 créditos/s serializa 1.000 atualizações/s na mesma linha. Com ~1 ms por transação segurando o bloqueio, o teto é da ordem de mil por segundo por linha (ordem de grandeza). É o gargalo clássico e tem tratamento próprio.
- **Referência do trilho**: o relatório anual do SPI (Banco Central) reporta média de 225 milhões de operações liquidadas por dia nas sextas-feiras de 2025, ou seja ~2.600/s na média do país. Nossa instituição é uma fração disso. O mesmo relatório define como acordo de nível de serviço que 50% dos Pix levem menos de 2,8 s dentro do SPI e 99% menos de 4,6 s; o orçamento total do nosso lado precisa caber em volta disso.

## API

```http
POST /api/v1/transferencias
Idempotency-Key: 5f0c9e5a-...          # obrigatório, gerado pelo cliente por tentativa de negócio
{ "conta_origem": "c-123",
  "destino": { "tipo": "interna", "conta": "c-987" },          // ou { "tipo": "externa", "chave": "..." }
  "valor": { "minor": 12550, "moeda": "BRL" },                 // inteiro em centavos
  "descricao": "aluguel" }
→ 201 { "id": "t-77", "estado": "concluida" }                  // on-us
→ 202 { "id": "t-78", "estado": "em_processamento" }           // off-us: aguardando liquidação
→ 200 mesma resposta guardada, se o Idempotency-Key já foi usado com o mesmo corpo
→ 409 mesma chave ainda em processamento · 422 mesma chave com corpo diferente · 402 saldo insuficiente

GET /api/v1/transferencias/{id}                 → estado atual e histórico de estados
GET /api/v1/contas/{id}/saldo                   → { "disponivel": 90500, "total": 103050, "moeda": "BRL" }
GET /api/v1/contas/{id}/extrato?cursor=&limite= → lançamentos em ordem (paginação por cursor)
POST /api/v1/transferencias/{id}/devolucao      → cria transferência inversa vinculada à original
```

O cliente repete o `POST` com a **mesma** chave após timeout, com recuo exponencial e *jitter*; o servidor devolve o resultado original sem refazer a operação.

## Modelo de dados

Banco relacional ACID (PostgreSQL ou equivalente). Valores sempre em inteiro de unidade menor (`bigint` em centavos), nunca ponto flutuante.

```
contas        (id PK, dono_id, tipo [cliente|sistema], moeda, status)
saldos        (conta_id PK, postado bigint, retido bigint, versao)       -- cache derivado dos lançamentos
transferencias(id PK, idem_key UNIQUE, hash_corpo, tipo [on_us|saida|entrada|devolucao],
               origem, destino, valor, moeda, estado, ref_externa UNIQUE NULL, criada_em, atualizada_em)
lancamentos   (id PK, transferencia_id FK, conta_id FK, sentido [D|C], valor > 0, criado_em)   -- só INSERT
outbox        (id PK, tipo, payload, criado_em, publicado_em NULL)
```

- **Partidas dobradas**: toda transferência soma débitos = créditos. Contas de cliente e **contas do sistema** (liquidação no trilho, receita de tarifa, "em trânsito") participam do mesmo livro, de modo que nenhum dinheiro existe fora dele.
- **`lancamentos` é a verdade; `saldos` é cache** atualizado na mesma transação. Revoga-se `UPDATE` e `DELETE` na tabela de lançamentos; erro se corrige com lançamento novo.
- `saldos.retido` guarda reservas de transferências em andamento; `disponivel = postado - retido`.
- A chave `idem_key` é `UNIQUE`; `ref_externa UNIQUE` impede duas entradas do mesmo pagamento recebido de fora.
- `outbox` publica eventos (notificação, extrato, analytics) com o mesmo commit do lançamento.

## Solução recomendada

**Decisão**: um **livro-razão de partidas dobradas, append-only, num banco relacional ACID** (primário com réplica síncrona em outra zona), onde cada transferência é **uma transação** que insere os lançamentos, atualiza os saldos em cache e grava o registro de idempotência juntos. Transferência off-us é uma **máquina de estados com reserva**: retém o valor, envia ao trilho, e confirma ou devolve conforme o desfecho, com **reconciliação contínua** contra o extrato do trilho. Sharding só entra quando as estimativas o exigirem.

```mermaid
flowchart LR
    APP[App / API do cliente] --> GW[Gateway<br/>autenticação e limites]
    GW --> TS[Serviço de transferências<br/>stateless]
    TS -->|1. antifraude síncrono| AF[Antifraude]
    TS -->|2. transação ACID| DB[(Banco do livro-razão<br/>primário + réplica síncrona)]
    DB --> OB[Relay do outbox]
    OB --> K[[Fila de eventos]]
    K --> NOT[Notificações]
    K --> EXT[Serviço de extrato<br/>modelo de leitura]
    TS -->|3. saída: envia ordem| ADP[Adaptador do trilho<br/>instantâneo]
    ADP <--> SPI[Trilho de liquidação<br/>instantânea]
    ADP -->|4. confirmação ou rejeição| TS
    REC[Conciliador contínuo] --> DB
    REC --> SPI
    AUD[Verificador de invariantes<br/>soma D = soma C, saldo = lançamentos] --> DB
```

**Fluxo on-us** (uma transação, sem coordenação distribuída)
1. Antifraude e limites rodam antes (síncronos, com orçamento de tempo curto).
2. `BEGIN`. Insere em `transferencias` com `idem_key`: se violar `UNIQUE`, outra tentativa existe; devolve o resultado guardado (ou 409 se ainda em processamento).
3. Debita a origem com **atualização condicional**: `UPDATE saldos SET postado = postado - :v WHERE conta_id = :o AND postado - retido >= :v`. Zero linhas afetadas = saldo insuficiente, aborta com 402. As atualizações acontecem **sempre em ordem crescente de `conta_id`**, para que duas transferências opostas (A→B e B→A) não travem em deadlock.
4. Credita o destino, insere os dois lançamentos (D na origem, C no destino), marca a transferência `concluida`, grava a resposta no registro de idempotência e escreve no outbox. `COMMIT`.
5. Tudo ou nada: ou os lançamentos, os saldos, a resposta e o evento existem juntos, ou nenhum.

**Fluxo off-us (saída)** como máquina de estados: `criada → retida → enviada → concluida | rejeitada | indefinida`

```mermaid
sequenceDiagram
    participant C as Cliente
    participant T as Serviço de transferências
    participant L as Livro-razão
    participant R as Trilho instantâneo
    C->>T: POST /transferencias, Idempotency-Key
    T->>L: tx1: reserva (D cliente, C em-trânsito), estado retida
    T-->>C: 202 em_processamento
    T->>R: ordem com identificador único estável
    alt confirmada
        R-->>T: liquidada
        T->>L: tx2: D em-trânsito, C conta de liquidação, estado concluida
    else rejeitada
        R-->>T: rejeitada
        T->>L: tx2: estorna reserva (D em-trânsito, C cliente), estado rejeitada
    else sem resposta
        T->>R: consulta de status pelo mesmo identificador
        Note over T,L: continua indefinida, saldo continua retido, nada é devolvido às cegas
    end
```

1. A reserva é um lançamento real (cliente → conta "em trânsito"), não uma flag: o saldo disponível cai e a contabilidade fecha mesmo durante a espera.
2. A ordem enviada leva um identificador único e **estável entre retentativas**. Reenviar a mesma ordem é seguro porque o trilho a trata como a mesma.
3. **Sem resposta não é falha.** Quando o resultado é desconhecido, o estado vira `indefinida`, o dinheiro continua retido e o sistema **consulta** o status da ordem. Devolver o dinheiro "por segurança" é o erro clássico: a ordem pode ter sido liquidada, e o cliente teria o dinheiro nos dois lados. Segundo o relatório do SPI, liquidada a transação é irrevogável: o que se desfaz depois é por devolução, nunca por cancelamento.
4. **Entrada**: ao receber uma liquidação de fora, o adaptador credita o cliente (D conta de liquidação, C cliente) dentro de uma transação com `ref_externa UNIQUE`, tornando a repetição da mesma notificação inofensiva.

## Aprofundamentos

**1. Idempotência: o ponto em que a maioria erra.** O cliente gera a chave por *intenção de negócio* (não por requisição HTTP) e a reenvia a cada tentativa. O servidor precisa que **a verificação da chave e o efeito estejam na mesma transação**: a restrição `UNIQUE` é a defesa real, e a resposta é guardada no mesmo `COMMIT`. Uma checagem "existe?" antes de abrir a transação tem janela de corrida entre dois pedidos simultâneos (um exemplo público de resposta a esta pergunta comete exatamente esse deslize). Guardar também o hash do corpo: mesma chave com corpo diferente é 422, não "devolve o antigo". Os três casos de retentativa que a chave resolve: a conexão caiu antes de processar (processa normalmente), a execução parou no meio (como é uma transação ACID, o rollback torna o refazer seguro) e o processamento terminou mas a resposta se perdeu (devolve o resultado guardado). Retentativas do cliente com recuo exponencial e *jitter*, para não gerar manada ao voltar de uma queda.

**2. Concorrência e conta quente.** Para contas comuns, atualização condicional com ordem de acesso resolve correção e deadlock. Para uma conta que recebe milhares de créditos por segundo (comerciante, conta de tarifa, conta de liquidação), a linha única vira o gargalo. Três saídas, por ordem de preferência: (a) **fragmentar o saldo** em N subcontas (`c-123#0..N-1`); créditos vão para um fragmento escolhido por hash da transferência, débitos olham o total (leitura soma os fragmentos); (b) **créditos sem tocar no saldo** (só insere o lançamento) e um agregador assíncrono consolida o saldo, aceitando saldo exibido levemente defasado para quem só recebe; (c) bloqueio otimista com coluna `versao` e retentativa, que só vale em contenção moderada. Débitos continuam estritos: o saldo disponível para gastar nunca depende de consolidação assíncrona.

**3. Quando o livro-razão não cabe em um banco.** Se as estimativas passarem de uma ordem de grandeza (centenas de milhares de transferências por segundo) é preciso particionar por conta. Transferência entre partições deixa de ser uma transação local. A escolha é **reserva e confirmação em duas etapas** (a mesma ideia da transferência off-us): partição da origem reserva e registra, partição do destino credita de forma idempotente, e uma saga confirma ou estorna. A alternativa é um banco SQL distribuído com transações globais, que é o caminho de quem já opera esse tipo de infraestrutura (o serviço de contabilidade da Square, por exemplo, roda sobre o Spanner, com ~20 TB). Eu só migraria quando os números pedirem, porque transação local é mais simples, rápida e fácil de provar correta.

**4. Reconciliação e invariantes: como você sabe que o dinheiro está certo.** Dois conjuntos de verificações rodando continuamente. Internas: a soma de todos os débitos é igual à soma de todos os créditos; para cada conta, `saldo em cache = soma assinada dos lançamentos`; contas de passagem ("em trânsito", "liquidação pendente") têm saldo zero em regime, e um saldo diferente de zero é o sinal de um evento perdido, atrasado ou incorreto (técnica dos livros-razão de partidas dobradas aplicada a movimentação de dinheiro). Externas: casar, por identificador da ordem, o extrato do trilho com a conta de liquidação interna; qualquer ordem presente de um lado e ausente do outro entra numa fila de quebras para tratamento. Uma divergência detectada **não** é "corrigida" por UPDATE: gera lançamento de ajuste, com autor e motivo, preservando a trilha.

## Trade-offs e gargalos

- **Saldo calculado vs. saldo em cache.** Calcular somando lançamentos é sempre correto, mas inviável para contas com milhões de lançamentos. Cache atualizado na mesma transação dá leitura de uma linha e custo de uma atualização por lançamento; a verificação periódica garante que o cache não deriva da verdade. O serviço de livro-razão da Square adota o mesmo desenho: saldo guardado por livro, atualizado a cada operação, com lançamentos só de inserção.
- **Estornar com lançamento inverso vs. descartar o lançamento pendente.** Lançamento inverso mantém o log estritamente append-only e é o que escolho; o custo é um histórico mais verboso, que o extrato do cliente esconde. Há ledgers que permitem descartar apenas lançamentos *pendentes* substituídos; é um meio-termo legítimo, mas abre uma exceção à imutabilidade, que eu evitaria em dinheiro já liquidado.
- **Bloqueio pessimista vs. atualização condicional vs. otimista.** `SELECT ... FOR UPDATE` é simples, mas segura o bloqueio durante mais código; a atualização condicional faz a verificação de saldo e a escrita num único comando atômico, com bloqueio mínimo. O otimista escala melhor em contenção moderada e piora em conta quente (muitas retentativas).
- **Síncrono vs. assíncrono no off-us.** Responder 202 e informar a conclusão por evento ou consulta é honesto com a incerteza do trilho; esperar bloqueando a chamada do cliente simplifica o aplicativo, mas liga a nossa latência à do trilho. Escolhi 202, com o app consultando ou recebendo push.
- **Antifraude no caminho crítico.** Pontuação síncrona consome parte do orçamento de poucos segundos; modelos pesados ficam assíncronos e, quando detectam, agem por bloqueio de conta e devolução. Regra simples (velocidade, valor, dispositivo novo) fica no caminho síncrono.
- **Réplica síncrona vs. assíncrona.** Síncrona dá RPO zero ao custo de alguns milissegundos por commit; para dinheiro, é o preço certo. Leituras de extrato vão para réplicas assíncronas (defasagem aceitável); leitura de saldo antes de debitar vai sempre ao primário.
- **Gargalos reais**: conta quente, a conta de liquidação (todas as saídas e entradas a tocam: fragmente-a), o conciliador sobre tabelas grandes (particione os lançamentos por tempo e reconcilie incrementalmente) e a dependência do trilho.

## Erros comuns

- Guardar só `saldo` e fazer `UPDATE saldo = saldo - x` sem lançamentos: nenhuma auditoria, nenhuma forma de provar o que aconteceu.
- Usar `float` ou `double` para dinheiro.
- Ler o saldo, decidir na aplicação e escrever depois (corrida: duas transferências simultâneas gastam o mesmo saldo).
- Idempotência por checagem antes da transação, ou chave sem comparar o corpo.
- Tratar timeout do trilho como falha e devolver o dinheiro, ou como sucesso e liberar o produto.
- Ordem de atualização inconsistente entre transferências, gerando deadlock.
- Corrigir erro com `UPDATE`/`DELETE` em lançamento, destruindo a trilha de auditoria.
- Propor transação distribuída (2PC) entre banco e trilho externo, que não participa de protocolo de commit.
- Começar por sharding e tecnologia, sem a conta de 1.750 transferências/s que mostra que um primário basta.
- Esquecer a reconciliação com o extrato do trilho: sem ela, divergências só aparecem como reclamação de cliente.

## Follow-ups do entrevistador

- **O banco primário cai no meio de uma transferência.** → A transação ou foi confirmada na réplica síncrona (e o failover a preserva) ou não existe; o cliente repete com a mesma `Idempotency-Key` e recebe o resultado correto. Para off-us, o estado `retida` persistido permite ao conciliador retomar e consultar o trilho.
- **Como garantir que o crédito de uma entrada não é aplicado duas vezes?** → `ref_externa UNIQUE` na transferência de entrada; a repetição da notificação encontra a linha existente, responde confirmação e não lança de novo.
- **E uma transferência para a própria conta ou valor zero ou negativo?** → Validação na borda e `CHECK (valor > 0)` e `origem <> destino` no banco, como última linha de defesa.
- **Como o extrato fica rápido com bilhões de lançamentos?** → Paginação por cursor sobre `(conta_id, id)` indexado, modelo de leitura alimentado pelo outbox e saldo parcial por dia para fechar o mês sem somar tudo.
- **Como lidar com um estorno depois da liquidação?** → Devolução é uma nova transferência no sentido contrário vinculada à original, com seu próprio ciclo de estados; se o destinatário já gastou o valor, o saldo dele pode ir negativo por regra de negócio ou a devolução fica pendente (decisão de produto, não de arquitetura).
- **Multimoeda?** → Cada conta tem uma moeda; transferência entre moedas é duas transferências via contas de câmbio do sistema, cada uma balanceada na sua moeda.
- **Como provar para um auditor que o saldo está certo?** → Recalcular a partir dos lançamentos (imutáveis) e mostrar que os invariantes (D = C global, saldo = soma dos lançamentos, contas de passagem zeradas) são verificados continuamente, com histórico dos resultados.

## Ligações com o Atlas

- [Razão contábil de partidas dobradas](../../assuntos/componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas.md): modelo de lançamentos, contas de sistema e invariantes do livro-razão.
- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): contrato da chave, hash do corpo e resposta guardada.
- [Modelagem de dinheiro](../../assuntos/tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md): inteiro em unidade menor, moeda junto do valor.
- [Transações e níveis de isolamento](../../assuntos/banco-de-dados/12-transacoes-e-niveis-de-isolamento.md): por que a atualização condicional e a ordem de acesso evitam anomalias.
- [Locks e contenção no banco](../../assuntos/banco-de-dados/13-locks-e-contencao-no-banco.md): deadlock, conta quente e saldo fragmentado.
- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): eventos publicados com o mesmo commit do lançamento.
- [Saga](../../assuntos/sistemas-distribuidos-e-consistencia/15-saga.md): confirmar ou estornar a reserva em transferências entre partições ou com o trilho.
- [Reserva, reconciliação e invariantes entre serviços](../../assuntos/sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos.md): reserva como lançamento e conciliação contra o sistema externo.

## Referências

**Blogs**
- Stripe, "Designing robust and predictable APIs with idempotency" — https://stripe.com/blog/idempotency — embasa: chave de idempotência gerada pelo cliente, os três casos de retentativa (queda antes, no meio, resposta perdida), recuo exponencial com jitter.
- Stripe, "Ledger: Stripe's system for tracking and validating money movement" — https://stripe.dev/blog/ledger-stripe-system-for-tracking-and-validating-money-movement — embasa: log imutável de partidas dobradas, contas de passagem com saldo zero em regime como sinal de evento perdido, verificações de completude e pontualidade.
- Square, "Books, an immutable double-entry accounting database service" — https://developer.squareup.com/blog/books-an-immutable-double-entry-accounting-database-service/ — embasa: lançamentos só de inserção, saldo em cache por livro, correção por lançamento novo, execução sobre Spanner (~20 TB).
- Modern Treasury, "How to Scale a Ledger, Part II" — https://www.moderntreasury.com/journal/how-to-scale-a-ledger-part-ii — embasa: contas, lançamentos e transações, saldos postado, pendente e disponível, e o trade-off entre descartar pendentes e usar lançamento de reversão.
- TechInterview.org, "System Design Interview: Design a Digital Wallet and Payment System" — https://www.techinterview.org/post/3233463059/system-design-digital-wallet-payment-system/ — embasa: esquema contas/transações/lançamentos, bloqueio das duas contas em ordem de ID, opções para conta quente (otimista, subcontas, saldo assíncrono); a checagem de idempotência antes da transação, que o texto exemplifica, é o deslize apontado nesta resposta.

**Sites/guias de referência**
- Banco Central do Brasil, *Relatório Anual do SPI 2025* — https://www.bcb.gov.br/content/estabilidadefinanceira/relatorios_SPI/relatorio_anual_spi_2025.pdf — embasa: liquidação bruta em tempo real, liquidada é irrevogável, funcionamento 24x7, disponibilidade mínima de 99,90%, ANS de 2,8 s (50%) e 4,6 s (99%) no SPI, média de 225 milhões de operações às sextas-feiras de 2025.
