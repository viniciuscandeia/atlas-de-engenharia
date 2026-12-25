# Fontes abertas: observabilidade-e-operacao

Registro bruto das URLs abertas na pesquisa, sem duplicatas, agrupadas por tipo. Em cada entrada: tópicos que usaram a fonte e o que ela embasa em cada um. Fontes bloqueadas ou não abertas (por exemplo capítulos de livros da editora com acesso negado) não constam aqui; ver as seções Referências dos tópicos.

## Livros (43)

- https://sre.google/sre-book/monitoring-distributed-systems/
  - Tópicos: 01, 02, 04, 05, 09, 13, 15, 25
  - Embasa: 01: monitoramento, caixa-preta e caixa-branca, sintoma versus causa, sinais de ouro, critérios de acionamento, histogramas, resolução, simplicidade; 02: quatro sinais de ouro, remover coleta não usada; 04: média esconde cauda, faixas geométricas de histograma, resolução de coleta; 05: sinais dourados, sintoma versus causa, cauda de latência, simplicidade; 09: simplicidade do alerta, resolução proporcional, histogramas; 13: perguntas para regras de página, revisão de longo prazo; 15: caixa-preta contra caixa-branca, sintomas, frequência de sondagem; 25: alerta acionável, ruído versus sinal, monitoramento enxuto

- https://sre.google/workbook/monitoring/
  - Tópicos: 05, 10, 15, 16
  - Embasa: 05: instrumentação de mudanças e dependências, filas e pipelines, consistência entre serviços, SLI na página inicial, saturação; 10: SLI na página inicial, mudanças pretendidas, dependências, saturação; 15: consulta sem conteúdo sobre sondas (contexto de dependências); 16: métricas por dependência, instrumentação única do cliente, saturação e espera em fila

- https://www.brendangregg.com/usemethod.html
  - Tópicos: 05, 20
  - Embasa: 05: método USE, utilização, saturação e erros, limites do método; 20: método USE

- https://www.infoq.com/articles/practical-monitoring-mike-julian
  - Tópicos: 05
  - Embasa: 05: Practical Monitoring: perspectiva do usuário e métricas de negócio (entrevista com o autor)

- https://www.microsoft.com/en-us/research/publication/distributed-tracing-in-practice/
  - Tópicos: 06
  - Embasa: 06: escopo de Distributed Tracing in Practice (só resumo)

- https://books.google.com.br/books?id=1ia_wQEACAAJ&redir_esc=y
  - Tópicos: 07
  - Embasa: 07: Mastering Distributed Tracing (Shkuro): só descrição; capítulos 3 e 4 por conhecimento consolidado

- https://books.google.com.br/books?id=J5_jzQEACAAJ&redir_esc=y
  - Tópicos: 09
  - Embasa: 09: Observability Engineering (pipelines): só descrição; não aberto

- https://www.uxmatters.com/mt/archives/2007/04/book-review-information-dashboard-design.php
  - Tópicos: 10
  - Embasa: 10: resenha de Information Dashboard Design (Few)

- https://www.thedataschool.de/anh-vu/are-you-making-these-13-dashboard-design-mistakes/
  - Tópicos: 10
  - Embasa: 10: treze erros de Few, parte 1

- https://www.thedataschool.de/anh-vu/are-you-making-these-13-dashboard-design-mistakes-part-2/
  - Tópicos: 10
  - Embasa: 10: treze erros de Few, parte 2 (base zero, decoração, cor)

- https://sre.google/workbook/implementing-slos/
  - Tópicos: 11
  - Embasa: 11: SLI bons/válidos, menu por tipo de sistema, jornadas, pontos de medição, janelas, revisão, política, documentação, dono

- https://sre.google/sre-book/service-level-objectives/
  - Tópicos: 11
  - Embasa: 11: definição de SLI/SLO/SLA, agregação, percentis, poucos indicadores, margem interna versus pública

- https://sre.google/sre-book/embracing-risk/
  - Tópicos: 12
  - Embasa: 12: por que não 100%, custo por nove, error budget, tolerância ao risco

- https://sre.google/workbook/slo-engineering-case-studies/
  - Tópicos: 12
  - Embasa: 12: SLO por classe, ciclo de revisão, adoção em escala

- https://sre.google/workbook/error-budget-policy/
  - Tópicos: 12
  - Embasa: 12: estrutura da política e limiares de 20%

- https://sre.google/sre-book/practical-alerting/
  - Tópicos: 13
  - Embasa: 13: duração mínima, dados ausentes, roteamento por severidade, agrupamento, deduplicação e inibição

- https://sre.google/workbook/alerting-on-slos/
  - Tópicos: 14, 15
  - Embasa: 14: fórmulas, seis abordagens, parâmetros, baixo tráfego, alvos extremos, latência, tráfego artificial; 15: baixo tráfego, tráfego artificial, limites da sonda

- https://sre.google/sre-book/distributed-periodic-scheduling/
  - Tópicos: 16
  - Embasa: 16: lançamento perdido versus duplicado, idempotência, identificação por instante agendado

- https://sre.google/sre-book/data-processing-pipelines/
  - Tópicos: 16
  - Embasa: 16: modos de falha de pipelines periódicos, telemetria em tempo real

