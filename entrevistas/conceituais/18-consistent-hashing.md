---
categoria: conceituais
slug: consistent-hashing
titulo: "O que é consistent hashing e que problema ele resolve?"
dificuldade: pleno
frequencia: media
atlas: [escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/13-balanceamento-de-carga, escalabilidade-e-performance/20-cache-distribuido, banco-de-dados/18-sharding, banco-de-dados/16-particionamento, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada]
---

# O que é consistent hashing e que problema ele resolve?

## Pergunta

Explique o que é *consistent hashing*, que problema ele resolve em relação ao `hash(chave) % N`, e quais são seus limites na prática.

## Resposta em 30 segundos

Para distribuir chaves entre N servidores (cache, shards, balanceador), o jeito ingênuo é `servidor = hash(chave) % N`. O problema: quando N muda (um nó cai ou entra), **quase todas as chaves mudam de servidor**. Num cache isso é uma enxurrada de *cache miss* ao mesmo tempo; num banco particionado, é migração de dados quase total. O *consistent hashing* resolve isso colocando **servidores e chaves no mesmo círculo (anel) de hash**: cada chave pertence ao primeiro servidor encontrado andando no sentido horário a partir da posição dela. Quando um nó entra ou sai, só as chaves **vizinhas a ele** mudam de dono, algo como 1/N do total em vez de quase tudo. Com um ponto por servidor a distribuição fica desigual, então cada servidor ocupa **muitos pontos no anel (nós virtuais)**, o que equilibra a carga e permite dar mais pontos a máquinas maiores.

## Solução recomendada

Resposta completa em seis passos.

**1. O problema do módulo.** Com `h mod N`, ao passar de N para N+1 servidores, uma chave só fica no mesmo lugar se `h mod N = h mod (N+1)`. Em cada período de N·(N+1) valores de `h`, isso ocorre em N valores, ou seja, uma fração `1/(N+1)` das chaves permanece, e **N/(N+1) se mexe**. Conta: de 4 para 5 servidores, 80% das chaves mudam de dono; de 9 para 10, 90%. Esse é o cenário em que um cache inteiro "esfria" por causa de um nó novo. A documentação do Cassandra faz o mesmo contraste: em hashing por módulo, adicionar um nó pode remapear quase todas as chaves; no hash consistente, só uma fração pequena se move.

**2. A ideia do anel.** Escolha uma função de hash com saída num espaço grande (por exemplo, 128 bits), vista como um círculo. Cada servidor recebe uma posição (hash do seu identificador). Cada chave é hasheada para uma posição; o dono é o **primeiro servidor no sentido horário**. Assim "cada nó fica responsável pela região do anel entre ele e seu predecessor", e a partida ou chegada de um nó afeta apenas seus vizinhos imediatos (descrição do artigo do Dynamo).

Conta: ao passar de 5 para 6 servidores com posições bem distribuídas, o novo nó assume cerca de 1/6 do anel, ~16,7% das chaves; os outros 83% não se mexem. Compare com 5/6 ≈ 83% de movimentação no módulo.

**3. Nós virtuais (*vnodes*).** Com um ponto por servidor, as posições aleatórias deixam uns com arcos grandes e outros com arcos pequenos, e o método ignora diferenças de capacidade entre máquinas (o Dynamo aponta exatamente esses dois problemas). A solução: cada servidor físico ocupa **vários pontos** no anel. Ganhos descritos no artigo do Dynamo:
- se um nó cai, sua carga se **espalha de forma uniforme** pelos demais, em vez de cair toda no vizinho;
- um nó novo recebe uma fatia aproximadamente igual de cada um dos outros;
- o número de pontos por máquina pode refletir a **capacidade** dela (máquinas maiores, mais vnodes).

Regra prática (ordem de grandeza, não garantia): o desequilíbrio relativo cai aproximadamente com a raiz do número de vnodes, então dezenas a centenas de pontos por servidor deixam a distribuição próxima do ideal. O custo: mais metadados e mais vizinhos por nó; o Cassandra registra que mais tokens por nó aumentam a probabilidade de interrupção e tornam manutenções como *repair* mais lentas, e por isso as versões recentes usam um alocador determinístico que precisa de bem menos tokens do que os 256 aleatórios padrão da versão 2.x.

**4. Replicação sobre o anel.** Para replicar com fator N, a chave é gravada no dono e nos **N-1 sucessores distintos** no sentido horário, pulando pontos que pertencem a um servidor físico já escolhido (descrito tanto no Dynamo quanto na documentação do Cassandra). Em produção, o Cassandra recomenda uma estratégia que também evita colocar réplicas no mesmo rack.

**5. Esqueleto de implementação (Java).**

