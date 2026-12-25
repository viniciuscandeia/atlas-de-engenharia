---
assunto: componentes-comuns-de-produto
topico: coleta-de-pagamentos-e-inadimplencia
resumo: "Do documento de cobrança ao dinheiro recebido: máquina de estados do pagamento, prevenção de cobrança dupla, resultados ambíguos, retentativas e régua de inadimplência, reembolsos, disputas e reflexo no razão."
quando_ler: "ao projetar ou revisar o fluxo que cobra o cliente, trata recusas, reembolsa ou recebe contestações de pagamento"
relacionados: [componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas, componentes-comuns-de-produto/20-ciclo-de-vida-de-assinaturas, componentes-comuns-de-produto/21-faturamento-e-documentos-de-cobranca, componentes-comuns-de-produto/24-conciliacao-financeira-e-reconhecimento-de-receita, apis-e-contratos, integracao-e-legado, seguranca-por-design]
---
# Coleta de pagamentos, retentativas, reembolsos e disputas

## Conceitos

**Papel do componente.** Recebe uma obrigação de pagar (fatura, pedido, parcela; ver [faturamento](./21-faturamento-e-documentos-de-cobranca.md)) e a converte em dinheiro recebido, com prova auditável. Fronteiras: o documento de cobrança diz *quanto e por quê* se deve; o componente de coleta diz *se, quando e como* o valor foi recebido; o [razão](./18-razao-contabil-de-partidas-dobradas.md) registra o efeito financeiro; a [conciliação](./24-conciliacao-financeira-e-reconhecimento-de-receita.md) confere tudo contra o extrato do provedor e do banco.

**Entidades.**

- **Obrigação**: o que se quer cobrar (referência ao documento de cobrança, valor, moeda, vencimento).
- **Intenção de pagamento** (*payment intent*): a tentativa lógica de receber uma obrigação. Sobrevive a várias tentativas. É a âncora de rastreabilidade e de exclusão: no máximo uma tentativa aberta por vez.
- **Tentativa** (*attempt*): uma chamada concreta ao provedor com um meio de pagamento. Uma intenção tem N tentativas, uma após a outra. É a unidade de idempotência diante do provedor: cada tentativa tem registro e chave próprios, e repetir a chamada da mesma tentativa reusa a chave.
- **Meio de pagamento**: cartão, débito em conta, boleto, transferência instantânea, carteira digital. Guardado como **token opaco**, nunca como dado bruto.
- **Provedor** (adquirente, gateway, banco, agregador): terceiro que move o dinheiro.
- **Reembolso**: devolução voluntária, iniciada pelo comerciante, total ou parcial.
- **Disputa** (estorno, *chargeback*): devolução forçada, iniciada pelo pagador junto ao emissor do meio de pagamento.

**Ciclo de dinheiro em cartão.** Autorização (reserva o valor no limite do pagador, nada se move), captura (confirma a cobrança sobre o valor reservado), liquidação (o dinheiro chega ao comerciante dias depois, descontadas tarifas). Autorização expira em prazo curto (dias); capturar tarde libera a reserva. Meios assíncronos (débito em conta, boleto, transferência) não têm autorização síncrona: o resultado chega horas ou dias depois.

**Por que é difícil.**

1. O provedor é um sistema externo: a resposta pode se perder, atrasar ou ser contraditória (ver [integração](../integracao-e-legado/)).
2. Efeito colateral é dinheiro de verdade: cobrar duas vezes ou deixar de cobrar é incidente financeiro e jurídico.
3. Muitos resultados chegam de forma assíncrona e fora de ordem.
4. O ciclo de vida não termina na captura: reembolsos e disputas alteram o resultado semanas ou meses depois.

**Máquina de estados do pagamento.** Estados típicos da intenção:

| Estado | Significado | Terminal? |
|---|---|---|
| `criada` | Intenção registrada, sem meio de pagamento válido ou sem tentativa | não |
| `requer_acao` | Aguardando ação do pagador (autenticação adicional, escolha de meio) | não |
| `processando` | Tentativa enviada; resultado desconhecido ou pendente (assíncrono) | não |
| `autorizada` | Valor reservado, aguardando captura (fluxo em duas etapas) | não |
| `sucedida` | Valor capturado/confirmado | quase (ver abaixo) |
| `falhou` | Tentativa recusada; pode voltar a `criada` com novo meio de pagamento ou nova tentativa | não |
| `cancelada` | Abandonada antes de capturar; reserva liberada | sim |

Transições **irreversíveis**: `cancelada` é final (não reutilize a intenção); `sucedida` nunca volta a `processando` ou `falhou`. Depois de `sucedida`, mudanças são **eventos novos** (reembolso, disputa) que alteram o *saldo líquido* da cobrança, não o estado de captura. Modele `valor_capturado`, `valor_reembolsado`, `valor_em_disputa` como campos derivados de eventos, e não como novos estados da intenção.

**Autenticação adicional do pagador.** Regulações e emissores exigem, em certos casos, um desafio (código, biometria, aprovação no aplicativo do banco). É um passo interativo: o estado `requer_acao` existe por causa dele. Cobranças iniciadas pelo comerciante sem o pagador presente (recorrência) usam uma autorização prévia (mandato/consentimento) obtida na primeira cobrança com o pagador presente. Consequência: a **primeira** cobrança de uma assinatura é interativa; as seguintes são não interativas e falham quando o emissor exige um novo desafio.

**Escopo de conformidade e tokenização.** O padrão de segurança da indústria de cartões aplica-se a quem armazena, processa ou transmite dados de cartão. Quanto mais o dado bruto passa pelos seus sistemas, maior o número de controles auditados (centenas, no caso de coleta direta). A técnica dominante é **nunca tocar no dado bruto**: o campo de entrada é renderizado pelo provedor (página hospedada, campos em quadro isolado ou SDK), o dado vai direto ao provedor, e seu sistema recebe apenas um **token** opaco mais metadados não sensíveis (bandeira, últimos quatro dígitos, validade). O token só vale para a sua conta no provedor; vazá-lo não permite cobrar de outro lugar. Isso reduz o escopo a um questionário simples de autoavaliação em vez de auditoria completa. Frameworks de conformidade em si: ver [segurança por design](../seguranca-por-design/).

