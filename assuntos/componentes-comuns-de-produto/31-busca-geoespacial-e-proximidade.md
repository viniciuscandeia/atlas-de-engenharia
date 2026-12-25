---
assunto: componentes-comuns-de-produto
topico: busca-geoespacial-e-proximidade
resumo: "Como buscar por localização (raio, vizinhos mais próximos, geocerca): coordenadas e distância, famílias de índice espacial, consulta em duas fases, células densas, posições que mudam em alta frequência e privacidade da localização."
quando_ler: "ao projetar 'perto de mim', busca por raio, entrega por área, geocerca ou rastreamento de objetos em movimento, e ao decidir entre a extensão espacial do banco e uma estrutura dedicada"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/06-fundamentos-de-busca-textual, componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha, banco-de-dados/09-indices, ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/12-anonimizacao, seguranca-por-design/19-privacidade-por-design]
---
# Busca geoespacial e proximidade

## Conceitos

**Problema.** Índice ordenado comum serve a uma dimensão. "Pontos a até 2 km de mim" depende de duas coordenadas ao mesmo tempo; sem estrutura própria, a consulta lê toda a tabela e calcula distância linha a linha. O índice espacial existe para descartar a maior parte do espaço sem calcular distância.

**Coordenadas e distância.** Um ponto é um par latitude/longitude em um sistema de referência (datum) global comum; todo dado de origem diferente deve ser convertido para o mesmo antes de comparar. A ordem dos eixos varia: a fala corrente diz "latitude, longitude", mas formatos de troca usam longitude primeiro. Fixe a ordem em cada fronteira (API, banco, arquivo) e valide a faixa na entrada (latitude de -90 a 90, longitude de -180 a 180): a troca não dá erro, e a faixa só pega parte dos casos ([modelos de dados geográficos](../geoespacial-e-localizacao/02-modelos-de-dados-geograficos.md)). Latitude vai de -90 a 90 e longitude de -180 a 180; os dois valores são graus, não metros. Um grau de longitude encurta conforme a latitude cresce, então distância euclidiana em graus é errada e distorcida.

| Cálculo | Quando serve | Limite |
|---|---|---|
| Círculo máximo (haversine ou equivalente na esfera) | distância entre pontos em qualquer lugar do planeta | assume esfera; erro pequeno frente ao elipsoide, aceitável para produto |
| Aproximação plana (projeção local) | área pequena (cidade), muitos cálculos por segundo | erro cresce com a extensão e a latitude |
| Elipsoide (geodésica) | exigência de precisão de topografia, logística de longa distância | mais caro; raramente necessário em produto |

**Precisão versus metros.** Cada casa decimal de grau vale cerca de uma ordem de grandeza: 1 casa ≈ 11,1 km, 2 ≈ 1,11 km, 3 ≈ 111 m, 4 ≈ 11,1 m, 5 ≈ 1,11 m (valores na linha do equador; em longitude, multiplicar pelo cosseno da latitude: a 45° ficam cerca de 70%). Gravar mais casas que a fonte mede (GPS de celular erra de metros a dezenas de metros) só cria falsa precisão e dado pessoal mais exato que o necessário. Armazene em tipo numérico de ponto flutuante de dupla precisão ou no tipo espacial do banco; nunca em texto "lat,long" como único formato.

**Famílias de índice espacial.**

| Família | Modelo | Densidade | Observações |
|---|---|---|---|
| Grade / código de células por prefixo | divide o mapa em células retangulares recursivas; o código da célula é uma cadeia cujo prefixo identifica a célula-mãe; mais caracteres = célula menor | uniforme (tamanho fixo por nível) | índice comum de árvore ordenada serve (busca por prefixo); simples; distorção perto dos polos e do antimeridiano |
| Quadtree | divide a região em 4 quadrantes e subdivide só onde a célula passa de uma capacidade | adaptativa (fino onde há muitos pontos) | estrutura em memória; ordem de inserção ruim desbalanceia a árvore |
| Árvore de retângulos envolventes (R-tree) | cada nó guarda o menor retângulo que cobre os filhos; busca desce só nos nós que se sobrepõem à consulta | adaptativa ao dado | é o índice espacial interno de bancos relacionais; indexa o retângulo envolvente, não a forma exata |
| Sistema de células hierárquicas | esfera inteira coberta por células em níveis; células quadradas (curva de preenchimento do espaço) ou hexagonais | uniforme por nível, com hierarquia | identificador numérico de célula; conjunto de células "cobre" uma região; hexágonos têm uma só distância centro-a-vizinho, quadrados têm vizinhos de aresta e de diagonal; hexágonos não fecham a esfera sem 12 pentágonos |

