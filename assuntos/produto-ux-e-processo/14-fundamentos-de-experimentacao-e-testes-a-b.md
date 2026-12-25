---
assunto: produto-ux-e-processo
topico: fundamentos-de-experimentacao-e-testes-a-b
resumo: "Desenho de um experimento controlado em produto: randomização, hipótese e critério de decisão pré-definidos, unidades, métricas (sucesso, proteção, diagnóstico), efeito mínimo detectável, amostra, poder, duração, teste A/A e variantes múltiplas."
quando_ler: "ao planejar um teste A/B, ao decidir se um experimento é a ferramenta certa, ao dimensionar amostra e duração ou ao revisar o desenho de um experimento antes de ele rodar"
relacionados: [produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas, produto-ux-e-processo/15-analise-estatistica-de-experimentos, produto-ux-e-processo/16-infraestrutura-de-experimentacao, produto-ux-e-processo/17-validade-e-armadilhas-de-experimentos, produto-ux-e-processo/18-alternativas-ao-teste-a-b-classico, produto-ux-e-processo/19-programa-de-experimentacao-governanca-e-etica, produto-ux-e-processo/07-prototipacao-e-validacao-de-hipoteses, entrega-continua, testes-e-qualidade]
---
# Fundamentos de experimentação e desenho de testes A/B

## Conceitos

**Experimento controlado.** Expõe unidades (usuários, sessões, contas) aleatoriamente a duas ou mais variantes e compara um resultado medido. Na forma mais simples, é o teste A/B: **controle** (A, a experiência atual) contra **tratamento** (B, a mudança). Se a atribuição foi aleatória e a execução correta, a única diferença sistemática entre os grupos é a mudança testada; logo, diferença no resultado é causada por ela. Sem randomização, só há correlação.

**Por que só a randomização permite afirmar causa.** Estudos observacionais comparam grupos que se autosselecionaram (quem usa o recurso novo já era mais engajado). Fatores de confusão, conhecidos ou não, ficam desbalanceados. A randomização distribui esses fatores, em média, igualmente entre as variantes, inclusive os que ninguém mediu. A inferência causal vem do mecanismo de atribuição, não da sofisticação da análise.

**Vocabulário mínimo.**

- **Hipótese**: afirmação falseável de causa e efeito ("mudar X para Y aumenta M em pelo menos δ para a população P").
- **Hipótese nula (H0)**: as variantes não diferem; qualquer diferença observada é flutuação aleatória.
- **Parâmetro (fator)**: variável controlada que se espera influenciar o resultado; **variante**: valor ou combinação de valores atribuída a um grupo.
- **Unidade de randomização**: entidade mapeada a uma variante por função pseudoaleatória (tipicamente hash de identificador com sal do experimento). Deve ser persistente (mesma unidade, mesma experiência) e independente (a atribuição de uma unidade não informa a de outra).
- **Unidade de análise**: entidade sobre a qual a métrica é calculada e o teste estatístico é feito (usuário, sessão, página, pedido).
- **Critério geral de avaliação (OEC, overall evaluation criterion)**: medida quantitativa do objetivo do experimento, mensurável durante o experimento e que se acredita causar o objetivo estratégico de longo prazo. Pode ser uma única métrica ou combinação ponderada de várias.
- **Métrica de sucesso (objetivo/orientadora)**: a que o experimento pretende mover; compõe ou é o OEC.
- **Métrica de proteção (guardrail)**: não pode piorar além de um limite, mesmo que a de sucesso melhore (latência, taxa de erro, cancelamento, custo por usuário, receita quando o foco é engajamento).
- **Métrica de diagnóstico (depuração)**: explica o porquê de um resultado (cliques por etapa, tempo por tela, taxa de carregamento); não decide, ajuda a interpretar e a achar defeitos.
- **Efeito mínimo detectável (MDE)**: menor diferença verdadeira que o experimento deve ser capaz de detectar com o poder escolhido. Dimensiona a amostra; não é o corte de lançamento.
- **Limiar prático**: menor ganho que justifica lançar e manter a mudança. Decisão de negócio, usada na regra de decisão. Fica abaixo do MDE: exigir estimativa maior ou igual ao MDE derruba o poder para 50% quando o efeito real é o próprio MDE.
- **Nível de significância (α)**: probabilidade aceita de erro tipo I (concluir diferença quando não há); típico 5%.
- **Poder (1−β)**: probabilidade de detectar o MDE se ele existir; típico 80% a 90%. β é o erro tipo II.
- **Teste A/A**: as duas "variantes" são a mesma experiência. Valida o sistema de experimentação e mede a variabilidade das métricas.

