---
assunto: banco-de-dados
topico: fundamentos-do-modelo-relacional
resumo: Relações, tuplas, chaves, álgebra relacional, conjuntos × bags em SQL e lógica de três valores (NULL), com as armadilhas práticas que decorrem deles.
quando_ler: ao modelar tabelas novas, escrever ou revisar consultas SQL não triviais, decidir se uma coluna aceita NULL ou depurar resultado "faltando linhas" ou "contagem errada"
relacionados: [banco-de-dados/02-modelagem-conceitual, banco-de-dados/03-modelagem-logica-e-normalizacao, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/05-modelagem-fisica-e-tipos-de-dados, banco-de-dados/10-otimizacao-de-consultas, banco-de-dados/11-acesso-a-dados-pela-aplicacao]
---
# Fundamentos do modelo relacional e semântica de SQL

## Conceitos

**Por que o modelo existe.** O modelo relacional separa o que os dados significam (estrutura lógica) de como são armazenados (estrutura física) e de como são recuperados (estratégia de execução). Isso é a *independência de dados*: a aplicação declara o resultado desejado, e o motor escolhe layout, caminho de acesso e ordem das operações. Sistemas anteriores acoplavam código de aplicação ao layout físico, e qualquer mudança de armazenamento obrigava a reescrever a aplicação. O modelo tem três partes: **estrutura** (relações), **integridade** (restrições que todo estado válido deve satisfazer) e **manipulação** (álgebra/linguagem declarativa).

**Vocabulário formal e equivalente prático.**

| Formal | Prática SQL | Observação |
|---|---|---|
| Relação (valor) | Tabela, resultado de consulta, visão | Em SQL, qualquer expressão de tabela é candidata a relação |
| Variável de relação | Tabela base | Guarda um valor de relação por vez; o estado muda por atribuição |
| Cabeçalho | Esquema: nomes e tipos das colunas | Atributos são identificados por nome, sem ordem |
| Corpo | Linhas | Conjunto de tuplas, sem ordem e sem repetição |
| Tupla | Linha | Um valor por atributo |
| Atributo | Coluna | Par (nome, domínio) |
| Domínio | Tipo de dado + restrições de valor | Define o que o atributo pode assumir |
| Grau | Número de colunas | |
| Cardinalidade | Número de linhas | |

**Proposição e mundo fechado.** Cada tupla afirma um fato ("o pedido 10 pertence ao cliente 3"). Uma relação é o conjunto de fatos verdadeiros para um predicado. Sob a *suposição de mundo fechado*, o que não está na relação é falso. Essa leitura explica por que duplicatas não acrescentam informação, por que chave violada permite contradição (duas afirmações incompatíveis sobre a mesma entidade) e por que `NOT EXISTS` expressa "não há fato correspondente".

**Chaves e dependências funcionais.**

- *Dependência funcional* (DF) `X → Y`: em todo estado válido, duas tuplas com o mesmo valor de `X` têm o mesmo valor de `Y`. É uma propriedade do **significado** dos dados, não de uma amostra: ver que `X → Y` vale hoje nos dados não prova a DF.
- *Superchave*: conjunto de atributos `K` tal que `K → todos os atributos`. Identifica uma tupla de forma única.
- *Chave candidata*: superchave **minimal** (remover qualquer atributo a desfaz). Uma relação pode ter várias.
- *Chave primária*: a candidata escolhida como identificadora principal; as demais são chaves alternativas e devem receber restrição de unicidade.
- *Atributo primo*: pertence a alguma chave candidata.
- *Chave estrangeira*: atributos de uma relação cujos valores devem existir como chave (candidata) em outra; é restrição de inclusão, não de identidade.
- *Fecho de atributos* `X+`: todos os atributos determinados por `X` após aplicar as DFs conhecidas; `X` é superchave se `X+` for o cabeçalho inteiro. Esse é o algoritmo para descobrir chaves candidatas. Uso em normalização: [03-modelagem-logica-e-normalizacao](./03-modelagem-logica-e-normalizacao.md).

**Álgebra relacional.** Cada operador recebe relações e devolve relação, de modo que operadores se compõem em árvore. É a base conceitual do que o motor executa e do que o otimizador reescreve.

