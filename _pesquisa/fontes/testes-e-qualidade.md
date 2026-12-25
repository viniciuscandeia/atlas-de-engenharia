# Fontes: testes-e-qualidade

Registro bruto das URLs abertas durante a escrita dos 26 tópicos, sem duplicatas. Cada linha traz a URL, os tópicos que a usaram (número do arquivo em assuntos/testes-e-qualidade) e o que ela embasa. Quando o mesmo endereço foi classificado com tipos diferentes em tópicos diferentes, ele aparece uma vez, no tipo mais forte atribuído.

Limites conhecidos da pesquisa: vários livros só tiveram a página da editora, o sumário ou um excerto aberto, sem o texto dos capítulos; páginas da O'Reilly retornaram 403; xunitpatterns.com recusou conexão; vários posts do Google Testing Blog só trouxeram comentários, sem o corpo; o WebFetch devolve resumos de modelo pequeno e falha em PDF (os PDFs foram lidos com pdftotext quando indicado). Os problemas específicos de cada tópico ficam registrados na seção final.

## Livros

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://abseil.io/resources/swe-book/html/ch11.html | 01, 02, 17, 19, 20, 26 | Software Engineering at Google, cap. 11: objetivos, tamanho versus escopo, hermeticidade, intermitência, cobertura, pré-integração, cone de sorvete e ampulheta |
| https://abseil.io/resources/swe-book/html/ch12.html | 05 | Cap. 12: teste frágil, API pública, estado versus interação, um comportamento por teste, nomes, DAMP versus DRY |
| https://abseil.io/resources/swe-book/html/ch13.html | 07 | Cap. 13: real antes de dublê, fake do dono verificado por contrato, limites de stub e interaction testing |
| https://abseil.io/resources/swe-book/html/ch14.html | 13, 14 | Cap. 14: dados semeados e de produção, hermeticidade versus fidelidade, fakes, gravação e reprodução, terceiros |
| https://abseil.io/resources/swe-book/html/ch23.html | 20 | Cap. 23: pré e pós-integração, lotes e localização de culpado, linha principal verde |
| https://abseil.io/resources/swe-book/html/ch09.html | 24 | Cap. 9: benefícios da revisão, um revisor por padrão, prazo de 24 horas úteis, mudanças pequenas, automação |
| https://www.cambridge.org/highereducation/books/introduction-to-software-testing/95E57CCADEA697EC8594F03729F47311/why-do-we-test-software/9A63D3675D09ED1366C3CB0CFD5EAB95 | 01 | Ammann e Offutt, cap. 1: papel do teste, projeto de casos (só a página introdutória) |
| https://livebook.manning.com/book/effective-software-testing/chapter-1/v-2 | 01 | Aniche, cap. 1: estrutura (só títulos de seção) |
| https://livebook.manning.com/book/effective-software-testing/chapter-2 | 04 | Aniche, cap. 2: processo de 7 passos de teste por especificação (só outline) |
| https://www.manning.com/books/effective-software-testing | 16 | Página da editora do livro de Aniche; não lista o capítulo de mutação |
| https://livebook.manning.com/book/unit-testing/chapter-2 | 02 | Khorikov, cap. 2: definição de teste de unidade e divisão clássica versus londrina (corpo vazio no excerto) |
| https://livebook.manning.com/book/unit-testing/chapter-10 | 09 | Khorikov, cap. 10: escopo e títulos (banco real, migrations, transações); só introdução e títulos |
| https://www.manning.com/books/unit-testing | 05, 26 | Página da editora de Khorikov: teste frágil, comportamento observável, detalhe de implementação, antipadrões |
| https://notesbylex.com/unit-tests | 02 | Resumo secundário da definição de Khorikov e da divergência sobre isolamento |
| https://dzx.fr/blog/unit-testing-principles-practices-patterns/ | 06 | Resenha detalhada de Khorikov: tipos de código, teste por saída, tempo como argumento, mocks só para dependências não gerenciadas |
| https://www.informit.com/articles/article.aspx?p=2730111&seqNum=4 | 03 | Agile Testing, trecho da editora: eixos dos quadrantes |
| https://www.cs.purdue.edu/homes/bxd/307/MyersChap04.html | 04 | Myers, cap. 4 (excerto de curso): classes de equivalência, limites, adivinhação de erros, estratégia combinada |
| https://informit.com/articles/article.aspx?p=30641 | 08 | Beck, TDD By Example (trecho): falsificar, triangular, implementação óbvia |
| https://stanislaw.github.io/2016-01-25-notes-on-test-driven-development-by-example-by-kent-beck.html | 08 | Notas de leitura de terceiros do livro de Beck: duas regras, marchas, tamanho do passo |
| https://www.informit.com/articles/article.aspx?p=359417 | 08 | Feathers (trecho): dilema de alterar código sem testes (só o início do capítulo) |
| https://www.manning.com/books/contract-testing-in-action | 10 | Página da editora: escopo e capítulos (texto não aberto) |
| https://propertesting.com/ | 15 | Escopo do livro de Hebert (versão gratuita do autor, rascunho antigo) |
| https://propertesting.com/toc.html | 15 | Estrutura do livro de Hebert |
| https://propertesting.com/book_custom_generators.html | 15 | Geradores: construir em vez de filtrar, frequência, tamanho, estatísticas |
| https://www.albany.edu/faculty/offutt/softwaretest/contents.html | 17 | Sumário de Ammann e Offutt (caps. 7 e 8); conteúdo por conhecimento consolidado |
| https://lamport.azurewebsites.net/tla/book.html | 18 | Specifying Systems: especificação, vivacidade, model checking (página, não o PDF) |
| https://dataintensive.net/ | 18 | Designing Data-Intensive Applications (só a página do livro) |
| https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924376(v=pandp.10) | 21 | Guia Microsoft patterns & practices: atividades do processo de teste de desempenho |
| https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924357(v=pandp.10) | 21 | Tipos de teste (carga, estresse, capacidade, resistência, pico, fumaça) e limitações |
| https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924365(v=pandp.10) | 21 | Requisito versus meta, quantificação testável, ambiguidade de média e de usuários simultâneos |
| https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924367(v=pandp.10) | 21 | Modelagem de uso, sessões em vez de usuários simultâneos |
| https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924372(v=pandp.10) | 21 | Processo de teste de carga, rampa, folga do gerador |
| https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924374(v=pandp.10) | 21 | Teste de estresse: objetivos, sintomas, aprovado, reprovado ou inconclusivo |
| https://sre.google/sre-book/testing-reliability/ | 14, 21, 22 | SRE Book, cap. 17: produção não hermética, teste de estresse, probes, canário, fake do time par |
| https://sre.google/sre-book/table-of-contents/ | 22 | Sumário do SRE Book |
| https://sre.google/workbook/canarying-releases/ | 22 | SRE Workbook, cap. 16: coorte, métricas e armadilhas de canário |
| https://www.brendangregg.com/sysperfbook.html | 21 | Systems Performance: índice dos capítulos de metodologia e benchmarking (só o índice) |
| https://www.infoq.com/articles/book-explore-it/ | 23 | Resenha e entrevista sobre Explore It!: estrutura, heurísticas, exploração não substitui verificação |
| https://Less.works/papers/et.pdf | 23 | Guia de rascunho do autor de Explore It!: missão, heurísticas, o que vale roteirizar vale automatizar |
| https://www.informit.com/store/peer-reviews-in-software-a-practical-guide-9780201734850 | 24 | Wiegers, Peer Reviews in Software: sumário e descrição (texto não aberto) |
| https://www.whyprogramsfail.com/ | 25 | Página oficial do livro de Zeller (texto não aberto) |
| https://dwheeler.com/essays/debugging-agans.html | 25 | As 9 regras de Agans via resenha técnica |
| http://accu.org/bookreviews/2003/hills_1731/ | 25 | Resenha de Lessons Learned in Software Testing; só confirma o título do capítulo Bug Advocacy |

