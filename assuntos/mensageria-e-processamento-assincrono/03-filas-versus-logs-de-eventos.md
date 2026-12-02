---
assunto: mensageria-e-processamento-assincrono
topico: filas-versus-logs-de-eventos
resumo: "Compara fila (mensagem apagada após a confirmação) e log particionado (mensagem retida, cada consumidor guarda a própria posição) e dá critérios para escolher, combinar e detectar escolha errada."
quando_ler: "ao escolher o tipo de intermediário para um novo fluxo assíncrono, ao precisar reprocessar histórico, ou ao ver backlog, mensagem travada ou consumidor novo sem como se atualizar"
relacionados: [mensageria-e-processamento-assincrono/01-fundamentos-de-comunicacao-assincrona, mensageria-e-processamento-assincrono/02-modelos-de-troca-e-roteamento-de-mensagens, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/12-jobs-em-background, mensageria-e-processamento-assincrono/18-antipadroes-e-criterios-de-escolha-em-mensageria]
---
# Filas × streams: fila de mensagens e log particionado

## Conceitos

Existem dois modelos de armazenamento e consumo de mensagens. Eles resolvem problemas diferentes e não são variantes do mesmo mecanismo.

**Fila de mensagens.** O intermediário guarda uma coleção de mensagens pendentes e controla o estado de cada uma: "pronta para entrega", "entregue e ainda não confirmada" e, depois da confirmação, "removida". A confirmação é individual e é o ato que apaga a mensagem. Se o consumidor falha antes de confirmar, o intermediário reentrega a mesma mensagem a outro consumidor. A fila é um **mecanismo de trabalho pendente**: a mensagem existe até alguém concluir o trabalho que ela descreve.

**Log particionado (stream).** O intermediário guarda uma sequência imutável, só de anexação, em que cada registro recebe um número sequencial crescente, o **offset**. A leitura não altera o log. Quem decide por quanto tempo um registro existe é a **política de retenção** (por tempo, por tamanho ou por compactação por chave), e não o consumo. Cada consumidor, ou cada grupo de consumidores que divide o trabalho, mantém uma **posição**: um único número por partição que indica o próximo registro a ler. O log é um **registro durável de fatos ocorridos**, com leitores independentes.

**Consequência estrutural: estado por mensagem × estado por posição.** Na fila, o intermediário mantém estado por mensagem e por consumidor (quem recebeu, quando, se confirmou, quantas vezes foi reentregue). No log, o intermediário não mantém estado por mensagem. O estado do consumidor é o offset, e o checkpoint de milhões de mensagens custa a gravação de um inteiro. Essa assimetria explica quase todas as diferenças práticas abaixo.

**Confirmação cumulativa.** Confirmar o offset N significa "tudo até N foi processado". O log não tem como marcar a mensagem 51 como feita enquanto a 50 está pendente. A fila tem. Essa é a diferença que decide muitos casos reais.

**Retenção e compactação.**

- *Por tempo ou tamanho*: o intermediário descarta os segmentos mais antigos do log quando passam do limite. Um consumidor cuja posição ficou mais antiga que o limite perde registros sem aviso de erro de dados: ele só encontra um log que começa depois.
- *Compactação por chave*: o intermediário mantém pelo menos o último registro de cada chave e descarta os anteriores. O offset de um registro nunca muda, e a ordem relativa se mantém. Um consumidor novo que lê desde o início vê o estado final de cada chave, não o histórico completo. Uma remoção lógica é um registro com a chave e valor nulo (lápide), que apaga os registros anteriores da chave e é ele mesmo descartado depois de um prazo. Um consumidor que passa mais tempo atrasado que esse prazo pode perder a lápide.
- A parte mais recente do log, ainda não compactada, mantém todos os registros. A compactação é lenta e sem prazo exato garantido.

**Por que os dois existem.** Sistemas de mensageria clássicos assumem consumo quase imediato, mantêm poucas mensagens pendentes e têm desempenho que degrada quando o acúmulo cresce além da memória. O log nasceu para o caso oposto: alta vazão, grandes acúmulos, consumidores offline que leem em lote, vários consumidores diferentes para o mesmo fluxo e rebobinagem após corrigir um bug. Como o log só anexa e só lê sequencialmente, o custo de ler não cresce com o volume armazenado, e reter por dias fica barato.

