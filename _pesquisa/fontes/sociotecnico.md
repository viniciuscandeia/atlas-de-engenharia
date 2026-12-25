# Fontes: sociotecnico

Registro bruto das URLs abertas durante a escrita dos 23 tópicos, sem duplicatas. Cada linha traz a URL, os tópicos que a usaram (número do arquivo em assuntos/sociotecnico) e o que ela embasa. Quando o mesmo endereço foi classificado com tipos diferentes em tópicos diferentes, ele aparece uma vez, no tipo mais forte atribuído (ordem: livro, artigo, blog, site).

Limites conhecidos da pesquisa: livros como Team Topologies, The Mythical Man-Month, Accelerate, Building Microservices e Peopleware quase nunca tiveram o texto aberto (só página da editora, amostra, resenha ou resumo secundário); páginas da O'Reilly, ACM e vários sites retornaram 403 ou 404; PDFs escaneados (Naur, Trist e Bamforth) ficaram ilegíveis e foram substituídos por resumos de terceiros; o WebFetch devolve resumos de modelo pequeno. Os problemas específicos de cada tópico estão na seção final.

## Livros

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://martinfowler.com/bliki/TeamTopologies.html | 01, 04, 05, 06 | 01: resenha técnica de Team Topologies: metamodelo, carga cognitiva, plataforma (texto do livro não aberto); 04: plataforma reduz carga dos times de fluxo; times full-stack sobrecarregados; subsistema complicado; 05: tipos, modos e ressalvas do modelo; 06: time alinhado ao fluxo, ciclo de vida completo, carga cognitiva |
| https://herbertograca.com/2018/09/19/7-why-did-the-tower-of-babel-fail/ | 02 | resenha de Brooks cap. 7: comunicação, papéis, interfaces (livro não aberto) |
| https://teamtopologies.com/book | 02, 05, 09 | 02: página oficial do livro Team Topologies: relação entre times e arquitetura; 05: página oficial: carga cognitiva, agrupamento de plataforma, modelo evolutivo; 09: estrutura de times evolutiva, carga cognitiva (página oficial) |
| https://lethain.com/notes-philosophy-software-design/ | 04 | Ousterhout: complexidade, sintomas, módulos profundos |
| https://www.manning.com/books/the-programmers-brain | 04 | Hermans: memória de trabalho, sobrecarga em código complexo, onboarding |
| https://itrevolution.com/wp-content/uploads/2022/06/TTOP_excerpt.pdf | 05 | amostra oficial de Team Topologies (prefácio, caps. 1-3): time de 5-9 pessoas, API do time, uso ingênuo de Conway |
| https://abseil.io/resources/swe-book/html/ch09.html | 06, 23 | 06: OWNERS por diretório, herança aditiva, donos como zeladores, aprovação e transferência; 23: cap. 9: revisão de código, mudanças pequenas, donos, automação |
| https://samnewman.io/patterns/organizational/orphaned-service/ | 06 | serviço órfão: definição e causas (Building Microservices, via página do autor) |
| https://courses.cs.duke.edu/compsci408/fall16/readings/mythical_man_month.pdf | 07 | Brooks cap. 2: n(n-1)/2, tarefas particionáveis, treinamento e intercomunicação (material de curso) |
| https://abseil.io/resources/swe-book/html/ch16.html | 07 | cap. 16: regra da versão única, repositório único, mudanças em larga escala entre times |
| https://staffeng.com/book | 10 | estrutura do livro de Larson e guias gratuitos |
| https://www.google.com/books/feeds/volumes?q=isbn:9781098118730 | 10 | escopo do livro de Reilly (metadados) |
| https://rahuljha.github.io/2021/07/30/the-tech-lead-role-notes-from-The-Manager's-Path.html | 10 | notas do capítulo de tech lead de Fournier |
| https://dev.to/danlebrero/book-notes-turn-the-ship-around-4l0c | 10 | resumo de Marquet: controle, competência, clareza |
| https://en.wikipedia.org/wiki/Peopleware:_Productive_Projects_and_Teams | 11 | visão geral de Peopleware (resenha secundária) |
| https://itrevolution.com/wp-content/uploads/2022/06/RTIW_Excerpt.pdf | 12 | Remote Team Interactions Workbook (amostra): API de time, dependências, mensagens autocontidas |
| https://abseil.io/resources/swe-book/html/ch07.html | 13 | GSM, triagem de medição, quantitativo vs qualitativo, armadilhas de medir indivíduos |
| https://abseil.io/resources/swe-book/html/ch11.html | 14 | testes rápidos, determinismo, testes intermitentes |
| https://dev.to/markadel/modern-software-engineering-chapter-4-8-summary-41fp | 14 | Farley: feedback e passos pequenos (resumo por capítulo) |
| https://abseil.io/resources/swe-book/html/ch03.html | 15, 16, 17 | 15: onboarding, fricção do desenvolvedor, documentação junto ao código; 16: mentor, ramp-up de seis meses, revisão do primeiro commit, novatos corrigem docs; 17: cap. 3: ilhas de informação, SPOF, conhecimento humano vs escrito, revisão como difusão |
| https://abseil.io/resources/swe-book/html/ch25.html | 15 | contêineres como abstração do ambiente (tangencial) |
| https://www.google.com/books/feeds/volumes?q=isbn:9780131177055 | 16 | ficha de Working Effectively with Legacy Code |
| https://abseil.io/resources/swe-book/html/ch02.html | 17 | cap. 2: fator ônibus, responsável principal e secundário, compartilhar cedo |
| https://en.wikipedia.org/wiki/Value_sensitive_design | 19 | resumo secundário de Value Sensitive Design: partes diretas e indiretas, tensões |
| https://en.wikipedia.org/wiki/Weapons_of_Math_Destruction | 19 | resumo secundário de O'Neil: opacidade, escala, difícil contestação |
| https://en.wikipedia.org/wiki/Design_justice | 19 | definição de justiça de design (apoio parcial a Design Justice) |
| https://hls.harvard.edu/today/algorithms-and-their-unintended-consequences-for-the-poor | 20 | Automating Inequality: casos de Indiana, Los Angeles e Allegheny (entrevista) |
| https://www.scientificamerican.com/blog/roots-of-unity/review-weapons-of-math-destruction/ | 20 | Weapons of Math Destruction: opacidade, escala, dano (resenha) |
| https://www.deceptive.design/book/contents | 21 | índice do livro Deceptive Patterns (só sumário) |
| https://itrevolution.com/product/team-topologies/ | 22 | descrição de Team Topologies |
| https://lethain.com/accelerate-developer-productivity/ | 22 | quatro medidas do Accelerate (resumo do blog) |

