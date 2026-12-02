---
assunto: testes-e-qualidade
topico: anatomia-de-testes-e-test-smells
resumo: "Como estruturar, nomear e afirmar em um teste automatizado para que falhe só pelo motivo certo, resista a refatorações e explique a falha, mais o catálogo de test smells e como removê-los."
quando_ler: "ao escrever, revisar ou refatorar código de teste; ao ver testes quebrando em refatoração pura; ao decidir entre extrair helper ou duplicar em testes; ao escolher entre casos separados e teste parametrizado."
relacionados: [testes-e-qualidade/01-fundamentos-de-testes-e-qualidade, testes-e-qualidade/04-tecnicas-de-projeto-de-casos-de-teste, testes-e-qualidade/06-testabilidade, testes-e-qualidade/07-dubles-de-teste, testes-e-qualidade/13-dados-de-teste, testes-e-qualidade/17-cobertura-e-metricas-de-eficacia-de-testes, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes, design-de-codigo]
---
# Anatomia de um bom teste e test smells

## Conceitos

**Teste como especificação executável.** Um teste automatizado afirma uma garantia do sistema: "dado este estado, quando esta ação ocorre, então este resultado observável". Ele tem dois leitores: a máquina (passa ou falha) e o humano que precisa entender, em uma falha, se o defeito está no sistema ou no próprio teste. O código de teste é código de produção para fins de manutenção: com razão próxima de 1:1 entre teste e produção, teste mal escrito custa tanto quanto produção mal escrita, e a pesquisa observa que testes costumam ser refatorados com menos rigor que a produção.

**Estrutura de fases.** Todo teste tem quatro fases (Meszaros): preparar (*setup*), exercitar, verificar e limpar (*teardown*). Três nomenclaturas equivalentes:

| Fases | Organizar-agir-verificar (AAA) | Dado-quando-então (GWT) |
|---|---|---|
| Preparação | Organizar | Dado: estado prévio do sistema |
| Exercício | Agir | Quando: o único comportamento sob especificação |
| Verificação | Verificar | Então: mudanças observáveis esperadas |
| Limpeza | (implícita) | (omitida: limpeza automática não comunica especificação) |

AAA é vocabulário de quem escreve; GWT é vocabulário de quem especifica comportamento com exemplos concretos. A forma do teste é a mesma.

**Comportamento observável x detalhe de implementação.**

- *Comportamento observável*: o que um chamador legítimo da API pública vê (valores retornados, estado consultável depois da ação, efeitos em fronteiras externas ao sistema, como mensagem publicada ou registro persistido).
- *Detalhe de implementação*: como o código chega lá (métodos privados, ordem de chamadas internas, estruturas intermediárias, colaboradores internos).
- Testar um *comportamento* (garantia do sistema para entrada em certo estado) é diferente de testar um *método* (unidade sintática). Um método pode participar de vários comportamentos e um comportamento pode atravessar vários métodos.

**Teste frágil.** Teste que falha por mudança que não é bug: refatoração pura, nova funcionalidade, correção de outro defeito, reordenação de dados incidentais. Meszaros classifica as fontes de fragilidade em sensibilidade à interface, ao comportamento, aos dados e ao contexto. Fragilidade gera falso positivo (alarme sem defeito), e falso positivo ensina a equipe a ignorar ou apagar testes.

**Propriedades desejáveis (Beck, *Test Desiderata*).** Isolado, composável, determinístico, rápido, fácil de escrever, legível, comportamental (muda de resultado se o comportamento muda), insensível à estrutura (não muda se só a estrutura muda), automatizado, específico (a causa da falha é óbvia), preditivo (todos passando implica apto para produção), inspirador. As tensões são reais (preditivo x rápido), mas algumas são aparentes (composabilidade pode melhorar velocidade e poder preditivo). Este tópico trata sobretudo de *legível*, *comportamental*, *insensível à estrutura* e *específico*.

