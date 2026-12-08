---
assunto: banco-de-dados
topico: indices
resumo: Estruturas de índice, projeto de índices compostos, cobertura, parciais e por expressão, custo em escrita e espaço, higiene em produção e criação sem bloqueio.
quando_ler: ao decidir quais índices criar para um conjunto de consultas, ao investigar índice ignorado ou lento, ao revisar migrations que criam ou removem índices, ou ao auditar índices de um banco em produção
relacionados: [banco-de-dados/08-armazenamento-interno-e-motores, banco-de-dados/10-otimizacao-de-consultas, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/15-migrations-de-schema, banco-de-dados/16-particionamento, banco-de-dados/24-operacao-e-saude-do-banco, componentes-comuns-de-produto, ia-como-componente]
---
# Índices: estruturas, projeto e manutenção

## Conceitos

**O que é um índice.** Estrutura redundante e separada da tabela, mantida pelo banco, que guarda uma cópia ordenada (ou agrupada) das colunas indexadas mais um ponteiro para a linha. Não altera os dados; só muda o caminho de acesso. Existe para trocar custo de escrita e espaço por leitura seletiva rápida.

**Modelo mental do índice ordenado em árvore balanceada** (o tipo padrão em praticamente todo banco relacional):

- Folhas formam uma lista encadeada ordenada pelas colunas-chave. Uma busca desce a árvore (custo proporcional à altura, poucos níveis mesmo com bilhões de linhas) e depois percorre folhas adjacentes.
- Duas fases de custo: **descida** (barata, quase constante) e **varredura de folhas** (proporcional ao número de entradas lidas). Depois vem o **acesso à tabela** por ponteiro, que costuma ser a parte mais cara quando muitas linhas casam, porque cada ponteiro pode apontar para uma página diferente.
- Como a ordem das entradas é definida pelas colunas, o índice serve a igualdade, a intervalos, a ordenação e a prefixos, mas só na ordem em que foi construído.

**Índice composto.** Um único índice ordenado pela primeira coluna, desempatado pela segunda, e assim por diante (lista telefônica: sobrenome, depois nome). Só entradas contíguas são lidas de forma eficiente: igualdades nas colunas iniciais seguidas de, no máximo, um intervalo.

**Seletividade e cardinalidade.** Cardinalidade é o número de valores distintos de uma coluna. Seletividade é a fração de linhas que um predicado retorna. Predicado muito seletivo (poucas linhas) favorece índice; predicado que retorna fração grande da tabela (em geral acima de algumas unidades percentuais) favorece leitura sequencial, e o otimizador a escolhe corretamente.

**Clusterizado × secundário.**

- *Clusterizado* (ou tabela organizada por índice): as linhas vivem dentro da própria estrutura do índice, ordenadas pela chave. Existe um por tabela. Busca pela chave chega direto à linha.
- *Secundário*: aponta para a linha. Em engines clusterizadas, o ponteiro é a própria chave do índice clusterizado, copiada em cada entrada de todo índice secundário; chave primária larga infla todos os secundários. Em engines com heap, o ponteiro é um identificador físico de linha.
- Detalhes de armazenamento em [08-armazenamento-interno-e-motores](./08-armazenamento-interno-e-motores.md).

**Cobertura e leitura só pelo índice.** Quando todas as colunas que a consulta referencia (filtro, junção, ordenação e projeção) estão no índice, o banco pode responder sem tocar a tabela. "Índice de cobertura" descreve um plano, não um tipo de índice. Algumas engines exigem checagem de visibilidade de linhas (controle de concorrência multiversão) e só evitam a tabela em páginas marcadas como estáveis; tabelas muito alteradas perdem o ganho.

**Colunas de carga (payload).** Colunas incluídas no índice só para cobertura, fora da chave de busca. Não afetam ordenação nem unicidade, apenas aumentam a entrada.

**Índice parcial.** Contém só as linhas que satisfazem um predicado definido na criação. Menor, mais barato de manter. Só é usado quando o predicado da consulta implica o do índice.

**Índice por expressão (ou funcional).** Indexa o resultado de uma expressão determinística sobre colunas (ex.: minúsculas de um texto). A expressão é calculada a cada escrita relevante e não na leitura.

