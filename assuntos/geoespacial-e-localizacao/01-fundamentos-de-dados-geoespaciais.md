---
assunto: geoespacial-e-localizacao
topico: fundamentos-de-dados-geoespaciais
resumo: "Por que o dado de localização quebra as suposições usuais, vocabulário básico, famílias de problema, critério de entrada (quando capacidade espacial é necessária) e mapa de decisão para os demais tópicos."
quando_ler: "ao receber um requisito que menciona local, distância, mapa, rota ou região, antes de decidir se o sistema precisa de capacidade espacial"
relacionados: [geoespacial-e-localizacao/02-modelos-de-dados-geograficos, geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/04-distancia-e-geometria-na-esfera-e-no-plano, geoespacial-e-localizacao/11-modelagem-e-normalizacao-de-enderecos, geoespacial-e-localizacao/17-fontes-de-posicao-e-exatidao, geoespacial-e-localizacao/24-privacidade-de-dados-de-localizacao, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais]
---
# Fundamentos de dados geoespaciais

## Conceitos

**Dado geoespacial** é qualquer dado cuja interpretação depende de uma posição na superfície da Terra (ou próxima dela). A posição pode ser explícita (coordenadas) ou indireta (endereço, nome de lugar, código de região). Indireta exige resolução para coordenada ou para uma entidade de referência ([geocodificação](./12-geocodificacao-direta-e-reversa.md), [dados de referência](./13-dados-geograficos-de-referencia.md)).

### Por que o dado de localização é diferente

| Propriedade | Consequência para modelagem, indexação e comparação |
|---|---|
| Duas ou mais dimensões sem ordem total | Não existe ordenação natural que preserve vizinhança. Índice ordenado unidimensional (B-tree sobre latitude, depois longitude) não serve para "o que está perto". Exige estruturas próprias ([árvores](./06-indexacao-espacial-por-arvores.md), [grades e curvas](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)). |
| Curvatura da Terra | Geometria plana é aproximação. Distância em graus não é distância em metros; um grau de longitude encolhe com a latitude; a menor ligação entre dois pontos é um arco, não uma reta no mapa. Ver [distância na esfera e no plano](./04-distancia-e-geometria-na-esfera-e-no-plano.md). |
| Coordenada sem referência é ambígua | O mesmo par de números aponta lugares diferentes conforme o sistema de referência e o datum. Ver [sistemas de referência](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md). |
| Imprecisão inerente | Toda posição vem de um instrumento, um algoritmo ou um humano, e tem erro. Igualdade exata entre posições quase nunca é significativa. |
| Fronteiras são vagas ou mutáveis | Limites administrativos mudam, "centro da cidade" não tem borda, endereços são criados e extintos. |
| Sensibilidade pessoal | Posição ao longo do tempo identifica residência, rotina e relações. Ver [privacidade](./24-privacidade-de-dados-de-localizacao.md). |
| Relações entre feições, não só atributos | As perguntas centrais são topológicas e métricas (contém, toca, está a X metros), não igualdade de valor. Ver [predicados](./05-predicados-e-operacoes-espaciais.md). |
| Escala e agregação mudam o resultado | Conclusões sobre regiões grandes podem não valer para regiões pequenas, e o mesmo dado agregado em recortes diferentes dá respostas diferentes. |

### Vocabulário mínimo

- **Feição**: entidade do mundo com localização (loja, rua, bairro, veículo).
- **Geometria**: representação da forma da feição. Ponto (dimensão 0), linha (1), polígono (2) e suas coleções. Coordenadas podem carregar altitude e uma medida adicional (tempo, distância percorrida).
- **Camada**: conjunto de feições do mesmo tipo e com o mesmo esquema de atributos.
- **Referência espacial**: sistema de coordenadas e datum em que a geometria está expressa. Geodésico (longitude/latitude), projetado (plano com unidade linear) ou local (sem vínculo com a Terra).
- **Modelo vetorial** (feições discretas) e **modelo raster** (grade de células com valor). Cada um filtra a realidade de modo diferente. Ver [modelos de dados geográficos](./02-modelos-de-dados-geograficos.md).
- **Resolução**: menor diferença que o instrumento ou o formato consegue registrar (tamanho da célula, passo de quantização da coordenada).
- **Precisão**: nível de detalhe com que o valor é reportado e, em medições repetidas, o quanto elas se agrupam entre si.
- **Exatidão**: quão perto o valor registrado está do valor verdadeiro. É independente das duas anteriores.

