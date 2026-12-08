---
categoria: incidentes
slug: latencia-p99-sobe-media-nao
titulo: "A latência p99 subiu mas a média não: como você investiga a cauda?"
dificuldade: senior
frequencia: media
atlas: [escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas, escalabilidade-e-performance/05-profiling/03-flame-graphs-leitura-e-variacoes, escalabilidade-e-performance/05-profiling/04-tempo-fora-da-cpu-contencao-e-es, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade]
---

# A latência p99 subiu mas a média não: como você investiga a cauda?

## Cenário

O painel do serviço de checkout mostra, desde ontem, a latência média estável em 85 ms e o p50 em 60 ms. O p99, porém, saiu de 400 ms para 3,2 s. Nenhum alerta de média disparou; quem percebeu foi o suporte, com clientes dizendo que "às vezes trava". O volume é de 2.000 requisições/s, então 1% são 20 requisições por segundo, mais de 1.700.000 por dia, muita gente para ser "ruído".

A pergunta testa se o candidato entende que **a média esconde a cauda**, sabe **segmentar** a distribuição para achar o que é diferente nas requisições lentas e conhece as causas típicas de latência intermitente (pausas, filas, contenção, timeouts, dependência lenta).

## Perguntas a fazer

- **O p99 subiu de forma contínua ou em picos?** Picos periódicos (a cada minuto, a cada hora) apontam para GC, cron, compactação, expiração de cache ou renovação de conexão. Elevação contínua aponta para saturação ou degradação de dependência.
- **A cauda é de todas as instâncias ou de uma?** Um nó ruim (disco, vizinho barulhento, cache frio) sobe o p99 do conjunto sem mexer na média.
- **A cauda é de todos os endpoints, de um deles, ou de um recorte de usuários?** Tenant com dado enorme, região, versão de cliente.
- **A latência é medida como? Histograma ou média de percentis?** Não se pode calcular o p99 do conjunto fazendo a média dos p99 de cada instância; agregue histogramas.
- **Quantas requisições entram no percentil?** Com poucas amostras por janela, o p99 oscila sem significar nada. Confirme que o p99 alto se repete com volume suficiente.
- **Mudou algo?** Deploy, flag, tamanho de pool, versão de runtime, política de escala, dependência nova.
- **O p99 alto é parecido com algum número redondo?** Muitas requisições lentas com exatamente 1 s, 3 s ou 30 s são *timeouts*, não lentidão; o valor está escrito em uma configuração.
- **Qual a latência das requisições com erro?** O SRE Book recomenda separar a latência de sucesso da de erro: um erro lento entra na cauda e um erro rápido a esconde.

## Mitigação imediata

A cauda raramente derruba o serviço; o impacto é irritação, abandono de carrinho e *timeouts* em cascata para quem chama. Mitigue de forma reversível e barata:

1. **Se a cauda vem de um nó**, retire-o do balanceador (ou use ejeção de *outliers* no proxy). `kubectl cordon <nó>` e `kubectl delete pod <pod>` para reagendar. Isso resolve a maioria dos casos de "uma máquina ruim".
2. **Se coincide com um deploy ou flag**, reverta.
3. **Se o gatilho é um job em lote** concorrendo (backup, reindexação, relatório), pause-o ou mova-o para outra janela ou outro nó.
4. **Se há fila de saturação** (utilização do pool ou das CPUs acima de ~70–80%), adicione capacidade; filas crescem de forma não linear com a utilização.
5. **Reduza o dano ao cliente:** baixe o *timeout* da dependência lenta e responda com *fallback* em vez de esperar 30 s; ative cache servido-defasado se existir.
6. Registre o horário e a ação para correlacionar com o gráfico.

## Diagnóstico

Ideia central: **a requisição lenta é diferente da rápida em alguma dimensão**. O trabalho é achar a dimensão. Sequência:

**1. Confirmar e dimensionar.** Histograma por rota (`histogram_quantile(0.99, sum by (le, route) (rate(http_request_duration_seconds_bucket[5m])))`), comparado com a semana anterior. Veja também p99.9; se ele explodiu e o p99 não, é um fenômeno mais raro. Compare a latência de sucesso com a de erro.

