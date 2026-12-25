---
assunto: geoespacial-e-localizacao
topico: grafos-viarios-e-calculo-de-rotas
resumo: "Como modelar a malha viária como grafo direcionado com restrições de conversão e perfis por modo, e como calcular caminhos mínimos em escala de país: Dijkstra, A* com marcos, hierarquias de contração e partição com sobreposições customizáveis, ligação de coordenada à via, rotas alternativas, roteamento com horários e codificação compacta da geometria."
quando_ler: "ao projetar ou escolher um motor de rotas, ao modelar vias, mão única, proibições de conversão e restrições de veículo, ao decidir qual aceleração usar quando os pesos mudam com trânsito ou por usuário, ao ligar um ponto à via antes de rotear, ao gerar alternativas ou ao devolver a geometria da rota ao cliente"
relacionados: [geoespacial-e-localizacao/01-fundamentos-de-dados-geoespaciais, geoespacial-e-localizacao/02-modelos-de-dados-geograficos, geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/04-distancia-e-geometria-na-esfera-e-no-plano, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, geoespacial-e-localizacao/12-geocodificacao-direta-e-reversa, geoespacial-e-localizacao/13-dados-geograficos-de-referencia, geoespacial-e-localizacao/15-tempo-de-deslocamento-matrizes-e-isocronas, geoespacial-e-localizacao/16-roteirizacao-e-alocacao-espacial, geoespacial-e-localizacao/17-fontes-de-posicao-e-exatidao, geoespacial-e-localizacao/18-casamento-de-trajetoria-com-o-mapa, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais, escalabilidade-e-performance, apis-e-contratos, banco-de-dados/INDICE]
---
# Grafos viários e cálculo de rotas

## Conceitos

**Problema.** Dado um par origem-destino sobre uma rede viária, devolver o caminho de menor custo segundo uma função de custo (tempo, distância, mistura ponderada), a geometria percorrida e, opcionalmente, instruções. O problema é de caminho mínimo ponto a ponto em grafo direcionado com pesos não negativos. Estimativa de tempo para muitos pares, matrizes e isócronas ficam em [Tempo de deslocamento, matrizes e isócronas](./15-tempo-de-deslocamento-matrizes-e-isocronas.md). Ordem de múltiplas paradas e alocação de frota ficam em [Roteirização e alocação espacial](./16-roteirizacao-e-alocacao-espacial.md). Ajustar uma trilha de GPS à rede fica em [Casamento de trajetória com o mapa](./18-casamento-de-trajetoria-com-o-mapa.md).

**Grafo viário.** Vértices são pontos de decisão (cruzamentos, fins de via, mudanças de atributo relevantes). Arestas são trechos de via entre vértices, **sempre direcionadas**: uma via de mão dupla vira duas arestas, uma de mão única vira uma. Cada aresta carrega atributos: comprimento, classe funcional, velocidade, sentidos permitidos por modo, restrições físicas (altura, peso, largura), pedágio, superfície, e a geometria completa do trecho (pontos intermediários) separada da topologia. A fonte típica é um mapa colaborativo ou comercial, já tratado em [Dados geográficos de referência](./13-dados-geograficos-de-referencia.md). A geometria segue as regras de [Fundamentos](./01-fundamentos-de-dados-geoespaciais.md) e as medições, as de [Distância e geometria](./04-distancia-e-geometria-na-esfera-e-no-plano.md).

**Restrições de conversão.** Proibições e obrigações num cruzamento (não virar à esquerda, só seguir em frente, retorno proibido) são relações entre **duas arestas consecutivas**, não propriedades de um vértice. Um grafo em que o custo e a permissão ficam só em arestas e vértices simples não consegue expressar "entrar pela via A e sair pela via C é proibido, mas A para B e B para C são permitidos". Há duas representações:

- **Grafo expandido por arestas (baseado em arcos):** cada sentido de cada trecho vira um vértice; cada conversão permitida vira uma aresta entre dois desses vértices, com o custo da conversão (penalidade por ângulo, semáforo, retorno) embutido. Conversão proibida é simplesmente aresta ausente. Tem cerca de duas a três vezes mais elementos que o grafo simples, mas qualquer algoritmo de caminho mínimo funciona sem modificação.
- **Representação compacta (tabelas de conversão):** mantém os cruzamentos como vértices e associa a cada um uma tabela de custos de conversão entre arestas de entrada e de saída. Economiza memória porque tabelas idênticas são compartilhadas entre cruzamentos do mesmo tipo, mas exige adaptar cada algoritmo e algumas acelerações sofrem muito.

**Restrição com mais de um trecho no meio (via way).** Algumas proibições envolvem uma sequência: sair de A, passar por B e entrar em C. Em grafo expandido por arestas isso exige sequência de duas conversões; ou se duplica o vértice intermediário, ou se divide o trecho B em um vértice só para esse percurso. Parte dos motores só suporta restrição com um nó no meio.

