---
categoria: orientacao-a-objetos
slug: armario-de-encomendas
titulo: "Projete um sistema de armários de encomendas (Amazon Locker)"
dificuldade: pleno
frequencia: alta
atlas: [concorrencia-e-estado/14-maquinas-de-estado-explicitas, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, tempo-dinheiro-e-identificadores/05-relogio-como-dependencia, tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis, concorrencia-e-estado/02-condicoes-de-corrida, dominios-especializados/03-embarcados-e-iot, integracao-e-legado/11-reconciliacao-com-sistemas-externos]
---

# Projete um sistema de armários de encomendas (Amazon Locker)

## Pergunta

Projete as classes de um armário de encomendas como o Amazon Locker: um totem com compartimentos de tamanhos diferentes. O entregador deposita um pacote e o sistema devolve um código; o cliente digita o código e retira o pacote. Compartimentos têm tamanho, códigos expiram e a expiração não pode apagar a prova de que o pacote ainda está lá. A pergunta é pequena, mas concentra três coisas que o entrevistador cava: **máquina de estados do compartimento**, **ciclo de vida do código** e **concorrência num recurso físico**.

## Requisitos

**Funcionais**
- Compartimentos pequeno, médio e grande, em quantidade fixa.
- **Depósito** (entregador): informa o tamanho do pacote; o sistema escolhe um compartimento livre do tamanho certo (ou maior, nunca menor), abre a porta e, depois que o entregador confirma que colocou o pacote e fechou, emite o código de retirada.
- **Retirada** (cliente): digita o código; código válido abre a porta, libera o compartimento e consome o código. Código inexistente ou já usado dá erro genérico; código expirado dá erro específico.
- **Expiração**: o código vale 7 dias (configurável). Passado o prazo, o cliente não abre mais; o pacote continua no compartimento até a equipe retirar.
- **Operação** (equipe): abre todos os compartimentos com código expirado; ao confirmar a retirada física, o compartimento volta a ficar livre.
- Compartimento pode ser colocado fora de serviço (porta travada).

**Não funcionais**
- Dois entregadores simultâneos nunca recebem o mesmo compartimento.
- Um código abre exatamente um compartimento e só uma vez.
- O código é difícil de adivinhar; tentativas erradas repetidas são contidas.
- Tempo injetável (testes de expiração sem esperar 7 dias).

**Fora de escopo** (extensões): múltiplos totens e backend central, notificações, pagamento, devolução de pacote, interface física, integração com sensores.

## Entidades e responsabilidades

| Classe | Responsabilidade | Estado |
|---|---|---|
| `Locker` | Orquestrador e API pública: depositar, confirmar, retirar, abrir expirados. Dono dos compartimentos e dos códigos. Regra de fluxo mora aqui. | compartimentos, mapa `código → token` |
| `Compartment` | Compartimento físico. Guarda tamanho e **estado**; é o único que muda o próprio estado, por transições nomeadas. | id, tamanho, estado |
| `CompartmentState` (enum) | `AVAILABLE`, `RESERVED`, `OCCUPIED`, `OUT_OF_SERVICE`. | constante |
| `AccessToken` (record) | Credencial de retirada: código, compartimento, instante de expiração. Sabe se expirou. | imutável |
| `Size` (enum) | `SMALL < MEDIUM < LARGE`. | constante |
| `AssignmentPolicy` (interface) | Escolhe o compartimento para um tamanho pedido. | nenhum |
| `CodeGenerator` (interface) | Gera códigos de retirada. | nenhum |
| `Clock` | Fornece "agora". | injetado |

Duas decisões de modelagem que eu diria em voz alta:

1. **Não há classe `Package`.** O único atributo do pacote que importa ao sistema é o tamanho, que é entrada do depósito. Criar a entidade com dono, peso e dimensões só para ficar parado seria modelar o que o domínio não usa.
2. **A ocupação é estado do compartimento, não derivada dos códigos.** Derivar "ocupado" de "existe código ativo" quebra no caso que mais importa: o código expira, mas o pacote continua fisicamente lá. O código é a credencial; o compartimento é o recurso.

## Diagrama de classes

