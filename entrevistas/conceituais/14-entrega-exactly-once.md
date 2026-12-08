---
categoria: conceituais
slug: entrega-exactly-once
titulo: "É possível garantir entrega exactly-once em mensageria?"
dificuldade: senior
frequencia: alta
atlas: [sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/05-publicacao-confiavel-e-durabilidade-de-mensagens, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, apis-e-contratos/12-idempotency-keys, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos]
---

# É possível garantir entrega exactly-once em mensageria?

## Pergunta

Um sistema de mensageria promete "exactly-once". Isso é possível? Se um pagamento é processado a partir de uma mensagem, como garantir que ele não seja cobrado duas vezes nem perdido?

## Resposta em 30 segundos

**Entrega** exactly-once, no sentido de "a mensagem atravessa a rede exatamente uma vez", **não é alcançável** em um sistema distribuído com falhas: quando o remetente não recebe confirmação, ele não sabe se a mensagem se perdeu, se só a confirmação se perdeu ou se o destinatário caiu depois de processar. Só restam duas escolhas: **no máximo uma vez** (confirma antes de processar, pode perder) ou **no mínimo uma vez** (confirma depois, pode duplicar). O que se consegue é **processamento com efeito exatamente uma vez**: entrega **no mínimo uma vez** + **consumidor idempotente** (deduplicação), de modo que repetir a mensagem não altere o resultado. Em desenho: o produtor usa *outbox* (não perde), o consumidor grava o identificador da mensagem **na mesma transação** que aplica o efeito (não duplica), e o que for externo (pagamento em terceiro) recebe uma chave de idempotência. Sistemas como o Kafka entregam "exactly-once" **dentro do seu escopo** (ler-processar-gravar entre tópicos Kafka, com produtor idempotente e transações); fora dele, a garantia depende de você.

## Solução recomendada

**Escolha: entrega no mínimo uma vez, publicação confiável com *outbox*, consumidor idempotente com deduplicação transacional e chave de idempotência nas chamadas a sistemas externos; uso de transações do broker apenas quando todo o pipeline está dentro dele.**

**1. Por que a entrega exatamente uma vez é impossível.**
- É a mesma raiz do problema dos **dois generais**: dois lados só se comunicam por um canal que perde mensagens, e a **última confirmação pode sempre se perder**; um protocolo que garanta acordo sobre "recebi" não existe. É também o que impede o TCP de garantir que os dois pontos concordem sobre o estado do outro.
- O resultado FLP (Fischer, Lynch, Paterson, 1985) reforça: num sistema assíncrono, um processo que caiu é indistinguível de um lento. Por isso a ausência de confirmação não diz o que aconteceu.
- Na prática, três situações com a mesma aparência para o produtor ("sem *ack*"): (1) a mensagem não chegou; (2) chegou e foi processada, mas o *ack* se perdeu; (3) chegou, o consumidor caiu antes de processar. A única ação segura é **reenviar**, o que gera duplicatas no caso (2).

```mermaid
sequenceDiagram
    autonumber
    participant P as Produtor
    participant B as Broker
    participant C as Consumidor
    participant DB as Banco do consumidor
    P->>B: publica mensagem m1
    B->>C: entrega m1
    C->>DB: BEGIN: insere m1 em processadas + aplica efeito
    C->>DB: COMMIT
    C--xB: ack perdido (rede ou queda)
    Note over B: sem ack: o broker reentrega
    B->>C: entrega m1 (duplicada)
    C->>DB: INSERT ... ON CONFLICT DO NOTHING afeta 0 linhas: já processada
    C-->>B: ack (sem reaplicar o efeito)
```

**2. As duas semânticas possíveis, e o que escolher.**
- **No máximo uma vez**: o consumidor confirma/avança o *offset* **antes** de processar. Se cai no meio, a mensagem se perde. Serve para telemetria descartável.
- **No mínimo uma vez**: confirma **depois** de processar. Se cai depois de processar e antes de confirmar, a mensagem é reentregue. É o padrão dos sistemas de mensageria e o que eu escolho, porque duplicata se neutraliza e perda, não.

