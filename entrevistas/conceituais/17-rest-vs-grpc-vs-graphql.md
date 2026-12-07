---
categoria: conceituais
slug: rest-vs-grpc-vs-graphql
titulo: "Quando usar REST, gRPC ou GraphQL?"
dificuldade: pleno
frequencia: alta
atlas: [apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha, apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/04-apis-rpc-e-linguagens-de-definicao-de-interface, apis-e-contratos/05-apis-de-consulta-em-grafo, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/25-antipadroes-e-criterios-de-escolha-em-apis, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos]
---

# Quando usar REST, gRPC ou GraphQL?

## Pergunta

Você vai projetar a comunicação de um produto com app móvel, site, parceiros externos e vários serviços internos. Quando escolheria REST, gRPC ou GraphQL, e por quê?

## Resposta em 30 segundos

Os três resolvem problemas diferentes, então a escolha é **por fronteira**, não por moda. **REST (HTTP + JSON, orientado a recursos)** é o padrão para APIs públicas e de parceiros: simples, universal, cacheável por intermediários HTTP, fácil de depurar. **gRPC (Protocol Buffers sobre HTTP/2, contrato em `.proto`)** é o padrão para chamadas **internas entre serviços**: contrato tipado com geração de código, mensagens binárias compactas, *streaming* e prazos (*deadlines*) como parte do protocolo. **GraphQL** é uma camada de **consulta flexível** na borda, quando clientes diferentes (mobile, web) precisam de formatos diferentes de um grafo de dados e você quer evitar muitas idas e voltas e dados sobrando. Desenho típico: GraphQL ou REST para fora, gRPC para dentro. O custo escondido de cada um: REST gera várias chamadas e dados em excesso, gRPC é pouco amigável a navegador e a depuração manual, GraphQL empurra complexidade (custo de consulta, N+1, cache, autorização por campo) para o servidor.

## Solução recomendada

Decisão defendida: **REST/JSON como padrão para tudo que cruza a fronteira da empresa; gRPC como padrão entre serviços internos; GraphQL só como camada de agregação (BFF) quando há clientes heterogêneos com necessidades de dados muito diferentes.** Não escolho um único estilo para tudo.

**1. O que cada um é e o que otimiza.**

| Critério | REST | gRPC | GraphQL |
|---|---|---|---|
| Foco | expor **dados** como recursos (URI + verbos) | expor **comportamentos** (métodos remotos) | cliente **declara os campos** que quer |
| Contrato | OpenAPI (opcional, por convenção) | `.proto` obrigatório; gera cliente e servidor | schema fortemente tipado, validado antes de executar |
| Formato | JSON (texto) | Protocol Buffers (binário) por padrão | JSON, em geral por um endpoint HTTP único |
| Transporte | HTTP/1.1 ou 2 | HTTP/2 | HTTP (em geral POST) |
| Streaming | limitado (SSE, WebSocket à parte) | unário, servidor, cliente e bidirecional, nativos | assinaturas (*subscriptions*) |
| Cache HTTP | natural (GET, `ETag`, CDN) | não aproveita infraestrutura HTTP comum | difícil; usa IDs de objeto no cliente |
| Navegador | nativo | precisa de gRPC-Web e proxy (ex.: Envoy) | nativo |
| Evolução | versionamento de URL/cabeçalho, campos aditivos | números de campo estáveis; campos novos opcionais | "sem versões": evolui o schema, depreca campos |

Fontes dos pontos principais: o *System Design Primer* resume que "REST é focado em expor dados", minimiza o acoplamento cliente-servidor e é muito usado em APIs HTTP públicas, enquanto RPC "é focado em expor comportamentos", é comum em comunicação interna e acopla o cliente à implementação do serviço. O gRPC usa Protocol Buffers como linguagem de definição e formato de mensagem, gera código de cliente e servidor em várias linguagens e define quatro tipos de método: unário, *streaming* de servidor, de cliente e bidirecional. O GraphQL é uma linguagem de consulta com schema tipado em que o cliente pede "exatamente os dados de que precisa" e que se propõe a evoluir sem versões.

