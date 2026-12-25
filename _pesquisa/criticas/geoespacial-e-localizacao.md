---
assunto: geoespacial-e-localizacao
tipo: critica de conteudo
data: 2026-12-25
---
# Crítica: geoespacial-e-localizacao

## Achados

### A01 · média · [verificável] · `01-fundamentos-de-dados-geoespaciais.md` › Regras (regra 9)
- **Problema:** "**DEVE** classificar dado de posição de pessoa como pessoal sensível desde o desenho". "Dado sensível" é categoria jurídica fechada, e `../seguranca-por-design/19-privacidade-por-design.md` (Conceitos) a define sem localização: "origem racial ou étnica, convicção religiosa ou política, filiação sindical, saúde, vida sexual, dado genético e biométrico". Lá a localização aparece como dado pessoal indireto e como gatilho de avaliação de impacto ("localização contínua"), não como categoria especial.
- **Consequência:** o agente aplica a base legal restrita de dado sensível (ou, ao contrário, conclui que o Atlas se contradiz e ignora a regra); a regra útil (trajetória revela saúde, religião, vínculo e por isso pede proteção reforçada e avaliação de impacto) se perde.
- **Correção:** "**DEVE** classificar posição de pessoa como dado pessoal de alto risco desde o desenho (finalidade, retenção, granularidade, acesso, avaliação de impacto quando a coleta é contínua). Não é categoria especial por definição legal, mas permite inferir dado de categoria especial (saúde, religião, filiação) pelos lugares visitados; ver [privacidade](./24-privacidade-de-dados-de-localizacao.md) e `../seguranca-por-design/19-privacidade-por-design.md`."
- **Fonte:** não se aplica (confronto com `seguranca-por-design/19`, linhas de Conceitos e regra 24). O mesmo texto ("tratar posição como dado pessoal sensível") está em `19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md`, regra 50, e recebe a mesma correção.
- **Destino:** aplicado: "dado pessoal de alto risco" no 01 (regra 9), 19 (regra 50) e 24 (regra 3), com a nota de que não é categoria especial, conforme `seguranca-por-design/19`.

### A02 · baixa · [verificável] · `01-fundamentos-de-dados-geoespaciais.md` › Exemplo agnóstico (`mesmo_lugar`)
- **Problema:** o esquema declara `erro_m # raio de incerteza em metros, nulo se desconhecido` e a função faz `d <= max(a.erro_m, b.erro_m, tolerancia_minima)` sem tratar o nulo. Com `erro_m` nulo o `max` falha ou, em linguagens em que nulo vira 0, a posição de erro desconhecido é tratada como a mais exata de todas.
- **Consequência:** dado ausente (o caso mais comum: geocodificação antiga, digitação) vira "mesmo lugar só se a menos de `tolerancia_minima`", o oposto do que a incerteza desconhecida pede.
- **Correção:** `se a.erro_m é nulo ou b.erro_m é nulo -> retorna INDETERMINADO` (ou usar um erro padrão por `fonte`: `CENTROIDE_REGIAO` nunca é "mesmo lugar" de nada). Dizer que a comparação tem três saídas.
- **Fonte:** não se aplica (execução do pseudocódigo).
- **Destino:** aplicado: `mesmo_lugar` devolve três saídas; erro nulo ou centroide de região dá INDETERMINADO.

### A03 · média · [verificável] · `02-modelos-de-dados-geograficos.md` › Regras (9 e 12) × `24-privacidade-de-dados-de-localizacao.md` e `INDICE.md` (regras-núcleo 3 e 19)
- **Problema:** a regra 9 do 02 diz "**DEVE** arredondar coordenadas apenas na saída […], nunca no armazenamento primário", e a regra-núcleo 3 do INDICE repete "arredondar coordenadas só na saída". A regra-núcleo 19 e o 24 mandam "degradar precisão no dispositivo", isto é, antes de armazenar. A regra 12 do próprio 02 ("4 ou menos quando for requisito de privacidade") não diz em que ponto.
- **Consequência:** quem lê só o 02 guarda a posição de pessoa em precisão total e arredonda na API: o dado preciso fica no banco, exposto a vazamento, ordem judicial e uso secundário, que é exatamente o risco que o 24 trata.
- **Correção:** na regra 9 do 02 e na regra-núcleo 3: "…nunca no armazenamento primário, **salvo** posição de pessoa cuja finalidade não exige precisão total: essa é degradada na coleta ou antes de persistir (ver 24), e a degradação é registrada como procedência".
- **Fonte:** não se aplica (contradição interna). Do lado do 24 estão o seu antipadrão ("Servidor armazena coordenadas exatas, arredonda só na exibição") e `../componentes-comuns-de-produto/31-busca-geoespacial-e-proximidade.md` regra 13 ("reduzir a precisão onde o caso de uso permitir"). Por outro motivo (falsa precisão, não privacidade), `20-…trajetorias.md` regra 8 e `25-…` regra 6 também mandam limitar a precisão **armazenada**, o que o "nunca no armazenamento primário" do 02 igualmente contradiz; a correção deve nomear as duas exceções (privacidade e exatidão da fonte).
- **Destino:** aplicado: regra 9 do 02 e regra-núcleo 3 do INDICE com as duas exceções (posição de pessoa e casas além da exatidão da fonte).

### A04 · alta · [verificável] · `03-sistemas-de-referencia-de-coordenadas-e-projecoes.md` › Exemplo agnóstico (`carregar`)
- **Problema:** `geom = interpretar(geom_texto, eixos)`; em seguida `se qualquer lat fora [-90, 90] ou lon fora [-540, 540]: rejeitar` e `normalizar_lon(geom)`, tudo **antes** de `aplicar(op, geom)`. Nesse ponto a geometria ainda está no `crs_declarado`, que pode ser projetado em metros (a função existe justamente para receber CRS diferente do global). Uma coordenada de zona projetada (leste 500 000 m, norte 7 400 000 m) é rejeitada como "lat fora de faixa"; e um CRS geográfico em grados ou com meridiano de origem diferente é normalizado errado.
- **Consequência:** a rotina-modelo rejeita toda carga em CRS projetado, ou (se o implementador "consertar" tirando a validação) deixa de validar. A regra 8 ("unidade coerente com o CRS") não é cumprida pelo exemplo.
- **Correção:** validar conforme o CRS: `se crs_declarado.eh_geografico: validar faixa em graus e normalizar longitude; senao: validar que as coordenadas caem na area_de_uso do CRS (com folga)`. Depois de `aplicar(op, geom)`, validar de novo `geom_global` em [−90, 90] e [−180, 180], que é onde a troca de eixo e o CRS errado aparecem.
- **Fonte:** não se aplica (execução do pseudocódigo com entrada em CRS projetado).
- **Destino:** aplicado: `carregar` valida a faixa conforme o CRS declarado (graus do próprio CRS ou área de uso em metros) e valida de novo em [−90, 90] e [−180, 180] depois da transformação, com quarentena para posição fora da região esperada.

### A05 · média · [verificável] · `03-sistemas-de-referencia-de-coordenadas-e-projecoes.md` › Exemplo agnóstico (`distancia_local`) e regra 13
- **Problema:** `centro = centroide(uniao(a, b))` e "zona pelo centroide". Com a = (179°, 0) e b = (−179°, 0), o centroide em graus é longitude 0: a projeção local é escolhida do outro lado do mundo e a distância sai absurda (o par dista 222 km). O mesmo vale para conjunto que cruza o antimeridiano na regra 13. O tópico trata o antimeridiano em Conceitos e na regra 11, mas a rotina-modelo não.
- **Consequência:** distância errada por ordens de grandeza, sem erro, em dados do Pacífico; o caso passa em teste que só usa pontos de um hemisfério.
- **Correção:** calcular o centro sobre a esfera (média dos vetores unitários, ou `lon_centro = a.lon + normaliza_pm180(b.lon − a.lon)/2`), e acrescentar guarda: `se distancia_esferica(a, b) > LIMITE_DA_PROJECAO_LOCAL: usar calculo geodesico` (o comentário final diz isso em prosa; a função não aplica).
- **Fonte:** não se aplica (execução do pseudocódigo).
- **Destino:** aplicado: centro pela média de vetores unitários e desvio para cálculo geodésico além do limite da projeção; regra 13 ajustada.

### A06 · média · [verificável] · `03-sistemas-de-referencia-de-coordenadas-e-projecoes.md` › Conceitos › Caso prático regional; Referências
- **Problema:** o parágrafo afirma que o datum oficial sul-americano "coincide, para fins práticos, com o sistema global de GPS: os parâmetros de transformação entre eles são zero na prática" e que o legado desloca "dezenas de metros", mas (a) não cita a fonte oficial em Referências (o órgão nacional de geodésia e a resolução que adotou o sistema), embora o modelo do Atlas reserve Referências exatamente para isso; (b) não diz o limite da equivalência: a realização oficial é fixa em uma época (2000,4), e a posição entregue hoje por GNSS de precisão (posicionamento por ponto preciso, correção em tempo real) vem na época atual do referencial global; a diferença acumulada pelo movimento da placa cresce a cada ano (o próprio tópico fala em centímetros por ano), não é zero; (c) não diz que há uma grade oficial de transformação do legado, que é a opção que a regra 15 manda preferir.
- **Consequência:** para negócio comum (metros) a frase serve; para cadastro rural, georreferenciamento de imóvel e topografia no Brasil, quem lê "parâmetros zero" mistura levantamento atual com a realização oficial sem reduzir a época e introduz um erro que cresce com o tempo e que esse tipo de levantamento não tolera (a magnitude não foi confirmada nesta revisão).
- **Correção:** "…coincide com o sistema global de GPS no nível do metro (use como equivalentes quando a exatidão exigida for pior que ~1 m). Para exatidão melhor que essa, a realização oficial tem época fixa: reduza a coordenada medida hoje à época de referência com o modelo de velocidades oficial. Datums antigos da região diferem do atual em dezenas de metros e têm grade oficial de transformação." Em Referências, incluir a página do órgão oficial (IBGE: SIRGAS2000, Resolução do Presidente 1/2005 e o fim do período de transição em 2015; ProGriD para a grade; modelo de velocidades oficial da rede continental).
- **Fonte:** https://anda.ibge.gov.br/images/inde/rpr_01_25fev2005.pdf e página do ProGriD no IBGE (as páginas do IBGE devolveram 403 à leitura direta; adoção pela R.PR 1/2005 na época 2000,4, transição de dez anos encerrada em 2015 e ProGriD confirmados só pelo resultado de busca no domínio ibge.gov.br; a ordem de grandeza do deslocamento por época e o nome do modelo de velocidades ficam **não confirmados**; ver Conferência factual).
- **Destino:** aplicado: equivalência limitada a fins práticos, época fixa 2000,4, redução por modelo de velocidades e grade oficial do legado. Fontes oficiais abertas em geoftp.ibge.gov.br (R.PR 1/2005 e 01/2015) e a página do VEMOS na SIRGAS. Nenhuma magnitude do deslocamento acumulado foi escrita; o "~1 m" da crítica ficou de fora por falta de fonte.

