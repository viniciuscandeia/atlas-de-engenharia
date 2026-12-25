---
assunto: geoespacial-e-localizacao
topico: grades-hierarquicas-e-curvas-de-preenchimento-de-espaco
resumo: "Discretizar a superfície em células com identificador inteiro ou textual que serve de chave ordenável, cobrir regiões por conjuntos de células convertidos em poucas faixas de chave e escolher resolução e forma de célula (quadrada, face de cubo, hexagonal)."
quando_ler: "ao precisar de consulta por região, agregação, cache ou particionamento sobre um armazenamento ordenado ou chave-valor sem índice espacial nativo, ou ao escolher entre grade de células e árvore espacial"
relacionados: [geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/04-distancia-e-geometria-na-esfera-e-no-plano, geoespacial-e-localizacao/05-predicados-e-operacoes-espaciais, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, geoespacial-e-localizacao/09-cercas-geograficas, geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial, geoespacial-e-localizacao/23-agregacao-espacial-para-visualizacao, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais, banco-de-dados, escalabilidade-e-performance]
---
# Grades hierárquicas e curvas de preenchimento de espaço

## Conceitos

**Ideia central.** Uma grade hierárquica divide a superfície em células e dá a cada célula um identificador. Um ponto vira o identificador da célula que o contém, na resolução escolhida. Se o identificador preserva ordem de localidade (células próximas tendem a ter identificadores próximos), qualquer armazenamento que ordene chaves unidimensionais (índice ordenado, tabela de chave-valor com varredura por faixa, arquivo particionado por chave) passa a responder consultas espaciais sem estrutura espacial dedicada. A dimensão 2D é reduzida a 1D por uma **curva de preenchimento de espaço**: um percurso que visita todas as células de um nível uma única vez.

**Hierarquia e prefixo.** Cada célula se divide em filhas (4 em grades quadradas e de face de cubo; 7 aproximadas em grades hexagonais). O identificador é construído de modo que o ancestral é prefixo (ou intervalo) do descendente. Consequência: "todos os pontos dentro da célula C" equivale a "chaves com prefixo de C", isto é, uma única faixa contígua de chave. Subir de resolução é truncar; descer é acrescentar dígitos.

**Curva de ordem Z (Morton).** O identificador é a **intercalação dos bits** das coordenadas discretizadas (um bit de x, um de y, alternados). É barata de calcular e de inverter, e é estável: a ordem de uma célula não muda ao refinar a grade. Em contrapartida, a curva dá saltos longos ao passar de um quadrante para outro, então células vizinhas podem ter identificadores muito distantes.

**Curva de Hilbert.** Percurso contínuo: células consecutivas na ordem são sempre adjacentes no espaço. Cada quadrante é visitado inteiro antes de passar ao próximo, com rotações e reflexões da forma-base. Calcular e inverter o identificador é mais caro (máquina de estados por nível) do que intercalar bits, e a ordem depende da orientação do quadrante pai. Em contrapartida, tem a melhor localidade entre as curvas comuns (ver Regras 5 e 6).

**Medida de qualidade: número de aglomerados.** Uma região de consulta, mapeada para a curva, vira um conjunto de faixas contíguas de chave (aglomerados). Cada faixa custa uma busca posicionada; faixas a mais custam mais buscas, e faixas largas demais trazem falsos positivos. O número de aglomerados cresce com o **perímetro** (a hipersuperfície) da região, não com a área. Para consulta retangular em 2D, a média de aglomerados da curva de Hilbert é cerca de um quarto do perímetro; a da curva Z é cerca de um terço do perímetro mais dois terços do lado na direção desfavorável.

**Efeito de borda (descontinuidade).** Dois pontos a poucos metros um do outro, mas em lados opostos de uma fronteira de célula de nível alto (equador, meridiano de origem, divisa entre quadrantes grandes), podem ter prefixos totalmente diferentes. Prefixo comum longo implica proximidade; a recíproca é falsa. Toda consulta por proximidade sobre grade DEVE tratar as células vizinhas, não só a célula do ponto.

