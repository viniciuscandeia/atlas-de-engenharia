---
assunto: geoespacial-e-localizacao
topico: armazenamento-e-analise-de-trajetorias
resumo: "Como guardar o histórico de posições como dado espaço-temporal: modelo, partição e índice, compressão com erro limitado, segmentação em viagens e paradas, consultas, agregações de mobilidade e dimensionamento de volume."
quando_ler: "ao desenhar o armazenamento do histórico de posições de uma frota ou de usuários, ao escolher chave e partição para consultas por objeto, área e período, ao decidir quanto comprimir uma trajetória, ao detectar paradas e viagens ou ao estimar o volume por taxa de amostragem."
relacionados: [geoespacial-e-localizacao/01-fundamentos-de-dados-geoespaciais, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial, geoespacial-e-localizacao/17-fontes-de-posicao-e-exatidao, geoespacial-e-localizacao/18-casamento-de-trajetoria-com-o-mapa, geoespacial-e-localizacao/19-rastreamento-em-tempo-real-e-ingestao-de-posicoes, geoespacial-e-localizacao/23-agregacao-espacial-para-visualizacao, geoespacial-e-localizacao/24-privacidade-de-dados-de-localizacao, banco-de-dados/INDICE, ciclo-de-vida-dos-dados, engenharia-de-dados-e-analitica]
---
# Armazenamento e análise de trajetórias

## Conceitos

**Trajetória** é o histórico de posições de um objeto móvel: uma sequência de amostras (instante, posição, atributos opcionais como velocidade e rumo) ordenada no tempo. O sistema só conhece amostras discretas; a trajetória "contínua" é uma interpolação entre elas, quase sempre linear com velocidade constante entre duas amostras consecutivas. Essa hipótese de interpolação é parte do modelo de dados: define o que significa "onde o objeto estava às 14h03" quando não há amostra naquele instante.

**Dado espaço-temporal.** Cada amostra tem quatro eixos independentes que as consultas combinam: identidade do objeto, tempo, espaço e atributos. Consulta por objeto ("percurso do veículo X ontem"), por área e período ("quem passou nesta região entre 14h e 16h") e por tempo isolado ("onde todos estavam às 10h") exigem layouts físicos diferentes. Nenhum layout é ótimo para as três; o desenho consiste em escolher a ordem de chaves da consulta dominante e atender as demais com índice secundário ou cópia derivada.

**Dois níveis de modelagem.**
- *Pontos avulsos:* uma linha por amostra (objeto, instante, latitude, longitude, atributos). Simples de ingerir e de consultar por faixa de tempo; a noção de trajetória, distância percorrida e velocidade por trecho precisa ser reconstruída a cada consulta por ordenação e janela.
- *Trajetória como objeto:* uma unidade de armazenamento por objeto e janela (viagem, hora ou dia) contendo a sequência inteira, com interpolação definida. Cada "fatia" da sequência (par de amostras consecutivas) é um segmento com intervalo de tempo e função simples do tempo. Operações como posição em um instante, distância entre dois instantes, interseção com uma área e velocidade passam a ser operações do tipo, não código de aplicação.

**Vocabulário.**
- *Amostra (fix):* uma leitura de posição com instante.
- *Viagem:* trecho de movimento contínuo delimitado por duas paradas ou por um intervalo sem dados; é a unidade natural de análise.
- *Parada (stay point):* região onde o objeto permaneceu por um tempo mínimo dentro de um raio máximo. Mesmo parado, o receptor gera leituras que oscilam; por isso "parada" é um grupo de amostras, não uma amostra.
- *Erro de compressão:* distância máxima ou média entre a trajetória original e a aproximada, medida no espaço ou no espaço sincronizado com o tempo.
- *Fluxo origem-destino (OD):* contagem de viagens entre pares de regiões em um período.

**Por que o assunto existe.** A taxa de amostragem típica (um ponto a cada 1 a 30 s por objeto) multiplicada por uma frota gera dezenas ou centenas de milhões de pontos por dia. Sem modelagem de partição, compressão e segmentação, o histórico fica caro de guardar e lento de consultar, e a análise (paradas, tempos de viagem, fluxos) vira reprocessamento de pontos brutos a cada pergunta.

**Escopo.** Este tópico trata do histórico já ingerido. A ingestão contínua e a posição atual estão em [19](./19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md). Particionamento por tempo, formatos colunares e séries temporais em geral estão em [banco-de-dados](../banco-de-dados/INDICE.md). Retenção e expurgo estão em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/). Pipelines analíticos em geral estão em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/). Risco de reidentificação por trajetória está em [24](./24-privacidade-de-dados-de-localizacao.md).