**Outras estruturas e para que servem.**

| Estrutura | Modelo | Atende | Limites |
|---|---|---|---|
| Árvore ordenada | folhas ordenadas e encadeadas | igualdade, intervalo, ordenação, prefixo de texto | padrão; sufixo (`%x`) não usa |
| Hash | tabela de dispersão da chave | só igualdade | sem intervalo nem ordenação; benefício sobre a árvore costuma ser pequeno |
| Invertido | chave de elemento → lista de linhas | pertinência em arrays, documentos semi-estruturados, termos de texto | escrita cara (muitas entradas por linha); não permite leitura só pelo índice |
| Generalizado/espacial (árvores espaciais) | infraestrutura para hierarquias de regiões | geometria, intervalos, sobreposição, vizinho mais próximo | operadores dependem da classe de operadores |
| Particionado por espaço | árvores não balanceadas (quadtree, k-d, trie) | pontos, prefixos | nicho; para busca por proximidade em produto ver [29-busca-geoespacial-e-proximidade](../componentes-comuns-de-produto/29-busca-geoespacial-e-proximidade.md) |
| Faixa de blocos (resumo por bloco) | resumo (mín/máx) por grupo de páginas físicas | tabelas enormes cuja coluna correlaciona com a ordem física (datas em tabela de inserção cronológica) | com perdas; inútil com valores espalhados; minúsculo |
| Bitmap | um mapa de bits por valor distinto | colunas de baixa cardinalidade em cargas analíticas leitura-pesada | escrita concorrente cara; existe em poucas engines. Ver [21-oltp-olap-e-armazenamento-colunar](./21-oltp-olap-e-armazenamento-colunar.md) |

**Combinação de índices.** Alguns otimizadores varrem vários índices de uma coluna, montam mapas de bits de linhas e os combinam com E/OU antes de ler a tabela. Perdem a ordem (força ordenação extra) e cada varredura soma custo; um composto bem escolhido costuma vencer para o padrão conjunto.

## Regras

