---
categoria: orientacao-a-objetos
slug: elevador
titulo: "Projete o sistema de um elevador"
dificuldade: pleno
frequencia: alta
atlas: [concorrencia-e-estado/14-maquinas-de-estado-explicitas, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/10-padroes-de-projeto-gof/05-comportamentais-colaboracao-e-travessia, concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes, concorrencia-e-estado/07-primitivas-de-sincronizacao, design-de-codigo/06-principios-solid/02-aberto-fechado, tempo-dinheiro-e-identificadores/05-relogio-como-dependencia]
---

# Projete o sistema de um elevador

## Pergunta

Projete as classes de um sistema de elevadores para um prédio com vários andares e várias cabines. Pessoas chamam o elevador no corredor (botão de subir ou descer) e escolhem o destino dentro da cabine. O sistema decide qual cabine atende cada chamada e em que ordem cada cabine para. É uma pergunta de modelagem com algoritmo no meio: o entrevistador quer ver um modelo de estados claro, uma política de escalonamento trocável e uma resposta honesta para concorrência.

## Requisitos

Perguntas que valem fazer, e as respostas que assumo:

**Funcionais**
- N cabines, andares de `minFloor` a `maxFloor`.
- Chamada de corredor (`HallCall`): andar + direção desejada (subir ou descer). Chamada de cabine (`CarCall`): andar de destino.
- O sistema escolhe a cabine para cada chamada de corredor; a chamada de cabine vai para a própria cabine.
- Portas abrem na chegada, ficam abertas por um tempo e fecham; carga acima do limite mantém a porta aberta e dispara alarme.
- Uma cabine pode sair de serviço (manutenção, falha); as chamadas pendentes dela precisam ser atendidas por outra.

**Não funcionais**
- Menor tempo de espera médio, sem inanição: nenhum passageiro espera indefinidamente.
- Política de despacho trocável (tráfego de pico da manhã é diferente de horário ocioso).
- Testável sem relógio real e sem threads.

**Fora de escopo**: grupos de destino (o passageiro digita o andar no corredor), elevadores expressos, física do motor, segurança contra incêndio. Cito como extensão.

## Entidades e responsabilidades

Regra que aplico em tudo: a regra mora na entidade dona do dado.

| Entidade | Responsabilidade | O que ela guarda |
|---|---|---|
| `Elevator` (cabine) | Mover-se, parar, abrir e fechar a porta, decidir o próximo andar pela política LOOK | andar atual, direção, estado, paradas pendentes, carga |
| `CarState` (enum com comportamento) | Cada estado diz o que acontece a cada passo de tempo | nada (só comportamento) |
| `Direction` | `UP`, `DOWN`, `NONE` | nada |
| `HallCall`, `CarCall` | Pedidos imutáveis (registros) | andar, direção |
| `DispatchStrategy` | Escolher qual cabine atende uma chamada de corredor | nada (puro) |
| `ElevatorController` | Receber eventos, despachar, avançar o tempo de todas as cabines | cabines, fila de entrada, chamadas sem cabine |
| `ElevatorListener` | Receber notificações (painel do andar, alarme) | nada |

Decisão de modelagem: o tempo é discreto. O controlador chama `tick()` em intervalos (1 s em produção, laço manual em teste). Isso torna tudo determinístico e testável, e elimina a necessidade de um fio de execução por cabine.

## Diagrama de classes

