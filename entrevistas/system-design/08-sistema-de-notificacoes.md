---
categoria: system-design
slug: sistema-de-notificacoes
titulo: "Projete um sistema de notificações (push, SMS, e-mail)"
dificuldade: pleno
frequencia: alta
atlas: [componentes-comuns-de-produto/10-arquitetura-de-notificacoes, componentes-comuns-de-produto/11-preferencias-e-consentimento-de-notificacoes, componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox]
---

# Projete um sistema de notificações (push, SMS, e-mail)

## Pergunta

Projete uma plataforma interna que outras equipes usam para avisar usuários por push (celular), SMS e e-mail. O mesmo sistema precisa mandar um código de verificação (OTP) que o usuário espera em segundos e, na mesma hora, uma campanha de marketing para milhões de pessoas. A pergunta cobre fila, prioridade, retentativa, deduplicação, limite de taxa, preferências do usuário e dependência de provedores externos que falham e limitam o ritmo.

## Esclarecimentos

Perguntas que valem fazer antes de desenhar, e as respostas que vou assumir:

**Requisitos funcionais**
- Um serviço de origem envia uma notificação a um usuário por um ou mais canais (push, e-mail, SMS), imediata ou agendada.
- Campanha: uma mensagem para um segmento de usuários (milhões), imediata ou agendada.
- O usuário controla preferências: opt-out por canal e por categoria, e horário de silêncio.
- Templates com variáveis e idioma (o serviço de origem manda o identificador do template e os dados).
- Consulta de status de uma notificação (aceita, enviada ao provedor, entregue, falhou).

**Requisitos não funcionais**
- Notificação de prioridade alta (OTP, alerta de segurança): entregue ao provedor em até 5 s, mesmo durante uma campanha.
- Nenhuma notificação aceita pode ser perdida; duplicata ocasional é tolerável, perda de OTP não.
- Entrega pelo menos uma vez, com deduplicação para reduzir repetição ao usuário (exatamente uma vez não é garantível com provedores externos).
- Queda de um provedor (SMS, por exemplo) não pode derrubar os outros canais.
- Campanha pode demorar minutos; marketing tem melhor esforço.

**Fora de escopo**: editor visual de templates, métricas de abertura e clique, caixa de entrada in-app (cito como extensão), limite de frequência entre categorias diferentes além do básico.

## Estimativas

Premissas minhas: 50 milhões de usuários ativos por mês, 30 milhões de notificações por dia (20 M push, 8 M e-mail, 2 M SMS), 2,5 dispositivos por usuário, uma campanha grande de 5 milhões de destinatários que precisa terminar em 10 minutos.

- **Média**: 30 M / 86.400 s ≈ **350 notificações/s**.
- **Campanha**: 5 M / 600 s ≈ **8.300/s** de uma única origem. Meu alvo de projeto: **10.000/s**, cerca de 30 vezes a média. O gargalo não é o nosso sistema, é o limite de cada provedor.
- **Armazenamento do log de entregas**: 30 M × 300 B por linha (estado, tentativas, id do provedor) = 9 GB/dia; com retenção de 90 dias, ~810 GB, ou ~1 TB com índices. Cabe num banco particionado por data.
- **Tokens de dispositivo**: 50 M × 2,5 = 125 M linhas × ~200 B = ~25 GB.
- **Preferências**: 50 M × ~100 B = 5 GB, cabem em cache distribuído inteiro.
- **Fila**: mensagem de ~1 KB (referência ao template, dados, destino). Campanha de 5 M é 5 GB de backlog; a 8.300/s são ~8 MB/s. Banda de fila não preocupa.
- **Custo de SMS como restrição**: com 2 M SMS/dia a ~US$ 0,01 cada (ordem de grandeza, varia por país e provedor), são ~US$ 20 mil por dia. Por isso a validação de opt-in e de número acontece antes de enfileirar, e o SMS tem limite por usuário mais rígido.
- **Dispositivos por push**: 20 M push/dia ainda se multiplicam por dispositivo: um usuário com 2,5 aparelhos gera até 2,5 chamadas ao provedor; conto isso no limite de taxa do provedor, não no volume de notificações.

