---
categoria: conceituais
slug: idempotencia
titulo: "O que é idempotência e como garanti-la em APIs e consumidores de mensagens?"
dificuldade: pleno
frequencia: alta
atlas: [resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, apis-e-contratos/12-idempotency-keys, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter]
---

# O que é idempotência e como garanti-la em APIs e consumidores de mensagens?

## Pergunta

O que é idempotência? Como você garante que um pagamento não seja cobrado duas vezes quando o cliente repete a requisição, e como faz o mesmo num consumidor de fila que recebe a mesma mensagem mais de uma vez?

## Resposta em 30 segundos

Uma operação é **idempotente** quando executá-la várias vezes com a mesma entrada tem o mesmo efeito pretendido que executá-la uma só vez. Importa porque em rede **a falha é ambígua**: se o cliente deu timeout, não sabe se o servidor processou ou não, e a única conduta segura é repetir. Em HTTP, `GET`, `PUT` e `DELETE` já são idempotentes por definição; `POST` não, e para ele se usa uma **chave de idempotência** enviada pelo cliente (um identificador único por intenção), que o servidor grava **atomicamente com o efeito** e usa para devolver a resposta original nas repetições. Em consumidores de mensagens, que recebem entrega **pelo-menos-uma-vez**, faz-se o mesmo com um identificador da mensagem numa tabela de deduplicação gravada **na mesma transação** do efeito, ou torna-se a própria operação naturalmente idempotente (upsert, "definir" em vez de "incrementar").

## Solução recomendada

**1. Definir com precisão.** O RFC 9110 define método idempotente como aquele em que várias requisições idênticas têm o mesmo efeito **pretendido** no servidor que uma só. Duas sutilezas: a resposta pode diferir (o segundo `DELETE` devolve 404) e o conceito cobre o que o usuário pediu, não efeitos colaterais como log ou histórico de revisões. A consequência prática no RFC: o cliente pode repetir automaticamente um método idempotente após queda de conexão antes da resposta; **não deve** repetir automaticamente os não idempotentes (como `POST`), a menos que saiba que a requisição é efetivamente idempotente ou que a original nunca foi aplicada.

**2. Classificar a operação.**

| Operação | Idempotente? | Como tornar |
|---|---|---|
| `PUT /contas/42 {email}` (substitui o estado) | sim | nada a fazer |
| `DELETE /pedidos/7` | sim (efeito), resposta pode mudar | tratar 404 na repetição como sucesso |
| `saldo = saldo + 10` | não | trocar por "aplicar transação id X" com unicidade |
| `POST /pagamentos` (cria cobrança) | não | chave de idempotência |
| enviar e-mail de boas-vindas | não | chave por (usuário, tipo) com unicidade antes de enviar |

**3. Chave de idempotência em API (a solução que defendo).** Escolho a chave **gerada pelo cliente**, não derivada de hash do corpo: pedidos idênticos podem ser intencionais (a AWS rejeita derivar o identificador dos parâmetros por esse motivo). Passos, combinando as práticas descritas pela Stripe, pela AWS e pelo rascunho IETF do cabeçalho `Idempotency-Key`:

1. O cliente gera um UUID por **intenção** (um clique de "pagar") e o envia em `Idempotency-Key`. Em toda repetição desse mesmo pedido reenvia **a mesma chave**, com recuo exponencial e *jitter*.
2. O servidor, **na mesma transação de banco do efeito**, insere uma linha `(escopo, chave, impressão digital do corpo, estado)` com restrição de unicidade. A AWS é explícita: gravar o token e executar a mutação precisam ser atômicos (ACID), senão sobra token sem recurso ou recurso sem token.
3. Resultado do `INSERT`:
   - **Novo**: processa, grava a resposta junto da chave e devolve.
   - **Existe e concluído, mesma impressão digital**: devolve a resposta original, semanticamente equivalente (a AWS rejeita responder "já existe", porque o cliente não sabe se foi ele que criou).
   - **Existe e em andamento**: `409 Conflict`, segundo o rascunho do IETF.
   - **Existe com corpo diferente**: erro de validação (`422` no rascunho): chave reutilizada com outra intenção.
