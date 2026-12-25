---
assunto: produto-ux-e-processo
topico: validade-e-armadilhas-de-experimentos
resumo: "Ameaças que tornam o resultado de um experimento controlado enganoso mesmo com estatística correta: novidade e primazia, interferência, vazamento, filtro pós-atribuição, efeitos de longo prazo, maldição do vencedor e a Lei de Twyman."
quando_ler: "ao desenhar, ler ou decidir com base em um experimento A/B, e antes de acreditar em qualquer resultado muito bom, muito ruim ou que vá ser extrapolado para o lançamento"
relacionados: [produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/15-analise-estatistica-de-experimentos, produto-ux-e-processo/16-infraestrutura-de-experimentacao, produto-ux-e-processo/18-alternativas-ao-teste-a-b-classico, produto-ux-e-processo/19-programa-de-experimentacao-governanca-e-etica, produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas, produto-ux-e-processo/12-metricas-de-produto-e-decisoes-tecnicas]
---
# Validade e armadilhas de experimentos

Este tópico trata de ameaças à validade que sobrevivem a uma análise estatística correta. Cálculo de p-valor, poder, correção de múltiplos testes e variância estão em [15-analise-estatistica-de-experimentos](./15-analise-estatistica-de-experimentos.md). Causas de infraestrutura de desbalanceamento de amostra (atribuição, registro de exposição, perda de telemetria) estão em [16-infraestrutura-de-experimentacao](./16-infraestrutura-de-experimentacao.md). Desenhos alternativos para contornar interferência (agrupamento, alternância no tempo, experimentos de mercado) estão em [18-alternativas-ao-teste-a-b-classico](./18-alternativas-ao-teste-a-b-classico.md). O desenho básico está em [14-fundamentos-de-experimentacao-e-testes-a-b](./14-fundamentos-de-experimentacao-e-testes-a-b.md).

## Conceitos

**Validade interna** é a garantia de que a diferença medida entre as variantes foi causada pelo tratamento. **Validade externa** é a garantia de que essa diferença vale fora do experimento: para toda a população, depois do lançamento, em outros períodos e em outros contextos. Um teste pode ser estatisticamente impecável e ainda assim falhar em qualquer das duas.

**Pressuposto de unidades independentes (SUTVA).** O resultado de uma unidade depende só da variante atribuída a ela, não da atribuição das outras. Quando isso falha há **interferência** (também chamada vazamento ou transbordamento). Dois mecanismos principais: por **rede** (unidades conectadas, como contatos de uma rede social, influenciam-se) e por **recurso compartilhado** (unidades competem por estoque, motoristas, espaço de anúncio, capacidade de servidor ou orçamento). Um terceiro caso é o tratamento defeituoso que derruba o sistema inteiro e afeta controle e tratamento.

**Efeito de novidade** é um efeito inicial inflado porque a mudança é nova e chama atenção; decai com o tempo. **Efeito de primazia** (ou de aprendizado) é o oposto: o efeito começa pequeno e cresce porque usuários aprendem a usar a mudança ou um modelo de recomendação acumula dados sobre eles. Ambos fazem o efeito de curto prazo diferir do efeito em regime estável.

**Efeito de curto prazo × longo prazo.** O impacto de longo prazo é o que ocorreria se o tratamento ficasse ativo indefinidamente. Difere do medido em dias ou semanas por aprendizado do usuário (por exemplo, cegueira a anúncios quando a qualidade cai, ou "visão" quando melhora), reação de terceiros (anunciantes, vendedores) e saturação de recursos finitos.

**Viés de seleção por filtro pós-atribuição.** Restringir a análise a usuários que satisfazem uma condição definida depois da atribuição (viram um módulo, clicaram, completaram uma etapa) só é válido se a própria condição não for afetada pelo tratamento. Se for, as populações comparadas deixam de ser comparáveis e o resultado pode inverter (paradoxo de Simpson).

**Incompatibilidade de proporção de amostra (SRM).** A razão observada de unidades entre variantes difere significativamente da planejada. Invalida o experimento inteiro: o resultado não pode ser interpretado até a causa ser achada. Existe também a versão por métrica, em que o conjunto de observações sobre o qual a métrica é calculada difere entre variantes (por exemplo, o tratamento muda quantas páginas são carregadas, então a média de tempo de carregamento compara conjuntos diferentes).