**Pagamento assíncrono.** O resultado final chega por notificação do provedor (webhook; consumo e verificação de assinatura em [integração](../integracao-e-legado/)) e/ou por consulta (polling). O redirecionamento do navegador do pagador de volta ao seu site **não é prova de pagamento**: o pagador pode fechar a aba, adulterar a URL ou o redirecionamento pode chegar antes do resultado final. A fonte da verdade é a notificação servidor a servidor, confirmada por consulta ao provedor quando houver dúvida.

**Resultado ambíguo.** Três respostas possíveis de uma chamada ao provedor: sucesso, recusa (resposta definitiva de que nada foi cobrado), **desconhecido** (tempo esgotado, conexão cortada, 5xx, resposta ilegível). O desconhecido é o caso central do projeto: a cobrança pode ou não ter ocorrido. Tratá-lo como falha gera cobrança dupla na retentativa; tratá-lo como sucesso gera entrega sem receber. A única resposta correta é um estado explícito (`processando`) que será resolvido por consulta ou notificação.

**Repetir a tentativa ou abrir outra.** São operações diferentes. *Repetir a mesma tentativa* serve ao resultado desconhecido: mesmo registro, mesma chave, mesmos parâmetros, depois de consultar o provedor. *Abrir tentativa nova* serve à recusa já conhecida: registro novo, chave nova. Trocar as duas causa os dois defeitos clássicos: chave nova sobre resultado desconhecido cobra duas vezes; chave antiga depois de uma recusa devolve a recusa guardada, sem cobrar de novo. A chave também vence: passada a retenção do provedor, ele trata a mesma chave como operação nova, e reenviar deixa de ser seguro.

**Inadimplência (*dunning*).** Processo de recuperar uma cobrança recusada: retentativas automáticas agendadas, comunicação ao pagador e, esgotado o prazo, uma consequência no produto (suspender, cancelar, restringir). Distingue-se recusa **recuperável** (saldo insuficiente, falha temporária do emissor, limite) de recusa **não recuperável** (cartão perdido/roubado, número inexistente, autorização revogada): na não recuperável, retentar com o mesmo meio de pagamento é inútil e pode prejudicar a reputação junto ao emissor; só um novo meio de pagamento resolve.

**Disputas.** O pagador contesta junto ao emissor. Ciclo típico: alerta antecipado de fraude (opcional) → consulta/pedido de informação (opcional) → estorno formal (valor debitado e retido do comerciante, mais tarifa) → janela curta para o comerciante enviar provas (dias) → decisão do emissor (semanas a meses) → ganho (fundos devolvidos) ou perda (fundos definitivamente perdidos). Em geral o pagador tem cerca de quatro meses para abrir a disputa, mais tempo em serviços entregues no futuro. Enquanto a disputa está aberta, reembolsar à parte arrisca devolver o dinheiro duas vezes.

## Regras

### Modelagem e estados

1. **DEVE** separar *obrigação*, *intenção de pagamento* e *tentativa*, com relação 1:N em cada nível. Porque: retentativas, troca de meio de pagamento e cobrança parcial exigem uma âncora estável acima da chamada técnica.
2. **DEVE** modelar o estado da intenção como máquina de estados com tabela explícita de transições permitidas e rejeitar qualquer transição fora dela. Porque: eventos assíncronos fora de ordem corromperiam o estado se qualquer escrita fosse aceita.
3. **DEVE** persistir cada transição em tabela de eventos de apenas inserção (estado anterior, novo estado, causa, identificador do evento externo, instante) e derivar o estado corrente dela ou mantê-lo em campo atualizado na mesma transação. Porque: é a trilha de auditoria e o insumo da conciliação.
4. **DEVE** tratar estados terminais como imutáveis e modelar o que vem depois (reembolso, disputa) como eventos novos que ajustam valores líquidos. Porque: reabrir `sucedida` apaga a rastreabilidade do que foi capturado.
5. **DEVE** aplicar transições com controle de concorrência (atualização condicional ao estado esperado ou versão). Porque: o retorno síncrono e a notificação assíncrona chegam quase ao mesmo tempo e disputam a mesma linha (ver [concorrência e estado](../concorrencia-e-estado/)).
6. **DEVERIA** impedir regressão de estado por evento atrasado: ignorar (registrando) notificações cujo estado implícito é anterior ao atual. Porque: a ordem de entrega de notificações não é garantida.
7. **DEVE** guardar valores monetários como inteiros na menor unidade da moeda com código de moeda explícito, nunca como ponto flutuante (ver [tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/)). Porque: arredondamento divergente entre você, o provedor e o razão gera diferença na conciliação.

### Cobrança dupla e resultados ambíguos

