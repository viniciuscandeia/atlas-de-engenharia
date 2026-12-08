---
categoria: system-design
slug: encurtador-de-url
titulo: "Projete um encurtador de URL"
dificuldade: pleno
frequencia: alta
atlas: [planejamento-e-requisitos/17-estimativa, tempo-dinheiro-e-identificadores/11-identificadores-sequenciais, tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, banco-de-dados/18-sharding, resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting, ciclo-de-vida-dos-dados/06-expurgo-e-expiracao-em-escala]
---

# Projete um encurtador de URL

## Pergunta

Projete um serviço como o Bitly ou o TinyURL: o usuário informa uma URL longa e recebe um link curto (`https://enc.ly/aZ3k9Qx`); quem abre o link curto é redirecionado para a URL original. É a pergunta de system design mais clássica porque cabe em 45 minutos e expõe estimativa, geração de identificadores, cache, escolha de banco e analytics.

## Esclarecimentos

Perguntas que valem fazer antes de desenhar, e as respostas que vou assumir:

**Requisitos funcionais**
- Criar link curto a partir de uma URL longa (usuário anônimo ou autenticado).
- Redirecionar link curto para a URL longa.
- Alias customizado opcional (`enc.ly/black-friday`) e data de expiração opcional.
- Contagem de cliques por link (analytics básico: total e por dia).
- Remover ou desativar um link (abuso, pedido do dono).

**Requisitos não funcionais**
- Redirecionamento rápido: p99 abaixo de 50 ms no servidor (o usuário só percebe o salto).
- Disponibilidade alta no redirecionamento (99,99%): link quebrado é pior que criar link falhar.
- Código curto, de tamanho fixo e difícil de adivinhar em massa.
- Leitura muito maior que escrita (assumo 100:1).
- Consistência eventual aceitável para analytics; criação de link precisa ser durável e sem colisão.

**Fora de escopo**: edição da URL de destino, páginas de perfil/QR code, preview anti-phishing completo, multi-tenant com domínio próprio por cliente (cito como extensão).

## Estimativas

Premissas: 100 milhões de links novos por mês, 100 leituras por escrita, retenção de 5 anos.

- Segundos por mês: 30 × 86.400 = 2,59 milhões.
- **Escrita**: 100 M / 2,59 M ≈ **39 criações/s** na média. Pico de 5x: ~200/s.
- **Leitura**: 100 × 100 M = 10 bilhões de redirecionamentos/mês / 2,59 M ≈ **3.900 redirecionamentos/s** na média. Pico de 5x: ~20.000/s (um link viral concentra a maior parte).
- **Armazenamento**: 100 M × 12 meses × 5 anos = 6 bilhões de links. Cada linha: código (7 B) + URL média (~200 B) + metadados e índice (~300 B) ≈ 500 B. 6 × 10⁹ × 500 B = **3 TB**; com fator de replicação 3, **~9 TB**. Cabe em poucos nós de um banco chave-valor.
- **Espaço de códigos**: 62⁷ = 3,52 × 10¹² (62² = 3.844; 62³ = 238.328; … 62⁷ ≈ 3,5 trilhões). Usaremos 6 × 10⁹, ou seja, 0,17% do espaço: sobra por décadas. Com 6 caracteres seriam 5,7 × 10¹⁰, ainda suficiente, mas com folga menor; fico com 7.
- **Cache**: regra 80/20: 20% dos links geram 80% do tráfego. Conjunto quente de ~100 M links × 500 B = **50 GB**, que cabe na memória de um cluster pequeno de cache. Taxa de acerto alvo: acima de 90%, o que derruba o banco para ~400 leituras/s na média.
- **Banda**: resposta de redirecionamento tem ~500 B (cabeçalhos). 3.900/s × 500 B ≈ 2 MB/s (16 Mbps); pico 20.000/s ≈ 10 MB/s. Escrita: 39/s × 500 B ≈ 20 KB/s. Rede não é o gargalo.
- **Analytics**: 3.900 eventos/s × ~100 B = ~390 KB/s, ~34 GB/dia de eventos brutos, antes de agregar.

## API

