---
categoria: conceituais
slug: saga-vs-2pc
titulo: "Como manter consistência entre serviços: saga ou two-phase commit?"
dificuldade: senior
frequencia: alta
atlas: [sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos]
---

# Como manter consistência entre serviços: saga ou two-phase commit?

## Pergunta

Um pedido passa por três serviços, cada um com seu banco: pedidos, pagamento e estoque. Ou tudo acontece, ou nada acontece. Como você garante isso: *two-phase commit* (2PC) ou saga? Justifique a escolha.

## Resposta em 30 segundos

O 2PC dá atomicidade de verdade: um coordenador pergunta a todos se podem confirmar (fase de preparação) e depois manda confirmar ou abortar. O preço é que quem votou "sim" **segura seus locks até receber a decisão**; se o coordenador cai nesse intervalo, os participantes ficam bloqueados. Entre serviços independentes, que falham e demoram de formas diferentes, isso derruba disponibilidade e acopla todo mundo ao mesmo protocolo. A **saga** troca atomicidade por uma sequência de **transações locais**, cada uma confirmada na hora, com uma **transação compensatória** para desfazer o efeito de negócio se um passo posterior falhar. Ganha-se disponibilidade e desacoplamento; paga-se com **ausência de isolamento** (outros enxergam estados intermediários) e com compensações que o time precisa escrever e tornar idempotentes. Minha escolha para fluxos entre serviços é uma **saga orquestrada**, com *outbox* para publicar sem escrita dupla; 2PC fica para o caso restrito de participantes sob o mesmo controle e janelas curtas.

## Solução recomendada

**Escolha: saga orquestrada, com passos idempotentes, publicação por *outbox* e contramedidas de isolamento onde a regra de negócio exige.**

**1. Por que não 2PC entre serviços.**
- O 2PC tem duas fases. Na fase de preparação, cada participante faz o trabalho, grava o suficiente para confirmar depois e vota. Na fase de confirmação, o coordenador manda confirmar (todos votaram "sim") ou reverter (algum votou "não" ou o tempo esgotou). Quem votou "sim" mantém locks e recursos até saber a decisão. A literatura aponta justamente o bloqueio como a maior desvantagem do protocolo: se o coordenador falha de forma permanente, participantes que já votaram "sim" podem ficar esperando indefinidamente.
- A documentação do PostgreSQL dá um retrato concreto: uma transação preparada continua segurando seus locks, atrapalha o `VACUUM` e, no extremo, pode levar o banco a parar para evitar o *wraparound* de IDs de transação. Por isso o manual diz que o comando não é para aplicações e recomenda `max_prepared_transactions = 0` se não houver um gerenciador de transações fechando as preparadas logo.
- Além do bloqueio, todo participante precisa suportar o protocolo (XA ou equivalente), todos precisam estar de pé ao mesmo tempo e a latência da operação passa a ser a do participante mais lento, duas vezes.
- Escolha de projeto, não fato sobre um produto: em microsserviços com bancos e brokers heterogêneos, parte deles nem oferece fase de preparação, então a premissa do 2PC nem se cumpre.

**2. A saga.** Uma saga é uma sequência de transações locais; cada uma é ACID dentro do seu serviço e confirma imediatamente. Se um passo falha, executam-se **transações compensatórias** dos passos já feitos, em ordem inversa. A ideia vem do artigo de Garcia-Molina e Salem (1987), pensado para transações longas que seguram recursos por muito tempo: dividi-las em passos intercalados com outras transações reduz bloqueio, e a frequência de *deadlocks* cresce rápido com o tamanho da transação (no artigo, aproximadamente com a quarta potência do número de objetos acessados). Em microsserviços a motivação é outra, não existir transação global, mas o mecanismo é o mesmo.

