---
assunto: produto-ux-e-processo
topico: metricas-de-fluxo-de-trabalho
resumo: "Como medir o fluxo de itens de trabalho (tempo de ciclo, vazão, WIP, idade), ler diagrama de fluxo cumulativo e dispersão com percentis, definir expectativa de nível de serviço e evitar o mau uso de métricas como meta."
quando_ler: "ao definir como um time mede entrega e previsibilidade, ao montar painéis de fluxo, ao interpretar um diagrama de fluxo cumulativo ou ao ver uma métrica virar meta ou ranking entre times"
relacionados: [produto-ux-e-processo/20-fundamentos-de-agilidade-e-pensamento-lean, produto-ux-e-processo/21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso, produto-ux-e-processo/23-cadencias-e-ritos-do-time, produto-ux-e-processo/25-definicao-de-pronto-e-politicas-explicitas, produto-ux-e-processo/26-retrospectivas-e-melhoria-continua, produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas, produto-ux-e-processo/27-antipadroes-e-criterios-de-escolha-em-produto-e-processo]
---
# Métricas de fluxo de trabalho

## Conceitos

**Fluxo** é o movimento de itens de trabalho (cada um entrega valor ao cliente) por um processo, do início ao fim. As métricas de fluxo medem esse movimento a partir de datas de entrada e saída de cada item, sem depender de estimativa de esforço. O sistema medido é o fluxo de trabalho do time, com pontos de início e de fim definidos explicitamente (ver [políticas explícitas](./25-definicao-de-pronto-e-politicas-explicitas.md)).

As quatro medidas básicas:

| Métrica | Definição | Natureza |
|---|---|---|
| **WIP** (trabalho em progresso) | Quantidade de itens iniciados e ainda não finalizados, em um instante | Contagem instantânea |
| **Vazão** (*throughput*) | Quantidade de itens finalizados por unidade de tempo, contados exatamente | Contagem por período |
| **Idade do item** (*work item age*) | Tempo decorrido desde o início de um item ainda em andamento até hoje | Indicador antecedente: só existe para itens abertos |
| **Tempo de ciclo** (*cycle time*) | Tempo decorrido entre o início e o fim de um item, conforme os pontos definidos pelo time | Indicador consequente: só existe para itens finalizados |

Termos vizinhos, para não confundir:

- **Tempo de entrega** (*lead time*): do pedido do cliente (ou entrada no backlog) até a entrega. Tem pontos de início e fim mais externos que o tempo de ciclo. Registre qual intervalo cada nome cobre; o nome importa menos que a definição escrita.
- **Tempo de ciclo é tempo decorrido (calendário), não tempo de esforço.** Inclui esperas, filas e bloqueios. O tempo em que alguém de fato trabalha (*touch time*) costuma ser fração pequena do total; o resto é espera.
- Um time pode renomear as métricas (ex.: "tempo de fluxo" para tempo de ciclo), desde que mantenha a definição.

**Relação entre as três principais: Lei de Little.** Em média, `tempo de ciclo médio = WIP médio ÷ vazão média`. Reduzir tempo de ciclo exige reduzir WIP ou aumentar vazão (itens menores ajudam a segunda). É lei de médias: não prevê um item individual. Só vale se o sistema for razoavelmente estável:

1. A taxa média de chegada (itens iniciados) é igual à taxa média de saída (itens finalizados) no período observado.
2. Todo item iniciado acaba saindo do sistema (sem itens abandonados em silêncio).
3. A idade média do WIP não cresce nem diminui.
4. A variação do WIP é pequena.
5. As unidades são consistentes (itens contados de forma comparável).

**Diagrama de fluxo cumulativo (CFD).** Gráfico de áreas empilhadas: eixo horizontal é tempo; cada banda é uma etapa do fluxo; a altura acumulada mostra quantos itens (contagem, não pontos) já chegaram àquela etapa. Leituras:

- **Vertical** em um dia: WIP naquele dia (distância entre a linha de início e a de fim).
- **Horizontal** em uma altura: aproximação do tempo de ciclo médio. É aproximação porque o gráfico não rastreia se os itens que saem são exatamente os que entraram antes.
- **Inclinação** das linhas de entrada e saída: taxa de chegada e vazão.
- **Linhas paralelas**: sistema estável, premissas da Lei de Little plausíveis. **Linhas que se afastam**: WIP crescendo (chegada > saída). **Linhas que se aproximam**: WIP caindo.

