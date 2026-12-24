---
assunto: mensageria-e-processamento-assincrono
topico: publicacao-confiavel-e-durabilidade-de-mensagens
resumo: "Como o produtor sabe que uma mensagem foi aceita de forma durável, que configurações trocam latência por risco de perda, como a retentativa gera duplicatas e reordenação, e o que fazer quando o intermediário está indisponível."
quando_ler: "ao projetar ou revisar o caminho produtor → intermediário, ao escolher nível de confirmação, replicação e persistência, ou ao decidir o comportamento da aplicação quando a publicação falha."
relacionados: [mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/16-operacao-e-dimensionamento-de-sistemas-de-filas, sistemas-distribuidos-e-consistencia, resiliencia-e-tolerancia-a-falhas]
---
# Publicação confiável e durabilidade de mensagens

## Conceitos

**Publicar é um protocolo de duas pontas, não uma chamada de função.** O produtor escreve bytes numa conexão; isso não prova que o intermediário (broker) recebeu, e receber não prova que a mensagem sobreviverá a uma falha. Três perguntas distintas, com respostas distintas:

1. O intermediário recebeu? (confirmação de publicação.)
2. O intermediário assumiu responsabilidade durável? (persistência em disco e replicação antes de confirmar.)
3. A mensagem continuará existindo depois de falhas do intermediário, inclusive troca de líder? (política de replicação, eleição e sincronização em disco.)

**Confirmação de publicação (publisher confirm).** O intermediário devolve ao produtor um reconhecimento por mensagem (ou por lote) dizendo "assumi responsabilidade". A confirmação cobre só o trecho produtor → intermediário. Não diz nada sobre entrega ou processamento pelo consumidor. Sem confirmação, publicar é no máximo uma vez: o produtor não sabe se perdeu.

**Estados possíveis de uma publicação do ponto de vista do produtor:** confirmada, recusada explicitamente (nack/erro), ou **indeterminada** (timeout, conexão caiu). O estado indeterminado é o centro do problema: a mensagem pode ter sido gravada e a confirmação se perdido. Não há como distinguir "não chegou" de "chegou e a resposta se perdeu" sem um identificador estável da publicação.

**Retentativa e duplicata.** Para não perder, o produtor reenvia mensagens indeterminadas. Se a primeira cópia tinha sido gravada, surge duplicata. Logo, produtor confiável + consumidor sem dedupe = duplicatas na aplicação. Publicação confiável entrega **pelo menos uma vez**; exatamente uma vez só existe como efeito combinado de dedupe (ver [04-semanticas-de-entrega-e-confirmacao](./04-semanticas-de-entrega-e-confirmacao.md) e [06-consumidores-idempotentes-e-deduplicacao](./06-consumidores-idempotentes-e-deduplicacao.md)).

**Produtor idempotente.** O intermediário atribui uma identidade ao produtor e o produtor numera cada mensagem por destino (sequência). O intermediário descarta reenvios com sequência já gravada e rejeita lacunas. Efeito: retentativas **do próprio cliente de publicação, dentro da mesma sessão de produtor**, não duplicam nem reordenam. Limites:

- Escopo é a sessão do produtor. Reiniciar o processo e reenviar do zero gera nova identidade e novas duplicatas, a menos que exista identidade transacional persistente.
- Reenvio feito pela **aplicação** (recriando a mensagem) recebe nova sequência e escapa da dedupe.
- Cobre o par produtor → destino; não cobre a aplicação que publica a mesma mensagem lógica duas vezes.

**Durabilidade em três camadas.**

| Camada | Pergunta | Mecanismo |
|---|---|---|
| Disco local | Sobrevive a reinício do processo/nó? | Gravação em armazenamento persistente; mensagem marcada como persistente; fila/destino durável |
| Sincronização em disco | Sobrevive a queda de energia/falha do SO? | Sincronização forçada (fsync) antes de confirmar, ou periódica (janela de risco) |
| Replicação | Sobrevive à perda de um nó? | Cópias em outros nós, confirmadas antes de responder ao produtor |

