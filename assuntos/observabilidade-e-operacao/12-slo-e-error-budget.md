---
assunto: observabilidade-e-operacao
topico: slo-e-error-budget
resumo: "Como escolher, documentar, aplicar e revisar metas de confiabilidade (SLO), separá-las de SLA contratual e usar o error budget como regra de decisão entre velocidade e estabilidade."
quando_ler: "ao definir a meta de confiabilidade de um serviço novo ou legado, ao redigir uma política de error budget, ao negociar SLA com cliente ou dependência, ou ao revisar um SLO que nunca é violado ou vive violado"
relacionados: [observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, observabilidade-e-operacao/24-revisao-de-prontidao-para-producao, observabilidade-e-operacao/25-metricas-operacionais-e-antipadroes, planejamento-e-requisitos, resiliencia-e-tolerancia-a-falhas]
---
# SLO, SLA e error budget

## Conceitos

**Vocabulário.**

- **SLI** (indicador): medida de um aspecto da qualidade percebida pelo usuário, expressa como proporção de eventos bons sobre eventos válidos. Como definir o indicador está em [SLI](./11-indicadores-de-nivel-de-servico.md); aqui o indicador é dado.
- **SLO** (objetivo): valor-alvo para um SLI, numa janela de tempo. Exemplo: "99,9% das requisições válidas terminam com sucesso e em menos de 300 ms, numa janela móvel de 28 dias". É uma ferramenta interna de decisão.
- **SLA** (acordo): promessa a um cliente com consequência definida (crédito, multa, rescisão) se não cumprida. Sem consequência, o nome correto é SLO. O texto jurídico e as penalidades ficam fora deste tópico.
- **Meta interna mais estrita**: o SLO interno fica acima do SLA, deixando margem para corrigir antes que o cliente seja afetado.
- **Error budget** (orçamento de erro): `1 − SLO`, convertido na unidade do indicador. É o volume de falha que a meta tolera na janela. Com SLO de 99,9% e 10 milhões de requisições na janela, o orçamento é de 10 mil requisições ruins. Em tempo, 99,9% em 30 dias equivale a cerca de 43 minutos de indisponibilidade total.

**Por que não 100%.**

1. O usuário não percebe a diferença entre níveis muito altos de confiabilidade: a experiência dele é limitada por rede, dispositivo e outros elos mais fracos que o serviço.
2. Cada nove adicional custa de forma crescente (redundância, isolamento de falhas, processos, tempo de engenharia) e tira capacidade de entregar funcionalidades. A ordem de grandeza costuma ser de uma ordem de magnitude por nove.
3. 100% impede mudar o sistema e ignora falhas fora do controle da equipe.
4. Alvo muito acima do necessário cria dependência implícita: os consumidores passam a contar com o desempenho real e qualquer queda posterior vira quebra de expectativa.

**O alvo é piso e teto.** Abaixo dele, o usuário sofre. Muito acima dele, a equipe gasta confiabilidade que poderia ser convertida em velocidade.

**Error budget como moeda.** O orçamento é gasto por dois tipos de consumo: falhas não planejadas (incidentes, regressões, dependências) e risco assumido de propósito (lançamentos, migrações, experimentos, manutenção). Enquanto há saldo, produto e engenharia podem assumir risco. Quando o saldo acaba, a prioridade muda para confiabilidade. O mecanismo é neutro: um sistema de medição objetivo decide se há saldo, retirando o debate subjetivo de "está estável o bastante?".

**Custo de cada nove (janela de 30 dias, indisponibilidade total equivalente).**

| SLO | Orçamento em tempo |
|---|---|
| 99% | cerca de 7,2 h |
| 99,5% | cerca de 3,6 h |
| 99,9% | cerca de 43 min |
| 99,95% | cerca de 22 min |
| 99,99% | cerca de 4,3 min |

Com 4 minutos por mês, nenhuma resposta humana a incidente cabe no orçamento: só automação de recuperação sustenta essa meta.

**Janela.**

