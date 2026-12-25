---
assunto: dominios-especializados
topico: sistemas-de-tempo-real
resumo: "Projeto de sistemas cuja correção depende do instante do resultado: classificação de prazos, modelo de tarefas, WCET, escalonamento e prova de escalonabilidade, inversão de prioridade, fontes de jitter, criticidade mista, sobrecarga e medição de latência sem omissão coordenada."
quando_ler: "ao receber um requisito com prazo (ex.: responder em até X ms sempre), ao escolher escalonamento ou núcleo, ao eliminar jitter no caminho crítico de um serviço ou ao decidir que evidência prova que os prazos são cumpridos"
relacionados: [dominios-especializados/01-fundamentos-e-criterio-de-entrada, dominios-especializados/03-embarcados-e-iot, dominios-especializados/04-jogos-e-simulacao, escalabilidade-e-performance, concorrencia-e-estado, sistemas-distribuidos-e-consistencia, resiliencia-e-tolerancia-a-falhas, observabilidade-e-operacao, tempo-dinheiro-e-identificadores]
---
# Sistemas de tempo real

Siga este tópico depois de confirmar, em [01-fundamentos-e-criterio-de-entrada](./01-fundamentos-e-criterio-de-entrada.md), que o domínio exige técnicas especializadas. Restrições de memória, energia e firmware ficam em [03-embarcados-e-iot](./03-embarcados-e-iot.md). Orçamento de quadro e laço de jogo ficam em [04-jogos-e-simulacao](./04-jogos-e-simulacao.md).

## Conceitos

**Tempo real não é velocidade.** É previsibilidade: a correção do resultado depende do valor e do instante em que é produzido. Um sistema rápido na média e imprevisível na cauda falha o requisito. O objetivo de projeto é limitar o pior caso, não otimizar o caso médio.

**Classificação do requisito temporal.** A classe é definida pela consequência de perder o prazo, não pela magnitude do prazo.

| Classe | Consequência de perder o prazo | Valor do resultado atrasado | Evidência exigida |
|---|---|---|---|
| Rígido | Falha catastrófica (dano físico, perda de vida, perda irrecuperável) | Negativo ou nulo | Prova analítica: WCET limitado + teste de escalonabilidade + margem; testes complementam, não substituem |
| Firme | Resultado atrasado é inútil, mas não catastrófico; perdas isoladas toleráveis | Zero | Análise ou medição com taxa máxima de perda aceita (ex.: no máximo 1 perda em N ativações) |
| Brando | Qualidade degrada progressivamente com o atraso | Decresce com o atraso (função de utilidade) | Distribuição de latência medida corretamente (percentis altos, máximo observado, estresse) |

**Termos.** Tarefa: unidade de trabalho recorrente. Ativação (job): uma execução da tarefa. Período T: intervalo entre ativações de tarefa periódica. Prazo relativo D: tempo máximo, contado da ativação, para concluir. Tempo de execução no pior caso C (WCET): limite superior do tempo de CPU de uma ativação. Tempo de resposta R: da ativação à conclusão (inclui preempção e bloqueio). Jitter: variação do instante de início, de conclusão ou da latência entre ativações. Folga: D menos R. Utilização U = soma de Ci/Ti.

**Modelo de tarefas.**

- Periódica: ativa a cada T, com D (frequentemente D = T; prazo restrito é D < T).
- Esporádica: ativação por evento com intervalo mínimo entre chegadas. É analisável como periódica com T igual ao intervalo mínimo.
- Aperiódica: ativação sem limite de taxa. Não permite garantia rígida; exige servidor com orçamento (ver abaixo) ou política de descarte.

**Tempo de execução no pior caso.** Três famílias de método:

1. Análise estática: combina estrutura do código (laços com limites, caminhos) com modelo de timing do hardware. Dá limite seguro, porém pessimista; difícil em hardware com caches, predição e vários núcleos; em geral é equivalente ao problema da parada, só viável em código bem estruturado (laços limitados, sem recursão ilimitada).
2. Baseada em medição: mede trechos ou ponta a ponta no hardware real. Realista, mas só prova o que foi exercitado; não garante ter atingido o pior caminho nem o pior estado de cache.
3. Híbrida: mede blocos básicos e combina com análise estrutural.
Sem análise estática viável, o valor é uma estimativa, não um limite: aplique margem (prática comum é na ordem de 20%, com pouca justificativa teórica além da experiência) e trate a tarefa como brando ou firme, nunca como rígida comprovada.

**Escalonamento.** Decide qual tarefa pronta executa.