### Partição e índice para consultas espaço-temporais

Três famílias de solução resolvem a consulta "trajetórias que intersectam um retângulo em um intervalo":

1. **Tempo como terceira dimensão.** Um índice em árvore tridimensional (x, y, tempo) sobre os segmentos. Funciona bem para dados recentes e janelas curtas; com histórico longo, as caixas delimitadoras se sobrepõem cada vez mais, as atualizações encarecem e o número de nós visitados cresce.
2. **Particionar por intervalo de tempo e indexar o espaço em cada partição.** A consulta seleciona as partições que cobrem o período e, em cada uma, consulta o índice espacial. É a família que mais se encaixa em armazenamento em tabelas particionadas e em arquivos por faixa de tempo.
3. **Particionar por espaço (grade) e indexar o tempo em cada célula.** A trajetória é cortada nas fronteiras das células; cada pedaço é indexado por (início, fim). A consulta seleciona as células que cruzam a área e filtra por tempo.

Na prática de armazenamentos distribuídos, a variante dominante combina as famílias 2 e 3 em uma **chave composta**: `(bin de tempo, fragmento de distribuição, valor de curva de preenchimento de espaço-tempo, identificador)`. O bin de tempo (dia, semana, mês) vira o prefixo, porque quase toda consulta tem intervalo; a curva de preenchimento de espaço (ver [07](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)) estendida com o deslocamento dentro do bin mapeia (x, y, t) para uma dimensão e preserva proximidade; o fragmento evita ponto quente de escrita. Para geometrias que não são pontos (segmentos, trajetórias inteiras), usa-se a variante da curva que indexa extensões em vez de pontos. A largura do bin é decidida pelo padrão de consulta e não pela distribuição dos dados: bins largos significam menos partições por consulta e menos precisão de poda; bins estreitos significam o oposto.

> Nota (posição minoritária): parte da literatura de bancos de objetos móveis defende índices próprios de movimento (árvores que ligam segmentos do mesmo objeto) em vez de curvas lineares sobre armazenamento de chave ordenada. Elas reduzem acessos em consultas de trajetória completa, mas dependem de mecanismo de armazenamento específico e raramente existem em plataformas gerenciadas; a posição dominante em sistemas novos é a chave composta com curva.

## Regras

