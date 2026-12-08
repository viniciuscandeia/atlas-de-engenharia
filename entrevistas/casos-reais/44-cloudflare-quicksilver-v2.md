---
categoria: casos-reais
slug: cloudflare-quicksilver-v2
titulo: "Quicksilver v2: KV global da Cloudflare"
empresa: "Cloudflare"
ano: 2025
dificuldade: staff
frequencia: media
atlas: [escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, escalabilidade-e-performance/27-estruturas-de-dados-probabilisticas, banco-de-dados/08-armazenamento-interno-e-motores, banco-de-dados/17-replicacao-e-replicas-de-leitura, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados]
---

# Quicksilver v2: KV global da Cloudflare

## Contexto e escala

A Cloudflare, rede de entrega e segurança com presença global, usa o Quicksilver como armazenamento chave-valor de configuração distribuído por todos os seus servidores. Segundo o post de julho de 2025 (parte 1 de uma série, assinada pela equipe do Quicksilver), ele atende mais de 3 bilhões de chaves por segundo no mundo. Cada servidor, seja raiz, intermediário ou folha, hospeda 10 instâncias independentes do Quicksilver.

Contexto histórico, do post de 2020 sobre o lançamento: o Quicksilver substituiu o Kyoto Tycoon (decidido no verão de 2015), usa o LMDB como motor de armazenamento e replica em árvore (nós de borda consultam nós principais, que consultam os principais de topo), com número de sequência crescente para detectar atualizações perdidas. Na época: cerca de 2,5 trilhões de leituras e 30 milhões de escritas por dia, mais de 90 mil instâncias de banco em milhares de servidores, 200 cidades em 90 países.

Topologia descrita em 2025: nós raiz (dezenas de servidores, com terabytes, em data centers centrais), intermediários e folhas, que atendem o tráfego. A replicação assíncrona segue uma árvore; a topologia, antes configuração estática, ficou autoorganizável com o Network Oracle, uma malha baseada em gossip.

## O problema

Na v1, **cada servidor guarda uma cópia completa dos dados**. Funciona enquanto o conjunto de dados e a quantidade de servidores são pequenos, mas o custo cresce com os dois. O post descreve:

- Replicação uniforme copia dados para todas as regiões mesmo quando ninguém os acessa ali.
- Os nós raiz não tinham gargalo de disco iminente, mas os nós folha, com bem menos disco, tinham.

Dado o padrão de acesso, o desperdício é grande: o conjunto de trabalho é cerca de 20% do espaço de chaves em data centers grandes e cerca de 1% em pequenos, e leituras de chaves inexistentes (lookups negativos) são cerca de 10 vezes mais numerosas que as positivas.

## Por que a solução óbvia falhou

**Cache simples em memória nas folhas.** O post prefere guardar o cache em disco, num RocksDB embutido, para evitar crescimento de memória e o problema do cache frio depois de reinício.

**Cachear também as respostas negativas.** Rejeitado: o espaço de chaves negativo é muito maior que o real (até mil vezes em algumas instâncias). A equipe escolheu separar chaves e valores: **todas as chaves ficam nos proxies** e só os valores são persistidos para chaves em cache, de modo que filtros Bloom ainda atendem a maioria dos lookups negativos (99% sem I/O de disco, segundo o post). Chaves puras ocupam cerca de 11 vezes menos que o conjunto completo.

**Devolver erro quando o proxy está à frente da réplica.** A consistência assíncrona pode fazer um proxy ter visto atualizações que a réplica consultada ainda não tem. O post diz que devolver erro nesse caso não funcionou no rollout; a equipe ajustou a abordagem do lado da réplica (a parte 1 não detalha qual foi o ajuste).

**Reescrever tudo de uma vez.** Os autores fizeram o contrário (ver Solução): antes de investir, mediram se cache funcionaria, e a mudança foi incremental.

## Solução recomendada

O que a Cloudflare fez, segundo o post:

1. **Medir antes.** Montaram um pipeline enviando as chaves acessadas ao ClickHouse para testar se um cache seria eficaz na carga real antes de se comprometer com a v1.5.
2. **Dois papéis por máquina.** A **réplica** guarda o conjunto completo. O **proxy** é um cache persistente das chaves quentes: remove pares sem uso e, num miss, pede a chave a uma réplica por um protocolo chave-valor distribuído interno e a grava localmente. A divisão inicial foi 5 réplicas e 5 proxies por servidor (para exercitar o código cedo); a economia de disco teórica, nessa divisão, chegaria a 50%.
3. **Cache persistente com despejo por LRU.** No RocksDB, filtros de compactação despejam dados menos usados, guiados por uma estrutura em memória estilo LRU. O despejo começa quando o espaço livre cai abaixo de um limite brando (soft); abaixo do limite duro (hard), o proxy para temporariamente de adicionar chaves.
4. **Manter consistência sequencial com MVCC.** Como outras equipes dependem do comportamento atual, a meta é preservar consistência sequencial, mas replicação assíncrona pode causar leituras não monotônicas entre proxies e réplicas. As réplicas guardam, numa segunda *column family* do RocksDB, as atualizações com seu índice de replicação; a consulta olha primeiro a família padrão e depois varre o histórico MVCC atrás da versão visível no índice pedido (remoções ficam como lápides, *tombstones*). O histórico com mais de duas horas é coletado por filtros de compactação, e custa cerca de 500 MB de disco.
5. **Janela deslizante no proxy.** Os proxies guardam todas as atualizações recentes numa janela móvel definida por um limite inferior e um superior; chaves dentro da janela não podem ser despejadas, as anteriores ao limite inferior podem.
6. **Descoberta de réplicas.** Dentro do data center, as máquinas se registram no Consul e são achadas por DNS; entre data centers próximos, as sondas de RTT do Network Oracle indicam os próximos, e os proxies localizam as réplicas por DNS. Há pool de conexões, balanceamento e rebaixamento de réplicas com falha.

```mermaid
flowchart LR
    App[Serviço no servidor] -->|get k| P[Proxy: cache persistente]
    P --> BF{{Bloom filter: todas as chaves}}
    BF -->|chave inexistente| NEG[Resposta negativa sem I/O de disco]
    BF -->|chave existe| HIT{Valor em cache?}
    HIT -->|sim| RES[Resposta local]
    HIT -->|não| R[Réplica: conjunto completo + MVCC]
    R -->|valor na versão visível no índice do proxy| P
    P -->|grava valor, despeja LRU sob pressão de disco| RES
    R -. replicação assíncrona .-> UP[Réplicas de nível acima]
```

## Resultados

A parte 1 do post é cautelosa nos números:

- **Disco:** só a estimativa teórica (até 50% de redução com a divisão 5 réplicas e 5 proxies). Não há economia medida no texto.
- **Latência:** gráficos do percentil 99,9 em 24 horas mostram que "mal se acha diferença" entre proxies e réplicas, com proxies às vezes um pouco mais rápidos, provavelmente por terem conjuntos de dados menores em disco. Sem valores numéricos no post.
- **Erros:** as falhas em requisições às réplicas "quase desapareceram" depois do novo sistema de descoberta (gráfico, sem números).
- Não há na parte 1 número de chaves, tamanho total do conjunto, escritas por segundo ou latência de replicação (o post de 2020 traz alguns números de escala, citados acima).

## Lição reaproveitável

Padrão: **passar de "cópia total em todo lugar" para "réplicas completas em poucos lugares + caches persistentes de chaves quentes nas pontas"**, com consistência preservada por versionamento.

1. Meça o conjunto de trabalho antes (aqui: 1% a 20% das chaves em uso por data center) e só então troque a replicação total por cache.
2. Cache persistente em disco evita memória crescente e cache frio após reinício.
3. Proteja lookups negativos separando chaves de valores: o filtro Bloom resolve inexistência sem ir à réplica.
4. Se há leitores que dependem de consistência, versione (MVCC com janela de retenção curta) em vez de abrir mão dela.
5. Mude por etapas: o 5/5 inicial exercitou o código cedo, e a janela deslizante foi para poucos data centers primeiro.

