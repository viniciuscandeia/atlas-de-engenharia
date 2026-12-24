---
assunto: banco-de-dados
topico: locks-e-contencao-no-banco
resumo: Modos, granularidade e conflitos de lock; bloqueio pessimista e otimista; deadlocks; filas com SKIP LOCKED; transações longas, DDL e diagnóstico de contenção.
quando_ler: ao escrever transações que atualizam linhas concorrentes, projetar fila de trabalho no banco, definir timeouts, investigar lentidão por espera de lock ou planejar DDL em tabela quente
relacionados: [banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/15-migrations-de-schema, banco-de-dados/09-indices, banco-de-dados/24-operacao-e-saude-do-banco, banco-de-dados/11-acesso-a-dados-pela-aplicacao]
---
# Locks e contenção no banco

Fora do escopo, com link: semântica dos níveis de isolamento em [12-transacoes-e-niveis-de-isolamento](./12-transacoes-e-niveis-de-isolamento.md); DDL seguro em [15-migrations-de-schema](./15-migrations-de-schema.md); race conditions, locks distribuídos e locking na aplicação em ../concorrencia-e-estado/ (assunto 15); filas como arquitetura de mensageria em ../mensageria-e-processamento-assincrono/ (assunto 8).

## Conceitos

**Lock** é um registro que o banco mantém para impedir que duas transações façam operações incompatíveis sobre o mesmo recurso. Ele só existe enquanto há concorrência: sem conflito não há espera. Contenção é o custo de esperar: latência, filas de sessões bloqueadas, esgotamento do pool de conexões.

**Modos básicos.** Compartilhado (S, leitura) e exclusivo (X, escrita). S é compatível com S; X não é compatível com nada. Quase todos os bancos refinam isso com modos intermediários (ex.: "atualizar sem alterar chave", "compartilhar só a chave") para que a verificação de chave estrangeira não bloqueie atualizações de colunas comuns.

**Granularidade.** Recursos formam uma hierarquia: banco → tabela → página → linha. Granularidade grossa tem pouco custo de gestão e pouca concorrência; fina tem muita concorrência e custo maior. A solução clássica é o bloqueio em múltiplas granularidades: antes de travar uma linha, a transação adquire um **lock de intenção** (IS, IX, SIX) na tabela. A intenção só conflita com travas de tabela inteira, então uma operação de tabela inteira detecta em O(1) que há linhas travadas, sem varrê-las.

Matriz de compatibilidade em nível de tabela (mesma lógica da hierarquia clássica):

| Pedido \ Mantido | X | IX | S | IS |
|---|---|---|---|---|
| X | não | não | não | não |
| IX | não | sim | não | sim |
| S | não | não | sim | sim |
| IS | não | sim | sim | sim |

**O que cada comando costuma adquirir** (varia por motor; confirme no manual do motor adotado):

- Leitura simples consistente (snapshot): em motores com versionamento de linhas, não toma lock de linha; toma no máximo um lock de tabela que só conflita com DDL pesado.
- `UPDATE`/`DELETE`: lock exclusivo de linha nas linhas afetadas, mais lock de tabela de intenção de escrita (compatível entre escritores).
- `SELECT ... FOR UPDATE` / `FOR SHARE`: lock de linha explícito exclusivo/compartilhado nas linhas retornadas.
- `INSERT`: lock na linha nova; em tabelas com contador automático pode haver lock de tabela de curta duração.
- DDL que reescreve ou altera estrutura (`ALTER`, `DROP`, `TRUNCATE`, reorganização): lock de tabela exclusivo que conflita até com leitura simples.
- Criar índice sem a variante "concorrente/online": bloqueia escritas durante toda a construção.

**Locks de linha em motores com versionamento.** Bloqueiam só escritores e outros bloqueadores da mesma linha, nunca leitores simples. Podem não ter limite de memória (a marca fica na própria linha, o que gera escrita em disco ao fazer `FOR UPDATE`). Já o lock de tabela vive numa tabela de locks em memória de tamanho limitado.

