---
categoria: orientacao-a-objetos
slug: cache-lru
titulo: "Projete um cache LRU"
dificuldade: pleno
frequencia: alta
atlas: [escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/20-cache-distribuido, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes]
---

# Projete um cache LRU

## Pergunta

Implemente um cache de capacidade fixa com `get(chave)` e `put(chave, valor)`. Quando está cheio, `put` de chave nova remove o item **usado há mais tempo** (*least recently used*). Ambas as operações devem custar O(1). Segunda rodada: torne-o seguro para várias threads. É a pergunta que parece de estrutura de dados e se transforma em orientação a objetos quando o entrevistador pergunta "e se eu quiser trocar a política de remoção?" ou "e a concorrência?".

## Requisitos

**Funcionais**
- `get(k)`: devolve o valor e marca `k` como o mais recentemente usado; ausente devolve "vazio".
- `put(k, v)`: insere ou atualiza (atualizar também conta como uso); se a capacidade estourar, remove o menos recentemente usado.
- Capacidade definida na criação e fixa; `remove(k)` e `size()` auxiliares.
- Genérico em chave e valor.

**Não funcionais**
- `get` e `put` em O(1) amortizado.
- Seguro para uso concorrente (ponto do follow-up) sem perder a invariante "tamanho ≤ capacidade".
- Pequeno e testável; sem dependências.

**Decisões de contrato** (dizer em voz alta evita ambiguidade): chave e valor não aceitam `null`; "ausente" é `Optional.empty()` e não `-1` ou `null`, porque um valor legítimo pode colidir com o sentinela.

**Fora de escopo**: expiração por tempo (extensão), persistência, cache distribuído.

## Entidades e responsabilidades

| Elemento | Responsabilidade |
|---|---|
| `LruCache<K,V>` | API pública e controle de capacidade; mantém a invariante de tamanho e de ordem. |
| `HashMap<K, Node>` (índice) | Achar o nó de uma chave em O(1). |
| Lista duplamente encadeada de `Node` | Guardar a **ordem de uso**: cabeça = mais recente (MRU), cauda = menos recente (LRU). Mover e remover um nó em O(1). |
| `Node<K,V>` | Chave, valor e ligações `prev`/`next`. A chave dentro do nó é necessária para remover do índice ao despejar. |
| Sentinelas `head` / `tail` | Nós vazios nas pontas que eliminam os casos de borda (lista vazia, primeiro/último). |
| `BiConsumer<K,V> onEvict` | Ponto de extensão: avisa quem quiser (métrica, gravação em disco) o que foi despejado. |
| `ReentrantLock` | Garante a exclusão mútua das duas estruturas, que precisam mudar juntas. |

## Diagrama de classes

```mermaid
classDiagram
    class LruCache~K,V~ {
        -int capacity
        -Map~K,Node~ index
        -Node head
        -Node tail
        -ReentrantLock lock
        -BiConsumer onEvict
        +get(K) Optional~V~
        +put(K, V)
        +remove(K) Optional~V~
        +size() int
    }
    class Node~K,V~ {
        -K key
        -V value
        -Node prev
        -Node next
    }
    class EvictionListener~K,V~ {
        <<interface>>
        +onEvict(K, V)
    }
    LruCache "1" *-- "0..capacity" Node : lista MRU ... LRU
    LruCache ..> EvictionListener : notifica
    Node --> Node : prev e next
```

Estado da estrutura com capacidade 3 depois de `put(a) put(b) put(c) get(a)`:

```
head <-> a <-> c <-> b <-> tail          (a mais recente, b candidato ao despejo)
index: { a -> nó a, b -> nó b, c -> nó c }
```

## Padrões aplicados

- **Composição de duas estruturas (índice + lista)**: o `HashMap` sozinho não tem ordem; a lista sozinha não acha uma chave sem varrer. Juntas, cada operação é O(1): o mapa localiza o nó, a lista move ou remove o nó sem varrer, porque o nó guarda `prev` e `next`. A lista é **duplamente** encadeada exatamente para remover um nó dado sem procurar o predecessor.
- **Sentinelas (Null Object estrutural)**: `head` e `tail` fixos fazem `unlink` e `linkFirst` serem sempre quatro atribuições, sem `if` de lista vazia ou de extremos.
- **Observer mínimo (`onEvict`)**: despejos são um evento de interesse (métrica de *hit ratio*, auditoria). Um callback já é o suficiente; uma lista de ouvintes é extensão.
- **Strategy (na extensão de política)**: se a pergunta virar "e LFU?", a separação é `Cache` (armazenamento) e `EvictionPolicy` (quem despejar), com hooks `onAccess`, `onInsert`, `onRemove` e `victim()`. Para a pergunta original, **não** introduzo isso: seria generalidade especulativa.
- **Exclusão mútua com `Lock` explícito**, não `synchronized` solto: permite `tryLock` e mede contenção quando for preciso.
- **Alternativa de biblioteca**: em Java, `LinkedHashMap` com ordem de acesso e `removeEldestEntry` entrega um LRU em poucas linhas. Em entrevista cito, depois implemento à mão, porque o objetivo é mostrar a estrutura.

