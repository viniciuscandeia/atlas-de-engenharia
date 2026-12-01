---
assunto: "design-de-codigo"
topico: "10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando"
resumo: "Strategy, State, Template Method, Command e Memento: como variar algoritmos, comportamento por estado, esqueletos de processo, requisições como objetos e snapshots de estado, com consequências, confusões e a alternativa por função quando a linguagem permite."
quando_ler: "ao trocar uma condicional grande por variantes, ao modelar objeto que muda de comportamento conforme o estado, ao fixar um processo com passos extensíveis, ao implementar desfazer, fila ou registro de operações, ou ao guardar e restaurar estado"
relacionados: [design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/10-padroes-de-projeto-gof/06-distincao-entre-padroes-parecidos, design-de-codigo/10-padroes-de-projeto-gof/07-padroes-e-recursos-de-linguagem, concorrencia-e-estado]
---
# Padrões comportamentais: algoritmo, estado e comando

Estes cinco padrões distribuem *comportamento* entre objetos. Quatro deles (Strategy, State, Command e, em parte, Template Method) têm versão natural como função quando a linguagem tem funções de primeira classe (ver [07](./07-padroes-e-recursos-de-linguagem.md)). Máquinas de estado explícitas como técnica (autômato com pilha, hierárquico, concorrente) e padrões de concorrência pertencem a [concorrência e estado](../../concorrencia-e-estado/); aqui o State aparece só como padrão de projeto de objetos. Os demais comportamentais estão em [05](./05-comportamentais-colaboracao-e-travessia.md).

## Conceitos

**Strategy (estratégia).**

- *Intenção*: definir uma família de algoritmos, colocar cada um num objeto próprio e torná-los intercambiáveis.
- *Estrutura*: Contexto (guarda uma estratégia e delega), interface Strategy (um método de execução), Estratégias concretas, Cliente (escolhe e injeta; pode trocar em tempo de execução).
- *Usos*: trocar algoritmo em tempo de execução; várias classes que só diferem em um comportamento; isolar detalhes do algoritmo da lógica de negócio; substituir `if`/`switch` extenso sobre variantes de algoritmo.
- *Consequências*: troca em tempo de execução, composição no lugar de herança, novas estratégias sem alterar o contexto. Custo: classes e interfaces a mais, injustificadas se há poucos algoritmos que quase não mudam; o cliente precisa saber em que as estratégias diferem para escolher.
- *Versão funcional*: quando o comportamento é uma única operação sem estado, a estratégia é uma função passada como parâmetro ou guardada num campo; o padrão "some". Classes continuam úteis se a estratégia tem estado, várias operações ou dados nomeados.

**State (estado).**

- *Intenção*: permitir que um objeto mude de comportamento quando seu estado interno muda; de fora, parece que ele trocou de classe.
- *Problema típico*: o objeto se comporta como máquina de estados finitos, e cada método tem um `if`/`switch` sobre um campo de estado; ao crescer o número de estados, mudar uma transição obriga a editar condicionais em vários métodos.
- *Estrutura*: Contexto (guarda o estado atual e delega o que depende do estado), interface State (só os métodos que variam com o estado), Estados concretos (um por estado, com o código correspondente). As transições podem ser disparadas pelo contexto, pelos estados ou pelo cliente; quem as dispara depende das classes concretas.
- *Variações*: estados *estáticos* (sem dados por objeto; uma instância compartilhada serve a todos, na verdade um Flyweight; se o estado tem um só método e nenhum campo, basta uma função); estados *instanciados* (guardam dados da instância, como o tempo de uma ação em curso, e são criados a cada transição, com atenção a não destruir o estado em uso antes de seu método retornar); ações de entrada, para que o estado prepare o que lhe cabe qualquer que seja a origem da transição.
- *Alternativas mais simples*: campos booleanos permitem combinações inválidas (pulando e agachado ao mesmo tempo); uma enumeração com `switch` impede combinações inválidas e agrupa a lógica por estado, mas ainda espalha os dados específicos de cada estado pela classe. State vale quando comportamento *e dados* dependem do estado e há muitos estados ou mudanças frequentes.
- *Consequências*: cada estado em uma classe, novos estados sem alterar os existentes, contexto sem condicionais. Custo: classes a mais, excessivas para máquinas de poucos estados que raramente mudam; o fluxo de transições fica distribuído, difícil de ver de uma vez (considere uma tabela de transições quando é mais legível).
- *Confusões*: com Strategy, ver abaixo e em [06](./06-distincao-entre-padroes-parecidos.md).

**Template Method (método-modelo).**

