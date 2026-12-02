---
assunto: componentes-comuns-de-produto
topico: relevancia-e-avaliacao-de-busca
resumo: "Como ordenar resultados de busca (pontuação lexical, pesos por campo, sinais de negócio, reordenação, busca híbrida) e como medir e melhorar a qualidade com julgamentos, métricas, comportamento e análise de consultas sem resultado."
quando_ler: "ao definir a ordenação de uma busca nova, ao ajustar pesos de campo ou sinais de negócio, ao montar conjunto de julgamentos e métricas, ou ao decidir por reordenação aprendida ou busca híbrida"
relacionados: [componentes-comuns-de-produto/06-fundamentos-de-busca-textual, componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice, componentes-comuns-de-produto/09-recursos-de-experiencia-de-busca, componentes-comuns-de-produto/17-eventos-de-analytics-de-produto, componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha]
---
# Relevância, ranqueamento e avaliação de busca

Pré-requisito: índice invertido e análise de texto em [06-fundamentos-de-busca-textual](./06-fundamentos-de-busca-textual.md). Facetas, autocompletar, tolerância a erros e permissões estão em [09-recursos-de-experiencia-de-busca](./09-recursos-de-experiencia-de-busca.md). Embeddings, RAG e avaliação de modelos estão em [ia-como-componente](../ia-como-componente/). Teste A/B como método está em [produto-ux-e-processo](../produto-ux-e-processo/). Recomendação (sem consulta explícita) está fora de escopo.

## Conceitos

**Relevância é uma propriedade do par (consulta, documento) em relação a uma necessidade de informação**, não do documento isolado. Um resultado é relevante se ajuda o usuário a concluir sua tarefa. A mesma cadeia de texto pode expressar necessidades diferentes (consulta ambígua), por isso "relevância" só é mensurável depois que se decide qual necessidade se quer atender. Relevância não vem pronta do motor de busca: a configuração padrão costuma produzir ordenação medíocre, e ajustá-la é trabalho de engenharia contínuo, com requisitos, medição e ciclo de melhoria.

**Pipeline típico de ranqueamento**

1. *Recuperação (matching)*: decide quais documentos são candidatos (todos os termos, qualquer termo, frase, filtros). Define o recall máximo possível: documento que não entra no conjunto candidato nunca será ordenado.
2. *Pontuação de primeira fase*: pontuação barata, calculada sobre o índice invertido para todos os candidatos (pontuação lexical por campo mais sinais de negócio).
3. *Reordenação (rescoring)*: modelo mais caro aplicado só aos N melhores da primeira fase (N típico de dezenas a poucas centenas), com mais atributos.
4. *Pós-processamento*: diversificação, agrupamento, fixação manual de itens, paginação.

**Pontuação lexical clássica**

- *Frequência do termo (tf)*: quantas vezes o termo aparece no documento (ou campo). Mais ocorrências indicam mais aderência, com retorno decrescente.
- *Frequência inversa de documento (idf)*: termos raros no corpus discriminam mais. Aproximação: `idf(t) = log((N - df(t) + 0.5) / (df(t) + 0.5))` ou `log(N / df(t))`, em que N é o total de documentos e df(t) o número de documentos que contêm t.
- *Saturação de tf*: a contribuição de um termo tem teto. O modelo dominante hoje (BM25) usa `tf / (k1 + tf)`, que tende a 1. Isso evita que repetir uma palavra 50 vezes domine a pontuação. Alternativas históricas (`tf` bruto, `1 + log(tf)`) não têm máximo assintótico.
- *Normalização por comprimento*: documento longo tem mais chance de conter o termo por acaso. Compara-se o comprimento `dl` com a média `avdl`.

BM25 combina os três. Para um documento d e consulta q:

```
B(d)        = (1 - b) + b * (dl / avdl)            # 0 <= b <= 1
tf'         = tf / B(d)
peso(t, d)  = idf(t) * tf' / (k1 + tf')            # equivale a idf * tf / (k1*B + tf)
score(q, d) = soma sobre t em q de peso(t, d)
```