- https://sre.google/workbook/data-processing/
  - Tópicos: 16
  - Embasa: 16: SLIs de frescor, completude e correção, medição de ponta a ponta

- https://sre.google/sre-book/being-on-call/
  - Tópicos: 17, 25
  - Embasa: 17: limites de tempo, tamanho de escala, resposta, incidentes por turno, compensação, sobrecarga, razão alerta:incidente; 25: limites de incidentes por turno, razão alerta:incidente

- https://sre.google/workbook/on-call/
  - Tópicos: 17, 19
  - Embasa: 17: orçamento de páginas, treinamento, shadowing, simulações, segurança psicológica, passagem de turno, playbook por alerta; 19: playbook por alerta, manutenção, redução da necessidade de playbooks

- https://sre.google/sre-book/managing-incidents/
  - Tópicos: 18
  - Embasa: 18: papéis, separação recursiva, documento vivo, passagem de comando, critérios de declaração

- https://sre.google/sre-book/emergency-response/
  - Tópicos: 18, 23
  - Embasa: 18: calma, pedir ajuda, canais independentes, emergências induzidas por mudança, filtro vazio apagou tudo, canary; 23: filtro vazio apagou tudo, canary, rollback não testado

- https://sre.google/workbook/incident-response/
  - Tópicos: 18
  - Embasa: 18: 3Cs, mitigações genéricas, fadiga, treinos, estudos de caso

- https://sre.google/sre-book/automation-at-google/
  - Tópicos: 19
  - Embasa: 19: valor da automação, escada de automação, riscos, remoção em massa por conjunto vazio, perda de habilidade

- https://sre.google/sre-book/eliminating-toil/
  - Tópicos: 19, 22
  - Embasa: 19: definição de toil e relação com automação; 22: definição, características, teto 50%, piso de plantão, efeitos em moral e retenção

- https://leanpub.com/read/SoftwareOperability/chapter-run-book-collaboration
  - Tópicos: 19
  - Embasa: 19: guia de serviço, seções típicas, colaboração entre dev e ops

- https://sre.google/sre-book/effective-troubleshooting/
  - Tópicos: 20
  - Embasa: 20: método hipotético-dedutivo, triagem, bisseção, armadilhas, registro e resultados negativos

- https://dwheeler.com/essays/debugging-agans.html
  - Tópicos: 20
  - Embasa: 20: nove regras de Agans (resenha técnica)

- https://www.whyprogramsfail.com/
  - Tópicos: 20
  - Embasa: 20: página oficial de Why Programs Fail (sem conteúdo por capítulo)

- https://sre.google/sre-book/postmortem-culture/
  - Tópicos: 21, 23
  - Embasa: 21: princípios sem culpa, gatilhos, revisão e cultura, corrigir sistemas e não pessoas; 23: postmortem sem culpa, corrigir sistemas e não pessoas

- https://sre.google/workbook/postmortem-culture/
  - Tópicos: 21
  - Embasa: 21: modelo de documento, ações, armadilhas de cultura

- https://www.routledge.com/The-Field-Guide-to-Understanding-Human-Error-3rd-Edition/Dekker/p/book/9781472439055
  - Tópicos: 21
  - Embasa: 21: visão nova do erro humano, retrospecto (só página da editora)

- https://sre.google/workbook/eliminating-toil/
  - Tópicos: 22
  - Embasa: 22: medição, taxonomia, estratégias de redução, retorno, armadilhas

- https://sre.google/sre-book/introduction/
  - Tópicos: 23
  - Embasa: 23: 70% das interrupções vêm de mudanças; humanos adicionam latência

- https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html
  - Tópicos: 23
  - Embasa: 23: autorização multipartes, break-glass, auditoria, proxy administrativo, rate limiter

- https://sre.google/workbook/configuration-design/
  - Tópicos: 23
  - Embasa: 23: mudança gradual, reversível, dry-run padrão, versionamento

- https://www.google.com/books/feeds/volumes?q=isbn:9781492083122
  - Tópicos: 23
  - Embasa: 23: identificação bibliográfica de Building Secure and Reliable Systems

- https://sre.google/sre-book/evolving-sre-engagement-model/
  - Tópicos: 24
  - Embasa: 24: fases da PRR, critérios de entrada, transferência gradual

- https://sre.google/sre-book/reliable-product-launches/
  - Tópicos: 24
  - Embasa: 24: coordenação de lançamentos, checklist curado, caminhos rápidos, liberação em etapas

- https://sre.google/sre-book/launch-checklist/
  - Tópicos: 24
  - Embasa: 24: categorias do checklist de lançamento

- https://static.googleusercontent.com/media/sre.google/en//static/pdf/IncidentMeticsInSre.pdf
  - Tópicos: 25
  - Embasa: 25: simulações Monte Carlo, intervalos de confiança, rejeição de MTTx, alternativas SLI/SLO

## Artigos (26)

- https://how.complexsystems.fail/
  - Tópicos: 01, 18, 21, 25
  - Embasa: 01: múltiplos fatores, limites da causa raiz única, segurança como propriedade do sistema; 18: falhas latentes, ausência de causa única, viés retrospectivo; 21: sem causa raiz única, retrospecto, limites do foco em erro humano; 25: falhas latentes, ausência de causa raiz única, segurança como propriedade do sistema

