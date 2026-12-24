---
assunto: "design-de-codigo"
topico: "legibilidade-nomes-e-funcoes"
resumo: "Práticas de código limpo no nível de linha, função e arquivo: nomes, tamanho e abstração de funções, comando × consulta, flags, guardas, comentários, formatação e a crítica às regras rígidas."
quando_ler: "ao escrever ou revisar funções, nomes e comentários; ao decidir se uma função deve ser dividida; ao definir convenções de estilo de uma equipe."
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/25-metricas-e-analise-estatica-de-codigo]
---
# Código limpo: legibilidade, nomes, funções e comentários

## Conceitos

**Legibilidade** é a rapidez e a correção com que outra pessoa (ou agente) entende o que o código faz e por que, sem executá-lo. Código é lido muito mais vezes do que escrito: o custo de uma construção ruim é pago em cada leitura futura. O critério operacional é o tempo até a compreensão correta, não a quantidade de linhas nem a elegância percebida por quem escreveu.

**Modelo mental.** Legibilidade é gestão de carga cognitiva (ver [fundamentos](./01-fundamentos-de-design-de-codigo.md)). O leitor precisa manter na cabeça nomes, estado, ramificações e o que cada chamada faz. Cada prática deste tópico reduz uma dessas cargas:

| Carga do leitor | Prática que a reduz |
|---|---|
| Descobrir o que uma coisa é | Nome que revela intenção e vocabulário consistente |
| Descobrir o que uma função faz sem ler o corpo | Nome + assinatura + um nível de abstração |
| Saber se uma chamada muda algo | Separação comando × consulta, ausência de efeito oculto |
| Seguir a ramificação | Cláusulas de guarda, aninhamento raso, condições nomeadas |
| Recuperar o que o código não diz (motivo, unidade, restrição) | Comentário de porquê e de contrato |
| Perceber padrões sem esforço | Formatação e ordem de leitura uniformes |

**Intenção × implementação.** O critério mais útil para dividir funções é separar *o que* um trecho faz (intenção, que vira o nome) de *como* faz (implementação, que fica no corpo). Se o leitor precisa estudar um trecho para descobrir o que ele faz, esse trecho merece um nome. Contagem de linhas é só um sintoma.

**Expressivo × engenhoso.** Código expressivo deixa a primeira suposição do leitor correta. Código engenhoso economiza caracteres ou exibe truque e obriga o leitor a decodificar. Quando os dois conflitam, vence o expressivo. Lei de Kernighan: depurar é duas vezes mais difícil do que escrever o programa; logo, quem escreve com toda a esperteza de que é capaz não terá esperteza suficiente para depurá-lo.

**Nomear é projetar.** Um nome difícil de encontrar costuma indicar que a entidade faz coisas demais ou que o conceito está mal delimitado. Nomear é parte do design, não revestimento posterior.

**Fronteiras deste tópico.** Linguagem ubíqua como prática de modelagem com o negócio fica em [planejamento e requisitos](../planejamento-e-requisitos/); aqui trata-se só da consistência de vocabulário dentro do código. Tratamento de erros e tipos resultado ficam em [erros e validação](../erros-e-validacao/). Automação de estilo por linters e formatadores fica em [métricas e análise estática](./25-metricas-e-analise-estatica-de-codigo.md). Revisão de código como processo fica em [testes e qualidade](../testes-e-qualidade/). O catálogo de sintomas fica em [code smells](./22-code-smells.md).

## Regras

### Nomes

