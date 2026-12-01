---
assunto: banco-de-dados
topico: padroes-de-modelagem-recorrentes
resumo: Soluções conhecidas e antipadrões para hierarquias, herança, associações polimórficas, atributos dinâmicos, dados temporais, máquinas de estado, listas ordenadas e grafos em banco relacional.
quando_ler: ao modelar árvores, tipos e subtipos, atributos variáveis, validade temporal ou histórico de linhas, antes de criar a tabela.
relacionados: [banco-de-dados/03-modelagem-logica-e-normalizacao, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/05-modelagem-fisica-e-tipos-de-dados, banco-de-dados/06-desnormalizacao-consciente, banco-de-dados/09-indices, banco-de-dados/20-modelagem-nao-relacional]
---
# Padrões e antipadrões de modelagem recorrentes

Este tópico cobre estruturas que o modelo relacional não expressa de forma direta. Para normalização veja [03](./03-modelagem-logica-e-normalizacao.md); para chaves e constraints veja [04](./04-chaves-e-integridade-referencial.md); para tipos físicos veja [05](./05-modelagem-fisica-e-tipos-de-dados.md); para índices veja [09](./09-indices.md). Modelagem em bancos de documento e grafo nativos está em [20](./20-modelagem-nao-relacional.md). Trilha de auditoria e soft delete como política de dados, estratégias por tenant e máquinas de estado na aplicação ficam em outros assuntos da base e não são tratadas aqui.

## Conceitos

**Critério geral.** O modelo relacional representa fatos como linhas com colunas tipadas e vínculos por chave estrangeira. Hierarquia, herança, variação de atributos e tempo exigem uma convenção sobre esse modelo. Cada convenção troca algo: integridade declarativa, simplicidade de escrita, desempenho de leitura ou número de tabelas. A escolha correta depende do padrão de acesso, não da elegância do desenho. Preserve a integridade declarativa (chave estrangeira, `CHECK`, unicidade, exclusão) sempre que o custo for razoável, porque o banco aplica essas regras para todos os clientes e a aplicação não.

**Hierarquias e árvores.** Quatro modelos clássicos:

- *Lista de adjacência*: cada nó guarda a referência do pai (`parent_id`). Uma tabela, integridade referencial nativa, escrita trivial. Subárvore e ancestrais exigem consulta recursiva.
- *Caminho materializado (enumeração de caminho)*: cada nó guarda a sequência de ancestrais (`/1/4/9/`). Subárvore e breadcrumb viram consulta por prefixo. Não há integridade referencial sobre o caminho e mover subárvore reescreve os caminhos dos descendentes.
- *Conjuntos aninhados (nested sets)*: cada nó guarda `esq` e `dir`, intervalo que contém os intervalos dos descendentes. Subárvore é consulta de intervalo sem recursão. Inserir, mover e remover renumeram muitas linhas, e não há integridade referencial.
- *Tabela de fechamento (closure table)*: tabela separada com todos os pares ancestral-descendente, inclusive o par de cada nó consigo mesmo (profundidade 0). Todas as operações são fáceis e a integridade referencial vale. O custo é armazenamento, que no pior caso cresce com o quadrado do número de nós, e escrita em várias linhas.

Variantes menos usadas: árvores de inserção frequente (intervalos aninhados, codificação por números racionais) reduzem renumeração; códigos hierárquicos semânticos (tipo Dewey) servem a classificações estáveis.

Comparativo (fácil/difícil):

| Operação | Adjacência | Caminho | Conj. aninhados | Fechamento |
|---|---|---|---|---|
| Tabelas | 1 | 1 | 1 | 2 |
| Filhos diretos | fácil | difícil | difícil | fácil |
| Subárvore | difícil sem recursão | fácil | fácil | fácil |
| Ancestrais | difícil sem recursão | fácil | fácil | fácil |
| Inserir nó | fácil | fácil | difícil | fácil |
| Mover subárvore | fácil | médio (reescreve caminhos) | difícil | médio (reescreve pares) |
| Integridade referencial | sim | não | não | sim |

Consulta recursiva (`WITH RECURSIVE`, padrão SQL) torna a lista de adjacência utilizável: um termo não recursivo (âncora), `UNION ALL` e um termo recursivo que referencia o próprio resultado. Ela é avaliada de forma iterativa. A ordem de visita é indefinida, então ordenação em profundidade ou largura exige coluna calculada (caminho como array, ou profundidade). Ciclos em dados fazem a recursão não terminar; a defesa é acumular o caminho percorrido e parar quando o nó se repete (ou a cláusula `CYCLE` do padrão, quando existe).

**Herança.** Banco relacional não tem herança de tipo. Três mapeamentos (de padrões de mapeamento objeto-relacional):

