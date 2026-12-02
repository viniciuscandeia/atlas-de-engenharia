---
assunto: engenharia-de-dados-e-analitica
topico: fundamentos-de-processamento-de-streams
resumo: "Modelo conceitual do processamento contínuo: dado ilimitado, tempo do evento versus tempo de processamento, dualidade fluxo-tabela, operadores sem e com estado, particionamento por chave, micro-lote versus registro a registro e o equilíbrio entre correção, latência e custo."
quando_ler: "ao decidir se um requisito pede processamento contínuo em vez de lote, ou ao desenhar a topologia, o tempo e o estado de um pipeline contínuo"
relacionados: [engenharia-de-dados-e-analitica/05-pipelines-em-lote, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados, engenharia-de-dados-e-analitica/12-estado-checkpoints-e-exatamente-uma-vez, engenharia-de-dados-e-analitica/13-juncoes-e-enriquecimento-em-streams, engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream, engenharia-de-dados-e-analitica/23-antipadroes-e-criterios-de-escolha-em-dados, mensageria-e-processamento-assincrono, arquitetura-e-estilos, sistemas-distribuidos-e-consistencia, apis-e-contratos]
---
# Fundamentos de processamento de streams

## Conceitos

**Dado ilimitado (unbounded) e limitado (bounded).** Um conjunto limitado tem fim conhecido: um arquivo, uma partição fechada de tabela. Um conjunto ilimitado cresce sem fim: cliques, leituras de sensores, mudanças de um banco. A distinção é uma propriedade do dado, não do motor. "Lote" e "stream" descrevem motores de execução; "limitado" e "ilimitado" descrevem dados. Dado ilimitado já foi processado por execuções repetidas de lote, e motores contínuos processam dado limitado sem problema. O modelo lógico do pipeline deve ser escrito independente do motor, e a escolha do motor vira uma questão de latência e custo.

**Processamento de streams.** Computação que consome registros à medida que chegam, mantém resultados incrementais e nunca assume que "todo o dado já chegou". Esta é a premissa central: não se sabe se nem quando todo o dado foi visto; chegam dados novos, dados antigos podem ser corrigidos e o único modo de tornar o problema tratável é com abstrações que permitam escolher conscientemente o ponto de equilíbrio entre correção, latência e custo. Não é possível otimizar as três dimensões ao mesmo tempo.

**Dois domínios de tempo.**

- **Tempo do evento (event time):** quando o fato ocorreu na origem. Fica gravado no registro e, para um dado evento, nunca muda.
- **Tempo de processamento (processing time):** quando o registro é observado por um ponto do pipeline, segundo o relógio da máquina. Muda a cada etapa por que o registro passa.

Os dois divergem por causa de atrasos de rede, filas, reinicializações, reprocessamentos, dispositivos que ficam offline e que sincronizam depois, e escalonamento. A diferença (defasagem, *skew*) não é constante: varia dinamicamente ao longo do dia. Consequências de tratá-los como iguais:

- Janelas por tempo de processamento agrupam registros por quando chegaram, não por quando aconteceram. O resultado muda se o pipeline atrasa, reinicia ou é reexecutado sobre dado histórico: não é determinístico nem repetível.
- Eventos fora de ordem produzem somas por período erradas e sessões quebradas.
- Reprocessar histórico com tempo de processamento mistura tudo no instante do reprocessamento.

Usar tempo do evento torna o resultado consistente e repetível mesmo com atraso e desordem, inclusive ao reprocessar o histórico, ao custo de latência adicional enquanto o sistema espera eventos atrasados. Tempo de processamento é o mais simples e de menor latência, e só é correto quando a pergunta é sobre o próprio sistema (taxa de chegada, saúde do pipeline) e não sobre o mundo.

**Progresso do tempo do evento: marca-d'água (watermark).** Como o tempo do evento não avança sozinho, o sistema estima até que ponto do tempo do evento o dado está completo. Essa estimativa é um limite inferior monotônico, normalmente heurístico. Quando um operador tem várias entradas, seu relógio de tempo do evento é o mínimo entre elas. A marca-d'água nunca é perfeita: pode estar rápida demais (chegam dados atrasados atrás dela) ou lenta demais (um dado travado segura a saída). Por isso completude e correção não devem depender exclusivamente dela. Detalhes de janelas, gatilhos e dados atrasados: [Janelas, watermarks, gatilhos e dados atrasados](./11-janelas-watermarks-e-dados-atrasados.md).

