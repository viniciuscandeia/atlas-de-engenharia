---
categoria: system-design
slug: cache-distribuido
titulo: "Projete um cache distribuído"
dificuldade: senior
frequencia: alta
atlas: [escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, banco-de-dados/17-replicacao-e-replicas-de-leitura]
---

# Projete um cache distribuído

## Pergunta

Projete o **serviço de cache** que várias aplicações usam, no estilo Memcached ou Redis Cluster: um armazenamento chave-valor em memória, espalhado por muitos nós, que reduz a carga e a latência de um banco de dados. Não é "como usar cache numa aplicação", é "como construir o cluster": como as chaves são distribuídas, o que acontece quando um nó cai, como as entradas são removidas quando a memória acaba, como se evita servir dado velho e como se protege o banco contra a própria falha do cache.

## Esclarecimentos

**Requisitos funcionais**
- `get(chave)`, `set(chave, valor, ttl)`, `delete(chave)`; operações em lote (`mget`) e incremento atômico.
- Expiração por TTL; remoção automática de entradas menos úteis quando a memória enche.
- Clientes em várias linguagens; adicionar e remover nós sem parar o serviço.

**Requisitos não funcionais**
- **Latência**: p99 abaixo de 1 ms no servidor, abaixo de 5 ms visto pelo cliente.
- **Escala**: 1 milhão de operações por segundo no pico, leitura 9x maior que escrita.
- **Disponibilidade**: a falha de um nó não pode virar avalanche de consultas no banco. O cache **não é a fonte da verdade**; perder dados do cache é aceitável, perder o banco não.
- **Consistência**: a tolerância é a de um cache, ou seja, defasagem limitada pelo TTL e por invalidação explícita; leituras não devem ver uma versão mais antiga que a já invalidada por mais de uma pequena janela.
- **Operabilidade**: rebalanceamento online, observabilidade (taxa de acerto por grupo de chaves, chaves quentes).

**Fora de escopo**: persistência durável como banco primário, transações multi-chave entre nós, estruturas complexas (listas, conjuntos ordenados) além de citá-las como extensão.

## Estimativas

Premissas: 500 milhões de chaves no conjunto de trabalho, valor médio de 1 KB, 100 B de chave e metadados por entrada, 1 milhão de ops/s no pico (900 mil leituras, 100 mil escritas ou remoções), taxa de acerto alvo de 95%.

- **Dados**: 500 M × (1.000 + 100) B = **550 GB** (arredondo para 600 GB com fragmentação de alocador).
- **Memória por nó**: máquinas de 64 GB, com 48 GB de dados (75%; sobra espaço para fragmentação, buffers de rede e cópia em segundo plano). 600 GB / 48 GB = **12,5 nós**.
- **Vazão por nó**: projeto conservador de 100 mil ops/s por nó (processo de thread única com *pipelining*). 1 M / 100 mil = **10 nós**. A **capacidade de memória é que manda**.
- **Tamanho escolhido**: **16 primários** (folga de ~25% para crescimento) + **1 réplica por primário** = **32 nós**; 1,2 TB de RAM no total. Carga por primário: 1 M / 16 = **~62 mil ops/s**, dentro dos 100 mil.
- **Banda**: 900 mil leituras × 1 KB = 900 MB/s = **7,2 Gbps** de saída no cluster, ~56 MB/s por primário; escrita adicional de ~100 MB/s. A rede de 10 Gbps por nó está folgada.
- **Efeito da taxa de acerto no banco**: leituras que vazam = (1 − acerto) × 900 mil. Com 95%: **45 mil leituras/s** no banco; com 90%: 90 mil; com 99%: 9 mil. Cada ponto percentual vale muito, por isso a taxa de acerto por grupo de chaves é a métrica principal.
- **Fatia de slots**: 16.384 slots / 16 primários = **1.024 slots por primário**; mover um slot desloca ~34 MB (550 GB / 16.384), unidade pequena e controlável de rebalanceamento.
- **Latência de referência**: ler 1 MB sequencialmente da memória leva ~250 µs, do SSD ~4x mais, do disco ~80x mais (números do System Design Primer). Um acerto de 1 KB em memória custa microssegundos no servidor; o que domina é a rede, ~100–500 µs dentro do datacenter.