**Quatro famílias de grade.**

| Família | Célula | Hierarquia | Identificador | Distorção |
|---|---|---|---|---|
| Quadrada sobre projeção plana, texto base 32 | retângulo em graus de latitude/longitude | exata (4 filhas) | texto; cada caractere = 5 bits intercalados | alta: a largura em metros encolhe com o cosseno da latitude; células em latitude alta ficam estreitas; polos e antimeridiano são singularidades |
| Quadrada sobre projeção plana, inteiro (Morton/Hilbert) | quadrado no plano projetado | exata | inteiro | a da projeção escolhida (ver [03](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md)) |
| Faces de um cubo projetadas na esfera + Hilbert | quadrilátero esférico | exata (4 filhas), níveis 0 a 30 | inteiro de 64 bits: 3 bits de face, 2 bits por nível, bit terminador 1, zeros | baixa: razão máxima/mínima de área ≈ 2,1 a partir do nível 12; área média ÷4 por nível |
| Hexágonos sobre faces de um icosaedro | hexágono (12 pentágonos por resolução) | aproximada (abertura 7: 1/7 da área; filhos não cabem exatamente no pai) | inteiro de 64 bits: modo, resolução, célula-base, dígitos por resolução | baixa e quase uniforme; 16 resoluções; 122 células-base |

**Propriedades de vizinhança.** Quadrado: dois tipos de vizinho (4 por aresta, 4 por vértice), com distâncias de centro diferentes (1 e √2 do lado), o que obriga a tratar diagonais à parte. Hexágono: 6 vizinhos, todos por aresta, todos à mesma distância de centro; "anel de k células" aproxima um círculo melhor que o quadrado e permite suavizar gradientes com um só conjunto de coeficientes. Triângulo: três distâncias distintas. Pentágonos da grade hexagonal têm 5 vizinhos e exigem tratamento especial.

**Grade hexagonal e a hierarquia.** A hexagonal sacrifica o aninhamento exato: a pertinência lógica no identificador (filho de) é exata, mas a geometria do filho não está contida no pai. Truncar o identificador é rápido e consistente, porém "pontos com prefixo P" não é igual a "pontos geometricamente dentro do pai". Os limites das células em uma resolução fixa são exatos; só a relação entre resoluções é aproximada.

**Tamanho por resolução (ordem de grandeza).**

| Nível/resolução | Quadrada texto (caracteres) | Face de cubo (nível) | Hexagonal (resolução) |
|---|---|---|---|
| ≈ 1.000 km | 2 (±630 km) | 3 a 4 (área média ~1,3 milhão km² no nível 3) | 0 a 1 (4,4 milhões e 610 mil km²) |
| ≈ 20 km | 4 (±20 km) | 8 a 9 (~1.300 e ~324 km²) | 4 a 5 (~1.770 e ~253 km²) |
| ≈ 600 m | 6 (±610 m) | 12 a 13 (~5 e ~1,3 km²) | 8 a 9 (~0,74 e ~0,11 km²) |
| ≈ 20 m | 8 (±19 m) | 18 a 19 (~1.237 e ~309 m²) | 11 a 12 (~2.150 e ~307 m²) |

Valores aproximados, de tabelas das referências; usar para dimensionar, não para cálculo exato.

## Regras

