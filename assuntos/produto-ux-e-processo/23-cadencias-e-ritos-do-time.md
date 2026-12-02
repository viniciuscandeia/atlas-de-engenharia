---
assunto: produto-ux-e-processo
topico: 23-cadencias-e-ritos-do-time
resumo: "Como escolher o ritmo de trabalho do time (iteração fixa ou fluxo contínuo), o propósito de cada rito, como desacoplar planejamento de implantação e quando criar, encurtar ou eliminar um rito."
quando_ler: "ao definir ou revisar o calendário de reuniões de um time, ao escolher entre iterações fixas e fluxo contínuo, ou quando uma reunião recorrente parece não gerar valor"
relacionados: [produto-ux-e-processo/20-fundamentos-de-agilidade-e-pensamento-lean, produto-ux-e-processo/21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso, produto-ux-e-processo/22-metricas-de-fluxo-de-trabalho, produto-ux-e-processo/24-gestao-e-refinamento-de-backlog, produto-ux-e-processo/25-definicao-de-pronto-e-politicas-explicitas, produto-ux-e-processo/26-retrospectivas-e-melhoria-continua, produto-ux-e-processo/27-antipadroes-e-criterios-de-escolha-em-produto-e-processo, sociotecnico, entrega-continua]
---
# Cadências e ritos do time

## Conceitos

**Cadência** é o intervalo regular e previsível em que um evento recorrente acontece. **Rito** é um evento recorrente com propósito, participantes e saída definidos. Cadência existe para reduzir o custo de coordenação: ninguém negocia data e hora a cada vez, e o time ganha um ritmo previsível (inclusive para interessados externos).

**Iteração de duração fixa (timebox).** Período de duração constante (tipicamente de 1 a 4 semanas) que começa assim que o anterior termina. Tudo (planejamento, execução, revisão) cabe dentro dele. Efeitos: força decisões de escopo, cria ponto regular de inspeção, dá ao time um horizonte curto e uma meta. Custo: o planejamento e a revisão ficam amarrados ao mesmo calendário, e trabalho que não cabe na janela vira corte artificial ou fica incompleto na fronteira.

**Fluxo contínuo.** Itens são puxados quando há capacidade, sem fronteira de tempo comum. Planejamento (reposição), entrega e revisão rodam em cadências próprias, independentes entre si, ou por demanda (disparados por evento, não por calendário). Custo: sem fronteira forçada, falta o ponto natural de inspeção; é preciso criar cadências explícitas para reposição, revisão e melhoria.

**Cadências acopladas versus desacopladas.** Em iteração fixa clássica, comprometer-se com o item, definir a data de entrega e revisar com interessados acontecem no mesmo ritmo. Em modelos de fluxo, são decisões separadas, cada uma com seu ciclo:

| Decisão | Pergunta | Cadência típica |
|---|---|---|
| Reposição | Que trabalho o time assume agora? | Semanal ou por demanda (quando a fila de pronto-para-puxar esvazia) |
| Sincronização | O trabalho em curso está fluindo? O que está bloqueado? | Diária |
| Planejamento de entrega | Quando e como o que está pronto chega ao usuário? | Conforme o ritmo de implantação (pode ser contínuo) |
| Revisão do serviço | O fluxo e os resultados atendem ao esperado? | Quinzenal a mensal |
| Revisão com interessados | O que foi entregue, o que aprendemos, o que muda? | Quinzenal a mensal |
| Retrospectiva | Como o time trabalha melhor? | Ver [26](./26-retrospectivas-e-melhoria-continua.md) |

**Meta da iteração.** Objetivo único e coeso da janela. É o que mantém o time trabalhando junto e dá liberdade de como chegar lá; o escopo é negociável, a meta não (salvo se ficar obsoleta).

**Apetite versus estimativa.** Modelo alternativo ao de iteração curta: define-se quanto tempo o negócio aceita gastar (ex.: ciclo longo de ~6 semanas) e molda-se o escopo para caber. Se não termina, o projeto não ganha prorrogação automática (disjuntor), e há um período sem projetos agendados após cada ciclo para pequenos reparos, exploração e decisão do próximo ciclo.

**Desacoplamento entre planejamento e implantação.** A cadência com que o time decide o que fazer não deve ditar a cadência com que o software chega ao usuário. Quando entrega é contínua, o fim da iteração é só um ponto de inspeção, não um evento de release. Detalhes de gestão de releases: [entrega-continua](../entrega-continua/).