```http
POST /api/v1/urls
Idempotency-Key: 7c1e...        # repetir o POST devolve o mesmo link
{ "long_url": "https://exemplo.com/artigo?id=42",
  "custom_alias": "black-friday",     // opcional
  "expires_at": "2027-01-31T23:59:59Z" } // opcional
→ 201 { "code": "aZ3k9Qx", "short_url": "https://enc.ly/aZ3k9Qx", "expires_at": null }
→ 409 se custom_alias já existe · 422 se a URL for inválida/bloqueada · 429 se estourar o limite

GET /{code}
→ 302 Location: https://exemplo.com/artigo?id=42
→ 404 código inexistente · 410 expirado ou removido

DELETE /api/v1/urls/{code}          → 204 (dono ou administração)
GET    /api/v1/urls/{code}/stats?from=&to=   → { "total": 1280, "por_dia": [...] }
```

Validação na criação: esquema `http`/`https`, tamanho máximo (2 KB), host não pode ser o próprio domínio do encurtador (evita laço de redirecionamento) e consulta a uma lista de reputação (phishing/malware).

## Modelo de dados

Acesso é sempre por chave exata (`code`), sem junções e sem varredura: o desenho natural é um **banco chave-valor/colunar distribuído** (DynamoDB, Cassandra ou equivalente), com `code` como chave de partição.

```
urls      (code PK, long_url, owner_id, created_at, expires_at, status)   -- status: ativo | removido | bloqueado
usuarios  (owner_id PK, email, plano, limite_diario)                      -- pode ficar em banco relacional à parte
cliques_por_dia (code, dia, total)                                        -- agregado, no armazenamento de analytics
eventos_clique  (code, ts, pais, user_agent_hash, referer)                -- bruto, no log/armazém de analytics
```

Índice secundário `owner_id → codes` só para "meus links"; ele não está no caminho quente.

## Solução recomendada

**Decisão**: gerar o código com **contador distribuído por faixas** (cada servidor reserva um bloco de IDs), **embaralhar o ID com uma permutação bijetora** e **codificar em base62 com 7 caracteres**; guardar em chave-valor particionado por `code`; atender leituras por **cache-aside em Redis** (cache em memória) à frente do banco; devolver **302**; registrar cliques de forma **assíncrona** por uma fila de eventos.

```mermaid
flowchart LR
    U[Cliente / navegador] --> CDN[CDN / borda<br/>TLS e proteção contra bots]
    CDN --> LB[Balanceador]
    LB --> APP[Serviço de redirecionamento<br/>stateless]
    LB --> CRE[Serviço de criação<br/>stateless]
    APP -->|1. busca| CACHE[(Cache Redis<br/>code → long_url)]
    CACHE -. miss .-> DB[(Banco chave-valor<br/>particionado por code)]
    APP -->|2. evento de clique| Q[[Fila / log de eventos Kafka]]
    Q --> AGG[Consumidor de agregação]
    AGG --> OLAP[(Armazenamento de analytics<br/>ClickHouse ou similar)]
    CRE -->|reserva faixa de IDs| ALOC[(Alocador de faixas<br/>incremento condicional)]
    CRE -->|grava com condição: code não existe| DB
    CRE --> RL[Limitador de taxa + checagem de reputação]
    EXP[Job de expiração] --> DB
```

**Fluxo de criação**
1. O limitador de taxa (token bucket por IP e por usuário) e a validação da URL rodam primeiro.
2. Se há `custom_alias`, grava com escrita condicional (`attribute_not_exists(code)`); conflito devolve 409.
3. Sem alias: o servidor pega o próximo ID do seu **bloco local** (ex.: 1.000.000 de IDs reservados do alocador por incremento atômico). Sem chamada de rede por link; o alocador é consultado ~uma vez a cada 1 M de criações.
4. `code = base62(permuta(id))`, 7 caracteres, com *padding*. A permutação é uma cifra de bloco de 42 bits com *cycle-walking* para ficar dentro de 62⁷ (ou, na versão mínima, multiplicação modular por um número coprimo com 62⁷). Como é bijetora, **não há colisão por construção**.
5. Grava `(code, long_url, ...)` no banco com escrita condicional por segurança, e responde 201.

**Fluxo de redirecionamento (caminho quente)**
1. `GET /aZ3k9Qx` → serviço consulta Redis.
2. Hit (≥ 90%): responde 302 com `Location`. Miss: lê o banco por chave, preenche o cache com TTL (24 h, ou até `expires_at` se menor) e responde.
3. Código inexistente: responde 404 e guarda esse resultado negativo no cache por ~60 s (cache negativo), para scrapers não martelarem o banco.
4. Em paralelo, e sem bloquear a resposta, publica o evento de clique na fila. Se a fila falhar, o redirecionamento continua e se perde, no pior caso, uma fração do analytics.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as Redirecionamento
    participant R as Redis
    participant D as Banco
    participant K as Fila
    C->>A: GET /aZ3k9Qx
    A->>R: GET code
    alt hit
        R-->>A: long_url
    else miss
        A->>D: get(code)
        D-->>A: long_url, expires_at
        A->>R: SET code (TTL)
    end
    A-)K: evento de clique (assíncrono)
    A-->>C: 302 Location: long_url
