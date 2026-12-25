# Fontes abertas: infraestrutura-e-runtime

Registro bruto das URLs abertas na pesquisa, sem duplicatas, agrupadas por tipo. A coluna "Tópicos" usa o número do tópico em `assuntos/infraestrutura-e-runtime/`. Fontes marcadas "só resumo", "só página oficial" ou "só índice" não tiveram o texto integral lido. Páginas dos sites 12factor.net aparecem em "site", mesmo quando um tópico as classificou como blog.

## Livros

| URL | Tópicos | O que embasa |
|---|---|---|
| https://sre.google/sre-book/production-environment/ | 01 | Camadas, máquinas fungíveis, tarefas substituíveis, nome lógico, domínios de falha |
| https://infrastructure-as-code.com/book/ | 01, 15, 29 | Sumário do livro de Morris (só estrutura); ambientes floco de neve |
| https://samnewman.io/books/building_microservices_2nd_edition/ | 03, 29 | Página oficial: sumário, capítulo de deployment, crítica à expectativa sobre orquestrador (sem texto do capítulo) |
| https://sre.google/sre-book/load-balancing-frontend/ | 22 | Camadas de entrada, limites do DNS, VIPs, hash consistente, encapsulamento |
| https://sre.google/sre-book/load-balancing-datacenter/ | 22 | Relação borda/datacenter, lame duck, subsetting |
| https://sre.google/workbook/configuration-design/ | 13 | Configuração como interface, padrões seguros, validação semântica, implantação gradual |
| https://sre.google/sre-book/release-engineering/ | 28 | Rollouts graduais, builds herméticos (não trata de manutenção de plataforma) |
| https://sre.google/sre-book/simplicity/ | 29 | Complexidade essencial versus acidental |
| https://www.brendangregg.com/systems-performance-2nd-edition-book.html | 07 | Página oficial com capítulos (texto não aberto) |
| https://livebook.manning.com/book/kubernetes-in-action/chapter-14 | 07 | Sumário e introdução: reserva, limite, QoS |
| https://www.redhat.com/rhdc/managed-files/cl-oreilly-kubernetes-patterns-ebook-399085-202306-en.pdf | 06 | Kubernetes Patterns (edição gratuita): agendamento, placement, tarefas, agente por nó, inicializador |
| https://www.feistyduck.com/books/bulletproof-tls-and-pki/ | 20 | Sumário e escopo (texto não aberto) |
| https://hpbn.co/building-blocks-of-tcp/ | 18 | Handshake, partida lenta, janelas, reutilização de conexão |
| https://hpbn.co/primer-on-latency-and-bandwidth/ | 18 | Componentes da latência |
| https://hpbn.co/primer-on-web-performance/ | 19 | DNS como etapa de latência e pré-resolução |
| https://hpbn.co/transport-layer-security-tls/ | 20 | Handshake, retomada, stapling, cadeia, SNI, terminação na borda |
| https://hpbn.co/http1x/ | 21 | Keepalive, reuso de conexões, intermediários |
| https://www.google.com/books/feeds/volumes?q=isbn:9781492081654 | 18 | Catálogo de Networking and Kubernetes (só metadados) |
| https://www.google.com/books/feeds/volumes?q=isbn:9781492089834 | 30 | Registro bibliográfico do livro de Sletten (só metadados; texto não aberto) |
| https://www.google.com/books/feeds/volumes?q=isbn:9781098131684 | 12 | Catálogo de Kubernetes Patterns (só metadados) |
| https://www.google.com/books/feeds/volumes?q=%22SIGTERM%22+%22grace+period%22+%22Kubernetes+in+Action%22 | 11 | Metadados e trechos curtos sobre prazo de carência |
| https://www.google.com/books/feeds/volumes?q=isbn:9781491962190 | 26 | Catálogo de Zero Trust Networks (só metadados) |
| https://www.manning.com/books/kubernetes-in-action-second-edition | 11 | Ficha da editora |
| https://jbcodeforce.github.io/coding/release_it | 10 | Notas de estudo sobre Release It! (timeouts, disjuntor, fail fast; não trata de health checks) |
| https://www.thoughtworks.com/insights/books/infrastructure-as-code-2nd-edition | 14, 17 | Página oficial do livro de Morris: ambientes consistentes, deriva |
| https://www.thoughtworks.com/en-br/insights/books/infrastructure-as-code-2nd-edition | 16 | Página oficial do livro de Morris: mudança por expansão e contração |
| https://www.sfu.ca/~ljilja/ENSC833/News/Kurose_Ross/Chapter_4_v9.0.pdf | 27 | NAT: tabela de tradução, reescrita de endereço e porta (slides do capítulo 4) |
| https://microservices.io/book | 23 | Página do livro Microservices Patterns (capítulo não aberto) |
| https://livebook.manning.com/book/microservices-patterns/chapter-8 | 24 | Índice e introdução do capítulo 8 |
| https://www.manning.com/books/istio-in-action | 25 | Escopo do livro (só página da editora) |

