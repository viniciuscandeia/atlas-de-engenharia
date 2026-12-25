---
assunto: componentes-comuns-de-produto
topico: notificacoes-push-sms-e-in-app
resumo: "Particularidades dos canais push, SMS e caixa de entrada no aplicativo: ciclo de vida de tokens, garantias de entrega, custo e abuso de SMS, e modelo de lido/não lido consistente entre dispositivos."
quando_ler: "ao implementar ou revisar o envio por push, por SMS ou a caixa de notificações dentro do aplicativo, ou ao decidir qual canal usar para cada mensagem"
relacionados: [componentes-comuns-de-produto/10-arquitetura-de-notificacoes, componentes-comuns-de-produto/11-preferencias-e-consentimento-de-notificacoes, componentes-comuns-de-produto/12-entregabilidade-de-email, componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha]
---
# Canais push, SMS e caixa de entrada no aplicativo

## Conceitos

Este tópico trata do que é específico de cada canal além do e-mail. A orquestração multicanal (eventos, templates, filas, roteamento) está em [10-arquitetura-de-notificacoes](./10-arquitetura-de-notificacoes.md); preferências, consentimento e descadastro em [11-preferencias-e-consentimento-de-notificacoes](./11-preferencias-e-consentimento-de-notificacoes.md); reputação e autenticação de remetente de e-mail em [12-entregabilidade-de-email](./12-entregabilidade-de-email.md).

**Push móvel e web.** O servidor da aplicação nunca fala direto com o dispositivo. Ele entrega a mensagem a um *serviço de push* controlado pelo fornecedor da plataforma (sistema operacional ou navegador), que mantém a conexão com o aparelho, enfileira mensagens quando ele está offline e as entrega depois. O destino é um **identificador de registro** (token de dispositivo, ou *subscription* na web: endpoint mais chaves). Esse identificador é opaco, pertence ao par (aplicativo, instalação, ambiente) e pode mudar ou morrer sem aviso.

**Garantias reais do push.** O aceite do serviço de push (resposta de sucesso ou identificador de mensagem) significa apenas "aceita para entrega". Não significa entregue, exibida nem lida. O protocolo web padronizado descreve entrega "ao menos uma vez" com confirmação do agente do usuário e permite que o serviço desista antes do vencimento. Com validade zero, a mensagem é descartada se o dispositivo não estiver alcançável naquele instante. Push é canal de melhor esforço, com latência típica baixa e sem recibo universal.

**Payload visível versus silencioso.** Mensagem visível mostra título e corpo ao usuário e exige permissão de notificação do sistema. Mensagem silenciosa (de dados) acorda o aplicativo para sincronizar algo sem exibir nada; o sistema operacional a limita por orçamento de energia, estado do aplicativo (encerrado pelo usuário) e prioridade, e não a garante. No navegador, push silencioso não é permitido: todo push deve resultar em notificação visível.

**Prioridade, validade e colapso.** Três parâmetros controlam o comportamento no serviço de push: *prioridade* (entrega imediata ou adiada para economizar bateria), *validade/TTL* (por quanto tempo o serviço retém a mensagem) e *chave de colapso* (uma mensagem nova com a mesma chave substitui a pendente para o mesmo destino). Colapso evita que um aparelho que volta de horas offline receba 40 versões do mesmo estado.

**SMS.** Canal de maior alcance e maior custo unitário. Cada mensagem é cobrada por *segmento*. Texto em alfabeto básico de 7 bits cabe em 160 caracteres por segmento; qualquer caractere fora desse alfabeto (acentos fora da tabela, emoji, aspas tipográficas) muda a codificação para 16 bits e reduz o segmento a cerca de 70 caracteres. Mensagens longas são concatenadas, e cada parte consome um pouco menos de espaço útil por causa do cabeçalho (153 e 67 caracteres, respectivamente). O remetente costuma exigir registro (número dedicado, código curto, identificador alfanumérico ou cadastro de campanha) conforme o país; operadoras bloqueiam tráfego de remetente não registrado. O recibo de entrega vem da operadora, é assíncrono e pouco confiável: "entregue" pode faltar, atrasar ou ser sintético.

**Bombeamento de tráfego (SMS pumping).** Fraude em que bots disparam pedidos de SMS (código de verificação, cadastro, "enviar link") para números de faixas controladas pelo atacante, que recebe parte da tarifa de terminação. A vítima paga cada mensagem. Existe também a variante de baixo volume, distribuída, que fica abaixo de limiares. O ataque explora ponto de entrada público que dispara SMS sem fricção. Uso de SMS como segundo fator está em [identidade-e-acesso](../identidade-e-acesso/); abuso em geral em [seguranca-por-design](../seguranca-por-design/).

