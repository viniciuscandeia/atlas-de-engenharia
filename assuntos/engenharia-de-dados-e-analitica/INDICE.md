---
assunto: "engenharia-de-dados-e-analitica"
resumo: "Decisões de projeto para levar dado do plano operacional ao analítico com confiança: ingestão, transformação, camadas, lote, streams, qualidade, contratos, linhagem e consumo."
quando_ler: "Ao criar pipeline, camada analítica, warehouse, lake ou job de streaming; ao escolher entre lote e stream; ao definir qualidade, contrato, catálogo ou métrica de negócio sobre dados analíticos."
---

# Engenharia de dados e analítica: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist, antipadrões e exemplo agnóstico. Banco de dados, mensageria, retenção e integração aparecem só como link para os assuntos irmãos. Produtos e fornecedores só aparecem nas referências dos tópicos e na bibliografia abaixo.

## Regras-núcleo

1. DEVE separar o plano analítico do operacional só com motivo medido, e NÃO criar plataforma de dados sem caso de uso concreto, porque a separação custa cópias, atraso e um sistema a operar. Ver [01](01-fundamentos-de-engenharia-de-dados.md), [23](23-antipadroes-e-criterios-de-escolha-em-dados.md).
2. DEVE escolher o degrau de latência mais simples que cumpre o requisito de negócio (lote, micro-lote, stream) e justificar os degraus descartados; stream só quando a saída dispara ação que perde valor em minutos, porque lote é fluxo finito e stream custa mais para operar. Ver [01](01-fundamentos-de-engenharia-de-dados.md), [14](14-unificacao-de-lote-e-stream.md), [23](23-antipadroes-e-criterios-de-escolha-em-dados.md).
3. DEVE gravar o dado bruto imutável e somente-acréscimo (salvo eliminação obrigatória) na zona de pouso com metadados de ingestão, declarar estratégia explícita para exclusões na fonte e avançar a marca d'água só após gravação confirmada, porque sem o bruto não há reprocessamento e cursor nunca vê exclusão física. Ver [02](02-ingestao-de-dados.md), [04](04-camadas-de-refinamento-de-dados.md).
4. DEVE fazer antes da carga só o mínimo (proteção de dado sensível, formato) e transformar depois, no destino, como código declarativo e versionado em camadas (preparação 1 para 1, intermediária, entidades de negócio), porque o bruto preservado permite reprocessar com lógica nova. Ver [03](03-etl-versus-elt-e-transformacao.md), [04](04-camadas-de-refinamento-de-dados.md).
5. DEVE publicar para consumo só a camada curada com contrato; bruto, tratado e intermediário ficam fechados, e a regra de negócio é definida uma vez, na transição para a curada, porque dependência de camada interna trava a evolução. Ver [04](04-camadas-de-refinamento-de-dados.md).
6. DEVE tornar cada tarefa de lote pura e idempotente, parametrizada por intervalo explícito, nunca pelo relógio, lendo entrada imutável e substituindo por inteiro a partição de saída com troca atômica, porque só assim reexecução e backfill são seguros. Ver [05](05-pipelines-em-lote.md), [06](06-orquestracao-de-pipelines.md), [07](07-backfill-e-reprocessamento.md).
7. DEVE ter política explícita para dado atrasado (janela de reabertura ou partição por tempo de processamento), propagar o recálculo pelo grafo de linhagem e reprocessar em instância lado a lado com troca após validação, porque correção parcial gera números divergentes. Ver [07](07-backfill-e-reprocessamento.md), [14](14-unificacao-de-lote-e-stream.md), [15](15-operacao-de-jobs-de-streaming.md).
8. DEVE usar o orquestrador como plano de controle (dependência, retentativa limitada para erro transitório, tempo limite, pools, alerta de atraso distinto de falha) e dependência entre times por ativo ou evento, não por horário combinado, porque computação pesada no orquestrador e horários frágeis derrubam a esteira. Ver [06](06-orquestracao-de-pipelines.md).
9. DEVERIA começar pelo menor repositório analítico que atenda e manter uma cópia autoritativa por conjunto; lago exige dono, schema, sensibilidade e retenção em catálogo, e tabela com commit atômico quando vários motores leem os arquivos, porque lago sem curadoria vira pântano. Ver [08](08-data-warehouse-lake-e-lakehouse.md), [09](09-formatos-de-arquivo-e-de-tabela.md).
10. DEVE, em streams, decidir por métrica entre tempo do evento e do processamento, assumir dado fora de ordem, dar janela ou gatilho a todo agrupamento ilimitado e política ao que passar do atraso permitido, porque marca d'água é estimativa. Ver [10](10-fundamentos-de-processamento-de-streams.md), [11](11-janelas-watermarks-e-dados-atrasados.md).
11. DEVE declarar a garantia de entrega de cada saída; exatamente uma vez só existe com fonte reproduzível, estado em checkpoint consistente e destino idempotente ou transacional acoplado ao checkpoint, e nos demais casos vale pelo menos uma vez com destino idempotente; todo estado ilimitado DEVE expirar e o job DEVE ter ids estáveis de operador e teto de paralelismo antes da produção, porque trocar isso depois exige reconstruir o estado. Ver [12](12-estado-checkpoints-e-exatamente-uma-vez.md), [13](13-juncoes-e-enriquecimento-em-streams.md), [15](15-operacao-de-jobs-de-streaming.md).
12. DEVE verificar qualidade por camada com severidade decidida no planejamento, escrever-auditar-publicar com promoção atômica, quarentena que nunca descarta em silêncio e reconciliação com a origem, porque dado ruim publicado é pior que dado atrasado. Ver [16](16-qualidade-de-dados.md), [18](18-testes-de-pipelines-de-dados.md).
13. DEVE monitorar atualidade, volume, schema e execução em todo conjunto publicado, com SLO, dono e runbook, alertar por queima de orçamento e comunicar consumidores usando linhagem, porque o consumidor não pode ser o primeiro a perceber. Ver [17](17-observabilidade-de-dados.md), [20](20-linhagem-de-dados.md).
14. DEVE tratar conjunto consumido por outro time como produto com contrato versionado, dono, SLO e depreciação com prazo, imposto na esteira de mudança; mudança incompatível exige nova versão major em paralelo. Ver [19](19-contratos-de-dados.md), [21](21-catalogo-metadados-e-propriedade-de-dados.md).
15. DEVE manter uma definição autoritativa por métrica, versionada e com dono, em camada semântica, nunca em painel; razões e médias recombinadas de componentes aditivos; analítica embutida com filtro por cliente aplicado antes da consulta e carga isolada. Ver [22](22-camada-semantica-e-consumo-analitico.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de engenharia de dados](01-fundamentos-de-engenharia-de-dados.md) | Planos analítico e operacional, ciclo de vida, limitado e ilimitado, propriedades do pipeline, papéis | Antes de qualquer outro tópico; decidir se precisa de camada analítica |
| 02 | [Ingestão de dados](02-ingestao-de-dados.md) | Carga completa, incremental por cursor e por log, snapshot, exclusões, zona de pouso | Trazer dado de fonte operacional |
| 03 | [ETL versus ELT e transformação](03-etl-versus-elt-e-transformacao.md) | ETL, ELT, híbrido, transformação como código, materialização, tipos, nulos, fuso | Decidir onde transformar e como organizar modelos |
| 04 | [Camadas de refinamento](04-camadas-de-refinamento-de-dados.md) | Bruto, tratado, curado, leitores, promoção, quarentena | Desenhar camadas e regras de acesso |
| 05 | [Pipelines em lote](05-pipelines-em-lote.md) | Intervalo explícito, sobrescrita de partição, mesclagem, escrever-validar-publicar, chaves quentes | Escrever ou revisar um job em lote |
| 06 | [Orquestração de pipelines](06-orquestracao-de-pipelines.md) | Grafo, gatilhos, sensores, retentativa, pools, prazos, ambientes | Agendar, encadear e operar pipelines |
| 07 | [Backfill e reprocessamento](07-backfill-e-reprocessamento.md) | Partições imutáveis, dados atrasados, dimensão atrasada, propagação, versões | Corrigir histórico ou reprocessar |
| 08 | [Warehouse, lake e lakehouse](08-data-warehouse-lake-e-lakehouse.md) | Schema na escrita e na leitura, duas camadas, separação armazenamento e computação, evolução | Escolher arquitetura de armazenamento analítico |
| 09 | [Formatos de arquivo e de tabela](09-formatos-de-arquivo-e-de-tabela.md) | Colunar, partição, arquivos pequenos, log de metadados, copiar na escrita, manutenção | Definir layout de arquivos e tabelas em armazenamento de objetos |
| 10 | [Fundamentos de streams](10-fundamentos-de-processamento-de-streams.md) | Tempo do evento, marca d'água, estado, dualidade fluxo-tabela, micro-lote | Antes de construir qualquer job de stream |
| 11 | [Janelas, watermarks e dados atrasados](11-janelas-watermarks-e-dados-atrasados.md) | Tipos de janela, gatilhos, atraso permitido, acumulação e retração | Agregar sobre tempo em stream |
| 12 | [Estado, checkpoints e exatamente uma vez](12-estado-checkpoints-e-exatamente-uma-vez.md) | Snapshots por barreiras, recuperação, duas fases, TTL, grupos de chaves | Garantir correção após falha |
| 13 | [Junções e enriquecimento em streams](13-juncoes-e-enriquecimento-em-streams.md) | Taxonomia de junções, temporal, consulta externa ou estado local, co-particionamento | Enriquecer ou combinar streams |
| 14 | [Unificação de lote e stream](14-unificacao-de-lote-e-stream.md) | Lambda, kappa, modelo unificado, visão incremental, reprocessamento | Decidir entre lote e stream ou evitar dupla lógica |
| 15 | [Operação de jobs de streaming](15-operacao-de-jobs-de-streaming.md) | Atualização com ponto de salvamento, lado a lado, contrapressão, quarentena | Operar e evoluir job em produção |
| 16 | [Qualidade de dados](16-qualidade-de-dados.md) | Dimensões, regras, severidade, quarentena, disjuntor, reconciliação | Definir verificações e o que fazer na falha |
| 17 | [Observabilidade de dados](17-observabilidade-de-dados.md) | Cinco sinais, SLO, TTD e TTR, alerta acionável, incidente | Monitorar e responder a incidentes de dados |
| 18 | [Testes de pipelines](18-testes-de-pipelines-de-dados.md) | Teste unitário de transformação, diff, ambiente isolado, tempo roteirizado | Testar pipeline antes de produção |
| 19 | [Contratos de dados](19-contratos-de-dados.md) | Conteúdo, imposição, evolução, depreciação, isolamento do banco operacional | Publicar dado para outro time |
| 20 | [Linhagem de dados](20-linhagem-de-dados.md) | Modelo, granularidade, captura estática e em execução, cobertura, dado pessoal | Análise de impacto e rastreabilidade |
| 21 | [Catálogo, metadados e propriedade](21-catalogo-metadados-e-propriedade-de-dados.md) | Metadados mínimos, dono, certificação, produto, governança federada, depreciação | Organizar descoberta e responsabilidade |
| 22 | [Camada semântica e consumo analítico](22-camada-semantica-e-consumo-analitico.md) | Métrica única, pré-agregação, fluxo reverso, analítica embutida | Expor métricas e dados a painéis, clientes e sistemas |
| 23 | [Antipadrões e critérios de escolha](23-antipadroes-e-criterios-de-escolha-em-dados.md) | Degraus de latência, árvore de decisão, sinais de excesso, antipadrões | Revisar um desenho ou decidir quanta plataforma construir |

