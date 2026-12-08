---
categoria: system-design
slug: key-value-store
titulo: "Projete um banco chave-valor distribuído"
dificuldade: senior
frequencia: alta
atlas: [sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/11-protocolos-epidemicos-e-associacao-ao-grupo, sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, banco-de-dados/08-armazenamento-interno-e-motores, banco-de-dados/17-replicacao-e-replicas-de-leitura]
---

# Projete um banco chave-valor distribuído

## Pergunta

Projete um armazenamento com `put(chave, valor)` e `get(chave)` que escala horizontalmente, continua respondendo quando nós ou links falham e deixa o cliente escolher entre consistência e latência. É o "projete o Dynamo/Cassandra": a pergunta cobre particionamento, replicação, quóruns, conflitos, detecção de falhas e o motor de armazenamento local, e quase sempre vira uma discussão sobre CAP.

## Esclarecimentos

**Requisitos funcionais**
- `put(chave, valor)`, `get(chave)` e `delete(chave)`; valores pequenos (até ~10 KB), opacos para o sistema.
- Escala horizontal: adicionar e remover nós sem parada.
- Consistência **ajustável** por operação (rápido e eventual, ou mais forte via quórum).

**Requisitos não funcionais**
- Alta disponibilidade de **escrita**: aceitar escritas mesmo com nós fora e com partição de rede (escolha **AP**).
- Latência baixa e previsível: p99 abaixo de 10 ms dentro de uma região.
- Sem ponto único de falha, sem coordenador central.
- Durabilidade: escrita confirmada sobrevive à perda de um nó.

**Fora de escopo**: transações multi-chave, consultas por faixa de valor ou índices secundários, replicação entre regiões (cito como extensão), criptografia e autorização.

Decisão sobre CAP: partições de rede acontecem, então a escolha real é entre rejeitar operações (CP) ou responder com dados possivelmente defasados (AP). Para um armazenamento de uso geral, onde o carrinho que não grava é pior que um carrinho temporariamente divergente, escolho **AP com consistência eventual e quórum ajustável**. Quem precisa de linearizabilidade usa um sistema baseado em consenso (cito em trade-offs).

## Estimativas

Premissas: 10 bilhões de chaves, valor médio de 1 KB (chave + metadados somam ~100 B), 500 mil leituras/s e 100 mil escritas/s no pico, fator de replicação N = 3.

- **Dados**: 10 × 10⁹ × ~1,1 KB ≈ **11 TB** lógicos; com N = 3, **~33 TB**.
- **Operações nas réplicas**: com quórum R = W = 2, o coordenador contacta réplicas em cada operação. Leituras: 500 k × 2 = 1 M leituras de réplica/s. Escritas: 100 k × 3 = 300 k escritas de réplica/s (o coordenador envia a todas as N e espera W respostas). Total ≈ **1,3 M operações de réplica/s**.
- **Nós**: assumindo ~25 mil operações/s por nó com SSD (premissa; depende do hardware e do tamanho do valor), 1,3 M / 25 k ≈ **52 nós**; fico com **60** para folga. Dados por nó: 33 TB / 60 ≈ **550 GB**, muito abaixo do limite de um SSD de 4–8 TB; a vazão, não o armazenamento, dimensiona o cluster.
- **Memória**: o filtro de Bloom e o índice de cada tabela de disco precisam ficar em memória. Com ~10 bits por chave de filtro (~1% de falso positivo): 10 × 10⁹ × 3 réplicas / 60 nós ≈ 500 M chaves por nó × 10 bits ≈ **~600 MB** por nó, tolerável.
- **Banda**: pico de 1,3 M ops × ~1,1 KB ≈ 1,4 GB/s no cluster, ou ~24 MB/s por nó. Rede de 10 Gbps sobra. O tráfego de reparo e de recomposição de um nó (550 GB) é o que pesa: a 100 MB/s dedicados, ~1,5 h.
- **Anel**: com 128 nós virtuais por nó físico, 60 × 128 = **7.680 posições** no anel, distribuição de carga bem uniforme.

