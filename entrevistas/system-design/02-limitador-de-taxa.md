---
categoria: system-design
slug: limitador-de-taxa
titulo: "Projete um limitador de taxa (rate limiter) de API"
dificuldade: pleno
frequencia: alta
atlas: [resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting, resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/20-cache-distribuido, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas, planejamento-e-requisitos/17-estimativa]
---

# Projete um limitador de taxa (rate limiter) de API

## Pergunta

Projete um serviço que limite quantas requisições um cliente pode fazer a uma API num intervalo de tempo (por exemplo, 100 requisições por minuto por usuário). Requisições acima do limite são rejeitadas com um erro claro. O sistema roda na frente de uma frota grande de servidores de API, portanto o limite precisa valer de forma global, não por servidor, e a verificação não pode virar o novo gargalo nem o novo ponto único de falha.

É uma pergunta frequente porque cabe em 45 minutos e força quatro decisões: onde colocar o componente, qual algoritmo usar, como manter contagem compartilhada sem condição de corrida e o que fazer quando o próprio limitador falha.

## Esclarecimentos

Perguntas que valem fazer antes de desenhar, e as respostas que vou assumir:

**Requisitos funcionais**
- Limitar por identidade: chave de API, ID de usuário autenticado ou IP (nessa ordem de preferência; IP só para tráfego anônimo).
- Regras configuráveis por endpoint e por plano (ex.: `POST /pagamentos`: 20/min; leituras: 600/min; plano premium com o dobro).
- Rejeitar com HTTP 429 e informar ao cliente quanto resta e quando tentar de novo.
- Mudar regras sem fazer *deploy*.

**Requisitos não funcionais**
- Sobrecarga baixa: no máximo ~5 ms de p99 por verificação.
- Alta disponibilidade: uma falha do limitador não pode derrubar a API (decisão detalhada em Aprofundamentos).
- Precisão razoável: tolerar um pequeno excesso transitório; não é um sistema financeiro.
- Consistência eventual entre regiões é aceitável; dentro de uma região o contador deve ser compartilhado.
- Funciona em ambiente distribuído, com muitos gateways verificando a mesma chave ao mesmo tempo.

**Fora de escopo**: proteção contra DDoS volumétrico de camada 3/4 (fica na borda/CDN), cobrança por uso (*quotas* mensais auditáveis são outro sistema, com contagem exata), detecção de bots.

## Estimativas

Premissas: 100 milhões de usuários ativos por dia, 100 requisições por usuário por dia, pico de 5x a média, 2 verificações por requisição (uma por usuário/chave, outra por IP ou por endpoint).

- Requisições por dia: 100 M × 100 = 10 bilhões = 10¹⁰.
- **Média**: 10¹⁰ / 86.400 s ≈ **116 mil requisições/s**.
- **Pico**: 5 × 116 mil ≈ **580 mil requisições/s**.
- **Verificações no limitador**: 580 mil × 2 ≈ **1,16 milhão de verificações/s** no pico.
- **Capacidade por nó de contagem**: assumo 100 mil operações/s por instância Redis (fontes públicas citam de 50 mil a 200 mil, conforme o comando; um script Lua custa mais que um `INCR`). Para 1,16 M/s: 1,16 M / 100 mil ≈ 12 primários. Como não quero operar acima de 50% no pico (folga para falha e rajada): **~24 primários**, cada um com uma réplica = **~48 nós**.
- **Memória**: usuários distintos ativos numa janela de poucas horas ≈ 20 M, mais ~5 M de IPs. Cada balde: chave (~40 B) + dois campos (`tokens`, `ts`) + custo interno do Redis ≈ 120 B (premissa de projeto). 25 M × 2 regras × 120 B = **6 GB no total**, ou ~250 MB por primário. Memória não é restrição; **operações por segundo é**.
- **Banda**: cada chamada trafega ~100 B de ida e ~50 B de volta. 1,16 M/s × 150 B ≈ 175 MB/s (1,4 Gbps) somados, ~60 Mbps por primário. Confortável.
- **Latência**: uma ida e volta ao Redis na mesma zona de disponibilidade custa em torno de 0,5 ms (premissa); com fila e script, o p99 de 5 ms é realista.

Conclusão da conta: o desenho é limitado por **ops/s por chave e por shard**, e a primeira otimização, se o custo importar, é reduzir idas ao Redis (ver Aprofundamentos, item 4).

