---
categoria: orientacao-a-objetos
slug: xadrez
titulo: "Projete um jogo de xadrez"
dificuldade: senior
frequencia: alta
atlas: [design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid/02-aberto-fechado, design-de-codigo/06-principios-solid/03-substituicao-de-liskov, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/08-paradigma-funcional-e-imutabilidade/02-imutabilidade-e-estruturas-persistentes, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos]
---

# Projete um jogo de xadrez

## Pergunta

Modele as classes de um jogo de xadrez para dois jogadores: tabuleiro 8×8, as seis peças, alternância de turnos, rejeição de jogadas ilegais e detecção de xeque-mate e afogamento. É a pergunta de orientação a objetos que mais separa quem decora um diagrama de quem entende onde mora a regra: o difícil não é a hierarquia de peças, é decidir **quem valida uma jogada** quando a legalidade depende do tabuleiro inteiro (o rei não pode ficar em xeque), e como tratar roque, *en passant* e promoção sem espalhar `if`.

## Requisitos

**Funcionais**
- Posição inicial padrão, 16 peças por lado.
- Cada peça gera os próprios movimentos (rei, dama, torre, bispo, cavalo, peão).
- Uma jogada só é aceita se for **legal**: obedece ao movimento da peça e não deixa o próprio rei em xeque.
- Regras especiais: roque (dois lados), *en passant*, promoção (dama, torre, bispo ou cavalo).
- Fim de jogo: xeque-mate, afogamento (empate), material insuficiente (empate), empate por repetição tripla e por 50 lances sem captura nem avanço de peão (ambos **reivindicáveis** pelo jogador, não automáticos).
- Alternância de turnos e histórico de lances.

**Não funcionais / fora de escopo**
- Clareza e testabilidade antes de desempenho: sem bitboards, sem motor de busca, sem relógio, sem rede. Interface gráfica e IA ficam fora; o núcleo expõe uma API que qualquer uma delas consome.
- Núcleo sem I/O e determinístico: mesma posição + mesma jogada = mesmo resultado.

## Entidades e responsabilidades

| Elemento | Responsabilidade |
|---|---|
| `Square` (valor) | Coordenada (coluna 0–7, linha 0–7); imutável. |
| `Piece` (abstrata) e subclasses | Gerar **movimentos pseudolegais** e as casas que atacam, a partir de uma `Position`. Não sabem de xeque. |
| `Move` (valor) | Origem, destino, promoção opcional e tipo (normal, avanço duplo, *en passant*, roque). É o "comando" do lance. |
| `Position` (imutável) | Retrato completo: casas, quem joga, direitos de roque, casa de *en passant*, relógio de meio-lances. `apply(move)` devolve **outra** `Position`. |
| `Rules` | Regra de legalidade: filtra pseudolegais, detecta xeque, classifica o estado (mate, afogamento, empate). |
| `Game` | Orquestra: guarda o histórico de posições, aceita ou rejeita `Move`, expõe estado e reivindicações de empate. |
| `Player` / interface | Fora do núcleo: só produz um `Move` (humano, rede, IA). |

Decisão central: **a peça conhece seu movimento; o tabuleiro/regras conhecem a legalidade.** Se cada peça tentasse checar xeque, as seis classes duplicariam a mesma varredura de ameaças.

## Diagrama de classes

```mermaid
classDiagram
    class Game {
        -List~Position~ history
        -List~Move~ moves
        +play(Move) GameStatus
        +legalMoves() List~Move~
        +status() GameStatus
        +claimDraw() boolean
    }
    class Rules {
        +legalMoves(Position) List~Move~
        +inCheck(Position, Color) boolean
        +status(Position) GameStatus
    }
    class Position {
        -Piece[] cells
        -Color sideToMove
        -Set~CastlingRight~ castling
        -Square enPassant
        -int halfmoveClock
        +at(Square) Piece
        +apply(Move) Position
        +isAttacked(Square, Color) boolean
        +repetitionKey() String
    }
    class Move {
        <<record>>
        Square from
        Square to
        PieceType promotion
        MoveKind kind
    }
    class Square {
        <<record>>
        int file
        int rank
    }
    class Piece {
        <<abstract>>
        +Color color
        +type() PieceType
        +attacks(Position, Square, Consumer~Square~)*
        +pseudoLegalMoves(Position, Square, List~Move~)
        +of(PieceType, Color) Piece$
    }
    class SlidingPiece {
        <<abstract>>
        #directions() int[][]*
    }
    Game --> Rules
    Game o-- Position
    Game o-- Move
    Rules ..> Position
    Position o-- Piece
    Position ..> Move
    Piece <|-- SlidingPiece
    SlidingPiece <|-- Rook
    SlidingPiece <|-- Bishop
    SlidingPiece <|-- Queen
    Piece <|-- Knight
    Piece <|-- King
    Piece <|-- Pawn
```

