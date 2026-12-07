---
categoria: orientacao-a-objetos
slug: caixa-eletronico
titulo: "Projete um caixa eletrônico (ATM)"
dificuldade: pleno
frequencia: alta
atlas: [concorrencia-e-estado/14-maquinas-de-estado-explicitas, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, apis-e-contratos/12-idempotency-keys, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, ciclo-de-vida-dos-dados/09-auditoria-de-dados, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos]
---

# Projete um caixa eletrônico (ATM)

## Pergunta

Projete as classes do software de um caixa eletrônico: o cliente insere o cartão, digita o PIN, consulta saldo, saca e deposita; o ATM conversa com o banco e libera cédulas. É a pergunta que testa **máquina de estados** (o que cada tecla significa depende de em que passo o cliente está), **separação entre interface física e regra bancária** e, no nível sênior, o que acontece quando a rede ou a gaveta de cédulas falha no meio do saque.

## Requisitos

**Funcionais**
- Fluxo: inserir cartão → digitar PIN → menu → operação → devolver cartão.
- Operações: consulta de saldo, saque (com combinação de cédulas), depósito. Transferência como extensão.
- Autenticação por cartão e PIN, com **3 tentativas**; na terceira o banco bloqueia o cartão.
- Saque limitado por saldo/limite da conta, por teto da operação e pelas cédulas que o ATM tem.
- Recibo e encerramento de sessão por inatividade (ex.: 90 s).

**Não funcionais**
- **Consistência de dinheiro**: nunca debitar sem entregar nem entregar sem debitar; no caso inevitável de divergência, o rastro permite reconciliar.
- Segurança: o PIN não circula em claro nem fica em memória do ATM mais que o necessário; a decisão de aceitar o PIN e bloquear o cartão é do banco.
- Falha de rede, falta de cédula e atolamento são tratados explicitamente.
- Auditável: toda operação deixa registro com identificador único.
- Testável sem hardware: tudo físico (leitor, teclado, tela, gaveta) por trás de interfaces.

**Fora de escopo**: criptografia de PIN ponta a ponta (cito o que ela exige), protocolo de rede com o banco (ISO 8583 etc.), reposição de cédulas e telemetria da frota.

## Entidades e responsabilidades

| Elemento | Responsabilidade |
|---|---|
| `Atm` (contexto) | Mantém o estado atual e a sessão; delega cada evento (`insertCard`, `enterPin`, `execute`, `eject`, `timeout`) ao estado. |
| `AtmState` e implementações | O que cada evento faz **naquele passo** e para qual estado vai a seguir: `Idle`, `AwaitingPin`, `Authenticated`, `OutOfService`. |
| `Transaction` (comando) | Uma operação do cliente: `BalanceInquiry`, `Withdrawal`, `Deposit`. Sabe executar-se contra o banco e o hardware. |
| `BankGateway` (porta) | O banco: verificar PIN, consultar saldo, debitar, creditar, estornar. **Fonte da verdade** do saldo e do bloqueio do cartão. |
| `CashDispenser` | Estoque de cédulas por denominação e reserva/liberação; planeja a combinação com um `DispensePlanner`. |
| `DispenserHardware`, `CardReader`, `Keypad`, `Screen`, `ReceiptPrinter` (portas) | Hardware atrás de interfaces; nos testes viram dublês. |
| `Money` (valor) | Quantia em unidade mínima inteira com moeda. |
| `OperationJournal` | Diário de cada passo do saque (operação, estado, resultado), base de auditoria e reconciliação. |

## Diagrama de classes

