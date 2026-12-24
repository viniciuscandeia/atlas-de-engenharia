---
assunto: planejamento-e-requisitos
topico: estimativa
resumo: Como estimar e prever esforço e prazo de software como faixas probabilísticas (analogia, três pontos, estimativa relativa, previsão por vazão com simulação), separar estimativa de meta e compromisso, mitigar vieses e decidir quando não estimar.
quando_ler: ao ser pedido um prazo ou custo, ao montar o plano de entrega, ao comprometer data com stakeholders, ao escolher a técnica de estimativa para a fase do projeto, ao reestimar com dados reais ou ao avaliar se vale a pena estimar.
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, planejamento-e-requisitos/16-arquitetura-minima-viavel, planejamento-e-requisitos/18-priorizacao-de-escopo, planejamento-e-requisitos/19-roadmap-incremental, escalabilidade-e-performance, custo-e-eficiencia, produto-ux-e-processo, decisoes-e-documentacao]
---
# Estimativa e previsão de esforço e prazo

## Conceitos

**Estimativa, meta e compromisso são coisas diferentes.**

- **Estimativa**: previsão de quanto tempo ou custo o trabalho vai consumir. É uma afirmação sobre a realidade, sujeita a erro. Não depende do que se deseja.
- **Meta**: objetivo de negócio desejável (data de uma feira, exigência regulatória, janela de mercado). Existe independentemente da estimativa e pode ser inalcançável.
- **Compromisso**: promessa de entregar funcionalidade definida, com nível de qualidade definido, até uma data. Pode ser igual à estimativa, mais agressivo ou mais conservador. É decisão de negócio tomada *a partir* da estimativa e do risco aceito.
- Pedido de "estimativa" feito por quem gerencia muitas vezes é pedido de compromisso ou de plano para atingir uma meta. O primeiro passo é descobrir qual dos três se está pedindo.

**Estimar não é planejar.** Estimar responde "quanto". Planejar responde "como e em que ordem". Um plano alterado (menos escopo, mais pessoas, outra sequência) produz outra estimativa. Sequenciamento de entregas está em [19-roadmap-incremental](./19-roadmap-incremental.md).

**Para que serve estimar.** A estimativa vale quando ajuda a tomar uma decisão significativa: escolher entre iniciativas concorrentes, coordenar equipes dependentes, servir de linha de base para avaliar mudanças de escopo e provocar a conversa técnica sobre como o trabalho será feito. Sem decisão associada, estimar é desperdício. Um bom resultado de estimativa não é acertar o número: é dar à liderança uma visão da realidade clara o bastante para controlar o projeto rumo à meta ou renegociá-la a tempo.

**Estimativas são sistematicamente otimistas.** O erro não é aleatório: é enviesado para baixo. Causas: *falácia do planejamento* (planejadores olham os detalhes do próprio plano, a "visão de dentro", e ignoram a distribuição de resultados de projetos parecidos), ancoragem em valores convenientes, excesso de confiança, pressão para agradar (representação estratégica) e a lei de Hofstadter: sempre leva mais tempo do que se espera, mesmo considerando a lei. Saber do viés não o elimina: a correção tem de ser de método (dados, faixas, visão de fora).

> Nota (regra dos noventa-noventa): aforismo atribuído a Tom Cargill (Bell Labs) e difundido por Jon Bentley na coluna "Programming Pearls" da *Communications of the ACM* de setembro de 1985 (onde recebeu o nome "regra da credibilidade"): os primeiros 90% do código consomem os primeiros 90% do tempo, e os 10% restantes consomem os outros 90%. A soma passa de 100% de propósito: é ironia sobre cronogramas estourados, não medição (a Wikipedia o chama de aforismo bem-humorado, e nenhuma fonte aberta apresenta medição que fixe os percentuais). Uso legítimo: lembrar que integração, endurecimento, correção de arestas e implantação costumam ser subestimados e justificar reserva explícita de tempo para eles (ver regra 14 e o antipadrão de estimar só o desenvolvimento). Não usar os números como fator de multiplicação.

**Visão de dentro × visão de fora.**

