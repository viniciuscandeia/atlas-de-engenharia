---
assunto: produto-ux-e-processo
resumo: "Como decidir o que construir e como trabalhar: descoberta, pesquisa com usuários, métricas, experimentação (testes A/B) e processo ágil com gestão de fluxo."
quando_ler: "ao receber um pedido de funcionalidade, ao planejar pesquisa ou experimento, ao definir métricas e metas, ou ao desenhar o processo e os ritos de um time"
---
# Produto, UX e processo: índice

Assunto com 27 tópicos em arquivo único. Parte 1 (01-09): resultado, descoberta e pesquisa com usuários. Parte 2 (10-13): métricas e metas. Parte 3 (14-19): experimentação. Parte 4 (20-26): agilidade e fluxo. O 27 fecha com antipadrões e critérios de escolha.

Fora do escopo: desenho de mensagens e estados de erro na interface (ver [formulários](../arquitetura-de-clientes/09-formularios-e-entrada-de-dados.md) e [estados de interface](../arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede.md)) e critérios de acessibilidade (ver [acessibilidade](../arquitetura-de-clientes/19-acessibilidade.md)); o 06 trata só de como avaliá-los com usuários.

## Regras-núcleo

1. DEVE declarar o resultado esperado (mudança de comportamento) separado da entrega, porque entregar não garante valor. Ver [01](01-fundamentos-de-produto-e-processo.md).
2. DEVE avaliar os quatro riscos (valor, usabilidade, viabilidade técnica, viabilidade de negócio) antes de construir, porque a engenharia só controla bem o terceiro. Ver [01](01-fundamentos-de-produto-e-processo.md).
3. DEVE tratar pedido de funcionalidade como hipótese, com critério de decisão definido antes do experimento, porque critério posterior se ajusta ao dado. Ver [07](07-prototipacao-e-validacao-de-hipoteses.md).
4. DEVE manter contato semanal com usuários, conduzido pelo trio produto, design e engenharia, e uma oportunidade-alvo por vez. Ver [02](02-descoberta-continua-e-mapeamento-de-oportunidades.md).
5. DEVE perguntar sobre episódios passados específicos, nunca sobre intenção, e não apresentar a ideia ao participante, porque opinião declarada não prevê comportamento. Ver [04](04-pesquisa-qualitativa-com-usuarios.md).
6. DEVE exigir comportamento ou compromisso real (skin in the game) para afirmar demanda; opinião é a evidência mais fraca. Ver [07](07-prototipacao-e-validacao-de-hipoteses.md).
7. DEVERIA começar métricas pela decisão que elas informam, com definição operacional completa (fórmula, população, janela, fonte, dono) e contrapeso para cada alvo. Ver [10](10-metricas-de-produto-e-arvore-de-metricas.md).
8. DEVE medir retenção pelo evento de valor e por coorte em tempo relativo, e tratar preditor de retenção como hipótese até validar por experimento. Ver [11](11-analise-de-comportamento-de-uso.md).
9. DEVE tratar o efeito do desempenho sobre o negócio como hipótese causal e justificar trabalho técnico com cadeia causal e intervalo de efeito. Ver [12](12-metricas-de-produto-e-decisoes-tecnicas.md).
10. DEVE descrever meta como mudança observável com linha de base, alvo e prazo, e EVITAR ligar OKR a remuneração individual. Ver [13](13-metas-e-alinhamento-por-resultados.md).
11. DEVE definir antes do início hipótese, métrica primária, proteções, limiar prático, MDE, amostra, duração e regra de decisão do experimento, porque só randomização permite afirmar causa. Ver [14](14-fundamentos-de-experimentacao-e-testes-a-b.md).
12. EVITAR espiar resultado com teste de horizonte fixo; usar método sequencial planejado e corrigir multiplicidade. Ver [15](15-analise-estatistica-de-experimentos.md).
13. DEVE rodar o teste de SRM (desbalanceio de amostra) antes de ler qualquer efeito e bloquear resultado com SRM. Ver [16](16-infraestrutura-de-experimentacao.md) e [17](17-validade-e-armadilhas-de-experimentos.md).
14. DEVERIA usar desenho alternativo (grupo, alternância no tempo, diferença em diferenças) quando o A/B clássico não se aplica, declarando a premissa de identificação. Ver [18](18-alternativas-ao-teste-a-b-classico.md).
15. DEVE limitar trabalho em progresso, manter folga de capacidade e medir fluxo com percentis, nunca como meta individual. Ver [21](21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md) e [22](22-metricas-de-fluxo-de-trabalho.md).
16. DEVE dar a cada rito propósito, duração máxima e saída; rito sem decisão se elimina ou se funde. Ver [23](23-cadencias-e-ritos-do-time.md).
17. DEVE ter definição de pronto única e verificável, tratar definição de preparado como guia e ações de retrospectiva como hipóteses com dono. Ver [25](25-definicao-de-pronto-e-politicas-explicitas.md) e [26](26-retrospectivas-e-melhoria-continua.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de produto e processo](01-fundamentos-de-produto-e-processo.md) | Resultado versus entrega, quatro riscos, construir-medir-aprender, fábrica de funcionalidades | Ao receber um pedido de funcionalidade |
| 02 | [Descoberta contínua e mapeamento de oportunidades](02-descoberta-continua-e-mapeamento-de-oportunidades.md) | Trio de produto, árvore de oportunidades, premissas, priorização | Ao definir o que investigar antes de construir |
| 03 | [Modelos de usuário e jornada](03-modelos-de-usuario-e-jornada.md) | Jobs, personas, mapa de empatia, jornada, blueprint | Ao escolher artefato para representar usuários |
| 04 | [Pesquisa qualitativa com usuários](04-pesquisa-qualitativa-com-usuarios.md) | Entrevista, campo, diário, vieses, saturação, síntese | Ao planejar ou conduzir entrevistas |
| 05 | [Pesquisa quantitativa e questionários](05-pesquisa-quantitativa-e-questionarios.md) | Survey, amostragem, SUS, NPS, esforço, margem de erro | Ao medir atitude em escala |
| 06 | [Testes de usabilidade e avaliação de interface](06-testes-de-usabilidade-e-avaliacao-de-interface.md) | Teste moderado, tarefas, heurísticas, percurso cognitivo, cartões e árvore | Ao avaliar uma interface |
| 07 | [Prototipação e validação de hipóteses](07-prototipacao-e-validacao-de-hipoteses.md) | Hipótese falseável, técnicas por risco, força de evidência | Ao decidir como validar antes de construir |
| 08 | [Operação de pesquisa e gestão de achados](08-operacao-de-pesquisa-e-gestao-de-achados.md) | ResearchOps, recrutamento, consentimento, repositório de achados | Ao estruturar pesquisa recorrente |
| 09 | [Feedback contínuo em produção](09-feedback-continuo-de-usuarios-em-producao.md) | Canais, registro canônico, beta, fechamento do ciclo | Ao tratar feedback de usuários em uso |
| 10 | [Métricas de produto e árvore de métricas](10-metricas-de-produto-e-arvore-de-metricas.md) | Métrica norte, AARRR, HEART, definição operacional, Goodhart | Ao definir métricas de um produto |
| 11 | [Análise de comportamento de uso](11-analise-de-comportamento-de-uso.md) | Retenção, coortes, funis, ativação, armadilhas de agregação | Ao analisar uso e retenção |
| 12 | [Métricas de produto e decisões técnicas](12-metricas-de-produto-e-decisoes-tecnicas.md) | Cadeia técnico-experiência-negócio, proteções, justificar trabalho técnico | Ao ligar decisão técnica a resultado |
| 13 | [Metas e alinhamento por resultados](13-metas-e-alinhamento-por-resultados.md) | OKR, cadência, alinhamento sem cascata, trabalho técnico | Ao escrever ou avaliar metas |
| 14 | [Fundamentos de experimentação e testes A/B](14-fundamentos-de-experimentacao-e-testes-a-b.md) | Randomização, OEC, MDE, poder, tamanho de amostra | Ao desenhar um teste A/B |
| 15 | [Análise estatística de experimentos](15-analise-estatistica-de-experimentos.md) | Valor-p, sequencial, multiplicidade, método delta, CUPED | Ao analisar resultado de experimento |
| 16 | [Infraestrutura de experimentação](16-infraestrutura-de-experimentacao.md) | Atribuição por hash, exposição, camadas, rampa, SRM | Ao construir plataforma de experimentos |
| 17 | [Validade e armadilhas de experimentos](17-validade-e-armadilhas-de-experimentos.md) | Interferência, novidade, longo prazo, Simpson, Twyman | Ao desconfiar de um resultado |
| 18 | [Alternativas ao teste A/B clássico](18-alternativas-ao-teste-a-b-classico.md) | Switchback, bandidos, diferença em diferenças, controle sintético | Quando o A/B não se aplica |
| 19 | [Programa de experimentação: governança e ética](19-programa-de-experimentacao-governanca-e-etica.md) | Maturidade, pré-registro, repositório, triagem ética | Ao montar ou governar um programa |
| 20 | [Fundamentos de agilidade e pensamento lean](20-fundamentos-de-agilidade-e-pensamento-lean.md) | Controle empírico, princípios ágeis, desperdícios, economia de fluxo | Ao escolher ou revisar o processo do time |
| 21 | [Gestão de fluxo e limite de WIP](21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md) | Sistema puxado, lei de Little, filas, restrições | Quando o trabalho demora ou se acumula |
| 22 | [Métricas de fluxo de trabalho](22-metricas-de-fluxo-de-trabalho.md) | Tempo de ciclo, vazão, CFD, SLE, idade do item | Ao medir e prever entrega |
| 23 | [Cadências e ritos do time](23-cadencias-e-ritos-do-time.md) | Iteração fixa versus fluxo, ritos, ciclos longos, fusos | Ao desenhar a rotina do time |
| 24 | [Gestão e refinamento de backlog](24-gestao-e-refinamento-de-backlog.md) | Backlog ordenado, DEEP, refinamento, reserva de capacidade | Quando o backlog cresce sem controle |
| 25 | [Definição de pronto e políticas explícitas](25-definicao-de-pronto-e-politicas-explicitas.md) | DoD, DoR, degraus de pronto, políticas | Ao acordar o que significa pronto |
| 26 | [Retrospectivas e melhoria contínua](26-retrospectivas-e-melhoria-continua.md) | Fases, PDCA, condição-alvo, ações como hipóteses | Quando as ações de melhoria não andam |
| 27 | [Antipadrões e critérios de escolha](27-antipadroes-e-criterios-de-escolha-em-produto-e-processo.md) | Catálogo de antipadrões, escolha de método, rigor por estágio | Para decidir método e dose de processo |