1. **DEVE** definir a consulta dominante antes de escolher a chave física (por objeto, por área e período, ou por tempo). Porque: nenhuma ordem de chaves atende bem as três; o layout errado transforma a consulta dominante em varredura completa.
2. **DEVE** armazenar o instante em representação sem ambiguidade de fuso (instante absoluto em UTC) e a posição em um sistema de coordenadas declarado, e registrar também o instante de recebimento quando diferir do instante da medição. Porque: eventos chegam atrasados e fora de ordem, e sem os dois instantes não se distingue atraso de rede de parada do objeto.
3. **DEVE** prefixar a chave (ou a partição) por um bin de tempo. Porque: quase toda consulta tem intervalo de tempo; o bin poda partições inteiras e viabiliza expurgo e arquivamento por partição.
4. **DEVE** definir explicitamente a interpolação entre amostras (linear com velocidade constante, ou degrau para dado discreto) e aplicá-la em todas as consultas por instante. Porque: sem isso duas consultas dão posições diferentes para o mesmo instante.
5. **DEVE** medir o erro de compressão e de simplificação com distância sincronizada no tempo quando o resultado for usado para velocidade, tempo por trecho ou reprodução animada; a distância perpendicular só serve para desenho estático. Porque: a distância perpendicular ignora quando o objeto passou por cada ponto, e a simplificação pode distorcer a velocidade e o tempo de passagem mesmo com forma aceitável.
6. **DEVE** guardar a trajetória bruta (ou comprimida sem perda) por um período definido e derivar as versões simplificadas, não substituir a bruta pela simplificada de imediato. Porque: a simplificação é irreversível, e novas análises (paradas, mapa-casamento) precisam das amostras originais.
7. **DEVE** limpar ruído (outliers, saltos fisicamente impossíveis) antes de comprimir e antes de detectar paradas. Porque: um ponto aberrante vira "ponto mais distante" e é preservado pelos algoritmos de simplificação, e distorce velocidade e distância.
8. **DEVE** quantizar coordenadas com precisão declarada e coerente com a exatidão da fonte ([17](./17-fontes-de-posicao-e-exatidao.md)). Porque: guardar casas decimais além da exatidão do receptor desperdiça espaço e dá falsa precisão.
9. **DEVE** segmentar o fluxo contínuo em viagens por regra explícita e parametrizada (intervalo máximo sem dado, tempo mínimo de parada, raio de parada). Porque: sem viagens, "distância percorrida", "duração" e "origem e destino" não têm definição.
10. **DEVE** tratar chegada fora de ordem e duplicatas na gravação (chave idempotente = identificador da leitura vindo da ingestão, `(objeto, sessão, seq)`; ver [19](./19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md), regras 9 e 17). O instante de medição corrigido ordena e escolhe a partição, mas não identifica. Porque: reentrega é a regra e duplicata infla distância; dois fixes no mesmo segundo são leituras distintas, e o instante corrigido pode mudar entre reenvios.
11. **DEVERIA** usar codificação por diferenças (deltas entre amostras consecutivas, com mapeamento de sinal e inteiros de tamanho variável) para armazenar sequências inteiras em um único valor. Porque: deltas pequenos ocupam poucos bytes e a sequência comprime melhor ainda com compressão genérica por cima.
12. **DEVERIA** particionar por tempo e manter fragmentos de escrita em chaves que misturam objetos. Porque: chave puramente cronológica concentra toda a escrita corrente em uma partição.
13. **DEVERIA** pré-computar viagens, paradas e agregados em tabelas derivadas, em vez de recalculá-los dos pontos brutos a cada consulta. Porque: segmentação e detecção de paradas são caras e os resultados são estáveis após a viagem terminar.
14. **DEVERIA** escolher o tamanho de célula e a taxa de reamostragem em conjunto ao agregar passagens por grade: a velocidade máxima dividida pela taxa de reamostragem deve ser menor ou igual ao lado da célula dividido por raiz de dois. Porque: com a condição violada, o percurso salta células e deixa de ser contado nelas.
15. **EVITAR** guardar apenas pontos avulsos e reconstruir viagens em cada consulta quando o volume passar de dezenas de milhões de pontos. Porque: ordenação e janela sobre bilhões de linhas dominam o custo.
16. **EVITAR** índice espacial de caixa tridimensional único sobre todo o histórico. Porque: a sobreposição de caixas cresce com o tempo e as consultas degradam.
17. **EVITAR** comparar, somar ou agregar viagens de objetos com taxas de amostragem diferentes sem reamostrar ou sem usar a trajetória interpolada. Porque: a contagem de pontos reflete a taxa do aparelho, não o movimento.
18. **EVITAR** contar amostras dentro de uma célula como medida de tráfego. Porque: objeto lento gera muitas amostras e objeto rápido gera poucas; conte visitas (entrada seguida de saída) ou viagens.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A consulta dominante é "histórico do objeto X no período" | Chave `(objeto, bin de tempo, instante)`; guarde por objeto e janela | Chave por tempo e espaço, com índice secundário por objeto |
| A consulta dominante é "quem passou pela área A entre t1 e t2" | Chave composta `(bin de tempo, fragmento, curva espaço-tempo, objeto)` | Partição por tempo com índice espacial por partição |
| As consultas são só de objeto e período, sem filtro espacial | Particionar por objeto e tempo, sem índice espacial | Adicionar índice espaço-tempo só quando a consulta por área aparecer |
| Os dados são pontos | Curva sobre pontos | Curva de extensão para segmentos e trajetórias inteiras |
| O período típico da consulta é de minutos a horas | Bin de dia | Bin de semana (padrão razoável) ou mês quando as consultas abrangem meses |
| O destino é reprodução animada ou cálculo de velocidade | Simplificar com distância sincronizada | Distância perpendicular só para desenho estático |
| A compressão ocorre no dispositivo ou no ingestor, sem ver o futuro | Algoritmo de janela (janela deslizante ou janela aberta) | Algoritmo recursivo sobre a trajetória completa (offline) |
| A trajetória completa está disponível e a qualidade da forma importa | Simplificação recursiva pelo ponto de maior erro | Janela, com erro um pouco maior |
| A trajetória será casada com o mapa ([18](./18-casamento-de-trajetoria-com-o-mapa.md)) | Casar antes de comprimir; guardar sequência de arestas e tempos | Comprimir geometricamente e casar depois, com perda de acurácia |
| A amostragem é densa e a análise é de paradas | Detecção por raio e duração sobre pontos brutos | Se há densidade variável, detecção com refinamento por densidade |
| O objeto some do sinal por muito tempo | Encerrar a viagem no intervalo máximo e registrar a lacuna | Interpolar apenas lacunas curtas, abaixo de um limite declarado |
| O volume cabe em um nó e a consulta é simples | Tabela única particionada por tempo | Armazenamento distribuído com chave composta |
| Preciso de fluxos OD e de velocidade por trecho | Derivar tabelas de viagens e de passagens por aresta ou célula | Consultar a bruta apenas para análises exploratórias |