- *Visão de dentro*: decompor o trabalho específico e somar. Útil para entender o trabalho, tende ao otimismo.
- *Visão de fora*: perguntar como terminaram trabalhos semelhantes e posicionar este nessa distribuição. É o remédio contra a falácia do planejamento e é mais forte em trabalho não rotineiro, onde o otimismo é maior.

**Incerteza varia com o que já foi decidido, não com o relógio.** O "cone da incerteza" afirma que a faixa de erro da estimativa se estreita ao longo das fases (no início, de cerca de 0,25x a 4x do valor real). Dois cuidados: (a) o cone é o melhor caso, não uma lei; a incerteza só diminui quando decisões e descobertas a eliminam, e nada a reduz sozinha com a passagem do tempo; (b) as faixas originais foram definidas de modo subjetivo, e dados empíricos de projetos reais mostram faixas largas durante todo o projeto. Consequência prática: no início, comunique faixa larga e estreite-a com trabalho de redução de incerteza (protótipos, fatias verticais, decisões de escopo), e não com insistência.

**Famílias de técnicas.**

| Família | Ideia | Insumo | Melhor uso |
|---|---|---|---|
| Analogia / classe de referência | Comparar com trabalhos concluídos parecidos | Histórico de entregas reais | Início, pouca definição; visão de fora |
| Decomposição (de baixo para cima) | Dividir em partes pequenas, estimar e somar | Lista de tarefas ou entregáveis | Trabalho conhecido e incerteza alta no todo |
| Três pontos | Faixa por item: otimista, provável, pessimista | Julgamento especializado | Itens com incerteza assimétrica |
| Estimativa relativa | Tamanho comparado a itens de referência, em escala discreta | Itens de referência, consenso do time | Backlog de itens pequenos, equipe estável |
| Paramétrica | Modelo que converte tamanho medido em esforço, calibrado com dados próprios | Medida de tamanho e histórico | Organização com base histórica consistente |
| Previsão por vazão (throughput) | Simular o futuro reamostrando a vazão e o tempo de ciclo observados | Série histórica de itens concluídos | Trabalho em andamento, fluxo estável |

**Estimativa relativa e pontos de história.** Em vez de horas, a equipe compara cada item com outros já entendidos e classifica numa escala discreta e crescente (sequência tipo Fibonacci, ou tamanhos de camiseta: P, M, G, GG). O tamanho resume quatro fatores: quantidade de trabalho, risco, incerteza e complexidade. Pontos não são duração: "1 ponto = 1 dia" converte estimativa relativa em estimativa de tempo disfarçada, gera pressão e inflação. A **velocidade** (pontos concluídos por iteração) serve para prever, não para medir desempenho nem para comparar equipes: o "5" de uma equipe não é o "5" de outra. Quando a velocidade vira meta, os pontos inflam.

**Planning poker.** Cada pessoa escolhe a estimativa em silêncio, as cartas são reveladas juntas, quem deu o maior e o menor valor explica o raciocínio, há discussão e nova rodada se necessário. A revelação simultânea evita ancoragem. A dispersão inicial é informação: indica incerteza ou entendimento diferente do item. Forçar consenso apaga esse sinal. A técnica descende do método Delphi em banda larga.

**Três pontos (PERT).** Para cada item, três valores: otimista (a), provável (m), pessimista (b). Média esperada `E = (a + 4m + b) / 6` e desvio padrão `DP = (b − a) / 6`. Para um conjunto de itens não correlacionados: `E_total = soma(E_i)` e `DP_total = raiz(soma(DP_i²))`. Limites: a precisão não supera a das três entradas; somar variâncias supõe independência (na prática, atrasos são correlacionados: mesma equipe, mesma dependência); a aproximação normal pede dezenas de itens e estimativas individuais não enviesadas.

**Previsão probabilística por vazão.** Em vez de estimar cada item, mede-se o que o sistema realmente entrega.

- *Vazão (throughput)*: itens concluídos por período.
- *Tempo de ciclo*: tempo entre iniciar e concluir um item.
- *Trabalho em andamento*: itens iniciados e não concluídos.
- *Previsão*: afirmação sobre o futuro que contém incerteza (faixa e probabilidade), e não um número único.

