---
assunto: custo-e-eficiencia
topico: visibilidade-orcamentos-e-anomalias-de-custo
resumo: "Como observar custo continuamente por dono, orçar com alerta antecipado, detectar anomalias apesar do atraso da cobrança, conter gasto descontrolado e conduzir incidentes de custo."
quando_ler: "ao projetar painéis, orçamentos, alertas ou travas de gasto de um sistema que cobra por uso, ou ao responder a um pico inesperado de fatura"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/03-modelagem-e-previsao-de-custo, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/05-alocacao-e-atribuicao-de-custo, custo-e-eficiencia/07-pratica-e-governanca-de-finops, custo-e-eficiencia/09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo, custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade, custo-e-eficiencia/16-desperdicio-de-recursos, observabilidade-e-operacao, resiliencia-e-tolerancia-a-falhas, multi-tenancy]
---
# Visibilidade, orçamentos e anomalias de custo

## Conceitos

**Custo como sinal operacional.** Em sistemas cobrados por uso, cada decisão de código, configuração ou tráfego muda a fatura. Custo deixa de ser relatório mensal de finanças e passa a ser um sinal de operação, como latência ou taxa de erro: medido de forma contínua, atribuído a um dono, comparado a uma expectativa e ligado a uma ação. Um sistema sem esse sinal tem custo desconhecido até a fatura chegar, quando já é tarde para agir.

**Quatro mecanismos complementares.** Cada um responde a uma pergunta diferente e nenhum substitui os outros:

| Mecanismo | Pergunta que responde | Natureza |
|---|---|---|
| Visibilidade (painéis, relatórios) | Quem gasta o quê, e para onde a tendência aponta? | Informativa |
| Orçamento e alerta de limite | O gasto está dentro do que foi planejado? | Comparação com um plano |
| Detecção de anomalia | O gasto se desviou do padrão histórico, mesmo dentro do orçamento? | Comparação com o comportamento normal |
| Contenção (tetos, travas, interruptores) | O que impede o gasto de crescer sem limite? | Preventiva e automática |

**Latência dos dados de cobrança.** Os dados de cobrança oficiais chegam com atraso, tipicamente de horas a mais de um dia, e são consolidados (descontos, créditos, compromissos) depois. Detecção baseada só em cobrança herda esse atraso: um laço descontrolado pode custar valores altos antes de o primeiro alerta existir. A compensação é observar **métricas de uso** (requisições, invocações, bytes, tokens, horas de computação, contagem de instâncias), que a própria aplicação e a plataforma emitem em segundos ou minutos, e convertê-las em custo estimado com a tabela de preços. Cobrança é a fonte de verdade contábil; uso é o sinal rápido.

**Custo estimado versus custo faturado.** A estimativa por uso ignora descontos por compromisso, créditos e arredondamentos, então diverge da fatura. Serve para detectar desvio e reagir; a reconciliação com a fatura fecha a conta depois. Registre a divergência esperada para não gerar falsos alertas.

**Anomalia de custo.** Desvio de gasto ou de uso em relação ao comportamento esperado, considerando sazonalidade (dia da semana, fim de mês, campanhas) e crescimento natural. Anomalia não é sinônimo de problema: lançamentos, migrações e campanhas planejadas também geram desvio. Por outro lado, o sinal de custo também revela incidentes de segurança e de confiabilidade (abuso de credencial, laço de nova tentativa, vazamento de recursos).

**Negação de carteira (denial of wallet).** Ataque ou falha que não derruba o serviço, mas infla a fatura: tráfego ilegítimo ou laço interno acionando recursos que escalam sob demanda e cobram por uso. A disponibilidade parece normal enquanto o gasto explode. Variantes: rajada curta e intensa (pico imediato e visível), fluxo baixo e contínuo que se mistura ao tráfego legítimo (difícil de notar) e encadeamento em que um componente dispara outros em cascata (origem difícil de rastrear).

**Teto de gasto versus teto de escala.** Teto de gasto é limite em moeda, geralmente avaliado sobre dados atrasados. Teto de escala é limite em quantidade (instâncias, concorrência, taxa de requisições, tamanho de fila), aplicado no instante da decisão de escalar. Só o segundo é tempo real; por isso o primeiro sozinho não protege contra explosões rápidas.

