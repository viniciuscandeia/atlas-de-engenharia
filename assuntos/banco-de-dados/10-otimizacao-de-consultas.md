---
assunto: banco-de-dados
topico: otimizacao-de-consultas
resumo: Como o banco escolhe e executa o plano de uma consulta, como ler o plano, corrigir estimativas e reescrever consultas, e como priorizar tuning por medição.
quando_ler: ao escrever consultas não triviais, ao diagnosticar consulta lenta, ao ver o plano mudar após mudança de dados ou de versão, ou ao decidir quais consultas otimizar em produção
relacionados: [banco-de-dados/01-fundamentos-do-modelo-relacional, banco-de-dados/08-armazenamento-interno-e-motores, banco-de-dados/09-indices, banco-de-dados/11-acesso-a-dados-pela-aplicacao, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/16-particionamento, banco-de-dados/24-operacao-e-saude-do-banco]
---
# Otimização de consultas e planos de execução

## Conceitos

**Consulta declarativa, plano imperativo.** SQL descreve o resultado, não o caminho. O banco traduz a consulta em um **plano de execução**: uma árvore de operadores. Folhas leem dados (métodos de acesso); nós internos juntam, agregam, ordenam, limitam. Linhas fluem das folhas para a raiz, em geral uma a uma (pipeline), exceto em operadores que precisam consumir toda a entrada antes de emitir (ordenação completa, construção de tabela hash, agregação).

**Otimizador baseado em custo.** Para cada consulta, o otimizador (1) reescreve a consulta em forma equivalente (aplana subconsultas, propaga predicados), (2) enumera planos equivalentes (ordem de junção, algoritmo de junção, método de acesso), (3) estima o custo de cada um e (4) escolhe o mais barato. Três componentes decidem a qualidade do resultado:

| Componente | Função | Peso na qualidade do plano |
|---|---|---|
| Estimativa de cardinalidade | Prevê quantas linhas cada operador produz | **Dominante**. Erros aqui causam a maioria dos planos péssimos |
| Modelo de custo | Converte linhas e páginas em número comparável | Secundário; um modelo simples baseado só em contagem de linhas chega perto de um modelo sofisticado |
| Enumeração de planos | Percorre o espaço de ordens e algoritmos | Enumeração exaustiva ainda ajuda, mesmo com estimativas ruins; acima de um número de tabelas o banco troca por heurística |

**Custo é unidade arbitrária.** O custo do plano é uma soma ponderada de páginas lidas (sequenciais e aleatórias) e tuplas processadas em CPU. Só compara planos da mesma consulta no mesmo banco; não é tempo. Dois números por nó: custo de partida (antes da primeira linha) e custo total.

**Estatísticas.** O otimizador não olha os dados na hora de planejar; consulta estatísticas coletadas por amostragem:

- contagem aproximada de linhas e páginas por tabela e índice;
- por coluna: fração de nulos, largura média, número de valores distintos, lista de valores mais comuns com frequências, histograma de faixas com população aproximadamente igual para o restante;
- opcionalmente, estatísticas estendidas entre colunas (dependência funcional, distintos combinados, combinações mais comuns).

**Seletividade** é a fração de linhas que satisfaz um predicado. Cardinalidade estimada = linhas da entrada × seletividade. Para vários predicados o otimizador assume por padrão **independência** (multiplica seletividades) e **uniformidade** dentro dos baldes do histograma. Quando os dados são correlacionados, a estimativa fica muito abaixo do real; a subestimação cresce a cada junção, porque o erro se acumula multiplicativamente. Correlações que atravessam junções (ex.: atributo de uma tabela correlacionado com atributo de outra tabela ligada) não são detectadas pelos otimizadores comuns.

**Métodos de acesso.**

| Método | Como lê | Melhor quando |
|---|---|---|
| Varredura sequencial | Todas as páginas da tabela, filtra linha a linha | Fração grande da tabela é necessária; tabela pequena |
| Varredura por índice | Navega o índice e busca cada linha na tabela, em ordem do índice | Poucas linhas; ou a ordem do índice satisfaz o `ORDER BY` |
| Varredura por índice só-índice | Responde só pelo índice, sem tocar a tabela (depende de visibilidade/atualidade das páginas) | Índice cobre todas as colunas necessárias |
| Varredura por bitmap | Coleta localizações no índice, ordena fisicamente, lê a tabela uma vez | Seletividade intermediária; combinação de vários índices (E/OU) |

