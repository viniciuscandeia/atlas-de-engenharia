---
categoria: orientacao-a-objetos
slug: maquina-de-venda
titulo: "Projete uma máquina de venda automática"
dificuldade: junior
frequencia: alta
atlas: [concorrencia-e-estado/14-maquinas-de-estado-explicitas, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/12-entidades-e-objetos-de-valor, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, design-de-codigo/06-principios-solid/05-inversao-de-dependencia, design-de-codigo/10-padroes-de-projeto-gof/08-instancia-unica-global-e-alternativas, concorrencia-e-estado/02-condicoes-de-corrida]
---

# Projete uma máquina de venda automática

## Pergunta

Projete as classes de uma máquina de venda automática: o cliente insere moedas, escolhe um produto, a máquina libera o item e devolve o troco. É a pergunta júnior mais comum de orientação a objetos porque é pequena, tem uma máquina de estados óbvia e esconde duas armadilhas que separam respostas medianas de boas: **troco com estoque limitado de moedas** e **o que fazer quando a liberação do produto falha**.

## Requisitos

**Funcionais**
- Vários produtos, cada um em um escaninho (slot) com código, preço e quantidade.
- Aceita moedas de valores fixos (5, 10, 25, 50 e 100 centavos). Cédulas ficam como extensão.
- O cliente escolhe um slot; se o saldo cobre o preço, a máquina libera o item e devolve o troco.
- Cancelar devolve exatamente o que foi inserido.
- Tratar: saldo insuficiente, produto esgotado, slot inexistente, **troco impossível** com as moedas disponíveis.
- Operador: reabastecer produtos, repor moedas, recolher o dinheiro.

**Não funcionais**
- Nunca cobrar sem entregar, nem entregar sem cobrar: a venda é tudo ou nada.
- Dinheiro em inteiro (centavos), sem ponto flutuante.
- Fácil de testar sem o hardware (motor, devolvedor de moedas).

**Fora de escopo**: pagamento por cartão ou NFC (extensão), telemetria de rede, preços dinâmicos.

Premissa de concorrência: uma máquina física atende **um cliente por vez**. Concorrência real só existe entre o cliente e o operador (ou o sistema de telemetria), e basta serializar as operações da máquina com uma trava única.

## Entidades e responsabilidades

| Entidade | Responsabilidade |
|---|---|
| `Coin` (enum) | Denominações aceitas, com valor em centavos (objeto de valor) |
| `Product` / `Slot` | Produto (nome, preço) e a posição física (código, quantidade) |
| `Inventory` | Achar slots por código |
| `CoinStock` | Contagem de moedas por denominação; soma, subtração, total |
| `ChangeMaker` | Decidir **quais moedas** formam um troco, dado o estoque (estratégia) |
| `Hardware` (porta) | `release(slot)` e `returnCoins(...)`: a fronteira com o mundo físico |
| `VendingState` | Comportamento permitido em cada estado (`IDLE`, `HAS_MONEY`, `OUT_OF_SERVICE`) |
| `VendingMachine` | Contexto: guarda o estado atual, o saldo inserido e o cofre; executa a venda como transação |

## Diagrama de classes

```mermaid
classDiagram
    class VendingMachine {
        -VendingState state
        -CoinStock cashBox
        -CoinStock inserted
        +insertCoin(Coin)
        +select(String slotCode)
        +cancel()
        +restock(String slotCode, int qty)
    }
    class VendingState {
        <<interface>>
        +insertCoin(VendingMachine, Coin)
        +select(VendingMachine, String)
        +cancel(VendingMachine)
    }
    class IdleState
    class HasMoneyState
    class OutOfServiceState
    class Inventory {
        +find(String code) Optional~Slot~
    }
    class Slot {
        -String code
        -Product product
        -int quantity
    }
    class Product {
        <<record>>
        String name
        int priceCents
    }
    class Coin {
        <<enumeration>>
        C5
        C10
        C25
        C50
        C100
    }
    class CoinStock {
        +plus(CoinStock) CoinStock
        +minus(Map) CoinStock
        +totalCents() int
    }
    class ChangeMaker {
        <<interface>>
        +make(int amount, CoinStock available) Optional~Map~
    }
    class BacktrackingChangeMaker
    class Hardware {
        <<interface>>
        +release(String slotCode) boolean
        +returnCoins(Map coins)
    }
    VendingMachine --> VendingState
    VendingState <|.. IdleState
    VendingState <|.. HasMoneyState
    VendingState <|.. OutOfServiceState
    VendingMachine o-- Inventory
    Inventory o-- Slot
    Slot --> Product
    VendingMachine o-- CoinStock
    VendingMachine --> ChangeMaker
    ChangeMaker <|.. BacktrackingChangeMaker
    VendingMachine --> Hardware
    CoinStock ..> Coin
```

