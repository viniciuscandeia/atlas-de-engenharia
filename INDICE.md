---
resumo: Base de conhecimento de técnicas de engenharia de sistemas, agnóstica a tecnologia, para agentes de IA que projetam e constroem sistemas.
quando_ler: antes de planejar, projetar, revisar ou evoluir qualquer sistema; use como porta de entrada para chegar ao assunto e ao tópico certos.
---
# Base de conhecimento: engenharia de sistemas

## Como usar

1. Identifique o assunto na tabela abaixo pela coluna "Leia quando".
2. Abra o `INDICE.md` do assunto: ele traz as regras-núcleo, o mapa de tópicos e a ordem de leitura por cenário.
3. Abra só os tópicos necessários. Cada tópico tem Conceitos, Regras (DEVE/DEVERIA/EVITAR), Decisões, Checklist, Antipadrões, Exemplo agnóstico e Referências.
4. Siga os links `relacionados` quando a decisão cruzar assuntos.

Os nomes de tecnologia aparecem apenas nas Referências. As regras valem para qualquer stack.

## Sequência para construir um sistema do zero

O roteiro completo, com o que sai pronto, o que adiar e o critério para avançar de cada fase, está em [construção do zero](assuntos/construcao-do-zero/INDICE.md). Em resumo:

1. **Entender:** problema e domínio; requisitos e atributos de qualidade com número; riscos e escopo mínimo.
2. **Decidir:** só o que é caro de reverter: estrutura e dono dos dados, isolamento, identificadores, dinheiro, tempo e contratos.
3. **Construir:** esqueleto ambulante em produção pelo pipeline; linha de base de segurança; primeira fatia vertical com testes.
4. **Operar:** prontidão para operar, lançamento em ondas e evolução guiada por medição.

As fases são focos sucessivos, não cascata: segurança, testes e operação começam nas primeiras e só se aprofundam depois.

## Assuntos

Legenda de status: ✅ pronto · ⏳ pendente

