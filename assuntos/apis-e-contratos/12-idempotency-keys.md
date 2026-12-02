---
assunto: apis-e-contratos
topico: 12-idempotency-keys
resumo: "Contrato que torna seguras as retentativas de operações não idempotentes: chave do cliente, escopo, impressão digital, reprodução da resposta, concorrência, retenção e atomicidade com o efeito de negócio."
quando_ler: "ao projetar uma operação de escrita não idempotente (criação, cobrança, transferência, disparo) que o cliente pode precisar repetir após timeout ou falha de rede"
relacionados: [apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/10-formato-de-erro, apis-e-contratos/11-contrato-de-escrita-e-concorrencia, apis-e-contratos/13-operacoes-de-longa-duracao, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/21-design-de-sdk]
---
# Idempotency keys

## Conceitos

**Problema.** O cliente envia uma escrita não idempotente e não recebe resposta (timeout, conexão cortada, falha no caminho de volta). Ele não sabe se o efeito ocorreu. Repetir pode duplicar o efeito; não repetir pode perdê-lo. A chave de idempotência é o contrato que permite repetir com segurança: o cliente anexa um identificador à requisição, e o servidor garante que, para aquele identificador, o efeito de negócio acontece no máximo uma vez e que toda repetição recebe um resultado equivalente ao da primeira execução.

**O que este tópico não explica.** O conceito de idempotência, retentativas, backoff e jitter estão em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/) e no tópico de fundamentos ([01](./01-fundamentos-de-design-de-api-e-contrato.md)). A deduplicação de mensagens por consumidores está em [../mensageria-e-processamento-assincrono/](../mensageria-e-processamento-assincrono/). A ilusão do exactly-once está em [../sistemas-distribuidos-e-consistencia/](../sistemas-distribuidos-e-consistencia/). Aqui se trata só do mecanismo no contrato da API.

**Componentes do mecanismo.**

- **Chave**: valor opaco gerado pelo cliente, um por intenção de operação (não por tentativa). Toda tentativa da mesma intenção reutiliza a mesma chave.
- **Escopo**: o espaço em que a chave é única. Normalmente (cliente autenticado, operação, chave). Chaves de clientes distintos nunca colidem.
- **Impressão digital (fingerprint)**: resumo canônico dos parâmetros da requisição original, guardado junto à chave. Detecta reuso da chave com conteúdo diferente (bug do cliente).
- **Registro da chave**: linha durável com escopo, chave, impressão digital, estado (`em_processamento`, `concluida`), momento do bloqueio, resposta gravada e prazo de expiração.
- **Reprodução**: numa repetição de chave já concluída, o servidor devolve a resposta gravada (status e corpo) sem reexecutar o efeito.
- **Janela de retenção**: por quanto tempo o registro existe. Depois dela, a chave é tratada como nova.

**Ciclo de vida de um registro.**

```
(inexistente) --reserva atômica--> em_processamento --efeito + gravação da resposta (atômicos)--> concluida --expiração--> (removida)
                                         |
                                         +-- falha antes de qualquer efeito / erro transitório --> liberada (nova tentativa permitida)
```

**Duas escolhas de desenho para a identidade da repetição.**

1. *Chave genérica por requisição* (cabeçalho): vale para qualquer operação de escrita, o servidor mantém uma camada comum de deduplicação.
2. *Identificador escolhido pelo cliente no próprio recurso ou no campo de identificação da requisição*: o cliente nomeia o recurso (ou envia um identificador de requisição no corpo) e a unicidade vira restrição do domínio. É mais simples quando o recurso tem identidade natural, e ver "Decisões".

**Semântica da resposta na repetição.** Dominante: a repetição devolve uma resposta de mesmo significado que a primeira execução bem-sucedida, não um erro de "já existe". Um erro de "já existe" deixa o cliente sem saber se foi ele quem criou. Quando uma resposta idêntica deixou de ser viável (o recurso mudou ou foi removido), é aceitável devolver o estado atual do recurso, desde que o contrato diga isso.

## Regras

