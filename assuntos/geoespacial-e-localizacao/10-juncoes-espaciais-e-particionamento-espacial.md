---
assunto: geoespacial-e-localizacao
topico: juncoes-espaciais-e-particionamento-espacial
resumo: "Como combinar dois conjuntos por relação espacial sem produto cartesiano (filtro e refinamento, índice, varredura de plano, grade), como particionar dados e carga por espaço com densidade assimétrica, e quando gravar a região resolvida na escrita."
quando_ler: "ao atribuir pontos a áreas em volume, ao projetar junção espacial em lote ou distribuída, ao particionar dados ou serviço por geografia, ou ao decidir entre junção na leitura e região pré-resolvida na escrita"
relacionados: [geoespacial-e-localizacao/05-predicados-e-operacoes-espaciais, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, geoespacial-e-localizacao/09-cercas-geograficas, geoespacial-e-localizacao/23-agregacao-espacial-para-visualizacao, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais, banco-de-dados/INDICE, escalabilidade-e-performance, engenharia-de-dados-e-analitica]
---
# Junções espaciais e particionamento espacial

## Conceitos

**Junção espacial** combina dois conjuntos A e B retornando os pares (a, b) que satisfazem um predicado espacial: contido em (ponto em área), interseção, ou distância menor que um limite. Os predicados em si estão em [predicados e operações espaciais](./05-predicados-e-operacoes-espaciais.md). Este tópico trata de **como executar** a junção sem comparar todos os pares (|A| × |B|) e de **como dividir** dados e carga por espaço.

**Filtrar e refinar.** Toda junção espacial séria tem duas etapas:
- **Filtro**: opera sobre aproximações baratas (retângulo envolvente mínimo, ou célula de grade) e produz **pares candidatos**. Pode gerar falsos positivos, nunca falsos negativos.
- **Refinamento**: aplica o predicado exato sobre a geometria completa, só nos candidatos. É a etapa cara (custo cresce com o número de vértices).

Todo desenho de junção é uma escolha de como fazer o filtro barato e quanto trabalho sobra para o refinamento.

**Estratégias de execução do filtro**

| Estratégia | Ideia | Requer |
|---|---|---|
| Laço aninhado | compara todos os pares | nada; só viável com conjuntos minúsculos |
| Laço aninhado com índice | para cada item do lado de varredura, consulta o índice espacial do outro lado | índice em um dos lados (ou construído em memória) |
| Percurso sincronizado de duas árvores | desce dois índices em paralelo, descartando pares de nós que não se tocam | índice nos dois lados |
| Varredura de plano | ordena retângulos por um eixo e mantém um conjunto ativo; só compara retângulos cujos intervalos no eixo se sobrepõem | os dois conjuntos cabem em memória (ou a densidade máxima cabe) |
| Junção por partição em grade | divide o espaço em células/partições, atribui cada objeto às partições que ele toca, junta cada partição isoladamente (em memória, normalmente com varredura de plano) | etapa de partição; trata duplicatas |
| Junção por chave de célula | cada geometria vira um conjunto de identificadores de célula de uma grade hierárquica; a junção é uma equijunção comum por identificador de célula, seguida de refinamento | grade hierárquica; funciona em qualquer motor com equijunção |

**Junção com um lado pequeno e outro enorme** (caso mais comum em produto): áreas (milhares a milhões) × pontos (bilhões). Constrói-se o índice sobre o lado pequeno, replica-se esse lado a cada trabalhador e varre-se o lado grande em fluxo, sem reparticioná-lo. Só quando **ambos** os lados são grandes é preciso particionar os dois por espaço.

**Partição espacial de duas fases.** Para dados distribuídos: (1) amostrar ou contar para decidir as fronteiras das partições; (2) atribuir cada objeto às partições que ele toca; (3) juntar cada par de partições localmente; (4) eliminar resultados duplicados. A fase 1 existe porque a densidade geográfica varia em ordens de grandeza: uma grade uniforme coloca a maior parte dos dados em poucas células.

