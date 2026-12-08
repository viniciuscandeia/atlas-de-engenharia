---
categoria: conceituais
slug: deadlock
titulo: "O que é deadlock e como preveni-lo?"
dificuldade: pleno
frequencia: media
atlas: [concorrencia-e-estado/08-deadlock-livelock-e-starvation, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/15-diagnostico-de-problemas-de-concorrencia, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/12-transacoes-e-niveis-de-isolamento, testes-e-qualidade/18-testes-de-sistemas-concorrentes-e-distribuidos]
---

# O que é deadlock e como preveni-lo?

## Pergunta

O que é um *deadlock*? Dê um exemplo de código que sofre dele, explique as condições para ele ocorrer, como preveni-lo e como diagnosticá-lo em produção, tanto em aplicação quanto em banco de dados.

## Resposta em 30 segundos

*Deadlock* é quando duas ou mais *threads* (ou transações) ficam **bloqueadas para sempre**, cada uma segurando um recurso que a outra precisa. Exemplo clássico: a *thread* 1 pega o lock A e pede o B; a *thread* 2 pega o B e pede o A; ninguém avança. Ele só ocorre se quatro condições valerem ao mesmo tempo (Coffman): **exclusão mútua, posse e espera, ausência de preempção e espera circular**. Prevenir é quebrar uma delas, e a mais prática é a **espera circular**: impor uma **ordem global de aquisição de locks** (por exemplo, sempre travar a conta de menor ID primeiro). Alternativas: pegar tudo de uma vez, usar `tryLock` com *timeout* e desistir, reduzir o escopo dos locks e usar estruturas sem lock. Bancos de dados **detectam** deadlock e abortam uma transação, então a aplicação precisa ser capaz de **repetir** a transação. Em produção, diagnostique com *thread dump* (JVM) ou com o log e as visões de lock do banco.

## Solução recomendada

Resposta completa em sete partes.

**1. Definição e exemplo mínimo.** O tutorial de concorrência da Oracle ilustra com dois amigos que se curvam um ao outro: o método `bow` é `synchronized` (trava o objeto em que foi chamado) e chama `bowBack` do outro, que também é `synchronized`. A *thread* 1 executa `alphonse.bow(gaston)` e trava `alphonse`; a 2 executa `gaston.bow(alphonse)` e trava `gaston`; cada uma então precisa do lock que a outra segura. O resultado depende de tempo: às vezes o programa passa, às vezes trava, o que torna o bug intermitente e difícil de reproduzir.

O mesmo desenho em transferência bancária (versão que trava):

```java
// ERRADO: a ordem dos locks depende dos argumentos.
void transferir(Conta origem, Conta destino, long centavos) {
    synchronized (origem) {
        synchronized (destino) {
            origem.debitar(centavos);
            destino.creditar(centavos);
        }
    }
}
// T1: transferir(A, B, 10)   T2: transferir(B, A, 20)   ->  T1 segura A e espera B; T2 segura B e espera A.
```

```mermaid
flowchart LR
    T1((Thread 1)) -- segura --> LA[Lock A]
    T2((Thread 2)) -- segura --> LB[Lock B]
    T1 -. espera .-> LB
    T2 -. espera .-> LA
```

Um ciclo no grafo "quem espera por quem" (*wait-for graph*) é a assinatura do deadlock.

**2. As quatro condições.** Segundo o texto *Operating Systems: Three Easy Pieces* (OSTEP), o deadlock exige as quatro; se qualquer uma falhar, ele não ocorre:
- **Exclusão mútua**: *threads* reivindicam controle exclusivo de um recurso.
- **Posse e espera**: a *thread* segura recursos enquanto espera por outros.
- **Ausência de preempção**: o recurso não pode ser tomado à força de quem o segura.
- **Espera circular**: existe uma cadeia circular de *threads* em que cada uma segura um recurso pedido pela próxima.

**3. Prevenção (quebre uma condição).** Em ordem de praticidade:
1. **Quebrar a espera circular: ordem total de aquisição.** Toda *thread* pega os locks na mesma ordem (por exemplo, por ID crescente da conta). É a técnica mais usada. O OSTEP lembra que, se a função recebe vários locks, a ordem deve depender de algo estável dos próprios locks (como o endereço ou o ID), e não da ordem dos argumentos.
2. **Quebrar posse e espera: pegar tudo atomicamente.** Adquirir todos os locks de uma vez, protegidos por um lock "mestre". Funciona, mas reduz a concorrência e exige saber de antemão quais locks serão necessários.
3. **Quebrar a ausência de preempção: `tryLock`.** Tente pegar o lock sem bloquear (ou com *timeout*); se falhar, **solte o que já tem** e tente de novo mais tarde. Cuidado com o *livelock*: duas *threads* repetindo o ciclo de pegar, falhar e soltar em sincronia; a saída é esperar um intervalo aleatório (OSTEP).
4. **Quebrar a exclusão mútua: estruturas sem lock** (operações atômicas, *compare-and-swap*): sem lock adquirido, não há deadlock (embora livelock ainda seja possível). Exige cuidado com correção.
5. **Reduzir escopo e duração**: não chame código desconhecido (callbacks, métodos de outros objetos, I/O) com um lock seguro, e mantenha seções críticas curtas. Este é o motivo real do deadlock no exemplo da Oracle: `bow` chama um método de outro objeto segurando o próprio lock.