**Quando o teste A/B é aplicável** (condições técnicas): (1) há unidades atribuíveis a variantes sem interferência relevante entre elas; (2) há unidades suficientes (milhares, no mínimo; quanto mais, menor o efeito detectável); (3) métricas-chave, idealmente um OEC, estão acordadas e são medidas de forma confiável; (4) a mudança é barata de implementar e de reverter. Organizacionalmente: querer decidir com dados, ter formalizado o OEC, investir na infraestrutura e aceitar que a organização erra ao prever o valor de ideias (a maioria das ideias não move a métrica ou piora).

## Regras

1. **DEVE** atribuir variantes por randomização verdadeira (hash determinístico e independente por unidade), nunca por critério escolhido (região, horário, cliente "mais fácil", quem aderiu). Porque: qualquer critério correlacionado ao resultado reintroduz viés de seleção e destrói a inferência causal.
2. **DEVE** escrever a hipótese, o OEC, as métricas de proteção, a regra de decisão, o limiar prático, o MDE, o tamanho de amostra e a duração **antes** de iniciar. Porque: escolher métrica ou corte depois de ver os dados multiplica comparações e produz "significância" por acaso (erro tipo I familiar).
3. **DEVE** fixar a regra de decisão em termos de ação ("lançar se o intervalo do OEC fica acima de zero, a estimativa alcança o limiar prático e nenhuma proteção é violada; descartar se ...; iterar nos demais casos"), cobrir todos os resultados possíveis e calcular o poder da regra escrita, não só o do teste. Porque: decisão ambígua vira negociação após o resultado, e cada condição extra muda a chance de lançar.
4. **DEVE** escolher a unidade de randomização igual à unidade de análise sempre que possível, e quando diferirem, tratar a dependência na análise (erros-padrão por cluster, método delta para razões). Porque: observações da mesma unidade randomizada não são independentes; tratá-las como independentes subestima a variância e infla falsos positivos.
5. **DEVE** usar a unidade de randomização com a granularidade mínima que preserve a experiência consistente e evite interferência. Porque: randomizar por página ou sessão quando o efeito é cumulativo ou visível entre visitas faz o mesmo usuário ver variantes diferentes e contamina a medição.
6. **DEVE** ter um único OEC (ou combinação ponderada explícita) mais métricas de proteção, em vez de dezenas de métricas "de decisão". Porque: um critério único força o trade-off a ser feito uma vez e alinha a organização; muitas métricas aumentam falsos positivos.
7. **DEVE** incluir no OEC componentes que prevejam valor de longo prazo, não só ganho imediato (cliques, receita da sessão). Porque: otimizar métrica de curto prazo degrada a experiência (excesso de anúncios aumenta receita agora e reduz retorno depois).
8. **DEVE** calcular o tamanho de amostra a partir de α, poder, variância da métrica e MDE antes de rodar, e **só concluir após atingir esse tamanho** (ou usar método sequencial planejado). Porque: parar quando "ficou significativo" invalida o valor-p (observação a cada dado pode levar um α nominal de 5% a mais de 25% de falsos positivos).
9. **DEVE** rodar o experimento por semanas inteiras (no mínimo 1 a 2, depois em múltiplos de 7 dias), mesmo que a amostra seja atingida em horas. Porque: o comportamento varia por dia da semana, e efeitos de novidade e de adaptação só aparecem com tempo.
10. **DEVE** verificar a razão de amostra (a divisão observada entre variantes bate com a planejada) em todo experimento antes de olhar o resultado. Porque: desvio significativo indica defeito de atribuição ou de coleta e torna o resultado não confiável.
11. **DEVE** dimensionar também as métricas de proteção (poder para o menor dano relevante) ou declarar que elas só detectam danos grandes. Porque: proteção sem poder dá falsa segurança ("não vimos piora" ≠ "não há piora").
12. **DEVERIA** executar testes A/A ao implantar ou alterar o sistema de atribuição e, depois, continuamente em paralelo. Porque: validam atribuição, coleta e a taxa real de falsos positivos (a hipótese nula deve ser rejeitada ~5% das vezes a 95% de confiança).
13. **DEVERIA** usar o A/A (ou histórico pré-experimento) para estimar a variância da métrica ao dimensionar. Porque: a fórmula de amostra depende de σ e estimativas chutadas erram o tamanho.
14. **DEVERIA** dividir o tráfego 50/50 entre controle e tratamento (ou igualmente entre variantes) no regime estável. Porque: a divisão igual minimiza a duração para um dado poder; 90/10 exige cerca de 2,8 vezes mais tempo e 99/1 cerca de 25 vezes.
15. **DEVERIA** ampliar a exposição em degraus (por exemplo 0,1%, 1%, 10%, 50%) com checagem de proteções e defeitos a cada degrau, e abortar automaticamente se uma proteção degradar. Porque: limita o dano de um tratamento ruim; a duração para decisão continua valendo no patamar final.
16. **DEVERIA** analisar apenas as unidades que poderiam ser afetadas pela mudança (por exemplo, quem chegou à etapa alterada), quando o filtro depende só de evento anterior à atribuição ou idêntico nos dois braços. Porque: remove ruído e reduz a amostra necessária.
17. **DEVERIA** pré-definir os segmentos de interesse; segmentos descobertos depois são hipóteses para um novo experimento. Porque: fatiar os dados depois de ver o resultado sempre achará "efeito" em algum corte.
18. **EVITAR** testar muitas variantes de uma vez sem necessidade. Porque: cada variante extra divide a amostra e aumenta a chance de falso positivo (com 5 tratamentos e α de 2,5% por braço, a chance de ao menos um falso positivo ultrapassa 10%).
19. **EVITAR** usar teste A/B quando as condições de aplicabilidade falham (poucas unidades, interferência forte, efeito só em prazo muito longo, mudança irreversível ou ilegal/antiética). Porque: o experimento produz número sem validade; use as alternativas do tópico [18](./18-alternativas-ao-teste-a-b-classico.md).
20. **EVITAR** reportar "significativo" ou o efeito estimado ao vivo durante o experimento fixo. Porque: incentiva espiar e parar cedo; mostre o progresso da amostra e o menor efeito detectável até aqui.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há tráfego suficiente, mudança barata e métrica acordada | Teste A/B com randomização por usuário | Veja as alternativas em [18](./18-alternativas-ao-teste-a-b-classico.md) (quase-experimento, estudo de coorte, pesquisa qualitativa) |
| A métrica é por usuário e o usuário vê a mudança em várias visitas | Randomize por usuário; analise por usuário | Randomize por sessão ou usuário-dia só se o efeito não for cumulativo e a consistência não importar |
| A mudança afeta só uma tela/etapa vista por parte dos usuários | Randomize no ponto de exposição ou analise somente os expostos | Analisar todos dilui o efeito e exige amostra maior |
| Randomização por grupo (conta, loja, região) | Analise no nível do grupo ou com erros-padrão por cluster; estime o poder com o número de grupos, não de usuários | Tratar usuários como independentes subestima a variância |
| Unidades interferem entre si (mercado de dois lados, rede social, capacidade compartilhada) | Randomize por cluster, por tempo alternado ou por lado do mercado e documente o viés residual | Não use randomização por usuário simples |
| Métrica de decisão é uma média contínua com cauda longa (receita) | Prefira métrica menos variável (conversão, contagem), limite valores extremos (winsorização) ou use redução de variância | Aceite amostra muito maior |
| Querer detectar efeito pequeno com amostra limitada | Reduza a variância, aumente a duração dentro do razoável ou aceite um MDE maior | Não rode: um teste sem poder só gera ruído |
| Migração sem mudança visível (novo componente interno) | Teste de não inferioridade com poder suficiente para o MDE aceitável | Declarar equivalência por "não deu significativo" é erro |
| Mais de um tratamento a comparar | Escolha o controle comum e corrija comparações múltiplas (planejadas) ou defina a comparação principal antes | Limite a dois a três braços |
| Fatores suspeitos de interagir fortemente | Desenho fatorial com poucos fatores e níveis | Um fator por vez para ganho de aprendizado; fatores independentes em experimentos paralelos |
| Decisão rápida e barata de reverter, custo do erro baixo | Aceite α maior (por exemplo 10%) e MDE maior | Mantenha α de 5% e poder de 80% a 90% |
| Sistema de atribuição novo ou alterado | Teste A/A antes de confiar nos experimentos | Mantenha A/A contínuo em paralelo |
| Razão de amostra desviada | Pare, investigue e descarte o resultado | Siga para a análise |