Deformações comuns e o que sugerem:

| Forma no CFD | Leitura |
|---|---|
| Trecho horizontal (plano) na linha de saída | Nada finalizado no período: itens parados ou bloqueados |
| Degraus | Trabalho entregue em lotes (liberação periódica, não contínua) |
| Banda que engorda | Fila ou gargalo na etapa seguinte à banda |
| Banda que some | Etapa sem trabalho (faminta) |
| Bandas se alargando ou estreitando | Premissa de estabilidade violada: previsões por médias perdem validade |

**Gráfico de dispersão do tempo de ciclo (*scatterplot*).** Cada ponto é um item finalizado: eixo X = data de conclusão, eixo Y = tempo de ciclo. Sobre ele desenham-se linhas de **percentil** (comumente 50, 70, 85 e 95). O percentil de uma amostra é calculado sobre todo o conjunto, enquanto o CFD é retrato de um período.

**Por que percentil e não média.** Tempo de ciclo tem cauda longa e assimétrica: poucos itens muito demorados puxam a média e escondem o que acontece na maioria. Percentil responde à pergunta que importa: "com que probabilidade um item termina em N dias ou menos?". O percentil 85 igual a 16 dias significa que cerca de 85% dos itens do mesmo tipo terminaram em 16 dias ou menos. Médias também não carregam informação de risco.

**Expectativa de nível de serviço (SLE).** Previsão de quanto um item deveria levar do início ao fim. Tem duas partes: um período e a probabilidade de cumpri-lo ("em até 16 dias, com 85%"). Baseia-se no tempo de ciclo histórico e fica visível junto à definição do fluxo. Sem histórico, vale um palpite assumido como provisório até haver dados. Serve de referência para impedir que itens envelheçam sem necessidade. Não é contrato nem meta de desempenho.

**Idade do item como indicador antecedente.** Tempo de ciclo só aparece depois que o item termina: já é tarde. A idade dos itens abertos, comparada às linhas de percentil do histórico (e à SLE), mostra quais itens estão em risco agora e permite agir antes do atraso. Um gráfico de WIP por etapa com a idade de cada item e as linhas de percentil sobrepostas é a visualização típica.

**Leitura de estabilidade e variação.** Um sistema é previsível quando a variação do tempo de ciclo e da vazão vem de causas comuns (ruído normal do processo) e não de causas especiais (eventos pontuais). Pontos fora do padrão são sinal para investigar a causa, não para punir; oscilação dentro do padrão não pede reação item a item. Distinga antes de agir, senão se "corrige" ruído e piora o sistema.

**Para que servem.** As métricas existem para informar práticas de gestão do fluxo: definir e visualizar o fluxo, gerenciar ativamente os itens em andamento e melhorar o fluxo ([gestão de fluxo e limite de WIP](./21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md)). Métrica que não muda decisão é custo sem retorno. Aquelas quatro são o mínimo; times devem somar medidas de contexto (ex.: qualidade, tipo de item, bloqueios).

**Fora de escopo, apontado.** Previsão por simulação e estimativa baseada em vazão: ver [planejamento-e-requisitos](../planejamento-e-requisitos/). Métricas de entrega de software (frequência de implantação, tempo de recuperação): ver [entrega-continua](../entrega-continua/). Experiência do desenvolvedor: ver [sociotecnico](../sociotecnico/). Métricas operacionais: ver [observabilidade-e-operacao](../observabilidade-e-operacao/). Métricas de produto e resultado: ver [métricas de produto](./10-metricas-de-produto-e-arvore-de-metricas.md).

## Regras

