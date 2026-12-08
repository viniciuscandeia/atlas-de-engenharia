---
categoria: conceituais
slug: niveis-de-isolamento-de-transacao
titulo: "Quais são os níveis de isolamento de transação e que anomalias cada um evita?"
dificuldade: pleno
frequencia: alta
atlas: [banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/11-acesso-a-dados-pela-aplicacao, concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, design-de-codigo/19-unidade-de-trabalho-e-fronteira-transacional, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia]
---

# Quais são os níveis de isolamento de transação e que anomalias cada um evita?

## Pergunta

Cite os níveis de isolamento de transação do SQL, diga que anomalias cada um evita e como você escolhe o nível em um sistema real. O que muda entre bancos como PostgreSQL e MySQL?

## Resposta em 30 segundos

O isolamento define **o que uma transação enxerga das outras que rodam ao mesmo tempo**. O padrão SQL define quatro níveis pelos fenômenos que proíbem: **READ UNCOMMITTED** (permite leitura suja), **READ COMMITTED** (sem leitura suja; leituras podem mudar entre duas consultas), **REPEATABLE READ** (a mesma linha lida duas vezes devolve o mesmo valor; pelo padrão ainda permite fantasmas) e **SERIALIZABLE** (o resultado equivale a executar as transações uma após a outra). Os fenômenos são: leitura suja, leitura não repetível, leitura fantasma e, além do padrão, **atualização perdida** e **write skew** (duas transações leem o mesmo estado, escrevem em linhas diferentes e juntas violam uma regra). Cuidado: os nomes não significam o mesmo em todo banco. No PostgreSQL, READ UNCOMMITTED se comporta como READ COMMITTED e REPEATABLE READ é isolamento por *snapshot*; no InnoDB, o padrão é REPEATABLE READ com *next-key locks*. Minha escolha: **READ COMMITTED por padrão, com proteção explícita nas operações que precisam de mais** (atualização condicional, `SELECT ... FOR UPDATE`, versão otimista), e **SERIALIZABLE com repetição de transação** para regras que envolvem várias linhas, onde write skew é possível.

## Solução recomendada

**Escolha: READ COMMITTED como padrão do serviço; elevar para SERIALIZABLE (ou travar explicitamente) só nas transações cuja invariante depende de várias linhas; toda transação em nível alto precisa ser repetível.**

**1. As anomalias, em uma frase cada.**
- **Escrita suja** (P0): uma transação sobrescreve dado ainda não confirmado de outra. Quase todo banco a proíbe em qualquer nível.
- **Leitura suja** (P1): ler dado que outra transação gravou e **ainda não confirmou** (pode ser desfeito).
- **Leitura não repetível** (P2): ler a mesma linha duas vezes e obter valores diferentes porque outra transação confirmou entre as leituras.
- **Fantasma** (P3): repetir uma consulta por predicado e obter um conjunto diferente de linhas (inserção ou remoção confirmada no meio).
- **Atualização perdida** (P4): T1 lê x, T2 grava x e confirma, T1 grava x com base na leitura antiga; a escrita de T2 some.
- **Leitura inclinada** (*read skew*): ler x, outra transação altera x e y e confirma, ler y e ver um estado incoerente.
- **Write skew**: T1 e T2 leem as mesmas linhas, cada uma grava em uma linha diferente, e juntas violam uma invariante que cada uma, sozinha, respeitaria.

**2. O padrão SQL e a crítica.** O SQL-92 define os níveis assim (proibido ou possível):

| Nível | Leitura suja | Não repetível | Fantasma |
|---|---|---|---|
| READ UNCOMMITTED | possível | possível | possível |
| READ COMMITTED | proibido | possível | possível |
| REPEATABLE READ | proibido | proibido | possível |
| SERIALIZABLE | proibido | proibido | proibido |

O artigo de Berenson e colegas (1995) mostra que essas definições por fenômeno são ambíguas e **incompletas**: não distinguem níveis populares em bancos comerciais e deixam de fora a atualização perdida, a leitura inclinada e o write skew. Por isso, o que o banco **realmente** garante precisa ser lido na documentação dele.

**3. PostgreSQL.** Aceita os quatro nomes, mas implementa três níveis.