Gravar em "cache de página do SO" não é durável contra falha do SO ou do nó. Muitos sistemas **não** sincronizam a cada escrita porque custa duas a três ordens de grandeza de vazão; contam com replicação para durabilidade. Isso é válido para falhas independentes e deixa de valer para falhas correlacionadas (energia do mesmo rack, mesmo bug de SO, mesmo lote de disco).

**Nível de confirmação (acks).** Define quando o intermediário responde ao produtor:

- **Nenhum:** responde sem esperar. Máxima vazão, perda silenciosa possível.
- **Líder:** responde após o líder gravar localmente. Perde se o líder cair antes de replicar.
- **Conjunto sincronizado completo:** responde após todas as réplicas hoje consideradas sincronizadas terem a mensagem. Se esse conjunto encolheu para uma réplica, "completo" significa "só o líder".
- **Quórum/maioria:** responde após maioria dos membros declarados terem a mensagem; tolera minoria indisponível.

**Mínimo de réplicas sincronizadas.** Piso configurável: se o conjunto sincronizado tem menos réplicas que o piso, o intermediário **recusa** a escrita em vez de aceitá-la com menos redundância. Converte perda silenciosa em indisponibilidade visível. Só tem efeito com nível de confirmação "completo".

**Eleição de líder e perda.** Quando o líder cai, outro nó assume. Se o novo líder não possui mensagens que já foram confirmadas ao produtor, elas desaparecem (truncamento da cauda do antigo líder ao voltar). Causas: (a) confirmação dada com réplicas insuficientes; (b) eleição "suja", que promove réplica fora do conjunto sincronizado para recuperar disponibilidade; (c) mensagens só em memória/cache de SO em maioria que cai junta; (d) bugs de implementação. Quóruns e consenso como teoria: ver [../sistemas-distribuidos-e-consistencia/](../sistemas-distribuidos-e-consistencia/).

**Intermediário indisponível.** Opções da aplicação: bloquear (aplica contrapressão ao chamador), armazenar localmente (buffer em memória ou disco para reenviar depois), ou descartar (aceitar perda). Cada uma troca latência, memória, risco de perda e complexidade; ver Decisões.

**Publicação em lote.** O cliente acumula mensagens e envia juntas, por tamanho ou por tempo de espera. Aumenta vazão e reduz custo de rede, mas: soma latência de espera, amplia o volume em risco numa perda de buffer em memória, e faz uma falha de lote exigir tratar cada mensagem do lote (parte pode ter sido gravada).

**Fora do escopo.** Atomicidade entre gravar no banco e publicar (escrita dupla, outbox): ver [../sistemas-distribuidos-e-consistencia/](../sistemas-distribuidos-e-consistencia/). Captura de mudanças do banco (CDC): ver [../banco-de-dados/INDICE.md](../banco-de-dados/INDICE.md). Algoritmos de backoff e jitter: ver [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/).

## Regras

