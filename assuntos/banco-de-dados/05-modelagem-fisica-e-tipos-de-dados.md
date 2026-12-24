---
assunto: banco-de-dados
topico: modelagem-fisica-e-tipos-de-dados
resumo: Como traduzir o esquema lógico em tipos, layout de linha, chave física e armazenamento de valores grandes, equilibrando correção, espaço e desempenho.
quando_ler: ao criar ou alterar tabelas, escolher tipos de colunas e chave primária, decidir entre enum, tabela de domínio ou CHECK, ou armazenar texto longo, JSON e binários.
relacionados: [banco-de-dados/03-modelagem-logica-e-normalizacao, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/08-armazenamento-interno-e-motores, banco-de-dados/09-indices, banco-de-dados/15-migrations-de-schema, banco-de-dados/20-modelagem-nao-relacional]
---
# Modelagem física e tipos de dados

## Conceitos

**Modelagem física** é a etapa que converte o esquema lógico ([03](./03-modelagem-logica-e-normalizacao.md), [04](./04-chaves-e-integridade-referencial.md)) em decisões concretas de armazenamento: tipo de cada coluna, nulabilidade, ordem das colunas, organização da tabela, chave física, colunas derivadas, compressão e destino de valores grandes. O modelo lógico diz *o que* é armazenado; o físico define *quanto custa* armazenar e ler.

**O tipo é uma restrição, não só um formato.** Ele define o conjunto de valores válidos, a semântica de comparação e ordenação, o tamanho em disco e em memória e quais operadores e índices funcionam. Um tipo frouxo (texto para tudo) empurra validação para a aplicação; um tipo largo demais multiplica custo em toda linha, índice e chave estrangeira que o replica.

**Custo se propaga.** Cada byte de uma coluna aparece na tabela, em cada índice que a contém, no cache de páginas, nos logs de gravação, nas réplicas e nos backups. Chaves primárias e estrangeiras são as colunas mais replicadas: o tipo escolhido para elas é a decisão de tipo mais cara do esquema.

**Organização da tabela.** Há dois modelos dominantes:

- **Tabela heap**: linhas ficam em páginas sem ordem imposta; todo índice (incluindo o da chave primária) aponta para a localização física da linha. Inserção é sempre "onde couber"; a chave primária é um índice comum.
- **Tabela clusterizada (organizada por índice)**: as linhas vivem dentro da árvore do índice da chave de clusterização, normalmente a chave primária, e ficam fisicamente ordenadas por ela. Índices secundários guardam a chave de clusterização como ponteiro para a linha. Consequências: busca por chave primária é um único percurso; varredura por faixa da chave é sequencial; a chave primária é **copiada em todos os índices secundários**, então chave longa infla todos; inserções com chave aleatória caem no meio de páginas já cheias, provocam divisões de página, fragmentação e leituras aleatórias.

Qual modelo o motor usa é propriedade do motor ([08](./08-armazenamento-interno-e-motores.md)); a modelagem física deve ser escrita sabendo qual deles está em uso.

**Alinhamento e preenchimento.** Muitos motores alinham tipos de largura fixa em fronteiras de 2, 4 ou 8 bytes. Uma coluna estreita seguida de uma larga força bytes de preenchimento (padding) em cada linha. Tipos de tamanho variável não costumam ter esse efeito.

**Valores grandes fora da linha.** Linhas têm tamanho máximo por página. Quando uma linha passa de um limiar (da ordem de alguns KB), o motor comprime e/ou move valores de tamanho variável para uma área separada, deixando um ponteiro curto na linha. Efeitos: a tabela principal fica compacta e mais linhas cabem em memória; o valor grande só é lido quando a consulta o projeta; alterar um valor grande reescreve esse valor, não a linha inteira de ponteiros; acessar parte de um valor comprimido exige descomprimir o conjunto. Existem estratégias configuráveis por coluna (inline, comprimido, fora da linha sem compressão).

