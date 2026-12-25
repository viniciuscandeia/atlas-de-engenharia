---
assunto: observabilidade-e-operacao
topico: observabilidade-de-dependencias-e-processamento-assincrono
resumo: "Como observar o que não é requisição-resposta: dependências e terceiros medidos do lado do chamador, filas e streams (idade do mais antigo, atraso, taxas), jobs agendados e em lote (batimento, conclusão esperada, falha por não execução), workflows longos, pools e mapa de criticidade."
quando_ler: "ao instrumentar chamadas a dependências externas, consumidores de fila ou stream, jobs agendados, pipelines em lote ou workflows de longa duração, ao definir SLIs de frescor e conclusão, ou ao descobrir depois de um incidente que um job parou de rodar sem ninguém perceber"
relacionados: [observabilidade-e-operacao/01-fundamentos-de-observabilidade-e-operabilidade, observabilidade-e-operacao/02-instrumentacao-de-aplicacoes, observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/06-tracing-distribuido, observabilidade-e-operacao/07-propagacao-de-contexto-e-correlacao-de-sinais, observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima, observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta, observabilidade-e-operacao/19-runbooks-e-automacao-operacional, mensageria-e-processamento-assincrono, resiliencia-e-tolerancia-a-falhas, integracao-e-legado, engenharia-de-dados-e-analitica, banco-de-dados/24-operacao-e-saude-do-banco]
---
# Observabilidade de dependências, filas e trabalho em segundo plano

## Conceitos

**O problema.** Observabilidade de requisição-resposta assume que existe um chamador esperando, que ele reclama quando algo falha e que o erro aparece em algum lugar. Trabalho assíncrono, em lote e dependências remotas quebram essas três premissas. Ninguém espera um job noturno, então a falha costuma ser **silenciosa**; uma fila acumula sem gerar erro algum; um terceiro degrada sem avisar. O sinal certo nesses casos é frequentemente a **ausência** de algo (um sucesso que não veio, um item que não saiu), e ausência não gera log nem exceção.

**Quatro famílias de componente, quatro formas de falhar.**

| Componente | Falha típica | Por que passa despercebida | Sinal central |
|---|---|---|---|
| Dependência síncrona (terceiro, serviço vizinho, armazenamento) | lentidão, limitação de taxa, erro parcial, timeout | o erro é do chamador na visão do usuário; a dependência não expõe telemetria | disponibilidade e latência medidas **no chamador**, por dependência e operação |
| Fila ou stream | consumidor atrasado, travado ou lento; mensagem envenenada | a fila aceita escrita normalmente; sem erro no produtor | **idade do item mais antigo**, taxa de entrada versus saída |
| Job agendado ou em lote | não disparou, disparou duas vezes, travou, terminou com resultado incompleto | cron ausente não loga; job travado não termina nem falha | **instante do último sucesso**, batimento, duração, registros processados |
| Workflow de longa duração | etapa presa, espera sem fim, retrocesso parcial | o estado vive no armazenamento do orquestrador, não em um processo | contagem de instâncias por etapa e **idade na etapa atual** |

**Medição do lado do chamador.** O que importa para a sua disponibilidade é o que a dependência fez *a você*, não o que ela diz sobre si mesma. O painel de status do fornecedor pode estar verde enquanto o seu pool de conexões esgotou, o seu DNS falhou ou a sua cota foi estourada. A medição do lado do chamador é a única que você controla, funciona com qualquer terceiro e inclui a rede entre os dois. Medição do lado do fornecedor, quando existe, complementa: serve para dividir a latência entre "rede e fila local" e "processamento remoto".

**Atribuição de falha.** Uma chamada que falha tem pelo menos cinco causas distintas: o chamador estava errado (requisição inválida), o chamador esgotou recurso local (pool, threads, descritores), a rede falhou, a dependência falhou, a dependência limitou a taxa de propósito. Cada uma exige ação diferente. Atribuir é registrar, por chamada, **qual dependência, qual operação, qual resultado classificado, quantas tentativas, quanto tempo esperando recurso local e quanto tempo em trânsito**.

**Idade versus profundidade (filas).** Profundidade é o número de itens esperando. Idade é há quanto tempo o mais antigo espera. Profundidade depende da vazão normal: 10 mil itens são normais para uma fila de 5 mil itens por segundo e catastróficos para uma de 1 por minuto. Idade tem unidade que se compara direto a uma promessa de negócio ("processado em até 5 minutos"). Por isso idade é o sinal primário e profundidade é o sinal de dimensionamento. Há também a **idade na primeira tentativa**: tempo desde o enfileiramento medido só na primeira entrega, que separa o atraso do sistema do ruído de reentregas.