### A07 · baixa · [verificável] · `04-distancia-e-geometria-na-esfera-e-no-plano.md` › Conceitos › Área e comprimento
- **Problema:** "O excesso esférico é pequeno em escala local (≈ 1 segundo de arco para ~400 km²)". Conta: E = A/R²; 1″ = 4,848 × 10⁻⁶ rad; A = 4,848 × 10⁻⁶ × (6371 km)² ≈ 197 km². Para 400 km² o excesso é ≈ 2″. (O triângulo equilátero de lado 21,3 km citado nos manuais tem ≈ 196 km².)
- **Consequência:** fator 2 em um número usado para dimensionar tolerância de aritmética; pequeno, mas é conta errada.
- **Correção:** "≈ 1 segundo de arco para ~200 km²".
- **Fonte:** conta acima; ver Conferência factual.
- **Destino:** aplicado: ~200 km² por segundo de arco (conta refeita: 197 km²).

### A08 · baixa · [verificável] · `04-distancia-e-geometria-na-esfera-e-no-plano.md` › Conceitos › Linha de rumo
- **Problema:** "em 60° de latitude, numa travessia de 90° de longitude, é cerca de 8,5% maior". Conta: círculo máximo: cos Δσ = sen²60° + cos²60°·cos 90° = 0,75, Δσ = 41,41°; rumo: 90°·cos 60° = 45°; razão 45/41,41 = 1,0867, isto é, 8,7%.
- **Consequência:** nenhuma decisão muda; registrar só para a conta fechar.
- **Correção:** "cerca de 8,7% maior (45° contra 41,4° de arco)".
- **Fonte:** conta acima.
- **Destino:** aplicado: 8,7%, com os arcos 45° e 41,4°.

### A09 · baixa · [verificável] · `04-distancia-e-geometria-na-esfera-e-no-plano.md` › Exemplo agnóstico (`caixas_de_raio`) × regra 14
- **Problema:** a regra 14 manda normalizar longitude na entrada de cada função; `caixas_de_raio` não normaliza `lon`. Com `lon = 190` e raio de 50 km: `lon_min = 189,55`, `lon_max = 190,45`; cai no ramo "cruza pelo leste" e devolve `{…, 189,55, 180}` (mínimo > máximo) e `{…, −180, −169,55}`, uma faixa de 10° errada. Com `lat` nulo ou NaN, `f + r >= pi/2` é falso e a função devolve caixa com NaN, que em vários índices casa com nada (falso negativo silencioso). O próprio conjunto de asserts usa longitude 180,1 em `distancia_esfera`, o que convida a entrada não normalizada.
- **Consequência:** busca por raio devolve vazio ou região errada para entrada fora de [−180, 180], que a regra 14 do mesmo tópico admite existir.
- **Correção:** primeira linha de `caixas_de_raio`: `se lat ou lon não finito ou d < 0: erro; lon = normaliza_pm180(lon)`; acrescentar `assert caixas_de_raio(0, 190, 50000) == caixas_de_raio(0, -170, 50000)`.
- **Fonte:** não se aplica (execução do pseudocódigo).
- **Destino:** aplicado: `caixas_de_raio` valida entrada, normaliza a longitude e ganhou o assert de 190° = −170°.

### A10 · média · [verificável] · `06-indexacao-espacial-por-arvores.md` › Exemplo agnóstico, bloco 6 (mitigação de alta taxa de atualização)
- **Problema:** "se v mudou menos de D_min metros desde a última posição indexada: não atualizar o índice". O bloco não diz o que a consulta faz com isso. O índice passa a guardar posição até `D_min` defasada: uma busca por raio R que filtra pelo índice e refina pela posição do índice perde o veículo que está a R − 1 m na posição real e a R + D_min − 1 m na indexada (e devolve o inverso).
- **Consequência:** falso negativo silencioso na borda do raio, justamente no despacho de "o mais próximo"; o erro cresce quando alguém aumenta `D_min` para aliviar a escrita.
- **Correção:** acrescentar duas linhas ao bloco: `consulta por raio R: filtrar no índice com R + D_min; refinar com a posição atual (tabela de última posição), não com a do índice` e `D_min ≤ fração declarada do menor raio de consulta`. Mesma observação vale para k vizinhos: pedir k + folga e reordenar pela posição atual.
- **Fonte:** não se aplica (execução do pseudocódigo).
- **Destino:** aplicado: raio filtrado com R + D_min e refinado pela última posição; para k vizinhos, parada por limite em vez da folga fixa sugerida, que não garante o resultado.

### A11 · alta · [verificável] · `07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md` › Exemplo agnóstico (`buscar_por_raio`) e parágrafo "Para dimensionar o anel"
- **Problema:** três defeitos na rotina que o tópico apresenta como a forma de não perder a borda:
  1. `nivel = menor_nivel_cuja_aresta_maior_ou_igual(raio_m)`. Em toda grade do tópico o nível cresce quando a célula encolhe; o **menor** nível com aresta ≥ raio é o nível 0 (a célula continental). O que se quer é o **maior** nível (a célula mais fina) cuja aresta ainda é ≥ raio.
  2. "aresta" não diz qual. O 3×3 só cobre o círculo se a **menor dimensão métrica** da célula, na latitude da consulta, for ≥ raio. Na grade em graus a largura é a nominal × cos φ: a 33° S (sul do Brasil) a célula tem 84% da largura do equador; a 60°, metade. A tabela do próprio tópico dá o tamanho como "±610 m" (meia altura no equador), que é o número que o implementador vai usar. Na grade em faces de cubo a aresta mínima do nível é menor que a média. O tópico 08 (regra 8) diz isso certo; o 07 não.
  3. `todas_as_vizinhas(centro)` não diz o que ocorre no antimeridiano (a vizinha a leste de +180° é a de −180°), no polo (na grade em graus não há vizinha ao norte, e todas as células da última linha se tocam no polo) nem na troca de face do cubo. A regra 12 manda "tratar explicitamente"; o exemplo não trata nem remete.
- **Consequência:** com (1) lido ao pé da letra a busca varre o planeta; com (2) a busca perde resultados perto da borda leste-oeste da célula em qualquer latitude fora do equador, sem erro e sem teste que pegue se os testes forem feitos perto do equador; com (3) a busca devolve só um lado da linha de data.
- **Correção:** 
  ```text
  função buscar_por_raio(lat, lon, raio_m):
      // nível mais fino cuja MENOR dimensão métrica, na latitude mais desfavorável
      // da vizinhança (|lat| + raio), ainda é >= raio_m
      nivel = nivel_mais_fino_com(menor_dimensao_metrica(nivel, |lat| + graus(raio_m)) >= raio_m)
      se nivel não existe (raio maior que a célula mais grossa ou círculo contém polo):
          retornar buscar_na_regiao(circulo(lat, lon, raio_m))   // cobertura multinível
      centro = celula_no_nivel(lat, lon, nivel)
      celulas = centro + vizinhas(centro)   // vizinhas() dá a volta no antimeridiano e troca de face; no polo devolve a linha inteira
      ...
  ```
  No parágrafo de dimensionamento: "L é a menor dimensão métrica da célula na latitude mais alta da vizinhança; em grade em graus, L = largura nominal × cos φ". Acrescentar ao checklist o teste "ponto a 1 m da borda leste da célula em latitude ≥ 45°".
- **Fonte:** conta: cos 33° = 0,839; cos 60° = 0,5. Tabela de dimensões por comprimento em https://en.wikipedia.org/wiki/Geohash (ver Conferência factual).
- **Destino:** aplicado: `buscar_por_raio` usa o nível mais fino cuja menor dimensão métrica na latitude mais alta do círculo ainda cobre o raio, dá a volta no antimeridiano e cai em cobertura de região quando o círculo contém o polo; `L` definido no parágrafo do anel; teste no checklist. Modelado contra força bruta em 0°, −33°, 45°, 60°, 70°, 80° e perto dos polos: o antigo perde itens a partir de 45° e em todo o antimeridiano, o novo não perde nenhum.

### A12 · alta · [verificável] · `08-consultas-de-proximidade-e-vizinhos-mais-proximos.md` › Exemplo agnóstico, bloco 2 (`proximos`)
- **Problema:** o cursor do exemplo perde itens e quebra em três casos:
  1. **Empate de distância.** A fila ordena por `(dist, tipo)`; a regra 3 e o cursor usam `(dist, id)`. Dois objetos na mesma distância (duas lojas no mesmo edifício, geocodificadas no mesmo ponto: caso comum) saem da fila em ordem arbitrária. Se saem `id=5` e depois `id=3` e a página fecha no 5, o cursor é `(d, 5)`; na página seguinte `(d, 3) <= (d, 5)` é verdadeiro e o 3 é pulado sem nunca ter sido entregue.
  2. **Página sem achados.** `proximoCursor = (achados.ultimo.dist, achados.ultimo.id)` com `achados` vazio (filtro seletivo e `maxVisitas` atingido, ou fim dos dados) é acesso a nulo; e `achados.add(elem)` não guarda `dist`. Quando `truncado` é verdadeiro e nada foi achado, o cliente não recebe cursor para continuar de onde a visita parou e repete a mesma página para sempre.
  3. **Custo.** Cada página refaz a travessia desde a raiz e conta em `visitas` os objetos pulados pelo cursor (`visitas += 1` vem antes do teste do cursor). A página n custa como n páginas, o que a regra 4 atribui ao offset ("custa O(offset)"), e em página funda `maxVisitas` estoura antes de chegar ao cursor.
- **Consequência:** item omitido em lista paginada por distância, laço infinito de "carregar mais" e latência crescente por página: os três sintomas que o tópico diz que o cursor elimina.
- **Correção:** 
  ```
  fila.add(chave=(d, tipoObjeto, elem.id), elem)          # id entra no desempate; região usa id = -inf
  ...
  se tipo == regiao:
      se cursor e maiorDistancia(centro, elem.caixa) < cursor.dist: continua   # tudo ali já foi entregue
      ...
  senão:                                                  # objeto com distância exata
      se cursor e (dist, elem.id) <= (cursor.dist, cursor.id): continua        # não conta visita
      visitas += 1
      ultimoVisto = (dist, elem.id)
      se filtro(elem): achados.add((dist, elem))
  proximoCursor = ultimoVisto se (truncado ou len(achados) == k) senão nulo    # nulo = fim
  ```
  Se a regra 3 (distância arredondada) for adotada, a chave da fila e a do cursor devem usar a mesma distância arredondada, e a chave de região o limite inferior arredondado para baixo.
- **Fonte:** não se aplica (execução do pseudocódigo com dois objetos à mesma distância e com `achados` vazio).
- **Destino:** aplicado: identificador entra na chave da fila, com a mesma distância arredondada da chave do cursor; o cursor é o último item visitado e nulo no fim; região inteira anterior ao cursor é podada e item pulado não conta visita; regra 4 e checklist ajustados. Modelado com empates e páginas vazias: o antigo quebra na página vazia e perde itens só por empate; o novo iguala a força bruta em 60 de 60 casos.

