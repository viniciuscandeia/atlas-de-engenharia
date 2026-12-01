---
assunto: design-de-codigo
topico: 10-padroes-de-projeto-gof/06-distincao-entre-padroes-parecidos
resumo: Como distinguir padrões de estrutura quase idêntica (Strategy, State, Bridge; Decorator, Proxy, Adapter, Facade; Composite e Decorator; Observer e Mediator; Template Method e Strategy; Command e Strategy; as quatro criacionais), com perguntas de decisão, tabelas e erros de nomeação.
quando_ler: ao escolher entre dois padrões que parecem servir, ao nomear uma classe, ao revisar se o nome do padrão no código é honesto, ou ao explicar a diferença a quem só enxerga "um objeto que delega a outro"
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/10-padroes-de-projeto-gof/01-natureza-do-padrao-e-catalogo, design-de-codigo/10-padroes-de-projeto-gof/03-padroes-estruturais, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/10-padroes-de-projeto-gof/05-comportamentais-colaboracao-e-travessia]
---
# Distinção entre padrões parecidos

## Conceitos

**Por que se confundem.** Os padrões de maior confusão compartilham um mecanismo: um objeto guarda uma referência a outro, do mesmo tipo de interface, e delega. Olhar o diagrama de classes não separa os padrões. O que os separa é a *intenção* e quatro eixos observáveis:

1. **O que o invólucro faz com a interface** do envolvido: converte, mantém, amplia ou simplifica.
2. **Quem controla a troca** do colaborador: o cliente, o próprio contexto, o estado ou o criador.
3. **Quantos colaboradores** há: um, vários em árvore, um subsistema inteiro.
4. **O que o colaborador pode saber**: ignora os irmãos, os conhece e dispara transições, ou só conhece o mediador.

**Regra de ouro.** O nome do padrão comunica ao leitor o problema que o código resolve. Dois trechos podem ter a mesma estrutura e nomes diferentes porque resolvem problemas diferentes.

**Strategy × State × Bridge (e, em parte, Adapter).**

| Critério | Strategy | State | Bridge |
|---|---|---|---|
| Problema | Variar a *forma de fazer* uma coisa | Variar o *comportamento conforme o estado* do objeto | Evitar explosão de subclasses em duas dimensões independentes |
| Quem troca o colaborador | O cliente (de fora) | O próprio contexto ou os estados (transições) | O cliente liga uma vez, em geral na construção |
| Colaboradores se conhecem? | Não, são independentes | Sim, podem disparar transições | Não; abstração e implementação são hierarquias separadas |
| Quando se decide | Em qualquer momento, por escolha do cliente | Durante a vida do objeto, por eventos | De antemão, no projeto das duas hierarquias |
| Pergunta-teste | "Existem várias maneiras de calcular isto?" | "O objeto se comporta de forma diferente conforme em que fase está?" | "Estou estendendo a mesma classe em dois eixos?" |

**Decorator × Proxy × Adapter × Facade.**

| Critério | Adapter | Decorator | Proxy | Facade |
|---|---|---|---|---|
| Interface do invólucro | Diferente da do adaptado | Igual (ou ampliada) | Igual | Diferente e simplificada |
| Propósito | Tornar compatível | Acrescentar comportamento | Controlar acesso e ciclo de vida | Simplificar um subsistema |
| Quantos objetos envolve | Um, em geral | Um (empilhável, recursivo) | Um | Vários (subsistema) |
| Quem compõe | O cliente liga a interface esperada | O cliente empilha livremente | O proxy costuma criar e gerir o serviço | A fachada conhece o subsistema |
| Substituível pelo envolvido? | Não (interface diferente) | Sim | Sim | Não |
| Pergunta-teste | "Este objeto serve, mas fala outra língua?" | "Quero acrescentar algo a esta chamada?" | "Quero controlar quando e se esta chamada chega?" | "Quero esconder essa complexidade toda atrás de poucas operações?" |