**2. Segmentar a cauda.** Pegue as 100 requisições mais lentas da última hora (amostragem de *traces* orientada por latência, ou logs com duração) e tabule por instância, rota, tenant, região, versão do cliente, tamanho do payload, horário. A dimensão em que as lentas se concentram aponta o caminho.

**3. CPU ocupada ou espera?** Regra do artigo da OpenResty: com CPU alta e p99 alto, o tempo vai em computação (*on-CPU*: flame graph de CPU, regex com *backtracking*, GC, algoritmo O(n)); com CPU baixa e p99 alto, o tempo vai em espera (*off-CPU*: I/O, lock, pool, dependência, fila de escalonamento). Ferramentas: flame graph de CPU, perfil *off-CPU* (por exemplo com eBPF), `jstack` ou *thread dump* mostrando threads em `WAITING`/`BLOCKED`.

**4. Hipóteses por probabilidade e o sinal que as confirma.**

| # | Hipótese | Sinal |
|---|---|---|
| 1 | **Pausas de GC / runtime** | Picos periódicos; log de GC com pausas longas; p99 correlaciona com contagem e duração de coleta; a cauda some quando se aumenta o heap ou se muda o coletor |
| 2 | **Fila por utilização alta** (teoria de filas) | Utilização do pool/CPU acima de 70–80%; fila crescendo; p50 estável e p99 subindo é a assinatura clássica de fila |
| 3 | **Contenção** (lock, pool de conexões, thread pool) | Threads bloqueadas, tempo de espera por conexão do pool, latência alta com CPU baixa |
| 4 | **Dependência com cauda própria** | Spans filhos mostram p99 do banco/serviço externo igual ao p99 do serviço; o *fan-out* amplifica |
| 5 | **Timeout e retentativa** | Concentração de latências em um valor fixo (1 s, 3 s) igual ao *timeout* configurado |
| 6 | **Nó ou vizinho ruim** | A cauda se concentra em uma instância; `iostat -x 1` com `await` alto; *CPU steal* em `vmstat` |
| 7 | **Cache frio / expiração simultânea** | Picos coincidem com TTL; taxa de acerto cai antes do pico; *stampede* |
| 8 | **Rede** | Retransmissões TCP (`ss -ti`), perda de pacote, DNS lento; atrasos de múltiplos fixos (por exemplo 200 ms) em conexões específicas, achado com captura de pacotes seletiva |
| 9 | **Cliente ou payload** | A cauda segue o tamanho do payload ou um app/versão específico |

**5. Provar a causa.** Mude uma coisa e veja a cauda responder: retirar o nó, aumentar o heap, subir o pool, desligar o job. Reamostre o perfil depois de cada otimização, porque o ponto quente muda.

**Por que o fan-out torna a cauda importante.** Se uma requisição do usuário depende de 100 chamadas paralelas e cada uma é lenta com probabilidade de 1%, a chance de pelo menos uma ser lenta é 1 − 0,99¹⁰⁰ ≈ 63%. O "1%" de cada serviço vira "63%" do que o usuário vê. É o argumento do artigo *The Tail at Scale* para tratar a cauda como requisito de projeto, e não como detalhe.

## Causas raiz comuns

- Pausas de coleta de lixo por heap mal dimensionado ou alocação em excesso.
- Serviço operando perto da saturação: pequenas variações de chegada geram filas longas.
- *Connection pool* ou *thread pool* pequeno demais, com requisições esperando em fila.
- Falta de `keepalive` com o *upstream*, abrindo uma conexão TCP por requisição (o artigo da OpenResty relata ganho de 3,48x de vazão ao corrigir isso).
- Chamada síncrona bloqueando o *event loop* (I/O bloqueante em runtime assíncrono).
- Instância "doente" (disco degradado, memória em *swap*, vizinho barulhento) que continua no balanceador porque passa no *health check*.
- *Timeout* alto demais com retentativa: a requisição lenta espera o timeout inteiro e tenta de novo.
- Expiração em massa de cache seguida de *stampede* no banco.
- Consulta com plano ruim para um subconjunto de parâmetros (cliente com dado muito grande).