## Artigos

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://discovery-pp.ucl.ac.uk/id/eprint/1471263/1/06963470.pdf | 01 | Barr et al.: oráculo, problema do oráculo, quatro famílias, teste metamórfico (lido com pdftotext) |
| https://martinfowler.com/articles/microservice-testing/fallback.html | 02 | Clemson: níveis de teste, defeitos por nível, fronteira e variantes do teste de componente (versão fallback, texto completo) |
| https://martinfowler.com/articles/microservice-testing/ | 03, 09 | Clemson: só introdução e sumário na URL principal |
| https://ir.cwi.nl/pub/4324 | 05 | Van Deursen et al. (XP 2001): origem do conceito de test smell (resumo) |
| https://pure.tudelft.nl/ws/files/46651094/main.pdf | 05 | Spadini et al. (ICSME 2018): seis smells, 221 releases, 71% mais defeitos (resumo da tese) |
| https://zenodo.org/record/1689875 | 05 | Metadados do artigo de Spadini et al. (texto ausente) |
| https://www.jmock.org/oopsla2004.pdf | 07 | Mock Roles, not Objects: papéis, só mockar tipos que se controla, especificar o mínimo |
| https://arxiv.org/abs/1611.05994v1 | 08 | Fucci et al.: granularidade e uniformidade importam, sequência não |
| https://arxiv.org/abs/2011.11942 | 08 | Família de 12 experimentos: sem vantagem de TDD sobre teste depois |
| https://neverworkintheory.org/2012/01/25/realizing-quality-improvement-through-test-driven-development.html | 08 | Resenha de Nagappan et al. 2008: 40% a 90% menos defeitos, 15% a 35% mais tempo |
| https://www.microsoft.com/en-us/research/exploding-software-engineering-myths/ | 08 | Resumo do estudo de Nagappan: 60% a 90% e 15% a 35%, quatro equipes |
| https://martinfowler.com/articles/consumerDrivenContracts.html | 10 | Contratos dirigidos pelo consumidor, evolução, limites |
| https://www.infoq.com/news/2017/02/approval-testing-texttest | 12 | Definição de teste de aprovação, legado, filtragem de saídas não determinísticas |
| https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-142.pdf | 04 | NIST SP 800-142: regra da interação, limites de pares, restrições, parada |
| https://csrc.nist.gov/pubs/sp/800/142/final | 04 | Autoria e escopo da SP 800-142 |
| https://www.cs.tufts.edu/~nr/cs257/archive/john-hughes/quick.pdf | 15 | QuickCheck: propriedades, geradores, distribuição, pré-condições |
| https://www.cs.tufts.edu/~nr/cs257/archive/john-hughes/quviq-testing.pdf | 15 | Testes com estado e modelo, redução |
| https://research.chalmers.se/publication/517894/file/517894_Fulltext.pdf | 15 | Cinco abordagens de propriedades, validade de gerador e redutor, eficácia por família com oito defeitos injetados (5.1, 5.2, Figs. 8 e 9) |
| https://eprints.whiterose.ac.uk/110335/1/segura16-tse.pdf | 15 | Definição de relação metamórfica e problema do oráculo (trechos) |
| https://research.google/pubs/state-of-mutation-testing-at-google/ | 16 | Mutação baseada em diff, nós áridos, uso em revisão de código (resumo) |
| https://homes.cs.washington.edu/~mernst/pubs/mutation-effectiveness-fse2014.pdf | 16 | 357 defeitos reais, 73% acoplados, 17% não acoplados |
| https://arxiv.org/pdf/2102.11378 | 16 | 85% de mutantes improdutivos no início; supressão e escala |
| https://cs.ubc.ca/~rtholmes/papers/icse_2014_inozemtseva.pdf | 17 | 31.000 suítes, correlação baixa a moderada com tamanho controlado |
| https://research.google/pubs/code-coverage-at-google/ | 17 | Cobertura acionável em changesets e revisão (só o resumo) |
| https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan | 18 | Falhas catastróficas, tratamento de erro, 3 nós |
| https://www.microsoft.com/en-us/research/publication/finding-and-reproducing-heisenbugs-in-concurrent-programs/ | 18 | Controle de escalonador e exploração de intercalações (resumo) |
| https://www.amazon.science/publications/how-amazon-web-services-uses-formal-methods | 18 | Métodos formais em sistemas críticos (só resumo) |
| https://mir.cs.illinois.edu/lamyaa/publications/fse14.pdf | 19 | Luo et al.: taxonomia e proporções de causas, 78% nascem flaky, 24% das correções alteram produção |
| https://o-parry.github.io/papers/2021a.pdf | 19 | Parry et al.: definição, custos, detecção por repetição, entropia e flip rate |
| https://web.eecs.umich.edu/~xwangsd/courses/w23/readings/googletest.pdf | 20 | Memon et al.: custo quadrático, lotes, seleção por dependência reversa |
| https://research.google/pubs/taming-google-scale-continuous-testing/ | 20 | Resumo do paper de Memon et al. |
| https://coinse.github.io/publications/pdfs/Yoo2011kx.pdf | 20 | Yoo et al. (FSE 2011): seleção, minimização, priorização; redução de 33% a 82% |
| https://research.facebook.com/publications/predictive-test-selection/ | 20 | Seleção preditiva (só o resumo) |
| https://www.usenix.org/legacy/event/nsdi06/tech/full_papers/schroeder/schroeder.pdf | 21 | Modelos fechado, aberto e parcialmente aberto (lido com pdftotext) |
| https://blog.github.com/developer-skills/application-development/scientist/ | 22 | Execução paralela controle e candidato, só leitura |
| https://conf.researchr.org/details/icst-2023/cciw-2023-papers/3/How-we-use-Hermetic-Ephemeral-Test-Environments-at-Google-to-reduce-Test-Flakiness | 14 | SUTs herméticos e efêmeros por teste, custo de subida, gravação e reprodução |
| https://www.ida.liu.se/~TDDD04/labs/2019/exploratory_testing/stqe-sbtm.pdf | 23 | Bach, Session-Based Test Management: sessão, debriefing, métricas |
| https://www.satisfice.com/download/session-based-test-management | 23 | Página do artigo sobre gestão por atividades |
| https://sback.it/publications/icse2018seip.pdf | 24 | Sadowski et al.: expectativas, latência mediana, tamanho de mudança, número de revisores (menos de 25% com mais de um), rodadas de comentários (mais de 80% com no máximo uma), tom |
| https://web.eecs.umich.edu/~weimerw/2018-481/readings/codereview.pdf | 24 | Bacchelli e Bird: defeitos como motivação, resultado em conhecimento e compreensão |
| https://users.ece.utexas.edu/~miryung/teaching/EE379K-Spring2014/Papers/Paper%204.pdf | 24 | Rigby e Bird: práticas convergentes de revisão moderna |
| https://rebels.cs.uwaterloo.ca/papers/msr2014_mcintosh.pdf | 24 | McIntosh et al.: cobertura e participação de revisão associadas a defeitos (resumo e conclusões) |
| https://arxiv.org/pdf/2605.02273 | 24 | Duma et al.: revisão humana de PRs gerados por IA (título, resumo e tabela) |
| https://arxiv.org/html/2508.11034v1 | 24 | Impacto de LLMs na revisão: tempo de merge, riscos, dependência excessiva |
| https://www.st.cs.uni-saarland.de/papers/tse2002/ | 25 | Simplificação automática do caso que falha (só a página do artigo) |

