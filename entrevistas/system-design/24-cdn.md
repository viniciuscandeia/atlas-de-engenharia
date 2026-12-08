---
categoria: system-design
slug: cdn
titulo: "Projete uma rede de distribuição de conteúdo (CDN)"
dificuldade: senior
frequencia: alta
atlas: [escalabilidade-e-performance/22-cdn, escalabilidade-e-performance/21-cache-http, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/20-tls-e-gestao-de-certificados]
---

# Projete uma rede de distribuição de conteúdo (CDN)

## Pergunta

Projete uma CDN: uma rede de servidores espalhados pelo mundo que guarda cópias do conteúdo de milhares de clientes (sites, imagens, vídeo, APIs) e responde a partir do ponto mais próximo do usuário, protegendo a origem. O entrevistador quer ver se você sabe como o usuário chega ao ponto certo (roteamento), como as camadas de cache se organizam, como o conteúdo é invalidado e como a origem é protegida de tempestades de requisições.

## Esclarecimentos

**Requisitos funcionais**
- Servir GET/HEAD por HTTP(S) a partir de pontos de presença (PoPs) próximos ao usuário, respeitando `Cache-Control`, `ETag` e requisições condicionais.
- Em caso de *miss*, buscar na origem do cliente (servidor próprio ou armazenamento de objetos), guardar e servir.
- Cada cliente configura domínio, origem, regras de cache e cabeçalhos por caminho.
- Invalidação: por TTL, por URL, por prefixo e por etiqueta (*surrogate key*).
- TLS no edge com certificados automáticos, HTTP/2 e HTTP/3.
- Proteção básica contra DDoS e bots, e URLs assinadas para conteúdo restrito.
- Métricas e logs por cliente (taxa de acerto, banda, erros).

**Requisitos não funcionais**
- Latência até o primeiro byte em acerto (*hit*) de p99 abaixo de 50 ms dentro da região do usuário.
- Disponibilidade do plano de dados de 99,95% ou mais; falha de um PoP não pode derrubar o serviço.
- **O cache é efêmero e a origem é a fonte da verdade**: perder um PoP inteiro não perde dado.
- Consistência eventual entre PoPs; alterações de configuração e purgas propagadas em segundos.
- Taxa de acerto alta é o objetivo de custo: cada ponto percentual de *miss* vira tráfego de saída e carga na origem.

**Fora de escopo**: execução de código no edge (funções do cliente), DRM e servidores de chave, vídeo ao vivo interativo (WebRTC), cobrança. Cito vídeo sob demanda como caso de uso para o aprofundamento.

## Estimativas

Premissas (uma CDN média-grande, valores de projeto): pico de **5 Tbps** de saída, resposta média de 500 KB (mistura de vídeo em segmentos, imagens e estáticos), 100 PoPs, acerto no edge de 95% e acerto adicional de 80% das requisições que sobraram na camada regional.

- **Requisições**: 5 × 10¹² bit/s / 8 = 6,25 × 10¹¹ B/s; dividido por 5 × 10⁵ B ≈ **1,25 milhão req/s** no pico. Média por PoP: 1,25 M / 100 = **12.500 req/s**, mas PoPs em grandes metrópoles recebem várias vezes isso.
- **Servidores**: uma máquina com NIC de 100 Gbps entrega de forma realista ~40 Gbps úteis (uso de 40%) na hora do pico. 5 Tbps / 40 Gbps = **125 máquinas** no mínimo. Com folga para falhas, desequilíbrio entre PoPs e manutenção (fator ~2): **~250 máquinas**, ou ~2 a 3 por PoP médio e dezenas nos PoPs grandes.
- **Tráfego de preenchimento (*miss*)**: 5% de 1,25 M = **62.500 req/s** (~31 GB/s ≈ **250 Gbps**) saem do edge para cima. A camada regional absorve 80% disso e a origem recebe os 20% restantes: 12.500 req/s ≈ **50 Gbps**, 100x menos que os 5 Tbps servidos. Sem a camada regional (cada PoP indo direto na origem), a origem veria 250 Gbps e, pior, N PoPs pedindo o mesmo objeto ao mesmo tempo.
- **Armazenamento**: catálogo total de dezenas de PB, mas o conjunto quente por região é pequeno (a distribuição de popularidade é de cauda longa: poucos objetos concentram a maior parte das requisições). Assumo **~30 TB quentes por região**. Uma máquina com 8 TB de NVMe e 256 GB de RAM guarda objetos pequenos e quentes na RAM e o resto em SSD; com o conteúdo distribuído entre as máquinas de um PoP por hash consistente (cada objeto em uma máquina, não replicado em todas), 4 máquinas guardam ~32 TB por PoP. A RAM total do PoP absorve o topo da curva.
- **Purga**: 100 purgas/s no pico (deploys de clientes), cada uma fan-out para 100 PoPs = 10.000 mensagens/s no plano de controle; SLO de **99% dos PoPs em menos de 5 s**.
- **Tabela de configuração**: 50 mil domínios de clientes × ~2 KB = **100 MB**, replicado em cada PoP; cabe em memória.
- **DNS/anycast**: tráfego de DNS é mínimo (consultas pequenas); a decisão de roteamento é de rede e não de banda.