**Regressão à média.** Unidades ou segmentos selecionados por terem valor extremo em um período tendem a ter valor menos extremo no seguinte, sem causa. Experimentos disparados por valores extremos, sem controle concorrente, confundem isso com efeito.

**Maldição do vencedor.** Quando se escolhe, entre muitos experimentos ou variantes, aqueles com maior efeito estimado, o efeito estimado dos escolhidos é em média superestimado, porque ruído favorável contribuiu para a seleção. O viés cresce com a variabilidade da estimativa e com a rigidez do limiar de decisão, e é maior com baixo poder estatístico. Explica por que o ganho medido tende a encolher após o lançamento.

**Lei de Twyman.** "Qualquer número que pareça interessante ou diferente costuma estar errado." Em experimentação: como resultados extraordinários são raros, a probabilidade a priori de um efeito enorme ser real é muito pequena frente à de ser erro de instrumentação, de atribuição ou de análise. Resultado bom demais merece mais investigação, não menos. Exemplo de ordem de grandeza: se os efeitos típicos sobre uma métrica principal têm desvio padrão de 0,25% e um teste mostra +2,0%, o valor está a cerca de oito desvios da média, e o prior contra ele é esmagador mesmo com significância estatística.

**Falsos positivos de dois tipos.** (1) Esperados pela estatística: com milhares de experimentos e limiar de 5%, centenas de "vitórias" são acaso, e piora com muitas métricas. (2) Causados por desenho ruim, anomalia de dados ou bug. O segundo tipo é a causa mais comum de resultados espetaculares.

## Regras

