---
categoria: conceituais
slug: indices-de-banco-de-dados
titulo: "Como funcionam os índices de banco de dados e quando eles atrapalham?"
dificuldade: pleno
frequencia: alta
atlas: [banco-de-dados/09-indices, banco-de-dados/10-otimizacao-de-consultas, banco-de-dados/08-armazenamento-interno-e-motores, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/24-operacao-e-saude-do-banco, banco-de-dados/21-oltp-olap-e-armazenamento-colunar]
---

# Como funcionam os índices de banco de dados e quando eles atrapalham?

## Pergunta

Como um índice acelera uma consulta por dentro? Em que situações ele não ajuda ou piora o sistema, e como você decide quais índices criar?

## Resposta em 30 segundos

Um índice é uma estrutura auxiliar, mantida pelo banco, que guarda as chaves de uma ou mais colunas **ordenadas** e apontando para a linha na tabela. O formato mais comum é a árvore B: uma árvore balanceada cujas folhas são ligadas entre si, então achar uma chave custa poucos saltos (a profundidade cresce com o logaritmo do número de entradas) e varrer uma faixa é só andar pelas folhas. Em vez de ler a tabela inteira, o banco desce a árvore e busca só as linhas que interessam. O preço é pago em outro lugar: **cada índice é atualizado em todo INSERT, UPDATE e DELETE**, ocupa espaço e disputa memória. Por isso índice atrapalha quando a coluna tem pouca seletividade, a tabela é pequena, a tabela é escrita muito mais do que lida, o índice é redundante ou a consulta impede o uso dele (função sobre a coluna, coringa no início, ordem errada das colunas). A regra de ouro: crie índice para **consultas reais e medidas** (`EXPLAIN`), na ordem de colunas que a consulta usa, e remova os que não são usados.

## Solução recomendada

A resposta madura tem cinco partes: o que é, como a consulta o usa, como desenhá-lo, o que ele custa e como decidir com evidência.

**1. A estrutura (árvore B).** As entradas folha ficam em ordem lógica, ligadas por uma lista duplamente encadeada (não estão em ordem física no disco). Acima delas há nós de ramificação e um nó raiz único; cada entrada de ramificação guarda o maior valor da folha que aponta. A árvore é **balanceada**: toda folha está à mesma distância da raiz. A profundidade cresce com o logaritmo do número de entradas, na base dado pelo número de entradas por nó; em bancos reais cabem centenas de entradas por nó, e índices com milhões de registros costumam ter profundidade 4 ou 5 (Winand).

Conta de ordem de grandeza (estimativa, depende do tamanho da chave): página de 8 KiB, entrada de ~24 bytes (chave + ponteiro) dá ~300 entradas por nó. Com 3 níveis: 300³ ≈ 27 milhões de chaves. Com 4 níveis: 300⁴ ≈ 8 bilhões. Achar uma linha em 50 milhões custa ~4 leituras de página, e as páginas de cima ficam quase sempre em cache.

**2. Como a consulta usa o índice.** Três passos: descer a árvore até a folha, percorrer as folhas adjacentes que casam com o filtro e, para cada entrada, buscar a linha na tabela (acesso aleatório, o passo mais caro). Duas consequências:
- **Faixas e ordenação saem de graça**: `BETWEEN`, `<`, `>` e `ORDER BY` na ordem do índice não exigem ordenar nada.
- **Índice que cobre a consulta** (*covering*): se todas as colunas pedidas estão no índice, o banco responde só com ele e pula a tabela (*index-only scan*). No PostgreSQL isso depende também do mapa de visibilidade: só poupa leitura da tabela se boa parte das páginas estiver marcada como visível para todos, ou seja, tabelas que mudam pouco. `INCLUDE` adiciona colunas "de carga" ao índice sem entrarem na chave, mas duplica dados e aumenta o índice, então use com parcimônia.