## Blogs

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://martinfowler.com/bliki/SelfTestingCode.html | 01, 12 | Código autotestável, confiança para mudar, teste que expõe o defeito antes de corrigir |
| https://martinfowler.com/articles/practical-test-pyramid.html | 01, 03, 09, 11, 20, 26 | Feedback rápido, camadas, empurrar testes para baixo, repositório, instabilidade, ice cream cone |
| https://martinfowler.com/articles/2021-test-shapes.html | 03, 09, 26 | Formas de portfólio, sociável versus solitário, percentuais como distração |
| https://martinfowler.com/bliki/TestPyramid.html | 03, 20 | Origem em Cohn, casquinha de sorvete, testes de alto nível lentos e frágeis |
| https://martinfowler.com/bliki/UnitTest.html | 02 | Unidade situacional, solitário e sociável, escolas clássica e mockista |
| https://martinfowler.com/bliki/IntegrationTest.html | 02, 09 | Integração estreita e ampla, fidelidade do dublê, contrato |
| https://martinfowler.com/articles/nonDeterminism.html | 06, 19 | Causas de não determinismo, relógio substituível, espera por condição, quarentena |
| https://martinfowler.com/bliki/HumbleObject.html | 06 | Padrão de objeto humilde |
| https://martinfowler.com/bliki/TestDouble.html | 06, 07 | Vocabulário e origem do termo dublê de teste |
| https://martinfowler.com/articles/mocksArentStubs.html | 06, 07, 08 | Cinco tipos de dublê, estado versus comportamento, escolas clássica e mockista |
| https://martinfowler.com/bliki/TestDrivenDevelopment.html | 08 | Ciclo vermelho-verde-refatorar, pular a refatoração como falha comum |
| https://martinfowler.com/articles/is-tdd-dead/ | 08 | Dano de design induzido por teste, isolamento, contexto de uso |
| https://martinfowler.com/bliki/ContractTest.html | 10 | Contrato de dublê, ritmo próprio, falha como tarefa |
| https://martinfowler.com/bliki/BroadStackTest.html | 11 | Definição de teste de pilha ampla |
| https://martinfowler.com/bliki/PageObject.html | 11 | Regras do objeto de página, asserções, assincronia |
| https://martinfowler.com/bliki/ObjectMother.html | 13 | Object mother, vantagens e acoplamento a dados exatos |
| https://martinfowler.com/bliki/SelfInitializingFake.html | 14 | Fake autoinicializável, normalização da chave, verificação contra o real |
| https://martinfowler.com/bliki/TestCoverage.html | 17, 26 | Cobertura como detector de lacunas, risco de metas |
| https://martinfowler.com/articles/qa-in-production.html | 22 | QA in Production: indicadores, riscos, pré-requisitos |
| https://martinfowler.com/bliki/SyntheticMonitoring.html | 22 | Monitoramento sintético e dados de teste |
| https://martinfowler.com/bliki/DarkLaunching.html | 22 | Lançamento escuro e execução paralela |
| https://martinfowler.com/articles/on-pair-programming.html | 24 | Estilos de par, par versus revisão |
| https://martinfowler.com/bliki/GivenWhenThen.html | 05 | Dado-quando-então e relação com arrange-act-assert |
| https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications | 03 | Troféu e seu escopo |
| https://kentcdodds.com/blog/write-tests | 26 | Troféu, excesso de mocks, cobertura 100% |
| https://newsletter.kentbeck.com/p/canon-tdd | 08 | Cinco passos do Canon TDD, lista de testes, erros comuns |
| https://engineering.atspotify.com/2018/01/testing-of-microservices | 03 | Favo de mel |
| https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html | 03, 11 | Custo e proporção de testes amplos (só comentários recuperados) |
| https://testing.googleblog.com/2013/08/testing-on-toilet-test-behavior-not.html | 05 | Testar comportamento e não implementação (só título e comentários) |
| https://testing.googleblog.com/2013/05/testing-on-toilet-dont-overuse-mocks.html | 07 | Excesso de mocks e alternativas (trechos e comentários) |
| https://testing.googleblog.com/2012/10/hermetic-servers.html | 14 | Servidores herméticos (só comentários; sem regra apoiada só nele) |
| https://testing.googleblog.com/2017/04/where-do-our-flaky-tests-come-from.html | 19, 20 | Correlação entre tamanho e intermitência (só respostas dos comentários) |
| https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html | 19 | Política de reexecução do Google (só comentários) |
| https://testing.googleblog.com/2021/04/mutation-testing.html | 16 | Post sobre mutação (corpo não recuperado) |
| https://notesbylex.com/four-pillars-of-good-unit-tests | 05 | Resumo secundário dos quatro pilares de Khorikov |
| https://github.com/mhevery/guide-to-testable-code | 06 | Sintomas de código difícil de testar |
| https://enterprisecraftsmanship.com/posts/when-to-mock/ | 07 | Dependências gerenciadas e não gerenciadas, mock para comandos e stub para consultas |
| https://dhh.dk/2014/tdd-is-dead-long-live-testing.html | 08 | Posição minoritária sobre testes de sistema e dano de design |
| https://keyvanakbary.github.io/learning-notes/talks/tdd-where-did-it-all-go-wrong | 08 | Notas de terceiros sobre a palestra de Ian Cooper |
| https://helpmetest.com/blog/event-driven-testing/ | 09 | Espera por observação, brokers efêmeros, reentrega, fila de mensagens mortas |
| https://blog.ploeh.dk/2025/11/03/empirical-characterization-testing/ | 12 | Receita de caracterização de Feathers, sabotagem |
| https://blog.ploeh.dk/2017/08/15/test-data-builders-in-c/ | 13 | Test data builder: defaults, composição, comparação com object mother |
| https://learn.microsoft.com/en-us/archive/blogs/imtesty/automation-foibles-unveiled-saving-random-data | 13 | Registrar a semente em vez de salvar dados aleatórios |
| https://www.red-gate.com/blog/database-devops/the-risks-and-rewards-of-using-production-data-for-testing | 13 | Riscos e salvaguardas de dados de produção (fonte de fornecedor) |
| https://hackernoon.com/your-shared-staging-environment-is-a-lie | 14 | Problemas de homologação compartilhada e alternativas (relato de experiência) |
| https://fsharpforfunandprofit.com/posts/property-based-testing-2/ | 15 | Famílias de propriedades |
| https://hypothesis.works/articles/integrated-shrinking/ | 15 | Redução integrada versus por tipo |
| https://hypothesis.works/articles/what-is-hypothesis/ | 15 | Banco de falhas, reprodutibilidade |
| https://hypothesis.works/articles/hypothesis-pytest-fixtures/ | 15 | Fixtures por função versus por entrada gerada |
| https://blog.acolyer.org/2014/10/21/coverage-is-not-strongly-correlated-with-test-suite-effectiveness/ | 17 | Segunda leitura do estudo ICSE 2014 |
| https://www.hillelwayne.com/post/why-dont-people-use-formal-methods/ | 18 | Especificação leve e model checking |
| https://engineering.fb.com/2018/11/21/developer-tools/predictive-test-selection/ | 20 | Modelo treinado sobre histórico, retreino, tratamento de intermitência |
| https://groups.google.com/g/mechanical-sympathy/c/icNZJejUHfE/m/BfDekfBEs_sJ | 21 | Omissão coordenada, exemplo numérico |
| https://www.honeycomb.io/blog/load-testing-with-fidelity | 21 | Teste de carga em produção: hipótese, parada de emergência, marcação |
| https://www.honeycomb.io/blog/testing-in-production | 22 | Falhas só de produção e salvaguardas |
| https://increment.com/testing/i-test-in-production/ | 22 | Por que pré-produção não basta, classes de defeito |
| https://alex-ii.github.io/notes/2018/07/21/testing_in_production.html | 22 | Notas de terceiros sobre o ensaio de Sridharan |
| https://www.developsense.com/blog/2009/08/testing-vs-checking | 23 | Bolton: teste versus verificação |
| https://smartbear.com/learn/code-review/best-practices-for-peer-code-review/ | 24 | Estudo patrocinado por fornecedor: 200 a 400 linhas, 500 linhas por hora |
| https://www.chiark.greenend.org.uk/~sgtatham/bugs.html | 25 | Relato de defeito acionável |
| https://www.techtarget.com/searchsoftwarequality/tip/How-to-make-use-of-specification-based-test-techniques | 04 | Quando usar cada técnica de especificação |

