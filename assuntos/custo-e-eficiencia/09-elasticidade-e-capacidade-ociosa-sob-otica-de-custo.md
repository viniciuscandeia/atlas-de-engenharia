---
assunto: custo-e-eficiencia
topico: elasticidade-e-capacidade-ociosa-sob-otica-de-custo
resumo: "Como fazer o gasto acompanhar a demanda: custo da capacidade ociosa, escala até zero, desligamento programado, ambientes efêmeros, mistura de base comprometida com pico elástico e custo da reserva para contingência."
quando_ler: "ao dimensionar capacidade de carga com pico e vale, ao decidir escalar até zero, ao desenhar ambientes de desenvolvimento/teste/homologação ou ao precificar capacidade de reserva para recuperação de desastre"
relacionados: [custo-e-eficiencia/02-modelos-de-cobranca-e-compromisso-de-capacidade, custo-e-eficiencia/03-modelagem-e-previsao-de-custo, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/08-dimensionamento-orientado-a-custo, custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade, custo-e-eficiencia/14-economia-de-modelos-de-execucao-e-servicos-gerenciados, custo-e-eficiencia/16-desperdicio-de-recursos, escalabilidade-e-performance, resiliencia-e-tolerancia-a-falhas, entrega-continua]
---
# Elasticidade e capacidade ociosa sob a ótica de custo

Este tópico trata da **decisão financeira** de alinhar capacidade à demanda. O mecanismo de escalonamento automático (métricas, políticas, cooldown) pertence a [escalabilidade-e-performance](../escalabilidade-e-performance/). Estratégias de recuperação de desastre e multi-região estão em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/). Ambientes e paridade como técnica estão em [arquitetura-e-estilos](../arquitetura-e-estilos/) e [entrega-continua](../entrega-continua/). O pipeline de entrega está em [entrega-continua](../entrega-continua/). Aqui só entram os números: quanto custa o ocioso, quando elasticidade se paga e onde ela deixa de compensar.

## Conceitos

**Capacidade ociosa.** Diferença entre a capacidade paga e a capacidade **necessária** em cada instante. Necessária é a demanda dividida pela ocupação-alvo com a frota íntegra, que já desconta a perda do maior domínio de falha (ver [08](./08-dimensionamento-orientado-a-custo.md)). A folga dentro da necessária é deliberada; o que passa dela é ocioso. Quando a cobrança é por capacidade reservada (ligada, alocada, comprometida), o ocioso é cobrado integralmente. O custo do ocioso é a área entre a curva de capacidade provisionada e a de capacidade necessária.

**Razão pico/média (P/A).** P é a demanda máxima no período de planejamento; A, a média. Quem provisiona para o pico paga `P × T` unidades de capacidade-tempo, mas só usa `A × T`. A utilização média máxima possível é `A/P`. Cargas de serviço costumam ter P/A entre 2 e 10, o que explica utilização média de servidores na faixa de 5% a 20% quando não há elasticidade.

**Exemplo de ordem de grandeza.** Capacidade necessária com pico de 500 unidades ao meio-dia, vale de 100 à meia-noite e média de 300. Capacidade fixa no pico: 500 × 24 = 12.000 unidade-hora. Uso real: 300 × 24 = 7.200. Pago a mais: fator 1,67 (cerca de 40% do gasto é ocioso). Elasticidade perfeita zeraria esse ocioso; a elasticidade real recupera uma fração dele.

**Elasticidade com custo.** Capacidade que se adiciona e remove em granularidade fina e com latência baixa em relação ao ciclo da demanda. Só gera economia se a cobrança acompanhar o uso (por tempo ligado, por requisição, por unidade alocada) e se o tempo de aquecimento e o piso mínimo cobrado forem pequenos frente ao tamanho do vale.

**Prêmio de utilidade (U).** Razão entre o preço unitário da capacidade sob demanda e o da capacidade comprometida ou própria. Se a hora sob demanda custa 1,5 vez a hora comprometida, U = 1,5.

**Regra de equilíbrio pico/média.** Capacidade sob demanda vence capacidade fixa dimensionada no pico quando `P/A > U`. Com preço linear por uso, o custo elástico depende da média, não do pico. Se a demanda é plana (`P/A ≤ U`), capacidade fixa custa menos.