**Perfis por modo e função de custo.** Um perfil decide, para cada aresta e cada conversão, se é transitável pelo modo (carro, caminhão, bicicleta, pedestre), qual a velocidade, quais penalidades se somam e quais classes de via se preferem ou evitam. O perfil **é** a função de custo: custo = tempo + fator × distância + penalidades (pedágio, balsa, via não pavimentada, conversão à esquerda). O grafo físico é um só; os perfis o projetam. Restrições de veículo (altura, peso, eixos, carga perigosa) mudam **quais arestas existem** para aquele veículo e variam por requisição. Por isso só podem ser aplicadas onde a estrutura de busca as conhece: num perfil pré-processado com a restrição, numa métrica customizada por classe de veículo ou numa busca sem aceleração, que testa cada aresta. Existe também pré-processamento adaptado, que guarda a restrição no próprio atalho. Não podem ser filtro sobre uma hierarquia construída sem elas: o atalho (u,w) resume u→v→w sem dizer que v→w tem limite de altura, e a busca de testemunha já descartou os caminhos que só seriam ótimos com a restrição.

**Dijkstra.** Mantém uma fila de prioridade ordenada pela distância acumulada, extrai o vértice mais próximo, fixa sua distância (propriedade de fixação de rótulo) e relaxa as arestas que saem dele. Exige pesos não negativos. Com fila binária custa O((V+A) log V); para ponto a ponto, para ao extrair o destino. Na rede da Europa Ocidental (18 milhões de vértices, 42 milhões de arcos) a busca unidirecional varre cerca de 9,3 milhões de vértices e leva da ordem de 2 segundos; a bidirecional varre cerca de metade. Isso é inviável para serviço interativo em escala de país. Bellman-Ford (rótulos corrigíveis) aceita pesos negativos, mas não há pesos negativos em estradas.

**A\*.** Dijkstra com um potencial π(v) que estima o custo restante até o destino; a prioridade vira dist(s,v)+π(v). Corretude exige potencial **viável**: custo(v,w) − π(v) + π(w) ≥ 0 em toda aresta. Estimativa por distância em linha reta dividida pela velocidade máxima da rede é viável, mas o limite é fraco e o ganho em estradas é pequeno ou nulo.

**A\* com marcos (ALT).** Pré-processamento escolhe poucos vértices-marco (de 8 a 16 é comum) e guarda a distância de cada marco a todos os vértices e de todos os vértices a cada marco. Pela desigualdade triangular, dist(u,t) ≥ dist(u,L) − dist(t,L) e dist(u,t) ≥ dist(L,t) − dist(L,u); toma-se o máximo sobre os marcos. É viável por construção, serve para qualquer grafo direcionado, usa memória linear com constante pequena e **tolera mudança de pesos** (basta recalcular as distâncias aos marcos, e pesos que só aumentam mantêm a viabilidade). A escolha dos marcos define a qualidade: marcos bem espaçados e próximos da borda do grafo funcionam melhor; a busca de marcos ótimos é NP-difícil. O ganho é moderado (ordem de grandeza menor que Dijkstra, não de milhares de vezes) e para uma fração das consultas é pequeno.

**Busca bidirecional com A\*.** Duas buscas, uma a partir da origem e outra, no grafo reverso, a partir do destino. Com potenciais independentes, o critério de parada padrão deixa de ser correto; as soluções são combinar os potenciais em (πf−πr)/2 e (πr−πf)/2 (consistentes) ou alterar o critério de parada.

**Hierarquias de contração (CH).** Ordenam os vértices por "importância" e os contraem do menos ao mais importante. Contrair v remove-o e acrescenta um **atalho** (u,w) para cada par de vizinhos em que o caminho u→v→w é o único mais curto; para decidir, roda-se uma **busca de testemunha** (busca local que procura caminho alternativo igual ou menor sem passar por v). O resultado é o grafo original mais atalhos. A consulta é bidirecional: a busca direta só segue arestas que sobem em importância e a reversa também sobe no grafo reverso; o vértice mais alto do caminho ótimo é visitado por ambas, e o mínimo da soma sobre vértices visitados por ambas é a distância. As buscas não param no primeiro encontro. Uma otimização é parar um vértice quando um vizinho mais importante já oferece caminho melhor até ele (stall-on-demand). Atalhos são desfeitos recursivamente para recuperar o caminho. Na Europa Ocidental: pré-processamento da ordem de minutos (5 min no survey, 2 min com 12 núcleos na instância com custo de tempo), cerca de 280 vértices varridos, 0,1 ms por consulta de distância, memória semelhante ou menor que o grafo original. Orientação da heurística de ordem: diferença de arestas (atalhos criados menos arestas removidas), uniformidade (vizinhos já contraídos, regiões de Voronoi), custo de contração e custo de consulta estimados. A busca de testemunha pode ser limitada (número de saltos, tamanho da busca): limitar nunca quebra a corretude, só adiciona atalhos desnecessários.