## API

O limitador é um componente interno, mas tem três interfaces.

**1. Contrato com o cliente da API (o que o usuário final vê)**

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 12
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1767225600
Content-Type: application/json

{ "erro": "limite_excedido", "mensagem": "Limite de 100 requisições por minuto atingido. Tente novamente em 12 s.",
  "regra": "api-leitura-por-usuario" }
```

Nas respostas de sucesso, envie também `X-RateLimit-Limit` e `X-RateLimit-Remaining`, para que clientes bem comportados se autorregulem. Os nomes dos cabeçalhos variam entre provedores; o importante é padronizar um conjunto e documentá-lo.

**2. Chamada interna do gateway ao serviço de contagem**

```
check(rule_id, client_key, cost=1) → { allowed: bool, remaining: int, retry_after_ms: int }
```

**3. Administração de regras**

```http
PUT /admin/v1/rules/api-leitura-por-usuario
{ "match": { "path": "/v1/*", "method": "GET" },
  "key_by": "user_id",                 // user_id | api_key | ip
  "algorithm": "token_bucket",
  "capacity": 100, "refill_per_sec": 1.67,   // 100 por minuto, com rajada de até 100
  "on_store_failure": "fail_open" }
```

## Modelo de dados

**Regras** ficam num armazenamento de configuração (tabela relacional pequena ou arquivos versionados num repositório de configuração). Gateways mantêm cópia em memória e a atualizam por consulta periódica (~30 s) ou por notificação *push* quando a mudança precisa valer rápido.

**Estado dos baldes** fica no Redis, uma chave por (regra, cliente):

```
chave:   rl:{rule_id}:{client_key}          ex.: rl:api-leitura:u_8812
valor:   hash { tokens: float, ts: int_ms }
TTL:     tempo para encher o balde por completo + folga (balde cheio equivale a "não existe")
```

O TTL é o que mantém a memória limitada: um cliente inativo some sozinho, e a ausência da chave é interpretada como balde cheio.

## Solução recomendada

**Decisão**: aplicar o limite no **gateway de API** (antes de a requisição tocar os servidores de aplicação), com algoritmo **token bucket** (balde de fichas), estado compartilhado num **Redis Cluster** particionado pela chave do cliente, com a leitura-cálculo-escrita feita de forma **atômica por um script Lua**, e **falha aberta** (*fail-open*) com limite local conservador quando o Redis não responde.

```mermaid
flowchart LR
    C[Cliente] --> CDN[Borda / WAF<br/>proteção volumétrica]
    CDN --> GW[Gateways de API<br/>stateless]
    GW -->|1. regra em memória| CFG[(Cópia local das regras)]
    GW -->|2. check atômico via Lua| RC[(Redis Cluster<br/>shard por client_key)]
    GW -->|3a. permitido| APP[Servidores de aplicação]
    GW -->|3b. 429 + Retry-After| C
    ADM[Serviço de regras<br/>admin] --> CS[(Configuração versionada)]
    CS -. poll 30 s ou push .-> CFG
    GW -. métricas: permitido/negado/erro .-> OBS[Observabilidade]
