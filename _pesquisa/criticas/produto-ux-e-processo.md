---
assunto: produto-ux-e-processo
tipo: critica de conteudo
data: 2026-12-25
---
# Crítica: produto-ux-e-processo

## Achados

### A01 · alta · [verificável] · `14-fundamentos-de-experimentacao-e-testes-a-b.md` › Exemplo agnóstico, bloco `decisao`
- **Problema:** a regra de decisão não combina com a amostra calculada no mesmo exemplo. Com p = 0,50 e n = 10.000 por variante, o erro-padrão da diferença é √(2 · 0,25 / 10.000) = 0,707 pp e a meia-largura do IC de 95% é 1,96 × 0,707 = 1,39 pp (largura total 2,77 pp). (a) `descartar: intervalo do oec dentro de [-1pp, +1pp]` exige um intervalo de no máximo 2 pp de largura: com esta amostra o ramo nunca dispara, qualquer que seja o resultado. (b) `lancar: oec >= +2pp e intervalo exclui 0` exige estimativa pontual maior ou igual ao próprio MDE: se o efeito verdadeiro for exatamente 2 pp, a estimativa fica acima de 2 pp em 50% das vezes; o poder de 80% do dimensionamento vale só para "intervalo exclui 0". (c) a hipótese e a proteção citam cancelamento em 30 dias, mas `duracao = max(7, ...)` permite decidir em 7 dias, antes de a proteção existir.
- **Consequência:** quem copia o modelo lança metade dos tratamentos que têm exatamente o efeito desejado, nunca descarta nada (tudo que não lança vira "iterar") e acredita que o desenho tem 80% de poder para a regra escrita. É o exemplo que materializa a regra 3 ("fixar a regra de decisão em termos de ação").
- **Correção:** separar MDE de limiar de relevância prática, como o tópico 15 já pede. Proposta: `limiar_pratico: +1pp`; `lancar: limite inferior do IC > 0 e estimativa >= limiar_pratico e nenhuma protecao viola`; `descartar: limite superior do IC < limiar_pratico ou protecao violada`; `iterar: caso contrario`. Acrescentar a conta: "meia-largura do IC com n = 10.000 por variante: 1,39 pp; uma regra de equivalência em ±1 pp só é alcançável com n ≥ 2 · 0,25 · (1,96/0,01)² ≈ 19.200 por variante". E declarar: "a leitura de cancelamento_30d ocorre 30 dias depois da última exposição; o lançamento antes disso é condicional".
- **Fonte:** não se aplica (conta refeita). A fórmula 16σ²/δ² confere com https://www.evanmiller.org/how-not-to-run-an-ab-test.html.
- **Destino:** aplicado: 14 separa limiar prático (+1 pp) do MDE (+2 pp); regra em quatro linhas sem caso descoberto; cancelamento lido 30 dias após a última exposição e lançamento só depois; tabela com o poder simulado da regra (efeito 0: lança 2,5%, descarta 29%, itera 68%; +1 pp: 29%, 2,5%, 68%; +2 pp: 81%, <0,1%, 19%); regras 2 e 3, checklist, antipadrões e INDICE alinhados

### A02 · média · [verificável] · `15-analise-estatistica-de-experimentos.md` › Conceitos, Métodos sequenciais, "Regra de passeio aleatório simples"
- **Problema:** "com tamanho máximo N pré-fixado, para-se quando a diferença acumulada entre sucessos do tratamento e do controle atinge ~2√N". Na fonte, N não é tamanho de amostra: é o número total de conversões (T + C) em que o teste termina sem vencedor. O texto também não diz que 2√N é o limiar unilateral e que o bilateral é 2,25√N, nem que há uma condição de aplicação mais precisa que "≲10%".
- **Consequência:** quem lê N como número de usuários usa um limiar muito maior que o correto (com conversão de 5%, √N fica ~4,5 vezes maior) e o teste nunca para cedo; quem aplica 2√N nos dois sentidos roda um teste bilateral com α acima de 5%.
- **Correção:** "escolhe-se antes N, o total de conversões (tratamento + controle) em que o teste termina sem vencedor; para-se antes se T − C atingir 2√N (unilateral, α = 5%) ou, no teste bilateral, se |T − C| atingir 2,25√N. Tende a economizar amostra quando 1,5·p + δ < 36% (p = conversão base, δ = efeito mínimo); sem efeito, costuma demorar mais que o horizonte fixo."
- **Fonte:** https://www.evanmiller.org/sequential-ab-testing.html (aberta): N é contagem de sucessos, "T + C reaches N"; 2√N unilateral e 2,25√N bilateral; regra 1,5p + δ < 36%; sem efeito o teste sequencial costuma demorar mais.
- **Destino:** aplicado: 15 define N como total de conversões, com 2√N unilateral, 2,25√N bilateral e a regra 1,5p + δ < 36%

### A03 · média · [verificável] · `16-infraestrutura-de-experimentacao.md` › Exemplo agnóstico, `ler_parametro` e `renderizar_resumo`
- **Problema:** dois defeitos de percurso. (a) `ler_parametro` devolve `padrao(nome)` (um valor) quando `r == nada` e uma tupla `(valor, exp, variante)` nos outros casos; `renderizar_resumo` faz `(layout, exp, variante) = ler_parametro(...)`. No exemplo, 80% dos buckets da camada estão fora da faixa [2000, 3999] e todo usuário fora do Brasil falha a condição: o caminho mais comum quebra na desestruturação. (b) quando a unidade está em outro experimento da mesma camada que não altera `resumo.layout`, `ler_parametro` devolve `(padrao, exp, variante)` com esse `exp`, e `renderizar_resumo` registra exposição dele (`se exp != nada`) em um ponto em que as variantes não diferem.
- **Consequência:** (b) contraria a regra 16 do próprio tópico: o experimento vizinho recebe exposições de quem nunca viu a diferença, o efeito é diluído e a contagem de expostos passa a depender de qual tela o usuário visitou.
- **Correção:** `se r == nada: return (padrao(nome), nada, nada)`; e `se nome em exp.parametros e variante tem valor: return (exp.parametros[nome][variante], exp, variante)`, `senao se nome em exp.parametros: return (padrao(nome), exp, variante)` (controle: contrafactual), `senao: return (padrao(nome), nada, nada)`. Incluir `unidade.tipo` também no hash da variante, como no hash do bucket.
- **Fonte:** não se aplica (percurso do pseudocódigo).
- **Destino:** aplicado: 16 devolve sempre a tupla, só registra exposição do experimento que altera o parâmetro e usa o tipo da unidade no hash da variante