8. **DEVE** gerar a chave de deduplicação **uma vez por tentativa de cobrança** e persisti-la com a tentativa **antes** de chamar o provedor. Repetir a chamada da mesma tentativa (tempo esgotado, erro de servidor, processo reiniciado) reusa a chave e os mesmos parâmetros; tentativa nova depois de uma recusa recebe chave nova. Porque: chave gerada na hora da chamada não protege de nada, e chave única por intenção faz o provedor devolver a recusa guardada em vez de cobrar de novo. Mecanismo da chave: [idempotency keys](../apis-e-contratos/12-idempotency-keys.md).
9. **DEVE** garantir unicidade da chave por restrição do banco (chave primária ou índice único), não por "consulta e depois insere". Porque: duas requisições concorrentes passam juntas pela consulta.
10. **DEVE** gravar a intenção em estado `processando` e confirmar a transação **antes** de chamar o provedor, e nunca manter transação de banco aberta durante a chamada externa. Porque: se o processo morrer logo após a chamada, resta o registro de que a tentativa pode ter ocorrido, resolvível por consulta.
11. **DEVE** classificar toda resposta do provedor em três classes: sucesso, recusa, desconhecido. Tempo esgotado, conexão interrompida e erro de servidor entram em *desconhecido*. Porque: nenhum deles prova que nada aconteceu.
12. **DEVE** resolver o *desconhecido* **consultando** o provedor pela referência da tentativa, e/ou aguardando a notificação; enquanto a tentativa não tem resultado definitivo, **NÃO DEVE** abrir outra. Se a consulta não encontra a tentativa, reenviar a mesma, com a mesma chave, só dentro da retenção da chave no provedor; vencida a retenção, não reenviar: levar a revisão e conciliação. Porque: "não encontrada" logo após o tempo esgotado não prova ausência, e chave nova ou vencida equivale a uma nova cobrança.
13. **DEVE** tratar o provedor como fonte da verdade do resultado financeiro e o seu banco como fonte da verdade da intenção. Divergência vira item de conciliação, não correção silenciosa. Porque: sobrescrever um lado esconde o defeito.
14. **DEVE** enviar ao provedor um identificador próprio da tentativa (referência do comerciante) e armazenar o identificador devolvido por ele. Porque: sem os dois não há como consultar nem conciliar.
15. **DEVE** deduplicar também o **efeito de negócio** (liberar o produto, emitir recibo, lançar no razão) por uma só chave, igual no retorno síncrono, na consulta e na notificação: tipo do efeito mais identificador do objeto financeiro no provedor (cobrança, reembolso, disputa). Porque: o identificador da notificação difere do retorno síncrono, e o da intenção não distingue dois reembolsos.
16. **DEVE** tornar a ação de "pagar" no cliente não repetível por duplo clique: desabilitar o botão e enviar à sua API sempre a mesma chave de requisição por clique lógico, que encontra a tentativa aberta em vez de criar outra. Porque: a causa mais comum de cobrança dupla é o pagador impaciente. Essa chave protege a sua API; a chave da tentativa protege a chamada ao provedor.
17. **EVITAR** criar nova intenção a cada clique ou a cada retentativa técnica. Porque: multiplica intenções órfãs e anula a deduplicação.
18. **EVITAR** reinicializar a intenção para tentar outro meio de pagamento depois de `sucedida` ou `cancelada`. Porque: estados terminais são imutáveis; crie nova intenção.

### Assíncrono e verificação

19. **DEVE** liberar o produto (entrega, ativação, crédito) somente após estado `sucedida` ou `autorizada` (quando o negócio aceita risco de captura posterior) confirmado por notificação servidor a servidor ou consulta; nunca pelo redirecionamento do navegador. Porque: o cliente pode adulterar ou abandonar o retorno.
20. **DEVE** ter um job de varredura que localiza tentativas sem resultado há mais que o limite esperado do meio de pagamento, consulta o provedor e resolve ou alerta, com limite menor que a retenção da chave nos meios de resposta imediata; e agendar a primeira consulta na mesma transação que grava `processando`. Porque: notificações se perdem, o processo pode cair antes de agendar, e o reenvio seguro acaba quando a chave vence.
21. **DEVE** tratar a notificação como dica a validar: confirmar autenticidade (assinatura), identificador do evento já visto e, em caso de dúvida, consultar o recurso no provedor antes de agir. Porque: notificação forjada ou reordenada não pode mover dinheiro ou liberar produto.
22. **DEVERIA** definir expiração por meio de pagamento (autorização em duas etapas, boleto vencido, transferência não paga) que leva a `cancelada`/`falhou` por tempo. Porque: sem expiração a intenção fica eternamente pendente.
23. **DEVE** em duas etapas capturar antes de a autorização expirar, ou cancelar explicitamente. Porque: captura tardia falha e a reserva some, deixando um produto entregue sem cobrança.

### Credenciais, tokens e atualização de meio de pagamento

24. **DEVE** coletar dados de cartão apenas por mecanismo isolado do provedor (página hospedada, campos em quadro isolado, SDK) e armazenar somente o token e metadados não sensíveis. Porque: tirar o dado bruto dos seus sistemas reduz o escopo de conformidade de centenas de controles a um questionário simples.
25. **DEVE** nunca registrar em logs, métricas, rastros, filas ou ferramentas de suporte o número completo, o código de verificação ou qualquer campo bruto de cartão. Porque: log é onde o dado "que nunca tocou o sistema" costuma vazar e puxa o sistema inteiro para o escopo.
26. **DEVE** associar o token a um **cliente** e a um **mandato** (consentimento de cobrança futura, com data, escopo e valor/frequência acordados). Porque: cobrança recorrente sem consentimento comprovado é contestável e pode ser bloqueada.
27. **DEVE** manter mais de um meio de pagamento por cliente, com um padrão e uma ordem de preferência para retentativa. Porque: permite trocar o meio ao falhar sem cadastrar tudo de novo.
28. **DEVERIA** ativar atualização automática de dados de cartão (renovação de validade e número feita pelo emissor via rede) quando disponível. Porque: cartão expirado é a maior causa de falha involuntária em recorrência.
29. **DEVE** oferecer fluxo de atualização de meio de pagamento acessível por link seguro e curto (sem exigir login completo quando possível), e ao receber um novo meio de pagamento reexecutar imediatamente a cobrança pendente. Porque: cada dia de atraso reduz a chance de recuperação.
30. **DEVE** ao trocar o meio de pagamento atualizar **o campo que a cobrança em aberto realmente usa** (assinatura, cliente ou padrão). Porque: atualizar o campo errado faz as retentativas continuarem no cartão ruim.
31. **DEVE** isolar a abstração de provedores em uma interface própria (criar intenção, confirmar, capturar, cancelar, reembolsar, consultar, interpretar notificação) e mapear códigos de recusa do provedor para um vocabulário interno pequeno (ver tabela em Decisões). Porque: a regra de retentativa e a interface do cliente não podem depender de códigos de um fornecedor.
32. **DEVERIA** armazenar o código bruto do provedor junto ao código interno. Porque: a análise de causa raiz e a negociação com o provedor precisam do original.

### Retentativa e inadimplência

