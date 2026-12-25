---
assunto: geoespacial-e-localizacao
topico: agregacao-espacial-para-visualizacao
resumo: "Como reduzir milhões de pontos e áreas a algo legível e leve em cada zoom (agrupamento de marcadores, células, mapa de calor, coroplético), onde agregar e quais distorções a agregação introduz."
quando_ler: "ao exibir mais pontos do que cabem legíveis no mapa, ao escolher entre marcadores agrupados, células, calor ou coroplético, ou ao decidir onde calcular a agregação"
relacionados: [geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial, geoespacial-e-localizacao/21-tiles-de-mapa-vetoriais-e-raster, geoespacial-e-localizacao/22-mapas-interativos-no-cliente, geoespacial-e-localizacao/24-privacidade-de-dados-de-localizacao, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais]
---
# Agregação espacial para visualização

## Conceitos

**Problema.** Um mapa tem uma quantidade fixa de pixels. Desenhar cada ponto de um conjunto grande causa três falhas: sobreposição (o leitor não distingue 10 de 10 mil pontos no mesmo pixel), custo (transferência, memória e desenho crescem com N) e ruído (o padrão some). Agregar troca N entidades por M ≪ N resumos cujo número depende da área visível e do zoom, não do volume de dados.

**Quatro famílias de técnica.** Cada uma responde a uma pergunta visual diferente.

| Família | Unidade de saída | Pergunta que responde | Preserva |
|---|---|---|---|
| Agrupamento de marcadores | Grupo de pontos próximos em tela, com contagem e centroide | "Há quantos itens por aqui e onde clicar para ver cada um?" | Acesso aos itens individuais |
| Células regulares (quadradas, hexagonais) | Célula de grade com valor agregado | "Onde está concentrado e quão concentrado?" (comparação entre regiões) | Magnitude comparável, sem relação com fronteiras administrativas |
| Estimativa de densidade (mapa de calor) | Superfície contínua suavizada | "Qual é a forma geral da concentração?" | Forma e gradiente; perde contagem exata e identidade |
| Coroplético (áreas pré-definidas) | Polígono administrativo ou estatístico com cor por classe | "Como uma taxa ou densidade varia entre regiões nomeadas?" | Vínculo com unidades que o leitor conhece |

**Agrupamento hierárquico de marcadores.** Constrói-se uma pilha de níveis de zoom. No nível mais fino estão os pontos originais. Para subir um nível, varre-se os itens do nível anterior; cada item ainda não absorvido recolhe os vizinhos dentro de um raio medido em pixels de tela naquele zoom e forma um grupo com contagem somada e centroide ponderado. O resultado de um nível é a entrada do próximo, de modo que um grupo de nível Z contém grupos ou pontos de nível Z+1 (relação pai-filho). Como o raio é em pixels e a escala dobra a cada zoom, o raio no terreno cai pela metade a cada nível: por isso os grupos se separam ao aproximar.

**Células.** Cada ponto cai em exatamente uma célula de uma grade regular, cujo tamanho é fixado no terreno (ou em pixels, conforme o desenho). O valor da célula é contagem, soma, média ou outra função de um atributo. Quadrados têm cálculo trivial (divisão inteira das coordenadas). Hexágonos têm a distância do centro a todos os seis vizinhos igual, o que torna a leitura de gradientes e a suavização mais uniformes que nos quadrados, que têm vizinhos por aresta e por vértice a distâncias diferentes. Hexágonos custam mais para calcular e não se subdividem exatamente em hexágonos menores. A grade como estrutura de índice é tratada em [grades hierárquicas](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md); aqui a grade é só o meio de agregar para desenhar.