**Colunas geradas** são derivadas de outras colunas da mesma linha por expressão determinística. Podem ser **virtuais** (calculadas na leitura, sem espaço) ou **armazenadas** (calculadas na escrita, ocupam espaço, podem ser indexadas em qualquer motor que as suporte). Diferem de um valor padrão: o padrão é avaliado uma vez na inserção e pode ser sobrescrito; a coluna gerada é recalculada a cada alteração da linha e não aceita valor explícito.

## Regras

1. **DEVE** escolher o menor tipo que comporta com folga o domínio real do dado pelo ciclo de vida do sistema, e nunca um tipo que não consiga representar o valor máximo plausível. Porque: tipo menor reduz tabela, índices, cache e I/O; tipo pequeno demais gera estouro e migração dolorosa ([15](./15-migrations-de-schema.md)).
2. **DEVE** usar inteiro de 64 bits para chave primária substituta e para todo identificador gerado por sequência, e 32 bits ou menos só para domínio fechado e pequeno (tabela de domínio, contador com teto de negócio). Ver [identificadores sequenciais](../tempo-dinheiro-e-identificadores/11-identificadores-sequenciais.md). Porque: a sequência também gasta valores em inserções revertidas e lacunas; os 4 bytes poupados raramente compensam, e estourar uma chave primária em produção exige reescrever tabela e todas as chaves estrangeiras.
3. **DEVE** usar tipo numérico exato (decimal com precisão e escala declaradas, ou inteiro em menor unidade) para qualquer valor em que arredondamento importe, e **EVITAR** ponto flutuante binário nesses casos. Porque: ponto flutuante binário só aproxima muitos decimais, e comparações de igualdade falham. A semântica de dinheiro, moeda e arredondamento está no assunto 14 (modelagem de tipos de valor); aqui vale apenas a regra de tipo.
4. **DEVE** usar ponto flutuante apenas para grandezas medidas ou científicas, em que erro relativo pequeno é aceitável. Porque: é mais rápido e compacto que o decimal exato, mas inexato por definição.
5. **DEVE** armazenar instantes no tempo em tipo com semântica de fuso (instante absoluto, normalizado para um referencial único) e **EVITAR** data-hora "ingênua" para eventos. Porque: aritmética sobre valores sem fuso erra em mudanças de horário de verão. Detalhes de fuso e calendário estão no assunto 14.
6. **DEVE** usar tipo booleano nativo para dois estados; se o motor não o tiver, usar um inteiro pequeno com CHECK. **EVITAR** caracteres "S/N" ou "0/1" em texto. Porque: texto aceita valores inválidos e ocupa mais.
7. **DEVE** usar texto de tamanho variável sem limite arbitrário quando não houver regra de negócio para o tamanho, e aplicar o limite real por CHECK (tamanho ou formato). **EVITAR** campos de texto de largura fixa com preenchimento por espaços. Porque: em vários motores o tipo de largura fixa não economiza espaço nem tempo, preenche silenciosamente valores curtos e ignora espaços finais em comparações; limites arbitrários viram erros de produção quando a regra muda.
8. **DEVERIA** declarar o limite de tamanho do texto no tipo apenas quando o limite é regra real do domínio ou quando o motor exige (por exemplo, para indexar). Porque: em motores com limite de tamanho de chave de índice, tipo ilimitado pode impedir indexação direta.
9. **DEVE** declarar `NOT NULL` por padrão e permitir nulo só quando a ausência tem significado distinto e tratado. **EVITAR** nulo como "valor desconhecido" sem semântica definida. Porque: nulo complica índices, comparações (lógica de três valores), agregações e junções, e em alguns motores aumenta o custo de acesso; coluna que "quase nunca é nula" costuma esconder bug de ausência de dado.
10. **DEVE** escolher a chave primária pensando no modelo de organização da tabela. Em tabela clusterizada, a chave deve ser **curta, estável, única e preferencialmente monotônica** (ou aproximadamente ordenada no tempo). Em tabela heap, a ordem da chave não afeta a localização, mas o tamanho ainda pesa em índices e chaves estrangeiras. Porque: em tabela clusterizada, a chave define a ordem física e é copiada em todo índice secundário.
11. **EVITAR** identificadores aleatórios de 128 bits em texto como chave de clusterização. Quando for preciso um identificador globalmente único, **DEVERIA** armazená-lo em formato binário compacto (16 bytes, não 36 caracteres) e preferir variantes ordenáveis no tempo, ou manter chave substituta inteira curta como chave primária e o identificador global como coluna única indexada. Porque: chave aleatória causa inserção em páginas dispersas, divisões de página e leitura aleatória, e a chave larga é duplicada em todos os índices secundários.
12. **DEVE** manter a chave primária imutável. Porque: alterar a chave de clusterização move a linha e reescreve todas as entradas de índices secundários.
13. **DEVE** definir chave primária explícita em toda tabela. Porque: sem ela, o motor pode criar uma chave oculta que você não controla nem referencia, e a replicação e a identificação de linhas ficam frágeis.
14. **DEVE** preferir a geração de identificadores padrão SQL (colunas de identidade) a mecanismos proprietários de pseudotipo sequencial em esquemas novos, quando disponível. Porque: o comportamento de dependência, permissão e propriedade da sequência é mais simples de gerenciar.
15. **DEVE** modelar um conjunto fixo e pequeno de valores com uma das três formas (ver Decisões) e nunca com texto livre sem restrição. Porque: texto livre aceita grafias divergentes e valores inválidos.
16. **DEVERIA** ordenar as colunas de largura fixa da mais larga para a mais estreita, com colunas de tamanho variável por último, mantendo a chave primária no início quando a clareza justificar. Porque: elimina preenchimento por alinhamento e mantém a parte fixa da linha contígua. O ganho é de bytes por linha; só importa de fato em tabelas com dezenas de milhões de linhas ou mais, e não deve sacrificar legibilidade em tabelas pequenas.
17. **DEVE** tratar coluna de documento semiestruturado (JSON) como **dado atômico**, não como substituto de colunas. Campos filtrados, ordenados, unidos, restringidos ou usados como chave estrangeira **DEVEM** virar colunas tipadas. Porque: JSON não impõe tipos, restrições nem integridade referencial por campo.
18. **DEVE** usar a variante binária/decomposta do tipo JSON quando o motor oferecer as duas e houver consulta sobre o conteúdo. Porque: evita reanálise do texto a cada operação e permite indexação por contenção ou expressão.
19. **EVITAR** documentos grandes e muito atualizados em uma única coluna. Porque: qualquer atualização reescreve o valor inteiro e trava a linha inteira, elevando contenção ([13](./13-locks-e-contencao-no-banco.md)).
20. **DEVE** indexar apenas as expressões ou subdocumentos que são realmente consultados, e escrever a consulta com a mesma expressão do índice. Porque: o índice só é usado quando a expressão da consulta casa com a indexada; índice sobre o documento inteiro é maior e mais lento de manter ([09](./09-indices.md)).
21. **DEVE** isolar colunas largas raramente lidas (texto longo, JSON grande, binário) da leitura rotineira: não projetá-las (`SELECT` explícito de colunas) e, quando o acesso é muito desigual, movê-las para tabela lateral 1:1. Porque: mesmo com armazenamento fora da linha, projetar o valor força leitura e transferência.
22. **DEVERIA** deixar o motor comprimir valores grandes por padrão e desligar a compressão apenas em colunas já comprimidas (mídia, dado criptografado) ou em que acesso parcial a pedaços é frequente. Porque: comprimir dado incompressível gasta CPU sem ganho; descomprimir para ler uma parte desperdiça trabalho.
23. **DEVE** usar coluna gerada (armazenada se for filtrada/ordenada/indexada com frequência; virtual caso contrário) para derivar valores de outras colunas da mesma linha, em vez de duplicar o dado em coluna comum mantida por código. Porque: o motor garante a consistência; coluna comum duplicada diverge ([06](./06-desnormalizacao-consciente.md)).
24. **EVITAR** colunas geradas que dependam de funções não determinísticas, de outras linhas ou de outras colunas geradas. Porque: o motor costuma proibir; a necessidade real indica que o cálculo pertence a uma visão, consulta ou gatilho.
25. **DEVE** adotar uma convenção de nomes única e aplicá-la em todo o esquema: identificadores em minúsculas com separador `_` (evitar nomes que exijam aspas ou dependam de maiúsculas e minúsculas), sem palavras reservadas, sem espaços, sem acentos. Porque: identificadores que dependem de aspas ou de caixa quebram portabilidade e ferramentas.
26. **DEVERIA** nomear tabelas de forma consistente (singular ou plural, escolhendo um só) e nomear a chave estrangeira com o mesmo nome da coluna referenciada ou `<entidade>_id`; constraints e índices com prefixo previsível (`pk_`, `fk_`, `uq_`, `ck_`, `ix_` + tabela + colunas). Porque: mensagens de erro e ferramentas de diagnóstico se tornam legíveis.
27. **DEVERIA** padronizar colunas de auditoria e ciclo de vida (instante de criação, de atualização, remoção lógica quando necessária) com o mesmo nome e tipo em todas as tabelas. Porque: ferramentas e consultas genéricas dependem da uniformidade.
28. **EVITAR** prefixar nomes de coluna com o nome da tabela e usar nomes que revelam o tipo físico (`str_nome`). Porque: a repetição polui consultas e o tipo físico muda.
29. **DEVE** codificar valores binários, hash e identificadores em tipo binário nativo, não em texto hexadecimal. Porque: texto hexadecimal dobra o tamanho e a comparação é mais lenta.
30. **DEVE** armazenar arquivos grandes (mídia, documentos) fora do banco quando passarem de poucos MB ou forem servidos diretamente a clientes, mantendo no banco apenas metadados e a referência (assunto 23, armazenamento de objetos e arquivos). Porque: inflam backups, replicação e cache de páginas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Conjunto de valores é pequeno, estável e sem atributos próprios | `CHECK` sobre coluna de texto curto ou inteiro pequeno | Tabela de domínio |
| Conjunto muda por configuração, tem atributos (rótulo, ordem, ativo) ou é consultado por outras tabelas | Tabela de domínio com chave estrangeira | Se mudar raramente e só código usa, `CHECK` |
| Motor oferece tipo enumerado e o conjunto é estável | Tipo enumerado é aceitável; atenção à ordenação por posição e ao custo de alterar a lista | Tabela de domínio ou `CHECK` (mais portáveis) |
| Valores permitidos precisam ser listados, ordenados ou traduzidos na interface | Tabela de domínio | `CHECK` |
| Tabela é clusterizada e a chave é gerada pelo banco | Inteiro de 64 (ou 32) bits crescente | — |
| Tabela é clusterizada e a chave precisa ser gerada fora do banco (multimestre, cliente) | Identificador global ordenável no tempo em formato binário compacto | Chave substituta inteira + identificador global como coluna única |
| Tabela é heap | Chave curta estável; o tipo da chave ainda pesa em índices e chaves estrangeiras | — |
| Valor precisa de exatidão decimal | Decimal exato com precisão/escala ou inteiro na menor unidade | Ponto flutuante só para grandeza medida |
| Ponto no tempo (evento, auditoria) | Tipo com semântica de fuso, armazenado em referencial único | Data-hora ingênua só se nunca houver aritmética nem conversão |
| Apenas data de calendário (aniversário) | Tipo de data | — |
| Duração | Tipo de intervalo ou inteiro com unidade explícita no nome | — |
| Texto de tamanho livre | Tipo de texto sem limite + `CHECK` quando houver regra | Texto limitado se o motor exigir para índice |
| Estrutura variável de atributos que não são filtrados | Coluna JSON em formato binário | Colunas tipadas |
| Atributos filtrados, unidos ou com integridade | Colunas tipadas (ou tabela filha) | JSON + coluna gerada indexada só como ponte de migração |
| Campo de JSON é filtrado com frequência e o esquema ainda é fluido | Coluna gerada a partir do campo, indexada | Promover a coluna real quando o campo estabilizar |
| Valor grande lido em poucas consultas | Deixar o motor mover para fora da linha; não projetar sem necessidade | Tabela lateral 1:1 |
| Valor grande com acesso parcial frequente e sem compressão útil | Estratégia fora da linha sem compressão | Padrão do motor |
| Valor derivado de colunas da mesma linha e consultado com frequência | Coluna gerada armazenada (indexável) | Coluna gerada virtual |
| Tabela com dezenas de milhões de linhas e muitos tipos fixos mistos | Ordenar colunas por alinhamento | Manter ordem lógica |

