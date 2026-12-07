---
categoria: orientacao-a-objetos
slug: jogo-da-velha
titulo: "Projete um jogo da velha"
dificuldade: junior
frequencia: alta
atlas: [design-de-codigo/06-principios-solid/01-responsabilidade-unica, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/10-padroes-de-projeto-gof/09-refatoracao-para-padroes-e-uso-excessivo, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, concorrencia-e-estado/14-maquinas-de-estado-explicitas, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu]
---

# Projete um jogo da velha

## Pergunta

Projete as classes de um jogo da velha (tic-tac-toe) para dois jogadores: tabuleiro 3×3, jogadores alternam marcando X e O, vence quem completa uma linha, coluna ou diagonal, e o jogo empata se o tabuleiro enche sem vencedor. A pergunta é pequena de propósito: ela mede **separação de responsabilidades**, **validação de estado** e **bom senso sobre padrões**. A resposta forte é simples, bem delimitada e preparada para a pergunta "e se o tabuleiro for N×N?".

## Requisitos

**Funcionais**
- Tabuleiro 3×3 (tamanho como parâmetro desde o início).
- Dois jogadores, cada um com uma marca (X ou O); X começa; as jogadas alternam.
- Rejeitar jogada ilegal: fora do tabuleiro, célula ocupada, jogador fora da vez, jogo já encerrado.
- Detectar vitória (linha, coluna ou diagonal completa de uma só marca) e empate (tabuleiro cheio sem vencedor).
- A interface (terminal, tela, rede) é separada da lógica do jogo.

**Não funcionais**
- Detecção de vitória em tempo constante por jogada (para o N×N não degradar).
- Lógica testável sem interface.
- Uma partida é uma unidade isolada; várias partidas não compartilham estado.

**Fora de escopo**: jogador de IA, placar entre partidas, jogo em rede, desfazer. Cito como extensões.

## Entidades e responsabilidades

| Entidade | Responsabilidade | Estado |
|---|---|---|
| `Mark` (`'X'` ou `'O'`) | Valor: a marca | nenhum |
| `Position` | Valor: `(row, col)` | linha e coluna |
| `Player` | Quem joga e com qual marca | nome, marca |
| `Board` | Guardar as células; colocar marca; saber se está cheio. Não conhece regras de vitória nem de turno | células, contagem de preenchidas |
| `LineCounters` | Responder "esta jogada completou uma linha?" em O(1) | somas por linha, coluna e diagonais |
| `Game` | Orquestrar: turno, validação, vitória, empate | tabuleiro, contadores, jogador da vez, status |
| `GameStatus` | Resultado: em andamento, vitória (com o vencedor) ou empate | (união discriminada) |

Regra de ouro: cada regra mora na entidade que tem o dado. A célula ocupada é do `Board`; a vez é do `Game`. A interface só chama `Game.play(...)` e desenha o que ele devolve.

## Diagrama de classes

```mermaid
classDiagram
    class Game {
        -Board board
        -LineCounters counters
        -Player[2] players
        -int current
        -GameStatus status
        +currentPlayer Player
        +state GameStatus
        +play(Player, Position) GameStatus
    }
    class Board {
        +size int
        +inBounds(Position) bool
        +isEmpty(Position) bool
        +place(Mark, Position)
        +isFull() bool
        +get(Position) Mark
    }
    class LineCounters {
        -number[] rows
        -number[] cols
        -number diag
        -number anti
        +apply(Mark, Position) bool
    }
    class Player {
        +name string
        +mark Mark
    }
    class GameStatus {
        <<union>>
        IN_PROGRESS
        WON(winner)
        DRAW
    }
    class InvalidMoveError
    Game *-- Board
    Game *-- LineCounters
    Game o-- Player
    Game --> GameStatus
    Game ..> InvalidMoveError : lança
```

## Padrões aplicados