## Regras

1. **DEVE** definir, para cada rito, propósito em uma frase, participantes obrigatórios, duração máxima e saída esperada (decisão, plano ou informação publicada). Porque: rito sem saída vira reunião de status.
2. **DEVE** manter horário e local (ou canal) fixos para ritos recorrentes e começar na hora, sem esperar atrasados. Porque: previsibilidade é o ganho da cadência; esperar atrasado pune quem chegou e treina o time a atrasar.
3. **DEVE** escolher uma duração de iteração menor que o horizonte em que o contexto muda e maior que o tempo necessário para concluir ao menos alguns itens de ponta a ponta. Porque: iteração curta demais gasta o ritual com planejamento; longa demais atrasa feedback e acumula risco.
4. **DEVE** manter a duração da iteração constante. Porque: duração constante torna capacidade e ritmo comparáveis e remove debate recorrente sobre datas.
5. **DEVE** definir uma meta da iteração em uma frase, testável ("ao final, X consegue fazer Y"), antes de selecionar itens. Porque: sem meta, a iteração vira lista de tarefas e o corte de escopo não tem critério.
6. **DEVE** proteger a iteração de mudanças que ameacem a meta; mudança que não ameaça a meta pode ser renegociada com quem prioriza. Porque: troca constante de prioridade destrói foco e previsibilidade.
7. **DEVE** conduzir a sincronização diária em torno do trabalho (itens do quadro, bloqueios, itens parados), não em torno de pessoas relatando atividade. Porque: o objetivo é coordenar o fluxo e ajustar o plano, não prestar contas.
8. **DEVE** limitar a sincronização diária a ~15 minutos, tratando só do que precisa do time inteiro; discussões de solução acontecem logo depois, só com os envolvidos. Porque: resolver problema com todos presentes consome o tempo de quem não precisa.
9. **DEVE** tornar a revisão com interessados uma sessão de trabalho sobre software funcionando ou resultado observável, com decisão sobre próximos passos, e não uma apresentação de slides. Porque: o valor está no feedback e na reordenação de prioridade.
10. **DEVE** desacoplar a implantação da fronteira da iteração quando a organização consegue entregar em pequenos lotes: itens prontos vão para produção quando ficam prontos. Porque: reter trabalho pronto até o fim da janela aumenta o prazo de entrega e o tamanho de lote sem benefício.
11. **DEVERIA** rodar a reposição do trabalho com cadência própria (ou por demanda) quando o fluxo é contínuo, selecionando itens por capacidade, classe de serviço e valor. Porque: evita fila de pronto-para-puxar vazia (ociosidade) ou excessiva (decisões envelhecidas).
12. **DEVERIA** tratar o trabalho de dependência externa (ex.: marcos de integração com outros times) com um calendário de entrega explícito, separado da reposição. Porque: compromisso com item e compromisso com data são decisões diferentes.
13. **DEVERIA** rotacionar quem facilita a sincronização diária. Porque: facilitador fixo tende a transformar a reunião em relato ao facilitador.
14. **DEVERIA** revisar cada rito periodicamente com as perguntas: serve a que decisão? quem deixaria de ter informação se ele acabasse? qual foi a última ação gerada? Porque: ritos acumulam por inércia.
15. **DEVERIA** deixar um período regular sem trabalho de projeto agendado (folga de ciclo) quando os ciclos são longos, para reparos, exploração técnica e decisão do próximo ciclo. Porque: ciclo longo sem respiro empurra dívida e decisão de planejamento para dentro da execução.
16. **EVITAR** reunião de status disfarçada de sincronização (gerente como destinatário das falas). Porque: transforma o time em plateia e esconde bloqueios.
17. **EVITAR** estender a iteração ou o ciclo para "terminar o que falta" como prática padrão. Porque: elimina o sinal de que o escopo estava mal dimensionado e quebra a cadência. Se for necessário, é exceção registrada.
18. **EVITAR** criar um rito novo para resolver um problema que um artefato visível (quadro, painel) ou um canal assíncrono resolve. Porque: cada rito custa tempo de todos os participantes, a cada ocorrência.
19. **EVITAR** convidar para ritos quem só precisa do resultado. Porque: custo de reunião é multiplicado pelo número de pessoas; publique a saída.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Demanda é majoritariamente planejável e o time quer ritmo regular e meta comum | Iteração de duração fixa (comece por 2 semanas) | Fluxo contínuo com reposição periódica |
| Demanda chega de forma imprevisível ou com urgências frequentes (suporte, operação) | Fluxo contínuo com classes de serviço e limite de trabalho em progresso (ver [21](./21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md)) | Iteração fixa com reserva de capacidade para interrupções |
| Itens costumam terminar de forma incompleta na fronteira da iteração | Encurtar a iteração e fatiar itens menores | Manter; verificar se a causa é item grande demais ([24](./24-gestao-e-refinamento-de-backlog.md)) |
| Iteração gasta mais de ~10% do tempo em cerimônias de planejamento e revisão | Encurtar ritos, fatiar melhor ou adotar fluxo contínuo com cadências por demanda | Manter |
| Feedback de interessados leva tempo para mudar decisões | Aumentar a frequência da revisão, independente da iteração | Manter |
| Implantação é automatizada e segura em pequenos lotes | Implantar por item, sem esperar a fronteira da iteração | Manter janela de implantação regular, mas fixa e conhecida |
| Projetos são maiores que o horizonte de 1 a 4 semanas e a incerteza foi reduzida antes de iniciar | Ciclo longo (~6 semanas) com apetite fixo, disjuntor e folga de ciclo | Iteração curta com meta incremental |
| O time tem bom quadro visual e muitos itens em andamento | Sincronização diária percorrendo o quadro (bloqueios, expedidos, itens parados, restante) | Sincronização por pessoa, com a pergunta voltada ao item |
| O time tem sobreposição de horário de trabalho de poucas horas | Sincronização em horário de sobreposição, curta, por quadro; resto assíncrono | Sincronização inteiramente assíncrona, com publicação por escrito e prazo de resposta |
| Fusos exigem que alguém sempre sacrifique o horário | Alternar o horário entre regiões em rodízio e gravar/registrar a saída | Dividir em subtimes com iterações e metas próprias, integrando em marcos |
| Rito não gerou decisão ou ação nas últimas ocorrências | Encurtar (ex.: de semanal para quinzenal), trocar o formato ou eliminar; reavaliar depois de um período | Manter |
| Rito é regulatório ou exigido por outro time | Manter, com agenda e saída enxutas | Eliminar |
| Time pequeno (até ~5 pessoas) | Combinar ritos (ex.: revisão do serviço junto com reposição) | Ritos separados, se o volume de decisão justificar |