**Partição com sobreposições customizáveis (CRP, MLD).** Três fases. (1) **Pré-processamento independente da métrica:** particiona o grafo em células aninhadas em vários níveis, minimizando arestas entre células, e define a topologia das sobreposições: para cada célula, um clique entre seus vértices de fronteira. (2) **Customização:** recebe os pesos e calcula o custo dos arcos de cada clique, de baixo para cima e em paralelo (Dijkstra a partir de cada vértice de fronteira em cada célula, ou variantes mais rápidas). Na Europa Ocidental com custo de conversão e 12 núcleos, leva cerca de 0,4 s e ocupa pouco espaço extra por métrica. (3) **Consulta:** bidirecional no grafo formado pelas células de origem e destino em nível fino e pelas sobreposições dos níveis mais altos em todo o resto; cerca de 1,6 ms, ~2 800 vértices varridos. Desenhado para custos de conversão e para troca rápida de pesos.

**Variações de CH para pesos mutáveis.** (a) Reaproveitar a **ordem** dos vértices ao mudar os pesos (perfil de carro para caminhão) e refazer só a construção de atalhos: hierarquias quase tão boas. (b) Hierarquias customizáveis: ordem independente da métrica, derivada de um separador de grafo, e fase de customização separada, como no CRP. (c) Para poucas arestas alteradas por trânsito, consultas que combinam hierarquia e busca local ao redor das arestas alteradas.

**Compromissos medidos (Europa Ocidental, survey de 2015).** Dijkstra: sem pré-processamento, ~2,2 s. CRP: ~1 h de pré-processamento independente de métrica, 0,9 GiB, 1,65 ms. CH: 5 min, 0,4 GiB, 0,11 ms. Há técnicas ainda mais rápidas (marcação por flags de arco, rotulagem de hubs, nós de trânsito) com consulta de microssegundos e memória de gigabytes, mas com pré-processamento mais pesado e **pouca capacidade de atualização**. Não há melhor técnica: a escolha é sobre o eixo que o produto precisa.

**Ligação de coordenada à aresta (snapping / map matching de ponto único).** A coordenada do usuário não está no grafo. Antes de rotear, localiza-se o segmento de aresta mais próximo, projeta-se a coordenada sobre ele e cria-se um **vértice virtual** que divide a aresta em duas partes com custos proporcionais ao ponto de projeção. O candidato vem de um índice espacial sobre os segmentos ([Indexação espacial por árvores](./06-indexacao-espacial-por-arvores.md), [Consultas de proximidade](./08-consultas-de-proximidade-e-vizinhos-mais-proximos.md)). Múltiplos candidatos por ponto (vizinhos mais próximos até um raio) e filtros por direção do veículo, por classe de via e por modo evitam as falhas clássicas listadas em Antipadrões. A incerteza vinda do receptor está em [Fontes de posição e exatidão](./17-fontes-de-posicao-e-exatidao.md).

**Rotas alternativas.** Não basta pegar o segundo menor caminho: ele quase sempre é o caminho ótimo com um desvio de um cruzamento. Alternativa útil é **admissível**: (1) pouco compartilhamento com o caminho ótimo (≤ γ·custo, tipicamente γ = 80%), (2) **localmente ótima** com T = α·custo (todo subcaminho de comprimento até T é caminho mínimo; α ≈ 25%) e (3) **estiramento uniformemente limitado** ((1+ε), ε ≈ 25%). O método de **via única** une dois caminhos mínimos s→v e v→t por um vértice candidato v, obtido da interseção das duas árvores de busca, filtra por compartilhamento e teste local, e ordena por estiramento, compartilhamento e otimalidade local; encontra ao menos uma alternativa admissível em ~95% das consultas. Alternativas também podem ser representadas como um pequeno grafo de alternativas, em vez de lista de caminhos.

**Pontos intermediários e restrições na consulta.** Rota com paradas em ordem fixa é a concatenação de caminhos mínimos entre pontos consecutivos; a escolha da ordem é outro problema ([Roteirização e alocação espacial](./16-roteirizacao-e-alocacao-espacial.md)). Restrições dinâmicas (evitar classe de via, evitar polígono, dimensões do veículo) alteram a função de custo por requisição e são o caso difícil para as acelerações com pré-processamento.

**Roteamento multimodal e com horários.** Transporte público é dependente do tempo e multicritério (tempo de chegada, número de baldeações, custo). Os modelos básicos são: **grafo expandido no tempo** (um vértice por evento de partida e de chegada; arestas de viagem e de espera; resolve-se com Dijkstra, ou em tempo linear em ordem topológica); **grafo dependente do tempo** (vértices são paradas; o custo da aresta é função do horário de entrada, com propriedade FIFO; Dijkstra continua válido avaliando o custo no instante de chegada ao vértice); e **modelo por frequência**. O formato aberto de horários descreve paradas, linhas, viagens, horários por parada, calendário e exceções, transferências com tempo mínimo e frequências. Há algoritmos que varrem um vetor de conexões ordenado por horário de partida, sem grafo explícito. O multimodal combina esse grafo com caminhada e carro; é o problema mais difícil e frequentemente usa soluções aproximadas.