A **simulação de Monte Carlo** sorteia, milhares de vezes, valores da vazão histórica para construir cenários possíveis. Contando os resultados obtém-se uma distribuição e, dela, percentis. Duas perguntas típicas: "quando terminam N itens?" (resultado: distribuição de datas) e "quantos itens cabem até a data X?" (resultado: distribuição de quantidades; com 85% de confiança o número é um *mínimo*: "85% de chance de concluir ao menos K itens"). A previsão vale se o futuro se parecer com o passado: mudança de equipe, tipo de trabalho ou política invalida o histórico até haver dados novos. A técnica opera sobre **itens concluídos**, e não sobre pontos ou horas: pressupõe itens de tamanho de mesma ordem de grandeza, o que exige fatiamento disciplinado ([13-historias-de-usuario-e-fatiamento](./13-historias-de-usuario-e-fatiamento.md)).

**Estabilidade do processo condiciona a previsão.** A relação entre tempo de ciclo médio, trabalho em andamento médio e vazão média só se mantém quando: a entrada média iguala a saída média; todo trabalho iniciado é concluído; o trabalho em andamento é aproximadamente o mesmo no início e no fim do intervalo; a idade média do trabalho em andamento não cresce; e as unidades são consistentes. Dessas, a que mais destrói previsibilidade é deixar itens envelhecerem. Esta relação serve para *diagnosticar* estabilidade, não como fórmula de previsão de prazo (médias escondem a variação que importa).

**Reference class forecasting (previsão por classe de referência).** Três passos: (1) identificar uma classe de projetos passados comparáveis, ampla o bastante para ter significado estatístico e estreita o bastante para ser comparável; (2) estabelecer a distribuição de resultados da classe (prazo e custo reais, ou razão real/estimado); (3) posicionar o projeto nessa distribuição e escolher o percentil conforme o risco aceitável. Não tenta prever eventos específicos do projeto. Pode-se obter *acréscimos* (uplifts) empíricos por classe: quanto menor o risco aceito de estouro, maior o acréscimo.

**Buffers e contingência.** Contingência é reserva explícita, dimensionada pelo nível de confiança exigido, e não margem escondida em cada tarefa (margens escondidas são consumidas, pela tendência de o trabalho ocupar o tempo disponível, e ninguém as vê). A reserva é agregada no nível do projeto ou da entrega e consumida de forma visível. Ela é a diferença entre a estimativa central e o compromisso.

**#NoEstimates.** Movimento que questiona a utilidade das estimativas detalhadas de esforço, sobretudo sobre listas fixas de requisitos. Variantes: abandono total (posição mais rara) e redução (trabalhar em itens pequenos priorizados, entregar, e prever pela vazão após poucas iterações). Os críticos respondem que previsão por vazão ou por projetos semelhantes também é estimar, que organizações valorizam previsibilidade e que estimar é competência que se melhora. A posição consolidada: a pergunta é econômica e técnica, e não doutrinária; estime o que sustenta uma decisão e dispense o resto.

## Regras

