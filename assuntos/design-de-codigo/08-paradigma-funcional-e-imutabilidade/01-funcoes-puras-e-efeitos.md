---
assunto: design-de-codigo
topico: 08-paradigma-funcional-e-imutabilidade/01-funcoes-puras-e-efeitos
resumo: Função pura, transparência referencial, entradas e saídas implícitas, classificação de código em dado, cálculo e ação, e as garantias que a pureza dá a teste, raciocínio, cache e execução paralela.
quando_ler: ao decidir se uma função deve receber os dados em vez de buscá-los, ao revisar código que mistura decisão com leitura ou gravação, ao explicar por que um teste exige simulação de dependências, ou ao tornar uma rotina cacheável ou paralelizável
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/08-paradigma-funcional-e-imutabilidade/02-imutabilidade-e-estruturas-persistentes, design-de-codigo/08-paradigma-funcional-e-imutabilidade/05-nucleo-funcional-e-casca-imperativa, design-de-codigo/09-injecao-de-dependencia, testes-e-qualidade, concorrencia-e-estado, erros-e-validacao]
---
# Funções puras e efeitos

## Conceitos

**Função pura.** Função cujo resultado depende apenas dos argumentos e cuja chamada não produz nenhum efeito observável além de devolver esse resultado. Duas condições, ambas obrigatórias: (1) mesmo argumento, mesmo resultado, sempre; (2) nenhuma mudança fora do valor devolvido.

**Transparência referencial.** Uma expressão é referencialmente transparente quando pode ser trocada pelo valor que ela produz sem alterar o comportamento do programa. Toda chamada de função pura tem essa propriedade. É o que permite o raciocínio equacional: substituir iguais por iguais para simplificar, refatorar e provar.

**Efeito colateral.** Qualquer interação com o mundo ou mudança de estado durante um cálculo: gravar em disco ou banco, chamar a rede, registrar log, ler relógio ou gerador aleatório, ler configuração global, alterar argumento recebido, lançar exceção que cruza a fronteira da função. Efeito não é defeito; efeito **não controlado** e **escondido** é a fonte dos bugs.

**Entradas e saídas implícitas.** Entrada implícita é tudo que a função lê e que não aparece na lista de parâmetros (estado global, relógio, campo de objeto mutável, variável de ambiente). Saída implícita é tudo que ela produz fora do valor de retorno (gravação, mutação de argumento, exceção). Tornar entradas e saídas explícitas é o mecanismo de purificação: a entrada vira parâmetro e a saída vira valor devolvido.

**Dado, cálculo e ação.** Classificação operacional do código:

- *Dado*: informação registrada, inerte.
- *Cálculo*: transforma dados em dados; não depende de quando nem de quantas vezes roda. É puro.
- *Ação*: depende de quando ou de quantas vezes roda, ou muda o mundo. Contaminação: quem chama uma ação é uma ação; quem chama só cálculos continua cálculo. Por isso uma única leitura escondida de estado contamina toda a cadeia de chamadores.

**Por que existe.** Estado mutável compartilhado multiplica o número de situações a considerar (cada bit de estado dobra o espaço de estados possíveis) e torna a ordem de execução relevante. Teste cobre só as entradas exercitadas; com estado, cobre ainda menos, porque o mesmo teste depende do estado de partida. Funções puras eliminam o estado como variável do raciocínio: o comportamento se lê no próprio código, sem consultar o resto do sistema.

**Garantias que a pureza dá.**

- *Testável*: o teste fornece entradas e compara a saída; sem simulação (mock), sem preparar nem restaurar estado.
- *Compreensível*: a assinatura mostra tudo que a função usa e produz; dependências são explícitas.
- *Cacheável*: como o resultado depende só dos argumentos, pode ser memorizado por eles.
- *Reordenável e paralelizável*: sem dependência de ordem nem de estado compartilhado, as chamadas podem rodar em qualquer ordem ou em paralelo, sem corrida de dados. Primitivas de sincronização ficam em [concorrência e estado](../../concorrencia-e-estado/).
- *Portável*: roda em qualquer contexto que forneça os argumentos.

**Limite honesto.** Pureza é propriedade de fronteira, não do corpo: uma função pode usar mutação local internamente e ainda ser pura se nada disso escapa (ver [02](./02-imutabilidade-e-estruturas-persistentes.md)). E todo programa útil tem efeitos; a pergunta de projeto é **onde** eles ficam ([05](./05-nucleo-funcional-e-casca-imperativa.md)).