1. **DEVE** ser o cliente a gerar a chave, uma por intenção de operação, e reutilizá-la em todas as tentativas daquela intenção. Porque: o servidor não tem como saber que duas requisições são "a mesma" sem um identificador estável escolhido por quem decide repetir.
2. **DEVE** gerar chaves com entropia suficiente (identificador aleatório universalmente único) e **NÃO DEVE** derivá-las de dados sensíveis ou previsíveis (e-mail, documento, contador). Porque: colisão entre intenções distintas faz o servidor reproduzir o resultado errado; chave previsível vaza ou colide entre clientes.
3. **DEVE** o servidor definir e publicar o formato da chave (comprimento máximo, alfabeto) e validá-lo antes de qualquer processamento, respondendo 400 em chave malformada ou ausente quando a operação a exige. Porque: entrada livre vira vetor de abuso e de armazenamento ilimitado.
4. **DEVE** escopar a chave pelo menos por cliente autenticado (e, quando fizer sentido, pela operação ou rota). A busca no armazenamento usa chave composta (cliente + chave), nunca a chave isolada. Porque: com chaves de baixa entropia, uma busca só pela chave expõe o resultado de um cliente a outro.
5. **DEVE** guardar a impressão digital dos parâmetros junto à chave e, se a chave voltar com impressão diferente, **DEVE** rejeitar a requisição com erro de validação (422 é o código recomendado pelo rascunho de padronização; 409 aparece em implementações de mercado) sem reproduzir a resposta original e sem executar nada. Porque: reuso com conteúdo diferente é bug do cliente; reproduzir a resposta antiga esconde que a nova intenção foi ignorada.
6. **DEVE** definir qual parte da requisição entra na impressão digital (corpo canônico, parâmetros de caminho e consulta relevantes) e documentar. Campos fora dela são ignorados na comparação. Porque: impressão digital parcial não detecta divergência no que ficou de fora.
7. **DEVE** comparar a impressão digital sobre a forma canônica (ordem de campos, espaços e valores padrão normalizados), não sobre os bytes brutos. Porque: reserialização por SDK ou proxy muda os bytes sem mudar a intenção e geraria falsos conflitos.
8. **DEVE** reservar a chave de forma atômica antes de qualquer efeito, usando restrição de unicidade no armazenamento durável sobre (escopo, chave). Quem perde a corrida não executa o efeito. Porque: verificar-depois-inserir sem restrição deixa duas requisições concorrentes passarem.
9. **DEVE** tratar a requisição que chega com a chave ainda em processamento como conflito recuperável: responder 409 (ou equivalente do contrato) sem executar e sem gravar resultado, orientando o cliente a repetir depois. Porque: o servidor ainda não tem resultado a reproduzir, e executar de novo duplicaria o efeito.
10. **DEVE** atribuir ao bloqueio "em processamento" um prazo de expiração (lease), de modo que o trabalhador que morreu no meio não bloqueie a chave para sempre. Quando o prazo vence, outra tentativa assume. Porque: sem lease, queda do processo vira chave presa.
11. **DEVE** gravar o registro da chave, o efeito de negócio e a resposta final na mesma transação atômica do armazenamento (tudo ou nada). Porque: chave gravada sem efeito faz o cliente receber sucesso falso (ou erro permanente) para algo que não aconteceu; efeito sem chave permite duplicação na repetição.
12. **DEVE** gravar e reproduzir apenas resultados determinados após o início da execução do efeito: sucesso e falhas de negócio definitivas (recusa, regra violada). **DEVE** liberar a chave, sem gravar resposta, em falha de validação, conflito de concorrência, limite de taxa ou erro transitório antes de qualquer efeito. Porque: o primeiro grupo é o veredito da intenção; o segundo não decidiu nada e a repetição deve poder ter sucesso.
13. **DEVE** documentar, no contrato, a tabela de quais códigos de erro são gravados (reproduzidos) e quais liberam nova tentativa, e a ação esperada do cliente em cada um. Porque: sem isso o cliente não distingue "repita a mesma chave" de "corrija e use chave nova".
14. **DEVE** definir e publicar a janela de retenção e o comportamento após a expiração (chave tratada como nova). A janela deve ser maior que o maior intervalo de retentativa do cliente mais folga operacional. Porque: janela menor que a política de retentativa reabre a duplicação.
15. **DEVERIA** usar janelas na ordem de horas a dias para operações financeiras e de criação (a literatura cita 24 h como limpeza mínima e 72 h como folga para consertar e repetir após um fim de semana), e janelas curtas (minutos) apenas para operações baratas e de baixo risco. Porque: retenção ilimitada consome armazenamento e aumenta risco de colisão com chaves futuras.
16. **DEVERIA** devolver, na repetição, a resposta gravada com sinalização de que é reprodução (cabeçalho informativo), mantendo o mesmo status e corpo. Porque: facilita depuração e métricas sem alterar o contrato do corpo.
17. **DEVE** executar os efeitos externos (chamadas a terceiros, e-mails, publicações) com chave própria derivada da chave local quando o terceiro a suporta, ou registrá-los de forma transacional para execução posterior (saída transacional). Porque: o efeito externo não participa da transação local e uma queda entre ele e o commit o duplicaria na repetição.
18. **DEVE** decompor operações com vários efeitos externos em fases, cada fase com um ponto de recuperação gravado na mesma transação dos efeitos locais da fase; a repetição retoma do último ponto, não do início. Porque: refazer do início repete efeitos externos já realizados.
19. **DEVE** exigir a chave nas operações não idempotentes de alto impacto (cobrança, transferência, criação com efeito externo) e **PODE** deixá-la opcional nas demais. Porque: chave opcional em operação crítica deixa o cliente sem proteção por esquecimento.
20. **EVITAR** chave em operações idempotentes por natureza (leitura, substituição completa, remoção). Porque: não adiciona garantia e acrescenta armazenamento e superfície de erro.
21. **EVITAR** deduplicar por hash dos parâmetros em vez de chave do cliente. Porque: pedidos idênticos legítimos (duas unidades iguais) seriam fundidos indevidamente.
22. **EVITAR** guardar a chave em cache em memória volátil como única fonte de verdade. Porque: perda do cache ou reinício dissolve a garantia justamente no cenário de falha que ela cobre.
23. **DEVERIA** fazer o SDK oficial gerar a chave automaticamente uma vez por chamada lógica e reutilizá-la nas retentativas automáticas ([21](./21-design-de-sdk.md)). Porque: o cliente típico não implementa o protocolo corretamente à mão.
24. **DEVE** expor métricas de reproduções, conflitos de concorrência, divergências de impressão digital e locks expirados. Porque: reproduções frequentes indicam timeouts mal calibrados no cliente; divergências indicam bug de integração.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Operação de criação em que o cliente pode nomear o recurso (identidade natural, ex.: código de pedido do cliente) | Use identificador escolhido pelo cliente com unicidade no domínio; repetição devolve o recurso existente | Use chave de idempotência por requisição |
| Escrita arbitrária sem identidade natural (cobrança, envio, ação de comando) | Chave de idempotência por requisição, obrigatória | Considere tornar a operação idempotente pelo desenho ([11](./11-contrato-de-escrita-e-concorrencia.md)) |
| Atualização de recurso existente com risco de sobrescrita concorrente | Requisição condicional com validador de versão ([11](./11-contrato-de-escrita-e-concorrencia.md)) | Chave, se a atualização for um comando incremental (somar saldo) |
| Substituição completa ou remoção | Sem chave; idempotente pelo método | — |
| Chave repetida, registro concluído, mesma impressão digital | Reproduzir status e corpo gravados | — |
| Chave repetida, mesma impressão digital, em processamento | 409 sem executar; cliente repete depois com a mesma chave | Se o lease expirou, assumir e continuar a partir do ponto de recuperação |
| Chave repetida, impressão digital diferente | 422 sem executar e sem reproduzir | — |
| Chave ausente em operação que a exige | 400 com link para a documentação | — |
| Erro de validação, limite de taxa ou conflito de concorrência antes do efeito | Liberar a chave sem gravar resposta; cliente corrige ou repete | — |
| Erro de negócio definitivo (recusa, regra violada) após o início | Gravar e reproduzir | — |
| Erro inesperado do servidor depois de efeitos parciais | Manter o registro no último ponto de recuperação; um completador retoma; cliente recebe o mesmo estado ao repetir | Se não houver pontos de recuperação, tratar como falha permanente gravada (só se o efeito parcial não puder ser repetido) |
| Operação demorada que não cabe numa requisição | Combine com operação de longa duração ([13](./13-operacoes-de-longa-duracao.md)): a chave protege a criação da operação | — |
| Armazenamento sem transações atômicas | Não prometa a garantia; use identificador natural com unicidade ou reduza o escopo a operações de um só efeito | — |

