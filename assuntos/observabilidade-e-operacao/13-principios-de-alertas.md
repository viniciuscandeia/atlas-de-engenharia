---
assunto: observabilidade-e-operacao
topico: principios-de-alertas
resumo: "Como projetar alertas que merecem interromper uma pessoa: sintoma antes de causa, urgência e ação obrigatórias, classes de notificação, controle de ruído, conteúdo da notificação, ausência de sinal, revisão e testes."
quando_ler: "ao criar, revisar ou podar regras de alerta, ao definir para onde cada condição é roteada, ou quando a equipe reclama de ruído ou de incidentes que ninguém viu"
relacionados: [observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/10-dashboards-e-visualizacao-operacional, observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, observabilidade-e-operacao/12-slo-e-error-budget, observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima, observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta, observabilidade-e-operacao/17-on-call, observabilidade-e-operacao/19-runbooks-e-automacao-operacional]
---
# Princípios de alertas

## Conceitos

**Regra, alerta, página.** Regra é a lógica que detecta uma condição no sistema de monitoramento. Alerta é a saída de uma regra que chega a um humano (página, chamado, mensagem, e-mail). Página é qualquer tentativa de alcançar uma pessoa específica com urgência. Notificação sem expectativa de ação não é alerta: é informação e deve ficar registrada, não entregue.

**Teste de existência.** Um alerta só deve existir quando uma pessoa precisa agir. Toda página precisa ser: urgente (não pode esperar o horário comercial), importante (afeta ou vai afetar usuários), acionável (há algo que a pessoa pode fazer agora) e real (não é falso positivo). Além disso, deve exigir julgamento humano: se a resposta é mecânica e roteirizável, o destino correto é automação, não uma pessoa.

**Sintoma versus causa.** Sintoma é o que o usuário percebe (requisições falhando, lentidão, dados desatualizados ou incorretos, funcionalidade quebrada). Causa é a razão interna (disco cheio, nó fora, fila crescendo). A mesma condição é sintoma para uma equipe e causa para a equipe a montante: um banco lento é sintoma para quem o opera e causa para quem opera o frontend. O alerta de página deve ficar na camada mais alta em que o sintoma ainda é distinguível e a equipe dona consegue agir. Causas servem para diagnóstico (painéis, anotações dentro da página) e, excepcionalmente, para páginas de esgotamento iminente.

**Caixa-preta e caixa-branca.** Caixa-preta testa o sistema de fora, como o usuário, e detecta problemas em curso: ótima para página, incapaz de prever. Caixa-branca usa sinais internos: revela problemas antes de serem visíveis e falhas mascaradas por retentativas, mas é a base de diagnóstico, não de página. Ver [monitoramento sintético](./15-monitoramento-sintetico-e-de-caixa-preta.md).

**Classes de notificação.** Quatro destinos cobrem os casos:

- Página imediata: ação humana urgente, a qualquer hora.
- Chamado: precisa de atenção em horas ou dias, com dono e prazo, sem acordar ninguém.
- Registro (painel ou relatório): contexto, tendência, sem expectativa de resposta.
- Evento suprimido: fato útil para correlação (implantação concluída), nunca interrompe.

**Ruído e fadiga.** Alerta que dispara sem exigir ação ensina o destinatário a ignorá-lo. Com o tempo, o ignorado inclui o alerta real. Fadiga é perda de detecção, não só desconforto.

**Ausência de sinal.** Quando a métrica deixa de chegar, a regra de limiar simplesmente não avalia como verdadeira, e o silêncio parece saúde. Falta de dado é uma condição a modelar explicitamente.

**Hierarquia da pipeline de alerta.** Coleta, avaliação de regras, agrupamento e deduplicação, inibição, silenciamento, roteamento, entrega. Cada estágio pode falhar ou distorcer, e o próprio estágio precisa ser monitorado (metamonitoramento).

## Regras

