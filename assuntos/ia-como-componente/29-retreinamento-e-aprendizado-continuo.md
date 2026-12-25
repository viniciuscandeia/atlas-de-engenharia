---
assunto: ia-como-componente
topico: retreinamento-e-aprendizado-continuo
resumo: "Como manter um modelo de aprendizado de máquina atualizado com segurança: gatilhos, treino do zero vs. incremental, janela de dados, portões de validação, promoção e reversão, rótulos e laços de realimentação."
quando_ler: "ao decidir quando e como retreinar um modelo em produção, ao desenhar um pipeline de treinamento contínuo ou ao suspeitar que o modelo aprende com as próprias saídas"
relacionados: [ia-como-componente/26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina, ia-como-componente/27-serving-de-modelos-em-producao, ia-como-componente/28-drift-e-monitoramento-de-modelos, ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/10-avaliacao-online-e-feedback-em-producao, ia-como-componente/06-escolha-e-adaptacao-de-modelos, ia-como-componente/30-ia-responsavel]
---
# Retreinamento e aprendizado contínuo

## Conceitos

**Por que retreinar.** Um modelo de aprendizado de máquina (AM) clássico codifica a relação entre entradas e saídas observada em um período. O mundo muda (distribuição das entradas, definição do alvo, comportamento dos usuários, upstream de dados), e o desempenho decai. Retreinar é o mecanismo de manutenção que devolve o modelo à realidade. Detectar a mudança é assunto de [drift e monitoramento](./28-drift-e-monitoramento-de-modelos.md); este tópico trata do que fazer depois e de como fazer com segurança.

**Retreinamento é um lançamento, não uma tarefa.** Cada modelo novo é uma mudança de comportamento em produção, com o mesmo risco de uma versão nova de software. Por isso o retreinamento exige pipeline automatizado, portões de validação, comparação com o modelo vigente, promoção gradual e reversão (ver [ciclo de vida](./26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina.md), [serving](./27-serving-de-modelos-em-producao.md) e [versionamento](./07-versionamento-de-prompts-e-modelos.md)).

**Treinamento sem estado (do zero, "stateless").** Cada rodada inicializa o modelo e treina sobre uma janela de dados. É a prática dominante: simples, reprodutível, permite mudar arquitetura e atributos. Custa mais dados e computação por rodada.

**Treinamento com estado (incremental, "stateful", aprendizado contínuo).** O modelo vigente é o ponto de partida e treina apenas com dados novos. Usa menos dados e computação por atualização, e permite frequência alta. Não serve para mudar arquitetura ou conjunto de atributos (isso exige treino do zero) e exige linhagem de modelos (qual modelo derivou de qual) e atributos reprodutíveis no tempo. Aprendizado contínuo trata de *como* se atualiza; a *frequência* passa a ser um parâmetro ajustável.

**Aprendizado contínuo e esquecimento.** Atualizar só com dados recentes pode apagar o que o modelo sabia sobre regimes raros ou sazonais ("esquecimento catastrófico"). A mitigação é misturar amostras antigas (reservatório ou reponderação) e manter conjuntos de avaliação que cobrem o passado.

**Gatilhos de retreinamento.** Cinco formas de iniciar o pipeline: sob demanda (manual), por agenda, por disponibilidade de novos dados, por degradação de desempenho medida e por mudança significativa de distribuição (drift). Gatilho por desempenho exige rótulos; gatilho por drift de atributos é o sinal disponível quando os rótulos demoram.

**Janela de dados.** Intervalo de dados usado em cada treino (última hora, semana, seis meses, tudo). Janela curta acompanha mudança rápida mas perde amostras raras; janela longa dá volume mas carrega comportamento obsoleto. Alternativas: descartar blocos antigos, reponderar (peso decrescente com a idade) ou manter histórico completo só para classes raras.

**Modelo vigente, candidato, campeão e desafiante.** O modelo em produção é o campeão; o recém-treinado é o candidato ou desafiante. Só vira campeão ao passar por portões offline (métricas, fatias, prontidão) e online (sombra, canário, teste A/B ou algoritmo de bandido).