- *Intenção*: definir na superclasse o esqueleto de um algoritmo e deixar subclasses sobrescreverem passos específicos sem mudar a estrutura.
- *Estrutura*: método-modelo (não sobrescrevível, de preferência), passos *abstratos* (toda subclasse implementa), passos *opcionais* com implementação padrão e *ganchos* (passos opcionais de corpo vazio, que são pontos de extensão).
- *Usos*: clientes devem estender só certos passos; classes com algoritmos quase idênticos, com diferenças pequenas (duplicação puxada para a superclasse).
- *Consequências*: reduz duplicação e isola mudanças nos passos. Custo: o esqueleto fixo limita alguns clientes; suprimir um passo padrão em subclasse pode violar a substituição de Liskov; quanto mais passos, mais difícil manter; herança é estática.
- *Confusões*: Strategy usa composição, atua no nível de objeto e pode trocar em tempo de execução; Template Method usa herança, atua no nível de classe e é estático. Factory Method é uma especialização de Template Method. Com funções de primeira classe, o passo variável vira parâmetro função da rotina comum.

**Command (comando).**

- *Intenção*: transformar uma requisição em um objeto autônomo que guarda todas as informações dela, para passar como argumento, adiar, enfileirar, registrar e desfazer. Em outras palavras, é uma chamada de método tornada objeto, uma versão orientada a objetos de função de retorno de chamada.
- *Estrutura*: Comando (interface `executar`, e `desfazer` quando aplicável), Comandos concretos (guardam o receptor e os parâmetros), Receptor, Invocador (guarda e dispara comandos), Cliente.
- *Usos*: parametrizar objetos com operações (configuração de entradas, itens de menu trocáveis); enfileirar, agendar, serializar e executar remotamente ou depois; operações reversíveis (histórico de comandos com ponteiro para o "atual" permite várias camadas de desfazer e refazer); desacoplar atores de controladores, com comandos que qualquer ator executa; repetição (replay) por registro de comandos.
- *Desfazer*: o comando guarda o estado que alterou (por exemplo, a posição anterior), em vez de um snapshot do objeto inteiro; alternativamente executa-se a operação inversa, que às vezes é difícil ou impossível de escrever. Combina com Memento quando o snapshot é a forma mais simples.
- *Consequências*: separa quem invoca de quem executa, novos comandos sem alterar o cliente, composição de comandos simples em complexos. Custo: uma camada a mais entre remetente e receptor.
- *Versão funcional*: um comando de uma única operação é um fecho (função com estado capturado). Prefira classe quando há várias operações (`executar`, `desfazer`) ou quando os dados do comando devem ser legíveis, serializáveis e inspecionáveis; fechos escondem o estado capturado e não serializam.
- *Confusões*: Command descreve *uma* operação como objeto (adiar, enfileirar, registrar); Strategy descreve *formas diferentes de fazer a mesma coisa*. Comando nulo (objeto que não faz nada) evita testes de ausência em botões não atribuídos.

**Memento (lembrança).**

- *Intenção*: salvar e restaurar o estado anterior de um objeto sem expor seus detalhes internos.
- *Estrutura*: Originador (cria o snapshot e restaura a partir dele), Memento (opaco para o resto do código), Zelador (guarda o histórico, sem ler o conteúdo).
- *Usos*: desfazer, reverter uma transação que falhou, snapshots quando getters e setters quebrariam o encapsulamento.
- *Consequências*: snapshots sem violar encapsulamento; originador mais simples (o zelador guarda o histórico). Custo: snapshots frequentes consomem muita memória; o zelador precisa descartar mementos obsoletos; em linguagens dinâmicas o conteúdo do memento não fica realmente protegido.
- *Alternativas*: estruturas persistentes e valores imutáveis dão histórico por compartilhamento estrutural, e Prototype serve quando o objeto é simples e sem ligações externas; em desfazer, guardar só o dado alterado (Command) costuma bastar.

**Strategy × State (resumo).** Ambos delegam a um colaborador substituível. Em Strategy as estratégias são independentes e não se conhecem; o *cliente* escolhe. Em State os estados podem conhecer uns aos outros e *disparar transições* no contexto. State pode ser visto como extensão de Strategy.

## Regras