## Solução recomendada

**Decisão**: tratar a cauda como um problema de **segmentação e causa**, com este fluxo: (1) medir com **histogramas** agregáveis e alertar no p99 por SLO; (2) **segmentar** as requisições lentas por instância, rota, tenant e etapa até achar a dimensão que as diferencia; (3) separar **on-CPU de off-CPU** para escolher a ferramenta; (4) **corrigir na causa** (GC, pool, nó, consulta, timeout); (5) só depois, usar técnicas **tail-tolerant** como camada de defesa.

```mermaid
flowchart TD
    A[p99 sobe, média estável] --> B[Histogramas por rota e instância<br/>confirmar volume e repetição]
    B --> C[Pegar as requisições mais lentas<br/>e segmentar por dimensão]
    C --> D{Concentra em quê?}
    D -- uma instância --> E[Ejetar nó, investigar disco/vizinho]
    D -- um tenant ou payload --> F[Consulta ou algoritmo dependente do dado]
    D -- horários periódicos --> G[GC, cron, TTL de cache, compactação]
    D -- difuso --> H{CPU alta?}
    H -- sim --> I[Flame graph de CPU: regex, GC, O n]
    H -- não --> J[Off-CPU: lock, pool, I/O, dependência]
    E --> K[Corrigir causa e reamostrar]
    F --> K
    G --> K
    I --> K
    J --> K
    K --> L[Defesa em profundidade:<br/>timeouts, hedging com limite, bulkhead, SLO de p99]
```

**Defesa em profundidade (camada, não substituto da causa):**

- **Timeouts e orçamento de latência** menores que o prazo do cliente, propagados na cadeia, para uma chamada lenta não segurar o resto.
- ***Hedged requests***: se uma réplica não responde dentro do p95 esperado, enviar a mesma requisição a outra e usar a primeira resposta. É uma das técnicas descritas pela literatura de sistemas *tail-tolerant*. Só vale para operações **idempotentes** e com limite global (por exemplo, no máximo 5% de requisições duplicadas), senão dobra a carga na hora errada.
- **Bulkheads** (pools separados por dependência) e **ejeção de outliers** no balanceador.
- **Reduzir o fan-out** e a profundidade da cadeia; aceitar resposta parcial ("boa o suficiente") quando o produto permite.

**Exemplo aplicado ao cenário:** a tabulação mostra que 92% das requisições acima de 2 s vêm do pod `checkout-7` e que o `iostat -x 1` naquele nó mostra `await` de 400 ms. A mitigação é retirar o pod e o nó; a correção é substituir o volume degradado e acrescentar ejeção de outliers (por taxa de erro e latência) ao balanceador, que mascarava o nó porque o `health check` só testava "responde 200".

## Prevenção

- **SLO de latência por percentil** (p99 < 800 ms em 99% das janelas de 5 min) com alerta por taxa de queima. Média não entra em SLO de latência.
- **Histogramas** com *buckets* adequados à faixa esperada; nunca média de percentis. Cuidado com cardinalidade ao adicionar rótulos como `instance` e `route`.
- **Painel de cauda por instância e por rota**, e *traces* com amostragem que reservem as lentas.
- **Health checks que medem latência** e ejeção automática de outliers.
- **Testes de carga** que medem p99 com carga de chegada aberta (taxa fixa de requisições, e não um número fixo de clientes que desacelera junto com o sistema, o que esconde a cauda, o chamado *coordinated omission*).
- **Limites de utilização:** capacidade planejada para operar abaixo de ~60–70% no pico.
- **Revisão de timeouts e retentativas** a cada nova dependência.

## Erros comuns

- Monitorar só a média ou o p50; ou calcular o "p99 global" como média dos p99 por instância.
- Olhar o p99 sem confirmar volume amostral suficiente, caçando ruído estatístico.
- Otimizar sem separar *on-CPU* de *off-CPU*, abrindo flame graph de CPU para um problema de espera.
- Aumentar o *timeout* ou as réplicas sem saber a causa.
- Aplicar *hedging* sem limite e sem idempotência, causando carga duplicada ou efeito duplicado.
- Teste de carga em laço fechado, que produz p99 otimista.
- Ignorar o fan-out: um serviço com p99 "aceitável" pode ser inaceitável para quem o chama 100 vezes por requisição.
- Tratar picos periódicos como "aleatórios" em vez de buscar o relógio (cron, TTL, GC).

