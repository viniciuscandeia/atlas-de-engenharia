---
assunto: "concorrencia-e-estado"
resumo: "Acesso concorrente a estado mutável dentro de um processo e entre instâncias: corridas, memória, modelos, pools, async, primitivas, locks distribuídos, máquinas de estado e diagnóstico."
quando_ler: "Ao projetar ou revisar código com estado mutável compartilhado, pools, async, locks, jobs em várias instâncias, ciclo de vida de entidades, ou ao diagnosticar travamento, dado inconsistente e lentidão sob carga."
---

# Concorrência e estado: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist e antipadrões.

## Regras-núcleo

1. DEVE preferir, nesta ordem, não compartilhar, não mutar e só então sincronizar, porque cada passo elimina uma classe inteira de defeitos. Ver [01](01-fundamentos-de-concorrencia-e-estado-compartilhado.md), [10](10-confinamento-imutabilidade-e-estruturas-concorrentes.md), [16](16-antipadroes-e-criterios-de-escolha-em-concorrencia.md).
2. DEVE inventariar todo estado mutável alcançável por mais de uma linha de execução, requisição ou instância, escrever as invariantes (inclusive compostas) e associar cada uma a um único mecanismo de proteção, porque proteção parcial equivale a nenhuma. Ver [01](01-fundamentos-de-concorrencia-e-estado-compartilhado.md).
3. DEVE tratar ler-decidir-escrever como ação composta que precisa ser atômica no próprio recurso (atualização no lugar, escrita condicional, insere-se-ausente), porque compor operações atômicas não gera operação atômica. Ver [02](02-condicoes-de-corrida.md), [09](09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md).
4. DEVE usar o mesmo mecanismo de sincronização em leitores e escritores e eliminar toda corrida de dados, inclusive as "benignas", porque sem aresta happens-before não há garantia de visibilidade nem de ordem. Ver [03](03-modelo-de-memoria-e-visibilidade.md).
5. DEVE escolher o modelo de concorrência pelo perfil da carga, isolamento de falha e competência da equipe, e NUNCA bloquear o laço de eventos, porque uma chamada bloqueante para todas as requisições. Ver [04](04-modelos-de-concorrencia.md), [05](05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md).
6. DEVE limitar toda fila, pool e concorrência, derivar o tamanho do recurso escasso a jusante e definir política de rejeição explícita, porque fila ilimitada converte sobrecarga em memória esgotada e latência infinita. Ver [05](05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md), [10](10-confinamento-imutabilidade-e-estruturas-concorrentes.md).
7. DEVE dar a toda tarefa concorrente um escopo dono, cancelamento cooperativo e destino para a falha, e prazo absoluto em toda espera externa, porque tarefa órfã vaza recurso e erro silencioso some. Ver [06](06-programacao-assincrona-e-concorrencia-estruturada.md).
8. DEVE esperar condição em laço `while` que retesta o predicado, documentar qual lock protege qual estado, e NUNCA fazer E/S, dormir ou chamar código desconhecido com lock retido, porque despertar espúrio e callback reentrante quebram invariantes. Ver [07](07-primitivas-de-sincronizacao.md).
9. DEVE impor ordem global de aquisição de locks, prazo em toda espera bloqueante, e NUNCA esperar subtarefa do mesmo pool, porque essas são as causas dominantes de deadlock e de fome de threads. Ver [08](08-deadlock-livelock-e-starvation.md).
10. DEVERIA preferir estruturas concorrentes prontas e lock simples a algoritmo sem bloqueio próprio; invariante de várias variáveis exige lock, porque atômicas não compõem. Ver [09](09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md), [10](10-confinamento-imutabilidade-e-estruturas-concorrentes.md).
11. DEVE detectar conflito de edição por versão lida originalmente e gravar com verificação no mesmo comando atômico; zero linhas afetadas é conflito, nunca sucesso, porque reler a versão atual antes de gravar vira última escrita vence. Ver [11](11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md).
12. DEVE lembrar que lock em memória protege só um processo; entre instâncias, coordenar primeiro no armazenamento (escrita condicional, idempotência). Lock distribuído para correção EXIGE token de cerca verificado pelo recurso, porque lease expira durante pausas e relógios divergem. Ver [12](12-locks-distribuidos-leases-e-fencing-tokens.md), [13](13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md).
13. DEVE tratar exclusividade de líder como probabilística: haverá janelas com dois líderes, então o trabalho deve ser idempotente ou protegido por escrita condicional, e o líder para ao perder ou não confirmar o lease, porque liberação lenta e implantações criam sobreposição. Ver [13](13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md).
14. DEVE modelar entidade com ciclo de vida como máquina de estado explícita: um campo de estado fechado, tabela única de transições, mudança por escrita condicional no estado de origem, evento inválido rejeitado, porque combinações de booleanos criam estados impossíveis. Ver [14](14-maquinas-de-estado-explicitas.md).
15. DEVE instrumentar pools, filas e atraso do laço de eventos antes do incidente e capturar vários dumps espaçados antes de reiniciar; NUNCA corrigir com sleep, pool maior às cegas ou timeout, porque isso esconde a causa. Ver [15](15-diagnostico-de-problemas-de-concorrencia.md), [16](16-antipadroes-e-criterios-de-escolha-em-concorrencia.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de concorrência e estado compartilhado](01-fundamentos-de-concorrencia-e-estado-compartilhado.md) | Concorrência × paralelismo, atomicidade, invariantes, seção crítica, thread safety, três saídas | Qualquer componente acessado por mais de uma linha de execução |
| 02 | [Condições de corrida](02-condicoes-de-corrida.md) | Data race × race condition, check-then-act, atualização perdida, TOCTOU, corridas entre requisições e instâncias | Sequência ler-decidir-escrever, duplo envio, dado inconsistente |
| 03 | [Modelo de memória e visibilidade](03-modelo-de-memoria-e-visibilidade.md) | Happens-before, reordenação, DRF-SC, publicação segura, verificação dupla, falso compartilhamento | Flag entre threads, singleton, publicação de objeto, valor "velho" |
| 04 | [Modelos de concorrência](04-modelos-de-concorrencia.md) | Threads, laço de eventos, atores, CSP, threads leves, processos, paralelismo de dados | Escolher o modelo de um serviço novo |
| 05 | [E/S bloqueante × não bloqueante e pools](05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md) | Reator, proactor, dimensionamento de pool, fila limitada, rejeição, esgotamento | Pool, timeout em cascata, laço de eventos lento |
| 06 | [Programação assíncrona e concorrência estruturada](06-programacao-assincrona-e-concorrencia-estruturada.md) | Futuros, corrotinas, cancelamento, prazos, tarefas órfãs, limite de leque | Código async, cancelamento, fan-out de chamadas |
| 07 | [Primitivas de sincronização](07-primitivas-de-sincronizacao.md) | Mutex, condição, semáforo, lock de leitura/escrita, granularidade, reentrância | Escolher ou revisar uso de lock |
| 08 | [Deadlock, livelock e starvation](08-deadlock-livelock-e-starvation.md) | Condições de Coffman, ordem de locks, try-lock, fome de pool, inversão de prioridade | Travamento, espera circular, sistema parado sem erro |
| 09 | [Operações atômicas e algoritmos sem bloqueio](09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md) | CAS, ABA, progresso, linearizabilidade, contadores, pilha e fila lock-free | Contador sob contenção, pensar em lock-free |
| 10 | [Confinamento, imutabilidade e estruturas concorrentes](10-confinamento-imutabilidade-e-estruturas-concorrentes.md) | Confinamento, escritor único, coleções concorrentes, cópia na escrita, filas limitadas | Eliminar compartilhamento, escolher coleção |
| 11 | [Controle otimista × pessimista](11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md) | Versão, escrita condicional, nova tentativa, resolução de conflito, bloqueio lógico | Edição concorrente por usuários, atualização perdida |
| 12 | [Locks distribuídos, leases e fencing tokens](12-locks-distribuidos-leases-e-fencing-tokens.md) | Eficiência × correção, lease, relógio, token de cerca, armazenamento de coordenação | Exclusão entre instâncias, avaliar lock distribuído |
| 13 | [Execução exclusiva e eleição de líder](13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md) | Líder, posse de partições, item reivindicado, janelas de dois líderes, implantações | Job agendado único, consumidor exclusivo, partições |
| 14 | [Máquinas de estado explícitas](14-maquinas-de-estado-explicitas.md) | Tabela de transições, escrita condicional, idempotência, eventos fora de ordem, evolução | Entidade com status, booleanos demais, pedido, pagamento |
| 15 | [Diagnóstico de problemas de concorrência](15-diagnostico-de-problemas-de-concorrencia.md) | Sintomas por família, dumps, off-CPU, detectores dinâmicos, reprodução determinística | Incidente de lentidão, travamento ou dado corrompido |
| 16 | [Antipadrões e critérios de escolha](16-antipadroes-e-criterios-de-escolha-em-concorrencia.md) | Ordem de preferência, tabelas de decisão, 16 antipadrões, checklists | Planejar ou revisar qualquer desenho concorrente |