## API

```
# Protocolo binário/texto sobre TCP, com conexões persistentes e pipelining
GET  chave                              → valor | MISS
MGET chave1 chave2 ...                  → valores (cliente agrupa por nó)
SET  chave valor [TTL s] [NX|XX] [IFVER v]    → OK | NOT_STORED
DEL  chave                              → 1 | 0
INCR chave delta                        → novo valor
LEASE-GET chave                         → valor | MISS+token | MISS+ESPERAR   # ver aprofundamento 2
SET  chave valor TOKEN t                → OK | REJEITADO (token invalidado por DEL)

# Redirecionamento quando o mapa do cliente está velho
→ MOVED <slot> <host:porta>             # o slot mudou de dono; o cliente atualiza o mapa
→ ASK   <slot> <host:porta>             # slot em migração; tentar neste nó só desta vez

# Administração
GET /admin/topologia                    → mapa slot → primário/réplica (versão)
POST /admin/slots/migrar                { "slots": [1000,1023], "de": "n3", "para": "n9" }
GET /admin/chaves-quentes?janela=60s    → top K por taxa de acesso
```

O cliente é "esperto": guarda o mapa de slots, calcula o dono de cada chave localmente e vai direto ao nó. Isso evita um proxy no caminho quente, ao custo de uma biblioteca mais complexa (ou um proxy, ver trade-offs).

## Modelo de dados

Dentro de cada nó:

```
tabela_hash:   chave → ponteiro para entrada                    # O(1) amortizado
entrada:       { chave, valor(bytes), expira_em, versao, ultimo_acesso/contador, ligações LRU }
lista_lru:     lista duplamente encadeada (mais recente na cabeça, remoção pela cauda)
indice_ttl:    estrutura de expiração (heap ou roda) para a varredura ativa
```

A combinação **tabela hash + lista duplamente encadeada** é a implementação clássica de LRU: `get` e `set` em O(1), mover a entrada tocada para a cabeça e remover da cauda quando cheia (é o desenho que o System Design Primer descreve para o cache de consultas).

No cluster:

```
mapa_de_slots:  slot (0..16383) → { primario, replica, versao_da_configuracao }
slot(chave) = CRC16(chave) mod 16384        # com "hash tag": só o trecho entre {} entra no hash
```

## Solução recomendada

**Decisão**: **cluster particionado em 16.384 slots fixos**, cada primário dono de uma faixa de slots, com **1 réplica assíncrona** por primário; **cliente esperto** com mapa de slots em cache e redirecionamento `MOVED`/`ASK`; **cache-aside** na aplicação com **`delete` após o commit** no banco; **leases** para evitar *stampede* e *stale set*; **pool de "gutter"** (~1% dos nós) para absorver o tráfego de nós que caem; **remoção por LRU aproximado** quando a memória enche, mais TTL com jitter.

```mermaid
flowchart TB
    APP[Aplicações<br/>cliente esperto com mapa de slots] --> N1
    APP --> N2
    APP --> NK
    CFG[(Serviço de configuração<br/>mapa slot → nó, versão)] -. publica topologia .-> APP
    subgraph CL[Cluster de cache, 16 shards]
        N1[Primário 1<br/>slots 0-1023] --> R1[Réplica 1]
        N2[Primário 2<br/>slots 1024-2047] --> R2[Réplica 2]
        NK[Primário 16] --> RK[Réplica 16]
    end
    APP -. nó sem resposta .-> G[Pool gutter<br/>1% dos nós, TTL curto]
    APP -->|miss, com lease| DB[(Banco de dados<br/>fonte da verdade)]
    DB -->|log de commit| INV[Invalidador<br/>lê o log e emite DEL]
    INV --> N1
    INV --> N2
    CFG --- N1
    CFG --- N2
```