## Regras

### Visibilidade

1. **DEVE** atribuir todo custo a um dono (equipe, produto, ambiente) antes de construir painéis. Porque: painel sem dono mostra números que ninguém é responsável por mudar; a atribuição é pré-requisito (ver [05-alocacao-e-atribuicao-de-custo](./05-alocacao-e-atribuicao-de-custo.md)).
2. **DEVE** oferecer a cada papel a visão e a cadência que ele usa para decidir (tabela em Decisões). Porque: o mesmo painel para todos serve mal a todos; engenharia precisa de granularidade e rapidez, finanças de consolidação e fechamento.
3. **DEVE** expor o custo da carga de trabalho no mesmo lugar e com a mesma frequência das demais métricas operacionais (saúde, latência, erros). Porque: custo que mora em outra ferramenta, consultada mensalmente, não influencia decisões de engenharia.
4. **DEVERIA** mostrar custo ao lado de uma métrica de valor (custo por requisição, por tenant, por transação), não só em valor absoluto. Porque: gasto subindo com a receita é saudável; gasto subindo sozinho é problema (ver [04-economia-unitaria](./04-economia-unitaria.md)).
5. **DEVERIA** mostrar nos painéis a idade do dado ("dados completos até <data/hora>") e distinguir dado estimado de dado faturado. Porque: quem lê um dia incompleto como zero conclui erradamente que o gasto caiu.
6. **DEVERIA** incluir tendência e previsão de fim de período junto do realizado. Porque: o realizado parcial de um mês não diz se o mês vai estourar; a projeção diz (ver [03-modelagem-e-previsao-de-custo](./03-modelagem-e-previsao-de-custo.md)).
7. **EVITAR** painéis com dezenas de gráficos sem ação associada. Porque: visibilidade só tem valor quando leva a uma decisão; um painel por papel, com poucas perguntas respondidas, é mais usado que um painel universal.

### Orçamentos e alertas

8. **DEVE** definir orçamento por escopo com dono (conta ou projeto, carga de trabalho, produto), não apenas um orçamento global. Porque: o global só avisa quando algum escopo já estourou há dias e esconde qual foi.
9. **DEVE** configurar alertas sobre valor **previsto** além dos alertas sobre valor **realizado**. Porque: alerta só sobre realizado avisa depois do estouro; alerta sobre previsão avisa quando a trajetória indica estouro, com tempo para agir.
10. **DEVE** usar vários limiares escalonados (por exemplo, 50%, 80%, 100% do realizado e 100% do previsto), cada um com destinatário e resposta definidos. Porque: um limiar único vira ou ruído (se baixo) ou aviso tardio (se alto).
11. **DEVE** enviar alertas a um canal que alguém é obrigado a ler e que escale (chamada de plantão para gravidade alta; fila de tickets para baixa), nunca apenas a um canal de conversa ruidoso. Porque: incidentes reais de fatura passaram horas sem ação porque o aviso se perdeu no ruído.
12. **DEVE** tornar orçamentos recorrentes e revisá-los quando a estrutura organizacional ou de contas mudar. Porque: orçamento com data de término expira em silêncio e orçamento atrelado a escopo que mudou passa a medir a coisa errada sem avisar.
13. **DEVERIA** complementar orçamentos mensais (que ignoram variação diária) com detecção de anomalia em escala diária ou menor. Porque: orçamento mensal só reage quando o acumulado cruza o limite; um pico de um dia dentro de um mês folgado passa despercebido.
14. **DEVERIA** definir orçamentos com base em previsão por direcionadores de uso (volume esperado × custo unitário), não em percentual sobre o mês anterior. Porque: orçamento sem relação com o volume penaliza crescimento saudável e premia estagnação.
15. **DEVERIA** ter dono nomeado para cada alerta, com prazo de resposta e critério de encerramento. Porque: alerta sem dono vira ruído e é silenciado.
16. **EVITAR** alertas com limiar fixo em ambientes de consumo muito variável sem ajuste sazonal. Porque: geram fadiga de alertas e fazem a equipe ignorar o canal justamente quando o alerta é real.

### Detecção de anomalias