**Assimetria de densidade.** Dados reais concentram-se em áreas urbanas. Uma célula de tamanho fixo no centro de uma metrópole pode ter 10^4 a 10^6 vezes mais objetos que uma célula rural. Consequências: uma partição estoura memória ou tempo e atrasa o trabalho inteiro (a cauda longa domina o tempo total); no serviço online, uma partição recebe a maior parte do tráfego (célula quente).

**Objeto que cruza fronteira.** Uma geometria que toca N partições entra em N partições (**replicação**). Dois objetos que se interseccionam em uma região coberta por duas partições geram o mesmo par duas vezes. A replicação típica relatada na literatura é de poucos por cento, mas cresce com o número de partições e com o tamanho dos objetos em relação às células.

**Eliminação de duplicata por ponto de referência.** Para cada par candidato, calcula-se um ponto determinístico da região de interseção das duas aproximações (por exemplo, o canto inferior esquerdo). O par só é reportado pela partição que contém esse ponto. Não exige ordenação nem estado global, funciona em fluxo, mas exige guardar a aproximação inteira (sem recorte pela partição).

**Região pré-computada na escrita.** Alternativa à junção na leitura: ao gravar ou atualizar um registro com posição, resolve-se a área que o contém (uma consulta pontual com índice, custo O(log n)) e grava-se o identificador da área no próprio registro. A "junção" vira filtro por igualdade em uma coluna. Troca custo de leitura repetido por custo de escrita único e passa a exigir reprocessamento quando as áreas mudam.

## Regras