**Fluxo de leitura**
1. A aplicação calcula `slot = CRC16(chave) mod 16384`, descobre o primário no mapa e envia `GET`.
2. *Hit*: devolve. *Miss*: pede `LEASE-GET`; se recebe token, lê o banco e faz `SET ... TOKEN`; se recebe "esperar", aguarda alguns milissegundos e tenta de novo (outro cliente está regenerando).
3. Nó sem resposta (timeout curto): tenta o pool *gutter*; se também faltar, lê o banco, grava no *gutter* com TTL de segundos e segue.
4. `MOVED`: atualiza o mapa e repete; `ASK`: tenta uma vez no nó indicado.

**Fluxo de escrita e invalidação**
1. A aplicação escreve **no banco** e, depois do commit, executa `DEL chave` no cache. Não faz `SET` do valor novo: concorrência entre `SET`s reordenados deixa dado velho ("stale set").
2. Para garantir que a invalidação aconteça mesmo se a aplicação cair entre o commit e o `DEL`, um **invalidador** lê o log de commit do banco e emite os `DEL` (ver aprofundamento 3).
3. O token de lease é invalidado pelo `DEL`; um `SET` que chegar com token antigo é rejeitado.

## Aprofundamentos

**1. Particionamento: slots fixos vs. anel de hash consistente.** Os dois resolvem "mover poucas chaves quando o conjunto de nós muda". Escolhi **slots fixos** (como o Redis Cluster, que usa `HASH_SLOT = CRC16(key) mod 16384`) porque o rebalanceamento vira uma operação explícita e granular (mover o slot 1000 de A para B, um slot por vez, com `ASK` durante a migração), e o mapa slot → nó é pequeno e fácil de distribuir. Em anel (o desenho do Dynamo), cada nó ocupa várias posições (*nós virtuais*) para equilibrar a carga, e a *preference list* de N nós por chave dá a replicação; é elegante e sem mapa central, mas a migração é menos controlável. Em ambos, o *hash tag* permite que chaves relacionadas caiam no mesmo slot para operações multi-chave. Nunca use `hash mod N` simples: mudar N remapeia quase tudo, o que equivale a esvaziar o cache.

**2. Stampede, hot keys e leases.** O artigo do Memcache do Facebook descreve dois problemas e uma solução única. *Stale set*: dois clientes reordenados gravam o valor antigo depois do novo. *Thundering herd*: uma chave muito lida é invalidada e todos os clientes consultam o banco ao mesmo tempo. A solução é o **lease**: no miss, o servidor entrega um token de 64 bits ligado à chave; quem o tem pode gravar; um `DEL` invalida o token. Para a manada, o servidor entrega um token apenas uma vez a cada 10 s por chave, e os demais recebem "espere um pouco": numa semana de medição, o pico de consultas ao banco caiu de 17 mil/s para 1,3 mil/s. Complementos: *jitter* no TTL (evita expiração sincronizada), entregar valor ligeiramente velho enquanto um cliente regenera (*stale-while-revalidate*) quando a regra de negócio permite, e **chaves muito quentes**: o mesmo paper observa que uma chave pode responder por 20% das requisições de um servidor; mitigação em duas frentes, (a) **cache local** de 1 a 5 s no cliente para as chaves marcadas como quentes, (b) **replicar** a chave em K cópias (`chave#0..#K-1`, leitura em cópia aleatória), o que espalha a carga entre nós em vez de dividir mais o espaço de chaves.

**3. Consistência e invalidação.** O banco é a fonte da verdade; o cache aceita defasagem curta. Três camadas: TTL (limite superior de defasagem), `DEL` pela aplicação após o commit, e **invalidação por log**. O Facebook usa um daemon (mcsqueal) que lê o log de commit do MySQL, extrai as chaves a invalidar e as distribui por proxies em lote, garantindo que a invalidação ocorra mesmo se a aplicação falhar depois do commit; relatam que só 4% dos `DEL` realmente invalidam dado em cache, o que mostra o custo de ser "certo" e por que a operação precisa ser barata. Em ambiente multirregião, o `DEL` vem da réplica local do banco, e a janela de defasagem inclui o atraso de replicação.

