---
categoria: system-design
slug: web-crawler
titulo: "Projete um web crawler"
dificuldade: senior
frequencia: alta
atlas: [infraestrutura-e-runtime/19-dns, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas]
---

# Projete um web crawler

## Pergunta

Projete um sistema que, a partir de URLs-semente, percorre a web seguindo links, baixa as páginas e as armazena para alimentar um buscador, um índice ou um corpus de treinamento. A pergunta parece "BFS na web", mas o que se avalia é como você equilibra **velocidade** (bilhões de páginas) com **educação** (não derrubar servidores alheios, obedecer ao `robots.txt`), e como evita trabalho repetido (URLs e conteúdos duplicados) e armadilhas (espaços de URLs infinitos).

## Esclarecimentos

**Requisitos funcionais**
- Receber sementes e um orçamento por tentativa de crawl; descobrir novas URLs a partir dos links das páginas.
- Baixar HTML (somente HTML/texto; imagens, vídeo e PDFs grandes ficam de fora), armazenar o conteúdo bruto e o texto extraído.
- Recrawl periódico: páginas que mudam com frequência são revisitadas mais cedo.
- Respeitar `robots.txt`, `Crawl-delay` e bloqueios por domínio (lista de exclusão).

**Requisitos não funcionais**
- **Escala**: ~5 bilhões de páginas por ciclo completo de 30 dias.
- **Educação (*politeness*)**: no máximo ~1 requisição por segundo por host, e nunca duas simultâneas ao mesmo host.
- **Robustez**: o crawler encontra HTML quebrado, servidores lentos, redirecionamentos em laço, páginas gigantes e armadilhas; nada disso pode travar o pipeline.
- **Tolerância a falhas**: perder um nó reprocessa no máximo alguns minutos de trabalho; nenhuma URL é perdida.
- **Extensível**: novos formatos e estágios (renderização de JavaScript, detecção de spam) entram sem reescrever o núcleo.

**Fora de escopo**: indexação e ranking (só entrego o corpus), renderização completa de JavaScript (cito como extensão), *deep/dark web*, conteúdo atrás de login.

## Estimativas

Premissas: 5 bilhões de páginas por ciclo de 30 dias, 500 KB de HTML em média (inclui cabeçalhos e variações; é o valor usado pelo guia System Design Primer), 50 links extraídos por página, 20% das URLs descobertas são novas.

- Segundos em 30 dias: 30 × 86.400 = 2,59 milhões.
- **Taxa de download**: 5 × 10⁹ / 2,59 × 10⁶ ≈ **1.930 páginas/s**, arredondo para **2.000/s**. Pico de 2x: 4.000/s.
- **Banda de entrada**: 2.000 × 500 KB = 1 GB/s = **8 Gbps**.
- **Armazenamento**: 5 × 10⁹ × 500 KB = **2,5 PB** bruto por ciclo. Com compressão de texto (premissa: 5:1 para HTML) ≈ **500 TB**; guardando o ciclo atual e o anterior, **~1 PB**. O texto extraído (premissa: 10% do tamanho) soma ~50 TB.
- **Links**: 2.000 × 50 = **100.000 verificações de URL já vista por segundo**. Descobertas novas: 20% × 100.000 = 20.000 URLs/s entrando na fronteira (taxa de entrada da fronteira maior que a de saída é normal: a maior parte será descartada ou adiada por prioridade).
- **Conjunto de URLs vistas**: 5 × 10⁹ × 8 B (fingerprint de 64 bits) = **40 GB**; o crawler Mercator guardava 1 bilhão de URLs em pouco mais de 5 GB com estrutura compacta, o que leva a ~25 GB para 5 bilhões. Cabe em memória de poucos nós, particionado.
- **Fetchers**: concorrência = taxa × latência = 2.000/s × ~1 s (DNS, TLS, download) = **2.000 conexões simultâneas**. CPU de parse: 2.000 × ~5 ms = ~10 núcleos. Com NIC de 10 Gbps usada a 30%: 8 / 3 = 3 máquinas só pela banda. Com folga para falha e *burst*: **~32 nós de fetch** (~63 páginas/s e ~250 Mbps por nó).
- **Politeness**: com 1 req/s por host, 2.000 páginas/s exigem **no mínimo 2.000 hosts ativos em paralelo**. Há centenas de milhões de hosts, então a conta fecha. Mas um host com 1 milhão de páginas leva 1 M / 86.400 = ~11,6 dias de fetch contínuo; um host com 100 milhões nunca termina em 30 dias, e por isso cada host tem **orçamento por ciclo**.
- **DNS**: até 2.000 resoluções/s sem cache; com cache por host e TTL, bem menos. O Mercator mediu 70% do tempo de cada thread em DNS com o resolvedor do sistema e 14% com um resolvedor próprio assíncrono.

