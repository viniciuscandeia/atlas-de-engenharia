---
categoria: system-design
slug: feed-de-noticias
titulo: "Projete um feed de notícias (timeline de rede social)"
dificuldade: senior
frequencia: alta
atlas: [escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, apis-e-contratos/09-paginacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, banco-de-dados/18-sharding]
---

# Projete um feed de notícias (timeline de rede social)

## Pergunta

Projete a página inicial de uma rede social como Facebook, Instagram ou X: o usuário publica posts (texto, imagem, vídeo), segue outras contas e, ao abrir o aplicativo, vê um feed com os posts mais recentes de quem segue. O desafio central é o desbalanceamento: a maioria das contas tem poucos seguidores, algumas têm dezenas de milhões, e quem lê abre o feed muitas vezes mais do que quem escreve.

## Esclarecimentos

**Requisitos funcionais**
- Publicar post (texto + referências a mídia já enviada).
- Seguir e deixar de seguir contas (relação direcional, como no Instagram; amizade é o caso particular simétrico).
- Ver o feed da home: posts de quem sigo, **ordem cronológica inversa**, paginado com rolagem infinita.
- Notificar seguidores de novo post é opcional e fica de fora do núcleo (extensão).

**Requisitos não funcionais**
- Leitura rápida: p99 abaixo de 500 ms para carregar a primeira página do feed.
- Alta disponibilidade, com consistência eventual: um post novo pode demorar até ~1 minuto para aparecer no feed dos seguidores.
- Escala grande e desigual: usuários com milhões de seguidores não podem degradar o sistema.
- Posts já publicados são raramente editados; remoção precisa valer rápido, mas não instantaneamente.

**Fora de escopo**: ranking por relevância (descrito como extensão), anúncios, *stories*, busca, upload e transcodificação de mídia, moderação de conteúdo. Mídia é servida por CDN a partir de armazenamento de objetos, fora do caminho do feed.

## Estimativas

Premissas: 300 milhões de usuários ativos por dia (DAU), cada um abre o feed 10 vezes ao dia, 10% publicam 1 post por dia, 200 seguidores em média (a média é puxada pela cauda longa; a mediana é bem menor), pico de 5x a média.

- **Leitura do feed**: 300 M × 10 = 3 × 10⁹ aberturas/dia. 3 × 10⁹ / 86.400 ≈ **35 mil/s** na média; pico de 5x ≈ **175 mil/s**.
- **Escrita (posts)**: 300 M × 10% × 1 = 30 M posts/dia. 30 M / 86.400 ≈ **350/s** na média; pico ≈ **1.750/s**.
- Razão leitura/escrita: 175 mil / 1.750 = 100:1. O desenho deve otimizar a leitura.
- **Fan-out por escrita** (empurrar o post para o feed de cada seguidor): 350/s × 200 seguidores = **70 mil inserções/s** na média; pico ≈ **350 mil/s**. Cada post de conta comum custa 200 inserções; o custo é proporcional aos seguidores.
- **O caso extremo**: uma conta com 50 M de seguidores publica uma vez. Fan-out completo = 50 M inserções. Com uma capacidade de escrita dedicada de 100 mil inserções/s: 50 M / 100 mil = **500 s ≈ 8 minutos** só para esse post, competindo com todo o resto. É o argumento numérico para o modelo híbrido.
- **Cache de feeds pré-computados**: guardar só IDs de post, as 200 entradas mais recentes por usuário. Bruto: 8 B × 200 = 1,6 KB. O custo real de uma estrutura ordenada em memória é maior; assumo 32 B por entrada. Para 300 M de usuários ativos: 300 M × 200 × 32 B = **1,9 TB**; com uma réplica, ~3,8 TB, ou ~60 nós de 64 GB. Usuários inativos não têm entrada (reconstroem ao voltar).
- **Armazenamento de posts**: 30 M/dia × 365 × 5 anos = 5,5 × 10¹⁰ posts. Com ~1 KB de texto e metadados cada (mídia à parte, em armazenamento de objetos): **55 TB**; com fator de replicação 3, **~165 TB**.
- **Hidratação** (trocar IDs por posts completos): cada página tem 20 itens. 175 mil/s × 20 = **3,5 milhões de buscas de post/s** no pico. Com 95% de acerto no cache de posts, o banco recebe ~175 mil/s. Esse número justifica o cache de posts e a atenção a chaves quentes.
- **Banda de saída**: página de 20 itens × ~1 KB de texto/metadados ≈ 20 KB. 175 mil/s × 20 KB = 3,5 GB/s ≈ 28 Gbps no pico, só de JSON; as mídias saem pela CDN, não por aqui.

