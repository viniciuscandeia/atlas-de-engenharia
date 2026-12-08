---
categoria: system-design
slug: agregador-de-cliques-em-anuncios
titulo: "Projete um agregador de cliques em anúncios"
dificuldade: staff
frequencia: alta
atlas: [engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams, engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados, engenharia-de-dados-e-analitica/12-estado-checkpoints-e-exatamente-uma-vez, engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, seguranca-por-design/18-abuso-e-fraude]
---

# Projete um agregador de cliques em anúncios

## Pergunta

Uma plataforma de anúncios exibe bilhões de impressões por dia. Quando o usuário clica num anúncio, ele é redirecionado ao site do anunciante, e o sistema precisa **contar o clique**. Projete o serviço que registra os cliques e responde, para anunciantes e para o sistema de orçamento, "quantos cliques o anúncio X teve por minuto, nesta campanha, neste período". O que pesa aqui é dinheiro: o clique é cobrado, então **perder clique é perder receita e contar clique duas vezes é cobrar a mais**. A pergunta cava estimativa, streaming, deduplicação, dados atrasados, chaves quentes e reconciliação.

## Esclarecimentos

**Requisitos funcionais**
- Registrar cada clique e redirecioná-lo ao destino do anunciante.
- Consultar cliques por anúncio (e por campanha, anunciante) em buckets de 1 minuto, com filtro por período e, opcionalmente, país e dispositivo.
- Alimentar o serviço de orçamento (pacing) com contagens quase em tempo real, para pausar anúncios que estouraram o orçamento.
- Produzir a contagem **final de cobrança** de cada dia.

**Requisitos não funcionais**
- Zero perda de cliques aceitos (clique perdido não se recupera depois).
- Cada clique contado uma vez para fins de cobrança; no painel, erro de até ~1% é tolerável.
- Painel quase em tempo real: dado visível em dezenas de segundos; consulta abaixo de 1 s.
- Redirecionamento rápido: o clique não pode atrasar o usuário (alvo de p99 abaixo de 50 ms no servidor).
- Ingestão disponível em 99,95% ou mais; o painel pode degradar antes da ingestão.
- Tolerar dados atrasados (aplicativo móvel offline, filas) e picos por anúncio viral.

**Fora de escopo**: escolha de qual anúncio exibir, lances, atribuição de conversão e detecção de fraude sofisticada (cito o ponto de integração: o clique carrega um sinal de validade, a decisão final é do lote).

## Estimativas

Premissas (escolhas minhas, ajuste com o entrevistador): 500 milhões de cliques por dia, pico de 5x a média, evento bruto de ~200 B, 1 milhão de anúncios que recebem cliques num dia.

- **Média**: 500 M / 86.400 s ≈ **5.800 cliques/s**.
- **Pico** (5x): ≈ **29.000 cliques/s**; um anúncio viral pode concentrar, sozinho, 10% a 30% do tráfego (premissa de projeto, não medição).
- **Log bruto**: 500 M × 200 B = **100 GB/dia**; 36,5 TB/ano antes de compressão. Em Parquet comprimido (fator ~5, premissa), ~7 TB/ano no armazenamento de objetos.
- **Fila (Kafka)**: no pico, 29.000 × 200 B ≈ **5,8 MB/s** de entrada. Retenção de 7 dias: 100 GB × 7 = 700 GB; com replicação 3, **~2,1 TB**. Escolho **64 partições**: ~450 eventos/s por partição na média, muita folga por partição e espaço para salgar chaves quentes.
- **Deduplicação**: 500 M IDs × 16 B = **8 GB/dia** de IDs. Com TTL de 24 h, um Redis Cluster com ~3x de sobrecarga de estrutura usa ~25 GB, cabe.
- **Agregados**: 1 M anúncios × ~50 buckets de 1 minuto com cliques por dia × ~100 B = **5 GB/dia** (~1,8 TB/ano), muito menor que o bruto. É por isso que consultar agregado é barato e consultar bruto não é.
- **Consultas**: 50.000 anunciantes ativos, 1% com o painel aberto, atualizando a cada 10 s: ≈ **50 consultas/s**. O banco analítico não é gargalo; o gargalo é a escrita agregada.
- **Banda**: o redirecionamento responde ~500 B; 29.000/s ≈ 14,5 MB/s no pico. Irrelevante frente à entrada de eventos.

