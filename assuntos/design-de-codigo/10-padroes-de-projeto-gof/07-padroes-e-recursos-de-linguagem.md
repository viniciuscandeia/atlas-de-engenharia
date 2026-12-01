---
assunto: design-de-codigo
topico: 10-padroes-de-projeto-gof/07-padroes-e-recursos-de-linguagem
resumo: Quais padrões do catálogo clássico foram absorvidos por recursos de linguagem (funções de primeira classe, tipos como valores, tipos soma com casamento de padrões, módulos, iteração embutida, valores imutáveis), o que sobra de cada um e quais continuam relevantes como projeto.
quando_ler: ao implementar um padrão com classes e interfaces, ao rever se a linguagem já oferece o recurso, ao decidir entre Visitor e tipo soma, ao portar um desenho de uma linguagem para outra, ou ao avaliar se um padrão ainda vale
relacionados: [design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/10-padroes-de-projeto-gof/01-natureza-do-padrao-e-catalogo, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/10-padroes-de-projeto-gof/05-comportamentais-colaboracao-e-travessia]
---
# Padrões e recursos de linguagem

## Conceitos

**A tese.** Um padrão descreve uma solução que se reimplementa a cada uso porque a linguagem não tem como expressá-la uma vez. Quando a linguagem ganha um recurso que a expressa, o padrão encolhe, vira parte do idioma ou desaparece. Em 1996, um estudo do catálogo clássico concluiu que, em linguagens dinâmicas com tipos como valores, funções de primeira classe, macros, combinação de métodos, despacho múltiplo e módulos, **16 dos 23 padrões têm implementação qualitativamente mais simples, ou invisível, para pelo menos alguns dos seus usos** em comparação com a linguagem estática e baseada em classes para a qual o catálogo foi escrito. A formulação exata importa: *alguns usos*, não todos; e a comparação é com uma linguagem específica da época, não com as linguagens de hoje.

**Três níveis de implementação de um padrão** (mesma fonte):

- *Invisível*: tão incorporado à linguagem que ninguém nota (por exemplo, o antigo padrão de encapsular dados em classe sumiu quando a classe passou a substituir a estrutura de dados simples).
- *Informal*: descrito em prosa, referido pelo nome, reimplementado do zero a cada uso.
- *Formal*: implementado no próprio programa como construção reutilizável (em geral com macros ou funções de ordem superior), instanciado a cada uso.

**Os recursos que mais absorvem padrões.**

| Recurso | Padrões que ele simplifica ou absorve | Como |
|---|---|---|
| Tipos (classes) como valores de primeira classe | Abstract Factory, Factory Method, Flyweight, State, Proxy, Chain of Responsibility | A própria classe serve de fábrica; não há hierarquia dupla de fábricas e produtos |
| Funções de primeira classe e fechos | Strategy, Command, Template Method, Visitor (e Observer, Iterator interno, Decorator) | A variante vira parâmetro ou campo função; o fecho é um comportamento com estado associado, sem o custo de uma classe |
| Macros | Interpreter, Iterator | Linguagem específica de domínio traduzida em tempo de compilação |
| Combinação de métodos (antes/depois/em volta) | Mediator, Observer | Notificar depois de cada mudança, sem código no sujeito |
| Despacho múltiplo | Builder (e Visitor) | Uma função de conversão com método por par (tipo de entrada, tipo de saída), extensível, sem diretor nem `switch` |
| Módulos com exportação seletiva | Facade | Basta exportar os nomes que formam a interface; sem classe intermediária |
| Valores imutáveis e cópia com alteração | Prototype, Memento, Builder fluente | Copiar é barato e seguro; snapshot é o próprio valor anterior |
| Tipos soma e casamento de padrões | Visitor, Interpreter, State (em parte), Null Object | Os casos fixos viram um tipo; operações são funções que casam sobre ele |
| Iteração embutida (laço "para cada", geradores, operações de coleção) | Iterator | A linguagem oferece o protocolo e sintaxe; raramente se escreve o iterador |
| Valor constante por módulo e injeção | Singleton | Um valor criado uma vez e passado, sem acesso global (ver [08](./08-instancia-unica-global-e-alternativas.md)) |

