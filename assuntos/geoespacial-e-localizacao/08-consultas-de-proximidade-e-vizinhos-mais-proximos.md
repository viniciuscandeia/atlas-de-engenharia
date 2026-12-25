---
assunto: geoespacial-e-localizacao
topico: consultas-de-proximidade-e-vizinhos-mais-proximos
resumo: "Como responder 'os mais próximos de mim' sem varrer a tabela: consulta por raio e retângulo com filtro e refinamento, k vizinhos por travessia incremental ou por anéis de células, paginação estável por distância, combinação com filtros e outros sinais, objetos móveis e distância de deslocamento."
quando_ler: "ao implementar busca 'perto de mim', lista de lojas, motoristas ou entregadores mais próximos, ordenação por distância com paginação, ou ao decidir entre distância em linha reta e tempo de deslocamento"
relacionados: [geoespacial-e-localizacao/04-distancia-e-geometria-na-esfera-e-no-plano, geoespacial-e-localizacao/05-predicados-e-operacoes-espaciais, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/09-cercas-geograficas, geoespacial-e-localizacao/15-tempo-de-deslocamento-matrizes-e-isocronas, geoespacial-e-localizacao/19-rastreamento-em-tempo-real-e-ingestao-de-posicoes, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais, apis-e-contratos, banco-de-dados/INDICE]
---
# Consultas de proximidade e vizinhos mais próximos

## Conceitos

**Três famílias de consulta.**
- **Por região** (raio, retângulo, polígono): devolve todo objeto dentro da região, sem ordem obrigatória. O tamanho do resultado é desconhecido e cresce com a área e a densidade.
- **Por k vizinhos** (k-NN): devolve os k objetos de menor distância ao ponto de consulta, em ordem. Não há corte de distância: o raio efetivo é consequência dos dados.
- **Navegação por distância** (distance browsing, k-NN incremental): produz objetos em ordem crescente de distância, um a um, e o consumidor para quando quiser. O k não é conhecido no início, porque filtros posteriores podem descartar candidatos.

**Por que não varrer.** Calcular a distância ao ponto de consulta para os N registros e ordenar custa O(N) distâncias por consulta mais ordenação. Com N grande e muitas consultas por segundo isso é inviável. O índice espacial permite descartar regiões inteiras sem tocar nos objetos que elas contêm (ver [06](./06-indexacao-espacial-por-arvores.md) e [07](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)).

**Consulta por região = filtrar e refinar.** Duas etapas. (1) *Filtro:* o índice devolve candidatos cuja caixa envolvente ou célula intersecta a região, com falsos positivos mas sem falsos negativos. (2) *Refinamento:* o predicado exato (distância real menor ou igual ao raio) elimina os falsos positivos. Para raio, o filtro usa o retângulo que circunscreve o círculo (ou o conjunto de células que o cobre). O círculo ocupa cerca de 78,5% do quadrado circunscrito: ~21% dos candidatos são descartados no refinamento, mesmo com índice perfeito.

**k-NN por travessia incremental (melhor primeiro).** Uma fila de prioridade guarda dois tipos de elemento: *regiões* (nós do índice) com chave igual à **menor distância possível** da região ao ponto de consulta, e *objetos* com chave igual à distância real. Remove-se o menor: se for objeto, é o próximo vizinho (nenhuma região ainda na fila pode conter algo mais próximo, pois a chave da região é um limite inferior); se for região, expande-se, inserindo filhos ou, numa folha, os objetos. Corretude vem do limite inferior; o algoritmo é incremental, pode ser pausado e retomado, e visita apenas as regiões cuja menor distância é menor que a do k-ésimo vizinho. Em empate de chave, regiões saem antes de objetos, para que um objeto não seja emitido antes de uma região que poderia conter outro à mesma distância. O pior caso é O(N) em tamanho de fila e tempo, mas o caso típico expande uma fração pequena do índice. Objetos com extensão (linhas, polígonos) entram primeiro pela caixa envolvente, com chave de limite inferior, e são reenfileirados com a distância exata depois de calculada.