A varredura sequencial não é um defeito: ler 30% de uma tabela por índice (acesso aleatório por linha) costuma custar mais que ler tudo em sequência. O plano ruim é aquele cuja escolha foi baseada em estimativa errada.

**Algoritmos de junção.**

| Algoritmo | Mecânica | Custo | Pré-requisito | Bom quando | Ruim quando |
|---|---|---|---|---|---|
| Laço aninhado (nested loop) | Para cada linha externa, busca linhas internas | Linhas externas × custo de uma busca interna | Índice na chave de junção da tabela interna (senão é O(n×m)) | Entrada externa pequena; interna indexada; consultas de poucas linhas | Entrada externa grande, interna sem índice, ou externa subestimada |
| Junção por hash | Constrói tabela hash da entrada menor, varre a maior sondando | Linear nas duas entradas | Igualdade na junção; tabela hash cabe na memória de trabalho (senão particiona em disco, "batches") | Entradas grandes, sem índice útil, análise | Junção por desigualdade/faixa; construção subestimada que estoura memória |
| Junção por ordenação e fusão (merge) | Ordena as duas entradas pela chave e percorre juntas | Ordenação + linear | Entradas já ordenadas (por índice) ou ordenação barata | Entradas já ordenadas; saída precisa estar ordenada; desigualdades | Ordenação de entradas grandes sem ordem prévia |

Índice ajuda a junção de formas diferentes: no laço aninhado, o índice na chave da tabela interna é essencial e depende da ordem de junção; na junção por hash, o índice na chave de junção não importa, e sim o índice nos predicados independentes (filtros de uma tabela só) que reduzem as entradas.

**Ordem de junção.** O número de ordens possíveis cresce fatorialmente com o número de tabelas. O otimizador usa programação dinâmica até um limite e heurística (busca genética/aleatória) acima dele. Passar do limite de tabelas pode degradar o plano; reduzir o limite de reordenação preserva a ordem escrita.

**Subconsultas.** O otimizador transforma muitas subconsultas em junções: `IN`/`EXISTS` viram semi-junção; `NOT EXISTS` vira anti-junção; tabelas derivadas e visões são fundidas na consulta externa quando possível. Subconsulta correlacionada que não foi transformada é reexecutada por linha externa (sinal: nó de subplano com muitas execuções). Subconsulta não correlacionada de linha única é executada uma vez e reaproveitada.

**CTEs (WITH).** Uma CTE não recursiva e sem efeitos colaterais, referenciada uma vez, é normalmente incorporada à consulta externa e otimizada em conjunto. Referenciada mais de uma vez, tende a ser materializada: calculada uma vez, e os predicados da consulta externa **não** são empurrados para dentro dela. Existem dicas explícitas para forçar materialização ou incorporação. CTE recursiva nunca é incorporada. CTEs que modificam dados executam sempre exatamente uma vez.

**Ordenação, agrupamento e memória de trabalho.** Ordenações (`ORDER BY`, `DISTINCT`, junção por merge) e operações hash (junção hash, agregação hash, `IN` com hash) têm um orçamento de memória **por operação**, não por consulta nem por sessão. Estourado o orçamento, o operador grava arquivos temporários em disco (ordenação externa; hash em vários "batches"). Uma consulta com vários operadores usa múltiplos do orçamento, e cada sessão concorrente e cada trabalhador paralelo repete isso. Se a entrada já está ordenada por um prefixo das chaves, uma ordenação incremental evita ordenar tudo e permite devolver as primeiras linhas cedo.

**Paginação e top-N.** Um `LIMIT` faz o otimizador preferir planos de partida barata (que devolvem as primeiras linhas rápido), mesmo com custo total maior. `OFFSET` grande custa proporcional ao deslocamento, pois as linhas puladas são produzidas e descartadas; paginação por chave (keyset) busca "linhas após a última chave vista" e custa constante com índice adequado.

**Funções de janela.** Calculam um valor sobre um conjunto de linhas relacionadas sem colapsar linhas. Exigem ordenação ou agrupamento por `PARTITION BY`/`ORDER BY`; janelas com a mesma partição e ordem compartilham uma única ordenação. Substituem autojunções e subconsultas correlacionadas para ranking, soma acumulada, diferença com linha anterior e "primeiro/último por grupo".