1. **DEVE** escolher nomes que revelam intenção: dizem o que a coisa representa ou faz, não como é armazenada nem de que tipo é. Porque: o leitor deve entender o uso sem consultar a declaração.
2. **DEVE** usar um único termo por conceito em todo o código (por exemplo, sempre `buscar`, nunca `buscar`, `obter` e `recuperar` para a mesma operação) e um único conceito por termo. Porque: sinônimos sugerem diferença que não existe, e o mesmo termo para coisas diferentes induz erro de inferência.
3. **DEVE** embutir no nome a informação que o tipo não carrega: unidade (`atrasoEmMs`), estado de validação (`entradaSanitizada`), formato, referência × cópia. Porque: unidade ou formato ocultos geram defeitos que o compilador não pega. Quando o sistema de tipos puder carregar a informação, prefira o tipo (ver [contratos e modelagem com tipos](./07-contratos-invariantes-e-modelagem-com-tipos.md)).
4. **DEVE** nomear booleanos e predicados como afirmações verdadeiro/falso (`estaAtivo`, `possuiPermissao`), na forma positiva. Porque: negações (`naoDesabilitado`) exigem dupla negação mental nas condições.
5. **DEVE** nomear funções com verbo (ação) e valores/classes com substantivo (coisa). Porque: a classe gramatical sinaliza se é comando, consulta ou dado.
6. **DEVERIA** dimensionar o nome pelo escopo: nome curto e convencional para escopo de poucas linhas (índice de laço), nome descritivo para o que é visível em muitos pontos. Porque: o custo de um nome longo se paga onde o leitor está longe da declaração.
7. **DEVERIA** tratar a dificuldade de nomear como sinal de design: se o único nome possível é vago (`processar`, `gerenciar`, `dados`, `utilitário`), a unidade provavelmente mistura responsabilidades. Porque: nomes precisos só existem para conceitos coesos (ver [coesão e acoplamento](./02-coesao-e-acoplamento.md)).
8. **EVITAR** palavras vazias e genéricas (`dados`, `info`, `gerente`, `item`, `temp`, `x`) fora de escopo trivial. Porque: não diferenciam nada e convidam colisão semântica.
9. **EVITAR** abreviações que só o autor reconhece e nomes que diferem por um caractere ou por ordem de palavras. Porque: aumentam a chance de uso trocado e obrigam o leitor a decifrar.
10. **EVITAR** codificar tipo, escopo ou prefixo de implementação no nome (notação de tipo, prefixo de membro) quando a ferramenta já exibe essa informação. Porque: o nome fica desatualizado quando o tipo muda.

### Funções

11. **DEVE** fazer cada função operar em um único nível de abstração: ou orquestra passos de mesmo nível, ou implementa um detalhe, nunca os dois misturados. Porque: misturar "validar pedido" com "concatenar bytes" força o leitor a trocar de escala a cada linha.
12. **DEVE** extrair um trecho para função própria quando for preciso estudá-lo para descobrir o que faz, e dar a ela um nome que expresse esse "o quê". Porque: separa intenção de implementação; o leitor lê a intenção e só desce ao corpo se precisar.
13. **DEVERIA** manter o tamanho de função como consequência do critério acima, não como meta. Use as faixas como alarme, não como limite: acima de algumas dezenas de linhas, pergunte se há mais de uma responsabilidade ou mais de um nível de abstração. Porque: não há evidência empírica sólida de um tamanho ótimo (ver Decisões e a nota minoritária).
14. **DEVERIA** limitar parâmetros: zero a dois é o normal, três exige justificativa, mais de três indica que alguns valores formam um conceito (agrupe em objeto de valor com nome de domínio). Porque: cada parâmetro é uma decisão que o leitor e o teste precisam cobrir, e a ordem de muitos parâmetros é fonte de troca silenciosa.
15. **DEVE** separar comandos de consultas: uma operação ou muda estado e não retorna valor de negócio, ou retorna informação e não muda estado observável. Porque: consultas sem efeito podem ser chamadas, reordenadas e removidas sem risco; misturar os dois torna a leitura de uma chamada perigosa.
16. **DEVERIA** aceitar a violação da separação apenas quando separar cria janela de inconsistência ou duplica trabalho atômico (retirar e devolver o elemento de uma estrutura; operação atômica de "testar e alterar" sob concorrência), documentando a exceção no nome e no contrato. Porque: a separação existe por segurança, e em casos atômicos ela própria gera defeito.
17. **DEVE** tornar explícito qualquer efeito colateral que o nome não sugere: nenhuma função chamada `verificarX` deve gravar, enviar, invalidar cache ou alterar parâmetro. Se o efeito é necessário, ponha-o no nome ou mova-o para uma função de comando separada. Porque: efeito oculto cria acoplamento temporal (a ordem das chamadas passa a importar sem aviso).
18. **EVITAR** parâmetro booleano que alterna comportamento (parâmetro de sinalização). Prefira duas funções com nomes distintos, ou um tipo enumerado nomeado. Porque: no ponto da chamada `agendar(cliente, verdadeiro)` não diz nada, e a função declara que faz duas coisas.
19. **EVITAR** parâmetro de saída (parâmetro alterado para devolver resultado). Retorne o resultado. Porque: o leitor assume que parâmetros são entrada.
20. **DEVERIA** ordenar funções de um arquivo do mais geral ao mais detalhado (a função pública e orquestradora primeiro, os auxiliares depois, perto de quem os usa). Porque: o arquivo se lê de cima para baixo como um texto com resumo no início.