Nota prática: cache, registro e autorização aparecem nos dois lados. Se o cliente compõe livremente e as camadas se empilham, é Decorator; se a camada gerencia o ciclo de vida do serviço (cria sob demanda, protege, representa remoto), é Proxy.

**Decorator × Composite × Chain of Responsibility.**

- Decorator e Composite usam composição recursiva. O decorador envolve *exatamente um* filho e *acrescenta* responsabilidade. O composto contém *vários* filhos e *combina* resultados.
- Decorator e Chain of Responsibility passam a chamada adiante. O decorador não rompe o fluxo (estende e delega); o tratador da cadeia pode agir de forma independente e *interromper* a propagação.

**Observer × Mediator (e Facade).**

- Observer: vínculo dinâmico *unidirecional*; assinantes seguem um publicador.
- Mediator: dependências *mútuas* removidas; todos conhecem só o mediador, que coordena.
- Facade: simplifica o acesso a um subsistema, sem acrescentar função; os objetos do subsistema continuam falando entre si.
- Pergunta-teste: "Quem precisa saber de quem?" Muitos conhecem muitos, centralize (Mediator). Poucos seguem um que emite, assine (Observer). Um cliente precisa de uma entrada simples, fachada.

**Template Method × Strategy.** Template Method varia passos por *herança* (nível de classe, estático). Strategy varia algoritmo por *composição* (nível de objeto, troca em tempo de execução). Pergunta-teste: "A variação precisa mudar com o objeto vivo, ou a hierarquia já está ocupada?" Se sim, Strategy ou função.

**Command × Strategy.** Ambos parametrizam um objeto com uma ação. Command transforma uma *operação* em objeto, com parâmetros em campos, para adiar, enfileirar, registrar e desfazer. Strategy descreve *formas diferentes de fazer a mesma coisa* dentro de um contexto.

**Command × Memento × Prototype (desfazer).** Command guarda o que fazer (e o necessário para desfazer); Memento guarda o estado antes da operação; Prototype copia o objeto quando é simples e sem ligações externas. Juntos: o comando executa a operação e o memento guarda o estado imediatamente anterior.

**As criacionais.**

| Padrão | Pergunta que responde | Mecanismo |
|---|---|---|
| Factory Method | "Quem decide o tipo concreto *deste* produto?" | Herança: subclasse do criador sobrescreve o método |
| Abstract Factory | "Como garantir que *estas peças combinem*?" | Composição: objeto fábrica com um método por produto |
| Builder | "Como montar *um* objeto em passos, com opcionais ou várias representações?" | Objeto construtor com passos; o produto sai ao final |
| Prototype | "Como criar copiando, sem conhecer a classe concreta?" | `clonar()` sobre uma instância existente |

Em ordem de flexibilidade e custo crescentes, projetos costumam evoluir de Factory Method para Abstract Factory, Prototype ou Builder. Abstract Factory devolve o produto na hora; Builder permite passos antes de entregar.

**Flyweight × Singleton.** Singleton: exatamente uma instância, pode ser mutável, acesso global. Flyweight: muitas instâncias de estado intrínseco diferente, imutáveis, compartilhadas por fábrica. Se todo o estado compartilhado vira um só objeto, parecem iguais; a mutabilidade e o acesso global os separam.

**Iterator × Visitor × Composite.** Composite define a estrutura em árvore; Iterator a percorre linearmente sem expor a representação; Visitor aplica operações a todos os nós, mesmo de classes diferentes, e pode acompanhar um Iterator.

## Regras

