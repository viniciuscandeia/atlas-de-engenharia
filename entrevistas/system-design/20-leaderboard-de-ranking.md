---
categoria: system-design
slug: leaderboard-de-ranking
titulo: "Projete um leaderboard (ranking de jogadores em tempo real)"
dificuldade: pleno
frequencia: alta
atlas: [planejamento-e-requisitos/17-estimativa, banco-de-dados/18-sharding, mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, banco-de-dados/17-replicacao-e-replicas-de-leitura]
---

# Projete um leaderboard (ranking de jogadores em tempo real)

## Pergunta

Projete o ranking de um jogo online: os servidores de partida enviam pontos, e os jogadores veem o **top 10**, a **própria posição** e os vizinhos acima e abaixo, com a posição atualizada poucos segundos depois de cada partida. O ranking reinicia todo mês. A pergunta parece trivial ("ordena por pontos"), mas testa se você sabe que `ORDER BY score DESC` em dezenas de milhões de linhas não serve, que o difícil é a **posição de um jogador qualquer** (não o top 10) e como escalar além de um nó.

## Esclarecimentos

**Requisitos funcionais**
- Registrar pontos de um jogador (chamada interna, feita pelo servidor de jogo, nunca pelo cliente).
- Consultar o top N (N de 10 a 100) com nome e pontos.
- Consultar a posição e os pontos de um jogador, e a janela de vizinhos (4 acima, 4 abaixo).
- Ranking mensal; também diário e semanal como extensão. Histórico dos meses anteriores consultável.

**Requisitos não funcionais**
- Atualização visível em poucos segundos (consistência eventual curta é aceitável); leitura abaixo de 50 ms no servidor.
- Disponibilidade alta na leitura; perder o ranking em memória não pode significar perder pontos (dado durável em outro lugar).
- Desempate **determinístico e justo**: assumo que, com pontos iguais, quem chegou primeiro àquele total fica na frente (decisão minha; a alternativa, empate com mesma posição, é discutida em trade-offs).

**Fora de escopo**: antifraude de pontuação (cito como follow-up), matchmaking, ranking por amigos (extensão), ranking por região (extensão).

## Estimativas

Premissas: 10 milhões de DAU (usuários ativos por dia), 50 milhões de MAU, 10 partidas por jogador por dia, cada jogador abre o ranking 5 vezes por dia.

- **Escritas**: 10 M × 10 = 100 M eventos/dia. 100 M / 86.400 s ≈ **1.160/s** na média; pico de 5x ≈ **5.800/s**.
- **Leituras**: 10 M × 5 = 50 M/dia / 86.400 ≈ **580/s**; pico de 5x ≈ **2.900/s**. A maior parte pede o top N (mesma resposta para todos) e a própria posição.
- **Armazenamento do ranking**: 50 M jogadores × ~100 B por entrada (ID de 8 B + pontuação de 8 B + estrutura de índice do conjunto ordenado e da tabela hash, premissa de ordem de grandeza que deve ser medida) = **5 GB** no pior caso. Cabe na memória de um único nó. Para comparação, a solução do livro de Alex Xu estima 26 B por jogador e dobra o valor pelos custos de estrutura, concluindo que um servidor Redis basta para 25 M de jogadores.
- **Log de eventos (fonte da verdade)**: 100 M × ~80 B = 8 GB/dia; × 365 ≈ **2,9 TB/ano**. Armazenamento barato; retenção de 12 meses com compactação mensal.
- **Banda de leitura**: resposta do top 100 ≈ 100 × 60 B = 6 KB; 580/s × 6 KB ≈ **3,5 MB/s** (28 Mbps). Com cache de 1–2 s do top N, a carga real no armazenamento do ranking cai para poucas dezenas de leituras por segundo.
- **Conclusão da conta**: nada passa de uma ordem de grandeza que um nó em memória aguente. O desenho é guiado por **latência de posição** e **durabilidade**, não por volume. A seção de escala mostra o que muda em 100x.