**Quatro pilares (Khorikov).** Proteção contra regressões, resistência à refatoração, feedback rápido e manutenibilidade. Os três primeiros competem entre si; manutenibilidade não compete e deve ser maximizada. Na leitura de Khorikov, a resistência à refatoração é o atributo a preservar quase sempre, porque um teste que falha sem bug tem valor próximo de zero; o trade-off prático é entre resistência à refatoração e feedback rápido. Teste com muitos dublês é rápido, mas tende a pontuar mal em resistência e em proteção (o dublê assume comportamento que a dependência real pode não ter).

**Test smell.** Padrão de código de teste que indica problema de projeto do teste, por analogia aos *code smells* de produção. O conceito vem de van Deursen et al. (2001), que catalogaram onze smells e refatorações específicas de teste, com a observação de que o conjunto de smells e de refatorações difere do de código de produção. Meszaros ampliou o catálogo e o organizou em smells de código, de comportamento e de projeto. Evidência empírica (Spadini et al., 2018, 221 releases de dez sistemas, mais de um milhão de casos de teste, seis smells): testes com smells são mais propensos a mudança e a defeito; o código de produção testado por testes com smells tem 71% mais chance de conter defeitos; Teste Indireto, Teste Ávido e Asserção Roleta estão entre os mais associados à propensão a mudança.

## Regras

### Estrutura

1. **DEVE** organizar cada teste nas fases preparar, agir e verificar, nessa ordem, com uma única fase de ação. Porque: duas ações no mesmo teste misturam dois comportamentos e escondem qual deles falhou.
2. **DEVE** verificar um único comportamento por teste, podendo conter várias asserções somente quando todas descrevem o mesmo resultado lógico. Porque: o nome do teste só consegue descrever uma garantia e a falha precisa apontar uma causa.
3. **DEVERIA** separar visualmente as fases (linha em branco ou marcadores de fase). Porque: o leitor acha preparação, ação e verificação sem decifrar.
4. **DEVE** manter o teste linear: sem laços, condicionais, concatenação de strings para montar o esperado nem cálculo que reimplemente a produção. Porque: lógica em teste esconde bug e exigiria outro teste para validá-lo.
5. **DEVE** escrever o valor esperado como literal ou valor derivado de forma trivialmente evidente, nunca recalculado pelo mesmo algoritmo da produção. Porque: o teste que replica o algoritmo passa mesmo quando o algoritmo está errado.
6. **EVITAR** que a preparação exceda o que o teste precisa. Porque: dado irrelevante confunde o leitor sobre o que causa o resultado.
7. **EVITAR** dois comportamentos no mesmo teste "para aproveitar a preparação cara". Porque: o custo de preparação se resolve com fixture ou helper, e não com teste ávido.

### Nomes

8. **DEVE** nomear o teste pelo comportamento: condição ou estado, ação e resultado esperado, em linguagem do domínio. Porque: o nome é a primeira informação de um relatório de falha.
9. **DEVE** aceitar nomes longos. Porque: nomes de teste são lidos, não digitados; clareza supera brevidade.
10. **DEVERIA** tratar a necessidade de "e" no nome como sinal de dois comportamentos e dividir o teste. Porque: nome com "e" descreve duas garantias.
11. **EVITAR** nomes baseados no método ou na estrutura (`testCalcular`, `teste1`, nome da classe). Porque: não dizem qual garantia quebrou.
12. **EVITAR** nomes que descrevem o *como* ("chama o repositório duas vezes"). Porque: acoplam o nome, e logo o teste, à implementação.

### Asserções e mensagens de falha

13. **DEVE** fazer a falha informar esperado, obtido e os parâmetros relevantes, sem exigir abrir o teste ou rodar com depurador. Porque: o diagnóstico em segundos é o valor de um teste específico.
14. **DEVERIA** preferir asserções que expressam a intenção ("contém exatamente estes itens", "está vazio", "dentro da tolerância") a comparações booleanas genéricas ("é verdadeiro"). Porque: a asserção semântica gera mensagem de falha útil automaticamente.
15. **DEVERIA** dar mensagem descritiva a cada asserção quando houver mais de uma no teste ou quando a asserção for genérica. Porque: sem mensagem, a falha de uma entre várias asserções iguais é indistinguível (asserção roleta).
16. **DEVE** verificar o resultado inteiro que importa em vez de um indício (verificar só "não lançou exceção" ou "lista não é vazia"). Porque: asserção fraca passa com resultado errado (falso negativo).
17. **EVITAR** asserção sobre dado incidental (identificador gerado, timestamp, ordem não garantida, mensagem de erro literal que não é contrato). Porque: gera fragilidade de dados e de contexto.

