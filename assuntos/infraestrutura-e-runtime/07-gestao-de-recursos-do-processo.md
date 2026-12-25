---
assunto: infraestrutura-e-runtime
topico: gestao-de-recursos-do-processo
resumo: "Como a carga declara e recebe processador, memória, disco efêmero e descritores: reserva versus limite, classes de qualidade de serviço, estrangulamento, encerramento por falta de memória, despejo no nó e adequação do runtime da linguagem aos limites."
quando_ler: "ao definir reservas e limites de uma carga nova, ao investigar picos de latência com uso baixo de processador, reinícios inexplicados por memória, despejos no nó ou erros de recurso esgotado em produção"
relacionados: [infraestrutura-e-runtime/04-isolamento-e-virtualizacao, infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/09-inicializacao-do-processo-e-sinais, infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao, infraestrutura-e-runtime/11-desligamento-gracioso, infraestrutura-e-runtime/12-armazenamento-no-runtime, escalabilidade-e-performance, custo-e-eficiencia, resiliencia-e-tolerancia-a-falhas, multi-tenancy]
---
# Gestão de recursos do processo: reservas, limites e contenção

## Conceitos

**Dois números por recurso.** Toda carga que roda em um nó compartilhado declara, por recurso, uma **reserva** (quanto ela precisa para funcionar; também chamada de requisição) e um **limite** (teto que ela não pode ultrapassar). A reserva é um contrato com o **agendador**: ele só aloca a carga em um nó cuja capacidade ainda não reservada comporte o valor, e o nó se compromete a entregar pelo menos isso. O limite é um contrato com o **kernel**: o sistema operacional o impõe por mecanismos de contabilidade e controle por grupo de processos (ver [isolamento e virtualização](./04-isolamento-e-virtualizacao.md)). Entre os dois fica o **uso excedente oportunista**: a carga pode consumir além da reserva se o nó tiver folga, e perde essa folga quando outro vizinho reivindica o que reservou.

**Recursos compressíveis e não compressíveis.** A distinção organiza todo o assunto.

| Tipo | Exemplos | Ao ultrapassar o limite ou faltar no nó | Efeito observável |
|---|---|---|---|
| Compressível | tempo de processador, banda de disco | O recurso é racionado (estrangulamento, fatias menores) sem matar ninguém | Latência maior, vazão menor |
| Não compressível | memória, espaço em disco, descritores, processos | Não há como "devolver" sem encerrar algo; a alocação falha ou a carga é morta | Encerramento, erro de alocação, despejo |

**Processador.** A reserva vira um **peso relativo** na disputa: só importa quando há contenção, e então cada grupo recebe fração proporcional ao peso. O limite vira uma **cota por período**: em cada janela fixa (tipicamente 100 ms) o grupo pode consumir no máximo N milissegundos de processador, somados sobre todas as threads; esgotada a cota, todas as threads do grupo ficam paradas até a janela seguinte. Isso é **estrangulamento**. Um limite de 0,4 processador dá 40 ms de execução por janela de 100 ms; uma requisição que precisa de 200 ms de processador leva 440 ms de relógio, porque roda 40 ms em cada uma de cinco janelas e sofre quatro paradas de 60 ms entre elas. O estrangulamento é uma medida de **taxa**, não de paralelismo: uma carga com 16 threads gasta a cota de 1 processador em ~6 ms e fica parada ~94 ms.

**Memória.** A reserva vira proteção contra recuperação e base de priorização no despejo. O limite é **reativo**: a carga pode alocar até o teto; quando o uso encosta nele e o kernel não consegue recuperar páginas (cache de arquivos limpo, por exemplo), o **encerrador por falta de memória** do kernel escolhe e mata um processo do grupo. Não há aviso nem encerramento gracioso: o processo recebe um sinal de morte imediata, sem tempo para drenar. Existe também um limite "brando" opcional que apenas estrangula e pressiona a recuperação antes do teto duro, sem matar.

