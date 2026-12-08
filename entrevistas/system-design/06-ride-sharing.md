---
categoria: system-design
slug: ride-sharing
titulo: "Projete um serviço de corrida por aplicativo (Uber)"
dificuldade: senior
frequencia: alta
atlas: [concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, concorrencia-e-estado/14-maquinas-de-estado-explicitas, mensageria-e-processamento-assincrono/15-workflows-de-longa-duracao-e-execucao-duravel, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, banco-de-dados/18-sharding, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app]
---

# Projete um serviço de corrida por aplicativo (Uber)

## Pergunta

Projete um serviço em que o passageiro informa origem e destino, recebe uma estimativa de tarifa, pede a corrida e é pareado com um motorista próximo e disponível; o motorista aceita ou recusa e ambos acompanham o trajeto até o destino. O núcleo da pergunta é um **mercado em tempo real**: milhões de posições chegando a cada poucos segundos, busca por proximidade, e a garantia de que **um motorista nunca recebe duas corridas ao mesmo tempo**.

## Esclarecimentos

**Requisitos funcionais**
- Estimar tarifa a partir de origem e destino.
- Solicitar corrida a partir da estimativa.
- Parear com um motorista próximo e disponível; o motorista aceita ou recusa.
- Acompanhar a posição do motorista em tempo real (passageiro) e navegar até embarque e destino (motorista).
- Cancelar corrida (passageiro ou motorista).

**Requisitos não funcionais**
- Pareamento concluído (sucesso ou falha) em menos de 1 minuto.
- **Consistência forte na atribuição**: um motorista, uma corrida ativa por vez; uma corrida, um motorista.
- Suportar picos concentrados (evento, chuva, saída de estádio) com milhares de pedidos por segundo na mesma região.
- Posição do motorista pode ser levemente defasada (segundos); a atribuição, não.
- Disponibilidade alta: perder uma atualização de posição é aceitável, perder uma corrida confirmada não é.

**Fora de escopo**: pagamento e cobrança (ver o problema do sistema de pagamentos), avaliações, agendamento antecipado, corrida compartilhada, categorias de veículo, preço dinâmico detalhado (cito como extensão).

## Estimativas

Premissas: plataforma regional/global com 20 milhões de corridas por dia, 1 milhão de motoristas online no pico, atualização de posição a cada 4 s, corrida média de 20 minutos, pico de 5x nos pedidos e 3x nas corridas simultâneas.

- **Pedidos de corrida**: 20 M / 86.400 ≈ **230/s** na média; pico de 5x ≈ **1.150/s**.
- **Escritas de posição** (o fluxo dominante): 1 M motoristas / 4 s = **250.000 escritas/s** no pico. Cada atualização com ~100 B úteis (id, lat, lon, rumo, velocidade, carimbo) → 25 MB/s ≈ 200 Mbps de entrada.
- **Tamanho do índice em memória**: 1 M × ~100 B = **100 MB**. Cabe em uma máquina com folga; o limite é a **taxa de escrita**, não a memória. Se um nó de cache em memória aguenta na ordem de 10^5 operações/s (premissa a validar por teste de carga), 250.000/s pedem no mínimo 3 nós; com folga de 2x para falha e rajada, ~8 shards.
- **Corridas simultâneas**: 20 M × 20 min = 400 M min / 1.440 min por dia ≈ **280.000** em média; pico de 3x ≈ **830.000**.
- **Empurrar posição ao passageiro**: 830.000 corridas / 4 s ≈ **210.000 mensagens/s**. Conexões abertas: 830.000 passageiros + 1 M motoristas ≈ 1,8 M; a ~50.000 conexões por nó (premissa), ≈ **36 nós** de gateway de tempo real.
- **Histórico de trajeto**: só durante a corrida, ~280.000 / 4 s = 70.000 pontos/s × 50 B = 3,5 MB/s ≈ **300 GB/dia**; 90 dias quentes ≈ 27 TB (depois, armazenamento frio).
- **Corridas**: 20 M × ~1 KB = 20 GB/dia ≈ **7,3 TB/ano**; baixo para banco particionado.
- **Busca de pareamento**: 1.150 pedidos/s × 1 busca geográfica + ~10 consultas de ETA por candidato = ~11.500 consultas de ETA/s no pico: serviço de rotas deve ter cache e limite.

