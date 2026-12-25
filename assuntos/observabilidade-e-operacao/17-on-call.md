---
assunto: observabilidade-e-operacao
topico: on-call
resumo: "Como organizar um plantão sustentável: tamanho e formato da rotação, escalonamento, autoridade do plantonista, passagem de turno, preparação, limites de carga e gatilhos de trabalho de engenharia."
quando_ler: "ao montar ou revisar a escala de plantão de um serviço, ao definir quem opera o que o time constrói, ou quando o volume de páginas ou as interrupções fora de hora começam a pesar"
relacionados: [observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/19-runbooks-e-automacao-operacional, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, observabilidade-e-operacao/22-toil, observabilidade-e-operacao/25-metricas-operacionais-e-antipadroes, sociotecnico]
---
# On-call: plantão sustentável

## Conceitos

**On-call (plantão)**: período em que uma pessoa designada fica disponível para responder, dentro de um tempo combinado, a páginas (notificações urgentes que exigem ação humana imediata) sobre um serviço em produção. É o mecanismo que transforma o objetivo de disponibilidade em pessoas reais acordando às 3h. O plantão só é sustentável se a carga, a preparação e o poder de decisão do plantonista forem compatíveis com a responsabilidade que ele carrega.

**Modelo mental**: o plantão é um sistema com capacidade finita. Capacidade = pessoas na escala x horas toleráveis de interrupção por pessoa. Demanda = páginas x esforço por página. Quando a demanda excede a capacidade por tempo suficiente, ocorrem atrito, erro humano, atrito de pessoas e, por fim, perda de quem conhece o sistema. A saúde do plantão é, portanto, um indicador de engenharia tão legítimo quanto latência ou taxa de erro, e deve disparar trabalho de engenharia quando se degrada.

**Termos**:

- **Primário**: recebe as páginas primeiro e age.
- **Secundário (backup)**: recebe a página se o primário não reconhecer no prazo; também pode absorver trabalho de produção não urgente para que o primário só trate páginas. O papel exato varia por time e deve estar escrito.
- **Política de escalonamento**: sequência e prazos de encaminhamento (primário, secundário, time inteiro, gestão, especialista do serviço).
- **Incidente (para fins de carga)**: um conjunto de eventos e alertas com o mesmo gatilho. Contar incidentes, não notificações, é a unidade correta de carga.
- **Orçamento de páginas**: limite acordado de incidentes por turno, tratado como o orçamento de erro é tratado para disponibilidade.
- **Carga em quantidade e em qualidade**: quantidade é quantos incidentes por turno; qualidade é quanto cada um é acionável, bem documentado e de causa investigada.
- **Subcarga operacional**: o oposto da sobrecarga. Escala grande demais faz cada pessoa entrar no plantão tão raramente que perde familiaridade com produção e fica insegura quando é chamada.

**Fronteiras**: o desenho dos alertas que geram páginas está em [Princípios de alertas](./13-principios-de-alertas.md) e [Alertas baseados em SLO](./14-alertas-baseados-em-slo-e-taxa-de-queima.md). A condução do incidente depois de declarado está em [Gestão de incidentes](./18-gestao-de-incidentes.md). Redução sistemática de trabalho manual está em [Toil](./22-toil.md). Ownership e desenho de times estão em [sociotecnico](../sociotecnico/). Legislação trabalhista não é tratada aqui; compensação deve seguir a lei local.

## Regras

### Estrutura da escala

