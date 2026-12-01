---
assunto: design-de-codigo
topico: 10-padroes-de-projeto-gof/01-natureza-do-padrao-e-catalogo
resumo: O que é um padrão de projeto (problema, contexto, forças, solução, consequências), o catálogo de vinte e três padrões em três categorias, os dois princípios que o sustentam e os critérios para decidir se vale pagar o custo de um padrão.
quando_ler: ao ser tentado a aplicar um padrão pelo nome, ao escolher qual padrão consultar para um problema, ao revisar código que cita padrões, ou ao explicar a um colega por que um padrão se justifica (ou não) naquele ponto do código
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/26-calibragem-do-design-ao-contexto, arquitetura-e-estilos]
---
# Natureza do padrão e catálogo clássico

Este arquivo fixa o vocabulário e o critério de uso. O catálogo detalhado está em [02](./02-padroes-criacionais.md), [03](./03-padroes-estruturais.md), [04](./04-comportamentais-algoritmo-estado-e-comando.md) e [05](./05-comportamentais-colaboracao-e-travessia.md). Padrões arquiteturais e de apresentação estão em [arquitetura e estilos](../../arquitetura-e-estilos/); padrões de persistência estão em [17](../17-padroes-de-mapeamento-objeto-relacional-no-codigo.md), [18](../18-repository.md) e [19](../19-unidade-de-trabalho-e-fronteira-transacional.md).

## Conceitos

**Padrão.** Descrição cuidadosa de uma solução recorrente para um problema recorrente, num contexto delimitado. A noção vem da arquitetura de edificações: o padrão não é um desenho pronto, é a relação entre um problema, as *forças* em conflito e a forma de resolvê-las. Elementos mínimos:

- **Contexto**: em que situações o problema aparece.
- **Problema**: o que precisa ser resolvido.
- **Forças**: interesses que puxam em direções opostas (flexibilidade contra simplicidade, desempenho contra clareza, estabilidade das operações contra estabilidade dos casos). O padrão equilibra forças; sem a força, não há razão para o padrão.
- **Solução**: a estrutura de participantes e responsabilidades. É um molde que se adapta, não código para colar.
- **Consequências**: ganhos e custos, incluindo o que o padrão torna mais difícil.

**Catálogo de padrões.** O conjunto clássico de vinte e três padrões de projeto orientado a objetos é um *catálogo*, não uma *linguagem de padrões*: os padrões são descritos de forma independente, com pouca ligação formal entre si. Quem usa o catálogo precisa compor sozinho o caminho de um padrão a outro.

**Dois princípios que sustentam o catálogo.**

1. *Programar para uma interface, não para uma implementação*: o cliente conhece o contrato, não a classe concreta.
2. *Preferir composição de objetos a herança de classes*: herança expõe a subclasse a detalhes do pai e é estática; composição e delegação dão reuso de caixa-preta e troca em tempo de execução.

Quase todo padrão estrutural e comportamental é uma aplicação desses dois princípios: um objeto delega a um colaborador que obedece a uma interface comum.

**Padrão não é.**

- *Algoritmo*: um algoritmo tem passos definidos e resultado determinado; um padrão é "informe" até ser aplicado a um problema, e cada aplicação difere.
- *Idioma de linguagem*: receita local de uma só linguagem, sem abstração nova. Padrão descreve relação entre objetos; idioma costuma caber dentro de uma classe ou função.
- *Biblioteca ou componente*: o padrão precisa ser reimplementado em cada uso. Quando uma linguagem permite empacotá-lo como recurso reutilizável, ele deixa de ser padrão e vira vocabulário da linguagem (ver [07](./07-padroes-e-recursos-de-linguagem.md)).
- *Padrão arquitetural*: tem a mesma forma de descrição, mas escala de sistema, não de poucos objetos.

**Valor real.** Vocabulário compartilhado ("isto é um decorador") que comprime a conversa de projeto, e catálogo de consequências conhecidas que evita redescobrir armadilhas. O custo real: indireção, mais tipos e arquivos, mais fluxo para seguir, e carga de aprendizado para quem não conhece o padrão.

**As três categorias do catálogo.**

| Categoria | Pergunta que responde | Padrões |
|---|---|---|
| Criacional | Quem cria os objetos e como a escolha da classe concreta é isolada? | Factory Method, Abstract Factory, Builder, Prototype, Singleton |
| Estrutural | Como objetos e classes se compõem em estruturas maiores? | Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy |
| Comportamental | Como responsabilidades e comunicação se distribuem entre objetos? | Chain of Responsibility, Command, Interpreter, Iterator, Mediator, Memento, Observer, State, Strategy, Template Method, Visitor |

