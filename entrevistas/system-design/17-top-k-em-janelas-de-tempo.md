---
categoria: system-design
slug: top-k-em-janelas-de-tempo
titulo: "Projete um serviço de top-K (itens mais vistos/vendidos por janela de tempo)"
dificuldade: senior
frequencia: alta
atlas: [engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams, engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, escalabilidade-e-performance/20-cache-distribuido, banco-de-dados/21-oltp-olap-e-armazenamento-colunar, planejamento-e-requisitos/17-estimativa]
---

# Projete um serviço de top-K (itens mais vistos/vendidos por janela de tempo)

## Pergunta

Um catálogo gigante (vídeos, produtos, músicas) emite um fluxo contínuo de eventos de visualização ou venda. Projete um serviço que responda "quais são os K itens mais vistos na última hora / no último dia / nos últimos 7 e 30 dias / desde sempre", com resultado fresco (atraso de poucos minutos) e leitura em dezenas de milissegundos. É a pergunta clássica de agregação em stream: o desafio é contar muito, ordenar pouco e não recalcular tudo a cada consulta.

## Esclarecimentos

Perguntas que valem fazer, e o que vou assumir:

**Requisitos funcionais**
- Consultar o top-K (K ≤ 100) para as janelas 1 h, 24 h, 7 d, 30 d e histórico total.
- Opcionalmente filtrar por dimensão (categoria, país). Trato uma dimensão como extensão, não como núcleo.
- Cada item da resposta traz posição e contagem.

**Requisitos não funcionais**
- Frescor: um evento aparece no resultado em até 1 minuto (janelas de 1 h e 24 h) e até 1 hora nas de 7 e 30 dias.
- Leitura: p99 abaixo de 50 ms no servidor.
- Exatidão: **resultado exato** por padrão. Aproximação só se a cardinalidade a exigir (discuto em Trade-offs).
- Eventos atrasados ou duplicados não podem distorcer o ranking de forma relevante.
- Disponibilidade da leitura acima da escrita: ranking levemente velho é aceitável, ranking fora do ar não.

**Fora de escopo**: janelas arbitrárias com início e fim escolhidos pelo usuário, personalização por usuário, deduplicação de visualizações por usuário (cito como extensão).

## Estimativas

Premissas: 10 bilhões de eventos por dia, catálogo de 500 milhões de itens, 10 milhões de itens com atividade por dia (cauda longa), cerca de 1 milhão de itens distintos por minuto.

- **Escrita (eventos)**: 10 × 10⁹ / 86.400 ≈ **116 mil eventos/s** na média. Pico de 5x: **~580 mil/s**.
- **Banda de entrada**: 116 mil/s × 100 B ≈ 11,6 MB/s (pico ~58 MB/s). Volume bruto: 10 × 10⁹ × 100 B = **1 TB/dia**. Com retenção de 3 dias no log e replicação 3: 1 TB × 3 × 3 = **9 TB**.
- **Pré-agregação reduz o problema**: 116 mil eventos/s viram ~1 milhão de pares (item, minuto) por minuto, ou seja ~17 mil linhas/s. A redução é de ~7x na média; é o item mais popular que concentra eventos.
- **Baldes de 1 minuto** (item, minuto, contagem ≈ 16 B): 1 M × 16 B = 16 MB/min, × 1.440 = **23 GB/dia**. Guardo 48 h: ~46 GB.
- **Baldes de 1 hora**: ~3 M itens distintos por hora × 24 × 35 dias × 16 B ≈ **40 GB**.
- **Baldes de 1 dia**: 10 M × 16 B = 160 MB/dia, ~58 GB/ano. Desprezível.
- **Estado dos rankings** (sorted sets em memória, ~64 B por membro): janela 1 h e 24 h com ~10 M itens ativos ≈ 640 MB cada; 7 d (~50 M itens) ≈ 3,2 GB; 30 d (~150 M) ≈ 10 GB; histórico (500 M) ≈ **32 GB**. Total ≈ 45 GB, cabe em um cluster de memória pequeno dividido em 8 shards.
- **Escrita no ranking**: 1 h e 24 h somam e subtraem 1 M itens/min cada (2 M ops/min cada), o histórico só soma (1 M/min), 7 d e 30 d atualizam por hora (desprezível). Total ≈ 5 M operações/min ≈ **84 mil ops/s**, ~10 mil ops/s por shard. Tranquilo, com *pipeline*.
- **Leitura**: painel de tendências com 5.000 consultas/s × resposta de 100 itens × 50 B = **25 MB/s**. O resultado é o mesmo para todos, então um cache de 10 a 30 s na borda reduz a origem a poucas consultas por segundo.

## API