### Comportamento, não implementação

18. **DEVE** exercitar o sistema pela API pública e verificar efeito observável. Porque: o contrato público é o que deve sobreviver à refatoração.
19. **DEVE** exigir que refatoração pura, nova funcionalidade e correção de bug não obriguem a alterar testes existentes; só mudança de requisito justifica mudar teste. Porque: critério operacional para detectar acoplamento à estrutura.
20. **DEVERIA** preferir verificação de estado (resultado e estado final observáveis) a verificação de interações (quais chamadas foram feitas). Porque: interações internas são detalhe; estado final sobrevive a trocas de implementação.
21. **DEVERIA** usar objeto real quando for rápido e determinístico, e dublê só para dependência lenta, não determinística, externa ou cara de preparar. Porque: dublê em excesso replica a implementação no teste. Ver [Dublês de teste](./07-dubles-de-teste.md).
22. **DEVE** verificar interação somente quando ela *é* o comportamento observável (mensagem enviada a sistema externo, comando emitido a um ator fora da fronteira do sistema). Porque: ali a chamada é o resultado contratado.
23. **EVITAR** expor membro privado, relaxar visibilidade ou criar acesso de teste ("somente para testadores") para conseguir asserção. Porque: congela detalhe interno como contrato; se algo precisa ser testado e não é alcançável, o desenho pede revisão (ver [Testabilidade](./06-testabilidade.md)).
24. **EVITAR** teste por método ou por classe como unidade de organização. Porque: o espelhamento 1:1 com a estrutura de produção quebra a cada refatoração estrutural.

### Duplicação, helpers e fixtures

25. **DEVE** priorizar legibilidade local sobre eliminação de duplicação no código de teste (princípio DAMP: frases descritivas e significativas). Porque: o leitor deve entender o teste sem seguir referências para outros arquivos.
26. **DEVE** deixar visíveis no corpo do teste os dados que influenciam o resultado; ocultar em helper apenas o que é irrelevante. Porque: um helper que esconde a causa torna o teste obscuro (Mystery Guest).
27. **DEVERIA** usar construtores de dados com valores padrão (ver [Dados de teste](./13-dados-de-teste.md)) e sobrescrever apenas o campo relevante ao caso. Porque: remove ruído sem esconder a causa.
28. **DEVE** manter helpers de teste sem lógica complexa e dar testes próprios à infraestrutura de teste compartilhada que tenha lógica. Porque: infraestrutura de teste é produto; bug nela invalida a suíte.
29. **DEVERIA** colocar na preparação compartilhada (fixture) somente o que todos os testes do grupo usam. Porque: fixture geral força cada teste a carregar dado que não usa e acopla testes entre si.
30. **DEVE** garantir que cada teste cria ou recebe o estado de que precisa e o devolve limpo, sem depender de ordem de execução ou de resíduo de outro teste. Porque: dependência de ordem é causa clássica de falha intermitente (ver [Testes flaky](./19-testes-flaky.md)).
31. **EVITAR** herança profunda de classes base de teste e fixtures encadeadas. Porque: o leitor precisa abrir vários arquivos para saber o estado inicial.

### Testes parametrizados