```mermaid
classDiagram
    class ElevatorController {
        -List~Elevator~ cars
        -DispatchStrategy strategy
        -Queue~Runnable~ inbox
        -List~HallCall~ unassigned
        +onHallCall(HallCall)
        +onCarCall(int carId, int floor)
        +onLoadChanged(int carId, int kg)
        +tick()
    }
    class Elevator {
        -int floor
        -Direction direction
        -CarState state
        -TreeMap~Integer, EnumSet~Direction~~ stops
        -int loadKg
        +addStop(int floor, Direction want)
        +step()
        +estimateTicks(HallCall) int
    }
    class CarState {
        <<enumeration>>
        IDLE
        MOVING
        DOORS_OPEN
        OUT_OF_SERVICE
        +step(Elevator)
    }
    class Direction {
        <<enumeration>>
        UP
        DOWN
        NONE
    }
    class DispatchStrategy {
        <<interface>>
        +choose(List~Elevator~, HallCall) Optional~Elevator~
    }
    class LowestEtaStrategy
    class HallCall {
        <<record>>
        int floor
        Direction direction
    }
    class ElevatorListener {
        <<interface>>
        +onArrived(int carId, int floor)
        +onOverload(int carId)
    }
    ElevatorController "1" o-- "N" Elevator
    ElevatorController --> DispatchStrategy
    DispatchStrategy <|.. LowestEtaStrategy
    Elevator --> CarState
    Elevator --> Direction
    Elevator ..> ElevatorListener : notifica
    ElevatorController ..> HallCall
```

## Padrões aplicados

- **State** → ciclo de vida da cabine (`IDLE`, `MOVING`, `DOORS_OPEN`, `OUT_OF_SERVICE`). Implemento como enum com método abstrato `step(Elevator)` por constante: o comportamento por estado fica separado (sem `switch` espalhado) e não crio uma classe por estado, o que seria exagero para quatro estados fixos. Se os estados crescerem ou ganharem dados próprios, promovo a classes.
- **Strategy** → `DispatchStrategy` decide qual cabine atende. É o ponto de variação real do problema: o entrevistador sempre pergunta "e se eu quiser outra política?". Cada estratégia é independente e sem estado.
- **Observer** → `ElevatorListener` para painéis de andar, alarme e telemetria, sem que a cabine conheça quem escuta.
- **Command (leve)** → eventos entram numa fila como comandos (`Runnable`) e são executados pelo laço único do controlador; é isso que evita travas.
- **Política LOOK dentro da cabine** → não é um padrão, é uma regra: a cabine segue na direção atual atendendo paradas até não haver mais nenhuma à frente, então inverte. Difere do SCAN porque não vai até o último andar do prédio; difere do "mais próximo primeiro" porque não zigzagueia. Nota: a literatura sobre SCAN/LOOK vem de escalonamento de disco, e a analogia é a mesma, incluindo o risco de inanição que discuto em Erros comuns.
- **Alternativa descartada**: classes `IdleState`, `MovingState`... com `Elevator` como contexto. Funciona, mas cinco arquivos para uma máquina de estados de quatro linhas não se pagam aqui.

## Solução recomendada

**Decisão**: cada cabine roda LOOK sobre um mapa ordenado de paradas; um controlador de **laço único** (sem travas) recebe eventos por uma fila e avança o relógio; o despacho de chamadas de corredor escolhe a cabine de **menor tempo estimado de chegada** (ETA), atrás de uma interface de estratégia.

Por que laço único e não uma thread por cabine? As cabines compartilham estado com o despachante (quem está onde, quem tem o quê pendente). Com threads, cada leitura do despacho precisaria de trava em todas as cabines, e o deadlock ou a decisão baseada em estado velho viram riscos reais. Com um dono único do estado (confinamento), eventos de qualquer thread entram numa fila segura e só um fio os processa: sem corrida por construção. Em produção, o `tick()` roda num `ScheduledExecutorService` de um fio só.