**Caixa de entrada no aplicativo (in-app inbox).** Lista persistente de notificações do usuário dentro do produto, com estado de leitura. É o único canal sob controle total do produto: sem terceiro entre servidor e tela, sem permissão do sistema, sem custo por mensagem, e com estado que pode ser a **fonte da verdade** de todos os canais. O modelo central tem duas entidades: a *notificação* (conteúdo, escrito uma vez) e a *entrada do destinatário* (uma por usuário, com `seen_at`, `read_at`, `archived_at`). Estado de leitura pertence ao usuário, não ao dispositivo.

Fora de escopo, com ponteiros: conexão em tempo real com o cliente (WebSocket, SSE, polling) em [apis-e-contratos](../apis-e-contratos/); recebimento do push e estado offline no cliente em [arquitetura-de-clientes](../arquitetura-de-clientes/); código de uso único como fator de autenticação em [identidade-e-acesso](../identidade-e-acesso/); abuso e fraude em geral em [seguranca-por-design](../seguranca-por-design/).

## Regras

### Tokens de dispositivo e subscriptions

1. **DEVE** modelar o token como registro próprio, separado do usuário: `(id, usuario_id, plataforma, ambiente, token, criado_em, ultimo_visto_em, estado)`, com unicidade em `(plataforma, ambiente, token)`. Porque: um usuário tem vários dispositivos e um token pode migrar de usuário (login alternado no mesmo aparelho).
2. **DEVE** fazer o cliente enviar o token ao servidor a cada inicialização do aplicativo e a cada callback de renovação, e o servidor tratar isso como upsert que atualiza `ultimo_visto_em`. Porque: o token muda após restauração de backup, reinstalação ou atualização do sistema, e o servidor não é avisado de outra forma.
3. **DEVE** vincular o token ao usuário autenticado atual e, no logout ou troca de conta, desassociar o token do usuário anterior. Porque: sem isso, notificações privadas chegam ao usuário errado no aparelho compartilhado.
4. **DEVE** remover (ou marcar como `invalido`) o token quando o serviço de push responder que ele não está mais registrado, e DEVE comparar o instante informado na resposta com a data do último registro antes de apagar. Porque: se o aplicativo registrou o token de novo depois do instante do erro, o token é válido.
5. **DEVE** distinguir erro de token de erro de payload antes de apagar. Resposta de argumento inválido pode ser payload malformado; apagar token por isso destrói registros bons. Porque: um bug de serialização não pode esvaziar a base de destinos.
6. **DEVE** separar ambientes (desenvolvimento e produção) no registro e no envio. Porque: token de um ambiente enviado ao serviço do outro é rejeitado como inválido e contamina a limpeza.
7. **DEVERIA** definir um limite próprio de obsolescência (ordem de 30 dias sem sinal) e marcar o token como `obsoleto`, deixando de enviar mensagens de baixo valor a ele; e executar poda periódica (job diário) dos que passaram do limite. Porque: o serviço de push também expira registros inativos (da ordem de meses) e tokens mortos inflam custo e distorcem taxas de entrega.
8. **DEVERIA** medir a taxa de falha por "dispositivo inativo/não registrado" como indicador de higiene da base. Porque: taxa crescente indica base envelhecida ou bug de registro.
9. **DEVE** tratar o endpoint de subscription web como segredo equivalente a credencial (quem o conhece pode enviar push ao usuário), servir a rota de registro só autenticada e com proteção contra requisição forjada. Porque: a rota que grava subscription é superfície de ataque.
10. **DEVE** (web) reassinar e reenviar a subscription ao servidor quando o navegador sinalizar mudança ou expiração dela; e remover a subscription quando o serviço de push responder "inexistente/expirada". Porque: subscription web expira e muda de endpoint silenciosamente.

### Payload, prioridade, validade e colapso

