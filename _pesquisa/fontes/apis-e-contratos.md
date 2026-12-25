# Fontes: apis-e-contratos

Registro bruto das URLs abertas durante a escrita dos 25 tópicos, sem duplicatas. Cada linha traz a URL, os tópicos que a usaram (número do arquivo em assuntos/apis-e-contratos) e o que ela embasa. Quando o mesmo endereço foi classificado com tipos diferentes em tópicos diferentes, ele aparece uma vez, no tipo da primeira ocorrência.

Limites conhecidos da pesquisa: vários livros só tiveram a página da editora ou o sumário aberto, sem o texto dos capítulos; páginas da O'Reilly retornaram 403; o WebFetch devolve resumos de modelo pequeno, não o texto integral. Os problemas específicos de cada tópico ficam registrados na seção final.

## Livros

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://www.manning.com/books/the-design-of-web-apis-second-edition | 01 | Lauret: consumidor primeiro, API reutilizável (só a página da editora) |
| https://www.manning.com/books/the-design-of-web-apis | 02, 06 | Lauret: estilos, design centrado no consumidor, escopo da obra (só a página da editora) |
| https://www.manning.com/preview/the-design-of-web-apis-second-edition/chapter-6 | 06 | Lauret, cap. 6: design-first, specification-first e code-first; descrição como artefato único |
| https://api-patterns.org/ | 02 | Site do livro Patterns for API Design: fundação, papéis de endpoint, qualidade e evolução |
| https://www.manning.com/books/api-design-patterns | 03, 12 | Geewax, API Design Patterns: padrões de recursos, métodos padrão e customizados; sem texto do capítulo de deduplicação |
| https://stevesuave.github.io/ddia-wiki-quartz/rpc | 04 | Resumo de terceiros do cap. 4 de DDIA: problemas da RPC frente à chamada local (texto do livro não aberto) |
| https://book.productionreadygraphql.com | 05 | Escopo do livro Production Ready GraphQL (só a página oficial, sem capítulos) |
| https://apisyouwonthate.com/books/build-apis-you-wont-hate | 07 | Escopo do livro de Sturgeon (página oficial) |
| https://www.bennadel.com/blog/3227-build-apis-you-wont-hate-by-phil-sturgeon.htm | 07 | Resenha do livro de Sturgeon |
| https://microservice-api-patterns.org/patterns/quality/dataTransferParsimony/WishList | 08, 25 | Padrão Wish List de Patterns for API Design (página oficial dos autores) |
| https://www.google.com/books/feeds/volumes?q=isbn:9781617295850 | 08 | Registro bibliográfico de API Design Patterns (texto não aberto) |
| https://use-the-index-luke.com/sql/partial-results/fetch-next-page | 09 | Método seek, tuplas, desempate e ordem determinística |
| https://microservice-api-patterns.org/patterns/quality/dataTransferParsimony/Pagination | 09 | Padrão Pagination: variantes e instabilidade (página oficial do padrão) |
| https://microservice-api-patterns.org/patterns/quality/qualityManagementAndGovernance/ErrorReport | 10 | Padrão Error Report: código legível por máquina mais texto humano, independente do transporte |
| https://livebook.manning.com/book/api-design-patterns/chapter-8 | 11 | Geewax, cap. 8: só o sumário aberto |
| https://livebook.manning.com/book/api-design-patterns/chapter-10 | 13 | Geewax, cap. 10: motivação, objetivos e títulos de seção (só a introdução) |
| https://www.enterpriseintegrationpatterns.com/patterns/messaging/RequestReply.html | 13 | Request-Reply: canais separados, bloqueio versus callback, correlação |
| https://www.oreilly.com/library/view/designing-data-intensive-applications/9781491903063/ch04.html | 14 | Kleppmann, DDIA cap. 4: acesso retornou 403; conteúdo conferido por resumo de terceiros |
| https://vonng.gitbook.io/vonng/content/en/ch4 | 14 | Resumo do cap. 4 de DDIA: compatibilidade para trás e para frente, atualização gradual, classes de formatos |
| https://www.enterpriseintegrationpatterns.com/patterns/messaging/CanonicalDataModel.html | 15 | Modelo canônico e custo e benefício |
| https://www.enterpriseintegrationpatterns.com/patterns/messaging/FormatIndicator.html | 15 | Indicador de formato: versão, chave, documento |
| https://leanpub.com/esversioning/read | 15 | Só o índice: taxonomia de estratégias de versionamento de eventos |
| https://livebook.manning.com/book/api-design-patterns/chapter-24 | 16 | Geewax, cap. 24: nomes das três estratégias de versionamento e dos trade-offs (só sumário e abertura) |
| https://microservice-api-patterns.org/patterns/evolution/ | 16 | Padrões de evolução de Patterns for API Design, via catálogo dos autores |
| https://abseil.io/resources/swe-book/html/ch15.html | 17 | Software Engineering at Google, cap. 15: deprecação advisory e compulsória, dono explícito, avisos acionáveis |
| https://microservice-api-patterns.org/patterns/quality/qualityManagementAndGovernance/RateLimit | 18 | Padrão Rate Limit (página oficial dos autores) |
| https://www.enterpriseintegrationpatterns.com/patterns/messaging/GuaranteedMessaging.html | 19 | Guaranteed Delivery, ao menos uma vez |
| https://hpbn.co/websocket/ | 20 | High Performance Browser Networking: polling, fluxo de eventos e conexão bidirecional, intermediários, batimento |
| https://abseil.io/resources/swe-book/html/ch21.html | 21 | Software Engineering at Google, cap. 21: limites do versionamento semântico, lei de Hyrum, obrigações de quem publica biblioteca |
| https://idratherbewriting.com/learnapidoc/ | 23 | Curso aberto de Tom Johnson: referência, início rápido, docs como código, sincronia com a especificação |
| https://abseil.io/resources/swe-book/html/ch08.html | 24 | Software Engineering at Google, cap. 8: regras ligadas a objetivos, enforcement automatizado, exceções |
| https://pragprog.com/titles/mnee2/release-it-second-edition/ | 25 | Release It!, antipadrões de estabilidade (só o sumário) |
| https://microservice-api-patterns.org/ | 25 | Site do projeto Patterns for API Design: categorias e padrões |

