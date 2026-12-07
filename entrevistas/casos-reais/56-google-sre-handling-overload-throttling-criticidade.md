---
categoria: casos-reais
slug: google-sre-handling-overload-throttling-criticidade
titulo: "Google SRE: sobrecarga com throttling no cliente, criticidade e retry budgets"
empresa: "Google"
ano: 2017
dificuldade: senior
frequencia: alta
atlas: [resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks, escalabilidade-e-performance/13-balanceamento-de-carga]
---

# Google SRE: sobrecarga com throttling no cliente, criticidade e retry budgets

## Contexto e escala

O capítulo "Handling Overload" do livro *Site Reliability Engineering* (Google, 2017) descreve como serviços internos do Google tratam sobrecarga. O texto trabalha com exemplos, não com métricas de produção: um backend de 10.000 CPUs com cotas por cliente (Gmail 4.000, Calendar 4.000, Android 3.000, Google+ 2.000, demais usuários 500 CPU-segundos por segundo) e um datacenter com 100 tasks × 500 req/s = 50.000 QPS de teto. Esses números são ilustrações da fonte.

## O problema

Nenhum serviço tem capacidade infinita. Quando a demanda passa do que o backend serve, ele precisa continuar fazendo trabalho útil em vez de entrar em colapso. O capítulo pede que cada task continue servindo sem impacto significativo de latência "bem acima de 2x ou até 10x" da taxa provisionada, e que clientes e backends cooperem, porque a decisão local de um só lado não basta.

## Por que a solução óbvia falhou

A resposta ingênua é rejeitar no servidor, cada backend sozinho, e deixar o cliente retentar. Os problemas que a fonte descreve:

1. **Rejeitar custa.** Mesmo recusar uma requisição consome CPU; um backend muito sobrecarregado gasta o que tem em dizer "não".
2. **Retentativas multiplicam a carga.** Sem controle, a carga chega a "um pouco abaixo de 3x" no pior caso (cada requisição tentada até 3 vezes).
3. **Tudo é tratado igual.** Quando a rejeição ocorre sem distinção, um batch descartável pode ser servido enquanto uma consulta de usuário falha.

## Solução recomendada

O Google combina quatro mecanismos, de cliente a servidor.

**1. Throttling adaptativo no cliente.** Cada cliente guarda, numa janela de dois minutos, quantas requisições tentou (`requests`) e quantas o backend aceitou (`accepts`). Pode continuar enviando até `requests` ser K vezes `accepts`; o Google costuma preferir K = 2. A partir daí o cliente passa a rejeitar localmente parte das requisições, com probabilidade crescente. O capítulo traz a probabilidade como figura; a forma usual é `max(0, (requests − K·accepts) / (requests + 1))`, que reproduzo de memória, então a grafia exata é **inferência**. O efeito: quando o backend rejeita muito, o cliente reduz o tráfego antes mesmo de chegar à rede, poupando o custo de rejeitar.

**2. Criticidade propagada nas RPCs.** Toda requisição carrega um de quatro níveis: `CRITICAL_PLUS` (falha causa impacto sério visível ao usuário), `CRITICAL` (padrão de jobs de produção), `SHEDDABLE_PLUS` (padrão de batch, que pode tentar de novo em minutos ou horas) e `SHEDDABLE` (tráfego em que indisponibilidade parcial frequente e total ocasional é esperada). O nível acompanha a requisição pelas camadas, e o servidor rejeita primeiro os menos críticos: cada nível tem limiar de utilização próprio, e níveis mais altos têm limiares mais altos.

**3. Sinal de utilização no servidor.** A proteção por task se baseia em utilização (em geral CPU consumida dividida pelas CPUs reservadas, às vezes com memória). O sinal principal é o "executor load average": conta threads ativas (rodando ou prontas), suavizadas por decaimento exponencial; a rejeição começa quando passa do número de processadores da task. A fonte não descreve shedding baseado em fila neste capítulo.

**4. Retry budget e erros que dizem "não retente".** Por requisição, no máximo 3 tentativas; depois, o erro volta ao chamador. Por cliente, só se retenta enquanto a razão de retentativas for menor que 10%. Há dois erros distintos: "task sobrecarregada" (o cliente pode retentar em outro backend) e "sobrecarregado, não retente", usado quando grande parte do datacenter está sobrecarregada, para que o erro suba ao chamador em vez de se multiplicar pelas camadas.