- *Tabela única*: todos os campos de toda a hierarquia numa tabela, com coluna discriminadora. Zero junções. Muitas colunas anuláveis, constraints de obrigatoriedade por subtipo só via `CHECK` condicional, tabela larga.
- *Tabela por classe*: uma tabela para a raiz com campos comuns e uma por subtipo, ligada pela mesma chave primária (que também é chave estrangeira para a raiz). Estrutura limpa, colunas não anuláveis, referências podem apontar para a raiz ou para o subtipo. Exige junção para ler uma entidade completa.
- *Tabela por classe concreta*: uma tabela completa por subtipo concreto, sem tabela da raiz. Sem junção para ler um subtipo. Sem tabela comum, então referenciar "qualquer subtipo" por chave estrangeira não é possível e consulta sobre o supertipo exige união; mudança em campo comum replica em todas as tabelas.

**Associações polimórficas.** Uma coluna de tipo mais uma coluna de id apontando para tabelas diferentes (`dono_tipo`, `dono_id`). O banco não pode declarar chave estrangeira para "uma de várias tabelas", portanto a integridade referencial se perde.

**Atributos dinâmicos.** Duas formas:

- *EAV (entidade-atributo-valor)*: tabela `(entidade_id, atributo, valor)` com valor em texto. Sem tipos, sem constraints por atributo, nome de atributo livre (erro de digitação cria atributo novo), reconstruir uma entidade exige uma junção por atributo.
- *Coluna de documento semiestruturado (JSON binário)*: um documento por linha, com índices por chave ou por conteúdo. Mantém o conjunto de colunas estável e aceita atributos raros. Estrutura não é validada pelo banco por padrão, comparação é sensível a tipo, atualização trava a linha inteira (documento grande aumenta contenção) e não há `ENUM`/domínio por chave sem `CHECK` explícito.

**Dados temporais.** Duas dimensões independentes:

- *Tempo válido (efetivo, de mundo real)*: quando o fato era verdade na realidade.
- *Tempo de transação (de registro)*: quando o banco passou a acreditar nele.
Tabela *temporal de tempo válido* guarda um intervalo de validade por linha. Tabela *de histórico por transação* é só de acréscimo; nova crença substitui a antiga sem apagá-la. Tabela *bitemporal* tem os dois intervalos e responde "o que acreditávamos em T2 sobre o que valia em T1". Padrões de modelagem de objetos no tempo: log de auditoria (barato, difícil de consultar), efetividade (objeto com período de validade explícito), propriedade temporal (acessor que recebe data), snapshot (visão do objeto numa data).

Intervalos usam convenção semiaberta `[início, fim)`: dois períodos adjacentes compartilham a fronteira sem sobreposição nem lacuna. Fim aberto representa "até segunda ordem" (nulo ou valor sentinela, conforme o tipo). Tipos nativos de intervalo, quando existem, permitem *restrição de exclusão* (proibir sobreposição para a mesma chave) declarativa; sem eles, a unicidade simples de `(chave, início)` não impede sobreposição.

**Máquinas de estado persistidas.** Estado atual numa coluna restrita a um conjunto fechado, e transições válidas registradas como dado ou verificadas em código. Quando a história das transições importa, guarda-se uma tabela de transições (de, para, quando, quem) além do estado atual.

**Listas ordenadas.** Relação é conjunto sem ordem. Ordem precisa de coluna explícita (posição inteira, posição com lacunas, chave fracionária/lexicográfica ou lista ligada).

**Grafos.** Grafos gerais (vários pais, ciclos permitidos) cabem em tabela de arestas `(origem, destino, atributos)` e consulta recursiva com detecção de ciclo. A tabela de fechamento também suporta DAG (vários pais).

## Regras