**3. Efeito exatamente uma vez = no mínimo uma vez + idempotência.** A ideia é que aplicar a mesma mensagem duas vezes produza o mesmo estado.
- **Operações naturalmente idempotentes**: "definir o saldo como X" (gravação por chave), "marcar pedido como pago". Duplicata é inofensiva. Relatar um fato ("estou em X") tolera duplicata, instruir um passo ("vire à esquerda") não.
- **Deduplicação explícita**: cada mensagem tem um identificador estável (gerado pelo produtor, não pelo broker); o consumidor registra os identificadores já tratados.
- **O ponto crítico**: registrar o identificador **na mesma transação** que aplica o efeito. Se forem duas etapas, uma falha entre elas reabre a janela de duplicata ou de perda.

```sql
-- consumidor com PostgreSQL (escolha de projeto)
CREATE TABLE mensagens_processadas (
  consumidor  text        NOT NULL,
  mensagem_id uuid        NOT NULL,
  processada_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (consumidor, mensagem_id)
);

BEGIN;
INSERT INTO mensagens_processadas (consumidor, mensagem_id)
VALUES ('cobranca', :id)
ON CONFLICT DO NOTHING;
-- se 0 linhas inseridas: já processada, encerrar sem efeito
UPDATE contas SET saldo = saldo - :valor WHERE id = :conta;
COMMIT;
-- só depois do COMMIT: confirmar (ack) a mensagem ao broker; em duplicata, nada é reaplicado e o ack é enviado mesmo assim
```

```typescript
async function tratar(msg: { id: string; contaId: string; valor: number }): Promise<void> {
  await db.transaction(async (tx) => {
    const inseridas = await tx.registrarProcessada("cobranca", msg.id); // 0 se já existia
    if (inseridas === 0) return;                                        // duplicata: sem efeito
    await tx.debitar(msg.contaId, msg.valor);
  });
  await broker.ack(msg.id); // se falhar aqui, a reentrega cai no ramo de duplicata acima
}
```

**4. O lado do produtor: não perder.** Gravar no banco e publicar no broker são dois sistemas; fazer as duas coisas separadamente deixa uma janela de perda ou de mensagem fantasma. O *transactional outbox* grava a mensagem numa tabela na **mesma transação** da mudança de estado; um relé publica depois. O relé também pode publicar duas vezes (cai depois de publicar, antes de marcar como enviada), então o consumidor deduplica de qualquer jeito. Recomendo que o identificador da mensagem seja gerado ao gravar no outbox, assim reenvios carregam o mesmo id.

**5. Efeitos em sistemas externos.** Chamar um gateway de pagamento ou API de terceiro **dentro** da transação do banco não funciona: se o serviço cai entre a chamada e o *commit*, o terceiro cobrou e o banco não sabe. Escolha de projeto: grave a **intenção** (a ordem de chamada) no *outbox* na mesma transação do efeito local e deixe um relé executar a chamada, repetindo até confirmar, sempre com uma **chave de idempotência** derivada do identificador da mensagem. O provedor devolve o resultado anterior em vez de cobrar de novo. Sem a chave, nada que você faça do seu lado fecha a janela "chamou o terceiro e caiu antes de registrar".

**6. O que o Kafka entrega, e seus limites.** A documentação do Kafka separa duas coisas:
- **Produtor idempotente** (`enable.idempotence=true`): o *broker* descarta reenvios do mesmo lote usando ID do produtor e números de sequência, por partição, sem perda nem duplicata.
- **Transações**: gravação atômica em várias partições e *offsets* do consumidor confirmados na mesma transação da saída; consumidores com `isolation.level=read_committed` ignoram o que foi abortado. Isso dá processamento exatamente uma vez para **ler-processar-gravar dentro do Kafka** (Kafka Streams, por exemplo).
- **Fora do Kafka** (RPC, banco, e-mail), a garantia não se estende. Para gravar em sistema externo, a recomendação da documentação é guardar o *offset* **junto com a saída** no destino, para que dados e posição se atualizem juntos ou nenhum dos dois. Por padrão, a entrega é no mínimo uma vez.