1. **DEVE** armazenar o identificador da célula como coluna indexada ordenada (inteiro de largura fixa preferível a texto) além das coordenadas originais. Porque: a chave de célula é um filtro grosso; as coordenadas continuam sendo a fonte da verdade para o refinamento exato.
2. **DEVE** tratar a consulta por grade como duas fases: (a) cobrir a região por células e varrer faixas de chave (filtro), (b) aplicar o predicado geométrico exato sobre os candidatos (refinamento; ver [05](./05-predicados-e-operacoes-espaciais.md)). Porque: células cobrem mais que a região; sem refinamento há falsos positivos.
3. **DEVE** converter o conjunto de células de cobertura em **faixas contíguas de chave** e fundir faixas adjacentes ou sobrepostas antes de consultar. Porque: cada célula como busca isolada multiplica round trips; células de níveis diferentes e vizinhas na curva coalescem.
4. **DEVE** limitar o orçamento de células da cobertura (máximo de células e níveis mínimo e máximo). Porque: cobertura precisa de região grande gera milhares de células; cobertura grosseira gera varredura excessiva. O orçamento regula essa troca (padrão típico: poucas dezenas de células).
5. **DEVERIA** preferir a curva de Hilbert à curva Z quando as consultas por região dominam e o custo de cálculo do identificador é irrelevante frente ao I/O. Porque: o número médio de aglomerados é cerca de 25% do perímetro contra ~33% (mais um termo) na curva Z; menos faixas, menos buscas.
6. **DEVERIA** preferir a curva Z (intercalação de bits) quando o identificador precisa ser calculado em enorme volume, em linguagem de consulta simples, em dispositivos limitados, ou quando se quer aritmética de bits direta para vizinhos e prefixos. Porque: custo trivial, estabilidade entre resoluções e propriedades de prefixo exatas compensam a localidade um pouco pior.
7. **DEVE** incluir as células vizinhas na consulta por proximidade (anel de k células na resolução escolhida, com k derivado do raio e do tamanho da célula), e não apenas a célula do ponto central. Porque: o ponto pode estar a metros da borda; e prefixos dos lados da borda não se relacionam.
8. **DEVE** escolher a resolução de modo que o raio típico de consulta cubra de 1 a ~20 células e que a densidade de dados por célula seja moderada (centenas a poucos milhares de pontos). Porque: célula fina demais explode o número de faixas, a cardinalidade de chaves e o armazenamento; grossa demais devolve candidatos em excesso.
9. **DEVERIA** armazenar o ponto em **uma** resolução fina fixa (folha) e derivar níveis grossos por truncamento ou intervalo, em vez de gravar uma coluna por resolução. Porque: a hierarquia faz cada ancestral ser prefixo ou intervalo; uma coluna só atende todos os níveis.
10. **DEVE** usar grade de área aproximadamente igual (face de cubo ou hexagonal global) quando a célula é unidade de agregação estatística (densidade, taxa por célula) em escala continental ou em latitudes variadas. Porque: grades em graus têm células de área muito diferente entre equador e latitude alta, o que distorce contagens e comparações.
11. **DEVE** documentar a convenção de borda (célula semiaberta: inclui o limite inferior, exclui o superior) e a ordem de coordenadas (latitude, longitude ou o contrário). Porque: pontos exatamente na fronteira e coordenadas trocadas geram células erradas silenciosamente.
12. **DEVE** validar latitude em [-90, 90] e longitude em [-180, 180] antes de codificar, e tratar antimeridiano e polos explicitamente. Porque: entradas fora do domínio produzem identificadores sem sentido; regiões que cruzam o antimeridiano viram duas regiões.
13. **DEVERIA** usar os conjuntos compactados de células (substituir as 4 ou 7 filhas completas pelo pai) para armazenar e comparar regiões grandes. Porque: reduz o tamanho (ordem de 10x em regiões extensas) sem perder informação.
14. **EVITAR** tratar a grade hexagonal como se tivesse aninhamento geométrico exato; DEVE não usar "dentro do pai" como proxy de "dentro da região do pai". Porque: os filhos de um hexágono não cabem exatamente nele; faixas de prefixo diferem da geometria.
15. **EVITAR** usar a distância entre identificadores como medida de distância geográfica. Porque: a curva preserva localidade só estatisticamente; a diferença de chave não é proporcional à distância, e a grade em graus não é linear em metros.
16. **EVITAR** escolher a resolução pela precisão desejada do ponto. Porque: a célula é um balde de agregação e de filtro; a precisão do dado vem das coordenadas e da exatidão da fonte (ver [17](./17-fontes-de-posicao-e-exatidao.md)).
17. **DEVE** versionar o esquema de células (tipo de grade, resolução, orientação, biblioteca/versão do algoritmo) junto aos dados persistidos. Porque: mudar a grade sem migração invalida todos os identificadores gravados; e implementações podem divergir em casos de borda.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O armazenamento só tem índice ordenado ou chave-valor, sem índice espacial | Grade com identificador em chave ordenada | Usar índice espacial nativo/árvore ([06](./06-indexacao-espacial-por-arvores.md)) |
| Dados muito não uniformes (cidades densas e áreas vazias) e consulta por retângulo arbitrário | Árvore espacial: adapta-se à densidade | Grade com resolução ajustada à densidade típica e, se necessário, mais de um nível |
| Dados pontuais, consultas por raio ou região pequena e fixa, escrita em volume alto | Grade (inserção é gravar uma chave; sem rebalanceamento de árvore) | Árvore, se houver geometrias extensas (linhas, polígonos grandes) |
| Geometrias extensas que cruzam muitas células | Indexar a cobertura da geometria (várias entradas por objeto) com orçamento de células, ou usar árvore | Indexar só o ponto representativo se o erro for aceitável |
| Preciso de consulta de grupo por tile, cache de resposta ou chave de partição por região | Grade como chave de cache e de partição (célula = chave) | Particionar por faixas da árvore ou por critério administrativo |
| Agregação por região em escala global, latitudes variadas | Face de cubo ou hexagonal (área quase uniforme) | Grade em graus apenas em escala local ou se a distorção for aceita |
| Importa suavizar, vizinhança por rings, fluxo entre células (modelagem de movimento) | Hexagonal (um só tipo de vizinho) | Quadrada, se a regularidade em linhas e colunas importa (mosaico, imagens, álgebra de mapas) |
| Preciso de hierarquia exata (pai contém geometricamente os filhos), contagens somáveis entre níveis | Quadrada ou face de cubo (4 filhas exatas) | Hexagonal só se aceitar contenção aproximada |
| Identificador deve ser legível, colável em URL, ordenável como texto | Texto base 32 intercalado, com cuidado na distorção em latitude alta | Inteiro de 64 bits (compacto, comparação rápida) |
| Região de consulta pequena e compacta | Poucas células em um nível único | Cobertura multinível com orçamento |
| Consulta por região muito longa e fina (corredor) | Cobertura multinível; considerar buffer em torno da linha | Árvore espacial |

