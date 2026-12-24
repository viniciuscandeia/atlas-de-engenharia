---
assunto: concorrencia-e-estado
topico: modelos-de-concorrencia
resumo: "Panorama comparativo dos modelos de execução concorrente (threads com memória compartilhada, laço de eventos, atores, processos com canais, threads leves M:N, processos isolados, paralelismo de dados): garantias, custos, falhas típicas e critérios de escolha."
quando_ler: "ao escolher como a aplicação executa trabalho concorrente (novo serviço, worker, consumidor, motor de processamento) ou ao avaliar migração de um modelo para outro"
relacionados: [concorrencia-e-estado/01-fundamentos-de-concorrencia-e-estado-compartilhado, concorrencia-e-estado/03-modelo-de-memoria-e-visibilidade, concorrencia-e-estado/05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads, concorrencia-e-estado/06-programacao-assincrona-e-concorrencia-estruturada, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes, concorrencia-e-estado/16-antipadroes-e-criterios-de-escolha-em-concorrencia, mensageria-e-processamento-assincrono, resiliencia-e-tolerancia-a-falhas]
---
# Modelos de concorrência

## Conceitos

**Concorrência** é estruturar um programa como composição de atividades que progridem de forma independente. **Paralelismo** é executar computações simultaneamente em mais de um núcleo. Um programa concorrente pode rodar em um único núcleo; um programa paralelo pode não ter estrutura concorrente nenhuma (divisão de um laço em partes). Escolher um modelo de concorrência é decidir três coisas: (1) o que é a unidade de execução, (2) como o estado é compartilhado ou isolado, (3) quem decide quando uma unidade é interrompida.

Dois eixos organizam todos os modelos.

**Eixo 1: estado compartilhado × comunicação por mensagens.**

- Memória compartilhada: unidades acessam os mesmos dados e se protegem com travas, variáveis de condição e operações atômicas. Os riscos são os de [01](./01-fundamentos-de-concorrencia-e-estado-compartilhado.md), [02](./02-condicoes-de-corrida.md) e [03](./03-modelo-de-memoria-e-visibilidade.md).
- Passagem de mensagens: cada dado tem um único dono em um instante; outros pedem mudanças por mensagem. As corridas de memória desaparecem, mas surgem corridas lógicas (ordem de chegada), filas crescentes e deadlock por espera circular de respostas.

**Eixo 2: agendamento preemptivo × cooperativo.**

- **Preemptivo**: o agendador (sistema operacional ou runtime) interrompe a unidade em qualquer instrução. O código DEVE assumir que qualquer par de instruções pode ser intercalado com outra unidade. Garante justiça e que uma unidade com defeito não trava as outras; custa sincronização explícita em todo estado compartilhado.
- **Cooperativo**: a unidade só cede o processador em pontos explícitos (espera de E/S, `yield`, `await`). Entre dois pontos de cessão o código é atômico em relação às demais unidades da mesma thread de execução, o que elimina a maioria das travas. Custa justiça: uma unidade que não cede (cálculo longo, chamada bloqueante, laço sem cessão) congela todas as outras no mesmo agendador. A atomicidade só vale para unidades na **mesma** thread do sistema; com vários agendadores paralelos a garantia some.

Os sete modelos, em uma tabela de referência:

| Modelo | Unidade | Estado | Agendamento | Paralelismo de CPU |
|---|---|---|---|---|
| Threads do SO + memória compartilhada | thread do SO | compartilhado, travas | preemptivo (kernel) | sim |
| Laço de eventos de thread única | callback/tarefa | compartilhado, mas sem intercalação | cooperativo | não (1 núcleo por laço) |
| Atores | ator (estado + caixa de mensagens) | privado por ator | cooperativo por mensagem, sobre pool de threads | sim, entre atores |
| Processos comunicantes por canais (CSP) | processo/rotina leve | privado, troca por canais | cooperativo sobre pool | sim |
| Threads leves M:N | thread leve do runtime | compartilhado (como threads) ou isolado | cooperativo em pontos de bloqueio, ou preemptivo pelo runtime | sim |
| Processos isolados do SO | processo | nenhum compartilhado | preemptivo (kernel) | sim |
| Paralelismo de dados | partição do dado | partições disjuntas | planejado pelo runtime | sim |

### Threads do sistema operacional com memória compartilhada

Cada unidade é uma thread do kernel com pilha própria (dimensão típica de centenas de KiB a MiB de espaço de endereços reservado) e agendamento preemptivo. Todas veem o mesmo heap. É o modelo mais geral: expressa qualquer estrutura de concorrência e usa todos os núcleos. Por isso mesmo é o mais perigoso: mesmo o programa mais simples enfrenta toda a complexidade de sincronização, e a correção depende de disciplina em cada acesso a dado compartilhado.