**Atraso de consumidor em streams.** Em logs particionados existem duas medidas. **Atraso em posições** (quantos registros o consumidor ainda não leu) depende da vazão e engana: grupos de alta vazão têm baseline alto, consumidores em lote oscilam em ciclo mesmo saudáveis. **Atraso em tempo** (há quanto tempo o próximo registro a ler foi produzido) tem a mesma unidade da promessa de frescor, continua crescendo se o consumidor travou e funciona como alarme mesmo com tráfego parado. Atraso em posições é bom para dimensionar; atraso em tempo é bom para alertar.

**Batimento e ausência de sucesso.** Padrão "dead man's switch": o job avisa ao monitor só ao concluir com sucesso, e o monitor alerta quando o aviso **não chega** dentro de uma janela. Cobre o que log de erro não cobre: agendador parado, definição de agendamento apagada, job travado, host desligado. É o único sinal confiável de falha por não execução.

**Modos de falha de jobs periódicos** (úteis como lista de verificação):

- **Lançamento perdido**: o agendador não disparou (falha de líder, relógio, definição removida). Para a maioria dos jobs é mais fácil de recuperar que a duplicata.
- **Lançamento duplicado**: disparou duas vezes em uma troca de líder ou recuperação. Para efeitos não idempotentes (enviar mensagem, cobrar) pode ser irreversível.
- **Pedaço pendurado**: um fragmento lento (máquina ruim, dado desbalanceado) segura a conclusão do conjunto todo.
- **Estouro de prazo por crescimento orgânico**: a duração cresce com o volume até passar do intervalo ou do prazo de negócio.
- **Intervalo menor que a duração**: execuções se empilham ou matam execuções quase concluídas.
- **Carga em moiré**: pipelines distintos que compartilham um recurso e se sobrepõem periodicamente geram picos agregados que nenhum deles mostra sozinho.
- **Manada**: milhares de workers começando juntos, ou retentativas ingênuas, esmagam serviços compartilhados.

**Pipelines periódicos versus contínuos.** Um pipeline periódico costuma reportar estatísticas só ao terminar; se falha no meio, não há estatística nenhuma. Um pipeline contínuo (stream) precisa de telemetria em tempo real por construção. Em ambos, os SLIs são medidos **de ponta a ponta**, porque quem consome o resultado vive a soma das etapas; métricas por etapa servem para diagnóstico e dimensionamento.

**Pools e limites.** Todo recurso com capacidade finita (conexões, threads, descritores, cotas de terceiros, concorrência permitida) é um ponto de saturação. Quando uma dependência fica lenta, a concorrência necessária cresce (lei de Little: concorrência = taxa × latência) e o pool local esgota antes de a dependência falhar de fato. Pool saturado é causa de falha em quem chama e sintoma de lentidão em quem é chamado: precisa de sinal próprio.

**Mapa de dependências e criticidade.** Lista mantida de cada dependência com: o que o sistema perde sem ela (**dura**: sem ela não atende; **suave**: degrada com contingência; **opcional**), o contrato esperado (SLO, cota), o dono, o que fazer quando cai. Alimenta alertas (só dependência crítica acorda alguém), painéis (ordem de exibição) e revisões de prontidão.

## Regras

**Dependências e armazenamentos vistos pelo cliente**

