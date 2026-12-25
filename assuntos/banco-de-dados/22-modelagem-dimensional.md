---
assunto: banco-de-dados
topico: modelagem-dimensional
resumo: Projeto de esquemas analíticos com fatos e dimensões a partir da granularidade declarada, com dimensões conformadas, histórico via SCD e alternativas (floco de neve, Data Vault, tabela larga única).
quando_ler: ao projetar um modelo para análise e relatórios, ao derivar um modelo analítico do transacional, ou ao decidir como versionar histórico de atributos.
relacionados: [banco-de-dados/03-modelagem-logica-e-normalizacao, banco-de-dados/06-desnormalizacao-consciente, banco-de-dados/07-padroes-de-modelagem-recorrentes, banco-de-dados/21-oltp-olap-e-armazenamento-colunar, banco-de-dados/23-cdc-captura-de-mudancas]
---
# Modelagem dimensional

## Conceitos

**Modelagem dimensional** organiza dados para análise em dois tipos de tabela. A **tabela fato** registra medições de um processo de negócio (venda, pagamento, chamado, leitura de sensor). A **tabela dimensão** guarda o contexto descritivo dessas medições (quem, o quê, onde, quando, por quê). O objetivo é consulta simples, previsível e rápida por pessoas e ferramentas de análise, não integridade de escrita. É o oposto do foco da normalização ([03](./03-modelagem-logica-e-normalizacao.md)): aqui a redundância controlada nas dimensões é intencional ([06](./06-desnormalizacao-consciente.md)).

**Granularidade (grain)**: a declaração exata do que uma linha da fato representa ("uma linha por item de pedido", "uma linha por conta por mês"). É a decisão central porque dimensões e medidas candidatas só entram se forem verdadeiras nessa granularidade. Errar o grão contamina todas as somas, e mudá-lo depois obriga a reconstruir a tabela e seus consumidores.

**Esquema estrela**: uma fato no centro, cada dimensão desnormalizada em uma única tabela larga, ligada à fato por uma chave. **Floco de neve**: as dimensões são normalizadas em várias tabelas encadeadas. A estrela é o caso base; o floco de neve é exceção justificada.

**Tipos de tabela fato**

- **Transacional**: uma linha por evento no instante em que ocorre. Grão mais atômico, esparsa (só há linha quando houve evento), nunca atualizada depois de gravada.
- **Snapshot periódico**: uma linha por entidade por período fixo (dia, mês), com o estado ou o total do período. Densa: costuma haver linha mesmo sem atividade, com zero ou nulo nas medidas.
- **Snapshot acumulado**: uma linha por instância de um processo com início, etapas padrão e fim (pedido até a entrega). A linha é inserida na criação e **atualizada** a cada marco, com uma chave de data por marco, medidas de intervalo entre marcos e contadores de conclusão. É o único tipo cuja linha é revisitada.
- **Sem medidas (factless)**: registra a ocorrência de um evento ou a elegibilidade de uma combinação de dimensões, sem número associado (presença em aula, produto em promoção). Responde por contagem.

**Aditividade das medidas**

- **Aditiva**: soma válida em qualquer dimensão (quantidade vendida, valor do item).
- **Semiaditiva**: soma válida em algumas dimensões, não no tempo (saldo, estoque, número de contas ativas). No tempo use média, último valor ou máximo.
- **Não aditiva**: razões, percentuais, preços unitários. Guarde os componentes aditivos (numerador e denominador) na fato e calcule a razão depois da agregação.

**Dimensões: peças recorrentes**

- **Chave substituta**: inteiro (ou hash determinístico) sem significado, gerado no carregamento, que desacopla a dimensão das chaves naturais do sistema de origem e permite várias versões da mesma entidade.
- **Dimensão conformada**: mesmos nomes de coluna e mesmo domínio de valores em todas as fato que a usam. Permite combinar fatos de processos diferentes em uma análise (drill-across) alinhando linhas pelos mesmos atributos. É a essência da integração corporativa.
- **Matriz de barramento**: planilha de planejamento com processos de negócio nas linhas e dimensões conformadas nas colunas.
- **Dimensão degenerada**: identificador de origem (número do pedido) guardado direto na fato, sem tabela própria.
- **Dimensão lixo (junk)**: tabela única que agrupa indicadores e flags de baixa cardinalidade para não poluir a fato com colunas soltas.
- **Dimensão de papéis (role-playing)**: a mesma dimensão (data) usada várias vezes na fato com significados distintos (data do pedido, data da entrega), por visões ou apelidos.
- **Dimensão de data**: tabela pré-populada com um registro por dia e atributos de calendário (mês, trimestre, ano fiscal, feriado, dia útil).
- **Tabela ponte**: resolve atributos multivalorados e hierarquias de profundidade variável.
- **Minidimensão**: separa de uma dimensão grande os atributos que mudam rápido.