- https://www.infoq.com/news/2019/02/rethinking-observability
  - Tópicos: 01
  - Embasa: 01: fraquezas de cada pilar, trace como superconjunto de log

- https://builder.aws.com/content/3EuxPBdIiiUhB5IK47p3O3fxhy7/instrumenting-distributed-systems-for-operational-visibility
  - Tópicos: 02, 05, 16
  - Embasa: 02: entrada estruturada por unidade de trabalho, instrumentação por dependência, filas, limites, custo, dados sensíveis, métricas por requisição, erros por causa; 05: métricas por requisição, erros por causa, latência de cauda, dependências, filas; 16: medição por dependência no chamador, classificação de erros e timeouts

- https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan
  - Tópicos: 03
  - Embasa: 03: falhas graves em tratamento de erro; logs de erro que permitem diagnóstico

- https://arxiv.org/abs/1908.10693
  - Tópicos: 04
  - Embasa: 04: sketch de quantis com erro relativo e mesclabilidade (só resumo)

- https://static.googleusercontent.com/media/research.google.com/en//archive/papers/dapper-2010-1.pdf
  - Tópicos: 06, 07, 08
  - Embasa: 06: modelo de árvore, spans, anotações, limitações, amostragem 1/1024 e adaptativa, contexto local à thread, trace por unidade de trabalho; 07: contexto em armazenamento local, captura em callbacks e pools, limitações de lote; 08: amostragem 1/1024, adaptativa por taxa-alvo, probabilidade registrada no trace

- https://research.google/pubs/dapper-a-large-scale-distributed-systems-tracing-infrastructure/
  - Tópicos: 06, 08
  - Embasa: 06: baixo overhead, transparência, amostragem como escolha central; 08: amostragem como escolha central

- https://cs.brown.edu/~jcmace/papers/kaldor2017canopy.pdf
  - Tópicos: 06, 08
  - Embasa: 06: trace modelado, arestas causais, conjuntos de dados, extração de atributos, token bucket por tenant, tracing oportunista; 08: token bucket por tenant, políticas por dono, tracing oportunista

- https://research.facebook.com/publications/canopy-end-to-end-performance-tracing-at-scale/
  - Tópicos: 06
  - Embasa: 06: escala e derivação de atributos do Canopy

- https://www.usenix.org/conference/osdi14/technical-sessions/presentation/chow
  - Tópicos: 06
  - Embasa: 06: modelo causal inferido de logs (só resumo)

- https://cs.brown.edu/~jcmace/papers/mace15pivot.pdf
  - Tópicos: 07
  - Embasa: 07: bagagem como contêiner por requisição, overhead, divisão e junção

- https://www.vldb.org/pvldb/vol13/p3181-adams.pdf
  - Tópicos: 09
  - Embasa: 09: Monarch: disponibilidade acima de consistência, zonas autônomas, agregação na coleta, retenção configurável

- https://www.vldb.org/pvldb/vol8/p1816-teller.pdf
  - Tópicos: 09
  - Embasa: 09: Gorilla: camada quente em memória, réplicas, compressão

- https://builder.aws.com/content/3Ev2iw3R3ahQOM8BT4OUR0WP51z/building-dashboards-for-operational-visibility
  - Tópicos: 10
  - Embasa: 10: hierarquia, layout, tempo, percentis, eixos, painéis como código, auditoria, pós-incidente

- https://www.usenix.org/conference/nsdi20/presentation/hauer
  - Tópicos: 11, 15
  - Embasa: 11: disponibilidade por janela de usuário (só resumo); 15: resumo do paper Meaningful Availability

- https://docs.google.com/document/d/199PqyG3UsyXlwieHaqbGiWVa8eMWi8zzAn0YfcApr8Q/mobilebasic
  - Tópicos: 13
  - Embasa: 13: filosofia de alertas de Ewaschuk: urgente e acionável, sintoma versus causa, chamados, playbooks

- https://research.google/pubs/meaningful-availability/
  - Tópicos: 15
  - Embasa: 15: resumo do paper Meaningful Availability

- https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs
  - Tópicos: 16
  - Embasa: 16: idade da mensagem, itens em voo, dead letter, causas de backlog

- https://blog.acolyer.org/2020/01/08/ironies-of-automation/
  - Tópicos: 19, 22
  - Embasa: 19: resumo de Bainbridge (1983): degradação de habilidade, humano como fallback; 22: ironias da automação e implicações

- https://gwern.net/doc/sociology/technology/1983-bainbridge.pdf
  - Tópicos: 19, 23
  - Embasa: 19: PDF original de Bainbridge aberto, texto não extraído; só metadados; 23: Bainbridge 1983, só metadados legíveis

- https://research.google/pubs/the-tail-at-scale/
  - Tópicos: 20
  - Embasa: 20: cauda de latência dominante em escala (só resumo)

- https://research.facebook.com/publications/scuba-diving-into-data-at-facebook/
  - Tópicos: 20
  - Embasa: 20: análise interativa de eventos para depuração (só resumo)

- https://www.kitchensoap.com/2014/11/14/the-infinite-hows-or-the-dangers-of-the-five-whys/
  - Tópicos: 21
  - Embasa: 21: crítica aos cinco porquês e perguntas como

