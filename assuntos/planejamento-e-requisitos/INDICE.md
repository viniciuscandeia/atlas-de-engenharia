---
assunto: "planejamento-e-requisitos"
resumo: "Do pedido vago ao plano: requisitos, atributos de qualidade e cenários, trade-offs, riscos, modelagem de domínio (linguagem, subdomínios, contextos), especificação, histórias, critérios de aceite, MVP, arquitetura mínima, estimativa, priorização e roadmap."
quando_ler: "Antes de projetar ou construir algo novo, ao receber requisito, backlog ou prazo, ao decidir o que entra na primeira entrega, ao dividir um domínio em partes, ao comparar alternativas arquiteturais ou ao montar o plano de entregas."
---

# Planejamento e requisitos: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist e antipadrões. O tópico 02 é uma subpasta: abra o `INDICE.md` dela e depois só o subtópico necessário.

## Regras-núcleo

1. DEVE classificar cada requisito de sistema em funcional, desempenho, qualidade específica ou restrição, tratar restrição como categoria própria (origem, dono, justificativa, validade) e identificar os requisitos arquiteturalmente significativos antes de escolher estrutura ou tecnologia, porque o tipo muda o projeto e a redação não define o tipo. Ver [01](01-fundamentos-de-requisitos.md).
2. DEVE escolher 3 a 5 atributos de qualidade que dirigem a arquitetura (teto informal 7), só os que mudam a estrutura, registrando os excluídos com nível mínimo, porque a arquitetura permite o atributo mas não o garante e tudo prioritário não prioriza nada. Ver [02](02-atributos-de-qualidade/INDICE.md), [02/05](02-atributos-de-qualidade/05-selecao-dos-atributos-prioritarios.md).
3. DEVE transformar todo atributo citado por nome em cenário com estímulo, resposta e medida, mais ambiente quando a medida depende dele; unidade, janela e população em toda medida, percentil em vez de média, e dono e objetivo de negócio em todo limiar, porque adjetivo ("rápido") não é requisito. Ver [03](03-cenarios-de-atributos-de-qualidade.md).
4. DEVE comparar pelo menos duas alternativas reais, cada uma com desvantagem e risco declarados, classificar a decisão como mão única ou mão dupla, dimensionar o rigor por isso e obter aceite do atributo sacrificado, porque trade-off não aprovado vira risco. Ver [04](04-analise-de-trade-offs.md).
5. DEVE escrever risco como cenário de falha testável (dono, indicador, mitigação), registrar premissa com evidência, dono e data de validação, testar a mais arriscada primeiro por spike com pergunta e prazo, e limitar o projeto antecipado ao ponto em que o risco técnico cai abaixo dos não técnicos, porque esforço de projeto sem proporção ao risco é desperdício. Ver [05](05-riscos-premissas-e-incertezas.md).
6. DEVE manter uma linguagem por bounded context, igual em fala, requisitos, código, testes e interface, tratar mudança de termo como mudança de modelo e descobrir linguagem e fronteiras com especialistas em oficina; contexto candidato é hipótese, não decisão, porque o mesmo termo com dois sentidos é o sinal mais forte de fronteira. Ver [06](06-linguagem-ubiqua.md), [08](08-bounded-contexts.md), [10](10-event-storming.md), [11](11-domain-storytelling-e-modelagem-colaborativa.md).
7. DEVE classificar subdomínios em núcleo, suporte e genérico como hipótese revisável, concentrar modelagem profunda no núcleo e comprar ou adotar o genérico; EVITAR derivar serviços direto de subdomínios, porque subdomínio é espaço do problema e contexto é espaço da solução. Ver [07](07-subdominios-e-destilacao-do-dominio.md), [08](08-bounded-contexts.md).
8. DEVE definir upstream e downstream pela influência real (quem muda sem pedir permissão), isolar o núcleo de modelos externos fracos com camada de tradução e usar partnership ou kernel compartilhado só com colaboração e cadência reais, porque cada aresta do mapa é dependência de planejamento. Ver [09](09-context-mapping.md).
9. DEVE especificar comportamento com caso de uso por objetivo (cenário principal único, desvios em extensões), regras de negócio em catálogo declarativo separado do fluxo e tabela de decisão completa e consistente quando o resultado depende de combinação de condições, porque fluxo diz como interagir e regra diz o que é permitido. Ver [12](12-casos-de-uso-e-especificacao-funcional.md).
10. DEVE fatiar histórias na vertical (cada fatia atravessa as camadas necessárias para um cenário estreito e demonstrável), verificar INVEST e exigir confirmação (exemplos) antes de entrar em desenvolvimento; NUNCA fatiar por camada ou papel profissional, porque fatia horizontal não entrega valor nem aprendizado. Ver [13](13-historias-de-usuario-e-fatiamento.md).
11. DEVE definir critério de aceite como exemplo concreto, declarativo e binário, descoberto em conversa entre negócio, desenvolvimento e teste antes de implementar, com requisito não funcional mensurável; critério é do item e definição de pronto é do incremento, porque atender aos critérios é necessário mas não suficiente. Ver [14](14-criterios-de-aceite-e-bdd.md).
12. DEVE tratar MVP como experimento: hipótese falseável, critérios numéricos de sucesso e fracasso antes de construir, a hipótese mais arriscada primeiro e o tipo de MVP mais barato que ainda mede comportamento real; segurança, integridade de dados e dinheiro, conformidade e fluxo central NÃO entram na barganha de escopo. Ver [15](15-mvp-produto-minimo-viavel.md).
13. DEVE construir a arquitetura mínima viável: decidir cedo o que é de mão única (fronteiras e dono dos dados, contratos e identificadores publicados, formatos de dinheiro e tempo, isolamento entre clientes), adiar o resto com gatilho mensurável, e começar por um esqueleto ambulante em código de produção com build, deploy e teste ponta a ponta automatizados; EVITAR dimensionar por escala hipotética. Ver [16](16-arquitetura-minima-viavel.md).
14. DEVE comunicar estimativa como faixa com nível de confiança, separar estimativa, meta e compromisso, combinar visão de dentro e de fora feitas de forma independente e prever por vazão só com processo estável; NUNCA usar velocidade como meta nem comparar equipes, porque ponto único e estimativa sem confiança viram compromisso. Ver [17](17-estimativa.md).
15. DEVE ordenar por custo do atraso dividido pela duração, tirar inegociáveis (norma, segurança mínima) da pontuação, pôr requisito não funcional e trabalho técnico na mesma fila e planejar em roadmap por resultados com horizontes (agora detalhado, depois em problemas), marcos com critério de saída verificável e replanejamento por gatilho de evidência, porque datas e pontuação precisa dão falsa certeza. Ver [18](18-priorizacao-de-escopo.md), [19](19-roadmap-incremental.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de requisitos](01-fundamentos-de-requisitos.md) | Funcional, desempenho, qualidade específica e restrição; ASRs e drivers; requisito verificável; implícitos, premissas, rastreabilidade | Ao receber pedido, especificação ou backlog, antes de propor arquitetura |
| 02 | [Atributos de qualidade](02-atributos-de-qualidade/INDICE.md) | Modelos de qualidade, catálogo de atributos de execução e de evolução e operação, conflitos e reforços, seleção dos prioritários (5 subtópicos) | Ao levantar atributos, antes de escrever cenários ou escolher estilo |
| 03 | [Cenários de atributos de qualidade](03-cenarios-de-atributos-de-qualidade.md) | Cenário de seis partes, árvore de utilidade, workshop de qualidade, quantificação, percentis, metas com dono | Requisito não funcional vago, definir métrica e limiar |
| 04 | [Análise de trade-offs](04-analise-de-trade-offs.md) | Pontos de sensibilidade e de trade-off, avaliação leve, análise econômica, matriz ponderada, reversibilidade, último momento responsável | Escolher entre alternativas que trocam atributos, decidir agora ou adiar |
| 05 | [Riscos, premissas e incertezas](05-riscos-premissas-e-incertezas.md) | Projeto dirigido por risco, registro de premissas, spike e prova de conceito, pre-mortem, risk storming, critério de parada | Fechar plano técnico, plano depende de algo não verificado |
| 06 | [Linguagem ubíqua](06-linguagem-ubiqua.md) | Vocabulário único por contexto, glossário vivo, sinônimos e homônimos, termos de legado, política de idioma | Nomear conceitos, negócio e time falam palavras diferentes |
| 07 | [Subdomínios e destilação](07-subdominios-e-destilacao-do-dominio.md) | Núcleo, suporte e genérico, destilação, core domain chart, construir ou comprar, mudança de tipo | Sistema novo ou iniciativa grande, antes de definir contextos e prioridades |
| 08 | [Bounded contexts](08-bounded-contexts.md) | Fronteira de modelo e linguagem, heurísticas, dimensionamento, canvas, fronteira errada e redesenho | Decompor domínio antes de módulos, serviços ou times |
| 09 | [Context mapping](09-context-mapping.md) | Padrões de relação entre contextos, upstream e downstream, poder, desenho e uso do mapa para riscos e roadmap | Integrar contextos ou times, herdar sistema sem fronteiras claras |
| 10 | [Event storming](10-event-storming.md) | Oficina de eventos em três níveis, notação, facilitação, hotspots, derivação de contextos e backlog | Descobrir ou alinhar domínio complexo com especialistas |
| 11 | [Domain storytelling e modelagem colaborativa](11-domain-storytelling-e-modelagem-colaborativa.md) | Histórias de domínio, event modeling, fluxo de mensagens, impact mapping, mapa de evolução, roteiro de oito passos | Escolher a oficina certa por objetivo e público |
| 12 | [Casos de uso e especificação funcional](12-casos-de-uso-e-especificacao-funcional.md) | Caso de uso por objetivo, regras de negócio, tabelas de decisão, requisitos em sintaxe controlada, job stories, calibração do detalhe | Transformar necessidade em comportamento a construir |
| 13 | [Histórias de usuário e fatiamento](13-historias-de-usuario-e-fatiamento.md) | Três Cs, INVEST, fatia vertical, padrões de divisão, mapa de histórias, NFR e trabalho técnico no backlog | Quebrar requisito ou épico, montar backlog inicial |
| 14 | [Critérios de aceite e BDD](14-criterios-de-aceite-e-bdd.md) | Exemplos concretos, example mapping, cenários declarativos, NFR mensurável, definição de pronto e de preparado | Detalhar história antes de implementar, escrever critérios |
| 15 | [MVP](15-mvp-produto-minimo-viavel.md) | MVP como experimento, tipos, comparação com protótipo, PoC e MMF, corte de escopo, qualidade inegociável | Pedido de primeira versão, escopo inicial grande demais |
| 16 | [Arquitetura mínima viável](16-arquitetura-minima-viavel.md) | Escolhas fundamentais mínimas, esqueleto ambulante, decidir cedo versus adiar, gatilhos de revisão | Produto ou módulo novo, tentação de construir para escala hipotética |
| 17 | [Estimativa](17-estimativa.md) | Estimativa, meta e compromisso, faixas, analogia, três pontos, estimativa relativa, previsão por vazão, vieses | Pedido de prazo ou custo, plano de entrega |
| 18 | [Priorização de escopo](18-priorizacao-de-escopo.md) | Técnicas por tipo de decisão, custo do atraso, ajustes por risco e dependência, falsa precisão, NFR na fila | Decidir ordem ou cortar escopo, calibrar modelo de pontuação |
| 19 | [Roadmap incremental](19-roadmap-incremental.md) | Incremental e iterativo, roadmap por resultados, horizontes, bandas, marcos, replanejamento | Montar plano de entregas, roadmap técnico, rever plano |

