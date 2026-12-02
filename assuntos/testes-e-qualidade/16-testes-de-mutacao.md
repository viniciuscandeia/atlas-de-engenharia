---
assunto: testes-e-qualidade
topico: testes-de-mutacao
resumo: "Avaliar a suíte de testes injetando defeitos sintáticos pequenos no código e verificando se os testes os detectam; inclui interpretação de sobreviventes, redução de custo e uso no fluxo de revisão."
quando_ler: "ao decidir se uma suíte realmente detecta defeitos além de executar linhas, ao adotar teste de mutação em uma base grande, ou ao analisar mutantes sobreviventes em uma revisão de mudança"
relacionados: [testes-e-qualidade/17-cobertura-e-metricas-de-eficacia-de-testes, testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/04-tecnicas-de-projeto-de-casos-de-teste, testes-e-qualidade/08-tdd, testes-e-qualidade/15-testes-de-propriedade, testes-e-qualidade/20-suite-de-testes-em-escala, testes-e-qualidade/24-code-review, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes, resiliencia-e-tolerancia-a-falhas]
---
# Testes de mutação

## Conceitos

**Ideia central.** Cobertura mede se o código foi executado. Teste de mutação mede se a suíte *notaria* uma mudança de comportamento. O processo: (1) gerar variantes do programa, cada uma com uma alteração sintática mínima; (2) rodar a suíte contra cada variante; (3) contar quantas variantes a suíte reprova. É um teste dos testes, não do código.

**Vocabulário.**

- **Mutante**: cópia do programa com uma única alteração produzida por um operador de mutação.
- **Operador de mutação**: regra de transformação. Famílias típicas: troca de operador aritmético (`+` por `-`), troca de operador relacional (`<` por `<=`, `==` por `!=`), troca de conectivo lógico (`&&` por `||`), negação de condição, troca de constante (`0` por `1`, `n` por `n+1`), remoção de instrução (chamada com efeito colateral, atribuição), troca de valor de retorno (por valor nulo, vazio, zero, verdadeiro/falso), remoção de ramo.
- **Mutante morto**: ao menos um teste falha (ou excede tempo) com o mutante e passa no original. Há evidência de que a suíte observa aquele comportamento.
- **Mutante sobrevivente (vivo)**: todos os testes passam. Duas causas possíveis: lacuna real na suíte, ou mutante equivalente.
- **Mutante equivalente**: sintaticamente diferente, semanticamente idêntico ao original em todas as entradas. Nenhum teste pode matá-lo. Decidir equivalência é indecidível em geral; na prática exige julgamento humano ou heurística.
- **Escore de mutação**: mutantes mortos ÷ mutantes não equivalentes. Na prática, equivalentes não são removidos por completo, então o escore medido subestima o real.
- **Mutante sem cobertura**: o código mutado nunca é executado por nenhum teste. Sobrevive trivialmente; é um problema de cobertura, não de qualidade de asserção.
- **Mutação forte e fraca**: forte exige que a saída *final observável* do programa difira; fraca exige apenas que o estado interno logo após a instrução mutada difira. Fraca é mais barata e superestima a detecção; o padrão em ferramentas práticas é forte.
- **Mutante de primeira ordem**: uma única alteração. **Ordem superior**: várias alterações combinadas.

**Duas hipóteses sustentam a técnica.**

1. **Programador competente**: programas escritos por pessoas competentes são quase corretos; os defeitos remanescentes são desvios pequenos, corrigíveis com mudanças sintáticas pequenas. Justifica gerar só mutantes pequenos.
2. **Efeito de acoplamento**: um conjunto de testes que detecta todos os defeitos simples também detecta grande parte dos defeitos complexos, porque estes ficam "acoplados" aos simples. Justifica usar só mutantes de primeira ordem e dispensar os de ordem superior.

**O que mede que a cobertura não mede.** Uma suíte pode executar 100% das linhas sem nenhuma asserção útil: o teste chama a função e ignora o resultado, ou verifica apenas que "não lançou exceção". Todos os mutantes dessas linhas sobrevivem. Cobertura de condição ou de ramo também não garante que o limite de uma comparação seja testado: trocar `<` por `<=` só é detectado por um teste no valor de fronteira. Teste de mutação expõe: asserções fracas ou ausentes, valores de fronteira não exercitados, efeitos colaterais não verificados, ramos executados mas cujo resultado não afeta nenhuma observação. Detalhes de cobertura e demais métricas: [Cobertura e métricas de eficácia de testes](./17-cobertura-e-metricas-de-eficacia-de-testes.md).