**Mapa de calor.** Cada ponto contribui com um "núcleo" (kernel), uma função que decai com a distância até um raio; a superfície é a soma dos núcleos, mapeada para uma rampa de cores. O raio de suavização (largura de banda) é o parâmetro dominante: raio pequeno mostra manchas isoladas, raio grande funde tudo em uma mancha. Há duas semânticas de raio. Raio em pixels de tela muda o significado ao dar zoom (o mesmo número de pixels cobre menos terreno). Raio em distância no terreno mantém o significado estável entre zooms. A escala de cores também tem duas semânticas: relativa às feições visíveis (a cor mais quente é o máximo da vista atual; só serve para ver detalhe local) ou fixa (comparável entre vistas e áreas).

**Coroplético.** Cada polígono recebe uma cor conforme a classe do seu valor. O valor deve ser uma razão (taxa, percentual, densidade), não um total. Totais refletem o tamanho da unidade ou da população, não o fenômeno.

**Distorções inevitáveis de qualquer agregação.**
1. **Problema da unidade de área modificável (MAUP).** Totais, taxas e correlações dependem da forma e da escala das unidades escolhidas. *Efeito de escala*: o resultado muda com o nível de agregação (em geral, a correlação sobe com unidades maiores). *Efeito de zoneamento*: com a mesma escala, redesenhar as fronteiras muda o resultado. Não existe unidade "correta" para um fenômeno contínuo; a escolha é parte da conclusão.
2. **Contagem bruta reproduz a população.** Onde há mais gente há mais de quase tudo (corridas, chamados, ocorrências). Um mapa de contagens mostra onde as pessoas vivem, não onde o fenômeno é intenso.
3. **Área desigual.** Células ou polígonos de áreas diferentes tornam contagens e densidades incomparáveis. Uma grade quadrada definida em coordenadas geográficas ou em projeção cilíndrica tem células cuja área no terreno varia muito com a latitude (ver [projeções](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md)). Polígonos administrativos grandes dominam a percepção visual mesmo com pouca população.
4. **Homogeneidade falsa.** Um polígono ou célula é pintado de uma cor só, como se o fenômeno fosse uniforme dentro dele.
5. **Instabilidade por amostra pequena.** Taxas em unidades com poucos casos oscilam muito e produzem extremos enganosos.

**Onde agregar.** Três locais, com custos distintos:
- *Cliente*: recebe pontos e agrega localmente. Simples e reativo, mas limitado pelo volume transferível e pela memória (ordem de dezenas a poucas centenas de milhares de pontos, conforme dispositivo).
- *Servidor sob demanda*: recebe a vista (caixa envolvente e zoom) e devolve o agregado. Escala com o volume de dados, mas cada pan e zoom vira uma consulta.
- *Pré-agregação*: calcula-se antes, por zoom e por célula, e serve-se o resultado pronto (muitas vezes dentro dos tiles; ver [tiles](./21-tiles-de-mapa-vetoriais-e-raster.md)). Latência mínima e custo previsível; o preço é o reprocessamento ao mudar os dados ou a regra.

## Regras