## Ordem de leitura sugerida

- Sistema novo: 01, 02 (INDICE e subtópico 05), 03, 05, 07, 08, 15, 16, 19.
- Pedido, especificação ou backlog recebido: 01, 12, 13, 14; depois 03 se houver requisito não funcional vago.
- Requisito não funcional vago ("rápido", "seguro", "disponível"): 03, 02, 14.
- Escolher entre alternativas arquiteturais: 04, 03, 05; depois 16 se a decisão puder esperar.
- Domínio complexo ou fronteiras confusas: 10 ou 11, 06, 07, 08, 09.
- Dividir em módulos, serviços ou times: 07, 08, 09.
- Herdar legado sem fronteiras claras: 09, 08, 06, 05.
- Detalhar história para implementar: 12, 13, 14.
- Escopo grande demais ou "primeira versão": 15, 18, 13, 16.
- Pedido de prazo ou compromisso de data: 17, 05, 18, 19.
- Montar ou rever plano de entregas: 19, 18, 17, 05.
- Decisão técnica de mão única ou incerteza tecnológica: 05, 04, 16.

## Bibliografia essencial

Livros:

- Bass, Clements, Kazman, Software Architecture in Practice (4ª ed.). https://www.pearson.com/en-us/subject-catalog/p/software-architecture-in-practice/P200000000111/9780137468218 (01, 02, 03, 04, 16)
- Wiegers e Beatty, Software Requirements (3ª ed.). https://www.pearson.com/en-au/subject-catalog/p/software-requirements/P200000000686/9780735679627 (01, 12, 18)
- Erder, Pureur, Woods, Continuous Architecture in Practice. https://www.informit.com/articles/article.aspx?p=3128836&seqNum=3 (01, 03, 16)
- Cervantes e Kazman, Designing Software Architectures. https://www.informit.com/articles/article.aspx?p=2738304&seqNum=4 (01)
- Evans, Domain-Driven Design (versão de referência do autor). https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf (06, 07, 08, 09)
- Khononov, Learning Domain-Driven Design (resumo por capítulo de terceiros; livro não aberto). https://www.web-developpeur.com/en/library/learning-domain-driven-design/ (08, 09, 10)
- Vernon, Implementing Domain-Driven Design (capítulo de amostra). https://www.informit.com/articles/article.aspx?p=1944876&seqNum=3 (06)
- Brandolini, Introducing EventStorming (só sumário). https://leanpub.com/introducing_eventstorming (10)
- Hofer e Schwentner, Domain Storytelling. https://domainstorytelling.org/book (11)
- Fairbanks, Just Enough Software Architecture. https://www.georgefairbanks.com/software-architecture/risk-driven-model/ (05, 16)
- DeMarco e Lister, Waltzing with Bears (trecho). https://www.informit.com/articles/article.aspx?p=2123314&seqNum=2 (05)
- Patton, User Story Mapping (material do autor). https://www.jpattonassociates.com/the-new-backlog/ (13, 15, 19)
- Adzic, Specification by Example (só a página da editora). https://www.manning.com/books/specification-by-example (14)
- McConnell, Software Estimation (cap. 1). https://www.microsoftpressstore.com/articles/article.aspx?p=2191414 (17)
- Cohn, Agile Estimating and Planning (páginas do autor). https://www.mountaingoatsoftware.com/agile/agile-estimation-estimating-with-story-points (13, 17, 18, 19)