17. **DEVE** combinar dois níveis de detecção: um rápido sobre métricas de uso (minutos) e um lento sobre cobrança (horas a dias). Porque: o primeiro compensa o atraso da cobrança, o segundo captura custos que o uso não enxerga (taxas, transferência, serviços sem métrica própria).
18. **DEVE** medir o desvio contra uma linha de base sazonal (mesmo horário ou dia da semana, tendência de crescimento), não contra um valor fixo. Porque: sem sazonalidade, todo pico de segunda-feira é anomalia e todo desvio pequeno em fim de semana passa.
19. **DEVE** definir o escopo de cada monitor (por serviço, por dono, por tenant, por ambiente) e ter pelo menos um monitor cobrindo todo o gasto. Porque: monitores só por escopo deixam lacunas; um monitor global sozinho dilui um desvio local pequeno no total.
20. **DEVE** classificar anomalias por impacto estimado em moeda e por velocidade de crescimento, e atrelar a resposta à gravidade. Porque: uma anomalia pequena que dobra a cada hora é mais urgente que uma grande e estável.
21. **DEVERIA** permitir que equipes declarem eventos planejados (lançamento, migração, teste de carga) que suprimem ou anotam alertas no período. A supressão expira e mantém ativo o limite rígido de contenção; a contenção automática também tem prazo, dono e caminho de volta. Porque: reduz falsos positivos sem abrir brecha, e contenção sem volta vira degradação permanente.
22. **DEVERIA** medir o próprio processo: número de anomalias, impacto total em moeda, tempo para detectar, tempo para resolver, falsos positivos e falsos negativos. Porque: sem essas métricas não se sabe se a detecção está melhorando.
23. **DEVERIA** revisar tendências periodicamente por inspeção humana além da detecção automática. Porque: desvios lentos e graduais (deriva) escapam de modelos calibrados para saltos.
24. **EVITAR** depender de um único detector opaco sem possibilidade de explicar o desvio. Porque: alerta sem causa provável (serviço, região, tipo de uso, dono) obriga investigação do zero.

### Contenção contra gasto descontrolado

25. **DEVE** impor teto de escala (quantidade máxima de instâncias, concorrência, taxa de requisições, tamanho de fila e de lote) em todo componente que escala sob demanda e cobra por uso. O teto é a capacidade do pico planejado, já com a folga pela perda do maior domínio de falha (ver [escalabilidade 23](../escalabilidade-e-performance/23-elasticidade-e-autoscaling.md) e [24](../escalabilidade-e-performance/24-capacity-planning.md)), vezes um fator declarado, por exemplo 1,5; alerte a 80% dele e confirme que o gasto máximo por hora que ele permite é suportável pelo tempo de detecção e resposta. Porque: teto abaixo do pico legítimo troca custo por indisponibilidade, e, sem teto, a escala automática é um cheque em branco assinado por quem controla a entrada.
26. **DEVE** impor limite de duração e de tamanho por operação (timeout, número máximo de tentativas, profundidade máxima de cadeia, tamanho máximo de entrada). Porque: operações ilimitadas são o vetor de laços e de cargas abusivas.
27. **DEVE** limitar tentativas automáticas com recuo exponencial e orçamento de tentativas, e impedir ciclos entre componentes que se acionam mutuamente. Porque: o laço de retentativa ou de gatilho recursivo é a causa mais comum de explosão de custo interna.
28. **DEVE** proteger toda entrada pública que dispara recurso pago com autenticação, limite de taxa por identidade e filtro de tráfego ilegítimo. Porque: sem isso qualquer cliente anônimo converte requisições em fatura (algoritmos em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/) e controles em [seguranca-por-design](../seguranca-por-design/)).
29. **DEVE** definir, para cada componente, o comportamento ao atingir o limite: o que degrada, o que continua e o que é rejeitado (tabela em Decisões). Porque: limite rígido sem plano de degradação derruba produção; limite sem ação não protege.
30. **DEVE** classificar componentes por criticidade (essencial, importante, dispensável) e permitir reduzir ou desligar os dispensáveis de forma automática ou por um comando único. Porque: assim a contenção sacrifica o acessório e preserva o essencial.
31. **DEVERIA** ligar alertas de orçamento a ações automáticas graduais (reduzir escala de ambientes não produtivos, pausar tarefas em lote, desligar recursos de teste) e reservar o desligamento total para ambientes não críticos. Porque: ações automáticas encurtam o tempo de resposta sem arriscar o serviço essencial.
32. **DEVERIA** manter interruptores (feature flags de custo) para recursos caros (processamento pesado, chamadas a serviços pagos por uso, geração por modelos), acionáveis em segundos sem implantação. Porque: parar a sangria precisa ser mais rápido que corrigir a causa.
33. **DEVERIA** isolar ambientes não produtivos, sandboxes e experimentos em contas ou projetos próprios com orçamento e teto baixos. Porque: limita o raio de impacto de erro e permite cortes agressivos sem risco ao produto.
34. **DEVERIA** impor cota de consumo por cliente ou tenant em recursos cobrados por uso (ver [multi-tenancy](../multi-tenancy/)). Porque: um único consumidor abusivo ou com defeito não deve poder consumir o orçamento de todos.
35. **EVITAR** teto monetário rígido como única defesa em produção. Porque: ele age sobre dados atrasados, pode desligar serviço legítimo durante pico real e trata o sintoma; a causa (tráfego ilegítimo, laço) exige prevenção na entrada.
36. **EVITAR** ação de contenção que o próprio sistema desfaz (por exemplo, parar instâncias que a escala automática recria). Porque: a ação precisa atuar sobre o mecanismo que gera o gasto, como o teto da escala ou a permissão de criar recursos.

