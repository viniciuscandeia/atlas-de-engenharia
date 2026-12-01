---
assunto: "design-de-codigo"
topico: "10-padroes-de-projeto-gof/05-comportamentais-colaboracao-e-travessia"
resumo: "Observer, Mediator, Chain of Responsibility, Iterator, Visitor e Interpreter: como objetos se notificam, se coordenam, encadeiam tratadores, percorrem estruturas e ganham operações novas, com armadilhas e as alternativas por tipo soma e função."
quando_ler: "ao desacoplar emissor e receptores de eventos, ao reduzir dependências entre componentes, ao montar uma cadeia de tratadores, ao percorrer estruturas sem expor sua representação, ao adicionar operações a uma hierarquia estável ou ao avaliar uma linguagem pequena"
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/15-eventos-de-dominio-no-codigo, design-de-codigo/10-padroes-de-projeto-gof/06-distincao-entre-padroes-parecidos, design-de-codigo/10-padroes-de-projeto-gof/07-padroes-e-recursos-de-linguagem, mensageria-e-processamento-assincrono, concorrencia-e-estado]
---
# Padrões comportamentais: colaboração e travessia

Estes seis padrões tratam de quem fala com quem (Observer, Mediator, Chain of Responsibility), de como percorrer e operar sobre estruturas (Iterator, Visitor) e de avaliar uma linguagem pequena (Interpreter). Observer, aqui, é comunicação *dentro de um processo, síncrona*. Eventos entre serviços, filas e entrega assíncrona são tema de [mensageria e processamento assíncrono](../../mensageria-e-processamento-assincrono/); eventos de domínio no código estão em [15](../15-eventos-de-dominio-no-codigo.md); padrões de integração empresarial estão fora do escopo deste tópico. Strategy, State, Command, Template Method e Memento estão em [04](./04-comportamentais-algoritmo-estado-e-comando.md).

## Conceitos

**Observer (observador, publicar-assinar local).**

- *Intenção*: adicionar um mecanismo de inscrição para que vários objetos sejam notificados de eventos do objeto observado (publicador ou sujeito), sem que este conheça os assinantes concretos.
- *Estrutura*: Publicador (guarda a lista de assinantes, com `inscrever`/`cancelar` e `notificar`), interface Assinante (em geral um método `atualizar`), Assinantes concretos, Cliente que cria e registra. O publicador pode enviar os dados no evento ou enviar a si mesmo para que o assinante consulte.
- *Usos*: a mudança em um objeto exige reação de outros cujo conjunto é desconhecido ou muda em tempo de execução; interfaces de usuário (cliente anexa seus tratadores a um botão); acoplamento só durante um período.
- *Consequências*: abertura a novos assinantes sem alterar o publicador; relações dinâmicas. Armadilhas:
  - A ordem de notificação não é garantida.
  - A notificação é *síncrona*: assinante lento bloqueia o publicador; trabalho lento deve ir para outra linha de execução ou fila; combinar observadores com travas pode causar impasse.
  - *Referências pendentes*: apagar um assinante que o publicador ainda referencia quebra; cancelar a inscrição na destruição do assinante, ou notificar um fim de vida do publicador.
  - *Ouvinte esquecido (lapsed listener)*: o publicador mantém referência forte, o coletor de lixo não libera telas ou objetos abandonados, que continuam recebendo notificações e consumindo CPU; exige cancelamento disciplinado.
  - *Fluxo difícil de seguir*: os receptores são definidos em tempo de execução e não se acham lendo o código; se é preciso entender os dois lados do vínculo, prefira acoplamento explícito.
- *Versão funcional*: assinante como função (fecho) em vez de interface de classe; ligação de dados (data binding) automatiza as atualizações repetitivas de interface.
- *Bom ajuste*: comunicação frouxa entre sistemas largamente independentes, mantidos por pessoas diferentes. *Mau ajuste*: código estreitamente relacionado dentro de uma funcionalidade; caminhos críticos de desempenho; trabalho síncrono lento.

