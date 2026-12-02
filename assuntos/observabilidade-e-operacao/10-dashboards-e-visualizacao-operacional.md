---
assunto: observabilidade-e-operacao
topico: dashboards-e-visualizacao-operacional
resumo: "Como projetar painéis operacionais: hierarquia do sintoma à causa, painel padrão por serviço, gráficos que não escondem a cauda, anotações de mudança, painéis como código e controle de proliferação."
quando_ler: "ao definir os painéis de um serviço novo, ao montar a navegação de diagnóstico de um incidente, ao escolher o gráfico de latência ou ao limpar painéis acumulados"
relacionados: [observabilidade-e-operacao/01-fundamentos-de-observabilidade-e-operabilidade, observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/20-debugging-em-producao, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, observabilidade-e-operacao/25-metricas-operacionais-e-antipadroes, entrega-continua]
---
# Dashboards e visualização operacional

## Conceitos

**Painel operacional** é uma tela de gráficos e números que responde a uma pergunta de um público definido, para apoiar uma decisão (está saudável? o que mudou? onde está o problema? preciso de capacidade?). Não é um repositório de métricas. Se o painel não nomeia público e pergunta, não deve existir.

**Papel do painel na operação.** O painel não é o mecanismo de detecção: detecção é função de alertas ([13](./13-principios-de-alertas.md)). O painel entra depois do alerta (ou da suspeita) para orientar o diagnóstico. Ele mostra **onde** olhar e **quando** algo começou; o **porquê** costuma exigir consulta exploratória sobre eventos e traços ([20](./20-debugging-em-producao.md), [06](./06-tracing-distribuido.md)). Pensar o painel como **ponto de partida de investigação** (cada gráfico leva ao próximo passo), não como destino.

**Sintoma versus causa.** Sintomas são o que o usuário sente (erros, latência, indisponibilidade); causas são recursos e mudanças (saturação, dependência lenta, versão nova, flag alterada). A navegação do painel deve ir do sintoma agregado, no topo, às causas candidatas, embaixo, em poucos cliques.

**Hierarquia do geral ao detalhe.** Camadas típicas, do mais amplo ao mais específico:

| Camada | Público | Pergunta | Conteúdo |
|---|---|---|---|
| Experiência do cliente / negócio | Gestão, líderes, on-call (ponto de entrada) | O cliente está sendo afetado, quanto e onde? | Disponibilidade e latência ponta a ponta contra a meta, impacto em largura e profundidade |
| Serviço (por API ou capacidade) | Equipe dona, on-call | Este serviço atende os indicadores? Onde dentro dele está o problema? | Entrada, processamento e saída (ver abaixo) |
| Instância, célula ou partição | Operador | Só esta unidade está ruim? | Mesmas métricas, escopo de uma unidade |
| Dependência | Equipe dona | O problema é nosso ou de quem chamamos? | Latência, erros e cotas por dependência direta, a montante e a jusante |
| Infraestrutura / recurso | Equipe dona, plataforma | Falta algum recurso? | Utilização, saturação e erros de cada recurso |
| Auditoria | Revisão operacional periódica | Os alarmes cobrem tudo? | Todas as instâncias e regiões, para auditar alarmes |
| Capacidade e tendência | Planejamento | Quando acaba a folga? | Uso e demanda em intervalos longos |

**Entrada, processamento, saída** é a divisão interna de um painel de serviço: entrada (contagem de requisições, tamanhos, falhas de autenticação), processamento (caminhos da lógica, chamadas a dependências com falhas e latência, logs de erro) e saída (tipos de resposta, tamanho, tempo até o primeiro e até o último byte).

**Duas metodologias de seleção** (detalhe em [05](./05-selecao-de-sinais-de-monitoramento.md)): taxa, erros e duração para serviços (reportam sintomas); utilização, saturação e erros para recursos (reportam causas). Os quatro sinais dourados (latência, tráfego, erros, saturação) são o mínimo para sistema voltado a usuário.