```java
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

public final class AnelHash {
    private final TreeMap<Long, String> anel = new TreeMap<>();
    private final int vnodesPorNo;

    public AnelHash(int vnodesPorNo) { this.vnodesPorNo = vnodesPorNo; }

    public void adicionar(String no) {
        for (int i = 0; i < vnodesPorNo; i++) anel.put(hash(no + "#" + i), no);
    }

    public void remover(String no) {
        for (int i = 0; i < vnodesPorNo; i++) anel.remove(hash(no + "#" + i));
    }

    /** Dono da chave: primeiro ponto >= hash(chave), com volta ao início do anel. */
    public String doDono(String chave) {
        if (anel.isEmpty()) throw new IllegalStateException("anel vazio");
        Map.Entry<Long, String> e = anel.ceilingEntry(hash(chave));
        return (e != null ? e : anel.firstEntry()).getValue();
    }

    /** N donos distintos para replicação, andando no sentido horário. */
    public List<String> replicas(String chave, int n) {
        Set<String> escolhidos = new LinkedHashSet<>();
        NavigableMap<Long, String> cauda = anel.tailMap(hash(chave), true);
        for (String no : cauda.values()) { escolhidos.add(no); if (escolhidos.size() == n) return List.copyOf(escolhidos); }
        for (String no : anel.values())  { escolhidos.add(no); if (escolhidos.size() == n) break; }
        return List.copyOf(escolhidos);
    }

    private static long hash(String s) {
        try {
            byte[] d = MessageDigest.getInstance("MD5").digest(s.getBytes(StandardCharsets.UTF_8));
            long h = 0;
            for (int i = 0; i < 8; i++) h = (h << 8) | (d[i] & 0xff);
            return h;
        } catch (Exception e) { throw new IllegalStateException(e); }
    }
}
```

Busca em O(log V), com V = nós × vnodes. A função de hash precisa ser **estável e idêntica em todos os clientes** (MD5/murmur servem; o objetivo aqui é distribuição, não segurança).

**6. Quando o anel não basta: carga limitada e *slots*.** O hash consistente equilibra **chaves**, não **carga**: uma chave quente continua num só servidor. Para limitar o desequilíbrio, o Google descreveu o *consistent hashing with bounded loads*: cada servidor tem capacidade máxima de (1+ε) vezes a carga média e, se o dono está cheio, a chave vai para o próximo com espaço; cada inserção ou remoção move O(1/ε²) chaves, independentemente do total. O Vimeo adotou a ideia no HAProxy e reduziu a largura de banda de cache em quase 8 vezes. Outra alternativa de projeto é **dividir o espaço em partições fixas** e mover partições inteiras: o Redis Cluster não usa hash consistente, e sim 16384 *hash slots* (CRC16 da chave módulo 16384), com cada nó dono de um subconjunto de slots, e migra slots entre nós sem parar a operação; o Dynamo também avaliou estratégias com partições de tamanho fixo e vnodes alocados por partição.

```mermaid
flowchart LR
    subgraph Anel[Anel de hash 0 .. 2^64-1]
        A1((A#1)) --> B1((B#1)) --> C1((C#1)) --> A2((A#2)) --> B2((B#2)) --> C2((C#2)) --> A1
    end
    K[chave k: hash cai entre B#1 e C#1] -->|primeiro nó no sentido horário| C1
    D[Novo nó D entra: D#1 entre A#2 e B#2] -.->|só as chaves desse arco migram| B2
```

## Exemplo

Cache distribuído com 10 nós, 100 milhões de chaves e 20.000 requisições/s, com taxa de acerto de 95%.

- **Com módulo**: ao adicionar um nó (10 → 11), `10/11 ≈ 91%` das chaves mudam de dono. A taxa de acerto cai de 95% para algo próximo de ~9% (só ~9% das chaves continua no mesmo lugar); o banco, que antes via 5% de 20.000 = **1.000 leituras/s**, passa a ver ~91% de 20.000 = **18.200 leituras/s**, ~18 vezes mais. É assim que um cache novo derruba o banco.
- **Com anel e vnodes (150 por nó)**: o nó novo assume ~1/11 ≈ 9% das chaves. Esses 9% viram *miss* até esquentar, então o banco vê 5% + 9% × 95% ≈ **13,5% de *miss*, ~2.700 leituras/s**: um aumento de ~2,7 vezes, absorvível. Os outros 91% das chaves permanecem quentes.
- **Queda de um nó**: com vnodes, os ~9% de chaves dele se repartem entre os 9 nós restantes (cerca de 1% para cada um), em vez de dobrar a carga do vizinho.

## Quando usar e quando evitar

- **Use** em caches distribuídos, balanceamento com afinidade por chave (mesma sessão ou mesmo usuário no mesmo servidor), particionamento de armazenamento chave-valor (estilo Dynamo/Cassandra) e *sharding* de dados quando nós entram e saem com frequência.
- **Use vnodes** sempre que as máquinas tiverem capacidades diferentes ou a uniformidade importar.
- **Evite** quando N é fixo e pequeno (módulo simples basta), quando a lista de nós é pequena e estática e o remapeamento total é aceitável, ou quando você precisa de **controle explícito de posicionamento** (aí, tabela de partições ou *slots* fixos, como no Redis Cluster, dão mais previsibilidade).
- **Evite** achar que resolve chaves quentes ou ordem de consulta por faixa: a distribuição por hash espalha chaves vizinhas, então consultas por intervalo viram *scatter-gather*.

## Pegadinhas

