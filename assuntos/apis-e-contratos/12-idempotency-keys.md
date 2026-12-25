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
- **Registro da chave**: linha durável com escopo, chave, impressão digital, ponto de recuperação (`iniciada`, pontos intermediários, `concluida`), dono e prazo da posse, resposta gravada e prazo de expiração.
- **Reprodução**: numa repetição de chave já concluída, o servidor devolve a resposta gravada (status e corpo) sem reexecutar o efeito.
- **Janela de retenção**: por quanto tempo o registro existe. Depois dela, a chave é tratada como nova.

**Ciclo de vida de um registro.**

```
(inexistente) --reserva confirmada--> iniciada --fases condicionais ao dono--> ponto intermediário --última fase + resposta--> concluida --expiração--> (removida)
                                         |                                          |
                                         |                                          +-- erro transitório ou queda --> mantém o ponto; retomada com a mesma chave
                                         +-- erro antes de qualquer efeito --> liberada (registro apagado)
```

**Duas variantes de atomicidade.** O contrato visto pelo cliente é o mesmo; o que muda é o que acontece com quem chega no meio.

- *(a) Transação única.* Serve à operação cujos efeitos são todos locais. Reserva, efeito e resposta são confirmados juntos. A requisição concorrente espera na restrição de unicidade e, depois do commit, reproduz a resposta. Não há estado "em andamento" visível nem prazo de posse: a queda desfaz tudo. O pseudocódigo está em [idempotência](../resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md).
- *(b) Fases com posse.* Serve à operação que chama terceiros ou não cabe numa transação. A reserva é confirmada à parte, antes de qualquer efeito; por isso a concorrente enxerga "em andamento" e recebe 409. Cada fase confirma os efeitos locais junto com o avanço do ponto de recuperação, e a posse tem dono e prazo (lease).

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
8. **DEVE** reservar a chave por inserção condicional sobre a restrição de unicidade (escopo, chave) no armazenamento durável, antes de qualquer efeito, e tratar a violação de unicidade como caminho normal: ler o registro existente e decidir entre reproduzir, recusar ou assumir. Porque: verificar e depois inserir deixa passar duas primeiras requisições simultâneas, já que não há linha para travar; e a violação não tratada vira erro 500 na corrida.
9. **DEVE**, na variante (b), tratar a requisição que chega com a chave ainda em processamento como conflito recuperável: responder 409 (ou equivalente do contrato) sem executar e sem gravar resultado, orientando o cliente a repetir depois com a mesma chave. Porque: o servidor ainda não tem resultado a reproduzir, e executar de novo duplicaria o efeito.
10. **DEVE**, na variante (b), dar à posse um dono (valor único por tentativa) e um prazo (lease) maior que a duração máxima de uma fase, incluído o tempo limite da chamada externa, renovado antes de cada fase. **DEVE** condicionar toda gravação de fase ao dono e ao ponto lido, na mesma transação dos efeitos locais; zero linhas afetadas significa que a posse foi perdida: desfazer e não aplicar nada. Porque: sem prazo, a queda do processo prende a chave; e prazo vencido não prova que o dono morreu, só permite que outro assuma enquanto o primeiro ainda pode acordar e gravar ([leases e tokens de cerca](../concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md)).
11. **DEVE** confirmar cada efeito local na mesma transação do registro da chave: na variante (a), reserva, efeito e resposta final numa transação só; na (b), os efeitos locais de cada fase com o avanço do ponto de recuperação, e os da última com a resposta final. **NÃO DEVE** fazer chamada externa com a transação aberta, em nenhuma das duas. Porque: registro sem efeito devolve sucesso falso, efeito sem registro permite duplicar; e a chamada externa dentro da transação segura travas pelo tempo do terceiro sem ganhar atomicidade.
12. **DEVE** gravar e reproduzir apenas resultados definitivos: sucesso e falha de negócio que não muda com a repetição (recusa, regra violada). **DEVE** liberar a chave só enquanto nenhum efeito ocorreu (validação, limite de taxa, conflito ou erro transitório na fase inicial). Depois do primeiro efeito, erro definitivo é gravado como resposta, junto com a compensação das fases anteriores quando couber, e erro transitório mantém o ponto para retomada com a mesma chave. Porque: liberar depois de um efeito parcial deixa esse efeito órfão, e a tentativa seguinte o cria de novo.
13. **DEVE** documentar, no contrato, a tabela de quais códigos de erro são gravados (reproduzidos) e quais liberam nova tentativa, e a ação esperada do cliente em cada um, com códigos de erro distintos quando o status é o mesmo (`OPERACAO_EM_ANDAMENTO` e `CONFLITO_DE_VERSAO` são ambos 409). Porque: o cliente decide pelo código do corpo ([10](./10-formato-de-erro.md)); pelo status, ele repetiria para sempre um conflito de versão.
14. **DEVE** definir e publicar a janela de retenção e o comportamento após a expiração (chave tratada como nova). A janela deve ser maior que o prazo total de retentativa do cliente mais folga operacional. **DEVE** expirar só registro concluído ou que parou antes de qualquer efeito; registro em ponto intermediário vai para o completador, qualquer que seja a idade. Porque: janela menor que a política de retentativa reabre a duplicação, e tratar como nova uma chave com efeito parcial repete esse efeito.
15. **DEVERIA** usar janelas na ordem de horas a dias para operações financeiras e de criação (a literatura cita 24 h como limpeza mínima e 72 h como folga para consertar e repetir após um fim de semana), e janelas curtas (minutos) apenas para operações baratas e de baixo risco. Porque: retenção ilimitada consome armazenamento e aumenta risco de colisão com chaves futuras.
16. **DEVERIA** devolver, na repetição, a resposta gravada com sinalização de que é reprodução (cabeçalho informativo), mantendo o mesmo status e corpo. Porque: facilita depuração e métricas sem alterar o contrato do corpo.
17. **DEVE** executar os efeitos externos (chamadas a terceiros, e-mails, publicações) com chave própria, derivada de um identificador do registro da chave, quando o terceiro a suporta, ou registrá-los de forma transacional para execução posterior (saída transacional). Se o terceiro não aceita chave, **DEVE** consultar o resultado antes de repetir; sem chave nem consulta, a fase não pode ser retomada automaticamente e vai para tratamento manual. Porque: o efeito externo não participa da transação local, e a posse com prazo não impede um trabalhador lento de chamar o terceiro de novo; só a chave externa ou a consulta impede.
18. **DEVE** decompor operações com efeitos externos em fases, cada fase com um ponto de recuperação gravado na mesma transação dos efeitos locais; a repetição retoma do último ponto, não do início. A intenção de chamar o terceiro **DEVE** estar confirmada como ponto antes da chamada. Porque: refazer do início repete efeitos já realizados; e, se a chamada saísse ainda no ponto inicial, uma queda deixaria o registro com aparência de "sem efeito", e ele seria liberado ou expirado.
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
| Todos os efeitos da operação são locais e cabem numa transação | Variante (a): transação única, sem posse com prazo | Variante (b): reserva confirmada à parte, fases, posse com dono e prazo |
| Chave repetida, mesma impressão digital, em processamento | 409 `OPERACAO_EM_ANDAMENTO` sem executar; cliente repete depois com a mesma chave | Se o prazo da posse venceu, assumir com dono novo e continuar do ponto de recuperação |
| Chave repetida, impressão digital diferente | 422 sem executar e sem reproduzir | — |
| Chave ausente em operação que a exige | 400 com link para a documentação | — |
| Erro de validação, limite de taxa ou conflito de concorrência antes do primeiro efeito | Liberar a chave sem gravar resposta; cliente corrige ou repete | Depois do primeiro efeito: definitivo é gravado (com compensação); transitório mantém o ponto e se retoma com a mesma chave |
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
- [ ] Escolhi a variante (transação única ou fases) e, se fases, defini prazo da posse maior que a fase mais longa e o completador de operações abandonadas.
- [ ] Decidi o que acontece com a chave quando a operação é cancelada ou o recurso é removido.