1. **DEVE** executar junção espacial em duas etapas, filtro por aproximação e refinamento por geometria exata. Porque: aplicar o predicado exato a todos os pares é proibitivo; o filtro corta de bilhões de pares para poucos candidatos por item.
2. **DEVE** nunca expressar atribuição de pontos a áreas como produto cartesiano filtrado sem um mecanismo de poda (índice espacial, chave de célula ou partição). Porque: o custo é |A| × |B| avaliações do predicado exato.
3. **DEVE** construir o índice sobre o lado menor (ou sobre o lado mais estável) e varrer o lado maior em fluxo. Porque: o índice do lado pequeno cabe em memória em cada trabalhador e evita reparticionar o lado grande.
4. **DEVE** usar coordenadas e unidades consistentes entre os dois lados e entre o predicado e o limite de distância (grau não é metro). Porque: junção por distância com limite na unidade errada devolve resultado silenciosamente errado. Ver [sistemas de referência](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md) e [distância](./04-distancia-e-geometria-na-esfera-e-no-plano.md).
5. **DEVE** definir a regra de pertinência para ponto exatamente na borda (fechado ou aberto) e, quando as áreas formam um mapa de cobertura, garantir que cada ponto caia em exatamente uma área (regra de desempate determinística). Porque: predicados de interseção contam borda compartilhada, e um ponto na divisa de duas áreas casa com ambas ou nenhuma.
6. **DEVE** tratar duplicata de replicação com método explícito (ponto de referência, ou deduplicação por chave do par ao final) sempre que objetos forem replicados em mais de uma partição. Porque: sem isso o resultado tem pares repetidos e agregações (contagens, somas) saem infladas.
7. **DEVE** escolher as fronteiras de partição a partir da distribuição real dos dados (amostragem, contagem por célula fina, ou árvore adaptativa), nunca de uma grade uniforme, quando a densidade varia mais de uma ordem de grandeza. Porque: partições uniformes concentram a carga em poucas células e o tempo total é o da maior.
8. **DEVE** prever repartição recursiva de partições que excedam o limite (memória ou nº de objetos) em vez de assumir distribuição uniforme. Porque: a estimativa inicial do número de partições ignora assimetria e replicação.
9. **DEVE** dividir geometrias grandes e complexas (muitos vértices, retângulo envolvente muito maior que a forma) em pedaços pequenos antes de indexar e juntar, e agrupar o resultado pelo identificador original. Porque: retângulo envolvente largo gera candidatos demais e o predicado exato custa proporcionalmente aos vértices.
10. **DEVE** na junção por chave de célula, separar células **internas** (totalmente dentro da área, aceitação sem refinamento) de células **de borda** (exigem refinamento). Porque: a maioria dos pontos cai em células internas e dispensa o teste exato.
11. **DEVERIA** dimensionar a resolução da grade pelo equilíbrio entre menos refinamento (célula fina) e mais linhas geradas por área e tempo de preparação (célula fina), medindo com dados reais. Porque: células finas demais inflam o número de linhas das áreas grandes e criam assimetria entre trabalhadores.
12. **DEVERIA** gravar a região resolvida no registro na escrita quando a mesma atribuição é consultada muitas vezes, a posição muda raramente e as áreas mudam raramente. Porque: elimina a junção da leitura e permite filtro, agrupamento e particionamento por igualdade.
13. **DEVERIA** gravar junto o **identificador e a versão do conjunto de áreas** usado na resolução. Porque: viabiliza reprocessar apenas registros resolvidos com versão antiga quando as áreas mudam.
14. **DEVERIA** para particionar carga de serviço por geografia, usar células de uma grade hierárquica e agrupar células em fragmentos por **carga medida** (não por área nem por contagem de células), com fragmentos de nível mais fino nas regiões densas. Porque: células vizinhas na curva de preenchimento mantêm localidade, e o balanceamento por carga evita fragmento quente.
15. **DEVERIA** monitorar a distribuição de carga por partição (taxa de leitura/escrita, tamanho, latência p99) e rebalancear de forma adaptativa (dividir célula quente, fundir células frias). Porque: a densidade muda com o tempo (eventos, sazonalidade, crescimento).
16. **DEVERIA** para consultas de proximidade em serviço particionado, expandir a consulta às partições vizinhas do raio (ou replicar uma faixa de bordas) em vez de consultar apenas a partição da origem. Porque: sem isso, itens próximos na divisa de partições são perdidos.
17. **EVITAR** particionar por uma grade de células de tamanho fixo quando há metrópoles e áreas vazias no mesmo conjunto. Porque: reproduz o problema de assimetria.
18. **EVITAR** duplicar objeto em muitas partições (partições menores que os objetos). Porque: a replicação cresce e anula o ganho da partição.
19. **EVITAR** recalcular a região na leitura sem cache para consultas repetitivas de alto volume. Porque: a junção se repete por consulta.
20. **EVITAR** gravar a região resolvida sem política de reprocessamento. Porque: o dado envelhece silenciosamente quando limites mudam.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Um lado cabe em memória em cada trabalhador (áreas pequenas × pontos enormes) | Construir índice no lado pequeno, replicá-lo e varrer o lado grande em fluxo | Particionar os dois lados por espaço |
| Os dois lados são grandes | Partição espacial adaptativa nas duas e junção local por partição | Junção por chave de célula em motor com equijunção |
| Motor só oferece equijunção eficiente (sem operador espacial) | Junção por chave de célula: explodir as áreas em células, juntar por identificador, refinar só as de borda | Usar o operador espacial nativo com índice |
| Área grande com muitos vértices | Subdividir em pedaços pequenos antes de indexar | Indexar a geometria inteira (se poucos vértices) |
| Áreas muito grandes em grade fina (milhares de células por área) | Resolução mais grossa, ou grade híbrida (células grandes no interior, finas na borda) | Aceitar o custo de preparação se as áreas mudam raramente |
| Ponto muda raramente e a atribuição é lida muito | Gravar o identificador da região no registro na escrita | Junção na leitura com índice |
| Áreas mudam com frequência | Junção na leitura (ou região na escrita com reprocessamento incremental por versão) | Região na escrita com reprocessamento total ao publicar nova versão |
| Posição muda a cada segundo (rastreamento) | Resolver região na ingestão apenas quando a célula muda de fato, com cache do último resultado | Resolver a cada atualização |
| Resultado exige apenas aproximação (mapa de calor, estatística) | Contar por célula da grade e dispensar refinamento | Refinamento exato |
| Objetos replicados em várias partições | Ponto de referência (fluxo, sem estado) | Deduplicação final por chave do par (exige materializar candidatos) |
| Densidade uniforme e dados estáticos | Grade uniforme é suficiente | Árvore adaptativa ou amostragem |
| Carga online concentrada em poucas cidades | Fragmentos por carga com subdivisão das células quentes | Fragmentos fixos por região administrativa |
| Célula quente é leitura pesada de dados quase estáticos | Réplicas de leitura da partição quente | Dividir a partição |
| Célula quente é escrita pesada | Dividir a célula em células filhas (nível mais fino) | Aceitar fila e limitação de taxa |

