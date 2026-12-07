---
categoria: system-design
slug: reserva-de-ingressos
titulo: "Projete um sistema de venda de ingressos com reserva de assentos (Ticketmaster/BookMyShow)"
dificuldade: senior
frequencia: alta
atlas: [concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, concorrencia-e-estado/14-maquinas-de-estado-explicitas, banco-de-dados/13-locks-e-contencao-no-banco, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, sistemas-distribuidos-e-consistencia/15-saga, apis-e-contratos/12-idempotency-keys, resiliencia-e-tolerancia-a-falhas/12-load-shedding]
---

# Projete um sistema de venda de ingressos com reserva de assentos (Ticketmaster/BookMyShow)

## Pergunta

Projete um sistema em que pessoas navegam por eventos, escolhem assentos num mapa, seguram esses assentos por alguns minutos enquanto pagam e recebem o ingresso. O problema difícil não é o catálogo: é a **abertura de vendas de um show muito disputado**, em que milhões de pessoas disputam dezenas de milhares de assentos ao mesmo tempo e **nenhum assento pode ser vendido duas vezes**.

## Esclarecimentos

**Requisitos funcionais**
- Ver evento e mapa de assentos com disponibilidade; buscar eventos.
- Reservar (segurar) 1 a 6 assentos específicos por um tempo limitado.
- Pagar e receber o ingresso; desistir libera os assentos.
- Ver os próprios ingressos (cito, mas não detalho).

**Requisitos não funcionais**
- **Correção acima de tudo na reserva**: zero venda dupla. Aqui escolho consistência em vez de disponibilidade: se o banco do evento ficar indisponível, as vendas pausam, não divergem.
- Navegação e busca altamente disponíveis, busca abaixo de 500 ms, leitura 100x maior que escrita.
- Suportar 10 milhões de pessoas tentando comprar o **mesmo** evento.
- Justiça percebida: quem chega primeiro não pode ser atropelado por robôs.
- Pagamento tolera falhas e reenvios sem cobrar duas vezes.

**Fora de escopo**: preço dinâmico, revenda, criação de eventos por administradores, conformidade detalhada (LGPD e PCI ficam com o provedor de pagamento).

## Estimativas

Premissas: um show com 50.000 assentos; 10 milhões de pessoas chegam na abertura; média de 2 ingressos por pedido; 30% das sessões admitidas concluem a compra; sessão ativa média de 4 minutos; reserva segura por 8 minutos.

- **Pedidos para esgotar**: 50.000 / 2 = **25.000 pedidos**. Com conversão de 30%, são 25.000 / 0,3 ≈ **83.000 sessões admitidas**.
- **Capacidade de admissão**: queremos ~20.000 sessões ativas ao mesmo tempo. Cada uma dura 240 s, então a taxa de entrada é 20.000 / 240 ≈ **83 admissões/s**.
- **Tempo para esgotar**: 83.000 / 83 ≈ 1.000 s, ou **~17 minutos**. Ou seja, 99% dos 10 milhões nunca chegam ao mapa; a fila precisa dizer isso com honestidade quando esgotar.
- **Carga de escrita no banco**: ~2 tentativas de reserva por sessão admitida (alguém sempre pegou o assento antes) = 83 × 2 ≈ **170 reservas/s**, mais 25 pedidos concluídos/s (25.000 / 1.000 s). Tudo junto, **~200 escritas/s** no evento: um PostgreSQL comum aguenta com folga. O gargalo não é escrita.
- **Gargalo real 1, a sala de espera**: 10 M de clientes consultando a posição a cada 30 s = 10 × 10⁶ / 30 ≈ **333.000 req/s** de requisições minúsculas. Tem de ser servido na borda (CDN/função de borda) e não na origem. Entrada na fila: 10 M em 5 min de pré-venda ≈ 33.000 entradas/s no pico.
- **Estado da fila**: 10 M × ~50 B (membro + pontuação num sorted set) ≈ **500 MB** em memória.
- **Gargalo real 2, o mapa de assentos**: estado compacto, 2 bits por assento: 50.000 × 2 bits = 12,5 KB por mapa. Com 20.000 ativos consultando a cada 5 s = 4.000 req/s × 12,5 KB = **50 MB/s (400 Mbps)** se cada consulta fosse à origem. Com um mapa versionado a cada 1 s e cacheado na borda, a origem serve **~1 req/s por evento**.
- **Catálogo/busca**: leitura 100:1; páginas de evento e resultados de busca cacheáveis; não é o caso crítico.

