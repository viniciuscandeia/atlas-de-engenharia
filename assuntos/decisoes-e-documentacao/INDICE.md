---
assunto: "decisoes-e-documentacao"
resumo: "Como decidir, registrar e documentar arquitetura, conter o débito técnico e escolher, atualizar e licenciar tecnologias e dependências, com rigor proporcional ao custo de reverter."
quando_ler: "Ao tomar ou rever uma decisão estrutural, ao documentar ou diagramar um sistema, ao lidar com débito técnico, erosão ou evolução da arquitetura, e ao escolher, atualizar, licenciar ou substituir uma tecnologia, biblioteca ou fornecedor."
---

# Decisões e documentação: índice

Este índice orienta agentes de IA. Leia as regras-núcleo primeiro, depois abra só os tópicos que o cenário exigir. Cada tópico traz as 7 seções do modelo, com regras numeradas, decisões, antipadrões e exemplo agnóstico.

## Regras-núcleo

1. DEVE classificar a decisão como de mão única ou de mão dupla antes de definir o rigor: deliberar nas difíceis de reverter, decidir rápido nas reversíveis. Porque significância se mede por impacto e custo de reversão, não por cargo nem por momento. Ver [01](01-fundamentos-de-decisoes-arquiteturais.md) e [19](19-antipadroes-e-criterios-de-escolha-em-decisoes-e-documentacao.md).
2. DEVE registrar o racional de toda decisão significativa: contexto, pelo menos duas alternativas reais, decisão e consequências positivas e negativas, um registro por decisão. Porque escolha sem racional é só um fato do código e a razão evapora com a equipe. Ver [03](03-registros-de-decisao-de-arquitetura.md).
3. DEVE tratar registro aceito como imutável: a mudança gera registro novo e o antigo passa a "substituído por". Porque reescrever o passado destrói o histórico que o registro existe para guardar. Ver [03](03-registros-de-decisao-de-arquitetura.md).
4. DEVE dar a toda discussão prazo, dono e encerramento por decisão explícita, registrando a discordância restante, e só adiar com prazo, dono, informação esperada e consequência do vencimento. Porque consenso não é exigido e indecisão também custa. Ver [02](02-processo-de-decisao-e-governanca-de-arquitetura.md) e [01](01-fundamentos-de-decisoes-arquiteturais.md).
5. DEVERIA escrever documento de design ou RFC só quando a decisão é ambígua, cara de reverter ou afeta várias equipes, e sempre com alternativas consideradas. Porque sem alternativas o documento vira manual de implementação. Ver [02](02-processo-de-decisao-e-governanca-de-arquitetura.md).
6. DEVE partir das partes interessadas e de suas perguntas, documentar relevância e risco (não completude) e manter o conjunto mínimo: contexto, restrições, metas de qualidade, estrutura, execução, implantação, conceitos transversais, decisões, riscos e glossário. Porque toda seção sem leitor com pergunta é custo sem retorno. Ver [04](04-fundamentos-de-documentacao-de-arquitetura.md).
7. DEVE desenhar diagramas com um nível de abstração por diagrama, título (tipo e escopo), legenda e relações rotuladas com intenção e protocolo; contexto e contêineres sempre, componentes só se agregarem valor. Porque diagrama ambíguo engana mais do que informa. Ver [05](05-modelo-c-quatro-de-diagramas.md) e [06](06-diagramas-complementares-e-diagramas-como-codigo.md).
8. DEVE manter documentação e diagramas como texto no repositório do código, no mesmo fluxo de revisão, derivando do sistema o que é derivável e escrevendo à mão só intenção, restrição e procedimento. Porque documento fora do fluxo de mudança envelhece e passa a mentir. Ver [07](07-documentacao-viva-e-docs-como-codigo.md) e [06](06-diagramas-complementares-e-diagramas-como-codigo.md).
9. DEVE expressar as características arquiteturais críticas como verificações automáticas (fitness functions) no pipeline, com dono, origem na decisão e mensagem de falha que explica a correção; em base legada usar catraca (linha de base que só encolhe). Porque regra que ninguém verifica erode. Ver [09](09-fitness-functions.md) e [10](10-conformidade-e-erosao-arquitetural.md).
10. DEVE dar a cada divergência entre arquitetura pretendida e implementada uma de três saídas: corrigir o código, corrigir o modelo ou a decisão, ou registrar exceção com dono e prazo. Porque forçar o código a um modelo obsoleto ou ignorar a deriva aumenta a erosão. Ver [10](10-conformidade-e-erosao-arquitetural.md).
11. DEVE evoluir em incrementos pequenos, implantáveis e reversíveis, com testes e integração contínua, e substituir por fronteiras em vez de reescrever o sistema inteiro. Porque a reescrita total é o último recurso e quase sempre perde para a substituição gradual. Ver [08](08-arquitetura-evolutiva.md) e [12](12-gestao-de-debito-tecnico.md).
12. DEVE descrever cada débito por causa, principal e juros, com gatilho de pagamento e dono, e priorizar por carga de juros (custo por ocorrência vezes ocorrências por mês) e retorno em meses. Porque o débito só custa onde se mexe, e feiura não é prioridade. Ver [11](11-debito-tecnico-conceito-e-taxonomia.md) e [12](12-gestao-de-debito-tecnico.md).
13. DEVE escolher tecnologia a partir do problema e de requisitos eliminatórios, com critérios e pesos congelados antes de pontuar, custo total de vida, prova de conceito com critério de saída e orçamento de inovação finito. Porque a novidade tem custo operacional permanente. Ver [13](13-avaliacao-e-selecao-de-tecnologia.md).
14. DEVE tratar dependência como custo permanente: dono, justificativa, registro, licença verificada antes da avaliação técnica, transitivas inspecionadas e fronteira do fornecedor (porta estreita e adaptador) para serviço remoto e para biblioteca usada em mais de um ponto; interface substituível só com segundo provedor concreto ou probabilidade de troca registrada. Porque cada biblioteca vira superfície de risco, de manutenção e de saída. Ver [14](14-criterios-de-escolha-de-dependencias.md) e [16](16-licencas-de-codigo-aberto.md).
15. DEVE versionar o arquivo de trava, atualizar de forma contínua em passos pequenos, automatizar a proposta de atualização com automerge só de correções e menores de dependências estáveis, depois da quarentena de idade mínima e da verificação do diff da trava, nunca de maiores, de `0.y.z` ou com transitiva nova, e registrar o fim de vida de linguagens e plataformas no inventário. Porque atualização adiada acumula risco, e atualização cega é porta de entrada de versão comprometida. Ver [15](15-ciclo-de-vida-e-atualizacao-de-dependencias.md) e [segurança da cadeia de suprimentos](../seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos.md).
16. DEVE classificar a capacidade (núcleo, suporte, genérica) antes de comparar: construir o núcleo, comprar ou adotar o genérico, construir simples ou terceirizar o suporte sem solução pronta, comparando custo total no mesmo horizonte, e registrar gatilhos de revisão mensuráveis. Porque construir commodity e terceirizar o núcleo são os dois erros caros. Ver [17](17-construir-comprar-ou-adotar.md).
17. DEVE tratar aprisionamento como custo de troca ponderado pela probabilidade de troca, exigir e testar exportação de dados e ter plano de saída com gatilhos observáveis para dependência crítica. Porque portabilidade especulativa custa mais do que a troca que raramente acontece. Ver [18](18-dependencia-de-fornecedor-e-estrategia-de-saida.md).
18. EVITAR processo pesado por reflexo: calibrar por tamanho do time, estágio, criticidade e regulação, e rever a cada trimestre os sinais de processo pesado ou leve. Porque rigor desproporcional gera cerimônia ou decisões sem registro. Ver [19](19-antipadroes-e-criterios-de-escolha-em-decisoes-e-documentacao.md) e [02](02-processo-de-decisao-e-governanca-de-arquitetura.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de decisões arquiteturais](01-fundamentos-de-decisoes-arquiteturais.md) | Significância, reversibilidade, último momento responsável, adiamento, vieses e evaporação do conhecimento. | Antes de decidir algo estrutural ou ao calibrar o rigor de uma escolha. |
| 02 | [Processo de decisão e governança de arquitetura](02-processo-de-decisao-e-governanca-de-arquitetura.md) | Comitê, fórum consultivo e aconselhamento, documento de design e RFC, papéis, prazo, discordância, princípios. | Ao definir como decisões são tomadas, revisadas e encerradas. |
| 03 | [Registros de decisão de arquitetura (ADRs)](03-registros-de-decisao-de-arquitetura.md) | Formatos, ciclo de vida, imutabilidade, armazenamento, níveis, antipadrões, retroativo, uso por agentes. | Ao registrar, organizar ou consumir decisões. |
| 04 | [Fundamentos de documentação de arquitetura](04-fundamentos-de-documentacao-de-arquitetura.md) | Partes interessadas, visões, 4+1, arc42, conjunto mínimo, nível de detalhe por risco, sete regras. | Ao decidir o que documentar e para quem. |
| 05 | [Modelo C4](05-modelo-c-quatro-de-diagramas.md) | Abstrações, quatro níveis, notação, mensageria e microsserviços, lista de revisão. | Ao diagramar a estrutura de um sistema. |
| 06 | [Diagramas complementares e diagramas como código](06-diagramas-complementares-e-diagramas-como-codigo.md) | Sequência, estados, fluxo, implantação, modos de notação, texto versus modelo, erros que enganam. | Ao escolher o diagrama pela pergunta ou ao versionar diagramas. |
| 07 | [Documentação viva e docs como código](07-documentacao-viva-e-docs-como-codigo.md) | Fonte única, tipos de documento, CI de exemplos, frescor, mapa do código, docs para agentes. | Ao organizar e manter documentação junto ao código. |
| 08 | [Arquitetura evolutiva](08-arquitetura-evolutiva.md) | Mudança incremental guiada, acoplamento apropriado, opções, design emergente, arquitetura sacrificial. | Ao planejar como a arquitetura muda ao longo do tempo. |
| 09 | [Fitness functions](09-fitness-functions.md) | Taxonomia, exemplos por dimensão, catraca, exceções com expiração, governança. | Ao automatizar a proteção de características arquiteturais. |
| 10 | [Conformidade e erosão arquitetural](10-conformidade-e-erosao-arquitetural.md) | Arquitetura pretendida, documentada e implementada, recuperação, modelo de reflexão, pontos quentes. | Ao detectar ou conter divergência entre modelo e código. |
| 11 | [Débito técnico: conceito e taxonomia](11-debito-tecnico-conceito-e-taxonomia.md) | Metáfora e limites, quadrante, tipos, débito arquitetural e de ML, dinâmica de acúmulo. | Ao classificar um problema como débito ou decidir contrair um. |
| 12 | [Gestão de débito técnico](12-gestao-de-debito-tecnico.md) | Registro, medição, priorização por retorno, alocação, comunicação, prevenção, reescrever versus evoluir. | Ao priorizar, financiar e pagar débito. |
| 13 | [Avaliação e seleção de tecnologia](13-avaliacao-e-selecao-de-tecnologia.md) | Portões eliminatórios, matriz ponderada, custo de vida, prova de conceito, orçamento de inovação, portfólio. | Ao escolher uma tecnologia nova. |
| 14 | [Critérios de escolha de dependências](14-criterios-de-escolha-de-dependencias.md) | Custo permanente, saúde do projeto, transitivas, custo de saída, alternativas, política de admissão. | Ao adicionar uma biblioteca ou serviço como dependência. |
| 15 | [Ciclo de vida e atualização de dependências](15-ciclo-de-vida-e-atualizacao-de-dependencias.md) | Trava, fixar versus intervalos, cadência, automação, diamante, fim de vida, dependência abandonada. | Ao definir como e quando atualizar dependências. |
| 16 | [Licenças de código aberto](16-licencas-de-codigo-aberto.md) | Famílias, gatilhos por modo de entrega, compatibilidade, patentes, fonte disponível, CLA e DCO, política. | Ao admitir dependência ou publicar código sob licença. |
| 17 | [Construir × comprar × adotar](17-construir-comprar-ou-adotar.md) | Núcleo, suporte e genérico, custo total, aberto operado, personalização, gatilhos de revisão. | Ao decidir entre construir, comprar ou adotar. |
| 18 | [Dependência de fornecedor e estratégia de saída](18-dependencia-de-fornecedor-e-estrategia-de-saida.md) | Tipos de aprisionamento, custo de troca, portabilidade, avaliação de fornecedor, plano de saída. | Ao depender de um fornecedor ou preparar a troca. |
| 19 | [Antipadrões e critérios de escolha em decisões e documentação](19-antipadroes-e-criterios-de-escolha-em-decisoes-e-documentacao.md) | Antipadrões por área, escolha entre ADR, RFC, documento e diagrama, calibragem, checklist de revisão. | Como checklist de revisão e para calibrar o processo. |

