---
categoria: incidentes
slug: tempestade-de-retries
titulo: "Retries em várias camadas amplificaram uma falha parcial: como conter a tempestade de retries?"
dificuldade: senior
frequencia: alta
atlas: [resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/12-load-shedding, apis-e-contratos/12-idempotency-keys, observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono]
---

# Retries em várias camadas amplificaram uma falha parcial: como conter a tempestade de retries?

## Cenário

Um banco de dados (ou um serviço interno) tem um soluço de 30 segundos: um *failover*, um pico de latência, 5% das requisições falhando. A pilha é: app móvel → gateway → serviço A → serviço B → banco. **Cada camada** tem "retry 3x" configurado, por boa vontade de quem a escreveu.

Resultado: cada requisição do usuário que falha no fundo da cadeia gera até 4 tentativas por camada. Em quatro camadas com retry, são 4⁴ = 256 tentativas no limite. A falha de 30 s vira uma indisponibilidade de 40 minutos, porque o banco, que poderia ter voltado em 30 s, passa a receber um múltiplo do tráfego normal e não consegue se recuperar. Mesmo depois que a causa original some, a carga de retries mantém o sistema derrubado (**falha metaestável**: o sistema fica preso num estado ruim que se sustenta sozinho).

## Perguntas a fazer

- **Qual é a razão entre requisições recebidas pela camada mais baixa e requisições originais do usuário?** Se for maior que 1,2–1,5 fora de incidente, há amplificação.
- **Quais camadas têm retry?** Cliente móvel, SDK, gateway, *service mesh*/proxy, biblioteca HTTP, código de negócio, consumidor de fila (reentrega).
- **Há *backoff* e *jitter*? Há limite de tentativas e orçamento de retries?**
- **As operações são idempotentes?** Se não, o retry duplica pedidos e cobranças.
- **A falha original já passou?** Se sim, o que mantém o sistema em baixo é a carga de retries (falha sustentada).
- **Os clientes se reconectam em massa?** (app móvel, WebSocket, consumidores de fila que reiniciam juntos).

## Mitigação imediata

Meta: **reduzir a carga de tentativas e permitir que o componente sobrecarregado se recupere**, não achar o culpado.

1. **Confirmar amplificação** (razão saída/entrada > 1; taxa de requisições no fundo muito acima do tráfego dos usuários) e declarar o incidente.
2. **Desligar ou reduzir retries por configuração dinâmica ou chave de desligamento**: levar para 0 ou 1 tentativa nas camadas intermediárias e deixar o retry só na borda (ou em nenhuma camada temporariamente). Esta é a ação de maior efeito.
3. **Descartar carga na entrada** (*load shedding*): o gateway responde 429/503 com `Retry-After` para uma parte das requisições (por exemplo, admitir 50% e subir gradualmente), o que dá fôlego ao fundo da cadeia. O livro de SRE do Google descreve a mesma tática como último recurso em *crash loops*: admitir uma pequena fração do tráfego, deixar estabilizar e subir aos poucos.
4. **Pausar o que não é urgente:** jobs em lote, reprocessamento, sincronizações, relatórios que concorrem pelo mesmo recurso.
5. **Não reiniciar tudo de uma vez:** reiniciar as instâncias zera caches e conexões e cria uma nova onda sincronizada de reconexões. Reinicie só instâncias travadas de fato (GC em espiral, *deadlock*) e em lotes pequenos.
6. **Retomar em rampa:** ao voltar, aumentar o tráfego em degraus (1%, 5%, 25%, 100%), observando erros e latência em cada degrau.
7. **Se um cliente específico é o gerador de carga** (um parceiro com laço de retry sem pausa), bloqueie ou limite esse cliente.

## Diagnóstico

Hipóteses em ordem de probabilidade:

1. **Retries aninhados multiplicam a carga.** Sinais: RPS no banco ou no serviço mais profundo várias vezes maior que o RPS na borda; histogramas de tentativas por requisição (`attempt=2,3,4` nos logs/traces); em traces, a mesma requisição de usuário aparece como dezenas de *spans* de chamada ao mesmo destino. O livro de SRE ilustra que 4 tentativas por camada em 3 camadas dão 64 tentativas no nível mais baixo (4³); a Amazon cita 243x em cinco camadas com três retries cada.
2. **Ausência de *backoff* e *jitter*: tentativas sincronizadas** em ondas. Sinais: gráfico de requisições com picos regulares nos mesmos intervalos (1 s, 2 s, 4 s...), "serrilhado" no RPS; CPU e conexões oscilando em fase.
3. **Timeout mal ajustado:** o chamador desiste antes do chamado, tenta de novo, e o chamado continua processando a tentativa anterior (trabalho duplicado, "órfão"). Sinais: o serviço profundo completa requisições com sucesso que ninguém mais espera; tempo no serviço B maior que o timeout configurado em A.
4. **Retry de erro não retentável** (4xx, erro de validação, erro de lógica). Sinais: lista de códigos de status que disparam retry inclui 400/409/422; mesma falha repetida identicamente.
5. **Reconexão em massa** (clientes, consumidores, conexões de banco) depois de um *failover* ou deploy. Sinais: pico de conexões novas por segundo; esgotamento de *file descriptors*/conexões; picos de login/handshake.
6. **A falha original continua** (um problema real não resolvido). Sinais: com os retries desligados, o erro persiste na taxa original (isso separa causa de amplificação).

Comandos e métricas:

```promql
# razão de amplificação: requisições que chegam ao fundo / requisições na borda
sum(rate(http_server_requests_total{service="db-proxy"}[1m]))
  / sum(rate(http_server_requests_total{service="gateway"}[1m]))

# parcela de requisições que são retentativas (se o cliente marca o número da tentativa)
sum(rate(http_client_requests_total{attempt!="1"}[1m]))
  / sum(rate(http_client_requests_total[1m]))

# conexões abertas / limite no banco
pg_stat_activity_count / pg_settings_max_connections
```

Painéis: RPS por camada empilhado, taxa de retries por camada e destino, latência p99 por camada, conexões ativas vs. limite, ocupação de filas, razão saída/entrada.

## Causas raiz comuns

- **Retry em todas as camadas** por padrão: cliente, SDK, malha de serviços, biblioteca, código de negócio.
- **Sem *backoff* exponencial ou sem *jitter*:** todas as tentativas chegam juntas.
- **Sem limite global de retries** (orçamento): cada requisição tem direito a N tentativas mesmo quando 100% estão falhando.
- **Retry em erros que não são transitórios** (4xx, falhas de lógica, sobrecarga explícita).
- **Retries em operações não idempotentes** sem chave de idempotência.
- **Timeouts desalinhados:** a camada de cima expira antes da de baixo.
- **Clientes que se reconectam em massa** após uma queda (estampida).
- **Reentrega de mensagens** (filas) configurada para tentar imediatamente e sem limite.

## Solução recomendada

A resposta defendida: **retry só em um ponto da pilha, com orçamento, *backoff* exponencial com *jitter*, prazos propagados e sinal explícito de "não tente mais" vindo de baixo.** Em detalhes:

1. **Decidir uma camada dona do retry** (normalmente a que tem mais contexto: a borda, ou o chamador direto de uma dependência instável). Todas as outras camadas falham rápido e propagam o erro. Este é o conselho do livro de SRE ("retentar só em uma camada sempre que possível") e da Amazon (retry em um único ponto para operações baratas).
2. **Orçamento de retries:** a razão entre tentativas extras e requisições originais é limitada (por exemplo, retries ≤ 10% das requisições, via *token bucket*: cada sucesso devolve frações de ficha, cada retry consome uma). Quando o orçamento acaba, a falha é devolvida ao chamador sem tentar de novo. Com falha total, a carga extra fica limitada a ~10%, não a 4x ou 256x. A Amazon descreve o *token bucket* no SDK; o livro de SRE cita um limite por servidor (exemplo de 60 retries por minuto) e um limite por requisição. A porcentagem de 10% é escolha de projeto, ajuste com a sua capacidade ociosa.
3. **Backoff exponencial com limite e com *jitter* completo:** `espera = aleatório(0, min(teto, base × 2^tentativa))`, por exemplo base 100 ms, teto 10 s, no máximo 3 tentativas. O *jitter* quebra a sincronização; sem ele os retries formam ondas (o livro de SRE e a Amazon dizem o mesmo).
4. **Retentar só o que é transitório e idempotente:** 5xx específicos, timeouts de rede, 429/503 com `Retry-After`. Nunca 4xx de validação. Operações que escrevem exigem **chave de idempotência** para o retry ser seguro.
5. **Prazos propagados (deadline):** cada requisição leva o prazo restante; ao esgotar, ninguém mais tenta e o trabalho é cancelado nos níveis abaixo. Evita o trabalho órfão.
6. **Sinal de sobrecarga que desliga retry:** o servidor devolve `503` + `Retry-After` (ou um código específico de "sobrecarga, não retente"); a camada de cima **respeita** e não tenta de novo, e o circuit breaker abre quando a taxa de erro passa do limiar. O livro de SRE recomenda distinguir erros retentáveis dos não retentáveis e devolver um status específico de sobrecarga.
7. **Proteção no servidor:** *load shedding* e limite de concorrência no serviço que é o gargalo, de modo que mesmo clientes mal comportados não o derrubem. Fila pequena e descarte do que já venceu.
8. **Reconexão controlada:** clientes que perdem conexão usam *backoff* com *jitter* e, quando possível, o servidor dita o ritmo (taxa de aceitação de conexões, tokens).

A comparação que justifica a escolha: "retry em toda parte" melhora a disponibilidade quando a falha é rara e isolada, mas piora até a indisponibilidade quando a falha é de capacidade. A solução acima mantém o ganho do caso comum (falhas transitórias de 1–2%) e limita o prejuízo do caso ruim (carga extra de, no máximo, o orçamento).

## Prevenção