1. **DEVE** rodar, antes de interpretar qualquer métrica, um conjunto fixo de verificações de confiabilidade: teste de SRM no total e em cada segmento analisado, verificação de que a proporção atribuída foi estável durante o experimento, taxa de perda de telemetria por variante, contagem de valores afetados por tratamento de outliers por variante e métricas de qualidade de dados. Porque: resultado de experimento com SRM não é confiável e a análise de efeito sobre ele é inútil.
2. **DEVE** tratar SRM como invalidação do experimento (limiares de bloqueio e de alerta na regra 48 de [16](./16-infraestrutura-de-experimentacao.md)) e investigar a causa antes de qualquer decisão. NÃO **DEVE** "corrigir" por reponderação. Porque: a causa do desbalanceamento costuma estar correlacionada com o resultado.
3. **DEVE** tratar resultado exageradamente favorável como suspeito: investigar instrumentação, atribuição, duplicação de eventos, perda de rastreamento e mudança no conjunto de observações antes de comemorar. Considere alertas automáticos para movimentos grandes em qualquer direção, com desligamento automático. Porque: a Lei de Twyman; o impacto de um erro de medição é igual ao de um efeito real na decisão.
4. **DEVE** replicar resultados surpreendentes ou apenas marginalmente significativos antes de lançar. Combine as evidências por meta-análise. Porque: com prior baixo de que a ideia funcione, p próximo de 0,05 ainda deixa a probabilidade de efeito real baixa.
5. **DEVE** executar o experimento por pelo menos um ciclo semanal completo e, preferencialmente, duas semanas, e analisar o efeito por dia de exposição. Porque: o comportamento varia por dia da semana e o efeito de novidade ou primazia só aparece na série temporal.
6. **DEVE** definir o período e a unidade de análise antes de começar (população disparada, métrica principal, janela) e não decidir parar quando o resultado "parece bom". Porque: parar por espiada sem correção infla falsos positivos (detalhe em [15](./15-analise-estatistica-de-experimentos.md)).
7. **DEVE** analisar a população **disparada** (usuários que de fato passaram pelo ponto em que as variantes diferem) com o filtro definido por evento que ocorre igual nas duas variantes, e **DEVE** registrar a condição de disparo nas duas variantes. Porque: assim a análise reduz ruído sem criar populações não comparáveis.
8. **DEVE** testar SRM dentro de cada segmento antes de interpretá-lo, e descartar o segmento se a condição que o define for afetada pelo tratamento. Porque: segmento definido por comportamento pós-atribuição pode produzir efeito positivo em todos os grupos e efeito nulo no total (paradoxo de Simpson).
9. **DEVE** corrigir para múltiplas comparações ao procurar efeitos em subgrupos, e rotular análise de subgrupos não planejada como exploratória, que gera hipótese a testar. Porque: dividir recursivamente até achar significância produz falso positivo (1 em 20 segmentos independentes com limiar de 5%).
10. **DEVE** declarar explicitamente o pressuposto de independência entre unidades antes de randomizar por usuário, e avaliar se há rede, recurso compartilhado ou conteúdo compartilhado entre unidades. Se houver, **DEVE** estimar o viés (comparação entre randomização individual e por grupo de unidades conectadas) ou usar um desenho que contenha a interferência. Porque: o viés pode mudar a magnitude e até o sinal da decisão.
11. **DEVERIA** acompanhar o efeito ao longo do tempo (por dia ou por visita) e separar a primeira exposição das subsequentes quando houver suspeita de novidade. Porque: um efeito concentrado na primeira visita indica que não dura.
12. **DEVERIA** fazer aquecimento do sistema (pré-treinar com dados do usuário) antes de testar mudanças que dependem de aprendizado acumulado. Porque: reduz o efeito de primazia e aproxima o resultado do regime estável.
13. **DEVERIA** estimar efeitos de longo prazo com métodos próprios (grupo de pós-período, redistribuição aleatória diária de usuários para medir aprendizado acumulado, experimentos de longa duração com grupo de retenção) quando a mudança afeta a confiança ou o hábito do usuário. Porque: o efeito de curto prazo pode ter sinal oposto ao de longo prazo.
14. **DEVERIA** otimizar um critério de avaliação global orientado a longo prazo, cujos componentes sejam preditores de longo prazo validados (por exemplo, qualidade percebida pelo usuário), e não a receita ou o clique imediato. Porque: métricas de curto prazo podem premiar mudanças que erodem o valor futuro.
15. **DEVERIA** aplicar encolhimento (estimador bayesiano empírico ou validação cruzada em que um conjunto escolhe e outro estima) às estimativas de experimentos vencedores antes de usá-las em projeção de ganho ou planejamento. Porque: corrige a maldição do vencedor.
16. **DEVERIA** registrar, para cada lançamento, o efeito previsto e o efeito realizado depois do lançamento, e calibrar a expectativa a partir desse histórico. Porque: sem isso o encolhimento sistemático não é percebido.
17. **DEVERIA** decompor métricas de razão em numerador e denominador e checar se o conjunto de observações do denominador difere entre variantes. Porque: média de razões por usuário pode se mover por mudança de comportamento no denominador, não por melhoria do numerador.
18. **DEVERIA** monitorar métricas de proteção (satisfação, retenção, latência, erros) junto com a métrica de sucesso e exigir que o ganho em métrica de clique ou navegação se reflita nelas. Porque: ganho de clique sem ganho de valor costuma ser confusão do usuário, falha de rastreamento ou efeito de novidade.
19. **DEVERIA** tratar replicação de resultados de terceiros (estudos de caso públicos, cor de botão, texto de chamada) como hipótese, não como prova. Porque: o resultado depende de domínio, público e qualidade do experimento original.
20. **EVITAR** métricas substitutas sem validar a relação causal entre elas e o objetivo real (por exemplo, "cliques em links de compra" no lugar de compras). Porque: o tratamento pode alterar a taxa de conversão do clique e inverter o sinal.
21. **EVITAR** filtros de robôs ou de valores extremos que dependam do comportamento afetado pelo tratamento, a menos que o efeito do filtro seja medido por variante. Porque: usuários reais muito engajados pelo tratamento podem ser descartados como robôs, gerando SRM e queda aparente.
22. **EVITAR** mudar a proporção de tráfego durante o experimento e comparar totais agregados. Porque: agregar períodos com proporções diferentes causa paradoxo de Simpson; analise por período ou mantenha a proporção estável.
23. **EVITAR** extrapolar linearmente o efeito medido (por exemplo, multiplicar o ganho por 100% do tráfego ou somar ganhos de vários experimentos). Porque: efeitos se sobrepõem, saturam e sofrem encolhimento.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| SRM detectado no experimento | Invalide a leitura, ache a causa (atribuição, filtros, perda de dados, bots, redirecionamento), corrija e reexecute | Prossiga com a análise normal |
| SRM detectado só em um segmento | Descarte esse segmento (e os demais do mesmo particionamento) | Analise o segmento normalmente |
| Efeito extraordinário (muito acima da distribuição histórica) | Aplique Twyman: audite instrumentação e atribuição, replique antes de agir | Siga o fluxo normal de decisão |
| Efeito concentrado nos primeiros dias ou na primeira exposição | Suspeite de novidade; estenda a duração e analise só dias posteriores ou visitas posteriores | Use a média do período |
| Efeito cresce com o tempo | Suspeite de primazia ou aprendizado; estenda ou aqueça o sistema | Use a média do período |
| O recurso testado é finito (pool de recomendações, estoque, capacidade) | Espere saturação; meça o regime estável e use o desenho de longa duração | Teste curto basta |
| Unidades interagem por rede, ou competem por recurso compartilhado | Estime o viés comparando randomização individual com randomização por grupos de unidades conectadas; escolha desenho com contenção (ver [18](./18-alternativas-ao-teste-a-b-classico.md)) | Randomização por usuário é válida |
| A mudança afeta confiança, hábito ou qualidade percebida | Meça efeito de longo prazo com método próprio e métrica preditiva validada | Efeito de curto prazo é um bom proxy |
| Você pretende projetar o ganho do conjunto de vitórias | Aplique encolhimento e compare com ganho realizado histórico | Use a estimativa direta com ressalva de otimismo |
| A população analisada é filtrada por evento pós-atribuição | Verifique SRM nessa população e que o filtro vale igualmente nas duas variantes | Analise todos os atribuídos (intenção de tratar) |
| O resultado de curto prazo diverge do de longo prazo em teste anterior | Priorize o critério de longo prazo na decisão | Use a métrica de curto prazo |
| O resultado é só marginalmente significativo e a ideia tinha baixa chance a priori | Replique antes de lançar | Lance se o custo de erro é baixo e reversível |