> Nota (posição minoritária): parte da literatura de fluxo defende que a iteração fixa é um acoplamento desnecessário e que cada decisão (reposição, entrega, revisão) deve ter cadência própria, por vezes sob demanda; a posição dominante em equipes de produto é manter iteração fixa por ser mais simples de adotar, e relaxar o acoplamento só quando houver evidência de desperdício. As fontes também divergem sobre frequências concretas (reposição semanal versus quinzenal; revisão do serviço quinzenal, mensal ou trimestral): trate-as como pontos de partida, não normas.

> Nota (posição minoritária): alguns autores propõem ciclos longos sem backlog contínuo, com apostas decididas por poucos decisores a cada ciclo. Isso funciona quando há quem molde o trabalho com antecedência e quando o time tem autonomia; não substitui a necessidade de um ritmo de revisão e feedback.

## Checklist

**Ao planejar**

- [ ] Cada rito tem propósito em uma frase, participantes, duração máxima e saída esperada.
- [ ] Escolhi iteração fixa ou fluxo contínuo com base no tipo de demanda e na capacidade de implantação, e registrei o motivo.
- [ ] Defini a duração da iteração (constante) e o critério para revisá-la.
- [ ] Cadência de reposição, de planejamento de entrega e de revisão com interessados estão decididas separadamente.
- [ ] A implantação não depende da fronteira da iteração (ou a dependência está justificada).
- [ ] Há meta da iteração (ou do ciclo) escrita, curta e testável.
- [ ] A sincronização diária tem horário fixo, quadro visível e formato por item de trabalho.
- [ ] Para times em fusos diferentes: horário de sobreposição mapeado, rodízio de horários combinado e canal assíncrono definido, com prazo de resposta.
- [ ] Há regra para interrupções (reserva de capacidade ou classe de serviço expedita).
- [ ] Cada rito tem critério de revisão (data) e de eliminação.