> Nota (posição minoritária): alguns autores preferem tabela de domínio em todos os casos de lista de valores, por ser o único mecanismo que permite alterar a lista sem DDL e anexar atributos; outros aceitam `CHECK` ou enumeração nativa para listas realmente estáveis por serem mais simples e rápidas. A posição aqui adotada é a do meio: lista estável e sem atributos pode ser `CHECK`; o resto vai para tabela de domínio.

> Nota (posição minoritária): a recomendação de reordenar colunas é contestada como otimização prematura fora de tabelas muito grandes; adote-a como padrão em tabelas novas de alto volume, não como reescrita de tabelas existentes.

> Nota (posição minoritária): parte dos praticantes defende identificador aleatório de 128 bits como chave primária por simplicidade e independência de geradores. O custo é real em tabelas clusterizadas que superam a memória; em motores heap o impacto é menor, mas o tamanho nos índices permanece.

## Checklist

**Ao planejar**

- [ ] O motor usa tabela heap ou clusterizada? A chave primária foi escolhida de acordo?
- [ ] Cada coluna tem o menor tipo que cobre o domínio com folga? O crescimento de 5 anos cabe no tipo da chave?
- [ ] Valores monetários ou exatos usam tipo exato? Pontos no tempo usam tipo com fuso?
- [ ] Listas de valores fixos têm uma forma escolhida e justificada (`CHECK`, tabela de domínio ou enumeração)?
- [ ] Cada coluna é `NOT NULL` ou há uma razão registrada para aceitar nulo?
- [ ] Colunas filtradas ou com integridade estão fora de colunas JSON?
- [ ] Colunas largas raramente usadas foram identificadas (separar, não projetar)?
- [ ] Arquivos e mídias grandes vão para fora do banco?
- [ ] A convenção de nomes está definida e documentada?
- [ ] Colunas derivadas viraram colunas geradas e não duplicação mantida por código?