- **Alertas:** razão de amplificação (saída/entrada) acima de 1,3; taxa de retries por camada acima de 10% da base; orçamento de retries esgotado; conexões no banco acima de 80% do limite; picos periódicos em RPS (assinatura de retries sincronizados).
- **Padrão da empresa:** biblioteca/*sidecar* compartilhado com retry, orçamento, *backoff* e *jitter* por padrão, e um verificador em CI/revisão de código que recusa `retry` sem limite.
- **Revisão de arquitetura:** desenhar o grafo de chamadas e marcar quem retenta; no máximo uma camada por caminho.
- **Teste de carga até a falha e depois dela:** derrubar um *backend*, verificar se a carga extra é limitada e se o sistema volta sozinho; testar clientes grandes quanto ao uso de *backoff*.
- **Teste de caos:** injetar 5% de falhas, 2 s de latência, e medir a razão saída/entrada.
- **Contratos de API:** documentar quais erros são retentáveis; `Retry-After` consistente.
- **Idempotência por padrão** nas APIs de escrita.
- **Exercícios de reinício em massa** (clientes/consumidores) para validar *jitter* de reconexão.

## Erros comuns

- Propor "aumentar o número de retries" ou "retry mais agressivo" para melhorar disponibilidade.
- Falar em *backoff* exponencial, mas **esquecer o *jitter***.
- Não limitar o total: *backoff* sozinho ainda deixa N × (tentativas) de carga e não impede a espiral.
- Ignorar que há retry escondido em bibliotecas, proxies e na malha de serviços.
- Retentar erros 4xx ou erros de lógica.
- Retentar escrita sem idempotência (pedido duplicado, cobrança em dobro).
- Reiniciar tudo de uma vez durante o incidente e gerar uma nova tempestade.
- Achar que o circuit breaker resolve tudo: sem orçamento e *backoff* nas camadas fora do disjuntor, ainda há amplificação (a Amazon observa que disjuntores são difíceis de testar e podem atrasar a recuperação, preferindo limites locais de retry).
- Focar na causa original (o banco) e deixar de separar "o que começou" de "o que sustenta".

## Follow-ups do entrevistador

- **Por que *backoff* exponencial sozinho não basta?** → Porque, sem aleatoriedade, os clientes que falharam juntos tentam juntos de novo (ondas). *Jitter* distribui as tentativas no tempo. E ainda é preciso limitar o total com um orçamento.
- **O que é um orçamento de retries e como você o dimensiona?** → Limite da fração de requisições que pode ser retentativa (ex.: 10% das requisições originais), implementado por *token bucket*. Dimensiona-se pela folga de capacidade do destino: se ele aguenta 20% a mais, o orçamento deve ficar bem abaixo disso.
- **Retry no cliente móvel também?** → Sim, mas com atenção: milhões de clientes sincronizados são a pior estampida possível. Use *jitter* amplo, teto de tentativas, respeito a `Retry-After` e, se possível, configuração remota para desligar o retry em incidente.
- **Como evitar retry duplicado entre camadas?** → Decida uma camada dona; as outras recebem configuração "0 retries" e só propagam o erro. Para a malha de serviços, desative o retry automático dos proxies onde a aplicação já retenta.
- **E o retry de mensagens em fila?** → Reentrega com atraso exponencial, número máximo de tentativas e *dead-letter queue*; consumidores idempotentes. Sem isso, uma mensagem "veneno" gira para sempre e consome capacidade.
- **Como o servidor se protege de clientes que ignoram tudo isso?** → *Load shedding* e limite de concorrência/taxa por cliente, devolvendo 429/503 baratos antes de gastar recurso caro.
- **Como saber que a falha ficou "presa" por causa dos retries?** → Quando a falha original acabou, mas o RPS no fundo continua várias vezes acima do tráfego dos usuários e cai ao reduzir os retries (teste: reduzir retries e observar a recuperação).

## Ligações com o Atlas

- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): fórmulas de *backoff*, *jitter* e critérios do que retentar.
- [Timeouts e propagação de prazos](../../assuntos/resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md): prazos decrescentes entre camadas para evitar trabalho órfão.
- [Idempotência (conceito)](../../assuntos/resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md): por que só operações idempotentes podem ser retentadas com segurança.
- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): chave de idempotência em APIs de escrita.
- [Circuit breaker](../../assuntos/resiliencia-e-tolerancia-a-falhas/07-circuit-breaker.md): parar de tentar quando o destino está doente.
- [Load shedding](../../assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md): proteção do servidor contra excesso de carga, inclusive de retries.
- [Observabilidade de dependências e processamento assíncrono](../../assuntos/observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono.md): métricas de amplificação por camada.

## Referências

**Livros**
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: amplificação (4 tentativas em 3 camadas = 64), *backoff* com *jitter*, limite por requisição e por servidor, retry em uma camada só, distinção entre erros retentáveis e não retentáveis, propagação de prazos, admitir fração do tráfego durante *crash loops*.

**Blogs**
- Amazon Builders' Library, "Timeouts, retries and backoff with jitter" — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: 243x em cinco camadas com três retries, *token bucket* de retries, retry em um único ponto, retries são "egoístas", idempotência, ressalvas sobre circuit breaker.
- Techinterview.org, "System Design: Circuit Breaker" — https://www.techinterview.org/post/3233465523/system-design-circuit-breaker/ — embasa: retries dentro do disjuntor com *backoff* exponencial e *jitter*, 3 a 5 tentativas, só erros transitórios, cuidado com não idempotentes.

**Sites/guias de referência**
- Dev Atlas, "Production Engineering" — https://atypicalesper.github.io/dev-atlas/engineering/08-system-design/03-sde3-senior-topics/02-production-engineering — embasa: exemplo de *backoff* de 100 a 1600 ms com *jitter* e chave de idempotência para pagamentos (a página não trata de tempestade de retries diretamente).
- Dan Luu, *post-mortems* (coletânea) — https://github.com/danluu/post-mortems — embasa: catálogo de incidentes públicos de falha em cascata e sobrecarga por reconexão/retries (ex.: entradas sobre Slack e Spotify); só a lista foi lida, não os postmortems individuais.
