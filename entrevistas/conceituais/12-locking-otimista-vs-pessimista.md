---
categoria: conceituais
slug: locking-otimista-vs-pessimista
titulo: "Qual a diferença entre locking otimista e pessimista?"
dificuldade: pleno
frequencia: alta
atlas: [concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/12-transacoes-e-niveis-de-isolamento, apis-e-contratos/11-contrato-de-escrita-e-concorrencia, concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/08-deadlock-livelock-e-starvation, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, design-de-codigo/19-unidade-de-trabalho-e-fronteira-transacional]
---

# Qual a diferença entre locking otimista e pessimista?

## Pergunta

Dois usuários editam o mesmo registro ao mesmo tempo (um pedido, o saldo de uma conta, um documento). Como você evita que um sobrescreva o outro sem perceber? Compare locking otimista e pessimista e diga qual você escolhe.

## Resposta em 30 segundos

No **pessimista** você assume que o conflito é provável: **trava o dado antes de usá-lo** (`SELECT ... FOR UPDATE`), e os outros esperam até a transação terminar. No **otimista** você assume que o conflito é raro: **não trava nada**, lê com um número de versão e, na hora de gravar, só aceita se a versão ainda for a que você leu (`UPDATE ... WHERE id = ? AND versao = ?`); se outro gravou antes, a atualização afeta zero linhas e você **relê e tenta de novo** (ou avisa o usuário). O pessimista evita trabalho perdido, mas custa concorrência, espera e risco de *deadlock*; o otimista maximiza concorrência, mas desperdiça trabalho quando há muito conflito. Minha escolha: **otimista por padrão**, com a versão no próprio dado e nova tentativa limitada, e **pessimista só em pontos quentes** com contenção alta e custo de falha tardia alto, mantendo a transação curta.

## Solução recomendada

**Escolha: controle otimista por coluna de versão como padrão; trava pessimista de linha, curta e com ordem fixa, só onde a contenção medida justifica.**

**1. O problema que os dois resolvem: a atualização perdida.** T1 lê `x = 100`, T2 lê `x = 100`, T2 grava 120 e confirma, T1 grava 130 com base na leitura antiga e confirma: o 120 de T2 sumiu. No artigo clássico de Berenson e colegas isso é o fenômeno P4 (*lost update*), e ele é **possível em READ COMMITTED**; fica impedido em isolamento por *snapshot* (regra do "primeiro a confirmar vence") e em REPEATABLE READ com locks. Ou seja, o nível de isolamento padrão do banco não basta: a aplicação precisa de um mecanismo explícito quando o ciclo ler-pensar-gravar atravessa mais de uma operação.

**2. Pessimista: travar antes.** O padrão descrito por Fowler (*Pessimistic Offline Lock*) exige adquirir o lock antes de usar o dado, de modo que só uma transação de negócio acessa-o por vez; evita conflitos "por completo" e a transação, uma vez iniciada, em geral termina sem ser bloqueada pelo controle de concorrência. No banco relacional:

```sql
BEGIN;
SELECT saldo FROM contas WHERE id = 7 FOR UPDATE;   -- outros que tentarem alterar ou travar esperam
UPDATE contas SET saldo = saldo - 50 WHERE id = 7;
COMMIT;                                             -- libera o lock
```

No PostgreSQL, os locks de linha são mantidos até o fim da transação, bloqueiam **escritores e quem também trava**, mas **não bloqueiam leituras comuns**. Variantes úteis: `NOWAIT` (erro imediato se a linha está travada) e `SKIP LOCKED` (pula linhas travadas; o manual avisa que dá visão inconsistente, adequado para tabelas que funcionam como fila com vários consumidores, não para uso geral).

Cuidados: transações curtas (nunca segurar lock esperando entrada do usuário), **adquirir locks de várias linhas sempre na mesma ordem** e tratar o *deadlock* detectado pelo banco, que aborta uma das transações, com nova tentativa.

**3. Otimista: validar na hora de gravar.** O *Optimistic Offline Lock* de Fowler detecta o conflito pouco antes de confirmar e, havendo conflito, a transação é desfeita; só funciona bem quando conflitos são improváveis. A implementação mais comum (escolha de projeto) é uma coluna de **versão**:

```sql
-- leitura: id=42, versao=7
UPDATE pedidos
   SET status = 'PAGO', versao = versao + 1
 WHERE id = 42 AND versao = 7;
-- linhas afetadas = 1: ninguém mudou desde a leitura
-- linhas afetadas = 0: conflito; relê, reaplica a regra e tenta de novo (ou devolve erro ao usuário)
```

```typescript
async function marcarPago(id: number, tentativas = 3): Promise<void> {
  for (let i = 0; i < tentativas; i++) {
    const pedido = await repo.buscar(id);            // traz a versão lida
    pedido.pagar();                                  // regra de domínio sobre o estado lido
    const atualizados = await repo.salvarSe(pedido, pedido.versaoLida);
    if (atualizados === 1) return;
  }
  throw new Error("409: pedido alterado por outro processo, tente novamente");
}
```