- https://www.adaptivecapacitylabs.com/2021/01/11/understanding-incidents-three-analytical-traps/
  - Tópicos: 21
  - Embasa: 21: armadilhas contrafactual, normativa e mecanicista

- https://www.usenix.org/legacy/events/usits03/tech/full_papers/oppenheimer/oppenheimer.pdf
  - Tópicos: 23
  - Embasa: 23: aberto mas ilegível; só contexto, sem regra derivada

- https://cloud.google.com/blog/products/gcp/how-sres-find-the-landmines-in-a-service-cre-life-lessons/
  - Tópicos: 24
  - Embasa: 24: entrada de SRE, quatro eixos, taxa de páginas, bloqueadores

## Blogs (52)

- https://charity.wtf/p/observability-is-a-many-splendored-thing
  - Tópicos: 01
  - Embasa: 01: teoria de controle, incógnitas desconhecidas, cardinalidade, evento largo

- https://peter.bourgon.org/blog/2017/02/21/metrics-tracing-and-logging.html
  - Tópicos: 01
  - Embasa: 01: três preocupações sobrepostas e custo relativo

- https://www.honeycomb.io/blog/structured-events-are-the-basis-of-observability
  - Tópicos: 02, 03
  - Embasa: 02: eventos largos de alta cardinalidade; 03: eventos estruturados de alta cardinalidade (posição minoritária, de fornecedor)

- https://brandur.org/canonical-log-lines
  - Tópicos: 03
  - Embasa: 03: linha canônica, campos, emissão em middleware, custo de volume

- https://stripe.com/blog/canonical-log-lines
  - Tópicos: 03
  - Embasa: 03: emissão garantida, esquema estável, caveats

- https://www.honeycomb.io/blog/time-to-version-observability-signs-point-to-yes
  - Tópicos: 03
  - Embasa: 03: só eventos largos com agregação na leitura (minoritária, de fornecedor)

- https://www.robustperception.io/cardinality-is-key/
  - Tópicos: 04
  - Embasa: 04: estimativa de cardinalidade, limites práticos, faixas multiplicam séries

- https://prometheus.io/blog/2016/07/23/pull-does-not-scale-or-does-it/
  - Tópicos: 04
  - Embasa: 04: consequências operacionais de puxar versus empurrar

- https://grafana.com/blog/2018/08/02/the-red-method-how-to-instrument-your-services/
  - Tópicos: 05
  - Embasa: 05: método RED e relação com USE e sinais dourados

- https://blog.acolyer.org/?p=1205
  - Tópicos: 06
  - Embasa: 06: Mystery Machine: segmentos, caminho crítico, folga

- https://blog.acolyer.org/2017/11/22/canopy-an-end-to-end-performance-tracing-and-analysis-system/
  - Tópicos: 06
  - Embasa: 06: evolução do modelo do Canopy e extração de atributos

- https://www.uber.com/blog/crisp-critical-path-analysis-for-microservice-architectures/
  - Tópicos: 06
  - Embasa: 06: caminho crítico, tempo inclusivo e exclusivo, agregação por percentil

- https://www.honeycomb.io/blog/how-are-structured-logs-different-from-events
  - Tópicos: 06
  - Embasa: 06: evento como registro de unidade de trabalho (periférica)

- https://www.honeycomb.io/blog/understanding-distributed-tracing-message-bus
  - Tópicos: 07
  - Embasa: 07: parent-child versus links, contexto nos metadados da mensagem

- https://www.honeycomb.io/blog/tracing-is-for-async-too
  - Tópicos: 07
  - Embasa: 07: trace único versus links, espera como atributo

- https://honeycomb.io/blog/dynamic-sampling-by-example
  - Tópicos: 08
  - Embasa: 08: amostragem por chave, taxa-alvo, retenção de erros e lentos

- https://www.honeycomb.io/blog/dynamic-sampling-by-example/5
  - Tópicos: 08
  - Embasa: 08: composição da chave e escopo na raiz

- https://www.infoq.com/articles/observability-edgar-netflix/
  - Tópicos: 09
  - Embasa: 09: Netflix Edgar: volume, amostragem de subconjunto crítico, autosserviço, custo

- https://www.honeycomb.io/resources/getting-started/observability-pipeline
  - Tópicos: 09
  - Embasa: 09: papel do pipeline: roteamento, redação, múltiplos destinos

- https://www.brendangregg.com/HeatMaps/latency.html
  - Tópicos: 10
  - Embasa: 10: mapa de calor de latência e média enganosa

- https://charity.wtf/p/notes-on-the-perfidy-of-dashboards
  - Tópicos: 10
  - Embasa: 10: limites de painéis estáticos, proliferação, expiração (minoritária)

- https://www.honeycomb.io/blog/dashboards-or-launchpads
  - Tópicos: 10
  - Embasa: 10: painel como launchpad de investigação

- https://cloud.google.com/blog/products/management-tools/tune-up-your-sli-metrics-cre-life-lessons/
  - Tópicos: 11
  - Embasa: 11: validação de SLI contra dor do usuário, SLI poluído

- https://cloud.google.com/blog/products/devops-sre/how-to-design-good-slos-according-to-google-sres/
  - Tópicos: 11
  - Embasa: 11: jornadas críticas, latência agregável, caveats

