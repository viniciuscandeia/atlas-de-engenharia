---
assunto: escalabilidade-e-performance
topico: 05-profiling/01-escolha-do-perfil-e-fluxo-de-trabalho
resumo: Como escolher o tipo de perfil a partir do sintoma (CPU alta, latência alta com CPU ociosa, memória crescendo, regressão) e o ciclo hipótese, perfil, mudança e nova medição.
quando_ler: ao receber um sintoma de desempenho e decidir qual perfil coletar, ao interpretar valores próprios e cumulativos de um perfil ou ao montar o roteiro de uma investigação de desempenho
relacionados: [escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/05-profiling/02-amostragem-instrumentacao-vieses-e-pilhas, escalabilidade-e-performance/05-profiling/03-flame-graphs-leitura-e-variacoes, escalabilidade-e-performance/05-profiling/04-tempo-fora-da-cpu-contencao-e-es, escalabilidade-e-performance/05-profiling/05-memoria-alocacao-retencao-e-vazamentos, observabilidade-e-operacao]
---
# Escolha do perfil e fluxo de trabalho

## Conceitos

**Perfil.** Conjunto de amostras em que cada amostra traz uma pilha de chamadas e um ou mais valores numéricos (tempo, contagem, bytes). O perfil atribui uma grandeza de consumo a trechos de código. Ele responde "onde" o recurso é gasto. Não responde "por que" aquele código é chamado, "quanto melhoraria" se fosse removido, nem "qual recurso limita o sistema". Essas perguntas vêm da metodologia de análise ([04-metodologias-de-analise-de-desempenho](../04-metodologias-de-analise-de-desempenho.md)) e da medição ([06-benchmarking-e-medicao-de-desempenho](../06-benchmarking-e-medicao-de-desempenho.md)).

**Grandezas que um perfil pode atribuir.**

| Perfil | Grandeza por pilha | Responde | Não enxerga |
|---|---|---|---|
| CPU (amostragem) | Amostras de tempo em que a thread estava executando | Quem consome ciclos | Tempo bloqueado; ciclos parados à espera de memória (contam como ocupados) |
| Tempo de relógio | Amostras de todas as threads, executando ou não | Onde o tempo de uma tarefa passa, somando CPU e espera | Distinção entre espera útil (pool ocioso) e espera que atrasa requisição, se não houver filtro |
| Fora da CPU | Tempo bloqueado entre sair e voltar à CPU | Por que a thread esperou (E/S, lock, temporizador, paginação, fila de execução) | Quem causou a espera, se a causa está em outra thread (exige pilha de despertar) |
| Contenção de locks | Tempo agregado de espera por lock, atribuído ao local de aquisição ou de liberação | Quais locks e quais seções críticas limitam o paralelismo | Esperas que não passam por lock instrumentado |
| E/S | Tempo ou volume de E/S por pilha | Quem gera e quem espera por E/S | Latência interna do dispositivo |
| Alocação | Bytes ou objetos alocados por pilha desde o início | Taxa de alocação por origem, custo de coleta de lixo | O que permanece vivo |
| Memória retida (em uso) | Bytes vivos por pilha de alocação no instante do perfil | Quem segura a memória agora, candidatos a vazamento | Quem ainda referencia o objeto |
| Pilhas de tarefas | Contagem de threads ou tarefas por pilha em um instante | Onde estão paradas muitas tarefas, vazamento de tarefas | Duração das esperas |
| Contadores de hardware | Eventos do processador (instruções, ciclos, faltas de cache) por pilha | Se a CPU ocupada está progredindo ou parada à espera de memória | Causa de software, se não houver pilha |

**Valor próprio e valor cumulativo.** O valor próprio de uma função é o que foi medido com ela no topo da pilha. O cumulativo soma o próprio e o de tudo que ela chamou. Função com próprio baixo e cumulativo alto delega o trabalho: o alvo está nos descendentes. Uma função recursiva conta uma vez por amostra no cumulativo. Pilhas truncadas por limite de profundidade fazem recursão profunda subcontar o cumulativo.