### Resposta a incidentes de custo

37. **DEVE** tratar anomalia de custo acima de um limiar de impacto como incidente, com dono, severidade, canal e registro, usando o mesmo processo dos demais incidentes (princípios em [observabilidade-e-operacao](../observabilidade-e-operacao/)). Porque: sem processo, cada pico é improvisado e o aprendizado se perde.
38. **DEVE** priorizar estancar o gasto antes de investigar a causa (conter, depois diagnosticar). Porque: cada hora de investigação com o gasto ativo aumenta o dano.
39. **DEVE** conduzir revisão pós-incidente sem culpa com causa raiz, linha do tempo, custo total, tempo até detectar e até conter, e ação corretiva que fecha a lacuna (teto ausente, alerta lento, dono indefinido). Porque: o ganho está em transformar cada incidente em um controle novo.
40. **DEVERIA** manter um roteiro de resposta pronto: quem é acionado, como identificar o escopo (serviço, dono, tenant), como acionar interruptores, como revogar credenciais suspeitas e quem decide comunicar finanças e o fornecedor. Porque: em incidente de custo o tempo é dinheiro e decisões ad hoc são lentas.
41. **DEVERIA** verificar se o desvio é também incidente de segurança (credencial vazada, recurso criado por terceiro, mineração). Porque: custo é frequentemente o primeiro sinal visível de comprometimento.
42. **DEVERIA** consultar o fornecedor sobre ajuste ou crédito em incidentes causados por falha acidental, com evidência e linha do tempo. Porque: há casos em que o fornecedor aceita absorver parte do custo, mas não se deve planejar com isso.
43. **EVITAR** encerrar o incidente ao cessar o pico. Porque: sem ação preventiva, a mesma causa repete.

## Decisões

**Visões por papel**

| Papel | Pergunta principal | Visão | Cadência | Granularidade |
|---|---|---|---|---|
| Engenharia (equipe dona) | O que mudou e por quê? | Custo por componente, por implantação, por tenant, uso e custo estimado lado a lado | Contínua, alerta em minutos a horas; revisão semanal | Hora ou dia, por recurso |
| Plantão/operação | Há gasto fora do padrão agora? | Anomalias abertas, taxa de consumo, tetos próximos | Tempo real | Minutos |
| Produto | Quanto custa servir cada cliente ou funcionalidade? | Custo unitário por transação, cliente, plano, margem | Semanal ou mensal | Por produto e tenant |
| Finanças | O gasto cabe no orçamento e na previsão? | Realizado versus orçado, previsão de fechamento, variação, compromissos | Diária para acompanhamento; mensal para fechamento | Dia e mês, por centro de custo |
| Liderança | Estamos eficientes e dentro do plano? | Poucos indicadores: custo total, custo unitário, variação, anomalias abertas | Mensal ou trimestral | Agregada |