1. **DEVE** registrar para cada item a data/hora de início e de fim, com os pontos de início e fim definidos por escrito e iguais para todos os itens do mesmo tipo. Porque: sem definição estável, cada medida muda de significado e não se compara com o próprio histórico.
2. **DEVE** contar itens, não pontos de esforço, para vazão e CFD. Porque: contagem é objetiva e não depende de estimativa; funciona se os itens forem dimensionados de forma razoável ("tamanho certo"), não idênticos.
3. **DEVE** tratar tempo de ciclo como tempo decorrido de calendário, incluindo esperas. Porque: é o que o cliente experimenta, e a espera costuma dominar o total.
4. **DEVE** descrever tempo de ciclo com percentis e nunca só com média. Porque: a distribuição tem cauda longa; a média não expressa risco nem probabilidade.
5. **DEVE** analisar tipos de item diferentes (ex.: defeito, funcionalidade, tarefa técnica) em separado quando suas distribuições diferirem. Porque: misturar tipos gera uma distribuição que não descreve nenhum deles.
6. **DEVE** incluir na medição os itens finalizados por descarte ou abandono ou, ao menos, registrá-los à parte. Porque: ocultá-los infla a vazão e viola a premissa de que todo item iniciado sai do sistema.
7. **DEVE** acompanhar a idade dos itens em andamento e compará-la ao percentil escolhido (ou SLE). Porque: é o único indicador das quatro medidas que permite agir enquanto o item ainda está aberto.
8. **DEVE** definir a SLE com tempo e probabilidade, derivados do histórico, e revisá-la quando a distribuição mudar. Porque: um prazo sem probabilidade não diz quanto risco aceita.
9. **DEVERIA** verificar no CFD se as linhas de chegada e saída são aproximadamente paralelas antes de usar a Lei de Little ou projeções baseadas em médias. Porque: bandas que se afastam indicam WIP crescente e invalidam a premissa de estabilidade.
10. **DEVERIA** usar a janela de histórico representativa (ex.: semanas ou meses recentes, sem eventos extremos já corrigidos). Porque: amostra muito antiga ou muito curta distorce percentis.
11. **DEVERIA** usar as métricas para perguntar "o que está atrapalhando o fluxo?" em revisões do time ([retrospectivas](./26-retrospectivas-e-melhoria-continua.md), [cadências](./23-cadencias-e-ritos-do-time.md)). Porque: o valor está na decisão de melhorar, não no número.
12. **DEVERIA** acompanhar uma medida de qualidade ao lado das de fluxo. Porque: fluxo rápido com retrabalho alto é falsa melhora.
13. **EVITAR** velocidade (soma de pontos por iteração) como meta, como indicador de produtividade ou como base de comparação entre times. Porque: pontos não são unidade padrão, e a meta induz inflação de estimativa (lei de Goodhart).
14. **EVITAR** transformar qualquer métrica de fluxo (tempo de ciclo, vazão, WIP) em meta individual ou de time, ou em ranking. Porque: as mesmas distorções da velocidade aparecem (itens fatiados só para contar, itens difíceis evitados, definição de pronto afrouxada).
15. **EVITAR** reagir a cada ponto isolado do gráfico ou a variações dentro do padrão. Porque: ruído normal vira "caça ao culpado" e instabiliza o processo.
16. **EVITAR** medir produtividade individual com métricas de fluxo. Porque: elas medem o sistema, e o trabalho de apoio que eleva o resultado do time é invisível para a métrica.
17. **EVITAR** usar a Lei de Little ou a média para prometer prazo de um item específico. Porque: é lei de médias; a promessa individual usa percentil e idade.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa dizer quanto um item deve levar | Use percentil do tempo de ciclo (ex.: 85%) como SLE | Sem histórico, assuma palpite explícito e provisório e colete dados |
| Quer saber quais itens abertos estão em risco | Compare idade de cada item às linhas de percentil/SLE | Se não há datas de início confiáveis, comece registrando-as |
| CFD com bandas se afastando | Investigue por que itens entram mais rápido do que saem; reduza WIP ou entrada ([limite de WIP](./21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md)) | Se paralelas, médias e Lei de Little são utilizáveis |
| Banda engordando entre duas etapas | Ataque o gargalo na etapa seguinte; considere limitar WIP antes dele | Se bandas finas e uniformes, procure a espera em outros pontos |
| Degraus no CFD | Avalie entrega em lotes; reduza tamanho do lote ou frequência de liberação | Se contínuo, siga monitorando |
| Tempo de ciclo muito disperso | Separe por tipo de item e investigue causas especiais (outliers) | Se uma única distribuição coerente, use percentis do conjunto |
| Pessoa pede "velocidade" para comparar times | Recuse a comparação; use medidas de resultado e fluxo dentro de cada time | Se for só planejamento interno do time, velocidade em faixa é aceitável |
| Pedem meta numérica de tempo de ciclo | Reformule como SLE (probabilidade + período) e como instrumento de melhoria, sem consequência individual | Se a cobrança é inevitável, acompanhe também qualidade e distribuição inteira |
| Medida de fluxo "melhorou" de repente | Verifique definição de pronto, fatiamento de itens e descarte antes de comemorar | Se o ganho vem de menos WIP e menos espera, confirme e consolide |
| Itens de tamanhos muito diferentes | Dimensione para "tamanho certo" (cabe na SLE) em vez de estimar em pontos | Se tamanhos já homogêneos, contar itens basta |