1. **DEVE** distinguir estimativa, meta e compromisso antes de responder a qualquer pedido de prazo. Porque: confundi-los transforma previsão em promessa e gera pressão sobre o número.
2. **DEVE** declarar para que decisão a estimativa serve, e com que precisão ela precisa ser conhecida. Porque: estimativa sem decisão é desperdício, e a precisão exigida define a técnica mais barata.
3. **DEVE** comunicar a estimativa como faixa com nível de confiança (por exemplo, "50% até X, 85% até Y"), nunca como ponto único. Porque: o ponto único oculta a incerteza e vira compromisso implícito.
4. **DEVE** registrar premissas, escopo e data-base junto da estimativa e reestimar quando elas mudarem. Porque: estimativa envelhece; sem premissas ninguém sabe quando ela deixou de valer.
5. **DEVE** ajustar a faixa à fase: ampla quando requisitos e arquitetura ainda são incertos, reduzida só após decisões que removam incerteza. Porque: a incerteza não diminui com o tempo, diminui com decisões e descobertas.
6. **DEVE** usar dados reais de trabalhos concluídos (visão de fora) como âncora, antes ou junto da decomposição. Porque: a visão de dentro é sistematicamente otimista.
7. **DEVE** reestimar e reprever com dados reais a cada ciclo e comparar previsto × realizado. Porque: o ciclo de feedback calibra a equipe e mede o viés.
8. **DEVERIA** estimar de cima para baixo (analogia) e de baixo para cima (decomposição) de forma independente e confrontar os resultados. Porque: cada método cobre a fraqueza do outro e a independência evita ancoragem.
9. **DEVERIA** combinar estimativas de várias pessoas ou de métodos distintos e discutir as divergências. Porque: a combinação costuma ser tão boa quanto o melhor insumo, e a divergência revela incerteza.
10. **DEVERIA** fazer as pessoas estimarem em silêncio e revelarem juntas, antes de qualquer discussão. Porque: o primeiro número dito ancora os demais.
11. **DEVERIA** elicitar a faixa fixando mínimo e máximo como proporções do valor provável e depois avaliando a confiança nessa faixa, em vez de pedir ao especialista "o mínimo e o máximo com 90% de certeza". Porque: faixas autoproduzidas costumam ser estreitas demais (acerto real muito abaixo do nominal).
12. **DEVERIA** usar previsão por vazão quando houver histórico de itens concluídos e fluxo estável (itens de tamanho semelhante, trabalho em andamento limitado). Porque: dispensa estimar item a item e reflete a variação real do sistema.
13. **DEVERIA** usar percentil alto (por exemplo, 85) para compromissos externos e percentil central (50) para planejamento interno e priorização. Porque: o percentil traduz o risco que o negócio aceita.
14. **DEVERIA** manter reserva (contingência) explícita no nível do projeto ou da entrega, dimensionada pela diferença entre percentis. Porque: reserva visível é gerenciável, reserva escondida é consumida.
15. **DEVERIA** estimar apenas o que está definido o suficiente e dividir ou investigar antes (spike) o que não está. Porque: estimar item mal entendido produz número enganoso.
16. **EVITAR** converter pontos em horas ou dias, usar velocidade como meta ou compará-la entre equipes. Porque: perde-se o caráter relativo, e as estimativas inflam.
17. **EVITAR** forçar consenso total no jogo de estimativa e ignorar a dispersão. Porque: a dispersão é o sinal de incerteza e de entendimento divergente.
18. **EVITAR** prazo calculado só com médias (vazão média, velocidade média). Porque: médias escondem a variação e dão ~50% de chance de acerto na melhor hipótese.
19. **EVITAR** usar a estimativa para avaliar desempenho individual ou punir desvio. Porque: pressão de avaliação reduz a precisão em tarefas difíceis e estimula inflar, esconder ou entregar sem qualidade.
20. **EVITAR** estimar o que não sustenta nenhuma decisão. Porque: estimativa tem custo e deve ser proporcional ao valor da decisão.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Projeto novo, requisitos vagos, decisão é "vale começar?" | Visão de fora: analogia/classe de referência, faixa ampla (por exemplo, 0,5x a 2x ou mais), registrar premissas | Se há histórico próprio detalhado, refine com decomposição |
| Existe uma meta de data fixa | Estimar o escopo possível até a data (faixa); negociar escopo e reserva | Se a data é compromisso legal, tratar escopo como variável e cortar por prioridade ([18-priorizacao-de-escopo](./18-priorizacao-de-escopo.md)) |
| Equipe estável, backlog de itens pequenos, sem histórico de vazão ainda | Estimativa relativa (pontos ou tamanhos) com planning poker; medir velocidade e vazão desde o início | Se o trabalho é muito heterogêneo, fatiar melhor ou estimar por três pontos |
| Há histórico suficiente de itens concluídos por período e processo estável | Previsão por vazão com Monte Carlo (itens, não pontos) | Se o processo é instável, estabilizar primeiro (limitar WIP, tratar itens envelhecidos) |
| Poucos itens grandes, incerteza alta e assimétrica por item | Três pontos por item, soma de variâncias com ressalva de correlação, depois contingência | Se são muitos itens pequenos, prefira vazão |
| Trabalho de tamanho único, urgente (correção de produção) | Não estimar: priorizar e fazer | Se várias correções disputam capacidade, priorizar por valor/risco |
| Itens divididos em partes de ordem de grandeza semelhante e ciclo curto | Possível dispensar estimativa por item; prever por vazão | Se o negócio precisa de orçamento ou data longa, manter estimativa grossa do todo |
| Stakeholder exige um único número | Dar o percentil que corresponde ao risco desejado e dizer o nível de confiança | Se insistir, devolver a decisão: "qual risco de atraso o negócio aceita?" |
| Previsão não agrada | Discutir o que muda a probabilidade (escopo, automação, qualidade, capacidade, dependências) | Nunca "melhorar" o número sem mudar o plano |
| Premissa-chave mudou (equipe, escopo, dependência, tecnologia) | Reestimar e reprever e comunicar a nova faixa | Se dados novos ainda faltam, usar a faixa antiga alargada e sinalizar |
| Meta de data vem de fora e é inviável pelo percentil 50 | Escalar o conflito cedo com opções: cortar escopo, adicionar capacidade com cautela, adiar | Não fingir compromisso que a estimativa não sustenta |