Artigos e papers:

- Glinz, On Non-Functional Requirements. https://files.ifi.uzh.ch/rerg/amadeus/publications/papers/RE07_Glinz.pdf (01)
- SEI, Quality Attribute Workshops. https://people.computing.clemson.edu/~johnmc/courses/cpsc875/resources/qaw.pdf (03)
- SEI, The Architecture Tradeoff Analysis Method. https://www.sei.cmu.edu/documents/629/2000_005_001_13706.pdf (04)
- SEI, Cost Benefit Analysis Method. https://www.sei.cmu.edu/documents/696/2002_005_001_14084.pdf (04, 18)
- Gilb, Planguage e quantificação. https://accu.org/journals/overload/13/70/gilb_299 (03)
- Klein, Performing a Project Premortem. https://comprobo24.github.io/assignments/performing_a_project_premortem.pdf (05)
- Fairbanks, Agile architecture (modelo dirigido por risco). https://www.methodsandtools.com/archive/agilearchi.html (05, 16)
- Pureur e Bittner, Minimum Viable Architecture. https://www.infoq.com/articles/minimum-viable-architecture (16)
- Flyvbjerg, reference class forecasting e falácia do planejamento. https://arxiv.org/pdf/1302.3642 (17)
- Jørgensen, princípios de estimativa por especialistas. https://cms.simula.no/sites/default/files/publications/SE.4.Joergensen.2004.c.pdf (17)
- Larman e Basili, Iterative and Incremental Development: a brief history. https://mosaicprojects.com.au/PDF-Gen/History_of_Iterative_and_Incremental_Development.pdf (19)
- Wiegers, First Things First (priorização). https://www.cs.hmc.edu/~markk/SWE_copies/prioritizing.html (18)

