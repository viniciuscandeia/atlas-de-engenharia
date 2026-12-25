---
assunto: engenharia-de-dados-e-analitica
topico: janelas-watermarks-e-dados-atrasados
resumo: "Como agrupar e fechar resultados sobre dado ilimitado: tipos de janela, watermark como estimativa de completude, gatilhos, atraso permitido, modos de acumulação, retração e o contrato com o consumidor."
quando_ler: "ao projetar qualquer agregação por tempo em um stream, ao decidir quando emitir um resultado, ao tratar eventos que chegam depois do fechamento da janela ou ao ver um job parado por uma partição ociosa"
relacionados: [engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams, engenharia-de-dados-e-analitica/12-estado-checkpoints-e-exatamente-uma-vez, engenharia-de-dados-e-analitica/13-juncoes-e-enriquecimento-em-streams, engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream, engenharia-de-dados-e-analitica/15-operacao-de-jobs-de-streaming, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, tempo-dinheiro-e-identificadores, mensageria-e-processamento-assincrono]
---
# Janelas, watermarks, gatilhos e dados atrasados

## Conceitos

**Problema.** Um stream é um conjunto de dados ilimitado e, em geral, fora de ordem em relação ao tempo do evento. Agregar "por hora" ou "por sessão" exige um critério para declarar que um grupo está completo. Não existe resposta exata: o sistema nunca sabe com certeza se já viu todos os dados de um intervalo. Todo o desenho deste tópico administra essa incerteza, trocando correção, latência e custo.

**Duas linhas de tempo.**

- *Tempo do evento*: quando o fato ocorreu na origem. É o eixo da semântica de negócio.
- *Tempo de processamento*: quando o sistema observa o dado. É o eixo em que os resultados são efetivamente emitidos.
- A distância entre os dois é a *defasagem* (skew). Ela varia no tempo (rede, filas, dispositivos offline) e é a causa de todos os dados atrasados. Relógios, fusos e sincronização estão em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/). A ordenação no transporte está em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/). Os fundamentos de stream estão em [10-fundamentos-de-processamento-de-streams](./10-fundamentos-de-processamento-de-streams.md).

**As quatro perguntas** que descrevem qualquer agregação em stream:

1. *O quê* é calculado (a agregação).
2. *Onde* no tempo do evento os dados são agrupados (a janela).
3. *Quando* no tempo de processamento o resultado é emitido (watermark e gatilhos).
4. *Como* resultados sucessivos da mesma janela se relacionam (modo de acumulação e retração).

**Janela.** Divide o dado ilimitado em grupos finitos, atribuídos pelo timestamp do evento. A janela só tem efeito no próximo passo de agrupamento ou combinação por chave.

| Tipo | Definição | Pertencimento | Pergunta de negócio típica |
|---|---|---|---|
| Fixa (tumbling) | Intervalos contíguos de tamanho constante | 1 janela por evento | "Total por minuto/hora/dia", relatórios periódicos |
| Deslizante (sliding) | Tamanho + período menor que o tamanho; sobrepõe | N janelas por evento (tamanho/período) | "Média móvel dos últimos 5 min, atualizada a cada 30 s" |
| De sessão | Por chave; fecha após uma lacuna de inatividade; janelas próximas se fundem | Dependente dos dados | "Comportamento de uma visita", jornada de usuário |
| Global | Uma única janela por chave, sem fim natural | Todos | Agregação contínua por chave, sempre com gatilho próprio |
| Por contagem | N elementos | Dependente da chegada | Lotes de tamanho fixo (é gatilho/janela em tempo de processamento, não de evento) |

Propriedades relevantes:

- Janelas fixas e deslizantes são *alinhadas* ao calendário: todas as chaves fecham ao mesmo tempo. Janelas de sessão são *não alinhadas*: cada chave tem as suas e elas mudam quando eventos tardios fundem sessões.
- Janela de sessão exige função de agregação que saiba *fundir* estados parciais.
- Janela global sobre dado ilimitado sem gatilho nunca emite: o desenho deve ser rejeitado.