11. **DEVE** definir validade explícita por tipo de mensagem, nunca confiar no padrão. Mensagem útil só por minutos (código de acesso, alerta de chegada) recebe validade curta; lembrete recebe horas; conteúdo informativo, dias. Porque: entregar "seu código é 123456" 20 minutos depois de vencido é pior que não entregar.
12. **DEVE** usar chave de colapso em mensagens que representam *estado* (placar, "3 novas mensagens", progresso) e DEVE NÃO usá-la em mensagens que são *eventos distintos* (cada transação). Porque: colapso descarta a anterior; descarte de evento é perda de informação.
13. **DEVE** reservar prioridade alta a mensagens sensíveis ao tempo e iniciadas por ação humana ou segurança; todo o resto usa prioridade normal. Porque: o sistema operacional pune remetentes que abusam da prioridade alta (limita ou rebaixa) e prioridade alta custa bateria do usuário.
14. **DEVE** manter o payload pequeno (o limite é de poucos KB), com identificadores e texto curto; detalhes são buscados do servidor ao abrir. Porque: payload grande é rejeitado, e o conteúdo atravessa um serviço de terceiro.
15. **DEVE NÃO** colocar dado sensível no payload em claro (valores, documentos, códigos de segurança, dados pessoais). Na web o conteúdo pode ser cifrado ponta a ponta com as chaves da subscription; no móvel, enviar texto genérico e resolver o detalhe no aplicativo. Porque: o serviço de push e a tela de bloqueio veem o conteúdo.
16. **DEVERIA** usar push silencioso apenas como dica para sincronizar ("há dado novo"), nunca como único canal de um dado que precisa chegar. O cliente deve reconciliar com o servidor ao abrir. Porque: silencioso não é garantido e é limitado pelo sistema.
17. **DEVE** (web) declarar que todo push resulta em notificação visível e exibir sempre uma notificação ao receber o evento. Porque: navegadores exigem isso e podem revogar a permissão de quem não cumpre.
18. **DEVE** (web) identificar o servidor da aplicação com par de chaves assimétricas próprio (identificação voluntária do remetente), assinando tokens de curta duração (no máximo 24 h) com a origem do serviço de push como destinatário, e manter a chave estável. Porque: o serviço de push usa isso para atribuir abuso e restringir a subscription a um único servidor; trocar a chave exige nova subscription.

### Permissão do sistema operacional

19. **DEVE** pedir a permissão de notificação em contexto, depois de um gesto do usuário e após explicar o benefício concreto (uma pré-tela própria), e DEVE NÃO pedir na primeira abertura sem contexto. Porque: no sistema operacional e no navegador a recusa costuma ser definitiva e só reversível nas configurações do sistema; uma pré-tela permite recusar sem queimar o pedido real.
20. **DEVE** registrar o estado da permissão (concedida, negada, não perguntada, provisória) por dispositivo e usá-lo no roteamento: sem permissão, a mensagem cai para outro canal ou para a caixa de entrada. Porque: enviar push a um dispositivo sem permissão consome o orçamento e não chega.
21. **DEVE** tratar a permissão do sistema e a preferência de categoria do produto como camadas independentes: ambas precisam permitir o envio. Veja [11-preferencias-e-consentimento-de-notificacoes](./11-preferencias-e-consentimento-de-notificacoes.md).

### SMS

22. **DEVE** limitar a taxa de qualquer ponto de entrada que dispare SMS, por número de destino, faixa/prefixo de numeração, endereço de origem, dispositivo e conta, com atraso crescente entre reenvios ao mesmo número. Porque: rate limit não impede fraude, mas torna o ataque menos lucrativo.
23. **DEVE** manter lista de países permitidos por padrão negado e habilitar destinos apenas onde o produto tem clientes. Porque: o fraudador escolhe destinos de tarifa alta onde você não opera.
24. **DEVE** exigir fricção antes do envio em fluxos não autenticados (verificação anti-bot, confirmação por e-mail, conta já existente), e oferecer alternativa sem custo (e-mail, aplicativo autenticador) quando o SMS não for obrigatório. Porque: o ponto público sem fricção é o vetor do bombeamento.
25. **DEVE** conciliar periodicamente gasto de SMS por fluxo e país contra conversão (códigos digitados com sucesso, cadastros concluídos) e alertar sobre divergência e sobre prefixos sequenciais. Porque: ataques de baixo volume só aparecem na relação gasto/conversão.
26. **DEVE** definir teto de gasto (orçamento diário/mensal) por fluxo, com corte automático e alerta. Porque: limita o prejuízo máximo de um ataque não detectado.
27. **DEVERIA** consultar tipo de linha e operadora (consulta de número) antes de enviar em fluxos de risco e bloquear linhas fixas, virtuais ou operadoras associadas a tráfego inflado. Porque: reduz custo e fraude antes do envio.
28. **DEVE** normalizar o número para formato internacional canônico antes de limitar, deduplicar ou enviar. Porque: variações de formatação burlam limites por número.
29. **DEVE** calcular a codificação e o número de segmentos antes do envio, expor isso no template e preferir texto no alfabeto básico quando o custo importa; templates em português com acentos devem ser avaliados caso a caso, pois acentos fora do alfabeto básico dobram o custo por caractere. Porque: um único caractere fora da tabela pode dobrar ou triplicar a fatura de uma campanha.
30. **DEVE** usar remetente registrado e conforme a regra de cada país, separar remetentes por finalidade (transacional versus promocional) e respeitar a palavra de parada (STOP/SAIR) por remetente. Porque: tráfego não registrado é bloqueado e a reputação do remetente de marketing contamina o transacional.
31. **DEVE** tratar o recibo de entrega como sinal probabilístico: estados `aceito`, `enviado`, `entregue`, `falhou`, `desconhecido`, com tempo-limite para `desconhecido`; nunca bloquear fluxo de negócio esperando recibo. Porque: recibos faltam, atrasam e variam por operadora.
32. **DEVERIA** executar o envio com chave de idempotência por (evento, destinatário, canal) e deduplicar reenvios por usuário em janela curta. Porque: reentrega da fila ao menos uma vez geraria SMS cobrado em duplicidade.
33. **DEVE** respeitar janelas de silêncio e fuso do destinatário para SMS promocional ou informativo. Porque: SMS fora de hora é a reclamação mais cara e a que mais gera bloqueio.