> Nota (posição minoritária): defensores de #NoEstimates, em versão forte, dispensam também a estimativa agregada de projeto e preferem entregar o item mais valioso primeiro e parar quando o valor não compensar. Críticos (por exemplo, a literatura clássica de estimativa) sustentam que previsão por vazão e por velocidade também são estimativas, que muitas decisões de orçamento e compromisso externo exigem previsão antecipada, e que a competência de estimar é necessária mesmo quando nem sempre usada. Este tópico adota a posição dominante: estimar proporcionalmente à decisão, com as menores técnicas que a sustentam.

> Nota (posição minoritária): o cone da incerteza é aceito como imagem de que a incerteza começa alta. Análises críticas de dados reais apontam que as faixas originais foram subjetivas e que o estreitamento automático não se verifica em muitos projetos; a leitura segura é tratá-lo como melhor caso.

> Nota (posição minoritária): parte da literatura de julgamento especializado mostra que decompor não melhora a precisão quando a incerteza do todo é baixa, e que estimativas de baixo para cima podem ser *mais* otimistas que as de cima para baixo. Daí a regra de usar as duas de forma independente.

## Checklist

**Ao planejar**

- [ ] Está claro se o pedido é estimativa, meta ou compromisso, e quem decide o compromisso?
- [ ] A decisão que a estimativa apoia está nomeada, com a precisão necessária?
- [ ] Escopo, premissas, exclusões e data-base estão escritos?
- [ ] Há uma estimativa de visão de fora (analogia ou classe de referência) e uma de visão de dentro, feitas de forma independente?
- [ ] A técnica escolhida casa com a fase e com o insumo disponível (histórico, itens, fluxo estável)?
- [ ] As pessoas estimaram em silêncio e revelaram juntas, com justificativa dos extremos?
- [ ] A faixa foi construída por proporção ou percentil, e não por "palpite de mínimo e máximo"?
- [ ] Itens muito incertos foram divididos ou receberam investigação antes de estimar?
- [ ] A contingência está explícita e dimensionada pelo nível de confiança exigido?
- [ ] O compromisso externo usa percentil compatível com o risco que o negócio aceita?
- [ ] Os riscos do plano estão em [05-riscos-premissas-e-incertezas](./05-riscos-premissas-e-incertezas.md) e alimentam a faixa?
- [ ] Está definido quando e com que gatilho a estimativa será refeita?

**Ao revisar**