1. **DEVE** exigir confirmação do intermediário para toda mensagem cuja perda tenha custo, e tratar a ausência de confirmação como "indeterminado", nunca como sucesso. Porque: sem confirmação a publicação é no máximo uma vez e a perda é silenciosa.
2. **DEVE** tratar confirmação como garantia só do trecho produtor → intermediário. Porque: ela não afirma entrega nem processamento pelo consumidor.
3. **DEVE** reenviar mensagens não confirmadas após falha de conexão, canal ou timeout, e assumir que isso gera duplicatas. Porque: a confirmação pode ter se perdido depois da gravação.
4. **DEVE** projetar o consumidor para tolerar duplicatas (dedupe ou operação idempotente), mesmo com produtor idempotente. Porque: o produtor idempotente só cobre a sessão do cliente; reinícios e republicações da aplicação escapam. Ver [06-consumidores-idempotentes-e-deduplicacao](./06-consumidores-idempotentes-e-deduplicacao.md).
5. **DEVE** dar a cada mensagem lógica um identificador estável, gerado uma vez, reutilizado em todo reenvio. Porque: é a única base de dedupe que sobrevive a reinício do produtor.
6. **DEVE** habilitar o modo idempotente do produtor, quando o intermediário o oferecer, e deixar a retentativa a cargo do cliente de publicação, não de laço manual na aplicação. Porque: reenvio manual recebe nova sequência e a dedupe do intermediário não o reconhece.
7. **DEVE** combinar, para dados importantes: mensagem persistente, destino durável, replicação com fator de pelo menos 3 e confirmação que exija maioria ou conjunto sincronizado, com piso de réplicas sincronizadas de pelo menos 2 (maioria do fator). Porque: cada elemento isolado deixa uma janela de perda.
8. **DEVE** definir um limite de tempo total para a publicação (da primeira tentativa até desistir) e tratar o estouro como falha explícita para a aplicação. Com armazenamento durável local, esse limite vale para cada tentativa, e a pendência gravada tem prazo de vida próprio (horas ou dias), compatível com o tamanho do armazenamento. Porque: retentativa sem teto esconde indisponibilidade e acumula memória; um prazo único e curto descarta o que foi gravado para sobreviver à indisponibilidade.
9. **DEVE** desabilitar eleição de líder fora do conjunto sincronizado (ou equivalente) para dados que não toleram perda. Porque: promover réplica atrasada descarta mensagens já confirmadas.
10. **DEVE** escolher e documentar, por fluxo, o comportamento quando o intermediário está indisponível (bloquear, armazenar localmente com teto, ou descartar). Porque: o padrão implícito da biblioteca costuma ser bloquear ou perder sem que ninguém tenha decidido.
11. **DEVE** ordenar por destino de ordenação (partição, fila) com no máximo uma tentativa em voo por vez, ou usar produtor idempotente que preserva ordem em retentativa, quando a ordem importa. Porque: com várias requisições em voo, a falha da primeira e o sucesso da segunda invertem a ordem após reenvio.
12. **DEVERIA** tratar o resultado de cada mensagem do lote individualmente (ou usar a granularidade de confirmação que o intermediário dá), nunca "lote inteiro ok" por inferência. Porque: falha parcial é possível e o reenvio do lote inteiro duplica o que já entrou.
13. **DEVERIA** confirmar de forma assíncrona (fluxo contínuo de confirmações) ou por lote com espera, não uma confirmação síncrona por mensagem. Porque: espera por mensagem limita a vazão ao inverso da latência de ida e volta mais gravação.
14. **DEVERIA** usar mensagem devolvida por não ser roteável (retorno de publicação obrigatória) quando o roteamento for dinâmico. Porque: sem isso, mensagem sem destino é confirmada e descartada em silêncio.
15. **DEVERIA** usar sinais de vida (heartbeat) com tempo curto entre produtor e intermediário. Porque: conexões TCP mortas levam minutos para serem detectadas pelo SO e o produtor segue escrevendo para o vazio.
16. **DEVERIA** limitar buffer local (tamanho e tempo) e definir o que acontece ao enchê-lo (bloquear, falhar, descartar o mais antigo). Porque: buffer ilimitado transforma indisponibilidade do intermediário em esgotamento de memória do produtor. Ver [10-back-pressure-e-controle-de-fluxo](./10-back-pressure-e-controle-de-fluxo.md).
17. **DEVERIA** declarar na documentação do fluxo a janela de perda residual (o que acontece com mensagens confirmadas numa queda correlacionada) e testá-la com injeção de falhas. Porque: a promessa nominal do produto raramente descreve o comportamento sob falha correlacionada.
18. **EVITAR** confirmar ao cliente final antes de a publicação ser confirmada pelo intermediário, quando a mensagem representa um efeito que o cliente espera. Porque: a resposta ao usuário passa a prometer algo que pode ser perdido.
19. **EVITAR** reiniciar a retentativa criando uma mensagem nova (novo id, novo timestamp). Porque: destrói a dedupe a jusante.
20. **EVITAR** descartar mensagem por erro de publicação sem registrar métrica e log estruturado com o id da mensagem. Porque: perda silenciosa é indetectável e vira divergência de dados dias depois.
21. **EVITAR** transações do intermediário para obter confirmação quando a confirmação de publicação existir. Porque: transações de canal custam ordens de grandeza de vazão.
22. **EVITAR** depender da ordem de chegada das confirmações. Porque: dependendo de persistência e destino, confirmações chegam fora de ordem.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Perda de uma mensagem é inaceitável | Persistente + replicada + confirmação por maioria/sincronizados + piso de réplicas + sem eleição suja + retentativa com id estável | Nível de confirmação mais barato conforme a tolerância |
| Perda ocasional é aceitável (métricas, telemetria) | Confirmação mínima ou nenhuma, sem retentativa, lote grande | Subir um nível de confirmação |
| Latência de publicação é crítica (milissegundos) e a perda tem custo | Manter confirmação por maioria/sincronizados e reduzir a latência por outros meios: réplicas em rede de baixa latência, lote curto, confirmação assíncrona | Confirmação só do líder apenas se a perda das últimas mensagens em troca de líder estiver aceita e documentada |
| Disponibilidade de escrita pesa mais que perda | Eleição fora do conjunto sincronizado e piso baixo, com alarme e reconciliação posterior | Priorizar durabilidade: recusar escrita sem réplicas |
| Intermediário indisponível e o chamador pode esperar | Bloquear com teto de tempo e devolver erro/pedido de nova tentativa ao chamador | Armazenar localmente |
| Intermediário indisponível e o chamador não pode esperar, mensagem importante | Gravar em armazenamento durável local ao produtor (com escrita atômica junto ao dado de negócio quando existir, ver outbox em [../sistemas-distribuidos-e-consistencia/](../sistemas-distribuidos-e-consistencia/)) e reenviar depois | Buffer em memória com teto, aceitando perda em queda do processo |
| Indisponibilidade e dado descartável | Descartar com métrica e contagem | Buffer pequeno |
| Ordem por destino importa | Produtor idempotente, ou uma tentativa em voo por destino | Aceitar reordenação e ordenar no consumidor por sequência da mensagem |
| Throughput alto | Lote por tamanho e tempo curto, confirmações assíncronas, compressão | Envio individual |
| Produtor pode reiniciar com mensagens pendentes | Persistir pendentes antes de publicar e reenviar na partida, com id estável | Aceitar perda do que estava em memória |
| Falha correlacionada de energia/SO é cenário realista | Sincronização forçada em disco antes da confirmação (custo alto de vazão) ou replicação entre domínios de falha independentes | Aceitar janela da sincronização periódica |

