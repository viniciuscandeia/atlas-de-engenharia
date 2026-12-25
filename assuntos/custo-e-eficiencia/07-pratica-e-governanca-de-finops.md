---
assunto: custo-e-eficiencia
topico: pratica-e-governanca-de-finops
resumo: "Modelo operacional que faz do custo uma responsabilidade compartilhada entre engenharia, produto e finanças: princípios, fases, papéis, cadência, metas, custo nas decisões, salvaguardas automatizadas e sinais de cultura disfuncional."
quando_ler: "ao definir quem responde pelo custo de um sistema, ao instituir revisões, metas ou políticas de custo, ou ao incluir verificação de custo no fluxo de entrega"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/05-alocacao-e-atribuicao-de-custo, custo-e-eficiencia/06-visibilidade-orcamentos-e-anomalias-de-custo, custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade, custo-e-eficiencia/11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo, decisoes-e-documentacao, sociotecnico, entrega-continua]
---
# Prática e governança de gestão financeira de nuvem

## Conceitos

**Gestão financeira de nuvem** (prática conhecida como FinOps) é o modelo operacional que trata custo de infraestrutura variável como responsabilidade compartilhada. O gasto deixa de ser fatura mensal que finanças paga e passa a ser resultado de decisões de engenharia tomadas todo dia (tamanho de recurso, retenção de dados, padrão de chamada). O escopo da prática é declarado (nuvem pública, data center, SaaS e licenças, e o que mais o time gerencia); as mesmas regras de dono, alocação e cadência valem para cada escopo. A prática existe porque o custo em nuvem é variável, granular e gerado por quem escreve e opera código, enquanto orçamento, previsão e contrato ficam com quem não vê o código. Sem processo que ligue os dois lados, ou engenharia ignora custo, ou finanças tenta controlar por corte linear e prejudica entrega.

**Princípios** (posição dominante, consolidada pela comunidade da prática):

1. Times colaboram: engenharia, produto, finanças e compras trabalham sobre os mesmos dados.
2. Valor de negócio orienta decisões de tecnologia: custo é pesado contra qualidade, velocidade e capacidade, não minimizado isoladamente.
3. Todos assumem responsabilidade pelo próprio uso: decisão de uso e otimização é descentralizada, e custo entra ao lado de disponibilidade e desempenho.
4. Dados de custo são acessíveis, oportunos e precisos: chegam rápido a quem decide.
5. A prática é habilitada centralmente: padrões, automação, negociação de tarifas e comunicação ficam num time pequeno.
6. Aproveita-se o modelo de custo variável: ajustes pequenos e contínuos em vez de grandes revisões raras.

**Fases do ciclo** (iterativas, descrevem tipos de atividade, não portões sequenciais; cada time itera no seu ritmo):

- **Informar**: visibilidade e responsabilização por alocação, comparação, orçamento e previsão.
- **Otimizar**: reduzir desperdício e melhorar eficiência (uso e tarifa).
- **Operar**: definir e acompanhar indicadores e políticas de governança que alinham nuvem e negócio.

**Maturidade (engatinhar, andar, correr)** aplica-se por capacidade, não ao time inteiro. Alvo certo é o nível adequado ao tamanho e ao risco de cada capacidade; "correr" em tudo não é objetivo. A avaliação por capacidade considera conhecimento, processo, métricas de sucesso, alinhamento organizacional e automação, e é revista a cada 3 a 6 meses.

**Papéis (personas)**:

| Papel | Responsabilidade central |
|---|---|
| Liderança | Patrocínio executivo, prioridade e escalonamento |
| Finanças | Orçamento, previsão, relatório |
| Compras | Contratos, compromissos de capacidade, fornecedores |
| Produto / dono de negócio | Valor, priorização, ligação custo × receita |
| Engenharia | Entregar serviço eficiente; dono do uso e das otimizações de uso |
| Time de habilitação central | Educar, padronizar, automatizar, operar tarifa e compromissos |
| Aliados (sustentabilidade, gestão de ativos, gestão de serviços, segurança) | Interseção com outras disciplinas |

**Modelos de organização do time de habilitação**: centralizado (governança e padrões), descentralizado (influencia times a otimizar) ou híbrido. Adoção costuma crescer de um grupo virtual (uma ou duas pessoas parte do tempo) para praticante dedicado e, em escala, time com analistas e engenheiros de dados. Otimização de **uso** fica com engenharia; otimização de **tarifa** (compromissos, negociação) fica, em geral, com o time central, porque exige visão agregada.

