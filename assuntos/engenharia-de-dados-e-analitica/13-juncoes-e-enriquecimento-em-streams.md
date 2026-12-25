---
assunto: engenharia-de-dados-e-analitica
topico: juncoes-e-enriquecimento-em-streams
resumo: "Como combinar fluxos entre si e com dados de referência: tipos de junção, estado exigido, junção temporal pela versão vigente, consulta externa versus cópia local, co-particionamento, chave ausente ou atrasada e distorção."
quando_ler: "ao projetar um job de streaming que correlaciona dois fluxos, enriquece eventos com dados de referência ou reprocessa histórico com junção"
relacionados: [engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams, engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados, engenharia-de-dados-e-analitica/12-estado-checkpoints-e-exatamente-uma-vez, engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream, engenharia-de-dados-e-analitica/15-operacao-de-jobs-de-streaming, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, banco-de-dados/INDICE, escalabilidade-e-performance, mensageria-e-processamento-assincrono]
---
# Junções e enriquecimento em streams

## Conceitos

**Por que junção em stream é diferente.** Em lote, os dois lados da junção existem por inteiro e o motor escolhe a estratégia. Em stream, cada lado é ilimitado e os eventos chegam em qualquer ordem e a qualquer momento. Um evento só encontra seu par se o processador **lembrar** o que já viu do outro lado. Toda junção em stream é, portanto, uma decisão sobre **qual estado manter, por quanto tempo e segundo qual noção de tempo**. Algoritmos de junção e planos de consulta em bancos não são tema aqui: ver [banco-de-dados](../banco-de-dados/INDICE.md).

**Fluxo e tabela são dois lados da mesma moeda.** Um fluxo de eventos é uma sequência de fatos imutáveis. Uma tabela, no contexto de streams, é o **estado resultante de um fluxo de mudanças** (changelog): cada registro é um upsert da chave, e um registro com valor nulo (lápide) é uma remoção. Isso permite tratar dados de referência (cadastro, preço, taxa) como mais um fluxo e juntá-lo com os demais.

**Taxonomia das junções.**

| Tipo | Entradas | Quem dispara saída | Estado exigido | Limite natural do estado |
|---|---|---|---|---|
| Fluxo-fluxo por janela ou por intervalo | dois fluxos de eventos | evento de qualquer lado | eventos recentes dos dois lados | janela ou intervalo de tempo, avançado pela marca d'água |
| Fluxo-tabela (assimétrica) | fluxo + changelog de referência | apenas o evento do fluxo | último valor (ou versões) de cada chave da tabela | cardinalidade da tabela (ou retenção de versões) |
| Tabela-tabela | dois changelogs | mudança em qualquer lado | último valor de cada chave dos dois lados | cardinalidade das duas tabelas |
| Junção regular não limitada | dois fluxos sem limite de tempo | qualquer lado, inclusive revisões de resultado | os dois lados inteiros, para sempre | nenhum, salvo expiração configurada (que pode alterar o resultado) |
| Junção temporal por tempo de evento | fluxo + tabela versionada | apenas o evento do fluxo | versões da tabela desde a marca d'água | retenção de versões atrelada ao tempo de evento |
| Consulta externa por evento (lookup) | fluxo + serviço ou banco externo | apenas o evento do fluxo | nenhum no job (estado fica no serviço) | não há; o custo vai para latência e carga no serviço |

**Fluxo-fluxo.** Correlaciona eventos que ocorrem próximos no tempo (exibição e clique, pedido e pagamento). Exige uma condição de igualdade de chave **e** um limite de tempo: sem o limite, o estado cresce sem fim. A janela pode ser simétrica (qualquer evento vem primeiro) ou orientada (um evento deve preceder o outro). Variantes interna, externa à esquerda e externa completa existem, e as externas emitem linhas com nulo para quem não encontrou par; essa emissão só é segura **depois** que a marca d'água (ou um período de tolerância) garante que o par não virá mais. Duas formulações equivalentes: junção por janela (tumbling, hopping, sessão: os dois lados caem na mesma janela, saída final ao fechar a janela) e junção por intervalo (cada evento procura pares num intervalo relativo ao seu próprio tempo; saída incremental).