**k-NN por busca em profundidade com poda (ramifica e limita).** Percorre a árvore em profundidade, ordenando os filhos pela menor distância e mantendo um buffer dos k melhores; poda ramos cuja menor distância supera a distância do k-ésimo atual. Exige k conhecido. Como o incremental, usa o limite inferior de distância à caixa; a variante clássica usa também um limite superior (a distância máxima garantida a algum objeto da caixa) para podar mais cedo. A navegação incremental tende a visitar menos nós e dispensa k; a profundidade com poda usa memória limitada e é mais simples.

**k-NN por anéis de células.** Com grade uniforme ou hierárquica: localiza a célula do ponto, consulta-a, depois os anéis de vizinhas a distância 1, 2, 3... células. Mantém os k melhores candidatos. **Critério de parada:** depois de varrer o anel r, todo ponto não visto está a pelo menos (r × menor lado da célula) menos o deslocamento do ponto dentro da própria célula do centro. Para quando a distância do k-ésimo candidato for menor ou igual a esse limite garantido. Parar no primeiro anel que traz k candidatos está **errado**: um candidato num anel mais externo pode estar mais perto que um do anel interno (sobretudo nos cantos da célula). Na esfera, células em coordenadas geográficas ficam mais estreitas com a latitude: o limite garantido usa a menor dimensão métrica da célula, e é preciso tratar o antimeridiano e os polos.

**Densidade variável.** Grade de resolução única falha nos dois extremos: no centro denso cada célula tem milhares de objetos (varre-se muito para refinar), no ermo faltam objetos por dezenas de anéis (muitas buscas de células vazias). Respostas: índice adaptativo à densidade (árvores, quadtrees, grades hierárquicas com resolução escolhida por consulta); busca por anéis sobre vários níveis de resolução, começando no nível cujo tamanho médio de célula contém ~k objetos; limite máximo de anéis ou de raio.

**Distância geométrica versus distância de deslocamento.** A distância em linha reta (esférica ou plana, ver [04](./04-distancia-e-geometria-na-esfera-e-no-plano.md)) é um **limite inferior** da distância por vias, e dividida pela velocidade máxima possível é limite inferior do tempo de deslocamento. O mais próximo em linha reta pode ser pior por rio, ferrovia, sentido único, relevo, fronteira ou barreira. O tempo de deslocamento exige grafo viário e é de duas a quatro ordens de grandeza mais caro por par ([15](./15-tempo-de-deslocamento-matrizes-e-isocronas.md)). Padrão: **pré-filtro geométrico, reordenação por deslocamento.**

**Ordenação e paginação.** A ordem por distância só é determinística com uma chave total: (distância, identificador). Distância de ponto flutuante gera empates e quase empates; sem desempate, páginas repetem ou omitem itens. A paginação por deslocamento (offset) refaz a travessia desde o início e sofre com dados mutáveis; a paginação por cursor (última distância e último identificador vistos) é estável. O contrato da API está em [apis-e-contratos](../apis-e-contratos/).

## Regras