```java
enum Direction {
    UP, DOWN, NONE; // NONE: cabine parada, ou "destino interno" quando usado em uma parada

    int delta() { return this == UP ? 1 : this == DOWN ? -1 : 0; }
}

record HallCall(int floor, Direction direction) {}

interface ElevatorListener {
    void onArrived(int carId, int floor);
    void onOverload(int carId);
}

enum CarState {
    IDLE {
        void step(Elevator e) {
            if (e.hasStopAt(e.floor())) { e.openDoors(); return; }
            Direction d = e.pickDirection();
            if (d != Direction.NONE) { e.setDirection(d); e.setState(MOVING); }
        }
    },
    MOVING {
        void step(Elevator e) {
            e.moveOneFloor();
            if (e.shouldStopHere()) e.openDoors();
        }
    },
    DOORS_OPEN {
        void step(Elevator e) {
            if (e.overloaded()) { e.holdDoors(); return; }       // porta não fecha com excesso de carga
            if (e.shouldStopHere()) { e.openDoors(); return; }     // nova chamada para este andar: reinicia o tempo
            if (!e.doorTimerExpired()) return;
            Direction d = e.pickDirection();
            e.setDirection(d);
            e.setState(d == Direction.NONE ? IDLE : MOVING);
        }
    },
    OUT_OF_SERVICE {
        void step(Elevator e) { /* parada */ }
    };

    abstract void step(Elevator e);
}

final class Elevator {
    static final int DOOR_TICKS = 3;

    private final int id, minFloor, maxFloor, capacityKg;
    private final ElevatorListener listener;
    private int floor, loadKg, doorTicksLeft;
    private Direction direction = Direction.NONE;
    private CarState state = CarState.IDLE;
    // andar -> quem quer parar ali: UP/DOWN (chamada de corredor) ou NONE (destino de dentro da cabine)
    private final TreeMap<Integer, EnumSet<Direction>> stops = new TreeMap<>();

    Elevator(int id, int minFloor, int maxFloor, int capacityKg, int startFloor, ElevatorListener listener) {
        this.id = id; this.minFloor = minFloor; this.maxFloor = maxFloor;
        this.capacityKg = capacityKg; this.floor = startFloor; this.listener = listener;
    }

    void addStop(int target, Direction want) {
        if (target < minFloor || target > maxFloor) throw new IllegalArgumentException("andar inexistente: " + target);
        if (state == CarState.OUT_OF_SERVICE) throw new IllegalStateException("cabine fora de serviço");
        stops.computeIfAbsent(target, k -> EnumSet.noneOf(Direction.class)).add(want); // idempotente
    }

    void step() { state.step(this); }

    // --- política LOOK ---
    Direction pickDirection() {
        Integer up = stops.higherKey(floor), down = stops.lowerKey(floor);
        if (direction == Direction.UP && up != null) return Direction.UP;
        if (direction == Direction.DOWN && down != null) return Direction.DOWN;
        if (up == null && down == null) return Direction.NONE;
        if (down == null) return Direction.UP;
        if (up == null) return Direction.DOWN;
        return (up - floor) <= (floor - down) ? Direction.UP : Direction.DOWN; // parada no meio: o mais próximo
    }

    boolean hasStopAt(int f) { return stops.containsKey(f); }

    private boolean hasStopAhead() {
        return switch (direction) {
            case UP -> stops.higherKey(floor) != null;
            case DOWN -> stops.lowerKey(floor) != null;
            case NONE -> false;
        };
    }

    // Para se é destino interno, se a direção do passageiro bate com a nossa,
    // ou se é o ponto de inversão (não há mais nada à frente).
    boolean shouldStopHere() {
        EnumSet<Direction> want = stops.get(floor);
        return want != null && (want.contains(Direction.NONE) || want.contains(direction) || !hasStopAhead());
    }

    void moveOneFloor() { floor += direction.delta(); }

    void openDoors() {
        EnumSet<Direction> want = stops.get(floor);
        if (want != null) {
            if (!hasStopAhead()) stops.remove(floor);                 // ponto de inversão: atende todos
            else { want.remove(Direction.NONE); want.remove(direction); if (want.isEmpty()) stops.remove(floor); }
        }
        doorTicksLeft = DOOR_TICKS;
        state = CarState.DOORS_OPEN;
        listener.onArrived(id, floor);
    }

    boolean doorTimerExpired() { return --doorTicksLeft <= 0; }
    void holdDoors() { doorTicksLeft = DOOR_TICKS; listener.onOverload(id); }
    boolean overloaded() { return loadKg > capacityKg; }
    void setLoadKg(int kg) { this.loadKg = kg; }

    // --- estimativa para o despacho ---
    int estimateTicks(HallCall call) {
        if (state == CarState.OUT_OF_SERVICE || overloaded()) return Integer.MAX_VALUE;
        int dist;
        if (direction == Direction.NONE) dist = Math.abs(floor - call.floor());
        else if (direction == call.direction() && (call.floor() - floor) * direction.delta() >= 0)
            dist = Math.abs(call.floor() - floor);                     // no caminho e no mesmo sentido
        else {
            int turn = direction == Direction.UP ? Math.max(floor, stops.isEmpty() ? floor : stops.lastKey())
                                                 : Math.min(floor, stops.isEmpty() ? floor : stops.firstKey());
            dist = Math.abs(turn - floor) + Math.abs(turn - call.floor()); // vai até a inversão e volta
        }
        return dist + stops.size() * (DOOR_TICKS + 1);                 // cada parada pendente custa porta + partida
    }

    int floor() { return floor; }
    int id() { return id; }
    void setDirection(Direction d) { direction = d; }
    void setState(CarState s) { state = s; }
}

interface DispatchStrategy {
    Optional<Elevator> choose(List<Elevator> cars, HallCall call);
}

final class LowestEtaStrategy implements DispatchStrategy {
    public Optional<Elevator> choose(List<Elevator> cars, HallCall call) {
        return cars.stream()
                .filter(c -> c.estimateTicks(call) != Integer.MAX_VALUE)
                .min(Comparator.comparingInt((Elevator c) -> c.estimateTicks(call)).thenComparingInt(Elevator::id));
    }
}

final class ElevatorController {
    private final List<Elevator> cars;
    private final DispatchStrategy strategy;
    private final Queue<Runnable> inbox = new ConcurrentLinkedQueue<>(); // única porta de entrada, segura entre threads
    private final List<HallCall> unassigned = new ArrayList<>();

    ElevatorController(List<Elevator> cars, DispatchStrategy strategy) { this.cars = cars; this.strategy = strategy; }

    void onHallCall(HallCall call) { inbox.add(() -> dispatch(call)); }
    void onCarCall(int carId, int floor) { inbox.add(() -> cars.get(carId).addStop(floor, Direction.NONE)); }
    void onLoadChanged(int carId, int kg) { inbox.add(() -> cars.get(carId).setLoadKg(kg)); }

    // Chamado por um único fio agendado (ex.: a cada 1 s).
    void tick() {
        Runnable cmd;
        while ((cmd = inbox.poll()) != null) cmd.run();
        List<HallCall> retry = List.copyOf(unassigned);
        unassigned.clear();
        retry.forEach(this::dispatch);
        cars.forEach(Elevator::step);
    }

    private void dispatch(HallCall call) {
        strategy.choose(cars, call).ifPresentOrElse(
                c -> c.addStop(call.floor(), call.direction()),
                () -> unassigned.add(call));                         // todas fora de serviço ou sobrecarregadas: tenta no próximo tick
    }
}
```

