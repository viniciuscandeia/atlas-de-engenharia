---
assunto: resiliencia-e-tolerancia-a-falhas
topico: idempotencia-conceito
resumo: Idempotência é a pré-condição conceitual para retentar com segurança; define o que é, como tornar cumulativas idempotentes, onde a garantia acaba e quais efeitos externos a quebram.
quando_ler: ao projetar qualquer operação que mude estado e será retentada (por cliente, por proxy, por fila ou por recuperação de falha), ou ao revisar duplicidade observada após timeout
relacionados: [resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/17-recuperacao-rapida-e-software-crash-only, resiliencia-e-tolerancia-a-falhas/21-analise-de-modos-de-falha-e-composicao-de-padroes]
---
# Idempotência como conceito de resiliência

## Conceitos

**Definição.** Uma operação é idempotente quando executá-la várias vezes com a mesma entrada deixa o sistema no mesmo estado, do ponto de vista do solicitante, que executá-la uma vez. A propriedade é sobre o **efeito pretendido**, não sobre cada byte de estado nem sobre cada resposta. Registros de auditoria, métricas, histórico de revisões e contadores internos de tentativas podem mudar a cada execução sem violar a idempotência, desde que fiquem fora do plano de abstração que o chamador observa. Idempotência é, portanto, uma propriedade subjetiva: depende de qual efeito o contrato promete.

**O que não significa.**

- Não significa que a resposta seja idêntica. Uma repetição pode devolver um estado mais avançado do mesmo recurso (por exemplo, "em criação" na primeira resposta, "ativo" na segunda). O que se exige é resposta **semanticamente equivalente**: mesmo significado para o chamador.
- Não significa ausência de efeitos colaterais. Significa que os efeitos colaterais relevantes para o contrato não se acumulam.
- Não significa segurança (ausência de efeito). Uma leitura pura é segura e idempotente; uma atribuição de valor é idempotente e não é segura.
- Não significa que o resultado seja igual ao de qualquer outra execução intercalada com outros escritores. Entre a primeira e a segunda execução alguém pode ter alterado o recurso (ver "Concorrência").
- Não é propriedade da rede nem do protocolo: é propriedade da operação de negócio e de como o receptor a implementa.

**Por que existe: a ambiguidade do timeout.** Quando o chamador envia um pedido e não recebe resposta, há três possibilidades indistinguíveis do seu lado: (a) o pedido nunca chegou ao receptor; (b) o receptor falhou no meio do processamento; (c) o receptor concluiu o trabalho e a resposta se perdeu ou atrasou. Em (a) retentar é seguro; em (c) retentar duplica o efeito; em (b) depende de a falha ter deixado trabalho parcial. O chamador não sabe em qual caso está (ver [modos de falha](./02-modos-de-falha-em-sistemas-distribuidos.md) e [timeouts](./04-timeouts-e-propagacao-de-prazos.md)). Duas saídas existem: não retentar (aceitar perda do pedido, semântica **no máximo uma vez**) ou retentar até confirmar (semântica **pelo menos uma vez**). Resiliência exige a segunda; ela só é correta se a operação tolerar duplicatas. Logo: **retentativa sem idempotência converte falha de comunicação em duplicidade de negócio**.

**Semântica vista de quem chama.**

| Semântica | O chamador faz | Risco | Exige |
|---|---|---|---|
| No máximo uma vez | Envia uma vez, não retenta | Perda silenciosa de pedido em falha ou timeout | Nada do receptor; chamador tolera perda |
| Pelo menos uma vez | Retenta até obter confirmação | Execuções múltiplas do mesmo pedido | Receptor idempotente |
| Efeito exatamente uma vez (percebido) | Pelo menos uma vez + receptor idempotente | Janela e escopo da garantia (ver "Limites") | Identidade da operação, registro atômico, retenção |

"Exatamente uma vez" como entrega é inalcançável sobre canal que falha; o que se obtém é **efeito** uma vez por composição de reenvio com supressão de duplicatas. Detalhes em [ilusão do exactly-once](../sistemas-distribuidos-e-consistencia/) e [mensageria](../mensageria-e-processamento-assincrono/).