33. **DEVE** retentar somente recusas classificadas como **recuperáveis** e nunca as não recuperáveis; para estas, pedir novo meio de pagamento. Porque: retentar recusa não recuperável é inútil e pode ser penalizado pelo emissor.
34. **DEVE** limitar a política de retentativa por número máximo de tentativas **e** por janela de tempo total, ambos configuráveis. Porque: retentativa infinita vira cobrança abusiva e risco regulatório.
35. **DEVERIA** espaçar retentativas em intervalos crescentes em dias (por exemplo, dia 1, 3, 5, 7), alinhadas a eventos de caixa do pagador (início do mês, dia de salário) quando houver dados. Porque: recusa por saldo se resolve no tempo, não em minutos. Retentativa de **chamada técnica** (rede) é outro assunto: [resiliência](../resiliencia-e-tolerancia-a-falhas/).
36. **DEVE** abrir uma nova tentativa, com registro e chave de deduplicação próprios, a cada nova cobrança da régua, ligada à mesma intenção, e só depois que a anterior foi recusada em definitivo. Porque: tentativas distintas precisam de rastreio separado; só a repetição técnica da *mesma* tentativa reusa a chave (regra 8).
37. **DEVE** modelar a régua como máquina de estados da obrigação/assinatura: `em_dia → atrasada → em_recuperacao → suspensa → cancelada` (nomes ilustrativos), com prazos e ações por transição, e levá-la ao [ciclo de vida de assinaturas](./20-ciclo-de-vida-de-assinaturas.md). Porque: a consequência no produto precisa ser determinística e auditável.
38. **DEVE** comunicar cada degrau da régua (aviso de falha, aviso de próxima tentativa, aviso de suspensão iminente, confirmação de recuperação) respeitando as [preferências e o consentimento](./11-preferencias-e-consentimento-de-notificacoes.md); mensagens sobre cobrança são transacionais, mas o conteúdo deve ser claro, sem dado sensível, com link seguro para corrigir. Porque: a maior parte da recuperação vem do pagador agir, não da retentativa cega.
39. **DEVE** parar toda retentativa e comunicação assim que a obrigação for paga, cancelada, perdoada ou entrar em disputa. Porque: cobrar quem já pagou é o pior erro de inadimplência.
40. **DEVE** definir a consequência final (suspender acesso, rebaixar plano, cancelar, enviar a cobrança externa) como configuração de produto, nunca como efeito colateral do número de tentativas. Porque: cada negócio tem tolerância diferente e muda com o tempo.
41. **DEVERIA** permitir pausa da régua por exceção operacional (incidente do provedor, negociação em andamento) sem alterar estados passados. Porque: falha do provedor não pode virar inadimplência do cliente.
42. **EVITAR** cobrar valor parcial automaticamente para "ao menos receber algo" sem regra de negócio e consentimento. Porque: complica a fatura, o razão e a conciliação.

### Reembolsos

43. **DEVE** modelar o reembolso como entidade própria ligada à captura original (valor, motivo, estado, identificador no provedor, chave de deduplicação). Porque: pode haver vários reembolsos parciais por cobrança e cada um segue o seu ciclo.
44. **DEVE** validar que a soma dos reembolsos, **incluídos os pendentes**, não excede o valor capturado menos o valor em disputa, reservando o valor na mesma transação que cria o reembolso (atualização condicional ou bloqueio) e devolvendo a reserva se ele falhar. Porque: reembolsar mais do que se recebeu é perda direta, e dois pedidos concorrentes passam juntos por uma soma apenas lida.
45. **DEVE** antes da captura (autorização em aberto) **cancelar** a autorização em vez de reembolsar. Porque: custa menos e o pagador nunca vê a cobrança no extrato.
46. **DEVE** devolver o valor ao **meio de pagamento original**, salvo política explícita e controlada de crédito em conta. Porque: devolver a outro destino é vetor de lavagem e de fraude.
47. **DEVE** tratar o reembolso como assíncrono (pendente, bem-sucedido, falhou), com estado de falha e plano de contorno (devolução por outro canal, com aprovação humana). Porque: reembolso pode falhar semanas depois (cartão cancelado, conta encerrada).
48. **DEVE** emitir [nota de crédito ou documento equivalente](./21-faturamento-e-documentos-de-cobranca.md) para cada reembolso, ajustando impostos. Porque: o reembolso muda o documento fiscal e o razão.
49. **DEVE** bloquear reembolso manual a uma cobrança com disputa aberta e direcionar à resposta da disputa. Porque: o pagador receberia duas vezes.
50. **DEVE** exigir autorização e registrar o autor para reembolsos acima de um limite e para qualquer reembolso manual (ver [backoffice](./25-arquitetura-de-backoffice.md)). Porque: reembolso é um dos canais de fraude interna mais simples.
51. **DEVERIA** reembolsar proativamente apenas quando o custo esperado da disputa supera o do reembolso e a política permite. Porque: reembolsar sempre perde receita legítima, e nunca reembolsar paga tarifa de disputa sobre o que se perderia de qualquer jeito.

### Disputas e estornos

52. **DEVE** modelar a disputa como entidade própria (motivo, valor contestado, moeda, prazo de resposta, estado, evidências enviadas, decisão) ligada à captura. Porque: pode haver mais de uma disputa por cobrança e o valor pode diferir da captura (câmbio, parcial, agregação de recorrências).
53. **DEVE** tratar a abertura da disputa como evento financeiro imediato: retenção do valor contestado e da tarifa no razão, sem esperar a decisão. Porque: o provedor já debitou o saldo.
54. **DEVE** rastrear o prazo de resposta com alerta (a janela é de poucos dias) e montar um pacote de evidências automático a partir dos próprios dados (autenticação do pagador, histórico de uso, entrega, comunicações, termos aceitos, IP/dispositivo). Porque: a maioria das disputas perdidas é por falta de resposta.
55. **DEVE** lançar o desfecho como evento: *ganha* reverte a retenção; *perdida* converte a retenção em perda definitiva (e a tarifa permanece). Porque: o razão deve reproduzir cada fase.
56. **DEVE** prever "vitória tardia" e reabertura (decisão revertida depois), portanto não considerar a perda como estado absolutamente final. Porque: emissores ajustam depois.
57. **DEVE** monitorar a **taxa de disputas** por tipo de meio de pagamento e por segmento e agir antes de atingir limites externos. Porque: passar do limite leva a multas, programas de monitoramento e perda da capacidade de cobrar.
58. **DEVE** responder imediatamente a pedidos de informação (pré-disputa): resolver com prova ou reembolso integral, sem deixar escalar. Porque: pedido ignorado vira estorno formal quase impossível de reverter.
59. **EVITAR** reembolsar "para o cliente retirar a disputa" depois de aberta; a disputa só se encerra pelo processo. Porque: pode-se perder o valor duas vezes.