- [ ] A estimativa é apresentada como faixa com confiança, e não como número único?
- [ ] Há histórico (previsto × realizado) usado para calibrar? A razão média real/estimado foi calculada?
- [ ] Previsão por vazão: o histórico é recente, representativo e inclui períodos de vazão zero? Os itens têm tamanho de mesma ordem?
- [ ] O processo está estável (entrada ≈ saída, itens envelhecidos tratados, trabalho em andamento limitado)?
- [ ] Pontos de história não foram convertidos em dias nem usados como meta ou entre equipes?
- [ ] Houve pressão ou punição sobre desvios que possa estar distorcendo as estimativas?
- [ ] A somatória de itens supôs independência? Dependências e correlações foram tratadas?
- [ ] Mudanças de escopo, equipe ou dependência desde a última estimativa foram refletidas?
- [ ] Há um mecanismo para avisar cedo de más notícias (mudança de percentil), em vez de descobrir na data?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Estimativa vira data prometida sem passar por negociação | Separar estimativa de compromisso; entregar faixa e deixar o negócio escolher o risco |
| "Estimativa" dada depois de o patrocinador dizer a data desejada | Recalcular sem a âncora; apresentar o que cabe na data e o que não cabe |
| Número único para projeto ainda sem requisitos | Faixa larga com premissas; plano de redução de incerteza |
| Cada tarefa com margem escondida, mas o projeto atrasa assim mesmo | Margem agregada e visível; foco em fluxo e em reduzir trabalho em andamento |
| Velocidade usada como meta ou ranking entre equipes | Usar velocidade só para prever; medir resultado entregue |
| Pontos convertidos em horas | Voltar a escala relativa; ou abandonar pontos e prever por itens |
| Estimar tudo no início e nunca reestimar | Reestimar a cada ciclo com dados reais; registrar variação |
| Faixa de "90%" que erra metade das vezes | Calibrar: medir taxa de acerto, usar proporções fixas e reduzir confiança declarada |
| Previsão por vazão sobre itens de tamanhos muito diferentes ou com muitos itens parados | Fatiar de forma consistente; tratar itens envelhecidos; limitar trabalho em andamento |
| Prazo calculado dividindo escopo pela vazão média | Simulação ou percentis do histórico completo |
| Todos concordam na hora, sem discussão | Revelação simultânea; pedir aos extremos que justifiquem |
| Estimativa só do desenvolvimento, sem testes, integração, correções, implantação e dependências | Estimar trabalho até "concluído de verdade", incluindo atividades de ponta a ponta |
| Estimar incluindo tarefas de investigação como se fossem de construção | Limitar investigação no tempo (caixa de tempo) e reestimar depois |
| Adicionar pessoas a um projeto atrasado como solução padrão | Reavaliar escopo e dependências; comunicação e treinamento custam capacidade |
| Debate sobre "estimar ou não" sem falar de decisão | Perguntar qual decisão depende do número e qual custo há em errar |
| Reestimativa só para "baixar o número" que desagradou | Mudar o plano (escopo, capacidade, risco), não o número |

## Exemplo agnóstico

**1. Três pontos para um pequeno conjunto de itens** (unidades: dias-pessoa)

```
item  a   m   b    E=(a+4m+b)/6   DP=(b-a)/6
A     2   4   12   5.0            1.67
B     3   5   9    5.3            1.00
C     1   2   10   3.2            1.50

E_total  = 5.0 + 5.3 + 3.2 = 13.5
DP_total = raiz(1.67^2 + 1.00^2 + 1.50^2) = raiz(6.03) = 2.46   (supõe independência)
faixa ~90%: 13.5 ± 1.645*2.46  ->  9.5 a 17.5 dias-pessoa
```

Ressalva: com três itens a aproximação normal é grosseira, e a faixa é só ilustrativa. Se A, B e C compartilham a mesma dependência, o desvio real é maior. Some um buffer pela correlação, e não pela independência. Para comprometer externamente, escolha o limite superior da faixa e não o valor central.

**2. Previsão por vazão com simulação (pseudocódigo)**