```http
GET /v1/top?janela=1h&k=100&categoria=musica
→ 200 { "janela": "1h",
        "gerado_em": "2027-03-01T14:03:00Z",
        "exato": true,
        "itens": [ { "posicao": 1, "item_id": "v_9f2a", "contagem": 1840221 }, ... ] }
→ 400 janela inválida ou k acima do máximo (100)

POST /v1/eventos:lote          # ingestão (normalmente via SDK, que escreve direto no log)
Idempotency-Key: <id do lote>
[ { "event_id": "e_01H...", "item_id": "v_9f2a", "ts": "2027-03-01T14:02:57.123Z" }, ... ]
→ 202 { "aceitos": 500 }
```

`gerado_em` deixa o cliente saber a idade do ranking; `exato` deixa explícito quando um resultado vier de estrutura aproximada. `event_id` gerado na origem permite deduplicar reenvios.

## Modelo de dados

```
eventos (log, partição por item_id)       event_id, item_id, ts_evento, categoria
baldes_minuto (item_id, minuto) → contagem        -- armazém colunar ou chave-valor, retenção 48 h
baldes_hora   (item_id, hora)   → contagem        -- retenção 35 d
baldes_dia    (item_id, dia)    → contagem        -- retenção longa
rank:{janela}:{shard}   sorted set  membro=item_id, score=contagem na janela
rank:total:{shard}      sorted set  idem, sem janela
aplicados:{janela}:{shard}   conjunto de baldes já aplicados (garante idempotência)
topk:{janela}[:{categoria}]  resultado pronto (lista de K itens) com TTL
```

O item pertence a exatamente um shard (`hash(item_id) % 8`). Essa regra é o que torna o merge de top-K exato, como mostro abaixo.

## Solução recomendada

**Decisão**: particionar o log de eventos por `item_id`; agregar em **baldes de 1 minuto com janela tumbling em tempo de evento** (processador de stream tipo Flink, com *watermark*); manter, por shard, **sorted sets em memória** para cada janela, atualizados somando o balde que entra e subtraindo o balde que sai (**janela deslizante realizada por baldes**); calcular o top-K global por **merge dos top-K locais de cada shard** e publicar o resultado pronto em cache. Contagem **exata**; a aproximação (count-min sketch, HeavyKeeper) fica como válvula para cardinalidade explosiva.

```mermaid
flowchart LR
    SRC[Produtores de evento<br/>apps, edge] --> LOG[[Log de eventos<br/>particionado por item_id]]
    LOG --> AGG[Agregador de stream<br/>tumbling 1 min, event time, watermark 30 s]
    AGG -->|balde fechado| BAL[(Baldes minuto/hora/dia<br/>armazém colunar)]
    AGG -->|atrasado demais| LATE[[Saída lateral<br/>eventos tardios]]
    BAL --> APL[Aplicador de baldes<br/>soma o que entra, subtrai o que sai]
    APL --> RK[(Sorted sets por janela e shard<br/>Redis, 8 shards)]
    RK --> MRG[Job de merge a cada 1 min<br/>top-K local por shard, merge dos 8]
    MRG --> CACHE[(Cache topk:janela)]
    CACHE --> API[API de leitura] --> CDN[CDN com TTL 10 a 30 s] --> CLI[Clientes]
    LOG -.-> LAKE[(Data lake)] -.-> REC[Reconciliação diária<br/>recalcula exato]
    REC -.corrige.-> BAL
```

**Fluxo de escrita**
1. O evento entra no log, particionado por `item_id`: todos os eventos de um item caem na mesma partição e passam pelo mesmo agregador.
2. O agregador conta por (item, minuto) usando o tempo do evento. Quando o *watermark* (maior timestamp visto menos 30 s) passa do fim do minuto, o balde é fechado e gravado, uma única vez por (item, minuto).
3. O aplicador pega cada balde fechado `m` e, num script atômico no Redis, verifica se `m` já está em `aplicados:{janela}:{shard}`; se não está, faz `ZINCRBY` com a contagem e marca. Na mesma passada, o balde `m - janela` é subtraído (o balde saindo da janela). Reprocessar o balde não duplica, porque o marcador impede.
4. Janelas longas usam baldes mais grossos: 7 d e 30 d deslizam em passos de 1 hora (somam baldes de hora), o histórico só soma.

**Fluxo de leitura**
1. A cada minuto, o job de merge faz `ZREVRANGE rank:{janela}:{s} 0 K-1 WITHSCORES` em cada um dos 8 shards (cada um devolve K itens, 8 × 100 = 800 pares), junta e ordena em memória e grava `topk:{janela}`.
2. A API só lê `topk:{janela}` (uma chave) e devolve; a CDN guarda por 10 a 30 s.
3. Como o resultado é pré-calculado, o custo de leitura não depende de K nem do número de itens.

