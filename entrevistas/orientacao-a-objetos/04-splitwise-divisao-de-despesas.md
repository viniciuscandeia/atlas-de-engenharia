---
categoria: orientacao-a-objetos
slug: splitwise-divisao-de-despesas
titulo: "Projete um sistema de divisão de despesas (Splitwise)"
dificuldade: senior
frequencia: alta
atlas: [tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, tempo-dinheiro-e-identificadores/07-arredondamento, tempo-dinheiro-e-identificadores/09-multiplas-moedas-e-cambio, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/12-entidades-e-objetos-de-valor, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, apis-e-contratos/12-idempotency-keys, design-de-codigo/19-unidade-de-trabalho-e-fronteira-transacional]
---

# Projete um sistema de divisão de despesas (Splitwise)

## Pergunta

Projete as classes de um aplicativo para dividir despesas entre amigos: alguém paga uma conta e a divide entre os participantes (em partes iguais, por valores exatos ou por percentuais); o sistema mostra quem deve quanto a quem, permite registrar pagamentos e sugere uma forma enxuta de quitar tudo. Em nível sênior a conversa deixa de ser "quais são as classes" e vira três decisões: **como representar dinheiro e distribuir o centavo que sobra**, **o que é fonte de verdade (histórico ou saldo)** e **como simplificar dívidas sem prometer o que é computacionalmente difícil**.

## Requisitos

**Funcionais**
- Usuários e grupos (um usuário pode estar em vários grupos).
- Adicionar despesa: quem pagou, valor total, descrição, participantes e o método de divisão: **igual**, **valores exatos**, **percentuais** (e, como extensão natural, **partes/pesos**).
- Saldo entre pares ("Ana deve 30,00 a Bruno") e saldo líquido por pessoa no grupo.
- Registrar acerto (pagamento de uma dívida, total ou parcial).
- Sugerir o acerto com poucos pagamentos ("simplificar dívidas").
- Histórico de despesas e acertos do grupo.

**Não funcionais**
- **Exatidão**: a soma das partes de uma despesa é sempre igual ao total; a soma dos saldos líquidos de um grupo é sempre zero. Sem ponto flutuante.
- Operações sobre o mesmo grupo não podem corromper saldo sob concorrência.
- Reenvio da mesma requisição (rede ruim) não pode duplicar uma despesa.
- Histórico auditável: ninguém "edita" um saldo, só adiciona lançamentos.

**Fora de escopo**: contas bancárias reais, notificações, anexos de recibo, divisão por itens de uma nota. Moedas múltiplas ficam como extensão (premissa: um grupo tem uma moeda).

## Entidades e responsabilidades

| Entidade | Responsabilidade |
|---|---|
| `UserId`, `User` | Identidade; o usuário não guarda saldo |
| `Group` | Membros, histórico de despesas e acertos, saldos; **fronteira de consistência**: todas as mudanças de um grupo são serializadas |
| `Expense` | Lançamento imutável: id, pagador, total em centavos, descrição, **partes já calculadas** por participante |
| `SplitStrategy` | Transformar `(total, participantes, entrada)` em `Map<UserId, centavos>` que soma exatamente o total |
| `Allocation` | Utilitário puro que distribui um total por pesos sem perder centavo (maior resto) |
| `BalanceBook` | Saldo entre pares, sempre líquido (compensa dívidas opostas); deriva o saldo líquido por pessoa |
| `Settlement` | Lançamento imutável de pagamento entre dois usuários |
| `DebtSimplifier` | Propor transferências para quitar os saldos líquidos (estratégia) |
| `ExpenseService` | Casos de uso: adicionar despesa, registrar acerto, consultar saldos; dono do bloqueio por grupo e da idempotência |

Decisão central: o que se **armazena** é o histórico imutável (despesas e acertos); o saldo pareado é um **derivado mantido incrementalmente** e reconstruível a partir do histórico; e a "simplificação" é uma **sugestão calculada na hora**, que nunca reescreve o histórico. Quem reescreve dívidas perde a rastreabilidade ("por que eu devo 12 ao Carlos se nunca comprei nada com ele?").

