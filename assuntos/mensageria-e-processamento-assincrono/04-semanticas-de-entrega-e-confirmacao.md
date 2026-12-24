---
assunto: mensageria-e-processamento-assincrono
topico: semanticas-de-entrega-e-confirmacao
resumo: "Como o transporte entrega, confirma e reentrega mensagens: no máximo uma vez, pelo menos uma vez, momento da confirmação, prazo de invisibilidade, reentrega após falha e o que as ofertas de exatamente uma vez realmente garantem."
quando_ler: "ao escolher onde confirmar uma mensagem no consumidor, ao dimensionar o prazo de invisibilidade, ao configurar confirmação de posição em log ou ao avaliar uma oferta de processamento exatamente uma vez"
relacionados: [mensageria-e-processamento-assincrono/01-fundamentos-de-comunicacao-assincrona, mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, mensageria-e-processamento-assincrono/05-publicacao-confiavel-e-durabilidade-de-mensagens, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, sistemas-distribuidos-e-consistencia]
---
# Semânticas de entrega, confirmação e reentrega

Este tópico trata do contrato entre o transporte (broker) e o consumidor: quando o transporte considera a mensagem entregue, o que acontece se o consumidor falhar e o que o consumidor deve fazer para não perder nem duplicar efeito. A impossibilidade teórica do exatamente uma vez está em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). O conceito de idempotência e a implementação da deduplicação estão em [06-consumidores-idempotentes-e-deduplicacao](./06-consumidores-idempotentes-e-deduplicacao.md). A publicação confiável do lado do produtor está em [05-publicacao-confiavel-e-durabilidade-de-mensagens](./05-publicacao-confiavel-e-durabilidade-de-mensagens.md).

## Conceitos

**Entrega é um evento de protocolo, não de negócio.** O transporte só sabe que entregou uma mensagem quando recebe uma confirmação. Ele não sabe se o consumidor executou o efeito. A confirmação (ack) é a única informação que o transporte tem para decidir entre apagar a mensagem ou entregá-la de novo. Toda semântica de entrega deriva de uma pergunta: a confirmação acontece antes ou depois do efeito?

**As três semânticas vistas pelo transporte.**

| Semântica | Mecanismo | Falha entre confirmação e efeito | Custo |
|---|---|---|---|
| No máximo uma vez | Confirma (ou avança a posição) antes de processar; produtor não reenvia em timeout | Mensagem perdida, nunca duplicada | Perda silenciosa |
| Pelo menos uma vez | Processa e só então confirma; transporte reentrega se não houver confirmação | Efeito repetido (duplicata) | Consumidor precisa tolerar repetição |
| Efetivamente uma vez | Pelo menos uma vez somado a um efeito que não se repete (idempotência, deduplicação ou gravação atômica de efeito e posição) | Duplicata entregue, efeito aplicado uma vez | Estado de deduplicação ou transação |

**Confirmação positiva e negativa.** Confirmação positiva diz "terminei, pode apagar". Confirmação negativa diz "não consegui". A negativa tem dois destinos possíveis: devolver a mensagem à fila para nova tentativa (requeue) ou descartá-la/enviá-la a uma fila de mensagens mortas. Requeue imediato sem espera cria laço de reentrega que consome recursos e bloqueia a fila; veja [08-retentativas-no-consumidor-e-mensagens-venenosas](./08-retentativas-no-consumidor-e-mensagens-venenosas.md) e [09-dead-letter-queue-e-reprocessamento](./09-dead-letter-queue-e-reprocessamento.md).

**Confirmação automática × manual.** Na automática, o transporte considera a mensagem entregue assim que a envia pela rede (ou a recebe o cliente): é no máximo uma vez, porque uma queda do consumidor durante o processamento perde a mensagem. Na manual, o consumidor confirma explicitamente depois de decidir que o trabalho terminou: é pelo menos uma vez. Algumas bibliotecas oferecem "confirmação automática após retorno bem-sucedido do tratador": isso é manual com o momento fixado em "depois do efeito", e não deve ser confundido com a automática no momento do envio.

**Mensagem em andamento (in flight).** Mensagem entregue ao consumidor e ainda não confirmada. O transporte a mantém reservada para aquele consumidor e a conta contra limites de pré-busca (prefetch) ou de mensagens em voo.