### Exatidão, precisão e resolução

Um conjunto de medições pode ser muito preciso (agrupado) e inexato (deslocado do valor verdadeiro). Muitas casas decimais mostram resolução de armazenamento, não exatidão da medição. Regra prática de ordem de grandeza na latitude: 4 casas decimais em graus ≈ 11 m, 5 ≈ 1,1 m, 6 ≈ 0,11 m. Em longitude o valor em metros é multiplicado pelo cosseno da latitude.

Consequências de projeto:

1. A coordenada é um **palpite com margem de erro**. A margem (raio de incerteza), a **fonte** (sensor, geocodificador, digitação, centroide de região) e o **instante** da medição precisam ser armazenados junto. Sem eles, um consumidor não distingue a posição de um sensor com 3 m de erro do centroide de um código postal com 5 km.
2. Resultado de operação não pode ser mais detalhado do que a pior entrada. Arredonde na saída para refletir a exatidão.
3. Resolução do formato é piso para a exatidão: nenhum dado fica mais exato do que a grade em que foi gravado.
4. Exatidão de conjunto costuma ser descrita por erro quadrático médio ou por percentual de pontos dentro de uma tolerância. Prefira declarar a métrica a declarar "alta precisão".

Detalhes de sensores e fontes estão em [fontes de posição e exatidão](./17-fontes-de-posicao-e-exatidao.md).

### Quatro famílias de problema

| Família | Pergunta | Tópicos |
|---|---|---|
| Onde está | Qual é a posição desta coisa, ou qual coisa corresponde a este endereço? | [11](./11-modelagem-e-normalizacao-de-enderecos.md), [12](./12-geocodificacao-direta-e-reversa.md), [13](./13-dados-geograficos-de-referencia.md), [17](./17-fontes-de-posicao-e-exatidao.md), [18](./18-casamento-de-trajetoria-com-o-mapa.md), [19](./19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md) |
| O que está perto ou dentro | Quais feições estão a até X de mim, dentro desta região, ou cruzam esta área? | [05](./05-predicados-e-operacoes-espaciais.md), [06](./06-indexacao-espacial-por-arvores.md), [07](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md), [08](./08-consultas-de-proximidade-e-vizinhos-mais-proximos.md), [09](./09-cercas-geograficas.md), [10](./10-juncoes-espaciais-e-particionamento-espacial.md) |
| Como chegar | Qual o caminho, quanto tempo leva, qual a melhor ordem de paradas, quem atende quem? | [14](./14-grafos-viarios-e-calculo-de-rotas.md), [15](./15-tempo-de-deslocamento-matrizes-e-isocronas.md), [16](./16-roteirizacao-e-alocacao-espacial.md), [20](./20-armazenamento-e-analise-de-trajetorias.md) |
| O que mostrar no mapa | Como desenhar e agregar milhões de feições de forma legível e rápida? | [21](./21-tiles-de-mapa-vetoriais-e-raster.md), [22](./22-mapas-interativos-no-cliente.md), [23](./23-agregacao-espacial-para-visualizacao.md) |

Transversais: [modelos](./02-modelos-de-dados-geograficos.md), [referência espacial](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md), [distância](./04-distancia-e-geometria-na-esfera-e-no-plano.md), [privacidade](./24-privacidade-de-dados-de-localizacao.md), [antipadrões](./25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais.md).

## Regras

