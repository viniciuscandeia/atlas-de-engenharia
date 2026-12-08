---
categoria: orientacao-a-objetos
slug: biblioteca
titulo: "Projete um sistema de gerenciamento de biblioteca"
dificuldade: pleno
frequencia: alta
atlas: [design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/13-agregados, design-de-codigo/14-servicos-de-dominio-fabricas-e-especificacoes, design-de-codigo/15-eventos-de-dominio-no-codigo, design-de-codigo/10-padroes-de-projeto-gof/05-comportamentais-colaboracao-e-travessia, design-de-codigo/10-padroes-de-projeto-gof/08-instancia-unica-global-e-alternativas, tempo-dinheiro-e-identificadores/05-relogio-como-dependencia, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro]
---

# Projete um sistema de gerenciamento de biblioteca

## Pergunta

Projete as classes de um sistema de biblioteca: o acervo tem livros com várias cópias físicas; sócios pegam emprestado, devolvem, renovam e reservam; atrasos geram multa; bibliotecários mantêm o catálogo. É um problema de domínio, não de algoritmo: o que se avalia é a **separação de papéis**, a modelagem correta de "livro" versus "exemplar" e onde moram as regras que mudam (limite de empréstimos, prazo, multa).

## Requisitos

**Funcionais** (limites abaixo são valores de exemplo, parametrizáveis)
- Catálogo: cadastrar, editar e remover **títulos** (ISBN, título, autores, assunto) e **exemplares** (cada cópia com código de barras próprio).
- Busca por título, autor e assunto.
- Empréstimo e devolução de um exemplar por um sócio.
- Regras: máximo de 5 empréstimos ativos por sócio e prazo de 10 dias (valores de exemplo), no máximo 2 renovações, sócio bloqueado ou com multa acima de um teto não empresta.
- Reserva de **título** quando não há exemplar disponível, com fila FIFO.
- Multa por dia de atraso, com teto.
- Notificação: reserva pronta para retirada e empréstimo vencendo/vencido.

**Não funcionais**
- Concorrência correta: dois bibliotecários não podem emprestar o mesmo exemplar ao mesmo tempo, nem o mesmo sócio estourar o limite com dois balcões simultâneos.
- Regras de negócio trocáveis sem mexer no fluxo (prazo por tipo de sócio, multa progressiva).
- Testável: relógio e armazenamento injetados.

**Fora de escopo**: pagamento da multa por gateway, leitura de código de barras (hardware), multi-biblioteca com empréstimo entre unidades, livros digitais.

## Entidades e responsabilidades

| Elemento | Responsabilidade |
|---|---|
| `Book` (título) | Dado bibliográfico: ISBN, título, autores, assunto. Não tem estado de empréstimo. |
| `BookCopy` (exemplar) | Cópia física com `barcode`; dona do **próprio estado** (`AVAILABLE`, `ON_LOAN`, `ON_HOLD`, `LOST`) e das transições válidas. |
| `Member` | Identidade, contato, situação (ativo/bloqueado) e plano de sócio. |
| `Loan` | Empréstimo de um exemplar a um sócio: datas, renovações, devolução. |
| `Reservation` | Posição de um sócio na fila de um **título**; estados `WAITING`, `READY`, `FULFILLED`, `CANCELED`, `EXPIRED`. |
| `Fine` | Multa gerada por um `Loan` atrasado: valor (`Money`) e situação. |
| `LendingService` | Serviço de aplicação: orquestra empréstimo, devolução, renovação e reserva numa transação. |
| `LendingPolicy` | Estratégia: limite de empréstimos, prazo e renovações por plano. |
| `FineCalculator` | Estratégia: valor da multa dada a data devida e a data de devolução. |
| `Catalog` | Busca e manutenção de títulos e exemplares. |
| `EventPublisher` + ouvintes | Observer: notificações e auditoria reagem a eventos sem acoplar o serviço. |

Ponto que o entrevistador espera ouvir: **`Book` ≠ `BookCopy`**. Quem reserva é interessado no título; quem empresta e devolve opera no exemplar.

## Diagrama de classes

