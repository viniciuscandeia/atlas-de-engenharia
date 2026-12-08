---
categoria: orientacao-a-objetos
slug: reserva-de-ingressos-de-cinema
titulo: "Projete um sistema de reserva de ingressos de cinema"
dificuldade: pleno
frequencia: alta
atlas: [concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, concorrencia-e-estado/14-maquinas-de-estado-explicitas, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, apis-e-contratos/12-idempotency-keys, design-de-codigo/13-agregados, design-de-codigo/10-padroes-de-projeto-gof/05-comportamentais-colaboracao-e-travessia]
---

# Projete um sistema de reserva de ingressos de cinema

## Pergunta

Projete as classes de um sistema como o BookMyShow ou o de uma rede de cinemas: o usuário escolhe filme, cinema e sessão, vê o mapa de assentos, seleciona alguns, paga e recebe o ingresso. O núcleo da pergunta é a **concorrência**: duas pessoas clicando no mesmo assento ao mesmo tempo, e o usuário que seleciona e demora para pagar. O entrevistador quer ver estados do assento, reserva temporária com expiração, atomicidade ao escolher vários assentos e um desenho que mude pouco quando surgirem preços por tipo de assento.

## Requisitos

**Funcionais**
- Listar filmes, cinemas e sessões; mostrar o mapa de assentos de uma sessão com o estado de cada assento.
- Selecionar um ou mais assentos de uma sessão: eles ficam **retidos** (hold) por um tempo (ex.: 10 min) para o usuário pagar.
- Confirmar a compra após o pagamento; ao expirar sem pagamento, os assentos voltam a ficar livres.
- Cancelar uma reserva retida (desistência).
- Preço por tipo de assento (comum, VIP) e por sessão.

**Não funcionais e premissas**
- Um assento de uma sessão nunca é vendido duas vezes, mesmo com requisições simultâneas.
- Escolher vários assentos é tudo ou nada: ou o usuário retém os três, ou nenhum.
- Confirmação de pagamento pode chegar repetida (reentrega): confirmar duas vezes não gera dois ingressos.
- Fora de escopo: catálogo de filmes, promoções, assentos acessíveis com regras legais próprias, fila virtual para estreias (cito em Extensões).

## Entidades e responsabilidades

| Entidade | Responsabilidade |
|---|---|
| `Movie`, `Theater`, `Screen` | Catálogo e a sala física com sua grade de `Seat`. Dados quase estáticos. |
| `Seat` | Posição física (fileira, número) e categoria (`REGULAR`, `VIP`). Não tem estado de venda. |
| `Show` (sessão) | Filme, sala e horário. **Raiz do agregado de disponibilidade**: possui os `ShowSeat` e é a fronteira de consistência da venda. |
| `ShowSeat` | O assento **naquela sessão**: estado `AVAILABLE`, `HELD` ou `SOLD`, dono do hold e `holdExpiresAt`. É aqui que mora a regra "posso reter?". |
| `Booking` | Reserva do usuário: assentos, total, estado (`HELD → CONFIRMED`, ou `EXPIRED`, `CANCELLED`) e chave de idempotência do pagamento. |
| `PricingPolicy` | Preço de um `ShowSeat` (categoria, horário, dia da semana). |
| `Clock` | Dependência injetada que devolve "agora"; sem ela a expiração não é testável. |
| `BookingService` | Orquestra: reter, confirmar, cancelar. Chama `PaymentGateway` e notifica. |

Separar `Seat` (físico, imutável) de `ShowSeat` (estado por sessão) é a decisão central do modelo: o mesmo assento F7 está livre na sessão das 18h e vendido na das 21h.

## Diagrama de classes