1. **DEVE** ter backup designado em todo turno, com o turno do backup encadeado ao do primário. Porque: pessoa que não ouve a página (sono, sem sinal, ocupada) não pode ser ponto único de falha.
2. **DEVE** dimensionar a escala para que ninguém seja plantonista com frequência que consuma a vida pessoal. Referência prática para 24 horas por dia com primário e secundário sempre preenchidos: no mínimo 8 pessoas em um único local; no mínimo 6 por local em dois locais; cerca de 5 por local em rotação com vários fusos. Porque: abaixo disso cada pessoa fica de plantão com tanta frequência que o descanso e o trabalho de projeto desaparecem. Somar uma pessoa por local como margem contra saídas e férias.
3. **DEVERIA** preferir rotação "siga o sol" (vários fusos, cada local cobre só seu dia) quando o serviço justificar o custo de coordenação, para eliminar plantão noturno. Porque: sono interrompido é o principal custo humano do plantão.
4. **DEVERIA** limitar turnos contínuos a cerca de 12 horas e evitar 24 horas seguidas de cobertura por uma pessoa. Alternativas: dividir a semana entre dia e noite, ou rotações de poucos dias seguidos com vários dias de folga. Porque: cansaço aumenta erros e reduz a qualidade da decisão.
5. **DEVE** gerar a escala por ferramenta que leve em conta preferências e carga recente, e que nunca altere uma escala já publicada sem registro. Porque: mudanças silenciosas destroem a confiança e deixam lacunas.
6. **DEVE** documentar a política de trocas (quem aprova, prazo mínimo, quem fica responsável) e planejar ausências longas (licença, férias coletivas) para que não sobrecarreguem os demais. Porque: trocas informais geram turnos sem dono.
7. **DEVERIA** proporcionar menos plantão a quem trabalha meio período. Porque: a carga deve ser proporcional à disponibilidade.
8. **DEVERIA** incluir gestores na rotação, ao menos como backup disposto a assumir. Porque: quem decide prioridades de engenharia precisa sentir o custo do plantão.
9. **DEVERIA** tornar o plantão fora do horário comercial voluntário quando possível e corrigir o que impede a adesão. Porque: plantão obrigatório sem condições boas afasta pessoas boas.

### Escalonamento e tempos de resposta

10. **DEVE** definir o prazo de reconhecimento por impacto do serviço, não de forma uniforme. Referência: cerca de 5 minutos para serviço de usuário final ou de receita (a pessoa precisa estar ao alcance de um equipamento carregado e autenticado); cerca de 30 minutos para serviço menos sensível (permite pequenas saídas); itens sem urgência não paginam e viram tarefa tratada em horário comercial. Porque: prazo curto custa liberdade pessoal e só se justifica onde o impacto o exige.
11. **DEVE** escalar automaticamente se a página não for reconhecida no prazo (referência: 5 minutos), primeiro ao backup e depois ao time. Porque: ausência de resposta deve ser tratada como incapacidade de responder, sem juízo sobre a pessoa.
12. **DEVE** garantir que o canal de notificação fure modos de silêncio do aparelho e tenha repetição crescente (aviso passivo primeiro, depois chamada ou mensagem a intervalos curtos). Porque: página não vista equivale a página não enviada.
13. **DEVE** deixar claro que escalar é esperado e nunca penalizado. Escalar quando a causa não aparece em tempo razoável, quando o serviço é desconhecido ou antes de uma mudança arriscada. Porque: o custo de escalar é pequeno e o custo de insistir sozinho é um incidente mais longo.
14. **DEVE** rotear a página à pessoa equipada e com poder de corrigir. Nunca para quem não tem acesso, contexto nem autoridade. Porque: página sem capacidade de ação só gera estresse.
15. **DEVE** manter um caminho de escalonamento fora do time (desenvolvimento do serviço, especialista, gestão) para falhas que o plantonista não resolve ou que atravessam times, e acionar [Gestão de incidentes](./18-gestao-de-incidentes.md) quando o evento for grande, multi-time ou sem previsão de fim. Porque: o plantonista é o primeiro respondedor, não o único recurso.
16. **DEVE** priorizar as páginas sobre quase todo outro trabalho, inclusive projeto. Eventos que não paginam esperam o horário comercial. Porque: essa é a contrapartida da disponibilidade prometida.
17. **EVITAR** reconhecer páginas que não eram do seu turno; registre notas na página. Porque: reconhecimento alheio apaga o sinal de que o responsável ainda precisa agir.

### Autoridade do plantonista

18. **DEVE** conceder ao plantonista autoridade explícita, escrita e sem necessidade de aprovação prévia para mitigar: reverter mudança, desviar ou drenar tráfego, desabilitar funcionalidade, aplicar limite de taxa, adicionar capacidade, reiniciar componentes, pausar processamento em segundo plano e declarar incidente. Porque: aprovação durante a madrugada prolonga o dano; a mitigação rápida costuma ser reversível.
19. **DEVE** deixar explícito o que exige consulta (ou outra pessoa): ações destrutivas ou irreversíveis, perda de dados, mudanças de segurança e comunicação externa fora do procedimento. Porque: a fronteira clara permite agir rápido dentro dela e com confiança. Ver [Intervenções manuais seguras em produção](./23-intervencoes-manuais-seguras-em-producao.md).
20. **DEVE** tratar mitigação primeiro e investigação das causas depois. Porque: reduzir o impacto ao usuário vem antes de entender o porquê.
21. **DEVERIA** cobrir a autoridade com runbooks e automação já aprovados ([Runbooks e automação operacional](./19-runbooks-e-automacao-operacional.md)). Porque: autoridade sem procedimento vira hesitação.
22. **DEVE** responsabilizar o plantonista por páginas abertas até o fim do turno, salvo passagem aceita pelo próximo. Porque: transferência unilateral perde contexto.