> Nota (posição minoritária): o rascunho de padronização do cabeçalho trata a impressão digital como opcional (MAY) e recomenda 422 na divergência, e 409 só na concorrência. Uma implementação de mercado usa 409 também na divergência de parâmetros, e outra grava e reproduz até respostas 500 na versão antiga da API, enquanto versão nova da mesma API passou a retomar e completar a operação em vez de reproduzir a falha. A posição dominante adotada aqui: impressão digital sempre que possível, 422 na divergência, 409 na concorrência, e falhas transitórias não gravadas.

> Nota (posição minoritária): o guia de identificação de requisições do Google trata o identificador como campo opcional da requisição, com janela "razoável" à escolha do serviço e sem especificar comparação de conteúdo. É a variante "identificador no corpo"; vale para APIs orientadas a recursos que já têm campo de identificação, e deixa a divergência de conteúdo sem contrato.

## Checklist

**Ao planejar**

- [ ] Listei as operações não idempotentes e marquei quais exigem chave (obrigatória) e quais a aceitam (opcional).
- [ ] Verifiquei se o recurso tem identidade natural que dispense chave genérica.
- [ ] Defini formato, comprimento máximo e alfabeto da chave e o escopo (cliente, operação).
- [ ] Defini a impressão digital: campos incluídos, forma canônica e algoritmo.
- [ ] Defini a janela de retenção a partir da maior retentativa dos clientes, e o que acontece após a expiração.
- [ ] Escolhi o armazenamento durável com restrição de unicidade e transação que envolva o efeito de negócio.
- [ ] Mapeei cada efeito externo da operação e decidi: chave derivada, saída transacional ou ponto de recuperação.
- [ ] Defini a tabela de erros: gravados versus liberados, com status e ação do cliente.
- [ ] Defini lease do bloqueio e o completador de operações abandonadas.
- [ ] Decidi o que acontece com a chave quando a operação é cancelada ou o recurso é removido.