> Nota (posição minoritária): a fonte dominante defende metrica única (OEC) como ideal; parte da literatura prefere painel (scorecard) de objetivos com regra de decisão explícita, por não haver combinação ponderada confiável. Adote o OEC único quando houver peso defensável; use painel com regra escrita quando não houver, nunca decisão "por impressão" sobre muitas métricas.

> Nota (posição minoritária): a recomendação clássica de "um fator por vez" é considerada restritiva pela fonte dominante, que recomenda apostas ousadas e variações grandes, e fatorial só quando houver interação forte suspeita. Fluxos de otimização contínua (bandits) são tratados em [18](./18-alternativas-ao-teste-a-b-classico.md).

> Nota (posição minoritária): fórmulas de amostra variam: a regra de bolso a 80% de poder e 5% de significância usa 16σ²/δ² por variante; a aproximação conservadora da literatura de experimentação online usa (4rσ/Δ)² no total e pode superestimar. Use calculadora do método escolhido e registre a premissa.

## Checklist

**Ao planejar**

- [ ] A mudança é implementável com qualidade suficiente para expor usuários reais?
- [ ] As condições de aplicabilidade foram verificadas (unidades suficientes, sem interferência relevante, métrica medida, mudança reversível)?
- [ ] Hipótese escrita no formato "mudar X em P aumenta M em ao menos δ", com o mecanismo esperado.
- [ ] OEC definido, com justificativa de que prevê o objetivo de longo prazo; componentes de curto prazo não dominam.
- [ ] Métricas de proteção e seus limites de ação definidos (quanto de piora aciona rollback).
- [ ] Métricas de diagnóstico listadas para explicar o resultado.
- [ ] Unidade de randomização e de análise definidas; se diferem, o método de variância está escolhido.
- [ ] Público elegível e condição de exposição definidos (quem conta no experimento).
- [ ] Limiar prático decidido pelo negócio (menor ganho que justifica o custo de lançar e manter), separado do MDE usado na amostra.
- [ ] Variância estimada (A/A ou histórico), α, poder, divisão do tráfego e tamanho de amostra calculados, inclusive para as proteções.
- [ ] Duração em semanas inteiras, considerando sazonalidade, novidade e adaptação.
- [ ] Regra de decisão escrita (lançar, descartar, iterar), sem caso descoberto, com o poder da própria regra e quem decide.
- [ ] Métrica de proteção com janela longa tem data de leitura própria, e o lançamento espera por ela.
- [ ] Plano de degraus de exposição e critérios de aborto.
- [ ] Teste A/A recente ou contínuo confirma atribuição e coleta.
- [ ] Sobreposição com outros experimentos nas mesmas unidades e telas verificada.

