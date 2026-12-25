---
assunto: observabilidade-e-operacao
topico: revisao-de-prontidao-para-producao
resumo: "Critérios e processo para declarar um serviço operável: checklist graduado por criticidade, revisão no lançamento e periódica, dono identificado, transferência de operação e o que automatizar versus julgar."
quando_ler: "ao preparar o primeiro tráfego real de um serviço, ao desenhar o processo de lançamento da organização, ao transferir a operação de um serviço entre times ou ao auditar serviços já em produção"
relacionados: [observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, observabilidade-e-operacao/12-slo-e-error-budget, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima, observabilidade-e-operacao/17-on-call, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/19-runbooks-e-automacao-operacional, observabilidade-e-operacao/10-dashboards-e-visualizacao-operacional, observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, observabilidade-e-operacao/22-toil, observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao, entrega-continua, resiliencia-e-tolerancia-a-falhas, seguranca-por-design, testes-e-qualidade, escalabilidade-e-performance, sociotecnico]
---
# Revisão de prontidão para produção

## Conceitos

**Prontidão para produção** é a propriedade de um serviço poder receber tráfego real e ser operado por pessoas que não o escreveram, com falhas previsíveis, detectáveis e recuperáveis dentro de um custo aceito. Prontidão não é ausência de defeitos: é a existência de meios para perceber, diagnosticar, limitar e reverter o que der errado.

**Revisão de prontidão (PRR/ORR)** é o mecanismo que verifica essa propriedade em momentos definidos: antes do primeiro tráfego, antes de mudanças grandes, ao transferir a operação para outro time e periodicamente. Produz três saídas: um veredito (pode ou não receber tráfego, e sob quais condições), uma lista priorizada de lacunas com dono e prazo, e aprendizado devolvido ao checklist.

Modelo mental: o checklist é **memória institucional de falhas**. Cada pergunta existe porque algum incidente real, quase-incidente ou modo de falha temido a justifica. Uma pergunta sem história de risco é ruído.

Dimensões típicas de um checklist, agrupadas em três famílias:

- **Arquitetura:** dependências assumidas, modos de falha, capacidade e crescimento, defesa contra sobrecarga de clientes e contra falha de dependências.
- **Qualidade de release:** como mudanças são testadas, liberadas em etapas, detectadas quando ruins e revertidas.
- **Gestão de eventos:** telemetria, SLOs, alertas, painéis, runbooks, plantão, escalonamento, recuperação de dados, segurança do operador.

Atores:

- **Dono do serviço:** time que responde pelo serviço em produção. Preenche o checklist e corrige lacunas.
- **Revisor:** idealmente externo ao time, com experiência operacional. Questiona, tenta quebrar, assina o veredito.
- **Patrocinador:** liderança que garante que a revisão tem poder real e tempo reservado.
- **Catálogo de serviços:** registro de cada serviço com dono, criticidade, plantão, dependências, runbooks e estado de prontidão. É a fonte única consultada por revisores, plantonistas e automações.

Dois fluxos distintos:

1. **Entrada em produção:** serviço novo ou mudança de arquitetura. O time de desenvolvimento ainda é o dono provável.
2. **Aceitação de operação por outro time:** um time especializado em operação assume plantão e gestão de mudanças de um serviço existente. Exige critérios próprios (ver Regras 14 a 17).

## Regras