## API

```http
POST /v1/posts
Idempotency-Key: 9f2c...
{ "texto": "Olá, mundo", "midia": ["media_8812"] }
→ 201 { "post_id": "1860394021883904", "criado_em": "2026-12-07T12:00:00Z" }

GET /v1/feed?limite=20&cursor=1860394021883904
→ 200 { "itens": [ { "post_id": "...", "autor": {...}, "texto": "...", "midia": [...], "contagens": {...} } ],
        "proximo_cursor": "1860391100002345" }
        (itens com post_id menor que o cursor; sem cursor, os mais recentes)

POST   /v1/usuarios/{id}/seguir      → 204
DELETE /v1/usuarios/{id}/seguir      → 204
DELETE /v1/posts/{post_id}           → 204
```

**Paginação por cursor, não por deslocamento.** O cursor é o ID do último item visto (IDs ordenáveis por tempo). Com `offset`, novos posts empurram a lista e o usuário vê itens repetidos ao rolar; com cursor, "os 20 posts anteriores a este ID" é estável. Também é barato: uma consulta por faixa em estrutura ordenada.

## Modelo de dados

```
posts      (post_id PK [Snowflake: ordenável por tempo], autor_id, texto, midia_refs, criado_em, status)
             índice: (autor_id, post_id DESC)         -- linha do tempo do próprio autor
seguidores (seguido_id, seguidor_id)    PK composta, partição por seguido_id   -- quem me segue (fan-out)
seguindo   (seguidor_id, seguido_id)    PK composta, partição por seguidor_id  -- quem eu sigo (leitura de celebridades)
usuarios   (usuario_id PK, nome, avatar, seguidores_total, eh_celebridade)
feed_cache (usuario_id → conjunto ordenado de post_id, pontuação = post_id)    -- em memória, 200 entradas
contagens  (post_id → curtidas, respostas)                                     -- contadores, cache próprio
```

- `post_id` do tipo Snowflake (64 bits: tempo + máquina + sequência) dá ordem cronológica **sem coordenação** e serve de pontuação e de cursor.
- Acesso aos posts é por chave exata; o volume (55 TB, crescendo) e a disponibilidade favorecem um **banco chave-valor/colunar particionado por `post_id`** (DynamoDB, Cassandra ou equivalente). A relação de seguidores é um grafo simples, bem servido por duas tabelas espelhadas.
- A coluna `status` permite remover post sem apagar fisicamente de imediato (ver Aprofundamentos).

## Solução recomendada

**Decisão**: **fan-out híbrido**. Contas comuns usam **fan-out na escrita** (o post é enfileirado e *workers* inserem o ID no feed pré-computado de cada seguidor ativo); contas acima de um limiar de seguidores (**celebridades**, ~100 mil, configurável) **não** disparam fan-out: seus posts são buscados **na leitura** e mesclados ao feed pré-computado. O feed guarda **só IDs** em estrutura ordenada em memória (200 entradas por usuário); a **hidratação** busca post, autor e contadores em caches. Paginação por cursor com IDs ordenáveis.