**Quatro perguntas que organizam qualquer pipeline contínuo.**

1. **O quê** está sendo calculado (soma, contagem, sessão, junção)?
2. **Onde** no tempo do evento o dado é agrupado (janelas)?
3. **Quando** no tempo de processamento o resultado é emitido (gatilhos)?
4. **Como** resultados antigos se relacionam com refinamentos posteriores (descartar, acumular, acumular com retração)?

**Dualidade fluxo-tabela.** Fluxo e tabela são duas codificações do mesmo objeto: uma relação que varia no tempo.

- **Tabela → fluxo:** observar as mudanças de uma tabela ao longo do tempo (inserções, atualizações, remoções) produz um fluxo de mudanças (changelog).
- **Fluxo → tabela:** agregar ou aplicar um fluxo de mudanças, na ordem, produz o estado atual. Toda operação de agrupamento consome um fluxo e produz uma tabela; a tabela é o estado acumulado, e o fluxo é a sequência de mudanças que a levou até ali.

Implicações de desenho: (a) um log de mudanças ordenado é a fonte da verdade e caches, índices, contadores e agregados são visões derivadas dele; (b) uma visão pode ser reconstruída a qualquer momento relendo o log do início, e uma visão nova pode rodar ao lado da antiga até a troca; (c) o resultado de uma agregação pode ser consumido como tabela (consulta pontual) ou como fluxo de mudanças (propagação para jusante); (d) compactação de um log por chave preserva só o último valor de cada chave, isto é, converte o fluxo em tabela sem perder a capacidade de reconstruir o estado. A semântica de entrega do log em si (grupos de consumidores, offsets, retenção) pertence a [mensageria](../mensageria-e-processamento-assincrono/).

**Operadores sem estado e com estado.**

- **Sem estado (por elemento):** olham um registro por vez e produzem zero, um ou muitos registros: filtro, mapeamento, expansão, junção interna com tabela estática. Escalam trivialmente, não exigem agrupamento e funcionam sobre dado ilimitado sem janelas.
- **Com estado:** lembram informação entre registros: agregações, deduplicação, detecção de padrões, sessões, junções entre fluxos, contagem por janela. Exigem agrupar por chave, e em dado ilimitado exigem delimitar o agrupamento por janela ou por gatilho, senão o estado e a espera não têm fim.

O estado de um operador é uma tabela local acoplada ao fluxo: o operador só enxerga o estado da chave do registro que processa. Por isso as atualizações são locais, sem transação distribuída. Como o estado é cobrado em memória ou disco local, sua tolerância a falhas (snapshots periódicos, relitura da fonte a partir da posição do snapshot) é parte essencial do desenho: ver [Estado, checkpoints e processamento exatamente uma vez](./12-estado-checkpoints-e-exatamente-uma-vez.md).

**Topologia de fluxo de dados.** Um pipeline contínuo é um grafo acíclico de operadores ligados por fluxos: fontes, transformações, sorvedouros (sinks). Cada operador executa em várias instâncias paralelas. Entre dois operadores a ligação é de um de dois tipos: **um-para-um** (preserva partição e ordem local, sem rede) ou **redistribuição** (reparticiona por chave, difunde ou balanceia, com custo de rede e perda de ordem entre partições).

**Particionamento por chave.** Operadores com estado exigem que todos os registros da mesma chave cheguem à mesma instância. O fluxo é reparticionado por função de hash da chave. O estado é dividido em grupos de chaves, que são a menor unidade movida ao reescalar; o número desses grupos limita o paralelismo máximo possível. Consequências: chave com cardinalidade baixa ou muito assimétrica (chave quente) limita a escala; mudar a chave de particionamento ou o paralelismo máximo de um pipeline em operação exige migrar estado.

**Micro-lote versus registro a registro.**