**Watermark.** Estimativa monotônica do progresso do tempo do evento: "acredito que não chegarão mais eventos com timestamp menor que W". Quando W passa do fim de uma janela, a janela é considerada completa.

- *Perfeito*: só é possível quando a fonte conhece seus timestamps de forma total (arquivo ordenado, fonte com timestamps estritamente crescentes por partição, tempo de ingestão atribuído pelo próprio sistema). Nunca há dado atrasado.
- *Heurístico*: a maioria dos casos. Estimado a partir do menor timestamp ainda pendente, de atraso máximo observado ou configurado (ordem limitada), ou de percentis. Pode estar errado.
- Erro do watermark tem dois sentidos:
  - *Rápido demais*: eventos chegam atrás dele (dado atrasado). Compromete a correção.
  - *Lento demais*: um único dado atrasado segura o progresso global. Compromete a latência.
- Por isso o watermark sozinho é insuficiente como sinal de emissão. Ele é combinado com gatilhos.

**Geração e propagação.**

- Cada partição/fonte gera seu watermark local a partir dos eventos que vê (maior timestamp observado menos uma tolerância, ou menor pendente).
- Em um operador com várias entradas, o watermark efetivo é o *mínimo* dos watermarks das entradas. Isso é o que torna uma entrada parada um problema.
- Um operador só repassa o watermark adiante depois de processar tudo que ele libera (incluindo disparar janelas). Assim o watermark a jusante nunca ultrapassa dado ainda em trânsito.
- Fonte *ociosa* (sem eventos) não avança seu watermark e segura o mínimo. O sistema precisa declará-la ociosa após um tempo, excluindo-a do mínimo até voltar a produzir. Se ela volta com eventos antigos, eles já chegam atrasados: a ociosidade troca a janela parada por dado tardio.
- *Alinhamento de watermark*: fontes rápidas são pausadas quando ficam à frente das lentas além de um limite de deriva, para não acumular estado nem gerar dado "atrasado" artificial na reprodução histórica.

**Gatilho.** Decide *quando* um painel (pane) da janela é emitido. Famílias:

- *Por tempo do evento*: dispara quando o watermark passa o fim da janela (pode ter disparos antecipados antes e tardios depois).
- *Por tempo de processamento*: dispara N unidades de tempo de relógio após o primeiro elemento ou periodicamente. Dá resultados especulativos.
- *Por dados*: contagem, bytes, marcador de pontuação no stream. Sozinho pode nunca disparar se o limiar não for atingido.
- *Compostos*: sequência, "ou" (o primeiro que ocorrer), "e", repetição com condição de parada.
- Padrão canônico: disparos antecipados periódicos (rascunho), um disparo "no prazo" quando o watermark passa o fim, disparos tardios por elemento ou por atraso curto, e parada quando o atraso permitido se esgota.

**Atraso permitido (allowed lateness).** Tempo de evento após o fim da janela durante o qual o estado da janela é mantido e eventos tardios ainda são incorporados, gerando disparos tardios. Passado esse prazo, o estado é descartado e o evento é *definitivamente atrasado*. Padrão: zero (descartar).

Classificação de um evento em relação ao watermark e à janela:

- *Adiantado ou no prazo*: chega antes de o watermark passar o fim da janela.
- *Atrasado não observável*: chega atrás do watermark, mas a janela ainda não fechou de fato; é tratado como no prazo.
- *Atrasado observável*: chega depois do disparo no prazo e dentro do atraso permitido; gera painel de refinamento.
- *Atrasado descartável*: chega depois do atraso permitido; é descartado ou desviado.

**Modos de acumulação** (como painéis da mesma janela se relacionam):

- *Descartante*: cada painel contém só o que chegou desde o anterior. Menor estado. O consumidor soma os painéis.
- *Acumulante*: cada painel contém tudo até agora. O consumidor *sobrescreve* o valor anterior da janela.
- *Acumulante e retratante*: além do acumulado, o sistema emite antes a *retração* do valor anterior, depois o novo. Necessário quando o resultado alimenta outra agregação por chave a jusante (o valor antigo e o novo podem cair em chaves diferentes) e em janelas de sessão (fusões mudam as chaves/janelas anteriores). Custa estado extra (cópia do último valor emitido).