## API

```http
POST /internal/v1/scores                      # só servidores de jogo (mTLS ou token de serviço)
{ "event_id": "9b1d...", "player_id": 42, "game": "arena", "points": 150 }
→ 202 Accepted        # gravado no log; o ranking atualiza em instantes
→ 409 se event_id já foi processado com conteúdo diferente · 400 se points <= 0 ou fora do limite

GET /v1/leaderboards/arena/2026-12/top?limit=10
→ 200 { "periodo": "2026-12", "itens": [ { "rank": 1, "player_id": 7, "nome": "Ana", "pontos": 981200 }, ... ] }

GET /v1/leaderboards/arena/2026-12/players/42?vizinhos=4
→ 200 { "rank": 361, "pontos": 48210,
        "vizinhos": [ { "rank": 357, ... }, ..., { "rank": 365, ... } ] }
→ 404 se o jogador ainda não pontuou no período
```

`event_id` é a chave de idempotência: o mesmo evento reenviado pelo servidor de jogo não soma duas vezes. O cliente do jogo nunca chama o `POST`, porque a pontuação é calculada no servidor.

## Modelo de dados

Duas representações com papéis diferentes:

```
# Fonte da verdade (durável): log de eventos + armazém por período
eventos_pontuacao (event_id PK, player_id, game, points, occurred_at)   # log particionado por player_id
pontuacao_periodo (game, periodo, player_id, pontos, atingido_em, PRIMARY KEY (game, periodo, player_id))
jogadores         (player_id PK, nome, avatar, ...)                    # banco relacional ou chave-valor

# Visão de leitura (em memória, reconstruível)
ZSET  lb:{arena}:2026-12        member = player_id, score = valor composto (pontos + desempate)
HASH  jogador:{id}              nome, avatar (cache de perfil, para não ir ao banco por linha do top)
STRING visto:{arena}:{event_id} marca de deduplicação, TTL de 24 h
```

**Score composto** (decisão de projeto). Um conjunto ordenado do Redis guarda a pontuação como número de ponto flutuante de 64 bits (double), que representa inteiros exatamente até 2^53. Para embutir o desempate "quem chegou primeiro ganha" sem segundo campo:

```
score = pontos × 2^22 + (2^22 − 1 − segundos_desde_o_início_do_período)
```

Com 2^22 = 4.194.304 s (maior que os 2,68 milhões de segundos de um mês de 31 dias) e pontos limitados a 2^30 (~1,07 bilhão), o valor máximo fica abaixo de 2^52, dentro da faixa exata. Quem alcança o mesmo total antes tem desempate maior e fica à frente. Empate dentro do mesmo segundo cai na ordem lexicográfica do membro, aceitável e determinística. Se o jogo precisar de pontos maiores ou resolução de milissegundos, o double não comporta: use um contador de sequência por ranking, decrescente, como desempate separado (ver trade-offs).

## Solução recomendada

**Decisão**: o **log de eventos** (Kafka ou equivalente) é a fonte da verdade e o **conjunto ordenado do Redis** (`ZSET`, uma chave por jogo e período) é a visão de leitura, reconstruível a partir do log. O servidor de jogo só grava no log; um consumidor aplica cada evento ao Redis com um script Lua atômico (dedupe + cálculo do score composto) e outro consumidor grava no armazém durável. Leituras vão ao Redis atrás de um cache de 1–2 s do top N.