**Fluxo-tabela.** É o enriquecimento: o evento recebe atributos da referência (perfil do cliente, categoria do produto). É **assimétrica**: só o evento do fluxo produz saída; atualizações da tabela apenas mudam o estado, sem reemitir resultados passados. Consequência: o resultado depende da **ordem relativa** entre a chegada do evento e a chegada da atualização da referência. Se a atualização chega antes de um evento mais antigo, esse evento é enriquecido com o valor errado (futuro em relação ao tempo do evento). Se a atualização da referência chega depois, o evento pode não achar par.

**Tabela-tabela.** Mantém uma visão materializada contínua da junção de duas tabelas por chave, semelhante à junção de SQL: mudanças em qualquer lado, inclusive remoções, atualizam o resultado. A saída é ela mesma um changelog. Existe também a variante por chave estrangeira, em que a chave de junção é um atributo do valor de um dos lados e não a chave primária; ela exige redistribuição interna por chave estrangeira, e a falta de tal atributo (nulo) faz a linha ser ignorada.

**Junção temporal (versão vigente no instante do evento).** A tabela de referência é **versionada**: cada versão de uma chave tem um intervalo de validade que começa no tempo do registro e termina no início da versão seguinte. O evento é juntado com a versão válida no **seu** tempo de evento, não no tempo de processamento. O resultado fica determinístico e reproduzível em reprocessamento, e mudanças posteriores da referência não alteram resultados já emitidos. O preço do versionamento: guardar histórico por um período de retenção e esperar (via marca d'água) as atualizações atrasadas da referência antes de decidir. A variante por tempo de processamento junta com a versão **mais recente no momento em que o evento é processado**; é mais barata e é não determinística.

**Enriquecimento: consulta externa versus estado local replicado.**

- *Consulta externa (lookup)*: para cada evento, o job consulta um serviço ou banco. Sempre vê o valor "atual" no momento da consulta, não guarda estado, mas acopla a vazão do job à latência e à capacidade do serviço, e o resultado muda se o job for reprocessado depois.
- *Estado local replicado*: a referência é publicada como changelog, consumida pelo job e mantida em armazenamento local, co-localizado com o processamento. Consulta local sem rede, escala com o job e permite versionamento temporal, ao custo de memória/disco e de lidar com carga inicial, consistência da cópia e atraso de replicação. Uma variante é replicar a tabela **inteira** em toda instância (referência pequena, junção por chave não primária, sem redistribuição); ela não é sincronizada no tempo com o fluxo e dificulta o reprocessamento determinístico se a origem mudar.

**Co-particionamento.** Para juntar por chave sem rede por evento, os registros com a mesma chave dos dois lados precisam ser processados pela **mesma instância**. Isso exige: mesma chave de junção, **mesmo número de partições** e **mesma função de particionamento** nos dois fluxos. Sem isso, pares ficam em instâncias diferentes e a junção silenciosamente não encontra nada. Quando as entradas não são co-particionadas, redistribui-se (repartition) o lado necessário por chave antes de juntar; em fluxo-tabela redistribui-se o fluxo, não a tabela.

**Distorção de chaves (skew).** Chaves quentes concentram eventos e estado em uma partição, criando gargalo e pressão de memória enquanto as demais instâncias ficam ociosas. É o mesmo problema de distribuição de carga descrito em [escalabilidade-e-performance](../escalabilidade-e-performance/); aqui ele aparece com estado.

**Tempo e ordem.** Todo o raciocínio de janelas, marcas d'água e dados atrasados vem de [11-janelas-watermarks-e-dados-atrasados](./11-janelas-watermarks-e-dados-atrasados.md); estado, checkpoints e semântica de entrega vêm de [12-estado-checkpoints-e-exatamente-uma-vez](./12-estado-checkpoints-e-exatamente-uma-vez.md). Fundamentos gerais em [10-fundamentos-de-processamento-de-streams](./10-fundamentos-de-processamento-de-streams.md).

## Regras

1. **DEVE** escolher o tipo de junção pela pergunta de negócio e derivar o estado dela (tabela de taxonomia acima), antes de escolher a ferramenta. Porque: o tipo determina estado, determinismo e custo; trocar depois muda resultados.
2. **DEVE** limitar o estado de toda junção fluxo-fluxo por um intervalo ou janela de tempo, ancorado no tempo de evento e liberado pela marca d'água. Porque: sem limite, o estado cresce sem fim e o job acaba por falhar.
3. **DEVE** dimensionar o intervalo ou a janela pelo atraso real máximo entre os eventos correlacionados (medido nos dados), e não por um valor "grande por segurança". Porque: estado é proporcional à taxa de eventos vezes a largura do intervalo.
4. **DEVE** usar junção temporal por tempo de evento sempre que o resultado precisar refletir o valor da referência vigente quando o fato ocorreu (preço, taxa, política, segmento). Porque: junção pelo "último valor" corrompe o resultado quando a atualização da referência chega antes de eventos mais antigos e quando se reprocessa histórico.
5. **DEVE** exigir, na junção temporal, que a referência seja versionada e que sua chave primária esteja na condição de junção, e que os dois lados tenham marca d'água. Porque: sem versões e marca d'água não há como escolher a versão vigente nem saber quando parar de esperar.
6. **DEVE** definir a retenção de versões da referência maior que o atraso máximo tolerado dos eventos do fluxo e das atualizações da referência. Porque: consulta fora da retenção devolve vazio ou a versão errada.
7. **DEVE** garantir co-particionamento (mesma chave, mesmo número de partições, mesma função de particionamento) nas junções por chave entre fluxos, ou redistribuir explicitamente o lado necessário. Porque: sem co-particionamento a junção perde pares sem erro visível; só a contagem de partições costuma ser verificada pelo motor, a função de particionamento não.
8. **DEVE** tratar registros com chave nula como não juntáveis e contá-los em métrica, desviando-os para fila de inspeção quando o negócio exigir. Porque: motores costumam ignorá-los em silêncio, o que esconde perda de dados.
9. **DEVE** definir explicitamente a política para "par não chegou": descartar (junção interna), emitir com nulo (externa) ou emitir com valor padrão marcado como não resolvido. Porque: cada política tem semântica de negócio diferente e a omissão vira perda silenciosa.
10. **DEVE** emitir resultados de junção externa só depois da marca d'água (mais tolerância) ter passado o fim do intervalo de espera do par. Porque: emitir cedo gera falsos "sem par" que depois chegam e produzem duplicidade ou correção.
11. **DEVE** tornar o consumidor do resultado ciente de que junções com revisão (regular, tabela-tabela, externa) emitem retratações ou upserts e não somente anexos. Porque: tratar um changelog como lista de fatos duplica ou contabiliza errado.
12. **DEVERIA** preferir estado local replicado (referência publicada como changelog e mantida no job) à consulta externa por evento quando a vazão for alta, a latência for crítica ou o reprocessamento precisar ser determinístico. Porque: elimina dependência de rede por evento e permite versionar.
13. **DEVERIA** usar consulta externa por evento apenas quando a referência for grande demais para replicar, mudar com altíssima frequência ou exigir cálculo no serviço, e então com cache de curta duração, limite de concorrência, tempo limite, tentativas com recuo e chamadas assíncronas. Porque: a consulta síncrona por evento transforma a latência do serviço na vazão do job.
14. **DEVERIA** carregar a referência inteira (snapshot ou compactação do changelog) **antes** de processar eventos que dependem dela, ou segurar esses eventos até a referência estar pronta. Porque: partida a frio sem a carga inicial gera falsos "sem par".
15. **DEVERIA** replicar integralmente em cada instância somente referências pequenas e quase estáticas; nelas dispensa-se redistribuição. Porque: a cópia total multiplica memória e disco por instância e não é sincronizada com o tempo do fluxo.
16. **DEVERIA** fixar deliberadamente a ordem de junções encadeadas, começando pelas menos seletivas em volume de estado ou de menor frequência de mudança. Porque: junções de fluxos não são associativas, pois o tempo de saída de uma altera a checagem de janela da seguinte, e a ordem muda estado e resultado.
17. **DEVERIA** medir e monitorar tamanho de estado por junção, atraso entre os lados (skew de tempo), taxa de pares não encontrados e distribuição de eventos por chave. Porque: são os sinais precoces de estado explosivo, marca d'água travada e chave quente.
18. **DEVERIA** mitigar chave quente separando a chave quente (tratamento dedicado ou junção por difusão da referência pequena), ou espalhando-a em sub-chaves ("salting") com replicação do outro lado e agregação posterior. Porque: uma partição não pode ser dividida entre instâncias sem mudar a chave.
19. **DEVERIA** versionar o contrato de chave e de tempo dos fluxos juntados (qual campo é a chave, qual campo é o tempo de evento) junto aos contratos de dados ([19-contratos-de-dados](./19-contratos-de-dados.md)). Porque: mudar a chave ou a semântica do tempo de um lado quebra a junção sem falhar.
20. **EVITAR** junção regular sem limite de tempo sobre fluxos ilimitados, ou, se inevitável, defina expiração de estado ciente de que ela pode alterar o resultado. Porque: o estado guarda os dois lados para sempre; a expiração remove pares válidos antigos.
21. **EVITAR** junção por tempo de processamento ("último valor") em dados que serão reprocessados ou auditados. Porque: reexecução produz resultado diferente do original.
22. **EVITAR** usar a referência mais recente para enriquecer fatos históricos quando o negócio precisa do valor vigente na época. Porque: reescreve a história (por exemplo, cobra preço novo de pedido antigo).
23. **EVITAR** tentar sincronizar relógios entre fluxos por "esperas" fixas (sleep) no consumo. Porque: a marca d'água e a tolerância existem para isso; esperas fixas somem com a vazão e não garantem ordem.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dois fluxos de eventos precisam ser correlacionados por chave e há um limite de tempo plausível entre eles | Junção fluxo-fluxo por intervalo (resultado incremental) ou por janela (resultado final ao fechar a janela) | Sem limite plausível: reavaliar o modelo; usar junção regular só com expiração de estado explícita e aceita |
| Precisa de saída final única por período, sem resultados intermediários | Junção por janela | Precisa de reação imediata ao par: junção por intervalo |
| Enriquecer evento com referência que muda e o valor deve ser o da época do evento | Junção temporal por tempo de evento com referência versionada | Valor "de agora" basta e o dado não será reprocessado: junção por tempo de processamento ou consulta externa |
| Referência cabe em memória, é pequena e quase estática | Replicar a tabela inteira em cada instância (sem redistribuição) | Referência grande: estado local particionado e co-particionado com o fluxo |
| Referência grande ou muda muito e precisa de histórico de versões | Estado local particionado, versionado, alimentado por changelog | Se a replicação for inviável (propriedade do serviço, cálculo no serviço): consulta externa assíncrona com cache |
| Referência só existe atrás de um serviço (não publica mudanças) | Consulta externa com cache curto, tempo limite, concorrência limitada e política de falha | Se o serviço puder publicar mudanças (CDC ou eventos): migrar para estado local replicado |
| Reprocessamento histórico precisa dar o mesmo resultado | Junção temporal por tempo de evento e referência com histórico retido | Consulta externa: congelar um snapshot da referência para o reprocessamento (ver [07-backfill-e-reprocessamento](./07-backfill-e-reprocessamento.md)) |
| Manter visão contínua da junção de duas entidades por chave | Junção tabela-tabela (saída é changelog) | Só os eventos novos interessam: fluxo-tabela |
| Entradas com número de partições ou particionador diferentes | Redistribuir o lado menor (em fluxo-tabela, o fluxo) por chave antes da junção | Referência pequena: replicação integral, sem redistribuição |
| Chave quente domina uma partição | Tratar chave quente à parte, difundir referência pequena ou usar sub-chaves | Medir antes; se a distribuição for uniforme, o problema é outro (estado, tempo) |
| Evento chega sem par e o par pode vir depois | Reter até marca d'água + tolerância; então aplicar a política escolhida (descartar, nulo, valor padrão marcado) | Par nunca virá (chave nula, referência inexistente): enviar a fila de inspeção |
| Atualização da referência chega depois do evento que ela deveria alcançar | Versionamento com período de tolerância de atualizações, ou correção posterior por reprocessamento da janela | Aceitar divergência apenas se o negócio tolerar e documentar |

> Nota (posição minoritária): parte da literatura de motores de lote e de bancos trata o enriquecimento como "junção com dimensão de variação lenta" e resolve com tabela de dimensão histórica mantida no armazém ([banco-de-dados](../banco-de-dados/INDICE.md)), fora do job de streaming. A posição dominante em streaming é manter a referência como fluxo versionado no job. A abordagem do armazém é válida quando o enriquecimento pode ocorrer depois, em lote, e a latência não é crítica; ver [14-unificacao-de-lote-e-stream](./14-unificacao-de-lote-e-stream.md).

> Nota (divergência de semântica): a variante de tempo de processamento da junção temporal e a consulta externa são aceitas por alguns guias como padrão para enriquecimento simples. A posição aqui é tratá-las como atalho com custo de determinismo, aceitável quando a referência quase não muda ou quando o valor "de agora" é o requisito real.

## Checklist
**Ao planejar**

- [ ] Cada junção tem a pergunta de negócio escrita e o tipo escolhido pela taxonomia.
- [ ] Para cada junção, estão definidos: chave, campo de tempo de evento, limite de tempo ou retenção de versões e política de "par não chegou".
- [ ] Estado estimado: taxa de eventos por lado × largura do intervalo × tamanho do registro (fluxo-fluxo); cardinalidade × tamanho (tabelas); versões × retenção (temporal).
- [ ] Os fluxos juntados têm o mesmo número de partições e a mesma função de particionamento, ou a redistribuição está planejada.
- [ ] A referência é publicada como changelog compactado com chave estável, ou há decisão registrada de usar consulta externa.
- [ ] Carga inicial da referência e partida a frio estão tratadas.
- [ ] Atraso máximo tolerado dos eventos e das atualizações da referência está definido e alimenta a marca d'água e a retenção.
- [ ] Reprocessamento: o resultado deve ser reproduzível? Se sim, tempo de evento e histórico retido.
- [ ] Distribuição de chaves examinada; plano para chave quente definido.
- [ ] O consumidor sabe se a saída é anexo ou changelog.

**Ao revisar**

- [ ] Nenhuma junção fluxo-fluxo sem limite de tempo.
- [ ] Nenhuma junção temporal sem versionamento, chave primária na condição e marca d'água nos dois lados.
- [ ] Chave nula contabilizada, não ignorada em silêncio.
- [ ] Métricas existentes: tamanho de estado, par não encontrado, atraso entre lados, eventos por chave.
- [ ] Consultas externas têm tempo limite, concorrência limitada, cache e comportamento definido na falha do serviço.
- [ ] Junções encadeadas têm ordem justificada.
- [ ] Teste com eventos fora de ordem, atualização de referência antes do evento antigo, chave ausente e par que nunca chega.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Junção sem resultado algum, sem erro | Verificar co-particionamento (número de partições e função de particionamento) e a igualdade de tipo e formato da chave |
| Estado do job crescendo monotonicamente | Limitar a junção por intervalo/janela ou definir expiração; verificar marca d'água travada |
| Pedidos antigos enriquecidos com preço novo | Trocar "último valor" por junção temporal por tempo de evento com referência versionada |
| Resultado do mesmo dia diferente a cada reprocessamento | Eliminar dependência de tempo de processamento e de consulta externa viva; congelar snapshot ou versionar |
| Vazão do job limitada pela latência de um serviço | Replicar a referência como changelog e juntar localmente, ou consultar de forma assíncrona com cache |
| Muitos "sem par" logo após o início ou o deploy | Carregar a referência antes de processar eventos, ou reter eventos até a referência estar pronta |
| Linhas "sem par" que depois reaparecem pareadas (duplicidade) | Adiar emissão da junção externa até marca d'água + tolerância |
| Uma partição saturada e as demais ociosas | Tratar chave quente: difusão, sub-chaves ou tratamento separado |
| Registros com chave nula somem dos resultados | Contar e desviar para inspeção; corrigir a origem da chave |
| Resultado mudou ao reordenar as junções encadeadas | Fixar ordem deliberada; considerar juntar a referência primeiro (junção temporal) e correlacionar fluxos depois |
| Consumidor soma linhas de um changelog e dobra totais | Consumir como upsert por chave ou tratar retratações |
| Replicação integral de referência grande em toda instância | Passar a referência a estado particionado e co-particionado |
| Consulta externa sem tempo limite travando o job | Impor tempo limite, tentativas com recuo, circuit breaker e política de falha (ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/)) |
| Cache de referência com TTL longo causando valor obsoleto | Ajustar TTL ao requisito de frescor; ou migrar para changelog (cache em geral: [escalabilidade-e-performance](../escalabilidade-e-performance/)) |