- **Registro a registro (operador contínuo):** operadores de longa duração recebem cada registro, atualizam estado e emitem. Menor latência (milissegundos); recuperar estado depois de falha exige replicação ou snapshots, e a recuperação é mais complicada por causa do não determinismo da ordem de chegada.
- **Micro-lote (fluxo discretizado):** a computação é uma série de lotes pequenos, determinísticos e sem estado interno, sobre intervalos curtos (centenas de milissegundos a segundos). Reaproveita o modelo e a recuperação do lote (recomputação paralela do que foi perdido, execução especulativa contra nós lentos) e permite combinar o mesmo código com lote. A latência típica é de meio segundo a alguns segundos, o que serve a monitoramento, métricas e detecção de tendências, mas não a casos de centenas de milissegundos.

A posição dominante é que a escolha de execução é uma questão de latência e custo, não de semântica: motores de lote, de micro-lote e contínuos podem oferecer os mesmos níveis de correção quando o modelo é bem definido (tempo do evento, janelas, gatilhos). O que realmente decide é o orçamento de latência, o custo operacional e a facilidade de recuperação.

> Nota (posição minoritária): defensores do modelo de operador contínuo sustentam que só ele atinge latência abaixo de segundos com o estado local e que o custo adicional de recuperação é aceitável. Defensores do micro-lote sustentam que o determinismo simplifica recuperação e operação. As duas posições concordam que a semântica de tempo precisa ser explícita em ambos.