## Padrões aplicados

- **State** → `VendingState` com `IdleState`, `HasMoneyState` e `OutOfServiceState`. Cada operação (`insertCoin`, `select`, `cancel`) é válida só em certos estados; a interface rejeita por padrão e cada estado sobrescreve o que aceita. Isso elimina os `if (state == ...)` espalhados e deixa as transições visíveis. Com três estados que já têm regras distintas e uma lista que tende a crescer, o padrão se paga; com dois, um enum bastaria.
- **Strategy** → `ChangeMaker`. O algoritmo de troco é o que muda (guloso, programação dinâmica, "preferir moedas grandes") e fica fora da máquina. Os estados não conhecem o algoritmo.
- **Objeto de valor** → `Coin` e `Product` são imutáveis; igualdade pelo valor.
- **Porta/adaptador (inversão de dependência)** → `Hardware` esconde motor e devolvedor de moedas; no teste, um *fake* registra chamadas e simula falhas.
- **Singleton, deliberadamente não usado.** Uma máquina por processo é um fato de implantação, não uma regra do domínio. O Singleton esconderia dependências e quebraria testes que precisam de várias máquinas (uma com estoque vazio, outra com moedas contadas). Uso instância comum, injetada.
- **Estado `DISPENSING` omitido.** Se a liberação fosse assíncrona haveria um estado de "dispensando"; aqui `release` é síncrono, e a venda inteira acontece dentro de uma operação serializada. Estado que nunca é observável fora da operação é só ruído.

## Solução recomendada

**Decisão**: máquina de estados com State; a venda é uma **transação em três passos** (planejar troco → liberar produto → confirmar contabilidade), de modo que qualquer falha antes da confirmação devolve o dinheiro e não altera estoque nem cofre; o troco usa **busca com retrocesso sobre o estoque real de moedas**, não um guloso cego.

Por que não guloso? Com moedas de 25, 10 e 5 e estoque ilimitado o guloso funciona. Com **estoque limitado** falha: troco de 30 com uma moeda de 25 e três de 10; o guloso toma a de 25, sobram 5, não há moeda de 5 e ele declara "impossível", embora 10+10+10 exista. A busca com retrocesso testa a maior moeda primeiro e volta atrás quando necessário; encontra solução sempre que existir (o espaço é minúsculo: poucas denominações e contagens pequenas).

Outra decisão: o troco é planejado sobre **cofre + moedas inseridas** (quem paga 100 por um item de 65 recebe o troco de moedas que clientes anteriores deixaram no cofre ou das que ele próprio inseriu, e isso precisa ser considerado). Se a máquina não tem como fazer o troco, a venda é recusada **antes** de liberar o produto, com a mensagem de "só troco exato", e o cliente pode escolher outra coisa ou cancelar.