1. **DEVE** escolher a técnica pela pergunta do leitor, não pela facilidade: identidade dos itens → agrupamento de marcadores; comparar concentração entre regiões sem fronteira fixa → células; forma geral da concentração → mapa de calor; taxa por região nomeada → coroplético. Porque: cada técnica esconde algo que as outras mostram, e a pergunta decide o que pode ser sacrificado.
2. **DEVE** normalizar valores antes de colorir polígonos ou células quando o fenômeno depende de população ou área (por habitante, por área, por exposição). Contagem bruta só é aceitável quando a pergunta é de fato "quantos" e o leitor sabe disso. Porque: sem normalização o mapa devolve a distribuição da população.
3. **DEVE** normalizar também densidades por área real da célula, não por número de células, quando as células têm áreas desiguais. Porque: contagem por célula de áreas diferentes não é densidade.
4. **DEVE** classificar sobre o valor já normalizado, nunca sobre o total. Porque: a escolha de classes sobre totais cria um mapa de população com legenda de fenômeno.
5. **DEVE** escolher o método de classes a partir da distribuição dos valores (histograma): quase normal → desvio padrão em torno da média; assimétrica → intervalos geométricos ou quantis; uniforme ou ordinal → intervalos iguais ou quantis; grupos naturais claros → quebras naturais. Porque: intervalos iguais com valores extremos empilham a maioria dos itens nas primeiras classes e anulam o contraste.
6. **DEVE** usar rampa sequencial para valores que vão de pouco a muito, rampa divergente apenas quando há ponto médio com significado (média, zero, meta) e rampa qualitativa só para categorias sem ordem. Porque: a rampa comunica a estrutura do dado antes da leitura da legenda.
7. **DEVE** verificar legibilidade da rampa para daltonismo e para impressão ou escala de cinza quando o mapa for compartilhado. Porque: parte do público não distingue vermelho e verde, e cor é o único canal de valor.
8. **DEVERIA** limitar o número de classes entre 4 e 7 em mapas classificados (faixa tolerada: 3 a 9 conforme o caso) e justificar valores acima. Porque: o leitor precisa memorizar a legenda; menos classes são melhores, mas o número altera o padrão visível, então teste duas ou três opções.
9. **DEVE** usar raio e grade de agrupamento em pixels de tela para marcadores (a legibilidade é um fenômeno de tela), e tamanho de célula fixo no terreno quando o valor da célula precisa ser comparável entre zooms. Porque: marcadores se sobrepõem em pixels; densidade comparável exige área constante.
10. **DEVE** construir o agrupamento de marcadores em níveis encadeados (cada nível calculado a partir do anterior), com identificador estável do grupo por nível e referência ao pai. Porque: assim um grupo ao aproximar se divide exatamente em seus filhos, sem pontos que trocam de grupo ou "pulam".
11. **DEVE** oferecer para cada grupo duas operações: listar os filhos imediatos e informar o zoom mínimo em que o grupo deixa de existir (para o clique "aproximar até abrir"). Porque: sem isso o usuário clica e o mapa não mostra nenhuma mudança, ou aproxima demais.
12. **DEVE** agregar propriedades de domínio dos grupos por função associativa e comutativa (soma, contagem, mínimo, máximo, soma e contagem para média). Porque: o resumo de um grupo é composto dos resumos dos filhos; funções não decomponíveis (mediana, distintos exatos) forçam voltar aos pontos.
13. **DEVE** tratar o conjunto base como imutável por versão no índice de agrupamento e reconstruí-lo (ou atualizá-lo em lote) quando os pontos mudam. Porque: inserir um ponto em um grupo hierárquico altera grupos de vários níveis e quebra a estabilidade.
14. **DEVE** calcular a agregação no servidor, ou pré-computada, quando o volume de pontos na vista excede o que o cliente consegue transferir e desenhar com fluidez. Porque: o custo no cliente cresce com N; o agregado cresce só com a vista.
15. **DEVERIA** pré-agregar por nível de zoom e por célula quando os dados mudam pouco e a leitura é muito frequente; **DEVERIA** agregar sob demanda quando há filtros dinâmicos de combinação ampla (tempo, categoria, atributo) que tornariam a pré-agregação combinatória. Porque: pré-agregar é barato por leitura, mas multiplica o armazenamento por cada combinação de filtros.
16. **DEVE** limitar a quantidade de itens devolvida por requisição de agregação (teto de células ou grupos) e definir regra de degradação (aumentar o tamanho de célula) em vez de falhar. Porque: uma vista muito afastada com célula fina gera milhões de células.
17. **DEVE** fixar a escala de cor entre vistas quando o leitor precisa comparar regiões ou momentos, e declarar na interface quando a escala é relativa à vista. Porque: escala relativa faz a "área mais quente" mudar a cada pan sem que os dados mudem.
18. **DEVE** exibir contagem ou denominador junto à taxa em unidades pequenas, ou suprimir/suavizar a taxa abaixo de um mínimo de observações. Porque: taxas com poucos casos produzem extremos aleatórios. (Supressão por privacidade é outro assunto: [privacidade de dados de localização](./24-privacidade-de-dados-de-localizacao.md).)
19. **DEVERIA** testar a conclusão com pelo menos dois tamanhos de célula ou duas partições quando o resultado embasar decisão (análise de sensibilidade do MAUP). Porque: uma conclusão que desaparece ao mudar a unidade é artefato da unidade.
20. **DEVERIA** usar símbolos proporcionais (área do símbolo proporcional ao valor, raio proporcional à raiz quadrada do valor) quando a pergunta é sobre totais e se quer evitar que polígonos grandes dominem. Porque: o olho compara áreas, então o raio deve crescer com a raiz quadrada.
21. **EVITAR** colorir polígono por contagem bruta com legenda de "intensidade". Porque: é o erro mais comum e o leitor interpreta como taxa.
22. **EVITAR** mapa de calor para dados esparsos ou categóricos. Porque: a suavização cria densidade onde não há dado; nesses casos prefira marcadores agrupados ou células.
23. **EVITAR** células quadradas em coordenadas geográficas cobrindo grande extensão de latitude sem corrigir a área. Porque: as células encolhem rumo aos polos e densidades por célula ficam enviesadas.
24. **EVITAR** reagrupar marcadores no cliente a cada movimento do mapa recomputando do zero para volumes grandes. Porque: o custo repetido causa travamentos, e a composição dos grupos pode mudar a cada pan.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Usuário precisa chegar ao item individual (clicar, ver detalhe) | Agrupamento hierárquico de marcadores com expansão por clique | Se só importa o padrão, célula ou calor |
| Pergunta é "onde concentra mais" entre regiões sem fronteira relevante | Células de área constante, valor normalizado | Se há unidade administrativa de interesse, coroplético |
| Pergunta é "qual a forma/mancha" da concentração, com muitos pontos densos | Mapa de calor com raio em distância no terreno ou escala de referência fixa | Se pontos esparsos, marcadores ou células |
| Pergunta é "como a taxa varia entre regiões nomeadas" | Coroplético sobre taxa ou densidade, classes escolhidas pela distribuição | Se a pergunta é de totais, símbolos proporcionais |
| Dado depende de população | Normalizar por população (ou exposição) | Se depende de área, densidade por área real |
| Distribuição dos valores é muito assimétrica | Quantis, intervalos geométricos ou quebras naturais | Se aproximadamente normal, desvio padrão ou intervalos iguais |
| Valores têm ponto médio com sentido | Rampa divergente centrada nele | Senão, rampa sequencial |
| Volume na vista cabe no cliente (ordem de dezenas de milhares de pontos) e sem filtros pesados | Agregar no cliente | Se maior, servidor ou pré-agregado |
| Dados mudam pouco, leitura muito frequente, filtros poucos | Pré-agregar por zoom e por célula, servir em tiles | Se filtros dinâmicos amplos, agregar no servidor sob demanda sobre índice espacial |
| Dados mudam em fluxo contínuo | Agregar sob demanda ou pré-agregar incrementalmente por janela de tempo | Se quase estático, reconstruir em lote |
| Células comparadas entre zooms | Tamanho de célula no terreno, constante | Se só legibilidade, tamanho em pixels, mas rotular que não é comparável |
| Região cobre muitas latitudes | Grade em projeção de área igual, ou hexágonos de área quase constante | Se região pequena, quadrados na projeção local |
| Células pequenas com poucas observações | Suprimir ou suavizar a taxa, mostrar o denominador | Se grandes, taxa direta |