**3. Coreografia ou orquestração: orquestração.**
- Na coreografia, cada serviço reage a eventos dos outros. Serve para fluxos curtos, mas o fluxo fica espalhado, dependências cíclicas aparecem e o teste de integração exige subir todo mundo.
- Na orquestração, um **orquestrador** guarda o estado da saga, manda comandos e decide as compensações. Concentra a lógica, evita ciclos e facilita observar "em que passo está o pedido X". O custo é ser um ponto a mais para tornar resiliente (estado persistido, réplicas).
- Meu critério: mais de três passos, ou qualquer fluxo com dinheiro, vai de orquestração.

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente
    participant O as Orquestrador da saga
    participant P as Serviço de Pedidos
    participant G as Serviço de Pagamento
    participant E as Serviço de Estoque
    C->>O: criar pedido
    O->>P: CriarPedido (estado PENDENTE)
    P-->>O: pedido criado
    O->>G: AutorizarPagamento
    G-->>O: autorizado
    O->>E: ReservarEstoque
    E-->>O: sem estoque
    Note over O: falha após passo compensável: compensa em ordem inversa
    O->>G: EstornarAutorização (compensação)
    G-->>O: estornado
    O->>P: CancelarPedido (compensação)
    P-->>O: cancelado
    O-->>C: pedido rejeitado
```

**4. Classifique cada passo.** O padrão descrito na documentação da Azure ajuda a organizar:
- **Compensáveis**: têm desfazer semântico (autorizar pagamento é desfeito por estorno da autorização; reservar estoque, por liberar a reserva).
- **Pivô**: o ponto sem volta. Depois que ele dá certo, a saga só segue para frente.
- **Retentáveis**: vêm depois do pivô, são **idempotentes** e são repetidos até terminar (emitir nota fiscal, enviar e-mail de confirmação).
- Escolha de projeto: ordene a saga para colocar primeiro o que é barato de compensar e deixar o passo irreversível (cobrança efetiva, envio físico) o mais tarde possível.

**5. Atomicidade entre banco e mensagem: outbox.** Cada passo atualiza seu banco **e** precisa publicar o evento/comando. Fazer as duas coisas separadamente é escrita dupla: ou perde mensagem, ou publica algo que não foi confirmado. O *transactional outbox* grava a mensagem numa tabela do próprio banco, na mesma transação local; um relé (leitura periódica da tabela ou leitura do log de transações) publica no broker. O relé pode publicar duas vezes (por exemplo, se cai depois de publicar e antes de marcar), então **o consumidor tem de ser idempotente**.

**6. Idempotência em tudo.** O broker entrega no mínimo uma vez, o orquestrador reenvia comandos por *timeout* e compensações também podem ser reenviadas. Cada comando carrega `sagaId` + `passo`; o serviço guarda essa chave na mesma transação que aplica o efeito e, se vê de novo, devolve o resultado anterior. A compensação também precisa ser idempotente e **tolerar chegar antes do passo** que compensa (o comando original pode estar atrasado na fila): ela registra "cancelado" e o passo, ao chegar, se recusa a executar.

**7. Falta de isolamento e contramedidas.** Como cada passo confirma cedo, outras transações enxergam estados intermediários e surgem anomalias (atualização perdida, leitura suja, leitura não repetível). As contramedidas listadas na literatura de padrões, e o que eu usaria:
- **Bloqueio semântico**: o pedido fica em `PENDENTE` e as regras de negócio o tratam como "em andamento" (não permite alterar, não conta como venda). É a primeira que eu aplico.
- **Atualizações comutativas**: débito e crédito expressos como deltas, que podem ser aplicados em qualquer ordem.
- **Visão pessimista**: reordenar passos para que dados sensíveis só mudem em passos retentáveis, depois do pivô.
- **Reler valor** antes de atualizar, e **versionar** registros para detectar interferência.
- **Concorrência por risco**: para valores altos, usar um mecanismo mais forte; para baixos, aceitar o risco.

**8. Esqueleto do orquestrador (TypeScript).** Estado persistido a cada transição, para sobreviver a reinício.

```typescript
type Passo = "PEDIDO" | "PAGAMENTO" | "ESTOQUE" | "CONCLUIDO" | "COMPENSANDO" | "CANCELADO";

interface EstadoSaga {
  sagaId: string;
  passo: Passo;
  compensar: Passo[]; // passos já concluídos que precisam de desfazer
}