```mermaid
classDiagram
    class Locker {
        -List~Compartment~ compartments
        -Map~String,AccessToken~ tokens
        -AssignmentPolicy policy
        -CodeGenerator codes
        -Clock clock
        -Duration validity
        +openForDeposit(Size) Reservation
        +confirmDeposit(String compartmentId) String code
        +cancelDeposit(String compartmentId)
        +pickup(String code)
        +openExpired() List~String~
    }
    class Compartment {
        -String id
        -Size size
        -CompartmentState state
        +isAvailable() boolean
        +reserve()
        +cancel()
        +confirm()
        +release()
        +markOutOfService()
    }
    class CompartmentState {
        <<enum>>
        AVAILABLE
        RESERVED
        OCCUPIED
        OUT_OF_SERVICE
    }
    class AccessToken {
        <<record>>
        +String code
        +String compartmentId
        +Instant expiresAt
        +isExpired(Instant) boolean
    }
    class Size {
        <<enum>>
        SMALL
        MEDIUM
        LARGE
    }
    class AssignmentPolicy {
        <<interface>>
        +choose(Size, Collection~Compartment~) Optional~Compartment~
    }
    class BestFitPolicy
    class CodeGenerator {
        <<interface>>
        +next() String
    }
    class SecureNumericCode
    Locker "1" *-- "many" Compartment
    Locker "1" o-- "many" AccessToken
    Locker --> AssignmentPolicy
    Locker --> CodeGenerator
    Compartment --> CompartmentState
    Compartment --> Size
    BestFitPolicy ..|> AssignmentPolicy
    SecureNumericCode ..|> CodeGenerator
    AccessToken ..> Compartment : referencia por id
```

Máquina de estados do compartimento, a peça que o entrevistador mais valoriza:

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE
    AVAILABLE --> RESERVED : reserve (porta aberta para depósito)
    RESERVED --> AVAILABLE : cancelDeposit
    RESERVED --> OCCUPIED : confirmDeposit (código emitido)
    OCCUPIED --> AVAILABLE : pickup válido, ou equipe retira pacote expirado
    AVAILABLE --> OUT_OF_SERVICE : manutenção
    RESERVED --> OUT_OF_SERVICE : falha da porta
    OUT_OF_SERVICE --> AVAILABLE : reparo
```

## Padrões aplicados

- **State (leve, por enum com transições)** → `Compartment`: cada transição é um método que valida o estado de origem e falha se for inválida. Com quatro estados e poucas transições, uma classe por estado seria cerimônia; se o comportamento por estado crescer (por exemplo, manutenção com regras próprias), migra-se para o padrão State completo.
- **Strategy** → `AssignmentPolicy` (best fit: tamanho exato primeiro, depois o menor maior) e `CodeGenerator` (numérico aleatório seguro; poderia ser QR). São os pontos que mudam por regra de negócio e por segurança.
- **Facade / orquestrador (Information Expert, de GRASP)** → `Locker` expõe quatro operações; cada regra mora em quem tem os dados: expiração em `AccessToken`, transições em `Compartment`, fluxo em `Locker`.
- **Injeção de dependência** → `Clock`, `AssignmentPolicy` e `CodeGenerator` entram pelo construtor.
- **Exclusão mútua por bloqueio único** → o totem tem uma tela e poucas dezenas de compartimentos; serializar as quatro operações com um único `ReentrantLock` é o desenho mais simples que atende. Bloqueio por compartimento seria complexidade sem ganho.

## Solução recomendada

**Decisão**: depósito em **duas fases** (reserva com porta aberta, depois confirmação que emite o código), **estado explícito no compartimento**, código **numérico de 6 dígitos gerado por `SecureRandom`**, expirado mantido no mapa até a equipe retirar o pacote, operações do `Locker` **serializadas por um lock**.

A emissão do código só na confirmação evita o defeito de entregar código de retirada de um pacote que nunca foi colocado; a reserva fecha a janela em que dois entregadores disputam o mesmo compartimento.

```java
public enum Size { SMALL, MEDIUM, LARGE }
public enum CompartmentState { AVAILABLE, RESERVED, OCCUPIED, OUT_OF_SERVICE }

public final class LockerException extends RuntimeException {
    public enum Reason { NO_COMPARTMENT, INVALID_CODE, CODE_EXPIRED, ILLEGAL_STATE }
    private final Reason reason;
    public LockerException(Reason reason, String message) { super(message); this.reason = reason; }
    public Reason reason() { return reason; }
}

public final class Compartment {
    private final String id;
    private final Size size;
    private CompartmentState state = CompartmentState.AVAILABLE;

    public Compartment(String id, Size size) { this.id = id; this.size = size; }
    public String id() { return id; }
    public Size size() { return size; }
    public boolean isAvailable() { return state == CompartmentState.AVAILABLE; }

