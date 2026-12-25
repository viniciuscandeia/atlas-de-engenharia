---
assunto: geoespacial-e-localizacao
topico: indexacao-espacial-por-arvores
resumo: "Como árvores de retângulos envolventes, de quadrantes e k-dimensionais aceleram consultas em duas ou mais dimensões, o padrão filtrar pelo retângulo e refinar pela geometria, o que degrada o índice e como confirmar que a consulta o usa."
quando_ler: "ao criar uma coluna de geometria ou de posição que será consultada por região, raio ou interseção, ao investigar consulta espacial lenta e ao escolher estrutura de índice para dados com alta taxa de atualização"
relacionados: [geoespacial-e-localizacao/01-fundamentos-de-dados-geoespaciais, geoespacial-e-localizacao/04-distancia-e-geometria-na-esfera-e-no-plano, geoespacial-e-localizacao/05-predicados-e-operacoes-espaciais, geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial, geoespacial-e-localizacao/19-rastreamento-em-tempo-real-e-ingestao-de-posicoes, banco-de-dados/09-indices, banco-de-dados/10-otimizacao-de-consultas]
---
# Indexação espacial por árvores

## Conceitos

### Por que o índice ordenado comum não serve

Índice ordenado unidimensional (árvore B) responde bem a igualdade e a intervalo sobre **uma** chave com ordem total. Posição tem duas ou mais dimensões e nenhuma ordem total preserva vizinhança: dois pontos próximos no plano podem ficar longe na ordenação, e dois pontos adjacentes na ordenação podem estar longe no plano.

Um índice composto em (latitude, longitude) ordena primeiro por latitude e só depois por longitude. Uma consulta "dentro do retângulo" ou "a até R metros de P" vira:

- faixa de latitude: seleciona uma **faixa horizontal inteira do planeta** (todas as longitudes). Só dentro dela a segunda coluna ajuda, e apenas se a faixa de longitude for contígua no índice;
- como a primeira coluna não é igualdade, a segunda não delimita um trecho contíguo do índice. O motor lê toda a faixa de latitude e filtra a longitude linha a linha;
- uma consulta por raio, além disso, é um círculo (na prática, uma elipse em graus): o índice só entregaria o retângulo circunscrito, e o resto da condição continua sendo avaliada linha a linha.

Dois índices separados (um por coluna) obrigam a interseção de dois conjuntos grandes, cada um com seletividade ruim isoladamente. Resultado: custo proporcional à faixa, não ao resultado. A solução é uma estrutura que particione o **plano** (ou o espaço) hierarquicamente, de modo que a busca descarte ramos inteiros por proximidade espacial.

### Princípio comum: ramificar e podar

Todas as estruturas deste tópico organizam os dados em árvore cujos nós cobrem regiões alinhadas aos eixos. A busca desce somente pelos nós cuja região intersecta a região da consulta (**ramificar e podar**). O custo médio de uma busca por intervalo tende a O(K log N), com K = tamanho do resultado e N = total de itens, contra O(N) da varredura completa. Não há garantia de pior caso para a maioria das variantes práticas; o desempenho real depende da qualidade do particionamento (sobreposição e cobertura vazia dos nós).

### Filtrar pelo retângulo envolvente e refinar pela geometria

O índice **não armazena a geometria**. Armazena o **retângulo envolvente mínimo** (REM, ou caixa delimitadora) de cada objeto. Toda consulta espacial indexada tem dois passos:

1. **Filtro (passo primário)**: o índice devolve os candidatos cujo REM satisfaz a relação com o REM da consulta. É barato, mas inexato: pode incluir falsos positivos (REMs que se sobrepõem sem que as geometrias se toquem). Não produz falsos negativos.
2. **Refinamento (passo secundário)**: o predicado exato (ver [predicados e operações espaciais](./05-predicados-e-operacoes-espaciais.md)) é avaliado sobre a geometria completa, somente nos candidatos.

O refinamento é a parte cara (geometrias com milhares de vértices). Por isso a qualidade do filtro, medida pela proporção de falsos positivos, decide o desempenho. Exemplo típico: uma linha diagonal longa tem REM enorme e quase vazio, e gera candidatos para muitas regiões que ela não toca. Para objetos pontuais, REM = o próprio ponto e não há falso positivo no filtro.