- Prioridade fixa: cada tarefa tem prioridade estática. Monotônico por taxa (RM): menor período, maior prioridade; ótimo entre prioridades fixas quando D = T. Monotônico por prazo (DM): menor prazo, maior prioridade; ótimo quando D ≤ T.
- Prioridade dinâmica por prazo (EDF): executa a tarefa de prazo absoluto mais próximo. Ótimo em monoprocessador preemptivo: se algum algoritmo escalona, EDF escalona.
- Executivo cíclico: tabela fixa de execução calculada offline, repetida em um ciclo principal dividido em quadros menores. Sem preempção entre quadros, sem inversão, máxima previsibilidade; rígido a mudanças.

**Análise de escalonabilidade (monoprocessador, preemptivo, tarefas independentes, custo de troca de contexto desprezível ou incluído em C).**

- RM, D = T, teste suficiente de utilização: U ≤ n(2^(1/n) − 1). Para n = 2, cerca de 0,828; tende a ln 2 ≈ 0,693 quando n cresce. Passar garante; falhar não prova inviabilidade.
- Teste hiperbólico (suficiente, menos pessimista): produto de (Ui + 1) ≤ 2.
- Teste exato para prioridade fixa, análise de tempo de resposta: para a tarefa i, itere R(i)(k+1) = Ci + Bi + soma sobre tarefas j de prioridade maior de teto(R(i)(k) / Tj) · Cj, começando em R(i)(0) = Ci. Converge ao menor ponto fixo, e a tarefa cumpre o prazo se R ≤ D. Bi é o bloqueio máximo por recursos compartilhados. Aceita D ≤ T e é a ferramenta padrão.
- EDF, D = T: escalonável se, e somente se, U ≤ 1. Com D < T, o teste de utilização não vale (conjuntos com U próximo de 1 podem falhar); use análise de demanda de processador (demanda acumulada em qualquer intervalo ≤ comprimento do intervalo).
- Multiprocessador: os resultados monoprocessador não se transferem. Prefira particionar tarefas por núcleo e analisar cada núcleo como monoprocessador. Escalonamento global tem anomalias e análise mais pessimista.

**Compartilhamento de recursos e inversão de prioridade.** Inversão: tarefa de alta prioridade bloqueia em recurso (trava) mantido por tarefa de baixa prioridade; se uma tarefa de prioridade intermediária preempta a de baixa, o bloqueio da alta se torna ilimitado, porque o tempo depende de trabalho não relacionado. Caso real: numa sonda espacial, tarefa de baixa prioridade segurava uma trava de comunicação, tarefas intermediárias a preemptavam, a tarefa de alta prioridade não concluiu seu ciclo, o vigilante de prazo detectou e o computador reiniciou repetidamente; a correção foi ligar herança de prioridade na trava. O reinício já tinha sido visto em teste antes do pouso, não se repetiu e ficou com prioridade baixa; o teste também só cobria a taxa de dados do melhor caso prevista. Lição: reinício sem explicação em teste com prazo é defeito aberto, não ruído.

- Herança de prioridade: o detentor da trava assume a maior prioridade entre os bloqueados nela e a devolve ao liberar. Limita a inversão, mas permite bloqueio encadeado (uma tarefa pode bloquear uma vez por trava) e não evita deadlock.
- Teto de prioridade (original): cada trava tem teto igual à maior prioridade de quem pode usá-la; uma tarefa só entra em seção crítica se sua prioridade superar o teto de todas as travas em uso por outras. Garante no máximo um bloqueio, por no máximo uma seção crítica, e evita deadlock por travas.
- Teto imediato (emulação do teto): ao adquirir, a tarefa sobe imediatamente ao teto da trava. Mais simples de implementar, mesmas garantias de limite de bloqueio.
- O termo Bi depende do protocolo. Com teto (original ou imediato), Bi = duração da **maior** seção crítica de tarefa de menor prioridade cuja trava tem teto maior ou igual à prioridade de i. Com herança simples, Bi = **soma** de até min(n, m) seções críticas: n é o número de tarefas de menor prioridade que podem bloquear i e m, o de travas que podem bloqueá-la; conte a maior seção de cada trava. Usar o máximo com herança aprova conjunto que perde prazo.
- Seções críticas curtas e conhecidas são requisito de projeto nos dois casos.

**Fontes de não determinismo.**