Na API HTTP o mesmo mecanismo existe com `ETag` e `If-Match`: o cliente envia o `ETag` que recebeu no `PUT`; se o recurso mudou, o servidor responde **`412 Precondition Failed`** e o cliente relê, mescla e reenvia. É a proteção contra "colisão no ar" (*mid-air collision*).

**4. Como eu decido (regra única).**
- Comece **otimista**. É o que Fowler sugere tentar primeiro, não prende recurso do banco durante o tempo de reflexão do usuário e escala em leituras.
- Passe para **pessimista** num ponto específico quando (a) a contenção é alta e medida (muitas tentativas falhando no mesmo registro), (b) o custo de perder o trabalho já feito é alto (processamento longo e caro antes da gravação) ou (c) a operação precisa ser serializada de qualquer forma (reserva do último item, geração de número sequencial).
- Se a operação cabe numa única instrução, prefira **instrução atômica condicional**, que dispensa os dois: `UPDATE estoque SET qtd = qtd - 1 WHERE sku = ? AND qtd > 0`.

**5. Em transações longas e entre requisições.** Uma transação de banco não deve ficar aberta enquanto o usuário edita um formulário; os padrões "offline" de Fowler existem exatamente porque uma transação de negócio atravessa várias transações de sistema. O otimista é a escolha natural aqui; o pessimista exige um gerenciador de locks próprio, com expiração, e traz o problema de lock órfão.

**6. Em ambiente distribuído.** Lock de linha só vale dentro de um banco. Para coordenar entre processos e serviços, o pessimista vira lock distribuído (com concessão por tempo e *fencing token*), que é bem mais difícil de acertar; a versão otimista continua funcionando contra o dono do dado e é a primeira opção.

## Exemplo

Edição de um cadastro de produto por vários operadores de uma loja.

- **Otimista**: operador A abre o produto (versão 12), operador B abre o mesmo (versão 12). B altera o preço e salva: `UPDATE ... WHERE id = 9 AND versao = 12` afeta 1 linha, vira versão 13. A altera a descrição e salva com versão 12: afeta 0 linhas. A API responde `409` (ou `412` com `If-Match`); a tela mostra "este produto foi alterado, veja as diferenças" e A escolhe como mesclar. Ninguém sobrescreveu ninguém.
- **Pessimista, onde faz sentido**: o processamento noturno que recalcula o preço de promoções em lote faz `SELECT ... FOR UPDATE SKIP LOCKED` sobre os produtos de um lote, para que vários trabalhadores paralelos peguem lotes diferentes sem esperar uns pelos outros.
- **Instrução atômica**: o decremento de estoque na venda usa `UPDATE ... SET qtd = qtd - 1 WHERE qtd > 0` e verifica se afetou uma linha; sem versão e sem trava explícita.

## Quando usar e quando evitar

- **Otimista**: conflitos raros, muitas leituras, edições longas na interface, APIs HTTP (`ETag`/`If-Match`), sistemas com muitos usuários distintos tocando registros distintos.
- **Evite otimista** quando a taxa de conflito é alta (a maioria das tentativas falha e o *retry* vira tempestade) ou quando refazer o trabalho é caro ou tem efeitos externos que não se repetem.
- **Pessimista**: pontos quentes (contador global, saldo de uma conta muito movimentada, reserva do último item), seções que precisam ser serializadas e filas em tabela (`SKIP LOCKED`).
- **Evite pessimista** em transações longas, esperas por usuário e quando os locks se espalham por muitas linhas: reduz concorrência, aumenta latência de cauda e abre a porta para *deadlocks*.
- **Evite os dois** quando uma instrução atômica, um índice único ou um tipo de dado comutativo (contador incremental) resolve a invariante.

## Pegadinhas

- **"Otimista" não significa "sem trava"** no banco: o `UPDATE ... WHERE versao = ?` ainda toma lock de linha por um instante. A diferença é que **não se segura** esse lock durante o tempo de reflexão.
- **Esquecer de incrementar a versão** (ou de incluí-la no `WHERE`) transforma o mecanismo em enfeite: o conflito passa sem ser detectado.
- **Nível de isolamento não substitui**: em READ COMMITTED a atualização perdida é possível; em níveis com *snapshot* o PostgreSQL falha a transação com erro de serialização (`40001`) e a aplicação precisa **repetir a transação inteira**. Nos dois casos, o código precisa estar preparado para repetir.
- **Retry sem limite e sem *backoff*** sob alta contenção piora o problema; limite as tentativas e devolva erro claro.
- **Ordem de aquisição de locks**: dois processos que travam A→B e B→A geram *deadlock*; padronize a ordem (por exemplo, por id crescente).
- **`SKIP LOCKED` dá visão incompleta**: serve para fila, não para relatório.
- **Lock pessimista sem expiração** (fora do banco) deixa registros presos se o cliente some; use concessão com prazo.
- **Versão por timestamp** pode colidir quando duas escritas caem no mesmo instante ou o relógio muda; contador inteiro é mais seguro (escolha de projeto).
- **Otimista não resolve invariantes entre registros** (ex.: soma de saldos de duas contas): para isso é preciso transação com isolamento adequado, locks ou outra estratégia.

