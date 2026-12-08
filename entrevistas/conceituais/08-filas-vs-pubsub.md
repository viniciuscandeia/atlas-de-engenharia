---
categoria: conceituais
slug: filas-vs-pubsub
titulo: "Qual a diferença entre fila de mensagens e publish/subscribe?"
dificuldade: pleno
frequencia: alta
atlas: [mensageria-e-processamento-assincrono/02-modelos-de-troca-e-roteamento-de-mensagens, mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/18-antipadroes-e-criterios-de-escolha-em-mensageria, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/01-eventos-comandos-consultas-e-mensagens]
---

# Qual a diferença entre fila de mensagens e publish/subscribe?

## Pergunta

Qual a diferença entre uma fila de mensagens e o modelo publish/subscribe? Quando usar cada um, e onde entra um log como o Kafka?

## Resposta em 30 segundos

Numa **fila** (ponto a ponto), cada mensagem é entregue a **um único consumidor**, mesmo que haja vários competindo: serve para **distribuir trabalho**. No **publish/subscribe**, cada mensagem publicada em um tópico é entregue a **todos os assinantes**, cada um com a sua cópia: serve para **divulgar um fato** a quem tiver interesse. A diferença é de **quantos destinatários recebem cada mensagem**, não de tecnologia: os produtos misturam os dois (o padrão é cada assinante ter a **sua própria fila**). Um **log particionado** (Kafka) cobre ambos: dentro de um grupo de consumidores, comporta-se como fila; entre grupos, como pub/sub, e as mensagens não somem ao serem lidas. Regra prática: **comando ("faça isto") vai para fila; evento ("isto aconteceu") vai para tópico**. Nos dois casos a entrega costuma ser pelo-menos-uma-vez, então o consumidor precisa ser idempotente.

## Solução recomendada

**1. Os dois modelos, com precisão.**
- **Canal ponto a ponto** (*Point-to-Point Channel*, Enterprise Integration Patterns): garante que **apenas um receptor consome cada mensagem**. Vários receptores podem trabalhar ao mesmo tempo em mensagens diferentes (consumidores concorrentes), sem se coordenar entre si.
- **Canal publish/subscribe**: um canal de entrada que se ramifica em um canal de saída por assinante; ao publicar, copia-se o evento para cada saída, e cada assinante consome a sua cópia uma vez. A pergunta que ele responde é "como o remetente transmite um evento a todos os interessados?".
- O Azure Architecture Center resume a distinção: nos consumidores concorrentes, **um** consumidor recebe cada mensagem; no publicador-assinante, **todos** os consumidores recebem **toda** mensagem.

**2. Como se combinam na prática (a parte que os entrevistadores gostam).**
- **Assinante = fila.** Em produtos comuns, o tópico entrega cópias a filas, uma por assinante, e **dentro de cada assinante** várias instâncias competem pela fila. O EIP nota isso no exemplo do Google Cloud Pub/Sub: tópicos dão entrega pub/sub; assinaturas dão entrega de consumidores concorrentes. O RabbitMQ implementa o mesmo com uma *exchange* do tipo `fanout` ligada (*binding*) a uma fila por receptor; a AWS combina SNS (tópico) com SQS (fila): o SNS empurra a mensagem para cada fila assinante, e a mensagem persiste na fila para ser processada depois, sem exigir que os componentes estejam de pé ao mesmo tempo.
- **Log particionado (Kafka)**: um tópico é dividido em partições; as mensagens **não são apagadas ao serem lidas** (a retenção é por tempo); a ordem é garantida **por partição**; mensagens com a mesma chave vão à mesma partição. Consumidores com o mesmo `group.id` **dividem as partições** entre si (nenhum par do mesmo grupo lê a mesma partição): é o comportamento de fila, e o número de partições limita o paralelismo do grupo. **Grupos diferentes** recebem o fluxo completo de forma independente: é o comportamento de pub/sub. Como o dado fica retido, dá para **reprocessar** a partir de uma posição antiga.
- **Pub/Sub gerenciado por mensagem** (Google Cloud Pub/Sub): processa mensagens individualmente para maximizar o paralelismo, sem o teto de partições; a documentação o contrasta com sistemas por partição, que garantem ordem dentro da partição e limitam a concorrência ao número delas.