- Software: alocação dinâmica de memória (tempo variável, fragmentação); coleta de memória automática (pausas); paginação e falhas de página; chamadas bloqueantes ou de E/S em caminho crítico; laços sem limite; travas sem protocolo de prioridade.
- Hardware: caches e predição de desvio (tempo dependente do histórico); TLB; contenção de barramento e memória; interferência entre núcleos que compartilham cache e memória; interrupções de dispositivos; interrupções de gerenciamento do sistema invisíveis ao software; gerência de energia (troca de frequência, estados de repouso com latência de saída); virtualização (roubo de tempo pelo hipervisor).
- Núcleo: seções do núcleo sem preempção; tratadores de interrupção longos executando acima de qualquer tarefa; temporizadores de baixa resolução; trabalhos em segundo plano do sistema operacional.

**Núcleo de tempo real versus propósito geral.** Um núcleo de tempo real impõe escalonamento por prioridade com preempção determinística, latência de interrupção e de troca de contexto limitadas e documentadas, e protocolos de prioridade nas primitivas de trava. Um núcleo de propósito geral otimiza vazão e justiça. A via intermediária é um núcleo de propósito geral com preempção total do próprio núcleo: tratadores de interrupção viram threads escalonáveis, travas viram travas com herança de prioridade e a maior parte do núcleo passa a ser preemptível, o que reduz a latência máxima a ordem de dezenas a poucas centenas de microssegundos com ajuste e hardware adequados. Isso basta para tempo real brando e muitos requisitos firmes; para rígido com certificação, use núcleo de tempo real com evidência de limites ou partição de hardware.

**Disparado por tempo (TT) versus disparado por evento (ET).** Em TT, toda ação (execução, envio de mensagem) ocorre em instantes predefinidos de um cronograma global; em ET, ações respondem a interrupções e mensagens que chegam a qualquer momento. TT é mais previsível, testável (comportamento reprodutível, sem dependência de ordem de chegada) e composável, com custo de latência de reação (espera pelo próximo instante) e de uso de recursos (reserva para o pior caso). ET reage mais rápido a eventos raros, usa melhor a CPU em carga variável, mas exige análise de rajadas e de interferência. TT depende de relógios sincronizados em sistemas distribuídos.

**Criticidade mista.** Tarefas de criticidades diferentes compartilham o hardware (economia de peso, custo, espaço). Cada tarefa pode ter WCETs em níveis de garantia: o valor usado na certificação do nível alto é maior e mais conservador que o usado no nível baixo. O sistema opera em modo normal; se uma tarefa excede o WCET otimista, muda para modo de alta criticidade e descarta ou degrada tarefas de baixa criticidade para preservar as de alta. O requisito de base é isolamento temporal: o excesso de uma tarefa não pode consumir tempo de outra de criticidade maior. O mecanismo é a reserva de orçamento de execução por tarefa ou por partição, com imposição pelo escalonador (ao esgotar o orçamento, a tarefa é suspensa até a reposição).

**Tempo real brando no caminho crítico de serviços.** Mesmo sem prova formal, serviços sensíveis a cauda adotam técnicas de tempo real: pré-alocar tudo na inicialização; estruturas de dados sem espera e sem alocação no caminho quente; fixar threads em processadores dedicados e isolá-los do escalonador geral e de interrupções; espera ativa em vez de dormir quando a latência de acordar é inaceitável; evitar chamadas bloqueantes e de sistema no caminho crítico; controlar pausas do runtime (ajuste ou eliminação da coleta de memória, aquecimento antes do tráfego). Percentis e orçamento de latência de serviços em geral estão em [escalabilidade-e-performance](../escalabilidade-e-performance/); primitivas de concorrência em [concorrencia-e-estado](../concorrencia-e-estado/).

**Tempo real distribuído.** Prazo fim a fim = soma de latências de processamento em cada nó e de transmissão em cada enlace, mais esperas de fila. Exige: relógios sincronizados com erro limitado e conhecido (requisito, não opcional, para TT e para medir latência entre nós); rede com latência limitada (cronograma de transmissão por janelas de tempo, reserva de banda, prioridades com limite de interferência), não rede de melhor esforço; orçamento de prazo decomposto por trecho. Teoria de relógios lógicos e consistência: [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/).

**Sobrecarga.** Sobrecarga é quando a demanda excede a capacidade e nem todo prazo pode ser cumprido. Em prioridade fixa, a falha atinge as tarefas de menor prioridade, de modo previsível. Em EDF, a falha pode se espalhar (efeito dominó) e o conjunto que perde prazos é imprevisível. Política deve ser projetada: descarte por prazo vencido (não executar resultado inútil), importância/valor por tarefa, modos de operação com carga reduzida, e tarefa de vigilância de prazo que detecta perda e aciona o modo seguro.