**Fronteira com outros tópicos.** Este tópico trata do modelo de armazenamento e consumo. Não trata de:

- janelas, estado e marcas d'água em processamento de streams (assunto de processamento de streams);
- event sourcing como modelo de persistência do domínio ([banco-de-dados](../banco-de-dados/INDICE.md) e assunto de sistemas distribuídos);
- captura de mudanças de dados (CDC);
- mecânica interna de partições e grupos de consumidores: veja [07-particionamento-ordem-e-grupos-de-consumidores](./07-particionamento-ordem-e-grupos-de-consumidores.md).

Roteamento, troca e padrões de publicação e assinatura estão em [02-modelos-de-troca-e-roteamento-de-mensagens](./02-modelos-de-troca-e-roteamento-de-mensagens.md). Semânticas de entrega estão em [04-semanticas-de-entrega-e-confirmacao](./04-semanticas-de-entrega-e-confirmacao.md).

### O que muda quando a mensagem não é apagada ao ser consumida

1. **Releitura.** O mesmo trecho pode ser lido de novo: após corrigir um bug no consumidor, após uma falha que perdeu estado em memória, ou para alimentar um consumidor novo.
2. **Consumidores independentes sem custo extra no produtor.** Cada leitor tem a própria posição. Adicionar o décimo consumidor não duplica nenhuma gravação. Na fila, cada consumidor independente exige a sua própria fila alimentada por roteamento (cópia da mensagem por destino).
3. **Fim do estado por mensagem no intermediário.** Reentrega individual, rejeição individual, atraso individual e prioridade deixam de existir de forma nativa.
4. **Quem apaga é o relógio, não o consumidor.** O intermediário não sabe se todos já leram. A retenção vira um acordo de nível de serviço: consumidores têm de acompanhar dentro do prazo.
5. **O custo de armazenamento passa a ser decisão de projeto.** Retenção longa e compactação definem disco consumido, tempo de recuperação e o que um consumidor novo consegue reconstruir.
6. **A ordem é uma propriedade do log, mas só por partição.** Ela decorre de a leitura ser sequencial e de haver um único leitor ativo por partição em cada grupo.

### Como cada modelo trata um consumidor lento ou parado

| Situação | Fila | Log |
|---|---|---|
| Consumidor lento, mensagens independentes | Outros consumidores da mesma fila assumem as mensagens. Escala-se adicionando consumidores. | O ritmo é limitado pelo número de partições: cada partição tem um leitor ativo por grupo. |
| Uma mensagem demora muito | Só ela fica pendente. As demais seguem para outros consumidores. | Bloqueio de cabeça de fila: as seguintes na mesma partição esperam, porque a confirmação é cumulativa. |
| Consumidor para por horas | O backlog se acumula na fila, que ocupa memória ou disco do intermediário. Sem limite, o intermediário degrada para todos. | O backlog é só distância entre posição e fim do log. O intermediário não paga custo por consumidor. Disco é limitado pela retenção. |
| Consumidor para além da retenção | Mensagens expiram só se houver TTL (e então são perdidas ou vão para fila de descarte). | Os registros mais antigos que a posição desaparecem. O consumidor retoma de um ponto posterior e perde dados sem erro de aplicação. |
| Consumidor novo | Só recebe mensagens publicadas depois que a sua fila existe. | Pode começar do início (limitado pela retenção), do fim ou de um instante. |

## Regras