**Geometria da rota.** A resposta carrega a sequência de pontos percorridos. Para reduzir banda: simplificar sem alterar a topologia visível e **codificar a polilinha**: guardar o primeiro ponto absoluto e os demais como diferença em relação ao anterior, em inteiros com precisão fixa (5 ou 6 casas decimais), com mapeamento zigue-zague para o sinal e emissão em blocos de 5 bits com bit de continuação, convertidos em caracteres imprimíveis. O formato de uso corrente grava **latitude antes de longitude**, exceção à regra de longitude primeiro nos formatos de intercâmbio. Perde a precisão além da casa escolhida; é comum 6 casas para evitar deslocamentos visíveis em zoom alto.

## Regras

1. **DEVE** modelar arestas como direcionadas, uma por sentido permitido. Porque: mão única e custos assimétricos (subida, semáforo) não existem em grafo não direcionado.
2. **DEVE** representar proibições e obrigações de conversão como relações entre arestas (grafo expandido por arestas ou tabelas de conversão), nunca como atributo de vértice. Porque: a regra só faz sentido para o par entrada-saída.
3. **DEVE** tratar uma obrigação ("só em frente") como proibição de todas as outras saídas daquela entrada. Porque: o grafo só representa conversões permitidas e ausências.
4. **DEVE** separar topologia e geometria: o algoritmo de caminho mínimo opera no grafo sem pontos intermediários e a geometria é recuperada depois. Porque: reduz memória e melhora localidade de cache na busca.
5. **DEVE** garantir pesos não negativos e, para A*, potencial viável. Porque: Dijkstra e A* retornam resultado errado se violado, sem sinalizar erro.
6. **DEVE** definir perfil como conjunto fechado: filtro de acesso por modo, velocidade, penalidades por aresta e por conversão, em versão numerada. Porque: o perfil faz parte da definição de "rota correta" e muda o pré-processamento.
7. **DEVE** vincular qualquer pré-processamento à tripla (grafo, topologia do perfil, métrica) que o gerou, e rejeitar consultas que usem uma tripla diferente. Porque: hierarquias e marcos são válidos apenas para os pesos com que foram construídos.
8. **DEVE** ligar origem e destino a arestas por projeção sobre o segmento e criar vértice virtual com custos fracionários, não ao vértice mais próximo. Porque: o vértice mais próximo pode estar do outro lado de uma barreira e ignora o ponto exato na via.
9. **DEVE** considerar sentido de deslocamento e permissões do modo ao ligar o ponto: não ligar a aresta que o modo não pode usar. Porque: um ponto pode cair numa ciclovia, escada ou via de serviço.
10. **DEVE** limitar a distância máxima de ligação e responder com erro explícito quando nenhuma aresta transitável estiver dentro do raio. Porque: rota partindo de um ponto no meio de um lago ou de uma área fechada é silenciosamente enganosa.
11. **DEVERIA** considerar mais de um candidato de ligação por ponto (por exemplo, as duas vias paralelas mais próximas) e escolher o par de menor custo total. Porque: o mais próximo geometricamente nem sempre é o correto numa rodovia com via lateral.
12. **DEVERIA** usar hierarquias de contração quando os pesos são estáveis e o número de perfis é pequeno e conhecido. Porque: consulta de décimos de milissegundo com memória baixa e pré-processamento de minutos.
13. **DEVERIA** usar partição com sobreposições customizáveis (ou hierarquia customizável) quando os pesos mudam com frequência (trânsito, bloqueios) ou há muitos perfis. Porque: separa a fase pesada (topologia, uma vez) da fase leve (pesos, segundos).
14. **DEVERIA** usar A* com marcos como acelerador simples quando há atualização frequente de pesos e memória disponível, ou quando o requisito é o menor custo operacional. Porque: re-cálculo só de distâncias aos marcos; ganho menor, mas sem estrutura complexa.
15. **DEVE** aplicar restrição de veículo (altura, peso, carga perigosa) **durante** a busca e só em estrutura que a suporte: (a) perfil pré-processado por classe de restrição; (b) aceleração customizável, com uma métrica por classe em que aresta vedada tem custo infinito; (c) busca sem aceleração, com teste em cada aresta, para combinação que nenhuma classe cobre. A classe é arredondada para o lado restritivo (3,9 m usa a classe de 4,0 m). **NÃO** filtrar atalho nem só conferir a rota depois de pronta. Porque: o atalho esconde a aresta proibida e a conferência posterior recusa a rota sem ter alternativa; é erro que põe caminhão sob viaduto baixo. Preferência leve por requisição (evitar pedágio) pode reordenar alternativas depois da consulta, porque errar nela não é inseguro.
16. **DEVERIA** gerar alternativas por via única com filtros de compartilhamento, otimalidade local e estiramento, e devolver no máximo 2 ou 3. Porque: mais que isso, as alternativas são variações triviais e o usuário não consegue distingui-las.
17. **DEVERIA** devolver a geometria codificada em diferenças com precisão **e ordem dos eixos** explícitas no contrato da API. Porque: o cliente decodifica com a precisão ou a ordem errada e a rota aparece deslocada ou espelhada.
18. **DEVERIA** carregar o grafo em memória, em estruturas contíguas e somente leitura, e trocar de versão por troca atômica de ponteiro. Porque: busca em grafo é limitada por latência de memória e atualização parcial no meio de consultas gera resultados inconsistentes.
19. **EVITAR** usar distância em linha reta como estimativa de rota. Porque: rios, rodovias sem acesso e mão única fazem a razão entre rota e linha reta variar de 1 a mais de 5 vezes.
20. **EVITAR** resolver restrições de conversão adicionando penalidades enormes no peso do vértice. Porque: o custo alto distorce rotas e não impede a conversão em rotas longas.
21. **EVITAR** reexecutar o pré-processamento inteiro por mudança de trânsito. Porque: se a técnica exige horas de pré-processamento por métrica, ela não serve para pesos mutáveis.
22. **EVITAR** projetar um "motor de rotas" próprio quando um componente maduro de código aberto já cobre o perfil. Porque: o núcleo é simples, mas dados, perfis, conversões, linguagem de instruções e casos de borda consomem anos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Rede local pequena (cidade, até alguns milhões de arestas), poucas consultas por segundo | Dijkstra bidirecional ou A* com potencial simples, sem pré-processamento | Escolha uma aceleração conforme as linhas abaixo |
| Escala de país ou continente, pesos estáveis, perfis fixos e poucos | Hierarquias de contração por perfil | Linha seguinte |
| Pesos mudam por trânsito ou bloqueio em intervalos de minutos, ou há muitos perfis | Partição com sobreposições customizáveis (customização em segundos) | Hierarquia customizável |
| Restrição de veículo por requisição (altura, peso, carga perigosa) | Classes de restrição, cada uma com perfil pré-processado (poucas classes, pesos estáveis) ou métrica customizada (muitas classes, pesos mutáveis) | Combinação fora das classes: busca sem aceleração com teste por aresta |
| Preferência leve por usuário ou requisição (menos pedágio, via mais larga) | Perfil base acelerado e reordenação das alternativas | Busca com marcos com os pesos da requisição, se eles só aumentam; reconstrução por usuário só se o volume justificar |
| Memória é restrição forte e o requisito é só "mais rápido que o básico" | A* com marcos | Hierarquias de contração |
| Consultas de distância em volume (muitos pares) | Hierarquias de contração com busca por baldes | Ver [Tempo de deslocamento, matrizes e isócronas](./15-tempo-de-deslocamento-matrizes-e-isocronas.md) |
| Há custo de conversão e proibições | Grafo expandido por arestas; aceitar o aumento de memória | Tabelas de conversão compartilhadas, se a técnica de aceleração suportar |
| Conversão proibida só para alguns modos (caminhão sim, carro não) | Grafo expandido por perfil de acessibilidade, ou conversão marcada com modos de exceção | Duplicar o grafo por modo |
| Alternativas pedidas | Via única com filtros de admissibilidade; 2 a 3 alternativas | Dijkstra com penalização das arestas da rota ótima (mais barato, qualidade menor) |
| Dados de horários de transporte público disponíveis | Grafo expandido no tempo para modelo simples; varredura de conexões para consultas de chegada mais cedo | Grafo dependente do tempo, se o volume de horários tornar o expandido grande demais |
| Origem ou destino sem aresta transitável dentro do raio | Responder erro com o motivo e, se o produto permitir, oferecer ponto mais próximo transitável confirmado pelo usuário | Nunca escolher silenciosamente uma via distante |
| Cliente móvel com banda limitada | Geometria codificada em diferenças; instruções só quando solicitadas | Devolver pontos brutos apenas para depuração |