    public void reserve()  { transition(CompartmentState.AVAILABLE, CompartmentState.RESERVED); }
    public void confirm()  { transition(CompartmentState.RESERVED,  CompartmentState.OCCUPIED); }
    public void cancel()   { transition(CompartmentState.RESERVED,  CompartmentState.AVAILABLE); }
    public void release()  { transition(CompartmentState.OCCUPIED,  CompartmentState.AVAILABLE); }

    private void transition(CompartmentState from, CompartmentState to) {
        if (state != from) {
            throw new LockerException(LockerException.Reason.ILLEGAL_STATE,
                id + ": " + state + " -> " + to + " não permitido");
        }
        state = to;
    }
}

public record AccessToken(String code, String compartmentId, Instant expiresAt) {
    public boolean isExpired(Instant now) { return !now.isBefore(expiresAt); }
}

public record Reservation(String compartmentId) {}

public interface AssignmentPolicy {
    Optional<Compartment> choose(Size requested, Collection<Compartment> all);
}

/** Tamanho exato primeiro; se não houver, o menor tamanho maior. Nunca menor. */
public final class BestFitPolicy implements AssignmentPolicy {
    @Override public Optional<Compartment> choose(Size requested, Collection<Compartment> all) {
        return all.stream()
            .filter(c -> c.isAvailable() && c.size().compareTo(requested) >= 0)
            .min(Comparator.comparing(Compartment::size).thenComparing(Compartment::id));
    }
}

public interface CodeGenerator { String next(); }

public final class SecureNumericCode implements CodeGenerator {
    private final SecureRandom random = new SecureRandom();
    @Override public String next() { return String.format("%06d", random.nextInt(1_000_000)); }
}
```

Orquestrador. Todas as operações públicas passam por `locked(...)`: dentro dele o código é sequencial e livre de corrida.

```java
// import static ...LockerException.Reason.*;  (usado sem prefixo abaixo)
// A transição para OUT_OF_SERVICE e o reparo seguem o mesmo molde de transition() e foram omitidos.
public final class Locker {
    private final Map<String, Compartment> compartments;       // id -> compartimento
    private final Map<String, AccessToken> tokens = new HashMap<>();   // código -> token
    private final AssignmentPolicy policy;
    private final CodeGenerator codes;
    private final Clock clock;
    private final Duration validity;
    private final ReentrantLock lock = new ReentrantLock();

    public Locker(Collection<Compartment> all, AssignmentPolicy policy, CodeGenerator codes,
                  Clock clock, Duration validity) {
        this.compartments = all.stream().collect(Collectors.toMap(Compartment::id, c -> c));
        this.policy = policy; this.codes = codes; this.clock = clock; this.validity = validity;
    }

    /** Fase 1: reserva um compartimento e abre a porta. */
    public Reservation openForDeposit(Size size) {
        return locked(() -> {
            Compartment c = policy.choose(size, compartments.values()).orElseThrow(() ->
                new LockerException(Reason.NO_COMPARTMENT, "sem compartimento para " + size));
            c.reserve();
            openDoor(c);
            return new Reservation(c.id());
        });
    }

    /** Fase 2: o entregador fechou a porta com o pacote; emite o código. */
    public String confirmDeposit(String compartmentId) {
        return locked(() -> {
            Compartment c = compartment(compartmentId);
            c.confirm();                                          // falha se não estava RESERVED
            String code = uniqueCode();
            tokens.put(code, new AccessToken(code, c.id(), clock.instant().plus(validity)));
            return code;
        });
    }

    public void cancelDeposit(String compartmentId) {
        locked(() -> { compartment(compartmentId).cancel(); return null; });
    }

    public void pickup(String code) {
        locked(() -> {
            AccessToken t = tokens.get(code);
            if (t == null) throw new LockerException(Reason.INVALID_CODE, "código inválido");
            if (t.isExpired(clock.instant())) {
                throw new LockerException(Reason.CODE_EXPIRED, "código expirado; procure o suporte");
            }
            Compartment c = compartment(t.compartmentId());
            tokens.remove(code);                                  // consome o código
            c.release();                                          // libera o compartimento
            openDoor(c);
            return null;
        });
    }

