---
assunto: custo-e-eficiencia
topico: antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia
resumo: "Catálogo dos antipadrões recorrentes de custo, roteiro de decisão (fase do produto, perfil de carga, maior direcionador de gasto) e lista de verificação de custo para revisão de arquitetura."
quando_ler: "ao revisar uma arquitetura quanto a custo, ao escolher por onde iniciar a redução de gasto de um sistema existente ou ao avaliar se uma economia proposta é real"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/02-modelos-de-cobranca-e-compromisso-de-capacidade, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/05-alocacao-e-atribuicao-de-custo, custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade, custo-e-eficiencia/11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo, custo-e-eficiencia/16-desperdicio-de-recursos]
---
# Antipadrões e critérios de decisão em custo e eficiência

## Conceitos

**Síntese transversal.** Este tópico não ensina uma técnica nova: reúne os erros que anulam as demais técnicas do assunto e indica qual técnica aplicar em cada situação. Detalhes de cada técnica ficam nos tópicos irmãos, linkados ao longo do texto.

**Custo otimizado não é custo baixo.** O objetivo é a melhor razão entre custo e valor de negócio, respeitando requisitos funcionais e de desempenho, confiabilidade, segurança e sustentabilidade. Reduzir gasto sem esse critério produz economia falsa. Ver [fundamentos](./01-fundamentos-de-custo-como-requisito-de-arquitetura.md) e [trade-offs](./10-trade-off-custo-desempenho-e-confiabilidade.md).

**Economia falsa.** Redução de uma linha da fatura que reaparece em outro lugar: em operação (horas de pessoas), em confiabilidade (risco de indisponibilidade), em outro time (custo repassado sem acordo), no usuário (latência, espera, esforço) ou no futuro (dívida, compromisso que vira custo afundado). Uma economia só conta se o custo total de propriedade cai, medido contra a unidade de negócio.

**Duas alavancas distintas.** *Uso* (consumir menos: eliminar desperdício, dimensionar, desligar, mudar arquitetura) e *taxa* (pagar menos por unidade consumida: compromisso, modelo de cobrança, negociação). A ordem importa: taxa aplicada sobre uso inflado fixa o desperdício em contrato. Ver [modelos de cobrança](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md).

**Maiores direcionadores de gasto.** Em geral, o gasto se concentra em poucas categorias: computação, armazenamento e dados, transferência de rede, serviços gerenciados por volume (requisições, eventos, logs, métricas) e pessoal. O roteiro abaixo começa por identificar qual delas domina.

**Rigor proporcional.** A maturidade de gestão de custo cresce por fases (engatinhar, andar, correr), por capacidade, e não precisa ser máxima em tudo. O custo do próprio controle (ferramentas, reuniões, análise) entra na conta. Ver [prática e governança](./07-pratica-e-governanca-de-finops.md).

## Regras

