---
assunto: observabilidade-e-operacao
topico: toil
resumo: "Como identificar, medir, limitar e eliminar trabalho operacional repetitivo, sem que a automação vire novo trabalho operacional."
quando_ler: "ao dimensionar uma equipe de operação, ao planejar automação operacional, ao notar tíquetes e interrupções crescendo com o serviço ou ao definir o teto de trabalho operacional de um time"
relacionados: [observabilidade-e-operacao/17-on-call, observabilidade-e-operacao/19-runbooks-e-automacao-operacional, observabilidade-e-operacao/12-slo-e-error-budget, observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao, observabilidade-e-operacao/25-metricas-operacionais-e-antipadroes, decisoes-e-documentacao, sociotecnico]
---
# Toil: identificação, medição e eliminação

## Conceitos

**Toil** é o trabalho operacional ligado à execução de um serviço em produção que tende a ser: manual, repetitivo, automatizável, reativo (disparado por alerta, pedido ou interrupção), sem valor duradouro e proporcional ao tamanho do serviço. Quanto mais dessas características uma tarefa reúne, maior a chance de ser toil. Não é preciso reunir todas.

Critérios, cada um com o teste prático:

| Critério | Pergunta de teste |
|---|---|
| Manual | Um humano executa passos que um programa poderia executar? |
| Repetitivo | A mesma tarefa já foi feita antes e será feita de novo? Tarefa feita pela primeira vez, ou resolução de problema inédito, não é toil. |
| Automatizável | Os passos do procedimento são, na prática, código escrito em prosa? |
| Reativo/tático | Surge por interrupção, alerta ou pedido, em vez de seguir um plano? |
| Sem valor duradouro | Após concluir, o sistema ficou melhor ou só voltou ao estado anterior? |
| Cresce com o serviço | Dobrando usuários, instâncias ou requisições, o esforço dobra também? |

**O que não é toil:**

- **Sobrecarga administrativa (overhead):** reuniões, definição de metas, avaliações de desempenho, relatórios de status. Não está ligada a operar o serviço e conta em categoria própria.
- **Faxina com valor duradouro:** limpar configuração de alerta antiga, remover código morto operacional. É tediosa, mas deixa o sistema permanentemente melhor.
- **Trabalho inédito ou de engenharia:** automação, ferramentas, melhoria de confiabilidade, desenho de capacidade. É novo, exige julgamento e produz melhoria permanente.
- **Trabalho que de fato exige julgamento:** em geral não é toil. Cuidado: "exige julgamento" costuma mascarar um desenho ruim. Enquanto o sistema não for redesenhado, responder a esse alerta continua custando tempo de operação.
- **Complexidade:** sistemas distribuídos e funcionalidades novas geram complexidade natural que parece toil, mas muitas vezes é consequência de trabalho valioso. Trate-a como problema de desenho e de aprendizado (ver [debugging em produção](./20-debugging-em-producao.md) e [postmortem](./21-postmortem-e-aprendizado-com-incidentes.md)), não como toil.
- **Tarefa de que alguém simplesmente não gosta:** gostar ou não é irrelevante. Há quem ache a repetição relaxante. O critério é objetivo.

**Por que existe um teto:** toil expande até ocupar todo o tempo disponível. Sem limite explícito, a equipe de operação vira uma equipe de operação tradicional, cujo custo cresce linearmente com o serviço. O objetivo de engenharia de operação é que o número de pessoas **não** cresça linearmente com instâncias, usuários ou requisições.

**Efeitos de toil em excesso:** estagnação de carreira (pouco tempo para projetos), queda de moral e esgotamento, avanço lento de entregas, precedente ruim (outras equipes empurram para a operação o trabalho operacional que deveriam resolver), perda de bons engenheiros e promessa quebrada para quem foi contratado para engenharia. Pequenas quantidades são aceitáveis e podem até ser satisfatórias; o dano está na quantidade.

**Automação não é gratuita:** o trabalho de Bainbridge sobre automação mostra que automatizar remove as tarefas fáceis e deixa ao operador as raras e difíceis, para as quais ele perdeu prática. Isso afeta como automatizar (ver Regras 21 a 27).

## Regras

### Definir e delimitar