**Utilização de CPU não é trabalho útil.** A métrica de utilização conta como ocupado todo ciclo em que o processador não está na thread ociosa, inclusive ciclos parados à espera de memória e laços de espera ativa. Instruções por ciclo abaixo de 1 sugerem processador parado em memória (remédio: reduzir tráfego de memória, melhorar localidade). Acima de 1 sugerem limite por instruções (remédio: executar menos código, e o perfil de CPU ajuda). O limiar 1,0 é heurística e deve ser calibrado com cargas conhecidas no próprio ambiente.

**O gargalo muda de lugar.** Depois de uma correção, o perfil seguinte costuma ser dominado por outra coisa. Em exemplo clássico, trocar uma estrutura associativa por uma sequência cortou o tempo pela metade e deslocou o domínio para alocação e coleta de lixo. O fluxo é um laço, não uma passada única.

**Fluxo de trabalho.**

1. Formular hipótese a partir do sintoma e das métricas (qual recurso limita).
2. Medir a linha de base com a métrica de negócio ou de latência.
3. Coletar o perfil do tipo que responde à hipótese, sob carga representativa.
4. Escolher uma mudança, a de maior fração do total e menor risco.
5. Medir de novo com a mesma carga e comparar com a linha de base; coletar novo perfil.
6. Repetir até o ganho esperado ser menor que o custo de continuar.

## Regras

1. **DEVE** partir do sintoma e das métricas de recurso para escolher o tipo de perfil, e não do tipo de perfil que a ferramenta à mão produz. Porque: perfil de CPU de um sistema que espera E/S mostra pouco e leva a otimizar o que não importa.
2. **DEVE** confirmar que o recurso a perfilar é o limitante antes de coletar (utilização, saturação, erros do recurso). Porque: perfilar o recurso errado gera um relatório correto e inútil.
3. **DEVE** ler valor próprio e cumulativo separadamente: ordenar por próprio para achar onde o recurso é consumido e por cumulativo para achar a subárvore a atacar. Porque: o topo por próprio omite quem orquestra e o topo por cumulativo omite onde o custo realmente ocorre.
4. **DEVE** coletar o perfil sob carga representativa e por tempo suficiente para ter muitas amostras. Porque: o erro relativo de uma fração estimada cai com a raiz do número de amostras, e perfis com poucas amostras são instáveis entre coletas.
5. **DEVE** coletar um tipo de perfil por vez quando os mecanismos interferem entre si. Porque: perfil preciso de memória distorce o de CPU e perfil de bloqueio afeta o rastreamento do agendador.
6. **DEVE** tratar o perfil como estimativa probabilística e repetir a coleta antes de agir quando a decisão for cara. Porque: a mesma carga pode apontar métodos diferentes como mais quentes em coletas distintas.
7. **DEVE** re-medir com a métrica de desempenho após cada mudança, e não apenas olhar o novo perfil. Porque: a participação percentual de um trecho pode cair sem que o tempo total caia.
8. **DEVERIA** coletar perfil de CPU e perfil fora da CPU quando o sintoma é latência. Porque: um mostra o que executa e o outro o que espera; juntos cobrem o tempo da thread.
9. **DEVERIA** limitar o ganho esperado pela fração do trecho no total (um trecho de 5% não rende mais que 5%). Porque: evita investimento desproporcional em trechos pequenos.
10. **EVITAR** otimizar trechos fora do caminho da requisição (threads de fundo, rotinas de inicialização) só por estarem no topo. Porque: o topo do perfil total não é o topo do caminho que o usuário espera.
11. **EVITAR** várias mudanças entre dois perfis. Porque: a atribuição de causa e efeito se perde.
12. **EVITAR** concluir "a CPU é o gargalo" apenas por utilização alta. Porque: ciclos parados em memória e espera ativa contam como ocupados.

## Decisões