1. **DEVE** usar índice espacial com ordenação nativa por distância ou travessia incremental própria para "os k mais próximos"; nunca calcular a distância para todos os registros e ordenar. Porque: o custo passa de O(N) por consulta para aproximadamente O(log N + k).
2. **DEVE** separar filtro (índice, falsos positivos permitidos) de refinamento (distância exata), e limitar o refinamento a um conjunto de candidatos de tamanho conhecido. Porque: caixa envolvente e célula só delimitam; a ordem final tem de vir da distância real.
3. **DEVE** ordenar por chave total (distância, identificador estável) e fixar uma precisão de comparação (por exemplo, arredondar a distância em metros inteiros antes de comparar). Porque: empates e diferenças de ponto flutuante tornam a ordem instável entre execuções e réplicas.
4. **DEVE** paginar ordenação por distância com cursor que carrega (distância, identificador) do último item **visitado** (não do último entregue) e o ponto de consulta, e filtrar por "chave maior que o cursor". Porque: offset reexecuta a travessia, custa O(offset) e duplica ou perde itens quando os dados mudam.
5. **DEVE** documentar a garantia de consistência da paginação: sem repetição dentro da sequência, mas um item inserido antes do cursor não aparece na sequência já iniciada e um item que se moveu pode aparecer duas vezes ou nenhuma. Porque: sem snapshot, essas duas anomalias são inevitáveis e o consumidor precisa saber.
6. **DEVE** ter critério de parada correto na busca por anéis: parar somente quando o k-ésimo candidato estiver a uma distância não maior que o limite garantido já coberto. Porque: o primeiro anel que enche k vagas não contém necessariamente os k mais próximos.
7. **DEVE** impor teto de resultados por página, teto de raio ou de anéis, e teto de nós visitados por consulta. Porque: região densa devolve milhões de linhas e região vazia varre o planeta; ambos derrubam o serviço.
8. **DEVE** usar a menor dimensão métrica da célula ao calcular limites em grade geográfica, e tratar antimeridiano e polos. Porque: células em graus encolhem com a latitude e um limite calculado no equador faz parar cedo demais em latitudes altas.
9. **DEVERIA** escolher, por consulta, o nível de resolução da grade (ou o tamanho de raio inicial) a partir da densidade local estimada. Porque: uma resolução única fica boa só numa faixa de densidade.
10. **DEVERIA** aplicar filtros de atributo dentro da travessia (descartar o candidato quando sai da fila) quando o filtro for pouco seletivo, e aplicar o filtro de atributo antes do espacial quando for muito seletivo. Porque: o custo do filtro ruim é de ordem 1/seletividade vezes k visitas.
11. **DEVERIA** medir a cardinalidade real dos dois filtros e conferir o plano de execução do otimizador após qualquer mudança de volume, índice ou estatística. Porque: o plano que usa a ordenação do índice pode ser trocado por varredura com ordenação sem erro visível, só com lentidão.
12. **DEVERIA** usar pré-filtro geométrico com margem (m × k candidatos) e reordenar por tempo de deslocamento, com parada provada pelo limite inferior (ver Decisões). Porque: o deslocamento é caro; o limite inferior geométrico dispensa a maioria dos cálculos.
13. **DEVERIA** manter índice em memória (grade com mapa de células, árvore quadrática ou de k dimensões atualizável) para objetos que se movem muitas vezes por minuto, com expiração por tempo da última posição. Porque: índices em disco com reescrita por atualização não sustentam a taxa de escrita, e posição velha é pior que ausente.
14. **DEVERIA** retornar a distância calculada junto ao item, no mesmo tipo de distância usado na ordenação. Porque: o cliente não deve recalcular nem mostrar valor diferente da ordem exibida.
15. **EVITAR** ordenar pela distância ao centroide quando os objetos têm extensão (linhas, polígonos). Porque: o centroide de um polígono grande pode estar longe do ponto do polígono mais próximo à consulta; ordene pela distância mínima ao objeto.
16. **EVITAR** distância entre graus tratada como planar para qualquer escala maior que algumas dezenas de quilômetros e perto dos polos. Porque: um grau de longitude vale cos(latitude) de um grau de latitude (ver [04](./04-distancia-e-geometria-na-esfera-e-no-plano.md)).
17. **EVITAR** "busca com raio fixo" como substituto de k-NN. Porque: raio pequeno devolve vazio no ermo, raio grande devolve milhares no centro; use k-NN com teto de raio.
18. **EVITAR** fixar k pequeno e depois filtrar por atributo na aplicação. Porque: o filtro posterior reduz o resultado a menos de k itens sem sinalizar, e a "primeira página" fica vazia embora haja itens válidos mais longe.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Quer todos os objetos dentro de uma área, ordem irrelevante | Consulta por região: filtro por índice e refinamento exato | Se a área é grande demais, agregue (ver [23](./23-agregacao-espacial-para-visualizacao.md)) |
| Quer "os k mais próximos", k pequeno e conhecido | k-NN com índice de ordenação por distância | Se k é grande, trate como consulta por região com raio estimado e ordene o conjunto |
| k desconhecido (filtros posteriores, rolagem infinita) | Travessia incremental (melhor primeiro) com filtro aplicado ao sair da fila | Se não há travessia incremental disponível, pegar candidatos em lotes crescentes (2× a cada lote) e reordenar |
| Índice tem só célula (sem árvore) | Anéis de células com critério de parada pelo limite garantido | Se a densidade varia muito, use vários níveis de resolução ou troque por árvore |
| Densidade varia por ordens de grandeza | Índice adaptativo ou resolução escolhida por consulta | Se for uniforme, grade única basta e é mais simples |
| Filtro de atributo muito seletivo (poucos itens passam) | Atributo primeiro, depois distância sobre o conjunto pequeno | Se o filtro é fraco, espacial primeiro e atributo no refinamento |
| Filtro espacial muito seletivo (área pequena) | Espacial primeiro, atributo nos candidatos | Se ambos são fracos, travessia incremental com filtro embutido |
| Objetos pontuais | Distância ao ponto direto | Se têm extensão, distância mínima ao objeto, com caixa envolvente como limite inferior |
| Resultado final é ordenado só por distância | Ordenação nativa do índice | Se há outros sinais, ver ranqueamento combinado abaixo |
| Ranqueamento combina distância e outros sinais (nota, preço, disponibilidade) | Escolher a pontuação de forma que, para cada sinal, exista um limite superior; buscar por distância crescente e parar quando o melhor escore possível para os não vistos for menor que o k-ésimo escore | Sem limite superior no outro sinal, use pré-filtro por raio máximo e reordene o conjunto |
| Posições mudam a cada poucos segundos | Índice em memória atualizado a cada posição, com expiração | Se mudam raramente (loja fixa), índice persistente com cache |
| Distância em linha reta basta para o produto (ordem de apresentação, ordem de visita) | Distância geométrica | Se o usuário vai se deslocar de verdade, pré-filtro geométrico e reordenação por deslocamento |
| Reordenação por deslocamento | Calcular o deslocamento para os m candidatos geométricos mais próximos; parar quando o limite inferior de tempo do próximo candidato (distância ÷ velocidade máxima) ≥ k-ésimo tempo real | Se o tempo de deslocamento é caro, limitar m e aceitar aproximação documentada |
| A API precisa de paginação por distância | Cursor com (distância, identificador, ponto de consulta, fingerprint dos filtros) | Se o conjunto cabe numa página, retorne tudo, sem cursor |
| Dados mudam durante a paginação e a exatidão importa | Congelar a lista (snapshot de identificadores na primeira página, com TTL) | Se aceita anomalias, cursor com garantia documentada |
| Região vazia ou raio máximo atingido | Resposta vazia explícita, com indicação de "limite de raio atingido" | Se o produto exige resposta, relaxar filtros de forma explícita e informar |