1. **DEVE** medir toda chamada a dependência remota no chamador, com contagem, erros e latência, rotulados por dependência (nome estável), operação e resultado classificado. Porque: só a visão do chamador vale para a sua disponibilidade e funciona com terceiro que não expõe telemetria.
2. **DEVE** instrumentar a camada comum de cliente (biblioteca de chamadas, adaptador, interceptador) uma vez, em vez de cada ponto de uso. Porque: dependência nova passa a ser medida automaticamente e nenhuma fica sem cobertura.
3. **DEVE** medir latência de sucesso separada da latência de erro. Porque: erros de limitação e validação voltam rápido e fazem a média parecer melhor do que é; erro por timeout volta devagar e contamina a cauda.
4. **DEVE** classificar o resultado de cada chamada em categorias estáveis e pequenas: sucesso, erro do chamador (requisição inválida), limitação de taxa, erro do servidor da dependência, timeout, falha de conexão, recurso local esgotado, falha esperada de negócio (conflito de escrita condicional, não encontrado). Porque: sem classificação, não há atribuição, e erro esperado se confunde com bug.
5. **DEVE** distinguir as variantes de timeout: expirou esperando resposta, expirou esperando conexão do pool, falhou ao conectar, resolução de nome falhou. Porque: cada uma aponta para um responsável diferente, e timeout é a falha mais difícil de diagnosticar por não trazer identificador do outro lado.
6. **DEVE** registrar, por chamada, a contagem de tentativas e a latência total incluindo esperas e retentativas, além da latência por tentativa. Porque: lentidão aparente costuma ser limitação de taxa com retentativa ou paginação, não rede.
7. **DEVE** medir o tempo de espera por recurso local (pool, semáforo, fila interna) separado do tempo de chamada. Porque: sem isso a saturação local é atribuída à dependência.
8. **DEVE** registrar o identificador de requisição devolvido pela dependência nas chamadas que falham, e propagar o contexto de rastreamento quando a dependência aceita. Porque: permite abrir chamado com evidência e correlacionar logs dos dois lados (ver [propagação de contexto](./07-propagacao-de-contexto-e-correlacao-de-sinais.md)).
9. **DEVERIA** quando a dependência tem API estreita e genérica (uma única operação que serve para tudo), rotular por tipo de uso lógico no chamador. Porque: sem isso todas as operações aparecem como uma só e a métrica não diferencia leitura barata de consulta cara.
10. **DEVERIA** ter uma sonda sintética independente para dependências críticas de terceiros, com chamada de baixo custo e perfil conhecido (ver [monitoramento sintético](./15-monitoramento-sintetico-e-de-caixa-preta.md)). Porque: em baixo tráfego o sinal passivo some e você descobre a falha pelo cliente.
11. **DEVERIA** para terceiros, combinar quatro fontes: métricas do chamador, sonda sintética, página de status do fornecedor lida por máquina quando existir e relatos de incidente. Porque: nenhuma sozinha cobre degradação parcial, regional ou de um recurso específico.
12. **EVITAR** rótulo de métrica com identificador de cliente, URL completa ou mensagem de erro livre. Porque: explode cardinalidade (ver [métricas e cardinalidade](./04-metricas-tipos-modelo-e-cardinalidade.md)); o detalhe vai para o log por unidade de trabalho.

**Armazenamentos vistos pelo cliente.** O diagnóstico interno do banco pertence a outro tópico ([operação e saúde do banco](../banco-de-dados/24-operacao-e-saude-do-banco.md)); aqui vale só o que o cliente mede.

13. **DEVE** tratar cada armazenamento como dependência: latência, erros e tentativas por operação lógica (leitura por chave, consulta, escrita), mais ocupação e espera do pool de conexões. Porque: é a visão que explica a lentidão da aplicação, mesmo quando o banco está saudável por dentro.
14. **DEVERIA** segmentar a latência pelo tamanho da operação (linhas ou bytes) quando o custo depende dele. Porque: uma consulta que passou a devolver 100 vezes mais linhas parece "armazenamento lento" sem a segmentação.

**Filas e streams**

15. **DEVE** gravar o instante de enfileiramento em toda mensagem (de preferência o carimbo que o broker já provê) e calcular, no consumidor, a idade de cada mensagem ao ser retirada. Com carimbo do produtor, truncar idade negativa em zero contando a ocorrência, e não definir limite menor que o erro de sincronização esperado entre relógios. Porque: é a única forma de ter latência fim a fim do trecho assíncrono por mensagem, e ela subtrai relógios de máquinas diferentes.
16. **DEVE** expor **idade do item mais antigo** como sinal primário de cada fila, medida **fora do consumidor** (métrica do broker ou observador que espia a cabeça da fila), com alerta sobre ela e sobre a ausência da série. A idade na retirada (regra 15) é SLI, não alarme de travamento. Porque: tem a unidade da promessa de negócio e sobe mesmo quando o consumidor travou sem gerar erro; medida pelo consumidor, ela some ou congela junto com ele.
17. **DEVE** expor, por fila e por consumidor: taxa de entrada, taxa de saída, itens em voo (retirados e ainda não confirmados), profundidade e taxa de reentrega. Porque: a relação entrada/saída diz se o atraso está crescendo, estável ou se recuperando; itens em voo crescente indicam consumidor que retira e não confirma.
18. **DEVE** alertar sobre qualquer item entrando na fila de mensagens mortas, para filas onde isso indica defeito, e expor a idade do mais antigo na própria fila de mortas. Porque: mensagem morta é falha de processamento parada; sozinha ela chega tarde, por isso não substitui o alerta de idade (mecanismo em [mensageria](../mensageria-e-processamento-assincrono/)).
19. **DEVE** medir a idade na primeira tentativa separadamente da idade total. Porque: a primeira tentativa é estável e acusa problema sistêmico cedo; a idade total é inflada por retentativas legítimas.
20. **DEVE** comparar duração de processamento com o tempo de ocultação ou lease da mensagem, e alertar quando a duração p99 se aproxima dele. Porque: passar do limite faz a mesma mensagem ser processada em paralelo.
21. **DEVERIA** em streams, usar atraso em tempo para alertar e atraso em posições para dimensionar e tendência. Porque: posições dependem da vazão e geram falsos alarmes em grupos grandes e silêncio em grupos pequenos.
22. **DEVERIA** segmentar por carga de trabalho ou por locatário quando fontes diferentes compartilham a fila, mantendo cardinalidade limitada (top N e "demais"). Porque: um cliente barulhento esconde atraso dos outros na média.
23. **DEVERIA** separar backlog **esperado** (destinatário offline, entrega agendada para o futuro) do **sistêmico**, excluindo o primeiro do alerta, por classe ou por campo de agendamento. Porque: sem isso o alerta de idade vira ruído e é silenciado.
24. **DEVERIA** monitorar a taxa de polls vazios (ou ociosidade do consumidor). Porque: ociosidade alta mostra folga; quase nenhuma ociosidade mostra que não há margem para rajada.
25. **EVITAR** alertar só em profundidade absoluta ou só em dead letter. Porque: profundidade não tem referência estável e dead letter é indicador atrasado.

