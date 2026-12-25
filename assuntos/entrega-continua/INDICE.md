---
assunto: "entrega-continua"
resumo: "Como levar mudanças do commit à produção com frequência, segurança e reversibilidade: integração, ramificação, pipeline, artefatos, implantação, flags, migrations, rollback, governança e métricas."
quando_ler: "Ao desenhar ou auditar o caminho de uma mudança até a produção, ao escolher estratégia de implantação, ramificação ou reversão, ao planejar mudança de schema ou configuração, ao escolher estratégia de repositório e sistema de build, ou ao diagnosticar entrega lenta, arriscada ou manual."
---

# Entrega contínua: índice

Este índice orienta agentes de IA. Leia as regras-núcleo primeiro, depois abra só os tópicos que o cenário exigir. Cada tópico traz as 7 seções do modelo, com regras numeradas, decisões, antipadrões e exemplo agnóstico.

## Regras-núcleo

1. DEVE manter a linha principal sempre implantável e tratar pipeline vermelho como parada de linha. Porque trabalho novo sobre base quebrada multiplica o custo do conserto. Ver [01](01-fundamentos-de-entrega-continua.md) e [02](02-integracao-continua.md).
2. DEVE integrar na linha principal ao menos uma vez por dia, com ramos curtos (até cerca de dois dias, um autor) e trabalho incompleto oculto por flag ou abstração. Porque ramo longo adia a dor e a torna maior. Ver [02](02-integracao-continua.md) e [03](03-trunk-based-development-e-estrategias-de-ramificacao.md).
3. DEVE ter um único caminho automatizado até a produção, sem passo manual entre commit e produção. Porque passo manual é fonte de variação, atraso e erro. Ver [04](04-pipeline-de-implantacao.md) e [17](17-antipadroes-e-criterios-de-escolha-em-entrega.md).
4. DEVE construir o artefato uma só vez e promover o mesmo artefato (mesmo digest), imutável, até a produção; configuração fica fora dele. Porque reconstruir por ambiente invalida o que foi testado. Ver [04](04-pipeline-de-implantacao.md) e [05](05-versionamento-e-gestao-de-artefatos.md).
5. DEVE separar implantar (técnico) de liberar (negócio) com flags, e tratar flag como mudança de produção, com dono, expiração, kill switch, padrão seguro e remoção. Porque flag sem ciclo de vida vira dívida e incidente. Ver [01](01-fundamentos-de-entrega-continua.md) e [07](07-feature-flags.md).
6. DEVE presumir coexistência de versões em toda implantação e garantir compatibilidade nos dois sentidos de todo estado compartilhado (dado, mensagem, cache, sessão, protocolo). Porque durante a troca há versão antiga e nova em execução. Ver [08](08-estrategias-de-implantacao.md) e [10](10-compatibilidade-entre-versoes-durante-a-implantacao.md).
7. DEVE decompor mudança incompatível em fases (preparar ou expandir, migrar, ativar, contrair), cada uma reversível; leitores avançam antes dos escritores e a remoção física vem por último. Porque assim nenhuma implantação depende da outra para funcionar. Ver [10](10-compatibilidade-entre-versoes-durante-a-implantacao.md) e [11](11-migrations-sem-downtime-coordenadas-com-a-implantacao.md).
8. DEVE expor mudança em ondas pela menor unidade observável, comparar canário e controle simultâneos, observar por tempo e volume mínimos e bloquear ondas com alarme ativo ou sem dados. Porque limita o raio de impacto e troca opinião por dado. Ver [09](09-entrega-progressiva-e-verificacao-pos-implantacao.md).
9. DEVE definir o caminho de volta antes de implantar: artefato anterior disponível, reversibilidade classificada, rollback testado de forma rotineira; mitigar antes de diagnosticar. Porque o tempo de recuperação é objetivo de projeto. Ver [12](12-rollback-e-roll-forward.md).
10. DEVE implantar e reverter por identificador imutável (digest), nunca por rótulo mutável, e registrar a tupla (artefato, configuração) de cada implantação. Porque só assim a produção é rastreável até o commit. Ver [05](05-versionamento-e-gestao-de-artefatos.md).
11. DEVE tratar configuração, flag e dado de referência como mudança de produção: revisão, validação, propagação em etapas, reversão automática por sinal de saúde e última configuração válida no consumidor. Porque propagação global instantânea causa as maiores interrupções. Ver [13](13-implantacao-declarativa-e-entrega-de-configuracao.md).
12. DEVERIA preferir implantação por reconciliação de estado desejado versionado e tratar alteração manual como desvio. Porque o estado declarado fica como única interface de mudança. Ver [13](13-implantacao-declarativa-e-entrega-de-configuracao.md).
13. DEVE aplicar controle de mudança no pipeline (revisão por pares, segregação de funções, trilha gerada pelo pipeline, emergência como variante do caminho normal) e EVITAR comitê externo e congelamento total. Porque aprovação externa não reduz falha e aumenta lote e espera. Ver [14](14-governanca-de-mudancas.md).
14. DEVE medir as cinco métricas de entrega juntas (três de vazão, duas de instabilidade), por serviço, a partir de eventos do pipeline, e EVITAR meta, ranking ou avaliação individual com elas. Porque métrica vira alvo e perde valor (Goodhart). Ver [15](15-metricas-e-melhoria-do-fluxo-de-entrega.md).
15. DEVERIA reduzir o tamanho do lote antes de aumentar a frequência, e automatizar e testar antes de acelerar a implantação. Porque lote pequeno melhora velocidade e estabilidade juntas; frequência sem processo só amplia o dano. Ver [01](01-fundamentos-de-entrega-continua.md) e [15](15-metricas-e-melhoria-do-fluxo-de-entrega.md).
16. DEVE descomissionar com dono, prazo, descoberta empírica de dependentes, redução gradual e desligamento reversível antes da remoção. Porque o inventário declarado omite consumidores reais. Ver [16](16-descomissionamento-de-sistemas.md).
17. DEVERIA justificar cada prática sofisticada por sinal observável de dano e adotar a partir do processo atual, um passo por vez, na ordem de alavancagem. Porque excesso de processo custa tanto quanto a falta. Ver [17](17-antipadroes-e-criterios-de-escolha-em-entrega.md).
18. DEVE declarar todas as entradas de cada ação de build e executá-las isoladas, e só habilitar cache remoto depois de o build ser hermético e determinístico, com escrita restrita ao CI de ramo protegido. Porque cache sobre build não hermético serve resultado errado ou envenenado a todos. Ver [18](18-sistemas-de-build-e-estrategia-de-repositorio.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de entrega contínua](01-fundamentos-de-entrega-continua.md) | Níveis, lotes pequenos, implantar versus liberar, princípios, pré-requisitos. | Antes de escolher pipeline, estratégia ou ramificação. |
| 02 | [Integração contínua como prática](02-integracao-continua.md) | Disciplina de integração diária, build rápido, build quebrado, fila de integração. | Ao definir como a equipe integra ou ao ver o build lento ou quebrado. |
| 03 | [Trunk-based development e estratégias de ramificação](03-trunk-based-development-e-estrategias-de-ramificacao.md) | Ramos curtos, custo de ramos longos, branch by abstraction, ramos de release. | Ao definir política de ramos ou planejar mudança estrutural grande. |
| 04 | [Pipeline de implantação](04-pipeline-de-implantacao.md) | Estágios por custo, portões, build único, pipeline como código, idempotência, repositório único. | Ao desenhar ou revisar o pipeline, ou quando ele fica lento ou instável. |
| 05 | [Versionamento e gestão de artefatos](05-versionamento-e-gestao-de-artefatos.md) | Imutabilidade, digest, esquemas de versão, rastreabilidade, reprodutibilidade, retenção. | Ao definir como se nomeia, guarda, promove e rastreia o artefato. |
| 06 | [Gestão de releases e suporte a múltiplas versões](06-gestao-de-releases.md) | Cadência, prontidão, changelog, hotfix, retroporte, política de suporte. | Ao definir cadência, notas de versão, hotfix ou suporte a várias versões. |
| 07 | [Feature flags](07-feature-flags.md) | Taxonomia, ponto de decisão, atribuição, padrão seguro, kill switch, remoção. | Ao introduzir, desenhar ou limpar flags. |
| 08 | [Estratégias de implantação](08-estrategias-de-implantacao.md) | Recriação, gradual, blue/green, canário, espelhado, anéis; banco, filas e agendamentos. | Ao escolher como colocar uma versão nova em produção. |
| 09 | [Entrega progressiva e verificação pós-implantação](09-entrega-progressiva-e-verificacao-pos-implantacao.md) | Ondas, tempo de observação, análise de canário, bloqueio por alarme, automação. | Ao definir ondas, limiares e promoção ou aborto automáticos. |
| 10 | [Compatibilidade entre versões durante a implantação](10-compatibilidade-entre-versoes-durante-a-implantacao.md) | Compatibilidade bidirecional, duas fases, ordem produtor e consumidor. | Ao mudar formato de dado, mensagem ou protocolo, ou ordenar implantações. |
| 11 | [Migrations sem downtime coordenadas com a implantação](11-migrations-sem-downtime-coordenadas-com-a-implantacao.md) | Expandir, migrar, contrair; escrita dupla; ponto sem volta; vários consumidores do banco. | Ao planejar mudança de schema incompatível. |
| 12 | [Rollback e roll-forward](12-rollback-e-roll-forward.md) | Reverter ou corrigir avançando, reversibilidade, gatilhos automáticos, tempo de recuperação. | Ao desenhar o caminho de volta ou decidir durante um incidente. |
| 13 | [Implantação declarativa e entrega de configuração](13-implantacao-declarativa-e-entrega-de-configuracao.md) | Reconciliação, desvio, configuração como mudança, propagação global. | Ao decidir onde vive o estado de implantação ou como propagar configuração. |
| 14 | [Governança de mudanças em produção](14-governanca-de-mudancas.md) | Aprovação por pares, segregação de funções, risco, congelamentos, emergência, trilha. | Ao responder auditoria, propor congelamento ou definir o caminho de emergência. |
| 15 | [Métricas e melhoria do fluxo de entrega](15-metricas-e-melhoria-do-fluxo-de-entrega.md) | Cinco métricas, mapa do fluxo de valor, instrumentação, armadilhas de uso. | Ao medir a capacidade de entrega ou investigar demora até a produção. |
| 16 | [Descomissionamento de sistemas](16-descomissionamento-de-sistemas.md) | Dependentes, migração de consumidores, brownouts, desligamento reversível, resíduos. | Ao retirar sistema, serviço ou funcionalidade de produção. |
| 17 | [Antipadrões e critérios de escolha em entrega](17-antipadroes-e-criterios-de-escolha-em-entrega.md) | 14 antipadrões, matriz por perfil, conjunto mínimo, ordem de adoção. | Como auditoria do processo ou ao decidir se uma prática se justifica. |
| 18 | [Sistemas de build e estratégia de repositório](18-sistemas-de-build-e-estrategia-de-repositorio.md) | Monorepo, polirrepo e híbrido, build hermético e reprodutível, cache e execução remotos, alvos afetados, versão única, donos de diretório, escala do controle de versão. | Ao escolher estrutura de repositórios, ao acelerar ou tornar confiável o build, ou ao ver build lento, não reprodutível ou dependências divergentes. |