**Mapa rápido (intenção em uma linha).**

| Padrão | Intenção | Detalhe |
|---|---|---|
| Factory Method | Deixar uma subclasse decidir qual classe concreta instanciar, mantendo o criador independente do produto | [02](./02-padroes-criacionais.md) |
| Abstract Factory | Criar famílias de objetos relacionados sem nomear as classes concretas | [02](./02-padroes-criacionais.md) |
| Builder | Montar objeto complexo em passos, separando construção de representação | [02](./02-padroes-criacionais.md) |
| Prototype | Criar objetos copiando uma instância existente | [02](./02-padroes-criacionais.md) |
| Singleton | Garantir uma só instância com ponto de acesso global | [08](./08-instancia-unica-global-e-alternativas.md) |
| Adapter | Traduzir uma interface existente para a que o cliente espera | [03](./03-padroes-estruturais.md) |
| Bridge | Separar abstração e implementação em hierarquias independentes | [03](./03-padroes-estruturais.md) |
| Composite | Tratar objeto individual e grupo de objetos pela mesma interface, em árvore | [03](./03-padroes-estruturais.md) |
| Decorator | Acrescentar comportamento a um objeto envolvendo-o em outro de mesma interface | [03](./03-padroes-estruturais.md) |
| Facade | Oferecer uma interface simples para um subsistema complexo | [03](./03-padroes-estruturais.md) |
| Flyweight | Compartilhar estado comum entre muitos objetos para economizar memória | [03](./03-padroes-estruturais.md) |
| Proxy | Colocar um substituto, de mesma interface, para controlar o acesso a outro objeto | [03](./03-padroes-estruturais.md) |
| Strategy | Tornar intercambiáveis variantes de um algoritmo | [04](./04-comportamentais-algoritmo-estado-e-comando.md) |
| State | Mudar o comportamento de um objeto quando o estado interno muda | [04](./04-comportamentais-algoritmo-estado-e-comando.md) |
| Template Method | Fixar o esqueleto de um algoritmo e deixar passos para subclasses | [04](./04-comportamentais-algoritmo-estado-e-comando.md) |
| Command | Transformar uma requisição em objeto que pode ser enfileirado, registrado e desfeito | [04](./04-comportamentais-algoritmo-estado-e-comando.md) |
| Memento | Capturar e restaurar o estado de um objeto sem expor seus detalhes | [04](./04-comportamentais-algoritmo-estado-e-comando.md) |
| Observer | Notificar objetos inscritos quando um objeto muda | [05](./05-comportamentais-colaboracao-e-travessia.md) |
| Mediator | Centralizar a comunicação entre colegas para que não se referenciem | [05](./05-comportamentais-colaboracao-e-travessia.md) |
| Chain of Responsibility | Passar uma requisição por uma cadeia de tratadores até que um a trate | [05](./05-comportamentais-colaboracao-e-travessia.md) |
| Iterator | Percorrer uma coleção sem expor sua estrutura interna | [05](./05-comportamentais-colaboracao-e-travessia.md) |
| Visitor | Acrescentar operações a uma estrutura de objetos sem alterar suas classes | [05](./05-comportamentais-colaboracao-e-travessia.md) |
| Interpreter | Definir uma gramática e um avaliador para uma linguagem pequena | [05](./05-comportamentais-colaboracao-e-travessia.md) |

## Regras