**2. Critérios de decisão (pergunte nesta ordem).**
1. **Quem é o consumidor?** Terceiros, navegadores e parceiros: REST. Serviços sob seu controle: gRPC. Vários front-ends com telas muito diferentes: GraphQL na borda.
2. **Qual é o formato da interação?** Recursos com CRUD e relações simples: REST. Chamadas de procedimento com baixa latência, alto volume ou fluxo contínuo (telemetria, chat, upload em partes): gRPC. Telas que juntam dados de vários domínios: GraphQL.
3. **Quanto custa a ida e volta?** Em rede móvel, uma tela que exige 5 chamadas REST aninhadas paga 5 latências; o *System Design Primer* cita justamente "várias idas e voltas para renderizar uma visão" e payloads inchados por campos que clientes antigos não usam como desvantagens do REST. GraphQL resolve numa chamada; um BFF REST sob medida também.
4. **Quem opera e depura?** REST é o mais fácil de inspecionar (`curl`, navegador, proxies). gRPC exige ferramentas próprias (`grpcurl`, reflexão de servidor). GraphQL exige observabilidade por operação, não por URL.
5. **Quão forte precisa ser o contrato?** gRPC e GraphQL forçam o contrato; em REST ele só é forte se você adotar OpenAPI e validação no pipeline.

**3. Resiliência embutida (diferencial do gRPC).** O gRPC não define prazo por padrão ("por padrão, o gRPC não define deadline"), então o cliente pode esperar para sempre se você não configurar. O que o protocolo oferece: o cliente define o prazo, o servidor pode consultar o tempo restante e cancelar trabalho que não vai terminar, e o **prazo se propaga** pelas chamadas em cadeia (o gRPC transmite o tempo restante, não a hora absoluta, para evitar problemas de relógio entre máquinas; Java e Go propagam por padrão, C++ exige habilitar). Em REST, você implementa isso à mão com cabeçalhos e *timeouts* de cliente.

**4. Riscos de GraphQL que a resposta madura cita.** Como o cliente escolhe os campos, "número de requisições" deixa de ser medida de carga. A documentação oficial de segurança recomenda: limite de profundidade e de aliases, **análise de custo de consulta** com orçamento por cliente (limitando taxa pelo custo, não pela contagem), paginação, documentos confiáveis (*persisted queries*, lista de operações permitidas, indicada para clientes próprios e não para API pública), e não confiar em desligar introspecção como defesa. Também: carregar relações campo a campo cria o problema **N+1** nos resolvedores; a solução comum é agrupar e deduplicar buscas por requisição (padrão *DataLoader*).

**5. Arquitetura recomendada.**

```mermaid
flowchart LR
    M[App móvel] --> GQL[BFF GraphQL]
    W[Site web] --> GQL
    P[Parceiros e terceiros] --> REST[API pública REST/JSON]
    GQL -->|gRPC| S1[Serviço de pedidos]
    GQL -->|gRPC| S2[Serviço de catálogo]
    REST -->|gRPC| S1
    REST -->|gRPC| S3[Serviço de pagamentos]
    S1 -->|gRPC com prazo propagado| S3
```

Cada seta interna é gRPC com *deadline* herdado do cliente; a borda traduz formato, aplica autenticação, limite de taxa e (no GraphQL) limite de custo.

## Exemplo

Plataforma de entregas com app do cliente, painel web de operação, API para lojistas parceiros e 12 microsserviços.

- **API para lojistas (REST)**: `POST /v1/pedidos`, `GET /v1/pedidos/{id}`, com `Idempotency-Key` na criação, `ETag` e paginação por cursor. Escolha deliberada: terceiros precisam de algo simples, cacheável, com SDK em qualquer linguagem e fácil de depurar com `curl`.
- **Serviços internos (gRPC)**: `PedidoService.Criar`, `EntregaService.Rastrear` (*streaming* de servidor: posições do entregador chegando enquanto o pedido está ativo). Arquivo `.proto` num repositório de contratos com verificação de compatibilidade no CI. Cada chamada leva um prazo; se o app desiste em 3 s, os serviços a jusante cancelam o trabalho.
- **Tela "acompanhar pedido" (GraphQL no BFF)**: uma consulta traz pedido, itens, status da entrega e posição do entregador. No móvel, o cliente pede 6 campos; no painel web, 25. Sem GraphQL seriam 4 chamadas REST ou 2 endpoints sob medida, e o app móvel receberia campos que não usa.