```mermaid
classDiagram
    class Book {
        +String isbn
        +String title
        +List~String~ authors
        +String subject
    }
    class BookCopy {
        +String barcode
        +String isbn
        -CopyStatus status
        -String heldFor
        +checkoutBy(memberId)
        +giveBack()
        +holdFor(memberId)
    }
    class Member {
        +String id
        +MembershipPlan plan
        +boolean active
    }
    class Loan {
        +String barcode
        +String memberId
        +LocalDate dueDate
        +int renewals
        +renew(LocalDate)
        +close(LocalDate)
    }
    class Reservation {
        +String isbn
        +String memberId
        +ReservationStatus status
        +LocalDate holdUntil
    }
    class Fine {
        +String loanId
        +Money amount
    }
    class LendingService {
        +checkout(memberId, barcode) Loan
        +giveBack(barcode) Optional~Fine~
        +renew(loanId) Loan
        +reserve(memberId, isbn) Reservation
    }
    class LendingPolicy {
        <<interface>>
        +maxLoans(Member) int
        +loanPeriod(Member) Period
        +maxRenewals(Member) int
    }
    class FineCalculator {
        <<interface>>
        +calculate(LocalDate due, LocalDate returned) Money
    }
    class EventPublisher {
        <<interface>>
        +publish(LibraryEvent)
    }
    Book "1" --> "many" BookCopy : isbn
    Member "1" --> "many" Loan
    BookCopy "1" --> "many" Loan
    Book "1" --> "many" Reservation
    Member "1" --> "many" Reservation
    Loan "1" --> "0..1" Fine
    LendingService --> LendingPolicy
    LendingService --> FineCalculator
    LendingService --> EventPublisher
    LendingService ..> BookCopy
    LendingService ..> Loan
    LendingService ..> Reservation
```

## Padrões aplicados

- **Strategy → `LendingPolicy` e `FineCalculator`**: os dois pontos que o negócio muda (limites por plano; multa linear, progressiva, com teto ou isenta) viram interfaces. O fluxo de empréstimo não tem `if (plano == ESTUDANTE)`. Com poucas variantes estáveis, um `record` de configuração basta; escalo para Strategy quando a regra tem lógica, não só números.
- **Observer → `EventPublisher`**: devolver um exemplar com fila de espera publica `ReservationReady`; um ouvinte envia o e-mail, outro grava auditoria. Acrescentar SMS é um ouvinte novo, sem editar o serviço. Em produção o mesmo evento vai para uma fila/outbox; o desenho de objetos é igual.
- **Máquina de estados leve em `BookCopy`**: as transições (`AVAILABLE → ON_LOAN`, `ON_LOAN → AVAILABLE|ON_HOLD`, `ON_HOLD → ON_LOAN`) ficam no próprio objeto, que recusa as inválidas. É o que garante a regra "um exemplar, um empréstimo por vez" mesmo se alguém errar no serviço. Um `enum` com métodos basta; classes de estado (padrão State) só se o comportamento por estado crescer.
- **Serviço de aplicação (`LendingService`) como fachada transacional**: coordena entidades sem ser dona de regra. A regra de "pode emprestar?" mora em `Member`/`LendingPolicy`/`BookCopy`; o serviço só sequencia e abre a transação.
- **Injeção de dependência e `Clock` injetado**, em vez do *Singleton* `LibraryManager` que alguns guias usam: um objeto global que concentra tudo é difícil de testar (não dá para fixar a data de devolução) e vira classe-deus. Aceito Singleton só como "uma instância criada na composição da aplicação", não como acesso estático.
- **Specification/Predicate na busca** (`Catalog.search`): consultas por título, autor e assunto compõem predicados; em produção viram índice de texto.

## Solução recomendada

**Decisão**: modelar **título e exemplar separados**; deixar cada exemplar dono das próprias transições de estado; manter o fluxo num `LendingService` fino que recebe políticas por injeção; modelar a **reserva por título com fila FIFO** e, ao devolver, **segurar o exemplar** (`ON_HOLD`) para o primeiro da fila, em vez de devolvê-lo ao balcão. Esse último ponto evita a corrida clássica "o exemplar voltou, alguém sem reserva pegou antes de a notificação chegar".