**Paralelismo.** Um nó de coleta (gather) reúne a saída de trabalhadores que varrem, juntam ou agregam partes dos dados. Cada trabalhador é um processo com custo próximo ao de uma sessão e seu próprio orçamento de memória por operação. Ajuda consultas de varredura/agregação grandes; é inútil para consultas curtas por chave. Em planos paralelos, linhas e tempos por nó são médias por processo; o total exige multiplicar pelo número de execuções.

**Cache de planos e consultas parametrizadas.** Declarações preparadas (com parâmetros) evitam replanejar. O banco pode usar um plano **genérico** (independente dos valores) ou **personalizado** (planejado com os valores reais). Plano genérico reutilizado para um valor muito diferente do que o originou é a causa clássica de **sensibilidade a parâmetros**: o mesmo SQL, plano ótimo para um valor, péssimo para outro. O oposto também é um problema: literais concatenados no texto geram um plano distinto por valor, com custo de planejamento e memória de cache repetidos.

**Regressão de plano.** O plano muda sem que o SQL mude: estatísticas novas, crescimento de dados, nova versão do otimizador, mudança de parâmetro de custo, plano de cache descartado. A consulta que ficava em milissegundos passa a levar segundos. Detecta-se comparando o histórico de plano e tempo por consulta; mitiga-se fixando o plano (dicas, planos gerenciados) como medida temporária e corrigindo a causa (estatística, índice, reescrita).

**Medir antes de mexer.** O comando de explicação mostra o plano estimado. A variante que **executa** a consulta mostra, ao lado das estimativas, valores reais: tempo, linhas, número de execuções por nó e, com contadores de buffers, páginas lidas do cache e do disco. Esse comando executa a instrução de verdade: em comandos que alteram dados, execute dentro de uma transação e desfaça.

## Regras