> Nota (posição minoritária): parte da literatura e da prática trata replicação em memória de maioria como suficiente e dispensa sincronização em disco por mensagem; outra parte (análises independentes de sistemas de mensageria) mostra que, sob queda correlacionada de energia ou falha do SO, mensagens confirmadas somem. Adotada aqui: replicação é a defesa principal contra falhas independentes; sincronização em disco e domínios de falha separados são exigidos quando falha correlacionada é cenário aceito no projeto.

> Nota (posição minoritária): há quem defenda confirmar por transação do intermediário quando o par produtor-confirmação não está disponível; a posição dominante é usar confirmação de publicação, que é mais barata.

> Nota (posição minoritária): relatos de análise independente mostram que, em algumas versões e modos de cluster, mesmo com confirmação e replicação, partições de rede causaram perda de mensagens confirmadas. Adotada aqui: confirmação não é prova de durabilidade; teste a topologia real sob partição e falha de nó.

## Checklist

**Ao planejar**

- [ ] Classifiquei cada fluxo: perda inaceitável, tolerável ou descartável.
- [ ] Defini nível de confirmação, fator de replicação e piso de réplicas por fluxo.
- [ ] Definido se a publicação precisa ser durável antes de responder ao chamador.
- [ ] Decidi bloquear, armazenar localmente ou descartar quando o intermediário cair, com teto.
- [ ] Cada mensagem lógica tem id estável criado antes da primeira tentativa.
- [ ] Defini o teto de tempo total da publicação e o tratamento do estouro.
- [ ] Defini quais mensagens exigem ordem e por qual chave.
- [ ] Defini política de lote (tamanho, tempo, tratamento de falha parcial).
- [ ] Decidi como tratar pendentes quando o processo produtor reinicia.
- [ ] Documentei a janela de perda residual aceita.