`b = 0` desliga a normalização por comprimento, `b = 1` aplica normalização plena. `k1` controla a velocidade de saturação (k1 = 0 equivale a presença/ausência do termo; valor alto aproxima de tf linear). Faixas relatadas como razoáveis em muitos cenários: `0,5 < b < 0,8` e `1,2 < k1 < 2`. O modelo não fornece o valor ótimo: ele depende do tipo de documento e de consulta e **só se descobre medindo** contra julgamentos. Multiplicar o numerador por `(k1 + 1)` é uma variação comum que não altera a ordenação. Consulta com termo repetido pode tratar cada repetição como termo separado.

Para campos curtos e rígidos (título, nome, SKU), a normalização por comprimento costuma prejudicar: um título de 3 palavras não é "mais verboso" que outro de 4. Nesses campos, `b` baixo (ou zero) é o ponto de partida habitual.

**Pesos por campo.** Documentos têm estrutura (título, resumo, corpo, tags, texto âncora). Combinação ingênua: pontuar cada campo separadamente e somar com pesos (`w_titulo * score_titulo + w_corpo * score_corpo`). Isso trata o mesmo termo em campos distintos como evidências independentes. A formulação mais coerente (família BM25F) soma primeiro as frequências ponderadas entre campos, aplica a saturação **uma vez** sobre o total do termo e só então soma entre termos:

```
tf_total(t, d) = soma sobre campos s de  v_s * tf(t, s) / B_s        # B_s com b próprio por campo
peso(t, d)     = idf(t) * tf_total / (k1 + tf_total)
```

Consequência prática: com soma por campo, uma consulta de um termo que aparece em título e corpo recebe duas pontuações saturadas somadas, favorecendo documentos que repetem o termo em vários campos. Com combinação antes da saturação, o efeito é o de "mais evidência do mesmo termo", com retorno decrescente. Muitos motores oferecem apenas a soma por campo ou a variante "melhor campo + fração dos demais"; saiba qual a sua oferece antes de definir pesos.

**Sinais de negócio.** Atributos independentes da consulta que indicam qualidade ou valor: popularidade (visualizações, compras), recência, avaliação, disponibilidade, margem, qualidade do cadastro, autoridade (links, ações de usuários). Entram no cálculo como transformações limitadas, não como valores brutos. Formas úteis, para um atributo f:

- Logarítmica: `log(lambda + f)`.
- Racional (saturante): `f / (lambda + f)`.
- Sigmoide: `1 / (1 + exp(-lambda * (f - mu)))`.
- Decaimento por idade para recência: `exp(-ln(2) * idade / meia_vida)`.

Combinação aditiva `score_texto + w * V(f)` é mais controlável que multiplicativa, porque o efeito de `V(f)` é independente da escala da pontuação textual. Como a pontuação textual não é limitada nem comparável entre consultas, pesos de sinais calibrados para uma consulta distorcem outra: normalize ou avalie por consulta, e **valide pesos contra julgamentos**.

**Reforços e rebaixamentos.** Reforço (boost) multiplica ou soma pontuação quando uma condição vale (marca preferida, item em estoque, correspondência exata do nome). Rebaixamento (demotion) reduz (descontinuado, sem imagem, conteúdo de baixa qualidade). Diferem de filtros: filtro remove do conjunto candidato, rebaixamento só empurra para baixo. Preferir rebaixar a filtrar quando a regra for apenas "provável ruído".

**Reordenação em duas fases e aprendizado de ranqueamento (learning to rank, LTR).** Um modelo supervisionado recebe, para cada par (consulta, documento) do top-N, um vetor de atributos e produz uma nota final. Atributos: de documento (preço, idade, popularidade), de consulta (número de termos, tipo) e de par (pontuação lexical por campo, cobertura de termos, distância entre termos, similaridade semântica). O treino usa a lista de julgamentos como rótulo e otimiza, direta ou indiretamente, uma métrica de ordenação (nDCG, MAP). Famílias: *pointwise* (prevê a nota do par), *pairwise* (prevê qual de dois vem antes), *listwise* (otimiza a lista inteira). Modelos de árvores de decisão com gradiente (LambdaMART, listwise) são a escolha dominante para reordenar poucos candidatos com latência baixa. O treino ocorre fora do motor de busca; o motor só executa a inferência sobre o top-N.

**Busca híbrida.** Combina um recuperador lexical (termos exatos, raridade, identificadores) com um recuperador semântico (vetores de significado, sinônimos implícitos, paráfrases). Lexical falha com vocabulário diferente; semântico falha com termos exatos, siglas, códigos e nomes próprios. Combinar listas é um problema de fusão de rankings. Como pontuações lexicais e semânticas têm escalas incomparáveis, o método padrão e mais robusto é a **fusão por posição (reciprocal rank fusion, RRF)**:

```
RRF(d) = soma sobre rankings r  de  1 / (k + posicao_r(d))        # k = 60 na proposta original
```

`k` suaviza o impacto de posições altas atribuídas por um único sistema; o artigo original relata resultado quase plano para k entre 30 e 100 (a escolha "não é crítica"). RRF não exige calibrar pontuações, nem estado global, e foi relatado como superior ao melhor sistema individual em torno de 4 a 5% de MAP em média nos experimentos do artigo. Alternativa: normalizar pontuações (min-max ou z-score por consulta) e somar com pesos, o que dá mais controle, mas é sensível a outliers e exige ajuste. Detalhes de como gerar vetores e medir sua qualidade estão em [ia-como-componente](../ia-como-componente/).

**Avaliação offline.** Medir a qualidade sem usuários reais, repetidamente, a custo baixo. Ingredientes: (1) um conjunto de consultas representativas; (2) uma **lista de julgamentos** (judgment list): tuplas `(consulta, documento, nota)`; (3) uma métrica que transforma a lista ordenada de notas em um número; (4) um comparador de variantes (pontuação atual vs. nova), tratado como teste de regressão.

Escalas de nota: binária (0/1), graduada (comum 0 a 3 ou 0 a 4, necessária para métricas baseadas em ganho) e probabilística (0 a 1, típica de rótulos derivados de cliques).

Métricas (k = profundidade avaliada):

| Métrica | Fórmula | Mede | Usar quando |
|---|---|---|---|
| Precisão@k | relevantes no top-k / k | pureza do topo | uma página de resultados, nota binária |
| Recall@k | relevantes no top-k / total de relevantes | cobertura | recuperação de primeira fase, candidatos |
| MRR | média de `1 / posicao_do_1o_relevante` | rapidez até o primeiro acerto | busca de item único (navegacional) |
| MAP | média, entre consultas, da precisão média | qualidade de toda a lista, binária | muitos relevantes por consulta |
| DCG@k | soma de `ganho(nota_i) / log2(i + 1)` | ordem com notas graduadas e desconto por posição | notas graduadas |
| nDCG@k | `DCG@k / DCG@k da ordenação ideal` | DCG normalizado em 0 a 1, comparável entre consultas | métrica principal na maioria dos produtos |

`ganho(nota)` costuma ser `2^nota - 1` (enfatiza notas altas) ou a própria nota. Fixe a escolha e não a mude entre experimentos. O desconto logarítmico faz o topo pesar mais. Documento sem julgamento precisa de política explícita (tratar como 0 ou excluir e relatar a cobertura de julgamento), senão a métrica fica enviesada contra variantes que trazem documentos novos.

**Avaliação online.** Usa comportamento de usuários reais: taxa de clique, cliques por consulta, posição do primeiro clique, taxa de reformulação, abandono, conversão, tempo até o sucesso, taxa de consultas sem resultado. Cliques são ruidosos e enviesados: usuários clicam mais em posições altas independentemente da relevância (viés de posição), a apresentação influencia o clique (viés de apresentação) e a ausência de clique não prova irrelevância (o usuário pode nem ter visto o item). Cliques viram rótulos úteis só com correção de viés (modelos de clique, aleatorização controlada) e com mínimo de volume (taxa de clique 1,0 por causa de uma única impressão não significa nada). Sinais de conversão são mais confiáveis que clique. Experimentação controlada como método está em [produto-ux-e-processo](../produto-ux-e-processo/); eventos de busca para essas medidas estão em [17-eventos-de-analytics-de-produto](./17-eventos-de-analytics-de-produto.md).

**Consultas sem resultado e com resultado ruim.** Duas classes: *zero resultados* (conjunto candidato vazio) e *resultado ruim* (há resultados, sem cliques úteis, reformulação imediata). Causas de zero resultados: vocabulário diferente do catálogo (sinônimos, termos de domínio), erro de digitação, consulta específica demais ou com termos demais (combinação "todos os termos" falha), conteúdo inexistente, falha de indexação ([08-sincronizacao-e-reindexacao-do-indice](./08-sincronizacao-e-reindexacao-do-indice.md)), filtro ou permissão excluindo tudo. Tratamento: diagnosticar a causa por classe, corrigir na origem (sinônimos, correção ortográfica, enriquecimento de dados), relaxar a consulta quando vazia (remover termos opcionais um a um, aceitar correspondência parcial), e apresentar caminho de saída na interface.