### Condicionais e fluxo

21. **DEVE** tratar casos especiais e inválidos no início da função com cláusulas de guarda (retorno antecipado) e deixar o caminho normal sem aninhamento. Porque: o caminho principal fica à esquerda e o leitor não carrega o contexto de várias condições abertas.
22. **DEVERIA** nomear condições compostas (extrair para variável ou predicado com nome de domínio) quando tiverem mais de um operador lógico ou negação. Porque: o nome documenta o porquê da condição; a expressão crua só mostra o como.
23. **DEVERIA** limitar o aninhamento a dois ou três níveis e reduzir além disso extraindo função ou invertendo condições. Porque: a profundidade correlaciona com o número de estados que o leitor precisa rastrear.
24. **EVITAR** retorno antecipado quando houver recurso a liberar ou invariante de saída que dependa de ponto único de saída e a linguagem não garantir a liberação automática. Porque: a guarda não deve vazar recurso. Em geral, os mecanismos de liberação automática removem esse conflito.
25. **EVITAR** código engenhoso: expressões densas em uma linha, efeitos dentro de condições, truques de precedência, reaproveitamento de variável para dois fins. Porque: ganha-se brevidade e perde-se a primeira leitura correta. Escreva abaixo do seu limite de esperteza, para sobrar capacidade na depuração (lei de Kernighan).

### Comentários

26. **DEVE** usar comentário para o que o código não consegue dizer: o porquê de uma decisão, uma restrição externa, uma armadilha, uma unidade, uma pré-condição, um motivo de desempenho, uma referência a requisito. Porque: sem registro, esse conhecimento morre com quem o tinha.
27. **DEVE** documentar o contrato de interfaces públicas (o que a operação garante, entradas aceitas, nulabilidade, efeitos, custo relevante) quando a assinatura não bastar. Porque: o chamador não deveria ler a implementação para usar a abstração.
28. **EVITAR** comentário que repete o que o código já diz, comentário de histórico (quem alterou, quando) e código comentado. Porque: duplica informação, envelhece e o controle de versão já guarda o histórico.
29. **DEVE** tratar comentário que explica *o que* um bloco confuso faz como sinal de refatoração: renomeie, extraia função, introduza variável explicativa; só depois decida se resta algo a comentar. Porque: comentário compensando código obscuro mascara o problema.
30. **DEVERIA** atualizar o comentário na mesma alteração que muda o comportamento descrito e verificá-lo na revisão. Porque: comentário desatualizado é pior que ausente, pois informa errado com autoridade.
31. **DEVERIA** escrever o comentário de interface antes ou junto da implementação. Porque: se a abstração é difícil de descrever, o design está ruim, e isso aparece cedo.

### Formatação e convenções