**Rótulos.** O retreinamento é limitado pela vazão e pela qualidade dos rótulos. Rótulos naturais vêm do comportamento (clique, compra, inadimplência observada) e chegam com atraso variável; rótulos manuais vêm de anotação humana e custam; rótulos fracos ou proxies são baratos e ruidosos.

**Laço de realimentação.** As decisões do modelo mudam os dados que ele verá depois. Exemplos: previsão de demanda baixa reduz vendas e "confirma" a previsão; fraude bloqueada não gera rótulo verdadeiro; ranking posiciona itens e o clique reflete a posição. Treinar só nos dados gerados sob o próprio modelo cristaliza o viés e reduz a exploração.

## Regras

1. **DEVE** definir o retreinamento como pipeline automatizado e versionado (extração, validação de dados, treino, avaliação, validação do modelo, registro, entrega, monitoramento), com o mesmo código em desenvolvimento e produção. Porque: retreino manual e ad hoc perde mudanças feitas na experimentação e gera erros difíceis de rastrear.
2. **DEVE** planejar desde o primeiro lançamento que o modelo será retreinado e relançado repetidamente, mantendo o pipeline fácil de copiar e de verificar. Porque: o modelo que não pode ser retreinado com segurança vira dívida técnica quando o mundo muda.
3. **DEVE** medir a taxa de decaimento antes de fixar a frequência: reavaliar o modelo em janelas posteriores ao treino (dia, semana, trimestre) e observar quando o desempenho cai abaixo do limite de aceitação. Porque: frequência definida por intuição gera custo sem ganho ou degradação não percebida.
4. **DEVE** exigir um portão de validação de dados antes do treino que distinga dois casos: quebra de esquema (parar o pipeline e alertar humano) e mudança estatística dos valores (permitir ou disparar o retreino). Porque: treinar sobre dado corrompido produz um candidato ruim que pode passar despercebido.
5. **DEVE** avaliar o candidato contra o modelo vigente sobre o mesmo conjunto de teste posterior à janela de treino, e promover apenas se for melhor ou equivalente nos critérios definidos. Porque: a métrica absoluta não diz se houve regressão em relação ao que já está servindo.
6. **DEVE** avaliar o candidato por fatias (segmentos, regiões, classes raras, grupos sensíveis) e não só pelo agregado. Porque: ganho global pode esconder piora grave em um subgrupo.
7. **DEVE** medir a diferença de predições entre candidato e modelo vigente antes de qualquer usuário ser exposto; um modelo comparado consigo mesmo deve mostrar diferença quase nula. Porque: valida a cadeia de comparação e antecipa o impacto da troca.
8. **DEVE** usar divisão temporal (treino no passado, teste no futuro) e nunca partição aleatória para dados com dependência temporal. Porque: a partição aleatória vaza informação do futuro e superestima o desempenho.
9. **DEVE** executar uma verificação de sanidade do artefato antes de exportá-lo (métrica em dados retidos, contrato de entrada e saída, resultado idêntico após conversão de formato, orçamento de latência e memória). Porque: falha em modelo exposto a usuários é incidente.
10. **DEVE** registrar metadados de cada execução: versões de código, dados e componentes, parâmetros, ponteiros para artefatos intermediários, métricas de treino e teste e ponteiro para o modelo anterior. Porque: viabilizam reprodução, comparação, retomada do último passo bem-sucedido e reversão.
11. **DEVE** promover em estágios (ambiente de teste, pré-produção, produção) e expor o candidato ao tráfego real gradualmente (modo sombra, canário ou teste A/B) antes de 100% do tráfego. Porque: o conjunto offline nunca reproduz toda a distribuição de produção.
12. **DEVE** manter reversão imediata para o modelo anterior (ponteiro nos metadados, artefato preservado, roteamento reversível) e um critério automático de reversão por métrica de produção. Porque: a reversão é a rede de segurança de qualquer promoção.
13. **DEVE** registrar em produção os atributos exatamente como foram usados na predição e usá-los no treino seguinte ("treinar como serve"). Porque: elimina a diferença entre treino e serving (training-serving skew) causada por junções que mudam no tempo e por reimplementação de lógica.
14. **DEVE** reservar uma fração pequena de tráfego sem filtro ou sem decisão do modelo (por exemplo, cerca de 1%, ou uma amostra suficiente de milhares de exemplos) para gerar dados de treino não enviesados e medir o desempenho real. Porque: é a única forma de romper o laço de realimentação em filtros e rankings.
15. **DEVE** registrar a decisão final tomada (incluindo substituições humanas ou por regra) e a pontuação do modelo junto de cada exemplo. Porque: sem isso não se distingue o que o modelo previu do que de fato ocorreu.
16. **DEVE** garantir que o gatilho por drift ou por desempenho não reinicie o pipeline em laço contínuo: aplicar limite mínimo de intervalo e teto de execuções. Porque: gatilho oscilante gera custo e promoções sucessivas sem observação.
17. **DEVERIA** começar com retreinamento por agenda (simples, previsível) ancorada no decaimento medido, e adicionar gatilhos por desempenho ou drift como verificação: antecipar uma rodada ou dispensar uma planejada. Porque: a agenda é robusta quando os rótulos demoram e o monitoramento ainda é imaturo.
18. **DEVERIA** testar empiricamente a janela: acrescentar dados em incrementos a um conjunto fixo e testar em retenção posterior ao ponto de decaimento, até a qualidade parar de melhorar. Porque: a janela útil costuma ser menor do que se supõe e dados antigos podem piorar o resultado em contextos de mudança rápida.
19. **DEVERIA** adotar treinamento incremental apenas quando o custo ou a latência de atualização do treino do zero for o gargalo e houver infraestrutura de linhagem e atributos reprodutíveis. Porque: o salto de complexidade é grande e a maioria dos modelos não decai a ponto de exigir atualização horária.
20. **DEVERIA** manter um treino do zero periódico mesmo com atualização incremental, como âncora contra acúmulo de erro e para incorporar mudanças de arquitetura e atributos. Porque: a cadeia incremental propaga deriva e viés sem ponto de reinício.
21. **DEVERIA** acoplar a frequência dos modelos dependentes: se o modelo B consome representações do modelo A, atualizar B quando A mudar. Porque: o modelo dependente degrada silenciosamente quando a entrada muda de semântica.
22. **DEVERIA** monitorar a tabela de entrada e as estatísticas de cada atributo (junções obsoletas, atributo constante, valores ausentes) como parte do pipeline, não só a métrica final. Porque: tabelas desatualizadas corroem o desempenho de forma gradual e silenciosa.
23. **DEVERIA** definir um orçamento de rótulos (volume, atraso, custo, qualidade) e uma política de amostragem para anotação humana (incerteza alta, discordância, aleatória, classes raras). Porque: o rótulo é o recurso escasso do laço de aprendizado.
24. **DEVERIA** medir a qualidade dos rótulos (concordância entre anotadores, auditoria por amostra, conjunto de ouro) e tratar o ruído antes de treinar. Porque: rótulos ruidosos contínuos degradam cada candidato.
25. **DEVERIA** usar regularização mais forte, atributos de posição ou exposição separados do restante do modelo e exploração controlada (aleatorização, bandidos) quando o modelo influencia o que será observado. Porque: reduz o viés de posição e a cristalização do comportamento atual.
26. **DEVERIA** colocar etapa de aprovação humana antes da promoção em domínios regulados ou de alto impacto, com relatório de métricas, fatias e explicabilidade. Porque: a promoção automática sem revisão é inadequada onde há responsabilidade formal (ver [IA responsável](./30-ia-responsavel.md)).
27. **EVITAR** retreinar por reflexo a cada alerta de drift. Porque: a maior parte das mudanças estatísticas é benigna, e o retreino tem custo de computação, rótulos, validação e aprovação.
28. **EVITAR** treinar exclusivamente com dados gerados sob o próprio modelo em produção. Porque: o modelo aprende a reproduzir as próprias decisões e deixa de ver o que decidiu não mostrar.
29. **EVITAR** reutilizar o mesmo conjunto de teste indefinidamente para aprovar candidatos. Porque: seleção repetida sobre o mesmo teste superajusta a decisão; renovar e curar o conjunto com dados recentes.
30. **EVITAR** descartar o estado de validação ao automatizar: o pipeline automático não pode ter portão mais fraco que o processo manual que substitui. Porque: a automação multiplica o efeito de um candidato ruim.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Rótulos chegam mais rápido que o modelo decai e o decaimento é conhecido | Retreino por agenda ancorada no decaimento medido | Retreinar assim que um lote suficiente de rótulos novos chegar (gatilho por dados) |
| Rótulos demoram mais que o decaimento | Gatilho por drift de atributos e de predições como proxy, mais agenda de segurança | Aceitar desempenho menor, usar regras híbridas ou cascata de modelos com cadências diferentes |
| Queda de métrica de negócio com rótulos disponíveis | Gatilho por desempenho com limite derivado do custo da queda | Investigar causa raiz em upstream antes de retreinar (esquema, pipeline, alvo) |
| Esquema de dados quebrou | Parar o pipeline e alertar | Se só os valores mudaram, seguir com o retreino |
| Mudança de arquitetura, atributos ou alvo | Treino do zero | Atualização incremental se o espaço de atributos for o mesmo |
| Custo ou prazo do treino do zero é o gargalo e há linhagem e atributos reprodutíveis | Treino incremental com treino do zero periódico de âncora | Manter treino do zero em agenda menos frequente |
| Volume baixo de dados ou tráfego baixo | Agenda longa, treino do zero, janela ampla | Não investir em frequência alta |
| Contexto muda rápido (preços, fraude, tendências) | Janela curta, reponderação por idade, frequência alta | Janela longa com sazonalidade explícita nos atributos |
| Contexto tem regimes raros ou sazonais importantes | Misturar amostras antigas ou reservatório; avaliar em fatias de regime | Janela recente pura (aceitar risco de esquecimento) |
| Candidato melhor que o vigente no offline e em fatias | Modo sombra, depois canário, depois ampliação gradual | Rejeitar e registrar o motivo |
| Tráfego grande e feedback rápido, com modelos concorrentes | Teste A/B ou bandido (alocação por desempenho corrente) | Modo sombra com métrica indireta |
| Feedback é lento (rótulo em semanas) | Teste A/B com janela longa; bandido só se o ciclo permitir | Avaliação retrospectiva com dados retidos e canário curto de segurança |
| Domínio regulado ou alto impacto | Aprovação humana antes de promover | Promoção automática com portões e reversão automática |
| O modelo filtra ou ranqueia o que gera dados futuros | Retenção sem filtro (cerca de 1%) mais exploração controlada | Registrar exposição e usar correção de viés se a retenção for inviável |
| Métrica de produção do candidato degrada após promoção | Reverter ao modelo anterior pelo ponteiro registrado | Manter e acompanhar se a queda ficar dentro da tolerância |
| Modelo de linguagem como componente | Ajuste fino é escolha de [adaptação de modelos](./06-escolha-e-adaptacao-de-modelos.md); aqui só a disciplina de validar e promover | Tratar prompt e modelo como versões ([versionamento](./07-versionamento-de-prompts-e-modelos.md)) |