1. **DEVE** escolher o modelo de árvore pelo padrão de acesso dominante antes de desenhar a tabela (ver Decisões). Porque: cada modelo torna uma operação fácil e outra cara; a escolha errada só aparece com volume.
2. **DEVE** usar lista de adjacência com consulta recursiva como padrão para hierarquias pequenas ou médias, de profundidade moderada, quando o banco suporta consulta recursiva. Porque: é o modelo mais simples, mantém chave estrangeira e escrita barata.
3. **DEVE** declarar chave estrangeira do `parent_id` para a própria tabela e impedir que o nó seja pai de si mesmo (`CHECK (id <> parent_id)`). Porque: sem isso nascem órfãos e laços triviais.
4. **DEVE** proteger consultas recursivas contra ciclo (acumular caminho e parar na repetição) e contra profundidade ilimitada quando o dado vem de fonte não confiável. Porque: um ciclo nos dados derruba a consulta ou esgota recursos.
5. **DEVE** evitar contagem de nós incorreta em tabela de fechamento: incluir o par reflexivo (profundidade 0), chave primária `(ancestral, descendente)` e chaves estrangeiras para a tabela de nós, e executar inserção, movimentação e remoção numa única transação. Porque: escrita em várias linhas deixa a árvore inconsistente se for interrompida.
6. **DEVERIA** usar tabela de fechamento quando leituras de subárvore e ancestrais dominam, a árvore muda com frequência moderada e integridade referencial é exigida; usar caminho materializado quando só se consulta por prefixo (breadcrumb, escopo) e o tipo/índice de caminho do banco ajuda. Porque: são os modelos que equilibram leitura e escrita sem abrir mão de simplicidade.
7. **DEVERIA** reservar conjuntos aninhados a árvores quase imutáveis e muito lidas (catálogos, taxonomias estáveis). Porque: renumeração em cada escrita é cara e propensa a contenção.
8. **DEVE** representar um "tipo com subtipos" escolhendo explicitamente uma das três estratégias de herança e registrando o motivo. Porque: a decisão define junções, nulos e integridade por décadas de uso.
9. **DEVERIA** usar tabela por classe (raiz + subtipos com mesma chave) quando subtipos têm atributos obrigatórios próprios e outras tabelas precisam referenciar "qualquer subtipo". Porque: mantém `NOT NULL` e chave estrangeira para a raiz.
10. **DEVERIA** usar tabela única quando os subtipos diferem pouco e a leitura polimórfica é o caso comum, acompanhada de coluna discriminadora com `CHECK` e `CHECK`s condicionais por subtipo. Porque: elimina junção e a rigidez só custa colunas nulas.
11. **DEVERIA** usar tabela por classe concreta só quando subtipos quase não compartilham consultas e ninguém referencia o supertipo. Porque: sem tabela comum perdem-se chave estrangeira para o supertipo e consulta única.
12. **EVITAR** o recurso de herança de tabela do próprio SGBD para modelar tipos. Porque: não herda chave primária, unicidade nem chave estrangeira como esperado; use chave estrangeira explícita ou o recurso nativo de particionamento (ver [16](./16-particionamento.md)).
13. **EVITAR** associação polimórfica com par (tipo, id). Porque: impede chave estrangeira, permite órfãos e força toda consulta a filtrar duas colunas.
14. **DEVE**, quando a associação precisa apontar para vários tipos de pai, escolher uma alternativa com integridade: tabela de vínculo por tipo de pai, ou arco exclusivo (uma coluna de chave estrangeira anulável por pai com `CHECK` de "exatamente uma preenchida" e índice único parcial), ou referência invertida (cada pai guarda a chave do filho), ou supertabela comum que os pais referenciam. Porque: cada uma devolve a chave estrangeira declarativa.
15. **EVITAR** EAV para atributos de entidade. Porque: perde tipo, constraint, legibilidade e desempenho; cada atributo vira uma junção.
16. **DEVERIA**, para atributos variáveis, modelar as colunas estáveis e frequentes como colunas tipadas e confinar a variação rara a uma única coluna de documento semiestruturado, com `CHECK` mínimo de estrutura e índice por conteúdo ou por expressão para as chaves consultadas. Porque: preserva integridade onde importa e dá flexibilidade onde o dado é incerto.
17. **DEVE** promover a coluna real qualquer chave de documento que passe a ser filtrada, ordenada, junta ou restringida com frequência. Porque: coluna tipada tem estatística, constraint e índice mais eficientes.
18. **EVITAR** documentos grandes e muito atualizados numa linha, e valores monetários ou identificadores relacionais dentro do documento. Porque: atualização trava a linha toda e o documento não tem tipo nem chave estrangeira.
19. **DEVE** distinguir, ao primeiro requisito de histórico, tempo válido de tempo de transação, e escolher conscientemente o que precisa ser consultável (só o estado atual, histórico de validade, histórico de crenças, ou ambos). Porque: confundir as dimensões produz histórico que não responde às perguntas reais.
20. **DEVE** representar período como intervalo semiaberto `[início, fim)`, com início não nulo e `fim > início`. Porque: evita lacuna e dupla contagem na fronteira.
21. **DEVE** impedir sobreposição de períodos para a mesma chave por restrição de exclusão sobre intervalo quando o SGBD oferece, ou por mecanismo equivalente transacional quando não oferece. Porque: unicidade de `(chave, início)` não detecta sobreposição.
22. **DEVE** evitar `BETWEEN` fechado para intervalos de tempo; usar `>= início AND < fim`. Porque: o fechamento duplica linhas na fronteira.
23. **DEVERIA** guardar instantes em tipo com fuso (ou em UTC por convenção explícita) e datas de calendário em tipo de data. Porque: aritmética com fuso e horário de verão fica correta apenas para instantes inequívocos.
24. **DEVERIA** usar tabela de histórico de acréscimo (nunca atualizar a crença anterior) quando tempo de transação importa; correção retroativa de fato é nova linha com novo intervalo de transação. Porque: reconstruir "o que sabíamos em T" exige que o passado de crença seja imutável.
25. **EVITAR** bitemporalidade quando não há correção retroativa nem exigência de reconstruir crenças. Porque: dobra a complexidade de consulta e atualização; tempo válido apenas, ou log de auditoria, costuma bastar. Guardar os dados de entrada de cada ação pode suprir a auditoria.
26. **DEVE** restringir o estado de uma máquina de estado persistida a um conjunto fechado (tabela de domínio com chave estrangeira, ou `CHECK`), com estado inicial não nulo. Porque: estado fora do conjunto é bug que o banco pode barrar.
27. **DEVERIA** registrar transições numa tabela de acréscimo (entidade, de, para, instante, ator) quando o caminho percorrido importa, atualizando o estado atual na mesma transação. Porque: o estado atual sozinho perde a história.
28. **DEVERIA** impor transições válidas por tabela de transições permitidas e verificação na mesma transação da mudança. Porque: a regra fica dado versionável e não depende de cada chamador.
29. **DEVE**, para lista ordenada, manter coluna de posição explícita com unicidade `(lista, posição)` quando a ordem é exigida, escolhendo o esquema (inteiro denso, lacunas, fracionário) conforme a frequência de reordenação. Porque: sem coluna a ordem é indefinida; inteiro denso exige renumerar em cada inserção no meio.
30. **EVITAR** armazenar listas de ids numa única coluna delimitada (violação de primeira forma normal). Porque: impede chave estrangeira, busca indexada e consultas agregadas; use tabela de interseção.
31. **EVITAR** clonar tabelas ou colunas para crescer (uma tabela por ano, uma coluna por mês). Porque: multiplica esquema e consultas; use particionamento (ver [16](./16-particionamento.md)) ou tabela filha.
32. **DEVE** modelar grafo geral como tabela de nós e tabela de arestas com chaves estrangeiras, atributos na aresta, e consulta recursiva com detecção de ciclo e limite de profundidade. Porque: mantém integridade e dispensa estrutura externa para grafos pequenos a médios.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Árvore pequena/média, sobretudo leitura de pai/filhos, escrita frequente | Lista de adjacência + consulta recursiva | Subir para fechamento ou caminho |
| Subárvore e ancestrais muito lidos, nós movem, integridade referencial exigida | Tabela de fechamento | Caminho materializado |
| Só precisa de breadcrumb ou escopo por prefixo, tipo de caminho com índice existe | Caminho materializado | Fechamento |
| Árvore quase imutável, leitura de subárvore dominante, sem recursão disponível | Conjuntos aninhados | Fechamento |
| Vários pais por nó (DAG) | Tabela de fechamento ou tabela de arestas + recursão | Lista de adjacência não serve |
| Subtipos quase iguais, leitura polimórfica comum | Tabela única + discriminador + `CHECK` | Tabela por classe |
| Subtipos com atributos obrigatórios próprios e referência ao supertipo | Tabela por classe | Tabela única se os nulos forem poucos |
| Subtipos independentes, sem referência ao supertipo | Tabela por classe concreta | Tabela por classe |
| Associação para vários tipos de pai | Tabelas de vínculo por pai ou arco exclusivo com `CHECK` | Referência invertida; nunca (tipo, id) |
| Atributos conhecidos e estáveis | Colunas tipadas | — |
| Atributos raros ou de origem externa, estrutura variável | Coluna de documento + índice + `CHECK` mínimo | Tabela filha tipada por subtipo |
| Atributo variável passa a ser consultado sempre | Promover a coluna | Manter no documento |
| Atributos dinâmicos controlados pelo usuário, em volume, com tipo exigido | Tabela de definição de atributos + valores tipados (colunas por tipo) apenas se coluna de documento não servir | Evitar EAV puro |
| Precisa só do estado atual | Tabela sem histórico | — |
| Precisa de linha do tempo de validade | Intervalo semiaberto + exclusão | Colunas `de`/`até` com verificação transacional |
| Correções retroativas devem ser rastreáveis ("o que sabíamos") | Bitemporal (dois intervalos) ou eventos com duas datas | Só tempo válido + log de auditoria |
| Histórico raramente consultado e sem necessidade de velocidade | Log de auditoria | Intervalos explícitos |
| Estado com transições relevantes | Coluna de estado + tabela de transições | Só coluna de estado |
| Ordem de poucos itens, reordenação rara | Inteiro denso (renumera) | Lacunas ou chave fracionária |
| Reordenação frequente em listas longas | Lacunas ou chave lexicográfica | Lista ligada (acesso por posição é caro) |

