---
assunto: "observabilidade-e-operacao"
resumo: "Como instrumentar, medir, alertar, operar, responder a incidentes e aprender com eles para manter sistemas em produção diagnosticáveis e sustentáveis."
quando_ler: "Ao projetar telemetria, definir SLOs e alertas, montar plantão e resposta a incidentes, depurar produção, revisar prontidão de um serviço antes do lançamento ou avaliar a saúde da operação."
---

# Observabilidade e operação: índice

Este índice orienta agentes de IA. Leia as regras-núcleo primeiro, depois abra só os tópicos que o cenário exigir. Cada tópico traz as 7 seções do modelo, com regras numeradas, decisões, antipadrões e exemplo agnóstico.

## Regras-núcleo

1. DEVE tratar operabilidade como requisito não funcional, com critérios mensuráveis e teste de diagnóstico por quem não construiu o sistema. Porque observabilidade é poder responder perguntas inéditas sem implantar código novo; ter logs, métricas e traces não basta. Ver [01](01-fundamentos-de-observabilidade-e-operabilidade.md).
2. DEVE emitir um evento estruturado por unidade de trabalho, com atributos de alta cardinalidade e identificador de correlação em todos os sinais. Porque o evento largo permite comparar casos bons e ruins por qualquer dimensão. Ver [03](03-logs-estruturados.md) e [07](07-propagacao-de-contexto-e-correlacao-de-sinais.md).
3. DEVE instrumentar automaticamente nas fronteiras e manualmente o negócio, com nomes de span de baixa cardinalidade e esquema de telemetria tratado como contrato (depreciar com emissão dupla). Porque nome com identificador explode a cardinalidade e renomear de uma vez quebra painéis e alertas. Ver [02](02-instrumentacao-de-aplicacoes.md).
4. DEVE garantir falha segura da telemetria: nunca lançar exceção, fila limitada com descarte contado, exportação assíncrona com tempo limite. Porque a telemetria nunca pode derrubar a aplicação. Ver [02](02-instrumentacao-de-aplicacoes.md) e [09](09-pipeline-de-telemetria.md).
5. DEVE estimar a cardinalidade antes de criar rótulo de métrica, nunca usar identificador de usuário, requisição ou trace como rótulo, e nunca fazer média ou máximo de quantis (somar faixas de histograma ou mesclar sketches). Porque cardinalidade ilimitada derruba o armazenamento e média de percentis é estatisticamente errada. Ver [04](04-metricas-tipos-modelo-e-cardinalidade.md).
6. DEVE medir em todo serviço taxa, erros e duração por operação mais a saturação do recurso mais restrito, com latência como distribuição e sucesso separado de falha; em fila, medir a idade do item mais antigo. Porque média esconde cauda e profundidade de fila não mostra espera. Ver [05](05-selecao-de-sinais-de-monitoramento.md) e [16](16-observabilidade-de-dependencias-e-processamento-assincrono.md).
7. DEVE decidir amostragem uma vez por trace, gravar a taxa em cada item mantido, reter erros e lentidão com prioridade, sob teto de volume por chave e com contagem exata na origem, e tirar SLIs e alertas de métricas agregadas na origem, nunca de dados amostrados. Porque amostragem sem peso distorce agregados e perde exatamente os casos raros. Ver [08](08-amostragem-e-controle-de-volume-de-telemetria.md).
8. DEVE tratar contexto de entrada na borda pública como não confiável, restringir bagagem a chaves catalogadas e não sensíveis, e redigir dados sensíveis na origem por lista de permissão. Porque contexto e telemetria vazam dados e permitem injeção. Ver [07](07-propagacao-de-contexto-e-correlacao-de-sinais.md), [03](03-logs-estruturados.md) e [09](09-pipeline-de-telemetria.md).
9. DEVE definir SLI como eventos bons sobre eventos válidos, com numerador, denominador e exclusões por escrito, medido o mais perto do usuário que o custo permitir. Porque sem definição escrita o indicador não mede a dor do usuário. Ver [11](11-indicadores-de-nivel-de-servico.md).
10. DEVE fixar SLO abaixo de 100%, com dono e política de error budget aprovada por produto, desenvolvimento e operação, com ações concretas ao esgotar o orçamento. Porque sem consequência o SLO é decorativo. Ver [12](12-slo-e-error-budget.md).
11. DEVE acionar pessoas por sintoma visível ao usuário, por esgotamento definitivamente iminente e por perda da própria telemetria, da cobertura externa ou do caminho de alerta, nunca por causa sem impacto, e apenas com alerta urgente, acionável e que exija julgamento; alertas de SLO usam janela longa e curta com taxa de queima; toda página traz runbook por link. Porque alerta de causa e ruído geram fadiga e perda de resposta. Ver [13](13-principios-de-alertas.md), [14](14-alertas-baseados-em-slo-e-taxa-de-queima.md) e [19](19-runbooks-e-automacao-operacional.md).
12. DEVE complementar a caixa-branca com sondas de pelo menos três pontos independentes, monitorar a própria sonda e excluir tráfego sintético das métricas de negócio, com a marca atribuída na borda pela identidade autenticada, nunca aceita do cliente. Porque só a sonda externa vê o que o usuário vê e a sonda sozinha não prova saúde real. Ver [15](15-monitoramento-sintetico-e-de-caixa-preta.md).
13. DEVE declarar incidente cedo (na dúvida declarar), com severidade por impacto no usuário, papéis separados (comando não depura), mitigação antes de diagnóstico e comunicação em cadência fixa. Porque estrutura de resposta reduz o tempo até mitigar. Ver [18](18-gestao-de-incidentes.md) e [20](20-debugging-em-producao.md).
14. DEVE sustentar o plantão com escala mínima, backup encadeado, autoridade escrita para mitigar, teto de carga e gatilhos de engenharia; quem constrói participa do plantão. Porque plantão insustentável degrada a resposta e retém mal as pessoas. Ver [17](17-on-call.md) e [22](22-toil.md).
15. DEVE adotar simulação (dry-run) como padrão em ferramentas operacionais, com alvo e contagem exibidos, tetos, piso de capacidade, e filtro vazio que nunca signifique "todos". Porque a maior parte das interrupções vem de mudanças no sistema em operação, e a intervenção manual é a mudança com menos proteção. Ver [23](23-intervencoes-manuais-seguras-em-producao.md) e [19](19-runbooks-e-automacao-operacional.md).
16. DEVE analisar incidentes sem culpa, com fatores contribuintes múltiplos, ações com dono único e prazo, e revisar a prontidão operacional antes do tráfego real. Porque causa raiz única e culpa individual escondem falhas de sistema. Ver [21](21-postmortem-e-aprendizado-com-incidentes.md) e [24](24-revisao-de-prontidao-para-producao.md).
17. EVITAR avaliar tendência com média de duração de incidente (MTTR, MTTM, MTTD) e metas de contagem de incidentes ou zero alertas. Porque variância e volume tornam a diferença indistinguível de ruído e metas perversas incentivam subnotificação. Ver [25](25-metricas-operacionais-e-antipadroes.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de observabilidade e operabilidade](01-fundamentos-de-observabilidade-e-operabilidade.md) | Monitoramento, observabilidade e operabilidade, sinais de ouro, sintoma versus causa, ciclo detectar-diagnosticar-mitigar-aprender. | Ao começar o assunto ou definir requisitos de operabilidade. |
| 02 | [Instrumentação de aplicações](02-instrumentacao-de-aplicacoes.md) | O que emitir, automática versus manual, nomes, atributos de recurso, falha segura, esquema como contrato. | Ao instrumentar um serviço ou biblioteca. |
| 03 | [Logs estruturados](03-logs-estruturados.md) | Evento largo por unidade de trabalho, níveis, dados sensíveis, controle de volume, erros de logging. | Ao definir ou revisar o padrão de logs. |
| 04 | [Métricas: tipos, modelo e cardinalidade](04-metricas-tipos-modelo-e-cardinalidade.md) | Tipos, puxar versus empurrar, taxas, rótulos, histogramas, agregação de quantis, nomenclatura. | Ao criar métricas ou investigar custo de séries. |
| 05 | [Seleção de sinais](05-selecao-de-sinais-de-monitoramento.md) | RED, USE, sinais dourados, classificação de erros, filas, negócio, mínimo por componente. | Ao decidir o que medir em cada componente. |
| 06 | [Tracing distribuído](06-tracing-distribuido.md) | Spans, granularidade, links em filas e lotes, caminho crítico, comparação de traces. | Ao adotar ou analisar traces. |
| 07 | [Propagação de contexto e correlação](07-propagacao-de-contexto-e-correlacao-de-sinais.md) | Contexto entre processos e filas, bagagem, fronteiras de confiança, correlação de logs, métricas e traces. | Ao ligar sinais entre serviços ou depurar trace quebrado. |
| 08 | [Amostragem e controle de volume](08-amostragem-e-controle-de-volume-de-telemetria.md) | Cabeça versus cauda, peso gravado, retenção de erros, orçamento por dono. | Ao reduzir custo ou volume de telemetria. |
| 09 | [Pipeline de telemetria](09-pipeline-de-telemetria.md) | Agente e gateway, buffer, contrapressão, redação, retenção por camada, meta-monitoramento. | Ao desenhar coleta, transporte e armazenamento. |
| 10 | [Dashboards e visualização operacional](10-dashboards-e-visualizacao-operacional.md) | Hierarquia, painel padrão por serviço, gráficos, anotações, painéis como código. | Ao criar ou revisar painéis. |
| 11 | [SLI](11-indicadores-de-nivel-de-servico.md) | Razão bons/válidos, tipos por sistema, pontos de medição, exclusões, validação. | Ao definir indicadores de um serviço. |
| 12 | [SLO e error budget](12-slo-e-error-budget.md) | Vocabulário, janelas, dependências, política de orçamento, adoção gradual. | Ao fixar metas de confiabilidade. |
| 13 | [Princípios de alertas](13-principios-de-alertas.md) | Sintoma versus causa, classes, ruído, agrupamento, ausência de sinal, conteúdo, testes. | Ao criar, revisar ou podar alertas. |
| 14 | [Alertas por SLO e taxa de queima](14-alertas-baseados-em-slo-e-taxa-de-queima.md) | Taxa de queima, multijanela, baixo tráfego, latência. | Ao alertar sobre SLO. |
| 15 | [Monitoramento sintético](15-monitoramento-sintetico-e-de-caixa-preta.md) | Sondas, jornadas, consenso, contas de teste, certificados e DNS. | Ao adicionar sondas externas. |
| 16 | [Dependências e processamento assíncrono](16-observabilidade-de-dependencias-e-processamento-assincrono.md) | Dependência no chamador, idade de fila, atraso de stream, batimento de jobs, SLIs assíncronos. | Ao observar filas, jobs e chamadas externas. |
| 17 | [On-call](17-on-call.md) | Escala, escalonamento, autoridade, carga, compensação, preparação. | Ao montar ou ajustar plantão. |
| 18 | [Gestão de incidentes](18-gestao-de-incidentes.md) | Declaração, severidade, papéis, comunicação, passagem de comando, treinos. | Ao estruturar a resposta a incidentes. |
| 19 | [Runbooks e automação operacional](19-runbooks-e-automacao-operacional.md) | Runbook por alerta, escada de automação, salvaguardas de remediação. | Ao escrever runbooks ou automatizar remediação. |
| 20 | [Debugging em produção](20-debugging-em-producao.md) | Método hipotético-dedutivo, comparação de casos, técnicas de baixo risco, segurança do acesso. | Ao investigar defeito em produção. |
| 21 | [Postmortem e aprendizado](21-postmortem-e-aprendizado-com-incidentes.md) | Gatilhos, fatores contribuintes, reunião, ações, quase incidentes, postmortem público. | Ao encerrar incidente ou criar a prática de revisão. |
| 22 | [Toil](22-toil.md) | Definição, medição, teto, priorização, armadilhas de automação. | Ao reduzir trabalho operacional repetitivo. |
| 23 | [Intervenções manuais seguras](23-intervencoes-manuais-seguras-em-producao.md) | Dry-run, raio de impacto, segunda pessoa, acesso emergencial, botões de parada. | Ao criar ferramenta ou procedimento que altera produção. |
| 24 | [Revisão de prontidão para produção](24-revisao-de-prontidao-para-producao.md) | Checklist, graduação por criticidade, portões, transferência de operação, catálogo. | Antes de lançar ou transferir a operação de um serviço. |
| 25 | [Métricas da operação e antipadrões](25-metricas-operacionais-e-antipadroes.md) | MTTx e suas falhas, metas perversas, saúde do plantão, maturidade, antipadrões. | Ao medir a operação ou revisar um projeto de observabilidade. |