## Diagrama de classes

```mermaid
classDiagram
    class ExpenseService {
        +addExpense(requestId, groupId, payer, totalCents, desc, SplitStrategy)
        +settle(groupId, from, to, cents)
        +balances(groupId) Map
        +suggestSettlement(groupId) List~Transfer~
    }
    class Group {
        -Set~UserId~ members
        -List~Expense~ expenses
        -List~Settlement~ settlements
        -BalanceBook book
        -Set~String~ processedRequests
    }
    class Expense {
        <<record>>
        String id
        UserId payer
        long totalCents
        Map shares
    }
    class Settlement {
        <<record>>
        UserId from
        UserId to
        long cents
    }
    class SplitStrategy {
        <<interface>>
        +split(long total, List~UserId~ participants) Map
    }
    class EqualSplit
    class PercentSplit
    class ExactSplit
    class SharesSplit
    class Allocation {
        <<utility>>
        +byWeights(long total, long[] weights) long[]
    }
    class BalanceBook {
        +addDebt(UserId debtor, UserId creditor, long cents)
        +owed(UserId a, UserId b) long
        +net() Map~UserId, Long~
    }
    class DebtSimplifier {
        <<interface>>
        +simplify(Map net) List~Transfer~
    }
    class GreedyDebtSimplifier
    ExpenseService --> Group
    Group *-- Expense
    Group *-- Settlement
    Group *-- BalanceBook
    ExpenseService ..> SplitStrategy
    SplitStrategy <|.. EqualSplit
    SplitStrategy <|.. PercentSplit
    SplitStrategy <|.. ExactSplit
    SplitStrategy <|.. SharesSplit
    EqualSplit ..> Allocation
    PercentSplit ..> Allocation
    SharesSplit ..> Allocation
    ExpenseService --> DebtSimplifier
    DebtSimplifier <|.. GreedyDebtSimplifier
```

## Padrões aplicados

- **Strategy** → `SplitStrategy` (igual, percentual, exato, partes). O método de divisão é o eixo de variação do domínio e o entrevistador vai pedir um quarto método. Cada estratégia é independente e devolve um mapa que **soma exatamente o total**; `Group` e `BalanceBook` não sabem qual foi usada. Se o seu idioma tiver funções de primeira classe, o `SplitStrategy` pode ser uma função; mantive a interface porque as variantes validam entradas distintas.
- **Strategy** (de novo) → `DebtSimplifier`, para que o algoritmo guloso possa ser trocado por outro sem tocar no serviço.
- **Objeto de valor** → dinheiro como `long` em centavos (unidade mínima) nas fronteiras e `UserId` tipado. Fowler descreve o padrão *Money* para evitar dinheiro como primitivo solto; aqui uso o mínimo que sustenta a regra (inteiros em centavos, moeda única por grupo). A moeda por valor entra com multimoeda.
- **Livro-razão (lançamentos imutáveis) + visão derivada** → `Expense` e `Settlement` nunca mudam; `BalanceBook` é derivado. É a mesma ideia de um razão contábil em escala de brinquedo.
- **Agregado / fronteira de consistência** → `Group` é o agregado: toda mudança de saldo passa por ele, sob uma trava por grupo. Grupos diferentes não competem.
- **Idempotência** → `addExpense` recebe um `requestId` do cliente; repetir não duplica.
- **Alternativa descartada**: `User` com um mapa de saldos ("`User.balances: Map<User, Double>`"). Espalha o estado, duplica cada dívida em duas entradas que precisam permanecer simétricas, mistura saldo de grupos diferentes e convida ao `double`.

## Solução recomendada

**Decisão**: dinheiro em **centavos inteiros**; divisão por `SplitStrategy` com **maior resto** para distribuir centavos, garantindo `soma(partes) == total` por construção; saldos pareados em `BalanceBook` (compensados) dentro do agregado `Group`, protegido por **uma trava por grupo** e **idempotência por `requestId`**; simplificação por **estratégia gulosa sobre saldos líquidos**, apresentada como sugestão.