## API

```http
GET /c/{click_token}
→ 302 Location: https://anunciante.com/produto?utm_source=...
→ 400 token inválido (assinatura não confere): não conta e não redireciona
→ 302 também para token expirado, mas marcado como expirado e não faturável (decisão de produto: não punir o usuário)

GET /api/v1/ads/{ad_id}/metrics?from=2026-12-07T10:00Z&to=2026-12-07T11:00Z&granularity=1m&group_by=country
→ 200 { "ad_id": "a-77", "granularity": "1m",
        "points": [ { "ts": "2026-12-07T10:00:00Z", "clicks": 412, "state": "provisorio" }, ... ],
        "watermark": "2026-12-07T10:58:30Z" }

GET /api/v1/campaigns/{campaign_id}/billing?day=2026-12-06
→ 200 { "clicks_billable": 8123456, "state": "final", "batch_run_id": "..." }
```

`click_token` é assinado com HMAC e contém `impression_id`, `ad_id`, expiração e destino. O campo `state` (provisório ou final) é parte do contrato: o painel nunca finge que o número em tempo real é o número de cobrança.

## Modelo de dados

```
click_evento (JSON no Kafka e Parquet no armazenamento de objetos)
  click_id        -- hash determinístico de impression_id; é a chave de deduplicação
  impression_id, ad_id, campaign_id, advertiser_id
  event_time      -- instante do clique (relógio do servidor de borda), não da chegada
  ingest_time, país, device, ip_hash, flags_validade

cliques_por_minuto  (no armazenamento analítico colunar)
  PK: (ad_id, salt, window_start)   -- salt = 0 para anúncios normais
  clicks_total     -- valor acumulado da janela, não delta
  atualizado_em, versao

faturamento_diario  (tabela do lote)
  PK: (campaign_id, dia)  clicks_billable, clicks_invalidos, batch_run_id
```

O ponto central: o agregador grava na tabela o **total acumulado da janela**, não "somar +3". Assim a escrita é **idempotente**: gravar o mesmo valor duas vezes dá o mesmo resultado, e um reprocessamento só sobrescreve com o valor correto.

## Solução recomendada

**Decisão**: arquitetura em duas pistas sobre o mesmo log de eventos, cada uma com um contrato diferente.

1. **Pista rápida (painel e orçamento)**: coletor de cliques → Kafka particionado por `ad_id` → Flink com janelas de evento de 1 minuto → upsert idempotente no armazenamento analítico colunar (ClickHouse, Pinot ou equivalente). Precisão alvo de ~99%, atraso de dezenas de segundos.
2. **Pista de verdade (cobrança)**: o mesmo log é arquivado em Parquet no armazenamento de objetos e um **job em lote diário** recalcula tudo com deduplicação completa e decisões finais de fraude. Os números de cobrança vêm só dessa pista.
3. **Garantia "exatamente uma vez" por efeito, não por protocolo**: ingestão com pelo-menos-uma-vez, deduplicação por `click_id` e escrita idempotente. Não uso commit em duas fases para o banco analítico (coordenação cara para um ganho que o upsert já dá).

```mermaid
flowchart LR
    U[Navegador] -->|clique| CC[Coletor de cliques<br/>stateless]
    CC -->|1. verifica HMAC e expiração| CC
    CC -->|2. pré-filtro: já visto?| RD[(Redis<br/>click_id visto, TTL 24h)]
    CC -->|3. publica, acks=all, depois marca no Redis| K[[Kafka<br/>64 partições por ad_id]]
    CC -->|4. 302| U
    CC -. falha do Kafka .-> SP[(Spool local em disco)]
    SP -. reenvia .-> K
    K --> F[Flink<br/>dedup por click_id<br/>janela de 1 min por evento]
    F -->|upsert idempotente| OLAP[(Armazenamento analítico<br/>colunar)]
    F -->|total por janela| K2[[Tópico de agregados]]
    K2 --> B[Serviço de orçamento]
    OLAP --> Q[API de consulta]
    Q --> D[Painel do anunciante]
    K --> ARQ[Arquivador<br/>Kafka Connect]
    ARQ --> S3[(Armazenamento de objetos<br/>Parquet por hora)]
    S3 --> SP2[Job diário em lote]
    SP2 --> FAT[(Faturamento diário)]
    SP2 -->|corrige janelas| OLAP
```