32. **DEVERIA** parametrizar quando vários casos exercem o *mesmo* comportamento com entradas e resultados diferentes (tabela de exemplos de uma regra única). Porque: reduz duplicação sem esconder a regra.
33. **DEVE** garantir que cada linha da tabela seja nomeada ou identificável no relatório de falha e que a falha mostre a linha. Porque: teste parametrizado com falha anônima perde a propriedade de ser específico.
34. **EVITAR** parametrizar casos com comportamentos distintos (caso feliz e caso de erro, ramos de regras diferentes), colocar condicional no corpo para tratar linhas diferentes ou passar parâmetros que só servem para ligar e desligar ramos. Porque: o corpo vira lógica e a tabela vira especificação ilegível.
35. **EVITAR** tabela com dezenas de colunas ou valores gerados por cálculo. Porque: o leitor não consegue verificar à vista se o esperado está certo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Teste quebra após refatoração que não muda comportamento | Tratar como defeito do teste: reescrever contra a API pública e estado observável | Se a mudança alterou requisito, atualizar o teste e registrar a mudança de comportamento |
| Duplicação na preparação de vários testes | Extrair construtor de dados com padrões; sobrescrever o campo relevante no corpo | Se a duplicação for de 1 ou 2 linhas que explicam o caso, manter |
| Helper esconde um valor que decide o resultado | Trazer o valor de volta ao corpo do teste | Manter o helper se esconde só o irrelevante |
| Vários casos, mesma regra, entradas e saídas diferentes | Teste parametrizado com linhas nomeadas | Casos separados com nomes próprios quando cada caso precisa de preparação ou verificação distinta |
| Casos que diferem em preparação, ação ou tipo de verificação | Testes separados | Se só diferem em dados, parametrizar |
| Dependência é lenta, externa ou não determinística | Dublê (preferir fake simples a verificação de chamadas) | Se é rápida, determinística e local, usar a real |
| A chamada à dependência *é* o resultado contratado | Verificar a interação | Senão verificar estado final |
| Precisa de asserção sobre estado privado | Revisar o desenho: expor comportamento observável ou testar por outro caminho público | Não abrir membro privado só para o teste |
| Teste tem 2+ ações | Dividir em um teste por comportamento | Se a sequência *é* o comportamento (fluxo com estado), manter, nomeando o fluxo |
| Várias asserções no mesmo teste | Aceitar se descrevem um único resultado lógico; dar mensagem a cada uma | Dividir quando verificam resultados independentes |
| Valor esperado exige cálculo | Calcular à mão e escrever literal | Se for propriedade geral, usar teste de propriedade (ver [Testes de propriedade](./15-testes-de-propriedade.md)) |
| Fixture compartilhada cresce | Quebrar por necessidade de grupo; mover o resto para dentro dos testes | Fixture mínima que todos usam pode ficar |
| Teste só pode ser entendido abrindo outro arquivo | Reincorporar o contexto ao teste (DAMP) | Se o contexto é ruído, esconder atrás de nome expressivo |

> Nota (posição minoritária): parte da literatura antiga, e muita prática de campo, trata testes com a mesma disciplina DRY da produção e extrai toda duplicação para helpers e classes base. A posição dominante em fontes recentes (engenharia em larga escala, Khorikov, Beck) é DAMP: clareza local antes de reaproveitamento. Também há divergência sobre *uma asserção por teste* como regra rígida: a posição dominante é *um comportamento por teste*, que admite várias asserções sobre o mesmo resultado. Outra: a escola "clássica" prefere objetos reais e verificação de estado, enquanto a escola "de interações" usa dublês de todas as colaborações; a posição adotada aqui é a primeira, com verificação de interação restrita a fronteiras externas.

## Checklist

**Ao planejar**

- [ ] Listei os comportamentos (garantias do sistema) a cobrir, não os métodos.
- [ ] Cada comportamento terá um teste com nome na forma condição, ação, resultado.
- [ ] Sei qual é a API pública pela qual o comportamento é exercitado e qual estado ou saída o prova.
- [ ] Decidi quais dependências usam objeto real e quais usam dublê, e por quê.
- [ ] Defini o que é preparação compartilhada mínima e o que cada teste declara no corpo.
- [ ] Identifiquei grupos de casos de mesma regra candidatos a teste parametrizado.

**Ao revisar**

- [ ] Cada teste tem preparar, agir e verificar visíveis, com uma única ação.
- [ ] O nome diz o comportamento; não contém "e", nome de método nem detalhe de implementação.
- [ ] Sem laço, condicional, concatenação ou recálculo da lógica de produção no teste.
- [ ] O valor esperado é literal ou trivialmente derivável.
- [ ] Uma refatoração pura da produção não faria este teste falhar (nenhum acesso a privado, a ordem interna de chamadas ou a colaborador interno).
- [ ] A falha informa esperado, obtido e parâmetros; asserções múltiplas têm mensagem própria.
- [ ] O teste verifica o resultado completo que importa, não um indício fraco.
- [ ] Dados que decidem o resultado estão no corpo; helpers escondem só ruído.
- [ ] Fixture contém só o que todos os testes do grupo usam; nenhum teste depende de ordem ou de resíduo.
- [ ] Teste parametrizado: mesma regra em todas as linhas, linhas identificáveis, corpo sem condicional.
- [ ] Dublês limitados a dependências lentas, externas ou não determinísticas; interação só verificada quando é o resultado contratado.
- [ ] O teste falha se o comportamento for quebrado (verificado quebrando a produção de propósito, ou por [testes de mutação](./16-testes-de-mutacao.md)).

