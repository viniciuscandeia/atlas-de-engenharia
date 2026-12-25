---
assunto: geoespacial-e-localizacao
topico: tempo-de-deslocamento-matrizes-e-isocronas
resumo: "Como compor e medir uma estimativa de tempo de chegada, calcular matrizes origem-destino sem uma rota por par, conter o custo quadrático e gerar áreas de alcance por tempo."
quando_ler: "ao projetar estimativa de chegada, matriz de tempos para despacho ou logística, cálculo de área de alcance, ou ao avaliar a qualidade das estimativas em produção"
relacionados: [geoespacial-e-localizacao/14-grafos-viarios-e-calculo-de-rotas, geoespacial-e-localizacao/16-roteirizacao-e-alocacao-espacial, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/18-casamento-de-trajetoria-com-o-mapa, geoespacial-e-localizacao/23-agregacao-espacial-para-visualizacao, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais]
---
# Tempo de deslocamento, matrizes de distância e isócronas

## Conceitos

**Estimativa de chegada (ETA)** é a previsão do instante de chegada, ou da duração, de um deslocamento. Ela é composta por camadas, e cada camada erra de um jeito diferente:

1. **Tempo de percurso do roteador**: soma, ao longo do caminho escolhido, do tempo de cada aresta do grafo viário (comprimento dividido por velocidade) mais penalidades de conversão, de semáforo, de cruzamento e de parada. O grafo e o algoritmo vêm do tópico [14](./14-grafos-viarios-e-calculo-de-rotas.md); aqui interessa apenas o **custo de tempo** que alimenta o roteador.
2. **Velocidade por aresta**, em ordem crescente de fidelidade: limite legal ou velocidade por classe de via (estática); perfil histórico por hora do dia e dia da semana (periódica); velocidade observada em tempo real, tipicamente de posições de veículos (dinâmica).
3. **Tempo fora da via**: acesso ao ponto, estacionamento, espera, embarque e entrega. É a camada que o roteador não conhece e a que costuma dominar o erro em produtos de entrega.
4. **Correção aprendida**: um modelo estatístico que prevê o **resíduo** entre a estimativa do roteador e o tempo realmente observado, a partir de origem, destino, momento, tipo de tarefa e tráfego. O roteador é tratado como estimador ruidoso, não como verdade.
5. **Apresentação**: valor único, faixa (intervalo) ou quantil escolhido conforme o custo de errar para cada lado.

**Fontes de erro típicas.** O grafo é um modelo imperfeito do território (velocidades de via errôneas, restrições ausentes). As condições reais diferem das capturadas (incidentes, clima, eventos). O trajeto realmente percorrido não é o previsto (desvios, re-roteamentos). As distribuições de tempo real diferem por tipo de tarefa (buscar passageiro, ir a um estabelecimento) mesmo quando o caminho mais curto é o mesmo. A distribuição do erro é assimétrica e de cauda longa: atrasos grandes são mais frequentes e maiores que adiantamentos.

**Matriz origem-destino** (tabela de custos) é o conjunto de custos de deslocamento para todos os pares (origem s ∈ S, destino t ∈ T). Calculada ingenuamente com uma rota por par, exige |S|·|T| consultas; é o passo inicial de muitos problemas de pesquisa operacional (roteirização, alocação, despacho) e muitas vezes consome mais tempo que o problema "de verdade". A literatura de roteamento mostra que, com técnicas hierárquicas, o custo prático fica próximo de |S|+|T| consultas pontuais, pela técnica de **baldes (buckets)**:

- Para cada destino t, uma busca **reversa** ascendente na hierarquia guarda, em um balde associado a cada nó visitado v, o par (t, distância de v a t).
- Para cada origem s, uma busca **direta** ascendente visita nós v; ao visitar um nó com balde não vazio, varre o balde e atualiza D[s,t] = min(D[s,t], d(s,v) + d(v,t)).

