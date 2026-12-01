---
assunto: design-de-codigo
topico: 08-paradigma-funcional-e-imutabilidade/04-tipos-algebricos-ausencia-de-valor-e-encadeamento
resumo: Tipos soma e produto, casamento de padrões e verificação de exaustividade, tipo opcional como abstração da ausência de valor, e encadeamento de computações que podem falhar ou ter contexto (mapear, encadear), com o limite do que vale ensinar a uma equipe comum.
quando_ler: ao representar dados que são "uma entre várias formas", ao substituir null e cadeias de verificação por um tipo opcional, ao encadear passos que podem não devolver valor, ou ao decidir se abstrações como functor e monad valem para a equipe
relacionados: [design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/08-paradigma-funcional-e-imutabilidade/03-funcoes-de-ordem-superior-composicao-e-colecoes, design-de-codigo/08-paradigma-funcional-e-imutabilidade/06-funcional-e-oo-adocao-e-armadilhas, design-de-codigo/10-padroes-de-projeto-gof, erros-e-validacao]
---
# Tipos algébricos, ausência de valor e encadeamento

Modelar o domínio de modo que estados inválidos não possam ser construídos é tema de [07](../07-contratos-invariantes-e-modelagem-com-tipos.md). A estratégia de erros (exceção × tipo resultado) é tema de [erros e validação](../../erros-e-validacao/). Aqui entram os mecanismos funcionais que esses temas usam.

## Conceitos

**Tipos algébricos.** Tipos compostos por duas operações:

- *Produto* (registro, tupla): um valor contém **todos** os campos juntos. Número de valores possíveis = produto dos de cada campo.
- *Soma* (união discriminada, variante): um valor é **exatamente um** dos casos nomeados, cada um com sua carga de dados própria. Número de valores = soma dos casos.
Combinando os dois descrevem-se dados com precisão: um pagamento é *cartão (número, validade)* ou *transferência (conta)* ou *boleto (código)*.

**Casamento de padrões.** Estrutura que desmonta um valor pelo seu caso e liga os campos do caso a nomes. O casamento é uma expressão: tem que produzir valor em todos os casos. Em linguagens com verificação, o compilador avisa quando falta caso (**exaustividade**) e quando um padrão nunca é alcançado (ordem). Curinga ("qualquer outro") garante que sempre casa, mas desliga a verificação: quando se acrescenta um caso à soma, o curinga o engole em silêncio.

**Soma × hierarquia de classes.** Os dois representam "um entre vários". Com soma, as *operações* são funções externas que casam sobre os casos; com hierarquia, as operações são métodos dentro de cada caso. Cada um torna fácil um eixo de extensão e difícil o outro (problema da expressão, em [06](./06-funcional-e-oo-adocao-e-armadilhas.md)).

**Ausência de valor.** Valor "nulo" que pode estar em qualquer referência desrespeita a assinatura: o tipo promete um valor e entrega nada, e o erro aparece longe da causa. A alternativa funcional é um tipo opcional, uma soma de dois casos: *presente(valor)* ou *ausente*. A ausência passa a constar do tipo; o chamador é obrigado a tratá-la (via casamento, valor padrão ou encadeamento). A mesma ideia com carga no caso negativo (*sucesso(valor)* ou *falha(motivo)*) é o tipo resultado; sua adoção como política de erros é decisão de [erros e validação](../../erros-e-validacao/).

**Functor (mapeável).** Contêiner que sabe aplicar uma função ao valor de dentro e devolver o resultado no mesmo tipo de contêiner. Mapear sobre opcional ausente não executa a função e continua ausente. Permite usar função comum, sem consciência do contêiner, sobre valor possivelmente ausente.

**Encadeamento (bind, "então").** Operação que recebe uma função que **ela mesma** devolve contêiner (pode falhar) e achata o resultado, executando o passo seguinte só se o anterior teve valor. Com ela, uma sequência de passos que podem falhar vira linha reta de leitura, sem verificação repetida em cada passo; o primeiro "ausente" ou "falha" interrompe o resto e o motivo é preservado.

**Monad (o padrão, sem a teoria).** Contêiner com duas operações — colocar um valor dentro e encadear — que obedecem leis de associatividade e identidade. Importa como padrão de projeto: *a mesma estrutura de encadeamento* serve a ausência, falha com motivo, estado, saída acumulada (log), não determinismo e entrada/saída. Trocar o contêiner troca o efeito, sem reescrever o fluxo. Em linguagens puras o fluxo de dados é totalmente explícito, o que é o máximo de modularidade e, ao mesmo tempo, o máximo de verbosidade ao passar contexto; o encadeamento tira o peso de repassar esse contexto à mão.

**Efeito como valor.** Uma computação com efeito pode ser representada como valor que *descreve* o efeito e só é executado na borda. É a base para manter lógica pura e adiar a execução ([05](./05-nucleo-funcional-e-casca-imperativa.md)).