| Operador | Símbolo | Efeito | SQL aproximado |
|---|---|---|---|
| Seleção (restrição) | σ | Mantém tuplas que satisfazem o predicado | `WHERE` |
| Projeção | π | Mantém só certos atributos (e, como conjunto, elimina duplicatas) | lista do `SELECT` (+ `DISTINCT` para eliminar) |
| Renomeação | ρ | Troca nomes de atributos/relações | `AS` |
| União | ∪ | Tuplas em qualquer entrada; entradas com mesmo cabeçalho | `UNION` / `UNION ALL` |
| Interseção | ∩ | Tuplas em ambas | `INTERSECT` |
| Diferença | − | Tuplas só na primeira | `EXCEPT` |
| Produto cartesiano | × | Todas as combinações | `CROSS JOIN` |
| Junção | ⋈ | Produto seguido de seleção (na natural, por atributos de mesmo nome) | `JOIN ... ON/USING` |
| Divisão | ÷ | "Para todo": tuplas de A associadas a todas as de B | sem operador direto; usa dupla negação com `NOT EXISTS` |
| Junção externa | ⟕ ⟖ ⟗ | Preserva tuplas sem par, preenchendo com NULL | `LEFT/RIGHT/FULL JOIN` (extensão: não pertence à álgebra clássica) |
| Agregação, fecho transitivo | γ | Extensões; o fecho transitivo exige recursão | `GROUP BY`, consulta recursiva |

Equivalências de reescrita (ex.: aplicar seleção antes da junção) preservam o resultado e mudam o custo; por isso a linguagem é declarativa e o plano é decisão do motor (ver [10-otimizacao-de-consultas](./10-otimizacao-de-consultas.md)).

**Onde SQL difere do modelo.**

| Modelo relacional | SQL | Consequência |
|---|---|---|
| Corpo é **conjunto**: sem duplicatas | Tabelas e resultados são **bags** (multiconjuntos): duplicatas permitidas | Projeção, união, junção podem multiplicar linhas; `DISTINCT` é operação explícita e custosa |
| Atributos sem ordem, identificados por nome | Colunas têm posição; nomes podem repetir ou faltar em resultados | `SELECT *` e `INSERT` sem lista de colunas dependem de ordem; resultado com colunas homônimas é ambíguo |
| Tuplas sem ordem | Linhas sem ordem **garantida**, a menos de `ORDER BY` | Sem `ORDER BY`, a ordem é acidental e pode mudar entre execuções |
| Lógica de dois valores | Lógica de **três valores** (verdadeiro, falso, desconhecido) e marcador NULL | Predicados "falham em silêncio" com NULL; ver abaixo |
| Chave obrigatória por relação | Tabela pode não ter chave | Duplicatas indistinguíveis; atualização/exclusão pontual impossível |

Operações de conjunto em SQL: `UNION`, `INTERSECT`, `EXCEPT` eliminam duplicatas por padrão (semântica de conjunto); as versões `ALL` seguem semântica de bag: `UNION ALL` soma contagens, `INTERSECT ALL` usa o mínimo das contagens, `EXCEPT ALL` usa `max(0, contagem1 − contagem2)`. Identidades válidas para conjuntos podem falhar em bags (ex.: `(R ∪ S) − T` ≠ `(R − T) ∪ (S − T)` para `UNION ALL`/`EXCEPT ALL`), o que importa ao reescrever consultas.

**NULL e lógica de três valores (3VL).**

- NULL é um **marcador de ausência**, não um valor. Não informa *por quê* falta (desconhecido, não aplicável, ainda não informado). Não é zero, não é texto vazio e não é igual a nada, nem a outro NULL.
- Qualquer comparação (`=`, `<>`, `<`, `>`) com NULL em um dos lados resulta em **desconhecido**, não em falso. `x = NULL` nunca é verdadeiro, inclusive quando `x` é NULL.
- `WHERE` e `ON` mantêm a linha **somente** se o predicado for verdadeiro; falso e desconhecido descartam. `CHECK`, ao contrário, aceita a linha se o predicado for verdadeiro **ou desconhecido**.
- Tabelas-verdade (D = desconhecido):