Consequência de projeto: um predicado só usa o índice quando o motor consegue expressá-lo em termos de REM. Distância é o caso clássico: "distância menor que D" exato exige calcular a distância a cada linha, sem usar o índice. A forma indexável é o predicado "dentro de distância D", que o motor traduz em "REM expandido de D" no filtro e distância exata no refinamento. Ver [distância na esfera e no plano](./04-distancia-e-geometria-na-esfera-e-no-plano.md) para o efeito da unidade (graus versus metros) na expansão.

### Árvore de retângulos envolventes (família R)

Árvore balanceada, paginada como a árvore B: cada nó guarda até M entradas e, exceto a raiz, pelo menos m (valor prático entre 30% e 50% de M). Entrada de nó interno = (REM do filho, ponteiro). Entrada de folha = (REM do objeto, identificador). Todas as folhas ficam na mesma profundidade.

Diferença decisiva em relação à árvore B: os REMs de nós irmãos **podem se sobrepor**, porque os objetos se sobrepõem e retângulos não se particionam em ordem total. Em uma busca por ponto ou região, todos os irmãos cujos REMs cobrem o alvo precisam ser visitados. Sobreposição e área vazia são as duas métricas de qualidade da árvore.

Operações:

- **Busca por intervalo**: desce da raiz por todo filho cujo REM intersecta a consulta.
- **Inserção**: desce escolhendo, em cada nível, o filho cujo REM **precisa crescer menos** para acomodar o novo objeto (desempate pela menor área). Variantes mais fortes minimizam o aumento de sobreposição nos níveis próximos às folhas. Se a folha estourar M entradas, **divide** em duas e a divisão pode propagar para cima. Se a raiz dividir, a altura cresce.
- **Remoção**: remove da folha e atualiza os REMs dos ancestrais. Nó que fica abaixo de m é dissolvido e suas entradas são reinseridas (ou, em implementações simplificadas, só se libera o nó quando fica vazio).

#### Políticas de divisão de nó

Dividir M+1 entradas em dois grupos é combinatório, então usam-se heurísticas:

| Política | Ideia | Efeito |
|---|---|---|
| Linear | Escolhe duas sementes distantes e distribui o resto em passada única | Mais rápida de calcular, estrutura de pior qualidade |
| Quadrática | Escolhe como sementes o par que desperdiça mais área e distribui por preferência de área | Referência clássica; qualidade melhor que a linear, custo O(M²) por divisão |
| Divisão orientada a sobreposição (família com reinserção forçada) | Escolhe o eixo e o ponto de corte que minimizam perímetro, depois sobreposição, depois área; antes de dividir, **reinsere à força** parte das entradas mais distantes do centro | Árvore mais compacta e com menos sobreposição, às custas de inserção mais cara |
| Sem sobreposição (variante que recorta objetos) | Divide de modo que irmãos não se sobreponham, duplicando objetos em vários nós | Busca por ponto visita um só caminho, mas há duplicatas e inserção mais complexa |

A reinserção forçada reorganiza a árvore durante a inserção e corrige decisões ruins tomadas com poucos dados: é a principal razão de a variante com reinserção superar a original em consultas. Parte das implementações de produção usa só a regra de divisão orientada a sobreposição e **omite** a reinserção por custo.

#### Carga em massa (construção por empacotamento)

Quando o conjunto é conhecido de antemão, construir a árvore **de baixo para cima por ordenação** é mais rápido (da ordem de 2 a 3 vezes que inserir um a um) e produz árvore melhor (da ordem de 20% a 30% de ganho em consultas, segundo medições de implementação de referência), com nós quase cheios (menos nós, menos altura):

- **Ordenação por uma coordenada** ("próximo em X"): ordena por um eixo e fatia em páginas. Simples, gera retângulos finos e compridos, ruim para consulta quadrada.
- **Empacotamento por curva de preenchimento de espaço**: ordena pelos valores de uma curva (ver [grades e curvas](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)) sobre os centros dos REMs e agrupa M em M. Bom para dados dinâmicos e fácil de implementar. Páginas ainda podem se sobrepor.
- **Ladrilhamento recursivo por ordenação** (fatia por X em faixas verticais, ordena cada faixa por Y, empacota): produz nós aproximadamente quadrados e, para pontos, folhas sem sobreposição. É o método clássico.
- **Divisão de cima para baixo com minimização de sobreposição**: escolhe os cortes da raiz para as folhas buscando reduzir sobreposição entre fatias. Melhora a variante anterior em dados irregulares.
- **Árvore com prioridade**: variante com limite teórico de pior caso ótimo, mas complexa e pouco usada na prática.

