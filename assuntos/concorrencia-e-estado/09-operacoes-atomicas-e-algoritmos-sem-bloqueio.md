---
assunto: concorrencia-e-estado
topico: operacoes-atomicas-e-algoritmos-sem-bloqueio
resumo: "Sincronização sem locks em memória: variáveis atômicas, laço de comparar-e-trocar, ABA, garantias de progresso, linearizabilidade, contadores sob contenção e critério de custo-benefício frente a um lock simples."
quando_ler: "ao decidir entre variável atômica, lock ou estrutura concorrente pronta; ao ver laço de comparar-e-trocar, ponteiro compartilhado liberado e reutilizado, ou contador global sob alta contenção"
relacionados: [concorrencia-e-estado/03-modelo-de-memoria-e-visibilidade, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/08-deadlock-livelock-e-starvation, concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, concorrencia-e-estado/16-antipadroes-e-criterios-de-escolha-em-concorrencia, sistemas-distribuidos-e-consistencia, escalabilidade-e-performance]
---
# Operações atômicas e algoritmos sem bloqueio

## Conceitos

**Operação atômica.** Instrução (ou conjunto de instruções tratado como uma) que outras threads observam como indivisível: ou ainda não aconteceu, ou já aconteceu por inteiro. Atomicidade vale mesmo em um único processador, pois uma thread pode ser interrompida no meio de um ler-modificar-escrever. A disponibilidade de operações atômicas de uma dada largura é propriedade da plataforma; o tipo atômico deve poder informar se é de fato implementado sem lock interno.

**Primitivas.** Leitura e escrita atômicas; troca incondicional (exchange); ler-modificar-escrever aritmético (buscar-e-somar, buscar-e-OU etc.); e **comparar-e-trocar** (CAS): "se a posição ainda contém o valor esperado, grave o novo valor; senão, não grave e informe o valor atual". CAS é a primitiva geral: com ela se constrói qualquer outra, e a teoria de sincronização sem espera mostra que registradores de leitura/escrita simples não bastam para construir objetos não bloqueantes gerais, enquanto CAS (ou o par carga-ligada/armazenamento-condicional, LL/SC, equivalente a ele) basta.

**Laço de nova tentativa (CAS loop).** Padrão do controle otimista em memória:

```
repetir:
    antigo = ler(x)
    novo   = f(antigo)            // trabalho especulativo, sem efeito externo
    se CAS(x, antigo, novo): sair // publicou
    // falhou: alguém mudou x; reler e recalcular
```

A falha de um CAS prova que outra thread teve sucesso entre a leitura e a escrita; por isso o laço é livre de bloqueio. Na falha, a primitiva devolve o valor corrente, o que dispensa reler manualmente. Variante "fraca" do CAS pode falhar espuriamente mesmo com valor igual (típico em arquiteturas LL/SC) e só serve dentro de laço; a variante "forte" não falha espuriamente. Há uma classe de CAS fraco que não garante "falha implica sucesso alheio", o que enfraquece o argumento de progresso.

**Problema ABA.** CAS compara valor, não história. Se uma thread lê A, é suspensa, outra muda A→B→A, o CAS da primeira vê A e tem sucesso, embora o estado lógico tenha mudado. Em estruturas com ponteiros o caso clássico é: nó A é removido, liberado, a memória é reutilizada por um novo nó com o mesmo endereço, e o CAS "reconhece" o endereço. Em pilha: a thread 1 leu `topo=A, proximo=B`; a thread 2 remove A e B, libera B, reempilha A; o CAS da thread 1 (`topo: A→B`) tem sucesso e deixa o topo apontando para B liberado.

**Contramedidas ao ABA.**