**Processo contínuo.** Relevância não termina. Ciclo: coletar consultas reais, classificar (frequentes, intermediárias, cauda longa), julgar, medir linha de base, formular hipótese, alterar pesos ou regras, medir de novo offline, liberar gradualmente, monitorar online, repetir. Cada mudança de relevância é uma mudança de código com teste.

## Regras

1. **DEVE** medir antes de ajustar: montar um conjunto de consultas com julgamentos e uma linha de base numérica antes de alterar pesos. Porque: ajuste por impressão ("parece melhor") corrige uma consulta e quebra outras sem que ninguém perceba.
2. **DEVE** rodar a métrica sobre todo o conjunto a cada mudança de relevância e bloquear regressões, como teste automatizado. Porque: a ordenação é um sistema acoplado; cada ajuste local tem efeitos globais.
3. **DEVE** definir a necessidade de informação por consulta (o que o usuário quer ao digitar isso) antes de julgar resultados. Porque: sem intenção explícita, os avaliadores divergem e a nota perde significado.
4. **DEVE** usar notas graduadas e nDCG como métrica principal quando houver graus de utilidade (exato, bom, fraco, irrelevante). Porque: métricas binárias não distinguem trocar o melhor resultado pelo segundo melhor.
5. **DEVE** definir política explícita para documentos sem julgamento e relatar a cobertura de julgamento do top-k de cada variante. Porque: variantes que expõem documentos novos são penalizadas injustamente se "não julgado" virar "irrelevante" sem aviso.
6. **DEVE** limitar sinais de negócio com transformação saturante (log, racional, sigmoide) e normalizar a escala. Porque: popularidade bruta tem cauda pesada e uma consulta de pouca relevância textual passa a ser dominada por itens populares.
7. **DEVE** manter a relevância textual como fator dominante da ordenação e usar sinais de negócio para desempate e ajuste fino, salvo requisito de negócio explícito. Porque: o usuário julga o resultado pela aderência à consulta; reforços fortes demais produzem resultados que parecem aleatórios.
8. **DEVE** tratar os parâmetros do modelo lexical (saturação, normalização por comprimento, pesos de campo) como hiperparâmetros a calibrar contra julgamentos, por tipo de campo. Porque: os valores ideais dependem do tipo de documento e de consulta; valores padrão são ponto de partida.
9. **DEVE** registrar por consulta: texto normalizado, número de resultados, posições clicadas, reformulações, filtros ativos e versão da configuração de ranqueamento. Porque: sem esse registro não há como detectar consultas ruins nem correlacionar mudança de relevância com resultado.
10. **DEVE** monitorar a taxa de consultas sem resultado e listar as mais frequentes (por volume) em revisão periódica. Porque: poucas consultas frequentes respondem por boa parte da frustração e costumam ter correção simples (sinônimo, correção, dado faltante).
11. **DEVE** nunca vazar documento que o usuário não pode ver para dentro de métricas, julgamentos ou análises exibidas a quem não tem permissão. Porque: julgamentos e registros de consulta são dados de produção e herdam as restrições de acesso (ver [09-recursos-de-experiencia-de-busca](./09-recursos-de-experiencia-de-busca.md)).
12. **DEVERIA** montar o conjunto de julgamentos estratificado: consultas frequentes (cabeça), intermediárias e raras (cauda), mais consultas navegacionais, ambíguas e sem resultado. Porque: uma amostra só da cabeça esconde a maior parte da diversidade de consultas.
13. **DEVERIA** combinar fontes de julgamento (avaliadores humanos treinados, especialistas de domínio, sinais de comportamento) e comparar as fontes entre si. Porque: nenhuma fonte é verdade absoluta; humanos divergem e têm viés de posição, comportamento é ruidoso e enviesado.
14. **DEVERIA** medir concordância entre avaliadores (por exemplo, kappa) em uma amostra duplicada, e revisar critérios se for baixa. Porque: se humanos não concordam, nenhuma métrica baseada neles discrimina variantes.
15. **DEVERIA** pedir julgamento sem exibir a posição atual do resultado e com uma escala com critério escrito para cada nota. Porque: reduz viés de posição e variação entre avaliadores.
16. **DEVERIA** começar por pontuação lexical com pesos por campo e poucos sinais, e só adicionar reordenação aprendida quando a linha de base estagnar. Porque: LTR exige julgamentos, atributos estáveis, treino, monitoração e retreino; custa muito mais.
17. **DEVERIA** usar fusão por posição para combinar recuperadores lexical e semântico antes de investir em calibração de pontuações. Porque: não depende de escalas comparáveis e é difícil de superar sem dados de treino.
18. **DEVERIA** relaxar consultas com zero resultado de forma controlada (remover termo opcional, aceitar correspondência parcial) e ordenar resultados que casam todos os termos antes dos que casam menos. Porque: evita beco sem saída sem degradar consultas que já funcionam.
19. **DEVERIA** versionar configuração de ranqueamento, conjunto de julgamentos e resultados de métricas, ligados a cada liberação. Porque: permite reproduzir uma medição e reverter uma mudança ruim.
20. **EVITAR** reforços manuais por consulta como solução padrão. Porque: não generalizam para a cauda longa, acumulam dívida e se tornam obsoletos quando o catálogo muda; use para casos de negócio explícitos e com dono e data de revisão.
21. **EVITAR** treinar o modelo de reordenação com rótulos de clique bruto sem correção de viés de posição. Porque: o modelo aprende a reproduzir a ordenação atual, não a relevância.
22. **EVITAR** ajustar pesos olhando poucas consultas "de demonstração". Porque: sobreajuste a exemplos visíveis; mantenha conjunto de validação separado do usado para ajuste.
23. **EVITAR** comparar pontuações brutas entre consultas ou entre recuperadores distintos. Porque: a escala da pontuação lexical depende do corpus, do número e da raridade dos termos da consulta.
24. **EVITAR** usar a taxa de clique isolada como medida de qualidade. Porque: o clique mede atratividade e posição; um resultado enganoso também recebe clique.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Busca nova, sem tráfego nem julgamentos | Pontuação lexical padrão com pesos por campo (título > resumo > corpo), 30 a 100 consultas julgadas à mão | Ajuste fino com a lista de julgamentos existente |
| Campo curto e rígido (título, nome, código) | Reduzir ou desligar normalização por comprimento nesse campo | Manter normalização plena em campos longos |
| Termo aparece em vários campos | Combinar evidência entre campos antes da saturação, se o motor permitir | Usar "melhor campo + fração dos demais" para evitar soma inflada |
| Precisa de popularidade ou recência | Somar transformação saturante do sinal com peso pequeno, validar por julgamento | Não usar o sinal se não melhorar a métrica |
| Conteúdo sensível ao tempo (notícia, vaga) | Decaimento exponencial por idade com meia-vida por tipo | Sem decaimento para conteúdo perene |
| Conjunto de julgamentos graduados disponível | nDCG@k como métrica principal, MRR para consultas navegacionais | Precisão@k e MRR com notas binárias |
| Tráfego alto e cliques abundantes | Derivar julgamentos de comportamento com correção de viés, validar contra amostra humana | Julgamento humano ou de especialista |
| Tráfego baixo ou domínio especializado | Julgamento humano com critérios escritos | Misturar com sinais de comportamento quando acumular volume |
| Qualidade lexical plana e há julgamentos suficientes (milhares de pares, atributos úteis) | Reordenar top-N com modelo aprendido (árvores com gradiente, listwise) | Continuar a ajustar pesos e sinais manualmente |
| Consultas com vocabulário diferente do conteúdo, paráfrases, perguntas | Adicionar recuperador semântico e fundir por posição | Sinônimos curados e correção ortográfica (mais barato) |
| Consultas por código, sigla, nome exato | Garantir correspondência exata com peso alto, independentemente do semântico | Híbrida com fusão ponderada |
| Híbrida sem dados para treinar | Fusão por posição com constante padrão (cerca de 60) | Calibração por normalização de pontuação, se houver julgamentos |
| Muitos zero resultados por vocabulário | Sinônimos e correção ortográfica, depois relaxamento | Revisar dados faltantes e indexação |
| Zero resultados por conteúdo inexistente | Mensagem clara, consultas alternativas, caminho de saída | Medir como necessidade não atendida para o produto |
| Julgamento caro | Julgar primeiro as consultas de maior volume e as de pior desempenho online | Amostragem estratificada completa depois |