| a | b | a AND b | a OR b |
|---|---|---|---|
| V | D | D | V |
| F | D | F | D |
| D | D | D | D |

`NOT D = D`. Logo `D AND F = F` e `D OR V = V`: o desconhecido some quando o outro operando decide o resultado.

- Operadores e funções escalares propagam NULL (`1 + NULL`, concatenação com NULL → NULL), com exceções explícitas (`COALESCE`, `NULLIF`, `CASE`, predicados de teste).
- **Testes sensíveis a NULL**: `IS NULL`, `IS NOT NULL`, `IS [NOT] DISTINCT FROM` (compara tratando dois NULLs como iguais e NULL como distinto de qualquer valor não nulo; o predicado nunca devolve desconhecido). Suporte a `IS DISTINCT FROM` é opcional no padrão e varia entre motores.
- **Agrupamento usa outra relação de igualdade**: `GROUP BY`, `DISTINCT`, `UNION` e `PARTITION BY` consideram todos os NULLs **iguais entre si** (um único grupo). Já `=` considera desconhecido. Essa assimetria é intencional e causa surpresas.
- **Agregações**: ignoram NULLs na entrada. `COUNT(*)` conta linhas; `COUNT(col)` conta valores não nulos. `SUM`, `AVG`, `MIN`, `MAX` sobre conjunto vazio **ou só NULLs** devolvem NULL; `COUNT` devolve 0. Logo `SUM(a + b)` difere de `SUM(a) + SUM(b)` quando há NULLs (a propagação ocorre antes da agregação).
- **Junções externas** fabricam NULLs nas colunas do lado preservado-sem-par. Um NULL vindo da junção é indistinguível de um NULL armazenado, salvo se você testar uma coluna que é `NOT NULL` na origem (tipicamente a chave).
- **Restrições e NULL**: `NOT NULL` é a única restrição que rejeita NULL de forma direta; `CHECK (preco > 0)` **aceita** NULL; chave primária implica não nulo; unicidade, por padrão, trata NULLs como distintos (várias linhas com NULL passam), com opção em alguns motores de tratá-los como iguais; chave estrangeira não é verificada quando a coluna referenciadora é NULL (em chave composta, exceto no modo que exige tudo-ou-nada).
- **Ordenação**: a posição dos NULLs no `ORDER BY` não é definida pelo padrão de forma uniforme; torne-a explícita (`NULLS FIRST/LAST` ou expressão `CASE`).

**Pensar em conjuntos.** Uma consulta descreve **uma relação resultado** em função de outras, não um laço com estado. Consequências: (1) o motor pode reordenar, paralelizar e escolher algoritmo (junção por hash, ordenação, índice), o que um laço na aplicação impede; (2) uma operação sobre N linhas custa uma ida ao banco, não N (ver [11-acesso-a-dados-pela-aplicacao](./11-acesso-a-dados-pela-aplicacao.md)); (3) a correção depende de propriedades do resultado (unicidade, ausência de NULL, cardinalidade da junção), que você deve raciocinar antes de rodar.

## Regras

