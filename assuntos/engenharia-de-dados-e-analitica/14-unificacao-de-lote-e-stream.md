---
assunto: engenharia-de-dados-e-analitica
topico: unificacao-de-lote-e-stream
resumo: "Como combinar ou unificar processamento em lote e em stream: camada de velocidade, log reprocessável, código único, manutenção incremental de visões e escolha de latência por caso de uso."
quando_ler: "ao decidir se um pipeline precisa de resultado rápido e resultado correto, ao reprocessar a partir de um log, ou ao projetar visões materializadas mantidas incrementalmente"
relacionados: [engenharia-de-dados-e-analitica/05-pipelines-em-lote, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams, engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados, engenharia-de-dados-e-analitica/12-estado-checkpoints-e-exatamente-uma-vez, engenharia-de-dados-e-analitica/15-operacao-de-jobs-de-streaming, engenharia-de-dados-e-analitica/23-antipadroes-e-criterios-de-escolha-em-dados, banco-de-dados/INDICE, arquitetura-e-estilos/INDICE, mensageria-e-processamento-assincrono/INDICE]
---
# Unificação de lote e stream e materialização incremental

## Conceitos

**O problema de fundo.** Todo resultado analítico é uma função dos dados de entrada. Dois modos de calculá-la competem. O **lote** lê um conjunto finito e completo, produz resultado correto e tem latência de minutos a horas. O **stream** lê dados que nunca terminam, produz resultado em segundos, mas precisa decidir quando um resultado está completo sem saber se ainda vão chegar eventos atrasados. Unificar significa obter as duas propriedades (rapidez e correção) sem escrever, testar e operar a lógica duas vezes.

**Dados limitados e ilimitados.** Um lote é um caso particular de stream: um conjunto limitado de eventos, com fim conhecido. Um stream é um conjunto ilimitado. A lógica de negócio (filtrar, juntar, agrupar por chave, agregar por janela) não depende dessa diferença; o que muda é o motor de execução e a política de quando emitir resultados. Esse é o fundamento de qualquer abordagem de código único.

**Arquitetura lambda.** Três camadas:

1. **Camada de lote**: guarda o conjunto mestre imutável (apenas acréscimo) e recomputa visões completas a partir dele, periodicamente.
2. **Camada de serviço**: indexa e serve as visões de lote para consulta.
3. **Camada de velocidade**: processa só os dados recentes ainda não cobertos pelo lote e produz visões incrementais de baixa latência.

A consulta mescla a visão de lote (correta, defasada) com a visão de velocidade (recente, aproximada). Quando o lote termina e cobre o período, o resultado da camada de velocidade para esse período é descartado. A promessa é consistência eventual com correção: o resultado rápido é a melhor estimativa possível agora e o resultado do lote o substitui depois. O mérito real da proposta: tratar o reprocessamento como cidadão de primeira classe, mantendo dados brutos imutáveis e recomputando a partir deles, o que torna bugs e mudanças de lógica corrigíveis.

**O custo central da lambda.** A mesma lógica existe em duas implementações, frequentemente em modelos de programação diferentes. Consequências: esforço duplicado de desenvolvimento, testes e operação; divergência semântica entre as duas (arredondamento, tratamento de nulos, definição de janela, tratamento de atraso); e uma etapa de mesclagem na leitura que também precisa de manutenção. Quando as duas saídas discordam, não há critério automático sobre qual está certa.

**Arquitetura kappa.** Remove a camada de lote. O **log imutável e reprocessável** é a fonte única da verdade: todos os eventos ficam retidos por tempo suficiente (ou em armazenamento barato de longo prazo). O processamento é só de stream, com um único código. Reprocessar significa subir uma segunda instância do job, que lê o log desde o início (ou de um ponto anterior), grava numa saída nova; quando alcança a instância corrente, o consumidor troca para a saída nova e a antiga é descartada. O lote vira um stream lido do começo.

**Modelo unificado de processamento.** Em vez de duas camadas, um único modelo de programação em que lote é o caso limitado. O modelo separa quatro perguntas independentes:

- **O quê** é calculado (a transformação e a agregação).
- **Onde** em tempo de evento (a estratégia de janelamento).
- **Quando** em tempo de processamento o resultado é emitido (gatilhos, baseados em marca d'água, contagem, tempo ou composição).
- **Como** resultados sucessivos da mesma janela se relacionam (modo de refinamento).

Modos de refinamento: **descartar** (cada disparo é independente, o consumidor soma), **acumular** (cada disparo substitui o anterior, o consumidor sobrescreve) e **acumular com retração** (cada novo valor vem precedido da retração do anterior, necessário quando o resultado alimenta outra agregação). O modo acumular é, na prática, o que a camada de velocidade da lambda faz: emite uma estimativa que será sobrescrita. O modelo unificado absorve esse comportamento num único pipeline, emitindo um resultado antecipado por gatilho de tempo, um resultado "completo" na marca d'água, e correções para dados atrasados dentro de um limite de atraso permitido.

**Limite da marca d'água.** Marca d'água é uma estimativa heurística de progresso do tempo de evento. Pode ser **rápida demais** (chegam dados atrasados depois dela) ou **lenta demais** (um único dado atrasado a segura para o pipeline todo, elevando a latência). Por isso ela sozinha não garante completude: a correção final precisa de gatilhos de dado atrasado, de reprocessamento ou de ambos. Detalhes em [janelas, marcas d'água e dados atrasados](./11-janelas-watermarks-e-dados-atrasados.md).

**Manutenção incremental de visão materializada (IVM).** Uma visão é o resultado de uma consulta `Q` sobre os dados `DB`: `V = Q(DB)`. Recomputar `V` do zero a cada mudança custa proporcional ao tamanho total dos dados. A manutenção incremental calcula só a **mudança da visão** a partir da **mudança dos dados**: `ΔV = Q^Δ(ΔDB)`, com custo proporcional ao tamanho da mudança. Modelo mental útil: o banco é um stream de transações; o fluxo de mudanças (deltas) é a derivada desse stream, e o estado atual é a integral (soma acumulada) das mudanças. A versão incremental de uma consulta é um operador com estado, que consome mudanças e emite mudanças. Duas propriedades tornam o método geral e modular: a versão incremental de uma composição é a composição das versões incrementais (`(Q1 ∘ Q2)^Δ = Q1^Δ ∘ Q2^Δ`), e os operadores relacionais primitivos (seleção, projeção, junção, agregação, até recursão) têm versões incrementais eficientes. Operadores **lineares** (filtro, projeção, mapeamento) são os mais baratos: a versão incremental é o próprio operador aplicado às mudanças, sem estado. Junções e agregações exigem estado indexado. Operadores não monotônicos (`DISTINCT`, `MIN`/`MAX` com remoção, negação) exigem manter contagens ou multiplicidades, porque uma remoção pode alterar o resultado de forma não local.

**Mudanças como dados.** O representante prático dos deltas é o **conjunto ponderado**: cada linha carrega um peso inteiro, `+1` para inserção, `-1` para remoção; uma atualização é uma remoção seguida de uma inserção. Isso unifica inserção, atualização e remoção e torna a composição de operadores simples.

**Tabela atualizada continuamente.** Variante operacional: o resultado do pipeline é uma tabela em armazenamento analítico que recebe inserções, atualizações e remoções (upsert por chave) em microlotes frequentes, em vez de reescrever partições inteiras. Fica entre lote e stream: a latência é de segundos a minutos, o motor pode ser de lote com execução frequente, e o armazenamento oferece leitura consistente por instantâneo.

**Escolha de latência.** Latência não é uma virtude; é um requisito com custo. Cada degrau de latência reduz o que se pode amortizar (leituras em bloco, compressão, reutilização de recursos) e aumenta a necessidade de estado, operação contínua, tratamento de atraso e prontidão de plantão. Latência de segundos com correção total exige estado e reprocessamento; latência de horas dispensa quase tudo isso.

## Regras

1. **DEVE** definir a latência exigida por caso de uso, com o custo da decisão errada (valor de decidir mais cedo versus custo de resultado impreciso), antes de escolher o modo de processamento. Porque: latência é o principal determinante de custo e complexidade, e a maioria dos casos analíticos não precisa de segundos.
2. **DEVE** guardar a entrada bruta imutável e reprocessável (log retido ou arquivo bruto apenas acrescido) como fonte da qual todo resultado derivado pode ser recomputado, salvo eliminação obrigatória ([camadas](./04-camadas-de-refinamento-de-dados.md), regra 2). Porque: sem isso, bug de lógica ou mudança de requisito não tem correção possível.
3. **DEVE** tratar resultados derivados como descartáveis e recomputáveis, nunca como fonte de verdade. Porque: só assim o reprocessamento é seguro e a troca de versão é uma operação rotineira.
4. **DEVE** manter uma única definição da lógica de negócio, mesmo que o motor de execução varie. Porque: duas implementações divergem, e a divergência só é notada quando um número fica errado.
5. **DEVE**, se duas implementações forem inevitáveis, impor teste de equivalência entre elas sobre o mesmo conjunto de entrada, executado em integração contínua e em produção por amostragem. Porque: sem verificação automática a divergência é silenciosa.
6. **DEVE** tornar as saídas idempotentes ou sobrescrevíveis por chave determinística (chave de entidade mais janela). Porque: resultado antecipado, correção tardia e reprocessamento escrevem repetidamente no mesmo registro.
7. **DEVE** rotular cada resultado com seu estado de completude (antecipado, completo, corrigido) ou com a marca d'água até a qual é válido. Porque: o consumidor precisa saber se pode decidir sobre o número ou se ele ainda pode mudar.
8. **DEVE** definir o limite de atraso aceito e o destino do que chega depois dele (descartar com contagem, enviar a área de revisão, ou corrigir via reprocessamento). Porque: sem limite, o estado cresce sem fim; sem destino, dados são perdidos em silêncio.
9. **DEVE** fazer o reprocessamento em paralelo ao job corrente, gravando em saída nova, e trocar o consumidor apenas depois da convergência e de validação. Porque: reprocessar no lugar torna impossível voltar atrás e expõe resultados parciais.
10. **DEVE** limitar a taxa de leitura do reprocessamento e isolar seus recursos dos do job em produção. Porque: reler anos de histórico à velocidade máxima compete com o tráfego vivo e eleva a latência de quem depende dele.
11. **DEVE** garantir, para reprocessamento a partir do log, que o processamento seja determinístico em relação à entrada, incluindo o uso de tempo de evento (nunca relógio de parede) e de referências temporais versionadas. Porque: a mesma entrada precisa produzir a mesma saída.
12. **DEVERIA** preferir um único modelo de programação em que lote é o caso limitado, em vez de camadas separadas, quando o motor de execução disponível suportar o conjunto necessário de gatilhos e janelas. Porque: elimina a duplicação de lógica na origem.
13. **DEVERIA** preferir manutenção incremental a recomputação total quando a mudança por ciclo for pequena frente ao total e a consulta for composta de operadores com versão incremental eficiente. Porque: o custo passa a ser proporcional à mudança.
14. **DEVERIA** manter a visão incremental com verificação periódica contra recomputação completa (reconciliação) e corrigir pelo valor recomputado. Porque: erros pequenos se acumulam em estado de longa vida (eventos perdidos, bugs de borda, deriva numérica).
15. **DEVERIA** representar mudanças com peso (`+1`/`-1`) ou com marca de operação explícita (inserção, atualização, remoção) e aplicá-las por chave. Exige a imagem anterior da linha, vinda da origem ou de estado por chave primária, e aplicação exatamente uma vez: posição lida e total no mesmo checkpoint ([12](./12-estado-checkpoints-e-exatamente-uma-vez.md)). Porque: tratar mudanças só como "linhas novas" não propaga remoções e atualizações, e somar pesos não é idempotente: mudança repetida conta duas vezes.
16. **DEVERIA** usar retração, ou chave determinística com sobrescrita, quando o resultado de uma agregação alimentar outra agregação. Porque: sem retrair o valor antigo, o segundo estágio soma o antigo e o novo.
17. **DEVERIA** executar um lote de reconciliação de baixa frequência (diário ou semanal) mesmo em arquitetura somente de stream, para a classe de dados cuja correção tem valor contratual (financeiro, regulatório). Porque: dá uma segunda linha de defesa contra erros de estado do stream.
18. **EVITAR** arquitetura lambda completa quando houver um motor que execute o mesmo código nos dois modos. Porque: o custo de manter duas bases de código raramente se paga.
19. **EVITAR** stream de baixa latência para consumo que será visto por humanos em ritmo de hora, dia ou semana (relatórios gerenciais, fechamento). Porque: o custo operacional contínuo não tem retorno.
20. **EVITAR** retenção infinita do log como substituta de arquivamento sem custo medido. Porque: reprocessar histórico longo pelo caminho de stream é lento e caro; para história profunda, um arquivo em formato colunar lido em lote costuma ser mais barato.
21. **EVITAR** mesclar visões de lote e de velocidade na leitura com lógica ad hoc em cada consumidor. Porque: cada consumidor reinventa a regra de corte e discorda dos demais; a mesclagem deve ser uma camada única.
22. **EVITAR** janelas deslizantes pequenas em stream com muito atraso sem medir a amplificação de reemissão. Porque: cada evento pertence a várias janelas, e cada dado atrasado reemite todas elas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Consumo humano em horas ou mais, sem decisão automática | Lote periódico simples (ver [pipelines em lote](./05-pipelines-em-lote.md)) | Avalie micro lote ou stream |
| Precisa de resultado em minutos, tolera correção posterior | Micro lote frequente em tabela atualizada continuamente com upsert por chave | Stream contínuo |
| Precisa de segundos e a lógica cabe em estado limitado | Stream com janela, gatilho antecipado e correção tardia dentro de limite de atraso | Reduza a exigência de latência ou aceite resultado aproximado rotulado |
| Mesma lógica precisa rodar em histórico (lote) e em tempo real | Modelo unificado, ou mesmo código em motor que execute nos dois modos | Gere a versão de lote a partir da versão de stream (reprocessar o log) |
| O log retém todo o histórico necessário a custo aceitável | Kappa: reprocessa lendo o log em nova instância e troca a saída | Lote sobre arquivo bruto para histórico profundo, stream só para o recente |
| Motor de stream sem a expressividade necessária (junções complexas, consultas ad hoc, linguagem de alto nível) | Lambda, com teste de equivalência e uma camada única de mesclagem | Reavalie o motor antes de aceitar duas bases de código |
| Resultado é uma visão agregada de consulta relacional, mudança pequena por ciclo | Manutenção incremental da visão | Recomputação completa agendada |
| Consulta com operadores de baixa incrementabilidade (percentis exatos, distintos em escala, ordenação global) | Recompute em lote; no stream use aproximações com erro limitado e documentado | Mantenha o estado auxiliar completo se o custo for aceitável |
| Dado atrasado é raro e o erro tolerável | Descarte com contagem e alerta | Janela com limite de atraso e correção |
| Dado atrasado é frequente ou o valor é contratual | Correção via retração/sobrescrita e reconciliação em lote | Resultado final só no fechamento |
| Resultado antecipado pode induzir decisão irreversível | Decida só sobre resultado completo (marca d'água passou) | Decida sobre antecipado com margem explícita |

> Nota (posição minoritária): parte da literatura defende que lote e stream não deveriam ser unificados por um único modelo, e sim que o stream deveria ser o caso geral, com lote apenas como otimização de execução para entrada limitada. A posição dominante atual converge para o mesmo resultado prático (um programa, dois modos de execução). Outra posição minoritária mantém a lambda como correta quando a camada de lote usa algoritmos que não têm equivalente incremental (treinamento, otimização global); nesses casos a duplicação é inerente, não acidental.

> Nota (posição minoritária): a crítica de que o kappa "só funciona com log infinito" é aceita parcialmente: ele funciona quando o histórico a reprocessar cabe em retenção ou em arquivo lido como stream limitado. O que se paga é a velocidade de reprocessamento e a ordem dos dados no replay.

Sobre o que fica fora deste tópico: visões materializadas dentro do banco transacional estão em [banco de dados](../banco-de-dados/INDICE.md); CQRS e projeções como estilo de arquitetura estão em [arquitetura e estilos](../arquitetura-e-estilos/); retenção e compactação do log no broker estão em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).

## Checklist

**Ao planejar**

- [ ] A latência exigida por caso de uso está escrita, com justificativa e custo da decisão errada.
- [ ] Está decidido o que significa "correto": qual fonte e qual momento definem o valor final.
- [ ] A entrada bruta é imutável, salvo eliminação obrigatória, reprocessável e retida pelo período do maior reprocessamento previsto, dentro do prazo de retenção.
- [ ] A lógica de negócio tem uma única definição; se houver duas, existe teste de equivalência.
- [ ] O limite de atraso e o destino dos dados além dele estão definidos.
- [ ] A chave de saída é determinística, e a escrita é idempotente ou sobrescreve.
- [ ] O procedimento de reprocessamento está descrito: saída nova, paralelo, validação, troca, descarte.
- [ ] O custo de reprocessar o histórico inteiro foi estimado em tempo e recursos.
- [ ] Para visões incrementais, os operadores estão classificados (lineares, com estado, não monotônicos) e o estado tem tamanho estimado.
- [ ] O consumidor sabe distinguir resultado antecipado de completo.
- [ ] Existe reconciliação periódica contra recomputação completa.

**Ao revisar**

- [ ] Nenhum cálculo usa relógio de parede onde deveria usar tempo de evento.
- [ ] A mesma entrada, reprocessada, produz a mesma saída (determinismo verificado).
- [ ] Remoções e atualizações da origem chegam à visão derivada.
- [ ] Agregação sobre agregação usa retração ou sobrescrita por chave.
- [ ] Reprocessamento tem limite de taxa e isolamento de recursos.
- [ ] Não há consumidor lendo a visão de lote e a de velocidade por lógica própria de corte.
- [ ] Diferença entre resultado rápido e resultado corrigido é medida e acompanhada.
- [ ] O estado das visões incrementais tem expiração ou limite e métrica de tamanho.
- [ ] A troca de versão do job pode ser desfeita sem perda.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duas bases de código calculam o mesmo indicador e os números divergem em casos de borda | Unificar a lógica em um modelo/motor único, ou impor teste de equivalência na integração contínua |
| Corrigir bug exige editar dados derivados à mão | Reprocessar a partir da entrada bruta em saída nova e trocar |
| Pipeline em tempo real consumido apenas em relatório diário | Trocar por lote ou micro lote; reduzir custo contínuo |
| Cada dashboard decide por si onde termina o lote e começa o stream | Camada única de mesclagem com regra de corte única |
| Número do painel muda depois de "fechado" sem aviso | Rotular estado de completude; definir fechamento e correção formais |
| Dado atrasado derrubado em silêncio | Limite de atraso explícito, contador de descartados e destino para o excedente |
| Estado do job cresce sem parar | Janelas com limite, expiração de estado, aproximações documentadas |
| Reprocessamento feito no mesmo destino do job corrente | Saída nova em paralelo, validação e troca |
| Reprocessamento satura a origem e o job de produção | Limitar taxa e isolar recursos |
| Visão incremental diverge da recomputação ao longo de semanas | Reconciliação periódica e correção pelo valor recomputado |
| Agregação sobre agregação com valores duplicados após correção tardia | Retração, ou chave determinística com sobrescrita |
| Atualização e remoção da origem não chegam à visão derivada | Modelar mudanças com operação explícita ou peso, não só inserção |
| Retenção "para sempre" do log por medo de reprocessar | Arquivo em formato colunar para história profunda e retenção limitada no log |
| Latência "o menor possível" como requisito | Requisito numérico por caso de uso, com custo aceito |

## Exemplo agnóstico

**1. Lógica única, dois modos de execução (pseudocódigo).**

```
// Transformação independente do modo: recebe uma coleção de eventos (limitada ou ilimitada)
função receita_por_cliente_hora(eventos):
    return eventos
        .filtrar(e -> e.tipo == "pagamento_confirmado")
        .atribuir_tempo(e -> e.instante_evento)            // tempo de evento
        .janela(fixa, duração = 1h,
                gatilhos = [
                    antecipado(a_cada = 1min),             // resultado rápido, aproximado
                    na_marca_dagua(),                      // resultado "completo"
                    a_cada_dado_atrasado()                 // correção
                ],
                limite_de_atraso = 24h,
                refinamento = acumulando)                  // cada disparo substitui o anterior
        .agrupar_por(e -> (e.id_cliente))
        .somar(e -> e.valor)

// Modo lote: entrada limitada lida do arquivo bruto; há um único disparo final por janela
resultado = receita_por_cliente_hora( ler_arquivo_bruto("pagamentos/2024-*") )

// Modo stream: entrada ilimitada lida do log
resultado = receita_por_cliente_hora( ler_log("pagamentos", a_partir_de = ULTIMO_CHECKPOINT) )

// Saída: sobrescrita por chave determinística
gravar_upsert(resultado, chave = (id_cliente, janela_inicio),
              colunas_extra = {estado: antecipado|completo|corrigido, valido_ate: marca_dagua})
```

**2. Reprocessamento por troca de versão (kappa).**

```
1. v1 rodando: lê log desde o offset atual, grava em tabela_saida_v1.
2. Bug encontrado na lógica. Corrigir o código -> versão v2.
3. Subir v2 em paralelo: lê o log a partir do início da retenção (ou de um ponto anterior),
   taxa limitada, recursos isolados, grava em tabela_saida_v2.
   Período anterior à retenção do log: recalcular em lote com v2 a partir do bruto; se o bug não o
   afetou, copiar de v1. Sem isso, a troca do passo 6 apaga o histórico para o consumidor.
4. Esperar v2 alcançar a posição de v1 (diferença de posição < limiar).
5. Validar: comparar amostra de chaves v1 x v2; diferenças devem corresponder ao bug corrigido.
6. Trocar os consumidores para tabela_saida_v2 (um ponteiro/visão, não cópia).
7. Desligar v1; descartar tabela_saida_v1 após período de segurança.
```

**3. Manutenção incremental de visão (esquema neutro).**

```
Tabela de origem: pedidos(id_pedido, id_cliente, valor, status)
Visão: total_por_cliente(id_cliente, total) = SOMA(valor) de pedidos com status = 'pago' POR id_cliente

Fluxo de mudanças (peso +1 inserção / -1 remoção; atualização = -1 do antigo, +1 do novo):
  (P1, C1, 100, pago, +1)
  (P2, C1,  50, pago, +1)
  (P1, C1, 100, pago, -1), (P1, C1, 80, pago, +1)     // pedido P1 alterado para 80

Pré-condição: a mudança traz a linha anterior (a parcela -1). Se a origem não a envia,
o operador guarda ultima_linha[id_pedido] e gera o par -1/+1.
Estado mantido: total_atual[id_cliente], no mesmo checkpoint da posição lida do fluxo.
Na queda, os dois voltam juntos; a saída é gravada por chave, com o total e não com o incremento.
Para cada mudança (cliente, valor, peso) que passa no filtro 'pago':
    total_atual[cliente] += peso * valor
    emitir mudança da visão: (cliente, total_novo, +1) precedida de (cliente, total_antigo, -1)

Resultado: custo por mudança é O(1); não relê a tabela de origem.
Reconciliação diária: recomputar SOMA a partir da origem; onde diferir, corrigir e alertar.
```

## Referências

**Livros**

- Nathan Marz e James Warren, *Big Data: Principles and Best Practices of Scalable Real-Time Data Systems*, capítulo 1 (seções 1.5 a 1.7: propriedades desejadas, problemas das arquiteturas totalmente incrementais, arquitetura lambda) — https://www.manning.com/books/big-data e https://livebook.manning.com/book/big-data/chapter-1 — embasa: definição das camadas de lote, serviço e velocidade e a proposta de recomputar a partir de dados imutáveis (não aberto: citado por conhecimento consolidado; apenas a descrição da editora e o índice do capítulo 1 foram abertos, o texto das seções não; as regras sobre lambda estão confirmadas nas demais fontes abertas abaixo).

**Artigos/papers**

- Tyler Akidau et al., *The Dataflow Model: A Practical Approach to Balancing Correctness, Latency, and Cost in Massive-Scale, Unbounded, Out-of-Order Data Processing*, VLDB 2015 — https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf — embasa: perguntas o quê/onde/quando/como, limites da marca d'água (rápida e lenta demais), modos de refinamento (descartar, acumular, acumular com retração) e a leitura da lambda como estimativa rápida sobrescrita pelo lote.
- Mihai Budiu, Tej Chajed, Frank McSherry et al., *DBSP: Automatic Incremental View Maintenance for Rich Query Languages*, VLDB 2023 — https://www.vldb.org/pvldb/vol16/p1601-budiu.pdf — embasa: definição de manutenção incremental por diferenciação e integração de streams, composição das versões incrementais, banco como stream de transações e visão como stream.

**Blogs**

- LinkedIn Engineering, *Stream Processing Hard Problems – Part 1: Killing Lambda* — https://www.linkedin.com/blog/engineering/data-streaming-processing/stream-processing-hard-problems-part-1-killing-lambda — embasa: custo de duas implementações, divergência de lógica, dados atrasados e reemissão de janelas, reprocessamento em paralelo com saída separada ou mesclada, idempotência para reversão, limitação de concorrência.

**Sites/guias de referência**

- Documentação do Apache Beam, *Programming Guide* — https://beam.apache.org/documentation/programming-guide/ — embasa: o mesmo pipeline para coleções limitadas e ilimitadas, janelamento, exigência de janela ou gatilho para agrupar coleções ilimitadas.