## Exemplo agnóstico
Esquema neutro: `pedidos` (fluxo de fatos), `cliente` (changelog, chave `id_cliente`), `preco` (changelog versionado, chave `id_produto`), `pagamentos` (fluxo).

```sql
-- 1) Enriquecimento temporal: preço vigente no instante do pedido
--    preco é versionada: cada linha tem validade [t_inicio, t_proximo_inicio)
SELECT p.id_pedido, p.id_produto, p.t_evento,
       v.valor AS preco_vigente
FROM   pedidos AS p
LEFT JOIN preco FOR VERSAO_EM p.t_evento AS v   -- sintaxe ilustrativa
       ON p.id_produto = v.id_produto;          -- chave primária da referência na condição
-- Regras: marca d'água nos dois lados; retenção de versões >= atraso máximo tolerado;
-- sem versão encontrada -> preco_vigente NULL, contado em métrica "sem_par_referencia".

-- 2) Fluxo-fluxo por intervalo: pagamento até 30 min após o pedido
SELECT p.id_pedido, g.id_pagamento, g.t_evento - p.t_evento AS demora
FROM   pedidos AS p
JOIN   pagamentos AS g
  ON   p.id_pedido = g.id_pedido
  AND  g.t_evento BETWEEN p.t_evento AND p.t_evento + INTERVALO '30' MINUTO;
-- Estado por lado ~ taxa_eventos * 30 min, liberado pela marca d'água.
-- Variante externa à esquerda: pedido sem pagamento só é emitido
-- quando a marca d'água passa de p.t_evento + 30 min (+ tolerância).
```