**Gap lock e next-key lock.** Em motores que implementam isolamento repetível por travamento de índice, uma varredura com lock trava também os **intervalos entre registros do índice** (gap) e o registro mais o intervalo anterior (next-key), para impedir fantasmas. Consequências práticas:

- `SELECT ... WHERE c BETWEEN 10 AND 20 FOR UPDATE` impede inserir 15 mesmo que 15 não exista.
- Igualdade em índice único sobre linha existente trava só o registro. Coluna sem índice ou com índice não único trava também o intervalo anterior; sem índice utilizável, a varredura toca (e trava) muito mais registros.
- Gap locks só inibem inserção: dois gap locks sobre o mesmo intervalo não conflitam entre si. O conflito aparece quando outro `INSERT` (que adquire um lock de "intenção de inserção" no intervalo) tenta entrar.
- Inserções em posições distintas do mesmo intervalo não se bloqueiam. Em nível de isolamento mais baixo (leitura confirmada), gap locking costuma ser desligado, exceto para verificação de chave estrangeira e de chave duplicada.
- Motores que não travam intervalos tratam fantasmas por outro mecanismo (detecção de conflito de leitura/escrita, abortando uma transação); aí o efeito aparece como erro de serialização e não como espera.

**`NOWAIT` e `SKIP LOCKED`.** `FOR UPDATE NOWAIT` falha imediatamente se alguma linha selecionada estiver travada. `FOR UPDATE SKIP LOCKED` ignora silenciosamente as linhas travadas. Ambas atuam só no lock de linha; o lock de tabela de intenção continua sendo adquirido normalmente. `SKIP LOCKED` produz uma visão inconsistente dos dados por construção: serve para consumidores concorrentes de uma tabela com perfil de fila, não para relatório ou regra de negócio que precisa ver tudo.

**Advisory lock.** Lock cujo significado é definido pela aplicação: o banco guarda e arbitra o identificador, mas não o associa a nenhuma linha. Duas variantes: por sessão (fica até liberar explicitamente ou a sessão terminar, **ignora** commit/rollback) e por transação (liberado no fim da transação, comporta-se como lock normal). Úteis para exclusão mútua de uma tarefa lógica (ex.: "somente uma instância roda a manutenção X") sem manter uma linha-flag; são mais baratos e não geram inchaço de tabela. O espaço de locks é compartilhado com os demais e limitado.

**Bloqueio otimista por coluna de versão.** Não adquire lock durante o "pensamento" do usuário. A linha carrega um número de versão; a atualização é condicional:

```
UPDATE produto SET quantidade = :nova, versao = :versao_lida + 1
 WHERE id = :id AND versao = :versao_lida;
-- linhas afetadas = 0  =>  outra transação alterou: conflito
```

O banco só garante atomicidade do teste-e-escrita; quem interpreta "0 linhas afetadas" como conflito e decide reler/reaplicar/falhar é o acesso a dados da aplicação (ver [11-acesso-a-dados-pela-aplicacao](./11-acesso-a-dados-pela-aplicacao.md)). Resolve **lost update** sem segurar lock entre leitura e escrita.

**Deadlock.** Ciclo de espera: cada transação segura um lock de que outra precisa. O banco detecta o ciclo (grafo de espera, verificado após um intervalo configurável) e aborta uma vítima; qual é difícil de prever. Mesmo com lógica correta, a aplicação **precisa** estar preparada para repetir a transação. Se a detecção estiver desligada, só o timeout de espera por lock rompe o ciclo. Causa mais comum: transações travando linhas das mesmas tabelas em ordens opostas; também ocorre com varreduras de intervalo que travam gaps em ordens diferentes. O nível de isolamento não altera muito a probabilidade, porque o deadlock nasce de escritas.

**Fila de locks e bloqueio em cadeia.** Pedidos de lock são enfileirados. Se um lock exclusivo de tabela (DDL) espera atrás de uma transação longa que segura lock compatível com leituras, **toda leitura e escrita nova que chegar depois entra na fila atrás do DDL**, mesmo sem conflito com a transação longa. A causa raiz é a transação longa; o DDL é o amplificador. Resultado: pool de conexões esgotado e indisponibilidade total.