## Ordem de leitura sugerida

- Pedido de funcionalidade nova: 01, 02, 07, 27.
- Produto novo sem usuários: 01, 02, 03, 04, 07, 27.
- Entender usuários (pesquisa): 04, 05, 06, 08, 03.
- Definir métricas e metas: 10, 13, 11, 12.
- Rodar o primeiro teste A/B: 14, 15, 17, 16, 19.
- Resultado de experimento suspeito: 17, 16, 15.
- A/B inviável (pouco tráfego, mercado de dois lados, lançamento já feito): 18, 14, 27.
- Time lento ou com fila de trabalho: 21, 22, 24, 20.
- Redesenhar ritos e processo: 20, 23, 25, 26, 27.
- Justificar trabalho técnico ao negócio: 12, 10, 13.

## Bibliografia essencial

Livros:

- Kohavi, Tang e Xu, Trustworthy Online Controlled Experiments: https://experimentguide.com/ (tópicos 14 a 19, 27).
- Torres, Continuous Discovery Habits: https://www.producttalk.org/continuous-discovery-habits/ (02).
- Perri, Escaping the Build Trap: https://www.melissaperri.com/book (01, 27).
- Ries, The Lean Startup: https://theleanstartup.com/principles (01).
- Cagan, Inspired (via artigos do autor em https://www.svpg.com/) (01, 07, 09, 27).
- Seiden, Outcomes Over Output (13); Hall, Just Enough Research: https://abookapart.com/products/just-enough-research (08, 27).
- Bland e Osterwalder, Testing Business Ideas: https://www.strategyzer.com/library/testing-business-ideas-book-summary (07).
- Vacanti, Actionable Agile Metrics (22); Reinertsen, Principles of Product Development Flow (20, 21).
- Google SRE Book: https://sre.google/sre-book/introduction/ (12).
- Singer, Shape Up: https://basecamp.com/shapeup (23, 24).

Artigos e guias:

- SVPG, os quatro riscos: https://www.svpg.com/four-big-risks/
- Product Talk, árvore de oportunidades: https://www.producttalk.org/opportunity-solution-tree/
- NN/g, métodos de pesquisa: https://www.nngroup.com/articles/which-ux-research-methods/
- NN/g, regra dos 5 usuários: https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/
- Google, HEART: https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/36299.pdf
- Kohavi et al. 2009, guia de experimentos controlados: https://ai.stanford.edu/~ronnyk/2009controlledExperimentsOnTheWebSurvey.pdf
- Kohavi, Henne e Sommerfield (KDD 2007), guia prático anterior: https://exp-platform.com/Documents/GuideControlledExperiments.pdf
- Tang et al. 2010, infraestrutura de experimentos sobrepostos: https://research.google.com/pubs/archive/36500.pdf
- Deng et al., CUPED: https://www.exp-platform.com/Documents/2013-02-CUPED-ImprovingSensitivityOfControlledExperiments.pdf
- Johari et al., inferência sempre válida: https://arxiv.org/pdf/1512.04922
- Miller, como não rodar um teste A/B: https://www.evanmiller.org/how-not-to-run-an-ab-test.html
- Guia do Scrum: https://scrumguides.org/scrum-guide.html
- Manifesto e princípios ágeis: https://agilemanifesto.org/principles.html
- Guia Kanban: https://kanbanguides.org/english/
- Fowler, agilidade e falso ágil: https://martinfowler.com/articles/agile-aus-2018.html
- Fontes completas por tópico: ver o registro em `_pesquisa/fontes/produto-ux-e-processo.md`.