### A04 · baixa · [verificável] · `14-fundamentos-de-experimentacao-e-testes-a-b.md` › Referências (e INDICE, Bibliografia)
- **Problema:** a referência "Kohavi, Longbotham, Sommerfield e Henne, *Controlled Experiments on the Web: Survey and Practical Guide* (2009)" aponta para https://exp-platform.com/Documents/GuideControlledExperiments.pdf. O arquivo nessa URL é outro artigo: "Practical Guide to Controlled Experiments on the Web: Listen to Your Customers not to the HiPPO", de Kohavi, Henne e Sommerfield, KDD 2007. Ele sustenta a fórmula (4rσ/Δ)² (total, 90% de poder), a rampa, o MD5 e "99%/1% roda cerca de 25 vezes mais"; não traz 16σ²/δ² nem o fator 2,8 de 90/10, que são do artigo de 2009.
- **Consequência:** quem abre a fonte para conferir a regra 14 (2,8 vezes) não a encontra.
- **Correção:** citar os dois: o de 2007 na URL atual, com título e autores corretos, e o de 2009 em https://ai.stanford.edu/~ronnyk/2009controlledExperimentsOnTheWebSurvey.pdf (conferir a URL ao aplicar), atribuindo a cada um o que embasa.
- **Fonte:** https://exp-platform.com/Documents/GuideControlledExperiments.pdf (aberta, texto extraído): cabeçalho "Appears in KDD 2007 [...] Practical Guide to Controlled Experiments on the Web"; fórmula com r variantes e exemplo de 1,6 milhão de usuários no total.
- **Destino:** aplicado: 14, INDICE e registro de fontes citam os dois artigos, cada um com o que embasa (2,8 é derivado de 1/(4p(1 − p)), do artigo de 2009)

### A05 · alta · [verificável] · `18-alternativas-ao-teste-a-b-classico.md` › Decisões, "Mercados de dois lados: o que escolher" (linha 1) e Antipadrões (linha 1)
- **Problema:** "Randomizar do lado em que a escassez é menor (o lado abundante é o que gera menos viés)". A fonte que o tópico cita diz o contrário: em mercado limitado pela demanda (poucos compradores, oferta sobrando) o desenho menos viesado é randomizar compradores; em mercado limitado pela oferta (poucos anúncios, compradores sobrando) é randomizar a oferta. Ou seja, randomiza-se o lado escasso, não o abundante. A razão: unidades do lado abundante disputam entre si o lado escasso, e é essa disputa entre tratados e controles que cria a interferência. A regra 3 acrescenta um número que a fonte citada não traz: "pode superestimar o efeito em mais de 100% em mercados com demanda limitada".
- **Consequência:** a tabela manda escolher exatamente o lado em que tratados e controles competem pelo mesmo recurso; o efeito sai superestimado e "some no lançamento", que é o antipadrão que o próprio tópico lista.
- **Correção:** "Randomizar o lado escasso: se a demanda é o fator limitante (oferta sobra), randomizar compradores; se a oferta é o fator limitante, randomizar a oferta (anúncios, vendedores, motoristas). O lado abundante disputa o lado escasso e gera a interferência. Confirmar o regime com dados de ocupação do mercado." Ajustar no mesmo sentido a linha do antipadrão ("escolher o lado conforme escassez") e, na regra 3, trocar "em mais de 100% em mercados com demanda limitada" por "em magnitude comparável ao próprio efeito, conforme o desbalanceio entre oferta e demanda" ou citar a fonte do número.
- **Fonte:** https://arxiv.org/pdf/2104.12222 (aberta, texto extraído): "a relatively demand-constrained market should run a CR experiment and a relatively-supply constrained market should run an LR experiment". Resumo de https://arxiv.org/abs/2002.05670 (aberto): em mercados muito limitados pela demanda, a randomização de clientes é não viesada e a de anúncios é viesada; o inverso nos limitados pela oferta. O valor "mais de 100%" não aparece no texto extraído de 2104.12222: não confirmado.
- **Destino:** aplicado: 18 manda randomizar o lado escasso, conferido em arXiv 2002.05670 e 2104.12222; "mais de 100%" não achado em nenhuma e trocado por viés tão grande quanto o próprio efeito (2002.05670)

### A06 · média · [verificável] · `19-programa-de-experimentacao-governanca-e-etica.md` › Exemplo agnóstico, `regra_decisao` e `resultado`
- **Problema:** quatro pontos. (a) A regra prevê "1 extensao pre-registrada (+14 dias)" com `alfa: 0.05` nas duas leituras. Olhar aos 14 dias, poder lançar, e olhar de novo aos 28 dias com o mesmo α é a espiada que o tópico 15 (regra 2) proíbe: duas análises a 5% dão cerca de 8% de falso positivo; para manter 5% no total, cada análise usa cerca de 2,9%. O texto das Decisões diz "conforme plano sequencial pré-registrado", mas o exemplo não tem plano algum. (b) "se primaria significativa e >= efeito_minimo_relevante -> lancar" exige estimativa pontual maior ou igual ao MDE (50% de chance quando o efeito verdadeiro é o MDE) e deixa sem ação o caso "significativa e abaixo do mínimo" (por exemplo +0,3 pp com IC [0,05; 0,55]), que a regra 2 do tópico manda cobrir. (c) Os números não fecham: poder de 0,8 para +0,5 pp implica erro-padrão de 0,5/2,8 = 0,18 pp e IC de ±0,35 pp; o resultado mostra IC [−0,3; +0,7], ±0,5 pp, isto é, MDE real de ~0,7 pp. (d) No fluxo, `revisao = revisor_desenho.avaliar(experimento)` é calculada e nunca consultada: o experimento ativa mesmo reprovado na revisão que a regra 3 torna obrigatória.
- **Consequência:** o modelo de pré-registro que as equipes copiam embute inflação de erro tipo I e uma tabela de decisão com buraco, justamente os dois problemas que o tópico diz resolver.
- **Correção:** no registro: `analises: 2 (dia 14 e dia 28); alfa_por_analise: 0.029 (gasto de alfa constante); a extensao e a segunda analise do plano`. Na regra: "se limite inferior do IC > 0 e estimativa >= limiar_pratico -> lancar; se limite inferior > 0 e estimativa < limiar_pratico -> decisao de negocio registrada (custo de manter); ...". Ajustar o IC do resultado para ±0,35 pp ou declarar o poder realmente alcançado. No fluxo: `se revisao.reprovada: devolver`.
- **Fonte:** https://www.evanmiller.org/how-not-to-run-an-ab-test.html (aberta): tabela "peeked 1 time → 2,9%" de significância nominal para 5% real.
- **Destino:** aplicado: 19 com duas análises a 0,029, limiar prático de +0,25 pp, cinco linhas de decisão sem buraco, poder simulado (73% até o dia 14, 97% até o dia 28), intervalo de 97,1% com ±0,39 pp e revisão reprovada devolvida. O ±0,35 pp sugerido valeria só para alfa de 0,05

