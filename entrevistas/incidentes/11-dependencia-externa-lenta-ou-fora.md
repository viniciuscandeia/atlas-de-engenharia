---
categoria: incidentes
slug: dependencia-externa-lenta-ou-fora
titulo: "Uma API de terceiros ficou lenta e derrubou seu serviço: timeouts, circuit breaker e bulkhead"
dificuldade: senior
frequencia: alta
atlas: [resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks, observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono]
---

# Uma API de terceiros ficou lenta e derrubou seu serviço: timeouts, circuit breaker e bulkhead

## Cenário

Seu serviço de checkout chama um provedor externo (cálculo de frete, antifraude, envio de SMS). Às 14h10 o provedor passa de 80 ms para 25 s de latência, sem devolver erro. Em poucos minutos:

- a latência p99 do *seu* serviço salta de 300 ms para 30 s;
- o pool de threads (ou de conexões) fica 100% ocupado e a fila cresce;
- o balanceador começa a devolver 503/504; o health check falha e as instâncias são reiniciadas;
- até as telas que **não** usam o provedor (login, listagem de produtos) ficam fora do ar.

Uma dependência não crítica degradou e levou junto o serviço inteiro. É a falha em cascata clássica: o provedor lento não é o problema, ele é o gatilho. O problema é que o seu serviço **espera sem limite** e **compartilha recursos** entre o que é crítico e o que não é.

## Perguntas a fazer

- **Lento ou fora?** Latência alta sem erro (pior, pois prende threads) ou erro rápido (5xx, conexão recusada)?
- **Para quais fluxos essa dependência é crítica?** O checkout precisa dela para fechar o pedido ou dá para seguir sem ela (frete estimado, antifraude em modo assíncrono)?
- **Existe um timeout configurado?** Qual? Cobre conexão, TLS e leitura?
- **Existe retry?** Em quantas camadas (cliente HTTP, biblioteca, gateway, chamador)?
- **Os recursos são compartilhados?** Um único pool de threads/conexões para todas as chamadas externas?
- **O provedor tem página de status, SLA e canal de contato?** Há uma alternativa (segundo provedor, cache de respostas)?
- **O que mudou?** Nosso deploy, nosso tráfego (campanha), ou só o provedor?

## Mitigação imediata

Meta: **recuperar o que não depende do provedor e parar a sangria**, sem esperar o provedor voltar nem achar a causa raiz.

1. **Confirmar a hipótese em 2 minutos** (ver Diagnóstico) e declarar o incidente.
2. **Cortar a dependência do caminho crítico:** acione a chave de desligamento (feature flag) do recurso que usa o provedor e sirva o *fallback* (frete tabelado, antifraude assíncrono, fila para envio posterior). É a ação de maior alavanca.
3. **Se não houver flag:** reduza o timeout da chamada (configuração dinâmica) para algo próximo do p99 normal, por exemplo 1–2 s, e abra o circuit breaker manualmente (ou bloqueie a rota no gateway) para falhar rápido.
4. **Parar de reiniciar instâncias em loop:** se o health check depende da dependência, desabilite essa verificação (a recomendação do livro de SRE do Google é separar a saúde do processo da saúde do serviço); reiniciar sob carga só joga mais tráfego nas instâncias restantes.
5. **Descartar carga:** limite a taxa na borda e responda 503 rápido para o excedente (*load shedding*); pause jobs em lote que usam o mesmo pool.
6. **Escalar com cuidado:** adicionar instâncias ajuda se o gargalo é capacidade, mas aqui as threads estão presas esperando; mais instâncias apenas aumentam o número de conexões abertas contra o provedor já degradado.
7. **Comunicar:** status interno e, se necessário, para clientes; abrir chamado com o provedor.

## Diagnóstico

Hipóteses em ordem de probabilidade, com o sinal que confirma:

1. **Chamadas ao provedor sem timeout adequado, esgotando o pool de threads/conexões.** Sinais: contagem de threads ativas igual ao máximo do pool; fila crescendo; `jstack`/dump de threads (ou `py-spy dump`, `node --inspect`) com a maioria das threads bloqueada em leitura de socket para o host do provedor; latência de saída (cliente) alta enquanto CPU está baixa. CPU baixa e latência alta apontam para espera, não para trabalho.
2. **Provedor realmente degradado** (não é nosso lado). Sinais: métrica de latência *por dependência* (histograma p50/p99 da chamada de saída) sobe só para esse destino; traces mostram o tempo gasto no *span* externo; página de status do provedor; `curl -w '%{time_connect} %{time_starttransfer}\n'` direto de um *pod* confirma.
3. **Retries amplificando.** Sinais: razão entre requisições de saída e requisições de entrada maior que 1 (por exemplo, 3 saídas por entrada); mais tentativas que chamadas originais nas métricas do cliente HTTP.
4. **Falta de isolamento: pool compartilhado.** Sinais: endpoints sem relação com o provedor degradam junto; o pool compartilhado aparece saturado.
5. **Problema local de rede/DNS/TLS.** Sinais: erros de resolução, `connect timeout`, certificado expirado, handshake lento; só uma zona ou nó afetado.
6. **Mudança nossa** (deploy recente trocou timeout, versão do cliente ou pool). Sinais: início coincide com um deploy ou com alteração de configuração.

Comandos e métricas concretos:

```bash
# onde as threads estão presas (Java; análogo em outras linguagens)
jcmd <pid> Thread.print | grep -A3 'SocketInputStream\|NioSocketImpl' | head -50

# latência de conexão e primeiro byte para o provedor, de dentro do pod
kubectl exec -it <pod> -- curl -s -o /dev/null -w 'connect=%{time_connect}s ttfb=%{time_starttransfer}s total=%{time_total}s\n' https://api.provedor.example/health

# conexões abertas para o provedor
ss -tan state established '( dport = :443 )' | wc -l
```

Painéis que respondem à pergunta: (a) latência e taxa de erro **por dependência de saída**, (b) ocupação do pool (threads ativas/máximo, conexões ativas/máximo, tamanho da fila), (c) razão saídas/entradas, (d) estado do circuit breaker, (e) saturação dos nós (CPU baixa + latência alta).

## Causas raiz comuns

- **Timeout ausente ou infinito** (muitos clientes HTTP têm padrão alto ou nenhum, e o timeout de rede não cobre DNS/TLS).
- **Timeout mal dimensionado:** longo demais (maior que o orçamento da requisição do usuário) ou curto demais (falsos positivos e retries).
- **Pool único compartilhado** entre dependências críticas e não críticas.
- **Retry sem limite** e sem *backoff* (ver o tópico de tempestade de retries).
- **Sem fallback:** uma dependência opcional tratada como obrigatória no código.
- **Health check profundo** que chama a dependência: um terceiro lento faz a instância "morrer" e provoca reinícios em cascata.
- **Fila sem limite** à frente do pool, de modo que as requisições esperam mais do que o usuário aguentaria; trabalho morto é executado depois que o cliente desistiu.
- **Dependência síncrona onde assíncrona bastava** (SMS, e-mail, webhook).

## Solução recomendada

Defesa em camadas, todas obrigatórias para qualquer chamada de saída, com a ordem de decisão abaixo (cada camada protege contra o que a anterior não pega):

```mermaid
flowchart LR
    R[Requisição] --> BH{Bulkhead: vaga no pool do provedor?}
    BH -->|não| FB[Fallback ou erro rápido]
    BH -->|sim| CB{Circuit breaker fechado?}
    CB -->|aberto| FB
    CB -->|fechado/meio-aberto| T[Chamada com timeout e prazo restante]
    T -->|sucesso| OK[Resposta]
    T -->|falha ou timeout| RT{Retry permitido? orçamento e idempotência}
    RT -->|sim, com backoff e jitter| T
    RT -->|não| FB
```