## Antipadrões

Catálogo de test smells (nomes em português, com o nome corrente na literatura entre parênteses). Fontes: van Deursen et al. 2001; Meszaros (catálogo de padrões de teste); Spadini et al. 2018 para a evidência empírica.

| Sinal observável | Correção |
|---|---|
| **Teste frágil** (*Fragile Test*): quebra com refatoração pura, troca de dado incidental, ordem de itens, texto de mensagem ou mudança de interface interna. Quatro causas: sensibilidade à interface, ao comportamento, aos dados e ao contexto | Ir pela API pública; verificar estado observável; remover dado incidental do esperado; isolar dependência de contexto (relógio, ambiente) via ponto de injeção; construtores de dados para reduzir sensibilidade a esquema |
| **Teste obscuro** (*Obscure Test*): não dá para ver a causa do resultado; preparação enorme ou escondida; valores sem significado | Reincorporar ao corpo o dado que decide o resultado; construtor de dados com padrões; nome de variável que explica o papel do valor; extrair apenas o ruído |
| **Convidado misterioso** (*Mystery Guest*): o teste depende de arquivo, registro ou dado externo que não aparece no corpo | Criar o dado dentro do teste (em linha) ou por helper nomeado; tornar a dependência explícita |
| **Fixture geral** (*General Fixture*): preparação compartilhada grande, e cada teste usa uma fração | Dividir a fixture por grupo de uso; preparação mínima por teste; construtor de dados para o resto |
| **Teste ávido** (*Eager Test*): um teste verifica vários comportamentos ou várias operações não relacionadas | Dividir em um teste por comportamento; nome sem "e" |
| **Asserção roleta** (*Assertion Roulette*): várias asserções sem mensagem; a falha não diz qual quebrou | Dividir por comportamento; mensagem em cada asserção; asserção semântica que descreve esperado e obtido |
| **Lógica condicional no teste** (*Conditional Test Logic*): `if`, laço ou `try` dentro do teste; teste que às vezes não verifica nada | Dividir em testes lineares por caminho; literal em vez de cálculo; falha explícita se o ramo esperado não ocorrer |
| **Teste indireto** (*Indirect Testing*): o teste exercita o código por meio de outra unidade, não a unidade-alvo | Testar a unidade pela sua própria API ou mover o teste para a unidade que contém o comportamento; reavaliar a fronteira da unidade |
| **Teste só para testadores** (*For Testers Only*): produção ganhou membro apenas para teste | Testar por comportamento público; rever o desenho; ver [Testabilidade](./06-testabilidade.md) |
| **Teste preguiçoso** (*Lazy Test*): vários testes verificam o mesmo comportamento com a mesma preparação | Fundir ou remover duplicatas sem valor; manter só o que acrescenta caso novo |
| **Teste que espelha a implementação** (lógica copiada da produção; verificação de ordem de chamadas internas; mock para cada colaboração) | Verificar resultado; usar objeto real ou fake simples; verificar interação só em fronteira externa |
| **Asserção fraca** ("não lançou exceção", "não é nulo", "tem tamanho 1") | Verificar o conteúdo e o estado completo relevantes; confirmar por mutação |
| **Dependência de ordem ou de estado compartilhado** | Cada teste cria e limpa o próprio estado; ver [Testes flaky](./19-testes-flaky.md) |
| **Abstração excessiva em teste** (classes base, helper com ramificações, DSL que ninguém entende) | Voltar a código explícito; manter helper só para construção de dados; teste para a infraestrutura de teste que tenha lógica |
| **Teste sem nome útil** (`teste1`, nome do método) | Renomear para condição, ação e resultado |
| **Teste desligado, comentado ou ignorado indefinidamente** | Consertar, reescrever ou apagar; teste morto dá falsa confiança |
| **Parametrizado que mistura regras** (corpo com condicional por linha, tabela ilegível) | Separar em testes por regra; manter a tabela só para uma regra |