**Ao revisar**

- [ ] O desenho registrado antes de iniciar coincide com o analisado (métricas, janela, segmentos, regra)?
- [ ] A razão de amostra bate com a planejada?
- [ ] O tamanho de amostra planejado foi atingido antes da conclusão (ou o método sequencial foi o planejado)?
- [ ] A duração cobriu semanas inteiras?
- [ ] Houve mudança de configuração, defeito ou incidente durante o período?
- [ ] As proteções tinham poder? A conclusão sobre elas respeita esse poder?
- [ ] O número de métricas e segmentos olhados está declarado e corrigido?
- [ ] O tamanho do efeito é plausível (resultado extraordinário exige verificação de defeito antes de comemorar)?
- [ ] A decisão tomada segue a regra pré-definida?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Teste encerrado no primeiro dia em que o painel mostrou significância | Fixe amostra e duração antes; use método sequencial planejado se precisar parar cedo |
| Hipótese escrita depois do resultado ("achamos que ia melhorar o engajamento mesmo") | Registre hipótese, OEC e regra antes de iniciar |
| Dez métricas "importantes", decide-se pela que ficou verde | Um OEC, proteções com limite, demais como diagnóstico; corrija comparações múltiplas |
| Randomização por sessão em funcionalidade com estado ou aprendizado do usuário | Randomize por usuário |
| Randomização por conta com análise por evento tratado como independente | Analise por conta ou use erros-padrão por cluster |
| Experimento com 1% do tráfego "por segurança" durante semanas | Degraus curtos até 50%; use o menor tempo de degrau que detecta defeitos, depois divida igual |
| Amostra calculada sem MDE ("rodar até dar") | Defina o MDE e calcule a amostra |
| Regra de lançamento exige estimativa maior ou igual ao MDE | Use um limiar prático abaixo do MDE e calcule o poder da regra |
| Teste só em dias úteis ou só 2 dias | Semanas inteiras |
| Resultado "sem diferença" interpretado como "sem efeito" | Relate o intervalo de confiança e o MDE; um teste sem poder não prova ausência de efeito |
| Receita da sessão como único OEC | Combine com retenção, retorno ou valor esperado de longo prazo e proteções de experiência |
| Variante "vencedora" escolhida entre muitas sem correção | Pré-defina comparação principal; confirme a vencedora em novo teste |
| Primeiro experimento do sistema novo sem A/A | Rode A/A para validar atribuição, coleta e taxa de falsos positivos |
| Teste da razão de amostra falhou (por exemplo 50,6/49,4 em 1 milhão de unidades) e foi ignorado | Trate como defeito e investigue antes de analisar. Decida pelo teste e pelos limiares da regra 48 de [16](./16-infraestrutura-de-experimentacao.md), não pela razão bruta: 52/48 em 500 unidades é ruído |
| Impacto surpreendentemente grande aceito sem questionar | Aplique cautela (lei de Twyman): procure defeito de coleta, filtro ou atribuição |
| Teste A/B em contexto sem usuários suficientes ou com interferência forte | Use pesquisa qualitativa, quase-experimento ou desenho por cluster |