**Dimensões de alteração lenta (SCD)**: estratégias para quando um atributo muda no mundo real.

| Tipo | Mecanismo | Efeito no histórico |
|---|---|---|
| 0 | mantém o valor original, ignora mudanças | histórico congelado |
| 1 | sobrescreve o valor | sem histórico; relatórios passados mudam |
| 2 | nova linha com nova chave substituta; colunas de início, fim de vigência e indicador de linha corrente | histórico completo; fatos ligam à versão vigente no evento |
| 3 | coluna extra com o valor anterior | histórico limitado a uma mudança |
| 4 | atributos voláteis vão para minidimensão; a fato guarda as duas chaves | histórico dos voláteis via fato |
| 5 | tipo 4 mais atributo da minidimensão corrente embutido na dimensão base (sobrescrito) | perfil atual sem perder o histórico |
| 6 | tipo 2 mais o valor corrente do atributo repetido (e sobrescrito) em todas as linhas da mesma chave durável | análise pelo valor histórico ou pelo atual |
| 7 | fato carrega a chave substituta (versão) e a chave durável; duas visões da dimensão (histórica e corrente) | duas leituras sem duplicar fatos |

**Alternativas à estrela**

- **Data Vault**: camada de integração historizada com três estruturas: **hubs** (apenas chave de negócio, carimbo de carga e origem), **links** (relações entre hubs) e **satélites** (atributos descritivos com histórico, cada um ligado a um hub ou link). Carga paralela e auditável por fonte; não é feito para consulta direta. Consumo se dá por **marts de informação**, geralmente em estrela.
- **Tabela larga única (OBT)**: a fato já unida a todas as dimensões em uma só tabela. Consulta sem junções, ao custo de duplicação, menor reuso de dimensão conformada e manutenção difícil quando uma dimensão muda.

**Derivação a partir do transacional (processo em 4 passos)**: (1) escolher o processo de negócio; (2) declarar o grão, o mais atômico possível; (3) escolher as dimensões que descrevem cada linha; (4) escolher as medidas verdadeiras no grão.

## Regras

