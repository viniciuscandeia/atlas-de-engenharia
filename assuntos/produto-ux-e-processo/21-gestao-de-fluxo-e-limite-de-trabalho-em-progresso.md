---
assunto: produto-ux-e-processo
topico: gestao-de-fluxo-e-limite-de-trabalho-em-progresso
resumo: "Como fazer o trabalho fluir: visualizar o fluxo, puxar em vez de empurrar, limitar o trabalho em progresso, atacar gargalos e lotes grandes e tratar urgências por política explícita."
quando_ler: "ao desenhar ou corrigir o fluxo de trabalho de um time, ao definir limites de trabalho em progresso, ao investigar entregas lentas ou imprevisíveis, ou ao decidir como tratar urgências"
relacionados: [produto-ux-e-processo/20-fundamentos-de-agilidade-e-pensamento-lean, produto-ux-e-processo/22-metricas-de-fluxo-de-trabalho, produto-ux-e-processo/23-cadencias-e-ritos-do-time, produto-ux-e-processo/24-gestao-e-refinamento-de-backlog, produto-ux-e-processo/25-definicao-de-pronto-e-politicas-explicitas, produto-ux-e-processo/27-antipadroes-e-criterios-de-escolha-em-produto-e-processo]
---
# Gestão de fluxo e limite de trabalho em progresso

## Conceitos

**Fluxo.** Movimento de itens de valor potencial (histórias, defeitos, pedidos, mudanças) desde o início do trabalho até a entrega. A gestão de fluxo trata o sistema de trabalho como um processo com filas, e otimiza o fluxo de valor por ele, não a ocupação de cada pessoa. Os três objetivos a equilibrar são efetividade (entregar o que se quer, quando se quer), eficiência (usar bem os recursos) e previsibilidade (prever entrega com incerteza aceitável).

**Definição do fluxo de trabalho.** Entendimento compartilhado e visível com: o que é um item de trabalho; onde o trabalho começa e termina; os estados entre início e fim (todo item neles é trabalho em progresso); como o trabalho em progresso é limitado; as políticas explícitas de passagem entre estados; e uma expectativa de nível de serviço (ex.: "85% dos itens terminam em 8 dias ou menos", baseada no histórico de tempo de ciclo). Detalhes de políticas em [25-definicao-de-pronto-e-politicas-explicitas](./25-definicao-de-pronto-e-politicas-explicitas.md).

**Quadro visual.** Representação do fluxo: colunas por estado, cartões por item, indicação de bloqueio, idade e classe de serviço. Tornar o trabalho invisível visível (incluindo filas de espera, trabalho não planejado e dependências) é o pré-requisito para limitar e melhorar.

**Trabalho em progresso (WIP).** Número de itens iniciados e ainda não terminados. **Limite de WIP:** teto explícito, global, por estado ou por pessoa, que impede iniciar novo item enquanto não houver capacidade livre.

**Sistema puxado.** Novo trabalho só começa quando um sinal de capacidade aparece (o WIP caiu abaixo do limite). Em sistema empurrado, o trabalho entra quando é demandado, independentemente da capacidade, e o WIP cresce sem controle. O limite de WIP é o que transforma um quadro em sistema puxado.

**Métricas de fluxo básicas** (aprofundadas em [22-metricas-de-fluxo-de-trabalho](./22-metricas-de-fluxo-de-trabalho.md)):

- **WIP:** itens iniciados e não terminados.
- **Vazão (throughput):** itens terminados por unidade de tempo, contados exatamente.
- **Tempo de ciclo:** tempo decorrido do início ao fim de um item.
- **Idade do item:** tempo desde o início de um item ainda aberto.
- **Tempo de espera na fila + tempo de trabalho ativo = tempo de entrega.**

**Lei de Little.** Para um sistema estável, em média: `WIP médio = vazão média × tempo de ciclo médio`, ou `tempo de ciclo médio = WIP médio / vazão média`. É uma identidade sobre médias de longo prazo, não uma alavanca determinística nem uma previsão de itens individuais. Consequência prática: com vazão aproximadamente constante, mais WIP significa mais tempo de ciclo. Pressupostos (sistema estável): itens que entram e saem em taxas médias parecidas ao longo do período, WIP médio não crescendo sem limite, itens que começam acabam sendo terminados (não ficam abandonados indefinidamente, nem são descartados sem contagem). Aplicar a lei sem checar esses pressupostos gera números sem sentido.

