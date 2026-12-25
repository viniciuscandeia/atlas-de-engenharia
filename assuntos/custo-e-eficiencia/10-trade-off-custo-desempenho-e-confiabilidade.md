---
assunto: custo-e-eficiencia
topico: trade-off-custo-desempenho-e-confiabilidade
resumo: "Raciocínio econômico para fixar o nível suficiente de latência e disponibilidade por parte do sistema: custo marginal por degrau, valor de negócio, níveis diferenciados e degradação deliberada."
quando_ler: "ao definir metas de latência ou disponibilidade, ao decidir adicionar redundância, réplica ou capacidade extra, ou ao apresentar a quem decide o preço de um nível de qualidade"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo, custo-e-eficiencia/11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo, custo-e-eficiencia/15-padroes-de-arquitetura-orientada-a-custo, custo-e-eficiencia/18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia, observabilidade-e-operacao, resiliencia-e-tolerancia-a-falhas, escalabilidade-e-performance]
---
# Trade-off entre custo, desempenho e confiabilidade

## Conceitos

**Qualidade tem preço e o preço não é linear.** Latência, disponibilidade, durabilidade e consistência são compradas com recursos: capacidade sobressalente, cópias dos dados, ambientes em outros locais físicos, mais engenharia e mais operação. Cada degrau de qualidade custa mais que o anterior e entrega menos ao usuário. O trabalho do arquiteto é achar o ponto em que o custo do próximo degrau passa a superar o valor que ele gera, e parar ali.

**Retornos decrescentes.** Cada "nove" adicional de disponibilidade reduz por 10 o tempo de indisponibilidade permitido, mas o custo de obtê-lo tende a crescer em ordem de grandeza (há relato de que um incremento pode custar cerca de 100 vezes o anterior). Do lado do usuário, a percepção satura: acima de certo ponto, outros componentes do caminho (rede do cliente, aparelho, provedor de acesso) dominam a experiência e o ganho some no ruído.

Tempo de indisponibilidade permitido por ano:

| Disponibilidade | Indisponibilidade/ano | /mês (30 d) |
|---|---|---|
| 99% | ~3,65 dias | ~7,2 h |
| 99,9% | ~8,76 h | ~43,2 min |
| 99,95% | ~4,38 h | ~21,6 min |
| 99,99% | ~52,56 min | ~4,3 min |
| 99,999% | ~5,26 min | ~26 s |

**Dois tipos de custo da confiabilidade.** (a) Custo de recursos redundantes: capacidade ociosa, equipamento de reserva para manutenção, dados de paridade ou cópias para durabilidade. (b) Custo de oportunidade: engenheiros alocados a reduzir risco em vez de entregar funcionalidade. O segundo costuma ser maior e some das planilhas.

**Custo da cauda de latência.** Reduzir a média é barato frente a reduzir o p99 ou p99,9. Em sistemas com fan-out, a latência da requisição é ditada pelo componente mais lento, então a cauda de cada parte vira mediana do todo. Técnicas de tolerância à cauda (requisição redundante com cancelamento, requisição "casada" entre réplicas, partições menores, respostas parciais "boas o bastante") reaproveitam a capacidade já paga para tolerância a falhas e têm sobrecarga baixa (da ordem de poucos por cento de carga extra quando bem aplicadas). Mas a alternativa ingênua, sobreprovisionar até a cauda sumir, custa muito mais. Detalhe das técnicas em [Escalabilidade e performance](../escalabilidade-e-performance/).

**Nível suficiente (good enough).** O alvo certo é o menor nível de qualidade que atende ao usuário e ao negócio, com margem calculada. Meta funciona como piso e como teto: ultrapassá-la sem necessidade gasta dinheiro e atenção que poderiam ir para funcionalidade ou economia. 100% nunca é a meta correta.