```

**Por que o gateway.** As três posições possíveis são: no processo da aplicação (rápido, mas cada servidor só enxerga o próprio tráfego, então o limite global é impossível), num serviço dedicado (estado global, mas adiciona um salto de rede para todo tráfego e outro componente a operar) e no gateway/balanceador (requisição barrada nunca consome recurso da aplicação, e o gateway já faz autenticação e terminação TLS). O gateway é o melhor equilíbrio. O limitador do lado do cliente é descartado como controle: o atacante forja requisições.

**Por que token bucket.** Cada cliente tem um balde de capacidade `C` que reabastece a `r` fichas por segundo; cada requisição consome uma ficha; sem ficha, 429. Dois parâmetros expressam exatamente o que o produto quer dizer ("100 por minuto, com rajadas de até 100"), a memória é de dois números por cliente, e a rajada permitida é uma característica desejada (a página abre e dispara 20 chamadas de uma vez). As alternativas, como notas de projeto:
- *Janela fixa*: simples, mas permite até o dobro do limite na virada da janela.
- *Log de janela deslizante*: exato, mas guarda um timestamp por requisição (caro para limites altos).
- *Contador de janela deslizante*: aproximação que pondera a janela anterior; só dois números por chave e suaviza picos. É uma boa escolha quando se quer limite estrito sem rajada, e foi a escolhida por uma grande rede de borda para contar em escala.
- *Balde furado* (*leaky bucket*): saída em taxa constante, ótimo para proteger um backend frágil, mas uma rajada enche a fila de requisições velhas e rejeita as novas.

**Fluxo da requisição**
1. O gateway autentica e extrai a identidade (chave de API, usuário ou IP).
2. Resolve as regras aplicáveis na cópia local (ex.: `api-leitura-por-usuario` e `api-por-ip`).
3. Para cada regra, executa o script Lua no shard dono da chave. Ele reabastece o balde pelo tempo decorrido, tenta consumir `cost` fichas e devolve `{allowed, remaining, retry_after_ms}`.
4. Se todas as regras permitem, encaminha à aplicação; senão, responde 429 com `Retry-After` calculado pelo script.
5. Registra métrica (permitido, negado, erro do Redis) por regra.

**O script atômico** (a leitura-cálculo-escrita precisa ser indivisível; com GET seguido de SET dois gateways leem o mesmo saldo e ambos gastam a mesma ficha):

```lua
-- KEYS[1] = rl:{rule_id}:{client_key}
-- ARGV[1] = capacidade, ARGV[2] = fichas/s, ARGV[3] = custo
local capacity = tonumber(ARGV[1])
local rate     = tonumber(ARGV[2])
local cost     = tonumber(ARGV[3])
local t   = redis.call('TIME')                       -- relógio único: o do Redis, não o dos gateways
local now = t[1] * 1000 + math.floor(t[2] / 1000)
local d      = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(d[1])
local ts     = tonumber(d[2])
if tokens == nil then tokens = capacity; ts = now end
tokens = math.min(capacity, tokens + (now - ts) / 1000 * rate)
local allowed, retry_ms = 0, 0
if tokens >= cost then
  tokens = tokens - cost
  allowed = 1
else
  retry_ms = math.ceil((cost - tokens) / rate * 1000)
end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('PEXPIRE', KEYS[1], math.ceil(capacity / rate * 1000) + 1000)
return { allowed, math.floor(tokens), retry_ms }
```

Usar o relógio do próprio Redis evita que gateways com relógios diferentes calculem reabastecimentos incoerentes para a mesma chave.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant G as Gateway
    participant R as Redis shard dono da chave
    participant A as Aplicação
    C->>G: GET /v1/pedidos
    G->>G: identifica user_id e resolve regras em memória
    G->>R: EVALSHA token_bucket rl:leitura:u_8812
    alt há fichas
        R-->>G: allowed=1, remaining=57
        G->>A: encaminha requisição
        A-->>G: 200
        G-->>C: 200 + X-RateLimit-Remaining 57
    else sem fichas
        R-->>G: allowed=0, retry_after_ms=12000
        G-->>C: 429 + Retry-After 12
    end
```

## Aprofundamentos

**1. Condição de corrida e atomicidade.** É a pergunta de verificação mais comum. O padrão ingênuo (ler contador, comparar, incrementar) perde atualizações sob concorrência: dois gateways leem 3, ambos gravam 4, e o correto seria 5. Travas distribuídas resolveriam, mas adicionam latência e modos de falha. As saídas práticas são `INCR` com `EXPIRE` (janela fixa, um comando atômico), `MULTI/EXEC` e, para token bucket, um **script Lua**, que o Redis executa sem intercalar outros comandos. O custo é que o script ocupa a única thread de execução do shard por alguns microssegundos: por isso a capacidade por shard (100 mil/s) é uma premissa conservadora e vale medir.

**2. Particionamento e *hot keys*.** Toda verificação de um cliente cai no mesmo shard (a chave é a identidade), então não há coordenação entre shards. O Redis Cluster faz o roteamento por *hash slot* (16.384 slots), e adicionar shards redistribui slots. O problema são chaves quentes: um parceiro legítimo com milhares de req/s ou um IP de NAT corporativo concentram carga num shard só. Mitigações: limites de IP mais generosos (muitos usuários atrás de um IP), *tiers* com limites por plano, bloqueio automático após repetidas violações (a requisição bloqueada passa a ser negada **no gateway**, sem consultar o Redis, por um tempo conhecido), e proteção contra DDoS na borda.