**Distribuição de latência.** Média e percentil isolado colapsam a distribuição. A média é puxada por poucos extremos e não descreve o caso típico; um percentil alto sozinho não mostra modos, deslocamentos nem a forma da cauda. Um **mapa de calor de latência** coloca tempo no eixo X, faixas de latência no eixo Y e a contagem de eventos por faixa na cor: armazenamento fixo (contagem por faixa), escala a milhões de eventos e revela bimodalidade (caminho rápido e lento, acerto e falha de cache), modos que se deslocam e outliers. Isso exige que a métrica seja coletada como **histograma** com faixas adequadas ([04](./04-metricas-tipos-modelo-e-cardinalidade.md)); percentis pré-calculados por instância não se agregam.

**Anotação** é um marcador de evento sobre o eixo de tempo dos gráficos (implantação, mudança de configuração, alteração de flag, escala, janela de manutenção, início e fim de incidente). Converte "quando começou?" em "o que mudou nesse instante?", a pergunta que mais rápido produz hipótese de causa.

**Painel fixo versus consulta exploratória.** Painel fixo responde bem a perguntas previstas e de rotina (saúde, tendência, ponto de partida). Não responde a estados novos, porque métricas agregadas descartaram o contexto de evento. Consulta exploratória (filtrar, agrupar e fatiar dados de alta cardinalidade em tempo de investigação) responde ao imprevisto. Ordem de valor: nada < painéis < painéis com saída para exploração.

**Painel como código.** Definição do painel (consultas, layout, variáveis, limiares) mantida em arquivos versionados e implantada por pipeline, como qualquer artefato. Impede edição manual divergente, permite revisão, reaproveitamento por modelo e recriação idêntica em pré-produção e produção.

**Proliferação (sprawl).** Cada painel nasce de uma pergunta que alguém fez; com o tempo as perguntas são esquecidas, fontes de dados silenciam, cópias com pequenas variações se multiplicam, e painéis de incidente com nomes de máquinas viram cemitério. O custo é achar o painel certo, confiar no painel errado e manter o que ninguém usa.

## Regras

**Propósito e público**

1. **DEVE** definir, para cada painel, o público, a pergunta que responde e a decisão que apoia, e registrar isso em texto no próprio painel. Porque: painel sem pergunta acumula métricas, gera sobrecarga de informação e esconde a mensagem principal.
2. **DEVE** projetar de trás para a frente a partir do usuário e da decisão, sem supor conhecimento de domínio demais ou de menos. Porque: o mesmo número serve a um líder e a um operador de formas diferentes.
3. **DEVE** tratar alertas, e não painéis, como mecanismo de detecção. Porque: ninguém olha painel continuamente; revisão manual recorrente indica instrumentação ou alarme faltando.
4. **DEVERIA** criar painéis distintos por público (gestão, on-call, equipe dona, planejamento) em vez de um painel que tenta servir a todos. Porque: públicos têm perguntas e níveis de detalhe diferentes.

**Hierarquia e navegação**

5. **DEVE** organizar painéis em camadas, do agregado ao detalhe, com ligação explícita de cada camada para a seguinte (do sintoma à causa). Porque: no incidente o tempo vai em procurar a tela certa.
6. **DEVE** colocar no topo do painel de serviço os indicadores de nível de serviço ([11](./11-indicadores-de-nivel-de-servico.md)): disponibilidade agregada e percentis de latência ponta a ponta, com a meta desenhada. Porque: o que aparece primeiro é lido como o mais importante.
7. **DEVE** ordenar as linhas do painel de serviço pelo fluxo dos dados ou pela hierarquia do serviço (entrada, processamento, saída; depois dependências; depois recursos). Porque: a ordem reflete o caminho de investigação.
8. **DEVE** linkar o painel relevante em todo alerta, e do painel para runbook, painel de dependência, equivalente de outro cluster e pipeline de entrega. Porque: o alerta é a porta de entrada do diagnóstico.
9. **DEVERIA** fazer de cada gráfico importante a origem de uma investigação: ligação para a consulta exploratória equivalente, já filtrada pelo mesmo intervalo e escopo. Porque: o gráfico mostra onde; a investigação mostra por quê.
10. **DEVE** usar variáveis de modelo (serviço, região, instância, ambiente) em vez de um painel por unidade. Porque: um painel parametrizado evita cópias e mantém todas as unidades comparáveis.