```java
enum Coin {
    C5(5), C10(10), C25(25), C50(50), C100(100);
    final int cents;
    Coin(int cents) { this.cents = cents; }
}

record Product(String name, int priceCents) {}

final class Slot {
    final String code;
    final Product product;
    private int quantity;
    Slot(String code, Product product, int quantity) { this.code = code; this.product = product; this.quantity = quantity; }
    boolean isEmpty() { return quantity == 0; }
    void take() { if (quantity == 0) throw new IllegalStateException("esgotado"); quantity--; }
    void refill(int qty) { if (qty <= 0) throw new IllegalArgumentException(); quantity += qty; }
}

final class Inventory {
    private final Map<String, Slot> slots;
    Inventory(Collection<Slot> all) { this.slots = all.stream().collect(Collectors.toMap(s -> s.code, s -> s)); }
    Optional<Slot> find(String code) { return Optional.ofNullable(slots.get(code)); }
}

final class CoinStock {
    private final EnumMap<Coin, Integer> counts = new EnumMap<>(Coin.class);

    int count(Coin c) { return counts.getOrDefault(c, 0); }
    void add(Coin c) { counts.merge(c, 1, Integer::sum); }
    int totalCents() { return counts.entrySet().stream().mapToInt(e -> e.getKey().cents * e.getValue()).sum(); }

    CoinStock plus(CoinStock other) {
        CoinStock r = new CoinStock();
        for (Coin c : Coin.values()) r.counts.put(c, count(c) + other.count(c));
        return r;
    }
    CoinStock minus(Map<Coin, Integer> coins) {
        CoinStock r = new CoinStock();
        for (Coin c : Coin.values()) r.counts.put(c, count(c) - coins.getOrDefault(c, 0)); // nunca negativo: o plano respeitou o estoque
        return r;
    }
    Map<Coin, Integer> asMap() { return new EnumMap<>(counts); }
}

interface ChangeMaker {
    Optional<Map<Coin, Integer>> make(int amountCents, CoinStock available);
}

final class BacktrackingChangeMaker implements ChangeMaker {
    private static final Coin[] DESC = { Coin.C100, Coin.C50, Coin.C25, Coin.C10, Coin.C5 };

    public Optional<Map<Coin, Integer>> make(int amount, CoinStock available) {
        EnumMap<Coin, Integer> plan = new EnumMap<>(Coin.class);
        return search(0, amount, available, plan) ? Optional.of(plan) : Optional.empty();
    }

    private boolean search(int i, int remaining, CoinStock stock, EnumMap<Coin, Integer> plan) {
        if (remaining == 0) return true;
        if (i == DESC.length) return false;
        Coin c = DESC[i];
        int max = Math.min(remaining / c.cents, stock.count(c));
        for (int n = max; n >= 0; n--) {          // maior quantidade da moeda grande primeiro; recua se não fechar
            plan.put(c, n);
            if (search(i + 1, remaining - n * c.cents, stock, plan)) return true;
        }
        plan.remove(c);
        return false;
    }
}

interface Hardware {
    boolean release(String slotCode);              // false: o motor travou
    void returnCoins(Map<Coin, Integer> coins);
}

class VendingException extends RuntimeException { VendingException(String m) { super(m); } }

interface VendingState {
    default void insertCoin(VendingMachine m, Coin c) { throw new VendingException("operação inválida neste estado"); }
    default void select(VendingMachine m, String slotCode) { throw new VendingException("operação inválida neste estado"); }
    default void cancel(VendingMachine m) { throw new VendingException("operação inválida neste estado"); }
}

final class IdleState implements VendingState {
    public void insertCoin(VendingMachine m, Coin c) { m.accept(c); m.setState(new HasMoneyState()); }
    public void select(VendingMachine m, String slotCode) { throw new VendingException("insira moedas primeiro"); }
    public void cancel(VendingMachine m) { /* nada a devolver */ }
}

final class HasMoneyState implements VendingState {
    public void insertCoin(VendingMachine m, Coin c) { m.accept(c); }
    public void select(VendingMachine m, String slotCode) {
        m.sell(slotCode);                           // lança se não puder; o estado só muda no sucesso
        m.setState(new IdleState());
    }
    public void cancel(VendingMachine m) { m.refundAll(); m.setState(new IdleState()); }
}

final class OutOfServiceState implements VendingState { /* todas as operações do cliente rejeitadas */ }

final class VendingMachine {
    private final Inventory inventory;
    private final ChangeMaker changeMaker;
    private final Hardware hardware;
    private CoinStock cashBox;
    private CoinStock inserted = new CoinStock();
    private VendingState state = new IdleState();

    VendingMachine(Inventory inventory, CoinStock initialCash, ChangeMaker changeMaker, Hardware hardware) {
        this.inventory = inventory; this.cashBox = initialCash; this.changeMaker = changeMaker; this.hardware = hardware;
    }

    // Operações do cliente: serializadas pela trava da instância (um cliente por vez).
    public synchronized void insertCoin(Coin c) { state.insertCoin(this, c); }
    public synchronized void select(String slotCode) { state.select(this, slotCode); }
    public synchronized void cancel() { state.cancel(this); }

    public synchronized void restock(String slotCode, int qty) {
        requireIdle();
        inventory.find(slotCode).orElseThrow(() -> new VendingException("slot inexistente")).refill(qty);
    }

    // --- chamadas internas dos estados ---
    void accept(Coin c) { inserted.add(c); }
    void setState(VendingState s) { state = s; }

    void sell(String slotCode) {
        Slot slot = inventory.find(slotCode).orElseThrow(() -> new VendingException("slot inexistente"));
        if (slot.isEmpty()) throw new VendingException("produto esgotado");
        int price = slot.product.priceCents();
        if (inserted.totalCents() < price) throw new VendingException("saldo insuficiente: faltam " + (price - inserted.totalCents()) + " centavos");

        CoinStock pool = cashBox.plus(inserted);                     // 1. planejar o troco sem tocar em nada
        Map<Coin, Integer> change = changeMaker.make(inserted.totalCents() - price, pool)
                .orElseThrow(() -> new VendingException("sem troco: pague exato ou cancele"));

        if (!hardware.release(slotCode)) {                          // 2. liberar; se falhar, devolve tudo
            refundAll();
            setState(new IdleState());                              // saldo zerado: volta a ocioso
            throw new VendingException("falha ao liberar o produto; valor devolvido");
        }
        slot.take();                                                // 3. confirmar: estoque, cofre e troco
        cashBox = pool.minus(change);
        inserted = new CoinStock();
        hardware.returnCoins(change);
    }

    void refundAll() {
        hardware.returnCoins(inserted.asMap());
        inserted = new CoinStock();
    }

    private void requireIdle() {
        if (!(state instanceof IdleState)) throw new VendingException("operação só com a máquina ociosa");
    }
}
```