**Ao revisar**

- [ ] A reserva da chave é inserção condicional, e a violação de unicidade tem tratamento (inclusive entre as duas primeiras requisições).
- [ ] Cada efeito local é confirmado na mesma transação do registro da chave (transação única) ou do avanço do ponto de recuperação (fases).
- [ ] Toda gravação de fase é condicional ao dono e ao ponto; zero linhas afetadas aborta sem efeito.
- [ ] Nenhuma chamada externa acontece com transação aberta.
- [ ] Segunda requisição concorrente com a mesma chave não executa o efeito.
- [ ] Mesma chave com corpo diferente gera erro, nunca reprodução.
- [ ] Erros de validação e conflito não ficam gravados e permitem repetir.
- [ ] A busca usa (cliente, chave), e não a chave sozinha.
- [ ] Existe teste que mata o processo entre cada fase e repete a requisição, e teste em que o trabalhador pausa além do prazo da posse e volta.
- [ ] Existe teste de concorrência com N requisições simultâneas e a mesma chave, com um único efeito observável.
- [ ] A rotina de expiração não apaga os recursos criados e não toca registros em ponto intermediário.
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
| Segunda requisição concorrente executa em paralelo | Transação única: espera na unicidade e reproduz; fases: 409 imediato |
| Chave presa em "em processamento" após queda do processo | Posse com prazo e retomada do ponto |
| Dois trabalhadores aplicam a mesma fase depois que o prazo da posse venceu | Gravação condicional ao dono e ao ponto de recuperação |
| Erro de validação gravado: a repetição corrigida devolve o mesmo erro | Liberar a chave sem gravar |
| Erro transitório ou 5xx gravado como veredito final | Liberar ou retomar; gravar só resultado determinado |
| Efeito externo executado antes do commit local sem chave própria | Chave derivada para o terceiro ou saída transacional; pontos de recuperação |
| Chave concluída, efeito não criado (ou o inverso) | Mesma transação para o efeito local e o registro da chave |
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
  ponto_recuperacao  TEXT        NOT NULL,   -- 'iniciada' | 'cobranca_pendente' | ... | 'concluida'
  id_registro        TEXT        NOT NULL,   -- único por registro; base da chave enviada ao terceiro
  dono               TEXT        NOT NULL,   -- tentativa que detém a posse
  bloqueado_ate      TIMESTAMP,              -- prazo da posse; NULL = livre
  status_resposta    INTEGER,                -- preenchido só em 'concluida'
  corpo_resposta     TEXT,
  criado_em          TIMESTAMP   NOT NULL,
  expira_em          TIMESTAMP   NOT NULL,
  PRIMARY KEY (id_cliente, chave)            -- a inserção condicional sobre ela é a reserva
);
```

Pseudocódigo do servidor, variante (b). `erro(...)` monta o corpo do [formato de erro](./10-formato-de-erro.md).

```
função tratar(requisição, id_cliente):
    chave = requisição.chave_idempotencia
    se chave inválida ou ausente (operação exige): retornar erro(400, CHAVE_INVALIDA)
    validar_forma(requisição.parametros)              // recusa antes de reservar; não consulta estado,
                                                      // senão uma repetição legítima seria recusada
    impressao = hash(canonicalizar(requisição.parametros))
    dono = novo_identificador()                       // desta tentativa

    // 1. reserva, confirmada antes de qualquer efeito
    transação:
        novo = registro(id_cliente, chave, impressao, 'iniciada', novo_identificador(), dono,
                        bloqueado_ate = agora + LEASE, expira_em = agora + RETENCAO)
        se inserir_se_ausente(novo): reg = novo       // falso se a chave já existe; não lança erro
        senão:
            reg = ler(id_cliente, chave) com trava de linha
            livre = reg existe e (reg.bloqueado_ate é NULL ou reg.bloqueado_ate <= agora)
            se reg não existe:                        // removido entre a inserção e a leitura
                retornar erro(409, OPERACAO_EM_ANDAMENTO)
            se livre e reg.expira_em <= agora e reg.ponto_recuperacao em {'iniciada', 'concluida'}:
                sobrescrever(reg, novo); reg = novo   // expirado sem efeito parcial: chave nova
            senão:
                se reg.impressao_digital != impressao: retornar erro(422, CHAVE_COM_OUTRO_CONTEUDO)
                se reg.ponto_recuperacao == 'concluida': retornar resposta_gravada(reg)
                se não livre: retornar erro(409, OPERACAO_EM_ANDAMENTO)
                atualizar(reg, dono = dono, bloqueado_ate = agora + LEASE)   // prazo vencido: assume

    // 2. fases
    tentar:
        enquanto reg.ponto_recuperacao != 'concluida':
            se renovar_posse(reg, dono) afeta 0 linhas: retornar erro(409, OPERACAO_EM_ANDAMENTO)
            passo = preparar_fase(reg)                // chamada externa só aqui, fora de transação,
                                                      // com tempo limite menor que LEASE
            transação:
                linhas = atualizar registro_idempotencia
                         com ponto = passo.ponto e, se passo.ponto é 'concluida',
                             status, corpo, bloqueado_ate = NULL
                         onde (id_cliente, chave) = (reg.id_cliente, reg.chave)
                           e dono = dono e ponto_recuperacao = reg.ponto_recuperacao
                se linhas == 0: desfazer e retornar erro(409, OPERACAO_EM_ANDAMENTO)  // perdeu a posse
                aplicar(passo.efeitos_locais)
            reg = reg com os valores gravados
    exceto Erro e:
        se reg.ponto_recuperacao == 'iniciada':
            apagar registro onde dono = dono e ponto_recuperacao = 'iniciada'   // nenhum efeito
        senão:
            atualizar bloqueado_ate = NULL onde dono = dono   // mantém o ponto; completador ou
                                                              // repetição com a mesma chave retoma
        retornar erro_mapeado(e)                      // não gravado
    retornar resposta_gravada(reg)