## Regras

1. **DEVE** declarar como parâmetro tudo que a lógica de decisão lê (dados, hora atual, valor aleatório, configuração) em vez de buscá-lo dentro dela. Porque: entrada implícita torna o resultado imprevisível e o teste dependente de preparação de ambiente.
2. **DEVE** devolver como valor o que a lógica decide (a mudança, a lista de comandos, o resultado) em vez de executá-lo dentro dela. Porque: a decisão devolvida pode ser inspecionada em teste e executada depois, por quem tem o direito de produzir efeito.
3. **DEVE** classificar cada função como cálculo ou ação e fazer o nome e o módulo refletirem isso. Porque: o leitor precisa saber, sem ler o corpo, se chamar duas vezes é seguro.
4. **DEVE** tratar relógio, aleatoriedade, identificadores gerados e leitura de configuração como entradas, não como chamadas internas. Porque: são as entradas implícitas mais comuns e as que mais tornam testes frágeis.
5. **DEVE** manter funções puras sem registrar log, sem medir tempo e sem consultar cache externo. Porque: um único efeito escondido contamina todos os chamadores e anula as garantias acima.
6. **DEVERIA** preferir funções que recebem e devolvem valores a métodos que mutam o próprio objeto quando a operação é uma transformação de dados. Porque: o valor devolvido torna a mudança visível no ponto de chamada.
7. **DEVERIA** deixar a função total: definida para todas as entradas do seu tipo, devolvendo um valor explícito (ausência, erro) para o caso inválido em vez de lançar. Porque: exceção é saída implícita; a escolha entre exceção e tipo resultado está em [erros e validação](../../erros-e-validacao/).
8. **DEVERIA** memorizar (cache por argumento) apenas funções puras e custosas, e só após medir. Porque: memorizar função impura devolve resultado velho; memorizar sem medir troca memória por nada.
9. **EVITAR** purificar o que é efeito por natureza (gravar, enviar, cobrar). Porque: o objetivo não é eliminar efeito, é isolá-lo; efeito mal embrulhado só esconde o problema.
10. **EVITAR** que função "pura" receba objeto mutável e o altere "só um pouco". Porque: mutação de argumento é saída implícita e cria aliasing entre chamadores.
11. **EVITAR** exigir pureza absoluta de código cujo único impuro é um detalhe não observável (cache interno idempotente que não altera nenhum resultado observável). Porque: o critério é observabilidade da fronteira; dogmatismo aumenta custo sem ganho.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A função lê estado global, relógio ou configuração para decidir | Promova a leitura a parâmetro e passe o valor de fora | Mantenha a leitura na casca que chama |
| A função grava, envia ou notifica depois de decidir | Divida: cálculo devolve a decisão; ação executa | Se só grava, deixe como ação e não finja pureza |
| O teste precisa simular dependências para exercitar uma regra | Extraia a regra para função pura e teste-a direto | Se a regra é a própria integração, use teste de integração |
| Cálculo caro é chamado várias vezes com mesmos argumentos | Memorize após medir | Não memorize; recalcule |
| Função precisa de dado externo que muda | Receba o dado como parâmetro (instantâneo do momento) | Aceite que é ação e isole-a |
| Mutação local simplifica o algoritmo | Permita se nada mutável vaza pela fronteira | Use transformação sem mutação |

> Nota (posição minoritária): parte da comunidade define "efeito" de modo mais estrito (qualquer observação do mundo, inclusive ler, é efeito) e outra de modo prático (só importa o que o chamador pode notar). A base adota a definição prática, com leituras tratadas como entrada explícita.

## Checklist

**Ao planejar**

- [ ] Listei as entradas implícitas da regra (relógio, aleatório, configuração, estado global).
- [ ] Separei no desenho o que decide (cálculo) do que executa (ação).
- [ ] Defini o que a função devolve para cada caso, inclusive inválido, sem depender de exceção.

**Ao revisar**