## Ordem de leitura sugerida

- Sistema novo: 01, 16, 04, 10, 11, 14; depois 12 e 13 se houver mais de uma instância.
- Revisar código com estado compartilhado: 01, 02, 03, 07, 16.
- Dado inconsistente ou duplicado sob carga: 02, 11, 14, 12.
- Sistema travado ou sem resposta: 15, 08, 05, 06.
- Problema de performance ou latência com muitas requisições: 05, 04, 06, 07, 15.
- Crescimento de volume e escala horizontal: 05, 10, 12, 13, 14.
- Job único ou consumidor exclusivo entre instâncias: 13, 12, 11.
- Código assíncrono, cancelamento e prazos: 06, 05, 04, 08.
- Otimização de contenção, contadores, lock-free: 07, 09, 10, 03.
- Edição concorrente por usuários: 11, 14, 02.
- Ciclo de vida de pedido, pagamento ou documento: 14, 11, 02.

## Bibliografia essencial

Livros:

- Goetz et al., Java Concurrency in Practice. https://jcip.net/ (tópicos 01, 02, 03, 05, 07, 10, 15, 16; texto não aberto na pesquisa, confirmado por resumos e outras fontes)
- Arpaci-Dusseau, Operating Systems: Three Easy Pieces (partes de concorrência). https://pages.cs.wisc.edu/~remzi/OSTEP/ (01, 02, 07, 08)
- McKenney, Is Parallel Programming Hard, And, If So, What Can You Do About It? https://www.kernel.org/pub/linux/kernel/people/paulmck/perfbook/perfbook.html (09)
- Kleppmann, Designing Data-Intensive Applications. https://dataintensive.net/ (11, 12, 13, 16)
- Butcher, Seven Concurrency Models in Seven Weeks. https://pragprog.com/titles/pb7con/seven-concurrency-models-in-seven-weeks/ (04)
- Beyer et al., Site Reliability Engineering, cap. 23. https://sre.google/sre-book/managing-critical-state/ (13)
- Fowler, Patterns of Distributed Systems. https://martinfowler.com/articles/patterns-of-distributed-systems/ (12, 13)
- Gregg, Systems Performance. https://www.brendangregg.com/systems-performance-2nd-edition-book.html (15)