**3. Falha do limitador: *fail-open* ou *fail-closed*?** Decisão explícita, porque as duas têm defensores. *Fail-closed* (negar tudo se o Redis não responde) é seguro contra sobrecarga, mas transforma a queda de um componente auxiliar em indisponibilidade total da API. *Fail-open* (permitir tudo) mantém a API no ar, mas durante a falha o limite deixa de existir, e um pico pode derrubar o backend. **Escolho fail-open com rede de proteção**: cada gateway mantém um limitador local em memória, com limite conservador (ex.: limite global dividido pelo número esperado de gateways, com folga), que entra em ação quando o Redis estoura o tempo de resposta (timeout de ~10–20 ms). Para endpoints sensíveis (login, envio de código por SMS, recuperação de senha), configuro `on_store_failure: fail_closed`, porque abuso ali tem custo direto. Réplicas com *failover* automático reduzem a janela de falha. Um *kill switch* por regra permite desligar o limitador sem *deploy*.

**4. Reduzir idas ao Redis.** Se o custo de 1,16 M ops/s incomoda, o gateway pode pedir *lotes* de fichas ao Redis ("arrendar" 10 fichas por vez para um cliente muito ativo) e consumi-las localmente. Reduz as chamadas em ordem de grandeza ao custo de precisão: no pior caso, `N gateways × lote` fichas ficam "em trânsito". Outra via é a contagem assíncrona: o caminho da requisição só consulta uma flag "cliente em mitigação" e a contagem é incrementada fora do caminho crítico, como faz uma grande rede de borda. Isso troca exatidão por latência e proteção do próprio contador durante ataques.

## Trade-offs e gargalos

- **Precisão vs custo.** Contagem exata e global exige uma ida ao armazenamento compartilhado por requisição. Aceitar pequena imprecisão (lotes locais, contagem assíncrona, consistência eventual entre regiões) reduz custo e latência. Para limitar chamadas de API, uma imprecisão de poucos por cento é aceitável; para cobrança, não (e então é outro sistema, com contagem exata e idempotência).
- **Multirregião.** Limites globais exatos entre continentes exigiriam ida e volta intercontinental por requisição. Escolho um Redis por região com limite por região (o limite global é dividido ou reconciliado por replicação assíncrona). Um cliente que distribui tráfego entre regiões pode exceder o limite global em até o número de regiões; para a maioria das APIs, aceitável.
- **Token bucket vs janela deslizante.** Já justificado; a troca é rajada permitida (token bucket) contra suavização estrita (janela deslizante).
- **Relógio.** O reabastecimento depende do tempo. Usar o `TIME` do Redis evita divergência entre gateways, ao custo de um script que depende do relógio do servidor (confira que a versão do Redis em uso permite chamar `TIME` antes de escrever dentro de um script).
- **Além de requisições por segundo.** Um limite de **requisições concorrentes** por cliente protege endpoints caros (um cliente com poucas requisições lentas pode esgotar CPU), e um *load shedder* por prioridade descarta primeiro tráfego não crítico quando a frota está saturada, reservando capacidade para operações essenciais (como criar uma cobrança). Isso é distinto do limite por cliente: protege o sistema, não limita a pessoa.
- **Implantação segura.** Novas regras rodam primeiro em modo de observação (*dark launch*): contam e registram "teria bloqueado", sem bloquear. Só depois de ajustar limites com dados reais passam a impor. Regras agressivas demais bloqueiam clientes legítimos, e esse é o erro mais caro do componente.
- **Gargalo real**: shard com chave quente, rajada de reconexão após falha do Redis (todos os gateways passam a consultar de uma vez; use *backoff* e limite local) e o cálculo de regras no caminho quente (mantenha em memória).

## Erros comuns

- Desenhar só o algoritmo e esquecer onde o componente mora, como o estado é compartilhado e o que acontece quando ele cai.
- Ler-comparar-incrementar sem atomicidade, e ainda propor "um lock" sem discutir o custo.
- Contador local por servidor, que multiplica o limite pelo número de servidores e muda a cada escala horizontal.
- Limitar só por IP: usuários atrás de NAT são punidos juntos, e atacantes trocam de IP.
- Não responder com 429, `Retry-After` e corpo explicativo; clientes então retentam em laço apertado e pioram a carga.
- Escolher o algoritmo sem dizer a consequência (rajada na virada da janela, memória do log, parâmetros difíceis de calibrar).
- Não ter *kill switch* nem modo de observação: uma regra errada vira incidente.
- Estimar sem a conta (ops/s por shard), por isso sem justificar o número de nós.

