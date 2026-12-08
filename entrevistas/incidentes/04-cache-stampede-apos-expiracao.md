---
categoria: incidentes
slug: cache-stampede-apos-expiracao
titulo: "Uma chave quente do cache expirou e o banco caiu sob carga: como evitar o cache stampede?"
dificuldade: senior
frequencia: alta
atlas: [escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, observabilidade-e-operacao/18-gestao-de-incidentes]
---

# Uma chave quente do cache expirou e o banco caiu sob carga: como evitar o cache stampede?

## Cenário

A página inicial de um e-commerce depende de uma chave de cache (`home:config:v3`, o resultado de uma consulta agregada de 800 ms) com TTL de 5 minutos, lida a 20.000 req/s. A taxa de acerto do cache é de 99,9%, então o banco recebe quase nada. Às 10h05, a chave expira. Nos 800 ms seguintes chegam cerca de 20.000 × 0,8 = **16.000 requisições** que encontram o cache vazio e cada uma dispara a mesma consulta pesada. O pool do banco (50 conexões) satura, a consulta que levava 800 ms passa a levar 5 s, então a janela de "cache vazio" cresce de 0,8 s para 5 s (agora são 100.000 requisições na fila), os clientes dão timeout e tentam de novo. O banco não se recupera sozinho, mesmo depois de a chave ter sido regravada por alguém. Esse é o ciclo clássico do *cache stampede* (ou *thundering herd*).

## Perguntas a fazer

- A queda de acertos (hit ratio) aconteceu de uma vez ou aos poucos? Uma chave só ou muitas?
- O que mudou: deploy que alterou a versão/prefixo das chaves, flush ou reinício do cache, falha de um nó do cluster, redução de TTL, campanha de marketing, nova funcionalidade lendo a mesma chave?
- A mesma consulta aparece repetida concorrentemente no banco? (É a assinatura do stampede.)
- O dado tolera alguns segundos de defasagem? (Define se servimos valor velho.)
- Há retentativas automáticas nos clientes e no gateway?
- Quanto custa reconstruir a chave (tempo, conexões, carga no banco)?

## Mitigação imediata

1. **Repor o valor no cache à mão, uma vez.** Execute a consulta pesada em um único ponto (um operador/script) e grave a chave com TTL generoso. Isso encerra o ciclo mais rápido do que qualquer outra ação, desde que a carga sobre o banco permita terminar a consulta; por isso, antes, alivie o banco.
2. **Aliviar o banco**: limite a concorrência da consulta de reconstrução (semáforo, ou matar as consultas duplicadas em andamento), aplique *load shedding* nas rotas que não são críticas e devolva 503 rápido em vez de enfileirar.
3. **Cortar as retentativas**: desabilite ou aplique orçamento de retentativas no gateway e nos clientes; retry em fila cheia só prolonga o incidente.
4. **Servir valor velho**: se o sistema tiver cópia antiga (um segundo nível de cache, uma réplica, a última resposta boa), sirva por alguns minutos enquanto reconstrói.
5. **Recuperar tráfego em rampa**: se o cache inteiro estava frio, reabra o tráfego aos poucos para que ele aqueça; o livro de SRE do Google recomenda subir a carga gradualmente em vez de liberar tudo, e fazer superprovisionamento temporário.
6. **Não reiniciar o banco às cegas.** Um postmortem público de cobrança mostra um reinício precipitado de um armazenamento sob estresse transformando um problema de carga em perda de dados.
7. Prolongue temporariamente o TTL das chaves quentes e congele deploys/flags até estabilizar. Comunique.

## Diagnóstico

Confirme a sequência: o hit ratio cai → o QPS do banco sobe com a mesma consulta repetida → a latência dispara → timeouts e retries amplificam.

```bash
# Redis: acertos e erros, expirações e evicções
redis-cli INFO stats | grep -E "keyspace_hits|keyspace_misses|expired_keys|evicted_keys"
redis-cli TTL home:config:v3             # -2 = não existe mais; -1 = sem TTL
redis-cli --hotkeys                      # exige maxmemory-policy LFU
redis-cli --bigkeys                      # chaves enormes que demoram a reconstruir
```

```sql
-- Banco: a mesma consulta rodando em massa ao mesmo tempo (assinatura do stampede)
SELECT left(query, 80) AS consulta, state, count(*) AS concorrentes,
       max(now() - query_start) AS mais_antiga
FROM pg_stat_activity
WHERE state = 'active' GROUP BY 1, 2 ORDER BY concorrentes DESC LIMIT 5;
-- pg_stat_statements: calls e mean_exec_time por consulta
```

Métricas do cliente de cache: `cache_hit_ratio`, `cache_miss_total` por chave/prefixo, tempo de carregamento da origem, e no banco QPS, conexões ativas e fila de espera do pool.