32. **DEVE** adotar um único guia de estilo por base de código, com regras de nomeação, ordem, espaçamento e comprimento de linha, e seguir as convenções locais mesmo quando discordar de uma escolha. Porque: o valor está na uniformidade, não na escolha; a regra arbitrária consistente é mais legível que duas regras melhores misturadas.
33. **DEVE** delegar o que é mecânico (espaços, quebras, ordem de importação) a ferramenta automática, e reservar a discussão humana ao que a ferramenta não decide (nomes, abstrações). Porque: discussão recorrente de estilo é custo puro (ver [métricas e análise estática](./25-metricas-e-analise-estatica-de-codigo.md)).
34. **DEVERIA** agrupar visualmente o que pertence junto (linhas em branco entre blocos de passos, declarações próximas do primeiro uso, colunas alinhadas só quando ajudam). Porque: a forma é a primeira pista de estrutura.
35. **DEVE** registrar as convenções por escrito, enxutas, e mudá-las em bloco (uma decisão, uma migração), nunca aos poucos. Porque: mudança gradual deixa duas convenções coexistindo, o pior caso para quem lê.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Um trecho exige estudo para entender o que faz | Extraia para função com nome do "o quê" | Deixe inline; extrair um trecho óbvio só acrescenta salto de leitura |
| A função cresceu e mistura níveis de abstração | Divida por nível: orquestração em cima, detalhes em funções nomeadas | Se é uma sequência linear de passos do mesmo nível, mantenha inteira |
| As partes extraídas só fazem sentido juntas e compartilham muito estado | Mantenha junto, ou reagrupe em uma unidade com interface simples | Se cada parte tem sentido sozinha e nome próprio, extraia |
| Duas funções "pequenas" exigem ler as duas para entender qualquer uma | Reúna (fragmentação excessiva: interface rasa e acoplamento entre fragmentos) | Mantenha separadas |
| Parâmetro booleano muda o comportamento | Duas funções com nomes distintos, ou enumeração nomeada | Se o valor vem direto de dados (campo marcado) e só é repassado, o booleano é aceitável |
| Booleano só decide algo que o objeto já sabe | Derive internamente, sem parâmetro | Parametrize |
| Os ramos do booleano compartilham muita lógica | Mantenha uma função privada com o flag e exponha duas públicas finas | Duplique só se for pequeno e estável |
| Operação precisa devolver valor e mudar estado | Separe em comando e consulta | Se for atômica por necessidade (concorrência, estrutura), mantenha e documente |
| Mais de três parâmetros | Agrupe os que formam conceito em objeto de valor | Se são independentes, reveja se a função faz coisas demais |
| Condição de entrada inválida ou caso especial | Cláusula de guarda e retorno antecipado | Se há recurso a liberar sem mecanismo automático, estruture a saída |
| Condição composta difícil de ler | Extraia predicado com nome de domínio | Se é simples, deixe |
| Precisa explicar o que um bloco faz | Renomeie ou extraia primeiro | Se resta porquê, restrição ou armadilha, comente |
| Interface pública tem restrições que a assinatura não mostra | Comentário de contrato | Se a assinatura e o nome bastam, dispense |
| O guia da equipe e a preferência pessoal divergem | Siga o guia | Proponha mudança em bloco, com decisão registrada |
| O guia não cobre o caso | Siga o padrão predominante do código vizinho | Decida em equipe e acrescente ao guia |

> Nota (posição minoritária 1, tamanho de função): a corrente mais ligada ao código limpo clássico defende funções muito pequenas (poucas linhas) e uma única coisa por função, preferindo errar para o lado de decompor, já que se pode reincorporar depois. A crítica de Ousterhout é que isso leva à decomposição excessiva: métodos com interfaces rasas, entrelaçados, que obrigam o leitor a segurar vários ao mesmo tempo, e sem orientação sobre quando parar. A posição adotada aqui é a intermediária e dominante entre quem escreve sobre o tema: o critério é a separação entre intenção e implementação e a profundidade do módulo, não a contagem de linhas. Há um ponto de consenso explícito entre os dois lados: decomposição excessiva existe e a primeira edição do livro clássico deu pouca orientação para reconhecê-la.

> Nota (posição minoritária 2, comentários): a corrente clássica trata comentário como "mal necessário" e sinal de falha em expressar a intenção no código, preferindo nomes longos descritivos. Ousterhout sustenta que comentários são essenciais para abstração e para informação que o código não expressa, e que a ausência de comentário custa mais que o comentário errado. A síntese adotada nas regras 26 a 31: comentário de porquê e de contrato é obrigatório onde o código não pode dizer; comentário de "o quê" para código confuso é sinal de refatoração.

> Nota (evidência sobre tamanho): estudos antigos citados na literatura (décadas de 1980 e 1990, linguagens procedurais) sugeriram menos defeitos por linha em rotinas mais longas, até algumas centenas de linhas. Esses resultados foram contestados: normalizar defeitos por tamanho cria uma correlação negativa quase automática, e estudos posteriores em sistemas orientados a objetos não acharam limiar. Conclusão prática: não há número mágico. Use limites de equipe como alarme (valores na casa de algumas dezenas de linhas aparecem em guias de estilo), nunca como prova de qualidade.