1. **DEVE** exigir, antes de qualquer tráfego real, um dono nomeado (time, não pessoa) registrado no catálogo de serviços com canal de contato e política de escalonamento. Porque: serviço sem dono não tem quem atenda alerta, corrija defeito ou aceite risco.
2. **DEVE** exigir SLIs e SLOs definidos e medidos antes do lançamento, com o método de medição validado em tráfego real ou sintético. Porque: sem objetivo mensurável não há como decidir se alerta, capacidade ou mudança são adequados ([SLI](./11-indicadores-de-nivel-de-servico.md), [SLO](./12-slo-e-error-budget.md)).
3. **DEVE** exigir telemetria suficiente para diagnosticar sem acessar o código: logs estruturados, métricas dos sinais principais, tracing nas fronteiras e correlação entre eles. Porque: o plantonista que não escreveu o serviço só tem a telemetria.
4. **DEVE** exigir alertas que disparam página apenas por impacto ao usuário ou risco iminente ao SLO, cada um com ação documentada ([princípios](./13-principios-de-alertas.md), [taxa de queima](./14-alertas-baseados-em-slo-e-taxa-de-queima.md)). Porque: alertas sobre causas internas não importantes geram ruído e fadiga.
5. **DEVE** exigir um runbook por alerta que pagina, com diagnóstico inicial, mitigações seguras e escalonamento ([runbooks](./19-runbooks-e-automacao-operacional.md)). Porque: conhecimento tribal não escala no plantão noturno.
6. **DEVE** exigir plantão definido e sustentável antes do lançamento: rotação, cobertura, escalonamento até o desenvolvimento, treinamento dos plantonistas ([on-call](./17-on-call.md), [incidentes](./18-gestao-de-incidentes.md)). Porque: alerta sem humano preparado equivale a nenhum alerta.
7. **DEVE** exigir um plano de reversão testado para a mudança de lançamento e um mecanismo de desligar a funcionalidade nova sem nova implantação (chave de funcionalidade ou interruptor de emergência). Porque: a mitigação mais rápida de incidente causado por mudança é desfazê-la ([intervenções seguras](./23-intervencoes-manuais-seguras-em-producao.md)).
8. **DEVE** exigir inventário de dependências com criticidade, comportamento esperado quando cada uma falha (degradação, tempo-limite, nova tentativa com espera aleatória, descarte de carga) e dono de contato. Porque: dependências externas e de plataforma são a fonte dominante de falha inesperada ([dependências](./16-observabilidade-de-dependencias-e-processamento-assincrono.md)).
9. **DEVE** exigir estimativa de volume e capacidade comprovada por teste, incluindo o pico de lançamento (a literatura relata picos de ordem de 15 vezes a estimativa inicial) e margem para falhas e manutenção. Porque: serviço que não sustenta o pico do lançamento falha justamente quando há mais atenção. O método do teste de carga está em [testes-e-qualidade](../testes-e-qualidade/) e [escalabilidade-e-performance](../escalabilidade-e-performance/).
10. **DEVE** exigir comportamento de sobrecarga definido: limite de taxa, cotas, descarte de carga e proteção do tráfego de usuário contra o de lote. Porque: serviço não protegido cai por completo em vez de degradar.
11. **DEVE** exigir backup e restauração de dados persistentes, com restauração automatizada em agenda, cuja última execução bem-sucedida esteja dentro da periodicidade do plano (diária para dado crítico com RPO de minutos, semanal ou mensal para os demais, ver [restore testado](../ciclo-de-vida-dos-dados/11-restore-testado.md)), além do exercício com pessoas antes do lançamento. Porque: backup nunca restaurado é hipótese, e um restore antigo não prova nada sobre o esquema e o volume de hoje.
12. **DEVE** graduar a exigência pela criticidade do serviço (ver Decisões) e registrar a criticidade no catálogo. Porque: exigir o máximo de tudo vira burocracia e teatro; exigir o mínimo de tudo deixa serviços críticos frágeis.
13. **DEVE** registrar cada item não atendido como risco aceito explicitamente: descrição, impacto, dono, prazo de mitigação e quem assinou a aceitação. Porque: lacuna silenciosa se torna incidente sem culpado nem prazo.
14. **DEVE**, ao transferir operação a outro time, fazer a transferência em fases (engajamento, análise, melhorias, treinamento, transferência gradual, melhoria contínua) e manter o time anterior como retaguarda por período definido. Porque: transferir de uma vez perde o conhecimento tácito e cria atrito.
15. **DEVE** definir critérios mensuráveis de entrada para o time que assume a operação: ações de pós-incidente concluídas, taxa de páginas dentro da capacidade do plantão por várias semanas, SLOs realistas, automação mínima dos trabalhos recorrentes. Porque: assumir serviço instável sobrecarrega o plantão e quebra a confiança entre times.
16. **DEVE** definir critérios de devolução: se o serviço regredir (página excessiva, ações de postmortem não cumpridas, SLO violado de modo recorrente sem correção), a operação volta ao time de desenvolvimento ou a um plano de recuperação com prazo. Porque: sem retorno possível, a entrada deixa de ser um acordo e vira imposição.
17. **DEVERIA** tratar a ausência de postmortems recentes em serviço com histórico de problemas como sinal de alerta, não de estabilidade. Porque: costuma indicar que incidentes não são reconhecidos ou não são analisados ([postmortem](./21-postmortem-e-aprendizado-com-incidentes.md)).
18. **DEVERIA** manter o checklist curto, concreto e justificado: cada pergunta com a pergunta, a ação concreta e o risco que evita, ligada a um incidente, quase-incidente ou falha temida. Porque: perguntas sem justificativa são ignoradas sob pressão de prazo.
19. **DEVERIA** aposentar perguntas obsoletas em revisão anual do checklist e substituir seções longas por requisito único quando a plataforma passar a garantir o comportamento. Porque: a plataforma comum reduz o checklist e o custo de conformidade.
20. **DEVERIA** automatizar toda verificação que seja fato observável (ver Decisões) e reservar a revisão humana para julgamento de risco. Porque: humano gasta tempo em fato que máquina confere sem erro e sem fila.
21. **DEVERIA** incluir revisões periódicas (ao menos anual para serviços críticos) e revisões incrementais quando houver mudança de arquitetura, nova dependência crítica, crescimento de ordem de grandeza ou incidente grave. Porque: prontidão decai com mudança de código, de equipe e de carga.
22. **DEVERIA** priorizar a revisão pela criticidade e começar por um piloto (serviço novo ou o mais crítico) antes de universalizar. Porque: o processo se ajusta com custo baixo e cria casos de sucesso.
23. **DEVERIA** envolver o revisor desde a fase de desenho, com visão geral do checklist completo, e não apenas na véspera do lançamento. Porque: lacunas de arquitetura descobertas na véspera são caras ou inaceitáveis; o prazo vira pressão para ignorá-las.
24. **EVITAR** que a revisão seja um portão único de aprovação humana sem critérios publicados. Porque: vira gargalo, arbitrariedade e motivo para contorná-la.
25. **EVITAR** que o checklist inclua riscos médios ou baixos sem relação com incidente. Porque: o volume afoga os riscos críticos e reduz adesão.
26. **EVITAR** que o mesmo time que tem o prazo seja o único que aprova a própria prontidão em serviço crítico. Porque: o incentivo de lançar domina o julgamento de risco.
27. **EVITAR** lançamentos em momentos de baixa disponibilidade de pessoas (véspera de fim de semana, feriado, congelamento) sem justificativa. Porque: a primeira janela de falha costuma ser a primeira semana.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço de camada crítica (falha derruba receita, dados de clientes ou outros serviços críticos) | Revisão completa com revisor externo, teste de carga e de restauração, ensaio de reversão, plantão 24x7 e revisão ao menos anual | Passe para a camada seguinte |
| Serviço importante, mas com degradação tolerável por horas | Checklist integral com autoavaliação e revisão por amostragem do revisor; teste de capacidade; plantão em horário comercial estendido | Passe para a camada seguinte |
| Serviço interno de baixo impacto ou experimento | Checklist mínimo: dono, canal de contato, alerta básico, reversão, descrição das dependências; sem plantão dedicado | Reavalie a criticidade: provavelmente é uma das camadas acima |
| Mudança é só de configuração ou lançamento recorrente do mesmo tipo (nova região, nova versão pequena) | Checklist reduzido do tipo de lançamento (caminho rápido) | Use o checklist integral |
| Item é fato verificável em código, configuração, catálogo ou telemetria | Automatizar como verificação (ex.: dono presente, runbook ligado a cada alerta, painel com os SLIs, política de reversão declarada) | Deixe para revisão humana |
| Item exige julgamento (adequação de SLO, modos de falha omitidos, plano de capacidade) | Revisão humana com perguntas guiadas e evidência anexada | Reduza a pergunta a um fato verificável, se possível |
| Lacuna é de risco crítico (perda de dados, ausência de reversão, sem plantão) | Bloqueia o tráfego real até corrigir | Aceite como risco com dono e prazo |
| Lacuna é de risco menor e há mitigação em curso | Lançar com limites (porcentagem de tráfego, região única, convidados) e prazo | Corrija antes de ampliar o tráfego |
| Serviço já em produção sem revisão prévia | Auditoria retroativa contra o checklist, com plano de correção por ordem de risco | Reveja na próxima mudança grande |
| Time de operação especializado vai assumir o serviço | Fases de transferência + critérios de entrada + retaguarda do desenvolvimento | Mantenha o plantão com o desenvolvimento e entregue consultoria e documentação |
| Serviço transferido regride após a transferência | Aplicar critérios de devolução e plano de recuperação com prazo | Mantenha, com revisão trimestral da taxa de páginas |
| O serviço é reconhecidamente tolerante e de baixo custo de operação | Permitir que permaneça com o time dono, sem transferência | Considere transferir para reduzir carga do desenvolvimento |
| Crescimento do serviço superior a ordem de grandeza ou mudança arquitetural | Nova revisão incremental sobre as dimensões afetadas | Mantenha o ciclo anual |