## API

Não há API pública de alto volume; as interfaces relevantes são internas.

```http
# Operação
POST /api/v1/crawls                         { "sementes": ["https://exemplo.com/"], "orcamento_paginas": 1000000, "profundidade_max": 15 }
GET  /api/v1/crawls/{id}/estatisticas       → paginas_baixadas, fila, erros_por_tipo, latencia_p95
POST /api/v1/hosts/{host}/bloquear          # abuso, pedido do dono, lista de exclusão

# Fetcher ↔ Fronteira (RPC interno, em lote)
Fronteira.Proximas(shard, max=200)          → [{ url, host, ip_cache, tentativa }]   # só devolve hosts liberados pela politeness
Fronteira.Confirmar(url, resultado)         # resultado: ok | redirecionada | erro_temporario | erro_permanente | proibida_robots, com tempo de download

# Pipeline (mensagens, nunca o corpo na fila)
fetch-concluido   { url_fp, snapshot_id, blob_ref, status_http, etag, last_modified }
urls-descobertas  { host, [url_normalizada] }          # particionado por hash(host)
```

Só IDs e referências trafegam em fila; o corpo da página fica no armazenamento de objetos.

## Modelo de dados

```
url_estado    (url_fp PK, url, host_id, profundidade, prioridade,
               ultimo_fetch, proximo_fetch, status, etag, last_modified,
               hash_conteudo, falhas)                       -- chave-valor/LSM, particionado por hash(host_id)
host_estado   (host_id PK, ips[], robots_hash, robots_buscado_em, crawl_delay_s,
               proximo_permitido, orcamento_restante, falhas_consecutivas)
conteudo      (hash_conteudo PK, url_fp_canonica, blob_ref)  -- para content-seen
blobs         objeto:  raw/{snapshot_id}/{url_fp}  e  texto/{snapshot_id}/{url_fp}
```

Particiono `url_estado` e `host_estado` pela **mesma chave, `hash(host)`**. É a decisão central do desenho: tudo que decide a politeness de um host (URLs pendentes, último acesso, robots, IP, cache de DNS) mora no mesmo lugar.

## Solução recomendada

**Decisão**: pipeline em estágios desacoplados por filas, com uma **fronteira de URLs (URL frontier) no estilo Mercator particionada por host**: *front queues* por prioridade e *back queues* uma por host, com um relógio "próximo acesso permitido". Cada nó de fetch é dono de um conjunto de shards (por *consistent hashing* de host), de modo que **a politeness é local, sem lock global**. Teste de URL já vista por **fingerprint exato** em conjunto particionado por host; teste de conteúdo repetido por hash do texto; armazenamento bruto em objeto.

```mermaid
flowchart LR
    SEED[Sementes e<br/>recrawl agendado] --> FRONT
    subgraph SHARD[Shard de fronteira, um por faixa de hosts]
        FRONT[Front queues<br/>por prioridade] --> BACK[Back queues<br/>uma por host<br/>heap de proximo_permitido]
    end
    BACK --> FET[Fetchers assíncronos<br/>robots, DNS, TLS, download]
    FET --> RC[(Cache de robots.txt<br/>e DNS, por host)]
    FET --> BLOB[(Armazenamento de objetos<br/>HTML bruto comprimido)]
    FET -->|fetch-concluido| Q1[[Fila de parse]]
    Q1 --> PAR[Parser e extrator<br/>texto, links]
    PAR --> CS{Conteúdo<br/>já visto?<br/>hash do texto}
    CS -->|novo| TXT[(Texto extraído)]
    PAR -->|urls normalizadas| Q2[[Fila de URLs<br/>particionada por hash do host]]
    Q2 --> SEEN{URL já vista?<br/>fingerprint}
    SEEN -->|nova| FRONT
    FET -->|erro temporário| RETRY[Retentativa com backoff<br/>depois fila de mortos]
    RETRY --> BACK
```