> Nota (posição minoritária): parte da prática da área defende começar por julgamentos implícitos (comportamento) por serem baratos e escaláveis. A posição dominante, adotada aqui, é validar qualquer rótulo implícito contra uma amostra humana e corrigir viés de posição, porque cliques medem atratividade percebida e não utilidade.

> Nota (posição minoritária): alguns adotam soma de pontuações por campo como padrão pela simplicidade; a fundamentação do modelo de campos recomenda combinar frequências antes da saturação. Na prática, se o motor só oferece soma por campo, a diferença se compensa com calibração contra julgamentos.

> Nota (limite de generalização): constantes citadas (valores típicos de saturação, normalização e fusão) vêm de experimentos em coleções de texto de referência e servem como ponto de partida, não como valor final.

## Checklist

**Ao planejar**

- [ ] Definir, por tipo de consulta (navegacional, informacional, exploratória, por código), o que é um bom resultado e quem decide.
- [ ] Escolher campos pesquisáveis e a ordem de importância entre eles; definir normalização de comprimento por campo.
- [ ] Listar sinais de negócio candidatos e como cada um será transformado (log, racional, sigmoide, decaimento), com peso máximo permitido.
- [ ] Definir conjunto de consultas: amostra estratificada de logs reais (cabeça, intermediárias, cauda) mais consultas críticas de negócio.
- [ ] Definir escala de notas, critérios escritos por nota, política para documento não julgado e quem julga.
- [ ] Escolher métrica principal (nDCG@k é o padrão) e métrica de apoio (MRR, precisão@k, recall@k da recuperação).
- [ ] Definir instrumentação: consulta, número de resultados, cliques com posição, reformulações, versão da configuração.
- [ ] Definir limites de operação: latência da reordenação, tamanho do top-N, custo de retreino se houver modelo aprendido.
- [ ] Decidir quando introduzir reordenação aprendida e busca híbrida (critério mensurável, não impressão).

