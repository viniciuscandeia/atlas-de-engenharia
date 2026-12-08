---
categoria: casos-reais
slug: stripe-idempotency-keys
titulo: "Como o Stripe evita cobrança duplicada com chaves de idempotência"
empresa: "Stripe"
ano: 2017
dificuldade: pleno
frequencia: alta
atlas: [apis-e-contratos/12-idempotency-keys, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao]
---

# Como o Stripe evita cobrança duplicada com chaves de idempotência

## Contexto e escala

O Stripe é uma plataforma de pagamentos com API HTTP. O post de engenharia do Stripe sobre idempotência (2017, segundo os metadados do repositório; a data não aparece no texto aberto) trata de um problema de qualquer API que muda estado pela rede: o cliente chama, a conexão cai e ele não sabe o que aconteceu. O post não traz números de escala.

## O problema

O post lista três falhas: (1) a conexão falha antes de chegar ao servidor; (2) a chamada falha no meio do trabalho do servidor, deixando a operação em limbo; (3) a chamada tem sucesso, mas a conexão cai antes de o cliente receber a resposta. Nos dois últimos casos o cliente não sabe se repetir é seguro. O post chama isso de **falha ambígua**. Numa cobrança, repetir sem cuidado pode cobrar duas vezes; não repetir pode deixar a cobrança sem acontecer.

## Por que a solução óbvia falhou

**Solução óbvia 1: não repetir.** O cliente fica sem saber o resultado e a consistência depende de intervenção manual.

**Solução óbvia 2: repetir e torcer.** `PUT` e `DELETE` são idempotentes por especificação em HTTP (o post exemplifica com `PUT` de um registro DNS: o duplicado é ignorado e o servidor devolve sucesso), mas `POST`, como criar uma cobrança, não é: cada repetição gera novo efeito. Sem um identificador da operação, o servidor não consegue distinguir "repetição da mesma intenção" de "nova intenção igual".

**Solução óbvia 3: repetir imediatamente em loop.** Clientes sincronizados que repetem juntos sobrecarregam um servidor que está tentando se recuperar (thundering herd). Por isso o post exige backoff e jitter. Um texto da AWS mostra a amplificação: numa pilha de cinco camadas com três tentativas por camada, a carga no banco pode subir 243 vezes (3^5); a AWS é outra empresa, o número é só ordem de grandeza do risco.

## Solução recomendada

O que o Stripe faz, segundo o post:

1. **Chave de idempotência.** O cliente gera um ID único por operação e o envia com o payload; o Stripe aceita no header `Idempotency-Key` em endpoints mutantes (`POST`). O servidor correlaciona o ID ao estado da requisição, e a repetição reutiliza o mesmo ID.
2. **Comportamento por tipo de falha.** Falha de conexão: o servidor vê o ID pela primeira vez e processa normalmente. Falha no meio: o servidor retoma o trabalho; se um banco ACID desfez a operação parcial, repetir inteira é seguro, senão o servidor recupera o estado e continua (o post diz que depende da implementação). Falha na resposta: a operação já teve sucesso, então o servidor devolve o resultado em cache do sucesso original em vez de executar de novo.
3. **Cliente que repete até ter sucesso verificável**, com espera exponencial: uma espera inicial curta e depois proporcional a 2^n, em que n é o número de falhas até então, mais **jitter** aleatório em cada espera. A biblioteca Ruby do Stripe repete automaticamente com chave de idempotência, backoff crescente e jitter.
4. **Princípios declarados:** consistente (clientes repetem operações remotas falhas), seguro (idempotência e chaves evitam efeito duplicado) e responsável (backoff e jitter não sobrecarregam servidor degradado).

A documentação atual da API do Stripe acrescenta detalhes que o post não traz: para a API v1, o Stripe guarda o código de status e o corpo da primeira requisição com a chave depois que a execução do endpoint começa, e repetições com a mesma chave devolvem a resposta salva, inclusive erros 500; as chaves têm até 255 caracteres, podem ser removidas depois de 24 horas, e a camada compara os parâmetros recebidos com os da requisição original e dá erro se diferirem; falhas de validação ou conflito com requisição concorrente em execução não salvam resultado e podem ser repetidas.

Como o Stripe armazena e recupera estado por dentro não está no post. Um desenho de referência publicado em blog pessoal (brandur.org) usa uma tabela `idempotency_keys` no Postgres com índice único em `(user_id, chave)`, marca `locked_at` (outra requisição concorrente com chave travada recebe 409), `recovery_point` com a última etapa concluída, **fases atômicas** (cada fase é uma transação que termina antes de qualquer chamada externa) e a resposta final guardada na chave. Isso é um desenho do autor, não a descrição da implementação do Stripe; use como modelo, não como fato sobre a empresa.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant API as API
    participant ST as Armazém de chaves
    participant PAY as Efeito (cobrança)

    C->>API: POST /charges + Idempotency-Key K
    API->>ST: K existe?
    ST-->>API: não (cria registro, trava)
    API->>PAY: cobra
    PAY-->>API: ok
    API->>ST: guarda resposta de K
    API--xC: resposta perdida (conexão cai)

    Note over C: espera 2^n com jitter
    C->>API: POST /charges + Idempotency-Key K
    API->>ST: K existe?
    ST-->>API: sim, com resposta salva
    API-->>C: devolve a mesma resposta (sem nova cobrança)