**Problema da borda.** Dois pontos próximos podem estar em células diferentes, com códigos sem prefixo em comum, e perto do equador, do meridiano zero ou do antimeridiano isso é frequente. Logo, consultar só a célula do ponto perde vizinhos; é preciso consultar também as células adjacentes (ou cobrir o círculo com células).

**Tipos de consulta.**

- **Raio (alcance):** todos os pontos a até D de um centro.
- **K vizinhos mais próximos:** os K mais próximos, sem raio fixo. Serve a "o mais perto"; o raio efetivo varia com a densidade.
- **Contenção em polígono (geocerca):** pontos dentro de uma área, ou "este ponto está dentro de qual área" (zona de entrega, bairro, limite de serviço).

**Consulta em duas fases.** O índice espacial é um filtro grosseiro: devolve candidatos cujas células ou retângulos envolventes tocam a consulta, o que inclui falsos positivos (o retângulo cobre mais que o círculo). A fase 2 aplica a distância ou a contenção exata só aos candidatos e ordena. Sem a fase 2 o resultado inclui pontos fora do raio; sem a fase 1 não há ganho de desempenho.

**Células quentes.** Uma célula de tamanho fixo contém milhares de pontos no centro de uma metrópole e poucos no campo. Consequências: candidato demais na fase 1, partição sobrecarregada se o particionamento for por célula, bloqueio de escrita na mesma célula. Mitigações: subdivisão adaptativa (dividir a célula quando passa da capacidade, nível mais fino em área densa), particionar por célula em nível escolhido pela densidade e não por nível único, e réplica de leitura para as células de maior tráfego.

**Objetos em movimento.** Motorista, entregador, veículo emitem posição a cada poucos segundos. A taxa de escrita (milhões de posições por minuto) supera de longe a de leitura de uma tabela comum, e só a última posição interessa à consulta de proximidade. A posição corrente é um dado efêmero e derivado do fluxo de eventos, não histórico transacional: mantém-se em índice em memória atualizado por fluxo, com expiração (TTL) para posição velha (objeto que ficou offline não deve aparecer como disponível). O histórico de trajeto, se necessário, vai a armazenamento próprio com amostragem e retenção definidas. Ver [fundamentos](./01-fundamentos-de-componentes-de-produto.md): o índice em memória é derivado e reconstruível a partir do fluxo.

**Localização é dado pessoal.** Série de posições revela casa, trabalho e rotina; mesmo uma posição única identifica uma pessoa por contexto. Aplica-se minimização: precisão no mínimo necessário, retenção curta, acesso restrito e finalidade declarada. Ver [privacidade por design](../seguranca-por-design/19-privacidade-por-design.md), [política de retenção](../ciclo-de-vida-dos-dados/03-politica-de-retencao.md) e [anonimização](../ciclo-de-vida-dos-dados/12-anonimizacao.md).

## Regras