**Quando vale o custo de aprender.** O núcleo que quase toda equipe absorve: soma + casamento exaustivo, tipo opcional, mapear/encadear sobre opcional e coleção. Abstrações mais gerais (functor aplicativo, transformadores de contêiner, classes de tipos, efeito livre) têm retorno decrescente em equipes comuns e entram só com ganho claro e responsável que as ensine.

## Regras

1. **DEVE** representar "um entre vários" com tipo soma (união discriminada, ou hierarquia fechada equivalente) em vez de campo-etiqueta mais campos opcionais. Porque: campo-etiqueta permite combinações impossíveis e esquece de tratar casos.
2. **DEVE** casar todos os casos explicitamente, sem curinga, quando o tipo soma é seu e pode crescer. Porque: assim, acrescentar um caso gera erro de compilação em cada ponto a revisar, em vez de cair no curinga.
3. **DEVE**, quando houver curinga, documentar o que ele cobre e fazer o caso inesperado falhar de forma ruidosa. Porque: falha silenciosa esconde caso novo.
4. **DEVE** representar ausência esperada no tipo (opcional) e tratar nas bordas de entrada a conversão de referências nulas de bibliotecas externas. Porque: o nulo implícito reintroduz a falha longe da causa.
5. **DEVE** fazer funções totais devolverem opcional ou resultado quando "não há resposta" é caso normal (busca sem resultado, divisão por zero, primeiro de lista vazia). Porque: a assinatura comunica a possibilidade.
6. **DEVERIA** encadear passos dependentes que podem não devolver valor com mapear e encadear, em vez de ifs aninhados de verificação. Porque: uma linha por passo, e o curto-circuito é garantido.
7. **DEVERIA** sair do contêiner uma só vez, na borda, com valor padrão ou tratamento explícito dos dois casos. Porque: espalhar "desembrulhar à força" por todo o código reintroduz o nulo.
8. **DEVERIA** usar mapear quando a função é comum (`A → B`) e encadear quando a função já devolve contêiner (`A → Contêiner<B>`). Porque: usar mapear no segundo caso produz contêiner dentro de contêiner.
9. **DEVERIA** nomear o caso por significado de negócio (em vez de "esquerda/direita" ou "primeiro/segundo"). Porque: o nome é a documentação do ramo.
10. **EVITAR** opcional para representar erro com motivo relevante. Porque: ausência não diz por que faltou; use tipo com carga no caso negativo.
11. **EVITAR** opcional aninhado (opcional de opcional) e coleção de opcionais quando um achatamento resolve. Porque: dobra a análise de casos sem informação nova.
12. **EVITAR** ensinar e exigir abstrações gerais (monad, transformadores, efeito livre) como pré-requisito de contribuição. Porque: o custo de aprendizado recai sobre toda a equipe; retorno só em casos específicos.
13. **EVITAR** reimplementar numa linguagem sem tipos soma nativos uma biblioteca inteira de contêineres, quando o idioma da linguagem (valor padrão, retorno antecipado) é mais legível. Porque: o custo cultural supera o ganho.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O dado é um entre vários formatos | Tipo soma | Registro simples se é uma forma só |
| Operações crescem mais rápido que os casos | Soma + funções que casam | Hierarquia com métodos se os casos crescem mais ([06](./06-funcional-e-oo-adocao-e-armadilhas.md)) |
| O valor pode legitimamente não existir | Opcional | Padrão de objeto nulo se há comportamento neutro natural |
| Motivo da falha importa | Tipo resultado com carga | Opcional se só importa saber que faltou |
| Passos dependentes que podem faltar | Encadear | Casamento explícito se são só dois passos |
| Passos independentes que podem faltar (combinar vários) | Combinar contêineres (aplicativo) ou casar em tupla | Encadear sequencialmente se um depende do outro |
| A linguagem não tem soma nem verificação de exaustividade | Hierarquia fechada + visitante, ou testes que enumeram casos | Soma por convenção, com cobertura de teste |
| Equipe iniciante em estilo funcional | Apenas soma, opcional, mapear e encadear | Evitar classes de tipos, transformadores, efeito livre |
| Função de pipeline precisa de contexto que cada passo repassa (log, configuração) | Contêiner de contexto (acumulador/leitor), se o ganho é claro | Parâmetro explícito |

> Nota (posição minoritária): defensores de programação funcional avançada sustentam que o ganho dos contêineres gerais (aplicativos, transformadores, efeitos tipados) compensa o aprendizado mesmo em equipes comuns. Esta base adota o núcleo menor acima e deixa o resto para necessidade comprovada.

## Checklist

**Ao planejar**

- [ ] Os formatos alternativos do dado são uma soma, com um nome por caso.
- [ ] Defini onde a ausência é normal e onde é erro, e qual tipo carrega cada uma.
- [ ] Decidi o nível de abstração funcional aceitável para a equipe.