> Nota (posição minoritária): parte da literatura de motores em produção prefere hierarquias de contração mesmo com pesos mutáveis, refazendo o pré-processamento em lote (de hora em hora) e aceitando defasagem de trânsito, porque a consulta é a mais barata e a infraestrutura mais simples. A posição dominante em serviços com trânsito em tempo real é separar topologia de pesos (partição ou hierarquia customizável). Quando o requisito de atualização é de horas, a minoritária é válida e mais simples.

> Nota (posição minoritária): alguns motores aceitam ignorar custos de conversão para estimar tempo (ordenar pontos de interesse), porque a diferença é pequena para ranqueamento. Para instruções de navegação e restrição legal, o custo e a proibição de conversão são obrigatórios.

## Checklist

**Ao planejar**
- [ ] Definir modos de deslocamento e perfis suportados; cada perfil com filtro de acesso, velocidades, penalidades e conversões.
- [ ] Decidir se há restrições de veículo (altura, peso) e se vêm na requisição; definir as classes de restrição e a estrutura de cada uma.
- [ ] Definir fonte do grafo, formato de importação, licença e cadência de atualização ([Dados geográficos de referência](./13-dados-geograficos-de-referencia.md)).
- [ ] Definir escala: tamanho da malha, consultas por segundo, latência alvo (p95), memória por réplica.
- [ ] Definir frequência de mudança de pesos (estáticos, trânsito por minutos, por usuário) e escolher a técnica de aceleração de acordo.
- [ ] Decidir representação de conversões (grafo expandido ou tabelas).
- [ ] Definir política de ligação do ponto à via: raio máximo, candidatos múltiplos, filtro por modo e direção.
- [ ] Definir contrato de resposta: geometria codificada, precisão e ordem dos eixos, instruções, duração, distância, avisos, versão do grafo.
- [ ] Definir se há alternativas e quantas; definir parâmetros de admissibilidade.
- [ ] Se o motor de rotas é contratado, tratar origem e destino de pessoa como dado entregue a fornecedor ([24](./24-privacidade-de-dados-de-localizacao.md), regra 24).
- [ ] Decidir se há transporte público e de onde vêm os horários.
- [ ] Planejar atualização de versão do grafo com troca atômica e a política de réplicas.