> Nota (posição minoritária): a literatura dominante afirma que efeitos de novidade e de primazia são incomuns na maioria dos experimentos e aparecem sobretudo em sistemas de recomendação ou quando o tratamento consome um recurso finito; defende duas semanas de duração como proteção. Pesquisadores de longo prazo em publicidade defendem que o aprendizado do usuário, que se acumula por meses, é um efeito sistemático relevante e que dois semanas não o capturam. Adote a posição dominante como padrão e o desenho de longo prazo quando a mudança altera a confiança ou a qualidade percebida.

> Nota (posição minoritária): alguns praticantes afirmam que um efeito "bom demais" ainda deve ser lançado se replicado; a posição dominante é replicar e auditar antes, e não vê conflito: a replicação é o próprio método de Twyman.

## Checklist

**Ao planejar**

- [ ] Hipótese, população disparada, métrica principal, métricas de proteção e critério de decisão definidos antes do início.
- [ ] Duração mínima de um ciclo semanal completo, preferencialmente duas semanas; sazonalidade e eventos conhecidos (feriados, campanhas) verificados.
- [ ] Avaliado se existe interferência por rede ou recurso compartilhado; desenho de contenção escolhido quando existir.
- [ ] Sistemas com aprendizado acumulado: plano de aquecimento ou duração suficiente para o regime estável.
- [ ] Mudanças com efeito de confiança ou hábito: plano de medição de longo prazo e métrica preditiva.
- [ ] Verificações de confiabilidade (SRM, perda de telemetria, filtros) automatizadas e bloqueantes.
- [ ] Alertas de "bom demais para ser verdade" e desligamento automático configurados.
- [ ] Proporção de tráfego mantida estável; rampa de lançamento com análise por período.
- [ ] Lista de segmentos planejados; o resto é exploratório.

**Ao revisar**