```text
-- 3) Pseudocódigo de enriquecimento com estado local replicado
ao receber mudança de referência (chave k, valor v, tempo t):
    // remoção também é versão: evento anterior a t ainda encontra o valor antigo
    estado_versoes[k].inserir(versão (v ou REMOVIDA, valida_desde = t))
    podar versões com fim < marca_dagua - retencao       // a vigente no limite da retenção fica

ao receber evento e (chave k, tempo te):
    if k é nula:               contar("chave_nula"); desviar(e); return
    if marca_dagua_referencia < te:  reter(e)            // versão mais nova, anterior a te, pode estar a caminho
    else:                            resolver(e)

quando marca_dagua_referencia avança:  resolver cada retido com te <= marca_dagua_referencia
// referência que quase não muda precisa de batimento ou ociosidade declarada para a marca avançar

resolver(e):
    ver = estado_versoes[k].vigente_em(te)
    if ver existe e não é REMOVIDA:  emitir(e + ver)
    else:                            aplicar_politica_sem_par(e)

-- Redistribuição para co-particionar:
-- repartition(fluxo_B, chave = id_cliente, n_particoes = n_particoes(fluxo_A))
-- usando a MESMA função de particionamento do fluxo_A.
```

Chave quente com sub-chaves (ideia): evento da chave quente recebe `sub = hash(id_evento) mod N` e vai para `(chave, sub)`; a referência dessa chave é replicada para os N sub-chaves; resultados são unidos depois.