1. **DEVE** exigir que cada página seja urgente, acionável e relevante para usuários agora ou em breve. Porque: página que não satisfaz os três treina a equipe a ignorá-las.
2. **DEVE** basear páginas em sintomas medidos o mais perto possível do usuário (cliente ou balanceador de entrada), não em causas internas. Porque: sintomas capturam causas imprevistas com menos regras, e causas frequentemente não geram sintoma (manutenção planejada, failover).
3. **DEVE** paginar latência e erros em um único ponto da pilha. Porque: lentidão em camada inferior sem impacto ao usuário não precisa de página, e páginas duplicadas para o mesmo problema desperdiçam pessoas.
4. **DEVE** associar a todo alerta um dono (equipe ou rotação), uma classe de notificação e uma ação esperada. Porque: alerta sem dono nem ação é ruído.
5. **DEVE** incluir em toda notificação: título específico (recurso e condição), métrica e limiar que dispararam, impacto (o que quebra se persistir), gravidade, link para painel relevante e link para runbook ou passos de resposta. Porque: quem acorda precisa agir sem investigar do zero.
6. **DEVE** exigir duração mínima da condição (estado pendente antes de disparar) em regras de limiar sobre medidor ou valor instantâneo (uso de recurso, previsão de esgotamento). Em razão de erro ou latência de serviço com SLO, usar taxa de queima multijanela ([alertas baseados em SLO](./14-alertas-baseados-em-slo-e-taxa-de-queima.md)), em que a janela curta faz o papel da duração; a duração mínima sobre razão de erro fica para serviço ainda sem SLO, ciente de que falha intermitente pode nunca completá-la. Porque: a duração filtra picos transitórios (usar ao menos dois ciclos de avaliação), mas zera a contagem a cada melhora breve.
7. **DEVE** tratar ausência de dados de forma explícita em cada regra relevante: alertar quando o sinal some, ou documentar por que ausência significa saudável. Porque: sinal ausente costuma significar limiar violado ou coletor quebrado.
8. **DEVE** manter um alerta de pulso permanente (sempre ativo) cuja ausência na ponta de entrega indica quebra da própria cadeia de alertas. Porque: se a cadeia falha, nenhum alerta chega, e ninguém percebe o silêncio.
9. **DEVE** monitorar a infraestrutura de monitoramento (coletores, avaliador de regras, roteador de alertas, canal de entrega), de preferência com um teste de ponta a ponta de fora dela. Porque: uma cadeia que falha em silêncio anula todas as regras.
10. **DEVE** rotear condições não urgentes para chamado ou relatório com responsável nomeado, não para lista de e-mail ou canal de chat compartilhado. Porque: canais compartilhados são ignorados e um único erro de regra os inunda.
11. **DEVE** agrupar alertas relacionados em uma notificação, deduplicar alertas idênticos vindos de múltiplas réplicas de avaliação e inibir alertas de efeito enquanto o alerta de causa abrangente está ativo. Porque: uma partição de rede não pode virar centenas de páginas.
12. **DEVE** registrar e revisar toda página e alerta: quantos, que ação gerou, se foi acionável. Porque: sem medição, fadiga é opinião.
13. **DEVE** remover, rebaixar ou converter em coleta de dados toda regra cuja resposta rotineira é "nada a fazer". Porque: ruído crônico destrói a confiança nos alertas bons.
14. **DEVE** testar toda regra nova ou alterada contra dados históricos ou sintéticos: dispara quando deveria, não dispara fora disso, resolve sozinha ao normalizar e trata dados ausentes. Porque: alerta não testado deve ser considerado inexistente.
15. **DEVERIA** definir alertas como código versionado, revisado e implantado como qualquer outro artefato, com rótulos obrigatórios (dono, gravidade, serviço). Porque: dá revisão, histórico, consistência e testabilidade.
16. **DEVERIA** usar histerese (manter o alerta ativo por um período após a condição cessar) quando há oscilação em torno do limiar. Porque: evita abrir e fechar repetidamente e resoluções falsas por buracos de dados.
17. **DEVERIA** separar alertas por tipo de requisição ou perfil de tráfego com características distintas. Porque: tipo de baixo volume some dentro de um agregado dominado por alto volume.
18. **DEVERIA** exibir, dentro da página de sintoma, a lista curta de regras de causa também ativas. Porque: mostra ao respondente se uma causa conhecida explica o sintoma, sem páginas separadas.
19. **DEVERIA** associar a todo alerta de causa um alerta de sintoma correspondente. Porque: causa sem sintoma pode ser falso positivo, e a regra de sintoma é a rede de segurança.
20. **DEVERIA** definir limiar de tarefas em lote em pelo menos dois ciclos completos de execução e, se uma falha isolada não exige humano, aumentar a frequência da tarefa. Porque: falha única de job periódico geralmente é tolerável.
21. **DEVERIA** preferir previsão de esgotamento (tempo até o limite) a limiar estático de uso em recursos com crescimento previsível. Porque: transforma "disco 85%" em "enche em 2 dias", que já indica urgência e classe.
22. **EVITAR** alertas de causa que gerem página. Porque: duplicam sintomas e geram falsos positivos; exceção: esgotamento de recurso com sintoma tardio ou ausente.
23. **EVITAR** detecção de anomalia estatística como fonte direta de página. Porque: anomalia não é equivalente a impacto, produz falsos positivos e é difícil de explicar e depurar; usar como sinal para investigação ou chamado.
24. **EVITAR** alertar na média de latência. Porque: a média esconde a cauda; usar percentis ou contagem em faixas de latência.
25. **EVITAR** silenciamentos sem prazo ou sem dono. Porque: silêncio esquecido é alerta removido sem registro.
26. **EVITAR** limiares copiados de outros sistemas sem calibrar com histórico. Porque: o limiar certo depende do comportamento normal do sistema e da sazonalidade.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Usuários já estão afetados e a ação não pode esperar | Página imediata, em sintoma | Ver as linhas seguintes |
| Precisa de atenção em horas, não exige acordar | Chamado com dono e prazo | Registro |
| Ação é mecânica e roteirizável | Automatizar a remediação e alertar só se a automação falhar | Página com runbook curto |
| Recurso vai esgotar e o sintoma aparecerá tarde | Alerta de previsão de esgotamento, classe pela urgência (página se em horas, chamado se em dias) | Alerta de limiar estático com folga |
| A regra apresenta oscilação perto do limiar | Duração mínima mais histerese | Aumentar janela de agregação |
| Dezenas de alertas disparam pela mesma raiz | Agrupar por serviço e causa, inibir efeitos | Revisar granularidade dos rótulos |
| Métrica pode deixar de chegar | Regra de ausência de sinal por alvo ou por agregado | Documentar que ausência é aceitável |
| Tráfego tem forte sazonalidade previsível | Limiar com base em comparação ao mesmo período anterior, ou janela de contexto | Limiar estático conservador |
| Equipe acumula páginas sem ação | Revisão semanal: corrigir, automatizar, rebaixar ou remover | Aceitar queda temporária de meta para corrigir as causas |
| Causa conhecida está abaixo do ruído do sintoma | Alerta de causa explícito, com sintoma associado | Painel de diagnóstico |
| Comportamento anômalo sem sintoma definido | Registro ou chamado para investigação | Não alertar |
| Alerta por taxa de consumo de orçamento de erro | Ver [alertas baseados em SLO](./14-alertas-baseados-em-slo-e-taxa-de-queima.md) | Limiar de sintoma simples |