**Faixas de demanda e mistura ótima.** Cada faixa de demanda (a parcela entre dois níveis) é necessária durante uma fração `f` do período. Com `U` do compromisso, a faixa deve ser coberta por capacidade comprometida se `f > 1/U` e por capacidade elástica se `f < 1/U`; capacidade própria tem outro `U` e outro limite (ver [02](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md)). Em termos de desconto de compromisso `d` (compromisso custa `1 − d` do preço sob demanda), a faixa vai para a base comprometida quando `f > 1 − d`. A mistura ótima é: base chata comprometida, corpo variável sob demanda, picos raros e tolerantes a interrupção em capacidade barata e preemptível.

**Escala até zero.** Capacidade cai a nenhuma unidade cobrada quando não há demanda. Troca custo fixo por custo por evento, e traz três custos ocultos: latência de partida a frio na primeira requisição, perda de estado em memória (e custo de reconstruí-lo ou externalizá-lo) e complexidade operacional (provisionar, aquecer, depurar).

**Desligamento programado.** Parar recursos por calendário (noites, fins de semana, feriados) quando o padrão de uso é previsível. Não depende de métrica; depende de ninguém precisar do recurso naquele horário.

**Ambiente efêmero.** Ambiente criado sob demanda a partir de definição declarativa, usado e destruído (por mudança, por teste, por demonstração). Custo proporcional às horas de uso, não ao número de ambientes possíveis.

**Capacidade de reserva para contingência.** Capacidade mantida para assumir a carga em falha. Quanto mais pronta, mais cara: reserva fria (só dados e definições), reserva mínima parcialmente ligada, reserva morna (reduzida mas funcional) e reserva quente (réplica plena, possivelmente ativa). O ocioso aqui é deliberado: é o prêmio de um seguro.

**Limites econômicos da elasticidade.** (a) Tempo de aquecimento obriga a manter folga; (b) granularidade e piso mínimo de cobrança comem o ganho em vales curtos; (c) estado transforma "desligar" em "migrar, replicar e reidratar"; (d) previsibilidade: o gasto passa a variar com a demanda e com erros de configuração, e orçamento anual fixo fica mais difícil.

## Regras

