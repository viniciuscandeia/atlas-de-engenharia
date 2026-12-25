# Fontes: entrega-continua

Registro bruto das URLs abertas durante a escrita dos 18 tópicos, sem duplicatas. Cada linha traz a URL, os tópicos que a usaram (número do arquivo em assuntos/entrega-continua) e o que ela embasa. Quando o mesmo endereço foi classificado com tipos diferentes em tópicos diferentes, ele aparece uma vez, no tipo da primeira ocorrência.

Limites conhecidos da pesquisa: o texto dos livros Continuous Delivery, Accelerate, The DevOps Handbook, Release It!, Designing Data-Intensive Applications e Building Microservices não foi aberto (citados por conhecimento consolidado, com regras confirmadas por fontes abertas); páginas da O'Reilly retornaram 403; o WebFetch devolve resumos de modelo pequeno, não o texto integral; os links antigos da Amazon Builders' Library redirecionam para builder.aws.com e constam aqui pelo destino aberto. Os problemas específicos de cada tópico ficam na seção final.

## Livros

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://continuousdelivery.com/ | 01, 06 | Página do autor de Continuous Delivery: premissa, benefícios, fazer mais vezes o que dói, releases rotineiras sem congelamentos |
| https://abseil.io/resources/swe-book/html/ch23.html | 02 | Software Engineering at Google, cap. 23: pré e pós-submissão, cabeça verde, colisão em pleno ar, responsável de build, reversão, busca binária do culpado |
| https://abseil.io/resources/swe-book/html/ch16.html | 03, 18 | SWE at Google, cap. 16: custo de ramos de desenvolvimento, ramos de release, versão única, flags; monorepo × polirrepo, fonte da verdade, propriedade |
| https://abseil.io/resources/swe-book/html/ch18.html | 05, 18 | SWE at Google, cap. 18: ferramentas como dependências, dependências fixadas por hash, sem latest, determinismo; build por tarefas × artefatos, hermeticidade, cache e execução remotos, visibilidade, dependências |
| https://abseil.io/resources/swe-book/html/ch21.html | 05, 18 | SWE at Google, cap. 21: SemVer como estimativa, Lei de Hyrum, pinning, live at head; dependências em diamante, limites do versionamento semântico, custo de importar |
| https://abseil.io/resources/swe-book/html/ch15.html | 16 | SWE at Google, cap. Deprecation: deprecação compulsória, dono, marcos, bloqueio de novos usos, desligamentos parciais crescentes |
| https://sre.google/sre-book/release-engineering/ | 04, 05, 06, 09, 12, 14 | SRE book, Release Engineering: builds herméticos, autoatendimento, política, pacotes versionados com rótulos de promoção, ramo de release com cherry-pick, rollout gradual ajustado ao risco, configuração separada do binário, portões e registro de passos |
| https://sre.google/workbook/canarying-releases/ | 08, 09, 12, 13, 14 | SRE Workbook, Canarying Releases: canário e controle, tamanho e duração, indicadores, isolamento, janelas de agregação, flags no rollback, risco de publicações |
| https://sre.google/workbook/configuration-design/ | 13 | SRE Workbook cap. 14: projeto de configuração, validação, versionamento, rollout gradual, configuração hermética |
| https://sre.google/workbook/configuration-specifics/ | 13 | SRE Workbook cap. 15: configuração domina causas de interrupção, validação, hermeticidade, distribuição |
| https://google.github.io/building-secure-and-reliable-systems/raw/ch09.html | 12 | Building Secure and Reliable Systems, cap. 9: rollback versus roll-forward, risco de reabrir vulnerabilidade, versão mínima aceitável, teste de recuperação |
| https://google.github.io/building-secure-and-reliable-systems/raw/ch14.html | 14 | BSRS cap. 14: revisão obrigatória, proveniência, política na implantação, break-glass, logs |
| https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html | 14 | BSRS cap. 5: autorização multipartidária, break-glass, auditoria |
| https://www.informit.com/articles/article.aspx?p=1621865&seqNum=3 | 04 | Trecho oficial de Continuous Delivery (Humble e Farley): build único, promover binários, parar a linha, propagação imediata |
| https://www.informit.com/articles/article.aspx?p=1621865 | 17 | Trecho do cap. 1 de Continuous Delivery: antipadrões de implantação manual, entrega tardia e configuração manual |
| https://www.pearson.com/en-us/subject-catalog/p/continuous-delivery/P200000003788/9780321601919 | 06 | Sumário e descrição de Continuous Delivery (só a página da editora) |
| https://darkcoding.net/software/continuous-delivery-my-notes/ | 08 | Notas de leitura de Continuous Delivery: blue-green, canário, rollback, expandir e contrair |
| https://databaserefactoring.com/ | 11 | Página oficial de Refactoring Databases: catálogo de refatorações (não detalha a fase de transição) |
| https://www.manning.com/books/gitops-and-kubernetes | 13 | Página oficial de GitOps and Kubernetes (sem sumário) |
| https://github.com/joelparkerhenderson/metrics/blob/master/examples/devops/accelerate_the_science_of_lean_software.md | 15 | Resumo de Accelerate |
| https://itrevolution.com/product/the-devops-handbook-second-edition/ | 15 | Página da editora de The DevOps Handbook (só escopo) |
| https://understandlegacycode.com/blog/key-points-of-kill-it-with-fire | 16 | Resenha de Kill It with Fire: desligar para investigar, religamento rápido, concluir o que se inicia (livro não aberto) |