4. A chave expira (retenção por tempo ou pela vida do recurso), e o prazo é documentado. O escopo da chave inclui o cliente/tenant, para um cliente não ler o resultado de outro (o rascunho recomenda chaves não previsíveis e busca composta com atributos do cliente).

Esqueleto TypeScript (a camada de acesso é abstrata, o SQL é Postgres):

```ts
interface Tx { query<T>(sql: string, params: unknown[]): Promise<T[]>; }

async function criarPagamento(
  db: { transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> },
  tenant: string, chave: string, corpo: PagamentoReq,
): Promise<{ status: number; body: unknown }> {
  const hash = sha256(canonico(corpo));
  return db.transaction(async (tx) => {
    const ins = await tx.query<{ chave: string }>(
      `INSERT INTO idempotencia (tenant, chave, hash, estado)
       VALUES ($1, $2, $3, 'em_andamento')
       ON CONFLICT (tenant, chave) DO NOTHING RETURNING chave`,
      [tenant, chave, hash],
    );
    if (ins.length === 0) {
      const [r] = await tx.query<{ hash: string; estado: string; resposta: unknown }>(
        `SELECT hash, estado, resposta FROM idempotencia WHERE tenant=$1 AND chave=$2`,
        [tenant, chave],
      );
      if (r.hash !== hash) return { status: 422, body: { erro: "chave reutilizada com outro corpo" } };
      if (r.estado === "em_andamento") return { status: 409, body: { erro: "em andamento" } };
      return { status: 200, body: r.resposta };
    }
    const pagamento = await cobrar(tx, corpo); // efeito, na mesma transação
    await tx.query(
      `UPDATE idempotencia SET estado='concluido', resposta=$3 WHERE tenant=$1 AND chave=$2`,
      [tenant, chave, JSON.stringify(pagamento)],
    );
    return { status: 201, body: pagamento };
  });
}
```

Nota de projeto: se o efeito atravessa um provedor externo (gateway de cartão), a transação local não cobre a chamada externa. Nesse caso grave a intenção primeiro (estado `em_andamento`), chame o gateway **repassando a sua chave como chave de idempotência dele**, e conclua a linha depois; a recuperação de uma queda no meio reexecuta a chamada com a mesma chave. A Stripe descreve a mesma ideia: se o trabalho parcial foi revertido por um banco ACID, a repetição completa é segura; senão o servidor recupera o estado e prossegue.

**4. Consumidor de mensagens.** Brokers com confirmação após o processamento entregam **pelo menos uma vez**: a mensagem pode voltar se a confirmação se perdeu ou o consumidor caiu no meio. O padrão de consumidores concorrentes (Azure Architecture Center) recomenda justamente processar de forma idempotente, também porque a ordem de recebimento não é garantida. Em ordem de preferência:

1. **Naturalmente idempotente**: `UPSERT` por chave de negócio, "definir status = pago", escrita condicional por versão (`UPDATE ... WHERE versao = :v`). Não precisa de tabela extra.
2. **Tabela de mensagens processadas**: na **mesma transação** do efeito, `INSERT INTO processadas (consumidor, mensagem_id)` com chave única; se já existir, descarte e confirme a mensagem. O identificador deve ser estável e vir do produtor (ID do evento), não gerado a cada tentativa.
3. **Efeito externo** (e-mail, chamada a terceiro): reserve primeiro com a chave única, e passe a chave adiante quando o destino aceitar; sem isso, aceite e documente a duplicidade rara.

```ts
async function tratar(msg: { id: string; tipo: string; dados: unknown }, db: Db): Promise<void> {
  await db.transaction(async (tx) => {
    const novo = await tx.query(
      `INSERT INTO processadas (consumidor, mensagem_id) VALUES ('faturamento', $1)
       ON CONFLICT DO NOTHING RETURNING 1`, [msg.id]);
    if (novo.length === 0) return;      // duplicata: só confirma
    await aplicarEfeito(tx, msg);       // mesma transação
  });
  // confirmação (ack) ao broker somente depois do commit
}
```