**Painel padrão por serviço**

11. **DEVE** adotar um modelo padrão de painel de serviço, gerado para todo serviço novo, com as mesmas seções, ordem e escalas. Porque: consistência permite que quem não conhece o serviço o leia em segundos (importante para on-call e incidentes entre equipes).
12. **DEVE** incluir no modelo: indicadores e meta; tráfego por classe de resposta (inclusive requisições negadas por cota ou limite); latência (distribuição); erros; saturação de cada recurso, rígido e brando (filas, pools, descritores, volume de log); dependências (latência, erros e tamanho por dependência direta); e mudanças pretendidas (versão do binário, flags, versão de configuração). Porque: são as classes de causa que mais explicam degradação.
13. **DEVERIA** separar por camadas quando magnitudes diferem muito (por exemplo, serviço de alto e de baixo tráfego, caminhos de tamanhos distintos), com um gráfico por modo. Porque: agregados misturam modos e escondem o comportamento dos menores.
14. **DEVE** emitir valor zero em condições normais para métricas esparsas, de modo que gráfico vazio signifique falha de telemetria e não "tudo bem". Porque: ausência de dado é ambígua.

**Escolha e composição de gráficos**

15. **DEVE** usar série temporal (linha) para taxa, erros, saturação e percentis ao longo do tempo; mapa de calor para distribuição de latência; número único ou estado para o que o público lê melhor assim (conformidade com meta, estado de alarme). Porque: o tipo de gráfico deve seguir a mensagem (tendência, comparação, distribuição), não a variedade.
16. **DEVE** mostrar latência como distribuição: mapa de calor, ou no mínimo percentis p50, p90, p99 e p99,9 mais o máximo, nunca só a média. Porque: a média mascara a cauda e o caso típico.
17. **DEVE** separar em gráficos adjacentes grupos de latência de magnitudes muito diferentes (por exemplo, mediana e p90 num gráfico; p99,9 e máximo noutro), e nunca pôr valores que diferem em ordens de grandeza no mesmo eixo linear. Porque: o eixo se achata e as curvas baixas viram linha reta.
18. **DEVERIA** usar escala logarítmica ou faixas logarítmicas no eixo de latência do mapa de calor quando a cauda é longa. Porque: caso típico e cauda têm ordens de grandeza distintas e ambos precisam ficar visíveis.
19. **DEVE** manter o eixo Y de barras e áreas começando em zero e não encolher o eixo de séries para a faixa corrente dos dados sem sinalizar. Porque: eixo truncado exagera variações pequenas; eixo muito amplo as esconde. Para linhas, o eixo deve ser estável e igual entre gráficos comparáveis.
20. **DEVE** normalizar eixos para comparação (por exemplo, uso de CPU como percentual da capacidade) e usar a mesma escala em gráficos que serão comparados. Porque: escalas diferentes impedem comparação visual.
21. **EVITAR** eixo Y duplo, sobretudo quando há linhas de referência: divida em dois gráficos de eixo único. Porque: duas escalas sugerem correlações e cruzamentos que não existem.
22. **EVITAR** gráficos empilhados, exceto quando o total e as partes importam e as séries são poucas. Porque: só a série de baixo tem base comum, o que leva a leituras erradas.
23. **EVITAR** misturar estatísticas ou métricas não relacionadas no mesmo gráfico. Porque: sobrecarrega a leitura e quebra a regra de uma mensagem por gráfico.
24. **DEVE** desenhar como linhas horizontais as metas, limiares de alarme estáticos e limites conhecidos (máximo testado, limite rígido de recurso); para limiar dinâmico, plotar o limiar como série junto da métrica. Porque: o gráfico passa a dizer se o valor é bom ou ruim sem consultar documento.
25. **DEVE** rotular diretamente os elementos e manter legendas curtas, sem comprimir a área de plotagem; **DEVERIA** remover decoração sem função (3D, gradientes, bordas, fundos). Porque: o que não é dado distrai da leitura.
26. **DEVERIA** usar cor com intenção e economia (estado, limiar, destaque) e não depender só de vermelho versus verde. Porque: cor demais dilui o destaque e parte do público não distingue vermelho de verde.
27. **DEVERIA** limitar o número de pontos por série a algo na ordem de algumas centenas (por exemplo, cerca de 180). Porque: muitos pontos deixam a carga lenta e escondem anomalias.
28. **DEVERIA** dimensionar gráficos para a menor resolução de laptop esperada, sem rolagem horizontal, e dar mesma largura aos gráficos de uma seção. Porque: larguras iguais facilitam correlacionar o tempo na vertical.
29. **DEVERIA** fazer o painel caber numa tela para o caso de monitoramento rápido, deixando o resto para camadas inferiores. Porque: ler dados que exigem lembrar de outra tela é pior que ler tudo junto.
30. **DEVE** documentar cada gráfico com texto curto: o que a métrica mede, como é o normal, o que o anormal sugere e quais ações ou painéis seguir. Porque: reduz a carga cognitiva de quem não construiu o painel.

