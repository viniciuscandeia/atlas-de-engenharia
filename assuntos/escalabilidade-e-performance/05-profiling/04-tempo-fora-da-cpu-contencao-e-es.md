---
assunto: "escalabilidade-e-performance"
topico: "05-profiling/04-tempo-fora-da-cpu-contencao-e-es"
resumo: "Perfis de tempo fora da CPU, de tempo de relógio, de contenção de locks e de E/S: o que medem, como coletar com custo controlado, como filtrar ruído e como achar quem causa a espera."
quando_ler: "ao investigar latência alta com CPU ociosa, vazão que não escala com mais núcleos, suspeita de contenção de lock ou de espera por E/S"
relacionados: [escalabilidade-e-performance/05-profiling/01-escolha-do-perfil-e-fluxo-de-trabalho, escalabilidade-e-performance/05-profiling/02-amostragem-instrumentacao-vieses-e-pilhas, escalabilidade-e-performance/05-profiling/03-flame-graphs-leitura-e-variacoes, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, banco-de-dados/13-locks-e-contencao-no-banco, concorrencia-e-estado, observabilidade-e-operacao]
---
# Tempo fora da CPU, contenção e E/S

## Conceitos

**Tempo fora da CPU.** Tempo em que uma thread está bloqueada, fora da CPU: esperando E/S, um lock, um temporizador, paginação ou simplesmente uma vaga na fila de execução. Um perfil de CPU não enxerga nada disso. Qualquer saída da CPU durante o tratamento síncrono de uma requisição vira latência, seja qual for a causa; o perfil fora da CPU captura todos os tipos de espera de qualquer aplicação de uma vez, porque observa o agendador, e não funções específicas.

**Como medir.**

- **Rastreamento de trocas de contexto:** registra o instante em que a thread sai da CPU e calcula a duração quando ela volta, com a pilha. É exato, e o custo cresce com a taxa de trocas.
- **Amostragem de tempo de relógio:** amostra todas as threads em intervalos regulares, no estado em que estiverem. O filtro por estado separa o que executa do que espera.
- **Princípio útil:** a pilha de uma thread bloqueada não muda enquanto ela espera. Uma captura ao fim da espera descreve a espera inteira.
- **Resumo na origem:** agregar por pilha dentro do núcleo do sistema, sem exportar cada evento, baixa muito o custo. Não elimina; estimar antes de produção.

**Custo e ruído.**

- Em uma máquina de 16 núcleos, amostragem de CPU gera em torno de 1,6 mil amostras por segundo. Rastrear trocas de contexto pode gerar de 100 mil a 1 milhão de eventos por segundo, valores indicados pelo autor da fonte como ordem de grandeza.
- Gravar cada evento em arquivo se torna problemático antes de 100 mil eventos por segundo, com CPU extra e eventos perdidos.
- Threads de pool esperando trabalho dominam o gráfico por existirem em grande número e estarem sempre bloqueadas; o filtro correto é o caminho síncrono da requisição (por exemplo, o tempo dentro de um comando de banco).
- Muitas threads bloqueiam em paralelo: a soma de tempos pode passar de centenas de segundos em um perfil de 30 segundos. A largura é tempo, não amostras.
- Com CPUs saturadas, o tempo fora da CPU inclui a espera na fila de execução.
- Trocas involuntárias (preempção) geram pilhas sem sentido; filtrar pelo estado de espera ininterrupta quando a pergunta é E/S.
- A pilha de quem bloqueia nem sempre explica a espera. A causa pode estar em quem **acordou** a thread: o perfil de despertar mostra a pilha de quem a liberou, e o perfil combinado (bloqueio mais despertar) mostra as duas. Se quem despertou também estava bloqueado, a cadeia continua e uma pilha só não basta.

**Perfil de contenção de locks.** Mede quanto tempo as threads esperam por um lock e a quem atribuir. Duas leituras convivem nas implementações:

- **Perfil de bloqueio:** tempo acumulado bloqueado em primitivas de sincronização (locks, variáveis de condição, esperas de grupo, canais), com a pilha de onde o bloqueio ocorreu.
- **Perfil de contenção:** tempo acumulado de espera de outras threads em um lock, com a pilha no fim da seção crítica (onde o lock é liberado). Um lock mantido por 1 segundo com 5 threads esperando contabiliza 5 segundos de contenção. Mostra **quem segura** o lock por tempo demais, enquanto o perfil de bloqueio mostra **quem espera**.
- Ambos dependem de taxa de amostragem configurável e, em geral, vêm desligados por padrão por custo.
- Espera ativa (spin) aparece como CPU alta e não como bloqueio: uma utilização alta sem progresso pode ser contenção.