## Ordem de leitura sugerida

- **Sistema novo, do zero**: 01, 02, 03, 04, 05, 07, 11, 12, 13, 14, 19, 24.
- **Instrumentar um serviço existente**: 02, 05, 03, 04, 07, 16.
- **Trace ou correlação quebrada**: 07, 06, 08, 09.
- **Custo ou volume de telemetria crescendo**: 08, 04, 09, 03.
- **Cardinalidade explodindo em métricas**: 04, 05, 09.
- **Definir confiabilidade e metas**: 11, 12, 14, 05, 25.
- **Ruído de alertas ou fadiga de plantão**: 13, 14, 17, 22, 25.
- **Montar plantão e resposta a incidentes**: 17, 18, 19, 21, 23.
- **Incidente em andamento**: 18, 20, 23, 19.
- **Depois do incidente**: 21, 20, 25, 22.
- **Painéis**: 10, 05, 11.
- **Jobs, filas e dependências externas**: 16, 05, 15, 14.
- **Revisão antes do lançamento ou transferência de operação**: 24, 11, 12, 13, 19, 17, 23.
- **Ferramenta ou comando que altera produção**: 23, 19, 22.
- **Avaliar a maturidade da operação**: 25, 22, 17, 24.

## Bibliografia essencial

Fontes mais citadas entre os tópicos, com URL aberta.