> Nota (posição minoritária): alguns praticantes distinguem estritamente "tempo de ciclo" (tempo de trabalho ativo) de "tempo decorrido". A posição dominante nas fontes de fluxo adotadas aqui é medir tempo decorrido entre início e fim, com pontos definidos pelo time. Se usar a outra definição, nomeie-a explicitamente.

> Nota (posição minoritária): há quem defenda velocidade como boa ferramenta de planejamento interno de um time, usada como faixa histórica. É consenso que ela falha quando vira meta ou comparação entre times; o desacordo é apenas se ela merece ser mantida internamente. Esta base não proíbe o uso interno, proíbe a meta e a comparação. Cuidado: as próprias métricas de fluxo também sofrem a lei de Goodhart.

## Checklist

**Ao planejar**

- [ ] Pontos de início e fim do fluxo definidos por escrito e visíveis.
- [ ] Cada item registra data de início e de fim (inclusive itens descartados).
- [ ] Tipos de item separados quando as distribuições diferem.
- [ ] Quatro medidas básicas coletadas: WIP, vazão, idade do item, tempo de ciclo.
- [ ] Painel com CFD, dispersão com percentis e idade dos itens em andamento.
- [ ] SLE proposta (período + probabilidade) a partir do histórico.
- [ ] Acordado que as métricas são para o time melhorar, não para ranking.
- [ ] Medida de qualidade escolhida para acompanhar o fluxo.

**Ao revisar**

- [ ] CFD: linhas de chegada e saída paralelas? Há planos, degraus, bandas engordando ou sumindo?
- [ ] Dispersão: percentil 85 (ou o adotado) mudou? Há outliers com causa conhecida?
- [ ] Idade: quais itens abertos já passaram do percentil escolhido? Qual ação para cada um?
- [ ] A SLE foi cumprida na proporção prometida?
- [ ] Alguma métrica virou meta, bônus ou comparação entre times?
- [ ] Houve mudança de definição de pronto, fatiamento ou descarte que explique melhora súbita?
- [ ] Média usada em algum lugar em que cabia percentil?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Velocidade em ranking entre times ou como meta | Parar a publicação do ranking; avaliar por resultados (qualidade, valor, previsibilidade) |
| Estimativas crescem a cada iteração e a velocidade sobe sem mais entrega | Voltar a contar itens; medir vazão e tempo de ciclo |
| Relatório traz só tempo de ciclo médio | Trocar por dispersão com percentis e SLE |
| Meta "reduzir tempo de ciclo em X%" por pessoa ou time | Reformular como instrumento de melhoria do sistema; atacar espera e WIP |
| Itens fatiados artificialmente para elevar vazão | Definir "tamanho certo" pelo valor entregável; acompanhar valor e qualidade |
| Itens difíceis ou incertos evitados porque pioram a métrica | Medir tipos separadamente; proteger itens importantes da pressão numérica |
| Itens iniciados e esquecidos, sem descarte formal | Registrar descartes; revisar idade e fechar ou retomar |
| Previsão de prazo de item único pela Lei de Little ou por média | Usar percentil e idade do item |
| CFD com bandas se afastando ignorado | Tratar como alarme de WIP crescente; limitar entrada |
| Reação a cada ponto fora da média | Separar causas comuns de especiais; investigar só as especiais |
| Medir produtividade individual por itens concluídos | Medir o fluxo do sistema; avaliar contribuição por outros meios |
| Dashboard rico, ninguém muda nada | Ligar cada métrica a uma decisão ou ritual; remover as que não informam ação |
| Tempo de ciclo mede só o trabalho ativo e esconde as filas | Medir tempo decorrido; mostrar espera por etapa |
| Todos os tipos de item numa única dispersão | Separar por tipo |