**Percurso**: produto `A1` custa 65; o cofre tem `{C10:1, C5:0, ...}`. O cliente insere `C25, C25, C25` (75): `IdleState` aceita a primeira e vira `HasMoneyState`. Em `select("A1")`, `pool = cofre + {C25:3}`; o troco a fazer é 10 e há uma `C10` no cofre, então o plano é `{C10:1}`. O motor libera, o estoque cai de 1, o cofre fica com as três moedas de 25 e sem a de 10, `returnCoins({C10:1})` entrega o troco e o estado volta a `IDLE`. Se o motor travar, `refundAll()` devolve as três moedas de 25 e nada mais foi alterado.

## Extensões

- **Cédulas e cartão**: um `PaymentMethod` (estratégia) com `CashPayment` e `CardPayment`. Cartão elimina troco: autoriza o valor exato antes de liberar e estorna se `release` falhar.
- **Estado de "só troco exato"**: ao detectar que o cofre não consegue formar trocos pequenos, a máquina entra em `ExactChangeOnlyState` e avisa no display antes de aceitar dinheiro, em vez de descobrir no `select`.
- **Tempo limite**: se o cliente não escolhe em 60 s, devolve o saldo. Um agendador injetado (relógio como dependência) chama `cancel()`.
- **Observer**: display, telemetria e alerta de estoque baixo escutam eventos da máquina.
- **Preços e promoções**: `PricingPolicy` por slot ou horário.
- **Múltiplos itens por compra**: o saldo permanece em `HasMoneyState` depois de cada venda, até "terminar" ou cancelar; o troco só é devolvido no fim.
- **Persistência**: contabilidade e estoque gravados a cada venda para sobreviver a queda de energia, com a regra de que a gravação vem *antes* da liberação do troco.
- **Concorrência de verdade**: várias máquinas virtuais no mesmo processo (ou um serviço de telemetria que reabastece) continuam seguros porque cada instância serializa tudo com uma trava só. Um mapa concorrente no estoque é desnecessário quando a máquina inteira já é serializada.

## Erros comuns

- Condicionais de estado espalhadas pela classe principal (`if (hasMoney && !dispensing ...)`) em vez de State.
- Troco guloso sem checar estoque: devolve o que não tem ou recusa o que daria.
- Calcular o troco **depois** de liberar o produto: se for impossível, o produto já saiu.
- `double` para dinheiro. Use inteiro em centavos.
- Não tratar falha de hardware: o motor trava depois de a máquina ter aceitado o dinheiro.
- Mudar estoque e cofre antes de ter certeza da venda, sem poder desfazer.
- Singleton para a máquina "porque só tem uma": acopla o código a um global e impede testes com vários cenários.
- Permitir reabastecer no meio de uma compra e corromper o saldo.
- Esquecer o cancelamento, que tem de devolver exatamente as moedas inseridas e não o valor equivalente em outras moedas.
- Um `DISPENSING` que ninguém consegue observar, só para "ter mais um estado".

## Follow-ups do entrevistador