## Artigos e papers

| URL | Tópicos | O que embasa |
|---|---|---|
| https://arxiv.org/abs/1609.01967 | 30 | Varghese et al.: definição e motivação da computação na borda |
| https://csrc.nist.gov/pubs/sp/800/145/final | 01 | Definição de nuvem e modelos de serviço (página-resumo) |
| https://csrc.nist.gov/pubs/sp/800/190/final | 04 | Contêiner como virtualização em nível de SO (só resumo) |
| https://arxiv.org/abs/1902.03383 | 03, 08 | Berkeley View on Serverless (só resumo) |
| https://arxiv.org/abs/1812.03651 | 03 | Hellerstein et al., crítica ao serverless (só resumo) |
| https://files.usenix.org/s3fs-public/cdn/nsdi20-paper-agache.pdf | 04, 08 | Firecracker: isolamento, VMM mínimo, partida, memória, lei de Little |
| https://ar5iv.labs.arxiv.org/html/1904.12226 | 04 | VM x contêiner como espectro, interfaces estreitas |
| https://en.wikipedia.org/wiki/Popek_and_Goldberg_virtualization_requirements | 04 | Requisitos de Popek e Goldberg (resumo secundário) |
| https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/43438.pdf | 06, 07, 28 | Borg: prioridades, cota, preempção, compressível x não compressível, atualização em rolagem |
| https://research.google/pubs/large-scale-cluster-management-at-google-with-borg/ | 07 | Resumo do paper Borg |
| https://files.usenix.org/s3fs-public/cdn/hotcloud16_burns.pdf | 06, 25 | Padrões de contêiner: auxiliar acoplado, embaixador, adaptador |
| https://www.usenix.org/system/files/conference/atc18/atc18-wang-liang.pdf | 08 | Reuso e reciclagem de instâncias, ociosidade máxima |
| https://www.cidrdb.org/cidr2019/papers/p119-hellerstein-cidr19.pdf | 08 | Críticas ao serverless: vida limitada, comunicação lenta |
| https://developer.ibm.com/articles/15-factor-applications/ | 02 | Quinze fatores e os três acrescentados |
| https://blog.phusion.nl/docker-and-the-pid-1-zombie-reaping-problem/ | 09 | PID 1, coleta de órfãos, repasse de sinais |
| https://engineeringblog.yelp.com/amp/2016/01/dumb-init-an-init-for-docker.html | 09 | PID 1 sem manipulador, armadilha do shell |
| https://builder.aws.com/content/3Ev53O39izHCtWLzp4XU6t8PC1O/implementing-health-checks | 10 | Classes de verificação, falhar aberto, espiral de sobrecarga |
| https://files.usenix.org/s3fs-public/cdn/osdi16-xu.pdf | 13 | Erros de configuração latentes, validação de partida |
| https://sigops.org/s/conferences/sosp/2015/current/2015-Monterey/printable/008-tang.pdf | 13 | Configuração como código, canário por fases, distribuição |
| https://increment.com/development/center-stage-best-practices-for-staging-environments/ | 14 | Finalidade da homologação, dimensões de paridade |
| https://www.usenix.org/legacy/publications/library/proceedings/lisa02/tech/full_papers/traugott/traugott_html/index.html | 15 | Divergência, convergência, congruência |
| https://www.usenix.org/legacy/events/lisa02/tech/full_papers/traugott/traugott_html/index.html | 16 | Mesmo artigo de Traugott e Brown; limites do convergente |
| https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_manage_service_limits_aware_quotas_and_constraints.html | 17 | Cotas versus restrições, monitoramento |
| https://web.mit.edu/Saltzer/www/publications/endtoend/endtoend.pdf | 18 | Argumento fim a fim (texto não legível) |
| https://www.rfc-editor.org/rfc/rfc9293.html | 18 | TCP: estados, MSS, keepalive |
| https://www.rfc-editor.org/rfc/rfc1034 | 19 | Hierarquia, zonas, delegação, TTL |
| https://www.rfc-editor.org/rfc/rfc2308 | 19 | Cache negativo |
| https://www.rfc-editor.org/rfc/rfc8767 | 19 | Serve-stale |
| https://www.rfc-editor.org/rfc/rfc1912 | 19 | Erros operacionais comuns de DNS |
| https://www.rfc-editor.org/rfc/rfc9156 | 19 | Minimização de QNAME |
| https://www.rfc-editor.org/rfc/rfc8446 | 20 | TLS 1.3 |
| https://www.rfc-editor.org/rfc/rfc8555 | 20 | ACME |
| https://www.rfc-editor.org/rfc/rfc5280 | 20 | Caminho de certificação, validade, CRL |
| https://www.rfc-editor.org/rfc/rfc7239 | 21 | Cabeçalho Forwarded |
| https://research.google/pubs/maglev-a-fast-and-reliable-software-network-load-balancer/ | 22 | Balanceador L4 em software (só abstract) |
| https://static.googleusercontent.com/media/research.google.com/en//archive/chubby-osdi06.pdf | 23 | Serviço de nomes, cache com invalidação, keepalive |
| https://www.cncf.io/blog/2020/03/06/the-difference-between-api-gateways-and-service-mesh/ | 24 | Gateway versus malha |
| https://csrc.nist.gov/pubs/sp/800/207/final | 26 | Zero trust (só resumo) |
| https://research.google/pubs/beyondcorp-a-new-approach-to-enterprise-security/ | 26 | Crítica ao perímetro (só resumo) |
| https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_network_topology_non_overlap_ip.html | 27 | Faixas não sobrepostas |