> Nota (posição minoritária): parte da literatura de projeto de sistemas recomenda grade por prefixo de string como primeira escolha por ser simples e fácil de cachear, deixando árvore adaptativa para densidade muito variável. A posição dominante em bancos espaciais é a travessia de árvore com fila de prioridade, que dá k-NN exato e incremental sem escolher resolução. A grade é razoável quando o dado é aproximadamente uniforme, a consulta é por raio e a simplicidade operacional pesa mais que a exatidão no limite das células.

> Nota (posição minoritária): na ordenação por índice sobre objetos com extensão, o índice pode ordenar por caixa envolvente e não por distância exata; a resposta aceita na prática é ou (a) pedir mais candidatos do que o necessário (m > k) e reordenar pela distância exata, ou (b) usar a caixa dos k mais próximos por caixa como limite de região e filtrar por distância exata nessa região. A (a) é mais simples e depende de um m "mágico"; a (b) não depende de m.

## Checklist

**Ao planejar**
- [ ] Decidir o tipo de consulta: por região, k fixo ou incremental; e o teto de resultados de cada uma.
- [ ] Definir a medida de "mais próximo" (linha reta, mínima ao objeto, tempo de deslocamento) e como ela entra na ordenação.
- [ ] Definir a chave total de ordenação (distância arredondada, identificador) e a precisão.
- [ ] Definir o contrato de paginação (cursor com distância e identificador) e a garantia sob mudança de dados.
- [ ] Estimar densidade mínima, média e máxima; escolher índice adaptativo ou grade e o nível de resolução.
- [ ] Listar os filtros de atributo previstos e estimar a seletividade de cada um; decidir a ordem de aplicação.
- [ ] Definir o teto de raio, o teto de anéis ou nós visitados e o comportamento no ermo.
- [ ] Decidir se há pré-filtro geométrico com reordenação por deslocamento e o valor de m.
- [ ] Para objetos móveis, decidir o índice em memória, a taxa de atualização e a expiração.
- [ ] Definir o comportamento no antimeridiano e perto dos polos.