**Fluxo principal**
1. **Semente e priorização.** Sementes entram nas *front queues*; a prioridade combina importância do site, frequência histórica de mudança e profundidade (mais fundo, menos prioridade).
2. **Seleção respeitando politeness.** O shard mantém, para cada host ativo, uma *back queue* e um heap ordenado por `proximo_permitido`. O fetcher pede um lote; só saem URLs de hosts cujo horário já passou. Após cada download, `proximo_permitido = agora + max(1 s, 10 × tempo_de_download, crawl_delay)`. O Mercator usava esperas proporcionais ao tempo de download (um múltiplo de 10x na configuração deles), o que reduz a pressão em servidores lentos automaticamente.
3. **Fetch.** Antes da primeira URL de um host (e a cada 24 h), baixa `/robots.txt`: sucesso → aplica regras; 4xx → tudo permitido; 5xx ou erro de rede → **trate como proibido** (RFC 9309), reavaliando depois. DNS resolvido pelo cache do nó, que reaproveita conexões persistentes ao host. Usa `If-None-Match`/`If-Modified-Since` no recrawl.
4. **Armazenar e publicar.** Grava o HTML comprimido no objeto e publica `fetch-concluido` com a referência (nunca o corpo).
5. **Parse.** Extrai texto e links; normaliza URLs (esquema/host em minúsculas, remove fragmento e porta padrão, ordena parâmetros, remove IDs de sessão conhecidos, resolve relativos).
6. **Conteúdo repetido.** Hash do texto normalizado; se já existe em `conteudo`, registra a URL como duplicata e não segue os links (evita refazer o grafo duplicado).
7. **URLs já vistas.** Links são enviados por fila particionada por `hash(host)`; o shard dono consulta o conjunto de fingerprints: já visto, ignora; novo, grava e insere na fronteira.
8. **Retentativa.** Erro temporário volta à *back queue* com backoff exponencial e jitter; após 5 tentativas, o host sofre penalidade (backoff longo) e a URL vai para uma fila de mortos para análise.

## Aprofundamentos

**1. URL frontier e politeness (o coração da pergunta).** Uma única fila FIFO global falha: os links relativos de uma página apontam para o mesmo host, então a fila fica cheia de URLs do mesmo servidor e vários threads o martelam ao mesmo tempo. O Mercator chamou isso de garantia de politeness fraca e, depois de reclamações de administradores, passou a uma fronteira em duas partes: *front-end* com filas por prioridade e *back-end* com filas FIFO de um único host cada, mais uma tabela host → fila e um heap de horários de próximo acesso; ele usava cerca de 3 vezes mais *back queues* que threads de download para manter todos ocupados. O desenho aqui é o mesmo, com uma diferença deliberada: o guia do Hello Interview usa um limitador global por domínio em Redis compartilhado e fila com visibilidade (SQS); eu prefiro **particionar por host** para que a verificação seja local (sem ida à rede por URL) e porque o estado de um host (robots, IP, DNS, conexão) fica junto. O custo é rebalancear quando nós entram ou saem (consistent hashing; ver Atlas) e tolerar um shard quente com um host gigante.

**2. Deduplicação em duas camadas.** *URL-seen*: fingerprint de 64 bits num conjunto exato; 5 bilhões × 8 B ≈ 40 GB, particionado por host, cabe em RAM. Um filtro de Bloom usa menos memória (com 1% de falso positivo, ~9,6 bits por elemento ≈ 6 GB para 5 bilhões), mas cada falso positivo **descarta uma URL nova para sempre**; para um crawler que tenta cobertura, prefiro o conjunto exato e uso o Bloom só como pré-filtro local. *Content-seen*: hash do texto normalizado; o guia do Hello Interview considera o Bloom aqui um exagero e basta uma coluna com índice no banco de metadados. Para quase-duplicatas (mesma página com ruído), usa-se assinatura (ex.: SimHash ou shingles com Jaccard, como o System Design Primer sugere comparar assinaturas por Jaccard ou cosseno) numa passada em lote, não no caminho quente.