| # | Assunto | Leia quando | Status |
|---|---|---|---|
| 1 | [planejamento-e-requisitos](assuntos/planejamento-e-requisitos/INDICE.md) | for definir requisitos, atributos de qualidade, domínio ou MVP | ✅ |
| 2 | [arquitetura-e-estilos](assuntos/arquitetura-e-estilos/INDICE.md) | for escolher camadas, hexagonal, clean, MVC/MVP/MVVM, monolito ou microsserviços | ✅ |
| 3 | [design-de-codigo](assuntos/design-de-codigo/INDICE.md) | for estruturar código: SOLID, patterns, DDD tático, refatoração | ✅ |
| 4 | [banco-de-dados](assuntos/banco-de-dados/INDICE.md) | for modelar, indexar, otimizar, migrar, particionar ou replicar dados | ✅ |
| 5 | [escalabilidade-e-performance](assuntos/escalabilidade-e-performance/INDICE.md) | a carga crescer ou a latência importar | ✅ |
| 6 | [resiliencia-e-tolerancia-a-falhas](assuntos/resiliencia-e-tolerancia-a-falhas/INDICE.md) | o sistema chamar dependências ou precisar sobreviver a falhas | ✅ |
| 7 | [sistemas-distribuidos-e-consistencia](assuntos/sistemas-distribuidos-e-consistencia/INDICE.md) | houver estado em mais de um nó ou serviço | ✅ |
| 8 | [mensageria-e-processamento-assincrono](assuntos/mensageria-e-processamento-assincrono/INDICE.md) | houver filas, eventos, jobs ou pipelines | ✅ |
| 9 | [apis-e-contratos](assuntos/apis-e-contratos/INDICE.md) | expuser ou consumir APIs, webhooks, SDKs | ✅ |
| 10 | [seguranca-por-design](assuntos/seguranca-por-design/INDICE.md) | sempre: threat modeling, segredos, criptografia, OWASP, privacidade | ✅ |
| 11 | [testes-e-qualidade](assuntos/testes-e-qualidade/INDICE.md) | for definir estratégia de testes e revisão | ✅ |
| 12 | [observabilidade-e-operacao](assuntos/observabilidade-e-operacao/INDICE.md) | o sistema for para produção | ✅ |
| 13 | [entrega-continua](assuntos/entrega-continua/INDICE.md) | for configurar pipeline, deploy, rollback | ✅ |
| 14 | [tempo-dinheiro-e-identificadores](assuntos/tempo-dinheiro-e-identificadores/INDICE.md) | lidar com datas, valores monetários ou IDs | ✅ |
| 15 | [concorrencia-e-estado](assuntos/concorrencia-e-estado/INDICE.md) | houver acesso concorrente ou ciclo de vida de entidades | ✅ |
| 16 | [erros-e-validacao](assuntos/erros-e-validacao/INDICE.md) | for tratar erros e validar entradas | ✅ |
| 17 | [ciclo-de-vida-dos-dados](assuntos/ciclo-de-vida-dos-dados/INDICE.md) | houver retenção, auditoria, backup ou dados pessoais | ✅ |
| 18 | [decisoes-e-documentacao](assuntos/decisoes-e-documentacao/INDICE.md) | tomar decisão arquitetural ou gerir débito técnico | ✅ |
| 19 | [arquitetura-de-clientes](assuntos/arquitetura-de-clientes/INDICE.md) | construir front-end web ou mobile | ✅ |
| 20 | [custo-e-eficiencia](assuntos/custo-e-eficiencia/INDICE.md) | custo for restrição ou critério | ✅ |
| 21 | [sociotecnico](assuntos/sociotecnico/INDICE.md) | definir times, ownership, experiência do desenvolvedor | ✅ |
| 22 | [multi-tenancy](assuntos/multi-tenancy/INDICE.md) | atender múltiplos clientes na mesma instalação | ✅ |
| 23 | [componentes-comuns-de-produto](assuntos/componentes-comuns-de-produto/INDICE.md) | precisar de busca, arquivos, notificações, feed, import/export, relatórios | ✅ |
| 24 | [ia-como-componente](assuntos/ia-como-componente/INDICE.md) | usar LLM ou ML dentro do sistema | ✅ |
| 25 | [integracao-e-legado](assuntos/integracao-e-legado/INDICE.md) | integrar com sistemas legados ou terceiros | ✅ |
| 26 | [infraestrutura-e-runtime](assuntos/infraestrutura-e-runtime/INDICE.md) | definir ambientes, configuração, rede, IaC | ✅ |
| 27 | [produto-ux-e-processo](assuntos/produto-ux-e-processo/INDICE.md) | ligar descoberta de produto e processo às decisões técnicas | ✅ |
| 28 | [dominios-especializados](assuntos/dominios-especializados/INDICE.md) | construir sistema de tempo real, embarcado/IoT ou jogo | ✅ |
| 29 | [identidade-e-acesso](assuntos/identidade-e-acesso/INDICE.md) | houver login, sessões, permissões ou identidade entre serviços | ✅ |
| 30 | [engenharia-de-dados-e-analitica](assuntos/engenharia-de-dados-e-analitica/INDICE.md) | houver ETL, pipelines, streams, warehouse ou qualidade de dados | ✅ |
| 31 | [geoespacial-e-localizacao](assuntos/geoespacial-e-localizacao/INDICE.md) | houver coordenadas, mapas, proximidade, geocodificação, rotas ou rastreamento | ✅ |
| 32 | [construcao-do-zero](assuntos/construcao-do-zero/INDICE.md) | for começar um sistema novo e precisar saber o que fazer primeiro, o que adiar e quando avançar | ✅ |

## Entrevistas

[`entrevistas/INDICE.md`](entrevistas/INDICE.md): 85 perguntas reais de entrevista técnica (30 de system design, 20 de incidentes, 15 de orientação a objetos e 20 conceituais), cada uma com a solução recomendada e links para os tópicos deste atlas, mais 60 casos reais de empresas que resolveram problemas de forma criativa (contador de likes do Instagram, Snowflake do Twitter, outage da Meta em 2021 e outros). Diferente dos tópicos, as respostas citam produtos no corpo do texto.

## Problemas clássicos: o que ler