## Artigos

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/32713.pdf | 01 | Bloch: características de boa API, processo e princípios |
| https://roy.gbiv.com/pubs/dissertation/rest_arch_style.htm | 02, 03 | Fielding, cap. 5: restrições REST, interface uniforme, recurso, identificador, representação |
| https://www.rfc-editor.org/rfc/rfc9110.html | 03, 10, 13, 18 | Semântica HTTP: métodos seguros e idempotentes, códigos de status, Retry-After, 202 |
| https://www.rfc-editor.org/rfc/rfc9110#section-13.1.1 | 11 | Precondições de escrita, comparação forte, condição de inexistência (leitura parcial) |
| https://martinfowler.com/articles/richardsonMaturityModel.html | 02, 03 | Níveis de maturidade de Richardson e hipermídia |
| https://relay.dev/graphql/connections.htm | 05, 09 | Conexões, cursor opaco por aresta, informação de página |
| https://spec.graphql.org/September2026/ | 05 | Edição vigente (lista em https://spec.graphql.org/): tipo não-nulo, erros de requisição e de execução, OneOf, raízes de operação, introspecção (reaberto na revisão da crítica; busca por termo, não leitura integral) |
| https://ibm.github.io/graphql-specs/cost-spec.html | 05 | Peso, tamanho de lista, custo estático, dinâmico e pós-resposta |
| https://spec.openapis.org/oas/latest.html | 06 | Estrutura, componentes, $ref, JSON Schema, multi-documento |
| https://www.asyncapi.com/docs/reference/specification/latest | 06, 15 | Canais, operações send e receive, bindings, traits, descrição formal de APIs assíncronas |
| https://json-schema.org/draft/2020-12/json-schema-validation | 06 | Validação versus anotação, format, limites |
| https://spec.openapis.org/arazzo/latest.html | 06 | Descrição de fluxos |
| https://spec.openapis.org/overlay/latest.html | 06 | Overlays |
| https://www.rfc-editor.org/rfc/rfc8259 | 07 | JSON: números, chaves duplicadas, nulo |
| https://www.rfc-editor.org/rfc/rfc3339 | 07 | Timestamps |
| https://www.rfc-editor.org/rfc/rfc7396 | 07, 11 | Fusão e nulo (JSON Merge Patch), limites com arrays |
| https://jsonapi.org/format/ | 07, 08 | Objeto de topo, ids string, ausência em patch, campos esparsos, include, sort, filter, 400 para parâmetros não suportados |
| https://www.odata.org/getting-started/basic-tutorial/ | 08 | Família de opções de consulta (posição minoritária de linguagem padronizada) |
| https://docs.oasis-open.org/odata/odata/v4.01/odata-v4.01-part2-url-conventions.html | 08 | Rejeição de opções não suportadas, contagem independente de paginação e ordenação |
| https://www.rfc-editor.org/rfc/rfc8288 | 09 | Sintaxe de links de navegação |
| https://jsonapi.org/format/#fetching-pagination | 09 | Links first, last, prev, next; neutralidade de técnica |
| https://www.rfc-editor.org/rfc/rfc9457.html | 10 | Problem details: type, status, title, detail, instance, extensões |
| https://jsonapi.org/format/#errors | 10 | Objeto de erro, source com pointer, parameter e header |
| https://www.rfc-editor.org/rfc/rfc5789 | 11 | Atomicidade e erros do PATCH, precondição forte |
| https://www.rfc-editor.org/rfc/rfc6902 | 11 | Lista de operações (JSON Patch), aplicação sequencial e atomicidade |
| https://www.rfc-editor.org/rfc/rfc6585#section-3 | 11 | 428 Precondition Required |
| https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ | 12 | Formato da chave, impressão digital, 400, 409 e 422, expiração (rascunho, versão 09) |
| https://www.rfc-editor.org/rfc/rfc7240.html | 13 | Prefer: respond-async, wait, Preference-Applied |
| https://martinfowler.com/articles/consumerDrivenContracts.html | 14 | Schema compatível para trás e para frente, must ignore, contratos dirigidos pelo consumidor |
| https://avro.apache.org/docs/1.12.0/specification/ | 14 | Resolução entre schema do escritor e do leitor, promoções, padrões, aliases |
| https://github.com/cloudevents/spec/blob/ce@v1.0.2/cloudevents/spec.md | 15 | Versão 1.0.2 (última publicada em https://api.github.com/repos/cloudevents/spec/releases): atributos de envelope, unicidade origem e id, referência de schema |
| https://www.cidrdb.org/cidr2005/papers/P12.pdf | 15 | Helland: dados de fora imutáveis, schema versionado, não reutilizar ids |
| https://increment.com/apis/web-api-versioning/ | 16 | Geewax: estratégias perpétua, ágil e semântica e seus custos |
| https://semver.org/ | 16, 21 | Regras de versionamento semântico |
| https://microservice-api-patterns.org/patterns/evolution/VersionIdentifier | 16 | Locais do identificador de versão |
| https://microservice-api-patterns.org/patterns/evolution/TwoInProduction | 16 | Duas versões em sobreposição |
| https://microservice-api-patterns.org/patterns/evolution/AggressiveObsolescence | 16 | Desligamento antecipado e forças |
| https://www.rfc-editor.org/rfc/rfc8594 | 17 | Cabeçalho Sunset, relação sunset |
| https://www.rfc-editor.org/rfc/rfc9745 | 17 | Cabeçalho Deprecation, ordem entre datas |
| https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/ | 18 | Campos RateLimit, política, partição, unidades (rascunho) |
| https://www.rfc-editor.org/rfc/rfc6585.html#section-4 | 18 | Semântica do 429, Retry-After opcional |
| https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md | 19 | Cabeçalhos, assinatura, rotação, retentativas, status, SSRF |
| https://github.com/cloudevents/spec/blob/main/cloudevents/http-webhook.md | 19 | Handshake de validação, 3xx, 410, 429 |
| https://www.rfc-editor.org/rfc/rfc6202 | 20 | Custos e latência de polling longo e streaming HTTP |
| https://html.spec.whatwg.org/multipage/server-sent-events.html | 20 | Formato do fluxo de eventos, identificador, retomada, reconexão ditada pelo servidor |
| https://www.rfc-editor.org/rfc/rfc6455 | 20 | Handshake, ping, pong, close, backoff após fechamento anormal, origem |
| https://www.asyncapi.com/docs/reference/specification/v3.1.0 | 20 | Versão vigente (o endereço latest leva a ela): servidores, canais, operações, mensagens, bindings |
| https://www.asyncapi.com/docs/reference/bindings/websockets | 20 | Canal do binding equivale à conexão; canais lógicos à parte |
| https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap12.html | 22 | Sintaxe de utilitários POSIX, edição de 2024 (Issue 8) |
| https://man7.org/linux/man-pages/man3/sysexits.h.3head.html | 22 | Códigos 64 a 78 e sentido de cada um; 75 é falha temporária |
| https://www.rfc-editor.org/rfc/rfc10008.html | 03, 08 | Método QUERY (junho de 2026): seguro, idempotente, cacheável, corpo na chave de cache |
| https://www.rfc-editor.org/rfc/rfc9557 | 07 | Atualiza a RFC 3339: sentido de `Z` e sufixo de zona |
| https://www.rfc-editor.org/rfc/rfc4918 | 11 | Seção 11.1: 207 para várias operações independentes |
| https://www.postgresql.org/docs/current/functions-comparisons.html | 09 | Comparação de linhas com um só operador; resultado desconhecido com nulo |
| https://www.gnu.org/prep/standards/html_node/Command_002dLine-Interfaces.html | 22 | --help, --version, opções longas |
| https://tldp.org/LDP/abs/html/exitcodes.html | 22 | Códigos de saída reservados |
| https://blog.postman.com/the-most-important-api-metric-is-time-to-first-call/ | 23 | Definição e medição de TTFC |
| https://blog.postman.com/how-to-craft-a-great-measurable-developer-experience-for-your-apis/ | 23 | Métricas de DX: bounce, TTFC por percentis, TTV |
| https://redocly.com/blog/key-metrics-for-docs | 23 | Métricas de aquisição, adoção e deflexão |
| https://www.infoq.com/articles/api-design-review | 24 | Processo de revisão de design: quando, quem, o que revisar |
| https://www.cin.ufpe.br/~if669/files/MaterialDeEnsino/Referencias/api-design-oopsla-2006.pdf | 25 | Bloch: APIs públicas são para sempre, não vazar implementação, só adicionar |
| https://www.infoq.com/articles/API-Design-Joshua-Bloch | 25 | Bloch: na dúvida deixe de fora, casos de uso antes de implementar |

