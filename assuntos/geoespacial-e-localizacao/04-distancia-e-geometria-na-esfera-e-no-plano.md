---
assunto: geoespacial-e-localizacao
topico: distancia-e-geometria-na-esfera-e-no-plano
resumo: "Como medir distância, azimute, destino, área e caixa envolvente sobre a esfera, o elipsoide e o plano, com erro, custo e armadilhas (polos, antimeridiano, estabilidade numérica) de cada método."
quando_ler: "ao implementar filtro por raio, ordenação por distância, cálculo de área ou comprimento, ou ao decidir se coordenadas podem ser tratadas como plano"
relacionados: [geoespacial-e-localizacao/01-fundamentos-de-dados-geoespaciais, geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/05-predicados-e-operacoes-espaciais, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, geoespacial-e-localizacao/09-cercas-geograficas, geoespacial-e-localizacao/15-tempo-de-deslocamento-matrizes-e-isocronas]
---
# Distância e geometria na esfera e no plano

## Conceitos

**Três superfícies, três modelos.** A Terra é aproximada por (a) um plano, quando a região é pequena e as coordenadas já estão projetadas ou foram linearizadas; (b) uma esfera, de raio médio ≈ 6371 km; (c) um elipsoide de revolução, com semieixo equatorial ≈ 6378,137 km e achatamento ≈ 1/298,257 (semieixo polar ≈ 6356,752 km). O achatamento é de cerca de 1 parte em 300: irrelevante em mapas de escala muito pequena, mas necessário em cálculo preciso. O modelo esférico erra por até cerca de 0,5% em distância; esse é o piso de erro de qualquer fórmula esférica, por mais bem condicionada que seja. A superfície real (geoide) desvia do elipsoide em no máximo ~100 m de altura, o que não entra em cálculo horizontal.

**Geodésica.** Caminho mais curto sobre a superfície. Na esfera é o arco de círculo máximo; no elipsoide não é plano nem fechado, e exige solução numérica. Dois problemas clássicos:
- **Problema direto:** dado ponto inicial, azimute e distância, achar o ponto de destino (e o azimute final).
- **Problema inverso:** dados dois pontos, achar distância e azimutes inicial e final.

**Círculo máximo e antípodas.** Pontos antípodas não têm círculo máximo único: há infinitos, todos com comprimento metade da circunferência. Distância e azimute ficam mal definidos ali; o sistema deve aceitar resultado arbitrário porém finito.

**Linha de rumo (loxodromia).** Curva de azimute constante: cruza todos os meridianos no mesmo ângulo. É mais longa que a geodésica (a diferença cresce com a latitude e com a extensão leste-oeste; em 60° de latitude, numa travessia de 90° de longitude, é cerca de 8,7% maior: 45° contra 41,4° de arco; em rotas longas pode chegar a dezenas de por cento). Meridianos e equador são casos em que as duas coincidem. Aparece como reta em projeções conformes cilíndricas. Para um caminho com azimute fixo é útil; para "distância" é quase sempre a medida errada.

**Comprimento de grau.** Um grau de latitude mede ≈ 110,6 km no equador e ≈ 111,7 km nos polos (varia pouco). Um grau de longitude mede ≈ 111,3 km no equador, ≈ 96,5 km a 30°, ≈ 78,8 km a 45°, ≈ 55,8 km a 60° e tende a zero nos polos: proporcional a cos(latitude). Por isso "graus" não são unidade de distância.