**Teoria das filas aplicada a desenvolvimento.** Trabalho esperando é uma fila. Em um servidor único com chegadas e atendimentos aleatórios, o tempo médio na fila cresce de forma não linear com a utilização `ρ`: proporcional a `ρ / (1 − ρ)`. Isso dá multiplicadores aproximados de 1× a 50% de utilização, 4× a 80%, 9× a 90% e 19× a 95%. A variabilidade (tamanho dos itens, chegadas, interrupções) piora a curva. Por isso utilização próxima de 100% é um desastre econômico: a fila e o tempo de espera explodem e a vazão cai por causa de retrabalho, troca de contexto e turbulência.

**Custo da troca de contexto.** Cada item adicional em paralelo por pessoa gera custo de retomada de contexto, trabalho parado e mais pontos de coordenação. Multitarefa não aumenta a vazão: aumenta o tempo de cada item e a probabilidade de itens ficarem esquecidos ou bloqueados.

**Tamanho de lote.** Lote é a quantidade de trabalho transferida de uma vez entre etapas (itens agrupados em uma entrega, uma revisão, uma liberação). O tamanho econômico de lote equilibra **custo de manutenção** (feedback atrasado, valor atrasado, risco acumulado, obsolescência) e **custo de transação** (custo fixo de preparar e transferir um lote). A soma forma uma curva em U; reduzir o custo de transação (automação, ambientes, testes rápidos) desloca o ótimo para lotes menores. Lotes grandes acumulam variabilidade, aumentam filas e atrasam o aprendizado.

**Teoria das restrições.** Um sistema produz, no máximo, o que sua restrição produz. Restrição é o que impede o sistema de atingir seu objetivo mesmo sem nada dar errado. Cinco passos de foco: (1) identificar a restrição; (2) decidir como explorá-la ao máximo; (3) subordinar todo o resto a essa decisão; (4) elevar a restrição (investir para ampliá-la); (5) se ela deixou de ser restrição, voltar ao passo 1 sem deixar a inércia criar nova restrição. Corda-tambor-pulmão: a restrição dita o ritmo (tambor), um pulmão a protege contra falta de trabalho e a liberação de trabalho novo é atrelada ao ritmo dela (corda). O limite de WIP é a corda de um fluxo de conhecimento.

**Classes de serviço.** Categorias de itens com políticas de tratamento distintas, definidas por custo do atraso, risco ou valor. Arquétipos comuns: *padrão* (tão rápido quanto possível, sem data); *data fixa* (algo ruim acontece numa data; planejar de trás para frente a partir dela); *expedição* (dano em curso, passa à frente de tudo); *intangível* (manutenção e redução de risco com custo futuro incerto; negligenciado por muito tempo, vira expedição). Times de software costumam acrescentar *defeito* como classe própria. A priorização por custo do atraso está em [planejamento-e-requisitos](../planejamento-e-requisitos/).

**Bloqueios e dependências.** Item bloqueado continua contando como WIP e envelhecendo. Dependência externa é a principal fonte de espera: o item fica parado na fila de outro time. A coordenação entre times é tratada em [sociotecnico](../sociotecnico/).

**Eficiência de fluxo versus eficiência de recursos.** *Eficiência de recursos:* quão ocupado está cada recurso (pessoa, equipe). *Eficiência de fluxo:* fração do tempo de entrega em que o item é de fato trabalhado: `tempo ativo / tempo total de entrega × 100`. Em geral, fluxos de conhecimento têm eficiência de fluxo de 5 a 15% (a maior parte do tempo o item espera). Perseguir ocupação de 100% reduz a eficiência de fluxo. Posição dominante: priorizar eficiência de fluxo sobre a de recursos, sem abandonar a de recursos.

## Regras