## Solução recomendada

**Decisão**: `HashMap` + lista duplamente encadeada com sentinelas, `get` e `put` O(1), protegidos por **um único `ReentrantLock`**; callbacks de despejo chamados **fora** do lock. Um lock único é a resposta correta para a pergunta original: é simples, obviamente correto e, em geral, suficiente. O custo é contenção sob muitos núcleos; a evolução (abaixo) é particionar em segmentos, não trocar de algoritmo.

```java
public final class LruCache<K, V> {

    private static final class Node<K, V> {
        final K key;
        V value;
        Node<K, V> prev, next;
        Node(K key, V value) { this.key = key; this.value = value; }
    }

    private final int capacity;
    private final Map<K, Node<K, V>> index;
    private final Node<K, V> head = new Node<>(null, null);   // sentinela: head.next = mais recente (MRU)
    private final Node<K, V> tail = new Node<>(null, null);   // sentinela: tail.prev = menos recente (LRU)
    private final BiConsumer<K, V> onEvict;                   // pode ser null
    private final ReentrantLock lock = new ReentrantLock();

    public LruCache(int capacity, BiConsumer<K, V> onEvict) {
        if (capacity <= 0) throw new IllegalArgumentException("capacity deve ser > 0");
        this.capacity = capacity;
        this.onEvict = onEvict;
        this.index = new HashMap<>(capacity * 4 / 3 + 1);     // dimensionado para não rehash
        head.next = tail;
        tail.prev = head;
    }

    public Optional<V> get(K key) {
        Objects.requireNonNull(key);
        lock.lock();                                          // get ESCREVE (reordena): não serve lock de leitura
        try {
            Node<K, V> n = index.get(key);
            if (n == null) return Optional.empty();
            unlink(n);
            linkFirst(n);
            return Optional.of(n.value);
        } finally {
            lock.unlock();
        }
    }

    public void put(K key, V value) {
        Objects.requireNonNull(key);
        Objects.requireNonNull(value);
        Node<K, V> evicted = null;
        lock.lock();
        try {
            Node<K, V> n = index.get(key);
            if (n != null) {                                  // atualização também conta como uso
                n.value = value;
                unlink(n);
                linkFirst(n);
                return;
            }
            if (index.size() == capacity) {                   // cheio: despeja o LRU antes de inserir
                evicted = tail.prev;
                unlink(evicted);
                index.remove(evicted.key);                    // por isso o nó guarda a chave
            }
            n = new Node<>(key, value);
            index.put(key, n);
            linkFirst(n);
        } finally {
            lock.unlock();
        }
        if (evicted != null && onEvict != null) {
            onEvict.accept(evicted.key, evicted.value);       // fora do lock: callback lento ou reentrante não trava o cache
        }
    }

    public Optional<V> remove(K key) {
        Objects.requireNonNull(key);
        lock.lock();
        try {
            Node<K, V> n = index.remove(key);
            if (n == null) return Optional.empty();
            unlink(n);
            return Optional.of(n.value);
        } finally {
            lock.unlock();
        }
    }

    public int size() {
        lock.lock();
        try { return index.size(); } finally { lock.unlock(); }
    }

    // Auxiliares: chamar só com o lock adquirido.
    private void unlink(Node<K, V> n) {
        n.prev.next = n.next;
        n.next.prev = n.prev;
        n.prev = n.next = null;
    }

    private void linkFirst(Node<K, V> n) {
        n.next = head.next;
        n.prev = head;
        head.next.prev = n;
        head.next = n;
    }
}
```

Testes que cobrem o contrato (cada um pega um erro típico):

```java
@Test void evictsLeastRecentlyUsed() {
    var c = new LruCache<String,Integer>(2, null);
    c.put("a", 1); c.put("b", 2);
    c.get("a");                      // a vira o mais recente
    c.put("c", 3);                   // despeja b
    assertTrue(c.get("b").isEmpty());
    assertEquals(1, c.get("a").get());
    assertEquals(3, c.get("c").get());
}
@Test void updatingExistingKeyDoesNotEvictAndRefreshesRecency() { /* put(a), put(b), put(a,9), put(c) -> despeja b */ }
@Test void capacityOneKeepsOnlyLastKey() { /* put(a), put(b) -> só b */ }
@Test void evictionCallbackReceivesVictim() { /* captura (k,v) despejado */ }
@Test void concurrentPutGetKeepsSizeWithinCapacity() { /* N threads, 1e5 operações, assert size() <= capacity */ }
```