Evidência de prioridade: nos dados de Spadini et al., Teste Indireto, Teste Ávido e Asserção Roleta foram os mais ligados à propensão a mudança, e os dois primeiros também a mais defeitos na produção testada. Atacar esses primeiro.

## Exemplo agnóstico

Pseudocódigo. Domínio: política de desconto por faixa de valor de pedido.

**Antes: teste ávido, obscuro, com lógica, que espelha implementação.**

```
teste "testCalcularDesconto":
    repositorio = dubleDe(RepositorioDeRegras)
    quando repositorio.buscar("padrao") retornar regrasGrandes()   // dado oculto
    calc = new Calculadora(repositorio, new Logger())
    para v em [50, 100, 500, 1000]:                               // laço
        r = calc.calcular(v)
        se v >= 500:                                              // condicional
            afirmar r == v * 0.10                                 // recalcula a regra
        senão:
            afirmar r == 0
    verificar repositorio.buscar foi chamado 4 vezes             // detalhe interno
    afirmar calc.cache.tamanho == 2                               // estado privado
```

Problemas: nome do método; dado oculto em `regrasGrandes`; quatro comportamentos; esperado recalculado; verificação de interação interna; acesso a estado privado; falha não diz qual valor quebrou.

**Depois: um comportamento por teste, nomes de comportamento, esperado literal.**

```
teste "pedido abaixo do limite nao recebe desconto":
    // Organizar
    politica = politicaComFaixa(limite = 500, percentual = 10)    // dado relevante visível
    pedido   = pedidoComTotal(499.00)
    // Agir
    desconto = politica.descontoPara(pedido)
    // Verificar
    afirmar desconto == 0.00

teste "pedido no limite recebe o percentual da faixa":
    politica = politicaComFaixa(limite = 500, percentual = 10)
    pedido   = pedidoComTotal(500.00)
    desconto = politica.descontoPara(pedido)
    afirmar desconto == 50.00                                    // literal calculado à mão

teste "pedido com total negativo e rejeitado":
    politica = politicaComFaixa(limite = 500, percentual = 10)
    afirmar chamar politica.descontoPara(pedidoComTotal(-1.00)) lanca ErroDeValidacao
           com mensagem contendo "total"
```

Três comportamentos distintos, três testes. Pela API pública, sem dublê, sem estado privado. O dado que decide o resultado (limite e percentual) está no corpo. O construtor `pedidoComTotal` esconde só o ruído (cliente, itens, datas).

**Parametrização justificada** (mesma regra, mesma preparação, só muda dado):

```
tabela de casos "desconto por faixa" (nome do caso -> total, esperado):
    "limite inferior da faixa"   -> 500.00,  50.00
    "valor intermediario"        -> 750.00,  75.00
    "valor muito alto"           -> 10000.00, 1000.00

teste parametrizado "pedido na faixa recebe percentual sobre o total" (total, esperado):
    politica = politicaComFaixa(limite = 500, percentual = 10)
    afirmar politica.descontoPara(pedidoComTotal(total)) == esperado
```

O relatório de falha mostra o nome da linha, o total e o esperado. Os casos "abaixo do limite" e "total negativo" **não** entram nessa tabela: são comportamentos diferentes.

**Asserção com mensagem de falha útil** (esperado, obtido, contexto):

