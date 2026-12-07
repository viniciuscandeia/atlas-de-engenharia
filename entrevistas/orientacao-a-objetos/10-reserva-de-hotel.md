---
categoria: orientacao-a-objetos
slug: reserva-de-hotel
titulo: "Projete um sistema de reservas de hotel"
dificuldade: pleno
frequencia: alta
atlas: [design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/13-agregados, concorrencia-e-estado/14-maquinas-de-estado-explicitas, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, tempo-dinheiro-e-identificadores/01-modelo-de-tempo-e-tipos-temporais, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, banco-de-dados/13-locks-e-contencao-no-banco]
---

# Projete um sistema de reservas de hotel

## Pergunta

Projete as classes de um sistema de reservas de hotel: o hóspede procura quartos livres em um período, reserva, pode cancelar, faz check-in e check-out, e paga um valor que depende do tipo de quarto e das datas. A entrevista é de design orientado a objetos (low-level design): o que se avalia é a escolha de entidades, a distribuição de responsabilidades, o tratamento de **datas que se sobrepõem** (dois hóspedes nunca ficam no mesmo quarto na mesma noite) e a facilidade de mudar regras de preço e de cancelamento sem reescrever o núcleo.

## Requisitos

**Funcionais**
- Cadastrar hotel, tipos de quarto (solteiro, casal, suíte) e quartos físicos.
- Buscar disponibilidade por período (`checkIn`, `checkOut`), número de hóspedes e tipo de quarto.
- Reservar um quarto para um período; cancelar; fazer check-in e check-out.
- Calcular o preço total da estadia (diária base, fim de semana, alta temporada).
- Aplicar política de cancelamento (reembolso integral, parcial ou nulo conforme a antecedência).

**Não funcionais e premissas**
- Duas reservas ativas do mesmo quarto nunca se sobrepõem. Check-out e check-in no mesmo dia são permitidos.
- Reservas simultâneas do mesmo quarto são serializadas: só uma vence, a outra recebe erro claro.
- Dinheiro em inteiros na menor unidade (centavos), nunca `number` com ponto flutuante.
- Fora de escopo: pagamento real (um `PaymentGateway` abstrato basta), programa de fidelidade, overbooking deliberado, UI.

Escolha de projeto que declaro logo: **a reserva já aloca um quarto físico específico**. É a modelagem mais simples que garante a invariante de não sobreposição por quarto. A alternativa (reservar por tipo e atribuir o quarto só no check-in) aumenta a taxa de ocupação e entra em Extensões.

## Entidades e responsabilidades

| Entidade | Responsabilidade |
|---|---|
| `DateRange` (valor) | Intervalo semiaberto `[checkIn, checkOut)`; sabe se sobrepõe outro e quantas noites tem. Imutável. |
| `Money` (valor) | Valor em centavos e moeda; soma, multiplica e aloca sem perder centavo. |
| `RoomType` | Nome, capacidade, preço base por noite. |
| `Room` | Número, tipo, andar. Identidade física do quarto. |
| `Reservation` | Hóspede, quarto, `DateRange`, preço fechado, status. Dona da máquina de estados (`PENDING → CONFIRMED → CHECKED_IN → CHECKED_OUT`, ou `CANCELLED`). |
| `PricingStrategy` | Calcula o preço de uma noite a partir do tipo e da data. |
| `CancellationPolicy` | Dado o momento do cancelamento e o `DateRange`, devolve o valor reembolsável. |
| `ReservationRepository` | Persistência; a operação `saveIfFree` é atômica e é onde a invariante de sobreposição é imposta. |
| `HotelService` | Orquestrador: busca disponibilidade, cria, cancela e movimenta reservas. Não guarda regra de preço nem de status. |

Regra de ouro aplicada: a regra sobre os dados de uma entidade fica nela (`Reservation.cancel`, `DateRange.overlaps`); o fluxo entre entidades (buscar quarto livre, gravar com atomicidade) fica no serviço.

## Diagrama de classes

