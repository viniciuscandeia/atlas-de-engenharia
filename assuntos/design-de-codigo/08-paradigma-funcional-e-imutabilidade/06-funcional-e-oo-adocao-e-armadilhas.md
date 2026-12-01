---
assunto: design-de-codigo
topico: 08-paradigma-funcional-e-imutabilidade/06-funcional-e-oo-adocao-e-armadilhas
resumo: Comparação entre estilo funcional e orientado a objetos (problema da expressão, dados × comportamento), estilo híbrido recomendado, trilha de adoção em equipe e armadilhas (abstração excessiva, desempenho, legibilidade, dogmatismo).
quando_ler: ao escolher entre soma com funções e hierarquia com métodos, ao decidir quanto do estilo funcional adotar em equipe e base orientadas a objetos, ou ao revisar código "funcional" que ficou difícil de ler ou lento
relacionados: [design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/08-paradigma-funcional-e-imutabilidade/04-tipos-algebricos-ausencia-de-valor-e-encadeamento, design-de-codigo/26-calibragem-do-design-ao-contexto, sociotecnico, escalabilidade-e-performance]
---
# Funcional × orientado a objetos, adoção e armadilhas

## Conceitos

**Dois eixos de extensão.** Imagine uma tabela: linhas = *casos* (variantes de um tipo de dado), colunas = *operações* sobre o tipo.

- No estilo funcional, o tipo é declarado por seus casos (soma) e as operações são funções externas que casam sobre eles. Acrescentar **operação** é fácil (nova função, sem tocar nada); acrescentar **caso** é difícil (todas as funções existentes precisam ser revistas).
- No estilo orientado a objetos, o tipo é uma interface com operações e cada caso é uma classe que as implementa. Acrescentar **caso** é fácil (nova classe); acrescentar **operação** é difícil (toda classe existente precisa implementá-la).
Esse é o **problema da expressão**: acrescentar casos e operações sem alterar código existente, sem recompilar o que já existe e sem perder segurança de tipos. Nenhum dos dois estilos o resolve por padrão; há soluções (visitantes generalizados, tipos abertos, classes de tipos) com custo em complexidade.

**Dados × comportamento.** Orientação a objetos junta estado e operações em objetos e esconde a representação; o comportamento é polimorfismo. O estilo funcional separa dados (transparentes, imutáveis) de funções (que os transformam). Ocultação de informação e transparência de dados são escolhas opostas porque servem a tipos de variação diferentes: esconder a representação protege uma estrutura que deve evoluir por dentro; expor a representação protege a facilidade de acrescentar operações.

**Estilo híbrido (a prática dominante).** Orientação a objetos nas bordas e na composição de módulos; funcional no cálculo. Em concreto: valores imutáveis e funções puras no núcleo ([05](./05-nucleo-funcional-e-casca-imperativa.md)); objetos com identidade e ciclo de vida onde há estado a proteger (entidades, agregados em [13](../13-agregados.md)); objetos de valor imutáveis ([12](../12-entidades-e-objetos-de-valor.md)); transformações de coleção e composição para o fluxo de dados ([03](./03-funcoes-de-ordem-superior-composicao-e-colecoes.md)). As ideias funcionais não pertencem a linguagens específicas; aplicam-se em linguagens correntes.

**Dois critérios práticos de escolha.**

1. *O que cresce mais rápido neste ponto do sistema: variantes ou operações?* Variantes → polimorfismo por método (estratégia, comando). Operações → soma e funções (compiladores, regras fiscais, relatórios, validações).
2. *Há estado com ciclo de vida e invariantes a proteger?* Sim → objeto encapsulado. Não, é transformação de dados → funções puras.

**Benefícios que sustentam a adoção.**

- *Teste*: núcleo puro testado com valores ([05](./05-nucleo-funcional-e-casca-imperativa.md)).
- *Raciocínio*: assinatura revela entradas e saídas; imutabilidade garante que o valor é o que foi recebido ([01](./01-funcoes-puras-e-efeitos.md), [02](./02-imutabilidade-e-estruturas-persistentes.md)).
- *Concorrência*: dados imutáveis e funções puras eliminam corridas de dados na origem; sincronização para o que sobra está em [concorrência e estado](../../concorrencia-e-estado/).
- *Modularidade*: funções de ordem superior e composição como cola ([03](./03-funcoes-de-ordem-superior-composicao-e-colecoes.md)).