## Exemplo agnóstico

Registro mínimo por item e cálculo das medidas, em pseudocódigo:

```
item { id, tipo, inicio: data, fim: data|nulo, descartado: bool }

wip(dia)          = contar itens onde inicio <= dia e (fim é nulo ou fim > dia)
vazao(periodo)    = contar itens onde fim dentro de periodo
idade(item, hoje) = hoje - item.inicio                 // só itens abertos
ciclo(item)       = item.fim - item.inicio             // só itens finalizados
                    // tempo decorrido de calendário, incluindo esperas

percentil(p, tipo, janela) =
    valores = [ciclo(i) para i finalizados em janela com i.tipo == tipo]
    ordenar(valores); retornar valores[ceil(p/100 * n) - 1]

SLE(tipo) = { periodo: percentil(85, tipo, janela_representativa), prob: 85% }

// Ação diária: itens em risco
para i em itens_abertos(tipo):
    se idade(i, hoje) >= percentil(70, tipo, janela):  sinalizar "atenção"
    se idade(i, hoje) >= SLE(tipo).periodo:            sinalizar "agir agora"

// Verificação de estabilidade (CFD): comparar inclinação de chegada e saída
chegadas = contar itens iniciados na semana
saidas   = vazao(semana)
se chegadas(janela) >> saidas(janela) repetidamente:    WIP crescendo → conter entrada
```

Exemplo de leitura: histórico de 40 itens do tipo "funcionalidade" resulta em percentil 85 = 16 dias. SLE: "16 dias ou menos, 85% das vezes". Item aberto há 12 dias fica entre os percentis 70 e 85: sinalizado para conversa no próximo encontro do time (swarming, remover bloqueio, reduzir escopo). Item aberto há 17 dias já passou da SLE: ação imediata, e a causa vira tema de melhoria.

## Referências

**Livros**

- Daniel S. Vacanti, *Actionable Agile Metrics for Predictability*, capítulos sobre métricas de fluxo, Lei de Little, CFD e dispersão (não aberto: citado por conhecimento consolidado) — resenha técnica aberta: https://www.thoughtworks.com/en-sg/insights/blog/book-review-actionable-agile-metrics-predictability — embasa: escopo do livro (tempo de ciclo, vazão, WIP, CFD, Lei de Little e violações, dispersão com percentis); regras 2, 4, 9.

**Artigos/papers**

- Martin Fowler, *CannotMeasureProductivity* — https://martinfowler.com/bliki/CannotMeasureProductivity.html — embasa: regras 14, 16 (limites da medição de produtividade; indicadores de time só como tendência aproximada).
- Daniel Vacanti e John Coleman, *The Kanban Guide* (medidas de fluxo) — https://kanbanguides.org/english/ — embasa: definições de WIP, vazão, idade do item e tempo de ciclo; SLE com período e probabilidade; uso das métricas para informar as práticas do método.

**Blogs**

- Scrum.org, *Getting to 85% with agile metrics (ActionableAgile), parte 2* — https://www.scrum.org/resources/blog/getting-85-agile-metrics-actionableagile-part-2 — embasa: leitura vertical e horizontal do CFD, convergência e divergência de linhas, percentil 85 como confiança.
- Scott Logic, *Agile progress and quality reporting* — https://blog.scottlogic.com/2020/02/29/agile-progress-and-quality-reporting.html — embasa: deformações do CFD (planos, degraus, bandas que somem ou engordam), Lei de Little e suas premissas, percentis na dispersão.
- Scrum.org, *Gaming velocity: how not to measure success and what to avoid* — https://www.scrum.org/resources/blog/gaming-velocity-how-not-measure-success-and-what-avoid — embasa: lei de Goodhart aplicada à velocidade e formas de manipulação (regras 13, 14).
- Mountain Goat Software, *Don't compare team velocities* — https://www.mountaingoatsoftware.com/agile/agile-leadership/dont-compare-team-velocities — embasa: por que a comparação entre times é inválida e a alternativa por resultados.

**Sites/guias de referência**

- ActionableAgile (página de recursos) — https://www.actionableagile.com/resources/ — embasa: apenas a existência de material de treinamento do autor; não detalha as métricas.
