---
assunto: observabilidade-e-operacao
topico: metricas-operacionais-e-antipadroes
resumo: "Como medir a própria operação sem se enganar (tempos de incidente, estabilidade, saúde do plantão, cobertura de SLO, qualidade de alertas, maturidade) e catálogo de antipadrões de observabilidade com sinais de alerta para revisão de projeto."
quando_ler: "ao definir metas ou painéis de desempenho operacional, ao propor MTTR ou contagem de incidentes como indicador, ao revisar um projeto de observabilidade ou ao diagnosticar por que a operação não melhora apesar de muita telemetria"
relacionados: [observabilidade-e-operacao/01-fundamentos-de-observabilidade-e-operabilidade, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/10-dashboards-e-visualizacao-operacional, observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, observabilidade-e-operacao/12-slo-e-error-budget, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima, observabilidade-e-operacao/17-on-call, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, observabilidade-e-operacao/22-toil, observabilidade-e-operacao/24-revisao-de-prontidao-para-producao]
---
# Métricas da operação e antipadrões de observabilidade

## Conceitos

**Para que serve medir a operação.** Métrica operacional existe para apoiar uma decisão: onde investir, se uma mudança de processo ajudou, se o plantão é sustentável, se o serviço está confiável. Métrica sem decisão associada é decoração. Antes de escolher qualquer número, escreva a pergunta que ele responde e o que será feito se ele subir ou cair.

**Famílias de métricas.**

| Família | Pergunta que responde | Exemplos |
|---|---|---|
| Confiabilidade percebida | O usuário está sendo bem servido? | Atingimento de SLO, consumo de error budget, minutos de indisponibilidade ponderados por impacto |
| Ciclo de vida do incidente | Onde o tempo se perde numa resposta? | Tempo de detecção, de reconhecimento, de mitigação, de recuperação, por etapa |
| Entrega e estabilidade | Entregamos rápido sem quebrar? | Vazão: tempo de espera de mudança, frequência de implantação, tempo de recuperação de implantação falha. Instabilidade: taxa de falha de mudança, taxa de retrabalho de implantação |
| Saúde do plantão | A carga humana é sustentável? | Incidentes por turno, páginas por turno, tempo fora do horário, proporção de páginas acionáveis |
| Qualidade da observabilidade | A telemetria ajuda a decidir e depurar? | Cobertura de SLO, proporção de alertas acionáveis, alertas sem dono, tempo até achar a causa provável, frescor dos dados |

**Siglas de tempo (MTTx).** Os "tempos médios" são a média aritmética de durações medidas em partes diferentes do ciclo de vida de um incidente:

- detecção: do início do impacto até alguém (ou um alerta) saber;
- reconhecimento: da notificação até um humano assumir;
- mitigação: do início até o impacto ao usuário cessar, ainda que a causa permaneça;
- recuperação ou resolução: do início até o serviço voltar ao estado seguro e normal;
- entre falhas: intervalo médio entre incidentes (frequência, não duração).

As definições variam entre organizações; o que importa é fixar início e fim de cada intervalo por escrito e medir sempre do mesmo jeito. A diferença entre mitigação e recuperação importa para confiabilidade, mas não muda a análise estatística abaixo: todas as durações de incidente têm o mesmo perfil.

**Por que a média de duração de incidentes engana (o núcleo estatístico).** Durações de incidente têm cauda pesada, aproximadamente log-normal: a maioria resolve rápido, uma minoria é longa e raros eventos duram dias. Em análise de simulação sobre conjuntos reais de incidentes de empresas diferentes (da ordem de 100 a 600 incidentes por ano), o autor da análise primária concluiu:

1. A variância é inerente ao domínio, não ao método. Mesmo comparando duas amostras tiradas da *mesma* população (nada mudou), a diferença observada entre médias fica em intervalos de confiança enormes. Com 1.000 incidentes no total, o intervalo de 90% para a diferença de médias ainda era da ordem de ±30 a ±45 minutos sobre médias de 2 a 4,5 horas, o que engloba uma melhoria real de 10%.
2. O problema não é só a média aritmética. Mediana, percentil 95, média geométrica e soma das durações sofrem do mesmo defeito. Percentis altos são piores, pois dependem dos incidentes mais raros.
3. Ter volume suficiente de incidentes para análise robusta é indesejável: o objetivo da engenharia de confiabilidade é ter poucos incidentes. A amostra pequena é parte do problema, não um defeito de coleta.
4. A métrica pode piorar enquanto a melhoria real acontece, e pode melhorar sem causa alguma. Uma terceira análise (simulação independente, sobre durações log-normais) estima que detectar de forma confiável uma redução de 10% exigiria da ordem de 4.000 incidentes; reduções de 50% já aparecem com cerca de 100.
5. A média ignora a frequência: se o número de incidentes dobra com a mesma distribuição de durações, a confiabilidade claramente piorou e o tempo médio quase não muda.
6. Duração é um mau proxy de gravidade ou de aprendizado. Incidentes curtos podem ser críticos e longos podem ser triviais (a base pública de incidentes não encontrou relação entre duração e severidade). Dois incidentes com a mesma duração podem ter níveis de surpresa e custo de coordenação muito diferentes.
7. Exceções legítimas: grandes populações homogêneas (milhares de componentes iguais, como frota de discos) e mudanças dramáticas (duração cortada a cerca de 20% do valor anterior), que aparecem por qualquer método.

**Tempo de detecção** sofre dos mesmos problemas de distribuição, mas é uma etapa isolada do ciclo de vida: medi-la separadamente, com perguntas específicas ("este tipo de falha foi detectado por alerta ou por reclamação de cliente?"), é mais informativo do que o agregado.

**Metas operacionais e a lei de Goodhart.** Quando uma medida vira meta, deixa de ser boa medida. Meta de contagem de incidentes incentiva a não declarar incidente, a rebaixar severidade e a atrasar o registro. Meta de MTTR incentiva a fechar o incidente cedo, a reabrir como novo incidente e a pular a análise. Meta de frequência de implantação incentiva implantações triviais fatiadas. Meta de "zero alertas" incentiva apagar alertas, não corrigir causas. Contagem de incidentes também depende de política de registro, de mudanças de uso e de obrigações regulatórias, e é tão errática ano a ano quanto a duração.

**Safety como propriedade do sistema.** Sistemas complexos operam degradados o tempo todo, com falhas latentes sempre presentes; acidente exige combinação de várias falhas, nenhuma suficiente sozinha; "causa raiz única" reflete mais uma necessidade social de atribuir culpa do que a realidade técnica; e a vista retrospectiva faz sinais de alerta parecerem óbvios. Consequência para métricas: um histórico limpo não prova segurança, e uma métrica de "erros humanos" ou de "causa raiz" mede o processo de atribuição, não o sistema.

**Maturidade de observabilidade.** Modelo de maturidade útil é orientado a capacidades e resultados, não a ferramentas. Um modelo de referência lista capacidades como: responder a falhas com resiliência (tempo de restauração, quantas pessoas são envolvidas, plantão sustentável), entregar código de qualidade, gerenciar complexidade e dívida técnica, liberar em cadência previsível e entender o comportamento do usuário. Cada capacidade é descrita por indicadores de "indo bem" e "indo mal", não por níveis rígidos. Os autores declaram que a base é experiência, não pesquisa estatística, e que o modelo é ponto de partida, não prescrição. Não há ordem obrigatória: escolha as capacidades de maior impacto no negócio agora, atribua dono a cada uma e só considere uma capacidade madura quando ela for padrão da cultura do time.

## Regras