1. **DEVE** medir a curva de demanda (por hora, por dia da semana, por sazonalidade) e calcular P/A, utilização média e custo do ocioso antes de decidir qualquer mecanismo elástico. Porque: sem a curva não há como saber se `P/A > U` nem quanto do gasto é ocioso.
2. **DEVE** tratar o custo do ocioso como métrica explícita: `ocioso = (capacidade paga − capacidade necessária) × preço`, por carga e por ambiente, com a folga deliberada reportada à parte. Porque: o que não é medido persiste como hábito, e somar a folga ao ocioso convida a cortar a reserva de falha.
3. **DEVE** desligar por calendário os ambientes não produtivos fora do horário de uso, salvo exceção registrada com dono e justificativa. Porque: uma semana tem 168 horas e um ambiente usado 50 horas por semana ocioso paga cerca de 70% de compute sem benefício.
4. **DEVE** separar o que é computação (desligável) do que é armazenamento e rede (cobrado mesmo desligado) ao estimar a economia de qualquer desligamento. Porque: a economia real é `fração_compute × (1 − horas_ligadas/168)`, não o gasto total do ambiente.
5. **DEVE** criar ambientes de teste e de revisão por demanda a partir de definição declarativa, com prazo de vida (expiração) obrigatório e destruição automática. Porque: ambiente sem dono nem prazo vira ocioso permanente.
6. **DEVE** cobrir a base estável da demanda com capacidade comprometida e o restante com capacidade elástica, decidindo faixa a faixa pela regra `f > 1/U`. Porque: comprometer o pico paga ocioso; deixar a base sob demanda paga o prêmio sem necessidade.
7. **DEVE** comprometer apenas o que já se observou estável por tempo suficiente (e que sobrevive a otimizações planejadas), e dimensionar o compromisso abaixo da base medida. Porque: compromisso sobre capacidade que depois é reduzida vira ocioso pré-pago.
8. **DEVE** incluir na conta de escala até zero: custo de partida a frio (latência e capacidade extra durante o aquecimento), custo de reidratar estado e piso mínimo de cobrança. Porque: o ganho aparente do vale pode ser menor que o custo oculto.
9. **DEVE** exigir que cada capacidade de reserva para contingência tenha custo declarado, objetivo de tempo e de perda de dados associados e dono de negócio, e que diga de onde vem a capacidade na ativação e se ela é garantida. Se a meta depende dela, o custo da opção inclui a reserva explícita de capacidade no destino, ou a parcela mantida ligada, e a ativação é testada em escala de produção. Porque: reserva é seguro; e, numa falha regional, todos os afetados pedem capacidade sob demanda ao mesmo tempo.
10. **DEVERIA** deslocar demanda tolerante a atraso (lotes, relatórios, reprocessamentos) para janelas de vale, por fila, limitação de taxa ou agendamento. Porque: achatar o pico reduz P/A e, portanto, a capacidade que precisa ser paga.
11. **DEVERIA** classificar componentes por criticidade (essencial, importante e reduzível, dispensável) e permitir reduzir capacidade dos dois últimos grupos em pico de custo ou escassez. Porque: controles granulares permitem trocar custo por experiência sem derrubar o essencial.
12. **DEVERIA** manter ambientes não produtivos com o mesmo tipo de arquitetura e serviços da produção, mas em escala, retenção de dados e logs menores. Porque: paridade de comportamento evita defeitos que só surgem em produção; paridade de tamanho raramente é necessária.
13. **DEVERIA** limitar o teto de escala em ambientes não produtivos (por exemplo, 3 instâncias contra 10 em produção). Porque: automação sem teto transforma um erro de teste em conta de produção.
14. **DEVERIA** usar emuladores ou respostas simuladas para dependências muito caras (aceleradores, serviços licenciados) onde o comportamento exato não é o objeto do teste. Porque: o custo desses componentes domina o ambiente; a simulação preserva o fluxo.
15. **DEVERIA** consolidar ambientes que não competem pelo mesmo uso (por exemplo, aceitação e qualidade) quando um fica ocioso enquanto o outro trabalha. Porque: reduz o número de ambientes ligados.
16. **DEVERIA** preferir capacidade preemptível (barata, interrompível) para cargas tolerantes a falha e reinício (lotes, build, teste), com checkpoint. Porque: o desconto é grande e o custo da interrupção é baixo nessas cargas.
17. **DEVERIA** decidir a opção de reserva para contingência entre fria e quente, evitando o meio-termo, salvo se as metas exigirem. Porque: a reserva morna costuma ser a menos eficiente em custo, pois paga capacidade ligada sem entregar recuperação instantânea.
18. **EVITAR** escalar até zero em serviços sensíveis a latência de primeira requisição, com inicialização longa ou com estado quente em memória, sem mitigação medida (instâncias mínimas aquecidas, aquecimento preditivo). Porque: a partida a frio vira a experiência do usuário.
19. **EVITAR** provisionar para o pico absoluto raro quando a perda por não atender o pico é menor que o custo de mantê-lo. Porque: o ótimo econômico nem sempre é atender 100% do pico; a decisão deve vir do custo da falta (receita perdida, atrito), que é mais difícil de medir mas existe.
20. **EVITAR** desligar recursos sem estado ou dados sensíveis mapeados (discos efêmeros, caches, filas locais, sessões). Porque: desligamento programado que perde estado gera retrabalho e incidentes que anulam a economia.
21. **EVITAR** ambientes individuais por pessoa sem expiração quando o número de pessoas cresce. Porque: o custo cresce linearmente com a equipe; um ambiente compartilhado ou efêmero por mudança escala melhor.
22. **EVITAR** tratar elasticidade como gratuita. Porque: ela traz custo de engenharia, de teste de carga, de observabilidade e risco de gasto sem teto; a economia precisa superar esses custos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| `P/A > U` (demanda variável frente ao prêmio) | Provisione base comprometida e cubra o resto com capacidade elástica | Capacidade fixa dimensionada com folga costuma custar menos; evite complexidade elástica |
| A faixa de demanda é usada em fração `f > 1/U` do tempo | Comprometa essa faixa | Cubra sob demanda, ou preemptível se tolerar interrupção |
| Vale longo e previsível (noites, fins de semana) em carga sem usuário externo | Desligamento programado | Escalonamento reativo; mantenha o mínimo de disponibilidade |
| Carga ociosa em longos períodos e tolerante a partida a frio | Escala até zero | Mantenha mínimo de uma instância aquecida e compare o custo mensal do mínimo com o da partida a frio |
| Tráfego intermitente e baixo (ocioso > ~70% do tempo) em modelo cobrado por evento | Modelo por evento com escala até zero tende a vencer | Se o uso é contínuo e alto, capacidade dedicada e compromissada costuma ser mais barata (o preço unitário por evento é maior) |
| Ambiente não produtivo é usado só em horário comercial | Agendar parada e partida, preservar dados em armazenamento persistente | Se há testes noturnos, agende só nas janelas livres, ou use ambiente efêmero |
| Revisão de mudança precisa de ambiente completo | Ambiente efêmero com expiração | Ambiente compartilhado de integração, se o custo de subir for maior que o ganho |
| Demanda tolerante a atraso pode ser adiada | Fila e janela de vale; capacidade preemptível | Capacidade elástica para o pico, com teto de custo |
| Contingência exige recuperação em minutos e perda quase zero | Reserva quente | Reserva fria com dados replicados e definição declarativa de infraestrutura, aceitando horas de recuperação e o risco de faltar capacidade no destino |
| Meta de recuperação intermediária | Reserva mínima: dados replicados, computação mínima ligada, escala na ativação com capacidade garantida no destino | Reserva fria se a meta relaxar; quente se apertar |
| Compromisso de longo prazo é oferecido com desconto d | Comprometa a base medida × (1 − margem de segurança); revise a cada trimestre | Mantenha sob demanda enquanto a base não estiver estável |
| Vale curto frente ao piso mínimo de cobrança ou ao tempo de aquecimento | Não desligue; mantenha capacidade | Compare: `ganho = vale × preço_hora − (aquecimento + piso)` |