## Padrões aplicados

- **Polimorfismo (Strategy implícita) em `Piece`**: cada peça sobrescreve `attacks`/`pseudoLegalMoves`; `Rules` percorre peças sem `switch` por tipo. Acrescentar uma peça de variante (ex.: chanceler) é uma classe nova, sem editar as existentes (aberto/fechado). Alternativa: objetos `MovementStrategy` injetados na peça, útil se o mesmo movimento fosse compartilhado por peças diferentes; aqui só a dama combina torre e bispo, e a herança por `SlidingPiece` resolve com menos classes.
- **Command em `Move`**: o lance é um objeto de valor que viaja da interface até `Position.apply`. Dá histórico, notação algébrica e *replay* de graça. O desfazer **não** exige `undo()` por lance porque `Position` é imutável: basta voltar ao elemento anterior do histórico (equivale a um *memento* por lance).
- **Imutabilidade em `Position`**: `apply` devolve uma nova posição. Simular um lance para testar "o rei fica em xeque?" não precisa de desfazer nem de cópia defensiva espalhada; 64 referências copiadas por lance custam nada para este problema.
- **Factory em `Piece.of(tipo, cor)`**: peças são imutáveis (cor e tipo), então são *flyweights* compartilhados; a promoção e a posição inicial usam a mesma fábrica.
- **Objetos de valor** (`Square`, `Move`): igualdade por valor torna `legalMoves().contains(move)` a validação de entrada.
- **State?** Considerei `GameState` com classes `Ongoing`, `Checkmate` etc., mas o estado aqui é uma *função* da posição (`Rules.status`), não um modo com comportamento próprio; um `enum` basta. State vale quando o comportamento muda por modo (ver o caixa eletrônico).

## Solução recomendada

**Decisão**: peças geram movimentos pseudolegais; `Rules` filtra com a técnica "aplica o lance numa cópia e vê se o próprio rei ficou atacado"; `Position` é imutável e carrega todo o estado que as regras especiais exigem (direitos de roque, casa de *en passant*, relógio de meio-lances). O resultado é o desenho mais curto que trata as regras especiais sem exceção espalhada. É a mesma definição que motores usam: lance legal é um lance pseudolegal que não deixa o próprio rei em xeque.