- **Separação de responsabilidades (responsabilidade única)** → `Board` guarda células, `Game` aplica as regras, a interface exibe. É o "padrão" que mais pesa nesta pergunta, e o que o entrevistador de fato quer ver.
- **Estado como dado explícito** → `GameStatus` é uma união discriminada (`IN_PROGRESS`, `WON`, `DRAW`) e cada operação começa com uma guarda que rejeita jogadas quando o jogo acabou. Com três estados e transições de um sentido só, uma classe por estado (State) seria exagero; a guarda é suficiente e mais legível.
- **Objetos de valor** → `Mark` e `Position` são imutáveis e comparados por valor.
- **Contadores incrementais** → técnica, não padrão: em vez de varrer o tabuleiro a cada jogada, mantém-se uma soma por linha, coluna e as duas diagonais (X = +1, O = −1). Uma linha completa de um jogador vira `|soma| = N`.
- **Strategy: conscientemente adiado.** Uma interface `WinRule` com uma única implementação seria abstração sem uso. Ela se paga quando aparecem variantes de regra (k em linha, tabuleiro 3D); descrevo a migração em Extensões. É a regra "padrão só quando o problema pede".
- **Observer: não aplicado.** `play()` devolve o `GameStatus`; a interface redesenha a partir do retorno. Um Observer só se justifica com várias telas ou jogo em rede.

## Solução recomendada

**Decisão**: três classes pequenas (`Board`, `LineCounters`, `Game`) com valores imutáveis; o `Game` valida e orquestra; vitória em **O(1) por jogada** com contadores; **o `Board` é parametrizado por tamanho** desde o início, e os contadores comparam com o tamanho (`N`), que é o número de marcas exigidas.

Por que contadores e não varrer? Num 3×3 varrer 8 linhas é imperceptível. Mas varrer custa O(N) por jogada (ou O(N²) se for ingênuo) e o contador custa O(1), e a pergunta seguinte do entrevistador será quase sempre "e num tabuleiro N×N?". A solução com contadores responde isso sem reescrever nada.

```typescript
type Mark = 'X' | 'O';
type Cell = Mark | null;

interface Position {
  readonly row: number;
  readonly col: number;
}

class Player {
  constructor(readonly name: string, readonly mark: Mark) {}
}

type GameStatus =
  | { readonly kind: 'IN_PROGRESS' }
  | { readonly kind: 'WON'; readonly winner: Player }
  | { readonly kind: 'DRAW' };

class InvalidMoveError extends Error {}

class Board {
  private readonly cells: Cell[][];
  private filled = 0;

  constructor(readonly size: number) {
    if (size < 3) throw new Error('tamanho mínimo é 3');
    this.cells = Array.from({ length: size }, () => Array<Cell>(size).fill(null));
  }

  inBounds({ row, col }: Position): boolean {
    return row >= 0 && row < this.size && col >= 0 && col < this.size;
  }

  isEmpty(p: Position): boolean {
    return this.cells[p.row][p.col] === null;
  }

  place(mark: Mark, p: Position): void {
    if (!this.inBounds(p)) throw new InvalidMoveError('posição fora do tabuleiro');
    if (!this.isEmpty(p)) throw new InvalidMoveError('célula ocupada');
    this.cells[p.row][p.col] = mark;
    this.filled++;
  }

  isFull(): boolean {
    return this.filled === this.size * this.size;
  }

  get({ row, col }: Position): Cell {
    return this.cells[row][col];
  }
}

/**
 * Somas por linha, coluna e diagonais: X = +1, O = -1.
 * Vale quando o número de marcas para vencer é igual ao tamanho do tabuleiro.
 */
class LineCounters {
  private readonly rows: number[];
  private readonly cols: number[];
  private diag = 0;
  private anti = 0;

  constructor(private readonly size: number) {
    this.rows = Array<number>(size).fill(0);
    this.cols = Array<number>(size).fill(0);
  }

  /** Registra a jogada e diz se ela completou uma linha inteira do jogador. */
  apply(mark: Mark, { row, col }: Position): boolean {
    const v = mark === 'X' ? 1 : -1;
    this.rows[row] += v;
    this.cols[col] += v;
    if (row === col) this.diag += v;
    if (row + col === this.size - 1) this.anti += v;
    const n = this.size;
    return (
      Math.abs(this.rows[row]) === n ||
      Math.abs(this.cols[col]) === n ||
      Math.abs(this.diag) === n ||
      Math.abs(this.anti) === n
    );
  }
}

class Game {
  private readonly board: Board;
  private readonly counters: LineCounters;
  private current = 0;
  private status: GameStatus = { kind: 'IN_PROGRESS' };

  constructor(private readonly players: readonly [Player, Player], size = 3) {
    if (players[0].mark === players[1].mark) throw new Error('os jogadores precisam de marcas diferentes');
    this.board = new Board(size);
    this.counters = new LineCounters(size);
  }

  get currentPlayer(): Player {
    return this.players[this.current];
  }

  get state(): GameStatus {
    return this.status;
  }

  play(player: Player, pos: Position): GameStatus {
    if (this.status.kind !== 'IN_PROGRESS') throw new InvalidMoveError('o jogo já terminou');
    if (player !== this.currentPlayer) throw new InvalidMoveError(`não é a vez de ${player.name}`);

    this.board.place(player.mark, pos); // valida limites e célula ocupada; só muda estado se for legal

    if (this.counters.apply(player.mark, pos)) {
      this.status = { kind: 'WON', winner: player };  // vitória na última célula vale mais que empate
    } else if (this.board.isFull()) {
      this.status = { kind: 'DRAW' };
    } else {
      this.current = 1 - this.current;
    }
    return this.status;
  }
}
```