- https://cloud.google.com/blog/products/devops-sre/defining-slos-for-services-with-dependencies-cre-life-lessons
  - Tópicos: 12
  - Embasa: 12: dependências rígidas/suaves, soma versus máximo, mitigações

- https://cloud.google.com/blog/products/devops-sre/sre-fundamentals-slis-slas-and-slos
  - Tópicos: 12
  - Embasa: 12: SLA mais frouxo que SLO, menor confiabilidade aceitável

- https://developers.soundcloud.com/blog/alerting-on-slos
  - Tópicos: 14
  - Embasa: 14: implementação prática, sintoma versus causa

- https://grafana.com/blog/how-to-implement-multi-window-multi-burn-rate-alerts-with-grafana-cloud?pg=blog
  - Tópicos: 14
  - Embasa: 14: expressões multijanela e SLI de latência por histograma

- https://blog.acolyer.org/2020/02/26/meaningful-availability/
  - Tópicos: 15
  - Embasa: 15: sonda contra usuário real, limites de representatividade

- https://martinfowler.com/bliki/SyntheticMonitoring.html
  - Tópicos: 15
  - Embasa: 15: transação sintética, contas de teste, exclusão de analytics

- https://dev.to/warpstream/the-kafka-metric-youre-not-using-stop-counting-messages-start-measuring-time-2e57
  - Tópicos: 16
  - Embasa: 16: atraso em tempo versus atraso em posições

- https://charity.wtf/2020/10/01/on-call-shouldnt-suck-a-guide-for-managers/
  - Tópicos: 17
  - Embasa: 17: quem constrói opera, proteção do tempo, compensação, medição de alertas

- https://cloud.google.com/blog/products/management-tools/shrinking-the-time-to-mitigate-production-incidents
  - Tópicos: 18
  - Embasa: 18: tempo até mitigar, simulações de papéis, exercícios controlados

- https://blog.danslimmon.com/2019/07/15/do-nothing-scripting-the-key-to-gradual-automation/
  - Tópicos: 19
  - Embasa: 19: roteiro assistido e automação gradual

- https://jvns.ca/blog/2015/11/22/how-i-got-better-at-debugging/
  - Tópicos: 20
  - Embasa: 20: observar comportamento real, comparar com caso bom, registrar tentativas

- https://jvns.ca/blog/2022/08/30/a-way-to-categorize-debugging-skills/
  - Tópicos: 20
  - Embasa: 20: categorias de habilidade e hipóteses de especialistas

- https://www.brendangregg.com/blog/2014-05-11/strace-wow-much-syscall.html
  - Tópicos: 20
  - Embasa: 20: sobrecarga de rastreadores que pausam o processo

- https://www.brendangregg.com/blog/2015-07-08/choosing-a-linux-tracer.html
  - Tópicos: 20
  - Embasa: 20: segurança e custo de rastreadores em produção

- https://www.honeycomb.io/blog/yes-i-test-in-production-and-so-do-you
  - Tópicos: 20
  - Embasa: 20: observabilidade como pré-requisito (resumo curto)

- https://www.adaptivecapacitylabs.com/2020/05/06/how-learning-is-different-than-fixing/
  - Tópicos: 21
  - Embasa: 21: aprender versus consertar

- https://www.adaptivecapacitylabs.com/2021/08/22/what-makes-public-posts-about-incidents-different-from-analysis-write-ups/
  - Tópicos: 21
  - Embasa: 21: postmortem público versus interno

- https://www.adaptivecapacitylabs.com/blog/
  - Tópicos: 21
  - Embasa: 21: panorama de temas de análise de incidentes

- https://danluu.com/postmortem-lessons/
  - Tópicos: 21
  - Embasa: 21: classes recorrentes de falha

- https://cloud.google.com/blog/products/management-tools/identifying-and-tracking-toil-using-sre-principles
  - Tópicos: 22
  - Embasa: 22: rastrear por tíquete, pesquisa trimestral, metadados leves

- https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/
  - Tópicos: 23
  - Embasa: 23: remoção no host errado, backups falhos, recuperação não testada

- https://grafana.com/blog/how-were-building-a-production-readiness-review-process-at-grafana-labs
  - Tópicos: 24
  - Embasa: 24: desenho leve de PRR, papéis, sessões curtas

- https://www.honeycomb.io/blog/observability-maturity-model
  - Tópicos: 25
  - Embasa: 25: capacidades e indicadores do modelo de maturidade

- https://resilienceinsoftware.org/news/1157532
  - Tópicos: 25
  - Embasa: 25: limites de MTTx, métricas como ponto de partida qualitativo

- https://jabenninghoff.github.io/security/analysis/measuring-incidents.html
  - Tópicos: 25
  - Embasa: 25: simulação independente (~4.000 incidentes para detectar 10%)

- https://isthisit.nz/posts/2024/measuring-service-failure-not-cfr-mttr/
  - Tópicos: 25
  - Embasa: 25: crítica a CFR e MTTR, alternativa por SLO

- https://www.thoughtworks.com/insights/blog/technology-strategy/drowning-in-dashboards-starving-for-clarity-why-observability-is-a-leadership-choice
  - Tópicos: 25
  - Embasa: 25: painéis em excesso, ferramenta antes de pergunta