**Qual mecanismo usar**

| Se | Faça | Senão |
|---|---|---|
| O risco é estourar o planejado ao longo do período | Orçamento com alertas sobre realizado e previsto | Se não há plano numérico, comece por detecção de anomalia e construa o orçamento depois |
| O risco é um pico súbito dentro do orçamento | Detecção de anomalia por uso (rápida) mais por cobrança (lenta) | Apenas por cobrança, aceitando o atraso, se o recurso não tem métrica de uso |
| O custo pode crescer sem limite por escala automática | Teto de escala e limite de taxa | Cota por tenant ou por chave de acesso |
| A entrada é pública e dispara recurso pago | Autenticação, limite de taxa por identidade, filtro de tráfego | Fila com limite de tamanho entre a entrada e o recurso caro |
| O ambiente não é produtivo | Orçamento baixo com ação automática de desligamento | Revisão manual agendada |
| Ambiente de produção | Alerta, degradação graduada e interruptor manual; desligamento total só por decisão humana | Teto rígido automático somente se o prejuízo de uma fatura sem limite superar o de parar o serviço |

**Ao atingir o limite (sem derrubar o serviço)**

| Se o limite atingido é | Faça | Senão |
|---|---|---|
| Taxa ou concorrência de um componente | Rejeitar o excedente com resposta explícita de "tente depois", priorizar tráfego essencial | Enfileirar com limite de tamanho e prazo |
| Orçamento de um recurso dispensável (relatórios, processamento em lote, experimentos) | Pausar ou adiar; retomar na renovação do período | Reduzir frequência e tamanho de lote |
| Orçamento de um recurso essencial | Alertar e escalar a decisão a um humano; elevar o limite com aprovação registrada | Degradar qualidade (por exemplo, menos réplicas, cache mais agressivo) preservando a função |
| Cota de um tenant | Limitar apenas esse tenant e notificá-lo | Oferecer elevação de plano |
| Suspeita de abuso | Bloquear a origem e revogar credencial, mantendo o restante | Modo protegido: exigir autenticação para o endpoint afetado |

**Detecção sobre dado atrasado**

| Se | Faça | Senão |
|---|---|---|
| Há métrica de uso confiável do recurso | Converter uso em custo estimado e alertar sobre desvio em minutos | Usar o ritmo de consumo (taxa de crescimento) como proxy |
| O recurso só aparece na cobrança | Anomalia diária sobre a cobrança e teto de escala preventivo | Orçamento com limiar baixo e revisão manual diária |
| O custo faturado diverge do estimado | Calibrar fator de correção periódico e documentar a margem | Tratar a estimativa só como direção, não como valor |

> Nota (posição minoritária): parte dos profissionais defende teto monetário rígido e automático (desligamento ao cruzar o limite) como padrão, comparando a fatura ilimitada a uma conta telefônica sem limite pré-pago. A posição dominante nas fontes consultadas é que isso cria risco de indisponibilidade e age tarde por causa do atraso dos dados; recomenda-se travas de escala e de taxa na entrada, alertas acionáveis e desligamento automático apenas para ambientes não críticos.

> Nota (posição minoritária): há quem sustente que o alerta sobre previsão é pouco confiável nas primeiras semanas de um serviço novo. É verdade: previsão precisa de histórico. Nesse período use orçamento por valor absoluto e tetos de escala.

## Checklist

**Ao planejar**

- [ ] Cada custo tem dono e atribuição definida (equipe, produto, ambiente, tenant).
- [ ] Definidas as visões por papel, cadência e canal de cada uma.
- [ ] Orçamento por escopo, recorrente, com limiares escalonados sobre realizado e previsto.
- [ ] Métricas de uso de cada recurso pago emitidas em tempo quase real e convertidas em custo estimado.
- [ ] Detecção de anomalia em dois níveis (uso rápido, cobrança lenta) com linha de base sazonal.
- [ ] Teto de escala, limite de taxa, limite de duração e orçamento de tentativas em todo componente que escala e cobra por uso.
- [ ] Entradas públicas que disparam recurso pago têm autenticação, limite por identidade e filtro de abuso.
- [ ] Componentes classificados por criticidade e comportamento definido ao atingir cada limite.
- [ ] Interruptores para recursos caros, testados.
- [ ] Ambientes não produtivos e experimentos isolados, com orçamento e ação automática de contenção.
- [ ] Roteiro de resposta a incidente de custo escrito, com responsáveis e plantão.
- [ ] Dado atrasado tratado: painéis indicam idade do dado e distinguem estimado de faturado.