> Nota (posição minoritária): alguns trabalhos tratam a segmentação por mudança de forma (curvatura, comprimento mínimo de descrição) como a técnica geral de segmentação. Em sistemas operacionais de frota prevalece a segmentação por tempo e por parada, porque tem semântica de negócio direta (viagem, parada, tempo de serviço); a por forma é usada em análise de comportamento.

## Checklist

**Ao planejar**
- [ ] A consulta dominante (por objeto, por área e período, por tempo) está escrita, com frequência e latência-alvo.
- [ ] A taxa de amostragem por objeto, o número de objetos e as horas ativas por dia estão estimados, e o volume diário e anual calculado (bruto, com índice, comprimido).
- [ ] Interpolação entre amostras definida (linear ou degrau).
- [ ] Bin de tempo escolhido pelo padrão de consulta, não pela distribuição dos dados.
- [ ] Chave inclui um fragmento para espalhar a escrita corrente.
- [ ] Precisão de coordenadas definida e coerente com a exatidão da fonte.
- [ ] Regras de segmentação em viagens e paradas parametrizadas (intervalo máximo, raio, duração mínima).
- [ ] Orçamento de erro de compressão definido por finalidade (desenho, velocidade, reprodução).
- [ ] Política de manter a bruta por quanto tempo e a derivada por quanto tempo, alinhada à retenção.
- [ ] Idempotência de gravação por (objeto, sessão, seq) e tratamento de fora de ordem.

**Ao revisar**
- [ ] A consulta dominante usa o prefixo da chave (plano de execução confirmado, sem varredura completa).
- [ ] A consulta por área e período não depende de varredura de todo o período.
- [ ] A simplificação usada na animação ou na velocidade tem erro medido em distância sincronizada.
- [ ] Há teste com trajetória que cruza a fronteira de bin e de célula, e com trajetória de um único ponto.
- [ ] Paradas com leitura oscilante são detectadas como uma única parada; paradas curtas em semáforo não viram parada de negócio.
- [ ] Viagens com lacuna de sinal acima do limite são cortadas, não ligadas por reta.
- [ ] Agregados por célula contam visitas, não amostras, e o par (célula, taxa de reamostragem) respeita a condição de salto.
- [ ] Coordenadas dos pontos descartados na simplificação não são recuperadas depois de a bruta expirar.
- [ ] Dados de trajetória individual passaram pela revisão de privacidade de [24](./24-privacidade-de-dados-de-localizacao.md).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabela única de pontos com índice espacial simples, e "histórico por veículo" demora com o crescimento | Chave `(objeto, bin de tempo, instante)` ou partição por tempo; índice espacial só para a consulta por área |
| Todas as escritas recentes caem em uma partição ou em um intervalo de chave | Fragmentar a chave por objeto ou por hash curto |
| Distância percorrida calculada somando amostras brutas com ruído | Filtrar ruído e outliers antes; considerar a trajetória casada com o mapa |
| Distância e velocidade calculadas depois de simplificação perpendicular agressiva | Simplificar com distância sincronizada ou calcular antes de simplificar |
| Trajetória substituída pela versão simplificada logo na ingestão | Guardar a bruta pelo prazo definido; derivar a simplificada |
| "Parada" = duas amostras seguidas com velocidade zero | Usar raio e duração mínima sobre um grupo de amostras |
| Viagem = tudo entre dois eventos de ignição, sem tratar lacuna | Cortar por intervalo máximo sem dado e registrar lacuna |
| Contagem de tráfego por célula = número de amostras na célula | Contar visitas (entrada e saída), com a condição de salto de célula respeitada |
| Aparelhos com taxas diferentes comparados sem reamostrar | Reamostrar em taxa fixa pela trajetória interpolada ou normalizar por tempo |
| Índice espaço-temporal tridimensional único cresce sem fim | Particionar por tempo e indexar o espaço dentro da partição |
| Dado fora de ordem sobrescreve ou duplica | Chave idempotente por (objeto, sessão, seq); ordem pela sequência, não pela chegada |
| Volume estimado só com o tamanho bruto da linha | Somar índice, réplicas, sobrecarga de linha e metadados; medir com amostra real |