1. **DEVE** tratar custo como requisito não funcional com meta, dono e verificação, desde o desenho. Porque: custo ignorado até a fatura chegar só tem correção cara, quando reescrever já é inviável.
2. **DEVE** definir a meta de custo em unidade de negócio (custo por pedido, por usuário ativo, por transação), não só em valor absoluto. Porque: gasto absoluto subindo com receita é saudável; só a unidade distingue crescimento de ineficiência. Ver [economia unitária](./04-economia-unitaria.md).
3. **DEVE** medir e atribuir custo por produto, equipe e ambiente antes de otimizar. Porque: sem atribuição não há dono, e sem dono a ação não acontece. Ver [alocação](./05-alocacao-e-atribuicao-de-custo.md).
4. **DEVE** aplicar a ordem uso antes de taxa: eliminar desperdício e dimensionar antes de assumir compromisso de capacidade. Porque: compromisso sobre carga inflada ou instável vira custo afundado.
5. **DEVE** comprometer capacidade só sobre a base estável observada, em incrementos e com revisão periódica, escolhendo a cobertura conforme a previsibilidade. Porque: compra grande e rara baseada no uso de hoje falha quando a carga muda; compromisso insuficiente deixa o desconto na mesa.
6. **DEVE** submeter toda proposta de economia a um teste de deslocamento: quem paga o custo que saiu da fatura (operação, confiabilidade, segurança, outro time, usuário)? Porque: é o único filtro contra economia falsa.
7. **DEVE** preservar controles de segurança, redundância exigida pelo objetivo de disponibilidade e capacidade de recuperação ao cortar custo; reduzir detalhe, retenção ou frequência, não a garantia. Porque: o corte aparece como incidente, cujo custo supera a economia.
8. **DEVERIA** priorizar iniciativas por retorno líquido (economia mensal esperada menos custo de esforço e risco) e por esforço, executando primeiro alto retorno com baixo esforço. Porque: tempo de engenharia é o recurso escasso. Ver [priorização](./11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md).
9. **DEVERIA** diferenciar cortes por criticidade (camadas): o essencial otimiza-se sem sacrificar qualidade; o importante pode degradar temporariamente; o desejável deve ser barato e fácil de desligar. Porque: corte linear trata iguais coisas desiguais.
10. **DEVERIA** automatizar a ação (desligar ambientes ociosos, dimensionar, ciclo de vida de dados) além de exibir painéis. Porque: visibilidade isolada rende ganho modesto; o ganho grande vem de ação automatizada.
11. **DEVERIA** levar o sinal de custo às ferramentas que engenheiros já usam (revisão de código, pipeline, modelos de infraestrutura), com estimativa antes da mudança. Porque: um painel a mais costuma ser ignorado.
12. **DEVERIA** estimar o ganho antes de adicionar complexidade e exigir que ele supere o custo recorrente de operar essa complexidade. Porque: economia pequena com mecanismo complexo é prejuízo líquido.
13. **EVITAR** otimizar por intuição ou por tamanho da linha da fatura. Porque: a linha grande pode ser incompressível; a pequena com crescimento rápido pode ser a ameaça.
14. **EVITAR** cortes percentuais lineares entre equipes ou serviços. Porque: punem quem já é eficiente, ignoram o valor entregue e incentivam esconder gasto.
15. **EVITAR** tratar gestão de custo como projeto pontual de corte. Porque: a eficiência derrapa com a mudança de demanda, de preços e de oferta; precisa de ciclo contínuo.
16. **EVITAR** repassar custo a outro time ou ao usuário sem registro e acordo. Porque: o custo some da conta de quem decide, mas continua existindo.

## Decisões

### Por onde começar um sistema existente

| Se | Faça | Senão |
|---|---|---|
| Não há atribuição de custo por produto/equipe | Primeiro padronizar identificação de recursos e alocar o gasto; em paralelo, só remover desperdício evidente com dono conhecido | Seguir para o direcionador dominante |
| Há recursos ociosos, órfãos ou ambientes não produtivos ligados fora do horário | Eliminar e agendar desligamento (alto retorno, baixo esforço). Ver [desperdício](./16-desperdicio-de-recursos.md) | Ir para dimensionamento |
| Utilização média de recursos é baixa e estável | Dimensionar para a demanda real. Ver [dimensionamento](./08-dimensionamento-orientado-a-custo.md) | Verificar elasticidade |
| Carga varia muito e a capacidade é fixa | Introduzir elasticidade e reduzir ociosidade. Ver [elasticidade](./09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md) | Verificar base estável |
| Existe base estável de uso, já dimensionada | Compromisso de capacidade na parte estável. Ver [modelos de cobrança](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md) | Manter cobrança por uso |
| Armazenamento e dados crescem sem política de retenção | Ciclo de vida, camadas de armazenamento, retenção. Ver [armazenamento](./12-custo-de-armazenamento-e-de-dados.md) | Verificar rede |
| Transferência entre zonas, regiões ou para a internet é parcela relevante | Aproximar componentes que conversam muito, compactar, usar cache de borda. Ver [rede](./13-custo-de-rede-e-transferencia-de-dados.md) | Verificar modelo de execução |
| Serviço gerenciado cobrado por volume domina e o uso é alto e previsível | Reavaliar o modelo de execução (capacidade provisionada, autogestão) incluindo custo de pessoal. Ver [modelos de execução](./14-economia-de-modelos-de-execucao-e-servicos-gerenciados.md) | Manter gerenciado |
| Todos os ganhos incrementais se esgotaram e o gasto ainda pressiona a margem | Rearquitetar com padrões orientados a custo. Ver [padrões](./15-padroes-de-arquitetura-orientada-a-custo.md) | Parar: ganho marginal não compensa |