1. **DEVE** medir antes de otimizar: capturar o plano real (com tempos, linhas reais, execuções e buffers) da consulta lenta, com os mesmos valores de parâmetro e volume de dados de produção. Porque: plano de tabela pequena ou de valor atípico leva a conclusões erradas; em tabelas minúsculas o otimizador quase sempre escolhe varredura sequencial.
2. **DEVE** comparar linhas estimadas com linhas reais em cada nó, de baixo para cima, e procurar o primeiro nó em que a razão passa de uma ordem de grandeza. Porque: a maioria dos planos ruins nasce de erro de cardinalidade, e o erro se propaga para cima.
3. **DEVE** multiplicar tempo e linhas por nó pelo número de execuções (loops) antes de julgar um nó. Porque: o tempo mostrado é média por execução; um nó "rápido" executado um milhão de vezes é o gargalo.
4. **DEVE** priorizar consultas pelo tempo total acumulado (execuções × tempo médio), seguido de pico de latência e impacto em recursos, não pela consulta individual mais lenta. Porque: uma consulta de 5 ms executada milhões de vezes custa mais que uma de 30 s executada uma vez por dia.
5. **DEVE** manter estatísticas atualizadas após cargas grandes, exclusões em massa ou mudança de distribuição, e após criar índice sobre expressão. Porque: o otimizador só enxerga os dados pelas estatísticas.
6. **DEVE** escrever predicados **sargáveis**: a coluna indexada isola-se de um lado da comparação, sem função, aritmética, concatenação ou conversão implícita de tipo aplicada a ela. Porque: o otimizador trata funções como caixa preta e não consegue usar o índice.
7. **DEVE** usar parâmetros ligados (bind) com o tipo da coluna, nunca literais concatenados no texto. Porque: evita replanejamento por valor, injeção de SQL e comparação com tipo diferente (que força conversão da coluna).
8. **DEVE** comparar colunas com valores do mesmo tipo e da mesma codificação/ordenação. Porque: tipos diferentes forçam conversão do lado da coluna e inutilizam o índice.
9. **DEVE** listar só as colunas necessárias, nunca `SELECT *` em consultas de produção. Porque: reduz a largura de linha, a memória de hash e ordenação, e habilita a varredura só-índice.
10. **DEVE** testar mudança de plano em dados de volume e distribuição próximos aos reais, e comparar plano e métrica antes e depois. Porque: otimização que só funciona em base de teste é regressão adiada.
11. **DEVE** tratar `LIMIT` sem `ORDER BY` determinístico como erro (a paginação fica instável). Porque: sem ordem total, a mesma consulta devolve linhas diferentes entre execuções.
12. **DEVERIA** corrigir a estimativa na origem antes de forçar o plano: elevar a precisão das estatísticas das colunas enviesadas, criar estatística estendida para colunas correlacionadas usadas juntas em filtros ou `GROUP BY`, reescrever o predicado. Porque: dicas e desativação de algoritmos fixam o plano atual e quebram quando os dados mudam.
13. **DEVERIA** preferir junção ou `EXISTS` a subconsulta correlacionada em lista de seleção, e função de janela a autojunção. Porque: dá ao otimizador mais liberdade e evita reexecução por linha.
14. **DEVERIA** usar paginação por chave (keyset) em listas longas e navegação profunda. Porque: `OFFSET` grande tem custo proporcional ao deslocamento.
15. **DEVERIA** usar `EXISTS`/`NOT EXISTS` em vez de `NOT IN` quando a coluna pode ser nula. Porque: `NOT IN` com nulo retorna vazio (semântica de três valores) e frequentemente impede a anti-junção.
16. **DEVERIA** colocar na consulta apenas junções necessárias e manter chaves estrangeiras com restrições declaradas. Porque: o otimizador pode eliminar junções e deduzir unicidade a partir de restrições.
17. **DEVERIA** dimensionar a memória de trabalho por perfil de carga (ajuste por sessão ou transação para relatórios pesados, valor conservador no padrão global). Porque: o orçamento é por operação; valor global alto multiplica por operadores, sessões e trabalhadores e esgota a memória.
18. **DEVERIA** registrar o plano de consultas lentas automaticamente (log de plano acima de um limite de duração) e guardar histórico de plano por consulta. Porque: o plano da consulta lenta quase nunca pode ser reproduzido depois.
19. **EVITAR** forçar plano por dicas, índices forçados ou desativação global de algoritmos como solução permanente. Porque: o plano fixo não acompanha mudança de volume e esconde o erro de estimativa; use como contenção temporária e registre a dívida.
20. **EVITAR** ajustar parâmetros do modelo de custo (custo de página aleatória, cache efetivo) com base em um ou dois experimentos. Porque: representam a média de toda a carga; ajuste fundamentado só após medir o hardware (ex.: armazenamento rápido ou base inteira em memória justifica custo de acesso aleatório menor).
21. **EVITAR** `DISTINCT` para esconder junção que multiplica linhas. Porque: mascara erro de modelagem ou de predicado e acrescenta ordenação/hash caro.
22. **EVITAR** CTE multiplicamente referenciada como "limpeza de leitura" sem saber que será materializada. Porque: bloqueia propagação de predicados e pode forçar leitura de tudo.
23. **EVITAR** `OR` entre colunas diferentes e `LIKE '%termo'` como filtro principal em tabelas grandes. Porque: impedem busca por faixa em um único índice; reescreva com `UNION ALL` de ramos indexáveis ou use índice próprio de texto.
24. **EVITAR** otimizar índice e consulta ao mesmo tempo sem separar a hipótese. Porque: não se sabe qual mudança causou o ganho; altere uma coisa, meça, repita.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A estimativa de linhas está ≥10× diferente da real em algum nó | Atualizar estatísticas; elevar precisão da coluna; criar estatística estendida para colunas correlacionadas; reescrever o predicado | Ir ao próximo gargalo (loops, filtro descartando muitas linhas, spill) |
| Estatística correta e plano ainda ruim | Revisar índice (ver [índices](./09-indices.md)), reescrever consulta, só então considerar dica | Tratar como resolvido e registrar o plano de referência |
| Varredura sequencial descartando >90% das linhas lidas | Criar ou ajustar índice nos predicados (ver [índices](./09-indices.md)) | Manter varredura; é correta quando a fração lida é grande |
| Varredura por índice mas muitas buscas à tabela e muitas linhas removidas por filtro posterior | Reordenar colunas do índice, incluir colunas do filtro no índice, ou usar índice parcial/cobertura | Manter |
| Laço aninhado com externa muito maior que o estimado | Corrigir a estimativa da externa; avaliar permitir junção por hash | Manter (laço é ótimo para externa pequena e interna indexada) |
| Junção por hash em "batches" múltiplos ou ordenação externa | Reduzir colunas e linhas da entrada; elevar memória de trabalho para essa consulta (por sessão); indexar para evitar a ordenação | Manter se o ganho for marginal e a consulta rara |
| Junção por desigualdade ou faixa | Aceitar laço aninhado/merge; reformular como igualdade quando possível (ex.: balde de tempo) | Junção por hash |
| Subconsulta correlacionada executada muitas vezes | Transformar em junção, `EXISTS` ou função de janela | Manter se executa poucas vezes |
| `IN (subconsulta)` lento | Testar `EXISTS`; checar se virou semi-junção no plano | Manter |
| `NOT IN` com coluna anulável | Trocar por `NOT EXISTS` | Manter `NOT IN` se a coluna é `NOT NULL` e o plano é bom |
| CTE referenciada várias vezes e predicado da consulta externa seletivo | Incorporar (dica de não materializar) ou reescrever como subconsulta | Manter materialização se o resultado é caro e reaproveitado |
| CTE com função cara que deve rodar uma vez por linha | Forçar materialização | Incorporar |
| Lista longa paginada com `OFFSET` | Paginação por chave com ordem total (chave única como desempate) | `OFFSET` é aceitável em listas curtas e pouco navegadas |
| "Primeiro/último/N por grupo" | Função de janela com filtro de posição, ou junção lateral por grupo com índice | Subconsulta correlacionada se poucos grupos |
| Consulta grande de varredura/agregação, CPU ociosa | Habilitar/aumentar paralelismo | Manter serial em consultas curtas e de alta concorrência |
| Mesmo SQL ora rápido ora lento conforme o parâmetro | Verificar plano genérico × personalizado; usar plano personalizado para a consulta; separar caminhos por distribuição (valor comum × raro) | Manter plano único se a distribuição é uniforme |
| Plano mudou após atualização de versão ou de estatística | Comparar planos antigo e novo; mitigar com plano fixado enquanto corrige a causa | Aceitar se o novo plano é melhor em métrica |
| Mais de ~10 tabelas na junção e plano instável | Quebrar em etapas (tabela temporária com resultado intermediário e estatística própria), ou ajustar o limite de reordenação | Manter enumeração exaustiva |
| Consulta analítica pesada concorrendo com OLTP | Mover para réplica de leitura ou armazém analítico (ver [réplicas](./17-replicacao-e-replicas-de-leitura.md), [OLTP/OLAP](./21-oltp-olap-e-armazenamento-colunar.md)) | Otimizar no próprio banco |
| Gargalo é número de consultas (N+1) ou conexões | Tratar na aplicação (ver [acesso a dados](./11-acesso-a-dados-pela-aplicacao.md)) | Continuar no plano |
| Consulta espera lock, não CPU nem I/O | Ver [locks](./13-locks-e-contencao-no-banco.md) | Continuar no plano |