**Ao revisar**

- [ ] A reserva da chave é uma operação atômica, não verificar-e-inserir.
- [ ] Registro da chave, efeito e resposta final estão na mesma transação.
- [ ] Segunda requisição concorrente com a mesma chave não executa o efeito.
- [ ] Mesma chave com corpo diferente gera erro, nunca reprodução.
- [ ] Erros de validação e conflito não ficam gravados e permitem repetir.
- [ ] A busca usa (cliente, chave), e não a chave sozinha.
- [ ] Existe teste que mata o processo entre cada fase e repete a requisição.
- [ ] Existe teste de concorrência com N requisições simultâneas e a mesma chave, com um único efeito observável.
- [ ] A rotina de expiração remove registros sem apagar os recursos criados.
- [ ] A documentação do contrato publica formato, retenção, erros e semântica da reprodução.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duas cobranças ou dois pedidos com a mesma intenção após timeout | Exigir chave, reserva atômica e efeito na mesma transação do registro |
| Cliente gera chave nova a cada tentativa (inclusive no laço de retentativa) | Gerar a chave uma vez por intenção, antes da primeira tentativa; SDK faz isso por padrão |
| Chave derivada do e-mail, do documento ou de contador | Identificador aleatório com entropia suficiente |
| Servidor busca só pela chave, sem o cliente | Chave composta (cliente + chave) |
| Resposta 200 reproduzida para chave com corpo diferente | Impressão digital e 422 na divergência |
| Verificação "existe? se não, executa" sem restrição de unicidade | Restrição de unicidade em (escopo, chave) e inserção como reserva |
| Segunda requisição concorrente espera ou executa em paralelo | 409 imediato; ou espera limitada, nunca execução dupla |
| Chave presa em "em processamento" após queda do processo | Lease com expiração e retomada |
| Erro de validação gravado: a repetição corrigida devolve o mesmo erro | Liberar a chave sem gravar |
| Erro transitório ou 5xx gravado como veredito final | Liberar ou retomar; gravar só resultado determinado |
| Efeito externo executado antes do commit local sem chave própria | Chave derivada para o terceiro ou saída transacional; pontos de recuperação |
| Chave registrada, efeito não criado (ou o inverso) | Mesma transação para ambos |
| Retenção menor que a janela de retentativa do cliente | Alongar a retenção ou encurtar a política de retentativa |
| Retenção infinita sem expiração | Janela publicada e rotina de expiração |
| Deduplicação por hash dos parâmetros | Chave do cliente; hash só como impressão digital para detectar divergência |
| Chave exigida em leitura ou em remoção | Remover a exigência: operações idempotentes dispensam a chave |
| Reprodução devolve erro "já existe" em vez do resultado original | Reproduzir resposta equivalente à primeira |
| Cache volátil como única fonte da chave | Armazenamento durável |
| Contrato não diz quais erros liberam nova tentativa | Publicar a tabela de erros e a ação do cliente |

