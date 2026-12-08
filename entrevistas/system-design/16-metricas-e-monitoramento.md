---
categoria: system-design
slug: metricas-e-monitoramento
titulo: "Projete um sistema de coleta de métricas, monitoramento e alertas"
dificuldade: senior
frequencia: alta
atlas: [observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/09-pipeline-de-telemetria, observabilidade-e-operacao/10-dashboards-e-visualizacao-operacional, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima, observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo]
---

# Projete um sistema de coleta de métricas, monitoramento e alertas

## Pergunta

Projete uma plataforma interna de monitoramento (no estilo Prometheus, Datadog ou o ODS do Facebook): milhares de servidores e contêineres emitem métricas numéricas; engenheiros consultam gráficos em dashboards e recebem alertas quando algo quebra. O entrevistador procura: estimativa de ingestão, modelo de série temporal, pull versus push, banco de séries temporais com compressão e retenção em camadas, controle de cardinalidade e um desenho de alerta que não gere ruído nem morra junto com o que monitora.

## Esclarecimentos

**Requisitos funcionais**
- Coletar métricas numéricas (contadores, medidores, histogramas) com rótulos (`serviço`, `instância`, `região`, `status`).
- Armazenar e consultar séries temporais: agregações por rótulo, taxas, percentis, janelas.
- Dashboards com gráficos próximos do tempo real.
- Regras de alerta sobre consultas, com notificação para e-mail, chat e plantão (on-call).
- Retenção em camadas: dados brutos recentes, agregados para o histórico.

**Requisitos não funcionais**
- Escala: ~50 mil alvos (hosts, contêineres) e ~10 milhões de séries ativas.
- Ingestão de ~1 milhão de amostras/s sustentada.
- Consulta de dashboard em menos de 1 s para janelas recentes; avaliação de alerta com atraso de segundos.
- Alta disponibilidade **de escrita e de alerta**: o monitoramento precisa estar de pé quando o resto cai (mais confiável que o que monitora). Perder uma amostra ocasional é aceitável; perder a capacidade de alertar não é.
- Consistência eventual aceitável: dashboard com alguns segundos de atraso não é problema.

**Fora de escopo**: logs e traces (cito como sinais complementares), detecção de anomalia por aprendizado de máquina, APM por transação, multi-tenancy com cobrança.

## Estimativas

Premissas: 50.000 alvos × 200 séries = **10 milhões de séries ativas**; intervalo de coleta de 10 s.

- **Ingestão**: 10 M séries / 10 s = **1 M amostras/s**. Por dia: 1 M × 86.400 = **8,64 × 10¹⁰ amostras/dia** (~86 bilhões).
- **Bruto sem compressão**: amostra = timestamp (8 B) + valor (8 B) = 16 B → 1,4 TB/dia. Inviável de manter por muito tempo, e justifica compressão.
- **Com compressão específica de séries temporais**: timestamps por delta-de-delta e valores por XOR com o valor anterior chegam a ~1,4 byte/amostra; para dimensionar, uso **2 B/amostra** (conservador, vale também para blocos em disco). 8,64 × 10¹⁰ × 2 B ≈ **173 GB/dia**.
- **Retenção bruta**: 15 dias × 173 GB ≈ **2,6 TB**; com réplica 2: **~5,2 TB** em SSD.
- **Retenção longa (agregados)**: agregados de 5 min (min, max, soma, contagem = 4 valores por série por janela de 30 amostras): 8,64 × 10¹⁰ / 30 × 4 ≈ 1,15 × 10¹⁰ valores/dia × 2 B ≈ 23 GB/dia; 13 meses (~395 dias) ≈ **9 TB** em armazenamento de objetos. Cerca de 7x menor que o bruto no mesmo período, e barato.
- **Memória do bloco ativo**: as últimas horas ficam em memória (bloco de cabeça, protegido por log de escrita); assumindo ~3 KB por série ativa (premissa), 10 M × 3 KB = **~30 GB**, distribuídos entre os nós.
- **Nós de armazenamento**: assumindo ~100 mil amostras/s por nó (premissa), 1 M/s pede **10 shards**; com réplica 2, **20 nós**.
- **Consultas**: 5.000 espectadores simultâneos × 10 painéis atualizando a cada 30 s ≈ 1.700 consultas/s; 50.000 regras de alerta avaliadas a cada 30 s ≈ 1.700 consultas/s. Total **~3.400 consultas/s**, a maioria sobre janelas recentes e muitas repetidas, então um cache de resultados na frente do motor de consulta corta o tráfego de forma significativa.
- **Banda de ingestão**: 1 M amostras/s × ~50 B no protocolo de rede (nome, rótulos comprimidos, valor) ≈ **50 MB/s**; trivial.