## API

```http
POST /v1/fares                       # estimativa
{ "pickup": {"lat": -23.5614, "lon": -46.6559}, "dropoff": {"lat": -23.5505, "lon": -46.6333} }
→ 201 { "fare_id": "fare_8f2...", "estimate_cents": 2850, "eta_to_pickup_s": 240, "expires_at": "2026-12-07T14:05:00Z" }

POST /v1/rides                       # Idempotency-Key obrigatório
{ "fare_id": "fare_8f2..." }
→ 202 { "ride_id": "ride_01J...", "status": "matching" }

GET  /v1/rides/{ride_id}             → { "status": "matching|assigned|arriving|in_progress|completed|cancelled|no_drivers", "driver": {...} }
POST /v1/rides/{ride_id}/cancel

POST /v1/drivers/location            # o driver_id vem da sessão (JWT), nunca do corpo
{ "lat": -23.56, "lon": -46.65, "heading": 90, "speed_kmh": 32, "ts": 1733580000 }
→ 204

PATCH /v1/rides/{ride_id}            # motorista responde à oferta
{ "action": "accept" | "decline" }
→ 200 | 409 oferta expirada ou corrida já atribuída

WS /v1/stream                        # push: ofertas (motorista), posição e status (passageiro)
```

O passageiro nunca escolhe o motorista; o `fare_id` expira (preço travado por minutos) para evitar pedido com estimativa velha.

## Modelo de dados

```
rides   (ride_id PK, rider_id, driver_id NULL, fare_id, status, pickup, dropoff, version, requested_at, assigned_at, ...)
fares   (fare_id PK, rider_id, pickup, dropoff, estimate_cents, expires_at)
drivers (driver_id PK, vehicle, status_cadastral)
ride_events (ride_id, seq, tipo, ts, payload)              -- log de transições, base de auditoria e da máquina de estados

-- Estado volátil (em memória, reconstruível):
geo:{região}            índice geoespacial dos motoristas disponíveis (membro = driver_id, coordenada)
driver:{id}:state       hash: status (available | offered | on_trip), ride_id, last_seen
driver:{id}:lock        trava da oferta, valor = ride_id, expira em ~10 s
```

`rides` fica num banco transacional particionado por `ride_id`, com índices por `rider_id` e por `driver_id` (consulta "minha corrida ativa"). O acesso é por chave e as escritas são condicionais, então um banco chave-valor/relacional com `UPDATE ... WHERE status = ...` serve. O **estado de posição é volátil de propósito**: a perda de alguns segundos é irrelevante, porque os motoristas reenviam a cada 4 s.

## Solução recomendada

**Decisão**: (1) índice geoespacial **em memória, particionado por região**, com busca por raio (Redis com comandos GEO: o índice usa geohash de 52 bits); (2) **fila por região** (Kafka) como amortecedor de pedidos, com o offset confirmado só depois do pareamento; (3) **um fluxo durável por corrida** (execução durável, no estilo Temporal ou Step Functions) que oferece a corrida a um candidato por vez, com tempo-limite; (4) **trava com validade** (lease) por motorista para impedir ofertas duplas, e **atualização condicional** da corrida como árbitro final; (5) passageiro e motorista conectados por **gateway de tempo real** (WebSocket) e push (APNs/FCM) quando o app está em segundo plano.

```mermaid
flowchart LR
    DA[App do motorista] -->|posição a cada ~4 s| GWY[API Gateway / WebSocket]
    RA[App do passageiro] --> GWY
    GWY --> LOC[Serviço de localização<br/>stateless]
    LOC --> GEO[(Índice geo em memória<br/>shard por região)]
    LOC --> KT[[Kafka: trajetos]]
    KT --> TR[(Armazenamento de trajetos)]
    GWY --> RS[Serviço de corridas]
    RS --> FARE[Rotas e mapas<br/>API externa + cache]
    RS --> DB[(Banco de corridas<br/>particionado por ride_id)]
    RS -->|pedido| KQ[[Kafka: pedidos por região]]
    KQ --> WF[Fluxo durável por corrida<br/>Temporal / Step Functions]
    WF -->|busca raio| GEO
    WF -->|ETA dos candidatos| FARE
    WF -->|trava com validade| LK[(Travas / estado do motorista)]
    WF -->|oferta| NOT[Notificações / push]
    NOT --> DA
    DA -->|aceita / recusa| RS
    RS -->|sinal de resposta| WF
    WF -->|atribuição condicional| DB
    GEO -. posição do motorista da corrida .-> GWY
```