- **Garante**: progresso independente de cada thread, justiça aproximada, paralelismo real, chamadas bloqueantes que só param a própria thread.
- **Não garante**: nenhuma ordem entre threads, nenhuma visibilidade de escrita sem sincronização (ver [03](./03-modelo-de-memoria-e-visibilidade.md)), ausência de deadlock.
- **Custo**: memória de pilha por thread, troca de contexto no kernel, contenção em travas, limite prático de milhares de threads por processo. Travas grossas reduzem concorrência; travas finas aumentam complexidade e risco de deadlock ([08](./08-deadlock-livelock-e-starvation.md)).
- **Falhas típicas**: corrida de dados, deadlock por ordem de aquisição, inversão de prioridade, vazamento de threads, chamada de callback com trava mantida, bugs que desaparecem sob depurador.
- **Servidor com uma thread por requisição**: simples de escrever (código sequencial com E/S bloqueante), mas a pilha por conexão limita o número de conexões simultâneas. Esse limite, e não a CPU, motivou os outros modelos para servidores de muitas conexões ociosas.

### Laço de eventos de thread única com E/S não bloqueante

Uma thread executa um laço: espera eventos de prontidão (dados chegaram, soquete gravável, temporizador venceu), despacha o handler registrado, volta a esperar. Handlers são curtos e não são interrompidos. O trabalho de espera de E/S é delegado ao kernel; a thread nunca espera E/S.

- **Garante**: um handler executa até o fim antes de qualquer outro começar. Logo, estado acessado só por handlers do mesmo laço não precisa de trava e não sofre corrida de dados. Depuração mais simples: dependências de tempo se resumem à ordem dos eventos.
- **Não garante**: justiça nem latência limitada. Qualquer handler que demore atrasa **todos** os outros. Chamada bloqueante (E/S síncrona, trava externa, consulta lenta) congela o processo inteiro, inclusive o tratamento de novas conexões e os temporizadores. Cálculo pesado (compressão, criptografia, expressão regular patológica, serialização de objeto gigante) tem o mesmo efeito.
- **Custo**: o código perde pilha entre eventos; o estado de uma operação de vários passos precisa ser guardado manualmente em objetos de continuação (fragmentação do fluxo de controle). Mitigação: sintaxe de corrotinas/`await` reconstitui código linear sobre o mesmo laço ([06](./06-programacao-assincrona-e-concorrencia-estruturada.md)). Um laço usa **um** núcleo; para usar vários, rodam-se vários processos ou laços, cada um dono do seu estado.
- **Falhas típicas**: laço bloqueado por trabalho de CPU ou E/S síncrona escondida em biblioteca; fome de E/S por reagendamento recursivo de tarefas "imediatas" que nunca deixam o laço chegar à fase de E/S; exceção não tratada em callback derrubando o processo; promessas sem destino cuja falha some; reentrância (um handler dispara outro no meio de sua própria operação lógica e o estado intermediário é observado); memória crescendo porque produtores enfileiram mais rápido do que o laço consome.
- **Evento não é atomicidade lógica**: uma operação de vários passos com esperas no meio NÃO é atômica; outros handlers executam entre os passos. A atomicidade vale apenas entre dois pontos de espera.
- Dois regimes de notificação do kernel: por nível (reporta enquanto estiver pronto; tolerante a erro) e por borda (reporta só a transição; mais eficiente, mas um evento perdido deixa a conexão parada para sempre e exige drenar até o fim).

### Atores com caixa de mensagens e supervisão

Ator é uma entidade com (a) estado privado, (b) endereço, (c) fila de entrada (caixa), (d) comportamento que processa **uma mensagem por vez**. Em resposta a uma mensagem, o ator pode enviar mensagens a endereços que conhece, criar novos atores e definir o comportamento para a próxima mensagem. Mensagens são assíncronas; o remetente não espera.

- **Isolamento**: nenhum estado mutável é compartilhado; mensagens DEVEM ser imutáveis ou copiadas. Dentro de um ator não há corrida de dados porque só uma mensagem é processada por vez.
- **Supervisão**: atores formam uma árvore. O pai observa os filhos e decide a reação a falha: reiniciar só o filho, reiniciar todos os irmãos, reiniciar o filho e os criados depois dele, parar, ou escalar a falha ao seu próprio supervisor. Um limite de intensidade de reinícios por janela de tempo impede laço infinito: ao exceder, o supervisor desiste e escala. Filosofia de "deixar falhar": o código de trabalho não trata o erro raro; falha, é reiniciado em estado limpo, e a lógica de recuperação fica concentrada no supervisor. Tipos de reinício por filho: sempre, só em saída anormal, nunca.
- **Transparência de localização**: o endereço esconde se o destino está no mesmo processo ou em outra máquina; o envio tem a mesma forma. Isso permite distribuir sem reescrever, mas **não** torna a rede confiável: o mesmo envio agora pode perder mensagem, atrasar ou chegar após o destino ter morrido. O código DEVE tratar envio como "pode não chegar" e modelar confirmação, tempo-limite e idempotência ([../mensageria-e-processamento-assincrono/](../mensageria-e-processamento-assincrono/), [../sistemas-distribuidos-e-consistencia/](../sistemas-distribuidos-e-consistencia/)).
- **Ordem**: a única garantia usual é a ordem entre **um par** remetente-destinatário. Entre remetentes diferentes não há ordem. Nenhuma ordem global.
- **Limites**:
  - **Caixa ilimitada**: se a produção excede o consumo, a fila cresce até esgotar memória e a latência cresce sem aviso. Caixa limitada força decidir o que fazer ao encher (bloquear remetente, descartar, descartar o mais antigo, devolver erro). Sem contrapressão não há controle de carga.
  - **Mensagem venenosa**: uma mensagem que sempre derruba o ator, reenviada após reinício, produz laço de falha. É preciso descartá-la, movê-la a uma fila de mortos ou contar tentativas.
  - **Bloqueio dentro do ator**: uma chamada bloqueante segura a thread do pool e esgota o pool para outros atores; deve ir a um pool separado ou ser assíncrona.
  - **Espera por resposta (pedido-resposta)**: dois atores esperando resposta um do outro fazem deadlock lógico; sem tempo-limite, esperas ficam penduradas.
  - **Reentrância**: se o ator, enquanto espera uma resposta, processa outras mensagens, o estado intermediário é observado por elas (mesma classe de erro do laço de eventos). Se não processa, bloqueia a caixa. Escolha deliberada: máquina de estados explícita ([14](./14-maquinas-de-estado-explicitas.md)) com estado "aguardando resposta".
  - **Recepção seletiva**: variante em que o ator escolhe qual mensagem tirar da caixa deixa mensagens sem padrão acumulando; a varredura da caixa fica custosa.
  - **Ator "deus"**: um ator único roteando tudo vira gargalo serial (lei de Amdahl); particione por chave.
  - **Sem transação entre atores**: atualizar dois atores atomicamente exige protocolo explícito (saga, dois passos); não existe de graça.