**Jobs agendados e em lote**

26. **DEVE** exportar, por job, o **instante do último sucesso** como carimbo de tempo absoluto (não "segundos desde"), e alertar quando `agora − último_sucesso > intervalo_esperado + tolerância`, percorrendo a lista de jobs esperados (inventário), com o instante de criação do job no lugar da série que não existe. Porque: detecta lançamento perdido, travamento e falha repetida com uma única regra; iterar só sobre as séries existentes deixa passar o job que nunca rodou.
27. **DEVE** exportar também o instante da última conclusão (sucesso ou falha), duração da última execução, número de execuções por resultado e total de registros processados. Porque: separa "não rodou" de "rodou e falhou" e permite ver tendência de duração e volume.
28. **DEVE** gerar o sinal de batimento no fim do job, depois de o efeito persistir, e **somente** em sucesso real. Porque: batimento no início ou em falha cria falso verde.
29. **DEVE** avaliar o valor entregue, não só a saída do processo: registros lidos, gravados, rejeitados e descartados, e checagem de plausibilidade (volume dentro de faixa histórica; zero registros é suspeito). Porque: job que sai com código zero processando 0 linhas é a falha silenciosa mais comum.
30. **DEVE** identificar cada execução por job e instante agendado (não só instante real). Porque: permite detectar duplicata e lacuna ao comparar o esperado com o ocorrido, e sustenta idempotência.
31. **DEVE** alertar sobre execução em curso por mais tempo que um limite de duração (p99 histórico com folga), além do alerta de ausência de sucesso. Porque: job travado não termina nem falha; o alerta de ausência só dispara após o intervalo inteiro.
32. **DEVERIA** detectar também lançamento duplicado (duas execuções com o mesmo instante agendado ou execuções sobrepostas de um job que não pode sobrepor). Porque: duplicata é pior que perda para efeitos não idempotentes.
33. **DEVERIA** monitorar o que o job produz (efeito) quando o agendador for de terceiros ou compartilhado (arquivo do dia existe, tabela tem linhas de hoje). Porque: o dono do job é quem deve verificar os efeitos, não confiar só no agendador.
34. **DEVERIA** permitir sinal explícito de falha imediata além do batimento por ausência. Porque: falha conhecida alerta na hora, sem esperar a janela de tolerância.
35. **DEVERIA** reportar progresso de jobs longos em intervalos (fração concluída, itens por segundo, pedaços pendentes) e enviar telemetria durante a execução, não só no fim. Porque: execução periódica que falha no meio não deixa estatística alguma; progresso permite detectar pedaço pendurado e estimar conclusão.
36. **DEVERIA** definir uma **conclusão esperada** (prazo de negócio) por job e alertar quando a projeção a ultrapassa, usando progresso e taxa. Porque: o dano está no prazo estourado, e a projeção avisa antes.
37. **EVITAR** agendar jobs com intervalo menor que o p99 da duração e mais frequentes que cerca de 15 minutos sem avaliar torná-los processo contínuo. Porque: empilhamento e custo de inicialização; um consumidor permanente com telemetria contínua é mais observável.
38. **EVITAR** que o único registro de que o job falhou seja o log do próprio job. Porque: se o agendador não iniciou o processo, não existe log.

**Workflows de longa duração**

39. **DEVE** expor, por tipo de workflow e etapa: instâncias ativas, taxa de entrada e de conclusão, e idade da instância mais antiga na etapa atual. Porque: o estado é externo ao processo; instância presa só aparece como idade.
40. **DEVE** emitir entradas periódicas de progresso, com identificador de correlação estável do início ao fim. Porque: permite localizar onde cada instância parou sem reconstruir de logs dispersos.
41. **DEVERIA** expor a razão de conclusão (sucesso, falha, compensação, expirou) e a contagem de instâncias em espera humana ou externa, com limite de espera esperado. Porque: espera legítima e travamento ficam indistinguíveis sem limite declarado.