async function avancar(s: EstadoSaga, resposta: { passo: Passo; ok: boolean }): Promise<EstadoSaga> {
  if (s.passo === "COMPENSANDO") {
    const restantes = s.compensar.slice(0, -1);
    return restantes.length === 0
      ? { ...s, passo: "CANCELADO", compensar: [] }
      : { ...s, compensar: restantes };
  }
  if (!resposta.ok) {
    return s.compensar.length === 0 ? { ...s, passo: "CANCELADO" } : { ...s, passo: "COMPENSANDO" };
  }
  const feitos = [...s.compensar, resposta.passo];
  const proximo: Record<string, Passo> = { PEDIDO: "PAGAMENTO", PAGAMENTO: "ESTOQUE", ESTOQUE: "CONCLUIDO" };
  return { ...s, passo: proximo[resposta.passo], compensar: feitos };
}
// A cada transição: salvar o novo estado e a mensagem do próximo comando na mesma
// transação local (outbox). Reentregas da mesma resposta devem produzir o mesmo estado.
```

**9. Como o cliente sabe o resultado.** A chamada que inicia a saga devolve `202` com o identificador do pedido; o cliente consulta (`GET /pedidos/{id}`) ou recebe notificação ao final. Isso é consequência do modelo: a consistência é eventual.

## Exemplo

Compra de uma passagem: pedidos, pagamento e estoque de assentos.

1. Pedidos cria o pedido `PENDENTE` e grava `PedidoCriado` no outbox.
2. O orquestrador manda `AutorizarPagamento`. O pagamento autoriza (não captura) e responde.
3. O orquestrador manda `ReservarAssento`. Suponha que o assento já foi vendido: o estoque responde falha.
4. O orquestrador manda `EstornarAutorização` ao pagamento e `CancelarPedido` a pedidos. O cliente vê "pedido rejeitado".
5. Se, em vez disso, a reserva dá certo, o pivô é a **captura do pagamento**; depois dela, emissão do bilhete e e-mail são retentáveis e repetidos até funcionar, nunca compensados.

Durante os passos 2 a 4, outro cliente consulta o assento: o bloqueio semântico (assento em `RESERVA_PENDENTE`) impede vender de novo, e se o fluxo falhar o assento volta a ficar livre. Se o orquestrador reiniciar no meio, ele relê o estado persistido e reenvia o comando pendente; o serviço descarta duplicatas pela chave `sagaId + passo`.

## Quando usar e quando evitar

- **Saga**: fluxos entre serviços com bancos próprios, processos de negócio longos (minutos a dias), onde disponibilidade importa e uma compensação de negócio faz sentido (estornar, cancelar, liberar).
- **Evite saga** quando não existe desfazer semântico razoável e o intermediário não pode ser visível (por exemplo, invariantes de integridade rígidas e instantâneas). Reavalie o desenho: talvez as duas partes pertençam ao mesmo serviço e ao mesmo banco, o que resolve com uma transação local comum.
- **2PC**: aceitável quando você controla todos os participantes, todos falam o protocolo (por exemplo, XA entre bancos que você opera), a janela de bloqueio é curta e a disponibilidade reduzida é tolerável. Também é o que bancos distribuídos usam internamente entre suas próprias partições.
- **Evite 2PC** entre microsserviços, entre organizações e com brokers/APIs de terceiros.

## Pegadinhas

- **Compensar não é fazer *rollback*.** O passo original foi confirmado e **visível**: o cliente pode ter recebido um e-mail, outro serviço pode ter lido o dado. A compensação é um novo fato de negócio ("estorno"), e pode falhar; por isso precisa de retentativa e, no limite, intervenção humana.
- **Saga não é ACID.** Falta o "I" (isolamento). Dizer que ela "garante consistência" sem mencionar bloqueio semântico ou anomalias é resposta incompleta.
- **Quem comanda o commit no 2PC é um ponto crítico.** Não é só "mais lento": uma falha no coordenador no pior momento deixa participantes em dúvida segurando locks.
- **Coreografia sem controle** vira um grafo de eventos que ninguém consegue desenhar; orquestração em excesso vira um "serviço Deus" que conhece regras de todos. Mantenha no orquestrador só o fluxo, não regras de domínio dos participantes.
- **Compensação fora de ordem**: a compensação pode chegar antes do comando original. Registre a intenção de cancelar.
- **Outbox é parte da resposta**, não detalhe: sem ele, o serviço faz escrita dupla e a saga trava ou duplica.
- **Não confunda saga com *workflow engine***: motores de fluxo duráveis são uma forma de implementar o orquestrador, não um conceito diferente.

## Follow-ups do entrevistador

- **E se a compensação falhar?** → Retentar com *backoff* (é idempotente), alertar após N tentativas e ter fila de intervenção manual. A saga fica em estado `COMPENSACAO_FALHOU`, visível para operação.
- **E se o orquestrador cair?** → O estado está persistido; outra instância retoma do último passo e reenvia o comando pendente. Os participantes descartam duplicatas pela chave `sagaId + passo`.
- **Como evitar vender o último item duas vezes?** → Reserva (bloqueio semântico) no serviço dono do estoque como passo da saga, ou operação atômica local de decremento condicional. A saga só coordena; a invariante vive no dono do dado.
- **Qual a diferença para o padrão outbox?** → O outbox resolve a atomicidade "banco + mensagem" dentro de um serviço; a saga resolve a coordenação **entre** serviços. Usam-se juntos.
- **Como testar?** → Teste de cada passo e de cada compensação isoladamente, teste da máquina de estados do orquestrador com falhas injetadas em cada transição e testes de contrato dos comandos.
- **Dá para ter 2PC e saga juntos?** → Sim, por risco: dentro de um limite de consistência controlado, uma transação local ou 2PC; entre limites, saga. Uma estratégia por valor de risco é uma das contramedidas descritas na literatura.
- **Como observar sagas em produção?** → Um identificador de correlação por saga em todos os logs e *traces*, métrica de sagas por estado e idade da mais antiga em `COMPENSANDO`.

## Ligações com o Atlas

- [Saga](../../assuntos/sistemas-distribuidos-e-consistencia/15-saga.md): coordenação por transações locais e compensações, em profundidade.
- [Commit atômico e transações distribuídas](../../assuntos/sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas.md): como o 2PC funciona e por que bloqueia.
- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): publicar mensagem e gravar estado de forma atômica.
- [Reserva, reconciliação e invariantes entre serviços](../../assuntos/sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos.md): como proteger invariantes sem transação global.
- [Interação entre serviços: orquestração e coreografia](../../assuntos/arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia.md): critério de escolha entre os dois estilos.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): como tolerar reentrega nos passos da saga.
- [Idempotência: conceito](../../assuntos/resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md): por que passos e compensações devem ser repetíveis.
- [Dados em arquiteturas de serviços](../../assuntos/arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos.md): banco por serviço e o que isso implica para consistência.

## Referências

**Artigos/papers**
- Hector Garcia-Molina e Kenneth Salem, "Sagas" (SIGMOD, 1987) — https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf — embasa: definição de saga como sequência de transações intercaláveis com compensações, e o problema de transações longas (bloqueio e *deadlocks*).

**Sites/guias de referência**
- Chris Richardson, "Pattern: Saga" — https://microservices.io/patterns/data/saga.html — embasa: transações locais coordenadas, coreografia e orquestração, ausência de rollback automático e de isolamento.
- Microsoft, "Saga design pattern" (Azure Architecture Center) — https://learn.microsoft.com/en-us/azure/architecture/patterns/saga — embasa: transações compensáveis, pivô e retentáveis, anomalias e contramedidas (bloqueio semântico, atualizações comutativas, visão pessimista, reler valor, versionar, concorrência por risco).
- Chris Richardson, "Pattern: Transactional outbox" — https://microservices.io/patterns/data/transactional-outbox.html — embasa: problema da escrita dupla, relé por polling ou leitura de log e necessidade de consumidor idempotente.
- PostgreSQL, "PREPARE TRANSACTION" — https://www.postgresql.org/docs/current/sql-prepare-transaction.html — embasa: transações preparadas mantêm locks, interferem no VACUUM e o recomendado para `max_prepared_transactions`.
- Wikipedia, "Two-phase commit protocol" — https://en.wikipedia.org/wiki/Two-phase_commit_protocol — embasa: fases do protocolo e bloqueio quando o coordenador falha.

**Blogs**
- TechInterview, "Distributed transactions: 2PC and saga pattern" — https://www.techinterview.org/post/3233463498/distributed-transactions-2pc-saga-pattern/ — embasa: comparação consistência forte versus eventual e critério de escolha entre os dois.