**Ao revisar**

- [ ] Casamento sem curinga em soma aberta a crescimento.
- [ ] Nenhuma função devolve nulo para "não achei".
- [ ] O contêiner é "aberto" uma vez, na borda.
- [ ] Mapear e encadear usados conforme o tipo da função.
- [ ] Opcional não está substituindo erro com motivo.
- [ ] Nenhuma abstração geral entrou sem uso concreto.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Registro com campo "tipo" e vários campos anuláveis | Soma com um caso por tipo |
| Casamento com curinga em soma interna | Listar todos os casos |
| Função que devolve nulo em "não encontrado" | Devolver opcional |
| Opcional desembrulhado à força em vários pontos | Casar ou usar padrão na borda |
| Ifs aninhados de verificação de nulo | Encadear |
| Opcional aninhado | Achatar com encadear |
| Opcional usado quando o chamador precisa saber o motivo | Tipo resultado |
| Pilha de transformadores de contêiner que ninguém entende | Simplificar para tipo resultado e funções comuns |
| Biblioteca de funcional avançado reimplementada sem uso concreto | Remover |

## Exemplo agnóstico

```
// soma: um entre vários, com carga própria
tipo Pagamento =
    | Cartão(número, validade)
    | Transferência(conta)
    | Boleto(código)

função descrever(p: Pagamento) -> texto:
    casar p com
        | Cartão(n, v)       -> "cartão final " + últimos4(n)
        | Transferência(c)   -> "transferência " + c
        | Boleto(cod)        -> "boleto " + cod
    // sem curinga: acrescentar carteira digital à soma faz esta função deixar de compilar

// ausência no tipo
função buscarCliente(id) -> Opcional<Cliente>
função endereçoDe(c: Cliente) -> Opcional<Endereço>
função cep(e: Endereço) -> texto

// encadeamento sem verificações repetidas
cepDoCliente = buscarCliente(id)
                 .encadear(endereçoDe)       // função que devolve Opcional: encadear
                 .mapear(cep)                // função comum: mapear
                 .ouPadrão("sem cep")        // sai do contêiner uma única vez

// tipo resultado: o motivo é preservado e interrompe o resto
r = lerData(texto)
      .encadear(calcularIdade)
      .encadear(validarMaioridade)
casar r com
    | Sucesso(idade) -> ...
    | Falha(motivo)  -> ...
```

## Referências

**Livros**

- Scott Wlaschin, *Domain Modeling Made Functional* (página oficial da editora) — https://pragprog.com/titles/swdddf/domain-modeling-made-functional/ — embasa: tipos modelam o domínio; fluxos como pipelines de funções com entradas e saídas tipadas; erros por tipo resultado; efeitos nas bordas.
- Paul Chiusano, Rúnar Bjarnason, *Functional Programming in Scala* (página oficial da editora) — https://www.manning.com/books/functional-programming-in-scala — embasa: livro-texto de introdução ao estilo funcional por tipos e funções (a página oficial não detalha capítulos).

**Artigos/papers**

- Philip Wadler, *Monads for Functional Programming* — https://homepages.inf.ed.ac.uk/wadler/papers/marktoberdorf/baastad.pdf — embasa: monad como estrutura para simular exceção, estado e saída num avaliador; fluxo de dados explícito como vantagem e fardo ao mesmo tempo; as leis; mesma estrutura serve vários efeitos. Leitura por extração local de texto do PDF.
- Philip Wadler, *The Expression Problem* — https://homepages.inf.ed.ac.uk/wadler/papers/expression/expression.txt — embasa: eixo casos × funções; em soma é fácil acrescentar funções e difícil acrescentar casos, e o inverso na hierarquia de classes.

**Blogs**

- Mark Seemann, *Dependency rejection* — https://blog.ploeh.dk/2017/02/02/dependency-rejection/ — embasa: decisão devolvida como valor opcional (ex.: reserva ou nada), em vez de efetuada dentro da função.

**Sites/guias de referência**

- Scott Wlaschin, *Discriminated unions* — https://fsharpforfunandprofit.com/posts/discriminated-unions/ — embasa: tipos soma com casos etiquetados, acesso à carga só pelo casamento, uniões de um caso para distinguir tipos idênticos.
- Scott Wlaschin, *Match expressions* — https://fsharpforfunandprofit.com/posts/match-expression/ — embasa: verificação de exaustividade, curinga que enfraquece a verificação, aviso de padrões inalcançáveis.
- *Mostly Adequate Guide to Functional Programming*, cap. 8 — https://mostly-adequate.gitbook.io/mostly-adequate-guide/ch08 — embasa: functor como contêiner que mapeia; opcional e tipo com dois casos como substituto de verificações de nulo e de lançamento; curto-circuito no primeiro caso negativo; aninhamento exige composição de contêineres.