**5. Quem repete e como.** Idempotência é a **condição** para repetir com segurança; a política de repetição é outra camada: recuo exponencial com *jitter* (a Stripe descreve espera proporcional a 2^n após n falhas, com aleatoriedade para evitar a manada), limite de tentativas e fila de mensagens mortas para o que nunca passa.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as API
    participant D as Banco
    C->>A: POST /pagamentos (Idempotency-Key K)
    A->>D: INSERT chave K (única) + efeito, mesma transação
    D-->>A: commit
    A--xC: resposta perdida (timeout)
    C->>A: repete POST com a mesma chave K
    A->>D: INSERT chave K falha por conflito
    D-->>A: já concluída, resposta guardada
    A-->>C: devolve a resposta original
```

## Exemplo

O cliente móvel envia `POST /pagamentos` de R$ 120,00 com chave `K = 7f3a...`; o servidor cobra e grava a linha de idempotência; a resposta se perde num túnel. O app repete após 1 s, depois 2 s, depois 4 s (com jitter), sempre com `K`. Na primeira repetição que chega, o servidor vê `K` concluída com o mesmo hash e devolve o recibo original: **uma** cobrança, zero surpresa. Se um bug do app mandar `K` com valor R$ 150,00, o hash difere e a API responde erro de validação em vez de devolver o recibo de R$ 120,00.

Lado do consumidor: o evento `PagamentoAprovado` (id `e-981`) chega duas vezes porque o ack do consumidor atrasou além do prazo de visibilidade. A primeira execução insere `e-981` em `processadas` e libera o pedido; a segunda encontra a linha, não faz nada e confirma. Liberar o pedido duas vezes não aconteceu.

## Quando usar e quando evitar

- **Use chave de idempotência** em todo `POST`/`PATCH` que cria dinheiro, pedidos, envios ou qualquer efeito caro de repetir, principalmente se o cliente faz repetição automática (apps móveis, SDKs, gateways, jobs).
- **Use deduplicação no consumidor** sempre que a entrega for pelo-menos-uma-vez, ou seja, quase sempre.
- **Prefira operação naturalmente idempotente** quando o modelo permitir: não gasta armazenamento nem janela de retenção.
- **Evite** tabela de deduplicação sem expiração em fluxo de volume muito alto sem plano de limpeza; use retenção alinhada à janela máxima de reentrega.
- **Evite** achar que "exactly-once" do broker resolve: ele cobre o trecho entre broker e a escrita dele; o efeito colateral externo precisa da sua idempotência.

## Pegadinhas

- **Idempotente não significa "mesma resposta".** Significa mesmo efeito. O segundo `DELETE` pode ser 404; a repetição de um `POST` com chave deve devolver resposta **equivalente**, não "erro, já existe".
- **Chave derivada do hash do corpo** impede pedidos idênticos legítimos (duas passagens de R$ 5 no mesmo minuto) e vaza a mesma chave entre usuários; o cliente deve criar a chave por intenção.
- **Verificar antes de gravar** (`SELECT` e depois `INSERT`) tem corrida: duas requisições concorrentes passam na checagem. A unicidade tem de ser do banco (`UNIQUE` + `ON CONFLICT`).
- **Chave gravada fora da transação do efeito** deixa estados órfãos: chave sem efeito (a repetição devolve sucesso falso) ou efeito sem chave (a repetição duplica).
- **Esquecer o escopo** (tenant ou cliente) deixa um cliente colidir com a chave de outro e ler a resposta alheia.
- **Incremento não é idempotente**; "somar 10" repetido soma 20. Troque por "aplicar a transação T" com T único.
- **Mesma chave, corpo diferente** tem de falhar. Sem impressão digital, a segunda requisição é tratada como duplicata e o cliente acha que a alteração valeu.
- **Repetir sem recuo** (nem jitter) transforma uma lentidão em manada de requisições e piora a falha.
- **Idempotência não é ordenação.** Mensagens fora de ordem ainda exigem versão ou regra de domínio.

## Follow-ups do entrevistador

- **Por que não usar o `POST` com `PUT` e pronto?** → Quando o cliente pode escolher o identificador do recurso, `PUT /pagamentos/{id}` é idempotente por natureza e dispensa a tabela; a chave de idempotência serve quando o servidor gera o identificador ou o efeito não é uma simples substituição de estado.
- **E se a requisição original ainda está rodando quando a repetição chega?** → Devolver 409 (em andamento) e o cliente tenta de novo depois, ou bloquear brevemente e responder com o resultado; o importante é nunca executar duas vezes.
- **Quanto tempo guardar a chave?** → O bastante para cobrir a maior janela de repetição do cliente e de reentrega do broker (ex.: 24 h); a AWS retém pelo tempo de vida do recurso mais um intervalo. Documente a política.
- **Como garantir idempotência se o efeito é uma chamada a terceiro sem suporte a chave?** → Registre a intenção antes, consulte o estado no terceiro antes de repetir (se houver consulta) e aceite reconciliação posterior; sem isso, a duplicidade rara tem de ser decisão consciente.
- **Idempotência e outbox se relacionam?** → Sim: o outbox publica pelo-menos-uma-vez, então o consumidor idempotente fecha o ciclo; juntos dão efeito exatamente-uma-vez no resultado, sem que o transporte garanta isso.
- **Como testar?** → Teste de propriedade: aplique a mesma mensagem ou requisição N vezes, em ordens e concorrências diferentes, e afirme que o estado final é igual ao de uma aplicação.
- **Por que o cliente não deveria repetir `POST` sozinho?** → Porque, sem chave, o RFC 9110 diz que repetir método não idempotente pode duplicar o efeito; só se repete com a garantia de chave ou prova de que a original não foi aplicada.

## Ligações com o Atlas

- [Idempotência: conceito](../../assuntos/resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md): definição, operações naturalmente idempotentes e por que a repetição segura é pré-requisito de resiliência.
- [Chaves de idempotência](../../assuntos/apis-e-contratos/12-idempotency-keys.md): o contrato de API com cabeçalho, escopo, expiração e respostas esperadas.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): tabela de mensagens processadas e janelas de deduplicação.
- [Semânticas de entrega e confirmação](../../assuntos/mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao.md): por que a entrega é pelo-menos-uma-vez e o que o ack significa.
- [A ilusão do exactly-once](../../assuntos/sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md): efeito exatamente-uma-vez como entrega pelo-menos-uma-vez mais idempotência.
- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): publicar eventos com atomicidade em relação ao estado.
- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): a política de repetição que a idempotência torna segura.

## Referências

**Livros**
- Martin Kleppmann, *Designing Data-Intensive Applications* (tratamento de entrega e efeitos exatamente-uma-vez) — https://dataintensive.net/ — embasa: referência de leitura sobre o tema (a página consultada só descreve o livro; o raciocínio acima vem das fontes abaixo).

**Artigos/papers**
- IETF, "The Idempotency-Key HTTP Header Field" (Internet-Draft, HTTPAPI) — https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ — embasa: unicidade da chave, impressão digital do corpo, 409 em andamento, 422 para corpo diferente, 400 sem chave e expiração.
- IETF, RFC 9110, seção 9.2.2 "Idempotent Methods" — https://www.rfc-editor.org/rfc/rfc9110#section-9.2.2 — embasa: definição de método idempotente, quais métodos são e a regra de repetição automática.

**Blogs**
- Stripe, blog de engenharia, "Designing robust and predictable APIs with idempotency" — https://stripe.com/blog/idempotency — embasa: chave por operação no cabeçalho, resposta guardada, repetição com recuo exponencial e jitter, recuperação de falha no meio.
- Amazon Builders' Library, "Making retries safe with idempotent APIs" — https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/ — embasa: token do cliente, resposta semanticamente equivalente, erro para parâmetros diferentes e gravação atômica do token com a mutação.

**Sites/guias de referência**
- Azure Architecture Center, "Competing Consumers pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/competing-consumers — embasa: entrega pelo-menos-uma-vez, ordem não garantida e recomendação de processar mensagens de forma idempotente.