**Por que o merge é exato.** Como cada item vive em um único shard, a contagem dele no shard é a contagem total. Um item do top-K global tem de estar no top-K do seu próprio shard (se houvesse K itens melhores nesse shard, ele já não estaria no top-K global). Logo, a união dos top-K locais contém o top-K global, e ordenar essa união dá a resposta exata. Isso só vale porque o particionamento é por item; particionar por tempo ou aleatoriamente quebraria a propriedade.

## Aprofundamentos

**1. Janela deslizante sem recontar tudo.** Janela *tumbling* (horas cheias) é simples, mas "última hora" pede resposta que mude a cada minuto. A saída é manter a janela como soma de baldes: ao fechar o balde de entrada, soma; ao sair o balde mais antigo, subtrai. Custo por minuto proporcional aos itens ativos naquele minuto, não ao tamanho da janela. O preço é reter os baldes pelo menos até saírem da janela (daí a hierarquia minuto, hora, dia, que mantém o armazenamento em dezenas de GB). Janela deslizante nativa de stream com passo de 1 minuto sobre 24 h mantém estado demais por item; a abordagem por baldes troca isso por leituras de baldes já fechados.

**2. Tempo de evento, eventos atrasados e duplicados.** Contar por tempo de processamento é errado: um aplicativo que reconecta depois de 10 minutos despeja eventos antigos no minuto atual. Uso tempo do evento e *watermark* de 30 s; tolerância maior atrasa o fechamento (frescor pior), menor descarta mais. Eventos que chegam depois do *watermark* vão para uma saída lateral e não alteram baldes fechados; o **job de reconciliação diária** recalcula do data lake os baldes do dia anterior e corrige os rankings de 7 d, 30 d e histórico. Duplicatas: o agregador é *exactly-once* no estado (checkpoints), e a aplicação do balde é idempotente pelo marcador; para reenvio do produtor, `event_id` com janela curta de deduplicação no agregador.

**3. Item viral (hot key).** Um item pode receber 50 mil eventos/s e sobrecarregar uma partição. Antes do particionamento, um combinador local soma por 1 s por item (50 mil viram 1 evento com contagem 50.000). Se ainda sobrar, salgar a chave (`item_id#0..7`) no agregador e somar as 8 parciais no balde. Como o agregador é soma, é comutativo e nada se perde.

**4. Evitar a avalanche de cache.** Cache com TTL fixo expira para todos juntos e derruba a origem. Aqui o job de merge sobrescreve o valor antes do TTL (TTL = 3x o período de refresh, só como rede de segurança) e a CDN tem TTL curto com *stale-while-revalidate*; com isso não há expiração sincronizada.

## Trade-offs e gargalos

- **Exato vs aproximado.** Count-min sketch usa memória fixa, e a estimativa nunca fica abaixo da contagem real (colisões só somam); a versão básica não suporta decremento, o que atrapalha janela deslizante. O Top-K do Redis (HeavyKeeper) mantém só os K melhores com memória mínima e tem acurácia alta, mas é aproximado e, na versão básica, não tem janela. Vale quando a cardinalidade é incontável (consultas de busca, URLs, hashtags). Com 500 M de itens e 45 GB de estado, o exato custa pouco, então fico com ele; sketches entram se o catálogo virar bilhões de chaves livres.
- **Consulta direta no armazém colunar.** `SELECT item, sum(c) ... WHERE minuto >= agora - 1h GROUP BY item ORDER BY 2 DESC LIMIT K` funciona e é o ponto de partida mais simples, e bancos colunares como ClickHouse ou Pinot fazem isso bem. Mas, sob milhares de consultas por segundo e milhões de itens, o custo de leitura escala com tráfego. Pré-calcular desloca o custo para a escrita, que é constante e previsível. Para volume menor (milhões de eventos/dia), a consulta direta com cache de 1 minuto basta.
- **Escrever mais para ler menos.** Cada balde vira atualizações em 5 janelas. Aceito: 84 mil ops/s é pequeno frente a 5.000 leituras/s que viram uma chave.
- **Frescor vs custo.** Janelas de 7 e 30 dias avançam de hora em hora; um ranking com 59 minutos de atraso é irrelevante nesse horizonte e custa 60x menos escrita.
- **Redis em memória.** Perder um shard perde o ranking daquela fatia. Mitigação: réplica por shard e reconstrução a partir dos baldes (a soma dos baldes na janela refaz o sorted set). Tempo de reconstrução é o RTO.
- **Particionamento por item_id** garante merge exato, mas concentra itens quentes: mitigado por combinador e salting.
- **Dimensões (categoria, país)** multiplicam as chaves de ranking; só vale para dimensões de baixa cardinalidade e com demanda comprovada.

## Erros comuns