**Os sete fora da lista** do estudo de 1996 são Prototype, Singleton, Adapter, Bridge, Composite, Decorator e Memento. Isso não os torna imunes: Singleton, por exemplo, foi tratado nos mesmos slides como implementável por memoização ou por despacho sobre constantes; Prototype e Memento ganham muito de valores imutáveis; Decorator e Composite têm formulações funcionais (composição de funções; monoide). A lista é um ponto de partida, e o que decide é cada uso.

**Equivalências formais úteis.**

- *Visitor ≅ tipo soma.* Os dois representam um valor que é exatamente um entre vários casos. Com soma e casamento de padrões, as operações são funções externas; com Visitor, a mesma garantia de tratamento exaustivo vem de uma pequena hierarquia, útil em linguagem orientada a objetos sem soma.
- *Composite ≅ monoide.* Quem usaria um Composite pode reconhecê-lo como uma operação binária associativa com elemento neutro.
- *Null Object ≅ elemento neutro.* O objeto nulo é o elemento neutro da operação (ou o valor "ausente" tratado como valor).
- *Strategy, Command e Template Method ≅ função como parâmetro.*
- *Iterator interno ≅ função de ordem superior sobre coleção.*

Essas equivalências dão precisão (têm leis que se verificam) em troca de abstração; a posição prática adotada aqui é usá-las quando a equipe as domina e o ganho é claro (ver [08 do assunto](../08-paradigma-funcional-e-imutabilidade/INDICE.md)).

**O que sobra do padrão depois que o recurso o absorve.** A *ideia de projeto* permanece: continua sendo preciso decidir o que varia, onde isolar, quem escolhe. O que desaparece é o *molde de classes*: interface de um método, classes concretas, fábrica, hierarquia paralela. Por isso o catálogo continua útil como vocabulário e checklist de forças, ainda que a implementação seja uma função de uma linha.

## Regras

1. **DEVE** verificar, antes de montar a versão com classes de um padrão, se a linguagem em uso oferece o recurso equivalente (função de primeira classe, tipo soma, módulo, iteração embutida, valores imutáveis). Porque: reimplementar à mão o que o idioma dá é código a mais para ler e manter.
2. **DEVE** usar função passada como parâmetro no lugar de Strategy, Command simples, Template Method e observador quando a variante é uma operação sem estado. Porque: mesma flexibilidade, sem interface, classes e fiação.
3. **DEVERIA** manter classe, e não função, quando o comportamento tem várias operações (executar e desfazer), estado nomeado, necessidade de serialização ou inspeção. Porque: fecho esconde o estado capturado e não se serializa.
4. **DEVERIA** representar "um entre vários casos fixos" com tipo soma e casamento exaustivo quando a linguagem tem soma, e usar Visitor onde não tem. Porque: o compilador aponta cada ponto a revisar quando um caso é acrescentado.
5. **DEVERIA** pensar no eixo de extensão: operações crescem e casos são estáveis (soma, Visitor); casos crescem e operações são estáveis (polimorfismo com método na classe). Porque: cada forma barateia um eixo e encarece o outro.
6. **DEVERIA** tornar imutáveis os valores de domínio, o que dispensa a maior parte de Prototype, Memento e Builder fluente (copiar com alteração, guardar a versão anterior). Porque: copiar é seguro e snapshot é grátis.
7. **DEVERIA** usar módulo com exportação seletiva como fachada, quando disponível. Porque: dispensa objeto intermediário.
8. **DEVERIA** registrar, ao usar o recurso nativo, o nome do padrão no comentário só se ajuda o leitor a reconhecer a intenção ("estratégia de reenvio, passada como função"). Porque: o vocabulário continua valendo mesmo que a estrutura mude.
9. **EVITAR** portar o diagrama do catálogo literalmente para linguagem que tem recurso melhor. Porque: o resultado é um desenho do século anterior.
10. **EVITAR** concluir que padrões são desnecessários por essa razão. Porque: as forças (variação, acoplamento, extensão) continuam; só mudou o mecanismo. O catálogo também registra consequências que não dependem da linguagem.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Variante é uma operação sem estado | Função como parâmetro (Strategy, Command, Template Method, observador) | Objeto com interface, se há estado ou várias operações |
| Casos fixos e operações que crescem | Tipo soma + funções que casam; Visitor se não há soma | Polimorfismo com método na classe se os casos crescem |
| A linguagem tem tipos como valores ou funções de criação | Passe o tipo ou a função de criação como "fábrica" | Interface de fábrica e fábricas concretas se a linguagem não oferece |
| Linguagem tem módulos com exportação seletiva | Módulo como Facade | Classe de fachada |
| Valores imutáveis são o padrão | Cópia com alteração (Prototype) e valor anterior como snapshot (Memento) | Clonagem profunda e memento explícito quando há estado mutável |
| Linguagem tem parâmetros nomeados e valores padrão | Sem Builder fluente | Builder quando há passos, validação cruzada ou representações diferentes |
| Linguagem tem iteração embutida | Use o protocolo nativo; escreva geradores | Iterador próprio só para estrutura sem suporte |
| Preciso de ponto de extensão em uma biblioteca para terceiros | Funções injetadas ou interface pública estável | Subclasse (Template Method, Factory Method) se a biblioteca é por herança |
| Padrão tem custo de ensino alto na equipe | Prefira a forma mais simples | Formas formais (soma, monoide) se a equipe já as usa |