### A13 · média · [verificável] · `08-consultas-de-proximidade-e-vizinhos-mais-proximos.md` › Exemplo agnóstico, bloco 4 (`maisPertoPorDeslocamento`)
- **Problema:** `se len(reais) == k e limiteInferiorTempo >= reais.maiorTempo(): para`, mas `reais` recebe todo candidato avaliado e passa de k. O teste só pode ser verdadeiro na iteração em que `len(reais)` é exatamente k; da (k+1)-ésima em diante `len(reais) == k` é falso e a parada nunca mais dispara. Além disso, `maiorTempo()` de uma lista com mais de k itens não é o k-ésimo menor. E quando o laço esgota os m candidatos sem a parada disparar, a função devolve os k melhores entre m sem dizer que o resultado não está provado (pode haver candidato além de m com tempo menor).
- **Consequência:** a poda que a regra 12 promete ("o limite inferior geométrico dispensa a maioria dos cálculos") só funciona por acaso; o serviço paga m chamadas de rota por consulta. E o chamador não distingue resposta exata de aproximada.
- **Correção:** manter `reais` como heap dos k menores tempos: `se reais.cheio() e limiteInferiorTempo >= reais.maior(): provado = verdadeiro; para`; `reais.add(...)` descarta o pior quando passa de k; retornar `(reais, provado)`. Dizer que `vMax` é a maior velocidade de qualquer aresta do perfil (inclui via expressa e balsa), senão o limite não é inferior.
- **Fonte:** não se aplica (execução do pseudocódigo com k = 2, m = 5).
- **Destino:** aplicado: heap dos k menores tempos, parada testada a cada candidato e retorno de `provado`; `vMax` definido como a maior velocidade de qualquer aresta do perfil.

### A14 · alta · [verificável] · `09-cercas-geograficas.md` › Exemplo agnóstico (`processar`)
- **Problema:** seguindo o pseudocódigo passo a passo, quatro defeitos fazem a rotina perder ou inventar eventos:
  1. **Entrada nunca confirmada (atalho × debounce).** Objeto `FORA` entra na cerca; a 1ª amostra dentro cai em célula interior `c1`: `par.candidato = DENTRO`, `candidato_desde_ts = ts`. A 2ª amostra cai na mesma `c1`: `c == s.ultima_celula e nao tem_fronteira(c)` → `gravar(ts); retornar`. O laço dos pares não roda mais enquanto o objeto ficar em `c1`; `tempo_dentro` nunca é conferido e a entrada (e a permanência) nunca é emitida. É o caso mais comum: veículo que chega e estaciona. O mesmo vale se o aparelho deixa de enviar posição quando parado (o que o 19 recomenda): não há amostra seguinte para confirmar.
  2. **Zona morta não implementada.** O comentário diz "entre os dois: mantém o estado atual", mas o laço faz `alvo = (cerca em dentro_agora) ? DENTRO : FORA`. Ponto na zona morta não está em `dentro_agora`, vira `alvo = FORA` e abre candidato de saída: a histerese espacial que a regra 6 exige não existe no código; sobra só o debounce temporal.
  3. **Lacuna apaga o estado e engole a saída.** `se lacuna: marcar_todos_pares(objeto, DESCONHECIDO)`; em seguida o laço percorre `dentro_agora ∪ cercas_com_estado_dentro(objeto)`, mas nenhum par está mais `DENTRO`. A cerca em que o objeto estava antes da lacuna e não está mais fica `DESCONHECIDO` para sempre: nenhuma saída (nem inferida) é emitida, e o consumidor continua achando que o objeto está dentro, o "estado órfão" da regra 19. Além disso `inferido = lacuna` só é lido no ramo de confirmação, que nunca é alcançado na amostra da lacuna (o par está `DESCONHECIDO` e vai para `aplicar_politica_inicial`): a marca "inferido" da regra 15 nunca sai verdadeira.
  4. **Dado ausente.** Na primeira posição de um objeto `ler(estado_objeto, objeto)` não existe e `s.ultimo_ts` é acesso a nulo. Com `exatidao` nula (a tabela de Decisões prevê "exatidão ausente": margem fixa), `exatidao > teto_exatidao` e `piso + k × exatidao` não têm valor definido. E as margens são `piso + k × exatidão` no exemplo e `max(piso, k × exatidão)` na regra 7.
- **Consequência:** entrada e permanência perdidas para objeto que para dentro da cerca; saída perdida após perda de sinal; oscilação na borda sem a histerese prometida. São os três eventos que o tópico existe para garantir.
- **Correção:** 
  ```text
  se s é nulo: s = estado_inicial(objeto)                       -- 1a posição: tudo DESCONHECIDO
  ex = exatidao se presente senão EXATIDAO_PADRAO_DA_FONTE       -- margem fixa conservadora
  ...
  anteriores = pares_com_estado(objeto, DENTRO)                  -- guardar ANTES de marcar DESCONHECIDO
  ...
  -- atalho só quando nada está pendente e a célula está longe de toda borda
  se c == s.ultima_celula e nao lacuna e nao tem_fronteira_a_menos_de(c, margem_maxima)
     e nao existe_candidato_pendente(objeto) e nao existe_permanencia_pendente(objeto):
      gravar(ts); retornar
  ...
  classe = classificar_com_margens(p, ex, cerca)                 -- DENTRO | FORA | ZONA_MORTA
  se classe == ZONA_MORTA: alvo = par.estado (se DESCONHECIDO, permanece) senão alvo = classe
  ...
  se lacuna e cerca em anteriores e alvo == FORA:
      emitir(saida, inferido = verdadeiro, ts_transicao = desconhecido entre s.ultimo_ts e ts, chave idempotente)
  ```
  E acrescentar um temporizador por par com candidato ou permanência pendente (`ao vencer candidato_desde_ts + tempo_para(alvo): confirmar com a última posição se ela ainda vale`), processado na mesma partição do objeto, para que a confirmação não dependa de chegar outra amostra. Unificar a fórmula da margem com a regra 7.
- **Fonte:** não se aplica (execução do pseudocódigo: objeto que entra e para; objeto que some por mais de `lacuna_max` e volta fora).
- **Destino:** aplicado: `processar` reescrito (atalho só sem pendência e longe de toda margem, zona morta mantém o estado, estado anterior à lacuna preservado para emitir transição inferida, temporizador por candidato, primeira posição e exatidão nula tratadas, margem `max(piso, k × exatidão)` como na regra 7); regras 9 e 11 e checklist ajustados. Modelado em sete cenários: o antigo não emite entrada de quem para nem saída após lacuna e quebra na primeira posição; o novo emite um evento correto em cada caso.

### A15 · média · [verificável] · `09-cercas-geograficas.md` › Exemplo agnóstico (`publicar_versao`) × regras 12 e 13
- **Problema:** `publicar_versao` percorre `objetos_dentro(...)` e chama `emitir(saida, objeto, cerca_id, v, motivo)` de fora da partição do objeto, sem chave idempotente e sem gravar o novo `estado_par`. (a) Concorrência: enquanto ela roda, `processar` do mesmo objeto, em outro trabalhador, lê e grava o mesmo par; a regra 12 ("o estado de um objeto fica em um único trabalhador sem lock distribuído") é violada pelo próprio exemplo, e o resultado é saída dupla (sintética + a de `processar`) ou estado `DENTRO` numa versão que não existe mais. (b) Repetição: se a publicação falha no meio e é refeita, as saídas sintéticas saem de novo, sem a chave `(objeto, cerca, seq)` da regra 13. (c) A decisão usa `ultima_posicao(objeto)` com `cobre` cru, sem margem nem teto de exatidão nem idade da posição. (d) `estado_par` tem `versao` na chave, mas `ler(estado_par, objeto, cerca)` em `processar` não diz qual versão lê depois da troca.
- **Consequência:** evento duplicado ou estado divergente justamente na edição de zona de cobrança, onde a tabela de Decisões manda "preferir sintética com motivo registrado".
- **Correção:** `publicar_versao` só troca o índice e publica, **na partição de cada objeto afetado**, um comando `cerca_alterada(cerca_id, v_antiga, v_nova, politica)`; `processar` trata o comando na ordem da partição: reavalia com a última posição válida (ou marca `DESCONHECIDO` se ela for velha), emite com `chave = (objeto, cerca_id, seq + 1)` e grava o par na versão nova. Dizer que o par é lido por `(objeto, cerca_id)` e carrega a versão avaliada como atributo.
- **Fonte:** não se aplica (execução concorrente do pseudocódigo); coerente com `../mensageria-e-processamento-assincrono/` (ordem por chave de partição, consumidor idempotente).
- **Destino:** aplicado: `publicar_versao` só troca o índice e publica comando na partição do objeto; a emissão usa a mesma sequência e chave idempotente, com margens e idade da posição; `versao` virou atributo do par; regra 19 ajustada.

### A16 · média · [julgamento] · `09-cercas-geograficas.md` › Regras 7, 8 e 25
- **Problema:** a margem de entrada cresce com a exatidão informada (`k × exatidão`) e o teto de exatidão aceita amostra "maior que o raio da cerca" só acima do raio. Para cerca de raio 100 m, amostra com exatidão de 80 m e k = 1, a entrada exige estar ≥ 80 m para dentro da borda: só o disco central de 20 m de raio conta. Para cerca cujo raio inscrito é menor que a margem, a entrada é geometricamente impossível e nenhuma regra avisa. A regra 25 ("evitar raio menor que a incerteza típica") não cobre: aqui o raio é maior que a incerteza e mesmo assim a entrada quase nunca ocorre.
- **Consequência:** cerca pequena ou estreita (corredor, doca, portaria) que nunca dispara em ambiente de exatidão ruim, sem erro nem métrica.
- **Correção:** acrescentar regra: "**DEVE** limitar a margem de entrada a uma fração do raio inscrito da cerca (por exemplo, ≤ 1/3) e, se a exatidão da amostra exigir margem maior que esse limite, tratar a amostra como inconclusiva para aquela cerca (estado mantido, contador de inconclusivas exposto como métrica)". No cadastro, rejeitar ou avisar cerca cujo raio inscrito é menor que 3 × a exatidão típica da fonte.
- **Fonte:** não se aplica (conta sobre as regras do tópico).
- **Destino:** aplicado: regras 7 e 25 e o exemplo limitam a margem de entrada a uma fração do raio inscrito e tratam a amostra pior como inconclusiva, com métrica e aviso no cadastro (sem regra nova, para não renumerar).