**Prazo de invisibilidade (visibility timeout / lease).** Em fila com recebimento por consulta, a mensagem entregue permanece armazenada, mas fica invisível aos demais consumidores por um prazo. Se não for apagada antes do fim do prazo, volta a ficar visível e outro consumidor (ou o mesmo) a recebe. É um aluguel (lease) sobre a mensagem, não um bloqueio. O prazo conta a partir do recebimento, não do início do efeito. Variante: em vez de prazo, o transporte detecta a queda da conexão ou da sessão do consumidor e reenfileira tudo o que estava sem confirmação.

**Posição confirmada em log (offset commit).** Em log particionado, não há confirmação por mensagem: o consumidor confirma uma posição (o índice da próxima mensagem a ler) por partição. Tudo antes da posição é considerado processado. A posição é um inteiro, barato de guardar e de recuar. Confirmar a posição antes do efeito dá no máximo uma vez; depois do efeito, pelo menos uma vez. Ao reiniciar ou ao mudar o dono da partição, o novo consumidor começa na última posição confirmada, e tudo entre a última posição confirmada e o ponto onde o antigo dono parou é reprocessado. Não há confirmação individual: uma mensagem lenta ou venenosa segura a confirmação de tudo que vem depois dela na partição.

**Três lugares de falha, três duplicatas diferentes.**

1. Consumidor cai depois do efeito e antes da confirmação: reentrega com efeito já aplicado.
2. Confirmação enviada, mas perdida na rede: o transporte não a viu e reentrega.
3. Processamento mais lento que o prazo de invisibilidade: o transporte reentrega a outro consumidor enquanto o primeiro ainda trabalha, e os dois podem confirmar. Nesse caso não houve falha alguma, só lentidão.

O terceiro caso é o mais perigoso porque produz execuções concorrentes da mesma mensagem.

**Reequilíbrio de grupo (rebalance).** Quando a partição muda de dono (consumidor entra, sai, cai ou perde a sessão por demora), o antigo dono pode continuar processando por algum tempo sem saber que perdeu a partição. O novo dono começa da última posição confirmada. Resultado: reprocessamento do trecho não confirmado e possível execução simultânea durante a janela de transição. Ordem e propriedade da partição: [07-particionamento-ordem-e-grupos-de-consumidores](./07-particionamento-ordem-e-grupos-de-consumidores.md).

**Reentrega e ordem.** Balanceamento de carga entre consumidores combinado com reentrega reordena mensagens, mesmo quando o transporte tenta preservar a ordem de envio. Quem exige ordem precisa de partição/grupo de ordenação com um único consumidor ativo por vez.

**Exatamente uma vez: o que as ofertas garantem.** Ofertas de mercado cobrem trechos específicos:

- **Produtor idempotente:** o transporte atribui identidade ao produtor e número de sequência a cada envio e descarta reenvios duplicados. Garante ausência de duplicata na gravação por partição, não no consumo.
- **Transação de leitura-processamento-gravação:** a gravação das saídas e a confirmação da posição de entrada acontecem na mesma transação, no mesmo sistema de log. Consumidores a jusante leem só dados confirmados. Se abortar, a posição volta.
- **Limite da garantia:** vale somente quando entrada, estado e saída estão todos dentro do mesmo sistema transacional. Efeito externo (chamada a serviço remoto, escrita em banco fora do log, e-mail, pagamento) não participa da transação e pode se repetir. Operação não determinística (consulta a relógio, serviço externo) garante apenas que a saída pertence ao conjunto das saídas legais. Para sair do log com a garantia, o destino precisa cooperar: gravar a posição junto com o efeito ou ser idempotente.

Em resumo: exatamente uma vez é uma propriedade ponta a ponta que o transporte permite alcançar em um trecho fechado, nunca uma propriedade automática do canal. Fora do trecho, valem pelo menos uma vez e idempotência.

## Regras