1. **DEVE** associar cada métrica operacional a uma decisão e a um limiar de ação antes de coletá-la. Porque: métrica sem decisão vira painel decorativo e gera meta arbitrária.
2. **DEVE** definir por escrito, para cada tempo medido (detecção, reconhecimento, mitigação, recuperação), o evento de início, o evento de fim e quem registra. Porque: definições implícitas variam entre pessoas e tornam séries históricas incomparáveis.
3. **NÃO DEVE** usar média aritmética de duração de incidentes (MTTR, MTTM, MTTD agregados) para avaliar tendência de confiabilidade, eficácia de ferramenta ou de processo. Porque: com a variância e o volume típicos, a diferença entre períodos é indistinguível de ruído e pode ter sinal invertido.
4. **DEVE** responder "a confiabilidade melhorou?" com indicadores diretos de experiência do usuário: atingimento de SLO, consumo de error budget, volume de chamados ou reclamações atribuíveis a falhas. Porque: medem o resultado, não um subproduto do processo de resposta. Ver [SLO e error budget](./12-slo-e-error-budget.md) e [SLI](./11-indicadores-de-nivel-de-servico.md).
5. **DEVE** avaliar mudança em uma etapa da resposta com métrica da etapa e, quando possível, com estudo qualitativo de uma amostra de incidentes (observar quem fez o quê, onde esperou). Porque: agregar todas as etapas dilui o efeito de uma melhoria localizada.
6. **DEVE**, se usar duração mesmo assim, apresentar a distribuição (histograma, mediana, percentis, contagem) e a incerteza (intervalo de confiança ou bootstrap), nunca um número único; e preferir média geométrica ou análise em escala logarítmica à aritmética. Porque: a forma da distribuição é a informação e a média a esconde.
7. **DEVE** testar uma métrica candidata antes de adotá-la: definir a mudança que importa (por exemplo, 10% ou 50%) e simular, com dados próprios ou sintéticos, se ela seria visível com o volume real de incidentes. Porque: "a métrica é robusta ao acaso?" é pergunta empírica.
8. **EVITAR** metas numéricas de contagem de incidentes, de MTTR ou de "zero alertas" atribuídas a times. Porque: incentivam subnotificação, fechamento precoce e supressão de sinal. Use como ponto de partida para decidir onde investigar, não como alvo.
9. **DEVE** tratar contagem de incidentes como indicador de frequência acompanhado de contexto (severidade, política de registro, mudanças de uso), nunca isolado. Porque: a contagem muda por política de registro, não só por confiabilidade.
10. **DEVE** medir vazão e instabilidade de entrega em conjunto, por serviço ou aplicação. Vazão: tempo de espera de mudança, frequência de implantação e tempo de recuperação de implantação falha. Instabilidade: taxa de falha de mudança e taxa de retrabalho de implantação (implantações não planejadas, provocadas por incidente). Porque: vazão sem controle da instabilidade incentiva velocidade imprudente, e o inverso incentiva paralisia. Definições e uso: [métricas do fluxo de entrega](../entrega-continua/15-metricas-e-melhoria-do-fluxo-de-entrega.md).
11. **NÃO DEVE** comparar times ou sistemas diferentes por métricas de entrega, nem usá-las como ranking. Porque: o contexto de cada sistema muda o significado do número; o uso legítimo é acompanhar a própria evolução.
12. **DEVE** medir a saúde do plantão com carga e qualidade: incidentes por turno (referência de limite superior: cerca de 2 por turno de 12 horas), mediana de páginas por dia perto de zero, fração do tempo em plantão (referência: até cerca de 25%), chamados operacionais por dia, razão alerta:incidente próxima de 1:1. Porque: sobrecarga é mensurável e precisa de meta quantificada. Ver [on-call](./17-on-call.md) e [toil](./22-toil.md).
13. **DEVE** medir a proporção de páginas acionáveis (páginas que exigiram julgamento humano e ação) e a taxa de repetição de páginas conhecidas, e agir sobre cada página não acionável: corrigir, rebaixar a ticket, automatizar ou apagar. Porque: ruído ensina o respondente a ignorar páginas, inclusive as reais. Ver [princípios de alertas](./13-principios-de-alertas.md).
14. **DEVE** acompanhar a cobertura de SLO: fração dos serviços e jornadas críticas com SLI e SLO definidos, revisados em prazo fixo (poucos meses) e com alertas derivados deles. Porque: sem cobertura, a operação é guiada por sintomas de infraestrutura. Ver [alertas por taxa de queima](./14-alertas-baseados-em-slo-e-taxa-de-queima.md).
15. **DEVERIA** acompanhar indicadores de qualidade da observabilidade: fração de alertas com dono e runbook, tempo até identificar a causa provável nos incidentes revisados, fração de incidentes detectados por alerta versus por cliente, frescor e completude dos dados de telemetria, proporção de métricas e alertas que nunca são usados. Porque: respondem se a observabilidade está melhorando sem depender de MTTx.
16. **DEVERIA** avaliar maturidade por capacidades de resultado, com indicadores "indo bem/mal" e dono por capacidade, revisados em cadência fixa; não por inventário de ferramentas nem por nota única. Porque: ferramenta forte numa capacidade não garante sucesso nas outras.
17. **DEVE** remover periodicamente telemetria, painéis e alertas sem uso nem dono. Porque: monitoramento que acumula limiares, percentis e detectores fica frágil e caro de manter.
18. **DEVE** tratar incidente e métrica como material de aprendizado qualitativo, não só quantitativo. Porque: números simplificam eventos ricos; conhecimento faltante, pressão de produção e desalinhamentos sociotécnicos só aparecem na análise. Ver [postmortem e aprendizado](./21-postmortem-e-aprendizado-com-incidentes.md).
19. **EVITAR** causa raiz única e contagem de "erro humano" como métrica. Porque: acidentes têm múltiplos contribuintes; a métrica mede atribuição de culpa e desincentiva relato.
20. **DEVE** exibir a ausência de dados como estado explícito (dado velho, lacuna, coletor falho), nunca como linha plana ou verde. Porque: pipeline de métricas quebrado faz o problema parecer calmaria. Ver [dashboards](./10-dashboards-e-visualizacao-operacional.md) e [pipeline de telemetria](./09-pipeline-de-telemetria.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A pergunta é "estamos mais confiáveis?" | Use atingimento de SLO, consumo de error budget e impacto ao usuário | Se o SLO não existe, defina SLI/SLO primeiro; só então avalie |
| A pergunta é "esta ferramenta ou processo encurtou a resposta?" | Meça só a etapa afetada (detecção, diagnóstico, comunicação) e complemente com observação qualitativa de amostra de incidentes | Se a mudança for dramática (>= 80% de redução), qualquer método a mostrará |
| Volume de incidentes é baixo (menos de algumas centenas por ano) | Trate duração como descritiva por incidente, sem tendência estatística; investigue cada incidente relevante | Com volume muito alto e população homogênea, análise agregada é viável, com intervalo de confiança |
| Alguém propõe meta de MTTR ou de contagem de incidentes | Troque por meta de SLO, de carga de plantão ou de proporção de alertas acionáveis | Se a meta for inevitável, adote-a com contramedidas: severidade auditada, reabertura contada, revisão qualitativa |
| Precisa reportar duração a gestão | Mostre distribuição (mediana, percentis, contagem, incidentes mais longos listados) com a incerteza | Se só um número for aceito, use média geométrica e diga o intervalo |
| Querer medir entrega e estabilidade | Use o conjunto completo, por serviço, para o próprio time acompanhar | Se o objetivo for ranquear times, não use essas métricas |
| Carga de plantão acima do limite por um trimestre | Corrija: automatize páginas repetidas, rebaixe alertas, reduza escopo ou devolva o plantão à equipe de desenvolvimento até o serviço atingir o padrão | Se está dentro do limite, mantenha revisão trimestral |
| Alerta sem dono ou nunca acionado em muito tempo | Atribua dono ou remova | Se for proteção de risco raro e grave, documente o porquê e teste-o periodicamente |
| Avaliar maturidade de observabilidade | Escolha 2 a 3 capacidades de maior impacto, nomeie donos e acompanhe indicadores "indo bem/mal" | Se não há apetite para cultura e processo, não compre ferramenta como substituto |
| Dado de incidente é pobre (campos opcionais preenchidos à mão) | Reduza a pergunta ao que se pode confiar (contagem por severidade auditada, datas de início e fim) | Se medir exigir detecção automática em todo sistema, pese o custo: ele próprio vira toil |

> Nota (posição minoritária): a análise que rejeita MTTx como indicador de tendência é dominante entre praticantes de confiabilidade, mas há quem defenda manter dados de duração em escala logarítmica, com média geométrica e percentis, em vez de abandoná-los, argumentando que são úteis em grande escala (muitas organizações, dados públicos de indisponibilidade). A posição adotada aqui é compatível: não use a média aritmética para decisão, e use duração apenas como descrição com incerteza explícita.

> Nota (posição minoritária): os limites de carga de plantão (cerca de 2 incidentes por turno, 25% do tempo) vêm da experiência de organizações grandes com times dedicados a confiabilidade; times pequenos com plantão compartilhado precisam derivar limites próprios, mas a lógica de medir quantidade e qualidade da carga permanece.

## Checklist

**Ao planejar**

- [ ] Cada métrica operacional tem pergunta, decisão associada e limiar de ação escritos.
- [ ] Os eventos de início e fim de cada tempo (detecção, mitigação, recuperação) estão definidos e quem registra.
- [ ] Confiabilidade é avaliada por SLO e impacto ao usuário, não por MTTx.
- [ ] Nenhuma meta de time é contagem de incidentes, MTTR ou "zero alertas".
- [ ] Métricas de entrega e estabilidade são usadas em conjunto, por serviço, para melhoria do próprio time.
- [ ] Há metas quantificadas de carga de plantão (incidentes e páginas por turno, fração de tempo, chamados por dia).
- [ ] Há indicadores de qualidade de alertas (proporção acionável, dono, runbook) e de cobertura de SLO.
- [ ] A pergunta principal da observabilidade foi escrita antes de escolher ferramenta.
- [ ] Toda telemetria nova tem dono e consumidor previsto (painel, alerta ou consulta de depuração).
- [ ] Capacidades de maturidade escolhidas têm dono e indicadores "indo bem/mal".
- [ ] Há política de retirada de telemetria, painéis e alertas sem uso.
- [ ] Dados ausentes aparecem como estado explícito no painel.

**Ao revisar**

- [ ] Algum relatório mostra tendência de duração de incidentes por média, sem distribuição e sem incerteza?
- [ ] Alguma decisão (compra, reorganização) foi justificada por variação de MTTx entre períodos?
- [ ] Houve queda de incidentes após meta? Foi verificada subnotificação ou rebaixamento de severidade?
- [ ] A razão alerta:incidente está perto de 1:1? A proporção de páginas acionáveis foi medida?
- [ ] Quantos alertas não têm dono ou nunca levaram a ação?
- [ ] Quantos serviços críticos não têm SLO e quantos SLOs não alimentam alertas?
- [ ] O painel principal responde "o usuário está bem?" em segundos, ou só mostra recursos de infraestrutura?
- [ ] Quantos incidentes foram detectados por cliente em vez de alerta?
- [ ] Há pipeline de telemetria sem verificação de frescor ou de lacuna?
- [ ] Há volume de logs sem estrutura, campos ou consulta usada?
- [ ] O plantão excedeu o limite de carga por um trimestre sem plano de correção?
- [ ] Os postmortems geram aprendizado qualitativo ou só contagem e "causa raiz"?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Painéis e alertas só de CPU, memória, disco e rede; ninguém sabe dizer o que o usuário está vivendo (**monitorar só infraestrutura**) | Definir SLI de experiência (taxa de sucesso, latência por jornada) e paginar por sintoma do usuário; manter causas de infraestrutura como material de depuração. Ver [seleção de sinais](./05-selecao-de-sinais-de-monitoramento.md) |
| Telas grandes com dezenas de gráficos, uma "sala de comando" que ninguém lê durante incidente (**painel como parede**) | Poucos painéis com pergunta explícita, com hierarquia (saúde do serviço, depois componentes); dashboards como convite a investigar, não como substituto de consulta exploratória. Ver [dashboards](./10-dashboards-e-visualizacao-operacional.md) |
| Cada limiar vira página; plantão ignora o canal; várias páginas por incidente (**alertar em tudo**) | Paginar só o urgente, acionável e que exige julgamento; mover o resto para ticket ou painel; meta de razão alerta:incidente próxima de 1:1. Ver [princípios de alertas](./13-principios-de-alertas.md) |
| Volume enorme de texto livre sem campos, sem correlação, caro e impossível de consultar (**logar tudo sem estrutura**) | Eventos estruturados com campos estáveis e identificador de correlação; orçamento de volume e amostragem. Ver [logs estruturados](./03-logs-estruturados.md) e [amostragem](./08-amostragem-e-controle-de-volume-de-telemetria.md) |
| Alerta, painel ou métrica que ninguém sabe de quem é; canal compartilhado onde alertas são reconhecidos e esquecidos (**telemetria sem dono**) | Mapear cada alerta para equipe responsável, runbook e escalonamento; sem dono, remover |
| Compra ou migração de plataforma é o objetivo; a pergunta "por que falhou?" continua sem resposta; ferramentas separadas por sinal duplicam esforço (**ferramenta antes de pergunta**) | Começar pelas perguntas de negócio e de depuração; instrumentação padronizada e portável; ferramenta escolhida para responder essas perguntas |
| Métrica de MTTR em relatório de diretoria, com setas verdes e vermelhas por trimestre (**teatro de confiabilidade**) | Substituir por SLO, distribuição e análise qualitativa; reconhecer que a variação é ruído |
| Painel plano e verde durante falha real porque o coletor parou (**painel que mente por omissão**) | Painel de frescor, estado "sem dados", alerta sobre a ausência de sinal ("ninguém latindo") |
| Ferramentas e painéis cobrem só a própria infraestrutura; falhas em dependências, filas e terceiros são invisíveis (**observabilidade que acaba na fronteira**) | Cobrir dependências e trabalho assíncrono; rastreamento ponta a ponta. Ver [dependências e assíncrono](./16-observabilidade-de-dependencias-e-processamento-assincrono.md) |
| Time ou pessoa dedicada a "fazer o monitoramento" do trabalho dos outros (**monitoramento como trabalho de um time**) | Cada equipe monitora seu serviço; time central fornece padrões e plataforma |
| Monitoramento adicionado para "constar" em checklist de conformidade, sem uso na operação (**monitoramento de caixa de seleção**) | Ligar cada monitor a uma decisão ou ação; removê-lo se não houver |
| Cultura de culpa: incidentes subnotificados, severidade rebaixada, reabertura como novo incidente | Postmortem sem culpa; métricas só para aprender; auditar severidade |
| Meta de "zero incidentes" ou de MTTR por time; queda de números sem queda de dor | Substituir por metas de resultado (SLO, carga de plantão); inspecionar o que mudou no registro |
| Quem deve decidir não consegue dizer qual métrica mudaria sua decisão | Retirar a métrica ou formular a decisão |
| "Maturidade" medida por número de ferramentas, painéis ou dados coletados | Medir por capacidades de resultado com indicadores "indo bem/mal" |
| Custo de telemetria cresce sem relação com utilidade (dados nunca consultados) | Inventariar uso; amostrar; reter por valor; remover |
| Fixar a "causa raiz" e pontuar equipes por quantidade de "erro humano" | Analisar contribuintes e condições; tratar segurança como propriedade do sistema |

**Sinais de alerta em revisão de projeto.** Reprove ou devolva a proposta se:

1. Não há SLI de experiência do usuário para o serviço novo, só métricas de recurso.
2. As metas operacionais propostas incluem MTTR, contagem de incidentes ou "zero alertas".
3. Não está dito quem recebe cada alerta, qual ação ele pede e onde está o runbook.
4. O plano de observabilidade começa pela escolha de ferramenta, sem perguntas a responder.
5. Não há plano de verificar que a própria telemetria está chegando (frescor, lacunas).
6. Não há limite de carga de plantão nem previsão de como a carga será medida.
7. Não há política de retenção, amostragem e orçamento de volume de logs e métricas.
8. Dependências externas e processamento assíncrono não aparecem no desenho de monitoramento.
9. O relatório de operação traz médias de duração sem distribuição e sem incerteza.
10. Sucesso é declarado por quantidade de painéis, alertas ou integrações entregues.

## Exemplo agnóstico

Relatório operacional trimestral que evita MTTx e conecta métricas a decisões (pseudocódigo/esquema neutro).

```text
relatorio_operacional(servico, trimestre):

  # 1. Confiabilidade percebida (decisão: priorizar trabalho de confiabilidade)
  slo_atingido        = fracao_de_eventos_bons(servico, trimestre)         # vs alvo do SLO
  orcamento_consumido = erro_acumulado / orcamento_do_periodo               # 0..1+
  chamados_atribuiveis = contar(chamados onde causa = falha_do_servico)

  # 2. Incidentes (decisão: onde investigar; nunca meta)
  para cada incidente: {id, severidade_auditada, inicio, fim,
                        detectado_por: alerta | cliente | acaso,
                        etapas: {detectar, assumir, diagnosticar, mitigar, recuperar}}
  contagem_por_severidade
  distribuicao_duracao = {n, mediana, p90, p95, media_geometrica,
                          intervalo_confianca(bootstrap), lista_dos_5_maiores}
  fracao_detectada_por_cliente = detectado_por==cliente / n
  # Sem "MTTR": sem tendencia de media aritmetica; so a distribuicao e a incerteza.

  # 3. Plantao (decisao: reduzir carga ou devolver o plantao)
  incidentes_por_turno_p95, paginas_por_turno_mediana
  razao_alerta_incidente                       # alvo proximo de 1
  proporcao_paginas_acionaveis, paginas_repetidas
  fracao_tempo_em_plantao_por_pessoa
  se incidentes_por_turno_p95 > limite por 1 trimestre -> abrir plano de correcao

  # 4. Qualidade da observabilidade (decisao: manter/remover telemetria)
  cobertura_slo = servicos_criticos_com_slo / servicos_criticos
  alertas_sem_dono, alertas_sem_runbook, alertas_sem_acao_no_periodo
  telemetria_sem_consumidor, volume_telemetria_por_valor
  frescor_p99_dos_dados, lacunas_de_coleta

  # 5. Entrega e estabilidade (decisao: o proprio time acompanha evolucao)
  vazao: espera_mudanca, frequencia_implantacao, tempo_recuperar_implantacao_falha
  instabilidade: taxa_falha_mudanca, taxa_retrabalho_implantacao   # por servico, sem ranking

  # 6. Qualitativo (obrigatorio)
  resumo_dos_postmortems: lacunas_de_conhecimento, pressoes_de_producao, decisoes_dificeis

  para cada metrica: registrar {pergunta, decisao, limiar_de_acao}
  retornar relatorio
```

Teste de robustez de uma métrica candidata (antes de adotá-la):

```text
robusta(metrica, dados_historicos, mudanca_relevante):
  repetir 10000 vezes:
    A, B = duas amostras aleatórias de mesmo tamanho, da mesma população
    registrar metrica(A) - metrica(B)
  largura = intervalo_de_confianca_90(diferenças)
  retornar largura < mudanca_relevante   # se falso, a metrica nao enxerga a mudanca
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (org.), *Site Reliability Engineering*, cap. "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: critérios de alerta acionável, ruído versus sinal, sintoma versus causa, monitoramento enxuto e retirada de sinais sem uso.
- Beyer, Jones, Petoff, Murphy (org.), *Site Reliability Engineering*, cap. "Being On-Call" — https://sre.google/sre-book/being-on-call/ — embasa: limite de cerca de 2 incidentes por turno de 12 horas, tempo máximo em plantão, razão alerta:incidente, sintomas de sobrecarga operacional.
- Davidovič, *Incident Metrics in SRE* (relatório O'Reilly/Google, citado com Hidalgo, *Implementing Service Level Objectives*, 2020, e Hubbard, *How to Measure Anything*) — texto integral aberto pelo autor em https://static.googleusercontent.com/media/sre.google/en//static/pdf/IncidentMeticsInSre.pdf — embasa: as simulações, a rejeição de MTTx e as alternativas (também listado em Artigos).
- Majors, Fong-Jones, Miranda, *Observability Engineering*, cap. 21 "An Observability Maturity Model" — página do capítulo (acesso ao texto negado, HTTP 403: citado por conhecimento consolidado, confirmado em fonte aberta no Blogs abaixo) — embasa: modelo de maturidade como guia orientado a capacidades, não prescrição rígida.
- Forsgren, Humble, Kim, *Accelerate* (não aberto: citado por conhecimento consolidado), caps. 2 a 3 — embasa: métricas de entrega e estabilidade correlacionadas com desempenho; confirmado na fonte aberta do site de pesquisa listada abaixo.
- Julian, *Practical Monitoring* cap. 1 "Monitoring Anti-Patterns" (não aberto: acesso negado, HTTP 403, citado por conhecimento consolidado) — embasa: antipadrões de obsessão por ferramenta, monitoramento como trabalho de um time e monitoramento de caixa de seleção; confirmados em resumo de busca e nas referências abertas de antipadrões abaixo.

**Artigos/papers**

- Davidovič, "Incident Metrics in SRE: Critically Evaluating MTTR and Friends", Google/O'Reilly, 2021 — https://static.googleusercontent.com/media/sre.google/en//static/pdf/IncidentMeticsInSre.pdf — embasa: distribuição log-normal de durações, intervalos de confiança para média, mediana, percentil 95, média geométrica e soma; erraticidade da contagem de incidentes; recomendação de métrica adaptada à pergunta e de indicadores diretos de confiabilidade (SLI/SLO); teste de robustez por simulação.
- Richard I. Cook, "How Complex Systems Fail" — https://how.complexsystems.fail/ — embasa: falhas latentes, ausência de causa raiz única, viés retrospectivo e segurança como propriedade emergente do sistema.

**Blogs**

- Honeycomb, "Observability Maturity Model" — https://www.honeycomb.io/blog/observability-maturity-model — embasa: capacidades, indicadores "indo bem/mal", uso orientado a resultados e limites do modelo.
- Resilience in Software Foundation, "MTTR Is (Still) Lying to You" — https://resilienceinsoftware.org/news/1157532 — embasa: assimetria da distribuição, limites de MTTx, uso de métricas como ponto de partida para análise qualitativa, custo de coordenação.
- J. A. Benninghoff, "Measuring Incident Duration" — https://jabenninghoff.github.io/security/analysis/measuring-incidents.html — embasa: simulação independente (~4.000 incidentes para detectar 10%), média geométrica e percentis, quando a duração é útil.
- "Measuring Service Failure, or why to not use CFR and MTTR" — https://isthisit.nz/posts/2024/measuring-service-failure-not-cfr-mttr/ — embasa: crítica a taxa de falha de mudança como medida de confiabilidade, duração desligada de severidade, alternativa por SLO.
- Thoughtworks, "Drowning in dashboards, starving for clarity" — https://www.thoughtworks.com/insights/blog/technology-strategy/drowning-in-dashboards-starving-for-clarity-why-observability-is-a-leadership-choice — embasa: painéis em excesso, ferramenta antes de pergunta, alertas por limiar técnico em vez de impacto no cliente.
- DevX, "The 4 Observability Anti Patterns That Quietly Break On-Call Teams" — https://www.devx.com/architecture-zone/the-4-observability-anti-patterns-that-quietly-break-on-call-teams/ — embasa: métricas sem significado, alertas sem dono, painéis que mentem por omissão, observabilidade que para na fronteira.

**Sites/guias de referência**

- DORA, "DORA's software delivery metrics" — https://dora.dev/guides/dora-metrics/ — embasa: métricas de vazão e instabilidade, uso por serviço, ressalvas contra meta, comparação entre times e entre sistemas.
- AWS Well-Architected DevOps Guidance, "Anti-patterns for continuous monitoring" — https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/anti-patterns-for-continuous-monitoring.html — embasa: alarmes ruidosos e não acionáveis, cobertura de monitoramento inadequada, métricas derivadas, cultura de culpa.