### Processos comunicantes por canais (CSP)

Processos sequenciais independentes, sem identidade endereçável, que se comunicam por **canais** nomeados. No formalismo original o canal é **síncrono** (encontro): remetente e receptor esperam um pelo outro. Implementações práticas oferecem também canais com buffer limitado. Um construto de escolha aguarda em vários canais e executa o primeiro pronto (com tempo-limite e caso padrão).

- **Diferença para atores**: em atores a identidade é o destinatário (envia-se *a alguém*) e a fila é do destinatário; em CSP a identidade é o canal (envia-se *por um canal*) e o canal é um objeto de primeira classe que pode ser passado. Encontro síncrono dá contrapressão natural e ponto de sincronização; fila assíncrona desacopla temporalmente.
- **Garante**: sincronização na troca (com canal sem buffer, ao concluir o envio o receptor já recebeu); ausência de estado compartilhado se o dado é **transferido** (propriedade passa junto com a mensagem).
- **Falhas típicas**: deadlock (todos os processos esperando em canais); vazamento de processos bloqueados para sempre em envio ou recebimento sem par (ninguém lê, ninguém fecha); fechar canal duas vezes ou enviar a canal fechado; canal com buffer grande que só esconde a contrapressão e adia o problema; compartilhar por canal um ponteiro/referência mutável e depois continuar usando-o dos dois lados (volta a corrida de dados).
- **Regra de propriedade**: quem envia dado mutável por canal DEVE parar de usá-lo; quem recebe passa a ser o dono.
- Ver encerramento e cancelamento em [06](./06-programacao-assincrona-e-concorrencia-estruturada.md).

### Threads leves agendadas pelo runtime (M:N)

O runtime mapeia **muitas** threads leves (milhões possíveis) sobre **poucas** threads do SO ("transportadoras"). A thread leve tem pilha pequena e crescente, custo de criação e troca de ordem de microssegundos ou menos. Quando executa uma operação bloqueante que o runtime conhece (E/S, espera em canal, sono, trava do runtime), ela é **desmontada**: a thread do SO fica livre para outra thread leve, e a primeira é retomada quando a espera termina.

- **O que muda no estilo**: volta o código sequencial com chamadas bloqueantes (uma thread por requisição ou por tarefa), com escala de laço de eventos. Elimina a divisão em callbacks e a coloração de funções assíncronas. A thread leve **representa uma tarefa**, não um recurso: não se fazem pools de threads leves; cria-se uma por tarefa.
- **O que muda no dimensionamento**: o limite deixa de ser "threads" e passa a ser o **recurso escasso real** (conexões ao banco, chamadas ao serviço externo, memória). Limite de concorrência deve ser expresso com semáforo ou fila de admissão no recurso, não com tamanho de pool de threads ([05](./05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md)). Pela lei de Little (concorrência = taxa × latência), para sustentar alta vazão com latência alta é preciso muita concorrência simultânea; threads leves tornam isso barato. Se a aplicação nunca tem dezenas de milhares de tarefas simultâneas, o ganho é pequeno.
- **Não resolve**: trabalho de CPU (não fica mais rápido; thread leve dá escala, não velocidade); corrida de dados (o estado compartilhado continua exigindo travas e modelo de memória); excesso de demanda sobre um recurso a jusante (mais concorrência sem limite apenas derruba o banco mais rápido).
- **Falhas típicas**:
  - **Fixação (pinning)**: a thread leve fica presa à thread do SO durante bloqueio (chamada nativa, região que o runtime não consegue desmontar e, em versões antigas de algumas plataformas, trava do tipo monitor); poucas fixações longas esgotam as transportadoras e travam tudo.
  - **Agendamento cooperativo sem preempção**: laço de CPU sem ponto de cessão monopoliza a transportadora; alguns runtimes mitigam com preempção assíncrona.
  - **Dado local à thread usado como cache de objeto caro**: com milhões de threads de vida curta, cada tarefa recria o objeto e a memória explode.
  - **Vazamento de tarefas**: milhões de tarefas penduradas sem tempo-limite, sem dono e sem cancelamento.
  - Pilhas de chamada profundas e muitas tarefas ainda consomem memória.