> Nota (comando × consulta): a formulação original é estrita; na prática aceitam-se exceções de operações atômicas e idiomáticas (retirar de uma pilha). A recomendação é preferir a separação e justificar cada exceção.

## Checklist

**Ao planejar**

- [ ] Existe guia de estilo da equipe, curto e vigente, com regras de nomeação e vocabulário do domínio.
- [ ] O vocabulário do domínio está listado (um termo por conceito) e o código o usa.
- [ ] As operações públicas do módulo foram classificadas como comando ou consulta antes de implementar.
- [ ] A formatação mecânica está delegada a ferramenta, e a discussão de estilo no processo de revisão está restrita ao que a ferramenta não cobre.
- [ ] Os limites de alarme da equipe (linhas por função, parâmetros, aninhamento) estão escritos como alarme, não como regra absoluta.

**Ao revisar**

- [ ] Cada nome responde a "o que é" ou "o que faz" sem consultar a declaração; nenhum nome genérico fora de escopo trivial.
- [ ] O mesmo conceito tem o mesmo termo em todo o diff; termos novos não colidem com existentes.
- [ ] Unidades, formatos e restrições que o tipo não expressa aparecem no nome ou no contrato.
- [ ] Cada função fica em um nível de abstração; o nome descreve tudo o que ela faz (inclusive efeitos).
- [ ] Nenhuma consulta altera estado observável; nenhum comando retorna valor de negócio sem justificativa registrada.
- [ ] Não há parâmetro booleano de alternância nem parâmetro de saída; mais de três parâmetros foram agrupados ou justificados.
- [ ] O caminho normal está sem aninhamento; casos especiais saem por guarda.
- [ ] Condições compostas têm nome; não há truque que exija decodificação.
- [ ] Nenhum comentário repete o código, narra histórico ou preserva código morto; todo comentário restante explica porquê, contrato ou armadilha.
- [ ] Comentários vizinhos ao código alterado ainda são verdadeiros.
- [ ] Uma função longa foi avaliada pelo critério intenção × implementação, não só por linhas; uma divisão proposta não criou fragmentos que só se entendem juntos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Função chamada `processar`, `tratar`, `gerenciar`, classe `Utilitarios` | Renomear pelo resultado de negócio; se não houver nome único, dividir responsabilidades |
| Dois nomes para a mesma operação (`obter`/`buscar`/`recuperar`) | Escolher um, registrar no vocabulário, renomear os demais |
| Mesmo termo com dois significados | Distinguir os conceitos e nomeá-los diferente |
| Chamada `executar(x, verdadeiro, falso)` ilegível no ponto de uso | Duas funções nomeadas, enumeração ou objeto de opções com nomes |
| Função `verificarX` que grava, envia ou invalida | Separar consulta de comando; ou renomear para refletir o efeito |
| Consulta cujo resultado muda a cada chamada por mudar estado | Separar o avanço de estado da leitura |
| Parâmetro de saída | Retornar o resultado (ou um valor composto) |
| Função com seis parâmetros, vários do mesmo tipo | Agrupar em objeto de valor nomeado |
| Pirâmide de condicionais aninhadas (código "em seta") | Guardas, extração de função, inversão de condição |
| Condição `se (a && !b || c && !(d || e))` | Extrair predicados nomeados |
| Comentário `// incrementa o contador` | Apagar |
| Comentário longo explicando um bloco confuso | Renomear, extrair, simplificar; manter só o porquê |
| Código comentado "para o caso de precisar" | Apagar; o controle de versão guarda |
| Comentário com data e autor das alterações | Apagar; usar histórico do repositório |
| Comentário contradiz o código | Corrigir o comentário (ou o código) e verificar o motivo da divergência |
| Função de 5 linhas que só delega a outra de 5 linhas, repetidas em cadeia | Fundir; camadas que só repassam chamada são custo sem abstração |
| Oito fragmentos de duas linhas que só fazem sentido lidos em sequência e compartilham estado | Reagrupar em uma função de um nível, ou em unidade com estado encapsulado e interface simples |
| Função de 200 linhas lida de ponta a ponta sem estrutura | Separar por nível de abstração e extrair trechos pela intenção |
| Expressão de uma linha com precedência, efeito e operador ternário aninhado | Desdobrar em passos com variáveis nomeadas |
| Discussão repetida de estilo em revisão | Registrar decisão no guia e automatizar |
| Duas convenções coexistindo após mudança parcial | Migrar tudo de uma vez ou reverter |
| Nome com notação de tipo que já mudou (`listaDeNomes` que virou mapa) | Renomear pelo papel (`nomesPorId`) |
| Regra dogmática citada para justificar uma divisão que piora a leitura | Voltar ao critério: o leitor entende mais rápido? |