**Desvio de tardios.** Em vez de apenas descartar, o evento definitivamente atrasado pode ser enviado a uma saída lateral para contabilização, auditoria e reconciliação posterior. A reabertura de partições e a correção em lote desses dados estão em [07-backfill-e-reprocessamento](./07-backfill-e-reprocessamento.md).

## Regras

1. **DEVE** definir a janela a partir da pergunta de negócio e do tempo do evento, não do tipo de ferramenta. Porque: janela em tempo de processamento produz resultados que mudam a cada reprocessamento e não respondem a uma pergunta sobre o mundo.
2. **DEVE** declarar explicitamente, por agregação, as quatro respostas: agregação, janela, gatilhos e modo de acumulação. Porque: os padrões implícitos (sem atraso permitido, só disparo no prazo) descartam dados em silêncio.
3. **DEVE** tratar o watermark como estimativa e medir quanto dado chega atrás dele. Porque: um watermark heurístico errado só aparece como número divergente semanas depois.
4. **DEVE** definir uma política para fonte ociosa (tempo limite de ociosidade) e monitorar o atraso do watermark. A ociosidade só é segura quando o atraso permitido supera o maior silêncio típico da partição mais lenta somado à sua defasagem ao voltar; contar eventos tardios **por partição de origem**. Porque: o mínimo entre entradas faz uma partição muda parar todas as janelas, e excluí-la do mínimo faz os eventos dela chegarem depois do fechamento.
5. **DEVE** escolher o atraso permitido a partir da distribuição observada de atraso (por exemplo, o percentil que cobre o requisito de completude), não de um valor arbitrário. Porque: cada unidade de atraso permitido retém estado de janela e adia a limpeza.
6. **DEVE** rotear dado atrasado descartável para uma saída lateral contabilizada, com contador e alarme. Porque: perda silenciosa é indistinguível de dado correto.
7. **DEVE** documentar para o consumidor se uma janela pode ser emitida mais de uma vez, com que modo de acumulação e como identificar o painel (janela, número do painel, indicador de primeiro/último, tipo antecipado/no prazo/tardio). Porque: o consumidor precisa saber se soma, sobrescreve ou aplica retração.
8. **DEVE** usar modo acumulante ou retratante apenas com destinos que suportem sobrescrita idempotente por chave (janela) ou retração. Porque: somar painéis acumulantes conta o mesmo dado várias vezes.
9. **DEVE** usar modo retratante quando o resultado da janela é reagrupado por outra chave a jusante, ou em sessões com agregação a jusante. Porque: sem retração, o segundo agrupamento fica com valores obsoletos e incorretos.
10. **DEVERIA** emitir resultados antecipados quando o prazo de negócio for menor que o atraso típico do watermark, marcando-os como provisórios. Porque: esperar completude em fontes com defasagem de minutos entrega latência pior que uma aproximação rápida.
11. **DEVERIA** usar watermark por partição e alinhamento entre fontes em reprocessamentos históricos. Porque: ler histórico em velocidade máxima faz uma fonte avançar muito além das outras e transforma dado normal em atrasado.
12. **DEVERIA** manter a janela global só com gatilho explícito e política de limpeza de estado. Porque: sem fim natural o estado cresce sem limite.
13. **DEVERIA** limitar a duração de sessão (máximo) além da lacuna. Porque: uma chave de tráfego contínuo gera uma sessão que nunca fecha.
14. **EVITAR** janelas deslizantes com período muito menor que o tamanho. Porque: cada evento entra em tamanho/período janelas e o custo de estado e emissão cresce na mesma razão; prefira janela fixa menor combinada a jusante quando a agregação for decomponível.
15. **EVITAR** atraso permitido ilimitado ou "grande o bastante". Porque: estado retido indefinidamente e disparos tardios sem fim; o resíduo vai para correção em lote.
16. **EVITAR** gatilho puramente por contagem sem gatilho de tempo. Porque: um grupo abaixo do limiar espera para sempre.
17. **EVITAR** usar o relógio de processamento para decidir a que janela um evento pertence. Porque: o resultado deixa de ser reproduzível.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A pergunta é periódica e calendarizada (total por hora/dia) | Janela fixa em tempo do evento | Considere sessão ou deslizante |
| Precisa de visão móvel atualizada com frequência | Janela deslizante; avalie janela fixa pequena + combinação | Janela fixa |
| A pergunta é sobre atividade de um ator com pausas | Janela de sessão com lacuna e duração máxima | Janela fixa por chave |
| Agregação contínua sem fronteira (saldo corrente, contador total) | Janela global com gatilho periódico/por dados e acumulação | Janela fixa + soma a jusante |
| Fonte tem timestamps ordenados e controlados | Watermark perfeito ou quase (ordem limitada pequena) | Watermark heurístico com tolerância medida |
| Fonte é móvel/offline/multi-região com atraso longo | Watermark heurístico, atraso permitido amplo e retração | Aceitar descarte e corrigir em lote |
| Latência importa mais que completude | Disparo antecipado + disparo no prazo + tardios | Esperar o watermark (um disparo) |
| Completude importa mais que latência (faturamento, auditoria) | Disparo único no watermark com atraso permitido; resultado final marcado | Antecipado só para painéis internos |
| Destino faz upsert por (janela, chave) | Modo acumulante | Descartante com soma no destino, se for somável |
| Destino só acrescenta e o resultado é reagrupado | Modo retratante | Descartante e deixar o consumidor somar |
| Pode haver partição ociosa | Declarar ociosidade com tempo limite; alinhar fontes | Aceitar parada e alarmar |
| Dado depois do atraso permitido é relevante | Saída lateral + correção em lote | Descartar com contador |
| Fração dos dados chega muito tarde e atrasa tudo | Watermark por percentil (processar X% rápido) e tratar o resto como tardio | Watermark pelo mínimo pendente |