Conta de latência para justificar o BFF: rede móvel com ~100 ms de ida e volta e 4 chamadas dependentes (pedido, itens, entrega, posição) dão ~400 ms só de rede; uma consulta agregada paga ~100 ms de rede mais a chamada interna entre serviços, que roda em datacenter (poucos milissegundos).

## Quando usar e quando evitar

- **REST**: use em API pública, integração com parceiros, CRUD de recursos, quando cache HTTP e simplicidade valem mais que eficiência de rede. Evite como transporte de chamadas internas de alto volume e baixa latência, ou de fluxo contínuo.
- **gRPC**: use entre serviços internos, em ambiente poliglota, com *streaming*, ou quando contrato forte e geração de código reduzem erro. Evite para navegador direto (exige gRPC-Web e proxy), para APIs públicas abertas a terceiros que não adotarão `.proto`, e onde depuração fácil com `curl` é requisito.
- **GraphQL**: use como camada de agregação quando há vários clientes com necessidades distintas e dados distribuídos em vários serviços. Evite quando a API é CRUD simples (o custo de operar o schema supera o ganho), quando o cache de CDN é crítico, ou sem time para gerir custo de consulta, autorização por campo e N+1.
- **Combine** em vez de escolher um só: é a regra, não a exceção.

## Pegadinhas

- **"gRPC é sempre mais rápido que REST."** Em geral as mensagens binárias são menores e o HTTP/2 multiplexa, mas o ganho depende do payload e da rede; meça antes de justificar a migração só por desempenho. O ganho certo é o contrato e o *streaming*.
- **"GraphQL elimina o problema de over-fetching, então elimina o de desempenho."** Só desloca: o servidor passa a executar consultas arbitrárias, e uma consulta aninhada pode custar muito mais que um endpoint REST fixo. Sem limites de profundidade, custo e taxa, o servidor fica exposto (documentação oficial de segurança do GraphQL).
- **GraphQL e cache HTTP**: como em geral tudo vai pelo mesmo endpoint, a camada de CDN e de proxy não distingue consultas; o cache fica no cliente, com identificadores de objeto, ou em consultas persistidas.
- **"GraphQL não precisa de versão" não significa "pode mudar à vontade".** Remover um campo ainda quebra clientes; a evolução é por adição e depreciação com medição de uso.
- **gRPC e navegadores**: o navegador não fala gRPC nativamente; a solução oficial é o gRPC-Web com um proxy (Envoy tem o filtro `grpc_web`), o que adiciona uma peça à arquitetura.
- **Sem prazo, não há resiliência**: no gRPC, esquecer o *deadline* deixa chamadas pendentes para sempre. Um serviço lento vira acúmulo de conexões e *threads* no chamador.
- **REST "de verdade" vs "JSON sobre HTTP"**: muita API chamada de REST é RPC sobre HTTP (`POST /resign`). Não é pecado, mas vale distinguir quando o entrevistador perguntar sobre recursos, verbos e semântica de cache.
- **Compatibilidade em protobuf**: nunca reutilize nem mude o número de um campo; remova com `reserved`. Trocar tipo ou número quebra clientes antigos silenciosamente.

## Follow-ups do entrevistador