```java
enum Color { WHITE, BLACK; Color opposite() { return this == WHITE ? BLACK : WHITE; } }
enum PieceType { KING, QUEEN, ROOK, BISHOP, KNIGHT, PAWN }
enum MoveKind { NORMAL, DOUBLE_PUSH, EN_PASSANT, CASTLE_KING, CASTLE_QUEEN }
enum GameStatus { ONGOING, CHECK, CHECKMATE, STALEMATE, DRAW_INSUFFICIENT_MATERIAL }

record Square(int file, int rank) {            // 0..7; a1 = (0,0)
    boolean onBoard() { return file >= 0 && file < 8 && rank >= 0 && rank < 8; }
    Square plus(int df, int dr) { return new Square(file + df, rank + dr); }
}

record Move(Square from, Square to, PieceType promotion, MoveKind kind) {
    static Move normal(Square f, Square t) { return new Move(f, t, null, MoveKind.NORMAL); }
}

abstract class Piece {
    private static final Map<String, Piece> CACHE = new ConcurrentHashMap<>();
    final Color color;
    Piece(Color color) { this.color = color; }

    abstract PieceType type();
    /** Casas que a peça ataca (não inclui avanços do peão nem roque). */
    abstract void attacks(Position pos, Square from, Consumer<Square> sink);

    /** Por padrão: toda casa atacada que não tenha peça da mesma cor. */
    void pseudoLegalMoves(Position pos, Square from, List<Move> out) {
        attacks(pos, from, to -> {
            Piece target = pos.at(to);
            if (target == null || target.color != color) out.add(Move.normal(from, to));
        });
    }

    static Piece of(PieceType t, Color c) {    // factory + flyweight
        return CACHE.computeIfAbsent(t + ":" + c, k -> switch (t) {
            case KING -> new King(c);   case QUEEN -> new Queen(c);
            case ROOK -> new Rook(c);   case BISHOP -> new Bishop(c);
            case KNIGHT -> new Knight(c); case PAWN -> new Pawn(c);
        });
    }
}

abstract class SlidingPiece extends Piece {
    SlidingPiece(Color c) { super(c); }
    abstract int[][] directions();
    @Override void attacks(Position pos, Square from, Consumer<Square> sink) {
        for (int[] d : directions()) {
            Square s = from.plus(d[0], d[1]);
            while (s.onBoard()) {
                sink.accept(s);
                if (pos.at(s) != null) break;      // para na primeira peça (captura ou bloqueio)
                s = s.plus(d[0], d[1]);
            }
        }
    }
}
final class Rook extends SlidingPiece {
    Rook(Color c) { super(c); }
    PieceType type() { return PieceType.ROOK; }
    int[][] directions() { return new int[][]{{1,0},{-1,0},{0,1},{0,-1}}; }
}
// Bishop: diagonais; Queen: as oito direções. Knight e King: saltos fixos de 1 passo.

final class King extends Piece {
    King(Color c) { super(c); }
    PieceType type() { return PieceType.KING; }
    @Override void attacks(Position pos, Square from, Consumer<Square> sink) {
        for (int df = -1; df <= 1; df++) for (int dr = -1; dr <= 1; dr++) {
            Square s = from.plus(df, dr);
            if ((df != 0 || dr != 0) && s.onBoard()) sink.accept(s);
        }
    }
    @Override void pseudoLegalMoves(Position pos, Square from, List<Move> out) {
        super.pseudoLegalMoves(pos, from, out);
        int r = from.rank();
        Color enemy = color.opposite();
        // O destino do roque é validado pelo filtro geral (rei não pode terminar em xeque).
        if (pos.canCastle(color, true) && pos.emptyBetween(from, new Square(7, r))
                && !pos.isAttacked(from, enemy) && !pos.isAttacked(new Square(5, r), enemy))
            out.add(new Move(from, new Square(6, r), null, MoveKind.CASTLE_KING));
        if (pos.canCastle(color, false) && pos.emptyBetween(from, new Square(0, r))
                && !pos.isAttacked(from, enemy) && !pos.isAttacked(new Square(3, r), enemy))
            out.add(new Move(from, new Square(2, r), null, MoveKind.CASTLE_QUEEN));
    }
}

final class Pawn extends Piece {
    Pawn(Color c) { super(c); }
    PieceType type() { return PieceType.PAWN; }
    private int dir() { return color == Color.WHITE ? 1 : -1; }

    @Override void attacks(Position pos, Square from, Consumer<Square> sink) {
        for (int df : new int[]{-1, 1}) {
            Square s = from.plus(df, dir());
            if (s.onBoard()) sink.accept(s);
        }
    }
    @Override void pseudoLegalMoves(Position pos, Square from, List<Move> out) {
        int lastRank = color == Color.WHITE ? 7 : 0, startRank = color == Color.WHITE ? 1 : 6;
        Square one = from.plus(0, dir());
        if (one.onBoard() && pos.at(one) == null) {
            addWithPromotion(from, one, lastRank, MoveKind.NORMAL, out);
            Square two = from.plus(0, 2 * dir());
            if (from.rank() == startRank && pos.at(two) == null)
                out.add(new Move(from, two, null, MoveKind.DOUBLE_PUSH));
        }
        attacks(pos, from, to -> {
            Piece target = pos.at(to);
            if (target != null && target.color != color)
                addWithPromotion(from, to, lastRank, MoveKind.NORMAL, out);
            else if (target == null && to.equals(pos.enPassantTarget()))
                out.add(new Move(from, to, null, MoveKind.EN_PASSANT));
        });
    }
    private void addWithPromotion(Square f, Square t, int lastRank, MoveKind k, List<Move> out) {
        if (t.rank() != lastRank) { out.add(new Move(f, t, null, k)); return; }
        for (PieceType p : List.of(PieceType.QUEEN, PieceType.ROOK, PieceType.BISHOP, PieceType.KNIGHT))
            out.add(new Move(f, t, p, k));
    }
}

/** Retrato imutável. Todo estado que as regras especiais exigem mora aqui. */
final class Position {
    private final Piece[] cells;                 // índice = rank * 8 + file
    private final Color sideToMove;
    private final Set<String> castling;          // "WK","WQ","BK","BQ"
    private final Square enPassant;              // casa por onde o peão passou, ou null
    private final int halfmoveClock;

    Piece at(Square s) { return cells[s.rank() * 8 + s.file()]; }
    Color sideToMove() { return sideToMove; }
    Square enPassantTarget() { return enPassant; }
    boolean canCastle(Color c, boolean kingSide) { return castling.contains((c == Color.WHITE ? "W" : "B") + (kingSide ? "K" : "Q")); }

    boolean isAttacked(Square target, Color by) {
        boolean[] hit = {false};
        for (int i = 0; i < 64 && !hit[0]; i++) {
            Piece p = cells[i];
            if (p != null && p.color == by)
                p.attacks(this, new Square(i % 8, i / 8), s -> { if (s.equals(target)) hit[0] = true; });
        }
        return hit[0];
    }

    Position apply(Move m) {
        Piece[] next = cells.clone();
        Piece moving = at(m.from());
        boolean capture = at(m.to()) != null;
        next[idx(m.from())] = null;
        int r = m.from().rank();
        switch (m.kind()) {
            case EN_PASSANT -> { next[idx(new Square(m.to().file(), r))] = null; capture = true; }
            case CASTLE_KING -> { next[idx(new Square(5, r))] = next[idx(new Square(7, r))]; next[idx(new Square(7, r))] = null; }
            case CASTLE_QUEEN -> { next[idx(new Square(3, r))] = next[idx(new Square(0, r))]; next[idx(new Square(0, r))] = null; }
            default -> { }
        }
        next[idx(m.to())] = m.promotion() == null ? moving : Piece.of(m.promotion(), moving.color);
        Square ep = m.kind() == MoveKind.DOUBLE_PUSH ? new Square(m.to().file(), (r + m.to().rank()) / 2) : null;
        int clock = (moving.type() == PieceType.PAWN || capture) ? 0 : halfmoveClock + 1;
        return new Position(next, sideToMove.opposite(), revokeRights(m), ep, clock);
    }
    // revokeRights: tabela casa -> direitos perdidos (e1: WK,WQ; a1: WQ; h1: WK; e8; a8; h8),
    // aplicada à origem E ao destino (capturar a torre na casa de origem também revoga).
    // Omitidos por brevidade: initial(), cellAt(i), emptyBetween, kingSquare, insufficientMaterial,
    // halfmoveClock() e repetitionKey() (casas + vez + roque + en passant).
}

final class Rules {
    static List<Move> legalMoves(Position pos) {
        List<Move> pseudo = new ArrayList<>();
        for (int i = 0; i < 64; i++) {
            Piece p = pos.cellAt(i);
            if (p != null && p.color == pos.sideToMove()) p.pseudoLegalMoves(pos, new Square(i % 8, i / 8), pseudo);
        }
        Color me = pos.sideToMove();
        return pseudo.stream().filter(m -> !inCheck(pos.apply(m), me)).toList();   // simula e testa o próprio rei
    }
    static boolean inCheck(Position pos, Color c) {
        return pos.isAttacked(pos.kingSquare(c), c.opposite());
    }
    static GameStatus status(Position pos) {
        boolean check = inCheck(pos, pos.sideToMove());
        if (legalMoves(pos).isEmpty()) return check ? GameStatus.CHECKMATE : GameStatus.STALEMATE;
        if (pos.insufficientMaterial()) return GameStatus.DRAW_INSUFFICIENT_MATERIAL;
        return check ? GameStatus.CHECK : GameStatus.ONGOING;
    }
}

final class Game {
    private final Deque<Position> history = new ArrayDeque<>(List.of(Position.initial()));
    private final List<Move> moves = new ArrayList<>();

    GameStatus play(Move m) {
        Position cur = history.peek();
        if (Rules.status(cur) == GameStatus.CHECKMATE || Rules.status(cur) == GameStatus.STALEMATE)
            throw new IllegalStateException("partida encerrada");
        if (!Rules.legalMoves(cur).contains(m)) throw new IllegalMoveException(m);   // validação = pertinência
        history.push(cur.apply(m));
        moves.add(m);
        return Rules.status(history.peek());
    }
    boolean claimDraw() {   // 50 lances (100 meio-lances) ou 3 ocorrências da mesma posição
        Position cur = history.peek();
        long reps = history.stream().filter(p -> p.repetitionKey().equals(cur.repetitionKey())).count();
        return cur.halfmoveClock() >= 100 || reps >= 3;
    }
}
```