- Começar pelo banco ("tabela com contador e `ORDER BY`") sem estimar: 116 mil escritas/s numa linha por item e um `ORDER BY` por consulta não sobrevivem.
- Atualizar o contador do item a cada evento, sem pré-agregar.
- Contar por tempo de processamento e ignorar eventos atrasados e *watermark*.
- Particionar por tempo ou aleatoriamente e depois fazer merge de contagens parciais sem perceber que o top-K local deixa de ser suficiente.
- Calcular o top-K na hora da consulta, sem resultado pré-computado e cache.
- Propor sketch aproximado sem dizer o erro (superestimação) nem mostrar que a exatidão era possível a custo baixo.
- Esquecer o item viral.
- Ignorar a reconciliação: sem uma segunda via em lote, erros de stream ficam para sempre nos rankings longos.

## Follow-ups do entrevistador

- **Como suportar janela arbitrária (de 14h às 16h de ontem)?** → Somar baldes de 1 min e 1 h no intervalo (já guardados) num armazém colunar, aceitando consulta mais lenta e sem pré-cálculo; é consulta analítica, não caminho quente.
- **Como tratar contagem única por usuário?** → Contagem distinta aproximada por item e balde com HyperLogLog, que se funde pelo máximo de cada registrador; exato exigiria guardar pares (usuário, item), que custa muito mais.
- **O que acontece se o agregador cair no meio do minuto?** → Ele retoma do último *checkpoint* e do offset do log; o balde só é emitido ao fechar, e a aplicação é idempotente, então reprocessar não duplica.
- **Como reduzir o atraso de 1 minuto para 5 segundos?** → Baldes de 5 s e merge a cada 5 s, ao custo de 12x mais escrita e merge mais frequente; só para o ranking de 1 h, que é o que o usuário vê.
- **E se K precisar ser 10.000?** → O merge carrega 8 × 10.000 pares; segue viável, mas a resposta fica grande: paginar e servir do cache, e rever se o consumidor precisa mesmo disso.
- **Como validar que o ranking está certo?** → Comparar, por amostragem, o resultado do stream com a consulta exata sobre os baldes e com o data lake; divergência acima de um limite dispara alerta e reconciliação.

## Ligações com o Atlas

- [Fundamentos de processamento de streams](../../assuntos/engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams.md): modelo de processamento contínuo, estado e checkpoints do agregador.
- [Janelas, watermarks e dados atrasados](../../assuntos/engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados.md): tumbling, tempo de evento e tratamento de eventos tardios.
- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): por que particionar o log por `item_id` e o efeito de chave quente.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): marcador de balde aplicado e `event_id`.
- [Back-pressure e controle de fluxo](../../assuntos/mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo.md): picos de 5x sobre o agregador.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): shards de memória, réplicas e reconstrução.
- [OLTP, OLAP e armazenamento colunar](../../assuntos/banco-de-dados/21-oltp-olap-e-armazenamento-colunar.md): armazém dos baldes e consulta analítica direta.
- [Estimativa](../../assuntos/planejamento-e-requisitos/17-estimativa.md): da conta de eventos/s ao tamanho dos rankings.

## Referências

**Blogs**
- Ariel Shtul, "Meet Top-K: an Awesome Probabilistic Addition to Redis" (Redis) — https://redis.io/blog/meet-top-k-awesome-probabilistic-addition-redis/ — embasa: Top-K probabilístico (HeavyKeeper), contagem com decaimento exponencial, memória muito menor que sorted set com acurácia alta, regra de dimensionamento (largura, profundidade, decaimento).

**Sites/guias de referência**
- Hello Interview, "Design Top-K Youtube Videos" — https://www.hellointerview.com/learn/system-design/problem-breakdowns/top-k — embasa: requisitos e estimativa do problema, evolução (banco, cache, sharding por item, merge de top-K por shard, batching com Flink e watermark), janelas tumbling vs sliding, aproximação com count-min sketch, trade-offs exato vs aproximado e escrita vs leitura.
- Apache Flink, documentação "Windows" — https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/operators/windows/ — embasa: janelas tumbling e sliding, tempo de evento com watermarks, descarte de dados atrasados por padrão, `allowedLateness` e saída lateral, funções de agregação incrementais.
- Redis, "Top-K" (documentação) — https://redis.io/docs/latest/develop/data-types/probabilistic/top-k/ — embasa: comandos TOPK.RESERVE/ADD/LIST, HeavyKeeper com tabela de contagem e heap mínimo, parâmetros de dimensionamento.
- Wikipedia, "Count–min sketch" — https://en.wikipedia.org/wiki/Count%E2%80%93min_sketch — embasa: tabela d × w, estimativa pelo mínimo, só superestima, garantia de erro εN com probabilidade 1 − δ, sketches se somam, versão básica sem decremento.