### Caixa de entrada

34. **DEVE** guardar o estado de leitura por destinatário, nunca por dispositivo, e DEVE NÃO usar caixa local por dispositivo quando o produto é multi-dispositivo. Porque: caixa local mostra não lida em um aparelho o que já foi lida em outro.
35. **DEVE** separar `visto` (a lista foi exibida; zera o contador de selo) de `lido` (o usuário abriu ou agiu) e `arquivado`. Porque: o selo do sino e o item individual têm semânticas diferentes; fundir os dois zera o selo sem o usuário ter lido ou mantém o selo para sempre.
36. **DEVE** gravar primeiro no armazenamento e só depois publicar a mudança aos clientes conectados. Porque: se a publicação falhar, a reconciliação ao reconectar recupera o item; o inverso perde notificação.
37. **DEVE** fazer o cliente reconciliar ao abrir e ao reconectar, enviando um cursor e recebendo o delta em ordem, com limite por resposta e paginação depois. O cursor DEVE ser uma sequência de alteração por usuário, que cobre item novo e mudança de estado; instante de criação não serve, porque itens empatam, chegam atrasados e não registram a leitura feita em outro dispositivo. Porque: eventos em tempo real podem se perder; o servidor é a fonte da verdade.
38. **DEVE** atribuir um identificador único e estável a cada notificação *antes* de despachá-la a qualquer canal, e mapeá-lo aos identificadores que cada provedor devolver. Porque: é a base para deduplicar entre canais, correlacionar recibos e sincronizar leitura.
39. **DEVE** definir retenção por categoria (por exemplo, 30 a 90 dias para informativas, maior para segurança e financeiras) com expiração e remoção em lote por job, apagando também as entradas de destinatário. Porque: a caixa cresce sem limite e a consulta de lista degrada.
40. **DEVERIA** manter o contador de não lidos por consulta com índice parcial sobre `lido_em IS NULL` enquanto a ordem de grandeza permitir; passar a contador materializado só quando a contagem custar caro, e nesse caso incrementar e decrementar atomicamente, com recálculo periódico de reparo. Porque: o contador materializado ganha leitura barata, mas acumula deriva em corrida entre dispositivos e em falha parcial.
41. **DEVERIA** limitar a contagem exibida (por exemplo "99+") e contar com teto no servidor. Porque: contar milhões de linhas por abertura de tela é custo sem valor.
42. **DEVE** ao marcar como lida em um dispositivo gravar o estado e propagar evento aos demais dispositivos do mesmo usuário; "marcar tudo como lido" deve ser operação em lote com limite de instante (lê tudo criado até T), não apagar o que chegar depois. Porque: sem o limite, notificações novas chegadas durante a operação são marcadas como lidas sem o usuário vê-las.
43. **DEVERIA** gravar a notificação na caixa mesmo quando o canal principal foi push, para que ela sobreviva à bandeja do sistema (que o usuário limpa) e sirva de histórico. Porque: push é efêmero, a caixa é o registro.

### Escolha de canal e duplicidade