```java
enum CopyStatus { AVAILABLE, ON_LOAN, ON_HOLD, LOST }
enum ReservationStatus { WAITING, READY, FULFILLED, CANCELED, EXPIRED }

record Book(String isbn, String title, List<String> authors, String subject) {}
record Money(long cents, String currency) {                     // inteiro, nunca double
    static Money zero(String c) { return new Money(0, c); }
    Money times(long n) { return new Money(cents * n, currency); }
    Money min(Money o) { return cents <= o.cents ? this : o; }
    boolean isPositive() { return cents > 0; }
}

final class BookCopy {
    private final String barcode, isbn;
    private CopyStatus status = CopyStatus.AVAILABLE;
    private String heldFor;                                      // sócio com a retirada reservada

    BookCopy(String barcode, String isbn) { this.barcode = barcode; this.isbn = isbn; }
    String barcode() { return barcode; }
    String isbn() { return isbn; }

    // synchronized: a transição é atômica por exemplar. Com banco: UPDATE ... WHERE status = 'AVAILABLE'.
    synchronized void checkoutBy(String memberId) {
        boolean free = status == CopyStatus.AVAILABLE;
        boolean heldForMe = status == CopyStatus.ON_HOLD && memberId.equals(heldFor);
        if (!free && !heldForMe) throw new CopyNotAvailableException(barcode, status);
        status = CopyStatus.ON_LOAN;
        heldFor = null;
    }
    synchronized void giveBack() {
        if (status != CopyStatus.ON_LOAN) throw new IllegalStateException(barcode + " não está emprestado");
        status = CopyStatus.AVAILABLE;
    }
    synchronized void holdFor(String memberId) {
        if (status != CopyStatus.ON_LOAN && status != CopyStatus.AVAILABLE) throw new IllegalStateException();
        status = CopyStatus.ON_HOLD;
        heldFor = memberId;
    }
    synchronized void release() { status = CopyStatus.AVAILABLE; heldFor = null; }
}

final class Loan {
    private final String id, barcode, memberId;
    private LocalDate dueDate;
    private int renewals;
    private LocalDate returnedOn;

    Loan(String id, String barcode, String memberId, LocalDate dueDate) {
        this.id = id; this.barcode = barcode; this.memberId = memberId; this.dueDate = dueDate;
    }
    boolean isActive() { return returnedOn == null; }
    boolean isOverdue(LocalDate today) { return isActive() && today.isAfter(dueDate); }
    void renew(LocalDate today, Period period, int maxRenewals) {
        if (!isActive() || isOverdue(today) || renewals >= maxRenewals) throw new RenewalNotAllowedException(id);
        dueDate = dueDate.plus(period);                          // renova a partir do vencimento, não de hoje
        renewals++;
    }
    void close(LocalDate today) { returnedOn = today; }
    LocalDate dueDate() { return dueDate; }
    String barcode() { return barcode; }
    String memberId() { return memberId; }
    String id() { return id; }
}

interface LendingPolicy {
    int maxLoans(Member m);
    Period loanPeriod(Member m);
    int maxRenewals(Member m);
}
interface FineCalculator { Money calculate(LocalDate dueDate, LocalDate returnedOn); }

/** Multa linear por dia com teto. Dia de atraso = dias corridos após o vencimento. */
record PerDayFine(Money perDay, Money cap) implements FineCalculator {
    public Money calculate(LocalDate due, LocalDate returned) {
        long days = Math.max(0, ChronoUnit.DAYS.between(due, returned));
        return perDay.times(days).min(cap);
    }
}

sealed interface LibraryEvent permits LoanStarted, LoanReturned, ReservationReady, LoanOverdue {}
interface EventPublisher { void publish(LibraryEvent e); }

final class LendingService {
    private static final Period HOLD_WINDOW = Period.ofDays(3);   // escolha de projeto
    private final MemberRepository members;  private final CopyRepository copies;
    private final LoanRepository loans;      private final ReservationRepository reservations;
    private final FineRepository fines;      private final LendingPolicy policy;
    private final FineCalculator fineCalc;   private final EventPublisher events;
    private final Clock clock;               private final Locks memberLocks;   // um lock por sócio
    // construtor com todas as dependências omitido

    Loan checkout(String memberId, String barcode) {
        return memberLocks.withLock(memberId, () -> transaction(() -> {   // serializa o mesmo sócio
            Member m = members.get(memberId);
            if (!m.isActive() || fines.unpaidTotal(memberId).cents() > m.plan().blockThreshold().cents())
                throw new MemberBlockedException(memberId);
            if (loans.activeCount(memberId) >= policy.maxLoans(m)) throw new LoanLimitReachedException(memberId);

            BookCopy copy = copies.get(barcode);
            copy.checkoutBy(memberId);                                    // falha se outro levou o exemplar
            reservations.markFulfilled(copy.isbn(), memberId);

            LocalDate today = LocalDate.now(clock);
            Loan loan = new Loan(ids.next(), barcode, memberId, today.plus(policy.loanPeriod(m)));
            loans.save(loan);
            events.publish(new LoanStarted(loan.id(), memberId, barcode, loan.dueDate()));
            return loan;
        }));
    }

    Optional<Fine> giveBack(String barcode) {
        return transaction(() -> {
            Loan loan = loans.activeByCopy(barcode).orElseThrow(() -> new NotOnLoanException(barcode));
            LocalDate today = LocalDate.now(clock);
            loan.close(today);
            loans.save(loan);

            BookCopy copy = copies.get(barcode);
            copy.giveBack();
            reservations.nextWaiting(copy.isbn()).ifPresentOrElse(r -> {  // fila FIFO por título
                copy.holdFor(r.memberId());
                r.markReady(today.plus(HOLD_WINDOW));
                reservations.save(r);
                events.publish(new ReservationReady(r.memberId(), copy.isbn(), r.holdUntil()));
            }, copy::release);
            copies.save(copy);

            Money amount = fineCalc.calculate(loan.dueDate(), today);
            Optional<Fine> fine = amount.isPositive() ? Optional.of(new Fine(loan.id(), amount)) : Optional.empty();
            fine.ifPresent(fines::save);
            events.publish(new LoanReturned(loan.id(), barcode, fine.map(Fine::amount).orElse(null)));
            return fine;
        });
    }

    Loan renew(String loanId) {
        return transaction(() -> {
            Loan loan = loans.get(loanId);
            Member m = members.get(loan.memberId());
            String isbn = copies.get(loan.barcode()).isbn();
            if (reservations.hasWaiting(isbn)) throw new RenewalNotAllowedException(loanId); // alguém espera o título
            loan.renew(LocalDate.now(clock), policy.loanPeriod(m), policy.maxRenewals(m));
            return loans.save(loan);
        });
    }
}
```