> Nota (posição minoritária): parte dos autores aceita EAV em contextos restritos (metadados de configuração de baixíssima cardinalidade, sistemas de modelo "aberto" como plataformas de formulário configurável). A posição dominante, adotada aqui, é evitá-lo e preferir coluna de documento ou tabelas por subtipo. Parte dos autores também aceita associação polimórfica em frameworks que a impõem por convenção; a posição dominante é que a perda de integridade referencial só é tolerável com verificação periódica de órfãos e é preferível o arco exclusivo ou a tabela por pai. Autores que preferem o arco exclusivo contra tabelas por pai argumentam que o custo de colunas anuláveis é baixo e a consulta fica mais simples; ambas as alternativas mantêm chave estrangeira. Sobre árvores: um benchmark antigo mostrou lista de adjacência e caminho mais rápidos que conjuntos aninhados em árvore rasa; não generalize, meça com seu perfil de profundidade e escrita.

## Checklist

**Ao planejar**

- [ ] A estrutura é de fato uma árvore, DAG ou grafo? Há ciclos possíveis? Qual a profundidade máxima esperada?
- [ ] Listou as operações dominantes (filhos, subárvore, ancestrais, mover, apagar) e sua frequência relativa de leitura e escrita?
- [ ] O modelo de hierarquia escolhido mantém ou perde integridade referencial, e o dado perdido é verificado de outra forma?
- [ ] Para tipo com subtipos: escolheu tabela única, por classe ou por classe concreta, e anotou o motivo e as junções esperadas?
- [ ] Alguma associação aponta para mais de uma tabela? Qual alternativa com chave estrangeira usará?
- [ ] Atributos variáveis: quais são estáveis (colunas) e quais são realmente variáveis (documento)?
- [ ] Respondeu "qual dimensão de tempo importa" (válido, transação ou ambos) e quais perguntas históricas o sistema precisa responder?
- [ ] Definiu convenção de período (semiaberto, fim aberto, fuso) e como impedir sobreposição?
- [ ] Estados possíveis e transições válidas estão enumerados? O histórico de transições é exigido?
- [ ] Listas com ordem têm esquema de posição escolhido conforme a taxa de reordenação?

