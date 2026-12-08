---
categoria: orientacao-a-objetos
slug: gerenciador-de-tarefas-kanban
titulo: "Projete um gerenciador de tarefas estilo Kanban/Trello"
dificuldade: pleno
frequencia: alta
atlas: [design-de-codigo/13-agregados, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/15-eventos-de-dominio-no-codigo, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/10-padroes-de-projeto-gof/05-comportamentais-colaboracao-e-travessia, design-de-codigo/18-repository, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, sistemas-distribuidos-e-consistencia/19-crdts]
---

# Projete um gerenciador de tarefas estilo Kanban/Trello

## Pergunta

Projete as classes de um gerenciador de tarefas como o Trello: quadros com colunas, colunas com cartões, cartões que se movem entre colunas, atribuição a membros e histórico de atividades. A pergunta aparece em duas versões: "máquina de código" de 1h30 com comandos de texto, e rodada de 45 minutos de quadro branco. Vale para as duas, porque o que se avalia é o mesmo: fronteira de consistência, onde mora cada regra e como o desenho aguenta o próximo requisito.

## Requisitos

**Funcionais**
- Criar, renomear e excluir quadros. Quadro tem visibilidade (público/privado) e membros com papel (dono, membro, leitor).
- Criar, renomear, reordenar e excluir colunas. Coluna pode ter **limite de trabalho em andamento** (WIP): recusa novo cartão quando cheia.
- Criar, editar e excluir cartões (título, descrição, prazo). Cartões têm **ordem** dentro da coluna.
- Mover cartão para outra coluna **do mesmo quadro**, numa posição escolhida.
- Atribuir e desatribuir um cartão a um membro **do quadro**.
- Excluir um pai remove os filhos (quadro leva colunas, coluna leva cartões).
- Buscar e filtrar cartões (por responsável, prazo, coluna, texto).
- Histórico de atividades do quadro (quem moveu o quê e quando) e notificação ao responsável.

**Não funcionais**
- Duas pessoas movendo cartões ao mesmo tempo não corrompem o quadro (cartão em dois lugares ou em nenhum).
- Só quem tem papel suficiente altera o quadro.
- Novas regras (prazo vencido, etiquetas, automações) sem reescrever o núcleo.

**Fora de escopo** (extensões): comentários, anexos, checklists, workspaces, automações, notificação por e-mail, tempo real entre clientes, interface.

## Entidades e responsabilidades

| Classe | Responsabilidade | Observação |
|---|---|---|
| `Board` | **Raiz do agregado.** Dona das colunas, dos membros e das regras que cruzam cartões: mover, atribuir, impor papéis. Registra eventos. | única porta de entrada para alterar colunas e cartões |
| `Column` | Guarda a sequência ordenada de cartões e aplica o limite WIP. | só o `Board` a manipula |
| `Card` | Dados do cartão e regras próprias (título não vazio, atribuir/desatribuir). | não conhece a coluna em que está |
| `Member` (id + papel) | Quem participa do quadro e com que permissão. | objeto de valor dentro do `Board` |
| `BoardEvent` | Fato ocorrido (cartão criado, movido, atribuído). Imutável. | alimenta histórico e notificação |
| `BoardRepository` | Carrega e salva o agregado inteiro, com controle de versão. | porta; a implementação é detalhe |
| `BoardService` | Caso de uso: carrega, chama o `Board`, salva, publica os eventos. Trata conflito de versão. | sem regra de negócio |
| `EventHandler` | Quem reage a eventos: histórico, notificação. | Observer |

A decisão central, e a que mais pontua: **`Board` é a raiz do agregado e `Card` não tem referência para a coluna**. Quem sabe onde um cartão está é a coluna que o contém; a posição é um fato da lista, não do cartão. Assim há uma fonte de verdade para "onde está o cartão" (a lista) e **mover é uma operação do quadro**, atômica por construção: tirar de uma lista e inserir noutra acontece no mesmo método, sobre o mesmo objeto, e o repositório salva o quadro como uma unidade. Isso fecha o problema de "cartão em dois lugares" que aparece quando cada lista tem seu próprio lock e o movimento passa por duas listas.

Regras como "mover só dentro do mesmo quadro" e "responsável precisa ser membro" deixam de ser verificações espalhadas: a primeira é impossível por construção (o método existe no `Board`, que só enxerga suas colunas); a segunda vive no `Board.assign`.

## Diagrama de classes