**Percurso de um cenário** (para conferir a lógica): duas cabines, `car0` parada no andar 0 e `car1` parada no 10. Entra `HallCall(4, UP)`. ETA de `car0` = 4, de `car1` = 6 + 0, então `car0` vence e ganha `stops = {4: {UP}}`. No tick seguinte `IDLE.step` não acha parada no andar 0, `pickDirection()` devolve `UP` e a cabine vira `MOVING`. Nos ticks seguintes sobe 1, 2, 3, 4. No 4, `shouldStopHere()` é verdadeiro (a direção `UP` bate com a parada), `openDoors()` remove a parada (não há nada acima) e entra em `DOORS_OPEN`. O passageiro aperta 9: `onCarCall` adiciona `{9: {NONE}}`. Passados `DOOR_TICKS`, `pickDirection()` mantém `UP` e a cabine segue até 9, abre, e como não há mais paradas, volta a `IDLE`.

Complexidade: `addStop` e `higherKey`/`lowerKey` são O(log P) com P paradas pendentes na cabine; o despacho custa O(N·1) para N cabines (a estimativa usa só `firstKey`/`lastKey`).

## Extensões

- **Capacidade e carga**: já está no esqueleto (`loadKg`, porta mantida aberta, alarme por listener). Sensor de peso entra pelo evento `onLoadChanged`.
- **Cabine fora de serviço**: o controlador coleta as paradas de corredor (direção diferente de `NONE`) da cabine e reenvia ao despacho; paradas internas são atendidas antes (a cabine vai ao andar mais próximo e abre).
- **Política alternativa de despacho**: nova classe que implementa `DispatchStrategy` (por exemplo, "zoneamento" em horário de pico: cada cabine cuida de uma faixa de andares). Nada mais muda: Aberto/Fechado de verdade.
- **Prioridade (andar VIP, bombeiro)**: `HallCall` ganha um campo de prioridade, e a estratégia o pondera no custo.
- **Elevador expresso**: cabine com `servedFloors` fixo; `addStop` rejeita andares fora do conjunto e a estimativa devolve "inatendível".
- **Grupos de destino**: o passageiro informa o destino no corredor; a chamada vira `(origem, destino)` e a estratégia agrupa passageiros com destinos próximos na mesma cabine.
- **Concorrência real, com mais fôlego**: um ator por cabine (cada um com sua caixa de mensagens) e um ator despachante. Só vale quando o `tick()` único virar gargalo, o que não acontece com dezenas de cabines.
- **Testes**: como o tempo é um `tick()`, um teste é um laço: dispara eventos, chama `tick()` N vezes e confere `floor()` e o estado. Falhas de inversão e de porta viram testes de unidade fáceis.