1. **DEVE** tratar toda tabela como bag: se o resultado precisa de linhas únicas, garanta por chave/`DISTINCT`/agrupamento conscientemente, não por acaso. Porque: junções e projeções geram duplicatas que somam em agregações (contagem e soma infladas).
2. **DEVE** declarar uma chave (primária ou candidata única e não nula) em toda tabela. Porque: sem chave não existe identidade de linha, e duplicatas indistinguíveis impedem atualizar, excluir ou reconciliar com precisão.
3. **DEVE** declarar **toda** chave candidata do significado do negócio (primária + restrições de unicidade nas alternativas). Porque: a unicidade só é garantida pelo banco se estiver declarada; checagem só na aplicação perde para concorrência.
4. **DEVE** usar `IS NULL`/`IS NOT NULL` (ou `IS [NOT] DISTINCT FROM`) para testar ausência; nunca `= NULL` ou `<> NULL`. Porque: ambos resultam em desconhecido e descartam todas as linhas.
5. **DEVE** usar `NOT EXISTS` (ou anti-junção equivalente) em vez de `NOT IN (subconsulta)` quando a coluna da subconsulta puder ser NULL. Porque: um único NULL na lista faz `NOT IN` nunca ser verdadeiro e o resultado vem vazio, sem erro.
6. **DEVE** colocar condição sobre a tabela do lado "opcional" de uma junção externa na cláusula `ON`, não no `WHERE`, quando quiser preservar as linhas sem par. Porque: `WHERE tabela_opcional.col = x` descarta as linhas com NULL e transforma a junção externa em interna.
7. **DEVE** declarar `NOT NULL` por padrão e abrir exceção justificada por coluna. Porque: NULL multiplica os estados possíveis de cada predicado e agregação; colunas obrigatórias eliminam essa classe de bug e ajudam o otimizador.
8. **DEVE** escrever `ORDER BY` sempre que a ordem importar (paginação, "último", "primeiro", exportação) e incluir desempate determinístico (ex.: a chave). Porque: sem ele a ordem é acidental; com empates, páginas repetem ou perdem linhas.
9. **DEVE** listar colunas explicitamente em `INSERT` e evitar `SELECT *` em código que não seja exploração. Porque: a posição das colunas muda com a evolução do esquema e quebra silenciosamente consumidores.
10. **DEVE** ter `COALESCE`/`NULLIF` onde o resultado de agregação ou junção externa chega a código que não tolera NULL (ex.: `SUM` de conjunto vazio). Porque: `SUM` sobre nenhuma linha é NULL, não 0.
11. **DEVERIA** modelar ausência opcional **fora** da tabela principal quando o grupo de atributos opcionais for grande ou tiver significado próprio (tabela filha 1:0..1 com chave igual à da mãe). Porque: evita colunas majoritariamente NULL e dá à ausência semântica explícita (a linha existe ou não).
12. **DEVERIA** representar estados com significado distinto ("não informado", "não aplicável", "desconhecido") por coluna de estado ou valor de domínio explícito, não por NULL sobrecarregado. Porque: NULL não informa o motivo da ausência.
13. **DEVERIA** preferir `UNION ALL` a `UNION` quando duplicatas são impossíveis ou irrelevantes. Porque: `UNION` impõe eliminação de duplicatas (ordenação ou hash) sem necessidade.
14. **DEVERIA** usar `COUNT(*)` para contar linhas e `COUNT(col)` apenas para contar valores presentes, de forma deliberada. Porque: a diferença é exatamente o número de NULLs e é fonte comum de relatório errado.
15. **DEVERIA** usar `JOIN ... ON`/`USING` com colunas nomeadas e evitar junção "natural". Porque: ela junta por todos os nomes iguais e muda de significado quando o esquema ganha uma coluna homônima.
16. **DEVERIA** raciocinar a cardinalidade de cada junção (1:1, 1:N, N:N) antes de agregar. Porque: junção N:N ou com chave incompleta fan-out multiplica linhas e infla `SUM`/`COUNT`.
17. **EVITAR** laços na aplicação que executam uma consulta por linha de outra consulta. Porque: transforma uma operação de conjunto em N viagens e impede o motor de escolher algoritmo.
18. **EVITAR** depender da ordem implícita de linhas ou de colunas. Porque: nenhuma das duas é garantida pelo modelo nem por SQL.
19. **EVITAR** usar string vazia, zero ou data sentinela (ex.: 1900-01-01, -1) como "sem valor". Porque: entra em somas, médias, comparações e ordenações como dado real; contradiz o domínio.
20. **EVITAR** inferir dependência funcional ou unicidade a partir dos dados atuais. Porque: DF é propriedade do significado; amostra pequena coincide por acaso e a restrição declarada errada rejeita dado legítimo no futuro.
21. **EVITAR** `x NOT IN (lista)` com lista dinâmica sem filtro de NULL, e `NOT IN` com colunas múltiplas nuláveis. Porque: semântica de três valores e, nos motores, custo potencialmente quadrático.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Coluna sempre tem valor no negócio | `NOT NULL` (+ `DEFAULT` se houver valor natural) | Permita NULL e documente o significado da ausência |
| Grupo de atributos opcionais é grande, coeso ou tem ciclo de vida próprio | Tabela filha 1:0..1 com a chave da mãe | Coluna anulável na própria tabela |
| Ausência tem causas distintas (não informado × não se aplica) | Coluna de estado ou domínio enumerado explícito | NULL único, com significado documentado |
| Precisa de "valor desconhecido" em coluna de FK opcional | FK anulável (a restrição só vale quando preenchida) | Se a relação é obrigatória: `NOT NULL` na FK |
| Chave composta com colunas anuláveis | Evite; torne as colunas `NOT NULL` | Use modo de correspondência total da FK, ou desmembre |
| Unicidade deve rejeitar vários NULLs | Opção "NULLs não distintos" ou índice único parcial/por expressão | Aceite o padrão (vários NULLs passam) e documente |
| Filtro "linhas de A sem correspondente em B" | `NOT EXISTS` ou `LEFT JOIN ... WHERE b.chave IS NULL` | `NOT IN` só se a coluna da subconsulta for `NOT NULL` garantida |
| Filtro "linhas de A com correspondente em B" | `EXISTS` (semijunção); `IN` é equivalente seguro mesmo quando há NULLs na lista (a armadilha é só do `NOT IN`) | `JOIN` + `DISTINCT` apenas se também precisar de colunas de B |
| Quer manter linhas de A sem par em B | `LEFT JOIN`, filtro de B no `ON` | `INNER JOIN` quando a ausência deve excluir a linha |
| Duplicatas são impossíveis ou aceitáveis | `UNION ALL`, sem `DISTINCT` | `UNION`/`DISTINCT` apenas quando a unicidade é requisito |
| Comparar com NULL tratando NULL = NULL | `IS NOT DISTINCT FROM` (ou `COALESCE` com sentinela fora do domínio) | `=` quando NULL deve descartar a linha |
| Resultado de agregação pode ser vazio | `COALESCE(SUM(x), 0)` | Deixe NULL se "sem dados" é informação para o consumidor |
| "Para todo" (divisão relacional) | `NOT EXISTS (A) ... NOT EXISTS (B)` duplo | Contagem comparada: `COUNT(DISTINCT) = total` com cuidado a duplicatas |
| Ordem importa | `ORDER BY` com desempate por chave | Não presuma ordem; trate o resultado como conjunto |