**Pools, limites e saturação**

42. **DEVE** expor, para cada pool e limite: capacidade, em uso, espera para obter e rejeições. Porque: saturação local é causa comum de falha atribuída erroneamente à dependência.
43. **DEVE** expor consumo de cotas de terceiros contra o limite contratado, com alerta em fração do limite (por exemplo 80%) e contagem de respostas de limitação. Porque: estouro de cota vira erro 100% de uma vez, e prevenir custa menos que reagir.
44. **DEVERIA** acompanhar tempo de espera em todo recurso que enfileira, mesmo sem limite rígido. Porque: espera em fila é o primeiro sinal de saturação.

**Mapa de dependências**

45. **DEVE** manter o mapa de dependências com tipo (dura, suave, opcional), dono, expectativa de disponibilidade e latência, comportamento degradado e runbook. Porque: sem ele não se decide quem acorda, que degradação aplicar e o que priorizar na recuperação.
46. **DEVERIA** derivar o mapa também de rastros reais (quem chama quem) e comparar com o declarado. Porque: dependências implícitas e esquecidas só aparecem em incidente.
47. **DEVERIA** calcular a disponibilidade teórica máxima do serviço a partir das dependências duras (produto das disponibilidades, em série) e compará-la com o SLO. Porque: um SLO acima do que as dependências permitem é promessa que não se cumpre sem contingência.
48. **EVITAR** alertar que acorda alguém por dependência opcional ou suave que degrada com contingência funcionando. Porque: alerta sem ação urgente corrói a confiança nos alertas (ver [princípios de alertas](./13-principios-de-alertas.md)).

**SLIs para trabalho assíncrono e em lote** (detalhes de SLI em [SLI](./11-indicadores-de-nivel-de-servico.md))

49. **DEVE** definir SLIs na linguagem do que o consumidor do resultado vive: **frescor**, **conclusão no prazo**, **completude** e **correção**, e medi-los de ponta a ponta. Porque: vazão e profundidade são do sistema; o consumidor sente atraso, ausência e erro.
50. **DEVERIA** escolher a forma de cada SLI conforme a tabela de Decisões. Porque: cada tipo de trabalho tem a promessa expressa de um jeito.
51. **DEVERIA** validar correção com dados de referência (entradas conhecidas, resultado esperado) passando pelo caminho de produção, e completude com auditoria que compara contagem publicada com entregue. Porque: correção é difícil de medir sem saída certa predefinida, e sem auditoria a perda silenciosa só aparece pelo cliente.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Fila onde atraso tem consequência de negócio | SLI: fração de mensagens processadas em até T desde o enfileiramento; sinal primário: idade do mais antigo | Idade do mais antigo com limite frouxo e profundidade para dimensionar |
| Stream particionado com consumidores | Alertar em atraso em tempo; mostrar atraso em posições para tendência e dimensionamento | Idade do mais antigo no destino final, se o broker não expõe tempo |
| Consumidor processa em lote com rajadas | Alertar em idade ou atraso em tempo com janela maior que o ciclo; ignorar oscilação de posições | Alerta de média móvel |
| Job periódico com prazo de negócio | Alertar em ausência de sucesso e em projeção de estouro de prazo | Só ausência de sucesso com tolerância de um ciclo |
| Job frequente (a cada poucos minutos) | Considerar processo contínuo com atraso em tempo como sinal | Mantê-lo periódico com batimento e tolerância de ciclos consecutivos perdidos |
| Job com efeito não idempotente | Garantir identidade por instante agendado e alerta de duplicata; favorecer perder a duplicar | Retentativa automática segura |
| Terceiro que não expõe telemetria | Métricas do chamador por operação + sonda sintética + página de status | Só métricas do chamador |
| Dependência dura crítica | Alerta que aciona plantão em sintoma (erro ou latência do chamador acima do SLO da dependência) | Ticket ou painel |
| Dependência opcional ou suave | Painel e ticket, sem acordar | Tratar como dura se a contingência não for testada |
| Falha de chamada sem causa clara | Consultar classificação: erro do chamador, recurso local, rede, servidor, limitação | Abrir chamado ao dono com identificador de requisição e rastro |
| Pool saturando com dependência lenta | Atribuir à dependência e aplicar limite, corte ou degradação (ver [resiliência](../resiliencia-e-tolerancia-a-falhas/)) | Dimensionar o pool apenas se a dependência estiver saudável |
| Baixo volume (poucos eventos) | Preferir alerta de ausência e SLI por janela longa; sonda sintética | Taxa de erro em janelas curtas gera ruído |
| Trabalho com dois perfis (urgente e em massa) | Filas, SLIs e alertas separados por classe | Rotular por classe com cardinalidade limitada |