1. **DEVE** começar pela extensão espacial e pelo índice espacial do banco relacional já usado, com a coluna em tipo espacial. Porque cobre raio, vizinhos mais próximos e contenção para a maioria dos produtos, mantém consistência com o dado e evita um segundo sistema para sincronizar (ver [regra 5 do índice](./INDICE.md) e [08](./08-sincronizacao-e-reindexacao-do-indice.md)).
2. **DEVE** só introduzir estrutura dedicada (índice em memória, sistema de células, serviço de proximidade) com sinal medido: latência da consulta acima do orçamento, contenção de escrita ou volume de posições fora do que o banco absorve. Porque estrutura dedicada é custo operacional e de sincronização sem necessidade comprovada.
3. **DEVE** calcular distância em esfera (círculo máximo) ou em projeção adequada à área, nunca em graus como se fossem metros. Porque grau de longitude encolhe com a latitude e a consulta devolve o resultado errado, pior longe da linha do equador.
4. **DEVE** executar consulta de proximidade em duas fases: candidatos por índice espacial, depois distância ou contenção exata e ordenação. Porque o índice é um filtro com falsos positivos, e sem a fase exata o resultado inclui pontos fora do raio.
5. **DEVE** consultar também as células vizinhas (ou cobrir o círculo com células) quando o índice for por células. Porque pontos próximos na borda têm células diferentes e seriam perdidos.
6. **DEVE** declarar a ordenação dos K vizinhos por distância exata, e não pela distância de células ou de retângulos. Porque a ordem aproximada troca o "mais próximo" por um ponto mais distante.
7. **DEVE** limitar o raio máximo, o número de resultados e o tamanho da geocerca aceitos na API. Porque consulta de raio ilimitado em área densa varre o conjunto e vira vetor de abuso.
8. **DEVERIA** armazenar a coordenada com a precisão que a fonte mede e, para exibição ou análise, com a precisão mínima do caso de uso. Porque dígitos além da medição são falsa precisão e aumentam a exposição de dado pessoal.
9. **DEVERIA** usar subdivisão adaptativa ou nível de célula escolhido pela densidade quando houver cidades densas e áreas vazias no mesmo produto. Porque célula de tamanho único gera células quentes ou candidatos demais.
10. **DEVE** tratar posição corrente de objeto em movimento como dado efêmero: índice em memória atualizado por fluxo, com TTL de posição velha, e confirmação de que o objeto ainda está ativo. Porque posição antiga mostra objeto indisponível como disponível.
11. **EVITAR** gravar cada leitura de GPS no banco relacional transacional. Porque a taxa de escrita é de ordens de grandeza maior que a de leitura, compete com o tráfego do produto e só a última posição é consultada.
12. **DEVERIA** amostrar ou agregar a posição histórica (por intervalo ou por distância percorrida) antes de persistir trajeto, quando nenhum uso exigir a amostra bruta (cobrança por distância, casamento com o mapa, detecção de paradas, auditoria); havendo, seguir a regra 6 de [armazenamento e análise de trajetórias](../geoespacial-e-localizacao/20-armazenamento-e-analise-de-trajetorias.md). Porque o trajeto bruto é volumoso e quase nunca é consultado ponto a ponto.
13. **DEVE** definir finalidade, retenção e controle de acesso para dados de localização, reduzir a precisão onde o caso de uso permitir (arredondar, usar célula grossa) e anonimizar ou excluir ao fim do prazo. Porque localização revela residência e rotina e é dado pessoal.
14. **EVITAR** devolver ao cliente a posição exata de outro usuário quando distância ou área aproximada resolve. Porque a posição exata permite rastrear pessoas, e a distância arredondada atende "a 2 km".
15. **DEVERIA** colocar a busca por proximidade atrás de uma interface do domínio (por exemplo `buscarProximos(centro, raio, limite, filtros)`). Porque permite trocar de estrutura quando o sinal medido pedir, sem tocar no negócio.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Até alguns milhões de pontos, posições pouco mutáveis (lojas, endereços, agências) | Tipo e índice espaciais do banco relacional | Estrutura dedicada, com sinal medido |
| Consulta "dentro de raio" com resultado ordenado | Duas fases: índice como filtro de raio, distância exata e ordenação | Apenas índice se a ordem exata não importa |
| "Os K mais próximos" sem raio definido | Ordenação por distância apoiada no índice do banco, com limite | Raio crescente (dobrar até reunir K) quando o índice não ordena por distância |
| "Este ponto está dentro de qual área" com poucas áreas | Contenção de polígono com índice espacial das áreas | Pré-calcular célula → área e consultar a tabela de células |
| Regiões se sobrepõem à borda das células ou pontos na borda são comuns | Consultar células vizinhas e filtrar pela distância exata | Aumentar a célula e filtrar mais |
| Densidade muito desigual (metrópole e interior) | Subdivisão adaptativa ou árvore de retângulos | Células por nível único só se a distribuição for uniforme |
| Análise agregada por área (demanda, preço dinâmico, mapa de calor) | Sistema de células hierárquicas (hexagonais se vizinhança importa) | Grade simples por prefixo |
| Milhares de posições por segundo e consulta só da posição corrente | Índice em memória alimentado por fluxo, com TTL; banco só para o cadastro | Banco com atualização em lote e ponto "último estado" |
| Precisão do caso de uso é de bairro ou cidade | Arredondar ou usar célula grossa antes de gravar | Guardar a coordenada com a precisão da fonte e restringir o acesso |