> Nota (posição minoritária): parte da literatura mostra que replicar objetos em muitas partições quase não afeta o tempo total, e que escolher o **máximo** de partições (para evitar repartição) pode ser a melhor estratégia; outros experimentos mostram o contrário. A posição dominante neste tópico é medir a taxa de replicação com dados reais e manter as partições grandes o bastante para que ela fique em poucos por cento.

> Nota (posição minoritária): alguns sistemas aproximam ponto em área apenas por célula, aceitando falsos positivos de borda. É legítimo para análise estatística; não use para decisão com consequência por registro (cobrança, elegibilidade, conformidade).

## Checklist

**Ao planejar**
- [ ] Os tamanhos de A e B e a taxa de crescimento estão estimados; sabe-se qual lado cabe em memória.
- [ ] O predicado está definido, inclusive a regra da borda e o desempate quando uma área não é única.
- [ ] A unidade do sistema de coordenadas é compatível com limites de distância.
- [ ] A distribuição de densidade foi medida (histograma por célula fina) antes de escolher a estratégia de partição.
- [ ] Há plano para a cauda: partição que estoura é repartida ou dividida.
- [ ] Geometrias grandes e complexas têm estratégia de subdivisão.
- [ ] Decidiu-se explicitamente entre junção na leitura e região gravada na escrita, com a frequência de mudança das áreas e das posições registrada.
- [ ] Se a região é gravada, existe versão do conjunto de áreas e processo de reprocessamento.
- [ ] Método de eliminação de duplicata escolhido sempre que houver replicação.
- [ ] Para serviço particionado, a métrica de balanceamento é carga medida e há dono do rebalanceamento.

**Ao revisar**
- [ ] Nenhum plano de execução faz laço aninhado sobre os dois lados completos.
- [ ] A contagem de linhas do resultado bate com o esperado (sem pares duplicados, sem ponto em duas áreas, sem ponto perdido na borda).
- [ ] O tempo da junção não é dominado por uma única tarefa ou partição (verificar máximo versus mediana).
- [ ] Células quentes têm alerta e processo de divisão.
- [ ] Pontos na divisa de partições e perto da borda de áreas estão cobertos por teste.
- [ ] Pontos fora de qualquer área (mar, fronteira, erro de coordenada) têm tratamento definido, não perda silenciosa.
- [ ] Pontos com coordenada nula, (0,0) ou fora do intervalo válido são excluídos ou sinalizados antes da junção.
- [ ] A região gravada tem versão e há consulta para listar registros com versão desatualizada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consulta junta pontos e áreas por predicado exato sem índice e leva horas | Índice espacial no lado pequeno, filtro por aproximação, refinamento nos candidatos |
| Um trabalhador demora ordens de grandeza mais que os outros | Partição adaptativa pela densidade, repartição recursiva da partição grande |
| Grade uniforme com 90% dos dados em 1% das células | Fronteiras por amostragem ou árvore adaptativa |
| Contagem por área maior que o total de pontos | Duplicatas de replicação ou ponto na borda casando com duas áreas: ponto de referência, desempate |
| Ponto sumiu do resultado | Ponto na divisa sem regra, ou fora de qualquer área com junção interna: junção externa e regra de borda |
| Junção usa retângulo envolvente de país inteiro com ilhas distantes | Dividir multipolígono em partes, depois subdividir |
| Resolução da grade escolhida por palpite | Medir tempo de preparação, linhas geradas e refinamentos com dados reais |
| Explosão de linhas para poucas áreas enormes na junção por chave de célula | Grade híbrida ou resolução mais grossa e refinar mais |
| Mesma atribuição ponto→área recalculada em toda leitura | Gravar região no registro, com versão |
| Região gravada nunca atualizada após mudança de limites | Versão do conjunto de áreas, reprocessamento incremental |
| Fragmento de serviço da capital com 10x a carga dos outros | Fragmentos por carga, subdivisão da célula quente, réplicas de leitura |
| Fragmentação por estado ou município administrativo | Fragmentação por células e carga medida |
| Busca por proximidade perde itens na divisa de fragmentos | Consultar partições vizinhas ou replicar faixa de borda |
| Rebalanceamento manual, depois de incidente | Métrica de carga por célula e divisão automática |
| Teste de junção só com dados sintéticos uniformes | Testar com amostra real, incluindo metrópole, borda e vazio |

