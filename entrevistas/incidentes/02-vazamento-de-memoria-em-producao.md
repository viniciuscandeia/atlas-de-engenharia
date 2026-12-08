---
categoria: incidentes
slug: vazamento-de-memoria-em-producao
titulo: "A memória do serviço só cresce até o OOM: como você encontra o vazamento?"
dificuldade: pleno
frequencia: alta
atlas: [escalabilidade-e-performance/05-profiling/05-memoria-alocacao-retencao-e-vazamentos, observabilidade-e-operacao/20-debugging-em-producao, observabilidade-e-operacao/18-gestao-de-incidentes, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, observabilidade-e-operacao/13-principios-de-alertas, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes]
---

# A memória do serviço só cresce até o OOM: como você encontra o vazamento?

## Cenário

Um serviço de API (12 réplicas num cluster Kubernetes, limite de 2 GiB por pod) é reiniciado pelo orquestrador a cada 10 a 14 horas com status `OOMKilled` (código de saída 137). O gráfico de memória de cada pod é um "dente de serra" que não volta ao piso: sobe devagar, a latência p99 piora nas últimas horas (a coleta de lixo passa a rodar quase o tempo todo) e o pod morre. Cada morte derruba as requisições em andamento e, como as réplicas nasceram juntas, elas tendem a morrer juntas, o que vira indisponibilidade parcial. A pergunta do entrevistador: "o que você faz, e em que ordem?"

## Perguntas a fazer

- Quando começou? Coincide com um deploy, mudança de configuração, nova feature flag ou aumento de tráfego? (O diff do último release é a primeira hipótese.)
- O crescimento é proporcional ao tráfego ou acontece também de madrugada, sem requisições? (Proporcional a requisições sugere retenção por requisição; crescimento sem tráfego sugere timer, cache ou thread de fundo.)
- Qual memória cresce: heap da linguagem, memória nativa (fora do heap), `rss` do processo ou só o cache de páginas do contêiner? (`container_memory_working_set_bytes` é o que o Kubernetes usa para matar.)
- Todas as réplicas crescem à mesma taxa? (Só uma réplica crescendo aponta para dado ou tenant específico, não para código.)
- Qual runtime (JVM, Go, Node, Python, .NET)? Define as ferramentas de diagnóstico.
- Há limite de memória do processo (`-Xmx`, `GOMEMLIMIT`, `--max-old-space-size`) coerente com o limite do contêiner?

## Mitigação imediata

Mitigar antes de achar a causa. A ordem que eu seguiria:

1. **Preservar evidência antes de reiniciar.** Tire uma réplica (viva, com memória alta, mas ainda não morrendo) do balanceador e capture a evidência: histograma de classes ou heap dump (ver Diagnóstico). Reiniciar tudo sem coletar nada joga fora a única prova do vazamento.
2. **Reversão, se houver correlação com um deploy.** É a mitigação mais barata e a que mais confirma a hipótese: se a memória para de crescer após o rollback, o diff do release contém o vazamento.
3. **Reinício controlado e escalonado.** Programe reinícios rolantes das réplicas antes do OOM (por exemplo, a 80% do limite), uma por vez, respeitando `PodDisruptionBudget`, para que não morram juntas. É um curativo (`pm2 --max-memory-restart` e equivalentes são o mesmo tipo de paliativo), nunca a correção.
4. **Ganhar tempo com capacidade.** Subir temporariamente o limite de memória e o número de réplicas espalha a carga e alonga o intervalo entre mortes. Se a causa for um vazamento, o crescimento continua; só ganhamos horas.
5. **Desabilitar a funcionalidade suspeita** por feature flag, se já houver candidata.
6. **Comunicar** no canal de incidente: impacto, mitigação em andamento, próxima atualização em 30 minutos (papéis e ritmo na gestão de incidentes).

## Diagnóstico

Primeiro confirme que é vazamento e não subdimensionamento ou cache legítimo: sob carga estável, o **conjunto vivo** (memória em uso depois de uma coleta completa) continua subindo sem platô. Se o conjunto vivo estabiliza, o problema é limite baixo demais, não vazamento.

Hipóteses ordenadas por probabilidade, com o sinal que confirma cada uma:

| # | Hipótese | Sinal que confirma |
|---|---|---|
| 1 | Coleção ou cache sem limite (mapa estático, memoização, fila em memória) | Heap dump: um `Map`/`List` domina a retenção; contagem de entradas cresce linearmente; `evicted_keys`/tamanho do cache sem teto |
| 2 | Listener, callback ou timer registrado por requisição e nunca removido | Comparação de dois heap snapshots mostra crescimento de `closure`/`EventEmitter` (Node) ou de lambdas/observers (JVM); `process.listenerCount(...)` sobe |
| 3 | Recurso não fechado (conexão, stream, arquivo, resposta HTTP) | Contagem de descritores (`ls /proc/<pid>/fd \| wc -l`, `lsof -p`) ou de objetos de conexão sobe junto |
| 4 | `ThreadLocal`/contexto preso a threads de pool, ou goroutines presas | JVM: heap dump com `ThreadLocalMap` retendo; Go: `/debug/pprof/goroutine` com milhares de goroutines no mesmo ponto de bloqueio, `runtime.NumGoroutine()` subindo |
| 5 | Cardinalidade explosiva em métricas/labels ou logs com contexto acumulado | Séries do cliente de métricas crescem; objetos de registro de métricas dominam o heap |
| 6 | Vazamento nativo (fora do heap): biblioteca JNI, buffers diretos, fragmentação do alocador | `rss` sobe e o heap não; NMT (`-XX:NativeMemoryTracking`) ou `pmap -x` mostram regiões anônimas crescendo |
| 7 | Limite de contêiner incoerente com o do runtime (ex.: `-Xmx` igual ao limite do pod, sem folga para metaspace, threads e buffers) | Heap abaixo do teto, mas `working_set` bate no limite e o pod morre; ajuste de `-XX:MaxRAMPercentage` resolve |

**Passo a passo prático**

1. Confirmar e localizar o tipo de memória no Prometheus: `container_memory_working_set_bytes` (o que mata), `process_resident_memory_bytes`, e a métrica do runtime (`jvm_memory_used_bytes{area="heap"}`, `go_memstats_heap_inuse_bytes`, `nodejs_heap_size_used_bytes`). Heap sobe junto com `working_set` = vazamento no heap; só o `working_set` sobe = nativo.
2. Olhar a coleta de lixo. Na JVM, `-Xlog:gc*` mostrando coletas completas repetidas que recuperam quase nada (`45M->45M`) indicam o conjunto vivo cheio. Ver o tempo de pausa crescer é o sintoma de "espiral de morte da coleta" descrito no livro de SRE do Google (memória cheia, coleta mais frequente, menos CPU para requisições, mais memória retida em filas).
3. **Comparar dois instantâneos separados no tempo** (o método que funciona em qualquer runtime; um instantâneo isolado quase nunca basta):
   - JVM: `jcmd <pid> GC.class_histogram filename=h1.txt`, esperar 30 minutos sob carga, repetir (`h2.txt`) e comparar as classes que mais cresceram. Para achar quem segura os objetos, `jcmd <pid> GC.heap_dump filename=dump.hprof` e abrir no Eclipse MAT (árvore de dominadores e "caminho até as raízes do GC"). Para vazamentos intermitentes, JFR contínuo (`-XX:StartFlightRecording`, overhead abaixo de 1%) com `jcmd <pid> JFR.dump path-to-gc-roots=true` e `jfr print --events OldObjectSample`. Deixe `-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps` ligado de antemão.
   - Go: `curl -s localhost:6060/debug/pprof/heap > h1.pb.gz`, esperar, repetir, e `go tool pprof -base h1.pb.gz h2.pb.gz` mostra só o que cresceu entre as duas coletas (`-inuse_space`); `goroutine` profile para vazamento de goroutines.
   - Node: `v8.writeHeapSnapshot()` em rota autenticada, dois snapshots com 30 minutos de intervalo e a visão "Comparison" do Chrome DevTools ordenada por delta; seguir a cadeia de retentores até a raiz.
4. Do objeto retido ao código: procurar quem o aloca e quem o referencia (`.on(`/`addListener(`, `static Map`, `ThreadLocal`, `ConcurrentHashMap` sem remoção, `setInterval` nunca limpo).
5. Reproduzir: teste de carga local ou em homologação com o mesmo padrão de requisição por 30 a 60 minutos, medindo o conjunto vivo; só considerar causa achada quando a correção estabilizar o gráfico.

## Causas raiz comuns

- **Cache/memoização sem política de evicção**: o clássico. Um `HashMap` estático indexado por ID de usuário ou por URL cresce com a cardinalidade das chaves.
- **Listeners presos a objetos de vida longa**: um registro por requisição em `process`, em um `EventEmitter` global ou num barramento de eventos retém o fechamento (e tudo que ele captura) para sempre. Um passo a passo público de depuração em Node tem exatamente este caso: um middleware de log registrava `process.on('uncaughtException', ...)` a cada requisição, e o heap foi de cerca de 80 MB a cerca de 480 MB em 8 horas até o OOM; a correção foi registrar um único handler na inicialização.
- **Recursos não liberados** (conexões, streams, respostas HTTP, timers).
- **Contexto por thread que nunca é limpo** em pools de threads (`ThreadLocal`, MDC de log).
- **Biblioteca de terceiros com vazamento** (já causou indisponibilidade em postmortems públicos).
- **Filas internas sem limite**: produtor mais rápido que o consumidor transforma um buffer "temporário" em memória infinita.
- **Metaspace/classloader** em hot reload ou geração dinâmica de classes (a mensagem do `OutOfMemoryError` diz qual pool esgotou: `Java heap space` vs `Metaspace`).