| Se o sintoma é | Faça | Senão |
|---|---|---|
| CPU alta e vazão limitada | Perfil de CPU por amostragem, depois leitura em flame graph ([03](./03-flame-graphs-leitura-e-variacoes.md)) | Se o perfil é plano e a CPU está alta, coletar contadores de hardware (instruções por ciclo, faltas de cache) |
| Latência alta com CPU ociosa | Perfil fora da CPU filtrado ao caminho da requisição ([04](./04-tempo-fora-da-cpu-contencao-e-es.md)) | Se o tempo some em chamadas a outros serviços, usar rastreamento distribuído ([observabilidade-e-operacao](../../observabilidade-e-operacao/)) |
| Latência alta com CPU saturada | Perfil de CPU e verificar fila de execução (a espera por CPU aparece como tempo fora da CPU) | Se há poucas threads para muitos núcleos, perfil de contenção |
| Vazão não escala com mais núcleos | Perfil de contenção de locks e de pilhas de threads | Se há serialização por E/S, perfil fora da CPU |
| Memória residente crescendo | Dois perfis de memória retida separados no tempo e a diferença entre eles ([05](./05-memoria-alocacao-retencao-e-vazamentos.md)) | Se estabiliza em plateau, é capacidade (cache, pool), não vazamento |
| CPU alta em coleta de lixo ou alocador | Perfil de alocação (bytes e objetos) | Se o tempo de coleta é alto com heap vivo grande, reduzir retenção |
| Regressão entre versões | Diferença de perfis das duas versões com carga igual ([06](./06-profiling-continuo-comparacao-e-por-requisicao.md)) | Se não há perfil da versão antiga, reproduzir com a versão antiga sob a mesma carga |
| Lento só para alguns clientes ou rotas | Perfil com rótulos de requisição ([06](./06-profiling-continuo-comparacao-e-por-requisicao.md)) | Se não há rótulos, reproduzir a requisição isolada em ambiente instrumentado |
| Só ocorre em produção | Perfil contínuo de baixa frequência ([06](./06-profiling-continuo-comparacao-e-por-requisicao.md)) | Se for raro e curto, perfil sob demanda disparado por gatilho |
| Consulta ao banco lenta | Plano de execução ([10-otimizacao-de-consultas](../../banco-de-dados/10-otimizacao-de-consultas.md)) | Se o tempo é de rede ou serialização, perfil fora da CPU na aplicação |
| Tela ou carregamento lento no cliente | Perfil de renderização do cliente ([arquitetura-de-clientes](../../arquitetura-de-clientes/)) | Se a causa é a API, perfilar a API |

## Checklist

**Ao planejar**

- [ ] O sintoma está descrito com métrica (latência em percentil, vazão, memória residente) e com a carga que o reproduz.
- [ ] O recurso limitante foi identificado por utilização, saturação e erros.
- [ ] O tipo de perfil foi escolhido pela tabela de decisão e está registrado com a hipótese.
- [ ] A linha de base de desempenho está medida antes de qualquer mudança.
- [ ] Há como coletar o perfil sem reiniciar o sistema e com sobrecarga estimada.

**Ao revisar**

- [ ] O perfil foi coletado sob carga representativa, com número de amostras suficiente e repetido ao menos uma vez.
- [ ] Valor próprio e cumulativo foram lidos; o trecho escolhido está no caminho da requisição.
- [ ] Cada mudança teve nova medição e novo perfil, e o ganho medido é compatível com a fração atacada.
- [ ] A conclusão não depende de um único perfil nem de uma única ferramenta quando a decisão é cara.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Perfil de CPU coletado para sistema com CPU a 20% e latência alta | Coletar perfil fora da CPU e de contenção |
| Mudanças grandes aplicadas de uma vez com "perfil melhor" como prova | Uma mudança por ciclo, com nova medição de latência ou vazão |
| Otimização de função com 3% do total que "parece lenta" | Atacar primeiro os trechos de maior fração no caminho da requisição |
| Perfil de poucos segundos de uma carga sintética sem relação com o tráfego | Coletar sob carga representativa por tempo suficiente |
| Ganho esperado de 30% e medido de 2% | Rever a hipótese: o trecho não estava no caminho crítico ou foi mascarado por espera |
| Perfil de memória preciso e de CPU coletados ao mesmo tempo | Coletar separadamente |
| Decisão tomada com o perfil de uma única execução | Repetir e comparar a estabilidade dos primeiros itens |

