---
categoria: incidentes
slug: leitura-de-replica-com-dado-atrasado
titulo: "Usuários não veem o que acabaram de gravar por causa do atraso da réplica: como resolver?"
dificuldade: senior
frequencia: media
atlas: [banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/24-operacao-e-saude-do-banco, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/08-garantias-de-sessao, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento]
---

# Usuários não veem o que acabaram de gravar por causa do atraso da réplica: como resolver?

## Cenário

Uma rede social usa PostgreSQL com um primário e três réplicas de leitura assíncronas; a aplicação envia `SELECT` para as réplicas por um balanceador, e `INSERT/UPDATE` para o primário. Desde a manhã chegam relatos: o usuário publica um comentário, a tela recarrega e o comentário não aparece; às vezes aparece, some e aparece de novo; outros usuários dizem que o perfil "voltou" a um valor antigo. O banco está saudável, sem erros, a CPU do primário em 40%. Hoje, um *job* noturno de reprocessamento passou a rodar em horário comercial e grava 20 mil linhas por segundo.

Isso é **atraso de replicação** (*replication lag*): com replicação assíncrona, a réplica aplica as mudanças depois do primário, e uma leitura que cai nela vê o passado. O sintoma parece um defeito de interface, mas a causa é de consistência.

## Perguntas a fazer

- **O dado aparece depois de quanto tempo?** Alguns segundos é lag normal; minutos é problema de aplicação do log na réplica.
- **O que o usuário vê é a própria escrita ou a de outro?** A própria (*read-your-writes*) tem solução barata; ver escrita de outro com consistência forte é mais caro.
- **O comportamento é intermitente (some e volta)?** Indica leituras que ora caem em réplica atrasada, ora em outra mais atualizada: falta de leituras monotônicas.
- **Quantas réplicas e todas atrasadas igualmente?** Uma réplica ruim indica problema local (disco, rede, consulta longa); todas, carga de escrita.
- **Qual o lag medido e qual o tolerado?** Defina o requisito: o produto aceita 5 s de defasagem em feeds, mas não em "meus dados" ou em saldo.
- **O que mudou?** Novo job de escrita, DDL, `VACUUM`, *failover* recente, réplica nova sincronizando, mudança no balanceador, nova camada de cache.
- **Há cache entre a aplicação e o banco?** A defasagem pode ser do cache, não da réplica.
- **A replicação é assíncrona ou semissíncrona?** Define quais soluções estão disponíveis sem custo de escrita.

## Mitigação imediata

1. **Mandar para o primário as leituras que precisam estar atuais** (fluxos logo após escrita: tela de confirmação, "meu perfil", "meus pedidos"). Via flag de configuração, sem deploy: `READ_AFTER_WRITE_PRIMARY=true`. O primário aguenta um aumento de leitura nesse conjunto pequeno, mas monitore a CPU e as conexões.
2. **Tirar do balanceador a réplica mais atrasada** (ou todas acima de um limite de lag) para o tráfego sem mais defasagem do que o aceitável. Sem réplica saudável, leitura vai ao primário (degradação consciente de capacidade).
3. **Reduzir a causa da carga**: pausar ou limitar o *job* de reprocessamento (lotes menores, pausas entre lotes), porque ele alimenta o lag.
4. **Comunicar** suporte e produto: defasagem esperada até X minutos, com a janela de correção.
5. Não "reiniciar réplicas" para tentar zerar o lag: reiniciar interrompe a aplicação do log e frequentemente aumenta o atraso.

## Diagnóstico

Antes de tudo, meça o lag de ponta a ponta. A coisa que o usuário sente é o **atraso de aplicação (replay)**, não o de transporte do log.

**PostgreSQL.** No primário, `pg_stat_replication` mostra por réplica as colunas `write_lag`, `flush_lag` e `replay_lag` (intervalos entre o *flush* local do WAL e a confirmação de que a réplica o escreveu, o descarregou em disco e o aplicou) e `sync_state` (`async`, `potential`, `sync` ou `quorum`). O `replay_lag` é o que a aplicação percebe:

```sql
-- no primário
SELECT application_name, state, sync_state,
       write_lag, flush_lag, replay_lag,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS bytes_atrasados
FROM pg_stat_replication;

-- na réplica: idade do último replay (só confiável com escritas contínuas)
SELECT pg_is_in_recovery(),
       now() - pg_last_xact_replay_timestamp() AS idade_do_replay;
```

Compare LSN com `pg_wal_lsn_diff`, não como texto.

**MySQL.** Na réplica, `SHOW REPLICA STATUS\G`: `Replica_IO_Running` e `Replica_SQL_Running` devem estar em `Yes`; `Seconds_Behind_Source` é só uma **estimativa**: depende de *timestamps* dos eventos, pode ser 0 quando a conexão caiu e ainda não foi detectada e oscilar entre 0 e valores grandes. Alternativas mais confiáveis: comparar `Retrieved_Gtid_Set` e `Executed_Gtid_Set`, ou gravar um *heartbeat* com *timestamp* no primário e ler a diferença na réplica.

Hipóteses por probabilidade e o que as confirma:

| # | Hipótese | Sinal |
|---|---|---|
| 1 | **Rajada de escrita no primário** (job, importação, reprocessamento) maior do que a réplica consegue aplicar | `replay_lag` e bytes atrasados sobem junto com a taxa de WAL; `sent_lag`/`write_lag` baixos e `replay_lag` alto: gargalo no replay, não na rede |
| 2 | **Aplicação do log limitada** (replay de um único fluxo; no MySQL, SQL thread única sem paralelismo) | CPU de um núcleo da réplica saturada, os demais ociosos; no MySQL, `replica_parallel_workers` baixo |
| 3 | **Consulta longa na própria réplica em conflito com o replay** | Lag cresce enquanto roda um `SELECT` analítico na réplica; relatórios na réplica; conflitos de recuperação nos logs |
| 4 | **Disco ou I/O da réplica mais lento que o do primário** | `iostat -x 1` com `await` alto; `flush_lag` alto em relação a `write_lag` |
| 5 | **Rede entre primário e réplica** (banda, perda, entre regiões) | `write_lag` alto desde o início; `sent_lsn` bem à frente de `write_lsn` |
| 6 | **Operação pesada** (DDL longo, `VACUUM FULL`, reindexação, criação de índice) | Linha do tempo do evento coincide com o lag |
| 7 | **Réplica subdimensionada** ou compartilhando máquina com outra carga | Lag crônico em apenas uma réplica |
| 8 | **Cache entre app e banco** servindo dado velho | Lag das réplicas normal, mas o dado velho persiste; TTL ou invalidação faltante |

Conclusão que o candidato deve chegar: no cenário, a hipótese 1 (rajada de escrita do job) com `replay_lag` na casa dos minutos explica o sintoma; a hipótese 3 deve ser descartada olhando as consultas rodando nas réplicas.

## Causas raiz comuns

- Arquitetura que lê de réplica assíncrona **sem política de consistência** para quem acabou de escrever.
- Carga de escrita sem limitação (jobs, migrações de dados em lote) concorrendo com tráfego de usuário.
- Relatórios e consultas longas apontando para as mesmas réplicas que atendem usuários.
- Balanceamento de leitura *round-robin*, que alterna entre réplicas com graus diferentes de atraso e produz leituras "voltando no tempo".
- Réplicas com menos recursos que o primário.
- Ausência de métrica de lag no roteamento: o balanceador continua enviando tráfego a réplicas muito atrasadas.
- Cache sem invalidação após escrita.

## Solução recomendada

**Decisão**: garantir **leitura do próprio dado (*read-your-writes*) por política explícita**, e não por esperança de que o lag seja pequeno. A política: **após uma escrita, as leituras daquele usuário vão ao primário por uma janela curta** (a janela é derivada do p99 do lag medido, por exemplo 10 s para um p99 de lag de 3 s), guardando em sessão ou em um cache com TTL o horário da última escrita; e o **roteador exclui réplicas cujo lag medido ultrapassa um limite** (por exemplo 5 s), devolvendo ao primário quando nenhuma réplica está dentro do limite. Em paralelo, **monitorar e alertar o lag** e **fixar o usuário na mesma réplica** (leituras monotônicas) para evitar o "some e volta".