1. **DEVE** classificar todo trabalho da equipe de operação em quatro categorias: engenharia de software (automação, ferramentas, confiabilidade), engenharia de sistemas (configuração e documentação duradouras, consultoria de arquitetura), toil e sobrecarga administrativa. Porque: sem categorias não há medição comparável nem teto aplicável.
2. **DEVE** usar os seis critérios (manual, repetitivo, automatizável, reativo, sem valor duradouro, proporcional ao serviço) como teste, aceitando que uma tarefa pode atendê-los parcialmente. Porque: definição vaga transforma toil em sinônimo de "trabalho chato" e perde utilidade.
3. **EVITAR** chamar de toil tarefas inéditas, faxinas com valor duradouro e sobrecarga administrativa. Porque: inflar a categoria destrói a credibilidade da métrica e esconde o toil real.

### Medir

4. **DEVE** medir toil com baixo custo e de forma contínua, não em auditorias raras. Porque: medição cara vira ela própria toil e é abandonada.
5. **DEVE** escolher uma unidade objetiva e consistente: horas de trabalho humano ativo (não tempo decorrido), ou contagem de tíquetes, de mudanças manuais em produção ou de intervenções. Porque: unidades diferentes por tarefa impedem somar e priorizar.
6. **DEVE** fazer todo pedido operacional passar por um sistema de rastreio (tíquete), proibindo canais informais como mensagens diretas. Porque: pedido informal é toil invisível, absorvido por uma ou duas pessoas e imune a estatística.
7. **DEVERIA** combinar três fontes: pesquisa trimestral curta com a equipe, metadados leves nos tíquetes (tipo de trabalho, dificuldade em horas de mão na massa, quem fez) e carga de incidentes e interrupções do plantão. Porque: cada fonte tem ponto cego e a triangulação corrige os vieses.
8. **DEVERIA** registrar no tíquete só tipo, dificuldade (fácil: menos de 1 hora; médio: horas; difícil: dias) e executor. Porque: excesso de campos gera custo e sensação de microgerenciamento.
9. **DEVERIA** acompanhar a distribuição por pessoa, não só a média. Porque: média de 33% pode esconder indivíduos em 0% e em 80%; a diferença indica redistribuição injusta de trabalho.

### Limitar

10. **DEVE** adotar um teto de toil por pessoa e por equipe, com referência de partida em 50% do tempo para todo trabalho operacional (toil mais sobrecarga operacional), com o restante dedicado a engenharia. Porque: qualquer limite explícito torna o toil visível e dá gatilho de ação. Outro valor pode servir à organização, desde que escrito e medido.
11. **DEVE** definir de antemão a consequência de ultrapassar o teto por período sustentado (alguns trimestres, não semanas isoladas): congelar novos compromissos operacionais, devolver trabalho à equipe de produto dona do serviço, priorizar um projeto de eliminação ou reforçar pessoal. Porque: teto sem consequência é só meta.
12. **DEVERIA** tratar o escalonamento de plantão como piso de toil: com uma semana de plantão primário e outra de secundário por ciclo, um rodízio de 6 pessoas tem piso de cerca de 33% e um de 8 pessoas, cerca de 25%. Porque: rodízio pequeno inviabiliza o teto antes de qualquer outra causa (ver [on-call](./17-on-call.md)).
13. **DEVERIA** concentrar o toil em papéis designados (plantonista, responsável pela fila de tíquetes) em vez de espalhá-lo. Porque: protege o tempo de projeto dos demais e mantém o toil visível.

### Priorizar e reduzir

14. **DEVE** preferir, nesta ordem: eliminar a origem (mudar o desenho do sistema ou do processo para que o trabalho deixe de existir), recusar ou adiar (analisar se responder compensa; agrupar em lote), oferecer autosserviço, automatizar o procedimento. Porque: automatizar uma tarefa que não deveria existir cristaliza o desperdício.
15. **DEVE** priorizar por horas humanas agregadas economizadas por unidade de esforço de engenharia, e não por incômodo percebido. Porque: o tíquete frequente e barato costuma somar mais do que o incidente raro e dramático.
16. **DEVE** calcular o retorno de cada automação: horas poupadas por período menos o custo de construir e de manter, com horizonte explícito. Registrar também benefícios indiretos (menos erro humano, menos troca de contexto, retenção, tempo de resposta, segurança). Porque: um projeto pode parecer deficitário em horas puras e ainda assim valer a pena, e o inverso também ocorre.
17. **DEVERIA** oferecer autosserviço com interface estruturada (formulário, ferramenta, API, fluxo por revisão de mudança) e manter o tíquete como retaguarda para casos de borda. Porque: mover a maior parte dos pedidos (a ordem de 80 a 90%) para autosserviço remove a maior fatia do toil de processo.
18. **DEVERIA** usar interface assistida por humanos como degrau: aceitar pedido estruturado, executar à mão no início e automatizar passo a passo. Porque: entrega valor cedo e descobre os casos reais antes de fixar a automação.
19. **DEVERIA** aumentar a uniformidade (padronizar interfaces e configuração, tratar máquinas como intercambiáveis, eliminar exceções). Porque: automação sobre ambiente heterogêneo vira um emaranhado de casos especiais.
20. **DEVERIA** ligar a redução de toil a um benefício que o negócio valorize (segurança, confiabilidade, custo, escalabilidade). Porque: "reduzir toil" sozinho raramente vence prioridade de produto.