1. **DEVE** introduzir Strategy quando há variação real de algoritmo (duas ou mais variantes que mudam ou crescem) e a escolha precisa ocorrer em um só lugar, fora do contexto. Porque: o contexto não deve conhecer os detalhes nem a escolha.
2. **DEVE** usar função em vez de interface e classes quando a variante é uma única operação sem estado. Porque: dá a mesma flexibilidade com menos cerimônia (ver [07](./07-padroes-e-recursos-de-linguagem.md)).
3. **DEVE** em State manter a interface de estado só com os métodos cujo comportamento varia, e centralizar (ou documentar) as transições. Porque: transição espalhada sem mapa vira lógica impossível de verificar.
4. **DEVERIA** preferir enumeração com `switch` ou tabela de transições a State enquanto há poucos estados e pouca lógica por estado. Porque: State acrescenta classes que só compensam quando comportamento e dados variam por estado.
5. **DEVERIA** usar estados estáticos (instância compartilhada) quando não há dado por objeto, e instanciados quando há. Porque: evita alocação à toa, sem compartilhar dado mutável.
6. **DEVERIA** declarar o método-modelo como não sobrescrevível e limitar os ganchos aos que têm uso real. Porque: preserva o esqueleto e reduz o acoplamento entre classe base e subclasses.
7. **DEVERIA** preferir Strategy ou função a Template Method quando a variação deve mudar em tempo de execução ou a hierarquia já é usada para outra coisa. Porque: herança é estática e ocupa o único eixo de herança.
8. **DEVERIA** fazer o comando carregar todos os dados necessários, ser serializável quando for enfileirado ou registrado, e guardar só o estado alterado ao oferecer desfazer. Porque: comando que depende de estado externo implícito não reproduz nem se desfaz.
9. **EVITAR** Strategy para algoritmos que quase nunca mudam e são poucos. Porque: o custo de classes e interface supera o da condicional.
10. **EVITAR** Memento com snapshots completos e frequentes de objetos grandes sem política de descarte. Porque: consome memória sem limite.
11. **EVITAR** subclasse de Template Method que suprime ou inverte o passo padrão da base. Porque: sinal de violação de Liskov; a hierarquia está errada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Duas ou três variantes estáveis de um algoritmo | Condicional simples | Se crescerem ou se repetirem em vários pontos, Strategy |
| Variante é uma operação sem estado | Função passada como parâmetro | Se tem estado ou várias operações, objeto Strategy |
| Comportamento e dados mudam conforme o estado e há muitos estados | State | Poucos estados: enumeração com `switch` ou tabela de transições |
| Estado sem dados por objeto | Estado como instância compartilhada (ou função) | Estado com dados: nova instância a cada transição |
| Máquina de estados com pilha, hierarquia ou concorrência | Consulte a técnica de máquinas de estado em [concorrência e estado](../../concorrencia-e-estado/) | State simples basta para o fluxo linear |
| Processo fixo com passos que variam e a variação é estática | Template Method | Se varia em tempo de execução, Strategy ou função como parâmetro |
| Operação precisa ser adiada, enfileirada, registrada ou desfeita | Command | Se só é uma chamada imediata, chame o método |
| Desfazer simples de operações localizáveis | Command com o estado alterado guardado | Snapshot por Memento ou valor imutável quando o estado é complexo |
| Snapshot de objeto simples sem ligações externas | Prototype (cópia) ou valor imutável | Memento quando o estado interno deve permanecer opaco |

> Nota (posição minoritária): parte dos autores trata Strategy, State e Bridge como a mesma estrutura de delegação e vê State como uma Strategy cujo valor muda sozinho. A posição dominante, adotada aqui, distingue pela intenção e por quem controla a troca (cliente em Strategy, o próprio contexto ou os estados em State).

## Checklist

**Ao planejar**

- [ ] A variação é real (duas ou mais variantes, ou crescimento previsível), e não só hipotética?
- [ ] A variante é uma operação sem estado (função) ou exige objeto?
- [ ] No State, listei estados, eventos e transições antes de escrever classes?
- [ ] No Command, defini o que o comando carrega e se precisa ser serializável?
- [ ] Para desfazer, escolhi entre estado alterado, operação inversa e snapshot?

**Ao revisar**

- [ ] A estratégia injetada é escolhida em um só lugar, fora do contexto.
- [ ] Os estados cobrem todas as combinações de evento e estado (inclusive as ignoradas de propósito).
- [ ] O método-modelo não é sobrescrito e os ganchos têm uso.
- [ ] Comandos não dependem de estado global implícito.
- [ ] Há limite para o histórico de desfazer ou de mementos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Interface de um método com uma só implementação e nenhuma outra em vista | Remova ou use função |
| Estratégia escolhida por `switch` dentro do próprio contexto | Mova a escolha para quem monta o contexto |
| Campos booleanos que permitem estados contraditórios | Enumeração ou State |
| Estados que se conhecem em teia, sem mapa de transições | Centralize transições numa tabela ou num ponto único |
| Hierarquia Template Method com subclasses que desligam passos da base | Troque por Strategy ou composição |
| Comando que lê estado global na hora de desfazer | Guarde no comando o estado anterior |
| Pilha de desfazer sem limite de tamanho | Limite o histórico e descarte mementos antigos |
| Contexto que repassa tudo a estratégias com os mesmos dados copiados | Passe só o que a estratégia precisa ou exponha uma interface de leitura |