## Checklist

**Ao planejar**
- [ ] Caso de uso classificado: raio, K vizinhos ou geocerca.
- [ ] Volume de pontos, taxa de escrita de posição e taxa de leitura estimados.
- [ ] Precisão de armazenamento e de exposição definida (casas decimais ou nível de célula).
- [ ] Limites de raio, resultados e tamanho de polígono definidos na API.
- [ ] Finalidade, retenção e acesso aos dados de localização definidos com a área de privacidade.
- [ ] Sinal medido que justificaria estrutura dedicada escrito, para revisão futura.

**Ao revisar**
- [ ] Distância calculada em esfera ou projeção adequada, não em graus.
- [ ] Consulta em duas fases, com fase exata e ordenação por distância.
- [ ] Células vizinhas consultadas, com teste em borda, perto do antimeridiano e dos polos.
- [ ] Teste com cidade densa e com área vazia.
- [ ] Posições velhas expiram; objeto offline some da consulta.
- [ ] GPS bruto não é gravado ponto a ponto no banco transacional.
- [ ] Ordem dos eixos fixada e testada em cada fronteira, com um ponto conhecido.
- [ ] Posição fora de ordem ou atrasada não sobrescreve a mais nova nem renova o prazo dela.
- [ ] Posição exata de terceiros não é devolvida sem necessidade; logs não guardam coordenadas de usuários.
- [ ] Prazo de retenção aplicado por rotina de expurgo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consulta "perto de mim" varre a tabela inteira e cresce com ela | Tipo espacial e índice espacial; duas fases |
| Distância calculada subtraindo latitude e longitude | Cálculo em esfera ou projeção local |
| Resultados fora do raio ou ordem errada | Fase exata de distância e ordenação |
| Pontos sumindo na borda de células | Consultar células vizinhas |
| Uma célula do centro da cidade sobrecarrega partição ou leitura | Subdivisão adaptativa, nível por densidade, réplica de leitura |
| Banco transacional lento por escrita de posições | Índice em memória por fluxo, TTL e amostragem do histórico |
| Motorista offline aparece como disponível | TTL de posição e verificação de atividade |
| Cluster de proximidade dedicado para 50 mil lojas | Voltar ao índice espacial do banco |
| Coordenadas com 10 casas decimais guardadas por tempo indefinido | Reduzir precisão, definir retenção e expurgar |
| Cliente recebe latitude e longitude exatas de outros usuários | Devolver distância arredondada ou célula grossa |

## Exemplo agnóstico

```text
-- esquema
local(id, nome, posicao: ponto espacial, regiao_id)
indice espacial sobre local.posicao

-- raio com ordenação (duas fases)
buscarProximos(centro, raio_m, limite):
    raio_m  = min(raio_m, RAIO_MAXIMO)
    limite  = min(limite, LIMITE_MAXIMO)
    candidatos = indice_espacial.interseccao(retangulo_envolvente(centro, raio_m))   -- fase 1 (grosseira)
    exatos     = [c para c em candidatos se distancia_esfera(centro, c.posicao) <= raio_m]  -- fase 2
    retorna ordenar(exatos, por distancia_esfera).primeiros(limite)

-- índice por células (se houver)
celulas = cobrir(centro, raio_m, nivel)    -- inclui células vizinhas
candidatos = local onde celula em celulas
-- depois, a mesma fase 2

-- objetos em movimento
ao receber posicao(objeto, ponto, instante):          -- do fluxo de eventos
    se instante + TTL <= agora ou instante > agora + TOLERANCIA: descartar     -- já vencida, ou relógio errado
    atomicamente: se instante <= indice_memoria.instante(objeto): descartar    -- atrasada ou repetida
                  senão indice_memoria.atualizar(objeto, ponto, instante)
                        expirar(objeto) no instante + TTL                      -- não em agora + TTL
consulta_motoristas_proximos(centro, raio_m):
    ids = indice_memoria.proximos(centro, raio_m)
    retorna filtrar(ids, ativo e instante recente)
historico: amostrar a cada N segundos ou M metros, se nenhum uso exigir a amostra bruta (regra 12) -> armazenamento de trajeto com retenção
```