> Nota (posição minoritária): parte dos praticantes alerta fortemente em profundidade absoluta da fila por ser simples de obter. A posição dominante (fontes de operação em larga escala) é que idade e atraso em tempo medem o dano, e profundidade fica para dimensionamento e tendência; profundidade serve de alerta apenas em filas com vazão estável e limite empírico.

> Nota (posição minoritária): alguns defendem lançar mais de uma vez como política padrão para jobs críticos. A fonte de referência sobre agendamento prefere perder um lançamento a duplicá-lo quando o efeito não é reversível; a decisão correta depende da idempotência do job e do custo de perder uma execução.

## Checklist

**Ao planejar**

- [ ] Mapa de dependências feito, com tipo (dura, suave, opcional), dono, expectativa e comportamento degradado.
- [ ] Camada comum de cliente instrumentada: contagem, erro classificado e latência (sucesso separado de erro) por dependência e operação.
- [ ] Carimbo de enfileiramento em toda mensagem; idade na retirada medida.
- [ ] Cada fila tem: idade do mais antigo, entrada, saída, em voo, reentregas, mortas.
- [ ] Cada job tem: instante do último sucesso, duração, registros processados, contagem por resultado, identidade por instante agendado.
- [ ] Alerta de ausência de sucesso com tolerância definida a partir da duração histórica.
- [ ] Alerta de execução acima do tempo máximo e de projeção de estouro de prazo.
- [ ] SLIs de frescor, conclusão no prazo, completude e correção escolhidos e medidos de ponta a ponta.
- [ ] Pools e cotas de terceiros com capacidade, uso, espera e rejeição expostos.
- [ ] Sonda sintética para dependências críticas de terceiros.
- [ ] Runbook por alerta (ver [runbooks](./19-runbooks-e-automacao-operacional.md)): o que verificar primeiro, como saber se é dependência, o que degradar.

**Ao revisar**

- [ ] Algum job pode falhar sem que nenhum alerta dispare? Simular: desligar o agendador, apagar a definição, travar o processo, devolver zero registros.
- [ ] O batimento é emitido só após o efeito persistir, e só em sucesso?
- [ ] A idade do mais antigo é alertada e comparada com a promessa de negócio?
- [ ] O alerta distingue backlog esperado de sistêmico?
- [ ] Toda falha de dependência cai em uma categoria clara, e há um contador por causa?
- [ ] Timeouts distinguem espera de conexão, de resposta e de pool?
- [ ] Rótulos têm cardinalidade limitada (sem identificador de cliente nem mensagem livre)?
- [ ] O SLO do serviço é compatível com a disponibilidade das dependências duras?
- [ ] Os alertas de dependência opcional estão fora do plantão?
- [ ] Os alertas foram testados com série sintética ou falha injetada, especialmente em baixo volume?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Job falhou por dias e ninguém soube; só o cliente reclamou | Alerta de ausência de sucesso sobre o instante do último sucesso; batimento ao final |
| Alerta de job só no log de erro do próprio job | Monitor externo ao job: agendador ou processo inexistente não gera log |
| Job retorna sucesso com zero registros processados | Checagem de plausibilidade de volume e de registros lidos versus gravados |
| Batimento enviado no início do job ou mesmo em falha | Enviar só ao fim, depois do efeito, e só em sucesso; sinal separado de falha |
| Fila alertada só por profundidade fixa | Alerta por idade do mais antigo; profundidade só para dimensionamento |
| Atraso de consumidor em posições com limiar único para todos os grupos | Atraso em tempo para alertar; posições para tendência |
| Dead letter como único alarme | Alerta de idade e de taxa de saída antes de chegar às mortas; dead letter como alerta adicional |
| Média de latência da dependência | Percentis, sucesso separado de erro, por operação |
| Status do fornecedor verde tratado como prova de saúde | Medir do chamador e com sonda sintética |
| Falha atribuída à dependência quando o pool local esgotou | Medir espera por recurso local separada da latência de chamada |
| Retentativas escondem lentidão: latência por tentativa boa, latência total ruim | Registrar tentativas e latência total incluindo esperas |
| Mesma métrica para trabalho urgente e em massa | Separar por classe com cardinalidade limitada |
| Fila compartilhada e atraso medido na média | Segmentar por carga de trabalho ou locatário (top N) |
| Mensagem processada em duplicidade em paralelo | Alertar quando duração se aproxima do tempo de ocultação; ajustar lease ou renovar |
| Intervalo do job menor que a duração; execuções empilhadas | Alerta de execução sobreposta; aumentar intervalo ou virar processo contínuo |
| Pipelines compartilham recurso com picos periódicos inexplicados | Plotar uso do recurso compartilhado por pipeline para achar carga em moiré; deslocar horários |
| Dependências desconhecidas descobertas só em incidente | Mapa declarado comparado ao derivado de rastros |
| Só se mede o que o job reporta ao terminar, e ele trava no meio | Telemetria de progresso durante a execução e alerta de tempo máximo |
| Alerta de dependência opcional acordando o plantão | Rebaixar para ticket e painel |
| Rótulo com identificador de cliente, URL ou erro livre | Rótulos de baixa cardinalidade; detalhe no log por unidade de trabalho |