> Nota (posição minoritária): parte da literatura e das plataformas de "stream com SQL" trata o resultado como uma tabela continuamente atualizada e prefere emitir apenas o resultado final por janela (sem painéis antecipados), apoiando-se no watermark e em atraso permitido pequeno. A posição dominante na literatura de modelo de fluxo de dados é emitir painéis e refinar, deixando ao consumidor a decisão de usar apenas o final. Adote o disparo único quando o consumidor não tolerar valores provisórios.

> Nota (posição minoritária): alguns sistemas elidem o conceito de atraso permitido e tratam todo dado tardio como retificação do estado, sem prazo de descarte, pagando com estado ilimitado. Em desenho novo, prefira prazo finito mais correção em lote.

## Checklist

**Ao planejar**

- [ ] A pergunta de negócio mapeia para um tipo de janela, em tempo do evento?
- [ ] Qual o campo de timestamp do evento e quem o atribui (origem, borda, ingestão)?
- [ ] Qual a distribuição de defasagem (mediana, p99, máximo) por fonte? Há medição ou só suposição?
- [ ] Watermark: perfeito ou heurístico? Qual a tolerância e como é gerado (por partição, mínimo entre entradas)?
- [ ] Política de fonte ociosa e de alinhamento entre fontes definida?
- [ ] Gatilhos: há antecipado, no prazo e tardio? Há gatilho de tempo junto de qualquer gatilho por dados?
- [ ] Atraso permitido escolhido por percentil de cobertura e custo de estado estimado?
- [ ] Modo de acumulação escolhido conforme o destino (soma, sobrescrita, retração)?
- [ ] Destino e consumidores a jusante suportam o contrato escolhido (idempotência por janela, retração, marcador de painel)?
- [ ] Destino do dado descartável (saída lateral) e do processo de correção definido?
- [ ] Limite de duração de sessão e de estado da janela global definidos?
- [ ] Limite de custo: fator de sobreposição da janela deslizante calculado?