### A17 · média · [verificável] · `10-juncoes-espaciais-e-particionamento-espacial.md` › Exemplo agnóstico (blocos 1, partição adaptativa e 3)
- **Problema:** (a) O bloco 1 refina com `contem(a.geom, p)`: pelo 05 (regra 3) e pela regra 5 do próprio 10, ponto exatamente na divisa de duas áreas de um mapa de cobertura não é "contido" por nenhuma e sai `SEM_AREA`; `escolher_deterministico` nunca chega a ser chamado para ele. (b) Na eliminação de duplicata, `se ref ∈ t.limites` não diz que os limites da partição são semiabertos; com limites fechados o ponto de referência sobre a linha de corte pertence a duas partições (par emitido duas vezes) e com abertos, a nenhuma (par perdido). (c) No bloco 3, `se registro.posicao mudou além de tolerância` compara com a posição anterior: uma sequência de deslocamentos pequenos, cada um abaixo da tolerância, atravessa a divisa sem nunca disparar a resolução. (d) `ao publicar novo conjunto de áreas: para cada registro com versao_regioes < nova.versao: recalcular(registro)` roda em paralelo com `ao gravar(registro)`: o lote lê a posição antiga, o usuário grava posição e região novas, o lote grava por cima a região da posição antiga com a versão nova, e o registro nunca mais é revisto (atualização perdida).
- **Consequência:** ponto sem área ou em duas áreas, par duplicado ou perdido, e região gravada errada com carimbo de versão atual: os quatro defeitos que o checklist do tópico manda testar.
- **Correção:** (a) `cobre(a.geom, p)` no refinamento, seguido de `escolher_deterministico`; (b) "partições com limites semiabertos [mín, máx), a última fechada"; (c) comparar com `registro.posicao_na_ultima_resolucao`; (d) `recalcular` com escrita condicional (`... ONDE versao_do_registro = lida`, repetir se falhar), conforme `../concorrencia-e-estado/`.
- **Fonte:** não se aplica (execução do pseudocódigo); (b) é a condição do método do ponto de referência em https://www.cs.umd.edu/users/hjs/pubs/jacoxtods07.pdf (não reaberto nesta revisão).
- **Destino:** aplicado: `cobre` no refinamento (blocos 1 e 2), partições semiabertas, comparação com a posição da última resolução e recálculo com escrita condicional.

### A18 · baixa · [verificável] · `11-modelagem-e-normalizacao-de-enderecos.md` › Exemplo agnóstico (`comparar`)
- **Problema:** `se diferem em pais ou localidade: retornar DIFERENTE` vem antes da similaridade aproximada e não diz que a comparação é sobre a forma normalizada nem o que fazer com componente ausente: "S. Paulo" × "São Paulo", ou localidade vazia em um dos lados (importação de planilha), dá `DIFERENTE` definitivo. O mesmo em `se diferem em numero_edificacao ou complemento: retornar DIFERENTE_OU_INCERTO`, que além disso é uma quarta saída, fora das três da regra 8.
- **Consequência:** duplicatas não detectadas justamente nos cadastros sujos que a deduplicação existe para tratar.
- **Correção:** comparar componentes normalizados; ausente em um dos lados = "não decide" (segue para o escore); número diferente (ambos presentes) → `DIFERENTE`; complemento diferente → `INCERTO` para endereço, `DIFERENTE` para local.
- **Fonte:** não se aplica (execução do pseudocódigo).
- **Destino:** aplicado: comparação sobre a forma normalizada, componente ausente não decide e as saídas voltaram a ser três.

### A19 · baixa · [verificável] · `13-dados-geograficos-de-referencia.md` › Exemplo agnóstico (`atualizar_base`)
- **Problema:** (a) os identificadores externos são encerrados e abertos (`lugar_id_externo: encerrar(antigo); abrir(novo)`) **antes** de `promover_atomicamente(v_nova)`: se a promoção falhar ou for revertida, os vínculos já apontam para a versão que não está ativa. (b) Pares com confiança abaixo do limiar não entram em nenhum ramo: não são migrados nem marcados para revisão (só "remoção sem par" é marcada), e a promoção segue; viram os órfãos que a regra 12 proíbe. (c) Queda entre `promover_atomicamente` e `enfileirar_reprocessamento` deixa os resultados afetados sem reprocessar e sem registro de que faltou.
- **Consequência:** vínculo incoerente após reversão e resultado derivado obsoleto sem rastro.
- **Correção:** gravar a migração de identificadores com `versao_id = v_nova` e torná-la visível na mesma troca atômica; tratar "par com confiança < limiar" como "remoção sem par" (revisão); derivar a fila de reprocessamento de uma consulta repetível (`resolucao onde versao_id < versao_ativa e lugar_id em delta(v)`), executada por tarefa idempotente, em vez de enfileirar uma única vez.
- **Fonte:** não se aplica (execução do pseudocódigo com falha entre passos).
- **Destino:** aplicado: vínculos gravados na versão nova e promovidos na mesma transação, par de confiança baixa vai para revisão, reprocessamento por consulta repetível.

### A20 · alta · [verificável] · `14-grafos-viarios-e-calculo-de-rotas.md` › Regra 15, Antipadrões e Exemplo agnóstico (`rota`)
- **Problema:** três trechos do tópico dão respostas incompatíveis para restrição de veículo por requisição (altura, peso, carga perigosa): a regra 15 manda "resolver o caso 'pesos por requisição' por **filtros pós-consulta** e rota de fallback sem aceleração"; o antipadrão manda o contrário ("Restrições de caminhão […] aplicadas por filtro depois da rota → **Filtro de acesso por aresta durante a busca**"); e o exemplo chama `busca_acelerada(estrutura, …, filtro_aresta = aresta_aceita(restrições_veículo))` sobre uma estrutura pré-processada. Em hierarquia de contração (a aceleração que a regra 12 recomenda como padrão) filtrar aresta na consulta é incorreto: o atalho (u,w) foi criado sobre o caminho u→v→w sem saber da restrição e não carrega os atributos das arestas que resume; o filtro aceita o atalho e a rota desfeita passa pela aresta proibida. E, mesmo que o filtro fosse aplicado ao desfazer atalhos, a busca não teria alternativa a oferecer, porque a busca de testemunha descartou os caminhos que só são ótimos com a restrição.
- **Consequência:** caminhão roteado por viaduto baixo ou ponte com limite de peso, sem erro: defeito de segurança. Ou, lendo só a regra 15, restrição verificada depois e rota simplesmente recusada sem alternativa.
- **Correção:** uma regra só, coerente nos três lugares: "Restrição de acesso por requisição **DEVE** ser aplicada durante a busca, e só em técnica que a suporta: (a) busca sem aceleração; (b) A* com marcos (remover aresta só aumenta custo, o potencial continua viável); (c) partição customizável com uma customização por classe de veículo; (d) hierarquia de contração construída por classe de restrição (um perfil por classe). **NÃO** filtrar arestas na consulta de hierarquia de contração construída sem a restrição. Verificação pós-consulta serve só como rede de segurança: se a rota acelerada violar a restrição, recalcular por (a) ou (b)." No exemplo, trocar `busca_acelerada(..., filtro_aresta=...)` por seleção da estrutura pela classe do veículo, com fallback para busca com marcos e filtro.
- **Fonte:** contradição interna e execução do exemplo; https://arxiv.org/pdf/1504.05140 (levantamento citado pelo tópico, texto aberto): restrição de altura ou peso em hierarquia de contração aparece como **extensão** do método ("one can extend CH to handle flexible arc restrictions"), não como filtro na consulta da hierarquia comum. Uma quinta opção válida para a Correção é essa extensão (atalhos que guardam o limiar de restrição). Ver Conferência factual, linha 19.
- **Destino:** aplicado: resposta única em Conceitos, regra 15, Decisões, checklist, antipadrões e exemplo: restrição durante a busca, em perfil pré-processado por classe, métrica customizada por classe ou busca sem aceleração; nunca filtro sobre atalho nem conferência só depois. Fonte reaberta: https://arxiv.org/pdf/1504.05140, seção 2.7.5 (adaptar o pré-processamento ou atualizar a métrica por tipo de veículo). A* com marcos ficou só para preferência leve.

### A21 · média · [verificável] · `14-grafos-viarios-e-calculo-de-rotas.md` › Conceitos › Geometria da rota; regra 17; Exemplo (`codificar`)
- **Problema:** o texto e o pseudocódigo da polilinha codificada dizem "para cada componente x em d" sem dizer a ordem dos componentes. O formato citado nas Referências codifica **latitude primeiro, depois longitude**, o oposto da ordem que o Atlas fixa como regra-núcleo ("longitude primeiro nos formatos de intercâmbio", INDICE regra 2; 02 regra 6; 03 regra 7). A regra 17 manda pôr no contrato só a precisão.
- **Consequência:** quem implementa `codificar` seguindo a convenção do Atlas (lon, lat) gera polilinha que todo decodificador padrão lê espelhada; é o "defeito espacial mais frequente" (01, regra 4) reintroduzido pelo exemplo.
- **Correção:** em Conceitos e no comentário de `codificar`: "ordem dos componentes no formato de polilinha codificada: latitude, longitude (exceção à regra de longitude primeiro; declarar no contrato junto com a precisão)". Na regra 17: "precisão **e ordem dos eixos** explícitas".
- **Fonte:** https://developers.google.com/maps/documentation/utilities/polylinealgorithm (ver Conferência factual).
- **Destino:** aplicado: ordem latitude, longitude declarada em Conceitos, regra 17, checklist, antipadrão e exemplo; confirmada no exemplo da página do formato (reaberta: 38,5 antes de −120,2).

### A22 · média · [verificável] · `15-tempo-de-deslocamento-matrizes-e-isocronas.md` › Regra 14 e Exemplo agnóstico (`matriz_despacho`)
- **Problema:** (a) Regra 14: "cachear o custo por par de células […] o erro de discretização é limitado pelo tamanho da célula". Em tempo por rede isso é falso: dois pontos da mesma célula em margens opostas de um rio, em lados opostos de uma via expressa ou em sentidos opostos de uma mão única têm tempos que diferem por minutos, não pelo tempo de atravessar a célula. A nota do próprio tópico sobre barreiras diz isso para o pré-filtro, mas não para o cache. (b) No exemplo, o acerto de cache é lido (`t_base = cache[chave]`) e nunca usado: o laço final faz `t_percurso = tempos[e][d]` para todo par, e os pares que vieram do cache não estão em `tempos` (só os pendentes foram calculados), caindo em `se t_percurso é ausente: resultado = AUSENTE`. Par com cache quente vira "sem rota". (c) A chave `(celula(e), celula(d), faixa_horaria(m))` não leva versão do grafo nem do perfil, que a regra 2 manda carimbar; e `cache.grava(chave, …)` usa `chave` fora do laço em que foi definida.
- **Consequência:** o despacho descarta exatamente os candidatos mais frequentes (os que estão em cache) como inalcançáveis; e o cache por célula devolve ETA de quem está do outro lado do rio.
- **Correção:** regra 14: "…o erro só é limitado pelo tamanho da célula quando a célula não é cortada por barreira nem contém vias de sentido único relevantes; meça o erro do cache contra cálculo exato por célula e exclua do cache (ou afine) as células em que ele passa do limite; a decisão final usa cálculo exato (ver Decisões)". No exemplo: guardar `t_base` em `resultado_parcial[(e,d)]`, calcular a matriz só para os pendentes, e no laço final `t_percurso = resultado_parcial[(e,d)] ou tempos[e][d]`; chave com `versao_grafo` e `versao_perfil`.
- **Fonte:** não se aplica (execução do pseudocódigo com um par em cache; contraexemplo geométrico).
- **Destino:** aplicado: regra 14 com o limite do cache (barreira e mão única) e exemplo refeito: acerto de cache entra no resultado, só pendentes vão à matriz, chave com versões do grafo e do perfil.