> Nota (posição minoritária): parte da literatura de operação defende detecção de anomalia como cobertura ampla para falhas imprevistas. A posição dominante em engenharia de confiabilidade é usá-la para investigação e priorização, não para paginar, pela dificuldade de calibrar falsos positivos e de explicar o disparo a quem foi acordado. Outra divergência: parte dos autores aceita alertas de causa como rotina quando a causa tem relação estável com o sintoma; a posição dominante os trata como exceção a ser justificada.

> Nota (limite): medir mais longe do servidor (no navegador do usuário, por exemplo) captura mais impacto, mas acrescenta ruído fora do controle da equipe. Serve para diagnóstico e chamado, em geral não para página.

## Checklist

**Ao planejar**

- [ ] Os sintomas por serviço estão definidos (disponibilidade, latência, correção, atualidade, funcionalidade) e medidos o mais perto do usuário possível.
- [ ] Cada condição candidata tem classe de notificação decidida: página, chamado, registro ou evento.
- [ ] Cada alerta tem dono, ação esperada, runbook ou link equivalente, link para painel e texto de impacto.
- [ ] Está definido o tratamento de ausência de sinal por regra e há alerta de pulso na cadeia.
- [ ] Há plano de metamonitoramento externo à cadeia de alertas.
- [ ] Estão definidos agrupamento, inibição e política de silenciamento com prazo e responsável.
- [ ] Alertas são código versionado com rótulos obrigatórios.
- [ ] Existe uma meta de volume de páginas por turno e um processo de revisão periódica.

**Ao revisar**