## API

```
# Coleta (pull): o coletor lê o endpoint de cada alvo
GET http://<alvo>:<porta>/metrics
→ texto: nome{rótulo="v",...} valor     # contador, medidor, histograma

# Exceção para jobs curtos (push): gateway
POST /metrics/job/<job>/instance/<id>   → 202

# Consulta
GET /api/v1/query_range?query=<expr>&start=&end=&step=
  ex.: sum by (servico) (rate(http_requests_total{status=~"5.."}[5m]))
→ { séries: [ {rótulos, pontos:[[ts, valor]...]} ] }

# Regras de alerta (arquivo versionado, revisado em PR)
alerta: ErrosAltos
  expr:  taxa_de_erro_5m > 0.02
  for:   5m                       # histerese: só dispara se persistir
  rótulos: { severidade: pagina, equipe: pagamentos }
  anotações: { resumo, runbook_url, painel_url }

# Silêncio e reconhecimento
POST /api/v1/silences { matchers, início, fim, autor, motivo }
```

## Modelo de dados

Uma **série temporal** é identificada por **nome da métrica + conjunto de rótulos**; cada combinação única de valores de rótulo é uma série distinta. Cada ponto é `(timestamp, valor)`.

```
série      id = hash(nome + rótulos ordenados)
           rótulos: { __name__="http_requests_total", servico="checkout", instancia="i-42", status="500" }
amostra    (timestamp ms, valor float64)

armazenamento por nó (TSDB):
  bloco de cabeça (memória)  amostras das últimas ~2 h, com log de escrita (WAL) para recuperar após queda
  blocos imutáveis (disco)   janelas de 2 h → fundidas em janelas maiores; cada bloco tem
                             pedaços comprimidos (chunks) + índice invertido rótulo → séries
  índice invertido           (rótulo=valor) → lista de ids de séries; consulta = interseção de listas

camada longa (objeto)        blocos de 5 min e 1 h agregados (min, max, soma, contagem) por série
regras e alertas             regras como código (arquivo); estado de alerta (inativo, pendente, disparando)
```

Dois pontos de projeto que sustentam tudo: (1) a série é **append-only por tempo**, o que habilita compressão agressiva e escrita sequencial; (2) o **índice invertido por rótulo** permite responder `servico="checkout"` sem varrer séries.

## Solução recomendada

Um pipeline em camadas: **coletores por pull** com descoberta de serviço, **fila durável** como amortecedor, **TSDB particionado e replicado** com compressão e bloco de cabeça em memória, **retenção em camadas** com downsampling, **motor de consulta com cache**, e um **avaliador de alertas** separado do **gerenciador de alertas**.

```mermaid
flowchart LR
  SD[Descoberta de serviço<br/>lista de alvos] --> CO
  subgraph Coleta
    CO[Coletores shardados<br/>pull a cada 10 s]
  end
  AL[Alvos: /metrics] --> CO
  JC[Jobs curtos] -->|push| GW[Gateway]
  GW --> CO
  CO -->|lotes por série| Q[(Fila durável<br/>particionada por hash da série)]
  Q --> W[Escritores]
  subgraph TSDB shardado 10 x réplica 2
    W --> H[Bloco de cabeça<br/>memória + WAL]
    H --> B[Blocos de 2 h em SSD<br/>compactação]
  end
  B -->|downsampling 5 min e 1 h| OBJ[(Armazenamento de objetos<br/>retenção longa)]
  QS[Motor de consulta<br/>+ cache de resultados] --> H
  QS --> B
  QS --> OBJ
  DB[Dashboards] --> QS
  AV[Avaliador de regras<br/>a cada 30 s] --> QS
  AV -->|alertas pendentes e disparando| AM[Gerenciador de alertas<br/>agrupa, deduplica, inibe, silencia]
  AM --> N[Plantão, chat, e-mail]
  AV -.->|alerta sempre ativo: watchdog| EXT[Monitor externo independente]
```