**7. Resumo do desenho de ponta a ponta.**
1. Produtor: gravar estado + mensagem no outbox (mesma transação), id estável.
2. Broker: entrega no mínimo uma vez; retenção durável.
3. Consumidor: transação local = (registrar id + aplicar efeito); depois, *ack*.
4. Integrações externas: chave de idempotência derivada do id.
5. Observabilidade: contar duplicatas descartadas (é sinal saudável, não erro) e tamanho da tabela de deduplicação; expirar ids antigos além da janela máxima de reentrega.

## Exemplo

Serviço de cobrança consome `PagamentoSolicitado` de uma fila.

- Mensagem `m-8f2` chega. Numa única transação o serviço insere `m-8f2` em `mensagens_processadas`, grava a cobrança e registra, no seu próprio *outbox*, a ordem "chamar o gateway com a chave `m-8f2`"; faz *commit*. A rede cai antes do *ack* ao broker.
- O broker reentrega `m-8f2`. O `INSERT ... ON CONFLICT DO NOTHING` afeta 0 linhas: o serviço **não reaplica nada** e confirma ao broker. Cliente cobrado uma vez.
- Um relé separado lê o *outbox* e chama o gateway **com a mesma chave `m-8f2`**; se a chamada for repetida (o relé cai no meio, houve *timeout*), o gateway devolve o resultado da primeira em vez de cobrar de novo.
- Se o serviço tivesse caído **antes do commit**, nada foi gravado: a reentrega processa normalmente. Se tivesse caído **depois do commit**, tudo o que importa (cobrança e ordem de chamada ao gateway) já está durável, e a reentrega cai no ramo de duplicata.

## Quando usar e quando evitar

- **Use no mínimo uma vez + idempotência** como padrão para qualquer fluxo com dinheiro, estoque, e-mails ou integrações.
- **Use transações do broker** (Kafka com produtor idempotente, transações e `read_committed`) quando o fluxo é ler-transformar-gravar inteiramente entre tópicos, como um pipeline de enriquecimento.
- **Use no máximo uma vez** só para dados descartáveis (telemetria de alta frequência, amostragem), onde perder é aceitável e duplicar é pior.
- **Evite prometer "exactly-once" de ponta a ponta** em documentação ou contrato interno: prometa **efeito exatamente uma vez sob condições** (idempotência, janela de deduplicação) e explicite onde a garantia termina.
- **Evite deduplicação sem expiração**: a tabela cresce sem limite; defina janela maior que o tempo máximo de reentrega e retenção.

## Pegadinhas

- **"Exactly-once" de fornecedor tem escopo.** A própria documentação do Kafka avisa que muitas afirmações de exactly-once enganam quando produtores ou consumidores falham ou dados em disco se perdem; a garantia vale no pipeline interno e para efeitos transacionais em Kafka, não para chamadas externas.
- **Confirmar antes de processar** (offset/ack adiantado) converte no mínimo uma vez em no máximo uma vez sem perceber.
- **Dedup fora da transação do efeito**: gravar o id numa transação e o efeito em outra reabre perda ou duplicata.
- **Id gerado pelo broker em vez de pelo produtor**: o reenvio do produtor ganha id novo e escapa da deduplicação.
- **Idempotência por chave de negócio** (id do pedido) pode ser melhor que por id de mensagem, pois protege também de duas mensagens distintas que descrevem a mesma operação.
- **Ordem**: reentrega e paralelismo podem trocar a ordem; operações comutativas ou sequenciamento por chave de partição reduzem o problema.
- **Consumidor idempotente não é consumidor sem estado**: ele guarda o que já viu.
- **Operações não determinísticas** (consulta a serviço externo, junção de várias fontes) não alcançam resultado idêntico em reprocessamento; o resultado só precisa pertencer ao conjunto de saídas válidas.
- **Retentar o mesmo `POST` não idempotente** no cliente HTTP é a mesma classe de problema: use chave de idempotência.

## Follow-ups do entrevistador