**Ao revisar**

- [ ] Nenhuma agregação ilimitada usa janela global com gatilho padrão.
- [ ] Nenhum cálculo de pertencimento à janela usa o relógio de processamento.
- [ ] Existem métricas: atraso do watermark, eventos atrasados por tipo (observável/descartável), tamanho do estado por janela, painéis por janela.
- [ ] Alarme para watermark parado (sem avanço por X minutos) e para fonte ociosa.
- [ ] Consumidores não somam painéis acumulantes.
- [ ] Testes com cenários roteirizados: evento adiantado, no prazo, tardio observável, tardio descartável, fonte ociosa, fusão de sessões.
- [ ] Reprocessamento histórico não gera dado "atrasado" artificial (alinhamento ou watermark por partição).
- [ ] Documentado se o resultado é provisório ou final e como distinguir.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Total diário no stream menor que o do lote, com diferença estável | Atraso permitido zero e tardios descartados: medir atraso, aumentar atraso permitido, desviar tardios e conciliar |
| Job "parado": nenhuma janela fecha, estado crescendo | Partição/fonte ociosa segurando o mínimo: tempo limite de ociosidade, alinhamento, alarme de watermark |
| Valores no destino dobrados ou inflados após disparos tardios | Modo acumulante gravado em destino somador: usar descartante ou upsert por (janela, chave) |
| Agregação de segundo nível com números errados após um tardio | Falta de retração: modo retratante ou recalcular a partir da fonte |
| Janelas de sessão crescendo sem fechar para chaves ativas | Sem duração máxima: impor limite e fatiar |
| Custo e latência altos em janela deslizante de 24 h a cada minuto | Período muito pequeno: janela fixa menor + combinação a jusante |
| Watermark ajustado com margem enorme "para garantir" | Latência inaceitável: margem por percentil medido, disparo antecipado, atraso permitido para o resto |
| Watermark com margem mínima e muitos eventos descartados | Margem abaixo da defasagem real: medir e alargar, ou aceitar tardios via atraso permitido |
| Resultados diferentes a cada reprocessamento | Janela em tempo de processamento: migrar para tempo do evento |
| Gatilho por contagem sem fim; últimos registros nunca saem | Combinar com gatilho de tempo ou de watermark |
| Dashboard muda valores históricos sem aviso | Painéis tardios sem contrato: expor estado (provisório/final) e data de fechamento |
| Estado cresce sem limite em janela global | Política de limpeza, ou migrar para janelas finitas com atraso permitido |
| Reprocessamento histórico descarta quase tudo como atrasado | Fonte rápida adiantou o watermark: alinhamento entre fontes e watermark por partição |

## Exemplo agnóstico

Cenário: contar pedidos por loja a cada 10 minutos (janela fixa, tempo do evento). Dado de lojas físicas pode chegar com minutos de atraso, e lojas offline sincronizam horas depois. Painel interno quer visão quase em tempo real. Faturamento quer valor final.

```text
fonte: partições P0..P3 de eventos {loja, pedido_id, ts_evento, valor}

watermark:
  por partição: wm_p = max(ts_evento visto em p) - tolerancia(2 min)
  ocioso(p) se sem eventos por 5 min  -> p sai do mínimo
    loja offline volta horas depois: coberta pelo atraso_permitido de 6 h; além dele, saída lateral
    métrica: tardios por partição de origem
  wm_global = min(wm_p de partições não ociosas)

janela:   fixa 10 min sobre ts_evento, chave = loja
agregação: contar distintos(pedido_id), somar(valor)   # distintos: ver exatamente-uma-vez no tópico 12

gatilho:
  antecipado : a cada 1 min de relógio de processamento enquanto a janela não fechou
  no prazo   : quando wm_global >= fim_da_janela
  tardio     : a cada evento tardio, no máximo 1 emissão / 30 s por janela
  encerra    : quando wm_global >= fim_da_janela + atraso_permitido(6 h)

acumulação: acumulante e retratante   # saída alimenta agregação por região a jusante

evento tardio descartável (após 6 h):
  -> saída_lateral_tardios (contador, alarme) -> correção em lote (tópico 07)

emissão por painel:
  {janela_inicio, loja, contagem, soma, tipo_painel: ANTECIPADO|NO_PRAZO|TARDIO,
   numero_painel, retracao: bool, final: bool}

consumidor:
  painel interno : mostra o último painel por (janela, loja)
  agregação região: aplica retração (subtrai o valor anterior) e soma o novo
  faturamento    : lê só painéis com final = true (janela encerrada)
```

