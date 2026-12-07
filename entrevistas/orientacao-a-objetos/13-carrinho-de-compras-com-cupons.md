---
categoria: orientacao-a-objetos
slug: carrinho-de-compras-com-cupons
titulo: "Projete um carrinho de compras com cupons de desconto"
dificuldade: pleno
frequencia: alta
atlas: [design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/14-servicos-de-dominio-fabricas-e-especificacoes, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, tempo-dinheiro-e-identificadores/07-arredondamento, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, apis-e-contratos/12-idempotency-keys, design-de-codigo/08-paradigma-funcional-e-imutabilidade/05-nucleo-funcional-e-casca-imperativa, componentes-comuns-de-produto/19-catalogo-precos-e-entitlements]
---

# Projete um carrinho de compras com cupons de desconto

## Pergunta

Projete as classes de um carrinho de compras: o cliente adiciona, altera e remove itens, aplica um cupom de desconto e vê o total; no checkout, o pedido é criado. Há cupons de percentual, de valor fixo, "leve 3 pague 2" e frete grátis, cada um com regras de elegibilidade (valor mínimo, categoria, validade, limite de usos). O que o entrevistador avalia: **dinheiro sem erro de centavo**, regras de desconto **extensíveis** sem `if` crescente, **ordem de aplicação** definida, e o tratamento do cupom que só pode ser usado N vezes quando duas pessoas finalizam ao mesmo tempo.

## Requisitos

**Funcionais**
- Adicionar item, alterar quantidade, remover item; mostrar subtotal, descontos, frete, imposto e total.
- Aplicar e remover cupom; mensagem clara quando o cupom é inválido (expirado, abaixo do mínimo, categoria não elegível, esgotado).
- Tipos de desconto: percentual, valor fixo, "compre X, leve Y" e frete grátis.
- Elegibilidade combinável: valor mínimo do pedido, categorias, janela de validade, limite global e por cliente.
- Finalizar compra: recalcular, consumir o cupom, criar o pedido.

**Não funcionais e premissas**
- Dinheiro em inteiros (centavos), com arredondamento definido e soma das partes sempre igual ao total.
- Desconto nunca deixa o total negativo.
- Política padrão de empilhamento: **no máximo um cupom por pedido**; a política é trocável.
- Limite de usos nunca é ultrapassado sob concorrência.
- Fora de escopo: catálogo, estoque, pagamento (cito os pontos de integração), promoções automáticas sem código.

## Entidades e responsabilidades

| Entidade | Responsabilidade |
|---|---|
| `Money` (valor) | Centavos + moeda; soma, subtração, percentual com arredondamento explícito, `allocate` (divisão sem perder centavo). |
| `CartLine` | SKU, categoria, preço unitário **congelado**, quantidade; calcula o total da linha. |
| `Cart` | Linhas e códigos de cupom aplicados. Regras: quantidade positiva, mesma linha não duplica, não aceita cupom repetido. |
| `Coupon` | Código, `DiscountRule`, `Eligibility`, janela de validade, limites de uso. Só descreve; não sabe calcular o carrinho. |
| `DiscountRule` (interface) | Dado o contexto, devolve o desconto (total e por linha). Implementações: `PercentOff`, `FixedAmountOff`, `BuyXGetYFree`, `FreeShipping`. |
| `Eligibility` (interface) | Especificação booleana sobre o carrinho: `MinSubtotal`, `CategoryIn`, e combinadores `And`/`Or`. |
| `PricingEngine` | **Função pura**: `(carrinho, cupons, agora) → PriceBreakdown`. Define a ordem de aplicação. Não tem estado. |
| `PriceBreakdown` | Resultado imutável: subtotal, descontos por origem, frete, imposto, total. |
| `CouponRedemptions` (porta) | Consome o uso de um cupom de forma atômica; é onde mora o limite sob concorrência. |
| `CheckoutService` | Orquestra: reprecificar, consumir cupom, criar pedido, compensar falhas. |

## Diagrama de classes