## Exemplo agnóstico

Métricas e regras (pseudocódigo neutro; nomes ilustrativos).

```
# Dependência, medida no chamador
dep.calls_total{dep, op, result}              # result: ok | caller_error | throttled | server_error
                                              #         | timeout_response | timeout_pool | conn_failed
dep.attempts_total{dep, op}                   # tentativas, incluindo retentativas
dep.latency_seconds{dep, op, outcome}         # histograma; outcome: ok | error (separados)
dep.pool_wait_seconds{dep}                    # espera por recurso local, separada da chamada
dep.pool_in_use{dep}, dep.pool_capacity{dep}

# Log estruturado por unidade de trabalho (uma entrada por requisição, mensagem ou execução)
{ unit_id, trace_id, job, scheduled_for,
  deps: [ { dep, op, attempts, latency_ms, result, remote_request_id } ],
  records_read, records_written, records_rejected, duration_ms, outcome }

# Fila
queue.oldest_age_seconds{queue}               # idade do item mais antigo, medida no broker ou por observador
                                              # independente; fila vazia exporta 0, nunca série ausente
queue.first_attempt_age_seconds{queue}        # histograma, só na primeira entrega
queue.enqueued_total{queue}, queue.completed_total{queue}
queue.in_flight{queue}, queue.redelivered_total{queue}
queue.dead_letter_oldest_age_seconds{queue}

# Job
job.last_success_timestamp{job}               # carimbo absoluto
job.last_completion_timestamp{job}            # sucesso ou falha
job.run_duration_seconds{job}
job.records_processed_total{job}
job.last_run_records{job}                     # medidor: registros da última execução
job.runs_total{job, result}
job.running_since_timestamp{job}              # 0 se não está executando

# Alertas: iteram sobre catálogos declarados (jobs, filas, dependências), não sobre as séries que existem
ALERT job_missed, para cada job em catalogo_de_jobs:
  last = job.last_success_timestamp{job} se existir, senão catalogo[job].criado_em
  now() - last > expected_interval(job) + grace(job)
  # nunca rodou: dispara após o primeiro prazo; intermediário reiniciou e perdeu o valor: dispara (falha fechada)

ALERT job_stuck:
  job.running_since_timestamp{job} > 0
  AND now() - job.running_since_timestamp{job} > max_duration(job)   # p99 histórico + folga

ALERT job_implausible:
  job.last_run_records{job} < lower_bound(job)                       # zero é suspeito
  OR (ausente(job.last_run_records{job}) AND job.last_success_timestamp{job} existe)   # sucesso sem contagem

ALERT queue_late:
  queue.oldest_age_seconds{queue} > promised_latency(queue)          # sustentado por janela curta

ALERT queue_metric_absent, para cada fila em catalogo_de_filas (inclusive as de mortas):
  ausente(queue.oldest_age_seconds{queue}, 5m)                       # sem ela, os alertas de fila calam

ALERT queue_not_draining:
  rate(queue.enqueued_total) > rate(queue.completed_total)
  AND queue.oldest_age_seconds rising for window

ALERT dead_letter_nonempty:
  queue.dead_letter_oldest_age_seconds{queue} > 0                    # só filas onde isso significa defeito

ALERT dependency_failing (dependência dura):
  se chamadas(dep, janela) >= MIN_CHAMADAS:
    rate(dep.calls_total{result in (server_error, timeout_response, conn_failed)})
      / rate(dep.calls_total) > budget(dep)
  senão (pouco tráfego, nenhum ou série ausente: razão ruidosa ou 0/0):
    sonda(dep) falhou em N execuções seguidas OU ausente(sonda(dep))  # regra 10
  # não inclui caller_error nem falha esperada de negócio

# SLI de frescor, de ponta a ponta
freshness_sli = proporção de itens com (instante_disponível_ao_consumidor - instante_do_evento) <= T
# SLI de conclusão no prazo
on_time_sli   = proporção de execuções agendadas concluídas com sucesso até o prazo de negócio
# Completude: auditoria periódica
completeness  = entregues / publicados com sucesso no mesmo período
```