Limites da carga em massa: o ganho vale para a árvore **recém-construída**. Atualizações posteriores a degradam gradualmente (ver adiante). Carga em massa em árvore já populada funciona bem se os dados novos são agrupados espacialmente e piora a consulta se são espalhados.

> Nota (posição minoritária): a ordem de inserção em construção incremental também importa. Para índice construído por inserção sequencial, dados pré-ordenados por curva geram nós irregulares e esticados, e embaralhar a entrada produziu árvore mais balanceada e consultas da ordem de 10% mais rápidas em um teste de junção. Isso contraria a intuição de "ordenar sempre ajuda". A posição dominante continua sendo: **empacotamento por ordenação ao construir de uma vez; ordem aleatória só se a construção for incremental**. Resultado de uma medição de um conjunto de dados; meça no seu.

### Árvore de quadrantes

Divide o espaço (não os dados) recursivamente em quatro quadrantes iguais (oito octantes em três dimensões) até que cada célula tenha poucos itens ou profundidade máxima. É uma partição **disjunta** do espaço: um ponto pertence a exatamente uma célula.

Variantes:

- **De regiões** (por espaço): a subdivisão é fixa, independente da ordem de inserção. Profundidade depende da densidade e da resolução.
- **De pontos** (por dados): o ponto inserido define o centro da divisão. Forma depende da ordem de inserção e pode ficar desbalanceada.
- **Para retângulos e objetos com extensão**: um objeto que cruza fronteiras ou é guardado no menor nó que o contém inteiro (objetos grandes sobem para nós altos e são testados em toda consulta que passa ali), ou é duplicado em todas as células que toca (exige eliminar duplicatas no resultado).

Propriedades: simples de implementar, ótima para memória, partição disjunta (sem problema de sobreposição), mas **não balanceada**: dados concentrados geram ramos profundos. O fator de ramificação baixo (4) dá árvore alta, o que é ruim em disco e aceitável em memória. A forma da árvore está atrelada à resolução do espaço.

### Árvore k-dimensional

Árvore binária que divide os **dados** (não o espaço) por hiperplano alinhado a um eixo, alternando o eixo por nível e cortando, em geral, na mediana. Cada nó guarda um ponto.

- Construída da mediana para baixo a partir de um conjunto conhecido, fica balanceada: altura ≈ log₂ N.
- Muito compacta (um ponto por nó, sem retângulos armazenados) e rápida para busca por intervalo e por vizinhos mais próximos em pontos.
- Estática por natureza: inserção e remoção desbalanceiam. Reconstruir periodicamente ou usar variante com paginação adaptativa.
- Trata mal objetos com extensão (guarda pontos).
- Fator de ramificação 2: altura alta, com muitos acessos a páginas em disco. Brilha em memória.

### Índice generalizado de busca

Em vez de uma estrutura por tipo de dado, define-se **uma árvore balanceada genérica** (paginada, com concorrência e recuperação de falhas resolvidas uma vez) e um conjunto pequeno de operações que o tipo de dado fornece:

- **consistente**: o filtro da consulta pode ter resultados abaixo desta entrada? (poda)
- **união**: calcula a chave que cobre um conjunto de chaves (ex.: REM envolvente)
- **penalidade**: quanto custa inserir esta chave nesta subárvore? (escolha do ramo, ex.: aumento de área)
- **divisão**: reparte entradas de um nó cheio em dois grupos
- **compressão e descompressão** da chave armazenada
- opcionalmente distância (para ordenar por proximidade) e igualdade

Com essas operações a mesma estrutura vira árvore B (chave = faixa de valores), árvore R (chave = REM), índice de texto e outros. Variante com **partição do espaço** do mesmo arcabouço permite árvores **não balanceadas** de partição disjunta (quadrantes, k-dimensional, tries) com o mesmo mecanismo de operadores.