- **Móvel**: acompanha a experiência do usuário, sem "reset" artificial no dia 1. Recomenda-se número inteiro de semanas (padrão: 28 dias) para que toda janela contenha o mesmo número de fins de semana.
- **Calendário** (mês, trimestre): combina com planejamento de negócio, relatórios e contratos, mas o saldo "renasce" no início do período e a previsão no meio dele é incerta.
- Janela curta corrige o rumo rápido e dá sinal ruidoso; janela longa suporta decisões estratégicas e esconde problemas por mais tempo. Padrão útil: janela móvel de 4 semanas para decisão, mais relatório semanal e trimestral.

**Dependências impõem um teto.** Uma dependência rígida (cuja falha derruba o serviço) soma a indisponibilidade dela à sua. Duas formas-limite:

- Falhas totalmente correlacionadas: indisponibilidade combinada aproxima o **máximo** das indisponibilidades.
- Falhas independentes: aproxima a **soma**.

A realidade fica entre os dois. Exemplo de teto: um serviço com três dependências rígidas independentes de 99,9% tem disponibilidade máxima de cerca de 99,7% se nada for mitigado (0,1% + 0,1% + 0,1%). Nenhum esforço interno supera esse teto sem mitigar as dependências.

**SLO composto e por classe.** Um serviço raramente tem uma só meta: pode ter SLOs distintos por jornada crítica, por classe de requisição (leitura, escrita, lote) e por classe de cliente. O número de SLOs deve ser o menor possível.

**SLO só vale com política.** Um SLO sem política de error budget acordada vira mais um KPI de relatório. A política é o compromisso formal que transforma a medida em decisão.

## Regras