- **Como você versiona cada um?** → REST: versão no caminho ou em cabeçalho para quebras, e campos apenas aditivos no dia a dia. gRPC: pacote com versão (`pedidos.v1`) e evolução aditiva por número de campo; verifique compatibilidade no CI. GraphQL: sem versão, depreque campos (`@deprecated`) e meça uso antes de removê-los.
- **Como protege uma API GraphQL pública?** → Limite de profundidade, de aliases e de operações por requisição, análise de custo com orçamento por cliente, paginação obrigatória, tempo máximo de execução e autorização por campo; para clientes próprios, documentos confiáveis (consultas persistidas).
- **Como resolve o N+1 do GraphQL?** → Agrupe e deduplique as buscas por requisição (padrão DataLoader): em vez de buscar o autor de cada post separadamente, junte os IDs e faça uma busca em lote.
- **Como o gRPC faz *streaming* e para que serve?** → Quatro modos: unário, servidor, cliente e bidirecional, sobre uma conexão HTTP/2 multiplexada. Serve para posições em tempo real, upload em partes, notificações e substituir *polling*.
- **Como fica a autenticação entre serviços?** → Em gRPC, metadados (cabeçalhos) carregam token e TLS mútuo protege o canal; em REST, tokens no cabeçalho `Authorization`. A escolha de identidade entre serviços é ortogonal ao estilo.
- **E se um parceiro exigir REST mas o seu núcleo é gRPC?** → Gateway que traduz REST/JSON para gRPC (o contrato `.proto` pode gerar a descrição REST), mantendo uma única fonte de verdade para o contrato.

## Ligações com o Atlas

- [Estilos de API e critérios de escolha](../../assuntos/apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha.md): a comparação por critérios que esta resposta resume.
- [APIs orientadas a recursos](../../assuntos/apis-e-contratos/03-apis-orientadas-a-recursos.md): recursos, verbos, cache e semântica HTTP em REST.
- [APIs RPC e linguagens de definição de interface](../../assuntos/apis-e-contratos/04-apis-rpc-e-linguagens-de-definicao-de-interface.md): gRPC, Protocol Buffers e contrato por IDL.
- [APIs de consulta em grafo](../../assuntos/apis-e-contratos/05-apis-de-consulta-em-grafo.md): GraphQL, N+1, custo de consulta e seus riscos.
- [Compatibilidade e evolução de schema](../../assuntos/apis-e-contratos/14-compatibilidade-e-evolucao-de-schema.md): como evoluir `.proto` e schemas sem quebrar clientes.
- [Versionamento de API](../../assuntos/apis-e-contratos/16-versionamento-de-api.md): quando e como versionar em cada estilo.
- [Antipadrões e critérios de escolha em APIs](../../assuntos/apis-e-contratos/25-antipadroes-e-criterios-de-escolha-em-apis.md): erros típicos ao escolher o estilo.
- [Timeouts e propagação de prazos](../../assuntos/resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md): como os *deadlines* do gRPC se encaixam numa política de prazos.

## Referências

**Blogs**
- gRPC, "gRPC-Web is Generally Available" — https://grpc.io/blog/grpc-web-ga/ — embasa: gRPC-Web com proxy (Envoy, NGINX) entre navegador e backend gRPC.

**Sites/guias de referência**
- Donne Martin, *System Design Primer* (repositório e guia de estudo), seção "Communication": RPC e REST — https://github.com/donnemartin/system-design-primer — embasa: REST expõe dados e desacopla, RPC expõe comportamentos e acopla; desvantagens do REST (idas e voltas, payload inchado) e do RPC.
- gRPC, "Core concepts, architecture and lifecycle" — https://grpc.io/docs/what-is-grpc/core-concepts/ — embasa: quatro tipos de método, *deadlines*, metadados e canais.
- gRPC, "Introduction to gRPC" — https://grpc.io/docs/what-is-grpc/introduction/ — embasa: Protocol Buffers como IDL e formato, geração de código em várias linguagens.
- gRPC, "Deadlines" — https://grpc.io/docs/guides/deadlines/ — embasa: sem prazo por padrão, propagação do tempo restante, `DEADLINE_EXCEEDED` e cancelamento no servidor.
- GraphQL, "Introduction to GraphQL" — https://graphql.org/learn/ — embasa: cliente pede exatamente os campos, schema fortemente tipado, validação antes da execução.
- GraphQL, "Best Practices" — https://graphql.org/learn/best-practices/ — embasa: evolução do schema sem versões, identificadores de objeto para cache, paginação padronizada.
- GraphQL, "Security" — https://graphql.org/learn/security/ — embasa: limites de profundidade e de aliases, análise de custo, limite de taxa por custo, documentos confiáveis, introspecção não é defesa.