## Solução recomendada

**Decisão**: tratar como vazamento de retenção no heap até prova em contrário, achar o *retentor* por comparação de dois instantâneos, corrigir na origem com limite explícito de vida e de tamanho, e provar a correção com um teste de imersão (soak) que verifique que o conjunto vivo estabiliza. Reiniciar periodicamente fica como rede de segurança, nunca como solução.

```mermaid
flowchart TD
    A["Alerta: working_set projetado > limite em 4 h"] --> B{"Correlaciona com deploy?"}
    B -- sim --> C["Rollback e confirmar platô"]
    B -- não --> D["Isolar 1 réplica fora do balanceador"]
    C --> D
    D --> E["2 instantâneos 30 min depois: histograma, pprof ou heap snapshot"]
    E --> F["Delta por tipo/classe e cadeia de retentores"]
    F --> G["Localizar alocação e referência no código"]
    G --> H["Corrigir: limite de tamanho, TTL, remoção de listener, close"]
    H --> I["Teste de imersão: conjunto vivo estável por 2 h+"]
    I --> J["Deploy gradual e vigiar a curva"]
```

Exemplo de correção para a causa mais comum (cache sem teto), em Java com Caffeine como cache com evicção:

```java
// Antes: cresce com a cardinalidade de userId e nunca libera.
private static final Map<String, Profile> CACHE = new ConcurrentHashMap<>();

// Depois: tamanho máximo, expiração e métricas expostas.
private final Cache<String, Profile> cache = Caffeine.newBuilder()
        .maximumSize(50_000)               // teto por número de entradas
        .expireAfterWrite(Duration.ofMinutes(10))
        .recordStats()                     // hit rate e evictions viram métricas
        .build();
```

O equivalente para o caso do listener é registrar o tratador uma vez na inicialização e, quando precisar de um por requisição, usar `once()`/`removeListener` no evento de término (`res.on('finish')`, cujo objeto é coletado com a requisição).

Detalhes que diferenciam uma resposta sênior:

- Dimensione o limite do runtime abaixo do limite do contêiner (por exemplo, `-XX:MaxRAMPercentage=70`) para sobrar espaço a metaspace, pilhas de threads e buffers; sem isso o kernel mata o processo antes de o runtime lançar `OutOfMemoryError` e você perde o heap dump automático.
- Em Go, `GOMEMLIMIT` faz o coletor trabalhar mais antes de estourar o contêiner.
- Cuidado com o que o dump contém: dados pessoais e segredos. Grave em volume com acesso restrito e apague depois.

## Prevenção

- **Alerta de tendência, não de limiar**: `predict_linear(container_memory_working_set_bytes[6h], 4*3600) > limite` avisa horas antes do OOM; complementar com `kube_pod_container_status_last_terminated_reason{reason="OOMKilled"}` e reinícios acima de zero por dia. Alertar sobre sintoma (pausas de coleta, `p99`) além da causa.
- **Teste de imersão (soak test)** de 1 a 2 horas na esteira para serviços críticos, falhando o build se o conjunto vivo crescer acima de um limite entre a primeira e a última hora.
- **Profiling contínuo** (JFR contínuo, pprof coletado periodicamente) para ter a linha do tempo de alocação *antes* do incidente.
- **Padrões de revisão**: todo cache tem tamanho máximo e TTL; todo `on(`/`subscribe` tem o `off` correspondente; toda fila interna tem capacidade limitada com política de descarte; todo recurso abre em `try-with-resources`/`defer`.
- **Guardrails operacionais**: limites de memória definidos e coerentes, `PodDisruptionBudget`, coleta automática de dump no OOM, alerta sobre contagem de listeners/goroutines/descritores.
- **Postmortem sem culpados**, com ação de prevenção rastreada.

## Erros comuns

- Reiniciar tudo de uma vez e perder a evidência (ou reiniciar por cron e declarar o incidente resolvido).
- Aumentar o limite de memória como "correção". O vazamento continua; só muda o horário do OOM.
- Analisar um único heap dump em vez de comparar dois: tudo parece "grande" e nada se destaca.
- Confundir uso alto de memória com vazamento: sem olhar o conjunto vivo pós-coleta, qualquer cache legítimo parece um problema.
- Ignorar memória nativa e fora do heap (buffers diretos, JNI) quando o heap está normal.
- Tirar o dump em produção sem isolar a réplica: a pausa de segundos do dump em uma instância no tráfego causa timeouts.
- Dizer "é o coletor de lixo". O coletor só libera o que não tem referência; vazamento é referência esquecida.