## Erros comuns

- Um fio de execução por cabine, compartilhando listas com `synchronized` aqui e ali; sem um dono único do estado o despacho decide com dados velhos ou trava.
- Usar um `List<Integer>` de paradas ordenada à mão; o `TreeMap` já dá "próxima parada acima/abaixo" em O(log n).
- Ignorar a direção da chamada de corredor: a cabine que sobe para no 5 porque alguém quer *descer* do 5 e o passageiro não entra. O mapa de paradas com a direção resolve; sem ele, o sistema parece certo no teste manual e falha no uso.
- Ponto de inversão errado: inverter só no último andar do prédio (SCAN) quando LOOK bastava, ou inverter antes de atender o passageiro que quer ir na direção oposta.
- Inanição: política que sempre prefere o "mais próximo" deixa quem está longe esperando para sempre num prédio movimentado. LOOK limita isso (cada andar é visitado a cada varredura); para garantir, adicione envelhecimento (custo diminui com o tempo de espera).
- Chamada duplicada criando duas paradas ou duas cabines: `addStop` precisa ser idempotente.
- Despachar para cabine sobrecarregada ou fora de serviço, e perder a chamada quando nenhuma está disponível (guarde em `unassigned` e tente de novo).
- Máquina de estados em `if`/`boolean` soltos (`isMoving`, `doorsOpen`) que permitem estados impossíveis, como mover com a porta aberta.
- Construir tudo em torno de `Thread.sleep`, tornando o código intestável.

## Follow-ups do entrevistador