Linha do tempo de uma janela [10:00, 10:10):
```text
10:03  evento -> painel ANTECIPADO (provisório)
10:12  wm_global passa 10:10 -> NO_PRAZO (valor esperado)
10:25  evento tardio de 10:07 (dentro de 6 h) -> retração do NO_PRAZO + novo valor
16:12  atraso permitido esgota -> painel final=true; estado da janela liberado
17:00  evento de 10:08 -> saída lateral, contado e conciliado em lote
```

## Referências

**Livros**

- Tyler Akidau, Slava Chernyak, Reuven Lax, *Streaming Systems*, caps. 2 (o quê, onde, quando, como), 3 (watermarks) e 4 (janelamento avançado, sessões) — https://books.google.com/books?id=48-BAQAACAAJ (apenas a ficha bibliográfica da API de livros do buscador; o texto não foi aberto: citado por conhecimento consolidado) — embasa: as quatro perguntas, watermark perfeito e heurístico, atraso permitido, retração; confirmado pelo artigo do modelo de fluxo de dados e pela documentação do Beam abaixo.
- Fabian Hueske, Vasiliki Kalavri, *Stream Processing with Apache Flink*, cap. 6 (operadores baseados em tempo) — (não aberto: citado por conhecimento consolidado) — embasa: janelas, watermarks e atraso permitido, confirmados pela documentação do Flink abaixo.

**Artigos/papers**

- Akidau et al., *The Dataflow Model: A Practical Approach to Balancing Correctness, Latency, and Cost in Massive-Scale, Unbounded, Out-of-Order Data Processing*, VLDB 2015 — https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf — embasa: limites do watermark (rápido/lento demais), gatilhos, modos descartante/acumulante/retratante, retração em agrupamentos seriais, watermarks por percentil; resumo em https://research.google/pubs/the-dataflow-model-a-practical-approach-to-balancing-correctness-latency-and-cost-in-massive-scale-unbounded-out-of-order-data-processing/

**Blogs**

- Apache Beam, *Testing Unbounded Pipelines in Apache Beam* (TestStream) — https://beam.apache.org/blog/test-stream/ — embasa: classificação do dado atrasado (não observável, observável, descartável), tipos de painel (antecipado, no prazo, tardio), testes roteirizados de watermark e tempo.
- Tyler Akidau, *The world beyond batch: Streaming 102* (O'Reilly Radar) — https://www.oreilly.com/radar/the-world-beyond-batch-streaming-102/ — (não aberto: a página retornou HTTP 403) — origem das quatro perguntas, citada por conhecimento consolidado.

**Sites/guias de referência**

- Apache Beam, *Programming Guide* (windowing, watermarks e dados atrasados, triggers, modos de acumulação) — https://beam.apache.org/documentation/programming-guide/ — embasa: tipos de janela, atraso permitido padrão zero, gatilhos antecipado/tardio, compostos, modos acumulante e descartante.
- Apache Flink, *Generating Watermarks* — https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/event-time/generating_watermarks/ — embasa: ordem limitada, geração periódica e por marcador, ociosidade, watermark por partição, alinhamento, mínimo entre entradas.
- Apache Flink, *Windows* — https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/operators/windows/ — embasa: assinadores de janela, gatilhos, atraso permitido e disparos tardios, saída lateral para tardios, limpeza de estado, fusão de sessões.