### A07 · baixa · [verificável] · `16-infraestrutura-de-experimentacao.md` › Regra 48 e Exemplo × `17-validade-e-armadilhas-de-experimentos.md` › Regra 2 e Exemplo × `19` › Exemplo × `14` › Antipadrões
- **Problema:** o limiar de bloqueio por SRM muda de tópico para tópico: `p < 0.0005` no 16 (com alerta em 0,01), `p < 0,001` no 17 e no 19. E o antipadrão do 14 ("Divisão 50/50 planejada, 52/48 observada, ignorada → Trate como defeito") julga pela razão bruta, o que a regra 47 do 16 proíbe: 52/48 em 500 unidades dá p ≈ 0,37; em 50.000 dá p < 10⁻¹⁸.
- **Consequência:** a plataforma e o relatório de revisão usam limiares diferentes; quem lê o 14 trata como defeito um desvio que é ruído em amostra pequena.
- **Correção:** fixar um valor na pasta (o 16 é o dono: bloqueio em p < 0,0005, alerta em p < 0,01; registrar que o livro de referência usa 0,001) e apontar os outros para ele. No 14: "teste de SRM falhou (por exemplo 50,6/49,4 em 1 milhão de unidades) e foi ignorado".
- **Fonte:** https://www.microsoft.com/en-us/research/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/ (aberta): "p-value < 0.0005".
- **Destino:** aplicado: limiar único na regra 48 do 16 (bloqueio p < 0,0005, alerta p < 0,01); 14, 17 e 19 alinhados. O valor 0,001 atribuído ao livro não foi escrito: sem fonte aberta

### A08 · média · [verificável] · `06-testes-de-usabilidade-e-avaliacao-de-interface.md` › Antipadrões ("Cinco usuários bastam...") e Decisões (linha 1, "teste somativo com amostra maior")
- **Problema:** a correção do antipadrão manda "usar amostra para medição (da ordem de 20) com intervalo de confiança" para "estimar taxa de sucesso ou comparar dois designs". Com 20 participantes e 14 sucessos, o intervalo de 95% (Wald ajustado, o método do tópico 05) vai de ~48% a ~85%: margem de ±19 pontos. Para comparar dois designs entre grupos, 20 por grupo só detecta diferenças enormes: distinguir 70% de 85% de sucesso com 80% de poder pede ~120 participantes por grupo. A recomendação atual da fonte que o tópico usa (NN/g) é 40 participantes para estudo quantitativo, com margem de 15 pontos; a mesma fonte diz que 20 ou menos traz risco bem maior.
- **Consequência:** o time roda um "somativo" com 20 pessoas, compara 70% contra 80% e declara vencedor por ruído; ou reporta taxa de sucesso com margem de ±19 pontos como se fosse medição.
- **Correção:** "Para estimar uma taxa: ~40 participantes dão margem de ±15 pontos a 95%; ~20 dão ±20 pontos (só ordem de grandeza). Para comparar dois designs, calcular a amostra pela diferença que importa (regra do tópico 14: n por grupo ≈ 16·p(1−p)/δ²; 70% contra 85% pede ~120 por grupo) ou usar desenho pareado, em que cada participante usa os dois designs em ordem alternada." Replicar o número na linha 1 das Decisões.
- **Fonte:** https://www.nngroup.com/articles/summary-quant-sample-sizes/ (aberta): "we recommend 40 participants for quantitative studies", margem de 15% a 95%; 21 participantes dão margem de 20%; alerta para amostras de 20 ou menos. Contas refeitas.
- **Destino:** aplicado: 06 com ~40 participantes (±15 pontos), 20 como ordem de grandeza (14/20: 48% a 86%) e ~120 por grupo para 70% contra 85%, nas Decisões e nos Antipadrões

### A09 · média · [julgamento] · `06-testes-de-usabilidade-e-avaliacao-de-interface.md` › Regras, Decisões e Escopo (pasta inteira)
- **Problema:** o tópico que define como avaliar uma interface não trata de acessibilidade: nenhuma regra, decisão ou ponteiro. A pasta só cita o tema em três lugares laterais (08 regra 7, 25 e 27). O dono dos critérios é `arquitetura-de-clientes/19-acessibilidade.md` (WCAG 2.2), mas nada no 06 leva o leitor até lá, e a parte que cabe a este assunto (incluir participantes que usam tecnologia assistiva, rodar a tarefa só com teclado e com leitor de tela, tratar barreira de acesso como severidade 4) não existe em lugar nenhum.
- **Consequência:** uma interface passa por teste de usabilidade e avaliação heurística, sai "aprovada" e é inutilizável por teclado ou leitor de tela. No Brasil isso é descumprimento da Lei 13.146/2015 (art. 63); para quem vende na União Europeia, do European Accessibility Act, aplicável desde 28 de junho de 2025.
- **Correção:** acrescentar ao 06: regra "DEVE incluir na avaliação de interface uma passada de acessibilidade: tarefas críticas executadas só com teclado e com leitor de tela, e inspeção contra os critérios de `arquitetura-de-clientes/19`; verificação automática cobre só parte dos critérios e não substitui o teste com pessoas"; regra "DEVERIA incluir em cada ciclo de rodadas ao menos um participante que usa tecnologia assistiva (liga com a regra 7 do 08)"; linha de decisão "barreira que impede concluir a tarefa com tecnologia assistiva = severidade 4"; e ponteiro em Escopo para `arquitetura-de-clientes/19`.
- **Fonte:** não aberta nesta rodada (julgamento de lacuna); a existência e o conteúdo do tópico dono foram conferidos em `assuntos/arquitetura-de-clientes/19-acessibilidade.md`. A data de aplicação do European Accessibility Act é de conhecimento geral: conferir ao aplicar.
- **Destino:** aplicado: 06 com regras 22 e 23, linha de severidade 4, item de checklist e ponteiro para arquitetura-de-clientes/19; Lei 13.146/2015 e Diretiva (UE) 2019/882 abertas e citadas só em Referências