1. **Timeout em toda chamada de saída**, de conexão e de leitura, derivado de dados: escolha uma taxa aceitável de falsos timeouts (por exemplo 0,1%) e use o percentil correspondente da latência do provedor (p99,9), com folga se p99,9 estiver colado na mediana. Fonte para a regra: Amazon Builders' Library. Um ponto de partida pragmático é p99 × 1,5, mas medido, não chutado. E **propague o prazo**: o que sobrou do orçamento da requisição do usuário é o teto da chamada seguinte (o livro de SRE do Google dá o exemplo de prazo de 30 s com 7 s já consumidos, restando 23 s).
2. **Bulkhead:** um pool (ou semáforo) dedicado e pequeno por dependência. Quando o pool do provedor enche, só as chamadas ao provedor falham ou usam fallback; o resto do serviço segue vivo. Dimensione pelo throughput esperado × latência normal (Lei de Little): 200 req/s × 0,08 s ≈ 16 chamadas simultâneas; pool de 32 já dá folga de 2x e **não** permite que 800 threads fiquem presas.
3. **Circuit breaker** por dependência: fechado → aberto quando, numa janela deslizante (ex.: 60 s), a taxa de falhas/lentidão passa de um limiar (ex.: 50%) com volume mínimo (ex.: 20 chamadas); aberto por ~30 s (falha rápida, sem tocar o provedor); meio-aberto com poucas sondagens para testar a recuperação. Esses números são pontos de partida usados em material de entrevista (techinterview.org), a calibrar com a sua carga. Conte **lentidão** como falha, não só erro, porque o problema deste cenário é latência sem erro.
4. **Fallback e degradação graciosa**, decididos por fluxo com o produto: frete tabelado em vez de cotação em tempo real; antifraude em modo "aprovar e revisar depois" abaixo de um valor; envio de SMS enfileirado. Para escritas críticas (pagamento) não há fallback silencioso: falhe de forma explícita, ou grave a intenção numa fila durável com chave de idempotência.
5. **Retry restrito:** só em operações idempotentes, com número baixo de tentativas, *backoff* exponencial com *jitter* e orçamento de retries; **dentro** do circuit breaker, de modo que, quando o disjuntor abre, as tentativas param. Em um único ponto da pilha, não em todas as camadas.
6. **Desacoplar o que puder:** passar chamadas não essenciais para fila + *worker*; o usuário recebe a resposta sem esperar o terceiro.
7. **Limitar a fila e descartar cedo** (*load shedding*): fila pequena, descarte de requisições cujo prazo já venceu e 503 rápido quando o número de requisições em andamento passa do limite.
8. **Health check raso:** verifique o processo, não o provedor externo. Dependência degradada vira alerta e *fallback*, não reinício.

Por que esta é a resposta, e não "aumentar o pool" ou "só adicionar circuit breaker": aumentar o pool adia a saturação e aumenta a carga sobre o terceiro; um circuit breaker sem timeout não protege, porque a chamada que nunca retorna nunca é contada como falha.

## Prevenção

- **Alertas** (baseados em sintoma e em saturação): latência p99 por dependência; ocupação do pool acima de 70%; taxa de requisições rejeitadas pelo bulkhead; circuit breaker abrindo; razão saídas/entradas acima de 1,2; consumo do orçamento de erro do SLO.
- **Testes:** injeção de latência e de falha na dependência em ambiente de teste (*blackhole* do destino); teste de carga até a falha, verificando que o serviço degrada e **volta sozinho**. Testar cada dependência não crítica "desligada" e confirmar que o caminho crítico continua funcionando.
- **Revisão de prontidão:** toda nova integração externa entra com timeout, bulkhead, fallback decidido, métrica por dependência e entrada no runbook.
- **Contrato com o provedor:** SLA, limites de taxa, contato de plantão; avaliar um segundo provedor para o que é realmente crítico.
- **Chaves de desligamento** (feature flags) para cada integração.
- **Exercícios de caos** periódicos com a dependência lenta.

## Erros comuns

- Responder "vou adicionar retry" (piora tudo, porque cada tentativa prende outra thread).
- Citar circuit breaker como solução única, sem falar de timeout, que é o que alimenta o disjuntor.
- Timeout igual em todas as camadas: o de cima expira ao mesmo tempo do de baixo e gera retries duplicados. Os prazos devem diminuir à medida que se desce na cadeia.
- Pool grande "para aguentar": transforma lentidão do terceiro em exaustão de memória e de conexões.
- Colocar a dependência no health check.
- Escolher o fallback sozinho, sem o produto (um antifraude desligado é decisão de negócio).
- Não mencionar idempotência ao falar de retry em pagamentos.
- Medir só latência média: a cauda (p99) é onde o problema aparece.