**Ao revisar**
- [ ] O plano de execução usa o índice e a ordenação dele; nenhuma varredura com ordenação completa.
- [ ] O critério de parada da busca por anéis usa limite garantido, não "k encontrados".
- [ ] A paginação não usa offset e o cursor carrega distância e identificador.
- [ ] Há desempate determinístico por identificador.
- [ ] Filtro de atributo não é aplicado depois de truncar em k.
- [ ] Há testes com ponto de consulta no canto da célula, em latitude alta, no antimeridiano, no ermo e em cluster denso.
- [ ] Teste comparando o resultado do índice com o resultado por força bruta em amostra, e a concatenação de todas as páginas com a lista completa, com empates de distância e filtro que esvazia páginas.
- [ ] Teto de resultados e de raio são impostos no servidor e visíveis ao cliente.
- [ ] O tipo de distância devolvido é o mesmo da ordenação.
- [ ] Objetos móveis expiram quando a posição fica velha.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consulta calcula distância para todas as linhas e ordena | Usar índice com ordenação por distância ou travessia incremental |
| Busca por anéis para no primeiro anel com k itens e devolve vizinho errado perto da borda da célula | Parar só quando o k-ésimo candidato estiver dentro do limite já coberto |
| Páginas repetem itens com a mesma distância | Chave total (distância arredondada, identificador) |
| Página 50 muito mais lenta que a página 1 | Trocar offset por cursor |
| Item some ou duplica entre páginas quando entregadores se movem | Documentar a garantia, ou fazer snapshot com TTL, ou paginar pouco (3 a 5 páginas) |
| Lista vazia na primeira página embora existam itens válidos longe | Filtrar dentro da travessia, não depois de truncar em k |
| Lista "mais próximos" ordena por distância ao centroide e polígonos grandes aparecem fora de ordem | Usar distância mínima ao objeto |
| Raio fixo devolve 10 mil itens no centro e zero no ermo | k-NN com teto de raio e resolução adaptativa |
| Latência alta só em cidades densas | Aumentar a resolução do índice nessa região ou usar árvore adaptativa; limitar candidatos |
| Latência alta só em regiões vazias | Teto de anéis, níveis hierárquicos de resolução, resposta vazia explícita |
| Primeiro da lista fica "a 3 km" em linha reta mas é de 40 min de deslocamento | Pré-filtro geométrico e reordenação por deslocamento |
| Cálculo de deslocamento para centenas de candidatos por consulta | Parar pelo limite inferior (distância ÷ velocidade máxima) e limitar m |
| Resultado diferente entre réplicas para a mesma consulta | Desempate por identificador e mesma precisão de comparação |
| Ponto de consulta no antimeridiano devolve só um lado | Tratar o antimeridiano na construção do retângulo ou dos anéis |
| Entregador parado há 20 minutos aparece como "mais próximo" | Expirar posição por tempo e devolver a idade da posição |
| Otimizador passou a varrer a tabela após crescimento do volume | Conferir plano de execução e estatísticas, forçar a ordenação pelo índice ou refatorar a consulta |