```mermaid
classDiagram
    class Atm {
        -AtmState state
        -Session session
        +insertCard(Card)
        +enterPin(char[])
        +execute(Transaction)
        +eject()
        +timeout()
    }
    class AtmState {
        <<interface>>
        +insertCard(Atm, Card) AtmState
        +enterPin(Atm, char[]) AtmState
        +execute(Atm, Transaction) AtmState
        +eject(Atm) AtmState
    }
    class IdleState
    class AwaitingPinState
    class AuthenticatedState
    class OutOfServiceState
    class Transaction {
        <<interface>>
        +execute(AtmContext) Receipt
    }
    class BalanceInquiry
    class Withdrawal {
        -Money amount
    }
    class Deposit {
        -Money amount
    }
    class BankGateway {
        <<interface>>
        +verifyPin(cardToken, pinBlock) AuthResult
        +balance(session) Money
        +debit(session, operationId, Money) DebitResult
        +credit(session, operationId, Money) CreditResult
        +reverse(session, operationId)
    }
    class CashDispenser {
        -Map~Denomination,Integer~ stock
        +plan(Money) Optional~CashPlan~
        +reserve(CashPlan) CashReservation
        +commit(CashReservation)
        +release(CashReservation)
    }
    class DispensePlanner {
        <<interface>>
        +plan(Money, Map stock) Optional~CashPlan~
    }
    class DispenserHardware {
        <<interface>>
        +dispense(CashPlan)
    }
    class OperationJournal {
        <<interface>>
        +record(operationId, step, outcome)
    }
    Atm --> AtmState
    AtmState <|.. IdleState
    AtmState <|.. AwaitingPinState
    AtmState <|.. AuthenticatedState
    AtmState <|.. OutOfServiceState
    Transaction <|.. BalanceInquiry
    Transaction <|.. Withdrawal
    Transaction <|.. Deposit
    Withdrawal ..> BankGateway
    Withdrawal ..> CashDispenser
    Withdrawal ..> OperationJournal
    CashDispenser --> DispensePlanner
    CashDispenser --> DispenserHardware
    AwaitingPinState ..> BankGateway
```

## Padrões aplicados

- **State → `AtmState`**: o ATM é uma máquina de estados finita; teclar "2" significa coisas diferentes no menu e na tela de PIN. Cada estado é uma classe que implementa só os eventos válidos e **rejeita os outros** (o método padrão lança `InvalidOperation`), eliminando o `switch (estado)` repetido em cada método do `Atm`. Com poucos estados e transições estáveis, um `enum` bastaria; escolho classes porque `AwaitingPin` e `Authenticated` têm lógica própria e `OutOfService` costuma crescer (manutenção, modo supervisor).
- **Command → `Transaction`**: saque, depósito e consulta compartilham o ciclo "validar → executar → registrar → emitir recibo". Cada um é um objeto criado pela tela e executado por `Authenticated`; novas operações (transferência, pagamento de conta) não tocam na máquina de estados.
- **Strategy → `DispensePlanner`**: a política de combinação de cédulas é trocável (menor número de cédulas, preservar notas pequenas, forçar mix).
- **Portas e adaptadores**: banco e hardware atrás de interfaces. É o que torna testável "e se a gaveta atolar depois do débito?".
- **Chain of Responsibility para cédulas?** É a resposta que muitos guias dão (começa pela maior nota e passa o resto para a menor). Funciona com estoque ilimitado; **falha com estoque finito** (ex.: 1 nota de 50 e 3 de 20 para sacar 60: o gancho guloso pega a de 50, sobram 10 e não há notas de 10, embora 3×20 resolvesse). Por isso o planejador abaixo faz busca exata sobre as poucas denominações. A análise do problema na TechInterview.org também aponta que o guloso falha em conjuntos de denominações não canônicos (ex.: notas de 6 e 4 para sacar 8); o caso do estoque finito é um raciocínio de projeto meu, mostrado com o exemplo acima.

## Solução recomendada

**Decisão**: o ATM é um **contexto com State**; operações são **Commands**; o **banco é a fonte da verdade** para PIN, saldo e bloqueio do cartão; e o saque segue a ordem **planejar → reservar cédulas → debitar (idempotente) → dispensar → compensar se falhar**. Debitar antes de entregar porque cédula entregue não volta, e um estorno de crédito é barato e idempotente; essa ordem é escolha de projeto que minimiza o pior caso (cliente sem dinheiro e debitado), com o diário para reconciliar a janela residual.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> AwaitingPin: insertCard (cartão legível)
    AwaitingPin --> AwaitingPin: PIN errado (tentativas restantes)
    AwaitingPin --> Authenticated: PIN correto
    AwaitingPin --> Idle: cartão bloqueado pelo banco / cancelar / timeout
    Authenticated --> Authenticated: operação concluída (volta ao menu)
    Authenticated --> Idle: sair / timeout (devolve cartão)
    Idle --> OutOfService: falha de hardware
    Authenticated --> OutOfService: falha de hardware
    OutOfService --> Idle: reparo
```

```java
record Money(long cents, String currency) {                    // inteiro; nunca double
    Money { if (cents < 0) throw new IllegalArgumentException("valor negativo"); }
}
record Denomination(int units) {}                               // valor da cédula em unidades inteiras (ex.: 20, 50)
record CashPlan(Map<Denomination, Integer> notes) {
    long total() { return notes.entrySet().stream().mapToLong(e -> (long) e.getKey().units() * e.getValue()).sum(); }
}