```mermaid
classDiagram
    class BookingService {
        +hold(userId, showId, seatIds) Booking
        +confirm(bookingId, paymentRef) Booking
        +cancel(bookingId)
        +seatMap(showId) ShowSeatView[]
    }
    class Show {
        -id
        -movie Movie
        -screen Screen
        -startsAt
        -seats Map~SeatId, ShowSeat~
        +holdSeats(userId, seatIds, now, ttl) HoldResult
        +releaseExpired(now)
        +sell(userId, seatIds, now)
        +release(userId, seatIds)
    }
    class ShowSeat {
        -seat Seat
        -state SeatState
        -heldBy
        -holdExpiresAt
        +isAvailable(now) bool
        +hold(userId, now, ttl)
        +sell(userId, now)
        +release()
    }
    class Seat {
        +row
        +number
        +category
    }
    class Booking {
        -id
        -userId
        -showId
        -seatIds
        -total Money
        -status BookingStatus
        -paymentRef
        +confirm(paymentRef)
        +expire()
    }
    class PricingPolicy {
        <<interface>>
        +price(show, seat) Money
    }
    class PaymentGateway {
        <<interface>>
        +charge(bookingId, amount, key) PaymentResult
    }
    class SeatEventListener {
        <<interface>>
        +onSeatsChanged(showId, seatIds)
    }
    BookingService --> Show
    BookingService --> PricingPolicy
    BookingService --> PaymentGateway
    BookingService --> SeatEventListener
    Show "1" *-- "many" ShowSeat
    ShowSeat --> Seat
    BookingService ..> Booking : cria
    PricingPolicy <|.. CategoryPricing
    PricingPolicy <|.. PeakHourPricing
```

## Padrões aplicados

- **State** (tabela de transições) → `ShowSeat` (`AVAILABLE → HELD → SOLD`, com `HELD → AVAILABLE` por liberação ou expiração) e `Booking`. Transição inválida lança erro; ninguém altera o estado de fora.
- **Agregado com raiz** → `Show` é a única porta para mudar `ShowSeat`. Isso dá um lugar só para serializar a venda (um lock por sessão) e para garantir tudo-ou-nada em vários assentos.
- **Strategy** → `PricingPolicy`: preço por categoria, horário nobre ou estreia sem mexer em `BookingService`.
- **Observer** → `SeatEventListener` avisa o mapa de assentos em tempo real e as notificações quando `HELD`, `SOLD` ou `AVAILABLE` mudam. O núcleo de venda não conhece os clientes.
- **Expiração preguiçosa** (técnica, não um padrão GoF) → `isAvailable(now)` trata `HELD` com `holdExpiresAt` vencido como livre. Isso torna a correção independente de um job; o job só limpa e notifica.
- **Dependência injetada** → `Clock` e `PaymentGateway` entram pelo construtor, o que permite teste determinístico do tempo e do pagamento.

## Solução recomendada

**Decisão**: `Show` como agregado que possui todos os `ShowSeat`; **hold com TTL** em vez de comprar na hora; cada operação de reter, vender ou liberar é executada **sob um lock por sessão** e **valida todos os assentos antes de alterar qualquer um** (tudo ou nada); expiração **preguiçosa** (hold vencido conta como livre na hora da checagem); confirmação **idempotente** por referência de pagamento.

Mapa de estados do assento:

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE
    AVAILABLE --> HELD: hold(user, ttl)
    HELD --> SOLD: sell(user) antes do TTL
    HELD --> AVAILABLE: release ou TTL vencido
    SOLD --> [*]
```

Esqueleto em TypeScript (processo único; a parte de armazenamento distribuído está logo depois):

```typescript
type SeatState = "AVAILABLE" | "HELD" | "SOLD";
type BookingStatus = "HELD" | "CONFIRMED" | "EXPIRED" | "CANCELLED";

interface Clock { now(): number } // epoch em ms

class Seat {
  constructor(readonly id: string, readonly row: string, readonly number: number,
              readonly category: "REGULAR" | "VIP") {}
}

class ShowSeat {
  private state: SeatState = "AVAILABLE";
  private heldBy: string | null = null;
  private holdExpiresAt = 0;
  constructor(readonly seat: Seat) {}

  /** HELD com prazo vencido conta como livre: a correção não depende de job. */
  isAvailable(now: number): boolean {
    return this.state === "AVAILABLE" || (this.state === "HELD" && this.holdExpiresAt <= now);
  }
  hold(userId: string, now: number, ttlMs: number) {
    if (!this.isAvailable(now)) throw new SeatUnavailableError(this.seat.id);
    this.state = "HELD"; this.heldBy = userId; this.holdExpiresAt = now + ttlMs;
  }
  ownsHold(userId: string, now: number): boolean {
    return this.state === "HELD" && this.heldBy === userId && this.holdExpiresAt > now;
  }
  sell(userId: string, now: number) {
    if (!this.ownsHold(userId, now)) throw new HoldLostError(this.seat.id); // expirou, ou pertence a outro
    this.state = "SOLD";
  }
  release(userId: string) {
    if (this.state === "HELD" && this.heldBy === userId) { this.state = "AVAILABLE"; this.heldBy = null; }
  }
  view(now: number): "AVAILABLE" | "HELD" | "SOLD" { return this.isAvailable(now) ? "AVAILABLE" : this.state; }
}