1. **DEVE** declarar a granularidade por escrito antes de escolher dimensões e medidas. Porque: tudo candidato precisa ser verdadeiro no grão; mudar o grão depois quebra o modelo.
2. **DEVE** manter uma granularidade por tabela fato; grãos diferentes vão em tabelas diferentes. Porque: misturar grãos faz somas contarem o mesmo valor duas vezes ou linhas sem sentido.
3. **DEVERIA** começar pelo grão atômico (o menor nível em que o processo captura dado). Porque: resiste a perguntas imprevisíveis; resumos só respondem às perguntas previstas.
4. **DEVE** usar chaves substitutas nas dimensões e referenciá-las nas fatos. Porque: isola o modelo das chaves de origem e viabiliza versões (SCD 2).
5. **DEVE** gerar a chave substituta da dimensão e a chave correspondente na fato da mesma forma (mesmas colunas de origem, mesma função) em dimensão sem versões (SCD 0 e 1); com SCD 2, a fato obtém a chave por consulta à dimensão pela chave natural e pela data do evento, e o hash, se usado, inclui o início de vigência. Porque: chaves calculadas diferentes fazem a junção descartar linhas sem erro aparente, e o hash só da chave natural se repete em todas as versões.
6. **DEVE** tratar a chave natural de origem como atributo da dimensão, não como chave primária. Porque: com SCD 2 uma entidade tem várias linhas.
7. **DEVE** classificar cada medida como aditiva, semiaditiva ou não aditiva e documentar como agregar no tempo. Porque: somar saldo ao longo do tempo gera números sem sentido.
8. **DEVE** armazenar componentes aditivos de razões e calcular a razão após somar. Porque: média de razões não é a razão das somas.
9. **DEVE** conformar dimensões compartilhadas entre processos (nomes, domínios, chaves) e governar sua definição uma única vez. Porque: sem isso, análises que cruzam áreas divergem.
10. **DEVE** usar uma tabela de datas em vez de colunas de data bruta na fato. Porque: permite filtros por calendário fiscal, feriados e semanas sem funções repetidas em cada consulta.
11. **DEVE** substituir valores ausentes de chave por uma linha padrão da dimensão ("desconhecido", "não aplicável") em vez de nulo na chave estrangeira. Porque: junção interna com chave nula perde a linha da fato.
12. **DEVE** decidir o tipo de SCD por atributo, com o negócio, e registrar a decisão. Porque: o tipo define quais perguntas históricas o modelo responde.
13. **DEVERIA** usar SCD 2 para atributos cujo valor no momento do evento importa para a análise, e SCD 1 para correções de erro. Porque: SCD 1 em atributo analítico reescreve relatórios passados.
14. **DEVERIA** usar minidimensão (tipo 4) quando um grupo de atributos de uma dimensão grande muda com frequência. Porque: SCD 2 nessa dimensão multiplicaria milhões de linhas.
15. **DEVE** tratar fato tardia buscando a chave da dimensão vigente na data do evento, não a corrente. Porque: a linha deve refletir o contexto em que a medição ocorreu.
16. **DEVERIA** desnormalizar a dimensão em uma tabela única (estrela). Porque: reduz junções e simplifica o uso por quem consulta.
17. **EVITAR** floco de neve sem necessidade comprovada (dimensão muito grande, hierarquia compartilhada). Porque: acrescenta junções e complexidade para quem consulta, com ganho pequeno de espaço.
18. **EVITAR** fato com dezenas de chaves para dimensões minúsculas (esquema centopeia). Porque: dificulta o uso; agrupe-as em dimensão lixo.
19. **EVITAR** colunas de texto livre ou flags soltas na fato. Porque: a fato deve conter chaves, dimensões degeneradas e medidas.
20. **DEVE** testar unicidade e não nulidade da chave substituta e integridade referencial entre fato e dimensão como parte da carga. Porque: órfãos e duplicatas distorcem somas silenciosamente.
21. **DEVE** reconciliar totais da fato com a origem a cada carga. Porque: é o único meio de detectar perda ou duplicação na transformação.
22. **DEVERIA** expor ao consumidor um diagrama com cardinalidade e chaves, e definir relacionamentos em uma camada semântica quando a ferramenta de análise a tiver. Porque: o consumidor une corretamente sem adivinhar.
23. **DEVERIA** materializar dimensões como tabelas pequenas e fatos como carga incremental quando o volume chegar a milhões de linhas. Porque: recarga total da fato custa mais a cada dia.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O processo registra eventos pontuais (venda, pagamento, clique) | Fato transacional no grão do evento | Veja as linhas abaixo |
| Precisa do estado em intervalos regulares (saldo mensal, estoque diário) | Snapshot periódico | Reconstrua o estado a partir das transações, se o volume permitir |
| Processo com etapas e fim definidos, e perguntas de duração entre etapas (pedido até entrega) | Snapshot acumulado, uma linha por instância | Fato transacional por etapa com dimensão de etapa |
| Interessa registrar que algo ocorreu ou esteve disponível, sem número | Fato sem medidas | Fato transacional com medida constante 1 |
| Atributo muda e o negócio quer só o valor atual | SCD 1 | SCD 2 |
| O valor do atributo no momento do evento afeta a análise | SCD 2 | SCD 3 se interessa só um valor anterior |
| Precisa do valor histórico e do atual no mesmo relatório | SCD 6 ou 7 | Duas colunas com SCD 2 e SCD 1 combinados |
| Grupo de atributos de uma dimensão enorme muda com frequência | Minidimensão (SCD 4) | SCD 2 se a dimensão for pequena |
| Atributo nunca deve mudar (data de nascimento, origem) | SCD 0 | SCD 1 para correções |
| A ferramenta de análise tem camada semântica | Manter estrela e definir relacionamentos nela | Gerar tabela larga única derivada da estrela |
| Dimensão com poucos milhões de linhas e hierarquia simples | Estrela (dimensão achatada) | Floco de neve só se a dimensão for gigantesca e a hierarquia compartilhada |
| Muitas fontes, mudança frequente de origem, auditoria e carga paralela são prioridade | Camada de integração em Data Vault e marts dimensionais por cima | Estrela direto da fonte, com dimensões conformadas |
| Uma única equipe, poucas fontes, perguntas conhecidas | Estrela dimensional direta | Integração intermediária só quando houver ganho concreto |
| Medida é razão ou média | Guardar numerador e denominador e calcular depois | Medida pré-calculada marcada como não aditiva |
| Medida é saldo ou estoque | Semiaditiva: somar entre entidades, nunca no tempo | Snapshot e agregação por último valor ou média |
| Medição chega depois do evento | Usar chave de dimensão vigente na data do evento | Rotular como atrasada e reprocessar |
| Detalhe do pedido com várias linhas por cabeçalho | Fato no grão da linha; atributos do cabeçalho viram dimensões ou degeneradas | Fato de cabeçalho separada, se o processo for diferente |

