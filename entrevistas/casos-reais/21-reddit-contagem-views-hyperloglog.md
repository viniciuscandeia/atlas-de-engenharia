---
categoria: casos-reais
slug: reddit-contagem-views-hyperloglog
titulo: "Como o Reddit conta views únicas de posts com HyperLogLog"
empresa: "Reddit"
ano: 2018
dificuldade: senior
frequencia: alta
atlas: [escalabilidade-e-performance/27-estruturas-de-dados-probabilisticas, escalabilidade-e-performance/20-cache-distribuido, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, sistemas-distribuidos-e-consistencia/19-crdts]
---

# Como o Reddit conta views únicas de posts com HyperLogLog

## Contexto e escala

O Reddit, rede de comunidades e discussões, queria mostrar a criadores de conteúdo e moderadores quantas pessoas viram cada post, além de votos e comentários, que eram os únicos indicadores de atividade. O sistema foi descrito num post do blog de engenharia da empresa (24 de maio de 2017, Krishnan Chandra) e numa palestra do mesmo autor, "Counting is Hard: Probabilistic Algorithms for View Counting at Reddit", no QCon.ai (gravada em 15 de maio de 2018). O campo `ano` do arquivo segue o metadado da palestra; o post é de 2017.

Escala citada no post: há posts com mais de 1 milhão de visitantes únicos (o exemplo é um post do r/pics). O post não informa o volume total de eventos por segundo.

## O problema

Quatro requisitos, segundo o post:

1. Contagem em tempo real ou quase real, sem agregados diários ou horários.
2. Cada usuário contado uma só vez dentro de uma janela curta de tempo.
3. O número exibido deve ficar a poucos pontos percentuais do valor real.
4. Rodar em escala de produção, processando eventos em poucos segundos.

Para manter contagem exata em tempo real seria preciso saber se aquele usuário já viu aquele post antes, o que significa guardar, por post, o conjunto de quem já visitou e consultar esse conjunto a cada evento.

## Por que a solução óbvia falhou

**Solução óbvia: um conjunto de usuários por post em memória** (tabela hash com o ID do post como chave). O post diz que funciona para posts pouco acessados e fica muito difícil de escalar quando o post viraliza: vários posts têm mais de 1 milhão de visitantes únicos, e armazenar todos os IDs e consultar o conjunto com frequência pesa em memória e CPU. A conta do post: 1 milhão de IDs de 8 bytes são 8 MB só para contar os únicos de **um** post. Sobre o overhead real de uma tabela hash em memória, o post não diz; é **inferência** minha que seria maior que os 8 MB.

Como contagem exata não era viável, o time considerou dois estimadores de cardinalidade: contagem probabilística linear (muito precisa, mas memória cresce linearmente com o conjunto) e HyperLogLog (memória cresce de forma sublinear, mas menos precisão que a linear).

## Solução recomendada

O que o Reddit fez: HLL em Redis, dentro de um pipeline em dois estágios sobre Kafka (log de eventos).

**Escolha da implementação.** Consideraram o Algebird (Scala), o stream-lib (Java, HyperLogLog++) e o HLL do Redis, e escolheram o do Redis por ser bem documentado, configurável e fácil de integrar, e porque tira a parte pesada em CPU e memória do aplicativo de contagem e a põe num servidor dedicado. O post lembra que muitas implementações são híbridas: contagem linear (representação *esparsa*) para conjuntos pequenos e HLL (representação *densa*) acima de um limiar, descrito no paper do HyperLogLog++ do Google.

**Pipeline.**

1. Quando alguém vê um post, um evento vai a um servidor coletor, que agrupa em lote e grava no Kafka.
2. **Nazar**, um consumidor Kafka, aplica regras para decidir se o evento deve ser contado (por exemplo, visualizações repetidas do mesmo usuário num intervalo curto), mantendo estado no Redis. Ele devolve ao Kafka o evento com um sinalizador booleano "contar ou não". O nome vem do amuleto em forma de olho que protege contra o mal.
3. **Abacus**, segundo consumidor, lê esses eventos. Se o sinalizador manda contar, verifica se já existe um HLL no Redis para aquele post: se existe, faz `PFADD`; se não, busca o HLL no Cassandra (banco que guarda de forma durável os HLLs e as contagens) e o grava no Redis com `SET`. Isso costuma ocorrer com posts antigos cujo contador foi despejado do Redis.
4. Periodicamente, o Abacus escreve no Cassandra o HLL completo e a contagem de cada post, em lotes de 10 segundos por post para não sobrecarregar o cluster.

```mermaid
flowchart LR
    A["Usuário vê o post"] --> B["Coletor de eventos, em lote"]
    B --> K1["Kafka: eventos brutos"]
    K1 --> N["Nazar: regras de contagem, estado no Redis"]
    N --> K2["Kafka: evento com flag contar ou não"]
    K2 --> AB["Abacus: conta ou ignora"]
    AB -->|contar| R{"HLL do post no Redis?"}
    R -->|sim| P["PFADD no Redis"]
    R -->|não| C["Lê HLL do Cassandra e faz SET no Redis"]
    C --> P
    P --> V["Contagem exibida: PFCOUNT"]
    P -. "a cada 10 s por post" .-> D["Cassandra: HLL e contagem persistidos"]
```