O cálculo é exato, não aproximado. Serve para um-para-muitos, muitos-para-um e muitos-para-muitos. A matriz resultante continua sendo O(|S|·|T|) em **tamanho de saída**: a técnica reduz o custo de busca, não o custo de armazenar, transmitir e consumir a matriz.

**Isócrona** é a fronteira (ou a região) do conjunto de pontos alcançáveis a partir de uma origem em no máximo um tempo T (ou distância D), sobre o grafo viário. A **isócrona reversa** é a região de onde se alcança um destino em até T. Não é um círculo: segue a rede, as barreiras e os perfis de velocidade. Calcula-se por expansão de menor custo a partir da origem, até o limite, e depois transforma-se o conjunto de nós/arestas alcançados em uma grade de custos e em um contorno vetorial.

## Regras

1. **DEVE** decompor a estimativa em componentes (tempo de percurso, tempo fora da via, correção) e registrar cada um separadamente por requisição. Porque: sem decomposição não se sabe qual camada errou, e a correção aprendida acaba escondendo defeitos do grafo.
2. **DEVE** versionar e carimbar cada estimativa com momento da previsão, versão do grafo, versão do perfil de velocidades e versão da correção. Porque: avaliação posterior e investigação de regressão exigem reconstituir o que foi servido.
3. **DEVE** usar perfis de velocidade por hora e dia da semana, em vez de velocidade única por classe de via, em qualquer produto cuja promessa de tempo seja visível ao usuário. Porque: o erro por horário de pico é sistemático e previsível, e o perfil é a correção mais barata.
4. **DEVE** tratar tempo de partida como entrada da consulta quando o perfil depender do horário, e converter fusos e calendário conforme o assunto [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/). Porque: a hora local do ponto de partida, não a do servidor, escolhe o perfil.
5. **DEVE** modelar penalidades de conversão e de parada como custo de aresta ou de transição (curva à esquerda, retorno, semáforo, portão), calibradas por dados. Porque: em malha urbana densa elas somam parcela relevante do tempo e são omitidas por padrão.
6. **DEVE** medir o erro contra o tempo realmente observado, estratificado por tipo de tarefa, faixa de duração, região, hora e versão. Porque: a média global esconde segmentos com erro grande e viés oposto que se compensam.
7. **DEVE** reportar viés (erro com sinal) e calibração, não só erro absoluto. Porque: um modelo com erro absoluto baixo e viés para subestimar gera atrasos percebidos e quebra de promessa.
8. **DEVE** escolher o ponto da distribuição conforme o uso: média para cobrança e planejamento agregado; quantil mais alto para promessa ao cliente; mediana para ordenação. Porque: o custo de atrasar e o de adiantar são assimétricos, e a perda quadrática simétrica entrega a média, que não serve a todos.
9. **DEVE** tratar par sem rota como resultado explícito (valor ausente), nunca como zero nem infinito mascarado. Porque: o zero da diagonal é legítimo; o zero de "sem rota" corrompe o otimizador a jusante.
10. **DEVE** pré-filtrar pares por distância em linha reta antes de calcular a matriz viária em problemas de despacho e logística. Porque: pares fisicamente distantes jamais serão escolhidos, e o custo viário deles é desperdício quadrático.
11. **DEVE** usar uma técnica de matriz própria (baldes sobre hierarquia, ou expansão de menor custo compartilhada entre origens) quando |S|·|T| for grande, em vez de uma rota por par. Porque: reduz o custo de busca por ordens de grandeza com o mesmo resultado exato.
12. **DEVE** impor limites de tamanho de requisição, de raio de expansão e de tempo de execução a matrizes e isócronas expostas a clientes. Porque: a saída é quadrática e a isócrona é proporcional à área; sem limite, uma requisição derruba o serviço.
13. **DEVERIA** executar a matriz com cada origem contra o conjunto de candidatos já filtrado por proximidade (k vizinhos mais próximos por linha reta, conforme tópico [08](./08-consultas-de-proximidade-e-vizinhos-mais-proximos.md)), em vez de contra todos os destinos. Porque: gera matriz esparsa, de tamanho O(|S|·k), suficiente para a decisão.
14. **DEVERIA** discretizar origem e destino em células (grade hierárquica, tópico [07](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)) e cachear o custo por par de células e faixa horária. Porque: pedidos próximos reutilizam o mesmo resultado, e o erro costuma ser da ordem do tempo de atravessar a célula. **Não vale** em célula cortada por rio, via expressa ou mão única, onde dois pontos vizinhos diferem em minutos: meça o erro contra cálculo exato por célula, exclua ou afine as que passam do limite e decida com cálculo exato. A chave leva a versão do grafo e do perfil (regra 2).
15. **DEVERIA** modelar a correção aprendida como resíduo sobre a estimativa do roteador, com saída limitada a valores positivos. Porque: o roteador carrega a estrutura do problema e o modelo só aprende o que falta; isso é mais fácil de manter que alterar o roteador.
16. **DEVERIA** calibrar o modelo por segmento (tipo de tarefa, região) com uma camada de ajuste dedicada ou modelos separados. Porque: as distribuições de erro diferem muito entre segmentos.
17. **DEVERIA** aplicar na isócrona simplificação com tolerância em metros e remoção de contornos de pequena área (ilhas), documentando que a simplificação pode gerar auto-interseções. Porque: a saída bruta é grande e ruidosa para exibição e para consultas "ponto dentro de área".
18. **DEVERIA** exibir faixa quando a incerteza for relevante para a decisão do usuário e valor único quando a faixa o paralisaria; em ambos, atualizar durante o percurso a partir da posição e velocidade atuais. Porque: faixa honesta comunica risco, valor único comunica ação; escolher pelo caso de uso.
19. **EVITAR** gerar a matriz viária completa para todos os pares quando o consumidor só usa os k melhores por linha. Porque: o resto é custo de computação, rede e memória sem uso.
20. **EVITAR** derivar tempo de deslocamento de distância em linha reta dividida por velocidade média, exceto como fallback sinalizado. Porque: ignora a rede, as barreiras e o horário; o erro é grande e enviesado.
21. **EVITAR** usar a mesma estimativa para cobrança, promessa e despacho sem definir o ponto da distribuição de cada um. Porque: os custos de erro são diferentes.
22. **EVITAR** reaproveitar cache de tempo entre faixas horárias com perfis muito diferentes. Porque: a chave sem hora devolve estimativa de pico para madrugada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Poucos pares (dezenas) e baixa frequência | Rota individual por par | Matriz com técnica própria |
| |S|·|T| grande, grafo estático ou raramente atualizado | Preprocessamento hierárquico com baldes para a matriz exata | Expansão de menor custo por origem com limite de raio |
| Custos do grafo mudam com frequência (tráfego em tempo real) | Técnica que tolera mudança de pesos (repara ou reprocessa só o que mudou, ou atualiza a métrica sem refazer a hierarquia) | Reprocessar completo em janela fixa |
| Despacho com muitos candidatos por demanda | Pré-filtro por k vizinhos em linha reta, matriz esparsa | Matriz densa só se |S|·|T| for pequeno |
| Mesma região consultada milhares de vezes por hora | Cache por par de células e faixa horária | Cálculo exato por requisição |
| Decisão exige exatidão local (último trecho, entrega na porta) | Cálculo exato no par final, sobre pré-seleção grosseira | Aproximação por célula |
| Estimativa é promessa ao cliente | Quantil alto ou limite superior da faixa | Mediana para ordenação interna |
| Estimativa é cobrança proporcional | Média | Perda quadrática simétrica |
| Roteador subestima de forma sistemática em segmentos conhecidos | Modelo de resíduo por segmento | Corrigir o grafo, se a causa for dado de via |
| Origem desconhecida ou rota real divergente do previsto | Aceitar o resíduo como ruído e treinar sobre tempo observado | Fixar rota e medir só o trecho |
| Área de alcance para exibição | Contornos como linhas ou polígonos simplificados, poucos limites de tempo | Grade de custos crua se o consumidor for analítico |
| Área de alcance para filtro "ponto em área" | Polígono com simplificação tolerante e índice espacial (tópico [05](./05-predicados-e-operacoes-espaciais.md)) | Reexpandir por consulta, só se a origem mudar |
| Varrer origens "de onde chego ao destino em T" | Isócrona reversa | Isócrona direta de cada origem candidata |
| Usuário precisa decidir sob incerteza | Faixa | Valor único se a faixa for ruído |

