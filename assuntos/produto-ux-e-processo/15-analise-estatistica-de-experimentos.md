---
assunto: produto-ux-e-processo
topico: analise-estatistica-de-experimentos
resumo: "Como interpretar e computar corretamente o resultado de um experimento controlado: valor-p, intervalos, erros, espiada, testes sequenciais, múltiplas comparações, métricas de razão, redução de variância, extremos, bayesiano e segmentos."
quando_ler: "ao implementar ou revisar a análise de resultados de um teste A/B, ao decidir se pode encerrar um experimento antes do prazo, ou ao calcular intervalos de métricas de razão e ajustes por covariáveis"
relacionados: [produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/16-infraestrutura-de-experimentacao, produto-ux-e-processo/17-validade-e-armadilhas-de-experimentos, produto-ux-e-processo/18-alternativas-ao-teste-a-b-classico, produto-ux-e-processo/19-programa-de-experimentacao-governanca-e-etica, produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas]
---
# Análise estatística de experimentos

Desenho do experimento, escolha de métrica e cálculo de tamanho de amostra ficam em [14-fundamentos-de-experimentacao-e-testes-a-b](./14-fundamentos-de-experimentacao-e-testes-a-b.md). Atribuição, registro de exposição e pipeline de cálculo ficam em [16-infraestrutura-de-experimentacao](./16-infraestrutura-de-experimentacao.md). Avaliação de modelos de IA fica em [ia-como-componente](../ia-como-componente/). Validade (razão de amostra divergente, interferência, efeito de novidade) fica em [17-validade-e-armadilhas-de-experimentos](./17-validade-e-armadilhas-de-experimentos.md). Este tópico cobre o que acontece depois que os dados existem: como transformá-los em uma decisão sem enganar a si mesmo.

## Conceitos

**Modelo mental.** Um experimento controlado estima o efeito médio do tratamento (diferença entre as médias de tratamento e controle) a partir de uma amostra aleatória de unidades. Toda estimativa tem incerteza amostral. A análise estatística quantifica essa incerteza e define a regra que converte "diferença observada" em "decisão", mantendo sob controle a taxa de decisões erradas.

**Teste de hipótese.** Hipótese nula H0: efeito verdadeiro igual a zero (ou abaixo de um limiar). Hipótese alternativa H1: efeito diferente. Calcula-se uma estatística de teste (diferença dividida pelo erro-padrão) e compara-se com sua distribuição sob H0. Com amostras grandes, a diferença de médias é aproximadamente normal pelo teorema central do limite, mesmo com métricas assimétricas; o erro-padrão deve usar variâncias separadas por grupo.

**Valor-p.** Probabilidade de observar uma estatística tão extrema quanto a obtida, ou mais, **supondo que H0 e todas as suposições do modelo são verdadeiras**. Indica quão incompatíveis os dados estão com o modelo especificado. Não é a probabilidade de H0 ser verdadeira, não é a probabilidade de o resultado ser acaso, não mede o tamanho do efeito nem sua importância, e sozinho não é boa medida de evidência. A declaração da American Statistical Association (2016) enuncia seis princípios nesse sentido, incluindo que decisões de negócio não devem se basear apenas em ultrapassar um limiar e que a inferência exige relato completo (todas as análises feitas, não só as que deram significativas).

**Intervalo de confiança (IC).** Faixa construída por um procedimento que, repetido muitas vezes, cobre o parâmetro verdadeiro em (1 − α) das vezes. Um IC de 95% que exclui zero equivale a p < 0,05 no teste bilateral. O IC é mais informativo que o valor-p porque mostra magnitude e precisão; leia-o como o conjunto de efeitos compatíveis com os dados, não como "95% de chance de conter o valor".

**Erros e poder.**

- Tipo I (falso positivo): declarar efeito quando não há. Taxa controlada por α (convencionalmente 5%).
- Tipo II (falso negativo): não detectar efeito real. Taxa β; poder = 1 − β (convencionalmente 80%).
- Efeito mínimo detectável (MDE): menor efeito que o experimento detecta com o poder escolhido; depende de variância, tamanho de amostra e α. Reduzir variância equivale a aumentar a amostra.
- Quando não há significância, a leitura correta é "efeito não distinguível de zero com esta precisão", e o IC diz o que ainda é plausível. Ausência de evidência não é evidência de ausência.

**Significância estatística versus relevância prática.** Amostras enormes tornam efeitos minúsculos significativos; amostras pequenas escondem efeitos grandes. Defina antes do experimento o **limiar de relevância prática** (menor efeito que justifica lançar, considerando custo de manter a mudança) e compare o **IC inteiro** com esse limiar, não só com zero.

