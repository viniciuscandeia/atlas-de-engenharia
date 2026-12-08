---
categoria: system-design
slug: fila-de-mensagens-distribuida
titulo: "Projete uma fila de mensagens distribuída (estilo Kafka/RabbitMQ)"
dificuldade: senior
frequencia: alta
atlas: [mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves]
---

# Projete uma fila de mensagens distribuída (estilo Kafka/RabbitMQ)

## Pergunta

Projete o próprio sistema de mensageria, não o uso dele: produtores publicam mensagens em tópicos, consumidores as leem de forma durável, escalável e tolerante a falhas. O entrevistador quer ver se você sabe por que um log particionado e replicado escala, o que `acks`, réplicas em sincronia e offsets realmente garantem, e onde a promessa de "entrega exatamente uma vez" termina.

## Esclarecimentos

Perguntas que valem fazer, e as respostas que vou assumir:

**Requisitos funcionais**
- Produtores publicam mensagens (chave opcional, corpo opaco) em **tópicos**.
- Consumidores leem em **grupos**: cada mensagem vai a um consumidor por grupo; grupos diferentes leem o mesmo tópico de forma independente.
- Ordem preservada **por chave** (não global).
- Retenção configurável (7 dias) e possibilidade de reler (replay) a partir de um offset.
- Criar tópicos, mudar número de partições, listar grupos e atraso (lag).

**Requisitos não funcionais**
- Vazão de pico de 1 milhão de mensagens/s de ~1 KB; baixa latência de publicação (p99 de poucas dezenas de ms com confirmação durável).
- Durabilidade: mensagem confirmada ao produtor não se perde se um broker cair.
- Disponibilidade: a queda de um broker não para o tópico.
- Semântica padrão: **pelo menos uma vez**; exatamente uma vez só como opção, restrita ao escopo do próprio sistema.

**Fora de escopo**: roteamento por regras ao estilo de exchanges, prioridade por mensagem, filas efêmeras por conexão, replicação entre regiões (cito como extensão), multi-tenancy com cotas (cito em trade-offs).

## Estimativas

Premissas: pico de 1 M msg/s, média de 300 mil msg/s, 1 KB por mensagem, retenção de 7 dias, fator de replicação 3, dois grupos de consumidores por tópico em média.

- **Ingresso**: 1 M × 1 KB = **1 GB/s no pico**; média de 300 k × 1 KB = 300 MB/s.
- **Armazenamento por dia**: 300 MB/s × 86.400 s ≈ 26 TB/dia. Com replicação 3: ~78 TB/dia. Em 7 dias: **~545 TB**. Com compressão de lote de 2x (premissa; depende do dado): ~270 TB.
- **Tráfego interno de replicação**: cada byte escrito vai a mais 2 réplicas; no pico, 1 GB/s × 2 = **2 GB/s** entre brokers.
- **Saída para consumidores**: 2 grupos × 1 GB/s = **2 GB/s** no pico (leituras de dados recentes saem do cache de páginas do sistema operacional, quase sem disco).
- **Brokers**: com discos de ~20 TB utilizáveis por nó, 270–545 TB pedem **14–27 nós** só por capacidade; escolho **30 brokers**, o que deixa ~33 MB/s de escrita de produtores e ~100 MB/s de escrita total (com réplicas) por broker no pico, folgado para discos e rede de 10 Gbps.
- **Partições**: duas restrições. (1) Escrita: assumindo ~10 MB/s por partição como alvo conservador, 1 GB/s pede ≥100 partições. (2) Leitura: se cada consumidor processa ~5.000 msg/s, 1 M/s pede ≥200 consumidores, logo ≥200 partições (o paralelismo de um grupo é limitado pelo número de partições). Escolho **512 partições** para o tópico principal, com folga para crescimento. Réplicas: 512 × 3 = 1.536, ou ~51 por broker.
- **Metadados**: topic, partição, líder, ISR, época: poucas dezenas de bytes por partição. Mesmo com 100 mil partições no cluster são poucos MB; o plano de controle não é o gargalo de dados, e sim de tempo de failover (muitas partições para reeleger).