- [ ] SRM testado no total e em cada segmento analisado; sem alarme ou causa explicada.
- [ ] Condições de filtro pós-atribuição verificadas como independentes do tratamento.
- [ ] Efeito analisado por dia e por visita; sem tendência de queda ou alta marcada, ou tendência explicada.
- [ ] Resultado extraordinário auditado e replicado.
- [ ] Métricas de razão decompostas; denominador comparável.
- [ ] Ganho de clique ou navegação confirmado em métricas de proteção e de valor.
- [ ] Análise de subgrupo corrigida para múltiplas comparações e rotulada como exploratória.
- [ ] Estimativa de ganho encolhida antes de entrar em projeção; efeito realizado pós-lançamento será comparado.
- [ ] Limites de validade externa registrados (população, período, plataforma, versão).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Ninguém olha SRM; teste de proporção não existe no relatório | Automatize SRM como pré-requisito de exibição do resultado |
| Comemoração imediata de +X% enorme na métrica principal | Aplique Twyman: audite, replique, só então comunique |
| Ganho de cliques sem ganho em retenção ou conversão | Suspeite de confusão, novidade ou falha de rastreamento; analise por dia |
| Efeito forte no primeiro dia e plano no resto | Reporte o efeito do regime estável e não a média do período |
| Análise só de quem "viu o módulo" ou "completou o passo" | Analise todos os atribuídos ou verifique SRM e independência da condição |
| Segmentação recursiva até aparecer significância | Pré-registre segmentos; corrija múltiplas comparações; trate o resto como hipótese |
| Soma dos ganhos dos experimentos vencedores não bate com a métrica global | Aplique encolhimento, considere sobreposição e saturação; compare previsto × realizado |
| Teste de recurso social com randomização por usuário e efeito "nulo" suspeito | Meça viés de interferência com desenho em grupos e escolha desenho de contenção |
| Teste de preço ou oferta em mercado com estoque ou oferta limitada | Considere interferência por recurso compartilhado; desenho em blocos de tempo ou mercados |
| Métrica substituta usada sem validação | Meça a métrica real ou valide a ligação causal antes |
| Filtro de robôs descarta usuários que o tratamento tornou muito ativos | Meça por variante o número de usuários removidos; ajuste o filtro |
| Mudança de proporção de tráfego no meio do teste e leitura do total | Analise por período ou refaça com proporção constante |
| Decisão de lançamento só com métrica de receita imediata | Adote critério global com preditores de longo prazo e métricas de proteção |
| Estudo de caso público replicado sem teste próprio | Trate como hipótese e teste no seu domínio |

## Exemplo agnóstico

Pseudocódigo de uma etapa de verificação de confiabilidade que bloqueia a leitura do resultado, e de uma checagem de interferência.

```
função verificar_confiabilidade(exp):
    falhas = []

    # 1. SRM total e por segmento usado na análise
    para cada escopo em [total] + exp.segmentos_planejados:
        esperado = exp.proporcao_planejada * n(escopo)
        p = teste_qui_quadrado(observado(escopo), esperado)
        se p < 0.0005:                      # bloqueio; limiar único, tópico 16
            falhas.adicionar("SRM em " + escopo)

    # 2. proporção estável ao longo dos dias (evita Simpson)
    se proporcao_por_dia(exp) varia além do tolerado:
        falhas.adicionar("proporção instável")

    # 3. filtros e perda de dados iguais nas variantes
    para cada filtro em exp.filtros_pos_atribuicao:
        se removidos(filtro, controle) difere de removidos(filtro, tratamento) significativamente:
            falhas.adicionar("filtro afetado pelo tratamento: " + filtro)

    # 4. duração
    se exp.dias < 7 ou nao cobre_ciclo_semanal_completo(exp):
        falhas.adicionar("duração menor que um ciclo semanal")

    retornar falhas   # lista vazia = pode ler o resultado

função verificar_resultado(exp, efeito, historico):
    # Twyman: efeito extremo frente à distribuição histórica
    z = (efeito.relativo - media(historico)) / desvio(historico)
    se abs(z) > 4:
        marcar("auditar instrumentação e replicar antes de decidir")

    # novidade/primazia: efeito por dia de exposição
    serie = efeito_por_dia(exp)
    se inclinacao(serie) significativa:
        marcar("efeito não estável: estender ou usar só dias posteriores")

    # ganho de cliques sem confirmação em proteção
    se efeito.metrica_clique > 0 e nao confirmado(exp.metricas_protecao):
        marcar("ganho sem valor confirmado")

função detectar_interferencia(populacao, grafo):
    grupos = particionar(grafo, k)             # unidades conectadas ficam juntas
    A = experimento_randomizando(unidade = usuario)
    B = experimento_randomizando(unidade = grupo)
    se teste_diferenca(efeito(A), efeito(B)) significativo:
        retornar "interferência: use desenho de contenção"
    retornar "sem evidência de interferência"

função estimar_ganho_esperado(vitorias, historico_previsto_x_realizado):
    # encolhimento: efeito lançado esperado < efeito medido
    para cada v em vitorias:
        v.estimativa_ajustada = encolher(v.efeito, v.erro_padrao, prior = historico)
    retornar soma(v.estimativa_ajustada)
```