```mermaid
classDiagram
    class HotelService {
        +search(range, guests, typeId) Room[]
        +book(guestId, typeId, range, guests) Reservation
        +cancel(reservationId, now) Money
        +checkIn(reservationId)
        +checkOut(reservationId)
    }
    class Reservation {
        -id
        -guestId
        -room Room
        -stay DateRange
        -total Money
        -status ReservationStatus
        +cancel(now, policy) Money
        +checkIn()
        +checkOut()
    }
    class Room {
        +number
        +type RoomType
    }
    class RoomType {
        +name
        +capacity
        +baseRate Money
    }
    class DateRange {
        +start
        +end
        +overlaps(other) bool
        +nights() int
    }
    class Money {
        +cents
        +currency
        +plus(m) Money
        +times(n) Money
    }
    class PricingStrategy {
        <<interface>>
        +priceForNight(type, date) Money
    }
    class CancellationPolicy {
        <<interface>>
        +refund(total, stay, now) Money
    }
    class ReservationRepository {
        <<interface>>
        +saveIfFree(reservation) bool
        +findOverlapping(roomId, range) Reservation[]
    }
    HotelService --> ReservationRepository
    HotelService --> PricingStrategy
    HotelService --> CancellationPolicy
    HotelService ..> Reservation : cria
    Reservation --> Room
    Reservation --> DateRange
    Reservation --> Money
    Room --> RoomType
    PricingStrategy <|.. BaseRate
    PricingStrategy <|.. WeekendSurcharge
    PricingStrategy <|.. SeasonalRate
    CancellationPolicy <|.. FlexiblePolicy
    CancellationPolicy <|.. NonRefundablePolicy
```

## Padrões aplicados

- **Strategy** → `PricingStrategy` e `CancellationPolicy`. O preço e o reembolso são famílias de algoritmos que mudam por hotel, por época e por tarifa. Trocar a política não toca `HotelService` nem `Reservation`. Em TypeScript, uma função também serviria; mantive interface porque cada estratégia tem nome de negócio e configuração própria.
- **Decorator** (ou composição de estratégias) → `WeekendSurcharge` e `SeasonalRate` embrulham outra `PricingStrategy` e ajustam o valor dela. Assim "tarifa base + 20% no fim de semana + 30% em dezembro" é montado, não herdado.
- **State** (como máquina de estados explícita) → `Reservation` valida cada transição (`cancel` só em `PENDING` ou `CONFIRMED`; `checkOut` só após `CHECKED_IN`). Para 5 estados e poucas transições, uma tabela de transições permitidas dentro de `Reservation` é mais simples que uma classe por estado; só migraria para o padrão State completo se cada estado ganhasse comportamento próprio.
- **Value Object** → `DateRange` e `Money` são imutáveis e comparados por valor. Concentram a aritmética de datas e de dinheiro num lugar testável.
- **Repository** → esconde o armazenamento e, principalmente, dá um ponto único onde a checagem de sobreposição e a gravação acontecem como uma só operação atômica.
- Não usei Singleton nem Factory para o serviço: injeção de dependência pelo construtor resolve e deixa o teste simples.

## Solução recomendada

**Decisão**: intervalos **semiabertos** `[checkIn, checkOut)` em um `DateRange` imutável; reserva aloca um quarto físico; unicidade garantida por `saveIfFree` atômico (no banco, uma restrição de exclusão por quarto e período; em memória, um lock por quarto); preço calculado por composição de `PricingStrategy` e **congelado** na reserva no momento da criação; status controlado por transições validadas dentro de `Reservation`.

Por que semiaberto: a noite do dia `checkOut` não é ocupada, então `[10, 12)` e `[12, 14)` não se sobrepõem, e o teste de sobreposição é a fórmula única `a.start < b.end && b.start < a.end`, sem casos especiais para "mesmo dia". É a mesma convenção do tipo `daterange` do PostgreSQL.