44. **DEVE** escolher o canal por urgência, necessidade de prova e custo (ver Decisões) e DEVE NÃO enviar a mesma notificação por todos os canais por padrão. Porque: duplicidade irrita o usuário e multiplica custo.
45. **DEVERIA** usar escalonamento em vez de fan-out: entregar primeiro no canal mais barato e presente (caixa de entrada, push); cair para o próximo (e-mail, SMS) apenas se não houver visto/lido/ação dentro de uma janela definida para a categoria. Porque: reduz custo e duplicidade, e preserva SMS para o que justifica.
46. **DEVE** cancelar o envio pendente em canal de escalonamento quando o estado central indicar que o usuário já viu ou agiu em qualquer canal. Porque: "se viu em um lugar, está visto em todos".
47. **DEVE** limitar a frequência por usuário e canal (cota diária, agrupamento de eventos em resumo) com precedência de mensagens críticas. Porque: excesso de notificação leva à revogação da permissão, que é irreversível na prática.
48. **EVITAR** push silencioso, e-mail ou SMS como únicos portadores de uma ação obrigatória do usuário. Porque: nenhum tem entrega garantida; a ação deve estar disponível no produto e a notificação apenas avisa.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Mensagem sensível ao tempo, sem custo marginal aceitável por SMS, usuário com aplicativo e permissão | Push de prioridade alta, validade curta, e item na caixa | Se não há permissão ou aplicativo, e-mail ou item na caixa |
| Mensagem é estado que se atualiza (progresso, contagem) | Push com chave de colapso, validade média | Se são eventos distintos, sem colapso |
| Mensagem exige alcance mesmo sem aplicativo e é crítica (alerta financeiro, entrega no prazo) | SMS, com remetente registrado e teto de gasto | Se há alternativa gratuita equivalente (push/e-mail), usá-la antes |
| Mensagem é informativa, não urgente | Caixa de entrada, com e-mail em resumo | Push só se o usuário optou por essa categoria |
| Mensagem leva dado sensível | Texto genérico no canal externo, detalhe na caixa ou no aplicativo autenticado | Cifrar o payload (web) se o canal permitir |
| Resposta do serviço de push indica token não registrado | Remover, após checar o instante contra o último registro | Se o erro é de argumento, validar payload antes de remover |
| Resposta indica erro temporário ou limite | Repetir com recuo exponencial e jitter, respeitando validade | Descartar quando a validade vencer |
| Fluxo não autenticado dispara SMS | Fricção anti-bot, limites por faixa, países permitidos, teto de gasto | Oferecer e-mail ou aplicativo autenticador |
| Contador de não lidos pequeno (centenas por usuário) | Contar por consulta com índice parcial | Contador materializado com reparo periódico se a contagem for gargalo |
| Produto multi-dispositivo | Estado de leitura por usuário na caixa central | Caixa local só se o produto é de dispositivo único |
| Canal de escalonamento tem custo (SMS) | Escalonar após janela sem visto/ação | Fan-out simultâneo só para criticidade máxima |

> Nota (posição minoritária): fornecedores de verificação recomendam, para códigos de uso único, migrar para produtos próprios de verificação com bloqueio automático de prefixos. A posição dominante nas fontes de engenharia é combinar controles do lado do produto (limites, países, fricção, conciliação gasto/conversão) com qualquer detecção do fornecedor, pois nenhum controle do fornecedor garante eficácia total.

> Nota (posição minoritária): materiais de design de sistemas costumam fixar limites numéricos (por exemplo 10 push/dia, 5 SMS/dia) e prazos (30 dias para obsolescência). Trate-os como valores iniciais de exemplo e calibre por categoria e por dados reais.

## Checklist

**Ao planejar**

- [ ] Existe tabela de tokens/subscriptions separada, com plataforma, ambiente, `ultimo_visto_em` e estado?
- [ ] Definidos, por categoria, canal primário, escalonamento, validade, prioridade e uso de colapso?
- [ ] Definida a política de permissão do sistema (pré-tela, momento do pedido, fallback sem permissão)?
- [ ] Definidos orçamento de SMS, países permitidos, limites por faixa/origem e conciliação gasto/conversão?
- [ ] Remetentes de SMS registrados e separados por finalidade?
- [ ] Definido o modelo da caixa: visto, lido, arquivado por destinatário, retenção por categoria, estratégia de contador?
- [ ] Identificador único de notificação atribuído antes do despacho a qualquer canal?
- [ ] Regra de deduplicação e cancelamento de escalonamento entre canais?
- [ ] Dados sensíveis fora do payload externo?

**Ao revisar**