**Ao revisar**

- [ ] A linha de base numérica existe e a mudança é comparada a ela em todo o conjunto, não só em consultas escolhidas?
- [ ] Há consultas que pioraram? Foram examinadas, por posição e por classe de consulta?
- [ ] A cobertura de julgamento do top-k está informada e é aceitável?
- [ ] Sinais de negócio estão limitados e não dominam consultas de baixa relevância textual?
- [ ] Parâmetros foram calibrados em conjunto de ajuste e confirmados em conjunto separado?
- [ ] Reforços manuais têm dono, motivo e data de revisão?
- [ ] A taxa de zero resultados e as principais consultas vazias foram analisadas neste ciclo?
- [ ] Os rótulos de comportamento foram corrigidos para viés e conferidos contra amostra humana?
- [ ] Há plano de reversão e versão registrada da configuração de ranqueamento?
- [ ] Julgamentos e registros de consulta respeitam permissões e privacidade?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Ajuste de pesos feito consulta a consulta, sem métrica global | Montar conjunto de julgamentos, medir linha de base e comparar toda mudança |
| "Melhorou para a consulta do chefe" e piorou o restante sem ninguém notar | Teste de regressão automático sobre o conjunto inteiro antes de liberar |
| Itens populares dominam qualquer consulta | Transformação saturante, peso limitado, normalização, validação por julgamento |
| Documento com palavra repetida muitas vezes sobe ao topo | Saturação de tf; verificar parâmetro de saturação e detecção de spam |
| Documentos longos sempre vencem (ou sempre perdem) | Revisar normalização de comprimento por campo |
| Título curto perde para corpo longo | Peso de campo maior no título e normalização reduzida nesse campo |
| Resultado exato do nome do produto não aparece no topo | Reforço para correspondência exata ou de frase no campo de nome |
| Pontuações de dois recuperadores somadas diretamente | Fusão por posição ou normalização por consulta antes de somar |
| Modelo de reordenação treinado com cliques brutos | Corrigir viés de posição, usar julgamento humano de amostra, modelos de clique |
| Reordenação aprendida adotada sem julgamentos nem atributos estáveis | Adiar; melhorar lexical, sinônimos e dados primeiro |
| Zero resultados tratado só na interface ("sem resultados") | Analisar causa (vocabulário, digitação, dado faltante, indexação) e corrigir na origem |
| Redirecionar zero resultados para populares sem explicar | Mostrar claramente que não há resultado e oferecer consultas alternativas e correção |
| Taxa de clique como único indicador de saúde | Combinar com reformulação, abandono, conversão, tempo até o sucesso |
| Conjunto de julgamentos montado só com consultas da cabeça | Estratificar, incluir cauda, navegacionais e ambíguas |
| Julgamentos nunca atualizados enquanto o catálogo muda | Revisão periódica; remover documentos inexistentes, rejulgar amostra |
| Avaliadores veem a posição original e confirmam a ordenação atual | Julgar fora da visão em lista, com critérios escritos |
| Lista de reforços manuais com centenas de regras sem dono | Reduzir para casos de negócio explícitos, revisão com data |
| Métrica melhora offline e piora online | Verificar viés no conjunto de julgamentos, lacunas de cobertura e representatividade |