**Fórmulas esféricas de distância angular Δσ** (φ latitude, λ longitude em radianos, d = R·Δσ):
- *Lei esférica dos cossenos:* Δσ = arccos(sen φ₁ sen φ₂ + cos φ₁ cos φ₂ cos Δλ). Mal condicionada para distâncias pequenas (o cosseno fica ≈ 1 e o arccos perde dígitos); em ponto flutuante de 64 bits é aceitável acima de poucos metros.
- *Haversine:* hav Δσ = hav Δφ + cos φ₁ cos φ₂ hav Δλ, com hav θ = sen²(θ/2); Δσ = 2·arcsen(√h). Bem condicionada para curtas distâncias; perde precisão perto de antípodas e exige limitar h a ≤ 1 antes do arcsen.
- *Forma atan2 (caso esférico de Vincenty):* Δσ = atan2( √((cos φ₂ sen Δλ)² + (cos φ₁ sen φ₂ − sen φ₁ cos φ₂ cos Δλ)²), sen φ₁ sen φ₂ + cos φ₁ cos φ₂ cos Δλ ). Bem condicionada para todos os ângulos, incluindo pequenos e antípodas. Custa um pouco mais.
- *Forma vetorial:* com n₁, n₂ vetores unitários normais à esfera, Δσ = atan2(|n₁×n₂|, n₁·n₂). Mesma estabilidade, sem singularidade nos polos nem dependência de longitude; evita casos especiais de antimeridiano.
- *Corda:* a distância em linha reta pelo interior da esfera é 2R·sen(Δσ/2). Monotônica em Δσ, serve para ordenar vizinhos sem arcsen.

**Solução no elipsoide.**
- *Vincenty (1975):* iteração sobre a longitude auxiliar; precisão ≈ 0,5 mm no elipsoide terrestre, mas o problema inverso **não converge** (ou converge a resposta errada, a milhares de metros) para pontos quase antípodas.
- *Karney (2013):* reformula o inverso como busca de raiz unidimensional resolvida por Newton, com ponto inicial de Helmert para quase-antípodas. Converge para todos os pares, precisão próxima de arredondamento (erros < 15 nm), tipicamente 2 a 4 iterações, tempo da ordem de poucos microssegundos por chamada; calcula também área de polígono geodésico (erro ≈ 0,1 m² no elipsoide terrestre). É a posição dominante hoje para "distância precisa".
- *Andoyer-Lambert:* correção de primeira ordem sobre a esfera usando latitude reduzida; erro de ordem de 10 m em milhares de km, a custo muito menor que uma solução geodésica completa.

**Aproximação plana (equirretangular).** Para pontos próximos, com φm a latitude média:
x = Δλ · cos φm; y = Δφ; d ≈ R · √(x² + y²).
Versão elipsoidal: d ≈ √((M(φm)·Δφ)² + (N(φm)·cos φm·Δλ)²), com M e N os raios de curvatura meridiano e da seção normal. O erro cresce aproximadamente com o cubo da distância; o tratamento da longitude quebra perto dos polos e do antimeridiano. Custo: duas multiplicações e uma raiz, sem funções trigonométricas inversas.