> Nota (posição minoritária): parte da literatura de cartografia defende mapas sem classes (cor contínua proporcional ao valor) por não esconder variação dentro das classes. A posição dominante em produto é classificar, porque o leitor associa cor a legenda com mais facilidade; use mapa sem classes quando o objetivo é exploração e a legenda não for crítica.

> Nota (posição minoritária): hexágonos são vendidos como "melhores" que quadrados. A vantagem real é distância uniforme entre vizinhos e menor viés de borda; não eliminam o MAUP, e quadrados ganham quando há alinhamento com uma grade de origem já usada (rasters, tiles) ou quando o cálculo é feito no dispositivo com muito volume.

> Nota (posição minoritária): alguns autores preferem estabilidade de grupos sobre qualidade geométrica de agrupamento (por exemplo, grupos com centroide mais "equilibrado" via algoritmos iterativos). A posição dominante em escala web é o agrupamento guloso por raio, em níveis encadeados, por ser rápido e previsível, aceitando grupos não ótimos.

## Checklist

**Ao planejar**
- [ ] A pergunta visual do leitor está escrita em uma frase e determina a técnica.
- [ ] Definiu-se o denominador (população, área, exposição) ou justificou-se a contagem bruta.
- [ ] Definiu-se o intervalo de zooms em que cada técnica vale (por exemplo, calor ou células no longe, marcadores no perto) e a regra de transição entre elas.
- [ ] Estimou-se o volume de pontos por vista nos piores zooms e decidiu-se onde agregar (cliente, servidor, pré-computado).
- [ ] Definiu-se o teto de itens por resposta e a regra de degradação.
- [ ] Definiu-se se a escala de cor é fixa ou relativa e se a comparação entre vistas importa.
- [ ] Para células: tamanho no terreno ou em pixels; forma; projeção para área.
- [ ] Para marcadores: raio em pixels, mínimo de pontos para formar grupo, zoom máximo de agrupamento, funções de agregação de propriedades.
- [ ] Para coroplético: fonte das unidades e do denominador, versão das fronteiras, método e número de classes.
- [ ] Definiu-se a política de atualização (reconstrução em lote, janela incremental) e o atraso aceitável.