**Fluxo de pedido e pareamento**
1. `POST /rides` valida o `fare_id` e a chave de idempotência, grava a corrida em `MATCHING` e publica o pedido na partição da região. Responde 202.
2. O fluxo durável da corrida inicia: busca motoristas disponíveis num raio inicial (ex.: 2 km), expandindo se vier pouca gente (ex.: 4 km, 6 km).
3. Dos candidatos (ex.: 20), descarta os que não estão `available`, calcula o **ETA pelas vias reais** (e não só a distância em linha reta) e ordena por ETA.
4. Para o melhor candidato: `SET driver:{id}:lock <ride_id> NX PX 10000`. Falhou (outro pareamento pegou)? Passa ao próximo. Conseguiu: marca `offered` e envia a oferta por push.
5. O fluxo espera até ~10 s pela resposta (temporizador durável). **Aceitou**: atualização condicional `UPDATE rides SET driver_id=?, status='ASSIGNED' WHERE ride_id=? AND status='MATCHING'`; se afetou 1 linha, a corrida é do motorista; ele vai para `on_trip` e sai do índice de disponíveis. **Recusou ou expirou**: libera a trava, tenta o próximo candidato.
6. Sem candidato após ~60 s: `NO_DRIVERS`, notifica o passageiro. Em todos os casos o offset de Kafka só é confirmado depois de um desfecho gravado, então pedido não se perde por queda de worker.
7. Durante a corrida, a posição do motorista é empurrada para o passageiro pelo gateway; a máquina de estados segue `ASSIGNED → ARRIVING → IN_PROGRESS → COMPLETED`, cada transição por atualização condicional.

```mermaid
sequenceDiagram
    participant P as Passageiro
    participant RS as Serviço de corridas
    participant WF as Fluxo da corrida
    participant G as Índice geo
    participant L as Trava do motorista
    participant M as Motorista
    P->>RS: POST /rides (fare_id)
    RS-->>P: 202 matching
    RS->>WF: inicia fluxo
    WF->>G: busca raio, ordena por ETA
    WF->>L: SET lock NX PX 10s (motorista A)
    L-->>WF: ok
    WF->>M: oferta (push / WebSocket)
    alt aceita em até 10 s
        M->>RS: PATCH accept
        RS->>WF: sinal "aceitou"
        WF->>RS: atribuição condicional (status = MATCHING)
        RS-->>P: motorista atribuído
    else recusa ou expira
        WF->>L: libera trava
        WF->>G: próximo candidato
    end
```

## Aprofundamentos

**1. Escritas de posição e busca por proximidade.** Gravar 250.000 posições/s num banco durável por linha e buscar por varredura é inviável; gravar em lote num banco geoespacial (quadtree, PostGIS) reduz escritas, mas introduz atraso no que deveria ser quase tempo real. Escolho índice em memória com busca por raio. A Uber descreve, no seu mercado em tempo real, o índice particionado por **célula geoespacial** (S2, nível 12, com IDs de 64 bits) usando o ID da célula como chave de shard, com meta de um milhão de escritas por segundo, e a consulta feita pela cobertura de um círculo nas células vizinhas. Para a minha resposta: partição por região (cidade ou grupo de células), posição replicada para poucas réplicas, e motoristas inativos removidos por expiração (ex.: sem sinal há 30 s) com um varredor periódico, já que um índice em memória típico não expira membros individuais. **Perda aceitável**: se o shard cai e volta vazio, em 4 s os motoristas repovoam o índice. Reduza a carga com **intervalos adaptativos** decididos no app (motorista parado ou longe de demanda envia menos; em corrida, mais).