**Níveis de serviço diferenciados.** O mesmo sistema pode oferecer garantias distintas a partes distintas, mudando configuração, folga e redundância. Exemplo de ordem de grandeza: um cluster de baixa latência carrega folga e redundância; um cluster de vazão opera mais quente com menos redundância e pode custar de 10% a 50% do primeiro. Dados críticos vão para um armazenamento fortemente consistente e muito disponível; dados opcionais vão para um mais barato e eventualmente consistente.

**Valor de negócio do desempenho.** Latência se converte em receita via conversão, retenção, produtividade ou custo de suporte. Estudo observacional com dezenas de sites e milhões de sessões móveis mostrou que 0,1 s de melhora em todas as páginas da jornada elevou a conversão em torno de 8% no varejo e 10% em viagens, com efeitos desiguais por etapa do funil. Esses números são ordem de grandeza, patrocinados e de um contexto (móvel, 2019): servem para calibrar hipótese, não para prever o seu caso.

**Degradação deliberada.** Em vez de pagar para nunca falhar, projeta-se para falhar de modo barato: desligar funcionalidade opcional sob carga, servir dado levemente desatualizado, devolver resultado parcial, enfileirar em vez de processar na hora. Reduz o custo do pico e o custo da redundância necessária ao caminho crítico.

**Objetivo de nível de serviço como freio.** Uma meta numérica e acordada com o negócio transforma "mais robusto é melhor" em "isto já basta". O orçamento de falha restante diz quanto risco pode ser gasto em mudança. A definição de indicadores, objetivos e orçamento de erro é tratada em [Observabilidade e operação](../observabilidade-e-operacao/); aqui interessa o uso econômico deles.