**Evidência e medição.** Medição só vale se capturar a cauda real. Omissão coordenada: o gerador de carga espera a resposta antes de enviar a próxima requisição, então durante um travamento deixa de gerar as requisições que teriam sofrido o atraso, e a cauda aparece muito menor do que a real. Remédio: medir cada requisição a partir do instante em que deveria ter sido enviada (taxa de envio constante, malha aberta) ou corrigir o histograma com o intervalo esperado. Use histogramas de alta resolução, relate máximo e percentis altos, nunca média.

## Regras

1. **DEVE** classificar cada requisito temporal como rígido, firme ou brando e registrar prazo, período, taxa máxima de perda e ação em caso de perda. Porque: a classe determina o nível de prova, o custo e a política de sobrecarga.
2. **DEVE** tratar o tempo de resposta no pior caso, não a média, como a métrica de projeto de tarefa com prazo. Porque: um único atraso viola o requisito; médias ocultam o pior caso.
3. **DEVE** associar a cada tarefa com prazo um WCET com método declarado (análise, medição ou híbrido) e margem registrada. Porque: toda análise de escalonabilidade é tão válida quanto os valores de C que recebe.
4. **DEVE** provar escalonabilidade por análise (teste de utilização, tempo de resposta ou demanda) antes de implementar para requisito rígido, e incluir bloqueio por recursos, interrupções e custo de troca de contexto no cálculo. Porque: teste empírico não cobre o pior alinhamento de ativações.
5. **DEVE** usar protocolo de herança ou teto de prioridade em toda trava compartilhada entre tarefas de prioridades diferentes com prazo. Porque: sem protocolo, a inversão é ilimitada.
6. **DEVE** manter seções críticas curtas, com duração máxima conhecida e sem chamadas bloqueantes, E/S ou alocação dentro. Porque: a duração máxima entra no termo de bloqueio B da análise, somada por trava na herança e pelo máximo no teto.
7. **DEVE** pré-alocar memória na inicialização e bloquear páginas em memória física em tarefas de tempo real. Porque: alocação dinâmica e falhas de página têm tempo imprevisível.
8. **DEVE** isolar temporalmente tarefas de criticidades diferentes por orçamento de execução imposto pelo escalonador, partição de núcleos ou ambos. Porque: sem imposição, o excesso de uma tarefa viola o prazo de outra.
9. **DEVE** definir explicitamente o comportamento em sobrecarga (o que é descartado, degradado ou interrompido) e testá-lo. Porque: sem política, a falha surge onde a carga cai, não onde o projeto permite.
10. **DEVE** medir latência a partir do instante programado de envio (ou com correção de omissão coordenada) e reportar máximo e percentis altos. Porque: medir a partir do envio real esconde a cauda.
11. **DEVE** usar relógio monotônico de resolução suficiente para medir e escalonar; nunca relógio de calendário ajustável. Porque: saltos de relógio corrompem períodos e prazos. Ver [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).
12. **DEVE** sincronizar relógios com erro máximo conhecido em qualquer projeto de prazo fim a fim ou disparado por tempo. Porque: o erro de sincronização entra no orçamento de prazo.
13. **DEVERIA** usar prioridades monotônicas por prazo (ou por taxa) como atribuição padrão de prioridade fixa. Porque: são ótimas na sua classe e dão ordenação defensável.
14. **DEVERIA** preferir prioridade fixa a EDF quando a previsibilidade sob sobrecarga importar mais que utilização máxima. Porque: em prioridade fixa a falha fica confinada às tarefas de menor prioridade.
15. **DEVERIA** particionar tarefas por núcleo em multiprocessador de tempo real. Porque: a análise monoprocessador se aplica por núcleo e a interferência é menor.
16. **DEVERIA** desligar ou fixar gerência de energia e frequência no caminho crítico e medir interferência de memória e cache entre núcleos. Porque: transições de estado e contenção causam jitter não modelado.
17. **DEVERIA** manter atividades de tempo real e de propósito geral em conjuntos de processadores separados, com interrupções direcionadas para fora dos núcleos críticos. Porque: elimina preempção por trabalho sem prazo.
18. **DEVERIA** incluir uma tarefa de vigilância de prazo e métrica de perda de prazo na operação. Porque: detecta violação em produção e aciona o modo degradado.
19. **EVITAR** alocação dinâmica, E/S bloqueante, coleta de memória automática sem limite de pausa e travas sem protocolo de prioridade em tarefas com prazo rígido. Porque: são as fontes dominantes de pausa imprevisível.
20. **EVITAR** afirmar tempo real rígido com base só em testes ou em margens arbitrárias. Porque: testes não provam ausência de pior caso; sem limite analítico a classe é, na prática, brando ou firme.
21. **EVITAR** medir latência com gerador de carga de malha fechada que espera cada resposta. Porque: gera omissão coordenada e subestima a cauda.
22. **EVITAR** acoplar tarefas de prazo por chamadas síncronas encadeadas sem orçamento de tempo por trecho. Porque: bloqueio encadeado soma pior casos e esconde a origem da perda de prazo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Perda de prazo causa dano físico ou perda irrecuperável | Classe rígida: WCET por análise, prova de escalonabilidade, núcleo ou executivo com limites documentados, margem registrada | Passe a avaliar firme ou brando |
| Resultado atrasado não tem valor, perdas isoladas aceitas | Classe firme: defina taxa máxima de perda; descarte o resultado vencido | Se atraso ainda tem valor decrescente, brando |
| Qualidade degrada com o atraso | Classe brando: alvo de percentil alto e máximo medido sem omissão | Se não há alvo de cauda, não é requisito de tempo real |
| Conjunto de tarefas fixo, conhecido e pequeno, certificação exige previsibilidade máxima | Executivo cíclico ou disparado por tempo | Prioridade fixa preemptiva |
| Tarefas periódicas, D ≤ T, precisa de prova e comportamento previsível em sobrecarga | Prioridade fixa (DM/RM) + análise de tempo de resposta | Se a análise de tempo de resposta reprovar com U ≤ 1, tentar períodos harmônicos; depois, com controle de sobrecarga, EDF. Passar de ~69% não reprova: esse limite é só suficiente |
| Quer utilização até 100% em monoprocessador, D = T | EDF com teste U ≤ 1 e controle de admissão | Prioridade fixa com análise de tempo de resposta |
| Tarefas compartilham travas e têm prioridades distintas | Uma trava: herança ou teto. Mais de uma: teto (bloqueio único, sem deadlock); com herança, somar uma seção crítica por trava em Bi | Evite compartilhamento: copie dados, use fila de passagem de mensagem com tamanho limitado |
| Precisa de bloqueio único e ausência de deadlock por travas | Teto de prioridade (imediato, se simples de implantar) | Herança, com revisão de ordem de aquisição |
| Requisito brando ou firme, latência máxima na ordem de dezenas a centenas de µs | Núcleo de propósito geral com preempção total + isolamento de processador | Núcleo de tempo real dedicado |
| Requisito rígido com certificação ou latência de poucos µs garantidos | Núcleo de tempo real ou partição de hardware, com evidência de limites | Núcleo preemptivo ajustado, só se o requisito for brando |
| Tarefas de criticidades distintas no mesmo hardware | Orçamento de execução imposto + partição de núcleos; modo de alta criticidade que degrada as baixas | Hardware separado |
| Eventos raros que exigem reação rápida e carga variável | Disparado por evento com análise de rajada máxima | Se previsibilidade e testabilidade dominam, disparado por tempo |
| Prazo atravessa rede e vários nós | Rede de latência limitada + relógios sincronizados + prazo decomposto por trecho | Se a rede é melhor esforço, tratar como brando e medir fim a fim |
| WCET sem análise estática viável | Medição em hardware real sob pior carga + margem + classe no máximo firme | Se o requisito é rígido, mude a plataforma para uma analisável |
| Serviço comum com cauda de latência crítica | Técnicas de tempo real brando (pré-alocação, afinidade, sem alocação no caminho quente) | Se a cauda vem de fan-out, ver [escalabilidade-e-performance](../escalabilidade-e-performance/) |