**Operação naturalmente idempotente × tornada idempotente.**

- *Naturalmente idempotente*: o efeito é função do estado-alvo declarado, não do estado anterior. Exemplos: atribuir valor a um campo, definir o estado de um recurso para X, apagar um recurso por identificador (a segunda remoção encontra o recurso ausente e continua com o mesmo resultado final), inserir com chave primária determinística e ignorar conflito, leituras.
- *Cumulativa (não idempotente)*: o efeito depende do estado anterior. Exemplos: incrementar contador, anexar item a lista, debitar valor, criar recurso com identificador gerado pelo receptor, enviar notificação, emitir documento numerado.
- *Tornada idempotente*: operação cumulativa à qual se acrescenta identidade e memória, de modo que a repetição seja reconhecida e colapsada.

**Identidade da operação.** Detectar repetição exige saber que "este pedido é o mesmo daquele". Há três fontes de identidade, em ordem de preferência:

1. **Identificador gerado pelo cliente** por intenção (não por tentativa), enviado em todas as retentativas. O cliente é o único que sabe se duas chamadas idênticas são a mesma intenção ou duas intenções iguais (duas compras idênticas legítimas).
2. **Chave natural de negócio** que já identifica a intenção (número de pedido, número de cheque, par origem-destino-data).
3. **Identidade derivada** (resumo criptográfico do conteúdo). É frágil: trata duas intenções legítimas idênticas como uma e quebra se um campo irrelevante varia entre tentativas. Usar só quando o conteúdo completo define de fato a intenção.

Identidade atrelada a uma conexão ou sessão falha quando o cliente retenta em nova sessão: a identidade deve sobreviver à sessão.

**Tipos de estratégia (resumo; ver Regras e Exemplo).**

1. *Atribuição em vez de incremento*: reformular "some 10" como "defina o total como 110 a partir da versão N".
2. *Identificador de operação com registro atômico*: grava-se o identificador junto com o efeito na mesma unidade atômica.
3. *Verificação de estado antes de agir*: consultar o estado e só então agir. Sozinha é insuficiente sob concorrência (verificar-e-agir não atômico), então se combina com 4.
4. *Escrita condicional*: aplicar a mudança só se o estado ainda for o esperado (comparação de versão, precondição). A segunda tentativa falha a condição e é reconhecida como já aplicada.

**Efeitos colaterais externos.** Proteger o estado interno não protege o que já saiu do sistema: e-mail enviado, cobrança num provedor de pagamento, mensagem publicada, chamada a serviço de terceiros, ação física. A repetição desses efeitos só é segura se o destinatário também for idempotente e receber a mesma identidade de operação (propagação da chave a cada salto). Se o destino não é idempotente, o sistema precisa consultar antes de reenviar, aceitar o risco ou compensar depois. O fluxo coordenado dessas compensações pertence a [saga e outbox](../sistemas-distribuidos-e-consistencia/).

**Concorrência entre a tentativa original e a repetição.** A repetição pode chegar enquanto a original ainda executa (cliente impaciente, proxy que retenta, timeout menor que a latência real). Há quatro cenários de interleaving: a original terminou antes da repetição (resposta registrada, devolver); a original está em andamento (a repetição deve esperar, ser rejeitada com sinal de "em andamento" ou ser serializada, nunca executar em paralelo); a original falhou e foi desfeita (a repetição executa como nova); a original falhou parcialmente (a repetição deve continuar ou completar o trabalho). A defesa é um **estado por identidade** com transição atômica: `inexistente → em andamento → concluído(resposta)` ou `→ falho`. A reserva do identificador (inexistente → em andamento) tem de ser atômica, para que apenas uma tentativa vença. Quando reserva, efeito e resposta cabem em uma única transação, "em andamento" é a própria transação aberta: a queda desfaz tudo e não sobra estado a recuperar. Quando a reserva é confirmada antes do efeito (efeito longo ou externo), ela precisa de **prazo de posse**: sem ele, a queda no meio deixa o identificador preso em "em andamento".