- **Como você muda a política para "mais próximo primeiro" sem alterar `Elevator`?** → Implemento outra `DispatchStrategy`; a política *dentro* da cabine (LOOK) permanece. Se a ordem de paradas também precisar variar, extraio uma interface `StopPolicy` para `pickDirection()`.
- **E se duas chamadas chegam ao mesmo tempo?** → Ambas entram na fila do controlador e são processadas em série no próximo `tick()`; a segunda já enxerga a parada que a primeira adicionou (a estimativa inclui `stops.size()`), então o despacho não escolhe cegamente a mesma cabine.
- **Como evitar que o passageiro de um corredor distante espere para sempre?** → Envelhecimento: o custo estimado de uma cabine para atender uma chamada diminui conforme a idade da chamada, até ela ser a escolha obrigatória.
- **Como você testaria o ponto de inversão?** → Cabine em 0 subindo, com paradas `{3: {DOWN}, 5: {UP}}`. Ela passa direto pelo 3 (o passageiro quer descer e ainda há parada acima), abre no 5 (a direção bate e não há nada acima), inverte e abre no 3. O teste dá `tick()` em laço e confere a sequência de andares em que a porta abriu: `[5, 3]`.
- **Como você lida com falha de energia?** → A cabine tem um estado `OUT_OF_SERVICE`; ao voltar, o estado é recomposto a partir do sensor de andar (a fila de paradas é efêmera e as chamadas são refeitas pelos passageiros). Persistir paradas só vale em sistemas com SLA específico.
- **E 100 cabines e 200 andares?** → O `tick()` continua O(N) cabines por tick. O custo de despacho cresce linearmente com N; se virar problema, particiono o prédio em zonas, cada uma com seu controlador.

## Ligações com o Atlas

- [Máquinas de estado explícitas](../../assuntos/concorrencia-e-estado/14-maquinas-de-estado-explicitas.md): por que modelar `IDLE`/`MOVING`/`DOORS_OPEN` com transições explícitas evita estados impossíveis.
- [Comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): State, Strategy e Command usados na cabine, no despacho e na fila de eventos.
- [Comportamentais: colaboração e travessia](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/05-comportamentais-colaboracao-e-travessia.md): Observer dos painéis de andar e do alarme.
- [Confinamento, imutabilidade e estruturas concorrentes](../../assuntos/concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes.md): por que um único fio dono do estado dispensa travas.
- [Primitivas de sincronização](../../assuntos/concorrencia-e-estado/07-primitivas-de-sincronizacao.md): o que seria necessário se cada cabine tivesse sua própria thread.
- [Aberto/Fechado](../../assuntos/design-de-codigo/06-principios-solid/02-aberto-fechado.md): nova política de despacho sem tocar na cabine.
- [Relógio como dependência](../../assuntos/tempo-dinheiro-e-identificadores/05-relogio-como-dependencia.md): o `tick()` injetado é o que torna o sistema testável.

## Referências

**Blogs**
- Techinterview.org, "Low-Level Design: Elevator System (OOP Design Interview)" — https://www.techinterview.org/post/3233463535/low-level-design-elevator-system/ — embasa: modelagem de cabine com estado e direção separados, heaps/ordem de paradas, SCAN vs LOOK vs "carro mais próximo", fila ou ator por cabine contra travas, extensões (capacidade, VIP, Observer, Command). O código de exemplo da página tem nomes de método inconsistentes e leituras sem trava; não o reaproveitei.
- Educative, "Elevator System Design" — https://www.educative.io/blog/elevator-system-design — embasa: o que o entrevistador avalia (fila de pedidos, comunicação com o controlador central, decisão de escalonamento), Strategy como padrão-chave e a pergunta clássica sobre trocar a política.

**Sites/guias de referência**
- Ashish Pratap Singh, *awesome-low-level-design*, "Design an Elevator System" — https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/elevator-system.md — embasa: requisitos-base (várias cabines, capacidade, prioridade por direção e proximidade, segurança de concorrência) e a divisão controlador/cabine/pedido. A página não nomeia algoritmo nem padrão; essa escolha é minha.
- Hello Interview, "Low-Level Design: Delivery" — https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery — embasa: o roteiro de 35 minutos (requisitos, entidades, classes, implementação, extensibilidade) e a regra de manter cada regra na entidade dona do estado.
- Wikipedia, "Elevator algorithm" — https://en.wikipedia.org/wiki/Elevator_algorithm — embasa: SCAN vs LOOK (inversão no último pedido, não na borda), risco de inanição e a ressalva de que o algoritmo vem de escalonamento de disco.
- Refactoring.Guru, "State" — https://refactoring.guru/design-patterns/state — embasa: State como substituto de condicionais espalhadas, e a ressalva de que é exagero para poucos estados que raramente mudam (razão de eu usar enum com comportamento).