## Blogs

| URL | Tópicos | O que embasa |
|---|---|---|
| https://cloudscaling.com/blog/cloud-computing/the-history-of-pets-vs-cattle/ | 01 | Pets vs cattle |
| https://martinfowler.com/bliki/SnowflakeServer.html | 01, 16, 29 | Servidor floco de neve e cura por receita versionada |
| https://www.cncf.io/blog/2022/04/28/twelve-factor-app-anno-2022/ | 02 | Leitura crítica dos doze fatores |
| https://martinfowler.com/articles/serverless.html | 03, 08 | BaaS e FaaS, partida fria, limites, quando usar |
| https://blog.cloudflare.com/cloud-computing-without-containers/ | 03, 30 | Runtimes leves de borda (dados de fornecedor); isolates vs contêineres, partida a frio, limitações |
| https://lwn.net/Articles/773976/ | 04 | Perfil de ataque de contêineres x VMs |
| https://lwn.net/Articles/531114/ | 04 | Visão geral de espaços de nomes |
| https://pythonspeed.com/docker/ | 05 | Ordem de cache, múltiplos estágios |
| https://engineering.indeedblog.com/blog/2019/12/unthrottled-fixing-cpu-limits-in-the-cloud/ | 07 | Cota CFS e estrangulamento |
| https://engineering.indeedblog.com/blog/2019/12/cpu-throttling-regression-fix/ | 07 | Causa raiz e correção do defeito de cota |
| https://cloud.google.com/blog/products/containers-kubernetes/kubernetes-best-practices-resource-requests-and-limits | 07 | Reserva e limite, ordem de morte |
| https://go.dev/blog/container-aware-gomaxprocs | 07 | Limite de processador e paralelismo do runtime |
| https://blog.colinbreck.com/kubernetes-liveness-and-readiness-probes-how-to-avoid-shooting-yourself-in-the-foot/ | 10 | Dependências na prontidão, calibração |
| https://learnkube.com/graceful-shutdown | 11 | Corrida de retirada, espera de propagação |
| https://cloud.google.com/blog/products/containers-kubernetes/kubernetes-best-practices-terminating-with-grace | 11 | Sequência de término |
| https://encore.dev/articles/graceful-shutdown-containers | 11 | Ordem de desligamento, consumidores de fila |
| https://kubernetes.io/blog/2018/10/11/topology-aware-volume-provisioning-in-kubernetes/ | 12 | Criação adiada de volume (leitura parcial) |
| https://increment.com/testing/i-test-in-production/ | 14 | Limites da homologação, observabilidade |
| https://www.thoughtworks.com/en-sg/insights/blog/testing/ephemeral-testing-environments-kill-darlings | 14 | Ambientes efêmeros |
| https://gruntwork.io/blog/how-to-manage-terraform-state | 15 | Estado remoto, bloqueio, raio de impacto |
| https://martinfowler.com/bliki/InfrastructureAsCode.html | 15 | Definição de IaC |
| https://martinfowler.com/bliki/ImmutableServer.html | 16 | Servidor imutável |
| https://martinfowler.com/bliki/PhoenixServer.html | 16 | Servidor fênix |
| https://chadfowler.com/articles/trash-your-servers-and-burn-your-code.html | 16 | Imutabilidade e descartabilidade |
| https://developers.deepgram.com/docs/understanding-nat-port-exhaustion | 18 | Esgotamento de portas no NAT |
| https://blog.cloudflare.com/dns-resolver-1-1-1-1/ | 19 | Recursivo, cache, cache negativo |
| https://smallstep.com/blog/everything-pki/ | 20 | Raiz offline, CA privada, validade curta |
| https://hackernoon.com/your-certificate-monitoring-can-work-perfectly-and-you-can-still-have-an-outage | 20 | Ciclo de certificado de ponta a ponta |
| https://www.f5.com/company/blog/nginx/service-discovery-in-a-microservices-architecture | 23 | Descoberta no cliente e no servidor |
| https://samnewman.io/patterns/architectural/bff/ | 24 | BFF |
| https://philcalcado.com/2017/08/03/pattern_service_mesh.html | 25 | Evolução e definição de malha |
| https://buoyant.io/service-mesh-manifesto | 25 | O que a malha resolve e não resolve (fornecedor) |
| https://docs.cloud.google.com/docs/security/beyondprod | 26 | Confiança entre serviços por identidade |
| https://aws.amazon.com/blogs/networking-and-content-delivery/connecting-networks-with-overlapping-ip-ranges | 27 | Faixas sobrepostas (corpo truncado) |
| https://learnkube.com/kubernetes-node-size | 28 | Tamanho de nós, reserva por nó |
| https://cloudsecurityalliance.org/blog/2022/09/22/do-you-really-need-a-service-mesh | 29 | Critérios para adotar ou evitar malha |