```mermaid
classDiagram
    class Cart {
        -lines CartLine[]
        -couponCodes string[]
        +add(sku, qty)
        +setQuantity(sku, qty)
        +remove(sku)
        +applyCoupon(code)
        +removeCoupon(code)
    }
    class CartLine {
        +sku
        +category
        +unitPrice Money
        +quantity
        +total() Money
    }
    class Coupon {
        +code
        +rule DiscountRule
        +eligibility Eligibility
        +validFrom
        +validUntil
        +maxRedemptions
        +perUserLimit
        +stackable bool
    }
    class DiscountRule {
        <<interface>>
        +compute(ctx) Discount
    }
    class Eligibility {
        <<interface>>
        +test(ctx) Verdict
    }
    class PricingEngine {
        +price(cart, coupons, now, policy) PriceBreakdown
    }
    class StackingPolicy {
        <<interface>>
        +select(coupons) Coupon[]
    }
    class PriceBreakdown {
        +subtotal Money
        +discounts Discount[]
        +shipping Money
        +tax Money
        +total Money
    }
    class CouponRedemptions {
        <<interface>>
        +tryRedeem(code, userId, orderId) bool
        +release(code, orderId)
    }
    class CheckoutService {
        +placeOrder(cartId, userId, idempotencyKey) Order
    }
    Cart "1" *-- "many" CartLine
    Coupon --> DiscountRule
    Coupon --> Eligibility
    PricingEngine --> StackingPolicy
    PricingEngine ..> PriceBreakdown : produz
    CheckoutService --> PricingEngine
    CheckoutService --> CouponRedemptions
    DiscountRule <|.. PercentOff
    DiscountRule <|.. FixedAmountOff
    DiscountRule <|.. BuyXGetYFree
    DiscountRule <|.. FreeShipping
    Eligibility <|.. MinSubtotal
    Eligibility <|.. CategoryIn
    Eligibility <|.. AllOf
```

## Padrões aplicados

- **Strategy** → `DiscountRule`. Cada tipo de desconto é um algoritmo próprio atrás da mesma interface. O motor não tem `switch` por tipo; cupom novo é classe nova (aberto/fechado). Em linguagens com funções de primeira classe, cada regra poderia ser uma função; mantive classes porque cada uma carrega parâmetros com nome de negócio.
- **Specification (Composite de regras)** → `Eligibility` com `AllOf`/`AnyOf`. "Mínimo de R$ 100 **e** categoria Livros **e** dentro da validade" é montado por composição, e cada especificação devolve também o motivo da recusa para a mensagem ao cliente.
- **Value Object** → `Money` imutável, com `allocate`, evita o erro clássico de somar partes arredondadas que não fecham o total.
- **Núcleo funcional, casca imperativa** → `PricingEngine` não grava nada: recebe dados, devolve `PriceBreakdown`. O carrinho pode ser reprecificado quantas vezes for preciso (a cada alteração, e de novo no checkout) com o mesmo resultado, e é trivial de testar.
- **Strategy de empilhamento** → `StackingPolicy` decide quais cupons valem juntos (padrão: um só). Regras de combinação mudam muito por campanha e não pertencem ao cupom.
- **Compensação** (não é GoF) → consumir o cupom e criar o pedido não cabem numa única transação com o gateway de pagamento; se o pedido falha depois do consumo, o uso é liberado.
- Chain of Responsibility para validar cupom em cadeia é uma alternativa comum em guias; usei a composição de especificações porque todos os critérios precisam ser avaliados (para dar a mensagem certa), não "o primeiro que tratar encerra".

## Solução recomendada

**Decisão**: `PricingEngine` puro com **ordem fixa e documentada**: (1) descontos de linha ("leve X pague Y") → (2) cupom de pedido sobre o subtotal já reduzido → (3) frete (com frete grátis) → (4) imposto sobre a base com desconto → total. Desconto limitado ao valor que o originou. Cupom **validado ao aplicar** e **consumido só no checkout**, por `tryRedeem` atômico condicional, com compensação se a criação do pedido falhar. Preço do item **congelado na linha** quando entra no carrinho e reconfirmado no checkout.