**Fluxo de escrita**
1. A descoberta de serviço (orquestrador, registro DNS) mantém a lista de alvos. Cada **coletor** é dono de uma fatia dos alvos (hash consistente sobre o alvo), então a perda de um coletor redistribui a fatia.
2. A cada 10 s o coletor faz `GET /metrics`, adiciona rótulos (região, job), aplica **limite de série por alvo** e descarta o que excede, e envia **lotes** à fila durável, particionada por hash da série (todas as amostras de uma série vão à mesma partição, em ordem).
3. Os escritores consomem a fila e gravam no TSDB do shard dono da série, em **duas réplicas** (sem esperar consistência forte entre elas: o dado é de agregação, uma perda isolada é tolerável).
4. No nó: anexa ao **WAL**, atualiza o bloco de cabeça em memória e, a cada ~2 h, grava um bloco imutável comprimido em disco; blocos pequenos são fundidos em maiores em segundo plano; blocos além da retenção bruta são apagados.
5. Uma tarefa em lote produz **agregados** de 5 min e 1 h e os copia ao armazenamento de objetos.

**Fluxo de leitura**
1. Dashboards e o avaliador de regras chamam o **motor de consulta**, que quebra o intervalo pedido em pedaços e escolhe a camada: dados recentes do bloco de cabeça e dos blocos em SSD; intervalos longos do agregado (o gráfico de 90 dias não precisa de pontos de 10 s).
2. O motor consulta os shards dono das séries (usando o índice invertido), combina e agrega, e **cacheia** o resultado de intervalos fechados.

**Fluxo de alerta**
1. O **avaliador** roda cada regra a cada 30 s contra o motor de consulta. Uma regra com `for: 5m` passa por `pendente` e só então `disparando`, o que elimina oscilação (flapping).
2. Alertas disparando vão ao **gerenciador**, que **deduplica** (o mesmo alerta de dois avaliadores replicados vira um), **agrupa** (200 alertas de instâncias do mesmo cluster viram uma notificação), **inibe** (se "cluster inalcançável" dispara, silencia os alertas derivados) e **roteia** por equipe e severidade.
3. Um alerta **watchdog** sempre ativo é enviado a um monitor **externo e independente**: se o sinal parar, o próprio monitoramento está fora.

**Por que esta escolha**: pull dá controle central de taxa e de quem está vivo (um alvo que não responde é ele mesmo um sinal), simplifica descoberta e evita que um cliente mal comportado inunde o sistema; a fila isola picos e permite reprocessar; o armazenamento em blocos imutáveis comprimidos faz 1 M amostras/s caber em poucas dezenas de nós.

## Aprofundamentos

**1. Armazenamento e compressão de séries temporais**
- Escrever cada amostra como linha em banco relacional é inviável nessa taxa. Séries são append-only e regulares: o **delta-de-delta** dos timestamps é quase sempre zero (coleta a cada 10 s), cabendo em poucos bits (no trabalho do Facebook, cerca de 96% dos timestamps cabem em um único bit); valores de ponto flutuante vizinhos costumam ter bits iguais, então o **XOR** com o anterior gera longas sequências de zeros. Resultado publicado: ~1,37 byte por ponto contra 16 B sem compressão, redução de ~12x.
- Insight de produto no mesmo trabalho: usuários olham agregados e dados recentes, então **manter o bloco recente em memória** e aceitar perder uma amostra ocasional na escrita troca consistência por disponibilidade e latência. Esse sistema guardava 26 h em memória em duas réplicas de regiões diferentes.
- No disco, blocos imutáveis (janelas de 2 h) com WAL para o bloco de cabeça, e compactação em segundo plano que funde blocos em janelas maiores; retenção por tempo ou tamanho. O armazenamento local de um nó **não é replicado nem em cluster**, então a replicação por shard e o escoamento a armazenamento remoto fazem parte da arquitetura, não um detalhe.

**2. Cardinalidade: o assassino silencioso**
- Cada combinação única de rótulos é uma série nova. Um rótulo com ID de usuário, e-mail, URL com parâmetros ou ID de requisição multiplica as séries sem limite: memória do bloco de cabeça, tamanho do índice invertido e custo de consulta crescem junto.
- Defesas: (a) **limite de séries por alvo e por métrica** no coletor, rejeitando excesso e emitindo uma métrica de rejeição; (b) política: rótulos só com conjunto **limitado** de valores (status de HTTP, rota **templatizada** como `/pedido/{id}`, não a URL real); (c) orçamento de séries por equipe com alerta de crescimento; (d) alta cardinalidade vai para logs ou traces, não para métricas; (e) cuidado com **rotatividade de séries** (pods efêmeros criam séries novas o tempo todo): a série ativa é o que conta, mas o índice acumula.

