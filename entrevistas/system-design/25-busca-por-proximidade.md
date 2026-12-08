---
categoria: system-design
slug: busca-por-proximidade
titulo: "Projete um serviço de busca por proximidade (Yelp, amigos próximos)"
dificuldade: senior
frequencia: alta
atlas: [planejamento-e-requisitos/17-estimativa, banco-de-dados/09-indices, banco-de-dados/18-sharding, banco-de-dados/17-replicacao-e-replicas-de-leitura, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache]
---

# Projete um serviço de busca por proximidade (Yelp, amigos próximos)

## Pergunta

Projete um serviço que, dada a posição do usuário (latitude e longitude) e um raio, devolve os lugares mais próximos: restaurantes num app como o Yelp, ou os amigos que estão perto de mim. A pergunta é sobre **indexação espacial**: como transformar "quem está dentro de 2 km?" numa consulta rápida quando há dezenas de milhões de pontos, sem comparar a posição do usuário com todos eles.

## Esclarecimentos

Assumo o caso principal (**lugares**, que quase não se movem) e trato **amigos próximos** (pontos que se movem o tempo todo) como variação no aprofundamento 4, porque muda o perfil de escrita.

**Requisitos funcionais**
- Buscar lugares por posição e raio (500 m, 1, 5 e 20 km), com filtro por categoria e nota mínima, ordenados por distância ou por relevância, paginados (top 20 por padrão).
- Cadastrar, atualizar e remover lugares (dono do negócio ou administração) e ver detalhes de um lugar.
- Avaliações e nota média (o cálculo da média está fora do caminho da busca).

**Requisitos não funcionais**
- Busca com p99 abaixo de 100 ms no servidor.
- Disponibilidade alta; **consistência eventual é aceitável**: um lugar novo aparecer na busca depois de alguns segundos ou minutos não é problema.
- Leitura muito maior que escrita (lugares mudam raramente).
- Distribuição geográfica muito desigual: o centro de uma grande metrópole tem centenas de vezes mais lugares que uma região rural.

**Fora de escopo**: navegação e rotas, mapa visual, recomendação personalizada, busca textual completa (cito como combinável), tempo real de "aberto agora" (extensão).

## Estimativas

Premissas: 50 milhões de lugares no mundo, 500 milhões de buscas por dia, 1% dos lugares alterados por mês.

- **Leitura**: 500 × 10⁶ / 86.400 ≈ **5.800 buscas/s** na média. Pico de 3x (almoço e jantar, em horários coincidentes dentro de cada fuso): **~17.000 buscas/s**; picos locais em grandes cidades concentram muito mais, mas por região.
- **Escrita**: 50 M × 1% = 500 mil alterações/mês ≈ 500.000 / 2,59 M s ≈ **0,2/s** em média (de pouco mais de 1/s em picos). Escrita é desprezível: o desenho é de leitura.
- **Armazenamento de dados de negócio**: 50 M × ~1 KB (nome, endereço, categoria, horários, nota média, contadores) = **50 GB**. Cabe em um único servidor de banco; réplicas existem para disponibilidade e vazão de leitura, não por volume.
- **Índice espacial**: por lugar, id (8 B) + coordenadas (2 × 8 B) + categoria e nota resumidas (8 B) ≈ 32 B; 50 M × 32 B = **1,6 GB**. Cabe na memória de uma máquina pequena. Mesmo com 3 réplicas por região, o total é inferior a 10 GB.
- **Candidatos por consulta**: densidade média mundial é baixa, mas no pior caso (centro urbano) uma célula de ~1 km² pode ter 1.000 a 5.000 lugares. Filtrar e ordenar alguns milhares de itens em memória leva poucos milissegundos, então o gargalo é limitar o número de candidatos, não ler o disco.
- **Cache**: resultados por (célula, categoria, raio) com TTL de 60 s. Em horários de pico, a mesma célula e o mesmo termo se repetem muito; assumo taxa de acerto de 50 a 70%, cortando a carga do índice pela metade.
- **Banda**: resposta de 20 lugares × ~500 B ≈ 10 KB. 17.000/s × 10 KB = **170 MB/s ≈ 1,4 Gbps** no pico, dividido entre as máquinas.