1. **DEVE** escolher entre padrões parecidos pela intenção e pelas respostas aos quatro eixos (o que muda na interface, quem troca, quantos colaboradores, o que o colaborador sabe). Porque: a estrutura sozinha não diferencia.
2. **DEVE** nomear a classe pelo padrão que ela realmente implementa, ou pela responsabilidade se nenhum padrão se aplica. Porque: o nome é o contrato de leitura; "Proxy" que converte interface engana quem lê.
3. **DEVE** usar Strategy quando o *cliente* escolhe a variante e as variantes não se conhecem, e State quando o *objeto* muda de comportamento com o estado e as transições fazem parte do comportamento. Porque: a quem pertence a troca é a distinção principal.
4. **DEVERIA** usar Adapter quando a interface já existe e é imutável, e Bridge quando se projetam as duas hierarquias de antemão. Porque: a intenção (acomodar versus planejar) muda o desenho.
5. **DEVERIA** decidir entre Decorator e Proxy por quem controla a composição e o ciclo de vida do serviço. Porque: Decorator é montado livremente pelo cliente; Proxy gerencia o serviço.
6. **DEVERIA** quando a estrutura é a mesma e a intenção ambígua, descrever o problema no comentário do tipo em uma linha. Porque: ajuda a revisão a validar o nome.
7. **EVITAR** debater o nome do padrão quando o problema já está resolvido de forma simples e clara. Porque: o objetivo é código legível; o nome é meio de comunicação.
8. **EVITAR** combinar três padrões de delegação no mesmo ponto sem necessidade (decorador de proxy de adaptador). Porque: cada camada é uma indireção a seguir.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Cliente escolhe entre algoritmos intercambiáveis | Strategy | Se o próprio objeto troca de comportamento com o estado, State |
| Objeto muda de comportamento por fase e as fases se conhecem | State | Poucos estados: enumeração ou tabela de transições |
| Duas dimensões independentes de variação | Bridge | Uma dimensão: Strategy ou herança |
| Interface diferente da esperada, sem poder alterar | Adapter | Se só falta comportamento, Decorator |
| Acrescentar comportamento mantendo a interface, composição livre | Decorator | Controle de acesso ou ciclo de vida: Proxy |
| Um subsistema inteiro com interface complexa | Facade | Se é um só objeto com interface torta, Adapter |
| Muitos objetos se conhecendo entre si | Mediator | Poucos seguindo um: Observer |
| Árvore de objetos, tratamento uniforme | Composite | Camada única de acréscimo: Decorator |
| Tratadores independentes, algum pode interromper | Chain of Responsibility | Acréscimo sempre encadeado: Decorator |
| Variar passos de um processo fixo por herança | Template Method | Variação em tempo de execução: Strategy |
| Uma operação como objeto (fila, registro, desfazer) | Command | Formas de fazer a mesma coisa: Strategy |
| Criar um produto por subclasse | Factory Method | Família consistente: Abstract Factory; passos: Builder; cópia: Prototype |

> Nota (posição minoritária): alguns autores, sobretudo na tradição funcional, tratam Strategy, State, Command e Observer como casos de "passar uma função", e consideram a discussão por intenção desnecessária. A posição dominante, adotada aqui, mantém a distinção como vocabulário, e reconhece que em linguagens com funções de primeira classe as diferenças de estrutura quase desaparecem (ver [07](./07-padroes-e-recursos-de-linguagem.md)).

## Checklist

**Ao planejar**

- [ ] Descrevi o problema em uma frase antes de escolher o nome do padrão.
- [ ] Respondi: muda a interface? Quem controla a troca? Quantos colaboradores? O que cada um sabe do outro?
- [ ] Escolhi o padrão pela resposta, e não pela primeira estrutura que lembra o caso.

**Ao revisar**

- [ ] O nome da classe condiz com a intenção (adaptador converte, decorador acrescenta, proxy controla, fachada simplifica).
- [ ] State e Strategy não foram trocados (quem controla a transição?).
- [ ] O Decorator mantém a interface; o Proxy não muda o significado da operação.
- [ ] O Mediator não está virando objeto-deus; o Observer não esconde um fluxo que deveria ser direto.
- [ ] Não há mais camadas de delegação do que problemas distintos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Strategy" cujas variantes trocam o contexto de uma para outra | É State; renomeie e centralize as transições |
| "State" em que o cliente escolhe o estado e nenhum estado muda sozinho | É Strategy; renomeie |
| "Decorator" que muda a interface do decorado | É Adapter ou Facade; renomeie |
| "Proxy" que acrescenta comportamento composto livremente pelo cliente | É Decorator; renomeie |
| "Facade" sobre um único objeto, só traduzindo | É Adapter |
| "Adapter" que simplifica e agrega vários objetos | É Facade |
| "Mediator" que só repassa eventos de um para muitos | É Observer |
| "Template Method" com troca em tempo de execução por flag | É Strategy; use composição |
| "Factory" que só chama o construtor de uma única classe | Remova |
| Padrões empilhados sem separar os problemas | Reduza ao menor conjunto que resolve cada problema |