1. **DEVE** adotar pelo menos uma vez com consumidor idempotente como padrão de produção. Porque: é a única combinação que não perde mensagem e cujo custo (tolerar repetição) é local ao consumidor e controlável; a perda do no máximo uma vez é silenciosa e irrecuperável.
2. **DEVE** confirmar a mensagem somente depois que o efeito estiver durável e visível (gravado, ou entregue ao destino com confirmação). Porque: confirmar antes converte qualquer queda em perda de mensagem.
3. **DEVE** tratar toda mensagem como possivelmente duplicada e possivelmente fora de ordem, mesmo com prazo de invisibilidade longo e consumidor único. Porque: o prazo reduz a probabilidade de entrega concorrente, não a elimina; a confirmação pode se perder; o reequilíbrio reentrega.
4. **DEVE** usar confirmação manual (ou "após sucesso do tratador") para qualquer mensagem cujo efeito importe. Porque: a confirmação automática no momento do envio é no máximo uma vez.
5. **DEVE** definir o prazo de invisibilidade maior que o pior caso realista de processamento (percentil alto mais folga), e renovar o prazo periodicamente (batimento) quando a duração for variável. Porque: prazo curto gera duplicata sem falha; prazo longo demais atrasa a recuperação depois de uma queda real.
6. **DEVE** respeitar o teto absoluto do prazo de invisibilidade do transporte e, para tarefas que o excedem, quebrar em etapas ou delegar a orquestração de longa duração. Porque: renovações não estendem além do teto; ver [15-workflows-de-longa-duracao-e-execucao-duravel](./15-workflows-de-longa-duracao-e-execucao-duravel.md).
7. **DEVE** parar de trabalhar numa mensagem quando a renovação do prazo falhar, ou quando a propriedade da partição for revogada, ou ao menos tornar o efeito seguro contra a execução concorrente. Porque: outro consumidor já pode estar executando a mesma mensagem.
8. **DEVE** limitar a quantidade de mensagens em andamento por consumidor (pré-busca/janela) a um valor que o consumidor consiga processar dentro do prazo de invisibilidade. Porque: mensagens pré-buscadas já gastam prazo enquanto aguardam na fila local do consumidor. Ver [10-back-pressure-e-controle-de-fluxo](./10-back-pressure-e-controle-de-fluxo.md).
9. **DEVE** em log particionado desligar a confirmação periódica automática de posição e confirmar a posição manualmente depois do efeito do lote (ou usar o modo de confirmação após o tratador). Porque: confirmação por temporizador pode avançar a posição sobre mensagens ainda não processadas (perda) ou ficar atrás (reprocessamento excessivo) sem relação com o progresso real.
10. **DEVE** confirmar a posição na parada ordenada e ao perder a partição (gancho de revogação), com o que já foi realmente processado. Porque: reduz a janela de reprocessamento no reequilíbrio.
11. **DEVE** distinguir erro transitório de erro permanente ao enviar confirmação negativa, com espera crescente antes de reenfileirar e contagem de entregas com destino a uma fila de mensagens mortas. Porque: requeue imediato de mensagem venenosa cria laço infinito que consome capacidade e bloqueia mensagens seguintes.
12. **DEVERIA** usar o indicador "reentregue" que o transporte fornece como dica de depuração e de métrica, nunca como critério de deduplicação. Porque: o indicador só diz que houve ao menos uma entrega anterior; entrega concorrente, reenvio do produtor e perda de confirmação não são distinguíveis por ele.
13. **DEVERIA** guardar a posição de log no mesmo armazenamento e na mesma transação local do efeito quando o efeito é gravação em um repositório transacional, e iniciar a leitura a partir dessa posição ao reiniciar. Porque: torna efeito e progresso atômicos sem coordenador distribuído, entregando efetivamente uma vez de forma verificável.
14. **DEVERIA** confirmar em lote por posição (confirmar uma posição confirma tudo antes dela) somente depois de todas as mensagens anteriores do lote terem terminado, inclusive as processadas em paralelo. Porque: confirmar a posição N com a mensagem N-1 ainda em andamento perde N-1 numa queda.
15. **DEVERIA** monitorar a contagem de entregas por mensagem, a taxa de reentrega, a idade da mensagem mais antiga em andamento e o atraso do consumidor. Porque: reentrega crescente indica prazo curto, consumidor lento ou mensagem venenosa antes que o sistema degrade.
16. **EVITAR** no máximo uma vez para qualquer dado de negócio. Porque: perda silenciosa não tem alarme nem recuperação; só aceite quando a perda for explicitamente tolerável (ver Decisões).
17. **EVITAR** tratar a oferta de exatamente uma vez do transporte como garantia de efeito externo. Porque: o efeito fora do sistema transacional do transporte não entra na transação e pode se repetir.
18. **EVITAR** processamento longo sem renovação de prazo e sem idempotência. Porque: a mensagem reaparece para outro consumidor e o trabalho é feito duas vezes em paralelo.
19. **EVITAR** deduplicar por janela de tempo menor que o maior intervalo possível entre duas entregas da mesma mensagem (inclui reprocessamento manual e retenção da fila de mortas). Porque: a duplicata tardia passa pela janela e reaplica o efeito. Detalhe em [06-consumidores-idempotentes-e-deduplicacao](./06-consumidores-idempotentes-e-deduplicacao.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A mensagem tem efeito de negócio (pagamento, estoque, cadastro, notificação única) | Pelo menos uma vez, confirmação manual depois do efeito, consumidor idempotente | Se o efeito for descartável, ver a linha de no máximo uma vez |
| A mensagem é amostra de telemetria, métrica de alta frequência ou leitura substituída pela próxima | No máximo uma vez é aceitável: confirmar antes de processar, sem reenvio no produtor | Se a perda de uma amostra distorcer agregações contratuais, usar pelo menos uma vez |
| O efeito é uma gravação em repositório transacional que você controla | Gravar efeito e identificador da mensagem (ou posição) na mesma transação local; confirmar depois | Se o efeito for externo e sem chave de idempotência, desenhar compensação ou passo de verificação |
| Entrada, processamento e saída estão todos no mesmo log transacional | Usar transação de leitura-processamento-gravação e consumidores que leem só dados confirmados | Fora disso, tratar como pelo menos uma vez e tornar o destino idempotente |
| Duração do processamento é previsível e curta | Prazo de invisibilidade igual ao pior caso realista com folga, sem renovação | Duração variável: prazo inicial moderado mais renovação periódica por batimento |
| Duração pode ultrapassar o teto do prazo do transporte | Dividir em etapas curtas encadeadas ou usar workflow durável | Persistir progresso e reentrar com checkpoint |
| Erro é transitório (dependência fora do ar, timeout) | Confirmação negativa com espera crescente e limite de tentativas | Se o limite estourar, enviar à fila de mensagens mortas |
| Erro é permanente (payload inválido, regra violada) | Confirmar (consumir) e registrar/desviar para a fila de mortas, sem requeue | Nunca reenfileirar em laço sem contagem |
| Consumidor processa lotes em log particionado | Confirmar a posição após o efeito do lote inteiro | Processamento paralelo dentro do lote: confirmar só até a maior posição contígua concluída |
| Ordem importa dentro de uma chave | Uma partição/grupo de ordenação por chave com consumidor único ativo; a reentrega bloqueia as seguintes naquela chave | Sem ordem exigida: balanceamento livre entre consumidores |
| A mensagem em voo pode ser reentregue enquanto o primeiro consumidor ainda executa | Efeito protegido por idempotência ou por cerca (fencing token) verificada no destino | Se nenhuma proteção for possível, aumentar o prazo e reduzir pré-busca, aceitando risco residual documentado |

> Nota (posição minoritária): parte da literatura afirma que exatamente uma vez de entrega é impossível em qualquer sistema distribuído e que ofertas de mercado apenas redefinem "entrega"; outra parte, incluindo fornecedores de log, sustenta que é alcançável dentro de um sistema fechado com transações e idempotência. As duas posições concordam no essencial operacional adotado aqui: fora do trecho fechado, usar pelo menos uma vez com efeito idempotente. O debate teórico está em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/).