| Nível no PostgreSQL | Leitura suja | Não repetível | Fantasma | Anomalia de serialização |
|---|---|---|---|---|
| READ UNCOMMITTED | não ocorre (é READ COMMITTED) | possível | possível | possível |
| READ COMMITTED (padrão) | não ocorre | possível | possível | possível |
| REPEATABLE READ | não ocorre | não ocorre | **não ocorre** (mais forte que o padrão) | possível |
| SERIALIZABLE | não ocorre | não ocorre | não ocorre | não ocorre |

- **READ COMMITTED**: cada **instrução** enxerga um *snapshot* do que estava confirmado quando ela começou; duas instruções da mesma transação podem ver dados diferentes. Num `UPDATE` que encontra linha alterada por transação concorrente, espera-a terminar e **reavalia o `WHERE` sobre a nova versão** da linha.
- **REPEATABLE READ** é isolamento por *snapshot*: todas as consultas da transação veem o mesmo estado. Se tentar alterar linha que outra transação confirmou depois do início, falha com `could not serialize access due to concurrent update` (SQLSTATE `40001`) e a aplicação deve **repetir a transação inteira**. Write skew ainda é possível.
- **SERIALIZABLE** usa SSI (*Serializable Snapshot Isolation*): comporta-se como o REPEATABLE READ, mas monitora dependências de leitura e escrita com *predicate locks* (que não bloqueiam) e aborta uma transação quando detecta padrão perigoso, com o mesmo `40001`. **Toda transação SERIALIZABLE precisa poder ser repetida**; declarar `READ ONLY` quando possível e manter transações curtas reduz falhas.

**4. MySQL/InnoDB.** O padrão é **REPEATABLE READ**.
- Leituras consistentes (`SELECT` comum) usam o *snapshot* estabelecido na primeira leitura. Leituras com trava (`SELECT ... FOR UPDATE/SHARE`), `UPDATE` e `DELETE` enxergam o estado **mais recente confirmado** e tomam locks; em REPEATABLE READ usam **gap locks / next-key locks** para impedir inserções no intervalo varrido. A documentação desaconselha misturar leituras com trava e sem trava na mesma transação, porque os resultados ficam difíceis de raciocinar.
- **READ COMMITTED**: cada leitura consistente tem seu próprio *snapshot*; trava só registros de índice (sem gap locks), então **fantasmas podem ocorrer**; reduz bloqueios e *deadlocks*.
- **READ UNCOMMITTED**: leituras sem trava que podem ver versões antigas ou não confirmadas (leitura suja).
- **SERIALIZABLE**: como REPEATABLE READ, mas, com `autocommit` desligado, converte `SELECT` comum em `SELECT ... FOR SHARE`, bloqueando se outras transações alteraram as linhas.

**5. Como eu escolho (regra de decisão).**
1. **Padrão do serviço: READ COMMITTED.** Boa concorrência, sem leitura suja, e o código de aplicação trata o resto explicitamente.
2. **Atualização perdida** (ler-modificar-gravar): instrução atômica (`SET qtd = qtd - 1 WHERE qtd > 0`), versão otimista ou `SELECT ... FOR UPDATE`. Não dependa do nível para isso.
3. **Relatórios e leituras que precisam de visão coerente** (vários SELECTs que devem bater): REPEATABLE READ somente leitura (snapshot).
4. **Regras que envolvem várias linhas** ("a soma dos saldos não pode ficar negativa", "pelo menos um plantonista", "não sobrepor reservas"): **SERIALIZABLE com repetição**, ou travar explicitamente as linhas do conjunto lido, ou materializar a regra numa restrição (índice único, `EXCLUDE`, `CHECK`).
5. **Nunca** confiar em READ UNCOMMITTED para dados de negócio; só em estimativas aproximadas em bancos que de fato suportem.

**6. Esqueleto de repetição (TypeScript).** Em REPEATABLE READ ou SERIALIZABLE, a repetição é obrigatória, não opcional.

```typescript
async function emTransacaoSerializavel<T>(fn: (tx: Tx) => Promise<T>, maxTentativas = 5): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await db.transaction({ isolationLevel: "serializable" }, fn);
    } catch (e: any) {
      const falhaDeSerializacao = e?.code === "40001"; // PostgreSQL
      if (!falhaDeSerializacao || i >= maxTentativas) throw e;
      await esperar(10 * 2 ** i + Math.random() * 10);  // backoff com jitter
    }
  }
}
```