**3. Desenho do índice.**
- **Ordem das colunas em índice composto importa.** As entradas são ordenadas pela primeira coluna e, em empate, pela segunda. O índice só ajuda quando a consulta filtra pelas colunas **da esquerda** (prefixo mais à esquerda). Um índice em `(funcionario_id, filial_id)` não ajuda a achar todos de uma filial; `(filial_id, funcionario_id)` ajuda (Winand). Heurística: igualdade primeiro, faixa ou ordenação por último.
- **Um índice bem ordenado vale mais que dois sobrepostos.** `(a, b)` já atende consultas só por `a`; um índice separado em `a` é redundante e só encarece escritas.
- **Não "esconda" a coluna.** `WHERE UPPER(sobrenome) = 'SILVA'` não usa um índice em `sobrenome`, porque para o otimizador a função é uma caixa-preta. A correção é um índice sobre a mesma expressão (índice funcional) ou coluna gerada (Winand).
- **Tipo certo.** No PostgreSQL, B-tree é o padrão (`<`, `<=`, `=`, `>=`, `>`, `BETWEEN`, `IN`, `IS NULL`, e `LIKE 'abc%'` ancorado no início); hash serve só para `=`; GIN para valores multivalorados (arrays, busca em texto); GiST para geometria e vizinho mais próximo; BRIN guarda mínimo e máximo por faixa de blocos e funciona quando os valores se correlacionam com a ordem física da tabela. `LIKE '%abc'` não usa B-tree.

**4. Custo.** "O número de índices em uma tabela é o fator mais dominante para a performance de INSERT" (Winand): cada índice recebe a nova entrada, o banco desce a árvore e pode dividir folhas. O primeiro índice causa o maior salto de custo. Também há espaço em disco, memória (índices competem com os dados no cache), tempo de `VACUUM` e manutenção, e mais trabalho para o otimizador. Em carga em massa, é comum **derrubar índices antes e recriá-los depois** (Winand cita data warehouses).

**5. Como decidir (processo).**
1. Parta das consultas lentas reais (log de consultas lentas, `pg_stat_statements` ou equivalente).
2. Rode `EXPLAIN (ANALYZE, BUFFERS)` (ou o equivalente do seu banco) e veja se há varredura sequencial sobre muitas linhas descartadas, ordenação em memória ou em disco, ou muitas leituras de tabela depois do índice.
3. Crie o índice mínimo que atenda ao padrão de acesso, num ambiente com volume parecido com o de produção, e **compare o plano e o tempo**.
4. Meça o custo de escrita (latência de INSERT/UPDATE, tamanho do índice).
5. Periodicamente, procure índices sem uso (no PostgreSQL, `pg_stat_user_indexes.idx_scan = 0` por um bom período) e redundantes, e remova.

```mermaid
flowchart TD
    Q[Consulta com WHERE / JOIN / ORDER BY] --> P{Existe índice<br/>utilizável?}
    P -- não --> S[Varredura sequencial<br/>custo cresce com a tabela]
    P -- sim --> D[Desce a árvore: ~4 leituras]
    D --> R[Percorre folhas da faixa]
    R --> C{Índice cobre<br/>as colunas pedidas?}
    C -- sim --> O[Responde só pelo índice]
    C -- não --> T[Busca cada linha na tabela<br/>acesso aleatório]
```

## Exemplo

Tabela `pedidos` com 50 milhões de linhas (~100 bytes cada, ~5 GB). Consulta mais frequente da tela "meus pedidos abertos":

```sql
SELECT id, criado_em, total
FROM pedidos
WHERE cliente_id = 42 AND status = 'ABERTO'
ORDER BY criado_em DESC
LIMIT 20;
```