**2. Atribuição sem corrida dupla (o ponto que mais se cava).** Opções: trava em memória por instância (não coordena várias instâncias); coluna de status do motorista com timeout (coordena, mas o timeout em memória se perde numa queda); **trava distribuída com expiração** (escolhida). O `SET NX PX` dá a exclusão por 10 s, e se o motorista some, a trava expira sozinha. Cuidados: a trava é uma otimização para não oferecer a dois pedidos ao mesmo tempo; **o árbitro final é a atualização condicional** no banco de corridas (e uma verificação de `driver:{id}:state` antes de aceitar), porque uma trava pode expirar com um processo lento ainda ativo (pausa, GC). Para endurecer, a oferta carrega um *fencing token* (a versão da corrida): uma aceitação vinda de uma oferta velha é rejeitada com 409.

**3. Pico e motorista que não responde.** Pedidos entram numa **fila por região**, particionada para que um pareamento regional mantenha ordem e localidade, e o offset só avança depois do desfecho. Para o "esperar 10 s e tentar o próximo" há três caminhos: fila com atraso (difícil cancelar a mensagem agendada quando o motorista responde cedo), banco com varredura de expirados, ou **execução durável** com temporizador e sinal (escolhida): o fluxo guarda seu progresso, sobrevive à queda do worker e cancela o temporizador no sinal de aceite. Prioridade e justiça: sob escassez de motoristas, pedidos aguardam por ordem de chegada dentro da região, e há limite por passageiro para evitar pedidos duplicados.

**4. Escala geográfica e fronteiras.** Particionar só por cidade era o modelo inicial da Uber, e a empresa relatou dificuldade com cidades de tamanhos e picos muito diferentes, migrando para células geoespaciais com um anel de hash consistente. Para a resposta: shards por célula grossa mapeados por **hash consistente** (adicionar nó move poucas células); busca perto da fronteira consulta duas células/shards (*scatter-gather* limitado aos vizinhos); réplicas de leitura para a busca. Para a extensão de preço dinâmico, a Uber usa **H3** (grade de hexágonos hierárquicos de 64 bits) para medir oferta e demanda por hexágono, porque os vizinhos de um hexágono são equidistantes do centro.

## Trade-offs e gargalos

- **Greedy por pedido vs otimização em lote.** O fluxo acima atende pedido a pedido (escolhe o melhor motorista para quem pediu primeiro). Um despachante que acumula pedidos por 1–2 s e resolve uma atribuição global reduz a espera média e o deslocamento ocioso, ao custo de latência adicional e complexidade; a própria Uber descreve o despacho considerando também motoristas ainda em corrida. É a evolução natural depois da primeira versão.
- **Índice em memória vs banco geoespacial.** Banco geoespacial (PostGIS) dá consulta rica e durabilidade; perde em taxa de escrita e latência. Aceito a volatilidade porque o dado se recompõe sozinho em segundos.
- **Trava com validade vs consenso.** Uma trava num cache em memória não é segura contra partição (dois donos em instantes raros). Por isso o árbitro final é a gravação condicional; consenso (etcd/ZooKeeper) seria mais forte, porém mais lento para 1.000 travas/s sem necessidade.
- **WebSocket vs polling.** Polling a cada 4 s de 1,8 M clientes seria ~450.000 requisições/s só para saber "nada mudou"; WebSocket mantém ~36 nós com conexões, mas exige reconexão com retomada e um *fallback* (push do sistema operacional) quando o app está em segundo plano.
- **Consistência.** Atribuição forte (transação condicional); posição eventual; ETA aproximado. Uma queda de datacenter perde só o estado volátil.
- **Gargalos reais**: serviço de rotas/ETA (cache por par de células e pico de consultas), shard geográfico quente num evento, e o gateway de tempo real com milhões de conexões.

## Erros comuns

- Gravar toda posição num banco relacional e fazer `ORDER BY distância` com varredura.
- Esquecer o "motorista receber duas corridas": sem trava e sem atualização condicional, é a falha clássica.
- Confiar só na trava com expiração e nenhum árbitro final (a trava expira com um processo lento ainda vivo).
- Ordenar candidatos por distância euclidiana em vez de ETA por vias.
- Escrever o fluxo de espera com `sleep` ou temporizador em memória (perde-se numa queda).
- Mandar o `driver_id` no corpo da requisição de localização, em vez de pegá-lo da sessão autenticada.
- Ignorar o motorista que fica offline sem avisar (sem expiração do índice, ele aparece como disponível).
- Particionar só por cidade ou só por `rider_id`, concentrando carga e quebrando a busca por proximidade.
- Começar pelo algoritmo de pareamento sem estimar a taxa de escrita de posição.