## API

```http
POST /v1/eventos/{id}/fila                      # entra na sala de espera
→ 202 { "ticket_fila": "tf_8a1...", "estado": "esperando" }

GET  /v1/eventos/{id}/fila/status?ticket=tf_8a1...    # servido na borda, polling a cada 30 s
→ 200 { "estado": "esperando", "posicao_estimada": 412000 }
→ 200 { "estado": "admitido", "token_admissao": "<JWT, exp 10 min>" }

GET  /v1/eventos/{id}/assentos?v=1798                  # mapa compacto, versionado, cacheável 1 s
→ 200 { "versao": 1798, "bitmap_base64": "...", "secoes": [...] }

POST /v1/reservas                                      # exige token_admissao
Idempotency-Key: 2f7c...
{ "evento_id": "ev_77", "assentos": ["A-12", "A-13"] }
→ 201 { "reserva_id": "r_91", "expira_em": "2027-05-01T20:08:00Z", "total": 54000 }
→ 409 { "indisponiveis": ["A-13"] }   · 403 sem admissão · 429 excesso de tentativas

POST /v1/reservas/{id}/pagamento                       # Idempotency-Key obrigatório
{ "meio_pagamento_token": "pm_..." }
→ 200 { "status": "paga", "ingressos": [...] } · 402 recusado · 410 reserva expirada e assentos perdidos

DELETE /v1/reservas/{id}                               # desistir, libera já
POST /webhooks/psp                                     # confirmações do provedor, idempotente pelo id do evento
```

## Modelo de dados

O assento é o recurso disputado; o estado dele é uma linha com **máquina de estados explícita**: `livre → retido → vendido`, e `retido → livre` por desistência ou expiração.

```
eventos        (evento_id PK, local_id, inicio, abre_vendas_em, status)
assentos       (evento_id, assento_id, secao, preco,
                status {livre|retido|vendido}, reserva_id NULL, retido_ate NULL, versao,
                PK (evento_id, assento_id))
reservas       (reserva_id PK, evento_id, usuario_id, status {ativa|paga|expirada|cancelada},
                expira_em, total, idempotency_key, UNIQUE (usuario_id, idempotency_key))
pedidos        (pedido_id PK, reserva_id UNIQUE, psp_ref, status {autorizado|capturado|estornado})
ingressos      (ingresso_id PK, pedido_id, evento_id, assento_id, UNIQUE (evento_id, assento_id))
outbox         (id, topico, payload, publicado_em)
```

`UNIQUE (evento_id, assento_id)` em `ingressos` é a rede de segurança final: mesmo que algum bug passe pela lógica, o banco recusa o segundo ingresso do mesmo assento. Particionar por `evento_id` mantém todas as linhas disputadas de um evento num único nó.

## Solução recomendada

**Decisão**: o **PostgreSQL é a fonte única da verdade** do estado dos assentos. A reserva é um **`UPDATE` condicional atômico** (só assume assento `livre`, ou `retido` com prazo vencido), com **expiração preguiçosa** (o prazo vencido é checado na própria condição, sem depender de job para ser correto). Uma **sala de espera** (fila virtual) limita quantos clientes chegam ao banco e ao mapa. O mapa é um **bitmap versionado servido por CDN**. O pagamento segue o fluxo **autorizar, confirmar assentos, capturar**, com idempotência de ponta a ponta. O Redis fica com a fila e o cache, nunca com a decisão de quem fica com o assento.