1. **DEVE** projetar índices a partir das consultas reais (predicados, junções, ordenações, frequência), não a partir das colunas da tabela. Porque: o índice é um caminho de acesso para uma consulta, e coluna sem consulta é custo de escrita sem benefício.
2. **DEVE** indexar as colunas de chave estrangeira usadas em junção ou em exclusão/atualização da tabela referenciada. Porque: sem índice na coluna filha, cada exclusão do pai varre a filha e pode bloquear (ver [04-chaves-e-integridade-referencial](./04-chaves-e-integridade-referencial.md) e [13-locks-e-contencao-no-banco](./13-locks-e-contencao-no-banco.md)).
3. **DEVE** ordenar as colunas de um índice composto assim: colunas comparadas por **igualdade** primeiro; depois a coluna de **intervalo ou ordenação**; por último colunas só de cobertura. Porque: só um intervalo contíguo de entradas é lido eficientemente, e um intervalo no meio torna as colunas seguintes simples filtros.
4. **DEVE** garantir que a consulta use o prefixo à esquerda do índice. Porque: filtro apenas na segunda coluna espalha as entradas pela árvore inteira; o índice não ajuda (salvo varredura por saltos, quando a coluna líder tem poucos valores distintos).
5. **DEVE** escrever predicados "pesquisáveis": coluna nua de um lado, valor do outro, tipos iguais. Porque: função, aritmética ou conversão implícita sobre a coluna impede o uso do índice (ver antipadrões). Se a transformação é inevitável, indexar a expressão.
6. **DEVE** medir antes e depois com o plano de execução e dados de volume realista. Porque: índice que funciona com mil linhas pode ser ignorado com um milhão, e o contrário também. Leitura de planos em [10-otimizacao-de-consultas](./10-otimizacao-de-consultas.md).
7. **DEVE** criar índices em tabelas grandes e vivas por método sem bloqueio de escrita, fora de transação explícita, e conferir se terminou válido. Porque: a construção comum bloqueia escritas durante todo o tempo; a sem bloqueio pode falhar e deixar índice inválido que continua custando escrita.
8. **DEVE** tratar remoção de índice como mudança de risco: confirmar não uso em todos os nós e por janela longa antes de remover; ter o comando de recriação pronto. Porque: contadores de uso são locais por servidor e podem ocultar cargas raras (fechamentos mensais, relatórios).
9. **DEVERIA** manter a chave do índice clusterizado curta, estável e monotônica quando a engine copia essa chave em todos os secundários. Porque: chave larga infla todos os índices; chave aleatória causa divisões de página e fragmentação.
10. **DEVERIA** preferir um índice composto (e deixar o prefixo servir a consultas mais simples) a vários de uma coluna quando o padrão é filtro conjunto. Porque: um único percurso é mais eficiente que combinar mapas de bits.
11. **DEVERIA** usar índice parcial quando a consulta quente mira um subconjunto pequeno e estável (não faturados, ativos, não nulos) ou quando a unicidade vale só para um subconjunto. Porque: reduz tamanho e custo de escrita e impõe regras condicionais.
12. **DEVERIA** usar colunas de carga para cobertura só quando a consulta é frequente, retorna muitas linhas e poucas colunas, e a tabela é relativamente estável. Porque: ampliar o índice aumenta espaço, escrita e pode estourar o limite de tamanho de entrada.
13. **DEVERIA** limitar índices compostos a poucas colunas (em geral até 3 ou 4). Porque: acima disso o ganho marginal raramente paga o custo e o índice serve a poucas consultas além da original.
14. **DEVERIA** definir a ordem (crescente/decrescente, nulos primeiro/último) do índice quando a consulta ordena por colunas com direções mistas. Porque: a ordem inversa total é lida de trás para frente, mas direções mistas exigem índice com a mesma mistura, senão há ordenação extra.
15. **DEVERIA** coletar estatísticas (análise) depois de criar índice por expressão ou após carga grande. Porque: o otimizador não tem estimativa da expressão até que sejam coletadas, e planos ruins parecem "índice ignorado".
16. **EVITAR** "um índice por coluna" e "um índice por consulta". Porque: o primeiro multiplica custo de escrita sem atender filtros conjuntos; o segundo gera sobreposição. Prefira o menor conjunto de compostos que cubra as consultas quentes por prefixo.
17. **EVITAR** índice em coluna de baixa seletividade isolada (booleano, status com poucos valores) quando o valor consultado é maioria. Porque: o otimizador preferirá leitura sequencial; use composto ou parcial no valor raro.
18. **EVITAR** índice de hash, índice parcial por faixa e coluna de hash manual como primeira escolha. Porque: ganham pouco sobre a árvore ordenada e custam mais manutenção e conhecimento. Muitos índices parciais não sobrepostos imitam particionamento mal; use composto ou [16-particionamento](./16-particionamento.md).
19. **EVITAR** colunas largas (texto longo, documentos) em chave de índice. Porque: entradas grandes reduzem o fan-out, aumentam a altura da árvore e podem exceder o limite de tamanho; indexe um prefixo, uma expressão derivada ou use índice invertido.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Consulta filtra por igualdade em A e B e ordena por C | Índice composto (A, B, C) com A e B em qualquer ordem entre si; ordenação servida pela C | Se só A é sempre usada, índice em A e deixe B como filtro |
| Consulta usa igualdade em A e intervalo em B | (A, B), intervalo por último | Com B antes de A, o intervalo quebra a contiguidade |
| Filtro apenas na segunda coluna de um composto existente | Criar índice próprio com ela à frente, se for consulta quente | Aceitar o custo, ou reavaliar se vale um índice a mais |
| Duas colunas filtradas juntas e também separadas | Composto (A, B) + índice em B (A já é servida pelo prefixo) | Ambas raras: composto apenas e aceite varredura nas raras |
| Resultado retorna poucas colunas e muitas linhas, e a tabela é estável | Índice de cobertura (colunas de carga) | Índice só de filtro; mais coluna no índice custa em toda escrita |
| Consulta quente mira subconjunto pequeno e estável (ex.: pendentes) | Índice parcial com o predicado exatamente igual ao da consulta | Predicado variável ou parametrizado: o parcial não será usado; use composto |
| Unicidade vale só para parte das linhas | Índice único parcial | Coluna auxiliar com valor nulo para "fora da regra" |
| Predicado aplica função à coluna (minúsculas, data truncada) | Reescrever o predicado para coluna nua, ou índice por expressão idêntica | Coluna materializada com a expressão indexada |
| Coluna de texto precisa de busca por prefixo | Índice ordenado com a classe/collation adequada | Sufixo ou "contém": índice invertido de trigramas ou motor de busca ([componentes-comuns-de-produto](../componentes-comuns-de-produto/)) |
| Arrays, tags ou campos semi-estruturados com pergunta de pertinência | Índice invertido na coluna inteira; ou índice invertido na chave extraída, se só uma chave é consultada | Chave extraída consultada por igualdade ou intervalo: índice ordenado na expressão ou coluna gerada |
| Dados geométricos, intervalos com sobreposição, vizinho mais próximo | Índice generalizado/espacial | Só intervalos de data/número em tabela correlacionada: faixa de blocos ou ordenado |
| Tabela enorme, append-only, consultas por faixa em coluna que cresce com a inserção | Índice por faixa de blocos | Valores sem correlação com a ordem física: árvore ordenada |
| Coluna de baixa cardinalidade em carga analítica de leitura | Armazenamento colunar ou bitmap onde existir | Em carga transacional, evite bitmap pela contenção de escrita |
| Carga em massa grande | Carregar e criar o índice depois | Se a tabela já serve tráfego, medir o custo e usar criação sem bloqueio |
| Criação em produção com tabela grande e escrita ativa | Criação sem bloqueio, fora de transação, com verificação de validade | Janela de manutenção com criação comum quando o bloqueio é aceitável |
| Dúvida se um índice é necessário | Torná-lo invisível ao otimizador (se existir) ou observar uso por longo período em todos os nós | Sem essa opção: remover com método sem bloqueio e manter DDL de recriação pronto |
| Índice composto com 5+ colunas em planejamento | Rever consultas; dividir ou reduzir | Se for caso real de cobertura estável, aceitar com medição |
| Tabela sofre muito mais escrita que leitura | Menos índices, só os de integridade e de consultas críticas | Tabela de leitura majoritária tolera mais índices |