## Exemplo agnóstico

Esquema neutro: `local(id, ponto, categoria, aberto, nota)` com índice espacial sobre `ponto` e índice por `categoria`.

**1. Raio com filtro e refinamento.**

```
função porRaio(centro, raio_m, limite):
    caixa = retanguloCircunscrito(centro, raio_m)       # tratando antimeridiano e polos
    candidatos = indice.consultaPorRetangulo(caixa)     # falsos positivos permitidos
    resultado = []
    para c em candidatos:
        d = distanciaGeodesica(centro, c.ponto)
        se d <= raio_m: resultado.add((arredonda(d), c.id, c))
    ordena resultado por (d, id)
    retorna primeiros `limite` de resultado             # teto sempre aplicado
```

**2. k-NN incremental com filtro e teto de visitas.**

```
função proximos(centro, filtro, k, maxVisitas, cursor):
    # arred() é a mesma função na fila e no cursor: piso em metros, para que o limite inferior continue limite
    fila = FilaDePrioridade()                           # ordem: (dist, tipo, id); tipoRegiao < tipoCaixa < tipoObjeto
    fila.add(chave=(0, tipoRegiao, 0), indice.raiz)
    achados = []; visitas = 0; ultimoVisto = cursor; truncado = falso
    enquanto fila nao vazia:
        (dist, tipo, elem) = fila.removeMenor()         # em empate, tudo que ainda pode conter objeto sai antes
        se tipo == tipoRegiao:
            se cursor e arred(maiorDistancia(centro, elem.caixa)) < cursor.dist: continua   # tudo ali já foi visto
            para f em filhos(elem):
                t = tipoRegiao se f é nó, senão tipoCaixa
                fila.add(chave=(arred(menorDistancia(centro, f.caixa)), t, f.id), f)
        senão se tipo == tipoCaixa:
            fila.add(chave=(arred(distanciaExata(centro, elem)), tipoObjeto, elem.id), elem)
        senão:                                          # objeto com distância definitiva
            se cursor e (dist, elem.id) <= cursor: continua      # página anterior; não conta como visita
            visitas += 1; ultimoVisto = (dist, elem.id)
            se filtro(elem): achados.add((dist, elem))
            se len(achados) == k: para
            se visitas == maxVisitas: truncado = verdadeiro; para
    acabou = nao truncado e len(achados) < k
    retorna achados, proximoCursor = (nulo se acabou, senão ultimoVisto), truncado
```

**3. k-NN por anéis em grade, com parada correta.**

```
função knnPorAneis(centro, k, maxAneis):
    celula0 = celulaDe(centro)
    lado = menorLadoMetricoDaCelula(celula0, margemDeLatitude=true)
    desloc = distanciaDeCentroAteBordaMaisProxima(centro, celula0)
    melhores = heapMax(k)
    para r em 0..maxAneis:
        para cel em aneis(celula0, r):
            para o em objetosDe(cel): melhores.add(distancia(centro, o), o.id)
        garantido = r * lado + desloc                    # nada não visto está mais perto que isto
        se melhores.cheio() e melhores.maior() <= garantido: para
    retorna melhores ordenados por (d, id)
```

**4. Pré-filtro geométrico e reordenação por deslocamento.**

```
função maisPertoPorDeslocamento(origem, k, m, vMax):
    cand, resto, _ = proximos(origem, filtro=Verdadeiro, k=m, cursor=nulo)   # m candidatos por distância geométrica
    melhores = heapMax(k)                                # guarda só os k menores (tempo, id)
    provado = (resto é nulo)                             # nulo = não há objeto além dos candidatos
    para (dist, c) em cand:                              # em ordem de distância geométrica
        limiteInferiorTempo = dist / vMax                # vMax = maior velocidade de QUALQUER aresta do perfil
        se melhores.cheio() e limiteInferiorTempo >= melhores.maiorTempo(): provado = verdadeiro; para
        melhores.add(tempoDeslocamento(origem, c), c.id, c)   # chamada cara; usar matriz em lote; descarta o pior ao passar de k
    retorna melhores por (tempo, id), provado            # provado = falso: pode haver opção mais rápida além de m
```