> Nota (posição minoritária): parte da literatura defende que o aprendizado contínuo com estado deve ser o destino de todo sistema maduro, com atualização horária ou por evento. A posição dominante na prática é treino sem estado em agenda, porque a maioria dos modelos não decai tão rápido, o tráfego não justifica e a infraestrutura de linhagem e atributos reprodutíveis é cara. Adote o incremental quando o custo medido o justificar.

> Nota (posição minoritária): alguns autores veem o gatilho por drift como a forma preferida de retreinar. A posição dominante o trata como sinal antecipado, a confirmar por desempenho ou por teste, porque a maior parte das mudanças estatísticas é benigna e o monitoramento de milhares de atributos gera muitos alertas falsos.

## Checklist

**Ao planejar**

- [ ] A taxa de decaimento do modelo foi medida em retenção posterior ao treino e a frequência-base deriva dela.
- [ ] Gatilhos definidos (agenda, dados novos, desempenho, drift), com intervalo mínimo e teto de execuções.
- [ ] Atraso, volume, custo e qualidade dos rótulos estimados; política de amostragem para anotação definida.
- [ ] Janela de dados escolhida por experimento, com tratamento de sazonalidade e de regimes raros.
- [ ] Decisão registrada: treino do zero, incremental ou híbrido (com âncora periódica).
- [ ] Pipeline completo e versionado, com portão de dados, portão de modelo e registro de metadados.
- [ ] Critérios de promoção (métricas, fatias, latência, tamanho) e de reversão automática escritos.
- [ ] Plano de exposição gradual (sombra, canário, teste A/B ou bandido) e tamanho de amostra estimado.
- [ ] Retenção sem filtro e registro de decisão, pontuação e exposição previstos para quebrar laços de realimentação.
- [ ] Atributos de serving logados para o treino seguinte.
- [ ] Orçamento de custo de computação, rótulos e revisão definido.
- [ ] Necessidade de aprovação humana avaliada.