Sites e documentação:

- IREB CPRE Glossary. https://hub.ireb.org/legacy/hub-download/media/pages/downloads/cpre-glossary/510f672cfd-1760005471/ireb_cpre_glossary_en_2.2.pdf (01)
- ISO/IEC 25010 (catálogo de características). https://iso25000.com/index.php/en/iso-25000-standards/iso-25010 (02)
- arc42, catálogo de qualidades. https://quality.arc42.org/ (02, 03)
- DDD Crew (bounded context canvas, context mapping, core domain charts, modelagem). https://github.com/ddd-crew/context-mapping (07, 08, 09, 11)
- EARS, Easy Approach to Requirements Syntax. https://alistairmavin.com/ears/ (12)
- Documentação de BDD e Gherkin. https://cucumber.io/docs/bdd/ (14)
- Fowler, Is Design Dead? e verbetes de arquitetura. https://martinfowler.com/articles/designDead.html (04, 16)
- Cost of Delay e CD3 (Black Swan Farming). https://blackswanfarming.com/cost-of-delay-divided-by-duration/ (18)
- Agile Alliance, glossário. https://www.agilealliance.org/glossary/mvp/ (13, 14, 15, 19)

Fontes completas por tópico: `_pesquisa/fontes/planejamento-e-requisitos.md`.