**Disco efêmero e outros.** Camada gravável do contêiner, logs e diretórios temporários contam para uma cota de armazenamento efêmero; estourá-la causa **despejo** da carga pelo gestor do nó, não erro do kernel. Descritores de arquivo, processos/threads, memória travada e portas efêmeras são limites do sistema operacional que a plataforma de orquestração geralmente não expõe como recurso de primeira classe.

**Classes de qualidade de serviço (QoS).** O orquestrador classifica cada carga a partir de como reservas e limites foram declarados:

| Classe | Critério típico | Tratamento sob pressão |
|---|---|---|
| Garantida | reserva = limite, para processador e memória, em todos os contêineres | Última a ser despejada; menor probabilidade de morte pelo kernel; pode receber processadores exclusivos |
| Burstable (elástica) | alguma reserva ou limite declarado, mas não igual | Despejada depois das sem reserva; ordem entre elas pelo quanto excedem a reserva |
| Melhor esforço | nenhuma reserva nem limite | Primeira a ser despejada e a morrer |

**Despejo no nó.** O gestor do nó monitora sinais (memória disponível, espaço e inodes do disco, identificadores de processo livres). Ao cruzar um **limiar** — brando (com período de tolerância e graça) ou duro (imediato, sem graça) —, ele escolhe cargas para encerrar. Na pressão por memória, cargas que excedem a própria reserva saem primeiro, por prioridade e depois por quanto excedem. As que estão dentro da reserva ficam por último, mas não são imunes: saem se processos do sistema consumirem mais do que foi reservado para eles. O despejo **ignora** orçamentos de disrupção e, no limiar duro, ignora o prazo de desligamento gracioso ([desligamento gracioso](./11-desligamento-gracioso.md)). Também reserva-se capacidade do nó para o sistema e os agentes da plataforma; o que sobra é a capacidade **alocável**, e é contra ela que o agendador compara reservas.

**Hierarquia da gestão em um grupo de controle (modelo mental).** Há quatro botões de memória por grupo — proteção dura (nunca recuperar abaixo dela), proteção branda (recuperar só se não houver mais nada), limite brando (estrangula e recupera, não mata) e limite duro (mata) — e dois de processador — peso e cota — mais um limite de quantidade de processos. O orquestrador mapeia reserva e limite para esses botões; entender o mapeamento permite prever o que acontece.

**Runtime da linguagem como terceiro participante.** Coletores de lixo, pools de threads, alocadores e bibliotecas decidem tamanhos a partir do que **enxergam** (número de processadores e memória total). Um runtime que não sabe que está em um contêiner enxerga a máquina inteira, dimensiona-se para ela e é morto ou estrangulado pelo limite. O contrato correto: o runtime lê o limite do grupo de controle e dimensiona heap e paralelismo a partir dele, deixando margem para memória fora do heap.

**Fundamento de projeto (origem).** A separação reserva/limite, a distinção compressível/não compressível, a ordem de morte por prioridade e a prática de **recuperar** reservas ociosas para trabalho tolerante vêm dos gerenciadores de cluster de larga escala; a literatura de origem registra que, sob falta de recurso não compressível, o gestor mata de baixa para alta prioridade, e sob falta de compressível ele estrangula favorecendo cargas sensíveis a latência.

## Regras