Regra de leitura: percorrer de cima para baixo; a primeira linha verdadeira com maior retorno líquido define o início. Linhas de maior esforço só entram quando as de menor esforço rendem pouco.

### Por fase do produto

| Fase / porte | Rigor e foco | Evitar |
|---|---|---|
| Validação (protótipo, produto sem demanda comprovada) | Velocidade de aprendizado domina. Cobrança por uso, serviços gerenciados, alertas de orçamento e identificação mínima de recursos. Teto de gasto para evitar surpresa | Compromisso de capacidade, otimização de código, rearquitetura por custo |
| Crescimento (demanda crescente, previsibilidade baixa) | Custo por unidade de negócio acompanhado, atribuição por produto, desligamento de ambientes, dimensionamento básico, compromisso só na base já estável | Compromisso grande e longo, travar em arquitetura difícil de mover |
| Escala (gasto relevante na margem, carga previsível) | Prática contínua de gestão financeira, metas por unidade, compromissos revisados com frequência, reavaliação de modelo de execução, otimização de dados e rede | Corte linear, decisão só por finanças sem engenharia |
| Maturidade/manutenção (carga estável, produto em colheita) | Eliminar o que não gera valor (recursos, funcionalidades, dados), consolidar, reavaliar modelo de hospedagem com custo total incluindo pessoal | Complexidade nova para ganhos pequenos |

### Por perfil de carga

| Perfil | Direção predominante |
|---|---|
| Estável e previsível | Taxa (compromisso na base), capacidade provisionada, densidade |
| Muito variável, com picos | Elasticidade, cobrança por uso, filas para nivelar demanda |
| Intermitente (batch, ambientes não produtivos) | Desligamento agendado, capacidade interrompível quando tolera falha |
| Crescimento acelerado de dados | Ciclo de vida, retenção, formato e compactação, camadas |
| Muito sensível a latência/disponibilidade | Proteger a qualidade e cortar em outro lugar; custo de redundância é requisito, não desperdício |

### Quando a economia é falsa

| Se a proposta... | Então verifique | Decisão |
|---|---|---|
| Reduz redundância ou capacidade de recuperação | Impacto no objetivo de disponibilidade e custo esperado do incidente | Só aceitar se o objetivo for formalmente revisto |
| Troca recurso gerenciado por autogestão | Horas de operação, plantão, atualização, segurança | Aceitar se economia líquida, incluindo pessoal, for clara |
| Reduz logs, métricas ou retenção | Capacidade de diagnóstico e auditoria exigida | Reduzir detalhe/amostragem, não a capacidade mínima |
| Move custo para centro de custo de outro time | Existe acordo e atribuição? | Sem acordo: rejeitar |
| Aumenta latência ou fricção para o usuário | Efeito em conversão, retenção, suporte | Medir antes; rejeitar se perda de receita exceder economia |
| Depende de compromisso longo | Previsibilidade da carga e custo de saída | Reduzir prazo ou cobertura |
| Exige mecanismo novo complexo | Custo recorrente de manter e risco de falha | Só se economia superar com folga o custo de complexidade |
| Adia manutenção, atualização ou correção | Dívida acumulada e risco de segurança | Tratar como empréstimo, registrar |