**Ao revisar**

- [ ] Nenhum par (tipo, id) aponta para tabelas diferentes sem alternativa com integridade.
- [ ] Nenhuma coluna guarda lista delimitada de ids ou valores; há tabela de interseção.
- [ ] Nenhuma tabela EAV com valor em texto genérico para atributos de domínio.
- [ ] Colunas de documento têm `CHECK` mínimo, índice para as chaves consultadas e nenhum campo relacional crítico (chave, dinheiro, status) dentro delas.
- [ ] Consulta recursiva tem detecção de ciclo e, quando cabível, limite de profundidade.
- [ ] Tabela de fechamento tem par reflexivo, chaves e escrita transacional para inserir, mover e remover.
- [ ] Intervalos são semiabertos, `fim > início`, e há exclusão de sobreposição por chave.
- [ ] Nenhum `BETWEEN` fechado sobre instantes; instantes com fuso explícito.
- [ ] Histórico por transação só acrescenta linhas; correções criam nova linha, não alteram a anterior.
- [ ] Coluna de estado restrita a conjunto fechado; transições registradas quando necessário.
- [ ] Coluna de posição tem unicidade por lista; reordenação não tem janela de duplicidade (checagem adiada ou atualização em uma instrução).
- [ ] Nenhuma tabela ou coluna clonada por período (uma por ano, uma por mês).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabela com `parent_id` sem chave estrangeira, ou sem `CHECK` contra auto-referência | Declarar chave estrangeira e `CHECK`; limpar órfãos antes |
| Consulta recursiva roda sem parar ou satura memória | Acumular caminho, parar em repetição, impor limite de profundidade; corrigir ciclos nos dados |
| Caminho materializado com ids concatenados sem chave estrangeira, e mover galho exige reescrever muitos caminhos | Migrar para fechamento ou lista de adjacência; ao mover, atualizar descendentes por prefixo numa transação |
| Conjuntos aninhados com muitas escritas, bloqueios longos e `esq`/`dir` inconsistentes | Migrar para fechamento ou adjacência com recursão |
| Tabela de fechamento sem par reflexivo, ou com pares desatualizados após mover/apagar | Reconstruir a partir da adjacência; envolver operações em transação |
| Tabela única com dezenas de colunas nulas e nenhuma restrição de obrigatoriedade por subtipo | `CHECK` condicional por discriminador, ou migrar para tabela por classe |
| Tabela por classe concreta com consulta sobre "todos os subtipos" feita por `UNION` espalhado e chave estrangeira impossível | Introduzir tabela de supertipo comum (tabela por classe) |
| Coluna `dono_tipo` + `dono_id` sem chave estrangeira; relatório de órfãos não vazio | Arco exclusivo com `CHECK`, tabelas de vínculo por pai, ou referência invertida |
| Tabela `(entidade, atributo, valor)` com valor em texto; consulta com muitas auto-junções | Colunas tipadas para o estável, coluna de documento para o raro; promover chaves frequentes |
| Coluna de documento usada como "tabela sem esquema" para tudo, sem índice e sem restrição | Extrair campos críticos para colunas; `CHECK` mínimo; índice por conteúdo ou expressão |
| Documento grande reescrito a cada pequeno evento; contenção de linha | Separar parte volátil em tabela filha ou coluna própria |
| Colunas `de`/`até` sem verificação de sobreposição; lacunas e linhas duplicadas na troca de vigência | Intervalo semiaberto com restrição de exclusão |
| `BETWEEN inicio AND fim` sobre timestamps duplica registros à meia-noite | `>= inicio AND < fim` |
| Histórico feito atualizando a linha e guardando só o valor anterior | Tabela de acréscimo com intervalo de transação |
| Sistema bitemporal sem necessidade de reconstruir crenças; consultas complexas e usuários confusos | Reduzir a tempo válido mais log de auditoria |
| Coluna de estado em texto livre, valores inconsistentes, sem histórico | Conjunto fechado com chave estrangeira; tabela de transições |
| Coluna `posicao` com valores duplicados após reordenar | Unicidade `(lista, posicao)` com checagem adiada ou atualização em instrução única; ou esquema com lacunas |
| Colunas `valor_jan`, `valor_fev`... ou tabelas `vendas_2024`, `vendas_2025` | Tabela filha normalizada ou particionamento |
| Lista de ids em coluna de texto separada por vírgula | Tabela de interseção com duas chaves estrangeiras |