**Evitação** (diferente de prevenção): o sistema conhece de antemão quais recursos cada tarefa vai pedir e agenda de modo a nunca entrar em estado inseguro; o exemplo clássico é o algoritmo do banqueiro de Dijkstra. É raro na prática por exigir informação prévia e restringir o paralelismo (OSTEP). **Detectar e recuperar**: construir o *wait-for graph*, achar ciclos e abortar uma vítima; é o que os bancos de dados fazem.

**4. Versão corrigida do exemplo.**

```java
// CERTO: ordem global pelo ID da conta; o empate (mesma conta) é tratado à parte.
void transferir(Conta origem, Conta destino, long centavos) {
    if (origem.id() == destino.id()) throw new IllegalArgumentException("mesma conta");
    Conta primeiro = origem.id() < destino.id() ? origem : destino;
    Conta segundo  = primeiro == origem ? destino : origem;
    synchronized (primeiro) {
        synchronized (segundo) {
            origem.debitar(centavos);
            destino.creditar(centavos);
        }
    }
}
```

Com `ReentrantLock`, a alternativa com `tryLock(timeout)` evita bloqueio eterno, mas exige liberar o que já foi adquirido (bloco `finally`) e aceitar a repetição.

**5. Deadlock em banco de dados.** Aqui o banco é o árbitro:
- **O que ocorre**: duas transações seguram locks de linha e pedem as linhas uma da outra. O exemplo da documentação do PostgreSQL: a transação 1 atualiza a conta 11111 e depois a 22222; a transação 2 atualiza a 22222 e depois a 11111. Cada uma espera a linha da outra.
- **Detecção automática**: o PostgreSQL e o InnoDB detectam o ciclo e **abortam uma transação** (a vítima), liberando as demais. Qual será a vítima "é difícil de prever e não deve ser usada como premissa" (PostgreSQL). No PostgreSQL, o banco só inicia a verificação depois que a espera passa de `deadlock_timeout` (1 s por padrão), porque a verificação é custosa.
- **Prevenção**: acessar objetos **na mesma ordem em todas as transações** (ex.: `SELECT ... FROM contas WHERE id IN (1, 2) ORDER BY id FOR UPDATE`), manter transações **curtas** (nunca esperar entrada do usuário com a transação aberta), pedir o **lock mais forte necessário na primeira vez** que tocar o objeto, e criar **índices** nas colunas de `UPDATE ... WHERE` e `SELECT ... FOR UPDATE` para travar menos linhas e intervalos (documentação do MySQL). O nível de isolamento não muda a probabilidade, porque deadlock vem de locks de escrita (MySQL).
- **Tratamento**: **repita a transação** quando ela for abortada por deadlock. A documentação do InnoDB diz que, mesmo com lógica correta, a aplicação "precisa tratar o caso" de repetir a transação (erro 1213 no MySQL; `SQLSTATE 40P01` no PostgreSQL). Use um número limitado de repetições, com espera crescente e *jitter*, e só para transações idempotentes ou sem efeitos externos já realizados.

**6. Diagnóstico em produção.**
- **JVM**: um `jcmd <pid> Thread.print` (ou `jstack <pid>`) lista as *threads* e, quando há deadlock em monitores ou locks do `java.util.concurrent`, aponta o ciclo. Programaticamente, `ThreadMXBean.findDeadlockedThreads()` cobre monitores e sincronizadores como `ReentrantLock`; a documentação ressalva que é para diagnóstico e pode ser caro, e que ciclos que incluem *threads* virtuais não são encontrados. Procure *threads* em estado `BLOCKED` ou `WAITING` por muito tempo, CPU baixa com latência altíssima, *pool* esgotado.
- **PostgreSQL**: ative `log_lock_waits` (registra esperas que passam de `deadlock_timeout`); o log traz as duas consultas do deadlock. Consulte `pg_stat_activity` e `pg_locks` para ver quem espera por quem.
- **MySQL/InnoDB**: `SHOW ENGINE INNODB STATUS` mostra o último deadlock; com `innodb_print_all_deadlocks = ON`, todos vão para o log de erros.
- **Sinal indireto**: aumento de erros de "deadlock detected" ou de *timeouts* de lock, e transações presas.