> Nota (posição minoritária): parte da literatura de empresas de software em escala defende repatriar cargas para infraestrutura própria quando carga é estável e a equipe é experiente, citando custo de infraestrutura própria de um terço a metade do equivalente em nuvem. O posicionamento dominante em guias de arquitetura é que a decisão é caso a caso, depende de custo total (pessoal, capital, risco) e é raramente a primeira ação. Os números citados vêm de estimativas aproximadas de fontes com interesse na tese.

## Checklist

**Ao planejar**

- [ ] Existe meta de custo em unidade de negócio, com dono nomeado?
- [ ] Há modelo de custo (inicial, recorrente, crescimento) e orçamento com folga para imprevistos?
- [ ] O direcionador dominante de gasto está identificado e é compreendido (qual medidor cobra, por quê)?
- [ ] Custo de pessoal e de operação entrou na comparação entre alternativas (construir, comprar, gerenciar)?
- [ ] A fase do produto foi declarada e o rigor de controle é compatível com ela?
- [ ] Ambientes não produtivos têm regras próprias (tamanho, horário, retenção, descarte)?
- [ ] Os requisitos de disponibilidade e desempenho estão explícitos, para que cortes sejam avaliados contra eles?

**Ao revisar**

- [ ] Todo recurso é atribuível a produto, equipe e ambiente? Qual fração do gasto está sem dono?
- [ ] O custo unitário é medido e acompanha a receita? Em quanto tempo uma regressão é notada?
- [ ] Há alertas de orçamento e de anomalia com destinatário que age?
- [ ] Capacidade comprometida foi calculada sobre uso já dimensionado, e sua utilização e cobertura são revisadas?
- [ ] Dados têm retenção, camada e descarte definidos? Logs e métricas têm política de volume?
- [ ] Tráfego entre zonas, regiões e para fora foi estimado e é minimizado por desenho?
- [ ] Cada economia proposta passou pelo teste de deslocamento (operação, confiabilidade, segurança, outro time, usuário)?
- [ ] A complexidade adicionada tem ganho medido que a justifique?
- [ ] Cortes são diferenciados por criticidade, e não lineares?
- [ ] Existem controles que limitam o dano de erro ou abuso (cotas, limites, aprovação para recursos caros)?
- [ ] Há cadência de revisão e quem a executa?
- [ ] O custo do próprio controle (ferramentas, reuniões) é proporcional ao gasto controlado?

