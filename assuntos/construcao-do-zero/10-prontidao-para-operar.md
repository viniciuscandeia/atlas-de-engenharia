---
assunto: "construcao-do-zero"
topico: "prontidao-para-operar"
resumo: "Fase 10 da construção do zero: o foco é tornar o sistema operável por quem não o escreveu antes de haver usuários (objetivo de nível de serviço com orçamento de erro, poucos alertas acionáveis, runbooks, restauração ensaiada, reversão ensaiada, plantão e limites de custo), aprofundando a telemetria mínima do esqueleto."
quando_ler: "com a primeira fatia em produção sem usuários, antes de marcar a data do lançamento e sempre que um serviço novo for receber tráfego real"
relacionados: [construcao-do-zero/02-requisitos-e-atributos-de-qualidade, construcao-do-zero/07-esqueleto-ambulante-com-pipeline, construcao-do-zero/09-primeira-fatia-vertical-com-testes, construcao-do-zero/11-lancamento, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/12-slo-e-error-budget, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/17-on-call, observabilidade-e-operacao/19-runbooks-e-automacao-operacional, observabilidade-e-operacao/24-revisao-de-prontidao-para-producao, resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo, ciclo-de-vida-dos-dados/10-estrategia-de-backup, entrega-continua/12-rollback-e-roll-forward]
---
# Fase 10: prontidão para operar

## Conceitos

**Foco desta fase.** Responder com evidência a quatro perguntas antes de haver usuário: como sabemos que está ruim para o usuário, quem é avisado e o que faz, como voltamos atrás, e como recuperamos os dados. A fase termina com uma revisão de prontidão curta, feita sobre o sistema em produção sem tráfego real.

**Esta fase não é o começo da operação.** O que já existe quando ela começa:

| Fase | O que já foi feito |
|---|---|
| 02 | Cenários de disponibilidade e latência com medida; restrição de custo; competência de operação do time |
| 04 | Plataforma escolhida pelo que o time consegue operar |
| 05 | Objetivos de perda máxima de dados e de tempo de recuperação com número |
| 07 | Implantação automatizada em produção; log estruturado com correlação; uma métrica; verificação de saúde |
| 08 | Trilha de auditoria; acesso a produção limitado; rotação de segredo ensaiada |
| 09 | Eventos de negócio instrumentados em cada fatia |

**Por que o aprofundamento vem aqui.** Antes da primeira fatia não há comportamento real cujo sucesso se possa medir. Depois do lançamento, cada lacuna é descoberta durante um incidente, com usuário esperando. As fatias restantes do escopo mínimo seguem em paralelo: prontidão ocupa parte do time, não o time todo.

**O que sai pronto.**

| Artefato | Forma mínima |
|---|---|
| Indicadores e objetivo de nível de serviço | Poucos indicadores na forma eventos bons sobre eventos válidos, para as interações críticas; objetivo abaixo de 100%; orçamento de erro calculado |
| Política de orçamento de erro | O que o time faz quando o orçamento acaba, combinado com produto |
| Alertas | Só os que exigem ação humana imediata, baseados em sintoma; cada um com runbook |
| Painel | Uma tela: os indicadores, o orçamento restante, a saúde das dependências |
| Runbooks | Um por alerta e um para cada operação manual arriscada |
| Recuperação de dados | Cópia de segurança automática e uma restauração ensaiada, com tempo medido |
| Reversão | Reversão de uma implantação ensaiada em produção, com tempo medido |
| Plantão e incidentes | Quem atende, como é acionado, como se escala, onde se registra |
| Proteções de dependência | Tempo limite em toda chamada externa; comportamento definido quando o terceiro cai |
| Limites de custo | Orçamento e alerta de gasto na conta de infraestrutura |
| Revisão de prontidão | Lista conferida, com lacunas aceitas registradas com dono e prazo |

**Fios que continuam aqui.** Segurança: alertas de segurança (falhas de autenticação em massa, acesso cruzado negado) entram no mesmo canal de plantão; o runbook de revogação de acesso e de rotação de segredo é parte do conjunto. Testes: restauração, reversão e alerta são testados de verdade, não por leitura; procedimento nunca executado não conta.