### Razão contábil

60. **DEVE** lançar no [razão de partidas dobradas](./18-razao-contabil-de-partidas-dobradas.md) um conjunto de partidas por evento financeiro, com a chave do efeito (regra 15) como chave de idempotência. Porque: razão e estado do pagamento nunca podem divergir por reprocessamento.
61. **DEVE** manter contas separadas para: recebíveis do provedor (valor capturado mas ainda não liquidado), caixa/banco (liquidado), tarifas do provedor, reservas e retenções de disputa, reembolsos e perdas por inadimplência. Porque: cada uma tem prazo e conciliação próprios.
62. **DEVE** lançar nunca sobrescrevendo ou apagando: correções são novas partidas de estorno e relançamento. Porque: o razão é imutável.
63. **DEVE** deixar a tarifa do provedor ser lançada na liquidação (quando conhecida) e não na captura, ou usar estimativa com ajuste. Porque: o valor real só existe no relatório de liquidação.
64. **DEVE** usar a moeda do pagamento e a de liquidação explicitamente, registrando taxa e diferença cambial. Porque: o valor liquidado pode diferir do cobrado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A cobrança é de valor conhecido e a entrega é imediata | Autorização e captura em um passo | Duas etapas: autorizar na compra, capturar na entrega, dentro da validade |
| Valor final pode ser menor que o autorizado | Duas etapas com captura parcial; o restante é liberado | Capturar o valor integral |
| A resposta do provedor é *desconhecido* | Marcar `processando`, consultar pela referência da tentativa, aguardar notificação | Nunca abrir tentativa nova antes de resolver |
| A consulta não encontra a tentativa | Reenviar a mesma tentativa, com a mesma chave e os mesmos parâmetros, se a chave ainda está dentro da retenção do provedor | Chave vencida: não reenviar; revisão e conciliação decidem se a tentativa ficou sem efeito |
| O pagador troca o meio com tentativa em `processando` | Guardar o novo meio, resolver a tentativa aberta e só então abrir outra | Sem tentativa aberta: abrir tentativa nova na hora |
| Recusa é recuperável (saldo, falha temporária, limite) | Retentar conforme régua, com tentativa e chave novas | Se não recuperável: parar retentativas e pedir novo meio de pagamento |
| Recusa exige autenticação do pagador | Estado `requer_acao`, convidar o pagador (em recorrência: link seguro de retorno) | Tratar como não recuperável se o pagador não agir no prazo |
| Meio de pagamento é assíncrono (débito, boleto, transferência) | Estado `processando` até notificação; nada liberado antes se o risco for alto | Para valores baixos e histórico bom, liberar condicionalmente |
| Precisa aceitar cartões | Coleta isolada pelo provedor + token | Coleta direta só com avaliação de conformidade completa e justificativa |
| Mais de um provedor é necessário (cobertura, custo, redundância) | Interface interna única + roteamento por regra e por falha | Um provedor só, atrás da mesma interface (custo baixo de trocar depois) |
| Consumidor desiste no prazo legal de arrependimento de compra a distância (no Brasil, 7 dias da assinatura ou do recebimento) | Reembolso integral, de imediato e com atualização monetária, qualquer que seja a política comercial | Fora do prazo ou da hipótese legal: política do produto |
| O pagador pede reembolso antes da captura | Cancelar autorização | Reembolso (total ou parcial) após captura |
| Há disputa aberta e o pagador pede reembolso | Responder a disputa (aceitar, se for devolver) | Reembolso normal |
| Falha do provedor afeta muitas cobranças | Pausar régua e retentativas, reprocessar depois | Seguir a régua normal |
| Reembolso falhou | Alerta e devolução por outro canal com aprovação | Aguardar a janela de retorno do provedor |
| Disputa não vale o custo de defesa | Aceitar e registrar a perda | Defender com pacote automático de evidências |
| Recorrência com cartão expirado | Atualização automática do emissor, depois link de atualização | Aviso e régua padrão |

**Mapeamento interno de recusa (vocabulário mínimo sugerido).**

| Classe interna | Exemplos | Retentar? | Ação ao pagador |
|---|---|---|---|
| `temporaria` | falha do emissor, erro de processamento, tempo esgotado confirmado | sim, cedo | nenhuma |
| `fundos_ou_limite` | saldo ou limite insuficiente | sim, espaçada | aviso, convite a trocar meio |
| `autenticacao_necessaria` | emissor exige desafio | não sem o pagador | link para autenticar |
| `meio_invalido` | expirado, número inválido, conta encerrada | não | atualizar meio de pagamento |
| `bloqueada_pelo_emissor` | perdido, roubado, revogado, não permitido | não | outro meio de pagamento |
| `suspeita_de_fraude` | bloqueio de risco | não automaticamente | revisão (ver [segurança](../seguranca-por-design/)) |

> Nota (posição minoritária): parte da literatura defende retentativa **por modelo** (aprendizado de melhor hora e sinais por emissor) em vez de calendário fixo, e há quem defenda poucas tentativas (máximo 3) com mais comunicação. A posição dominante em sistemas novos é: começar com calendário fixo e curto, medir recuperação por tentativa e só então otimizar. Modelos de aprendizado só compensam com volume alto.