1. **DEVE** partir da necessidade do usuário e do negócio, não do que o sistema já entrega nem do que é fácil medir. Porque: alvo derivado do desempenho atual cristaliza esforço insustentável ou frouxidão histórica.
2. **DEVE** definir SLO abaixo de 100% e expressar o orçamento resultante em eventos e em tempo. Porque: sem orçamento não há margem para mudar nem regra objetiva de decisão.
3. **DEVE** que cada SLO tenha um dono com autoridade para trocar velocidade por confiabilidade (em organização pequena, a liderança técnica; em maior, o responsável pelo produto). Porque: meta sem dono não dispara nenhuma ação.
4. **DEVE** escrever uma política de error budget com ações concretas e escalonamento, aprovada por produto, desenvolvimento e operação. Porque: se as três partes não concordam, o SLO ainda não está pronto.
5. **DEVE** registrar o SLO em documento versionado: autores, revisores, aprovadores, datas, descrição do serviço, objetivos e implementação dos indicadores, cálculo do orçamento e justificativa dos números. Porque: a justificativa permite contestar e revisar a meta.
6. **DEVE** contar a falha causada por dependência no orçamento do seu serviço. Porque: o usuário não distingue de quem é a culpa. Exceções recorrentes pela mesma causa indicam que o SLO está errado ou que falta investimento.
7. **DEVE** manter o SLO interno mais estrito que qualquer SLA e medir a conformidade com o SLA na janela contratual. Porque: a margem permite agir antes do descumprimento.
8. **DEVE** definir a janela e a forma de agregação junto com a meta. Porque: "99,9%" sem janela é ambíguo, e rajadas curtas somem em médias longas.
9. **DEVERIA** começar com meta mais frouxa e apertar com o tempo, não o contrário. Porque: relaxar uma meta já divulgada é politicamente caro; apertar é natural.
10. **DEVERIA** limitar-se a poucos SLIs por serviço (cinco ou menos) e eliminar o SLO que nunca influencia prioridades. Porque: excesso de metas dilui a atenção e a decisão.
11. **DEVERIA** definir o SLO de cima para baixo (o que o cliente precisa) e só depois verificar se as dependências permitem cumpri-lo. Porque: aritmética de baixo para cima produz metas que ninguém quer.
12. **DEVERIA** não superar de forma sistemática o SLO publicado; quando isso ocorrer, consumir a folga (lançamentos mais ousados, manutenção, exercícios de falha). Porque: confiabilidade acima do alvo vira expectativa e custo sem retorno.
13. **DEVERIA** medir também do lado do cliente quando métricas do servidor não capturam a experiência. Porque: o servidor pode estar "saudável" enquanto a jornada falha.
14. **DEVERIA** revisar o SLO contra dados de satisfação (chamados, reclamações, incidentes conhecidos): cada incidente sentido pelo usuário deve aparecer no indicador. Porque: é a calibração entre meta e dor real.
15. **EVITAR** escolher o SLO por arredondar para um número "bonito" sem análise de custo ou de risco. Porque: uma casa decimal pode custar uma ordem de magnitude.
16. **EVITAR** SLO tratado como penalidade da equipe. Porque: gera esconder incidentes e jogar com a métrica.
17. **EVITAR** propagar a meta de dependências sem mitigação. Porque: o teto matemático da dependência vira o teto do serviço.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço sem histórico de medição | Medir o indicador por 2 a 4 semanas, arredondar o resultado para uma meta inicial frouxa e marcar como provisória | Se há histórico, partir da necessidade do usuário e usar o histórico só para checar viabilidade |
| Escolher o alvo | Comparar custo de reduzir o orçamento com o valor de negócio recuperado (receita, retenção, custo de suporte) | Sem estimativa de valor, usar o nível mais baixo que o usuário não percebe |
| Escolher a janela | Móvel de 28 dias para decisão operacional, mais relatórios semanal e trimestral | Calendário quando o contrato ou o planejamento financeiro exigirem o mesmo período |
| Janela móvel produz sinal ruidoso em serviço de baixo tráfego | Alongar a janela ou agrupar eventos | Manter janela curta se o tráfego é alto e a reação precisa ser rápida |
| Cliente exige SLA | Fixar SLA mais frouxo que o SLO interno, definir quais requisições contam e como medir | Sem cliente externo, manter só SLO (não prometer nada com consequência) |
| Dependência rígida sem SLO adequado ao seu uso | Mitigar (ver abaixo) ou negociar meta compatível | Se não há como mitigar barato, reduzir outras fontes de queima para absorver as quedas dela |
| Falhas de dependências são independentes | Somar indisponibilidades para estimar o teto | Correlacionadas (infraestrutura compartilhada): usar o máximo como cota otimista e documentar a suposição |
| Saldo de orçamento sobrando de forma recorrente | Gastar: lançar mais rápido, aceitar risco, fazer exercício de falha; considerar apertar o SLO | Se o usuário reclama mesmo com saldo, o indicador está errado, não a meta |
| Saldo esgotado | Aplicar a política (ver exemplo) | Exceções só nas hipóteses previstas na política |
| Classes de cliente ou de requisição têm necessidades diferentes | SLO por classe, com oferta explícita de níveis de serviço para infraestrutura compartilhada | Uma classe só: SLO único e simples |
| SLO nunca é violado há vários ciclos | Apertar a meta, ou aposentar o SLO se não muda decisão | Se é violado sempre, relaxar ou corrigir o indicador, ou separar em meta aspiracional sem imposição |
| Introduzir SLO em sistema sem cultura | Começar por um serviço, uma jornada crítica e poucos SLIs; política simples; revisão mensal | Expandir só quando a primeira política foi exercida de fato |

**Mitigações de dependência (em ordem de custo típico):** retirar da rota crítica; degradar com resposta parcial; servir dado em cache desatualizado; ajustar timeouts e retentativas (falhar rápido às vezes é melhor); fragmentar para limitar o escopo da falha; replicar com failover automático; substituir por alternativa mais confiável; negociar meta que sirva ao uso.

> Nota (posição minoritária): parte das práticas de calibração sugere ancorar a meta inicial no desempenho histórico arredondado ("meta de partida"); a posição dominante é que isso serve só como linha de base e ponto de partida, nunca como justificativa, e que a meta final venha da necessidade do usuário.

> Nota (posição minoritária): há quem defenda que a política de orçamento dispense o congelamento total de mudanças e use apenas redistribuição de prioridade. A posição dominante mantém o congelamento como consequência padrão, com exceções explícitas, porque consequência vaga não muda comportamento.

## Checklist

**Ao planejar**