**Janela de validade e limites.** O receptor não pode lembrar identificadores para sempre. A garantia vale enquanto o registro existe. Políticas típicas: a vida do recurso mais uma margem, ou um prazo fixo maior que o maior atraso plausível de retentativa (incluindo tempo de espera máximo do cliente e filas intermediárias). Fora da janela, a mesma identidade é tratada como nova operação. Além do tempo, a garantia tem **escopo**: vale por identidade, no escopo (cliente, operação, recurso) em que foi registrada, e só para os efeitos dentro do mesmo limite atômico.

**Fronteira do conceito.** Este tópico trata do conceito e das estratégias abstratas. Contrato de chave em protocolo de requisição e resposta (cabeçalho, armazenamento, resposta a conflito de parâmetros) está em [APIs e contratos](../apis-e-contratos/). Supressão de duplicatas em consumidor de fila e consumidor idempotente estão em [mensageria](../mensageria-e-processamento-assincrono/). Políticas de quando e com que espaçamento retentar estão em [retentativas, backoff e jitter](./05-retentativas-backoff-e-jitter.md).

## Regras

1. **DEVE** garantir que toda operação que mude estado e possa ser retentada (por cliente, intermediário, fila ou recuperação automática) seja idempotente antes de habilitar a retentativa. Porque: retentar operação cumulativa transforma uma falha ambígua em duplicidade de negócio.
2. **DEVE** classificar cada operação de escrita como naturalmente idempotente, tornada idempotente ou explicitamente não retentável, e documentar a classe no contrato. Porque: o chamador só pode decidir retentar automaticamente se souber a classe.
3. **DEVE** preferir formulação por estado-alvo (atribuição, "defina como X") a formulação por delta (incremento, anexação) quando o negócio permitir. Porque: elimina a necessidade de memória de identificadores.
4. **DEVE** usar identificador de operação gerado pelo cliente por intenção, mantido idêntico em todas as tentativas, quando a operação é cumulativa. Porque: só o cliente distingue repetição de nova intenção igual.
5. **DEVE** gerar o identificador de forma que não colida entre clientes e intenções (aleatório de alta entropia ou composto por escopo do cliente mais sequência própria). **EVITAR** marcas de tempo como identificador. Porque: relógios dessincronizados ou compartilhados produzem colisão e falsos duplicados.
6. **DEVE** persistir o identificador e o efeito da operação na mesma unidade atômica (tudo ou nada). Porque: identificador gravado sem efeito perde a operação; efeito sem identificador permite duplicar na repetição.
7. **DEVE** devolver, na repetição, resposta semanticamente equivalente à da primeira execução bem-sucedida, em vez de erro de "já existe". Porque: o erro deixa o chamador sem saber se foi seu pedido que criou o recurso e obriga a ramo de controle extra.
8. **DEVE** rejeitar, com erro de validação, a reutilização de um identificador com parâmetros diferentes dos originais. Porque: indica nova intenção ou bug do cliente; tratar como repetição aplicaria o efeito errado em silêncio.
9. **DEVE** tratar a repetição concorrente por estado atômico por identidade (em andamento, concluído, falho), com reserva atômica do identificador, de preferência na mesma transação do efeito. Se a reserva for confirmada antes, **DEVE** ter prazo de posse maior que o prazo da requisição, e a conclusão só vale se a tentativa ainda detiver a posse. Porque: verificar-e-agir sem atomicidade deixa duas execuções passarem juntas; reserva sem prazo fica presa após uma queda, e a tentativa lenta que perdeu a posse aplicaria o efeito de novo.
10. **DEVE** propagar o identificador da operação a cada dependência externa chamada, derivando identificadores determinísticos por passo quando uma operação gera várias chamadas. Porque: a proteção termina no primeiro salto que não recebe a identidade.
11. **DEVE** definir e documentar a janela de retenção do registro maior que o maior atraso plausível de retentativa, e a ação após a janela. Porque: expirar cedo reabre a duplicidade; reter para sempre custa armazenamento e causa colisões futuras.
12. **DEVERIA** guardar apenas identificador, hash dos parâmetros, estado e resposta (ou referência a ela), não o conteúdo completo do pedido. Porque: reduz custo de escrita e de armazenamento do mecanismo.
13. **DEVERIA** usar escrita condicional por versão ou precondição quando houver escritores concorrentes no mesmo recurso. Porque: a repetição não deve sobrescrever mudança legítima feita entre as tentativas.
14. **DEVERIA** classificar os erros do contrato idempotente como em [05](./05-retentativas-backoff-e-jitter.md): erro permanente (validação, permissão, regra de negócio) encerra a sequência; só falha transitória ou resultado desconhecido é repetido, com o mesmo identificador. Porque: evita retentar o que nunca terá sucesso.
15. **DEVERIA** registrar o identificador em logs e rastros e expô-lo nos recursos criados. Porque: permite auditar qual pedido gerou qual efeito e depurar reprocessamento.
16. **EVITAR** idempotência como mecanismo universal: aplicar só a operações que mudam estado e serão retentadas. Porque: custo e complexidade sem benefício em leituras e em operações que o chamador nunca retenta.
17. **EVITAR** derivar identidade do resumo do conteúdo quando duas intenções idênticas podem ser legítimas. Porque: colapsa duas operações distintas em uma.
18. **EVITAR** associar a identidade à sessão ou conexão. Porque: o cliente que retenta após falha normalmente abre nova sessão.
19. **EVITAR** depender de "verificar se existe e depois criar" como único mecanismo. Porque: a janela entre verificar e agir permite duplicidade sob concorrência.
20. **DEVE** tratar efeitos externos não idempotentes (notificação, cobrança, ação física) fora da transação interna: registrar a intenção de modo durável e executar o efeito por mecanismo que suporte repetição ou reconciliação. Porque: a atomicidade interna não alcança o que já saiu do sistema.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O efeito é "definir estado-alvo" (valor, status, configuração) | Operação naturalmente idempotente; retentar livremente | Ver próxima linha |
| O efeito é cumulativo (incremento, débito, criação com ID do receptor, envio) | Reformular como atribuição com versão, ou adicionar identificador de operação do cliente com registro atômico | Se a reformulação é impossível e não há identidade, marcar como não retentável e exigir reconciliação |
| A operação cria recurso e o receptor gera o ID | Aceitar identificador do cliente e associá-lo ao recurso, ou permitir que o cliente forneça o ID do recurso | Se isso é inviável, consultar por chave natural antes de retentar |
| Há chave natural de negócio estável | Usá-la como identidade e impor unicidade no armazenamento | Gerar identificador por intenção no cliente |
| Duas intenções idênticas podem ser legítimas (duas compras iguais) | Identificador explícito por intenção | Resumo do conteúdo só se uma intenção por conteúdo for regra de negócio |
| Reutilização de identificador com parâmetros diferentes | Erro de validação | Nunca tratar como repetição |
| Repetição chega com original em andamento | Aguardar o resultado, devolver sinal de "em andamento" retentável, ou serializar | Nunca executar em paralelo |
| Recurso pode ser alterado por outros entre tentativas | Escrita condicional por versão; resposta equivalente descreve o estado atual | Aceitar sobrescrita só se o negócio tolera última escrita vence |
| Operação chama dependência externa não idempotente | Propagar identidade; se a dependência não a aceita, consultar estado antes de repetir ou registrar a intenção e reconciliar | Aceitar duplicidade ocasional e prever compensação |
| Janela de retenção: recurso tem ciclo de vida definido | Vida do recurso mais margem | Prazo fixo maior que o pior atraso de retentativa e de fila |
| A retentativa ocorre em camada que o chamador não controla (proxy, cliente da biblioteca) | Exigir que o receptor seja idempotente por contrato | Desabilitar a retentativa automática nessa camada |
| O custo do mecanismo supera o dano de uma duplicata rara | Aceitar contrato mais simples e documentar a limitação | Implementar contrato completo |