## Ordem de leitura sugerida

- Sistema novo ou processo manual a automatizar: 01, 17, 02, 03, 04, 05, 08, 12.
- Auditoria do processo de entrega: 17, 01, 15, 04, 14.
- Pipeline lento ou instável: 04, 18, 02, 15, 17.
- Build quebrado, ramos longos ou conflitos frequentes: 02, 03, 07.
- Mudança de schema, formato de dado ou mensagem: 10, 11, 08, 12.
- Implantação arriscada ou incidente após implantar: 09, 12, 08, 07, 13.
- Escolher estratégia de implantação: 08, 09, 10, 12, 17.
- Propagar configuração, flag ou dado de referência: 13, 07, 09, 12.
- Crescimento de equipes, serviços ou volume de mudanças: 04, 18, 05, 06, 14, 15.
- Escolher estrutura de repositórios ou tornar o build reprodutível e cacheável: 18, 04, 05, 03.
- Exigência de auditoria ou segregação de funções: 14, 05, 04.
- Suportar mais de uma versão ou cadência de release: 06, 03, 05, 16.
- Retirar sistema ou funcionalidade: 16, 08, 12, 14.

## Bibliografia essencial

Livros:

- Humble, Farley. Continuous Delivery. Citado por conhecimento consolidado em vários tópicos; apoio aberto em https://continuousdelivery.com/ e https://continuousdelivery.com/implementing/patterns/
- Beyer et al. Site Reliability Engineering, cap. Release Engineering: https://sre.google/sre-book/release-engineering/
- Beyer et al. The Site Reliability Workbook, cap. Canarying Releases: https://sre.google/workbook/canarying-releases/
- Beyer et al. The Site Reliability Workbook, caps. de configuração: https://sre.google/workbook/configuration-design/ e https://sre.google/workbook/configuration-specifics/
- Winters et al. Software Engineering at Google, caps. 15, 16, 18, 21, 23: https://abseil.io/resources/swe-book/html/ch23.html (e demais capítulos em abseil.io)
- Adkins et al. Building Secure and Reliable Systems, caps. 5, 9 e 14: https://google.github.io/building-secure-and-reliable-systems/raw/ch09.html
- Forsgren, Humble, Kim. Accelerate. Citado por conhecimento consolidado; apoio em https://itrevolution.com/articles/measure-software-delivery-performance-four-key-metrics/