## API

```http
GET /v1/lugares/busca?lat=-23.5614&lng=-46.6559&raio_m=2000&categoria=restaurante&nota_min=4&ordem=distancia&limite=20&cursor=...
→ 200 { "itens": [ { "id": "l_81", "nome": "...", "distancia_m": 340, "nota": 4.6, "categoria": "restaurante",
                      "lat": -23.5601, "lng": -46.6540 }, ... ],
        "proximo_cursor": "..." }
→ 422 se lat/lng/raio inválidos · 429 se estourar o limite

GET    /v1/lugares/{id}                 → detalhes (dados de negócio)
POST   /v1/lugares                      → cria (escrita no serviço de negócio, não no índice)
PUT    /v1/lugares/{id}                 → atualiza (inclusive mudança de endereço/coordenadas)
DELETE /v1/lugares/{id}                 → 204

-- variação "amigos próximos"
PUT  /v1/localizacao                    { "lat": ..., "lng": ..., "ts": ... }      (batimento a cada ~30 s)
WS   /v1/amigos/proximos                (conexão que recebe atualizações dos amigos dentro do raio)
```

Validação: `lat` em [-90, 90], `lng` em [-180, 180], `raio_m` limitado a um máximo (20 km) para impedir varredura enorme. Paginação por cursor (a ordem é estável dentro de uma busca), não por deslocamento.

## Modelo de dados

Dois armazenamentos com papéis diferentes: **dados de negócio** (fonte da verdade, relacional) e **índice espacial** (derivado, em memória, reconstruível).

```
lugares      (id PK, nome, endereco, lat, lng, geohash8, categoria, horarios_json, nota_media, qtd_avaliacoes, status, atualizado_em)
avaliacoes   (id PK, lugar_id, usuario_id, nota, texto, criada_em)     -- UNIQUE (lugar_id, usuario_id); média calculada em lote
```

Índice espacial (por máquina do serviço de localização, em memória):

```
celula_geohash(6)  →  lista de { lugar_id, lat, lng, categoria_id, nota_resumida }
```

Para amigos próximos, a "tabela" é efêmera:

```
posicao_atual:{usuario_id} → { lat, lng, ts }     (TTL de ~2 min: sem batimento, o usuário some do mapa)
grade:{celula}             → conjunto de usuario_id ativos nessa célula
```

O `geohash8` na tabela relacional permite reconstruir o índice (varredura por prefixo) e servir como alternativa em banco com índice comum.

## Solução recomendada

**Decisão**: **grade de geohash em memória, hierárquica e adaptativa à densidade**, mantida por um **serviço de localização somente leitura**, **particionado por região geográfica**; a fonte da verdade fica em um **serviço de negócio com banco relacional**, que publica eventos de mudança para atualizar o índice. A busca consulta a **célula do usuário mais as 8 vizinhas**, filtra pela **distância exata** (haversine), aplica categoria e nota, ordena e devolve o top-K. O cache guarda resultados por (célula, categoria, raio).

**Por que geohash**: ele codifica latitude e longitude em uma string de base 32, em que cada caractere subdivide a região (5 bits por caractere) e prefixos comuns indicam proximidade. Isso converte "dois números" em "uma chave que se busca por prefixo", exatamente o que um índice comum e um mapa em memória fazem bem. Escolho em vez de quadtree por ser mais simples de explicar, de implementar e de operar (o índice é um mapa de chave para lista, trivial de particionar e de reconstruir), com a densidade desigual tratada pela hierarquia (aprofundamento 2).