### A10 · baixa · [verificável] · `05-pesquisa-quantitativa-e-questionarios.md` › Conceitos (Margem de erro), Regra 9, Antipadrões ("NPS subiu de 31 para 34")
- **Problema:** o tópico manda "calcular o intervalo" do NPS e dimensionar o número de respostas, mas só dá fórmula para média e para proporção. O NPS é diferença de duas proporções da mesma amostra; a variância por resposta é p_prom + p_detr − (p_prom − p_detr)², maior que a de uma proporção. Também falta a conta que liga margem a número de respostas.
- **Consequência:** quem aplica a fórmula de proporção ao NPS subestima a margem; quem não tem a conta envia a pesquisa sem saber que diferença consegue enxergar.
- **Correção:** acrescentar: "NPS: erro-padrão = √((p_prom + p_detr − NPS²)/n), com NPS em fração. Exemplo: 50% promotores, 19% detratores, n = 400 → NPS 31 com margem de ±7,5 pontos; para distinguir 31 de 34 entre duas ondas são precisas ~5.000 respostas por onda. Respostas necessárias para uma proporção com margem e: n ≈ 1/e² (±5 pontos → ~400; ±7 pontos → ~200)". No exemplo, declarar que 200 respostas dão margem de ±7 pontos em proporções.
- **Fonte:** não se aplica (conta refeita).
- **Destino:** aplicado: 05 com erro-padrão do NPS, n ≈ 1/e² e margem do exemplo. Corrigida a conta da crítica: ~5.100 por onda dão margem de ±3 pontos (poder de 50%); 80% de poder pede ~10.400

### A11 · média · [julgamento] · `12-metricas-de-produto-e-decisoes-tecnicas.md` › Exemplo agnóstico, passo 3, e Conceitos ("Estimativa causal do efeito técnico")
- **Problema:** o exemplo converte "reduzir 300 ms do p75" em "3 × 0,5% = 1,5%" e afirma "linearidade assumida, validada pelos 2 níveis". Dois saltos sem base. (a) O experimento de lentidão soma +100 ms e +250 ms a todas as requisições: desloca a distribuição inteira. Uma otimização que baixa o p75 em 300 ms não baixa 300 ms para todo usuário (cache, por exemplo, ajuda muito alguns e nada outros); o efeito médio por usuário pode ser bem menor que 300 ms. (b) Os dois níveis validam a reta entre 0 e +250 ms de piora; a melhoria é de −300 ms, no sentido oposto e fora da faixa medida. A fonte fala em aproximação local em torno do ponto de operação.
- **Consequência:** a estimativa de valor do trabalho técnico sai inflada e com intervalo falsamente estreito; o time usa "limite inferior do intervalo" como se cobrisse o erro de modelo.
- **Correção:** no passo 3: "medir a redução média de latência por sessão que a mudança produz (não só o deslocamento do p75) e multiplicar por essa média; a extrapolação para −300 ms está fora da faixa testada (0 a +250 ms): tratar o resultado como hipótese e confirmar com a melhoria em A/B quando ela existir". Em Conceitos, acrescentar: "a sensibilidade medida vale para deslocamento uniforme e perto do ponto de operação".
- **Fonte:** https://blog.acolyer.org/2017/09/26/seven-rules-of-thumb-for-web-site-experimenters/ (citada pelo tópico; não reaberta nesta rodada).
- **Destino:** aplicado: 12 usa a redução média por sessão, declara a extrapolação fora da faixa e pede confirmação em A/B; meta do exemplo ajustada

### A12 · baixa · [julgamento] · `12-metricas-de-produto-e-decisoes-tecnicas.md` › Decisões ("Meta de produto é qualitativa") e Conceitos (Orçamento de desempenho)
- **Problema:** para converter "tela rápida" em limite, o tópico manda usar "pesquisa de usuário e dados de sensibilidade" e, sem dados, "começar com limite frouxo", sem dizer qual. Os pontos de partida existem na pasta vizinha (`arquitetura-de-clientes/17`: maior conteúdo visível até 2,5 s, resposta à interação até 200 ms, no percentil 75; `arquitetura-de-clientes/01`: ~100 ms parece imediato) e o tópico não aponta para ela: a lista de assuntos vizinhos cita observabilidade, escalabilidade, planejamento e custo.
- **Consequência:** "limite frouxo" vira número arbitrário, possivelmente em contradição com o orçamento que o cliente já segue.
- **Correção:** "Se não houver dados, começar pelos limiares de `arquitetura-de-clientes/17-performance-web.md` (percentil 75 em campo) e apertar conforme a sensibilidade medida"; incluir o ponteiro também na frase de escopo do conceito Orçamento de desempenho.
- **Fonte:** `assuntos/arquitetura-de-clientes/17-performance-web.md` e `01-fundamentos-de-arquitetura-de-clientes.md` (lidos por busca).
- **Destino:** aplicado: 12 aponta para arquitetura-de-clientes/17 nas Decisões e no conceito de orçamento, sem repetir os limiares

### A13 · baixa · [verificável] · `07-prototipacao-e-validacao-de-hipoteses.md` › Exemplo agnóstico, ficha T-014 × função `decidir`
- **Problema:** a ficha e o pseudocódigo que a "automatiza" divergem. A ficha tem dois mínimos de amostra: sucesso exige "≥ 300 visitantes qualificados" e o descarte inclui "< 150 visitantes ao fim do prazo". A função recebe um só `minimo_visitantes` e devolve "inconclusivo: amostra insuficiente" para qualquer valor abaixo dele. Com 120 visitantes a ficha manda descartar (canal não alcança o segmento) e a função devolve inconclusivo; com 200 visitantes e 10% de pagantes a ficha não define resultado.
- **Consequência:** o trecho apresentado como "evita reinterpretação" deixa justamente os casos de amostra curta abertos à interpretação.
- **Correção:** dar dois parâmetros à função: `se visitantes < minimo_alcance (150): retornar "descartar: canal não alcança o segmento"`; `se visitantes < minimo_amostra (300): retornar "inconclusivo: amostra insuficiente; repetir uma vez"`; o resto como está.
- **Fonte:** não se aplica (percurso do pseudocódigo).
- **Destino:** aplicado: 07 com dois mínimos na função e a faixa de 150 a 299 visitantes definida na ficha