Hipóteses por probabilidade e o sinal que confirma:

| # | Hipótese | Sinal que confirma |
|---|---|---|
| 1 | Expiração de uma chave quente (TTL alinhado no tempo, reconstrução cara) | Queda do hit ratio na hora exata do TTL; uma consulta idêntica repetida milhares de vezes; `TTL` da chave = -2 |
| 2 | Muitas chaves com o mesmo TTL expirando juntas (aquecimento em lote, deploy, carga inicial) | `expired_keys` dá salto; hit ratio cai em degrau no múltiplo do TTL |
| 3 | Cache frio: flush, reinício, perda de nó, escala do cluster, nova versão do prefixo de chave | `used_memory`/`dbsize` caem a quase zero; `keyspace_misses` explode; coincide com deploy ou evento de infraestrutura |
| 4 | Evicção por pressão de memória derrubando chaves quentes | `evicted_keys` crescendo, `used_memory` no `maxmemory` |
| 5 | Invalidação em massa (evento de negócio, redução de TTL, escrita que apaga muita coisa) | Pico de `DEL`/invalidações; relato público: uma redução de TTL de 12 h para 2 h aumentou escritas e leituras no banco de autenticação até sobrecarregá-lo, com alarmes pouco granulares para pegar o risco |
| 6 | Reconexão/retry em massa de clientes (thundering herd por reconexão, não por cache) | Pico de conexões novas, ondas periódicas sincronizadas |

Separar "stampede de uma chave" (1) de "cache frio generalizado" (3) importa: o remédio de (1) é coalescência e reposição manual; o de (3) é rampa de tráfego e aquecimento.

## Causas raiz comuns

- **Nenhuma coordenação entre os misses**: cada requisição que não acha a chave refaz a mesma consulta por conta própria, e uma consulta lenta alarga a janela e acumula mais requisições.
- **TTL idêntico para muitas chaves** (ou TTL redondo e previsível na chave quente), de modo que expiram em grupo.
- **Reconstrução cara demais** para o caminho de leitura (agregação de 800 ms numa requisição de usuário).
- **Capacidade dependente do cache**: o banco só aguenta o tráfego porque o hit ratio é alto; um miss geral é, na prática, uma sobrecarga total.
- **Sem proteção do banco**: nenhum limite de concorrência para a consulta de reconstrução, nenhum *load shedding*, timeouts longos e retentativas sem orçamento.
- **Deploy que muda o prefixo/versão da chave** e esfria o cache inteiro de uma vez, sem aquecimento.

## Solução recomendada

**Decisão**: combinar quatro camadas, da mais barata à mais forte. Para chaves quentes que toleram segundos de defasagem (a maioria), o núcleo da solução é **valor com TTL suave e TTL duro** (servir velho enquanto uma única requisição reconstrói em segundo plano), **coalescência por processo** (*single-flight*), **trava distribuída com expiração** para limitar a um reconstrutor no cluster, e **jitter no TTL**. Para dados que não podem ficar velhos (saldo, estoque), a trava com espera limitada, sem servir velho. Por trás de tudo, uma **proteção do banco** com limite de concorrência.

1. **Single-flight por processo**: cada instância mantém uma promessa em andamento por chave; as demais requisições da instância esperam a mesma promessa. Sem ida ao Redis; reduz 16.000 consultas a no máximo uma por instância.
2. **Trava distribuída com `SET key NX PX`**: só uma instância no cluster reconstrói. A trava tem TTL (se o dono morrer, expira) e é liberada só pelo dono, comparando um token em script Lua. Quem não pega a trava serve o valor velho (se houver) ou espera um tempo curto e relê.
3. **TTL suave e TTL duro (stale-while-revalidate)**: o valor carrega `fresh_until` (suave, 5 min) e vive no Redis por mais tempo (duro, 30 min). Depois do suave, o primeiro leitor que pegar a trava reconstrói em segundo plano e todos os outros recebem o valor velho. O usuário nunca espera a reconstrução. Em ambientes sem execução em segundo plano (função serverless), isso exige suporte da plataforma.
4. **Jitter no TTL** (±10 a 20%) quando muitas chaves são gravadas juntas; evita expiração em bloco. Não resolve uma chave única, por isso é complemento.
5. **Atualização antecipada**: para as poucas chaves críticas conhecidas, um job que as renova antes de vencer, ou a expiração probabilística (algoritmo XFetch: cada leitura pode antecipar a reconstrução com probabilidade crescente perto do vencimento, proporcional ao custo de recomputar), que o artigo de Vattani et al. mostra ser ótima em termos probabilísticos.
6. **Proteção do banco**: semáforo de concorrência na consulta de reconstrução (por exemplo, 4 simultâneas), timeout curto e *load shedding* por prioridade. O cache não pode ser a única barreira.