```mermaid
flowchart LR
    APP[App web / mobile] --> GW[API gateway]
    GW --> LOC[Serviço de localização<br/>somente leitura, por região]
    GW --> BIZ[Serviço de negócio<br/>CRUD de lugares]
    LOC -->|1. celulas vizinhas| IDX[(Índice geohash em memória<br/>celula → lugares)]
    LOC -->|2. cache de resultado| RC[(Cache Redis<br/>celula+categoria+raio, TTL 60 s)]
    LOC -->|3. detalhes por id| RD[(Cache de detalhes<br/>TTL 5 min)]
    RD -. miss .-> DB[(Banco relacional<br/>lugares, avaliações<br/>primário + réplicas)]
    BIZ --> DB
    BIZ -->|evento: lugar criado/alterado/removido| BUS[[Log de eventos Kafka]]
    BUS -->|atualiza índice| LOC
    AGG[Job horário<br/>nota média] --> DB
    REC[Reconstrução periódica<br/>do índice a partir do banco] --> IDX
```

**Fluxo da busca**
1. O gateway autentica e aplica limite de taxa; a requisição vai ao serviço de localização da região do usuário (escolhida pela posição aproximada).
2. Escolhe a **precisão do geohash pelo raio**: quanto maior o raio, menor o comprimento do prefixo (células maiores). Regra: usar o menor comprimento cuja célula ainda é pelo menos tão larga quanto o raio, assim a célula do usuário mais as 8 vizinhas cobrem o círculo inteiro. Ordem de grandeza (Wikipedia: erro de ±2,4 km no comprimento 5, ±610 m no 6, ±76 m no 7): raio de 500 m usa comprimento 6; raios de 1 a 5 km usam 5; 20 km usa 4.
3. Calcula a célula do usuário e as **8 vizinhas** (9 células no total). Consulta o cache de resultado pela chave `(célula, categoria, raio)`; em acerto, só reordena por distância exata.
4. Em *miss*, lê as 9 listas no índice em memória, aplica o **filtro de distância exata** (a célula é um retângulo, não um círculo), categoria e nota mínima, ordena e corta o top-K.
5. Busca os detalhes dos K ids no cache de detalhes (e, em *miss*, no banco, em uma única consulta em lote por `id IN (...)`), monta a resposta.

**Fluxo de escrita**
1. O dono altera o lugar no serviço de negócio: grava no banco relacional (consistência forte) e responde.
2. Evento de mudança vai ao log; o serviço de localização o consome e move o lugar de célula quando as coordenadas mudam. O atraso é de segundos, aceitável pelo requisito de consistência eventual.
3. Um processo periódico reconstrói o índice inteiro a partir do banco (rede de segurança contra eventos perdidos), trocando a versão antiga de forma atômica.

## Aprofundamentos

**1. Geohash, quadtree, S2 e H3: qual índice e por quê.** O problema geral é mapear 2D para 1D preservando vizinhança.
- *Geohash* (escolhido): grade recursiva, chave de texto, busca por prefixo, trivial de guardar em coluna de banco, em mapa em memória ou em Redis (o Redis implementa comandos geoespaciais sobre conjunto ordenado com pontuação de geohash de 52 bits, e `GEOSEARCH` aceita raio ou caixa). Limite: células são retângulos de tamanho fixo e deformam perto dos polos.
- *Quadtree*: divide a região em quatro até cada folha ter, digamos, no máximo ~100 lugares, e **se adapta à densidade** (folhas pequenas em Manhattan, grandes no oceano). Boa quando o conjunto é todo em memória; mais complexo de manter com atualizações e de distribuir entre máquinas.
- *S2* (Google): projeta a esfera num cubo e percorre cada face por uma curva de Hilbert, com identificadores de 64 bits, 31 níveis (0 a 30) e cobertura de regiões por união de células. Células de nível 30 têm cerca de 1 cm; ids próximos tendem a ser células próximas.
- *H3* (Uber): grade de hexágonos, escolhida porque hexágonos têm uma única distância do centro a cada vizinho, o que simplifica análise por raio e reduz distorção; existe `kRing` para listar as células a distância k. Brilha em análise de mercado (preço dinâmico por hexágono), menos necessário para uma busca simples.
Mostrar que conheço as quatro e escolher geohash pela simplicidade operacional é a resposta defensável; se o entrevistador insistir em densidade, a hierarquia abaixo resolve sem trocar de técnica.