> Nota (posição minoritária): parte da comunidade defende a curva Z como suficiente na prática, argumentando que a diferença de localidade é pequena frente ao custo de cálculo e que a estabilidade entre resoluções simplifica os identificadores. A análise teórica da curva de Hilbert mostra vantagem de cerca de 25% a 30% em número de aglomerados para consultas retangulares, sem que isso seja universal para todas as formas de consulta. Outra nota: a análise teórica foi feita para grade plana uniforme; em esfera, a projeção e a distorção da grade pesam tanto quanto a curva.

> Nota (posição minoritária): a justificativa de que hexágonos sempre superam quadrados vale sobretudo para análise de vizinhança e suavização; para consulta por faixa de chave com hierarquia exata, grades de 4 filhas são mais simples e dão cobertura em intervalos de chave contíguos.

## Checklist

**Ao planejar**
- [ ] Definir a unidade de uso da célula: filtro de consulta, agregação, particionamento, cache ou mais de um.
- [ ] Escolher a forma da célula pelo requisito de vizinhança, uniformidade de área e aninhamento (tabela em Decisões).
- [ ] Escolher a resolução a partir do raio típico de consulta e da densidade de dados; registrar o motivo.
- [ ] Decidir curva (Hilbert ou Z) pelo equilíbrio entre localidade e custo de cálculo.
- [ ] Definir orçamento de células da cobertura e política de fusão de faixas.
- [ ] Definir o tratamento de vizinhas e de borda (anel de k, antimeridiano, polos, pentágonos se hexagonal).
- [ ] Definir o que acontece com geometrias extensas (cobertura multi-célula ou ponto representativo).
- [ ] Decidir se a chave de célula será também chave de partição ou de cache (e o risco de células quentes).
- [ ] Planejar versionamento do esquema de grade e migração.