**Espiada (peeking) e inferência sequencial.** Os cálculos clássicos pressupõem tamanho de amostra fixado antes da coleta. Se o analista olha o resultado repetidamente e encerra quando aparece p < α, a probabilidade real de falso positivo sobe muito acima de α: em simulações publicadas, parar na primeira significância pode produzir cerca de 26% de falsos positivos com α nominal de 5%, e a taxa de erro de tipo I chega a crescer mais de cinco vezes. A causa: a sequência de valores-p ao longo do tempo é um passeio aleatório que cruza o limiar com alta probabilidade mesmo sob H0. Há dois remédios válidos: (a) horizonte fixo sem olhar; (b) **métodos sequenciais** que controlam o erro sob qualquer regra de parada.

**Métodos sequenciais.**

- *Sequencial em grupos* (group sequential): número finito de análises pré-planejadas; o orçamento de α é gasto em fronteiras (por exemplo, fronteiras conservadoras no início, como as do tipo O'Brien-Fleming, que exigem evidência muito forte cedo e quase α no final).
- *Valores-p e ICs "sempre válidos"* (always valid): processos de valor-p que controlam o erro de tipo I em qualquer instante de parada escolhido com base nos dados, o que permite monitoramento contínuo. Construídos a partir de testes de razão de verossimilhança sequenciais com mistura sobre alternativas (mSPRT). Custo: intervalos mais largos em cada instante que o equivalente de horizonte fixo; ganho: parada precoce quando o efeito é grande.
- *Regra de passeio aleatório simples*: fixa-se antes N, o **total de conversões** (tratamento T + controle C, não o número de usuários) em que o teste termina sem vencedor. Para-se antes se T − C atingir 2√N (unilateral, α = 5%) ou, no teste bilateral, se |T − C| atingir 2,25√N. Supõe divisão 50/50. Tende a economizar amostra quando 1,5·p + δ < 36% (p = conversão base, δ = MDE como ganho relativo; 10% a mais de conversões é δ = 0,10); sem efeito, costuma gastar mais que o horizonte fixo.

**Comparações múltiplas.** Ao testar m hipóteses (métricas × variantes × segmentos × momentos), a chance de pelo menos um falso positivo cresce: com m testes independentes a α, ≈ 1 − (1 − α)^m. Dois alvos de controle:

- **FWER** (probabilidade de ao menos um falso positivo): Bonferroni (α/m) e Holm (passo a passo, uniformemente mais poderoso que Bonferroni).
- **FDR** (proporção esperada de falsas descobertas entre as declaradas): Benjamini-Hochberg. Menos conservador; adequado quando se avalia muitas métricas secundárias ou muitos experimentos e se tolera uma fração de falsas descobertas.

**Métricas de razão e método delta.** Métrica de razão = soma do numerador / soma do denominador, em que a unidade de análise (sessão, página, pedido) difere da unidade de randomização (usuário). As observações dentro do mesmo usuário são correlacionadas; tratar cada sessão como independente **subestima a variância** e infla falsos positivos. O **método delta** aproxima a variância de uma função de médias por expansão de primeira ordem. Para R = X̄/Ȳ, com n unidades de randomização, X e Y somados por unidade:

```
Var(R) ≈ (1 / (n · μY²)) · ( σX² − 2·R·σXY + R²·σY² )
```

onde σX², σY², σXY são variância e covariância **entre unidades de randomização**. Mesmo cálculo cobre a média de um atributo por observação quando o número de observações por unidade varia (soma do valor por unidade dividida pela contagem por unidade). A variável por unidade é calculada no nível da randomização; o método é escalável (basta somar estatísticas suficientes: somas, somas de quadrados e produtos cruzados).

**Redução de variância com covariáveis pré-experimento (CUPED).** Ajusta a métrica de cada unidade subtraindo a parte previsível por uma covariável X medida antes do experimento (e, portanto, independente da atribuição):

```
Y_aj = Y − θ · (X − média_de_X)        θ = Cov(Y, X) / Var(X)
Var(Y_aj) = Var(Y) · (1 − ρ²)          ρ = correlação(Y, X)
```

A estimativa do efeito permanece não viesada porque a randomização torna X independente do tratamento; o erro-padrão encolhe por fator √(1 − ρ²). Equivale a regressão da métrica na covariável (com estimador ponderado pela probabilidade de atribuição, equivale ao estimador de regressão com interação centrada). Ganho prático: com ρ² = 0,5 a variância cai pela metade, o que equivale a dobrar o tráfego. A melhor covariável costuma ser a **mesma métrica no período pré-experimento**; períodos pré mais longos ajudam; unidades sem histórico exigem um indicador "tem histórico" e valor constante para o ausente. Covariável medida depois da atribuição, ou afetada pelo tratamento, introduz viés.

**Valores extremos.** Poucas unidades muito grandes dominam a variância de métricas de receita ou contagem. Técnicas: limitar valores (winsorização/capping em um percentil ou valor fixo), transformar (logaritmo), truncar caudas, ou usar métrica binária derivada. Todas **mudam o estimando** (o que se mede) e introduzem viés em relação à média bruta; em troca reduzem variância. A decisão é de desenho, tomada antes de ver os resultados.

**Bayesiano versus frequentista.** Frequentista responde "quão surpreendentes seriam estes dados se não houvesse efeito?" e garante taxas de erro em repetições do procedimento. Bayesiano combina uma distribuição a priori com os dados e devolve uma distribuição posterior do efeito, de onde saem a probabilidade de a variante ser melhor e a perda esperada de escolher errado. Na prática, a diferença decisiva é de interface e de critério de decisão: a abordagem bayesiana expressa o resultado em probabilidade de ser melhor e perda esperada, e a frequentista em valor-p e IC. As duas dão conclusões próximas com priors fracos e amostras grandes. O bayesiano muda a decisão quando há prior informativo legítimo (histórico de experimentos semelhantes), quando se quer decidir por perda esperada com assimetria de custos, ou ao combinar evidência de muitos experimentos (encolhimento hierárquico).

**Análise por segmento.** Decompor o efeito por subgrupos (plataforma, região, coorte) gera muitas hipóteses implícitas. Efeitos por segmento são hipóteses a explorar, não conclusões, salvo se pré-especificados, corrigidos para multiplicidade e testados formalmente por interação.

## Regras

1. **DEVE** registrar antes do início: hipótese, métrica primária única de decisão, métricas de proteção (guardrails), limiar de relevância prática, α, poder, regra de parada e segmentos a analisar. Porque: decisões tomadas após ver os dados permitem escolher o que parece bom (garimpo) e invalidam a taxa de erro nominal.
2. **DEVE** usar uma das duas formas válidas de monitoramento: horizonte fixo sem decidir antes do fim, ou método sequencial com controle de erro sob parada arbitrária. Porque: espiar com teste de horizonte fixo infla falsos positivos várias vezes.
3. **DEVE** ocultar ou rotular como "não decisório" qualquer painel de valor-p ou significância de experimento em andamento fixo. Porque: o painel induz a espiada e a parada oportunista.
4. **DEVE** computar a variância no nível da unidade de randomização (método delta ou agregação por unidade) para métricas de razão e para unidades de análise menores que a de randomização. Porque: tratar observações correlacionadas como independentes subestima o erro-padrão.
5. **DEVE** reportar estimativa pontual, IC e a comparação com o limiar de relevância prática, não só "significativo ou não". Porque: valor-p não mede tamanho nem importância do efeito.
6. **DEVE** controlar multiplicidade quando mais de uma hipótese de decisão é testada (várias variantes, métricas de sucesso, segmentos): FWER (Holm) para decisões de lançamento críticas, FDR (Benjamini-Hochberg) para triagem de muitas métricas secundárias. Porque: sem correção a chance de falso positivo cresce com o número de testes.
7. **DEVE** usar apenas covariáveis medidas antes da atribuição (ou comprovadamente independentes do tratamento) em ajuste de variância. Porque: covariável afetada pelo tratamento "ajusta para fora" parte do efeito real e enviesa a estimativa.
8. **DEVE** ajustar covariáveis com θ estimado nos dados combinados (ou por regressão com o indicador de tratamento) e centralizar pela média combinada. Porque: θ por grupo ou centragem incorreta quebra a ausência de viés.
9. **DEVE** definir antes do experimento o tratamento de extremos (capping, transformação) e aplicá-lo igualmente aos dois grupos, com limites calculados sem usar o rótulo de grupo. Porque: decidir depois transforma a escolha em mais um grau de liberdade do analista.
10. **DEVERIA** aplicar redução de variância (CUPED) por padrão a métricas com histórico estável e correlação alta com o pré-período. Porque: equivale a mais tráfego sem custo de coleta; o ganho é 1/(1 − ρ²).
11. **DEVERIA** relatar a análise por segmento como exploratória, com correção de multiplicidade e teste de interação, e confirmar achados relevantes em experimento de replicação. Porque: segmentos pequenos produzem diferenças espúrias com frequência alta.
12. **DEVERIA** usar variância não agrupada (Welch) para comparar grupos, mesmo com alocação 50/50. Porque: assume-se menos e o custo é desprezível.
13. **DEVERIA** declarar "sem efeito detectável" com o MDE alcançado e o IC, não "sem efeito". Porque: experimento sem poder não prova ausência de efeito.
14. **DEVERIA** relatar todas as análises realizadas, inclusive as sem significância. Porque: transparência é requisito de inferência válida.
15. **EVITAR** reanalisar com outra métrica, outro corte de dados ou outra janela até aparecer significância. Porque: é o garimpo de dados; cada tentativa é um teste adicional.
16. **EVITAR** interpretar valor-p como probabilidade de a hipótese ser verdadeira ou de o resultado ser acaso. Porque: o valor-p é condicional a H0 e não é uma probabilidade posterior.
17. **EVITAR** ignorar significância contra relevância: lançar por p < α com efeito abaixo do custo de manter, ou descartar efeito grande com IC largo. Porque: as duas leituras são enganosas por si sós.
18. **EVITAR** remover valores extremos depois de ver o resultado. Porque: seleção posterior enviesa a conclusão.
19. **EVITAR** misturar interpretação bayesiana com regra de parada oportunista sem calibrar a taxa de erro por simulação. Porque: parar quando a probabilidade de ser melhor cruza um limiar também tem taxa de falso positivo que depende do critério e do prior.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Duração fixa, sem necessidade de decidir antes | Teste de horizonte fixo, decidir só no fim | Método sequencial |
| Monitoramento contínuo é requisito do negócio | Valores-p e ICs sempre válidos (mSPRT) | Sequencial em grupos com poucas análises pré-planejadas |
| Número de espiadas pequeno e conhecido | Fronteiras de α por análise (gasto de α) | Sempre válido, para análises em tempo arbitrário |
| Uma métrica de decisão e uma variante | Sem correção; guardrails com limiares de não inferioridade | Corrigir pelo conjunto de hipóteses de decisão |
| Várias variantes ou métricas de decisão; um falso positivo é caro | Holm (FWER) | Benjamini-Hochberg (FDR) se for triagem tolerante |
| Métrica de razão ou unidade de análise menor que a de randomização | Método delta ou agregação por unidade de randomização | Reamostragem (bootstrap) por unidade de randomização, se o método delta não se aplica |
| Métrica com histórico por unidade e correlação alta | CUPED com a mesma métrica do pré-período | Média simples sem ajuste (não há ganho) |
| Muitas unidades sem histórico | Indicador de presença + constante no ausente | Restringir o ajuste ao estrato com histórico |
| Cauda pesada domina a variância | Capping/winsorização ou transformação pré-registrados | Métrica binária ou de contagem limitada |
| Há prior informativo legítimo e custos assimétricos | Análise bayesiana com perda esperada | Frequentista com limiar de relevância prática |
| Pergunta é "qual segmento responde" | Pré-especificar, corrigir multiplicidade, teste de interação | Tratar como hipótese; replicar antes de agir |
| IC inclui zero e o limiar de relevância | Resultado inconclusivo: aumentar amostra ou aceitar incerteza | Decidir por custo de errar, não por p |
| IC inteiro acima do limiar de relevância | Lançar | Se IC cruza o limiar mas é positivo: decisão de negócio explícita, de preferência já escrita na regra (exemplo em [14](./14-fundamentos-de-experimentacao-e-testes-a-b.md)) |

> Nota (posição minoritária): defensores da abordagem bayesiana (por exemplo, o guia do autor do site de referência listado abaixo) afirmam que as fórmulas bayesianas dispensam tamanho de amostra pré-fixado e permitem parar a qualquer momento. A leitura dominante na literatura frequentista é que isso vale para a validade da probabilidade posterior sob o prior assumido, mas não para a taxa de erro de longo prazo da regra de decisão; por isso esta base recomenda calibrar por simulação (regra 19). Outra posição minoritária: alguns times dispensam a correção de multiplicidade para métricas secundárias e a tratam como informativas; adote isso só se essas métricas nunca dispararem decisão de lançamento sozinhas.

## Checklist
**Ao planejar**

- [ ] Hipótese, métrica primária, guardrails e limiar de relevância prática registrados antes do início.
- [ ] α, poder, MDE e tamanho de amostra definidos (ver tópico 14); regra de parada escrita.
- [ ] Escolhida a forma de monitoramento: horizonte fixo ou sequencial; painel sem valor-p decisório em horizonte fixo.
- [ ] Unidade de randomização e unidade de análise identificadas; método para métricas de razão escolhido.
- [ ] Famílias de hipóteses e método de correção de multiplicidade definidos.
- [ ] Covariáveis pré-experimento e janela do pré-período escolhidas; tratamento de unidades sem histórico definido.
- [ ] Política de extremos definida (capping, transformação) com limites independentes do grupo.
- [ ] Segmentos a analisar listados; demais segmentos tratados como exploratórios.

**Ao revisar**

- [ ] O resultado respeita a regra de parada registrada; nenhuma decisão tomada em espiada fora do método sequencial.
- [ ] Variância computada no nível de randomização; razão da amostra e checagens de validade ok (tópico 17).
- [ ] Relato inclui estimativa, IC, comparação com relevância prática e MDE alcançado.
- [ ] Multiplicidade corrigida; contagem de testes realizados declarada.
- [ ] Ajuste por covariável usa só variáveis pré-atribuição; θ e centragem corretos; ganho de variância verificado (erro-padrão menor, estimativa pontual coerente com a não ajustada).
- [ ] Extremos tratados como planejado; resultado com e sem tratamento não contradiz a conclusão.
- [ ] Segmentos reportados como exploratórios ou corrigidos, com teste de interação.
- [ ] Todas as análises realizadas foram relatadas, inclusive as sem significância.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Painel mostra "significativo" durante o teste e o time encerra quando fica verde | Ocultar valor-p ou migrar para método sequencial |
| Experimento é prorrogado "até dar significância" | Regra de parada pré-registrada; sequencial se a extensão for necessária |
| Vitória em uma métrica entre dezenas e o relato cita só ela | Corrigir multiplicidade; métrica primária fixada antes |
| Lista de "lições" por segmento sem teste de interação | Tratar como hipótese e replicar |
| Intervalo estreito demais em métrica por sessão | Variância no nível do usuário (método delta) |
| Efeito ajustado por covariável difere muito do bruto | Verificar se a covariável é pós-tratamento; refazer com variáveis pré-período |
| Resultado "não significativo" lido como "não funciona" | Relatar IC e MDE; decidir sobre o intervalo |
| Lançar efeito de +0,1% com IC [0,02%; 0,18%] sem custo de manutenção | Comparar com limiar de relevância prática |
| Remoção de "outliers" depois de ver o teste | Política pré-registrada; reanalisar com e sem |
| Probabilidade bayesiana de "ser melhor" cruza 95% e o teste para sem calibragem | Simular a taxa de falso positivo da regra; usar perda esperada |
| Média por grupo e valor-p calculados com t-test para contagens por sessão | Agregar por unidade de randomização antes do teste |

## Exemplo agnóstico
Análise de uma métrica de razão (cliques por visualização) com ajuste por covariável pré-experimento, intervalo pelo método delta e correção de Holm. Pseudocódigo, esquema neutro.

```
# Dados: uma linha por unidade de randomização (usuário)
# grupo ∈ {controle, tratamento}; num = cliques; den = visualizações
# num_pre, den_pre = mesmas quantidades no período pré-experimento

função analisar_razao(dados, alfa):
    resultados = []
    para cada grupo g em {controle, tratamento}:
        n   = contagem(dados[g])
        mx  = média(num[g]);  my = média(den[g])
        vx  = var(num[g]);    vy = var(den[g]);  cxy = cov(num[g], den[g])
        R   = mx / my
        var_R = (vx - 2*R*cxy + R*R*vy) / (n * my*my)      # método delta
        resultados[g] = (R, var_R)

    efeito  = R[tratamento] - R[controle]
    ep      = raiz(var_R[tratamento] + var_R[controle])
    z       = efeito / ep
    p       = 2 * (1 - normal_cdf(abs(z)))
    ic      = (efeito - z_crit(alfa)*ep, efeito + z_crit(alfa)*ep)
    devolver efeito, ic, p

# Ajuste por covariável (métrica por unidade y, covariável x pré-período)
função ajustar_cuped(y, x, grupo):
    x_c   = x - média(x)                    # média sobre os dois grupos juntos
    theta = cov(y, x_c) / var(x_c)          # dados combinados
    devolver y - theta * x_c                # compare médias por grupo normalmente

# Unidades sem histórico: x = 0 e indicador tem_hist = 0 como segunda covariável
# Para razão com ajuste: ajustar numerador e denominador com covariáveis próprias
# (ou linearizar a razão por unidade: y_i = (num_i - R_ctrl*den_i) / média(den_ctrl))
# e aplicar CUPED sobre y_i.

# Multiplicidade: m hipóteses de decisão com p-valores p_1..p_m
função holm(ps, alfa):
    ordenar ps crescente → p_(1) ≤ ... ≤ p_(m)
    para k = 1..m:
        se p_(k) > alfa / (m - k + 1): parar; rejeitar só as hipóteses 1..k-1
    devolver conjunto rejeitado

# Regra de parada
se modo == "horizonte_fixo":
    analisar somente quando n_atingido >= n_planejado
senão se modo == "sequencial_sempre_valido":
    a cada lote: p_sempre_valido = min(p_sempre_valido_anterior, p_mistura_atual)
    parar quando p_sempre_valido <= alfa  ou  n >= n_maximo
```

## Referências
**Livros**

- Ron Kohavi, Diane Tang e Ya Xu, *Trustworthy Online Controlled Experiments*, capítulos sobre fundamentos estatísticos, variância e métricas de razão — https://experimentguide.com/ (página oficial do livro, aberta: capítulo 1 de amostra e índice de recursos; conteúdo estatístico dos capítulos não aberto: citado por conhecimento consolidado, e as regras de espiada, método delta e redução de variância são confirmadas pelos artigos abertos abaixo) — embasa: valor-p, poder, tratamento de extremos, multiplicidade e prática de relato.

**Artigos/papers**

- Alex Deng, Ya Xu, Ron Kohavi e Toby Walker, *Improving the Sensitivity of Online Controlled Experiments by Utilizing Pre-Experiment Data* (WSDM 2013) — https://www.exp-platform.com/Documents/2013-02-CUPED-ImprovingSensitivityOfControlledExperiments.pdf — embasa: fórmula do ajuste, redução de variância (1 − ρ²), escolha da covariável, tratamento de unidades sem histórico, risco de covariável pós-tratamento.
- Ramesh Johari, Leo Pekelis e David Walsh, *Always Valid Inference: Continuous Monitoring of A/B Tests* (versão estendida de "Peeking at A/B Tests", KDD 2017) — https://arxiv.org/pdf/1512.04922 — embasa: inflação do erro tipo I por monitoramento contínuo (mais de cinco vezes o nível nominal), valores-p e ICs sempre válidos, mSPRT e controle de FDR sequencial.
- Alex Deng, Ulf Knoblich e Jiannan Lu, *Applying the Delta Method in Metric Analytics: A Practical Guide with Novel Ideas* (KDD 2018) — https://alexdeng.github.io/public/files/kdd2018-dm.pdf — embasa: variância de métricas de razão, diferença entre unidade de análise e de randomização, experimentos por conglomerado.
- Ronald Wasserstein e Nicole Lazar, *The ASA Statement on p-Values: Context, Process, and Purpose* (2016) — https://www.amstat.org/asa/files/pdfs/p-valuestatement.pdf — embasa: seis princípios sobre o que o valor-p afirma e não afirma, relato completo e significância versus tamanho de efeito.

**Blogs**

- Evan Miller, *How Not To Run an A/B Test* — https://www.evanmiller.org/how-not-to-run-an-ab-test.html — embasa: problema da espiada, exemplo de 26% de falsos positivos, regra n ≈ 16σ²/δ², recomendação de não reportar significância durante o teste.
- Evan Miller, *Sequential A/B Testing* — https://www.evanmiller.org/sequential-ab-testing.html — embasa: regra sequencial de passeio aleatório, N como total de conversões, fronteiras 2√N (unilateral) e 2,25√N (bilateral), regra 1,5p + δ < 36%.
- Microsoft Research, *Deep Dive Into Variance Reduction* — https://www.microsoft.com/en-us/research/articles/deep-dive-into-variance-reduction/ — embasa: equivalência de CUPED com regressão ajustada, multiplicador efetivo de tráfego 1/(1 − R²), distinção entre ajuste e tratamento de extremos.

**Sites/guias de referência**

- Evan Miller, *Formulas for Bayesian A/B Testing* — https://www.evanmiller.org/bayesian-ab-testing.html — embasa: probabilidade de B superar A com priors Beta, posição de que a abordagem bayesiana dispensa tamanho de amostra pré-fixado (nota minoritária).