**Ao revisar**

- [ ] A confirmação é aguardada e o estado "indeterminado" dispara reenvio, não sucesso.
- [ ] Reenvio reutiliza o mesmo id; nenhum laço manual cria mensagem nova.
- [ ] Modo idempotente do produtor habilitado e retentativa feita pelo cliente de publicação.
- [ ] Confirmações não são assumidas em ordem; correlação por identificador de publicação.
- [ ] Consumidores toleram duplicatas.
- [ ] Eleição fora do conjunto sincronizado está desabilitada onde a perda é inaceitável.
- [ ] Piso de réplicas sincronizadas está configurado e erro de réplicas insuficientes tem tratamento.
- [ ] Buffers têm teto e política de transbordo; há métricas de tamanho, idade da mais antiga e descartes.
- [ ] Mensagens não roteáveis são detectadas (devolução ou métrica).
- [ ] Existe teste de injeção de falha: queda do líder, partição de rede, reinício do produtor, queda do intermediário no meio do lote.
- [ ] Falha na publicação gera métrica e log com id da mensagem.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Publicação "dispara e esquece" para dados de negócio | Exigir confirmação e tratar indeterminado |
| Confirmação síncrona por mensagem, vazão baixa | Confirmações assíncronas ou por lote |
| Contagem de mensagens no intermediário menor que a de eventos de negócio, sem alarme | Métrica de publicados × confirmados × descartados e reconciliação |
| Laço manual de reenvio criando nova mensagem a cada tentativa | Id estável e retentativa pelo cliente com modo idempotente |
| Duplicatas após reinício do produtor | Id estável persistido; dedupe no consumidor |
| Mensagens fora de ordem após falha de rede | Uma tentativa em voo por destino ou produtor idempotente |
| Nível de confirmação "líder" com réplicas assíncronas para dados críticos | Confirmação por conjunto sincronizado/maioria e piso de réplicas |
| Piso de réplicas igual a 1 ou ausente com confirmação "completa" | Piso de maioria; recusar escrita |
| Eleição suja ligada por padrão "para ter disponibilidade" | Desligar; decidir conscientemente por fluxo |
| Buffer local em memória sem teto durante queda do intermediário | Teto, política de transbordo, bloqueio ou persistência local |
| Resposta ao usuário enviada antes da confirmação da publicação | Esperar a confirmação ou persistir localmente com garantia |
| Perda de mensagens após troca de líder, produtor sem erro | Revisar nível de confirmação, piso e eleição; testar failover |
| Mensagens confirmadas desaparecem após queda de energia | Sincronização forçada em disco ou replicação entre domínios independentes |
| Lote inteiro reenviado depois de falha parcial | Rastrear resultado por mensagem; reenviar só as não confirmadas |
| Tentativas sem teto, aplicação "travada" quando o intermediário cai | Teto total de publicação e erro explícito |
| Confirmação confundida com "o consumidor recebeu" | Separar confirmação de publicação de confirmação de processamento |
| Fallback para "descartar" nunca testado | Teste de indisponibilidade com métrica de descartes |