**Iteração.** Objetivos e alertas são hipóteses: são recalibrados com dados reais nas primeiras semanas depois do lançamento. Todo incidente devolve trabalho a esta fase (alerta que faltou, runbook errado, indicador que não viu o problema).

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| Quais sinais monitorar; sintoma e causa | [seleção de sinais de monitoramento](../observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento.md) |
| Indicador como razão de eventos bons sobre válidos | [indicadores de nível de serviço](../observabilidade-e-operacao/11-indicadores-de-nivel-de-servico.md) |
| Objetivo, orçamento de erro e política | [SLO e error budget](../observabilidade-e-operacao/12-slo-e-error-budget.md) |
| O que merece acordar alguém | [princípios de alertas](../observabilidade-e-operacao/13-principios-de-alertas.md) |
| Alertar pela velocidade de consumo do orçamento | [alertas baseados em SLO e taxa de queima](../observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima.md) |
| Sondas que exercitam o sistema de fora | [monitoramento sintético e de caixa-preta](../observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta.md) |
| Painéis para decisão operacional | [dashboards e visualização operacional](../observabilidade-e-operacao/10-dashboards-e-visualizacao-operacional.md) |
| Escala, carga e sustentabilidade do plantão | [on-call](../observabilidade-e-operacao/17-on-call.md) |
| Papéis, comunicação e severidade em incidente | [gestão de incidentes](../observabilidade-e-operacao/18-gestao-de-incidentes.md) |
| Procedimentos operacionais e sua automação | [runbooks e automação operacional](../observabilidade-e-operacao/19-runbooks-e-automacao-operacional.md) |
| Critérios para um serviço receber tráfego de produção | [revisão de prontidão para produção](../observabilidade-e-operacao/24-revisao-de-prontidao-para-producao.md) |
| Objetivos de recuperação e ensaio | [recuperação de desastre, RTO e RPO](../resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo.md) |
| Cópias, retenção e teste de restauração | [estratégia de backup](../ciclo-de-vida-dos-dados/10-estrategia-de-backup.md) |
| Voltar atrás ou corrigir para a frente | [rollback e roll-forward](../entrega-continua/12-rollback-e-roll-forward.md) |
| Prazo em toda chamada remota | [timeouts e propagação de prazos](../resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md) |
| Funcionar parcialmente quando a dependência cai | [degradação graciosa e fallbacks](../resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks.md) |
| Comportamento quando o fornecedor está fora | [indisponibilidade de terceiros](../integracao-e-legado/08-indisponibilidade-de-terceiros.md) |
| Orçamento, alerta e anomalia de gasto | [visibilidade, orçamentos e anomalias de custo](../custo-e-eficiencia/06-visibilidade-orcamentos-e-anomalias-de-custo.md) |
| Mexer em produção à mão com segurança | [intervenções manuais seguras em produção](../observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao.md) |

## Regras

