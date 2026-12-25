---
assunto: geoespacial-e-localizacao
topico: sistemas-de-referencia-de-coordenadas-e-projecoes
resumo: "Como escolher, declarar, armazenar e transformar sistemas de referência de coordenadas: datum, geográfico versus projetado, distorções por projeção, identificadores, eixos, antimeridiano, polos e erro de transformação."
quando_ler: "ao definir em que sistema de coordenadas armazenar, calcular ou exibir dados de posição, ao integrar fontes com sistemas diferentes ou ao ver deslocamentos, distâncias ou áreas incoerentes"
relacionados: [geoespacial-e-localizacao/01-fundamentos-de-dados-geoespaciais, geoespacial-e-localizacao/02-modelos-de-dados-geograficos, geoespacial-e-localizacao/04-distancia-e-geometria-na-esfera-e-no-plano, geoespacial-e-localizacao/17-fontes-de-posicao-e-exatidao, geoespacial-e-localizacao/21-tiles-de-mapa-vetoriais-e-raster, geoespacial-e-localizacao/05-predicados-e-operacoes-espaciais]
---
# Sistemas de referência de coordenadas e projeções

## Conceitos

**Um par de números só é posição quando acompanhado do sistema de referência que o define.** O mesmo par (a, b) cai em lugares diferentes conforme o datum, a projeção, a ordem dos eixos e a unidade. Este tópico trata de como declarar e controlar esse contexto. Fórmulas de distância e área ficam em [04-distancia-e-geometria-na-esfera-e-no-plano](./04-distancia-e-geometria-na-esfera-e-no-plano.md); a pirâmide de tiles, em [21-tiles-de-mapa-vetoriais-e-raster](./21-tiles-de-mapa-vetoriais-e-raster.md); fusos horários derivados de coordenada, em [../tempo-dinheiro-e-identificadores/](../tempo-dinheiro-e-identificadores/).

**Três superfícies.**
- *Superfície física*: o terreno real.
- *Geoide*: superfície equipotencial de gravidade que aproxima o nível médio do mar. É irregular; serve de referência para altitudes "acima do mar".
- *Elipsoide*: superfície matemática suave (achatada nos polos) que aproxima o geoide. Latitude e longitude são definidas sobre ele. A diferença entre geoide e elipsoide global chega a dezenas de metros, o que separa altura elipsoidal (a que o GNSS entrega) de altitude ortométrica (a de mapas topográficos).

**Datum geodésico** liga um elipsoide à Terra real: define tamanho, achatamento, origem e orientação, ancorados em pontos de controle ou em uma rede global. Datums locais (ajustados a uma região) e globais (centrados na massa da Terra) dão coordenadas diferentes para o mesmo ponto, de zero a centenas de metros. Cada datum tem *realizações* sucessivas (refinamentos): o nome do datum pode ficar igual enquanto as coordenadas mudam por centímetros ou decímetros.

**Datum estático versus dinâmico.** As placas tectônicas se movem da ordem de 5 a 10 cm por ano. Em referencial global, as coordenadas de um ponto fixo no solo mudam com o tempo; em referencial regional preso à placa, ficam estáveis. Datum dinâmico exige **época da coordenada** (ano decimal) como parte do dado. Um *conjunto de datums* (ensemble) agrupa realizações cuja diferença é pequena e declara uma exatidão nominal (da ordem de metros para o global de GPS); o sistema trata como equivalentes o que o conjunto agrupa.

**Sistema de referência de coordenadas (CRS)** = datum + sistema de coordenadas (eixos, ordem, unidades) e, quando projetado, a projeção com seus parâmetros.
- **Geográfico**: latitude, longitude (graus) sobre o elipsoide, opcionalmente altura. Graus não são unidade linear: 1° de longitude vale cerca de 111 km no equador e tende a zero nos polos.
- **Projetado**: coordenadas planas cartesianas (metros) obtidas por uma projeção. Permite aritmética euclidiana, mas só dentro da região onde a distorção é aceitável.
- **Geocêntrico (ECEF)**: X, Y, Z a partir do centro da Terra; intermediário de transformações.

