---
assunto: "apis-e-contratos"
resumo: "Como projetar, descrever, evoluir, operar e governar contratos de API (recursos, RPC, consulta em grafo, eventos, webhooks, SDK e CLI) sem quebrar consumidores."
quando_ler: "Ao criar ou alterar qualquer interface consumida por outro código (API, evento, webhook, SDK, CLI), ao decidir estilo de API, ao evoluir, versionar ou desligar um contrato, ou ao revisar uma API antes de publicar."
---

# Apis e contratos: índice

Este índice orienta agentes de IA. Leia as regras-núcleo primeiro, depois abra só os tópicos que o cenário exigir. Cada tópico traz as 7 seções do modelo, com regras numeradas, decisões, antipadrões e exemplo agnóstico.

## Regras-núcleo

1. DEVE tratar como contrato tudo que o consumidor consegue observar, não só o documentado, e declarar o que é garantido e o que não é. Porque, pela lei de Hyrum, algum consumidor passa a depender de qualquer comportamento observável. Ver [01](01-fundamentos-de-design-de-api-e-contrato.md).
2. DEVE manter uma fonte única do contrato, versionada e revisada como código, e verificar em CI que a implementação concorda com ela. Porque fonte única sozinha não garante respostas conformes. Ver [06](06-descricao-formal-de-contratos.md).
3. DEVE escolher o estilo de API pelas forças do problema (consumidor, controle sobre o cliente, latência, cache, ritmo de evolução) e registrar as alternativas descartadas. Porque o estilo errado custa caro depois da publicação. Ver [02](02-estilos-de-api-e-criterios-de-escolha.md).
4. DEVE modelar recursos pelo domínio do consumidor, nunca pelas tabelas ou classes internas, e usar a semântica correta dos métodos e códigos de status (GET seguro, PUT e DELETE idempotentes, nunca sucesso com falha no corpo, salvo resposta de vários resultados declarada no contrato, como lote parcial ou consulta em grafo). Porque o espelho do banco vaza a implementação e prende o contrato a ela. Ver [03](03-apis-orientadas-a-recursos.md) e [25](25-antipadroes-e-criterios-de-escolha-em-apis.md).
5. DEVE paginar toda coleção que cresce desde a primeira versão, com tamanho padrão e máximo, ordenação total com desempate único e cursor opaco. Porque adicionar paginação depois é mudança incompatível. Ver [09](09-paginacao.md).
6. DEVE usar um único formato de erro, com código estável legível por máquina separado da mensagem humana, status coerente e identificador de ocorrência. Porque o cliente só pode ramificar com segurança sobre código estruturado. Ver [10](10-formato-de-erro.md).
7. DEVE tornar seguras as escritas repetíveis: chave de idempotência com reserva por inserção condicional, impressão digital da requisição e gravação de fase condicional ao dono, e validador de versão com comparação e gravação atômicas. Porque retentativas e escritas simultâneas são normais em rede. Ver [12](12-idempotency-keys.md) e [11](11-contrato-de-escrita-e-concorrencia.md).
8. DEVE tornar assíncrona a operação lenta ou de tempo imprevisível (aceite, recurso de operação com estados fechados, resultado e erro finais, retenção publicada). Porque conexões longas e prazos estourados quebram clientes. Ver [13](13-operacoes-de-longa-duracao.md).
9. DEVE evoluir só por mudança aditiva, classificar cada mudança por papel (entrada, saída, ambos) e detectar quebra automaticamente no pipeline. Porque remover, renomear, mudar tipo ou semântica quebra consumidores que você não vê. Ver [14](14-compatibilidade-e-evolucao-de-schema.md).
10. DEVE exigir do consumidor leitura tolerante (ignorar campos desconhecidos, valor desconhecido de enumeração com padrão seguro) e manter enumerações de saída abertas. Porque sem isso toda adição vira quebra. Ver [07](07-convencoes-de-representacao-de-dados.md) e [14](14-compatibilidade-e-evolucao-de-schema.md).
11. DEVE declarar a política de versionamento antes da primeira versão, preferir mudança compatível a versão nova e manter poucas versões vivas, com data de fim e telemetria por versão e consumidor. Porque versões sem prazo viram custo permanente. Ver [16](16-versionamento-de-api.md).
12. DEVE desligar por etapas: política publicada, sinalização na especificação e em cabeçalhos, medição de uso por consumidor, aviso direto, brownouts e bloqueio reversível. Porque desligar sem medir uso derruba quem não foi avisado. Ver [17](17-deprecacao-e-sunset.md).
13. DEVE tratar evento consumido fora do limite de propriedade como contrato público, com dono, envelope padronizado, schema versionado e compatibilidade verificada. Porque mensagens retidas e consumidores desconhecidos exigem compatibilidade transitiva. Ver [15](15-schema-de-eventos-como-contrato.md).
14. DEVE prometer em webhook e em tempo real entrega ao menos uma vez, sem ordem global, com identificador estável que o receptor guarda por todo o prazo de reentrega, cursor de retomada, assinatura dos bytes exatos e conexão só a endereço de unicast global. Porque exatamente uma vez no fio não existe. Ver [19](19-webhooks-de-saida.md) e [20](20-comunicacao-em-tempo-real-com-o-cliente.md).
15. DEVE documentar limites de taxa e quota por identidade, unidade e janela, responder o excesso com 429 e Retry-After, e tratar mudança de limite como mudança de contrato. Porque limite oculto é falha surpresa para o cliente. Ver [18](18-contrato-de-rate-limiting-e-quotas.md).
16. EVITAR filtro, ordenação e expansão sem lista branca declarada, e nunca ignorar em silêncio parâmetro não suportado. Porque o servidor fica sem proteção de custo e o cliente sem aviso. Ver [08](08-filtragem-ordenacao-e-projecao.md).
17. DEVERIA calibrar o rigor ao público (mesmo time, interno, parceiro, público) e dar revisão de design e dono nomeado a cada API. Porque o custo de erro cresce com o número de consumidores. Ver [24](24-governanca-e-ciclo-de-vida-de-apis.md) e [01](01-fundamentos-de-design-de-api-e-contrato.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de design de API e contrato](01-fundamentos-de-design-de-api-e-contrato.md) | Contrato explícito e implícito, lei de Hyrum, custo de mudança por público, contrato primeiro. | Ao começar qualquer API ou revisar uma. |
| 02 | [Estilos de API e critérios de escolha](02-estilos-de-api-e-criterios-de-escolha.md) | Recursos, RPC, consulta em grafo e eventos comparados por forças. | Ao escolher ou combinar estilos. |
| 03 | [APIs orientadas a recursos](03-apis-orientadas-a-recursos.md) | Modelagem de recursos, métodos, status, ações fora do CRUD, hipermídia. | Ao desenhar API de recursos sobre HTTP. |
| 04 | [APIs RPC e linguagens de definição de interface](04-apis-rpc-e-linguagens-de-definicao-de-interface.md) | IDL, stubs, erros, prazos, cancelamento, streaming. | Ao expor ou consumir RPC entre serviços. |
| 05 | [APIs de consulta em grafo](05-apis-de-consulta-em-grafo.md) | Schema, nulabilidade, conexões, limites de custo, evolução sem versões. | Ao adotar ou revisar consulta em grafo. |
| 06 | [Descrição formal de contratos](06-descricao-formal-de-contratos.md) | Fonte única, design-first, lint, derivação de artefatos, limites do formato. | Ao definir como o contrato é escrito e verificado. |
| 07 | [Convenções de representação de dados](07-convencoes-de-representacao-de-dados.md) | Nomes, ausente e nulo, enumerações, números, datas, dinheiro, ids, envelope. | Ao fixar convenções no dia 1 ou padronizar campos. |
| 08 | [Filtragem, ordenação e projeção](08-filtragem-ordenacao-e-projecao.md) | Filtros, ordenação com desempate, busca, campos, expansão, limites. | Ao permitir consulta flexível sobre coleções. |
| 09 | [Paginação](09-paginacao.md) | Quatro técnicas, cursor opaco, ordenação total, contagem, expiração. | Ao expor qualquer lista que cresce. |
| 10 | [Formato de erro](10-formato-de-erro.md) | Envelope único, catálogo de códigos, validação, retentabilidade, correlação. | Ao definir ou mudar respostas de erro. |
| 11 | [Contrato de escrita e concorrência](11-contrato-de-escrita-e-concorrencia.md) | Atualização parcial, máscara de campos, validadores, lotes, remoção lógica. | Ao desenhar atualização, upsert, lote ou escrita concorrente. |
| 12 | [Idempotency keys](12-idempotency-keys.md) | Chave do cliente, escopo, reprodução, lease, retenção, efeitos externos. | Ao tornar escrita segura para retentativa. |
| 13 | [Operações de longa duração](13-operacoes-de-longa-duracao.md) | Aceite, recurso de operação, consulta, cancelamento, retenção. | Ao expor operação lenta ou imprevisível. |
| 14 | [Compatibilidade e evolução de schema](14-compatibilidade-e-evolucao-de-schema.md) | Direções de compatibilidade, leitor tolerante, binários, expandir e contrair. | Antes de qualquer mudança em contrato publicado. |
| 15 | [Schema de eventos como contrato](15-schema-de-eventos-como-contrato.md) | Payload, envelope, registro de schemas, compatibilidade com mensagens retidas. | Ao publicar ou consumir eventos entre equipes. |
| 16 | [Versionamento de API](16-versionamento-de-api.md) | Locais, esquemas, fixação por conta, política de versão padrão. | Ao decidir se e como versionar. |
| 17 | [Deprecação e sunset](17-deprecacao-e-sunset.md) | Política, cabeçalhos, medição, brownouts, desligamento reversível. | Ao aposentar API, versão ou campo. |
| 18 | [Rate limiting e quotas](18-contrato-de-rate-limiting-e-quotas.md) | 429, cabeçalhos, limites por identidade e operação, planos, mudança. | Ao proteger a API e declarar limites ao cliente. |
| 19 | [Webhooks de saída](19-webhooks-de-saida.md) | Garantias, assinatura, retentativas, isolamento, SSRF, reenvio. | Ao notificar sistemas externos por chamada HTTP. |
| 20 | [Comunicação em tempo real com o cliente](20-comunicacao-em-tempo-real-com-o-cliente.md) | Transportes, batimento, reconexão, retomada por cursor, fan-out. | Ao empurrar dados ao cliente em tempo real. |
| 21 | [Design de SDK](21-design-de-sdk.md) | Geração, idiomaticidade, retentativas, erros tipados, suporte. | Ao oferecer biblioteca cliente. |
| 22 | [Design de CLI](22-design-de-cli.md) | Gramática, stdout e stderr, saída estável, códigos de saída, configuração. | Ao criar ferramenta de linha de comando. |
| 23 | [Documentação e experiência do desenvolvedor](23-documentacao-e-experiencia-do-desenvolvedor.md) | Tipos de documentação, sincronia com o contrato, ambiente de testes, métricas. | Ao documentar ou medir a adoção de uma API. |
| 24 | [Governança e ciclo de vida de APIs](24-governanca-e-ciclo-de-vida-de-apis.md) | Guia de estilo executável, catálogo, estágios, revisão de design, métricas. | Ao padronizar APIs em várias equipes. |
| 25 | [Antipadrões e critérios de escolha em APIs](25-antipadroes-e-criterios-de-escolha-em-apis.md) | Erros mais caros pós-publicação, calibração por consumidor, prontidão. | Como checklist de revisão antes de publicar. |