## Ordem de leitura sugerida

- Sistema novo: 01, 02, 03, 04, 05, 13, 14, 16, 17, 19.
- Decisão estrutural difícil de reverter: 01, 02, 03, 19.
- Definir o processo de decisão da organização: 02, 03, 19, 01.
- Documentar um sistema existente sem documentação: 04, 05, 07, 03 (registro retroativo), 06.
- Documentação desatualizada ou ninguém lê: 07, 04, 06, 19.
- Diagramar uma arquitetura: 05, 06, 04.
- Arquitetura degradando ou código divergindo do desenho: 10, 09, 08, 12.
- Proteger características arquiteturais no pipeline: 09, 10, 08.
- Débito técnico acumulando e priorização: 11, 12, 10, 19.
- Escolher uma tecnologia ou framework: 13, 17, 18, 14, 03.
- Adicionar ou trocar uma biblioteca: 14, 16, 15, 18.
- Atualizar dependências ou fim de vida de plataforma: 15, 14, 12.
- Uso de código aberto e conformidade de licenças: 16, 14, 15.
- Construir, comprar ou adotar: 17, 13, 18, 03.
- Fornecedor crítico e risco de aprisionamento: 18, 17, 03, 13.
- Revisão de uma decisão antes de aprovar: 19, 01, 03, 13.

