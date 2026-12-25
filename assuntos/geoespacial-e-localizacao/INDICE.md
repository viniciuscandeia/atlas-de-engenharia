---
assunto: geoespacial-e-localizacao
resumo: "Como representar, calcular, indexar, consultar, rotear, rastrear, exibir e proteger posições e geometrias: modelos, referências de coordenadas, índices espaciais, geocodificação, rotas, trajetórias, mapas e privacidade."
quando_ler: "ao desenhar ou revisar qualquer funcionalidade com posição, distância, área, endereço, região atendida, rota, rastreamento ou mapa; abra este índice primeiro e siga para o tópico indicado"
---
# Geoespacial e localização: índice

Os 25 tópicos vão do vocabulário e do modelo de dados aos antipadrões de escolha. Cada regra-núcleo abaixo aponta para o tópico com detalhes, pseudocódigo e fontes. Armazenamento geral fica em `../banco-de-dados/`, escala em `../escalabilidade-e-performance/` e busca vetorial em `../ia-como-componente/`.

## Regras-núcleo

1. **DEVE** decidir por requisito se a capacidade espacial é necessária; atributo categórico de região (lista fechada e codificada) basta quando não há distância, contenção ou rota, porque capacidade espacial custa modelo, índice e testes. Ver [01](01-fundamentos-de-dados-geoespaciais.md), [25](25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais.md).
2. **DEVE** guardar com cada posição o sistema de referência, a margem de erro, a fonte e o instante, e fixar no contrato a ordem dos eixos (longitude primeiro nos formatos de intercâmbio) com validação de faixa; **EVITAR** (0,0) como preenchimento nulo, porque coordenada sem contexto produz erro silencioso. Ver [01](01-fundamentos-de-dados-geoespaciais.md), [03](03-sistemas-de-referencia-de-coordenadas-e-projecoes.md).
3. **DEVE** validar toda geometria externa na fronteira, guardar o original antes de reparar e pôr a irreparável em quarentena; **DEVERIA** arredondar coordenadas só na saída (6 casas em graus), exceto posição de pessoa, degradada antes de persistir (regra 19), e casas além da exatidão da fonte, porque geometria inválida quebra predicados e operações adiante. Ver [02](02-modelos-de-dados-geograficos.md), [05](05-predicados-e-operacoes-espaciais.md).
4. **DEVE** manter separados posição medida, endereço declarado, ponto geocodificado e área atendida, cada um com procedência e exatidão; **EVITAR** tratar código postal como localização ou unicidade, porque cada um erra de forma diferente. Ver [02](02-modelos-de-dados-geograficos.md), [11](11-modelagem-e-normalizacao-de-enderecos.md), [12](12-geocodificacao-direta-e-reversa.md).
5. **DEVE** separar CRS de armazenamento, de cálculo e de exibição, e nunca medir distância ou área em graus nem na projeção de exibição; usar cálculo no elipsoide ou projeção local adequada, porque graus e a projeção web distorcem com a latitude. Ver [03](03-sistemas-de-referencia-de-coordenadas-e-projecoes.md), [04](04-distancia-e-geometria-na-esfera-e-no-plano.md).
6. **DEVE** usar fórmula estável (haversine, atan2 ou vetorial) para curtas distâncias, geodésica convergente quando a exatidão for submétrica e testar polos e antimeridiano; **DEVERIA** declarar o limite de qualquer aproximação plana, porque fórmulas esféricas erram até cerca de 0,5%. Ver [04](04-distancia-e-geometria-na-esfera-e-no-plano.md).
7. **DEVE** escolher cobre ou contém conforme a borda conta, usar predicados exatos e tolerância fora deles, e tratar ponto em polígono em três estados, porque a fronteira é onde as regras de negócio divergem. Ver [05](05-predicados-e-operacoes-espaciais.md), [09](09-cercas-geograficas.md).
8. **DEVE** executar consulta espacial em dois passos, filtro por retângulo ou célula e refinamento pela geometria exata, e confirmar o uso do índice no plano; **EVITAR** índice composto em latitude e longitude e distância calculada para todos os registros. Ver [06](06-indexacao-espacial-por-arvores.md), [07](07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md), [08](08-consultas-de-proximidade-e-vizinhos-mais-proximos.md).
9. **DEVE** incluir células vizinhas na consulta por grade, limitar o orçamento de células da cobertura e escolher a resolução pelo raio típico de consulta, porque prefixos de lados opostos de uma borda não se relacionam. Ver [07](07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md), [08](08-consultas-de-proximidade-e-vizinhos-mais-proximos.md).
10. **DEVE** gerar evento de cerca por transição de estado confirmada por par (objeto, cerca), com histerese proporcional à exatidão informada, ordem por (sessão, sequência), confirmação que não dependa de nova amostra e chave idempotente; **EVITAR** evento a partir de "ponto dentro agora". Ver [09](09-cercas-geograficas.md), [19](19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md).
11. **DEVE** persistir com cada geocodificação resolução, tipo de casamento, confiança, incerteza e versão da referência, e devolver a lista ou revisão manual no empate; **DEVERIA** tratar pino corrigido pelo usuário como fonte de maior precedência. Ver [12](12-geocodificacao-direta-e-reversa.md), [13](13-dados-geograficos-de-referencia.md).
12. **DEVE** catalogar licença, atribuição, cobertura e frequência de cada fonte de dados de referência antes de adotá-la, e atualizar por staging, delta e promoção atômica, porque share-alike e cobertura desigual viram risco jurídico e de qualidade. Ver [13](13-dados-geograficos-de-referencia.md), [25](25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais.md).
13. **DEVE** modelar rota em grafo direcionado com conversões como relação entre arestas e recusar consulta cujo pré-processamento não corresponde à tripla (grafo, perfil, métrica); aplicar restrição de veículo durante a busca, em estrutura que a suporte, nunca como filtro sobre atalho; **EVITAR** distância em linha reta no lugar de rota ou tempo. Ver [14](14-grafos-viarios-e-calculo-de-rotas.md), [15](15-tempo-de-deslocamento-matrizes-e-isocronas.md).
14. **DEVE** tratar posição como (estimativa, incerteza), filtrar por plausibilidade cinemática e combinar sinais contra posição falsificada; **DEVERIA** casar trajetória com o mapa por modelo global e tirar a distância percorrida das arestas casadas, não da soma de pontos crus. Ver [17](17-fontes-de-posicao-e-exatidao.md), [18](18-casamento-de-trajetoria-com-o-mapa.md).
15. **DEVE** pôr limite de tempo, solução inicial viável e penalidade de não atendimento em roteirização, e reotimizar a partir do estado atual preservando compromissos comunicados. Ver [16](16-roteirizacao-e-alocacao-espacial.md).
16. **DEVE** separar estado atual volátil (com TTL) de histórico idempotente, ordenar leituras por (sessão, sequência) do dispositivo, com gravação condicional atômica, e dimensionar escrita por ativos ÷ intervalo; **DEVERIA** definir a consulta dominante antes da chave física de trajetórias. Ver [19](19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md), [20](20-armazenamento-e-analise-de-trajetorias.md).
17. **DEVE** servir mapa por blocos com endereçamento fixado no contrato, teto de bytes por bloco, invalidação por blocos sujos e autorização na origem, e buscar dados por viewport só ao fim do movimento com cancelamento da requisição anterior. Ver [21](21-tiles-de-mapa-vetoriais-e-raster.md), [22](22-mapas-interativos-no-cliente.md).
18. **DEVE** normalizar por população ou área antes de colorir, classificar sobre o valor normalizado e testar sensibilidade ao tamanho da célula (MAUP); **EVITAR** contagem bruta em coroplético. Ver [23](23-agregacao-espacial-para-visualizacao.md).
19. **DEVE** tratar trajetória como dado pessoal identificável mesmo sem identificador, degradar precisão no dispositivo, quantizar posição de alvo em APIs de proximidade, publicar agregado só com mínimo de **pessoas distintas** por célula e teto de contribuição por pessoa, tratar fornecedor de mapa, rota e geocodificação como destinatário de posição, e contabilizar o orçamento de ruído; **EVITAR** ruído novo a cada resposta, porque a média de consultas o anula. Ver [24](24-privacidade-de-dados-de-localizacao.md), [17](17-fontes-de-posicao-e-exatidao.md).
20. **DEVERIA** começar pela capacidade espacial do banco já em uso, isolar fornecedores atrás de interface própria e testar casos de borda fixos e propriedades com tolerância derivada do erro do método. Ver [25](25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|---|---|---|---|
| 01 | [Fundamentos de dados geoespaciais](01-fundamentos-de-dados-geoespaciais.md) | O que diferencia dado espacial, exatidão x precisão x resolução, famílias de problema, critério de entrada | Antes de qualquer desenho com posição |
| 02 | [Modelos de dados geográficos](02-modelos-de-dados-geograficos.md) | Vetor, raster, feições simples, validade, Z e M, formatos de intercâmbio, posição x endereço x área | Ao modelar colunas, APIs e arquivos geográficos |
| 03 | [Sistemas de referência de coordenadas e projeções](03-sistemas-de-referencia-de-coordenadas-e-projecoes.md) | Datum, CRS geográfico e projetado, eixos, transformação, antimeridiano e polos | Ao combinar dados de fontes diferentes ou medir |
| 04 | [Distância e geometria na esfera e no plano](04-distancia-e-geometria-na-esfera-e-no-plano.md) | Haversine, geodésica, equirretangular, área, caixa de raio, linha reta x deslocamento | Ao calcular distância, área ou caixa de raio |
| 05 | [Predicados e operações espaciais](05-predicados-e-operacoes-espaciais.md) | DE-9IM, ponto em polígono, robustez numérica, simplificação, subdivisão | Ao testar contenção, interseção ou simplificar geometria |
| 06 | [Indexação espacial por árvores](06-indexacao-espacial-por-arvores.md) | Árvore R, quadrantes, k-d, filtro e refinamento, carga em massa, degradação | Quando a consulta espacial é lenta ou sem índice |
| 07 | [Grades hierárquicas e curvas de preenchimento de espaço](07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md) | Chave ordenável por célula, Z e Hilbert, cobertura, hexágonos, distorção | Ao usar chave de célula no lugar de árvore |
| 08 | [Consultas de proximidade e vizinhos mais próximos](08-consultas-de-proximidade-e-vizinhos-mais-proximos.md) | k-NN incremental, anéis de células, paginação por cursor, filtros | Ao buscar "os mais próximos" ou "dentro de um raio" |
| 09 | [Cercas geográficas](09-cercas-geograficas.md) | Consulta pontual x monitoramento, histerese, dispositivo x servidor, versionamento | Ao disparar eventos de entrada e saída de áreas |
| 10 | [Junções espaciais e particionamento espacial](10-juncoes-espaciais-e-particionamento-espacial.md) | Estratégias de junção, partição adaptativa, replicação, região gravada na escrita | Ao cruzar conjuntos grandes ou fragmentar carga |
| 11 | [Modelagem e normalização de endereços](11-modelagem-e-normalizacao-de-enderecos.md) | Variação estrutural, código postal, parsing, deduplicação, esquema em camadas | Ao modelar, comparar ou capturar endereços |
| 12 | [Geocodificação direta e reversa](12-geocodificacao-direta-e-reversa.md) | Níveis de resolução, confiança, ambiguidade, reversa, cache, avaliação | Ao converter endereço em posição e o inverso |
| 13 | [Dados geográficos de referência](13-dados-geograficos-de-referencia.md) | Licenças, versionamento, identificadores estáveis, conflação, nomes e fronteiras disputadas | Ao escolher, atualizar ou combinar bases de referência |
| 14 | [Grafos viários e cálculo de rotas](14-grafos-viarios-e-calculo-de-rotas.md) | Grafo direcionado, conversões, Dijkstra, A*, hierarquias, alternativas, polilinha | Ao calcular rotas ou escolher o algoritmo |
| 15 | [Tempo de deslocamento, matrizes de distância e isócronas](15-tempo-de-deslocamento-matrizes-e-isocronas.md) | Componentes da ETA, calibração, matrizes por baldes, isócronas | Ao estimar chegada, montar matrizes ou áreas de alcance |
| 16 | [Roteirização de múltiplas paradas e alocação espacial](16-roteirizacao-e-alocacao-espacial.md) | TSP, CVRP, janelas, coleta e entrega, lote x guloso, reotimização | Ao planejar rotas com várias paradas ou despacho |
| 17 | [Fontes de posição e exatidão](17-fontes-de-posicao-e-exatidao.md) | Satélite, redes, raio de exatidão, bateria, permissões, filtragem, posição falsa | Ao coletar ou confiar em posição de dispositivo |
| 18 | [Casamento de trajetória com o mapa](18-casamento-de-trajetoria-com-o-mapa.md) | HMM, Viterbi, lacunas, casamento incremental, distância percorrida | Ao cobrar ou auditar por distância percorrida |
| 19 | [Rastreamento em tempo real e ingestão de posições](19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md) | Amostragem, lote, ordem e deduplicação, última posição, distribuição por interesse | Ao receber e distribuir posições ao vivo |
| 20 | [Armazenamento e análise de trajetórias](20-armazenamento-e-analise-de-trajetorias.md) | Modelagem, chave espaço-tempo, compressão, segmentação em viagens, paradas | Ao guardar e consultar histórico de movimento |
| 21 | [Tiles de mapa vetoriais e raster](21-tiles-de-mapa-vetoriais-e-raster.md) | Pirâmide, geração, pré-gerar x sob demanda, arquivo único, invalidação | Ao servir mapas ou camadas de negócio em blocos |
| 22 | [Mapas interativos no cliente](22-mapas-interativos-no-cliente.md) | Câmera, camadas, GPU, carregamento por viewport, animação, acessibilidade, offline | Ao construir a tela de mapa |
| 23 | [Agregação espacial para visualização](23-agregacao-espacial-para-visualizacao.md) | Marcadores agrupados, células, calor, coroplético, normalização, MAUP | Ao resumir muitos pontos ou áreas num mapa |
| 24 | [Privacidade de dados de localização](24-privacidade-de-dados-de-localizacao.md) | Reidentificação, degradação de precisão, trilateração, ruído, agregados | Ao coletar, expor ou compartilhar posição de pessoas |
| 25 | [Antipadrões e critérios de escolha em sistemas geoespaciais](25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais.md) | Famílias de erro, construir x contratar, extensão x células x motor, testes de borda | Ao decidir arquitetura e revisar um sistema geoespacial |

## Ordem de leitura sugerida

- **Sistema novo com posição**: 01, 02, 03, 04, 25; depois o tópico da capacidade escolhida (06 a 10 para consulta, 11 a 13 para endereço, 14 a 16 para rota).
- **Consulta espacial lenta**: 06, 07, 08, 05, 10; confirmar no plano de consulta o uso do índice (06).
- **Endereços e geocodificação**: 11, 12, 13, 25; depois 24 se houver posição de pessoa.
- **Rotas, ETA e despacho**: 14, 15, 16; antes, 04 para entender o limite da linha reta.
- **Rastreamento de frota ou entregadores**: 17, 19, 09, 18, 20, 24.
- **Cercas e eventos de entrada e saída**: 09, 17, 19, 05.
- **Tela de mapa**: 21, 22, 23; 24 se exibir pessoas.
- **Crescimento de volume**: 10, 07, 20, 21, 23.
- **Resultados estranhos (distâncias, áreas, pontos fora do lugar)**: 03, 04, 01, 05; depois a lista de antipadrões em 25.
- **Revisão de um sistema existente**: 25, depois os tópicos das famílias de erro encontradas.

## Bibliografia essencial

- Longley, Goodchild, Maguire, Rhind. *Geographic Information Science and Systems*: incerteza, exatidão e vetor x raster. Slides do cap. 6: https://faculty.kfupm.edu.sa/crp/bramadan/crp515-092/Textbook/Chapter06-Uncertainty.pdf (tópicos 01, 03).
- Obe e Hsu. *PostGIS in Action* (3ª ed.): modelo de tipos, índices e uso em aplicações. https://www.manning.com/books/postgis-in-action-third-edition (02, 05, 12, 21, 25).
- Samet. *Foundations of Multidimensional and Metric Data Structures*: árvores, grades e junções. https://shop.elsevier.com/books/foundations-of-multidimensional-and-metric-data-structures/samet/978-0-12-369446-1 (06, 07, 08, 10).
- Snyder. *Map Projections: A Working Manual*: https://www.usgs.gov/publications/map-projections-a-working-manual (03, 04).
- Kleppmann. *Designing Data-Intensive Applications*: https://dataintensive.net/ (07, 19, 25).
- Dwork e Roth. *The Algorithmic Foundations of Differential Privacy*: https://www.cis.upenn.edu/~aaroth/Papers/privacybook.pdf (24).
- Butler et al. RFC 7946, formato GeoJSON: https://datatracker.ietf.org/doc/html/rfc7946 (02, 03, 25).
- Karney. *Algorithms for geodesics*: https://arxiv.org/pdf/1109.4448 (04).
- Shewchuk. Predicados geométricos robustos adaptativos: https://www.cs.cmu.edu/~quake/robust.html (05).
- Moon et al. Análise de agrupamento da curva de Hilbert: https://aiichironakano.github.io/cs653/Moon-HilbertCurve-TKDE01.pdf (07).
- Jacox e Samet. Junções espaciais: https://www.cs.umd.edu/users/hjs/pubs/jacoxtods07.pdf (10).
- Hjaltason e Samet. Ranking in Spatial Databases: https://www.cs.umd.edu/users/hjs/pubs/incnear.pdf (08).
- Bast et al. *Route Planning in Transportation Networks* (levantamento): https://arxiv.org/pdf/1504.05140 (14, 15).
- Newson e Krumm. *Hidden Markov Map Matching Through Noise and Sparseness*: https://www.microsoft.com/en-us/research/wp-content/uploads/2016/12/map-matching-ACM-GIS-camera-ready.pdf (18).
- Zheng. *Trajectory Data Mining*: https://www.microsoft.com/en-us/research/wp-content/uploads/2015/09/TrajectoryDataMining-tist-yuzheng.pdf (20).
- de Montjoye et al. *Unique in the Crowd*: https://pmc.ncbi.nlm.nih.gov/articles/PMC3607247 (24).
- Andrés et al. Geo-indistinguishability: https://arxiv.org/abs/1212.1984 (24).
- Falsas suposições sobre endereços: https://www.mjt.me.uk/posts/falsehoods-programmers-believe-about-addresses/ (01, 11, 25).
- Documentação do PostGIS sobre tipos, validade e índices: https://postgis.net/docs/using_postgis_dbmanagement.html (01, 02, 04, 06, 25).
- Documentação de células S2 e H3: https://s2geometry.io/devguide/s2cell_hierarchy e https://h3geo.org/docs/core-library/overview (07, 09).