**Ao revisar**

- [ ] O candidato foi comparado ao modelo vigente no mesmo conjunto de teste, posterior à janela.
- [ ] Há avaliação por fatias e por classes raras, não só agregado.
- [ ] A divisão é temporal e não há vazamento de futuro.
- [ ] O conjunto de teste é renovado e não foi usado repetidamente para aprovar.
- [ ] Quebra de esquema para o pipeline; mudança de valores é tratada conforme a política.
- [ ] O ponteiro do modelo anterior existe e a reversão foi testada.
- [ ] Os metadados permitem reproduzir a rodada e retomar de um passo intermediário.
- [ ] O pipeline automático não tem portão mais fraco que o processo manual anterior.
- [ ] Existe dado sem filtro suficiente para medir viés induzido pelo modelo.
- [ ] A qualidade dos rótulos é auditada e há conjunto de ouro.
- [ ] Custo por rodada e ganho esperado estão registrados; frequência reavaliada periodicamente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Retreino manual, em notebook, com mudanças que não chegam à produção | Pipeline versionado, containerizado e com o mesmo código em todos os ambientes |
| Modelo em produção há meses sem nenhuma reavaliação | Medir decaimento, agenda mínima e monitoramento de desempenho e drift |
| Retreino diário "por precaução" sem ganho medido | Medir se dados diários melhoram a retenção; reduzir a frequência |
| Candidato promovido porque a métrica absoluta é "boa" | Comparar com o campeão no mesmo teste; promover só se melhor ou equivalente |
| Métrica agregada sobe e um segmento piora | Portão de avaliação por fatias com piso por segmento |
| Partição aleatória em dados temporais | Divisão temporal com teste posterior ao treino |
| Treino do zero e incremental alternam sem critério e a qualidade oscila | Definir política: incremental com âncora periódica e métricas de comparação entre cadeias |
| Atualização incremental sem linhagem; ninguém sabe de qual modelo derivou | Registrar linhagem e ponteiro anterior nos metadados |
| Atualização só com os dados da última semana e o modelo erra o fim de ano | Misturar amostras antigas, reponderar, avaliar em fatias sazonais |
| Modelo de ranking treinado só nos cliques que ele mesmo provocou | Retenção sem filtro, atributo de posição separado, exploração controlada |
| Detecção de fraude treinada só com transações liberadas | Amostrar uma parcela dos bloqueios para investigação e rótulo verdadeiro |
| Previsão de demanda que se torna profecia autorrealizável | Registrar a decisão e a intervenção; usar dados de períodos sem a intervenção |
| Rótulos vindos do próprio modelo (autorrotulação) sem verificação | Rótulo humano por amostragem, conjunto de ouro, limite à fração autorrotulada |
| Rótulos chegam semanas depois e o retreino depende deles | Proxy por drift, cascata de modelos, ou retreino ao chegar lote suficiente |
| Gatilho por drift dispara a cada oscilação | Limite com histerese, intervalo mínimo, confirmação por desempenho ou teste |
| Junção com tabela de referência desatualizada | Registrar atributos no serving e monitorar estatísticas de entrada |
| Candidato aprovado só offline e lançado a 100% | Sombra e canário com critério de reversão |
| Reversão exige retreinar o modelo antigo | Guardar artefato e ponteiro do campeão anterior; reversão por roteamento |
| Conjunto de teste fixo há anos, reutilizado a cada rodada | Renovar o conjunto com dados recentes e curar |
| Promoção automática em domínio regulado sem revisão | Portão manual com relatório de métricas, fatias e explicabilidade |
| Dois modelos dependentes atualizados em cadências sem coordenação | Acoplar a atualização do dependente à do modelo a montante |
| Equipe corrige o sintoma retreinando e a causa está no pipeline upstream | Rastrear o drift até a origem antes de retreinar |