**Ao revisar**

- [ ] Cada rito gerou ao menos uma decisão ou ação nas últimas ocorrências.
- [ ] A sincronização diária acaba em até ~15 minutos e trata bloqueios e itens parados primeiro.
- [ ] A meta da iteração foi atingida na maioria das iterações; quando não foi, a causa foi analisada.
- [ ] A revisão com interessados teve feedback que alterou prioridade ou escopo.
- [ ] O tempo total em ritos por pessoa está dentro do orçamento combinado.
- [ ] Itens prontos estão indo para produção sem esperar a fronteira da iteração (se o objetivo é esse).
- [ ] Participantes passivos foram removidos ou passaram a receber só a saída.
- [ ] O facilitador da sincronização foi rotacionado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Na sincronização diária, cada pessoa fala olhando para o gerente | Rotacionar facilitador, percorrer o quadro por item, mudar a pergunta para "o que impede o item de avançar?" |
| Sincronização passa de 15 minutos e vira discussão de solução | Anotar o assunto, resolver logo depois só com os envolvidos; regra das duas mãos para interromper tangentes |
| Pessoas ocupadas, itens parados (foco em quem corre, não no bastão) | Começar pelo item mais à direita do fluxo e pelos parados desde a última sincronização |
| Detalhe excessivo na fala individual | Pedir só o título e o impacto; o resto fica para conversa posterior |
| Iteração termina com muitos itens incompletos, que migram sempre | Fatiar itens menores, reduzir a quantidade assumida, encurtar a iteração |
| Meta da iteração é "terminar a lista" | Reescrever como resultado observável para o usuário; cortar itens que não servem à meta |
| Revisão com interessados é apresentação unilateral | Mostrar o produto funcionando, pedir decisão ou feedback, registrar reordenação de prioridade |
| Software pronto só é liberado no fim da iteração | Desacoplar a implantação do ciclo de planejamento |
| Rito sem saída que ninguém lembra | Eliminar ou fundir com outro; definir saída; reavaliar após prazo curto |
| Cadeia de ritos novos criados após cada problema | Para cada rito novo, remover um existente ou provar que o artefato visível não resolve |
| Reunião diária no fim do dia ou no meio da manhã que fragmenta o tempo de foco | Mover para início do expediente de sobreposição ou agrupar com outros ritos |
| Time distribuído com sincronização às 6h para metade do grupo | Rodízio de horário, sincronização por fuso, ou formato assíncrono por escrito |
| Dono do produto ausente da meta e do planejamento | Exigir decisão de prioridade antes do planejamento ou delegar autoridade explicitamente |
| Prorrogação automática de ciclos para terminar projetos | Cancelar por padrão ou reduzir o escopo; tratar como sinal de moldagem ruim |
| Ritos usados como canal de informação a toda a organização | Publicar saída em artefato; só convidar quem decide |

## Exemplo agnóstico

Calendário de referência para um time de produto de 6 pessoas, iteração de 2 semanas, implantação contínua e um colaborador em outro fuso.

```text
Cadência da iteração (10 dias úteis)
  Dia 1, 60 min   Planejamento
                  entrada : lista ordenada e fatiada de itens, capacidade estimada
                  saída   : meta da iteração (1 frase testável) + itens selecionados
  Diário, 15 min  Sincronização (percorrer o quadro)
                  ordem   : 1) bloqueados  2) expedidos  3) parados desde ontem
                            4) demais itens, da direita para a esquerda do fluxo
                  regras  : começa na hora; facilitador rotativo; tangentes viram
                            "conversa depois"; saída = ajuste do plano do dia
  Dia 10, 45 min  Revisão com interessados
                  entrada : itens já em produção desde o início da iteração
                  saída   : feedback registrado + prioridades reordenadas
  Dia 10, 45 min  Retrospectiva (ver tópico 26)

Cadências independentes
  Implantação     : por item, quando pronto e verificado (sem relação com a iteração)
  Refinamento     : 1 x semana, 45 min (ver tópico 24)
  Revisão do serviço (métricas de fluxo): mensal, 30 min, combinada com a revisão

Fuso diferente (sobreposição de 3 horas)
  Sincronização : na janela de sobreposição; o colaborador remoto posta antes
                  uma atualização escrita por item (bloqueios primeiro)
  Rodízio       : planejamento e revisão alternam horário entre as regiões a cada iteração
  Assíncrono    : decisões fora da sobreposição ficam em registro escrito com prazo de resposta

Critério de revisão de rito (a cada 3 meses, por rito)
  pergunta 1: qual decisão ou ação saiu dele no último trimestre?
  pergunta 2: quem perderia informação se ele acabasse?
  resultado : manter / encurtar / mudar formato / eliminar
```