## API

```
# Produtor
produce(topic, key?, value, headers?, acks = all)
  → { partition, offset }  |  erro (NOT_ENOUGH_REPLICAS, LEADER_NOT_AVAILABLE)
  # em lote: o cliente acumula mensagens por partição e envia um lote por requisição
  # produtor idempotente: producer_id + sequence por partição → o broker descarta duplicata de retry

# Consumidor
fetch(topic, partition, offset, max_bytes, max_wait_ms)   # long polling, o consumidor puxa
  → [mensagens] até o high watermark
commit(group, topic, partition, offset)                    # posição do grupo
join_group(group, topics) → partições atribuídas           # coordenador do grupo

# Administração
create_topic(name, partitions, replication_factor, retention, min_insync_replicas)
describe_group(group) → { membros, atribuição, lag por partição }
```

Decisão de API: o consumidor **puxa** (pull) em vez de o broker empurrar. O consumidor controla o próprio ritmo (back-pressure natural), faz lotes grandes e pode reler; o custo é o long polling para evitar espera ativa.

## Modelo de dados

Cada **partição** é um log só de anexação (append-only), dividido em **segmentos** (arquivos de ~1 GB). Cada mensagem ganha um **offset** sequencial dentro da partição.

```
partição P
 ├─ 00000000000000000000.log        segmento (lotes de mensagens, comprimidos)
 ├─ 00000000000000000000.index      offset → posição no arquivo (índice esparso)
 ├─ 00000000000000000000.timeindex  timestamp → offset (para "reler a partir das 10h")
 └─ 00000000000123456789.log        próximo segmento, nomeado pelo primeiro offset

mensagem  (offset, timestamp, key, value, headers, producer_id, sequence)

metadados (replicados pelo plano de controle)
  topico(nome, partições, fator_replicacao, config)
  particao(topico, id, líder, réplicas[], isr[], época_do_líder)

offsets do grupo (tópico interno compactado)
  (grupo, topico, particao) → offset_confirmado
```

Retenção apaga segmentos inteiros por idade ou tamanho, sem tocar mensagem individual. Para tópicos de estado (último valor por chave), a **compactação de log** mantém ao menos o valor mais recente de cada chave; um valor nulo funciona como marca de remoção (tombstone).

## Solução recomendada

Um **log particionado e replicado** (modelo Kafka): partição como unidade de ordem, paralelismo e replicação; consumidores que puxam e guardam a própria posição; durabilidade por replicação síncrona entre réplicas em sincronia.

```mermaid
flowchart LR
  P[Produtores<br/>lote + idempotência] -->|produce, acks=all| L1
  subgraph Cluster de brokers
    direction TB
    C[Plano de controle<br/>quórum Raft: metadados, líder, ISR]
    L1[Broker 1<br/>Líder P0, seguidor P1]
    L2[Broker 2<br/>Líder P1, seguidor P0]
    L3[Broker 3<br/>seguidor P0 e P1]
    L1 <-->|seguidores puxam| L2
    L1 <-->|seguidores puxam| L3
    C -.-> L1
    C -.-> L2
    C -.-> L3
  end
  L1 -->|fetch até o high watermark| G1[Grupo A<br/>1 consumidor por partição]
  L2 -->|fetch| G2[Grupo B<br/>independente]
  G1 -->|commit offset| CO[(Tópico de offsets)]
```

**Fluxo de escrita**
1. O produtor consulta os metadados, descobre o líder da partição `hash(key) % partições` (sem chave: round-robin ou "grudar" por lote) e envia o lote **direto ao líder**, sem camada de roteamento.
2. O líder anexa ao segmento ativo (escrita sequencial, absorvida pelo cache de páginas do sistema operacional) e valida `producer_id + sequence` para descartar reenvios.
3. Os **seguidores puxam** do líder e anexam ao próprio log. O líder avança o **high watermark** até o menor offset presente em todas as réplicas em sincronia (**ISR**).
4. Com `acks=all`, o líder só responde depois que todo o ISR tem a mensagem, e só aceita a escrita se `|ISR| ≥ min.insync.replicas` (2 de 3). Mensagem "confirmada" é, portanto, a que está em pelo menos 2 discos.