## Artigos

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://nrinaudo.github.io/articles/programming_as_theory_building.html | 01 | Naur: programa como teoria, morte do programa, rotatividade e terceirização |
| https://explore.psychsafety.com/n/trist-bamforth-1951.md | 01 | Trist e Bamforth 1951: grupos autogeridos, otimização conjunta (resumo interpretativo) |
| https://pages.cs.wisc.edu/~remzi/Naur.pdf | 01 | PDF original de Naur aberto, só imagem sem texto extraível; não usado como base |
| https://www.melconway.com/Home/Committees_Paper.html | 02, 03 | 02: enunciado original, homomorfismo, viés inevitável, escala e flexibilidade; 03: homomorfismo, decisões iniciais, custo de reorganizar |
| https://dash.harvard.edu/bitstream/handle/1/34403525/maccormack,baldwin,rusnak_exploring-the-duality.pdf | 02 | pares de produtos, custo de propagação, organização fracamente acoplada mais modular |
| https://dash.harvard.edu/bitstream/1/33785675/1/colfer,baldwin_mirroring-hypothesis.pdf | 02 | revisão de 142 estudos, espelhamento parcial, quebra do espelho |
| https://www.cs.umd.edu/users/basili/publications/proceedings/P125.pdf | 02 | métricas organizacionais e precisão/revocação vs métricas de código |
| https://arxiv.org/pdf/2105.08198 | 02 | congruência sociotécnica sem relação com bugs/churn em 25 projetos abertos |
| https://en.wikipedia.org/wiki/Cognitive_load | 04 | Sweller 1988: carga intrínseca, extrínseca e pertinente (resumo secundário) |
| https://jeremiahlee.com/posts/failed-squad-goals/ | 05, 22 | 05: críticas ao modelo de squads/tribos: aspiracional, dependências, matriz; 22: falhas do modelo Spotify, cópia de modelo |
| https://www.infoq.com/articles/book-review-team-topologies | 05 | entrevista com os autores: silos funcionais, times longevos, plataforma, habilitador |
| https://www.microsoft.com/en-us/research/?p=161465 | 06 | Bird et al. 2011, ownership e falhas |
| https://neverworkintheory.org/2011/09/05/dont-touch-my-code.html | 06 | correlações, definições e ressalvas do estudo de Bird et al. |
| https://www.microsoft.com/en-us/research/publication/code-ownership-and-software-quality-a-replication-study/ | 06 | replicação confirmando ownership e qualidade |
| https://www.st.cs.uni-saarland.de/edu/empirical-se/2006/PDFs/herbsleb03.pdf | 07, 12 | 07: mudanças entre locais levam cerca de 2,5 vezes mais tempo; mecanismos; interdependência persistente; 12: razão de cerca de 2,5 vezes no tempo de itens distribuídos, interdependência persistente |
| https://tag-app-delivery.cncf.io/whitepapers/platforms/ | 08 | definição, atributos, plataforma mínima viável, adoção, métricas, desafios |
| https://martinfowler.com/articles/products-over-projects.html | 09 | times duradouros versus projeto, rotação 18 a 24 meses, riscos |
| https://martinfowler.com/articles/architect-elevator.html | 10 | torre de marfim, feedback de código, opções, decisão por quem convive |
| https://pmc.ncbi.nlm.nih.gov/articles/2821100 | 11 | normalização do desvio, filtragem de informação, medo de falar |
| https://www.microsoft.com/en-us/research/publication/the-space-of-developer-productivity-theres-more-to-it-than-you-think/ | 13 | SPACE: produtividade não cabe em uma métrica (só resumo) |
| https://www.microsoft.com/en-us/research/publication/software-developers-perceptions-of-productivity/ | 13 | percepção de dia produtivo, interrupções, troca de contexto |
| https://cacm.acm.org/?p=500669 | 13 | três dimensões do DevEx (via resultado de busca; fetch deu 403) |
| https://news.gallup.com/businessjournal/23146/Too-Many-Interruptions-Work.aspx | 14 | custo de interrupção e retomada (Gloria Mark) |
| https://www.infoq.com/news/2022/03/lyft-cloud-local-dev | 15 | ida e volta local/remoto, laço interno em segundos, dados de semente |
| https://gist.github.com/onlurking/fc5c81d18cfce9ff81bc968a7f342fb1 | 17 | Naur 1985: teoria do programa, insuficiência da documentação (transcrição de terceiros) |
| https://arxiv.org/abs/1604.06766 | 17 | Avelino et al. 2016: truck factor, 65% de 133 sistemas com TF <= 2 (resumo) |
| https://arxiv.org/pdf/1604.06766 | 17 | texto completo: fórmula do grau de autoria (3,293; 1,098; 0,164; 0,321), cortes 0,75 e 3,293, algoritmo guloso |
| https://arxiv.org/abs/2202.01523 | 17 | Bus Factor In Practice: survey com 269 engenheiros (só resumo) |
| https://web.mit.edu/6.033/2004/wwwdocs/papers/Therac_5.html | 18 | Therac-25: causas sistêmicas, reuso, QA, usabilidade versus segurança |
| https://web.mit.edu/6.033/2004/wwwdocs/papers/Therac_2.html | 18 | Therac-25: histórico dos acidentes, resposta do fabricante, condição de corrida |
| https://www.amacad.org/publication/daedalus/artifacts-politics | 18 | Winner: artefatos com política, flexibilidade inicial, exclusão por negligência |
| https://en.wikipedia.org/wiki/Do_Artifacts_Have_Politics%3F | 19 | tese de Winner: arranjos técnicos ordenam a vida social |
| https://homepages.cwi.nl/~steven/sigchi/bulletin/1996.1/friedman.html | 20 | taxonomia de viés (preexistente, técnico, emergente) e recomendações |
| https://www.cs.yale.edu/homes/jf/BarocasDisparateImpact.pdf | 20 | dados históricos enviesados, proxies, redundância de codificação, necessidade do negócio |
| https://academic.oup.com/jla/article/13/1/43/6180579 | 21 | experimentos de Luguri e Strahilevitz: taxas de adesão, reação negativa, preços por experimento sem efeito significativo |
| https://arxiv.org/pdf/2101.04843 | 21 | Mathur et al. 2021: lentes normativas, baseline e limiar, cronômetros falsos |
| https://arxiv.org/abs/1907.07032 | 21 | Dark Patterns at Scale: 11 mil sites, 1.818 instâncias, 15 tipos (só resumo) |
| https://www.ftc.gov/system/files/ftc_gov/pdf/P214800%20Dark%20Patterns%20Report%209.14.2022%20-%20FINAL.pdf | 21 | relatório da FTC: taxonomia, preço gotejado, cancelamento tão fácil quanto contratação |
| https://martinfowler.com/articles/measuring-developer-productivity-humans.html | 22 | limites de métricas individuais, pesquisa qualitativa |
| https://arxiv.org/abs/2302.06590 | 23 | Peng et al.: experimento controlado, tarefa 55,8% mais rápida (só resumo) |
| https://arxiv.org/abs/2108.09293 | 23 | Pearce et al.: 89 cenários, 1.689 programas, cerca de 40% vulneráveis (só resumo) |
| https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ | 23 | METR: RCT com 16 desenvolvedores, 19% mais lento, percepção divergente |
| https://metr.org/blog/2026-02-24-uplift-update/ | 23 | METR, fev. 2026: continuação com estimativa de ganho, intervalos e viés de seleção declarado |