## Exemplo agnóstico

### Esquema neutro

```
tabela amostra            -- bruta, particionada por bin_tempo
  bin_tempo     inteiro   -- dia (instante_medicao truncado)
  fragmento     inteiro   -- hash(objeto) mod N, espalha a escrita
  objeto_id     texto
  sessao, seq   inteiros  -- identificador da leitura, da ingestão
  instante_medicao  instante UTC      -- corrigido na ingestão (t_medicao_corr); define bin e ordem
  instante_medicao_bruto  instante UTC  -- como veio do aparelho
  instante_recebimento  instante UTC
  latitude, longitude   decimal (precisão declarada)
  velocidade, rumo, exatidao_m  opcionais
  chave primária (bin_tempo, fragmento, objeto_id, instante_medicao, sessao, seq)
                          -- reenvio pode trazer outro instante corrigido. Deduplicar antes,
                          -- na ingestão, por (objeto_id, sessao, seq): ver 19, regra 17

tabela viagem             -- derivada, uma linha por viagem
  viagem_id, objeto_id
  instante_inicio, instante_fim
  distancia_m, duracao_s
  origem_regiao, destino_regiao
  geometria_simplificada  (com erro máximo registrado)
  qualidade  (lacunas, nº de amostras)

tabela parada
  parada_id, objeto_id, instante_chegada, instante_saida
  centroide, raio_m, nº_amostras

tabela passagem_celula    -- agregado para consulta por área
  bin_tempo, celula_id, objeto_id, entrada, saida
```

### Detecção de paradas (pseudocódigo)

```
entrada: pontos P[0..n-1] ordenados por tempo
parâmetros: raio_max, duracao_min

i = 0
enquanto i < n:
    j = i + 1
    enquanto j < n e distancia(P[i], P[j]) <= raio_max:
        j = j + 1
    -- j é o primeiro ponto fora do raio de P[i]
    se tempo(P[j-1]) - tempo(P[i]) >= duracao_min:
        emitir parada(centro = média(P[i..j-1]),
                      chegada = tempo(P[i]), saida = tempo(P[j-1]))
        i = j
    senão:
        i = i + 1
```

### Segmentação em viagens

```
viagem atual = vazia
para cada parada e para cada ponto em ordem de tempo:
    se intervalo_sem_dado > lacuna_max: encerrar viagem atual (qualidade = lacuna)
    senão se ponto pertence a uma parada: encerrar viagem atual
    senão: acrescentar ponto à viagem atual
descartar viagens com menos de n_min pontos ou com distância menor que d_min
```

### Simplificação com erro sincronizado (recursiva)

```
simplificar(seg, eps):
    a = primeiro(seg), b = último(seg)
    se seg tem menos de 3 pontos ou tempo(b) = tempo(a): retorna seg sem pontos repetidos
    para cada ponto p em seg:
        p' = a + (b - a) * (tempo(p) - tempo(a)) / (tempo(b) - tempo(a))
        erro(p) = distancia(p, p')       -- posição que o objeto teria se andasse a velocidade constante
    m = ponto de maior erro
    se erro(m) <= eps: retorna [a, b]
    senão: retorna simplificar(seg[a..m], eps) + simplificar(seg[m..b], eps)[1..]
```

A versão online mantém uma janela que parte de uma âncora: acrescenta pontos enquanto o erro máximo na janela é menor que o limite; ao exceder, emite o ponto anterior ao estouro (janela deslizante) ou o ponto de maior erro (janela aberta) e reinicia a janela a partir dele.

### Consulta por área e período (esboço)

```
bins    = intervalo_de_bins(t1, t2)
células = células_da_curva_que_cobrem(retângulo A)
objetos = distintos(ler(passagem_celula, bin em bins, celula_id em células).objeto_id)
candidatos = ler(amostra, bin em bins, objeto_id em objetos)   -- pela chave; amostra não tem coluna de célula
resultado = filtrar candidatos por tempo e geometria exatos
-- para a trajetória inteira, ler as amostras dos objetos achados
```

### Dimensionamento

```
pontos_por_dia = objetos * horas_ativas * 3600 / período_amostragem_s
volume_bruto_dia = pontos_por_dia * bytes_por_linha
volume_total_dia = volume_bruto_dia * fator_sobrecarga   -- índice, réplicas, metadados
```