### Passagem de turno

23. **DEVE** fazer passagem registrada ao fim de cada turno, com: incidentes abertos e estado atual; páginas ou alertas ruidosos; mudanças em andamento ou programadas; ações que alguém prometeu fazer; vínculos com bugs; o que observar. Porque: o próximo plantonista não tem o contexto vivo de quem acabou de sair.
24. **DEVE** ler a passagem anterior ao assumir e confirmar o recebimento. Porque: passagem não lida é passagem inexistente.
25. **DEVERIA** vincular cada página a um bug ou tarefa, para que a mesma causa não acorde duas pessoas diferentes sem que alguém saiba. Porque: duplicar investigação desperdiça o descanso de todos.
26. **DEVERIA** fazer a passagem em conversa breve (síncrona) para casos abertos graves, além do registro escrito. Porque: pergunta e resposta em tempo real revela lacunas que o texto esconde.
27. **DEVERIA** avisar com antecedência qualquer troca ou ausência. Porque: o backup precisa saber quando vai cobrir.

### Carga aceitável e medição

28. **DEVE** medir e publicar, por turno, a carga do plantão: incidentes por turno (não notificações), páginas fora do horário comercial, interrupções do sono, tempo gasto em resposta, páginas sem ação possível, páginas sem runbook e páginas reincidentes. Porque: sem número, a sobrecarga vira percepção contestável e o "esquentar a água do sapo" passa despercebido.
29. **DEVE** adotar um orçamento de páginas por turno. Referências: no máximo 2 incidentes por turno de 12 horas; mediana de páginas por dia igual a 0; mediana acima de 1 por dia indica incidentes demais. Exemplo de meta complementar: menos de 5 chamados operacionais por dia. Porque: um incidente completo (resposta, análise das causas, correção, postmortem) consome da ordem de 6 horas de trabalho total, então mais de 2 por turno não é tratável com qualidade.
30. **DEVE** limitar o tempo total em trabalho operacional (plantão mais tarefas) a cerca de metade do tempo do time, e o tempo de plantão a cerca de 25%, preservando o restante para engenharia. Porque: sem tempo de projeto não há como reduzir a carga futura.
31. **DEVE** revisar a tendência de carga em reunião periódica de saúde de produção (média móvel de poucas semanas) e agir quando o limite for ultrapassado por mais de um período curto. Porque: corrigir cedo custa menos que reverter attrition.
32. **DEVERIA** colocar cada novo alerta paginável em modo de teste, sem paginar, por cerca de uma semana e prever o consumo do orçamento antes de aprová-lo. Porque: alerta ruidoso novo já nasce consumindo o orçamento.
33. **DEVE** exigir que toda página seja acionável (exige ação humana que o sistema não faz sozinho) e que tenha entrada em runbook ou esteja automatizada. Porque: página não acionável é ruído; ver [Princípios de alertas](./13-principios-de-alertas.md).
34. **DEVE** investigar a causa de toda página, incluindo causas de processo, sem aceitar "transitório" ou "causa desconhecida" sem investigação registrada. Porque: pagina sem causa registrada se repete.
35. **EVITAR** relaxar o limiar de um alerta baseado em sintoma de usuário só para reduzir páginas. Porque: o limiar reflete o impacto no usuário; o que deve mudar é a confiabilidade do sistema.
36. **DEVERIA** tratar página noturna como sintoma de doença crítica que exige correção da causa, não como parte aceita do ofício. Porque: custo humano é cumulativo e se concentra em quem dorme mal.

### Gatilhos de trabalho de engenharia