O documento do Redis confirma as propriedades usadas: HLL ocupa até 12 KB e tem erro padrão de 0,81%, `PFADD` e `PFCOUNT` são de custo constante e `PFMERGE` une sketches. A origem desses 12 KB e 0,81% na conta é minha: 16.384 registradores de 6 bits dão 12 KB, e 1,04/√16.384 = 0,81% (**inferência**, que bate com o paper e com a documentação).

## Resultados

Do post:

- Um HLL contando mais de 1 milhão de IDs ocupa 12 KB, contra 8 MB do conjunto exato de IDs de 8 bytes: 0,15% do espaço (12 KB / 8 MB = 0,0015, conta confere).
- O requisito de erro era "poucos pontos percentuais" e o de latência, "poucos segundos" (requisitos, não medições).

O post **não** traz o erro medido em produção, a latência real do pipeline, nem o volume de eventos por segundo. A palestra (a página do InfoQ que abri só tem o resumo; slides e vídeo não li) pode ter mais números, que não usei.

## Lição reaproveitável

**Padrão:** separar "devemos contar este evento?" (regras de fraude e repetição, num estágio) de "contar" (estrutura aproximada de memória fixa, em outro). A contagem de distintos usa um sketch por entidade (um HLL por post) em memória, com persistência periódica do sketch e recarga sob demanda quando o cache o despeja.

**Quando aplicar:** contagem de únicos por entidade com cauda longa e alguns itens gigantes (posts virais, vídeos, páginas), onde a memória por entidade precisa ser limitada; exibição de métricas em que alguns por cento de erro são aceitáveis; pipelines em que o log de eventos (Kafka) permite separar filtragem e contagem.

**Quando não aplicar:** quando a contagem precisa ser exata (cobrança por visualização, auditoria); quando é preciso saber *quem* viu (o sketch não guarda os elementos) ou remover um evento depois; quando o número de entidades é pequeno e o conjunto exato cabe em memória. Atenção à regra "uma vez por janela curta": um HLL por si só conta distintos sem noção de tempo, então a janela curta é tratada pela regra do Nazar, não pelo sketch (o post descreve a regra de repetição curta no Nazar; que o HLL por post conte únicos sem janela é **inferência** minha sobre o desenho).

## Como usar numa entrevista

Cite em: "projete contador de visualizações únicas", "feed de rede social", "analytics de posts ou vídeos", "como contar usuários distintos sem guardar todos os IDs", "como reduzir memória de um conjunto gigante".

Frase pronta: "Guardar o conjunto de IDs por post custa 8 MB para 1 milhão de leitores, pelo exemplo do Reddit. Eles usam um HyperLogLog por post no Redis: cerca de 12 KB, erro de poucos por cento, `PFADD` por view. Um consumidor antes filtra visualizações repetidas, outro conta, e o HLL é persistido em lotes de 10 segundos num banco durável para sobreviver ao despejo do cache."

Aprofundamentos prováveis: por que não contar exato (memória por post viral); sparse e dense; o que acontece se o Redis perder o HLL (recarrega do Cassandra, perdendo no máximo o intervalo desde a última gravação, o que é inferência da arquitetura descrita); idempotência do reprocessamento (`PFADD` do mesmo elemento é idempotente por construção do sketch, conhecimento geral).

## Ligações com o Atlas

- [Estruturas de dados probabilísticas](../../assuntos/escalabilidade-e-performance/27-estruturas-de-dados-probabilisticas.md): HLL e o trade-off de erro por memória.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): o Redis com despejo e recarga do banco durável.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): deduplicar por usuário no estágio Nazar.
- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): como os dois consumidores Kafka escalam.
- [CRDTs](../../assuntos/sistemas-distribuidos-e-consistencia/19-crdts.md): a fusão de sketches por máximo, idempotente e comutativa.
- Perguntas relacionadas: [Comentários e curtidas ao vivo](../system-design/28-comentarios-e-curtidas-ao-vivo.md), [Agregador de cliques em anúncios](../system-design/26-agregador-de-cliques-em-anuncios.md).

## Referências

**Blogs**
- Krishnan Chandra, *View Counting at Reddit*, blog de engenharia do Reddit, 24/05/2017 (cópia do Internet Archive; o endereço original agora redireciona à página de notícias da empresa) — https://web.archive.org/web/2018/https://redditblog.com/2017/05/24/view-counting-at-reddit/ — embasa: requisitos, conjunto exato inviável, 8 MB contra 12 KB, escolha do Redis, pipeline Kafka com Nazar e Abacus, `PFADD`, Cassandra, lotes de 10 s (fonte primária da empresa)

**Artigos/papers**
- Philippe Flajolet et al., *HyperLogLog: the analysis of a near-optimal cardinality estimation algorithm*, AofA 2007 — https://algo.inria.fr/flajolet/Publications/FlFuGaMe07.pdf — embasa: erro padrão de cerca de 1,04/√m com memória fixa, base do cálculo de 0,81% para o Redis

**Sites/guias de referência**
- Krishnan Chandra, *Counting is Hard: Probabilistic Algorithms for View Counting at Reddit*, QCon.ai 2018, InfoQ — https://www.infoq.com/presentations/algorithms-counting-reddit — embasa: data da palestra, autor e tema (só a página de resumo foi aberta; nenhum número do texto vem dela)
- Redis, *HyperLogLog* (documentação) — https://redis.io/docs/latest/develop/data-types/probabilistic/hyperloglogs/ — embasa: até 12 KB, erro padrão de 0,81%, `PFADD`/`PFCOUNT`/`PFMERGE` em custo constante