## Exemplo agnóstico

Pseudocódigo para atribuir pontos a áreas (1) por índice em memória, (2) por chave de célula e (3) com região gravada na escrita.

```
-- (1) Lado pequeno indexado, lado grande em fluxo
INDICE_AREAS = construir_indice(retangulo_envolvente(area) para cada area em AREAS)
-- areas grandes e complexas foram subdivididas antes: area_pedaco(id_area, geom)

para cada ponto p em PONTOS:                       -- paralelo, sem reparticionar
    candidatas = INDICE_AREAS.consultar(p)         -- filtro: poucos candidatos
    pertinentes = [a em candidatas se cobre(a.geom, p)]    -- refinamento exato; ponto na divisa casa com as duas
    se vazio:      emitir (p.id, SEM_AREA)
    senão:         emitir (p.id, escolher_deterministico(pertinentes))
```

```
-- (2) Junção por chave de célula (equijunção)
-- preparação (quando AREAS muda): uma linha por (area, célula)
area_celula(id_area, id_celula, tipo)   -- tipo = INTERNA | BORDA
  para cada area: cobrir(area, resolucao R) -> células; tipo = INTERNA se célula ⊂ area
                  senão BORDA; (opcional) guardar geom recortada à célula para BORDA

-- execução
SELECT p.id, ac.id_area
FROM pontos p
JOIN area_celula ac ON ac.id_celula = celula_de(p.lat, p.lon, R)   -- equijunção
WHERE ac.tipo = 'INTERNA'
   OR cobre(geom_da_area_ou_recorte(ac), p.geom)                  -- só para BORDA
-- ponto em célula de borda de duas áreas casa com ambas; aplicar desempate se for mapa de cobertura
```

```
-- Partição espacial adaptativa e eliminação de duplicata
amostra = amostrar(PONTOS_E_OBJETOS, fracao)
particoes = dividir_recursivamente(espaco, amostra, max_por_particao)   -- árvore adaptativa
-- limites semiabertos [mín, máx), exceto na borda superior do espaço: cada ponto tem uma só partição dona
para cada objeto o: para cada partição t que toca o(aprox): escrever(t, o)    -- replicação
para cada partição t (em paralelo):
    pares = varredura_de_plano(A_t, B_t)                                 -- filtro
    para cada (a, b) em pares:
        ref = canto_inferior_esquerdo(intersecao(aprox(a), aprox(b)))
        se ref ∈ t.limites e predicado_exato(a, b): emitir (a, b)       -- só a dona do ponto emite
```