```
afirmarIguais(esperado = 50.00, obtido = desconto,
              mensagem = "desconto para pedido de 500.00 na faixa de limite 500 e 10%")
// falha: "desconto para pedido de 500.00 na faixa de limite 500 e 10%: esperado 50.00, obtido 0.00"
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck e Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 12 "Unit Testing" — https://abseil.io/resources/swe-book/html/ch12.html — embasa: teste frágil e mudanças que não devem quebrar testes, testar via API pública, estado em vez de interações, um comportamento por teste, estrutura dado-quando-então, nomes de teste, lógica em teste, mensagens de falha, DAMP x DRY, infraestrutura de teste como produto.
- Vladimir Khorikov, *Unit Testing Principles, Practices, and Patterns* (Manning, 2020), cap. 4 (quatro pilares) e cap. 5 (dublês, estado x interação) — https://www.manning.com/books/unit-testing — embasa: definição de teste frágil, comportamento observável x detalhe de implementação, falso positivo, teste baseado em estado (página da editora aberta; o texto dos capítulos não foi aberto: os quatro pilares e seus trade-offs foram lidos em resumo secundário em https://notesbylex.com/four-pillars-of-good-unit-tests, aberto, e a regra de resistência à refatoração é citada por conhecimento consolidado do cap. 4).
- Gerard Meszaros, *xUnit Test Patterns: Refactoring Test Code*, partes "Test Smells" e "Fragile Test" — (não aberto: citado por conhecimento consolidado; a página xunitpatterns.com recusou conexão nas tentativas) — embasa: fases do teste de quatro etapas (confirmada por Fowler, abaixo), classificação dos smells, tipos de fragilidade, Mystery Guest, Obscure Test; os nomes e remédios de smells aqui listados foram confirmados também por van Deursen et al. e Spadini et al.
- Roy Osherove, *The Art of Unit Testing* — (não aberto: citado por conhecimento consolidado, cap. sobre testes sustentáveis e legíveis) — embasa: nomes de teste com unidade, cenário e resultado esperado, e testes legíveis; regra confirmada por Software Engineering at Google (cap. 12).

**Artigos/papers**

- Arie van Deursen, Leon Moonen, Alex van den Bergh e Gerard Kok, "Refactoring Test Code" (XP 2001) — https://ir.cwi.nl/pub/4324 — embasa: origem do conceito de test smell, diferença entre smells e refatorações de teste e de produção, razão próxima de 1:1 entre teste e produção (a página abriu só com o resumo; os nomes dos onze smells vieram de resultado de busca que lista Assertion Roulette, Eager Test, For Testers Only, General Fixture, Indirect Testing, Lazy Test e Mystery Guest).
- Davide Spadini, Fabio Palomba, Andy Zaidman, Magiel Bruntink e Alberto Bacchelli, "On the Relation of Test Smells to Software Code Quality" (ICSME 2018), via resumo na tese de doutorado do primeiro autor: Davide Spadini, "Practices and Tools for Better Software Testing" (ESEC/FSE 2018 Doctoral Symposium) — https://pure.tudelft.nl/ws/files/46651094/main.pdf — embasa: 221 releases, dez sistemas, mais de um milhão de casos, seis smells, testes com smells mais propensos a mudança e defeito, produção 71% mais propensa a defeito, smells mais associados (Teste Indireto, Teste Ávido, Asserção Roleta), acoplamento entre teste e implementação como problema (o artigo original não foi aberto: a página https://zenodo.org/record/1689875 trouxe só metadados).

**Blogs**

- Kent Beck, "Test Desiderata" — https://testdesiderata.com/ — embasa: as doze propriedades desejáveis dos testes, tensões entre elas, propriedades "comportamental" e "insensível à estrutura".
- Martin Fowler, "Given When Then" — https://martinfowler.com/bliki/GivenWhenThen.html — embasa: estrutura dado-quando-então, relação com arrange-act-assert e com o teste de quatro fases, dispensa do teardown na especificação, uso de consultas sem efeito colateral na verificação.
- Google Testing Blog, "Testing on the Toilet: Test Behavior, Not Implementation" — https://testing.googleblog.com/2013/08/testing-on-toilet-test-behavior-not.html — embasa: princípio de testar comportamento observável e de que o teste não deve mudar quando o comportamento visível não muda (a página abriu sem o corpo do artigo; só o título e os comentários, onde está citada a regra; a regra está confirmada pelo cap. 12 de Software Engineering at Google).

**Sites/guias de referência**

- Site oficial do livro de Khorikov (Manning), página do livro — https://www.manning.com/books/unit-testing — embasa: definições de comportamento, detalhe de implementação e teste frágil usadas aqui.