## Exemplo agnóstico

```
funcao investigar(sintoma, carga):
    metricas = coletar(utilizacao_cpu, saturacao_fila_execucao, espera_bloqueada,
                       memoria_residente, taxa_alocacao)
    tipo = escolher_perfil(sintoma, metricas)        // tabela de Decisões
    base = medir(carga, repeticoes = 5)               // latência p50/p99, vazão
    enquanto ganho_esperado > custo_de_continuar:
        perfil = coletar_perfil(tipo, carga, duracao = suficiente)
        // confirmar estabilidade antes de agir
        se top_itens(perfil) difere de top_itens(coletar_perfil(tipo, carga)):
            aumentar(duracao); continue
        alvo = maior_fracao_no_caminho_da_requisicao(perfil)    // próprio e cumulativo
        mudar(alvo)                                              // uma mudança
        nova = medir(carga, repeticoes = 5)
        registrar(alvo, base, nova, fracao_do_alvo)
        base = nova
        tipo = escolher_perfil(sintoma, recoletar_metricas())     // o gargalo muda
```

## Referências

**Livros**

- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, 2ª ed., caps. 2, 4, 6 e 7 — https://www.brendangregg.com/systems-performance-2nd-edition-book.html — embasa: existência e escopo dos capítulos de metodologia, observabilidade, CPUs e memória (página oficial, sumário e capítulos de amostra do índice completo; o texto dos capítulos 2, 4, 6 e 7 não foi aberto). Amostra oficial da editora (prefácio, sumário detalhado e capítulo 3): https://ptgmedia.pearsoncmg.com/images/9780136820154/samplepages/9780136820154_Sample.pdf — embasa: o sumário lista seções de Profiling (1.7.2, 2.3.13, 6.5.4) e de CPU Profiling (5.4.1).

**Artigos/papers**

- Humphrey Burchell, Octave Larose, Sophie Kaleba, Stefan Marr, *Don't Trust Your Profiler: An Empirical Study on the Precision and Accuracy of Java Profilers* (MPLR 2023) — https://stefan-marr.de/downloads/mplr23-burchell-et-al-dont-trust-your-profiler.pdf — embasa: perfis são probabilísticos, coletas distintas podem apontar itens diferentes como mais quentes e ferramentas discordam entre si.

**Blogs**

- Brendan Gregg, *CPU Utilization is Wrong* — https://www.brendangregg.com/blog/2017-05-09/cpu-utilization-is-wrong.html — embasa: utilização conta ciclos parados como ocupados, instruções por ciclo e o limiar 1,0 como heurística.
- Equipe da linguagem Go, *Profiling Go Programs* — https://go.dev/blog/pprof — embasa: valor próprio e cumulativo, limite de 100 quadros por pilha, laço de perfil e correção com deslocamento do gargalo para alocação.
- Stefan Marr, *Don't (blindly) trust your profiler* — https://stefan-marr.de/2023/09/dont-blindly-trust-your-profiler/ — embasa: não agir sobre um único perfil e comparar ferramentas.

**Sites/guias de referência**

- Brendan Gregg, *Off-CPU Analysis* — https://www.brendangregg.com/offcpuanalysis.html — embasa: CPU e fora da CPU cobrem o tempo da thread; latência exige olhar o tempo bloqueado.
- Documentação de diagnósticos da linguagem Go — https://go.dev/doc/diagnostics — embasa: tipos de perfil (CPU, memória, bloqueio, contenção, pilhas de tarefas), interferência entre perfis e coleta de um perfil por vez.
- Documentação da ferramenta pprof — https://github.com/google/pprof/blob/main/doc/README.md — embasa: definição de valor próprio e cumulativo e contagem única em recursão.