**Ao revisar**
- [ ] Nenhum coroplético ou célula colorida por total quando o fenômeno depende de população.
- [ ] Legenda mostra unidade, método de classes e, quando existir, a escala relativa.
- [ ] Rampa adequada ao tipo de dado e checada para daltonismo.
- [ ] Classes conferidas com histograma; extremos tratados de forma explícita.
- [ ] Teste de sensibilidade: o padrão sobrevive a outro tamanho de célula ou outra partição.
- [ ] Ao dar zoom, grupos se dividem nos filhos, sem pontos que mudam de grupo e sem grupos que somem e voltam.
- [ ] Clicar em um grupo aproxima o suficiente para que ele se abra.
- [ ] Soma das contagens dos filhos é igual à do pai em todos os níveis.
- [ ] Unidades pequenas exibem denominador ou têm taxa suprimida/suavizada.
- [ ] Células em latitudes diferentes têm área comparável ou foram normalizadas.
- [ ] Requisições limitadas em número de itens; sem explosão de células em zoom baixo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mapa de "chamados por bairro" coincide com o mapa de população | Normalizar por habitante ou por base de clientes; mostrar total apenas em símbolo proporcional |
| Quase todo o mapa na primeira classe, uma região isolada na última | Trocar intervalos iguais por quantis, intervalos geométricos ou quebras naturais; tratar extremo à parte |
| Mapa de calor "pisca" e muda de cor ao mover o mapa | Escala de cor fixa e raio no terreno, ou rotular a escala como relativa |
| Mapa de calor vira uma mancha única ao afastar ou pontos soltos ao aproximar (raio fixo em pixels) | Definir o raio no terreno ou como função do zoom; limitar a faixa de zoom do calor |
| Marcadores agrupados trocam de grupo a cada pan | Agrupar em níveis encadeados sobre o conjunto inteiro, não sobre os pontos visíveis |
| Grupo clicado não muda a vista | Aproximar até o zoom de expansão do grupo; se for o último nível, listar os itens |
| Soma das contagens dos grupos na vista difere do total filtrado | Itens duplicados em grupos de borda ou perdidos fora da caixa; buscar com margem e deduplicar |
| Células mais densas perto do equador sem razão causal | Corrigir área por projeção ou normalizar por área real |
| Taxa de 100% numa unidade com 2 observações | Mostrar denominador, suprimir ou suavizar taxa em amostras pequenas |
| Conclusão muda totalmente ao trocar a grade | Reportar sensibilidade; não basear decisão em uma única partição |
| Cliente trava com centenas de milhares de marcadores | Agregar no servidor ou pré-agregar; limitar por vista |
| Pré-agregação com muitos filtros explode em armazenamento | Pré-agregar só dimensões de filtro frequentes; agregar o resto sob demanda |
| Legenda de 15 classes em tons parecidos | Reduzir classes; usar rampa com contraste e conferir daltonismo |
| Mapa de calor sobre dados categóricos ou muito esparsos | Trocar por marcadores agrupados ou células |