## API

```http
POST /v1/notificacoes
Idempotency-Key: 9d2f...            # repetir o POST devolve a mesma notificação
{ "usuario_id": "u_123",
  "categoria": "seguranca",          // define regras de preferência
  "prioridade": "alta",              // alta | normal | baixa
  "canais": ["push", "sms"],         // ordem de preferência; fallback para o próximo
  "template_id": "otp_login", "dados": { "codigo": "482913" },
  "enviar_em": null,                 // ou ISO-8601 para agendar
  "expira_em": "2026-12-07T10:05:00Z" }   // OTP vale 5 min; depois disso não envia
→ 202 { "id": "n_01HZ...", "status": "aceita" }
→ 400 payload inválido · 409 chave de idempotência reusada com corpo diferente · 429 limite da origem

POST /v1/campanhas
{ "segmento_id": "seg_blackfriday", "categoria": "marketing", "canais": ["push","email"],
  "template_id": "bf_2026", "enviar_em": "2026-11-27T12:00:00Z", "taxa_maxima_por_s": 3000 }
→ 202 { "id": "c_77", "status": "agendada" }

GET  /v1/notificacoes/{id}                    → estado por canal e tentativa
PUT  /v1/usuarios/{id}/preferencias           → { "categoria": "marketing", "canal": "sms", "opt_in": false,
                                                   "silencio": { "inicio": "22:00", "fim": "08:00", "fuso": "America/Sao_Paulo" } }
POST /v1/webhooks/{provedor}                  → recibos de entrega, bounces, descadastros (autenticado por assinatura)
```

A API é interna: autenticação entre serviços e cota por origem (a equipe de marketing não consome a cota do serviço de login). Devolver **202** deixa claro que "aceita" não significa "entregue".

## Modelo de dados

Dados do núcleo, em banco relacional (PostgreSQL ou equivalente), porque precisamos de transação na aceitação e de restrição de unicidade na deduplicação:

```
notificacao (id PK, chave_idempotencia UNIQUE, origem, categoria, prioridade, template_id, dados,
             enviar_em, expira_em, criada_em)
entrega     (id PK, notificacao_id, usuario_id, canal, dedup_key UNIQUE,   -- notificacao_id|usuario_id|canal
             estado, tentativas, proxima_tentativa_em, id_no_provedor, erro_codigo, atualizada_em)
             -- estado: pendente | em_envio | aceita_pelo_provedor | entregue | falhou | cancelada
outbox      (id PK, topico, chave_particao, payload, publicada_em NULL)    -- escrita na mesma transação
campanha    (id PK, segmento_id, cursor_pagina, taxa_maxima_por_s, estado)
preferencia (usuario_id, categoria, canal, opt_in, silencio_inicio, silencio_fim, fuso)   -- PK composta
dispositivo (usuario_id, token, plataforma, ultimo_sucesso_em)
template    (id, versao, canal, idioma, corpo)
```

`entrega` é a fonte da verdade do que foi feito (log imutável de transições); `dispositivo`, `preferencia` e `template` são lidos com muito mais frequência do que mudam e ficam em cache. Particiono `entrega` por data para expirar partições velhas sem `DELETE` em massa.

## Solução recomendada

**Decisão**: aceitar a notificação com **escrita transacional + outbox** (nada aceito é perdido), passar por um **roteador** que aplica preferências, horário de silêncio, limite por usuário e deduplicação, e despachar em **filas separadas por canal e por prioridade** (log particionado por usuário, Kafka como exemplo). **Pools de workers dedicados** por fila chamam o provedor por um **adaptador** que classifica o erro em permanente ou transitório. Retentativa **só na camada do worker**, com backoff exponencial e jitter, e **dead-letter queue** depois de 5 tentativas. **Token bucket compartilhado por provedor** protege a quota externa; o que ele nega volta à fila com atraso, não é descartado. Campanhas entram pela faixa de baixa prioridade, com taxa controlada.