- **Divergência de história**: a literatura clássica contra threads (Ousterhout) e a favor de eventos (servidores de alta concorrência) foi respondida por trabalho que mostrou que o custo vinha da *implementação* de threads, não da abstração (threads de usuário cooperativas escalaram a 10^5 e igualaram servidores de eventos). Threads leves M:N são a realização dessa tese.

### Processos isolados

Cada unidade é um processo do SO com espaço de endereços próprio; comunicação por canais do SO (soquetes locais, pipes, memória compartilhada explícita, filas).

- **Garante**: isolamento de memória e de falha (um processo que quebra não corrompe os demais), limites de recursos por processo (memória, CPU), reinício limpo, atualização gradual, uso de vários núcleos por runtimes que só têm uma thread de execução útil.
- **Custo**: memória por processo, custo de serialização e cópia nas comunicações, custo de partida, dificuldade de compartilhar caches e conexões, coordenação de estado entre processos (não há memória comum: o estado compartilhado vai para armazenamento externo e volta a exigir controle de concorrência, ver [11](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md)).
- **Falhas típicas**: processos zumbis ou órfãos, estampida de reinício, vários processos escrevendo o mesmo recurso externo sem exclusão ([13](./13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md)), aquecimento repetido de cache.
- Frequentemente combinado: vários processos isolados, cada um com um laço de eventos ou pool de threads internos.

### Paralelismo de dados

Em vez de estruturar a **lógica** em atividades concorrentes, divide-se o **dado** em partições disjuntas e aplica-se a mesma operação a cada uma (mapa, redução, varredura), em todos os núcleos. A sincronização reduz-se à junção final e à combinação dos resultados parciais.

- **Garante** (quando a operação é pura e a combinação é associativa): resultado independente do número de partições e da ordem de execução; escala quase linear em CPU até o limite de largura de banda de memória.
- **Custo**: custo de divisão, balanceamento (partições desiguais causam cauda), redução final serial (Amdahl), custo de cópia entre dispositivos quando o acelerador tem memória separada.
- **Falhas típicas**: operação com efeito colateral ou estado compartilhado dentro do laço paralelo (corrida de dados); combinação não associativa (resultado varia com o particionamento, ponto flutuante inclusive); granularidade fina demais (a divisão custa mais que o cálculo); uso para E/S bloqueante (esgota o pool comum de paralelismo, que então não serve mais ao resto da aplicação); partições sobrepostas.
- Execução tipicamente por pool de threads com roubo de trabalho (workers ociosos pegam trabalho da fila de outros) para equilibrar partições desiguais.

## Regras