## Bibliografia essencial

Livros e artigos mais citados entre os tópicos. Os livros marcados como não abertos nos tópicos foram citados por conhecimento consolidado.

- Winters, T. et al. Software Engineering at Google, caps. 1, 9, 10 e 21. https://abseil.io/resources/swe-book/
- Richards, M. e Ford, N. Fundamentals of Software Architecture. https://www.thoughtworks.com/en-au/insights/books/fundamentals-of-software-architecture
- Ford, N., Parsons, R. e Kua, P. Building Evolutionary Architectures. https://www.thoughtworks.com/en-sg/insights/books/building-evolutionary-architectures e https://evolutionaryarchitecture.com
- Rozanski, N. e Woods, E. Software Systems Architecture, pontos de vista e perspectivas. https://www.viewpoints-and-perspectives.info/home/viewpoints/
- Clements, P. et al. Documenting Software Architectures: Views and Beyond. https://www.informit.com/articles/article.aspx?p=1641654&seqNum=5
- Brown, S. The C4 model e Software Architecture for Developers. https://c4model.com e https://leanpub.com/software-architecture-for-developers
- Hohpe, G. The Software Architect Elevator. https://architectelevator.com/
- Martraire, C. Living Documentation. https://www.infoq.com/articles/book-review-living-documentation/
- Harmel-Law, A. Scaling the Practice of Architecture, Conversationally (processo de aconselhamento). https://martinfowler.com/articles/scaling-architecture-conversationally.html
- Nygard, M. Documenting Architecture Decisions. https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- Fowler, M. Architecture Decision Record. https://www.martinfowler.com/bliki/ArchitectureDecisionRecord.html
- Comunidade ADR e MADR. https://adr.github.io e https://adr.github.io/madr/
- Zimmermann, O. Architectural decision making e ADRs. https://ozimmer.ch/practices/2023/04/03/ADRCreation.html
- arc42. Modelo de documentação de arquitetura. https://docs.arc42.org/home/
- Fowler, M. Is Design Dead? https://martinfowler.com/articles/designDead.html
- Fowler, M. Technical Debt e Technical Debt Quadrant. https://martinfowler.com/bliki/TechnicalDebt.html e https://martinfowler.com/bliki/TechnicalDebtQuadrant.html
- Fowler, M. Sacrificial Architecture. https://martinfowler.com/bliki/SacrificialArchitecture.html
- Foote, B. e Yoder, J. Big Ball of Mud. http://www.laputan.org/mud/
- Murphy, G. et al. Software reflexion models. https://cs.ubc.ca/~murphy/papers/rm/fse95.html
- Sculley, D. et al. Hidden Technical Debt in Machine Learning Systems. https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf
- Kruchten, P., Nord, R. e Ozkaya, I. Managing Technical Debt. https://www.sei.cmu.edu/library/managing-technical-debt-reducing-friction-in-software-development
- Tornhill, A. Code as a Crime Scene (pontos quentes). https://www.adamtornhill.com/articles/crimescene/codeascrimescene.htm
- Spolsky, J. Things You Should Never Do, Part I. https://www.joelonsoftware.com/2000/04/06/things-you-should-never-do-part-i/
- McKinley, D. Choose Boring Technology. https://mcfunley.com/choose-boring-technology e https://boringtechnology.club
- Cox, R. Our Software Dependency Problem. https://research.swtch.com/deps
- Preston-Werner, T. et al. Versionamento Semântico. https://semver.org
- Wright, H. Lei de Hyrum. https://www.hyrumslaw.com
- Meeker, H. Open (Source) for Business e Rosen, L. Open Source Licensing. https://www.rosenlaw.com/oslbook.htm
- Open Source Initiative. Definição de código aberto. https://opensource.org/osd e https://spdx.org/licenses/
- Hohpe, G. Don't get locked up into avoiding lock-in. https://martinfowler.com/articles/oss-lockin.html
- Wardley, S. Wardley Maps. https://learnwardleymapping.com/introduction/
- Diátaxis, quatro tipos de documentação. https://diataxis.fr
- Fontes brutas completas: [_pesquisa/fontes/decisoes-e-documentacao.md](../../_pesquisa/fontes/decisoes-e-documentacao.md)