37. **DEVE** definir gatilhos escritos que convertem a saúde do plantão em trabalho planejado: orçamento de páginas estourado em N turnos seguidos ou em fração relevante dos turnos do período; mediana diária acima do limite; páginas sem runbook acima de limite; alerta que se repete sem correção; pessoas pedindo saída da rotação. Porque: gatilho evita negociar a cada vez se é hora de agir.
38. **DEVE** ligar o gatilho a ação com dono, prazo e financiamento aprovado pela gestão (plano de trabalho com redução de páginas como meta do trimestre). Porque: pedido sem prioridade formal não se executa.
39. **DEVERIA** usar medidas escalonadas: ajudar o time sobrecarregado com engenheiro emprestado; metas conjuntas entre quem desenvolve e quem opera; e, em último caso, devolver o plantão inteiro ao time de desenvolvimento até o serviço atingir o padrão operacional. Porque: a gradação preserva a relação e dá uma consequência real.
40. **DEVERIA** comparar o custo de correções pontuais com correções sistêmicas pelo ponto de equilíbrio (horas do projeto divididas pelas horas poupadas por página). Porque: evita tanto o remendo infinito quanto o projeto que nunca se paga. Ver [Toil](./22-toil.md).
41. **DEVE** reservar parte do turno do plantonista para trabalho que melhora a saúde do sistema: corrigir os bugs que causaram páginas, atualizar runbooks, automatizar. Plantonista não recebe trabalho de projeto durante o turno. Porque: o plantão é o momento de maior visibilidade das dores e de maior poder para saná-las.

### Quem opera o que constrói

42. **DEVE** fazer quem constrói o serviço participar do plantão dele, diretamente ou como escalonamento de segundo nível 24 horas. Porque: quem sofre as páginas é quem tem o incentivo e a capacidade de eliminá-las.
43. **DEVE** definir ao entregar um serviço novo à operação o padrão mínimo de prontidão (alertas acionáveis, runbooks, painéis, limites de carga). Ver [Revisão de prontidão para produção](./24-revisao-de-prontidao-para-producao.md). Porque: entregar serviço sem isso transfere dívida.
44. **DEVERIA** negociar periodicamente a responsabilidade de plantão entre os times com reunião regular sobre saúde de produção e bugs que paginam. Porque: tensão saudável entre confiabilidade e velocidade de funcionalidades.
45. **DEVERIA** considerar plantão em hiring, estrutura de times e compensação desde o início. Porque: incluí-lo depois é mais caro e gera atrito.
46. **DEVE** apoiar a estrutura de time em [sociotecnico](../sociotecnico/) para ownership; este tópico não substitui essa decisão.

### Compensação e descanso

47. **DEVE** compensar o trabalho fora do horário: folga em compensação, pagamento ou ambos, com teto proporcional ao salário que limite o excesso voluntário. Porque: o teto evita que dinheiro incentive esgotamento. Siga a lei local (fora do escopo).
48. **DEVE** permitir descanso após noites interrompidas (ex.: início atrasado ou folga no dia seguinte) sem ter de pedir permissão extra. Porque: sono perdido reduz a qualidade de decisão.
49. **DEVERIA** não escalar no mesmo período quem acabou de ter um turno pesado. Porque: carga recente deve entrar na decisão da escala.

### Preparação e treinamento

50. **DEVE** ter checklist de capacidades antes do primeiro plantão solo: ler monitoramento, ler diagnósticos, drenar tráfego, reverter versão, limitar taxa, adicionar capacidade, administrar jobs de produção, descrever a arquitetura do serviço, usar o runbook e escalar. Porque: assim a prontidão é verificável, não presumida.
51. **DEVE** fazer acompanhamento (shadowing): novo integrante recebe as páginas junto ao plantonista experiente por algumas semanas, sem sobrepor com outro novato; depois assume como primário com experiente como backup. Em equipes com maturidade alta o ciclo completo para pronto pode levar de 3 a 9 meses; ajuste ao serviço. Porque: a primeira página real é a pior hora para aprender.
52. **DEVERIA** fazer simulações periódicas com incidentes passados reais (um mestre de jogo conduz e a falha é reproduzida em ambiente seguro; revezar quem conduz; gravar) e exercícios maiores de recuperação. Porque: treina raciocínio sob pressão e expõe lacunas de runbook e acesso.
53. **DEVERIA** fazer sessões de aprofundamento sobre serviços do primeiro princípio e incentivar quem precisa de ajuda a falar. Porque: conhecimento tácito se transfere em conversa.
54. **DEVE** garantir, antes do turno: equipamento com acesso autenticado e carregado; conexão de reserva; credenciais atualizadas; ambiente de trabalho testado; notificação testada; datas de turno e trocas combinadas. Porque: preparação é a diferença entre o prazo de 5 minutos e a falha de acesso.
55. **DEVERIA** manter pelo menos um turno por trimestre para todos os que operam. Porque: evita subcarga.