> Nota (posição minoritária): parte da literatura de pesquisa mostra que, com estimativas subestimadas, o laço aninhado sem índice raramente tem vantagem real sobre a junção por hash e pode ser desativado para evitar planos catastróficos; a recomendação dominante em guias de operação é não desativar algoritmos globalmente e sim corrigir a estimativa. Adote a segunda para produção; use a primeira como experimento diagnóstico.

> Nota (posição minoritária): o otimizador moderno pode ser forçado por dicas por equipes que preferem previsibilidade a otimalidade. Aceite apenas com monitoramento do plano e revisão periódica; é dívida técnica, não solução.

## Checklist

**Ao planejar**

- [ ] Defini quais consultas são críticas (volume × latência) e o orçamento de tempo de cada uma.
- [ ] Habilitei estatísticas por consulta normalizada (tempo total, chamadas, linhas, buffers) em produção.
- [ ] Habilitei o log de plano de consultas lentas com limite de duração.
- [ ] Tenho um ambiente com volume e distribuição de dados realistas para testar planos.
- [ ] Escrevi predicados sargáveis, com parâmetros ligados e tipos corretos.
- [ ] Listei colunas explicitamente; defini ordem total em toda paginação.
- [ ] Declarei chaves, unicidade e restrições (o otimizador as usa).
- [ ] Previ o crescimento esperado e como a consulta se comporta a 10× o volume.
- [ ] Planejei a rotina de atualização de estatísticas após cargas em massa.

**Ao revisar**