## Follow-ups do entrevistador

- **Como implementar otimista com JPA/ORM?** → Campo de versão mapeado no ORM (em JPA, `@Version`): o ORM inclui a versão no `UPDATE` e lança exceção de lock otimista quando afeta zero linhas; a aplicação trata a exceção.
- **O que acontece sob deadlock?** → O banco detecta e aborta uma das transações; a aplicação repete. Prevenção: ordem consistente de locks e transações curtas.
- **Como fazer isso em uma API REST?** → `ETag` na resposta, `If-Match` no `PUT`/`PATCH`, `412` (ou `409`) quando não confere, e o cliente relê e mescla.
- **E em sistema distribuído, com vários bancos?** → Lock de linha não atravessa bancos; use versão contra o dono do dado e, se for indispensável exclusão mútua, lock distribuído com concessão por tempo e *fencing token*.
- **Qual a relação com event sourcing?** → Eventos por agregado usam concorrência otimista: grava-se com a versão esperada do fluxo e, se outro anexou eventos, a gravação falha e o comando é reavaliado.
- **E o `SELECT FOR UPDATE` em READ COMMITTED?** → Trava as linhas lidas até o fim da transação; quem esperava relê a versão nova da linha após o commit. Em REPEATABLE READ ou SERIALIZABLE, mudança concorrente da linha gera erro de serialização.
- **Como medir qual usar?** → Taxa de conflitos (atualizações com zero linhas afetadas), tempo de espera por lock, deadlocks por minuto e latência de cauda por registro.

## Ligações com o Atlas

- [Controle otimista e pessimista e tratamento de conflito](../../assuntos/concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md): os dois modelos em profundidade e como tratar o conflito.
- [Locks e contenção no banco](../../assuntos/banco-de-dados/13-locks-e-contencao-no-banco.md): locks de linha, espera e diagnóstico de contenção.
- [Transações e níveis de isolamento](../../assuntos/banco-de-dados/12-transacoes-e-niveis-de-isolamento.md): quando o isolamento sozinho previne a atualização perdida.
- [Contrato de escrita e concorrência](../../assuntos/apis-e-contratos/11-contrato-de-escrita-e-concorrencia.md): validador de versão como precondição de escrita na API.
- [Condições de corrida](../../assuntos/concorrencia-e-estado/02-condicoes-de-corrida.md): o problema de fundo.
- [Deadlock, livelock e starvation](../../assuntos/concorrencia-e-estado/08-deadlock-livelock-e-starvation.md): consequências de travar demais e como evitar.
- [Locks distribuídos, leases e fencing tokens](../../assuntos/concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md): pessimismo entre processos.
- [Unidade de trabalho e fronteira transacional](../../assuntos/design-de-codigo/19-unidade-de-trabalho-e-fronteira-transacional.md): onde a versão é verificada no código.

## Referências

**Livros**
- Martin Fowler, *Patterns of Enterprise Application Architecture*, padrões "Optimistic Offline Lock" e "Pessimistic Offline Lock" — https://martinfowler.com/eaaCatalog/optimisticOfflineLock.html — embasa: detecção de conflito no commit, premissa de baixa contenção e quando tentar otimista primeiro.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, "Pessimistic Offline Lock" — https://martinfowler.com/eaaCatalog/pessimisticOfflineLock.html — embasa: adquirir o lock antes de usar o dado, comparação com o otimista e transações de negócio que atravessam várias transações de sistema.

**Artigos/papers**
- Berenson, Bernstein, Gray, Melton, O'Neil e O'Neil, "A Critique of ANSI SQL Isolation Levels" (SIGMOD, 1995) — https://arxiv.org/pdf/cs/0701157 — embasa: definição de atualização perdida (P4), ocorrência em READ COMMITTED e prevenção por "primeiro a confirmar vence".

**Sites/guias de referência**
- PostgreSQL, "Explicit Locking" (locks de linha e deadlocks) — https://www.postgresql.org/docs/current/explicit-locking.html — embasa: `FOR UPDATE`, locks até o fim da transação, escritores bloqueiam escritores e leituras não são bloqueadas, ordem consistente de locks.
- PostgreSQL, "SELECT" (cláusula de bloqueio) — https://www.postgresql.org/docs/current/sql-select.html — embasa: `NOWAIT`, `SKIP LOCKED` e o aviso de visão inconsistente.
- PostgreSQL, "Transaction Isolation" — https://www.postgresql.org/docs/current/transaction-iso.html — embasa: erro de serialização `40001` e repetição da transação em REPEATABLE READ.
- MDN, cabeçalho HTTP `If-Match` — https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match — embasa: `ETag`, `412 Precondition Failed` e proteção contra colisão no ar.