**Ao revisar**

- [ ] Nenhum identificador aleatório em texto como chave de clusterização.
- [ ] Nenhuma coluna de ponto flutuante armazena dinheiro ou quantidade contável.
- [ ] Nenhum texto de largura fixa com preenchimento, nem texto sem restrição para domínio fechado.
- [ ] Colunas de largura fixa em ordem decrescente de alinhamento (tabelas grandes); variáveis ao final.
- [ ] Chaves estrangeiras têm o mesmo tipo da chave referenciada.
- [ ] Nomes de tabelas, colunas, constraints e índices seguem a convenção, sem aspas nem palavras reservadas.
- [ ] Toda tabela tem chave primária explícita.
- [ ] Consultas não projetam colunas grandes sem necessidade (`SELECT *` auditado).
- [ ] Índices sobre JSON coincidem com a expressão usada nas consultas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Coluna de dinheiro ou taxa em ponto flutuante; somas que "não fecham" por centavos | Decimal exato ou inteiro na menor unidade |
| Lista de valores permitidos escrita na definição da coluna, e cada novo valor exige alteração de esquema em produção | Tabela de domínio com chave estrangeira, ou `CHECK` somente se a lista for estável |
| Chave primária em texto de 36 caracteres, aleatória, em tabela clusterizada; índices gigantes; inserções cada vez mais lentas | Chave inteira crescente ou identificador binário ordenável no tempo; identificador global como coluna única |
| Chave primária composta larga em tabela clusterizada com muitos índices secundários | Chave substituta curta + restrição única na chave natural |
| `id` de 32 bits em tabela de eventos com crescimento ilimitado | 64 bits desde o início |
| Texto de largura fixa com preenchimento de espaços para identificadores | Texto variável com `CHECK` de formato ou tamanho |
| Data-hora sem fuso para eventos, com conversões espalhadas na aplicação | Tipo com semântica de fuso, normalizado |
| Colunas booleanas como texto `'S'/'N'` ou inteiro sem restrição | Tipo booleano ou `CHECK` |
| Tudo em uma coluna JSON ("esquema livre") e consultas filtrando por campos internos | Promover campos filtrados a colunas tipadas |
| Documento JSON enorme atualizado a todo momento; contenção de lock na linha | Dividir em linhas ou tabelas filhas pequenas e independentes |
| `SELECT *` em tabela com texto longo ou binário; tráfego e latência altos | Projetar só o necessário; mover o valor grande para tabela lateral |
| Imagens e PDFs guardados na tabela principal; backups e réplicas enormes | Objeto em armazenamento externo; banco guarda a referência |
| Valor derivado mantido em coluna comum por código da aplicação e divergente do original | Coluna gerada |
| Nomes com maiúsculas, espaços ou aspas obrigatórias; palavras reservadas como nome | Convenção em minúsculas com `_` |
| Cada tabela com nomes diferentes para auditoria (`criado_em`, `dt_cad`, `created`) | Padrão único de colunas de auditoria |
| Chave primária mutável (e-mail, CPF) como chave de clusterização | Chave substituta imutável; o dado natural vira restrição única |
| Tabela sem chave primária | Definir chave primária explícita |
| Nulo usado com três significados diferentes na mesma coluna | `NOT NULL` + estado explícito ou tabela filha |