1. **DEVE** tornar visível todo o trabalho em andamento (inclusive trabalho não planejado, filas de espera e bloqueios), em um único quadro por fluxo. Porque: o que não se vê não se limita nem se melhora.
2. **DEVE** definir explicitamente início, fim, estados, políticas de passagem e limite de WIP do fluxo, e manter essa definição visível. Porque: sem definição compartilhada cada pessoa trata o fluxo de um jeito e as métricas não são comparáveis.
3. **DEVE** operar como sistema puxado: novo item só entra quando o WIP está abaixo do limite. Porque: empurrar trabalho para dentro faz o WIP e o tempo de ciclo crescerem sem sinal.
4. **DEVE** limitar o WIP e respeitá-lo; terminar antes de começar ("parar de começar, começar a terminar"). Porque: pela lei de Little, com vazão constante cortar WIP corta tempo de ciclo; e o limite expõe bloqueios e gargalos.
5. **DEVE** contar item bloqueado como WIP, sinalizá-lo no quadro e tratar o desbloqueio como prioridade acima de iniciar item novo. Porque: bloqueio escondido envelhece o item e consome limite sem entregar nada.
6. **DEVE** definir o limite inicial de forma simples e ajustá-lo com dados (ver Decisões), nunca por fórmula teórica rígida. Porque: o limite é uma hipótese empírica; a escolha exata importa menos que ter um limite e honrá-lo.
7. **DEVE** tratar exceções ao limite como exceções registradas na definição do fluxo (quando, quem autoriza, quantas simultâneas). Porque: exceção silenciosa derruba o limite na prática.
8. **DEVE** tratar urgências por política explícita: critério estrito de "expedição", teto de itens expedidos simultâneos, violação registrada do limite de WIP e retorno ao estado normal logo depois. Porque: sem política, "urgente" vira a classe padrão e destrói a previsibilidade dos demais itens.
9. **DEVE** escrever a data no cartão de itens de data fixa e planejá-los de trás para frente a partir do prazo real (consequência concreta se perdido). Porque: prazo inventado inflaciona a classe e prazo real descoberto tarde vira expedição.
10. **DEVERIA** reservar capacidade ou política para trabalho intangível (manutenção, redução de risco). Porque: negligenciado, ele vira urgência futura.
11. **DEVERIA** manter folga de capacidade deliberada (utilização-alvo abaixo da faixa de colapso, tipicamente na faixa de 70 a 80% para trabalho com muita variabilidade). Porque: folga absorve variabilidade e mantém o tempo de espera estável.
12. **DEVERIA** reduzir o tamanho de lote (itens menores, entregas e revisões mais frequentes) e atacar o custo de transação que impede lotes menores. Porque: lotes menores reduzem tempo de ciclo, variabilidade acumulada e risco, e aceleram o feedback.
13. **DEVERIA** identificar o gargalo observando onde os itens se acumulam à esquerda de um estado e o estado à direita fica ocioso, e aplicar os cinco passos de foco nessa ordem. Porque: otimizar fora da restrição não aumenta a vazão do sistema.
14. **DEVERIA** limitar também a fila de entrada (compromissos no backlog pronto para começar), mantendo-a curta. Porque: fila longa de itens comprometidos aumenta tempo de espera e custo de mudança de prioridade (ver [24-gestao-e-refinamento-de-backlog](./24-gestao-e-refinamento-de-backlog.md)).
15. **DEVERIA** gerir ativamente itens em andamento pela idade (o mais velho primeiro, alerta quando o item se aproxima do limite do nível de serviço esperado). Porque: a idade é o único indicador antecipado; o tempo de ciclo só aparece depois do fim.
16. **DEVERIA** rever limites e políticas em cadência e quando surgirem sinais (vazão caiu, bloqueios acumulam). Porque: sistema e demanda mudam.
17. **EVITAR** usar a lei de Little como previsão de itens individuais ou aplicá-la em sistema instável. Porque: ela descreve médias passadas sob estabilidade, não garante o futuro.
18. **EVITAR** tratar ocupação individual como medida de sucesso e preencher ociosidade aparente com trabalho novo. Porque: leva a utilização alta, filas longas e mais troca de contexto.
19. **EVITAR** limites de WIP por pessoa que viram cota de "tarefas por pessoa" sem noção de fluxo; prefira limite por estado ou global do fluxo. Porque: limite por pessoa incentiva paralelismo individual e esconde filas entre pessoas.
20. **EVITAR** múltiplas "pistas rápidas" permanentes com limite próprio, que elevam o WIP total como prática padrão. Porque: cada pista rápida a mais é WIP extra permanente; urgência tratada como exceção contada é mais barata.
21. **EVITAR** misturar no mesmo fluxo itens de tamanhos ou naturezas muito diferentes sem política (ex.: épicos e tarefas de uma hora). Porque: o tempo de ciclo vira uma distribuição de cauda longa e as métricas perdem significado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Time novo em limite de WIP, sem histórico | Comece com um limite global simples (ex.: número de pessoas ou um pouco menos) e ajuste a cada rodada de revisão | Se há histórico, derive o limite da lei de Little a partir da vazão média e do tempo de ciclo-alvo |
| Quadro cheio de itens parados, vazão baixa, tempo de ciclo alto | Reduza o limite; trate bloqueios antes de qualquer item novo | Se o fluxo está saudável, mantenha e revise em cadência |
| Limite sempre atingido e pessoas ociosas esperando | O limite pode estar baixo demais ou há gargalo à frente: investigue a restrição | Se há acúmulo de itens à frente de um só estado, elevar o limite não resolve: trate o gargalo |
| Itens se acumulam antes de um estado e o seguinte fica ocioso | Aplique os cinco passos de foco: explorar a restrição (evitar ociosidade nela, filtrar o que chega), subordinar o resto, elevar | Se o acúmulo é esporádico, trate como variação, não como restrição |
| Pessoa ou etapa ociosa antes do gargalo | Deixe ociosa ou ajude a restrição; não acelere a produção a montante | Se a ociosidade é a jusante, garanta pulmão para que a restrição nunca fique sem trabalho |
| Chega urgência | Pergunte "quão urgente?"; se for dano em curso, expedite dentro do teto, violando e registrando o limite de WIP | Se não é dano em curso, entra como item padrão ou data fixa |
| Item tem prazo real | Classe data fixa: planeje de trás para frente, escreva a data no cartão e proteja capacidade | Se o prazo é só desejo, trate como padrão e negocie |
| Itens maiores do que o nível de serviço esperado | Quebre antes de iniciar (verificação de tamanho na entrada) | Se não é possível quebrar, trate como classe própria com política própria |
| Revisões, testes ou liberações acontecem em lote periódico | Reduza o custo de transação e aumente a frequência; vá a fluxo contínuo quando possível | Se o custo de transação é fixo e alto, mantenha o lote e meça o tempo de espera que ele cria |
| Muitos itens bloqueados por dependência externa | Limite WIP para forçar o desbloqueio, torne as dependências visíveis e negocie com o time dono; ver [sociotecnico](../sociotecnico/) | Se a dependência é recorrente, mude a estrutura (propriedade, interface) em vez de gerir caso a caso |
| Trabalho de tipos muito diferentes (produto, suporte, manutenção) | Mesmo quadro com classes de serviço ou raias e política por tipo, ou fluxos separados com limites próprios | Se um tipo domina a capacidade, separe o fluxo |
| Fluxo de entrega até produção como gargalo | Trate em [entrega-continua](../entrega-continua/) | Fluxo anterior à implantação fica neste tópico |
| Fila assíncrona de mensagens entre serviços | Tratada em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/) | Aqui só filas de trabalho humano |