> Nota (posição minoritária): a teoria relacional estrita (Codd, Date e Darwen) rejeita NULL e duplicatas por completo, defendendo valores padrão por tipo e relações verdadeiramente conjuntos; a prática dominante convive com NULL e bags e aplica as regras acima para contê-los. As regras acima adotam a posição dominante: aceitar NULL e bags, mas confinar o primeiro (`NOT NULL` por padrão, tabelas filhas) e controlar o segundo (chaves, `DISTINCT` consciente).

> Nota (divergência de implementação): o tratamento de NULL em unicidade, a posição de NULL no `ORDER BY`, a concatenação com NULL e a existência de `IS DISTINCT FROM` variam entre motores, e há motores que tratam string vazia como NULL. Teste o comportamento no motor-alvo antes de depender dele; ver [05-modelagem-fisica-e-tipos-de-dados](./05-modelagem-fisica-e-tipos-de-dados.md).

## Checklist
**Ao planejar**

- [ ] Cada tabela tem chave candidata declarada; chaves alternativas têm restrição de unicidade.
- [ ] Cada coluna é `NOT NULL` ou tem justificativa escrita do que o NULL significa.
- [ ] Dependências funcionais do domínio listadas (quem determina quem); nenhuma inferida só de amostra.
- [ ] Domínios (tipo, faixa, formato) definidos por coluna, com `CHECK` quando aplicável; lembrar que `CHECK` aceita NULL.
- [ ] Estados de ausência com significados diferentes têm representação explícita.
- [ ] A cardinalidade de cada junção prevista é conhecida (1:1, 1:N, N:N) e a chave de junção é completa.
- [ ] Ordem e paginação exigidas pelo caso de uso têm `ORDER BY` determinístico definido.
- [ ] Normalização e chaves estrangeiras tratadas nos tópicos próprios ([03](./03-modelagem-logica-e-normalizacao.md), [04](./04-chaves-e-integridade-referencial.md)).

