---
categoria: orientacao-a-objetos
slug: estacionamento
titulo: "Projete as classes de um estacionamento"
dificuldade: pleno
frequencia: alta
atlas: [design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid/02-aberto-fechado, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/09-injecao-de-dependencia, tempo-dinheiro-e-identificadores/05-relogio-como-dependencia, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/07-primitivas-de-sincronizacao]
---

# Projete as classes de um estacionamento

## Pergunta

Projete as classes de um estacionamento com vários andares: veículos de tamanhos diferentes entram, recebem uma vaga e um ticket, e na saída pagam conforme o tempo estacionado. É a pergunta de orientação a objetos mais clássica porque cabe em 35–45 minutos e mostra, em um problema pequeno, modelagem de entidades, escolha de padrões com critério, e consciência de concorrência (duas cancelas, uma vaga).

## Requisitos

Perguntas que valem fazer antes de desenhar, e o que vou assumir:

**Funcionais**
- Vários andares, cada um com vagas de três tamanhos: compacta, regular e grande.
- Três tipos de veículo: moto, carro, caminhonete/caminhão. Um veículo pode ocupar uma vaga do seu tamanho mínimo ou maior (moto em vaga regular é permitido; carro em vaga compacta não).
- Na entrada: o sistema escolhe a vaga e emite um ticket. Sem vaga compatível, recusa com motivo claro.
- Na saída: o sistema calcula o valor pelo tempo, libera a vaga e devolve um recibo.
- Várias entradas e saídas simultâneas.
- Consulta de disponibilidade por tamanho (para o painel da entrada).

**Não funcionais**
- Duas entradas simultâneas nunca recebem a mesma vaga.
- Um ticket só pode ser usado uma vez na saída, mesmo com duplo clique na cancela.
- Regras de preço mudam com frequência (horário de pico, teto diário) e não podem exigir mexer no núcleo.
- Testável sem relógio real.

**Fora de escopo** (cito como extensão): reserva antecipada, pagamento real e meios de pagamento, ticket perdido, vagas para veículos elétricos, caminhão ocupando duas vagas contíguas, persistência.

## Entidades e responsabilidades

Critério (o mesmo da etapa de entidades em guias de entrevista de design de baixo nível): vira classe o que guarda estado que muda ou impõe regra; o resto é campo.

| Classe | Responsabilidade | Estado |
|---|---|---|
| `Vehicle` (record) | Identifica o veículo: placa e tipo. | imutável |
| `VehicleType` (enum) | Conhece o **tamanho mínimo de vaga** que exige. A regra de compatibilidade fica aqui, não espalhada em `if`s. | constante |
| `SpotSize` (enum) | `COMPACT < REGULAR < LARGE`; a ordem do enum é a ordem de ajuste. | constante |
| `ParkingSpot` (record) | Descrição física da vaga: id, andar, tamanho. **Não guarda ocupação**. | imutável |
| `SpotAllocator` (interface) | Escolhe e devolve vagas. Única fonte de verdade sobre "livre". | filas de vagas livres |
| `Ticket` (record) | Prova da entrada: id, veículo, vaga, instante de entrada. | imutável |
| `Receipt` (record) | Resultado da saída: ticket, instante de saída, valor. | imutável |
| `PricingPolicy` (interface) | Calcula o valor a partir do ticket e do instante de saída. Função pura. | nenhum |
| `ParkingLot` | Fachada e orquestrador: valida, aloca, emite ticket, cobra, libera. Regra de fluxo mora aqui. | tickets ativos, placas dentro |
| `Money` | Valor monetário com `BigDecimal`. | imutável |

Decisão que merece ser dita em voz alta: **a vaga não tem um booleano `occupied`**. Ocupação é "a vaga não está na fila de livres e há um ticket ativo apontando para ela". Guardar o booleano na vaga e também a lista de livres no alocador cria duas fontes de verdade que divergem na primeira exceção. Com a fila como única fonte, `poll()` é a operação atômica que reserva a vaga.

Cobrar por **tamanho da vaga ocupada**, não do veículo: uma moto numa vaga regular consome um recurso regular, e a tabela de preço acompanha o recurso escasso.

## Diagrama de classes