> Nota (posição minoritária): parte das fontes de ajuste de desempenho aconselha começar por um índice por coluna filtrada e deixar a combinação de índices resolver. A posição dominante, adotada aqui, é projetar compostos a partir das consultas reais e usar combinação de índices como recurso para padrões variáveis e raros, porque o composto lê menos e preserva ordenação.

> Nota (posição minoritária): "ordem do composto pela maior cardinalidade primeiro" é regra popular. A posição dominante em guias de projeto é igualdade antes de intervalo, e depois pelo conjunto de consultas servidas pelo prefixo; a cardinalidade só desempata entre colunas igualmente de igualdade quando as consultas usam prefixos diferentes. Se todas as consultas usam as duas por igualdade, a ordem entre elas é indiferente para essas consultas.

> Nota (posição minoritária): alguns autores sustentam que índices de cobertura largos devem ser exceção e que ganhos de milissegundos não pagam o custo em escrita. A posição adotada: valem quando a consulta é quente e a economia de acessos à tabela é grande; não valem como defesa genérica.

## Checklist

**Ao planejar**

- [ ] Levantei as consultas críticas (predicados, ordenação, projeção, frequência, volume esperado de linhas retornadas).
- [ ] Defini para cada consulta qual é o ganho esperado e como medir (plano, tempo, leituras).
- [ ] Verifiquei se um índice existente serve por prefixo antes de criar outro.
- [ ] Ordenei as colunas: igualdade, depois intervalo/ordenação, depois cobertura.
- [ ] Indexei colunas de chaves estrangeiras usadas em junção e exclusão do pai.
- [ ] Conferi a razão leitura/escrita da tabela e o orçamento de espaço dos índices.
- [ ] Conferi tipos e collations para predicados serem pesquisáveis (sem conversão implícita).
- [ ] Escolhi o tipo de estrutura pelo operador consultado (igualdade/intervalo, pertinência, sobreposição, faixa física).
- [ ] Para tabela grande e viva, planejei criação sem bloqueio e validação final.
- [ ] Defini a chave do índice clusterizado curta e estável, se a engine copia essa chave nos secundários.

**Ao revisar**