Dois detalhes que valem dizer em voz alta: (1) o **limite de empréstimos** é uma invariante entre agregados (`Member` e seus `Loan`), por isso a decisão serializa por sócio (lock em memória; em banco, transação com `SELECT ... FOR UPDATE` no sócio ou restrição de contagem); (2) as **datas** são `LocalDate` calculadas a partir de um `Clock` injetado, então "devolvido com 3 dias de atraso" é um teste de uma linha.

## Extensões

- **Multa progressiva ou isenção por plano**: nova implementação de `FineCalculator`; o serviço não muda.
- **Tipos de item** (DVD, revista, referência que não sai da sala): `BookCopy` ganha um `LoanPolicy` por tipo ou o `LendingPolicy` recebe o exemplar; `reference-only` é `maxLoans = 0` para aquele item.
- **Cópia perdida/danificada**: transição para `LOST` com cobrança do preço do exemplar (`Money`) e baixa do empréstimo.
- **Notificação de vencimento**: job diário consulta empréstimos que vencem em N dias e publica `LoanOverdue`/`LoanDueSoon`; ouvintes enviam e-mail.
- **Expiração da retenção**: job que passa reservas `READY` vencidas para `EXPIRED` e chama a próxima da fila, repetindo o ramo de `giveBack`.
- **Várias unidades**: `BookCopy` ganha `branchId`; empréstimo entre unidades vira nova transição (`IN_TRANSIT`).
- **Escala**: busca vai para índice de texto; empréstimo continua num armazenamento transacional.

## Erros comuns

- Um único `Book` com `available` e `borrowedBy`: não suporta várias cópias nem reserva por título.
- Classe-deus `Library`/`LibraryManager` (singleton) com busca, empréstimo, multa e notificação juntos: viola responsabilidade única e atrapalha teste.
- `if (tipoSocio == ...)` espalhado pelo código em vez de política injetada.
- Multa em `double`; datas via `new Date()` direto no método (sem relógio injetado, o teste de atraso vira "dorme 3 dias").
- Ignorar concorrência: ler "disponível" e depois gravar "emprestado" sem atomicidade; dois balcões emprestam o mesmo exemplar.
- Devolver o exemplar a `AVAILABLE` antes de olhar a fila de reservas.
- Renovar sem verificar reserva ativa ou atraso.
- Notificar por chamada direta de `EmailService` dentro da transação: um e-mail lento trava o empréstimo e uma falha de SMTP desfaz o empréstimo.
- Cascata de herança `Member → Student → Staff` só para variar limites, que são dados, não comportamento.

## Follow-ups do entrevistador