### A23 · média · [verificável] · `16-roteirizacao-e-alocacao-espacial.md` › Exemplo agnóstico (`rodada`)
- **Problema:** (a) `cand = k_mais_próximos(t.local, recursos, k = K, …)` vem **antes** de `filtrar(cand, elegibilidade(t))`: se os K recursos mais próximos não têm a habilidade exigida, a tarefa fica sem candidato embora exista recurso elegível um pouco mais longe. É o defeito que o checklist do próprio tópico manda revisar ("filtros não eliminam o único recurso viável de uma tarefa"). (b) `se verificar(rota_nova) falha: rota_nova = rota_atual // fallback viável`: `rota_atual = congelado[r] + atribuição[r]` é a rota antiga com as tarefas novas anexadas e nunca foi verificada; não há garantia de que caiba em capacidade ou janela, e a atribuição que causou a falha não é desfeita. (c) A rodada lê `tarefas_pendentes` e `recursos_elegíveis`, calcula por até `LT` e publica sem conferir se o estado mudou: tarefa cancelada, recurso que ficou indisponível ou tarefa já atribuída por outra rodada (regiões resolvidas em paralelo, recurso de borda nas duas) são publicados assim mesmo.
- **Consequência:** tarefa "sem recurso" com recurso disponível; rota inviável publicada pelo ramo de fallback; tarefa atribuída duas vezes ou recurso com duas tarefas incompatíveis.
- **Correção:** (a) filtrar elegibilidade dentro da consulta de vizinhos (`k_mais_próximos(…, onde = elegível(t))`); (b) fallback = rota anterior sem as tarefas novas (`congelado[r]` e o que já estava planejado), devolvendo as tarefas novas ao buffer; (c) publicar cada atribuição com escrita condicional (`tarefa.estado == PENDENTE e versão do recurso == lida`), e devolver ao buffer o que falhar; em decomposição por zona, cada recurso pertence a uma só rodada por época.
- **Fonte:** não se aplica (execução do pseudocódigo, com falha e concorrência).
- **Destino:** aplicado: elegibilidade dentro da busca, retorno à rota vigente sem as tarefas novas e publicação condicional por recurso.

### A24 · alta · [verificável] · `17-fontes-de-posicao-e-exatidao.md` › Regras 3 e 4, Antipadrões, Exemplo (`validar`) × `19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md` regras 9, 14, 15, 17 e 18
- **Problema:** os dois tópicos dão contratos incompatíveis para ordem e tempo da leitura. O 17 manda ordenar pelo relógio monotônico do dispositivo (regra 4), descartar leitura "mais antiga que a leitura anterior" (regra 3; antipadrão "descartar pontos fora de ordem") e implementa isso no servidor: `se anterior existe e l.t_mono_ms <= anterior.t_mono_ms: retornar REJEITAR("fora_de_ordem")`. O 19 manda aceitar leitura atrasada no histórico (regra 18), ordenar por `(sessão, seq)` e usar tempo de medição do fix (regras 9, 15, 17). Além da contradição, o `validar` do 17 quebra em dois casos reais: (1) relógio monotônico conta desde a inicialização do aparelho; depois de um reinício `t_mono_ms` volta para perto de zero e **toda** leitura é rejeitada como fora de ordem até o tempo ligado ultrapassar o valor anterior (horas ou dias); (2) lote reenviado depois de túnel chega com `t_mono` menor que o da última leitura ao vivo e é descartado, apagando o trecho que o 19 manda preservar. E `estimativa_servidor(l.t_mono_ms)` não é definível sem uma âncora (par relógio monotônico × relógio do servidor) que o contrato `Leitura` não carrega.
- **Consequência:** dispositivo "mudo" após reiniciar e trajetória com buraco após túnel, pelos dois caminhos que o 19 foi escrito para cobrir; times que seguirem um tópico e o outro gravam campos diferentes (`t_mono_ms` × `t_medicao`/`seq`).
- **Correção:** um contrato só, o do 19: `(dispositivo, sessão, seq, t_medicao, t_recebido)`, com sessão nova a cada inicialização. No 17: regra 3 passa a "leitura mais antiga que a anterior **não atualiza o estado atual nem o filtro em tempo real**, mas é aceita no histórico (ver 19, regra 18)"; regra 4 passa a "usar relógio monotônico **dentro de uma sessão** para intervalo e idade; a ordem entre leituras vem de `(sessão, seq)`; relógio monotônico reinicia com o aparelho"; `validar` compara `seq` na mesma sessão e, em sessão diferente, aceita; idade = `t_recebido − t_medicao` corrigido pelo desvio estimado (19, regra 16).
- **Fonte:** https://developer.android.com/reference/android/location/Location (tempo decorrido desde a inicialização; ver Conferência factual).
- **Destino:** aplicado: contrato único `(sessão, seq)` + `t_medicao` + `t_medicao_corr` + `t_recebido` em 17 (regras 1, 3 e 4, checklist, antipadrões, `Leitura`, `validar`, `atualizar`), 19 (regras 9, 14, 16, 17, Decisões, exemplo) e 09 (regra 11). Sessão é contador crescente, igual à época de `dominios-especializados/03`, regra 65; por isso a ordem entre sessões não usa o relógio. Fonte reaberta: https://developer.android.com/reference/android/location/Location ("since system boot"). Modelado: após reinício o antigo rejeita 200 de 200 leituras, o novo nenhuma, e o lote atrasado fica no histórico.

### A25 · baixa · [verificável] · `17-fontes-de-posicao-e-exatidao.md` › Conceitos › Raio de exatidão; Exemplo (`atualizar`)
- **Problema:** três números não fecham entre si. (a) Para erro gaussiano bidimensional isotrópico com desvio σ por eixo, o raio que contém 68% é 1,51σ e o que contém 95% é 2,45σ; a razão entre os dois é **1,62**, não "aproximadamente 2" (2× o raio de 68% contém 98,9%). O texto apresenta "2 vezes" como aproximação conservadora, o que é verdade, mas quem dimensiona limiar por ele superestima em 23%. (b) O exemplo usa `R = matriz_diagonal(raio_m², raio_m²)`: trata o raio de 68% como desvio por eixo; o valor coerente com a definição é `(raio_m / 1,51)²`, e o usado infla a covariância 2,3×. (c) `LIMIAR_MAHALANOBIS = 3.0 # ~99,7% de inovação normal em 1 eixo`: a inovação do exemplo tem dois eixos; `d2 ≤ 9` com dois graus de liberdade cobre 98,9%, não 99,7%.
- **Consequência:** filtro mais lento para seguir a medição do que o projetado e taxa de rejeição de leitura boa cerca de 4× a comentada (1,1% contra 0,3%).
- **Correção:** "o raio de 95% é cerca de 1,6 vez o de 68% (2,45σ contra 1,51σ)"; no exemplo, `sigma_eixo = l.raio_m / 1.51; R = diag(sigma_eixo², sigma_eixo²)`; comentário do limiar: "d² ≤ 9 cobre 98,9% com 2 eixos; para 99,7% use d² ≤ 11,6".
- **Fonte:** não se aplica (conta: P(r ≤ R) = 1 − exp(−R²/2σ²); refeita em Python). A conta vale para a leitura radial do raio ("68% de chance de a posição verdadeira estar dentro do círculo", que é a da plataforma móvel e a que o tópico adota). A especificação de navegadores escreve "1 standard deviation"; se o raio for lido como desvio por eixo, o fator 2 e o `R` do exemplo ficam próximos do correto. O tópico precisa escolher uma leitura e ser coerente com ela.
- **Destino:** aplicado: raio de 95% = 1,6 vez o de 68%; `R` do exemplo com desvio por eixo = raio / 1,51; limiar em d² ≤ 11,6 (99,7% com dois eixos). Contas refeitas.

### A26 · baixa · [verificável] · `18-casamento-de-trajetoria-com-o-mapa.md` › Exemplo agnóstico › Distância defensável
- **Problema:** a fórmula `distancia = (1 − frac_entrada) · comp(aresta_inicial) + Σ comp(arestas internas) + frac_saida · comp(aresta_final)` não cobre o caso em que o trecho começa e termina na mesma aresta (viagem curta, ou trecho entre duas rupturas): com entrada em 0,2 e saída em 0,7 de uma aresta de 1.000 m o resultado é 800 + 700 = 1.500 m; o certo é 500 m.
- **Consequência:** distância cobrada a mais em viagens curtas e em trechos partidos por lacuna, que são muitos quando a regra 7 é seguida.
- **Correção:** acrescentar "se aresta_inicial = aresta_final e não há arestas internas: `distancia = (frac_saida − frac_entrada) · comp(aresta)`".
- **Fonte:** não se aplica (conta).
- **Destino:** aplicado: caso de entrada e saída na mesma aresta.

### A27 · alta · [verificável] · `19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md` › Exemplo agnóstico (borda de ingestão, expiração, entrega)
- **Problema:** rastreando o pseudocódigo: (a) `aceitar = ler(estado, D).atualizar_se(...)` seguido de `estado.gravar(...)` são ler, decidir e gravar em passos separados; dois lotes do mesmo dispositivo em paralelo (reenvio e lote novo) leem o mesmo `atual` e o mais antigo pode gravar por último, que é o "último a chegar vence" que a regra 19 proíbe. A regra 17 pede compare-and-set; o exemplo não o faz. (b) Na primeira leitura do dispositivo e depois de o TTL expirar, `atual` não existe: `atual.sessao`, `atual.seq` e `indice.remover(atual.celula, D)` operam sobre nulo. Pior: sem estado, qualquer lote é "mais novo"; um reenvio atrasado que chega depois da expiração recoloca o objeto no mapa, como presente, numa posição de horas atrás (a regra 14 pede rejeitar "valores velhos além de uma janela", o exemplo só trata o futuro). (c) `publicar(tema_celula(celula_nova), …)` só avisa a célula de destino; o observador inscrito na célula antiga não recebe nada e mantém o marcador ali até o TTL. (d) Na entrega, `pendente[O][obj] = msg` e envio só `se agora − ultimo_envio >= INTERVALO_MIN_EXIBICAO`: não há temporizador que descarregue o pendente e `ultimo_envio` nunca é atualizado; a última atualização antes de o objeto parar de enviar fica retida para sempre, e o observador vê a penúltima posição. (e) `L.t_medicao = L.t_recebido` sobrescreve um relógio com o outro, o que a regra 13 proíbe com "nunca", e achata num único instante todas as leituras de um lote de aparelho com relógio adiantado. (f) `estado.gravar` e `indice.remover/inserir` não são atômicos e a expiração usa `celula_de(D)` de um estado que já expirou.
- **Consequência:** marcador que volta no tempo, objeto fantasma em célula antiga, objeto parado mostrado um passo atrás, e trajetória com tempos colapsados: os sintomas da tabela de antipadrões do próprio tópico, produzidos pelo exemplo.
- **Correção:** (a) e (b) uma operação atômica no armazenamento: `gravar_se(D, nova, condição = ausente OU (mesma sessão E nova.seq > seq) OU (outra sessão E nova.t_medicao > t_medicao))`, precedida de `se t_recebido − t_medicao_corrigido > JANELA_ESTADO: só histórico`; a operação devolve a célula anterior (ou nulo). (c) publicar "saiu" em `tema_celula(celula_antiga)` quando a célula muda e na expiração. (d) ao reter, agendar descarga para `ultimo_envio + INTERVALO_MIN_EXIBICAO`; atualizar `ultimo_envio` ao enviar. (e) manter `t_medicao` original e gravar `t_medicao_corrigido` e `qualidade` em campos próprios, usando o desvio estimado da regra 16. (f) guardar a célula no próprio registro de estado e fazer a expiração por fila de expiração que carrega `(D, célula)`.
- **Fonte:** não se aplica (execução do pseudocódigo com reenvio, expiração e concorrência).
- **Destino:** aplicado: ingestão com gravação condicional atômica (estado e índice), janela de estado não maior que o TTL, aviso de saída na célula antiga e na expiração, descarga agendada do pendente, `t_medicao` nunca sobrescrito. Modelado: lote antigo e novo em paralelo erram o estado em 18 de 20 intercalações no antigo e em nenhuma no novo; reenvio após expirar não ressuscita o objeto; a última atualização retida é entregue.