```
// historico[i] = itens concluídos no período i (manter zeros; usar períodos recentes e representativos)
// restantes    = itens que faltam, já fatiados em tamanho comparável
// crescimento  = distribuição observada de itens novos por período (escopo que aparece no caminho)

função simular(restantes, historico, crescimento, N = 10000):
    resultados = []
    repetir N vezes:
        faltam = restantes
        periodos = 0
        enquanto faltam > 0 e periodos < LIMITE:
            faltam = faltam - amostra_aleatoria(historico)
            faltam = faltam + amostra_aleatoria(crescimento)
            periodos = periodos + 1
        se faltam > 0:
            resultados.adicionar(INFINITO)      // não terminou: LIMITE não é prazo
        senão:
            resultados.adicionar(periodos)
    para cada p em [50, 70, 85, 95]:
        v = valor na posição teto(p/100 * N) de resultados em ordem crescente
        previsao[p] = v, se v < INFINITO
                      senão "não converge em LIMITE períodos: o escopo cresce perto da vazão ou acima dela"
    retornar previsao

saída exemplo:  p50 = 6 períodos, p70 = 7, p85 = 8, p95 = 10
comunicação:    "50% de chance de terminar em 6 períodos ou menos; 85% em 8 ou menos."
                Compromisso externo: 8 (ou data equivalente). Plano interno: 6.
```

Pergunta inversa ("quantos itens cabem em T períodos?"): simular T períodos, somar a vazão sorteada e ler o percentil de baixo: com 85% de confiança, a entrega é *no mínimo* o valor do percentil 15 da distribuição de itens concluídos.

**3. Comunicar a estimativa (modelo de texto)**

```
Estimativa de entrega do escopo E1 (data-base: <data>)
Premissas: equipe atual estável; dependência D1 disponível na semana 4; escopo conforme lista L.
Faixa:    50% até <data A>   |   85% até <data B>   |   95% até <data C>
Maior risco para a faixa: <incerteza X>; ação para reduzi-la: <spike/decisão> até <data>.
Próxima reestimativa: ao concluir <marco> ou se qualquer premissa mudar.
Para antecipar B: reduzir escopo em <itens> ou remover dependência D1.
```

**4. Reestimar com dados reais**

```
a cada ciclo:
    registrar previsto e realizado por item/entrega
    razao = realizado / previsto
    acumular razoes por classe de trabalho
    previsao_nova = estimativa_bruta * percentil(razoes, risco_aceito)   // classe de referência própria
    comparar faixa anterior com a nova; se saiu da faixa, abrir conversa sobre escopo/risco
```

## Referências

**Livros**

- Steve McConnell, *Software Estimation: Demystifying the Black Art*, cap. 1 ("What Is an Estimate?") — https://www.microsoftpressstore.com/articles/article.aspx?p=2191414 — embasa: definições de estimativa, meta e compromisso; dica de distinguir os três.
- Laurent Bossavit, *The Leprechauns of Software Engineering*, cap. 2 (cone da incerteza) — https://leanpub.com/read/leprechauns/leanpub-auto-chapter-2-the-cone-of-uncertainty — embasa: origem subjetiva do cone, simetria, crítica de que ele não se estreita sozinho e o contraponto dos dados empíricos posteriores.
- Daniel Vacanti, *Actionable Agile Metrics for Predictability* (10ª ed.), amostra do cap. 1 — https://s3.amazonaws.com/samples.leanpub.com/aamfp-10th-sample.pdf — embasa: definição de processo previsível, premissas de estabilidade, idade do trabalho em andamento como fator dominante, previsão como resposta a "quando ficará pronto?".
- Daniel Vacanti, *When Will It Be Done?*, página oficial com sumário — https://leanpub.com/whenwillitbedone — embasa: estrutura da previsão probabilística (itens únicos e múltiplos), percentis como previsão, advertências contra médias, uso de Lei de Little como previsão e estimativas.
- Mike Cohn, *Agile Estimating and Planning*, caps. sobre estimativa relativa e planning poker (não aberto: citado por conhecimento consolidado) — embasa: estimativa relativa, velocidade, planning poker; confirmado pelas páginas abertas do mesmo autor e do glossário abaixo.

**Artigos/papers**

