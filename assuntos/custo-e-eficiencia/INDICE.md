---
assunto: "custo-e-eficiencia"
resumo: "Custo como requisito de arquitetura: modelo, atribuição, controle, dimensionamento, elasticidade, dados, rede, execução, desperdício, carbono e decisão entre alternativas."
quando_ler: "Ao escrever requisitos de custo, comparar alternativas por custo total, dimensionar ou comprometer capacidade, investigar fatura que cresce, definir dono e controles de gasto ou revisar uma arquitetura quanto a eficiência."
---

# Custo e eficiência: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist e antipadrões.

## Regras-núcleo

1. DEVE registrar custo como requisito não funcional com unidade, limiar, carga de referência, janela e método de medição, porque custo não declarado é decidido por omissão e só aparece na fatura. Ver [01](01-fundamentos-de-custo-como-requisito-de-arquitetura.md).
2. DEVE expressar custo por unidade de negócio que gera receita, validar a correlação com o custo variável e ler a curva custo unitário por volume, porque custo total crescente com margem estável é saudável e o inverso não. Ver [04](04-economia-unitaria.md).
3. DEVE comparar alternativas por custo total de propriedade (pessoas, operação, complexidade, falha, saída), com modelo por direcionador, fixo, variável e em degraus, e cenários de volume, porque a fatura mostra só parte do custo. Incluir no modelo por invocação os serviços cobrados por operação e converter o sobrepreço de serviço gerenciado em horas de operação e risco. Ver [01](01-fundamentos-de-custo-como-requisito-de-arquitetura.md), [03](03-modelagem-e-previsao-de-custo.md), [14](14-economia-de-modelos-de-execucao-e-servicos-gerenciados.md).
4. DEVE atribuir todo gasto a um dono antes de construir painéis: rótulos obrigatórios impostos na criação, rateio de compartilhado por consumo e não por divisão igual, soma alocada mais não alocável igual à fatura, porque custo sem dono não tem quem aja. Ver [05](05-alocacao-e-atribuicao-de-custo.md), [07](07-pratica-e-governanca-de-finops.md).
5. DEVE alertar sobre valor previsto além do realizado, detectar anomalia em dois níveis (uso quase em tempo real e cobrança atrasada) e conter gasto com teto de escala, limite de taxa e degradação por criticidade, em ação que possa repetir sem se acumular, com piso e volta ao configurado, porque a cobrança chega tarde e teto monetário rígido derruba produção. Ver [06](06-visibilidade-orcamentos-e-anomalias-de-custo.md).
6. DEVE dimensionar por percentil alto ou pico mais margem sobre janela que cubra todos os ciclos da carga, com meta de frota íntegra que já desconte a perda do maior domínio de falha (`meta × (c − x)/c`: 70% em três zonas vira 47%), e manter essa folga registrada, porque memória falha de forma dura, média esconde o pico e a carga da zona perdida cai sobre as outras. Ver [08](08-dimensionamento-orientado-a-custo.md).
7. DEVE reduzir uso antes de reduzir taxa: eliminar desperdício e dimensionar antes de comprometer capacidade, e comprometer só o piso estável medido, porque compromisso sobre base inchada fixa o desperdício por anos. Ver [02](02-modelos-de-cobranca-e-compromisso-de-capacidade.md), [11](11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md), [18](18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia.md).
8. DEVE medir a curva de demanda e comparar razão pico/média com o sobrepreço de utilidade (P/A > U) para decidir elasticidade, base comprometida e corpo elástico, com o `U` de cada alternativa: compromisso só compensa na camada usada em mais de `1 − desconto` das horas do prazo (60% com desconto de 40%), posse em mais de `1/U`, porque capacidade fixa no pico paga ocioso e elástico puro paga prêmio. Ver [09](09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md), [02](02-modelos-de-cobranca-e-compromisso-de-capacidade.md).
9. DEVE comparar o custo marginal do próximo degrau de desempenho ou disponibilidade com o valor marginal, classificar por criticidade e tratar a meta como piso e teto, porque o custo de cada nove adicional cresce mais rápido que o valor. Ver [10](10-trade-off-custo-desempenho-e-confiabilidade.md).
10. DEVE calcular o ponto de equilíbrio (permanência mínima, tamanho mínimo, recuperação, operação de transição) antes de automatizar transição de classe de armazenamento, e contar réplicas, índices e backups como fator de multiplicação, porque a regra automática pode custar mais do que economiza. Ver [12](12-custo-de-armazenamento-e-de-dados.md).
11. DEVE mapear todos os fluxos de rede com origem, destino, volume e fronteira cobrada, incluindo intermediários cobrados por volume, e co-localizar pares de alto volume; na conta da borda, cobrar a entrega de todo o volume e a origem só nas faltas, porque tráfego entre zonas e regiões e a saída para a internet são custo oculto. Ver [13](13-custo-de-rede-e-transferencia-de-dados.md).
12. DEVE dar a todo recurso dono, finalidade e expiração, e remover desperdício em etapas reversíveis (marcar, notificar, isolar, quarentena, apagar), reconferindo uso, retenção e suspensão de descarte logo antes de apagar e parando na falta de resposta, porque recomendação de ferramenta é hipótese, telemetria ausente não é falta de uso e remoção às cegas causa incidente. Ver [16](16-desperdicio-de-recursos.md).
13. DEVE tratar custo como responsabilidade compartilhada com cadência de revisão, metas por custo unitário com piso de confiabilidade e salvaguardas automatizadas implantadas primeiro em modo de auditoria, porque culpar times esconde o problema. Ver [07](07-pratica-e-governanca-de-finops.md).
14. DEVERIA declarar a pegada de carbono por unidade funcional quando houver requisito de sustentabilidade, e registrar conflitos entre custo e carbono com critério de decisão, porque compensação não reduz a pegada medida. Ver [17](17-sustentabilidade-e-carbono.md).
15. EVITAR economia falsa e otimização prematura: toda economia passa por teste de deslocamento de custo (operação, confiabilidade, segurança, outro time, usuário) e rigor proporcional à fase do produto, porque economia que aumenta custo de operar é prejuízo líquido. Ver [11](11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md), [18](18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de custo como requisito](01-fundamentos-de-custo-como-requisito-de-arquitetura.md) | Vocabulário (fixo, variável, marginal, TCO), direcionadores, custos fora da fatura, requisitos verificáveis | Início de projeto, requisitos não funcionais, comparar alternativas |
| 02 | [Modelos de cobrança e compromisso](02-modelos-de-cobranca-e-compromisso-de-capacidade.md) | Modelos de preço, cobertura e utilização de compromisso, capacidade interruptível, ponto de virada para infraestrutura própria | Escolher modelo de preço, dimensionar compromisso, carga interruptível |
| 03 | [Modelagem e previsão de custo](03-modelagem-e-previsao-de-custo.md) | Modelo por direcionador, degraus, sensibilidade, ponto de equilíbrio, previsão e variância | Estimar custo antes de construir, comparar duas alternativas, prever ciclo |
| 04 | [Economia unitária](04-economia-unitaria.md) | Custo por unidade de negócio, rateio, curva, margem e preço, metas | Definir metas de custo, precificar, custo total crescente |
| 05 | [Alocação e atribuição de custo](05-alocacao-e-atribuicao-de-custo.md) | Hierarquia, rótulos, rateio, showback e chargeback, medição por inquilino | Definir contas e rótulos, ratear compartilhado, instrumentar por cliente |
| 06 | [Visibilidade, orçamentos e anomalias](06-visibilidade-orcamentos-e-anomalias-de-custo.md) | Painéis por papel, orçamentos, anomalia, contenção, incidente de custo | Painéis, alertas e travas de gasto, pico inesperado de fatura |
| 07 | [Prática e governança de FinOps](07-pratica-e-governanca-de-finops.md) | Princípios, papéis, cadência, metas, custo no fluxo de entrega, salvaguardas | Definir dono de custo, revisões, políticas de custo |
| 08 | [Dimensionamento orientado a custo](08-dimensionamento-orientado-a-custo.md) | Metas de utilização, percentis, preço-desempenho, requisições e limites, empacotamento | Tamanho de instâncias, contêineres, bancos; utilização baixa |
| 09 | [Elasticidade e capacidade ociosa](09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md) | Pico/média, base comprometida, escala até zero, desligamento programado, reserva de contingência | Carga com pico e vale, ambientes não produtivos, reserva de DR |
| 10 | [Trade-off custo, desempenho e confiabilidade](10-trade-off-custo-desempenho-e-confiabilidade.md) | Custo marginal por degrau, níveis diferenciados, cauda de latência, degradação deliberada | Definir metas de latência ou disponibilidade, adicionar redundância |
| 11 | [Retorno da otimização e priorização](11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md) | Custo total da iniciativa, ordem de ataque, medir economia realizada | Decidir se e quando otimizar, backlog de redução de custo |
| 12 | [Custo de armazenamento e de dados](12-custo-de-armazenamento-e-de-dados.md) | Classes, transição, compressão, apagamento, multiplicadores, cobrança por volume lido | Onde e como guardar dados, estimar custo de dados em 12 meses |
| 13 | [Custo de rede e transferência](13-custo-de-rede-e-transferencia-de-dados.md) | Fronteiras de cobrança, intermediários, topologia, comunicação tagarela, saída em migração | Topologia de implantação, fatura de rede, multi-fornecedor |
| 14 | [Modelos de execução e serviços gerenciados](14-economia-de-modelos-de-execucao-e-servicos-gerenciados.md) | Dedicado, contêiner, função, gerenciado; equilíbrio, sobrepreço, plataforma interna | Escolher onde uma carga executa, internalizar ou terceirizar operação |
| 15 | [Padrões de arquitetura orientada a custo](15-padroes-de-arquitetura-orientada-a-custo.md) | Adiar e agrupar, densidade, camadas por criticidade, limitação de demanda, componentes trocáveis | Projetar ou revisar estrutura para custo proporcional à receita |
| 16 | [Desperdício de recursos](16-desperdicio-de-recursos.md) | Taxonomia, ocioso versus necessário, remoção reversível, medição | Inventário, rotina de limpeza, custo que cresce sem uso |
| 17 | [Sustentabilidade e carbono](17-sustentabilidade-e-carbono.md) | Fontes de emissão, unidade funcional, deslocamento no tempo e espaço, custo versus carbono | Requisitos de sustentabilidade, cargas adiáveis, relatório de pegada |
| 18 | [Antipadrões e critérios de decisão](18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia.md) | Antipadrões, roteiro por fase e perfil de carga, checklist de revisão | Revisar arquitetura quanto a custo, escolher por onde começar |