**Fluxo de um clique**
1. O anúncio exibido já carrega um `click_token` assinado (emitido pelo serviço que serve o anúncio) com `impression_id`, `ad_id` e validade. O link aponta para o coletor, e o coletor responde com 302 (redirecionamento no servidor, para que copiar a URL do destino não escape da contagem).
2. O coletor valida a assinatura e a expiração. Em seguida consulta o Redis (`EXISTS click_id`, TTL 24 h): se já existe, é repetição óbvia; ele ainda redireciona, mas não publica. Se o Redis estiver fora, **falha aberta**: publica mesmo assim, e a deduplicação autoritativa acontece adiante.
3. Publica o evento no Kafka com `acks=all` e produtor idempotente; só depois grava o `click_id` no Redis (`SET`, melhor esforço) e responde 302. Se o Kafka estiver indisponível, grava num spool local em disco e redireciona; um reenviador drena o spool depois. O usuário nunca espera por falha de infraestrutura nossa, e o clique não se perde.
4. O Flink lê as partições, deduplica por `click_id` com estado chaveado (TTL de 24 h), atribui o evento à janela pelo `event_time` e mantém a contagem por `(ad_id, salt, minuto)`.
5. A cada poucos segundos (e ao fechar a janela), emite o **total acumulado** da janela: upsert no armazenamento analítico e uma mensagem no tópico de agregados, com um ID de registro que o serviço de orçamento usa como chave de idempotência.
6. À noite, o lote relê o Parquet do dia, deduplica por inteiro, aplica fraude final, grava `faturamento_diario` e **corrige** no armazenamento analítico as janelas cujo valor divergiu.

## Aprofundamentos

**1. "Exatamente uma vez" sem prometer o impossível.** O entrevistador espera que você diga em voz alta que garantia ponta a ponta de exatamente-uma-vez não existe como protocolo único: o que existe é *efeito* exatamente uma vez, combinando três coisas. (a) Fonte reprodutível: o Kafka retém 7 dias e permite voltar o offset. (b) Deduplicação: `click_id` determinístico, filtro no coletor e estado chaveado no Flink. (c) Sumidouro idempotente: o upsert por `(ad_id, salt, window_start)` com total acumulado. Se o Flink cai e recarrega o último checkpoint, ele reprocessa eventos já vistos, produz os mesmos totais e sobrescreve com o mesmo valor. Quando o consumidor *não* é idempotente por natureza (o serviço de orçamento), uso o padrão de escrita transacional do Kafka com `read_committed` no consumidor ou, mais simples, uma chave de registro que ele deduplica. O custo de checkpoint frequente (a literatura de produção cita 2 minutos em vez do padrão de 10) é latência de commit; escolho pelo tempo máximo de repetição que o orçamento tolera.

**2. Janelas, marcas d'água e dado atrasado.** A janela é por **tempo do evento**, não de processamento, senão um atraso de rede move cliques de minuto. A marca d'água diz "não espero mais eventos mais velhos que T". Escolho tolerância de 2 minutos para fechar a janela e **atraso permitido de 10 minutos** em que a janela reabre e reemite o total corrigido (por isso o upsert importa). Evento além disso entra só no lote noturno. Isso explica o rótulo `provisório`: o painel pode subir um pouco depois; o número final do dia é do lote.

**3. Chave quente.** Particionar por `ad_id` põe todos os cliques do mesmo anúncio na mesma partição e no mesmo operador, o que simplifica contagem e deduplicação, mas um anúncio viral satura uma partição. Mitigação: **salgar a chave** só para anúncios detectados como quentes (taxa acima de um limite): a chave vira `ad_id:salt` com `salt` em 0..N-1; cada fragmento conta a sua parte; a consulta soma os fragmentos por `(ad_id, window_start)`. A deduplicação continua correta porque o `click_id` decide o *salt* de forma determinística (hash do `click_id` módulo N), então o mesmo clique sempre cai no mesmo fragmento. Para anúncios normais, `salt = 0` e nada muda.