> Nota (posição minoritária): parte dos praticantes recomenda uma pista permanente de expedição com limite 1 e política própria, e classes de serviço com limites separados. A posição dominante em guias recentes é que classes de serviço com prioridade fixa fazem outros itens envelhecerem e prejudicam a previsibilidade, e que a exceção registrada ao limite é mais saudável que uma pista permanente. Adote a exceção registrada; use pista dedicada só se o volume de urgências for alto e estável.

> Nota (posição minoritária): a lei de Little costuma ser vendida como "reduzir WIP aumenta a vazão". Ela só afirma que mudar o WIP médio muda o tempo de ciclo, a vazão, ou ambos. Em geral o ganho esperado está no tempo de ciclo e na previsibilidade; ganho de vazão vem de menos troca de contexto, menos bloqueio e menos retrabalho, não da lei em si.

> Nota (posição minoritária): alguns autores propõem não usar limite explícito por estado e sim limitar apenas o WIP total (ou o de itens em andamento ponta a ponta). Para times pequenos funciona; com estados que viram gargalo, o limite por estado dá mais sinal.

## Checklist

**Ao planejar**

- [ ] O fluxo tem início, fim, estados, políticas de passagem e limite de WIP escritos e visíveis.
- [ ] Todo tipo de trabalho que consome capacidade (incluindo suporte, manutenção, reuniões de coordenação, trabalho não planejado) aparece no quadro ou tem capacidade reservada.
- [ ] Há limite de WIP (global ou por estado) com regra clara para iniciar novo item: só quando abaixo do limite.
- [ ] A fila de entrada (comprometidos, prontos para começar) tem tamanho limitado.
- [ ] As classes de serviço e as políticas de cada uma estão definidas; "expedição" tem critério estrito e teto de itens simultâneos.
- [ ] Exceções ao limite têm regra: quem autoriza, quanto e como se volta ao normal.
- [ ] Há nível de serviço esperado (percentil e prazo) baseado no histórico, ou estimativa provisória marcada como tal.
- [ ] O tamanho máximo de item aceito para entrar no fluxo está definido.
- [ ] A meta de utilização deixa folga (não 100%).
- [ ] Dependências externas conhecidas estão visíveis, com responsável e forma de escalar.