### Dinheiro e o centavo que sobra

R$ 100,00 divididos entre três pessoas não dão 33,333...; dão 3333 + 3333 + 3333 = 9999 centavos, **um centavo perdido**. Com `double`, o erro é pior (0,1 + 0,2 ≠ 0,3). A regra é: a soma das partes é o total, sempre. O método do **maior resto** (largest remainder): calcula `piso(total × peso / somaPesos)` para cada um, depois entrega o centavo que falta, um por um, para quem tem os maiores restos (empate: ordem estável, por exemplo por id). É determinístico, não depende de quem pagou e serve igual para divisão igual (pesos 1), percentual (pesos em pontos-base, 10000 = 100%) e partes. Esta é uma escolha de projeto minha; o Fowler registra que o arredondamento de dinheiro faz perder centavos e que isso pede um tratamento explícito.

```java
record UserId(String value) {}

record Expense(String id, UserId payer, long totalCents, String description, Map<UserId, Long> shares) {
    Expense {
        long sum = shares.values().stream().mapToLong(Long::longValue).sum();
        if (totalCents <= 0 || sum != totalCents) throw new IllegalArgumentException("partes não somam o total");
        shares = Map.copyOf(shares);
    }
}

record Settlement(UserId from, UserId to, long cents) {
    Settlement { if (cents <= 0 || from.equals(to)) throw new IllegalArgumentException(); }
}

record Transfer(UserId from, UserId to, long cents) {}

final class Allocation {
    private Allocation() {}

    /** Distribui total proporcionalmente aos pesos; a soma do resultado é exatamente total. */
    static long[] byWeights(long total, long[] weights) {
        long sumW = Arrays.stream(weights).sum();
        if (sumW <= 0) throw new IllegalArgumentException("pesos inválidos");
        int n = weights.length;
        long[] out = new long[n], rest = new long[n];
        long given = 0;
        for (int i = 0; i < n; i++) {
            long num = Math.multiplyExact(total, weights[i]);   // estoura de forma explícita, não silenciosa
            out[i] = num / sumW;
            rest[i] = num % sumW;
            given += out[i];
        }
        Integer[] order = IntStream.range(0, n).boxed().toArray(Integer[]::new);
        Arrays.sort(order, Comparator.<Integer>comparingLong(i -> -rest[i]).thenComparingInt(i -> i));
        for (int k = 0; k < total - given; k++) out[order[k]]++;
        return out;
    }

    static Map<UserId, Long> zip(List<UserId> users, long[] amounts) {
        Map<UserId, Long> m = new LinkedHashMap<>();
        for (int i = 0; i < users.size(); i++) m.put(users.get(i), amounts[i]);
        return m;
    }
}

interface SplitStrategy {
    /** Devolve a parte de cada participante, em centavos, somando exatamente o total. */
    Map<UserId, Long> split(long totalCents, List<UserId> participants);
}

final class EqualSplit implements SplitStrategy {
    public Map<UserId, Long> split(long total, List<UserId> p) {
        long[] w = new long[p.size()];
        Arrays.fill(w, 1);
        return Allocation.zip(p, Allocation.byWeights(total, w));
    }
}

final class PercentSplit implements SplitStrategy {
    private final Map<UserId, Integer> basisPoints;   // 10000 = 100,00%
    PercentSplit(Map<UserId, Integer> basisPoints) {
        if (basisPoints.values().stream().mapToInt(Integer::intValue).sum() != 10_000)
            throw new IllegalArgumentException("percentuais devem somar 100%");
        this.basisPoints = Map.copyOf(basisPoints);
    }
    public Map<UserId, Long> split(long total, List<UserId> p) {
        if (!new HashSet<>(p).equals(basisPoints.keySet())) throw new IllegalArgumentException("participantes divergentes");
        long[] w = p.stream().mapToLong(u -> basisPoints.getOrDefault(u, 0)).toArray();
        return Allocation.zip(p, Allocation.byWeights(total, w));
    }
}

final class ExactSplit implements SplitStrategy {
    private final Map<UserId, Long> exact;
    ExactSplit(Map<UserId, Long> exact) { this.exact = Map.copyOf(exact); }
    public Map<UserId, Long> split(long total, List<UserId> p) {
        if (!new HashSet<>(p).equals(exact.keySet())) throw new IllegalArgumentException("participantes divergentes");
        if (exact.values().stream().mapToLong(Long::longValue).sum() != total) throw new IllegalArgumentException("valores não somam o total");
        return exact;
    }
}
// SharesSplit: igual a PercentSplit, com pesos livres (ex.: 2 partes para Ana, 1 para Bruno).
```