**Projeção**: função do elipsoide para o plano. O teorema egregium de Gauss garante que toda projeção distorce. Quatro propriedades podem ser preservadas, mas nunca todas:

| Propriedade | Preserva | Sacrifica | Famílias típicas |
|---|---|---|---|
| Conforme | ângulos locais e formas pequenas | área (escala varia com a posição) | cilíndrica transversa, cônica conforme, estereográfica |
| Equivalente | áreas | formas e ângulos | cônica equivalente, azimutal equivalente, cilíndrica equivalente |
| Equidistante | distância em direções ou linhas específicas (a partir de um ponto, ao longo de meridianos) | área e forma | azimutal equidistante, cilíndrica equidistante |
| Azimutal | direções a partir de um ponto central | depende da variante | azimutal em geral |
| Compromisso | nenhuma exata; distorção moderada e espalhada | todas um pouco | pseudocilíndricas de mapas-múndi |

Superfícies de desenvolvimento: cilíndrica, cônica, plana (azimutal), além de pseudocilíndricas e poliédricas. Distorção é descrita pelo fator de escala em cada ponto e direção (visualizada pelo elipse de distorção de Tissot).

**Zonas projetadas locais.** Para escala grande, divide-se o mundo em faixas, cada uma com projeção conforme própria de escala quase constante. O sistema mais difundido usa 60 zonas de 6° de longitude (80°S a 84°N), escala 0,9996 no meridiano central, falso leste 500 km e falso norte 10.000 km no hemisfério sul. A distorção linear fica abaixo de cerca de 1 parte em 1.000 dentro da zona e sobe a 1,0010 na borda no equador. Cada zona é um CRS distinto: dois pontos de zonas diferentes não podem ser combinados sem reprojetar para um sistema comum. Regiões polares usam projeção estereográfica própria.

**Projeção esférica de Mercator para web.** Variante de Mercator que trata as coordenadas elipsoidais como se fossem esféricas, cobrindo cerca de ±85,06° de latitude (onde o mapa vira um quadrado). Foi desenhada para exibição e tiles. Propriedades:
- Conforme localmente, mas a escala cresce com 1/cos(latitude): áreas e distâncias ficam inflacionadas fora do equador (a 60° de latitude, a escala linear dobra e a área quadruplica).
- Os polos ficam no infinito.
- Em relação à Mercator elipsoidal, o erro de escala é da ordem de 0,7% e a diferença de posição pode chegar a dezenas de km. Confundir as duas causa deslocamentos grandes.
- Não é um sistema geodésico reconhecido; serve a visualização.

**Identificador de CRS.** Códigos de autoridade (registro de parâmetros geodésicos mantido por entidade reconhecida, ex.: código numérico de registro) e definições textuais padronizadas (representação textual WKT2, equivalente em JSON) nomeiam o sistema sem ambiguidade. Em bases espaciais o código vira o SRID da coluna. Strings abreviadas de parâmetros perdem informação (datum, eixos, área de uso) e dão transformações erradas.

**Ordem dos eixos.** A autoridade define o sistema geográfico como latitude, longitude; a maioria dos formatos de intercâmbio e das bibliotecas usa longitude, latitude (x, y). O padrão de intercâmbio JSON para geometrias fixa longitude primeiro e **proíbe** outro sistema salvo acordo prévio. Assumir a ordem é a causa mais comum de pontos "espelhados" (caindo no oceano ou do outro lado do mundo).

**Transformação de datum** é aproximação, não função exata. Métodos: translação/rotação/escala de 7 parâmetros no espaço cartesiano (Helmert), versões dependentes do tempo (com taxas por ano) e **grades de deslocamento** que armazenam correções em pontos e interpolam. A exatidão varia por região e método (de poucos centímetros com grade nacional a vários metros com parâmetros globais genéricos). Para um mesmo par de sistemas existem várias operações candidatas, ordenadas por área de uso e exatidão conhecida. Se não há operação direta, usa-se um pivô (em geral o sistema global) e o erro se acumula. A *transformação aproximada* ("ballpark") assume datums iguais e ignora a diferença: serve só quando a exatidão exigida é maior que a diferença entre eles.