## Exemplo agnóstico

Esquema neutro do registro (SQL padrão):

```sql
CREATE TABLE registro_idempotencia (
  id_cliente         TEXT        NOT NULL,
  chave              TEXT        NOT NULL,
  impressao_digital  TEXT        NOT NULL,   -- hash da forma canônica dos parâmetros
  ponto_recuperacao  TEXT        NOT NULL,   -- 'iniciada' | 'fase_1' | ... | 'concluida'
  bloqueado_ate      TIMESTAMP,              -- lease; NULL = livre
  status_resposta    INTEGER,                -- preenchido só em 'concluida'
  corpo_resposta     TEXT,
  criado_em          TIMESTAMP   NOT NULL,
  expira_em          TIMESTAMP   NOT NULL,
  PRIMARY KEY (id_cliente, chave)            -- unicidade = reserva atômica
);
```

Pseudocódigo do servidor:

```
função tratar(requisição, id_cliente):
    chave = requisição.chave_idempotencia
    se chave inválida ou ausente (operação exige): retornar erro(400)

    impressao = hash(canonicalizar(requisição.parametros))

    // 1. reserva atômica
    transação:
        reg = ler(id_cliente, chave) com trava de linha
        se reg não existe ou reg.expira_em < agora:
            inserir(id_cliente, chave, impressao, 'iniciada',
                    bloqueado_ate = agora + LEASE, expira_em = agora + RETENCAO)
        senão:
            se reg.impressao_digital != impressao: retornar erro(422)
            se reg.ponto_recuperacao == 'concluida':
                retornar resposta_gravada(reg)            // reprodução
            se reg.bloqueado_ate > agora: retornar erro(409)  // em processamento
            atualizar(reg, bloqueado_ate = agora + LEASE)     // lease vencido: assume

    // 2. fases; cada fase é uma transação com o próprio ponto de recuperação
    tentar:
        enquanto reg.ponto_recuperacao != 'concluida':
            resultado = executar_fase(reg)     // retorna Continua | Avanca(ponto) | Resposta(status, corpo)
            transação:
                aplicar_efeitos_locais(resultado)
                se resultado é Avanca:   atualizar(reg, ponto_recuperacao = resultado.ponto)
                se resultado é Resposta: atualizar(reg, 'concluida',
                                                   status_resposta, corpo_resposta, bloqueado_ate = NULL)
    exceto ErroDeValidacao, ConflitoDeConcorrencia, LimiteDeTaxa:
        liberar(reg)               // bloqueado_ate = NULL; se nenhum efeito ocorreu, apagar o registro
        retornar erro mapeado      // não gravado: o cliente pode repetir
    exceto ErroInesperado:
        liberar(reg)               // mantém o último ponto; completador ou nova tentativa retoma
        retornar erro(500)

    retornar resposta_gravada(reg)

função executar_fase(reg) para uma operação com efeito externo:
    'iniciada'  -> cria localmente o pedido; Avanca('pedido_criado')
    'pedido_criado' -> chama o terceiro com chave_externa = derivar(reg.chave, 'cobranca');
                       Avanca('cobranca_feita')
    'cobranca_feita' -> enfileira e-mail na saída transacional (na mesma transação);
                        Resposta(201, pedido)
```