### Automatizar com segurança

21. **DEVE** tratar a automação como software de produção: versionada, testada, com objetivos de nível de serviço, orçamento de erro e postmortem quando falhar (ver [SLO e error budget](./12-slo-e-error-budget.md)). Porque: automação com poder administrativo causa interrupções maiores que o toil que substituiu.
22. **DEVE** validar entradas, impor limites (tempo máximo, taxa, número de alvos simultâneos), checar métricas antes e depois de agir e **devolver a decisão a um humano** quando as condições forem inseguras. Porque: automação deve falhar para o modo seguro e visível.
23. **DEVE** tornar procedimentos automatizados idempotentes e verificados por teste automatizado, sobretudo os executados raramente. Porque: suposições envelhecem entre execuções, e a falha aparece justamente quando alguém precisa dela (ver [runbooks e automação operacional](./19-runbooks-e-automacao-operacional.md)).
24. **DEVE** manter a habilidade humana de operar sem a automação: treino periódico, documentação do que a automação faz e visibilidade do que ela está fazendo agora. Porque: quanto mais confiável a automação, menos prática o operador tem para o dia em que ela falha.
25. **EVITAR** automação que dependa do julgamento de operadores experientes ou que exija um passo manual oculto. Porque: reproduz a dependência de pessoas e é testada mal por novatos.
26. **EVITAR** esconder a causa raiz com paliativo automatizado (por exemplo, limpar espaço periodicamente em vez de corrigir o vazamento). Porque: o paliativo consome manutenção e posterga o defeito real.
27. **EVITAR** automação que gere trabalho para outras equipes (tíquetes inúteis, carga extra em dependências, alertas novos sem dono). Porque: deslocar toil não o elimina.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A tarefa existe por falha de desenho do serviço | Corrigir a origem junto com a equipe dona do serviço e só então reavaliar o toil restante | Passar a decidir entre autosserviço e automação |
| O pedido vem de usuários internos em volume | Autosserviço estruturado, com tíquete só para exceções | Manter pedido manual com fila e responsável designado |
| Horas poupadas por período excedem o custo de construir e manter dentro do horizonte | Automatizar | Aplicar o próximo critério |
| Não paga em horas, mas reduz risco de erro grave, esgotamento ou exposição de segurança | Automatizar e registrar o benefício indireto como justificativa | Não automatizar; documentar o procedimento e aceitar o toil |
| Tarefa rara (poucas vezes por ano) | Documentar bem, tornar idempotente e simplificar a arquitetura antes de automatizar | Automatizar só se o risco por execução for alto |
| Teto de toil ultrapassado por período sustentado | Acionar a consequência pré-definida (congelar compromissos, devolver trabalho, projeto de eliminação) | Acompanhar sem ação enquanto o excesso for um pico isolado |
| Teto ultrapassado apenas por rodízio pequeno de plantão | Ampliar o rodízio ou reduzir a frequência do plantão | Tratar a causa em tíquetes e interrupções |
| Alerta ou tíquete se repete e é fechado sem ação duradoura | Abrir item de engenharia para eliminar a causa | Manter apenas se a frequência for baixa e o impacto, desprezível |
| Sistema legado gera toil e não pode ser reescrito | Isolar atrás de interface abstrata, substituir de forma incremental e aposentar com dono custodiante | Aceitar o toil e registrar o custo da decisão |
| Automação imperfeita, com risco baixo de dano | Liberar com limites e supervisão e melhorar depois | Exigir cobertura completa antes de liberar |
| Dados de medição insuficientes | Começar com tíquetes e pesquisa curta em vez de esperar medição perfeita | Seguir com a priorização atual |

> Nota (posição minoritária): o teto de 50% é convenção de uma organização específica; a própria fonte admite que outras organizações podem precisar de valor diferente. Algumas equipes adotam metas mais rígidas (por exemplo 25 a 33%) para equipes pequenas de plataforma. O essencial é existir um limite escrito e medido, não o número.