1. **DEVE** definir poucos indicadores para as interações críticas do usuário, na forma eventos bons sobre eventos válidos, derivados dos cenários da fase 02. Porque: o que importa é a experiência do usuário, não a saúde de cada peça. Ver [indicadores de nível de serviço](../observabilidade-e-operacao/11-indicadores-de-nivel-de-servico.md).
2. **DEVE** fixar o objetivo abaixo de 100%, calcular o orçamento de erro e combinar com produto o que acontece quando ele acaba. Porque: objetivo sem consequência não orienta decisão entre entregar e estabilizar. Ver [SLO e error budget](../observabilidade-e-operacao/12-slo-e-error-budget.md).
3. **DEVE** começar com objetivos imperfeitos e recalibrá-los com dados reais, em vez de esperar o número certo. Porque: sem tráfego real não há como acertar de primeira, e não ter objetivo é pior.
4. **DEVE** alertar pessoas apenas por sintoma que o usuário sente e que exige ação imediata; o resto vai para painel ou fila. Porque: alerta sem ação possível ensina o time a ignorar alertas. Ver [princípios de alertas](../observabilidade-e-operacao/13-principios-de-alertas.md).
5. **DEVE** escrever um runbook para cada alerta, e disparar cada alerta de propósito ao menos uma vez. Porque: alerta nunca testado pode não tocar, e alerta sem instrução depende de quem escreveu o código.
6. **DEVE** ensaiar a restauração do banco a partir da cópia de segurança e medir o tempo contra os objetivos da fase 05. Porque: cópia nunca restaurada é só uma esperança. Ver [estratégia de backup](../ciclo-de-vida-dos-dados/10-estrategia-de-backup.md).
7. **DEVE** ensaiar em produção a reversão de uma implantação, incluindo o caso com migração de esquema. Porque: a reversão é usada sob pressão, o pior momento para descobrir que não funciona. Ver [rollback e roll-forward](../entrega-continua/12-rollback-e-roll-forward.md).
8. **DEVE** definir quem atende, por qual canal, em quanto tempo e para quem escala, com carga sustentável para o tamanho do time. Porque: "todo mundo olha" significa que ninguém é responsável. Ver [on-call](../observabilidade-e-operacao/17-on-call.md).
9. **DEVE** pôr tempo limite em toda chamada a dependência externa e decidir o comportamento do sistema quando ela falha. Porque: sem prazo, a lentidão de um terceiro esgota os recursos do sistema inteiro. Ver [timeouts e propagação de prazos](../resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md).
10. **DEVE** configurar orçamento e alerta de gasto na infraestrutura, com base na restrição de custo da fase 02. Porque: gasto fora do previsto só aparece na fatura se ninguém estiver olhando. Ver [visibilidade, orçamentos e anomalias de custo](../custo-e-eficiencia/06-visibilidade-orcamentos-e-anomalias-de-custo.md).
11. **DEVE** fazer uma revisão de prontidão antes de liberar tráfego real e registrar cada lacuna aceita com dono e prazo. Porque: lacuna conhecida e aceita é risco gerido; lacuna desconhecida é incidente. Ver [revisão de prontidão para produção](../observabilidade-e-operacao/24-revisao-de-prontidao-para-producao.md).
12. **DEVERIA** ter uma sonda que executa a interação crítica de fora, em intervalos regulares. Porque: com pouco tráfego, a ausência de erro não distingue "está bom" de "ninguém conseguiu usar". Ver [monitoramento sintético](../observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta.md).
13. **DEVERIA** manter um único painel pequeno, lido de cima para baixo: usuário, orçamento, dependências. Porque: painel que tenta mostrar tudo não responde à pergunta do plantão.
14. **EVITAR** alerta por uso de recurso (processador, memória) sem ligação com impacto no usuário. Porque: é causa possível, não sintoma; gera ruído.
15. **EVITAR** pilha de observabilidade maior do que o sistema: rastreamento distribuído, dezenas de painéis e coleta própria para uma única unidade com pouco tráfego. Porque: o custo de operar a telemetria não pode competir com o de operar o produto.
16. **EVITAR** deixar esta fase para "depois de ter usuários". Porque: o primeiro incidente acontece com os primeiros usuários, que são os mais difíceis de reconquistar.

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| a interação é crítica para o usuário (o fluxo central) | Indicador e objetivo próprios | Coberta pelo indicador geral de sucesso das requisições |
| o problema exige ação humana em minutos | Alerta que aciona o plantão, com runbook | Registro em fila para o horário de trabalho |
| o tráfego esperado é baixo no início | Sonda sintética da interação crítica, além da taxa de erro | Taxa de queima do orçamento basta |
| o time é pequeno demais para plantão contínuo | Plantão no horário do cliente, rodízio, e fora dele alerta só para queda total | Rodízio contínuo com escalonamento |
| o terceiro cai | Degradar: recusar só a operação que depende dele, com erro claro e repetível | Falhar a operação inteira, se não há parte útil sem ele |
| a restauração ensaiada excede o objetivo de recuperação | Mudar a estratégia de cópia ou renegociar o objetivo, antes do lançamento | Registrar o tempo medido |
| a lacuna de prontidão não afeta dado nem dinheiro | Aceitar com dono e prazo | Fechar antes de lançar |

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Rastreamento distribuído | Segunda unidade implantável, ou diagnóstico de latência que log e métrica não resolvem |
| Testes de carga | Lançamento não controlado, ou medição real acima de metade do limite do cenário de latência |
| Experimentos de falha injetada | Objetivo estável por um trimestre e mais de uma dependência crítica |
| Redundância entre regiões | Objetivo de recuperação que uma região não cumpre |
| Escalonamento automático | Carga variável medida que a capacidade fixa não atende ou desperdiça |
| Página pública de situação e comunicação de incidente a clientes | Primeiro cliente fora do piloto assistido |
| Análise formal pós-incidente | Primeiro incidente com impacto em usuário |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | Nenhum; se cair, sobe de novo |
| Produto pequeno (1 a 3 pessoas) | Um objetivo, dois ou três alertas, runbooks de uma página, uma restauração e uma reversão ensaiadas, rodízio semanal; cerca de 3 dias de parte do time |
| Sistema crítico ou regulado | Revisão formal de prontidão com área de operação, objetivos por interação, ensaio de recuperação de desastre com evidência, plantão em níveis, plano de continuidade, comunicação obrigatória de incidentes ao regulador prevista |