## Artigos

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://martinfowler.com/bliki/ContinuousDelivery.html | 01 | Definição, entrega versus implantação contínua, indicadores e pré-requisitos |
| https://martinfowler.com/articles/continuousIntegration.html | 01, 02, 17 | Práticas de IC, tronco único, frequência diária, build de dez minutos, reverter build quebrado, ocultar trabalho em andamento, antipadrões |
| https://martinfowler.com/articles/feature-toggles.html | 01, 07 | Taxonomia, roteador, inversão de decisão, separação entre implantar e liberar, testes, dívida de flags, coortes consistentes |
| https://martinfowler.com/bliki/ContinuousIntegrationCertification.html | 02 | Três perguntas de certificação, teatro de IC, regra dos dez minutos |
| https://martinfowler.com/bliki/FrequencyReducesDifficulty.html | 02, 17 | Integrar com mais frequência reduz a dor e o tamanho do lote |
| https://martinfowler.com/articles/branching-patterns.html | 03, 06 | Catálogo de padrões de ramificação, custos, ramo de release, hotfix, linha principal liberável (seção de ramo de suporte não lida) |
| https://martinfowler.com/bliki/BranchByAbstraction.html | 03 | Passos do branch by abstraction |
| https://martinfowler.com/bliki/FeatureBranch.html | 03 | Custos do feature branch |
| https://martinfowler.com/bliki/DeploymentPipeline.html | 04, 05 | Estágios com confiança crescente, paralelismo, estágios manuais ou automáticos, binários do primeiro estágio, trilha de auditoria |
| https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments | 04, 08, 09, 12, 13 | Fases por tipo de fonte, ondas por região, zona e célula, tempo de observação, bloqueio por alarme, reversão automática, janelas, revisão como última aprovação, configuração no pipeline escalonado |
| https://builder.aws.com/content/3F08Mhh186qOa4VhG19egs06NJa/going-faster-with-continuous-delivery | 04, 17 | Construir uma vez e promover, pré-produção com configuração de produção, avisos que viram imposição, adoção incremental, canário e células |
| https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments | 08, 10, 11, 12 | Duas fases (preparar e ativar), maturação, backfill, ordem leitores e escritores, ponto sem volta, teste de frota mista e de ida e volta |
| https://semver.org/ | 05, 06 | Regras do SemVer 2.0.0, imutabilidade, pré-lançamento, metadados de build, depreciação |
| https://slsa.dev/spec/v1.2/build-track-basics | 05 | Níveis de build SLSA, procedência assinada, verificação pelo consumidor (v1.2) |
| https://slsa.dev/spec/v1.2/build-provenance | 05 | Campos de procedência e regras de verificação (v1.2) |
| https://engineering.fb.com/2017/08/31/web/rapid-release-at-massive-scale/ | 06 | Migração de ramo semanal para liberação contínua, canário, desacoplar flag, menos hotfixes |
| https://nvie.com/posts/a-successful-git-branching-model/ | 06 | Fluxo de release e hotfix e ressalva de 2020 sobre entrega contínua |
| https://dougseven.com/2014/04/17/knightmare-a-devops-cautionary-tale/ | 07 | Reutilização de flag, código morto, ausência de kill switch, rollback parcial |
| https://martinfowler.com/bliki/BlueGreenDeployment.html | 08 | Mecanismo de blue/green, banco, reversão |
| https://martinfowler.com/bliki/CanaryRelease.html | 08 | Coortes, convivência de versões, diferença para A/B |
| https://martinfowler.com/bliki/DarkLaunching.html | 08 | Lançamento oculto e execução paralela |
| https://cloud.google.com/blog/products/gcp/introducing-kayenta-an-open-automated-canary-analysis-tool-from-google-and-netflix | 09 | Linha de base recém-criada, juiz estatístico, escore e veredito de três vias |
| https://martinfowler.com/bliki/ParallelChange.html | 10, 11, 12 | Expandir, migrar, contrair; contração esquecida; flags; mantém o caminho de volta |
| https://martinfowler.com/articles/microservices.html | 10 | Implantação independente, leitor tolerante, versionamento como último recurso |
| https://martinfowler.com/articles/evodb.html | 11 | Migrations versionadas, fase de transição, coordenação entre times |
| https://stripe.com/blog/online-migrations | 11 | Escrita dupla, backfill, comparação de leituras, troca de escrita, remoção |
| https://www.kosli.com/blog/what-the-fca-found-when-analysing-1-million-production-changes/ | 14 | Comitês aprovam mais de 90%, lotes menores, controles no pipeline |
| https://people.uncw.edu/vetterr/classes/csc550-spring2023/The%20SPACE%20of%20Developer%20Productivity.pdf | 15 | SPACE: várias métricas, medida perceptiva, não isolar atividade (cópia em PDF de universidade) |
| https://www.hyrumslaw.com/ | 16 | Lei de Hyrum: dependência de todo comportamento observável |
| https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/anti-patterns-for-continuous-delivery.html | 17 | Antipadrões: lotes grandes, manual, build repetido, acoplamento |
| https://www.microsoft.com/en-us/research/wp-content/uploads/2018/03/build-systems.pdf | 18 | Build Systems à la Carte: escalonador e reconstrutor, rastros de verificação e construtivos, early cutoff (lido via pdftotext sobre o arquivo salvo) |
| https://www.microsoft.com/en-us/research/publication/build-systems-la-carte/ | 18 | Resumo do paper Build Systems à la Carte |