**4. Reconciliação e confiança no número.** Dois números existem e eu os comparo: o fluxo (rápido, ~99%) e o lote (lento, autoritativo). A comparação por campanha e dia é uma métrica de saúde: diferença da ordem de 0,5% é esperada por dados atrasados; diferenças maiores disparam investigação. O lote também permite **reprocessar com lógica nova** (fraude, correção de bug) sem tocar no serviço de ingestão, porque o bruto nunca é apagado com base em pontuação em tempo real. É a arquitetura Lambda assumida de propósito, porque a pista de cobrança precisa de uma verdade que possa ser refeita.

## Trade-offs e gargalos

- **Fluxo vs. lote como fonte única.** Só lote é mais simples e barato, mas o painel e o orçamento ficam atrasados em minutos ou horas, e um orçamento estourado custa dinheiro. Só fluxo é caro de corrigir quando há erro. Duas pistas custam duas bases de lógica; aceito porque cada uma tem um dono de requisito claro. Alternativa Kappa (um só pipeline de streaming reprocessando do log): possível, mas reprocessar 100 GB/dia por janelas largas em streaming é mais difícil de operar do que um Spark diário.
- **Acumulado vs. delta.** Delta (`+3`) é menor na rede, mas só é seguro com exatamente-uma-vez estrito. Acumulado por janela é idempotente; o preço é manter estado por janela aberta (pequeno: 1 M anúncios × poucas janelas abertas).
- **Salgar sempre vs. sob demanda.** Salgar tudo multiplica as linhas e a soma na leitura sem necessidade; salgar só os quentes exige detectá-los e manter o mapa de quentes, mas preserva o caminho comum simples.
- **Redirecionar antes ou depois de publicar.** Publicar antes do 302 adiciona poucos milissegundos e garante registro; responder antes e publicar depois é mais rápido, mas perde cliques em queda do coletor. Escolhi publicar antes, com spool de disco como válvula.
- **Gravar o ID no Redis antes ou depois do Kafka.** Marcar antes e falhar na publicação **perde** o clique (irrecuperável); marcar depois pode duplicar em corrida, e a duplicata é pega no Flink e no lote. Prefiro duplicata a perda, por isso o Redis é só pré-filtro com falha aberta.
- **Banco analítico**: colunar (ClickHouse, Pinot) para fatiar por muitas dimensões; um banco de séries temporais serve se só houver uma métrica por intervalo, mas não para milhões de anúncios com filtros. Pré-agregar tabelas diárias e semanais acelera as consultas comuns à custa de armazenamento.
- **Gargalos reais**: anúncio viral (partição quente), atraso do consumidor sob rajada (alerta de lag acima de 30 s, incidente acima de 5 min como ponto de partida), e o fechamento do lote diário (janela de tempo até cobrança).

## Erros comuns

- Gravar um `UPDATE contador = contador + 1` num banco relacional a 29.000/s; o `GROUP BY` sobre cliques brutos também não escala.
- Dizer "uso Kafka com exactly-once e pronto", sem tratar o produtor, o consumidor e o sumidouro como partes distintas.
- Agregar por tempo de processamento e achar que atraso de rede é irrelevante.
- Não separar número provisório de número de cobrança e deixar o painel divergir da fatura sem explicação.
- Deduplicar por ID de usuário logado: exige login e confunde recliques legítimos com repetição. O ID de impressão assinado resolve sem login.
- Aceitar `ad_id`, destino ou preço vindos do cliente sem assinatura, abrindo espaço para clique forjado.
- Ignorar chave quente ou propor salgar sem explicar como somar de volta e como manter a deduplicação.
- Apagar o evento bruto depois de agregar: sem ele não há reconciliação, nem disputa de cobrança, nem correção.

## Follow-ups do entrevistador