## Checklist

**Ao planejar**

- [ ] Os cenários de disponibilidade e latência da fase 02 e os objetivos de recuperação da fase 05 estão à mão?
- [ ] Há pelo menos uma fatia real em produção para medir?
- [ ] Está decidido quem do time cuida da prontidão enquanto as fatias restantes seguem?

**Ao revisar (critério para avançar)**

- [ ] Existe objetivo de nível de serviço com orçamento de erro calculado e política combinada com produto?
- [ ] Cada alerta que aciona pessoa corresponde a sintoma do usuário, tem runbook e foi disparado de propósito uma vez?
- [ ] Uma restauração foi executada e o tempo medido cabe no objetivo?
- [ ] Uma reversão de implantação foi executada em produção e o tempo foi medido?
- [ ] Há escala de plantão com nomes, canal e caminho de escalonamento?
- [ ] Toda chamada externa tem tempo limite e o comportamento em falha foi testado?
- [ ] Há orçamento e alerta de gasto configurados?
- [ ] Uma pessoa que não escreveu o código conseguiu seguir um runbook até o fim?
- [ ] A revisão de prontidão foi feita e as lacunas aceitas têm dono e prazo?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Dezenas de alertas, a maioria ignorada | Manter só os de sintoma com ação; o resto vira painel |
| Objetivo de 100% de disponibilidade | Fixar abaixo de 100% e calcular o orçamento |
| "Temos backup", nunca restaurado | Restaurar agora e medir |
| Reversão que só existe na documentação | Executar em produção antes de haver usuários |
| Plantão é "quem vir primeiro" | Escala nomeada, canal único, escalonamento |
| Runbook que diz "investigar" | Passos verificáveis: o que olhar, o que fazer, quando escalar |
| Chamada ao provedor de pagamento sem tempo limite | Prazo, erro repetível e teste do caminho de falha |
| Painel com quarenta gráficos | Uma tela: usuário, orçamento, dependências |
| Fatura de infraestrutura descoberta no fim do mês | Orçamento e alerta de gasto |
| Prontidão feita por lista preenchida, sem executar nada | Ensaiar: disparar, restaurar, reverter |

## Exemplo agnóstico

Continuação do sistema de locação de equipamentos (ficha no [índice](./INDICE.md)).