**Mediator (mediador).**

- *Intenção*: reduzir dependências caóticas entre objetos, restringindo a comunicação direta e fazendo-os colaborar por meio de um mediador.
- *Estrutura*: interface do Mediador, Mediador concreto (conhece os componentes e coordena), Componentes (conhecem só o mediador).
- *Usos*: classes acopladas a muitas outras e difíceis de mudar; componente que não se reaproveita fora do programa por depender de seus pares; evitar subclasses de componentes só para reaproveitar comportamento básico.
- *Consequências*: comunicação num só lugar, menos acoplamento entre componentes, novos mediadores sem alterar componentes. Custo: o mediador tende a virar objeto-deus.
- *Confusões*: Observer cria vínculos dinâmicos *unidirecionais* (assinantes seguem o publicador); Mediator remove as dependências mútuas, todas apontam para o mediador. Uma implementação comum de Mediator usa Observer (o mediador publica e os componentes assinam). Se todo componente vira publicador e liga-se dinamicamente aos outros, não resta mediador central: sobra uma rede distribuída de observadores. Facade não acrescenta funcionalidade e não centraliza a comunicação.

**Chain of Responsibility (cadeia de responsabilidade).**

- *Intenção*: desacoplar o remetente de uma requisição dos receptores, dando a vários objetos a chance de tratá-la, passando-a por uma cadeia de tratadores. Cada passo de processamento (autenticação, validação, cache) é um tratador independente de interface comum.
- *Estrutura*: interface Tratador (`tratar`, referência ao próximo), tratadores concretos (tratam e/ou repassam; podem *interromper* a cadeia), Cliente que monta a cadeia.
- *Usos*: requisições de tipos variados cujo tratamento e sequência não se conhecem de antemão; tratadores que precisam rodar em ordem; conjunto ou ordem de tratadores alterado em tempo de execução.
- *Consequências*: controle da ordem, separação entre quem invoca e quem executa, tratadores novos sem alterar o cliente. Custo: a requisição pode chegar ao fim da cadeia sem ser tratada (definir o comportamento padrão).
- *Confusões*: Decorator tem estrutura parecida, mas decoradores estendem e não interrompem o fluxo; tratadores podem executar operações independentes e parar a propagação. Com Composite, a cadeia sobe pelos pais até a raiz. Command pode ser o tratador ou a própria requisição.

**Iterator (iterador).**

- *Intenção*: mover a lógica de percorrer para fora da coleção, em um objeto separado, para que o cliente acesse os elementos sem conhecer a representação.
- *Estrutura*: interface Iterator (`temProximo`, `proximo`), iteradores concretos, interface de coleção que cria o iterador, Cliente.
- *Usos*: estrutura interna complexa (árvore, grafo) com acesso simples; tirar a travessia da lógica de negócio; trabalhar com estruturas variadas por interfaces comuns.
- *Consequências*: travessia separada de armazenamento, vários iteradores independentes sobre a mesma coleção, iteração pausável e retomável. Custo: excessivo para coleções simples; pode ser menos eficiente que acesso direto a coleções especializadas.
- *Nas linguagens de hoje*: iteração é recurso embutido (laço "para cada", geradores) e coleções com funções de ordem superior (mapear, filtrar, dobrar) a substituem; raramente se escreve a classe do padrão. O iterador *interno* (passa-se uma operação que é aplicada a cada elemento) é mais simples que o externo; o externo continua necessário para percorrer várias coleções em paralelo ou pausar.

**Visitor (visitante).**