- https://www.devx.com/architecture-zone/the-4-observability-anti-patterns-that-quietly-break-on-call-teams/
  - Tópicos: 25
  - Embasa: 25: métricas sem significado, alertas sem dono, painéis que mentem por omissão

## Sites e documentação (84)

- https://opentelemetry.io/docs/concepts/observability-primer/
  - Tópicos: 01
  - Embasa: 01: definições de observabilidade, telemetria, SLI, SLO, trace

- https://docs.aws.amazon.com/wellarchitected/latest/operational-excellence-pillar/welcome.html
  - Tópicos: 01
  - Embasa: 01: preparar, operar e evoluir; operações como código; suportabilidade

- https://opentelemetry.io/docs/concepts/semantic-conventions/
  - Tópicos: 02
  - Embasa: 02: valor de esquema único de nomes

- https://opentelemetry.io/docs/specs/semconv/general/naming/
  - Tópicos: 02
  - Embasa: 02: regras de nomes, namespaces, atributos próprios, depreciação

- https://opentelemetry.io/docs/specs/semconv/resource/
  - Tópicos: 02
  - Embasa: 02: atributos de recurso

- https://opentelemetry.io/docs/specs/semconv/http/http-spans/
  - Tópicos: 02
  - Embasa: 02: nome de span de baixa cardinalidade, status

- https://opentelemetry.io/docs/concepts/instrumentation/
  - Tópicos: 02
  - Embasa: 02: automática versus manual

- https://opentelemetry.io/docs/concepts/instrumentation/libraries/
  - Tópicos: 02
  - Embasa: 02: instrumentação de bibliotecas

- https://opentelemetry.io/docs/specs/otel/error-handling/
  - Tópicos: 02
  - Embasa: 02: falha segura da telemetria

- https://opentelemetry.io/docs/specs/otel/trace/sdk/
  - Tópicos: 02, 08
  - Embasa: 02: fila limitada, tempos limite, limites de atributos, amostragem na criação, decisões do amostrador; 08: decisões do amostrador, amostrador que segue o pai

- https://12factor.net/logs
  - Tópicos: 03
  - Embasa: 03: logs como fluxo de eventos na saída padrão

- https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
  - Tópicos: 03
  - Embasa: 03: atributos do evento, dados a excluir, injeção de log, névoa de alarmes

- https://opentelemetry.io/docs/specs/otel/logs/data-model/
  - Tópicos: 03, 07
  - Embasa: 03: campos do registro de log, faixas de severidade, trace-id e span-id em logs, atributos de recurso; 07: trace-id, span-id e flags em logs

- https://www.rfc-editor.org/rfc/rfc5424
  - Tópicos: 03
  - Embasa: 03: oito níveis de severidade, dados estruturados, imutabilidade de campo publicado

- https://prometheus.io/docs/practices/naming/
  - Tópicos: 04
  - Embasa: 04: nomenclatura, unidades base, teste de agregação, cardinalidade

- https://prometheus.io/docs/practices/histograms/
  - Tópicos: 04
  - Embasa: 04: histograma versus resumo, agregação, erro de quantil

- https://prometheus.io/docs/practices/instrumentation/
  - Tópicos: 04, 05, 16
  - Embasa: 04: limites de cardinalidade, contador versus medidor, inicialização com zero, jobs de lote, instante do último sucesso, métricas de serviços e subsistemas; 05: o que instrumentar em serviços, offline, lote, carimbo em vez de tempo decorrido; 16: instante do último sucesso, métricas de jobs, item de batimento, chamadas externas

- https://prometheus.io/docs/prometheus/latest/configuration/configuration/
  - Tópicos: 04
  - Embasa: 04: limite de amostras por coleta que, excedido, faz a coleta inteira do alvo falhar

- https://prometheus.io/docs/introduction/faq/
  - Tópicos: 04
  - Embasa: 04: vantagens de puxar, intermediário para lote

- https://prometheus.io/docs/prometheus/latest/querying/functions/
  - Tópicos: 04
  - Embasa: 04: taxa, reinícios, caveats de estimativa de quantil

- https://opentelemetry.io/docs/specs/otel/metrics/data-model/
  - Tópicos: 04, 07
  - Embasa: 04: tipos, temporalidade, instante de início, exemplares, histograma exponencial; 07: exemplar como elo entre métrica e trace

- https://prometheus.io/docs/specs/om/open_metrics_spec/
  - Tópicos: 04
  - Embasa: 04: tipos, sufixos, faixa infinita, exemplares, unidades

- https://opentelemetry.io/docs/concepts/signals/traces/
  - Tópicos: 06
  - Embasa: 06: elementos do span: contexto, atributos, eventos, links, estado, papel

- https://opentelemetry.io/docs/specs/otel/trace/api/
  - Tópicos: 06
  - Embasa: 06: nomes de baixa cardinalidade, regras de estado, links, papéis

- https://opentelemetry.io/docs/specs/semconv/messaging/messaging-spans/
  - Tópicos: 06, 07
  - Embasa: 06: links versus pai, lotes, spans de mensageria, contexto de criação da mensagem; 07: contexto de criação, links por mensagem em lote

- https://www.w3.org/TR/trace-context/
  - Tópicos: 06, 07
  - Embasa: 06: trace-id e identificador do span pai; 07: formato dos cabeçalhos, mutações, cabeçalho inválido, reinício de trace em fronteira de confiança, privacidade