## Referências

**Livros**

- Hsu, Leo S.; Obe, Regina O., *PostGIS in Action, Third Edition*, Manning — https://www.manning.com/books/postgis-in-action-third-edition — embasa apenas: escopo do livro (consultas espaciais em banco relacional, tipos geometria e geografia, otimização de consultas); a página não traz sumário detalhado nem menciona índices espaciais, de modo que as regras vêm das demais fontes.

**Artigos/papers**

- Guttman, Antonin, "R-Trees: A Dynamic Index Structure for Spatial Searching", SIGMOD 1984, e Finkel, R. A.; Bentley, J. L., "Quad Trees: A Data Structure for Retrieval on Composite Keys", Acta Informatica, 1974 — não abertos (as páginas do ACM e do Springer recusaram ou redirecionaram o acesso automático nesta sessão); a descrição das duas estruturas se apoia nos verbetes abertos abaixo.

**Blogs**

- Uber Engineering, "H3: Uber's Hexagonal Hierarchical Spatial Index" — https://www.uber.com/blog/h3/ — embasa: agrupar eventos de localização em células, hexágono com uma só distância centro-vizinho, hierarquia de resoluções, 12 pentágonos nos vértices, vizinhos até distância k para aproximar raio, compactação de conjuntos de células.

**Sites/guias de referência**

- RFC 7946, formato GeoJSON — https://www.rfc-editor.org/rfc/rfc7946 — embasa: em posições de intercâmbio, os dois primeiros elementos são longitude e latitude, nessa ordem.
- Documentação do PostGIS, "Introduction to PostGIS: Spatial Indexing" — https://postgis.net/workshops/postgis-intro/indexing.html — embasa: índice espacial em árvore de retângulos, indexação do retângulo envolvente, consulta em duas passadas (candidatos e teste exato), função de "dentro de distância" que usa o índice, o planejador decide o uso do índice.
- Documentação do PostGIS, "<-> (operador de distância KNN)" — https://postgis.net/docs/geometry_distance_knn.html — embasa: ordenação por vizinho mais próximo apoiada no índice, uso só no `ORDER BY` e com um argumento constante, esfera para geografia.
- Documentação da biblioteca S2 — https://s2geometry.io/ — embasa: modelagem da esfera em células discretas para índices espaciais distribuídos, aproximação de regiões por conjuntos de células, sem emendas e singularidades de projeção plana.
- Wikipedia, "Decimal degrees" — https://en.wikipedia.org/wiki/Decimal_degrees — embasa: tabela de casas decimais × distância no equador (1 casa ≈ 11,1 km até 5 casas ≈ 1,11 m), grau de longitude encolhe com o cosseno da latitude.
- Wikipedia, "Geohash" — https://en.wikipedia.org/wiki/Geohash — embasa: prefixo comum maior = células próximas (a recíproca não vale), precisão por comprimento (5 caracteres ≈ ±2,4 km, 7 ≈ ±76 m), pontos próximos com prefixos diferentes na borda, no equador, no antimeridiano e perto dos polos, distorção por latitude.
- Wikipedia, "Quadtree" — https://en.wikipedia.org/wiki/Quadtree — embasa: subdivisão em quatro quadrantes por capacidade da célula (fino em área densa), nome dado por Finkel e Bentley em 1974, uso em consultas de alcance.
- Wikipedia, "R-tree" — https://en.wikipedia.org/wiki/R-tree — embasa: retângulo envolvente por nó, descida só nos nós sobrepostos, vizinho mais próximo por fila de prioridade, paginação em disco, proposta de Guttman em 1984.