Teste mínimo que vale incluir (cada um de uma regra que costuma quebrar): mate do pastor termina em `CHECKMATE`; rei sem lance e fora de xeque dá `STALEMATE`; peça cravada não pode sair da linha; roque negado se a casa de passagem está atacada; *en passant* só no lance imediatamente seguinte ao avanço duplo; promoção gera quatro lances por destino.

## Extensões

- **Notação e persistência**: `Position` ↔ FEN (seis campos: casas, vez, roque, *en passant*, relógio de meio-lances, número do lance) e `Move` ↔ notação algébrica (SAN). O desenho já guarda exatamente esses campos, então a conversão é mecânica.
- **Desfazer/refazer**: já existe pelo histórico imutável; a IA ou um modo "treino" só navega pelo `Deque`.
- **IA**: `Player` vira interface com `Move choose(Position)`; busca minimax usa `Rules.legalMoves` e `apply` sem tocar no núcleo. Nessa fase vale trocar a matriz por *bitboards* e gerar lances legais direto, mas é otimização medida, não o desenho inicial.
- **Relógio e tempo**: decorador de `Game` (`ClockedGame`) que perde por tempo; mantém o núcleo sem relógio.
- **Variantes** (Chess960, peças novas): novas subclasses de `Piece` e outra fábrica de posição inicial; o roque é o ponto que mais muda.
- **Multiplayer**: `Game` é a unidade de consistência; serialize `play` por partida (uma fila por jogo) e valide lances **sempre no servidor**.