## Follow-ups do entrevistador

- **Como você escolhe o valor do timeout?** → Pelos dados: percentil alto (p99,9) da latência do provedor para uma taxa aceitável de falsos timeouts, mais folga para variação; nunca maior que o orçamento restante da requisição do usuário.
- **Circuit breaker aberto: o que o usuário vê?** → O fallback definido: dado em cache marcado como defasado, valor padrão, ação enfileirada ou erro claro; nunca uma tela travada.
- **Qual a diferença entre bulkhead e circuit breaker?** → Bulkhead limita **quanto** recurso uma dependência pode consumir (isolamento); circuit breaker decide **se** vale a pena chamar agora (detecção de falha e falha rápida). Os dois se complementam.
- **E se a dependência for o provedor de pagamento?** → Sem fallback silencioso; timeout curto, chave de idempotência, estado "pendente" persistido e reconciliação assíncrona do resultado.
- **O disjuntor abriu e fechou várias vezes (flapping). O que fazer?** → Aumentar a janela e o volume mínimo, exigir várias sondagens bem-sucedidas no meio-aberto e usar tempo de espera crescente.
- **Como evitar derrubar o provedor quando ele voltar?** → Meio-aberto com poucas sondagens, rampa gradual de tráfego e *retry budget*; o fim de uma indisponibilidade não pode virar um pico sincronizado.
- **Como testar isso?** → Injeção de latência e de erro no destino, teste de carga até a falha e verificação de que o serviço se recupera sem intervenção humana.

## Ligações com o Atlas

- [Timeouts e propagação de prazos](../../assuntos/resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md): escolha do valor e repasse do prazo restante entre camadas.
- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): quando e como repetir sem piorar a falha.
- [Circuit breaker](../../assuntos/resiliencia-e-tolerancia-a-falhas/07-circuit-breaker.md): estados, janelas e critérios de abertura.
- [Bulkhead e isolamento de recursos](../../assuntos/resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos.md): pools separados por dependência.
- [Load shedding](../../assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md): descartar carga cedo para proteger o que importa.
- [Degradação graciosa e fallbacks](../../assuntos/resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks.md): escolher o que desligar e o que servir no lugar.
- [Observabilidade de dependências e processamento assíncrono](../../assuntos/observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono.md): métricas por dependência de saída e saturação de pools.

## Referências

**Livros**
- Michael Nygard, *Release It!* (2ª ed.), partes "Stability Antipatterns" e "Stability Patterns" — https://pragprog.com/titles/mnee2/release-it-second-edition/ — embasa: o sumário nomeia os antipadrões (Integration Points, Cascading Failures, Blocked Threads, Slow Responses) e os padrões (Timeouts, Circuit Breaker, Bulkheads, Fail Fast, Shed Load); só o sumário foi lido, sem o texto dos capítulos.
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: causas de falha em cascata, propagação de prazos, tamanho de filas, *load shedding*, saúde do processo vs. do serviço, ações imediatas.

**Blogs**
- Amazon Builders' Library, "Timeouts, retries and backoff with jitter" — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: escolha do timeout por percentil (p99,9), retries em camadas multiplicam carga, idempotência.
- Techinterview.org, "System Design: Circuit Breaker" — https://www.techinterview.org/post/3233465523/system-design-circuit-breaker/ — embasa: estados do disjuntor, limiares de exemplo (50% em 60 s, mínimo de 20 chamadas, 30 s aberto), combinação com timeout, retry, bulkhead e fallback.

**Sites/guias de referência**
- Dev Atlas, "Production Engineering" — https://atypicalesper.github.io/dev-atlas/engineering/08-system-design/03-sde3-senior-topics/02-production-engineering — embasa: exemplos de timeout por chamada, retry com backoff e jitter, circuit breaker com fallback para cache defasado e `Promise.allSettled` para degradação parcial.