**7. Deadlock distribuído.** Entre serviços e locks distribuídos não há um árbitro com visão global. Defesas: *timeouts* em tudo (um lock que expira sozinho, ou *lease*), ordem global também entre recursos, evitar manter lock de um serviço enquanto chama outro, e preferir *sagas* e controle otimista a transações distribuídas longas.

## Exemplo

Serviço de pagamentos com 200 *threads* de requisição. Duas transferências simultâneas entre as contas 7 e 9 (7 → 9 e 9 → 7), sem ordem de locks:

1. T1 trava a conta 7. T2 trava a conta 9.
2. T1 pede a 9 e espera. T2 pede a 7 e espera.
3. Cada novo pedido envolvendo 7 ou 9 também fica pendente. Em minutos, as 200 *threads* estão paradas, CPU em ~0% e a latência vai a infinito; o *health check* ainda responde, porque roda em outro *pool*.

**Resposta de incidente**: tirar um `jcmd <pid> Thread.print`; ele mostra "Found one Java-level deadlock" com as duas *threads* e os locks. Mitigação imediata: reiniciar a instância (o deadlock não se resolve sozinho) e, se for banco, a vítima já seria abortada automaticamente. **Correção definitiva**: ordenar por ID (parte 4) e adicionar um teste de estresse com transferências cruzadas.

No banco, a mesma regra: `UPDATE` das duas linhas dentro de uma transação que antes faz `SELECT ... WHERE id IN (7, 9) ORDER BY id FOR UPDATE`. Se ainda assim vier um 40P01, o código repete a transação até 3 vezes com espera de 50, 100 e 200 ms mais *jitter*.

## Quando usar e quando evitar

- **Use ordenação global de locks** sempre que uma operação precisa de mais de um lock ou de mais de uma linha; é barata e eficaz.
- **Use `tryLock` com *timeout*** quando a ordem global é impossível (os recursos só são conhecidos durante a execução) e há uma alternativa razoável em caso de falha.
- **Use repetição de transação** em qualquer código que escreva em banco com vários objetos: é obrigatória, mesmo com boa ordenação.
- **Prefira não ter lock**: confinamento a uma única *thread* (atores, filas por chave), imutabilidade e operações atômicas eliminam a classe de problema.
- **Evite** aninhar locks e chamar código externo com lock seguro; evite transações longas e interativas; evite "resolver" com *timeout* enorme, que só atrasa o diagnóstico.
- **Evite** pegar tudo de uma vez quando a contenção é alta: serializa o sistema.

## Pegadinhas

- **Deadlock não é "lentidão".** É espera infinita; sem detector ou *timeout*, nunca termina. Já a contenção alta só atrasa.
- **Deadlock, livelock e starvation são coisas diferentes.** No livelock, as *threads* continuam ativas e não progridem (o OSTEP cita o ciclo de `tryLock` em sincronia); na *starvation*, uma *thread* nunca consegue o recurso porque outras sempre passam à frente.
- **Ordenar por `hashCode` ou por argumento não funciona.** Colisões de hash e a ordem dos argumentos quebram a garantia; use uma chave única e estável (ID, endereço) com desempate explícito.
- **`synchronized` aninhado em métodos de objetos diferentes** (exemplo da Oracle) esconde a ordem de locks: o deadlock aparece só quando duas chamadas cruzadas coincidem no tempo.
- **Isolamento mais baixo não evita deadlock** em banco; ele nasce de locks de escrita (documentação do MySQL).
- **Deadlock de banco não é bug "do banco".** Ele é esperado em concorrência real; o contrato é: o banco aborta uma vítima, a aplicação repete. Não repetir é o erro.
- **A vítima é imprevisível** (documentação do PostgreSQL): não construa lógica que dependa de qual transação será abortada.
- **Repetir cegamente tem custo**: repetições sem espera e sem limite viram tempestade de repetições e podem criar novo deadlock; repetir transação com efeito externo (e-mail, chamada de API) duplica o efeito.
- **Transação aberta esperando o usuário** segura locks por tempo ilimitado e, se não houver deadlock, a espera é infinita (documentação do PostgreSQL).
- **Nem todo travamento é deadlock**: *thread* esperando uma fila vazia, *pool* de conexões esgotado ou I/O sem *timeout* parecem iguais num *thread dump*, mas não têm ciclo de locks.
- **Só ordem não basta em locks reentrantes mal usados**: segurar um lock e chamar *callback* de terceiros que travam em outra ordem reintroduz o ciclo.

## Follow-ups do entrevistador