## Follow-ups do entrevistador

- **Como limitar por usuário e por endpoint ao mesmo tempo?** → Uma regra por dimensão, cada uma com a própria chave (`rl:{regra}:{cliente}`); a requisição precisa passar em todas. Em caso de negação, devolva a regra que negou. Se houver custo por endpoint, use `cost > 1` no mesmo balde.
- **Como mudar regras em tempo real?** → Configuração versionada, gateways com cópia em memória atualizada por *push* (ou consulta a cada ~30 s, aceitando o atraso). Mudança de capacidade vale a partir da próxima verificação; baldes existentes se ajustam porque a capacidade é lida do script a cada chamada.
- **E se o Redis cair?** → Fail-open com limite local conservador para a maioria dos endpoints, fail-closed para endpoints sensíveis, alerta imediato e réplica promovida automaticamente.
- **Como evitar que uma rajada de reconexão derrube o Redis recém-recuperado?** → Limite local enquanto o Redis estiver instável, *backoff* com *jitter* nas tentativas de reconexão e retomada gradual das chamadas.
- **Como ter limite global em várias regiões?** → Limite por região com reconciliação assíncrona, aceitando excesso de até N vezes em casos extremos; para limites rígidos, roteie todo o tráfego de uma chave à mesma região.
- **E se uma chave concentra 50 mil req/s?** → Lotes de fichas locais no gateway (arrendamento), bloqueio automático após violações repetidas, e limite diferenciado por plano.
- **Como testar?** → Teste de unidade do script com relógio controlado, teste de carga com chave quente, injeção de falha no Redis para validar o *fallback*, e observação em *dark launch* antes de impor.
- **Como evitar que o limitador esconda abuso?** → Métricas por regra e por cliente (negados/permitidos), alerta para chaves que ficam negadas por muito tempo e fluxo para escalar o caso a revisão humana.

## Ligações com o Atlas

- [Algoritmos de rate limiting](../../assuntos/resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting.md): token bucket, janelas e balde furado, com as consequências de cada um.
- [Rate limiting como proteção](../../assuntos/resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao.md): limitar para proteger o sistema, e a diferença entre limite por cliente e *load shedding*.
- [Contrato de rate limiting e quotas](../../assuntos/apis-e-contratos/18-contrato-de-rate-limiting-e-quotas.md): 429, `Retry-After` e cabeçalhos de limite como parte do contrato público.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): como a chave do cliente escolhe o shard sem remapear tudo ao escalar.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): operar um armazenamento em memória compartilhado, com replicação e *failover*.
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): o que significa tolerar contagem aproximada entre regiões.
- [Prioridade, justiça e isolamento de cargas](../../assuntos/mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas.md): reservar capacidade para tráfego crítico e isolar clientes ruidosos.
- [Estimativa](../../assuntos/planejamento-e-requisitos/17-estimativa.md): chegar ao número de shards a partir de ops/s por nó.

## Referências

**Livros**
- Alex Xu, *System Design Interview*, cap. "Design a Rate Limiter" — https://bytebytego.com/courses/system-design-interview/design-a-rate-limiter — embasa: onde colocar o limitador, os cinco algoritmos e seus prós e contras, `INCR`/`EXPIRE` no Redis, condição de corrida (Lua e conjuntos ordenados), cabeçalhos 429, sincronização eventual entre data centers.

**Blogs**
- Stripe Engineering, "Scaling your API with rate limiters" — https://stripe.com/blog/rate-limiters — embasa: quatro tipos de limitador/*load shedder* (taxa, concorrência, uso da frota, utilização de workers), token bucket no Redis, *dark launch*, falha aberta e *kill switch*.
- Cloudflare, "Counting things, a lot of different things" — https://blog.cloudflare.com/counting-things-a-lot-of-different-things/ — embasa: contador de janela deslizante (duas contagens), medição de 0,003% de decisões erradas em 400 milhões de requisições, contagem assíncrona e flag de mitigação fora do caminho da requisição.

**Sites/guias de referência**
- Hello Interview, "Design a Distributed Rate Limiter" — https://www.hellointerview.com/learn/system-design/problem-breakdowns/distributed-rate-limiter — embasa: posicionamento no gateway, token bucket com Lua no Redis, capacidade por instância e fragmentação com Redis Cluster (16.384 slots), fail-open vs fail-closed, chaves quentes e propagação de regras.
