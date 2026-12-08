---
categoria: casos-reais
slug: instagram-contador-likes-denormalizado-memcache-lease
titulo: "Instagram: contador de likes denormalizado + memcache lease contra thundering herd"
empresa: "Instagram"
ano: 2016
dificuldade: pleno
frequencia: alta
atlas: [banco-de-dados/06-desnormalizacao-consciente, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/20-cache-distribuido, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica]
---

# Instagram: contador de likes denormalizado + memcache lease contra thundering herd

## Contexto e escala

O Instagram, rede de fotos e vídeos, apresentou sua infraestrutura na QCon SF 2016 (Lisa Guo, engenharia do Instagram). Números de escala dos slides: 300 milhões de usuários, 4,2 bilhões de likes por dia ("everyday" no slide), 95 milhões de uploads de foto/vídeo e 100 milhões de followers.

A pilha descrita: Django (aplicação web), PostgreSQL (usuários, mídia, amizades), Cassandra (feeds, stories, atividades e logs), memcache (cache), RabbitMQ e Celery (filas e tarefas assíncronas). Há mais de um data center: o PostgreSQL tem um mestre, com réplicas em cada região; leituras são locais e escritas cruzam regiões até o mestre. O memcache atende "milhões de leituras/escritas por segundo", é sensível à rede e operação entre regiões é "proibitiva" (palavras do slide), então cada região tem seu próprio memcache.

## O problema

Toda foto exibe "N curtidas". Mostrar esse número é a operação de leitura mais repetida do produto: cada item de cada feed pede a contagem. Dois problemas apareceram nos slides:

1. Calcular a contagem a cada leitura era caro demais.
2. Manter o cache dessa contagem correto sob escrita constante criava avalanches no banco.

## Por que a solução óbvia falhou

**Solução óbvia 1: contar na leitura.** `select count(*) from user_likes_media where media_id=12345` percorre todas as linhas de likes da mídia. O slide mostra o custo: centenas de milissegundos por consulta. Em mídia popular o custo cresce com o número de likes, justamente onde há mais leituras.

**Solução óbvia 2: cachear e invalidar a cada escrita.** Com PostgreSQL por trás e memcache na frente, o fluxo clássico é: escreveu no banco, invalidou a chave. Os slides mostram o ciclo entre regiões: o usuário C comenta em DC1 (insert no PostgreSQL do mestre, set no memcache local); a replicação leva a linha ao PostgreSQL de DC2, que dispara a invalidação do cache de DC2; o usuário R, que lê o feed em DC2, passa a depender desse cache. Numa chave quente, como a contagem de uma mídia viral, a invalidação joga fora o valor e o slide descreve o efeito: "Cache invalidated. All djangos try to access DB". É o thundering herd: centenas de processos Django, no mesmo instante, falham no cache e disparam a mesma consulta cara. A proteção do cache vira a fonte da sobrecarga do banco.

## Solução recomendada

O que o Instagram fez, em duas peças que se complementam:

**Peça 1: contador denormalizado.** Em vez de `count(*)` sobre `user_likes_media`, passaram a ler uma coluna de contador na tabela `media_likes`: `select count from media_likes where media_id=12345`. Custo no slide: dezenas de microssegundos, contra centenas de milissegundos. A contagem passa de agregação sob demanda a dado pré-computado, uma linha por mídia. Os slides não mostram como o contador é incrementado; o desenho abaixo (incremento junto com o insert do like) é **inferência** do padrão usual de denormalização.

**Peça 2: memcache lease.** Quando a chave é invalidada, o primeiro cliente que falha recebe uma concessão (lease) para preencher o cache; os demais, em vez de ir ao banco, esperam ou usam o valor antigo (stale). Sequência do slide: d1 faz `lease-get` e recebe a concessão para preencher; d2 faz `lease-get` e recebe "wait or use stale"; d1 lê do banco e faz `lease-set`; um `lease-get` posterior de qualquer cliente é hit. Apenas um Django vai ao banco por chave invalidada.

```mermaid
sequenceDiagram
    participant U as Usuário
    participant D1 as Django d1
    participant D2 as Django d2
    participant M as memcache
    participant DB as PostgreSQL

    Note over U,DB: Escrita (inferência: incremento no mesmo commit do like)
    U->>D1: curtir mídia 12345
    D1->>DB: insert em user_likes_media + update media_likes.count (1 transação)
    D1->>M: invalida chave da contagem

    Note over D1,DB: Leitura após invalidação (lease do slide)
    D1->>M: lease-get(count:12345)
    M-->>D1: miss + lease (preencha você)
    D2->>M: lease-get(count:12345)
    M-->>D2: wait or use stale
    D1->>DB: select count from media_likes where media_id=12345
    DB-->>D1: valor
    D1->>M: lease-set(valor)
    D2->>M: lease-get(count:12345)
    M-->>D2: hit
```