**Evidência empírica (resumo).** Em estudo com 357 defeitos reais de cinco programas e cerca de 230 mil mutantes:

- Cerca de 73% dos defeitos reais estão acoplados a mutantes dos operadores usuais (a suíte que detecta o defeito real também mata ao menos um mutante que a suíte anterior não matava).
- Cerca de 10% exigem operador novo ou mais forte; cerca de 17% não estão acoplados a mutante algum (defeitos de omissão de lógica ou de especificação, por exemplo).
- A correlação entre escore de mutação e detecção de defeitos reais é estatisticamente significativa e mais forte que a correlação com cobertura de instruções. Porém, parte dessa correlação se deve à cobertura: com cobertura fixa a correlação é bem mais fraca, e o número de mutantes acoplados a um defeito cai para poucos (em média 2).
- Os operadores com maior acoplamento a defeitos reais foram: troca de condição, troca de operador relacional e remoção de instrução.

Conclusão operacional: mutantes são um substituto razoável, mas imperfeito, de defeitos reais. Escore alto é indício de suíte forte; escore baixo é indício forte de suíte fraca; escore alto não prova ausência de defeitos de omissão.

**Evidência de escala industrial.** Em uso contínuo em revisão de código sobre dezenas de milhares de autores e centenas de milhares de mudanças, a primeira versão ingênua reportava 85% de mutantes que desenvolvedores consideravam improdutivos (equivalentes ou detectáveis só por testes que ninguém quereria escrever). Com seleção por heurística de "nós áridos" e supressão guiada por retorno dos desenvolvedores, a fração de mutantes produtivos subiu de 15% para cerca de 89%. A lição: a viabilidade depende menos de poder de computação e mais de **filtrar o que o desenvolvedor vê**.

## Regras