## Follow-ups do entrevistador

- **E se o crescimento for de 2 MB/hora e o pod só morre a cada duas semanas?** → Mesmo método, só que com janelas maiores: comparação de instantâneos separados por dias ou JFR/profiling contínuo. A taxa lenta sugere um vazamento por evento raro (erro, reconexão) e não por requisição; correlacione com logs de erro.
- **O heap está estável, mas o pod morre por OOM. E agora?** → Memória fora do heap: NMT na JVM, `pmap -x` em duas amostras, buffers diretos, bibliotecas nativas, número de threads (cada pilha custa memória). Verifique também se `-Xmx` está colado no limite do contêiner.
- **Como depurar sem acesso ao pod de produção?** → Rotas administrativas autenticadas para gerar snapshot, `kubectl debug` com contêiner efêmero, JFR/pprof contínuo enviados a um armazenamento central, e dump automático no OOM para um volume.
- **Qual o risco de tirar um heap dump?** → Pausa do processo proporcional ao tamanho do heap, espaço em disco igual ao heap e dados sensíveis no arquivo. Por isso: réplica isolada do balanceador, volume dedicado, retenção curta.
- **Como saber que a correção funcionou?** → O conjunto vivo pós-coleta estabiliza sob carga equivalente por um período várias vezes maior que o intervalo antigo entre OOMs, e o alerta de tendência silencia.

## Ligações com o Atlas

- [Memória: alocação, retenção e vazamentos](../../assuntos/escalabilidade-e-performance/05-profiling/05-memoria-alocacao-retencao-e-vazamentos.md): como ler perfis de memória e distinguir alocação de retenção.
- [Debugging em produção](../../assuntos/observabilidade-e-operacao/20-debugging-em-producao.md): coletar evidência em produção com segurança e baixo impacto.
- [Gestão de incidentes](../../assuntos/observabilidade-e-operacao/18-gestao-de-incidentes.md): papéis, severidade e comunicação durante a mitigação.
- [Eficiência de processamento e memória no processo](../../assuntos/escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria.md): alocação, coleta de lixo e pressão de memória dentro do processo.
- [Falhas em cascata, sobrecarga e metaestabilidade](../../assuntos/resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md): por que réplicas que morrem juntas sobrecarregam as vizinhas.
- [Princípios de alertas](../../assuntos/observabilidade-e-operacao/13-principios-de-alertas.md): alertar sobre tendência e sintoma em vez de limiar fixo.
- [Políticas de evicção e dimensionamento de cache](../../assuntos/escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache.md): limites de tamanho e TTL para o cache que mais vaza.
- [Postmortem e aprendizado com incidentes](../../assuntos/observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes.md): transformar o incidente em ações de prevenção.

## Referências

**Livros**
- Google SRE, *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: esgotamento de memória, "espiral de morte" da coleta de lixo, caches menores gerando mais carga nos backends.

**Blogs**
- paradane, "Debugging a Production Memory Leak: A Step-by-Step Walkthrough" (dev.to) — https://dev.to/paradane/debugging-a-production-memory-leak-a-step-by-step-walkthrough-42dn — embasa: confirmar o vazamento, snapshots comparados no DevTools, cadeia de retentores até `EventEmitter`, listener por requisição, números de heap citados.
- Akhil Mittal, "Scenario-Based Debugging Interview Questions for SRE" (dev.to) — https://dev.to/akhil_mittal/scenario-based-debugging-interview-questions-for-sre-1ol2 — embasa: roteiro de OOM em pods (`kubectl top pods`, limites vs requests, heap dump com `jmap`, acompanhar após o redeploy).
- Dev Atlas, "Production Engineering" — https://atypicalesper.github.io/dev-atlas/engineering/08-system-design/03-sde3-senior-topics/02-production-engineering — embasa: causas comuns (listeners, mapas globais, closures, timers) e teste de carga de 30 minutos após a correção.

**Sites/guias de referência**
- Oracle, *Java Platform, Standard Edition Troubleshooting Guide*, "Troubleshoot Memory Leaks" — https://docs.oracle.com/en/java/javase/21/troubleshoot/troubleshooting-memory-leaks.html — embasa: `jcmd GC.class_histogram`/`GC.heap_dump`, JFR com `OldObjectSample`, NMT, `HeapDumpOnOutOfMemoryError`, mensagens de OOM por pool.
- The Go Authors, "Diagnostics" — https://go.dev/doc/diagnostics — embasa: perfil de heap e de goroutines, `net/http/pprof`, `runtime.NumGoroutine` para goroutines vazadas, uso de profiling em produção.