## Ordem de leitura sugerida

- **Sistema novo:** 01, 03, 04, 14, 15, 10, 13, 12, 05, 06.
- **Fatura crescendo ou pico inesperado:** 06, 16, 05, 08, 13, 12, 18.
- **Reduzir custo de sistema existente:** 18, 11, 16, 08, 09, 02, depois 12, 13, 14.
- **Comprar compromisso de capacidade ou decidir entre nuvem e infraestrutura própria:** 08, 09, 02, 14, 03.
- **Crescimento de volume:** 04, 03, 09, 12, 13, 15.
- **Definir quem responde por custo:** 07, 05, 04, 06.
- **Definir meta de latência ou disponibilidade:** 10, 09, 15.
- **Escolher onde uma carga executa:** 14, 03, 02, 15.
- **Requisito de sustentabilidade:** 17, 16, 09, 08.
- **Revisão de arquitetura:** 18, 01, 15, 10.

## Bibliografia essencial

Livros e artigos mais citados entre os tópicos. Livros marcados como "não aberto" foram citados por conhecimento consolidado; ver ressalvas em cada tópico.

- Armbrust et al. Above the Clouds: A Berkeley View of Cloud Computing (2009), elasticidade, risco e utilização. https://www2.eecs.berkeley.edu/Pubs/TechRpts/2009/EECS-2009-28.pdf
- Weinman. Cloudonomics: regra P/A > U e arranjo híbrido (livro não aberto; artigo do autor). https://csiac.dtic.mil/articles/cloudonomics-a-rigorous-approach-to-cloud-benefit-quantification/2
- Storment e Fuller. Cloud FinOps (O'Reilly), prática de gestão financeira de nuvem (livro não aberto). https://www.google.com/books/feeds/volumes?q=isbn:9781492054610
- Bass, Clements e Kazman. Software Architecture in Practice, capítulo sobre análise econômica (CBAM) (livro não aberto). https://www.oreilly.com/library/view/software-architecture-in/0321154959/ch12.html
- Kazman, Asundi e Klein. Making Architecture Design Decisions: An Economic Approach (SEI). https://www.sei.cmu.edu/library/making-architecture-design-decisions-an-economic-approach
- The Frugal Architect, sete leis de custo como requisito de arquitetura. https://thefrugalarchitect.com/laws/
- Wang e Casado (a16z). The Cost of Cloud, a Trillion Dollar Paradox (posição minoritária sobre repatriação). https://a16z.com/the-cost-of-cloud-a-trillion-dollar-paradox/
- Beyer et al. Site Reliability Engineering, capítulo Embracing Risk. https://sre.google/sre-book/embracing-risk/
- Verma et al. Large-scale cluster management at Google with Borg. https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/43438.pdf
- Rzadca et al. Autopilot: Workload Autoscaling at Google Scale. https://research.google/pubs/autopilot-workload-autoscaling-at-google-scale/
- Hellerstein et al. Serverless Computing: One Step Forward, Two Steps Back. https://arxiv.org/pdf/1812.03651
- Barroso e Hölzle. The Case for Energy-Proportional Computing. https://www.barroso.org/publications/ieee_computer07.pdf
- Barroso, Clidaras e Hölzle. The Datacenter as a Computer. https://courses.cs.washington.edu/courses/cse550/21au/papers/CSE550.DCAsAComputer.pdf
- Guias de otimização de custo de provedores de nuvem (pilares de arquitetura bem projetada). https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html e https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/principles
- Guia de economia unitária e demais capacidades do framework de FinOps. https://learn.microsoft.com/en-us/cloud-computing/finops/framework/quantify/unit-economics

Registro completo das URLs abertas: `_pesquisa/fontes/custo-e-eficiencia.md`.