> Nota (posição minoritária): parte da literatura e da prática industrial defende EDF por usar melhor a CPU e por ser ótimo; a posição dominante em sistemas críticos é prioridade fixa, por comportamento previsível em sobrecarga, menor sobrecarga de implementação e uso consagrado. Experimentos citados em fontes abertas mostram diferença de custo de implementação pequena em sistemas embarcados.

> Nota (posição minoritária): há quem trate a margem fixa de 20% sobre medições como suficiente. A fonte consultada registra que a prática tem pouca justificativa além da experiência; adote-a só como compensação, nunca como prova.

> Nota (posição minoritária): a relação entre criticidade e importância é debatida na literatura de criticidade mista; algumas propostas separam os dois conceitos. Este tópico usa criticidade no sentido de nível de garantia de tempo de execução.

## Checklist

**Ao planejar**

- [ ] Cada requisito temporal tem classe (rígido, firme, brando), prazo, período ou taxa máxima e ação em caso de perda.
- [ ] Tarefas listadas com tipo (periódica, esporádica, aperiódica), T, D e WCET com método e margem.
- [ ] Escolhido escalonamento (prioridade fixa, EDF ou cíclico) com justificativa, e teste de escalonabilidade aplicado com bloqueio, interrupções e troca de contexto.
- [ ] Recursos compartilhados listados, com protocolo de prioridade e duração máxima de seção crítica.
- [ ] Fontes de não determinismo inventariadas por camada (hardware, núcleo, runtime, aplicação) com a técnica de eliminação ou limite.
- [ ] Decidido núcleo (propósito geral preemptivo ou tempo real) e conjunto de processadores dedicados.
- [ ] Criticidades diferentes isoladas por orçamento ou partição.
- [ ] Política de sobrecarga e modos de operação definidos.
- [ ] Prazos fim a fim decompostos por trecho; sincronização de relógios com erro máximo especificado.
- [ ] Plano de evidência definido: histograma, estresse, rastreio, critério de aceitação.