## Ordem de leitura sugerida

- Sistema novo com API própria: 01, 02, 03 (ou 04, 05 conforme o estilo), 06, 07, 10, 09, 12, 14, 16, 25.
- Revisão de API antes de publicar: 25, 01, 10, 09, 14, 18, 24.
- Mudança em contrato já publicado: 14, 16, 17, 15 (se for evento), 24.
- Desligar API, versão ou campo: 17, 16, 14, 24.
- Crescimento de volume ou consumidores externos: 09, 08, 18, 12, 13, 24, 23.
- Falhas e retentativas duplicando efeitos: 12, 11, 10, 13.
- Integração por eventos e notificações: 15, 19, 20, 12, 14.
- Oferecer SDK, CLI ou portal para desenvolvedores: 21, 22, 23, 06, 16.
- Escolher entre estilos de API: 02, depois 03, 04 ou 05 conforme o resultado.
- Padronizar APIs entre equipes: 24, 06, 07, 10, 16.

## Bibliografia essencial

Livros e guias mais citados entre os tópicos. Os livros marcados como não abertos nos tópicos foram citados por conhecimento consolidado.

- Geewax, J. J. API Design Patterns. Manning. https://www.manning.com/books/api-design-patterns
- Zimmermann, O. et al. Patterns for API Design. Catálogo dos autores. https://microservice-api-patterns.org/
- Lauret, A. The Design of Web APIs. Manning. https://www.manning.com/books/the-design-of-web-apis-second-edition
- Kleppmann, M. Designing Data-Intensive Applications, cap. 4 (codificação e evolução) e cap. 11 (fluxos). O'Reilly.
- Winters, T. et al. Software Engineering at Google, caps. 8, 15 e 21. https://abseil.io/resources/swe-book/
- Bloch, J. How to Design a Good API and Why it Matters. https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/32713.pdf
- Google. API Improvement Proposals (AIPs). https://google.aip.dev/ e guia de design https://docs.cloud.google.com/apis/design
- Zalando. RESTful API Guidelines. https://opensource.zalando.com/restful-api-guidelines/
- Microsoft. REST API Guidelines (Azure). https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md
- Fielding, R. Architectural Styles and the Design of Network-based Software Architectures, cap. 5. https://roy.gbiv.com/pubs/dissertation/rest_arch_style.htm
- IETF. RFC 9110 (semântica HTTP). https://www.rfc-editor.org/rfc/rfc9110.html
- IETF. RFC 10008 (método QUERY). https://www.rfc-editor.org/rfc/rfc10008.html
- IETF. RFC 9457 (detalhes de problema). https://www.rfc-editor.org/rfc/rfc9457.html
- IETF. RFC 8594 (Sunset) e RFC 9745 (Deprecation). https://www.rfc-editor.org/rfc/rfc8594 e https://www.rfc-editor.org/rfc/rfc9745
- IETF. Rascunhos Idempotency-Key e RateLimit headers. https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ e https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/
- Wright, H. Lei de Hyrum. https://www.hyrumslaw.com/
- Fowler, M. Tolerant Reader. https://martinfowler.com/bliki/TolerantReader.html
- Fowler, M. Richardson Maturity Model. https://martinfowler.com/articles/richardsonMaturityModel.html
- Leach, B. Implementing Stripe-like Idempotency Keys. https://brandur.org/idempotency-keys
- Stripe. API versioning. https://stripe.com/blog/api-versioning
- Especificações: OpenAPI https://spec.openapis.org/oas/latest.html, AsyncAPI https://www.asyncapi.com/docs/reference/specification/latest, JSON Schema https://json-schema.org/draft/2020-12/json-schema-validation, CloudEvents https://github.com/cloudevents/spec/blob/ce@v1.0.2/cloudevents/spec.md, Standard Webhooks https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md
- Consulta em grafo: especificação https://spec.graphql.org/September2026/ e conexões https://relay.dev/graphql/connections.htm
- RPC e schema binário: https://grpc.io/docs/what-is-grpc/core-concepts/ e https://protobuf.dev/best-practices/dos-donts/
- Documentação: Diátaxis https://diataxis.fr/
- Fontes brutas completas: [_pesquisa/fontes/apis-e-contratos.md](../../_pesquisa/fontes/apis-e-contratos.md)