- [ ] O SLI do tópico anterior existe, é medido do ponto de vista do usuário e tem fonte confiável.
- [ ] O alvo foi derivado da necessidade do usuário e do valor de negócio, com o custo estimado de cada nove.
- [ ] A janela está definida (móvel em semanas inteiras, ou calendário com justificativa) e a agregação também.
- [ ] O teto imposto pelas dependências rígidas foi calculado, com suposição de correlação documentada.
- [ ] Cada dependência rígida tem meta compatível ou mitigação planejada.
- [ ] Existe um dono nomeado com autoridade para priorizar confiabilidade sobre funcionalidade.
- [ ] A política de error budget está escrita e aprovada por produto, desenvolvimento e operação.
- [ ] Está claro o que não conta no orçamento (tráfego de teste de carga, testes de segurança, erro de cliente) e o que conta (manutenção programada, falha de dependência).
- [ ] SLA, se houver, é mais frouxo que o SLO interno.
- [ ] A cadência de revisão está agendada (mensal no início, depois trimestral ou semestral).

**Ao revisar**

- [ ] Cada incidente sentido por usuários aparece como queima no orçamento; se não, o indicador tem lacuna.
- [ ] O orçamento foi gasto de forma consciente em algum momento; saldo sempre intacto indica meta frouxa.
- [ ] A política foi aplicada ao menos uma vez quando o orçamento acabou, sem exceções fora das hipóteses previstas.
- [ ] O documento do SLO tem datas de aprovação e revisão atuais.
- [ ] Nenhum SLO existe sem dono, sem política e sem influência em decisão.
- [ ] Mudanças de meta têm justificativa registrada e foram comunicadas aos consumidores.
- [ ] Há sinais de jogo com a métrica (exclusões crescentes, reclassificação de erros, health check que mascara falha).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Meta de 100% ou "sempre disponível" | Definir alvo abaixo de 100% com orçamento explícito |
| Meta nunca violada em muitos ciclos | Apertar, ou converter em saldo gasto (lançar mais rápido), ou aposentar |
| Meta sempre violada e ignorada | Relaxar ou corrigir o indicador; manter versão aspiracional sem imposição |
| Meta sem dono | Nomear dono com autoridade de priorização; sem dono, o SLO não deve existir |
| SLO sem política de orçamento | Escrever a política com ações e escalonamento antes de publicar o SLO |
| Equipe cria exceções a cada esgotamento | Tornar exceções fechadas e explícitas; recorrência da mesma causa vira item de confiabilidade |
| Misturar SLO e SLA, usando a mesma meta nos dois | Separar: SLO mais estrito, SLA com margem |
| Meta definida pelo desempenho atual | Rederivar da necessidade do usuário e usar o histórico só para checar viabilidade |
| Dezenas de SLOs por serviço | Reduzir para os que mudam decisões; manter o resto como painel |
| Disponibilidade medida como "servidor respondeu" | Medir pela jornada do usuário, de preferência também do lado do cliente |
| Erros do cliente (4xx) contados como falha do serviço, ou erros reais reclassificados como cliente | Definir explicitamente o que conta; revisar a classificação por amostragem |
| Qualidade de saúde com health check que retorna sucesso sempre | Verificar a funcionalidade real da jornada |
| Superar a meta pública por anos | Gastar o saldo ou aproximar a meta publicada da realidade antes que ela vire expectativa |
| SLO de dependência multiplicado ingenuamente entre zonas ou réplicas | Considerar correlação por infraestrutura compartilhada |
| Revisão que nunca acontece | Agendar calendário fixo; anexar a revisão a um ritual existente |
| Congelamento como punição | Escrever na política que o objetivo é proteger o cliente e equilibrar trabalho, não castigar |
| Pressão para ajustar a meta quando o orçamento acaba | Mudar meta só no ciclo de revisão, com justificativa, nunca no meio do esgotamento |

## Exemplo agnóstico

**Documento de SLO (esquema neutro)**