```mermaid
classDiagram
    class Board {
        -String id
        -String name
        -long version
        -Map~String,Role~ members
        -List~Column~ columns
        -List~BoardEvent~ pending
        +addMember(actor, userId, role)
        +addColumn(actor, name, wipLimit)
        +createCard(actor, columnId, title) Card
        +moveCard(actor, cardId, toColumnId, index)
        +assign(actor, cardId, assigneeId)
        +findCards(CardFilter) List~Card~
        +pullEvents() List~BoardEvent~
    }
    class Column {
        -String id
        -String name
        -int wipLimit
        -List~Card~ cards
        +insert(card, index)
        +remove(cardId) Removed
        +hasRoom() boolean
    }
    class Card {
        -String id
        -String title
        -String assigneeId
        -Date dueDate
        +rename(title)
        +assignTo(userId)
    }
    class BoardEvent {
        <<union>>
        CardCreated
        CardMoved
        CardAssigned
    }
    class BoardRepository {
        <<interface>>
        +get(boardId) Board
        +save(board, expectedVersion)
    }
    class BoardService {
        +moveCard(cmd)
    }
    class EventHandler {
        <<interface>>
        +handle(BoardEvent)
    }
    class ActivityLog
    class AssigneeNotifier
    Board "1" *-- "many" Column
    Column "1" *-- "many" Card
    Board ..> BoardEvent : registra
    BoardService --> BoardRepository
    BoardService --> Board
    BoardService --> EventHandler : publica
    ActivityLog ..|> EventHandler
    AssigneeNotifier ..|> EventHandler
```

## Padrões aplicados

- **Agregado (DDD)** → `Board` com `Column` e `Card` dentro: uma fronteira de consistência, uma unidade de persistência, uma versão. É a resposta de verdade à pergunta de concorrência.
- **Observer, via eventos de domínio** → o `Board` registra fatos; `BoardService` os entrega a `EventHandler`s (histórico, notificação) **depois** de salvar. O quadro não conhece quem escuta, e adicionar um assinante não toca no núcleo. Registrar e depois publicar evita notificar uma alteração que não foi gravada.
- **Repository** → `BoardRepository` esconde o armazenamento; o serviço só vê "carregar e salvar o agregado".
- **Controle otimista de concorrência** → coluna `version` no quadro; `save` falha se a versão mudou. O serviço relê, reaplica a operação e tenta de novo.
- **Command** (extensão: desfazer) → cada ação do usuário vira objeto com `apply` e `undo`.
- **Predicados compostos (estilo Specification)** → `CardFilter` como função `(Card, columnId) => boolean` combinável com `and`/`or`; filtros novos não alteram o `Board`.
- **Singleton: não usado.** Soluções de referência fazem o gerenciador ser instância única; aqui o serviço é injetado e o estado mora no agregado carregado.

## Solução recomendada

**Decisão**: agregado `Board` que impõe papéis, limite WIP e movimento atômico; ordem do cartão = **posição na lista da coluna**; eventos de domínio coletados no agregado e publicados pelo serviço depois de salvar; **concorrência otimista por versão do quadro**; filtros por predicado.

Linguagem: TypeScript.