> Nota (posição minoritária): parte da literatura de roteamento prefere a **rota rápida e exata** com tráfego em tempo real direto no grafo, tratando o erro como problema de dado de via; a prática de plataformas de entrega e de transporte por aplicativo adota a **correção aprendida sobre o roteador** porque o erro dominante está fora do grafo (rota realmente escolhida, tempo de acesso, espera). Adote o resíduo aprendido quando o erro de percurso for menor que o erro fora da via; adote melhoria de grafo e de perfis quando a análise por componente apontar dado de via.

> Nota (limite de tamanho): a função de recortar matriz por proximidade em linha reta pressupõe que o tempo viário cresce com a distância física. Em regiões com barreiras (rio, ferrovia, relevo), aumente k ou use raio maior, porque o vizinho em linha reta pode ser o mais distante por rede.

## Checklist

**Ao planejar**
- [ ] Definir o uso da estimativa (promessa, cobrança, despacho, ordenação) e o ponto da distribuição de cada uso.
- [ ] Listar os componentes da estimativa e quem é dono de cada um.
- [ ] Definir como o tempo de partida entra na consulta e qual fuso decide o perfil.
- [ ] Definir fonte de velocidade em tempo real e a política de fallback quando faltar dado.
- [ ] Estimar |S|·|T| nos casos de pior carga; decidir pré-filtro, esparsidade, cache por célula e limites.
- [ ] Definir representação de "sem rota" e da diagonal.
- [ ] Definir métricas de avaliação (erro absoluto, viés, cobertura de faixa), segmentos e limites de alerta.
- [ ] Definir como o tempo observado é capturado (início e fim reais do deslocamento) e como se descartam deslocamentos corrompidos.
- [ ] Definir resolução e unidade das isócronas (tempo ou distância), número de contornos e política de simplificação.
- [ ] Se a matriz é contratada, tratar origem e destino de pessoa como dado entregue a fornecedor ([24](./24-privacidade-de-dados-de-localizacao.md), regra 24).