**3. Armadilhas (*crawler traps*) e hosts hostis.** Calendários infinitos, filtros combinatórios e URLs que ecoam o caminho (`/a/b/a/b/a/b`) geram infinitas URLs "novas". Defesas em camadas: limite de profundidade (15 a 20 saltos, como no guia do Hello Interview), orçamento de páginas por host por ciclo, limite de tamanho de URL (ex.: 2 KB) e de parâmetros, detecção de segmentos repetidos no caminho, queda de prioridade conforme a profundidade e conteúdo repetido (aprofundamento 2). Limites de resposta: abortar download acima de um teto (ex.: 5 MB para HTML) com `Content-Length`/leitura em fluxo, e *timeout* total por página.

**4. DNS, conexões e o robots.txt.** DNS é gargalo conhecido: cache por host com respeito a TTL e resolvedor assíncrono próprio (a experiência do Mercator, de 70% para 14% do tempo de thread, motiva isso). Políticas de limite devem valer também **por IP** (muitos hosts compartilham um servidor). Sobre o `robots.txt` (RFC 9309): não é controle de acesso, é pedido a crawlers; o arquivo pode ser cacheado, mas não se deve confiar em cópia com mais de 24 h, salvo se inalcançável; respostas 4xx liberam tudo, 5xx ou falha de rede significam proibido; o parser deve aceitar pelo menos 500 KiB; a regra mais específica (caminho mais longo) vence.

## Trade-offs e gargalos

- **Fila gerenciada com visibilidade (SQS) vs. fronteira própria.** A fila com timeout de visibilidade e fila de mortos entrega retentativa pronta e é ótima para o estágio de parse. Para a fronteira, ela não expressa "o host X só pode ser tocado daqui a 3 s" sem artifícios, por isso a fronteira é própria e a fila entra nos estágios seguintes.
- **Conjunto exato vs. Bloom** (aprofundamento 2): troco memória por zero perda de cobertura.
- **Largura (BFS) vs. prioridade.** Com prioridade, páginas importantes chegam cedo, mas há risco de inanição de hosts pequenos: envelhecimento da prioridade com o tempo na fila resolve.
- **Frescor vs. custo.** Recrawl uniforme desperdiça banda; recrawl adaptativo (intervalo cresce se o hash não mudou, diminui se mudou) e requisições condicionais cortam banda e armazenamento.
- **Estágios acoplados vs. separados.** Separar fetch e parse isola falhas (um parser que trava não paralisa download) e escala cada um à parte, ao custo de gravar o HTML bruto no objeto no meio do caminho (1 GB/s de escrita).
- **Renderização de JavaScript** multiplica o custo por página (navegador *headless*): tratar como faixa separada e opcional, só para hosts que provadamente dependem dela.
- **Gargalos reais**: DNS, host com milhões de URLs (limite de orçamento), rebalanceamento de shards, fila de parse sob rajada (back-pressure para a fronteira), disco do conjunto de fingerprints.

## Erros comuns

- Propor "fila global + N workers" sem politeness: derruba servidores pequenos e leva bloqueio de IP.
- Ignorar `robots.txt`, ou tratá-lo como controle de segurança.
- Não estimar: sem a conta de 2.000 páginas/s e 8 Gbps não se justifica o número de nós.
- Marcar "visitada" a URL **antes** do download: se o worker cai, a URL se perde. Marque no resultado confirmado, ou use lease.
- Não normalizar URLs (`/a`, `/a/`, `/a?utm_source=x`, `/A` como páginas distintas) e dedupar só pela string crua.
- Sem proteção contra armadilhas, profundidade ou tamanho máximo de resposta.
- Colocar o corpo da página na mensagem da fila.
- Esquecer o recrawl: tratar o crawl como execução única.

## Follow-ups do entrevistador