- Bent Flyvbjerg, "From Nobel Prize to Project Management: Getting Risks Right", *Project Management Journal*, 2006 — https://arxiv.org/pdf/1302.3642 — embasa: falácia do planejamento, visão de dentro × de fora, três passos do reference class forecasting, acréscimos por percentil, exemplo do currículo (estimativa 18–30 meses, classe de referência 7–10 anos, 40% desistiram, realizado em 8 anos).
- Magne Jørgensen, "A Review of Studies on Expert Estimation of Software Development Effort", *Journal of Systems and Software*, 2004 — https://cms.simula.no/sites/default/files/publications/SE.4.Joergensen.2004.c.pdf — embasa: 12 princípios de estimativa por especialistas, estimar de cima para baixo e de baixo para cima de forma independente, ancoragem, excesso de confiança em intervalos (acerto de ~60% com 90% pedido; menos de 50% em projetos industriais), elicitação com proporções fixas (50% a 200%), combinação de estimativas, pressão de avaliação.

**Blogs**

- Martin Fowler, "PurposeOfEstimation" — https://martinfowler.com/bliki/PurposeOfEstimation.html — embasa: estimativa vale quando apoia decisão significativa; usos (alocação, coordenação, linha de base, conversa); expectativas; estimativa envelhece.
- Steve McConnell, "17 Theses on Software Estimation (Expanded)" — https://stevemcconnell.com/17-theses-software-estimation-expanded/ — embasa: estimar ≠ planejar, estimativa e controle juntos, contextos em que estimar agrega pouco, crítica a #NoEstimates, previsibilidade como valor de negócio.
- Ron Jeffries, "More on Estimation" — https://www.ronjeffries.com/articles/2015-07-03-estimation-again/ — embasa: posição minoritária de reduzir ou eliminar estimativas e perguntar se cada elemento do processo cumpre seu papel.
- Mike Cohn (Mountain Goat Software), "Estimating with Story Points" — https://www.mountaingoatsoftware.com/agile/agile-estimation-estimating-with-story-points — embasa: estimativa relativa, quatro fatores do tamanho, "1 ponto = 1 dia" como erro, velocidade para prever, não comparar entre equipes, estimar só o necessário.
- Scrum.org, "Create Faster and More Accurate Forecasts Using Probabilities" — https://www.scrum.org/resources/blog/create-faster-and-more-accurate-forecasts-using-probabilities — embasa: passos da simulação de Monte Carlo a partir de vazão histórica, leitura de percentis (inversão para quantidade de itens), condição de que o futuro se pareça com o passado, reprevisão contínua.

**Sites/guias de referência**

- Agile Alliance, Glossary: "Planning Poker" — https://agilealliance.org/glossary/planning-poker — embasa: procedimento do planning poker, não forçar consenso, origem (Delphi em banda larga, Grenning, Cohn).
- Wikipedia, "Three-point estimation" — https://en.wikipedia.org/wiki/Three-point_estimation — embasa: fórmulas triangular e PERT, soma de variâncias, intervalos de confiança, limitações.
- Wikipedia, "Hofstadter's law" — https://en.wikipedia.org/wiki/Hofstadter%27s_law — embasa: enunciado e origem da lei de Hofstadter, vínculo com a falácia do planejamento.
- Wikipedia, "Ninety–ninety rule" — https://en.wikipedia.org/wiki/Ninety%E2%80%93ninety_rule — embasa: atribuição a Cargill, difusão por Bentley (CACM, setembro de 1985, nome "regra da credibilidade"), enunciado, caracterização como aforismo humorístico e não medição; a própria página sinaliza falta de citações e de fonte primária de Cargill.
- Hacker's Dictionary (lysator), "ninety-ninety rule" — https://www.lysator.liu.se/hackdict/split/ninety-ninety_rule.html — embasa: segunda fonte independente do enunciado, da atribuição a Cargill e da coluna de Bentley de setembro de 1985 (a coluna original, em PDF e na biblioteca digital da ACM, não pôde ser aberta).
- dwmkerr, *hacker-laws* (seção 90–90 Rule) — https://github.com/dwmkerr/hacker-laws — embasa: leitura como reinterpretação irônica do princípio de Pareto sobre a dificuldade de concluir trabalho de engenharia.