class SeatUnavailableError extends Error { constructor(readonly seatId: string) { super(`assento indisponível: ${seatId}`); } }
class HoldLostError extends Error { constructor(readonly seatId: string) { super(`reserva expirada ou de outro usuário: ${seatId}`); } }

class Mutex { // exclusão mútua assíncrona mínima; em produção, o lock é o do armazenamento
  private tail: Promise<void> = Promise.resolve();
  run<T>(fn: () => T | Promise<T>): Promise<T> {
    const result = this.tail.then(fn);
    this.tail = result.then(() => undefined, () => undefined);
    return result;
  }
}

class Show {
  private lock = new Mutex();
  private seats = new Map<string, ShowSeat>();
  constructor(readonly id: string, seats: Seat[], readonly startsAt: number) {
    seats.forEach(s => this.seats.set(s.id, new ShowSeat(s)));
  }
  private get(id: string): ShowSeat {
    const s = this.seats.get(id);
    if (!s) throw new Error(`assento inexistente: ${id}`);
    return s;
  }
  /** Tudo ou nada: valida todos, depois altera todos, dentro do lock da sessão. */
  holdSeats(userId: string, ids: string[], now: number, ttlMs: number): Promise<void> {
    return this.lock.run(() => {
      const targets = [...new Set(ids)].map(id => this.get(id));
      const taken = targets.find(t => !t.isAvailable(now));
      if (taken) throw new SeatUnavailableError(taken.seat.id);
      targets.forEach(t => t.hold(userId, now, ttlMs));
    });
  }
  sellSeats(userId: string, ids: string[], now: number): Promise<void> {
    return this.lock.run(() => {
      const targets = ids.map(id => this.get(id));
      const lost = targets.find(t => !t.ownsHold(userId, now));
      if (lost) throw new HoldLostError(lost.seat.id); // valida todos antes de vender qualquer um
      targets.forEach(t => t.sell(userId, now));
    });
  }
  releaseSeats(userId: string, ids: string[]): Promise<void> {
    return this.lock.run(() => ids.forEach(id => this.get(id).release(userId)));
  }
  seatMap(now: number) { return [...this.seats.values()].map(s => ({ id: s.seat.id, state: s.view(now) })); }
}

class Booking {
  status: BookingStatus = "HELD";
  paymentRef: string | null = null;
  constructor(readonly id: string, readonly userId: string, readonly showId: string,
              readonly seatIds: string[], readonly totalCents: number, readonly expiresAt: number) {}
  confirm(paymentRef: string) {
    if (this.status === "CONFIRMED") { // reentrega: idempotente se for o mesmo pagamento
      if (this.paymentRef === paymentRef) return;
      throw new Error("reserva já confirmada com outro pagamento");
    }
    if (this.status !== "HELD") throw new Error(`não pode confirmar em ${this.status}`);
    this.status = "CONFIRMED"; this.paymentRef = paymentRef;
  }
}

interface PricingPolicy { priceCents(show: Show, seat: Seat): number }
interface PaymentGateway { charge(bookingId: string, cents: number, idempotencyKey: string): Promise<{ ok: boolean; ref: string }> }
interface SeatEventListener { onSeatsChanged(showId: string, seatIds: string[]): void }

class BookingService {
  private static readonly HOLD_MS = 10 * 60_000;
  constructor(
    private shows: Map<string, Show>, private bookings: Map<string, Booking>,
    private pricing: PricingPolicy, private payments: PaymentGateway,
    private listeners: SeatEventListener[], private clock: Clock, private newId: () => string,
  ) {}

  async hold(userId: string, showId: string, seatIds: string[], seatLookup: (id: string) => Seat): Promise<Booking> {
    const show = this.mustShow(showId), now = this.clock.now();
    await show.holdSeats(userId, seatIds, now, BookingService.HOLD_MS);
    const total = seatIds.reduce((sum, id) => sum + this.pricing.priceCents(show, seatLookup(id)), 0);
    const booking = new Booking(this.newId(), userId, showId, seatIds, total, now + BookingService.HOLD_MS);
    this.bookings.set(booking.id, booking);
    this.listeners.forEach(l => l.onSeatsChanged(showId, seatIds));
    return booking;
  }