- [ ] Capturei o plano real com tempo, linhas, execuções e buffers, não só o estimado.
- [ ] Comparei estimado × real em cada nó e achei o primeiro desvio grande.
- [ ] Multipliquei tempo por número de execuções nos nós internos de laço.
- [ ] Verifiquei linhas removidas por filtro (trabalho desperdiçado) e leituras de disco versus cache.
- [ ] Verifiquei ordenações e hashes que vazam para disco.
- [ ] Verifiquei que nenhum predicado aplica função, aritmética ou conversão à coluna indexada.
- [ ] Verifiquei subconsultas correlacionadas, `NOT IN` com nulos e CTEs referenciadas várias vezes.
- [ ] Testei o plano com valores raros e comuns do parâmetro.
- [ ] Medi antes e depois com os mesmos dados e registrei o ganho.
- [ ] Não deixei dica, desativação de algoritmo ou ajuste de custo permanente sem justificativa e dono.
- [ ] Confirmei que a mudança não piorou outras consultas (índice novo, estatística nova).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `WHERE funcao(coluna) = :v` ou `WHERE coluna + 1 = :v` com varredura sequencial | Isolar a coluna (`coluna = :v - 1`) ou criar índice sobre a expressão |
| `WHERE data_col = '2024-01-01'` onde `data_col` tem hora | Faixa semiaberta: `data_col >= :d AND data_col < :d + 1 dia` |
| `WHERE texto_col = 123` (ou o inverso), conversão implícita | Usar o tipo certo no parâmetro e na coluna |
| `WHERE a || b = :v` (colunas concatenadas) | Duas comparações separadas sobre colunas isoladas |
| `WHERE (:p IS NULL OR coluna = :p)` em consulta de filtros opcionais | Montar a consulta com só os filtros informados (dinâmica parametrizada) ou ramos separados |
| Estimativa 1 linha, real milhares, laço aninhado interno com milhões de execuções | Corrigir estatística (precisão, estendida) e reanalisar |
| Plano com junção por hash enorme gravando em disco | Menos colunas, filtro antecipado, memória de trabalho por sessão |
| Ordenação externa para `ORDER BY ... LIMIT` | Índice que entregue a ordem; ordenação incremental |
| `SELECT DISTINCT` sobre junção para "deduplicar" | Corrigir a junção (semi-junção com `EXISTS`) |
| Subconsulta escalar correlacionada no `SELECT` sobre muitas linhas | Junção ou função de janela |
| `OFFSET 100000 LIMIT 20` | Paginação por chave |
| `LIKE '%x%'` como filtro principal | Índice de busca textual ou de trigramas; reavaliar o requisito |
| `OR` entre colunas indexadas diferentes com varredura sequencial | `UNION ALL` de ramos indexáveis (com condição de exclusão) ou combinação de índices por bitmap |
| CTE como "organização" com predicado seletivo fora dela e plano lento | Incorporar a CTE ou empurrar o predicado manualmente |
| Mesmo SQL com tempo muito variável conforme o parâmetro | Tratar sensibilidade a parâmetros: plano personalizado, ramos por distribuição |
| Muitos planos diferentes para o mesmo SQL no cache | Trocar literais por parâmetros |
| Dica de índice ou desativação global de algoritmo em produção "porque funcionou" | Corrigir estimativa/índice; remover a dica; se mantida, monitorar e agendar revisão |
| Otimização guiada por intuição ("deve ser o índice") sem plano | Capturar o plano real e agir sobre o nó medido |
| Otimizar a consulta mais lenta, não a de maior tempo acumulado | Ordenar por tempo total e por impacto no usuário |
| `SELECT *` sobre tabela larga em consulta frequente | Listar colunas; avaliar índice de cobertura |
| `COUNT(*)` exato em tabela enorme a cada requisição | Contador mantido, estimativa de contagem ou cache |
| Teste de plano em base de 1000 linhas | Base com volume e distribuição realistas |

## Exemplo agnóstico

Esquema neutro:

```
pedido(id PK, cliente_id FK, criado_em TIMESTAMP, status TEXT, total NUMERIC)
cliente(id PK, regiao TEXT, ativo BOOLEAN)
INDEX pedido(cliente_id, criado_em)
INDEX pedido(status, criado_em)
```

**Consulta lenta (relatório diário): pedidos pagos de hoje com dados do cliente.**

```sql
-- ruim: função sobre a coluna, SELECT *, junção sem filtro antecipado
SELECT *
FROM pedido p JOIN cliente c ON c.id = p.cliente_id
WHERE DATE(p.criado_em) = CURRENT_DATE
  AND LOWER(p.status) = 'pago';
```