## Follow-ups do entrevistador

- **E se dois pedidos escolherem o mesmo motorista ao mesmo tempo?** → Só um obtém `SET NX`; o outro segue para o próximo candidato. Se a trava falhar por partição, a atualização condicional da corrida e o estado do motorista garantem que só uma atribuição vale.
- **O que acontece se o serviço de pareamento cai no meio?** → O fluxo durável retoma de onde parou; a trava expira em 10 s e a oferta é refeita; o offset da fila só avança com desfecho gravado.
- **Como reduzir o custo dos 250.000 pings/s?** → Intervalo adaptativo no app, envio em lote quando houver pouca banda, e filtro de movimento mínimo; em corrida, a frequência sobe só para o trajeto.
- **Como mostrar o carro se movendo suavemente com pings de 4 s?** → O cliente interpola entre pontos e projeta o rumo; o servidor não precisa de mais frequência.
- **Como evitar que muita gente peça do mesmo lugar (100.000 pedidos)?** → Fila por região com partições por célula, limite por passageiro, e pareamento em lote para a mesma célula; o índice em memória aguenta a leitura com réplicas.
- **Como funciona o preço dinâmico?** → Contagem de pedidos e motoristas por hexágono (H3) em janelas curtas de um processamento de fluxo; o multiplicador é suavizado entre vizinhos e travado na estimativa (`fare_id`).
- **Como lidar com GPS impreciso ou fraude de localização?** → Validar velocidade/salto entre pontos, cruzar com a corrida (rota esperada) e sinalizar para revisão; fora do caminho quente.

## Ligações com o Atlas

- [Locks distribuídos, leases e fencing tokens](../../assuntos/concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md): por que a trava com validade sozinha não basta e o que o fencing token resolve.
- [Máquinas de estado explícitas](../../assuntos/concorrencia-e-estado/14-maquinas-de-estado-explicitas.md): estados da corrida e transições por atualização condicional.
- [Workflows de longa duração e execução durável](../../assuntos/mensageria-e-processamento-assincrono/15-workflows-de-longa-duracao-e-execucao-duravel.md): oferta com temporizador e sinal que sobrevive à queda do worker.
- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): fila de pedidos por região e confirmação de offset após o desfecho.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): escolha da chave de partição para corridas e para o índice de posição.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): mapear células aos shards movendo pouca coisa ao adicionar nós.
- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): WebSocket, polling e retomada de conexão para posição e ofertas.
- [Notificações push, SMS e in-app](../../assuntos/componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app.md): entrega da oferta ao motorista com o app em segundo plano.

## Referências

**Sites/guias de referência**
- Hello Interview, breakdown de serviço de corridas (Uber) — https://www.hellointerview.com/learn/system-design/problem-breakdowns/uber — embasa: requisitos (pareamento em menos de 1 min, consistência forte, picos), APIs, estimativa de ~2 M escritas/s, Redis GEO, trava distribuída com TTL de 10 s, fila com offset confirmado após o pareamento, execução durável para o motorista que não responde, geo-sharding.
- GeeksforGeeks, lista de problemas de system design mais perguntados — https://www.geeksforgeeks.org/most-commonly-asked-system-design-interview-problems-questions/ — embasa: enquadramento do problema (agrupado em mapas, localização e corridas: GPS, indexação geoespacial, atualizações em tempo real).

**Blogs**
- High Scalability, artigo sobre como a Uber escala sua plataforma de mercado em tempo real — https://highscalability.com/how-uber-scales-their-real-time-market-platform/ — embasa: serviços de oferta e demanda, DISCO (despacho considerando motoristas em corrida), índice S2 nível 12 como chave de shard, posições a cada 4 s, meta de 1 M de escritas/s, Ringpop (hash consistente com gossip), migração do shard por cidade para células, idempotência e retentativa.
- Uber Engineering, artigo sobre o H3 (índice espacial hexagonal) — https://www.uber.com/blog/h3/ — embasa: hexágonos com vizinhos equidistantes, 16 resoluções, índice de 64 bits, uso em preço dinâmico e despacho.