### A14 · média · [verificável] · `08-operacao-de-pesquisa-e-gestao-de-achados.md` › Exemplo agnóstico, `retirarConsentimento`, e Regra 15
- **Problema:** a rotina de retirada descarta "dados brutos, evidencias e anotacoes ligadas ao participante no estudo" e para aí. Faltam três alcances que a pasta vizinha já corrigida exige. (a) Terceiros: o próprio registro `Consentimento` guarda `terceiros_processadores[]` (transcrição, plataforma de gravação), e a rotina não os notifica; `ciclo-de-vida-dos-dados/07`, regra 12, manda "comunicar a eliminação aos destinatários que receberam os dados [...], exigir confirmação e registrar a resposta". (b) Cópias derivadas: trechos de vídeo e citações já copiados para relatório, apresentação, canal de mensagens e backup (regra 3 do `02` e grafo de cópias do `07` do vizinho). (c) `Fato.observacao` é mantido e só marcado "sem evidencia": se a observação contém citação literal ou detalhe que identifica a pessoa, o dado pessoal continua no repositório.
- **Consequência:** o time registra a retirada como cumprida enquanto a gravação segue no fornecedor de transcrição e o clipe segue no relatório compartilhado: descumprimento do que foi prometido no termo (regra 11: "como pedir exclusão").
- **Correção:** completar a rotina: `para cada terceiro em consentimento.terceiros_processadores: pedir eliminacao e registrar confirmacao`; `para cada copia derivada (relatorio, apresentacao, clipe compartilhado): remover ou substituir por versao sem o participante`; `fatos: reescrever a observacao sem citacao literal nem identificador, ou eliminar o fato`; `backups: seguir ciclo-de-vida-dos-dados/07`. Acrescentar regra: "DEVE registrar, a cada cópia de evidência para fora do repositório (relatório, clipe, ferramenta de terceiro), o destino, para que a retirada alcance todas".
- **Fonte:** `assuntos/ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva.md`, regra 12 e exemplo (lidos nesta rodada).
- **Destino:** aplicado: 08 com pedido por sub-tarefas, terceiros com confirmação, cópias derivadas, reescrita de fato identificável e backups, alinhado a ciclo-de-vida-dos-dados/07; nova regra 27 e campo copias[]

### A15 · média · [julgamento] · `08-operacao-de-pesquisa-e-gestao-de-achados.md` › Decisões ("Teste A/B ou análise de uso rotineiro sem contato direto")
- **Problema:** "Aviso na política de uso; consentimento individual geralmente dispensável." A frase vem de um guia de prática norte-americano e vale para o consentimento de pesquisa (ética). O texto não separa isso da base legal de tratamento de dados: sob a LGPD todo tratamento precisa de uma das hipóteses do art. 7º (em geral legítimo interesse, que pede avaliação registrada e direito de oposição), e na União Europeia o identificador gravado no aparelho para análise de uso costuma exigir consentimento prévio. O tópico 19 trata a ética do experimento e manda a privacidade para outro assunto; nenhum dos dois diz isso.
- **Consequência:** o leitor conclui que basta uma linha nos termos de uso para instrumentar e experimentar, e a plataforma de experimentos nasce sem respeitar a recusa de rastreamento.
- **Correção:** "Consentimento de pesquisa (ética) geralmente dispensável; a base legal do tratamento continua obrigatória: registrar a hipótese legal usada, respeitar a recusa de rastreamento na atribuição e na coleta, e conferir a regra de identificadores no aparelho do mercado atendido. Ver `ciclo-de-vida-dos-dados` e `seguranca-por-design`." Replicar o ponteiro no gatilho de dados do tópico 19.
- **Fonte:** não aberta nesta rodada (julgamento); LGPD, art. 7º, citada em `ciclo-de-vida-dos-dados/01`.
- **Destino:** aplicado: 08 separa consentimento de pesquisa de base legal (LGPD aberta) e 19 replica o ponteiro no gatilho de dados. Sem afirmação sobre a regra europeia, por falta de fonte aberta

### A16 · média · [verificável] · `10-metricas-de-produto-e-arvore-de-metricas.md` › Exemplo agnóstico, "Árvore (identidade aproximada)"
- **Problema:** a árvore do exemplo não fecha com a métrica norte que ele mesmo define. N é "contas distintas com >= 1 reserva concluída na semana". (a) A entrada E2, "reservas concluídas por conta ativa na semana", não move N: uma conta com 1 ou com 5 reservas conta uma vez. (b) A "identidade" `N = base_ativavel * taxa_ativacao_7d * taxa_retorno_semanal` não é identidade nem aproximação: as contas ativas da semana são a soma de novas ativadas com antigas que voltaram, não um produto; e a fórmula não usa E2 nem E4, listadas logo abaixo como entradas. (c) E3 mede retorno em S+4, a fórmula fala em retorno semanal.
- **Consequência:** o exemplo ensina a montar uma árvore em que um time recebe uma entrada (frequência) que, por construção, não tem como mover a raiz, o que contraria as regras 3 e 4 e o conceito "decomposição por identidade aritmética". O time de E2 otimiza um número desligado da norte, ou infla reservas (o jogo que o próprio exemplo vigia em "Verificação de jogo").
- **Correção:** escolher uma das duas saídas. Manter N como contas e escrever a identidade real: `N(S) = novas_ativadas(S) + ativas(S-1) * retorno_semanal + reativadas(S)`, com entradas ativação (E1), retorno (E3, na mesma janela da fórmula) e sucesso (E4, que converte tentativa em conta ativa); E2 sai da árvore e vira métrica de profundidade. Ou trocar a norte para "reservas concluídas por semana" = contas ativas × reservas por conta ativa (E2), com contas ativas decompostas como acima.
- **Fonte:** não se aplica (conta refeita).
- **Destino:** aplicado: 10 mantém N em contas, com identidade estreantes + retidas + reativadas; E2 virou reativação, E3 usa S-1 para S e reservas por conta saiu da árvore

### A17 · média · [verificável] · `11-analise-de-comportamento-de-uso.md` › Exemplo agnóstico, consulta SQL de retenção ilimitada, e Regra 24
- **Problema:** a consulta filtra "células maduras" com `semana_coorte + k semanas + 7 dias <= current_date` e o texto afirma "células imaturas excluídas". Para retenção limitada isso basta. Para a ilimitada ("N ou depois"), que é a que a consulta calcula, não: a condição é `ultima_semana >= semana_coorte + k`, e a última semana com evento continua mudando enquanto o tempo passa. Uma coorte de 20 semanas atrás teve 16 semanas para "voltar na semana 4 ou depois"; uma coorte de 5 semanas atrás teve 1. A célula k = 4 da coorte recente está sempre abaixo da célula k = 4 da antiga, sem que nada tenha piorado.
- **Consequência:** a leitura vertical da tabela (regra de leitura "coortes comparadas no mesmo ponto do ciclo de vida") mostra piora contínua nas coortes novas. É o erro que a regra 24 quer evitar, embutido no exemplo que diz evitá-lo.
- **Correção:** fixar o horizonte de observação: contar como retido em k quem teve evento crítico entre a semana k e a semana k + H (H igual para todas as coortes, por exemplo 8 semanas), e considerar madura só a célula em que `semana_coorte + (k + H + 1) semanas <= current_date`. Na regra 24, acrescentar: "na retenção ilimitada, toda coorte é comparada com o mesmo horizonte de observação; sem isso, coortes recentes parecem piores".
- **Fonte:** não se aplica (percurso da consulta).
- **Destino:** aplicado: 11 com horizonte fixo de 8 semanas na consulta, na maturidade da célula e na regra 24 (simulado: coortes de mesmo comportamento passam a dar a mesma célula)