**Armadilhas conhecidas.**

- *Abstração excessiva*: contêineres gerais, transformadores empilhados, combinadores e estilo sem pontos para o que um laço de três linhas resolveria. O custo de aprendizado recai sobre toda a equipe.
- *Desempenho*: custo constante de estruturas persistentes, alocação de muitos objetos pequenos, cadeias que percorrem a coleção várias vezes, recursão profunda sem otimização, dobras que copiam o acumulador. Medir antes de abandonar o estilo.
- *Legibilidade para a equipe*: cadeias longas sem nomes, lambdas anônimas grandes, composição densa. A medida é o novo contribuidor entender sem ajuda.
- *Pureza de fachada*: função "pura" que muda argumento, lê estado global ou registra log.
- *Dogmatismo*: purificar o que é efeito por natureza; recusar mutação local legítima; reescrever código estável só para mudar de estilo.
- *Mistura inconsistente*: metade do módulo imutável, metade mutável, sem fronteira clara; vale pior que qualquer um dos dois.

## Regras

1. **DEVE** decidir por ponto do sistema, não por projeto: funcional no cálculo, orientado a objetos onde há estado com invariantes e ciclo de vida. Porque: cada paradigma resolve melhor um tipo de problema; uniformidade custa onde o outro serve melhor.
2. **DEVE** escolher soma + funções quando as operações sobre o tipo crescem e os casos são estáveis, e polimorfismo por método quando os casos crescem e as operações são estáveis. Porque: é o eixo que mantém a extensão barata.
3. **DEVE** deixar a fronteira entre o imutável e o mutável explícita (por módulo ou por camada). Porque: mistura sem fronteira é o pior dos dois mundos.
4. **DEVE** introduzir o estilo funcional pelo que tem melhor retorno e menor custo de ensino: funções puras no cálculo, valores imutáveis nas fronteiras, tipo opcional, mapear/filtrar/dobrar. Porque: é o núcleo que quase toda equipe absorve e dá a maior parte do ganho.
5. **DEVE** medir antes de acusar o estilo de lentidão e antes de otimizar abandonando-o; ao otimizar, encapsular a mutação atrás de interface estreita. Porque: o custo costuma estar em I/O, consulta ou serialização; mutação vazada reabre corridas.
6. **DEVERIA** adotar em trilha: (1) funções puras para regras novas; (2) valores imutáveis em mensagens e objetos de valor; (3) núcleo/casca em casos de uso novos; (4) transformações de coleção no lugar de laços repetidos; (5) tipos soma e opcional; (6) só então abstrações gerais, se houver necessidade comprovada. Porque: cada degrau entrega valor sozinho e é reversível.
7. **DEVERIA** deixar convenções de equipe escritas: tamanho máximo de cadeia, quando nomear função, política de mutação local, quais abstrações são permitidas. Porque: estilo sem convenção vira dialeto individual.
8. **DEVERIA** fazer revisão de código com o critério "um novo membro entende sem pedir ajuda?". Porque: legibilidade para a equipe é o limite real da abstração.
9. **DEVERIA** preferir objetos de valor imutáveis a tipos primitivos e a objetos mutáveis em qualquer base orientada a objetos, mesmo sem outra adoção. Porque: é o maior ganho por menor mudança de cultura.
10. **EVITAR** introduzir abstração geral (contêineres, transformadores, efeitos tipados) sem caso concreto, responsável que ensine e plano de revisão. Porque: retorno decrescente e custo cultural.
11. **EVITAR** reescrever código estável e correto para "ficar funcional". Porque: custo e risco sem retorno; aplique a técnica a código novo e a código que vai mudar.
12. **EVITAR** convencer a equipe pelo que o estilo *não tem* (sem atribuição, sem efeitos) em vez de pelo que dá (módulos menores, testes mais simples, raciocínio local). Porque: argumentos negativos não indicam o que perseguir e não convencem.
13. **EVITAR** tratar "funcional" como sinônimo de "sem estado": o estado existe e precisa de dono; a técnica é isolá-lo, não negá-lo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Operações novas surgem com frequência; casos estáveis (ex.: nós de uma árvore sintática, tipos de evento) | Soma + funções que casam | Polimorfismo se os casos é que crescem |
| Casos novos surgem com frequência; operações estáveis (ex.: formas de pagamento, estratégias) | Interface + uma classe por caso | Soma se a lista de casos for fechada por regra de negócio |
| Ambos crescem | Considerar visitante generalizado, tipos abertos ou separar por contexto | Escolher o eixo dominante e aceitar o custo no outro |
| Objeto tem identidade, ciclo de vida e invariantes | Entidade encapsulada, com valores imutáveis na entrada e na saída | Funções puras |
| Transformação de dados em pipeline | Funções puras e composição | Laço local se mais legível |
| Equipe sem experiência | Trilha curta (pureza, imutabilidade nas fronteiras, opcional, mapear/filtrar) | Não avançar sem necessidade |
| Desempenho medido ruim no núcleo | Perfil; trocar estrutura ou algoritmo; mutação encapsulada em ponto quente | Manter o estilo |
| Código legado estável | Deixar como está; aplicar ao que muda ([24](../24-codigo-legado-e-costuras.md)) | — |
| Linguagem sem suporte nativo (soma, imutabilidade) | Adotar a disciplina por convenção, revisão e análise estática; evitar bibliotecas pesadas | Linguagem com suporte nativo para novos módulos, se justificável |