**Fluxo de leitura**
1. O consumidor entra no grupo; o **coordenador do grupo** (um broker, escolhido pelo hash do nome do grupo sobre o tópico de offsets) distribui as partições entre os membros.
2. Cada consumidor faz `fetch` com long polling a partir do último offset confirmado e só enxerga mensagens **até o high watermark** (nunca dados não replicados).
3. Depois de processar, confirma o offset. Em caso de falha, outro membro retoma do último offset confirmado.
4. Leituras de dados recentes saem do cache de páginas e, sem TLS, podem usar cópia zero (`sendfile`) do cache direto para a placa de rede.

**Por que esta escolha**: escrita e leitura sequenciais em disco são ordens de grandeza mais rápidas que acesso aleatório; não há estado por mensagem no broker (só um inteiro de posição por grupo e partição), então o custo de um consumidor a mais é quase zero; e a ordem por chave vem de graça ao mapear chave a partição.

## Aprofundamentos

**1. Por que o log é tão rápido**
- Anexação sequencial e leituras sequenciais; o cache de páginas do sistema operacional serve de cache de leitura e absorve escritas, sem cache próprio no processo (evita sobrecarga de objetos e pausas de coletor de lixo).
- **Lotes**: o produtor acumula por partição (tamanho máximo ou espera máxima de alguns ms) e o broker grava o lote como está, comprimido, sem descomprimir; o custo por mensagem cai e a rede vai cheia.
- **Cópia zero** do cache para o socket reduz cópias e chamadas de sistema (não se aplica com TLS, que roda em espaço de usuário).
- O índice é **esparso** (uma entrada a cada poucos KB): busca binária no índice e varredura curta no segmento, O(1) em relação ao tamanho do log.

**2. Replicação, ISR e a escolha entre durabilidade e disponibilidade**
- Líder único por partição; seguidores puxam. O **ISR** é o conjunto de réplicas que acompanham o líder dentro de um limite de atraso de tempo; quem fica para trás sai do ISR e volta ao alcançar.
- Com fator 3, `acks=all` e `min.insync.replicas=2`: tolera a queda de **um** broker sem perder mensagem confirmada e sem parar de aceitar escritas; se cair o segundo, o tópico **rejeita escritas** (escolha explícita de consistência sobre disponibilidade). Regra geral: com f+1 réplicas em sincronia tolera-se f falhas sem perder o que foi confirmado.
- **Eleição**: o controlador escolhe o novo líder **dentro do ISR**, então nenhuma mensagem confirmada some. Eleger réplica fora do ISR (eleição "suja") devolve disponibilidade ao custo de perder dados; deixo desligada por padrão e a liberaria só para tópicos onde disponibilidade vale mais que completude (métricas, por exemplo).
- **Plano de controle**: metadados (quem lidera o quê, ISR, configurações) vão num pequeno grupo de consenso Raft, para que a escolha de líder seja única mesmo sob partição de rede. Uma **época do líder** (epoch) acompanha cada mudança e permite recusar escritas de um líder antigo ("zumbi").
- **Truncamento**: um antigo líder que volta descarta no log o que passa do ponto em que o novo líder começou, depois de comparar épocas, e depois replica de novo.