Pontos práticos: o índice espacial de muitos bancos relacionais é uma árvore R implementada sobre esse arcabouço, então herda dele registro de log, concorrência e suporte a consultas de proximidade. A qualidade da árvore é a dos métodos de penalidade e divisão escolhidos, que costumam ser os mais simples (divisão tipo Guttman, sem reinserção forçada). A existência do índice importa mais que sua otimalidade: um índice mediano vence a varredura completa por ordens de grandeza.

### Índice em memória versus em disco

| Aspecto | Em memória | Em disco/paginado |
|---|---|---|
| Custo dominante | Comparações e acesso a cache da CPU | Número de páginas lidas |
| Fator de ramificação | Pode ser baixo (2 a 16) | Alto (nó ≈ uma página; dezenas a centenas de entradas) |
| Boa escolha | Árvore k-dimensional, árvore de quadrantes, árvore R com nós pequenos | Árvore R paginada, índice generalizado, estruturas com alto fan-out |
| Atualização | Barata, reconstrução rápida | Cara: escrita de página, registro de log, bloqueios |
| Persistência | Reconstruída na partida ou aposentada | Durável, sobrevive a reinício |

Para conjuntos que cabem em memória e mudam pouco (camada de lojas, polígonos administrativos), construir uma árvore imutável em memória é a opção mais simples e rápida.

### Pontos versus objetos com extensão

| Dado | O que indexar | Estrutura típica |
|---|---|---|
| Pontos | O ponto | Árvore k-dimensional, árvore de quadrantes de pontos, árvore R empacotada |
| Linhas e polígonos | REM de cada objeto | Árvore R e variantes (guardam retângulos naturalmente) |
| Objetos de tamanhos muito heterogêneos | REM, mas considerar subdividir o objeto grande | Árvore R com objetos grandes fatiados, ou árvore de quadrantes com objeto no menor nó contenedor |

Estruturas de ponto não representam extensão sem artifício (transformar o retângulo em ponto de dimensão maior, duplicar entradas ou guardar no nó contenedor). Árvores R representam extensão por construção.

## Regras