## Ordem de leitura sugerida

- Sistema novo sem camada analítica: 01, 23, 02, 03, 04, 05, 16.
- Primeiro pipeline em lote: 01, 02, 05, 06, 16, 17.
- Escolher entre lote e stream: 23, 14, 10, 01.
- Construir job de stream: 10, 11, 12, 13, 15, 18.
- Corrigir histórico ou dado atrasado: 07, 05, 06, 20.
- Decidir arquitetura de armazenamento: 08, 09, 04, 21.
- Dados chegando errados ou fora de hora: 16, 17, 20, 19.
- Publicar dado para outro time ou cliente: 19, 21, 22, 16.
- Painel com números divergentes: 22, 04, 03, 20.
- Crescimento de volume ou custo: 09, 08, 05, 23.
- Revisar um desenho existente: 23, 01, depois o tópico do ponto fraco.

## Bibliografia essencial

Livros (em geral abertos só por página oficial, ficha ou resumo; ver ressalvas em cada tópico):

- Reis e Housley, Fundamentals of Data Engineering. https://xebia.com/blog/fundamentals-of-data-engineering/ (01, 02, 03, 09, 22, 23)
- Kleppmann, Designing Data-Intensive Applications. https://dataintensive.net/ (05, 10, 12, 13)
- Akidau et al., Streaming Systems (citado por conhecimento consolidado; ficha). https://books.google.com/books?id=48-BAQAACAAJ (10, 11, 14)
- Kimball e Ross, The Data Warehouse Toolkit, e Kimball e Caserta, The Data Warehouse ETL Toolkit. https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/etl-architecture-34-subsystems/ (03, 04, 08, 16)
- Dehghani, Data Mesh. https://www.google.com/books/feeds/volumes?q=isbn:9781492092391 (08, 19, 21)
- Harenslak e de Ruiter, Data Pipelines with Apache Airflow. https://www.manning.com/books/data-pipelines-with-apache-airflow (06, 18)
- Marz e Warren, Big Data. https://www.manning.com/books/big-data (14)
- Hueske e Kalavri, Stream Processing with Apache Flink. https://www.google.com/books/feeds/volumes?q=isbn:9781491974292 (12, 15)