- [ ] O cliente reenvia o token a cada abertura/renovação e o servidor faz upsert?
- [ ] Logout desassocia o token do usuário anterior?
- [ ] Remoção de token só ocorre por erro de token e após checar o instante do erro?
- [ ] Poda periódica de obsoletos e métrica de falha por token morto?
- [ ] Toda mensagem push tem validade explícita? Colapso só em mensagens de estado?
- [ ] Prioridade alta restrita a casos que a justificam?
- [ ] Todo endpoint que dispara SMS tem limite, fricção, países permitidos e teto de gasto?
- [ ] Número normalizado antes de limitar e deduplicar? Segmentos calculados antes do envio?
- [ ] Nenhum fluxo espera recibo de entrega para prosseguir?
- [ ] Estado de leitura é por usuário, com propagação a outros dispositivos e reconciliação por cursor?
- [ ] "Marcar tudo como lido" respeita limite de instante?
- [ ] Gravação antes da publicação em tempo real?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabela de usuários com coluna única de token | Tabela de dispositivos com N tokens por usuário e ciclo de vida |
| Token nunca removido; taxa alta de "não registrado" nos envios | Remoção por erro do provedor, poda por obsolescência, upsert a cada abertura |
| Apagar token em qualquer erro 4xx | Distinguir erro de token de erro de payload |
| Token permanece ligado ao usuário anterior após logout | Desassociar no logout e reassociar no login |
| Push sem validade; usuário recebe alerta de horas atrás | Validade por tipo de mensagem |
| Colapso em eventos distintos (transações perdidas) | Colapso só para estado |
| Toda mensagem em prioridade alta | Prioridade alta só para tempo-crítico; resto normal |
| Dado sensível no corpo do push visível na tela de bloqueio | Texto genérico, detalhe no aplicativo autenticado |
| Pedido de permissão na primeira abertura | Pré-tela em contexto, depois pedido do sistema |
| Tratar "aceito pelo serviço de push" como entregue ou lido | Medir ação/abertura no cliente; aceitar entrega como melhor esforço |
| Ação obrigatória só comunicada por push | Ação disponível no produto; notificação apenas avisa |
| Endpoint público "enviar código por SMS" sem limite | Limites por número, faixa, origem; fricção; países permitidos; teto de gasto |
| Fatura de SMS sobe sem aumento de conversão | Conciliação gasto/conversão por fluxo e país, alerta, bloqueio de prefixos |
| Templates com acento ou emoji sem cálculo de segmentos | Calcular codificação e segmentos; ajustar texto |
| Esperar recibo de SMS para liberar o fluxo | Recibo como sinal; tempo-limite e estado `desconhecido` |
| Mesmo aviso em push, SMS e e-mail simultâneos | Escalonamento com cancelamento por visto/ação |
| Caixa de entrada por dispositivo | Estado de leitura por usuário em fonte central |
| Selo do sino zerado ao marcar um item como lido, ou nunca zerado | Separar `visto` de `lido` |
| Contador materializado divergente entre dispositivos | Índice parcial ou contador com reparo periódico e atualização atômica |
| Publicar em tempo real antes de gravar | Gravar, depois publicar; reconciliar por cursor |
| Caixa sem expiração; consulta de lista lenta | Retenção por categoria e job de expiração |

## Exemplo agnóstico

Esquema neutro (SQL padrão) e fluxos em pseudocódigo.

```sql
-- destinos push
CREATE TABLE dispositivo (
  id              UUID PRIMARY KEY,
  usuario_id      UUID,                      -- NULL após logout
  plataforma      VARCHAR(16) NOT NULL,      -- movel_a, movel_b, web
  ambiente        VARCHAR(16) NOT NULL,      -- dev, prod
  token           TEXT NOT NULL,             -- web: endpoint + chaves da subscription
  permissao       VARCHAR(16) NOT NULL,      -- concedida, negada, nao_perguntada
  estado          VARCHAR(16) NOT NULL,      -- ativo, obsoleto, invalido
  criado_em       TIMESTAMP NOT NULL,
  ultimo_visto_em TIMESTAMP NOT NULL,
  UNIQUE (plataforma, ambiente, token)
);

-- notificação (conteúdo, escrita uma vez)
CREATE TABLE notificacao (
  id            UUID PRIMARY KEY,            -- determinístico: derivado do evento e da categoria
  evento_id     VARCHAR(64) NOT NULL,
  categoria     VARCHAR(32) NOT NULL,
  payload       TEXT NOT NULL,               -- título, corpo, ação, versão do template
  criado_em     TIMESTAMP NOT NULL,
  expira_em     TIMESTAMP NOT NULL
);

-- entrada por destinatário (estado de leitura)
CREATE TABLE caixa_entrada (
  usuario_id      UUID NOT NULL,
  notificacao_id  UUID NOT NULL,
  criado_em       TIMESTAMP NOT NULL,        -- copiado, para ordenação
  visto_em        TIMESTAMP,
  lido_em         TIMESTAMP,
  arquivado_em    TIMESTAMP,
  seq             BIGINT NOT NULL,           -- sobe a cada criação ou mudança de estado do item
  PRIMARY KEY (usuario_id, notificacao_id)
);
CREATE INDEX cx_lista ON caixa_entrada (usuario_id, criado_em DESC);
CREATE INDEX cx_delta ON caixa_entrada (usuario_id, seq, notificacao_id);
CREATE INDEX cx_nao_lidas ON caixa_entrada (usuario_id) WHERE lido_em IS NULL;

-- sequência por usuário, incrementada na transação que altera a caixa: a trava da linha
-- faz a ordem de confirmação ser a ordem da sequência
CREATE TABLE caixa_sequencia (usuario_id UUID PRIMARY KEY, ultima BIGINT NOT NULL);

-- tentativa por canal (recibos, custo, deduplicação)
CREATE TABLE entrega (
  notificacao_id UUID NOT NULL,
  usuario_id     UUID NOT NULL,
  canal          VARCHAR(16) NOT NULL,       -- push, sms, email, inbox
  chave_idemp    VARCHAR(128) NOT NULL UNIQUE, -- evento:destinatario:canal (push: mais o dispositivo)
  estado         VARCHAR(16) NOT NULL,       -- aceito, enviado, entregue, falhou, desconhecido
  id_externo     VARCHAR(128),
  segmentos      INT,                        -- SMS
  custo          NUMERIC(12,6),
  atualizado_em  TIMESTAMP NOT NULL
);
```