**Quando aplicar:** conjunto de dados replicado em muitos nós, acesso muito desigual por região, disco limitado nas folhas, leitura dominante.

**Quando não aplicar:** poucos nós ou dados pequenos (a cópia total é mais simples), acessos uniformes em todos os nós (cache não ajuda), ou quando a leitura precisa ser estritamente atual sem a complexidade do histórico. Os custos que o desenho traz (janela, descoberta, limites soft e hard, proxy à frente da réplica) são parte do preço; a observação de que a simplicidade da v1 se perde é **inferência**, não afirmação do post.

## Como usar numa entrevista

Cite em: "projete um KV global de configuração", "feature flags ou configuração distribuída para milhares de servidores", "cache persistente versus cache em memória", "replicação total versus parcial", "como lidar com leituras inexistentes (cache penetration)".

Frase pronta: "A Cloudflare tinha cópia completa em cada servidor e, medindo, viu que o conjunto de trabalho era 1% a 20% das chaves. Então separou papéis: réplicas completas e proxies com cache persistente em disco, e manteve as chaves em todos os proxies para o filtro Bloom resolver lookups inexistentes sem I/O. Para não perder consistência, usa MVCC com duas horas de histórico nas réplicas."

Aprofundamentos que o entrevistador pode puxar: o que acontece se o proxy está à frente da réplica; como despejar sem apagar o que a janela exige; por que não cachear respostas negativas; como medir antes de migrar.

## Ligações com o Atlas

- [Fundamentos e camadas de cache](../../assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md): onde o cache entra e o que ele protege (aqui, o disco das folhas).
- [Políticas de evicção e dimensionamento de cache](../../assuntos/escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache.md): LRU e limites de despejo.
- [Estruturas de dados probabilísticas](../../assuntos/escalabilidade-e-performance/27-estruturas-de-dados-probabilisticas.md): filtro Bloom para consulta negativa barata.
- [Armazenamento interno e motores](../../assuntos/banco-de-dados/08-armazenamento-interno-e-motores.md): motor LSM, compactação e separação de chave e valor.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): replicação assíncrona e atraso entre nós.
- [Modelos de consistência](../../assuntos/sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia.md): consistência sequencial e leituras monotônicas.
- [Custo de armazenamento e de dados](../../assuntos/custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados.md): o custo de guardar tudo em todo lugar.
- Perguntas relacionadas: [Key-value store](../system-design/15-key-value-store.md), [Cache distribuído](../system-design/13-cache-distribuido.md).

## Referências

**Blogs**
- Equipe do Quicksilver, *Quicksilver v2: evolution of a globally distributed key-value store (Part 1)*, Cloudflare Blog, 10/07/2025 — https://blog.cloudflare.com/quicksilver-v2-evolution-of-a-globally-distributed-key-value-store-part-1/ — embasa: toda a descrição da v2 (réplica e proxy, cache persistente, MVCC, janela, descoberta) e os números de 3 bilhões de chaves por segundo, 20% e 1%, 10x, 99%, 11x, 500 MB, 50% teórico (fonte primária da empresa)
- Cloudflare, *Introducing Quicksilver: Configuration Distribution at Internet Scale*, 30/03/2020 — https://blog.cloudflare.com/introducing-quicksilver-configuration-distribution-at-internet-scale/ — embasa: v1 (substituição do Kyoto Tycoon, LMDB, replicação em árvore com número de sequência) e números de 2020 (fonte primária da empresa)

**Sites/guias de referência**
- RocksDB, *Column Families* (wiki) — https://github.com/facebook/rocksdb/wiki/Column-Families — embasa: o conceito de column family (log de escrita compartilhado, memtables e arquivos separados) usado para guardar o histórico MVCC ao lado dos dados correntes