**Ao revisar**
- [ ] Cada estimativa servida registra versões do grafo, do perfil e da correção.
- [ ] Erro é reportado por segmento, não só global, e com viés.
- [ ] Faixas têm cobertura medida (a fração observada dentro da faixa bate com o nível prometido).
- [ ] Nenhuma matriz densa é gerada sem limite de tamanho; pré-filtro e cache existem onde aplicável.
- [ ] Pares sem rota não viram zero.
- [ ] Chave de cache inclui faixa horária e perfil, e a invalidação acompanha mudança de grafo.
- [ ] Isócronas têm limite de tempo máximo, de número de contornos e de raio de expansão.
- [ ] Simplificação da isócrona foi verificada contra auto-interseções e ilhas.
- [ ] O fallback por linha reta aparece marcado na resposta.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Despacho chama o roteador uma vez por par candidato | Matriz com técnica própria sobre candidatos pré-filtrados |
| Latência da matriz cresce quadraticamente com o número de entregadores | Pré-filtro por proximidade, matriz esparsa, células |
| Erro absoluto médio bom, mas entregas atrasadas frequentes | Medir viés e usar quantil superior para promessa |
| Mesma ETA em hora de pico e de madrugada | Perfis por hora e dia; incluir hora na chave de cache |
| Modelo de correção piora em uma região nova | Camada de calibração por segmento; treinar com a região |
| Correção aprendida compensa defeito do grafo e nunca é investigado | Decompor erro por componente; corrigir o dado de via |
| Tempo de zero entre pontos distantes sem rota | Valor ausente explícito; tratar no consumidor |
| Fronteira de isócrona com buracos e ilhas minúsculas | Remover contornos pequenos; simplificar com tolerância |
| Isócrona bate com círculo no mapa | Verificar se a expansão usa a rede; não aproximar por raio |
| Serviço de matriz cai com uma requisição grande | Limites de tamanho, de raio e de tempo por requisição |
| ETA exibida só muda no fim do percurso | Reestimar durante o percurso com posição e velocidade atuais |
| Previsão avaliada contra a própria saída do roteador | Avaliar contra o tempo realmente observado |
| Dados de velocidade em tempo real faltam e o serviço devolve erro | Fallback hierárquico: tempo real, perfil histórico, velocidade por classe, linha reta marcada |

