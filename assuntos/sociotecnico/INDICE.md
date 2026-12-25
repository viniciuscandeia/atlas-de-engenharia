---
assunto: "sociotecnico"
resumo: "Como times, comunicação, ownership, cultura, experiência do desenvolvedor, ética e uso de IA na engenharia moldam e restringem as decisões de arquitetura de software."
quando_ler: "Ao definir fronteiras de sistema que serão construídas por mais de um time, atribuir ownership, desenhar ou reorganizar times, diagnosticar problema técnico recorrente com causa organizacional, melhorar o fluxo de trabalho do desenvolvedor, avaliar impacto e dano de uma funcionalidade ou definir política de uso de IA generativa no desenvolvimento."
---

# Sociotécnico: índice

Este índice orienta agentes de IA. Leia as regras-núcleo primeiro, depois abra só os tópicos que o cenário exigir. Cada tópico traz as 7 seções do modelo, com regras numeradas, decisões, antipadrões e exemplo agnóstico.

## Regras-núcleo

1. DEVE tratar decisão de arquitetura que muda fronteira, dependência ou ownership como decisão organizacional e registrar o impacto em times e comunicação. Porque o sistema técnico e o social se determinam mutuamente e otimizar só um deles degrada o conjunto. Ver [01](01-fundamentos-de-sistemas-sociotecnicos.md).
2. DEVE investigar causa organizacional (ownership, incentivos, comunicação, carga) antes de nova correção técnica quando um problema persiste após refatorações. Porque a estrutura do sistema tende a copiar a estrutura de comunicação de quem o projeta. Ver [01](01-fundamentos-de-sistemas-sociotecnicos.md) e [02](02-lei-de-conway.md).
3. DEVE declarar qual estrutura de times a arquitetura pressupõe e medir o espelhamento (coedição entre times, fronteiras cruzadas por funcionalidade) em vez de inferi-lo. Porque a evidência é forte, mas o espelhamento é prevalente, não lei natural. Ver [02](02-lei-de-conway.md).
4. DEVE definir a arquitetura-alvo antes de reorganizar times, usar o domínio de negócio como plano de fratura padrão e mudar código e times em passos pequenos e conjuntos. Porque reorganizar só um dos lados reproduz a estrutura antiga. Ver [03](03-alinhamento-entre-times-e-arquitetura.md).
5. DEVE tratar a capacidade cognitiva do time como restrição explícita ao atribuir escopo e não acrescentar responsabilidade sem retirar outra. Porque sobrecarga é problema estrutural e se manifesta como lentidão, defeitos e rotatividade. Ver [04](04-carga-cognitiva-de-times.md).
6. DEVE manter times pequenos e estáveis, com poucos tipos de time e poucos modos de interação; colaboração perene indica fronteira errada. Porque o time é a unidade de atribuição e o custo de coordenação cresce com o número de interfaces. Ver [05](05-topologias-de-times.md).
7. DEVE dar a cada serviço, esquema de dados, biblioteca comum e plantão exatamente um time dono, registrado em formato legível por máquina, com responsabilidade de ponta a ponta. Porque código sem dono apodrece e dono compartilhado vira dono nenhum. Ver [06](06-ownership-de-codigo-e-servicos.md).
8. DEVE publicar interface pública do time, manter inventário de dependências entre times e medir o tempo de espera separando fila de trabalho ativo. Porque dependência bloqueante recorrente é defeito de estrutura, não de planejamento. Ver [07](07-coordenacao-e-dependencias-entre-times.md).
9. DEVERIA tratar plataforma interna como produto: usuários reais, autosserviço, adoção por valor e superfície mínima; obrigatoriedade só para segurança e conformidade embutidas. Porque plataforma que vira fila de chamados falhou. Ver [08](08-plataforma-interna-como-produto.md).
10. EVITAR reorganizações grandes e frequentes; preferir ajustes pequenos com hipótese, mapa de ownership, plano de transferência e retrospectiva. Porque reorganização destrói conhecimento tácito e confiança. Ver [09](09-evolucao-da-estrutura-de-times.md) e [22](22-antipadroes-e-criterios-de-escolha-sociotecnicos.md).
11. DEVE definir por tipo de decisão quem decide, quem é consultado e quem é informado; arquiteto aconselha e facilita, quem convive com a consequência decide. Porque papel transversal sem direito de decisão claro vira gargalo ou arquitetura-sombra. Ver [10](10-papeis-de-lideranca-tecnica.md).
12. DEVE investigar falhas pelo sistema, não por culpado, e usar métricas só como diagnóstico, em conjunto contrabalançado, nunca como meta individual. Porque segurança psicológica sustenta o fluxo de informação e métrica-alvo se distorce (Goodhart). Ver [11](11-cultura-de-engenharia-e-seguranca-psicologica.md) e [13](13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md).
13. DEVE fazer da escrita autocontida o padrão de comunicação e registrar por escrito decisões tomadas em conversa síncrona; fronteiras devem fazer a maioria dos itens fechar dentro de um fuso. Porque, no estudo de referência (2003, uma empresa), itens que cruzaram locais levaram cerca de 2,5 vezes mais tempo de calendário, efeito associado ao maior número de pessoas envolvidas; é ordem de grandeza, não constante. Ver [12](12-trabalho-distribuido-e-comunicacao-assincrona.md).
14. DEVE medir experiência do desenvolvedor em várias dimensões, combinando percepção e telemetria, por time ou sistema, e priorizar o ciclo interno de feedback. Porque ganho de tempo é multiplicado pela frequência e métricas de atividade ou individuais induzem distorção. Ver [13](13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md) e [14](14-ciclos-de-feedback-rapido.md).
15. DEVE garantir que um comando idempotente leve do clone limpo ao sistema rodando, com ambiente declarado no repositório, e medir o tempo até o primeiro resultado. Porque ambiente irreprodutível degrada onboarding e feedback. Ver [15](15-ambiente-de-desenvolvimento-local.md) e [16](16-onboarding-de-desenvolvedores.md).
16. DEVE tratar conhecimento concentrado como risco de sistema, com dono e prazo, e medir concentração por autoria combinada a levantamento subjetivo, sem ranquear pessoas. Porque documento não substitui a teoria do programa, que passa por trabalho conjunto. Ver [17](17-distribuicao-de-conhecimento-em-times.md).
17. DEVE avaliar impacto, danos e consequências não intencionais cedo, com partes diretas e indiretas, cenários de mau uso, responsável nomeado e sinais de monitoramento definidos antes do lançamento. Porque dano irreversível ou contra vulneráveis só se previne no desenho. Ver [18](18-etica-e-responsabilidade-profissional.md) e [19](19-avaliacao-de-impacto-e-danos.md).
18. DEVE tratar viés como atributo de qualidade verificável (regras, proxies, cadastros, decisão automatizada) e a simetria entre entrar e sair como regra de interface. Porque dados históricos e regras opacas reproduzem desigualdade, e design manipulativo transfere custo ao usuário. Ver [20](20-vies-e-discriminacao-em-sistemas-de-software.md) e [21](21-padroes-enganosos-e-design-manipulativo.md).
19. EVITAR copiar o modelo de outra organização sem comparar tamanho, estágio e se ainda é usado na origem; investir na ordem fronteiras e ownership, experiência básica do desenvolvedor, plataforma mínima. Porque o contexto determina o que funciona. Ver [22](22-antipadroes-e-criterios-de-escolha-sociotecnicos.md).
20. DEVE manter a responsabilidade humana sobre toda mudança gerada por IA (quem submete responde, o modelo não aprova a própria mudança) e delegar a agente só onde há verificação automática rápida e confiável que ele não possa enfraquecer. Porque código gerado é entrada não confiável e a percepção de ganho de velocidade já divergiu da medida. Ver [23](23-engenharia-de-software-assistida-por-ia.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de sistemas sociotécnicos](01-fundamentos-de-sistemas-sociotecnicos.md) | Otimização conjunta, programa como teoria, arquitetura como produto de comunicação e incentivos, vocabulário e mapa do assunto. | Ao começar o assunto ou questionar uma solução puramente técnica. |
| 02 | [Lei de Conway e a hipótese do espelhamento](02-lei-de-conway.md) | Enunciado, mecanismos, evidência empírica, exceções e diagnóstico do espelhamento. | Ao definir fronteiras para vários times ou diagnosticar acoplamento sem causa técnica. |
| 03 | [Alinhamento entre times e arquitetura](03-alinhamento-entre-times-e-arquitetura.md) | Manobra inversa, planos de fratura, pré-condições, falhas e sequenciamento. | Ao decidir como dividir sistema e times em conjunto. |
| 04 | [Carga cognitiva de times](04-carga-cognitiva-de-times.md) | Tipos de carga, limites de tamanho e confiança, estimativa, sintomas e alavancas de redução. | Ao atribuir escopo a um time ou investigar sobrecarga. |
| 05 | [Topologias de times](05-topologias-de-times.md) | Quatro tipos de time, três modos de interação, evolução, sensoriamento e antipadrões. | Ao desenhar ou revisar a estrutura de times. |
| 06 | [Ownership de código, serviços e dados](06-ownership-de-codigo-e-servicos.md) | Modelos forte, fraco e coletivo, registro de donos, órfãos, transferência, dados e bibliotecas. | Ao atribuir donos, tratar código órfão ou transferir responsabilidade. |
| 07 | [Coordenação e dependências entre times](07-coordenacao-e-dependencias-entre-times.md) | Custo de coordenação, interface pública do time, inventário, filas, contribuição entre fronteiras. | Quando times se bloqueiam ou o tempo de espera cresce. |
| 08 | [Plataforma interna como produto](08-plataforma-interna-como-produto.md) | Plataforma mínima viável, autosserviço, adoção, financiamento e medição. | Ao criar, avaliar ou corrigir uma plataforma interna. |
| 09 | [Evolução da estrutura de times](09-evolucao-da-estrutura-de-times.md) | Crescimento, divisão, fusão, lei de Brooks, rotação, custo de reorganizações e deriva. | Ao crescer, dividir ou reorganizar times. |
| 10 | [Papéis de liderança técnica](10-papeis-de-lideranca-tecnica.md) | Papéis técnicos, matriz de direitos de decisão, conselho, delegação e antipadrões. | Ao definir quem decide o quê ou criar papel de arquitetura e liderança. |
| 11 | [Cultura de engenharia e segurança psicológica](11-cultura-de-engenharia-e-seguranca-psicologica.md) | Tipologia de cultura, segurança psicológica, incentivos, normalização do desvio, ritmo sustentável. | Ao diagnosticar cultura, incentivos ou resposta a falhas. |
| 12 | [Trabalho distribuído e comunicação assíncrona](12-trabalho-distribuido-e-comunicacao-assincrona.md) | Custo da distância, fusos, escrita assíncrona, escolha de canal, registro de contexto. | Ao trabalhar com times em locais e fusos distintos. |
| 13 | [Experiência do desenvolvedor: fundamentos e medição](13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md) | Dimensões, percepção mais telemetria, objetivo-sinal-métrica, priorização, antipadrões de métrica. | Ao medir ou priorizar melhorias de fluxo de desenvolvimento. |
| 14 | [Ciclos de feedback rápido](14-ciclos-de-feedback-rapido.md) | Ciclo interno e externos, orçamentos de tempo, execução seletiva, paridade local e servidor. | Quando build, teste ou revisão estão lentos. |
| 15 | [Ambiente de desenvolvimento local](15-ambiente-de-desenvolvimento-local.md) | Ambiente como código, tempo até o primeiro resultado, dependências externas, local versus remoto, deriva. | Ao montar ou consertar o ambiente de desenvolvimento. |
| 16 | [Onboarding de desenvolvedores](16-onboarding-de-desenvolvedores.md) | Marcos de ramp-up, pré-onboarding, primeira tarefa, mentoria, acesso, legado, medição por coorte. | Ao receber pessoas novas ou medir o tempo de ramp-up. |
| 17 | [Distribuição de conhecimento e fator ônibus](17-distribuicao-de-conhecimento-em-times.md) | Conhecimento tácito, fator ônibus, ilhas, pareamento, rotação, plano de saída de pessoa-chave. | Ao tratar concentração de conhecimento ou saída prevista. |
| 18 | [Ética e responsabilidade profissional](18-etica-e-responsabilidade-profissional.md) | Deveres, dano, responsabilidade individual e organizacional, escalonamento, recusa, denúncia. | Ao enfrentar dilema ético ou pedido que pode causar dano. |
| 19 | [Avaliação de impacto, danos e consequências](19-avaliacao-de-impacto-e-danos.md) | Partes afetadas, taxonomia de danos, cenários de mau uso, priorização, mitigação, monitoramento. | Antes de lançar funcionalidade com efeito sobre terceiros. |
| 20 | [Viés e discriminação em sistemas](20-vies-e-discriminacao-em-sistemas-de-software.md) | Taxonomia de viés, proxies, cadastros de nome e endereço, dados históricos, viés de automação. | Ao modelar regras, cadastros ou decisão automatizada sobre pessoas. |
| 21 | [Padrões enganosos e design manipulativo](21-padroes-enganosos-e-design-manipulativo.md) | Taxonomia, testes de persuasão versus manipulação, regulação, métricas com guarda-corpo. | Ao desenhar fluxo de contratação, cancelamento ou consentimento. |
| 22 | [Antipadrões e critérios de escolha](22-antipadroes-e-criterios-de-escolha-sociotecnicos.md) | Catálogo de antipadrões, tabelas por tamanho e estágio, diagnóstico arquitetura versus organização. | Ao escolher o conjunto de práticas ou diagnosticar uma estrutura ruim. |
| 23 | [Engenharia de software assistida por IA](23-engenharia-de-software-assistida-por-ia.md) | Modos de uso, responsabilidade, revisão, verificação como pré-condição, instruções do repositório para agentes, segurança, dados e licença, onde delegar, medição, efeito no aprendizado e política de uso. | Ao adotar assistente ou agente de IA no desenvolvimento, revisar código gerado ou definir política de uso. |