**Ao revisar**

- [ ] O WIP real respeitou o limite; as violações estão registradas com motivo.
- [ ] Há itens com idade acima do nível de serviço esperado; cada um tem plano ou justificativa.
- [ ] Bloqueios têm dono e data; nenhum item bloqueado foi substituído por início de item novo sem registro.
- [ ] Houve acúmulo recorrente à frente de algum estado (candidato a restrição); qual o plano de exploração ou elevação?
- [ ] Tempo de ciclo, vazão, WIP e idade foram analisados juntos, pelos dados e não por impressão; a lei de Little foi conferida como sanidade (médias coerentes).
- [ ] A proporção de itens expedidos, de data fixa, padrão e intangíveis está compatível com o esperado; expedição não virou rotina.
- [ ] A eficiência de fluxo estimada (tempo ativo / tempo total) foi calculada para uma amostra de itens e as maiores esperas foram identificadas.
- [ ] Lotes (revisão, teste, liberação) foram reavaliados: o custo de transação diminuiu? O lote pode diminuir?
- [ ] O limite de WIP foi reajustado com dados nesta rodada, e a mudança foi registrada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Quadro com limite escrito, mas colunas sempre acima dele | Tornar o limite regra de início (não só sugestão); registrar cada violação; investigar a causa |
| Todos "100% ocupados" e tudo atrasado | Reduzir WIP, criar folga, medir tempo de espera e tempo de ciclo em vez de ocupação |
| Itens ficam semanas na mesma coluna "aguardando" | Tratar a espera como fila: limitar a coluna, dar dono, medir tempo de espera e identificar a restrição |
| Toda demanda nova entra como "urgente" | Critério estrito de expedição ("quão urgente?"), teto de itens simultâneos, revisão dos itens expedidos em cadência |
| Pista permanente de expedição com limite próprio que dobra o WIP | Substituir por exceção registrada ao limite; reservar capacidade se o volume for estável |
| Quadro sem bloqueios visíveis; itens "em andamento" parados | Sinalizar bloqueio, contar a idade, discutir o desbloqueio primeiro em toda revisão |
| Limite de WIP ajustado para cima sempre que dói | Tratar a dor (gargalo, bloqueio, item grande) em vez de elevar o limite; elevar só com dado |
| Lei de Little usada para prometer data de um item específico | Usar percentis de tempo de ciclo e simulação a partir do histórico; reservar a lei para análise de médias |
| Limite de WIP por pessoa com itens "pessoais" que nunca se cruzam | Limitar por estado ou global; incentivar que quem está livre ajude a terminar, não a começar |
| Entregas e revisões acumuladas em grandes lotes periódicos | Reduzir o lote e o custo de transação; automatizar o que é fixo |
| Todo o time acelera a etapa que não é o gargalo e as filas crescem à frente da restrição | Subordinar o ritmo ao da restrição; limitar a liberação de trabalho à capacidade dela |
| Itens épicos misturados a tarefas pequenas no mesmo fluxo e nas mesmas métricas | Separar por tamanho/tipo ou quebrar o item antes de entrar; aplicar métricas por tipo |
| Itens abandonados "em progresso" sem decisão | Política de descarte ou retorno ao backlog quando a idade passa de limite; contar como saída para a lei de Little |
| Meta de utilização de equipamentos e pessoas como KPI | Substituir por métricas de fluxo (tempo de ciclo, vazão, idade, eficiência de fluxo) |