```
slo:
  nome: checkout-disponibilidade-e-latencia
  servico: checkout
  dono: <papel com autoridade de priorização>
  autores: [...]
  aprovadores: [produto, desenvolvimento, operacao]
  aprovado_em: 2026-01-10
  proxima_revisao: 2026-02-10     # mensal no início
  jornada: "finalizar compra"
  indicadores:
    - nome: sucesso
      bom: requisicoes com status de sucesso (excluindo erro causado pelo cliente)
      total: requisicoes validas
    - nome: latencia
      bom: requisicoes com duracao <= 300 ms
      total: requisicoes validas
  objetivos:
    - indicador: sucesso
      alvo: 99.9%
      janela: movel 28 dias
    - indicador: latencia
      alvo: 95%
      janela: movel 28 dias
  fora_do_orcamento: [teste de carga autorizado, teste de seguranca autorizado]
  conta_no_orcamento: [manutencao programada, falha de dependencia]
  teto_dependencias:
    - dep: autorizacao-de-pagamento (rigida)  meta_publicada: 99.95%
    - dep: catalogo                           meta_publicada: 99.9%
        mitigacao: servir copia local desatualizada de preco e disponibilidade (deixa de ser rigida)
    - dep: notificacoes (suave, fora do caminho critico)
    teto: 99.95%   # so a dependencia rigida; sem a mitigacao, 0.9995 x 0.999 = 99.85%, abaixo do alvo
  orcamento_proprio: 0.05%   # teto menos alvo: cerca de 20 min em 28 dias
  justificativa: "usuario nao percebe diferenca acima de 99.9%; custo estimado do proximo nove > valor recuperado"
  sla_cliente: 99.5% mensal, medido em calendario   # mais frouxo que o SLO interno
```

**Cálculo do orçamento e decisão**

```
funcao orcamento(slo, janela):
    total_eventos = contar_eventos_validos(janela)
    se total_eventos ausente OU total_eventos < MINIMO_PARA_DECIDIR:
        retornar indefinido, indefinido        # evita 0/0 e ruido de baixo trafego (ver topico 14)
    ruins_permitidos = (1 - slo) * total_eventos
    ruins_ocorridos  = contar_eventos_ruins(janela)
    saldo = ruins_permitidos - ruins_ocorridos
    queima_pct = ruins_ocorridos / ruins_permitidos
    retornar saldo, queima_pct

funcao decidir_release(queima_pct, tipo_mudanca):
    se queima_pct e indefinido:
        retornar "sem dados suficientes: decidir por revisao humana e abrir chamado de coleta"
    se queima_pct <= 1.0:                      # dentro do SLO
        retornar "liberar sob politica normal"
    se tipo_mudanca em {incidente_critico, correcao_de_seguranca}:
        retornar "liberar"                     # unica excecao do congelamento
    retornar "congelar ate voltar ao SLO"
```

**Política de error budget (resumo)**

```
objetivos:
  - proteger o cliente de violacoes repetidas
  - equilibrar trabalho de confiabilidade e de funcionalidade
nao_objetivos:
  - nao e penalidade
  - nao e parar mudanca por parar

se saldo >= 0 na janela:
    releases seguem a politica normal

se saldo < 0 na janela:
    congelar mudancas, exceto incidente critico e correcao de seguranca
    ate o servico voltar a ficar dentro do SLO
    trabalho de confiabilidade e obrigatorio se a causa foi:
        - bug de codigo ou erro de procedimento
        - dependencia rigida que poderia ser suavizada
        - erro mal classificado que escondia a queima
    funcionalidade pode continuar se a causa foi:
        - problema de rede da empresa inteira
        - outro servico, cuja equipe congelou os proprios releases
        - trafego fora de escopo (teste de carga ou de seguranca)
        - erro mal classificado que nao afetou usuario

se um incidente consumiu > 20% do orcamento da janela:
    postmortem obrigatorio com ao menos um item de prioridade maxima sobre os fatores contribuintes

se uma classe de incidente consumiu > 20% do orcamento do trimestre:
    item de prioridade maxima no planejamento do proximo trimestre

disputa sobre calculo ou sobre acao:
    escalar para a lideranca tecnica, que decide em definitivo
```

**Roteiro de adoção gradual**