## Exemplo agnóstico

Antes: nome vago, efeito oculto, flag, aninhamento, comentário que repete.

```
// verifica o pedido
funcao verificar(p, flag):
    se p != nulo:
        se p.itens.tamanho > 0:
            se p.cliente.ativo:
                total = 0
                para i em p.itens:        // soma os preços
                    total = total + i.preco * i.qtd
                se flag:
                    total = total * 0.9   // desconto
                p.total = total           // grava no pedido
                enviarEmail(p.cliente)    // notifica
                retorna verdadeiro
    retorna falso
```

Depois: nomes que revelam intenção, guardas, comando separado de consulta, flag eliminada, comentário só onde há porquê.

```
// Consulta: não altera nada.
funcao podeSerFechado(pedido) -> booleano:
    se pedido == nulo:                    retorna falso
    se pedido.itens.estaVazio():          retorna falso
    se nao pedido.cliente.estaAtivo():    retorna falso
    retorna verdadeiro

// Consulta: o desconto é regra de negócio, não parâmetro do chamador.
funcao calcularTotal(pedido) -> dinheiro:
    subtotal = soma(pedido.itens, item -> item.precoUnitario * item.quantidade)
    retorna subtotal - descontoDe(pedido.cliente, subtotal)

funcao descontoDe(cliente, subtotal) -> dinheiro:
    // Desconto de fidelidade acordado com o comercial; aplica-se só a clientes premium.
    se cliente.ehPremium():
        retorna subtotal * TAXA_DESCONTO_PREMIUM
    retorna zero

// Comando: muda estado, não retorna valor de negócio.
funcao fecharPedido(pedido):
    exigir podeSerFechado(pedido)          // falha explícita (ver erros-e-validacao)
    pedido.registrarTotal(calcularTotal(pedido))
    notificacoes.agendarConfirmacao(pedido.cliente, pedido.id)
```

O que mudou: `verificar` virou `podeSerFechado` (consulta pura) e `fecharPedido` (comando); a flag deu lugar a uma regra do domínio com nome; o caminho normal ficou sem aninhamento; o efeito de enviar mensagem aparece no nome (`agendarConfirmacao`); o único comentário restante explica um porquê.

Contraexemplo de fragmentação excessiva: dividir `calcularTotal` em `somarItens`, `lerPrecoDoItem`, `multiplicarPorQuantidade` e `subtrair` não acrescenta intenção; o leitor teria de abrir quatro funções para ver uma conta de uma linha.

## Referências

**Livros**