## Exemplo agnóstico

Política de fluxo e regra de puxar, em pseudocódigo neutro.

```text
fluxo "entrega-de-funcionalidades":
  inicio: item aceito na fila de entrada ("pronto para começar")
  fim:    item em uso por usuários
  estados: [analise, construcao, revisao, validacao]
  limite_wip: { analise: 3, construcao: 5, revisao: 3, validacao: 2, total: 12 }
  fila_entrada_max: 6
  nivel_servico: "85% dos itens terminam em 8 dias ou menos"   # do histórico
  tamanho_maximo_item: "cabe no nivel de servico; senão quebrar antes de entrar"

  classes:
    padrao:    { prioridade: "mais velho primeiro" }
    data_fixa: { exige: "data real + consequência", planejar: "de trás para frente" }
    expedicao: { criterio: "dano em curso", teto_simultaneo: 1, violar_wip: sim, registrar: sim }
    intangivel:{ capacidade_reservada: "10% do WIP total" }

# todo avanço de estado passa por aqui, não só a entrada no fluxo
funcao pode_avancar(estado_destino):
  retornar wip(estado_destino) < limite_wip[estado_destino]   # senão o item espera onde está

# regra de puxar (executada por quem tem capacidade livre)
funcao proximo_trabalho(pessoa):
  # 1. terminar antes de começar
  se existe item bloqueado em estado onde pessoa pode ajudar: desbloquear
  senao se existe item no estado mais à direita (próximo do fim) com tarefa livre: ajudar a terminá-lo
    e movê-lo só se pode_avancar(próximo estado); se não, ajudar no estado cheio
  # 2. só então puxar
  senao se pode_avancar(estado_inicial) e wip_total < limite_wip.total:
        puxar item da fila_entrada segundo a classe e a prioridade
  senao: (ociosidade é aceitável) ajudar no gargalo, melhorar o fluxo, reduzir custo de transação

# exceção de urgência
funcao aceitar_expedicao(item):
  se nao satisfaz criterio_expedicao: reclassificar como padrao ou data_fixa; retornar
  se expedicoes_ativas >= teto_simultaneo: negociar qual expedição sai; se nenhuma sair: retornar
  registrar_violacao(wip, item, motivo, data)
  iniciar item; ao terminar, o WIP volta ao limite (sem elevar o limite permanentemente)

# sanidade de Little (revisão semanal, janela estável de 4 a 8 semanas)
vazao_media     = itens_terminados / semanas
wip_medio       = media(wip_diario)
ciclo_esperado  = wip_medio / vazao_media
se abs(ciclo_esperado - ciclo_medio_observado) > 30% do observado:
  investigar instabilidade: itens abandonados, WIP crescente, chegada >> saída

# eficiência de fluxo de uma amostra
para cada item da amostra:
  ativo  = soma(tempo em que alguém trabalhou ativamente)
  total  = tempo_fim - tempo_inicio
  ef     = ativo / total
relatorio: ef_mediana, maiores_esperas (estado, motivo)
```

Ajuste do limite: se o tempo de ciclo-alvo é 8 dias e a vazão média é 1,5 item/dia, a lei de Little sugere WIP médio de 12 itens. Se a média observada é 20 e o ciclo observado é 13 dias, reduza o limite para perto de 12, trate os bloqueios que o corte expõe e reavalie em duas semanas. Se após o corte a vazão cair muito, o limite está abaixo do necessário para manter a restrição alimentada.