> Nota (posição minoritária): parte da literatura trata a prontidão como **guia de trabalho** e não como **portão**, para evitar que times escondam problemas ou contornem o processo. A posição dominante em organizações grandes combina os dois: portão objetivo para riscos críticos e guia para o restante. Adote portão apenas para itens de risco crítico.

> Nota (posição minoritária): alguns relatos defendem times de operação centrais que revisam e assumem serviços; outros defendem "você constrói, você opera" com revisores como consultores. A posição adotada aqui é independente do modelo organizacional: a revisão e os critérios valem nos dois casos, o que muda é quem assume o plantão.

### Como evitar que vire burocracia

- Poucos itens, todos justificados por falha real.
- Caminhos rápidos por tipo de lançamento.
- Sessões curtas e com cadência limitada, seguidas de fase de correção com menos reuniões. Revisões de dois a três meses perdem atualidade.
- Revisor com papel de ajudar a encontrar riscos, não de julgar o time. Ele deve poder dizer "se eu estivesse de plantão agora, o que eu gostaria de consertar?".
- Respostas "não se aplica" minimizadas por checklists por tipo de carga de trabalho.
- Patrocínio executivo explícito para reservar tempo e manter a revisão válida, mas sem aprovação de executivo para cada item.
- Automação do que é fato, para a revisão humana focar o que exige julgamento.