Atalho para pedidos recorrentes de design. Não substitui os assuntos: aponta os tópicos que decidem o problema. Comece sempre por [arquitetura mínima viável](assuntos/planejamento-e-requisitos/16-arquitetura-minima-viavel.md) e pelos [atributos de qualidade](assuntos/planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade.md).

| Problema | Tópicos que decidem |
|---|---|
| Encurtador de URL | [identificadores](assuntos/tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores.md) · [cache HTTP](assuntos/escalabilidade-e-performance/21-cache-http.md) · [camadas de cache](assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md) · [réplicas de leitura](assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md) · [rate limiting como proteção](assuntos/resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao.md) |
| Feed ou timeline | [CQRS](assuntos/arquitetura-e-estilos/15-cqrs.md) · [padrões de leitura e escrita em cache](assuntos/escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache.md) · [stampede](assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md) · [paginação](assuntos/apis-e-contratos/09-paginacao.md) · [sharding](assuntos/banco-de-dados/18-sharding.md) · [feed e timeline](assuntos/componentes-comuns-de-produto/30-feed-e-timeline.md) |
| Chat e mensagens em tempo real | [comunicação em tempo real com o cliente](assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md) · [ordenação de eventos](assuntos/sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao.md) · [particionamento e ordem](assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md) · [consumidores idempotentes](assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md) · [sincronização offline](assuntos/sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first.md) |
| Notificações | [arquitetura de notificações](assuntos/componentes-comuns-de-produto/10-arquitetura-de-notificacoes.md) · [push, SMS e in-app](assuntos/componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app.md) · [preferências e consentimento](assuntos/componentes-comuns-de-produto/11-preferencias-e-consentimento-de-notificacoes.md) · [outbox](assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md) |
| Coleta de páginas ou dados de terceiros (crawler) | [ingestão de dados](assuntos/engenharia-de-dados-e-analitica/02-ingestao-de-dados.md) · [polling e sincronização incremental](assuntos/integracao-e-legado/10-polling-e-sincronizacao-incremental.md) · [algoritmos de rate limiting](assuntos/resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting.md) · [SSRF e controle de saída](assuntos/seguranca-por-design/06-ssrf-e-controle-de-saida.md) · [consumidores idempotentes](assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md) |
| Busca por proximidade (o que há perto) | [busca geoespacial e proximidade](assuntos/componentes-comuns-de-produto/31-busca-geoespacial-e-proximidade.md) · [índices](assuntos/banco-de-dados/09-indices.md) · [sharding](assuntos/banco-de-dados/18-sharding.md) · [hash consistente](assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md) |
| Ranking, contagem e top-K | [redução de trabalho no caminho da requisição](assuntos/escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao.md) · [cache distribuído](assuntos/escalabilidade-e-performance/20-cache-distribuido.md) · [CQRS](assuntos/arquitetura-e-estilos/15-cqrs.md) |
| Rate limiter | [algoritmos de rate limiting](assuntos/resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting.md) · [rate limiting como proteção](assuntos/resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao.md) · [contrato de rate limiting e quotas](assuntos/apis-e-contratos/18-contrato-de-rate-limiting-e-quotas.md) · [load shedding](assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md) |
| Upload e entrega de arquivos | [upload direto e retomável](assuntos/componentes-comuns-de-produto/03-upload-direto-e-retomavel.md) · [processamento pós-upload](assuntos/componentes-comuns-de-produto/04-processamento-pos-upload.md) · [segurança de uploads](assuntos/seguranca-por-design/07-seguranca-de-uploads.md) · [CDN](assuntos/escalabilidade-e-performance/22-cdn.md) |
| Pagamentos e saldo | [razão contábil de partidas dobradas](assuntos/componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas.md) · [idempotency keys](assuntos/apis-e-contratos/12-idempotency-keys.md) · [precisão decimal](assuntos/tempo-dinheiro-e-identificadores/06-representacao-numerica-e-precisao-decimal.md) · [coleta de pagamentos](assuntos/componentes-comuns-de-produto/22-coleta-de-pagamentos-e-inadimplencia.md) · [webhooks de terceiros](assuntos/integracao-e-legado/09-consumo-de-webhooks-de-terceiros.md) |