```mermaid
classDiagram
    class ParkingLot {
        -SpotAllocator allocator
        -PricingPolicy pricing
        -Clock clock
        -Map~String,Ticket~ active
        -Set~String~ platesInside
        +enter(Vehicle) Ticket
        +exit(String ticketId) Receipt
        +availability() Map~SpotSize,Integer~
    }
    class SpotAllocator {
        <<interface>>
        +allocate(Vehicle) Optional~ParkingSpot~
        +release(ParkingSpot)
        +freeCount() Map~SpotSize,Integer~
    }
    class BestFitAllocator
    class PricingPolicy {
        <<interface>>
        +price(Ticket, Instant) Money
    }
    class HourlyPricing
    class DailyCap
    class Vehicle {
        <<record>>
        +String plate
        +VehicleType type
    }
    class VehicleType {
        <<enum>>
        MOTORCYCLE
        CAR
        TRUCK
        +minimumSpot() SpotSize
    }
    class SpotSize {
        <<enum>>
        COMPACT
        REGULAR
        LARGE
    }
    class ParkingSpot {
        <<record>>
        +String id
        +int floor
        +SpotSize size
    }
    class Ticket {
        <<record>>
        +String id
        +Vehicle vehicle
        +ParkingSpot spot
        +Instant entryTime
    }
    class Receipt {
        <<record>>
        +Ticket ticket
        +Instant exitTime
        +Money fee
    }
    ParkingLot --> SpotAllocator
    ParkingLot --> PricingPolicy
    ParkingLot ..> Ticket : emite
    ParkingLot ..> Receipt : devolve
    BestFitAllocator ..|> SpotAllocator
    HourlyPricing ..|> PricingPolicy
    DailyCap ..|> PricingPolicy
    DailyCap o-- PricingPolicy : decora
    Vehicle --> VehicleType
    VehicleType --> SpotSize
    ParkingSpot --> SpotSize
    Ticket --> Vehicle
    Ticket --> ParkingSpot
    Receipt --> Ticket
    BestFitAllocator o-- ParkingSpot : filas de livres
```

## Padrões aplicados

- **Facade** → `ParkingLot`: o mundo externo (cancela, totem, app) conhece só `enter`, `exit` e `availability`. Alocador e preço ficam escondidos.
- **Strategy** → `SpotAllocator` e `PricingPolicy`: são os dois pontos que mudam por motivo de negócio (qual vaga escolher; quanto cobrar). Cada variação é uma classe nova, sem editar `ParkingLot` (aberto/fechado).
- **Decorator** → `DailyCap` envolve outra `PricingPolicy` e aplica o teto. Combina sem herança: `new DailyCap(new HourlyPricing(...), cap)`.
- **Injeção de dependência** → `Clock`, `SpotAllocator` e `PricingPolicy` entram pelo construtor. Teste usa `Clock.fixed` e um alocador pequeno.
- **Enum com comportamento** (lookup em vez de fábrica) → `VehicleType.minimumSpot()` substitui uma hierarquia `Car extends Vehicle` onde as subclasses só diferem em uma constante. Herança só se houvesse comportamento diferente; aqui não há.
- **Singleton: deliberadamente não usado.** Muitas soluções de referência fazem `ParkingLot` ser Singleton. Eu injeto uma instância única na composição da aplicação: o mesmo efeito sem estado global que atrapalha teste e impede dois estacionamentos no mesmo processo.
- **Observer** (extensão) → painel de disponibilidade assina eventos de entrada e saída, em vez de consultar `availability()` em laço.

## Solução recomendada

**Decisão**: `ParkingLot` como fachada sem estado de vaga; alocação por **fila de livres por tamanho (best fit com transbordo para o tamanho seguinte)**; **ticket imutável**, saída gera `Receipt`; preço como **estratégia pura** com `Clock` injetado; unicidade de uso garantida por **remoção atômica do ticket** do mapa de ativos.