- **Como evitar que dois sócios peguem o último exemplar?** → Transição atômica no exemplar (`checkoutBy`): em memória, método sincronizado por exemplar; em banco, `UPDATE copies SET status='ON_LOAN' WHERE barcode=? AND status='AVAILABLE'` e checar linhas afetadas, ou versão otimista. Quem perde recebe erro de domínio e o balcão escolhe outro exemplar.
- **Como garantir o limite de 5 empréstimos sob concorrência?** → É uma regra entre vários objetos; serializo por sócio (lock ou `FOR UPDATE` na linha do sócio) e conto os empréstimos ativos dentro da mesma transação.
- **Como adicionar uma nova regra de multa?** → Outra implementação de `FineCalculator` e uma linha na composição. Se a regra depende do plano, `MembershipPlan` aponta para a estratégia.
- **Como notificar quando a reserva fica pronta?** → Evento `ReservationReady` publicado após o commit (outbox, se houver fila); o ouvinte de e-mail falhar não pode desfazer a devolução.
- **Como você modelaria reserva de um exemplar específico?** → Não modelo: reserva é por título porque o sócio quer "qualquer cópia". Reserva por exemplar só para itens únicos (raros), como atributo do exemplar.
- **Singleton ou injeção?** → Injeção. Uma instância única na composição basta; acesso estático global esconde dependências e impede fixar o relógio nos testes.
- **Como testar multa por atraso?** → `Clock.fixed` na data de devolução e `PerDayFine` com valores conhecidos; o teste não depende do dia em que roda.

## Ligações com o Atlas

- [Entidades e objetos de valor](../../assuntos/design-de-codigo/12-entidades-e-objetos-de-valor.md): `Book`/`Money` como valores, `BookCopy`/`Loan`/`Member` como entidades com identidade.
- [Agregados](../../assuntos/design-de-codigo/13-agregados.md): onde passa a fronteira de consistência entre sócio, empréstimos e exemplar.
- [Serviços de domínio, fábricas e especificações](../../assuntos/design-de-codigo/14-servicos-de-dominio-fabricas-e-especificacoes.md): serviço de aplicação versus regra de domínio e consultas compostas.
- [Eventos de domínio no código](../../assuntos/design-de-codigo/15-eventos-de-dominio-no-codigo.md): `ReservationReady` e `LoanReturned` como eventos que desacoplam notificação.
- [Comportamentais: colaboração e travessia](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/05-comportamentais-colaboracao-e-travessia.md): Observer e seus limites.
- [Instância única, global e alternativas](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/08-instancia-unica-global-e-alternativas.md): por que não usar Singleton como `LibraryManager`.
- [Relógio como dependência](../../assuntos/tempo-dinheiro-e-identificadores/05-relogio-como-dependencia.md): `Clock` injetado para testar prazos e multas.
- [Modelagem de dinheiro](../../assuntos/tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md): multa em unidade mínima inteira com moeda.

## Referências

**Livros**
- Martin Fowler, *Patterns of Enterprise Application Architecture*, padrão "Money" — https://martinfowler.com/eaaCatalog/money.html — embasa: representar valor monetário como objeto próprio com moeda e arredondamento controlado, em vez de número solto.

**Blogs**
- Educative, "Low-level design interview questions for system design roles" — https://www.educative.io/blog/low-level-design-interview-questions-for-system-design-roles — embasa: o que se avalia na biblioteca (entidades livro, sócio, bibliotecário, empréstimo e inventário; separação de papéis; emitir/devolver como operações centrais).

**Sites/guias de referência**
- Ashish Pratap Singh, *awesome-low-level-design*, "Library Management System" — https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/library-management-system.md — embasa: requisitos básicos (catálogo, limite de livros, prazo, concorrência, extensibilidade) e a versão com `LibraryManager` singleton, que aqui é trocada por injeção (escolha de projeto).
- *Grokking the Object-Oriented Design Interview*, estudo de caso "Design a Library Management System" (cópia no GitHub) — https://github.com/HamedSalameh/grokking-the-object-oriented-design-interview/blob/master/object-oriented-design-case-studies/design-a-library-management-system.md — embasa: separação `Book` / `BookItem` com código de barras, limites de 5 livros e 10 dias, reservas, multa e notificações.
- Refactoring.Guru, "Strategy" — https://refactoring.guru/design-patterns/strategy — embasa: trocar algoritmos (multa, política de empréstimo) por composição, e o aviso de que poucas variantes estáveis dispensam o padrão.
- Refactoring.Guru, "Observer" — https://refactoring.guru/design-patterns/observer — embasa: publicador/assinantes para notificar reserva pronta sem acoplar o serviço, e a ressalva de que a ordem de notificação não é garantida.
