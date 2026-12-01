---
assunto: design-de-codigo
topico: 08-paradigma-funcional-e-imutabilidade/03-funcoes-de-ordem-superior-composicao-e-colecoes
resumo: Funções como valores, funções de ordem superior, composição, aplicação parcial e transformações declarativas de coleções (mapear, filtrar, dobrar), com critérios de quando valem e quando prejudicam a leitura.
quando_ler: ao substituir laços com acumuladores por transformações, ao parametrizar comportamento por função em vez de por herança, ao compor etapas de um fluxo de dados, ou ao julgar se um estilo "point-free" ou uma cadeia longa ficou ilegível
relacionados: [design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/08-paradigma-funcional-e-imutabilidade/01-funcoes-puras-e-efeitos, design-de-codigo/08-paradigma-funcional-e-imutabilidade/04-tipos-algebricos-ausencia-de-valor-e-encadeamento, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/10-padroes-de-projeto-gof, engenharia-de-dados-e-analitica]
---
# Funções de ordem superior, composição e transformações de coleções

Processamento contínuo de fluxos de dados (streams em escala) é tema de [engenharia de dados e analítica](../../engenharia-de-dados-e-analitica/). Aqui entram só as transformações de coleções em memória e o vocabulário funcional.

## Conceitos

**Função como valor.** A função pode ser passada como argumento, devolvida e guardada em estrutura de dados. Isso permite parametrizar *comportamento* sem criar uma classe só para isso.

**Função de ordem superior.** Função que recebe ou devolve função. Padrão de construção: pegue uma função concreta, identifique a parte que varia e promova-a a parâmetro. O que sobra é um padrão geral de recursão ou de iteração, reutilizável. A dobra é o exemplo central: ela substitui cada construtor de lista por uma função e o fim da lista por um valor; somar, multiplicar, contar, concatenar, quantificar e até copiar listas são instâncias dela.

**Transformações declarativas de coleções.** Em vez de laço com índice e acumulador mutável, declara-se *o quê*:

- *mapear*: aplica uma função a cada elemento (1 entrada → 1 saída, mesmo tamanho);
- *filtrar*: mantém os elementos que satisfazem um predicado;
- *dobrar (reduzir)*: combina os elementos em um único valor, com valor inicial e função de combinação;
- *achatar e mapear* (mapear seguido de concatenação): cada elemento gera zero, um ou vários;
- *agrupar, ordenar, particionar, achatar, zip, tomar/descartar enquanto*: variantes comuns.
Cada operação nomeia a intenção; o laço manual obriga o leitor a decifrá-la.

**Composição.** Ligar funções de modo que a saída de uma é a entrada da próxima, gerando uma função nova do mesmo tipo de peça. Composição é associativa (o agrupamento não altera o resultado) e tem elemento neutro (função identidade), o que permite extrair qualquer trecho contíguo de uma cadeia como função nomeada. Um programa inteiro é uma função da entrada para a saída; compor programas é compor funções. Com avaliação preguiçosa, os estágios intermediários não precisam existir por completo na memória.

**Aplicação parcial e currying.** Aplicação parcial fixa os primeiros parâmetros de uma função e devolve outra, que espera os restantes. *Currying* transforma função de vários parâmetros em cadeia de funções de um parâmetro, o que torna a aplicação parcial automática. Uso de projeto: a ordem dos parâmetros decide a utilidade. Diretriz: parâmetros que tendem a ficar fixos vêm primeiro (configuração, dependência, critério), o dado que flui vem por último, para que a função parcialmente aplicada seja um estágio de pipeline. Aplicação parcial também é um modo funcional de injetar dependência: fixa-se a dependência e entrega-se ao chamador uma função mais simples.

**Pipeline.** Fluxo de dados escrito como sequência de estágios, cada um uma função pequena e pura; o dado entra à esquerda e sai à direita. Facilita testar cada estágio sozinho e inserir observação (diagnóstico) entre estágios.

**Estilo sem pontos (point-free).** Definir funções sem nomear o dado de entrada, só pela composição das partes. Funciona como teste de pureza e de tamanho (laço não se compõe), mas é uma faca de dois gumes: pode esconder a intenção.

**Por que existe.** O ganho central é modularidade: as formas de dividir um problema dependem das formas de colar as soluções. Funções de ordem superior e composição são "cola" nova que permite dividir o que antes era indivisível: o padrão de iteração de um lado, a regra específica de outro. Cada parte fica menor, mais geral e testável isoladamente.

## Regras