> Nota (posição minoritária): parte dos defensores do paradigma funcional sustenta que a orientação a objetos como estilo deveria ser substituída e não combinada, e parte dos defensores da orientação a objetos que o estilo funcional não oferece, por si só, a modelagem de entidades com ciclo de vida. A posição dominante em engenharia de sistemas corporativos é híbrida, pelos critérios acima.

> Nota (posição minoritária): a recomendação de "imutável por padrão" tem restrição em domínios de alto desempenho com estruturas numéricas grandes, nos quais mutação com disciplina de posse é considerada mais adequada.

## Checklist

**Ao planejar**

- [ ] Identifiquei por módulo o que cresce: variantes ou operações.
- [ ] Separei entidades com ciclo de vida (mutáveis encapsuladas) de valores e cálculos (imutáveis e puros).
- [ ] Defini o degrau de adoção e as abstrações permitidas.
- [ ] Previ medição de desempenho antes de qualquer otimização.

**Ao revisar**

- [ ] A fronteira entre mutável e imutável é visível no módulo.
- [ ] Nenhuma abstração geral entrou sem caso concreto.
- [ ] Cadeias e lambdas respeitam o limite de legibilidade combinado.
- [ ] Funções "puras" realmente não alteram argumentos nem leem estado externo.
- [ ] Otimizações por mutação trazem medição e estão encapsuladas.
- [ ] Código estável não foi reescrito só por estilo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Hierarquia de classes com visitante em que só se acrescentam operações | Soma e funções |
| Soma com função de casamento replicada em 40 lugares, e casos novos a cada mês | Polimorfismo por método |
| Módulo meio imutável, meio mutável | Escolher o regime e traçar a fronteira |
| Cadeia de quinze estágios, lambdas de vinte linhas | Nomear etapas; laço onde for mais legível |
| Pilha de transformadores de contêiner e estilo sem pontos | Funções simples, parâmetros nomeados |
| Reescrita de código estável "para ficar funcional" | Interromper; aplicar só a código novo |
| Otimização por mutação sem medição | Medir; reverter se não houver ganho |
| Recursão profunda sem eliminação de chamada de cauda em laço enorme | Laço local ou dobra preguiçosa |
| Equipe discute categorias matemáticas em revisão de código simples | Voltar ao critério: um novato entende? |
| "Somos funcionais" mas funções leem relógio e gravam log | Auditar pureza e mover efeitos à casca |

## Exemplo agnóstico