## Referências
**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 11 (Stream Processing: stream joins, time-dependence of joins) — https://dataintensive.net/ (página oficial do livro, aberta; capítulos não lidos) — embasa: taxonomia fluxo-fluxo, fluxo-tabela, tabela-tabela e a dependência de tempo/ordem (não aberto: citado por conhecimento consolidado; confirmado por outras fontes abertas desta lista)
- Resumo por capítulo do cap. 11 do mesmo livro — https://ngozinwogwugwu.github.io/programming/ddia-stream-processing — embasa: classificação das junções e a ideia de manter cópia local da referência para enriquecimento
- Tyler Akidau, Slava Chernyak, Reuven Lax, *Streaming Systems* — https://www.oreilly.com/library/view/streaming-systems/9781491983867/ — (não aberto: página da editora retornou HTTP 403; citado por conhecimento consolidado, caps. sobre tempo de evento e tabelas/streams) — embasa: modelo de fluxo e tabela como visões do mesmo dado

**Artigos/papers**

- Akidau et al., "The Dataflow Model", VLDB 2015 — https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf — (PDF aberto, mas o texto não pôde ser extraído; usado por conhecimento consolidado) — embasa: tempo de evento versus tempo de processamento, janelas e marcas d'água como base das junções com limite de tempo

**Blogs**