```mermaid
flowchart LR
    U["Cliente"] -->|"requests vs accepts<br/>(janela de 2 min, K=2)"| T{"Passou de K x accepts?"}
    T -- "sim: rejeita localmente<br/>(com probabilidade)" --> E["Erro rápido, sem ir à rede"]
    T -- "não" --> S["Servidor"]
    S --> L{"Utilização acima do<br/>limiar da criticidade?"}
    L -- "sim, SHEDDABLE primeiro" --> R["Rejeita (task sobrecarregada)"]
    L -- "não" --> OK["Serve"]
    R --> B{"Retry budget<br/>(10% / 3 tentativas)?"}
    B -- "dentro" --> U
    B -- "estourou" --> ERR["Erro volta ao chamador"]
```

## Resultados

A fonte apresenta o resultado do retry budget: sem ele o crescimento de carga pode chegar a "um pouco abaixo de 3x"; com o orçamento de 10% por cliente, cai para "apenas 1,1x no caso geral". Esse é o único ganho quantificado no capítulo; ele não traz medições de produção do throttling adaptativo nem da criticidade. O capítulo cita a tática, mas não os ganhos em latência ou disponibilidade, e não os inventei.

## Lição reaproveitável

Padrão: **sobrecarga se trata nos dois lados, com orçamento**. O cliente se autolimita pela taxa de aceitação que observa; a requisição diz o quanto vale; o servidor corta o menos valioso primeiro; as retentativas têm teto (por requisição e por cliente) e o erro pode dizer explicitamente "não retente".

**Quando aplicar:** malhas de microsserviços com muitos clientes de um mesmo backend; cargas mistas (interativo e batch) competindo pela mesma capacidade; qualquer cadeia de chamadas em que retentativas multipliquem carga.

**Quando não aplicar:** sistemas pequenos, com um cliente só e capacidade folgada, em que o rate limit simples basta. A classificação de criticidade exige disciplina organizacional (**inferência**: sem consenso sobre o que é cada nível, tudo vira CRITICAL). Os números K=2, 10% e 3 tentativas são os do Google; calibre com a sua carga. Para exatidão financeira, não rejeitar silenciosamente: o erro precisa chegar ao usuário.

## Como usar numa entrevista

Cite em: "como proteger um serviço da sobrecarga", "retries sem derrubar o backend", "rate limiting no cliente vs no servidor", "como priorizar tráfego sob carga" e "projete uma API gateway resiliente".

Frase pronta: "O cliente tem que ser parte da solução: ele rastreia requests contra accepts numa janela de dois minutos e, quando passa de 2x, começa a rejeitar localmente. Cada requisição leva um nível de criticidade, e o servidor corta o menos crítico primeiro. Com orçamento de 10% de retries por cliente, o Google reduz a amplificação de quase 3x para cerca de 1,1x."

Aprofundamentos prováveis: por que o erro "não retente" existe; como a criticidade evita que batch derrube tráfego de usuário; diferença entre rate limit (cota) e adaptive throttling (reação ao que o backend aceita).

## Ligações com o Atlas

- [Falhas em cascata, sobrecarga e metaestabilidade](../../assuntos/resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md): como a sobrecarga se retroalimenta.
- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): o orçamento de retries como contenção.
- [Rate limiting como proteção](../../assuntos/resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao.md): cotas por cliente e o contraste com throttling adaptativo.
- [Load shedding](../../assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md): descartar o menos valioso primeiro.
- [Degradação graciosa e fallbacks](../../assuntos/resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks.md): o que servir quando não se pode servir tudo.
- [Balanceamento de carga](../../assuntos/escalabilidade-e-performance/13-balanceamento-de-carga.md): distribuição entre backends e sinais de utilização.
- Perguntas relacionadas: [Tempestade de retries](../incidentes/12-tempestade-de-retries.md), [Dependência externa lenta ou fora](../incidentes/11-dependencia-externa-lenta-ou-fora.md), [Circuit breaker](../conceituais/19-circuit-breaker.md).

## Referências

**Livros**
- Google SRE, *Site Reliability Engineering*, cap. 21 "Handling Overload" — https://sre.google/sre-book/handling-overload/ — embasa: K=2, janela de 2 min, quatro criticidades, retry budget de 10% e 3 tentativas, 3x para 1,1x, executor load average (fonte primária da empresa)
- Google SRE, *Site Reliability Engineering*, cap. 20 "Load Balancing in the Datacenter" — https://sre.google/sre-book/load-balancing-datacenter/ — embasa: subsetting, lame duck e relatório de utilização pelos backends como sinais que permitem ao cliente tirar carga de tasks em dificuldade

**Blogs**
- Marc Brooker (AWS), *Timeouts, retries and backoff with jitter*, Amazon Builders' Library, 2019 — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: contraponto de outra empresa (AWS): retries multiplicam por camada (243x em 5 camadas com 3 retries), limite de retries por token bucket no cliente, cuidado com circuit breakers