**Transação ociosa.** Transação aberta sem executar nada (cliente esperando input, bug de vazamento de conexão, job externo lento) segura seus locks e também fixa o snapshot, impedindo a limpeza de versões antigas de linhas. O efeito secundário é inchaço de tabela e índice e lentidão progressiva em tabelas de alta rotatividade (filas).

**Timeouts relevantes** (nomes genéricos):

- timeout de espera por lock: aborta o comando que espera mais que N por um lock; vale por tentativa de aquisição e cobre locks explícitos e implícitos.
- timeout de comando: limita a duração total do comando. Se for menor ou igual ao timeout de espera por lock, o de lock nunca dispara.
- `idle_in_transaction_timeout`: encerra a sessão ociosa dentro de transação.
- `transaction_timeout`: limita a duração total da transação.
- tempo de espera para disparar a detecção de deadlock: normalmente 1 s; também define quando o log de espera por lock registra.

## Regras

1. **DEVE** adquirir locks de linhas e tabelas sempre na mesma ordem global em todas as transações (ex.: ordenar ids ascendente antes de atualizar um lote; mesma sequência de tabelas). Porque: ordem consistente elimina o ciclo de espera, que é a causa de quase todo deadlock.
2. **DEVE** tratar falha por deadlock e por serialização como evento normal: repetir a transação **inteira** (não só o comando), com limite de tentativas e espera com jitter. Porque: a vítima é imprevisível e a lógica correta ainda assim pode ser abortada.
3. **DEVE** manter transações curtas: nada de chamada de rede, input de usuário ou processamento pesado entre `BEGIN` e `COMMIT`. Porque: locks duram até o fim da transação; duração é o multiplicador de toda contenção.
4. **DEVE** configurar `idle_in_transaction_timeout` e timeout de comando por papel/serviço (não só globalmente no arquivo do servidor). Porque: transação ociosa segura locks e impede a limpeza de versões antigas.
5. **DEVE** definir timeout de espera por lock curto (centenas de ms a poucos segundos) na sessão que executa DDL em tabela com tráfego, e repetir com backoff exponencial quando estourar. Porque: o DDL esperando é amplificador da fila; falhar rápido libera os pedidos enfileirados.
6. **DEVE** ter índice nas colunas de `WHERE` de `UPDATE`, `DELETE` e `SELECT ... FOR UPDATE`. Porque: sem índice a varredura trava (ou toca) registros e intervalos demais, ampliando conflito e deadlock.
7. **DEVE** pedir o modo de lock mais forte necessário **na primeira vez** que tocar o recurso (ex.: `FOR UPDATE` direto, em vez de ler com lock compartilhado e depois atualizar). Porque: a promoção compartilhado→exclusivo entre duas transações é um deadlock clássico.
8. **DEVE** conferir o número de linhas afetadas em toda atualização condicional por versão e tratar zero como conflito. Porque: ignorar o resultado reintroduz o lost update silenciosamente.
9. **DEVE** usar `SKIP LOCKED` (e não espera bloqueante) quando vários consumidores disputam uma tabela-fila, com `ORDER BY` por chave indexada e `LIMIT` pequeno. Porque: espera bloqueante serializa os consumidores no mesmo primeiro registro.
10. **DEVERIA** preferir bloqueio otimista por versão quando o conflito é raro e há tempo de reflexão entre leitura e escrita (formulários, APIs com leitura-modifica-escreve). Porque: não segura lock durante a janela, não consome conexão e escala melhor.
11. **DEVERIA** preferir bloqueio pessimista (`FOR UPDATE`) quando o conflito é frequente ou o custo de repetir é alto (saldos, estoque disputado, alocação de recurso único). Porque: repetições otimistas sob alta contenção geram tempestade de retries.
12. **DEVERIA** usar `NOWAIT` quando a operação não puder esperar (interface interativa, trabalho opcional) e traduzir a falha em resposta rápida "ocupado". Porque: espera em fila de lock é invisível ao usuário e consome conexões.
13. **DEVERIA** usar lock advisory por transação (não por sessão) para exclusão mútua de tarefas lógicas. Porque: o por sessão persiste após rollback e quando o pool reutiliza a conexão, deixando locks pendurados.
14. **DEVERIA** reduzir a janela de locks agressivos: preparar dados fora da tabela alvo e só no fim adquirir o lock forte. Porque: o tempo sob lock exclusivo é o que causa indisponibilidade.
15. **DEVERIA** habilitar o log de esperas longas por lock e o log completo de deadlocks. Porque: contenção intermitente é impossível de capturar ao vivo.
16. **EVITAR** `LOCK TABLE` explícito e locks de tabela inteira em OLTP. Porque: serializa todos os escritores; prefira transações e locks de linha.
17. **EVITAR** funções de lock advisory em consultas com `LIMIT`/`WHERE` sem subconsulta que fixe o conjunto. Porque: a ordem de avaliação não é garantida e a consulta pode travar linhas além do esperado.
18. **EVITAR** `FOR UPDATE` em `SELECT` com agregação, `DISTINCT`, `GROUP BY` ou operações de conjunto (geralmente proibido) e `ORDER BY` em nível de isolamento baixo sem entender que as linhas podem sair fora de ordem após o desbloqueio. Porque: o lock é aplicado depois da ordenação; valores de ordenação podem mudar enquanto esperava.
19. **EVITAR** usar a tabela de trabalho (fila) com transações longas rodando no mesmo banco, inclusive em réplicas com feedback de snapshot. Porque: versões mortas não podem ser removidas e cada varredura da fila passa a pular lixo.
20. **EVITAR** depender de qual transação será a vítima do deadlock. Porque: o critério é interno e instável.
21. **DEVE** tornar idempotente o processamento de item reivindicado com prazo, conferir linhas afetadas ao concluir e ao renovar, e usar prazo maior que o pior caso do lote ou renovado por batimento. Porque: worker lento perde a reivindicação e outro processa o mesmo item; a entrega é ao menos uma vez. Ver [consumidores idempotentes](../mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md) e [leases e fencing](../concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Conflito raro, janela de edição longa (usuário, API em duas chamadas) | Coluna de versão + `UPDATE ... WHERE versao = :lida`, checar linhas afetadas | Se conflito frequente, pessimista |
| Conflito frequente ou retentativa cara (saldo, estoque, reserva) | `SELECT ... FOR UPDATE` dentro de transação curta, na ordem canônica | Considerar atualização atômica em um comando (`SET x = x - n WHERE x >= n`) sem ler antes |
| Cálculo é uma única expressão sobre a linha | Atualização atômica no comando, sem lock explícito | Ler-modificar-escrever com versão ou `FOR UPDATE` |
| Vários consumidores tiram itens de uma tabela-fila | `FOR UPDATE SKIP LOCKED ... LIMIT n` em transação curta; marcar como em processamento e commitar logo | Se precisa de ordem estrita global, um único consumidor ou partição por chave |
| Item de fila precisa de processamento longo | Reivindicar (status + dono + prazo) em transação curta, processar fora de forma idempotente, concluir em outra transação conferindo linhas afetadas, recuperar prazos vencidos | Manter o lock por todo o processamento só se for curto e o motor tolerar |
| Operação pode ser pulada ou recusada se ocupada | `NOWAIT`, responder "ocupado" | timeout de espera por lock com repetição |
| Exclusão mútua de tarefa lógica sem linha natural | Lock advisory de transação | Linha-semáforo com `FOR UPDATE` quando precisa de auditoria/estado |
| Atualização em lote de várias linhas | Ordenar chaves e atualizar na mesma ordem; lotes pequenos | Se a ordem for impossível, aceitar e repetir após deadlock |
| Precisa travar intervalo para evitar inserção (unicidade lógica) | Preferir constraint única/exclusão no banco | Lock de intervalo ou nível serializável |
| Varreduras com lock tocam registros demais | Criar/ajustar índice na condição | Reescrever consulta para chave exata |
| DDL em tabela com tráfego | timeout de espera por lock curto + repetição com backoff; olhar transações longas antes | Janela de manutenção |
| Transação longa de relatório | Rodar em réplica dedicada ou com timeout; nunca na tabela quente em escrita | Aceitar só com limite de duração |
| Fila de lock crescendo | Achar a raiz da cadeia (quem bloqueia o bloqueador) e tratá-la, em vez de matar vítimas na ponta | Cancelar a sessão raiz se sem impacto |
| Deadlocks frequentes | Habilitar log de todos os deadlocks, comparar as duas instruções do ciclo | Reordenar, encurtar, indexar |

> Nota (posição minoritária): alguns autores defendem desligar a detecção de deadlock em cargas de altíssima concorrência por custo, confiando só no timeout de espera. A posição dominante é manter a detecção ligada e ajustar o intervalo, porque o timeout sozinho prolonga cada deadlock por segundos.

> Nota (posição minoritária): há quem sugira usar locks de tabela explícitos para manutenção simples e previsível. A prática dominante em OLTP é evitá-los e usar variantes online/concorrentes do DDL.

## Checklist

**Ao planejar**

- [ ] Mapeei quais recursos cada transação toca e em que ordem; defini uma ordem canônica (por tabela e por chave).
- [ ] Escolhi explicitamente pessimista, otimista (versão) ou atômico por comando para cada caso de escrita concorrente.
- [ ] Tabelas atualizadas por concorrência têm coluna de versão quando o fluxo é leitura-modifica-escreve com janela.
- [ ] Defini timeout de espera por lock, timeout de comando, timeout de transação ociosa e de transação por serviço/papel.
- [ ] Há política de repetição (limite, backoff, jitter) para deadlock, serialização e timeout de lock.
- [ ] Nenhuma chamada externa dentro da transação.
- [ ] Fila no banco: índice parcial/ordenado na coluna de seleção, lote pequeno, estado explícito, recuperação de itens abandonados.
- [ ] Planejei como medir: log de espera por lock, log de deadlocks, consulta de bloqueadores, métrica de duração máxima de transação.
- [ ] Locks advisory têm namespace documentado e variante por transação.

**Ao revisar**

- [ ] Toda atualização condicional por versão confere linhas afetadas.
- [ ] Nenhum `FOR UPDATE` sem índice de apoio na condição.
- [ ] Lotes ordenados antes de atualizar; sem leitura compartilhada seguida de promoção.
- [ ] Nenhum `LOCK TABLE`/DDL sem timeout de espera por lock e repetição em caminho com tráfego.
- [ ] Consumidor de fila não segura transação durante o trabalho longo, processa de forma idempotente e confere linhas afetadas ao concluir.
- [ ] Nenhuma sessão fica "ociosa em transação" por mais que o limite; pool não vaza conexão com transação aberta.
- [ ] Locks advisory por sessão não são usados com pool de conexões sem liberação garantida.
- [ ] Testes de concorrência (duas sessões intercaladas) cobrem o cenário de conflito.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Picos de "deadlock detected" entre duas rotas que atualizam as mesmas tabelas | Alinhar ordem de acesso; ordenar chaves do lote; encurtar transação |
| Tudo trava durante migration; pool esgotado; causa raiz é uma consulta longa antiga | timeout de espera por lock + repetição; matar/limitar transação longa; checar antes de rodar DDL |
| Muitas sessões "ociosas em transação" | Timeout de ociosidade; corrigir vazamento de transação/conexão na aplicação |
| Consumidores de fila todos esperando a mesma linha | `SKIP LOCKED` com lote pequeno |
| Fila fica lenta com o tempo apesar de poucas linhas vivas | Matar transações longas, limpeza de versões mortas, índice com predicado, mover itens em lote |
| Atualização perdida apesar de transação | Versão na linha e checagem de linhas afetadas; ou `FOR UPDATE` |
| `UPDATE` varre tabela e trava o mundo | Índice na condição; localizar por chave exata |
| Deadlock por promoção de lock compartilhado para exclusivo | Pedir `FOR UPDATE` na leitura que precede a escrita |
| Lock advisory por sessão "preso" depois de falha | Usar variante por transação; garantir liberação em `finally` |
| Retry apenas do último comando após deadlock | Repetir transação inteira |
| `FOR UPDATE` + `LIMIT` sem ordenação estável | Ordenar por chave única indexada |
| Gap lock bloqueando inserções inesperadamente | Índice único e igualdade exata; avaliar nível de isolamento (ver [12-transacoes-e-niveis-de-isolamento](./12-transacoes-e-niveis-de-isolamento.md)) |
| Matar sessões da ponta da fila de bloqueio sem resolver | Achar o bloqueador raiz (quem não está esperando ninguém) |

## Exemplo agnóstico

Esquema neutro: `conta(id, saldo, versao)` e `tarefa(id, status, dono, prazo, criada_em)` com índice em `(status, criada_em)` para os pendentes.

**1. Transferência sem deadlock (pessimista, ordem canônica).**

```
funcao transferir(origem, destino, valor):
  repetir ate 5 vezes com backoff exponencial + jitter:
    BEGIN
    definir timeout de espera por lock = 2s (escopo da transação)
    ids = ordenar_ascendente([origem, destino])
    SELECT id FROM conta WHERE id IN (ids) ORDER BY id FOR UPDATE   -- sempre mesma ordem
    UPDATE conta SET saldo = saldo - valor WHERE id = origem AND saldo >= valor
    se linhas_afetadas = 0: ROLLBACK; erro("saldo insuficiente")
    UPDATE conta SET saldo = saldo + valor WHERE id = destino
    COMMIT; retorna ok
  se falha = deadlock | serializacao | timeout_de_lock: ROLLBACK; continua o laco
  senao: ROLLBACK; propaga
```

**2. Edição otimista (leitura longe da escrita).**

```
c = SELECT id, nome, versao FROM conta WHERE id = :id       -- sem lock
-- usuário edita...
n = UPDATE conta SET nome = :novo, versao = :v + 1 WHERE id = :id AND versao = :v
se n = 0: conflito -> reler, mostrar diferença, pedir nova confirmação
```

**3. Consumidor de fila sem contenção (reivindicar curto, processar fora).**

```
reivindicacao = identificador_unico()    -- novo a cada reivindicação, não por worker
BEGIN
  t = SELECT id FROM tarefa
       WHERE status = 'pendente'
       ORDER BY criada_em
       LIMIT 10
       FOR UPDATE SKIP LOCKED
  UPDATE tarefa SET status = 'em_processamento', dono = :reivindicacao,
                    prazo = agora() + intervalo      -- maior que o pior caso do lote
   WHERE id IN (t.ids)
COMMIT                                   -- lock liberado em milissegundos

para cada id em t:                       -- fora da transação
  processar(id, chave_idempotencia = id) -- pode repetir: queda antes de concluir ou prazo vencido
  n = UPDATE tarefa SET status = 'concluida' WHERE id = :id AND dono = :reivindicacao
  se n = 0: perdeu a reivindicação; registrar possível duplicidade e parar o lote

-- batimento, se o trabalho puder passar do prazo
n = UPDATE tarefa SET prazo = agora() + intervalo
     WHERE dono = :reivindicacao AND status = 'em_processamento'
se n = 0: parar o lote                   -- não resta item em posse deste worker

-- recuperação de abandonados (job periódico)
UPDATE tarefa SET status = 'pendente', dono = NULL
 WHERE status = 'em_processamento' AND prazo < agora()
```

**4. DDL em tabela quente.**

```
repetir ate N vezes:
  definir timeout de espera por lock = 1s
  tentar: ALTER TABLE conta ADD COLUMN apelido texto      -- exige lock exclusivo
  se estourou o timeout de espera por lock: esperar(backoff); continuar
  senao: parar
-- se continua falhando: investigar quem segura lock (transação longa)
```

**5. Diagnóstico (conceitual).** (a) listar sessões com lock não concedido; (b) para cada uma, obter quem a bloqueia; (c) subir a cadeia até o bloqueador raiz (o que não espera ninguém); (d) olhar há quanto tempo a transação dele está aberta e o último comando; (e) decidir: aguardar, cancelar o comando ou encerrar a sessão; (f) corrigir a causa na aplicação (transação longa, ordem, índice).

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo sobre transações (locks, lost update, isolamento) — https://dataintensive.net/ — embasa: referência de livro sobre bloqueio otimista/pessimista e controle de concorrência (a página oficial aberta não lista o sumário; o conteúdo específico do capítulo não foi lido).

**Artigos/papers**

- Jim Gray, Raymond Lorie, Gianfranco Putzolu, Irving Traiger, *Granularity of Locks and Degrees of Consistency in a Shared Data Base* (1976), resumo comentado — https://mwhittaker.github.io/papers/html/gray1976granularity.html — embasa: hierarquia de granularidade, modos IS/IX/S/SIX/X, matriz de compatibilidade e protocolo de locks de intenção.
- Vlad Mihalcea, "Optimistic locking with a version property" — https://vladmihalcea.com/optimistic-locking-version-property-jpa-hibernate/ — embasa: `UPDATE ... WHERE versao = ?` e contagem de linhas afetadas como detecção de conflito.

**Blogs**

- Brandur Leach, "Postgres Queues" (brandur.org) — https://brandur.org/postgres-queues — embasa: efeito de transações longas e versões mortas sobre tabelas-fila, mitigações (predicado, jitter, lotes) e monitoramento.
- Xata, "Schema changes and the Postgres lock queue" — https://xata.io/blog/migrations-and-exclusive-locks — embasa: fila de locks, DDL como amplificador, timeout de espera por lock curto e repetição com backoff, diagnóstico por bloqueadores.
- Citus Data, "When Postgres blocks: 7 tips for dealing with locks" — https://www.citusdata.com/blog/2018/02/22/seven-tips-for-dealing-with-postgres-locks/ — embasa: timeout de espera por lock antes de DDL, ordenação consistente contra deadlock, criação concorrente de índice, evitar locks agressivos.

**Sites/guias de referência**

- Documentação do PostgreSQL, Explicit Locking — https://www.postgresql.org/docs/current/explicit-locking.html — embasa: modos e conflitos de lock de tabela e de linha, deadlocks e práticas, advisory locks (sessão vs transação, armadilha com LIMIT).
- Documentação do PostgreSQL, SELECT (Locking Clause) — https://www.postgresql.org/docs/current/sql-select.html — embasa: `NOWAIT`, `SKIP LOCKED`, restrições, ordem e `LIMIT` com locking.
- Documentação do PostgreSQL, Client Connection Defaults — https://www.postgresql.org/docs/current/runtime-config-client.html — embasa: timeout de espera por lock, timeout de comando, `idle_in_transaction_session_timeout`, `transaction_timeout`.
- Documentação do PostgreSQL, Lock Management — https://www.postgresql.org/docs/current/runtime-config-locks.html — embasa: `deadlock_timeout` e `max_locks_per_transaction`.
- Documentação do MySQL 8.0, InnoDB Locking — https://dev.mysql.com/doc/refman/8.0/en/innodb-locking.html — embasa: locks de intenção e matriz, record/gap/next-key/insert intention locks, gap lock desligado em leitura confirmada.
- Documentação do MySQL 8.0, Deadlocks in InnoDB — https://dev.mysql.com/doc/refman/8.0/en/innodb-deadlocks.html — embasa: causas de deadlock, detecção, log de todos os deadlocks e minimização.
- PostgreSQL Wiki, Lock Monitoring — https://wiki.postgresql.org/wiki/Lock_Monitoring — embasa: consultas de sessões bloqueadas/bloqueadoras, log de esperas e ajuste do tempo de detecção.