## Blogs

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://martinfowler.com/bliki/ConwaysLaw.html | 01, 02, 03, 05, 07, 09, 22 | 01: arquitetura reflete estrutura de comunicação, três respostas à lei, decomposição conjunta; 02: enunciado, origem do nome, respostas à lei, limites da manobra inversa; 03: manobra inversa, limites, localização, times por camada, contextos delimitados; 05: times por camada versus capacidade de negócio; manobra inversa; 07: fronteiras de time e de módulo evoluem juntas; times por camada geram repasses; 09: deriva entre arquitetura e organização, manobra inversa e limites; 22: times por camada/fase, manobra inversa |
| https://martinfowler.com/articles/microservices.html | 03 | organização por capacidade de negócio, times multifuncionais, você constrói você opera |
| https://martinfowler.com/bliki/CodeOwnership.html | 06 | modelos forte, fraco, coletivo e trade-offs |
| https://samnewman.io/patterns/organizational/temporary-service-ownership/ | 06 | propriedade temporária de serviço |
| https://samnewman.io/patterns/organizational/roving-custodian/ | 06 | custódia itinerante e registro de donos |
| https://www.scrum.org/node/101842 | 07 | resumo secundário de Reinertsen: filas, utilização e folga, custo de atraso dividido pela duração |
| https://martinfowler.com/articles/talk-about-platforms.html | 08 | autosserviço, relato de espera de 10 a 12 vezes, plataforma opcional e atraente, time de longa duração |
| https://www.redhat.com/es/blog/why-platform-engineering-fails-scale-product-and-adoption-design-practice | 08 | problema, usuários, jornadas, fronteira, capacidade de adoção |
| https://lethain.com/sizing-engineering-teams/ | 09, 22 | 09: tamanho 6 a 8, dividir 8 a 10 em 4 a 5, não criar times vazios; 22: tamanhos de time e span |
| https://martinfowler.com/articles/scaling-architecture-conversationally.html | 10 | processo de conselho, fórum, ADRs, papel do arquiteto |
| https://lethain.com/staff-engineer-archetypes/ | 10 | conceito forte/fraco de time, influência do arquiteto |
| https://buttondown.com/hillelwayne/archive/goodharts-law-in-software-engineering | 11 | lei de Goodhart em engenharia, limites das métricas |
| https://martinfowler.com/articles/developer-effectiveness.html | 13, 14 | 13: ciclos de feedback, tabela de tempos, micro-ciclos, DevEx como produto; 14: metas de tempo por ciclo, medição, técnicas |
| https://blog.github.com/news-insights/research/good-devex-increases-productivity/ | 13 | três dimensões aplicadas e produtividade percebida |
| https://microservices.io/post/development/2023/04/16/local-vs-cloud-ide.html | 15 | quando escolher local ou nuvem, custos do remoto |
| https://www.facets.cloud/blog/overcoming-local-development-hurdles-in-microservices-with-environment-leasing | 15 | limites do ambiente local com muitos serviços, deriva, dublês, lease |
| https://martinfowler.com/bliki/TestDouble.html | 15 | taxonomia de dublês de teste |
| https://martinfowler.com/bliki/LegacySeam.html | 16 | definição de seam e uso em legado (Feathers) |
| https://www.martinfowler.com/articles/bottlenecks-of-scaleups/06-onboarding.html | 16 | métricas, marcos, causas de lentidão, antipadrões de onboarding |
| https://martinfowler.com/articles/on-pair-programming.html | 17 | estilos de pareamento, rotação com âncora, armadilhas, onboarding |
| https://ethicsunwrapped.utexas.edu/video/volkswagens-emissions-evasion | 18 | software que burla testes, desvanecimento ético, cultura de silêncio |
| https://www.adalovelaceinstitute.org/resource/doteveryone-consequence-scanning/ | 19 | consequence scanning: três perguntas, momentos, registro com responsável |
| https://www.kalzumeus.com/2010/06/17/falsehoods-programmers-believe-about-names/ | 20 | falsidades sobre nomes e diretrizes de modelagem |
| https://www.dlapiper.com/en-us/insights/publications/2025/07/ftcs-click-to-cancel-rule-voided | 21 | anulação da regra de clique para cancelar e o que segue vigente |
| https://lethain.com/running-an-engineering-reorg/ | 22 | quando reorganizar |
| https://lethain.com/special-topics-org-design/ | 22 | regras de org design |
| https://lethain.com/platform-product-fit/ | 22 | falhas de plataforma e adoção forçada |
| https://simonwillison.net/2025/Mar/11/using-llms-for-code/ | 23 | uso prático de LLMs em código: contexto, alucinação, testes, responsabilidade |