**Tempo**

31. **DEVE** exibir o fuso horário e adotar UTC como padrão em equipes que atravessam fusos. Porque: horários locais divergentes atrapalham a correlação entre quem opera e os registros.
32. **DEVE** iniciar todos os gráficos de um painel com o mesmo intervalo e a mesma resolução, com controle único para mudá-los. Porque: gráficos com janelas diferentes não se correlacionam.
33. **DEVERIA** fornecer visões de janela e resolução compatíveis com o uso: poucas horas em resolução de minuto para incidente; dias e semanas para tendência; meses em resolução diária para capacidade. Porque: cada pergunta tem uma escala de tempo própria.

**Anotações de mudança**

34. **DEVE** anotar nos gráficos de painéis de serviço as mudanças intencionais: implantações (versão, ambiente, autor), alterações de configuração, alterações de flag, migrações, escalas manuais e janelas de manutenção. Porque: grande parte dos incidentes é provocada por mudança, e o marcador no gráfico encurta o caminho até ela.
35. **DEVE** gerar as anotações automaticamente a partir dos sistemas que fazem a mudança (pipeline de entrega, repositório de configuração, serviço de flags), e não à mão. Porque: anotação manual é esquecida justo quando mais importa. O mecanismo de implantação em si é tema de [entrega contínua](../entrega-continua/).
36. **DEVE** monitorar como séries as mudanças pretendidas (versão em execução, versão de configuração, estado de flags, tempo desde o último empacotamento) quando a anotação não for possível. Porque: a série mostra o que estava ativo, não só o que foi disparado.
37. **DEVERIA** usar etiquetas nas anotações (serviço, ambiente, tipo de mudança) e permitir ligar e desligar cada tipo. Porque: sem filtro, muitas anotações poluem o gráfico.
38. **DEVERIA** usar anotações de região (início e fim) para incidentes e manutenções, e marcar períodos recorrentes conhecidos (backup, picos sazonais). Porque: separa degradação esperada de inesperada.
39. **EVITAR** expor anotações de todo o conjunto da organização em painéis compartilhados fora dela. Porque: a consulta por etiqueta pode vazar mudanças de outros serviços.

**Painel de incidente versus de tendência**