## Sites

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://testdesiderata.com/ | 01, 05, 26 | As 12 propriedades desejáveis de um teste e seus conflitos |
| https://astqb.org/istqb-foundation-level-seven-testing-principles/ | 01 | Os sete princípios de teste |
| https://martinfowler.com/testing/ | 01, 09 | Índice das fontes de Fowler sobre testes |
| https://testing.googleblog.com/2010/12/test-sizes.html | 26 | Tamanhos de teste (só comentários legíveis) |
| https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell | 06 | Núcleo funcional e casca imperativa |
| https://www.destroyallsoftware.com/talks/boundaries | 06 | Valores como fronteira entre componentes |
| https://github.com/mockito/mockito/wiki/How-to-write-good-tests | 07 | Não mockar tipos que não se possui; orientação, não proibição |
| https://csrc.nist.gov/projects/automated-combinatorial-testing-for-software | 04 | Teste combinatório t-way, covering arrays |
| https://microsoft.github.io/code-with-engineering-playbook/automated-testing/integration-testing/ | 09 | Ambiente de teste, limite de dublês, limpeza de recursos |
| https://docs.pact.io/ | 10 | Contrato por exemplo, mensagens, só o consumido é testado |
| https://docs.pact.io/getting_started/how_pact_works | 10 | Fluxo consumidor e provedor |
| https://docs.pact.io/getting_started/provider_states | 10 | Estados do provedor |
| https://docs.pact.io/getting_started/matching | 10 | Matching estrito e frouxo; matcher de tipo com valor de exemplo devolvido ao consumidor |
| https://docs.pact.io/pact_broker/can_i_deploy | 10 | Matriz de compatibilidade e decisão de implantar |
| https://docs.pact.io/pact_broker/advanced_topics/pending_pacts | 10 | Contratos pendentes |
| https://docs.pact.io/getting_started/comparisons | 10 | Prós e contras do dirigido pelo consumidor |
| https://docs.pact.io/pact_nirvana | 10 | Rollout em etapas |
| https://playwright.dev/docs/best-practices | 11 | Localizadores, auto-espera, isolamento, rastros |
| https://playwright.dev/docs/test-use-options | 11 | Modos de gravação de rastro: reter só em falha, só na primeira repetição |
| https://quii.gitbook.io/learn-go-with-tests/testing-fundamentals/scaling-acceptance-tests | 11 | Especificação, DSL, driver, sistema |
| https://continuousdelivery.com/implementing/patterns/ | 11, 20 | Smoke tests, estágios do pipeline, estágio de commit de poucos minutos |
| https://continuousdelivery.com/ | 11 | Página do livro Continuous Delivery (só título e formatos) |
| https://approvaltests.com/ | 12 | Aprovar o resultado inteiro, ciclo aprovar e reaprovar |
| https://jestjs.io/docs/snapshot-testing | 12 | Snapshots como código, não regenerar por reflexo |
| https://ocw.tudelft.nl/course-readings/5-3-4-test-data-builder/ | 13 | Criação de fixture como parte complexa; builder |
| https://tessl.io/registry/testland/test-isolation-patterns/files/references/database-store-isolation.md | 13 | Estratégias de isolamento de banco (catálogo secundário) |
| https://hypothesis.readthedocs.io/en/latest/stateful.html | 15 | Máquinas de estado baseadas em regras, invariantes |
| https://mutationtesting.uni.lu/theory.php | 16 | Mutante, escore, equivalentes, hipóteses do programador competente e do acoplamento |
| https://dora.dev/capabilities/test-automation/ | 17, 20 | Testes confiáveis, feedback rápido, donos dos testes, taxa de falha de mudança |
| https://jepsen.io/consistency | 18 | Modelos de consistência como conjuntos de históricos legais |
| https://github.com/jepsen-io/jepsen | 18 | Gerador, falhas, histórico e checker |
| https://github.com/jepsen-io/elle | 18 | Verificação de histórico por grafo de dependências |
| https://apple.github.io/foundationdb/testing.html | 18 | Simulação determinística e injeção de falhas |
| https://www.learntla.com/ | 18 | TLA+ para validar projetos |
| https://www.brendangregg.com/methodology.html | 21 | Caracterização de carga, método USE, antimetodologias |
| https://istio.io/latest/docs/tasks/traffic-management/mirroring/ | 22 | Mecânica de espelhamento de tráfego |
| https://www.satisfice.com/exploratory-testing | 23 | Definição de exploratório, estrutura, espectro roteirizado versus exploratório |
| https://google.github.io/eng-practices/review/reviewer/standard.html | 24 | Padrão de melhoria da saúde do código |
| https://google.github.io/eng-practices/review/reviewer/looking-for.html | 24 | O que revisar e em que ordem |
| https://google.github.io/eng-practices/review/reviewer/speed.html | 24 | Resposta em um dia útil |
| https://google.github.io/eng-practices/review/reviewer/comments.html | 24 | Redação de comentários, rótulo de severidade |
| https://google.github.io/eng-practices/review/developer/small-cls.html | 24 | Tamanho de mudança, divisão, refatoração separada |
| https://conventionalcomments.org/ | 24 | Formato de comentário com rótulo |
| https://git-scm.com/docs/git-bisect | 25 | Bissecção do histórico, versões intestáveis |
| https://www.st.cs.uni-saarland.de/dd/ | 25 | Delta Debugging |
| https://tessl.io/registry/skills/github/testland/qa/defect-escape-taxonomy | 25 | Classificação de escapes por camada mais cedo (guia comunitário) |