**2. Densidade desigual e as bordas das células.** Dois problemas clássicos:
- **Borda**: dois pontos fisicamente próximos podem estar em células vizinhas sem prefixo em comum (e o prefixo comum curto também acontece em volta do equador e do meridiano de Greenwich). Por isso consultamos **a célula e as 8 vizinhas**, e nunca só a célula do usuário. Perto do meridiano 180 e dos polos, o cálculo de vizinhos precisa tratar a volta da longitude e usar uma biblioteca testada, em vez de reinventar.
- **Densidade**: com precisão fixa, uma célula do centro de uma metrópole pode ter milhares de lugares e uma rural nenhum. Solução **hierárquica**: se a lista de uma célula ultrapassa um limite (por exemplo 1.000 lugares), ela é subdividida no próximo nível de precisão (mais um caractere), de modo que o índice se comporta como um quadtree implícito: consulta e inserção sempre começam no nível base e descem só onde está denso. Alternativa mais simples quando cabe: limitar candidatos (ordenar por relevância estática, como nota ou popularidade, e cortar nos primeiros N).
- **Raio maior que a célula**: o ponto de partida é escolher a precisão pelo raio (acima). Para raios muito grandes, em vez de varrer centenas de células, use o nível grosso e filtre; ou limite o raio máximo da API.

**3. Particionamento, replicação e cache.** Todo o índice cabe em ~2 GB, então **replicação** é mais importante que **particionamento** para vazão: várias réplicas idênticas do serviço de localização atrás de um balanceador absorvem 17.000 buscas/s. Particionamento ainda vale por latência (usuários europeus consultam máquinas europeias) e por isolamento de falha: particione por **região geográfica** (prefixo curto do geohash, ou país/continente), não por hash do id do lugar, porque uma busca precisa dos lugares **próximos** entre si, e hash do id espalharia uma consulta por todas as partições. Buscas perto da divisa entre regiões consultam as duas partições e juntam os resultados. Partições de metrópoles (muito mais quentes) são divididas em prefixos mais longos; para distribuir máquinas dentro da partição, use hash consistente. Cache em duas camadas: resultados por `(célula, categoria, raio)` com TTL curto (60 s) e detalhes por id com TTL maior (5 min); o preço é que um lugar recém-alterado pode aparecer defasado por até o TTL, o que o requisito permite. A nota média vem pré-calculada (job horário) e nunca é computada na hora da busca.

**4. Variação "amigos próximos": quando os pontos se movem.** O perfil muda: 10 milhões de usuários online enviando posição a cada 30 s são 10⁷ / 30 ≈ **330.000 escritas/s**, contra 0,2/s dos lugares. Isso inverte o desenho: o índice deixa de ser reconstruído por eventos de um banco e passa a ser **memória com TTL**, em Redis (ou equivalente): `posicao_atual:{usuario}` com TTL de 2 minutos e `grade:{célula}` como conjunto dos usuários ativos na célula; ao mudar de célula, o servidor remove o usuário da antiga e adiciona na nova. A consulta ("quem entre meus amigos está a menos de 2 km?") é feita **pelos amigos**, não pela grade inteira: um usuário tem algumas centenas de amigos, então buscar a posição atual de cada um (lote de leituras) e filtrar por distância custa muito menos que varrer a grade. Para empurrar mudanças, cada usuário online tem um canal de publicação e assinatura e a conexão persistente (WebSocket) assina os canais dos amigos; só se publica quando o usuário se moveu o suficiente (por exemplo 50 m) para não gerar tráfego inútil. O banco relacional não entra no caminho: a localização é efêmera e reconstruída pelo próximo batimento. Esta parte é desenho meu, derivado da estimativa de escrita, e não uma recomendação de um produto específico.

## Trade-offs e gargalos