**Perfil de E/S.** É o perfil fora da CPU restrito às esperas de E/S, com a pilha da aplicação, mais, quando necessário, a latência do dispositivo medida separadamente. O perfil responde "qual código espera e por quê"; a latência interna do dispositivo e da fila é outra camada ([observabilidade-e-operacao](../../observabilidade-e-operacao/)).

**Perfil de pilhas de tarefas.** Instantâneo da pilha de todas as threads ou tarefas leves. Muitas tarefas com a mesma pilha, em espera, indicam gargalo ou vazamento de tarefas. Útil quando o sistema parece parado.

## Regras

1. **DEVE** usar perfil fora da CPU (ou de tempo de relógio) quando a latência é alta e a CPU não está saturada. Porque: o perfil de CPU só vê a thread executando.
2. **DEVE** filtrar o perfil ao caminho síncrono da requisição e excluir threads ociosas de pool. Porque: sem o filtro, a espera por trabalho domina a largura e esconde as esperas que atrasam usuários.
3. **DEVE** resumir por pilha na origem (no núcleo ou no agente) em vez de exportar cada evento. Porque: a taxa de trocas de contexto é de ordens de grandeza maior que a de amostragem e perde eventos se escrita em arquivo.
4. **DEVE** estimar a sobrecarga com coleta curta antes de produção e limitar a duração. Porque: o custo cresce com a taxa de trocas, que depende da carga.
5. **DEVE** garantir pilhas completas antes de coletar (ponteiro de quadro ou equivalente) ([02](./02-amostragem-instrumentacao-vieses-e-pilhas.md)). Porque: os caminhos de espera passam por bibliotecas de baixo nível, e os quadros desconhecidos são mais frequentes aí.
6. **DEVE** ler a largura do perfil fora da CPU como tempo acumulado de todas as threads, e comparar com a duração real da coleta e com o número de threads. Porque: esperas paralelas somam mais que o relógio.
7. **DEVE** usar perfil de despertar quando a pilha de bloqueio não explica a espera. Porque: a causa pode estar na thread que libera.
8. **DEVERIA** combinar o perfil fora da CPU com o de CPU em um só diagnóstico. Porque: dá o tempo inteiro da thread.
9. **DEVERIA** habilitar perfis de contenção e de bloqueio sob demanda, com taxa moderada, e não deixá-los sempre ligados com taxa alta. Porque: não são gratuitos e costumam vir desligados.
10. **DEVERIA** distinguir "quem espera" (perfil de bloqueio) de "quem segura" (perfil de contenção) e ler os dois quando há lock quente. Porque: a correção costuma estar em reduzir a seção crítica de quem segura.
11. **EVITAR** diagnosticar contenção só por CPU alta ou só por CPU baixa. Porque: espera ativa dá CPU alta, bloqueio dá CPU baixa.
12. **EVITAR** tratar um quadro largo de espera em chamada de rede como defeito do código local. Porque: pode ser latência do outro serviço; passe ao rastreamento distribuído.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Latência alta, CPU ociosa | Perfil fora da CPU filtrado ao caminho da requisição | Se a CPU está saturada, perfil de CPU e filtrar espera na fila de execução |
| Vazão não sobe com mais threads | Perfil de contenção e de bloqueio | Se há espera ativa, olhar CPU com baixa instrução por ciclo |
| Muitos eventos de troca de contexto e carga alta | Resumir na origem com amostragem em tempo de relógio | Se a taxa é baixa, rastrear trocas exatas |
| A pilha de bloqueio não explica | Perfil de despertar ou combinado | Se o despertador também espera, seguir a cadeia de despertares |
| Muitas pilhas idênticas esperando | Instantâneo de pilhas de tarefas | Se crescem ao longo do tempo, tratar como vazamento de tarefas |
| Suspeita de E/S de disco ou de rede | Perfil fora da CPU com estado de E/S | Se a causa é o dispositivo, medir latência do dispositivo ([observabilidade-e-operacao](../../observabilidade-e-operacao/)) |
| Esperas em consulta ao banco | Plano e locks no banco ([13-locks-e-contencao-no-banco](../../banco-de-dados/13-locks-e-contencao-no-banco.md)) | Se a espera é de conexões, ver pool |

## Checklist

**Ao planejar**

- [ ] O sintoma é latência sem CPU saturada, ou escalabilidade ruim com mais núcleos.
- [ ] Existe filtro para o caminho síncrono da requisição e exclusão de threads ociosas.
- [ ] As pilhas funcionam em bibliotecas de baixo nível (ponteiro de quadro).
- [ ] O resumo é feito na origem e há coleta curta de estimativa de custo.
- [ ] Perfis de contenção e de bloqueio podem ser ligados e desligados sem reiniciar.