Artigos e papers:

- Lu et al., Learning from Mistakes: A Comprehensive Study on Real World Concurrency Bug Characteristics. https://www.cs.columbia.edu/~junfeng/10fa-e6998/papers/concurrency-bugs.pdf (02, 08, 15)
- Lee, The Problem with Threads. https://www2.eecs.berkeley.edu/Pubs/TechRpts/2006/EECS-2006-1.pdf (01, 16)
- Savage et al., Eraser: A Dynamic Data Race Detector. https://www.cs.purdue.edu/homes/xyzhang/spring07/Papers/eraser.pdf (02, 15)
- Burrows, The Chubby Lock Service. https://static.googleusercontent.com/media/research.google.com/en//archive/chubby-osdi06.pdf (12, 13)
- Kleppmann, How to do distributed locking. https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html (11, 12, 13, 16)
- Pugh, The Double-Checked Locking is Broken Declaration. https://www.cs.umd.edu/~pugh/java/memoryModel/DoubleCheckedLocking.html (03)
- Welsh et al., SEDA. https://sosp.org/2001/papers/welsh.pdf (05)
- Cantrill e Bonwick, Real-World Concurrency. https://www.cs.helsinki.fi/u/kerola/rio/papers/cantrill_bonwick_2008.pdf (16)
- Michael e Scott, fila sem bloqueio (pseudocódigo). https://www.cs.rochester.edu/research/synchronization/pseudocode/queues.html (09)
- Musuvathi et al., CHESS. https://www.usenix.org/legacy/event/osdi08/tech/full_papers/musuvathi/musuvathi_html/index.html (15)
- Smith, Nathaniel J., Notes on structured concurrency. https://vorpus.org/blog/notes-on-structured-concurrency-or-go-statement-considered-harmful/ (06)
- Cleary, Async/Await Best Practices. https://learn.microsoft.com/archive/msdn-magazine/2013/march/async-await-best-practices-in-asynchronous-programming (06, 08)
- Boehm e Adve, base de DRF-SC; ver Russ Cox, Memory Models. https://research.swtch.com/plmm (03)

Documentação e artigos de engenharia de referência:

- Documentação oficial de runtimes (Java, Go, Python, Node.js, Kotlin, .NET, Erlang): ver URLs em `_pesquisa/fontes/concorrencia-e-estado.md` (04, 05, 06, 07, 10, 15).
- Jepsen, análises de serviços de coordenação. https://jepsen.io/analyses (12)
- Builders' Library, timeouts, retentativas e backoff com jitter. https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter (16)
- Fowler, catálogo PoEAA sobre bloqueio otimista e pessimista offline. https://martinfowler.com/eaaCatalog/optimisticOfflineLock.html (11)

Fontes completas por tópico: `_pesquisa/fontes/concorrencia-e-estado.md`.