```ts
type Id = string;
type Role = "OWNER" | "MEMBER" | "VIEWER";
const RANK: Record<Role, number> = { VIEWER: 0, MEMBER: 1, OWNER: 2 };

class DomainError extends Error {}
class VersionConflict extends Error {}

type BoardEvent =
  | { type: "CardCreated"; cardId: Id; columnId: Id; actor: Id; at: Date }
  | { type: "CardMoved"; cardId: Id; from: Id; to: Id; index: number; actor: Id; at: Date }
  | { type: "CardAssigned"; cardId: Id; assigneeId: Id | null; actor: Id; at: Date };

class Card {
  private assigneeId: Id | null = null;
  constructor(readonly id: Id, private title: string, private dueDate: Date | null = null) {
    this.rename(title);
  }
  rename(title: string): void {
    if (!title.trim()) throw new DomainError("título obrigatório");
    this.title = title.trim();
  }
  assignTo(userId: Id | null): void { this.assigneeId = userId; }
  get assignee(): Id | null { return this.assigneeId; }
  get due(): Date | null { return this.dueDate; }
  get name(): string { return this.title; }
}

class Column {
  private cards: Card[] = [];
  constructor(readonly id: Id, public name: string, private wipLimit: number | null = null) {}

  hasRoom(): boolean { return this.wipLimit === null || this.cards.length < this.wipLimit; }
  has(cardId: Id): boolean { return this.cards.some(c => c.id === cardId); }
  list(): readonly Card[] { return this.cards; }

  insert(card: Card, index: number = this.cards.length): void {
    const at = Math.max(0, Math.min(index, this.cards.length));  // posição fora do intervalo vai para a ponta
    this.cards.splice(at, 0, card);
  }
  remove(cardId: Id): Card {
    const i = this.cards.findIndex(c => c.id === cardId);
    if (i < 0) throw new DomainError(`cartão ${cardId} não está na coluna ${this.id}`);
    return this.cards.splice(i, 1)[0];
  }
}

class Board {
  private pending: BoardEvent[] = [];
  constructor(
    readonly id: Id,
    private members: Map<Id, Role>,
    private columns: Column[],
    public version: number,
    private now: () => Date,           // relógio injetado
    private newId: () => Id,
  ) {}

  createCard(actor: Id, columnId: Id, title: string): Card {
    this.require(actor, "MEMBER");
    const col = this.column(columnId);
    if (!col.hasRoom()) throw new DomainError(`coluna ${col.name} atingiu o limite WIP`);
    const card = new Card(this.newId(), title);
    col.insert(card);
    this.pending.push({ type: "CardCreated", cardId: card.id, columnId, actor, at: this.now() });
    return card;
  }

  moveCard(actor: Id, cardId: Id, toColumnId: Id, index?: number): void {
    this.require(actor, "MEMBER");
    const from = this.columns.find(c => c.has(cardId));
    if (!from) throw new DomainError(`cartão ${cardId} não existe neste quadro`);
    const to = this.column(toColumnId);
    if (from !== to && !to.hasRoom()) {                 // valida ANTES de mexer em qualquer lista
      throw new DomainError(`coluna ${to.name} atingiu o limite WIP`);
    }
    const card = from.remove(cardId);
    to.insert(card, index);
    this.pending.push({ type: "CardMoved", cardId, from: from.id, to: to.id,
                        index: index ?? to.list().length - 1, actor, at: this.now() });
  }

  assign(actor: Id, cardId: Id, assigneeId: Id | null): void {
    this.require(actor, "MEMBER");
    if (assigneeId !== null && !this.members.has(assigneeId)) {
      throw new DomainError("responsável precisa ser membro do quadro");
    }
    this.card(cardId).assignTo(assigneeId);
    this.pending.push({ type: "CardAssigned", cardId, assigneeId, actor, at: this.now() });
  }

  findCards(filter: CardFilter): Card[] {
    return this.columns.flatMap(col => col.list().filter(card => filter(card, col.id)));
  }

  pullEvents(): BoardEvent[] { const out = this.pending; this.pending = []; return out; }

  private column(id: Id): Column {
    const c = this.columns.find(col => col.id === id);
    if (!c) throw new DomainError(`coluna ${id} não existe neste quadro`);
    return c;
  }
  private card(id: Id): Card {
    for (const col of this.columns) { const c = col.list().find(x => x.id === id); if (c) return c; }
    throw new DomainError(`cartão ${id} não existe neste quadro`);
  }
  private require(actor: Id, min: Role): void {
    const role = this.members.get(actor);
    if (!role || RANK[role] < RANK[min]) throw new DomainError("sem permissão");
  }
}

type CardFilter = (card: Card, columnId: Id) => boolean;
const and = (...fs: CardFilter[]): CardFilter => (c, col) => fs.every(f => f(c, col));
const assignedTo = (u: Id): CardFilter => c => c.assignee === u;
const overdue = (now: Date): CardFilter => c => c.due !== null && c.due < now;
```

Serviço de aplicação: sem regra de negócio, só orquestração e tratamento do conflito.

```ts
interface BoardRepository {
  get(id: Id): Promise<Board>;
  save(board: Board, expectedVersion: number): Promise<void>;   // UPDATE ... WHERE id=? AND version=?
}
interface EventHandler { handle(e: BoardEvent): Promise<void>; }

class BoardService {
  constructor(private repo: BoardRepository, private handlers: EventHandler[]) {}

  async moveCard(boardId: Id, actor: Id, cardId: Id, toColumnId: Id, index?: number): Promise<void> {
    for (let attempt = 0; attempt < 3; attempt++) {
      const board = await this.repo.get(boardId);
      const loaded = board.version;
      board.moveCard(actor, cardId, toColumnId, index);          // regras de domínio
      try {
        await this.repo.save(board, loaded);                     // lança VersionConflict se mudou
      } catch (e) {
        if (e instanceof VersionConflict) continue;              // relê e reaplica
        throw e;
      }
      for (const ev of board.pullEvents()) {
        for (const h of this.handlers) await h.handle(ev);       // só depois de gravar
      }
      return;
    }
    throw new DomainError("quadro alterado por outras pessoas; tente de novo");
  }
}
```