> Nota (posição minoritária): alguns autores recomendam sempre desligar a pré-busca (janela 1) por simplicidade e justiça. A posição dominante é limitar a janela a um valor medido pela vazão e pela duração do processamento, porque janela 1 amarra a vazão à latência de ida e volta do transporte.

## Checklist

**Ao planejar**

- [ ] Cada tipo de mensagem tem semântica declarada (no máximo uma vez, pelo menos uma vez, efetivamente uma vez) e justificativa por escrito.
- [ ] O ponto de confirmação está definido em relação ao efeito, e o efeito é durável antes dele.
- [ ] O efeito do consumidor é idempotente ou protegido por deduplicação com retenção maior que a maior janela de reentrega.
- [ ] Prazo de invisibilidade dimensionado pelo percentil alto de duração, com renovação e teto conhecido do transporte.
- [ ] Pré-busca e tamanho de lote dimensionados para caber no prazo.
- [ ] Política de confirmação negativa: transitório × permanente, espera, número máximo de entregas, fila de mortas.
- [ ] Comportamento no reequilíbrio e na parada: confirmar o que foi concluído, revogar com segurança.
- [ ] Para exatamente uma vez do transporte: delimitado explicitamente o trecho coberto e quais efeitos ficam de fora.
- [ ] Decidido quando mensagens em andamento duplicadas são aceitáveis e o que acontece se duas execuções concorrerem.