Exemplo ilustrativo (premissas inventadas, a validar com amostra real): 10.000 veículos, 16 h ativas, amostra a cada 10 s resultam em 10.000 × 16 × 3600 / 10 = 57,6 milhões de pontos por dia. Com 40 bytes por linha (identificador 8, instante 8, latitude 8, longitude 8, atributos 8) são cerca de 2,3 GB por dia antes de índice e réplicas; com fator de sobrecarga de 2 a 3, cerca de 5 a 7 GB por dia. Com codificação por diferenças (deltas de poucos bytes por ponto) o mesmo dia ocupa uma fração disso. Reduzir a amostragem de 10 s para 30 s corta o volume por três, mas um veículo a 20 m/s anda 600 m entre amostras, o que prejudica detecção de paradas curtas e casamento com o mapa.

### Precisão e deslocamento

Um grau de latitude vale cerca de 111 km; cinco casas decimais correspondem a cerca de 1,1 m e seis a cerca de 0,11 m. Para posição de receptor comum, cinco casas bastam.

## Referências

**Livros**
- Ralf Hartmut Güting e Markus Schneider, *Moving Objects Databases*, Morgan Kaufmann, 2005, caps. 4 (Modeling and Querying History of Movement), 5 (Data Structures and Algorithms for Moving Objects Types) e 7 (Spatio-Temporal Indexing) — https://shop.elsevier.com/books/moving-objects-databases/g%C3%BCting/9780120887996 — embasa: modelo de trajetória como objeto com interpolação, índice espaço-temporal e distinção entre posição atual e histórico (página da editora com descrição e sumário; texto dos capítulos não aberto: citado por conhecimento consolidado, confirmado pelo artigo do modelo discreto e pela pesquisa de Zheng).

**Artigos/papers**
- Yu Zheng, *Trajectory Data Mining: An Overview*, ACM Transactions on Intelligent Systems and Technology, 6(3), 2015, seções 3 e 4 — https://www.microsoft.com/en-us/research/wp-content/uploads/2015/09/TrajectoryDataMining-tist-yuzheng.pdf — embasa: filtragem de ruído, detecção de paradas por âncora, distância e duração, compressão offline e online com erro perpendicular e sincronizado, segmentação por tempo, forma e semântica, e as três famílias de índice espaço-temporal.
- Forlizzi, Güting, Nardelli e Schneider, *A Data Model and Data Structures for Moving Objects Databases* (resumo do autor), SIGMOD 2000 — https://www.fernuni-hagen.de/pi4pp/gueting/abstracts/DiscreteModel.html — embasa: representação em fatias (unidades) com função simples do tempo.
- Nirvana Meratnia e Rolf A. de By, *Aggregation and Comparison of Trajectories*, ACM GIS 2002 — https://ris.utwente.nl/ws/files/5406898/ACMGIS02.pdf — embasa: reamostragem em taxa constante, tamanho de célula versus velocidade máxima e taxa, e contagem de visitas em vez de amostras. O artigo de compressão da mesma dupla (EDBT 2004) foi pesquisado mas o texto não foi aberto; as regras sobre erro sincronizado e algoritmos de janela se apoiam em Zheng e na documentação do MobilityDB.

**Blogs**
- Nenhum.

**Sites/guias de referência**
- Documentação do MobilityDB, manual (cap. 9, simplificação) — https://mobilitydb.github.io/MobilityDB/master/ch09.html — embasa: simplificação com distância mínima, distância máxima e Douglas-Peucker, e a escolha entre distância sincronizada (animação) e espacial (desenho estático).
- MobilityDB, página inicial — https://mobilitydb.com/ — embasa: tipos de ponto temporal geométrico e geográfico, operações de velocidade, direção e distância.
- Documentação do GeoMesa, visão geral dos índices — https://www.geomesa.org/documentation/stable/user/datastores/index_overview.html — embasa: índices por curva em três dimensões para pontos e por extensão para geometrias não pontuais, índice só espacial quando não há tempo.
- Documentação do GeoMesa, configuração de índices — https://www.geomesa.org/documentation/stable/user/datastores/index_config.html — embasa: intervalo de tempo do índice (dia, semana, mês, ano) escolhido pelo padrão de consulta e fragmentos de escrita (shards) com seu custo.
- Google Developers, *Encoded Polyline Algorithm Format* — https://developers.google.com/maps/documentation/utilities/polylinealgorithm — embasa: codificação por diferenças, quantização por escala 10^5, mapeamento de sinal e blocos de 5 bits com bit de continuação.