> Nota (posição minoritária): parte da literatura de nuvem pública defende que o prêmio de utilidade sob demanda é compensado por margens de escala do provedor, de modo que pagar por uso é quase sempre mais barato que ter capacidade própria. A posição dominante em gestão financeira de nuvem, adotada aqui, é a de que o resultado depende de `P/A` frente a `U`: cargas planas e previsíveis custam menos com compromisso (ou capacidade própria). Outra divergência: parte dos autores trata modelos cobrados por evento como mais caros por unidade de computação (cerca de 7,5 vezes por minuto frente a uma instância pequena equivalente) e conclui que "serverless é mais caro"; a posição dos autores do estudo é que o preço por evento embute administração, redundância e escalonamento, e que a comparação correta é com a carga completa, incluindo ociosidade. Adotamos a comparação por custo total da carga, com a ressalva de que o custo imprevisível do pagamento por uso é um risco real de orçamento.

## Checklist

**Ao planejar**

- [ ] Curva de demanda por hora e por dia medida; P, A e P/A calculados.
- [ ] Custo do ocioso calculado em moeda e em porcentagem do gasto da carga.
- [ ] Prêmio U conhecido (preço sob demanda ÷ preço comprometido) e regra de faixas aplicada para definir base comprometida e corpo elástico.
- [ ] Demanda classificada: crítica em tempo real, tolerante a atraso, em lote.
- [ ] Deslocamento de demanda (fila, janela de vale) avaliado antes de comprar mais capacidade.
- [ ] Para escala até zero: latência aceitável de partida a frio, custo de reidratar estado, piso mínimo de cobrança e tempo de aquecimento levantados.
- [ ] Para cada ambiente não produtivo: horário de uso, dono, expiração, escala, retenção e nível de paridade definidos.
- [ ] Para contingência: objetivo de tempo e de perda de dados por sistema, custo de cada opção de reserva (fria, mínima, morna, quente) e decisão registrada.
- [ ] Teto de escala e de gasto definido por ambiente.
- [ ] Custo de engenharia e de operação da elasticidade estimado e abatido da economia.

**Ao revisar**