## Exemplo agnóstico

Produtor com id estável, teto de tempo por tentativa e buffer persistente local, para mensagens importantes com ordem por chave. Cada chave tem um envio por vez; o lote e o paralelismo vêm de chaves diferentes.

```text
estrutura Pendente { id, destino, chave_ordem, seq_local, corpo, criada_em, estado }
#   estado: PENDENTE | FALHA

# produtor configurado:
#   idempotente = verdadeiro            # cobre as retentativas internas do cliente
#   confirmacao = maioria_ou_sincronizados
#   teto_tentativa = 30 s               # por envio, com as retentativas internas
#   vida_maxima_pendencia = 3 dias      # quanto uma indisponibilidade pode durar sem perda
#   lote: max 500 mensagens ou 20 ms
#   buffer_local: em disco, dimensionado para vida_maxima_pendencia

função publicar(msg):
    p = Pendente(id = novo_id(), ...msg, criada_em = agora(), estado = PENDENTE)
    armazenamento_local.gravar(p)            # durável, atribui seq_local crescente;
                                             # buffer cheio: erro explícito ao chamador
    acionar(despachar, p.destino, p.chave_ordem)
    retornar p.id                            # chamador sabe que está registrada

# no máximo uma execução por (destino, chave_ordem); acionar de novo durante a execução a faz reler o buffer
função despachar(destino, chave):
    enquanto existe p = armazenamento_local.primeira(destino, chave, ordem = seq_local):
        se p.estado == FALHA: retornar       # chave retida: as posteriores esperam a decisão
        resultado = cliente.enviar(p.destino, p.chave_ordem, p.id, p.corpo, prazo = teto_tentativa)
        se resultado.ok:
            armazenamento_local.remover(p.id)          # só então a próxima da chave sai
            métrica.confirmadas++
        senão se resultado.erro é permanente (tamanho, autorização, destino inexistente)
              ou agora() - p.criada_em > vida_maxima_pendencia:
            armazenamento_local.marcar(p.id, FALHA); alertar(p); retornar
        senão:                               # conexão, réplicas insuficientes, líder trocando, timeout
            esperar(backoff_com_jitter)      # repete a mesma mensagem com o mesmo id

# decisão registrada sobre a chave retida
liberar(p, REENVIAR): estado = PENDENTE, criada_em = agora(); acionar(despachar, ...)
liberar(p, PULAR):    remover(p.id); acionar(despachar, ...)   # o consumidor verá a falta de p

# na partida do processo:
para (destino, chave) em armazenamento_local.chaves_com_pendencia():
    acionar(despachar, destino, chave)       # mesmo id; só o consumidor deduplica este reenvio

# consumidor:
em transacao:
    se inserir_marca_unica(CONSUMIDOR, msg.id): processar(msg)   # violação = duplicata, nada a fazer
confirmar(msg)
```

Pontos a observar: (1) o id nasce antes da primeira tentativa e sobrevive a reinício; (2) a gravação local antecede o envio, então queda do processo não perde nada confirmado ao chamador; (3) o estado "indeterminado" (timeout) cai no ramo transitório e reenvia antes de qualquer posterior da mesma chave; (4) falha definitiva é explícita e retém a chave até uma decisão, para não abrir lacuna em silêncio; (5) todo reenvio feito por este laço, inclusive após reinício, tem nova sequência para o intermediário, então só o consumidor o deduplica. O algoritmo de espera está em [retentativas, backoff e jitter](../resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md). A atomicidade entre o dado de negócio e a gravação local é o problema do outbox, tratado fora deste tópico.

Configuração conceitual do destino para dados críticos:

```text
fator_replicacao             = 3
piso_replicas_sincronizadas  = 2
eleicao_fora_do_sincronizado = desabilitada
persistencia                 = obrigatória (mensagem persistente, destino durável)
sincronizacao_em_disco       = por intervalo curto, ou por mensagem se falha correlacionada for cenário aceito
```