## Blogs

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://www.hyrumslaw.com/ | 01, 14, 25 | Lei de Hyrum e contrato implícito |
| https://martinfowler.com/bliki/PublishedInterface.html | 01 | Interface publicada e custo de mudança |
| https://apisyouwonthate.com/blog/api-design-first-vs-code-first/ | 01, 06 | Design-first versus code-first, fonte única, drift, mocks |
| https://apisyouwonthate.com/blog/understanding-rpc-rest-and-graphql/ | 02 | Forças e fraquezas de RPC, REST e consulta em grafo |
| https://roy.gbiv.com/untangled/2008/rest-apis-must-be-hypertext-driven | 03 | Regras de hipermídia de Fielding e posição minoritária sobre o rótulo REST |
| https://www.vinaysahni.com/best-practices-for-a-pragmatic-restful-api | 03, 07, 08 | Ações como campo ou sub-recurso, 400 vs 422, corpo sem envelope, sort, fields, embed, N+1 |
| https://steve.vinoski.net/blog/?p=77 | 04 | Vinoski, Convenience Over Correctness: crítica à RPC e posição minoritária |
| https://principledgraphql.com/ | 05 | Grafo único, federação, registro de schema, log estruturado |
| https://github.com/Shopify/graphql-design-tutorial/blob/master/TUTORIAL.md | 05 | Design de schema orientado ao domínio, nulabilidade, mutações, polimorfismo |
| https://apihandyman.io/the-contributions-and-limitations-of-api-contract-linting-in-api-governance/ | 06, 24 | Contribuições e limites do lint, regras em camadas |
| https://slack.engineering/evolving-api-pagination-at-slack/ | 09 | Problemas do deslocamento, cursor, migração |
| https://use-the-index-luke.com/no-offset | 09 | Custo e instabilidade do deslocamento |
| https://developers.googleblog.com/en/using-field-masks-with-update-requests-to-google-apis/ | 11 | Ambiguidade entre omitido e limpar, semântica da máscara |
| https://brandur.org/idempotency-keys | 12 | Fases atômicas, pontos de recuperação, lock, erros gravados, retenção |
| https://stripe.com/blog/idempotency | 12, 21 | Chave por operação do cliente, retentativa com backoff e jitter, reprodução de resultado |
| https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/ | 12 | Identificador do cliente, resposta equivalente, divergência de parâmetros, gravação ACID |
| https://martinfowler.com/bliki/TolerantReader.html | 14, 25 | Leitor tolerante e princípio de Postel |
| https://martin.kleppmann.com/2012/12/05/schema-evolution-in-avro-protocol-buffers-thrift.html | 14 | Evolução por tags versus por nome, renomeação em duas etapas |
| https://martinfowler.com/articles/201701-event-driven.html | 15 | Notificação versus estado carregado, comando disfarçado de evento |
| https://www.confluent.io/blog/avro-kafka-data/ | 15 | Por que schemas em streams |
| https://stripe.com/blog/api-versioning | 16, 17 | Versões datadas, fixação por conta, módulos de mudança, custo de manter versões antigas |
| https://www.mnot.net/blog/2012/12/04/api-evolution | 16 | Só maior versão no identificador, evolução sem versões |
| https://www.troyhunt.com/your-api-versioning-is-wrong-which-is/ | 16 | Três locais de versão e padrão versão 1 sem declaração |
| https://blog.github.com/changelog/2021-08-10-brownout-notice-api-authentication-via-query-parameters-for-48-hours/ | 17 | Brownouts agendados e crescentes, remoção final |
| https://stripe.com/blog/rate-limiters | 18 | Tipos de limitador, 429 vs 503, dark launch, mensagens acionáveis |
| https://www.svix.com/resources/webhook-best-practices/ | 19 | Visão geral de webhooks |
| https://www.svix.com/resources/webhook-best-practices/sending/ | 19 | Envio, isolamento, timeouts, logs |
| https://www.svix.com/resources/webhook-best-practices/retries/ | 19 | Backoff, jitter, desativação |
| https://www.svix.com/resources/webhook-best-practices/security/ | 19 | HTTPS, rotação, proxy de saída |
| https://docs.discord.com/developers/events/gateway | 20 | Handshake de aplicação com batimento e jitter, conexão zumbi, retomada por sessão |
| https://ably.com/topic/websocket-alternatives | 20 | Critérios de escolha entre transportes, replay na aplicação (fonte de fornecedor) |
| https://slack.engineering/real-time-messaging/ | 20 | Borda com estado, donos de canal por hash consistente, presença, fan-out |
| https://www.stainless.com/blog/build-vs-buy-sdks | 21 | Geração versus escrita manual, fluxo híbrido |
| https://www.charlesreid1.com/wiki/12_Factor_CLI_Apps | 22 | 12 fatores de CLI (transcrição resumida; original no Medium deu 403) |
| https://stripe.dev/blog/how-api-changes-flow-into-stripes-developer-products | 23 | Geração de docs, SDKs e CLI a partir do contrato |
| https://dev.to/wolyra/api-governance-at-scale-2h08 | 24 | Catálogo gerado, equipe central de habilitação, prazos de depreciação por público |
| https://zuplo.com/learning-center/monitoring-api-usage-across-versions | 24 | Métricas por versão, consumidor e operação |
| https://apisyouwonthate.com/blog/ | 25 | Detecção de breaking changes (só a listagem) |