```mermaid
flowchart LR
    U[Cliente] --> EDGE[CDN / borda<br/>sala de espera estática, status da fila, mapa]
    EDGE --> FILA[Serviço de fila<br/>entrada e admissão]
    FILA --> RQ[(Redis<br/>sorted set da fila<br/>conjunto de ativos com TTL)]
    EDGE --> RES[Serviço de reservas<br/>valida token de admissão]
    RES -->|UPDATE condicional<br/>transação curta| PG[(PostgreSQL<br/>particionado por evento_id)]
    RES --> PAG[Serviço de pagamento]
    PAG <--> PSP[Provedor de pagamento<br/>autorizar e capturar]
    PSP -. webhook idempotente .-> PAG
    PAG --> PG
    PG -->|outbox / CDC| BUS[[Barramento de eventos]]
    BUS --> MAPA[Serviço do mapa<br/>bitmap versionado a cada 1 s]
    MAPA --> EDGE
    BUS --> NOTIF[E-mail e ingresso]
    BUS --> IDX[(Índice de busca)]
    JOB[Job de limpeza] --> PG
```

**Fluxo principal**
1. **Entrada.** O cliente abre a sala de espera (página estática na borda) e entra na fila. Quem chega na janela de pré-venda (por exemplo 30 min antes até 5 min depois da abertura) recebe uma posição **sorteada**, não por ordem de chegada; depois disso a fila é FIFO. Isso tira a vantagem de quem tem a conexão mais rápida ou um robô.
2. **Admissão.** A cada segundo, o controlador calcula `vagas = alvo_ativos − ativos_atuais` e retira essa quantidade do topo da fila, emitindo um **token de admissão assinado** (JWT com `evento`, `ticket` e validade de 10 min). O serviço de reservas valida a assinatura sem consultar a fila.
3. **Mapa.** O cliente baixa o mapa compacto (cacheado 1 s na borda) e escolhe os assentos. Alternativa que adoto como padrão para eventos muito disputados: oferecer "melhores assentos disponíveis na seção X" e deixar o servidor escolher, o que espalha a disputa em vez de concentrá-la nos mesmos assentos.
4. **Reserva.** Uma transação curta no banco:

```sql
BEGIN;
-- trava na ordem do id: dois pedidos com assentos em comum não se bloqueiam em ciclo
SELECT assento_id FROM assentos
 WHERE evento_id = :ev AND assento_id = ANY(:ids)
 ORDER BY assento_id FOR UPDATE;

UPDATE assentos
   SET status = 'retido', reserva_id = :r,
       retido_ate = now() + interval '8 minutes', versao = versao + 1
 WHERE evento_id = :ev AND assento_id = ANY(:ids)
   AND ( status = 'livre' OR (status = 'retido' AND retido_ate < now()) );
-- se linhas afetadas <> cardinality(:ids): ROLLBACK e responde 409 (tudo ou nada)

INSERT INTO reservas (...) VALUES (...);   -- UNIQUE (usuario_id, idempotency_key)
COMMIT;
```

   Dois cliques simultâneos no mesmo assento: o segundo espera o primeiro terminar, reavalia a condição `WHERE` sobre a versão nova da linha e afeta 0 linhas, recebendo 409. É o comportamento padrão do PostgreSQL em `READ COMMITTED` para `UPDATE` concorrente na mesma linha.