**Ao revisar**

- [ ] Nenhum `= NULL`/`<> NULL`; testes de ausência usam `IS [NOT] NULL` ou `IS [NOT] DISTINCT FROM`.
- [ ] Nenhum `NOT IN (subconsulta)` sobre coluna anulável; substituído por `NOT EXISTS`/anti-junção.
- [ ] Filtros sobre o lado opcional de `LEFT/RIGHT JOIN` estão no `ON` (ou há intenção explícita de junção interna).
- [ ] `COUNT(*)` × `COUNT(col)` escolhido de propósito; `SUM`/`AVG` sobre possível vazio tratados.
- [ ] `UNION` × `UNION ALL` escolhido de propósito; `DISTINCT` não usado para mascarar junção que duplica.
- [ ] Soma/contagem após junção N:N ou fan-out foi verificada contra o total na tabela de origem.
- [ ] `ORDER BY` presente onde a ordem importa, com desempate; posição de NULL explícita se relevante.
- [ ] `INSERT` e consumidores sem dependência de ordem de colunas; sem `SELECT *` em código de produção.
- [ ] Nenhum valor sentinela fingindo ausência.
- [ ] Nenhum laço aplicação-banco por linha onde uma consulta de conjunto resolve.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consulta com `NOT IN (subconsulta)` retorna 0 linhas "sem erro" | Há NULL na lista: usar `NOT EXISTS` ou filtrar `IS NOT NULL` na subconsulta |
| `WHERE col = NULL` não devolve nada | Trocar por `col IS NULL` |
| `LEFT JOIN` devolve o mesmo que `INNER JOIN` | Filtro do lado opcional foi parar no `WHERE`; mover para `ON` |
| Soma ou contagem maior que a esperada após `JOIN` | Fan-out por junção N:N ou chave incompleta; agregar antes de juntar ou corrigir a chave |
| `DISTINCT` espalhado "para limpar" duplicatas | Descobrir a causa (junção, chave ausente) e corrigi-la; `DISTINCT` só quando unicidade é requisito |
| `COUNT(col)` menor que `COUNT(*)` e ninguém sabe por quê | Há NULLs; definir o que se quer contar |
| Relatório com `SUM` NULL para períodos sem dados | `COALESCE(SUM(...), 0)` onde o consumidor exige número |
| `SUM(a + b)` ≠ `SUM(a) + SUM(b)` | NULLs em `a` ou `b`; decidir semântica e usar `COALESCE` antes da soma |
| Duas linhas "iguais" que não conseguem ser excluídas separadamente | Tabela sem chave; adicionar chave e deduplicar |
| Várias linhas com o "mesmo" e-mail apesar de `UNIQUE` | Coluna anulável e NULLs são distintos em unicidade; `NOT NULL` ou unicidade com NULLs não distintos |
| `CHECK (valor > 0)` e mesmo assim entrou NULL | `CHECK` aceita desconhecido; acrescentar `NOT NULL` |
| Coluna com 0, "", "N/A" ou 9999-12-31 significando "vazio" | Tornar anulável com significado documentado, ou coluna de estado |
| Tabela com dezenas de colunas quase sempre NULL | Extrair grupos opcionais em tabelas filhas 1:0..1 |
| Página 2 repete ou perde itens da página 1 | `ORDER BY` ausente ou sem desempate único |
| `INSERT INTO t VALUES (...)` quebra após adicionar coluna | Listar as colunas no `INSERT` |
| Junção natural passa a devolver linhas diferentes após migração | Trocar por `JOIN ... ON` com colunas nomeadas |
| Laço na aplicação: 1 consulta + N consultas filhas | Uma consulta de junção ou `IN`/`EXISTS` com o conjunto; ver [11](./11-acesso-a-dados-pela-aplicacao.md) |
| "Já rodei e deu certo" para uma DF ou unicidade nova | Raciocinar sobre o significado; validar com o dono do domínio, não só com dados atuais |

## Exemplo agnóstico
Esquema neutro (SQL padrão). `cliente` e `pedido` com relação 1:N; `pedido.cupom_id` é opcional.

