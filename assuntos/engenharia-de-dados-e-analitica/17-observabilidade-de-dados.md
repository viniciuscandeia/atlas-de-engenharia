---
assunto: engenharia-de-dados-e-analitica
topico: observabilidade-de-dados
resumo: "Monitorar a saúde de cada conjunto de dados publicado (atualidade, volume, distribuição, schema, linhagem), definir objetivos de nível de serviço de dados, alertar de forma acionável e conduzir incidentes de dados até o pós-incidente."
quando_ler: "ao publicar um conjunto de dados para consumidores, ao definir atualidade e completude esperadas, ao desenhar alertas de pipeline ou ao tratar um dado atrasado ou incorreto em produção"
relacionados: [engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/18-testes-de-pipelines-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, engenharia-de-dados-e-analitica/20-linhagem-de-dados, engenharia-de-dados-e-analitica/21-catalogo-metadados-e-propriedade-de-dados, engenharia-de-dados-e-analitica/06-orquestracao-de-pipelines, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, observabilidade-e-operacao, ia-como-componente, banco-de-dados]
---
# Observabilidade de dados e gestão de incidentes de dados

## Conceitos

**Observabilidade de dados** é a capacidade de saber, a qualquer momento e sem inspeção manual, se um conjunto de dados publicado está utilizável: chegou a tempo, tem o volume esperado, tem valores plausíveis e a estrutura combinada. Ela observa o **produto** (o dado), não apenas o **processo** (o job). Um job pode terminar com sucesso e entregar uma tabela vazia, duplicada ou desatualizada; a observabilidade de dados existe para esse caso.

Diferença para os tópicos vizinhos:

- Observabilidade geral (métricas, logs, traces, SLO de serviços, resposta a incidentes) está em [observabilidade-e-operacao](../observabilidade-e-operacao/). Aqui se aplica o mesmo raciocínio ao dado como entidade.
- As **regras** de qualidade (o que é um valor válido, quando pôr em quarentena) estão em [16-qualidade-de-dados](./16-qualidade-de-dados.md). Aqui se trata de **monitorar continuamente o resultado** dessas regras e de sinais que não exigem regra escrita.
- Testes antes do deploy estão em [18-testes-de-pipelines-de-dados](./18-testes-de-pipelines-de-dados.md). Observabilidade cobre o que acontece **depois**, com dados reais variando todo dia.

**Sinais (os cinco pilares).** Cada conjunto de dados é observado por cinco famílias de sinal:

| Sinal | Pergunta | Exemplo de métrica |
|---|---|---|
| Atualidade | Os dados estão recentes? | Idade do registro mais novo; atraso entre o evento e a disponibilidade |
| Volume | Chegou tudo que se esperava? | Linhas por partição ou janela; bytes gravados |
| Distribuição (conteúdo) | Os valores são plausíveis? | Percentual de nulos, de únicos, faixa mín/máx, média, cardinalidade |
| Schema | A estrutura mudou? | Colunas adicionadas, removidas, tipo alterado, quem alterou e quando |
| Linhagem | Quem depende de quem? | Grafo de origens e consumidores, com responsáveis |

Atualidade, volume, distribuição e schema são **sinais detectores**; a linhagem é o **sinal de impacto e de causa**: diz o que quebrou a jusante e onde procurar a origem a montante (ver [20-linhagem-de-dados](./20-linhagem-de-dados.md)).

**Indicador, objetivo e acordo.**

- **SLI de dados**: medição objetiva do que o consumidor percebe (ex.: idade do dado na camada de consumo).
- **SLO de dados**: meta sobre o SLI (ex.: "idade menor que 60 minutos em 99% das verificações de um mês").
- **SLA de dados**: compromisso formal com consequências, construído sobre os SLOs. Só se assume SLA onde há dono e capacidade de cumprir.
- **Orçamento de erro**: 1 menos o SLO; define quanto desvio é tolerável antes de priorizar confiabilidade sobre entrega de funcionalidade.