1. **DEVE** expressar transformações de coleção com operações nomeadas (mapear, filtrar, dobrar, agrupar) quando elas descrevem exatamente a intenção. Porque: o nome da operação já diz o que o laço faria; o leitor não precisa inferir.
2. **DEVE** manter cada função passada como argumento pura e sem dependência do índice ou da ordem de execução. Porque: pureza é o que torna a operação reordenável, paralelizável e testável.
3. **DEVE** dar nome a funções intermediárias que carregam regra de negócio, em vez de lambdas anônimas longas dentro da cadeia. Porque: o nome é a documentação e o ponto de teste.
4. **DEVE** escolher a ordem dos parâmetros pensando em aplicação parcial e composição: o que varia menos primeiro, o dado por último. Porque: parâmetros bem ordenados produzem estágios de pipeline sem adaptadores.
5. **DEVE** preferir a operação mais específica que cobre o caso (filtrar, mapear, existe-algum) à dobra genérica. Porque: a dobra serve a tudo e por isso comunica pouco.
6. **DEVERIA** extrair a função de ordem superior quando a mesma estrutura de iteração aparece três vezes com uma parte variável. Porque: é a regra da duplicação real; ver [04](../04-abstracao-duplicacao-e-simplicidade.md).
7. **DEVERIA** preferir passar uma função (ou um conjunto pequeno de funções) a criar interface de um método e classes que a implementam, quando o comportamento é uma única operação sem estado. Porque: é a mesma flexibilidade com menos cerimônia; ver os padrões de comportamento em [10](../10-padroes-de-projeto-gof/INDICE.md).
8. **DEVERIA** limitar cadeias a poucos estágios por expressão e quebrar em variáveis nomeadas quando o resultado intermediário tem significado. Porque: cadeia longa sem nomes intermediários vira enigma e dificulta o diagnóstico.
9. **DEVERIA** usar construção local com mutação (laço) quando a versão declarativa exige estruturas intermediárias maiores ou fica menos legível, desde que a mutação não vaze ([02](./02-imutabilidade-e-estruturas-persistentes.md)). Porque: legibilidade e desempenho decidem, não pureza ideológica.
10. **EVITAR** efeito colateral dentro de mapear, filtrar ou dobrar (gravar, registrar, alterar variável externa). Porque: a ordem e a quantidade de chamadas deixam de ser garantidas, sobretudo com avaliação preguiçosa ou paralela; use uma operação "para cada" explícita, na casca.
11. **EVITAR** estilo sem pontos quando a intenção deixa de ser evidente, e composições com funções de mais de um parâmetro sem aplicação parcial explícita. Porque: erro típico é compor função que espera dois argumentos como se esperasse um.
12. **EVITAR** abstrair antes da segunda ou terceira ocorrência real. Porque: função de ordem superior com muitos parâmetros-função ("função que recebe cinco funções") é indireção sem ganho.
13. **EVITAR** dobra com acumulador que é coleção copiada a cada passo em coleção grande. Porque: O(n²); use construtor local ou estrutura persistente.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Laço só transforma cada elemento | Mapear | Laço, se há muitos efeitos |
| Laço só seleciona elementos | Filtrar | — |
| Laço reduz a um valor | Operação específica (soma, máximo, existe-algum, todos) ou dobra | Laço com variável local se a lógica de combinação é complexa |
| Estágios em sequência com dado fluindo | Pipeline de funções puras | Variáveis intermediárias nomeadas |
| Comportamento variável de uma única operação sem estado | Parâmetro função | Interface e classes se há vários métodos coesos ou estado |
| Dependência ou configuração fixa em muitos pontos de chamada | Aplicação parcial para produzir função específica | Parâmetro explícito |
| Cadeia ultrapassa 4 estágios ou mistura níveis de abstração | Extrair estágios nomeados | Manter |
| Equipe pouco familiarizada com o estilo | Operações básicas (mapear, filtrar, dobrar) e nomes claros | Evitar composição sem pontos e combinadores exóticos |
| Resultado intermediário é enorme | Avaliação preguiçosa, ou laço único que faz o que a cadeia faria em várias passagens | Cadeia estrita |

> Nota (posição minoritária): parte dos praticantes considera o estilo sem pontos e a composição densa a forma "correta" de programar funcionalmente; a posição dominante em equipes comuns é tratá-los como ferramenta ocasional, subordinada à legibilidade.

## Checklist

**Ao planejar**