## Exemplo agnóstico

Pseudocódigo para o núcleo de dois componentes: agrupamento hierárquico em níveis encadeados e agregação em células com normalização.

```text
// Parâmetros
RAIO_PX      = 40          // raio de agrupamento em pixels de tela
MIN_PONTOS   = 2
ZOOM_MIN, ZOOM_MAX = 0, 16
TAM_TILE_PX  = 512

// Projeta (lon, lat) para coordenadas normalizadas x,y em [0,1] (projeção plana de tela)

funcao construirNiveis(pontos):
    nivel[ZOOM_MAX + 1] = [ item(id, x, y, contagem=1, props=resumo(p)) para p em pontos ]
    para z de ZOOM_MAX descendo até ZOOM_MIN:
        raio = RAIO_PX / (TAM_TILE_PX * 2^z)          // raio no espaço normalizado
        indice = indiceEspacial(nivel[z + 1])           // índice para busca por raio
        visitado = {}
        proximo = []
        para cada item i em nivel[z + 1]:
            se i.id em visitado: continuar
            visitado.add(i.id)
            vizinhos = indice.buscarRaio(i.x, i.y, raio) menos visitado
            se (1 + tamanho(vizinhos)) < MIN_PONTOS:
                proximo.add(i)                           // permanece individual
                continuar
            grupo = novoGrupo(
                id      = novoId(),
                filhos  = [i] + vizinhos,
                contagem = soma(f.contagem),
                x       = soma(f.x * f.contagem) / contagem,   // centroide ponderado
                y       = soma(f.y * f.contagem) / contagem,
                props   = reduzir(f.props para cada filho)      // soma, min, max, soma+contagem
            )
            marcarPai(filhos, grupo.id)
            visitado += vizinhos
            proximo.add(grupo)
        nivel[z] = proximo
    retornar nivel

funcao consultar(caixa, zoom):
    z = limitar(arredondar(zoom), ZOOM_MIN, ZOOM_MAX)
    retornar indiceNivel[z].buscarCaixa(expandir(caixa, margemEmPx = RAIO_PX))

funcao zoomDeExpansao(grupo):
    retornar menor z > nivelDe(grupo) em que algum filho de grupo ja e separado de seus irmaos
    // limitado a ZOOM_MAX

// Agregação em células com normalização (valor = eventos por 1000 habitantes)
funcao agregarCelulas(pontos, tamCelulaMetros, denominadorPorCelula):
    contagem = mapa vazio
    para cada p em pontos:
        c = celulaDe(p, tamCelulaMetros)        // grade em projeção de área igual
        contagem[c] += 1
    resultado = []
    para cada c em celulasDaAreaDeEstudo:         // não só as que receberam ponto: taxa zero é informação
        n = contagem.obter(c, padrao=0)
        den = denominadorPorCelula(c)             // habitantes na célula (por interpolação areal)
        se den < MIN_DENOMINADOR:
            resultado.add({c, valor=nulo, n, den})   // suprime ou marca como instável
        senao:
            resultado.add({c, valor = 1000 * n / den, n, den})
    limites = classificar(valoresNaoNulos(resultado), metodo=quantis, classes=5)
    retornar resultado, limites                      // devolve n e den: a legenda cita o denominador
```