40. **DEVE** manter separados o painel de incidente (janela curta, resolução fina, sintoma e causas candidatas, anotações de mudança) e o de tendência (janela longa, resolução grossa, capacidade e metas). Porque: otimizar para um prejudica o outro.
41. **EVITAR** criar painel específico de incidente com nomes de máquinas ou valores fixos e mantê-lo depois do incidente. Porque: vira cemitério de interrupções passadas; se a pergunta reaparece, melhorar o painel padrão.
42. **DEVERIA** usar o painel de auditoria (todas as instâncias e regiões) em revisão operacional periódica para checar metas e alarmes, escolhendo painéis por sorteio. Porque: força cobertura ampla sem depender de quem lembra de olhar.

**Painéis como código e ciclo de vida**

43. **DEVE** versionar a definição de todos os painéis e implantá-los por pipeline, com revisão de mudança, e **DEVERIA** proibir edição direta na interface do ambiente de produção (espectadores mudam a visão por variáveis). Porque: edição manual gera divergência, perde histórico e impede recriação.
44. **DEVERIA** gerar painéis a partir de modelos em código (bibliotecas que produzem a definição), mantendo um modelo por tipo de serviço. Porque: padrão e estilo se mantêm sem copiar.
45. **DEVE** atualizar o painel na mesma mudança que altera o comportamento do serviço (a revisão de código pergunta se algum painel muda) e manter pré-produção idêntica à produção. Porque: o painel valida a mudança no pipeline antes de ela chegar a produção.
46. **DEVE** dar a cada painel dono identificável (equipe, não pessoa) e nome significativo. Porque: painel sem dono não se mantém.
47. **DEVE** revisar periodicamente painéis e gráficos, e remover o que não é mais usado; painéis temporários recebem prefixo e prazo de expiração. Porque: sem remoção ativa o acervo só cresce.
48. **EVITAR** copiar um painel sem mudança substancial; ligar ao painel mestre e personalizar por parâmetros de URL ou variáveis. Porque: cópias divergem e geram "qual é o certo?".
49. **DEVE** incluir na revisão pós-incidente três perguntas sobre painéis: mostrou o impacto no cliente? ajudou a achar a causa? mediu a recuperação? Os que falharam viram ação. Porque: o incidente é o teste real do painel ([21](./21-postmortem-e-aprendizado-com-incidentes.md)).

**Painel fixo versus exploração**

50. **DEVE** garantir que, para o que o painel não responde, exista consulta exploratória por eventos e traços ao alcance de um clique. Porque: painéis agregados confirmam o esperado e falham em estados novos.
51. **DEVERIA** tratar painéis como "consultas iniciais" curadas para investigação e manter poucos. Porque: poucos painéis bem mantidos valem mais que muitos abandonados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço novo vai para produção | Gerar o painel padrão de serviço a partir do modelo em código | Não criar painel manual isolado |
| Alerta dispara | Abrir o painel de serviço ligado ao alerta, ler o topo (indicadores), descer para entrada, dependências, recursos e mudanças | Se o painel não responde, ir à consulta exploratória e abrir ação para melhorar o painel |
| Latência é a métrica | Mapa de calor de distribuição mais percentis altos e máximo | Se só há percentis pré-agregados, adicionar histograma antes de decidir |
| Há bimodalidade ou cauda longa | Mapa de calor com eixo logarítmico e gráficos por modo (caminho, tamanho) | Percentis num gráfico só bastam para tráfego homogêneo |
| Valores diferem por ordens de grandeza | Gráficos separados ou escala logarítmica | Mesmo eixo linear apenas se a faixa é estreita |
| Pergunta é nova ou única | Consulta exploratória sobre eventos | Se a pergunta se repete três vezes, promover a painel padrão |
| Investigação de incidente gerou painel temporário | Usar com prefixo e prazo; apagar ao fim | Se o conteúdo é geral, incorporar ao painel padrão |
| Alguém pede cópia de um painel | Link para o mestre com variáveis | Cópia só com mudança substancial, renomeada e sem etiquetas herdadas |
| Mudança de configuração, flag ou implantação | Anotação automática com etiquetas | Se o sistema não emite evento, monitorar a versão como série |
| Painel sem visualização ou sem dado há um ciclo de revisão | Arquivar e depois excluir | Se alguém reivindica, atribuir dono e prazo |
| Público é gestão | Painel de poucas métricas, metas desenhadas, números e estado | Se precisa de causa, ligar a camada de serviço |
| Planejamento de capacidade | Janela longa, resolução diária, limites desenhados | Não reutilizar painel de incidente |