```typescript
// ---------- valores ----------
class Money {
  private constructor(readonly cents: number, readonly currency: string) {}
  static of(cents: number, currency = "BRL"): Money {
    if (!Number.isInteger(cents)) throw new Error("centavos devem ser inteiros");
    return new Money(cents, currency);
  }
  plus(o: Money): Money { this.assertSame(o); return Money.of(this.cents + o.cents, this.currency); }
  times(n: number): Money { return Money.of(Math.round(this.cents * n), this.currency); }
  private assertSame(o: Money) { if (o.currency !== this.currency) throw new Error("moedas diferentes"); }
}

class DateRange {
  constructor(readonly start: Date, readonly end: Date) { // [start, end)
    if (end <= start) throw new Error("checkOut deve ser depois de checkIn");
  }
  overlaps(o: DateRange): boolean { return this.start < o.end && o.start < this.end; }
  nights(): Date[] {
    const out: Date[] = [];
    for (let d = new Date(this.start); d < this.end; d = new Date(d.getTime() + 86_400_000)) out.push(d);
    return out;
  }
}

// ---------- estratégias ----------
interface PricingStrategy { priceForNight(type: RoomType, night: Date): Money; }

class BaseRate implements PricingStrategy {
  priceForNight(type: RoomType, _night: Date) { return type.baseRate; }
}
class WeekendSurcharge implements PricingStrategy {
  constructor(private inner: PricingStrategy, private factor = 1.2) {}
  priceForNight(type: RoomType, night: Date) {
    const base = this.inner.priceForNight(type, night);
    const dow = night.getUTCDay(); // 5 = sexta, 6 = sábado
    return dow === 5 || dow === 6 ? base.times(this.factor) : base;
  }
}

interface CancellationPolicy { refund(total: Money, stay: DateRange, now: Date): Money; }
class FlexiblePolicy implements CancellationPolicy {
  refund(total: Money, stay: DateRange, now: Date) {
    const hours = (stay.start.getTime() - now.getTime()) / 3_600_000;
    return hours >= 48 ? total : hours >= 0 ? total.times(0.5) : Money.of(0, total.currency);
  }
}

// ---------- domínio ----------
class RoomType {
  constructor(readonly id: string, readonly name: string, readonly capacity: number, readonly baseRate: Money) {}
}
class Room {
  constructor(readonly id: string, readonly number: string, readonly type: RoomType) {}
}

type Status = "PENDING" | "CONFIRMED" | "CHECKED_IN" | "CHECKED_OUT" | "CANCELLED";
const ALLOWED: Record<Status, Status[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED"],
  CHECKED_IN: ["CHECKED_OUT"],
  CHECKED_OUT: [],
  CANCELLED: [],
};

class Reservation {
  private _status: Status = "PENDING";
  constructor(
    readonly id: string, readonly guestId: string, readonly room: Room,
    readonly stay: DateRange, readonly total: Money, readonly policy: CancellationPolicy,
  ) {}
  get status(): Status { return this._status; }
  confirm() { this.to("CONFIRMED"); }
  checkIn() { this.to("CHECKED_IN"); }
  checkOut() { this.to("CHECKED_OUT"); }
  cancel(now: Date): Money {
    this.to("CANCELLED");
    return this.policy.refund(this.total, this.stay, now);
  }
  blocks(range: DateRange): boolean { // reserva cancelada ou encerrada não bloqueia o quarto
    return (this._status === "PENDING" || this._status === "CONFIRMED" || this._status === "CHECKED_IN")
      && this.stay.overlaps(range);
  }
  private to(next: Status) {
    if (!ALLOWED[this._status].includes(next)) throw new Error(`transição inválida ${this._status} -> ${next}`);
    this._status = next;
  }
}

// ---------- persistência ----------
interface ReservationRepository {
  /** Atômico: grava só se nenhuma reserva ativa do mesmo quarto sobrepõe o período. */
  saveIfFree(r: Reservation): Promise<boolean>;
  activeForRoom(roomId: string, range: DateRange): Promise<Reservation[]>;
  byId(id: string): Promise<Reservation>;
  update(r: Reservation): Promise<void>;
}

// ---------- orquestrador ----------
class RoomUnavailableError extends Error {}

class HotelService {
  constructor(
    private rooms: Room[],
    private repo: ReservationRepository,
    private pricing: PricingStrategy,
    private policy: CancellationPolicy,
    private newId: () => string,
  ) {}

  async search(range: DateRange, guests: number, typeId?: string): Promise<Room[]> {
    const candidates = this.rooms.filter(r => r.type.capacity >= guests && (!typeId || r.type.id === typeId));
    const free: Room[] = [];
    for (const room of candidates) {
      const taken = await this.repo.activeForRoom(room.id, range);
      if (taken.length === 0) free.push(room);
    }
    return free;
  }

  async book(guestId: string, typeId: string, range: DateRange, guests: number): Promise<Reservation> {
    for (const room of await this.search(range, guests, typeId)) {
      const total = range.nights().reduce(
        (sum, night) => sum.plus(this.pricing.priceForNight(room.type, night)),
        Money.of(0, room.type.baseRate.currency),
      );
      const reservation = new Reservation(this.newId(), guestId, room, range, total, this.policy);
      reservation.confirm();
      if (await this.repo.saveIfFree(reservation)) return reservation; // outro pedido pode ter vencido: tenta o próximo quarto
    }
    throw new RoomUnavailableError("sem quarto disponível no período");
  }

  async cancel(id: string, now: Date): Promise<Money> {
    const r = await this.repo.byId(id);
    const refund = r.cancel(now);
    await this.repo.update(r);
    return refund;
  }
}
```