1. **DEVE** tratar o teste de mutação como diagnóstico da suíte, nunca como prova de correção do código. Porque: ele só avalia detecção de defeitos de forma sintática pequena; defeitos de omissão e de especificação ficam fora.
2. **DEVE** obter cobertura de instrução razoável antes de rodar mutação, e excluir mutantes em código não coberto da análise de qualidade de asserção (reportá-los como lacuna de cobertura). Porque: mutantes em código nunca executado sobrevivem por definição e poluem o escore.
3. **DEVE** restringir a execução ao código alterado na mudança em revisão (mutação baseada em diff) quando a base for grande. Porque: reduz o número de mutantes por ordens de grandeza e entrega o resultado quando o autor ainda tem o contexto.
4. **DEVE** classificar cada mutante sobrevivente que for apresentado a uma pessoa em uma de quatro categorias: lacuna real (escrever ou fortalecer teste), equivalente (suprimir), código morto ou inútil (remover o código), improdutivo (suprimir a regra que o gerou). Porque: sem destino definido, sobreviventes viram ruído e a prática é abandonada. Ver tabela em Decisões.
5. **DEVE** medir o tempo de execução da suíte antes da mutação e exigir que cada mutante rode apenas os testes que cobrem a linha mutada. Porque: executar a suíte inteira por mutante torna o custo proibitivo (custo = mutantes × tempo da suíte).
6. **DEVE** impor limite de tempo por execução de mutante, tratando estouro como morte (laço infinito introduzido pela mutação). Porque: mutantes que criam laços infinitos travam o processo.
7. **DEVERIA** gerar apenas mutantes de primeira ordem. Porque: o efeito de acoplamento e a evidência empírica indicam que ordem superior acrescenta custo sem acrescentar muito poder de detecção.
8. **DEVERIA** priorizar operadores de maior acoplamento com defeitos reais (condições, operadores relacionais, remoção de instruções com efeito colateral) e limitar o número de mutantes por linha. Porque: concentra o custo onde há mais sinal.
9. **DEVERIA** manter lista de regras de supressão ("nós áridos"): chamadas de registro de log, métricas, otimização por memoização, esperas e prazos, construção de mensagens, exceções de apresentação. Porque: mutá-los gera equivalentes ou mutantes detectáveis só por testes de baixo valor.
10. **DEVERIA** colher retorno explícito de quem revisa ("útil" / "não útil") em cada mutante exibido e usar esse retorno para evoluir supressões e seleção. Porque: foi o mecanismo que fez a fração de mutantes produtivos passar de 15% para cerca de 89%.
11. **DEVERIA** exibir poucos mutantes por mudança (ordem de unidades a poucas dezenas, priorizados), com o trecho mutado e o teste que falta. Porque: lista longa e sem ação clara é ignorada.
12. **EVITAR** meta global de escore de mutação (por exemplo, "mínimo de 80%" para todo o repositório ou como critério de bloqueio de entrega). Porque: incentiva escrever testes só para matar mutantes triviais, suprimir em massa e discutir equivalentes; o escore vira objetivo em vez de indicador (lei de Goodhart).
13. **EVITAR** perseguir 100% de escore. Porque: equivalentes existem, e matar mutantes de código irrelevante (log, mensagens) produz testes frágeis acoplados à implementação.
14. **EVITAR** matar um mutante com teste que replica a implementação (verifica a mesma expressão do código). Porque: o teste passa a morrer a cada refatoração legítima e não protege comportamento observável.
15. **EVITAR** rodar a análise completa em cada commit de cada ramo. Porque: custo desproporcional; rode incrementalmente na mudança, e a análise completa em cadência (noturna ou semanal) apenas para módulos críticos.
16. **DEVE** tornar o resultado reprodutível: mesma semente e mesma ordem de seleção quando houver amostragem, e mesma lista de supressões versionada. Porque: resultados que variam entre execuções impedem comparar escore antes e depois de uma mudança.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Mutante sobrevive em linha não coberta por teste algum | Adicione teste que execute o caminho (problema de cobertura) | Passe à próxima linha da tabela |
| Mutante sobrevive e a mudança altera comportamento observável (retorno, estado persistido, mensagem emitida, chamada externa) | Escreva ou fortaleça asserção no teste mais próximo; use valor de fronteira para operadores relacionais | Passe à próxima |
| Mutante sobrevive e a alteração não muda nenhuma saída observável em nenhuma entrada (equivalente) | Suprima com justificativa registrada; se a classe se repete, crie regra de supressão | Passe à próxima |
| Mutante sobrevive porque o código mutado é redundante (condição sempre verdadeira, ramo inalcançável, atribuição sobrescrita) | Remova ou simplifique o código; o sobrevivente apontou código morto | Passe à próxima |
| Mutante sobrevive em log, métrica, memoização, temporização ou mensagem de diagnóstico | Suprima por regra (nó árido); só teste se o efeito for requisito | Teste o efeito se ele for contrato |
| Base grande e suíte lenta | Mutação baseada em diff, só em linhas cobertas e não áridas, só testes que cobrem a linha | Rodar o módulo inteiro em cadência, com amostragem |
| Precisa reduzir custo sem perder muito sinal | Seleção de operadores (menos famílias), amostragem aleatória de mutantes, limite por linha/arquivo, mutação fraca como triagem | Se ainda caro, restrinja a módulos de maior risco |
| Quer introduzir a prática em equipe | Comece informativo em revisão, poucos mutantes, retorno "útil/não útil", sem bloqueio | Meta global só em módulo crítico de domínio estável, como piso, nunca como alvo |
| Módulo com lógica numérica, regras de negócio ou validação com muitos limites | Priorize mutação aqui; alto retorno | Em código de cola (mapeamento, configuração) prefira outros testes |
| Código gerado, mapeamento trivial, interface de usuário declarativa | Exclua da mutação | Inclua se houver regra de negócio embutida |
| Suspeita de defeitos de omissão (requisito esquecido) | Use técnicas de projeto de casos ([Técnicas de projeto de casos de teste](./04-tecnicas-de-projeto-de-casos-de-teste.md)) e [testes de propriedade](./15-testes-de-propriedade.md); mutação não cobre | Mutação serve só para o que está escrito |
| Equipe quer comparar suítes entre módulos | Compare escore apenas entre módulos com perfil parecido e mesmo conjunto de operadores | Evite ranking entre equipes |

> Nota (posição minoritária): parte da literatura defende escore de mutação como critério de aceitação com limiar (por exemplo, na formulação clássica de critérios de cobertura baseados em sintaxe, o critério é "matar todos os mutantes não equivalentes"). Na prática industrial de escala, a posição dominante é usar o resultado como achado acionável na revisão e não como meta agregada. Esta base adota a segunda.

> Nota (posição minoritária): há resultados que questionam o acoplamento forte entre mutantes simples e defeitos complexos reais para certas classes de defeito; a mesma evidência mostra, porém, que a maioria dos defeitos reais é acoplada. A regra de usar só primeira ordem permanece, ciente de que ~17% dos defeitos reais não são capturados por mutantes comuns.

## Checklist

**Ao planejar**