- [ ] Identifiquei os padrões de iteração repetidos e a parte que varia em cada um.
- [ ] Defini a ordem dos parâmetros pensando em aplicação parcial.
- [ ] Decidi o limite de tamanho de cadeia aceito pela equipe.

**Ao revisar**

- [ ] Funções passadas a mapear, filtrar e dobrar são puras.
- [ ] Nenhuma operação de transformação grava, registra ou altera estado externo.
- [ ] Lambdas longas viraram funções nomeadas.
- [ ] A cadeia mostra a intenção; passagens redundantes sobre grandes coleções foram avaliadas.
- [ ] Nenhuma abstração com parâmetros-função tem um único uso.
- [ ] Composição só liga funções de um argumento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mapear usado só pelo efeito (gravar em cada elemento) | Operação "para cada" explícita, na casca |
| Dobra de uma linha com função de combinação de 15 linhas | Nomear a função e testá-la; ou usar laço |
| Cadeia de dez estágios sem nomes intermediários | Quebrar em etapas nomeadas |
| Composição sem pontos que ninguém na equipe consegue ler | Reescrever com parâmetro nomeado |
| Função de ordem superior genérica com um único chamador | Inlinar |
| Lambda anônima duplicada em vários lugares | Extrair função nomeada |
| Dobra que copia a coleção acumuladora a cada passo | Construtor local ou estrutura persistente |
| Função passada que lê estado externo mutável | Passar o valor como argumento |
| Interface de um método e uma classe por regra, só para variar uma operação | Parâmetro função |

## Exemplo agnóstico

```
// laço imperativo: o leitor decifra a intenção
total = 0
para cada p em pedidos:
    se p.status == PAGO e p.país == "BR":
        total = total + p.valor

// declarativo: cada estágio nomeia a intenção
éBrasileiroPago = p -> p.status == PAGO e p.país == "BR"
total = pedidos
          .filtrar(éBrasileiroPago)
          .mapear(p -> p.valor)
          .dobrar(0, soma)

// aplicação parcial: parâmetros que variam menos vêm primeiro
função comDesconto(percentual, preço) -> preço * (1 - percentual)
comDezPorCento = comDesconto(0.10)           // função de um argumento
preçosFinais   = preços.mapear(comDezPorCento)

// composição: os estágios são funções puras de um argumento
normalizar = compor(aparar, minúsculas, colapsarEspaços)
nomes.mapear(normalizar)

// comportamento como parâmetro em vez de classe por variação
função ordenar(itens, critério)               // critério é uma função de comparação
ordenar(clientes, (a, b) -> comparar(a.nome, b.nome))
```

## Referências

**Livros**

- Eric Normand, *Grokking Simplicity* (página oficial da editora) — https://www.manning.com/books/grokking-simplicity — embasa: funções de ordem superior para código reutilizável e componível; aplicabilidade a linguagens correntes.
- Paul Chiusano, Rúnar Bjarnason, *Functional Programming in Scala* (página oficial da editora) — https://www.manning.com/books/functional-programming-in-scala — embasa: estilo cujas funções não dependem do estado do programa, com ganhos de teste, reuso e paralelização (a página oficial não detalha capítulos).

**Artigos/papers**

- John Hughes, *Why Functional Programming Matters* — https://www.cs.kent.ac.uk/people/staff/dat/miranda/whyfp90.pdf — embasa: funções de ordem superior como cola de modularização; derivação da dobra a partir da soma; mapear, composição e dobra sobre árvores; colar programas inteiros por composição. Leitura por extração local de texto do PDF.

**Blogs**

- Mark Seemann, *Impureim sandwich* — https://blog.ploeh.dk/2020/03/02/impureim-sandwich/ — embasa: a composição pura fica no meio; efeitos nas bordas.

**Sites/guias de referência**

- *Mostly Adequate Guide to Functional Programming*, cap. 5 (composição) — https://mostly-adequate.gitbook.io/mostly-adequate-guide/ch05 — embasa: associatividade da composição, identidade, estilo sem pontos como faca de dois gumes, necessidade de aplicação parcial ao compor funções de mais de um argumento, observação intermediária impura apenas para diagnóstico.
- Scott Wlaschin, *Partial application* — https://fsharpforfunandprofit.com/posts/partial-application/ — embasa: ordem dos parâmetros (o que varia menos primeiro, o dado por último) e aplicação parcial como forma de fixar dependência.
- Scott Wlaschin, série *Thinking functionally* — https://fsharpforfunandprofit.com/series/thinking-functionally/ — embasa: currying, composição, combinadores; assinaturas de tipo como comunicação de intenção.