```mermaid
flowchart LR
    U[Usuário] --> API[Serviço de leitura/escrita]
    API -- escrita --> P[(Primário)]
    P -- WAL assíncrono --> R1[(Réplica 1)]
    P -- WAL assíncrono --> R2[(Réplica 2)]
    API -- registra horário da escrita<br/>por usuário, TTL = janela --> S[(Sessão / cache)]
    API --> RT{Roteador de leitura}
    RT -- escreveu há menos que a janela --> P
    RT -- fora da janela e réplica com lag aceitável --> R1
    RT -- réplica acima do limite de lag --> P
    M[Monitor de lag<br/>replay_lag] -. atualiza elegibilidade .-> RT
    P -. pg_stat_replication .-> M
```

Por que esta e não outra:

- **Ler sempre do primário** resolve, mas elimina o ganho de ter réplicas e concentra a carga; só vale para o conjunto de rotas sensíveis, que é o que a política acima faz sob demanda.
- **Replicação síncrona ou semissíncrona** dá *read-your-writes* por construção, mas aumenta a latência de toda escrita (poucos ms na mesma zona, dezenas entre regiões, segundo o texto de referência) e **reduz a disponibilidade**: se as réplicas síncronas caírem, as escritas bloqueiam. Para *comentário em feed* não vale o custo; para saldo ou estoque, talvez.
- **Token de posição (LSN/GTID)**: a resposta da escrita devolve a posição do *commit* e a leitura só é atendida por réplica cujo *replay* já alcançou essa posição (com *timeout* e fallback ao primário). É mais preciso que a janela fixa, porém mais complexo de operar e depende de a aplicação carregar o token (entre dispositivos, por exemplo). Mantenho a janela por simplicidade e entro no token se a precisão virar requisito.

**Correção do incidente:** limitar o *job* (lotes de 1.000 linhas com pausa entre lotes e checagem do lag: se o `replay_lag` passa de 2 s, o job espera), mover para fora do horário comercial, ajustar o paralelismo de replay quando o motor permitir e mover relatórios para uma réplica dedicada fora do pool de usuários.

## Prevenção

- **Lag como SLI**: gráfico de `replay_lag` e bytes atrasados por réplica; alerta quando o `replay_lag` passa de 5 s por 2 min em réplicas que atendem usuários, e corte automático do roteamento em limite maior (ex.: 256 MB atrasados). Os números são ponto de partida; ajuste ao p99 do seu sistema.
- **Roteamento consciente de lag** no balanceador/proxy ou na camada de acesso a dados.
- **Política de consistência documentada por rota** (lê do primário, lê de réplica com janela, tolera defasagem).
- **Jobs em lote com *throttling* adaptativo** ao lag.
- **Réplicas separadas** para análise e para tráfego de usuário; mesma capacidade de I/O que o primário.
- **Testes** que injetam atraso de replicação (pausar o *replay* da réplica) e verificam que a tela de "acabei de gravar" continua correta; incluir no ensaio de *game day*.
- **Medir o *heartbeat* de ponta a ponta** em vez de depender só de `Seconds_Behind_Source`.

## Erros comuns

- Tratar como bug do front-end ("falta um *refresh*") ou "esperar e tentar de novo".
- Aumentar o TTL ou "adicionar um `sleep`" depois da escrita.
- Confiar em `Seconds_Behind_Source` como medida exata.
- Direcionar tudo ao primário permanentemente e perder a escala de leitura.
- Usar replicação síncrona para tudo sem avaliar a perda de disponibilidade.
- *Sticky reads* por usuário sem considerar que expiram quando o cache perde a chave e não cobrem a leitura de **outro** usuário sobre o dado recém-criado.
- Balanceamento de leitura *round-robin* entre réplicas com atrasos diferentes (leitura volta no tempo).
- Rodar relatórios longos na réplica que serve tráfego de usuário.
- Escolher a janela de *stickiness* de forma arbitrária, sem relação com o p99 do lag.

## Follow-ups do entrevistador