- **Mover 1/N das chaves ainda significa mover dados.** Em armazenamento persistente, a migração consome rede e disco; em cache, causa *misses* até esquentar. Hash consistente reduz o tamanho da mudança, não elimina o custo.
- **Um ponto por nó não equilibra.** Posições aleatórias dão arcos de tamanhos muito diferentes. Sem vnodes, a distribuição é visivelmente desigual (limitação apontada no artigo do Dynamo).
- **Hash instável entre processos ou linguagens quebra tudo.** Se cliente A e cliente B calculam hashes diferentes (por exemplo, função com semente aleatória por processo), eles discordam sobre o dono. Fixe o algoritmo e a codificação em todos os clientes.
- **Todos precisam da mesma visão do anel.** Se clientes divergem sobre quais nós existem, mandam a mesma chave para servidores distintos. O Cassandra propaga a propriedade dos tokens por *gossip*; em outros sistemas, usa-se um serviço de configuração com consenso.
- **Falha temporária não deve reorganizar o anel.** O Cassandra só remove nós do anel por *decommission* ou substituição explícita, para evitar rebalanceamento por falha transitória.
- **Chaves quentes** não são resolvidas por hash consistente: uma chave muito acessada sobrecarrega o dono. Soluções: réplica de leitura, cache local, particionar a chave ("chave#0..k") ou carga limitada.
- **Replicar nos vizinhos físicos errados**: ao andar no anel, é preciso pular vnodes do mesmo servidor (e, de preferência, do mesmo rack ou zona), senão as "N réplicas" caem na mesma máquina.
- **Nem tudo que parece hash consistente é.** O Redis Cluster usa slots fixos; o rótulo costuma ser usado de forma frouxa.

## Follow-ups do entrevistador

- **Quantos vnodes por servidor?** → Depende da uniformidade desejada e do custo de metadados. Dezenas a algumas centenas é comum; mais pontos equilibram melhor, mas aumentam vizinhos e custo de manutenção. Meça o desvio de carga em simulação com seus nós reais.
- **Como lida com chave quente?** → Hash consistente não resolve. Replique leituras da chave, use cache local de curta duração, divida a chave em subchaves ou use carga limitada para desviar o excesso para o próximo nó.
- **Como adiciono capacidade sem esquentar tudo de uma vez?** → Adicione um nó por vez e, em cache, aqueça antes de entrar no anel (ou aumente os vnodes gradualmente). Em armazenamento, transfira dados em segundo plano antes de trocar a propriedade.
- **Qual a diferença para *rendezvous hashing*?** → Em vez de um anel, cada chave calcula uma pontuação `hash(chave, nó)` para cada nó e vai para o de maior pontuação. Também move só ~1/N das chaves por mudança e dispensa vnodes, mas custa O(N) por busca. É escolha de projeto: anel para muitos nós, rendezvous para poucos.
- **Como o Redis Cluster faz diferente?** → Fixa 16384 slots e atribui subconjuntos de slots a cada nó; reequilibrar é mover slots, sem parar operações. Troca a elasticidade automática do anel por um mapa explícito e previsível.
- **Onde isso aparece em um balanceador de carga?** → Para afinidade por chave (mesma sessão ou mesmo objeto de cache no mesmo servidor). O Vimeo usou carga limitada no HAProxy para manter a afinidade sem sobrecarregar nenhum servidor.

## Ligações com o Atlas

- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): anel, vnodes, carga limitada e alternativas em profundidade.
- [Balanceamento de carga](../../assuntos/escalabilidade-e-performance/13-balanceamento-de-carga.md): afinidade por chave e algoritmos de distribuição.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): por que remapear chaves esfria o cache e como mitigar.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): escolha da chave e estratégias de partição em bancos.
- [Particionamento](../../assuntos/banco-de-dados/16-particionamento.md): partição por hash versus por faixa.
- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): chave de partição em filas e logs.
- [Consenso e máquina de estados replicada](../../assuntos/sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada.md): como manter uma visão única de quais nós compõem o anel.

## Referências

**Artigos/papers**
- Giuseppe DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store" (SOSP 2007), seção 4 e seção 6.2 — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — embasa: partição no anel, problemas do algoritmo básico (distribuição desigual e heterogeneidade), nós virtuais, replicação nos sucessores e estratégias de partição.

**Blogs**
- Google Research, "Consistent Hashing with Bounded Loads" — https://research.google/blog/consistent-hashing-with-bounded-loads/ — embasa: carga limitada a (1+ε) da média, O(1/ε²) movimentos por mudança, adoção no HAProxy pelo Vimeo (~8x menos largura de banda de cache).

**Sites/guias de referência**
- Apache Cassandra, "Dynamo" (arquitetura) — https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html — embasa: anel de tokens, vnodes e seu custo, replicação percorrendo o anel, contraste com módulo e propagação por *gossip*.
- Redis, "Scale with Redis Cluster" — https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/ — embasa: 16384 hash slots com CRC16, não usa hash consistente, migração de slots sem parada e *hash tags*.
- roadmap.sh, "System design interview questions" — https://roadmap.sh/questions/system-design — embasa: a pergunta como questão introdutória de entrevista e seus benefícios (escala suave, tolerância a falhas, balanceamento com vnodes).