## Follow-ups do entrevistador

- **Por que a média não sobe?** → Os 1% lentos entram com peso pequeno: 99 requisições a 60 ms e uma a 3.000 ms dão média de ~89 ms (a média quase não mexe), mas o p99 cai exatamente na lenta. A distribuição de latência tem piso e não tem teto.
- **Posso alertar em média de p99?** → Não. Percentis não se agregam por média. Agregue os histogramas (somando os *buckets*) e calcule o percentil sobre a soma.
- **Quando usar hedged requests?** → Operações de leitura idempotentes, com réplicas disponíveis, cauda causada por variabilidade transitória (GC, vizinho) e não por saturação geral; com limite de duplicação e cancelamento da requisição perdedora.
- **Hedging resolve se o serviço está saturado?** → Não, piora: adiciona carga a um sistema já em fila. Primeiro retire a causa ou adicione capacidade.
- **Como distinguir GC de contenção?** → GC tem pausas periódicas visíveis no log de coleta e afeta todas as requisições naquele instante; contenção correlaciona com concorrência e aparece nos *thread dumps* como threads bloqueadas no mesmo monitor ou pool.
- **O p99 subiu só no teste de carga.** → Verifique laço aberto versus fechado, cliente gerador saturado, aquecimento (JIT, cache) e ambiente comparável.

## Ligações com o Atlas

- [Latência, percentis e cauda](../../assuntos/escalabilidade-e-performance/02-latencia-percentis-e-cauda.md): por que percentis, o efeito do fan-out e como agregar.
- [Leis de escalabilidade e teoria de filas](../../assuntos/escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas.md): fila não linear com a utilização.
- [Flame graphs](../../assuntos/escalabilidade-e-performance/05-profiling/03-flame-graphs-leitura-e-variacoes.md): ler onde a CPU gasta tempo.
- [Tempo fora da CPU, contenção e E/S](../../assuntos/escalabilidade-e-performance/05-profiling/04-tempo-fora-da-cpu-contencao-e-es.md): achar a espera quando a CPU está ociosa.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): picos de cauda ao expirar cache.
- [Timeouts e propagação de prazos](../../assuntos/resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md): orçamento por chamada e cadeia.
- [Bulkhead e isolamento de recursos](../../assuntos/resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos.md): conter a lentidão de uma dependência.
- [Métricas: tipos, modelo e cardinalidade](../../assuntos/observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade.md): histogramas e o custo de rótulos.

## Referências

**Livros**
- Beyer et al., *Site Reliability Engineering*, cap. "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: média esconde a cauda (exemplo de 1% das requisições a ~5 s com média de 100 ms), histogramas, latência de sucesso separada da de erro.
- Beyer et al., *Site Reliability Engineering*, cap. "Effective Troubleshooting" — https://sre.google/sre-book/effective-troubleshooting/ — embasa: hipótese-teste, bisseção, perguntar "o quê, onde, por quê".

**Artigos/papers**
- Dean e Barroso, "The Tail at Scale" (página oficial do artigo) — https://research.google/pubs/the-tail-at-scale/ — embasa: manter a cauda baixa fica mais difícil com escala e utilização; sistemas *tail-tolerant*; técnicas que reaproveitam recursos de tolerância a falhas. A conta do fan-out (63%) é cálculo próprio a partir da premissa de 1% de lentidão por chamada.

**Blogs**
- OpenResty, "P99 latency" — https://blog.openresty.com/en/p99-latency/ — embasa: média esconde picos, CPU alta × baixa para separar *on-CPU* de *off-CPU*, causas concretas (regex, falta de `keepalive`, I/O bloqueante, GC), captura de pacotes seletiva, reamostrar após cada otimização.

**Sites/guias de referência**
- Brendan Gregg, "The USE Method" — https://www.brendangregg.com/usemethod.html — embasa: utilização, saturação e erros por recurso; saturação como fila.