> Nota (posição minoritária): fontes contemporâneas de engenharia analítica argumentam que, com armazenamento e processamento baratos e tempo de engenharia caro, é aceitável carregar os dados brutos primeiro, modelar sob demanda e tratar o histórico de dimensões com cópias completas periódicas (partições diárias) em vez de SCD 2. A posição dominante, adotada aqui, mantém o grão declarado, as dimensões conformadas e o histórico explícito, porque a disciplina de grão e de definição única continua sendo o que evita números divergentes. A tabela larga única é aceitável como camada de consumo derivada, não como único modelo.

> Nota (posição minoritária): alguns autores tratam Data Vault como substituto da estrela. A prática dominante o usa como camada de integração e historização, com marts dimensionais por cima para consumo.

## Checklist

**Ao planejar**

- [ ] Processo de negócio nomeado e perguntas-alvo listadas.
- [ ] Grão declarado em uma frase, o mais atômico possível, e aprovado pelo negócio.
- [ ] Tipo de tabela fato escolhido (transacional, snapshot periódico, acumulado, sem medidas).
- [ ] Dimensões que descrevem cada linha listadas, com atributos analíticos relevantes.
- [ ] Matriz de barramento com processos e dimensões; dimensões compartilhadas marcadas como conformadas e com dono.
- [ ] Cada medida classificada como aditiva, semiaditiva ou não aditiva, com regra de agregação.
- [ ] Tipo de SCD decidido por atributo, com o negócio.
- [ ] Linha padrão (desconhecido, não aplicável) definida por dimensão.
- [ ] Dimensão de data criada, com calendário fiscal e feriados.
- [ ] Estratégia de chave substituta definida (sequência ou hash determinístico) e única para fato e dimensão; com SCD 2, a fato consulta a dimensão pela data do evento.
- [ ] Estratégia para fato tardia e dimensão tardia definida.
- [ ] Origem de cada coluna mapeada no modelo transacional, com regra de transformação.

**Ao revisar**