Complexidade: `get`, `put` e `remove` O(1) amortizado (o `HashMap` é O(1) esperado). Espaço: O(capacidade); cada entrada paga um `Node` (cabeçalho, chave, valor e duas referências) mais a entrada do `HashMap`, na ordem de algumas dezenas de bytes de sobrecarga por item, conta que importa quando o cache tem milhões de entradas pequenas.

**Para a segunda rodada (concorrência), o raciocínio em ordem**:
1. Por que `ReadWriteLock` não ajuda: `get` reordena a lista, então toda leitura é uma escrita. (O mesmo vale no `LinkedHashMap` em ordem de acesso: a documentação diz que um simples `get` é modificação estrutural, e que a classe não é sincronizada; o jeito recomendado é envolvê-la com `Collections.synchronizedMap` na criação.)
2. Um lock único basta até a contenção aparecer na medição (perfil, não palpite). As seções críticas são curtas (alguns ponteiros e um acesso a mapa).
3. Se aparecer contenção: **particionar em N segmentos** (`hash(chave) % N`), cada um um `LruCache` com seu lock e capacidade `capacity / N`. Troca-se a ordem LRU global exata por LRU por segmento, **aproximado**, o que para cache é aceitável.
4. Passo seguinte, se ainda for gargalo: desacoplar a atualização de ordem da leitura (registrar acessos e aplicá-los em lote), que é a linha das bibliotecas maduras; só então vale adotar uma biblioteca em vez de manter código próprio.

## Extensões

- **Expiração (TTL)**: `Node` ganha `expiresAt`; `get` descarta nó vencido (expiração preguiçosa) e a inserção despeja primeiro vencidos. Um `Clock` injetado permite testar. Sem varredura periódica, entradas vencidas que ninguém lê ocupam espaço até serem despejadas por uso.
- **Outra política (LFU, FIFO)**: extrair `EvictionPolicy` (`onAccess`, `onInsert`, `onRemove`, `victim`) e deixar `Cache` só com o `HashMap`. O LRU atual vira uma implementação. Só faço quando existir o segundo uso.
- **Carregamento (read-through / cache-aside)**: `getOrLoad(k, loader)`. Carregar **dentro** do lock bloqueia todo o cache durante a chamada lenta; o certo é um *future* por chave (só a primeira thread carrega, as outras esperam o mesmo resultado), evitando a debandada no cache (*stampede*).
- **Tamanho por peso/bytes** em vez de número de itens, quando os valores variam muito.
- **Métricas**: contadores de acertos, erros e despejos (alimentam a decisão de dimensionar).
- **Política melhor que LRU em cargas com varredura**: LRU é simples e tem bom desempenho em muitas cargas, mas não é ótimo; uma varredura longa pode expulsar o conjunto quente. Caffeine usa W-TinyLFU, que acrescenta um filtro de admissão por frequência e supera o LRU em várias cargas; o artigo do TinyLFU descreve a ideia.
- **Cache distribuído**: Redis aproxima o LRU por **amostragem** (examina poucas chaves e despeja a mais antiga, parâmetro `maxmemory-samples`) justamente porque o LRU exato custa memória; o resultado é praticamente equivalente para cargas com lei de potência.

## Erros comuns

- Usar só `HashMap` + `List`/`ArrayList` para a ordem: reordenar vira O(n).
- Lista **simplesmente** encadeada: remover o nó do meio exige achar o predecessor (O(n)).
- Esquecer a **chave** dentro do nó: ao despejar o LRU não dá para remover a entrada do `HashMap`.
- Não tratar `put` de chave já existente (duplica nó, ou despeja sem necessidade, ou não promove).
- Não promover no `get`: vira FIFO.
- Esquecer os sentinelas e espalhar `if (head == null)` com bugs nas pontas.
- `get` devolvendo `-1`/`null` para "ausente" sem avisar que quebra para valores legítimos; ou aceitar `null` e não conseguir distinguir "ausente" de "valor nulo".
- Concorrência: `ConcurrentHashMap` + lista não sincronizada (as duas estruturas ficam inconsistentes entre si), ou `synchronized` só no `put`, ou `ReadWriteLock` achando que `get` é só leitura.
- Chamar callback de despejo ou carregador lento dentro do lock.
- Capacidade 0 ou negativa sem validação; checar `size > capacity` depois de inserir e perder o invariante sob concorrência.