Duas decisões de projeto, ditas explicitamente:

1. **Ordem = posição na lista**, não um número gravado em cada cartão. Em memória é o mais simples e correto. Se a ordem for persistida e editada por vários clientes ao mesmo tempo, troca-se por índice fracionário (ver Extensões).
2. **Localizar um cartão é uma varredura** das colunas. Um quadro tem dezenas de colunas e centenas de cartões; um índice `cartão → coluna` criaria a segunda fonte de verdade que acabei de evitar. Só mudo se o perfil mostrar.

## Extensões

- **Desfazer/refazer (Command)**: cada ação do usuário vira um comando que guarda o necessário para inverter. Para mover: coluna e posição de origem. A pilha de desfazer é por usuário e sessão, e `undo` passa pelo mesmo `Board.moveCard`, então as regras (WIP, papéis) continuam valendo e o desfazer pode falhar legitimamente.

```ts
interface Command { apply(b: Board): void; undo(b: Board): void; }
class MoveCard implements Command {
  constructor(private actor: Id, private cardId: Id, private fromCol: Id, private fromIdx: number,
              private toCol: Id, private toIdx?: number) {}
  apply(b: Board) { b.moveCard(this.actor, this.cardId, this.toCol, this.toIdx); }
  undo(b: Board)  { b.moveCard(this.actor, this.cardId, this.fromCol, this.fromIdx); }
}
```

- **Ordem persistida e edição simultânea**: usar **índice fracionário** (a chave do cartão é uma string que ordena entre a do vizinho anterior e a do seguinte), de modo que mover vira escrever um único valor, não renumerar a coluna. O custo conhecido: o índice pode crescer com muitas inserções no mesmo ponto (reequilibrar de vez em quando), dois clientes podem produzir o mesmo índice (o servidor desempata) e inserções concorrentes podem se intercalar.
- **Tempo real**: o serviço publica os mesmos `BoardEvent` por WebSocket; clientes aplicam o evento em vez de recarregar. Conflito entre edições simultâneas do mesmo campo: *last-writer-wins* por campo, ou CRDT se for colaboração de texto.
- **Workflow explícito**: se a coluna passar a significar estado com transições proibidas (ex.: de "Pronto" não volta a "Fazendo"), `Column` ganha uma tabela de transições permitidas no `Board`; não vale criar classes de estado enquanto for só uma tabela.
- **Automações**: "ao mover para Revisão, atribuir ao revisor" é um `EventHandler` novo que chama o serviço; o núcleo não muda.
- **Etiquetas e prioridade**: campos novos em `Card` e predicados novos em `CardFilter`.
- **Quadro muito grande**: se o agregado inteiro ficar caro de carregar, divide-se em quadro (metadados e membros) e coluna como agregado próprio, perdendo a atomicidade do movimento entre colunas. Só se justifica quando o número de cartões por quadro cruzar milhares.
- **Auditoria durável**: `ActivityLog` grava os eventos em tabela append-only, com ator e instante; mesma fonte alimenta o "histórico do cartão".

## Erros comuns

- Cada `Column` com seu próprio lock e `moveCard` removendo de uma e inserindo na outra: a janela entre as duas operações deixa o cartão em nenhuma lista, ou nas duas. Mover é operação do agregado.
- `Card` guardando `columnId` e a coluna guardando a lista de cartões: duas verdades que divergem após a primeira falha parcial.
- Validar o limite WIP depois de remover o cartão da origem, deixando o quadro inconsistente quando a validação falha.
- Mover entre quadros diferentes por acidente: a regra "mesmo quadro" deve ser impossível por construção, não um `if` lembrado em cada chamada.
- Regras de negócio no serviço, que vira um script de transação, e `Board` vira saco de dados.
- Notificar antes de gravar: o usuário recebe aviso de algo que foi desfeito por conflito.
- Singleton `TaskManager` com `ConcurrentHashMap` e `CopyOnWriteArrayList`: resolve a estrutura de dados, não a consistência do movimento nem a persistência.
- Lista de colunas em mapa sem ordem (`HashMap`), perdendo a ordem pedida pelo requisito.
- Padrões demais (Factory, Builder, Visitor) sem decisão real por trás.
- Esquecer papéis e permissões, tratando todo membro como dono.

## Follow-ups do entrevistador