> Nota (posição minoritária): alguns autores admitem **guardar o número de cartão** no próprio sistema criptografado (cofre próprio) para ganhar portabilidade entre provedores. É defensável para volume muito alto, mas assume a auditoria completa. A posição dominante é tokenizar no provedor e, se precisar de portabilidade, usar migração de tokens entre provedores certificados.

## Checklist

**Ao planejar**

- [ ] Obrigação, intenção e tentativa modeladas como entidades separadas.
- [ ] Tabela de estados e transições permitidas escrita, com os estados terminais marcados.
- [ ] Chave de deduplicação definida por tentativa, persistida antes da chamada, com unicidade garantida pelo banco e no máximo uma tentativa aberta por intenção.
- [ ] Prazo de retenção da chave no provedor conhecido, e reenvio automático limitado a ele.
- [ ] Classificação de respostas do provedor em sucesso, recusa e desconhecido; procedimento de consulta para o desconhecido, inclusive quando a consulta não encontra a tentativa.
- [ ] Notificações assíncronas: verificação, deduplicação por identificador de evento, tolerância a reordenação, job de varredura de pendentes.
- [ ] Coleta de dados de cartão isolada e confirmação de que nenhum campo bruto entra em logs ou filas.
- [ ] Mandato de cobrança recorrente e fluxo de atualização do meio de pagamento definidos.
- [ ] Vocabulário interno de recusa mapeado dos códigos do provedor.
- [ ] Política de retentativa (intervalos, máximo de tentativas, janela total) e régua de comunicação com a consequência final.
- [ ] Reembolso total e parcial, vínculo com a captura, regra de soma, aprovação por limite.
- [ ] Fluxo de disputa: prazos, pacote de evidências, alertas, desfechos e vitória tardia.
- [ ] Plano de contas do razão para recebíveis, caixa, tarifas, retenções, reembolsos e perdas.
- [ ] Interface do provedor abstrata e testes com simulador de provedor (falhas, atrasos, duplicatas, reordenação).
- [ ] Alertas: pendentes antigos, taxa de recusa, taxa de disputa, reembolsos falhos, divergência na conciliação.

**Ao revisar**

- [ ] Alguma chamada ao provedor ocorre com transação de banco aberta ou antes de persistir a intenção?
- [ ] Algum caminho trata tempo esgotado como falha e retenta com chave nova?
- [ ] Algum caminho abre tentativa nova com a anterior ainda sem resultado, ou reusa a chave de uma tentativa já recusada?
- [ ] O produto é liberado a partir do redirecionamento do cliente?
- [ ] Existe condição de corrida entre retorno síncrono e notificação (atualização condicional)?
- [ ] A retentativa distingue recusa recuperável da não recuperável?
- [ ] A retentativa para quando a obrigação é paga, cancelada ou disputada?
- [ ] Reembolso e disputa podem se somar além do capturado, inclusive com dois reembolsos simultâneos ou pendentes?
- [ ] Todos os eventos têm partidas no razão com idempotência e sem edição de linhas anteriores?
- [ ] Algum dado de cartão em log, exportação, ferramenta de suporte ou ambiente de teste?
- [ ] Valores em inteiro com moeda; arredondamento definido?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cobrança dupla após lentidão do provedor | Estado `processando` + consulta; repetir a mesma tentativa com a mesma chave |
| Toda retentativa da régua volta com a mesma recusa, na hora | Chave reusada depois da recusa: abrir tentativa nova, com chave nova |
| Chave de deduplicação gerada dentro da função que chama o provedor | Gerar e persistir antes, uma por tentativa |
| Tempo esgotado marca pagamento como `falhou` e dispara nova cobrança | Classe *desconhecido*; resolver por consulta |
| Produto liberado quando o navegador volta da página de pagamento | Liberar só por notificação servidor a servidor ou consulta |
| Status do pagamento sobrescrito por qualquer notificação | Máquina de estados com transições permitidas e atualização condicional |
| Intenção `sucedida` volta a `falhou` por notificação tardia | Ignorar e registrar; reembolso/disputa são eventos novos |
| Retentativa diária por 30 dias, mesmo para cartão roubado | Classificar recusa; parar nas não recuperáveis; limitar tentativas e janela |
| Cliente atualiza cartão e continua sendo cobrado no antigo | Atualizar o campo usado pela cobrança; reexecutar a pendente |
| Cobrança continua após pagamento manual ou cancelamento | Parar régua e retentativas em qualquer saída da inadimplência |
| Régua sem comunicação ao pagador | Mensagem a cada degrau com link seguro de correção |
| Reembolso maior que o capturado (soma de parciais) | Reservar o valor em atualização condicional, contando pendentes |
| Reembolso emitido durante disputa aberta | Bloquear; aceitar ou contestar a disputa |
| Reembolso para conta diferente da original | Devolver ao meio original; exceção só com aprovação e registro |
| Disputas perdidas por prazo | Alerta por prazo e pacote automático de evidências |
| Número de cartão em log, fila ou planilha | Remover, rotacionar e tokenizar; filtro de campos sensíveis |
| Código do provedor espalhado pelas regras de negócio | Interface própria e vocabulário interno de recusa |
| Razão e estado divergem após reprocessamento | Partidas idempotentes por efeito: (tipo, objeto financeiro no provedor) |
| Valor em ponto flutuante | Inteiro na menor unidade e moeda explícita |
| Intenção eternamente pendente | Expiração por meio de pagamento e job de varredura |
| Retentativa manual de operador sem chave | Ação de suporte passa pelo mesmo `cobrar`: resolve a tentativa aberta ou abre outra só após recusa |

## Exemplo agnóstico

Esquema neutro (SQL padrão) e pseudocódigo do caminho feliz e do caminho ambíguo.