**Área e comprimento.**
- Comprimento de linha: soma das distâncias geodésicas entre vértices consecutivos. Isso supõe que a aresta entre dois vértices é uma geodésica; se os dados definem aresta como segmento no plano de graus, o comprimento "correto" depende dessa convenção (ver [tópico 03](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md) e [tópico 02](./02-modelos-de-dados-geograficos.md)).
- Área na esfera: o teorema de Girard dá, para triângulo de ângulos internos A, B, C, área = R²·(A+B+C−π); para polígono de N lados, R²·(ΣA − (N−2)π). O excesso esférico é pequeno em escala local (≈ 1 segundo de arco para ~200 km²), o que exige aritmética bem condicionada (usar fórmulas por dois lados e ângulo incluso, ou L'Huilier, em vez de somar ângulos).
- Área no elipsoide: integral da geodésica contra o equador (Danielsen, estendida por Karney), somada sobre as arestas; polígono que contém um polo recebe um termo extra de meia área do elipsoide.
- Alternativa comum: projetar para uma projeção equivalente (que preserva área) escolhida para a região e calcular em plano. É correta se a projeção é equivalente e adequada à região; a escolha é tema do tópico 03.

**Caixa envolvente de um raio.** Dado ponto (φ, λ) e raio d, seja r = d/R (ângulo central). A caixa em coordenadas geográficas é:
- latitudes: φ ± r;
- se φ + r ≥ 90° ou φ − r ≤ −90°, o círculo contém um polo: longitudes cobrem todo o intervalo [−180°, 180°] e a latitude é cortada em ±90°;
- senão: Δλ = arcsen(sen r / cos φ); longitudes λ ± Δλ.
Observe que Δλ é muito maior que r perto dos polos (≈ r / cos φ). A extensão máxima em longitude ocorre em latitude mais próxima do polo que φ (tangência do círculo com um meridiano), não em φ; por isso graus fixos de longitude, ou o cosseno da latitude do centro aplicado de forma linear, subestimam a caixa em latitudes altas ou raios grandes.
- Antimeridiano: se λ − Δλ < −180° ou λ + Δλ > 180°, a faixa cruza a linha de ±180°; normalize e divida em duas caixas ([−180°, λ+Δλ−360°] e [λ−Δλ+360°, 180°]) ou represente com mínimo > máximo, com consulta em "ou" em vez de "e".
- A caixa é filtro barato (índice) e **sempre** deve ser seguida de teste de distância exata (refinamento), porque a caixa contém cantos fora do círculo.

**Distância em linha reta versus deslocamento.** Linha reta (geodésica) é um limite inferior: rios, relevo, malha viária, sentidos de mão, barreiras e transporte coletivo impõem desvio. A razão deslocamento/linha reta (fator de desvio ou *circuity*) varia por região, tipo de via e escala, e não é constante nem previsível sem dados da malha. Tempo depende ainda de velocidade, congestionamento e horário. Cálculo por malha viária e tempo: [tópico 14](./14-grafos-viarios-e-calculo-de-rotas.md) e [tópico 15](./15-tempo-de-deslocamento-matrizes-e-isocronas.md).

## Regras

1. **DEVE** definir a unidade e o modelo de superfície (esfera, elipsoide, plano) em cada função de distância, e documentar raio ou elipsoide usado. Porque: resultados "em metros" de modelos diferentes divergem até 0,5% e comparações entre eles geram inconsistências sutis.
2. **DEVE** armazenar e calcular distância sobre latitude/longitude em graus ou radianos, nunca tratar a diferença em graus como distância. Porque: um grau de longitude varia de ~111 km no equador a 0 nos polos; um raio de "0,01 grau" é elíptico e muda com a latitude.
3. **DEVE** usar forma bem condicionada (haversine, atan2 ou vetorial) em vez de lei dos cossenos quando as distâncias típicas forem pequenas (< ~1 km) ou o sistema tiver 32 bits. Porque: o arccos de valor ≈ 1 perde precisão e produz zeros ou NaN.
4. **DEVE** limitar o argumento de arcsen e arccos ao intervalo [−1, 1] antes de chamar. Porque: arredondamento pode gerar 1,0000000002 e resultar em NaN.
5. **DEVE** tratar antípodas, polos e antimeridiano como casos de teste explícitos de toda função de distância, azimute, destino e caixa. Porque: são onde as fórmulas falham de modo silencioso.
6. **DEVE** usar solução geodésica robusta (convergência garantida) quando precisar de precisão submétrica ou de distâncias de milhares de km no elipsoide. Porque: a iteração clássica pode não convergir ou retornar valor errado para quase-antípodas.
7. **DEVE** construir caixa envolvente de raio com a fórmula esférica (arcsen(sen r / cos φ)), com tratamento de polo e de antimeridiano, e depois refinar com distância exata. Porque: a caixa ingênua (graus fixos ou r/cos φ) perde pontos em alta latitude ou raio grande.
8. **DEVE** inflar a caixa de raio por uma margem (≈ 0,5% ou usar o raio polar, menor, na conversão de d para r). Porque: o modelo esférico pode subestimar a distância elipsoidal, e a caixa é filtro que não pode ter falso negativo.
9. **DEVE** calcular área com método geodésico ou com projeção equivalente apropriada à região; nunca multiplicar graus. Porque: área em graus quadrados não tem significado métrico e varia com cos φ.
10. **DEVERIA** usar o modelo esférico como padrão em filtros, ordenação e agrupamento, e reservar o elipsoidal a casos que exijam precisão (topografia, regulatório, contratual, navegação). Porque: o custo extra raramente se paga e o erro de 0,5% é inferior à incerteza das posições de entrada.
11. **DEVERIA** usar a aproximação equirretangular apenas dentro de limite declarado (ex.: raios de dezenas de km, latitude abaixo de ~80°, longe do antimeridiano) e quando houver ganho de desempenho medido. Porque: ela é ordens de grandeza mais barata em lote, mas seu erro cresce rápido fora dessa faixa.
12. **DEVERIA** ordenar vizinhos pela distância de corda ou pelo valor haversine sem aplicar o arcsen final, convertendo para metros só ao exibir. Porque: a função é monotônica, e se evita custo e perda de precisão.
13. **DEVERIA** representar o raio em metros na interface e converter para ângulo apenas dentro da função, nunca expor "graus de raio" a quem consome. Porque: evita erros de unidade e de latitude.
14. **DEVERIA** normalizar longitude para [−180°, 180°) e latitude para [−90°, 90°] na entrada e na saída de cada função. Porque: valores como 190° ou −540° produzem diferença de longitude errada.
15. **EVITAR** tratar coordenadas geográficas como plano cartesiano para distância, área ou interseção, exceto na faixa válida da regra 11. Porque: distorce com a latitude e quebra no antimeridiano e nos polos.
16. **EVITAR** usar distância em linha reta como estimativa de tempo, custo ou viabilidade de entrega sem fator de desvio medido ou cálculo por malha. Porque: pode errar por fatores de 1,2 a 3 ou mais, e o erro é assimétrico (nunca a favor).
17. **EVITAR** usar loxodromia quando a necessidade é "o mais curto"; usá-la só para rumo constante. Porque: é mais longa, de forma crescente com a latitude e a extensão leste-oeste.
18. **EVITAR** escrever iteração geodésica própria. Porque: convergência, precisão e quase-antípodas são fáceis de errar; use implementação consagrada e teste contra valores de referência.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Distâncias < ~1 km e erro de 0,5% é aceitável | Haversine, atan2 ou vetorial (esférico) | Considere solução geodésica |
| Lote enorme, pontos próximos (dezenas de km), latitude moderada | Equirretangular com φm, após validar erro contra referência | Haversine |
| Precisão submétrica, uso regulatório ou contratual, longas distâncias | Solução geodésica no elipsoide com convergência garantida | Haversine com margem declarada |
| Ordenar por proximidade | Distância de corda ou haversine sem arcsen | Distância final só para exibir |
| Pontos possivelmente quase antípodas | atan2 ou vetorial; geodésica robusta se elipsoidal | Haversine com limite de h ≤ 1 |
| Raio em torno de ponto para pré-filtro de índice | Caixa esférica (arcsen), polo e antimeridiano tratados, margem ≥ 0,5% | Refinar sempre com distância exata |
| Círculo contém polo | Caixa com longitude completa e latitude cortada | Usar fórmula comum de Δλ |
| Caixa cruza antimeridiano | Duas caixas ou representação com mín > máx e consulta em "ou" | Caixa única |
| Área de região pequena | Projeção equivalente local (ver [tópico 03](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md)) ou área esférica | Área geodésica |
| Área de região grande ou que contém polo | Área geodésica (elipsoide) ou esférica com Girard | Evitar projeção única |
| Comprimento de linha | Soma de distâncias geodésicas | Evitar soma em graus |
| Rumo constante (navegação simples) | Loxodromia | Geodésica |
| Precisa de tempo ou custo de percurso | Malha viária e rotas (tópicos 14 e 15) | Linha reta × fator de desvio medido, só como estimativa grosseira |
| Quer evitar escolher projeção para dados globais | Tipo de dado geográfico (esfera/elipsoide) com funções em metros | Tipo geométrico com projeção adequada, se dados cobrem área pequena |

> Nota (posição minoritária): alguns autores recomendam o raio médio de 6371,009 km, que minimiza o erro quadrático médio relativo, enquanto outros usam o raio equatorial ou o raio de mesma área (authalic). Qualquer um serve se for fixado e documentado; a escolha muda a distância em menos de 0,4%. Outra posição minoritária: usar sempre a solução geodésica, por ser rápida o bastante (microssegundos) e eliminar discussão de erro; é razoável quando o volume é baixo ou a biblioteca já a oferece com custo igual.

> Nota (posição minoritária): para validade global das operações, há quem proponha vetores n (normais) como representação, eliminando singularidades de latitude/longitude. É sólido para cálculo interno; a interface e o armazenamento seguem em latitude/longitude por interoperabilidade.

## Checklist

**Ao planejar**
- [ ] Definir a precisão necessária (metros, centímetros) e escolher o modelo (plano, esfera, elipsoide) a partir dela.
- [ ] Definir o raio ou elipsoide e documentar; mesmo valor em toda a base de código.
- [ ] Listar a escala típica de distância (metros, km, continental) e a faixa de latitude.
- [ ] Decidir como tratar antimeridiano, polos e antípodas (aceitar, bloquear, dividir).
- [ ] Decidir se o consumidor precisa de distância em linha reta ou de deslocamento; se for deslocamento, apontar para tópicos 14 e 15.
- [ ] Definir a unidade externa (metros) e a conversão interna para ângulo.
- [ ] Planejar pré-filtro por caixa mais refinamento por distância exata, em duas etapas.
- [ ] Preparar um conjunto de pontos de teste (equador, polos, antimeridiano, antípodas, curtas distâncias, mesmo ponto).

**Ao revisar**
- [ ] Nenhuma diferença em graus é usada como distância ou raio.
- [ ] Haversine/atan2 em vez de lei dos cossenos em distâncias curtas; argumento do arcsen/arccos limitado.
- [ ] Caixa de raio usa arcsen(sen r / cos φ), trata polo e antimeridiano e tem margem; refinamento exato existe.
- [ ] Longitudes normalizadas; diferença de longitude trata o salto de ±180°.
- [ ] Área e comprimento não são calculados em graus; método e modelo documentados.
- [ ] Aproximação plana tem limite de validade explícito e teste contra referência.
- [ ] Distância em linha reta não é usada como tempo ou prazo sem ressalva.
- [ ] Testes cobrem os casos de borda da lista de planejamento.
- [ ] Distância (m) e ordenação concordam entre as funções do sistema (mesmo modelo, mesmo raio).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Raio de busca configurado em graus ("0,01") | Raio em metros; converter com latitude ou usar função de distância |
| Distância = √(Δlat² + Δlon²) sem cos φ | Aplicar cos φm ou usar haversine |
| Resultados NaN em pares muito próximos ou idênticos | Trocar lei dos cossenos por haversine/atan2; limitar argumento a [−1, 1] |
| Busca por raio perde resultados em alta latitude | Caixa com arcsen(sen r / cos φ); tratar polo |
| Busca perto de ±180° não retorna pontos do outro lado | Dividir a caixa em duas ou usar mín > máx; normalizar longitude |
| Caixa ainda retorna pontos fora do círculo | Falta refinamento com distância exata |
| Distância elipsoidal que "trava" ou devolve valor errado para pontos opostos no globo | Usar solução com convergência garantida; limite de iterações e fallback |
| Distâncias diferentes em duas telas ou serviços | Padronizar modelo e raio; centralizar biblioteca |
| Área em "graus quadrados" ou km² que varia com a posição | Projeção equivalente adequada ou área geodésica |
| Rota "mais curta" que o mapa mostra como curva e a conta como reta | Geodésica vs loxodromia: escolher conforme o requisito |
| ETA ou preço calculado apenas por linha reta | Usar malha viária e rotas ou fator de desvio medido, com aviso |
| Aproximação plana aplicada a escala continental ou perto de polos | Haversine ou geodésica |
| Iteração geodésica caseira em produção | Biblioteca consagrada e testes de referência |
| Mistura de precisão: ordenação em esfera e exibição em elipsoide | Mesmo modelo para ordenar e exibir, ou deixar claro o que é aproximação |

## Exemplo agnóstico

```text
constantes:
  R_MEDIO = 6371000.0        // metros
  R_POLAR = 6356752.0        // metros, menor raio: conservador para caixa

função clamp(x, a, b): retorna max(a, min(b, x))

// distância esférica estável para qualquer par, em metros
função distancia_esfera(lat1, lon1, lat2, lon2):    // graus
  f1 = rad(lat1); f2 = rad(lat2)
  dl = rad(lon2 - lon1)                             // sem normalizar: seno/cosseno são periódicos
  a = cos(f2) * sin(dl)
  b = cos(f1)*sin(f2) - sin(f1)*cos(f2)*cos(dl)
  c = sin(f1)*sin(f2) + cos(f1)*cos(f2)*cos(dl)
  retorna R_MEDIO * atan2(sqrt(a*a + b*b), c)

// aproximação plana, válida só para pontos próximos e longe dos polos/antimeridiano
função distancia_plana(lat1, lon1, lat2, lon2):
  fm = rad((lat1 + lat2) / 2)
  dl = normaliza_pm180(lon2 - lon1)                 // salto de ±180 tratado aqui
  x = rad(dl) * cos(fm)
  y = rad(lat2 - lat1)
  retorna R_MEDIO * sqrt(x*x + y*y)

// caixa(s) envolvente(s) de raio d (metros) em torno de (lat, lon)
// retorna lista de caixas {lat_min, lat_max, lon_min, lon_max} em graus
função caixas_de_raio(lat, lon, d):
  se lat, lon ou d não finito, ou |lat| > 90, ou d < 0: erro
  lon = normaliza_pm180(lon)
  r = (d * 1.005) / R_POLAR                         // ângulo central com margem ≥ 0,5%
  se r >= pi:
    retorna [ {-90, 90, -180, 180} ]
  f = rad(lat)
  lat_min = f - r
  lat_max = f + r
  se lat_max >= pi/2 ou lat_min <= -pi/2:           // círculo contém um polo
    retorna [ {deg(max(lat_min, -pi/2)), deg(min(lat_max, pi/2)), -180, 180} ]
  dl = asin(clamp(sin(r) / cos(f), -1, 1))
  lon_min = lon - deg(dl)
  lon_max = lon + deg(dl)
  se lon_min < -180:                                // cruza o antimeridiano pelo oeste
    retorna [ {deg(lat_min), deg(lat_max), lon_min + 360, 180},
              {deg(lat_min), deg(lat_max), -180, lon_max} ]
  se lon_max > 180:                                 // cruza pelo leste
    retorna [ {deg(lat_min), deg(lat_max), lon_min, 180},
              {deg(lat_min), deg(lat_max), -180, lon_max - 360} ]
  retorna [ {deg(lat_min), deg(lat_max), lon_min, lon_max} ]

// busca por raio: filtro por caixa(s) e refinamento exato
função buscar_no_raio(centro, d, pontos):
  candidatos = indice.consultar(caixas_de_raio(centro.lat, centro.lon, d))  // OU entre caixas
  retorna [ p em candidatos onde distancia_esfera(centro, p) <= d ]

// casos de teste obrigatórios
assert distancia_esfera(0,0, 0,0) == 0
assert abs(distancia_esfera(0,0, 0,180) - pi*R_MEDIO) < 1e-6 * R_MEDIO      // antípodas
assert abs(distancia_esfera(0,179.9, 0,-179.9) - distancia_esfera(0,179.9, 0,180.1)) < 1e-6
assert caixas_de_raio(89.9, 10, 50000) tem longitude -180..180                 // polo
assert caixas_de_raio(0, 179.9, 50000) devolve duas caixas                      // antimeridiano
assert caixas_de_raio(0, 190, 50000) == caixas_de_raio(0, -170, 50000)          // entrada não normalizada
```

## Referências

**Livros**
- John P. Snyder, *Map Projections: A Working Manual* (USGS Professional Paper 1395, 1987), capítulos introdutórios sobre esfera, elipsoide e comprimento de grau — https://www.oc.nps.edu/oc2902w/maps/synder.pdf — embasa: esfera versus elipsoide (achatamento ≈ 1/300, efeito em escala), comprimento de grau de longitude proporcional ao cosseno da latitude, geoide versus elipsoide. Excerto introdutório do livro, o PDF veio comprimido e foi lido por extração de texto; as fórmulas de azimute e distância dos capítulos posteriores (não abertos: citado por conhecimento consolidado) coincidem com as demais fontes abertas.
- Mark de Berg, Otfried Cheong, Marc van Kreveld, Mark Overmars, *Computational Geometry: Algorithms and Applications* (não aberto: citado por conhecimento consolidado), capítulos de geometria básica e caixas envolventes — embasa apenas a ideia geral de filtro por caixa seguido de refinamento exato, confirmada pelas demais fontes.

**Artigos/papers**
- Charles F. F. Karney, *Algorithms for geodesics* (J. Geodesy 87:43–55, 2013; versão arXiv) — https://arxiv.org/pdf/1109.4448 — embasa: problemas direto e inverso, falha de convergência do método de Vincenty em quase-antípodas, solução por Newton com ponto inicial de Helmert, erro < 15 nm, 2 a 4 iterações, tempo de microssegundos, cálculo de área geodésica (erro ≈ 0,1 m²).
- Thaddeus Vincenty, *Direct and Inverse Solutions of Geodesics on the Ellipsoid with Application of Nested Equations* (1975) (não aberto: citado por conhecimento consolidado) — embasa a precisão de ≈ 0,5 mm, confirmada em https://en.wikipedia.org/wiki/Vincenty%27s_formulae.
- R. W. Sinnott, *Virtues of the Haversine*, Sky and Telescope 68(2), 1984 — referência bibliográfica citada em https://en.wikipedia.org/wiki/Haversine_formula (artigo original não aberto) — embasa a fórmula haversine e seu uso por estabilidade em curtas distâncias.

**Blogs**
- Kenn White, gist de cálculo de caixa envolvente por ponto e distância — https://gist.github.com/kennwhite/b8a43c3b29601ad53693d71c2847c8d1 — embasa: Δλ = arcsen(sen r / cos φ), tratamento de polo com longitude completa e a ausência de tratamento de antimeridiano em implementações comuns (exemplo do que evitar).

**Sites/guias de referência**
- Haversine formula (Wikipedia) — https://en.wikipedia.org/wiki/Haversine_formula — embasa: fórmula, mal condicionamento da lei dos cossenos para curtas distâncias, limitação de h ≤ 1, erro do modelo esférico ≈ 0,5%.
- Great-circle distance (Wikipedia) — https://en.wikipedia.org/wiki/Great-circle_distance — embasa: lei dos cossenos, haversine, forma atan2 estável para todos os ângulos, forma vetorial, antípodas sem círculo máximo único, raio médio de 6371,009 km.
- Geographical distance (Wikipedia) — https://en.wikipedia.org/wiki/Geographical_distance — embasa: aproximação plana com latitude média, versão elipsoidal com raios de curvatura, crescimento do erro da aproximação plana com a distância, Andoyer-Lambert, quebra nos polos e no antimeridiano.
- Vincenty's formulae (Wikipedia) — https://en.wikipedia.org/wiki/Vincenty%27s_formulae — embasa: precisão de 0,5 mm, falha de convergência em quase-antípodas, alternativa de Karney.
- Rhumb line (Wikipedia) — https://en.wikipedia.org/wiki/Rhumb_line — embasa: definição de linha de rumo, comparação com círculo máximo, diferença crescente com a latitude (≈ 8,5% a 60° segundo a página; a conta exata na esfera dá 8,7%), comportamento nos polos.
- Documentação do GeographicLib: geodésicas e classe de linha de rumo — https://geographiclib.sourceforge.io/C++/doc/geodesic.html e https://geographiclib.sourceforge.io/C++/doc/classGeographicLib_1_1Rhumb.html — embasa: problemas direto e inverso, limite da aproximação por círculo máximo, área geodésica, rumo mais longo que a geodésica (até ~50%; ~18% no exemplo citado), polos e longitude indeterminada.
- Spherical trigonometry (Wikipedia) — https://en.wikipedia.org/wiki/Spherical_trigonometry — embasa: excesso esférico, teorema de Girard, L'Huilier, fórmula por dois lados e ângulo incluso.
- Geographic coordinate system (Wikipedia) — https://en.wikipedia.org/wiki/Geographic_coordinate_system — embasa: comprimento de grau de latitude e longitude por latitude (valores de referência).
- Documentação do PostGIS: tipo geográfico versus geométrico — https://postgis.net/docs/using_postgis_dbmanagement.html e https://postgis.net/docs/ST_DWithin.html — embasa: geografia em esfera/esferoide com resultados em metros, ausência de noção de polos e antimeridiano no tipo geográfico, geometria planar adequada a áreas pequenas, filtro por caixa com refinamento por distância.
- Movable Type Scripts (latlong): não foi possível abrir (domínio bloqueado pela ferramenta de busca); as fórmulas foram confirmadas pelas demais fontes.