### Segurança psicológica

56. **DEVE** tratar estresse como risco técnico: em estresse, as pessoas recorrem a intuição e heurística (viés de confirmação, supor que a página repetida tem a mesma causa de antes) em vez de dados. Procedimentos claros, caminhos de escalonamento e runbooks reduzem o efeito. Porque: decisão sob pressão sem rede de segurança erra mais.
57. **DEVE** conduzir pós-incidente sem culpa focando em eventos, linha do tempo e fatores sistêmicos, nunca em pessoas ([Postmortem e aprendizado com incidentes](./21-postmortem-e-aprendizado-com-incidentes.md)). Porque: quem teme punição esconde informação.
58. **DEVERIA** cultivar vínculo no time (almoços, encontros), de modo que cada um se importe em não acordar o colega de madrugada. Porque: empatia reduz a produção de páginas evitáveis.
59. **DEVERIA** aceitar cobertura entre colegas (assumir uma hora do plantão do outro quando pedido e possível). Porque: pequena flexibilidade previne esgotamento.
60. **DEVERIA** seguir ritmo de ação compatível com os dados disponíveis e questionar suposições durante o evento. Porque: velocidade sem dados repete erros.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Escala com menos de 8 pessoas em local único (24h, primário e secundário) | Reduzir a promessa (horário comercial estendido), somar pessoas de outros times ou abrir segundo local | Manter, medir carga por pessoa |
| Serviço exige resposta em minutos | Prazo de reconhecimento de ~5 min, equipamento sempre à mão, backup encadeado | Prazo de ~30 min, ou tarefa para horário comercial |
| Há equipe em vários fusos | Rotação "siga o sol", sem plantão noturno | Turnos de 12h, noite e dia divididos |
| Incidentes por turno acima de 2 por períodos prolongados | Gatilho de engenharia com plano financiado | Manter e acompanhar tendência |
| Mediana diária de páginas acima de 1 | Tratar como sobrecarga estrutural: congelar funcionalidades de risco, corrigir causas | Manter orçamento |
| Mediana de páginas é zero por muito tempo e as pessoas perderam familiaridade | Simulações, turnos extras para treino, exercícios de recuperação | Manter escala |
| Alerta paginável novo | Rodar uma semana em modo de teste e prever consumo | Aprovar apenas se acionável e com runbook |
| Ação de mitigação é reversível e já documentada | Plantonista age sem aprovação | Consultar dono do serviço antes de ação irreversível |
| Causa não encontrada em tempo razoável ou serviço desconhecido | Escalar de imediato | Seguir investigando com limite de tempo |
| Página foi causada pela mudança de uma pessoa | Rotear a ela ou ao time dono | Rotear ao dono do serviço |
| Passagem com incidente grave aberto | Conversa síncrona mais registro | Registro escrito basta |
| Time sobrecarregado por causa de quem desenvolve | Metas conjuntas; em último caso, devolver o plantão ao time de desenvolvimento | Reforço temporário de engenheiro experiente |
| Novo plantonista | Checklist, acompanhamento, backup experiente, simulação | Não escalar solo antes de cumprir o checklist |
| Plantão noturno frequente apesar das correções | Compensação mais descanso e prioridade máxima para a causa | Compensação padrão |

> Nota (posição minoritária): parte da prática defende que o plantão seja integralmente voluntário e que o time dono do código opere sempre, sem uma função de operações separada; outra parte (modelo de SRE) aceita uma equipe operadora separada que pode "devolver o plantão" ao desenvolvimento. Ambas concordam que quem causa a carga precisa sentir o custo. Quanto à compensação, a posição dominante é compensar e limitar com teto; há quem trate a compensação como dependente do estágio e da capacidade financeira da empresa, e proponha folga em vez de dinheiro.

> Nota (divergência de número): os mínimos de escala variam por fonte e por modelo (cerca de 5 por local multifuso e 8 em local único segundo uma referência; 6 por local em dois locais segundo outra). Trate como ordem de grandeza e valide pela carga medida, não pelo número.