## API

```
put(chave, valor, contexto?, w?)  → { ok, contexto_novo }
get(chave, r?)                    → { valores: [ {valor, contexto} ... ] }   # mais de um = conflito (siblings)
delete(chave, contexto?, w?)      → { ok }                                   # grava uma lápide (tombstone)
```

- `contexto` é o **vetor de versões** (vector clock) opaco devolvido pelo `get` e reenviado no `put`: diz qual versão o cliente leu, para o sistema saber se a nova escrita a substitui ou é concorrente.
- `w` e `r` (quantas réplicas confirmam) são configuráveis por requisição, padrão `w = r = 2` com N = 3.
- Erros: `UNAVAILABLE` (quórum inalcançável), `TIMEOUT`. Chaves e valores com limite de tamanho (chave 1 KB, valor 10 KB) para manter latência previsível.

## Modelo de dados

Para o sistema, tudo é `(chave → valor opaco + metadados)`; não há esquema.

```
registro   (chave, valor, vector_clock[(nó, contador)], timestamp, lápide?)
partição   cada chave pertence a um intervalo do anel; token = hash(chave) em 2^128 (ex.: MD5)
nó físico  128 nós virtuais (tokens) no anel, distribuídos aleatoriamente
lista de preferência  os N nós físicos distintos seguindo a chave no sentido horário

motor local por nó (LSM):
  commit_log   anexação sequencial, replay após queda
  memtable     escritas recentes em memória, ordenadas
  sstables     arquivos imutáveis em disco, ordenados por chave, cada um com filtro de Bloom e índice
```

Armazenamento local escolhido: **árvore LSM** (log-structured merge). Escritas viram anexações sequenciais, leituras consultam memtable e SSTables, e a compactação em segundo plano funde SSTables e descarta valores antigos e lápides vencidas.

## Solução recomendada

Um armazenamento **descentralizado no estilo Dynamo**: hash consistente com nós virtuais, replicação em N nós, quórum ajustável, vetor de versões para detectar conflito, gossip para membership e falhas, e reparo por Merkle tree. Qualquer nó pode ser **coordenador** de qualquer requisição.

```mermaid
flowchart LR
  CL[Cliente] -->|put/get| CO[Nó coordenador<br/>qualquer nó]
  subgraph Anel de hash consistente
    direction LR
    A[Nó A<br/>réplica 1]
    B[Nó B<br/>réplica 2]
    C[Nó C<br/>réplica 3]
    D[Nó D<br/>fora do intervalo]
  end
  CO -->|envia às N réplicas<br/>espera W ou R| A
  CO --> B
  CO --> C
  A <-.->|gossip: heartbeats e membership| B
  B <-.->|gossip| D
  C <-.->|Merkle tree: reparo em segundo plano| A
  subgraph Nó por dentro
    CLg[commit log] --> MT[memtable] --> SS[(SSTables + Bloom)]
  end
  A --- CLg
```

**Escrita (`put`)**
1. O cliente fala com qualquer nó (ou um balanceador, ou um cliente que já conhece o anel). Esse nó é o coordenador: calcula `hash(chave)` e localiza a **lista de preferência** (N nós físicos distintos no anel).
2. O coordenador incrementa o contador dele no vector clock do `contexto` recebido, grava localmente e envia o registro às N réplicas.
3. Responde `ok` ao receber **W** confirmações (W = 2). A terceira réplica grava em seguida, sem bloquear o cliente.
4. Em cada réplica: anexa ao commit log (durabilidade), grava na memtable, confirma. Quando a memtable enche, é descarregada em uma SSTable.

