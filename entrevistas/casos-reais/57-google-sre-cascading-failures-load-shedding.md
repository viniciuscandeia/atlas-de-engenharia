---
categoria: casos-reais
slug: google-sre-cascading-failures-load-shedding
titulo: "Google SRE: falhas em cascata, load shedding e degradação graciosa"
empresa: "Google"
ano: 2017
dificuldade: staff
frequencia: alta
atlas: [resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas]
---

# Google SRE: falhas em cascata, load shedding e degradação graciosa

## Contexto e escala

O capítulo "Addressing Cascading Failures" do livro *Site Reliability Engineering* (Google, 2017) reúne causas, defesas e testes contra falhas que se alastram. Como no capítulo vizinho de sobrecarga, usa exemplos numéricos ilustrativos, não métricas de produção. Nada aqui é medição do Google em produção; os números são da fonte e servem como ordem de grandeza.

## O problema

"Uma falha em cascata é uma falha que cresce com o tempo por causa de retroalimentação positiva." A causa mais comum é sobrecarga; outras são esgotamento de recursos (CPU, memória, threads, descritores de arquivo) e indisponibilidade (crashes, health checks falhando, estado lame duck). Exemplo da fonte: se o cluster B cai, a carga do cluster A sobe de 1.000 para 1.200 QPS. Um serviço saudável a 10.000 QPS que começa a falhar a 11.000 não se recupera ao voltar a 9.000; se só 10% dos servidores estão saudáveis, a taxa precisa cair para cerca de 1.000 QPS. Gatilhos: morte de processo, atualização, rollout, crescimento orgânico, drenagem planejada, mudança no perfil de requisições.

## Por que a solução óbvia falhou

**Retentar e esperar.** Retentativas aumentam a carga sobre um sistema que já falha. A fonte mostra dois efeitos. Num backend com limite de 10.000 QPS por task, uma carga constante de 10.100 QPS gera retries que crescem 100, 200, 300 QPS a cada segundo. E, quando cada camada retenta, a conta se multiplica: se backend, frontend e JavaScript do cliente emitem cada um 3 retries (4 tentativas), uma ação do usuário pode gerar 64 tentativas (4³) no banco. O texto original no resumo do pesquisador diz "três retries em três camadas geram 64"; o número 64 é 4³, ou seja, 4 tentativas por camada (1 original + 3 retries).

**Filas longas.** Uma fila 10 vezes o número de threads, com 100 ms por requisição, faz uma requisição cheia levar 1,1 segundo: o servidor trabalha em requisições que o cliente já abandonou.

**Só adicionar capacidade.** O planejamento de capacidade reduz o risco mas "não previne totalmente" as cascatas, segundo a fonte.

## Solução recomendada

O capítulo prescreve um conjunto de defesas combinadas:

1. **Load shedding:** devolver HTTP 503 a requisições novas quando as em andamento passam de um limiar. Trocar a ordem da fila de FIFO para LIFO, ou usar CoDel, descarta as requisições improváveis de valer o processamento (as mais antigas, cujo cliente já desistiu).
2. **Filas curtas:** com tráfego estável, manter a fila em cerca de 50% do tamanho do pool de threads ou menos, para o servidor rejeitar cedo.
3. **Degradação graciosa:** reduzir o trabalho por requisição, por exemplo buscar num subconjunto em cache ou usar ranking menos preciso. Os modos degradados devem ser testados regularmente, porque caminhos sem uso tendem a quebrar.
4. **Deadlines propagados:** em vez de timeouts inventados por RPC, propague o prazo restante. Exemplo: prazo de 30 s, 7 s processando, a RPC de saída recebe 23 s. Cada etapa checa o tempo restante antes de fazer mais trabalho e propaga cancelamentos pela árvore de chamadas.
5. **Retry com disciplina:** sempre backoff exponencial randomizado; limite de retries por requisição; orçamento por servidor (a fonte sugere, por exemplo, 60 retries por minuto por processo); e **retry em uma camada só**, para não multiplicar.
6. **Partida lenta e cache frio:** causas incluem setup de conexão, JIT e cache vazio (novos clusters, volta de manutenção, restart). Mitigação: sobreprovisionar, distinguir caches de latência de caches de capacidade, subir a carga devagar para aquecer.
7. **Testar até quebrar:** carga crescente e em impulso até o componente falhar, verificando se ele volta ao normal e sai do modo degradado sem intervenção humana.