## Referências

**Livros**

- Ron Kohavi, Diane Tang e Ya Xu, *Trustworthy Online Controlled Experiments*, cap. 1 (aberto: trecho oficial da editora) e cap. 3 "Twyman's Law and Experimentation Trustworthiness" (não aberto: citado por conhecimento consolidado; as regras de SRM, Twyman, novidade e primazia estão confirmadas por abas abertas abaixo) — https://assets.cambridge.org/97811087/24265/excerpt/9781108724265_excerpt.pdf — embasa: caso do alerta de "receita alta demais" que revelou efeito válido, e a prática de tratar resultados bons demais como suspeitos.

**Artigos/papers**

- Ron Kohavi, Alex Deng, Roger Longbotham e Ya Xu, *Seven Rules of Thumb for Web Site Experimenters*, KDD 2014 — https://www.exp-platform.com/Documents/2014%20experimentersRulesOfThumb.pdf — embasa: Lei de Twyman, cálculo bayesiano da probabilidade de efeito real dado p ≈ 0,05, falsos positivos de dois tipos, novidade e primazia incomuns, recomendação de duas semanas, exemplo do efeito de novidade em links abertos em nova aba, exemplo da métrica substituta com sinal invertido e das falhas de rastreamento de cliques, replicação de resultados.
- Pavel Dmitriev, Somit Gupta, Dong Woo Kim e Garnet Vaz, *A Dirty Dozen: Twelve Common Metric Interpretation Pitfalls in Online Controlled Experiments*, KDD 2017 — https://www.microsoft.com/en-us/research/uploads/prod/2020/08/2017-08-KDDMetricInterpretationPitfalls.pdf — embasa: SRM por métrica, métricas de razão, interpretação de segmentos e paradoxo de Simpson, outliers e filtro de bots, novidade e primazia (com detalhes por dia e por visita), funil incompleto, falha em aplicar Twyman.
- Henning Hohnhold, Deirdre O'Brien e Diane Tang, *Focusing on the Long-term: It's Good for Users and Business*, KDD 2015 — https://www.gwern.net/doc/economics/advertising/2015-hohnhold.pdf — embasa: diferença entre efeito de curto e de longo prazo, aprendizado do usuário (cegueira e visão a anúncios), métodos de pós-período e de redistribuição diária, critério de avaliação orientado a longo prazo.
- Nicholas Larsen et al., *Statistical Challenges in Online Controlled Experiments: A Review of A/B Testing Methodology* — https://arxiv.org/pdf/2212.11366.pdf — embasa: definição de SUTVA, interferência por rede e por mercado, desenhos para conter interferência e carryover em alternância no tempo.
- Thomas Crook, Brian Frasca, Ron Kohavi e Roger Longbotham, *Seven Pitfalls to Avoid when Running Controlled Experiments on the Web*, KDD 2009 — https://exp-platform.com/seven-pitfalls/ (página aberta; PDF não lido) — embasa: pitfalls de fórmulas, robôs e Simpson na rampa de lançamento.

**Blogs**

- LinkedIn Engineering, *Detecting interference: an A/B test of A/B tests* — https://www.linkedin.com/blog/engineering/ab-testing-experimentation/detecting-interference-an-a-b-test-of-a-b-tests — embasa: detecção de interferência de rede comparando randomização individual e por grupos de unidades conectadas (efeitos de 0,81 contra 0,24 no exemplo), e teste de diferença entre as duas estimativas.
- Google Unofficial Data Science Blog, *Experiment design and modeling for long-term studies in ads* — https://www.unofficialgoogledatascience.com/2015/10/experiment-design-and-modeling-for-long.html — embasa: método de pós-período, redistribuição diária de cookies, modelagem de curto para longo prazo e cuidados com validação cruzada em dados esparsos.

**Sites/guias de referência**

- Site do livro *Trustworthy Online Controlled Experiments* — https://experimentguide.com/ — embasa: escopo do livro (medição de impacto de longo prazo, métrica e critério de avaliação global) e acesso ao capítulo 1.