- [ ] Utilização média por carga e por ambiente versus meta; ocioso reportado por dono.
- [ ] Ambientes não produtivos estão desligados fora do horário (verificar por gasto noturno e de fim de semana, não por intenção).
- [ ] Nenhum ambiente efêmero sobrevive além da expiração; há alerta para recursos órfãos (discos, balanceadores, endereços, snapshots).
- [ ] Cobertura e utilização dos compromissos acompanhadas; compromisso não excede a base estável.
- [ ] Partidas a frio medidas em produção; latência no percentil alto dentro da meta.
- [ ] Economia declarada por desligamento ou escala foi confirmada na fatura (compute caiu; armazenamento e rede foram considerados).
- [ ] Reserva de contingência testada; custo da reserva comparado ao custo da indisponibilidade esperada.
- [ ] Teto de escala em ambientes não produtivos intacto; nenhuma automação sem limite.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Gasto de compute plano nas 24 horas e nos 7 dias, com uso real concentrado em horário comercial | Programar parada e partida; se a carga for externa, escalar para um mínimo mensurado |
| Ambientes de teste e homologação com capacidade igual à de produção, ligados o tempo todo | Reduzir escala, limitar tiers, parar fora do horário, retenção curta; manter só a paridade de arquitetura |
| Ambientes por pessoa ou por ramificação que nunca são removidos | Expiração obrigatória, destruição automática, etiqueta de dono e varredura periódica |
| Compromisso comprado sobre o pico ou sobre capacidade que será reduzida | Recalcular a base estável; vender/transferir o excesso se possível; comprometer só a faixa com `f > 1/U` |
| Escala até zero em serviço com inicialização de dezenas de segundos e cliente interativo | Manter instâncias mínimas aquecidas, aquecimento preditivo ou deslocar a carga para modelo sempre ligado |
| Desligamento programado que perde estado (sessões, cache quente, dados em disco efêmero) | Externalizar estado para armazenamento persistente antes de programar a parada |
| Economia de desligamento calculada sobre o gasto total do ambiente | Separar compute de armazenamento e rede; estimar só a fração desligável |
| Reserva "morna" mantida por inércia, sem objetivo de recuperação documentado | Decidir entre fria e quente com base nos objetivos; justificar o meio-termo ou eliminá-lo |
| Reserva quente em duas regiões para sistema interno de baixa criticidade | Reclassificar a criticidade; trocar por reserva fria com cópia de dados |
| Autoscaling sem teto em ambiente não produtivo | Teto explícito e alerta de gasto |
| Meta de utilização de 100% do provisionado | Aceitar folga por teoria de filas: perto de 100% a latência explode; capacidade útil costuma ser 60% a 80% |
| Cargas em lote rodando no pico de produção e forçando capacidade extra | Mover para vale, usar capacidade preemptível e fila |
| Compra de compromisso baseada em desconto, sem olhar a utilização | Medir utilização antes e depois; tratar compromisso como dívida de capacidade |
| Otimização de elasticidade que consome mais engenharia que a economia gerada | Calcular o retorno; priorizar os maiores ociosos (ver tópico 11) |

## Exemplo agnóstico

Cálculo de custo do ocioso, ponto de equilíbrio e mistura de faixas, em pseudocódigo.

```
# Entrada: série horária de capacidade NECESSÁRIA D[h], h = 0..T-1
#   D[h] = demanda[h] / ocupacao_alvo_com_frota_integra     # ex.: 70% em três zonas -> 0,47 (ver 08)
#   usar a demanda bruta subestima todas as opções em 1/ocupação-alvo
# Preços: p_od (sob demanda por unidade-hora), p_com (comprometida por unidade-hora)

P = max(D); A = mean(D); T = len(D)
U = p_od / p_com                 # U do compromisso = 1/(1 - desconto); o de posse é outro

custo_fixo_no_pico   = P * T * p_com            # capacidade comprometida no pico
custo_elastico_puro  = A * T * p_od             # tudo sob demanda, sem piso
ocioso_fixo          = (P - A) * T * p_com      # parte paga e não usada na opção fixa

# Regra de equilíbrio
se P/A > U: elástico_puro_vence
senão:      fixo_no_pico_vence

# Mistura ótima por faixas
ordenar níveis de demanda de 1..P
para cada nível n:
    f[n] = fração de horas em que D[h] >= n       # quanto tempo esse nível é necessário
    se f[n] > 1/U:  base_comprometida += 1
    senão:          corpo_elastico += 1

custo_misto = base_comprometida * T * p_com
            + soma_sobre_h( max(0, D[h] - base_comprometida) ) * p_od

# Desligamento programado (ambiente não produtivo)
horas_ligadas = 50           # por semana
fracao_compute = 0.8         # do gasto do ambiente
economia = fracao_compute * (1 - horas_ligadas / 168)   # ~56% do gasto total

# Escala até zero: vale a pena se
economia_ociosa = horas_vale * p_hora_minimo
custo_oculto    = n_partidas_frio * (custo_aquecimento + custo_latencia) + custo_reidratar_estado
escala_a_zero_compensa = economia_ociosa > custo_oculto

# Reserva para contingência: custo mensal por opção
# garantia = reserva explícita de capacidade no destino, se a meta de tempo depender dela (senão 0)
custo_fria   = armazenamento_de_copias + manutenção_de_definicao_e_testes + garantia
custo_minima = custo_fria + capacidade_minima_ligada     # garantia cobre só o que falta ligar
custo_morna  = custo_fria + k * capacidade_producao      # 0 < k < 1; idem
custo_quente = capacidade_producao + replicação_continua
# Escolher a mais barata que atenda a meta de tempo e de perda de dados;
# comparar com (probabilidade_de_evento × custo_da_indisponibilidade).
```