1. **DEVE** escolher o modelo pelo contrato que o consumidor precisa, não pela vazão nem pela moda: trabalho pendente que alguém precisa concluir pede fila; registro de fatos com leitores independentes e releitura pede log. Porque: os dois modelos têm contratos incompatíveis sobre apagar, reler e confirmar.
2. **DEVE** usar fila (ou um modelo equivalente com estado por mensagem) quando cada mensagem é uma tarefa independente com tempo de execução variável, que precisa de confirmação, rejeição, reentrega ou atraso individual. Porque: o log confirma por posição e uma tarefa lenta ou falha bloqueia as seguintes da mesma partição.
3. **DEVE** usar log quando vários sistemas independentes precisam consumir o mesmo fluxo, quando é preciso reprocessar histórico, ou quando um consumidor novo precisa se atualizar. Porque: o log mantém os dados e dá a cada leitor posição própria; a fila exigiria uma cópia por consumidor e perderia o histórico ao confirmar.
4. **DEVE** definir a retenção do log a partir do pior caso de recuperação: maior tempo de indisponibilidade tolerado de um consumidor mais maior janela de reprocessamento desejada, com folga. Porque: um consumidor atrasado além da retenção perde dados sem sinal explícito de falha.
5. **DEVE** monitorar a distância entre a posição de cada consumidor e o fim do log (atraso) e alertar bem antes de ela se aproximar da retenção. Porque: o atraso é o único sinal antecipado de perda por expiração.
6. **DEVE** tornar o consumidor de log idempotente ou salvar a posição de forma atômica com o efeito do processamento. Porque: o checkpoint de posição acontece depois do efeito, e uma falha entre os dois causa reprocessamento. Detalhes em [06-consumidores-idempotentes-e-deduplicacao](./06-consumidores-idempotentes-e-deduplicacao.md).
7. **DEVE** tratar mensagem venenosa em log com política explícita (descartar para fila de descarte, pular com registro, parar), nunca com retentativa infinita na mesma posição. Porque: a posição não avança e toda a partição fica parada. Veja [08-retentativas-no-consumidor-e-mensagens-venenosas](./08-retentativas-no-consumidor-e-mensagens-venenosas.md) e [09-dead-letter-queue-e-reprocessamento](./09-dead-letter-queue-e-reprocessamento.md).
8. **DEVE** definir chave de ordenação e chave de compactação com base em uma identidade de negócio estável quando usar ordem ou compactação. Porque: a ordem só vale dentro da partição, e a compactação preserva o último registro por chave; chave errada mistura entidades ou apaga fatos necessários.
9. **DEVE** usar compactação por chave somente em fluxos cujo valor represente o estado completo da entidade (não uma mudança parcial). Porque: depois de compactar, só sobrevive o último registro da chave, e uma mudança parcial sem as anteriores é inútil.
10. **DEVERIA** limitar o tamanho e o tempo de vida de filas e definir o destino de mensagens que expiram. Porque: fila sem limite com consumidor parado consome memória ou disco do intermediário compartilhado.
11. **DEVERIA** limitar o número de mensagens entregues e ainda não confirmadas por consumidor em fila. Porque: um valor alto simula o modo sem confirmação, carrega o consumidor e aumenta o que será reentregue em caso de queda. Veja [10-back-pressure-e-controle-de-fluxo](./10-back-pressure-e-controle-de-fluxo.md).
12. **DEVERIA** dimensionar o número de partições pelo paralelismo máximo desejado de consumidores, com folga de crescimento. Porque: o número de consumidores ativos por grupo nunca passa o número de partições, e aumentar depois altera o mapeamento de chaves.
13. **DEVERIA** combinar os dois quando o fluxo precisa de histórico durável e de execução com confirmação individual: o log é a fonte de fatos e consumidores específicos convertem registros em tarefas numa fila de trabalho. Porque: cada modelo fica no papel em que é forte.
14. **EVITAR** usar o log como fila de tarefas com tempos de execução heterogêneos, retentativa por mensagem e prioridade. Porque: exige reimplementar estado por mensagem sobre um modelo que não o tem, com bloqueio de cabeça de fila.
15. **EVITAR** usar a fila como fonte de verdade histórica ou como mecanismo de distribuição para muitos consumidores independentes de leitura. Porque: a mensagem some quando confirmada, e cada consumidor adicional multiplica filas e cópias.
16. **EVITAR** retenção infinita por padrão como substituto de um armazenamento de consulta. Porque: o log é ótimo para leitura sequencial, não para busca aleatória; consultas por chave exigem uma visão materializada em um armazenamento adequado.
17. **EVITAR** depender de confirmação por mensagem sobre um log por meio de camadas improvisadas (marcadores em tópicos auxiliares, rastreadores de reentrega) sem aceitar o custo. Porque: elas dão confirmação individual com sobrecarga média e continuam sujeitas à limitação por partição e ao bloqueio de cabeça de fila.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Cada mensagem é uma tarefa independente e o resultado precisa de confirmação, rejeição, atraso ou prioridade individual | Fila de trabalho. Veja [12-jobs-em-background](./12-jobs-em-background.md) | Considere log |
| Mais de um sistema precisa consumir o mesmo fluxo, de forma independente | Log, um grupo de consumidores por sistema | Fila simples |
| Consumidores novos precisam se atualizar com dados passados | Log com retenção longa ou compactado por chave | Fila com carga inicial por outro meio (consulta, exportação) |
| Correções de bug exigem reprocessar um intervalo | Log: rebobinar a posição | Fila: manter cópia em armazenamento próprio ou republicar da origem |
| Tempo de execução por mensagem varia muito (de milissegundos a minutos) | Fila, ou log com consumidor que apenas encaminha o trabalho para uma fila | Log com poucas partições e processamento rápido |
| A ordem por entidade é obrigatória e há paralelismo | Log particionado pela chave da entidade, ou fila com particionamento por chave | Fila comum, sem ordem estrita |
| Ordem global estrita | Uma única partição ou fila com um único consumidor, aceitando o teto de vazão | Reavalie a necessidade: ordem global custa o paralelismo |
| O estado final por chave basta (cache, tabela derivada, configuração) | Log compactado por chave | Log com retenção por tempo |
| Auditoria do histórico completo | Log com retenção longa e cópia para armazenamento frio | Compactação não serve: ela descarta fatos antigos |
| Vazão muito alta, acúmulo grande e poucos consumidores | Log: leitura sequencial e disco barato | Fila com limites e vários consumidores |
| Volume pequeno, tarefas simples, poucos consumidores e equipe pequena | Fila | Log só se houver motivo claro, pelo custo operacional |
| Consumidor pode ficar parado por mais tempo que a retenção | Aumente a retenção, ou use fila com limite explícito e plano para o que expira | Aceite perda e registre o alerta |
| Precisa tanto de histórico quanto de execução com confirmação | Combine: log como fonte, fila como execução | Escolha o modelo do requisito dominante |