1. *Ponteiro com contador/etiqueta* (counted/tagged pointer): comparar o par (endereço, versão) com CAS de largura dupla; cada atualização incrementa a versão. Limite: a versão pode dar a volta; use largura suficiente para tornar o retorno inviável na vida do processo.
2. *Recuperação segura de memória* (ver abaixo): impedir que o endereço seja reutilizado enquanto alguma thread ainda o referencia. Em ambiente com coletor de lixo automático o ABA por reuso de endereço não ocorre, pois um nó acessível não é reciclado (o coletor precisa ser compatível com a garantia de progresso desejada).
3. *LL/SC*: o armazenamento condicional falha se houve *qualquer* escrita na posição desde a carga, logo detecta por escrita e não por valor. Limitação: reservas são frágeis (falham espuriamente) e dependem da arquitetura.
4. *Nós sentinela/intermediários*: preservam invariantes durante inserção e remoção; corretos, porém caros.
5. *Projeto tolerante a ABA*: algumas estruturas (por exemplo, pilha em que o consumidor retira a lista inteira com troca incondicional) funcionam mesmo com reuso de endereço, mas essa propriedade é frágil e depende de a linguagem permitir ponteiros para objetos de vida encerrada.

**Garantias de progresso (do mais fraco ao mais forte).**

- *Livre de obstrução* (obstruction-free): uma thread que roda isolada termina em passos limitados. Sob contenção pode haver livelock; exige gerenciador de contenção.
- *Livre de bloqueio* (lock-free): em qualquer execução longa, *alguma* chamada termina. A vazão do sistema é garantida; threads individuais podem sofrer starvation. Suspender uma thread não impede as demais. Um CAS loop típico é livre de bloqueio, não livre de espera.
- *Livre de espera* (wait-free): *toda* chamada termina em número finito (idealmente limitado) de passos, independente das demais. É a garantia mais forte e a mais cara de obter.
- Hierarquia: livre de espera ⊂ livre de bloqueio ⊂ livre de obstrução, todos "não bloqueantes". O oposto, bloqueante, é qualquer algoritmo em que a suspensão de uma thread pode parar outra (qualquer lock).
- Diferença prática: livre de bloqueio mede progresso do conjunto; livre de espera mede progresso por thread (importante para latência de cauda e tempo real). Um lock, ao contrário, perde progresso se o detentor for preemptado.

**Linearizabilidade.** Critério de correção de objeto concorrente: cada operação parece ocorrer instantaneamente em algum ponto (ponto de linearização) entre sua invocação e sua resposta, e a ordem resultante respeita (a) a especificação sequencial do objeto e (b) a ordem em tempo real: se a operação X responde antes de Y ser invocada, X vem antes de Y. Propriedade de *localidade*: um sistema é linearizável se cada objeto o é, logo objetos linearizáveis se compõem. Em CAS loop, o ponto de linearização é o CAS bem-sucedido; em buscar-e-somar, a própria instrução; em seção sob lock, qualquer instante dentro do lock. Atenção: linearizabilidade vale por objeto. Uma invariante que envolve dois objetos (ex.: saldo e extrato) não é garantida pela linearizabilidade de cada um. Em estruturas complexas os pontos de linearização ficam enterrados no algoritmo, e a promessa "o usuário se beneficia da linearizabilidade" deve ser recebida com ceticismo. Como modelo de consistência entre réplicas, o conceito é tratado em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/).

**Contadores e acumuladores sob contenção.** Um contador global atômico é correto (nenhuma contagem se perde) mas não escala: a linha de cache que contém a variável circula entre todos os processadores, e o custo cresce com o número de threads, ordens de grandeza acima de um incremento não atômico. Alternativas, da mais exata à mais barata:

1. Atômico único: exato, simples, bom com poucas escritoras ou leitura frequente.
2. *Contador por thread* (dono único por parcela): cada thread incrementa só a sua posição, sem operação atômica de leitura-modificação-escrita; a leitura soma todas as parcelas. O total lido é aproximado (não linearizável em relação a incrementos concorrentes), com erro limitado pelo tempo de varredura. Parcelas devem ficar em linhas de cache distintas (preenchimento contra *false sharing*).
3. *Contador por faixa/estratificado*: atômico por faixa, escolha de faixa por thread, leitura soma as faixas; recai em 2 com menos memória.
4. Agregação eventual: parcelas por thread somadas periodicamente a um total global, com limite de erro configurável.
Máximo/mínimo/acumuladores comutativos seguem a mesma ideia. Quando a leitura precisa ser exata e atual (limite de cota, geração de identificador sequencial único), volte ao atômico único ou a um lock.

**Filas e pilhas sem bloqueio (conceitual).**

- *Pilha de Treiber*: topo único. `empilhar`: ler topo, ligar o novo nó ao topo lido, CAS(topo, lido, novo), repetir em falha. `desempilhar`: ler topo, ler seu próximo, CAS(topo, lido, próximo). Livre de bloqueio; exposta ao ABA onde há reuso de memória. O ponto de linearização é o CAS bem-sucedido.
- *Fila de Michael e Scott*: lista ligada com nó sentinela (fila nunca estruturalmente vazia), `cabeça` e `cauda`. Enfileirar liga o novo nó após o último com CAS em `proximo` e depois tenta avançar `cauda` com outro CAS. Como o avanço da cauda é um segundo passo, a cauda pode ficar atrasada; qualquer thread que a veja atrasada a *ajuda* a avançar antes de prosseguir (*helping*), garantindo que uma thread parada não bloqueie as demais. Desenfileirar lê o valor do nó seguinte à cabeça *antes* do CAS que avança a cabeça. Ponteiros carregam contador para neutralizar ABA. É livre de bloqueio, não de espera.
- Variantes mais simples costumam bastar: fila de múltiplos produtores com um único consumidor, ou fila circular limitada com um único produtor, evitam a maior parte da complexidade (o princípio do *escritor único* reduz contenção e simplifica a prova).

**Recuperação segura de memória.** O desafio central de estruturas sem bloqueio em ambiente sem coletor de lixo: um nó removido pode ainda estar sendo lido por outra thread. Liberar de imediato causa uso após liberação e ABA.

- *Ponteiros de risco* (hazard pointers): cada thread publica em um slot próprio o ponteiro que está prestes a usar; depois de publicar, revalida que o ponteiro ainda é alcançável. Quem remove um nó o põe em uma lista de "liberar depois" e só o libera quando nenhum slot publicado o contém. Livre de bloqueio, limitado a poucos ponteiros protegidos por thread, com custo de uma barreira de memória por acesso protegido.
- *Leitura-cópia-atualização (RCU) e esquemas por época*: leitores executam em seções de leitura; a liberação espera um período de graça em que todos os leitores iniciados antes terminem. Leitura quase sem custo; adequado a estruturas com muitas leituras e poucas escritas.
- *Contagem de referências atômica*: simples, mas cada acesso paga atomicidade e há armadilhas na troca de contador e ponteiro.
- *Coletor de lixo*: resolve o reuso, mas só mantém a garantia de progresso se o próprio coletor a tiver.

**Quando a complexidade se paga.** Estruturas sem bloqueio não são automaticamente mais rápidas: sob contenção alta, CAS loops degradam (muitas threads leem o mesmo valor, uma vence e as demais refazem o trabalho; a linha de cache circula e ocorrem falhas repetidas). Em geral o ganho real está em (a) ausência de convoy e de inversão de prioridade, (b) tolerância a thread suspensa ou morta, (c) uso em contexto onde bloquear é proibido (tratador de interrupção, laço de tempo real, caminho de sinal). Em compensação, as garantias teóricas de progresso são largamente ortogonais às de tempo real (limites definidos, probabilísticos, condicionados ao ambiente), e a memória, faltas de página e interrupções podem bloquear de fato código "não bloqueante". Em sistemas com escalonador justo, algoritmos apenas livres de bloqueio obtêm na prática a maior parte dos benefícios dos livres de espera.

## Regras