- [ ] Toda linha da fato tem o mesmo significado (um grão só).
- [ ] Nenhuma medida pergunta sentido apenas em um grão diferente (ex.: valor do cabeçalho repetido em cada linha).
- [ ] Soma de medidas aditivas confere com a origem.
- [ ] Nenhuma chave estrangeira da fato é nula; órfãos são zero.
- [ ] Chaves substitutas únicas e não nulas nas dimensões.
- [ ] Em SCD 2, as vigências não se sobrepõem e há exatamente uma linha corrente por chave natural.
- [ ] Dimensões conformadas têm nomes e domínios idênticos entre fatos.
- [ ] Razões calculadas após a agregação, não somadas.
- [ ] Nenhuma medida semiaditiva é somada no tempo nas visões publicadas.
- [ ] Floco de neve ou tabela larga única têm justificativa registrada.
- [ ] Documentação de colunas e diagrama de relacionamentos publicados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fato mistura linhas de cabeçalho e de item, e totais dobram | Fato no grão do item; valores do cabeçalho viram dimensões ou são rateados |
| Número de pedidos diverge entre dois relatórios | Dimensões não conformadas ou grão diferente; conformar e documentar a medida |
| Relatório de meses passados muda depois de uma atualização cadastral | Atributo analítico em SCD 1; migrar para SCD 2 |
| Dimensão de cliente cresce sem controle com SCD 2 | Separar atributos voláteis em minidimensão |
| Fato usa chave natural de origem e quebra quando a origem reutiliza chaves | Chave substituta e mapeamento na carga |
| Soma de saldos no tempo dá valores absurdos | Medida semiaditiva: média ou último valor no tempo |
| Média de percentuais exibida no painel | Guardar numerador e denominador e calcular após a soma |
| Junção interna elimina linhas de fato | Substituir nulos por linha padrão da dimensão |
| Consultas com muitas junções por causa de hierarquias normalizadas | Achatar na dimensão (estrela) |
| Dezenas de tabelas minúsculas ligadas à fato (centopeia) | Agrupar em dimensão lixo |
| Fato só com grão resumido (mensal) e perguntas novas não são respondíveis | Reconstruir no grão atômico e derivar agregados |
| Cada área reimplementa a dimensão de produto | Dimensão conformada com dono único e processo de mudança |
| Tabela larga única reconstruída inteira a cada mudança de dimensão | Manter estrela como fonte e derivar a larga como camada de consumo |
| Modelo dimensional construído direto em cima de tabelas normalizadas sem regra de carga | Camada de preparação e carga com testes de unicidade e reconciliação |
| Dimensão de data replicada como colunas de data na fato, com funções em cada consulta | Tabela de datas e chave inteira |
| Chave substituta da fato calculada diferente da dimensão | Mesma função e mesmas colunas nos dois lados; teste de integridade referencial |
| Linha de fato chega atrasada e aponta para versão corrente da dimensão | Buscar a versão vigente na data do evento |
| Modelo reorganizado porque o grão nunca foi escrito | Registrar o grão no contrato do modelo e revisar mudanças contra ele |

## Exemplo agnóstico

Processo: vendas de loja. Grão: **uma linha por item de pedido**.

```
dim_data(
  data_key INT PK,               -- ex.: 20260315
  data DATE, dia_semana, mes, trimestre, ano_fiscal,
  eh_feriado BOOLEAN, eh_dia_util BOOLEAN)

dim_produto(                      -- SCD 2 em preco_lista e categoria
  produto_key INT PK,            -- substituta, uma por versão
  produto_id_origem,             -- chave natural, não única
  nome, categoria, subcategoria, marca,
  vigencia_inicio DATE, vigencia_fim DATE, eh_corrente BOOLEAN)

dim_cliente(                      -- SCD 1 em email; SCD 2 em segmento
  cliente_key INT PK, cliente_id_origem, nome, segmento, cidade, uf,
  vigencia_inicio, vigencia_fim, eh_corrente)

dim_status_pedido(                -- dimensão lixo: flags de baixa cardinalidade
  status_key INT PK, status, canal, forma_pagamento, eh_presente BOOLEAN)

fato_venda_item(
  data_pedido_key  INT FK -> dim_data,      -- papel: data do pedido
  data_entrega_key INT FK -> dim_data,      -- papel: data da entrega
  produto_key      INT FK -> dim_produto,
  cliente_key      INT FK -> dim_cliente,
  status_key       INT FK -> dim_status_pedido,
  numero_pedido    TEXT,                    -- dimensão degenerada
  numero_item      INT,
  quantidade       INT,                     -- aditiva
  valor_bruto      DECIMAL,                 -- aditiva
  valor_desconto   DECIMAL,                 -- aditiva
  -- chave do grão: (numero_pedido, numero_item)
  )
```

Carga de uma linha (pseudocódigo):