**Ao revisar**

- [ ] A largura foi lida como tempo acumulado de todas as threads, comparado ao relógio.
- [ ] O perfil de despertar foi consultado onde a pilha de bloqueio era insuficiente.
- [ ] O perfil de contenção (quem segura) foi cruzado com o de bloqueio (quem espera).
- [ ] Ruído de pools ociosos, preempção e espera em fila de execução foi separado.
- [ ] Espera por serviço externo foi encaminhada ao rastreamento distribuído.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Latência alta com CPU a 15% e investigação só com perfil de CPU | Perfil fora da CPU e de contenção |
| Gráfico fora da CPU dominado por threads de pool "esperando trabalho" | Filtrar ao caminho síncrono da requisição |
| Todos os eventos de troca de contexto gravados em arquivo | Resumir por pilha na origem |
| "Esperou 400 s em uma coleta de 30 s, o perfil está errado" | Somar tempos de threads em paralelo; comparar com contagem de threads |
| Otimizar o quadro de espera sem ver quem acorda | Coletar perfil de despertar |
| Perfil de contenção ligado com taxa máxima permanentemente | Taxa moderada ou ligar sob demanda |
| CPU alta sem progresso atribuída ao algoritmo | Verificar espera ativa e contenção |

## Exemplo agnóstico

```
// Rastreamento de espera resumido na origem (ideia, não API)
ao sair_da_cpu(thread):
    inicio[thread] = agora()

ao voltar_para_cpu(thread):
    se estado_anterior(thread) == ESPERA_VOLUNTARIA e dentro_do_caminho_da_requisicao(thread):
        pilha = capturar_pilha(thread)                  // não muda enquanto espera
        acumulado[pilha] += agora() - inicio[thread]    // tempo, não amostras

ao fim_da_coleta(duracao):
    para cada (pilha, tempo) em acumulado ordenado por tempo:
        imprimir(pilha, tempo, tempo / (duracao * n_threads_requisicao))

// Contenção: atribuir ao fim da seção crítica
ao liberar(lock, tempo_total_de_espera_dos_demais):
    contencao[pilha_atual()] += tempo_total_de_espera_dos_demais   // 1 s x 5 espera = 5 s
```

## Referências

**Livros**

- Brendan Gregg, *BPF Performance Tools: Linux System and Application Observability*, caps. 6 (CPUs), 8 (File Systems), 9 (Disk I/O) e 13 (Applications) — https://www.brendangregg.com/bpf-performance-tools-book.html — embasa: existência de cobertura de rastreamento de CPU, E/S e aplicações, com ressalvas de produção (apenas a página oficial e o sumário foram lidos).

**Artigos/papers**

- Google-Wide Profiling (Ren et al., IEEE Micro, 2010) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/36575.pdf — embasa: perfis de contenção de locks coletados como parte do perfil contínuo, junto com tempo de CPU e de relógio e alocação.

**Blogs**

- Brendan Gregg, *Linux eBPF Off-CPU Flame Graph* — https://www.brendangregg.com/blog/2016-01-20/ebpf-offcpu-flame-graph.html — embasa: ordem de grandeza de eventos (1,6 mil amostras por segundo contra 100 mil a 1 milhão de eventos), problemas de gravar eventos em arquivo, ruído de esperas ociosas, soma de esperas paralelas, limitação da pilha de bloqueio sozinha.
- Brendan Gregg, *Linux Wakeup and Off-Wake Profiling* — https://www.brendangregg.com/blog/2016-02-01/linux-wakeup-offwake-profiling.html — embasa: perfil de despertar e combinado, limite quando o despertador também espera.
- Brendan Gregg, *CPU Utilization is Wrong* — https://www.brendangregg.com/blog/2017-05-09/cpu-utilization-is-wrong.html — embasa: laços de espera ativa e ciclos parados contam como CPU ocupada.

**Sites/guias de referência**

- Brendan Gregg, *Off-CPU Analysis* — https://www.brendangregg.com/offcpuanalysis.html — embasa: tempo bloqueado, métodos de medição, princípio de captura única da pilha, fila de execução, trocas involuntárias, filtro do caminho da requisição.
- Documentação do pacote de perfis da linguagem Go (`runtime/pprof`) — https://pkg.go.dev/runtime/pprof — embasa: perfil de bloqueio versus perfil de contenção, atribuição ao fim da seção crítica, exemplo de 1 s com 5 esperando, perfil de pilhas de tarefas.
- Documentação de diagnósticos da linguagem Go — https://go.dev/doc/diagnostics — embasa: perfis de bloqueio e contenção desligados por padrão, interferência entre perfis.