5. **Pagamento.** (a) Estende o prazo da reserva em ~2 min para cobrir a latência do provedor; (b) **autoriza** o cartão (não captura); (c) numa transação, confirma `UPDATE assentos SET status='vendido' WHERE reserva_id = :r AND status = 'retido'` e grava ingressos; (d) **captura** a autorização. Note que a confirmação não olha o relógio: ela vale enquanto os assentos ainda carregam a nossa `reserva_id`, e outra pessoa só pode tê-los tomado trocando essa `reserva_id` sob o lock da linha. Se a confirmação afetar menos linhas que o esperado, **cancela a autorização** (sem cobrança) e responde 410.
6. **Pós-venda.** A transação grava um registro em `outbox`; o barramento atualiza o mapa, dispara e-mail e atualiza a busca.

```mermaid
stateDiagram-v2
    [*] --> livre
    livre --> retido: reserva (UPDATE condicional)
    retido --> livre: desistência ou prazo vencido (reavaliado na próxima tentativa)
    retido --> retido: outra pessoa assume após o prazo (troca reserva_id)
    retido --> vendido: pagamento autorizado e confirmado
    vendido --> [*]
```

## Aprofundamentos

**1. Por que o banco decide, e o lock com TTL no Redis não.** O desenho comum usa `SET chave NX EX` no Redis para "segurar" o assento: `NX` só grava se a chave não existe e `EX` faz o lock expirar sozinho. Funciona como otimização, mas é um *lease*: um cliente pausado (GC, rede) pode continuar agindo depois que o lease venceu, e o Redis com réplica assíncrona pode perder o lock num *failover*. Para correção, o recurso protegido precisa checar um *fencing token*. Neste desenho o próprio banco faz o papel de cerca: a `reserva_id` e a condição no `UPDATE` rejeitam quem perdeu o direito, e a restrição `UNIQUE` em `ingressos` é a última barreira. Como o volume é de ~200 escritas/s, não há razão para tirar a decisão do banco. A expiração preguiçosa também elimina o *cron* como ponto de correção: se o job de limpeza parar, nada fica errado, só o mapa fica um pouco defasado.

**2. Escolha entre bloqueio pessimista, otimista e atômico.** `SELECT ... FOR UPDATE` mantido durante o pagamento é o erro clássico: prende linha por minutos e enfileira todos atrás. Versionamento otimista (comparar `versao`) também funciona, mas com disputa pelos mesmos assentos gera muita repetição. O `UPDATE` condicional com `FOR UPDATE` ordenado e **transação de milissegundos** dá o melhor equilíbrio: o lock dura o tempo de uma gravação e a "posse" por 8 minutos vive como **dado** (`status`, `retido_ate`), não como lock. `SKIP LOCKED` não serve aqui: a documentação do PostgreSQL o descreve como visão inconsistente, apropriado para fila de trabalhos e não para disputar assentos específicos.

**3. A sala de espera como proteção de carga.** Sem ela, 10 milhões de pessoas martelam banco e mapa, e o sistema entra em colapso com mais retentativas (falha em cascata). A fila transforma um pico impossível em uma taxa constante de 83 admissões/s, escolhida a partir da capacidade medida. Implementação: sorted set no Redis (membro = ticket, pontuação = posição sorteada ou instante de chegada), conjunto de **ativos** com expiração (cada sessão renova ao agir; quem some libera a vaga) e o token JWT como prova de admissão. Pré-venda sorteada dá justiça; limite de um ticket por conta, verificação de conta e desafio anti-robô na entrada reduzem fraude. Quando o evento esgota, o controlador para de admitir e a página muda para "esgotado" para todos que ainda esperam, em vez de deixá-los esperando à toa.

**4. Mapa em tempo (quase) real.** O mapa não precisa ser transacional: precisa ser **barato e razoavelmente fresco**. O serviço do mapa consome mudanças de estado (`outbox`/CDC), mantém um bitmap por evento e publica uma versão por segundo; a borda cacheia por 1 s e o cliente confere o `ETag`. Mostrar um assento "livre" que acabou de ser vendido é normal: o `UPDATE` condicional é quem decide, e o cliente recebe 409 e uma sugestão. Para eventos moderados, SSE com *deltas* é suficiente; para eventos extremos, a fila já reduz o número de leitores a 20.000.