```text
funcao registrar_dispositivo(usuario, plataforma, ambiente, token, permissao):
    upsert dispositivo por (plataforma, ambiente, token):
        usuario_id = usuario; permissao = permissao
        estado = ativo; ultimo_visto_em = agora()

funcao logout(dispositivo_id):
    dispositivo.usuario_id = NULL        // não receberá mais mensagens do usuário anterior

funcao tratar_resposta_push(dispositivo, resposta):
    se resposta.tipo == TOKEN_NAO_REGISTRADO:
        se resposta.instante >= dispositivo.ultimo_visto_em:
            dispositivo.estado = invalido
    senao se resposta.tipo == ARGUMENTO_INVALIDO:
        se payload_valido(payload): dispositivo.estado = invalido
        senao: alertar_erro_de_payload()
    senao se resposta.tipo in {LIMITE, INDISPONIVEL}:
        reagendar(recuo_exponencial_com_jitter, ate = validade)

funcao notificar(evento, usuario, categoria):
    n = criar_notificacao_se_ausente(id = id_derivado(evento.id, categoria), ...)   // reentrega acha a mesma
    gravar caixa_entrada(usuario, n.id, seq = proxima_seq(usuario)) se ausente       // 1) grava
    publicar_para_clientes_conectados(usuario, n)     // 2) publica
    se permitido(usuario, categoria, 'push'):
        para cada d em dispositivos_ativos(usuario) com permissao == concedida:
            enviar_push_uma_vez(chave = evento.id:usuario:push:d.id, d, n.id, texto_generico, validade = ttl(categoria),
                        prioridade = prio(categoria),
                        chave_colapso = colapso(categoria, evento))
    se categoria.escalona_para_sms:
        agendar(em = agora() + janela(categoria), tarefa = escalonar_sms, n.id, usuario)

funcao escalonar_sms(n_id, usuario):
    se caixa_entrada(usuario, n_id).visto_em ou lido_em nao nulo: retornar   // já visto
    se agora() > n.expira_em: retornar
    num = normalizar_internacional(usuario.telefone)
    se nao permitido(usuario, n.categoria, 'sms') ou suprimido('sms', num): retornar   // mesma avaliação do tópico 11
    se em_silencio(usuario) e n.categoria nao e de seguranca:
        reagendar(em = fim_do_silencio(usuario)); retornar
    se nao pais_permitido(num) ou excedeu_limite(num, faixa(num), origem) ou excedeu_teto_gasto():
        retornar
    enviar_sms_uma_vez(chave = n.evento_id + ':' + usuario + ':sms', texto = texto_basico)

funcao marcar_tudo_lido(usuario, ate_instante):
    atualizar caixa_entrada set lido_em = agora(), seq = proxima_seq(usuario)
        onde usuario_id = usuario e lido_em nulo e criado_em <= ate_instante
    publicar_evento(usuario, 'estado_alterado')       // sincroniza demais dispositivos

funcao reconectar(usuario, cursor):
    // cursor = (seq, notificacao_id) do último item recebido; traz itens novos e mudanças de estado
    retornar itens de caixa_entrada onde (seq, notificacao_id) > cursor,
        ordem seq, notificacao_id, limite 200
    // cliente aplica por id (o mais recente vence) e repete enquanto a página vier cheia
```