```

## Aprofundamentos

**1. Geração do código (o ponto que mais se cava).** As opções e por que escolhi a faixa de IDs com permutação:
- *Hash da URL truncado (MD5/CRC32 + 7 caracteres)*: sem coordenação, mas colide (com 6 × 10⁹ códigos ocupados em 3,5 × 10¹², cerca de 0,17% das inserções do fim da vida batem num código já usado) e exige leitura-antes-de-escrever, com *rehash* no conflito. Um filtro de Bloom ajuda, mas é complexidade a mais.
- *Contador global simples*: sem colisão, mas é ponto único de falha e de contenção, e os códigos saem sequenciais (`aaaaaab`, `aaaaaac`), fáceis de enumerar.
- *Faixas por servidor*: elimina a contenção (o alocador é tocado raramente) e o único custo é "queimar" IDs na queda de um servidor (perder até 1 M de 3,5 trilhões é irrelevante). A permutação resolve a enumeração. É o mais simples que atende todos os requisitos.

**2. Caminho de leitura.** Camadas: CDN/borda (por padrão só TLS e proteção contra bots, sem cachear o 302; ver trade-offs e follow-ups) → cache em processo (LRU pequeno para links virais) → Redis → banco. Cuidados: *cache stampede* num link viral que expira (coalescer requisições para a mesma chave, ou *jitter* no TTL); *hot key* (réplica de leitura do Redis ou cache local de 1–5 s para as chaves mais quentes); cache negativo. O banco particionado por `code` espalha bem porque o código embaralhado é uniforme; use hash consistente para adicionar nós sem remapear tudo.

**3. Analytics sem prejudicar o redirecionamento.** O clique vira evento em fila (Kafka como log) e um consumidor agrega em janelas (por exemplo a cada 10 s) para `cliques_por_dia`. Contagem exata não é requisito: processar "pelo menos uma vez" e deduplicar por ID de evento no agregador basta. Para privacidade, guarde hash do IP, não o IP cru.

**4. Expiração, remoção e abuso.** Leitura sempre confere `expires_at`/`status` (expirado → 410), então a correção não depende do job. O job de expiração só reclama espaço, varrendo em lotes (ou usando TTL nativo do banco) e invalidando o cache. Contra abuso: limite por IP/usuário na criação, checagem de reputação da URL destino, e fluxo de denúncia que muda `status` para `bloqueado` e invalida o cache.

## Trade-offs e gargalos

- **301 vs 302.** 301 deixa o navegador cachear o redirecionamento: menos carga, mas os cliques seguintes não chegam ao serviço (analytics subcontado) e mudar ou remover o destino não alcança quem já cacheou. Escolhi **302** porque contagem de cliques, expiração e remoção são requisitos. Se analytics não importasse, 301 reduziria a carga drasticamente. Meio-termo: 302 com `Cache-Control: private, max-age=60`.
- **SQL vs chave-valor.** Um PostgreSQL/MySQL com réplicas de leitura e cache à frente aguenta 3 TB e 39 escritas/s sem problema, e é o ponto de partida mais barato de operar. Escolhi chave-valor porque o acesso é só por chave, o volume cresce sem teto e a disponibilidade multirregião é mais simples; o preço é perder consultas ad hoc (resolvidas pelo armazém de analytics).
- **Gerador alternativo: KGS.** Um Key Generation Service que pré-gera códigos aleatórios e os marca como usados evita códigos previsíveis sem criptografia, mas adiciona um componente com estado e risco de entregar o mesmo código duas vezes numa troca de líder. A cifra de bloco entrega o mesmo efeito sem estado extra.
- **Deduplicar URLs iguais?** Não: usuários diferentes querem estatísticas e donos diferentes. Deduplicar economizaria pouco armazenamento e acoplaria contas.
- **Consistência.** Criação exige escrita durável antes de responder; leitura aceita cache defasado por até o TTL. Uma remoção urgente (abuso) invalida o cache explicitamente em vez de esperar o TTL.
- **Multirregião.** Replicar o banco e manter Redis por região reduz a latência; conflito é inexistente porque cada código nasce uma vez (faixas de IDs disjuntas por região).
- **Gargalos reais**: link viral (hot key), picos de scrapers sobre códigos inexistentes e a fila de eventos sob rajada. Todos têm mitigação local sem redesenho.

## Erros comuns

- Começar pelo banco ou por tecnologia, sem estimar. Sem a conta (3.900 leituras/s, 3 TB) não dá para justificar nada.
- Hash truncado sem tratar colisão, ou tratar colisão com leitura antes de cada escrita sem dizer o custo.
- Contador sequencial exposto sem mencionar enumeração de links.
- Usar 301 sem perceber que quebra analytics (ou usar 302 sem saber por quê).
- Escrever o clique de forma síncrona no caminho do redirecionamento.
- Esquecer expiração, remoção e abuso (phishing é o principal problema real do produto).
- Sharding por data ou por usuário, que concentra tráfego, em vez de por `code`.
- Propor cache sem política de invalidação para links removidos.

## Follow-ups do entrevistador

- **Como suportar alias customizado sem colidir com códigos gerados?** → Reserve um formato: alias só com letras minúsculas e hífen e comprimento diferente de 7, ou mantenha os códigos gerados num alfabeto disjunto; de qualquer forma a escrita condicional garante unicidade.
- **E se o banco do alocador cair?** → Os servidores seguem criando links até acabar o bloco local (dias, nas estimativas), então a criação sobrevive a uma queda curta. Leituras nem dependem dele.
- **Como contar cliques únicos?** → HyperLogLog por link e janela (aproximação com ~1% de erro e poucos KB) em vez de conjuntos exatos.
- **Como lidar com um link com 100.000 req/s?** → Cache em processo com TTL curto na frente do Redis e CDN com 302 cacheável por poucos segundos para aquele link específico, aceitando analytics aproximado.
- **Como você migraria de 7 para 8 caracteres?** → Basta aumentar o espaço da permutação; códigos antigos continuam válidos porque o tamanho é parte do valor armazenado, e o roteador não assume tamanho fixo.
- **Como impedir que o encurtador seja usado para phishing?** → Reputação da URL na criação, rastreio de denúncias, página intersticial para links novos ou suspeitos e limite agressivo para contas anônimas.

## Ligações com o Atlas

- [Estimativa](../../assuntos/planejamento-e-requisitos/17-estimativa.md): como chegar a ordens de grandeza (QPS, armazenamento) e defender as premissas.
- [Identificadores sequenciais](../../assuntos/tempo-dinheiro-e-identificadores/11-identificadores-sequenciais.md): por que contadores são simples, mas expõem ordem e viram gargalo.
- [Identificadores expostos e legíveis](../../assuntos/tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis.md): tamanho, alfabeto e enumeração em códigos que o usuário vê.
- [Fundamentos e camadas de cache](../../assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md): cache-aside, TTL e camadas entre cliente e banco.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): link viral expirando e cache negativo.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): escolha de chave de partição e distribuição uniforme.
- [Algoritmos de rate limiting](../../assuntos/resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting.md): token bucket na criação de links.
- [Expurgo e expiração em escala](../../assuntos/ciclo-de-vida-dos-dados/06-expurgo-e-expiracao-em-escala.md): remoção de links expirados em lote sem derrubar o banco.

## Referências

**Livros**
- Alex Xu, *System Design Interview*, cap. "Design a URL Shortener" — https://bytebytego.com/courses/system-design-interview/design-a-url-shortener — embasa: estimativa base (100 M/dia), 301 vs 302, hash com colisão vs base62 de ID único.

**Blogs**
- Techinterview.org, "System Design: URL Shortener (TinyURL/Bitly)" — https://www.techinterview.org/post/3233474158/system-design-url-shortener-tinyurl-bitly-base62-encoding-key-generation-analytics-redirection-caching-database/ — embasa: comparação de geradores de chave (hash, contador, KGS), cache-aside com TTL, analytics via Kafka.
- Ajit Singh, "TinyURL System Design" — https://singhajit.com/tinyurl-system-design/ — embasa: camadas de cache, filtro de Bloom, cache negativo, analytics assíncrono, limitação de taxa e abuso na criação.

**Sites/guias de referência**
- Donne Martin, *System Design Primer*, solução "Design Pastebin.com (or Bit.ly)" — https://github.com/donnemartin/system-design-primer/blob/master/solutions/system_design/pastebin/README.md — embasa: estimativas por mês, base62 de 7 caracteres (62⁷ ≈ 3,5 trilhões), expiração por varredura, escala iterativa.