### A18 · média · [verificável] · `27-antipadroes-e-criterios-de-escolha-em-produto-e-processo.md` › Exemplo agnóstico, bloco `escolha`
- **Problema:** as contas do exemplo fecham (16 × 0,30 × 0,70 / 0,02² = 8.400 por grupo, 16.800 no total, 5,6 semanas a 3.000 visitas; 933 por grupo para 6 pp), mas a decisão que vem depois não. (a) O bloco só cobre "efeito esperado < 2 pp" e "efeito esperado >= 6 pp"; um efeito esperado de 2 a 6 pp, que é a faixa do próprio efeito mínimo relevante declarado (+2 pp), cai fora dos dois ramos. (b) No ramo sem teste controlado, o critério escrito é "lançar se conclusão sobe", medido por comparação antes e depois num lançamento a 20% (600 visitas por semana). Com base de 30%, o erro padrão de uma semana é 1,9 pp; "subiu" ou "caiu" de uma semana para outra é ruído na maioria das vezes. O mesmo vale para a proteção "não cai além de 1 pp".
- **Consequência:** o leitor aprende a recusar o teste por falta de poder e, em seguida, a decidir por uma leitura com menos poder ainda. É o "teatro de experimentação" que o próprio tópico cataloga, e contradiz a regra 5 do tópico e a regra 16 do tópico 18 (declarar a premissa de identificação).
- **Correção:** completar os ramos (2 a 6 pp: testar se o prazo calculado for aceitável; senão, tratar como o primeiro ramo). No ramo sem teste, trocar o critério por um que o dado sustenta: "lançar se as 5 sessões não mostram bloqueio e a proteção não mostra queda grande (acima de 2 erros padrão do histórico semanal); o ganho de conversão fica declarado como não medido". Registrar que a comparação antes e depois só detecta efeitos grandes.
- **Fonte:** não se aplica (conta refeita).
- **Destino:** aplicado: 27 decide pela duração que cabe no prazo, cobre todos os efeitos e, sem teste, declara o ganho como não medido

### A19 · baixa · [verificável] · `21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md` › Exemplo agnóstico, `aceitar_expedicao` e `proximo_trabalho`
- **Problema:** em `aceitar_expedicao`, os dois primeiros `se` não encerram a função. Um item que não satisfaz o critério é reclassificado e, na sequência, tem a violação registrada e é iniciado como expedição; o mesmo ocorre quando o teto de expedições já foi atingido ("não aceitar mais uma", seguido de `iniciar item`). Em `proximo_trabalho`, o limite só é conferido no estado inicial: nada impede mover um item de `analise` para `construcao` com `construcao` já em 5, embora a política declare limite por estado.
- **Consequência:** seguido ao pé da letra, o pseudocódigo aceita toda expedição e deixa os limites por estado sem efeito, o oposto das regras 3, 7 e 8.
- **Correção:** `se nao satisfaz criterio: reclassificar; retornar` e `se expedicoes_ativas >= teto: negociar qual sai; retornar ate liberar`. Em `proximo_trabalho`, condicionar todo avanço a `wip(estado_destino) < limite_wip[estado_destino]`.
- **Fonte:** não se aplica (percurso do pseudocódigo).
- **Destino:** aplicado: 21 com retorno nos dois desvios da expedição e limite conferido em todo avanço de estado

### A20 · baixa · [verificável] · `26-retrospectivas-e-melhoria-continua.md` › Exemplo agnóstico, experimento 1 da condição-alvo
- **Problema:** o experimento modelo é "limite de itens em andamento por pessoa = 2". O tópico 21, regra 19, manda EVITAR limite por pessoa que vira cota de tarefas e preferir limite por estado ou global, porque o limite individual incentiva paralelismo e esconde filas entre pessoas (embora a definição de limite de WIP do mesmo tópico admita o limite por pessoa).
- **Consequência:** há tensão entre os dois tópicos: o exemplo do 26 usa, sem ressalva, a forma de limite que o 21 desaconselha como padrão.
- **Correção:** trocar o experimento por "limite de itens em andamento no estado de construção = N" ou "limite global do fluxo = N", com ponteiro para o tópico 21.
- **Fonte:** não se aplica (tensão interna).
- **Destino:** aplicado: 26 usa limite por estado, com ponteiro para o 21

### A21 · baixa · [julgamento] · `16-infraestrutura-de-experimentacao.md` › Regra 3
- **Problema:** a regra diz "DEVE usar hash não criptográfico de 64 bits ou mais com boa difusão". O tópico 16 não cita fonte para a exigência de ser não criptográfico. O artigo de Kohavi, Henne e Sommerfield (KDD 2007), cujo URL está na bibliografia do tópico 14, relata que, entre os hashes testados na época, só o MD5, que é criptográfico, não gerou correlação entre experimentos. O resultado é de 2007 e não condena os hashes não criptográficos atuais; mostra apenas que a propriedade exigida pela regra não é a que garante a independência.
- **Consequência:** a obrigação recai sobre a propriedade errada. O que importa é passar nos testes de uniformidade e de independência entre experimentos; um time que já usa um hash criptográfico truncado (prática comum e aprovada na fonte) ficaria fora da regra, e outro que escolhe um hash rápido qualquer ficaria dentro dela sem testar.
- **Correção:** "DEVE usar hash de boa difusão (criptográfico truncado ou não criptográfico de 64 bits ou mais), com especificação idêntica em todos os serviços, e validar uniformidade e independência entre experimentos antes de adotar". O custo de CPU entra como critério de escolha, não como obrigação.
- **Fonte:** https://exp-platform.com/Documents/GuideControlledExperiments.pdf (seção sobre hash e partição: "only the cryptographic hash function MD5 generated no correlations between experiments").
- **Destino:** aplicado: regra 3 do 16 exige difusão e validação de independência, não hash não criptográfico; fonte de 2007 citada