- [ ] A regra detecta algo que nenhuma outra detecta?
- [ ] Posso ignorar esse alerta com segurança alguma vez? Em caso positivo, a regra foi ajustada para excluir esse caso?
- [ ] Reflete dano real ao usuário (e não tráfego drenado, teste, implantação)?
- [ ] A pessoa pode agir agora? A resposta pode ser automatizada?
- [ ] Mais de uma pessoa ou equipe é acordada pelo mesmo problema?
- [ ] A regra foi testada: dispara, não dispara, resolve, dados ausentes?
- [ ] A fração de disparos sem ação está abaixo do limite aceito (metade é regra quebrada; mesmo ~10% merece revisão)?
- [ ] A notificação tem título específico, métrica e limiar, impacto, painel e runbook?
- [ ] Os silenciamentos vigentes têm dono e vencimento?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Canal de alertas que ninguém lê, ou com centenas de mensagens por dia | Excluir o que não exige ação, rotear o restante para chamados com dono |
| Páginas respondidas com "nada a fazer" ou reconhecidas sem ação | Rebaixar, remover ou automatizar; registrar a decisão |
| Página por CPU, memória ou fila alta sem efeito em usuários | Converter em painel de diagnóstico; manter só o sintoma |
| Uma falha gera dezenas de páginas simultâneas | Agrupar, deduplicar, inibir efeitos sob alerta de causa |
| Incidente de usuário que nenhum alerta detectou | Criar regra de sintoma; revisar cobertura por pós-incidente |
| Métrica parou e nada alertou | Regra de ausência de sinal e alerta de pulso |
| Notificação "algo deu errado" sem impacto nem link | Reescrever com título, impacto, painel e runbook |
| Limiar sempre ajustado "um pouco acima" após cada falso positivo | Reanalisar o sintoma e a janela; usar histórico para calibrar |
| Silenciamento indefinido criado durante um incidente | Silêncio com prazo e responsável; revisar na revisão semanal |
| Fluxogramas longos de diagnóstico no runbook | Encurtar para ação de mitigação; mover diagnóstico para painel |
| Média de latência como gatilho | Percentil alto ou proporção acima de um limite |
| Regra de lote que dispara na primeira falha de job periódico | Janela de pelo menos dois ciclos, ou aumentar a frequência do job |
| Anomalia estatística gerando páginas | Rebaixar para chamado ou painel; exigir sintoma para paginar |
| Alertas só no console, sem teste nem versionamento | Alertas como código com testes automatizados |
| Mesmo problema reportado por vários alertas de equipes diferentes | Escolher camada dona; as demais inibem ou viram registro |

## Exemplo agnóstico

Regras de alerta em pseudocódigo, com sintoma como página, esgotamento como chamado, ausência de sinal explícita e pulso da cadeia.