> Nota (posição minoritária): parte da literatura trata o log como substituto geral das filas, inclusive como armazenamento de longo prazo e fonte de verdade, e lembra que uma fila que não armazena bem também não enfileira bem. A posição dominante aqui é mais cautelosa: o log serve ao registro de fatos e à leitura independente, mas não oferece confirmação por mensagem, e tratá-lo como armazenamento primário eleva as exigências de operação e correção. Há também a direção oposta, de intermediários de log adicionando consumo cooperativo com estado por mensagem (confirmação, rejeição e reentrega individuais, sem atribuição exclusiva de partição, mas sem ordem garantida). Isso confirma que a necessidade de semântica de fila sobre log existe, e que o ganho vem à custa da ordem.

> Nota (posição minoritária): alguns intermediários de fila passaram a oferecer uma estrutura de log não destrutivo ao lado das filas. Isso borra a fronteira entre produtos, mas não entre modelos: o contrato escolhido (apagar após confirmar ou reter e reler) continua sendo a decisão.

## Checklist

**Ao planejar**

- [ ] Cada fluxo tem declarado se é "trabalho pendente" ou "registro de fatos".
- [ ] Está definido quantos consumidores independentes existem hoje e quantos se espera ter.
- [ ] Está definido se algum consumidor precisa reler histórico ou se atualizar do zero.
- [ ] A retenção (tempo, tamanho ou compactação) foi calculada a partir do maior tempo de parada tolerado e da janela de reprocessamento.
- [ ] A chave de ordenação e, se houver, a de compactação foram escolhidas a partir de uma identidade de negócio estável.
- [ ] O custo de armazenamento na retenção escolhida foi estimado (volume por dia, tamanho médio, fator de réplica).
- [ ] O tempo de execução por mensagem (média e cauda) foi medido ou estimado, para saber se o bloqueio de cabeça de fila é tolerável.
- [ ] O número de partições ou consumidores foi dimensionado para o paralelismo máximo necessário.
- [ ] Está definido o que acontece com mensagem que falha repetidamente.
- [ ] Está decidido o que acontece quando um consumidor fica atrasado além da retenção.

**Ao revisar**