**3. O que muda entre os modelos.**

| Aspecto | Fila (consumidores concorrentes) | Pub/sub (tópico) | Log particionado |
|---|---|---|---|
| Destinatários por mensagem | Um | Todos os assinantes | Um por grupo; todos os grupos |
| Intenção típica | Comando, tarefa | Evento, notificação | Eventos e comandos, com histórico |
| Mensagem após o consumo | Removida (após confirmação) | Removida de cada fila do assinante | Retida pelo período de retenção |
| Ordem | Não garantida entre consumidores concorrentes | Depende do produto | Garantida por partição |
| Escala de consumo | Adicione consumidores à fila | Cada assinante escala a sua fila | Até o número de partições por grupo |
| Reprocessar o passado | Em geral não | Em geral não | Sim, relendo do offset |
| Acoplamento | O produtor conhece a tarefa que quer | O produtor não conhece os assinantes | O produtor não conhece os grupos |

**4. Regras de decisão que defendo.**
- **Quero que alguém faça algo, e uma vez** (enviar e-mail, gerar PDF, cobrar): **fila**, com consumidores concorrentes para escalar e fila de mensagens mortas para o que nunca passa.
- **Quero avisar que algo aconteceu e que vários serviços reajam** (`PedidoCriado` → faturamento, estoque, notificação, analytics): **pub/sub**, com **uma fila por assinante** para isolar velocidade e falha de cada um e permitir novos assinantes sem tocar no produtor.
- **Preciso de ordem por entidade, vazão muito alta, retenção e reprocessamento** (trilha de eventos, ingestão, CDC): **log particionado**, com chave de partição = entidade que exige ordem.
- **Escolha o menor modelo que atende**: uma fila simples basta para trabalho em segundo plano; não use log por moda.

**5. Propriedades que valem nos três.**
- **Entrega pelo-menos-uma-vez** é o normal: a mensagem é reentregue se a confirmação (*ack*) não chega. O padrão de consumidores concorrentes recomenda processar de forma **idempotente**, até porque a ordem de chegada não é garantida.
- **Confirme depois de processar** (e depois do commit do efeito); confirmar antes perde mensagem na queda.
- **Mensagem venenosa** (sempre falha): limite de tentativas e **fila de mensagens mortas** (*dead-letter queue*) para análise e reprocessamento, em vez de voltar à fila para sempre.
- **Contrapressão e dimensionamento**: monitore profundidade da fila e idade da mensagem mais antiga; o escalonamento por profundidade de fila é um padrão descrito pelo Azure.
- **Ordem**: se importa, estabeleça-a por chave (partição, sessão de mensagem) e aceite o paralelismo limitado por essa chave.

```mermaid
flowchart LR
    P[Serviço de pedidos] -->|publica PedidoCriado| T((Tópico))
    T --> Q1[Fila faturamento]
    T --> Q2[Fila estoque]
    T --> Q3[Fila notificação]
    Q1 --> W1a[Worker]
    Q1 --> W1b[Worker]
    Q2 --> W2[Worker]
    Q3 --> W3[Worker]
```

## Exemplo

Pedido criado em um e-commerce.

1. O serviço de pedidos grava o pedido e publica `PedidoCriado` no tópico `pedidos` (dado e evento gravados de forma atômica pelo padrão de outbox, tema de outro tópico do Atlas).
2. **Três assinantes** recebem uma cópia, cada um em **sua fila**: faturamento, estoque e notificação. Se a notificação ficar lenta ou cair por uma hora, só a fila dela cresce; faturamento e estoque seguem.
3. Dentro de **faturamento**, rodam 4 instâncias do worker **competindo** pela mesma fila: cada mensagem vai a uma delas. Se uma morrer no meio do processamento sem confirmar, a mensagem volta à fila e outra a processa; por isso o worker grava o ID da mensagem na mesma transação do efeito (idempotência).
4. Um comando como `GerarNotaFiscal` (uma tarefa com um dono) vai direto para uma **fila**, não para o tópico: só o emissor deve executá-lo, uma vez.
5. Para análise, um **log** retém os eventos por 7 dias; um novo consumidor de analytics lê desde o início para se atualizar, sem pedir nada ao produtor.