## Exemplo agnóstico

Planejamento de um experimento sobre a simplificação da etapa de pagamento.

```
experimento: simplificar_pagamento
hipotese: "Reduzir de 3 para 2 telas no pagamento aumenta a taxa de conclusão
           de compra entre quem iniciou o pagamento em cerca de 2 pontos
           percentuais (efeito suposto na amostra, não corte) sem piorar o cancelamento em 30 dias."
unidade_randomizacao: usuario            # persistente; hash(id_usuario + sal_experimento)
unidade_analise: usuario                 # igual à randomização
populacao_analisada: usuarios que iniciaram pagamento (condição anterior à atribuição ou idêntica nos braços)
oec: taxa_conclusao_pagamento
protecoes:
  - latencia_p95: nao_pior_que +5%
  - taxa_erro_pagamento: nao_pior_que +0.2 pp   # base de 1%: bloqueia 27% das vezes se a piora real é 0,2 pp, 74% se é 0,4 pp
  - cancelamento_30d: nao_pior_que +1 pp   # por usuário que iniciou; base de 6%: bloqueia 50% das vezes se a piora real é 1 pp, 80% se é 1,3 pp
diagnostico: [abandono_por_tela, tempo_por_tela, erro_por_navegador]
alfa: 0.05 (bicaudal)   poder: 0.80   mde_absoluto: 0.02   limiar_pratico: 0.01
baseline: p = 0.50      # estimado do histórico e de A/A
divisao: 50/50

# amostra por variante, comparação de duas proporções (aprox.):
sigma2 = p * (1 - p)                      # 0.25
n_por_variante = 16 * sigma2 / mde^2      # 16 * 0.25 / 0.0004 = 10_000
n_total = 2 * n_por_variante              # 20_000 usuarios que iniciaram pagamento
dias = ceil(n_total / usuarios_que_iniciam_pagamento_por_dia)
duracao = max(7, arredonda_para_cima_em_multiplos_de_7(dias))

rampa: [1% por 1 dia, 10% por 1 dia, 50% ate fim]; aborta se protecao degradar
pre_checagens: razao_de_amostra, aa_continuo_ok
leituras:
  L1 = fim da duracao: encerra a entrada de novos usuarios; quem entrou mantem a variante
  L2 = ultima exposicao + 30 dias: le cancelamento_30d
protecao violada: piora estimada passa do limite e o intervalo de 95% exclui 0
decisao (primeira linha que valer):
  1. descartar: alguma protecao violada (em L1 ou em L2)
  2. descartar: limite superior do intervalo do oec < limiar_pratico (em L1)
  3. lancar:    limite inferior > 0 e estimativa >= limiar_pratico, sem protecao violada
                (oec lido em L1; o lancamento so sai em L2)
  4. iterar:    qualquer outro caso: reavalie MDE e custo antes de repetir
```