**Correção, latência e custo.** São três eixos em tensão. Esperar mais dado (marca-d'água mais conservadora, janela maior) aumenta correção e latência e custo de estado. Emitir cedo e corrigir depois (resultado especulativo seguido de refinamentos) reduz latência e exige consumidores que tolerem atualização e retração. Resultado "final único" exige esperar. O desenho correto escolhe o ponto por requisito de negócio, não por padrão da ferramenta. Um pipeline contínuo bem definido não dispensa o corte em lote para correções históricas: ver [Backfill, reprocessamento e dados atrasados em lote](./07-backfill-e-reprocessamento.md) e [Unificação de lote e stream](./14-unificacao-de-lote-e-stream.md).

## Regras

1. **DEVE** decidir, para cada pergunta de negócio, se ela se refere ao tempo do evento ou ao tempo de processamento, e registrar a decisão. Porque: a maioria das perguntas de negócio ("vendas por hora") é sobre o mundo, e usar o relógio do sistema as torna não repetíveis.
2. **DEVE** extrair o carimbo de tempo do evento do próprio registro e não substituí-lo pelo horário de leitura quando a pergunta é sobre o tempo do evento. Porque: o carimbo de leitura varia com atraso e reprocessamento.
3. **DEVE** assumir que dados chegarão fora de ordem e atrasados, e definir explicitamente quanto atraso se tolera e o que acontece com o que passar do limite (descartar, rotear para correção, reprocessar em lote). Porque: a marca-d'água é uma heurística e completude absoluta é inatingível.
4. **DEVE** delimitar qualquer agrupamento sobre dado ilimitado por janela ou gatilho. Porque: sem delimitação, o agrupamento não tem ponto de emissão e o estado cresce sem limite.
5. **DEVE** definir a chave de particionamento de cada operador com estado, avaliar cardinalidade e assimetria antes de construir, e fixar o paralelismo máximo com folga para crescimento. Porque: a chave determina a escala e mudar depois exige migração de estado.
6. **DEVE** tratar o estado como dado com ciclo de vida: definir expiração (TTL por janela ou por inatividade), tamanho esperado e custo de recuperação. Porque: estado sem expiração é vazamento de memória e torna a recuperação lenta.
7. **DEVE** tornar os operadores determinísticos em função de seus insumos (sem consultar relógio do sistema ou fonte externa mutável no meio do cálculo) quando o resultado precisa ser repetível. Porque: determinismo permite reprocessar, recuperar e testar.
8. **DEVERIA** escrever o modelo lógico (o quê, onde, quando, como) independente do motor de execução. Porque: permite trocar entre lote, micro-lote e contínuo conforme latência e custo.
9. **DEVERIA** projetar saídas como changelog (com retração ou upsert por chave) quando o resultado é refinado depois da primeira emissão. Porque: o consumidor precisa distinguir nova linha de correção.
10. **DEVERIA** manter o log de entrada retido o suficiente para reconstruir o estado e para reprocessar. Porque: a dualidade fluxo-tabela só vale se o fluxo puder ser relido.
11. **DEVERIA** monitorar a defasagem entre tempo do evento e tempo de processamento (atraso da marca-d'água) como indicador de saúde. Porque: é o sinal mais direto de que o pipeline está ficando para trás.
12. **EVITAR** usar processamento contínuo quando o consumidor só olha o resultado de hora em hora ou diariamente. Porque: o lote entrega o mesmo valor com muito menos complexidade operacional.
13. **EVITAR** janelas por tempo de processamento para métricas de negócio. Porque: o resultado depende da velocidade do pipeline, não do que ocorreu.
14. **EVITAR** estado sem limite por chave (listas que só crescem, conjuntos de "já vistos" sem expiração). Porque: o estado cresce até estourar e torna a recuperação inviável.
15. **EVITAR** reparticionar em cada etapa sem necessidade. Porque: cada redistribuição custa rede, serialização e ordem.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O consumidor aceita resultado com atraso de horas e o dado já chega em arquivos ou tabelas | Pipeline em lote ([Pipelines em lote](./05-pipelines-em-lote.md)) | Avalie processamento contínuo |
| A decisão ou a ação precisa ocorrer em segundos ou minutos sobre o dado novo (detecção de fraude, alerta, métrica operacional) | Processamento contínuo | Lote com janela curta agendada |
| A pergunta é sobre quando o fato ocorreu | Tempo do evento com marca-d'água e política de atraso | Tempo de processamento apenas se a pergunta for sobre o sistema |
| Latência alvo de segundos a dezenas de segundos e valor em reaproveitar o modelo de lote | Micro-lote | Se alvo for abaixo de centenas de milissegundos, registro a registro |
| Latência alvo de milissegundos e estado local por chave | Operador contínuo registro a registro | Micro-lote |
| Resultado precisa ser final e único por janela | Emitir só após a marca-d'água passar o fim da janela (mais latência) | Emitir cedo e refinar (changelog com retração ou upsert) |
| O consumidor não aceita correção posterior | Esperar mais (tolerância maior) ou resultado só no corte em lote | Emitir cedo e documentar a possibilidade de refino |
| Operação exige agrupar, deduplicar, contar ou juntar | Operador com estado, com chave e expiração definidas | Operador sem estado |
| Há chave quente ou assimetria forte | Repartir a chave (salting), pré-agregar localmente antes de redistribuir | Hash simples pela chave de negócio |
| Precisa de correção histórica de resultados | Reprocessar em lote o dado limitado e substituir a saída | Aceitar o erro residual documentado |
| A visão derivada precisa ser reconstruída ou trocada | Reler o log do início em uma visão paralela e trocar | Manter só a visão atual e arriscar perda |

> Nota (posição minoritária): parte da literatura defende o desenho em que lote e stream são duas camadas separadas (uma rápida e aproximada, outra lenta e exata). A posição dominante hoje é que o custo de manter dois códigos é alto e que um modelo único com tempo do evento e correção por reprocessamento é preferível ([Unificação de lote e stream](./14-unificacao-de-lote-e-stream.md)).

## Checklist

**Ao planejar**

- [ ] O requisito de latência está escrito em número (segundos, minutos) e justifica processamento contínuo em vez de lote?
- [ ] Para cada métrica, está definido se o tempo é do evento ou do processamento?
- [ ] Existe campo de tempo do evento confiável no registro? Qual o atraso máximo observado e tolerado?
- [ ] Está decidido o destino do dado que chega depois do limite (descartar, rota de correção, reprocesso em lote)?
- [ ] Cada operador com estado tem chave, cardinalidade estimada, assimetria avaliada e expiração?
- [ ] O paralelismo máximo foi dimensionado para o crescimento esperado?
- [ ] Está decidido o que o consumidor vê: valor final único, ou refinos com retração ou upsert?
- [ ] O log de entrada tem retenção suficiente para reprocessar e reconstruir estado?
- [ ] O orçamento de custo (estado, recursos ligados 24 horas por dia, operação) foi comparado ao do lote?
- [ ] A topologia foi desenhada para minimizar redistribuições?

**Ao revisar**

- [ ] Nenhuma agregação sobre dado ilimitado ficou sem janela ou gatilho?
- [ ] Nenhuma métrica de negócio usa relógio do sistema?
- [ ] O atraso da marca-d'água e o estado por operador são medidos e alertados?
- [ ] Os operadores são determinísticos e o resultado é repetível sobre o mesmo histórico?
- [ ] O estado tem limite de tamanho e prazo de expiração?
- [ ] O esquema da saída diferencia insert, update e retração?
- [ ] Há teste com eventos fora de ordem, duplicados e muito atrasados?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Métrica por hora muda quando o pipeline reinicia ou é reexecutado | Trocar para tempo do evento e janelas por esse tempo |
| Soma diária não bate com a do lote noturno | Definir política de atraso e corrigir com reprocesso em lote; medir a divergência |
| Estado crescendo sem parar, memória ou disco esgotados | Definir expiração, janelas ou limite de cardinalidade |
| Uma instância saturada e as outras ociosas | Tratar chave quente: salting, pré-agregação, outra chave |
| Processamento contínuo ligado 24 horas para um relatório consultado uma vez por dia | Migrar para lote agendado |
| Resultado "final" emitido antes de os dados atrasados chegarem e nunca corrigido | Emitir refinamento ou esperar a marca-d'água |
| Marca-d'água travada por uma partição ociosa ou por um dispositivo offline | Tratar partições ociosas, limitar o atraso tolerado, usar marca-d'água percentual |
| Código de lote e de stream duplicados para o mesmo cálculo | Unificar a lógica em um modelo único |
| Cada operador consulta serviço externo por registro | Trazer o dado como tabela local derivada de fluxo ([Junções e enriquecimento](./13-juncoes-e-enriquecimento-em-streams.md)) |
| Escolher micro-lote ou registro a registro por moda e não por latência medida | Escolher pelo orçamento de latência e custo operacional |
| Carimbo de tempo do evento ajustado no meio do pipeline para "corrigir" atraso | Preservar o tempo do evento; tratar atraso como dado atrasado |
| Duplicados em reentrega produzem contagem dobrada | Deduplicar por chave idempotente com estado expirável ([Estado, checkpoints e exatamente uma vez](./12-estado-checkpoints-e-exatamente-uma-vez.md)) |

## Exemplo agnóstico

Cenário: cobrar anunciantes pelo tempo assistido de anúncios, por dia, a partir de eventos de visualização que podem chegar horas depois (dispositivo offline).

```
# Fonte ilimitada, particionada por id_usuario
eventos = ler_fluxo("visualizacoes")

# Tempo do evento vem do registro, não da hora de leitura
eventos = atribuir_tempo_do_evento(eventos, campo = "ocorrido_em")

# Sem estado: valida e filtra; escala sem coordenação
validos = eventos.filtrar(e => e.duracao_s >= 0 && e.id_anuncio != nulo)

# Reparticiona por chave: todo registro de um anunciante vai à mesma instância
por_anunciante = validos.particionar_por(e => e.id_anunciante)

# Com estado: soma por (anunciante, dia do evento)
total = por_anunciante
  .janela(fixa, tamanho = 1 dia, no_tempo_do_evento)
  .tolerar_atraso(ate = 6 horas)           # depois disso, é dado atrasado
  .gatilho(
      cedo   = a_cada 5 minutos,            # resultado provisório
      no_fim = quando marca_dagua passar fim_da_janela,
      tardio = a_cada registro atrasado)    # corrige dentro da tolerância
  .modo_de_refino(acumulando_com_retracao)
  .agregar(soma(duracao_s))

# Fluxo de mudanças: (chave, valor, versao, tipo = insere|retrai)
# Sorvedouro aplica como upsert por (anunciante, dia): vira tabela
escrever_como_changelog(total, destino = "tabela_cobranca_diaria")

# Atrasados além de 6 horas: desviar para correção, não descartar em silêncio
fora_do_prazo = total.lateral("atrasados")
escrever(fora_do_prazo, destino = "fila_de_correcao")

# Correção final: reprocesso em lote do dia fechado, mesma lógica, dado limitado,
# substitui as linhas do dia em tabela_cobranca_diaria
```

Leitura do exemplo: o filtro é sem estado; a soma é com estado, delimitada por janela e particionada por chave; o resultado é um fluxo de mudanças que vira tabela (dualidade); a latência (resultado cedo) e a correção (refino e reprocesso) são escolhidas por gatilho e tolerância, não por padrão da ferramenta.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 11 (processamento de streams) — https://dataintensive.net/ — embasa: log como fonte de verdade, estado derivado, tempo do evento e processamento, janelas, dualidade fluxo-tabela. Observação: a página oficial foi aberta (descrição do livro), mas o texto do capítulo não foi acessível (citado por conhecimento consolidado, confirmado pelas demais fontes abertas listadas aqui).
- Tyler Akidau, Slava Chernyak, Reuven Lax, *Streaming Systems*, capítulos 1 a 6 (fluxos e tabelas) — https://www.oreilly.com/library/view/streaming-systems/9781491983867/ch06.html — embasa: perguntas o quê/onde/quando/como e dualidade fluxo-tabela. Observação: a página da editora retornou acesso negado ao texto; (não aberto: citado por conhecimento consolidado, capítulos 1 e 6), confirmado pelo artigo do modelo de fluxo de dados e pelo artigo de SQL em streaming abaixo.

**Artigos/papers**

- Tyler Akidau et al., *The Dataflow Model: A Practical Approach to Balancing Correctness, Latency, and Cost in Massive-Scale, Unbounded, Out-of-Order Data Processing*, VLDB 2015 — https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf — embasa: ilimitado versus limitado, tempo do evento versus processamento, defasagem, marca-d'água heurística, janelas, gatilhos, modos de refino, independência do motor.
- Matei Zaharia et al., *Discretized Streams: Fault-Tolerant Streaming Computation at Scale*, SOSP 2013 — https://people.csail.mit.edu/matei/papers/2013/sosp_spark_streaming.pdf — embasa: modelo de operador contínuo versus micro-lote, recuperação por replicação, retaguarda a montante e recomputação paralela, latência de 0,5 a 2 s.
- Edmon Begoli, Tyler Akidau et al., *One SQL to Rule Them All*, SIGMOD 2019 — https://ar5iv.labs.arxiv.org/html/1905.12133 — embasa: relação que varia no tempo, dualidade fluxo-tabela, marca-d'água, changelog, controle de materialização.

**Blogs**

- Martin Kleppmann, *Logs for data infrastructure* — https://martin.kleppmann.com/2015/05/27/logs-for-data-infrastructure.html — embasa: log ordenado como fonte da verdade, estado derivado, recuperação por offset, reconstrução de visões por releitura.
- Martin Kleppmann, *Turning the database inside-out with Apache Samza* — https://www.confluent.io/blog/turning-the-database-inside-out-with-apache-samza/ — embasa: changelog, dualidade fluxo-tabela implícita, visões materializadas reconstruíveis, estado de operador derivado do log.

**Sites/guias de referência**

- Documentação do Apache Flink, *Timely Stream Processing* — https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/ — embasa: tempo do evento versus processamento, marca-d'água, mínimo das entradas, custo de latência do tempo do evento.
- Documentação do Apache Flink, *Stateful Stream Processing* — https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/stateful-stream-processing/ — embasa: operadores com estado, estado por chave, grupos de chaves e paralelismo máximo, snapshots e rebobinar fontes, lote como caso do contínuo.
- Documentação do Apache Beam, *Programming Guide* — https://beam.apache.org/documentation/programming-guide/ — embasa: coleções limitadas e ilimitadas, carimbo por elemento, janelas, agrupamento exige janela ou gatilho, operação por elemento versus agrupamento.