**Caso prático regional.** O datum geodésico oficial vigente em muitos países sul-americanos é uma realização do referencial terrestre global. No Brasil, a norma oficial o considera idêntico ao sistema global de GPS **para fins práticos**, sem parâmetros de transformação, em posicionamentos feitos a partir de 1994. O limite da equivalência é a época: a realização oficial é fixa (2000,4) e a placa se move. Quando a exatidão exigida for da ordem desse movimento acumulado (topografia, georreferenciamento de precisão), reduza a coordenada medida hoje à época oficial com o modelo de velocidades indicado pelo órgão geodésico. Datums antigos da região exigem transformação própria: prefira a **grade oficial** (modela as distorções da rede antiga, só em latitude e longitude, e exige saber qual realização gerou o dado); fora da cobertura da grade, use os parâmetros oficiais. Tratar o legado como o atual desloca pontos por dezenas de metros.

**Antimeridiano e polos.** A longitude é periódica: +180° e −180° são o mesmo meridiano, mas aparecem em extremos opostos de um plano cartesiano. Uma aresta entre 170° e −170° pode ser lida como o caminho curto (20°) ou o longo (340°). Um polígono que contém um polo tem longitude indefinida no polo e, projetado no plano, deve ser fechado seguindo o limite do plano.

## Regras

