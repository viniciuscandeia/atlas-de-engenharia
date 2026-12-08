---
categoria: incidentes
slug: fila-acumulando-consumer-lag
titulo: "A fila está acumulando mensagens e o consumer lag cresce: como investigar?"
dificuldade: senior
frequencia: media
atlas: [mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/16-operacao-e-dimensionamento-de-sistemas-de-filas, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas]
---

# A fila está acumulando mensagens e o consumer lag cresce: como investigar?

## Cenário

Um serviço de pedidos publica eventos `pedido.criado` num tópico Kafka com 12 partições. Um grupo de consumidores (`faturamento`, 6 instâncias) lê os eventos, chama uma API fiscal e grava no banco. Às 10h o alerta de "idade da mensagem mais antiga" dispara: o lag do grupo passa de 2 mil para ~220 mil mensagens e continua crescendo; clientes reclamam que a nota fiscal não chega. O tráfego de entrada é o normal do horário. A mesma pergunta vale para RabbitMQ ou SQS: "a profundidade da fila cresce". O raciocínio é o mesmo, muda o comando.

## Perguntas a fazer

- **O lag cresce, está estável ou está caindo?** A *taxa* de variação importa mais que o valor absoluto (ela diz se o consumidor está perdendo a corrida). Lag alto e caindo é recuperação; lag baixo e subindo é incidente.
- **O lag é uniforme ou concentrado em poucas partições?** Uniforme aponta para capacidade ou dependência lenta; concentrado aponta para chave quente, partição travada ou mensagem venenosa.
- **O que mudou?** Deploy do consumidor ou do produtor, nova versão do schema do evento, aumento de volume do produtor (campanha, reprocessamento), mudança na dependência (API fiscal lenta), reinício de nós.
- **Qual o prazo de negócio?** Se a nota fiscal precisa sair em 30 minutos, o lag se mede em tempo, e define quão agressiva é a mitigação.
- **A ordem importa?** Define se posso paralelizar além das partições ou pular mensagens.
- **Qual a retenção do tópico?** Se o lag, convertido em tempo, se aproxima da retenção, mensagens vão **expirar sem ter sido lidas**: perda de dados. Isso eleva a urgência.
- **O processamento é idempotente?** Define se reprocessar e reiniciar a partir de offset anterior é seguro.

## Mitigação imediata

1. **Conferir se há perda iminente**: lag em tempo versus retenção do tópico. Se o risco existir, aumentar a retenção do tópico agora (`kafka-configs.sh --alter --add-config retention.ms=...`) compra tempo sem tocar no consumidor.
2. **Se o gargalo é capacidade e há partições livres**: escalar o número de instâncias do grupo, **até o limite do número de partições** (mais consumidores que partições ficam ociosos). Com 12 partições, 6 instâncias podem virar 12.
3. **Se uma mensagem venenosa trava uma partição** (erro e retry infinito): desviar essa mensagem para uma *dead-letter queue* (DLQ), pular o offset e seguir; reprocessar depois da correção.
4. **Se a dependência está lenta ou fora**: *circuit breaker* e pausa controlada do consumo, em vez de martelar a API com retentativas. Pausar é melhor que falhar em loop (`consumer.pause()` nas partições afetadas).
5. **Parar de agravar**: se o produtor está inundando por erro (laço de republicação, reprocessamento acidental), pausá-lo ou limitá-lo.
6. **Priorizar**: se existe tráfego mais urgente que o resto, mover o mais crítico para uma fila/tópico próprio de alta prioridade, de modo que não espere atrás de backlog antigo.
7. **Declarar o que se aceita**: para dados de baixo valor (telemetria), *pular para o fim* (`--reset-offsets --to-latest`) é uma decisão legítima de negócio, tomada explicitamente e registrada. Para dados de valor (pedidos, pagamentos) **nunca** se descarta o backlog sem aprovação.

## Diagnóstico

Ponto de partida: o que o lag mede. Para cada partição, `lag = LOG-END-OFFSET − CURRENT-OFFSET`: quanto o grupo está atrás do fim do log. A documentação do Kafka mostra essas colunas na saída de `kafka-consumer-groups.sh --describe`.

```bash
# lag por partição, offset atual, fim do log, e quem consome cada partição
bin/kafka-consumer-groups.sh --bootstrap-server broker:9092 --describe --group faturamento

# membros ativos e atribuição de partições (--verbose mostra as partições de cada membro)
bin/kafka-consumer-groups.sh --bootstrap-server broker:9092 --describe --group faturamento --members --verbose

# estado do grupo: Stable, PreparingRebalance, Empty...
bin/kafka-consumer-groups.sh --bootstrap-server broker:9092 --describe --group faturamento --state
```