```mermaid
flowchart TD
    R[Leitura da chave] --> L1{"Valor no Redis?"}
    L1 -- "sim, fresco" --> OK[Responde]
    L1 -- "sim, após TTL suave" --> T1{"Pegou a trava NX?"}
    T1 -- sim --> BG["Reconstrói em segundo plano e regrava"]
    T1 -- não --> OLD[Responde com valor velho]
    BG --> OLD
    L1 -- "não (frio)" --> SF{"Single-flight local ativo?"}
    SF -- sim --> W[Espera a mesma promessa]
    SF -- não --> T2{"Pegou a trava NX?"}
    T2 -- sim --> LOAD["Carrega do banco com limite de concorrência"]
    T2 -- não --> POLL["Espera curta e relê o cache"]
    LOAD --> SET["SET valor, TTL duro + jitter"]
    SET --> OK
```

Esqueleto em TypeScript do núcleo (single-flight + trava + servir velho):

```ts
type Entry<T> = { value: T; freshUntil: number };           // freshUntil em epoch ms
const inflight = new Map<string, Promise<unknown>>();       // coalescência por processo

async function getHot<T>(key: string, load: () => Promise<T>): Promise<T> {
  const cached = await redis.getJson<Entry<T>>(key);
  const now = Date.now();
  if (cached && cached.freshUntil > now) return cached.value;       // fresco

  if (cached) {                                                      // velho: serve e renova 1x
    void refreshOnce(key, load);                                     // não bloqueia a resposta
    return cached.value;
  }
  return refreshOnce(key, load);                                     // frio: todos esperam 1 reconstrução
}

function refreshOnce<T>(key: string, load: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const p = (async () => {
    const token = crypto.randomUUID();
    const gotLock = await redis.set(`lock:${key}`, token, { NX: true, PX: 10_000 });
    if (!gotLock) {                                                  // outra instância reconstrói
      await sleep(50 + Math.random() * 50);
      const again = await redis.getJson<Entry<T>>(key);
      if (again) return again.value;
    }
    try {
      const value = await dbGate.run(load);                          // semáforo: poucas consultas simultâneas
      const jitter = 1 + (Math.random() - 0.5) * 0.2;                // ±10%
      await redis.setJson(key, { value, freshUntil: Date.now() + 300_000 * jitter },
                          { PX: 1_800_000 });                        // TTL duro de 30 min
      return value;
    } finally {
      if (gotLock) await redis.evalLua(RELEASE_IF_TOKEN, [`lock:${key}`], [token]); // libera só se for o dono
    }
  })().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}
```

O mecanismo da trava e da fila de espera aparece em escala no sistema de memcache do Facebook: o servidor entrega ao cliente que errou uma "lease" (um *token* de 64 bits atrelado à chave), limita a emissão de tokens a um por chave a cada 10 s e manda quem chegou depois esperar um instante, enquanto o dono da lease regrava o valor. Em um conjunto de chaves sujeitas ao problema, o pico de consultas ao banco caiu de 17 mil por segundo para 1,3 mil por segundo. Os valores recém-invalidados também podem ser servidos como velhos para quem tolera.

## Prevenção

- **Alertas** de queda do hit ratio (por prefixo de chave, não só global), de QPS repetido da mesma consulta no banco, de fila no pool e de `expired_keys` em salto.
- **Teste de carga com cache frio e com uma chave quente expirando** (`flushall` em homologação sob carga; chave expirando sob 10x o tráfego), validando que o banco sobrevive sem cache.
- **Convenções de código**: biblioteca de cache única com single-flight, trava, TTL suave/duro e jitter por padrão, para que ninguém escreva `get`/`miss`/`load`/`set` na mão.
- **Aquecimento** antes de trocar prefixo/versão de chave (preencher o novo antes de virar o tráfego) e deploy gradual de nós de cache.
- **Capacidade**: o banco deve aguentar uma fração definida (por exemplo, 20 a 30%) do tráfego sem cache, ou ter *load shedding* que garanta degradação controlada.
- **Chaves críticas inventariadas**, com dono, custo de reconstrução e política de refresh.
- **Mudança de TTL é mudança de risco**: revisar o efeito em escritas/leituras antes de reduzir; alarmes granulares nas dependências compartilhadas.
- Postmortem com ações rastreadas.

## Erros comuns

- Achar que "aumentar o TTL" resolve: só adia e acumula o problema para o próximo vencimento.
- Colocar *jitter* e declarar vitória, sem coordenar a reconstrução de uma chave única.
- Trava distribuída sem expiração (dono morre, ninguém reconstrói) ou liberada sem verificar o dono (apaga a trava de outra requisição).
- Todos os que perdem a trava ficarem em espera ativa sem limite, esgotando threads: a espera deve ser curta e limitada, com *fallback* para valor velho ou erro rápido.
- Servir valor velho para dado que não pode envelhecer (saldo, estoque, preço transacional).
- Confiar só no cache e deixar o banco sem proteção de concorrência.
- Ignorar o efeito das retentativas dos clientes no pior momento.
- Reiniciar ou reescalar o banco antes de cortar a causa de carga.
- Esquecer o cache negativo: consultar repetidamente chaves inexistentes também derruba o banco.