## API

Dois planos de interface: o **comportamento HTTP visto pelo usuário** e a **API do cliente da CDN** (plano de controle).

**Plano de dados (usuário final)**

```http
GET https://cdn.cliente.com/img/produto-42.webp
Accept-Encoding: br, gzip
→ 200
   Cache-Control: public, max-age=31536000, immutable       (cabeçalho vindo da origem)
   Age: 183                                                 (segundos desde que o objeto entrou no cache)
   X-Cache: HIT, camada=edge                                (HIT-edge | HIT-regional | MISS)
   ETag: "a1b2c3"
   Vary: Accept-Encoding

GET com If-None-Match: "a1b2c3"  → 304 Not Modified          (revalidação barata, sem corpo)
Range: bytes=0-1048575            → 206 Partial Content      (vídeo e arquivos grandes)
```

**Plano de controle (cliente da CDN)**

```http
PUT  /v1/distribuicoes/{id}   { "dominios": ["cdn.cliente.com"], "origem": {"host":"origem.cliente.com","tls":true},
                                "regras": [ {"caminho":"/img/*","ttl_s":31536000,"chave_cache":{"query":"ignorar","vary":["Accept-Encoding"]}},
                                            {"caminho":"/api/*","ttl_s":0} ],
                                "escudo": "regional" }
POST /v1/distribuicoes/{id}/purgas   { "tipo":"url|prefixo|etiqueta|tudo", "alvos":["/img/produto-42.webp"], "suave": true }
→ 202 { "id_purga": "p_9f2", "estado": "aceita" }
GET  /v1/purgas/{id_purga}    → { "estado":"propagando", "pops_concluidos": 87, "pops_total": 100 }
GET  /v1/distribuicoes/{id}/metricas?de=&ate=   → taxa de acerto, banda, erros por código
```

A resposta `202` da purga indica que a CDN **recebeu** o pedido, não que o conteúdo já saiu de todos os PoPs; o estado de propagação é consultável. As APIs de purga têm limite de taxa por conta, para que um cliente não gere uma tempestade de purgas.

## Modelo de dados

O plano de dados guarda **objetos em cache** e uma **cópia da configuração**; o plano de controle guarda configuração, purgas e certificados.

```
-- plano de controle (banco relacional pequeno, forte dentro da região)
distribuicoes (id PK, cliente_id, dominios[], origem, regras_json, versao)
certificados  (dominio PK, cadeia, chave_ref, expira_em, estado)
purgas        (id PK, distribuicao_id, tipo, alvos[], criada_em, estado)          -- idempotente por id

-- plano de dados (por máquina de edge: índice em memória + corpo em RAM/SSD)
indice_cache  (chave_hash PK -> arquivo/offset, tamanho, etag, expira_em, tempo_stale, etiquetas[], ultimo_acesso)
indice_etiq   (etiqueta -> conjunto de chave_hash)                                -- para purga por etiqueta
```

**Chave de cache**: hash de (esquema + host + caminho normalizado + consulta normalizada e ordenada, sem parâmetros de rastreio configurados + fatias de `Vary`, como `Accept-Encoding`). Duas variantes de compressão **não** podem compartilhar a mesma chave; chave sem variável necessária serve conteúdo errado, e chave com variáveis demais fragmenta o cache e derruba a taxa de acerto.