Fluxo:

```mermaid
sequenceDiagram
    participant U as Cliente
    participant C as Cart
    participant P as PricingEngine
    participant K as CheckoutService
    participant R as CouponRedemptions
    participant O as OrderStore
    U->>C: applyCoupon("NATAL10")
    C->>P: price(cart, cupons, agora)
    P-->>U: PriceBreakdown (ou motivo da recusa)
    U->>K: placeOrder(cart, chave)
    K->>P: price(cart, cupons, agora)  (reprecifica)
    K->>R: tryRedeem(code, user, orderId)
    alt limite atingido
        R-->>K: false
        K-->>U: cupom esgotado
    else consumido
        K->>O: create(order, breakdown)
        alt falha ao criar
            K->>R: release(code, orderId)
        end
        K-->>U: pedido criado
    end
```

Esqueleto em TypeScript:

```typescript
// ---------- dinheiro ----------
class Money {
  private constructor(readonly cents: number, readonly currency: string) {}
  static of(cents: number, currency = "BRL") {
    if (!Number.isSafeInteger(cents)) throw new Error("centavos inteiros");
    return new Money(cents, currency);
  }
  static zero(currency = "BRL") { return Money.of(0, currency); }
  plus(o: Money) { this.same(o); return Money.of(this.cents + o.cents, this.currency); }
  minus(o: Money) { this.same(o); return Money.of(this.cents - o.cents, this.currency); }
  min(o: Money) { this.same(o); return this.cents <= o.cents ? this : o; }
  /** percentual em pontos-base (1000 = 10%), arredondamento half-up explícito e em inteiros */
  percent(bps: number) { return Money.of(Math.floor((this.cents * bps + 5000) / 10_000), this.currency); }
  /** divide `this` proporcionalmente aos pesos sem perder centavo (maior resto). */
  allocate(weights: number[]): Money[] {
    const total = weights.reduce((a, b) => a + b, 0);
    if (total === 0) return weights.map(() => Money.zero(this.currency));
    const base = weights.map(w => Math.floor((this.cents * w) / total));
    let rest = this.cents - base.reduce((a, b) => a + b, 0);
    const order = weights.map((w, i) => ({ i, frac: (this.cents * w) % total })).sort((a, b) => b.frac - a.frac);
    for (const { i } of order) { if (rest-- <= 0) break; base[i]++; }
    return base.map(c => Money.of(c, this.currency));
  }
  isZero() { return this.cents === 0; }
  private same(o: Money) { if (o.currency !== this.currency) throw new Error("moedas diferentes"); }
}

// ---------- carrinho ----------
class CartLine {
  constructor(readonly sku: string, readonly category: string, readonly unitPrice: Money, readonly quantity: number) {
    if (!Number.isInteger(quantity) || quantity <= 0) throw new Error("quantidade deve ser inteira e positiva");
  }
  total(): Money { return Money.of(this.unitPrice.cents * this.quantity, this.unitPrice.currency); }
  withQuantity(q: number) { return new CartLine(this.sku, this.category, this.unitPrice, q); }
}

class Cart {
  private lines = new Map<string, CartLine>();
  private codes: string[] = [];
  add(sku: string, category: string, unitPrice: Money, qty: number) {
    const cur = this.lines.get(sku);
    this.lines.set(sku, cur ? cur.withQuantity(cur.quantity + qty) : new CartLine(sku, category, unitPrice, qty));
  }
  setQuantity(sku: string, qty: number) {
    const cur = this.lines.get(sku);
    if (!cur) throw new Error(`item não está no carrinho: ${sku}`);
    qty === 0 ? this.lines.delete(sku) : this.lines.set(sku, cur.withQuantity(qty));
  }
  applyCoupon(code: string) { if (!this.codes.includes(code)) this.codes.push(code); } // idempotente
  removeCoupon(code: string) { this.codes = this.codes.filter(c => c !== code); }
  snapshot(): { lines: CartLine[]; couponCodes: string[] } { return { lines: [...this.lines.values()], couponCodes: [...this.codes] }; }
}

// ---------- elegibilidade (Specification) ----------
interface PricingContext {
  lines: CartLine[];
  subtotal: Money;          // já com descontos de linha
  now: Date;
  userId: string;
}
type Verdict = { ok: true } | { ok: false; reason: string };
interface Eligibility { test(ctx: PricingContext): Verdict }

class MinSubtotal implements Eligibility {
  constructor(private min: Money) {}
  test(ctx: PricingContext): Verdict {
    return ctx.subtotal.cents >= this.min.cents ? { ok: true } : { ok: false, reason: "valor mínimo do pedido não atingido" };
  }
}
class CategoryIn implements Eligibility {
  constructor(private categories: Set<string>) {}
  test(ctx: PricingContext): Verdict {
    return ctx.lines.some(l => this.categories.has(l.category)) ? { ok: true } : { ok: false, reason: "nenhum item elegível no carrinho" };
  }
}
class AllOf implements Eligibility {
  constructor(private parts: Eligibility[]) {}
  test(ctx: PricingContext): Verdict {
    for (const p of this.parts) { const v = p.test(ctx); if (!v.ok) return v; }
    return { ok: true };
  }
}

// ---------- regras de desconto (Strategy) ----------
interface Discount { label: string; total: Money; perLine: Map<string, Money> }
interface DiscountRule { compute(ctx: PricingContext, scope: CartLine[]): Discount }

class PercentOff implements DiscountRule {
  constructor(private bps: number) {}
  compute(ctx: PricingContext, scope: CartLine[]): Discount {
    const base = scope.reduce((s, l) => s.plus(l.total()), Money.zero(ctx.subtotal.currency));
    const total = base.percent(this.bps).min(base);
    const parts = total.allocate(scope.map(l => l.total().cents)); // desconto por linha, fecha com o total
    return { label: `${this.bps / 100}% off`, total, perLine: new Map(scope.map((l, i) => [l.sku, parts[i]])) };
  }
}
class FixedAmountOff implements DiscountRule {
  constructor(private amount: Money) {}
  compute(ctx: PricingContext, scope: CartLine[]): Discount {
    const base = scope.reduce((s, l) => s.plus(l.total()), Money.zero(ctx.subtotal.currency));
    const total = this.amount.min(base); // nunca passa do valor elegível
    const parts = total.allocate(scope.map(l => l.total().cents));
    return { label: "desconto fixo", total, perLine: new Map(scope.map((l, i) => [l.sku, parts[i]])) };
  }
}
/** A cada (buy + free) unidades elegíveis, as `free` mais baratas saem de graça. */
class BuyXGetYFree implements DiscountRule {
  constructor(private buy: number, private free: number) {}
  compute(ctx: PricingContext, scope: CartLine[]): Discount {
    const units = scope.flatMap(l => Array.from({ length: l.quantity }, () => ({ sku: l.sku, price: l.unitPrice })))
      .sort((a, b) => b.price.cents - a.price.cents);
    const group = this.buy + this.free;
    const perLine = new Map<string, Money>();
    let total = Money.zero(ctx.subtotal.currency);
    for (let g = 0; g + group <= units.length; g += group) {
      for (const u of units.slice(g + this.buy, g + group)) {
        total = total.plus(u.price);
        perLine.set(u.sku, (perLine.get(u.sku) ?? Money.zero(u.price.currency)).plus(u.price));
      }
    }
    return { label: `leve ${group} pague ${this.buy}`, total, perLine };
  }
}

// ---------- cupom ----------
interface Coupon {
  code: string;
  rule: DiscountRule;
  eligibility: Eligibility;
  scope: "LINE" | "ORDER";         // BuyXGetY é de linha; percentual e fixo costumam ser de pedido
  categories?: Set<string>;        // restringe o escopo do desconto, se houver
  validFrom: Date; validUntil: Date;
  maxRedemptions: number; perUserLimit: number;
  freeShipping?: boolean;
}

interface StackingPolicy { select(coupons: Coupon[]): Coupon[] }
class SingleCoupon implements StackingPolicy { select(c: Coupon[]) { return c.slice(0, 1); } }

// ---------- motor puro ----------
interface PriceBreakdown {
  subtotal: Money; discounts: Discount[]; shipping: Money; tax: Money; total: Money; rejected: { code: string; reason: string }[];
}
interface PricingConfig { shipping: Money; taxBps: number; stacking: StackingPolicy }

function price(lines: CartLine[], coupons: Coupon[], now: Date, userId: string, cfg: PricingConfig): PriceBreakdown {
  const cur = cfg.shipping.currency;
  const gross = lines.reduce((s, l) => s.plus(l.total()), Money.zero(cur));
  const rejected: PriceBreakdown["rejected"] = [];
  const applied = cfg.stacking.select(coupons.filter(c => {
    if (now < c.validFrom || now > c.validUntil) { rejected.push({ code: c.code, reason: "cupom fora da validade" }); return false; }
    return true;
  }));
  const discounts: Discount[] = [];
  let subtotal = gross;
  let shipping = cfg.shipping;

  // (1) descontos de linha
  for (const c of applied.filter(c => c.scope === "LINE")) {
    const ctx = { lines, subtotal, now, userId };
    const v = c.eligibility.test(ctx);
    if (!v.ok) { rejected.push({ code: c.code, reason: v.reason }); continue; }
    const scope = c.categories ? lines.filter(l => c.categories!.has(l.category)) : lines;
    const d = c.rule.compute(ctx, scope);
    discounts.push(d); subtotal = subtotal.minus(d.total);
  }
  // (2) descontos de pedido sobre o subtotal já reduzido
  for (const c of applied.filter(c => c.scope === "ORDER")) {
    const ctx = { lines, subtotal, now, userId };
    const v = c.eligibility.test(ctx);
    if (!v.ok) { rejected.push({ code: c.code, reason: v.reason }); continue; }
    const scope = c.categories ? lines.filter(l => c.categories!.has(l.category)) : lines;
    const d = c.rule.compute(ctx, scope);
    discounts.push(d); subtotal = subtotal.minus(d.total);
    if (c.freeShipping) shipping = Money.zero(cur);
  }
  // (3) imposto sobre a base com desconto; (4) total
  const tax = subtotal.percent(cfg.taxBps);
  return { subtotal: gross, discounts, shipping, tax, total: subtotal.plus(shipping).plus(tax), rejected };
}

// ---------- checkout ----------
interface CouponRedemptions {
  /** Atômico: incrementa o uso só se não passou do limite global nem do limite por usuário. Idempotente por orderId. */
  tryRedeem(code: string, userId: string, orderId: string): Promise<boolean>;
  release(code: string, orderId: string): Promise<void>;
}
interface OrderStore { createOnce(orderId: string, breakdown: PriceBreakdown, userId: string): Promise<void> }

class CheckoutService {
  constructor(
    private carts: (id: string) => Cart, private coupons: (code: string) => Coupon | undefined,
    private redemptions: CouponRedemptions, private orders: OrderStore,
    private cfg: PricingConfig, private clock: () => Date,
  ) {}

  async placeOrder(cartId: string, userId: string, idempotencyKey: string) {
    const { lines, couponCodes } = this.carts(cartId).snapshot();
    const coupons = couponCodes.map(c => this.coupons(c)).filter((c): c is Coupon => !!c);
    const breakdown = price(lines, coupons, this.clock(), userId, this.cfg); // reprecifica: o carrinho pode estar velho
    const used = coupons.filter(c => breakdown.discounts.length > 0 && !breakdown.rejected.some(r => r.code === c.code));

    const consumed: string[] = [];
    try {
      for (const c of used) {
        if (!(await this.redemptions.tryRedeem(c.code, userId, idempotencyKey))) throw new Error(`cupom esgotado: ${c.code}`);
        consumed.push(c.code);
      }
      await this.orders.createOnce(idempotencyKey, breakdown, userId); // o orderId é a chave de idempotência
      return breakdown;
    } catch (e) {
      for (const code of consumed) await this.redemptions.release(code, idempotencyKey); // compensação
      throw e;
    }
  }
}
```