> Nota (posição minoritária): parte da comunidade de observabilidade orientada a eventos sustenta que painéis estáticos são fracos para depurar e que a prioridade é a interface exploratória; propõe até expirar painéis novos não visitados em cerca de um mês e preferir máximo, mínimo e mapas de calor a percentis altos. A posição dominante em engenharia de confiabilidade mantém painéis como porta de entrada (indicadores no topo, painéis por serviço) e a exploração como complemento. Este tópico adota a dominante, com a regra 50 incorporando a minoritária: painel como ponto de partida, nunca como destino.

> Nota (posição minoritária): para as metas, uma parte dos autores prefere painéis só de indicadores de meta; a fonte do guia de monitoramento observa que painel só de meta mostra que se está violando, mas não por quê, o que reforça a regra 6 (topo com indicadores e causas logo abaixo).

## Checklist

**Ao planejar**

- [ ] Cada painel tem público, pergunta e decisão escritos
- [ ] Hierarquia de camadas definida (cliente, serviço, instância/célula, dependência, recurso, auditoria, capacidade)
- [ ] Modelo padrão de painel de serviço existe, em código, com indicadores e meta no topo
- [ ] Latência é coletada como histograma e há mapa de calor no modelo
- [ ] Fontes de anotação definidas (pipeline de entrega, configuração, flags, escala, incidentes)
- [ ] Mudanças pretendidas aparecem como série (versão, configuração, flags)
- [ ] Alertas linkam painel e runbook; painéis linkam consulta exploratória
- [ ] Dono, local de armazenamento da definição e rotina de revisão definidos
- [ ] Fuso (UTC), janelas e resoluções padrão decididos

**Ao revisar**

- [ ] O topo mostra indicadores e meta, sem rolagem para chegar a eles
- [ ] Nenhum gráfico mostra latência só pela média
- [ ] Nenhum eixo de barras ou áreas começa fora de zero; nenhum eixo duplo com referência
- [ ] Valores de ordens de grandeza distintas estão em gráficos ou escalas separados
- [ ] Gráficos de uma seção têm mesma largura, mesma janela e mesma resolução
- [ ] Metas, limiares e limites conhecidos estão desenhados
- [ ] Cada gráfico tem descrição curta (o que mede, normal, anormal, próximo passo)
- [ ] Anotações automáticas presentes, com etiquetas e filtro
- [ ] Métricas esparsas emitem zero
- [ ] Painel vem de código versionado e não há edição manual em produção
- [ ] Sem painéis duplicados, sem dono ou sem uso no último ciclo
- [ ] Pós-incidente: o painel mostrou o impacto, ajudou na causa e mediu a recuperação?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Milhares de painéis, vários sem visualização e com fonte silenciosa | Revisão periódica, expiração de temporários, lista mestre aprovada, uso medido |
| Painel de incidente com nomes de máquinas mantido após o evento | Apagar; melhorar o painel padrão |
| Um painel por máquina ou por serviço, com o mesmo layout | Um painel com variáveis |
| Cópias de painéis com pequenas diferenças | Link ao mestre com parâmetros |
| Gráfico de latência só com a média | Mapa de calor e percentis altos mais máximo |
| Tudo no mesmo eixo, curvas baixas viram linha reta | Separar por magnitude ou escala logarítmica |
| Eixo Y cortado para exagerar variação (ou largo demais, escondendo) | Zero em barras; eixo estável entre gráficos comparáveis |
| Gráficos empilhados com muitas séries | Linhas separadas ou gráfico por parte |
| Eixo duplo com linha de limiar | Dois gráficos de eixo único |
| Painel enorme, com rolagem, sem prioridade visual | Indicadores no topo, camadas abaixo, uma tela para o monitoramento rápido |
| Painel de meta que mostra a violação mas não leva à causa | Linkar camada de serviço, dependências, recursos e mudanças |
| Equipe olha painel de hora em hora para detectar problema | Criar alerta; usar painel para diagnóstico |
| Gráfico vazio ambíguo (sem tráfego ou telemetria quebrada?) | Emitir zero em condição normal |
| Incidente sem como correlacionar com implantação ou flag | Anotações automáticas de mudança |
| Anotações lançadas à mão | Emitir evento do sistema que faz a mudança |
| Painéis editados na interface de produção, divergentes do versionado | Painel como código e proibição de edição direta |
| Painel de pré-produção diferente do de produção | Mesma definição nos dois ambientes |
| Cada gráfico decorado (3D, cores demais, medidores grandes) | Remover decoração; cor só para estado e destaque |
| Painel sem dono nem descrição | Atribuir equipe dona e texto explicativo, ou excluir |
| Sem saída para exploração; o painel é beco sem saída | Link de cada gráfico para consulta exploratória no mesmo escopo |