**4. Falha de nó, replicação e proteção do banco.** A replicação é **assíncrona**: o primário confirma a escrita e propaga às réplicas depois. A especificação do Redis Cluster descreve a consequência com franqueza: há janelas em que escritas confirmadas se perdem (o primário morre antes de a escrita chegar à réplica promovida) e, em partição, o lado minoritário perde escritas por até `NODE_TIMEOUT` antes de parar de aceitá-las. Para um cache isso é aceitável: o dado perdido volta do banco. O **perigo real** é a avalanche: quando o nó cai, suas chaves quentes viram *miss* e vão todas ao banco. A defesa é dupla: réplica promovida rápido (falha detectada por maioria dos primários via *gossip*) e **pool gutter**: ~1% dos servidores recebem o tráfego do nó caído, com TTL curto para não precisar de invalidação. O Facebook relata que o gutter reduziu em 99% as falhas visíveis ao cliente e converteu 10% a 25% das falhas em acertos, e explica por que **não** reespalhar as chaves do nó morto entre os vizinhos: uma chave quente pode derrubar quem herdá-la, causando falha em cascata.

## Trade-offs e gargalos

- **Cliente esperto vs. proxy (mcrouter, twemproxy).** Cliente esperto tira um salto de rede e um componente do caminho; o proxy centraliza roteamento, *pipelining* e a coalescência de conexões (o Facebook usa um proxy para reduzir o número de conexões TCP e o impacto do padrão todos-com-todos entre milhares de clientes e servidores), ao custo de latência e de mais um sistema para operar. Com poucos clientes, cliente esperto; com milhares de instâncias de aplicação, proxy.
- **LRU vs. LFU vs. aleatório amostrado.** LRU exato custa um ponteiro duplo por entrada e uma atualização por acerto; **LRU aproximado por amostragem** reduz memória e contenção com perda pequena de precisão; LFU protege contra varreduras que poluem o cache (uma leitura sequencial de dados frios expulsaria os quentes no LRU puro). Escolho LRU aproximado como padrão, com LFU opcional por *namespace*.
- **Replicação assíncrona vs. síncrona.** Síncrona (esperar a réplica) dobra a latência de escrita e quebra o propósito de cache; assíncrona aceita perda, mitigada pelo banco.
- **Cache-aside vs. write-through.** Cache-aside deixa a aplicação decidir e tolera falha do cache; write-through reduz o miss após escrita, mas acopla a disponibilidade da escrita ao cache. Para o serviço genérico, cache-aside.
- **TTL longo vs. curto.** Longo aumenta acerto e defasagem; curto aumenta carga no banco. Defina TTL por tipo de dado e use invalidação explícita para o que precisa ser fresco.
- **Capacidade.** Memória é o limite (aprofundamento nas estimativas); vigie a taxa de *evictions* e o uso por *namespace*: eviction alta com TTL longo sinaliza falta de memória, e não de TTL.
- **Gargalos reais**: chave quente, nó em *swap* (nunca permitir), manada pós-falha, e a reconexão em massa de clientes após queda de rede.

## Erros comuns

- Distribuir com `hash(chave) mod N`: ao mudar N, o cache inteiro esfria e o banco sofre.
- Atualizar o cache com `SET` na escrita em vez de `DEL`, criando corrida entre leitura antiga e escrita nova.
- Tratar o cache como fonte da verdade ou depender de que ele "nunca perde".
- Ignorar a falha do próprio cache: sem gutter, réplica ou limite de taxa no banco, a queda de um nó derruba o banco.
- TTL igual para todos, sem jitter: expirações sincronizadas geram picos.
- Não limitar a memória por nó nem definir política de remoção.
- Sem *cache negativo* (guardar "não existe" por poucos segundos): chaves inexistentes batem sempre no banco.
- Medir só a taxa de acerto global, escondendo um *namespace* com 20% de acerto.
- Chaves ou valores gigantes: um valor de 5 MB bloqueia o nó de thread única.