- **Índice em memória no serviço vs. Redis geoespacial vs. banco com índice espacial.** Em memória no serviço, a consulta não tem salto de rede e cabe (1,6 GB), mas cada réplica carrega e mantém sua cópia; Redis centraliza, mas um conjunto ordenado único com 50 milhões de membros não se divide entre os nós do cluster, então você teria de dividir manualmente por região de qualquer jeito; um banco com índice espacial nativo ou um motor de busca com consulta geográfica (PostGIS, Elasticsearch) entrega filtros combinados (texto, categoria, geometria) prontos, ao custo de mais operação e latência. Escolhi memória por região porque o conjunto é pequeno e a latência pede isso; se a busca precisar de texto livre e filtros complexos, um motor de busca com geo passa a ser a escolha certa.
- **Geohash vs. quadtree.** Geohash é simples e serve de chave de banco, mas é uma grade fixa e precisa de tratamento de borda e de densidade; quadtree se adapta à densidade, mas exige estrutura em memória, reconstrução ou atualização incremental e é mais difícil de particionar. A hierarquia adaptativa sobre geohash fica no meio-termo.
- **Precisão vs. custo.** Mais caracteres de geohash dão células menores e menos candidatos por célula, mas exigem consultar mais células para cobrir um raio maior; menos caracteres devolvem mais candidatos e mais filtro exato. Escolher pela relação raio/célula, como descrito, mantém o número de células em 9.
- **Frescor vs. latência.** Cache de 60 s e atualização do índice por evento significam busca ligeiramente defasada; consistência forte na busca custaria latência e acoplamento ao banco sem benefício de produto.
- **Ordenar por distância vs. por relevância.** Distância pura é barata e exata; relevância (nota, popularidade, "aberto agora") exige buscar mais candidatos que o K final e reordenar. Defina o número de candidatos máximo e a ordem de custo desde o início.
- **Gargalos reais**: células muito densas (centros urbanos), picos locais de almoço, reconstrução do índice sem derrubar a leitura (troca atômica de versão) e fila de eventos atrasada após uma carga em massa de lugares.

## Erros comuns

- Calcular a distância do usuário para **todos** os lugares (varredura total) ou usar duas consultas de faixa em latitude e longitude num banco comum, que só consegue usar bem um índice.
- Consultar só a célula do usuário e esquecer as vizinhas: lugares a 50 m do outro lado de uma borda desaparecem.
- Tratar a célula como círculo e **não aplicar o filtro de distância exata** no final.
- Ignorar a densidade desigual: precisão fixa que funciona no interior devolve milhares de candidatos no centro da cidade.
- Particionar por hash do id do lugar, forçando cada busca a consultar todas as partições.
- Sem estimativa: não perceber que 50 M de lugares e 1,6 GB de índice cabem em memória (e propor sharding complexo) ou, ao contrário, não calcular a taxa de escrita de uma variante com posições móveis.
- Misturar lugares (leitura pesada, poucos updates) com posições móveis (escrita pesada) no mesmo desenho, sem separar o perfil de carga.
- Computar nota média na hora da busca em vez de pré-agregar.
- Escrever direto no índice a partir do cliente, em vez de ter o banco como fonte da verdade e o índice como derivado reconstruível.

## Follow-ups do entrevistador