1. **DEVE** partir do problema e das forças, nunca do nome do padrão. Antes de aplicar, escrever em uma frase que força hoje existe no código (variação real, acoplamento real, duplicação real). Porque: padrão sem força é só custo de indireção.
2. **DEVE** conhecer as consequências do padrão, e não só a estrutura, antes de adotá-lo (o que fica mais difícil, que classes novas surgem, que fluxo some da leitura linear). Porque: toda ocorrência de padrão troca um custo por outro.
3. **DEVE** usar o nome do padrão no código ou na documentação apenas quando a estrutura e a intenção correspondem de fato. Porque: o nome é vocabulário; nome errado desinforma mais que nome nenhum.
4. **DEVE** distinguir padrões pela intenção e pelo problema que resolvem, não pela forma do diagrama. Porque: vários padrões têm estrutura quase idêntica (delegação a um colaborador); ver [06](./06-distincao-entre-padroes-parecidos.md).
5. **DEVERIA** aplicar o padrão tarde, depois que a necessidade aparece, partindo da implementação mais simples que resolve (ver [09](./09-refatoracao-para-padroes-e-uso-excessivo.md)). Porque: a força costuma ficar clara só na segunda ou terceira variação, e é mais barato introduzir indireção do que removê-la.
6. **DEVERIA** consultar primeiro o recurso nativo da linguagem (função de primeira classe, tipo soma, módulo, iteração embutida) antes de montar a versão com classes (ver [07](./07-padroes-e-recursos-de-linguagem.md)). Porque: boa parte do catálogo foi escrita para linguagens sem esses recursos.
7. **DEVERIA** adaptar o padrão ao código, mantendo só os participantes que têm papel. Porque: o padrão é um molde; reproduzir todos os participantes por fidelidade ao diagrama cria classes sem função.
8. **EVITAR** tratar o catálogo como lista de metas ou como medida de qualidade ("usamos doze padrões"). Porque: a medida é o problema resolvido por menos código e menos acoplamento.
9. **EVITAR** trocar uma condicional simples por hierarquia de classes quando há duas ou três variantes estáveis. Porque: o custo de classes, interface e fiação supera o da condicional (ver [26](../26-calibragem-do-design-ao-contexto.md)).
10. **EVITAR** colocar o nome do padrão em tudo (`FooStrategyFactoryManager`). Porque: nome composto de vocabulário sem responsabilidade clara esconde que a classe faz uma coisa só ou várias.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O problema é um `if` ou `switch` com duas ou três variantes que não mudam | Mantenha a condicional | Se as variantes crescem ou se repetem em vários pontos, refatore para polimorfismo ou função passada (Strategy, State, Command; ver [04](./04-comportamentais-algoritmo-estado-e-comando.md)) |
| Há variação real em um ponto e você quer testar ou trocar | Extraia um contrato de um método e injete a variante | Sem variação real, não extraia interface (ver [04](../04-abstracao-duplicacao-e-simplicidade.md)) |
| O padrão que você pensou existe como recurso da linguagem | Use o recurso | Só use a versão com classes se a linguagem não oferece o recurso ou se o estado e as operações do objeto exigem |
| Dois padrões parecem servir | Decida pela intenção (o que muda, quem controla, o que o cliente vê) | Consulte [06](./06-distincao-entre-padroes-parecidos.md) |
| O código legado tem a dor que o padrão resolve | Refatore na direção do padrão, em passos pequenos, com testes | Se não há testes, comece criando costuras ([24](../24-codigo-legado-e-costuras.md)) |
| Você está escrevendo código novo e a variação é só especulação | Escreva o simples e deixe o ponto de extensão para quando existir | Se a variação é certa e já visível nos requisitos, projete o ponto de extensão agora |
| O ponto de projeto é de arquitetura (camadas, apresentação, integração) | Consulte o assunto de arquitetura | Padrões de projeto não substituem decisão de estilo ([arquitetura e estilos](../../arquitetura-e-estilos/)) |

> Nota (posição minoritária): parte da literatura de ensino apresenta o catálogo como ponto de partida de projeto (escolher o padrão e montar a estrutura de antemão). A posição dominante em desenvolvimento evolutivo é tratar o padrão como destino de refatoração, alcançado quando a necessidade aparece; ambas concordam que o padrão só se justifica pela força que resolve.

> Nota (posição minoritária): há quem afirme que a necessidade de um padrão indica uma limitação da linguagem. É posição relevante e verdadeira para parte do catálogo (ver [07](./07-padroes-e-recursos-de-linguagem.md)), mas não anula o valor do padrão como vocabulário de projeto nem como registro de consequências.

## Checklist

**Ao planejar**

- [ ] Escrevi a força (variação, acoplamento, duplicação) que justifica o padrão e onde ela aparece hoje no código.
- [ ] Verifiquei se função, tipo soma, módulo ou iteração nativa resolvem sem classes novas.
- [ ] Listei as consequências: que classes e arquivos surgem, que fluxo deixa de ser linear, que teste fica mais fácil e qual fica mais difícil.
- [ ] Escolhi entre padrões parecidos pela intenção (consultei [06](./06-distincao-entre-padroes-parecidos.md)).
- [ ] Defini o menor conjunto de participantes que cumpre o papel.

**Ao revisar**