**5. Ranqueamento combinado com limite superior.**

```
escore(o) = a * (1 - d / D) + b * nota(o)                # nota em [0, 1]; D = raio máximo
# Para os objetos ainda não vistos (distância >= dAtual), o melhor escore possível é:
limiteSuperior = a * (1 - dAtual / D) + b * 1
# Parar quando o k-ésimo escore atual >= limiteSuperior.
```

## Referências

**Livros**
- Hanan Samet, *Foundations of Multidimensional and Metric Data Structures*, seção sobre busca de vizinhos mais próximos e ordenação por distância — não aberto (não aberto: citado por conhecimento consolidado) — embasa: fila de prioridade com regiões e objetos, limite inferior de distância e k-NN incremental; confirmado nas fontes abertas do mesmo autor e na postagem de blog abaixo.
- Alex Xu e Sahn Lam, *System Design Interview – An Insider's Guide: Volume 2*, capítulo 1 (Proximity Service) — não aberto (não aberto: citado por conhecimento consolidado); notas de leitura abertas em https://spawn08.github.io/system-design-interview/software_system_design/proximity_service/ — embasa: grade por prefixo, consulta nas células vizinhas, refino por distância real, densidade desigual e escolha entre grade, árvore quadrática e células hierárquicas.

**Artigos/papers**
- Gísli R. Hjaltason e Hanan Samet, *Ranking in Spatial Databases*, 4th Symposium on Spatial Databases, 1995 — https://www.cs.umd.edu/users/hjs/pubs/incnear.pdf — embasa: algoritmo incremental com fila de prioridade, chave de região como menor distância, ordem região antes de objeto em empate, limite do tamanho da fila e reenfileiramento de objetos com extensão.
- Nick Roussopoulos, Stephen Kelley e Frédéric Vincent, *Nearest Neighbor Queries*, SIGMOD 1995 — https://infolab.usc.edu/csci585/Spring2010/den_ar/nn.pdf — embasa: busca em profundidade com poda por limite inferior (MINDIST) e superior (MINMAXDIST) de distância a caixas.

**Blogs**
- Derrick (blog de desenvolvedores da Microsoft), *K-nearest neighbor spatial search* — https://learn.microsoft.com/en-us/archive/blogs/devdev/k-nearest-neighbor-spatial-search — embasa: descrição passo a passo do k-NN incremental, paginação "próximos 10" e uso quando filtros posteriores tornam o k desconhecido.
- Paul Ramsey e outros, lista de desenvolvimento do PostGIS, *KNN and Semantics* (2011) — https://lists.osgeo.org/pipermail/postgis-devel/2011-September/015237.html — embasa: ordenação por caixa envolvente versus distância exata, reordenação de um conjunto maior que k e uso da extensão dos k mais próximos como limite.
- ByteByteGo, *Proximity Service* — https://blog.bytebytego.com/p/proximity-service — embasa: motivo para não calcular a distância para todos os registros, índice por prefixo de grade e limitação por densidade desigual.

**Sites/guias de referência**
- Documentação do PostGIS, operador de distância para vizinho mais próximo — https://postgis.net/docs/geometry_distance_knn.html — embasa: ordenação indexada exige um dos lados constante, a distância de geografia é esférica, e o padrão de reordenar com limite maior.
- Oficina de introdução ao PostGIS, *Nearest-Neighbor Searching* — https://postgis.net/workshops/postgis-intro/knn.html — embasa: ordenar por distância com limite usa o índice, verificar o plano de execução e o padrão de junção lateral para vizinho por linha.