```mermaid
flowchart LR
    U[Cliente] --> CDN[CDN<br/>mídia]
    U --> LB[Balanceador]
    LB --> PS[Serviço de posts<br/>stateless]
    LB --> FS[Serviço de feed<br/>stateless]
    PS -->|1. grava| PDB[(Banco de posts<br/>chave-valor, por post_id)]
    PS -->|2. evento post criado| Q[[Fila / log de eventos]]
    Q --> FW[Workers de fan-out]
    FW -->|seguidores ativos| SG[(Grafo de seguidores<br/>seguidores / seguindo)]
    FW -->|3. ZADD post_id| FC[(Cache de feeds<br/>conjunto ordenado por usuário)]
    FS -->|a. IDs do feed| FC
    FS -->|b. posts recentes das celebridades que sigo| PDB
    FS -->|c. hidrata| PC[(Cache de posts, autores e contadores)]
    PC -. miss .-> PDB
```

**Fluxo de publicação**
1. O serviço de posts valida (tamanho, mídia existente), aplica limite de taxa por usuário contra spam, gera o `post_id` Snowflake e grava no banco de posts com `Idempotency-Key`.
2. Publica o evento `post_criado(post_id, autor_id)` numa fila ou log, particionado por `autor_id` (a resposta 201 não espera o fan-out).
3. Se o autor é celebridade (`seguidores_total` acima do limiar), **para aqui**: o post só existe na linha do tempo do autor.
4. Senão, os workers leem os seguidores do autor em páginas, filtram os inativos (sem entrada de feed) e quem silenciou ou bloqueou o autor, e executam `ZADD feed:{seguidor} post_id post_id` seguido de `ZREMRANGEBYRANK` para manter 200 entradas.

**Fluxo de leitura**
1. `GET /v1/feed?cursor=...` chega a um serviço de feed *stateless*.
2. Lê os IDs do feed pré-computado do usuário: os 20 itens com `post_id` menor que o cursor.
3. Consulta a lista de celebridades que o usuário segue (poucas, e em cache) e busca os posts recentes de cada uma na linha do tempo do autor, também em cache.
4. Mescla as duas listas por `post_id` decrescente, pega os 20 primeiros e **hidrata** em lote (multi-get): post, dados do autor e contadores. Posts removidos ou de autores bloqueados são descartados aqui.
5. Se o usuário não tem feed pré-computado (inativo, ou primeira abertura), o serviço o **reconstrói por leitura**: busca os posts recentes de quem ele segue, mescla e grava o resultado no cache para as próximas aberturas.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant F as Serviço de feed
    participant FC as Cache de feeds
    participant P as Cache/banco de posts
    C->>F: GET /v1/feed?cursor=X
    F->>FC: ZREVRANGEBYSCORE feed:u (X, -inf) LIMIT 20
    FC-->>F: IDs pré-computados
    F->>P: posts recentes das celebridades seguidas
    P-->>F: IDs de celebridades
    F->>F: mescla por post_id decrescente, corta em 20
    F->>P: multi-get dos 20 posts, autores, contadores
    P-->>F: objetos hidratados
    F-->>C: itens + proximo_cursor