**Ao revisar**

- [ ] Nenhuma alocação dinâmica, E/S bloqueante, falha de página ou chamada sem limite no caminho com prazo.
- [ ] Toda trava compartilhada entre prioridades distintas usa herança ou teto; nenhuma trava é mantida durante chamada bloqueante.
- [ ] Nenhuma tarefa de baixa criticidade consegue consumir tempo de alta (orçamento imposto).
- [ ] Prioridades coerentes com a política declarada; sem inversão por fila compartilhada ou serviço de sistema.
- [ ] Medições usam relógio monotônico e instante programado de envio; relatam máximo e percentis altos.
- [ ] Teste de estresse temporal rodou na pior carga, com interferência de outros núcleos e dispositivos ativos, por duração suficiente.
- [ ] Rastreio do escalonador foi examinado em busca de preempções e bloqueios inesperados.
- [ ] Comportamento em sobrecarga foi exercitado e é o definido em projeto.
- [ ] Perda de prazo gera sinal observável (métrica, vigilante) em produção.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Tempo real" significando "rápido": só média e mediana são relatadas | Defina classe, prazo e meça máximo e percentis altos sem omissão coordenada |
| Tarefa de prioridade alta intermitentemente atrasada, só sob carga, travada em trava de tarefa de baixa prioridade | Ativar herança ou teto de prioridade; encurtar seção crítica; remover compartilhamento |
| Reinício ou falha periódica do vigilante de prazo sob carga rara | Rastrear escalonador, identificar inversão ou sobrecarga, tratar a causa e a política de sobrecarga |
| Latência máxima muito maior que o p99 em intervalos regulares | Procurar pausa periódica (coleta de memória, interrupção de sistema, gerência de energia, tarefa em segundo plano) |
| Primeira execução de cada função muito lenta | Aquecimento, pré-alocação, bloqueio de páginas, pré-carga antes de aceitar tráfego |
| Uso de alocação dinâmica ou de chamada de sistema em laço de prazo | Pré-alocar em pool de tamanho fixo; mover chamadas para fora do caminho crítico |
| Latência medida com gerador que espera cada resposta e cauda "excelente" | Gerador de malha aberta ou histograma corrigido; reportar a partir do envio programado |
| Margem arbitrária ("20%") apresentada como prova de WCET | Rotular como estimativa; limitar a classe a firme/brando ou adotar plataforma analisável |
| Prioridades atribuídas por "importância" sem análise | Atribuir por prazo ou taxa; tratar importância via orçamento e descarte |
| Tarefa de baixa criticidade monopoliza CPU e atrasa a crítica | Orçamento de execução imposto, particionamento de núcleos, suspensão ao esgotar orçamento |
| EDF em sobrecarga com perdas de prazo espalhadas e imprevisíveis | Controle de admissão, descarte por prazo vencido, ou prioridade fixa |
| Cadeia de chamadas síncronas entre nós sem orçamento por trecho | Decompor prazo fim a fim por trecho, usar timeouts e descarte por prazo, rede de latência limitada |
| Prazo calculado com relógio de calendário ajustável | Usar relógio monotônico; sincronização com erro limitado para medir entre nós |
| Tarefas de tempo real e de propósito geral disputando os mesmos núcleos e interrupções | Isolar processadores, direcionar interrupções, fixar afinidade |
| Teste de estresse que só roda com a máquina ociosa | Rodar sob pior carga, com interferência de memória e E/S, até estabilizar a cauda |

## Exemplo agnóstico