### Como manter a prontidão depois do lançamento

- Catálogo vivo com estado de prontidão por serviço, revisitado por verificações automáticas contínuas (dono válido, alerta com runbook, painel com SLIs, plantão com cobertura, reversão declarada).
- Revisão periódica integral e revisão incremental por evento (mudança de arquitetura, nova dependência crítica, incidente grave, crescimento).
- Ações de postmortem rastreadas até o fim; incidentes alimentam novas perguntas do checklist.
- Métricas do processo: tempo até concluir a revisão, itens aceitos como risco por idade, serviços sem revisão atualizada, páginas por turno.

## Checklist

**Ao planejar**

- [ ] Definir camadas de criticidade e a exigência de cada uma.
- [ ] Criar o catálogo de serviços com dono, criticidade, plantão, dependências e runbooks.
- [ ] Construir o checklist a partir de incidentes reais, quase-incidentes e falhas temidas; limitar a riscos críticos.
- [ ] Separar checklists por ocasião: serviço novo, funcionalidade maior, funcionalidade menor, revisão anual, tipo de carga.
- [ ] Separar o que é verificação automática do que é julgamento humano.
- [ ] Definir revisores, papel, nível de independência e alçada de aprovação e de aceite de risco.
- [ ] Definir patrocinador e tempo reservado das equipes.
- [ ] Definir critérios de entrada e de devolução para transferência de operação.
- [ ] Iniciar por um piloto.