**3. Grupos de consumidores, offsets e semânticas de entrega**
- Cada partição vai a **um único consumidor por grupo**, então o paralelismo máximo de um grupo é o número de partições (mais consumidores que partições ficam ociosos).
- **Rebalanceamento** quando alguém entra, sai ou deixa de enviar heartbeat: pausa curta de consumo. Para reduzir o impacto: atribuição incremental ("cooperativa"), identidade estável de membro e `session timeout` bem calibrado.
- **Pelo menos uma vez** (padrão): processa e depois confirma o offset; uma queda entre as duas etapas reprocessa, então o consumidor deve ser **idempotente** (chave de deduplicação ou escrita condicional no destino).
- **No máximo uma vez**: confirma o offset antes de processar; uma queda perde mensagens. Raramente é a escolha certa.
- **Exatamente uma vez** só vale dentro do sistema: produtor idempotente (`producer_id + sequence` elimina duplicata de retry) mais transação que grava saída em várias partições **e** o offset do consumidor de forma atômica. Com efeito colateral externo (e-mail, chamada HTTP), volta a ser pelo menos uma vez com idempotência no destino.

**4. Mensagem venenosa e retentativa num log**
- Num log não existe confirmação por mensagem nem devolução à fila: se o consumidor travar numa mensagem, a partição inteira para (bloqueio de cabeça de fila).
- Padrão: o consumidor tenta N vezes com espera crescente; se falhar, publica a mensagem em um **tópico de retentativa** (com atraso) e depois em um **tópico morto (DLQ)** com o erro nos cabeçalhos, confirma o offset e segue. Alerta sobre o crescimento da DLQ e ferramenta para reprocessar.
- Monitorar o **atraso do consumidor (lag)** por partição: é o sinal número um de que o consumo não acompanha a produção.

## Trade-offs e gargalos

- **Log versus fila clássica (alternativa descartada)**: um broker no estilo RabbitMQ com filas replicadas por consenso (quorum queues) dá confirmação **por mensagem**, redelivery, roteamento por exchanges, prioridades e limite de entregas com DLQ nativos, ótimo para filas de trabalho com semântica rica. Em contrapartida, a própria documentação do produto lista como casos ruins: backlog de milhões de mensagens, grandes fan-outs e necessidade de releitura repetível (para o que aponta os "streams"). Para vazão de 1 M msg/s, retenção de dias e vários grupos independentes lendo o mesmo dado, o log vence; para tarefas com roteamento e prioridade, a fila clássica vence.
- **Mais partições**: mais paralelismo, mas mais arquivos abertos, mais réplicas para reeleger no failover e latência de ponta a ponta maior sob `acks=all`. Número de partições é difícil de reduzir e, ao aumentar, quebra a ordem por chave (a mesma chave passa a cair em outra partição); dimensionar com folga desde o início.
- **Ordem versus paralelismo**: ordem só existe dentro da partição. Escolher a chave certa (ex.: id do pedido) e aceitar que ordem global custa uma única partição.
- **`acks=all` versus latência**: espera o seguidor mais lento do ISR. Seguidor lento sai do ISR e deixa de pesar; `acks=1` reduz latência, mas perde dados se o líder cair antes de replicar.
- **Partição quente**: chave muito desigual concentra carga num broker. Mitigar com chave composta (id + sufixo), partição por salt quando a ordem permitir ou isolamento do tópico.
- **Consumidor lento**: não atrapalha o produtor nem outros grupos (o log só cresce e a retenção protege o disco), mas se o atraso passar a retenção as mensagens somem antes de serem lidas; alertar bem antes.
- **Gargalo real**: disco e rede do líder de partições quentes, tempo de failover com muitas partições, e rebalanceamento em grupos grandes. Todos têm mitigação local (mais brokers, líderes balanceados, atribuição cooperativa).

## Erros comuns

- Prometer "exatamente uma vez" de ponta a ponta sem dizer que o efeito externo precisa de idempotência.
- Dizer "ordem garantida" sem dizer "por partição".
- Esquecer `min.insync.replicas`: `acks=all` com ISR de tamanho 1 não protege contra nada.
- Não calcular partições a partir de vazão e paralelismo de consumo; escolher "10 partições" sem conta.
- Confirmar o offset antes de processar e chamar isso de pelo menos uma vez.
- Ignorar mensagem venenosa e o bloqueio de cabeça de fila.
- Empurrar mensagens ao consumidor sem controle de ritmo (sem back-pressure).
- Desenhar um único broker "mestre" para roteamento, criando ponto único de falha e de gargalo.
- Propor um banco relacional como fila (`SELECT ... FOR UPDATE SKIP LOCKED`) para 1 M msg/s.