```mermaid
flowchart LR
    GS[Servidor de jogo] -->|POST /internal/v1/scores| API[API de pontuação<br/>valida e autentica]
    API -->|evento, chave = player_id| LOG[[Log de eventos<br/>Kafka]]
    LOG --> C1[Consumidor de ranking]
    LOG --> C2[Consumidor de persistência]
    C1 -->|script Lua atômico<br/>dedupe + score composto| RP[(Redis primário<br/>ZSET lb:arena:2026-12)]
    RP --> RR[(Réplica de leitura)]
    C2 --> DB[(Armazém durável<br/>pontuacao_periodo)]
    CL[Cliente do jogo] --> RAPI[API de leitura]
    RAPI -->|top N: cache 1-2 s| RR
    RAPI -->|posição, vizinhos| RR
    RAPI -->|nome, avatar| PERF[(Cache de perfis)]
    SNAP[Job de snapshot<br/>fecha o período] --> DB
```

**Fluxo de escrita**
1. A API valida (`points` positivo e dentro do limite, jogo e período corretos) e publica o evento no log com chave `player_id`, para que os eventos de um mesmo jogador sejam processados em ordem por uma partição.
2. O consumidor de ranking executa um script Lua no Redis, atômico por natureza (o Redis executa um script por vez): `SET visto:... NX EX 86400`; se já existia, ignora o evento; senão lê o score atual (`ZSCORE`), decodifica os pontos (`floor(score / 2^22)`), soma, recodifica com o desempate e grava com `ZADD`.
3. O consumidor de persistência faz *upsert* idempotente em `pontuacao_periodo` (soma por `event_id` já visto, ou recalcula a partir do log).
4. Atraso fim a fim esperado: dezenas a centenas de milissegundos fora de pico, poucos segundos em rajada.

**Fluxo de leitura**
- **Top N**: `ZRANGE lb:... 0 N-1 REV` (O(log n + N)), mais uma busca em lote no cache de perfis. Resultado cacheado 1–2 s (uma só chave quente; para evitar *stampede* na renovação, só uma requisição recalcula e as demais esperam o resultado).
- **Posição**: `ZREVRANK` (O(log n)) devolve a posição base 0; some 1. Documentação do Redis lista `ZRANK` e `ZINCRBY` com custo O(log N).
- **Vizinhos**: com a posição `r`, `ZRANGE lb:... r-4 r+4 REV`, em um comando só, com no máximo duas idas ao Redis.

**Fechamento do período**: no último segundo do mês o job de snapshot lê o `ZSET` do mês (ou o consolida do armazém), grava o top definitivo e a posição final de todos no armazém, e deixa a chave com `EXPIRE` de algumas semanas. A virada é uma **chave nova** (`lb:arena:2027-01`); não há "zerar" nada em produção.

## Aprofundamentos

**1. Por que não SQL.** O próprio guia de casos de uso do Redis descreve o problema: calcular a posição de um jogador exige `ORDER BY` sobre a tabela inteira, no mínimo O(N), e com milhões de linhas a consulta chega a segundos; cache com TTL fica velho a cada partida. Um índice B-tree por `score` ajuda para o top N, mas a posição (`SELECT COUNT(*) WHERE score > x`) continua varrendo muitas folhas. A estrutura em memória (lista de saltos, *skip list*, mais tabela hash) entrega inserção, posição e faixa em O(log N). Um banco relacional serve como fonte durável, e é por isso que o desenho tem os dois.

**2. Durabilidade e recuperação.** O Redis é a visão, não a verdade. Réplica com promoção automática cobre falha de nó; AOF com `everysec` e snapshots reduzem perda. Se tudo se perder, reconstrói-se reproduzindo o log desde o início do período. Para o replay não demorar horas, grave a cada hora um snapshot do `ZSET` mais o *offset* do log e reconstrua a partir dele. Alex Xu descreve a mesma ideia: refazer a tabela de pontuação reproduzindo o histórico com incrementos.

**3. Desempate.** O desempate padrão do Redis, em pontuação igual, é a ordem lexicográfica do membro, o que significa que o ID do jogador decide, sem sentido de produto. Duas saídas: (a) o score composto acima, simples, exato dentro de limites declarados; (b) contador de sequência por ranking, decrescente, concatenado ao membro. A segunda não depende de relógio nem de precisão de ponto flutuante, ao custo de mais memória por membro e de script mais elaborado (artigo de referência abaixo mede cerca de 287 B por membro contra 99 B no caso simples).