## Erros comuns

- Cada peça tenta verificar xeque dentro de `canMove`: lógica duplicada seis vezes e nenhum lugar para cravamento (peça cravada), xeque duplo ou roque.
- Esquecer que "não deixar o rei em xeque" vale também para o rei que se move e para capturas *en passant* (a captura retira **dois** peões da mesma linha e pode expor o rei horizontalmente).
- Tratar `Piece` com posição própria (`row`, `col` dentro da peça) e `Board` com a mesma posição: duas fontes da verdade que divergem.
- Detectar mate sem checar se há lance **legal**: "rei em xeque e rei sem casa livre" ignora captura do atacante e interposição.
- Modelar roque sem estado: precisa saber se rei/torre já se moveram, e a torre capturada em casa de origem também perde o direito.
- Promoção fixa em dama (aceitável como simplificação declarada, errada como regra: subpromoção para cavalo dá xeque-mate em posições reais).
- Mutar o tabuleiro para testar o lance e esquecer de desfazer em caminhos de exceção.
- Colocar regras de turno, regra e interface num único `ChessGame` com mil linhas.

## Follow-ups do entrevistador

- **Como você faz desfazer?** → `Position` imutável e histórico: desfazer é descartar o topo. Com tabuleiro mutável eu guardaria um registro por lance (peça capturada, direitos anteriores, casa de *en passant*, relógio) e aplicaria o inverso.
- **Como detectar repetição tripla?** → `repetitionKey()` com casas, vez, direitos de roque e casa de *en passant* (sem os contadores), contada num `Map<String,Integer>` mantido junto ao histórico. Pela regra, o *en passant* só entra na chave se a captura for realmente possível.
- **Como validar xeque-mate com eficiência?** → Mate = em xeque e `legalMoves` vazio. A geração custa poucas dezenas de lances por posição; só vale otimizar (máscaras de ataque incrementais, cravamentos pré-computados) quando um motor de busca exigir milhões de nós por segundo.
- **Onde entra a IA?** → Ela consome `Rules.legalMoves` e `Position.apply`; nenhuma classe do núcleo muda. Esse é o teste de que a fronteira está certa.
- **E se quisermos adicionar uma peça nova?** → Subclasse de `Piece` com `attacks`/`pseudoLegalMoves` e uma linha na fábrica. Se o `switch` por tipo aparecer em `Rules`, o desenho falhou.
- **Quem valida a jogada no multiplayer?** → O servidor, sempre, com a mesma `Rules`; o cliente só pré-valida por ergonomia.
- **Por que não herdar `Queen` de `Rook` e `Bishop`?** → Herança múltipla de implementação não existe em Java e acopla duas peças; as direções da dama são a união das duas listas, e `SlidingPiece` já expressa isso.