**3. Pull versus push**
- **Pull** (escolhido): o coletor controla frequência e carga, detecta alvo morto (falha de coleta vira uma série `up = 0`), reutiliza a descoberta de serviço e não exige configuração no cliente. Limite: jobs curtos podem terminar antes de ser coletados, e alvos atrás de NAT/firewall são difíceis de alcançar.
- **Push**: o agente envia a um coletor; escala bem para ambientes dinâmicos e firewalls, mas a camada de ingestão precisa absorver qualquer pico e controlar abuso, e "silêncio" é ambíguo (morreu ou parou de enviar?).
- Meio-termo adotado: pull para serviços de longa vida; **gateway de push** só para jobs em lote; agente local por host quando a rede exige.

**4. Alertas que não geram ruído**
- Alertar em **sintomas** que o usuário sente (taxa de erro, latência alta, saturação) e deixar causas (CPU, disco) para dashboard de diagnóstico. Os "quatro sinais de ouro": latência (separando requisições com sucesso das que falham), tráfego, erros e saturação.
- Todo alerta que acorda alguém precisa ser **urgente, acionável e raro**: se a resposta for sempre mecânica, vira automação, não página. Cada alerta aponta para um runbook e para o painel.
- **Histerese** (`for: 5m`) contra flapping; **alertas por taxa de queima de SLO** (janela longa e curta combinadas) para pagar só quando o orçamento de erro está de fato em risco; agrupar, inibir e silenciar no gerenciador.
- O avaliador e o gerenciador rodam **replicados** (cada avaliador avalia as mesmas regras e envia ao gerenciador, que deduplica; os gerenciadores replicam silêncios e estado de notificação entre si), e o **watchdog** externo cobre a falha do próprio monitoramento.

## Trade-offs e gargalos

- **Resolução versus custo**: coleta a cada 10 s custa 6x mais armazenamento que a cada 60 s e pode não ser necessária para métricas lentas. Intervalo por job, e downsampling para a retenção longa. Perder picos curtos de CPU com amostragem grossa é o risco do outro lado.
- **Retenção versus consulta**: agregados de 5 min respondem rápido para 13 meses, mas perdem a granularidade (não se calcula um percentil exato a partir de médias; guardar **histogramas com buckets** agregáveis ou sketches, não médias de percentis).
- **Consistência versus disponibilidade na ingestão**: escrever em duas réplicas sem coordenação aceita pequenas divergências. Aceitável para métricas; inadequado se o mesmo dado alimentasse cobrança. Para cobrança, uso um pipeline à parte, exato e auditável.
- **TSDB próprio versus produto**: construir armazenamento de séries é caro; na prática eu usaria um TSDB existente (de código aberto, com armazenamento remoto de longo prazo) e discutiria apenas shard, réplica e camadas. A resposta de entrevista descreve por dentro o que ele faz.
- **Fila na frente do TSDB**: absorve picos e desacopla, mas adiciona latência de segundos e mais uma peça a monitorar; para dados que alimentam alerta em tempo real, o caminho curto (coletor direto ao shard com buffer local) é uma alternativa.
- **Consultas pesadas**: uma consulta sem limite sobre milhões de séries derruba o nó; impor limite de séries e de tempo por consulta, cache e isolamento do tráfego de alerta (prioridade) do tráfego de dashboard.
- **Gargalos reais**: cardinalidade e rotatividade de séries (memória e índice), consultas ad hoc caras e a avaliação de 50 mil regras. Todos têm mitigação local (limites, cache, regras pré-computadas e fragmentação do avaliador por equipe).

## Erros comuns

- Começar por "usa Prometheus/Grafana" sem estimar ingestão nem explicar o que acontece por dentro.
- Guardar métricas em banco relacional ou em um índice de busca de uso geral e não explicar o custo.
- Ignorar cardinalidade: aceitar `user_id` como rótulo.
- Retenção única e longa em SSD, sem downsampling nem camadas.
- Alertar em tudo que se pode medir (CPU 80%) em vez de sintomas e SLOs; alertas sem runbook.
- Sem histerese: página a cada oscilação.
- Não monitorar o monitor: se ele cai, ninguém sabe; faltou watchdog externo.
- Usar média de latência no lugar de percentis ou histogramas; calcular "p99 médio" combinando percentis de instâncias.
- Um único avaliador ou gerenciador de alertas como ponto único de falha.
- Alvo que some gerar "ausência de dados" sem alerta (tratar ausência como saudável).