### Saldos: pareados e compensados

O `BalanceBook` guarda **um único número por par**, com sinal, em vez de duas dívidas opostas: se Ana deve 30 a Bruno e depois Bruno deve 10 a Ana, o registro é "Ana deve 20 a Bruno". Isso torna impossível ter A devendo a B e B devendo a A ao mesmo tempo.

```java
final class BalanceBook {
    private record Pair(UserId lo, UserId hi) {
        static Pair of(UserId a, UserId b) { return a.value().compareTo(b.value()) <= 0 ? new Pair(a, b) : new Pair(b, a); }
    }
    private final Map<Pair, Long> loOwesHi = new HashMap<>();

    void addDebt(UserId debtor, UserId creditor, long cents) {
        if (debtor.equals(creditor) || cents == 0) return;
        Pair p = Pair.of(debtor, creditor);
        loOwesHi.merge(p, debtor.equals(p.lo()) ? cents : -cents, Long::sum);
    }

    /** Quanto a deve a b; negativo significa que b deve a a. */
    long owed(UserId a, UserId b) {
        Pair p = Pair.of(a, b);
        long v = loOwesHi.getOrDefault(p, 0L);
        return a.equals(p.lo()) ? v : -v;
    }

    /** Saldo líquido por pessoa: positivo = a receber, negativo = a pagar. A soma é sempre zero. */
    Map<UserId, Long> net() {
        Map<UserId, Long> net = new HashMap<>();
        loOwesHi.forEach((p, v) -> {
            net.merge(p.lo(), -v, Long::sum);
            net.merge(p.hi(), v, Long::sum);
        });
        return net;
    }
}
```

### Grupo e serviço (consistência e idempotência)

```java
final class Group {
    final String id;
    final Set<UserId> members;
    final List<Expense> expenses = new ArrayList<>();
    final List<Settlement> settlements = new ArrayList<>();
    final BalanceBook book = new BalanceBook();
    final Set<String> processedRequests = new HashSet<>();
    final ReentrantLock lock = new ReentrantLock();
    Group(String id, Set<UserId> members) { this.id = id; this.members = Set.copyOf(members); }
}

final class ExpenseService {
    private final Map<String, Group> groups;            // em produção: repositório
    private final DebtSimplifier simplifier;
    ExpenseService(Map<String, Group> groups, DebtSimplifier simplifier) { this.groups = groups; this.simplifier = simplifier; }

    void addExpense(String requestId, String groupId, UserId payer, long totalCents,
                    String description, List<UserId> participants, SplitStrategy strategy) {
        Group g = group(groupId);
        g.lock.lock();
        try {
            if (!g.processedRequests.add(requestId)) return;             // reenvio: já aplicado, resposta igual
            if (!g.members.contains(payer) || !g.members.containsAll(participants))
                throw new IllegalArgumentException("todos devem ser membros do grupo");
            Map<UserId, Long> shares = strategy.split(totalCents, participants);
            Expense e = new Expense(requestId, payer, totalCents, description, shares);   // valida a soma
            g.expenses.add(e);
            shares.forEach((user, share) -> g.book.addDebt(user, payer, share));          // o pagador "deve a si mesmo": ignorado
        } finally {
            g.lock.unlock();
        }
    }

    void settle(String requestId, String groupId, UserId from, UserId to, long cents) {
        Group g = group(groupId);
        g.lock.lock();
        try {
            if (!g.processedRequests.add(requestId)) return;
            g.settlements.add(new Settlement(from, to, cents));
            g.book.addDebt(to, from, cents);              // quem recebeu "passa a dever" o valor, anulando a dívida de quem pagou
        } finally {
            g.lock.unlock();
        }
    }

    List<Transfer> suggestSettlement(String groupId) {
        Group g = group(groupId);
        g.lock.lock();
        try { return simplifier.simplify(g.book.net()); } finally { g.lock.unlock(); }
    }

    private Group group(String id) {
        Group g = groups.get(id);
        if (g == null) throw new NoSuchElementException("grupo inexistente: " + id);
        return g;
    }
}
```