**Indisponibilidade de dados (data downtime).** Período em que os dados estão ausentes, incompletos, incorretos ou atrasados. É a métrica de disponibilidade do ponto de vista do consumidor, análoga ao tempo fora do ar de um serviço.

**Métricas de incidente.**

- **TTD** (tempo até detectar): do início real do problema até o alerta.
- **TTR** (tempo até resolver): da detecção até o dado correto estar disponível de novo.
- **Indisponibilidade estimada** = incidentes × (TTD + TTR). Reduzir TTD costuma render mais que reduzir TTR, porque o dano cresce enquanto o problema está invisível.
- **Taxa de detecção por consumidor**: fração dos incidentes que o consumidor percebeu antes da equipe de dados. É o indicador mais honesto da maturidade; a meta é zero.

**Detecção por limite fixo versus anomalia.**

- **Limite fixo (regra declarativa)**: valor ou expressão definidos por humanos ("atualidade menor que 2 h", "chave nunca nula"). Previsível, explicável, exige conhecimento do domínio.
- **Detecção de anomalia**: compara a métrica de hoje com o comportamento histórico (sazonalidade semanal, tendência) e sinaliza desvio. Cobre o que ninguém pensou em escrever, mas gera falso positivo e precisa de histórico e ajuste de sensibilidade.

**Como as métricas são produzidas.** Padrão consolidado na literatura: calcular, a cada nova carga, um conjunto de **métricas por partição** (contagem, completude, número de valores distintos, estatísticas de colunas), guardá-las numa tabela de séries temporais e aplicar verificações e detecção de anomalia **sobre a série de métricas**, nunca varrendo o dado inteiro de novo. O cálculo incremental (combinar o estado da partição nova com o acumulado) mantém o custo proporcional ao dado novo.

## Regras