## Ligações com o Atlas

- [Fundamentos de orientação a objetos](../../assuntos/design-de-codigo/05-fundamentos-de-orientacao-a-objetos.md): encapsulamento, polimorfismo e responsabilidade de cada classe do modelo.
- [Aberto-fechado](../../assuntos/design-de-codigo/06-principios-solid/02-aberto-fechado.md): por que uma peça nova não deve alterar `Rules`.
- [Substituição de Liskov](../../assuntos/design-de-codigo/06-principios-solid/03-substituicao-de-liskov.md): toda subclasse de `Piece` precisa honrar o contrato de `attacks` e `pseudoLegalMoves`.
- [Comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): `Move` como comando e a diferença entre estratégia e estado.
- [Entidades e objetos de valor](../../assuntos/design-de-codigo/12-entidades-e-objetos-de-valor.md): `Square` e `Move` como valores com igualdade estrutural.
- [Imutabilidade e estruturas persistentes](../../assuntos/design-de-codigo/08-paradigma-funcional-e-imutabilidade/02-imutabilidade-e-estruturas-persistentes.md): `Position` imutável como base de desfazer e simulação.
- [Contratos, invariantes e modelagem com tipos](../../assuntos/design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos.md): "o rei próprio nunca fica em xeque após o lance" como invariante da posição.

## Referências

**Livros**
- Martin Fowler, *Patterns of Enterprise Application Architecture*, padrão "Money" (objeto de valor imutável com regras próprias) — https://martinfowler.com/eaaCatalog/money.html — embasa: a ideia geral de objeto de valor imutável usada para `Square` e `Move` (a página trata de dinheiro; a aplicação a xadrez é escolha de projeto).

**Blogs**
- Nishchal Nishant, *System Design / LLD Problems* (lista de problemas priorizados) — https://nishchalnishant.gitbook.io/system-design/lld-problems/problems — embasa: classificar o xadrez como "motor de regras" com hierarquia de peças, validação de lances e controle de turno.

**Sites/guias de referência**
- Ashish Pratap Singh, *awesome-low-level-design*, problema "Chess Game" — https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/chess-game.md — embasa: requisitos clássicos (16 peças, mate/afogamento, turnos), `Piece` abstrata com `canMove` polimórfico, `Move` como objeto e o aviso de que roque, *en passant* e promoção ficam fora da versão básica.
- Chess Programming Wiki, "Legal Move" — https://www.chessprogramming.org/Legal_Move — embasa: lance legal = pseudolegal que não deixa o próprio rei em xeque; teste após fazer o lance; casos de cravamento e *en passant*.
- Chess Programming Wiki, "Forsyth-Edwards Notation" — https://www.chessprogramming.org/Forsyth-Edwards_Notation — embasa: os seis campos do estado da posição (casas, vez, roque, *en passant*, meio-lances, número do lance).
- Wikipedia, "Rules of chess" — https://en.wikipedia.org/wiki/Rules_of_chess — embasa: condições do roque, *en passant*, promoção, xeque/mate/afogamento e empates (repetição, 50 lances, material insuficiente).
- Refactoring.Guru, "Command" — https://refactoring.guru/design-patterns/command — embasa: lance como objeto, histórico e desfazer por pilha de comandos ou restauração de estado.