1. **DEVE** preferir primitivas de alto nível prontas e revisadas (contadores atômicos, filas e mapas concorrentes da biblioteca padrão, ver [10-confinamento-imutabilidade-e-estruturas-concorrentes](./10-confinamento-imutabilidade-e-estruturas-concorrentes.md)) a escrever estrutura sem bloqueio própria. Porque: bugs de ABA, ordenação de memória e liberação são raros, não determinísticos e quase impossíveis de achar por teste.
2. **DEVE** usar um lock (ver [07-primitivas-de-sincronizacao](./07-primitivas-de-sincronizacao.md)) quando a invariante envolve mais de uma variável ou mais de um objeto. Porque: atomicidade por variável não compõe em atomicidade da invariante; o intervalo entre duas atômicas é uma janela de corrida ([02-condicoes-de-corrida](./02-condicoes-de-corrida.md)).
3. **DEVE** manter a função que calcula o novo valor dentro do CAS loop pura e sem efeito externo (sem I/O, alocação com efeito, log, notificação). Porque: o laço executa 1..N vezes; efeito colateral repetido corrompe o resultado.
4. **DEVE** tratar ABA em qualquer CAS sobre ponteiro ou índice reutilizável: contador de versão, recuperação segura de memória ou garantia do ambiente de que o endereço não é reciclado. Porque: CAS compara valores, e reuso de endereço torna valor igual a estado diferente.
5. **DEVE** definir e documentar o ponto de linearização de cada operação de um objeto concorrente próprio. Porque: sem ele não há como argumentar corretude nem testar com um verificador de linearizabilidade.
6. **DEVE** garantir visibilidade e ordenação corretas das escritas ligadas à publicação (ordem de aquisição/liberação no mínimo; ordem sequencial por padrão) conforme [03-modelo-de-memoria-e-visibilidade](./03-modelo-de-memoria-e-visibilidade.md). Porque: o CAS é atômico, mas dados lidos após ele só são válidos se a publicação tiver semântica de liberação.
7. **DEVERIA** começar com ordenação sequencialmente consistente e relaxar apenas com medição e prova. Porque: ordens fracas funcionam em uma arquitetura forte e falham em outra mais fraca.
8. **DEVERIA** usar contador por thread ou por faixa quando as escritas são frequentes, as leituras raras e o valor aproximado é aceitável. Porque: elimina a circulação da linha de cache.
9. **DEVERIA** usar a variante fraca do CAS dentro de laços e a forte fora deles. Porque: a fraca pode ser mais barata em arquiteturas LL/SC; fora de laço uma falha espúria seria um erro.
10. **DEVERIA** aplicar espera exponencial curta (*backoff*) ou reduzir o compartilhamento quando os laços falham muito. Porque: evita que muitas threads refaçam trabalho em lockstep.
11. **DEVERIA** testar estruturas sem bloqueio com verificação de modelo, testes de estresse com muitas threads e verificadores de linearizabilidade. Porque: o defeito aparece em intercalações raras.
12. **EVITAR** apresentar uma estrutura como "livre de espera" ou "livre de bloqueio" sem analisar alocação, faltas de página e interrupções. Porque: operações aparentemente atômicas podem bloquear no nível do sistema.
13. **EVITAR** esperar ocupada (spin) sem limite como substituto de lock. Porque: reproduz o bloqueio sem ceder o processador e agrava a contenção ([08-deadlock-livelock-e-starvation](./08-deadlock-livelock-e-starvation.md)).
14. **EVITAR** confundir esta técnica com controle otimista de dados persistidos (versão em linha de banco): o princípio é o mesmo, mas custo, falha e retentativa são outros ([11-controle-otimista-e-pessimista-e-tratamento-de-conflito](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Uma única variável, atualização comutativa (somar, contar, máximo) | Operação atômica de ler-modificar-escrever | Veja próxima linha |
| Novo valor depende do antigo de forma não comutativa, uma variável | CAS loop com função pura | Se envolve duas ou mais variáveis: lock |
| Invariante composta (várias variáveis ou objetos) | Lock, ou confinar a um dono único ([10-confinamento-imutabilidade-e-estruturas-concorrentes](./10-confinamento-imutabilidade-e-estruturas-concorrentes.md)) | Sem bloqueio só com estrutura pronta e revisada |
| Contador muito escrito, pouco lido, leitura aproximada aceita | Contador por thread ou por faixa | Atômico único (poucas escritoras) ou lock (leitura exata) |
| Leitura exata e atual necessária (cota, sequência única) | Atômico único ou lock | Nunca contador por thread |
| Precisa de fila/pilha/mapa concorrente | Biblioteca padrão ou pacote consolidado | Se inexistente, escritor único e fila circular limitada antes de qualquer algoritmo geral |
| Escritor único e vários leitores de um valor | Publicar referência imutável por troca atômica | Se vários escritores: CAS loop sobre referência imutável |
| Ponteiros compartilhados com liberação manual | Ponteiros de risco, RCU/épocas ou coletor de lixo | Contador de versão apenas se a memória nunca for liberada |
| Contexto onde bloquear é proibido (interrupção, tempo real, sinal) | Algoritmo livre de bloqueio/espera com análise de pior caso | Lock com herança de prioridade |
| Latência de cauda por thread é requisito duro | Livre de espera, ou limite por projeto | Livre de bloqueio é suficiente com escalonador justo |
| Contenção alta e CAS loops falhando | Reduzir o compartilhamento (partição, dono único, lote) e usar backoff | Trocar por lock se mais simples e medido melhor |
| Linearizabilidade entre réplicas | [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/) | Neste tópico, só objetos em memória |

> Nota (posição minoritária): parte da literatura trata livre de espera como o objetivo adequado e acusa algoritmos só livres de bloqueio de permitir starvation. A posição dominante em engenharia prática, apoiada por resultados recentes, é que, com escalonador justo, livre de bloqueio basta e livre de espera raramente justifica a complexidade, salvo tempo real estrito. Outra nota minoritária: linearizabilidade é útil, mas críticos apontam que não é a única nem a melhor técnica de prova para código moderno.

## Checklist

**Ao planejar**

- [ ] Existe estrutura concorrente pronta e revisada que atenda? Se sim, usar.
- [ ] A invariante envolve só uma variável? Caso contrário, lock ou dono único.
- [ ] O valor lido precisa ser exato e atual, ou aproximado basta?
- [ ] Há reuso de memória (liberação manual)? Qual contramedida ao ABA e à recuperação segura?
- [ ] Qual garantia de progresso é de fato necessária (por thread ou do conjunto)?
- [ ] A contenção esperada é alta? Há alternativa que reduza o compartilhamento?
- [ ] O ganho está medido frente a um lock simples?

**Ao revisar**

- [ ] A função do CAS loop é pura e idempotente a retentativas.
- [ ] Todo CAS sobre ponteiro/índice reciclável tem proteção contra ABA.
- [ ] Cada operação tem ponto de linearização documentado.
- [ ] A ordenação de memória de publicação e de leitura está explícita e justificada.
- [ ] Nenhuma invariante composta é "protegida" por duas atômicas independentes.
- [ ] Nós removidos não são liberados sem recuperação segura.
- [ ] Laços de espera têm limite, backoff ou ponto de cessão do processador.
- [ ] Parcelas de contador por thread estão separadas por linha de cache.
- [ ] Há teste de estresse e verificação de modelo ou linearizabilidade.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duas variáveis atômicas atualizadas em sequência para manter uma invariante | Lock, ou agrupar em um único objeto imutável trocado por CAS |
| Ler atômica, decidir, escrever atômica (verificar-e-agir) | CAS loop ou lock que cubra a decisão |
| CAS loop com chamada de rede, log ou alocação com efeito no corpo | Mover o efeito para depois do CAS bem-sucedido |
| Estrutura própria sem bloqueio "porque é mais rápido" sem medição | Substituir por biblioteca ou lock simples |
| Pilha ou fila de ponteiros com `liberar` imediato após remoção | Ponteiros de risco, épocas/RCU ou coletor de lixo |
| Contador de versão de 8 ou 16 bits em estrutura de alta vazão | Largura de versão que impeça retorno, ou recuperação de memória |
| Contador global atômico em caminho quente de muitas threads | Contador por thread ou faixa |
| Contador por thread usado como limite exato (cota) | Atômico único ou lock |
| CAS loop sem fim, tentativas crescendo sob carga | Backoff, particionamento, dono único, ou lock |
| Spin sem limite esperando outra thread | Primitiva de bloqueio com espera, ou fila limitada com falha rápida |
| Afirmar "livre de espera" sem considerar alocador e falta de página | Reclassificar como livre de bloqueio ou eliminar alocação do caminho |
| Ordem de memória relaxada "porque funcionou na minha máquina" | Ordem sequencial ou liberação/aquisição com revisão formal |
| Teste de linearizabilidade ausente em estrutura própria | Verificador de histórico e estresse com intercalação forçada |

## Exemplo agnóstico

Acumulador de métrica de latência máxima (CAS loop, comutativo e puro) e contador por faixa:

```
// 1. máximo atômico: laço de nova tentativa
procedimento registrar_maximo(alvo, valor):
    atual = ler(alvo)
    enquanto valor > atual:
        se CAS(alvo, atual, valor): retornar
        atual = valor_corrente_devolvido_pelo_CAS   // relê sem novo acesso
    // se valor <= atual não há o que escrever

// 2. contador por faixa (contenção alta, leitura rara e aproximada)
estrutura ContadorFaixado:
    faixas[N]          // cada posição em linha de cache própria (preenchida)

procedimento somar(c, delta):
    i = hash(id_da_thread_atual) mod N
    buscar_e_somar_atomico(c.faixas[i], delta)

função ler_aproximado(c):
    total = 0
    para cada f em c.faixas: total += ler(f)
    retornar total                 // não linearizável com somas concorrentes

// 3. pilha de Treiber com contador de versão contra ABA
Topo = (ponteiro, versao)          // CAS de largura dupla

procedimento empilhar(pilha, valor):
    no = novo_no(valor)
    repetir:
        t = ler(pilha.topo)
        no.proximo = t.ponteiro
        se CAS(pilha.topo, t, (no, t.versao + 1)): retornar

função desempilhar(pilha):
    repetir:
        t = ler(pilha.topo)
        se t.ponteiro == nulo: retornar VAZIO
        prox = t.ponteiro.proximo
        se CAS(pilha.topo, t, (prox, t.versao + 1)):
            valor = t.ponteiro.valor
            retirar_para_liberacao_segura(t.ponteiro)   // nunca liberar já
            retornar valor
```

Observação: o exemplo 3 ainda lê `t.ponteiro.proximo` de um nó que pode ter sido liberado por outra thread; por isso a liberação deve ser adiada (ponteiros de risco, épocas ou coletor), mesmo com contador de versão.

## Referências

**Livros**

- Paul E. McKenney, *Is Parallel Programming Hard, And, If So, What Can You Do About It?*, cap. 5 (Counting: contador atômico global, contador por thread) e cap. 14, seção 14.2 (sincronização não bloqueante: classes de progresso, conjuntos, contador, pilha, fila, aplicabilidade e linearizabilidade) — https://mirrors.edge.kernel.org/pub/linux/kernel/people/paulmck/perfbook/perfbook.2025.12.18a.pdf (página do livro: https://www.kernel.org/pub/linux/kernel/people/paulmck/perfbook/perfbook.html) — embasa: custo de contador atômico global, contador por thread, taxonomia de progresso, ABA em pilha, ceticismo sobre linearizabilidade e critério de custo-benefício.
- Maurice Herlihy e Nir Shavit, *The Art of Multiprocessor Programming*, caps. 10 e 11 (não aberto: citado por conhecimento consolidado; filas e ABA, pilhas e eliminação; a regra de que registradores simples não bastam e CAS é universal está confirmada em https://en.wikipedia.org/wiki/Compare-and-swap) — embasa: ABA em filas/pilhas e reciclagem de memória.
- Brian Goetz et al., *Java Concurrency in Practice*, cap. 15, variáveis atômicas e sincronização não bloqueante (não aberto: citado por conhecimento consolidado; a regra de laço CAS e pilha confirmada em https://en.cppreference.com/w/cpp/atomic/atomic/compare_exchange e https://en.wikipedia.org/wiki/Treiber_stack) — embasa: CAS loop e estruturas não bloqueantes.

**Artigos/papers**

- Michael e Scott, *Simple, Fast, and Practical Non-Blocking and Blocking Concurrent Queue Algorithms* (1996), pseudocódigo em https://www.cs.rochester.edu/research/synchronization/pseudocode/queues.html — embasa: fila com sentinela, ajuda a cauda atrasada, ponteiro com contador.
- Herlihy e Wing, *Linearizability: A Correctness Condition for Concurrent Objects* (1990), e Herlihy, *Wait-Free Synchronization* (1991) (PDFs abertos sem texto extraível; não aberto: citado por conhecimento consolidado; definições confirmadas em https://en.wikipedia.org/wiki/Linearizability e https://en.wikipedia.org/wiki/Non-blocking_algorithm) — embasa: linearizabilidade, localidade e hierarquia de progresso.
- Treiber, *Systems Programming: Coping with Parallelism* (1986) (não aberto; algoritmo confirmado em https://en.wikipedia.org/wiki/Treiber_stack).
- Maged Michael, *Hazard Pointers* (2004) (não aberto; protocolo confirmado em https://en.wikipedia.org/wiki/Hazard_pointer).

**Blogs**

- Jeff Preshing, *An Introduction to Lock-Free Programming* — https://preshing.com/20120612/an-introduction-to-lock-free-programming/ — embasa: definição de livre de bloqueio, RMW atômico, CAS loops, ordem sequencial e armadilhas de plataforma.

**Sites/guias de referência**

- Wikipedia, *ABA problem* — https://en.wikipedia.org/wiki/ABA_problem — embasa: cenário, contador de versão, intermediários, ponteiros de risco, RCU, LL/SC, CAS de largura dupla.
- Wikipedia, *Non-blocking algorithm* — https://en.wikipedia.org/wiki/Non-blocking_algorithm — embasa: livre de espera, de bloqueio, de obstrução e a hierarquia.
- Wikipedia, *Linearizability* — https://en.wikipedia.org/wiki/Linearizability — embasa: ponto de linearização, ordem em tempo real, localidade.
- Wikipedia, *Compare-and-swap* — https://en.wikipedia.org/wiki/Compare-and-swap — embasa: semântica, retentativa, backoff, universalidade do CAS e equivalência com LL/SC.
- Wikipedia, *Treiber stack* — https://en.wikipedia.org/wiki/Treiber_stack — embasa: push/pop por CAS e ABA sem coletor de lixo.
- Wikipedia, *Hazard pointer* — https://en.wikipedia.org/wiki/Hazard_pointer — embasa: protocolo de publicação e lista de liberação adiada.
- cppreference, *std::atomic::compare_exchange* — https://en.cppreference.com/w/cpp/atomic/atomic/compare_exchange — embasa: CAS fraco versus forte, valor esperado atualizado na falha, ordens de memória.
- Documentação do LMAX Disruptor — https://lmax-exchange.github.io/disruptor/user-guide/index.html — embasa: princípio do escritor único, contadores de sequência com preenchimento contra false sharing, vazão com produtor único versus múltiplos.