## Exemplo agnóstico

O mesmo esqueleto de delegação, com três intenções diferentes:

```
interface Envio:
    enviar(mensagem)

// Decorator: acrescenta registro; cliente compõe
classe EnvioComRegistro implementa Envio:
    construtor(interno, log)
    enviar(m): log.info(m.id); interno.enviar(m)

// Proxy de proteção: controla acesso; gerencia o serviço real
classe EnvioProtegido implementa Envio:
    construtor(politica)                    // cria o envio real sob demanda
    enviar(m):
        se nao politica.permite(m.origem): rejeitar("sem permissão")
        real().enviar(m)

// Adapter: o fornecedor tem outra interface; converte
classe EnvioViaFornecedor implementa Envio:
    construtor(clienteFornecedor)
    enviar(m): clienteFornecedor.postar(m.para, m.corpo, formato = "texto")

// State vs Strategy: quem troca?
// Strategy: o cliente escolhe a política de reenvio e a entrega ao contexto
canal = Canal(politica = ReenvioExponencial())
// State: o próprio canal troca de comportamento (e as transições fazem parte da regra)
canal.estado: Fechado -> (falhas > 5) -> Aberto -> (tempo) -> MeioAberto -> Fechado
```

A estrutura "um objeto que guarda outro e delega" é a mesma nas quatro primeiras classes; a diferença está em o que fazem com a interface e com a chamada.

## Referências

**Livros**

- Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software* — https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610 — embasa: a descrição de cada padrão pela intenção, aplicabilidade e consequências (página oficial aberta; texto do livro não aberto: citado por conhecimento consolidado, com as distinções confirmadas nas páginas de referência abaixo).
- Robert Nystrom, *Game Programming Patterns*, capítulo State — https://gameprogrammingpatterns.com/state.html — embasa: distinção entre State (muda o delegado) e Strategy (desacopla comportamento).

**Artigos/papers**

- Peter Norvig, *Design Patterns in Dynamic Languages* — https://norvig.com/design-patterns/design-patterns.pdf — embasa: padrões "invisíveis" quando a linguagem os absorve, o que apaga diferenças de estrutura.

**Blogs**

- Mark Seemann, *From design patterns to category theory* — https://blog.ploeh.dk/2017/10/04/from-design-patterns-to-category-theory/ — embasa: padrões como vocabulário ambíguo e leitores que só o reconhecem se já o conhecem.

**Sites/guias de referência**

- Refactoring Guru, *Strategy* — https://refactoring.guru/design-patterns/strategy — embasa: Strategy × State × Bridge, Command, Decorator, Template Method.
- Refactoring Guru, *State* — https://refactoring.guru/design-patterns/state — embasa: State como extensão de Strategy.
- Refactoring Guru, *Decorator* — https://refactoring.guru/design-patterns/decorator — embasa: Decorator × Adapter, Proxy, Composite, Strategy, Chain.
- Refactoring Guru, *Proxy* — https://refactoring.guru/design-patterns/proxy — embasa: Proxy × Adapter, Decorator, Facade.
- Refactoring Guru, *Adapter* — https://refactoring.guru/design-patterns/adapter — embasa: Adapter × Facade, Proxy, Decorator, Bridge.
- Refactoring Guru, *Facade* — https://refactoring.guru/design-patterns/facade — embasa: Facade × Adapter, Mediator, Proxy.
- Refactoring Guru, *Observer* — https://refactoring.guru/design-patterns/observer — embasa: Observer × Mediator.