```
# 1. Sintoma: página por queima de orçamento (meta 99,9%, 30 dias; ver tópico 14)
#    razao_erro(J) = erros em J / requisições em J; indefinida sem tráfego (coberto pelas regras 3a e 3b)
rule "CheckoutErrosAltos":
  expr:  razao_erro(servico="checkout", janela=1h) > 14.4 * 0.001      # 1,44%
         AND razao_erro(servico="checkout", janela=5m) > 14.4 * 0.001  # ainda acontece agora
         AND contagem_erros(servico="checkout", janela=1h) >= 10       # evita disparar por falha isolada
  duracao_minima: nenhuma      # a janela curta confirma; a duração perderia falha intermitente
  manter_ativo_apos_cessar: 5m # histerese
  classe: pagina
  dono: equipe-checkout
  rotulos: { gravidade: critica, servico: checkout }
  anotacoes:
    titulo:   "Checkout: {{valor}} de erros na última hora (limiar 1,44%, queima 14,4x)"
    impacto:  "Clientes não concluem compras; perda de receita enquanto persistir."
    painel:   "https://painel.exemplo/checkout-visao-geral"
    runbook:  "https://wiki.exemplo/runbooks/checkout-erros"
    causas_ativas: lista(regras_de_causa_ativas(servico="checkout"))

# 2. Esgotamento: chamado (ou página se vence em poucas horas)
rule "DiscoEnchendoEm48h":
  expr:  prever_valor(espaco_livre_bytes, janela_historia=6h, horizonte=48h) < 0
  duracao_minima: 30m
  classe: chamado
  dono: equipe-plataforma

rule "DiscoEnchendoEm4h":
  expr:  prever_valor(espaco_livre_bytes, janela_historia=1h, horizonte=4h) < 0
  duracao_minima: 15m
  classe: pagina
  dono: equipe-plataforma

# 3a. Ausência de sinal: a série não existe (coleta ou processo fora).
#     Não cobre taxa zero: contador parado continua exposto e a série existe.
rule "TelemetriaCheckoutAusente":
  expr:  ausente(taxa_requisicoes(servico="checkout"), janela=10m)
  classe: pagina
  dono: equipe-checkout

# 3b. Queda de tráfego: a série existe, mas as requisições não chegam
rule "CheckoutSemTrafego":
  expr:  taxa_requisicoes(servico="checkout", janela=5m)
           < maximo(0.2 * mediana(mesma hora nas últimas 4 semanas), PISO_DECLARADO)
         # sem histórico (serviço novo) vale o piso, uma constante da regra, nunca uma série;
         # piso 0 (madrugada sem uso) exige sonda sintética como fonte (tópico 15)
  duracao_minima: 5m
  classe: pagina
  dono: equipe-checkout

# 4. Pulso da cadeia de alertas
rule "Pulso":
  expr:  verdadeiro        # sempre ativo
  classe: pulso            # enviado a um receptor externo
# O receptor externo alerta se o pulso não chegar por 5 min.

# 5. Agrupamento, inibição, roteamento
agrupar_por: [servico, nome_do_alerta]
espera_inicial: 30s
inibir:
  quando_ativo: { nome: "ClusterInalcancavel", rotulos: {cluster: X} }
  suprimir:     { rotulos: {cluster: X}, classe: [pagina, chamado] }
rotear:
  classe=pagina  -> rotacao_do_dono (acorda)
  classe=chamado -> fila_do_dono (agrupa disparos repetidos em um chamado)
  classe=pulso   -> receptor_externo

# 6. Teste da regra
teste "CheckoutErrosAltos dispara":
  serie_entrada:
    requisicoes = 10/s constante por 80m
    erros       = 0 por 60m; depois 1/s (10%) por 20m
  em t=75m: alerta esperado ativo com gravidade critica   # dispara por volta de t=69m
  em t=65m: nenhum alerta                                 # 1 h ainda em 0,83%
teste "CheckoutErrosAltos tolera pico curto":
  erros = 0 por 60m; 1/s por apenas 3m; depois 0          # 1 h não passa de 0,5%
  nenhum alerta esperado
teste "CheckoutErrosAltos dispara em falha intermitente":
  erros = 0 por 60m; depois ciclos de 4m a 100% e 8m a 0%
  alerta esperado já no primeiro ciclo   # com "5% em 5m por 10m" nunca dispararia
teste "CheckoutSemTrafego dispara com processo vivo":
  requisicoes = 10/s por 60m; depois contador exposto e parado por 20m
  em t=75m: "CheckoutSemTrafego" ativo; "TelemetriaCheckoutAusente" e "CheckoutErrosAltos" inativos
teste "série some":
  requisicoes = 10/s por 60m; depois nenhuma amostra
  em t=75m: "TelemetriaCheckoutAusente" ativo
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 6 Monitoring Distributed Systems — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: sintoma versus causa, caixa-preta versus caixa-branca, cauda de latência, perguntas para regras de página, revisão de longo prazo.
- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 10 Practical Alerting from Time-Series Data — https://sre.google/sre-book/practical-alerting/ — embasa: duração mínima da condição, dados ausentes, separação entre regras e alvos, roteamento por severidade, sondas de caixa-preta, agrupamento, deduplicação e inibição.
- Julian, Mike, *Practical Monitoring*, cap. 3 Alerts, On-Call, and Incident Management (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403) — embasa: alertas acionáveis e combate à fadiga; confirmado por Ewaschuk e pelas orientações do Prometheus.
- Jinka, Preetam; Schwartz, Baron, *Anomaly Detection for Monitoring* (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403), cap. 5 — embasa: limites da detecção de anomalia em monitoramento. Esta regra ficou apoiada por conhecimento consolidado e pela ênfase em sintoma de Ewaschuk; tratar como menos confirmada.

**Artigos/papers**

- Ewaschuk, Rob, *My Philosophy on Alerting* — https://docs.google.com/document/d/199PqyG3UsyXlwieHaqbGiWVa8eMWi8zzAn0YfcApr8Q/mobilebasic — embasa: página urgente, importante, acionável e real; sintoma versus causa; alertas medidos no cliente; chamados, relatórios e responsabilização; playbooks curtos; revisão de páginas; exceções para causas.

**Blogs**

- Nenhum blog aberto neste tópico (charity.wtf e Increment não foram consultados).

**Sites/guias de referência**

- Prometheus, *Alerting* (boas práticas) — https://prometheus.io/docs/practices/alerting/ — embasa: alertar em sintomas, páginas só com ação, latência em um ponto, jobs em lote com dois ciclos, capacidade, metamonitoramento com sonda de ponta a ponta.
- Prometheus, *Alertmanager* — https://prometheus.io/docs/alerting/latest/alertmanager/ — embasa: agrupamento, inibição, silenciamento, roteamento, deduplicação e alta disponibilidade do roteador.
- Prometheus, *Alerting rules* — https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/ — embasa: estado pendente com duração mínima, histerese após cessar a condição, modelo de rótulos e anotações.
- PagerDuty, *Alerting Principles* — https://docs.pagerduty.com/ops-guides/incident-response-guide/alerting-principles — embasa: alerta só quando há ação, camadas de prioridade, conteúdo da notificação (título, métrica, impacto, resolução), teste de alertas e dados ausentes.