- [ ] Cada nome de padrão no código corresponde à estrutura e à intenção reais.
- [ ] Toda interface criada pelo padrão tem, ou terá em breve, mais de uma implementação real (ou existe fronteira que a justifica).
- [ ] O padrão paga o próprio custo: dá para apontar a variação que ele isola.
- [ ] Nenhum participante do padrão é classe vazia que só repassa chamadas sem acrescentar nada.
- [ ] A documentação explica a força, não só a estrutura.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Vários padrões em poucas linhas de código, cada um com uma só implementação | Remova a indireção sem força; mantenha o código direto (ver [09](./09-refatoracao-para-padroes-e-uso-excessivo.md)) |
| Padrão aplicado "porque o projeto usa padrões" | Exija a força por escrito; sem ela, reverta |
| Classe chamada pelo padrão, mas que não tem a estrutura (um "decorador" que não implementa a interface do decorado) | Renomeie pela responsabilidade real ou corrija a estrutura |
| Diagrama de padrão copiado integralmente, com participantes sem uso | Elimine participantes ociosos |
| Catálogo usado como checklist de arquitetura | Separe: estilo arquitetural decide a estrutura macro; padrão de projeto resolve problema local |
| Padrão implementado à mão onde a linguagem oferece recurso equivalente | Troque pelo recurso nativo |
| Equipe discute o nome do padrão em vez do problema | Volte ao problema e às forças; o nome é consequência |

## Exemplo agnóstico

Ficha curta para registrar a decisão de aplicar (ou recusar) um padrão. Cabe no corpo do pedido de mudança ou no comentário de decisão:

```
Padrão considerado: Strategy
Contexto:     cálculo de frete em CalculadoraDePedido
Problema:     três regras de cálculo, todas escolhidas por tipo de cliente
Forças:       (1) regra nova a cada trimestre; (2) regras testadas isoladamente;
              (3) equipe pequena, pouca familiaridade com hierarquias
Alternativas: a) condicional no método; b) função passada como parâmetro;
              c) interface + classes
Decisão:      b) uma função por regra, escolhida num mapa tipo -> função
Consequência: sem classes novas; teste por função; se a regra passar a ter
              estado próprio, migrar para c)
Revisão:      reavaliar quando houver mais de cinco regras ou regra com estado
```

A ficha obriga a nomear a força e a considerar a alternativa mais simples antes da estrutura completa.

## Referências

**Livros**

- Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software*, introdução e capítulos 3 a 5 — https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610 — embasa: estrutura do catálogo (três categorias), preocupação com aplicabilidade e consequências em cada padrão (página oficial e sumário abertos; texto do livro não aberto: citado por conhecimento consolidado, e os dois princípios foram confirmados na página de verbete listada abaixo).
- Robert Nystrom, *Game Programming Patterns*, introdução — https://gameprogrammingpatterns.com/introduction.html — embasa: padrão como ideia sem forma até ser aplicada (noção alexandrina) e crítica ao uso mecânico de padrões.
- Joshua Kerievsky, *Refactoring to Patterns*, capítulo 3 (Patterns) — https://www.industriallogic.com/xp/refactoring/ — embasa: padrões como destino de refatoração e contraste com o uso antecipado.

**Artigos/papers**

- Peter Norvig, *Design Patterns in Dynamic Languages* (apresentação, 1996) — https://norvig.com/design-patterns/design-patterns.pdf — embasa: níveis de implementação de um padrão (invisível, informal, formal) e a relação entre padrão e limitação de linguagem.

**Blogs**

- Martin Fowler, *Is Design Dead?* — https://martinfowler.com/articles/designDead.html — embasa: padrões são frequentemente usados em excesso, aplicar tarde e remover o padrão que não paga o próprio custo.

**Sites/guias de referência**

- Wikipedia, *Design Patterns (book)* — https://en.wikipedia.org/wiki/Design_Patterns — embasa: lista dos vinte e três padrões por categoria, os dois princípios do catálogo e a crítica de que padrões compensam limitações de linguagem.
- Wikipedia, *Pattern language* — https://en.wikipedia.org/wiki/Pattern_language — embasa: definição de padrão (problema, contexto, forças, solução) e distinção entre catálogo e linguagem de padrões.
- Wikipedia, *Software design pattern* — https://en.wikipedia.org/wiki/Software_design_pattern — embasa: padrão como molde e não código, distinção entre padrão e idioma, custo de indireção.
- Refactoring Guru, *Catálogo de padrões de projeto* — https://refactoring.guru/design-patterns/catalog — embasa: classificação dos padrões do catálogo.