1. **DEVE** decidir explicitamente, por requisito, se a capacidade espacial é necessária (ver critério de entrada em Decisões) antes de escolher tipo de coluna, índice ou serviço. Porque: capacidade espacial adiciona custo de modelagem, operação e privacidade que um atributo categórico evita.
2. **DEVE** armazenar com cada posição o sistema de referência, a margem de erro, a fonte e o instante. Porque: sem esses metadados a posição não é comparável nem auditável.
3. **DEVE** tratar coordenada sem sistema de referência como dado inválido na fronteira do sistema. Porque: o mesmo par de números aponta lugares diferentes conforme o datum e a projeção.
4. **DEVE** fixar a ordem dos eixos (longitude antes de latitude, ou o inverso) em contrato e em validação. Porque: a troca é silenciosa, produz pontos válidos no lugar errado e é o defeito espacial mais frequente.
5. **DEVE** validar faixa (latitude em −90 a 90, longitude em −180 a 180) e rejeitar o par (0, 0) quando ele indicar ausência de dado. Porque: valores de preenchimento viram clusters falsos no oceano.
6. **DEVE** medir distância e área com método coerente com a escala e a referência (esfera ou elipsoide para áreas grandes, plano projetado para áreas locais). Porque: distância em graus não é distância em metros e o erro cresce com a extensão e a latitude.
7. **DEVE** comparar posições por tolerância, nunca por igualdade exata de ponto flutuante. Porque: duas medições do mesmo lugar nunca coincidem e conversões entre referências introduzem erro.
8. **DEVE** manter o endereço como estrutura própria, separada das coordenadas obtidas dele. Porque: o endereço é a fonte; a coordenada é derivada, reversível e pode ser recalculada quando a base de referência melhora.
9. **DEVE** classificar posição de pessoa como dado pessoal de alto risco desde o desenho (finalidade, retenção, granularidade, acesso, avaliação de impacto quando a coleta é contínua). Não é categoria especial por definição, mas permite inferir dado dessa categoria (saúde, religião, filiação) pelos lugares visitados; ver [24](./24-privacidade-de-dados-de-localizacao.md) e [privacidade por design](../seguranca-por-design/19-privacidade-por-design.md). Porque: trajetória permite inferir residência, rotina e vínculos mesmo sem identificador direto.
10. **DEVERIA** arredondar coordenadas na saída para a casa decimal compatível com a exatidão real. Porque: casas excedentes sugerem exatidão que não existe e vazam mais informação do que o necessário.
11. **DEVERIA** registrar a resolução e a escala do dado de origem junto à camada. Porque: operações entre camadas de escalas diferentes dão resultados sem sentido (borda de município comparada com ponto de GPS).
12. **DEVERIA** modelar a feição pela sua forma real (ponto, linha ou polígono) quando o requisito envolver contenção ou cobertura. Porque: reduzir uma área a seu centroide perde a resposta a "está dentro?".
13. **EVITAR** inferir posição precisa a partir de código postal, bairro ou cidade. Porque: o centroide da região não é a posição da pessoa, e a área pode ser enorme em zona rural.
14. **EVITAR** assumir que endereços têm formato único (número, rua, cidade, código postal). Porque: há endereços sem número, sem rua nomeada, com número não numérico, em outra ordem e em outros alfabetos. Ver [endereços](./11-modelagem-e-normalizacao-de-enderecos.md).
15. **EVITAR** ordenar ou particionar posições por um único eixo esperando localidade. Porque: vizinhos no mapa ficam distantes na ordenação e consultas de proximidade viram varredura.

## Decisões

### Critério de entrada: preciso de capacidade espacial?

| Se o requisito é | Faça | Senão |
|---|---|---|
| Agrupar, filtrar ou relatar por região nomeada já presente no dado (cidade, estado, filial, zona de atendimento definida por lista) | Atributo categórico de região com tabela de domínio. Sem capacidade espacial. | Ver próximas linhas |
| Região definida por código postal e a granularidade do código é suficiente para o negócio (ex.: faixa de frete por prefixo) | Atributo categórico com tabela de faixas por código | Se o código é grosseiro demais (rural, código único para cidade grande), usar posição |
| Mostrar um ponto em um mapa, sem consultas por proximidade | Guardar latitude e longitude como par de números com referência declarada. Serviço de mapas no cliente. Sem índice espacial. | Se aparecer consulta por distância ou área, promover |
| "Perto de mim", "a menos de X km", vizinho mais próximo | Capacidade espacial completa: tipo geométrico, índice espacial, métrica correta | Com poucos milhares de linhas e baixa frequência, varredura com distância na esfera pode bastar |
| "Está dentro desta área?" com área desenhada ou fronteira real | Polígono, predicado de contenção, índice espacial | Se a área é lista fechada de regiões já codificadas, usar atributo categórico |
| Tempo ou distância de deslocamento por vias | Grafo viário e roteamento. Distância em linha reta não substitui. | Se basta ordem de grandeza (triagem), linha reta com fator de correção, declarando a aproximação |
| Cobertura, densidade ou mapa de calor | Agregação em grade ou em regiões | Se a região já existe como atributo, agrupar por ele |
| Endereço digitado pelo usuário que precisa virar posição | Geocodificação com registro de qualidade do resultado | Se o endereço só é impresso em etiqueta, guardar como texto estruturado |
| Rastrear veículo ou pessoa ao longo do tempo | Ingestão de posições, séries temporais, privacidade desde o desenho | Se só importa o último estado de cada coisa, guardar posição atual com instante |