**Ao revisar**

- [ ] Todo alerta tem dono, destinatário que o lê e prazo de resposta.
- [ ] Orçamentos não expiraram e acompanham a estrutura atual de contas e equipes.
- [ ] Existe cobertura global de anomalia além dos monitores por escopo.
- [ ] Taxa de falsos positivos e tempo para detectar e conter são medidos.
- [ ] Nenhum componente escala sem teto, nenhuma operação roda sem limite de tempo e de tentativas.
- [ ] A contenção atua no mecanismo causador (teto da escala, permissão de criar) e não é desfeita automaticamente.
- [ ] Incidentes passados geraram controles novos, verificados.
- [ ] Eventos planejados são declarados e a supressão de alerta expira.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Descobre-se o gasto na fatura mensal | Alertas de previsão, anomalia diária e métricas de uso em quase tempo real |
| Um único orçamento global para toda a organização | Orçamentos por escopo com dono |
| Só há alerta ao atingir 100% do realizado | Limiares escalonados e alerta sobre previsão |
| Alertas de custo vão para um canal de conversa que ninguém monitora | Roteamento com dono, escalonamento e plantão para gravidade alta |
| Alertas demais, equipe os ignora | Linha de base sazonal, deduplicação, gravidade por impacto, revisão de limiares |
| Escala automática sem teto | Teto de escala e limite de concorrência por componente |
| Laço de retentativa ou gatilho cíclico entre componentes | Orçamento de tentativas, recuo exponencial, limite de profundidade de cadeia, detecção de ciclo |
| Endpoint público sem autenticação dispara recurso pago | Autenticação, limite por identidade, filtro de tráfego, fila limitada |
| Teto monetário rígido em produção como única proteção | Tetos de escala e taxa, degradação graduada, desligamento total só em ambientes não críticos |
| Ação de desligar recurso que a escala automática recria | Atuar no teto de escala ou na permissão de criação |
| Detecção apenas sobre cobrança atrasada | Adicionar detecção por uso e custo estimado |
| Painel único para todos os papéis | Visões por papel com perguntas e cadências distintas |
| Painel mostra dia incompleto como queda de custo | Exibir idade do dado e marcar dias parciais |
| Anomalia detectada sem dono nem causa provável | Alerta com escopo, dono e fatores principais; roteiro de investigação |
| Incidente encerrado quando o pico passa | Revisão pós-incidente com ação preventiva verificada |
| Ambientes de teste na mesma conta e orçamento da produção | Contas ou projetos separados com orçamento e teto próprios |
| Orçamento com data final que expira sem aviso | Orçamento recorrente e revisão após mudanças organizacionais |
| Um tenant ou chave de acesso consome sem limite | Cota por tenant e limite por chave |

## Exemplo agnóstico

Esquema neutro de política de orçamento, alerta e contenção para uma carga de trabalho.