função preparar_fase(reg):                            // não grava nada; devolve o que gravar
    'iniciada':
        // sem chamada externa: este ponto precisa continuar significando "sem efeito"
        retornar ponto 'cobranca_pendente', efeitos [criar pedido como PENDENTE]
    'cobranca_pendente':                              // intenção de cobrar já confirmada
        r = terceiro.cobrar(..., chave = derivar(reg.id_registro, 'cobranca'))
        se r é recusa definitiva:
            retornar ponto 'concluida', resposta erro(402, PAGAMENTO_RECUSADO),
                     efeitos [marcar pedido como RECUSADO]          // compensa a fase anterior
        retornar ponto 'concluida', resposta (201, pedido),
                 efeitos [marcar pedido como PAGO, gravar e-mail na saída transacional]
```

O que cada falha encontra:

| Situação | Resultado |
|---|---|
| Duas primeiras requisições simultâneas | Uma insere; a outra recebe falso, lê o registro e devolve 409 |
| Queda depois da reserva | O prazo da posse vence; a repetição assume em `iniciada` |
| Queda depois de cobrar e antes de gravar | O ponto ainda é `cobranca_pendente`; a retomada cobra com a mesma chave externa e recebe o resultado original |
| Resposta perdida depois de `concluida` | A repetição recebe a resposta gravada |
| Trabalhador lento volta depois que outro assumiu | A gravação afeta zero linhas e é desfeita; se chamou o terceiro, usou a mesma chave externa |
| Registro expirado em ponto intermediário | Não é tratado como novo: é retomado |

A chave externa só protege enquanto o terceiro a guarda. O completador precisa terminar dentro da retenção dele; passada ela, consulta o resultado antes de repetir.

Cliente (pseudocódigo):

```
chave = gerar_identificador_aleatorio()               // uma vez por intenção, guardada com ela
limite = agora + PRAZO_TOTAL                          // menor que a retenção publicada
repetir:
    r = enviar(operacao, parametros, chave)
    repetivel = r é erro de rede ou r.status em {429, 500, 502, 503, 504}
                ou r.code == OPERACAO_EM_ANDAMENTO
    se não repetivel: retornar r                      // sucesso, ou erro definitivo pelo código
    espera = máximo(r.retry_after se houver, espera_exponencial_com_jitter())
    se agora + espera >= limite: retornar consultar_estado(...)   // não gerar chave nova às cegas
    dormir(espera)
```

O cliente só gera chave nova quando a intenção mudou (por exemplo, corrigiu os parâmetros recusados por validação).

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