> Nota (posição minoritária): parte da literatura aceita gerar a identidade no servidor por resumo do pedido inteiro como alternativa ao identificador do cliente. A posição dominante em guias de construção de APIs é o identificador do cliente, porque o resumo não distingue intenções idênticas legítimas e é sensível a campos que variam entre tentativas. Outra divergência: devolver erro de "já existe" na repetição é aceito por alguns contratos por não ter efeito no servidor; a posição dominante prefere resposta equivalente, porque preserva o fluxo de controle do cliente.

## Checklist

**Ao planejar**

- [ ] Listar toda operação de escrita e classificá-la: natural, tornada idempotente, não retentável.
- [ ] Para cada operação cumulativa, avaliar a reformulação por estado-alvo antes de criar memória de identificadores.
- [ ] Definir quem gera a identidade, em que granularidade (por intenção) e como ela chega a cada salto.
- [ ] Definir a unidade atômica que grava identificador e efeito juntos.
- [ ] Definir a máquina de estados por identidade (em andamento, concluído, falho) e o comportamento da repetição em cada estado; se a reserva é confirmada antes do efeito, definir também o prazo de posse.
- [ ] Definir a janela de retenção e o comportamento após ela, com base no pior atraso de retentativa.
- [ ] Inventariar efeitos externos (notificações, pagamentos, mensagens, integrações) e decidir como cada um é protegido.
- [ ] Definir a resposta da repetição (equivalente) e o erro para parâmetros divergentes.
- [ ] Alinhar com a política de retentativa: quais erros são retentados e por quem.

