---
assunto: "testes-e-qualidade"
resumo: "Como projetar, escrever, organizar, medir e manter testes e práticas de qualidade (níveis, estratégia, técnicas, dublês, TDD, contrato, flaky, escala, produção, revisão de código e gestão de defeitos)."
quando_ler: "Ao definir ou revisar estratégia de testes, escrever ou corrigir testes, decidir o nível e o tipo de teste, combater testes lentos ou intermitentes, medir eficácia da suíte, tratar defeitos escapados ou revisar código."
---

# Testes e qualidade: índice

Este índice orienta agentes de IA. Leia as regras-núcleo primeiro, depois abra só os tópicos que o cenário exigir. Cada tópico traz as 7 seções do modelo, com regras numeradas, decisões, antipadrões e exemplo agnóstico.

## Regras-núcleo

1. DEVE declarar o objetivo de cada teste (regressão, documentação, feedback de design, descoberta) e definir um oráculo independente da implementação antes de escrever a asserção. Porque os objetivos conflitam e oráculo circular só confirma o que o código já faz. Ver [01](01-fundamentos-de-testes-e-qualidade.md).
2. DEVE tratar suíte verde como ausência de falha observada, nunca como prova de correção. Porque teste mostra a presença de defeitos, não a ausência. Ver [01](01-fundamentos-de-testes-e-qualidade.md).
3. DEVE classificar cada teste por escopo e por tamanho e escolher o menor nível que detecta o defeito visado; o topo (ponta a ponta) fica só para o que os níveis baixos não cobrem. Porque custo, lentidão e fragilidade crescem com o escopo. Ver [02](02-niveis-e-escopos-de-teste.md) e [03](03-estrategia-de-testes-piramide-e-trofeu.md).
4. DEVE derivar a forma do portfólio de risco e arquitetura, não de percentuais fixos, e revisar a estratégia com dados de defeitos escapados. Porque pirâmide, troféu e favo de mel são heurísticas, não leis. Ver [03](03-estrategia-de-testes-piramide-e-trofeu.md) e [26](26-antipadroes-e-criterios-de-escolha-em-testes.md).
5. DEVE derivar casos da especificação (classes de equivalência, valores-limite, tabela de decisão, estados) e usar a estrutura do código só para auditar lacunas. Porque teste gerado pela estrutura herda os erros da implementação. Ver [04](04-tecnicas-de-projeto-de-casos-de-teste.md).
6. DEVE escrever testes lineares, com um comportamento por teste, verificando estado observável pela API pública, com nome em condição, ação e resultado. Porque teste acoplado à estrutura interna quebra a cada refatoração. Ver [05](05-anatomia-de-testes-e-test-smells.md).
7. DEVE separar lógica de decisão pura da orquestração e tornar explícitas as fontes de não determinismo (relógio, aleatoriedade, rede, arquivos). Porque o que não se controla nem se observa não se testa bem. Ver [06](06-testabilidade.md).
8. DEVERIA preferir implementação real; usar fake com dono e suíte de contrato; reservar mock para comando com efeito externo em dependência não gerenciada; nunca dublar tipo que não se controla (envolver em adaptador). Porque dublê divergente do real passa por cima de defeitos. Ver [07](07-dubles-de-teste.md).
9. DEVE ver o teste falhar pelo motivo esperado antes de escrever código de produção em TDD, avançar em passos curtos e refatorar só no verde. Porque teste que nunca falhou não prova nada. Ver [08](08-tdd.md).
10. DEVE testar fronteiras com dependência real efêmera do mesmo motor e verificar contrato entre serviços dos dois lados, com versão exata e consulta de implantabilidade no pipeline. Porque dublê sem verificação envelhece em silêncio. Ver [09](09-testes-de-integracao.md) e [10](10-testes-de-contrato.md).
11. DEVE manter poucos testes ponta a ponta, só de jornadas críticas, com camadas (casos, DSL, drivers) e esperas por condição; falha de topo sem falha abaixo exige novo teste abaixo. Porque variações e bordas custam menos nos níveis inferiores. Ver [11](11-testes-ponta-a-ponta-e-de-aceitacao.md).
12. DEVE manter cada teste isolado, determinístico e hermético na rotina, com dados por teste (builders, semente registrada) e terceiros atrás de simulador verificado. Porque estado compartilhado e rede externa geram intermitência. Ver [13](13-dados-de-teste.md), [14](14-isolamento-hermeticidade-e-dependencias-externas.md) e [19](19-testes-flaky.md).
13. DEVE tratar toda falha intermitente como defeito a classificar; reexecução automática só limitada, contabilizada e relatada; quarentena com dono e prazo. Porque tolerar intermitência corrói a confiança em todo o gate. Ver [19](19-testes-flaky.md).
14. EVITAR cobertura global como meta (piso à parte para tratadores de erro é legítimo): usar como detector de lacunas, medir o diff na revisão e complementar com teste de mutação em módulos críticos e métricas de resultado. Porque cobertura mede execução, não verificação, e metas viram alvo (lei de Goodhart). Ver [16](16-testes-de-mutacao.md), [17](17-cobertura-e-metricas-de-eficacia-de-testes.md).
15. DEVE manter a suíte rápida em escala: orçamento de feedback por estágio, partição por duração, seleção por impacto, pré-integração só com testes confiáveis e poda de testes redundantes. Porque suíte lenta é contornada ou ignorada. Ver [20](20-suite-de-testes-em-escala.md).
16. DEVE transformar todo defeito escapado em teste de regressão escrito antes da correção e classificar o escape pela camada mais cedo de detecção, sem culpados. Porque cada escape revela uma lacuna de teste, processo ou ferramenta. Ver [25](25-gestao-de-defeitos-e-testes-de-regressao.md).
17. DEVERIA revisar código por saúde do código (aprovar o que melhora), com mudanças pequenas, resposta em até um dia útil, automação antes do humano e rigor igual para código gerado por máquina. Porque a revisão serve mais a conhecimento e manutenibilidade que à caça de defeitos. Ver [24](24-code-review.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de testes e qualidade](01-fundamentos-de-testes-e-qualidade.md) | Objetivos do teste, erro/defeito/falha, verificação e validação, problema do oráculo, limites do teste, qualidade interna e externa. | Ao começar o assunto, alinhar vocabulário ou questionar o valor de um teste. |
| 02 | [Níveis e escopos de teste](02-niveis-e-escopos-de-teste.md) | Escopo versus tamanho, unidade, solitário e sociável, fronteira de teste, defeitos por nível. | Ao classificar testes ou decidir em que nível testar. |
| 03 | [Estratégia de testes: pirâmide, troféu e outras formas](03-estrategia-de-testes-piramide-e-trofeu.md) | Formas de portfólio, quadrantes, alocação por risco, migração de portfólio invertido. | Ao desenhar ou revisar a estratégia de testes de um sistema. |
| 04 | [Técnicas de projeto de casos de teste](04-tecnicas-de-projeto-de-casos-de-teste.md) | Equivalência, limites, tabelas de decisão, estados, combinatório, adivinhação de erros, critério de parada. | Ao decidir quais casos escrever para uma regra. |
| 05 | [Anatomia de testes e test smells](05-anatomia-de-testes-e-test-smells.md) | Fases do teste, nomes, asserções, fixtures, DAMP versus DRY, catálogo de test smells. | Ao escrever ou revisar um teste, ou ao limpar testes frágeis. |
| 06 | [Testabilidade](06-testabilidade.md) | Controlabilidade, observabilidade, núcleo funcional e casca imperativa, portas e adaptadores. | Quando o código é difícil de testar. |
| 07 | [Dublês de teste](07-dubles-de-teste.md) | Cinco tipos de dublê, estado versus interação, dependências gerenciadas, fakes com dono. | Ao decidir se e como substituir uma dependência. |
| 08 | [TDD](08-tdd.md) | Ciclo vermelho-verde-refatorar, falsificar e triangular, de dentro para fora e de fora para dentro, evidência empírica. | Ao adotar ou praticar TDD, ou ao avaliar quando não usar. |
| 09 | [Testes de integração](09-testes-de-integracao.md) | Integração estreita e ampla, dependência real efêmera, isolamento, consumidores assíncronos. | Ao testar banco, fila ou cliente de serviço. |
| 10 | [Testes de contrato](10-testes-de-contrato.md) | Contrato dirigido pelo consumidor, estados do provedor, matriz de compatibilidade, decisão de implantar. | Ao integrar serviços de equipes diferentes. |
| 11 | [Testes ponta a ponta e de aceitação](11-testes-ponta-a-ponta-e-de-aceitacao.md) | Jornadas críticas, quatro camadas, objetos de página, esperas, fumaça, regressão visual. | Ao criar ou enxugar testes de jornada. |
| 12 | [Aprovação, snapshot e caracterização](12-testes-de-aprovacao-snapshot-e-caracterizacao.md) | Referência aprovada como código, normalização, caracterização de legado, comparação entre versões. | Ao cobrir legado sem testes ou usar snapshots. |
| 13 | [Dados de teste](13-dados-de-teste.md) | Fresh fixture, builders, geração com semente, cópia de produção, isolamento paralelo. | Ao montar dados para testes ou ao paralelizar. |
| 14 | [Isolamento, hermeticidade e dependências externas](14-isolamento-hermeticidade-e-dependencias-externas.md) | Testes herméticos, simuladores e gravações com dono, ambientes efêmeros. | Ao lidar com terceiros, ambientes compartilhados ou rede nos testes. |
| 15 | [Testes de propriedade](15-testes-de-propriedade.md) | Famílias de propriedades, geradores, redução, testes com estado e modelo, relação metamórfica. | Quando exemplos não bastam ou o espaço de entrada é grande. |
| 16 | [Testes de mutação](16-testes-de-mutacao.md) | Mutantes, escore, equivalentes, mutação baseada em diff, destino de sobreviventes. | Ao medir se a suíte detecta defeitos. |
| 17 | [Cobertura e métricas de eficácia](17-cobertura-e-metricas-de-eficacia-de-testes.md) | Critérios de cobertura, evidência empírica, cobertura do diff, métricas de resultado. | Ao definir ou criticar metas de cobertura. |
| 18 | [Sistemas concorrentes e distribuídos](18-testes-de-sistemas-concorrentes-e-distribuidos.md) | Simulação determinística, injeção de falhas, verificação de histórico, especificação leve. | Ao testar concorrência, replicação ou tratamento de falha de rede. |
| 19 | [Testes flaky](19-testes-flaky.md) | Taxonomia de causas, esperas condicionais, quarentena, detecção, reprodução. | Quando testes falham de forma intermitente. |
| 20 | [Suíte de testes em escala](20-suite-de-testes-em-escala.md) | Orçamento de feedback, paralelização, seleção por impacto, cache, poda, propriedade. | Quando a suíte fica lenta ou grande. |
| 21 | [Testes de carga e de desempenho](21-testes-de-carga.md) | Modelo de carga, gerador aberto e fechado, omissão coordenada, critérios, estresse. | Ao validar capacidade, latência ou ruptura. |
| 22 | [Testes em produção](22-testes-em-producao.md) | Sondas sintéticas, espelhamento, execução paralela controle e candidato, tráfego marcado. | Ao verificar o que só aparece em produção. |
| 23 | [Testes exploratórios e verificação manual](23-testes-exploratorios-e-qualidade-manual.md) | Missões, sessões, heurísticas, destino dos achados, quando automatizar. | Ao planejar teste manual ou exploratório. |
| 24 | [Code review](24-code-review.md) | Padrão do revisor, tamanho de mudança, velocidade, comentários, automação, código gerado por IA. | Ao desenhar o processo de revisão ou revisar uma mudança. |
| 25 | [Gestão de defeitos e testes de regressão](25-gestao-de-defeitos-e-testes-de-regressao.md) | Relato, severidade e prioridade, redução, bissecção, teste vermelho, análise de escape. | Ao tratar um defeito do relato à prevenção. |
| 26 | [Antipadrões e critérios de escolha](26-antipadroes-e-criterios-de-escolha-em-testes.md) | Mapa de técnicas por risco, calibragem por estágio, recuperação de base mal coberta, sinais de perda de confiança. | Ao escolher o conjunto de práticas ou diagnosticar uma estratégia ruim. |