1. **DEVE** indexar toda coluna espacial consultada por região, interseção, contenção, raio ou proximidade, assim que a tabela passar de alguns milhares de linhas. Porque: sem índice espacial a consulta lê todas as linhas e avalia a geometria exata em cada uma; e árvore B em coordenadas separadas não delimita região.
2. **DEVE** usar índice espacial adequado à dimensão do dado (duas dimensões para mapa plano, mais se o dado inclui altitude ou tempo como eixo de consulta). Porque: índice criado em menos dimensões do que a consulta usa não poda no eixo ausente.
3. **DEVE** escrever a consulta com predicados que o motor consegue converter em teste de REM (interseção, contenção, "dentro de distância"), e **não** com a função de distância exata comparada a um limite. Porque: comparar distância exata a um limite obriga a calcular a distância de toda linha e o índice não é usado.
4. **DEVE** garantir que a coluna e o literal de consulta estejam no mesmo sistema de referência e no mesmo tipo (geométrico ou geodésico). Porque: conversão aplicada à coluna na própria consulta impede o uso do índice, e referências diferentes dão resultado errado. Ver [sistemas de referência](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md).
5. **DEVE** verificar o plano de consulta com o otimizador (plano estimado e, melhor, executado) e confirmar que o nó de acesso é varredura pelo índice espacial, sobre a tabela esperada, com contagem de linhas estimada próxima da real. Porque: índice existente não implica índice usado.
6. **DEVE** manter estatísticas atualizadas depois de carga em massa ou de mudança grande de distribuição. Porque: o otimizador estima a seletividade espacial a partir de histograma da distribuição; estatística velha leva a escolher varredura completa ou o índice errado.
7. **DEVE** construir o índice depois da carga inicial, não antes, e com empacotamento por ordenação quando o motor oferecer. Porque: construir após a carga evita milhões de inserções individuais com divisões, e produz árvore mais compacta.
8. **DEVE** em produção criar ou recriar o índice sem bloquear escritas, quando o motor oferece essa modalidade. Porque: a construção é intensiva e o modo padrão bloqueia gravações na tabela.
9. **DEVERIA** reconstruir (ou reempacotar) o índice periodicamente em tabelas com atualização frequente de posição e medir a qualidade antes e depois. Porque: inserções e remoções repetidas degradam sobreposição e preenchimento dos nós.
10. **DEVERIA** reduzir o custo de escrita separando o dado que muda do dado que se consulta por região: manter posições "quentes" em estrutura em memória ou em tabela pequena e recriável, e persistir no índice durável só o que precisa de consulta espacial histórica. Porque: cada atualização de posição em índice paginado é remoção e inserção, com escrita de várias páginas e de log.
11. **DEVERIA** simplificar ou fatiar geometrias muito grandes antes de indexar quando o REM for muito maior que a geometria. Porque: REM grande e quase vazio gera falsos positivos e refinamentos caros.
12. **DEVERIA** ordenar fisicamente a tabela por proximidade espacial (curva de preenchimento) quando as consultas retornam muitas linhas vizinhas. Porque: linhas próximas no espaço passam a ficar nas mesmas páginas, o que reduz acessos aleatórios.
13. **DEVERIA** preferir árvore imutável em memória, construída por empacotamento, para camadas estáticas pequenas e consultadas intensamente. Porque: é mais simples, compacta e rápida que o índice do banco quando não há atualização.
14. **EVITAR** índice composto em latitude e longitude como substituto de índice espacial. Porque: poda só no primeiro eixo (ver Conceitos).
15. **EVITAR** o índice espacial em colunas pouco consultadas por região e em tabelas minúsculas. Porque: o otimizador preferirá varredura completa e o índice só custa escrita e espaço.
16. **EVITAR** confiar em "sequential scan desligado" como correção de produção. Porque: serve para diagnosticar se o otimizador consegue montar um plano com índice; o otimizador costuma saber melhor quando varredura é mais barata (consulta que devolve fração grande da tabela).
17. **EVITAR** usar o resultado do filtro por REM como resposta quando a pergunta é de geometria exata. Porque: o filtro inclui falsos positivos; a contagem só pelo REM superestima (em um exemplo de bairro, 49.821 pelo REM contra 26.718 pelo predicado exato).
18. **EVITAR** estruturas de ponto (árvore k-dimensional, quadrantes de pontos) para objetos com extensão sem estratégia explícita de duplicação ou nó contenedor. Porque: perdem objetos que cruzam fronteiras ou os duplicam no resultado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dado já está em banco relacional com extensão espacial e há linhas, polígonos ou mistura | Árvore R do próprio banco sobre o REM, predicados indexáveis e verificação do plano | Considere estrutura em memória na aplicação se o dado for pequeno e estático |
| Conjunto de pontos, cabe em memória, quase estático, consultas de intervalo e vizinhos | Árvore k-dimensional construída por mediana (ou árvore R empacotada) | Árvore R se houver atualização frequente |
| Dados mudam sempre e é preciso consulta por região ao vivo | Árvore R com inserção/remoção em memória, ou grade (ver [grades e curvas](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)) com atualização barata | Reconstruir a árvore em lote periódico se a defasagem for aceitável |
| Distribuição muito irregular (concentração urbana e vazio rural) | Estrutura que adapta ao dado (árvore R, árvore k-dimensional) | Árvore de quadrantes só se a profundidade máxima for limitada |
| Partição disjunta é requisito (sem sobreposição, sem visita múltipla) | Árvore de quadrantes ou k-dimensional | Árvore R com política que minimiza sobreposição |
| Conjunto grande, quase só de leitura, consulta devolve muitas linhas, e o índice precisa ser pequeno e barato de construir | Índice de resumo por blocos (retângulo por faixa de páginas) sobre tabela fisicamente ordenada | Árvore R, que lê menos páginas por consulta pequena |
| Conjunto conhecido de uma vez | Carga em massa por empacotamento | Inserção incremental com ordem embaralhada se for incremental e sem opção de empacotar |
| Objetos de tamanho muito desigual | Árvore R com objetos grandes fatiados | Aceitar candidatos extras e refinar |
| Vizinhos mais próximos são a consulta dominante | Mesma árvore com busca por fila de prioridade (ver [vizinhos mais próximos](./08-consultas-de-proximidade-e-vizinhos-mais-proximos.md)) | Grade de células com expansão em anéis |
| Posição de alta dimensão (embeddings) | Fora do escopo: ver [ia-como-componente](../ia-como-componente/) | |
| Consulta devolve fração grande da tabela | Deixar o otimizador escolher varredura completa | Revisar a necessidade de ler tantas linhas (agregar, paginar) |
| Junção entre duas camadas | Ver [junções espaciais](./10-juncoes-espaciais-e-particionamento-espacial.md) | |