- Beyer et al. (org.), *Site Reliability Engineering*, Google. Capítulo 6, monitoramento, citado por quase todos os tópicos: https://sre.google/sre-book/monitoring-distributed-systems/
- Beyer et al. (org.), *Site Reliability Engineering*, outros capítulos: postmortem https://sre.google/sre-book/postmortem-culture/, incidentes https://sre.google/sre-book/managing-incidents/, plantão https://sre.google/sre-book/being-on-call/, toil https://sre.google/sre-book/eliminating-toil/, automação https://sre.google/sre-book/automation-at-google/, risco https://sre.google/sre-book/embracing-risk/
- Beyer et al. (org.), *The Site Reliability Workbook*, Google: monitoramento https://sre.google/workbook/monitoring/, SLOs https://sre.google/workbook/implementing-slos/, alertas por SLO https://sre.google/workbook/alerting-on-slos/, plantão https://sre.google/workbook/on-call/, política de error budget https://sre.google/workbook/error-budget-policy/
- Cook, "How Complex Systems Fail": https://how.complexsystems.fail/
- Majors, Fong-Jones, Miranda, *Observability Engineering* (livro não aberto; posições confirmadas por Honeycomb): https://www.honeycomb.io/blog/structured-events-are-the-basis-of-observability
- Sigelman et al., "Dapper, a Large-Scale Distributed Systems Tracing Infrastructure": https://static.googleusercontent.com/media/research.google.com/en//archive/papers/dapper-2010-1.pdf
- Kaldor et al., "Canopy: An End-to-End Performance Tracing and Analysis System": https://cs.brown.edu/~jcmace/papers/kaldor2017canopy.pdf
- Davidovič, "Incident Metrics in SRE" (relatório do Google sobre MTTx): https://static.googleusercontent.com/media/sre.google/en//static/pdf/IncidentMeticsInSre.pdf
- Bainbridge, "Ironies of Automation", via resumo de Colyer: https://blog.acolyer.org/2020/01/08/ironies-of-automation/
- Hauer et al., "Meaningful Availability" (NSDI 2020): https://www.usenix.org/conference/nsdi20/presentation/hauer
- Gregg, método USE: https://www.brendangregg.com/usemethod.html
- Allspaw, "The Infinite Hows": https://www.kitchensoap.com/2014/11/14/the-infinite-hows-or-the-dangers-of-the-five-whys/
- OpenTelemetry, especificações e conceitos (convenções semânticas, propagação, amostragem, Collector): https://opentelemetry.io/docs/concepts/observability-primer/
- Especificações abertas: W3C Trace Context https://www.w3.org/TR/trace-context/, W3C Baggage https://www.w3.org/TR/baggage/, RFC 5424 https://www.rfc-editor.org/rfc/rfc5424
- Documentação de práticas Prometheus (nomenclatura, instrumentação, alertas): https://prometheus.io/docs/practices/instrumentation/
- Amazon Builders' Library, instrumentação para visibilidade operacional: https://builder.aws.com/content/3EuxPBdIiiUhB5IK47p3O3fxhy7/instrumenting-distributed-systems-for-operational-visibility
- Guia de resposta a incidentes e boas práticas de postmortem (PagerDuty): https://docs.pagerduty.com/ops-guides/incident-response-guide
- Brandur, linhas de log canônicas: https://brandur.org/canonical-log-lines
- Julian, *Practical Monitoring* e Hidalgo, *Implementing Service Level Objectives* (livros não abertos, citados por conhecimento consolidado; ver registro de fontes).

Registro bruto das URLs abertas por tópico: [_pesquisa/fontes/observabilidade-e-operacao.md](../../_pesquisa/fontes/observabilidade-e-operacao.md).