Este tópico cobre o **como se opera**. Visibilidade e anomalias estão em [06](./06-visibilidade-orcamentos-e-anomalias-de-custo.md), alocação em [05](./05-alocacao-e-atribuicao-de-custo.md), métricas unitárias em [04](./04-economia-unitaria.md), priorização de iniciativas em [11](./11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md). Governança de arquitetura e registros de decisão estão em [decisoes-e-documentacao](../decisoes-e-documentacao/), topologia de times em [sociotecnico](../sociotecnico/) e o pipeline como mecanismo em [entrega-continua](../entrega-continua/).

## Regras

1. **DEVE** haver um dono nomeado do custo de cada sistema (time de engenharia), com o gasto atribuído a ele por alocação. Porque: sem dono, o custo vira problema de todos e de ninguém; decisão de uso só melhora onde quem decide vê a conta ([05](./05-alocacao-e-atribuicao-de-custo.md)).
2. **DEVE** existir uma função central de habilitação, com patrocínio executivo explícito, formada por finanças, tecnologia e negócio. Porque: sem patrocínio, a orientação é ignorada e oportunidades de economia não são priorizadas; sem função central, cada time reinventa padrões e ninguém negocia tarifa.
3. **DEVE** separar responsabilidades: engenharia responde por uso; time central por tarifa, padrões e ferramental; finanças por orçamento e previsão; produto por valor. Porque: responsabilidade difusa impede cobrança e deixa lacunas (por exemplo, compromisso de capacidade sem dono).
4. **DEVE** instituir cadência regular de revisão (finanças, tecnologia e negócio juntos): estado geral, programas em curso, métricas financeiras e de otimização, depois detalhe das cargas principais. Porque: sem ritmo, a prática vira esforço pontual de corte.
5. **DEVE** interpretar variação de custo contra resultado de negócio antes de julgar. Porque: aumento de 20% com aumento proporcional de clientes é investimento, não desvio; só o custo por unidade de valor ([04](./04-economia-unitaria.md)) separa os dois.
6. **DEVE** incluir verificação de custo nos processos existentes que criam, alteram ou encerram recursos (mudança, incidente, onboarding, treinamento): pré-checagem do impacto esperado e pós-checagem de que o efeito ocorreu. Porque: reaproveitar processo preserva agilidade; criar processo paralelo gera burocracia e evasão.
7. **DEVE** tratar anomalia e estouro de custo pelo mesmo fluxo de incidente de produção (causa raiz, correção, aprendizado sem culpa). Porque: custo inesperado é defeito operacional e precisa de dono e prazo ([06](./06-visibilidade-orcamentos-e-anomalias-de-custo.md)).
8. **DEVE** estimar custo de mudanças relevantes na fase de projeto, usando o modelo de custo da carga como linha de base. Porque: custo é requisito não funcional ([01](./01-fundamentos-de-custo-como-requisito-de-arquitetura.md)); descobrir depois da implantação é a forma mais cara de corrigir ([03](./03-modelagem-e-previsao-de-custo.md)).
9. **DEVE** automatizar salvaguardas preventivas (metadados obrigatórios, tipos e tamanhos permitidos, limites de quantidade e duração, regiões permitidas, expiração de dados, encerramento de ambientes ociosos, orçamentos com alerta e previsão). Porque: política manual não escala e chega depois do gasto.
10. **DEVE** implantar política nova em modo de auditoria (apenas relata), validar com os times e só então passar a bloquear, em estágios com tempo para feedback. Porque: bloqueio abrupto quebra entrega e destrói a confiança na prática.
11. **DEVE** definir limites máximos de escala a partir do pico planejado com folga para perda do maior domínio de falha, confirmados em teste (ver [06](./06-visibilidade-orcamentos-e-anomalias-de-custo.md), regra 25), e tratar o limite como compromisso entre custo e desempenho. Porque: teto baixo demais degrada o serviço; ausência de teto expõe a picos e a abuso de credenciais ([10](./10-trade-off-custo-desempenho-e-confiabilidade.md)).
12. **DEVERIA** separar permissões de ver custo, gerir orçamento e provisionar recurso, e limitar identidades de automação ao que cada uma gerencia. Porque: acesso irrestrito a provisionamento é causa comum de estouro.
13. **DEVERIA** colocar estimativa de custo e porta de aprovação no fluxo de entrega para mudanças de infraestrutura declarada como código, aprovando automaticamente o que está dentro do limite e exigindo revisão só acima dele. Porque: feedback no momento da mudança é o mais barato; revisão humana universal vira gargalo.
14. **DEVERIA** definir metas de eficiência como razão entre custo e valor (custo por transação, por cliente, por unidade de receita) com piso de confiabilidade e desempenho no mesmo quadro. Porque: meta de redução absoluta de gasto incentiva corte de redundância, observabilidade e capacidade de reserva.
15. **DEVERIA** compartilhar orçamento e custo com todo o time responsável, abertamente. Porque: transparência cria senso de dono e detecta estouro cedo.
16. **DEVERIA** reconhecer e recompensar eficiência (reconhecimento, avaliação, tempo dedicado a otimização), em vez de só cobrar economia. Porque: incentivo positivo sustenta a cultura; cobrança isolada gera defesa e ocultação.
17. **DEVERIA** capacitar engenharia em custo (treinamento contínuo, ambiente de experimentação com orçamento próprio, campeões por área). Porque: um time que sabe medir e entender custo se autogerencia sem depender do time central.
18. **DEVERIA** reavaliar a maturidade por capacidade a cada 3 a 6 meses e priorizar as capacidades críticas ao negócio. Porque: esforço uniforme desperdiça atenção em capacidade de pouco retorno.
19. **EVITAR** culpar times por desperdício. Porque: culpa leva à defensiva, a dados escondidos e a ganhos de curto prazo; a prática funciona como parceria sobre dados compartilhados.
20. **EVITAR** exigir revisão de custo para toda mudança. Porque: transforma economia em gargalo; limite por valor ou risco mantém o fluxo e concentra atenção onde importa ([11](./11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md)).
21. **EVITAR** meta global de maturidade ("todos em correr"). Porque: a maturidade é por capacidade e proporcional ao gasto e ao risco.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Gasto pequeno, poucos times, sem dono claro | Grupo virtual (1 a 2 pessoas parte do tempo) com patrocínio de uma liderança; alocação por conta ou projeto; revisão mensal | Time central dedicado quando o gasto e o número de times crescerem |
| Muitos times autônomos, gasto alto | Modelo híbrido: time central define padrões, tarifa e ferramental; engenharia otimiza uso | Centralizado puro só em organização pequena ou fase inicial |
| Política de custo nova | Auditoria, validação com os times, bloqueio escalonado | Bloquear direto só para risco grave (credencial exposta, limite de segurança) |
| Mudança de infraestrutura com custo estimado abaixo do limite | Aprovação automática no pipeline, registrando a estimativa | Acima do limite: revisão de arquitetura com custo na pauta |
| Custo sobe e a unidade de valor sobe junto | Registrar como investimento; acompanhar custo unitário | Custo sobe sem valor: tratar como anomalia com dono e prazo |
| Meta de redução de gasto proposta | Reescrever como custo por unidade de valor com piso de confiabilidade | Se não houver métrica de valor, medir primeiro ([04](./04-economia-unitaria.md)) |
| Iniciativa de otimização candidata | Priorizar por retorno, esforço e risco ([11](./11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md)) | Economia pequena que consome tempo de entrega: adiar ou automatizar |
| Capacidade de maturidade baixa | Subir só se o gasto ou risco da capacidade justificar | Manter no nível atual e reavaliar em 3 a 6 meses |
| Time ignora orientações do time central | Escalar ao patrocinador; revisar incentivos e metas | Reforçar treinamento e visibilidade antes de endurecer política |