**Ao revisar**

- [ ] Dono, canal de contato e escalonamento registrados e válidos.
- [ ] SLIs e SLOs medidos e coerentes com o comportamento observado: se o SLO é cumprido, quase não deve haver página; se está em risco, o alerta deve ser alto e acionável.
- [ ] Alertas são sobre sintomas; cada um tem runbook; taxa de páginas cabe no plantão.
- [ ] Painéis mostram os SLIs e a saúde das dependências e são legíveis por quem não escreveu o serviço.
- [ ] Plantão com cobertura, treinamento e caminho até o desenvolvimento.
- [ ] Dependências, modos de falha e degradação documentados e, quando possível, exercitados.
- [ ] Capacidade comprovada para o pico previsto com margem; limites e descarte de carga definidos.
- [ ] Reversão ensaiada; liberação em etapas; interruptor de emergência.
- [ ] Backup existente e última restauração bem-sucedida dentro da periodicidade do plano.
- [ ] Ações de postmortem anteriores concluídas.
- [ ] Segurança e acesso revisados em processo próprio ([seguranca-por-design](../seguranca-por-design/)).
- [ ] Lacunas registradas como risco aceito com dono, prazo e assinatura.
- [ ] Data da próxima revisão agendada; o estado entrou no catálogo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Checklist com centenas de perguntas, muitas "não se aplica" | Podar para riscos críticos; criar checklists por tipo de serviço |
| Revisão feita na véspera do lançamento, sempre aprovada | Revisão a partir do desenho; critérios publicados; bloqueio real para risco crítico |
| Times contornam o processo ou registram o serviço como "interno" | Caminhos rápidos, reduzir custo, tornar o certo o fácil; patrocínio |
| Serviço lançado sem dono ou com dono desligado da empresa | Verificação automática de dono válido; bloqueio de tráfego sem dono |
| Alertas sem runbook ou com runbook desatualizado | Verificação automática da ligação alerta-runbook; teste periódico do runbook |
| Plantão sobrecarregado após a transferência | Critérios de entrada com semanas de baixa taxa de páginas; critérios de devolução |
| Prontidão avaliada só no lançamento | Revisão anual e por evento; verificações contínuas |
| Itens "aceitos" sem dono ou prazo | Registro de risco com assinatura; relatório de idade dos riscos |
| Aprovador é sempre o próprio time do serviço crítico | Revisor externo para criticidade alta |
| Checklist nunca muda | Revisão anual; cada incidente relevante pode gerar ou retirar uma pergunta |
| Revisão com mais de dois meses de reuniões | Sessões curtas, fase de correção assíncrona, escopo em riscos significativos |
| Teste de restauração nunca feito | Exigir uma restauração antes do lançamento e periodicamente |
| Pico de lançamento não previsto | Estimar com margem; lançar em uma região ou fração de tráfego primeiro |
| Revisão se torna revisão de arquitetura completa | Manter o escopo em lacunas de risco significativo; arquitetura em [decisoes-e-documentacao](../decisoes-e-documentacao/) |

## Exemplo agnóstico

Registro do catálogo e verificações automáticas sobre ele (pseudocódigo):