**Ao revisar**
- [ ] Arestas direcionadas; mão única respeitada; aresta reversa só para sentido permitido.
- [ ] Conversões proibidas testadas com casos reais (retorno, conversão à esquerda, via com sequência).
- [ ] Pesos não negativos; potencial de A* viável; testes de consistência entre o resultado acelerado e Dijkstra simples em amostra aleatória de pares.
- [ ] Pré-processamento associado à versão do grafo e do perfil; consulta recusada se discordar.
- [ ] Restrição de veículo testada contra Dijkstra com filtro por aresta: a rota acelerada da classe não passa por aresta vedada e existe sempre que a de referência existe.
- [ ] Ligação ao segmento por projeção e com vértice virtual; casos de borda: ponto sobre a aresta, ponto no extremo, ponto fora do raio.
- [ ] Origem e destino na mesma aresta (mesmo sentido e sentido contrário) tratados.
- [ ] Rota entre componentes desconexos devolve erro explícito, não rota vazia.
- [ ] Alternativas filtradas por admissibilidade; nenhuma alternativa que seja só variação local.
- [ ] Geometria codificada com precisão documentada; teste de ida e volta (codifica, decodifica, compara com tolerância).
- [ ] Teste de regressão com pares de referência (rota, duração, distância) rodando a cada nova versão do grafo.
- [ ] Limites e timeouts por requisição; rejeição de requisições com número excessivo de pontos intermediários.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Rota cruza proibição de conversão ou segue contramão | Representar conversões como relação entre arestas; auditar importação de restrições; testar com pares conhecidos |
| Origem ligada ao vértice mais próximo e rota começa com um desvio visível | Ligar por projeção ao segmento e criar vértice virtual |
| Ponto de partida num acesso privado, escada ou ciclovia gera rota de carro absurda | Filtrar candidatos de ligação pelo modo do perfil; marcar arestas que não podem ser início ou fim |
| Em rodovia, o ponto cai na via lateral paralela e a rota manda sair e voltar | Usar direção do veículo e múltiplos candidatos; ponderar pelo custo total |
| Destino na outra margem de um rio, mas ligado à via ribeirinha mais próxima | Limitar raio e validar com a tolerância do geocodificador ([Geocodificação](./12-geocodificacao-direta-e-reversa.md)) |
| Rota some em área pequena isolada (ilha de conectividade) | Calcular componentes fortemente conexas na importação e descartar ou rotular as pequenas para ligação |
| Pré-processamento refeito por hora para refletir trânsito, com fila de horas | Trocar para técnica com customização rápida de pesos |
| Pesos de trânsito aplicados só na ordem das arestas importantes; rotas curtas ignoram o trânsito | Aplicar pesos em todas as arestas e recalcular as sobreposições, não só as arterias |
| Resultado acelerado diferente de Dijkstra em casos raros | Há erro na construção (atalho faltando, potencial inviável); rodar comparação automática e bloquear a versão |
| Alternativa é a rota ótima com um quarteirão de desvio | Usar via única com limite de compartilhamento e otimalidade local |
| Alternativas mais lentas que 1,5 vez a ótima | Impor estiramento máximo |
| A rota "muda" entre duas requisições idênticas | Desempate determinístico entre caminhos de mesmo custo e versionamento do grafo |
| Geometria da rota "pula" ou fica deslocada no mapa | Precisão ou ordem dos eixos divergentes entre codificação e decodificação; documentar no contrato e testar |
| Duração calculada por distância ÷ velocidade média fixa | Custo por aresta com velocidade da classe e penalidades de conversão; estimativa em [outro tópico](./15-tempo-de-deslocamento-matrizes-e-isocronas.md) |
| Restrições de caminhão (altura, peso) ignoradas ou aplicadas por filtro depois da rota | Aplicar a restrição durante a busca, em estrutura construída ou customizada para a classe do veículo, ou em busca sem aceleração (regra 15) |
| Filtro de veículo passado à consulta de uma hierarquia construída sem a restrição | O atalho não carrega os limites das arestas que resume; usar a estrutura da classe |
| Mesmo tamanho de resposta para clientes diferentes, com passo a passo que ninguém lê | Instruções sob demanda e geometria simplificada para visão geral |
| Motor de rotas implementado do zero para um único país | Reutilizar componente maduro; focar em perfis, dados e integração |
| Rotas calculadas com distância euclidiana em graus | Projeção adequada ou fórmula esférica ([Distância e geometria](./04-distancia-e-geometria-na-esfera-e-no-plano.md)) |
| Grafo carregado de arquivo a cada requisição | Carregar uma vez, imutável, com troca atômica na atualização |