- Brian W. Kernighan e P. J. Plauger, *The Elements of Programming Style*, 2ª ed., cap. 2 (não aberto: citado por conhecimento consolidado; a citação e a atribuição foram confirmadas nas páginas abaixo, que não dão o ano da edição) — https://www.linusakesson.net/programming/kernighans-lever/index.php e https://en.wikiquote.org/wiki/Brian_Kernighan — embasa: lei de Kernighan (depurar é duas vezes mais difícil que escrever).
- John Ousterhout, *A Philosophy of Software Design*, caps. 12 a 14, 17 e 18 (comentários, nomes, consistência, código óbvio) — https://dev.to/markadel/a-philosophy-of-software-design-summary-pk9 — embasa: resumo por capítulo (não é o texto do livro); comentários como registro do que o código não expressa, nomes precisos, consistência, código óbvio, e a divergência com a visão de que comentário é falha.
- Robert C. Martin, *Clean Code*, cap. 3 (Funções) — https://nicolecarpenter.github.io/2016/03/07/clean-code-chapter-3-functions.html — embasa: notas de leitura do capítulo (não é o texto do livro); funções pequenas, uma coisa só, níveis de abstração, poucos parâmetros, ausência de efeitos colaterais, separação comando × consulta.
- Dustin Boswell e Trevor Foucher, *The Art of Readable Code*, caps. 2 a 4 (nomes que carregam informação, nomes sem ambiguidade, estética) (não aberto: citado por conhecimento consolidado) — embasa: nomes com unidade e informação embutida, booleanos legíveis, formatação como pista de estrutura; confirmado nas regras equivalentes do guia de estilo e no resumo de Ousterhout acima.
- Steve McConnell, *Code Complete*, cap. 7 (Rotinas de alta qualidade, seção sobre tamanho de rotina) (não aberto: citado por conhecimento consolidado) — embasa: o tamanho de rotina como guia, não limite rígido; os estudos empíricos citados são analisados na fonte aberta de Dubroy abaixo.
- Bertrand Meyer, *Object-Oriented Software Construction*, princípio Command-Query Separation (não aberto: citado por conhecimento consolidado) — embasa: origem da separação comando × consulta; confirmada pelo texto de Fowler abaixo.

**Artigos/papers**

- Não aberto diretamente. A discussão de estudos empíricos sobre tamanho de rotina (Basili e Perricone, Selby e Basili, El Emam e outros) aparece apenas como relatada no blog de Dubroy, listado em Blogs.

**Blogs**

- Martin Fowler, "CommandQuerySeparation" — https://martinfowler.com/bliki/CommandQuerySeparation.html — embasa: definição de consulta e modificador, origem em Meyer, valor de poder reordenar consultas, exceção da retirada de pilha, dificuldade de verificação automática.
- Martin Fowler, "FlagArgument" — https://martinfowler.com/bliki/FlagArgument.html — embasa: preferir funções explícitas a parâmetro de sinalização; exceções (lógica entrelaçada, flag derivável, valor vindo direto de dados).
- Martin Fowler, "FunctionLength" — https://martinfowler.com/bliki/FunctionLength.html — embasa: critério de separação entre intenção e implementação em vez de contagem de linhas; o autor prefere funções muito pequenas, mas subordina o tamanho ao nome que separa o "o quê" do "como".
- Martin Fowler, "TwoHardThings" — https://martinfowler.com/bliki/TwoHardThings.html — embasa: o dito de que nomear coisas é um dos dois problemas difíceis da computação (atribuído a Phil Karlton, sem fonte primária localizada).
- Martin Fowler (refactoring.com), "Replace Nested Conditional with Guard Clauses" — https://refactoring.com/catalog/replaceNestedConditionalWithGuardClauses.html — embasa: cláusulas de guarda para tratar casos especiais no início e deixar o caminho normal por último.
- David Dubroy, "Are short methods actually worse?" — https://dubroy.com/blog/2009/03/09/method-length-are-short-methods-actually-worse/ — embasa: estudos empíricos antigos sobre tamanho de rotina, suas limitações (idade, linguagens, normalização por tamanho) e a conclusão de que a questão segue em aberto.
- Gergely Orosz, "A Philosophy of Software Design: My Take (and a Book Review)" — https://blog.pragmaticengineer.com/a-philosophy-of-software-design-review/ — embasa: comentários como indício para refatorar, mas aceitos para o que o código não expressa; nomes difíceis como sinal de design; consistência de nomes.

**Sites/guias de referência**

- John Ousterhout e Robert C. Martin, debate público "A Philosophy of Software Design × Clean Code" — https://github.com/johnousterhout/aposd-vs-clean-code — embasa: posições opostas sobre tamanho de função e decomposição excessiva, comentários e nomes longos; pontos de acordo e a revisão pelo autor do livro clássico.
- Google Style Guides, índice — https://google.github.io/styleguide/ — embasa: valor da consistência de estilo em bases grandes; guias de estilo como conjunto de convenções por projeto.
- Google C++ Style Guide — https://google.github.io/styleguide/cppguide.html — embasa: ausência de limite rígido de tamanho de função com alarme na casa de 40 linhas; consistência com o código existente como critério de desempate e como motivo para escolher uma convenção e encerrar a discussão. (Trechos sobre nomes e comentários do guia não foram lidos.)