```

## Resultados

O post não traz ganhos medidos: nenhum número de cobranças duplicadas evitadas, taxa de retry ou latência. O resultado que ele afirma é qualitativo: com chave de idempotência e retry com backoff e jitter, o cliente pode repetir até ter sucesso verificável sem duplicar o efeito.

## Lição reaproveitável

Padrão: **identificador de operação gerado pelo cliente + resposta guardada no servidor + retry com backoff exponencial e jitter**.

1. Em qualquer operação não idempotente por natureza que atravesse a rede, a falha ambígua é inevitável; o remédio é tornar a operação idempotente com uma chave escolhida pelo cliente, que sobrevive à repetição.
2. Guarde o resultado associado à chave, não só "já vi": a repetição deve receber a mesma resposta.
3. Compare os parâmetros da repetição com os do original e rejeite se diferirem, para detectar uso incorreto da chave.
4. Quem repete precisa de backoff e jitter, e idealmente repete em um único ponto da pilha, para não amplificar carga.
5. Se o seu fluxo chama um serviço externo, repasse uma chave derivada para ele também.

**Quando aplicar:** `POST` com efeito colateral caro ou irreversível (pagamento, criação de pedido, envio de e-mail, transferência).

**Quando não aplicar:** `GET`, `PUT` e `DELETE`, já idempotentes por definição (o Stripe diz que enviar chave neles não tem efeito); operações cujo efeito repetido é inofensivo; e armazenamento sem transações, em que manter a chave e o efeito atômicos é difícil (observação do desenho de Brandur, que não vale para o Stripe).

## Como usar numa entrevista

Cite em: "projete um sistema de pagamentos", "como evitar cobrança duplicada", "o que é idempotência e como implementar em API", "retry seguro" e "o que fazer quando o timeout não diz se a operação aconteceu".

Frase pronta: "Eu faria o cliente gerar uma chave de idempotência por operação e mandar no header. O servidor guarda a resposta associada à chave; se a conexão cair depois do sucesso, a repetição recebe o resultado salvo em vez de cobrar de novo. O cliente repete com backoff exponencial e jitter, como o Stripe documenta, e o servidor rejeita a mesma chave com parâmetros diferentes."

Aprofundamentos que o entrevistador pode puxar: como tratar duas requisições concorrentes com a mesma chave; por quanto tempo guardar chaves (o Stripe v1 pode remover depois de 24 horas); o que fazer se o servidor cai no meio da operação (fases atômicas, ponto de recuperação, chave derivada para o provedor externo); por que retry em várias camadas é perigoso.

## Ligações com o Atlas

- [Idempotency keys](../../assuntos/apis-e-contratos/12-idempotency-keys.md): o contrato da chave na API, escopo, expiração e conflito de parâmetros.
- [Idempotência (conceito)](../../assuntos/resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md): por que `POST` precisa de ajuda e `PUT` não.
- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): a política do lado do cliente e amplificação de carga.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): a mesma ideia do lado de filas.
- Perguntas relacionadas: [Idempotência](../conceituais/03-idempotencia.md), [Cobrança duplicada no pagamento](../incidentes/05-cobranca-duplicada-no-pagamento.md), [Tempestade de retries](../incidentes/12-tempestade-de-retries.md), [Sistema de pagamentos](../system-design/05-sistema-de-pagamentos.md).

## Referências

**Blogs**
- Stripe, post de engenharia sobre idempotência — https://stripe.com/blog/idempotency — embasa: falhas ambíguas, chave de idempotência, comportamento por tipo de falha, backoff exponencial e jitter (fonte primária da empresa)
- Brandur, post sobre chaves de idempotência em Postgres — https://brandur.org/idempotency-keys — embasa: desenho de referência com tabela de chaves, `locked_at`, ponto de recuperação e fases atômicas (blog pessoal; não é a descrição oficial do Stripe)
- Amazon Builders' Library, *Timeouts, retries and backoff with jitter* — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: amplificação de retries (243 vezes em cinco camadas com três tentativas), jitter e idempotência como pré-condição de retry (a URL antiga em aws.amazon.com redireciona para esta)

**Sites/guias de referência**
- Stripe, *Idempotent requests* (documentação da API) — https://docs.stripe.com/api/idempotent_requests — embasa: resposta salva inclusive para erros 500, limite de 255 caracteres, remoção após 24 horas, comparação de parâmetros e `POST` aceitando chave (fonte primária da empresa)