```mermaid
flowchart TD
    G["Gatilho: cluster B cai<br/>ou rollout, pico"] --> D["Carga desloca para A<br/>(1.000 para 1.200 QPS no exemplo)"]
    D --> O["A sobrecarrega: threads, memória, filas"]
    O --> R["Clientes retentam<br/>(retries multiplicam por camada)"]
    R --> O
    O -.->|"defesa 1"| LS["503 acima do limiar<br/>LIFO / CoDel, fila curta"]
    O -.->|"defesa 2"| GD["Degradação graciosa:<br/>menos trabalho por requisição"]
    R -.->|"defesa 3"| BR["Backoff randomizado, retry em<br/>uma camada, deadline propagado"]
    LS --> OK["A mantém vazão útil"]
    GD --> OK
    BR --> OK
```

## Resultados

O capítulo não apresenta ganho medido de produção; apresenta contas e exemplos de dimensionamento. Um deles: clusters que quebram a 5.000 QPS, com pico de 19.000 QPS, precisam de cerca de seis clusters para N+2. A fonte não informa percentuais de melhora de disponibilidade nem tempos de recuperação, e não os inventei.

## Lição reaproveitável

Padrão: **quando o sistema satura, pare de aceitar trabalho que não vai terminar**, e garanta que os mecanismos de defesa não sejam, eles mesmos, amplificadores. Aceite menos, mais cedo (503 acima do limiar, fila curta); gaste o trabalho em requisições com chance de dar certo (LIFO/CoDel, deadlines); degrade em vez de falhar; e tenha um único ponto de retry por cadeia.

**Quando aplicar:** qualquer sistema de múltiplas camadas com retries, filas e fan-out, principalmente em picos de carga, rollouts e perda de capacidade parcial.

**Quando não aplicar:** o 503 e o descarte de requisições não servem quando perder a requisição é inaceitável (pagamentos, escritas que precisam ser aceitas); lá use fila durável com backpressure e idempotência (**inferência**). LIFO só faz sentido se o cliente tem prazo curto; se o cliente espera por tempo ilimitado, descartar as velhas é injusto. E os números do exemplo (50% da fila, 60 retries/min) são sugestões da fonte, não limites universais.

## Como usar numa entrevista

Cite em: "o que acontece quando um serviço cai e a carga se redistribui", "retry storm", "como evitar falha em cascata", "load shedding vs rate limiting" e "como projetar timeouts numa cadeia de chamadas".

Frase pronta: "Cascata é retroalimentação positiva: a falha reduz capacidade, a carga vai para quem sobrou e os retries somam mais. Defendo em camadas: 503 acima de um limiar com fila curta, deadline propagado em vez de timeout fixo, backoff randomizado e retry em uma camada só. O Google mostra que três camadas com 3 retries cada, ou seja, 4 tentativas por camada, geram 4³ = 64 tentativas no banco."

Aprofundamentos prováveis: por que a recuperação exige carga bem abaixo do ponto de quebra (10.000 saudável, 11.000 quebra, 9.000 não recupera); como testar o modo degradado; diferença entre capacidade de latência e de cache frio.

## Ligações com o Atlas

- [Falhas em cascata, sobrecarga e metaestabilidade](../../assuntos/resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md): o mecanismo de retroalimentação e o estado metaestável.
- [Timeouts e propagação de prazos](../../assuntos/resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md): o exemplo de deadline de 30 s, 7 s e 23 s.
- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): backoff randomizado, limite e retry em uma só camada.
- [Circuit breaker](../../assuntos/resiliencia-e-tolerancia-a-falhas/07-circuit-breaker.md): outra forma de parar de chamar o que está falhando.
- [Load shedding](../../assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md): 503 acima do limiar, LIFO e CoDel.
- [Degradação graciosa e fallbacks](../../assuntos/resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks.md): menos trabalho por requisição.
- [Leis de escalabilidade e teoria de filas](../../assuntos/escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas.md): por que fila longa vira latência.
- Perguntas relacionadas: [Tempestade de retries](../incidentes/12-tempestade-de-retries.md), [Circuit breaker](../conceituais/19-circuit-breaker.md).

## Referências

**Livros**
- Google SRE, *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: definição, exemplos numéricos, load shedding, LIFO/CoDel, filas a 50%, deadlines, 64 tentativas, partida lenta e testes (fonte primária da empresa)
- Google SRE, *Site Reliability Engineering*, cap. 21 "Handling Overload" — https://sre.google/sre-book/handling-overload/ — embasa: retry budget e criticidade, que complementam as defesas do capítulo 22

**Blogs**
- Marc Brooker (AWS), *Timeouts, retries and backoff with jitter*, Amazon Builders' Library, 2019 — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: contraponto de outra empresa (AWS): 243x de amplificação em pilha de cinco camadas com 3 retries, retry em um único ponto, circuit breakers com comportamento modal