1. **DEVE** armazenar o identificador do CRS junto de toda geometria e coordenada (coluna, metadado ou campo do documento), nunca em convenção tácita. Porque: um par de números sem sistema é ambíguo e a mistura silenciosa corrompe resultados sem erro.
2. **DEVE** escolher três sistemas de forma explícita e registrar por que: armazenamento, cálculo e exibição. Porque: os requisitos diferem (fidelidade, linearidade, desempenho de render) e um único sistema raramente serve aos três.
3. **DEVE** armazenar posições no sistema geográfico global de GPS (longitude, latitude) como forma canônica, salvo conjunto de dados confinado a uma região com requisito de exatidão incompatível. Porque: é o denominador comum de dispositivos e de formatos de intercâmbio, e evita acumular transformações.
4. **DEVE** calcular distância, área, buffer e comprimento em sistema adequado: projeção local equivalente ou equidistante para a região, ou cálculo no elipsoide/esfera. Porque: coordenadas em graus e projeção de exibição distorcem. Ver [04-distancia-e-geometria-na-esfera-e-no-plano](./04-distancia-e-geometria-na-esfera-e-no-plano.md).
5. **DEVE** usar projeção equivalente para áreas, densidades e métricas por área (mapas coropléticos, hectares), e conforme para ângulos, direção local e buffers de pequeno raio. Porque: cada propriedade só é preservada pela família correspondente.
6. **DEVE** reprojetar para um sistema comum antes de combinar geometrias de CRS diferentes (junção, interseção, consulta). Porque: operadores planos ignoram o CRS e produzem resultado sem sentido; a mistura de zonas é um caso disso.
7. **DEVE** declarar a ordem dos eixos na interface de entrada e saída, validar e documentar. Em formatos de intercâmbio padrão, usar longitude primeiro. Porque: assumir causa inversão silenciosa; latitude fora de ±90 revela troca.
8. **DEVE** validar faixa na entrada: latitude em [−90, 90], longitude em [−180, 180] (ou normalizar), coordenadas finitas, unidade coerente com o CRS. Porque: pega eixo trocado, graus lidos como metros e lixo de leitor de sensor.
9. **DEVE** declarar a época da coordenada quando o datum for dinâmico e a exatidão exigida for da ordem do deslocamento anual de placas (centímetros). Porque: sem época, o dado envelhece e dois levantamentos de épocas diferentes divergem.
10. **DEVE** registrar a operação de transformação usada (origem, destino, método, área de uso, exatidão) como metadado do dado derivado. Porque: a exatidão depende do método; sem registro não se audita nem se repete.
11. **DEVE** tratar geometrias que cruzam o antimeridiano antes de armazenar: dividir em partes que não o cruzam (multipartes) ou usar tipo/índice que entende longitude cíclica. Porque: operadores planos medem o caminho longo, e envelopes ficam com leste menor que oeste ou cobrem o mundo inteiro.
12. **DEVE** representar caixas que contêm um polo com longitude cobrindo toda a faixa (−180 a 180) e a latitude no limite do polo, nunca com latitude além de ±90. Porque: o padrão de intercâmbio define esse formato e outras codificações quebram índices e consultas.
13. **DEVERIA** usar uma projeção conforme local por região de trabalho (ou uma por zona) para cálculo métrico, escolhendo a zona pelo centro da área de interesse calculado sobre a esfera (média de vetores unitários), não pela média das longitudes em graus. Porque: mantém a distorção linear em cerca de 1 parte em 1.000. Para extensões maiores que uma zona, usar projeção cônica ou azimutal customizada ao redor do centro.
14. **DEVERIA** manter o dado bruto em seu CRS de origem ao lado da cópia normalizada. Porque: a transformação é aproximada e irreversível em exatidão; o bruto permite refazer com método melhor.
15. **DEVERIA** preferir grade nacional de deslocamento quando disponível, e falhar (ou alertar) se a grade necessária estiver ausente em vez de cair em transformação aproximada. Porque: a degradação silenciosa troca centímetros por metros sem aviso.
16. **DEVERIA** usar identificadores de autoridade ou definições WKT completas, nunca strings abreviadas de parâmetros, como referência persistida. Porque: strings perdem datum, eixos e área de uso.
17. **EVITAR** projeção esférica de Mercator para web como CRS de armazenamento ou de cálculo. Porque: infla áreas e distâncias fora do equador e não cobre os polos; reservar à exibição e aos tiles.
18. **EVITAR** tratar graus como metros (ex.: raio de busca de 0,01 "unidades" em coordenada geográfica). Porque: 1° de longitude encolhe com a latitude, e o círculo vira elipse.
19. **EVITAR** "corrigir" o dado deslocando por constantes empíricas sem identificar o datum. Porque: o deslocamento varia por local; a constante conserta uma região e quebra outra.
20. **EVITAR** casar coordenadas de GNSS com mapas de datum diferente sem transformar. Porque: diferença de dezenas de metros encosta o ponto na rua errada ou no lado errado da cerca. Ver [17-fontes-de-posicao-e-exatidao](./17-fontes-de-posicao-e-exatidao.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Armazenar posições de usuários, dispositivos, entregas | Sistema geográfico global (lon, lat), CRS declarado | Se a fonte exige exatidão local de centímetros, guardar também o CRS nativo e a época |
| Dados confinados a uma região com fonte oficial local | Guardar no CRS oficial local e expor derivado global | Se vários países, usar o global como canônico |
| Medir distância ou área em escala de cidade/estado | Projetar para projeção local adequada (conforme para distância, equivalente para área) | Se extensão continental ou global, calcular no elipsoide ou na esfera |
| Medir em escala global ou entre continentes | Calcular sobre esfera/elipsoide (geodésica) | Se aceitar erro maior, projeção azimutal equidistante centrada no ponto |
| Exibir mapa interativo web | Projeção esférica de Mercator para web, via tiles | Para mapa temático com área, projetar e renderizar em equivalente |
| Mapa temático com valores por área | Projeção equivalente | Mapa conforme apenas se o ângulo importar |
| Dados cruzam o antimeridiano | Dividir em multipartes, ou cíclico no tipo geográfico | Se o motor aceita geografia esférica nativa, usá-la |
| Dados chegam ao polo | Projeção polar para cálculo e polígono fechado com caixa total em longitude | Se só pontos, aceitar com validação de latitude |
| Só existe operação aproximada de datum | Aceitar se exatidão exigida > diferença esperada; registrar | Caso contrário, obter grade ou parâmetros locais, ou recusar a operação |
| Datum dinâmico e exatidão em centímetros | Guardar época da coordenada e transformar com taxas temporais | Se exatidão de metros, ignorar a época e documentar |
| Fonte sem CRS declarado | Inferir por faixa e área conhecidas, validar com pontos de controle, registrar a suposição | Rejeitar a carga se não houver como validar |
| Duas camadas em CRS diferentes | Reprojetar uma para o CRS da outra (a de menor distorção para a operação) | Reprojetar ambas para o CRS de cálculo |

> Nota (posição minoritária): parte da literatura de geodésia recomenda armazenar sempre no CRS nativo da fonte e transformar só na saída, para nunca perder exatidão. Adota-se aqui o sistema global canônico com o bruto preservado ao lado, porque em sistemas de produto a mistura de fontes é a regra e a canonização evita que cada consumidor transforme por conta própria.

> Nota (posição minoritária): a documentação de um motor de transformação trata coordenadas em ordem longitude, latitude internamente, mas respeita a ordem da autoridade nos identificadores. Há divergência entre bibliotecas sobre qual ordem aplicar por padrão; a regra aqui é nunca confiar no padrão e declarar.

## Checklist

**Ao planejar**
- [ ] Definido o CRS de armazenamento, o de cálculo (por região) e o de exibição, com justificativa.
- [ ] Contrato de entrada e saída declara CRS, ordem dos eixos, unidade e, se dinâmico, época.
- [ ] Lista das fontes de dados com seu CRS, datum e realização conhecidos.
- [ ] Exatidão exigida por caso de uso (metros, decímetros, centímetros) e confronto com a exatidão das transformações disponíveis.
- [ ] Plano para geometrias que cruzam o antimeridiano e para regiões polares.
- [ ] Decisão sobre registro de transformações aplicadas e retenção do dado bruto.
- [ ] Biblioteca de transformação disponível com dados de grade e atualização controlada.

**Ao revisar**
- [ ] Toda coluna ou campo de geometria tem CRS declarado; não há geometria com CRS "desconhecido" em produção.
- [ ] Nenhuma distância ou área é calculada em graus ou em projeção de exibição.
- [ ] Nenhuma operação combina CRS diferentes sem reprojeção explícita.
- [ ] Validação de faixa rejeita latitude fora de ±90 e detecta troca de eixos.
- [ ] Testes cobrem pontos em ambos os lados do antimeridiano, pontos próximos aos polos e polígono com polo.
- [ ] Caso de teste com ponto de controle conhecido valida cada transformação (erro máximo declarado).
- [ ] Parâmetros de transformação e grades têm versão registrada.
- [ ] Ordem dos eixos de cada interface externa está documentada e testada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pontos aparecem no oceano ou espelhados em torno da diagonal | Eixos trocados: declarar a ordem na interface, validar faixa, testar com ponto conhecido |
| Linha ou polígono atravessa o mapa inteiro de lado a lado | Aresta cruzou o antimeridiano: dividir em multipartes ou usar geografia cíclica |
| Área ou distância cresce com a latitude | Cálculo em projeção de exibição: calcular em projeção local ou no elipsoide |
| Raio de busca "0,01" fica oval no mapa | Unidade em graus: converter para metros por projeção ou cálculo geodésico |
| Deslocamento constante de poucos metros entre duas camadas | Datums ou realizações diferentes: transformar, não somar constante |
| Deslocamento de dezenas de metros em ponto de GNSS sobre mapa antigo | Datum legado tratado como atual: aplicar transformação de área de uso correta |
| Interseção entre camadas retorna vazio ou lixo | CRS diferentes na mesma consulta: reprojetar antes |
| Objetos perto do limite de zona somem de buscas por região | Zona projetada única para área maior que a zona: usar projeção cônica/azimutal local ou outra zona de cálculo |
| Caixa envolvente com oeste maior que leste retorna tudo ou nada | Caixa cruzando o antimeridiano: dividir em duas consultas |
| Coordenadas de dois levantamentos do mesmo marco divergem em centímetros por ano | Datum dinâmico sem época: guardar época, transformar com taxas |
| Strings abreviadas de parâmetros persistidas como CRS | Substituir por identificador de autoridade ou definição completa |
| Fuso, zona ou código "chumbado" no código-fonte | Derivar da área de interesse, parametrizar e registrar no dado |
| Transformação "funciona" mas resultado muda após atualizar a biblioteca | Versionar grades e parâmetros; fixar a operação por identificador |
| Mapa-múndi temático com Groenlândia maior que a África | Projeção equivalente para mapas com área |

## Exemplo agnóstico

Esquema neutro para guardar posição, CRS e transformação, e rotina de cálculo de distância local.

```
tabela local {
  id
  geometria           -- CRS global (lon, lat), declarado na coluna
  crs_id_original     -- identificador do CRS da fonte
  epoca_coordenada    -- ano decimal, nulo se datum estático
  geometria_bruta     -- no CRS original (opcional)
  transformacao_usada -- identificador da operação + exatidão (m)
  proveniencia        -- fonte, data da carga
}

funcao carregar(geom_texto, crs_declarado, eixos_declarados):
  se crs_declarado vazio: rejeitar
  geom = interpretar(geom_texto, eixos = eixos_declarados)
  se qualquer coordenada nao finita: rejeitar
  se crs_declarado eh geografico:             -- na unidade e no meridiano de origem DELE
    se latitude ou longitude fora da faixa do CRS: rejeitar
    geom = normalizar_lon(geom)
  senao:                                      -- projetado: valores em metros, nao em graus
    se geom fora de limites_projetados(crs_declarado.area_de_uso, folga): rejeitar
  op = escolher_operacao(crs_declarado, CRS_GLOBAL, area_de_uso = envelope(geom, crs_declarado))
  se op.exatidao_m > limite_do_caso_de_uso: alertar ou rejeitar
  se op.eh_aproximada: registrar aviso
  geom_global = aplicar(op, geom)
  se qualquer lat fora [-90, 90] ou lon fora [-180, 180] ou nao finita: rejeitar
  se geom_global fora da regiao esperada da fonte: quarentena   -- pega eixo trocado e CRS errado
  geom_global = dividir_no_antimeridiano(geom_global)   -- multipartes
  gravar(geom_global, op.id, op.exatidao_m)

funcao distancia_local(a, b):                 -- metros
  se extensao_geodesica(a, b) > LIMITE_DA_PROJECAO_LOCAL:
    retornar distancia_geodesica(a, b)        -- ver topico 04
  centro = centro_esferico(vertices(a, b))    -- media dos vetores unitarios, nunca de graus:
                                              -- entre 179 e -179 a media em graus da 0, o outro lado do mundo
  crs_calc = projecao_conforme_local(centro)
  a_p = projetar(a, crs_calc)
  b_p = projetar(b, crs_calc)
  retornar euclidiana(a_p, b_p)               -- mesmo CRS, em metros
```

## Referências

**Livros**
- John P. Snyder, *Map Projections: A Working Manual* (USGS Professional Paper 1395, 1987), página oficial do USGS (resumo, uso e classificação por propriedade) — https://www.usgs.gov/publications/map-projections-a-working-manual — embasa: classificação de projeções por propriedade (conforme, equivalente, equidistante) e adequação por escala; texto integral não aberto (PDF ilegível), então as fórmulas de projeção são citadas por conhecimento consolidado e confirmadas pelas fontes abertas abaixo.
- Longley, Goodchild, Maguire, Rhind, *Geographic Information Systems and Science*, capítulos sobre sistemas de coordenadas e projeções (não aberto: citado por conhecimento consolidado) — embasa: distinção geoide, elipsoide, datum e a tabela de propriedades das projeções; confirmado por Wikipedia (Map projection) e Snyder acima.
- Regina Obe e Leo Hsu, *PostGIS in Action*, capítulo sobre sistemas de referência espacial (não aberto: citado por conhecimento consolidado) — embasa: SRID em coluna, transformação e cuidados com geometria versus geografia; confirmado pelo workshop de PostGIS abaixo.

**Artigos/papers**
- H. Butler et al., *RFC 7946: The GeoJSON Format* (IETF), seção 4 (CRS), seção 3.1.9 (antimeridiano), seção 5 (bbox e polos) — https://datatracker.ietf.org/doc/html/rfc7946 — embasa: sistema global em (lon, lat) como único padrão, corte no antimeridiano, formato de bbox em polo, uso de precisão e ordem dos eixos.

**Blogs**
- (nenhum blog aberto com sucesso; o artigo de blog sobre antimeridiano retornou HTTP 403 e a documentação da biblioteca de antimeridiano redirecionou sem conteúdo acessível.)

**Sites/guias de referência**
- IBGE, *Resolução da Presidência R.PR 01/2015* — https://geoftp.ibge.gov.br/metodos_e_outros_documentos_de_referencia/normas/rpr_01_2015_sirgas2000.pdf — embasa: uso exclusivo do SIRGAS2000 desde 25/02/2015; WGS 84 e SIRGAS2000 idênticos para fins práticos em posicionamentos posteriores a 01/01/1994; grades oficiais de transformação (Córrego Alegre, SAD 69) e quando usar parâmetros; redução à época pelo modelo de velocidades.
- IBGE, *Resolução do Presidente R.PR 1/2005* — https://geoftp.ibge.gov.br/metodos_e_outros_documentos_de_referencia/normas/rpr_01_25fev2005.pdf — embasa: adoção do SIRGAS2000, época de referência 2000,4 e parâmetros oficiais SAD 69 → SIRGAS2000 (−67,35 m; +3,88 m; −38,22 m).
- SIRGAS, *VEMOS: Velocity model for SIRGAS* — https://sirgas.ipgh.org/en/products/vemos/ — embasa: modelo de velocidades da rede continental e redução de coordenadas entre a época de observação e a de referência.
- PROJ, FAQ — https://proj.org/en/stable/faq.html — embasa: ordem dos eixos definida pela autoridade, preferência por WKT/identificadores sobre strings de parâmetros, descoberta de pipelines de transformação.
- PROJ, Geodetic transformation — https://proj.org/en/stable/usage/transformation.html — embasa: Helmert, grades de deslocamento, interpolação, época em transformações 4D, incerteza do WGS 84 em transformações por parâmetros.
- PROJ, Helmert transform — https://proj.org/en/stable/operations/transformations/helmert.html — embasa: 7 parâmetros, taxas por ano em transformações cinemáticas, convenções de sinal de rotação.
- PROJ, RFC 2 (initial integration of the "GDAL SRS barn") — https://proj.org/en/stable/community/rfc/rfc-2.html — embasa: operações candidatas ordenadas por área de uso e exatidão, roteamento por CRS pivô, pipeline com troca de eixos.
- EPSG.io, página do CRS de mapas web (WGS 84 / Pseudo-Mercator) — https://epsg.io/3857 — embasa: área de uso ±85,06°, desenvolvimento esférico, diferença de cerca de 0,7% de escala e dezenas de km frente à Mercator elipsoidal, exatidão de 2,0 m do conjunto de datums global.
- Wikipedia, Web Mercator projection — https://en.wikipedia.org/wiki/Web_Mercator_projection — embasa: limite de latitude, tratamento esférico de coordenadas elipsoidais, histórico do código não oficial e risco de confusão com Mercator elipsoidal.
- Wikipedia, Map projection — https://en.wikipedia.org/wiki/Map_projection — embasa: teorema egregium, classificação por superfície e propriedade, elipse de Tissot, escolha por finalidade.
- Wikipedia, Universal Transverse Mercator coordinate system — https://en.wikipedia.org/wiki/Universal_Transverse_Mercator_coordinate_system — embasa: 60 zonas de 6°, escala 0,9996, falso leste e norte, distorção por zona, cobertura 80°S a 84°N.
- Wikipedia, Geodetic datum — https://en.wikipedia.org/wiki/Datum_(geodesy) — embasa: elipsoide versus geoide, deslocamento entre datums de zero a centenas de metros, movimento de placas de 5 a 10 cm por ano.
- Wikipedia, Spatial reference system — https://en.wikipedia.org/wiki/Spatial_reference_system — embasa: definição de datum, geográfico versus projetado, SRID como chave de tabela de sistemas de referência, WKT.
- PostGIS, Introduction workshop, Geography — https://postgis.net/workshops/postgis-intro/geography.html — embasa: distância planar em graus é sem sentido, geometria projetada para região compacta e geografia para dados dispersos, índices geográficos tratam polos e linha de data.