Conta de capacidade: 2.000 pedidos/s no pico × 3 assinantes = 6.000 mensagens/s entregues às filas. Se um worker de faturamento processa 150 mensagens/s, são necessários 2.000 / 150 ≈ 14 workers para acompanhar o pico; com 4 workers, a fila cresce a (2.000 − 600) = 1.400 mensagens/s, ou seja, 84.000 por minuto de pico. Esse é o motivo de monitorar a profundidade da fila e escalar por ela.

## Quando usar e quando evitar

- **Fila**: trabalho em segundo plano, nivelamento de carga (a fila é um amortecedor entre produtor e consumidores), tarefas independentes que podem rodar em paralelo e volume variável. O Azure lista como inadequado quando as tarefas dependem fortemente umas das outras, precisam ser síncronas ou precisam seguir uma sequência rígida.
- **Pub/sub**: notificar vários interessados sem acoplar o produtor a eles; evolução fácil (novo assinante sem mexer no produtor).
- **Log**: ordem por chave, vazão alta, retenção, reprocessamento e vários leitores independentes do mesmo histórico.
- **Evite fila** quando o chamador precisa da resposta agora (use chamada síncrona) e **evite pub/sub** para o que tem um dono e deve acontecer uma vez (é comando, não evento).
- **Evite** o broker como banco de dados ou como forma de fazer RPC disfarçado sem correlação e prazo; e **evite** assinantes sem fila própria quando a velocidade ou a disponibilidade deles diferem.

## Pegadinhas

- **"Pub/sub entrega para todos" depende do "todos".** Todos os **assinantes**; as instâncias de um mesmo assinante, por trás da mesma assinatura, competem e **só uma** recebe cada mensagem. Esquecer isso gera "processei duas vezes" (quando cada instância assina separadamente) ou "só uma recebeu" (quando todas compartilham a assinatura).
- **Fila não garante ordem com vários consumidores.** A ordem de recebimento não é garantida e não reflete a de criação (Azure). Sessões de mensagem, partições com chave ou um único consumidor por chave resolvem.
- **Log não apaga ao consumir**: o que limita é a retenção; consumir não "gasta" a mensagem, e um novo grupo recebe tudo desde o início.
- **Mais consumidores que partições, no mesmo grupo, ficam ociosos**: o paralelismo é limitado pelo número de partições.
- **Pelo-menos-uma-vez** significa duplicata: sem idempotência no consumidor, o efeito duplica.
- **Confirmar antes de processar** perde a mensagem se o consumidor cair; confirmar só depois do commit do efeito é o seguro.
- **Mensagem venenosa sem fila de mortas** trava a fila ou fica reentregue para sempre.
- **Fanout sem fila por assinante**: um assinante lento ou fora do ar perde mensagens, ou segura os demais, conforme o produto.
- **Comando publicado como evento** (e vice-versa) confunde propriedade e responsabilidade: quem cuida de executar?
- **Sem fila durável**, uma mensagem publicada sem assinante ligado pode se perder (o tutorial do RabbitMQ aceita isso para logs, e avisa que mensagens são descartadas se nenhuma fila está ligada).

## Follow-ups do entrevistador