**Como o lease funciona por dentro.** Os slides só mostram o protocolo. O mecanismo está no paper do Facebook "Scaling Memcache at Facebook" (NSDI 2013), seção 3.2.1, que o Instagram, como parte do Facebook, tinha como referência de memcache (a relação entre os dois sistemas é **inferência**, a palestra não a detalha): o lease é um token de 64 bits ligado à chave, devolvido numa falta de cache; o cliente o apresenta ao gravar, e o servidor rejeita a gravação se um delete invalidou o token no meio (evita *stale set*, quando escritas concorrentes chegam fora de ordem). Para o herd, o servidor emite um token por chave só uma vez a cada 10 segundos por padrão; quem pede nesse intervalo recebe a instrução de esperar um instante, e como o portador do lease normalmente grava em poucos milissegundos, a nova tentativa costuma achar o dado. Além disso, o valor invalidado fica numa estrutura de itens recém-apagados e pode ser devolvido marcado como stale, o que permite seguir sem esperar. O paper observa que, como o valor em cache tende a ser um retrato monotonicamente crescente do banco, a maioria das aplicações tolera o stale sem mudança. Contador de likes é um caso perfeito: ver 9.998 em vez de 10.000 curtidas por alguns milissegundos não machuca ninguém.

## Resultados

- Leitura da contagem: de centenas de milissegundos (`count(*)`) para dezenas de microssegundos (coluna de contador), segundo os slides do Instagram.
- Lease: os slides do Instagram não trazem número de ganho. O único medido na fonte complementar é do **Facebook**, não do Instagram: num conjunto de chaves propensas a herd, observado por uma semana, o pico de consultas ao banco caiu de 17 mil/s sem leases para 1,3 mil/s com leases (paper NSDI 2013). Use como ordem de grandeza do mecanismo, não como resultado do Instagram.

## Lição reaproveitável

Padrão: **contador denormalizado + cache com proteção contra stampede**.

1. Se uma leitura muito frequente depende de uma agregação (contagem, soma, média), guarde o resultado numa coluna e atualize na escrita. Troca-se custo de leitura (proporcional ao volume) por custo de escrita (constante) e por um risco de divergência.
2. Ponha um cache na frente do valor pré-computado, mas trate a invalidação de chave quente como evento perigoso: deixe um único leitor reconstruir (lease, lock de reconstrução, coalescência de requisições) e sirva o valor antigo ao resto (stale-while-revalidate).

**Quando aplicar:** razão leitura/escrita alta; valor tolera atraso curto (contagens, métricas de exibição); poucas chaves concentram o tráfego (mídia viral).

**Quando não aplicar:** o número precisa ser exato e auditável (saldo, estoque): lá, o contador precisa de transação e reconciliação, e servir stale é proibido. Também não vale se a leitura é rara (a denormalização vira só custo na escrita) ou se a escrita na mesma linha é tão intensa que o contador vira ponto de contenção (nesse caso, contadores fragmentados ou agregação assíncrona em lote; isso é extensão minha, não está nos slides). Denormalizar obriga a definir quem mantém o contador consistente com a tabela de fatos, e a reconciliar quando divergir.

## Como usar numa entrevista

Cite em: "projete curtidas/reações" (e a variante "comentários e curtidas ao vivo"), "contador de visualizações", "feed de rede social", "cache distribuído" e qualquer pergunta em que apareça "como evitar que um cache miss derrube o banco".

Frase pronta: "Eu não contaria linhas a cada leitura: o Instagram mediu `count(*)` em centenas de milissegundos contra dezenas de microssegundos numa coluna de contador, então guardo o contador denormalizado e o atualizo na escrita. E, para o cache dele, uso lease: na invalidação só um cliente vai ao banco, os outros esperam ou leem o valor antigo, evitando o thundering herd."

Aprofundamentos que o entrevistador pode puxar: como manter o contador consistente com a tabela de likes (mesma transação, ou evento e reconciliação periódica); idempotência do like (chave única usuário+mídia); o que acontece em multi-região, com escrita no mestre e leitura em réplica atrasada.

## Ligações com o Atlas

- [Desnormalização consciente](../../assuntos/banco-de-dados/06-desnormalizacao-consciente.md): o custo e o risco de guardar o contador pré-computado.
- [Invalidação e consistência de cache](../../assuntos/escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache.md): por que invalidar a cada escrita é perigoso e como ficar consistente.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): o thundering herd e as defesas (lease, coalescência, stale).
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): memcache em cluster e por região.
- [Locks distribuídos, leases e fencing tokens](../../assuntos/concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md): a ideia geral de lease e token (o lease do memcache é um caso específico, com token por chave).
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): por que servir um valor levemente antigo é aceitável aqui.
- Perguntas relacionadas: [Cache stampede após expiração](../incidentes/04-cache-stampede-apos-expiracao.md), [Comentários e curtidas ao vivo](../system-design/28-comentarios-e-curtidas-ao-vivo.md), [Cache distribuído](../system-design/13-cache-distribuido.md).

## Referências

**Livros**
- Martin Kleppmann, *Designing Data-Intensive Applications* — https://dataintensive.net/ — embasa: indicação do livro de referência sobre dados derivados e consistência eventual; só a página oficial foi aberta (não cita derived data nem cache, e o capítulo no O'Reilly retornou 403), então nenhuma afirmação do texto depende dele

**Artigos/papers**
- Lisa Guo (Instagram), *Scaling Instagram Infrastructure*, QCon SF 2016, slides — https://qconsf.com/sf2016/system/files/presentation-slides/scaling_instagram_infrastructure_-_qcon_sf_2016.pdf — embasa: escala, `count(*)` vs coluna de contador, thundering herd e sequência do lease (fonte primária da empresa)
- Rajesh Nishtala et al., *Scaling Memcache at Facebook*, NSDI 2013, seção 3.2.1 — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: mecanismo de lease (token de 64 bits, um token a cada 10 s por chave, valores stale) e a queda de 17 mil/s para 1,3 mil/s consultas ao banco no Facebook