- Confluent, "Crossing the Streams: Joins in Apache Kafka" — https://www.confluent.io/blog/crossing-streams-joins-apache-kafka/ — embasa: stream-stream com janela e saídas com nulo em junção externa, stream-table assimétrica, tabela replicada integralmente, co-particionamento
- Confluent, "Introducing Versioned State Store in Kafka Streams" — https://www.confluent.io/blog/introducing-versioned-state-store-in-kafka-streams/ — embasa: o erro de enriquecer com o último valor quando a atualização chega antes de evento mais antigo, versões com intervalo de validade, retenção de histórico

**Sites/guias de referência**

- Documentação do Apache Flink (SQL, Joins) — https://nightlies.apache.org/flink/flink-docs-release-2.3/docs/sql/reference/queries/joins/ — embasa: junção regular e estado ilimitado com TTL, junção por intervalo, junção temporal por tempo de evento (tabela versionada, chave primária na condição, marca d'água), junção por tempo de processamento, lookup join
- Documentação do Apache Flink (Window Join) — https://nightlies.apache.org/flink/flink-docs-release-2.3/docs/sql/reference/queries/window-join/ — embasa: junção por janela, igualdade de início e fim, resultados finais, tipos de junção incluindo semi e anti
- Documentação do Kafka Streams (DSL, seção Joining) — https://docs.confluent.io/platform/current/streams/developer-guide/dsl-api.html#joining — embasa: matriz de junções por operandos, exigência de co-particionamento, tratamento de chave nula e lápides, grace period em junções externas, não associatividade das junções encadeadas