**Diagnóstico.** Plano real: varredura sequencial em `pedido` (rows estimated=200, actual=1.800.000), laço aninhado com 1.800.000 execuções de busca em `cliente`. Leitura:

1. Erro de cardinalidade no primeiro nó: o predicado com função impede o uso do histograma da coluna, então a estimativa cai para um palpite fixo (muito baixo).
2. Com 200 linhas estimadas, o laço aninhado parece barato; com o real, é o gargalo.
3. A varredura descarta quase tudo o que lê.

**Correção.**

```sql
-- predicados sargáveis, colunas listadas, parâmetros ligados
SELECT p.id, p.total, c.regiao
FROM pedido p
JOIN cliente c ON c.id = p.cliente_id
WHERE p.criado_em >= :inicio_do_dia
  AND p.criado_em <  :inicio_do_dia + INTERVAL '1 day'
  AND p.status = :status;   -- :status = 'pago'; normalize o valor na escrita
```

Com o índice `(status, criado_em)`, o otimizador agora estima corretamente a faixa a partir do histograma e escolhe, conforme o volume:

- poucas linhas (centenas): varredura por índice + laço aninhado com busca por chave em `cliente`;
- muitas linhas (centenas de milhares): varredura por bitmap em `pedido` + junção por hash com `cliente` (só as colunas necessárias na tabela hash).

**Verificação (pseudocódigo).**

```
plano = explicar_executando(consulta, params_reais, com_buffers=true)
para no em plano.nos_de_baixo_para_cima:
    razao = max(no.linhas_reais, no.linhas_estimadas) / max(1, min(no.linhas_reais, no.linhas_estimadas))
    trabalho = no.tempo_por_execucao * no.execucoes
    se razao >= 10: registrar("estimativa", no, razao)
    se no.removidas_por_filtro > 10 * no.linhas_reais: registrar("filtro tardio", no)
    se no.gravou_em_disco: registrar("memoria", no)
    se no.execucoes > 10000 e no.tipo == "laco_aninhado_interno": registrar("laco", no)
ordenar(registros, por=trabalho desc) -> atacar o maior primeiro
```

**Estatística estendida (colunas correlacionadas).**

```sql
-- região e país estão correlacionadas; filtro por ambos subestima sem isto
CRIAR ESTATISTICA est_regiao (dependencias, valores_mais_comuns) SOBRE regiao, pais DE cliente;
ANALISAR cliente;
```

**Paginação por chave.**

```sql
-- primeira página
SELECT id, criado_em FROM pedido ORDER BY criado_em DESC, id DESC LIMIT 50;
-- páginas seguintes (últimos valores vistos como parâmetros)
SELECT id, criado_em FROM pedido
WHERE (criado_em, id) < (:ultimo_criado_em, :ultimo_id)
ORDER BY criado_em DESC, id DESC LIMIT 50;
```

**Processo de priorização em produção.**

```
1. Coletar por 1 a 7 dias: consulta normalizada, chamadas, tempo total, tempo médio, linhas, páginas lidas.
2. Ordenar por tempo total; separar também as de pico alto de latência e as que leem muito do disco.
3. Para cada uma das 10 primeiras: capturar plano real com parâmetros comuns e raros.
4. Classificar a causa: estimativa, predicado não sargável, índice ausente, memória, forma da consulta, plano instável.
5. Uma mudança por vez; medir com a mesma carga; manter o plano antigo e o novo no histórico.
6. Reexecutar semanalmente; alertar quando o tempo total de uma consulta ou o plano mudar.
```

## Referências

**Livros**

- Markus Winand, *SQL Performance Explained*, sumário e descrição oficial (indexação, cláusula WHERE, junções, ordenação e agrupamento, resultados parciais, planos de execução) — https://sql-performance-explained.com/ — embasa: a organização do tópico (predicados que escondem o uso do índice, algoritmos de junção, top-N e paginação, planos de execução) e a postura de otimizar guiado por uso real do índice.

**Artigos/papers**

- Viktor Leis, Andrey Gubichev, Atanas Mirchev, Peter Boncz, Alfons Kemper, Thomas Neumann, *How Good Are Query Optimizers, Really?*, PVLDB 9(3), 2015 — https://www.vldb.org/pvldb/vol9/p204-leis.pdf — embasa: erro de cardinalidade como fator dominante, suposições de independência e uniformidade, subestimação crescente com o número de junções, correlações que atravessam junções, impacto menor do modelo de custo, risco do laço aninhado sem índice e de tabela hash subdimensionada, benefício da enumeração exaustiva.