## Exemplo agnóstico

Esquema neutro, SQL padrão com extensões comentadas.

**1. Árvore: adjacência com consulta recursiva e detecção de ciclo**

```sql
CREATE TABLE categoria (
  id        BIGINT PRIMARY KEY,
  pai_id    BIGINT REFERENCES categoria(id),
  nome      TEXT NOT NULL,
  CHECK (pai_id IS NULL OR pai_id <> id)
);

-- Subárvore de :raiz com profundidade, caminho e parada em ciclo
WITH RECURSIVE sub(id, pai_id, nome, profundidade, caminho, ciclo) AS (
  SELECT c.id, c.pai_id, c.nome, 0, ARRAY[c.id], FALSE
  FROM categoria c WHERE c.id = :raiz
  UNION ALL
  SELECT c.id, c.pai_id, c.nome, s.profundidade + 1,
         s.caminho || c.id, c.id = ANY(s.caminho)
  FROM categoria c JOIN sub s ON c.pai_id = s.id
  WHERE NOT s.ciclo AND s.profundidade < :limite
)
SELECT * FROM sub WHERE NOT ciclo ORDER BY caminho;
```

**2. Árvore: tabela de fechamento**

```sql
CREATE TABLE categoria_fecho (
  ancestral   BIGINT NOT NULL REFERENCES categoria(id),
  descendente BIGINT NOT NULL REFERENCES categoria(id),
  profundidade INT   NOT NULL CHECK (profundidade >= 0),
  PRIMARY KEY (ancestral, descendente)
);

-- inserir nó N com pai P (numa transação)
INSERT INTO categoria_fecho (ancestral, descendente, profundidade)
  VALUES (:N, :N, 0);
INSERT INTO categoria_fecho (ancestral, descendente, profundidade)
  SELECT f.ancestral, :N, f.profundidade + 1
  FROM categoria_fecho f WHERE f.descendente = :P;

-- subárvore de X
SELECT descendente FROM categoria_fecho WHERE ancestral = :X;
-- ancestrais de X
SELECT ancestral FROM categoria_fecho WHERE descendente = :X ORDER BY profundidade DESC;
-- mover subárvore X para o novo pai P:
--   1) apagar pares (a, d) em que d é descendente de X e a é ancestral de X (a <> X e fora da subárvore);
--   2) inserir o produto cartesiano (ancestrais de P) x (descendentes de X)
--      com profundidade = prof(anc,P) + 1 + prof(X,desc);
--   tudo numa transação.
```

**3. Herança por tabela por classe**

```sql
CREATE TABLE pessoa (
  id    BIGINT PRIMARY KEY,
  tipo  TEXT NOT NULL CHECK (tipo IN ('fisica','juridica')),
  nome  TEXT NOT NULL,
  UNIQUE (id, tipo)
);
CREATE TABLE pessoa_fisica (
  id    BIGINT PRIMARY KEY,
  tipo  TEXT NOT NULL DEFAULT 'fisica' CHECK (tipo = 'fisica'),
  cpf   TEXT NOT NULL UNIQUE,
  FOREIGN KEY (id, tipo) REFERENCES pessoa(id, tipo)
);
CREATE TABLE pessoa_juridica (
  id    BIGINT PRIMARY KEY,
  tipo  TEXT NOT NULL DEFAULT 'juridica' CHECK (tipo = 'juridica'),
  cnpj  TEXT NOT NULL UNIQUE,
  FOREIGN KEY (id, tipo) REFERENCES pessoa(id, tipo)
);
-- Qualquer tabela pode referenciar pessoa(id): chave estrangeira para "qualquer subtipo".
```