## Checklist

**Ao planejar**

- [ ] Prazo de reconhecimento definido por impacto do serviço, escrito e comunicado.
- [ ] Primário e secundário designados, com turnos encadeados e papéis do secundário escritos.
- [ ] Tamanho da escala compatível com a promessa (24h exige no mínimo ~8 em local único ou ~6 por local em dois locais).
- [ ] Política de escalonamento com prazos, incluindo caminho fora do time.
- [ ] Autoridade de mitigação do plantonista escrita, com lista do que exige consulta.
- [ ] Orçamento de páginas e métricas de carga definidos, com gatilhos de engenharia financiados.
- [ ] Compensação e descanso definidos, com teto.
- [ ] Política de trocas e de ausências longas documentada.
- [ ] Trilha de preparação: checklist, acompanhamento, backup experiente, simulações.
- [ ] Padrão mínimo de prontidão (alertas acionáveis, runbooks, painéis) exigido antes de assumir um serviço.
- [ ] Modelo de quem opera o que constrói acordado entre os times.

**Ao revisar**

- [ ] Incidentes por turno, páginas noturnas e reincidentes estão dentro do orçamento nos últimos períodos.
- [ ] Toda página recente é acionável, tem causa registrada e bug vinculado.
- [ ] Todas as passagens de turno recentes existem e cobrem incidentes abertos, ruídos e mudanças em curso.
- [ ] Plantonistas escalaram quando deviam, sem consequência negativa.
- [ ] Todos os que operam entraram na escala ao menos uma vez por trimestre.
- [ ] Os gatilhos de engenharia dispararam e viraram trabalho com dono e prazo.
- [ ] Sinais de sobrecarga ausentes (pedidos de saída, pouca investigação pós-incidente, páginas sem causa).
- [ ] Compensação e descanso aplicados de fato.
- [ ] Simulações aconteceram e geraram melhorias em runbooks.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma pessoa sozinha, sem backup | Backup encadeado e escalonamento automático |
| Escala pequena com plantão "sempre" | Aumentar a escala, reduzir a promessa ou dividir por fuso |
| Plantonista espera aprovação para reverter ou desviar tráfego | Delegar autoridade explícita de mitigação |
| Páginas sem ação possível ou sem runbook | Remover ou rebaixar a alerta/ticket; escrever runbook ou automatizar |
| Mesma página repetida sem bug vinculado | Exigir bug por página e acompanhar as que mais pagam |
| "Transitório" ou "causa desconhecida" como fechamento | Exigir causa, inclusive de processo |
| Plantonista com tarefas de projeto durante o turno | Proteger o turno para trabalho de saúde do sistema |
| Plantão noturno aceito como normal | Tratar como defeito; gatilho de engenharia imediato |
| Novato em plantão solo sem acompanhamento | Acompanhamento, backup experiente, checklist |
| Quem constrói não participa do plantão | Incluir desenvolvedores na escala ou como segundo nível |
| Escalar vira sinal de incompetência | Reforçar publicamente que escalar é esperado |
| Passagem de turno informal ou ausente | Modelo de passagem registrado e confirmado |
| Sobrecarga que cresce lentamente sem alarme | Média móvel, revisão periódica e gatilhos escritos |
| Compensação só em dinheiro, sem teto, ou sem descanso | Teto proporcional ao salário e descanso após noites interrompidas |
| Alerta paginável novo aprovado sem previsão de carga | Modo de teste por uma semana |
| Escala alterada em silêncio | Escala gerada por ferramenta, trocas com política e registro |
| Ninguém pode ficar de plantão porque faltam pessoas | Reforço temporário, redução da promessa, devolver ao desenvolvimento |
| Ausência de pager por muito tempo e novatos inseguros | Simulações e turnos de treino |

## Exemplo agnóstico

Política de plantão de um serviço (pseudoconfiguração neutra):