## Exemplo agnóstico

Esquema neutro de configuração de ranqueamento, avaliação offline e fusão. Pseudocódigo.

```
# 1. Pontuação de primeira fase (por documento d, consulta q)
campos = {
  titulo:   { peso: 3.0, b: 0.2 },    # curto, normalização fraca
  resumo:   { peso: 1.5, b: 0.6 },
  corpo:    { peso: 1.0, b: 0.75 },
}
K1 = 1.2

funcao score_texto(q, d):
  total = 0
  para cada termo t em termos(q):
    tf_comb = 0
    para cada campo s em campos:
      B = (1 - s.b) + s.b * (comprimento(d, s) / comprimento_medio(s))
      tf_comb += s.peso * tf(t, d, s) / B
    total += idf(t) * tf_comb / (K1 + tf_comb)
  retornar total

funcao V_popularidade(d):   retornar log(1 + d.visualizacoes) / log(1 + MAXIMO_VISUALIZACOES)   # 0..1
funcao V_recencia(d):       retornar exp(-ln(2) * idade_em_dias(d) / 180)                       # meia-vida de 180 dias

funcao score_1a_fase(q, d):
  retornar score_texto(q, d) + 0.8 * V_popularidade(d) + 0.5 * V_recencia(d)
  # pesos pequenos; calibrados contra julgamentos; conferir que nao invertem consultas de alta aderencia textual

# 2. Reordenação opcional do top-N
candidatos = top(N=100, por=score_1a_fase)
para cada d em candidatos:
  d.vetor = [score_texto_por_campo(q,d), cobertura_termos(q,d), V_popularidade(d), V_recencia(d), tamanho_consulta(q)]
final = ordenar(candidatos, por=modelo_aprendido(d.vetor))        # treino off-line sobre a lista de julgamentos

# 3. Fusão lexical + semântico por posição
funcao rrf(rankings, k=60):
  s = {}
  para cada ranking r em rankings:
    para pos, d em enumerar(r, comecando_em=1):
      s[d] = s.get(d, 0) + 1 / (k + pos)
  retornar ordenar_por_valor_desc(s)

# 4. Avaliação offline
# julgamentos: lista de (consulta, doc_id, nota 0..3)
funcao ganho(nota):  retornar 2**nota - 1
funcao dcg(notas, k): retornar soma(ganho(notas[i]) / log2(i + 2) para i em 0..min(k, len(notas)) - 1)

funcao ndcg(consulta, resultados, julgamentos, k=10):
  notas = [julgamentos.get((consulta, r), NAO_JULGADO) para r em resultados[:k]]
  nao_julgados = contar(NAO_JULGADO em notas)                        # reportar cobertura
  notas = [0 se n == NAO_JULGADO senao n para n em notas]
  ideal = ordenar_desc(todas_as_notas_julgadas(consulta))[:k]
  se dcg(ideal, k) == 0: retornar None                                # consulta sem documento relevante conhecido: excluir
  retornar (dcg(notas, k) / dcg(ideal, k), nao_julgados)

# teste de regressão
base  = media(ndcg(q, buscar(q, config_atual))  para q em consultas)
nova  = media(ndcg(q, buscar(q, config_nova))   para q em consultas)
falhar_se nova < base - TOLERANCIA
falhar_se existe q com queda > LIMITE_POR_CONSULTA e q em CONSULTAS_CRITICAS

# 5. Análise de consultas sem resultado (por período)
para cada consulta normalizada c:
  agregar: volume, taxa_zero_resultados, taxa_reformulacao, taxa_abandono
relatorio = top(50, por=volume, filtro=taxa_zero_resultados > 0.5)
para cada item do relatorio, classificar causa:
  { vocabulario_diferente | digitacao | especifico_demais | conteudo_inexistente | falha_de_indexacao | filtro_ou_permissao }
# ação por causa: sinonimo | correcao | relaxar | pedido_de_conteudo | corrigir_indexacao | explicar_ao_usuario
```