## Exemplo agnóstico

Esquema neutro para pedidos, em SQL padrão, com decisões físicas comentadas.

```sql
-- Tabela de domínio: lista muda e tem atributos
CREATE TABLE status_pedido (
  codigo      SMALLINT     PRIMARY KEY,          -- 2 bytes; chave de domínio curta
  rotulo      VARCHAR(40)  NOT NULL UNIQUE,
  ativo       BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE pedido (
  -- Ordem: fixos largos -> estreitos -> variáveis.
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- curta, crescente, imutável
  criado_em      TIMESTAMP WITH TIME ZONE NOT NULL,               -- instante absoluto, 8 bytes
  atualizado_em  TIMESTAMP WITH TIME ZONE NOT NULL,
  cliente_id     BIGINT   NOT NULL REFERENCES cliente (id),       -- mesmo tipo da referenciada
  total_centavos BIGINT   NOT NULL CHECK (total_centavos >= 0),   -- inteiro exato, menor unidade
  desconto_pct   DECIMAL(5,2) NOT NULL DEFAULT 0
                   CHECK (desconto_pct BETWEEN 0 AND 100),        -- exato, escala declarada
  status         SMALLINT NOT NULL REFERENCES status_pedido (codigo),
  prioridade     SMALLINT NOT NULL CHECK (prioridade IN (1, 2, 3)), -- lista estável, sem atributos
  pago           BOOLEAN  NOT NULL DEFAULT FALSE,
  codigo_externo UUID     NOT NULL UNIQUE,                        -- identificador global como
                                                                  -- coluna única, binário compacto
  observacao     TEXT,                                            -- variável, por último;
                                                                  -- nulo = "sem observação"
  atributos      JSON_BINARIO,                                    -- atômico, não filtrado
  -- Coluna derivada: o motor garante consistência
  total_reais    DECIMAL(14,2) GENERATED ALWAYS AS (total_centavos / 100.0) STORED
);

-- Índice sobre valor derivado de JSON consultado com frequência
-- (coluna gerada tipada + índice, em vez de índice sobre o documento inteiro)
ALTER TABLE pedido
  ADD COLUMN canal VARCHAR(20) GENERATED ALWAYS AS (atributos ->> 'canal') STORED;
CREATE INDEX ix_pedido_canal ON pedido (canal);

-- Valor grande raramente lido: tabela lateral 1:1
CREATE TABLE pedido_anexo_texto (
  pedido_id BIGINT PRIMARY KEY REFERENCES pedido (id),
  conteudo  TEXT NOT NULL
);
```