- [ ] Existe suíte confiável (determinística, sem testes instáveis) que passa no original? Mutação sobre suíte instável gera falsos mortos e falsos sobreviventes. Ver [Testes flaky](./19-testes-flaky.md).
- [ ] Sabe-se o mapeamento linha → testes que a cobrem, para rodar só o necessário?
- [ ] Escopo definido: apenas código alterado em cada mudança, mais cadência para módulos críticos.
- [ ] Operadores escolhidos e limite de mutantes por linha e por mudança definidos.
- [ ] Regras iniciais de supressão (log, métricas, memoização, temporização) definidas.
- [ ] Orçamento de tempo e limite por mutante definidos; estouro conta como morte.
- [ ] Decisão explícita: resultado informativo, sem meta global nem bloqueio.
- [ ] Canal de retorno ("útil" / "não útil") previsto no ponto onde o resultado é exibido.
- [ ] Combinação com outras técnicas decidida (cobertura para lacunas de execução, propriedades e técnicas de projeto para omissões).

**Ao revisar**

- [ ] Cada sobrevivente exibido tem destino: teste novo, supressão justificada, remoção de código, ou regra nova de supressão.
- [ ] O teste adicionado verifica comportamento observável, não a expressão da implementação.
- [ ] Sobreviventes em fronteiras de comparação ganharam teste com valor na fronteira e valores vizinhos.
- [ ] Nenhum teste foi adicionado apenas para matar mutante de log, mensagem ou temporização.
- [ ] Supressões têm motivo escrito e estão versionadas.
- [ ] Escore não está sendo usado como meta de equipe nem para comparar pessoas.
- [ ] Tempo e custo da execução estão dentro do orçamento e visíveis.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Meta "escore ≥ X%" em todo o repositório | Remover a meta; usar achados por mudança e, no máximo, piso em módulos críticos |
| Suíte inteira executada para cada mutante | Executar só os testes que cobrem a linha mutada; paralelizar |
| Lista de centenas de sobreviventes sem priorização | Mutação em diff, limite por linha e por mudança, priorizar operadores de maior acoplamento |
| Muitos sobreviventes "inúteis" reclamados pela equipe | Evoluir regras de supressão com retorno dos revisores |
| Testes escritos que reproduzem a expressão do código só para matar mutante | Reescrever com asserção de comportamento observável; se não há comportamento observável, remover o código |
| Mutantes sem cobertura contados como falha de asserção | Separar: reportar como lacuna de cobertura |
| Escore alto usado como argumento de que o módulo "está correto" | Lembrar das limitações: omissão e especificação ficam fora; usar outras técnicas |
| Escore oscila entre execuções sem mudança de código | Fixar semente e lista de operadores; verificar testes instáveis |
| Equivalentes decididos por palpite sem registro | Exigir justificativa curta e supressão versionada |
| Mutação rodada só uma vez, em auditoria | Integrar à revisão de mudanças para que o resultado chegue enquanto o autor tem contexto |
| Mutantes de ordem superior gerados em massa | Voltar a primeira ordem; ordem superior só em pesquisa |
| Mutação aplicada a código gerado e mapeamentos triviais | Excluir por padrão |

## Exemplo agnóstico

Função original (pseudocódigo):

```
função calcularDesconto(valorPedido, ehClienteFiel):
    se valorPedido >= 100 e ehClienteFiel:
        retornar valorPedido * 0.10
    retornar 0
```

Mutantes de primeira ordem gerados:

```
M1: valorPedido >  100 ...            // relacional: >= vira >
M2: valorPedido >= 100 ou ehClienteFiel   // conectivo: e vira ou
M3: retornar valorPedido * 0.10  ->  retornar valorPedido * 0.11   // constante
M4: retornar 0  ->  retornar 1                                     // valor de retorno
M5: remover a linha de retorno do desconto                         // remoção de instrução
```

Suíte inicial (cobertura de instrução e de ramo de 100%):

```
teste_cliente_fiel_grande:   calcularDesconto(200, verdadeiro) == 20
teste_cliente_comum:         calcularDesconto(50, falso) == 0
```

Resultado: M1 sobrevive (200 > 100 também é verdadeiro). M2 sobrevive (`200>=100 ou verdadeiro` e `50>=100 ou falso` dão os mesmos resultados do original nos dois testes). M3 morre (22 != 20). M4 morre (`calcularDesconto(50, falso)` passa a dar 1). M5 morre.

Sobreviventes e destino:

- M1 revela ausência de teste na fronteira. Ação: adicionar `calcularDesconto(100, verdadeiro) == 10`; M1 passa a morrer.
- M2 revela ausência de teste com um só predicado verdadeiro. Ação: adicionar `calcularDesconto(100, falso) == 0` e `calcularDesconto(50, verdadeiro) == 0`; M2 passa a morrer.

Variante com mutante equivalente:

```
função contarAte(limite):
    i = 0
    enquanto i != limite:    // M7: i != limite vira i < limite
        i = i + 1
    retornar i
```

Para `limite >= 0`, `i != limite` e `i < limite` têm o mesmo comportamento observável. M7 é equivalente para o domínio de entrada válido: nenhum teste o mata; suprime-se com justificativa (e, se o domínio permitir negativos, M7 deixa de ser equivalente e passa a revelar defeito: o original não termina para `limite < 0`).

Uso em revisão (fluxo):

```
ao abrir mudança:
    linhas = linhasAlteradas(mudança)
    linhas = filtrar(linhas, coberta por ao menos um teste)
    linhas = remover(linhas, nó árido segundo regras versionadas)
    mutantes = gerarPrimeiraOrdem(linhas), limitar a K por linha e N por mudança
    para cada mutante:
        testes = testesQueCobrem(linha do mutante)
        resultado = executar(testes, tempoLimite = T)
        se resultado for aprovado: exibir como achado ao autor, com "útil" / "não útil"
    registrar o retorno recebido para ajustar as regras de supressão
```

## Referências

**Livros**

- Paul Ammann, Jeff Offutt, *Introduction to Software Testing*, capítulo de teste baseado em sintaxe e mutação (capítulo 9 na 2ª edição) — (não aberto: citado por conhecimento consolidado) — embasa: operadores de mutação, mutantes mortos, vivos e equivalentes, escore de mutação, mutação forte e fraca, critério "matar todos os mutantes não equivalentes". Confirmado pelas fontes abertas abaixo (página de teoria da Universidade de Luxemburgo e o artigo de Just et al.).
- Maurício Aniche, *Effective Software Testing: A Developer's Guide* — https://www.manning.com/books/effective-software-testing — embasa: página oficial da editora aberta; confirma o foco em métricas de cobertura e qualidade da suíte. O texto do capítulo não foi acessado, portanto nenhuma regra desta base depende dele.

**Artigos/papers**

- René Just, Darioush Jalali, Laura Inozemtseva, Michael D. Ernst, Reid Holmes, Gordon Fraser, *Are Mutants a Valid Substitute for Real Faults in Software Testing?*, FSE 2014 — https://homes.cs.washington.edu/~mernst/pubs/mutation-effectiveness-fse2014.pdf — embasa: 357 defeitos reais, ~230 mil mutantes, 73% de acoplamento, 10% exigem operador novo, 17% não acoplados, correlação mais forte que cobertura de instrução, efeito de confusão com cobertura, operadores mais acoplados.
- Goran Petrović, Marko Ivanković, *State of Mutation Testing at Google*, ICSE-SEIP 2018 — https://research.google/pubs/state-of-mutation-testing-at-google/ — embasa: mutação baseada em diff, nós áridos, seleção de mutantes, resultados em revisão de código, escala de uso.
- Goran Petrović, Marko Ivanković, Gordon Fraser, René Just, *Practical Mutation Testing at Scale: A view from Google* (arXiv 2021) — https://arxiv.org/pdf/2102.11378 — embasa: 85% de mutantes inicialmente improdutivos, de 15% para 89% produtivos com supressão e heurística de nós áridos, ~17 milhões de mutantes e 760 mil mudanças, 2 milhões de mutantes exibidos em revisão, heurísticas de equivalentes e de mutantes detectáveis improdutivos, retorno "útil" / "não útil" do desenvolvedor.
- Richard DeMillo, Richard Lipton, Frederick Sayward, *Hints on Test Data Selection: Help for the Practicing Programmer*, IEEE Computer, 1978 — (não aberto diretamente; as hipóteses são descritas e atribuídas a ele na página de teoria abaixo) — embasa: hipótese do programador competente e efeito de acoplamento.

**Blogs**

- Goran Petrović, *Mutation Testing*, Google Testing Blog, 12/04/2021 — https://testing.googleblog.com/2021/04/mutation-testing.html — a página foi consultada, mas o corpo do texto não foi recuperado pela ferramenta; o conteúdo equivalente foi obtido pelos artigos acima (mutação em revisão de código, retorno do desenvolvedor). Nenhuma regra depende exclusivamente deste post.

**Sites/guias de referência**

- Mutation Testing Theory, Universidade de Luxemburgo — https://mutationtesting.uni.lu/theory.php — embasa: definições de mutante, morto e sobrevivente, escore de mutação (mortos ÷ não equivalentes), indecidibilidade de detectar equivalentes, hipótese do programador competente, efeito de acoplamento (formulação de Offutt), uso de mutantes simples.