- **Como garantir que não sobrecarrega um site?** → Back queue por host com `proximo_permitido`, espera de pelo menos 1 s e de 10x o tempo de download, `Crawl-delay` respeitado, limite por IP, e redução automática diante de 429/503.
- **Como lidar com um nó de fetch que cai?** → Os shards dele passam a outro nó (consistent hashing); a fronteira é persistente (log + checkpoint), então URLs em voo voltam depois de um lease expirado. Pode haver refetch de poucas páginas, o que é aceitável.
- **Como dar prioridade a páginas importantes?** → Front queues ponderadas; pontuação por importância do site, frequência de mudança e profundidade; envelhecimento para não deixar o resto morrer de fome.
- **Como detectar páginas atualizadas sem baixar tudo?** → `ETag`/`Last-Modified` com requisição condicional, `sitemap.xml` com `lastmod`, e histórico de mudança por URL para ajustar o intervalo.
- **E páginas com JavaScript pesado?** → Pool separado de navegadores *headless* acionado só quando o HTML bruto vem vazio; custo de 10 a 50 vezes o de um fetch simples (estimativa de ordem de grandeza).
- **Como crescer 10x?** → Mais shards de fronteira e fetchers (a partição por host escala horizontalmente), banda por região (crawlers perto dos servidores-alvo reduzem latência) e armazenamento em camadas. O limite prático passa a ser a banda de saída e a quantidade de hosts distintos disponíveis para manter a taxa dentro da politeness.
- **Como identificar o crawler com ética?** → `User-Agent` com nome e URL de contato, resposta a pedidos de opt-out, e política pública de frequência.

## Ligações com o Atlas

- [DNS](../../assuntos/infraestrutura-e-runtime/19-dns.md): TTL, cache de resolução e por que a resolução vira gargalo em escala.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): atribuir hosts a shards e mover o mínimo ao adicionar nós.
- [Algoritmos de rate limiting](../../assuntos/resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting.md): o limite por host é um limitador de taxa com espaçamento mínimo.
- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): fila de URLs particionada por host para manter o estado local.
- [Retentativas no consumidor e mensagens venenosas](../../assuntos/mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas.md): páginas que sempre falham no parser.
- [Dead-letter queue e reprocessamento](../../assuntos/mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento.md): destino das URLs que esgotam as tentativas.
- [Back-pressure e controle de fluxo](../../assuntos/mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo.md): frear a fronteira quando o parse não acompanha.
- [Prioridade, justiça e isolamento de cargas](../../assuntos/mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas.md): front queues por prioridade sem inanição.

## Referências

**Artigos/papers**
- Marc Najork, "High-Performance Web Crawling" (Compaq SRC Research Report 173, 2001, descreve o Mercator) — https://www.cs.cornell.edu/courses/cs685/2002fa/mercator.pdf — embasa: fronteira com front queues de prioridade e back queues por host com heap de horário, espera proporcional ao tempo de download, fingerprints de 8 bytes (1 bilhão de URLs em pouco mais de 5 GB), teste de conteúdo já visto, resolvedor DNS próprio (70% para 14% do tempo), ~50 milhões de documentos por dia no experimento.

**Sites/guias de referência**
- IETF, RFC 9309 "Robots Exclusion Protocol" — https://www.rfc-editor.org/rfc/rfc9309 — embasa: robots.txt não é autorização, tratamento de 4xx (permitido) e 5xx (proibido), cache de até 24 h, limite mínimo de 500 KiB, regra do caminho mais específico.
- Hello Interview, "Design a Web Crawler" — https://www.hellointerview.com/learn/system-design/problem-breakdowns/web-crawler — embasa: pipeline em estágios, IDs em fila, retentativa com visibilidade e fila de mortos (5 tentativas), limite global de ~1 req/s por domínio como alternativa à partição por host, limite de profundidade de 15–20, dedupe de URL e de conteúdo, DNS como gargalo.
- Donne Martin, *System Design Primer*, solução "Design a web crawler" — https://github.com/donnemartin/system-design-primer/blob/master/solutions/system_design/web_crawler/README.md — embasa: estimativas (500 KB por página), `links_to_crawl` e `crawled_links`, queda de prioridade para conteúdo semelhante, recrawl por timestamp, assinaturas com Jaccard/cosseno.