**4. Escalar além de um nó (100x: 500 M de DAU).** A conta: 5 GB × 10 = 50 GB e ~58.000 escritas/s na média. Aí um nó único deixa de bastar. As opções:
- *Particionar por faixa de pontuação* (a escolha do livro de Alex Xu): o top N vem do shard mais alto e a posição é a posição local mais a contagem dos shards superiores. Pontos fracos: o jogador migra de shard ao subir de faixa, e as faixas baixas concentram quase todos os jogadores (a distribuição é desigual), o que cria shard quente. É decisão minha, não do livro, preferir a outra.
- *Particionar por hash do `player_id`* (**minha escolha**): escrita uniforme e trivial. O top N vira *scatter-gather*: cada shard devolve seu top N local e o coordenador mescla (o top global está necessariamente na união dos tops locais, então a mescla de K·N itens é exata). A **posição exata** de um jogador vem de somar `ZCOUNT` nos K shards com score acima do dele: `rank = 1 + Σ ZCOUNT(shard_i, (score, +inf))`, K chamadas paralelas de custo O(log n) cada. O livro considera o particionamento por hash ruim para posição; o `ZCOUNT` por shard contorna isso à custa de K chamadas por consulta (K = 16 vira 16 chamadas em paralelo, ~1 ms de rede).
- Acima de centenas de milhões, a posição **aproximada** por percentil (histograma de faixas de pontuação com contagens mantidas por job) basta para mostrar "você está no top 3%", e a posição exata fica só para o top 1.000.

## Trade-offs e gargalos

- **Log-first vs escrita direta no Redis.** Chamar `ZINCRBY` direto da API tem menos peças e atualiza em milissegundos, mas qualquer falha entre Redis e banco cria divergência sem fonte para reparar. Escolhi o log como primeira escrita porque deixa o Redis reconstruível e tolera pico; o custo é um atraso de segundos e mais um componente.
- **Pontos acumulados vs melhor pontuação.** O desenho soma pontos. Para "melhor pontuação", o script grava só se o novo valor for maior (o comando `ZADD` tem a opção `GT` para isso); o resto do desenho não muda.
- **Empate com mesma posição.** Posição "dense" (1, 2, 2, 3) exige agrupar por score e custa mais por consulta; a solução com desempate por chegada dá posições únicas. Se o produto exigir empate, mantenha o score puro (sem desempate) e calcule a posição como `ZCOUNT(score+, +inf) + 1`.
- **Hot key.** Um ranking é uma chave única, atendida por uma thread; 5.800 escritas/s e 2.900 leituras/s (com cache de 1–2 s do top) ficam muito abaixo do que um nó suporta, mas se vierem várias dezenas de milhares por segundo, a réplica de leitura e o cache absorvem a leitura e o particionamento por hash absorve a escrita.
- **Memória.** 5 GB é folga. Para limitar, mantenha só jogadores com pontuação no período (quem tem zero não entra) e expire as chaves antigas.
- **Consistência.** Leitura pode ficar alguns segundos atrás da escrita; a posição do próprio jogador logo após a partida pode parecer desatualizada. Contorne na interface: o cliente mostra o delta local e confirma na próxima leitura.

## Erros comuns

- Ordenar no banco relacional a cada requisição ou usar `COUNT(*) WHERE score > x` sem justificar o custo.
- Tratar só o top 10 e esquecer a posição de um jogador arbitrário, que é a parte difícil.
- Guardar o ranking só em memória, sem fonte durável e sem plano de reconstrução.
- Deixar o cliente do jogo enviar a pontuação (trapaça trivial).
- Sem idempotência: o servidor de jogo reenvia o evento e o jogador pontua duas vezes.
- Particionar por faixa de pontuação sem perceber o shard quente e a migração de jogadores entre shards.
- Ignorar o desempate e deixar a ordem lexicográfica do ID decidir.
- "Zerar" o ranking com `DEL` no virar do mês, em vez de chave nova por período.
- Dizer que "Redis escala sozinho": o Redis Cluster espalha chaves, mas **não divide um único conjunto ordenado** entre nós.