```java
public enum SpotSize { COMPACT, REGULAR, LARGE }

public enum VehicleType {
    MOTORCYCLE(SpotSize.COMPACT), CAR(SpotSize.REGULAR), TRUCK(SpotSize.LARGE);

    private final SpotSize minimumSpot;
    VehicleType(SpotSize minimumSpot) { this.minimumSpot = minimumSpot; }
    public SpotSize minimumSpot() { return minimumSpot; }
}

public record Vehicle(String plate, VehicleType type) {}
public record ParkingSpot(String id, int floor, SpotSize size) {}
public record Ticket(String id, Vehicle vehicle, ParkingSpot spot, Instant entryTime) {}
public record Receipt(Ticket ticket, Instant exitTime, Money fee) {}

public record Money(BigDecimal amount) {
    public static final Money ZERO = new Money(BigDecimal.ZERO);
    public Money times(long n) { return new Money(amount.multiply(BigDecimal.valueOf(n))); }
    public Money min(Money other) { return amount.compareTo(other.amount) <= 0 ? this : other; }
}

public class LotFullException extends RuntimeException {
    public LotFullException(VehicleType t) { super("sem vaga para " + t); }
}
public class AlreadyParkedException extends RuntimeException {
    public AlreadyParkedException(String plate) { super("veículo já está dentro: " + plate); }
}
public class UnknownTicketException extends RuntimeException {
    public UnknownTicketException(String id) { super("ticket inexistente ou já utilizado: " + id); }
}
```

Alocação. `PriorityBlockingQueue` por tamanho, ordenada por andar e id, de modo que as vagas mais próximas da entrada enchem primeiro; `poll()` é atômica, então não há `synchronized` global.

```java
public interface SpotAllocator {
    Optional<ParkingSpot> allocate(Vehicle vehicle);
    void release(ParkingSpot spot);
    Map<SpotSize, Integer> freeCount();
}

public final class BestFitAllocator implements SpotAllocator {
    private static final Comparator<ParkingSpot> NEAREST_FIRST =
        Comparator.comparingInt(ParkingSpot::floor).thenComparing(ParkingSpot::id);

    private final Map<SpotSize, PriorityBlockingQueue<ParkingSpot>> free = new EnumMap<>(SpotSize.class);

    public BestFitAllocator(Collection<ParkingSpot> spots) {
        for (SpotSize s : SpotSize.values()) free.put(s, new PriorityBlockingQueue<>(11, NEAREST_FIRST));
        spots.forEach(sp -> free.get(sp.size()).add(sp));
    }

    @Override
    public Optional<ParkingSpot> allocate(Vehicle v) {
        for (SpotSize size : SpotSize.values()) {          // do menor para o maior
            if (size.compareTo(v.type().minimumSpot()) < 0) continue;   // nunca vaga menor
            ParkingSpot spot = free.get(size).poll();      // atômico: só um chamador leva a vaga
            if (spot != null) return Optional.of(spot);
        }
        return Optional.empty();
    }

    @Override public void release(ParkingSpot spot) { free.get(spot.size()).add(spot); }

    @Override public Map<SpotSize, Integer> freeCount() {
        Map<SpotSize, Integer> out = new EnumMap<>(SpotSize.class);
        free.forEach((size, q) -> out.put(size, q.size()));
        return out;
    }
}
```

Preço. Função pura do ticket e do instante de saída; o relógio nunca é lido aqui.

```java
public interface PricingPolicy { Money price(Ticket ticket, Instant exitTime); }

public record HourlyPricing(Map<SpotSize, Money> ratePerHour, Duration grace) implements PricingPolicy {
    @Override public Money price(Ticket t, Instant exit) {
        Duration stay = Duration.between(t.entryTime(), exit);
        if (stay.compareTo(grace) <= 0) return Money.ZERO;
        long startedHours = Math.max(1, (stay.toSeconds() + 3599) / 3600);   // hora iniciada é cobrada
        return ratePerHour.get(t.spot().size()).times(startedHours);
    }
}

public record DailyCap(PricingPolicy inner, Money capPerDay) implements PricingPolicy {
    @Override public Money price(Ticket t, Instant exit) {
        long startedDays = Math.max(1, (Duration.between(t.entryTime(), exit).toSeconds() + 86_399) / 86_400);
        return inner.price(t, exit).min(capPerDay.times(startedDays));
    }
}
```

Orquestrador. O ponto delicado é a saída: o ticket é "reivindicado" com `remove(key, value)` antes de qualquer efeito, de modo que duas saídas simultâneas com o mesmo ticket liberam a vaga uma única vez.