> Nota (posição minoritária): parte dos praticantes prefere grades de células com chave comum (ver [grades e curvas](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)) a árvores para tudo o que seja posição de ponto, por ser trivial de particionar e de atualizar com índice ordinário. Árvores continuam dominantes quando há objetos com extensão e consultas de forma arbitrária. A escolha também depende do que o motor oferece.

## Checklist

**Ao planejar**
- [ ] Listar as consultas espaciais: região, raio, interseção, vizinhos mais próximos, junção entre camadas.
- [ ] Classificar os objetos: pontos ou extensão; heterogeneidade de tamanho.
- [ ] Estimar taxa de atualização de posições e o volume de escrita no índice.
- [ ] Decidir índice em memória (imutável ou dinâmico) ou em disco, conforme tamanho e durabilidade.
- [ ] Fixar o sistema de referência da coluna e das consultas; evitar conversão por linha.
- [ ] Prever carga inicial em massa e rotina de reconstrução e de estatísticas.
- [ ] Definir como medir qualidade do índice (candidatos por resultado, páginas lidas, tempo).
- [ ] Prever como gerar o plano de consulta e como validar uso do índice em teste de regressão de desempenho.

**Ao revisar**
- [ ] Toda consulta espacial lenta tem o plano executado anexado.
- [ ] O plano usa o índice espacial, com estimativa de linhas coerente com a real.
- [ ] O predicado usado é indexável (interseção, contenção, dentro de distância), não distância exata comparada a limite.
- [ ] Nenhuma função aplicada à coluna indexada no filtro (referência, conversão, transformação).
- [ ] Estatísticas atualizadas depois da última carga grande.
- [ ] Razão candidatos/resultado medida; geometrias grandes tratadas.
- [ ] Índice criado de forma que não bloqueia escritas em produção.
- [ ] Frequência de atualização de posição acompanhada de plano de reconstrução ou de mitigação.
- [ ] Resultado final usa o predicado exato, não só o filtro por REM.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Índice composto em latitude e longitude "para o raio" e tempo proporcional ao tamanho da faixa | Índice espacial sobre a geometria ou o ponto, com predicado de "dentro de distância" |
| Consulta de raio escrita como "distância exata menor que D" e plano com varredura completa | Reescrever para o predicado indexável e refinar com distância exata |
| Índice espacial existe e o plano mostra varredura sequencial | Verificar estatísticas, tipo e referência dos dois lados, função aplicada à coluna, seletividade da região |
| Plano muda de bom para ruim sem mudança de código após uma carga grande | Atualizar estatísticas; reconstruir índice se a degradação for estrutural |
| Latência de consulta sobe com o tempo em tabela de posições atualizadas | Reconstruir/reempacotar índice; separar posições quentes; carga em lote |
| Contagem "por região" inflada | Aplicar o predicado exato depois do filtro por REM |
| Índice construído linha a linha em carga de milhões de itens | Carregar primeiro e construir o índice depois, com empacotamento |
| Árvore de quadrantes com ramos profundos em cidade densa | Limitar profundidade, ou usar árvore que adapta ao dado |
| Geometria enorme (costa, rodovia) responde por quase todo o tempo de refinamento | Fatiar a geometria em pedaços antes de indexar, ou simplificar para o filtro |
| Índice espacial criado e nunca confirmado em teste | Teste de plano em integração (falha se não houver acesso por índice espacial) |
| Uso de "desligar varredura sequencial" em configuração de produção | Ajustar custo/estatísticas ou reescrever a consulta; manter o ajuste só em diagnóstico |
| Estrutura de ponto usada para polígonos sem tratamento | Árvore R sobre REM, ou duplicação com eliminação de repetidos |

## Exemplo agnóstico

### 1. Esquema e índice