**Taxa de entrada versus taxa de saída** é a conta que organiza tudo: o lag cresce quando as mensagens produzidas por segundo superam as consumidas. No cenário, cada mensagem leva 120 ms (chamada à API fiscal) e cada instância processa uma por vez: 1 ÷ 0,12 ≈ 8,3 msg/s por instância, e 6 instâncias entregam ≈ 50 msg/s. Se o produtor publica 80 msg/s, o lag cresce 30 msg/s, ou 108 mil por hora, e em duas horas sai de 2 mil para ~220 mil. A conta mostra de imediato se a capacidade existe e quanto falta (aqui, 80 ÷ 8,3 ≈ 10 instâncias, abaixo das 12 partições).

```mermaid
flowchart TD
    A[Lag crescendo] --> B{Lag uniforme<br/>entre partições?}
    B -- concentrado --> C{Partição sem avanço<br/>de offset?}
    C -- sim, erro repetido --> D[Mensagem venenosa:<br/>DLQ e pular]
    C -- avança devagar --> E[Chave quente / skew]
    B -- uniforme --> F{Membros do grupo<br/>estáveis?}
    F -- rebalanceando --> G[Rebalance em loop:<br/>poll demorado, OOM, reinícios]
    F -- estáveis --> H{Tempo por mensagem<br/>subiu?}
    H -- sim --> I[Dependência lenta:<br/>banco, API, pool]
    H -- não --> J{Entrada subiu?}
    J -- sim --> K[Falta capacidade:<br/>escalar até nº de partições]
    J -- não --> L[Consumidor parado,<br/>ocioso ou poucas instâncias]
```

**Hipóteses em ordem de probabilidade, com o sinal que confirma cada uma:**

| # | Hipótese | Sinal / métrica que confirma |
|---|---|---|
| 1 | Dependência downstream lenta (banco, API) aumentou o tempo por mensagem | Latência p99 da dependência subiu; *throughput* por instância caiu sem mudar CPU; threads em espera de I/O; pool de conexões esgotado |
| 2 | Aumento de volume na entrada | Taxa de produção por tópico acima da média; pico alinhado à campanha ou a um reprocessamento |
| 3 | Rebalanceamentos frequentes | `--state` alterna `PreparingRebalance`/`Stable`; logs com "rebalance", "member left", `max.poll.interval.ms` excedido; instâncias reiniciando (OOM, probe de saúde falhando) |
| 4 | Mensagem venenosa em uma partição | `CURRENT-OFFSET` parado numa partição enquanto o fim do log avança; exceção idêntica repetida nos logs |
| 5 | Desbalanceamento de partições (chave quente) | Lag concentrado em 1–2 partições; distribuição de volume por chave muito desigual (um cliente grande) |
| 6 | Menos instâncias que o necessário ou consumidores ociosos | `--members --verbose`: instâncias com zero partições, ou 6 instâncias para 12 partições com CPU a 100%; consumidores > partições |
| 7 | Retentativas e reprocessamento multiplicando o trabalho | Taxa de erros e de retry alta; a mesma chave processada várias vezes; efeitos colaterais duplicados |
| 8 | Falha em *commit* de offset ou configuração de *fetch/poll* ruim | Erros de commit nos logs; `max.poll.records` alto com processamento lento por registro estourando o intervalo de poll |

O artigo da C# Corner lista essencialmente o mesmo conjunto de causas (capacidade insuficiente, processamento lento por registro, dependência saturada, desbalanceamento, consumidores ociosos, rebalanceamentos, retries) e recomenda observar, além do lag por partição, a **taxa de crescimento do lag**, a **idade do registro mais antigo não processado** quando há prazo de negócio, os registros por segundo, a frequência de rebalanceamentos, a taxa de erro e a latência do banco e dos serviços externos.

**Métricas que montariam o painel mínimo**: lag por grupo/tópico/partição (e em tempo), *throughput* de produção e de consumo, tempo de processamento por mensagem (histograma), taxa de erro/retry, número de membros e de rebalanceamentos, utilização de CPU/memória do consumidor, latência das dependências e uso do pool.

## Causas raiz comuns