## Blogs

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://www.davefarley.net/ | 01, 17 | Implantar versus liberar, lotes pequenos e menor risco, release trains, transferências (só a página inicial) |
| https://paulhammant.com/2013/04/05/what-is-trunk-based-development/ | 03 | Definição de TBD, branch by abstraction, ramos de release |
| https://buildkite.com/blog/monorepo-ci-best-practices | 04 | Construção seletiva, grafo de dependências, pipelines dinâmicos, armadilhas, fila de integração |
| https://www.thoughtworks.com/radar/techniques/release-train | 06 | Trem de releases: benefícios, acoplamento temporal, alternativa de releases independentes |
| https://martinfowler.com/bliki/FeatureToggle.html | 07 | Flag de liberação como último recurso, pontos mínimos, remoção, configurações de teste |
| https://www.uber.com/blog/piranha/ | 07 | Limpeza automatizada de flags obsoletas e cuidado com 100% de liberação |
| https://www.getunleash.io/blog/kill-switches-best-practice | 07 | Kill switch separado, padrão desativado, minimizar kill switches permanentes |
| https://helpmetest.com/blog/shadow-testing-production-traffic-mirroring/ | 08 | Tráfego espelhado, efeitos duplicados, mitigações (blog de fornecedor, prática de campo) |
| https://redmonk.com/jgovernor/towards-progressive-delivery/ | 09 | Conceito de entrega progressiva, controle de raio de impacto, ondas por política ou região |
| https://cloud.google.com/blog/products/gcp/reliable-releases-and-rollbacks-cre-life-lessons/ | 10 | Versão de compatibilidade antes da funcionalidade, dependência r+2, monitorar por versão |
| https://martinfowler.com/bliki/TolerantReader.html | 10 | Leitor tolerante |
| https://planetscale.com/blog/backward-compatible-databases-changes | 11 | Seis passos, ordem de schema e aplicação, reversibilidade |
| https://martinfowler.com/books/continuousDelivery.html | 12 | Abordagem de pipeline do livro Continuous Delivery (página parcial, sem detalhe de rollback) |
| https://blog.cloudflare.com/5-december-2025-outage/ | 13 | Incidente por configuração global instantânea; remediações |
| https://blog.cloudflare.com/18-november-2025-outage/ | 13 | Arquivo gerado propagado globalmente sem validação, limite rígido sem tratamento |
| https://blog.cloudflare.com/fail-small-resilience-plan/ | 13 | Implantação mediada por saúde para configuração, reversão automática, break-glass |
| https://engineering.fb.com/2026/04/08/security/trust-but-canary-configuration-safety-at-scale-meta-tech-podcast/ | 13 | Canário e rollout progressivo de configuração (só a descrição do episódio) |
| https://octopus.com/blog/change-advisory-boards-dont-work | 14 | Triagem por risco, alternativas ao comitê, transição |
| https://newsletter.pragmaticengineer.com/p/code-freezes | 14 | Variantes e motivos de congelamento (parte atrás de acesso pago) |
| https://itrevolution.com/articles/measure-software-delivery-performance-four-key-metrics/ | 15 | Definições originais de Accelerate, proxies, ressalvas de medição |
| https://lethain.com/migrations/ | 16 | Playbook derisk, enable, finish; liderança prioriza; migração abandonada (via resumo do WebFetch) |
| https://www.martinfowler.com/delivery.html | 17 | Práticas de entrega e antipadrões (floco de neve, ramos longos) |
| https://fs.blog/chestertons-fence/ | 16 | Cerca de Chesterton: formulação do princípio, descobrir a razão de existir antes de remover, motivo possivelmente falho ou obsoleto; a página não nomeia a obra de Chesterton |
| https://engineering.fb.com/2014/01/07/core-infra/scaling-mercurial-at-facebook/ | 18 | Repositório único em escala, monitor de arquivos, busca sob demanda |
| https://monorepo.tools/ | 18 | Definição de monorepo, afetados, cache, execução distribuída |
| https://nx.dev/ci/features/affected | 18 | Cálculo de afetados, base em CI, arquivo de bloqueio |