1. **DEVE** escolher o modelo pelo perfil da carga (E/S, CPU, mista), pelo número de unidades simultâneas esperado, pela necessidade de isolamento de falha e pela competência da equipe, nessa ordem de peso, e registrar a decisão e o motivo ([../decisoes-e-documentacao/](../decisoes-e-documentacao/)). Porque: o modelo é difícil de trocar depois; todo o código assume suas garantias.
2. **DEVE** tornar explícito, no código e na documentação do componente, qual o dono de cada estado mutável e em que unidade de execução ele pode ser tocado. Porque: sem dono declarado, a correção depende de memória do autor.
3. **DEVE** preferir comunicação por mensagem ou confinamento a uma única unidade antes de estado compartilhado com travas, e restringir travas a um núcleo pequeno e bem testado. Porque: a maior parte dos defeitos de concorrência vem de estado compartilhado em código espalhado ([10](./10-confinamento-imutabilidade-e-estruturas-concorrentes.md)).
4. **DEVE** manter o laço de eventos livre de bloqueio: nenhuma E/S síncrona, trava longa, espera ativa ou cálculo acima do orçamento de latência (referência prática: poucos milissegundos); trabalho longo vai para outra thread/processo ou é fatiado com cessão. Porque: um handler lento atrasa todas as conexões e temporizadores.
5. **DEVE** monitorar o atraso do laço (diferença entre o tempo agendado e o real de um temporizador periódico) e alertar sobre ele. Porque: é o sinal direto de laço bloqueado ou saturado ([15](./15-diagnostico-de-problemas-de-concorrencia.md)).
6. **DEVE** limitar toda fila entre unidades (caixa de ator, canal com buffer, fila de tarefas) e definir a política de transbordo (contrapressão, descarte, erro) por escrito. Porque: fila ilimitada transforma sobrecarga em esgotamento de memória e latência arbitrária.
7. **DEVE** usar mensagens imutáveis ou transferir a propriedade do dado ao enviá-lo. Porque: compartilhar referência mutável por canal ou mensagem reintroduz corrida de dados.
8. **DEVE** definir tempo-limite em toda espera por resposta (pedido-resposta entre atores, recebimento em canal, chamada de E/S) e uma ação para o estouro. Porque: espera sem limite vira deadlock lógico ou vazamento.
9. **DEVE** tratar atores/processos remotos como falíveis: confirmação, tempo-limite, reenvio idempotente. Porque: transparência de localização não remove perda, atraso nem duplicação de mensagens.
10. **DEVE** definir supervisão para cada unidade de longa vida: estratégia de reinício, limite de intensidade, escalonamento e tratamento de mensagem venenosa. Porque: reinício sem limite mascara defeito e queima recursos; sem supervisão, a falha de uma unidade passa despercebida.
11. **DEVE** garantir que toda unidade de execução tenha dono, cancelamento e destino para sua falha (nada de tarefa solta). Porque: tarefas órfãs vazam recursos e escondem erro ([06](./06-programacao-assincrona-e-concorrencia-estruturada.md)).
12. **DEVE** isolar trabalho bloqueante ou de CPU em pool/agendador separado do que atende E/S ou mensagens. Porque: o bloqueio de poucos esgota o agendador compartilhado e para os demais.
13. **DEVE** tratar uma operação de vários passos com esperas no meio como não atômica em laço de eventos, atores com reentrância e threads leves: revalidar a premissa após cada espera ou usar máquina de estados. Porque: o estado muda entre os passos.
14. **DEVERIA** usar threads com memória compartilhada quando o ganho de CPU em múltiplos núcleos sobre estado em memória compartilhado de grande volume for requisito (motores de banco, cálculo numérico, caches grandes em processo) e a equipe dominar sincronização; nesse caso, isolar o uso em um núcleo pequeno e manter o resto da aplicação de thread única. Porque: é o único modelo que combina paralelismo de CPU com acesso direto ao mesmo dado sem cópia.
15. **DEVERIA** preferir threads leves (quando o runtime as oferecer) ou laço de eventos com sintaxe de corrotina para serviços dominados por E/S com muitas conexões. Porque: escala de conexões sem pilha de kernel por conexão.
16. **DEVERIA** limitar a concorrência pelo recurso final (semáforo/fila de admissão no recurso a jusante), não pelo tamanho do modelo de execução. Porque: o gargalo real é o recurso, e o modelo barato esconde o limite até a falha.
17. **DEVERIA** combinar modelos em camadas: vários processos isolados para falha e uso de núcleos, laço de eventos ou threads leves dentro de cada um, pool de CPU separado para cálculo pesado. Porque: cada modelo cobre o ponto fraco do outro.
18. **DEVERIA** particionar atores/estado por chave (um dono por chave) em vez de um ator ou trava global. Porque: escala em paralelo sem contenção e mantém a serialização por entidade.
19. **EVITAR** estado compartilhado mutável entre unidades de modelos diferentes (por exemplo, laço de eventos e threads de pool tocando a mesma estrutura sem trava). Porque: a garantia de atomicidade do laço vale apenas para código no próprio laço.
20. **EVITAR** chamadas bloqueantes dentro de código cooperativo e passagem de CPU pesada por laço de eventos ou por agendador cooperativo sem preempção. Porque: congela todas as unidades do agendador.
21. **EVITAR** tratar paralelismo de dados para E/S ou para operações com efeito colateral. Porque: esgota o pool comum e introduz corridas.
22. **EVITAR** reinventar agendador, laço de eventos ou sistema de atores. Porque: a correção e o desempenho dependem de décadas de ajuste; use o runtime existente.
23. **EVITAR** adotar um modelo por moda ou por benchmark de micro-carga. Porque: o custo real vem de depuração, operação e curva de aprendizado da equipe.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Carga dominada por E/S, muitas conexões ociosas, runtime com threads leves | Uma tarefa leve por requisição, código sequencial, limitar concorrência no recurso a jusante | Laço de eventos com corrotinas |
| Carga dominada por E/S e runtime sem threads leves | Laço de eventos (um por núcleo ou por processo) com E/S não bloqueante; cálculo e chamadas bloqueantes em pool separado | Pool de threads do SO dimensionado ([05](./05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md)) se o número de simultâneos for baixo (centenas) |
| Carga dominada por CPU, divisível em dados independentes | Paralelismo de dados com pool de roubo de trabalho; operações puras | Threads com particionamento manual do trabalho |
| Carga de CPU com estado compartilhado grande e mutável | Threads com memória compartilhada, núcleo pequeno e bem encapsulado | Particionar o estado por chave e dar um dono por partição (atores/processos) |
| Carga mista | Camadas: laço de eventos ou threads leves para E/S, pool de CPU separado, comunicação por fila limitada | Processos separados por tipo de carga |
| Muitas entidades independentes com estado e ciclo de vida próprio (sessões, dispositivos, contas) | Atores (ou unidades equivalentes) com um dono por entidade e supervisão | Tabela de estado + travas por chave |
| Falhas de uma parte não podem derrubar o resto, ou o código é de terceiros | Processos isolados (ou atores com árvore de supervisão em um runtime que isola memória por unidade) | Threads com tratamento defensivo de exceção |
| Pipeline de estágios com contrapressão obrigatória | Processos comunicantes por canais limitados (ou estágios com filas limitadas) | Atores com caixa limitada e política de transbordo |
| Mensageria entre máquinas, retentativa, persistência | Fila/broker ([../mensageria-e-processamento-assincrono/](../mensageria-e-processamento-assincrono/)); não implementar caixa persistente no modelo de ator | — |
| Equipe sem experiência em sincronização | Modelo que elimina estado compartilhado (laço de eventos, atores, processos) | Threads só com estruturas concorrentes prontas e revisão obrigatória |
| Preciso de uso de vários núcleos e a linguagem tem uma thread de execução por processo | Vários processos (um laço por núcleo), estado compartilhado em armazenamento externo | Trocar o runtime do componente de CPU |
| Latência de cauda estrita e agendador cooperativo | Fatiar tarefas longas, medir atraso do laço, isolar CPU em outro agendador | Agendador preemptivo |