- *Intenção*: separar algoritmos dos objetos sobre os quais operam; novas operações viram classes de visitante, sem alterar as classes dos elementos.
- *Estrutura*: Visitante (um método `visitar` por classe de elemento), visitantes concretos, Elemento (método `aceitar(visitante)`, que chama o método correspondente à própria classe), estrutura de objetos (em geral Composite).
- *Despacho duplo*: escolher o método pelo tipo de *dois* objetos exige duas chamadas: `aceitar` (polimorfismo no elemento) e `visitar` (escolhido pelo elemento pelo seu tipo concreto). Sobrecarga não resolve, pois o compilador a escolhe pelos tipos estáticos.
- *Usos*: uma operação sobre muitos objetos de classes diferentes (árvore); tirar comportamento auxiliar das classes de negócio; comportamento só para algumas classes da hierarquia.
- *Consequências*: abertura para novas operações; operações relacionadas reunidas numa classe; o visitante acumula estado ao percorrer. Custo: pode quebrar o encapsulamento (precisa de acesso a campos privados); acrescentar uma *classe de elemento* obriga a alterar a interface do visitante e todos os visitantes; cada elemento precisa de `aceitar`.
- *Equivalência com tipo soma*: um tipo soma (um valor é exatamente um entre casos fixos) com casamento de padrões é a mesma ideia e é a forma mais curta e declarativa quando a linguagem a oferece; o Visitor é a forma de obter a mesma garantia (todos os casos tratados) em linguagem orientada a objetos sem soma, ao custo de uma pequena hierarquia (ver [07](./07-padroes-e-recursos-de-linguagem.md)). O eixo de extensão decide: Visitor e soma tornam barato *acrescentar operações* e caro *acrescentar casos*; polimorfismo comum faz o inverso.

**Interpreter (interpretador).**

- *Intenção*: dada uma linguagem, definir uma representação de sua gramática e um interpretador que usa a representação para avaliar sentenças.
- *Estrutura*: uma classe por tipo de expressão, com método `interpretar`; contexto com o estado global; cliente que recebe a árvore já analisada. O padrão não cuida da análise sintática.
- *Usos*: regras, filtros ou expressões pequenas, de gramática simples e estável, avaliadas muitas vezes.
- *Consequências*: gramática fácil de estender (nova expressão, nova classe). Custo: gramáticas grandes viram muitas classes difíceis de manter; desempenho baixo. Para linguagens maiores, use geradores de análise ou compile a linguagem para a linguagem anfitriã.
- *Hoje*: representar a expressão como tipo soma e escrever a avaliação como função recursiva com casamento de padrões é mais curto; para regras de negócio configuráveis, avalie primeiro se uma tabela de decisão ou um conjunto de funções compostas basta.

## Regras