## Exemplo

Regra de negócio: duas contas conjuntas, `A` e `B`, podem ficar individualmente negativas, desde que `saldo(A) + saldo(B) >= 0`. Ambas começam com 50.

- **Write skew em REPEATABLE READ (snapshot)**: T1 lê A=50 e B=50 (soma 100) e debita 90 de A (grava A=-40). T2 lê os mesmos valores e debita 90 de B (grava B=-40). Cada uma, isolada, respeitaria a regra; como gravam linhas **diferentes**, não há conflito de escrita e as duas confirmam. Soma final: -80. É exatamente o exemplo (A5B) do artigo de Berenson.
- **Com SERIALIZABLE no PostgreSQL**: o SSI detecta a dependência cruzada de leitura e escrita e **aborta uma das duas** com `40001`; a aplicação repete, relê A=-40, B=50 (soma 10) e a segunda operação passa a falhar na regra de negócio.
- **Alternativa sem SERIALIZABLE**: ambas as transações fazem `SELECT ... FOR UPDATE` nas duas linhas (na mesma ordem) antes de decidir; a segunda espera a primeira e relê.
- **Atualização perdida**, caso mais simples: dois `UPDATE saldo = saldo - 10` em READ COMMITTED são seguros porque a expressão é avaliada sobre a versão confirmada mais recente; já ler o saldo, calcular na aplicação e gravar o valor reintroduz o problema.

## Quando usar e quando evitar

- **READ COMMITTED**: padrão para OLTP de uso geral; evite apoiar-se nele para leituras que precisam de coerência entre várias consultas.
- **REPEATABLE READ (snapshot)**: relatórios e leituras analíticas dentro de uma transação; evite para regras multi-linha (write skew continua possível) e lembre-se de repetir em caso de `40001`.
- **SERIALIZABLE**: invariantes entre linhas, transferências e reservas com restrições complexas; evite se a aplicação não sabe repetir transações, se as transações são longas ou se a carga de conflito é muito alta (muitas falhas de serialização).
- **READ UNCOMMITTED**: quase nunca; em PostgreSQL nem existe de verdade (vira READ COMMITTED).
- **Evite resolver tudo subindo o nível**: custo de concorrência e de repetição. Muitas vezes uma restrição no banco, uma instrução atômica ou uma versão resolve mais barato e de forma mais explícita.

## Pegadinhas

- **Os nomes enganam entre bancos.** REPEATABLE READ no PostgreSQL é *snapshot* sem fantasmas; no InnoDB usa locks de intervalo e mistura visão consistente com leituras que enxergam o estado mais recente. Responda "no banco X o nível Y significa...".
- **O padrão SQL é definido por fenômenos e é incompleto**: não menciona atualização perdida nem write skew, e o nível "SERIALIZABLE" só é de fato equivalente à execução serial se o banco o implementar assim.
- **Snapshot isolation não é serializável.** Previne leitura suja, não repetível e atualização perdida ("primeiro a confirmar vence"), mas permite write skew.
- **Em READ COMMITTED, ler-calcular-gravar perde atualizações**; o `UPDATE` com expressão ou `FOR UPDATE` evita.
- **Fantasma é sobre predicados, não linhas existentes**: travar linhas lidas não impede inserção nova que satisfaz o filtro (por isso gap locks no InnoDB e predicate locks no SSI).
- **Falha de serialização não é bug**: `40001` é parte do contrato; sem repetição, o nível alto vira fonte de erros 500.
- **Transações longas em SERIALIZABLE** e varreduras sequenciais elevam falhas (travas de relação inteira no SSI).
- **`SELECT` sem `FOR UPDATE` em REPEATABLE READ do InnoDB** lê o *snapshot*, enquanto `UPDATE` age sobre o estado mais recente: a mesma transação "vê" duas realidades.
- **Isolamento é dentro de um banco**: não cobre transação entre serviços (isso é saga ou outro mecanismo).
- **Mais isolamento não corrige regra de negócio errada**: se a invariante não está modelada (restrição ou lock), nenhum nível salva.

## Follow-ups do entrevistador