- **Escreva um código que sofre deadlock.** → Dois locks A e B; uma *thread* pega A depois B, a outra pega B depois A, com um `sleep` entre as aquisições para forçar o intervalo. Mostre também a correção: mesma ordem nas duas.
- **Como você prova a ausência de deadlock?** → Em pequeno, por argumento de ordem total dos locks (não há ciclo possível); em grande, com análise estática de ordem de locks, ferramentas que registram a ordem de aquisição em tempo de execução, e testes de estresse com entrelaçamentos variados.
- **Como evitar deadlock entre duas transações em SQL?** → Mesma ordem de acesso às linhas, transações curtas, índices adequados, lock mais forte na primeira vez e repetição na aplicação.
- **Diferença entre deadlock e livelock?** → No deadlock as *threads* estão bloqueadas; no livelock estão ativas, mas trocando de estado sem progredir (por exemplo, `tryLock` e liberar em sincronia). Corrige-se o livelock com espera aleatória.
- **Como o banco detecta deadlock?** → Mantém um grafo de espera entre transações; ao detectar um ciclo, escolhe uma vítima e a aborta. No PostgreSQL a verificação só começa depois de `deadlock_timeout`, porque é custosa. Se a detecção estiver desligada (opção do InnoDB), a saída é o *timeout* de espera de lock.
- **E em sistemas distribuídos?** → Não há detector global; use *timeouts* e *leases* em locks, ordem global de recursos, evite segurar lock enquanto chama outro serviço e prefira sagas e controle otimista.
- **O que você faz num deadlock em produção agora?** → Capturar *thread dump* ou o log do banco como evidência antes de reiniciar, reiniciar a instância para recuperar, e abrir a correção da ordem de locks com teste que reproduza o ciclo.

## Ligações com o Atlas

- [Deadlock, livelock e starvation](../../assuntos/concorrencia-e-estado/08-deadlock-livelock-e-starvation.md): condições, prevenção, evitação e detecção em profundidade.
- [Primitivas de sincronização](../../assuntos/concorrencia-e-estado/07-primitivas-de-sincronizacao.md): monitores, mutexes, `tryLock` e como os locks são compostos.
- [Diagnóstico de problemas de concorrência](../../assuntos/concorrencia-e-estado/15-diagnostico-de-problemas-de-concorrencia.md): *thread dumps*, sinais de travamento e investigação.
- [Locks distribuídos, leases e fencing tokens](../../assuntos/concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md): por que lock distribuído precisa de expiração.
- [Locks e contenção no banco](../../assuntos/banco-de-dados/13-locks-e-contencao-no-banco.md): locks de linha, esperas e deadlocks em transações.
- [Transações e níveis de isolamento](../../assuntos/banco-de-dados/12-transacoes-e-niveis-de-isolamento.md): o que o isolamento muda (e não muda) na ocorrência de deadlock.
- [Testes de sistemas concorrentes e distribuídos](../../assuntos/testes-e-qualidade/18-testes-de-sistemas-concorrentes-e-distribuidos.md): como reproduzir entrelaçamentos que causam deadlock.

## Referências

**Livros**
- Remzi e Andrea Arpaci-Dusseau, *Operating Systems: Three Easy Pieces*, capítulo "Common Concurrency Problems" — https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf — embasa: as quatro condições, prevenção por ordem total de locks, `trylock` e livelock, evitação (algoritmo do banqueiro) e detecção.

**Sites/guias de referência**
- PostgreSQL, "Explicit Locking", seção Deadlocks — https://www.postgresql.org/docs/current/explicit-locking.html — embasa: exemplo de duas transações em ordem oposta, detecção automática com aborto de uma vítima, vítima imprevisível, prevenção por ordem consistente e repetição.
- PostgreSQL, "Lock Management" (parâmetros de configuração) — https://www.postgresql.org/docs/current/runtime-config-locks.html — embasa: `deadlock_timeout` (padrão 1 s), custo da verificação e `log_lock_waits`.
- MySQL, "Deadlocks in InnoDB" — https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks.html — embasa: detecção e vítima, necessidade de repetir a transação, `SHOW ENGINE INNODB STATUS`, `innodb_print_all_deadlocks`, como minimizar (transações curtas, mesma ordem, índices) e isolamento não altera a probabilidade.
- Oracle, "The Java Tutorials: Deadlock" — https://docs.oracle.com/javase/tutorial/essential/concurrency/deadlock.html — embasa: definição e o exemplo de `synchronized` cruzado (Alphonse e Gaston).
- Oracle, `ThreadMXBean` (Java SE 21 API) — https://docs.oracle.com/en/java/javase/21/docs/api/java.management/java/lang/management/ThreadMXBean.html — embasa: `findDeadlockedThreads` e `findMonitorDeadlockedThreads`, uso para diagnóstico e limite com *threads* virtuais.