Poder da regra escrita (simulação da parte do OEC, 10.000 por variante, p = 0,50; meia-largura do intervalo de 95%: 1,39 pp):

| Efeito real | Lança | Descarta | Itera |
|---|---|---|---|
| 0 | 2,5% | 29% | 68% |
| +1 pp (limiar prático) | 29% | 2,5% | 68% |
| +2 pp (MDE) | 81% | menos de 0,1% | 19% |

- Cada proteção sem piora real bloqueia por acaso no máximo 2,5% das vezes, o que reduz um pouco a coluna "Lança".
- As proteções também têm poder limitado: piora real igual ao limite passa em metade das vezes ou mais (números na ficha). Se isso for inaceitável, aumente a amostra ou aperte o limite.
- Com esta amostra, toda estimativa significativa já passa de 1 pp; a condição "estimativa ≥ limiar" só decide em amostras maiores.
- Se descartar cedo ideias nulas importa, dimensione pelo limiar: com 40.000 por variante, o efeito zero é descartado em 81% das vezes. É também a amostra para exigir o intervalo inteiro acima do limiar, a regra mais estrita de [15](./15-analise-estatistica-de-experimentos.md), com 80% de poder no MDE.

Observações sobre o exemplo: restringir a análise a quem iniciou o pagamento reduz a variância e a amostra frente a analisar todos os visitantes (a fração que nunca vê a mudança só soma ruído). Se a mesma pergunta fosse feita sobre receita por usuário, com muitos zeros e cauda longa, σ seria muito maior e a amostra, ordens de grandeza maior; por isso a conclusão do exemplo usa a proporção. Para a análise dos resultados, intervalos e correções, veja [15](./15-analise-estatistica-de-experimentos.md).

## Escopo e limites com outros tópicos

- Mecanismo de ativação de variantes por configuração (feature flags), implantação canário e verificação pós-implantação: ver [entrega-continua](../entrega-continua/). Aqui só se trata o desenho estatístico do experimento.
- Testes em produção como verificação de software: ver [testes-e-qualidade](../testes-e-qualidade/).
- Atribuição, exposição e análise em escala (plataforma): [16](./16-infraestrutura-de-experimentacao.md). Validade e armadilhas (razão de amostra, interferência, viés de novidade): [17](./17-validade-e-armadilhas-de-experimentos.md). Governança, cultura e ética: [19](./19-programa-de-experimentacao-governanca-e-etica.md).
- Métricas de produto em geral e árvore de métricas: [10](./10-metricas-de-produto-e-arvore-de-metricas.md). Validação de hipóteses antes de construir: [07](./07-prototipacao-e-validacao-de-hipoteses.md).