## Solução recomendada

**Decisão**: roteamento por **anycast** (cada PoP anuncia os mesmos endereços via BGP e a rede leva o usuário ao PoP mais próximo), com **três camadas de cache**: **edge** (máquinas em cada PoP, divididas por hash consistente dentro do PoP, RAM mais SSD) → **escudo regional** (poucas máquinas por região que fundem *misses* de vários PoPs, com coalescência de requisições) → **origem** do cliente. A consistência é tratada por **URLs versionadas (imutáveis)** como regra principal, **purga por etiqueta/URL com propagação por log de eventos** como exceção e **stale-while-revalidate e stale-if-error** para proteger a origem. Plano de controle separado, que nunca fica no caminho de uma requisição.

```mermaid
flowchart LR
    U[Usuário] -->|anycast BGP: mesmo IP em todos os PoPs| POP
    subgraph POP["PoP (cidade)"]
        direction TB
        LB[Balanceador do PoP<br/>distribui por hash da chave de cache]
        E1[Edge A<br/>RAM + SSD]
        E2[Edge B<br/>RAM + SSD]
        E3[Edge C<br/>RAM + SSD]
        LB --> E1
        LB --> E2
        LB --> E3
    end
    E1 -. miss .-> SH[Escudo regional<br/>coalescência, SSD grande]
    E2 -. miss .-> SH
    E3 -. miss .-> SH
    SH -. miss, 1 busca por objeto .-> ORI[(Origem do cliente<br/>servidor ou armazenamento de objetos)]
    CP[Plano de controle<br/>configuração, certificados, purgas] -->|instantâneo de configuração| POP
    CP --> LOG[[Log de eventos<br/>fan-out de purgas por PoP]]
    LOG -->|purga| E1
    LOG -->|purga| E2
    LOG -->|purga| SH
    E1 -. logs e métricas .-> TEL[(Pipeline de analytics)]
```

**Fluxo de uma requisição**
1. O usuário resolve `cdn.cliente.com` e conecta a um IP anycast; a rede o leva ao PoP mais próximo e saudável. Se o PoP falhar, o PoP deixa de anunciar o prefixo e a rede reencaminha para o próximo (sem esperar expirar TTL de DNS).
2. O balanceador do PoP escolhe a máquina de edge por **hash consistente da chave de cache**: o mesmo objeto sempre cai na mesma máquina, então o PoP guarda **uma** cópia do conteúdo em vez de N.
3. Edge consulta RAM, depois SSD. **Hit fresco**: responde. **Hit vencido com validador**: revalida com `If-None-Match` (ou serve vencido e revalida em segundo plano, ver aprofundamento 3).
4. **Miss**: pergunta ao escudo regional. Se o objeto estiver lá, devolve e o edge guarda. Senão, o escudo faz **uma única** busca à origem, mesmo que cem PoPs peçam ao mesmo tempo (coalescência), guarda e responde a todos.
5. A resposta é transmitida ao primeiro cliente enquanto o cache é preenchido em paralelo (sem esperar o corpo inteiro).

```mermaid
sequenceDiagram
    participant U as Usuário
    participant E as Edge (PoP)
    participant S as Escudo regional
    participant O as Origem
    U->>E: GET /video/seg-0042.ts
    alt hit no edge
        E-->>U: 200 (X-Cache: HIT-edge)
    else miss
        E->>S: GET (chave de cache)
        alt hit no escudo
            S-->>E: 200
        else miss no escudo
            Note over S: pedidos simultâneos para a mesma chave esperam a mesma busca
            S->>O: GET (uma vez só)
            O-->>S: 200 + Cache-Control
            S-->>E: 200 (guarda)
        end
        E-->>U: 200 (guarda, X-Cache: MISS)
    end
```

## Aprofundamentos