- **E se o troco não puder ser feito?** → A venda é recusada antes de liberar o produto; a máquina fica em `HAS_MONEY` pedindo valor exato ou cancelamento. Em produção, um estado "só troco exato" avisa antes.
- **E se o produto trava no meio da liberação?** → `release` devolve `false`; a máquina devolve o que foi inserido e não mexe em estoque nem cofre. Se o hardware cair depois de o produto sair mas antes de confirmar, é uma falha entre dois mundos físicos: registro a venda como pendente para o operador reconciliar.
- **Guloso ou programação dinâmica para o troco?** → Guloso funciona em sistemas de moedas "canônicos" (como 5, 10, 25, 50, 100) **com estoque ilimitado**. Com estoque limitado, falha. Uso busca com retrocesso (correta e pequena aqui); se o número de denominações ou o valor crescessem muito, passaria para programação dinâmica com limite de contagem.
- **Como adicionar cartão?** → Nova implementação de `PaymentMethod`; a máquina passa a depender da interface. O estado `HAS_MONEY` vira "tem crédito autorizado".
- **E se duas threads chamarem `insertCoin` e `select` ao mesmo tempo?** → Operações da máquina são `synchronized`; as duas vão em série. Para um cliente por vez isso é o suficiente.
- **Por que State e não um enum com `switch`?** → Com poucos estados fixos o enum seria aceitável. Escolhi State porque cada estado tem regras distintas para três operações e a lista tende a crescer (só troco exato, manutenção); o padrão evita `switch` duplicado em cada método.

## Ligações com o Atlas

- [Máquinas de estado explícitas](../../assuntos/concorrencia-e-estado/14-maquinas-de-estado-explicitas.md): transições explícitas e estados impossíveis.
- [Comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): State para o ciclo da compra e Strategy para o troco.
- [Entidades e objetos de valor](../../assuntos/design-de-codigo/12-entidades-e-objetos-de-valor.md): `Coin` e `Product` como valores imutáveis.
- [Modelagem de dinheiro](../../assuntos/tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md): por que centavos inteiros e como tratar troco.
- [Inversão de dependência](../../assuntos/design-de-codigo/06-principios-solid/05-inversao-de-dependencia.md): `Hardware` e `ChangeMaker` como interfaces injetadas.
- [Instância única, global e alternativas](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/08-instancia-unica-global-e-alternativas.md): por que não usei Singleton para a máquina.
- [Condições de corrida](../../assuntos/concorrencia-e-estado/02-condicoes-de-corrida.md): o que a serialização das operações evita entre cliente e operador.

## Referências

**Blogs**
- Techinterview.org, "Low-Level Design: Vending Machine (OOP Interview)" — https://www.techinterview.org/post/3233463855/lld-vending-machine/ — embasa: fluxo de estados (ocioso, com dinheiro, produto selecionado, dispensa), troco guloso com restauração e o contraexemplo de moedas [1, 3, 4] para troco 6, e as extensões (estado de só troco exato, Strategy do troco, Facade). Não resolve o caso de falha de hardware, que tratei por conta própria.

**Sites/guias de referência**
- Ashish Pratap Singh, *awesome-low-level-design*, "Design a Vending Machine" — https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/vending-machine.md — embasa: requisitos (produtos, moedas e notas, troco, estoque, exceções) e o uso do padrão State; a página usa também Singleton e mapa concorrente, escolhas que não adotei.
- Nishchal Nishant, *System Design*, "LLD Problems" — https://nishchalnishant.gitbook.io/system-design/lld-problems/problems — embasa: classificação da pergunta (nível de prioridade, State e máquina de estados explícita, manuseio de dinheiro como tema central).
- Refactoring.Guru, "State" — https://refactoring.guru/design-patterns/state — embasa: State como alternativa a condicionais por estado e a ressalva de que é exagero para máquinas com poucos estados; também a relação com Strategy.
- Hello Interview, "Low-Level Design: Delivery" — https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery — embasa: roteiro de resposta (requisitos, entidades, classes, implementação, extensões) e a advertência de usar padrão só quando se paga.

**Livros**
- Martin Fowler, *Patterns of Enterprise Application Architecture*, padrão "Money" (página de catálogo) — https://martinfowler.com/eaaCatalog/money.html — embasa: dinheiro não é tipo primitivo e precisa de uma representação própria (moeda e arredondamento); a página só resume a ideia, o desenvolvimento está no capítulo 18 do livro. A escolha de centavos inteiros é minha.