**Fora de escopo, com ponteiro.** Padrões de redundância, multirregião e recuperação de desastre como técnica: [Resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Orçamento de latência e otimização: [Escalabilidade e performance](../escalabilidade-e-performance/). Método geral de trade-off: [Arquitetura e estilos](../arquitetura-e-estilos/). Custo como requisito: [01](./01-fundamentos-de-custo-como-requisito-de-arquitetura.md). Capacidade ociosa e elasticidade: [09](./09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md).

## Regras

1. **DEVE** tratar custo como requisito não funcional com meta explícita, ao lado de latência, disponibilidade e durabilidade. Porque: sem meta, o custo vira sobra e a decisão de qualidade é tomada sem preço.
2. **DEVE** fixar a meta de cada nível de qualidade por parte do sistema (por jornada, componente ou classe de dado), não um número global. Porque: o valor de um nove difere muito entre pagamento e relatório interno.
3. **DEVE** estimar o custo marginal do degrau seguinte (recursos, operação e custo de oportunidade) e compará-lo ao valor marginal antes de aceitar uma meta mais alta. Porque: retornos decrescentes fazem o último degrau custar mais que todos os anteriores.
4. **DEVE** comparar o risco evitado com o custo da proteção: perda esperada por ano (probabilidade × impacto de uma indisponibilidade ou perda de dados) contra custo anual da redundância. Porque: proteção que custa mais que a perda esperada destrói valor.
5. **DEVE** incluir na conta o custo recorrente de manter a redundância saudável (testes de recuperação, sincronização, capacidade reservada, complexidade operacional). Porque: redundância não testada não entrega a garantia que se pagou.
6. **DEVE** classificar partes do sistema por criticidade (por exemplo, três camadas) e vincular cada camada a metas de desempenho, disponibilidade e recuperação e a um padrão de redundância. Porque: gastar onde importa e economizar onde não importa é a principal alavanca.
7. **DEVE** definir a meta de recuperação (tempo e perda de dados aceitáveis) a partir do impacto de negócio e escolher a estratégia mais barata que a atende. Porque: a escala de estratégias de recuperação vai de barata e lenta a cara e quase instantânea, e o impacto decide onde parar.
8. **DEVE** usar a meta de nível de serviço como teto além de piso: se a medição fica muito acima da meta de forma persistente, reduzir folga, réplicas ou capacidade ou gastar o orçamento em mudança. Porque: qualidade acima do necessário é gasto sem retorno.
9. **DEVERIA** medir o efeito da latência sobre o resultado de negócio no próprio produto (teste A/B de degradação, correlação por segmento) antes de investir em ganhos caros. Porque: números de estudos externos variam por contexto e setor.
10. **DEVERIA** perseguir a cauda de latência primeiro com técnicas que reaproveitam capacidade já paga, e só depois com sobreprovisionamento. Porque: a sobrecarga das primeiras é baixa; a do segundo é proporcional à folga.
11. **DEVERIA** projetar degradação deliberada (desligar o opcional, servir dado velho, resposta parcial, fila) para os picos e falhas parciais do caminho não crítico. Porque: reduz capacidade e redundância necessárias sem ferir a jornada essencial.
12. **DEVERIA** apresentar a quem decide pelo menos três opções de nível (suficiente, intermediária, máxima) com custo, ganho de qualidade em unidades de negócio e risco residual. Porque: decisão com uma só opção não é decisão.
13. **DEVERIA** rever as metas em cadência (trimestral ou a cada mudança relevante de uso). Porque: demanda, preços e valor de negócio mudam e o nível suficiente muda junto.
14. **EVITAR** meta de 100% ou de "tanto quanto possível". Porque: não há ponto de parada e o custo tende ao infinito.
15. **EVITAR** meta interna mais rigorosa que a promessa externa sem folga justificada. Porque: a diferença é custo puro. Uma margem moderada entre meta interna e contratual é legítima; margem grande, não.
16. **EVITAR** perseguir uma meta de disponibilidade melhor que a dos componentes dos quais o sistema depende. Porque: a disponibilidade do todo é limitada pelas dependências críticas em série; o investimento extra não aparece para o usuário.
17. **EVITAR** automatizar failover caro e arriscado sem avaliar falsos positivos. Porque: failover desnecessário causa a perda de disponibilidade e de dados que a redundância deveria evitar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Custo do próximo degrau < valor marginal estimado (ex.: ganho de disponibilidade × receita em risco) | Compre o degrau | Pare no degrau atual e registre o motivo |
| Usuário não distingue entre dois níveis (ruído do cliente, rede, outros componentes) | Fique no nível mais barato | Considere o mais alto só se houver contrato ou obrigação regulatória |
| Perda esperada anual < custo anual da redundância | Aceite o risco, mitigue com backup e recuperação lenta | Adote a redundância correspondente ao tempo e à perda de dados aceitáveis |
| Tolerância a perder minutos a horas de serviço | Cópias de segurança e reconstrução | Suba um degrau: núcleo replicado em outro local, ambiente reduzido, ambiente completo, ativo-ativo |
| Parte da carga é opcional ou adiável | Classe de serviço barata: vazão em vez de latência, menos folga, consistência eventual | Classe crítica com folga e redundância |
| p99 alto com fan-out grande | Técnicas de tolerância à cauda e partições menores | Sobreprovisione somente se a técnica não bastar e o valor justificar |
| Pico raro e curto, caminho não crítico | Degradação deliberada, fila ou limitação de taxa | Capacidade permanente apenas para o caminho crítico |
| Impacto de latência no negócio é desconhecido | Experimento: degradar ou melhorar uma fatia e medir conversão e retenção | Use estimativa conservadora e reavalie após medir |
| Medição persistentemente muito acima da meta | Reduza folga, réplicas ou capacidade; gaste o orçamento em mudança | Mantenha e revise na próxima cadência |
| Estágio de produto é crescimento e a velocidade de entrega vale mais | Meta mais baixa, mais risco aceito | Em produto maduro e pago, meta mais alta e menos mudança arriscada |

> Nota (posição minoritária): parte dos praticantes considera que, para dados de clientes e segurança, o custo marginal nunca deve ser comparado com receita, porque a falha tem custo reputacional não mensurável. A posição dominante adotada aqui: mesmo nesses casos, explicite o piso inegociável (ex.: durabilidade) e aplique a análise de custo marginal apenas acima dele.

> Nota (posição minoritária): alguns defendem otimizar custo só depois de comprovar o produto e de ter escala. A posição dominante: custo entra como requisito desde o desenho, com meta simples no início e refinamento incremental.

## Checklist

**Ao planejar**

- [ ] Cada jornada ou componente tem camada de criticidade e meta de latência, disponibilidade e recuperação.
- [ ] Há estimativa do valor de negócio por degrau (receita em risco por hora de indisponibilidade, efeito de 100 ms de latência) e a fonte do número está registrada.
- [ ] Custo marginal do degrau seguinte foi estimado com recursos, operação e custo de oportunidade.
- [ ] Perda esperada por ano foi comparada ao custo anual da redundância proposta.
- [ ] Opções (suficiente, intermediária, máxima) foram preparadas para quem decide, com risco residual.
- [ ] Dependências críticas em série foram somadas ao teto de disponibilidade alcançável.
- [ ] Degradação deliberada foi definida para o caminho não crítico (o que desliga, em que ordem, quem decide).
- [ ] Metas de custo por unidade de negócio existem ([economia unitária](./04-economia-unitaria.md)).

**Ao revisar**

- [ ] Há alguma meta de 100% ou sem número?
- [ ] A medição está muito acima da meta? Se sim, há plano para reduzir folga ou gastar orçamento.
- [ ] Toda redundância paga foi testada (recuperação exercitada) no último ciclo?
- [ ] O custo de uma classe crítica está justificado pelo impacto e não por hábito?
- [ ] O gasto com cauda de latência foi precedido por técnicas de tolerância à cauda?
- [ ] O valor de negócio do desempenho foi medido no produto e não apenas importado de estudo externo?
- [ ] Metas foram revistas após mudança de uso, preço ou contrato?
- [ ] Priorização de iniciativas considera retorno ([11](./11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todas as partes têm a mesma meta alta | Classificar por criticidade e relaxar as camadas baixas |
| Ambiente completo replicado em outro local para sistema interno de baixo impacto | Voltar para cópias de segurança e reconstrução; comparar com perda esperada |
| Capacidade ociosa permanente para cobrir pico raro | Degradação deliberada, fila, limitação de taxa ou capacidade elástica ([09](./09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md)) |
| Meta "cinco noves" sem contrato e sem dados de impacto | Reancorar em impacto de negócio; calcular valor do último nove |
| Meta interna muito mais rígida que a promessa ao cliente | Alinhar com margem curta; liberar o excedente |
| Sobreprovisionar para reduzir p99 | Técnicas de tolerância à cauda; revisar fan-out e partições |
| Custo de redundância medido só em máquinas | Incluir operação, testes, sincronização e custo de oportunidade |
| Falha de failover automático por falso alarme | Failover manual com passos automatizados; critérios claros de acionamento |
| Otimização de latência sem relação medida com o negócio | Experimento de degradação ou melhoria em fatia de tráfego |
| Meta nunca revista desde o lançamento | Cadência de revisão ligada ao uso e ao preço |
| Apresentação a quem decide com uma só opção | Três opções com custo, ganho em unidades de negócio e risco residual |
| Disponibilidade prometida maior que a das dependências em série | Reduzir dependências críticas ou ajustar a promessa |

## Exemplo agnóstico

Decidir se vale subir o serviço de pedidos de 99,9% para 99,99% de disponibilidade.

```
# Entradas (estimativas, com fonte e data)
receita_anual            = 50_000_000
horas_pico_fracao        = 1.5      # receita por hora em pico vale 1,5x a média (ajuste)
perda_receita_por_indisp = 0.8      # fração da receita perdida durante a falha (clientes que não voltam)

# Valor marginal do degrau
indisp_atual   = 0.001              # 99,9%
indisp_nova    = 0.0001             # 99,99%
ganho_fracao   = indisp_atual - indisp_nova           # 0.0009
valor_anual    = receita_anual * ganho_fracao
                 * horas_pico_fracao * perda_receita_por_indisp
               = 50_000_000 * 0.0009 * 1.5 * 0.8 = 54_000

# Custo do degrau (anual)
custo_recursos       = replica_em_outro_local + capacidade_reservada      = 70_000
custo_operacao       = testes_de_recuperacao + sincronizacao + plantao    = 40_000
custo_oportunidade   = 0.5 engenheiro * custo_anual_engenheiro            = 60_000
custo_total          = 170_000

# Decisão
se custo_total > valor_anual:
    manter 99,9%
    registrar: "degrau custa 3,1x o valor estimado"
    mitigar: degradação deliberada no caminho opcional, recuperação testada,
             revisar em 6 meses ou se a receita dobrar
senão:
    contratar o degrau, com meta ligada a objetivo de nível de serviço,
    e revisar o teto de custo no trimestre

# Camadas por criticidade (exemplo)
camada 1: pedido e pagamento    -> 99,9%,  p99 < 400 ms, replicação em outra zona, recuperação testada < 1 h
                                   (decisão acima; rever com réplica em outro local se a receita dobrar)
camada 2: catálogo e busca      -> 99,5%,  p99 < 800 ms, replicação em outra zona, recuperação < 2 h
camada 3: relatórios e exportes -> 99%,    sem meta de latência, cópia diária, recuperação < 24 h

# Degradação deliberada (ordem de desligamento sob estresse)
1) recomendações personalizadas -> lista padrão em cache
2) atualização em tempo real do estoque -> valor com até 5 min de atraso
3) exportes e relatórios -> fila com atraso
4) busca avançada -> busca simples
```

Leitura: o degrau de 99,9% para 99,99% custa mais que o valor estimado, então o sistema fica no nível atual, com a decisão registrada e uma condição de revisão. O dinheiro vai para a camada 1 e para testar a recuperação.

## Referências

**Livros**

- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Murphy (orgs.), *Site Reliability Engineering*, cap. 3 "Embracing Risk" — https://sre.google/sre-book/embracing-risk/ — embasa: custo não linear da confiabilidade, dois tipos de custo (recursos e oportunidade), valor marginal de um nove, tolerância a risco por serviço, níveis de serviço diferenciados com 10% a 50% do custo, meta como piso e teto.
- Len Bass, Paul Clements, Rick Kazman, *Software Architecture in Practice* (não aberto: citado por conhecimento consolidado), capítulos sobre atributos de qualidade, disponibilidade, desempenho e análise de trade-off — embasa: tratar atributos de qualidade como requisitos concorrentes decididos por cenário; confirmado pelas demais fontes abertas.

**Artigos/papers**

- Jeffrey Dean, Luiz André Barroso, "The Tail at Scale", CACM 56(2), 2013 — https://research.google/pubs/the-tail-at-scale/ (aberta a página do resumo; texto integral não obtido) — embasa: tolerância à cauda reaproveitando recursos de tolerância a falhas com sobrecarga baixa e permitindo maior utilização sem sobreprovisionar.

**Blogs**

- Werner Vogels, "The Frugal Architect", leis — https://thefrugalarchitect.com/laws/ — embasa: custo como requisito não funcional, alinhar custo ao negócio, arquitetura como série de trade-offs, camadas de criticidade com controles de custo, otimização incremental.

**Sites/guias de referência**

- Google/Deloitte/55, "Milliseconds make millions" — https://web.dev/case-studies/milliseconds-make-millions — embasa: efeito quantificado de 0,1 s de ganho de velocidade móvel sobre conversão por setor e seus limites de escopo.
- AWS Well-Architected Framework, Cost Optimization Pillar — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html — embasa: objetivo de melhor razão entre custo e valor de negócio, nível de preço mais baixo apropriado que ainda atende desempenho e confiabilidade, otimização contínua.
- AWS Whitepaper, Disaster Recovery of Workloads on AWS, "Disaster recovery options in the cloud" — https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html — embasa: escala de estratégias de recuperação (cópia e restauração, núcleo mínimo, espera morna, ativo-ativo) do mais barato ao mais caro, escolha por metas de tempo e perda de dados, cautela com failover automático e falso positivo.