interface AtmState {
    default AtmState insertCard(Atm a, Card c)           { throw new InvalidOperationException(this, "insertCard"); }
    default AtmState enterPin(Atm a, char[] pin)         { throw new InvalidOperationException(this, "enterPin"); }
    default AtmState execute(Atm a, Transaction t)       { throw new InvalidOperationException(this, "execute"); }
    default AtmState eject(Atm a)                        { a.ejectCard(); return new IdleState(); }
    default AtmState timeout(Atm a)                      { return eject(a); }
}

final class Atm {                                               // contexto; um cliente por vez por máquina
    private AtmState state = new IdleState();
    private Card card; private Session session;
    // Um ATM atende uma sessão por vez; a concorrência real está no banco (muitos ATMs, mesma conta).
    synchronized void insertCard(Card c)       { state = state.insertCard(this, c); }
    synchronized void enterPin(char[] pin)     { state = state.enterPin(this, pin); }
    synchronized void execute(Transaction t)   { state = state.execute(this, t); }
    synchronized void eject()                  { state = state.eject(this); }
    synchronized void timeout()                { state = state.timeout(this); }   // acionado por um relógio de inatividade
    // acesso a banco, dispenser, tela e diário via getters; ejectCard() devolve o cartão e zera a sessão
}

final class IdleState implements AtmState {
    public AtmState insertCard(Atm a, Card c) {
        if (!a.reader().isReadable(c)) { a.screen().show("Cartão inválido"); a.ejectCard(); return this; }
        a.holdCard(c);
        return new AwaitingPinState();
    }
    public AtmState eject(Atm a) { return this; }
}

final class AwaitingPinState implements AtmState {
    public AtmState enterPin(Atm a, char[] pin) {
        AuthResult r = a.bank().verifyPin(a.card().token(), a.keypad().encryptPin(pin));  // o banco conta tentativas e bloqueia
        Arrays.fill(pin, '\0');
        return switch (r.status()) {
            case OK -> { a.openSession(r.session()); yield new AuthenticatedState(); }
            case WRONG_PIN -> { a.screen().show("PIN incorreto. Restam " + r.attemptsLeft()); yield this; }
            case CARD_LOCKED -> { a.screen().show("Cartão bloqueado"); a.retainCard(); yield new IdleState(); }
        };
    }
}

final class AuthenticatedState implements AtmState {
    public AtmState execute(Atm a, Transaction t) {
        try {
            Receipt r = t.execute(a.context());                  // contexto: banco, dispenser, hardware, diário, sessão
            a.printer().print(r);
            return this;                                         // volta ao menu
        } catch (HardwareFaultException e) {
            return new OutOfServiceState();
        } catch (DomainException e) {                            // saldo insuficiente, sem cédulas, valor inválido
            a.screen().show(e.userMessage());
            return this;
        }
    }
}

interface Transaction { Receipt execute(AtmContext ctx); }

final class Withdrawal implements Transaction {
    private final Money amount;
    private final String operationId = UUID.randomUUID().toString();   // chave de idempotência da operação
    Withdrawal(Money amount) { this.amount = amount; }

    public Receipt execute(AtmContext ctx) {
        OperationJournal log = ctx.journal();
        CashDispenser cash = ctx.dispenser();

        CashPlan plan = cash.plan(amount).orElseThrow(() -> new CannotDispenseException(amount));   // 1. planejar
        CashReservation held = cash.reserve(plan);                                                  // 2. reservar cédulas
        log.record(operationId, "RESERVED", plan);
        try {
            DebitResult d = debitWithRetry(ctx);                                                    // 3. debitar (idempotente)
            if (!d.approved()) throw new InsufficientFundsException(d.reason());
            log.record(operationId, "DEBITED", d);
            try {
                ctx.hardware().dispense(plan);                                                      // 4. entregar (irreversível)
            } catch (HardwareFaultException e) {                                                    // 5. compensar
                ctx.bank().reverse(ctx.session(), operationId);
                log.record(operationId, "REVERSED_AFTER_JAM", e);
                cash.quarantine(held);                                                              // cédulas em dúvida saem do estoque até conferência
                throw e;
            }
            cash.commit(held);
            log.record(operationId, "DISPENSED", plan);
            return Receipt.withdrawal(operationId, amount, ctx.clock().instant());
        } catch (RuntimeException e) {
            if (!held.isFinalized()) cash.release(held);                                            // devolve a reserva ao estoque
            throw e;
        }
    }