```
servico "pagamentos-liquidacao":
  dono: time-liquidacao            # time, não pessoa
  criticidade: critica             # critica | importante | baixa
  plantao: rotacao-liquidacao-24x7
  escalonamento: [plantonista, lider-tecnico, desenvolvimento]
  slo: { disponibilidade: 99.95%, janela: 30d, medido_por: sli-liquidacao-sucesso }
  alertas:
    - nome: queima-rapida-slo   runbook: rb-queima-rapida   pagina: true
    - nome: fila-parada         runbook: rb-fila-parada     pagina: true
  paineis: [saude-slis, dependencias]
  reversao: { metodo: "reimplantar versao anterior", testada_em: 2026-10-14 }
  interruptor_emergencia: chave-liquidacao-nova-rota
  tem_dados_persistentes: true
  periodicidade_restore: 1d        # do plano de restore; vazio reprova
  restauracao_testada_em: 2026-12-14   # última execução automática bem-sucedida (consulta em 2026-12-15)
  riscos_aceitos:
    - id: R-12  descricao: "dependência X sem degradação"  dono: time-liquidacao
      prazo: 2026-12-20  assinado_por: lider-engenharia
  proxima_revisao: 2027-09-30

regras_automaticas(servico):
  falha_se dono vazio ou nao_existe_no_diretorio(dono)
  falha_se servico.criticidade == critica e servico.plantao vazio
  para cada a em servico.alertas onde a.pagina:
      falha_se a.runbook vazio ou link_quebrado(a.runbook)
  falha_se servico.slo ausente ou sli_sem_dados_ultimos_7d(servico.slo.medido_por)
  falha_se servico.criticidade em [critica, importante]
           e (servico.reversao.testada_em vazio ou idade(servico.reversao.testada_em) > 180d)
           # piso periódico; a reversão da mudança de lançamento é testada a cada lançamento (regra 7)
  falha_se servico.criticidade == critica e servico.tem_dados_persistentes vazio   # não declarado reprova
  falha_se servico.criticidade == critica e servico.tem_dados_persistentes
           e (servico.restauracao_testada_em vazio ou servico.periodicidade_restore vazio
              ou idade(servico.restauracao_testada_em) > servico.periodicidade_restore)
  para cada r em servico.riscos_aceitos:
      falha_se r.prazo < hoje ou r.assinado_por vazio
  alerta_se hoje > servico.proxima_revisao

portao_de_lancamento(servico, tipo_de_lancamento):
  checklist = checklist_por_tipo[tipo_de_lancamento][servico.criticidade]
  automaticos = executar(regras_automaticas, servico)
  humanos = revisor.responder(checklist.itens_de_julgamento)   # capacidade, modos de falha, SLO
  se qualquer item de risco critico em (automaticos + humanos) falha:
      retornar BLOQUEADO(itens)
  senao:
      retornar APROVADO_COM(riscos_aceitos, limites_de_trafego)
```

Critério de entrada para transferência de operação (pseudocódigo):

```
pode_assumir(servico, time_destino):
  retornar todos(
    acoes_de_postmortem_abertas(servico) == 0,
    media_de_paginas_por_turno(servico, ultimas_semanas=4) <= capacidade(time_destino),
    slo_definido_e_realista(servico),
    runbook_para_cada_alerta(servico),
    desenvolvimento_na_retaguarda_por(servico, periodo_minimo)
  )
critério_de_devolucao(servico):
  media_de_paginas_por_turno > limite  por N semanas  ou  acoes_de_postmortem_vencidas > K
```

## Referências

**Livros**