**Leitura (`get`)**
1. O coordenador pede o registro às N réplicas e espera **R** respostas (R = 2).
2. Compara os vector clocks: se uma versão descende das outras, devolve a mais nova; se há versões **concorrentes**, devolve todas (siblings) ou aplica a regra de resolução.
3. **Read repair**: se uma réplica respondeu com versão velha, o coordenador a atualiza em segundo plano.
4. Em cada réplica: memtable primeiro; depois, o filtro de Bloom de cada SSTable indica quais podem conter a chave, e só essas são lidas.

**Consistência ajustável**: com **W + R > N** (ex.: 2 + 2 > 3) os conjuntos de leitura e escrita se sobrepõem em pelo menos uma réplica, e a leitura enxerga a última escrita confirmada (na ausência de falhas e de escritas concorrentes). `W = 1, R = N` favorece escrita rápida; `R = 1, W = N` favorece leitura rápida; `W + R ≤ N` abre mão da sobreposição em troca de latência.

**Resolução de conflito**: o vector clock detecta que duas escritas foram **concorrentes**. Regra de resolução padrão: última escrita vence (LWW) pelo timestamp, simples e aceitável para a maioria dos casos; tabelas que não toleram perder uma escrita (carrinho, conjuntos) pedem siblings e fusão feita pela aplicação, ou tipos de dado que se fundem sozinhos (CRDTs).

## Aprofundamentos

**1. Particionamento: por que hash consistente com nós virtuais**
- Com `hash(chave) mod N`, trocar N remapeia quase tudo. No **anel**, uma chave vai ao primeiro nó no sentido horário; entrada ou saída de um nó move só as chaves de um intervalo vizinho.
- Um token por nó dá distribuição irregular e deixa um nó que sai despejar tudo no vizinho. **Nós virtuais** (128 por nó) espalham o intervalo de cada nó por muitos pontos do anel: ao sair, a carga se divide entre muitos nós; nós maiores recebem mais tokens; ao entrar, o novo nó pega pequenas fatias de muitos.
- A lista de preferência pula posições que caem no **mesmo nó físico** e, quando possível, escolhe réplicas em zonas de disponibilidade diferentes.

**2. Falhas temporárias: quórum frouxo e dica entregue depois**
- Quórum estrito sobre os N nós fixos tornaria o sistema indisponível a cada nó que cai. No **quórum frouxo (sloppy quorum)**, leitura e escrita usam os primeiros nós **saudáveis** da lista de preferência, indo além dos N primeiros se preciso.
- Se um dos N está fora, a réplica vai a outro nó junto com uma **dica (hint)** do dono pretendido. Quando o nó volta, o substituto entrega a dica (**hinted handoff**) e a apaga. Dicas têm validade (ex.: algumas horas): depois disso, só o reparo completo resolve.
- Custo: a sobreposição de quórum deixa de ser garantida, então, durante a falha, a leitura pode não ver a última escrita. É o preço da disponibilidade de escrita; consistência eventual é a promessa.

**3. Falhas permanentes e divergência: reparo por Merkle tree**
- Réplicas divergem com o tempo (dicas perdidas, nó substituído, disco trocado). Comparar tudo chave a chave custaria demais.
- Cada nó mantém, por intervalo de chaves, uma **árvore de hashes** (folhas = hashes de buckets de chaves, nós internos = hash dos filhos). Duas réplicas comparam as raízes: iguais, nada a fazer; diferentes, descem só pelos ramos que diferem. O dado transferido é proporcional à diferença, não ao total (ex.: 1 milhão de buckets para 1 bilhão de chaves). Este reparo (anti-entropia) roda em segundo plano e é agendado para não competir com o tráfego.

**4. Detecção de falhas e membership por gossip**
- Cada nó guarda uma lista de membros com um contador de heartbeat; periodicamente incrementa o seu e **troca a lista com alguns nós aleatórios**. Quem não atualiza o contador por um tempo é marcado como suspeito, e só é considerado fora depois que outros nós concordam. Sem coordenador central: a informação se espalha em O(log n) rodadas.
- Falha de **datacenter inteiro** vira extensão: réplicas em várias regiões e leitura local com `LOCAL_QUORUM`.