1. **DEVE** declarar reserva e limite de memória em toda carga de produção. Porque: sem reserva a carga cai em melhor esforço e é a primeira a ser despejada; sem limite um vazamento derruba o nó inteiro e os vizinhos.
2. **DEVE** definir reserva de memória igual ao limite de memória. Porque: memória não é compressível; qualquer excesso sobre a reserva torna a carga candidata a despejo, e uma reserva menor que o limite promete ao agendador o que o nó pode não entregar (sobrecompromisso de memória).
3. **DEVE** reservar processador próximo ao uso típico medido (por exemplo, percentil alto do uso em horário de pico), nunca ao mínimo ocioso. Porque: a reserva define o peso na contenção e o encaixe no nó; subestimar degrada a carga justamente quando o nó está cheio.
4. **DEVE** garantir que o runtime da linguagem dimensione heap e paralelismo a partir dos limites do contêiner, e não da máquina. Porque: caso contrário o heap pode ultrapassar o limite (morte imediata) e o número de threads de trabalho e de coleta excede a cota (estrangulamento).
5. **DEVE** limitar o heap a uma fração do limite de memória (ponto de partida: 60 a 75%) e orçar separadamente memória nativa, pilhas de threads, arquivos mapeados, buffers de E/S e overhead do próprio runtime. Porque: o limite do contêiner conta tudo, não só o heap; heap igual ao limite garante morte por falta de memória.
6. **DEVE** tratar um encerramento por falta de memória como defeito a investigar (vazamento, pico de carga, limite baixo), com sinal visível em métrica e alarme, e não como reinício normal. Porque: o ciclo de morte e reinício esconde o problema atrás de uma disponibilidade aparente e perde estado em andamento ([verificações de saúde](./10-verificacoes-de-saude-e-prontidao.md)).
7. **DEVE** monitorar estrangulamento de processador como razão entre períodos estrangulados e períodos totais, e o tempo total estrangulado, por carga. Porque: o uso médio de processador esconde o estrangulamento; carga com 5% de uso médio pode estar parada 30% dos períodos.
8. **DEVE** dimensionar a partir de medição em carga realista (uso de pico, não média; várias semanas incluindo sazonalidade e eventos) e revisar periodicamente. Porque: valores adivinhados ficam errados, para mais (desperdício) ou para menos (instabilidade).
9. **DEVE** declarar cota de armazenamento efêmero e enviar logs e dados duráveis para fora do contêiner. Porque: logs e arquivos temporários sem teto enchem o disco do nó e disparam despejo em cascata ([armazenamento no runtime](./12-armazenamento-no-runtime.md)).
10. **DEVE** elevar, na imagem ou no manifesto de execução, os limites do sistema operacional que o serviço precisa (descritores de arquivo, processos) e validá-los no ambiente real, com alarme em 70 a 80% do teto. Porque: o padrão herdado do host ou da plataforma é frequentemente baixo para servidores com muitas conexões, e a falha só aparece sob carga.
11. **DEVERIA** usar a classe de qualidade garantida (reserva = limite, processador e memória) para cargas críticas e sensíveis a latência, e elástica para o restante. Porque: dá a menor probabilidade de despejo e de morte pelo kernel e estabilidade de desempenho.
12. **DEVERIA** usar limite de processador em cargas sensíveis a latência apenas se a cota for dimensionada com folga (acima do pico real, com ao menos 1,5 a 2 vezes o uso de pico) ou se o limite for inteiro e coerente com o número de threads do runtime; caso contrário, preferir reserva sem limite. Porque: a cota estrangula ao nível de threads em janelas de 100 ms e produz picos de cauda desproporcionais ao uso médio.
13. **DEVERIA** definir valores padrão e máximos por espaço de nomes (padrões de reserva/limite e cotas agregadas). Porque: impede que uma carga sem declaração caia em melhor esforço e que uma equipe consuma o cluster.
14. **DEVERIA** reservar capacidade do nó para o sistema e agentes da plataforma e configurar limiares de despejo mais conservadores que o ponto de esgotamento real. Porque: o despejo deve acontecer antes do kernel matar processos arbitrários ou o próprio agente do nó.
15. **DEVERIA** definir o número de réplicas e o tamanho de cada uma para que a reserva de processador por réplica seja pequena (aproximadamente 1 processador ou menos, salvo carga intrinsecamente paralela). Porque: réplicas menores empacotam melhor, agendam mais rápido e escalam em passos finos (veja [escalabilidade](../escalabilidade-e-performance/)).
16. **EVITAR** limite de memória inferior ao pico legítimo mais margem para memória fora do heap. Porque: é a origem mais comum de morte por falta de memória em cargas que "funcionavam" na estação do desenvolvedor.
17. **EVITAR** reserva de processador muito maior que o uso (superprovisionamento) como solução de latência. Porque: desperdiça capacidade ([custo e eficiência](../custo-e-eficiencia/)) e não elimina o estrangulamento se o limite continuar apertado.
18. **EVITAR** usar sondas de vivacidade que dependam de resposta rápida da própria carga sob estrangulamento. Porque: a sonda falha durante a pausa, o orquestrador reinicia a carga e agrava a contenção ([verificações de saúde](./10-verificacoes-de-saude-e-prontidao.md)).
19. **EVITAR** memória travada, páginas enormes ou processadores exclusivos sem necessidade comprovada. Porque: são recursos escassos, não sobrecomprometíveis e complicam o agendamento.
20. **EVITAR** projetar com a premissa de que o nó nunca fica sob pressão. Porque: manutenção, falhas e picos concentram cargas; o código deve tolerar morte súbita e despejo (idempotência, retomada, [desligamento gracioso](./11-desligamento-gracioso.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Carga crítica, latência de cauda importa, uso estável e previsível | Classe garantida: reserva = limite para memória e processador; limite de processador inteiro | Elástica com reserva calibrada |
| Carga sensível a latência em nó compartilhado com cargas heterogêneas | Reserva de processador alta (para o peso) e sem limite de processador, ou limite com folga larga | Aceitar limite apertado só se a latência de cauda não importa |
| Carga de lote, tolerante a atraso | Reserva baixa, limite de processador permissivo; elástica | Garantida somente se houver prazo rígido |
| Processador estrangulado com uso médio baixo | Verificar razão de períodos estrangulados; aumentar a cota, reduzir threads do runtime ou remover o limite | Se não há estrangulamento, procurar espera por E/S ou bloqueio |
| Morte por falta de memória, uso do heap próximo do limite | Reduzir tamanho de heap relativo ao limite ou aumentar o limite; investigar crescimento | Se o heap está folgado, procurar memória nativa, threads e buffers |
| Morte por falta de memória sem crescimento anterior, apenas em picos | Aumentar limite para o pico medido mais margem; limitar concorrência de entrada | Se há vazamento, corrigir o vazamento |
| Muitos nós pequenos e a carga lê processadores da máquina inteira | Fixar explicitamente o número de processadores visível ao runtime | Confiar na detecção automática se testada |
| Muitas conexões ou arquivos abertos | Elevar limite de descritores; reduzir uso com agrupamento de conexões | Monitorar a contagem e alarmar |
| Alto volume de conexões curtas de saída para poucos destinos | Reutilizar conexões (keep-alive, agrupamento); ampliar faixa de portas efêmeras | Se o volume é inevitável, distribuir por mais endereços de origem ([tráfego de saída](./27-conectividade-privada-e-trafego-de-saida.md)) |
| Despejos frequentes no nó | Revisar reservas (quem excede a reserva é o primeiro a sair), reduzir sobrecompromisso, reservar mais capacidade ao sistema | Aumentar nós se a capacidade realmente falta |
| Não há dados de uso | Começar com valores conservadores, medir por semanas e ajustar; pode usar recomendador automático em modo de sugestão | Nunca fixar valores sem fase de medição |
| Cargas de equipes diferentes dividem o cluster | Cotas por espaço de nomes e valores padrão | Para isolamento forte entre inquilinos veja [multi-tenancy](../multi-tenancy/) |

> Nota (posição minoritária): parte da prática dominante em plataformas de produção, e da orientação oficial de alguns runtimes, é **não definir limite de processador** (apenas reserva) e usar o peso relativo para arbitragem, aceitando o uso de folga do nó. A posição concorrente, preferida quando se quer latência previsível e cobrança por teto, mantém limites e os dimensiona com folga. Os dois lados concordam que limite apertado é a causa mais comum de cauda longa. Esta base adota: **memória sempre com limite; processador com limite só quando há razão explícita e com folga**.

> Nota (versões de kernel): um defeito de contabilidade de cota em kernels intermediários (introduzido numa versão em 2018 e corrigido em 2019 com backports amplos) estrangulava cargas com muitas threads curtas mesmo com uso baixo, e podia retirar de uso até quase um processador por instância em máquinas com muitos núcleos. Em plataformas com kernels corrigidos o efeito residual persiste de forma atenuada (cota repartida em fatias por processador): continue medindo o estrangulamento.

## Checklist

**Ao planejar**

- [ ] A carga tem reserva e limite de memória declarados, e reserva = limite.
- [ ] O limite de memória cobre heap + memória nativa + pilhas + buffers + margem, com valor derivado de medição.
- [ ] Decidido explicitamente se haverá limite de processador; se houver, com folga documentada.
- [ ] Reserva de processador reflete o uso de pico típico, não a média.
- [ ] Runtime da linguagem configurado a partir do limite do contêiner (heap em fração do limite, nº de processadores coerente com o limite).
- [ ] Cota de armazenamento efêmero definida; logs e dados duráveis fora do contêiner.
- [ ] Limites do sistema operacional necessários (descritores, processos, portas efêmeras) identificados e elevados.
- [ ] Classe de qualidade de serviço conhecida e coerente com a criticidade.
- [ ] Reserva por réplica pequena o bastante para empacotar bem e caber no maior nó.
- [ ] Plano de medição pós-lançamento (métricas, janela de observação, data da revisão).
- [ ] Orçamento de capacidade do nó (reservado ao sistema, limiares de despejo) definido pela plataforma.

**Ao revisar**

- [ ] Métricas existentes: uso x reserva x limite de cada recurso, razão de estrangulamento, contagem de mortes por falta de memória, despejos, descritores abertos.
- [ ] Alarmes em estrangulamento persistente, morte por falta de memória e descritores próximos do teto.
- [ ] Nenhuma sonda de vivacidade depende de resposta sob estrangulamento.
- [ ] Reinícios por falta de memória tratados como incidente, não como rotina.
- [ ] Valores revisados após mudança de versão, de tráfego ou de runtime.
- [ ] Diferença entre reserva e uso real revisada: sobra grande indica desperdício; uso acima da reserva indica risco de despejo.
- [ ] Testado em carga o comportamento ao encostar no limite (memória e processador), com a carga correndo no mesmo tipo de nó da produção.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Carga sem reserva nem limite; "funciona" até o nó encher | Declarar ambos; aplicar padrões por espaço de nomes |
| Latência de cauda alta com uso médio de processador abaixo de 30% e razão de estrangulamento alta | Aumentar ou remover limite de processador; alinhar threads do runtime à cota |
| Heap igual ao limite de memória (ou "sem limite de heap" em runtime que lê a máquina) | Heap em 60 a 75% do limite; orçar memória nativa |
| Reinícios por morte súbita com código de saída de sinal de morte, sem log de erro | Verificar eventos de falta de memória; ajustar limite/heap; corrigir vazamento |
| Pool de threads dimensionado pelo número de processadores da máquina (64) em contêiner de 2 | Fixar paralelismo a partir do limite ou da reserva |
| Reserva de processador alta "para garantir" e uso real de 10% | Reduzir reserva à medição; usar classe elástica |
| Limite de processador fracionário com muitas threads curtas e coletor de lixo concorrente | Limite inteiro, menos threads, ou remover limite |
| Reserva de memória menor que o limite em muitos serviços do mesmo nó | Igualar; evita sobrecompromisso e despejo em massa na pressão |
| Despejos em massa durante pico no nó | Revisar sobrecompromisso, reservar capacidade ao sistema, ajustar limiares |
| Disco do nó cheio por logs ou arquivos temporários | Cota efêmera, rotação, envio a coletor externo |
| Erro "too many open files" ou conexão recusada sob carga | Elevar limite de descritores; reutilizar conexões; vazamento de descritores? |
| Falhas de conexão de saída com esgotamento de portas efêmeras (muitos sockets em espera de fechamento) | Agrupamento/reuso de conexões, ampliar faixa de portas, distribuir origens |
| Falha ao criar processo ou thread ("recurso temporariamente indisponível") com memória sobrando | Limite de quantidade de processos do grupo ou do usuário; elevar teto e checar vazamento de threads |
| Valores copiados de outro serviço ou de exemplo de documentação | Medir; ajustar à carga real |
| Limites definidos no manifesto, mas o runtime ignora (versão antiga, detecção desativada) | Testar leitura dos limites no ambiente real; configurar explicitamente |
| Dimensionamento só pelo uso médio de 24 h | Usar percentil alto no pico e janelas sazonais |
| Sonda de vivacidade falha durante pico e reinicia a carga | Sonda leve, tolerante, sem depender de processamento pesado; ver verificações de saúde |

## Exemplo agnóstico

Declaração de recursos de um serviço de API com runtime de coleta automática de lixo, em esquema neutro (valores ilustrativos, a serem substituídos por medição):

```
carga: api-pedidos
  contêiner principal:
    memória:      reserva = 1536 MiB   limite = 1536 MiB    # igual: não compressível
    processador:  reserva = 1000 m     limite = (ausente)   # peso na contenção, sem cota
    armazenamento efêmero: reserva = 256 MiB  limite = 512 MiB
    limites de SO: arquivos abertos = 65536 ; processos/threads = 4096
  runtime da linguagem:
    heap máximo     = 65% do limite de memória  (~1000 MiB)
    processadores visíveis = 2   # fixado; coerente com a reserva de 1000 m
    threads de coleta/trabalho derivadas dos 2 processadores
  classe resultante: elástica (processador sem limite)  # decisão explícita de latência
```

Procedimento de dimensionamento a partir de dados:

```
função dimensionar(carga, janela = 14 dias incluindo pico semanal):
  uso_mem_pico  = percentil(99, memoria_trabalho(carga, janela))
  mem_nativa    = estimar(pilhas + buffers + mapeamentos + overhead_runtime)
  limite_mem    = arredondar_acima((uso_mem_pico + mem_nativa) * 1.2)
  reserva_mem   = limite_mem

  uso_cpu_p95   = percentil(95, uso_cpu(carga, janela))
  reserva_cpu   = arredondar_acima(uso_cpu_p95 * 1.1)
  se carga é sensível a latência:
      limite_cpu = ausente
  senão se exige teto:
      limite_cpu = arredondar_para_inteiro(max(uso_cpu_pico_p99 * 1.5, reserva_cpu * 2))

  validar: razao_estrangulamento < 1%  e  mortes_por_falta_de_memoria == 0
  reavaliar a cada 4 semanas ou em mudança de versão/tráfego
```

Alarmes mínimos: razão de períodos estrangulados acima de 5% por 10 minutos; qualquer morte por falta de memória; uso de descritores acima de 80% do teto; uso de memória de trabalho acima de 90% do limite por 5 minutos.

## Referências

**Livros**

- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, 2ª ed., caps. 6 (CPUs), 7 (Memory) e 11 (Cloud Computing) — https://www.brendangregg.com/systems-performance-2nd-edition-book.html — embasa: método de análise por utilização, saturação e erros aplicado a processador e memória; controles de recurso em contêineres e estrangulamento (a página oficial lista capítulos e escopo; texto dos capítulos **não aberto: citado por conhecimento consolidado**, capítulos 6, 7 e 11; as regras de estrangulamento e falta de memória estão confirmadas nas fontes abertas abaixo).
- Marko Lukša, *Kubernetes in Action*, cap. 14 (Managing pods' computational resources) — https://livebook.manning.com/book/kubernetes-in-action/chapter-14 — embasa: reserva e limite por contêiner somados por pod, classes de QoS, valores padrão e cotas por espaço de nomes (aberto o sumário e a introdução do capítulo; texto integral não aberto).

**Artigos/papers**

- Verma et al., *Large-scale cluster management at Google with Borg* (EuroSys 2015), seções "Resource reclamation" e "Performance isolation" — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/43438.pdf (página do resumo: https://research.google/pubs/large-scale-cluster-management-at-google-with-borg/) — embasa: recursos compressíveis x não compressíveis, ordem de encerramento por prioridade, estrangulamento favorecendo cargas sensíveis a latência, reserva dinâmica por estimativa de uso e recuperação de folga.

**Blogs**

- Indeed Engineering, *Unthrottled: How a Valid Fix Becomes a Regression* e *Unthrottled: Fixing CPU Limits in the Cloud* — https://engineering.indeedblog.com/blog/2019/12/unthrottled-fixing-cpu-limits-in-the-cloud/ e https://engineering.indeedblog.com/blog/2019/12/cpu-throttling-regression-fix/ — embasa: mecânica da cota por período, métrica de razão de períodos estrangulados, defeito de fatias de cota por processador, mitigações (cota inteira, monitorar, atualizar kernel).
- Google Cloud, *Kubernetes best practices: Resource requests and limits* — https://cloud.google.com/blog/products/containers-kubernetes/kubernetes-best-practices-resource-requests-and-limits — embasa: compressível x não compressível, nó sobrecomprometido, ordem de morte por memória, recomendações de definir em todo contêiner e usar cotas e padrões por espaço de nomes.
- The Go Blog, *Container-aware GOMAXPROCS* — https://go.dev/blog/container-aware-gomaxprocs — embasa: limite de processador como teto de vazão e não de paralelismo, pausa de até o fim do período, relação entre paralelismo do runtime e cota, preferência por limite coerente ou definição explícita do paralelismo.

**Sites/guias de referência**

- Documentação do Kubernetes, *Resource Management for Pods and Containers* — https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ — embasa: reserva usada pelo agendador, limite imposto pelo kernel, estrangulamento de processador, morte reativa por memória, páginas enormes não sobrecomprometíveis, limite sem reserva vira reserva.
- Documentação do Kubernetes, *Pod Quality of Service Classes* — https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/ — embasa: critérios das classes Guaranteed, Burstable e BestEffort e ordem de despejo.
- Documentação do Kubernetes, *Node-pressure Eviction* — https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/ — embasa: sinais de despejo, limiares brandos e duros, graça zero no limiar duro, despejo ignora orçamentos de disrupção, ordem de despejo e caso das cargas dentro da reserva.
- Documentação do núcleo Linux, *Control Group v2* — https://docs.kernel.org/admin-guide/cgroup-v2.html — embasa: peso e cota de processador, proteção mínima/baixa e limites alto/máximo de memória, encerramento em grupo, eventos de memória, limite de processos, informações de pressão, período padrão de 100 ms na cota de processador.
- Documentação do Oracle JDK 21, comando `java` (container support, `ActiveProcessorCount`) — https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html — embasa: detecção automática de memória e processadores do contêiner e opção de sobrescrever o número de processadores usados no dimensionamento de pools; os percentuais padrão de heap (25% do limite) **não aparecem no trecho aberto**: citados por conhecimento consolidado.
- Manual do Linux, `getrlimit(2)` — https://man7.org/linux/man-pages/man2/getrlimit.2.html — embasa: limites de descritores e de processos, limite brando x duro, herança por fork e exec.
- Documentação do núcleo Linux, *IP Sysctl* — https://www.kernel.org/doc/html/latest/networking/ip-sysctl.html — embasa: faixa padrão de portas efêmeras, tempo de espera de fim de conexão, fila de escuta.