```
// Esquema de política (dados, não código de produto)
politica_custo:
  escopo: { carga: "api-relatorios", dono: "equipe-relatorios", ambiente: "producao" }

  orcamento:
    periodo: mensal_recorrente
    valor: 12000
    // "previsto" parte só de dias completos; o realizado parcial do dia corrente fica fora
    alertas:
      - { base: realizado, limiar: 50%,  destino: fila_equipe,        gravidade: baixa }
      - { base: realizado, limiar: 80%,  destino: fila_equipe+lider,  gravidade: media }
      - { base: previsto,  limiar: 100%, destino: plantao,            gravidade: alta  }
      - { base: realizado, limiar: 100%, destino: plantao+financas,   gravidade: alta  }

  anomalia:
    rapida:   # sobre uso, a cada 5 minutos
      metrica: custo_estimado_hora = sum(uso[recurso] * preco[recurso])
      linha_base: max(PISO_BASE, mediana(mesmo_dia_da_semana_e_hora, ultimas_6_semanas) * (1 + tendencia))
                  // sem histórico: valor do modelo de custo, nunca zero
      dispara_se: custo_estimado_hora - linha_base > PISO_DE_IMPACTO
                  E ( custo_estimado_hora > 3 * linha_base POR 3 janelas seguidas
                      OU crescimento_20min > 200% )
      sem_sinal:  uso de qualquer recurso sem amostra por 2 janelas -> alerta { origem: ausencia_de_sinal, gravidade: alta }
                  // ausência de amostra não vale zero; chama humano, não aciona a contenção
    lenta:    # sobre cobrança, a cada ciclo de atualizacao
      avaliar: só dias marcados como completos; reavaliar os últimos N dias a cada ciclo
               // N = atraso máximo de consolidação do fornecedor; um alerta por escopo e dia
      dispara_se: custo_dia > linha_base_sazonal + 3 * desvio  E  impacto > 150
      anotar: servico, regiao, tipo_uso, dono

  contencao:
    tetos_de_escala: { instancias_max: 20, concorrencia_max: 200, fila_max: 50000 }
      // 20 = 9 no pico planejado * 1,5 (perda de uma de três zonas) = 14, * 1,4 de fator declarado
      // gasto máximo por hora = 20 * preço da instância; alerta em 16 (80%)
    pisos: { exportacao: 2 }                // mínimo que a contenção automática respeita
    prazo_da_contencao: 4h
    limites_por_operacao: { timeout_s: 30, tentativas_max: 3, profundidade_cadeia_max: 4 }
    entrada: { autenticacao: obrigatoria, taxa_por_identidade: "100/min", filtro_abuso: ativo }
    criticidade:
      essencial:  [api-leitura]
      importante: [exportacao]            // pode ser reduzida
      dispensavel: [geracao-lote, previa] // pode ser pausada
    interruptores: [geracao-lote.ligado, previa.ligado, chamadas-pagas-terceiros.ligado]

// Ao disparar alerta (pode repetir a cada 5 minutos e chegar em paralelo):
funcao ao_disparar_alerta(alerta):
    inc = obter_ou_abrir_incidente(chave = alerta.escopo + alerta.regra)   // chave única: repetir não abre outro
    registrar_linha_do_tempo(inc, alerta)
    se alerta.gravidade == alta e alerta.origem == anomalia_rapida:
        conter(alerta.escopo)
    notificar_uma_vez(inc, plantao, resumo = alerta.fatores_principais)
    // essencial nunca é desligado automaticamente; decisão humana

// Uma contenção por escopo, compartilhada por todos os incidentes dele
funcao conter(escopo):
    criar_se_nao_existe(contencao[escopo], { estado: aplicando, revisar_em: agora + prazo_da_contencao })
    se contencao[escopo].estado == aplicada: retornar
    // valores absolutos, calculados do configurado e não do atual: repetir dá no mesmo
    definir(interruptores.dispensavel, desligado)
    para cada c em criticidade.importante:
        definir(teto[c], min(configurado[c], max(piso[c], 0.5 * configurado[c])))
    contencao[escopo].estado = aplicada     // caiu antes daqui: o próximo disparo ou a varredura refaz

// Sob a mesma trava por escopo usada em conter():
funcao ao_encerrar_incidente(inc):
    se existe outro incidente aberto de anomalia_rapida no escopo: retornar
    restaurar interruptores e tetos aos valores CONFIGURADOS vigentes
    remover contencao[inc.escopo]

// Varredura periódica, sob a mesma trava por escopo:
para cada contencao:
    se estado == aplicando: conter(escopo)
    se não há incidente aberto que a sustente: restaurar e remover
    se agora > revisar_em: chamar o dono para manter com novo prazo ou restaurar   // não restaura sozinha com o gasto ativo

// Ao atingir teto de escala:
funcao ao_atingir_teto(componente):
    rejeitar_excedente(componente, resposta = "indisponivel_tente_depois")
    emitir_metrica("teto_atingido", componente)   // gera alerta, não silencia
```

Fluxo de resposta: detectar (uso rápido) → classificar por impacto e velocidade → conter uma vez (interruptores e tetos, com piso) → identificar a causa (escopo, dono, tenant, origem do tráfego, mudança recente) → corrigir → restaurar os valores configurados → reconciliar com a cobrança → revisão sem culpa → novo controle.