## Trade-offs e gargalos

- **CP em vez de AP na reserva.** Se o shard do evento cair, a venda daquele evento para (mapa e catálogo continuam cacheados). Aceitável: vender duas vezes é pior que vender mais tarde. Para isso, um líder único por evento e réplica síncrona, de modo que o *failover* não perca escritas.
- **Lock com TTL no Redis** (alternativa comum). Mais rápido de montar e escala o mapa de bloqueios, mas exige verificação no banco de qualquer jeito, adiciona um componente com perda possível no *failover* e uma segunda fonte de verdade. Fico com banco só.
- **Status com expiração e *cron*** (outra alternativa). Mais simples, mas a correção depende do job; a versão preguiçosa corrige isso a custo quase zero.
- **Tudo ou nada nos assentos.** Reservar 4 assentos juntos é uma transação; reserva parcial deixa o cliente com um grupo quebrado e libera assentos soltos que ninguém quer.
- **Assentos específicos vs melhores disponíveis.** Escolher assento específico concentra a disputa nos mesmos 500 assentos "bons" (linhas quentes); *best available* distribui. É uma decisão de produto com impacto direto de carga.
- **Admissão geral sem assento** (pista). Vira contador: `UPDATE ... SET vendidos = vendidos + :n WHERE vendidos + :n <= capacidade`, a mesma ideia de condição atômica no banco, sem lock mantido.
- **Sharding.** Por `evento_id`: um evento quente cai num nó, mas ~200 escritas/s cabem. Eventos gigantes recebem nó dedicado.
- **Busca.** Começa com índices e busca textual no banco; para volume e tolerância a erro de digitação, um índice de busca separado alimentado por CDC, com resultados cacheados. Fora do caminho crítico.
- **Falha do provedor de pagamento.** A reserva expira e os assentos voltam; o cliente refaz a compra. Com autorizar-depois-capturar, uma queda no meio não cobra o cliente sem entregar.

## Erros comuns

- Verificar e depois gravar (`SELECT` "está livre?" seguido de `UPDATE`): corrida clássica que causa venda dupla.
- Manter lock de banco aberto durante todo o checkout.
- Confiar só no TTL do Redis para impedir venda dupla, sem checagem no banco.
- Não ter fila virtual e depender de "autoescalar": o recurso disputado (assentos) não escala, e o aumento de réplicas só acelera a disputa.
- Mapa de assentos consultado por polling direto na origem por todos os clientes.
- Webhook de pagamento não idempotente (o provedor reenvia, e o cliente é cobrado ou recebe ingresso duas vezes).
- Ignorar a expiração durante o pagamento: o prazo vence com o dinheiro já autorizado.
- Liberar assentos por *cron* e tratá-lo como fonte de correção.
- Não proteger contra robôs, entregando a venda a quem tem mais conexões.

## Follow-ups do entrevistador

- **E se o pagamento é aprovado depois que o prazo da reserva venceu?** → A confirmação vale se os assentos ainda carregam nossa `reserva_id`. Se alguém os tomou, cancelamos a autorização (ou estornamos) e avisamos a pessoa; é a janela rara que o prazo estendido de 2 min reduz.
- **Como evitar que o usuário seja cobrado duas vezes ao clicar duas vezes?** → `Idempotency-Key` por tentativa de pagamento, com `UNIQUE (usuario_id, idempotency_key)`; repetir o POST devolve o resultado anterior. O mesmo vale para o webhook do provedor, deduplicado pelo id do evento.
- **E se o Redis da fila cair?** → Réplica com persistência em disco e reconstrução da fila a partir dos tickets gravados; no pior caso, perdem-se posições e a fila reabre com sorteio. A reserva e o banco não são afetados.
- **Como lidar com 1.000 eventos ao mesmo tempo?** → Cada evento é independente: shard por `evento_id`, fila por evento e mapa por evento; só o evento quente precisa de nó dedicado.
- **Como impedir cambistas e robôs?** → Um ticket por conta verificada, limite de reservas ativas e de ingressos por pessoa, desafio anti-robô na entrada da fila, taxa por IP e dispositivo, e ingressos nominais. Nenhuma camada basta sozinha.
- **Como mostrar "quantos ingressos restam" sem pesar?** → Contador mantido por evento, atualizado por eventos de estado, com atraso de segundos aceitável; nunca usado para decidir a venda.
- **Como tolerar falhas de região?** → O evento tem uma região "dona" com réplica síncrona; a leitura (catálogo, mapa) replica para outras regiões. A venda só acontece na região dona para manter uma única ordem.