**5. Motor de armazenamento: escrita e leitura locais**
- **Escrita**: commit log (anexação, durabilidade) → memtable (ordenada, em memória) → quando cheia, descarregada como SSTable imutável. O log só é descartado depois do descarregamento. O modo de sincronização do log é uma escolha de durabilidade: sincronizar em lote antes de confirmar (mais seguro, mais lento) ou periodicamente (mais rápido, janela de perda em caso de queda do nó, coberta pelas outras réplicas).
- **Leitura**: memtable, depois SSTables candidatas segundo o filtro de Bloom (que nunca dá falso negativo). Uma chave pode estar em várias SSTables, e a versão mais nova vale.
- **Compactação**: funde SSTables, aplica atualizações e remoções e descarta arquivos velhos. Traz **amplificação de escrita** (o mesmo dado é reescrito várias vezes) em troca de menos arquivos por leitura. Lápides só podem ser apagadas depois que todas as réplicas as viram (senão o valor apagado "ressuscita" no reparo).

## Trade-offs e gargalos

- **AP versus CP**: escolhi disponibilidade de escrita. Se o requisito fosse linearizabilidade (saldo, lock distribuído), a alternativa é um grupo de consenso Raft/Paxos por partição (cada partição com um líder e réplicas que replicam um log): leituras e escritas passam pelo líder e param sem maioria. É mais simples de raciocinar, e mais lento entre regiões e indisponível em partição. Não se mistura os dois sem dizer qual garantia cada chave tem.
- **LWW versus siblings**: LWW perde escritas concorrentes e depende de relógios (desvio de relógio faz uma escrita antiga vencer uma nova). Siblings preservam tudo e empurram a fusão para a aplicação. Escolho LWW como padrão e siblings por tabela.
- **Vector clock crescendo**: cada coordenador novo adiciona um par; corta-se o mais antigo acima de um limite, aceitando perda de precisão na detecção de causalidade em casos raros.
- **Quórum frouxo e dicas**: mais disponibilidade, sobreposição de quórum não garantida durante a falha.
- **Leitura mais cara que escrita em LSM**: leitura pode tocar várias SSTables; Bloom filter, compactação e cache de linhas mitigam. **Amplificação de escrita** da compactação consome I/O que a leitura gostaria de ter.
- **Chave quente**: uma chave muito popular sobrecarrega suas N réplicas; replicar mais só dessa chave, cache em memória na frente ou fragmentar a chave (contador em N partes).
- **Gargalos reais**: recomposição de nó (550 GB a puxar), compactação disputando disco com o tráfego, e lápides acumuladas em padrões de muita remoção. Todos têm mitigação local (limitação de banda de streaming, janelas de compactação, TTL em vez de delete).

## Erros comuns

- Começar por "usa Redis" ou "usa Cassandra" sem desenhar partição, réplica e quórum.
- `hash(chave) mod N` sem falar de remapeamento ao mudar N, ou anel sem nós virtuais (distribuição desigual).
- Dizer "consistência eventual" sem explicar **como** réplicas convergem (read repair, hinted handoff, Merkle tree).
- Achar que `W + R > N` dá linearizabilidade total; ignora quórum frouxo, escritas concorrentes e relógios.
- Misturar AP e "sem perder escrita" sem tratar conflito: duas escritas concorrentes têm de ter um destino.
- Gossip substituído por um servidor central de membership, criando ponto único de falha.
- Esquecer a lápide de `delete` e deixar o dado apagado ressuscitar no reparo.
- Escolher o motor de armazenamento sem explicar escrita sequencial e Bloom filter.
- Escolher TTLs e limites sem números (tamanho máximo de valor, validade de dica).

## Follow-ups do entrevistador