**4. Associação para vários pais: arco exclusivo com `CHECK`**

```sql
CREATE TABLE comentario (
  id          BIGINT PRIMARY KEY,
  artigo_id   BIGINT REFERENCES artigo(id),
  foto_id     BIGINT REFERENCES foto(id),
  texto       TEXT NOT NULL,
  CHECK (( (artigo_id IS NOT NULL)::INT + (foto_id IS NOT NULL)::INT ) = 1)
);
CREATE INDEX ON comentario (artigo_id) WHERE artigo_id IS NOT NULL;
CREATE INDEX ON comentario (foto_id)   WHERE foto_id   IS NOT NULL;
```

**5. Atributos: colunas estáveis + documento para o raro**

```sql
CREATE TABLE produto (
  id         BIGINT PRIMARY KEY,
  sku        TEXT NOT NULL UNIQUE,
  nome       TEXT NOT NULL,
  preco      NUMERIC(12,2) NOT NULL,
  extras     DOCUMENTO_BINARIO NOT NULL DEFAULT '{}',   -- atributos raros
  CHECK (tipo_do(extras) = 'objeto')
);
-- índice de conteúdo sobre extras; promover a coluna qualquer chave filtrada com frequência.
```

**6. Tempo válido com exclusão de sobreposição**

```sql
CREATE TABLE preco_vigente (
  produto_id BIGINT NOT NULL REFERENCES produto(id),
  preco      NUMERIC(12,2) NOT NULL,
  vigencia   INTERVALO_DE_DATAS NOT NULL,   -- semiaberto [inicio, fim), fim aberto = sem fim
  EXCLUDE (produto_id COM =, vigencia COM SOBREPOE)
);
-- preço em D:
SELECT preco FROM preco_vigente WHERE produto_id = :p AND vigencia CONTEM :D;
```

Onde o banco não tem intervalo nativo: colunas `inicio` e `fim` (`fim > inicio`), consulta `inicio <= D AND (fim IS NULL OR D < fim)` e verificação transacional de sobreposição ao gravar.

**7. Bitemporal por intervalos**

```sql
CREATE TABLE salario (
  pessoa_id     BIGINT NOT NULL,
  valor         NUMERIC(12,2) NOT NULL,
  valido        INTERVALO_DE_DATAS    NOT NULL,  -- tempo válido
  registrado    INTERVALO_DE_INSTANTES NOT NULL, -- tempo de transação; fim aberto = crença atual
  EXCLUDE (pessoa_id COM =, valido COM SOBREPOE, registrado COM SOBREPOE)
);
-- corrigir o passado: fechar o intervalo 'registrado' da linha errada (fim = agora)
-- e inserir a linha corrigida com 'registrado' = [agora, ∞). Nunca alterar 'valor'.
-- "o que sabíamos em T sobre o dia V":
--   WHERE valido CONTEM V AND registrado CONTEM T
```

**8. Máquina de estado persistida**

```sql
CREATE TABLE pedido_estado (codigo TEXT PRIMARY KEY);              -- conjunto fechado
CREATE TABLE pedido_transicao (de TEXT REFERENCES pedido_estado, para TEXT REFERENCES pedido_estado,
                               PRIMARY KEY (de, para));            -- transições permitidas
CREATE TABLE pedido (id BIGINT PRIMARY KEY, estado TEXT NOT NULL REFERENCES pedido_estado);
CREATE TABLE pedido_historico (pedido_id BIGINT REFERENCES pedido, de TEXT, para TEXT NOT NULL,
                               em TIMESTAMP_COM_FUSO NOT NULL, ator TEXT NOT NULL,
                               FOREIGN KEY (de, para) REFERENCES pedido_transicao(de, para));
-- mudar estado: na mesma transação, inserir em pedido_historico (valida a transição)
-- e atualizar pedido.estado com condição "estado = :de" (controle de concorrência).
```

**9. Lista ordenada**

```sql
CREATE TABLE playlist_item (
  playlist_id BIGINT NOT NULL REFERENCES playlist(id),
  posicao     INT    NOT NULL,                -- com lacunas de 1000 em 1000, ou chave fracionária
  faixa_id    BIGINT NOT NULL REFERENCES faixa(id),
  PRIMARY KEY (playlist_id, posicao)
);
-- inserir entre A e B: posicao = (pos(A) + pos(B)) / 2; renumerar a lista só quando não houver espaço.
```

## Referências

**Livros**