**Ao revisar**

- [ ] Existe caminho de retentativa (cliente, proxy, fila, recuperação) sobre operação não idempotente?
- [ ] O identificador é gerado uma vez por intenção e reutilizado em todas as tentativas?
- [ ] Identificador e efeito são gravados atomicamente? A reserva do identificador é atômica sob concorrência?
- [ ] Há teste com duas execuções simultâneas da mesma operação, e com repetição após falha parcial?
- [ ] Há teste que simula resposta perdida (efeito aplicado, resposta descartada) e repete?
- [ ] A reutilização do identificador com parâmetros diferentes é rejeitada?
- [ ] O identificador é repassado às dependências externas? Alguma dependência o ignora?
- [ ] A janela de retenção foi comparada com o maior atraso possível de retentativa e de entrega?
- [ ] O contrato documenta quais operações são idempotentes e como fornecer a identidade?
- [ ] Há métrica de taxa de repetições reconhecidas e de rejeições por parâmetros divergentes?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Registros duplicados (pedido, cobrança, envio) após picos de timeout | Tornar a operação idempotente antes de manter a retentativa; reconciliar o que duplicou |
| Retentativa automática ligada em operação de criação sem identidade | Adicionar identificador do cliente ou desligar a retentativa nessa operação |
| Identificador gerado a cada tentativa | Gerar uma vez por intenção e reenviar |
| Identificador baseado em horário ou em relógio compartilhado | Usar identificador aleatório de alta entropia ou escopo mais sequência |
| Identificador gravado em tabela separada, fora da transação do efeito | Gravar ambos na mesma unidade atômica |
| "Verifica se existe, depois cria" sem restrição de unicidade | Impor unicidade no armazenamento ou escrita condicional |
| Repetição devolve erro "já existe" e o cliente trata como falha | Devolver resposta equivalente à primeira |
| Mesmo identificador com corpo diferente é aceito e ignora o novo corpo | Comparar hash dos parâmetros e devolver erro de validação |
| Estado interno protegido, mas a notificação ou a cobrança externa sai duas vezes | Propagar identidade ao destino, ou registrar intenção e reconciliar; não disparar efeito dentro de transação que pode ser repetida |
| Duas execuções simultâneas da mesma chave ambas completam | Reserva atômica do identificador com estado "em andamento" |
| Identificador preso em "em andamento" depois de uma queda, até o fim da retenção | Reserva na mesma transação do efeito, ou prazo de posse com retomada |
| Registro de idempotência guardado indefinidamente, com crescimento sem limite | Definir retenção por janela e expirar |
| Registro expira antes de retentativa tardia (fila, cliente em segundo plano) | Alinhar janela com o pior atraso; tratar retentativa pós-janela como nova operação conscientemente |
| Resumo do corpo usado como identidade e duas compras idênticas legítimas viram uma | Identificador explícito por intenção |
| Idempotência aplicada a toda a base, inclusive leituras | Restringir a escritas retentáveis |
| Incremento de contador por evento sem identidade | Reformular como contagem derivada de eventos identificados ou atribuição versionada |
| Identidade presa à sessão; cliente reconecta e repete | Identidade independente da sessão |