## Exemplo agnóstico

Pipeline de treinamento contínuo com portões, em pseudocódigo.

```
config:
  janela_dias        = 90           # definida por experimento
  agenda             = "mensal"     # ancorada no decaimento medido (~60 dias estáveis)
  intervalo_min_horas = 48          # evita laço de gatilhos
  max_execucoes_mes  = 4            # teto contra laço de gatilhos
  piso_absoluto      = por fatia    # não desce com o campeão; mudar exige decisão registrada
  tolerancia_fatia, margem_promocao # fixadas antes; critério de não inferioridade (tópico 08, regra 39)
  referencia_fixa    = primeiro campeão aprovado   # limita a perda acumulada entre promoções
  reserva_sem_filtro = 0.01         # 1% do tráfego sem filtro do modelo

gatilho(evento):
  se evento em {agenda, lote_rotulos_suficiente, queda_desempenho, drift_confirmado}:
    com trava_unica("retreino", validade = duracao_maxima):      # sem trava livre: ignora o gatilho
      se execucoes_no_mes >= max_execucoes_mes: alertar(dono); retornar
      se agora - ultima_execucao < intervalo_min_horas: retornar
      ultima_execucao = agora; execucoes_no_mes += 1             # gravado antes de treinar
      executar_pipeline(gatilho = evento)

executar_pipeline(gatilho):
  meta = abrir_registro(versao_codigo, parametros)

  # 1. dados
  dados = extrair(janela = ultimos(janela_dias), incluir = reserva_sem_filtro_amostra)
  se !esquema_valido(dados):            parar(alerta = "quebra_de_esquema")   # humano investiga
  se valores_mudaram(dados) == falso e gatilho != agenda: encerrar("sem_necessidade")

  # 2. treino (do zero; incremental apenas se politica permitir)
  treino, validacao, teste = dividir_por_tempo(dados)          # teste = periodo posterior
  candidato = treinar(treino, ponto_de_partida = nulo)         # ou campeao, se incremental

  # 3. validação offline
  m_cand = avaliar(candidato, teste)
  m_camp = avaliar(campeao,   teste)                           # mesmo teste, mesma ordem
  d      = diferenca_pareada(candidato, campeao, teste)        # intervalo por exemplo, no total e por fatia
  d_ref  = diferenca_pareada(candidato, referencia_fixa, teste)
  checagens = {
    nao_inferior    : ic_inferior(d.total) >= -margem_promocao,
    piso            : para toda fatia f: m_cand[f] >= piso_absoluto[f],
    sem_regressao   : para toda fatia f: ic_inferior(d[f]) >= -tolerancia_fatia,   # fatia sem poder: pessoa decide
    sem_erosao      : para toda fatia f: ic_inferior(d_ref[f]) >= -tolerancia_fatia,
    sanidade        : contrato_ok(candidato) e latencia_ok(candidato) e equivalencia_formato_ok,
    diferenca_pred  : divergencia(candidato, campeao, amostra) dentro_do_esperado
  }
  registrar(meta, m_cand, m_camp, d, d_ref, checagens, ponteiro_anterior = campeao.id)
  se !todas(checagens): rejeitar(meta, motivo); retornar

  # 4. aprovação humana, se exigida pela política do domínio
  se politica.exige_revisao e aguardar_aprovacao(meta, prazo) != APROVADO: rejeitar(meta, "não aprovado"); retornar

  # 5. exposição gradual
  publicar_em_sombra(candidato, duracao = D1)
  se !metricas_sombra_ok: rejeitar(meta, "sombra"); retornar
  para fracao em [0.01, 0.05, 0.25, 1.0]:
    rotear(fracao, candidato)
    observar(duracao_do_degrau)
    se metrica_producao_degradou(candidato, campeao): reverter_para(campeao.id); retornar
  promover(candidato)                                          # campeão anterior preservado
```