## Exemplo agnóstico

Esquema neutro do grafo expandido por arestas e da consulta com vértices virtuais.

```
# Importação
para cada trecho T de via com sentidos permitidos S(T, modo):
    para cada sentido s em S:
        criar vértice-aresta E(T, s)  com comprimento, velocidade, atributos

para cada cruzamento X:
    para cada par (entrada e, saída f) de vértices-aresta que se encontram em X:
        se conversão(e, f) é proibida por restrição        -> não criar aresta
        senão se existe obrigação em e e f não a cumpre    -> não criar aresta
        senão criar aresta (e -> f) com
            custo = tempo_percurso(e) + penalidade_conversao(ângulo, semáforo, retorno)

# Consulta
função rota(origem, destino, perfil, restrições_veículo):
    a = ligar(origem,  perfil, restrições_veículo, raio_max=R, k=3)     # candidatos por projeção em aresta permitida
    b = ligar(destino, perfil, restrições_veículo, raio_max=R, k=3)
    se a vazio ou b vazio: retornar ERRO(sem_via_transitavel)

    para cada candidato c em a ∪ b:
        criar vértice virtual v_c dividindo a aresta de c em duas partes
        com custo proporcional à posição de projeção (fração f_c)

    classe = classe_que_cobre(restrições_veículo)    # arredonda para o lado restritivo; nulo se nenhuma cobre
    se classe existe:
        # perfil pré-processado ou métrica customizada em que as arestas vedadas à classe já não existem
        estrutura = índice_pré_processado(grafo.versão, perfil.id, classe, métrica.versão)
        se estrutura ausente ou de versão diferente: retornar ERRO(preprocessamento_incompatível)
        resultado = busca_acelerada(estrutura, fontes=virtuais(a), alvos=virtuais(b))   # sem filtro
        caminho = desfazer_atalhos(resultado.caminho)
    senão:
        resultado = busca_sem_aceleração(grafo, perfil, fontes=virtuais(a), alvos=virtuais(b),
                                         aceita_aresta = respeita(restrições_veículo))
        caminho = resultado.caminho
    se resultado vazio: retornar ERRO(sem_rota_para_o_veículo)
    garantir que nenhuma aresta de caminho viola restrições_veículo   # defesa: violação é defeito da estrutura, alarma e não responde
    geometria = concatenar_geometrias(caminho)  # com trechos parciais nas pontas
    retornar { custo, duração, distância, geometria_codificada(geometria, precisão=6),
               versão_grafo }

# Alternativa por via única
função alternativas(s, t, γ=0.8, α=0.25, ε=0.25, máx=2):
    ótimo = caminho_mínimo(s, t)
    árvore_f = busca_direta(s);  árvore_r = busca_reversa(t)
    candidatos = { v : v visitado pelas duas buscas }
    para v em candidatos:
        P = caminho(s -> v) + caminho(v -> t)
        se comprimento(P) > (1+ε) * comprimento(ótimo):           continuar
        se compartilhado(P, ótimo) > γ * comprimento(ótimo):      continuar
        se não localmente_ótimo(P, T=α * comprimento(ótimo)):     continuar
        guardar P
    ordenar por (estiramento, compartilhamento, -otimalidade_local)
    escolher sucessivamente, exigindo que cada nova alternativa tenha
        compartilhamento <= γ com a união das já escolhidas
    retornar até 'máx' caminhos

# Codificação de polilinha
função codificar(pontos, precisão):                      # cada ponto na ordem (lat, lon) do formato
    anterior = (0, 0);  saída = ""
    para p em pontos:
        d = inteiro(arredondar(p * 10^precisão)) - anterior
        para cada componente x em d:
            z = (x << 1) XOR (x >> 63)                  # zigue-zague
            enquanto z >= 32: saída += char(((z & 31) | 32) + 63); z >>= 5
            saída += char(z + 63)
        anterior = anterior + d
    retornar saída
```