### A22 · baixa · [verificável] · `16-infraestrutura-de-experimentacao.md` › Regra 1 e Antipadrões, contra `entrega-continua/07-feature-flags.md` regra 22
- **Problema:** o tópico 16 obriga atribuição sem estado ("DEVE derivar a variante por função determinística [...] sem consultar estado por unidade") e lista "atribuição consulta tabela central" como antipadrão, com tabela "apenas para exceções e auditoria". O tópico vizinho, já corrigido, recomenda na regra 22 atribuição persistida (registro usuário, flag, variante) "quando a decisão não puder mudar nem sob alteração de regra, por exemplo em experimentos longos".
- **Consequência:** para o mesmo caso (experimento longo, grupo de retenção de meses), um assunto manda persistir e o outro proíbe. O leitor que segue o 16 perde a atribuição de um grupo de retenção quando alguém altera faixas ou sal.
- **Correção:** na regra 1 do 16, trocar "sem consultar estado por unidade" por "sem estado por padrão; persistir a atribuição quando ela não pode mudar sob alteração de configuração (experimento longo, grupo de retenção), como em `entrega-continua/07`". No antipadrão, restringir a "consulta a tabela central em toda requisição, sem cache nem valor padrão".
- **Fonte:** não se aplica (contradição entre assuntos).
- **Destino:** aplicado: regra 1 e antipadrão do 16 alinhados à regra 22 de entrega-continua/07

### A23 · baixa · [verificável] · `INDICE.md` › fronteiras com `erros-e-validacao` e `testes-e-qualidade`
- **Problema:** dois vizinhos apontam para este assunto, ou para fora dele, de modo que não fecha. `erros-e-validacao/19-mensagens-de-erro-por-audiencia.md` (linha 33) remete o "desenho visual do erro na interface" a `produto-ux-e-processo`, mas nenhum dos 27 tópicos trata de mensagens ou estados de erro na interface. `testes-e-qualidade/03` (linha 10) diz que a definição de pronto pertence a `decisoes-e-documentacao`, quando o dono é o tópico 25 deste assunto (`construcao-do-zero/09` aponta corretamente para ele).
- **Consequência:** quem segue o ponteiro de `erros-e-validacao` não encontra o conteúdo; quem segue o de `testes-e-qualidade` cai no assunto errado.
- **Correção:** no INDICE deste assunto, declarar que desenho de mensagens e estados de erro na interface não é coberto aqui (ou criar o tópico; ver Temas ausentes). Corrigir os dois ponteiros nos vizinhos: `erros-e-validacao/19` deve apontar para `arquitetura-de-clientes` (formulários) ou marcar o tema como não coberto; `testes-e-qualidade/03` deve apontar para `produto-ux-e-processo/25`.
- **Fonte:** não se aplica (ponteiros conferidos nos arquivos).
- **Destino:** aplicado em parte: INDICE declara o tema fora do escopo e aponta para arquitetura-de-clientes/09, 14 e 19; falta em erros-e-validacao/19-mensagens-de-erro-por-audiencia.md (linha 33): trocar o ponteiro do desenho visual do erro por arquitetura-de-clientes/09 e 14; falta em testes-e-qualidade/03 (linha 10): apontar a definição de pronto para produto-ux-e-processo/25

## Conferência factual

| # | Afirmação | Tópico | URL aberta | Resultado |
|---|---|---|---|---|
| 1 | n ≈ 16σ²/δ² por variante (80% de poder, 5%); 10.000 por variante para 2 pp sobre 50% | 14, 27 | https://www.evanmiller.org/how-not-to-run-an-ab-test.html | sustenta (fórmula na fonte; contas refeitas) |
| 2 | Espiar a cada observação leva a cerca de 26% de falsos positivos com α nominal de 5% | 15 | https://www.evanmiller.org/how-not-to-run-an-ab-test.html | sustenta (é o pior caso da fonte: teste a cada observação até 150) |
| 3 | Regra sequencial simples: parar quando a diferença passa de 2√N | 15 | https://www.evanmiller.org/sequential-ab-testing.html | sustenta em parte (N é o total de conversões; 2√N é unilateral, 2,25√N bilateral) → A02 |
| 4 | Referência "guia de 2009" com 16σ²/δ² e fator 2,8 | 14, INDICE | https://exp-platform.com/Documents/GuideControlledExperiments.pdf | não sustenta (o URL é o artigo do KDD 2007; traz (4rσ/Δ)² e o fator 25 para divisão 99/1, não as duas afirmações) → A04 |
| 5 | Hash deve ser não criptográfico | 16 | https://exp-platform.com/Documents/GuideControlledExperiments.pdf | sustenta em parte (a regra não cita fonte; no artigo de 2007 só o MD5, criptográfico, passou nos testes de independência) → A21 |
| 6 | SRM: teste qui-quadrado com limiar 0,0005; cerca de 6% dos testes têm SRM | 16 | https://www.microsoft.com/en-us/research/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/ | sustenta (os tópicos 17 e 19 usam 0,001 → A07) |
| 7 | Em mercado de dois lados, randomizar o lado abundante | 18 | https://arxiv.org/abs/2002.05670 e https://arxiv.org/abs/2104.12222 | não sustenta (a fonte indica randomizar o lado escasso) → A05 |
| 8 | Viés "acima de 100%" em mercados de dois lados | 18 | https://arxiv.org/abs/2104.12222 | não abriu o trecho; não confirmado (registrado em A05, não como erro) |
| 9 | Cerca de 20 participantes bastam para medir em teste de usabilidade | 06 | https://www.nngroup.com/articles/summary-quant-sample-sizes/ | sustenta em parte (a fonte recomenda 40; 20 dá margem de cerca de 20%) → A08 |
| 10 | Kanban Guide de maio de 2025: quatro medidas de fluxo, SLE com período e probabilidade, exemplo "85% em 8 dias" | 21, 22, 25 | https://kanbanguides.org/english/ | sustenta (o guia não cita a lei de Little; o tópico a atribui a Vacanti, não ao guia) |
| 11 | Scrum Guide: três pilares, Sprint de até um mês, reunião diária de 15 minutos, revisão como sessão de trabalho, item fora da definição de pronto volta ao backlog, padrão organizacional como piso | 20, 23, 25 | https://scrumguides.org/scrum-guide.html | sustenta (versão de novembro de 2020, ainda a vigente) |
| 12 | Eficiência de fluxo de 5 a 15% em trabalho de conhecimento | 21 | nenhuma | não abriu (o tópico cita Modig e Åhlström como não aberto; número não confirmado, não tratado como erro) |
| 13 | Cada 100 ms de latência custa de 0,2% a 1% de consultas ou receita | 12 | nenhuma | não abriu (o próprio tópico declara o PDF do experimento ilegível e usa fonte secundária; não confirmado, não tratado como erro) |
| 14 | Cinco usuários encontram cerca de 85% dos problemas com p = 0,31 | 06 | nenhuma | não abriu (conta 1 − 0,69⁵ = 0,84 refeita e correta; atribuição não conferida) |
| 15 | Pontuação SUS média de 68 | 05 | nenhuma | não abriu |