```mermaid
flowchart LR
    SRC["Serviços de origem<br/>login, pedidos, marketing"] -->|POST com Idempotency-Key| API["API de notificações<br/>valida e autentica"]
    API -->|"mesma transação"| DB[("Banco relacional<br/>notificacao + outbox")]
    DB --> REL["Relay do outbox"]
    CAMP["Serviço de campanhas<br/>pagina o segmento"] --> REL
    SCHED["Agendador<br/>enviar_em vencido"] --> REL
    REL --> RT["Roteador<br/>preferência, silêncio, limite por usuário,<br/>dedup, template, tokens"]
    RT <--> CACHE[("Cache distribuído<br/>preferências, tokens, templates, contadores")]
    RT --> Q1[["push.alta / normal / baixa"]]
    RT --> Q2[["email.alta / normal / baixa"]]
    RT --> Q3[["sms.alta / normal / baixa"]]
    Q1 --> W1["Workers push"]
    Q2 --> W2["Workers e-mail"]
    Q3 --> W3["Workers SMS"]
    W1 --> RL1{{"Token bucket por provedor"}}
    W2 --> RL1
    W3 --> RL1
    RL1 --> P1["APNs / FCM"]
    RL1 --> P2["Provedor de e-mail"]
    RL1 --> P3["Provedor de SMS<br/>primário e secundário"]
    W1 -. falha transitória .-> RETRY[["Filas de atraso<br/>30 s, 5 min, 30 min"]]
    RETRY --> Q1
    W1 -. esgotou tentativas .-> DLQ[["DLQ + alerta"]]
    P1 -. recibos e bounces .-> WH["Receptor de webhooks"]
    P2 -.-> WH
    P3 -.-> WH
    WH --> DB
```

**Fluxo de uma notificação imediata**
1. A origem chama `POST /v1/notificacoes`. A API valida o corpo, confere a cota da origem e, numa **única transação**, grava `notificacao` e uma linha em `outbox`. Responde 202. Se a origem repetir a chamada com a mesma `Idempotency-Key`, recebe a notificação existente.
2. O relay do outbox lê as linhas não publicadas e publica na fila de entrada, marcando `publicada_em`. Se cair no meio, publica de novo: o consumidor é idempotente.
3. O roteador consome, e para cada canal pedido: (a) descarta se a notificação expirou; (b) consulta a preferência em cache (opt-out por categoria e canal; categoria `seguranca` ignora marketing, mas respeita legislação); (c) se está no horário de silêncio e a prioridade não é alta, calcula o próximo horário permitido no fuso do usuário e recoloca no agendador; (d) aplica o limite por usuário (contador no cache por usuário, canal e janela); (e) cria a linha de `entrega` com `dedup_key` única, e a violação da unicidade significa "já tratada", então descarta; (f) renderiza o template e resolve os tokens dos dispositivos; (g) publica na fila `{canal}.{prioridade}` particionada por `usuario_id`.
4. O worker do canal pega a mensagem, marca `em_envio` com condição (só se ainda `pendente`), passa pelo token bucket do provedor e chama o adaptador. Resposta de aceite do provedor vira `aceita_pelo_provedor`, guardando o id devolvido por ele.
5. O provedor avisa o resultado final por webhook (entregue, rejeitado, bounce, descadastro). O receptor atualiza `entrega`; bounce permanente e descadastro atualizam `preferencia` na hora.