- [ ] Nenhum log está sendo usado como fila de tarefas com tempos heterogêneos sem camada de execução própria.
- [ ] Nenhuma fila está sendo usada como fonte de verdade histórica ou como distribuição para muitos leitores independentes.
- [ ] Filas têm limite de tamanho e/ou prazo de vida e destino para o que expira.
- [ ] Há alerta de atraso por consumidor, com limiar bem abaixo da retenção.
- [ ] O consumidor de log é idempotente ou grava a posição junto com o efeito.
- [ ] Mensagem venenosa tem tratamento que não trava a partição.
- [ ] Tópicos compactados só contêm registros com o estado completo da entidade, e a remoção lógica está tratada.
- [ ] A retenção de um fluxo de auditoria não depende de compactação.
- [ ] Um consumidor novo foi testado reconstruindo o estado a partir do início do log.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma tarefa lenta ou com erro para o consumo de uma partição inteira; atraso cresce com consumidores ociosos | Trocar por fila de trabalho, ou usar o log só para encaminhar tarefas a uma fila; tratar mensagem venenosa com fila de descarte |
| Consumidores extras adicionados sem efeito na vazão | O limite é o número de partições; aumentar partições (planejando o impacto nas chaves) ou mudar de modelo |
| Fila por consumidor alimentada por cópia, número de filas cresce a cada novo sistema | Passar o fluxo para log com um grupo de consumidores por sistema |
| Consumidor novo não consegue se atualizar, exige carga manual a partir do banco de origem | Retenção longa ou compactação por chave no log; ou publicar snapshot periódico |
| Memória ou disco do intermediário crescem sem parar com consumidor parado | Limite de tamanho e de vida na fila; alerta de backlog; ou migrar para log, que absorve o acúmulo em disco barato |
| Consumidor retoma e descobre que o log começa depois da sua posição | Aumentar a retenção; alertar atraso a partir de uma fração da retenção; planejar recarga a partir da origem |
| Estado reconstruído a partir de tópico compactado está incompleto ou contém entidades removidas | Garantir registros com o estado completo, enviar lápides para remoção e manter consumidores dentro do prazo de retenção das lápides |
| Equipe reimplementa "ack por mensagem", rastreador de reentrega e prioridade sobre o log | Usar fila para essa parte; manter o log para o histórico |
| Dados de auditoria sumiram porque o tópico foi compactado | Separar: fluxo de auditoria com retenção por tempo longa e cópia fria; compactação só para estado |
| Fila usada para "ver o que aconteceu ontem" ou para alimentar um novo relatório | Registrar fatos em log (ou em armazenamento próprio) e deixar a fila só para trabalho pendente |
| Valor alto de mensagens em voo por consumidor, memória do consumidor cresce, reentrega em massa após queda | Reduzir o limite de mensagens não confirmadas; aplicar controle de fluxo |
| Retenção infinita em tudo "por garantia" e o custo de disco dispara | Retenção por fluxo, baseada no requisito de reprocessamento; arquivo frio para o resto |
| Uma única fila com um núcleo saturado em alta vazão | Dividir a fila em várias, ou usar log particionado |

## Exemplo agnóstico

Um sistema de pedidos tem dois fluxos com contratos diferentes. Pseudocódigo neutro:

```
# 1) Registro de fatos: log particionado, chave = id_do_pedido
log "pedidos.eventos":
    particoes   = 12
    chave       = id_do_pedido           # ordem por pedido dentro da partição
    retencao    = 14 dias                # >= pior parada de consumidor + janela de reprocessamento

# cada sistema lê no seu ritmo, com a própria posição
consumidor_faturamento : grupo = "faturamento", posicao por particao
consumidor_busca       : grupo = "busca",       posicao por particao
consumidor_analitico   : grupo = "analitico",   posicao por particao

# 2) Tarefas pendentes: fila de trabalho, uma por tipo de tarefa
fila "emitir_nota_fiscal":
    confirmacao        = por mensagem
    em_voo_por_worker  = 5               # limite de não confirmadas
    tentativas_maximas = 6
    destino_falha      = fila "emitir_nota_fiscal.descarte"
    vida_maxima        = 2 dias

# 3) Ponte: o consumidor de faturamento lê o log e cria tarefas
funcao tratar(registro):
    se registro.tipo == "pedido_pago":
        fila.publicar("emitir_nota_fiscal",
                      id_tarefa = hash(registro.id_do_pedido, "nota"),   # idempotência
                      corpo     = {pedido: registro.id_do_pedido})
    # só depois de publicar com sucesso:
    gravar_posicao(registro.particao, registro.offset + 1)

# 4) Estado final por chave: tópico compactado para clientes
log "clientes.estado":
    chave        = id_do_cliente
    compactacao  = ligada
    valor        = registro completo do cliente (nunca mudança parcial)
    remocao      = registro com valor nulo (lápide), mantido por >= prazo de recuperação
```