`tryRedeem` num banco relacional:

```sql
-- limite global
UPDATE cupom SET usos = usos + 1 WHERE codigo = :codigo AND usos < max_usos;   -- 0 linhas afetadas = esgotado
-- idempotência e limite por usuário (restrição única no par pedido+cupom; contagem por usuário na mesma transação)
INSERT INTO uso_cupom (cupom, usuario, pedido) VALUES (:codigo, :usuario, :pedido) ON CONFLICT (cupom, pedido) DO NOTHING;
```

O `UPDATE` condicional é atômico: dois pedidos simultâneos disputam a última unidade e só um afeta uma linha. Validar o limite ao **aplicar** o cupom é só uma dica de interface; quem decide é o consumo no checkout.

Trace: carrinho com 2 livros a R$ 60,00 e 1 camiseta a R$ 40,00; cupom `LIVROS10` (10%, categoria Livros, mínimo R$ 100,00, pedido). Subtotal 160,00; elegibilidade: 160,00 ≥ 100,00. Base do desconto = 120,00 (só livros), 10% = 12,00, alocado 6,00 + 6,00 nas duas unidades; subtotal 148,00. Frete 15,00, imposto 8% sobre 148,00 = 11,84 (11,84 é exato em centavos). Total = 148,00 + 15,00 + 11,84 = 174,84.