```
para cada item_origem:
    produto_key := SELECT produto_key FROM dim_produto
                   WHERE produto_id_origem = item.produto_id
                     AND item.data_pedido BETWEEN vigencia_inicio AND vigencia_fim
    se não achou: produto_key := LINHA_DESCONHECIDO
    INSERT INTO fato_venda_item (...)

-- SCD 2 em dim_produto ao detectar mudança de categoria, numa transação
-- dia_mudanca = dia em que a origem mudou, não o dia da carga; mudança repetida ou fora de ordem:
-- recalcular a chave inteira a partir do bruto (engenharia-de-dados-e-analitica/07)
-- BETWEEN só vale com vigência em dias inteiros e fim inclusivo; com hora, usar inicio <= t < fim
UPDATE dim_produto SET vigencia_fim = dia_mudanca - 1, eh_corrente = FALSE
 WHERE produto_id_origem = X AND eh_corrente = TRUE
INSERT INTO dim_produto (..., vigencia_inicio = dia_mudanca, vigencia_fim = '9999-12-31', eh_corrente = TRUE)
```

Razão derivada depois da soma, nunca somada:

```
SELECT d.categoria,
       SUM(f.valor_desconto) / SUM(f.valor_bruto) AS pct_desconto
FROM fato_venda_item f
JOIN dim_produto d ON d.produto_key = f.produto_key
GROUP BY d.categoria
```

Snapshot acumulado de pedidos, uma linha por pedido:

```
fato_pedido_acumulado(
  pedido_key,
  data_criacao_key, data_pagamento_key, data_envio_key, data_entrega_key,
  dias_criacao_ate_pagamento, dias_pagamento_ate_envio, dias_envio_ate_entrega,
  qtd_etapas_concluidas)
-- datas de etapas ainda não ocorridas apontam para a linha "ainda não ocorreu" da dim_data
```

## Referências

**Livros**

- Ralph Kimball e Margy Ross, *The Data Warehouse Toolkit: The Definitive Guide to Dimensional Modeling* (3ª ed., Wiley, 2013), página oficial com descrição e capítulos — https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/books/data-warehouse-dw-toolkit/ — embasa: escopo da obra (SCD tipos 0 a 7, tabelas ponte, matriz de barramento, aditividade, subsistemas de carga).

**Artigos/papers**

- Nenhum artigo ou paper foi aberto para este tópico.

**Blogs**

- dbt Labs, "Building a Kimball dimensional model with dbt" — https://docs.getdbt.com/blog/kimball-dimensional-model — embasa: processo de projeto (processo, grão, dimensões, medidas), chaves substitutas por hash, materialização de dimensões e fatos, testes, camada semântica versus tabela larga única.
- Holistics, *The Analytics Setup Guidebook*, "Kimball's Dimensional Data Modeling" — https://www.holistics.io/books/setup-analytics/kimball-s-dimensional-data-modeling/ — embasa: 4 passos de Kimball, SCD tipos 1 a 3, críticas modernas (custo de computação e armazenamento, ELT, modelagem sob demanda).

**Sites/guias de referência**

- Kimball Group, "Dimensional Modeling Techniques" (índice) — https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/ — embasa: catálogo oficial de técnicas e tipos de SCD.
- Kimball Group, "Grain" — http://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/grain/ — embasa: declaração do grão, grão atômico, um grão por tabela.
- Kimball Group, "Type 2" — http://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/type-2 — embasa: mecânica do SCD 2 (nova linha, chave substituta, datas de vigência, indicador corrente).
- Kimball Group, "Type 4 (mini-dimension)" — http://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/type-4-mini-dimension — embasa: minidimensão para atributos voláteis.
- Kimball Group, "Type 6" — http://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/type-6 — embasa: SCD híbrido com valor corrente repetido.
- Kimball Group, "Additive, Semi-Additive, and Non-Additive Facts" — http://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/additive-semi-additive-non-additive-fact — embasa: aditividade e tratamento de razões.
- Kimball Group, "Accumulating Snapshot Fact Tables" — http://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/accumulating-snapshot-fact-table — embasa: snapshot acumulado.
- Kimball Group, "Periodic Snapshot Fact Tables" — http://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/periodic-snapshot-fact-table — embasa: snapshot periódico denso.
- Kimball Group, "Conformed Dimensions" — http://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/conformed-dimension — embasa: dimensões conformadas e drill-across.
- Kimball Group, "Late Arriving Facts" — http://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/late-arriving-fact — embasa: tratamento de fato tardia.
- Wikipedia, "Star schema" — https://en.wikipedia.org/wiki/Star_schema — embasa: estrela versus floco de neve, esquema centopeia, tipos de fato.