> Nota (posição minoritária): a leitura de que padrões são sintomas de linguagem fraca é forte em parte da comunidade de linguagens com muitos recursos, e há quem trate a presença de padrões em programas como sinal de problema. A posição dominante em engenharia de software industrial é que padrões continuam sendo vocabulário e registro de consequências, e que boa parte do catálogo ficou mais simples, mas não obsoleta. Os autores originais admitiram, em retrospecto, que reclassificariam alguns padrões e acrescentariam outros (como injeção de dependência e objeto nulo), e um deles quis remover o Singleton, sem consenso entre os quatro.

## Checklist

**Ao planejar**

- [ ] Listei o padrão pretendido e verifiquei o recurso equivalente da linguagem.
- [ ] A variante é uma operação (função) ou exige estado e várias operações (objeto)?
- [ ] Os casos são fixos (soma) ou crescem (polimorfismo)?
- [ ] Os valores de domínio são imutáveis (o que dispensa Prototype, Memento e parte do Builder)?
- [ ] A equipe domina o recurso (soma, fecho, composição de funções)?

**Ao revisar**

- [ ] Não há interface de um método com classes triviais onde uma função bastaria.
- [ ] Não há fábrica com hierarquia paralela onde o tipo ou a função de criação bastam.
- [ ] O tipo soma é casado sem curinga, para que o compilador acuse casos novos.
- [ ] Onde a classe foi mantida, existe motivo (estado, várias operações, serialização, interface pública).
- [ ] Observadores e comandos como funções têm cancelamento e nome claro.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Interface de um único método e uma classe por variante, em linguagem com funções de primeira classe | Passe funções |
| Hierarquia de fábricas e produtos espelhada, em linguagem com tipos como valores | Passe o tipo ou a função de criação |
| Visitor com `aceitar` em linguagem com tipos soma | Soma + casamento exaustivo |
| Classe "fachada" que só repassa chamadas em linguagem com módulos | Módulo com exportação seletiva |
| Clonagem profunda manual de valores que poderiam ser imutáveis | Torne imutável e copie com alteração |
| Iterador escrito à mão sobre lista comum | Use iteração embutida |
| Singleton implementado com acesso estático global onde um valor de módulo injetado serve | Ver [08](./08-instancia-unica-global-e-alternativas.md) |
| Casamento de padrões com curinga sobre soma que cresce | Casamento exaustivo, sem caso padrão |