## Extensões

- **Empilhamento configurável** (`StackingPolicy`): um de linha mais um de pedido; exclusividade entre campanhas; prioridade explícita.
- **Cupom por primeira compra ou segmento**: nova `Eligibility` que consulta o histórico do cliente (injetada), sem alterar o motor.
- **Promoções automáticas** (sem código): o mesmo `DiscountRule`, avaliado sempre e com a mesma ordem de aplicação; cuidado com a precedência sobre cupom.
- **Múltiplas moedas e impostos por item**: `Money` já carrega moeda; o imposto sai de uma estratégia por categoria e região.
- **Reserva de estoque** no checkout: segunda fase antes de cobrar, com liberação em caso de falha, no mesmo padrão de compensação do cupom.
- **Carrinho de visitante que vira carrinho do usuário** ao logar: mesclar linhas somando quantidades e mantendo o cupom válido.
- **Auditoria**: guardar o `PriceBreakdown` no pedido, para explicar o total e calcular reembolso por item usando o desconto alocado por linha.

## Erros comuns

- `float` para dinheiro, ou percentual arredondado por item de modo que a soma não fecha com o total (use `allocate`).
- `switch (cupom.tipo)` dentro de `Cart.total()`: cada tipo novo mexe na classe central.
- Aplicar o desconto depois do imposto, ou o imposto sobre o valor sem desconto, sem decidir a ordem de forma explícita.
- Total negativo por cupom fixo maior que o carrinho.
- Contar o uso do cupom ao **aplicar** (cliente que desiste consome uma unidade) ou **nunca** contar (limite sem efeito).
- Checar "ainda há usos" e incrementar em dois passos: sob concorrência o limite é ultrapassado.
- Confiar no preço guardado no carrinho sem reprecificar no checkout.
- Permitir o mesmo cupom duas vezes no mesmo carrinho.
- Criar o pedido após cobrar sem compensação para quando a criação falha.
- Empilhamento implícito (todos os cupons somam) sem política.