**Ao revisar**

- [ ] Nenhum consumidor usa confirmação automática no envio para mensagem com efeito de negócio.
- [ ] Nenhum caminho de código confirma antes do efeito, inclusive em tratamento de exceção (capturar erro e confirmar mesmo assim é perda).
- [ ] Confirmação de posição não é periódica por temporizador, ou foi demonstrado que o modo é seguro.
- [ ] Confirmação em lote não ultrapassa mensagens ainda em andamento.
- [ ] Há renovação de prazo e tratamento do caso em que a renovação falha.
- [ ] Nenhum laço de requeue imediato; há contagem de entregas.
- [ ] Existe teste que mata o consumidor entre efeito e confirmação e verifica efeito único.
- [ ] Existe teste que atrasa o processamento além do prazo e verifica que a segunda execução é inofensiva.
- [ ] Métricas de reentrega, idade em andamento e atraso estão expostas e com alarme.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consumidor confirma na primeira linha do tratador "para liberar a fila" | Mover a confirmação para depois do efeito durável |
| Bloco de captura de exceção que confirma e segue | Distinguir erro: transitório gera confirmação negativa com espera; permanente desvia para fila de mortas; nunca confirmar o que falhou sem registrar |
| Confirmação automática ligada por ser o padrão da biblioteca | Desligar e confirmar manualmente após o efeito |
| Duplicatas de efeito sem nenhuma queda de consumidor nos registros | Processamento mais lento que o prazo de invisibilidade: aumentar prazo, renovar, reduzir pré-busca, tornar idempotente |
| Mesma mensagem com contagem de entregas crescendo e sempre falhando | Mensagem venenosa em requeue: limitar tentativas e mandar à fila de mortas |
| Pré-busca ilimitada com processamento lento | Limitar a janela; mensagens na fila local consomem prazo antes de serem tocadas |
| Prazo de invisibilidade fixado no máximo permitido "para garantir" | Dimensionar pelo processamento real e renovar; prazo máximo atrasa a recuperação depois de queda |
| Confirmação de posição por temporizador em consumidor com processamento assíncrono | Confirmar manualmente a maior posição contígua concluída |
| Consumidor paralelo confirma a posição do último lote concluído enquanto lotes anteriores seguem em andamento | Confirmar só até o limite sem lacunas |
| Equipe afirma "o broker garante exatamente uma vez", mas o tratador chama serviço externo ou grava em outro banco | Delimitar o trecho coberto; no efeito externo, chave de idempotência ou gravação atômica de efeito e posição |
| Deduplicação em memória local do consumidor | Perde-se no reinício e no reequilíbrio: persistir o estado de deduplicação no destino |
| Consumidor continua processando depois de perder a partição ou a renovação | Verificar propriedade antes de gravar e cercar o efeito com token monotônico |
| Teste só cobre o caminho feliz | Injetar queda entre efeito e confirmação, confirmação perdida e lentidão acima do prazo |

## Exemplo agnóstico

Consumidor pelo menos uma vez para fila com prazo de invisibilidade, efeito idempotente e renovação por batimento:

```
const PRAZO = 60s           // pior caso realista de processamento + folga
const BATIMENTO = PRAZO / 3 // renova bem antes de expirar
const MAX_ENTREGAS = 5

loop:
  msg = fila.receber(prazo = PRAZO)           // mensagem fica invisível por PRAZO
  se msg == nulo: continue

  se msg.contagem_de_entregas > MAX_ENTREGAS:
    fila_de_mortas.enviar(msg, motivo = "entregas excedidas")
    fila.apagar(msg)                          // confirmação positiva: retira da fila principal
    continue

  perdido = falso
  batimento = a_cada(BATIMENTO):
    ok = fila.renovar_prazo(msg, PRAZO)       // falha = outro consumidor já pode ter recebido
    se não ok: perdido = verdadeiro

  tentar:
    transacao:
      se repositorio.ja_processado(msg.id): ja_feito = verdadeiro   // idempotência: efeito único
      senão:
        aplicar_efeito(msg)
        repositorio.registrar_processado(msg.id)                   // chave única, mesma transação: em entrega concorrente, a segunda falha aqui e desfaz o efeito
    se perdido: abortar sem confirmar          // não confirma o que não é mais seu
    fila.apagar(msg)                           // confirmar SOMENTE depois do efeito durável
  capturar erro_transitorio:
    fila.alterar_invisibilidade(msg, espera_crescente(msg.contagem_de_entregas))  // nova tentativa mais tarde
  capturar erro_permanente:
    fila_de_mortas.enviar(msg, motivo = erro)
    fila.apagar(msg)
  finalmente:
    parar(batimento)
```