### Sinais de que o requisito é espacial

Linguagem de produto que esconde problema espacial: "perto", "na região", "ao redor", "área de entrega", "rota", "mais rápido", "zona", "cobertura", "dentro do raio", "de onde veio", "onde está agora", "mapa". Sinais fortes: o critério envolve distância ou contenção calculada, ou o conjunto de regiões não é fechado e conhecido de antemão.

### Escolha entre plano e esfera

| Se | Faça | Senão |
|---|---|---|
| Dados em extensão local (município, estado) e há uma projeção adequada | Coordenadas projetadas e geometria plana: mais funções e menor custo | Se a extensão é grande, usar cálculo geodésico |
| Dados globais ou continentais, ou o time não domina projeções | Coordenadas geográficas e cálculo na esfera ou no elipsoide | Ver [distância e geometria](./04-distancia-e-geometria-na-esfera-e-no-plano.md) |

> Nota (posição minoritária): parte da literatura de engenharia sugere armazenar sempre em longitude/latitude e transformar sob demanda, para evitar erro de projeção. A posição dominante em sistemas de grande escala geográfica é a mesma, mas para áreas locais com consultas intensivas de área e distância, armazenar também em projeção local (ou ter coluna derivada) reduz custo e erro. Ambas coexistem.

### Mapa de decisão dos tópicos

| Necessidade | Leia |
|---|---|
| Escolher vetor, raster, camadas e esquema | [02](./02-modelos-de-dados-geograficos.md) |
| Evitar coordenadas no lugar errado | [03](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md) |
| Calcular distâncias e áreas corretas | [04](./04-distancia-e-geometria-na-esfera-e-no-plano.md) |
| Responder "contém, cruza, toca" | [05](./05-predicados-e-operacoes-espaciais.md) |
| Acelerar consulta espacial | [06](./06-indexacao-espacial-por-arvores.md), [07](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md) |
| "Perto de mim", k vizinhos | [08](./08-consultas-de-proximidade-e-vizinhos-mais-proximos.md) |
| Alertar na entrada ou saída de área | [09](./09-cercas-geograficas.md) |
| Cruzar duas grandes camadas | [10](./10-juncoes-espaciais-e-particionamento-espacial.md) |
| Endereço para posição e o inverso | [11](./11-modelagem-e-normalizacao-de-enderecos.md), [12](./12-geocodificacao-direta-e-reversa.md), [13](./13-dados-geograficos-de-referencia.md) |
| Rota, tempo, alcance, múltiplas paradas | [14](./14-grafos-viarios-e-calculo-de-rotas.md), [15](./15-tempo-de-deslocamento-matrizes-e-isocronas.md), [16](./16-roteirizacao-e-alocacao-espacial.md) |
| Posição de dispositivo, trajetória, tempo real | [17](./17-fontes-de-posicao-e-exatidao.md), [18](./18-casamento-de-trajetoria-com-o-mapa.md), [19](./19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md), [20](./20-armazenamento-e-analise-de-trajetorias.md) |
| Desenhar mapa | [21](./21-tiles-de-mapa-vetoriais-e-raster.md), [22](./22-mapas-interativos-no-cliente.md), [23](./23-agregacao-espacial-para-visualizacao.md) |
| Dados pessoais de localização | [24](./24-privacidade-de-dados-de-localizacao.md) |
| Revisar escolhas | [25](./25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais.md) |

Para tipos de coluna e índices de banco em geral, ver [banco-de-dados](../banco-de-dados/INDICE.md). Para fusos horários e conversão de instantes (o "instante" da posição), ver [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/). Para a obrigação legal e de segurança sobre dado pessoal, ver [seguranca-por-design](../seguranca-por-design/) e [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/).

### Encadeamento em um sistema típico