## Follow-ups do entrevistador

- **Como adicionar um cupom "frete grátis acima de R$ 200"?** → Nova combinação: `MinSubtotal(200)` como elegibilidade e a marca `freeShipping`; nenhuma classe existente muda além do cupom novo cadastrado.
- **Duas pessoas usam o último uso do cupom ao mesmo tempo.** → `UPDATE ... WHERE usos < max_usos` é atômico; uma afeta uma linha, a outra afeta zero e recebe "cupom esgotado".
- **O preço do produto mudou depois de entrar no carrinho.** → O carrinho guarda o preço visto pelo cliente para exibir; o checkout reprecifica e, se o total mudou, pede confirmação antes de cobrar.
- **Como lidar com "leve 3 pague 2" quando os itens têm preços diferentes?** → Ordenar as unidades por preço e dar de graça a mais barata de cada grupo, como em `BuyXGetYFree`; registra o desconto por linha para reembolso.
- **Cupom combinável com promoção?** → Decisão da `StackingPolicy`; regra explícita e testada, não efeito colateral da ordem.
- **Como testar o motor?** → É função pura: tabela de casos (percentual, fixo maior que o carrinho, mínimo não atingido, validade, categoria), propriedade "soma dos descontos por linha = desconto total" e "total ≥ 0" para entradas aleatórias.
- **O que muda com 10 milhões de carrinhos?** → O motor é stateless e escala horizontalmente; o gargalo é o contador de uso do cupom popular, que é uma linha quente: nesses casos, divida o limite em vários contadores (fatias) ou reserve cotas por região.