Pseudocódigo de projeto: três tarefas periódicas, prioridade fixa por taxa, uma trava com teto de prioridade, análise de tempo de resposta e laço de medição de malha aberta.

```
// Conjunto de tarefas (tempos em microssegundos). D = T. Prioridade por taxa (menor T, maior prioridade).
tarefas = [
  { id: "controle",  C: 200,  T: 1000,  D: 1000,  usa_trava: true  },  // prioridade 3
  { id: "sensor",    C: 400,  T: 2500,  D: 2500,  usa_trava: false },  // prioridade 2
  { id: "registro",  C: 900,  T: 10000, D: 10000, usa_trava: true  },  // prioridade 1
]
trava_dados = { teto: prioridade_de("controle"), secao_critica_max: 60 }

// Bloqueio máximo com teto: maior seção crítica de tarefa de MENOR prioridade que usa trava
// compartilhada com tarefa de prioridade >= i (no máximo 1 bloqueio).
// Aqui há uma trava só, então herança daria o mesmo B. Se "controle" usasse também uma trava
// com "sensor" (seção de 40), herança somaria: B = 60 + 40 = 100, R = 300; teto: B = 60, R = 260.
B(controle) = 60      // "registro" pode estar na seção crítica
B(sensor)   = 60      // teto da trava alcança a prioridade de "sensor": bloqueio possível
B(registro) = 0

funcao tempo_de_resposta(i):
  R = C[i] + B[i]
  repita:
    R_novo = C[i] + B[i] + soma(teto(R / T[j]) * C[j] para j em prioridade_maior(i))
    se R_novo == R: retorne R
    se R_novo > D[i]: retorne INVIÁVEL
    R = R_novo

// controle: R = 200 + 60 = 260  <= 1000  ok
// sensor:   R = 400+60 = 460 -> 460 + teto(460/1000)*200 = 660 -> 460 + teto(660/1000)*200 = 660 ok (ponto fixo, <= 2500)
// registro: R = 900 -> 900+200+400 = 1500 -> 900+2*200+400 = 1700 -> 1700 (converge)  <= 10000  ok
// Aceitar somente com folga (D - R) >= margem registrada sobre os WCETs.

// Execução com disciplina de tempo real
inicializacao():
  pre_alocar(buffers, pools)           // nenhuma alocação depois daqui
  bloquear_paginas_em_memoria()
  fixar_tarefas_em_processadores_dedicados()
  aquecer_caminho_critico()

tarefa_periodica(corpo, T):
  proximo = relogio_monotonico() + T
  laco:
    corpo()                            // sem alocação, sem E/S bloqueante
    se relogio_monotonico() > proximo:  // vigilância
      vencidas = teto((relogio_monotonico() - proximo) / T)
      registrar_perda_de_prazo(vencidas)
      proximo += vencidas * T          // tarefa firme: pula as vencidas, sem rajada de ciclos atrasados
    dormir_ate_absoluto(proximo)       // instante absoluto evita deriva acumulada
    proximo += T

// Medição sem omissão coordenada (malha aberta)
medir(taxa, duracao, prazo):           // prazo bem acima do pior caso esperado
  intervalo = 1 / taxa; perdidas = 0
  para k em 0 .. taxa*duracao:
    programado = inicio + k * intervalo
    aguardar_ate(programado)
    enviar_assincrono(requisicao_k, vence_em: programado + prazo,
      aoResponder: (agora) -> histograma.registrar(agora - programado),
      aoFalharOuVencer:    -> { histograma.registrar(prazo); perdidas += 1 })   // só um dos dois ocorre
    // latência contada desde o instante programado, mesmo que o emissor tenha atrasado
  aguardar_todas()                     // no máximo "prazo" após o último envio: nenhuma fica de fora
  relatar(histograma.percentis(50, 99, 99.9, 99.99), histograma.maximo, perdidas)
  // com perdidas > 0, percentil que alcança "prazo" é um piso ("pelo menos"), não o valor real
```

Observação: em conjuntos reais, execute a iteração por ferramenta; o ponto de projeto é o critério de aceitação (R final ≤ D com folga) e o registro dos valores de C e B.

## Referências

**Livros**