## Sites e guias

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://minimumcd.org/ | 01 | Definição mínima verificável de entrega contínua, integração contínua e tronco único |
| https://minimumcd.org/minimumcd/continuous-integration/ | 02 | Atividades mínimas de IC, parar com build vermelho, itens menores que dois dias |
| https://continuousdelivery.com/principles/ | 01 | Os cinco princípios da entrega contínua |
| https://continuousdelivery.com/implementing/patterns/ | 04, 13, 17 | Build único, estágio de commit rápido, mesmo processo em todos os ambientes, teste de fumaça, configuração versionada, lotes grandes, liberação de baixo risco |
| https://continuousdelivery.com/implementing/architecture/ | 17 | Testabilidade e implantabilidade, implantação em bloco |
| https://dora.dev/capabilities/continuous-delivery/ | 01, 12, 17 | Capacidades técnicas, curva em J, alerta sobre frequência sem processo, tempo de restauração, como começar |
| https://dora.dev/capabilities/working-in-small-batches/ | 01 | Lotes pequenos e limite de tamanho |
| https://dora.dev/capabilities/trunk-based-development/ | 03 | Limiares e métricas DORA para TBD |
| https://dora.dev/capabilities/database-change-management/ | 11 | Mudança paralela, desacoplar schema da implantação, coordenação, banco compartilhado |
| https://dora.dev/capabilities/streamlining-change-approval/ | 14, 17 | Revisão por pares durante o desenvolvimento, segregação de funções, papel do comitê, risco, métricas |
| https://dora.dev/guides/dora-metrics/ | 15 | Modelo atual de cinco métricas (três de vazão, duas de instabilidade), definições, armadilhas, lote pequeno |
| https://dora.dev/capabilities/ | 15 | Lotes pequenos, entrega contínua, visibilidade do fluxo |
| https://dora.dev/research/ | 15 | Aprovação pesada piora desempenho; modelo como guia |
| https://trunkbaseddevelopment.com/ | 03 | Práticas de TBD |
| https://trunkbaseddevelopment.com/continuous-integration/ | 02 | Verificação pré e pós-integração, rapidez de notificação, ramos curtos, tabela de decisões |
| https://trunkbaseddevelopment.com/short-lived-feature-branches/ | 03 | Vida máxima e tamanho de ramos curtos |
| https://trunkbaseddevelopment.com/branch-for-release/ | 03 | Regras de ramos de release e manutenção |
| https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue | 02 | Funcionamento da fila de merge, grupos, paralelismo e tratamento de falhas |
| https://calver.org/ | 05 | Versionamento por calendário, quando usar, limites |
| https://reproducible-builds.org/docs/definition/ | 05, 18 | Definição de build reprodutível e verificação por hash |
| https://reproducible-builds.org/docs/source-date-epoch/ | 05, 18 | Instante derivado da revisão e fontes de não determinismo; variável padronizada de data-fonte |
| https://reproducible-builds.org/docs/ | 18 | Fontes de variância (apenas títulos) |
| https://bazel.build/remote/caching | 18 | Cache remoto, envenenamento, causas de cache ruim |
| https://bazel.build/basics/hermeticity | 18 | Hermeticidade |
| https://bazel.build/remote/rbe | 18 | Execução remota |
| https://git-scm.com/docs/partial-clone | 18 | Clone parcial |
| https://git-scm.com/docs/git-sparse-checkout | 18 | Checkout esparso, modo cone |
| https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners | 18 | Arquivo de donos, imposição de revisão |
| https://kubernetes.io/releases/patch-releases/ | 06 | Cadência mensal de correções, fases de suporte, fim de vida, critérios de cherry-pick (exemplo, consultado em 2026-12-02) |
| https://kubernetes.io/releases/version-skew-policy/ | 06 | Número fixo de versões mantidas e compatibilidade entre versões |
| https://keepachangelog.com/en/1.1.0/ | 06 | Princípios e formato de changelog |
| https://www.conventionalcommits.org/en/v1.0.0/ | 06 | Convenção de commit e mapeamento para versão |
| https://openfeature.dev/specification/sections/flag-evaluation | 07 | Valor padrão obrigatório, avaliação que nunca lança, razão e código de erro |
| https://openfeature.dev/specification/sections/providers | 07 | Razões de resolução, estados do provedor, inicialização, cache |
| https://openfeature.dev/specification/sections/evaluation-context | 07 | Chave de direcionamento e precedência do contexto |
| https://confidence.spotify.com/glossary/sticky-assignments | 07 | Atribuição determinística versus persistida, sal por flag, ampliação por faixas |
| https://spinnaker.io/docs/guides/user/canary/judge | 09 | Classificação por intervalo de confiança contra faixa de tolerância, indicadores críticos, ausência de dados |
| https://newsletter.pragmaticengineer.com/p/building-resilient-systems-with-sam | 10 | Definição de implantabilidade independente (Newman); página de podcast com pouco detalhe |
| https://docs.aws.amazon.com/whitepapers/latest/blue-green-deployments/best-practices-for-managing-data-synchronization-and-schema-changes.html | 11 | Duas ordens de schema, leitura tolerante, risco do destrutivo |
| https://sre.google/workbook/incident-response/ | 12 | Mitigar antes de diagnosticar, rollback como mitigação genérica |
| https://opengitops.dev/ | 13 | Quatro princípios GitOps, reconciliação, desvio |
| https://docs.aws.amazon.com/prescriptive-guidance/latest/strategy-devops-value-stream-mapping/create-value-stream-map.html | 15 | Mapeamento do fluxo de valor, LT, PT, %C/A, gargalos |
| https://en.wikipedia.org/wiki/Brownout_(software_engineering) | 16 | Brownouts e scream test na deprecação |
| https://developer.hashicorp.com/well-architected-framework/optimize-systems/lifecycle-management/decommission-infrastructure | 16 | Inventário, dependências, remoção em fases, backups, verificação, órfãos |
| https://docs.aws.amazon.com/prescriptive-guidance/latest/migration-app-retirement-best-practices/best-practices.html | 16 | Dependências, comunicação, desligamento controlado, ferramentas operacionais, nomes, dados, backups, licenças |
| https://learn.microsoft.com/mt-mt/azure/cloud-adoption-framework/migrate/decommission-source-workload | 16 | Critérios de descomissionamento e período de fallback |
| https://en.wikipedia.org/wiki/Wikipedia:Chesterton%27s_fence | 16 | Ensaio sobre a cerca de Chesterton: origem em *The Thing* (1929), capítulo "The Drift from Domesticity", aplicação (pesquisar o histórico antes de remover) e limites (não define quanta investigação basta) |