**Fluxo de uma campanha**
1. `POST /v1/campanhas` grava a campanha; no `enviar_em` o serviço de campanhas começa a **paginar o segmento** (por exemplo, 5.000 usuários por página), guardando o `cursor_pagina` para retomar após queda.
2. Cada página vira mensagens para a faixa **baixa**, com a categoria `marketing`. A taxa de publicação respeita `taxa_maxima_por_s` e o saldo do provedor, então a campanha se espalha por minutos em vez de entrar toda de uma vez.
3. O roteador aplica as mesmas regras de preferência e deduplicação. Como a campanha pode levar minutos, a preferência é conferida de novo pelo worker no momento do envio (consulta barata em cache).

## Aprofundamentos

**1. Nunca perder uma notificação aceita (dual write).** Gravar no banco e publicar na fila são duas escritas em sistemas diferentes: se o processo morre entre elas, o banco diz "aceita" e a fila nunca recebeu (ou o contrário). O outbox transforma isso em uma escrita transacional só; o relay garante publicação pelo menos uma vez. O preço é uma duplicata possível na fila, absorvida pela deduplicação descrita no ponto 3. Alternativa mais simples sem outbox: capturar mudanças do banco (CDC) e publicar a partir do log; é o mesmo princípio com outra mecânica.

**2. Prioridade que se sustenta sob campanha.** Uma fila única com campanha de 5 milhões na frente faz o OTP esperar minutos. Isolamento em três níveis: (a) **filas separadas por prioridade** dentro de cada canal; (b) **pools de workers dedicados**, de modo que a faixa baixa nunca tome threads da alta (capacidade reservada, mesmo ociosa); (c) **limite de entrada** da campanha, para que ela não esgote a quota do provedor que o OTP também usa. Medição do requisito: o tempo entre aceitar e entregar ao provedor na faixa alta, em p99, com alerta acima de 5 s. Uma campanha de teste mensal em produção valida o isolamento.

**3. Retentativa, deduplicação e o limite do exatamente uma vez.** O worker classifica o erro do provedor: **permanente** (token inválido ou não registrado, endereço ou número inválido, payload rejeitado) não é retentado, e no caso de token inválido remove-se o token do cadastro; **transitório** (429, 5xx, timeout) é retentado com **backoff exponencial e jitter**, respeitando o `Retry-After` quando existe, em filas de atraso (30 s, 5 min, 30 min) e com no máximo 5 tentativas antes da DLQ. A retentativa fica **só na camada do worker**: se cada camada (origem, roteador, worker) retentasse 3 vezes, o provedor em dificuldade veria 3 × 3 × 3 = 27 vezes a carga. Para não repetir mensagem ao usuário: a `dedup_key` única em `entrega` barra repetição da fila; a transição `pendente → em_envio` condicional barra dois workers na mesma mensagem; e, para push, usa-se a chave de colapso do provedor (um novo push com a mesma chave substitui o pendente no aparelho). Resta uma janela inevitável: o provedor aceitou, mas o worker caiu antes de gravar `aceita_pelo_provedor`. A retentativa então reenvia. Escolho aceitar essa duplicata rara (para OTP o código novo simplesmente substitui o antigo) em vez de arriscar perder a mensagem. "Aceito pelo provedor" também não prova que chegou ao aparelho: o recibo vem por outro caminho.

**4. Falha e limite de provedor.** Cada provedor tem quota e fica fora do ar de vez em quando. Defesas: token bucket por provedor e por credencial, em contador compartilhado no cache (todos os workers veem o mesmo saldo); mensagem negada volta à fila com atraso; **disjuntor** por provedor que, após taxa de erro alta, para de enviar por um intervalo e deixa a fila acumular em vez de falhar cada mensagem; e para SMS e e-mail um **segundo provedor** configurado, para o qual o worker troca quando o disjuntor do primário abre (decisão de projeto: o custo é manter dois contratos e reputação de remetente nos dois). Fila acumulando é o sinal certo, desde que a mensagem de OTP não expire: `expira_em` é conferido no worker antes de enviar.

## Trade-offs e gargalos