```
tabela lojas(
  id            identificador,
  nome          texto,
  local         ponto(referência = R_GEODESICA)   -- nunca guardar lat/lon como duas colunas soltas se a consulta é espacial
)
tabela zonas(
  id            identificador,
  nome          texto,
  area          polígono(referência = R_GEODESICA)
)

CRIAR INDICE espacial idx_lojas_local SOBRE lojas(local) SEM BLOQUEAR ESCRITAS
CRIAR INDICE espacial idx_zonas_area  SOBRE zonas(area)  SEM BLOQUEAR ESCRITAS
ATUALIZAR ESTATISTICAS lojas, zonas
```

### 2. Consulta indexável e a forma que não usa o índice

```
-- usa o índice: predicado "dentro de distância" (REM expandido no filtro, distância exata no refinamento)
SELECIONAR id FROM lojas
 ONDE dentro_de_distancia(local, ponto(P), 1500 metros)

-- NÃO usa o índice: calcula distância de todas as linhas
SELECIONAR id FROM lojas
 ONDE distancia(local, ponto(P)) < 1500 metros
```

### 3. Duas fases escritas à mão (filtro e refinamento)

```
candidatos = arvore.buscar_por_retangulo(REM_expandido(P, 1500 m))     -- passo primário, barato, pode ter falsos positivos
resultado  = [ c PARA c EM candidatos SE distancia_exata(c.local, P) <= 1500 m ]  -- passo secundário
```

### 4. Carga em massa por ladrilhamento

```
funcao empacotar(itens, M):                       -- M = capacidade do nó
    n_folhas = teto(tamanho(itens) / M)
    n_faixas = teto(raiz_quadrada(n_folhas))
    ordenar itens por centro.x
    para cada faixa de (n_faixas) fatias consecutivas, cada uma com M * n_folhas/n_faixas itens:
        ordenar a faixa por centro.y
        formar folhas de M itens consecutivos, com REM = envolvente dos itens
    repetir recursivamente sobre os REMs das folhas até restar uma raiz
```

### 5. Leitura de plano

```
PLANO (esperado)
  Refinamento: dentro_de_distancia(local, P, 1500)      <- filtro exato
    Acesso por índice espacial idx_lojas_local           <- primário (REM)
       estimativa de linhas: 120   real: 97              <- coerentes

PLANO (problema)
  Filtro: distancia(local, P) < 1500
    Varredura completa de lojas   linhas: 2.400.000      <- índice ignorado
```

Sinais: nó de acesso por índice espacial; estimativa próxima do real; ausência de varredura completa em tabela grande; nenhuma função aplicada à coluna no filtro.

### 6. Mitigação de alta taxa de atualização

```
a cada posição recebida do veículo v:
    se v mudou menos de D_min metros desde a última posição indexada: não atualizar o índice
    senão: atualizar posição na estrutura em memória (remoção + inserção)
    sempre: atualizar a tabela de última posição (chave v, sem índice espacial)
consulta por raio R: filtrar no índice com R + D_min; refinar com a última posição, não com a indexada
k mais próximos: percorrer o índice em ordem e reordenar pela última posição; parar só quando
                 distância_indexada - D_min >= k-ésima distância real      -- pedir "k + folga" fixo não garante
D_min: fração declarada do menor raio de consulta (o custo é ler candidatos a mais, nunca perder veículo)
em lote, a cada T segundos: gravar o instantâneo e, se a qualidade caiu, reconstruir/reempacotar a árvore em memória
histórico durável: tabela apenas de inserção (sem atualização), ordenada espacialmente e por tempo
```

Ver [rastreamento em tempo real](./19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md).

## Referências

**Livros**
- Hanan Samet, *Foundations of Multidimensional and Metric Data Structures*, cap. 1 (dados pontuais: árvores de quadrantes e k-d), cap. 2 (representações baseadas em interior: árvore R, R*, R+, Hilbert, empacotada e carga em massa), cap. 3 (retângulos pequenos) — https://shop.elsevier.com/books/foundations-of-multidimensional-and-metric-data-structures/samet/978-0-12-369446-1 — embasa: só o sumário da página oficial foi aberto, que confirma onde cada estrutura é tratada; o conteúdo vem das demais fontes abertas (conteúdo do livro: não aberto, citado por conhecimento consolidado).
- Philippe Rigaux, Michel Scholl, Agnès Voisard, *Spatial Databases: With Application to GIS* (não aberto: citado por conhecimento consolidado), cap. de indexação espacial e processamento de consultas — embasa: filtrar e refinar; confirmado pelas fontes abertas de documentação.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 3 (índices multicoluna e multidimensionais) (não aberto: citado por conhecimento consolidado) — embasa: índice concatenado não atende consulta multidimensional; confirmado pela documentação do PostGIS.