Pseudocódigo da decisão de chave:

```
se tabela_clusterizada:
    se banco_gera_id:          chave = inteiro_crescente(64 bits)
    senão se id_global_preciso: chave = id_global_ordenavel_binario
    senão:                      chave = inteiro_crescente
    coluna_unica(id_global) se exposta
senão (heap):
    chave = curta e imutável; tamanho ainda pesa em índices e FKs
```

## Referências

**Livros**

- Bill Karwin, *SQL Antipatterns: Avoiding the Pitfalls of Database Programming*, parte "Physical Database Design" (capítulos Rounding Errors, 31 Flavors, Phantom Files, Index Shotgun) — https://pragprog.com/titles/bksap1/sql-antipatterns-volume-1/ — embasa: uso de tipo numérico exato em vez de ponto flutuante, valores permitidos em dados (tabela de domínio) e não na definição da coluna, e arquivos fora do banco.

**Artigos/papers**

- GitLab, *Ordering Table Columns in PostgreSQL* (guia de engenharia, com medição de economia por linha) — https://docs.gitlab.com/development/database/ordering_table_columns/ — embasa: ordem de colunas por alinhamento, tipos variáveis ao final, escala do ganho (8 bytes por linha, ao menos 610 MB em 80 milhões de linhas).

**Blogs**