## Ordem de leitura sugerida

- **Sistema novo com mais de um time:** 01, 02, 03, 05, 06, 04, 22.
- **Problema técnico que persiste após refatorar:** 01, 02, 22, 06, 07.
- **Dividir monólito ou criar fronteiras:** 02, 03, 04, 06, 09.
- **Times se bloqueando mutuamente:** 07, 05, 06, 08, 03.
- **Time sobrecarregado ou com rotatividade:** 04, 05, 11, 09, 17.
- **Reorganização de times:** 09, 03, 22, 05, 06, 10.
- **Criar ou avaliar plataforma interna:** 08, 05, 04, 13, 22.
- **Definir quem decide o quê:** 10, 06, 11, 22.
- **Times distribuídos em fusos distintos:** 12, 07, 03, 16.
- **Melhorar experiência do desenvolvedor:** 13, 14, 15, 16, 08, 23.
- **Build e testes lentos:** 14, 15, 13.
- **Receber pessoas novas:** 16, 15, 17, 12, 23.
- **Risco de perder pessoa-chave:** 17, 06, 09, 16.
- **Adotar IA generativa ou agentes no desenvolvimento:** 23, 14, 13, 06, 10, 18.
- **Lançar funcionalidade sensível:** 19, 18, 20, 21.
- **Decisão automatizada sobre pessoas:** 20, 19, 18.
- **Fluxo de assinatura, cancelamento ou consentimento:** 21, 19, 18.
- **Dilema ético ou pedido arriscado:** 18, 19, 11, 10.