### Simplificação de dívidas

Cada pessoa tem um saldo líquido (positivo: a receber; negativo: a pagar), e a soma é zero. O guloso pega o **maior devedor** e o **maior credor**, faz o devedor pagar `min(dívida, crédito)` ao credor, e repete. Cada transferência quita pelo menos uma pessoa, então são no máximo N − 1 transferências, em O(N log N) com heaps.

```java
interface DebtSimplifier {
    List<Transfer> simplify(Map<UserId, Long> net);
}

final class GreedyDebtSimplifier implements DebtSimplifier {
    private record Bal(UserId user, long cents) {}   // cents sempre positivo: quanto deve (devedor) ou tem a receber (credor)

    public List<Transfer> simplify(Map<UserId, Long> net) {
        Comparator<Bal> maxFirst = Comparator.comparingLong(Bal::cents).reversed().thenComparing(b -> b.user().value());
        PriorityQueue<Bal> debtors = new PriorityQueue<>(maxFirst), creditors = new PriorityQueue<>(maxFirst);
        net.forEach((u, v) -> {
            if (v < 0) debtors.add(new Bal(u, -v));
            else if (v > 0) creditors.add(new Bal(u, v));
        });
        List<Transfer> out = new ArrayList<>();
        while (!debtors.isEmpty() && !creditors.isEmpty()) {
            Bal d = debtors.poll(), c = creditors.poll();
            long pay = Math.min(d.cents(), c.cents());
            out.add(new Transfer(d.user(), c.user(), pay));
            if (d.cents() > pay) debtors.add(new Bal(d.user(), d.cents() - pay));
            if (c.cents() > pay) creditors.add(new Bal(c.user(), c.cents() - pay));
        }
        return out;
    }
}
```

O que o guloso garante, e o que não: o valor total movimentado é o **mínimo possível** (ninguém recebe menos do que tem a receber), e usa no máximo N − 1 transferências. Ele **não** garante o **menor número** de transferências: esse problema é NP-completo (redução do problema da partição, em análise pública de Alex Irpan), e o guloso é uma boa heurística, não um ótimo. Quem promete "o número mínimo de pagamentos" numa entrevista tropeça nessa pergunta. A mesma análise relata que o Splitwise usa algo parecido com o guloso, citando uma resposta de um fundador; trato como relato, não como fato verificado.

**Percurso**: grupo com Ana (A), Bruno (B) e Carla (C). Ana paga 100,00 (10000 centavos) de jantar em partes iguais. Pesos 1, 1, 1: cada piso é 3333, `given = 9999`, falta 1 centavo; os três restos são iguais (1) e o desempate por ordem estável dá o centavo a Ana: A = 3334, B = 3333, C = 3333, soma 10000. Dívidas: B deve 33,33 a A e C deve 33,33 a A (a parte da própria Ana é ignorada). Depois Bruno paga 60,00 de táxi por percentuais A 50%, B 25%, C 25%: pontos-base 5000, 2500, 2500 dão 3000, 1500, 1500. Agora A deve 30,00 a B (que compensa com os 33,33 que B devia a A: sobra B devendo 3,33 a A) e C deve 15,00 a B. Saldos líquidos: A = +36,66, B = +11,67, C = −48,33; soma zero, que é o invariante a conferir. O guloso casa C (maior devedor) com A (maior credor): C paga 36,66 a A; sobram 11,67 de C, que paga a B. Duas transferências no lugar de quatro dívidas pareadas.