**Ao revisar**
- [ ] A consulta faz as duas fases (filtro por faixas, refinamento exato)?
- [ ] O número de faixas por consulta é limitado e medido (p95, máximo)?
- [ ] Há teste contra força bruta com ponto a 1 m da borda leste e oeste da célula, em latitude 0°, ≥ 45° e ≥ 80°, no meridiano de origem, no antimeridiano e com o polo dentro do círculo?
- [ ] A consulta por raio inclui vizinhas e o k cobre o raio com a margem da célula?
- [ ] Coordenadas fora de domínio são rejeitadas antes de codificar?
- [ ] A ordem latitude/longitude é a mesma em gravação, consulta e testes?
- [ ] Agregações em escala ampla usam células de área comparável ou normalizam por área?
- [ ] A cardinalidade de chaves e a distribuição de pontos por célula foram medidas (células vazias, células quentes)?
- [ ] Os identificadores gravados trazem a versão do esquema de grade?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consulta por proximidade só na célula do ponto; resultados somem perto das bordas | Incluir anel de vizinhas (k derivado do raio) e refinar por distância |
| Busca por prefixo comum de texto como "vizinhos": pontos a 50 m com prefixos diferentes | Consultar vizinhas explicitamente; nunca inferir proximidade da ausência de prefixo comum |
| Uma busca no armazenamento por célula da cobertura (centenas de chamadas por consulta) | Fundir em faixas contíguas e limitar o orçamento de células |
| Resolução muito fina: milhões de chaves quase vazias e cobertura de milhares de células | Subir (engrossar) a resolução; usar cobertura multinível |
| Resolução muito grossa: cada consulta varre milhares de pontos e descarta quase todos | Descer (afinar) a resolução; segunda fase mais seletiva |
| Faixa entre as chaves de dois cantos do retângulo usada como consulta de caixa | Cobrir o retângulo por células e decompor em faixas; a faixa entre cantos varre áreas enormes |
| Contagem por célula em grade de graus comparada entre latitudes | Grade de área uniforme ou normalizar pela área real da célula |
| Estatística de região somando "filhos" de hexágono como se contivessem o pai | Agregar na resolução-folha e reagrupar; aceitar contenção aproximada |
| Identificador usado como distância ou como ordenação por proximidade absoluta | Calcular distância real nas coordenadas (ver [04](./04-distancia-e-geometria-na-esfera-e-no-plano.md)) |
| Coluna por resolução (res1, res2 ... res15) para cada ponto | Uma coluna de folha, ancestrais derivados por truncamento ou intervalo |
| Grade trocada por outra sem migração; consulta devolve nada | Versionar esquema e reindexar com dupla escrita |
| Célula quente (centro urbano) concentra carga da partição ou do cache | Resolução adaptativa ou chave composta com sufixo de espalhamento |
| Polígono grande indexado por um ponto representativo e perdido nas consultas | Indexar cobertura multi-célula ou usar árvore |
| Latitude e longitude trocadas; pontos caem no oceano ou em outro hemisfério | Validar domínio e ordem na entrada; testes com pontos conhecidos |

## Exemplo agnóstico

Pseudocódigo para cobrir uma região e consultar um armazenamento ordenado. Esquema neutro: tabela `ponto(id, lat, lon, cel_folha)` com índice ordenado em `cel_folha`. A grade tem hierarquia de 4 filhas, identificador inteiro em que todo descendente de uma célula C cai no intervalo `[C.min_desc, C.max_desc]`.