- Beyer, B.; Jones, C.; Petoff, J.; Murphy, N. (orgs.), *Site Reliability Engineering*, cap. 32 "The Evolving SRE Engagement Model" — https://sre.google/sre-book/evolving-sre-engagement-model/ — embasa: fases da revisão de prontidão (engajamento, análise, melhorias, treinamento, transferência, melhoria contínua), critérios de entrada, transferência gradual, resultado "serviço permanece com o desenvolvimento".
- Beyer, B.; Jones, C.; Petoff, J.; Murphy, N. (orgs.), *Site Reliability Engineering*, cap. 27 "Reliable Product Launches at Scale" — https://sre.google/sre-book/reliable-product-launches/ — embasa: papel de coordenação de lançamentos, checklist curado e justificado por incidentes, caminhos rápidos para lançamentos de baixo risco, liberação em etapas, chaves de funcionalidade, teste de carga, retentativas com espera aleatória.
- Beyer, B.; Jones, C.; Petoff, J.; Murphy, N. (orgs.), *Site Reliability Engineering*, apêndice E "Example Launch Coordination Checklist" — https://sre.google/sre-book/launch-checklist/ — embasa: categorias do checklist (arquitetura, capacidade, confiabilidade e failover, monitoramento, segurança, automação, crescimento, dependências externas, planejamento de lançamento).
- Fowler, S., *Production-Ready Microservices*, caps. 1 a 3 e cap. de padrões de prontidão (estabilidade, confiabilidade, escalabilidade, tolerância a falhas, desempenho, monitoramento, documentação) (não aberto: citado por conhecimento consolidado; capítulos "Production-Readiness Standards" e "Implementing Production-Readiness"). Ideias de auditoria por serviço, roadmap e automação das verificações confirmadas em outras fontes abertas desta lista.
- Skelton, M.; Pais, M.; Thatcher, R., *Team Guide to Software Operability* (não aberto: citado por conhecimento consolidado; capítulos sobre critérios de operabilidade e revisões de prontidão). Embasa a ideia de operabilidade como requisito negociado entre desenvolvimento e operação, confirmada pelos materiais de revisão acima.

**Artigos/papers**

- Hilton, A., "How SREs find the landmines in a service — CRE life lessons" (Google Cloud Blog, 2017) — https://cloud.google.com/blog/products/gcp/how-sres-find-the-landmines-in-a-service-cre-life-lessons/ — embasa: objetivos da entrada, quatro eixos de melhoria (bugs, confiabilidade, automação, monitoramento), bloqueadores versus melhorias, critério de taxa de páginas, ausência de postmortems como sinal de alerta, produtos da revisão.

**Blogs**

- "How we're building a production readiness review process at Grafana Labs" — https://grafana.com/blog/how-were-building-a-production-readiness-review-process-at-grafana-labs — embasa: checklist limitado a riscos significativos, papéis (time de produto, revisor externo), sessões curtas, rodada canário do processo, fase de correção, lacunas em aberto (revisões periódicas, retroalimentação do checklist).

**Sites/guias de referência**

- AWS Well-Architected, *Operational Readiness Reviews (ORR)*, "The ORR tool" — https://docs.aws.amazon.com/wellarchitected/latest/operational-readiness-reviews/the-orr-tool.html — embasa: perguntas derivadas de incidentes, quase-incidentes e falhas temidas; apenas riscos críticos; famílias arquitetura, qualidade de release e gestão de eventos; classificação de risco por resposta.
- AWS Well-Architected, *Operational Readiness Reviews (ORR)*, "Gaining adoption" — https://docs.aws.amazon.com/wellarchitected/latest/operational-readiness-reviews/gaining-adoption.html — embasa: revisão ao longo do ciclo de desenvolvimento, checklists por ocasião, revisão anual, piloto, minimizar "não se aplica", facilitar o caminho certo.
- AWS Well-Architected, *Operational Readiness Reviews (ORR)*, "The ORR mechanism" — https://docs.aws.amazon.com/wellarchitected/latest/operational-readiness-reviews/the-orr-mechanism.html — embasa: objetivo de incidentes menos frequentes, mais curtos e de menor escopo; trabalho de trás para frente a partir do problema.