## Referências

**Livros**

- Joe Weinman, *Cloudonomics: The Business Value of Cloud Computing* (não aberto: citado por conhecimento consolidado), capítulos sobre custo da nuvem frente à capacidade dedicada (regra pico/média e mistura ótima) — a regra é confirmada na fonte aberta do próprio autor (artigo abaixo) — embasa: prêmio de utilidade U, regra `P/A > U` e regra de faixas `f > 1/U`.
- J.R. Storment e Mike Fuller, *Cloud FinOps* (não aberto: página da editora retornou acesso negado; citado por conhecimento consolidado), capítulos sobre otimização de taxa e de uso — a prática de parar e dimensionar por uso é confirmada nas fontes abertas de guias de referência abaixo — embasa: papel de desligamento e compromisso como alavancas distintas.
- Luiz André Barroso, Jimmy Clidaras e Urs Hölzle, *The Datacenter as a Computer*, 2ª ed. — https://research.google/pubs/the-datacenter-as-a-computer-an-introduction-to-the-design-of-warehouse-scale-machines-second-edition/ — embasa: tratamento do centro de dados como unidade com estrutura de custo e utilização (apenas a página de resumo foi aberta; o texto completo não foi lido).

**Artigos/papers**

- Joe Weinman, "Cloudonomics: A Rigorous Approach to Cloud Benefit Quantification" (CSIAC) — https://csiac.dtic.mil/articles/cloudonomics-a-rigorous-approach-to-cloud-benefit-quantification/2 — embasa: `U`, `P/A`, regra `(P/A) > U`, regra de faixas `f` versus `1/U`, ocioso da capacidade dimensionada no pico.
- Armbrust et al., "Above the Clouds: A Berkeley View of Cloud Computing", 2009 — https://www2.eecs.berkeley.edu/Pubs/TechRpts/2009/EECS-2009-28.pdf — embasa: exemplo de 500/100/300 (fator 1,7), utilização real de 5% a 20%, pico de 2 a 10 vezes a média, capacidade útil de 60% a 80%, custo da subprovisão.
- Jonas et al., "Cloud Programming Simplified: A Berkeley View on Serverless Computing", 2019 — https://www2.eecs.berkeley.edu/Pubs/TechRpts/2019/EECS-2019-3.pdf — embasa: escala até zero e cobrança fina, partida a frio, limites de estado, falácia do preço por minuto, imprevisibilidade de custo.

**Blogs**

- Werner Vogels, "The Frugal Architect" (as sete leis) — https://thefrugalarchitect.com/laws/ — embasa: alinhar custo ao negócio, controles granulares por criticidade (camadas essencial, reduzível e dispensável), otimização incremental.

**Sites/guias de referência**

- AWS Well-Architected Framework, Cost Optimization Pillar, "Manage demand and supply resources" — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/manage-demand-and-supply-resources.html — embasa: achatar demanda por buffer, limitação e fila; equilíbrio entre oferta justo a tempo e folga para falha e tempo de provisionamento.
- AWS Well-Architected Framework, "COST09-BP03 Supply resources dynamically" — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/cost_manage_demand_resources_dynamic.html — embasa: oferta por demanda versus por tempo, escalonamento agendado e preditivo, ambientes de desenvolvimento e teste criados e destruídos por horário.
- Azure Well-Architected Framework, "Architecture strategies for optimizing environment costs" — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/optimize-environment-costs — embasa: governança de ambientes pré-produção, desligar fora do horário, ambientes efêmeros, tetos de escala, emulação de dependências caras, opções fria/morna/quente de reserva e seus trade-offs.