```text
// Codificação: ponto -> célula folha (resolução fina fixa)
função celula_folha(lat, lon):
    validar(-90 <= lat <= 90 e -180 <= lon <= 180)
    (face, i, j) = projetar_e_discretizar(lat, lon, NIVEL_FOLHA)
    retornar codificar_curva(face, i, j)      // intercalação de bits ou Hilbert

// Cobertura: região -> conjunto limitado de células
função cobrir(regiao, max_celulas, nivel_min, nivel_max):
    fila = células do nível 0 que intersectam a região
    resultado = []
    enquanto fila não vazia:
        c = remover(fila)
        se c.nivel >= nivel_min e contida_em(c, regiao) ou c.nivel == nivel_max:
            resultado.adicionar(c)
        senão se c.nivel < nivel_max:
            filhas = [f para f em filhas(c) se intersecta(f, regiao)]
            se |resultado| + |fila| + |filhas| > max_celulas e c.nivel >= nivel_min:
                resultado.adicionar(c)        // aceita cobertura mais grosseira
            senão:
                fila.adicionar_todas(filhas)
    retornar resultado

// Faixas: células -> intervalos de chave contíguos
função faixas(celulas):
    intervalos = ordenar([(c.min_desc, c.max_desc) para c em celulas])
    fundidos = []
    para cada (a, b) em intervalos:
        se fundidos não vazio e a <= ultimo(fundidos).b + 1:
            ultimo(fundidos).b = max(ultimo(fundidos).b, b)
        senão:
            fundidos.adicionar((a, b))
    retornar fundidos

// Consulta: duas fases
função buscar_na_regiao(regiao):
    celulas = cobrir(regiao, max_celulas = 20, nivel_min = 6, nivel_max = 18)
    candidatos = []
    para cada (a, b) em faixas(celulas):
        candidatos += consultar("SELECT * FROM ponto WHERE cel_folha BETWEEN a AND b")
    retornar [p para p em candidatos se contem(regiao, ponto(p.lat, p.lon))]  // refinamento

// Proximidade: célula do ponto e vizinhas, no nível mais fino que ainda cobre o raio
função buscar_por_raio(lat, lon, raio_m):
    validar(-90 <= lat <= 90 e -180 <= lon <= 180 e raio_m > 0)
    lat_max = |lat| + em_graus(raio_m)              // latitude mais desfavorável do círculo
    // nível cresce quando a célula encolhe: quer-se o MAIOR nível que satisfaz a condição
    nivel = maior nivel com menor_dimensao_metrica(nivel, lat_max) >= raio_m
    se lat_max >= 90 ou nivel não existe:           // círculo contém polo, ou raio maior que a célula mais grossa
        retornar buscar_na_regiao(circulo(lat, lon, raio_m))
    centro = celula_no_nivel(lat, lon, nivel)
    celulas = centro + vizinhas(centro)             // até 9 em grade quadrada; dá a volta no antimeridiano
                                                    // (coluna módulo total de colunas) e troca de face no cubo
    candidatos = consultar_faixas(celulas)
    retornar [p para p em candidatos se distancia(lat, lon, p.lat, p.lon) <= raio_m]
```

Para a grade hexagonal, o passo `faixas` não vale como intervalo de descendentes (a contenção é aproximada): grave a célula na resolução de consulta e consulte por igualdade em um conjunto de células (centro mais anel de k), ou grave o ponto em uma resolução fixa e use o anel de k dessa resolução.

Para dimensionar o anel: `L` é a **menor dimensão métrica** da célula na latitude mais alta alcançada pelo círculo, não a nominal da tabela. Na grade em graus, `L = largura no equador × cos φ`: 84% da largura a 33° e metade a 60°. Com raio `R`, o anel de `ceil(R / L)` células cobre o círculo, onde quer que o ponto esteja dentro da célula. Escolher o nível de modo que `L` seja da ordem de `R`.