Artigos e papers:

- Akidau et al., The Dataflow Model. https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf (01, 10, 11, 13, 14)
- Armbrust et al., Lakehouse. https://www.cidrdb.org/cidr2021/papers/cidr2021_paper17.pdf (08)
- Dageville et al., The Snowflake Elastic Data Warehouse. https://www.cs.cmu.edu/~15721-f24/papers/Snowflake.pdf (08)
- Armbrust et al., Delta Lake. https://www.vldb.org/pvldb/vol13/p3411-armbrust.pdf (09)
- Dean e Ghemawat, MapReduce. https://static.googleusercontent.com/media/research.google.com/en//archive/mapreduce-osdi04.pdf (05)
- Zaharia et al., Discretized Streams. https://people.csail.mit.edu/matei/papers/2013/sosp_spark_streaming.pdf (10)
- Carbone et al., Lightweight Asynchronous Snapshots. https://arxiv.org/abs/1506.08603 (12)
- Budiu et al., DBSP. https://www.vldb.org/pvldb/vol16/p1601-budiu.pdf (14)
- Schelter et al., Automating Large-Scale Data Quality Verification. https://www.vldb.org/pvldb/vol11/p1781-schelter.pdf (16, 17)
- Halevy et al., Goods. https://research.google/pubs/goods-organizing-googles-datasets/ (20, 21)
- Sculley et al., Hidden Technical Debt in Machine Learning Systems. https://papers.nips.cc/paper_files/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html (23)
- Dehghani, Data Mesh Principles and Logical Architecture. https://martinfowler.com/articles/data-mesh-principles.html (01, 19, 21)
- Beauchemin, Functional Data Engineering (via republicação). https://jpt.spe.org/functional-data-engineering-modern-paradigm-batch-data-processing (01, 03, 05, 07)
- Kreps, The Log (via espelho). https://www.cnblogs.com/fxjwind/p/3479853.html (01, 02)

Documentação de referência:

- dbt, guia de estrutura de projeto. https://docs.getdbt.com/best-practices/how-we-structure/1-guide-overview (03, 04)
- Apache Airflow, boas práticas. https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html (05, 06, 07)
- Apache Flink, documentação. https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/ (10 a 15, 18)
- Apache Iceberg, especificação. https://iceberg.apache.org/spec/ (09, 18)
- OpenLineage, modelo de objetos. https://openlineage.io/docs/spec/object-model (17, 20)
- Open Data Contract Standard. https://bitol-io.github.io/open-data-contract-standard/latest/ (19)

Registro completo das URLs abertas: [_pesquisa/fontes/engenharia-de-dados-e-analitica.md](../../_pesquisa/fontes/engenharia-de-dados-e-analitica.md).