- **Sem índice útil**: varredura sequencial de ~5 GB. A ~1 GB/s de leitura sequencial, são da ordem de **5 segundos**, e cresce linearmente com a tabela.
- **Índice só em `cliente_id`**: bom, mas o banco ainda lê todos os pedidos do cliente (digamos 3.000) e ordena para pegar 20.
- **Índice composto `(cliente_id, status, criado_em DESC)`**: igualdade, igualdade e ordenação, nessa ordem. O banco desce a árvore, já encontra as entradas de `cliente_id = 42` e `status = 'ABERTO'` ordenadas por data e para depois de 20 entradas: **~4 leituras da árvore + 20 buscas de linha**, na casa de milissegundos, sem ordenar.
- **Variante coberta**: `CREATE INDEX ... ON pedidos (cliente_id, status, criado_em DESC) INCLUDE (total)` elimina as 20 buscas na tabela, ao custo de um índice maior. Só vale se a consulta é muito quente e a tabela é pouco atualizada.
- **Custo**: com 5 índices na tabela, cada INSERT de pedido atualiza 5 árvores. Se `status` muda em todo pedido (ABERTO → PAGO → ENVIADO), cada mudança mexe no índice composto também. Se a tela só consulta `ABERTO`, um **índice parcial** (`WHERE status = 'ABERTO'`) fica pequeno e quase não custa escrita depois que o pedido fecha.

## Quando usar e quando evitar

- **Use** em colunas de `WHERE`, `JOIN`, `ORDER BY` e `GROUP BY` de consultas frequentes e seletivas (devolvem uma fração pequena da tabela), em chaves estrangeiras usadas em junções e para impor unicidade.
- **Use índice composto** quando a consulta filtra por várias colunas juntas; escolha a ordem pelo padrão de acesso.
- **Evite** em tabelas pequenas (a varredura é tão barata quanto), em colunas de baixa seletividade (um booleano que divide 50/50 a tabela; o banco prefere varrer), em tabelas com escrita muito maior que leitura (logs, telemetria, filas), e em índices que duplicam o prefixo de outro.
- **Evite** criar índices "por precaução" sem consulta que os use.
- **Para análise sobre muitas linhas**, índice B-tree é a ferramenta errada: armazenamento colunar e particionamento atendem melhor (veja o Atlas).

## Pegadinhas

- **"Mais índices = mais rápido" é falso.** Leitura melhora, escrita piora, e o cache de memória é disputado. O primeiro índice é o que mais pesa na escrita (Winand).
- **O banco pode ignorar o índice de propósito.** Se a consulta devolve uma grande fração da tabela, ler o índice e depois saltar pela tabela em acesso aleatório custa mais que uma varredura sequencial. Não é bug.
- **Função ou conversão sobre a coluna** (`UPPER(col)`, `col + 1`, comparação entre tipos diferentes que força *cast*) impede o uso do índice comum (Winand).
- **Coringa à esquerda**: `LIKE '%texto'` não usa B-tree, porque só o prefixo constante é ordenável (documentação do PostgreSQL). Para busca em texto, use índice de texto/trigramas ou um motor de busca.
- **Ordem de colunas**: o índice `(a, b)` não serve para filtrar só por `b` (Winand).
- **Index-only scan não é garantido.** No PostgreSQL, se o mapa de visibilidade não marca as páginas como visíveis (tabela muito atualizada), o banco visita a tabela de qualquer forma.
- **Índice grande demais** (colunas largas em `INCLUDE`) pode estourar o tamanho máximo de entrada e fazer o INSERT falhar (documentação do PostgreSQL).
- **Chave primária e unicidade** normalmente já criam um índice; chave estrangeira nem sempre cria (confira o seu banco: é comum a coluna da FK ficar sem índice e o `DELETE` no pai virar varredura na tabela filha).
- **Motores baseados em LSM-tree** (usados em vários bancos NoSQL) trocam custo de leitura por escrita rápida e têm outro modelo de custo; "índice = árvore B" vale para os bancos relacionais comuns.

## Follow-ups do entrevistador