## Exemplo agnóstico

Cenário: documento com fluxo de publicação (rascunho, moderação, publicado). Primeiro o problema, depois a refatoração para State; ao final, a alternativa mais simples.

```
// Antes: condicional em cada método
classe Documento:
    estado: enum {RASCUNHO, MODERACAO, PUBLICADO}
    publicar():
        se estado == RASCUNHO:   estado = MODERACAO
        senao se estado == MODERACAO e usuario.ehAdmin: estado = PUBLICADO
        // PUBLICADO: nada a fazer

// Depois: State (justificado se há muitos estados e regras por estado)
interface EstadoDoDocumento:
    publicar(doc)
    editar(doc, texto)

classe Rascunho implementa EstadoDoDocumento:
    publicar(doc): doc.irPara(Moderacao)
    editar(doc, texto): doc.texto = texto
classe Moderacao implementa EstadoDoDocumento:
    publicar(doc): se doc.usuarioAtual.ehAdmin: doc.irPara(Publicado)
    editar(doc, texto): rejeitar("em moderação")
classe Publicado implementa EstadoDoDocumento:
    publicar(doc): // sem efeito
    editar(doc, texto): rejeitar("publicado")

classe Documento:
    estadoAtual: EstadoDoDocumento = Rascunho
    publicar(): estadoAtual.publicar(this)
    irPara(novo): estadoAtual = novo

// Alternativa para poucos estados: tabela de transições
transicoes = { (RASCUNHO, publicar): MODERACAO,
               (MODERACAO, publicar): PUBLICADO se ehAdmin }
```

Command com desfazer, guardando só o estado alterado:

```
classe MoverUnidade implementa Comando:
    construtor(unidade, destino)
    executar(): anterior = unidade.posicao; unidade.moverPara(destino)
    desfazer(): unidade.moverPara(anterior)

historico = []; atual = 0
executarComando(c): c.executar(); historico[atual++] = c   // descarta o que vem depois
desfazerUltimo():  se atual > 0: historico[--atual].desfazer()
```

## Referências

**Livros**

- Robert Nystrom, *Game Programming Patterns*, capítulos Command e State — https://gameprogrammingpatterns.com/command.html e https://gameprogrammingpatterns.com/state.html — embasa: comando como chamada de método reificada, desfazer guardando estado alterado, fecho como comando simples, e State com enumeração versus classes, estados estáticos e instanciados e ações de entrada.
- Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software*, capítulo 5 (padrões comportamentais) — https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610 — embasa: catálogo comportamental (página oficial aberta; texto do livro não aberto: citado por conhecimento consolidado, com as regras confirmadas pelas páginas de referência).
- Joshua Kerievsky, *Refactoring to Patterns*, capítulo de simplificação — https://www.informit.com/store/refactoring-to-patterns-9780321213358 — embasa: Replace Conditional Logic with Strategy, Replace State-Altering Conditionals with State, Replace Conditional Dispatcher with Command, Form Template Method.

**Artigos/papers**

- Peter Norvig, *Design Patterns in Dynamic Languages* — https://norvig.com/design-patterns/design-patterns.pdf — embasa: Strategy "invisível" com funções de primeira classe e State simplificado com tipos de primeira classe.

**Blogs**

- Martin Fowler, *Is Design Dead?* — https://martinfowler.com/articles/designDead.html — embasa: preferir a condicional simples a um padrão até a necessidade aparecer.

**Sites/guias de referência**

- Refactoring Guru, *Strategy* — https://refactoring.guru/design-patterns/strategy — embasa: intenção, passos, custos e relação com State, Command, Template Method e Decorator.
- Refactoring Guru, *State* — https://refactoring.guru/design-patterns/state — embasa: transições, passos de implementação e relação com Strategy.
- Refactoring Guru, *Template Method* — https://refactoring.guru/design-patterns/template-method — embasa: ganchos, custos e relação com Strategy e Factory Method.
- Refactoring Guru, *Command* — https://refactoring.guru/design-patterns/command — embasa: enfileirar, desfazer e relação com Memento, Strategy e Chain of Responsibility.
- Refactoring Guru, *Memento* — https://refactoring.guru/design-patterns/memento — embasa: snapshots sem violar encapsulamento e relação com Command e Prototype.