- https://www.jaegertracing.io/docs/2.23/architecture/terminology/
  - Tópicos: 06
  - Embasa: 06: span, trace como DAG, referências versus links

- https://grafana.com/docs/tempo/latest/set-up-for-tracing/instrument-send/best-practices/
  - Tópicos: 06
  - Embasa: 06: limites de span e trace, o que evitar

- https://www.w3.org/TR/trace-context-2/
  - Tópicos: 08
  - Embasa: 08: indicador de identificador aleatório e 7 bytes finais aleatórios (rascunho de recomendação candidata)

- https://www.w3.org/TR/baggage/
  - Tópicos: 07
  - Embasa: 07: formato e limites da bagagem, riscos de privacidade

- https://opentelemetry.io/docs/concepts/context-propagation/
  - Tópicos: 07
  - Embasa: 07: contexto e propagação, inject e extract, desconfiança de contexto externo

- https://opentelemetry.io/docs/concepts/signals/baggage/
  - Tópicos: 07
  - Embasa: 07: bagagem não vira atributo, falta de integridade, remoção em chamadas externas

- https://docs.honeycomb.io/troubleshoot/common-issues/data-in-honeycomb.md
  - Tópicos: 07
  - Embasa: 07: causas de spans órfãos e raiz ausente

- https://opentelemetry.io/docs/concepts/sampling/
  - Tópicos: 08
  - Embasa: 08: cabeça e cauda, quando amostrar

- https://opentelemetry.io/docs/specs/otel/trace/tracestate-probability-sampling/
  - Tópicos: 08
  - Embasa: 08: amostragem consistente, limiar, contagem ajustada 1/p

- https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/processor/tailsamplingprocessor/README.md
  - Tópicos: 08
  - Embasa: 08: políticas de cauda, janela de espera, spans tardios, mesma instância por trace

- https://opentelemetry.io/docs/collector/scaling/
  - Tópicos: 08, 09
  - Embasa: 08: duas camadas com roteamento por trace ID, filas e backpressure; escala, balanceamento, quando não escalar; 09: escala, balanceamento, quando não escalar

- https://docs.honeycomb.io/manage-data-volume/sample/sampled-data-in-honeycomb
  - Tópicos: 08
  - Embasa: 08: peso por item e correção de agregados e percentis

- https://docs.honeycomb.io/manage-data-volume/sample/guidelines
  - Tópicos: 08
  - Embasa: 08: quando amostrar, limites da cabeça, armadilhas

- https://docs.fluentbit.io/manual/administration/backpressure
  - Tópicos: 09
  - Embasa: 09: contrapressão e buffer em memória versus disco

- https://opentelemetry.io/docs/collector/architecture/
  - Tópicos: 09
  - Embasa: 09: modelo de pipeline, agente e gateway

- https://opentelemetry.io/docs/collector/resiliency/
  - Tópicos: 09
  - Embasa: 09: retentativa, filas, persistência, causas de perda

- https://opentelemetry.io/docs/collector/internal-telemetry/
  - Tópicos: 09
  - Embasa: 09: métricas internas e ausência de dado

- https://opentelemetry.io/docs/security/config-best-practices/
  - Tópicos: 09
  - Embasa: 09: bind, TLS, redação por allowlist, privilégio mínimo

- https://docs.datadoghq.com/observability_pipelines/scaling_and_performance/buffering_and_backpressure/
  - Tópicos: 09
  - Embasa: 09: bloquear versus descartar, isolamento de destinos

- https://prometheus.io/docs/prometheus/latest/storage/
  - Tópicos: 09
  - Embasa: 09: retenção por tempo e tamanho, fórmula de capacidade

- https://thanos.io/tip/components/compact.md/
  - Tópicos: 09
  - Embasa: 09: redução de resolução e retenção por resolução

- https://grafana.com/docs/loki/latest/operations/multi-tenancy/
  - Tópicos: 09
  - Embasa: 09: identidade de inquilino e isolamento

- https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/
  - Tópicos: 10
  - Embasa: 10: USE/RED, maturidade, variáveis, sprawl, painel como código

- https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/annotate-visualizations/
  - Tópicos: 10
  - Embasa: 10: mecanismos de anotação, etiquetas, regiões, risco de exposição

- https://openslo.com/schema/v1/sli/
  - Tópicos: 11
  - Embasa: 11: formalização do SLI como razão ou limite

- https://openslo.com/
  - Tópicos: 11
  - Embasa: 11: SLO como código em formato neutro (só visão geral)

- https://prometheus.io/docs/practices/alerting/
  - Tópicos: 13
  - Embasa: 13: boas práticas: sintomas, latência em um ponto, lote, capacidade, metamonitoramento, sonda externa como fallback, teste ponta a ponta

- https://prometheus.io/docs/alerting/latest/alertmanager/
  - Tópicos: 13
  - Embasa: 13: agrupamento, inibição, silenciamento, roteamento, deduplicação

- https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/
  - Tópicos: 13
  - Embasa: 13: estado pendente, histerese, anotações

- https://docs.pagerduty.com/ops-guides/incident-response-guide/alerting-principles
  - Tópicos: 13
  - Embasa: 13: camadas de prioridade, conteúdo da notificação, teste de alertas, dados ausentes