- **Por que a árvore B e não uma árvore binária ou uma tabela hash?** → Cada nó cabe numa página de disco e tem centenas de filhos, então a árvore é rasa (4 a 5 níveis para milhões de chaves), o que minimiza leituras de disco. Hash só serve para igualdade; a árvore B também atende faixa e ordenação.
- **O que é índice clusterizado versus não clusterizado?** → No clusterizado, as linhas da tabela ficam fisicamente na ordem da chave (a tabela é o índice; em InnoDB, a chave primária). Só pode haver um por tabela. Nos demais, a folha guarda a chave e uma referência à linha (ou à chave primária), e há o salto extra para buscar a linha.
- **Quando o índice não é usado mesmo existindo?** → Função sobre a coluna, coringa à esquerda, ordem de colunas errada, baixa seletividade, estatísticas desatualizadas, tipo incompatível na comparação.
- **Como você acharia índices que estão sobrando?** → Estatísticas de uso do banco (leituras por índice ao longo de semanas), comparação de prefixos redundantes e custo de escrita; remova em um ambiente de teste primeiro, ou desabilite/oculte se o banco permitir.
- **Criar índice em produção numa tabela grande, como fazer?** → Com a opção de criação sem bloquear escritas (`CREATE INDEX CONCURRENTLY` no PostgreSQL), em horário de baixa carga, vigiando espaço e I/O. Em ferramentas de migração, trate como uma migração separada e reversível.
- **O que é um índice parcial?** → Um índice só sobre as linhas que satisfazem um predicado (ex.: `WHERE status = 'ABERTO'`). Fica pequeno e barato de manter.

## Ligações com o Atlas

- [Índices](../../assuntos/banco-de-dados/09-indices.md): tipos, composição, seletividade e custo de manutenção em profundidade.
- [Otimização de consultas](../../assuntos/banco-de-dados/10-otimizacao-de-consultas.md): como ler o plano de execução e decidir o que ajustar.
- [Armazenamento interno e motores](../../assuntos/banco-de-dados/08-armazenamento-interno-e-motores.md): páginas, árvore B versus LSM-tree e como o motor guarda os dados.
- [Locks e contenção no banco](../../assuntos/banco-de-dados/13-locks-e-contencao-no-banco.md): como escritas e índices disputam as mesmas páginas e linhas.
- [Operação e saúde do banco](../../assuntos/banco-de-dados/24-operacao-e-saude-do-banco.md): estatísticas, inchaço de índice e manutenção contínua.
- [OLTP, OLAP e armazenamento colunar](../../assuntos/banco-de-dados/21-oltp-olap-e-armazenamento-colunar.md): quando índice de linha é a ferramenta errada para análise.

## Referências

**Livros**
- Markus Winand, *Use The Index, Luke* (versão online do livro *SQL Performance Explained*), "The Tree" — https://use-the-index-luke.com/anatomy/the-tree — embasa: folhas ligadas, ramificação, árvore balanceada e profundidade 4 a 5 para milhões de registros.
- Markus Winand, *Use The Index, Luke*, "Concatenated Keys" — https://use-the-index-luke.com/sql/where-clause/the-equals-operator/concatenated-keys — embasa: índice composto, ordem das colunas e prefixo mais à esquerda.
- Markus Winand, *Use The Index, Luke*, "Functions" — https://use-the-index-luke.com/sql/where-clause/functions/case-insensitive-search — embasa: função sobre a coluna impede o índice; índice funcional como correção.
- Markus Winand, *Use The Index, Luke*, "Insert" — https://use-the-index-luke.com/sql/dml/insert — embasa: número de índices como fator dominante no custo de INSERT; derrubar índices em carga em massa.

**Sites/guias de referência**
- PostgreSQL, "Index Types" — https://www.postgresql.org/docs/current/indexes-types.html — embasa: B-tree, hash, GiST, GIN e BRIN com seus operadores; `LIKE` ancorado.
- PostgreSQL, "Index-Only Scans and Covering Indexes" — https://www.postgresql.org/docs/current/indexes-index-only-scans.html — embasa: índice coberto, `INCLUDE`, mapa de visibilidade e cautelas de tamanho.