## Referências

**Livros**

- Gwen Shapira, Todd Palino, Rajini Sivaram, Krit Petty, *Kafka: The Definitive Guide*, 2ª ed., cap. 3 (produtores) e cap. 7 (entrega confiável de dados) — (não aberto: citado por conhecimento consolidado; as páginas da editora e do Google Books responderam 403 ou bloquearam o acesso automatizado) — embasa: níveis de confirmação, piso de réplicas sincronizadas, eleição suja, tratamento de erros retentáveis; confirmado pelas fontes abertas abaixo.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 e 11 — (não aberto: citado por conhecimento consolidado) — embasa: indeterminação de timeout e confirmações perdidas; confirmado pelas fontes abertas abaixo.

**Artigos/papers**

- Jepsen, "Lost Write" (glossário de fenômenos de consistência) — https://jepsen.io/consistency/phenomena/lost-write — embasa: definição de escrita perdida mesmo após confirmação e relação com eleição de líder insegura.
- Jepsen, "NATS 2.12.1" (relatório de análise) — https://jepsen.io/analyses/nats-2.12.1 — embasa: sincronização periódica em disco com confirmação imediata, perda em falha correlacionada de energia/SO, replicação isolada insuficiente.

**Blogs**

- Kyle Kingsbury (aphyr), "Jepsen: Kafka" — https://aphyr.com/posts/293-jepsen-kafka — embasa: conjunto sincronizado encolhendo para uma réplica, confirmação com dado só no líder, perda de ~53% das escritas confirmadas na partição, recomendação de bloquear em vez de aceitar.
- Kyle Kingsbury (aphyr), "Jepsen: RabbitMQ" — https://aphyr.com/posts/315-jepsen-rabbitmq — embasa: perda de mensagens confirmadas sob partição, duplicatas inevitáveis, necessidade de consumidor idempotente, teste sob falha.

**Sites/guias de referência**

- RabbitMQ, "Consumer Acknowledgements and Publisher Confirms" — https://www.rabbitmq.com/docs/confirms — embasa: semântica de confirmação, nack, confirmação após gravação em disco ou quórum, ordem não garantida, lote e confirmação assíncrona, custo de transações.
- RabbitMQ, "Reliability Guide" — https://www.rabbitmq.com/docs/reliability — embasa: falhas de conexão e retransmissão, duplicatas por confirmação perdida, mensagem persistente em destino durável, retorno de mensagem obrigatória, heartbeats.
- RabbitMQ, "Quorum Queues" — https://www.rabbitmq.com/docs/quorum-queues — embasa: confirmação só após replicação em maioria, tolerância a falhas por tamanho do grupo, indisponibilidade sem maioria.
- Apache Kafka, "Design" (via https://kafka.apache.org/41/design/design/) — https://kafka.apache.org/41/design/design/ — embasa: lote no produtor, produtor idempotente, níveis de confirmação, conjunto sincronizado, piso de réplicas, eleição suja, escrita em cache do SO sem sincronização por mensagem.
- Confluent, "Kafka Replication and Committed Messages" — https://docs.confluent.io/kafka/design/replication.html — embasa: mensagem confirmada só com todo o conjunto sincronizado, tolerância de f falhas com f+1 réplicas, eleição suja e perda.
- Confluent, "Optimize Confluent Cloud Clients for Durability" — https://docs.confluent.io/cloud/current/client-apps/optimizing/durability.html — embasa: combinação de confirmação completa, fator 3, piso 2, produtor idempotente, teto de entrega, retentativa manual escapa da dedupe.
- Confluent, "Message Delivery Semantics" — https://docs.confluent.io/kafka/design/delivery-semantics.html — embasa: produtor idempotente (identidade e sequência), pelo menos uma vez como padrão.