## Extensões

- **Partes/pesos** (`SharesSplit`): mesma `Allocation` com pesos livres.
- **Múltiplas moedas**: cada despesa carrega a moeda e `BalanceBook` passa a ser um por moeda. Converter só no acerto, com a taxa daquele momento gravada no `Settlement`; nunca converter retroativamente o histórico. Fixar a taxa na despesa é uma alternativa quando o grupo prefere previsibilidade.
- **Editar ou apagar despesa**: lançar um **estorno** (despesa com sinal oposto) e uma nova; o histórico não é reescrito. Saldos continuam derivados.
- **Membro que sai**: bloqueia novas despesas com ele; o saldo pendente permanece e pode ser acertado.
- **Simplificação ativa por grupo**: o serviço aplica a sugestão registrando `Settlement`s "virtuais" marcados como sintéticos, para que o usuário veja a origem.
- **Persistência**: despesa, acerto e saldo mudam na mesma transação (unidade de trabalho); o saldo pode ser recalculado do histórico em caso de dúvida.
- **Concorrência em escala**: a trava por grupo vira trava otimista por versão do grupo (`UPDATE ... WHERE version = ?`) no banco; o `requestId` vira chave de unicidade.
- **Divisão por itens de recibo**: uma `SplitStrategy` que soma, por pessoa, os itens atribuídos mais uma fração proporcional de imposto e gorjeta, usando a mesma `Allocation`.
- **Notificações**: Observer sobre os eventos "despesa adicionada" e "acerto registrado".

## Erros comuns

- **`double` ou `float` para dinheiro**, ou dividir `total / n` com inteiros e perder o resto. A soma das partes deixa de bater com o total.
- Resto distribuído sempre para o pagador ou para o primeiro da lista: sistematicamente injusto; use uma regra determinística e simétrica.
- Guardar saldo como "verdade" (um `Map<User, Map<User, Double>>` dentro de `User`) sem histórico: não dá para auditar, corrigir ou recalcular.
- Duplicar cada dívida em duas direções sem garantir simetria (A deve a B e B deve a A ao mesmo tempo).
- Simplificar dívidas **reescrevendo** o histórico.
- Afirmar que o guloso dá o número mínimo de transações. O mínimo em valor, sim; em número de pagamentos, não.
- Singleton de serviço com mapas globais sem proteção, ou `ConcurrentHashMap` em tudo: cada coleção é segura, mas "atualizar três entradas de saldo" não é atômico. A consistência precisa de uma trava (ou transação) por grupo.
- Não tratar reenvio: o cliente repete o POST e a despesa aparece em dobro.
- Aceitar percentuais que somam 99,99% ou valores exatos que não somam o total. Valide e rejeite.
- Misturar moedas em um saldo único.
- Modelar `Group` como lista de `User` e esquecer que um usuário pode estar em vários grupos, e que saldos são por grupo.

## Follow-ups do entrevistador

- **Como dividir 100,00 entre 3 sem perder centavo?** → Maior resto: 3334, 3333, 3333 (um centavo extra para o primeiro por ordem estável); a soma é 10000. Para ser justo no longo prazo, a ordem de desempate pode girar com o id da despesa; mantive a ordem fixa para ser determinístico e testável.
- **Como você simplifica dívidas?** → Saldo líquido por pessoa; guloso maior devedor com maior credor. Garante valor total mínimo e no máximo N − 1 transferências. Minimizar o número de transferências é NP-completo, então não prometo ótimo.
- **E se duas pessoas adicionam despesas ao mesmo tempo no mesmo grupo?** → O agregado `Group` serializa as mudanças (trava por grupo, ou versão otimista com repetição). Grupos diferentes seguem em paralelo.
- **E se o cliente repetir o mesmo POST?** → O `requestId` é gravado junto da despesa e uma segunda tentativa vira operação nula, devolvendo a mesma resposta.
- **Como você adicionaria moedas diferentes?** → Moeda na despesa e um `BalanceBook` por moeda; conversão só no momento do acerto, com a taxa guardada no lançamento.
- **Como editar uma despesa antiga sem quebrar saldos?** → Estorno da despesa original e lançamento de uma nova; o saldo derivado se corrige sozinho e o histórico continua auditável.
- **Como você testaria?** → Propriedades: para qualquer total e pesos, `soma(partes) == total` e cada parte difere da fração exata por menos de 1 centavo; para qualquer sequência de despesas e acertos, `soma(net) == 0`; reenviar uma requisição não muda o estado.
- **E se o grupo tiver 10.000 membros?** → O guloso continua O(N log N); o `BalanceBook` é esparso (só pares com dívida). O gargalo passa a ser a trava por grupo: nesse tamanho, particiono por subgrupos ou aceito consistência eventual na visão agregada.