```sql
CREATE TABLE cliente (
  cliente_id  INTEGER      NOT NULL PRIMARY KEY,
  email       VARCHAR(200) NOT NULL UNIQUE,      -- chave alternativa
  nome        VARCHAR(100) NOT NULL
);

CREATE TABLE cupom (
  cupom_id    INTEGER      NOT NULL PRIMARY KEY,
  desconto    NUMERIC(5,2) NOT NULL CHECK (desconto > 0)
);

CREATE TABLE pedido (
  pedido_id   INTEGER      NOT NULL PRIMARY KEY,
  cliente_id  INTEGER      NOT NULL REFERENCES cliente(cliente_id),
  cupom_id    INTEGER      NULL     REFERENCES cupom(cupom_id),  -- ausência = "sem cupom"
  total       NUMERIC(12,2) NOT NULL
);
```

Dados: `cliente` = {1, 2, 3}; `pedido` = {(10,1,NULL,100), (11,1,7,50), (12,2,NULL,30)}.

**1. Clientes sem nenhum pedido (anti-junção correta).**
```sql
-- correto: ignora NULL em pedido.cupom_id porque compara a chave
SELECT c.cliente_id
FROM cliente c
WHERE NOT EXISTS (SELECT 1 FROM pedido p WHERE p.cliente_id = c.cliente_id);
-- -> 3

-- ARMADILHA: pedido.cupom_id é anulável
SELECT c.cliente_id FROM cliente c
WHERE c.cliente_id NOT IN (SELECT p.cupom_id FROM pedido p);
-- lista = {NULL, 7, NULL}; "x NOT IN lista" = x<>NULL AND x<>7 AND x<>NULL
-- = desconhecido para todo x -> resultado VAZIO, sem erro
```

**2. Junção externa: filtro no lugar errado.**
```sql
-- todos os clientes, e o total só dos pedidos com cupom
SELECT c.cliente_id, p.total
FROM cliente c LEFT JOIN pedido p
  ON p.cliente_id = c.cliente_id AND p.cupom_id IS NOT NULL;   -- filtro no ON: mantém clientes 2 e 3 com NULL
-- (1,50) (2,NULL) (3,NULL)

SELECT c.cliente_id, p.total
FROM cliente c LEFT JOIN pedido p ON p.cliente_id = c.cliente_id
WHERE p.cupom_id IS NOT NULL;                                   -- filtro no WHERE: vira junção interna
-- (1,50)
```

**3. Agregações e NULL.**
```sql
SELECT COUNT(*)            AS linhas,        -- 3
       COUNT(cupom_id)     AS com_cupom,     -- 1
       SUM(total)          AS soma           -- 180
FROM pedido;

SELECT COALESCE(SUM(total), 0) AS soma_vazia
FROM pedido WHERE pedido_id < 0;             -- 0 (sem COALESCE seria NULL)
```

**4. Fan-out por junção que infla a agregação.**
```sql
-- pedido (1:N) item; juntar e somar pedido.total conta o total uma vez por item
SELECT SUM(p.total) FROM pedido p JOIN item i ON i.pedido_id = p.pedido_id;  -- errado se houver vários itens
-- correto: agregar na granularidade certa
SELECT SUM(p.total) FROM pedido p
WHERE EXISTS (SELECT 1 FROM item i WHERE i.pedido_id = p.pedido_id);
```

**5. Modelar ausência opcional fora da tabela principal.**
```sql
-- em vez de 8 colunas anuláveis de "dados de entrega expressa" em pedido:
CREATE TABLE pedido_entrega_expressa (
  pedido_id  INTEGER NOT NULL PRIMARY KEY REFERENCES pedido(pedido_id),  -- 1:0..1
  janela     VARCHAR(20) NOT NULL,
  contato    VARCHAR(100) NOT NULL
);
-- a existência da linha carrega o significado; nenhuma coluna precisa de NULL
```

**6. Álgebra → SQL.** `π cliente_id, total ( σ total > 40 ( pedido ⋈ cliente ) )` equivale a:
```sql
SELECT p.cliente_id, p.total
FROM pedido p JOIN cliente c ON c.cliente_id = p.cliente_id
WHERE p.total > 40;
```
O motor pode aplicar a seleção antes da junção sem mudar o resultado.