## Referências

**Livros**

- Ron Kohavi, Diane Tang e Ya Xu, *Trustworthy Online Controlled Experiments*, cap. 1 (trecho oficial da editora), cap. 7, 14, 19 (sumário) — https://assets.cambridge.org/97811087/24265/excerpt/9781108724265_excerpt.pdf — embasa: definições de OEC, unidade de randomização (persistente e independente; usuário como padrão), condições para experimentar (unidades suficientes, sem interferência, métricas acordadas, mudança fácil) e três tenets organizacionais. O sumário (https://assets.cambridge.org/97811087/24265/frontmatter/9781108724265_frontmatter.pdf) confirma os capítulos sobre unidade de randomização (14), teste A/A (19), razão de amostra (21) e interferência (22). Páginas de capítulos 7, 14 e 19 não foram abertas (não abertas: citado por conhecimento consolidado) e as regras delas vêm confirmadas pelos artigos abaixo.
- Página do livro — https://experimentguide.com — embasa: ênfase no OEC e disponibilidade do capítulo 1.

**Artigos/papers**

- Ron Kohavi, Roger Longbotham, Dan Sommerfield e Randal Henne, *Controlled Experiments on the Web: Survey and Practical Guide* (2009) — https://ai.stanford.edu/~ronnyk/2009controlledExperimentsOnTheWebSurvey.pdf — embasa: causalidade por randomização, OEC único e de longo prazo, n = 16σ²/Δ² por variante (80% de poder), exemplo numérico (conversão vs receita), A/A contínuo, duração em semanas inteiras, comparações planejadas e o multiplicador de duração 1/(4p(1 − p)), de onde saem 2,8 vezes para 90/10 e 25 vezes para 99/1.
- Ron Kohavi, Randal Henne e Dan Sommerfield, *Practical Guide to Controlled Experiments on the Web: Listen to Your Customers not to the HiPPO* (KDD 2007) — https://exp-platform.com/Documents/GuideControlledExperiments.pdf — embasa: fórmula conservadora (4rσ/Δ)² no total (90% de poder), ampliação em degraus e aborto automático.
- Ron Kohavi et al., *Online Controlled Experiments at Large Scale* (KDD 2013) — https://exp-platform.com/Documents/2013%20controlledExperimentsAtScale.pdf — embasa: OEC formalizado como pré-requisito, taxa de falsos positivos crescente com iterações e múltiplos tratamentos, interferência entre experimentos.
- Ron Kohavi e Stefan Thomke, *The Surprising Power of Online Experiments* (Harvard Business Review, 2017) — https://hbr.org/2017/09/the-surprising-power-of-online-experiments — embasa: o exemplo de que a organização erra ao prever o valor de ideias e de que testes baratos revelam valor.

**Blogs**

- Evan Miller, *How Not To Run an A/B Test* — https://www.evanmiller.org/how-not-to-run-an-ab-test.html — embasa: tamanho de amostra fixo antecipadamente, problema de espiar, 26,1% de falsos positivos no pior caso, regra de bolso n ≈ 16σ²/δ², relatar o menor efeito detectável durante o teste.
- Statsig, *What are guardrail metrics in A/B tests* — https://statsig.com/blog/what-are-guardrail-metrics-in-ab-tests — embasa: métricas de proteção versus de sucesso, limite de ação definido antes do lançamento, análise de poder secundária para proteções, risco de muitas métricas.

**Sites/guias de referência**

- Evan Miller, calculadora de tamanho de amostra — https://www.evanmiller.org/ab-testing/sample-size.html — embasa: definições de MDE, poder (1−β) e significância (α) e relação com a amostra por variante.