Para prontidão de produção como um todo, ver [observabilidade-e-operacao](../observabilidade-e-operacao/). Para desempenho e escalabilidade, ver [escalabilidade-e-performance](../escalabilidade-e-performance/). Para registro das decisões de custo, ver [decisoes-e-documentacao](../decisoes-e-documentacao/).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Custo ignorado até a fatura.** Ninguém sabe o custo previsto de uma mudança; surpresa mensal; custo nunca aparece em revisão de desenho | Custo como requisito não funcional; estimativa na revisão; orçamentos e alertas; [fundamentos](./01-fundamentos-de-custo-como-requisito-de-arquitetura.md) |
| **Economia que degrada confiabilidade.** Redundância, capacidade de recuperação, testes de falha ou segurança cortados; incidentes após "otimização" | Teste de deslocamento; reduzir retenção/detalhe, não garantia; revisar objetivos formalmente; [trade-offs](./10-trade-off-custo-desempenho-e-confiabilidade.md) |
| **Otimização prematura.** Produto sem demanda comprovada gastando semanas em ganho de centavos; compromisso antes de conhecer a carga | Rigor por fase; velocidade de aprendizado primeiro; otimizar quando o gasto ou a trajetória justificar; [priorização](./11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md) |
| **Compromisso de capacidade mal calibrado.** Compras grandes e raras; cobertura sobre uso inflado; compromisso sem dono; ninguém revisa utilização | Uso antes de taxa; compras menores e frequentes; compromisso só na base estável; alocação do compromisso por uso; métrica única de economia efetiva (1 − custo pago ÷ custo equivalente sob demanda); [modelos de cobrança](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md) |
| **Alocação inexistente.** Parcela alta do gasto sem identificação; "custo compartilhado" sem regra; disputas sobre quem paga | Padrão obrigatório de identificação desde o início (primeiros 90 dias); regras de rateio por uso; [alocação](./05-alocacao-e-atribuicao-de-custo.md) |
| **Meta de custo sem unidade de negócio.** "Reduzir 20% da fatura" enquanto o negócio cresce 50%; times são punidos por crescer | Custo por unidade de valor; meta relativa à unidade; [economia unitária](./04-economia-unitaria.md) |
| **Complexidade para economizar pouco.** Camada própria de escalonamento, cache ou roteamento para poupar valor menor que o custo de mantê-la | Calcular economia líquida com custo de operação, falha e onboarding; preferir recurso padrão da plataforma; rejeitar abaixo de limiar definido |
| **Corte linear.** "Todos reduzem 10%"; equipes eficientes e ineficientes tratadas igual; gasto escondido em outros orçamentos | Priorizar por unidade de valor e criticidade; metas por produto; [priorização](./11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md) |
| **Transferência de custo.** Custo cai no time A e sobe no B, na operação, no suporte ou no usuário (mais latência, mais passos, mais erros) | Medir custo total de propriedade em ambos os lados; registrar acordo; incluir suporte e conversão na avaliação |
| **FinOps como projeto pontual.** Esforço de corte seguido de volta ao patamar anterior | Ciclo contínuo; cadência; automação; [prática e governança](./07-pratica-e-governanca-de-finops.md) |
| **Visibilidade sem ação.** Painéis detalhados, ninguém age; economia entre 3% e 8% no primeiro ano é o esperado só com visibilidade | Automatizar dimensionamento, desligamento e compras; custo nas ferramentas do engenheiro; [visibilidade](./06-visibilidade-orcamentos-e-anomalias-de-custo.md) |
| **Fiscalização em vez de parceria.** Finanças cobra engenharia; engenharia esconde | Parceria entre engenharia, finanças e produto; campeões; celebrar ganhos |
| **Sucesso sem questionamento.** "Sempre fizemos assim"; arquitetura bem-sucedida nunca reavaliada, apesar de novas ofertas e mudança de carga | Revisão periódica de decisões de custo com gatilhos (mudança de preço, de carga, de oferta) |
| **Decisão ideológica de hospedagem.** "Nuvem sempre" ou "nunca nuvem" sem conta | Comparar custo total para carga específica; reavaliar com dados; [modelos de execução](./14-economia-de-modelos-de-execucao-e-servicos-gerenciados.md) |
| **Desperdício deixado.** Recursos órfãos, dados sem dono, ambientes ligados 24 horas, superdimensionamento "por segurança" | Rotinas de descarte, horários, cotas; [desperdício](./16-desperdicio-de-recursos.md) |

## Exemplo agnóstico

Roteiro de decisão e teste de economia falsa em pseudocódigo.

```
função iniciar_reducao_de_custo(sistema):
    se fracao_sem_atribuicao(sistema) > LIMITE_ATRIBUICAO:       # ex.: 10%
        retornar plano("padronizar identificação e alocar gasto",
                       + acoes_de_desperdicio(sistema, dono = conhecido))   # não espera a atribuição completa

    candidatos = []
    para cada direcionador em ordenar_por_gasto(sistema.direcionadores):
        para cada acao em acoes_possiveis(direcionador):         # desperdício, dimensionamento,
            c = estimar(acao)                                     # elasticidade, taxa, dados, rede...
            c.economia_liquida = c.economia_mensal
                                 - c.custo_esforco / MESES_DE_AMORTIZACAO   # ex.: 12; declarar, decide o sinal
                                 - c.custo_operacao_recorrente
            c.risco = avaliar_deslocamento(acao)
            candidatos.adicionar(c)

    candidatos = filtrar(candidatos, c => c.economia_liquida > 0 e c.risco aceitavel)
    ordenar(candidatos, por c.economia_liquida decrescente e c.esforco crescente)
    # regra: ações de uso antes de ações de taxa
    retornar agrupar(candidatos, primeiro="uso", depois="taxa")

função avaliar_deslocamento(acao):
    perguntas = [
        "reduz margem de disponibilidade ou recuperação?",
        "reduz controle de segurança ou auditoria?",
        "aumenta horas de operação ou plantão?",
        "move custo para outro time sem acordo?",
        "piora latência ou esforço do usuário?",
        "cria compromisso de longo prazo sobre carga instável?",
        "adiciona componente que precisa de manutenção própria?",
    ]
    retornar respostas_positivas(perguntas)    # qualquer "sim" exige custo estimado
                                               # e aprovação do dono afetado

# Meta em unidade de negócio
se pedidos_concluidos == 0: reportar o custo absoluto
custo_unitario = custo_total_do_produto / pedidos_concluidos
alerta se custo_unitario > META_DE_CUSTO ou crescer 2 períodos seguidos
```