> Nota (posição minoritária): parte da literatura sobre administração de sistemas trata todo trabalho operacional repetitivo como candidato à automação, sem teto de tempo. A posição dominante em engenharia de confiabilidade é que nem todo toil vale automatizar, e que um pouco de toil é aceitável.

## Checklist

**Ao planejar**

- [ ] Categorias de trabalho definidas (engenharia de software, engenharia de sistemas, toil, sobrecarga administrativa) e comunicadas.
- [ ] Todo pedido operacional passa por tíquete; canais informais desencorajados.
- [ ] Unidade de medida escolhida (horas de mão na massa ou contagem) e metadados mínimos no tíquete.
- [ ] Pesquisa trimestral curta agendada (percentual de tempo em toil, satisfação, três maiores fontes, existência de projeto de engenharia, toil que se deixa de automatizar por falta de tempo).
- [ ] Teto de toil definido por pessoa e por equipe, com consequência escrita para o excesso sustentado.
- [ ] Tamanho do rodízio de plantão verificado contra o piso de toil que ele implica.
- [ ] Orçamento de tempo de engenharia reservado para eliminação de toil.
- [ ] Candidatos a eliminação listados com horas por período e custo estimado de construir e manter.

**Ao revisar**

- [ ] Toil medido no último trimestre, por categoria e por pessoa, comparado ao teto.
- [ ] Itens de maior soma de horas atacados antes dos de maior incômodo.
- [ ] Para cada automação entregue: horas poupadas reais versus estimadas, custo de manutenção e incidentes causados.
- [ ] Automação revisada quanto a validação de entrada, limites, idempotência, teste, modo seguro e dono.
- [ ] Nenhum tíquete recorrente fechado sem item de eliminação associado.
- [ ] Toil invisível procurado: pedidos informais, trabalho de uma só pessoa, tíquetes de processo de baixa duração, plantões nos fins de semana.
- [ ] Distribuição desigual entre pessoas corrigida.
- [ ] Treino manual sem automação feito para procedimentos críticos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma pessoa recebe pedidos por mensagem direta e nada aparece em fila | Exigir tíquete para tudo; medir entradas e saídas da fila |
| Tíquetes fechados todo dia, mas as mesmas categorias voltam | Medir recorrência por categoria e abrir item de eliminação da causa |
| Teto de toil escrito e ignorado há vários trimestres | Acionar a consequência pré-definida ou renegociar o teto formalmente |
| Equipe de operação absorve trabalho operacional que as equipes de produto deveriam resolver | Devolver a propriedade; vincular o custo ao dono do serviço |
| Automação construída sem cálculo de retorno e de manutenção | Estimar horas poupadas versus custo de construir e manter, antes de começar |
| Meses de coleta de dados antes de qualquer ação simples | Fazer a ação simples (reiniciar, substituir) e refinar depois com dados |
| Script que só um veterano sabe usar ou interpretar | Tornar a automação autoexplicativa e testá-la com pessoas novas |
| Automação com poder administrativo sem limites nem humano no circuito | Impor validação, limites de taxa e alvos, checagem de métricas e parada segura |
| Procedimento raro automatizado e nunca testado, quebra na hora de usar | Testes automatizados, idempotência e exercícios periódicos |
| Automação gera tíquetes ou alertas que ninguém usa | Medir o trabalho gerado a jusante e removê-lo ou dar dono |
| Paliativo recorrente mascara um defeito | Corrigir a causa raiz e remover o paliativo |
| Operadores perderam a prática de intervir manualmente | Treino regular, visibilidade do que a automação faz, exercícios sem automação |
| Medição de toil vira planilha pesada preenchida a contragosto | Reduzir a três campos e extrair do sistema de tíquetes |
| Toil medido só em média | Mostrar distribuição por pessoa e redistribuir |
| Todo toil rotulado como "tem que automatizar" | Aplicar a tabela de decisão; aceitar toil barato, raro ou de baixo risco |
| Automação rígida e antiga que ninguém ousa alterar | Desenhar para mudança: componentes reutilizáveis, testes, dono e revisão periódica |

## Exemplo agnóstico

Fila de tíquetes com metadados mínimos e cálculo de retorno em pseudocódigo neutro.