## Referências
**Livros**

- Silberschatz, Korth, Sudarshan, *Database System Concepts*, 7ª ed. (McGraw-Hill, 2019), partes sobre modelo relacional, álgebra relacional, SQL e projeto — https://www.db-book.com/ — embasa: página oficial do livro (sumário, capítulos, material de apoio) como base canônica para a terminologia de relação, tupla, chaves, álgebra e SQL; o texto do capítulo não foi lido, apenas a página oficial.

**Artigos/papers**

- A. Birler, T. Neumann, *On the Vexing Difficulty of Evaluating IN Predicates*, CIDR 2026 — https://db.in.tum.de/~birler/papers/inpred.pdf — embasa: `IN`/`NOT IN` com NULL seguem a lógica de três valores, comportam-se como semijunção apenas sem NULL, e a avaliação conforme o padrão pode ser quadrática (regras 5 e 21).

**Blogs**

- Markus Winand, *modern-sql.com: NULL* — https://modern-sql.com/concept/null — embasa: NULL como marcador de ausência, propagação, `AND`/`OR`, agregações que ignoram NULL, `DISTINCT`/`GROUP BY` tratando NULLs como iguais, `IS [NOT] DISTINCT FROM`, `COALESCE`/`NULLIF`, variação entre motores na ordenação e em unicidade.
- jOOQ, *Don't do this: NOT IN* — https://www.jooq.org/doc/dev/manual/reference/dont-do-this/dont-do-this-sql-not-in — embasa: `NOT IN` com NULL reduz a desconhecido e devolve vazio; `NOT EXISTS` como alternativa (regra 5, exemplo 1).

**Sites/guias de referência**

- Documentação do PostgreSQL, *Comparison Functions and Operators* — https://www.postgresql.org/docs/current/functions-comparison.html — embasa: comparações com NULL resultam em desconhecido; `IS [NOT] DISTINCT FROM`; `IS [NOT] NULL`.
- Documentação do PostgreSQL, *Logical Operators* — https://www.postgresql.org/docs/current/functions-logical.html — embasa: tabelas-verdade de `AND`, `OR`, `NOT` com NULL.
- Documentação do PostgreSQL, *Aggregate Functions* — https://www.postgresql.org/docs/current/functions-aggregate.html — embasa: agregados ignoram NULL; `count(*)` × `count(expr)`; agregados sobre conjunto vazio.
- Documentação do PostgreSQL, *Combining Queries (UNION, INTERSECT, EXCEPT)* — https://www.postgresql.org/docs/current/queries-union.html — embasa: eliminação de duplicatas por padrão e semântica de multiconjunto das versões `ALL`.
- Documentação do PostgreSQL, *Table Expressions (joins)* — https://www.postgresql.org/docs/current/queries-table-expressions.html — embasa: junções externas, `ON` × `WHERE`, risco da junção natural, padrão anti-junção.
- Documentação do PostgreSQL, *Constraints* — https://www.postgresql.org/docs/current/ddl-constraints.html — embasa: `NOT NULL`, `CHECK` aceitando NULL, unicidade com NULL, chave primária, chave estrangeira e modo de correspondência com colunas nulas.
- CMU 15-445/645, Lecture #01 *Relational Model & Algebra* (notas, Andy Pavlo, Fall 2024) — https://15445.courses.cs.cmu.edu/fall2024/schedule.html (notas: https://15445.courses.cs.cmu.edu/fall2024/notes/01-relationalmodel.pdf) — embasa: independência de dados, estrutura/integridade/manipulação, chave primária e estrangeira, operadores da álgebra e mapeamento para SQL, declarativo × procedural.
- Wikipedia, *Relational algebra* — https://en.wikipedia.org/wiki/Relational_algebra — embasa: operadores, junções externas como extensão, tabelas SQL como bag e identidades que falham em bags.
- Wikipedia, *Relational model* — https://en.wikipedia.org/wiki/Relational_model — embasa: cabeçalho/corpo, grau/cardinalidade, tupla como proposição, desvios de SQL (duplicatas, ordem de colunas, NULL) e a crítica de Date e Darwen (nota minoritária).