```java
public final class ParkingLot {
    private final SpotAllocator allocator;
    private final PricingPolicy pricing;
    private final Clock clock;
    private final Map<String, Ticket> active = new ConcurrentHashMap<>();
    private final Set<String> platesInside = ConcurrentHashMap.newKeySet();

    public ParkingLot(SpotAllocator allocator, PricingPolicy pricing, Clock clock) {
        this.allocator = allocator; this.pricing = pricing; this.clock = clock;
    }

    public Ticket enter(Vehicle v) {
        if (!platesInside.add(v.plate())) throw new AlreadyParkedException(v.plate());  // atômico
        Optional<ParkingSpot> spot = allocator.allocate(v);
        if (spot.isEmpty()) {
            platesInside.remove(v.plate());
            throw new LotFullException(v.type());
        }
        Ticket t = new Ticket(UUID.randomUUID().toString(), v, spot.get(), clock.instant());
        active.put(t.id(), t);
        return t;
    }

    public Receipt exit(String ticketId) {
        Ticket t = active.get(ticketId);
        if (t == null) throw new UnknownTicketException(ticketId);
        Instant now = clock.instant();
        Money fee = pricing.price(t, now);                 // pura: se falhar, nada foi alterado
        if (!active.remove(ticketId, t)) throw new UnknownTicketException(ticketId); // perdeu a corrida
        allocator.release(t.spot());
        platesInside.remove(t.vehicle().plate());
        return new Receipt(t, now, fee);
    }

    public Map<SpotSize, Integer> availability() { return allocator.freeCount(); }
}
```

Teste que eu escreveria primeiro (relógio fixo, sem sleep): moto em estacionamento só com vaga regular recebe a regular; carro sem vaga regular nem grande lança `LotFullException`; 1.000 threads chamando `enter` com placas diferentes sobre 100 vagas entregam exatamente 100 tickets e 100 vagas distintas; duas threads chamando `exit` com o mesmo ticket produzem um `Receipt` e uma `UnknownTicketException`; estadia de 61 min a R$ 5/h cobra 2 horas; estadia de 10 min com carência de 15 min cobra zero.

## Extensões

- **Pagamento antes de sair**: separar `checkout(ticketId)` (calcula valor e marca o ticket `PAGO`, com validade de saída de 15 min) de `exit`. O ticket deixa de ser `record` puro e ganha estado explícito (`ATIVO → PAGO → ENCERRADO`).
- **Ticket perdido**: tarifa fixa pelo teto diário, localizando o ticket pela placa em `platesInside`; exige novo índice `placa → ticket`.
- **Vagas especiais (elétrico, PCD)**: `ParkingSpot` ganha `Set<SpotFeature>`; `SpotAllocator` ganha uma estratégia que filtra por característica (Strategy já cobre). Preço de recarga entra como outra `PricingPolicy` composta.
- **Caminhão em duas vagas contíguas**: muda a alocação para "bloco de N vagas adjacentes" e passa a exigir lock por andar; é o caso em que a fila atômica não basta.
- **Painel em tempo real**: Observer com eventos `VagaOcupada` e `VagaLiberada` publicados por `ParkingLot`; o painel assina em vez de consultar.
- **Persistência e várias instâncias do serviço**: tickets e vagas vão para um banco; a reivindicação atômica vira `UPDATE ... WHERE status='ATIVO'` e a fila de livres vira uma consulta com `SELECT ... FOR UPDATE SKIP LOCKED`. O desenho de classes permanece; muda a implementação de `SpotAllocator` e do mapa de tickets (um `Repository`).
- **Preços de pico**: nova `PricingPolicy` decoradora `PeakSurcharge` que multiplica; a ordem dos decoradores é parte da regra (teto depois do acréscimo).

## Erros comuns

- Subclasses `Car`, `Motorcycle`, `Truck` sem comportamento diferente: herança como ritual.
- `if (vehicle instanceof Car)` espalhado pelo alocador e pelo preço, em vez de o tipo declarar o que exige.
- Guardar ocupação na vaga e a lista de livres em outro lugar (duas fontes de verdade).
- Ignorar concorrência: `findFirstFree()` seguido de `markOccupied()` é uma condição de corrida clássica com duas cancelas.
- Chamar `LocalDateTime.now()` dentro do cálculo de preço, tornando-o intestável.
- Valor monetário em `double`.
- Ticket mutável (setter de saída): o mesmo objeto é lido pelo preço e pelo painel; imutável elimina a classe inteira de bugs.
- `synchronized` no método inteiro de `ParkingLot`: correto, mas serializa todas as cancelas por um problema que só existe na hora de pegar a vaga.
- Singleton por reflexo, sem dizer o custo para testes.
- Despejar todos os padrões do catálogo: nomear só os que removem uma decisão que de fato muda.