```
fase: 10 (dias 23 a 25 de 30)
divisao_do_time: 1 pessoa na prontidão; 2 nas fatias restantes (consultar_disponibilidade, cancelar_reserva)
operacoes_implementadas_ao_fim: 4 + 2 = 6 de 6

indicadores (2), das interações críticas:
  sucesso   = requisições de reserva e contrato sem erro do servidor / requisições válidas
  rapidez   = criações de reserva respondidas em até 800 ms / criações de reserva
objetivo (Q4): 99,5% de sucesso em janela de 30 dias corridos, que contém 25 dias de funcionamento das locadoras
               (300 por ano, fase 02)
  orçamento no piloto: 200 contratos/dia x 10 requisições x 25 dias = 50.000 requisições -> 0,5% = 250 falhas
  orçamento na meta de 12 meses: 2.000 x 10 x 25 = 500.000 -> 2.500 falhas
  objetivo de rapidez (Q3): 95% das criações de reserva em até 800 ms
politica_de_orcamento (ADR-009): esgotou o orçamento -> congela fatia nova até voltar ao objetivo; decisão do produto registrada

alertas_que_acionam_pessoa (2):
  1 taxa de queima: orçamento sendo consumido rápido o bastante para acabar em 2 dias
  2 sonda sintética: criar e cancelar reserva de teste a cada 5 minutos falhou 3 vezes seguidas
    (a sonda usa uma locadora de teste dedicada e fica fora dos indicadores e da métrica reservas_criadas)
  (segurança, mesmo canal, sem acordar ninguém: pico de acesso cruzado negado -> fila do dia seguinte)
runbooks (5): um por alerta (2) + restaurar banco + reverter implantação + desativar acesso de pessoa desligada (A6, fase 08)

ensaios (dia 25, em produção sem usuários):
  restauração do banco a partir da cópia: 40 minutos (objetivo: 4 horas); perda máxima configurada: 1 hora
  reversão da implantação anterior, com migração compatível: 7 minutos
  provedor de pagamento simulado fora do ar: criar_reserva responde pagamento_indisponivel em 3 s (tempo limite);
    consultar continua funcionando; registrar_devolucao encerra o contrato e deixa a cobrança pendente
  alerta 2 disparado de propósito: aviso chegou ao plantão 1 minuto depois da terceira falha da sonda

plantao: rodízio semanal entre as 3 pessoas; horário comercial das locadoras; fora dele só o alerta 2
custo: orçamento de R$ 1.500 por mês; alerta de gasto em 80% = R$ 1.200
revisao_de_prontidao: 2 lacunas aceitas -> sem página pública de situação (dono: produto, rever fora do piloto);
                      sem teste de carga (pico previsto de 1,7 requisição por segundo; rever com 25 locadoras)
```

Depois desta fase o projeto tem 9 registros de decisão (ADR-001 a ADR-009).

## Referências

**Livros**

- Google, *Site Reliability Engineering*, cap. 6 ("Monitoring Distributed Systems") — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: os quatro sinais (latência, tráfego, erros, saturação); sintoma e causa; todo acionamento deve ser urgente, acionável e exigir inteligência humana; manter o monitoramento simples.
- Google, *Site Reliability Engineering*, cap. 32 ("The Evolving SRE Engagement Model") — https://sre.google/sre-book/evolving-sre-engagement-model/ — embasa: revisão de prontidão para produção como verificação, antes de assumir um serviço, de aspectos como arquitetura e dependências, instrumentação e monitoramento, resposta a emergências, capacidade e gestão de mudanças; vantagem de envolver operação cedo.
- Google, *The Site Reliability Workbook*, cap. 2 ("Implementing SLOs") — https://sre.google/workbook/implementing-slos/ — embasa: indicador como razão de eventos bons sobre o total; objetivo abaixo de 100%; política de orçamento de erro combinada entre as partes; começar com objetivos imperfeitos e refinar.

**Artigos/papers**

- Pete Hodgson, "Domain-Oriented Observability" (martinfowler.com, 2019) — https://martinfowler.com/articles/domain-oriented-observability.html — embasa: instrumentar eventos de negócio como conceito de primeira classe do código, separado do detalhe de log e métrica, e testável.

**Sites/guias de referência**

- AWS Well-Architected, "Operational Readiness Reviews (ORR)" — https://docs.aws.amazon.com/wellarchitected/latest/operational-readiness-reviews/wa-operational-readiness-reviews.html — embasa: revisão de prontidão como lista de perguntas derivada de incidentes passados, aplicada antes do lançamento e ao longo da vida do serviço, para encontrar lacunas de operação.