1. **DEVE** usar Observer quando o publicador não deve conhecer os assinantes e o conjunto muda; usar chamada direta quando os dois lados precisam ser entendidos juntos. Porque: o desacoplamento custa rastreabilidade.
2. **DEVE** definir, em todo Observer, o ciclo de vida das inscrições (quem cancela e quando) e o que ocorre com exceção de um assinante. Porque: assinante esquecido vaza memória e exceção não tratada interrompe os demais.
3. **DEVE** tratar notificação como síncrona e tirar da chamada o trabalho lento (fila, outra linha de execução, ver [mensageria](../../mensageria-e-processamento-assincrono/)). Porque: um assinante lento bloqueia o publicador.
4. **DEVERIA** não depender da ordem de notificação entre assinantes. Porque: a ordem não é garantida e acoplar a ela é dependência oculta.
5. **DEVERIA** usar Mediator para reduzir dependências muitas-para-muitas e vigiar o seu crescimento, dividindo-o quando acumular regra de negócio. Porque: sem vigilância, o mediador vira objeto-deus.
6. **DEVERIA** definir o comportamento padrão no fim da cadeia de responsabilidade (erro, resposta default) e documentar a ordem. Porque: requisição sem tratador é falha silenciosa.
7. **DEVERIA** preferir os recursos nativos de iteração e as operações sobre coleções a escrever iterador; escrever o padrão só para estruturas próprias (árvores, grafos, paginação). Porque: a linguagem já resolve o caso comum.
8. **DEVERIA** escolher Visitor ou tipo soma quando as *operações* crescem e os *casos* são estáveis, e polimorfismo comum quando os *casos* crescem. Porque: cada abordagem torna barato um eixo e caro o outro.
9. **DEVERIA** representar a árvore do Interpreter por tipo soma ou hierarquia mínima e manter a gramática pequena. Porque: gramática grande pede análise e compilação, não classes por regra.
10. **EVITAR** Observer em caminho crítico de desempenho ou para comunicação dentro de uma mesma funcionalidade. Porque: custo e rastreabilidade sem ganho.
11. **EVITAR** Visitor sobre hierarquia em que novos tipos de elemento aparecem com frequência. Porque: cada tipo novo altera a interface e todos os visitantes.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Objetos desconhecidos precisam reagir a mudanças de outro, em um processo | Observer (assinante como função se possível) | Chamada direta se o vínculo é fixo e conhecido |
| A reação cruza processos ou precisa de entrega garantida, ordem e persistência | Mensageria ([mensageria e processamento assíncrono](../../mensageria-e-processamento-assincrono/)) | Observer local |
| Muitos componentes conhecem muitos outros | Mediator | Se são poucos, reduza as dependências por injeção ou funções |
| Várias etapas independentes de processamento, em ordem, algumas interrompem | Chain of Responsibility (ou lista de funções compostas) | Se nenhuma interrompe e todas estendem a interface, Decorator |
| Percorrer lista ou mapa comum | Iteração nativa e funções sobre coleções | Iterador próprio para árvore, grafo ou fonte paginada |
| Várias operações novas sobre estrutura de casos fixos | Tipo soma com casamento exaustivo; se não existe, Visitor | Casos novos frequentes: polimorfismo comum com método em cada classe |
| Gramática pequena, estável e avaliada com frequência | Interpreter (soma e função recursiva) | Gramática grande: analisador gerado ou compilação; regra simples: tabela de decisão |
| Assinante precisa de dados do publicador | Envie os dados no evento (imutáveis) | Envie o publicador só se as consultas variam muito |

> Nota (posição minoritária): alguns autores consideram Observer e Mediator quase equivalentes quando o mediador é implementado por eventos. A posição dominante os distingue pela direção das dependências: Observer cria vínculos unidirecionais dinâmicos; Mediator centraliza dependências mútuas.

## Checklist

**Ao planejar**

- [ ] O emissor precisa mesmo desconhecer os receptores?
- [ ] A notificação é local e síncrona, ou o caso exige entrega assíncrona e durável?
- [ ] Defini quem cancela inscrições e quando.
- [ ] Os casos da estrutura são estáveis (Visitor ou soma) ou crescem (polimorfismo)?
- [ ] A gramática é pequena e estável?

**Ao revisar**

- [ ] Nenhum assinante lento ou que lança exceção afeta os demais ou o publicador.
- [ ] Nenhum código depende da ordem de notificação.
- [ ] O mediador não acumulou regra de negócio.
- [ ] A cadeia tem tratador final definido.
- [ ] A estrutura usa a iteração nativa quando possível; o Visitor visita todos os casos ou o compilador verifica exaustividade.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tela ou objeto abandonado continua a reagir e consome memória | Cancelar inscrição no fim de vida; referência fraca onde existir |
| Cadeia de eventos em que A notifica B que notifica C, impossível de seguir | Ligue explicitamente quando os dois lados são entendidos juntos; documente o fluxo |
| Assinante lento trava a operação do publicador | Mova o trabalho lento para fila ou outra linha de execução |
| Mediador com centenas de linhas e regras de negócio | Divida; mova a regra para o domínio |
| Cadeia que termina sem tratador, descartando a requisição em silêncio | Tratador final com erro ou resposta padrão |
| Classe de iterador reescrevendo o que a coleção já oferece | Use a iteração nativa |
| Visitor com muitos métodos vazios porque os elementos mudam o tempo todo | Polimorfismo comum ou soma com casamento exaustivo |
| Interpretador com classe por regra de negócio mutável | Tabela de decisão, funções compostas ou configuração |

## Exemplo agnóstico

Observer com assinante como função, e Visitor como soma com casamento exaustivo:

```
// Observer mínimo (síncrono, local)
classe Publicador:
    assinantes = []
    inscrever(f): assinantes.adicionar(f); devolver () => assinantes.remover(f)  // cancelar
    notificar(evento):
        para cada f em copia(assinantes):          // cópia: assinante pode cancelar durante a iteração
            tentar f(evento) capturar erro: registrar(erro)   // um assinante não derruba os outros

cancelar = pedido.aoMudar.inscrever(evento => painel.atualizar(evento))
// ... ao destruir o painel:
cancelar()

// Operações novas sobre expressões de caso fixo: soma + função
tipo Expr = Numero(valor) | Soma(esq, dir) | Produto(esq, dir)

funcao avaliar(e):
    casar e:
        Numero(v)     -> v
        Soma(a, b)    -> avaliar(a) + avaliar(b)
        Produto(a, b) -> avaliar(a) * avaliar(b)

funcao imprimir(e):                 // nova operação sem tocar nas outras
    casar e:
        Numero(v)     -> texto(v)
        Soma(a, b)    -> "(" + imprimir(a) + " + " + imprimir(b) + ")"
        Produto(a, b) -> imprimir(a) + " * " + imprimir(b)
```

A versão com Visitor equivale a essa: cada função vira uma classe de visitante, e acrescentar `Divisao` obriga a rever todas as funções (ou visitantes). Com hierarquia comum (método em cada classe), acrescentar `Divisao` é local, mas cada operação nova obriga a tocar em todas as classes.

## Referências

**Livros**

- Robert Nystrom, *Game Programming Patterns*, capítulo Observer — https://gameprogrammingpatterns.com/observer.html — embasa: armadilhas do Observer (síncrono, ouvinte esquecido, referências pendentes, fluxo difícil de seguir), versão com funções e critério de bom e mau ajuste.
- Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software*, capítulo 5 — https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610 — embasa: catálogo comportamental, incluindo Interpreter (página oficial aberta; texto do livro não aberto: citado por conhecimento consolidado, com as regras confirmadas pelas fontes abertas abaixo).
- Joshua Kerievsky, *Refactoring to Patterns*, capítulos de generalização e acumulação — https://www.informit.com/store/refactoring-to-patterns-9780321213358 — embasa: Replace Hard-Coded Notifications with Observer, Replace Implicit Language with Interpreter, Move Accumulation to Visitor.

**Artigos/papers**

- Peter Norvig, *Design Patterns in Dynamic Languages* — https://norvig.com/design-patterns/design-patterns.pdf — embasa: Observer e Mediator por combinação de métodos, Iterator interno com fechos, Interpreter por macros e Visitor por funções de primeira classe.

**Blogs**

- Mark Seemann, *Visitor as a sum type* — https://blog.ploeh.dk/2018/06/25/visitor-as-a-sum-type/ — embasa: equivalência entre Visitor e tipo soma e a escolha entre os dois.

**Sites/guias de referência**

- Refactoring Guru, *Observer* — https://refactoring.guru/design-patterns/observer — embasa: estrutura, passos e relação com Mediator, Chain of Responsibility e Command.
- Refactoring Guru, *Mediator* — https://refactoring.guru/design-patterns/mediator — embasa: intenção, objeto-deus e relação com Observer e Facade.
- Refactoring Guru, *Chain of Responsibility* — https://refactoring.guru/design-patterns/chain-of-responsibility — embasa: tratadores em ordem, interrupção e relação com Decorator.
- Refactoring Guru, *Iterator* — https://refactoring.guru/design-patterns/iterator — embasa: travessia separada, vantagens e custos.
- Refactoring Guru, *Visitor* — https://refactoring.guru/design-patterns/visitor — embasa: despacho duplo, custo ao acrescentar elementos e quebra de encapsulamento.
- Wikipedia, *Design Patterns (book)* — https://en.wikipedia.org/wiki/Design_Patterns — embasa: intenção do Interpreter e lista dos padrões comportamentais.