## Sites e documentação

| URL | Tópicos | O que embasa |
|---|---|---|
| https://glossary.cncf.io/cloud-native-tech/ | 01 | Definição de nativo de nuvem |
| https://aws.amazon.com/compliance/shared-responsibility-model/ | 01 | Responsabilidade compartilhada |
| https://kubernetes.io/docs/concepts/architecture/controller/ | 01, 06 | Laço de controle, posse |
| https://12factor.net/ | 02 | Introdução e lista dos doze fatores |
| https://12factor.net/disposability | 02, 09, 11 | Descartabilidade, parada controlada |
| https://12factor.net/processes | 02, 12 | Processos sem estado |
| https://12factor.net/backing-services | 02 | Recursos anexados |
| https://12factor.net/config | 02, 13 | Configuração fora do código |
| https://12factor.net/build-release-run | 02 | Etapas e liberações imutáveis |
| https://12factor.net/dev-prod-parity | 02, 14 | Três lacunas, paridade |
| https://12factor.net/logs | 02 | Logs como fluxo de eventos |
| https://12factor.net/admin-processes | 02 | Processos administrativos |
| https://12factor.net/port-binding | 02 | Exposição por porta |
| https://12factor.net/concurrency | 02 | Concorrência por processos |
| https://12factor.net/dependencies | 02 | Dependências declaradas |
| https://12factor.net/codebase | 02 | Base de código única |
| https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree | 03 | Árvore de decisão de computação |
| https://learn.microsoft.com/en-us/azure/architecture/guide/choose-azure-container-service | 03 | Orquestrador versus contêiner gerenciado versus PaaS |
| https://docs.aws.amazon.com/wellarchitected/latest/framework/perf_compute_architecture_select_compute_solution.html | 03 | Escolha de computação por critérios (resumo curto) |
| https://man7.org/linux/man-pages/man7/namespaces.7.html | 04 | Espaços de nomes |
| https://man7.org/linux/man-pages/man7/cgroups.7.html | 04 | Grupos de controle |
| https://man7.org/linux/man-pages/man7/capabilities.7.html | 04 | Capacidades |
| https://man7.org/linux/man-pages/man2/seccomp.2.html | 04 | Filtro de chamadas de sistema |
| https://gvisor.dev/docs/ | 04 | Núcleo de aplicação em espaço de usuário |
| https://gvisor.dev/docs/architecture_guide/performance/ | 04 | Custos do sandbox |
| https://katacontainers.io/learn/ | 04 | Contêineres sobre VM |
| https://docs.docker.com/build/building/best-practices/ | 05 | Boas práticas de construção |
| https://docs.docker.com/build/building/multi-stage/ | 05 | Múltiplos estágios |
| https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html | 05 | Não-root, raiz somente leitura, segredos de construção |
| https://raw.githubusercontent.com/opencontainers/image-spec/main/spec.md | 05 | Manifesto, camadas, índice multiplataforma |
| https://reproducible-builds.org/docs/source-date-epoch/ | 05 | Reprodutibilidade |
| https://github.com/GoogleContainerTools/distroless/blob/main/README.md | 05 | Imagens sem distribuição |
| https://kubernetes.io/docs/concepts/workloads/ | 06 | Tipos de carga |
| https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/ | 06, 12 | Identidade estável, volume por réplica |
| https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/ | 06 | Afinidades e seletores |
| https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/ | 06 | Espalhamento por domínio |
| https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/ | 06 | Repulsão e tolerância |
| https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/ | 06 | Prioridade e preempção |
| https://kubernetes.io/docs/concepts/workloads/pods/init-containers/ | 06, 09 | Inicializadores |
| https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/ | 06 | Auxiliares de longa duração |
| https://kubernetes.io/docs/concepts/policy/resource-quotas/ | 06 | Cotas |
| https://kubernetes.io/docs/concepts/extend-kubernetes/operator/ | 06, 12 | Operadores |
| https://learn.microsoft.com/en-us/azure/architecture/patterns/sidecar | 06 | Quando usar e evitar auxiliar |
| https://learn.microsoft.com/en-us/azure/architecture/patterns/ambassador | 06 | Embaixador |
| https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ | 07, 12 | Reserva e limite, disco efêmero |
| https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/ | 07 | Classes de QoS |
| https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/ | 07 | Despejo por pressão no nó |
| https://docs.kernel.org/admin-guide/cgroup-v2.html | 07 | Controles de cgroup v2 |
| https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html | 07 | Detecção de contêiner no runtime Java |
| https://man7.org/linux/man-pages/man2/getrlimit.2.html | 07 | rlimits |
| https://www.kernel.org/doc/html/latest/networking/ip-sysctl.html | 07 | Portas efêmeras e parâmetros TCP |
| https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtime-environment.html | 08 | Fases do ambiente de execução |
| https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html | 08 | Limites de plataforma |
| https://docs.aws.amazon.com/lambda/latest/dg/lambda-concurrency.html | 08 | Modelo de concorrência |
| https://docs.aws.amazon.com/lambda/latest/dg/lambda-invocation.html | 08 | Síncrono versus assíncrono |
| https://docs.aws.amazon.com/lambda/latest/dg/invocation-async-error-handling.html | 08 | Retentativas implícitas, destino de falhas |
| https://docs.cloud.google.com/run/docs/container-contract | 08 | Contrato do contêiner, sinal de término |
| https://man7.org/linux/man-pages/man7/signal.7.html | 09 | Sinais |
| https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ | 09, 11 | Reinício, recuo exponencial, término |
| https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/ | 11 | Sequência de término: gancho, sinal, carência, retirada do destino em paralelo |
| https://raw.githubusercontent.com/krallin/tini/master/README.md | 09 | Init mínimo |
| https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html | 09 | Política de reinício |
| https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/ | 10 | Sondas de partida, vivacidade e prontidão |
| https://learn.microsoft.com/en-us/azure/architecture/patterns/health-endpoint-monitoring | 10 | Verificação rasa e profunda |
| https://microservices.io/patterns/observability/health-check-api.html | 10 | Padrão Health Check API |
| https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/ | 11 | Gancho de pré-término |
| https://kubernetes.io/docs/tutorials/services/pods-and-endpoint-termination-flow/ | 11 | Condições de endpoint em término |
| https://docs.aws.amazon.com/prescriptive-guidance/latest/ha-resiliency-amazon-eks-apps/lifecycle-hooks.html | 11 | Corrida sinal versus regras de rede |
| https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/operations/draining | 11 | Drenagem de proxy |
| https://kubernetes.io/docs/concepts/storage/volumes/ | 12 | Volumes efêmeros e persistentes |
| https://kubernetes.io/docs/concepts/storage/persistent-volumes/ | 12 | PV/PVC, modos de acesso |
| https://kubernetes.io/docs/concepts/storage/ephemeral-storage/ | 12 | Disco efêmero |
| https://kubernetes.io/docs/concepts/security/pod-security-standards/ | 12 | Proibição de hostPath |
| https://raw.githubusercontent.com/container-storage-interface/spec/master/spec.md | 12 | CSI |
| https://learn.microsoft.com/en-us/azure/architecture/patterns/external-configuration-store | 13 | Armazém central de configuração |
| https://kubernetes.io/docs/concepts/configuration/configmap/ | 13 | Atualização de variáveis e arquivos montados |
| https://developer.hashicorp.com/terraform/language/state | 15 | Estado |
| https://developer.hashicorp.com/terraform/language/state/locking | 15 | Bloqueio de estado |
| https://developer.hashicorp.com/terraform/language/meta-arguments/lifecycle | 15 | Bloqueio de destruição |
| https://developer.hashicorp.com/terraform/language/import | 15 | Importação |
| https://developer.hashicorp.com/terraform/tutorials/state/resource-drift | 15 | Deriva |
| https://developer.hashicorp.com/terraform/language/tests | 15 | Testes de IaC |
| https://www.openpolicyagent.org/docs/latest/ | 15 | Política como código |
| https://www.openpolicyagent.org/docs/latest/terraform/ | 15 | Validação de plano com política |
| https://www.pulumi.com/docs/iac/concepts/ | 15 | Pilha e estado desejado |
| https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_tracking_change_management_immutable_infrastructure.html | 16 | Infraestrutura imutável |
| https://docs.aws.amazon.com/whitepapers/latest/overview-deployment-options/prebaking-vs.-bootstrapping-amis.html | 16 | Bake vs fry |
| https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/organizing-your-aws-environment.html | 17 | Multiconta |
| https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/benefits-of-using-multiple-aws-accounts.html | 17 | Benefícios de múltiplas contas |
| https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/recommended-ous-and-accounts.html | 17 | Nós recomendados da hierarquia |
| https://docs.aws.amazon.com/whitepapers/latest/tagging-best-practices/tagging-best-practices.html | 17 | Rótulos (só introdução) |
| https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/ | 17 | Zonas de carga, herança |
| https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/azure-best-practices/resource-naming | 17 | Convenção de nomes |
| https://docs.cloud.google.com/architecture/landing-zones | 17 | Landing zone |
| https://docs.cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy | 17 | Hierarquia de recursos |
| https://kubernetes.io/docs/concepts/cluster-administration/networking/ | 18 | Faixas não sobrepostas, redes de sobreposição |
| https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/ | 19, 23 | DNS do agrupamento, nomes qualificados |
| https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html | 19 | Roteamento por DNS |
| https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-problems.html | 19 | Modo de último recurso |
| https://docs.oracle.com/en/java/javase/21/core/java-networking.html | 19 | Cache de DNS no runtime |
| https://letsencrypt.org/docs/challenge-types/ | 20 | Desafios ACME |
| https://letsencrypt.org/docs/revoking/ | 20 | Revogação |
| https://letsencrypt.org/2025/12/02/from-90-to-45 | 20 | Redução de validade |
| https://letsencrypt.org/2025/08/06/ocsp-service-has-reached-end-of-life | 20 | Fim do OCSP |
| https://letsencrypt.org/docs/ | 20 | Índice: staging, limites, CAA, CT |
| https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html | 20 | Versões, suítes, HSTS, mTLS |
| https://cert-manager.io/docs/trust/ | 20 | Distribuição de confiança privada |
| https://docs.tlsref.org/ | 20 | Índice de recomendações |
| https://www.haproxy.org/download/2.9/doc/proxy-protocol.txt | 21 | Protocolo de proxy |
| https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/other_features/ip_transparency | 21 | Preservação do IP do cliente |
| https://nginx.org/en/docs/http/ngx_http_proxy_module.html | 21 | Buffering, timeouts, keepalive traseiro |
| https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-load-balancer-attributes.html | 21 | Ociosidade do balanceador e 502 |
| https://docs.aws.amazon.com/elasticloadbalancing/latest/application/application-load-balancers.html | 21 | Duas conexões por requisição, X-Forwarded-For |
| https://kubernetes.io/docs/concepts/services-networking/ingress/ | 22 | Controlador de entrada, regras host/caminho |
| https://kubernetes.io/docs/concepts/services-networking/service/ | 22, 23 | Modos de exposição, endereço virtual (leitura parcial) |
| https://gateway-api.sigs.k8s.io/docs/ | 22 | Modelo por papéis |
| https://developers.cloudflare.com/fundamentals/security/protect-your-origin-server/ | 22 | Proteção da origem |
| https://microservices.io/patterns/client-side-discovery.html | 23 | Descoberta no cliente |
| https://microservices.io/patterns/server-side-discovery.html | 23 | Descoberta no servidor |
| https://microservices.io/patterns/self-registration.html | 23 | Autorregistro |
| https://microservices.io/patterns/3rd-party-registration.html | 23 | Registro por terceiro |
| https://microservices.io/patterns/service-registry.html | 23 | Registro de serviços |
| https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/ | 23 | Condições de destino |
| https://multicluster.sigs.k8s.io/concepts/multicluster-services-api/ | 23 | Serviços entre agrupamentos |
| https://developer.hashicorp.com/consul/docs/concepts/service-discovery | 23 | Catálogo e verificação de saúde |
| https://developer.hashicorp.com/consul/api-docs/features/consistency | 23 | Modos de consistência |
| https://github.com/Netflix/eureka/wiki/Eureka-at-a-glance | 23 | Lease, cache do cliente, zonas |
| https://github.com/Netflix/eureka/wiki/Understanding-Eureka-Peer-to-Peer-Communication | 23 | Disponibilidade sobre consistência |
| https://microservices.io/patterns/apigateway.html | 24 | Padrão API Gateway |
| https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-routing | 24 | Roteamento, SPOF |
| https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-aggregation | 24 | Agregação, falha parcial |
| https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-offloading | 24 | Descarregamento |
| https://learn.microsoft.com/en-us/azure/architecture/microservices/design/gateway | 24 | Opções de implementação |
| https://kubernetes.io/docs/concepts/services-networking/gateway | 24 | Modelo orientado a papéis |
| https://istio.io/latest/docs/ops/deployment/architecture/ | 25 | Arquitetura com proxy acoplado |
| https://istio.io/latest/docs/ambient/overview/ | 25 | Modelo por nó em camadas |
| https://istio.io/latest/docs/ambient/architecture/data-plane/ | 25 | Agente de nó, túnel autenticado |
| https://istio.io/latest/docs/ops/deployment/performance-and-scalability/ | 25 | CPU e memória por modelo |
| https://istio.io/latest/docs/setup/upgrade/canary/ | 25 | Atualização por revisões paralelas |
| https://linkerd.io/2.16/reference/architecture/ | 25 | Componentes do plano de controle |
| https://linkerd.io/2.16/features/ | 25 | Funções da malha |
| https://linkerd.io/2.16/features/ha/ | 25 | Alta disponibilidade do plano de controle |
| https://glossary.cncf.io/service-mesh/ | 25 | Definição de malha |
| https://kubernetes.io/docs/concepts/services-networking/network-policies/ | 26 | Isolamento de entrada e saída |
| https://docs.aws.amazon.com/wellarchitected/latest/security-pillar/protecting-networks.html | 26 | Camadas de rede (só índice) |
| https://docs.aws.amazon.com/vpc/latest/userguide/vpc-cidr-blocks.html | 26 | Planejamento de CIDR |
| https://www.cisa.gov/zero-trust-maturity-model | 26 | Maturidade zero trust (contexto) |
| https://learn.microsoft.com/en-us/azure/architecture/networking/architecture/hub-spoke | 27 | Concentrador e raios |
| https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html | 27 | NAT público e privado |
| https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html | 27 | Limites de conexões por destino |
| https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-troubleshooting.html | 27 | Inatividade e esgotamento |
| https://docs.aws.amazon.com/whitepapers/latest/aws-privatelink/what-are-vpc-endpoints.html | 27 | Ponto de acesso privado |
| https://docs.aws.amazon.com/vpc/latest/privatelink/privatelink-access-aws-services.html | 27 | DNS privado, múltiplas zonas |
| https://docs.aws.amazon.com/whitepapers/latest/building-scalable-secure-multi-vpc-network-infrastructure/welcome.html | 27 | Planejamento de IP |
| https://docs.aws.amazon.com/whitepapers/latest/building-scalable-secure-multi-vpc-network-infrastructure/transit-gateway.html | 27 | Concentrador regional |
| https://docs.aws.amazon.com/whitepapers/latest/building-scalable-secure-multi-vpc-network-infrastructure/aws-privatelink.html | 27 | Escolha entre emparelhamento, concentrador e ponto privado |
| https://docs.aws.amazon.com/whitepapers/latest/building-scalable-secure-multi-vpc-network-infrastructure/private-nat-gateway.html | 27 | NAT privado, faixas sobrepostas |
| https://docs.aws.amazon.com/whitepapers/latest/building-scalable-secure-multi-vpc-network-infrastructure/dns.html | 27 | DNS híbrido |
| https://docs.aws.amazon.com/whitepapers/latest/aws-vpc-connectivity-options/network-to-amazon-vpc-connectivity-options.html | 27 | Conectividade híbrida |
| https://docs.aws.amazon.com/vpn/latest/s2svpn/VPNTunnels.html | 27 | Túneis, banda, MTU |
| https://docs.cloud.google.com/architecture/hybrid-multicloud-patterns-and-practices | 27 | Domínios de falha em ambientes híbridos |
| https://kubernetes.io/docs/concepts/workloads/pods/disruptions/ | 28 | Interrupções, orçamento de interrupção |
| https://kubernetes.io/docs/tasks/run-application/configure-pdb/ | 28 | Configuração do orçamento |
| https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/ | 28 | Drenagem de nó |
| https://kubernetes.io/releases/version-skew-policy/ | 28 | Compatibilidade de versões |
| https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/ | 28 | Atualização do plano de controle |
| https://kubernetes.io/docs/concepts/cluster-administration/node-shutdown/ | 28 | Desligamento gracioso de nó |
| https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/spot-instance-termination-notices.html | 28 | Aviso de interrupção |
| https://learn.microsoft.com/en-us/azure/virtual-machines/spot-vms | 28 | Aviso de retirada de 30 segundos, melhor esforço |
| https://docs.cloud.google.com/compute/docs/instances/spot | 28 | Aviso prévio de 0 s por padrão ou 120 s opcional; desligamento de até 30 s |
| https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html | 28 | Gestão de mudança |
| https://component-model.bytecodealliance.org/introduction.html | 30 | Modelo de componentes, WASI 0.3 e async |
| https://developers.cloudflare.com/workers/platform/limits/ | 30 | Limites de CPU, memória, subrequisições e tamanho na borda (dados de fornecedor) |
| https://webassembly.org/docs/security/ | 30 | Sandbox, memória linear, CFI e limitações do Wasm |
| https://wasi.dev/ | 30 | WASI baseado em capacidades e marcos de versão |
| https://developers.cloudflare.com/durable-objects/concepts/what-are-durable-objects/ | 30 | Objetos com afinidade e consistência forte (dados de fornecedor) |
| https://developers.cloudflare.com/kv/concepts/how-kv-works/ | 30 | Chave-valor eventual com cache e defasagem (dados de fornecedor) |
| https://k8s.af/ | 29 | Padrões de falha em orquestradores |
| https://learn.microsoft.com/en-us/azure/architecture/antipatterns/retry-storm/ | 29 | Tempestade de repetições |
| https://learn.microsoft.com/en-us/azure/architecture/antipatterns/ | 29 | Catálogo de antipadrões |
| https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/ | 29 | Automação, IaC, implantação segura |

## Problemas relatados na pesquisa

- Tópico 30: livro de Sletten, página da O'Reilly retornou 403; só o registro bibliográfico do Google foi aberto, sem sumário nem texto. Citado como não aberto, confirmado por fontes abertas (webassembly.org, wasi.dev).
- Tópico 30: o arXiv 1609.01967 é de Varghese et al., não de Shi et al.; usado esse no lugar e anotado. O paper de Shi et al. não foi aberto.
- Tópico 30: blog da Bytecode Alliance sugerido retornou 404; blog da Fastly e Haas et al. não foram abertos.
- Tópico 30: as fontes concretas de borda são todas de um fornecedor (Cloudflare); os números são específicos dele e o texto do tópico usa termos genéricos.
- Tópico 30: links internos e o verificador de entrevistas não foram executados.