```
servico: pagamentos
cobertura: 24x7
rotacao:
  formato: semana_dividida     # dia e noite por pessoas diferentes
  turno_max_horas: 12
  tamanho_minimo: 8            # um local; 6 por local se houver dois
  primario: pessoa_escalada
  secundario: proxima_pessoa_da_escala   # turno encadeado
politica_escalonamento:
  - nivel: primario    ; reconhecer_em: 5min
  - nivel: secundario  ; reconhecer_em: 5min
  - nivel: time        ; reconhecer_em: 10min
  - nivel: gestao_e_dono_do_servico
autoridade_do_plantonista:
  sem_aprovacao: [reverter_mudanca, drenar_trafego, desabilitar_funcionalidade,
                  limitar_taxa, adicionar_capacidade, pausar_jobs, declarar_incidente]
  com_consulta:  [apagar_dados, mudanca_de_seguranca, comunicacao_externa_fora_do_roteiro]
orcamento_de_paginas:
  incidentes_por_turno_12h: 2
  mediana_paginas_por_dia: 0
  gatilhos:
    - se incidentes_por_turno > 2 em 3 turnos seguidos: abrir_plano_de_reducao
    - se mediana_diaria_21_dias > 1: congelar_funcionalidades_de_risco
    - se paginas_sem_runbook > 10% do periodo: abrir_tarefa_de_automacao
compensacao:
  tipo: folga_ou_pagamento
  teto: percentual_do_salario
  descanso_apos_noite_interrompida: sim
```

Modelo de passagem de turno:

```
passagem(turno_saindo -> turno_entrando):
  incidentes_abertos:   [id, estado, proximo_passo, quem_prometeu_o_que]
  paginas_do_turno:     [id, causa_provavel, bug_vinculado, ruidosa?]
  mudancas_em_curso:    [descricao, janela, risco]
  observar:             [sinal, limiar]
  pendencias_aceitas_por: nome_do_entrante
```

Cálculo de saúde do período (mediana e orçamento):

```
para cada turno:
  incidentes = agrupar(paginas, por=gatilho)
  noturnas   = contar(paginas onde hora fora do expediente)
estouro = fracao(turnos com incidentes > 2)
se estouro > limiar ou mediana(paginas_por_dia) > 1:
  disparar gatilho de engenharia
```

## Referências

**Livros**

- Betsy Beyer et al. (orgs.), *Site Reliability Engineering*, cap. 11 "Being On-Call" — https://sre.google/sre-book/being-on-call/ — embasa: limite de 25% do tempo em plantão e 50% em trabalho operacional, tamanho mínimo da escala (8 em local único, 6 por local em dois), primário e secundário, prazos de resposta (5 e 30 min), máximo de 2 incidentes por turno de 12h, mediana de 0 e meta de exemplo de menos de 5 chamados por dia, compensação com teto, estresse e decisão, sobrecarga e subcarga operacional, devolver o plantão.
- Betsy Beyer et al. (orgs.), *The Site Reliability Workbook*, cap. 8 "On-Call" — https://sre.google/workbook/on-call/ — embasa: tamanho de escala por local, turnos de 12h, orçamento de páginas, qualidade da carga, modo de teste de alertas, tempo de resposta por impacto, treinamento, acompanhamento (shadowing), simulações com incidentes reais, segurança psicológica, sobrecarga, passagem de turno, agendamento e trocas, compensação proporcional.
- David Blank-Edelman (org.), *Seeking SRE*, e Jeffery Smith, *Operations Anti-Patterns, DevOps Solutions* (não abertos: citados por conhecimento consolidado, capítulos sobre plantão e cultura operacional; a regra sobre quem opera o que constrói, a sobrecarga e a compensação está confirmada em fonte aberta acima, no blog de gestores e nos dois capítulos acima).

**Artigos/papers**

- (nenhum aberto neste tópico)

**Blogs**

- Charity Majors, "On Call Shouldn't Suck: A Guide For Managers" — https://charity.wtf/2020/10/01/on-call-shouldnt-suck-a-guide-for-managers/ — embasa: quem constrói opera, plantão voluntário e inclusão de gestores na rotação, proteção do tempo do plantonista, página noturna como prioridade, roteamento à pessoa equipada, compensação flexível, medir frequência de alertas.

**Sites/guias de referência**

- Guia de resposta a incidentes, seção "Being On-Call" — https://docs.pagerduty.com/ops-guides/incident-response-guide/being-oncall — embasa: preparação antes do turno, tempos de reconhecimento e escalonamento (5 minutos), notificação progressiva, escalonamento primário, backup e time, backup encadeado, acompanhamento de novatos, passagem de turno, responsabilidade por página aberta no fim do turno, cobertura entre colegas.
- (consultado sem sucesso: Atlassian Incident Management Handbook, página de on-call, retornou apenas navegação; não citado como base)