Consumidor de log particionado com confirmação de posição manual depois do efeito do lote:

```
ao_iniciar(particao):
  posicao = armazenamento.ler_posicao(particao)  // última confirmada (de preferência junto ao efeito)
  log.posicionar(particao, posicao)

loop:
  lote = log.ler(particao, max = 100)
  para cada msg em lote:                         // em ordem dentro da partição
    aplicar_efeito_idempotente(msg)
  // só agora, com todo o lote concluído
  log.confirmar_posicao(particao, lote.ultima.posicao + 1)

ao_revogar(particao):
  log.confirmar_posicao(particao, ultima_posicao_concluida + 1)   // reduz o reprocessamento do novo dono
```

Variante com efeito e progresso atômicos em repositório transacional:

```
transacao:
  aplicar_efeito(msg)
  repositorio.gravar_posicao(particao, msg.posicao + 1)
// ao reiniciar: log.posicionar(particao, repositorio.ler_posicao(particao))
```

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrões Guaranteed Delivery e Idempotent Receiver — https://www.enterpriseintegrationpatterns.com/patterns/messaging/GuaranteedMessaging.html e https://www.enterpriseintegrationpatterns.com/patterns/messaging/IdempotentReceiver.html — embasa: persistência até a confirmação do receptor; receptor idempotente como resposta a duplicatas.
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 11 (confirmações e reentrega em brokers de mensagens, reordenação por reentrega com balanceamento de carga, tolerância a falhas em processamento de fluxos) (não aberto: citado por conhecimento consolidado; as regras de confirmação depois do efeito e de reentrega por confirmação perdida estão confirmadas nas fontes abertas abaixo).
- Gwen Shapira, Todd Palino, Rajini Sivaram e Krit Petty, *Kafka: The Definitive Guide*, capítulo sobre consumidores e confirmação de posição (não aberto: citado por conhecimento consolidado; a página da editora https://www.confluent.io/resources/kafka-the-definitive-guide-v2/ foi aberta, mas só oferece descrição geral e download com formulário; embasa apenas o contexto, o conteúdo técnico vem da documentação oficial abaixo).

**Artigos/papers**

- Nenhum aberto para este tópico.

**Blogs**

- Tyler Treat, "You Cannot Have Exactly-Once Delivery" — https://bravenewgeek.com/you-cannot-have-exactly-once-delivery/ — embasa: confirmar antes é no máximo uma vez, depois é pelo menos uma vez; a prática é pelo menos uma vez mais idempotência; posição cética sobre ofertas de exatamente uma vez (comentários da página contestam o rigor da impossibilidade).
- Neha Narkhede, "Exactly-Once Semantics Are Possible: Here's How Apache Kafka Does It" — https://www.confluent.io/blog/exactly-once-semantics-are-possible-heres-how-apache-kafka-does-it/ — embasa: produtor idempotente, transações, leitura de dados confirmados, escopo da garantia (leitura-processamento-gravação no mesmo log) e efeitos externos fora do escopo, custo de latência e vazão.

**Sites/guias de referência**

- Documentação do Apache Kafka, "Message Delivery Semantics" — https://kafka.apache.org/44/design/design/ — embasa: no máximo/pelo menos/exatamente uma vez pela ordem entre confirmar posição e processar, posição como inteiro, transações com posição gravada junto à saída, necessidade de cooperação do destino externo, reinício com posição confirmada e associação estável de membros ao grupo.
- Documentação do RabbitMQ, "Consumer Acknowledgements and Publisher Confirms" — https://www.rabbitmq.com/docs/confirms — embasa: confirmação automática × manual, confirmação positiva e negativa, requeue × descarte/fila de mortas, pré-busca, reentrega ao fechar canal ou conexão com indicador de reentrega, consumidor idempotente, risco de laço de requeue.
- Documentação do Amazon SQS, "Visibility timeout" — https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html — embasa: prazo de invisibilidade como aluguel contado do recebimento, reaparecimento da mensagem não apagada, ausência de garantia contra duplicata dentro do prazo, extensão por batimento, teto absoluto do prazo, limite de mensagens em voo, fila de mortas para falhas repetidas.