## Referências

**Livros**

- Daniel Vacanti, John Coleman e outros, *The Kanban Guide* (edição de maio de 2025; guia de referência de métodos de fluxo; ver Sites/guias) — https://kanbanguides.org/english/ — embasa: definição do fluxo de trabalho, controle de WIP, sistema puxado, métricas de fluxo (WIP, vazão, idade, tempo de ciclo), nível de serviço esperado.
- Henrik Kniberg e Mattias Skarin, *Kanban and Scrum: Making the Most of Both* (minilivro gratuito), sumário e resumo dos capítulos sobre limite de WIP por estado, definição do primeiro limite e respeito ao limite — https://www.infoq.com/minibooks/kanban-scrum-minibook/ — embasa: Kanban limita WIP por estado, honrar o limite, escolha do primeiro limite (apenas sumário aberto; texto integral não lido).
- Donald G. Reinertsen, *The Principles of Product Development Flow*, caps. sobre filas, variabilidade, tamanho de lote e limites de WIP (não aberto: citado por conhecimento consolidado; confirmado por resumo aberto de seus princípios em https://www.informit.com/articles/article.aspx?p=2928185&seqNum=6) — embasa: utilização alta como desastre econômico, curva em U do tamanho de lote, wait time proporcional ao tamanho da fila, custo de manutenção versus custo de transação.
- Eliyahu M. Goldratt, *The Goal* (não aberto: citado por conhecimento consolidado; cinco passos de foco e corda-tambor-pulmão confirmados em https://en.wikipedia.org/wiki/Theory_of_constraints) — embasa: restrição, cinco passos de foco, corda-tambor-pulmão.
- Niklas Modig e Pär Åhlström, *This Is Lean* (não aberto: citado por conhecimento consolidado; cap. sobre eficiência de fluxo e de recursos; a abordagem foi confirmada indiretamente por resumos nos resultados de busca, sem fonte aberta citável) — embasa: eficiência de fluxo versus eficiência de recursos.
- David J. Anderson, *Kanban: Successful Evolutionary Change for Your Technology Business*; Dominica DeGrandis, *Making Work Visible*; Daniel Vacanti, *Actionable Agile Metrics for Predictability*, cap. sobre pressupostos da lei de Little (não abertos: citados por conhecimento consolidado; classes de serviço, bloqueios, visualização e lei de Little confirmadas pelas fontes abertas abaixo) — embasa: classes de serviço, visualização do trabalho, pressupostos da lei de Little.

**Artigos/papers**

- Reinertsen via resumo do artigo sobre fluxo e filas — https://www.informit.com/articles/article.aspx?p=2928185&seqNum=6 — embasa: excesso de WIP e troca de contexto, utilização perto de 100% como desastre econômico, lotes menores e custo de transação, tamanho de fila como tempo de espera.
- Fórum e discussão sobre a lei de Little (Vacanti citado) — https://www.scrum.org/node/97097 — embasa: lei como descrição de médias do passado, pressuposto de sistema estável, mais WIP significa mais tempo de ciclo, cautela contra o uso para previsão determinística e contra uso em épicos.

**Blogs**

- Scrum.org, "Classes of Service in Kanban: what are they?" — https://www.scrum.org/resources/blog/classes-service-kanban-what-are-they — embasa: definições de padrão, data fixa, expedição e intangível; posição minoritária contra pistas de classes de serviço; violação registrada do limite de WIP; "quão urgente?".

**Sites/guias de referência**

- Kanban Guide (kanbanguides.org) — https://kanbanguides.org/english/ — embasa: definição do fluxo, controle de WIP e sistema puxado, nível de serviço esperado, métricas de fluxo, gestão ativa por idade.
- ProKanban.org — https://prokanban.org/ — embasa: otimizar valor otimizando fluxo, previsão probabilística por vazão (percentis, simulação) e tratamento de prioridades mutáveis por políticas.
- Wikipedia, "Theory of constraints" — https://en.wikipedia.org/wiki/Theory_of_constraints — embasa: cinco passos de foco, corda-tambor-pulmão, definição de restrição.