## Referências

**Livros**

- Doug Turnbull e John Berryman, *Relevant Search*, página oficial e capítulo 1 — https://www.manning.com/books/relevant-search e https://livebook.manning.com/book/relevant-search/chapter-1 — embasa: relevância como trabalho de engenharia contínuo, configuração padrão como ponto de partida, ciclo de melhoria mensurável e colaboração com o negócio. Só a descrição e o início do capítulo 1 foram abertos; o conteúdo de capítulos de pontuação e avaliação é citado por conhecimento consolidado (não aberto: citado por conhecimento consolidado), confirmado nas demais fontes abaixo.
- Christopher Manning, Prabhakar Raghavan e Hinrich Schütze, *Introduction to Information Retrieval*, caps. 6 (pontuação, tf-idf), 8 (avaliação) e 15 (aprendizado de ranqueamento) — (não aberto: citado por conhecimento consolidado; o site do livro recusou conexão durante a pesquisa) — embasa: definições de tf, idf, precisão@k, MAP e a necessidade de coleção de teste com julgamentos; confirmado pelos artigos de Robertson e Zaragoza e de Cormack et al. e pelas páginas de julgamentos abaixo.

**Artigos/papers**

- Stephen Robertson e Hugo Zaragoza, *The Probabilistic Relevance Framework: BM25 and Beyond*, seções 3.4 a 3.8 — https://staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf — embasa: fórmula BM25, saturação de tf, normalização suave por comprimento, faixas típicas de parâmetros, combinação de campos antes da saturação, transformações de sinais não textuais (log, racional, sigmoide).
- Gordon Cormack, Charles Clarke e Stefan Büttcher, *Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods*, SIGIR 2009 — http://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf — embasa: fórmula RRF, constante 60, insensibilidade à escolha da constante, vantagem de 4 a 5% sobre fusão alternativa e melhor sistema individual, fusão sem calibrar pontuações.
- Kalervo Järvelin e Jaana Kekäläinen, *Cumulated Gain-Based Evaluation of IR Techniques*, ACM TOIS 2002 — (não aberto: citado por conhecimento consolidado; a abertura do PDF falhou) — embasa: DCG, nDCG, desconto por posição e ganho graduado.

**Blogs**

- Doug Turnbull, *What is a judgment list?* — https://softwaredoug.com/blog/2021/02/21/what-is-a-judgment-list — embasa: definição de lista de julgamentos, escalas binária, categórica e probabilística, fontes explícita, por multidão e implícita, armadilhas (cliques brutos, não julgados), uso com DCG como teste de regressão.
- Elastic Search Labs, *Cracking the code on search quality: The role of judgment lists* — https://www.elastic.co/search-labs/blog/judgment-lists — embasa: vieses de avaliadores humanos (posição, fadiga, ambiguidade), ruído e viés de cliques, necessidade de notas graduadas para nDCG, combinar fontes explícitas e implícitas.

**Sites/guias de referência**

- Documentação de aprendizado de ranqueamento do Elasticsearch 8.19 — https://www.elastic.co/guide/en/elasticsearch/reference/8.19/learning-to-rank.html — embasa: reordenação de segunda fase sobre primeira fase simples, tipos de atributo (documento, consulta, par), treino sobre lista de julgamentos otimizando nDCG ou MAP, modelos de árvores com gradiente (LambdaMART), equilíbrio de exemplos para reduzir sobreajuste, treino fora do motor.
- Documentação do Algolia, *Empty or insufficient results* — https://www.algolia.com/doc/guides/managing-results/optimize-search-results/empty-or-insufficient-results.md — embasa: técnicas contra zero resultados (sinônimos, relaxamento removendo palavras, correspondência parcial, revisão de analytics) e ressalva de que relaxar altera a ordenação.
- Nielsen Norman Group, *Search: No Results SERP* — https://nngroup.com/articles/search-no-results-serp/ — embasa: tornar óbvio que não há resultados, oferecer caminho de saída (consulta editável, alternativas, correção) e evitar tom irônico.