**1. Roteamento: como o usuário chega ao PoP certo.** Duas técnicas dominantes: **DNS geográfico** (o servidor DNS responde com o IP do PoP escolhido pela localização do resolvedor ou da sub-rede do cliente) e **anycast** (o mesmo IP é anunciado de vários locais e o BGP escolhe o mais próximo na topologia de rede). Escolho anycast como base porque o redirecionamento acontece na camada de rede: uma falha tira o anúncio e o tráfego se desloca em segundos, sem depender de TTL em resolvedores de terceiros, e a carga de um ataque volumétrico se espalha por muitos PoPs. Custos honestos: "mais próximo na topologia de rede" nem sempre é "mais próximo geograficamente ou menor latência"; mudanças de rota podem enviar pacotes de uma conexão TCP longa a outro PoP (mitigação: ECMP consistente dentro do PoP, conexões curtas e HTTP/3 que migra melhor); e a retirada lenta de um prefixo é um modo de falha real. Por isso, na prática, grandes redes combinam anycast com DNS e TTL curto (30 a 300 s) para direcionamento fino e failover. Entre PoPs do mesmo cliente, o painel de controle pode retirar capacidade de um PoP com tráfego saturado sem esperar falha.

**2. Hierarquia de cache e proteção da origem.** O escudo regional existe por três razões: (a) **dobrar o acerto**: o objeto que um PoP nunca viu pode estar no escudo, vindo do pedido de outro PoP; (b) **coalescência**: N PoPs com *miss* simultâneo viram 1 busca; (c) **previsibilidade**: a origem enxerga poucos clientes (os escudos), de IPs conhecidos, e pode liberar só esses. Dentro do PoP, o hash consistente (com nós virtuais) evita duplicar o conteúdo e, quando uma máquina entra ou sai, só uma fração das chaves muda de dono. Para objeto muito popular (vídeo viral, lançamento), uma única máquina viraria ponto quente: nesse caso, replique o *hot object* em mais máquinas do PoP (detecção por contagem de acessos na janela) e pré-aqueça o escudo. Política de despejo: LRU com admissão seletiva (não guardar objeto "de uma vez só" no SSD, o que desgasta o disco e polui o cache) e tamanho máximo por objeto na RAM; segmentos grandes de vídeo vão para SSD.

**3. Invalidação e consistência.** Hierarquia de estratégias, da melhor para a pior:
- **URL imutável com versão ou hash de conteúdo** (`app.9f3a1c.js`) e `Cache-Control: public, max-age=31536000, immutable`: nunca precisa purgar, o deploy publica novo nome. É a regra para estáticos e para segmentos de vídeo.
- **TTL curto + `stale-while-revalidate` + `stale-if-error`** para conteúdo mutável tolerante a defasagem (listas, JSON público): serve o vencido enquanto atualiza em segundo plano, e continua servindo o último bom durante uma queda de origem, limitado por um teto de defasagem.
- **Purga por etiqueta** (*surrogate key*): a origem marca respostas com etiquetas (`catalogo-v7`, `produto-42`) e uma única purga limpa um grupo. **Purga suave** marca o objeto como vencido e revalida na próxima requisição (se não mudou, volta `304` e o corpo não é transferido); **purga forte** remove. Propagação: a API grava a purga (idempotente por id), publica no log de eventos, consumidores regionais repassam aos PoPs e agentes de edge aplicam em lote. Resposta `202` ao cliente, estado consultável, SLO de poucos segundos para 99% dos PoPs. Purgar "tudo" é permitido, mas seguido de pico na origem: o escudo e a coalescência são o que impedem o colapso. A purga é **eventualmente** consistente: para remoção urgente por razão legal, combine com bloqueio por regra de configuração (também propagada), que é mais rápida que expulsar objeto por objeto.

**4. Vídeo sob demanda e preenchimento antecipado.** Vídeo é a maior parte da banda: ele é entregue em segmentos pequenos (HLS ou DASH) com manifestos. Segmentos são imutáveis e cacheáveis por muito tempo; o manifesto é curto e muda. Para conteúdo de popularidade previsível (um episódio novo), vale **empurrar** (*prefill*) para os PoPs fora do horário de pico em vez de esperar o primeiro *miss* de cada um; a Netflix descreve esse modelo no seu Open Connect, em que aparelhos dentro dos provedores de internet são preenchidos com conteúdo escolhido por localização, com atualizações noturnas. Para cauda longa, *pull* (preencher no primeiro pedido) basta. Regra: **push para o topo previsível da curva de popularidade, pull para o resto**.