**Blogs**

- Markus Winand, *Use The Index, Luke!* — Obfuscated Conditions — https://use-the-index-luke.com/sql/where-clause/obfuscation — embasa: classes de predicado que impedem o uso de índice (datas, tipos misturados, colunas combinadas, lógica "esperta", aritmética).
- Markus Winand, *Use The Index, Luke!* — Case-Insensitive Search / função em coluna — https://use-the-index-luke.com/sql/where-clause/functions/case-insensitive-search — embasa: função em coluna como caixa preta para o otimizador; índice sobre expressão ou coluna gerada como correção.
- Markus Winand, *Use The Index, Luke!* — Joins — https://use-the-index-luke.com/sql/join — embasa: junção sempre em pares, ordem de junção afeta desempenho e não resultado, os três algoritmos.
- Markus Winand, *Use The Index, Luke!* — Nested Loops e o problema N+1 — https://use-the-index-luke.com/sql/join/nested-loops-join-n1-problem — embasa: mecânica do laço aninhado e relação com round trips.
- Markus Winand, *Use The Index, Luke!* — Hash Join — https://use-the-index-luke.com/sql/join/hash-join-partial-objects — embasa: junção por hash depende de índice nos predicados independentes, não nas chaves de junção; reduzir colunas diminui a tabela hash.
- Brent Ozar, *Why Multiple Plans for One Query Are Bad* — https://www.brentozar.com/archive/2018/03/why-multiple-plans-for-one-query-are-bad/ — embasa: múltiplos planos por literais, custo de compilação e cache, parametrização forçada como risco de sensibilidade a parâmetros.
- pganalyze, documentação de EXPLAIN — https://pganalyze.com/docs/explain — embasa: padrões de diagnóstico (estimativa errada, varredura que descarta muito, ordenação e hash em disco, estatística velha, deslocamento grande).

**Sites/guias de referência**

- Documentação do PostgreSQL, *Using EXPLAIN* — https://www.postgresql.org/docs/current/using-explain.html — embasa: estrutura do plano, unidades de custo, nós de varredura e junção, tempo real por execução e loops, buffers, spills, plano paralelo, execução real de comandos que alteram dados.
- Documentação do PostgreSQL, *Statistics Used by the Planner* — https://www.postgresql.org/docs/current/planner-stats.html — embasa: estatísticas por coluna, valores mais comuns, histograma, distintos, precisão de estatística, estatísticas estendidas (dependência, distintos combinados, combinações mais comuns).
- Documentação do PostgreSQL, *Query Planning (configuração)* — https://www.postgresql.org/docs/current/runtime-config-query.html — embasa: constantes de custo, parâmetros de desativação de algoritmos como ferramenta temporária, limites de reordenação de junção, busca genética, modos de plano genérico e personalizado.
- Documentação do PostgreSQL, *Resource Consumption (memória)* — https://www.postgresql.org/docs/current/runtime-config-resource.html — embasa: memória de trabalho por operação, multiplicador para hash, spill em disco, custo de trabalhadores paralelos.
- Documentação do PostgreSQL, *WITH Queries (CTEs)* — https://www.postgresql.org/docs/current/queries-with.html — embasa: incorporação e materialização de CTE, dicas, efeitos colaterais, recursão.
- Documentação do PostgreSQL, *pg_stat_statements* — https://www.postgresql.org/docs/current/pgstatstatements.html — embasa: estatísticas por consulta normalizada e priorização por tempo total.
- Documentação do MySQL 8.4, *Optimization* e *Optimizing Subqueries, Derived Tables, View References, and CTEs* — https://dev.mysql.com/doc/refman/8.4/en/optimization.html e https://dev.mysql.com/doc/refman/8.4/en/subquery-optimization.html — embasa: transformações de semi-junção, anti-junção, materialização, fusão de tabelas derivadas; limitação de `UPDATE`/`DELETE` com subconsulta.
- CMU 15-445/645, cronograma do curso (junções, execução de consultas, planejamento e otimização) — https://15445.courses.cs.cmu.edu/fall2024/schedule.html — embasa: delimitação dos temas de algoritmos de junção, execução e otimização como corpo canônico de conhecimento.