## Follow-ups do entrevistador

- **Como adicionar um nó sem esfriar o cache?** → Transferir slots um a um do nó antigo para o novo: durante a migração, o dono antigo responde `ASK` para chaves já movidas; só depois a configuração troca o dono e os clientes recebem `MOVED`. Aquecer o nó novo replicando antes de assumir o slot.
- **Como garantir que um `DEL` não seja perdido?** → Invalidação por log de commit (idempotente, reentregável), além do `DEL` da aplicação; TTL como rede de segurança final.
- **Como tratar uma chave com 100 mil leituras por segundo?** → Cache local de poucos segundos no cliente, ou K cópias da chave em nós diferentes, e detectar a chave pelo *top-K* amostrado por nó.
- **Como detectar um nó morto sem falso alarme?** → Detecção por maioria: um nó suspeito (`PFAIL`) só vira falha (`FAIL`) quando a maioria dos primários concorda, e só então a réplica é promovida (é o desenho do Redis Cluster).
- **Como suportar `mget` de 100 chaves?** → O cliente agrupa as chaves por nó e envia um `MGET` por nó em paralelo; chaves com *hash tag* comum ficam no mesmo nó. Replicar categorias de chaves muito lidas em conjunto reduz o número de nós tocados (o Facebook cita essa ideia).
- **E se a aplicação precisar de consistência forte?** → Então não é caso de cache: leia do banco, ou use leitura no primário com versão (`IFVER`) e aceite a latência. O cache serve onde a defasagem é tolerável.
- **Como medir se o cache vale a pena?** → Taxa de acerto por *namespace*, economia de consultas ao banco (45 mil/s evitados na estimativa), latência p99 com e sem cache e custo da memória por GB.

## Ligações com o Atlas

- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): visão geral de topologias, particionamento e operação de caches em cluster.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): por que `mod N` quebra e como slots ou anel movem o mínimo de chaves.
- [Fundamentos e camadas de cache](../../assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md): onde o cache entra na pilha e o que ele protege.
- [Padrões de leitura e escrita em cache](../../assuntos/escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache.md): cache-aside, write-through e quando cada um serve.
- [Invalidação e consistência de cache](../../assuntos/escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache.md): TTL, delete após escrita e invalidação por log.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): leases, jitter, chave quente e avalanche após queda de nó.
- [Políticas de evição e dimensionamento de cache](../../assuntos/escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache.md): LRU, LFU e como dimensionar memória pela taxa de acerto.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): replicação assíncrona, janela de perda e promoção de réplica.

## Referências

**Artigos/papers**
- Rajesh Nishtala et al., "Scaling Memcache at Facebook" (NSDI '13) — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: leases contra stale set e thundering herd (token a cada 10 s por chave; pico de 17 mil/s para 1,3 mil/s), pool gutter (~1% dos servidores; 99% menos falhas visíveis), risco de chave com 20% do tráfego, invalidação por log de commit (mcsqueal), proxy mcrouter e coalescência de conexões.
- Giuseppe DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store" — https://www.cs.cornell.edu/courses/cs5414/2017fa/papers/dynamo.pdf — embasa: hash consistente com nós virtuais, preference list, replicação como alternativa de particionamento em anel.

**Sites/guias de referência**
- Redis, "Redis cluster specification" — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — embasa: 16.384 slots com `CRC16(key) mod 16384`, hash tags, redirecionamentos `MOVED`/`ASK`, replicação assíncrona e janelas de perda de escritas, detecção de falha por maioria (`PFAIL` → `FAIL`) e promoção de réplica.
- Donne Martin, *System Design Primer*, solução "Design a query cache" — https://github.com/donnemartin/system-design-primer/blob/master/solutions/system_design/query_cache/README.md — embasa: LRU com tabela hash e lista duplamente encadeada, cache-aside com TTL, sharding por `hash(query)` com hash consistente, números de latência de memória, SSD e disco.