- **Roteador único vs fan-out por canal.** O roteador faz as decisões de negócio (preferência, silêncio, limite) uma vez e deixa os workers simples e idênticos entre canais. O preço é um componente central que precisa escalar; ele é sem estado e particionado por usuário, então escala horizontalmente.
- **Fila por canal e prioridade vs fila única com prioridade.** Muitas filas dão isolamento real (a queda do SMS não bloqueia o push) mas aumentam a operação. Com 3 canais × 3 prioridades são 9 filas, número ainda administrável; uma fila única com campo de prioridade tende a ser "furada" por campanhas.
- **Deduplicação no banco vs só no cache.** Um `SET NX` com TTL no cache é mais rápido, mas perde a chave se o cache cair e confunde "reservado" com "enviado". Escolhi a linha única no banco, que dá a trilha de auditoria de graça; o cache entra só em contadores de limite e leitura de preferências.
- **Exatamente uma vez.** Impossível de garantir com provedor externo; o desenho promete **pelo menos uma vez com deduplicação de melhor esforço** e torna o conteúdo idempotente quando dá (OTP substituível, push colapsável).
- **Fan-out na escrita vs na leitura.** Para notificação direta, expandir na escrita (uma mensagem por destinatário e canal) é o certo. Para um segmento de dezenas de milhões, a expansão é paginada e controlada em ritmo, não feita de uma vez, ou o roteador vira o gargalo.
- **Entrega em tempo real vs custo de SMS.** SMS é o canal mais caro e menos confiável em preferência; uso como **fallback** do push em alta prioridade (se o push não é confirmado em N segundos, tenta o SMS), não como canal padrão de marketing.
- **Gargalos reais**: quota dos provedores (não o nosso hardware), a fila de baixa prioridade durante uma campanha (precisa de alerta de profundidade e de idade da mensagem mais antiga) e o cache de preferências, cuja invalidação atrasada manda mensagem a quem acabou de sair.
- **Privacidade**: o conteúdo de push passa por terceiros (os serviços de push do sistema operacional); dados sensíveis vão no corpo apenas cifrados ou como "toque para ver".

## Erros comuns

- Chamar o provedor de forma síncrona no fluxo do usuário (cadastro, pagamento): o limite ou a lentidão do provedor derruba a tela.
- Uma única fila para tudo: campanha atrasa OTP.
- Gravar no banco e publicar na fila sem outbox, perdendo notificações em quedas.
- Retentar tudo, inclusive erro permanente (token inválido), e retentar em várias camadas.
- Retentativa sem jitter: todas as mensagens falhas voltam no mesmo instante e repetem a avalanche.
- Dizer "exatamente uma vez" sem explicar a janela entre o aceite do provedor e a gravação do estado.
- Esquecer preferência, descadastro e horário de silêncio (é requisito legal e de produto, não enfeite).
- Não descartar tokens inválidos, acumulando chamadas que sempre falham.
- Não tratar a expiração: OTP entregue 20 minutos depois só confunde o usuário.
- Medir só "enviado ao provedor" e não o recibo de entrega.

## Follow-ups do entrevistador

- **Como entregar o OTP em até 5 segundos durante uma campanha?** → Fila e pool de workers dedicados na faixa alta, capacidade reservada e a campanha limitada em taxa na entrada; o alarme é a idade da mensagem mais antiga da fila alta.
- **O que acontece se o provedor de SMS cai?** → O disjuntor abre, as mensagens acumulam na fila (sem derrubar push e e-mail), o worker passa ao provedor secundário, e mensagens com `expira_em` vencido são descartadas em vez de entregues tarde.
- **Como evitar que o usuário receba a mesma notificação duas vezes?** → Chave de idempotência na entrada, `dedup_key` única por notificação, usuário e canal, transição condicional de estado e chave de colapso no push; uma duplicata rara na janela de queda é aceita e documentada.
- **Como agendar milhões de notificações para "9h no fuso de cada um"?** → O agendador guarda `enviar_em` já convertido para UTC por usuário; o serviço de campanhas escalona por fuso, o que também suaviza o pico.
- **Como respeitar um descadastro que acabou de acontecer?** → O webhook de descadastro atualiza a preferência e invalida o cache na hora, e o worker reconfere a preferência no envio, de modo que mensagens já na fila também são canceladas.
- **Como reprocessar a DLQ depois de uma queda do provedor?** → Painel de inspeção por motivo; reenvio em lote com taxa controlada para a fila original; as mensagens expiradas são descartadas no reenvio.
- **Como escalar para 10 vezes o volume?** → Mais partições e mais workers (sem estado), quotas maiores ou mais contas nos provedores; o relay do outbox e o banco de entregas particionam por usuário.