Itens que o pedido destacou e que não geraram linha: a pasta não cita versão de WCAG, norma nem lei de acessibilidade, nem os limites clássicos de tempo de resposta percebido (0,1 s, 1 s, 10 s), nem limiares de Core Web Vitals (busca por WCAG, ABNT, NBR, 13.146, EN 301 549, LCP, INP, CLS e "1 segundo" sem ocorrência). Não há, portanto, afirmação a conferir; a ausência está registrada como lacuna em A09 e A12. As duas referências legais sugeridas na correção de A09 (Lei 13.146/2015, art. 63, e a data de aplicação do European Accessibility Act) não foram abertas e seguem marcadas "conferir ao aplicar".

## Cobertura

Corpo e listas de verificação de todos os tópicos foram lidos. Nos tópicos 03 a 11, 13 e 20 a 27 a leitura cortou as linhas entre 700 e 1.500 caracteres; a conferência posterior mostrou que só uma linha de corpo foi cortada (tópico 20, linha 14, lida depois). O fim das linhas longas da seção Referências desses tópicos não foi lido.

| Tópico | Lido por inteiro | Achados |
|---|---|---|
| INDICE | sim | A04, A23 |
| 01 | sim | sem achados |
| 02 | sim | sem achados |
| 03 | sim (fim de referências longas não lido) | sem achados |
| 04 | sim (fim de referências longas não lido) | sem achados |
| 05 | sim | A10 |
| 06 | sim | A08, A09 |
| 07 | sim (fim de referências longas não lido) | A13 |
| 08 | sim (fim de referências longas não lido) | A14, A15 |
| 09 | sim (fim de referências longas não lido) | sem achados |
| 10 | sim (fim de referências longas não lido) | A16 |
| 11 | sim (fim de referências longas não lido) | A17 |
| 12 | sim | A11, A12 |
| 13 | sim (fim de referências longas não lido) | sem achados |
| 14 | sim | A01, A04, A07 |
| 15 | sim | A02 |
| 16 | sim | A03, A07, A21, A22 |
| 17 | sim | A07 |
| 18 | sim | A05 |
| 19 | sim | A06, A07 |
| 20 | sim (fim de referências longas não lido) | sem achados |
| 21 | sim (fim de referências longas não lido) | A19 |
| 22 | sim (fim de referências longas não lido) | sem achados |
| 23 | sim (fim de referências longas não lido) | sem achados |
| 24 | sim (fim de referências longas não lido) | sem achados |
| 25 | sim (fim de referências longas não lido) | sem achados |
| 26 | sim (fim de referências longas não lido) | A20 |
| 27 | sim (fim de referências longas não lido) | A18 |

Vizinhos conferidos por busca dirigida, não por leitura integral: `entrega-continua/07` e `09` (dispersão determinística com sal, rampa monotônica e 16p(1−p)/d² para canário coerentes com 14 e 16; atribuição persistida em tensão com o 16, ver A22), `planejamento-e-requisitos/17` e `18` (simulação e custo do atraso existem onde os tópicos 21 e 22 apontam), `arquitetura-de-clientes/17` e `19` (limiares de experiência web e WCAG ficam lá; ver A09 e A12), `ciclo-de-vida-dos-dados/07` (ver A14). `testes-e-qualidade`, `erros-e-validacao` e `construcao-do-zero` (busca por experimento, definição de pronto, entrevista, WIP, retrospectiva e ponteiros para este assunto: sem contradição de conteúdo; dois ponteiros quebrados, ver A23).

## Temas ausentes do Atlas

Busca feita em `assuntos/` antes de listar.

- **Avaliação de acessibilidade com usuários e com tecnologia assistiva dentro da pesquisa de UX.** `arquitetura-de-clientes/19` cobre a construção acessível; nenhum tópico trata de recrutar participantes com deficiência nem de incluir leitor de tela e navegação por teclado nos testes de usabilidade (ver A09).
- **Redação de interface (texto de botões, mensagens, estados vazios).** Nenhuma ocorrência em `assuntos/`; `erros-e-validacao/19` cobre o conteúdo das mensagens de erro e remete o desenho na interface a este assunto, que não o trata (ver A23).
- **Dimensionamento de amostra para pesquisa atitudinal recorrente (NPS, satisfação por onda).** O tópico 05 dá margem de erro de proporção, mas não a de NPS nem a comparação entre ondas (ver A10).
- **Base legal de experimentos.** `componentes-comuns-de-produto/17` cobre consentimento na coleta de eventos de uso; nenhum tópico diz o que isso implica para a atribuição de variantes e para a amostra de um experimento (quem recusou a coleta entra no teste? com que viés?). Lacuna parcial (ver A15).

## Veredito

O assunto é sólido na parte de processo (20 a 26): fatos de Scrum e Kanban conferem com os guias vigentes, as contas de filas e de Little fecham, e as fronteiras com os vizinhos estão bem apontadas. Os problemas se concentram nos exemplos da parte de experimentação e métricas, onde a regra está certa e o exemplo a desmente.

Três problemas principais:

1. **A01 (alta):** o exemplo de decisão do tópico 14 tem um ramo "descartar" inalcançável com a amostra que ele mesmo calcula e lança com 50% de chance quando o efeito real é igual ao mínimo detectável.
2. **A05 (alta):** o tópico 18 manda randomizar o lado abundante em mercados de dois lados; as fontes citadas dizem o lado escasso. A regra invertida maximiza o viés que pretende reduzir.
3. **Exemplos que contradizem as regras do próprio tópico (A06, A16, A17, A18):** espiada sem correção no 19, árvore de métricas que não fecha no 10, retenção ilimitada sem horizonte fixo no 11 e decisão por antes e depois sem poder no 27.

Sem tópico desatualizado em relação a 2026-12-25 entre os fatos conferidos.