A busca é uma **dica** (leitura sem lock): quem decide é `saveIfFree`. Um quarto visto como livre pode ser tomado entre a busca e a gravação; por isso `book` tenta o próximo candidato em vez de confiar na busca.

Implementação de `saveIfFree` num banco relacional, onde a invariante vive no dado e não em código de aplicação:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE reserva (
  id uuid PRIMARY KEY,
  quarto_id text NOT NULL,
  periodo daterange NOT NULL,           -- [checkIn, checkOut)
  status text NOT NULL,
  EXCLUDE USING gist (quarto_id WITH =, periodo WITH &&) WHERE (status IN ('PENDING','CONFIRMED','CHECKED_IN'))
);
```

O `INSERT` que viola a restrição falha com erro de exclusão; `saveIfFree` captura esse erro e devolve `false`. Em memória (teste ou protótipo), um lock por `roomId` em volta de "verifica sobreposição e insere" dá o mesmo efeito.

Trace de um cenário: quarto 101 tem reserva `[10/03, 12/03)`. Pedido A quer `[12/03, 14/03)`: não sobrepõe (`12 < 12` é falso), grava. Pedido B quer `[11/03, 13/03)`: `11 < 12 && 10 < 13`, sobrepõe, `book` passa ao quarto 102. Dois pedidos simultâneos para o último quarto: o primeiro `INSERT` vence; o segundo viola a restrição, recebe `false` e termina em `RoomUnavailableError`.

## Extensões

- **Reservar por tipo, atribuir quarto no check-in.** Aumenta a ocupação (o hotel remaneja hóspedes). Troca-se a invariante por contagem: para cada noite, `reservas ativas do tipo ≤ quartos do tipo`. Exige varredura por noite (ou uma tabela de inventário por tipo e dia com decremento atômico). É a evolução natural, com mais complexidade.
- **Overbooking controlado.** A contagem acima passa a aceitar `quartos × (1 + taxa)`, com política de realocação para um tipo superior.
- **Hold temporário.** Reserva `PENDING` com `expiresAt` enquanto o pagamento acontece; um job (ou a própria busca) ignora holds vencidos.
- **Múltiplos quartos por reserva.** Uma `Booking` agregadora com várias `Reservation`; criar tudo ou nada em uma transação.
- **Eventos.** `ReservationConfirmed`, `ReservationCancelled` publicados (Observer) para e-mail, limpeza e relatórios.
- **Fusos horários.** Datas de hotel são datas locais do hotel, não instantes UTC; guardar `LocalDate` e o fuso do hotel evita erro de um dia na virada de horário de verão.

## Erros comuns

- Intervalo fechado nos dois lados e depois patches para "check-out e check-in no mesmo dia".
- Checar disponibilidade e gravar em dois passos sem atomicidade: dupla reserva sob concorrência.
- Guardar preço calculado na hora da consulta em vez de congelá-lo na reserva: mudar a tabela de tarifas altera reservas passadas.
- `float` para dinheiro.
- `Reservation` anêmica e toda a lógica de status espalhada no serviço.
- Herança profunda (`WeekendReservation extends Reservation`) para variar preço, no lugar de composição de estratégias.
- Esquecer que reserva cancelada não deve bloquear o quarto.
- Misturar `Room` (físico) com `RoomType` (categoria vendável).

## Follow-ups do entrevistador

- **Como evitar que dois hóspedes reservem o mesmo quarto ao mesmo tempo?** → Impor a invariante no ponto de gravação, de forma atômica: restrição de exclusão por quarto e período no banco, ou lock por quarto em memória. Busca é só sugestão; o conflito vira `false`/erro e o serviço tenta outro quarto.
- **Por que intervalo semiaberto?** → A noite de saída não é ocupada; o teste de sobreposição é uma única fórmula e consecutivas encostam sem conflito.
- **Como adicionar desconto por fidelidade?** → Mais um `PricingStrategy` decorador (ou um `Discount` aplicado ao total); `HotelService` e `Reservation` não mudam.
- **E se o hotel tiver 500 quartos e a busca ficar lenta?** → Consultar sobreposições por período em um único comando (quartos sem reserva ativa naquele intervalo) em vez de um por quarto, com índice por `(quarto, período)`.
- **Como suportar cancelamento com taxas diferentes por tarifa?** → A política é guardada na reserva no momento da compra; novas políticas são novas classes.
- **Como testaria?** → `DateRange.overlaps` em tabela de casos (encostado, contido, igual, fora); `Reservation` com todas as transições válidas e inválidas; `book` com um repositório falso que devolve `false` na primeira tentativa.

## Ligações com o Atlas

- [Entidades e objetos de valor](../../assuntos/design-de-codigo/12-entidades-e-objetos-de-valor.md): por que `DateRange` e `Money` são valores imutáveis e `Reservation` é entidade com identidade.
- [Agregados](../../assuntos/design-de-codigo/13-agregados.md): fronteira de consistência da reserva e onde a invariante de sobreposição precisa ser garantida.
- [Máquinas de estado explícitas](../../assuntos/concorrencia-e-estado/14-maquinas-de-estado-explicitas.md): tabela de transições do status da reserva.
- [Controle otimista e pessimista](../../assuntos/concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md): como tratar o conflito entre dois pedidos simultâneos.
- [Modelo de tempo e tipos temporais](../../assuntos/tempo-dinheiro-e-identificadores/01-modelo-de-tempo-e-tipos-temporais.md): data de calendário versus instante, relevante para check-in e check-out.
- [Modelagem de dinheiro](../../assuntos/tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md): inteiros em centavos e moeda junto do valor.
- [Padrões comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): Strategy e State aplicados a preço, cancelamento e status.
- [Locks e contenção no banco](../../assuntos/banco-de-dados/13-locks-e-contencao-no-banco.md): custo de serializar escritas por quarto.

## Referências

**Livros**
- Martin Fowler, *Patterns of Enterprise Application Architecture*, padrão Money — https://martinfowler.com/eaaCatalog/money.html — embasa: dinheiro como classe própria, com moeda e arredondamento tratados num lugar só.

**Blogs**
- The Lazy Coder, "Most Frequently Asked Low-Level Design Interview Questions" — https://dev.to/the_lazy_coder/most-frequently-asked-low-level-design-interview-questions-for-software-engineers-3p40 — embasa: escopo típico da pergunta (inventário de quartos, reservas, check-in e check-out).
- Nishchal Nishant, "LLD Problems" — https://nishchalnishant.gitbook.io/system-design/lld-problems/problems — embasa: o problema de hotel aparece com fábrica de reservas e foco em conflito de datas.

**Sites/guias de referência**
- Documentação do PostgreSQL, "Range Types" — https://www.postgresql.org/docs/current/rangetypes.html — embasa: forma canônica `[)` de `daterange` e restrição de exclusão para impedir sobreposição por quarto.
- Hello Interview, "Low-Level Design: Delivery" — https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery — embasa: ordem requisitos, entidades, classes, implementação, extensibilidade; regra do estado ficar com a entidade dona.
- Refactoring.Guru, "Strategy" — https://refactoring.guru/design-patterns/strategy — embasa: Strategy para famílias de algoritmos intercambiáveis e o aviso de excesso quando há poucas variantes.
- Ashish Pratap Singh, *awesome-low-level-design* — https://github.com/ashishps1/awesome-low-level-design — embasa: "Hotel Management System" como problema clássico de nível médio.