A ordem das verificações em `play` importa por dois motivos: a vitória é testada **antes** do empate (quem preenche a última célula formando uma linha ganha, não empata) e `Board.place` valida antes de os contadores serem tocados, então uma jogada ilegal não corrompe o estado.

**Percurso**: Ana (`X`) e Bruno (`O`). `X(0,0)`: contadores `rows[0]=1, cols[0]=1, diag=1`; não vence; vez de Bruno. `O(0,1)`: `rows[0]=0, cols[1]=-1`; `X(1,1)`: `diag=2, rows[1]=1, cols[1]=0`; `O(0,2)`: `rows[0]=-1, cols[2]=-1, anti=0` (o `X(1,1)` tinha levado `anti` a 1); `X(2,2)`: `diag=3`. `|diag| = 3 = N`, então `apply` devolve `true`, o status vira `WON` com Ana e qualquer nova jogada lança `InvalidMoveError('o jogo já terminou')`.

Testes que valem a pena (unidade, sem interface): cada uma das 8 linhas vencedoras; empate com tabuleiro cheio; vitória na nona jogada (não é empate); célula ocupada não troca a vez; jogador fora da vez; jogo encerrado rejeita jogada; marcas iguais na criação.

## Extensões

- **Tabuleiro N×N**: já suportado. O tamanho é o requisito para vencer; os contadores cuidam do resto.
- **K em linha em tabuleiro maior (por exemplo, 4 em linha num 7×7)**: os contadores **não servem**, porque contam o total de marcas na linha e não as consecutivas (três X separados por um O dariam 3 e pareceriam uma linha). Aqui a solução correta é, a cada jogada, varrer as quatro direções (horizontal, vertical e as duas diagonais) **a partir da última jogada** contando marcas consecutivas dos dois lados: custo O(k) por jogada. Neste ponto extraio `WinRule` (Strategy) com duas implementações (`LineCounters` e `ScanAroundLastMove`).
- **Desfazer**: guardar uma pilha de jogadas (Command leve: cada entrada sabe como se desfazer); desfazer remove a marca, reverte os contadores e a vez, e volta o status a `IN_PROGRESS`.
- **IA**: `Player` ganha uma estratégia de escolha de jogada. No 3×3 o minimax completo é viável (poucas posições); em tabuleiros maiores exige poda alfa-beta e limite de profundidade.
- **Mais de dois jogadores**: o ±1 dos contadores deixa de bastar; passe a um contador por jogador e por linha.
- **Várias partidas simultâneas (servidor)**: um `GameSession` por partida, cada um isolado; dentro de uma partida, as jogadas são serializadas (uma trava por partida ou fila), porque duas jogadas do mesmo jogo ao mesmo tempo seriam uma corrida sobre `current` e o tabuleiro.
- **Interface**: terminal, web ou rede chamam `Game.play`; nada na lógica precisa mudar. Para várias telas observando, aí sim um Observer.
- **Persistência e replay**: a sequência de jogadas é suficiente para reconstruir a partida.

## Erros comuns

- Colocar a regra de vitória e a de turno dentro do `Board`, ou a interface dentro do `Game` (impossibilita testar sem terminal).
- Varrer o tabuleiro inteiro a cada jogada sem pensar em N×N; ou, o oposto, escrever 8 `if` fixos para o 3×3 que não generalizam.
- Testar empate antes de vitória.
- Validar a jogada **depois** de mexer no estado (marca colocada, contador somado, e só então "célula ocupada").
- Aceitar jogada depois do fim, ou do jogador errado.
- Usar *strings* mágicas e `booleans` soltos em vez de tipos para marca e estado.
- Criar State, Strategy, Factory e Observer para um jogo de 40 linhas. Os guias de entrevista avisam que padrão forçado é um erro frequente.
- Dizer que "os contadores funcionam para k em linha". Só funcionam quando k = N.
- Esquecer que o diagonal secundário é `row + col == N − 1`.