- [ ] O índice novo está sendo usado nas consultas que o motivaram (plano com o dado de volume realista).
- [ ] Nenhum índice novo duplica outro ou é prefixo de outro sem razão (unicidade, cobertura, ordem diferente).
- [ ] O custo em escrita foi medido (taxa de inserções/atualizações) em tabelas quentes.
- [ ] Índices por expressão/parciais correspondem exatamente ao predicado/expressão da consulta; consultas parametrizadas continuam elegíveis.
- [ ] Índices de cobertura continuam sendo usados só pelo índice (e a tabela não está muito alterada).
- [ ] A migration cria índice por método sem bloqueio e não está dentro de transação quando isso for exigido.
- [ ] Não há índice inválido remanescente de criações que falharam.
- [ ] Auditoria periódica: não usados (em todos os nós, janela longa), duplicados, sobrepostos por prefixo, inchados.
- [ ] Índices que sustentam unicidade, chave primária e chaves estrangeiras não foram removidos por "uso zero".

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Índice em (A, B), consultas filtram só por B e fazem leitura sequencial | Criar índice com B à frente, ou reavaliar se compensa |
| Predicado com função na coluna (`minúsculas(col) = x`, `ano(data) = 2025`) e índice ignorado | Reescrever para coluna nua (faixa de datas), ou índice por expressão idêntica |
| Comparação de coluna numérica com texto (ou o inverso) e índice ignorado | Igualar os tipos no parâmetro, nunca converter a coluna |
| Aritmética sobre a coluna (`col + 1 = 10`) | Isolar a coluna: `col = 9` |
| Busca por sufixo ou "contém" (`'%x'`, `'%x%'`) com índice ordenado | Índice invertido de trigramas, coluna invertida (texto revertido) ou motor de busca |
| Condição `OU` entre colunas distintas sem índice em cada ramo | Índice em cada coluna (combinação) ou reescrever como união de consultas |
| Um índice por coluna "por garantia" | Compostos desenhados pelas consultas; remover os redundantes |
| Índice (A) e índice (A, B) coexistindo sem unicidade | Remover (A): o prefixo de (A, B) serve |
| Mesma lista de colunas indexada duas vezes (gerada por ORM/migration repetida) | Remover a cópia; a migration deve checar existência |
| Índice em booleano/status com um valor dominante e consulta busca o valor dominante | Remover; ou parcial no valor raro |
| Índice de cobertura com colunas largas e tabela muito atualizada | Reduzir ao mínimo de filtro; aceitar acesso à tabela |
| Chave primária composta de texto longo em engine que a copia nos secundários | Chave substituta curta + restrição única na chave natural |
| Chave primária aleatória (UUID v4) em tabela clusterizada de alto volume | Chave temporalmente ordenada ou sequencial; evitar divisões de página |
| Índice parcial não usado por consulta parametrizada ou com predicado diferente | Ajustar predicado literal na consulta, ou trocar por composto |
| Muitos índices parciais não sobrepostos por categoria | Um composto (categoria, ...) ou particionamento |
| Criação comum de índice em tabela grande no horário de pico | Criação sem bloqueio; ou janela de manutenção |
| Índice inválido deixado por criação sem bloqueio que falhou | Remover e recriar; monitorar índices inválidos |
| Índice removido por `uso = 0` quebra relatório mensal | Observar por janela longa em todos os nós; usar invisibilidade ou soft-drop antes |
| Contadores de uso lidos só no primário, réplicas fazem leitura pesada | Checar todos os nós antes de remover |
| Dezenas de índices em tabela com milhares de gravações por segundo | Reduzir ao essencial; mover consultas analíticas para réplica ou armazenamento analítico |
| Índice usado em "leitura só pelo índice" mas a engine acessa a tabela mesmo assim | Verificar estabilidade da tabela (limpeza/marcação de páginas) e se há coluna fora do índice |
| Otimizador ignora índice com estatísticas defasadas | Coletar estatísticas; só depois julgar o índice |
| Escrita lenta em tabela com índice invertido sobre texto/documentos | Ajustar a política de atualização em lote do índice, ou isolar a busca em outro componente |

## Exemplo agnóstico

Esquema neutro: tabela `pedido(id, cliente_id, status, criado_em, valor_total)` com 200 milhões de linhas. Consultas quentes:

```
Q1: pedidos de um cliente, mais recentes primeiro, 20 por página
    WHERE cliente_id = :c ORDER BY criado_em DESC LIMIT 20
Q2: fila de trabalho: pedidos pendentes mais antigos
    WHERE status = 'pendente' ORDER BY criado_em ASC LIMIT 100
Q3: total por cliente num mês (leitura analítica pontual)
    WHERE cliente_id = :c AND criado_em >= :ini AND criado_em < :fim
    SELECT SUM(valor_total)
Q4: busca de cliente por e-mail sem distinção de caixa (tabela cliente)
    WHERE minusculas(email) = :e
```

Decisões:

```
-- Q1 e Q3: igualdade (cliente_id) antes da coluna de ordenação/intervalo (criado_em).
-- Um só índice serve as duas; o LIMIT lê 20 entradas e para.
CRIAR INDICE ix_pedido_cliente_data ON pedido (cliente_id, criado_em DESC)

-- Q3 só lê valor_total: se for muito frequente e a tabela estável, estender para cobertura.
-- Coluna de carga: fora da chave, não afeta ordem nem unicidade.
CRIAR INDICE ix_pedido_cliente_data ON pedido (cliente_id, criado_em DESC) INCLUINDO (valor_total)

-- Q2: 'pendente' é fração mínima da tabela; indexar só essas linhas.
-- O índice é minúsculo e sai da estrutura quando o pedido deixa de ser pendente.
CRIAR INDICE ix_pedido_fila ON pedido (criado_em) ONDE status = 'pendente'
-- A consulta precisa conter literalmente status = 'pendente' (não parâmetro).

-- Q4: índice por expressão idêntica ao predicado, e único se a regra de negócio exigir.
CRIAR INDICE UNICO ux_cliente_email ON cliente (minusculas(email))
-- Depois: coletar estatísticas da tabela.

-- Cliente_id em tabela filha (item_pedido.pedido_id) precisa de índice para junção e
-- para exclusão do pai não varrer a filha.
CRIAR INDICE ix_item_pedido ON item_pedido (pedido_id)
```

Criação em produção, passos:

```
1. fora de transação explícita:
   CRIAR INDICE SEM BLOQUEIO ix_pedido_fila ON pedido (criado_em) ONDE status = 'pendente'
2. conferir validade do índice no catálogo; se inválido: remover e recriar
3. executar Q2 e comparar o plano e o tempo antes/depois
4. se houver índice antigo (cliente_id) agora redundante por prefixo: torná-lo invisível,
   observar uma janela completa (incluindo fechamentos), depois remover sem bloqueio
```

Auditoria periódica (conceito):

```
para cada nó (primário e réplicas de leitura):
  listar índices com uso baixo na janela >= 30 dias e estatísticas não reiniciadas
  excluir: únicos, chave primária, os que sustentam chave estrangeira
interseção dos candidatos em todos os nós -> revisão manual -> invisibilidade ou remoção sem bloqueio
listar também: mesma lista de colunas/ordem/predicado repetida (duplicado);
               lista que é prefixo de outro composto (sobreposto)
```

## Referências

**Livros**

- Markus Winand, *SQL Performance Explained*, sumário e descrição oficial — https://sql-performance-explained.com/ — embasa: estrutura do tema (anatomia do índice, cláusula WHERE, índices parciais, ofuscação, cobertura, ordenação, impacto em escrita) e a organização desta base.
- Markus Winand, *SQL Performance Explained* (conteúdo aberto no site companheiro), capítulos "Anatomy of an Index", "Concatenated Keys", "Obfuscated Conditions", "Index-Only Scan / Covering Index" e "Insert, Delete and Update" — https://use-the-index-luke.com/sql/anatomy ; https://use-the-index-luke.com/sql/where-clause/the-equals-operator/concatenated-keys ; https://use-the-index-luke.com/sql/clustering/index-only-scan-covering-index ; https://use-the-index-luke.com/sql/dml — embasa: estrutura de folhas e árvore, prefixo à esquerda, ordem das colunas, custo de ampliar índice de cobertura, custo de escrita por índice.

**Artigos/papers**