## Follow-ups do entrevistador

- **O que acontece se o líder cair no meio de uma escrita?** → Se o produtor não recebeu confirmação, ele reenvia; o produtor idempotente evita duplicata. Se recebeu, a mensagem já estava em todo o ISR, e o novo líder (eleito do ISR) a tem.
- **Como garantir ordem com vários produtores?** → Ordem por partição na ordem de chegada ao líder; para ordem causal entre produtores, a mesma chave e um único produtor lógico por entidade, ou número de sequência no payload.
- **Como crescer de 512 para 1.024 partições?** → Adiciona partições novas; a ordem por chave se perde na transição porque o mapeamento muda. Alternativa: criar um tópico novo, migrar com consumidor-ponte e trocar produtores.
- **Como reprocessar um dia inteiro?** → Reposicionar o offset do grupo por timestamp (índice de tempo) ou criar um grupo novo, dentro da janela de retenção.
- **Como evitar perder mensagens se o disco de um broker queimar?** → Réplicas em outros brokers (idealmente em outras zonas de disponibilidade); o disco novo se recompõe puxando do líder.
- **Como funcionaria entre regiões?** → Réplica assíncrona do tópico em outra região (espelhamento), com offsets traduzidos; replicação síncrona entre regiões custaria latência em cada escrita.
- **Por que pull e não push?** → O consumidor controla ritmo e tamanho de lote, o broker não precisa acompanhar o estado de cada consumidor, e reler é só mudar um número.

## Ligações com o Atlas

- [Filas versus logs de eventos](../../assuntos/mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos.md): a escolha central desta resposta (log retido versus fila que consome).
- [Semânticas de entrega e confirmação](../../assuntos/mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao.md): no máximo uma vez, pelo menos uma vez e o limite do exatamente uma vez.
- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): ordem por chave e paralelismo limitado pelas partições.
- [Dead-letter queue e reprocessamento](../../assuntos/mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento.md): destino de mensagens venenosas e como reinjetá-las.
- [Back-pressure e controle de fluxo](../../assuntos/mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo.md): por que o consumo por pull e o lag são o freio natural.
- [Consenso e máquina de estados replicada](../../assuntos/sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada.md): base do plano de controle e da replicação por quórum.
- [A ilusão do exactly-once](../../assuntos/sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md): por que exatamente uma vez só vale dentro do sistema.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): mapeamento de chave a partição e distribuição uniforme.

## Referências

**Sites/guias de referência**
- Apache Kafka, documentação, seção "Design" — https://kafka.apache.org/42/design/design/ — embasa: log em disco com cache de páginas, I/O sequencial, lotes e cópia zero, produtor idempotente e transações, offsets, ISR, `acks` e `min.insync.replicas`, eleição de líder e compactação de log.
- RabbitMQ, documentação, "Quorum Queues" — https://www.rabbitmq.com/docs/quorum-queues — embasa: filas replicadas por Raft com líder e quórum, confirmação de publicação após quórum, limite de entregas e dead lettering, casos de uso ruins (backlog muito grande, fan-out, releitura).

**Blogs**
- Techinterview.org, "System Design Interview: Design a Distributed Message Queue (Kafka)" — https://www.techinterview.org/post/3233464001/system-design-message-queue-kafka/ — embasa: roteiro de estimativa (1 M msg/s a 1 KB ≈ 1 GB/s), partição como unidade de paralelismo, segmentos, grupos de consumidores e coordenador, replicação 3 com min-ISR 2, at-least-once com idempotência no consumidor.