## Ordem de leitura sugerida

- **Sistema novo ou time novo:** 01, 02, 03, 26, 05, 06, 08, 09, 10, 11, 24.
- **Escrever bons testes de unidade:** 02, 04, 05, 06, 07, 08, 13.
- **Base legada sem testes:** 12, 06, 26, 25, 17.
- **Testes lentos:** 20, 02, 03, 14, 19, 13.
- **Testes intermitentes:** 19, 14, 13, 06, 11, 18.
- **Integração entre serviços:** 09, 10, 14, 07, 22.
- **Medir se os testes são bons:** 17, 16, 15, 01, 26.
- **Sistema concorrente ou distribuído:** 18, 15, 14, 09, 22.
- **Capacidade e desempenho:** 21, 22, 14, 20.
- **Defeito escapou para produção:** 25, 26, 03, 22, 24.
- **Processo de revisão de código:** 24, 25, 05, 20.
- **Teste manual ou exploratório:** 23, 11, 03.

## Bibliografia essencial

Livros e guias de acesso aberto:

- Winters, Manshreck e Wright, *Software Engineering at Google*, caps. 9 (revisão), 11 (teste), 12 (testes de unidade), 13 (dublês), 14 (testes maiores), 23 (integração contínua): https://abseil.io/resources/swe-book/html/ch11.html
- Beyer et al., *Site Reliability Engineering*, cap. 17, testes de confiabilidade: https://sre.google/sre-book/testing-reliability/
- Myers, *The Art of Software Testing*, cap. 4 (excerto): https://www.cs.purdue.edu/homes/bxd/307/MyersChap04.html
- Beck, *Test-Driven Development By Example* (excerto): https://informit.com/articles/article.aspx?p=30641
- Khorikov, *Unit Testing: Principles, Practices, and Patterns*: https://www.manning.com/books/unit-testing
- Aniche, *Effective Software Testing*: https://livebook.manning.com/book/effective-software-testing/chapter-1/v-2
- Hebert, *Property-Based Testing with PropEr, Erlang, and Elixir*: https://propertesting.com/
- Meszaros, *xUnit Test Patterns* e Feathers, *Working Effectively with Legacy Code* (não abertos; citados por conhecimento consolidado nos tópicos).