## Follow-ups do entrevistador

- **Por que lista duplamente encadeada?** → Para remover/mover um nó conhecido em O(1): com `prev` e `next` religo os vizinhos sem procurar o predecessor.
- **Dá para usar `LinkedHashMap`?** → Dá: `new LinkedHashMap<>(16, 0.75f, true)` com `removeEldestEntry` retornando `size() > capacity` é um LRU. Não é sincronizado e, em ordem de acesso, até `get` modifica a estrutura, então precisa de sincronização externa. Em código de produção eu o usaria para um cache simples; a entrevista pede a estrutura por baixo.
- **Como torná-lo thread-safe e rápido?** → Um lock; se a medição mostrar contenção, segmentos por hash; depois, aplicar atualizações de ordem em lote. Não existe leitura concorrente "de graça" porque `get` escreve.
- **Como adicionar TTL?** → `expiresAt` por nó, expiração preguiçosa no `get`, `Clock` injetado. Para entradas que ninguém lê, um varredor periódico em segundo plano, com custo de aquisição do lock.
- **E se o valor tiver tamanhos diferentes?** → Capacidade em peso: cada `put` soma o peso e despeja do fim da lista enquanto o total passar do limite (pode despejar mais de um).
- **E LFU?** → Contador de frequência por chave com listas por frequência (O(1)) ou aproximação probabilística; extrair `EvictionPolicy`. Em cargas reais uma política híbrida costuma bater o LRU puro.
- **Como medir se o cache está bom?** → Taxa de acerto (hits / (hits + misses)); se estiver baixa com muitos despejos, o cache é pequeno ou a política é inadequada à carga.
- **E se o cache ficar na frente de um serviço lento e uma chave quente expirar?** → *Stampede*: um único carregamento por chave (single-flight) e, opcionalmente, TTL com aleatoriedade e atualização antecipada.

## Ligações com o Atlas

- [Políticas de evicção e dimensionamento de cache](../../assuntos/escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache.md): LRU, LFU e quando cada um serve; como dimensionar a capacidade.
- [Fundamentos e camadas de cache](../../assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md): onde um cache em processo se encaixa.
- [Padrões de leitura e escrita em cache](../../assuntos/escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache.md): cache-aside e read-through, base de `getOrLoad`.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): carregamento único por chave quente.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): o que muda quando o cache sai do processo.
- [Primitivas de sincronização](../../assuntos/concorrencia-e-estado/07-primitivas-de-sincronizacao.md): lock exclusivo, lock de leitura/escrita e por que o `get` do LRU não é só leitura.
- [Confinamento, imutabilidade e estruturas concorrentes](../../assuntos/concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes.md): segmentação para reduzir contenção.

## Referências

**Artigos/papers**
- Gil Einziger, Roy Friedman, Ben Manes, "TinyLFU: A Highly Efficient Cache Admission Policy" — https://arxiv.org/abs/1512.00727 — embasa: política de admissão por frequência aproximada e a variante W-TinyLFU como melhoria sobre políticas de substituição tradicionais.

**Blogs**
- Hyring, "Low-Level Design interview questions", Q46 (LRU) — https://hyring.com/jobseeker-toolkit/interview-questions/technical/low-level-design — embasa: mapa + lista duplamente encadeada, cabeça = mais recente e cauda = menos recente, O(1) em acesso e despejo, `LinkedHashMap` como atalho em Java.

**Sites/guias de referência**
- Ashish Pratap Singh, *awesome-low-level-design*, problema "LRU Cache" — https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/lru-cache.md — embasa: requisitos (capacidade fixa, `get`/`put` O(1), thread safety), `Node` + mapa + lista com sentinelas `head`/`tail`, e a inconsistência -1 versus `null` para ausente (por isso uso `Optional`).
- Oracle, Javadoc de `java.util.LinkedHashMap` — https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html — embasa: ordem de acesso, `removeEldestEntry`, `get` como modificação estrutural e a classe não ser sincronizada.
- Redis, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — embasa: LRU aproximado por amostragem (`maxmemory-samples`), políticas LRU e LFU e a leitura de `keyspace_hits`/`keyspace_misses` para avaliar o cache.
- Caffeine, wiki "Efficiency" — https://github.com/ben-manes/caffeine/wiki/Efficiency — embasa: LRU simples e com bom resultado em casos comuns, mas não ótimo; W-TinyLFU com janela LRU, filtro de admissão e SLRU.