### A28 · baixa · [verificável] · `19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md` › Referências › Livros
- **Problema:** os dois livros que sustentam a arquitetura do tópico (separação estado/histórico, relógios não confiáveis) são citados por resumos de terceiros em sites pessoais (`study-notes-dge.pages.dev`, `chenxing-cao.gitbook.io`), não pela obra nem por página do autor ou da editora. São resumos de terceiros, sem garantia de fidelidade à obra nem de permanência.
- **Consequência:** referência que não sustenta a afirmação como fonte primária e que tende a sumir.
- **Correção:** citar o livro sem URL de resumo, com a marcação que o Atlas já usa ("não aberto: citado por conhecimento consolidado"), ou apontar para a página oficial da obra.
- **Fonte:** as próprias linhas de Referências do tópico.
- **Destino:** aplicado: URLs de resumos de terceiros removidas das duas referências de livro, que ficam com a marcação de não abertas.

### A29 · média · [verificável] · `20-armazenamento-e-analise-de-trajetorias.md` › Regra 10, Esquema neutro e exemplos × `19-…` regra 17
- **Problema:** (a) o 20 define a idempotência do histórico por "(objeto, instante)" e a chave primária `(bin_tempo, fragmento, objeto_id, instante_medicao)`; o 19 define por `(dispositivo, sessão, seq)` e avisa que o instante de medição não é confiável. Com a chave do 20: duas leituras legítimas com o mesmo carimbo (relógio de 1 s, dois fixes no mesmo segundo) viram uma; a leitura cujo tempo a borda do 19 corrigiu (`t_medicao = t_recebido`) recebe instante diferente a cada reenvio e duplica; e o `bin_tempo` (partição) sai de um relógio de dispositivo que pode estar anos errado. (b) O "esboço de consulta por área e período" lê `amostra` por `curva em células`, mas a tabela `amostra` do esquema não tem coluna de curva nem a tem na chave; a tabela feita para isso no mesmo esquema é `passagem_celula`. (c) Na simplificação sincronizada, `(tempo(p) − tempo(a)) / (tempo(b) − tempo(a))` divide por zero quando o segmento tem um ponto só ou quando primeiro e último têm o mesmo instante, caso que o checklist do tópico manda testar ("trajetória de um único ponto").
- **Consequência:** distância e contagens infladas por duplicata ou amostra perdida por colisão; consulta por área que, seguida ao pé da letra, varre a partição inteira.
- **Correção:** (a) regra 10 e esquema: "chave idempotente = identificador da leitura vindo da ingestão `(objeto, sessão, seq)`; `instante_medicao` (já validado e corrigido na ingestão, ver 19) ordena e define o bin, não identifica"; (b) no esboço, `candidatos = ler(passagem_celula, bin em bins, celula em células)` e depois ler `amostra` só dos objetos achados; (c) em `simplificar`: "se seg tem menos de 3 pontos ou tempo(b) = tempo(a): retorna seg sem repetidos".
- **Fonte:** não se aplica (confronto entre os dois tópicos e execução do pseudocódigo).
- **Destino:** aplicado: identidade por `(objeto, sessão, seq)` na regra 10, esquema, checklist e antipadrão; consulta por área lê `passagem_celula`; simplificação trata segmento curto ou de duração zero.

### A30 · média · [verificável] · `21-tiles-de-mapa-vetoriais-e-raster.md` › Exemplo agnóstico (`obter_bloco`, `ao_alterar`); Conceitos (fórmula)
- **Problema:** (a) o exemplo combina duas estratégias que não fecham: a chave de cache leva `versao_dado` (do conjunto), e a invalidação diz "trabalhador regenera cada bloco sujo e, só depois, incrementa versao_dado do conjunto (ou invalida a chave do bloco), sem expurgo global". Incrementar a versão do conjunto muda a chave de **todos** os blocos (é um expurgo global, só que por chave); e o trabalhador não tem onde gravar o bloco regenerado antes da troca, porque a chave nova ainda não é a servida. (b) Corrida clássica não tratada: uma requisição lê o banco antes da alteração, a alteração invalida a chave, e a requisição grava o resultado antigo no cache com `validade_longa`; o bloco obsoleto fica servido indefinidamente. (c) Em Conceitos, a conversão `col = n·(lon+180)/360` e `linha = n·(1 − asinh(tan(lat))/π)/2` "com truncamento" não diz que a latitude entra em radianos nem que o resultado precisa ser limitado a `[0, n−1]`: `lon = 180` dá `col = n` e latitude além de ±85,0511° dá linha negativa ou ≥ n.
- **Consequência:** ou a pirâmide inteira é regenerada a cada alteração (banco saturado, que o tópico quer evitar), ou blocos antigos ficam presos no cache; endereço de bloco inválido para pontos na borda do mundo.
- **Correção:** (a) versão **por bloco** (ou por célula de zoom baixo) na chave: `chave = (camada, z, col, linha, versao_bloco(z,col,linha), escopo)`; `ao_alterar` incrementa a versão só dos blocos afetados, e o trabalhador pré-aquece a chave nova; (b) gravar no cache condicionado à versão lida no início da requisição (`cache.set_se(versao_bloco ainda == lida)`), ou ler a versão dentro da mesma transação da consulta; (c) "lat em radianos; limitar lat a ±85,0511° e o resultado a [0, n−1]".
- **Fonte:** https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames para (c) (ver Conferência factual); (a) e (b) por execução do pseudocódigo.
- **Destino:** aplicado: versão por bloco incrementada na transação da alteração e lida antes dos dados, no mesmo armazenamento (por isso a gravação condicional sugerida ficou dispensável: bloco velho cai na chave velha); fórmula com radianos e limites.

### A31 · baixa · [verificável] · `22-mapas-interativos-no-cliente.md` › Conceitos › Offline; regra 8
- **Problema:** (a) "O número de tiles cresce com o quadrado da diferença de zoom": cada nível multiplica por 4 o número de tiles da mesma área; o crescimento é exponencial (4^Δz), não quadrático (Δz²). De z10 a z16 são 4.096 vezes mais tiles no último nível, não 36. (b) Regra 8: "limitar casas decimais (6 bastam para centímetros)": seis casas valem cerca de 0,11 m (decímetro), como dizem o 01, o 02, o 20 e o 25 ("cerca de 10 cm").
- **Consequência:** estimativa de pacote offline errada por ordens de grandeza para quem usar a frase como fórmula; pequena incoerência numérica entre tópicos.
- **Correção:** "o número de tiles quadruplica a cada nível de zoom (cresce com 4^Δz)"; "6 casas ≈ 10 cm, além da exatidão de qualquer posição de dispositivo".
- **Fonte:** https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames (4^z por nível) e https://www.rfc-editor.org/rfc/rfc7946 seção 11.2 (ver Conferência factual).
- **Destino:** aplicado: quadruplica a cada nível; 6 casas ≈ 10 cm.

### A32 · baixa · [verificável] · `22-mapas-interativos-no-cliente.md` › Exemplo agnóstico (bloco 4, animação)
- **Problema:** em `ao_receber_posicao`: na primeira posição, `obj.exibida` e `obj.t_servidor_anterior` não existem (duração indefinida, interpolação a partir de nulo); posição que chega fora de ordem (`t_servidor` menor que o anterior) não é descartada e o `clamp` transforma o intervalo negativo em 0,5 s, animando o objeto para trás; `rumo_anterior` e `rumo_alvo` nunca são atribuídos. Em `a_cada_quadro`, o teste de teleporte está fora do laço `para obj`, e `se movimento_reduzido ou aba_oculta: pular_interpolacao` vem depois de a interpolação já ter sido feita.
- **Consequência:** marcador que nasce em posição inválida e que volta no tempo, o sintoma que o 19 (regra 19) manda evitar.
- **Correção:** "se obj.exibida é nulo: exibida = pos, sem animar; se t_servidor <= obj.t_servidor_anterior: descartar"; atribuir `rumo_anterior = rumo exibido` e `rumo_alvo`; mover os dois testes finais para dentro do laço, com o de movimento reduzido antes da interpolação.
- **Fonte:** não se aplica (execução do pseudocódigo com dado ausente e fora de ordem).
- **Destino:** aplicado: primeira posição sem animar, posição atrasada descartada, rumos atribuídos, teleporte e movimento reduzido dentro do laço e antes da interpolação.

### A33 · baixa · [verificável] · `23-agregacao-espacial-para-visualizacao.md` › Exemplo agnóstico (`agregarCelulas`)
- **Problema:** o laço `para cada (c, n) em contagem` só percorre células que receberam ao menos um ponto. Célula com habitantes e zero eventos não entra em `resultado`: no mapa fica igual a "sem dado", e os quantis (`classificar(valoresNaoNulos…)`) são calculados só sobre células com evento, deslocando todas as classes para cima.
- **Consequência:** taxa zero, que é informação (onde o fenômeno não ocorre), some; a legenda de 5 classes descreve só as células com ocorrência.
- **Correção:** iterar sobre as células da área de estudo com denominador válido (`para cada c em celulasComDenominador(area): n = contagem.get(c, 0)`), mantendo `valor = nulo` só para `den < MIN_DENOMINADOR`.
- **Fonte:** não se aplica (execução do pseudocódigo).
- **Destino:** aplicado: laço sobre as células da área de estudo, com contagem zero.