## Ligações com o Atlas

- [Modelagem de dinheiro](../../assuntos/tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md): centavos inteiros e o tipo de dinheiro.
- [Arredondamento](../../assuntos/tempo-dinheiro-e-identificadores/07-arredondamento.md): regra determinística para o centavo que sobra.
- [Múltiplas moedas e câmbio](../../assuntos/tempo-dinheiro-e-identificadores/09-multiplas-moedas-e-cambio.md): saldo por moeda e conversão só no acerto.
- [Comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): Strategy para a divisão e para a simplificação.
- [Entidades e objetos de valor](../../assuntos/design-de-codigo/12-entidades-e-objetos-de-valor.md): lançamentos imutáveis e identidade do grupo como agregado.
- [Controle otimista e pessimista](../../assuntos/concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md): trava por grupo versus versão otimista.
- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): `requestId` para reenvios seguros.
- [Unidade de trabalho e fronteira transacional](../../assuntos/design-de-codigo/19-unidade-de-trabalho-e-fronteira-transacional.md): despesa, acerto e saldo na mesma transação.

## Referências

**Livros**
- Martin Fowler, *Patterns of Enterprise Application Architecture*, padrão "Money" (página de catálogo) — https://martinfowler.com/eaaCatalog/money.html — embasa: dinheiro precisa de um tipo próprio, e o arredondamento pode fazer perder centavos; a página apenas resume e remete ao capítulo 18 do livro. A escolha de centavos inteiros e do maior resto é minha.

**Artigos/papers**
- Alex Irpan, "Splitting Up Debts" (post de 2016) — https://www.alexirpan.com/2016/05/10/may-10.html — embasa: o objetivo de minimizar o número de pagamentos, o contraexemplo em que o guloso usa 4 transações onde existem 3, a NP-completude por redução da partição, e o relato (a partir de uma resposta de um fundador) de que o Splitwise usa algo parecido.

**Blogs**
- Techinterview.org, "Low-Level Design: Splitwise Expense Sharing App" — https://www.techinterview.org/post/3233464323/lld-splitwise-expense-sharing/ — embasa: `SplitStrategy` com igual, exato e percentual, matriz de saldos entre pares, e o guloso sobre saldos líquidos. A página usa `float` e não trata o resto; as duas coisas eu corrigi.

**Sites/guias de referência**
- GeeksforGeeks, "Minimize Cash Flow among a given set of friends who have borrowed money from each other" — https://www.geeksforgeeks.org/dsa/minimize-cash-flow-among-given-set-friends-borrowed-money/ — embasa: saldo líquido por pessoa, pareamento do maior devedor com o maior credor, O(N²) na formulação por matriz e o argumento de que o total movimentado é mínimo.
- Ashish Pratap Singh, *awesome-low-level-design*, "Design Splitwise" — https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/splitwise.md — embasa: requisitos (grupos, despesas, três métodos de divisão, saldos e acertos) e a hierarquia de `Split`. A página guarda saldos dentro de `User` e usa Singleton para o serviço; escolhi outro desenho.
- Refactoring.Guru, "Strategy" — https://refactoring.guru/design-patterns/strategy — embasa: Strategy como algoritmos intercambiáveis e independentes, e a ressalva de que linguagens com funções de primeira classe às vezes dispensam as classes.