Por que piso absoluto e referência fixa: se cada promoção pudesse perder 5% em relação ao campeão da vez, dez promoções seguidas deixariam a fatia com 0,95^10 ≈ 60% do valor inicial, todas aprovadas.

Realimentação: a cada predição, registrar `(atributos_usados, pontuacao, decisao_final, exposicao, versao_do_modelo)`; o treino seguinte usa esse registro e o fluxo sem filtro, nunca só os exemplos que o campeão deixou passar.

## Referências

**Livros**

- Chip Huyen, *Designing Machine Learning Systems* (O'Reilly, 2022), cap. 9 "Continual Learning and Test in Production" (não aberto: citado por conhecimento consolidado; as regras sobre treino sem estado vs. com estado, frequência e avaliação em produção foram confirmadas pelos textos abertos da própria autora abaixo) — https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/ — embasa: treino sem estado e com estado, frequência, evidência de que a maioria das empresas retreina do zero, avaliação em produção.

**Artigos/papers**

- Martin Zinkevich, "Rules of Machine Learning: Best Practices for ML Engineering" (Google) — https://developers.google.com/machine-learning/guides/rules-of-ml — embasa: regras de frescor do modelo, lançamentos repetidos, "treinar como serve", retenção sem filtro, viés de posição, divisão temporal, comparação entre modelo novo e vigente.
- D. Sculley et al., "Hidden Technical Debt in Machine Learning Systems" (NeurIPS 2015), página do resumo — https://papers.nips.cc/paper_files/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html — embasa: laços de realimentação ocultos, dependências de dados e custo de manutenção como justificativa para pipeline disciplinado (apenas o resumo foi aberto).

**Blogs**

- Chip Huyen, "Real-time machine learning: challenges and solutions" — https://huyenchip.com/2022/01/02/real-time-machine-learning-challenges-and-solutions.html — embasa: treino sem estado vs. com estado, frequência como parâmetro, gatilhos, linhagem e atributos reprodutíveis, avaliação com sombra, canário, A/B e bandidos, rótulos inferidos do comportamento.
- Chip Huyen, "Data Distribution Shifts and Monitoring" (nota de curso que remete ao livro acima) — https://huyenchip.com/2022/02/07/data-distribution-shifts-and-monitoring.html — embasa: janela de dados, retreino do zero vs. ajuste fino, frequência por agenda, estabilidade de atributos.
- Martin Fowler (Sato, Wider, Windheuser), "Continuous Delivery for Machine Learning" — https://martinfowler.com/articles/cd4ml.html — embasa: validação automatizada de dados, modelo e fatias, limiar de métrica como piso, modelo sombra e A/B, reversão, laços de realimentação e viés (demanda, fraude), aprovação humana em estágios.
- Evidently, "Is it time to retrain your machine learning model?" — https://www.evidentlyai.com/blog/retrain-or-not-retrain — embasa: frequência por decaimento medido, atraso de rótulos, custo do retreino, escolha da janela e retreino sem rótulos por proxy de drift.

**Sites/guias de referência**

- Google Cloud, "MLOps: Continuous delivery and automation pipelines in machine learning" — https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning — embasa: cinco gatilhos, etapas do pipeline de treinamento contínuo, validação de dados (esquema vs. valores), validação de modelo contra o vigente e por segmento, metadados, promoção em estágios e reversão.
- Made With ML, "Monitoring" — https://madewithml.com/courses/mlops/monitoring/ — embasa: janelas deslizantes de desempenho, rótulos atrasados e sinais aproximados, drift como sinal antecipado de retreino, causa raiz em pipelines upstream.