### A34 · alta · [verificável] · `24-privacidade-de-dados-de-localizacao.md` › Regra 13 e Exemplo agnóstico (`publicar_agregado`)
- **Problema:** `contagens = agrupar_contar(eventos, por: (celula, janela))` seguido de `se n < limiar_n: suprimir` aplica o limiar ao número de **eventos**, não ao número de **pessoas distintas**. Uma única pessoa que gera 20 leituras numa célula residencial de madrugada passa por qualquer limiar e a célula é publicada. A regra 13 ("limiar mínimo de contagem") e a tabela de técnicas ("suprimindo abaixo de n") têm a mesma ambiguidade. Também não há teto de contribuição por pessoa, sem o qual nem o ruído calibrado da linha seguinte da tabela de decisões dá garantia por pessoa.
- **Consequência:** o agregado "com limiar" publica a casa de um indivíduo; é o vazamento que a regra existe para impedir, e o tópico é a referência de privacidade do assunto.
- **Correção:** regra 13: "…limiar mínimo de **titulares distintos** por célula e janela (não de eventos), com teto de contribuição por titular (no máximo c eventos ou c células por janela)…". No exemplo: `agrupar(eventos, por: (celula, janela)) -> {n_eventos, n_titulares = contar_distintos(titular)}`; `se n_titulares < limiar_k: suprimir`; antes de agrupar, `limitar_contribuicao(eventos, por titular, c)`.
- **Fonte:** não se aplica (execução do pseudocódigo com um titular e muitos eventos); coerente com `../ciclo-de-vida-dos-dados/12-anonimizacao.md` ("privacidade diferencial por pessoa").
- **Destino:** aplicado: limiar em titulares distintos e teto de contribuição por titular em Conceitos, regras 13 e 14, Decisões, checklist, antipadrões, exemplo e regra-núcleo 19 do INDICE, seguindo `ciclo-de-vida-dos-dados/12`, regras 4 e 11.

### A35 · média · [julgamento] · `24-privacidade-de-dados-de-localizacao.md` › Regras 5 e 6 (lacuna) e `12`, `14`, `15`, `21`, `22`
- **Problema:** o tópico trata bem coleta, proximidade entre usuários e publicação, mas não trata o vazamento mais comum num sistema geoespacial comum: a posição do usuário enviada a **fornecedores** de geocodificação, rota, matriz e mapa. Cada consulta de geocodificação reversa, cada pedido de rota (origem = casa) e cada pedido de tiles (o endereço do bloco revela o que o usuário está olhando, e em zoom alto onde está) entrega posição de pessoa a um terceiro. A regra 6 fala em "permissão explícita antes de compartilhar posição com terceiros", pensada para compartilhamento visível; os tópicos 12, 14, 15 e 22 não tratam disso (o 12 só aponta para o 24 no checklist; busca por fornecedor, terceiro e pessoa nesses arquivos não achou regra de privacidade); o 21 trata dado pessoal em atributo de bloco (regra 21) e o 25 trata o fornecedor só por termos contratuais e custo (regras 17 e 18), nenhum dos dois como destinatário da posição do usuário. Falta também a ligação com `../seguranca-por-design/19-privacidade-por-design.md`: avaliação de impacto quando há localização contínua (regra 24 de lá) e registro de operadores (regra 49 de lá).
- **Consequência:** o agente projeta proximidade com célula e piso de ordenação e, ao mesmo tempo, manda a coordenada exata de cada usuário, com identificador de sessão, ao geocodificador contratado, sem registro de operador nem avaliação.
- **Correção:** acrescentar regra ao 24: "**DEVE** tratar fornecedor de geocodificação, rota, matriz e mapa como operador que recebe posição de pessoa: enviar a menor precisão que a função aceita, sem identificador de usuário estável, por intermédio do servidor quando possível (o fornecedor vê o servidor, não o aparelho), registrar o fornecedor como operador e incluir o fluxo na avaliação de impacto exigida para localização contínua (ver `../seguranca-por-design/19-privacidade-por-design.md`)"; e uma linha de remissão nos tópicos 12, 14, 15 e 21.
- **Fonte:** não se aplica (lacuna; confronto com `seguranca-por-design/19`, regras 24 e 49).
- **Destino:** aplicado: regra 24 nova no fim da lista do 24 (sem renumerar), itens de checklist e antipadrão, remissão em 12, 14, 15 e 21, seguindo `seguranca-por-design/19`, regras 4, 24, 48 e 49.

### A36 · baixa · [verificável] · `25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais.md` › Exemplo › Casos de borda (linha "Latitude alta")
- **Problema:** "lat=70 a 80 … grau de lon ~ 10-40 km". Um grau de longitude vale 111,3·cos φ km: 38 km a 70° e 19 km a 80°. O valor de 10 km só ocorre perto de 85°.
- **Consequência:** caso de teste com valor esperado errado pela metade no extremo inferior.
- **Correção:** "grau de lon ~ 19 a 38 km".
- **Fonte:** não se aplica (conta: 111,3 × cos 70° = 38,1; × cos 80° = 19,3).
- **Destino:** aplicado: 19 a 38 km (contas refeitas).

### A37 · baixa · [verificável] · `20-armazenamento-e-analise-de-trajetorias.md` › Regra 6 × `../componentes-comuns-de-produto/31-busca-geoespacial-e-proximidade.md` regra 12
- **Problema:** o 20 diz "**DEVE** guardar a trajetória bruta (ou comprimida sem perda) por um período definido e derivar as versões simplificadas, não substituir a bruta pela simplificada de imediato"; o tópico de produto diz "**DEVERIA** amostrar ou agregar a posição histórica (por intervalo ou por distância percorrida) antes de persistir trajeto". São instruções opostas para a mesma decisão.
- **Consequência:** a escolha depende de qual tópico o agente abriu primeiro; quem seguir o de produto perde as amostras que o casamento com o mapa e a detecção de paradas do 18 e do 20 exigem.
- **Correção:** no tópico de produto: "…amostrar ou agregar antes de persistir **quando não houver uso que exija a amostra bruta** (cobrança por distância, casamento com o mapa, detecção de paradas, auditoria); havendo, seguir `geoespacial-e-localizacao/20`, regra 6".
- **Fonte:** não se aplica (contradição entre assuntos).
- **Destino:** aplicado; completado em `assuntos/componentes-comuns-de-produto/31-busca-geoespacial-e-proximidade.md`: regra 12 deve dizer "amostrar ou agregar antes de persistir **quando nenhum uso exigir a amostra bruta** (cobrança por distância, casamento com o mapa, detecção de paradas, auditoria); havendo, seguir `geoespacial-e-localizacao/20`, regra 6". A regra 6 do 20 já está correta e não mudou. Fechado também em `componentes-comuns-de-produto/31`, regra 12.

### A38 · baixa · [verificável] · `02-modelos-de-dados-geograficos.md` › Referências (e linha "Colunar analítico" da tabela de formatos)
- **Problema:** o tópico cita "Especificação GeoParquet 1.1" como referência do formato colunar. Em 2026-12-25 o sítio do projeto aponta a especificação v2.0.0 e fala em "native geometry types"; a linha da tabela descreve o modelo da 1.1 (binário bem-conhecido mais metadados, com codificação nativa "opcional").
- **Consequência:** quem gerar arquivo novo pelo texto escolhe a codificação da versão anterior; o conteúdo da 2.0 não foi lido nesta revisão, então o alcance da mudança fica **não confirmado**.
- **Correção:** atualizar a referência para a versão vigente e reler a linha "Colunar analítico" contra ela (o que é padrão e o que é opcional na codificação de geometria; onde ficam caixa envolvente e estatísticas).
- **Fonte:** https://geoparquet.org/ (aberta: "Read the specification for the v2.0.0 release").
- **Destino:** aplicado: linha "Colunar analítico" e referência atualizadas para a 2.0, lida em https://geoparquet.org/releases/v2.0.0/ e no texto da especificação no repositório do formato; a 1.1 fica como versão anterior.

## Conferência factual

Vinte e uma afirmações decisivas, cada uma conferida na URL citada pelo tópico ou na fonte primária. "Não abriu" não vira erro: fica como não confirmado.