- **Dependência downstream que ficou lenta** e nunca teve timeout curto nem *bulkhead*: cada mensagem passou de 20 ms para 2 s e a capacidade total caiu 100 vezes.
- **Processamento síncrono e unitário** (uma chamada de rede e uma escrita por mensagem), sem lote.
- **Número de partições subdimensionado**: o teto de paralelismo do grupo é o número de partições; escalar instâncias além disso não adianta.
- **Chave de particionamento ruim**: um cliente ou tenant grande concentra a maior parte do tráfego numa partição.
- **Rebalanceamento em loop**: processamento entre `poll()` maior que `max.poll.interval.ms`; o membro é expulso, o grupo reorganiza, ninguém consome durante a troca (e a atribuição estática ou cooperativa não foi configurada).
- **Mensagem venenosa sem DLQ**: o consumidor repete a mesma mensagem para sempre e a partição para.
- **Retentativas sem *backoff* nem limite**, que multiplicam a carga sobre uma dependência já doente (e a doença se retroalimenta).
- **Produtor com *burst*** (reprocessamento em lote, migração, campanha) sem *back pressure* nem isolamento por prioridade.
- **Deploy que mudou o formato do evento** e fez o consumidor falhar em desserialização (falha em loop em todas as partições).

## Solução recomendada

A decisão que defendo, depois da mitigação: **tratar o consumidor como um sistema com capacidade medida e proteções explícitas**, atacando a causa confirmada nesta ordem de preferência:

1. **Reduzir o custo por mensagem** antes de adicionar máquinas: processar em lote (agrupar escritas no banco, `bulk insert`), cachear dados de referência, tirar chamadas síncronas do caminho quando possível. É a mais barata e a que mais move a vazão.
2. **Alinhar paralelismo e partições**: dimensionar o número de partições para o pico projetado (por exemplo `ceil(pico_msg_s × tempo_por_msg_s / threads)`), com folga; aumentar partições exige cuidado porque muda a distribuição por chave e a ordem (só garantida dentro da partição). Se a ordem global por chave não importa para alguma etapa, paralelismo interno por *thread pool* é possível, mas o *commit* de offset só pode avançar quando todas as mensagens anteriores da partição estiverem concluídas.
3. **Proteger a dependência**: timeouts curtos, *circuit breaker*, retentativas com *backoff* exponencial e *jitter* e limite máximo, e *bulkhead* para que uma API lenta não consuma todas as threads. Falhas persistentes vão para **DLQ com metadados do erro**, não para repetição infinita.
4. **Idempotência**: o consumidor precisa tolerar reprocessamento (chave natural do evento ou tabela de deduplicação), porque a correção do incidente envolve reler mensagens e o Kafka entrega "pelo menos uma vez" no caminho normal. *Commit* de offset **depois** do processamento bem-sucedido.
5. **Estabilizar o grupo**: processar poucos registros por `poll` (`max.poll.records`) para caber em `max.poll.interval.ms`; só aumentar esse intervalo quando o processamento longo for legítimo; atribuição estática de membros e *cooperative rebalancing* para reduzir o custo de reinícios.
6. **Back pressure e priorização**: separar tópicos/filas por criticidade (nota fiscal separada de e-mail promocional) para que lote de baixa prioridade não atrase o crítico; limitar o produtor em *bursts*.
7. **Escalar horizontalmente (instâncias) só no fim**, e só depois de confirmar que o gargalo não está na dependência. Escalar consumidores sem corrigir o gargalo downstream pode **piorar** o problema (mais conexões, mais carga sobre a API ou o banco).
8. **Recuperar o backlog com cuidado**: depois da correção, o consumo atrasado terá carga acima do normal; aumentar a vazão temporariamente (instâncias extras, limites de taxa maiores na dependência combinados com o time dono) e acompanhar a *taxa de queda do lag* para estimar o tempo de recuperação (`lag / (consumo − entrada)`).

## Prevenção

- **Alertar na idade da mensagem mais antiga e na taxa de crescimento do lag**, não só no valor absoluto; SLO de "tempo de ponta a ponta" por fluxo (evento publicado até efeito concluído).
- **Alerta de lag convertido em fração da retenção** (por exemplo, 50% da retenção consumida) para evitar perda silenciosa.
- **Painel por consumidor** com tempo de processamento, erros, retries, rebalanceamentos e utilização do pool.
- **DLQ com alarme e processo de reprocessamento** definido; mensagens venenosas não podem bloquear partição.
- **Teste de carga e de capacidade**: capacidade do consumidor (msg/s por instância) conhecida; revisão de partições antes de campanhas; teste com dependência lenta injetada (*chaos*).
- **Contratos de evento versionados** e teste de compatibilidade no CI, para que mudança de schema não derrube o consumo.
- **Revisão periódica de chaves de particionamento** (distribuição de volume por chave).
- **Runbook**: comandos de `--describe`, escalar até o limite de partições, pausar, DLQ, quando é aceitável pular offsets e quem aprova.

## Erros comuns