## Ligações com o Atlas

- [Padrões comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): Strategy para os tipos de desconto.
- [Serviços de domínio, fábricas e especificações](../../assuntos/design-de-codigo/14-servicos-de-dominio-fabricas-e-especificacoes.md): especificações combináveis de elegibilidade e o motor de preço como serviço de domínio.
- [Modelagem de dinheiro](../../assuntos/tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md): inteiros, moeda junto do valor e alocação sem perder centavo.
- [Arredondamento](../../assuntos/tempo-dinheiro-e-identificadores/07-arredondamento.md): modo de arredondamento explícito em percentuais.
- [Controle otimista e pessimista](../../assuntos/concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md): `UPDATE` condicional para o limite de usos.
- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): `placeOrder` repetido não cria dois pedidos nem consome o cupom duas vezes.
- [Núcleo funcional, casca imperativa](../../assuntos/design-de-codigo/08-paradigma-funcional-e-imutabilidade/05-nucleo-funcional-e-casca-imperativa.md): `PricingEngine` puro cercado por serviços com efeito colateral.
- [Catálogo, preços e entitlements](../../assuntos/componentes-comuns-de-produto/19-catalogo-precos-e-entitlements.md): de onde vem o preço de tabela e como promoções se relacionam com ele.

## Referências

**Livros**
- Martin Fowler, *Patterns of Enterprise Application Architecture*, padrão Money — https://martinfowler.com/eaaCatalog/money.html — embasa: dinheiro como classe própria com moeda e arredondamento tratados num lugar só. A alocação por maior resto (`allocate`) é desenho meu, não consta nesta página.

**Blogs**
- TechInterview.org, "LLD: Shopping Cart & Checkout" — https://techinterview.org/lld-shopping-cart-checkout/ — embasa: entidades (produto, cupom, item, carrinho), valores em centavos, desconto fixo limitado ao subtotal, ordem subtotal → desconto → imposto, e os defeitos típicos (cupom não aplicado no checkout, contador de uso nunca incrementado, falha após cobrança sem estorno).
- The Lazy Coder, "Most Frequently Asked Low-Level Design Interview Questions" — https://dev.to/the_lazy_coder/most-frequently-asked-low-level-design-interview-questions-for-software-engineers-3p40 — embasa: escopo da pergunta (itens, preços, atualização de carrinho, fluxo de checkout).
- Nishchal Nishant, "LLD Problems" — https://nishchalnishant.gitbook.io/system-design/lld-problems/problems — embasa: o "Coupon System" listado com Composite de regras e Chain of Responsibility para validação em cadeia.

**Sites/guias de referência**
- Refactoring.Guru, "Strategy" — https://refactoring.guru/design-patterns/strategy — embasa: Strategy para variantes de um algoritmo no lugar de condicional extenso e o aviso de excesso quando as variantes são poucas.
- Hello Interview, "Low-Level Design: Delivery" — https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery — embasa: método da entrevista (requisitos, entidades, classes, implementação, extensibilidade) e dono do estado.