## Trade-offs e gargalos

- **Pull vs. push**: pull é simples e se adapta sozinho, mas o primeiro usuário de cada PoP paga o *miss*; push elimina esse custo para conteúdo previsível e exige previsão de popularidade e capacidade de preenchimento. Escolhi pull como padrão e push só para o topo da popularidade.
- **Mais PoPs pequenos vs. menos PoPs grandes.** Muitos PoPs encurtam o caminho, mas cada um tem cache menor e taxa de acerto menor (a cauda longa se fragmenta); poucos PoPs grandes têm acerto melhor e caminho mais longo. O escudo regional compensa os PoPs pequenos. Número de PoPs sozinho é uma métrica fraca; capacidade e taxa de acerto por PoP importam mais.
- **Anycast vs. DNS geográfico**: anycast tem failover rápido e espalha ataques, mas dá menos controle fino e tem o problema da rota instável para conexões longas; DNS dá controle mas depende de resolvedores e de TTL. Decisão: anycast como base, DNS como complemento.
- **Taxa de acerto vs. frescor**: TTLs longos elevam o acerto e reduzem custo, mas aumentam a janela de conteúdo defasado. A saída é versionar URLs (TTL longo sem defasagem) e reservar purga para o que não dá para versionar.
- **Chave de cache**: incluir mais atributos fragmenta; incluir menos serve conteúdo errado. Cabeçalho `Authorization` ou cookie de sessão **nunca** entram no cache compartilhado sem estarem na chave, sob pena de vazar resposta de um usuário para outro.
- **Consistência da purga**: eventual por desenho; garantir "removido em todos os PoPs agora" custaria latência e disponibilidade (cache é AP: serve o que tem quando não consegue confirmar).
- **Gargalos reais**: objeto quente numa máquina só, tempestade de purgas, *miss* simultâneo após purgar tudo, saturação de NIC em PoP pequeno durante evento, certificados expirando em milhares de domínios (automatizar emissão e renovação).

## Erros comuns

- Responder "é um conjunto de caches geográficos" sem explicar roteamento, hierarquia nem invalidação.
- Ir da origem direto a cada PoP, sem camada regional ou coalescência, e deixar a origem sofrer a cada purga ou lançamento.
- Dizer "invalida tudo" como solução de frescor, sem URLs versionadas, etiquetas ou propagação.
- Chave de cache ingênua: ignorar `Vary` ou ordem dos parâmetros, ou incluir cookies e derrubar o acerto.
- Cachear resposta personalizada (com `Authorization` ou `Set-Cookie`) no cache compartilhado.
- Confundir 301/302 com cache de objeto, ou ignorar `s-maxage` (que vale só para caches compartilhados) e `private`.
- Não estimar: sem a conta de banda, requisições e taxa de acerto, o número de máquinas e a carga na origem ficam sem justificativa.
- Tratar a CDN como ponto único de falha sem plano de multi-CDN ou de saída para a origem.
- Esquecer TLS (certificados por domínio, renovação automática, retomada de sessão) como custo de CPU relevante no edge.

## Follow-ups do entrevistador

- **Como lidar com um objeto que viraliza de repente?** → Coalescência no escudo (1 busca à origem), replicação do objeto quente em várias máquinas do PoP por detecção de contagem e pré-aquecimento do escudo; a origem nunca vê a explosão.
- **Como você garante que uma purga chegou a todos os PoPs?** → Purga idempotente por id, fan-out por log de eventos com confirmação por PoP, estado consultável (`pops_concluidos/pops_total`), repetição para PoPs atrasados e `Age`/`X-Cache` para verificar na prática; para urgência, regra de bloqueio na configuração.
- **E conteúdo privado (assinantes, links temporários)?** → URL assinada com expiração, validada no edge antes de consultar o cache; a assinatura não entra na chave de cache (senão cada usuário gera um objeto próprio), mas a validade entra na decisão.
- **Como a CDN acelera conteúdo dinâmico (API) que não é cacheável?** → Terminação de conexão perto do usuário (TLS e TCP/QUIC curtos), conexões persistentes e otimizadas até a origem, roteamento por caminhos de rede com melhor latência; cache só quando a rota permite TTL curto.
- **Como medir se está funcionando?** → Taxa de acerto no edge e no escudo (por cliente e por tipo de conteúdo), p50/p99 de TTFB por região, taxa de 5xx da origem, banda de saída da origem, e atraso de propagação das purgas.
- **Como lidar com falha da origem?** → `stale-if-error` serve o último bom por um teto de tempo, o escudo derruba a taxa de tentativas com disjuntor e retentativa com *backoff*, e a CDN sinaliza o estado ao cliente.
- **Como atender muitos domínios com TLS?** → Emissão automática de certificado por domínio (ACME), renovação antes do vencimento, SNI para vários certificados no mesmo IP, e retomada de sessão para reduzir o custo do aperto de mão.