**Artigos/papers**
- Antonin Guttman, *R-trees: A Dynamic Index Structure for Spatial Searching*, 1984 — https://www.cs.princeton.edu/courses/archive/fall08/cos597B/papers/rtrees.pdf — embasa: estrutura, inserção por menor aumento, divisões linear e quadrática. A cópia é um PDF digitalizado cujo texto não foi legível pela ferramenta (não lido diretamente: conteúdo confirmado pela página da Wikipédia e pelo README do rbush, que o referenciam).
- Beckmann, Kriegel, Schneider, Seeger, *The R\*-tree*, 1990 (não aberto: citado por conhecimento consolidado) — embasa: divisão por minimização de perímetro/sobreposição e reinserção forçada; confirmado pela página da Wikipédia e pelo README do rbush.
- Hellerstein, Naughton, Pfeffer, *Generalized Search Trees for Database Systems*, 1995 — https://www.csd.uoc.gr/~hy460/pdf/vldb95-gist.pdf — embasa: índice generalizado e suas operações. Texto do PDF não legível pela ferramenta; descrição das operações é conhecimento consolidado, confirmada pela documentação do PostGIS e pelo texto de Ramsey sobre a implementação em arcabouço genérico.
- Finkel e Bentley (1974, quadtrees) e Bentley (1975, árvores k-d): não abertos; citados por conhecimento consolidado, confirmados pelo sumário de Samet.

**Blogs**
- Paul Ramsey, *Tricks for Faster Spatial Indexes*, Crunchy Data, 2021 — https://www.crunchydata.com/blog/tricks-for-faster-spatial-indexes — embasa: sobreposição como causa de lentidão, efeito da ordem de entrada, nota minoritária sobre embaralhar na construção incremental (11% em um teste).
- Paul Ramsey, *Postgres' Clever Query Planning System*, Crunchy Data — https://www.crunchydata.com/blog/indexes-selectivity-and-statistics — embasa: seletividade espacial, histograma, escolha entre índice e varredura completa, ajuste de estatísticas.
- Vladimir Agafonkin, *A dive into spatial search algorithms*, blog da Mapbox — não aberto (a página retornou HTTP 403); apenas trechos de resultado de busca foram vistos (princípio de ramificar e podar, O(K log N), comparação árvore k-d e R). Linhas que dependem dele estão confirmadas por outras fontes abertas.

**Sites/guias de referência**
- Documentação do PostGIS, seção de índices espaciais — https://postgis.net/docs/using_postgis_dbmanagement.html — embasa: índice guarda só retângulos; filtro primário e secundário; R-tree sobre arcabouço generalizado; índices de partição do espaço e de resumo por blocos; criação sem bloqueio; estatísticas; depuração com varredura sequencial desligada e custo de página aleatória; reescrita de consulta.
- Workshop do PostGIS, indexação — https://postgis.net/workshops/postgis-intro/indexing.html — embasa: índice indexa retângulos e consulta em duas passadas; predicados indexados incluem dentro de distância; diferença entre operador de retângulo e interseção exata (49.821 contra 26.718); VACUUM e ANALYZE após cargas e atualizações.
- Wikipédia, *R-tree* — https://en.wikipedia.org/wiki/R-tree — embasa: estrutura, mínimo de ocupação, inserção, políticas de divisão, remoção com reinserção, métodos de carga em massa (ordenação, curva de Hilbert, ladrilhamento recursivo, minimização de sobreposição, árvore com prioridade), falta de garantia de pior caso.
- Repositório rbush (README), Vladimir Agafonkin — https://github.com/mourner/rbush — embasa: carga em massa por minimização de sobreposição 2 a 3 vezes mais rápida que inserção individual, ganho de 20% a 30% em consulta, tamanho de nó como compromisso entre inserção e busca, remoção simplificada sem reinserção, carga em massa em árvore populada piora com dados espalhados.