## Exemplo agnóstico

Definição neutra de um painel de serviço padrão, em pseudocódigo declarativo, parametrizada por serviço e ambiente:

```
painel "servico-padrao" {
  dono: equipe(var.servico)
  publico: [on-call, equipe-dona]
  pergunta: "O serviço atende suas metas? Se não, onde está o problema?"
  fuso: UTC
  janela_padrao: 3h
  resolucao_padrao: 60s
  variaveis: [servico, ambiente, regiao, instancia(opcional)]

  anotacoes: [
    {fonte: eventos_de_implantacao, filtro: {servico, ambiente}, rotulo: "deploy"},
    {fonte: eventos_de_configuracao, filtro: {servico, ambiente}, rotulo: "config"},
    {fonte: eventos_de_flags,        filtro: {servico, ambiente}, rotulo: "flag"},
    {fonte: eventos_de_incidente,    filtro: {servico}, tipo: regiao}
  ]

  linhas: [
    linha "Indicadores" {                      # topo
      numero  disponibilidade_30d      meta: 99.9
      serie   disponibilidade          ref: horizontal(meta)
      serie   latencia{p50,p90}        ref: horizontal(meta_p90)
      serie   latencia{p99,p999,max}   escala: log
      mapa_calor latencia_histograma   eixo_y: log   cor: contagem
    },
    linha "Entrada" {
      serie taxa_requisicoes por classe_resposta
      serie taxa_requisicoes_negadas_por_cota          # emite 0 em normal
      serie tamanho_requisicao{p50,p99}
    },
    linha "Processamento" {
      serie latencia_por_caminho{caminho}              # um gráfico por modo
      serie erros_por_tipo
    },
    linha "Dependencias" {
      para cada dep em dependencias_diretas(servico) {
        serie dep.latencia{p50,p99}
        serie dep.taxa_erro por codigo
      }
    },
    linha "Recursos" {
      serie cpu_utilizacao  normalizada: % da capacidade
      serie memoria, disco
      serie fila_espera, pool_ocupacao, descritores    # saturação rígida e branda
    },
    linha "Mudancas" {
      serie versao_em_execucao
      serie versao_de_configuracao
      serie estado_de_flags
    }
  ]

  links: {
    por_grafico: consulta_exploratoria(mesmo_escopo, mesma_janela),
    painel: [runbook(servico), painel_dependencias, painel_outra_regiao, pipeline_entrega]
  }
  descricao_por_grafico: obrigatoria   # o que mede, normal, anormal, próximo passo
  edicao_na_interface: proibida
}

# ciclo de vida
na revisão de código: perguntar "algum painel muda com esta alteração?"
no pipeline: validar o painel em pré-produção antes de promover
a cada ciclo: listar painéis com visualizações == 0 ou sem dados -> arquivar -> excluir
pós-incidente: o painel mostrou o impacto? ajudou na causa? mediu a recuperação?
```