Artigos e guias:

- Fowler, Continuous Delivery: https://martinfowler.com/bliki/ContinuousDelivery.html
- Fowler, Continuous Integration: https://martinfowler.com/articles/continuousIntegration.html
- Fowler, Feature Toggles: https://martinfowler.com/articles/feature-toggles.html
- Fowler, Patterns for Managing Source Code Branches: https://martinfowler.com/articles/branching-patterns.html
- Fowler, Deployment Pipeline: https://martinfowler.com/bliki/DeploymentPipeline.html
- Fowler, Parallel Change: https://martinfowler.com/bliki/ParallelChange.html
- Amazon Builders' Library, Automating safe, hands-off deployments: https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments
- Amazon Builders' Library, Ensuring rollback safety during deployments: https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments
- DORA, capacidades técnicas e métricas: https://dora.dev/capabilities/continuous-delivery/ e https://dora.dev/guides/dora-metrics/
- Trunk Based Development: https://trunkbaseddevelopment.com/
- Minimum CD: https://minimumcd.org/
- SLSA, procedência de build: https://slsa.dev/spec/v1.2/build-provenance
- Cloudflare, incidentes de configuração global: https://blog.cloudflare.com/18-november-2025-outage/
- Mokhov, Mitchell, Peyton Jones. Build Systems à la Carte: https://www.microsoft.com/en-us/research/wp-content/uploads/2018/03/build-systems.pdf
- Bazel, hermeticidade e cache remoto: https://bazel.build/basics/hermeticity e https://bazel.build/remote/caching
- Reproducible Builds, definição: https://reproducible-builds.org/docs/definition/
- monorepo.tools, visão geral de monorepo: https://monorepo.tools/
- Git, clone parcial e checkout esparso: https://git-scm.com/docs/partial-clone e https://git-scm.com/docs/git-sparse-checkout

Fontes completas, por tipo e por tópico, em `_pesquisa/fontes/entrega-continua.md`.
