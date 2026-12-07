---
categoria: casos-reais
slug: aws-shuffle-sharding-isolamento-multitenant
titulo: "AWS: shuffle sharding para isolar clientes ruidosos (Route 53)"
empresa: "Amazon (AWS)"
ano: 2019
dificuldade: senior
frequencia: alta
atlas: [multi-tenancy/05-noisy-neighbor, multi-tenancy/06-quotas-por-tenant, multi-tenancy/07-posicionamento-e-roteamento-de-tenants, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto, banco-de-dados/18-sharding, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves]
---

# AWS: shuffle sharding para isolar clientes ruidosos (Route 53)

## Contexto e escala

O Amazon Route 53 é o serviço de DNS da AWS. O artigo de Colm (AWS, Amazon Builders' Library, 2019) conta a origem: clientes da AWS queriam usar S3, CloudFront e Elastic Load Balancing na raiz do domínio (`amazon.com`, não só `www.amazon.com`), o que obrigava a AWS a hospedar os domínios dos clientes, porque o CNAME não funciona na raiz. Hospedar DNS é crítico: se o DNS falha, o negócio inteiro fica fora.

O maior desafio de qualquer provedor de DNS, segundo o texto, são os ataques de negação de serviço distribuídos (DDoS): DNS roda sobre UDP, cujas requisições são falsificáveis, e todo dia milhares de domínios sofrem ataques. Números do artigo: cobrir todos os domínios com aparelhos de limpeza de tráfego custaria dezenas de milhões de dólares e meses de entrega; cada servidor adicionado custa milhares de dólares enquanto o atacante adiciona clientes falsos com botnet por centavos.

## O problema

Como entregar um DNS com 100% de disponibilidade para muitos clientes **compartilhando** capacidade, sem que o ataque a um domínio (ou uma requisição "venenosa") derrube os demais? Sem isolamento, a falha de um cliente é a falha de todos. O requisito oculto: dar a cada cliente a experiência de um serviço dedicado, com custo de multi-tenant.

## Por que a solução óbvia falhou

1. **Superdimensionar capacidade.** Não escala: defender com servidores é uma luta perdida, porque o atacante escala mais barato que o defensor (números acima).
2. **Comprar aparelhos de limpeza para tudo.** Dezenas de milhões e meses de prazo; a AWS nem considerou seriamente. A necessidade era gastar recurso defendendo só os domínios **realmente atacados**.
3. **Frota única, qualquer worker atende qualquer cliente.** Ótimo em eficiência e redundância (se um worker cai, os outros absorvem), mas uma requisição venenosa ou inundação derruba o primeiro worker atingido e **cascateia** pelos outros, que assumem o trabalho. O escopo de impacto vira "tudo e todos".
4. **Sharding comum.** Dividir 8 workers em 4 shards de 2 limita o impacto a um shard, 25% do serviço, mas custa folga de capacidade (menos workers por shard para absorver falhas) e ainda deixa todos os clientes do shard atingido no prejuízo. O impacto cai só pelo número de shards.

## Solução recomendada

**Shuffle sharding**: em vez de atribuir cada cliente a um shard fixo de workers disjuntos, atribui-se a cada cliente um **shard virtual** formado por uma **combinação** de workers; combinações diferentes se sobrepõem parcialmente.

Exemplo do artigo: 8 workers, shard virtual de 2 workers por cliente. Há C(8,2) = **28** combinações. Um cliente com problema afeta seu shard virtual, mas o de qualquer outro cliente tem **no máximo um** worker afetado. Se os clientes toleram falha (retries), os demais seguem servidos pelo outro worker. O escopo de impacto fica em 1/28 contra 1/4 do sharding comum: 7 vezes melhor.

No Route 53, a capacidade é organizada em **2.048 name servers virtuais** (virtuais porque não correspondem aos servidores físicos, que podem ser movidos para gerir capacidade). Cada domínio recebe um shuffle shard de **4** virtuais: C(2048,4) ≈ 730 bilhões de combinações (a conta fechada dá cerca de 730,9 bilhões), mais que domínios, então cada um pode ter shard único; e a AWS garante que nenhum domínio compartilhe mais de **dois** name servers virtuais com outro. Quando um domínio é atacado, seus quatro virtuais disparam de tráfego e **nenhum outro cliente percebe**. Além disso, o domínio atacado pode ser identificado e movido para capacidade dedicada de ataque. Ainda há uma camada própria de limpeza de tráfego (AWS Shield).

```mermaid
flowchart LR
    CA["Cliente A: shard {1, 4}"] --> W1((worker 1))
    CA --> W4((worker 4))
    CB["Cliente B: shard {1, 8}"] --> W1
    CB --> W8((worker 8))
    CC["Cliente C: shard {3, 6}"] --> W3((worker 3))
    CC --> W6((worker 6))
    X["Inundação ou requisição venenosa de A"] -.->|"derruba"| W1
    X -.->|"derruba"| W4
    W8 -.->|"B continua servido aqui, com retry no cliente"| CB
```

**Cálculos meus a partir dos números da fonte** (inferência, o artigo não os mostra): com 8 workers e shards de 2, um shard com os dois workers fora deixa 12 outros shards com **um** worker fora (2 workers × 6 shards que contêm cada um) e 15 shards sem nenhum afetado. Só 1 dos 28 perde o serviço completo; 12 ficam degradados e dependem de retry no cliente.

A fonte não diz como a atribuição é feita. A biblioteca Infima (Route 53) traz implementações de `ShuffleShard`; escolher os workers de forma determinística a partir do identificador do cliente (um hash) é o desenho usual (**inferência**).

## Resultados

A fonte tem poucos números medidos; os que cita:

- Combinatória: 28 shards possíveis com 8 workers e pares; ~730 bilhões com 2.048 e quádruplas; impacto de 1/28 contra 25% no sharding comum, 7 vezes menor.
- Custo evitado: aparelhos para cobrir todos os domínios custariam dezenas de milhões e meses; shuffle sharding "geralmente sai sem custo adicional" porque é um jeito de arrumar recursos existentes.
- Efeito operacional (qualitativo): num ataque a um domínio, o tráfego dos seus quatro virtuais dispara e os demais domínios não notam.
- O artigo não traz tempo de atuação, percentual de disponibilidade, nem volume de ataque mitigado.

## Lição reaproveitável

Padrão: **em vez de repartir clientes em grupos disjuntos, dê a cada um uma combinação própria de recursos e peça aos clientes que tolerem falha parcial (retry).**

1. O benefício **melhora** com mais workers e mais clientes (a maioria dos desafios de escala piora). Com C(n, k) combinações, o impacto esperado cai de forma muito mais rápida que 1/número de shards.
2. Exige clientes que tentem outro endpoint do seu shard. Sem retry e failover no cliente, os 12 shards degradados do exemplo ficam com erros. Casa com retries com backoff e jitter e com limite de retentativas.
3. Combine com detecção do cliente ruidoso e **isolamento dele** em capacidade dedicada.
4. O refinamento citado na fonte é o **shuffle sharding recursivo**: aplicar em camadas, isolando "o cliente do seu cliente".

**Quando aplicar:** serviço multi-tenant com muitos clientes, em que a falha de um (inundação, requisição venenosa, bug acionado por um dado) pode cascatear; filas, bancos, balanceadores e DNS são exemplos de "workers". **Quando não aplicar:** poucos clientes (as combinações não bastam para isolar), carga pouco divisível entre workers (cada cliente precisa de capacidade que não cabe em k workers) ou clientes que não toleram retry; também não substitui quotas e rate limiting por tenant, que atacam o excesso na origem. Custo escondido (**inferência**): mapear cliente para shard exige um roteador consistente e observabilidade por shard.

## Como usar numa entrevista

Cite em: "como isolar clientes ruidosos num serviço multi-tenant", "como reduzir o raio de impacto", "projete um DNS/CDN/limitador compartilhado", "um cliente derrubou todo mundo, como evitar", "sharding vs shuffle sharding".

Frase pronta: "Sharding comum limita o impacto a 1/N, por exemplo 25% com 4 shards. A AWS usa shuffle sharding no Route 53: cada domínio recebe quatro de 2.048 name servers virtuais, cerca de 730 bilhões de combinações, e nunca divide mais de dois deles com outro domínio. Atacado um domínio, os outros praticamente não percebem, desde que os clientes tentem de novo em outro servidor do seu shard."

Aprofundamentos que o entrevistador pode puxar: a conta de C(n, k) e o impacto esperado; como o cliente faz failover dentro do shard; como atribuir shards de forma estável; como combinar com quotas e com isolamento do ofensor.

## Ligações com o Atlas

- [Noisy neighbor](../../assuntos/multi-tenancy/05-noisy-neighbor.md): o problema que o shuffle sharding ataca.
- [Quotas por tenant](../../assuntos/multi-tenancy/06-quotas-por-tenant.md): a defesa complementar na origem do excesso.
- [Posicionamento e roteamento de tenants](../../assuntos/multi-tenancy/07-posicionamento-e-roteamento-de-tenants.md): como mapear cada tenant ao seu conjunto de recursos.
- [Bulkhead e isolamento de recursos](../../assuntos/resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos.md): o princípio de compartimentar para conter a falha.
- [Arquitetura celular e redução do raio de impacto](../../assuntos/resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto.md): a outra técnica de isolamento; células são disjuntas, shuffle shards se sobrepõem.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): o sharding comum que serve de linha de base.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): uma forma estável de atribuir clientes a workers.
- Perguntas relacionadas: [Sharding vs replicação](../conceituais/05-sharding-vs-replicacao.md), [Consistent hashing](../conceituais/18-consistent-hashing.md), [Limitador de taxa](../system-design/02-limitador-de-taxa.md).

## Referências

**Blogs**
- Colm (AWS), *Workload isolation using shuffle sharding*, Amazon Builders' Library — https://aws.amazon.com/builders-library/workload-isolation-using-shuffle-sharding/ (cópia aberta também em https://builder.aws.com/content/3F06NpJ8YeoIGP8VHTw4n81pFn8/workload-isolation-using-shuffle-sharding) — embasa: origem no DDoS, sharding comum a 25%, 28 combinações, 1/28 e 7 vezes melhor, 2.048 name servers virtuais, 730 bilhões de combinações, no máximo dois compartilhados (fonte primária da empresa)

**Sites/guias de referência**
- AWS Labs, *Route53 Infima* (README) — https://github.com/awslabs/route53-infima — embasa: existência da biblioteca de código aberto com o tipo `ShuffleShard` para aumentar exponencialmente o isolamento entre clientes
- AWS, *Reducing the Scope of Impact with Cell-Based Architecture* — https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/reducing-scope-of-impact-with-cell-based-architecture.html — embasa: objetivo de dar a clientes de ambiente multi-tenant a experiência de single-tenant e o contraste com as outras técnicas de isolamento