## Leis e princípios nomeados

Cada lei aponta o tópico onde ela é explicada e aplicada. Lei é heurística com fonte, não verdade universal: o tópico diz o limite de cada uma.

| Lei ou princípio | Em uma linha | Onde |
|---|---|---|
| Lei de Gall | Sistema complexo que funciona evoluiu de um simples que funcionava | [arquitetura mínima viável](assuntos/planejamento-e-requisitos/16-arquitetura-minima-viavel.md) |
| Lei de Hofstadter e regra noventa-noventa | Sempre leva mais tempo do que se espera; os últimos 10% custam outros 90% | [estimativa](assuntos/planejamento-e-requisitos/17-estimativa.md) |
| Leis de Lehman | Sistema em uso muda continuamente e ganha complexidade se ninguém trabalhar contra | [arquitetura evolutiva](assuntos/decisoes-e-documentacao/08-arquitetura-evolutiva.md) |
| Lei da trivialidade (bikeshedding) | A discussão gasta tempo no inverso da importância do item | [processo de decisão](assuntos/decisoes-e-documentacao/02-processo-de-decisao-e-governanca-de-arquitetura.md) |
| Efeito Lindy | Maturidade de uma tecnologia é indício, não prova, de que ela vai durar | [avaliação de tecnologia](assuntos/decisoes-e-documentacao/13-avaliacao-e-selecao-de-tecnologia.md) |
| Lei de Conway | O sistema reproduz a estrutura de comunicação de quem o constrói | [lei de Conway](assuntos/sociotecnico/02-lei-de-conway.md) |
| Lei de Brooks | Pôr gente em projeto atrasado tende a atrasá-lo mais | [evolução da estrutura de times](assuntos/sociotecnico/09-evolucao-da-estrutura-de-times.md) |
| Números de Dunbar | Confiança entre pessoas tem limite de tamanho de grupo | [carga cognitiva de times](assuntos/sociotecnico/04-carga-cognitiva-de-times.md) |
| Fator ônibus | Quantas pessoas precisam sair para o conhecimento se perder | [distribuição de conhecimento](assuntos/sociotecnico/17-distribuicao-de-conhecimento-em-times.md) |
| Leis de Goodhart e de Campbell | Métrica que vira meta deixa de medir | [cultura de engenharia](assuntos/sociotecnico/11-cultura-de-engenharia-e-seguranca-psicologica.md) · [métricas de produto](assuntos/produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas.md) |
| Lei de Twyman | Resultado de experimento bom demais costuma ser erro | [validade de experimentos](assuntos/produto-ux-e-processo/17-validade-e-armadilhas-de-experimentos.md) |
| Lei de Miller (7±2), corrigida por Cowan | Limite de memória imediata; não serve para limitar menu a 7 itens | [testes de usabilidade](assuntos/produto-ux-e-processo/06-testes-de-usabilidade-e-avaliacao-de-interface.md) |
| Lei de Fitts | Alvo longe e pequeno custa mais tempo para acertar | [acessibilidade](assuntos/arquitetura-de-clientes/19-acessibilidade.md) |
| Lei de Tesler | Complexidade inerente não some: muda de lugar, e alguém paga | [abstração e simplicidade](assuntos/design-de-codigo/04-abstracao-duplicacao-e-simplicidade.md) · [fronteira cliente e back-end](assuntos/arquitetura-de-clientes/12-fronteira-entre-cliente-e-back-end.md) |
| Lei de Kernighan | Depurar é mais difícil que escrever, então código engenhoso demais não se depura | [legibilidade](assuntos/design-de-codigo/03-legibilidade-nomes-e-funcoes.md) |
| Cerca de Chesterton | Antes de remover uma restrição, descubra por que ela existe | [descomissionamento](assuntos/entrega-continua/16-descomissionamento-de-sistemas.md) · [quando refatorar](assuntos/design-de-codigo/23-refatoracao/02-quando-refatorar-e-quando-nao.md) |
| Lei de Demeter | Fale só com vizinhos diretos | [fundamentos de OO](assuntos/design-de-codigo/05-fundamentos-de-orientacao-a-objetos.md) |
| Lei de Hyrum | Com usuários suficientes, todo comportamento observável vira contrato | [interfaces de módulos e bibliotecas](assuntos/design-de-codigo/21-design-de-interfaces-de-modulos-e-bibliotecas.md) · [evolução de schema](assuntos/apis-e-contratos/14-compatibilidade-e-evolucao-de-schema.md) |
| Princípio da robustez (Postel) | Conservador no que envia, liberal no que aceita, com limites | [rigor e tolerância de entrada](assuntos/erros-e-validacao/14-rigor-tolerancia-e-normalizacao-de-entrada.md) |
| Leis de Amdahl e de Gustafson, USL | A parte serial e a coerência limitam o ganho com mais recursos | [leis de escalabilidade](assuntos/escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas.md) |
| Lei de Little e fórmula de Kingman | Itens no sistema = taxa × tempo; a fila explode perto da saturação | [teoria de filas](assuntos/escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas.md) · [limite de WIP](assuntos/produto-ux-e-processo/21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md) |
| Otimização prematura (Knuth) | Otimize só o trecho crítico medido | [fundamentos de desempenho](assuntos/escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade.md) |
| Lei de Wirth | Software fica lento mais rápido do que o hardware acelera | [eficiência de processamento e memória](assuntos/escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria.md) |
| Cauda em escala (Tail at Scale) e omissão coordenada | Em fan-out a cauda domina; carga em laço fechado esconde a espera | [latência e cauda](assuntos/escalabilidade-e-performance/02-latencia-percentis-e-cauda.md) |
| Limiar de Doherty | Os ~400 ms são citados com frequência, mas a fonte primária não foi verificada | [orçamento de latência](assuntos/escalabilidade-e-performance/07-orcamento-de-latencia.md) |
| Paradoxo de Jevons | Baixar o custo unitário pode aumentar o gasto total | [retorno da otimização](assuntos/custo-e-eficiencia/11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md) |
| Falácias da computação distribuída, FLP, Dois Generais | A rede não é confiável e consenso tem limites teóricos | [modelos de sistema e limites](assuntos/sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos.md) |
| Primeira lei de Fowler | Não distribua objetos: chamada remota pede interface de granularidade grossa | [modelos de sistema e limites](assuntos/sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos.md) |
| CAP e PACELC | Sob partição, escolha entre consistência e disponibilidade; sem partição, entre latência e consistência | [CAP e PACELC](assuntos/sistemas-distribuidos-e-consistencia/05-cap-e-pacelc.md) |
| Argumento fim a fim | Garantia completa só existe com conhecimento nas pontas | [ilusão do exactly-once](assuntos/sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md) |
| Princípios de Saltzer e Schroeder | Oito princípios de projeto de proteção | [princípios de design seguro](assuntos/seguranca-por-design/01-principios-de-design-seguro.md) |
| Princípio de Kerckhoffs e máxima de Shannon | Segurança não pode depender do sigilo do sistema, só da chave | [princípios de design seguro](assuntos/seguranca-por-design/01-principios-de-design-seguro.md) |
| Lei de Schneier | Quem cria um algoritmo não consegue avaliar sozinho se ele é seguro | [criptografia aplicada](assuntos/seguranca-por-design/08-criptografia-aplicada.md) |
| Paradoxo do pesticida | Testes repetidos param de achar defeitos novos | [fundamentos de testes](assuntos/testes-e-qualidade/01-fundamentos-de-testes-e-qualidade.md) |
| Regra do escoteiro | Deixe o código um pouco melhor do que encontrou | [code smells](assuntos/design-de-codigo/22-code-smells.md) |

## Bastidores
`_pesquisa/` guarda a lista de assuntos e fronteiras (`assuntos.json`), o modelo de tópico, os tópicos definidos por assunto e o registro de todas as fontes abertas. O agente consumidor não precisa ler essa pasta.