| # | Afirmação | Tópico | URL aberta | Resultado |
|---|---|---|---|---|
| 1 | O raio de exatidão da API de geolocalização de navegadores é definido a 68% de confiança | 17 | https://www.w3.org/TR/geolocation/ | sustenta ("68% confidence level in meters (1 standard deviation)") |
| 2 | Na plataforma móvel o raio é o percentil 68; o tempo decorrido conta desde a inicialização; simulada só se rejeita quando essencial | 17 | https://developer.android.com/reference/android/location/Location | sustenta; "since system boot" é o que fundamenta o A24 |
| 3 | Aproximada ≈ 3 km², precisa ≈ 50 m; a precisão do segundo plano segue a do primeiro | 17, 24 | https://developer.android.com/develop/sensors-and-location/location/permissions | sustenta |
| 4 | Cerca no sistema operacional: limite de 100 por aplicativo, raio mínimo de 100 a 150 m, latência de minutos, recadastro após reinício | 09 | https://developer.android.com/develop/sensors-and-location/location/geofencing | sustenta (menos de 2 min em geral, 2 a 3 min com limites de segundo plano, até 6 min parado) |
| 5 | Polilinha codificada: deltas, escala 10^5, blocos de 5 bits | 14, 20 | https://developers.google.com/maps/documentation/utilities/polylinealgorithm | sustenta; a página codifica latitude antes de longitude, o que o tópico não declara (A21) |
| 6 | Subdivisão de polígonos: 9 s, 3,8 s e 1,8 s em 1 milhão de pontos (05); "ganho de 4x" (10) | 05, 10 | https://www.crunchydata.com/blog/postgis-performance-improve-bounding-boxes-with-decompose-and-subdivide | sustenta os dois: os tempos são esses e o próprio texto diz "4 times faster" (a razão 9/1,8 é 5; a incoerência é da fonte, sem achado) |
| 7 | Ordem longitude, latitude; corte no antimeridiano; caixa que cruza o antimeridiano; 6 casas ≈ 10 cm; regra da mão direita | 01, 02, 05, 25 | https://www.rfc-editor.org/rfc/rfc7946 | sustenta; contradiz o "6 bastam para centímetros" do 22 (A31) |
| 8 | 15 meses, 1,5 milhão de pessoas, resolução horária, 4 pontos isolam 95%; decaimento em lei de potência | 24 | https://pmc.ncbi.nlm.nih.gov/articles/PMC3607247 (bloqueada por verificação de navegador); resumo lido em https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:23524645&resultType=core&format=json | sustenta em parte: o resumo confirma esses quatro números e o expoente 1/10; "2 pontos isolam mais da metade", "11 pontos isolam todos" e "9% ao dobrar a granularidade" ficam não confirmados (texto integral não abriu) |
| 9 | Conjunto de anonimato mediano do par casa-trabalho: 1, 21 e 34.980 | 24 | https://crypto.stanford.edu/~pgolle/papers/commute.html | sustenta |
| 10 | Trilateração contra aplicativo real: erro médio ≈ 4,5 m com 50 conjuntos de referência; 3 casas ≈ 110 m; piso de 50 m | 24 | https://research.checkpoint.com/2024/the-illusion-of-privacy-geolocation-risks-in-modern-dating-apps/ | sustenta |
| 11 | Velocidade máxima ÷ taxa de reamostragem ≤ lado da célula ÷ √2 | 20 | https://ris.utwente.nl/ws/files/5406898/ACMGIS02.pdf | sustenta (v_max/ρ ≤ γ/√2, "rule of thumb") |
| 12 | Grade hexagonal: 122 células-base, 12 pentágonos, área média 0,737 km² (res. 8) e 0,105 km² (res. 9) | 07 | https://h3geo.org/docs/core-library/restable/ | sustenta |
| 13 | Grade de quadriláteros esféricos: área por nível e razão máx/mín ≈ 2,1 (nível 12: 3,04 a 6,38 km²; nível 13: média 1,27 km²) | 07 | https://s2geometry.io/resources/s2cell_statistics.html | sustenta |
| 14 | Endereço de bloco: fórmulas, 4^z blocos por nível, corte em 85,0511°, origem superior × inferior | 21 | https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames | sustenta; o 22 descreve o crescimento como "quadrado da diferença de zoom" (A31) e o 21 omite radianos e limites (A30) |
| 15 | Serviço público de geocodificação: 1 requisição por segundo, identificação, cache, sem autocompletar | 25, 12 | https://operations.osmfoundation.org/policies/nominatim/ | sustenta |
| 16 | Alvo mínimo 24×24 px CSS (AA), 44×44 recomendado; contraste 3:1 não textual; movimento por mais de 5 s | 22 | https://www.w3.org/TR/WCAG22/ e https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html | sustenta |
| 17 | Datum oficial sul-americano coincide na prática com o global; legado difere em dezenas de metros | 03 | https://www.ibge.gov.br/geociencias/informacoes-sobre-posicionamento-geodesico/sirgas.html e página do ProGriD: 403 nas duas; PDF da resolução em anda.ibge.gov.br: domínio não resolveu; página do modelo de velocidades continental: 404 | não abriu. O resultado de busca no domínio ibge.gov.br confirma R.PR 1/2005, época 2000,4, transição 2005 a 2015 e ProGriD (A06 pede citar a fonte; os números do deslocamento ficam não confirmados) |
| 18 | Geodésica no elipsoide com erro < 15 nm, área com erro de 0,1 m², 2 a 4 iterações | 04 | https://arxiv.org/pdf/1109.4448 | sustenta ("less than 15 nanometers", "about 0.1 m2", "2 to 4 iterations of Newton's method") |
| 19 | Levantamento de rotas: Dijkstra ≈ 2,2 s; hierarquia de contração 5 min, 0,4 GiB, 0,11 ms, 280 vértices; partição customizável 1 h, 0,9 GiB, 1,65 ms | 14 | https://arxiv.org/pdf/1504.05140 | sustenta (Tabela 1); o mesmo texto trata restrição de altura e peso como extensão da hierarquia, o que apoia o A20 |
| 20 | Placas se movem da ordem de 5 a 10 cm por ano; deslocamento entre datums de zero a centenas de metros | 03 | https://en.wikipedia.org/wiki/Geodetic_datum | sustenta ("50 to 100 mm per year"; "zero to hundreds of meters") |
| 21 | Formato colunar geoespacial na versão 1.1 | 02 | https://geoparquet.org/ | não sustenta como versão vigente: o sítio aponta a especificação v2.0.0 (A38) |

Contas refeitas sem fonte externa (Python ou à mão), com resultado: excesso esférico de 1″ ↔ 197 km² (A07); razão loxodromia/ortodromia 8,67% (A08); raio de 95% = 1,62 × raio de 68% e d² ≤ 9 cobre 98,9% em dois eixos (A25); grau de longitude a 70° e 80° = 38 e 19 km (A36); escala na borda do fuso UTM 1,00097, grau de latitude 110,6 a 111,7 km, casas decimais × metros, áreas de células, 57,6 milhões de pontos por dia, 100 mil escritas por segundo, ruído médio 2/ε ≈ 290 m, exemplo dos 12 contra 8 minutos: conferem.

## Cobertura

Em todos os tópicos o corpo (Conceitos, Regras, Decisões, Checklist, Antipadrões, Exemplo) foi lido por inteiro. Do 13 ao 25 as linhas de Referências foram lidas truncadas (primeiros 230 a 330 caracteres de cada linha: autor, título, URL e início do "embasa").

| Tópico | Lido por inteiro | Achados |
|---|---|---|
| INDICE.md | sim | A03 (regras-núcleo 3 e 19) |
| 01-fundamentos-de-dados-geoespaciais | sim | A01, A02 |
| 02-modelos-de-dados-geograficos | sim | A03, A38 |
| 03-sistemas-de-referencia-de-coordenadas-e-projecoes | sim | A04, A05, A06 |
| 04-distancia-e-geometria-na-esfera-e-no-plano | sim | A07, A08, A09 |
| 05-predicados-e-operacoes-espaciais | sim | sem achados |
| 06-indexacao-espacial-por-arvores | sim | A10 |
| 07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco | sim | A11 |
| 08-consultas-de-proximidade-e-vizinhos-mais-proximos | sim | A12, A13 |
| 09-cercas-geograficas | sim | A14, A15, A16 |
| 10-juncoes-espaciais-e-particionamento-espacial | sim | A17 |
| 11-modelagem-e-normalizacao-de-enderecos | sim | A18 |
| 12-geocodificacao-direta-e-reversa | sim | sem achados (ver A35 para a remissão de privacidade) |
| 13-dados-geograficos-de-referencia | corpo sim; Referências truncadas | A19 |
| 14-grafos-viarios-e-calculo-de-rotas | corpo sim; Referências truncadas | A20, A21 |
| 15-tempo-de-deslocamento-matrizes-e-isocronas | corpo sim; Referências truncadas | A22 |
| 16-roteirizacao-e-alocacao-espacial | corpo sim; Referências não lidas | A23 |
| 17-fontes-de-posicao-e-exatidao | corpo sim; Referências truncadas | A24, A25 |
| 18-casamento-de-trajetoria-com-o-mapa | corpo sim; Referências truncadas | A26 |
| 19-rastreamento-em-tempo-real-e-ingestao-de-posicoes | corpo sim; Referências truncadas | A27, A28 (e A01, A24) |
| 20-armazenamento-e-analise-de-trajetorias | corpo sim; Referências truncadas | A29, A37 |
| 21-tiles-de-mapa-vetoriais-e-raster | corpo sim; Referências truncadas | A30 |
| 22-mapas-interativos-no-cliente | corpo sim; Referências truncadas | A31, A32 |
| 23-agregacao-espacial-para-visualizacao | corpo sim; Referências truncadas | A33 |
| 24-privacidade-de-dados-de-localizacao | corpo sim; Referências truncadas | A34, A35 (e A03) |
| 25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais | corpo sim; Referências truncadas | A36 |

Pastas vizinhas conferidas por busca dirigida (não lidas por inteiro): `seguranca-por-design/19` (A01, A35), `ciclo-de-vida-dos-dados/02` e `12` (coerentes com o 24; apoiam A34), `banco-de-dados/09` (só remete ao tópico de produto), `componentes-comuns-de-produto/31` (A03, A37). `arquitetura-de-clientes/18-performance-mobile` regra 18 (liberar localização e pedir a menor precisão e frequência) é coerente com o 17 e o 19. `dominios-especializados/03-embarcados-e-iot` regras 65 e 66 (deduplicar por dispositivo, época e sequência; aceitar fora de ordem e atrasada; dois tempos, o do dispositivo não confiável; época nova a cada inicialização) coincide com o 19 e fica contra o 17, o que reforça o A24. Em `mensageria-e-processamento-assincrono`, `escalabilidade-e-performance` e `banco-de-dados/18` as ocorrências de "localização" não tratam de posição geográfica (busca por GPS, posição de usuário ou dispositivo e segundo plano: zero linhas); cache e CDN de blocos (21) e fila durável (19, regra 38) **não foram confrontados** regra a regra com essas pastas.

## Temas ausentes do Atlas

Busca em `assuntos/` antes de listar; cada item abaixo tem zero ou uma menção de passagem.

- **Posição enviada a fornecedores de mapa, rota e geocodificação** como compartilhamento de dado pessoal (zero ocorrências dedicadas; ver A35). Cabe no 24.
- **Transporte público e roteamento por horário** (grade de horários, transbordo, formato aberto de horários): uma menção de passagem. O 14 e o 15 só tratam rede viária; cabe um tópico novo ou seção no 14.
- **Posicionamento em interiores e terceira dimensão** (andar, altitude, balizas de curto alcance, endereço vertical em edifício): uma menção. O 17 cita interior só como ambiente em que o satélite falha.
- **Códigos de localização para lugares sem endereço** (códigos abertos derivados de grade): zero ocorrências; relevante no Brasil para área rural e assentamento informal. Cabe no 11.
- **Regra de negócio por jurisdição a partir da posição** (bloqueio ou liberação por país ou estado, imposto por município, fronteira disputada e mapa por jurisdição): uma menção a restrição geográfica, no 17. Cabe no 10 ou em `dominios-especializados`.
- **Fuso horário a partir da coordenada** (polígonos de fuso, borda, mar): duas menções de passagem no assunto, sem regra; `tempo-dinheiro-e-identificadores` trata o fuso, não a resolução por posição.

## Veredito

O assunto é sólido em fatos: das 21 afirmações conferidas, 18 se sustentam por inteiro, uma em parte, uma não abriu e uma está com versão superada (A38); as contas refeitas batem, com quatro desvios pequenos (A07, A08, A25, A36). O problema está nos exemplos: os três defeitos principais são (1) pseudocódigo que falha exatamente nos casos que o próprio tópico manda cobrir, por dado ausente, repetição, expiração e concorrência: cerca que nunca confirma a entrada (A14), ingestão que volta no tempo e deixa fantasma (A27), paginação de vizinhos que perde empates (A12), busca por raio em célula que perde a borda em latitude alta (A11), validação de faixa antes da transformação de sistema (A04); (2) contratos incompatíveis entre tópicos vizinhos para a mesma coisa: ordem e tempo da leitura entre 17, 19 e 20 (A24, A29), arredondar no armazenamento entre 02 e 24 (A03), restrição de veículo dentro do 14 (A20, que é risco de segurança física); (3) privacidade com dois furos de efeito real: limiar de agregado contado em eventos e não em pessoas (A34) e posição entregue a fornecedores sem tratamento (A35), além do rótulo "dado sensível" que contradiz `seguranca-por-design` (A01). De desatualizado só achei a versão do formato colunar citado no 02 (A38); a URL antiga do 11 e do 12 ainda abre. Corrigidos os oito achados de severidade alta, o assunto fica confiável para uso por agente.