- **Adicionar consumidores além do número de partições** e esperar mais vazão.
- **Escalar o consumidor sem olhar a dependência**, derrubando o banco ou a API.
- **Reiniciar tudo**: provoca rebalanceamento de grupo inteiro, zera caches locais e pode piorar o lag.
- **`--reset-offsets --to-latest` para "limpar" o problema** em dados que importam: é perda de dados disfarçada de correção. Além disso, exige que os consumidores estejam parados.
- **Aumentar `max.poll.interval.ms` por reflexo**, mascarando um processamento lento em vez de resolvê-lo.
- **Retentativas imediatas e infinitas** que viram tempestade.
- **Olhar o lag total e ignorar a distribuição por partição.**
- **Não distinguir lag (consumo) de profundidade de fila (broker)** e de idade da mensagem; no RabbitMQ/SQS usar profundidade, taxa de ack e idade da mensagem mais antiga.
- **Commit de offset antes de processar**, perdendo mensagens se o consumidor cair.

## Follow-ups do entrevistador

- **Tenho 12 partições e 24 instâncias. O que acontece?** → Doze ficam ociosas, porque cada partição é lida por no máximo um membro do grupo. O paralelismo útil é limitado pelo número de partições.
- **Como aumentar a vazão se a ordem por chave é obrigatória?** → Mais partições (com a chave preservando a ordem por chave), lotes por partição, processamento por chave em filas internas, mantendo o *commit* na ordem. Não dá para paralelizar dentro de uma chave.
- **Como sei quanto tempo falta para zerar o backlog?** → `lag ÷ (taxa de consumo − taxa de produção)`. Se a diferença for ≤ 0, o backlog nunca zera sem mais capacidade.
- **Uma partição está parada e as outras andam. O que faço?** → Olho os logs da instância dona dela, vejo se é mensagem venenosa (mesmo erro repetido), desvio para DLQ e sigo; depois corrijo a causa e reprocesso.
- **O lag subiu logo depois de um deploy do consumidor. E agora?** → Reverter primeiro; depois comparar tempo por mensagem, erros de desserialização, mudança de `max.poll.*`, nova chamada síncrona ou queda do pool. Rebalanceamento a cada reinício também alonga o lag.
- **Como garantir que reprocessar não duplica efeitos?** → Consumidor idempotente (chave de idempotência por evento, `upsert`, tabela de deduplicação) e efeitos externos com chave de idempotência.
- **Vale mais um tópico novo ou mais partições?** → Mais partições resolvem paralelismo, mas mudam a atribuição de chaves para partições (quebrando a ordem durante a transição); um tópico/fila separado por prioridade resolve isolamento. São problemas diferentes.

## Ligações com o Atlas

- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): por que o paralelismo é limitado pelas partições e como a chave afeta a ordem.
- [Retentativas no consumidor e mensagens venenosas](../../assuntos/mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas.md): backoff e como impedir que uma mensagem trave a partição.
- [Dead-letter queue e reprocessamento](../../assuntos/mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento.md): destino seguro de mensagens que falham e rotina de reprocesso.
- [Back pressure e controle de fluxo](../../assuntos/mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo.md): limitar o produtor quando o consumidor não acompanha.
- [Operação e dimensionamento de sistemas de filas](../../assuntos/mensageria-e-processamento-assincrono/16-operacao-e-dimensionamento-de-sistemas-de-filas.md): partições, retenção e métricas de lag.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): tornar seguro reler e reprocessar.
- [Observabilidade de dependências e processamento assíncrono](../../assuntos/observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono.md): idade da mensagem e tempo de ponta a ponta.
- [Leis de escalabilidade e teoria de filas](../../assuntos/escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas.md): por que a fila explode quando a utilização se aproxima de 100%.

## Referências

**Artigos/papers**
- C# Corner, "Kafka Consumer Lag: How to Find Out Why Your Consumers Are Falling Behind" — https://www.c-sharpcorner.com/article/kafka-consumer-lag-how-to-find-out-why-your-consumers-are-falling-behind — embasa: lista de causas de lag, métricas (taxa de variação, idade do registro mais antigo, rebalanceamentos), correções (paralelismo até o número de partições, lote, commit após sucesso, idempotência).

**Sites/guias de referência**
- Apache Kafka, documentação de operações (gerenciamento de consumer groups) — https://kafka.apache.org/42/operations/basic-kafka-operations/ — embasa: `kafka-consumer-groups.sh --describe`, colunas `CURRENT-OFFSET`/`LOG-END-OFFSET`/`LAG`, `--members`, `--state`, `--reset-offsets` (consumidores inativos, `--execute`).
- Dan Luu, coleção "post-mortems" — https://github.com/danluu/post-mortems — embasa: casos públicos de fila acumulada (a lista traz casos de CircleCI, Heroku e GitHub, sem leitura integral dos textos individuais) citados como exemplos do padrão.