## Exemplo agnóstico

Cenário: transferir valor entre duas contas. A operação é cumulativa (debita e credita). O cliente pode sofrer timeout e repetir. Reserva, efeito, resposta e intenção de notificar ficam na mesma transação.

Esquema neutro:

```
tabela operacao_registrada(
  escopo_cliente  texto,
  id_operacao     texto,
  hash_parametros texto,
  resposta        texto,      -- resposta serializada, inclusive erro de negócio
  criado_em       instante,
  expira_em       instante,   -- rotina separada apaga os vencidos
  chave primária (escopo_cliente, id_operacao)
)

tabela conta(id, saldo, versao)

tabela intencao_externa(id_efeito texto chave primária, destinatario, conteudo, enviado_em)
```

Pseudocódigo do receptor:

```
função transferir(escopo_cliente, id_operacao, origem, destino, valor):
  se valor <= 0 ou origem == destino: retornar ERRO_VALIDACAO
  h = hash(origem, destino, valor)

  iniciar_transação()
    // 1. reserva: a chave única faz a repetição concorrente esperar o fim desta transação
    resultado = inserir_se_ausente operacao_registrada(
        escopo_cliente, id_operacao, h, resposta=nulo, expira_em=agora()+JANELA)

    se resultado.espera_esgotada:
        reverter_transação()
        retornar SINAL_EM_ANDAMENTO_RETENTAVEL
    se resultado.ja_existia:
        reverter_transação()                 // a leitura abaixo enxerga o que já foi confirmado
        reg = ler operacao_registrada(escopo_cliente, id_operacao)
        se reg ausente: retornar SINAL_EM_ANDAMENTO_RETENTAVEL   // apagado por retenção entre os dois passos
        se reg.hash_parametros != h:
            retornar ERRO_VALIDACAO("identificador reutilizado com parâmetros diferentes")
        retornar reg.resposta                // equivalente à primeira

    // 2. validação e efeito, com as contas travadas em ordem fixa de id (evita impasse)
    contas = ler e travar conta onde id em (origem, destino), em ordem de id
    se origem ou destino ausente em contas:
        resposta = erro_de_negocio('conta_inexistente')
    senão se contas[origem].saldo < valor:
        resposta = erro_de_negocio('saldo_insuficiente')
    senão:
        atualizar conta set saldo = saldo - valor, versao = versao + 1 onde id = origem
        atualizar conta set saldo = saldo + valor, versao = versao + 1 onde id = destino
        // 3. efeito externo: só a intenção entra na transação
        inserir intencao_externa(escopo_cliente + ':' + id_operacao + ':notif-1',
                                 destinatario, conteudo, enviado_em=nulo)
        resposta = serializar({status:'ok', origem, destino, valor})

    // o erro de negócio também é gravado: uma cópia atrasada do pedido não pode
    // transferir depois que o cliente já recebeu "saldo insuficiente"
    atualizar operacao_registrada set resposta=resposta
        onde escopo_cliente=... e id_operacao=...
  confirmar_transação()
  retornar resposta

processo despachar_intencoes():              // contínuo, independente da requisição
  para cada i em intencao_externa onde enviado_em é nulo:
      enviar_notificacao(i.destinatario, i.conteudo, id = i.id_efeito)
      atualizar intencao_externa set enviado_em = agora() onde id_efeito = i.id_efeito
```

Percurso sob falha:

- Queda antes de confirmar: reserva, saldos e intenção são desfeitos; a repetição executa como nova.
- Queda depois de confirmar: a repetição recebe a resposta gravada, e o despachante envia a notificação.
- Queda entre o envio e a marcação `enviado_em`: a notificação sai de novo com o mesmo `id_efeito`, e o destino a descarta. Se o destino não deduplica, pode haver aviso repetido.
- Duas cópias simultâneas: a segunda espera a primeira e devolve a mesma resposta, ou recebe o sinal de "em andamento".