> Nota (posição minoritária): a literatura divide-se sobre threads × eventos. A posição dominante de prática hoje é: modelos sem estado compartilhado ou threads leves para servidores de E/S, e threads do SO só para núcleos de CPU. A posição clássica de Ousterhout (1995-96) recomendava eventos como padrão e threads só onde houvesse concorrência real de CPU; a de von Behren, Condit e Brewer (2003) respondeu que threads, com implementação escalável e ajuda do compilador, são a abstração mais natural para servidores. As duas convergem: a disputa era sobre custo de implementação e sobre onde está a complexidade, não sobre o que é seguro. Outra divergência: parte da comunidade de atores considera a reentrância durante espera aceitável por padrão; a posição prudente adotada aqui é torná-la explícita com máquina de estados.

> Nota (dualidade): modelos de processos com troca de mensagens e modelos de eventos são duais em estrutura e em desempenho potencial quando bem implementados; a escolha entre eles é de adequação ao problema e de ergonomia, não de ganho mágico de desempenho.

## Checklist

**Ao planejar**

- [ ] Perfil da carga medido ou estimado: fração de E/S × CPU, número de unidades simultâneas, latência-alvo (p99), vazão, tamanho do estado compartilhado.
- [ ] Modelo escolhido registrado com motivo, alternativas descartadas e como o estado é compartilhado ou isolado.
- [ ] Dono de cada estado mutável identificado; mapa de quais unidades podem tocá-lo.
- [ ] Todas as filas entre unidades têm tamanho máximo e política de transbordo.
- [ ] Trabalho bloqueante e trabalho de CPU têm pool próprio, separado do agendador de E/S/mensagens.
- [ ] Limites de concorrência definidos no recurso a jusante, com valor inicial e como medir.
- [ ] Supervisão e reinício definidos (quem reinicia, quantas vezes, o que escala, o que fazer com mensagem venenosa).
- [ ] Estratégia de cancelamento, tempo-limite e encerramento ordenado ([06](./06-programacao-assincrona-e-concorrencia-estruturada.md)).
- [ ] Equipe tem competência no modelo; há plano de capacitação ou de uso de abstrações prontas.
- [ ] Plano de observabilidade do modelo: atraso do laço, tamanho das caixas, número de tarefas vivas, reinícios, pinning, contenção.

**Ao revisar**

- [ ] Nenhuma chamada bloqueante no laço de eventos ou em tarefa cooperativa; bibliotecas com E/S síncrona escondida identificadas.
- [ ] Nenhuma operação de vários passos assume atomicidade através de uma espera.
- [ ] Mensagens imutáveis ou com propriedade transferida; nada mutável compartilhado por canal.
- [ ] Toda espera tem tempo-limite; pedidos-resposta não formam ciclo.
- [ ] Toda tarefa criada tem dono, cancelamento e tratamento de erro.
- [ ] Caixas e canais limitados; transbordo testado.
- [ ] Estado compartilhado entre modelos diferentes só com sincronização do modelo mais fraco.
- [ ] Ordem das travas documentada onde houver mais de uma ([08](./08-deadlock-livelock-e-starvation.md)).
- [ ] Teste de carga com a concorrência-alvo e com sobrecarga (2 a 10 vezes), verificando recuperação.
- [ ] Teste de falha: matar unidade, injetar mensagem venenosa, lentidão no recurso a jusante.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Latência de todas as requisições sobe junto com uma única requisição pesada (laço de eventos) | Mover o cálculo para pool separado ou fatiá-lo; alertar sobre atraso do laço |
| Pool de threads esgotado com todas as threads esperando E/S | Separar pools por tipo de trabalho; limitar admissão; adotar E/S não bloqueante ou threads leves |
| Memória do processo cresce linearmente com a carga; filas internas profundas | Caixas e filas limitadas; contrapressão; rejeitar cedo |
| Reinícios em laço de uma unidade supervisionada, CPU alta, sem progresso | Limite de intensidade; descartar mensagem venenosa; escalar a falha |
| Atores esperando resposta uns dos outros, tarefas penduradas | Tempo-limite em todo pedido; remover ciclos; máquina de estados com "aguardando" |
| Um único ator/trava/fila global com utilização perto de 100% | Particionar por chave; reduzir seção crítica |
| Uma thread (ou tarefa) por entidade criada sem limite, sem pool, sem fila | Limite de concorrência no recurso; admissão limitada; tarefa com dono |
| Pool de tarefas leves de tamanho fixo imitando pool de threads | Uma tarefa por trabalho, limite por semáforo no recurso escasso |
| Muita fixação de threads leves (sempre travadas nas transportadoras) | Mover chamada nativa para fora das threads leves; trocar trava do tipo monitor só se a documentação da versão em uso a listar como causa |
| Cache de objeto caro em dado local à thread com muitas threads curtas | Objeto imutável compartilhado ou pool explícito |
| Bug que só aparece sob carga e some ao depurar | Suspeitar de corrida de dados ou de visibilidade; estruturas concorrentes; confinamento ([02](./02-condicoes-de-corrida.md), [03](./03-modelo-de-memoria-e-visibilidade.md)) |
| Callbacks aninhados em vários níveis, estado em variáveis soltas | Corrotinas/`await` ou máquina de estados explícita |
| Tarefa assíncrona disparada e esquecida; falha nunca registrada | Concorrência estruturada: dono, cancelamento, propagação de erro |
| Mensagem enviada a ator remoto assumida como entregue | Confirmação, tempo-limite, idempotência |
| Estado compartilhado por referência entre laço de eventos e threads | Passar cópia/imutável ou fazer uma única unidade dona |
| Paralelismo de dados com operação que escreve em estrutura comum | Reduzir por partição e combinar no fim; operação pura |
| Adotar modelo de atores para tudo, incluindo cálculo numérico de granularidade fina | Usar paralelismo de dados ou threads para o núcleo de CPU |