- **Qual o padrão do PostgreSQL e do MySQL?** → PostgreSQL: READ COMMITTED. MySQL/InnoDB: REPEATABLE READ.
- **O que é MVCC?** → Controle de concorrência multiversão: o banco guarda versões das linhas e cada transação lê a versão apropriada ao seu *snapshot*, de modo que leitores não bloqueiam escritores. É a base do READ COMMITTED e do isolamento por *snapshot* no PostgreSQL e das leituras consistentes do InnoDB.
- **Como evitar o write skew sem SERIALIZABLE?** → Travar explicitamente o conjunto lido (`FOR UPDATE` na mesma ordem), materializar a regra numa restrição (único, exclusão, `CHECK`) ou criar uma linha "guarda" que todas as transações atualizam, para forçar o conflito de escrita.
- **Como se trata o `40001`?** → Abortar e repetir a transação inteira, com limite de tentativas e *backoff* com *jitter*; na repetição, o novo estado confirmado faz parte do *snapshot*.
- **Leitura fantasma e atualização perdida são a mesma coisa?** → Não: fantasma é conjunto de linhas que muda entre duas consultas por predicado; atualização perdida é sobrescrita de uma escrita confirmada com base em leitura antiga.
- **Isolamento ajuda em sistemas distribuídos?** → Só dentro de cada banco. Entre serviços, use saga, reserva e idempotência.
- **Como testar?** → Testes de concorrência com duas conexões e intercalação controlada (sincronizando passos), repetindo em cada nível suportado; verificar invariantes ao final.

## Ligações com o Atlas

- [Transações e níveis de isolamento](../../assuntos/banco-de-dados/12-transacoes-e-niveis-de-isolamento.md): ACID, anomalias e níveis em profundidade.
- [Locks e contenção no banco](../../assuntos/banco-de-dados/13-locks-e-contencao-no-banco.md): locks de linha, gap locks e deadlocks.
- [Acesso a dados pela aplicação](../../assuntos/banco-de-dados/11-acesso-a-dados-pela-aplicacao.md): onde a transação começa e termina no código.
- [Condições de corrida](../../assuntos/concorrencia-e-estado/02-condicoes-de-corrida.md): o problema de fundo que o isolamento mitiga.
- [Controle otimista e pessimista e tratamento de conflito](../../assuntos/concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md): proteção explícita contra atualização perdida.
- [Unidade de trabalho e fronteira transacional](../../assuntos/design-de-codigo/19-unidade-de-trabalho-e-fronteira-transacional.md): como delimitar e repetir transações.
- [Modelos de consistência](../../assuntos/sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia.md): serializabilidade no espectro de garantias de consistência.

## Referências

**Artigos/papers**
- Hal Berenson, Phil Bernstein, Jim Gray, Jim Melton, Elizabeth O'Neil e Patrick O'Neil, "A Critique of ANSI SQL Isolation Levels" (SIGMOD, 1995) — https://arxiv.org/pdf/cs/0701157 — embasa: ambiguidade das definições do padrão, atualização perdida (P4), leitura inclinada e write skew (A5A, A5B), isolamento por snapshot e o exemplo de soma de saldos.

**Sites/guias de referência**
- PostgreSQL, "Transaction Isolation" — https://www.postgresql.org/docs/current/transaction-iso.html — embasa: tabela de anomalias, três níveis implementados, READ COMMITTED por instrução, REPEATABLE READ como snapshot, SSI, erro `40001` e repetição.
- MySQL, "InnoDB Transaction Isolation Levels" — https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html — embasa: REPEATABLE READ padrão, leituras consistentes versus com trava, gap e next-key locks, READ COMMITTED, READ UNCOMMITTED e SERIALIZABLE.
- Jepsen, "Snapshot Isolation" — https://jepsen.io/consistency/models/snapshot-isolation — embasa: primeiro a confirmar vence, prevenção de atualização perdida e permissão de write skew; SI é mais fraco que serializabilidade.
- nitinkc, guia de entrevistas de microsserviços, "Data consistency" — https://nitinkc.github.io/microservices-interview/interview/04-data-consistency/ — embasa: tabela de níveis versus anomalias, recomendações por tipo de carga e o exemplo de estoque que vira negativo sem controle.