- Giorgio C. Buttazzo, *Hard Real-Time Computing Systems: Predictable Scheduling Algorithms and Applications*, caps. sobre escalonamento periódico (RM, EDF, DM), protocolos de acesso a recursos e sobrecarga — https://www.eyrolles.com/Loisirs/Livre/hard-real-time-computing-systems-9780387231372 — embasa: existência, edição e escopo do livro (página de catálogo aberta; texto não aberto: citado por conhecimento consolidado). Os limites RM/EDF, análise de tempo de resposta e protocolos de prioridade confirmados nas páginas de enciclopédia abaixo.
- Jane W. S. Liu, *Real-Time Systems*; Hermann Kopetz, *Real-Time Systems: Design Principles for Distributed Embedded Applications*; Alan Burns e Andy Wellings, *Real-Time Systems and Programming Languages* — (não aberto: citado por conhecimento consolidado) — embasa: modelo de tarefas, projeto disparado por tempo, relógios sincronizados e linguagens de tempo real; confirmação parcial em https://en.wikipedia.org/wiki/Time-triggered_architecture.

**Artigos/papers**

- Liu e Layland, "Scheduling Algorithms for Multiprogramming in a Hard-Real-Time Environment", JACM, 1973 (não aberto: PDF bloqueado, citado por conhecimento consolidado) — embasa: limite de utilização do RM e ótimo do EDF; confirmado em https://en.wikipedia.org/wiki/Rate-monotonic_scheduling e https://en.wikipedia.org/wiki/Earliest_deadline_first_scheduling.
- Sha, Rajkumar, Lehoczky, "Priority Inheritance Protocols", IEEE Trans. Computers, 1990 — https://www.math.unipd.it/~tullio/RTS/2009/SRL-1990.pdf — embasa: herança limita o bloqueio a min(n, m) seções críticas e não evita deadlock; teto limita a uma seção crítica e evita deadlock.
- Mike Jones / Glenn Reeves, relato sobre a inversão de prioridade na sonda Mars Pathfinder — https://www.cs.unc.edu/~anderson/teach/comp790/papers/mars_pathfinder_long_version.html — embasa: caso real de inversão de prioridade, vigilante de prazo, reinícios, correção por herança de prioridade; o problema foi visto antes do pouso, não se repetiu e recebeu prioridade menor.
- Wilhelm et al., "The Worst-Case Execution-Time Problem", ACM TECS, 2008 (não aberto: citado por conhecimento consolidado) — embasa: métodos de WCET; confirmado em https://en.wikipedia.org/wiki/Worst-case_execution_time.
- Vestal, "Preemptive Scheduling of Multi-criticality Systems with Varying Degrees of Execution Time Assurance", RTSS, 2007 (não aberto) e Burns, Baruah e Guo, ECRTS 2016, https://eprints.whiterose.ac.uk/102488/1/doc.pdf (PDF baixado, texto ilegível pela ferramenta; descrição do modelo vem de resultados de busca) — embasa: modelo de criticidade mista com WCETs por nível de garantia.
- Dean e Barroso, "The Tail at Scale", CACM, 2013 — https://research.google/pubs/the-tail-at-scale/ (apenas resumo aberto) — embasa: previsibilidade do todo a partir de partes menos previsíveis; técnicas de tolerância de cauda.

**Blogs**

- Gil Tene, "Coordinated Omission", lista Mechanical Sympathy — https://groups.google.com/g/mechanical-sympathy/c/icNZJejUHfE/m/BfDekfBEs_sJ — embasa: definição de omissão coordenada, exemplo numérico e remédio por histograma corrigido ou gerador de malha aberta.

**Sites/guias de referência**

- Documentação do núcleo Linux, "Theory of operation" (PREEMPT_RT) — https://www.kernel.org/doc/html/latest/core-api/real-time/theory.html — embasa: travas dormentes com herança de prioridade, interrupções em threads, preempção quase total do núcleo.
- Wikipedia, "Rate-monotonic scheduling" — https://en.wikipedia.org/wiki/Rate-monotonic_scheduling — embasa: limite n(2^(1/n)−1) como condição suficiente, períodos harmônicos até 100%, teste hiperbólico, hipóteses do modelo, bloqueio encadeado na herança.
- Wikipedia, "Earliest deadline first scheduling" — https://en.wikipedia.org/wiki/Earliest_deadline_first_scheduling — embasa: otimalidade do EDF, limite U ≤ 1, comportamento em sobrecarga, prazo restrito.
- Wikipedia, "Worst-case execution time" — https://en.wikipedia.org/wiki/Worst-case_execution_time — embasa: métodos de WCET, efeitos de hardware, margem de segurança.
- Wikipedia, "Priority inheritance" — https://en.wikipedia.org/wiki/Priority_inheritance — embasa: inversão e herança de prioridade.
- Wikipedia, "Time-triggered architecture" — https://en.wikipedia.org/wiki/Time-triggered_architecture — embasa: contraste TT e ET.