```
// Eixo 1: operações crescem, casos estáveis -> soma + funções
tipo Expressão = Número(n) | Soma(a, b) | Produto(a, b)
função avaliar(e)  = casar e com Número(n) -> n | Soma(a,b) -> avaliar(a)+avaliar(b) | Produto(a,b) -> ...
função mostrar(e)  = ...            // nova operação: nova função, nada existente muda
função simplificar(e) = ...         // idem
// custo: acrescentar Potência(a,b) obriga a revisar avaliar, mostrar, simplificar

// Eixo 2: casos crescem, operações estáveis -> interface + classes
interface FormaDePagamento { autorizar(valor) -> Resultado ; estornar(id) -> Resultado }
classe PagamentoCartão implementa FormaDePagamento
classe PagamentoCarteiraDigital implementa FormaDePagamento     // caso novo: classe nova
// custo: acrescentar "conciliar(extrato)" obriga a alterar todas as classes

// Híbrido: entidade com estado e invariantes + núcleo funcional
classe Conta:                                       // identidade, ciclo de vida, invariantes
    saldo: Dinheiro (imutável)                      // valor imutável dentro
    aplicar(movimento: Movimento):                  // única porta de mutação
        novo = calcularSaldo(saldo, movimento)      // função pura, testada com valores
        se novo < limiteMínimo: falha(...)
        saldo = novo

// Trilha de adoção (cada degrau entrega valor sozinho)
1. função pura para regra nova      2. valores imutáveis em mensagens
3. núcleo + casca no caso de uso    4. mapear/filtrar no lugar de laços repetidos
5. soma + opcional                  6. abstração geral só com necessidade comprovada
```

## Referências

**Livros**

- Eric Normand, *Grokking Simplicity* (página oficial da editora) — https://www.manning.com/books/grokking-simplicity — embasa: ideias funcionais aplicáveis a linguagens correntes; distinguir ação de cálculo como habilidade central; manter a complexidade perto do mínimo inerente.
- Chris Okasaki, *Purely Functional Data Structures* — tese que originou o livro — https://www.cs.cmu.edu/~rwh/students/okasaki.pdf — embasa: custo e viabilidade de estruturas funcionais; lacuna de estruturas eficientes como obstáculo à adoção; limites inferiores teóricos em alguns problemas. Leitura por extração local de texto do PDF.

**Artigos/papers**

- Philip Wadler, *The Expression Problem* — https://homepages.inf.ed.ac.uk/wadler/papers/expression/expression.txt — embasa: tabela casos × operações; fácil acrescentar operação no estilo funcional e caso no orientado a objetos; requisitos de uma solução (extensão sem alterar código, sem recompilar, sem perder segurança de tipos).
- John Hughes, *Why Functional Programming Matters* — https://www.cs.kent.ac.uk/people/staff/dat/miranda/whyfp90.pdf — embasa: a vantagem real do estilo é modularidade, não a "falta" de recursos; argumento por benefícios positivos. Leitura por extração local de texto do PDF.
- Ben Moseley, Peter Marks, *Out of the Tar Pit* — https://curtclifton.net/papers/MoseleyMarks06a.pdf — embasa: estado e controle como fontes de complexidade; limites do teste; simplicidade como investimento. Leitura por extração local de texto do PDF.

**Blogs**

- Gary Bernhardt, *Boundaries* (legendas oficiais) — https://www.destroyallsoftware.com/captions/talks/boundaries.vtt — embasa: estilo híbrido: núcleo funcional, casca com estado e dependências.

**Sites/guias de referência**

- *Mostly Adequate Guide to Functional Programming*, cap. 5 — https://mostly-adequate.gitbook.io/mostly-adequate-guide/ch05 — embasa: estilo sem pontos como faca de dois gumes; subordinar o estilo à legibilidade.
- Scott Wlaschin, *Is your programming language unreasonable?* — https://fsharpforfunandprofit.com/posts/is-your-language-unreasonable/ — embasa: "raciocinável" como critério; imutabilidade por padrão; ressalva do autor de que o artigo não trata de custo de desempenho e de que o paradigma não é melhor em tudo.