## Problemas e limites por tópico

- 01: texto dos livros não aberto; minimumcd.org/minimumcd/ veio vazia (usada a raiz); de davefarley.net só a página inicial; autoria de Hodgson no artigo de feature toggles não confirmada na página.
- 02: livro Continuous Delivery e livro de Duvall não consultados; Google Testing Blog não aberto; limiar de "mais de três pessoas" vem de trunkbaseddevelopment.com.
- 03: Continuous Delivery só visto em listagem; cap. de SWE at Google aberto atende o mínimo de livro.
- 04: Grokking Continuous Delivery (403) e livros de Farley não lidos; meta de 5 a 10 minutos do estágio de commit veio de resumo de busca; regras de idempotência, reentrância e exclusão mútua vêm de prática consolidada, sem fonte aberta direta.
- 05: Continuous Delivery não aberto; SLSA citada na v1.2, a atual.
- 06: texto de Continuous Delivery inacessível (PDF bloqueado, O'Reilly 403); Release It! só por conhecimento consolidado; seção de ramo de suporte do artigo de Fowler truncada; dados do Kubernetes servem só de exemplo.
- 07: nenhum livro aberto (O'Reilly 403, PDF 404); Hodgson e Echagüe, Humble e Farley, Nygard citados por conhecimento consolidado; trunkbaseddevelopment.com não verificável nesse tópico.
- 08: Continuous Delivery embasado por notas de leitura; Release It! e Netflix Technology Blog não abertos; blog de espelhamento é de fornecedor.
- 09: ACM Queue e blog da Netflix (403) não abertos; fórmula de tamanho de amostra é derivação estatística elementar, não de fonte; valores de ondas vêm de um único artigo.
- 10: DDIA e Building Microservices (O'Reilly 403, samnewman.io 404) por conhecimento consolidado; tipo site é página de podcast.
- 11: Continuous Delivery cap. 12 não lido (403); databaserefactoring.com não cobre transição; artigo da Stripe não fala de flags.
- 12: Continuous Delivery cap. 10 não aberto; Release It! não consultado; DORA só aproveitada para tempo de restauração; número do cap. 16 do Workbook vem de conhecimento próprio; o arquivo do tópico foi alterado em disco após a última leitura do redator.
- 13: capítulos de GitOps and Kubernetes (403) não abertos; glossário OpenGitOps 404; página do Meta é só descrição de episódio.
- 14: página de aprovação de mudança de continuousdelivery.com 404; Accelerate e The DevOps Handbook não abertos; artigo Pragmatic Engineer parcialmente pago; sem fonte aberta para prazo de retenção de registros; fatos de congelamento vêm de relatos de prática.
- 15: Fowler FourKeyMetrics 404 e ACM/CACM 403; faixas numéricas elite e baixo omitidas; valores do exemplo de mapa de fluxo de valor são fictícios.
- 16: cap. 8 de Kill It with Fire e livro de Newman não acessados; martinfowler.com devolveu 403 nesse tópico; lethain.com lida via resumo; cerca de Chesterton: *The Thing* não aberto, obra e capítulo só pelo ensaio da Wikipedia.
- 17: minimumcd.org e practices.minimumcd.org abertos sem texto útil (árvore interativa), não embasam regra; Accelerate e Release It! não abertos; dzone.com 403; trecho do InformIT com mapeamento parcialmente inferido.
- 18: CACM (Potvin e Levenberg) retornou HTTP 403 e Jaspan et al. (ICSE-SEIP 2018) retornou 404, ambos não abertos nem citados; Continuous Delivery não aberto (citado por conhecimento consolidado, regras confirmadas pelo cap. 16 do livro do Google); PDF de Build Systems à la Carte legível só via pdftotext local sobre o arquivo salvo pelo WebFetch; reproducible-builds.org/docs/ lista fontes de variância só como títulos, detalhes vêm de conhecimento geral; página do Bazel sobre execução remota não detalha requisitos nem armadilhas, pontos vindos do cap. 18 do livro do Google; vendoring dentro do repositório tratado pelo cap. 18, o cap. 21 não o discute separadamente.