- **Como tratar o polo e o meridiano 180?** → Os vizinhos de uma célula precisam "dar a volta" na longitude e a grade se estreita perto dos polos; use biblioteca testada de geohash/S2/H3 para calcular vizinhos e limite o raio, em vez de fórmulas caseiras.
- **Como achar os K mais próximos quando a região é esparsa?** → Comece com o raio pedido; se vierem menos que K, expanda em anéis (próximo nível mais grosso ou vizinhas das vizinhas) até obter K ou atingir o raio máximo, e sempre ordene pela distância exata.
- **E se um lugar muda de endereço?** → Atualiza no banco; o evento remove da célula antiga e insere na nova. O índice periódico corrige qualquer evento perdido, e o cache de resultado se renova em até 60 s.
- **Como ordenar por relevância e não só por distância?** → Busque mais candidatos (por exemplo 200), combine distância normalizada, nota e popularidade com pesos, e corte no top-K. Mantenha o ranking calculado sobre campos pré-agregados no índice.
- **Como suportar busca por nome ("pizzaria") junto com a localização?** → Um motor de busca textual com filtro geográfico, ou filtro pela célula e depois texto sobre os candidatos; para consultas com muito texto, o motor com suporte geográfico é preferível.
- **Como lidar com um evento que concentra milhares de buscas na mesma célula?** → O cache por `(célula, categoria, raio)` colapsa as repetições, e a replicação do serviço de localização absorve o resto; o índice é somente leitura, então réplicas escalam linearmente.
- **Como você garante privacidade nos amigos próximos?** → Compartilhamento de localização com consentimento por amigo, precisão reduzida (arredondar a célula) quando pedido, TTL curto e nenhum histórico persistente por padrão.
- **Como reconstruir o índice se a região inteira cair?** → Sobe réplicas novas, que carregam o índice do banco por varredura de `geohash8` (~2 GB, minutos) e voltam a consumir eventos a partir do último ponto confirmado.

## Ligações com o Atlas

- [Estimativa](../../assuntos/planejamento-e-requisitos/17-estimativa.md): provar que 50 M de lugares cabem em memória e que a escrita é desprezível.
- [Índices](../../assuntos/banco-de-dados/09-indices.md): por que consulta de faixa em duas colunas não resolve e o que um índice por prefixo faz.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): escolher a chave de partição (região geográfica, não hash do id).
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): escalar leitura com réplicas idênticas do índice e do banco.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): distribuir células entre máquinas dentro de uma partição.
- [Fundamentos e camadas de cache](../../assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md): TTLs e camadas para resultados e detalhes.
- [Padrões de leitura e escrita em cache](../../assuntos/escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache.md): cache-aside nos detalhes e atualização por evento.

## Referências

**Livros**
- Alex Xu e Sahn Lam, *System Design Interview, Volume 2*, cap. "Proximity Service" (resumo do capítulo no blog ByteByteGo) — https://blog.bytebytego.com/p/proximity-service — embasa: divisão em serviço de negócio e serviço de localização, abordagem ingênua de calcular distância contra todos, geohash como grade recursiva com busca por prefixo, e o problema da densidade desigual (Manhattan vs. oceano).

**Artigos/papers**
- Wikipedia, "Geohash" — https://en.wikipedia.org/wiki/Geohash — embasa: codificação em base 32 (5 bits por caractere), propriedade do prefixo, tabela de erro por comprimento, e os casos de borda (equador, meridianos, polos) em que pontos próximos não compartilham prefixo.
- Uber Engineering, "H3: Uber's Hexagonal Hierarchical Spatial Index" — https://www.uber.com/blog/h3/ — embasa: motivação da grade hexagonal (uma única distância ao vizinho, menos distorção), 16 resoluções, `kRing`, identificadores de 64 bits.

**Blogs**
- Techinterview.org, "Design a Proximity Service (Yelp / Nearby Search)" — https://www.techinterview.org/post/3233460030/design-a-proximity-service-yelp-nearby-search/?format=md — embasa: geohash como ponto de partida e quadtree como alternativa, consulta da célula mais 8 vizinhas com filtro haversine, atualização assíncrona do índice por eventos, cache por célula com TTL de 1 min, nota pré-agregada em lote, sharding por região.

**Sites/guias de referência**
- Google, "S2 Cell Hierarchy" (s2geometry.io) — https://s2geometry.io/devguide/s2cell_hierarchy — embasa: níveis 0 a 30, curva de Hilbert, identificador de 64 bits e cobertura de região por união de células.
- Redis, comando `GEOSEARCH` — https://redis.io/docs/latest/commands/geosearch/ — embasa: índice geoespacial como conjunto ordenado, busca por raio ou caixa, pontuação de geohash de 52 bits, complexidade proporcional à caixa alinhada à grade.