- Nenhum paper pôde ser aberto nesta sessão (os survey de Comer 1979 e Graefe 2011 retornaram acesso negado). Não há URL de paper citada.

**Blogs**

- postgres.ai, "How to find unused indexes" — https://postgres.ai/docs/postgres-howtos/performance-optimization/indexing/how-to-find-unused-indexes — embasa: método de auditoria de índices não usados, janela de observação, réplicas, exclusão de únicos, remoção sem bloqueio.
- postgres.ai, "How to find redundant indexes" — https://postgres.ai/docs/postgres-howtos/performance-optimization/indexing/how-to-find-redundent-indexes — embasa: definição de duplicado e sobreposto por prefixo, revisão manual, remoção gradual.
- Percona Blog, "Useful queries for PostgreSQL index maintenance" — https://www.percona.com/blog/useful-queries-for-postgresql-index-maintenance/ — embasa: unicidade mascarando índices de uso baixo, duplicados, reconstrução sem bloqueio de índices inchados.

**Sites/guias de referência**

- Documentação do PostgreSQL, tipos de índice — https://www.postgresql.org/docs/current/indexes-types.html — embasa: operadores e usos de árvore ordenada, hash, GiST, SP-GiST, GIN, BRIN.
- Documentação do PostgreSQL, índices multicoluna — https://www.postgresql.org/docs/current/indexes-multicolumn.html — embasa: regras do composto, condição em colunas líderes, varredura por saltos, limite de colunas, uso com moderação.
- Documentação do PostgreSQL, combinação de índices — https://www.postgresql.org/docs/current/indexes-bitmap-scans.html — embasa: mapas de bits E/OU, perda de ordem, comparação composto × separados.
- Documentação do PostgreSQL, índices e ORDER BY — https://www.postgresql.org/docs/current/indexes-ordering.html — embasa: ordenação via índice, direções mistas, nulos primeiro/último.
- Documentação do PostgreSQL, índices por expressão — https://www.postgresql.org/docs/current/indexes-expressional.html — embasa: custo na escrita, unicidade sobre expressão.
- Documentação do PostgreSQL, índices parciais — https://www.postgresql.org/docs/current/indexes-partial.html — embasa: usos, implicação de predicado, limite com parâmetros, não substituir particionamento.
- Documentação do PostgreSQL, varreduras só por índice e índices de cobertura — https://www.postgresql.org/docs/current/indexes-index-only-scans.html — embasa: mapa de visibilidade, colunas de carga, riscos de payload largo.
- Documentação do PostgreSQL, CREATE INDEX — https://www.postgresql.org/docs/current/sql-createindex.html — embasa: criação sem bloqueio, índice inválido, esperas, fillfactor, limites em tabelas particionadas.
- Documentação do PostgreSQL, GIN — https://www.postgresql.org/docs/current/gin.html — embasa: índice invertido, lista pendente, custo de escrita, classes de operadores.
- Documentação do PostgreSQL, BRIN — https://www.postgresql.org/docs/current/brin.html — embasa: resumo por faixa de blocos, correlação física, sumarização.
- Documentação do PostgreSQL, tipos JSON (indexação) — https://www.postgresql.org/docs/current/datatype-json.html — embasa: índice invertido em documento inteiro × chave extraída, classes com mais ou menos operadores.
- Documentação do PostgreSQL, estatísticas de uso — https://www.postgresql.org/docs/current/monitoring-stats.html — embasa: existência dos contadores de uso por índice e seu reinício (a seção de índices ficou fora do trecho lido; detalhes complementados pelas fontes de blog acima).
- Wiki do PostgreSQL, Index Maintenance — https://wiki.postgresql.org/wiki/Index_Maintenance — embasa: consultas de duplicados, inchaço e uso.
- Documentação do MySQL, tipos de índice do InnoDB — https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html — embasa: índice clusterizado × secundário, chave primária copiada nos secundários.
- Documentação do MySQL, índices multicoluna — https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html — embasa: prefixo à esquerda, limite de colunas, coluna de hash como alternativa.
- Documentação do MySQL, índices invisíveis — https://dev.mysql.com/doc/refman/8.4/en/invisible-indexes.html — embasa: teste de remoção sem apagar, manutenção continua.