## Sites

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://teamtopologies.com/key-concepts | 01, 02, 03, 05, 07, 08, 22 | 01: tipos de time, modos de interação, carga cognitiva, fluxo, times estáveis; 02: quatro tipos de time e três modos de interação (ponteiro); 03: times alinhados a fluxo, modos de interação, fronteiras adaptáveis; 05: quatro tipos, três modos, plataforma mínima viável, evolução; 07: três modos de interação como instantâneo que muda com o tempo; 08: time de plataforma, plataforma mínima viável, modo como serviço, carga cognitiva; 22: tipos de time, interações, carga cognitiva, modos de falha |
| https://dora.dev/capabilities/ | 01, 13, 14 | 01: cultura generativa, autonomia de times, arquitetura e desempenho de entrega; 13: catálogo de capacidades relacionadas a DevEx; 14: capacidades DORA ligadas a feedback rápido |
| https://dora.dev/capabilities/loosely-coupled-teams/ | 01, 05 | 01: definição e medidas de acoplamento entre times; 05: indicadores de autonomia e coordenação usados como sinais de sensoriamento |
| https://en.wikipedia.org/wiki/Sociotechnical_system | 01 | origem no Tavistock, princípios sociotécnicos e críticas |
| https://www.microsoft.com/en-us/research/?p=153188 | 02 | resumo do estudo de estrutura organizacional e falhas |
| https://www.slideshare.net/slideshow/teams-and-monoliths-matthew-skelton-londoncd-2016/67032982 | 03 | planos de fratura e perigos da divisão (slides do autor de Team Topologies) |
| https://raw.githubusercontent.com/wondelai/skills/main/team-topologies/SKILL.md | 03 | resumo secundário dos planos de fratura e do sequenciamento |
| https://teamtopologies.com/news-blogs-newsletters/when-teams-grow-too-large-solving-cognitive-load-issues | 04 | Dunbar 5 e 15, time de ~8, 190 caminhos em 20 pessoas, sintomas e divisão |
| https://www.infoq.com/news/2019/07/team-topologies-cognitive-loa/ | 04 | tipos de carga em times, autoavaliação 1 a 5, limite de serviço por time, Dunbar 150 (lido pela cópia do Internet Archive de 19/01/2022) |
| https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm | 11, 12 | CLT, arts. 4º, 59 e 66: tempo à disposição, horas extras, descanso entre jornadas |
| https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm | 20 | LGPD, arts. 5º, II, 11 e 20 |
| https://www.law.cornell.edu/cfr/text/29/1607.4 | 20 | regra dos quatro quintos e ressalva de números pequenos |
| https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15211.htm | 21 | Lei 15.211/2025, arts. 1º, 8º, 17, 18, 20 e 41-A |
| https://dora.dev/guides/dora-metrics/ | 22 | cinco métricas de entrega, em vazão e instabilidade |
| https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/oa.bcl.8-determine-team-sizes-based-on-cognitive-capacity.html | 04 | tamanho de time de 7 a 10 pelo 7±2 e Dunbar |
| https://web.devopstopologies.com/ | 05, 22 | 05: tipos e antitipos de topologia DevOps; 22: anti-tipos DevOps/silos |
| https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/oa.ti.10-choose-interaction-modes-for-optimal-efficiency-and-cost-savings.html | 05 | custo relativo e escolha dos modos de interação |
| https://github.com/TeamTopologies/Team-API-template | 07 | seções de uma Team API |
| https://patterns.innersourcecommons.org/p/trusted-committer | 07 | padrão Trusted Committer |
| https://patterns.innersourcecommons.org/p/30-day-warranty | 07 | padrão 30 Day Warranty e diretrizes de contribuição |
| https://patterns.innersourcecommons.org/ | 07 | estrutura dos padrões de inner source |
| https://dora.dev/capabilities/platform-engineering/ | 08 | como começar, armadilhas, medição combinada |
| https://www.thoughtworks.com/radar/techniques/platform-engineering-product-teams | 08 | antipadrões de rotulagem, camadas, chamados, DevOps separado |
| https://www.pluralsight.com/resources/blog/business-and-leadership/heidi-helfand-s-five-patterns-for-responsible-reteaming | 09 | cinco padrões de reteaming e prática responsável |
| https://en.wikipedia.org/wiki/Brooks%27s_law | 09 | lei de Brooks, mecanismos e ressalvas |
| https://staffeng.com/guides/staff-archetypes/ | 10 | quatro arquétipos staff, autoridade emprestada |
| https://staffeng.com/guides/what-do-staff-engineers-actually-do/ | 10 | responsabilidades e expectativas do staff |
| https://staffeng.com/guides/work-on-what-matters/ | 10 | petiscar, exibir-se, priorização |
| https://intentbasedleadership.com/ | 10 | visão geral do modelo líder-líder |
| https://dora.dev/capabilities/generative-organizational-culture/ | 11 | tabela de Westrum, questionário de seis itens, relação com desempenho |
| https://dora.dev/capabilities/job-satisfaction/ | 11 | satisfação prediz desempenho, autonomia de ferramentas, tempo para melhoria |
| https://www.nngroup.com/articles/campbells-law/ | 11 | lei de Campbell, distorções, métricas combinadas |
| https://basecamp.com/guides/how-we-communicate | 12 | assíncrono por padrão, reunião como último recurso, expectativas de resposta |
| https://handbook.gitlab.com/handbook/communication/sync-vs-async-culture/ | 12 | critérios síncrono/assíncrono, registro em 24 horas |
| https://handbook.gitlab.com/handbook/company/culture/all-remote/non-linear-workday/ | 12 | documentação de baixo contexto, fusos diferentes, medição por impacto |
| https://continuousdelivery.com/implementing/patterns/ | 15 | configuração versionada, ambientes semelhantes, mesmo processo de implantação, smoke tests |
| https://12factor.net/dev-prod-parity | 15 | três lacunas de paridade; mesmo tipo e versão dos serviços de apoio |
| https://containers.dev/ | 15 | ambiente declarado como contêiner, local ou remoto |
| https://containers.dev/implementors/json_reference/ | 15 | ciclo de vida de comandos de preparação, portas, variáveis, requisitos |
| https://docs.getdx.com/onboarding/ | 16 | benchmarks de tempo até 1º e 10º PR, percepção de ramp-up |
| https://sourcegraph.com/blog/developer-onboarding | 16 | checklist, primeira tarefa, legado, métricas por distribuição |
| https://en.wikipedia.org/wiki/SECI_model_of_knowledge_dimensions | 17 | quatro modos SECI, ba e críticas |
| https://www.jamesshore.com/v2/books/aoad2/mob_programming | 17 | origem e nomenclatura da programação em grupo (introdução) |
| https://people.cs.umass.edu/~phaas/INFO150/acm-code-of-ethics-and-professional-conduct.pdf | 18 | código de ética da ACM (2018): princípios 1 a 4, dano, denúncia, competência |
| http://www.scu.edu/ethics/ethics-resources/a-framework-for-ethical-decision-making/ | 18 | lentes éticas e roteiro de decisão em etapas |
| https://learn.microsoft.com/en-us/azure/architecture/guide/responsible-innovation/harms-modeling/ | 19 | taxonomia de danos, quatro cenários, quatro fatores de avaliação |
| https://www.scu.edu/ethics-in-technology-practice/ethical-toolkit/ | 19 | sete ferramentas: varredura de risco, pré-mortem, ampliar círculo, fechar o ciclo |
| https://www.scu.edu/ethics-in-technology-practice/ | 19 | página geral do guia de ética em prática tecnológica |
| https://en.wikipedia.org/wiki/Automation_bias | 20 | viés de automação: erros de comissão e omissão, mitigações |
| https://www.deceptive.design/types | 21 | catálogo de 18 tipos de padrões enganosos |
| https://www.edpb.europa.eu/system/files/2023-02/edpb_03-2022_guidelines_on_deceptive_design_patterns_in_social_media_platform_interfaces_v2_en_0.pdf | 21 | seis categorias do guia europeu, lealdade como princípio |
| https://dora.dev/research/2025/dora-report/ | 23 | IA como amplificador de forças e fraquezas organizacionais (só resumo) |
| https://dora.dev/research/ai/ | 23 | recursos DORA sobre IA: modelo de capacidades, queda inicial, medição (só lista de recursos) |
| https://agents.md | 23 | arquivo de instruções para agentes: conteúdo, aninhamento, precedência |