```
-- (3) Região na escrita
ao gravar(registro):
    -- compara com a posição da última resolução, não com a anterior: passos pequenos também atravessam a divisa
    se registro sem região ou distancia(registro.posicao, registro.posicao_na_ultima_resolucao) > tolerância:
        r = resolver_regiao(registro.posicao)       -- consulta pontual com índice
        registro.id_regiao = r.id
        registro.versao_regioes = r.versao          -- a versão usada na consulta
        registro.posicao_na_ultima_resolucao = registro.posicao
    persistir(registro) e somar 1 em versao_do_registro

ao publicar novo conjunto de áreas:
    para cada registro com versao_regioes < nova.versao (em lotes, com taxa limitada):
        lido = ler(registro); r = resolver_regiao(lido.posicao)
        gravar região, r.versao e posicao_na_ultima_resolucao SE versao_do_registro == lido.versao_do_registro
        -- falhou: alguém gravou no meio; reler e repetir (ver ../concorrencia-e-estado/)

-- Partição de carga de serviço
fragmento_de(celula_nivel_k) = tabela_de_roteamento[celula_nivel_k]
-- tabela construída por carga medida; célula quente é subdividida em filhas de nível k+1
consulta_proxima(centro, raio): cobrir o círculo em células -> fragmentos -> consultar vizinhos
```

Casos de teste mínimos: ponto exatamente na divisa de duas áreas; ponto fora de qualquer área; área multipolígono com ilhas; par de objetos grandes que cobre duas partições (resultado emitido uma vez); partição com 100x a mediana (repartição acionada); área alterada (versão atualizada e registros reprocessados).

## Referências

**Livros**
- Hanan Samet, *Foundations of Multidimensional and Metric Data Structures*, cap. 3 (Intervals and Small Rectangles: varredura de plano e interseção de retângulos) e cap. 2 (representações baseadas em objeto) — https://www.educate.elsevier.com/book/details/9780123694461 — embasa: estruturas multidimensionais usadas como índice nas junções (página oficial da editora aberta, texto do livro não aberto; citado por conhecimento consolidado, e as regras de varredura de plano e grade são confirmadas pelo artigo de Jacox e Samet abaixo).

**Artigos/papers**
- Edwin H. Jacox, Hanan Samet, *Spatial Join Techniques*, ACM Transactions on Database Systems, 2007 — https://www.cs.umd.edu/users/hjs/pubs/jacoxtods07.pdf — embasa: filtro e refinamento, junção por laço aninhado/varredura de plano/partição em grade, dimensionamento do número de partições, repartição, taxa de replicação, eliminação de duplicata por ponto de referência, efeito da assimetria. Também descreve o algoritmo de junção por partição de Patel e DeWitt (1996), que o artigo cobre e que foi lido por esta via; o artigo original (VLDB 1995) foi aberto mas é imagem digitalizada sem texto extraível.

**Blogs**
- Paul Ramsey, *PostGIS Performance: Improve Bounding Boxes with Decompose and Subdivide*, Crunchy Data — https://www.crunchydata.com/blog/postgis-performance-improve-bounding-boxes-with-decompose-and-subdivide — embasa: subdivisão de polígonos grandes antes de juntar, com ganho medido de 4x em um teste de 1 milhão de pontos, e a ressalva de que para poucos pontos o ganho some.
- Databricks, *Efficient Point in Polygon Joins via PySpark and BNG Geospatial Indexing* — https://www.databricks.com/blog/2021/10/11/efficient-point-in-polygon-joins-via-pyspark-and-bng-geospatial-indexing.html — embasa: junção por chave de célula, células internas e de borda, recorte da geometria à célula, assimetria com células finas, escolha de resolução e amortização da preparação.

**Sites/guias de referência**
- Documentação do Apache Sedona, *Spatial join optimizer* — https://sedona.apache.org/latest/api/sql/Optimizer/ — embasa: junção com um lado transmitido e indexado versus junção particionada, sensibilidade ao número de partições, junção por distância com unidades da projeção, deduplicação em junção aproximada por células.
- Documentação do Apache Sedona, *SQL tutorial* — https://sedona.apache.org/latest/tutorial/sql/ — embasa: replicação intencional de objetos entre partições, e partição sem duplicatas para preparar dados.
- Workshop PostGIS, *Spatial Joins* — https://postgis.net/workshops/postgis-intro/joins.html — embasa: junções ponto em polígono, interseção e distância; cuidado com duplicatas, borda compartilhada, tipo de junção e unidades do raio.