Artigos e blogs mais citados:

- Fowler, A Practical Test Pyramid: https://martinfowler.com/articles/practical-test-pyramid.html
- Fowler, On the Diverse And Fantastical Shapes of Testing: https://martinfowler.com/articles/2021-test-shapes.html
- Fowler, Mocks Aren't Stubs: https://martinfowler.com/articles/mocksArentStubs.html
- Fowler, Eradicating Non-Determinism in Tests: https://martinfowler.com/articles/nonDeterminism.html
- Fowler, Integration Test: https://martinfowler.com/bliki/IntegrationTest.html
- Fowler, Test Coverage: https://martinfowler.com/bliki/TestCoverage.html
- Fowler, Self Testing Code: https://martinfowler.com/bliki/SelfTestingCode.html
- Beck, Canon TDD: https://newsletter.kentbeck.com/p/canon-tdd
- Beck, Test Desiderata: https://testdesiderata.com/
- Barr et al., The Oracle Problem in Software Testing: A Survey: https://discovery-pp.ucl.ac.uk/id/eprint/1471263/1/06963470.pdf
- Luo et al., An Empirical Analysis of Flaky Tests: https://mir.cs.illinois.edu/lamyaa/publications/fse14.pdf
- Parry et al., A Survey of Flaky Tests: https://o-parry.github.io/papers/2021a.pdf
- Inozemtseva e Holmes, Coverage Is Not Strongly Correlated with Test Suite Effectiveness: https://cs.ubc.ca/~rtholmes/papers/icse_2014_inozemtseva.pdf
- Just et al., Are Mutants a Valid Substitute for Real Faults?: https://homes.cs.washington.edu/~mernst/pubs/mutation-effectiveness-fse2014.pdf
- Petrovic et al., State of Mutation Testing at Google: https://research.google/pubs/state-of-mutation-testing-at-google/
- Memon et al., Taming Google-Scale Continuous Testing: https://web.eecs.umich.edu/~xwangsd/courses/w23/readings/googletest.pdf
- Sadowski et al., Modern Code Review: A Case Study at Google: https://sback.it/publications/icse2018seip.pdf
- Bacchelli e Bird, Expectations, Outcomes, and Challenges of Modern Code Review: https://web.eecs.umich.edu/~weimerw/2018-481/readings/codereview.pdf
- Spadini et al., On the Relation of Test Smells to Software Code Quality: https://pure.tudelft.nl/ws/files/46651094/main.pdf
- Freeman et al., Mock Roles, not Objects: https://www.jmock.org/oopsla2004.pdf
- Kuhn et al., Practical Combinatorial Testing (NIST SP 800-142): https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-142.pdf
- Google Engineering Practices, padrão do revisor: https://google.github.io/eng-practices/review/reviewer/standard.html
- Documentação de testes de contrato por consumidor: https://docs.pact.io/