## Follow-ups do entrevistador

- **Como garantir que duas entradas simultâneas não recebam a mesma vaga?** → A vaga só existe numa fila de livres, e `poll()` é atômico: quem retira é o dono. Não há leitura seguida de escrita.
- **E se `exit` for chamado duas vezes com o mesmo ticket?** → `active.remove(id, ticket)` devolve `true` para um só chamador; o outro recebe `UnknownTicketException`. A vaga é liberada uma vez.
- **Como adicionar preço por final de semana sem mexer em `ParkingLot`?** → Nova `PricingPolicy` (ou decorador) e troca na composição da aplicação. `ParkingLot` não muda.
- **Como escalar para vários estacionamentos de uma rede?** → Uma instância de `ParkingLot` por unidade, configuradas por dados; `Repository` por unidade; a fila de livres vira consulta com `SKIP LOCKED` se houver mais de um servidor.
- **Por que `PriorityBlockingQueue` e não uma lista com `synchronized`?** → `poll()` atômico, ordem "mais próxima primeiro" e O(log n); a lista exigiria lock explícito e busca linear.
- **E se o caminhão precisar de duas vagas?** → A fila por vaga deixa de bastar: precisa de índice de vagas adjacentes por andar e lock por andar. Diria isso em vez de fingir que a solução atual cobre.

## Ligações com o Atlas

- [Fundamentos de orientação a objetos](../../assuntos/design-de-codigo/05-fundamentos-de-orientacao-a-objetos.md): encapsulamento, composição e herança, e por que o tipo do veículo é enum e não hierarquia.
- [Aberto-fechado](../../assuntos/design-de-codigo/06-principios-solid/02-aberto-fechado.md): como Strategy permite novas regras de preço e alocação sem editar a fachada.
- [Padrões comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): Strategy e o que o distingue de State.
- [Injeção de dependência](../../assuntos/design-de-codigo/09-injecao-de-dependencia.md): `Clock`, alocador e preço entrando pelo construtor.
- [Relógio como dependência](../../assuntos/tempo-dinheiro-e-identificadores/05-relogio-como-dependencia.md): `Clock.fixed` para testar o cálculo de tempo estacionado.
- [Modelagem de dinheiro](../../assuntos/tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md): por que `Money` com `BigDecimal` e não `double`.
- [Condições de corrida](../../assuntos/concorrencia-e-estado/02-condicoes-de-corrida.md): o par "ver livre, depois ocupar" e como a fila atômica o elimina.
- [Primitivas de sincronização](../../assuntos/concorrencia-e-estado/07-primitivas-de-sincronizacao.md): quando `synchronized`, lock explícito ou estrutura concorrente.

## Referências

**Livros**
- ByteByteGo, *Object-Oriented Design Interview*, cap. "Design a Parking Lot" — https://bytebytego.com/courses/object-oriented-design-interview/design-a-parking-lot — embasa: veículo por tamanho (e não por tipo), spots por tamanho com best fit, `ParkingLot` como fachada, `FareStrategy` composta, e o ponto de atenção do ticket com `exitTime` mutável (por isso `Receipt` imutável aqui). A fonte não trata concorrência; a solução de concorrência acima é escolha de projeto.

**Blogs**
- DevCorner, "Parking Lot System Low Level Design (LLD) in Java" — https://dev.to/devcorner/parking-lot-system-low-level-design-lld-in-java-9dl — embasa: `ConcurrentHashMap` de tickets ativos, alocação sem lock global, Strategy para preço e alocação, Observer para painel, extensões (EV, reservas, multi-portão).

**Sites/guias de referência**
- Ashish Pratap Singh, *awesome-low-level-design*, "Design Parking Lot" — https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/parking-lot.md — embasa: requisitos típicos (vários andares, três tipos de veículo, várias entradas e saídas, concorrência) e a variante com Singleton que aqui foi trocada por injeção.
- Hello Interview, "Low-Level Design: delivery framework" — https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery — embasa: critério de entidade (guarda estado ou impõe regra), uso de padrões só onde agregam valor, ordem requisitos → entidades → classes → código → extensões.
- Refactoring.Guru, "Strategy" — https://refactoring.guru/design-patterns/strategy — embasa: definição de Strategy, aberto/fechado e a ressalva de que com poucas variações a hierarquia pode ser excessiva.