## Bibliografia essencial

Livros e guias de acesso aberto:

- Skelton e Pais, *Team Topologies* (texto do livro não aberto; site oficial e amostra): https://teamtopologies.com/key-concepts e https://itrevolution.com/wp-content/uploads/2022/06/TTOP_excerpt.pdf
- Brooks, *The Mythical Man-Month* (cap. 2 em material de curso): https://courses.cs.duke.edu/compsci408/fall16/readings/mythical_man_month.pdf
- Winters, Manshreck e Wright, *Software Engineering at Google*, caps. 2, 3, 7, 9, 11 e 16: https://abseil.io/resources/swe-book/html/ch03.html
- Forsgren, Humble e Kim, *Accelerate* e a pesquisa DORA (capacidades): https://dora.dev/capabilities/
- Larson, *Staff Engineer* (guias gratuitos): https://staffeng.com/guides/staff-archetypes/
- Fournier, *The Manager's Path* e Marquet, *Turn the Ship Around* (por resumos): https://rahuljha.github.io/2021/07/30/the-tech-lead-role-notes-from-The-Manager's-Path.html e https://dev.to/danlebrero/book-notes-turn-the-ship-around-4l0c
- Feathers, *Working Effectively with Legacy Code* (via ficha e verbete de seams): https://martinfowler.com/bliki/LegacySeam.html
- Winters, Manshreck e Wright, *Software Engineering at Google*, cap. 9 (revisão de código, mudanças pequenas, donos): https://abseil.io/resources/swe-book/html/ch09.html
- DORA, relatório 2025 e recursos sobre IA (IA como amplificador de forças e fraquezas organizacionais): https://dora.dev/research/2025/dora-report/ e https://dora.dev/research/ai/