```text
# Esquema mínimo do tíquete operacional
ticket {
  id, aberto_em, fechado_em
  tipo            # ex.: "alteração de cota", "liberação de acesso", "reinício de processo"
  dificuldade     # facil (<1h) | medio (horas) | dificil (dias), em mão na massa
  executor
  origem          # tíquete | alerta | interrupção
}

# Medição mensal
para cada tipo:
  horas[tipo] = soma(estimativa_horas(dificuldade)) para tickets do mês
  ocorrencias[tipo] = contagem
toil_pct[pessoa] = horas_toil[pessoa] / horas_totais[pessoa]
alertar se toil_pct[equipe] > TETO ou toil_pct[pessoa] > TETO + MARGEM

# Retorno de automação
horas_poupadas_ano = ocorrencias_por_ano * horas_por_ocorrencia * fracao_automatizada
custo_ano_1        = horas_construir + horas_manter_ano
custo_ano_n        = horas_manter_ano
retorno_ano_1      = horas_poupadas_ano - custo_ano_1
retorno_regime     = horas_poupadas_ano - custo_ano_n
prioridade         = retorno_total_no_horizonte / horas_construir
# acrescentar à mão: redução de risco de erro, retenção, segurança, tempo de resposta

# Árvore de decisão por tarefa recorrente
se origem_eh_defeito_de_desenho:      abrir item para eliminar a origem
senão se pode_ser_recusada_ou_agrupada: agrupar em lote ou recusar
senão se volume_justifica:            autosserviço com tíquete de retaguarda
senão se retorno_regime > 0:          automatizar com limites e humano como saída segura
senão:                                documentar, tornar idempotente, aceitar o toil
```

Exemplo numérico: tarefa de 20 minutos, 15 vezes por semana, são 5 horas semanais, ou cerca de 250 horas por ano. Se automatizar custa 80 horas para construir e 20 horas por ano para manter, o primeiro ano rende 150 horas líquidas e os seguintes, 230. Já uma tarefa de 2 horas, 2 vezes por ano, soma 4 horas por ano e raramente paga uma automação de 40 horas, salvo se o risco por execução for alto (então aplique a linha de decisão sobre risco).

## Referências

**Livros**

- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy (orgs.), *Site Reliability Engineering*, cap. 5 "Eliminating Toil" — https://sre.google/sre-book/eliminating-toil/ — embasa: definição e seis características de toil, o que não é toil, teto de 50%, piso de plantão, efeitos sobre carreira, moral e retenção, engenharia versus toil.
- Betsy Beyer, Niall Richard Murphy, David K. Rensin, Kent Kawahara, Stephen Thorne (orgs.), *The Site Reliability Workbook*, cap. "Eliminating Toil" — https://sre.google/workbook/eliminating-toil/ — embasa: medição por unidade objetiva, taxonomia de toil, estratégias de redução, cálculo de retorno e benefícios indiretos, riscos e armadilhas da automação, estudos de caso.
- Betsy Beyer et al. (orgs.), *Site Reliability Engineering*, sumário (confirma o capítulo 5 como "Eliminating Toil") — https://sre.google/sre-book/table-of-contents/ — embasa: localização do capítulo na parte de princípios.
- David Blank-Edelman (org.), *Seeking SRE*; Limoncelli, Chalup, Hogan, *The Practice of Cloud System Administration* (não aberto: citados por conhecimento consolidado) — embasa: contexto geral de automação e administração de sistemas, sem regra específica deste tópico.

**Artigos/papers**

- Lisanne Bainbridge, "Ironies of Automation", *Automatica*, 1983 (artigo original não aberto: citado por conhecimento consolidado; conteúdo confirmado pelo resumo de blog listado abaixo) — embasa: degradação de habilidade do operador, monitoramento passivo, automação que esconde deriva, treinamento (Regras 24 e 25).

**Blogs**

- Google Cloud blog, "Identifying and tracking toil using SRE principles" — https://cloud.google.com/blog/products/management-tools/identifying-and-tracking-toil-using-sre-principles — embasa: rastrear pedidos por tíquete, pesquisa trimestral e perguntas, metadados leves (tipo, dificuldade, executor), medição mensal ou trimestral, toil versus complexidade, restringir toil a papéis designados.
- Adrian Colyer, "Ironies of automation", *the morning paper* — https://blog.acolyer.org/2020/01/08/ironies-of-automation/ — embasa: resumo detalhado do artigo de Bainbridge e implicações para operadores.

**Sites/guias de referência**

- sre.google, recurso aberto com os dois livros acima — https://sre.google/sre-book/eliminating-toil/ — embasa: texto de referência primário para todas as regras sobre definição, teto e redução de toil.