- **Duas pessoas movem o mesmo cartão ao mesmo tempo. O que acontece?** → Cada uma carrega o quadro com a versão N. A primeira a salvar vence (versão N+1); a segunda toma `VersionConflict`, o serviço relê o quadro já alterado e reaplica o comando; se o cartão já foi movido, a regra de domínio responde com erro claro.
- **Por que versão do quadro inteiro e não do cartão?** → Porque a invariante (cartão em exatamente uma coluna, limite WIP) cruza colunas. Versão por cartão não detecta duas entradas simultâneas numa coluna com uma vaga só. O custo é contenção em quadros muito ativos; mitigação: retentativa curta e, se necessário, agregados menores.
- **Como implementaria desfazer?** → Command com `apply` e `undo`, pilha por usuário; `undo` reexecuta pelo agregado, então pode falhar por regra (coluna cheia) e a interface precisa tratar isso.
- **Como o histórico de atividades é gerado sem sujar o `Board`?** → Eventos de domínio registrados pelo agregado e publicados pelo serviço depois de gravar; o `ActivityLog` é um assinante.
- **Como ordenaria cartões numa coluna com 5.000 itens e vários clientes?** → Índice fracionário por cartão: mover escreve um valor só; reequilibrar quando as chaves ficarem longas.
- **Como filtrar por "atrasados e meus"?** → Predicados combinados: `and(assignedTo(eu), overdue(agora))`. Se a busca virar texto livre sobre milhares de cartões, sai da memória e vai para um índice de busca alimentado pelos mesmos eventos.
- **Onde entram permissões?** → No `Board`, que conhece os membros e papéis; o serviço só repassa o ator.

## Ligações com o Atlas

- [Agregados](../../assuntos/design-de-codigo/13-agregados.md): raiz, fronteira de consistência e por que mover é operação do quadro.
- [Entidades e objetos de valor](../../assuntos/design-de-codigo/12-entidades-e-objetos-de-valor.md): `Card` como entidade e papel/filtro como valores.
- [Eventos de domínio no código](../../assuntos/design-de-codigo/15-eventos-de-dominio-no-codigo.md): registrar no agregado e publicar depois de gravar.
- [Padrões comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): Command para desfazer.
- [Padrões comportamentais: colaboração e travessia](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/05-comportamentais-colaboracao-e-travessia.md): Observer para histórico e notificação.
- [Repository](../../assuntos/design-de-codigo/18-repository.md): a porta de persistência do agregado.
- [Controle otimista e pessimista e tratamento de conflito](../../assuntos/concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md): versão do quadro, retentativa e erro de conflito.
- [CRDTs](../../assuntos/sistemas-distribuidos-e-consistencia/19-crdts.md): a alternativa quando a edição simultânea passa a ser o caso comum.

## Referências

**Sites/guias de referência**
- workat.tech, "Trello" (problema de machine coding) — https://workat.tech/machine-coding/practice/trello-problem-t0nwwqt61buz — embasa: entidades (usuário, quadro, lista, cartão), operações (criar, excluir em cascata, atribuir, mover dentro do mesmo quadro), critérios de avaliação (modularidade, extensibilidade).
- Ashish Pratap Singh, *awesome-low-level-design*, "Design a Task Management System" — https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/task-management-system.md — embasa: requisitos típicos (status, atribuição, busca/filtro, concorrência) e a versão com Singleton e coleções concorrentes, contra a qual a solução acima argumenta.
- Refactoring.Guru, "Command" — https://refactoring.guru/design-patterns/command — embasa: Command com pilha de histórico para desfazer.
- Refactoring.Guru, "Observer" — https://refactoring.guru/design-patterns/observer — embasa: publicador e assinantes sem acoplamento; ressalva de que a ordem de notificação não é garantida.

**Artigos/papers**
- Figma, "Realtime Editing of Ordered Sequences" — https://www.figma.com/blog/realtime-editing-of-ordered-sequences/ — embasa: índice fracionário para ordenar itens, seus problemas (crescimento do índice, índices idênticos, intercalação) e a comparação com transformação operacional.

**Blogs**
- LLD Coding, "Design Trello / Jira-lite Board" — https://lldcoding.blogspot.com/2026/06/design-trello-jira-lite-board.html — embasa: `Board` com colunas e cartões, `BoardObserver` e trilha de auditoria, e o problema de `moveCard` sem atomicidade quando cada lista tem seu próprio lock.
- TechInterview.org, "Low-Level Design: Task Management System (Trello/Jira)" — https://www.techinterview.org/post/3233465585/lld-task-management/ — embasa: limite WIP por coluna, eventos que alimentam atividade e notificações, índice fracionário, bloqueio otimista por versão.