- https://sre.google/workbook/table-of-contents/
  - Tópicos: 14
  - Embasa: 14: localização do capítulo 5 e dados da edição

- https://docs.cloud.google.com/stackdriver/docs/solutions/slo-monitoring/alerting-on-budget-burn-rate
  - Tópicos: 14
  - Embasa: 14: taxa de queima normalizada, queima rápida e lenta, baixo tráfego

- https://github.com/prometheus/blackbox_exporter
  - Tópicos: 15
  - Embasa: 15: tipos de sonda, resolução de DNS, timeouts

- https://docs.cloud.google.com/monitoring/uptime-checks
  - Tópicos: 15
  - Embasa: 15: múltiplos locais, consenso de 2 regiões, expiração de certificado, validação de conteúdo

- https://opentelemetry.io/docs/specs/semconv/messaging/messaging-metrics/
  - Tópicos: 16
  - Embasa: 16: métricas padronizadas de mensageria; ausência de métrica de lag

- https://docs.pagerduty.com/ops-guides/incident-response-guide/being-oncall
  - Tópicos: 17
  - Embasa: 17: preparação, escalonamento, backup, passagem de turno

- https://docs.pagerduty.com/ops-guides/incident-response-guide/severity-levels
  - Tópicos: 18
  - Embasa: 18: níveis de severidade, critérios e respostas, regra do nível mais alto

- https://docs.pagerduty.com/ops-guides/incident-response-guide/what-is-an-incident
  - Tópicos: 18
  - Embasa: 18: critérios de declaração, na dúvida acione

- https://docs.pagerduty.com/ops-guides/incident-response-guide/incident-commander
  - Tópicos: 18
  - Embasa: 18: comando não depura, delegação nomeada, passagem, encerramento

- https://sre.google/resources/practices-and-processes/incident-management-guide/
  - Tópicos: 18
  - Embasa: 18: papéis por conhecimento, conteúdo das atualizações

- https://docs.pagerduty.com/ops-guides/auto-remediation
  - Tópicos: 19
  - Embasa: 19: redução de intervenção humana, automação gradual; página breve

- https://docs.pagerduty.com/ops-guides/incident-response-guide
  - Tópicos: 19
  - Embasa: 19: índice do guia de resposta a incidentes

- https://docs.honeycomb.io/concepts/core-analysis-loop/
  - Tópicos: 20
  - Embasa: 20: laço central de análise, comparação automatizada de dimensões

- https://docs.pagerduty.com/ops-guides/postmortem-best-practices
  - Tópicos: 21
  - Embasa: 21: estrutura do guia de postmortem

- https://docs.pagerduty.com/ops-guides/postmortem-best-practices/postmortem-meeting
  - Tópicos: 21
  - Embasa: 21: reunião e facilitação

- https://docs.pagerduty.com/ops-guides/postmortem-best-practices/blameless-postmortem
  - Tópicos: 21
  - Embasa: 21: vieses, responsabilidade sem culpa, linguagem

- https://docs.pagerduty.com/ops-guides/postmortem-best-practices/analysis-questions
  - Tópicos: 21
  - Embasa: 21: perguntas de análise por categoria

- https://docs.pagerduty.com/ops-guides/howie-guide
  - Tópicos: 21
  - Embasa: 21: estágios de investigação, foco em aprendizado

- https://github.com/danluu/post-mortems
  - Tópicos: 21
  - Embasa: 21: repositório de postmortems públicos e classes de falha, catálogo de incidentes por comando de operador

- https://sre.google/sre-book/table-of-contents/
  - Tópicos: 22
  - Embasa: 22: confirma capítulo 5 Eliminating Toil

- https://en.wikipedia.org/wiki/Ironies_of_Automation
  - Tópicos: 23
  - Embasa: 23: perda de prática, intervenção rara, mais treinamento

- https://aws.amazon.com/message/41926/
  - Tópicos: 23
  - Embasa: 23: parâmetro errado removeu capacidade demais; piso, velocidade e células

- https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments
  - Tópicos: 23
  - Embasa: 23: ondas, células, bake time, bloqueios e janelas de mudança

- https://docs.aws.amazon.com/wellarchitected/latest/operational-readiness-reviews/the-orr-tool.html
  - Tópicos: 24
  - Embasa: 24: perguntas derivadas de incidentes, só riscos críticos

- https://docs.aws.amazon.com/wellarchitected/latest/operational-readiness-reviews/gaining-adoption.html
  - Tópicos: 24
  - Embasa: 24: ORR ao longo do SDLC, revisão anual, piloto

- https://docs.aws.amazon.com/wellarchitected/latest/operational-readiness-reviews/the-orr-mechanism.html
  - Tópicos: 24
  - Embasa: 24: objetivo fewer/shorter/smaller, mecanismo de trás para frente

- https://dora.dev/guides/dora-metrics/
  - Tópicos: 25
  - Embasa: 25: métricas de vazão e instabilidade, ressalvas contra meta e comparação entre times

- https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/anti-patterns-for-continuous-monitoring.html
  - Tópicos: 25
  - Embasa: 25: alarmes ruidosos, cobertura inadequada, métricas derivadas, cultura de culpa

Total de URLs únicas: 205