- Bill Karwin, *SQL Antipatterns: Avoiding the Pitfalls of Database Programming*, capítulos de projeto lógico (Naive Trees, Entity-Attribute-Value, Polymorphic Associations, Multicolumn Attributes, Metadata Tribbles, Jaywalking) — https://pragprog.com/titles/bksap1/sql-antipatterns-volume-1/ — embasa: lista dos antipadrões de projeto lógico e a solução geral de cada um (modelos alternativos de árvore, subtipos explícitos, tabela de interseção, tabela dependente, particionar em vez de clonar).
- Joe Celko, *Joe Celko's Trees and Hierarchies in SQL for Smarties*, 2ª ed. — https://shop.elsevier.com/books/joe-celkos-trees-and-hierarchies-in-sql-for-smarties/celko/978-0-12-387733-8 — embasa: panorama dos modelos de hierarquia (lista de adjacência, enumeração de caminho, conjuntos aninhados, árvores de inserção frequente, aninhados lineares, binárias, híbridos, codificações hierárquicas).
- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 12, padrão Single Table Inheritance — https://martinfowler.com/eaaCatalog/singleTableInheritance.html — embasa: tabela única para toda a hierarquia, redução de junções.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, padrão Class Table Inheritance — https://martinfowler.com/eaaCatalog/classTableInheritance.html — embasa: uma tabela por classe, vínculos em qualquer ponto da hierarquia.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, padrão Concrete Table Inheritance — https://martinfowler.com/eaaCatalog/concreteTableInheritance.html — embasa: uma tabela por classe concreta, um objeto por linha.

**Artigos/papers**

- (nenhum artigo acadêmico foi aberto; a cobertura de tipos de fonte usa livros, blogs e sites de documentação.)

**Blogs**

- Martin Fowler, "Bitemporal History" — https://martinfowler.com/articles/bitemporal-history.html — embasa: tempo efetivo × tempo de registro, três modos de modelar (amostras, intervalos, eventos), histórico de registro só de acréscimo, armadilhas e custo.
- Martin Fowler, "Temporal Patterns" — https://martinfowler.com/eaaDev/timeNarrative.html — embasa: log de auditoria, efetividade, propriedade temporal e snapshot, e quando escolher cada um.
- Red Gate Simple Talk, "SQL Server Closure Tables" — https://www.red-gate.com/simple-talk/databases/sql-server/t-sql-programming-sql-server/sql-server-closure-tables/ — embasa: esquema da tabela de fechamento, pares reflexivos, inserção, movimentação e remoção em transação, consultas, custo de armazenamento, arestas com datas.
- Slides sobre modelos de dados hierárquicos (comparativo dos quatro modelos) — https://www.slideshare.net/slideshow/models-for-hierarchical-data/4179181 — embasa: tabela comparativa adjacência × caminho × conjuntos aninhados × fechamento por operação e integridade referencial.
- Hashrocket, "Modeling Polymorphic Associations in a Relational Database" — https://hashrocket.com/blog/posts/modeling-polymorphic-associations-in-a-relational-database — embasa: associação polimórfica, arco exclusivo com `CHECK` e índices únicos parciais, referência invertida, trade-offs.
- Dimitri Fontaine, "Database Modelization Anti-Patterns" — https://tapoueh.org/blog/2018/03/database-modelization-anti-patterns/ — embasa: crítica ao EAV, listas delimitadas em coluna, uso de documento como ponto de extensão.

**Sites/guias de referência**

- Documentação do PostgreSQL, "WITH Queries" (consultas recursivas) — https://www.postgresql.org/docs/current/queries-with.html — embasa: forma da consulta recursiva, `UNION` × `UNION ALL`, ordem de busca, detecção de ciclo por caminho e cláusula `CYCLE`.
- Documentação do PostgreSQL, "JSON Types" — https://www.postgresql.org/docs/current/datatype-json.html — embasa: JSON binário × texto, indexação, bloqueio de linha inteira, granularidade do documento, estrutura não imposta pelo banco.
- Documentação do PostgreSQL, "Range Types" — https://www.postgresql.org/docs/current/rangetypes.html — embasa: intervalos semiabertos, restrição de exclusão contra sobreposição, vigência de preço.
- Documentação do PostgreSQL, módulo `ltree` — https://www.postgresql.org/docs/current/ltree.html — embasa: caminho materializado com operadores e índice de árvore nativos.
- PostgreSQL Wiki, "Don't Do This" — https://wiki.postgresql.org/wiki/Don't_Do_This — embasa: instantes com fuso, evitar `BETWEEN` em tempo, evitar herança de tabela, tipos de texto e monetário.
- GitLab Docs, "Polymorphic Associations" — https://docs.gitlab.com/development/database/polymorphic_associations/ — embasa: custos da associação polimórfica e uso de uma tabela por tipo.