- **E se o Flink ficar fora uma hora?** → Os cliques seguem no Kafka (retenção de 7 dias); ao voltar, o job lê do último checkpoint e recupera. O painel fica defasado e o orçamento pode ultrapassar o limite no intervalo, por isso o serviço de orçamento aplica uma folga (margem de segurança) e o lote cobra o valor correto no fim.
- **Como evitar que um robô clique mil vezes?** → O token assinado limita a um clique contado por impressão (mesmo `click_id`); limitação de taxa por IP e dispositivo no coletor; velocidade e reputação de IP viram *flags* no evento; o lote aplica a decisão final e marca cliques inválidos sem apagá-los.
- **Como contar usuários únicos que clicaram?** → HyperLogLog por anúncio e janela para o painel (erro ~2%, poucos KB por sketch); contagem exata só no lote, para o que for cobrado.
- **E se precisarmos mudar a regra de contagem retroativamente?** → Reexecuta-se o lote sobre o Parquet com a regra nova e corrige-se o armazenamento analítico; a regra vive no código do lote e do Flink, versionada, e o resultado de cada rodada leva um `batch_run_id`.
- **Como escalar para 10x?** → Mais partições (planejadas com folga), mais tarefas do Flink, armazenamento analítico fragmentado por anunciante; o coletor é stateless e escala horizontalmente. Salgo mais chaves quentes antes de mudar o desenho.
- **Por que 302 e não 301?** → Com 301 o navegador guarda o redirecionamento e os cliques seguintes não passam pelo coletor, então não são contados.

## Ligações com o Atlas

- [Fundamentos de processamento de streams](../../assuntos/engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams.md): modelo de fluxo, estado e operadores que sustentam o agregador.
- [Janelas, watermarks e dados atrasados](../../assuntos/engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados.md): janela de evento de 1 minuto, tolerância e reemissão de totais corrigidos.
- [Estado, checkpoints e exatamente-uma-vez](../../assuntos/engenharia-de-dados-e-analitica/12-estado-checkpoints-e-exatamente-uma-vez.md): recuperação do Flink e sumidouros idempotentes.
- [Unificação de lote e stream](../../assuntos/engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream.md): as duas pistas (rápida e de verdade) e a reconciliação entre elas.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): `click_id` e estado de deduplicação com TTL.
- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): partição por `ad_id` e chave quente.
- [A ilusão do exactly-once](../../assuntos/sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md): por que o objetivo é efeito único, não protocolo único.
- [Abuso e fraude](../../assuntos/seguranca-por-design/18-abuso-e-fraude.md): cliques inválidos, sinais no evento e decisão final em lote.

## Referências

**Blogs**
- Uber Engineering, "Real-Time Exactly-Once Ad Event Processing with Apache Flink, Kafka, and Pinot" — https://www.uber.com/en-US/blog/real-time-exactly-once-ad-event-processing/ — embasa: pipeline de agregação em Flink com deduplicação por estado chaveado, janelas de 1 minuto, escrita transacional no Kafka com commit no checkpoint (2 min), UUID de registro como chave de idempotência (orçamento, Pinot, Hive), retenção de 3 dias do Kafka; o texto não descreve um job de reconciliação em lote, essa parte é escolha de projeto desta resposta.
- Educative, "Ad Click Aggregator System Design" — https://www.educative.io/blog/ad-click-aggregator-system-design — embasa: separação entre camada de painel (stream) e camada de cobrança (lote), deduplicação por ID estável com janela limitada, marca d'água com tolerância a atraso, rejeição de exactly-once global em favor de at-least-once + idempotência, sal de chaves quentes, limiares de reconciliação.

**Sites/guias de referência**
- Hello Interview, "Ad Click Aggregator" — https://www.hellointerview.com/learn/system-design/problem-breakdowns/ad-click-aggregator — embasa: requisitos e escala de referência, 302 no servidor, evolução batch → stream, partição por AdId, sal de chaves quentes, ID de impressão assinado com HMAC e cache de deduplicação, arquivamento em S3 com reconciliação diária em Spark.
- Apache Flink, "DataStream Connectors: Fault Tolerance Guarantees" — https://nightlies.apache.org/flink/flink-docs-stable/docs/connectors/datastream/overview/ — embasa: exactly-once exige fonte reprodutível e sumidouro transacional ou idempotente; `DeliveryGuarantee` no sink do Kafka.