## Follow-ups do entrevistador

- **E se o tabuleiro for N×N?** → Mesmo código: `size` é parâmetro e a vitória exige `N` marcas; os contadores já são O(1) por jogada e O(N) de memória.
- **E se for 4 em linha num tabuleiro 7×7?** → Os contadores não bastam (contam total, não consecutivas). Varro as quatro direções a partir da última jogada contando marcas consecutivas; custo O(k) por jogada. Aí extraio `WinRule`.
- **Como você adiciona uma IA?** → Uma estratégia de escolha de jogada para o `Player`. No 3×3 uso minimax com poda alfa-beta; o motor reutiliza `Game` com jogadas desfazíveis.
- **Como você desfaz uma jogada?** → Pilha de jogadas: remover a marca, subtrair o mesmo valor dos contadores tocados, voltar a vez e restaurar `IN_PROGRESS`.
- **Como você testa?** → Unidade sobre `Game`, sem interface, cobrindo as 8 linhas, o empate, a vitória na última célula e todas as jogadas inválidas; o `Board` e o `LineCounters` têm testes próprios curtos.
- **E se dois jogadores jogarem ao mesmo tempo em rede?** → Uma partida é uma seção crítica: serializo as jogadas por partida (fila ou trava) e a segunda é rejeitada como "fora da vez" se chegar depois da primeira.
- **Por que não State?** → Três estados, transições de um sentido só, nenhum comportamento próprio por estado além de "rejeitar": uma guarda no início de `play` resolve sem criar classes. Se aparecessem fases (lobby, pausa, revanche), eu promoveria.

## Ligações com o Atlas

- [Responsabilidade única](../../assuntos/design-de-codigo/06-principios-solid/01-responsabilidade-unica.md): tabuleiro, regras de jogo e interface em classes separadas.
- [Comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): Strategy (regra de vitória), State e Command (desfazer) e quando adotá-los.
- [Refatoração para padrões e uso excessivo](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/09-refatoracao-para-padroes-e-uso-excessivo.md): por que adiei a interface `WinRule` até aparecer a segunda regra.
- [Abstração, duplicação e simplicidade](../../assuntos/design-de-codigo/04-abstracao-duplicacao-e-simplicidade.md): abstração só quando há variação real.
- [Máquinas de estado explícitas](../../assuntos/concorrencia-e-estado/14-maquinas-de-estado-explicitas.md): status explícito e guardas de transição.
- [Estratégia de testes: pirâmide e troféu](../../assuntos/testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu.md): lógica pura testada sem interface.

## Referências

**Blogs**
- Machine Coding Master, "Java LLD: Design Tic-Tac-Toe with O(1) Win Detection" — https://dev.to/machinecodingmaster/java-lld-design-tic-tac-toe-with-o1-win-detection-5gpg — embasa: somas por linha, coluna e diagonais com X = +1 e O = −1; vitória quando o módulo atinge N; o mapeamento da diagonal secundária (`r + c = N − 1`); separação em `Game`, `Board`, `Player` e uma estratégia de vitória. A página não trata empate; acrescentei.
- Techinterview.org, "Low-Level Design: Tic-Tac-Toe Game (OOP Interview)" — https://www.techinterview.org/post/3233463788/lld-tic-tac-toe-game/ — embasa: mesma técnica de contadores, desfazer por pilha de jogadas, IA com minimax e poda alfa-beta, e a ressalva de que os contadores só valem quando o comprimento da vitória é igual a N.

**Sites/guias de referência**
- Ashish Pratap Singh, *awesome-low-level-design*, "Design Tic Tac Toe Game" — https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/tic-tac-toe.md — embasa: requisitos (3×3, dois jogadores, vitória, empate, jogadas ilegais) e a divisão `Player`, `Board`, `Game`; a página não descreve como a vitória é detectada.
- Hello Interview, "Low-Level Design: Delivery" — https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery — embasa: o roteiro de resposta, o status como enum no orquestrador com guardas que rejeitam operações inválidas, e o aviso de que candidatos forçam padrões onde não se pagam.
- Refactoring.Guru, "State" — https://refactoring.guru/design-patterns/state — embasa: State é exagero para poucos estados que raramente mudam, razão de usar guarda e união discriminada aqui.