- [ ] A assinatura mostra tudo que a função consome e produz.
- [ ] Nenhum cálculo chama ação (log, rede, banco, relógio) diretamente.
- [ ] Nenhum argumento é alterado.
- [ ] Os testes da regra não usam simulação nem preparação de ambiente.
- [ ] Memorização, se houver, só em função pura medida como custosa.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Teste de regra de negócio com várias simulações de repositório e relógio | Extrair a regra para função que recebe os dados e a hora como argumentos |
| Função "calcular" que também grava ou envia notificação | Dividir em calcular (devolve decisão) e executar (aplica) |
| Resultado diferente a cada chamada com mesmos argumentos | Encontrar a entrada implícita e transformá-la em parâmetro |
| Função altera a lista ou objeto recebido | Devolver nova coleção ou novo objeto |
| Cache em função que lê estado externo | Remover o cache ou tornar o estado parte da chave |
| Log dentro de cálculo que se torna impossível de chamar em teste ou em paralelo | Devolver a mensagem como parte do resultado e registrar na casca |
| Pureza imposta a tudo, com wrappers elaborados sobre gravações triviais | Reconhecer a ação como ação e mantê-la fina |

## Exemplo agnóstico

Antes (decisão misturada com efeito e com entradas implícitas):

```
função fecharVencidos():
    agora = relógio()
    para cada pedido em repositório.buscarAbertos():
        se agora - pedido.criadoEm > 30 dias:
            pedido.status = CANCELADO          // mutação
            repositório.salvar(pedido)         // efeito
            emailService.enviar(pedido.cliente, "cancelado")
```

Depois (cálculo puro + ação fina):

```
// cálculo: sem relógio, sem repositório, sem mutação
função decidirCancelamentos(pedidos, agora, prazo) -> lista de Cancelamento:
    devolve [ Cancelamento(p.id, p.cliente)
              para p em pedidos
              se p.status == ABERTO e agora - p.criadoEm > prazo ]

// ação: lê, chama o cálculo, aplica
função fecharVencidos():
    pedidos = repositório.buscarAbertos()
    decisões = decidirCancelamentos(pedidos, relógio(), 30 dias)
    para cada d em decisões:
        repositório.marcarCancelado(d.pedidoId)
        emailService.enviar(d.cliente, "cancelado")

// teste do cálculo: apenas valores
afirma decidirCancelamentos([pedidoAberto(criado=dia 1)], dia 40, 30 dias)
       == [Cancelamento(id, cliente)]
```

## Referências

**Livros**

- Harold Abelson, Gerald Jay Sussman, *Structure and Interpretation of Computer Programs*, seção 3.1.3 (custos de introduzir atribuição) — https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/6515/sicp.zip/full-text/book/book-Z-H-20.html — embasa: atribuição quebra o modelo de substituição e a transparência referencial; aliasing; ordem de atribuições passa a importar.
- Eric Normand, *Grokking Simplicity* (página oficial da editora) — https://www.manning.com/books/grokking-simplicity — embasa: separação entre ação e cálculo, entradas e saídas implícitas, aplicação a linguagens correntes.

**Artigos/papers**

- John Hughes, *Why Functional Programming Matters* — https://www.cs.kent.ac.uk/people/staff/dat/miranda/whyfp90.pdf — embasa: ausência de efeitos faz a ordem de execução irrelevante e os programas referencialmente transparentes; o valor real é a modularidade, não a "falta de atribuição". Leitura por extração local de texto do PDF.
- Ben Moseley, Peter Marks, *Out of the Tar Pit* — https://curtclifton.net/papers/MoseleyMarks06a.pdf — embasa: estado como principal causa de complexidade; crescimento exponencial dos estados; contaminação de procedimentos sem estado por chamadas a procedimentos com estado; limites do teste. Leitura por extração local de texto do PDF.

**Blogs**

- Mark Seemann, *Dependency rejection* — https://blog.ploeh.dk/2017/02/02/dependency-rejection/ — embasa: função pura não tem dependência; entrada indireta vira entrada direta e saída indireta vira saída direta; testes sem simulação.

**Sites/guias de referência**

- *Mostly Adequate Guide to Functional Programming*, cap. 3 (funções puras) — https://mostly-adequate.gitbook.io/mostly-adequate-guide/ch03 — embasa: definição de função pura e efeito colateral; benefícios (cache, portabilidade, teste, compreensão, paralelismo); transparência referencial.
- Scott Wlaschin, *Is your programming language unreasonable?* — https://fsharpforfunandprofit.com/posts/is-your-language-unreasonable/ — embasa: "raciocinável" como prever o comportamento só pelo código à vista; imutabilidade e ausência de efeitos como pares.