Pseudocódigo de decisão de reposição por demanda (fluxo contínuo):

```text
quando fila_pronto_para_puxar.tamanho <= limite_inferior:
    convocar reposição (máx. 30 min)
    selecionar itens por (capacidade, classe_de_serviço, valor)
    até fila_pronto_para_puxar.tamanho == limite_superior
```

## Referências

**Livros**

- Ryan Singer, *Shape Up: Stop Running in Circles and Ship Work that Matters* (publicado integralmente online pelo autor), glossário e capítulo sobre apostas — https://basecamp.com/shapeup e https://basecamp.com/shapeup/2.2-chapter-08 — embasa: ciclo de seis semanas, folga de ciclo de duas semanas, mesa de apostas, apetite, disjuntor e ausência de prorrogação (a página principal foi aberta só em sumário/glossário; o capítulo 2.2 foi lido em resumo).
- Henrik Kniberg, *Scrum and XP from the Trenches* (2ª ed.; PDF gratuito pela editora) — https://www.infoq.com/minibooks/scrum-xp-from-the-trenches — embasa: experimentação de duração da iteração e capítulos sobre reunião diária e demonstração ao fim da iteração (apenas a página da editora foi aberta; as recomendações do capítulo não foram lidas: o que consta aqui sobre duração de iteração vem de outras fontes abertas).
- Henrik Kniberg e Mattias Skarin, *Kanban and Scrum: Making the Most of Both* (InfoQ) — https://blog.crisp.se/2009/12/21/henrikkniberg/1261410240000 — embasa: existência da obra e do tema de combinar iteração fixa com fluxo (só o anúncio do autor foi aberto; o texto do livro não foi lido).
- Kenneth Rubin, *Essential Scrum*; Kent Beck, *Extreme Programming Explained*; David J. Anderson, *Kanban: Successful Evolutionary Change for Your Technology Business* (não aberto: citado por conhecimento consolidado) — capítulos de planejamento e iteração (Rubin), ciclo semanal e trimestral (Beck), cadências e classes de serviço (Anderson) — embasa: a ideia de iteração fixa e de cadências desacopladas, confirmada pelas fontes abertas abaixo.

**Artigos/papers**

- Ken Schwaber e Jeff Sutherland, *The Scrum Guide* — https://scrumguides.org/scrum-guide.html — embasa: iteração como janela de duração fixa de até um mês, planejamento com meta, reunião diária de 15 minutos focada no progresso em direção à meta, revisão como sessão de trabalho com interessados, proteção da meta e cancelamento.
- Jason Yip, *It's Not Just Standing Up: Patterns for Daily Standup Meetings* (martinfowler.com) — https://martinfowler.com/articles/itsNotJustStandingUp.html — embasa: propósito da sincronização diária, percorrer o quadro, antipadrões (relato ao líder, foco nos corredores e não no bastão, discussão de solução), variações de formato, horário fixo e ausência de orientação para times distribuídos.

**Blogs**

- (Não houve blog aberto com conteúdo utilizável: a página do blog do Mountain Goat Software retornou erro 404; blog do Scrum.org consultado como página de guia, listada abaixo.)

**Sites/guias de referência**

- Kanban University, *Kanban Cadences* — https://kanban.university/kanban-cadences/ — embasa: cadências de reunião diária, reposição, planejamento de entrega, revisão do serviço, revisão de risco, de estratégia e de operações; desacoplamento entre compromisso com o item e compromisso com a data; combinar cadências em times pequenos; frequências como exemplos de cliente, não normas.
- Scrum.org, material sobre times distribuídos e dispersos entre fusos — https://www.scrum.org/node/87061 — embasa: sincronização entre fusos como desafio reconhecido, necessidade de um dono de produto e um backlog únicos, transparência como ponto mais difícil (a página é principalmente um roteiro de vídeo; o conteúdo é de alto nível).