## Exemplo agnóstico

Matriz de despacho com pré-filtro, cache por célula e correção:

```
função matriz_despacho(demandas D, entregadores E, momento m):
    vg, vp = versao_grafo_ativa(), versao_perfil_ativa()      # fixas durante a rodada
    base = mapa vazio; pendentes = conjunto vazio
    para cada d em D:
        para cada e em k_mais_proximos_em_linha_reta(E, d.local, k = K):
            chave[(e,d)] = (celula(e.local, R), celula(d.local, R), faixa_horaria(m), vg, vp)
            se cacheavel(chave[(e,d)]) e cache.contém(chave[(e,d)]): base[(e,d)] = cache[chave[(e,d)]]
            senão: pendentes.adicionar((e,d))
    # só os pares pendentes, com baldes sobre hierarquia
    tempos = matriz_muitos_para_muitos(pendentes, grafo = vg, perfil = perfil(m, vp))
    para cada (e,d) em pendentes:
        base[(e,d)] = tempos[e][d]                            # AUSENTE se sem rota
        se cacheavel(chave[(e,d)]): cache.grava(chave[(e,d)], base[(e,d)])     # só o componente do grafo
    resultado = mapa vazio
    para cada (e,d) em base:
        se base[(e,d)] é AUSENTE: resultado[(e,d)] = AUSENTE
        senão: resultado[(e,d)] = base[(e,d)] + tempo_fora_da_via(d) + residuo(e, d, m, tipo_tarefa)
    retornar resultado
# cacheavel(): falso nas células em que o erro medido contra o cálculo exato passou do limite (regra 14)
# resultado vindo do cache ordena candidatos; a escolha final e o tempo prometido usam cálculo exato
```

Medição de qualidade em produção:

```
tabela predicoes(id, momento_previsao, origem, destino, tipo_tarefa, regiao,
                 versao_grafo, versao_perfil, versao_correcao,
                 t_roteador, t_prevista, q_inferior, q_superior)
tabela observados(id, inicio_real, fim_real)

erro_sinal   = t_prevista - (fim_real - inicio_real)       # sinal: + superestima
cobertura    = fração em que observado in [q_inferior, q_superior]  # deve ≈ nível da faixa
relatório por (tipo_tarefa, regiao, faixa_duracao, hora, versao_correcao):
    MAE, mediana(|erro|), viés = média(erro_sinal), p90(|erro|), cobertura
alerta se |viés| ou (cobertura − nível) ultrapassar o limite em qualquer segmento
```

Área de alcance:

```
função isocrona(origem, limites_de_tempo, perfil, reversa = falso):
    custos = expansao_menor_custo(origem, max(limites_de_tempo), perfil, reversa)
    grade = rasterizar(custos, resolucao)             # custo de alcance por célula
    para cada limite em limites_de_tempo:
        contorno = extrair_contorno(grade, nivel = limite)
        contorno = remover_ilhas(contorno, area_minima_relativa)
        contorno = simplificar(contorno, tolerancia_metros)
        validar_geometria(contorno)                  # auto-interseções após simplificar
    retornar contornos
```

## Referências