## Exemplo agnóstico

Pseudocódigo de um serviço em camadas: laço de eventos de E/S, pool de CPU separado, atores por entidade com caixa limitada e supervisor.

```text
# Componentes
io_loop        = EventLoop(count = núcleos)       # um por núcleo, cada um dono do seu estado
cpu_pool       = WorkerPool(size = núcleos, queue_limit = 200)
accounts       = ActorRegion(key = account_id, mailbox_limit = 1000, overflow = reject)
supervisor     = Supervisor(strategy = restart_child_only, max_restarts = 5 per 60s, on_exceed = escalate)

# Ator de conta: processa uma mensagem por vez, estado privado e gravado antes de cada
# envio ou resposta; ao reiniciar com pending != null, age como em Timeout
actor Account(id):
  state = { balance, status = IDLE, pending = null }  # pending = { msg_id, amount, client, since }

  on Deposit(amount, msg_id):
    if seen(msg_id): reply Ack(msg_id); return       # idempotência
    state.balance += amount
    remember(msg_id, Ack(msg_id))
    reply Ack(msg_id)

  on Charge(amount, msg_id):
    if seen(msg_id): reply remembered(msg_id); return            # já concluída: mesma resposta
    if state.pending != null and state.pending.msg_id == msg_id:
      reply InProgress(msg_id); return                           # repetida durante a espera
    if state.status != IDLE: reply Busy; return                  # reentrância explícita
    state.status = AWAITING_AUTH
    state.pending = { msg_id, amount, client = sender, since = now() }
    authorize()

  function authorize():                              # msg_id é a chave de idempotência no serviço
    send(auth_service, Authorize(id, state.pending.amount, key = state.pending.msg_id),
         reply_to = self, timeout = 2s)

  on AuthorizeResult(outcome, msg_id):               # outcome: APPROVED ou DECLINED, resposta explícita
    if state.pending == null or state.pending.msg_id != msg_id: return   # duplicada
    if outcome == APPROVED: state.balance -= state.pending.amount
    client = state.pending.client
    remember(msg_id, Result(outcome))
    state.pending = null; state.status = IDLE
    send(client, Result(outcome))

  on Timeout(msg_id):                                # resultado desconhecido, não falha
    if state.pending == null or state.pending.msg_id != msg_id: return   # já concluída
    if state.status == AWAITING_AUTH:
      state.status = UNKNOWN
      send(state.pending.client, InProgress(msg_id))
    if waiting_time(state.pending) > auth_key_validity:  # repetir depois disso poderia autorizar de novo
      alert(msg_id); return                              # segue UNKNOWN até resposta ou conciliação
    after(backoff_with_jitter, RetryAuthorize(msg_id))

  on RetryAuthorize(msg_id):
    if state.pending != null and state.pending.msg_id == msg_id: authorize()   # mesma chave: não autoriza duas vezes

# Fronteira de E/S: o laço nunca bloqueia
handler io_loop.on_request(req):
  if cpu_needed(req):
    cpu_pool.submit(task = compute(req), on_done = io_loop.post(respond), on_reject = respond_503)
  else:
    result = accounts.send(req.account_id, req.message)   # não bloqueia; reject se caixa cheia
    on result: respond(result) | on overflow: respond_429
```