1. **DEVE** monitorar, para todo conjunto de dados publicado a consumidores, no mínimo: atualidade, volume, schema e um alerta de "job não executou". Porque: são sinais baratos, sem regra de domínio, que capturam a maior parte dos incidentes reais.
2. **DEVE** medir atualidade na **camada de consumo** (a tabela ou visão que o consumidor lê), não na ingestão nem no fim do job. Porque: o dado pode estar fresco na origem e velho onde é usado; sucesso de job é um indicador fraco do que o consumidor percebe.
3. **DEVE** atribuir um dono (time com responsável resolvível) e um canal de aviso a cada conjunto de dados monitorado. Porque: alerta sem dono não é tratado; veja [21-catalogo-metadados-e-propriedade-de-dados](./21-catalogo-metadados-e-propriedade-de-dados.md).
4. **DEVE** derivar o limiar de atualidade da necessidade do consumidor e da cadência da fonte, nunca do que o pipeline consegue hoje. Porque: um objetivo de 5 minutos é inviável com fonte horária, e um objetivo derivado do desempenho atual não protege ninguém.
5. **DEVE** definir objetivo de atualidade e de completude por conjunto de dados (ou por camada de criticidade) como SLO, com janela de medição e meta percentual. Porque: "o mais fresco possível" não é verificável nem priorizável.
6. **DEVE** usar tempo em UTC e definir se a atualidade é baseada em **idade** (agora menos o maior timestamp) ou em **atraso** (evento até disponibilidade). Porque: fuso e definição ambígua produzem alertas falsos e disputas de medição. Idade serve a dados contínuos; atraso serve a lotes com marca d'água.
7. **DEVE** tratar **atualidade parcial** como falha: verificar por partição ou por fatia (tenant, região, fonte), não só o máximo global. Porque: uma fonte parada some na média de uma fonte viva.
8. **DEVE** comparar volume contra a expectativa por **janela comparável** (mesmo dia da semana, mesma hora) e não contra o dia anterior. Porque: sazonalidade semanal faz domingos "anômalos" toda semana.
9. **DEVE** classificar alertas por severidade com ação definida para cada nível (acordar alguém, abrir ticket, só registrar). Porque: alerta sem ação definida vira ruído.
10. **DEVE** alertar sobre **taxa sustentada de violação** (queima do orçamento de erro) em duas janelas, longa e curta, com limiar derivado da meta ([taxa de queima](../observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima.md)). Em lote com poucas verificações por dia, alertar pelo prazo de entrega perdido. Porque: a janela longa filtra oscilação breve e a curta encerra o alerta quando o problema passa; duração mínima atrasa sem relação com o orçamento, e taxa sobre meia dúzia de amostras não significa nada.
11. **DEVE** associar cada alerta a um runbook curto: o que significa, como confirmar, de onde costuma vir, quem decide. Porque: reduz TTR e permite que quem está de plantão não conheça o pipeline.
12. **DEVE** executar análise de impacto a jusante (via linhagem) no momento do incidente e antes de mudanças de schema. Porque: sem o grafo, a lista de afetados é adivinhada e a comunicação sai incompleta.
13. **DEVE** comunicar o incidente aos consumidores afetados **proativamente**, no canal onde eles trabalham, com estado, impacto, previsão e próxima atualização. Porque: o custo do dado errado cresce a cada decisão tomada sobre ele.
14. **DEVE** sinalizar o estado do dado na própria camada de consumo quando possível (marca de "atrasado" ou "em investigação", data de última atualização visível). Porque: nem todo consumidor lê o canal de avisos.
15. **DEVE** registrar todo incidente com: horário real de início, detecção, resolução, causa raiz, quem percebeu primeiro e ação corretiva. Porque: sem registro não há TTD, TTR nem tendência.
16. **DEVE** conduzir pós-incidente sem culpados para incidentes acima de um limiar de severidade, com ação corretiva que vire teste, regra ou monitor. Porque: o incidente só paga a si mesmo se o mesmo defeito for impossível de repetir sem aviso.
17. **DEVERIA** combinar limite fixo para o que é conhecido e crítico com detecção de anomalia para o amplo e desconhecido. Porque: cada um cobre a lacuna do outro.
18. **DEVERIA** guardar as métricas de cada carga como série temporal consultável (por partição, por execução). Porque: é o insumo de anomalia, de investigação e de relatório de SLO.
19. **DEVERIA** emitir, a cada execução, eventos padronizados de início e fim com entradas, saídas e métricas de dados, e consolidá-los num repositório de metadados. Porque: alimenta linhagem e impacto sem instrumentação específica por ferramenta.
20. **DEVERIA** calcular métricas de forma incremental por partição. Porque: varrer a tabela inteira a cada carga custa e atrasa o próprio pipeline.
21. **DEVERIA** priorizar monitoramento por criticidade (camadas de consumo e conjuntos com muitos dependentes primeiro). Porque: cobertura uniforme dilui atenção e gera ruído.
22. **DEVERIA** revisar mensalmente a taxa de alertas acionáveis e desativar ou ajustar os que não geraram ação. Porque: fadiga de alerta faz a equipe ignorar o alerta que importa.
23. **EVITAR** limiar de anomalia ligado em tudo sem histórico mínimo ou sem ajuste. Porque: gera falsos positivos até o modelo aprender sazonalidade, e a equipe aprende a ignorar.
24. **EVITAR** monitorar somente sucesso ou fracasso do job. Porque: pipelines "verdes" entregam dado errado.
25. **EVITAR** prometer SLA sem dono, sem capacidade de medir e sem plano de escalonamento. Porque: SLA que não se mede é promessa vazia e desgasta confiança.
26. **EVITAR** alertar a equipe de dados e a de plataforma pelo mesmo sintoma sem roteamento definido. Porque: dois times assumem que o outro agiu.
27. **EVITAR** reprocessar silenciosamente para "consertar" o dado sem avisar. Porque: consumidores que já usaram o valor antigo não sabem que ele mudou; ver [07-backfill-e-reprocessamento](./07-backfill-e-reprocessamento.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Regra conhecida e crítica (chave única, atualidade contratada, valor obrigatório) | Limite fixo com severidade alta | Anomalia ou observar sem alertar |
| Métrica sazonal ou de variação natural (volume diário, média de valor) | Detecção de anomalia com baseline por dia da semana e hora | Limite fixo largo, revisado periodicamente |
| Conjunto novo, sem histórico | Limites fixos e só os sinais básicos; ligar anomalia após semanas de histórico | Anomalia desde o início só em modo "observar" |
| Conjunto com muitos dependentes ou usado em decisão financeira ou regulatória | SLO explícito, alerta por queima de orçamento, runbook, dono e escalonamento | Monitor básico com aviso em canal |
| Dado contínuo ou quase em tempo real | Atualidade por idade; verificação a cada poucos minutos | — |
| Dado em lote | Atualidade por atraso e por horário de término esperado; verificar em frequência compatível (ex.: metade do período do SLO) | — |
| Fonte atualiza menos frequentemente que o SLO pedido | Renegociar o SLO ou mudar a ingestão | Nunca prometer atualidade que a fonte não permite |
| Incidente detectado | Parar propagação (pausar cargas dependentes ou marcar dado como suspeito), medir impacto via linhagem, comunicar, depois corrigir | Corrigir sem comunicar só se não houver consumidor ainda |
| Dado incorreto já consumido | Avisar com intervalo afetado, valor correto e quem deve refazer análise | Aviso genérico não basta |
| Alerta sem ação nas últimas revisões | Remover, rebaixar ou agrupar | Manter e documentar a ação |
| Alerta de mesma causa em vários conjuntos | Agrupar pela origem comum e notificar uma vez com lista de afetados | Cada conjunto alertando separado |
| Mudança de schema planejada | Aviso prévio aos consumidores via linhagem e contrato ([19-contratos-de-dados](./19-contratos-de-dados.md)) | Tratar como incidente se for não planejada |

> Nota (posição minoritária): parte da literatura defende detecção de anomalia por aprendizado como padrão ("zero configuração") e regra declarativa como complemento. A posição dominante em engenharia, adotada aqui, é o inverso para dados críticos: regra explícita para o que importa, anomalia para ampliar cobertura. Para dados críticos, falsos positivos e falta de explicabilidade pesam mais que a economia de escrever regras.

> Nota (posição minoritária): alguns autores tratam "distribuição" como o pilar chamado de qualidade, e há quem exclua linhagem da lista de sinais. Este tópico mantém os cinco sinais porque linhagem é o que viabiliza impacto e causa raiz.

## Checklist

**Ao planejar**

- [ ] Todo conjunto de dados publicado tem dono, canal de aviso e nível de criticidade.
- [ ] Sinais mínimos definidos: atualidade, volume, schema, execução do job, mais regras de qualidade do tópico anterior.
- [ ] SLO de atualidade e de completude definido por conjunto ou camada, com janela, meta e ponto de medição (camada de consumo).
- [ ] Definição de atualidade escolhida (idade ou atraso) e fuso em UTC.
- [ ] Limiar derivado da necessidade do consumidor e da cadência da fonte.
- [ ] Decisão de limite fixo versus anomalia registrada por métrica.
- [ ] Métricas por partição guardadas como série temporal.
- [ ] Linhagem disponível para análise de impacto a jusante.
- [ ] Severidades, roteamento, escalonamento e runbook definidos.
- [ ] Modelo de comunicação aos consumidores definido (canal, modelo de mensagem, quem envia).
- [ ] Processo de pós-incidente e registro (início, detecção, resolução, causa).

**Ao revisar**

- [ ] Há atualidade medida onde o consumidor lê, não só no fim do job?
- [ ] Há verificação por partição ou fatia, e não só global?
- [ ] Comparação de volume respeita sazonalidade?
- [ ] Cada alerta tem ação, dono e runbook; alertas sem ação nos últimos meses foram revistos?
- [ ] Alertas de mesma causa estão agrupados?
- [ ] Os incidentes recentes têm TTD, TTR, causa e ação corretiva registrados?
- [ ] Quantos incidentes o consumidor percebeu antes da equipe?
- [ ] Mudanças de schema passam por análise de impacto?
- [ ] Reprocessamentos foram comunicados aos consumidores afetados?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consumidor avisa a equipe de dados sobre dado errado | Criar monitor para esse sinal; medir taxa de detecção por consumidor |
| Pipeline "verde" com tabela vazia ou duplicada | Adicionar verificação de volume e de unicidade na camada de consumo |
| Atualidade medida só na ingestão | Medir na camada de consumo, por partição |
| Alertas disparam por qualquer desvio e a equipe silencia o canal | Severidade, taxa de queima em duas janelas, agrupamento, revisão mensal |
| Anomalia de volume dispara todo domingo ou feriado | Baseline por dia da semana, calendário de exceções |
| Limiar de atualidade copiado do tempo de execução atual | Derivar da necessidade do consumidor e da fonte |
| SLA prometido sem medição nem dono | Rebaixar a SLO interno até haver medição e responsável |
| Incidente resolvido mas ninguém sabe quem foi afetado | Registrar impacto por linhagem; comunicar lista de afetados |
| Comunicado só quando o problema já foi corrigido | Comunicar na detecção, atualizar em intervalo fixo, fechar com resumo |
| Correção silenciosa de dado já publicado | Registrar versão, intervalo afetado e avisar os consumidores |
| Mesmo incidente repete a cada poucas semanas | Pós-incidente com ação que vira monitor, teste ou contrato |
| Mudança de schema derruba consumidores | Aviso prévio via linhagem, contrato versionado, monitor de schema |
| Um alerta por tabela quebrada, dezenas no mesmo minuto | Agrupar por origem comum; priorizar alerta da raiz |
| Cobertura uniforme de todo conjunto, inclusive os sem uso | Priorizar por dependentes e criticidade; desativar monitores de dados sem consumidor |
| Medir TTD somente quando a equipe detectou | Registrar o início real do problema, inclusive quando o consumidor avisou |

## Exemplo agnóstico

Esquema neutro de métricas por execução e de SLO; pseudocódigo das verificações.

```text
-- Métricas por partição, uma linha por (conjunto, partição, execução)
metrica_dataset(
  conjunto, particao, executado_em_utc,
  linhas, bytes, nulos_chave, distintos_chave,
  maior_timestamp_evento, hash_schema
)

-- SLO por conjunto
slo_dataset(
  conjunto, ponto_medicao = "camada_consumo",
  sli = "idade_do_dado_minutos",
  limite = 60, meta_percentual = 99.0, janela_dias = 30,
  completude_min = 0.995, dono, canal, criticidade
)
```

```text
funcao verificar(conjunto, agora_utc):
  slo = carregar_slo(conjunto)
  m   = ultima_metrica(conjunto)

  // 1. atualidade por idade, por fatia
  para cada fatia em fatias(conjunto):
    idade = agora_utc - maior_timestamp_evento(conjunto, fatia)
    registrar_sli(conjunto, fatia, idade <= slo.limite)

  // 2. volume contra baseline sazonal (mesmo dia da semana e hora)
  esperado = mediana(linhas das ultimas 8 semanas, mesmo dia/hora)
  desvio   = abs(m.linhas - esperado) / max(esperado, 1)
  se desvio > tolerancia(conjunto):  alerta("volume", severidade = slo.criticidade)

  // 3. schema
  se m.hash_schema != ultimo_hash_aprovado(conjunto):
    alerta("schema", severidade = alta, incluir = autor_da_mudanca)

  // 4. queima de orçamento, por fatia
  se conjunto.em_lote:
    se agora_utc > slo.prazo_entrega e particao do dia não publicada:
      alerta("prazo_perdido", severidade = slo.criticidade)
  senao para cada fatia:
    limiar = 14.4 * (1 - slo.meta)             // consome 2% do orçamento de 30 dias em 1 h
    se taxa_violacao(fatia, 1 h) > limiar e taxa_violacao(fatia, 5 min) > limiar:
      alerta("queima_orcamento", severidade = critica)
    // com verificação a cada 5 min há 12 amostras por hora: uma violação já passa do limiar de meta alta;
    // verificar a cada minuto ou exigir contagem mínima de violações

  // 5. pipeline parado
  se agora_utc - m.executado_em_utc > 2 * intervalo_esperado(conjunto):
    alerta("sem_execucao", severidade = critica)

funcao ao_alertar(alerta):
  afetados = jusante(alerta.conjunto)          // via linhagem
  abrir_incidente(alerta, dono, afetados, runbook)
  notificar(afetados.consumidores, "dado atrasado/suspeito: impacto, previsão, próxima atualização")
  marcar_na_camada_de_consumo(alerta.conjunto, "em_investigacao")

funcao ao_resolver(incidente):
  registrar(inicio_real, detectado_em, resolvido_em, causa, quem_percebeu_primeiro)
  se houve reprocessamento: notificar(afetados, intervalo_corrigido, valores_alterados)
  agendar_posincidente(incidente)  // ação corretiva vira monitor, teste ou contrato
```

Mensagem ao consumidor (modelo): conjunto afetado; desde quando; o que está errado ou atrasado (atrasado, incompleto, incorreto); quais relatórios ou serviços dependem dele; o que fazer enquanto isso (não usar, usar com ressalva); previsão e horário da próxima atualização; quando for corrigido, o intervalo de dados refeitos.

## Referências

**Livros**

- Barr Moses, Lior Gavish, Molly Vorwerck, *Data Quality Fundamentals*, capítulos sobre confiança nos dados, pilares de observabilidade, SLAs e gestão de incidentes — https://www.oreilly.com/library/view/data-quality-fundamentals/9781098112035/ (página da editora não aberta: acesso negado; citado por conhecimento consolidado) — embasa: pilares, indisponibilidade de dados, TTD/TTR, SLAs de dados; as definições de pilares, indisponibilidade de dados e TTD/TTR foram confirmadas na fonte aberta de blog abaixo.
- Joe Reis, Matt Housley, *Fundamentals of Data Engineering*, capítulos sobre DataOps e ciclo de vida (monitoramento, observabilidade) — https://www.oreilly.com/library/view/fundamentals-of-data/9781098108298/ (página da editora não aberta: acesso negado; citado por conhecimento consolidado) — embasa: observabilidade e monitoramento como prática de DataOps; confirmado em parte pelas fontes abertas de SLO de dados abaixo.

**Artigos/papers**

- Sebastian Schelter et al., *Automating Large-Scale Data Quality Verification*, PVLDB 11(12), 2018 — https://www.vldb.org/pvldb/vol11/p1781-schelter.pdf — embasa: testes de unidade para dados, cálculo incremental de métricas por partição, sugestão de restrições e detecção de anomalia sobre séries de métricas (texto aberto, só a estrutura de seções pôde ser lida com fidelidade).

**Blogs**

- Monte Carlo, *What is data observability* — https://montecarlo.ai/blog-what-is-data-observability — embasa: cinco pilares (atualidade, qualidade/distribuição, volume, schema, linhagem), definição de data downtime, TTD e TTR como métricas, estimativa de indisponibilidade anual (a posição de que "distribuição" equivale ao pilar de qualidade vem desta fonte).
- dbt Labs, *Data product SLAs and SLOs* — https://www.getdbt.com/blog/data-product-slas-and-slos — embasa: SLA, freshness e completeness por caso de uso, dono do produto de dados, alertas em camadas, runbooks, dashboards e comunicação de violações; verificar com frequência compatível com o SLA.
- OneUptime, *How to Build Freshness SLOs* — https://oneuptime.com/blog/post/2026-01-30-freshness-slos/view — embasa: SLI de atualidade por idade versus por atraso, medição na camada de consumo, alertas por taxa de queima, limiares por caso de uso, armadilhas (fuso, atualidade parcial).

**Sites/guias de referência**

- OpenLineage, documentação (visão geral) — https://openlineage.io/docs/ — embasa: modelo de dataset, job e run, facets como metadados atômicos extensíveis.
- OpenLineage, especificação (`OpenLineage.md`) — https://github.com/OpenLineage/OpenLineage/blob/main/spec/OpenLineage.md — embasa: eventos de execução com início e fim (START, COMPLETE, FAIL, ABORT), facets padrão de schema, métricas de qualidade, asserções de qualidade e estatísticas de saída.