**Livros**
- Lasse Kliemann e Peter Sanders (orgs.), *Algorithm Engineering: Selected Results and Surveys* (Springer, 2016), capítulo "Route Planning in Transportation Networks" (Bast e outros) — https://www.google.com/books/feeds/volumes?q=%22Algorithm+Engineering%22+%22Selected+Results+and+Surveys%22+Bast (não aberto: citado por conhecimento consolidado; só o registro bibliográfico foi aberto, a prévia do livro exigiu verificação anti-robô; capítulo sobre roteamento, regra da técnica de baldes confirmada pela versão do mesmo capítulo em arXiv listada em Artigos) — embasa: matriz muitos-para-muitos por baldes sobre hierarquia, custo próximo de |S|+|T| consultas, mudanças dinâmicas de rede, aplicações de lote de caminhos.

**Artigos/papers**
- Bast e outros, *Route Planning in Transportation Networks* (2015, versão arXiv do capítulo acima) — https://arxiv.org/pdf/1504.05140 — embasa: definição de muitos-para-muitos, técnica de baldes (busca reversa grava rótulos em baldes, busca direta varre), lidar com pesos dinâmicos (reparar ou reprocessar preprocessamento), uso de lotes de caminhos mínimos em previsão de rota, jornada compartilhada e consultas de pontos de interesse.
- Knopp, Sanders, Schultes, Schulz e Wagner, *Computing Many-to-Many Shortest Paths Using Highway Hierarchies* (ALENEX 2007) — https://ae.iti.kit.edu/documents/research/routeplanning/distTable.pdf — embasa: custo da abordagem ingênua (|S|·|T| consultas ou |S| buscas), balde por nó, matriz de 10.000 x 10.000 em cerca de um minuto contra cerca de um dia, variantes com menos entradas de balde, restrição aos k mais próximos, paralelização.
- Hu, Binaykiya, Frank e Cirit, *DeeprETA: An ETA Post-processing System at Scale* (2022) — https://arxiv.org/pdf/2206.02127 — embasa: incerteza de rota, desvio de distribuição entre tarefas, estimativa por quantis conforme o uso, formulação de resíduo sobre estimativa do roteador, camada de calibração por tipo de requisição, características temporais, de tráfego e geoespaciais discretizadas.
- Derrow-Pinion e outros, *ETA Prediction with Graph Neural Networks in Google Maps* (2021) — https://arxiv.org/abs/2108.11482 — embasa: estimador baseado na topologia e em interações espaço-temporais, em produção, com redução de resultados negativos de ETA (resumo da página; texto completo não lido).

**Blogs**
- Uber Engineering, *DeepETA: How Uber Predicts Arrival Times Using Deep Learning* (2022) — https://www.uber.com/en-US/blog/deepeta-how-uber-predicts-arrival-times/ — embasa: razões do erro do roteador, correção aprendida do resíduo, perda assimétrica para escolher o ponto estimado, latência de poucos milissegundos, métricas segmentadas por tipo de viagem e região.

**Sites/guias de referência**
- Documentação do Project OSRM, serviço de tabela — https://project-osrm.org/docs/v5.24.0/api/#table-service — embasa: matriz de origens por destinos selecionáveis, saída de tempo e distância, valor nulo para par sem rota, estimativa de reserva por linha reta com velocidade fixa sinalizada, limites de tamanho por requisição.
- Documentação do Valhalla, API de matriz — https://valhalla.github.io/valhalla/api/matrix/ — embasa: tipos de matriz (um-para-muitos, muitos-para-um, muitos-para-muitos), tempo dependente do instante de partida, limite de raio de expansão que devolve nulo, zero na diagonal e nulo para inalcançável.
- Documentação do Valhalla, API de isócronas — https://valhalla.github.io/valhalla/api/isochrone/ — embasa: contornos por tempo ou distância, linhas ou polígonos, remoção de ruído (contornos pequenos), simplificação por tolerância com aviso de auto-interseção, isócrona reversa, cálculo por grade bidimensional.