Leitura do exemplo: histórico e vários leitores ficam no log. Execução com confirmação, nova tentativa e descarte ficam na fila. A ponte entre os dois é idempotente porque o processamento pode se repetir após uma falha entre publicar a tarefa e gravar a posição. O estado de cliente usa compactação porque só importa o último valor, e um novo consumidor reconstrói a tabela lendo desde o início.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 11 ("Stream Processing", seção sobre corretores de mensagens baseados em log e comparação com mensageria tradicional) — https://stevesuave.github.io/ddia-wiki-quartz/log-based-message-brokers — embasa: confirmação por posição × por mensagem, leitura não destrutiva, ordem por partição, limite de consumidores por partições, bloqueio de cabeça de fila, disco como buffer para consumidor lento (resumo por capítulo; o texto do livro não foi aberto, e as regras sobre isso foram confirmadas pelo artigo, pelo blog e pelos documentos oficiais abaixo)
- Martin Kleppmann, *Designing Data-Intensive Applications*, página oficial — https://dataintensive.net/ — embasa: identificação e escopo do livro (a página não traz o texto do capítulo)
- (não aberto: citado por conhecimento consolidado) Gwen Shapira, Todd Palino, Rajini Sivaram, Krit Petty, *Kafka: The Definitive Guide*, cap. 1 — embasa: modelo de mensagens, tópicos, partições e retenção. Confirmado pelas fontes abertas acima e abaixo
- (não aberto: citado por conhecimento consolidado) Ben Stopford, *Designing Event-Driven Systems* — embasa: uso do log como espinha dorsal de eventos. Confirmado pelo blog de Confluent abaixo

**Artigos/papers**

- Jay Kreps, Neha Narkhede, Jun Rao, *Kafka: a Distributed Messaging System for Log Processing* (2011) — https://www.microsoft.com/en-us/research/wp-content/uploads/2017/09/Kafka.pdf — embasa: confirmação individual de sistemas clássicos, desempenho que degrada com acúmulo, modelo de leitura por demanda, intermediário sem estado de consumo, retenção por tempo como acordo de nível de serviço, rebobinagem como violação consciente do contrato de fila

**Blogs**

- Confluent, "It's Okay To Store Data In Apache Kafka" — https://www.confluent.io/blog/okay-store-data-apache-kafka/ — embasa: retenção infinita e compactação por chave, consumidor novo reconstruindo estado, comparação com filas tradicionais, limites do log como armazenamento (não substitui banco de consultas)
- Tyler Treat, "Dissecting Message Queues" (Brave New Geek) — https://bravenewgeek.com/dissecting-message-queues/ — embasa: contraste entre fila que remove após consumo e log que retém e permite reprocessamento; persistência e ordem como propriedades que variam por produto (o autor avisa que os números de benchmark não devem ser usados como referência)
- SoftwareMill, "Kafka queues now and in the future" — https://softwaremill.com/kafka-queues-now-and-in-the-future/ — embasa: limites do log para semântica de fila (paralelismo limitado por partições, confirmação cumulativa, sem reentrega ou rejeição seletiva, bloqueio de cabeça de fila) e a direção de consumo cooperativo com estado por mensagem

**Sites/guias de referência**

- Apache Kafka, documentação, seção Design — https://kafka.apache.org/44/design/design/ — embasa: posição do consumidor como um único inteiro, rebobinagem, retenção longa sem penalidade de desempenho, garantias e limites da compactação por chave, lápides e prazo de retenção delas, cleaner em segundo plano, segmento ativo não compactado, cota por cliente
- RabbitMQ, documentação, Streams — https://www.rabbitmq.com/docs/streams — embasa: contraste fila que remove após o consumo × log append-only de leitura não destrutiva, retenção por idade e por tamanho, leitura a partir de offset, instante ou intervalo relativo, casos de uso (fan-out grande, replay, alta vazão, grandes backlogs), recursos de fila que o log não tem (prioridade, dead letter, TTL de fila)
- RabbitMQ, documentação, Queues — https://www.rabbitmq.com/docs/queues — embasa: estados de mensagem em fila (pronta, entregue e não confirmada), confirmação manual × automática, reentrega com marca, limite de entregas pendentes (prefetch), consumidor lento e filas longas, limites de tamanho e TTL