  async confirm(bookingId: string): Promise<Booking> {
    const b = this.bookings.get(bookingId);
    if (!b) throw new Error("reserva inexistente");
    if (b.status === "CONFIRMED") return b; // idempotente
    const pay = await this.payments.charge(b.id, b.totalCents, `booking:${b.id}`);
    if (!pay.ok) throw new Error("pagamento recusado"); // o hold segue até expirar
    await this.mustShow(b.showId).sellSeats(b.userId, b.seatIds, this.clock.now());
    b.confirm(pay.ref);
    this.listeners.forEach(l => l.onSeatsChanged(b.showId, b.seatIds));
    return b;
  }

  async cancel(bookingId: string): Promise<void> {
    const b = this.bookings.get(bookingId);
    if (!b || b.status !== "HELD") return;
    await this.mustShow(b.showId).releaseSeats(b.userId, b.seatIds);
    b.status = "CANCELLED";
    this.listeners.forEach(l => l.onSeatsChanged(b.showId, b.seatIds));
  }
  private mustShow(id: string): Show {
    const s = this.shows.get(id);
    if (!s) throw new Error("sessão inexistente");
    return s;
  }
}
```

Notas de correção que eu falaria em voz alta:
1. `sellSeats` valida todos os assentos antes de vender qualquer um, como `holdSeats`; em produção isso é uma transação.
2. A ordem no `confirm` (cobrar, depois vender) deixa uma janela: o pagamento passa e o hold expirou. A resposta correta é **estornar** e informar o usuário; por isso o TTL deve ser prolongado quando o pagamento começa (ex.: mais 2 minutos) e o gateway recebe chave de idempotência.
3. Cobrar antes de vender e vender antes de cobrar são ambos defensáveis. Escolho cobrar primeiro porque vender sem receber obriga a desfazer uma venda já visível a outros.

**Versão distribuída (várias instâncias da API).** O lock em memória não vale. A invariante passa a ser imposta pelo armazenamento:
- Cada `ShowSeat` vira uma linha `(show_id, seat_id, state, held_by, hold_expires_at, version)`.
- `hold` é um `UPDATE ... SET state='HELD', held_by=?, hold_expires_at=? WHERE show_id=? AND seat_id=? AND (state='AVAILABLE' OR (state='HELD' AND hold_expires_at <= now()))` e confere o número de linhas afetadas. Para vários assentos, uma transação cobre todos e aborta se qualquer um não for afetado (tudo ou nada). Para reduzir deadlock, ordene os assentos antes de atualizar.
- Alternativa para o hold: uma chave com expiração automática num armazenamento chave-valor em memória (`SET chave usuário NX EX 600`, atômico), com o banco como garantia final contra venda dupla (controle otimista ou lock de linha). É o desenho descrito em guias públicos de system design para ingressos; para este exercício, o `UPDATE` condicional já basta e tem uma peça a menos.
- Evite manter `SELECT ... FOR UPDATE` aberto durante o checkout: segura conexão e causa contenção e deadlock.

## Extensões

- **Fila virtual para estreias.** Antes do mapa de assentos, o usuário entra numa fila com admissão por vazão; reduz a corrida por assentos populares.
- **Melhor assento disponível.** Estratégia de seleção (`SeatSelectionStrategy`) que escolhe N assentos contíguos mais centrais, sem mudar o agregado.
- **Mapa em tempo real.** O `SeatEventListener` empurra mudanças por WebSocket ou SSE; sem isso, o cliente consulta e vê o conflito só ao tentar reter.
- **Reembolso e cancelamento de venda.** Transição `SOLD → AVAILABLE` com política própria (até X horas antes da sessão), registrada como evento, nunca apagando o histórico.
- **Cupons e combos.** Entra como mais uma `PricingPolicy` composta, ou como regras de desconto aplicadas ao total (ver o problema de carrinho com cupons).
- **Mais de um cinema, mesma ordem de venda.** `Show` permanece o agregado; a partição do armazenamento é por `show_id`, que é também a chave de contenção.

## Erros comuns

- Modelar o estado de venda dentro de `Seat`: o mesmo assento teria um único estado para todas as sessões.
- Verificar "está livre?" e alterar em dois passos sem lock ou condição atômica.
- Escolher vários assentos um a um, sem tudo-ou-nada: o usuário fica com dois de três e o terceiro foi vendido.
- Sem expiração do hold, ou expiração só por job (assento fica indisponível até o job rodar).
- Dar ao usuário um assento por TTL e deixar outro usuário vender o mesmo no momento em que o TTL vence durante o pagamento, sem detectar.
- Confirmar o pagamento sem idempotência: reentrega gera dois ingressos ou duas cobranças.
- Segurar lock de banco durante todo o checkout.
- Colocar no `BookingService` regra que pertence a `ShowSeat` (estado e validação), deixando o modelo anêmico.

## Follow-ups do entrevistador

- **Dois usuários clicam no mesmo assento ao mesmo tempo. O que acontece?** → A operação de reter é atômica por sessão: a primeira vence e o assento vira `HELD`; a segunda encontra o assento indisponível, nada é alterado e ela recebe erro com a lista de assentos em conflito.
- **E se o usuário não pagar?** → O hold tem `holdExpiresAt`; passado o prazo, `isAvailable` trata o assento como livre. Um job periódico só limpa e notifica o mapa.
- **E se a instância cair com holds ativos?** → O estado do hold está no armazenamento, não na memória da instância; outra instância continua do ponto em que parou, e os holds expiram sozinhos.
- **Como garantir que o pagamento duplicado não gere dois ingressos?** → Chave de idempotência por reserva no gateway e `confirm` idempotente pela referência de pagamento.
- **Como escalar numa estreia com 50 mil pessoas na mesma sessão?** → A contenção é por sessão; particione por `show_id`, use `UPDATE` condicional em vez de lock longo, ponha fila virtual na frente e deixe o mapa de assentos ser servido de cache com atualização por eventos.
- **Como testaria a expiração?** → `Clock` falso: reter com TTL de 10 minutos, avançar 10 minutos, verificar que outro usuário consegue reter e que o primeiro recebe `HoldLostError` ao vender.

## Ligações com o Atlas

- [Condições de corrida](../../assuntos/concorrencia-e-estado/02-condicoes-de-corrida.md): o "verifica e depois grava" que causa venda dupla.
- [Controle otimista e pessimista](../../assuntos/concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md): `UPDATE` condicional versus lock de linha para o hold.
- [Locks distribuídos, leases e fencing tokens](../../assuntos/concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md): hold com TTL como lease e por que o banco ainda precisa ser a garantia final.
- [Máquinas de estado explícitas](../../assuntos/concorrencia-e-estado/14-maquinas-de-estado-explicitas.md): transições `AVAILABLE`, `HELD`, `SOLD`.
- [Reserva, reconciliação e invariantes entre serviços](../../assuntos/sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos.md): reservar antes de cobrar e o que fazer quando o prazo vence no meio do pagamento.
- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): confirmar o pagamento sem duplicar.
- [Agregados](../../assuntos/design-de-codigo/13-agregados.md): `Show` como fronteira de consistência da venda.
- [Padrões comportamentais: colaboração e travessia](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/05-comportamentais-colaboracao-e-travessia.md): Observer para notificar o mapa de assentos.

## Referências

**Blogs**
- Hello Interview, "Design Ticketmaster" — https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster — embasa: hold temporário com TTL em chave-valor (`SET NX EX`), constraints/OCC do banco como garantia final, confirmação idempotente, rejeição de `SELECT FOR UPDATE` longo.
- The Lazy Coder, "Most Frequently Asked Low-Level Design Interview Questions" — https://dev.to/the_lazy_coder/most-frequently-asked-low-level-design-interview-questions-for-software-engineers-3p40 — embasa: escopo do problema (filmes, sessões, assentos) e a concorrência como ponto central.
- Nishchal Nishant, "LLD Problems" — https://nishchalnishant.gitbook.io/system-design/lld-problems/problems — embasa: fluxo de reserva e bloqueio de assentos (seat locking) como foco do problema.

**Sites/guias de referência**
- Hello Interview, "Low-Level Design: Delivery" — https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery — embasa: ordem da entrevista, regra de dono do estado e extensibilidade como etapa final.
- Ashish Pratap Singh, *awesome-low-level-design* — https://github.com/ashishps1/awesome-low-level-design — embasa: "Movie Ticket Booking System" como problema clássico de nível difícil.