## Referências

**Livros**

- J.R. Storment e Mike Fuller, *Cloud FinOps*, capítulos sobre maturidade (engatinhar, andar, correr) e estratégia de descontos por compromisso — https://www.google.com/books/feeds/volumes?q=isbn:9781492054610 (abri apenas os metadados e a descrição; o texto não foi aberto: citado por conhecimento consolidado) — embasa: ordem uso antes de taxa, maturidade por capacidade e FinOps como ciclo contínuo, confirmados nas fontes abertas abaixo.

**Artigos/papers**

- Sarah Wang e Martin Casado, "The Cost of Cloud, a Trillion Dollar Paradox", 2021 — https://a16z.com/the-cost-of-cloud-a-trillion-dollar-paradox/ — embasa: custo de infraestrutura como parte do custo da receita, momento tardio do problema, gasto como KPI, estimativas aproximadas e viés de fonte (nota minoritária).

**Blogs**

- Werner Vogels, The Frugal Architect (as sete leis) — https://www.thefrugalarchitect.com/laws/ — embasa: custo como requisito não funcional, alinhamento à dimensão de receita, trade-offs, observabilidade, controles por camada de criticidade, otimização incremental, suposições não questionadas.
- David Heinemeier Hansson, "Why we're leaving the cloud" — https://world.hey.com/dhh/why-we-re-leaving-the-cloud-654b47e0 — embasa: posição minoritária sobre carga estável e hospedagem própria; quando cargas irregulares justificam serviços gerenciados.
- TechTarget, "Experts share 7 real-world FinOps mistakes to avoid" — https://www.techtarget.com/searchcloudcomputing/tip/Experts-share-7-real-world-FinOps-mistakes-to-avoid — embasa: FinOps como projeto pontual, aspecto cultural, visibilidade sem automação (ganho de 3% a 8%), custo nas ferramentas do engenheiro, governança de identificação.
- ProsperOps, "8 cloud commitment mistakes to avoid for effective rate optimization" — https://www.prosperops.com/blog/8-cloud-commitment-mistakes-to-avoid-for-effective-rate-optimization — embasa: compras grandes e raras, compras descentralizadas, alocação do compromisso, ausência de métrica única de economia efetiva. Fonte de fornecedor de ferramenta.

**Sites/guias de referência**

- AWS Well-Architected Framework, pilar Cost Optimization — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html — embasa: custo como melhor razão entre custo e valor, quatro áreas (gestão financeira, consciência de gasto, recursos eficientes, otimização contínua).
- Microsoft Azure Well-Architected Framework, Cost Optimization, checklist — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/checklist — embasa: itens da lista de verificação (modelo de custo, guardrails, ambientes, fluxos, dados, código, escala, pessoal, consolidação).
- Microsoft Azure Well-Architected Framework, Cost Optimization, princípios — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/principles — embasa: otimizado não é barato, trade-offs com segurança, escalabilidade e resiliência, não projetar além do crescimento planejado, tratar ambientes de modo distinto.