## Follow-ups do entrevistador

- **Como lida com um alvo que para de responder?** → A coleta registra falha (série `up = 0`); regra de alerta sobre `up` por alguns ciclos, com inibição se o host inteiro caiu. Em push, o equivalente é alerta de **ausência de dados** por job.
- **Como calcular p99 corretamente entre instâncias?** → Cada instância expõe **histograma com buckets fixos** (contagens cumulativas); somam-se as contagens por bucket entre instâncias e estima-se o percentil no resultado. Média de p99 por instância está errada.
- **Como evitar explosão de cardinalidade?** → Limite por alvo no coletor, política de rótulos limitados, orçamento por equipe e alerta de crescimento; alta cardinalidade vai para logs e traces.
- **Como escalar o TSDB para 10x?** → Mais shards (hash da série), com migração por intervalos; separar nós de escrita e de consulta; empurrar mais histórico para o armazenamento de objetos.
- **Como alertar sem pagar a cada oscilação?** → `for` (histerese), alertas por taxa de queima de SLO, agrupamento e inibição, janelas de manutenção silenciadas.
- **E se o TSDB inteiro cair?** → Os coletores bufferizam na fila durável por horas; réplica em outra região atende consulta; o avaliador de alertas em modo reduzido e o watchdog externo avisam que o monitoramento está degradado.
- **Como dar visão multi-região?** → TSDB por região e uma camada de consulta federada (ou replicação de agregados para uma região central), em vez de enviar todo o bruto entre regiões.

## Ligações com o Atlas

- [Métricas: tipos, modelo e cardinalidade](../../assuntos/observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade.md): contador, medidor, histograma e o custo de cada rótulo.
- [Seleção de sinais de monitoramento](../../assuntos/observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento.md): quatro sinais de ouro e sintoma versus causa.
- [Pipeline de telemetria](../../assuntos/observabilidade-e-operacao/09-pipeline-de-telemetria.md): coleta, buffer, processamento e armazenamento de sinais.
- [Dashboards e visualização operacional](../../assuntos/observabilidade-e-operacao/10-dashboards-e-visualizacao-operacional.md): o que mostrar e como consultar sem derrubar o banco.
- [Princípios de alertas](../../assuntos/observabilidade-e-operacao/13-principios-de-alertas.md): alertas urgentes, acionáveis e raros.
- [Alertas baseados em SLO e taxa de queima](../../assuntos/observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima.md): janelas longa e curta para pagar só quando importa.
- [Monitoramento sintético e de caixa-preta](../../assuntos/observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta.md): sondas externas e o papel do watchdog.
- [Back-pressure e controle de fluxo](../../assuntos/mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo.md): a fila que protege o armazenamento contra picos de ingestão.

## Referências

**Artigos/papers**
- Pelkonen et al., "Gorilla: A Fast, Scalable, In-Memory Time Series Database" (VLDB 2015) — https://www.vldb.org/pvldb/vol8/p1816-teller.pdf — embasa: requisitos (2 bilhões de séries, 26 h em memória), delta-de-delta e XOR (~1,37 B por ponto), réplicas em regiões distintas, disponibilidade de escrita acima de consistência.

**Sites/guias de referência**
- Prometheus, documentação, "Storage" — https://prometheus.io/docs/prometheus/latest/storage/ — embasa: blocos de 2 h, bloco de cabeça com WAL, compactação, retenção, ~1–2 B por amostra, armazenamento local não replicado, escrita remota.
- Prometheus, documentação, "Metric and label naming" — https://prometheus.io/docs/practices/naming/ — embasa: cada combinação única de rótulos é uma nova série e o cuidado com rótulos de alta cardinalidade.
- Prometheus, documentação, "Alertmanager" — https://prometheus.io/docs/alerting/latest/alertmanager/ — embasa: deduplicação, agrupamento, inibição, silêncios, roteamento e alta disponibilidade em cluster.
- Google, *Site Reliability Engineering*, cap. "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: quatro sinais de ouro, sintoma versus causa, caixa-branca versus caixa-preta, alertas urgentes e acionáveis, cauda de latência.

**Blogs**
- Techinterview.org, "System Design Interview: Design a Metrics and Monitoring System (Prometheus)" — https://techinterview.org/system-design-metrics-monitoring-prometheus/ — embasa: roteiro de estimativa (hosts × métricas), pull versus push, fila de buffer, camadas de retenção com downsampling, avaliação de regras com histerese e supressão.