## Referências

**Livros**
- Robert Sedgewick e Kevin Wayne, *Algorithms* (4ª ed.), seção 4.4 "Shortest Paths" (site do livro, mantido pelos autores) — https://algs4.cs.princeton.edu/44sp/ — embasa: relaxamento de arestas, Dijkstra, condições de otimalidade, pesos não negativos, Bellman-Ford, complexidade O(E log V).
- Cormen, Leiserson, Rivest e Stein, *Introduction to Algorithms*, capítulos de caminhos mínimos de fonte única (não aberto: citado por conhecimento consolidado) — embasa: corretude de Dijkstra e propriedade de subestrutura ótima; a regra vem confirmada pela fonte aberta acima e pelo survey de 2016.

**Artigos/papers**
- Bast, Delling, Goldberg, Müller-Hannemann, Pajor, Sanders, Wagner e Werneck, *Route Planning in Transportation Networks* (2016) — https://arxiv.org/pdf/1504.05140 (resumo em https://arxiv.org/abs/1504.05140) — embasa: Dijkstra e bidirecional, A*, ALT, CH, CRP, tabela comparativa de compromissos, grafo expandido por arestas versus tabelas de conversão, alternativas, modelos de horários (expandido no tempo, dependente do tempo, frequência), varredura de conexões, atualização de pesos; restrição por tipo de veículo aplicada por pré-processamento adaptado ou por atualização de métrica (seção 2.7.5).
- Geisberger, Sanders, Schultes e Delling, *Contraction Hierarchies: Faster and Simpler Hierarchical Routing in Road Networks* (2008) — https://ae.iti.kit.edu/1536.php (PDF aberto a partir desta página) — embasa: contração de vértices, atalhos, busca de testemunha com limites, ordem por diferença de arestas e uniformidade, consulta bidirecional ascendente, stall-on-demand, reaproveitamento da ordem com novos pesos.
- Goldberg e Harrelson, *Computing the Shortest Path: A\* Search Meets Graph Theory* (2005) — https://www.cs.princeton.edu/courses/archive/spring06/cos423/Handouts/GH05.pdf — embasa: ALT, desigualdade triangular, potencial viável, escolha de marcos, A* bidirecional consistente.
- Abraham, Delling, Goldberg e Werneck, *Alternative Routes in Road Networks* (2010) — https://microsoft.com/en-us/research/wp-content/uploads/2010/01/alternativeSea2010.pdf — embasa: rotas admissíveis (compartilhamento γ, otimalidade local α, estiramento ε), caminhos de via única, parâmetros típicos.
- Delling, Goldberg, Pajor e Werneck, *Customizable Route Planning* (2011) — não aberto (o PDF não pôde ser baixado); o conteúdo foi confirmado pela seção correspondente do survey acima.

**Blogs**
- (nenhum)

**Sites/guias de referência**
- Project OSRM, wiki "Graph representation" — https://github.com/Project-OSRM/osrm-backend/wiki/Graph-representation — embasa: segmentos viram vértices por sentido, grafo expandido por arestas, penalidades de conversão, remoção de retornos e conversões proibidas.
- Project OSRM, documentação da API de rotas — https://project-osrm.org/docs/v5.24.0/api/ — embasa: parâmetros de ligação (raio, direção, tipo de ligação), alternativas não garantidas, exclusão de classes, geometria em polilinha com precisão 5 ou 6, dicas de ligação reaproveitáveis.
- OpenStreetMap Wiki, "Relation:restriction" — https://wiki.openstreetmap.org/wiki/Relation:restriction — embasa: proibições e obrigações, membros origem/via/destino, via com mais de um trecho, restrições por modo e condicionais, restrições implícitas.
- GraphHopper, documentação de perfis — https://github.com/graphhopper/graphhopper/blob/master/docs/core/profiles.md — embasa: perfis com custos de conversão, modo rápido com CH com perfis fixos, modo híbrido com marcos e condições de reaproveitamento, modo flexível por requisição.
- Google, "Encoded Polyline Algorithm Format" — https://developers.google.com/maps/documentation/utilities/polylinealgorithm — embasa: codificação por diferenças, latitude antes de longitude, precisão 1e5, zigue-zague, blocos de 5 bits, soma de 63.
- Referência GTFS (gtfs.org) e documentação do Valhalla — consultados e não abertos com sucesso (acesso negado ou página de redirecionamento); a descrição do formato de horários e dos parâmetros de custo por modo veio do survey acima e da documentação de perfis do GraphHopper.