> Nota (posição minoritária): parte da literatura e da prática defende que a equipe central seja a única responsável por tarifa e também por parte do uso, com metas de economia por time (modelo fortemente centralizado). A posição dominante acima mantém o uso com engenharia, porque só ela decide o que muda no sistema. Outra nota: o termo "engatinhar, andar, correr" é criticado como rótulo para descrever desempenho de times; use-o só para capacidades.

## Checklist
**Ao planejar**

- [ ] Cada sistema tem dono de custo nomeado e alocação de gasto atribuída a ele.
- [ ] Existe patrocinador executivo e função central de habilitação (mesmo que virtual).
- [ ] Papéis de engenharia, produto, finanças e compras estão definidos, com quem decide uso e quem decide tarifa.
- [ ] Cadência de revisão definida (frequência, participantes, pauta fixa).
- [ ] Estimativa de custo e limite de revisão estão previstos para mudanças de arquitetura.
- [ ] Metas são razões custo por valor, com piso de confiabilidade e desempenho.
- [ ] Capacidades críticas escolhidas e nível de maturidade alvo definido por capacidade.
- [ ] Políticas automáticas listadas, com plano de implantação em auditoria antes de bloqueio.
- [ ] Permissões separadas para ver custo, gerir orçamento e provisionar.

**Ao revisar**