Invariantes verificáveis em teste: (1) em todo nível, soma de `contagem` = número total de pontos; (2) cada filho de um nível pertence a exatamente um pai; (3) `consultar` com caixa que cobre o mundo devolve itens cuja soma é o total; (4) mudar a ordem de entrada dos pontos não muda a soma por região (a composição dos grupos pode mudar; por isso o conjunto de entrada deve ser ordenado de forma determinística quando a estabilidade entre execuções importa).

## Referências

**Livros**
- Mark Monmonier, *How to Lie with Maps*, capítulos sobre mapas de dados (coropléticos) e generalização — https://www.press.uchicago.edu/dam/ucp/books/pdf/course_intro/978-0-226-43592-3_course_intro.pdf (abri o PDF de introdução de curso da editora, que traz apenas metadados e nenhum texto legível; aberto apenas o registro bibliográfico) — (não aberto: citado por conhecimento consolidado) — embasa: tese de que escolha de classes, unidade de agregação e dados não normalizados distorcem a leitura; confirmada pelas fontes abertas de guia de visualização e curso listadas abaixo.

**Artigos/papers**
- Stan Openshaw, *The Modifiable Areal Unit Problem* (CATMOG 38, 1984), resumido em https://en.wikipedia.org/wiki/Modifiable_areal_unit_problem — embasa: definição de MAUP, efeitos de escala e de zoneamento, mitigação por análise de sensibilidade (aberto o resumo enciclopédico, não o artigo original).

**Blogs**
- Uber Engineering, *H3: Uber's Hexagonal Hierarchical Spatial Index* — https://www.uber.com/blog/h3/ — embasa: motivação de hexágonos para agregação (distância uniforme entre vizinhos, menor erro de quantização), limitação da subdivisão não exata e dos pentágonos.
- Vladimir Agafonkin, *Clustering millions of points on a map with Supercluster* (Mapbox) — https://blog.mapbox.com/clustering-millions-of-points-on-a-map-with-supercluster-272046ec5c97 — (não aberto: acesso retornou HTTP 403; conteúdo conhecido por conhecimento consolidado e confirmado pelo README do projeto listado abaixo) — embasa: agrupamento hierárquico por zoom com níveis encadeados.

**Sites/guias de referência**
- Supercluster (repositório e README) — https://github.com/mapbox/supercluster — embasa: raio em pixels, mínimo de pontos, zoom máximo, funções de map/reduce para propriedades, `getChildren`, `getLeaves`, `getClusterExpansionZoom`, índice imutável após carga.
- deck.gl, documentação da camada de agregação hexagonal — https://deck.gl/docs/api-reference/aggregation-layers/hexagon-layer — embasa: raio de célula em metros, funções de agregação (soma, média, mínimo, máximo, contagem), escala de cor por quantis ou quantização, agregação em GPU versus CPU e suas limitações.
- ColorBrewer — https://colorbrewer2.org/ — embasa: tipos de esquema (sequencial, divergente, qualitativo), número de classes de 3 a 12, filtros de segurança para daltonismo, impressão e fotocópia.
- Penn State, *Making Choropleth Maps* — https://courses.ems.psu.edu/geog486/node/881 — embasa: métodos de classificação e escolha pela distribuição, número de classes, armadilhas de padrões de software e de amostras pequenas.
- Portal de guia de visualização da União Europeia, *Choropleth classification methods* — https://data.europa.eu/apps/data-visualisation-guide/choropleth-classification-methods — embasa: intervalos iguais, quebras redondas, contagem igual, desvio padrão, efeito de extremos.
- Portal de guia de visualização da União Europeia, *Normalising data for mapping* — https://data.europa.eu/apps/data-visualisation-guide/normalising-data-for-mapping — embasa: normalização por população, exemplo de mapa que reflete população, símbolos proporcionais com raiz quadrada.
- Esri, documentação de mapa de calor (ArcGIS Pro) — https://doc.esri.com/en/arcgis-pro/latest/help/mapping/layer-properties/heat-map.html — embasa: densidade constante versus dinâmica, raio em unidades de tela e travamento em escala de referência, limites para dados esparsos.