- **O Kafka é fila ou pub/sub?** → Ambos, via grupos de consumidores: dentro do grupo as partições são divididas (fila); entre grupos cada um recebe tudo (pub/sub); e o log retém as mensagens para reprocessar.
- **Como garantir ordem?** → Por chave: mesma chave, mesma partição (ou sessão), um consumidor por partição; ordem global custa paralelismo e normalmente se evita.
- **O que é consumidores concorrentes?** → Várias instâncias lendo da mesma fila para aumentar a vazão; cada mensagem vai a uma só; escala-se pela profundidade da fila; exige idempotência e tratamento de mensagens venenosas.
- **O que fazer com uma mensagem que sempre falha?** → Limitar tentativas com recuo, enviar à fila de mortas com a causa, alertar, e reprocessar depois da correção.
- **Como adicionar um novo consumidor a um evento existente?** → Em pub/sub, criar uma nova assinatura (fila) sem tocar no produtor; em log, um novo grupo lê desde o início ou de uma posição.
- **Entrega exatamente uma vez existe?** → Como garantia de transporte fim a fim, não; o que se faz é pelo-menos-uma-vez mais consumidor idempotente, e o efeito resultante é "uma vez".
- **Evento ou comando?** → Evento descreve algo que já aconteceu e não espera ação específica; comando pede uma ação a um destinatário certo. O primeiro pede pub/sub; o segundo, fila.

## Ligações com o Atlas

- [Modelos de troca e roteamento de mensagens](../../assuntos/mensageria-e-processamento-assincrono/02-modelos-de-troca-e-roteamento-de-mensagens.md): ponto a ponto, publicar/assinar, tópicos, exchanges e roteamento.
- [Filas versus logs de eventos](../../assuntos/mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos.md): quando a retenção e o reprocessamento mudam a escolha.
- [Semânticas de entrega e confirmação](../../assuntos/mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao.md): pelo-menos-uma-vez, ack e reentrega.
- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): ordem por chave e paralelismo por partição.
- [Dead-letter queue e reprocessamento](../../assuntos/mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento.md): destino das mensagens venenosas.
- [Antipadrões e critérios de escolha em mensageria](../../assuntos/mensageria-e-processamento-assincrono/18-antipadroes-e-criterios-de-escolha-em-mensageria.md): como escolher o modelo e o que evitar.
- [Eventos, comandos, consultas e mensagens](../../assuntos/arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/01-eventos-comandos-consultas-e-mensagens.md): a diferença de intenção que decide fila ou tópico.

## Referências

**Livros**
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrões "Point-to-Point Channel" e "Publish-Subscribe Channel" — https://www.enterpriseintegrationpatterns.com/patterns/messaging/PublishSubscribeChannel.html — embasa: definições dos dois canais (um receptor por mensagem versus uma cópia por assinante) e o exemplo de tópicos e assinaturas no Google Cloud Pub/Sub; o padrão ponto a ponto está em https://www.enterpriseintegrationpatterns.com/patterns/messaging/PointToPointChannel.html.

**Artigos/papers**
- Azure Architecture Center, "Competing Consumers pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/competing-consumers — embasa: um consumidor por mensagem versus todos no publicador-assinante, ordem não garantida, idempotência, mensagens venenosas e escalonamento por profundidade da fila.

**Blogs**
- Confluent Developer, "Apache Kafka: Consumers" — https://developer.confluent.io/courses/apache-kafka/consumers/ — embasa: grupos de consumidores dividindo partições, offsets, grupos independentes recebendo o fluxo completo, rebalanceamento e limite de paralelismo pelo número de partições.

**Sites/guias de referência**
- Apache Kafka, "Introduction" — https://kafka.apache.org/intro — embasa: eventos, tópicos, retenção sem apagar ao ler, partições, ordem por partição e replicação.
- RabbitMQ, tutorial "Publish/Subscribe" — https://www.rabbitmq.com/tutorials/tutorial-three-python — embasa: diferença entre fila de trabalho e publish/subscribe, exchange `fanout`, bindings e filas temporárias.
- AWS, "Fanout Amazon SNS notifications to Amazon SQS queues" — https://docs.aws.amazon.com/sns/latest/dg/sns-sqs-as-subscriber.html — embasa: tópico entregando a filas assinantes, persistência da mensagem na fila e desacoplamento temporal.
- Google Cloud, "Pub/Sub overview" — https://docs.cloud.google.com/pubsub/docs/overview — embasa: entrega por mensagem para maximizar paralelismo, contraste com sistemas por partição e consumo compartilhado entre instâncias.