Artigos e blogs mais citados:

- Conway, How Do Committees Invent?: https://www.melconway.com/Home/Committees_Paper.html
- Fowler, Conway's Law: https://martinfowler.com/bliki/ConwaysLaw.html
- Fowler, Team Topologies (resenha): https://martinfowler.com/bliki/TeamTopologies.html
- Fowler, Code Ownership: https://martinfowler.com/bliki/CodeOwnership.html
- Bottcher, Talk About Platforms: https://martinfowler.com/articles/talk-about-platforms.html
- Cochran, Maximizing Developer Effectiveness: https://martinfowler.com/articles/developer-effectiveness.html
- Narayan, Products Over Projects: https://martinfowler.com/articles/products-over-projects.html
- Böckeler e Siessegger, On Pair Programming: https://martinfowler.com/articles/on-pair-programming.html
- Naur, Programming as Theory Building (notas e transcrição): https://nrinaudo.github.io/articles/programming_as_theory_building.html e https://gist.github.com/onlurking/fc5c81d18cfce9ff81bc968a7f342fb1
- Trist e Bamforth, 1951 (resumo): https://explore.psychsafety.com/n/trist-bamforth-1951.md
- MacCormack, Baldwin e Rusnak, Exploring the Duality between Product and Organizational Architectures: https://dash.harvard.edu/bitstream/handle/1/34403525/maccormack,baldwin,rusnak_exploring-the-duality.pdf
- Colfer e Baldwin, The Mirroring Hypothesis: https://dash.harvard.edu/bitstream/1/33785675/1/colfer,baldwin_mirroring-hypothesis.pdf
- Nagappan et al., Influence of Organizational Structure on Software Quality: https://www.cs.umd.edu/users/basili/publications/proceedings/P125.pdf
- Herbsleb e Mockus, desenvolvimento distribuído e tempo de itens de trabalho: https://www.st.cs.uni-saarland.de/edu/empirical-se/2006/PDFs/herbsleb03.pdf
- Bird et al., Don't Touch My Code (ownership e falhas): https://neverworkintheory.org/2011/09/05/dont-touch-my-code.html
- Larson, Sizing Engineering Teams: https://lethain.com/sizing-engineering-teams/
- CNCF TAG App Delivery, Platforms Whitepaper: https://tag-app-delivery.cncf.io/whitepapers/platforms/
- DORA, Generative Organizational Culture: https://dora.dev/capabilities/generative-organizational-culture/
- Lee, Failed #SquadGoals: https://www.jeremiahlee.com/posts/failed-squad-goals/
- ACM, Code of Ethics and Professional Conduct (cópia do PDF): https://people.cs.umass.edu/~phaas/INFO150/acm-code-of-ethics-and-professional-conduct.pdf
- Leveson e Turner, Therac-25: https://web.mit.edu/6.033/2004/wwwdocs/papers/Therac_5.html
- Friedman e Nissenbaum, Bias in Computer Systems: https://homepages.cwi.nl/~steven/sigchi/bulletin/1996.1/friedman.html
- Barocas e Selbst, Big Data's Disparate Impact: https://www.cs.yale.edu/homes/jf/BarocasDisparateImpact.pdf
- Luguri e Strahilevitz, Shining a Light on Dark Patterns: https://academic.oup.com/jla/article/13/1/43/6180579
- Mathur et al., What Makes a Dark Pattern Dark: https://arxiv.org/pdf/2101.04843
- Microsoft, Harms Modeling: https://learn.microsoft.com/en-us/azure/architecture/guide/responsible-innovation/harms-modeling/
- Peng et al., The Impact of AI on Developer Productivity (experimento controlado): https://arxiv.org/abs/2302.06590
- Pearce et al., Asleep at the Keyboard? (segurança do código gerado): https://arxiv.org/abs/2108.09293
- METR, estudo com desenvolvedores experientes e IA (percepção versus medida) e a continuação de 2026: https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ e https://metr.org/blog/2026-02-24-uplift-update/
- Willison, Here's how I use LLMs to help me write code: https://simonwillison.net/2025/Mar/11/using-llms-for-code/
- AGENTS.md, arquivo de instruções para agentes: https://agents.md

Registro completo das fontes abertas: `_pesquisa/fontes/sociotecnico.md`.