```sql
CREATE TABLE intencao_pagamento (
  id               UUID PRIMARY KEY,
  obrigacao_id     UUID NOT NULL,
  valor            BIGINT NOT NULL,             -- menor unidade da moeda
  moeda            CHAR(3) NOT NULL,
  estado           VARCHAR(20) NOT NULL,        -- criada, requer_acao, processando, autorizada, sucedida, falhou, cancelada
  meio_pagamento_id UUID,
  valor_capturado  BIGINT NOT NULL DEFAULT 0,
  valor_reembolsado BIGINT NOT NULL DEFAULT 0,  -- inclui reembolsos pendentes (reserva)
  valor_em_disputa BIGINT NOT NULL DEFAULT 0,
  versao           INT NOT NULL DEFAULT 0
);

CREATE TABLE tentativa_pagamento (
  id               UUID PRIMARY KEY,
  intencao_id      UUID NOT NULL REFERENCES intencao_pagamento(id),
  numero           INT NOT NULL,
  chave_dedup      VARCHAR(64) NOT NULL UNIQUE, -- gerada uma vez por tentativa, antes da chamada
  chave_vence_em   TIMESTAMP NOT NULL,          -- 1º envio + retenção do provedor, com folga
  valor            BIGINT NOT NULL,             -- parâmetros congelados: o reenvio é idêntico
  meio_pagamento_id UUID NOT NULL,
  ref_provedor     VARCHAR(100),                -- identificador devolvido pelo provedor
  resultado        VARCHAR(20),                 -- nulo = aberta; sucesso, recusada, sem_efeito
  classe_recusa    VARCHAR(30),                 -- vocabulário interno
  codigo_bruto     VARCHAR(100),
  criada_em        TIMESTAMP NOT NULL,
  UNIQUE (intencao_id, numero)
);
-- índice único parcial em (intencao_id) onde resultado é nulo: uma tentativa aberta por intenção

CREATE TABLE evento_pagamento (                  -- somente inserção
  id               UUID PRIMARY KEY,
  intencao_id      UUID NOT NULL,
  tipo             VARCHAR(40) NOT NULL,          -- tentativa_enviada, captura, reembolso, disputa_aberta, disputa_ganha...
  id_externo       VARCHAR(100),                  -- objeto financeiro no provedor: cobrança, reembolso, disputa
  estado_anterior  VARCHAR(20),
  estado_novo      VARCHAR(20),
  ocorrido_em      TIMESTAMP NOT NULL,
  UNIQUE (tipo, id_externo)                       -- um efeito por objeto, venha do retorno ou da notificação
);
```

```text
funcao cobrar(intencao_id):                # chamada pelo pagador, pela régua ou pelo suporte
    # 1. Persistir antes de chamar
    em transacao curta:
        i = ler intencao (intencao_id) com bloqueio
        se i.estado nao em {criada, falhou}: retornar i      # processando: quem age é resolver()
        t = nova tentativa (numero = max+1, chave_dedup nova, chave_vence_em,
                            valor e meio copiados de i)
        transicionar(i, para=processando)
        agendar resolver(t.id) em 30s, 2min, 10min ...       # mesma transação: sobrevive à queda
    enviar(t)

funcao enviar(t):                          # 2. fora de transação; repetível dentro da validade da chave
    resp = provedor.criar_cobranca(referencia = t.id, chave_dedup = t.chave_dedup,
                                   valor = t.valor, meio = t.meio_pagamento_id)
    classe = classificar(resp)             # sucesso | recusada | desconhecido
    se classe != desconhecido: aplicar_resultado(t, classe, resp)
    # desconhecido (tempo esgotado, conexão cortada, 5xx): a tentativa segue aberta

funcao resolver(tentativa_id):             # agenda, varredura de pendentes e suporte
    t = ler tentativa; se t.resultado nao nulo: retornar
    r = provedor.consultar(referencia = t.id)
    se r definitivo: aplicar_resultado(t, r.classe, r)
    senao se r em andamento: reagendar
    senao se agora < t.chave_vence_em: enviar(t)             # não encontrada: MESMA chave e parâmetros
    senao: abrir item de revisao(t)                          # chave vencida: nunca reenviar

funcao aplicar_resultado(t, classe, r):    # retorno síncrono, consulta e notificação passam aqui
    em transacao:
        i = ler intencao (t.intencao_id) com bloqueio
        inserir evento (tipo = classe == sucesso ? 'captura' : 'recusa', id_externo = r.id_cobranca)
            -- violação de (tipo, id_externo): já aplicado, desfazer e retornar
        se transicao de i nao permitida: registrar e retornar
        atualizar t (resultado, ref_provedor = r.id_cobranca, classe_recusa) e i (estado, valores)
        se classe == sucesso: partidas no razão (chave = 'captura:' + r.id_cobranca) e liberar produto (saída)
        senao: agendar regua_inadimplencia(i.obrigacao)

funcao ao_receber_notificacao(msg):
    validar assinatura(msg); se invalida: rejeitar
    t = tentativa por msg.referencia (nosso id) ou, na falta, por ref_provedor
    se t ausente: guardar em pendencias, alertar e retornar 200
    r = provedor.consultar(t.id)                             # confirma, não confia no corpo
    se r definitivo: aplicar_resultado(t, r.classe, r)       # repetição cai na unicidade
    retornar 200

funcao regua_inadimplencia(obrigacao):
    # dia 0: recusa recuperável -> aviso + link; dia 3: retentar; dia 7: retentar + aviso de suspensão;
    # dia 14: última tentativa; dia 15: aplicar consequência configurada (suspender/cancelar)
    # em qualquer pagamento, cancelamento ou disputa: parar tudo
    se classe_recusa em {meio_invalido, bloqueada_pelo_emissor}:
        enviar aviso 'atualize o meio de pagamento'; nao retentar
    senao:
        retentar no proximo degrau: cobrar(intencao)   # tentativa e chave novas, mesma intenção

funcao reembolsar(intencao_id, valor, chave_pedido):
    em transacao:
        se existe reembolso com chave_pedido: retornar o existente      # coluna única
        UPDATE intencao_pagamento SET valor_reembolsado = valor_reembolsado + :valor
         WHERE id = :intencao_id AND estado = 'sucedida' AND valor_em_disputa = 0
           AND valor_capturado - valor_reembolsado >= :valor            # reserva; pendentes contam
        se afetou 0 linhas: recusar
        criar reembolso (chave_pedido, chave_dedup própria, estado pendente)
    provedor.reembolsar(...)    # assíncrono: resultado por notificação ou consulta
    # ao confirmar falha: devolver a reserva (valor_reembolsado - valor) uma única vez, com o estado
```

