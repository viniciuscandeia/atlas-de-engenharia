---
categoria: casos-reais
slug: facebook-hyperloglog-presto
titulo: "Como o Facebook conta valores distintos com ~1 KB usando HyperLogLog no Presto"
empresa: "Facebook"
ano: 2018
dificuldade: senior
frequencia: alta
atlas: [escalabilidade-e-performance/27-estruturas-de-dados-probabilisticas, observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, sistemas-distribuidos-e-consistencia/19-crdts, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao]
---

# Como o Facebook conta valores distintos com ~1 KB usando HyperLogLog no Presto

## Contexto e escala

O Facebook mantém um data warehouse consultado com o Presto, motor de SQL distribuído da própria empresa. O post de engenharia "HyperLogLog in Presto: A significantly faster way to handle cardinality estimation" (dezembro de 2018) descreve como a empresa passou a contar valores distintos (pessoas por semana, servidores por cluster, usuários por experimento de A/B) com sketches HyperLogLog (HLL). O post não dá volume de linhas nem de eventos; a escala aparece só como impossibilidade de contar exato: pessoas distintas por semana numa única máquina com SQL tradicional "levaria dias e terabytes de memória".

## O problema

`COUNT(DISTINCT x)` exige lembrar todos os valores já vistos (ou ordená-los) para não contar o mesmo duas vezes. Memória e CPU crescem com a cardinalidade. Além disso, o resultado exato **não é recomponível**: o número de distintos por dia não permite obter o número de distintos por semana (a mesma pessoa aparece em vários dias), então cada janela nova (7, 28, 84 dias) exigiria reler os dados brutos.

## Por que a solução óbvia falhou

**Solução óbvia: `COUNT(DISTINCT)` exato, em SQL.** Num conjunto grande, o motor mantém uma estrutura com todos os valores (hash set) ou ordena tudo. Segundo o post, para as perguntas do Facebook isso é impraticável por tempo e por memória. E mesmo que uma consulta isolada coubesse, o resultado não pode ser somado entre dias, clusters ou dimensões, o que força varreduras completas a cada recorte novo (a parte sobre recorte é inferência a partir dos exemplos de roll-up do post; o argumento de que o distinto exato não soma é lógico, não está escrito assim).

## Solução recomendada

O que o Facebook fez: usar HyperLogLog como tipo de dado de primeira classe no Presto, guardado e fundido como qualquer outra coluna.

**Como o HLL funciona.** Cada valor passa por uma função de hash; parte do hash escolhe um *bucket* e cada bucket guarda só um máximo (a posição do primeiro bit 1 observado no restante do hash); a estimativa combina os buckets por uma média harmônica (descrição do paper de Flajolet et al., que é a base do algoritmo; o post do Facebook explica a ideia com a família LogLog). O tamanho é fixo, cerca de 1 KB segundo o post, independente da quantidade de elementos. O paper original (Flajolet et al., 2007) dá erro padrão típico de cerca de 1,04/√m para m registradores e cita estimativas de cardinalidades além de 10^9 com 2% de erro usando 1,5 KB.

**Representação no Presto.** O post descreve duas formas: *esparsa* (entradas de 32 bits ordenadas por índice de bucket, quase exata em baixa cardinalidade) e *densa* (número fixo de buckets, valores guardados como deltas de 4 bits sobre o mínimo, com lista de estouro). O Presto começa esparso e converte para denso quando a estrutura esparsa passa de um limite de memória. Erros padrão citados: `approx_distinct` por padrão cerca de 2,3% (e erro zero abaixo de 256 distintos); `approx_set` com 4.096 buckets, cerca de 1,6%.

**A propriedade-chave: fusão sem perdas.** A união de dois sketches é o máximo, bucket a bucket, o que é associativo, comutativo e idempotente. Dá para calcular sketches em paralelo em várias máquinas (mesma função de hash e mesmo número de buckets) e juntá-los, e também *guardar* o sketch e fundi-lo depois. Funções do post: `approx_set(x)` cria o sketch, `merge(hlls)` une, `cardinality(hll)` estima, `empty_approx_set()` evita NULL que quebraria a fusão, e `CAST` para `VARBINARY` permite persistir em tabelas Hive.

```mermaid
flowchart TD
    A["Eventos brutos: 1 linha por evento"] --> B["GROUP BY dia e dimensão com approx_set"]
    B --> C["Sketch HLL de cerca de 1 KB por grupo, salvo como VARBINARY"]
    C --> D["merge: máximo por bucket"]
    D --> E["Roll-up: cluster, semana, mês ou janela de 7, 28, 84 dias"]
    E --> F["cardinality: contagem estimada"]
    A -. "caminho antigo: COUNT DISTINCT exato, dias e terabytes" .-> G["Resultado exato, sem reuso"]
```

**Exemplos do post.** (1) 1.000.000 de linhas, 20 clusters com 50 servidores cada: agrupar por (cluster, servidor) gera 20 x 50 = 1.000 linhas de sketches; fundindo-as obtêm-se as 20 contagens por cluster sem nova leitura dos dados brutos. (2) Sketches diários ou semanais podem ser fundidos para qualquer janela (mês, ou 1 a 15 de julho) sem reler os brutos; um pipeline semanal pode produzir contagens de 7, 28 e 84 dias.