```

## Aprofundamentos

**1. Fan-out na escrita vs na leitura (o ponto que sempre se cava).**
- *Na escrita (push)*: leitura barata (uma consulta por estrutura ordenada), mas a escrita custa proporcionalmente aos seguidores e desperdiça trabalho com quem nunca volta. Contas enormes causam o "problema da chave quente" e atrasam todo o resto.
- *Na leitura (pull)*: sem desperdício e sem chave quente, mas cada abertura do feed consulta N contas seguidas, e a latência cresce com N.
- *Híbrido (escolhido)*: push onde o custo é pequeno e a leitura importa; pull só para as poucas contas em que o push seria proibitivo. O limiar é uma decisão operacional (custo de escrita contra complexidade e latência de leitura), por isso é configurável e pode ser calibrado com métricas. Quem segue poucas celebridades paga pouco no merge; quem segue muitas pode ter o merge limitado às N mais ativas.

**2. Fila e *workers* no fan-out.** Disparar inserções direto do serviço de posts falha por limite de conexões e por carga desigual. Com uma fila, o fan-out é elástico: escala-se o número de workers, aplica-se *back-pressure*, e a falha de um worker apenas reprocessa o lote (a inserção é idempotente: `ZADD` do mesmo ID duas vezes não duplica). Particionar o log por `autor_id` mantém a ordem entre posts do mesmo autor. Posts de contas com muitos seguidores (um pouco abaixo do limiar) devem ser fatiados em lotes de seguidores, para não monopolizar um worker.

**3. Cache em camadas e chaves quentes.** Camadas úteis: feed (IDs), conteúdo (posts, com um nível quente para virais), grafo social, ações do usuário (curtiu/não curtiu) e contadores. Um post viral é lido milhões de vezes; um cache fragmentado por `post_id` concentra tudo num nó. Mitigações: **cache redundante** (cada instância de cache pode servir qualquer post; o tráfego se espalha sem coordenação, ao custo de mais *misses* iniciais), cache local com TTL curto na frente do distribuído e coalescência de requisições para a mesma chave (evita *stampede* quando o item expira). Contadores (curtidas) toleram defasagem de segundos e devem ser tratados como valores aproximados.

**4. Remoção, deixar de seguir e privacidade.** Apagar o ID de milhões de feeds seria a operação mais cara do sistema; em vez disso, a hidratação **filtra na leitura**: post com `status` removido, autor bloqueado ou conta que o usuário deixou de seguir não aparece. Entradas obsoletas saem sozinhas com o recorte de 200 itens. Isso troca um custo de escrita enorme por uma checagem barata de leitura, e dá efeito rápido para remoções urgentes (por exemplo, violação de política).

## Trade-offs e gargalos

- **Cronológico vs ranqueado.** A ordem cronológica é simples, explicável e barata: IDs ordenados e nada mais. O feed ranqueado (relevância prevista) adiciona uma etapa: o serviço de feed busca mais candidatos do que mostrará (por exemplo, 500), um serviço de ranking os pontua e a página é cortada depois. O fan-out continua sendo a geração de candidatos. Escolhi o cronológico por clareza; o ranqueado é extensão sobre a mesma estrutura.
- **Quanto pré-computar.** 200 IDs cobrem a maior parte das sessões; quem rola além disso cai no caminho de leitura (pull por autor). Mais itens custam memória (cada item a mais, em 300 M de usuários, são ~10 GB); menos itens aumentam leituras mais caras.
- **Consistência.** O feed é eventualmente consistente: o post do autor aparece de imediato para ele mesmo (leia da linha do tempo própria, garantia de "ler o que acabei de escrever") e em segundos ou até ~1 minuto para os seguidores. Remoções são aplicadas na leitura para não esperar propagação.
- **Armazenamento de feeds em memória custa caro.** Só ficam em cache usuários ativos; entradas de inativos expiram e são reconstruídas sob demanda, com custo de uma primeira abertura mais lenta.
- **Alternativa: apenas pull.** Para escala pequena (centenas de milhares de usuários) um banco relacional com índice `(autor_id, criado_em)` e junção com `seguindo` basta e é muito mais simples. O híbrido só compensa quando a leitura domina e a cauda de seguidores é pesada.
- **Gargalos reais**: celebridade publicando (resolvida pelo limiar), post viral (chave quente), reconstrução de feeds quando o cache é perdido (todos voltam ao pull de uma vez; use limite de concorrência e reconstrução gradual) e hidratação de 3,5 milhões de itens por segundo.

## Erros comuns

- Escolher só push (ou só pull) sem discutir a cauda de seguidores, e sem a conta do caso de 50 M de seguidores.
- Guardar o post inteiro em cada feed, em vez de IDs: multiplica o armazenamento pelo número de seguidores e exige atualizar milhões de cópias numa edição ou remoção.
- Paginar com `OFFSET`, que repete ou pula itens quando o feed muda.
- Esquecer usuários inativos: gastar escrita e memória com quem não volta há meses.
- Fan-out síncrono dentro da requisição de publicar, com latência proporcional aos seguidores.
- Ignorar remoção, bloqueio e privacidade (como o post removido some de milhões de feeds?).
- Propor cache sem política de chave quente para posts virais.
- Misturar ranking com a discussão de fan-out sem separar as duas etapas.

## Follow-ups do entrevistador

- **Como definir quem é celebridade?** → Por número de seguidores (limiar configurável, ~100 mil como ponto de partida) e, de forma mais fina, pelo custo real de fan-out medido (inserções por post). A classificação pode mudar no tempo; ao cruzar o limiar, o autor passa a ser lido por pull sem apagar o que já foi empurrado.
- **O que acontece quando alguém deixa de seguir?** → A hidratação filtra pelo estado atual da relação de seguir; as entradas antigas saem pelo recorte de tamanho. Não há varredura de feeds.
- **Como fazer o feed ranqueado?** → Mantém a geração de candidatos (feed pré-computado + celebridades), adiciona um serviço de ranking que pontua ~500 candidatos com características do usuário e do post, e só então corta a página. Cuidado com a paginação: o cursor precisa de uma noção estável de "já mostrei" (por exemplo, conjunto de IDs vistos na sessão).
- **E se o cache de feeds for perdido?** → Reconstrução sob demanda por pull, com limite de concorrência e *cache warming* gradual para os usuários mais ativos; a fonte da verdade são posts e grafo de seguidores.
- **Como garantir que o autor veja o próprio post imediatamente?** → Leia a linha do tempo do autor (ou injete o post recém-criado) na resposta do feed dele, sem depender do fan-out.
- **Como lidar com um post com 10 milhões de curtidas por hora?** → Contadores num cache próprio com incremento em lote (agregue no servidor e grave a cada poucos segundos); a hidratação mostra o valor aproximado.
- **Como escalar o grafo de seguidores?** → Partição por `seguido_id` (para o fan-out) e por `seguidor_id` (para leitura de quem sigo), com as duas tabelas espelhadas; hash consistente para adicionar nós.
- **Como cobrir várias regiões?** → Feeds e caches por região, replicação assíncrona de posts; o usuário lê da região mais próxima e aceita atraso de replicação de segundos.

## Ligações com o Atlas

- [Padrões de leitura e escrita em cache](../../assuntos/escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache.md): cache-aside, escrita em lote e o feed pré-computado como visão materializada.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): dimensionar e operar o cache de feeds e de posts em cluster.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): post viral expirando e reconstrução em massa de feeds.
- [Paginação](../../assuntos/apis-e-contratos/09-paginacao.md): por que cursor vence deslocamento em listas que mudam.
- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): ordem por autor e escala dos workers de fan-out.
- [Identificadores ordenáveis por tempo](../../assuntos/tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo.md): Snowflake como pontuação, cursor e ordem.
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): feed atrasado, ler o que acabei de escrever e remoção na leitura.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): escolha de chave de partição para posts e relações de seguir.

## Referências

**Livros**
- Alex Xu, *System Design Interview*, cap. "Design a News Feed System" — https://bytebytego.com/courses/system-design-interview/design-a-news-feed-system — embasa: separação publicação/leitura, fan-out na escrita vs na leitura, abordagem híbrida para contas com muitos seguidores, só IDs no cache de feed, cinco camadas de cache, hidratação.

**Blogs**
- High Scalability, "How Twitter Uses Redis to Scale: 105TB RAM, 39MM QPS, 10,000+ Instances" — https://highscalability.com/how-twitter-uses-redis-to-scale-105tb-ram-39mm-qps-10000-ins/ — embasa: timeline como índice de IDs em Redis, fan-out de cada tweet para todas as timelines relevantes, chaves quentes e cache em camadas, dificuldade de limitar a latência de escrita (resumo de palestra do Twitter, fonte secundária).

**Sites/guias de referência**
- Hello Interview, "Design a News Feed (Facebook)" — https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-news-feed — embasa: feeds pré-computados com ~200 IDs, modelo de dados de seguir/post, paginação por cursor, tratamento de contas com muitos seguidores por merge na leitura, cache redundante para posts virais.