- [ ] A variação de custo foi explicada contra o resultado de negócio, não só contra o mês anterior.
- [ ] Estouros e anomalias seguem o fluxo de incidente, com causa raiz registrada.
- [ ] Nenhuma política bloqueia sem ter passado por auditoria e feedback.
- [ ] Tetos de escala foram definidos com teste e não degradam desempenho.
- [ ] Nenhuma meta incentiva cortar redundância, observabilidade ou capacidade de reserva.
- [ ] Iniciativas de otimização têm retorno estimado e não comprometem a entrega.
- [ ] A maturidade foi reavaliada nos últimos 3 a 6 meses.
- [ ] Reconhecimento e treinamento acontecem, não só cobrança.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fatura paga por finanças, ninguém em engenharia sabe o valor | Alocar por time e publicar custo para quem decide uso |
| Time central "faz" a otimização por todos | Devolver o uso à engenharia; o central habilita, padroniza e opera tarifa |
| Revisão de custo em toda mudança, fila de aprovação | Limite por valor ou risco; aprovação automática abaixo dele |
| Política nova bloqueia deploy sem aviso | Auditoria primeiro, estágios, canal de exceção |
| Meta única de reduzir gasto em X% | Meta de custo unitário com piso de confiabilidade |
| Corte de réplicas, retenção de logs ou testes para bater meta, seguido de incidente | Colocar indicadores de confiabilidade na mesma meta; revisar o corte |
| Economia comemorada, mas o gasto total sobe sem explicação | Medir custo unitário e relacionar a valor; aumento com valor proporcional é aceitável |
| Relatórios de custo sem dono, ninguém age | Atribuir dono e prazo à ação; anomalia entra no fluxo de incidente |
| Culpa pública por desperdício | Revisão sem culpa; dados compartilhados e reconhecimento de melhorias |
| Maturidade "correr" exigida em tudo | Alvo por capacidade, segundo gasto e risco |
| Time evita medir custo para não ser cobrado | Separar medição de avaliação individual; recompensar transparência |
| Prática depende de uma só pessoa entusiasta | Patrocínio executivo, função formal e treinamento amplo |
| Compromisso de capacidade comprado por um time sem visão agregada | Centralizar decisão de tarifa com insumo de previsão dos times ([02](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md)) |
| "Sempre foi assim" impede reavaliar tecnologia mesmo com custo alto | Reavaliar periodicamente alternativas, com decisão registrada |

## Exemplo agnóstico
Revisão de custo no fluxo de entrega, com salvaguarda escalonada (pseudocódigo):

```
politica custo_no_pipeline:
  entrada: mudanca_de_infra (declarada como codigo)

  # uma avaliação por vez por carga (trava); recalcular na fusão se o estado mudou
  se faltam_metadados(mudanca_de_infra, [dono, ambiente, centro_de_custo]):
      reprovar("metadados obrigatórios ausentes"); encerrar   # estágio 3: bloqueio
  se recurso_fora_da_lista_permitida(mudanca_de_infra):
      modo = config.estagio_da_politica                 # auditoria -> alerta -> bloqueio
      aplicar(modo, "recurso fora do padrão")
      se modo == bloqueio: encerrar

  modelo      = modelo_de_custo(carga)
  se modelo ausente: exigir modelo de custo; encerrar
  limite      = modelo.limite_mensal
  estimativa  = estimar_custo(mudanca_de_infra)        # usa o modelo de custo da carga
  delta       = estimativa.mensal - estado_atual.mensal
  acumulado   = soma(deltas aprovados no mês) + delta   # vinte mudanças de 4% não passam como pequenas
  projetado   = custo_mensal_no_inicio_do_mes + acumulado

  se projetado > limite ou acumulado > 0.20 * limite:
      exigir_revisao_de_arquitetura(pauta="custo × valor × confiabilidade")
  senão se estimativa.cobertura < 100%:                 # recurso cobrado por uso, sem preço estimável
      exigir_aprovacao(dono_do_custo, com premissa de uso declarada)
  senão se acumulado > 0.05 * limite:
      exigir_aprovacao(dono_do_custo)
  senão:
      aprovar_automaticamente(registrar=estimativa)

  pos_implantacao(janela=14_dias, avaliar quando o custo do período estiver completo):
      comparar(custo_real, estimativa)
      se |desvio| > 25%: abrir_incidente_de_custo(dono)

meta_de_eficiencia:
  indicador  = custo_total / transacoes_concluidas       # custo unitário
  restricao  = (disponibilidade >= objetivo) E (latencia_p95 <= objetivo)
  atingida   = indicador <= alvo E restricao
```