## Referências

**Livros**

- J.R. Storment e Mike Fuller, *Cloud FinOps*, 2ª ed., capítulos sobre automação do gerenciamento de custo (alertas de anomalia, orçamentos e relatórios por papel) e sobre medição e previsão — (não aberto: citado por conhecimento consolidado; as páginas da editora retornaram acesso negado) — embasa: visibilidade por papel e cadência, alertas e anomalias como prática contínua e colaborativa entre engenharia, finanças e produto. Confirmado pelas fontes abertas de sites/guias abaixo, que implementam a mesma estrutura do framework de que o livro é origem.

**Artigos/papers**

- "A Comprehensive Review of Denial of Wallet Attacks in Serverless Architectures" — https://arxiv.org/html/2508.19284v1 — embasa: definição e variantes de negação de carteira (rajada, contínua inconspícua, encadeada), tabela de contramedidas (limite de taxa, timeouts, tetos de cobrança adaptativos, alertas, detecção de anomalia) e seus trade-offs, inclusive fadiga de alertas.

**Blogs**

- Mikael Almstedt e outros, em InfoQ, "denial of wallet attack cloud" — https://www.infoq.com/news/2025/08/denial-of-wallet-attack-cloud — embasa: teto de escala em todo grupo de escala automática, alertas de gasto encaminhados a pessoas que agem, debate entre teto monetário e disponibilidade, e a posição de que o teto trata o sintoma e a prevenção na entrada trata a causa.
- Vercel, "Mitigating denial of wallet risks with Vercel" — https://vercel.com/blog/mitigating-denial-of-wallet-risks-with-vercel — embasa: monitoramento de uso em tempo real, alertas de orçamento, limite de taxa ajustável sem nova implantação e filtro de tráfego de robôs como defesa de entrada.
- Werner Vogels, *The Frugal Architect* — https://www.thefrugalarchitect.com/ — embasa: Lei IV (sistemas não observados levam a custos desconhecidos) e Lei V (arquiteturas conscientes de custo implementam controles, com componentes em camadas de criticidade que podem ser reduzidos).

**Sites/guias de referência**

- AWS Well-Architected, COST03-BP05 Configure billing and cost management tools — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/cost_monitor_usage_config_tools.html — embasa: painéis por perfil (gestor versus engenharia), orçamentos por conta e por carga de trabalho, alertas sobre realizado e previsto, detecção de anomalia por conta/serviço/categoria, relatórios, tendências e previsões.
- AWS Well-Architected, COST01-BP05 Report and notify on cost optimization — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/cost_cloud_financial_management_usage_report.html — embasa: períodos de orçamento (diário a anual), ações automáticas ou com aprovação ao exceder, ciclo regular de revisão com engenharia, finanças e decisores.
- AWS Budgets, Best practices — https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-best-practices.html — embasa: atraso de atualização dos dados de cobrança (ao menos diário), alertas únicos sobre realizado versus alertas repetíveis sobre previsão, necessidade de histórico (cerca de 5 semanas) para previsão, orçamentos recorrentes, revisão após mudança organizacional, e a armadilha de parar instâncias recriadas pela escala automática.
- AWS Cost Anomaly Detection, guia do usuário — https://docs.aws.amazon.com/cost-management/latest/userguide/manage-ad.html — embasa: detecção por modelo que considera sazonalidade e crescimento, causa raiz por dimensão, execução poucas vezes ao dia e atraso de até 24 horas, histórico mínimo para novos serviços.
- Microsoft Learn, FinOps Framework: Anomaly management — https://learn.microsoft.com/en-us/cloud-computing/finops/framework/understand/anomalies — embasa: definição de gestão de anomalias, começar por alertas proativos, orçamentos com alerta sobre realizado e previsto, revisão periódica, KPIs do processo (número, impacto, tempo de resposta, falsos positivos e negativos), fluxos de resposta documentados.
- Microsoft Threat Matrix for Cloud Web Applications, Denial of wallet — https://microsoft.github.io/Threat-Matrix-for-Cloud-Web-Applications/techniques/Denial%20of%20wallet/ — embasa: mitigações de limite de taxa, guardas de custo com alertas e desligamento opcional, cotas de recurso e limites de concorrência.