## Sites

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://docs.cloud.google.com/apis/design | 01, 02 | Guia de design de API orientado a recursos |
| https://google.aip.dev/180 | 01, 14, 25 | Compatibilidade de fonte, fio e semântica; lista de quebras |
| https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md | 01, 08, 09, 10, 13, 25 | Consistência, definição de quebra, opções de coleção, link do próximo, objeto de erro, monitor de status, enums extensíveis |
| https://raw.githubusercontent.com/microsoft/api-guidelines/vNext/azure/Guidelines.md | 07 | Nulo omitido, enums extensíveis, request id |
| https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md#api-versioning | 16 | Parâmetro de versão com data, erros de versão, ciclo de prévias |
| https://github.com/microsoft/api-guidelines/blob/vNext/graph/GuidelinesGraph.md | 07 | Nomenclatura, polimorfismo, enums evolutivas |
| https://google.aip.dev/136 | 02, 03, 04 | Métodos customizados só quando os padrão não cabem |
| https://graphql.org/learn/ | 02 | Modelo mental de consulta em grafo |
| https://grpc.io/docs/what-is-grpc/core-concepts/ | 02, 04 | RPC com IDL, stubs, streaming, prazos, cancelamento |
| https://www.asyncapi.com/docs/concepts/asyncapi-document | 02 | Contrato de API orientada a eventos |
| https://google.aip.dev/121 | 03 | Design orientado a recursos, singleton, sem ciclos |
| https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design | 03, 25 | Nomes, aninhamento, APIs tagarelas, status por método, não espelhar banco |
| https://opensource.zalando.com/restful-api-guidelines/ | 03, 06, 07, 08, 14, 17, 18, 24, 25 | Regras de nomes, status, API-first, MUST/SHOULD/MAY, níveis de público, sort, fields, enums abertos, compatibilidade, deprecação |
| https://grpc.io/docs/guides/deadlines/ | 04 | Prazos e propagação |
| https://grpc.io/docs/guides/error/ | 04 | Modelo de erro padrão e rico |
| https://grpc.io/docs/guides/status-codes/ | 04 | Escolha de códigos e retentativa |
| https://protobuf.dev/best-practices/dos-donts/ | 04, 07, 14 | Boas práticas de schema, enums, booleanos, números de campo, evolução binária |
| https://google.aip.dev/general | 04 | Índice de AIPs |
| https://google.aip.dev/193 | 04, 10 | Regras de erro, ErrorInfo com reason, domain e metadata |
| https://google.aip.dev/127 | 04 | Transcodificação entre RPC e recursos |
| https://graphql.org/learn/schema/ | 05 | Tipos, nulabilidade por nível de lista, interfaces, uniões |
| https://graphql.org/learn/execution/ | 05 | Resolvedores, execução campo a campo, mutações em série |
| https://graphql.org/learn/response/ | 05 | Resposta parcial, erros de requisição e de campo, extensões |
| https://graphql.org/learn/best-practices/ | 05 | Índice de práticas (versionamento, paginação, cache) |
| https://graphql.org/learn/schema-design/ | 05 | Evolução sem versões, nulabilidade por padrão |
| https://graphql.org/learn/naming-design/ | 05 | Convenções de nome, payloads, antipadrões |
| https://graphql.org/learn/governance-versioning/ | 05 | Mudanças seguras, perigosas e quebras (inclui não-nulo que vira anulável; o inverso não é classificado), ciclo de depreciação |
| https://graphql.org/learn/security/ | 05 | Profundidade, complexidade, taxa, documentos confiáveis, introspecção |
| https://graphql.org/learn/global-object-identification/ | 05 | Interface de objeto identificável, campo de raiz de recarga |
| https://graphql.org/learn/federation/ | 05 | Sub-schemas, entidades e chaves, composição, roteamento |
| https://github.com/graphql/dataloader | 05 | Agrupamento por ciclo de execução, memoização por requisição |
| https://docs.github.com/en/graphql/overview/rate-limits-and-node-limits-for-the-graphql-api | 05 | Limite de nós, teto de argumento de tamanho, taxa por pontos |
| https://www.apollographql.com/docs/graphos/platform/security/persisted-queries | 05 | Consulta persistida automática versus registrada, lista de permissão |
| https://learn.openapis.org/best-practices.html | 06 | Design-first, fonte única, organização de documentos grandes |
| https://json-schema.org/understanding-json-schema/reference/schema | 06 | Dialetos, vocabulários, keywords customizadas |
| https://json-schema.org/understanding-json-schema/reference/object | 06 | additionalProperties, unevaluatedProperties e armadilha com allOf |
| https://google.aip.dev/126 | 07 | Enumerações, valor zero, conjuntos que mudam |
| https://google.aip.dev/140 | 07 | Nomes de campo |
| https://google.aip.dev/142 | 07 | Tempo e duração |
| https://google.aip.dev/122 | 07 | Identificadores como string |
| https://google.aip.dev/129 | 07 | Valores efetivos e padrões |
| https://google.aip.dev/149 | 07 | Presença de campo |
| https://google.aip.dev/203 | 07 | Comportamento de campo |
| https://protobuf.dev/programming-guides/json/ | 07 | int64 como string, nulo, timestamp |
| https://google.aip.dev/160 | 08 | Filtro textual único, gramática, operadores |
| https://google.aip.dev/132 | 08 | Ordenação por lista com sufixo desc, parâmetros iguais entre páginas |
| https://google.aip.dev/157 | 08 | Máscara de campos opcional, mudar o padrão quebra contrato |
| https://google.aip.dev/158 | 09, 25 | Tamanho de página, tokens opacos, expiração, total, paginação desde o início |
| https://docs.stripe.com/pagination | 09 | Cursor por identificador, has_more, auto-paginação |
| https://docs.stripe.com/api/pagination | 09 | Limites padrão 10 e máximo 100 |
| https://google.aip.dev/194 | 10, 12 | Erros retentáveis, quando retentar automaticamente |
| https://docs.stripe.com/api/errors | 10 | Campos type, code, message, param, doc_url; backoff para 429 |
| https://google.aip.dev/134 | 11 | Atualização padrão, máscara, upsert, resposta |
| https://google.aip.dev/154 | 11 | Validação de frescor por etag |
| https://google.aip.dev/164 | 11 | Remoção lógica |
| https://google.aip.dev/233 | 11 | Criação em lote: síncrona sempre atômica, sucesso parcial só na assíncrona, limites |
| https://google.aip.dev/231 | 11 | Leitura em lote atômica e ordenada |
| https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Conditional_requests | 11 | Atualização perdida, concorrência otimista, validação forte e fraca |
| https://docs.stripe.com/api/idempotent_requests | 12 | Limite de 255 caracteres, 24 h de retenção, comparação de parâmetros |
| https://google.aip.dev/155 | 12 | Identificador de requisição no corpo, UUID, reprodução |
| https://google.aip.dev/151 | 13 | Limiar de ~10 s, campos da operação, retenção de ~30 dias |
| https://github.com/googleapis/googleapis/blob/master/google/longrunning/operations.proto | 13 | Serviço de operações: listar, obter, excluir, cancelar, esperar |
| https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply | 13 | Padrão de requisição e resposta assíncrona: 202, status, 303, Retry-After |
| https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html | 15 | Tipos de compatibilidade e ordem de atualização |
| https://protobuf.dev/programming-guides/proto3/ | 14 | Atualização de tipo de mensagem, reservados, campos desconhecidos |
| https://docs.stripe.com/api/versioning | 14 | Publicação mensal sem quebras, fixar versão do consumidor |
| https://github.com/oasdiff/oasdiff/blob/main/docs/BREAKING-CHANGES.md | 14 | Detecção automática de quebra por comparação de especificações, severidades, nível de estabilidade |
| https://google.aip.dev/185 | 16, 17, 24 | Maior versão no caminho, canais de estabilidade, marcação deprecated |
| https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api | 18 | Limites por identidade, custo em pontos, cabeçalhos |
| https://docs.stripe.com/rate-limits | 18, 23 | Limites por endpoint, concorrência, pedido de aumento; 100/s em produção e 25/s na área de testes |
| https://docs.cloud.google.com/architecture/rate-limiting-strategies-techniques | 18 | Motivações e distinção entre quota de recurso e taxa |
| https://docs.cloud.google.com/docs/quotas/overview | 18 | Quota de alocação versus taxa, pedidos de aumento |
| https://webhooks.fyi/best-practices/webhook-providers | 19 | Checklist do provedor |
| https://webhooks.fyi/security/ssrf | 19 | SSRF |
| https://webhooks.fyi/ops-experience/ordering | 19 | Ordenação |
| https://docs.stripe.com/webhooks | 19 | Retentativas, reenvio, ordem, rotação, thin vs snapshot |
| https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks | 19 | Timeout, delivery id, IPs |
| https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_servers | 20 | Handshake, enquadramento, ping e pong, subprotocolos |
| https://azure.github.io/azure-sdk/general_introduction.html | 21 | Princípios idiomático, consistente, acessível, diagnosticável, dependável |
| https://azure.github.io/azure-sdk/general_azurecore.html | 21 | Retentativas, pipeline de políticas, rastreamento, identificação do SDK |
| https://azure.github.io/azure-sdk/general_design.html | 21 | Verbos padronizados, versão de API selecionável, paginação, operações longas |
| https://azure.github.io/azure-sdk/python_design.html | 21 | Construtor mínimo, imutabilidade, transporte injetável, política de dependências |
| https://azure.github.io/azure-sdk/policies_support.html | 21 | Política de suporte de linguagens e runtimes |
| https://google.aip.dev/client-libraries/4210 | 21 | Contrato do gerador de bibliotecas cliente, operação longa |
| https://google.aip.dev/client-libraries/4221 | 21 | Retentativa transparente e desligável no cliente |
| https://google.aip.dev/client-libraries/4233 | 21 | Paginação automática por cursor |
| https://openapi-generator.tech/docs/customization/ | 21 | Personalização do gerador por modelos e arquivo de exclusão |
| https://clig.dev/ | 22 | Filosofia, saída, erros, opções, confirmação, configuração, distribuição |
| https://devcenter.heroku.com/articles/cli-style-guide | 22 | Opções vs operandos, prompts contornáveis, --json, estabilidade |
| https://no-color.org/ | 22 | Convenção de desativação de cor |
| https://en.wikipedia.org/wiki/Unix_philosophy | 22 | Lista das 17 regras de Raymond |
| https://diataxis.fr/ | 23 | Quatro formas de documentação |
| https://diataxis.fr/tutorials-how-to/ | 23 | Tutorial versus guia de tarefa |
| https://diataxis.fr/reference-explanation/ | 23 | Referência versus explicação |
| https://keepachangelog.com/en/1.1.0/ | 23 | Formato e princípios do changelog |
| https://www.writethedocs.org/guide/ | 23 | Princípios de docs e docs como código |
| https://docs.stripe.com/test-mode | 23 | Ambiente de testes: isolamento, dados de teste, simulação |
| https://docs.stripe.com/upgrades | 23 | Fixar versão, changelog por versão, migração de eventos |
| https://google.aip.dev/181 | 24 | Estágios alfa, beta e estável e suas promessas |
| https://google.aip.dev/1 | 24 | Processo de governança por proposta, estados, editores |
| https://www.thoughtworks.com/radar/techniques/lightweight-approach-to-rfcs | 24 | Processo leve de proposta e decisão transparente |
| https://learn.microsoft.com/en-us/azure/architecture/antipatterns/chatty-io/ | 25 | API tagarela, sintomas e diagnóstico |