Exemplo, serviço de entregas: (1) endereço do cliente é estruturado e normalizado (11), geocodificado com registro de qualidade (12) contra dados de referência (13); (2) a posição vai para camada com referência declarada (02, 03); (3) a busca de entregadores próximos usa índice espacial e vizinhos mais próximos (06, 08); (4) tempo de chegada vem de grafo viário e matriz de tempos (14, 15) e a atribuição de paradas de roteirização (16); (5) a posição do entregador chega por ingestão contínua com filtragem de ruído (17, 19) e é encaixada na via (18); (6) o cliente vê o mapa por tiles e cliente interativo (21, 22); (7) todo o fluxo é governado por política de privacidade e retenção (24).

## Checklist

**Ao planejar**
- [ ] Cada requisito com linguagem de lugar foi classificado: atributo categórico, ponto exibido, consulta espacial ou roteamento.
- [ ] Definido o sistema de referência de entrada, de armazenamento e de saída, e a ordem dos eixos.
- [ ] Definido o que é "exato o bastante" para o negócio, em metros, e quem fornece essa exatidão.
- [ ] Definido onde ficam fonte, margem de erro e instante de cada posição.
- [ ] Estimado volume de feições, taxa de atualização e extensão geográfica (local, nacional, global).
- [ ] Identificadas as fronteiras que mudam com o tempo (limites administrativos, endereços) e como versioná-las.
- [ ] Posição de pessoas classificada como dado pessoal, com finalidade, granularidade e retenção.
- [ ] Mapeados os tópicos desta base que cada requisito aciona.

**Ao revisar**
- [ ] Nenhuma comparação de posição por igualdade exata.
- [ ] Nenhuma distância calculada em graus como se fossem metros.
- [ ] Nenhum centroide de região usado como posição de pessoa ou de endereço.
- [ ] Coordenadas inválidas ((0, 0), fora da faixa, eixos trocados) rejeitadas ou sinalizadas na entrada.
- [ ] Casas decimais compatíveis com a exatidão real, não com a do tipo numérico.
- [ ] Onde bastaria um atributo de região, não há índice espacial nem tipo geométrico.
- [ ] Onde há consulta por proximidade ou contenção, há índice espacial adequado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Colunas `lat` e `lon` numéricas sem referência, sem margem de erro e sem fonte | Registrar referência, erro, fonte e instante; ou usar tipo geométrico com referência |
| Filtro "perto" feito com `lat BETWEEN` e `lon BETWEEN` fixos em graus | Janela por distância real (caixa envolvente por metros) mais refinamento por distância |
| Pontos aglomerados em (0, 0) ou no oceano | Rejeitar o preenchimento nulo; guardar ausência como nulo |
| Pontos espelhados ou em outro continente | Padronizar ordem de eixos no contrato e validar faixa |
| Distância calculada pelo teorema de Pitágoras sobre graus | Usar cálculo esférico ou projeção local ([04](./04-distancia-e-geometria-na-esfera-e-no-plano.md)) |
| Seis ou mais casas decimais vindas de um sensor de ~10 m | Arredondar na saída; guardar a exatidão em metros |
| Região de entrega modelada como polígono desenhado à mão quando é lista de prefixos postais | Tabela de faixas e atributo categórico |
| Cidade ou código postal tratados como posição do cliente | Geocodificar o endereço completo e registrar a qualidade; usar a região só como fallback marcado |
| Validação de endereço com expressão regular que exige número e código postal | Modelo flexível de endereço ([11](./11-modelagem-e-normalizacao-de-enderecos.md)) |
| Uma única coluna "endereço" sobrescrita pela coordenada ou vice-versa | Manter o endereço original e a coordenada derivada separados |
| Índice ordenado por latitude para acelerar proximidade | Índice espacial ([06](./06-indexacao-espacial-por-arvores.md)) |
| Sistema inteiro dependente de mapa e roteamento sem requisito que o exija | Rever pelo critério de entrada; usar atributo categórico |
| Trilha de posições retida indefinidamente "para análise futura" | Política de retenção e redução de granularidade ([24](./24-privacidade-de-dados-de-localizacao.md)) |
| Conclusão sobre bairros tirada de dados agregados por município | Respeitar a escala do dado; evitar inferência fora da escala |

## Exemplo agnóstico

Esquema neutro que carrega os metadados mínimos de uma posição e a decisão de entrada:

```
Posicao {
  id
  entidade_ref
  longitude          # graus decimais, faixa [-180, 180]
  latitude           # graus decimais, faixa [-90, 90]
  referencia         # identificador do sistema de referência (obrigatório)
  erro_m             # raio de incerteza em metros, nulo se desconhecido
  fonte              # SENSOR | GEOCODIFICADOR | DIGITACAO | CENTROIDE_REGIAO
  instante_utc       # quando foi medida
}

validar(p):
  se p.referencia é nulo           -> rejeitar("referência ausente")
  se p.latitude fora de [-90, 90]  -> rejeitar("latitude inválida")
  se p.longitude fora de [-180, 180] -> rejeitar("longitude inválida")
  se p.latitude == 0 e p.longitude == 0 e p.fonte != "SENSOR"
                                   -> rejeitar("provável preenchimento nulo")
  retorna aceitar

# Critério de entrada aplicado a um requisito
precisa_espacial(requisito):
  se requisito.regioes é lista_fechada_e_codificada  -> falso  # usar atributo
  se requisito.envolve(distancia | contencao | rota) -> verdadeiro
  se requisito.apenas_exibe_ponto                    -> "ponto com referência, sem índice"
  retorna verdadeiro

# Comparação por tolerância, nunca por igualdade; três saídas: SIM | NAO | INDETERMINADO
mesmo_lugar(a, b):
  se a.fonte ou b.fonte é CENTROIDE_REGIAO  -> retorna INDETERMINADO   # representa a região, não o lugar
  se a.erro_m é nulo ou b.erro_m é nulo     -> retorna INDETERMINADO
  d = distancia_geodesica(a, b)
  se d <= max(a.erro_m, b.erro_m, tolerancia_minima) -> retorna SIM
  retorna NAO
```

## Referências

**Livros**
- Longley, Goodchild, Maguire, Rhind, *Geographic Information Systems and Science* (2ª ed.), cap. 6 "Uncertainty" — https://faculty.kfupm.edu.sa/crp/bramadan/crp515-092/Textbook/Chapter06-Uncertainty.pdf — embasa: incerteza inevitável em representações geográficas, fontes de incerteza (medição, especificação, ambiguidade, vagueza), escala e agregação alterando correlações, modelo vetorial e raster filtrando a realidade. Slides do capítulo hospedados em site de curso; texto integral do livro não aberto, citado por conhecimento consolidado quanto às definições de exatidão e precisão (confirmadas na fonte aberta abaixo).
- Obe, Hsu, *PostGIS in Action* — (não aberto: citado por conhecimento consolidado) caps. 1-2, tipos geometria e geografia e referência espacial; regra confirmada pela documentação aberta do PostGIS abaixo.
- Kleppmann, *Designing Data-Intensive Applications* — (não aberto: citado por conhecimento consolidado) cap. 3, estruturas de índice e limites de índices ordenados para dados multidimensionais; não é fonte única de nenhuma regra deste tópico.

**Artigos/papers**
- Nenhum paper aberto diretamente neste tópico.

**Blogs**
- Michael Tandy, "Falsehoods programmers believe about addresses" — https://www.mjt.me.uk/posts/falsehoods-programmers-believe-about-addresses/ — embasa: endereços sem número, sem rua, com ordem e alfabeto variados, código postal não universal nem pontual, mudanças ao longo do tempo (regras 8, 13, 14).

**Sites/guias de referência**
- PostGIS, manual, "Data Management" (tipos geometry e geography, SRID, escolha entre os dois, validade) — https://postgis.net/docs/manual-3.4/using_postgis_dbmanagement.html — embasa: referência espacial obrigatória, distância em graus versus metros, escolha entre plano e esfera por extensão, geometrias inválidas.
- OpenStreetMap Wiki, "Precision of coordinates" — https://wiki.openstreetmap.org/wiki/Precision_of_coordinates — embasa: casas decimais versus metros, longitude escalada pelo cosseno da latitude, não confundir casas decimais com exatidão, registrar a exatidão em metros.
- Penn State, The Nature of Geographic Information, "Error and Uncertainty" — https://courses.ems.psu.edu/natureofgeoinfo/natureofgeoinfo/index.php/node/1782 — embasa: definições de resolução, precisão e exatidão como independentes, medidas de exatidão (tolerância por percentual de pontos e erro quadrático médio).