    private DebitResult debitWithRetry(AtmContext ctx) {
        for (int attempt = 1; ; attempt++) {
            try {
                return ctx.bank().debit(ctx.session(), operationId, amount);                       // mesma operationId em toda tentativa
            } catch (TimeoutException e) {
                if (attempt == 3) {                                                                 // resposta desconhecida: não entregar
                    ctx.bank().reverse(ctx.session(), operationId);                                 // idempotente: se nunca debitou, nada acontece
                    ctx.journal().record(operationId, "DEBIT_UNKNOWN", e);
                    throw new BankUnavailableException();
                }
            }
        }
    }
}

/** Planejador exato: poucas denominações, então busca recursiva da maior para a menor respeitando o estoque. */
final class ExactPlanner implements DispensePlanner {
    public Optional<CashPlan> plan(Money amount, Map<Denomination, Integer> stock) {
        List<Denomination> denoms = stock.keySet().stream()
            .sorted(Comparator.comparingInt(Denomination::units).reversed()).toList();
        return solve(amount.cents() / 100, denoms, 0, stock, new LinkedHashMap<>()).map(CashPlan::new);
    }
    private Optional<Map<Denomination, Integer>> solve(long left, List<Denomination> d, int i,
            Map<Denomination, Integer> stock, Map<Denomination, Integer> chosen) {
        if (left == 0) return Optional.of(Map.copyOf(chosen));
        if (i == d.size()) return Optional.empty();
        Denomination cur = d.get(i);
        long maxUse = Math.min(left / cur.units(), stock.get(cur));
        for (long use = maxUse; use >= 0; use--) {                    // prefere usar mais notas grandes
            if (use > 0) chosen.put(cur, (int) use);
            Optional<Map<Denomination, Integer>> r = solve(left - use * cur.units(), d, i + 1, stock, chosen);
            if (r.isPresent()) return r;
            chosen.remove(cur);
        }
        return Optional.empty();
    }
}
```

Por que cada escolha:

- **PIN no banco**: o ATM só encaminha o PIN cifrado pelo teclado seguro. A contagem de tentativas **definitiva** vive no banco (o contador local serve só para a mensagem na tela); se vivesse apenas no ATM, o atacante trocaria de máquina.
- **`operationId` em todo débito**: se a resposta do banco se perde, repetir a chamada não debita duas vezes (idempotência). Se o débito for incerto depois de três tentativas, o ATM **não entrega** e pede estorno idempotente, mais seguro que o contrário.
- **Reserva de cédulas antes do débito**: dois saques não "prometem" as mesmas notas; o estoque só é abatido de forma definitiva depois da entrega (`commit`).
- **Diário por passo**: se a máquina cair entre `DEBITED` e `DISPENSED`, a reconciliação do dia sabe exatamente em qual passo parou e decide estorno ou conferência do cofre.

## Extensões

- **Transferência e pagamento**: novos `Transaction`; a máquina de estados não muda.
- **Várias moedas**: `Money` já carrega moeda; o dispenser fica com estoque por moeda e o banco faz a conversão.
- **Limite diário de saque**: regra do banco (devolve `DebitResult` negado com motivo); o ATM só exibe.
- **Planejamento com preferências** (poupar notas pequenas, evitar esvaziar uma denominação): outra implementação de `DispensePlanner`.
- **Depósito**: `Deposit` credita **provisoriamente** só depois da contagem do envelope/cédulas e com `operationId`; conferência posterior pode estornar.
- **Modo supervisor/manutenção**: novo estado, com autenticação própria, para reposição de cédulas e coleta de depósitos.
- **Frota**: telemetria por evento, desativar remotamente (`OutOfService`) quando o banco sinaliza fraude.

## Erros comuns

- Colocar tudo num `Atm` com `if (estado == X)` em cada método: a lógica de transição se espalha e uma tecla inválida em certo estado vira bug.
- Fazer o ATM conhecer contas e saldos (`Account` com `debit` dentro do ATM): o saldo é do banco; o ATM é cliente.
- Verificar o PIN e contar tentativas só localmente.
- Ordem `dispensar → debitar` ou três chamadas soltas sem tratar a falha entre elas: cliente debitado sem dinheiro, ou dinheiro sem débito.
- Debitar sem chave de idempotência e repetir em caso de timeout.
- Combinação de cédulas gulosa sem considerar estoque finito (ou não verificar que o valor é múltiplo da menor nota).
- Dinheiro em `double`.
- Ignorar o timeout de sessão: cartão e sessão abertos com o cliente já longe.
- Tratar concorrência dentro de um único ATM como o problema central, em vez de no banco (muitas máquinas, mesma conta) e no estoque de cédulas.
- Aceitar PIN em `String` imutável que fica no *heap*; usar `char[]` zerado após o uso (ou entrada cifrada direto do teclado seguro).

## Follow-ups do entrevistador

- **E se a rede cair depois do débito e antes de entregar?** → O banco pode ter debitado ou não, por isso a repetição com o mesmo `operationId` e, esgotadas as tentativas, estorno idempotente sem entregar. O diário registra o passo para reconciliação.
- **E se a gaveta atolar depois do débito?** → Estorno imediato (`reverse`), cédulas daquele saque em quarentena e `OutOfService` até a conferência; o cliente recebe comprovante da operação estornada.
- **Como evitar dois saques simultâneos na mesma conta em ATMs diferentes?** → Na regra de saldo do banco: débito atômico (condicional ao saldo/versão). O ATM nunca decide por saldo lido antes.
- **Como adicionar transferência?** → Novo `Transaction` com `BankGateway.transfer(...)` idempotente. Estados e hardware não mudam.
- **Como sacar R$ 60 com notas de 50 e 20?** → Planejador exato: 1×50 + 1×10 só se houver nota de 10; senão 3×20. Esse é o caso que quebra o guloso.
- **Como garantir que o PIN não vaze?** → Teclado seguro que cifra o PIN com chave do banco (bloco de PIN), sem texto claro no software do ATM; verificação no banco ou em módulo de segurança de hardware; comparação com valor derivado e salgado, nunca hash simples sem sal.
- **Por que State e não um `switch`?** → Porque o `switch` repete-se em cinco eventos e cada estado novo mexe em todos; com State, o estado novo é uma classe. Com três estados e sem planos de crescer, o `switch` seria aceitável.
- **O que testar primeiro?** → Tabela de transições (evento × estado, incluindo os inválidos) e o saque com falha injetada em cada passo (débito negado, timeout, atolamento).

## Ligações com o Atlas

- [Máquinas de estado explícitas](../../assuntos/concorrencia-e-estado/14-maquinas-de-estado-explicitas.md): modelar fluxo como estados e transições válidas, rejeitando o resto.
- [Comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): State, Command e Strategy lado a lado.
- [Modelagem de dinheiro](../../assuntos/tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md): `Money` em unidade mínima inteira.
- [Idempotência (conceito)](../../assuntos/resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md): por que repetir o débito com a mesma operação é seguro.
- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): como o `operationId` vira contrato com o banco.
- [Reserva, reconciliação e invariantes entre serviços](../../assuntos/sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos.md): reservar cédulas, compensar e reconciliar depois.
- [Auditoria de dados](../../assuntos/ciclo-de-vida-dos-dados/09-auditoria-de-dados.md): o diário por passo como trilha de auditoria.
- [Timeouts e propagação de prazos](../../assuntos/resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md): resposta desconhecida do banco e limite de tentativas.

## Referências

**Livros**
- Martin Fowler, *Patterns of Enterprise Application Architecture*, padrão "Money" — https://martinfowler.com/eaaCatalog/money.html — embasa: quantia monetária como objeto de valor com moeda, em vez de número solto.

**Blogs**
- TechInterview.org, "Low-Level Design: ATM Machine (State Pattern Interview)" — https://www.techinterview.org/post/3233463694/lld-atm-machine/ — embasa: transições do ATM (3 tentativas, bloqueio de cartão, timeout), limite do cálculo guloso em denominações não canônicas, falta de atomicidade entre verificar, debitar e dispensar (compensação por crédito), PIN verificado no banco ou em módulo de segurança e concorrência sobre dispenser e contas.
- Educative, "Low-level design interview questions for system design roles" — https://www.educative.io/blog/low-level-design-interview-questions-for-system-design-roles — embasa: o ATM como pergunta de State, estados como ocioso, cartão inserido, processando e dispensando, e separar a lógica de transação da gestão de estados.

**Sites/guias de referência**
- Ashish Pratap Singh, *awesome-low-level-design*, problema "ATM" — https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/atm.md — embasa: requisitos (saldo, saque, depósito, cartão e PIN, dispenser, concorrência), `Transaction` abstrata e separação entre ATM e serviço bancário.
- Refactoring.Guru, "State" — https://refactoring.guru/design-patterns/state — embasa: contexto delegando a estados concretos que disparam transições, ganho sobre condicionais gigantes e a ressalva de exagero com poucos estados.
- Refactoring.Guru, "Chain of Responsibility" — https://refactoring.guru/design-patterns/chain-of-responsibility — embasa: a cadeia de manipuladores usada por alguns guias na distribuição de cédulas e sua limitação (pedido pode ficar sem tratamento).
- Refactoring.Guru, "Command" — https://refactoring.guru/design-patterns/command — embasa: operação como objeto, execução desacoplada do chamador e registro.