## Referências

**Livros**

- Alex Xu, *System Design Interview: An Insider's Guide, Volume 1*, cap. 10 (Design a Notification System) — https://study-notes-dge.pages.dev/system-design/system-design-interview/volume1/ch10-notification-system — embasa: tabela de dispositivos separada do usuário, tratamento de tokens inválidos por código de erro, tokens inativos obsoletos, filas por canal, retentativa com recuo exponencial e fila de mensagens mortas, entrega ao menos uma vez, limite por usuário. (Livro não aberto diretamente: lido por resumo de capítulo de terceiros; as regras vêm confirmadas pelas outras fontes abertas.)

**Artigos/papers**

- RFC 8030, *Generic Event Delivery Using HTTP Push* — https://www.rfc-editor.org/rfc/rfc8030 — embasa: validade obrigatória, urgência, substituição por tópico, recibos, ao menos uma vez, aceite não implica entrega, ausência de confidencialidade ante o serviço de push.
- RFC 8292, *Voluntary Application Server Identification (VAPID) for Web Push* — https://www.rfc-editor.org/rfc/rfc8292 — embasa: identificação do servidor por chaves assimétricas, tokens de no máximo 24 h, restrição de subscription a um servidor, erros 401/403.

**Blogs**

- Twilio, *What Is SMS Pumping Fraud and How to Stop It* — https://www.twilio.com/en-us/blog/sms-pumping-fraud-solutions — embasa: funcionamento do bombeamento, variante de baixo volume, sinais (prefixos sequenciais, gasto sem conversão), limites, países permitidos, conciliação gasto/conversão, anti-bot.
- Courier, *Cross-channel notification state management* — https://www.courier.com/blog/cross-channel-notification-state-management — embasa: estados sincronizáveis (visto/lido), fonte central de estado, abordagens channel-first/central-first/event-first, identificador único antes do despacho.
- SuprSend, *In-app notification system design* — https://www.suprsend.com/post/in-app-notification-system-design — embasa: modelo notificação + entrada do destinatário, visto/lido/arquivado, índice parcial para contagem, retenção, gravar antes de publicar, reconexão por cursor.

**Sites/guias de referência**

- Twilio Docs, *Preventing messaging fraud* — https://www.twilio.com/docs/messaging/guides/preventing-messaging-fraud — embasa: restrição de países, limites por faixa/IP/dispositivo, atraso crescente entre reenvios, consulta de operadora, análise de IP, limite da eficácia de controles do fornecedor.
- Twilio Docs, *Send messages with Messaging Services* — https://www.twilio.com/docs/messaging/services/tutorials/send-messages-with-messaging-services — embasa: conjuntos de remetentes e exigência de registro de campanha/remetente conforme o país.
- Twilio Docs, *What is GSM-7 character encoding* — https://www.twilio.com/docs/glossary/what-is-gsm-7-character-encoding — embasa: 160 caracteres em 7 bits, 140 bytes por mensagem, escapes contando como dois; o valor de ~70 por segmento em 16 bits é derivação aritmética, não afirmado na página.
- Firebase, *Best practices for FCM registration token management* — https://firebase.google.com/docs/cloud-messaging/manage-tokens — embasa: armazenar token com timestamp, obsolescência própria (~30 dias), expiração de 270 dias, limpeza por não registrado, cuidado com argumento inválido, poda diária.
- Firebase, *Setting the lifespan of a message* — https://firebase.google.com/docs/cloud-messaging/customize-messages/setting-message-lifespan — embasa: validade 0 a 28 dias, chave de colapso, aceite não implica entrega, descarte quando app desinstalado, comportamento offline.
- Apple Developer, *Sending notification requests to APNs* — https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns — embasa: apenas o título da página foi recebido; prioridade, expiração, colapso, push silencioso e 410 foram descritos pelo recuperador a partir de conhecimento geral, sem confirmação no texto; confirmar na documentação antes de usar valores concretos.
- MDN Web Docs, *Push API* — https://developer.mozilla.org/en-US/docs/Web/API/Push_API — embasa: service worker obrigatório, endpoint como capability URL, evento de mudança de subscription, proteção contra requisição forjada. Exigência de `userVisibleOnly` e gesto do usuário vem de conhecimento geral do recuperador.
- web.dev, *Push notifications overview* — https://web.dev/articles/push-notifications-overview — embasa: permissão após gesto do usuário, serviço de push controlado pelo navegador, chaves de servidor, validade/urgência/tópico, ausência de push silencioso nos navegadores.