## Exemplo agnóstico

Strategy e Command com e sem classes; Visitor como soma:

```
// Com classes (necessário só se a linguagem não tem funções de primeira classe)
interface PoliticaDeDesconto:
    calcular(pedido) -> Dinheiro
classe DescontoPorVolume implementa PoliticaDeDesconto: ...
classe DescontoFidelidade implementa PoliticaDeDesconto: ...
checkout = Checkout(politica = DescontoPorVolume())

// Com função (variante sem estado)
funcao descontoPorVolume(pedido) -> Dinheiro: ...
funcao descontoFidelidade(pedido) -> Dinheiro: ...
checkout = Checkout(politica = descontoPorVolume)       // parâmetro função

// Quando a classe volta a fazer sentido: estado e duas operações
classe AplicarCupom implementa Comando:
    construtor(pedido, codigo)
    executar():  anterior = pedido.total; pedido.aplicar(codigo)
    desfazer():  pedido.definirTotal(anterior)

// Prototype e Memento com valores imutáveis
pedidoNovo = pedido.com(frete = Dinheiro(0))             // cópia com alteração
historico.adicionar(pedido)                             // snapshot é o valor anterior

// Facade como módulo: exporta só a interface pública
modulo pagamentos:
    exporta cobrar, estornar          // classes internas ficam privadas
```

O desenho continua a ser o mesmo (isolar o que varia, escolher fora do contexto); só a forma de expressar encolhe.

## Referências

**Livros**

- Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software* — https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610 — embasa: catálogo de vinte e três padrões escritos para linguagem baseada em classes (página oficial aberta; texto do livro não aberto: citado por conhecimento consolidado, e a posição do catálogo é confirmada pelo estudo de Norvig e pelo verbete abaixo).
- Robert Nystrom, *Game Programming Patterns*, capítulos Command e Observer — https://gameprogrammingpatterns.com/command.html e https://gameprogrammingpatterns.com/observer.html — embasa: comando e observador como funções e fechos em linguagens que os têm, e quando a classe continua preferível.

**Artigos/papers**

- Peter Norvig, *Design Patterns in Dynamic Languages* (1996) — https://norvig.com/design-patterns/design-patterns.pdf — embasa: 16 dos 23 padrões invisíveis ou mais simples (tipos de primeira classe: Abstract Factory, Flyweight, Factory Method, State, Proxy, Chain of Responsibility; funções de primeira classe: Command, Strategy, Template Method, Visitor; macros: Interpreter, Iterator; combinação de métodos: Mediator, Observer; despacho múltiplo: Builder; módulos: Facade), níveis invisível, informal e formal, Singleton por memoização.

**Blogs**

- Mark Seemann, *From design patterns to category theory* — https://blog.ploeh.dk/2017/10/04/from-design-patterns-to-category-theory/ — embasa: correspondências entre padrões e abstrações com leis (Composite e Builder como monoide, Null Object como elemento neutro, Visitor como soma, State como mônada de estado).
- Mark Seemann, *Visitor as a sum type* — https://blog.ploeh.dk/2018/06/25/visitor-as-a-sum-type/ — embasa: Visitor e tipo soma são isomorfos; soma com casamento é mais curto quando a linguagem a oferece.

**Sites/guias de referência**

- Wikipedia, *Design Patterns (book)* — https://en.wikipedia.org/wiki/Design_Patterns — embasa: crítica de que os padrões compensam limitações de linguagem, estudo de Norvig e retrospectiva dos autores.
- Wikipedia, *Software design pattern* — https://en.wikipedia.org/wiki/Software_design_pattern — embasa: padrões que dependem de estado mutável e adequação ao paradigma.
- Refactoring Guru, *Strategy* — https://refactoring.guru/design-patterns/strategy — embasa: em linguagens com recursos funcionais, as variantes podem ser funções anônimas.