Cadência: revisão mensal (finanças, produto, engenharia, central) com pauta fixa: custo unitário por produto, programas em curso, desvios explicados, decisões de tarifa, reavaliação de capacidades.

## Referências
**Livros**

- J.R. Storment e Mike Fuller, *Cloud FinOps*, cap. 3 (Cultural Shift and the FinOps Team) e caps. sobre o ciclo informar/otimizar/operar — https://oreilly.com/library/view/cloud-finops/9781492054610/ch03.html — (não aberto: citado por conhecimento consolidado; a página da editora retornou acesso negado; capítulo 3 e ciclo confirmados pela entrevista dos autores abaixo) — embasa: cultura, papéis, time central, ciclo e responsabilidade de engenharia sobre uso.
- Gregor Hohpe, *Cloud Strategy* (não aberto: citado por conhecimento consolidado; capítulos sobre custo e organização de nuvem; a ideia de custo como decisão de arquitetura é confirmada pelas fontes abertas abaixo) — embasa: custo tratado como decisão de arquitetura e organização.

**Artigos/papers**

- Entrevista com J.R. Storment e Mike Fuller, *Software Engineering Radio* episódio 550 — https://se-radio.net/2023/02/episode-550-j-r-storment-and-mike-fuller-on-cloud-finops-financial-operations/ — embasa: patrocínio executivo, evitar culpar engenharia, evolução do time (virtual, dedicado, escala), uso com engenharia e tarifa com o centro, custo cedo no projeto.

**Blogs**

- Werner Vogels, *The Frugal Architect*, as sete leis — https://thefrugalarchitect.com/laws/ — embasa: custo como requisito não funcional, alinhar custo ao negócio, tradeoffs, observabilidade de custo, controles, otimização incremental, complacência com o sucesso; camadas de criticidade.
- *The Frugal Architect* (página inicial) — https://thefrugalarchitect.com/ — embasa: títulos das leis.

**Sites/guias de referência**

- FinOps Foundation Framework, visão consolidada pelo guia da Microsoft — https://learn.microsoft.com/en-us/cloud-computing/finops/framework/finops-framework — embasa: princípios, fases informar/otimizar/operar, personas, domínios de capacidade, modelo de maturidade por capacidade e reavaliação a cada 3 a 6 meses. (finops.org retornou acesso negado ao WebFetch; a posição oficial foi lida por essa fonte secundária.)
- FinOps Framework, capacidade de política e governança — https://learn.microsoft.com/en-us/cloud-computing/finops/framework/manage/governance — embasa: automação de políticas, começar por auditoria, expansão escalonada.
- AWS Well-Architected, Cost Optimization Pillar, Practice Cloud Financial Management — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/practice-cloud-financial-management.html — embasa: pilares ver/economizar/planejar/operar e lista de práticas COST01.
- AWS, COST01-BP01 Establish ownership of cost optimization — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/cost_cloud_financial_management_function.html — embasa: função central, modelos centralizado/descentralizado/híbrido, patrocínio executivo, cadência, KPIs de valor.
- AWS, COST01-BP04 Implement cost awareness in your organizational processes — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/cost_cloud_financial_management_cost_awareness.html — embasa: custo na gestão de mudança e de incidentes, reaproveitar processos, treinamento.
- Azure Well-Architected, Cost Optimization (visão geral) — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/ — embasa: estrutura de princípios e guias de cultura, modelo de custo e salvaguardas.
- Azure Well-Architected, Create a culture of financial responsibility — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/create-culture-financial-responsibility — embasa: transparência de orçamento, treinamento, reconhecimento e valores.
- Azure Well-Architected, Set spending guardrails — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/set-spending-guardrails — embasa: políticas, controle de acesso, portas de liberação, alertas, estimativa em IaC, riscos de teto de escala.