Navegação em um incidente: alerta de disponibilidade abre o painel de serviço, topo mostra o sintoma e o instante de início, a anotação "deploy" ou "flag" no mesmo instante sugere a mudança; se não há marcador, a linha Dependências ou Recursos aponta a causa; o mapa de calor mostra se a degradação é deslocamento de todo o modo ou o aparecimento de um segundo modo lento, e o link do gráfico leva à consulta exploratória por eventos para achar o atributo que explica a diferença ([20](./20-debugging-em-producao.md)).

## Referências

**Livros**

- Stephen Few, *Information Dashboard Design*, resenha técnica detalhada (princípios de tela única, contexto, mídia de exibição, destaque, cor) — https://www.uxmatters.com/mt/archives/2007/04/book-review-information-dashboard-design.php — embasa: uma tela, glanceable, remoção de decoração, contexto e comparação, painel como ponto de partida para o detalhe (livro não aberto: citado por conhecimento consolidado, capítulos 3 e 4 sobre erros comuns e uso de mídia; confirmado pelas fontes abertas desta lista)
- Stephen Few, *Information Dashboard Design*, os treze erros comuns, resumos por capítulo — https://www.thedataschool.de/anh-vu/are-you-making-these-13-dashboard-design-mistakes/ e https://www.thedataschool.de/anh-vu/are-you-making-these-13-dashboard-design-mistakes-part-2/ — embasa: tela única, contexto, excesso de precisão, medida e mídia inadequadas, variedade sem sentido, codificação quantitativa imprecisa (base zero), destaque, decoração e uso de cor
- Betsy Beyer et al., *The Site Reliability Workbook*, cap. Monitoring (versão aberta do Google) — https://sre.google/workbook/monitoring/ — embasa: indicadores na página inicial do serviço, mudanças pretendidas (versão, flags, configuração), dependências, saturação, painéis por público, ligação alerta para painel de implantação, limite do painel só de meta

**Artigos/papers**

- John O'Shea, *Building dashboards for operational visibility*, Amazon Builders' Library — https://builder.aws.com/content/3Ev2iw3R3ahQOM8BT4OUR0WP51z/building-dashboards-for-operational-visibility — embasa: hierarquia de painéis, entrada/processamento/saída, topo, tamanhos e larguras, tempo e UTC, ~180 pontos, separação de percentis, eixos, linhas de meta e limiar, zero em métricas esparsas, painéis como código, auditoria semanal, perguntas pós-incidente

**Blogs**

- Brendan Gregg, *Latency Heat Maps* — https://www.brendangregg.com/HeatMaps/latency.html — embasa: mapa de calor (tempo em X, latência em Y, cor = contagem), armazenamento fixo, bimodalidade, outliers, modos que se deslocam, média enganosa
- Charity Majors, *Notes on the Perfidy of Dashboards* — https://charity.wtf/p/notes-on-the-perfidy-of-dashboards — embasa: limites de painéis estáticos, proliferação e cemitério de painéis de incidente, expiração, ranking nada < painéis < interface exploratória (posição minoritária)
- Honeycomb, *Dashboards, or Launchpads?* — https://www.honeycomb.io/blog/dashboards-or-launchpads — embasa: painel como ponto de partida da investigação, cada gráfico como início de uma trilha de perguntas

**Sites/guias de referência**

- Grafana Labs, documentação, *Dashboard best practices* — https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/ — embasa: métodos USE e RED, quatro sinais dourados, modelo de maturidade, variáveis de modelo, hierarquia com drill-down, controle de proliferação, painel como código, proibir edição na interface, dono e nome, evitar empilhados
- Grafana Labs, documentação, *Annotate visualizations* — https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/annotate-visualizations/ — embasa: anotações por consulta, API e manual, etiquetas, regiões e períodos recorrentes, risco de exposição em painéis compartilhados