- **Como o sistema se comporta em partição de rede?** → Cada lado continua aceitando escritas com quórum frouxo; conflitos são detectados pelos vector clocks e resolvidos na leitura (LWW ou siblings); Merkle trees fecham a divergência quando a partição cura.
- **Como adicionar um nó novo?** → Ele recebe seus tokens, puxa por streaming os intervalos de que passa a ser dono dos vizinhos (com banda limitada) e só então entra na lista de preferência de leitura; os nós antigos descartam o que não é mais deles depois.
- **Como garantir "ler a própria escrita"?** → Mesmo coordenador/sessão (afinidade), ou `W + R > N`, ou o cliente reenvia o contexto devolvido pelo `put` e a leitura exige versão ≥ a dele.
- **O que o vector clock faz que um timestamp não faz?** → Distingue "B é posterior a A" de "A e B são concorrentes"; o timestamp sempre elege um vencedor, mesmo sendo escritas independentes, e depende de relógios sincronizados.
- **Como evitar leituras de disco por chave inexistente?** → Filtro de Bloom por SSTable: responde "certamente não está aqui" sem tocar disco; falso positivo custa só uma leitura inútil.
- **Como oferecer transação ou índice secundário?** → Fora do núcleo: índices secundários viram outra tabela mantida pela aplicação (ou índice local por partição com consulta em todas); transação multi-chave exige coordenação (consenso ou protocolo de commit), que este desenho evita de propósito.
- **E se W = N?** → Cada escrita espera todas as réplicas: a queda de um nó bloqueia escritas; é o caminho para leitura barata (R = 1) ao custo da disponibilidade de escrita.

## Ligações com o Atlas

- [CAP e PACELC](../../assuntos/sistemas-distribuidos-e-consistencia/05-cap-e-pacelc.md): por que escolhi AP e o que se paga em latência mesmo sem partição.
- [Quóruns](../../assuntos/sistemas-distribuidos-e-consistencia/09-quoruns.md): `N`, `W`, `R` e a sobreposição `W + R > N`.
- [Conflitos em replicação multi-líder e sem líder](../../assuntos/sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider.md): LWW, siblings e fusão de versões concorrentes.
- [Protocolos epidêmicos e associação ao grupo](../../assuntos/sistemas-distribuidos-e-consistencia/11-protocolos-epidemicos-e-associacao-ao-grupo.md): gossip, detecção de falhas e anti-entropia.
- [Relógios lógicos e causalidade](../../assuntos/sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade.md): vector clocks e a relação "aconteceu antes".
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): anel, nós virtuais e remapeamento mínimo.
- [Armazenamento interno e motores](../../assuntos/banco-de-dados/08-armazenamento-interno-e-motores.md): LSM versus B-tree, memtable, SSTable e compactação.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): replicação com líder versus sem líder.

## Referências

**Livros**
- Alex Xu, *System Design Interview*, capítulo "Design a Key-Value Store" — https://bytebytego.com/courses/system-design-interview/design-a-key-value-store — embasa: requisitos, escolha AP, hash consistente com nós virtuais, quórum N/W/R (3, 2, 2), vector clocks, gossip, quórum frouxo e hinted handoff, Merkle tree, caminho de escrita e leitura com memtable, SSTable e Bloom filter.

**Artigos/papers**
- DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store" (SOSP 2007) — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — embasa: lista de preferência, nós virtuais, `R` e `W` configuráveis, vector clocks, quórum frouxo com dica, Merkle trees, gossip, meta de latência no percentil 99,9, fusão do carrinho de compras.

**Sites/guias de referência**
- Apache Cassandra, documentação, "Storage Engine" — https://cassandra.apache.org/doc/latest/cassandra/architecture/storage-engine.html — embasa: commit log (modos de sincronização), memtable, SSTables imutáveis com Bloom filter, compactação e amplificação de escrita.