## Follow-ups do entrevistador

- **Trava, TTL suave com valor velho ou atualização probabilística: qual escolher?** → Para chave quente que tolera segundos de defasagem, TTL suave/duro com servir-velho, porque o usuário nunca espera. Trava com espera curta quando o dado precisa estar atual. Expiração probabilística (XFetch) quando se quer evitar o pico sem trava nem job, aceitando alguns recomputes em paralelo.
- **Por que a trava precisa de TTL e de token?** → Sem TTL, um dono que cai deixa a chave sem reconstrutor para sempre; sem token, uma requisição lenta cujo TTL expirou apaga a trava que outra já adquiriu.
- **Como lidar com o cache inteiro frio após uma falha?** → Rampa de tráfego, superprovisionar o banco temporariamente, aquecer as chaves mais quentes primeiro (lista de chaves mais acessadas do último dia), *load shedding* e limite de concorrência de reconstrução.
- **Qual o papel do jitter?** → Desalinha expirações de muitas chaves escritas juntas. Não ajuda uma chave quente sozinha.
- **Isso é só um problema de Redis?** → Não: vale para CDN, cache em processo, resultado de DNS, token de autenticação e qualquer valor compartilhado e caro de refazer (stampede de renovação de credenciais, reconexões em massa).
- **O banco não aguenta o tráfego sem cache. É um problema?** → É um risco de capacidade escondido: o cache virou componente de disponibilidade. Medir, assumir e proteger (limites, degradação, teste), ou dimensionar o banco para a falha do cache.

## Ligações com o Atlas

- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): taxonomia de modos de falha e técnicas de coalescência.
- [Padrões de leitura e escrita em cache](../../assuntos/escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache.md): cache-aside, read-through e refresh-ahead.
- [Invalidação e consistência de cache](../../assuntos/escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache.md): TTL, invalidação explícita e janelas de defasagem.
- [Políticas de evicção e dimensionamento de cache](../../assuntos/escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache.md): evicção de chaves quentes por pressão de memória.
- [Falhas em cascata, sobrecarga e metaestabilidade](../../assuntos/resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md): por que o banco não se recupera sozinho depois do pico.
- [Load shedding e controle de admissão](../../assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md): proteger o banco enquanto o cache reconstrói.
- [Retentativas com backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): evitar que retries sincronizados repitam o pico.
- [Gestão de incidentes](../../assuntos/observabilidade-e-operacao/18-gestao-de-incidentes.md): conduzir mitigação e comunicação.

## Referências

**Livros**
- Google SRE, *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: cache frio, capacidade que depende do cache, rampa gradual de tráfego, retentativas com backoff e jitter, *load shedding*.

**Artigos/papers**
- Nishtala et al., "Scaling Memcache at Facebook" (NSDI '13) — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: leases contra stale sets e thundering herds, token a cada 10 s por chave, pico de 17 mil para 1,3 mil consultas/s, valores velhos para quem tolera.
- Vattani, Chierichetti e Lowenstein, "Optimal Probabilistic Cache Stampede Prevention" (VLDB 2015) — https://www.vldb.org/pvldb/vol8/p886-vattani.pdf — embasa: definição do stampede como falha em cascata e a prevenção por expiração probabilística (XFetch).

**Blogs**
- Upstash, "Thundering Herd Problem / Cache Stampede" — https://upstash.com/kb/thundering-herd-problem-cache-stampede — embasa: trava `SET NX PX` com liberação por token, single-flight por processo, jitter de TTL, atualização antecipada, stale-while-revalidate e quando usar cada um.
- Twilio, "Billing Incident Post-Mortem: Breakdown, Analysis and Root Cause" — https://www.twilio.com/blog/2013/07/billing-incident-post-mortem-breakdown-analysis-and-root-cause.html — embasa: reinício precipitado de um armazenamento sob estresse (ressincronização em massa) que virou perda de dados.
- GitHub, "Addressing GitHub's recent availability issues" — https://blog.github.com/news-insights/company-news/addressing-githubs-recent-availability-issues-2/ — embasa: caso real de redução de TTL (12 h para 2 h) somada a aumento de leituras sobrecarregando o banco de autenticação.

**Sites/guias de referência**
- Dan Luu, *post-mortems* (coletânea) — https://github.com/danluu/post-mortems — embasa: casos públicos de caches frios, thundering herd e reinício de armazenamento sob carga.