Partidas do razão por evento (conjunto ilustrativo):

| Evento | Débito | Crédito |
|---|---|---|
| Captura de 100, com fatura já emitida | Recebível do provedor 100 | Contas a receber do cliente 100 |
| Liquidação (100 menos tarifa 3) | Caixa 97; Despesa de tarifa 3 | Recebível do provedor 100 |
| Reembolso de 40, com nota de crédito já emitida | Contas a receber (ou saldo credor) do cliente 40 | Recebível do provedor (ou caixa) 40 |
| Disputa aberta (100 + tarifa 15) | Valores em disputa 100; Despesa de tarifa 15 | Recebível do provedor/caixa 115 |
| Disputa perdida | Perda por disputa 100 | Valores em disputa 100 |
| Disputa ganha | Recebível do provedor/caixa 100 | Valores em disputa 100 |

A receita nasce na emissão da fatura e se reduz na nota de crédito ([21](./21-faturamento-e-documentos-de-cobranca.md)); captura e reembolso só movem o contas a receber. Só a venda sem documento de cobrança credita receita na captura e a reduz no reembolso.

## Referências

**Livros**

- Alex Xu, *System Design Interview – An Insider's Guide, Volume 2*, cap. 11 "Payment System" — https://newsletter.pragmaticengineer.com/p/designing-a-payment-system — embasa: fluxo de pagamento de entrada, página hospedada e token do provedor para reduzir o escopo de conformidade, estados da ordem de pagamento (não iniciada, executando, sucesso, falha), tabela de estados de apenas inserção, chave de deduplicação com restrição de unicidade, retentativa com espera exponencial, fila de mensagens mortas, conciliação com arquivo de liquidação e razão de partidas dobradas (trecho oficial do capítulo divulgado pelo autor).
- Carol Coye Benson, Scott Loftesness, *Payments Systems in the U.S.* (não aberto: citado por conhecimento consolidado), caps. sobre cartões e transferências — embasa: ciclo autorização, captura e liquidação; papéis de emissor, adquirente e rede; natureza assíncrona dos meios de débito em conta; confirmado pelo conteúdo aberto de autorização/captura e disputas na documentação listada abaixo.

**Artigos/papers**

- Stripe Engineering, *Designing robust and predictable APIs with idempotency* (Stripe Engineering) — https://stripe.com/blog/idempotency — embasa: falhas ambíguas, chave de idempotência por operação lógica, pontos de recuperação, retentativa com espera exponencial e jitter.
- Airbnb Engineering, *Avoiding Double Payments in a Distributed Payments System* (não aberto: acesso negado, HTTP 403; citado por conhecimento consolidado, sem URL) — embasa: uma chave de idempotência por operação e classificação de erros em retentáveis e não retentáveis; a regra de nunca retentar com chave nova é confirmada pelo artigo aberto de Stripe acima.

**Blogs**

- The Pragmatic Engineer, *Designing a payment system* (trecho do capítulo, por Alex Xu) — https://newsletter.pragmaticengineer.com/p/designing-a-payment-system — embasa: fluxo de pagamento por página hospedada, conciliação e fila de mensagens mortas.

**Sites/guias de referência**

- Stripe Docs, *Automate payment retries* (retentativas de cobranças recusadas) — https://docs.stripe.com/billing/revenue-recovery/smart-retries — embasa: recusa definitiva versus recuperável, política de tentativas e duração máxima, ordem de meios de pagamento na retentativa, atualização do campo correto, resultado final configurável (cancelar, marcar não paga, manter vencida, pausar), retentativas de débito em conta com mandato e limites.
- Stripe Docs, *How disputes work* — https://docs.stripe.com/disputes/how-disputes-work — embasa: alerta antecipado de fraude, consulta pré-disputa, retenção do valor mais tarifa, prazo de resposta de poucos dias, decisão em meses, vitória tardia, disputas parciais e por conversão cambial, bloqueio de reembolso durante a disputa.
- Stripe Docs, *Refund and cancel payments* — https://docs.stripe.com/refunds — embasa: reembolso parcial múltiplo limitado ao valor original, cancelamento de autorização em vez de reembolso, falha de reembolso e retorno de fundos, estorno de cobrança recente, risco de reembolso duplicado com disputa, número de referência de rastreio.
- Stripe Docs, *Payment status updates* — https://docs.stripe.com/payments/payment-intents/verifying-status — embasa: estados da intenção de pagamento, estados assíncronos, liberação do produto por notificação e não pelo cliente, polling como alternativa menos confiável.
- Stripe Docs, *Place a hold on a payment method* — https://docs.stripe.com/payments/place-a-hold-on-a-payment-method — embasa: autorização e captura separadas, expiração da autorização em dias, captura parcial que libera o restante.
- Stripe Docs, *Integration security guide* — https://docs.stripe.com/security/guide — embasa: dado de cartão que não passa pelos servidores reduz obrigações de conformidade; dados não sensíveis que podem ser armazenados; coleta direta pode exigir mais de trezentos controles.
- Stripe Docs, *Idempotent requests* — https://docs.stripe.com/api/idempotent_requests — embasa: a repetição com a mesma chave devolve a resposta guardada, inclusive erro; a chave pode ser removida depois de pelo menos 24 horas (versão 1 da API) e, reusada depois disso, vale como requisição nova; parâmetros diferentes com a mesma chave geram erro.
- Brasil, Lei 8.078/1990 (Código de Defesa do Consumidor), art. 49 — https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm — embasa: desistência em 7 dias da assinatura ou do recebimento em contratação fora do estabelecimento comercial, com devolução imediata e atualizada dos valores pagos.
- PCI Security Standards Council, *Document Library* — https://www.pcisecuritystandards.org/document_library/ — embasa: existência do padrão de segurança de dados de cartão e dos padrões de provedor de serviço de token e de criptografia ponto a ponto (a página lista os documentos; não detalha tokenização nem redução de escopo).