## Referências

**Livros**
- Hanan Samet, *Foundations of Multidimensional and Metric Data Structures*, capítulo 2 (ordenação do espaço: ordens de linha, Morton, Peano-Hilbert, Gray; acesso por faixas em estruturas lineares) (não aberto: citado por conhecimento consolidado). A orientação sobre as ordens é confirmada pelo artigo do mesmo autor, aberto abaixo — embasa: definição das ordens de preenchimento de espaço, estabilidade da ordem Morton, custo do mapeamento Peano-Hilbert.
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 3, seção de índices multidimensionais (não aberto: citado por conhecimento consolidado; páginas do editor e do autor deram erro de acesso) — embasa: uso de curva de preenchimento de espaço para reduzir consulta 2D a faixa em índice ordenado; confirmado pelas fontes abertas abaixo.

**Artigos/papers**
- Bongki Moon, H. V. Jagadish, Christos Faloutsos, Joel H. Saltz, *Analysis of the Clustering Properties of the Hilbert Space-Filling Curve*, IEEE TKDE 13(1), 2001 — https://aiichironakano.github.io/cs653/Moon-HilbertCurve-TKDE01.pdf — embasa: número de aglomerados proporcional à hipersuperfície da região; média de ~1/4 do perímetro para Hilbert contra ~1/3 do perímetro mais 2/3 do lado desfavorável para a curva Z.
- Hanan Samet, verbete sobre ordens de espaço (Morton, Peano-Hilbert, Gray, U) na enciclopédia de GIS — https://www.cs.umd.edu/users/hjs/pubs/geoencycl.pdf — embasa: Morton por intercalação de bits e estável; Peano-Hilbert com mapeamento mais complexo, não estável.

**Blogs**
- Uber Engineering, *H3: Uber's Hexagonal Hierarchical Spatial Index* — https://www.uber.com/blog/h3/ — embasa: motivo da escolha hexagonal (uma única distância de vizinho), aninhamento aproximado (1/7 da área), pentágonos, compactação de regiões.

**Sites/guias de referência**
- Documentação da biblioteca de geometria esférica S2, hierarquia de células — https://s2geometry.io/devguide/s2cell_hierarchy — embasa: faces de cubo, seis curvas de Hilbert encadeadas, identificador de 64 bits, nível lido pelo bit menos significativo ativo, vizinhos, cobertura de região com orçamento de células.
- Documentação da biblioteca S2, estatísticas de células — https://s2geometry.io/resources/s2cell_statistics — embasa: área média ÷4 por nível e razão máxima/mínima de área ≈ 2,1.
- Documentação da grade hexagonal H3, visão geral — https://h3geo.org/docs/core-library/overview — embasa: icosaedro, 12 pentágonos, 122 células-base, 16 resoluções, abertura 7.
- Documentação H3, indexação — https://h3geo.org/docs/highlights/indexing — embasa: contenção geométrica aproximada, pai/filhos por operações de bits, compactação (10.633 para 901 células).
- Documentação H3, tabela de resoluções — https://h3geo.org/docs/core-library/restable — embasa: área média, aresta e número de células por resolução.
- Documentação H3, formato do índice — https://h3geo.org/docs/core-library/h3Indexing — embasa: índice de 64 bits com modo, resolução, célula-base e dígitos.
- Verbete Geohash da Wikipedia — https://en.wikipedia.org/wiki/Geohash — embasa: base 32, intercalação de bits, precisão por tamanho, efeito de borda e ausência de prefixo comum entre vizinhos.
- Verbete Z-order curve da Wikipedia — https://en.wikipedia.org/wiki/Z-order_curve — embasa: consulta por faixa em curva Z com BIGMIN/LITMAX, uso em bancos, comparação com Hilbert.