- **Qual a diferença entre read-your-writes e leituras monotônicas?** → *Read-your-writes*: depois de escrever, enxergo minha escrita. Monotônicas: sucessivas leituras minhas nunca voltam no tempo (resolve-se fixando o usuário em uma réplica). São garantias de sessão e custam menos que consistência forte.
- **E se for outro usuário que precisa ver o comentário imediatamente?** → Sticky por usuário não resolve. Use sticky por recurso (o recurso recém-escrito vai ao primário por uma janela), token de posição ou leitura do primário para aquele recurso.
- **Como a janela de 10 s foi escolhida?** → Do p99 do lag medido com margem. Se o lag medido passa da janela, o roteador cai no primário de qualquer forma, por isso as duas peças andam juntas.
- **O primário pode virar gargalo com essa política?** → Só o conjunto "usuários que escreveram nos últimos N segundos" vai a ele; calcule: 500 escritas/s × 10 s ≈ 5.000 usuários na janela, cada um com poucas leituras. Se crescer, o token de LSN reduz a necessidade.
- **O que muda em um *failover*?** → Com replicação assíncrona, o novo primário pode não ter as últimas escritas (o postmortem do GitHub em 2018 descreve gravações não replicadas e réplicas de leitura horas atrás do primário, com páginas desatualizadas). Por isso, impeça promoção entre regiões com latência alta quando a aplicação não tolera e defina a perda aceitável (RPO).
- **Quando usar replicação síncrona?** → Dados em que perder uma escrita reconhecida é inaceitável (financeiro) e há tolerância a latência maior; use quórum (`ANY 1`) e saiba que o bloqueio de escritas é o modo de falha.

## Ligações com o Atlas

- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): replicação assíncrona, lag e roteamento de leitura.
- [Operação e saúde do banco](../../assuntos/banco-de-dados/24-operacao-e-saude-do-banco.md): o que monitorar em primário e réplicas.
- [Modelos de consistência](../../assuntos/sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia.md): onde a consistência eventual e a forte se situam.
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): conviver com a defasagem sem quebrar o produto.
- [Garantias de sessão](../../assuntos/sistemas-distribuidos-e-consistencia/08-garantias-de-sessao.md): read-your-writes e leituras monotônicas.
- [Detecção de falhas e failover](../../assuntos/resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover.md): promoção de réplica e perda de escritas não replicadas.
- [Invalidação e consistência de cache](../../assuntos/escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache.md): quando o dado velho vem do cache.
- [Seleção de sinais de monitoramento](../../assuntos/observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento.md): transformar o lag em SLI e alerta.

## Referências

**Blogs**
- Gabriel Anhaia, "The replication lag question that shows up in most senior interviews" — https://dev.to/gabrielanhaia/the-replication-lag-question-that-shows-up-in-most-senior-interviews-ah9 — embasa: sticky reads com janela, token de posição (LSN), replicação síncrona e seu custo, métricas de `pg_stat_replication`, limite de lag, pegadinhas (comparar LSN, conflito com consultas na réplica, escolha da janela pelo p99 do lag).
- GitHub Engineering, "October 21 post-incident analysis" — https://blog.github.com/2018-10-30-oct21-post-incident-analysis/ — embasa: failover entre regiões com escritas não replicadas, páginas desatualizadas por réplicas horas atrás do primário, decisão de impedir promoção entre regiões.
- GitLab, "Postmortem of database outage of January 31" — https://about.gitlab.com/2017/02/10/postmortem-of-database-outage-of-january-31/ — embasa: carga sobre o primário fazendo a réplica ficar para trás e exigir ressincronização; importância de runbooks e arquivamento de WAL.

**Sites/guias de referência**
- PostgreSQL, "The Cumulative Statistics System" (`pg_stat_replication`) — https://www.postgresql.org/docs/current/monitoring-stats.html — embasa: definição de `write_lag`, `flush_lag`, `replay_lag` e `sync_state`.
- MySQL 8.0 Reference Manual, "Checking Replication Status" — https://dev.mysql.com/doc/refman/8.0/en/replication-administration-status.html — embasa: `SHOW REPLICA STATUS`, limitações de `Seconds_Behind_Source`, comparação de GTIDs e heartbeat.