## Problemas registrados por tópico

- 01: texto de Lauret não lido (só a página da Manning); O'Reilly 403; Zimmermann, Geewax e Higginbotham citados sem abrir; autoria do artigo de Sturgeon vem de conhecimento prévio.
- 02: nenhum livro com texto aberto; paper de Birrell e Nelson deu 404; Newman citado sem abrir.
- 03: RFC 9110 lido só em partes; Zalando só nos primeiros 100 mil caracteres; Richardson/Amundsen/Ruby e Allamaraju citados sem abrir; MDN falhou.
- 04: DDIA via resumo de terceiros; Waldo et al. e Birrell e Nelson inacessíveis; URLs do protobuf deram 404; regra de uma mensagem por método vem de consenso de guias.
- 05: capítulos de Production Ready GraphQL inacessíveis; especificação de setembro de 2026 consultada por seção, não lida inteira; o sentido inverso da mudança de nulabilidade (anulável que vira não-nula) não tem classificação na fonte, é derivação; página de consultas persistidas do graphql.org deu 404.
- 06: só a prévia do cap. 6 de Lauret; documentação do Spectral indisponível; seção do Schema Object não lida.
- 07: livros não abertos (Massé, Geewax); Sturgeon só por página oficial e resenha; Zalando lido em parte.
- 08: nenhum texto de livro aberto; Zalando e OData lidos em parte; regra de profundidade de expansão vem de consenso, não de fonte específica.
- 09: Geewax não aberto; RFC 8288 não define next, prev, first e last; slugs de links para tópicos de outros assuntos são palpite.
- 10: nenhum blog aberto; RFC 9110 só em trechos; três notas de posição minoritária e duas regras são síntese própria.
- 11: livro de Geewax só com sumário; RFC 9110 lido em parte; URL do blog APIs You Won't Hate deu 404.
- 12: nenhum livro com texto lido; rascunho do IETF ainda não é padrão; links internos não conferidos em disco.
- 13: Geewax cap. 10 só com introdução; Allamaraju não aberto; Retry-After da RFC 9110 não localizado nos trechos lidos.
- 14: DDIA cap. 4 com 403, conferido por resumo; página de upgrades da Stripe não trouxe lista de mudanças compatíveis; Helland e Geewax não abertos.
- 15: Bellemare (O'Reilly) com 403; Greg Young só com índice; texto do CloudEvents 1.0.2 lido pela URL raw da mesma tag.
- 16: Geewax só via sumário e artigo do autor; Zimmermann via catálogo público; Sturgeon não aberto.
- 17: Continuous API Management e API Design Patterns não abertos; Microsoft inacessível (503); prazos de 12 e 6 meses são referência prática do redator.
- 18: Patterns for API Design só pela página do padrão; Zalando só o título da regra 153; rascunhos do IETF ainda não são RFC.
- 19: nenhum livro com texto integral; página thin-vs-fat do Svix deu 404; docs da Stripe lidos em parte.
- 20: DDIA cap. 11 não aberto; HPBN só o capítulo de WebSocket; faixas de intervalo e janela são valores de projeto do redator.
- 21: PDF de Bloch ilegível; Tulach só metadados; regras de testabilidade (40 e 41) são raciocínio próprio; agnosticismo e contagem de linhas não conferidos mecanicamente.
- 22: nenhum dos três livros aberto (catb.org com erro de TLS); artigo original dos 12 fatores com 403; tipo livro depende só de citações não abertas.
- 23: Docs for Developers não aberto (O'Reilly 403); Write the Docs sem detalhes de medição.
- 24: Continuous API Management ilegível; SWE at Google cap. 8 trata de guias de código e a transposição para APIs é do redator; limiares de adoção vêm de blogs de fornecedores.
- 25: nenhum dos quatro livros com texto lido; Zalando truncado; posts do blog APIs You Won't Hate só pela listagem.