## Resultados

Do post:

- O mesmo cálculo que numa máquina com SQL tradicional levaria "dias e terabytes de memória" roda no Presto com HLL em 12 horas com menos de 1 MB de memória.
- Algumas consultas terminam em minutos, incluindo análises de milhares de testes A/B.
- Acelerações de 7x a 1.000x, conforme o problema. O post não dá benchmark por trás dessa faixa, então trate-a como ordem de grandeza declarada, não como medida reproduzível.
- Memória de cerca de 1 KB por sketch, com erro padrão na faixa de 1,6% a 2,3% nas configurações citadas.

O post não informa o hardware, o volume exato de dados nem a comparação de erro real contra o valor exato em produção.

## Lição reaproveitável

**Padrão:** quando a pergunta é "quantos distintos?" e a precisão exata não é obrigatória, substitua o conjunto por um *sketch* mesclável de tamanho fixo. O ganho não é só memória: como a fusão é o máximo por bucket (um semirreticulado, no vocabulário de CRDTs; essa ligação é **inferência** minha, o post não a menciona), o sketch pode ser persistido e recomposto por qualquer dimensão ou janela, transformando uma varredura em uma agregação sobre resumos pequenos.

**Quando aplicar:** usuários únicos, visitantes únicos, IPs distintos, cardinalidade de métricas; relatórios com muitos recortes (dia, país, produto) e janelas variáveis; pipelines em lote ou *streaming* que precisam compor agregados.

**Quando não aplicar:** quando o número precisa ser exato e auditável (faturamento, conciliação, contagem legal); quando o erro de ~1 a 2% muda a decisão; quando há que **listar** ou testar pertinência (o sketch não guarda os elementos: não responde "o usuário X está aí?", nem permite remover); quando a cardinalidade é pequena e o conjunto exato cabe de sobra em memória (o próprio Presto, em modo esparso, fica quase exato nessa faixa). Interseção de sketches não é fusão e perde precisão (conhecimento geral sobre HLL, fora do post).

## Como usar numa entrevista

Cite em: "usuários ativos únicos por dia, semana e mês", "contador de visualizações únicas", "top-k e cardinalidade em escala", "métricas com alta cardinalidade", "como acelerar `COUNT(DISTINCT)`".

Frase pronta: "Eu não faria COUNT DISTINCT exato em escala: o Facebook relata que levava dias e terabytes e, com HyperLogLog no Presto, o mesmo cálculo rodou em 12 horas com menos de 1 MB. O sketch tem cerca de 1 KB fixo, erro de uns 2%, e a união é o máximo por bucket. Então guardo um sketch por dia e dimensão e fundo para qualquer janela, sem reler os brutos."

Aprofundamentos prováveis: por que o erro é relativo e independe da cardinalidade; esparso versus denso; por que não dá para subtrair ou testar pertinência; como escolher o número de buckets (mais buckets, menos erro, mais memória); alternativa exata quando a cardinalidade é baixa.

## Ligações com o Atlas

- [Estruturas de dados probabilísticas](../../assuntos/escalabilidade-e-performance/27-estruturas-de-dados-probabilisticas.md): HLL, Bloom filter e count-min como família, e o trade-off precisão por memória.
- [Métricas: tipos, modelo e cardinalidade](../../assuntos/observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade.md): cardinalidade como custo e como número a estimar.
- [CRDTs](../../assuntos/sistemas-distribuidos-e-consistencia/19-crdts.md): fusão associativa, comutativa e idempotente, que é o que torna o sketch mesclável.
- [Coordenação mínima e monotonicidade](../../assuntos/sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade.md): por que agregados monotônicos dispensam coordenação.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): deduplicação exata, o contraponto ao sketch aproximado.
- Perguntas relacionadas: [Top-K em janelas de tempo](../system-design/17-top-k-em-janelas-de-tempo.md), [Agregador de cliques em anúncios](../system-design/26-agregador-de-cliques-em-anuncios.md).

## Referências

**Artigos/papers**
- Philippe Flajolet, Éric Fusy, Olivier Gandouet, Frédéric Meunier, *HyperLogLog: the analysis of a near-optimal cardinality estimation algorithm*, AofA 2007 — https://algo.inria.fr/flajolet/Publications/FlFuGaMe07.pdf — embasa: erro padrão de cerca de 1,04/√m, 2% com 1,5 KB para cardinalidades além de 10^9, paralelização ótima

**Blogs**
- Facebook Engineering, *HyperLogLog in Presto: A significantly faster way to handle cardinality estimation*, 2018 — https://engineering.fb.com/2018/12/13/data-infrastructure/hyperloglog/ — embasa: dias e terabytes contra 12 horas e menos de 1 MB, 7x a 1.000x, esparso e denso, funções do Presto, exemplos de roll-up (fonte primária da empresa)

**Sites/guias de referência**
- Redis, *HyperLogLog* (documentação) — https://redis.io/docs/latest/develop/data-types/probabilistic/hyperloglogs/ — embasa: outra implementação do mesmo mecanismo (até 12 KB e erro padrão de 0,81%, `PFADD`, `PFCOUNT`, `PFMERGE`), útil como ponto de comparação de tamanho e erro