O padrão de gravar a intenção junto com o efeito é detalhado em [escrita dupla e outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md).

Cliente:

```
id = gerar_identificador_aleatorio()     // uma vez por intenção
repetir com espera crescente e jitter, até prazo:
    resposta = chamar(transferir, id, origem, destino, valor)
    se resposta é sucesso ou erro permanente (validação, permissão, regra de negócio): parar
    // corrigida a causa (por exemplo, depósito feito), nova intenção usa novo id
    // timeout, indisponibilidade, "em andamento": repetir com o MESMO id
```

Variante sem memória: em vez de "debite 10", enviar "defina o saldo da conta A de 100 para 90, se a versão for 7". A segunda tentativa encontra versão 8, a condição falha e o receptor responde que a mudança já está aplicada. Funciona quando há um único escritor lógico; sob vários escritores o chamador precisa reler o estado e decidir.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 11 (Stream Processing: tolerância a falhas, supressão de duplicatas e idempotência) e cap. 12 (argumento de ponta a ponta para identificador de operação) — (não aberto: citado por conhecimento consolidado; acesso ao texto negado pela página da editora, resposta 403, e a prévia de livros foi bloqueada) — embasa: o efeito exatamente uma vez como composição de pelo-menos-uma-vez com processamento idempotente, e o identificador de operação ponta a ponta; a regra foi confirmada pelas fontes abertas abaixo.

**Artigos/papers**

- Pat Helland, *The I's Have It: Identity, Immutability, Idempotence, and Interchangeability Form the Backbone of Distributed Computing* (CIDR 2019) — https://mail.vldb.org/cidrdb/papers/2019/cidr2019_161.pdf — embasa: definição de idempotência como subjetiva e que ignora efeitos fora do plano de abstração, dependência de identidade da operação, identidade presa à sessão falhando em nova sessão, exemplo de número de cheque com prazo de validade limitando a memória.
- Pat Helland e Dave Campbell, *Building on Quicksand* (CIDR 2009) — https://arxiv.org/pdf/0909.1788 — embasa: retentativa por timer exige trabalho idempotente, "uniquifier" por requisição ou resumo do pedido, atribuição do identificador na entrada do sistema, coordenação para trabalho com efeitos colaterais.

**Blogs**

- Malcolm Featonby, *Making retries safe with idempotent APIs* (Amazon Builders' Library) — https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/ — embasa: identificador do cliente em vez de resumo de parâmetros, registro atômico do identificador e dos efeitos, resposta semanticamente equivalente em vez de erro de "já existe", erro para parâmetros divergentes, janela de retenção e retentativa tardia.
- Brandur Leach, *Designing robust and predictable APIs with idempotency* (Stripe Blog) — https://stripe.com/blog/idempotency — embasa: três pontos de falha (conexão, meio da operação, resposta perdida), idempotência natural de atribuições e remoções, chave gerada pelo cliente, retentativa com espera crescente e jitter.
- Brandur Leach, *Implementing Stripe-like Idempotency Keys in Postgres* — https://brandur.org/idempotency-keys — embasa: reserva da chave confirmada antes do efeito, com instante de trava e prazo após o qual outra tentativa pode assumir.

**Sites/guias de referência**

- IETF, *RFC 9110: HTTP Semantics*, seção 9.2.2 (Idempotent Methods) — https://www.rfc-editor.org/rfc/rfc9110.html — embasa: definição por mesmo efeito pretendido, efeitos colaterais como registro permitidos, retentativa automática somente de requisições idempotentes após falha de conexão, proibição de retentativa automática de não idempotentes por proxy.
- AWS Well-Architected Framework, *REL04-BP04 Make mutating operations idempotent* — https://docs.aws.amazon.com/wellarchitected/latest/framework/rel04-bp04.md — embasa: estado por identificador (pendente, concluído, falho), controle de concorrência na gravação atômica, expiração por TTL, antipadrões (marca de tempo como chave, armazenar o corpo inteiro, chaves inconsistentes), propagação do identificador às dependências, idempotência só onde necessário.