## Ligações com o Atlas

- [Arquitetura de notificações](../../assuntos/componentes-comuns-de-produto/10-arquitetura-de-notificacoes.md): visão completa dos componentes de uma plataforma de notificação.
- [Preferências e consentimento de notificações](../../assuntos/componentes-comuns-de-produto/11-preferencias-e-consentimento-de-notificacoes.md): opt-out, categorias e consentimento que o roteador aplica.
- [Notificações push, SMS e in-app](../../assuntos/componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app.md): particularidades de cada canal e de seus provedores.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): como consumir pelo menos uma vez sem repetir o efeito.
- [Dead-letter queue e reprocessamento](../../assuntos/mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento.md): destino das mensagens que esgotam as tentativas.
- [Prioridade, justiça e isolamento de cargas](../../assuntos/mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas.md): faixas e pools para que campanha não atrase OTP.
- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): política de retentativa e amplificação entre camadas.
- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): como gravar e publicar sem perder a mensagem.

## Referências

**Artigos/papers**
- "Timeouts, retries and backoff with jitter", Amazon Builders' Library — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: retentativa multiplica carga entre camadas (3^5 num exemplo), jitter, retentativa só numa camada, idempotência como pré-requisito.

**Blogs**
- Techinterview.org, "System Design Interview: Notification System (Push, Email, SMS)" — https://www.techinterview.org/post/3233460452/system-design-notification-system/ — embasa: filas por prioridade, preferências em cache, deduplicação em camadas, backoff e DLQ, limites por usuário, erros de token inválido.
- Dev.to (Gabriel Anhaia), "Design a Notification Fan-Out Service (Push, Email, SMS) at Scale" — https://dev.to/gabrielanhaia/design-a-notification-fan-out-service-push-email-sms-at-scale-5a0d — embasa: ingestão durável, filas por canal, token bucket por provedor, chave de dedup e a janela de duplicata, respeitar `retry_after`.
- Grow Therapy Engineering, "Scaling notifications at Grow Therapy" — https://engineering.growtherapy.com/post/scaling-notifications-at-grow-therapy-deliverability-and-reliability-at-scale — embasa: envio assíncrono fora do fluxo do usuário, três faixas de prioridade com pools próprios, chave de idempotência por notificação, destinatário e canal, validação de endereço e número.

**Sites/guias de referência**
- Alex Xu, *System Design Interview*, cap. "Design a Notification System" (notas de leitura de Ignacio Herrera) — https://herrera-ignacio.github.io/architect-handbook/legacy/system-design/case-studies/notification-system — embasa: provedores por canal, fila por tipo, log de notificações, retentativa, deduplicação por id de evento, templates, configurações e limite de taxa.
- Hello Interview, "Design a Notification System" — https://www.hellointerview.com/learn/system-design/problem-breakdowns/notification-system — embasa: requisitos (imediata, agendada, campanha, preferências) e a ordem de grandeza (10 M/dia, rajada de 1 M em 5 min); as respostas de aprofundamento estão atrás de paywall e não foram usadas.
- Firebase Cloud Messaging, "Setting the lifespan of a message" — https://firebase.google.com/docs/cloud-messaging/customize-messages/setting-message-lifespan — embasa: TTL, chave de colapso, "ID de mensagem significa aceita, não recebida", token inválido após desinstalação.