## Ligações com o Atlas

- [CDN](../../assuntos/escalabilidade-e-performance/22-cdn.md): papel da CDN, o que cachear e o que não cachear.
- [Cache HTTP](../../assuntos/escalabilidade-e-performance/21-cache-http.md): `Cache-Control`, `ETag`, `Vary` e revalidação condicional.
- [Invalidação e consistência de cache](../../assuntos/escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache.md): TTL, purga e versionamento de chave.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): coalescência de requisições e proteção da origem.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): dividir objetos entre as máquinas de um PoP.
- [Políticas de evição e dimensionamento de cache](../../assuntos/escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache.md): LRU, admissão e tamanho do conjunto quente.
- [Entrada de tráfego e borda](../../assuntos/infraestrutura-e-runtime/22-entrada-de-trafego-e-borda.md): DNS, balanceamento e anycast na entrada.
- [TLS e gestão de certificados](../../assuntos/infraestrutura-e-runtime/20-tls-e-gestao-de-certificados.md): emissão e renovação automática de certificados no edge.

## Referências

**Artigos/papers**
- IETF, RFC 9111, "HTTP Caching" — https://www.rfc-editor.org/rfc/rfc9111 — embasa: chave de cache (método + URI + campos de `Vary`), vida útil de frescor (`s-maxage` só para caches compartilhados, `max-age`, `Expires`), `no-store`, `private`, regras para servir resposta vencida e validação com `ETag`/`If-None-Match` e `304`.

**Blogs**
- Fastly, "What Is CDN Architecture?" — https://www.fastly.com/learning/what-is-cdn-architecture — embasa: PoPs e a discussão de número vs. capacidade, escudo de origem (edge para escudo para origem, colapsando requisições duplicadas), purga por URL ou grupo, TTL por tipo de conteúdo, chave de cache e taxa de acerto como métrica.
- Cloudflare, "CDN reference architecture" — https://developers.cloudflare.com/reference-architecture/architectures/cdn/ — embasa: anycast com BGP escolhendo o centro de dados mais próximo, contraste com roteamento por DNS e seu failover lento, cache em camadas (miss sobe a hierarquia antes da origem) para elevar acerto e reduzir carga.
- Cloudflare, "Purge cache" — https://developers.cloudflare.com/cache/how-to/purge-cache/ — embasa: opções de purga (URL, etiqueta, prefixo, host, tudo), diferença entre purgar e invalidar (marcar como vencido e revalidar), resposta de sucesso não significando remoção concluída, limites de taxa por conta.
- Spawn08, "Content Delivery Network" (system design interview) — https://spawn08.github.io/system-design-interview/software_system_design/content_delivery_network — embasa: hierarquia L1 edge, escudo L2 com coalescência, chave de cache normalizada, estratégias de invalidação (versionamento, etiqueta, purga suave, SWR) e fan-out de purga por log de eventos. Os números de capacidade desse guia são ilustrativos e não foram reutilizados; as estimativas acima são premissas de projeto próprias.

**Sites/guias de referência**
- Netflix, Open Connect — https://openconnect.netflix.com/en/ — embasa: aparelhos de cache dentro dos provedores de internet, preenchimento antecipado com conteúdo escolhido por localização e atualizações noturnas, direcionamento por BGP e reencaminhamento em caso de falha.