```
1. Escolher um servico e sua jornada critica; listar usuarios, tarefas e dependencias
2. Escolher <= 5 indicadores faceis de medir (bons/total)
3. Medir 2 a 4 semanas; fixar meta inicial frouxa (arredondar a linha de base para baixo)
4. Calcular orcamento; obter aprovacao de produto, desenvolvimento e operacao
5. Escrever documento do SLO e politica; criar painel e relatorio
6. Revisao mensal contra dados de satisfacao: apertar, relaxar, corrigir indicador
7. Passar a revisao trimestral ou semestral quando estabilizar; so entao expandir a outros servicos
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 3 (Embracing Risk) — https://sre.google/sre-book/embracing-risk/ — embasa: por que não 100%, custo crescente por nove, error budget como incentivo compartilhado, tolerância ao risco, níveis de serviço para infraestrutura.
- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 4 (Service Level Objectives) — https://sre.google/sre-book/service-level-objectives/ — embasa: definições de SLI, SLO e SLA, escolha de alvos, poucos SLOs, começar frouxo, margem entre SLO interno e público, não superar o publicado.
- Beyer, Murphy, Rensin, Kawahara, Thorne (orgs.), *The Site Reliability Workbook*, cap. 2 (Implementing SLOs) — https://sre.google/workbook/implementing-slos/ — embasa: adoção gradual, janela móvel versus calendário, revisão de SLO, política de orçamento, documentação, dono do SLO, dependências.
- Beyer, Murphy, Rensin, Kawahara, Thorne (orgs.), *The Site Reliability Workbook*, cap. 3 (SLO Engineering Case Studies) — https://sre.google/workbook/slo-engineering-case-studies/ — embasa: SLO por classe de requisição, ciclo de revisão, exigências de adoção em escala.
- Beyer, Murphy, Rensin, Kawahara, Thorne (orgs.), *The Site Reliability Workbook*, apêndice (exemplo de política de error budget) — https://sre.google/workbook/error-budget-policy/ — embasa: estrutura da política, congelamento, hipóteses de exceção, limiar de 20% para postmortem.
- Hidalgo, *Implementing Service Level Objectives* (O'Reilly), caps. 4 a 6 e apêndice A (não aberto: citado por conhecimento consolidado; as páginas do editor responderam 403) — embasa: escolha de metas com estatística e histórico, uso de error budgets, obtenção de apoio da organização, política inicial, modelo de documento de SLO. Todas as regras atribuídas a este livro estão confirmadas pelo cap. 2 do Workbook acima.

**Artigos/papers**

- Hauer et al., *Meaningful Availability*, NSDI 2020 — https://www.usenix.org/conference/nsdi20/presentation/hauer — embasa: disponibilidade do ponto de vista do usuário e avaliação em múltiplas janelas para distinguir muitas quedas curtas de poucas longas (só o resumo da página foi aberto).
- Treynor et al., *The Calculus of Service Availability*, ACM Queue 2017 — https://queue.acm.org/detail.cfm?id=3096459 — não aberto (HTTP 403); não foi usado como base de nenhuma regra. O raciocínio sobre teto por dependências está baseado no blog de dependências abaixo.

**Blogs**

- Google Cloud, *Defining SLOs for services with dependencies (CRE Life Lessons)* — https://cloud.google.com/blog/products/devops-sre/defining-slos-for-services-with-dependencies-cre-life-lessons — embasa: dependência rígida versus suave, limites correlacionado (máximo) e independente (soma), definir o SLO de cima para baixo, lista de mitigações, falha de dependência continua contando.
- Google Cloud, *SRE fundamentals: SLIs, SLAs and SLOs* — https://cloud.google.com/blog/products/devops-sre/sre-fundamentals-slis-slas-and-slos — embasa: SLA como promessa com penalidade e mais frouxo que o SLO interno, escolher o menor nível de confiabilidade aceitável, não superar o alvo, definir quais requisições contam.

**Sites/guias de referência**

- OpenSLO — https://openslo.com/ — embasa: SLO como código, em formato declarativo neutro de fornecedor, versionado e validado em integração contínua (a página abre só a visão geral; campos do esquema não foram lidos).