Cliente (pseudocódigo):

```
chave = gerar_identificador_aleatorio()          // uma vez por intenção
repetir com espera exponencial e jitter:
    resposta = enviar(operacao, parametros, chave)
    se resposta é 409:           continuar            // em processamento, repetir com a mesma chave
    se resposta é 400 ou 422:    corrigir a requisição; usar chave nova se os parâmetros mudaram
    se erro de rede ou 5xx:      repetir com a mesma chave
    senão:                       terminar
```

## Referências

**Livros**

- JJ Geewax, *API Design Patterns*, cap. 26 (request deduplication) — https://www.manning.com/books/api-design-patterns — embasa: o padrão de deduplicação por identificador de requisição e a existência de capítulo dedicado (a página aberta lista só o escopo geral do livro, sem o texto do capítulo; **(não aberto: citado por conhecimento consolidado)**, cap. 26; regras confirmadas pelas fontes abertas do guia de identificação de requisições, do artigo da Amazon e do rascunho do IETF).
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 11 (fim a fim e idempotência de operações) — **(não aberto: citado por conhecimento consolidado)**, cap. 11 — embasa: o argumento fim a fim de que a deduplicação precisa de identificador de operação gerado pelo cliente (confirmado por Brandur, Stripe e Amazon).

**Artigos/papers**

- IETF HTTPAPI Working Group, *The Idempotency-Key HTTP Header Field* (Internet-Draft, versão 09) — https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ — embasa: formato da chave, impressão digital opcional, 400 para ausência, 422 para divergência, 409 para concorrência, expiração publicada, chave composta contra vazamento entre clientes. Rascunho, não padrão aprovado.

**Blogs**

- Brandur Leach, *Implementing Stripe-like Idempotency Keys in Postgres* — https://brandur.org/idempotency-keys — embasa: fases atômicas, pontos de recuperação, lock com expiração, 409 em concorrência, gravação só de resultados determinados, retenção de 24 a 72 h, efeitos externos com chave derivada e saída transacional, limitação em armazenamento não transacional.
- Stripe Engineering, *Designing robust and predictable APIs with idempotency* — https://stripe.com/blog/idempotency — embasa: cliente gera a chave por operação e a reutiliza nas retentativas, retentativa até sucesso verificável, retentativa com backoff e jitter, servidor reproduz o resultado em chave repetida.
- Amazon Builders' Library, *Making retries safe with idempotent APIs* — https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/ — embasa: identificador de requisição escolhido pelo cliente em vez de hash de parâmetros, resposta semanticamente equivalente na repetição, erro na divergência de parâmetros, gravação atômica (ACID) de token e mutações, retenção limitada.

**Sites/guias de referência**

- Stripe, documentação de requisições idempotentes — https://docs.stripe.com/api/idempotent_requests — embasa: chave de até 255 caracteres, UUID v4 recomendado, retenção mínima de 24 h, comparação de parâmetros com erro, resultado gravado só após o início da execução (validação e conflito concorrente não gravam), chave apenas em POST; na versão antiga da API, 500 também é reproduzido; na nova, a operação é retomada.
- Google, AIP-155 (request identification) — https://google.aip.dev/155 — embasa: identificador de requisição opcional no corpo da requisição, UUID recomendado, reprodução da resposta anterior, estado atual quando a resposta idêntica não é mais viável, janela de honra a critério do serviço.
- Google, AIP-194 (automatic retry) — https://google.aip.dev/194 — embasa: só retentar automaticamente quando a repetição não causa mudança de estado indesejada; transações inteiras são repetidas num nível superior; classificação de códigos retentáveis e não retentáveis.