- Percona, *UUIDs are Popular, but Bad for Performance — Let's Discuss* — https://www.percona.com/blog/uuids-are-popular-but-bad-for-performance-lets-discuss/ — embasa: custo de identificador aleatório como chave de clusterização, duplicação da chave em índices secundários, formato binário compacto e alternativas ordenáveis.
- Percona, *PostgreSQL Column Alignment and Padding: How to Improve Performance with Smarter Table Design* — https://www.percona.com/blog/postgresql-column-alignment-and-padding-how-to-improve-performance-with-smarter-table-design/ — embasa: classes de alinhamento, preenchimento e exemplo medido (10 bytes por linha de diferença).

**Sites/guias de referência**

- Documentação do PostgreSQL, *TOAST (Out-of-Line Storage)* — https://www.postgresql.org/docs/current/storage-toast.html — embasa: limiar de ~2 kB, estratégias por coluna (plain, extended, external, main), compressão, efeitos em consultas e atualizações.
- Documentação do PostgreSQL, *Generated Columns* — https://www.postgresql.org/docs/current/ddl-generated-columns.html — embasa: colunas geradas virtuais e armazenadas, restrições e diferença para valor padrão.
- Documentação do PostgreSQL, *Numeric Types* — https://www.postgresql.org/docs/current/datatype-numeric.html — embasa: tamanhos de inteiro, numérico exato versus ponto flutuante, colunas de identidade e lacunas de sequência.
- Documentação do PostgreSQL, *JSON Types* — https://www.postgresql.org/docs/current/datatype-json.html — embasa: json versus jsonb, indexação, dado atômico, bloqueio de linha em atualização.
- PostgreSQL Wiki, *Don't Do This* — https://wiki.postgresql.org/wiki/Don%27t_Do_This — embasa: evitar tipo de largura fixa de caracteres, timestamp sem fuso, tipo monetário e pseudotipo serial.
- Documentação do MySQL, *InnoDB Clustered and Secondary Indexes* — https://dev.mysql.com/doc/refman/8.0/en/innodb-index-types.html — embasa: índice clusterizado, ordem de escolha da chave, chave primária copiada nos índices secundários e recomendação de chave curta.
- Documentação do MySQL, *The ENUM Type* — https://dev.mysql.com/doc/refman/8.0/en/enum.html — embasa: armazenamento compacto, ordenação por posição, valores inválidos e quando preferir tabela de domínio.