Fluxo de diagnóstico de um alerta `queue_late`:

1. Entrada excede saída? Se sim, consumidor lento ou parado; se não, o atraso é herdado e está se recuperando.
2. Consumidor parado? Itens em voo e taxa de saída zero indicam travamento; reentregas altas indicam mensagem envenenada.
3. Consumidor lento? Comparar latência por dependência: dependência lenta aumenta a concorrência necessária e esgota o pool local.
4. Só uma carga de trabalho ou locatário? Segmentação por top N mostra a origem; aplicar limite por origem.
5. Atraso em mensagens agendadas ou destinatário offline? É backlog esperado; ajustar o alerta, não o consumidor.

## Referências

**Livros**

- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy (orgs.), *Site Reliability Engineering*, cap. 24 "Distributed Periodic Scheduling with Cron" — https://sre.google/sre-book/distributed-periodic-scheduling/ — embasa: lançamento perdido versus duplicado, idempotência, identificação de execução por instante agendado, monitoramento de lançamento e conclusão pelo dono do job.
- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy (orgs.), *Site Reliability Engineering*, cap. 25 "Data Processing Pipelines" — https://sre.google/sre-book/data-processing-pipelines/ — embasa: modos de falha de pipelines periódicos (pedaço pendurado, estouro de prazo, manada, moiré, intervalo curto demais) e necessidade de telemetria em tempo real.
- Betsy Beyer, Niall Richard Murphy, David K. Rensin, Kent Kawahara, Stephen Thorne (orgs.), *The Site Reliability Workbook*, cap. 13 "Data Processing Pipelines" — https://sre.google/workbook/data-processing/ — embasa: SLIs de frescor, completude e correção, medição de ponta a ponta, dados de referência, painéis por etapa.
- Betsy Beyer, Niall Richard Murphy, David K. Rensin, Kent Kawahara, Stephen Thorne (orgs.), *The Site Reliability Workbook*, cap. 4 "Monitoring" — https://sre.google/workbook/monitoring/ — embasa: métricas por dependência (tamanho, latência, código de resposta), instrumentação única da biblioteca de cliente, saturação de recursos incluindo espera em fila, validação de alertas em baixo tráfego.
- Michael Nygard, *Release It!* (não aberto: citado por conhecimento consolidado), caps. de estabilidade (padrões de integração, bulkheads, timeouts) — embasa: pool saturado e dependência lenta como causa de falha em cascata; confirmada pelas fontes abertas acima.
- Laine Campbell, Charity Majors, *Database Reliability Engineering* (não aberto: citado por conhecimento consolidado), cap. de monitoramento — embasa: visão do cliente sobre armazenamentos; confirmada por https://sre.google/workbook/monitoring/.

**Artigos/papers**

- David Yanacek, "Avoiding insurmountable queue backlogs", Amazon Builders' Library — https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs — embasa: idade da mensagem, idade na primeira tentativa, itens em voo, polls vazios, alerta em dead letter, entrada versus processamento, tempo de ocultação, causas de backlog, segmentação por carga de trabalho.
- David Yanacek, "Instrumenting distributed systems for operational visibility", Amazon Builders' Library — https://builder.aws.com/content/3EuxPBdIiiUhB5IK47p3O3fxhy7/instrumenting-distributed-systems-for-operational-visibility — embasa: medição por dependência do lado do chamador, latência de sucesso separada de erro, variantes de timeout, categorização de erros, identificador de requisição remota, uma entrada de log por unidade de trabalho, trabalho em lote e assíncrono.

**Blogs**

- WarpStream, "The Kafka metric you're not using: stop counting messages, start measuring time" — https://dev.to/warpstream/the-kafka-metric-youre-not-using-stop-counting-messages-start-measuring-time-2e57 — embasa: limites do atraso em posições, definição de atraso em tempo, comportamento com sistema ocioso e consumidor parado, ressalvas de precisão.

**Sites/guias de referência**

- Prometheus, "Instrumentation" (práticas) — https://prometheus.io/docs/practices/instrumentation/ — embasa: instante do último sucesso como carimbo absoluto, duração e registros por job, métricas por estágio de processamento offline, item de batimento que atravessa o pipeline, falhas e chamadas a sistemas externos com total de tentativas, métricas de threadpool e espera em fila.
- OpenTelemetry, "Semantic conventions for messaging metrics" — https://opentelemetry.io/docs/specs/semconv/messaging/messaging-metrics/ — embasa: métricas padronizadas de mensagens enviadas, consumidas, duração de operação do cliente e duração de processamento; observação de que não define métrica de atraso de consumidor, o que reforça derivar idade e atraso do carimbo de enfileiramento.