## Follow-ups do entrevistador

- **Como mostrar só os amigos do jogador?** → Ranking de amigos é leitura pequena: busque os pontos dos IDs dos amigos (`ZMSCORE`, uma chamada) e ordene em memória na aplicação; só para listas enormes vale um conjunto ordenado por jogador.
- **Como evitar fraude de pontuação?** → Servidor de jogo calcula e assina o evento; limites por partida (`points` máximo); detecção de anomalias em lote sobre o log; correção por evento compensatório (negativo) em vez de edição do ranking.
- **O que acontece se o Redis cair?** → A réplica assume; se o dado se perder, reconstrói-se do snapshot horário mais o replay do log a partir do *offset* salvo. Leitura pode servir o último cache enquanto isso.
- **Como fazer ranking por região e global?** → Um `ZSET` por região, e o global é a mescla de tops regionais (top N exato pela mescla de K·N) com a posição exata por soma de `ZCOUNT` regionais.
- **Como fazer ranking diário, semanal e mensal?** → Um `ZSET` por janela, atualizados no mesmo script Lua (as chaves compartilham o rótulo `{arena}` para cair no mesmo slot no Redis Cluster); chaves antigas expiram com `EXPIRE`.
- **E se um jogador contestar a posição?** → O log de eventos é auditável: recalcule a pontuação do período a partir dele e compare com o `ZSET`.

## Ligações com o Atlas

- [Estimativa](../../assuntos/planejamento-e-requisitos/17-estimativa.md): como montar a conta de QPS e memória e defender as premissas.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): escolha da chave de partição e custo de consultas que atravessam shards.
- [Filas versus logs de eventos](../../assuntos/mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos.md): por que o log como fonte da verdade permite reconstruir a visão em memória.
- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): chave `player_id` e ordem dos eventos por jogador.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): `event_id` e a marca de visto para não somar pontos duas vezes.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): o que um nó em memória oferece e onde ele deixa de bastar.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): renovação do cache do top N sem avalanche.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): réplica para ler e para assumir na falha.

## Referências

**Livros**
- Alex Xu e Sahn Lam, *System Design Interview – Volume 2*, cap. "Real-time Gaming Leaderboard" — https://bytebytego.com/courses/system-design-interview/real-time-gaming-leaderboard — embasa: estimativa de DAU e QPS, conjunto ordenado do Redis (`ZINCRBY`, `ZREVRANGE`, `ZREVRANK`), janela de vizinhos, particionamento fixo por faixa vs. por hash, alternativa com DynamoDB, reconstrução por replay do log de pontos.

**Blogs**
- Trung D., "Your Redis leaderboard is probably breaking ties wrong" (DEV Community) — https://dev.to/trungdlp/your-redis-leaderboard-is-probably-breaking-ties-wrong-39k4 — embasa: desempate lexicográfico padrão, limite de precisão do double (2^53), sequência por ranking como alternativa e seu custo medido.

**Sites/guias de referência**
- Redis, "Redis leaderboard" (casos de uso) — https://redis.io/docs/latest/develop/use-cases/leaderboard/ — embasa: por que `ORDER BY` em SQL não serve, operações em O(log N), top N e vizinhos em um comando, `EXPIRE` por janela, hash de metadados ao lado do conjunto ordenado.
- Redis, comando `ZRANK` — https://redis.io/docs/latest/commands/zrank/ — embasa: posição base 0 e custo O(log N).
- Redis, comando `ZINCRBY` — https://redis.io/docs/latest/commands/zincrby/ — embasa: incremento atômico no lugar, score como double, custo O(log N).