Pontos a observar: filas todas limitadas com transbordo definido; um dono por conta (sem travas); espera com tempo-limite e estados explícitos `AWAITING_AUTH` e `UNKNOWN` em vez de reentrância implícita; tempo esgotado não é recusa, então o ator repete o pedido com a mesma chave enquanto ela vale no serviço e, depois disso, alerta e segue em `UNKNOWN` até a conciliação; a resposta tardia ainda é aceita; cálculo pesado fora do laço; supervisor com limite de reinícios; idempotência por `msg_id` em depósito, cobrança e autorização porque a entrega pode duplicar.

## Referências

**Livros**

- Paul Butcher, *Seven Concurrency Models in Seven Weeks*, sumário e descrição dos capítulos (threads e travas, programação funcional, identidade × estado, atores, processos sequenciais, paralelismo de dados, arquitetura lambda) — https://pragprog.com/titles/pb7con/seven-concurrency-models-in-seven-weeks/ — embasa: taxonomia dos modelos e a ideia de comparar modelos por garantias e custos (conteúdo dos capítulos não aberto: citado por conhecimento consolidado; as regras sobre cada modelo foram confirmadas pelas demais fontes abertas).
- C. A. R. Hoare, *Communicating Sequential Processes*, 1985 — não aberto: citado por conhecimento consolidado (capítulos sobre processos, canais e escolha); a descrição de CSP foi confirmada em https://en.wikipedia.org/wiki/Communicating_sequential_processes — embasa: canais síncronos (encontro), escolha, comparação com atores.
- Roland Kuhn, *Reactive Design Patterns* — não aberto: citado por conhecimento consolidado (capítulos sobre isolamento, supervisão e fluxo/contrapressão); a regra foi confirmada em https://www.reactivemanifesto.org/ — embasa: contrapressão e supervisão em sistemas orientados a mensagens.

**Artigos/papers**

- John Ousterhout, *Why Threads Are A Bad Idea (for most purposes)* (slides, 1995-96), https://web.stanford.edu/~ouster/cgi-bin/papers/threads.pdf — embasa: custo de threads com estado compartilhado, laço de eventos como alternativa, limitações de eventos (handlers longos, sem concorrência de CPU), recomendação de isolar threads em um núcleo.
- Rob von Behren, Jeremy Condit, Eric Brewer, *Why Events Are A Bad Idea (for high-concurrency servers)*, HotOS IX, 2003, https://www.usenix.org/legacy/events/hotos03/tech/full_papers/vonbehren/vonbehren.pdf — embasa: dualidade threads × eventos, escala de threads cooperativas a 100 mil, sincronização "grátis" vem do agendamento cooperativo (não dos eventos) e só vale em um processador, controle de fluxo mais legível com threads.

**Blogs**

- Andrew Gerrand, *Concurrency is not parallelism* (resumo da palestra de Rob Pike), https://go.dev/blog/waza-talk — embasa: definição de concorrência como composição de processos independentes × paralelismo como execução simultânea.

**Sites/guias de referência**

- Dan Kegel, *The C10K problem*, http://www.kegel.com/c10k.html — embasa: estratégias de E/S (prontidão por nível e por borda, E/S assíncrona, thread por cliente), limites de pilha por thread, compromisso simplicidade × escala.
- *The Reactive Manifesto*, https://www.reactivemanifesto.org/ — embasa: comunicação por mensagens assíncronas, não bloqueio, contrapressão, isolamento e delegação de falhas.
- Documentação conceitual de processos e mensagens de um runtime de atores: *Conc. Programming*, https://www.erlang.org/doc/system/conc_prog.html — embasa: processos sem dados compartilhados, caixa de mensagens, recepção seletiva, transparência de localização.
- Documentação de processos e sinais do mesmo runtime, https://www.erlang.org/doc/system/ref_man_processes.html — embasa: vínculos e monitores, sinais de saída, garantia de ordem apenas entre um par remetente-destinatário.
- Documentação de princípios de supervisão do mesmo runtime, https://www.erlang.org/doc/system/sup_princ.html — embasa: estratégias de reinício, intensidade de reinícios por janela, tipos de reinício.
- Documentação de sistemas de atores de um framework, https://doc.akka.io/libraries/akka-core/current/general/actor-systems.html — embasa: hierarquia e supervisão, isolamento (mensagens imutáveis), perigos de bloquear dentro de atores, transparência de localização.
- Documentação de caixas de mensagens do mesmo framework, https://doc.akka.io/libraries/akka-core/current/typed/mailboxes.html — embasa: risco de caixa ilimitada, caixa limitada com política de transbordo, caixas de prioridade.
- Documentação de threads virtuais de uma plataforma de execução, https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html (versão corrente; a da versão 21, https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html, ainda lista a trava do tipo monitor como causa de fixação) — embasa: threads leves M:N, desmontagem em bloqueio, estilo uma-thread-por-requisição, não fazer pool, limitar com semáforo, fixação (pinning), inadequação a CPU, cuidado com dado local à thread.
- Documentação do laço de eventos de um runtime, https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick — embasa: fases do laço, thread única com E/S delegada ao kernel, efeito de bloqueio sobre temporizadores, fome de E/S por reagendamento recursivo.
- Verbete *Communicating sequential processes*, https://en.wikipedia.org/wiki/Communicating_sequential_processes — embasa: encontro síncrono, escolha externa/interna, diferença entre CSP (canais anônimos) e atores (identidades).