## Ligações com o Atlas

- [Controle otimista e pessimista e tratamento de conflito](../../assuntos/concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md): escolha entre lock, versão e atualização condicional.
- [Locks distribuídos, leases e fencing tokens](../../assuntos/concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md): por que lock com TTL é só um lease e o recurso precisa verificar.
- [Máquinas de estado explícitas](../../assuntos/concorrencia-e-estado/14-maquinas-de-estado-explicitas.md): ciclo `livre → retido → vendido` e transições válidas.
- [Locks e contenção no banco](../../assuntos/banco-de-dados/13-locks-e-contencao-no-banco.md): lock de linha, ordenação para evitar deadlock e transações curtas.
- [Reserva, reconciliação e invariantes entre serviços](../../assuntos/sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos.md): reserva com prazo como padrão para invariantes distribuídas.
- [Saga](../../assuntos/sistemas-distribuidos-e-consistencia/15-saga.md): reservar, autorizar, confirmar e compensar quando algo falha.
- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): reenvio seguro de reserva e pagamento.
- [Load shedding](../../assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md): a sala de espera como controle de admissão antes da sobrecarga.

## Referências

**Livros**
- Alex Xu, *System Design Interview, Volume 2*, cap. 23 "Hotel Reservation System" — https://bytebytego.com/courses/system-design-interview/hotel-reservation-system — embasa: `reservationID` como chave de idempotência com restrição de unicidade, controle otimista com coluna de versão, `SELECT ... FOR UPDATE` e seus riscos, restrição de banco no inventário, sharding por id do hotel, cache de disponibilidade com banco como fonte da verdade.

**Blogs**
- Martin Kleppmann, "How to do distributed locking" — https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html — embasa: lease com TTL não basta (pausas e atrasos), fencing token verificado pelo recurso, lock por eficiência vs por correção.

**Sites/guias de referência**
- Hello Interview, "Design Ticketmaster" — https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster — embasa: requisitos e escala (10 milhões em um evento), comparação de abordagens de reserva (lock longo, status com expiração e cron, transações curtas, lock distribuído com TTL), fila virtual com sorted set, mapa com SSE, busca com índice invertido e CDC, webhook idempotente.
- Redis, comando `SET` — https://redis.io/docs/latest/commands/set/ — embasa: `NX` e `EX` atômicos, padrão de lock com valor aleatório e liberação condicional.
- Redis, "Distributed Locks with Redis" — https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/ — embasa: replicação assíncrona e *failover* quebram exclusão mútua, aviso para usar fencing tokens, expiração sem relógio monotônico.
- PostgreSQL, "Transaction Isolation" — https://www.postgresql.org/docs/current/transaction-iso.html — embasa: em `READ COMMITTED`, `UPDATE` concorrente espera o commit e reavalia o `WHERE`; `REPEATABLE READ` aborta com erro de serialização e exige nova tentativa.
- PostgreSQL, `SELECT` (cláusula de bloqueio) — https://www.postgresql.org/docs/current/sql-select.html — embasa: `SKIP LOCKED` dá visão inconsistente e serve para filas de trabalho; `NOWAIT` falha em vez de esperar.