    /** Equipe: abre os compartimentos com código expirado; ao retirar o pacote, libera tudo. */
    public List<String> openExpired() {
        return locked(() -> {
            Instant now = clock.instant();
            List<String> opened = new ArrayList<>();
            for (AccessToken t : List.copyOf(tokens.values())) {
                if (!t.isExpired(now)) continue;
                Compartment c = compartment(t.compartmentId());
                openDoor(c);
                c.release();                                      // assume pacote retirado na operação
                tokens.remove(t.code());
                opened.add(c.id());
            }
            return opened;
        });
    }

    private String uniqueCode() {
        String code;
        do { code = codes.next(); } while (tokens.containsKey(code));   // único entre os códigos em aberto
        return code;
    }
    private Compartment compartment(String id) {
        Compartment c = compartments.get(id);
        if (c == null) throw new LockerException(Reason.ILLEGAL_STATE, "compartimento desconhecido: " + id);
        return c;
    }
    private void openDoor(Compartment c) { /* aciona o hardware; fora do escopo */ }
    private <T> T locked(Supplier<T> action) {
        lock.lock();
        try { return action.get(); } finally { lock.unlock(); }
    }
}
```

Ordem dos passos em `pickup`: o código é removido e o compartimento é liberado **antes** de abrir a porta, ambos dentro do lock. Esquecer um dos dois deixa o estado inconsistente (compartimento livre com código ativo, ou ocupado sem código). Abrir a porta física por último evita liberar a porta se uma transição falhar.

Testes que eu escreveria primeiro (com `Clock` ajustável): depósito num totem sem compartimento pequeno usa o médio e nunca um menor; dois `openForDeposit` simultâneos em um único compartimento livre produzem um sucesso e um `NO_COMPARTMENT`; `confirmDeposit` sem `openForDeposit` falha com `ILLEGAL_STATE`; `pickup` com o mesmo código duas vezes funciona na primeira e dá `INVALID_CODE` na segunda; avançar o relógio 7 dias faz `pickup` dar `CODE_EXPIRED` e o compartimento continuar ocupado; `openExpired` devolve os ids e libera os compartimentos; códigos gerados em 100 depósitos seguidos são todos distintos.

## Extensões

- **Várias unidades com backend central**: o `Locker` vira o agente local do totem e o estado dos compartimentos passa a ser replicado no backend. Reserva de capacidade fica no backend; a escolha do compartimento específico, no totem, no momento do depósito. Eventos (depositado, retirado, expirado) sobem por fila; o totem valida códigos localmente para funcionar sem rede, com repetição de eventos idempotente.
- **Reconciliação com sensores**: porta fechada com peso detectado confirma o depósito; divergência entre estado e sensor gera alerta em vez de corrigir sozinha.
- **Bloqueio por tentativas**: contador de falhas consecutivas no totem; depois de N erros, bloqueio por alguns minutos. Necessário porque o código tem só 10⁶ possibilidades e poucos códigos em aberto: sem isso, tentativa e erro funciona.
- **Reserva com expiração**: se o entregador abandonar a porta aberta, `RESERVED` fica preso. Varredura que cancela reservas antigas, com **identificador de reserva** conferido em `confirmDeposit`, para que um depósito atrasado não confirme a reserva de outro entregador.
- **Notificações**: `Locker` publica eventos (`DepositConfirmed`, `CodeExpiring`); um assinante envia o aviso. A lembrança de "faltam 24 h" é um job que consulta tokens, não código no `Locker`.
- **Código de uso único com QR**: nova implementação de `CodeGenerator` e novo canal de entrada; o fluxo de `pickup` não muda.
- **Pacotes grandes demais**: política que recusa, ou que oferece vários compartimentos contíguos, se o requisito mudar.
- **Concorrência real entre servidores**: o `ReentrantLock` local deixa de bastar; a transição `AVAILABLE → RESERVED` vira escrita condicional no armazenamento (`UPDATE ... WHERE state='AVAILABLE'`).

## Erros comuns

- Criar a entidade `Package` sem necessidade.
- Derivar ocupação dos códigos: quando o código expira, o compartimento parece livre mas tem pacote dentro.
- Apagar o código expirado cedo demais: o cliente passa a receber "inválido" em vez de "expirado", e a equipe perde a lista do que precisa ser retirado.
- No `pickup`, liberar o compartimento mas esquecer de remover o código (ou o contrário).
- Emitir o código antes de confirmar que o pacote foi depositado.
- Escolher compartimento com `findFirst` seguido de `markOccupied` sem exclusão mútua, ou com um lock por compartimento sem necessidade.
- Aceitar um compartimento menor que o pacote como "fallback".
- `LocalDateTime.now()` espalhado, impossibilitando testar expiração.
- Código curto e sequencial ou gerado por `Random` comum: adivinhável.
- `if/else` de estado dentro do `Locker` em vez de transições no `Compartment`.
- Hierarquia `SmallCompartment`/`MediumCompartment` sem comportamento diferente.

## Follow-ups do entrevistador

- **Como garantir que dois entregadores não recebem o mesmo compartimento?** → Escolha e reserva acontecem dentro do mesmo trecho exclusivo: `choose` seleciona entre os `AVAILABLE` e `reserve` muda o estado antes do lock ser solto. Num sistema distribuído, a transição vira escrita condicional.
- **Por que serializar tudo com um lock?** → O totem tem uma tela, dezenas de compartimentos e operações de segundos; lock por compartimento custaria complexidade (ordem de aquisição, deadlock) para nenhum ganho de vazão.
- **O que acontece com o pacote depois do prazo?** → O código deixa de abrir, o compartimento fica ocupado e a equipe usa `openExpired` para retirar; só então o compartimento volta a `AVAILABLE`. Se o requisito fosse devolver o pacote automaticamente, seria um fluxo de logística externo ao totem.
- **Por que o erro de código expirado é diferente do inválido?** → Para o cliente saber que precisa do suporte. O custo é revelar que o código existiu; a contenção de tentativas repetidas compensa o risco.
- **Como impediria força bruta de código?** → Bloqueio após N falhas, atraso crescente, e espaço de código maior (8 dígitos ou QR). Todos estão no `Locker`/`CodeGenerator`, sem mexer em `Compartment`.
- **Como testar a expiração de 7 dias?** → Com um `Clock` injetado e avançável; sem `sleep`.
- **Como migraria para vários totens?** → Cada totem mantém seu `Locker`; o backend guarda estado e reservas e recebe eventos idempotentes; a validação do código continua local para tolerar queda de rede.

## Ligações com o Atlas

- [Máquinas de estado explícitas](../../assuntos/concorrencia-e-estado/14-maquinas-de-estado-explicitas.md): transições nomeadas e rejeição de transição inválida no `Compartment`.
- [Padrões comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): Strategy para política e gerador; State e quando a versão em classes compensa.
- [Contratos, invariantes e modelagem com tipos](../../assuntos/design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos.md): invariantes do compartimento e erros tipados por motivo.
- [Relógio como dependência](../../assuntos/tempo-dinheiro-e-identificadores/05-relogio-como-dependencia.md): `Clock` injetado para testar os 7 dias.
- [Identificadores expostos e legíveis](../../assuntos/tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis.md): tamanho e alfabeto de um código que o cliente digita, e o risco de enumeração.
- [Condições de corrida](../../assuntos/concorrencia-e-estado/02-condicoes-de-corrida.md): dois entregadores disputando o mesmo compartimento.
- [Embarcados e IoT](../../assuntos/dominios-especializados/03-embarcados-e-iot.md): validação local, queda de rede e sensores no totem.
- [Reconciliação com sistemas externos](../../assuntos/integracao-e-legado/11-reconciliacao-com-sistemas-externos.md): comparar o estado do software com o que os sensores relatam.

## Referências

**Sites/guias de referência**
- Hello Interview, "Amazon Locker" (low-level design) — https://www.hellointerview.com/learn/low-level-design/problem-breakdowns/amazon-locker — embasa: entidades (`Locker`, `Compartment`, `AccessToken`), descarte de `Package`, ocupação como estado do compartimento, token expirado mantido até a equipe retirar, e as extensões de tamanho maior, manutenção e depósito em duas fases.
- Hello Interview, "Low-Level Design: delivery framework" — https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery — embasa: critério de entidade (guarda estado ou impõe regra) e uso de padrões só onde agregam valor.
- Refactoring.Guru, "State" — https://refactoring.guru/design-patterns/state — embasa: definição de State, diferença para Strategy e quando o padrão completo se justifica contra condicionais.

**Blogs**
- Educative, "Amazon Locker System Design Explained" — https://www.educative.io/blog/amazon-locker-system-design — embasa: ciclo de estados do compartimento (disponível, reservado, ocupado, expirado, manutenção), código emitido na ocupação, único, de uso único e preso a um compartimento, bloqueio após falhas repetidas, compartimento só volta a ficar livre após a retirada física, transições idempotentes e reconciliação com sensores. A fonte descreve o sistema em escala de plataforma; o desenho de classes acima é escolha de projeto.