- **Por que não usar 2PC para garantir exactly-once?** → Exigiria que broker e banco fossem participantes de um protocolo de commit atômico, o que quase nunca existe e bloqueia sob falha; *outbox* + idempotência obtém o mesmo efeito sem acoplar disponibilidade.
- **Como o Kafka faz o produtor idempotente?** → Cada lote leva um número de sequência por produtor e partição; o broker descarta duplicatas pela sequência, também após troca de líder, porque a sequência é persistida no log replicado.
- **O que é um *zombie*?** → Instância antiga de um produtor que voltou depois de substituída; as transações do Kafka usam um identificador transacional que sobrevive a reinícios e o broker descarta mensagens desses produtores obsoletos.
- **Como fazer exactly-once ao gravar de um tópico para um banco?** → Guardar o *offset* junto com os dados na mesma transação do banco e retomar a leitura a partir dele (consumidor controla a posição), ou usar um conector com semântica transacional.
- **Quanto tempo manter ids de deduplicação?** → Mais que a maior janela de reentrega possível (retenção do broker mais atrasos de reprocessamento); depois expirar.
- **Idempotente e comutativo são a mesma coisa?** → Não: idempotente é "aplicar duas vezes = aplicar uma"; comutativo é "a ordem não importa". Combinados, resolvem duplicata e reordenação.
- **O que mudaria para eventos de alto volume (milhões por segundo)?** → Deduplicar por janela de tempo e partição, preferir operações naturalmente idempotentes (upserts por chave) e evitar tabela global de ids.

## Ligações com o Atlas

- [A ilusão do exactly-once](../../assuntos/sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md): por que a entrega única não existe e o que se obtém no lugar.
- [Semânticas de entrega e confirmação](../../assuntos/mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao.md): no máximo uma vez, no mínimo uma vez e quando confirmar.
- [Publicação confiável e durabilidade de mensagens](../../assuntos/mensageria-e-processamento-assincrono/05-publicacao-confiavel-e-durabilidade-de-mensagens.md): o lado do produtor.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): tabela de deduplicação e janelas.
- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): o mesmo mecanismo na borda da API e em chamadas a terceiros.
- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): publicar sem perder.
- [Idempotência: conceito](../../assuntos/resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md): definição e formas de obter.
- [Modelos de sistema e limites teóricos](../../assuntos/sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos.md): os resultados de impossibilidade por trás do problema.

## Referências

**Sites/guias de referência**
- Apache Kafka, documentação de design, "Message Delivery Semantics" — https://kafka.apache.org/41/design/design/ — embasa: três semânticas, produtor idempotente, transações com offsets, escrita em sistema externo com offset junto à saída e padrão de entrega no mínimo uma vez.
- Wikipedia, "Two Generals' Problem" — https://en.wikipedia.org/wiki/Two_Generals%27_Problem — embasa: impossibilidade de acordo por canal não confiável e relação com confirmações do TCP.
- Chris Richardson, "Pattern: Transactional outbox" — https://microservices.io/patterns/data/transactional-outbox.html — embasa: gravação atômica de estado e mensagem, relé por polling ou log e duplicatas que exigem consumidor idempotente.
- nitinkc, guia de entrevistas de microsserviços, "Data consistency" — https://nitinkc.github.io/microservices-interview/interview/04-data-consistency/ — embasa: entrega no mínimo uma vez dos brokers, deduplicação por id na mesma transação do efeito e chaves de idempotência.

**Blogs**
- Brave New Geek, "You Cannot Have Exactly-Once Delivery" — https://bravenewgeek.com/you-cannot-have-exactly-once-delivery/ — embasa: impossibilidade da entrega exatamente uma vez, escolha entre no máximo e no mínimo uma vez, e idempotência ou deduplicação como alternativa prática.
- Confluent, "Exactly-once Semantics are Possible: Here's How Apache Kafka Does it" — https://www.confluent.io/blog/exactly-once-semantics-are-possible-heres-how-apache-kafka-does-it/ — embasa: produtor idempotente, transações, `read_committed` e limites do escopo da garantia.
- The Paper Trail, "A brief tour of FLP impossibility" — https://www.the-paper-trail.org/post/2008-08-13-a-brief-tour-of-flp-impossibility/ — embasa: processo caído indistinguível de lento em sistema assíncrono.