## Problemas por tópico

- 01: glossário ISTQB falhou; Ammann e Offutt só a introdução; Aniche só títulos; NIST de custo de bugs ilegível, sem multiplicadores de custo por fase.
- 02: corpo do post Test Sizes só com comentários; Khorikov por resumo secundário.
- 03: Google Testing Blog só comentários; Cohn não aberto; quadrantes Q1 a Q4 por conhecimento consolidado.
- 04: Myers só excerto; Aniche só outline; Ammann/Offutt, Copeland e Beizer não abertos; critérios estruturais por conhecimento consolidado.
- 05: xunitpatterns.com recusou conexão (catálogo de Meszaros por conhecimento consolidado); livros de Khorikov, Osherove e Meszaros não abertos.
- 06: Feathers e Freeman/Pryce não abertos; Khorikov via resenha; Hevery só sintomas, não as correções.
- 07: xunitpatterns.com inacessível; livros de Meszaros, Freeman/Pryce e Khorikov não abertos.
- 08: GOOS, Farley e Beck (O'Reilly) com 403; Nagappan 2008 só por resenhas, que divergem no piso de redução (40% contra 60%); palestra de Cooper só por notas.
- 09: Khorikov cap. 10 só títulos; Newman, Humble/Farley e Aniche não abertos.
- 10: livros só pela página da editora; documentação de testes bidirecionais com 404.
- 11: nenhum texto de livro aberto; PDF de Farley ilegível; Google Testing Blog truncado.
- 12: Feathers (O'Reilly 403) e Meszaros inacessíveis; docs do ApprovalTests só com o shell da página.
- 13: xunitpatterns e natpryce.com inacessíveis; só 3 fontes claramente independentes; trecho sobre schema por trabalhador sem página aberta.
- 14: Hermetic Servers só comentários; HackerNoon é relato de experiência; limites de sandboxes de terceiros por conhecimento consolidado.
- 15: livro de Hebert só sumário e geradores; PDFs lidos com pdftotext; os percentuais 79% e 90% por família, vindos só do resumo do InfoQ (https://www.infoq.com/news/2020/02/property-based-testing-guide, vazio em nova consulta), foram retirados.
- 16: nenhum livro lido (Ammann e Offutt por conhecimento consolidado); corpo do post de 2021 não recuperado; DeMillo 1978 não aberto.
- 17: Code Coverage Best Practices sem corpo; Code Coverage at Google só resumo; Accelerate não aberto.
- 18: PDF do CHESS ilegível; artigo AWS só resumo; DDIA não acessível.
- 19: dois posts do Google Testing Blog só comentários; Meszaros não aberto; iDFlakies só via survey.
- 20: survey de Yoo e Harman (2012) não abriu, citado o artigo FSE 2011; Predictive Test Selection só resumo; Accelerate não aberto.
- 21: How NOT to Measure Latency não aberta; Systems Performance só índice; post da SEEK com 403.
- 22: ensaio de Sridharan com 403, usado resumo de terceiros; resumos do WebFetch, não o texto integral.
- 23: vários 403 e 404; Explore It! via resenha e rascunho do autor; bug bash e dogfooding só por resultados de busca.
- 24: Fagan 1976 sem texto (PDF escaneado); Wiegers só sumário; estudos sobre IA preliminares; números de 200 a 400 linhas vêm de estudo de fornecedor.
- 25: O'Reilly e agileconnection com 403; Zeller, Agans, Kaner e McConnell não abertos; links de nao_cobre inferidos.
- 26: Sridharan e O'Reilly com 403; Test Sizes só comentários; página da Manning sem sumário.