## Problemas por tópico

- 01: texto de Team Topologies não aberto (resenha de Fowler e site oficial); Brooks, Peopleware e Accelerate por conhecimento consolidado; Naur e Trist e Bamforth só por resumos de terceiros.
- 02: Mythical Man-Month não aberto (CAPTCHA no Google Books); Cataldo et al. e Parnas não abertos; fator de custo de propagação difere entre versões do artigo (6 ou 8); Fowler lido via resumo do WebFetch.
- 03: nenhum livro com texto aberto; techbeacon, thoughtworks radar, samnewman e systems-playbook falharam; resumo wondelai é fonte secundária.
- 04: URLs sugeridas de carga cognitiva deram 404; PDF de excerto de Team Topologies falhou; Sweller 1988 sem acesso; faixas de tamanho de time variam entre fontes.
- 05: artigo de Kniberg e Ivarsson (Spotify) não aberto; amostra do livro cobre só caps. 1-3; limiares do exemplo são ilustrativos.
- 06: capítulos de Building Microservices e Team Topologies não abertos; ACM Queue (Vogels) 403; sem fonte aberta sobre ownership de dados e bibliotecas comuns.
- 07: Reinertsen e Team Topologies não abertos; trecho de Brooks em material de curso de licitude não verificada; artigo ACM sobre guildas 403; uma página do InnerSource Commons continha instruções dirigidas a agentes, ignoradas; limiar de 1 em cada 4 entregas é valor de partida sem fonte.
- 08: livros de Team Topologies e Platform Engineering não abertos; The New Stack 403; Red Hat aberto em espanhol; verbete do Thoughtworks Radar fora da edição atual.
- 09: livros Dynamic Reteaming, Mythical Man-Month e Team Topologies não abertos; lethain reteaming 404; n(n-1)/2 por conhecimento consolidado.
- 10: páginas da O'Reilly 403; Reilly e Hohpe por conhecimento consolidado; vários links de Fowler e staffeng 404.
- 11: Accelerate, Westrum 2004, Edmondson 1999, Fearless Organization, Dekker e Google re:Work não abertos ou ilegíveis; Peopleware só via Wikipedia.
- 12: livro Remote não aberto; nenhuma fonte de blog aberta; página GitLab de comunicação assíncrona 404; regra de três voltas sem fonte aberta.
- 13: ACM Queue e CACM 403 (SPACE e DevEx não lidos na íntegra); página MSR do SPACE só resumo; Rethinking Productivity não aberto.
- 14: artigo DevEx 403; Farley e Accelerate só por resumos; orçamentos operacionais são regra prática do redator.
- 15: nenhum livro com texto relevante aberto; Continuous Delivery por conhecimento consolidado; limiares da tabela são heurísticas; resumo do InfoQ via modelo de extração.
- 16: Feathers não aberto; GitLab Handbook só navegação; benchmarks de DX vêm de fornecedor.
- 17: Nonaka e Takeuchi e Software Teaming não abertos; PDF de Naur ilegível; PDF de Avelino lido na revisão de dezembro de 2026; Bus Factor in Practice só resumo.
- 18: livros de Leveson e Quinn não abertos; código ACM/IEEE de engenharia de software 403; site da ACM 403 (usada cópia do PDF em página de curso).
- 19: Design Justice e Automating Inequality não abertos; ethicalexplorer.org inacessível; PDF de Winner 404.
- 20: Eubanks e O'Neil só via entrevista e resenha; Invisible Women ilegível; PMC e PubMed bloqueados.
- 21: Brignull só índice; Nodder e Gray et al. não abertos; Mathur 2019 só resumo; regulação brasileira: só a Lei 15.211/2025 foi aberta; lei de consumo não pesquisada.
- 22: Team Topologies só página da editora; Kniberg e Ivarsson não aberto; acm.org 403; faixas de tamanho por estágio são heurísticas.
- 23: páginas do DORA abertas só trazem resumo e lista de recursos, então o texto não cita números de vazão e estabilidade do relatório; o abstract de Peng et al. não dá tamanho de amostra nem detalha heterogeneidade (o texto cita só o efeito médio e que há heterogeneidade); não foram abertas fontes sobre licença e propriedade do código gerado nem o guia OWASP sobre código gerado por IA (regras apoiadas em Pearce et al., conhecimento consolidado e referência cruzada a outros tópicos); a nota minoritária sobre ganhos de campo em ambiente corporativo e a confusão de dependência por alucinação vêm de conhecimento consolidado, sem fonte aberta específica; Google Research blog e martinfowler.com não foram abertos.
