---
categoria: system-design
slug: chat-em-tempo-real
titulo: "Projete um sistema de chat em tempo real (WhatsApp/Messenger)"
dificuldade: senior
frequencia: alta
atlas: [apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first, tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo, componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app, escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado]
---

# Projete um sistema de chat em tempo real (WhatsApp/Messenger)

## Pergunta

Projete um serviço de mensagens como WhatsApp ou Messenger: conversas individuais e em grupos pequenos, entrega em tempo real a quem está online, entrega garantida a quem está offline, confirmações de entrega/leitura, presença (online/visto por último) e vários dispositivos por usuário. O que a pergunta mede: escolha do protocolo de tempo real, como rotear uma mensagem até a conexão certa numa frota com milhões de conexões abertas, e como garantir ordem e entrega sem perder nem duplicar.

## Esclarecimentos

**Requisitos funcionais**
- Conversa 1:1 e em grupo (até 100 participantes).
- Enviar e receber texto em tempo real; anexos (imagem, vídeo, documento) por referência.
- Entrega a usuário offline: a mensagem fica guardada e chega quando ele volta (ou gera notificação *push*).
- Recibos: enviada, entregue, lida.
- Presença e "visto por último".
- Até ~3 dispositivos por usuário, com histórico sincronizado.
- Histórico consultável e paginado.

**Requisitos não funcionais**
- Latência de entrega abaixo de 500 ms para destinatário online.
- Garantia de entrega: nenhuma mensagem aceita pelo servidor se perde; duplicata não aparece para o usuário.
- Ordem consistente dentro de uma conversa.
- Disponibilidade alta; a queda de um servidor de conexão afeta só as conexões dele, e elas se recuperam sozinhas.
- Escala de bilhões de usuários registrados e dezenas de milhões de conexões simultâneas.

**Decisão de produto assumida**: o servidor **guarda o histórico** (modelo Messenger/Discord, que permite novo dispositivo e busca). Se o produto fosse criptografado ponta a ponta com retenção mínima no servidor (modelo WhatsApp), o servidor viraria só um *relay* com caixa de entrada temporária (ver Trade-offs).

**Fora de escopo**: chamadas de voz e vídeo, grupos enormes (milhares de membros, que viram canais de difusão), moderação, busca em histórico, perfil e contatos.

## Estimativas

Premissas: 200 milhões de usuários ativos por dia (DAU), 40 mensagens enviadas por usuário por dia, pico de 3x a média, 25% do DAU conectado ao mesmo tempo no pico, 1,5 dispositivo conectado por usuário, grupos fazendo cada mensagem gerar em média 1,5 entregas.

- **Mensagens por dia**: 200 M × 40 = 8 × 10⁹.
- **Escrita**: 8 × 10⁹ / 86.400 ≈ **93 mil mensagens/s** na média; pico de 3x ≈ **280 mil/s**.
- **Entregas** (mensagem × destinatários): 280 mil × 1,5 ≈ **420 mil entregas/s** no pico.
- **Conexões simultâneas**: 25% × 200 M = 50 M usuários × 1,5 dispositivos = **75 M conexões**.
- **Servidores de conexão**: assumo 200 mil conexões por servidor (conservador: um teste público do WhatsApp chegou a mais de 2 milhões de conexões TCP numa máquina com 96 GB, num teste de conexões ociosas; com TLS, entregas e lógica de aplicação o número real é bem menor). 75 M / 200 mil = **375 servidores**; com folga de 2x para falha e rajada: **~750**.
- **Memória por conexão**: ~10 KB (estado de sessão, buffers). 200 mil × 10 KB = **2 GB por servidor**: a memória não é o limite.
- **Heartbeat**: ping a cada 30 s. 75 M / 30 s = **2,5 milhões de pings/s** na frota inteira, ou ~12 mil/s por servidor: aceitável, porque cada ping é minúsculo. Com ping a cada 5 s seriam 15 M/s, desperdício sem ganho.
- **Armazenamento**: 8 × 10⁹ mensagens/dia × ~200 B (texto médio + metadados) = **1,6 TB/dia**; × 365 = ~584 TB/ano; com replicação 3, **~1,75 PB/ano**. Cabe num banco colunar distribuído, não num único banco relacional.
- **Banda**: 280 mil/s × ~300 B (com envelope) ≈ 84 MB/s de entrada (~0,7 Gbps); saída ×1,5 ≈ 1 Gbps no total. Rede não é gargalo; **conexões e fila de entrega** são. Mídia, que é o grosso dos bytes, não passa pelo chat: vai direto ao armazenamento de objetos.

## API

**Tempo real: WebSocket.** Uma conexão persistente e bidirecional, aberta por *handshake* HTTP em portas 80/443 (atravessa a maioria dos *firewalls*). Mensagens em quadros binários (Protocol Buffers) ou JSON:

```
cliente → servidor
  { "t": "enviar",  "client_msg_id": "c-77d1…", "conversa_id": "cv_93", "tipo": "texto", "corpo": "Oi!" }
  { "t": "ack",     "message_id": "1860394021883904" }            // recibo de entrega do dispositivo
  { "t": "lida",    "conversa_id": "cv_93", "ate_message_id": "1860394021883904" }
  { "t": "ping" }

servidor → cliente
  { "t": "enviada", "client_msg_id": "c-77d1…", "message_id": "1860394021883904", "ts": 1767225600123 }
  { "t": "mensagem","message_id": "...", "conversa_id": "cv_93", "de": "u_12", "corpo": "Oi!", "ts": ... }
  { "t": "recibo",  "message_id": "...", "estado": "entregue" | "lida", "por": "u_45" }
  { "t": "pong" }
```

O cliente gera `client_msg_id` (UUID) para **idempotência**: se reenviar por causa de timeout, o servidor reconhece a duplicata e devolve o mesmo `message_id`.

**HTTP para o resto** (sem estado de conexão, atrás de balanceador comum):

```http
POST /v1/conversas                     { "participantes": ["u_12","u_45"] }  → 201 { "conversa_id": "cv_93" }
GET  /v1/conversas/{id}/mensagens?antes=<message_id>&limite=50              → histórico paginado por cursor
POST /v1/midia/upload-url              → { "url_assinada": "...", "midia_ref": "m_551" }   // upload direto ao armazenamento de objetos
GET  /v1/sync?desde=<cursor>           → caixa de entrada pendente ao reconectar
```

## Modelo de dados

O acesso é sempre por chave (conversa, usuário), as escritas são volumosas e a leitura típica é "últimas N mensagens da conversa": o desenho natural é **banco colunar/chave-valor distribuído** (Cassandra, ScyllaDB, HBase ou DynamoDB), com a chave de partição escolhida para manter cada consulta numa partição.

```
mensagens (conversa_id, janela) PK de partição; message_id clustering DESC
           colunas: remetente_id, client_msg_id, tipo, corpo, midia_ref, criado_em
           -- janela = intervalo de tempo fixo (ex.: 10 dias), para limitar o tamanho da partição

caixa_entrada (usuario_id, dispositivo_id) PK de partição; message_id clustering
           colunas: conversa_id           -- ponteiro leve; TTL de 30 dias; removido no ACK

membros   (conversa_id, usuario_id) + índice inverso (usuario_id, conversa_id, ultimo_lido_id)
dispositivos (usuario_id, dispositivo_id, push_token, ultima_conexao)
conversas (conversa_id, tipo, criada_em)
```

Em memória (Redis):

```
sessao:{usuario_id}:{dispositivo_id} → { gateway_id, desde }     TTL curto, renovado pelo heartbeat
```

`message_id` é um **Snowflake** (64 bits: tempo + máquina + sequência): único e ordenável por tempo sem coordenação central. Colocar `janela` na chave de partição evita que uma conversa muito antiga e longa vire uma partição gigante (a mesma ideia usada por quem guarda trilhões de mensagens). O `corpo` fica na partição da conversa **uma única vez**, e cada destinatário recebe só um ponteiro na `caixa_entrada`.

## Solução recomendada

**Decisão**: **WebSocket** para tempo real, num **gateway de conexão** com estado (a única parte com estado da frota), e **serviços de chat sem estado** atrás dele. Cada mensagem é gravada **uma vez** (log da conversa) e recebe um **ponteiro por dispositivo destinatário** numa **caixa de entrada durável**; a entrega online é feita por um **registro de sessões** (usuário → gateway) e um canal por gateway; o ponteiro só é removido quando o dispositivo envia **ACK**. Ordem de exibição por `message_id` (Snowflake); duplicatas absorvidas por `client_msg_id`. Offline: ponteiros na caixa de entrada mais notificação *push*; ao reconectar, o dispositivo puxa o que falta.

```mermaid
flowchart LR
    A[Cliente A] <-->|WebSocket| GA[Gateway 1<br/>conexões]
    B[Cliente B] <-->|WebSocket| GB[Gateway 2<br/>conexões]
    GA --> CS[Serviço de chat<br/>stateless]
    CS -->|1. grava mensagem| MS[(Armazém de mensagens<br/>colunar, por conversa e janela)]
    CS -->|2. ponteiro por dispositivo| IN[(Caixa de entrada<br/>por dispositivo, TTL 30 d)]
    CS -->|3. onde está o destinatário?| REG[(Registro de sessões<br/>Redis, TTL pelo heartbeat)]
    CS -->|4a. online: entrega no canal do gateway| BUS[[Canal por gateway<br/>pub/sub]]
    BUS --> GB
    CS -->|4b. offline| PUSH[Serviço de notificação push]
    GB -->|ACK do dispositivo| CS
    B -->|upload direto| OBJ[(Armazenamento de objetos<br/>mídia)]
    GA -. heartbeat .-> REG
```

**Por que WebSocket.** *Polling* simples desperdiça servidor (a maioria das respostas é vazia) e tem latência de até um intervalo. *Long polling* melhora, mas o servidor que segura a requisição pode não ser o que recebe a mensagem, é difícil detectar cliente desconectado e usuários ociosos reconectam periodicamente. WebSocket mantém uma conexão bidirecional barata para envio e recebimento; o restante da API (login, perfil, histórico) segue em HTTP comum, *stateless*.

**Fluxo de envio (A → B, ambos online)**
1. A envia `enviar` pela conexão com o gateway 1, com `client_msg_id`.
2. O serviço de chat valida (A é membro da conversa), gera o `message_id` e grava a mensagem no armazém (idempotente por `client_msg_id`).
3. Resolve os destinatários (membros menos A) e escreve um ponteiro na `caixa_entrada` de cada dispositivo deles. **Só depois** responde a A com `enviada` (um tique: o servidor garante a mensagem).
4. Para cada dispositivo destinatário, consulta o registro de sessões: se há sessão, publica a mensagem no canal do gateway dono; se não há, envia notificação *push* (conteúdo mínimo ou apenas "nova mensagem").
5. O gateway 2 entrega pela conexão de B. O dispositivo de B responde com `ack`; o serviço apaga o ponteiro e emite recibo `entregue` a A. Quando B abre a conversa, `lida` gera o recibo de leitura.

```mermaid
sequenceDiagram
    participant A as Cliente A
    participant G1 as Gateway 1
    participant S as Serviço de chat
    participant D as Armazém e caixa de entrada
    participant R as Registro de sessões
    participant G2 as Gateway 2
    participant B as Cliente B
    A->>G1: enviar client_msg_id, corpo
    G1->>S: enviar
    S->>D: grava mensagem e ponteiro do dispositivo de B
    D-->>S: ok
    S-->>A: enviada message_id
    S->>R: onde está B?
    R-->>S: gateway 2
    S->>G2: entregar message_id, corpo
    G2->>B: mensagem
    B-->>G2: ack
    G2->>S: ack
    S->>D: apaga ponteiro
    S-->>A: recibo entregue
```

**Fluxo offline**
1. O registro de sessões não tem entrada para B (nunca teve, ou o TTL expirou por falta de heartbeat).
2. O ponteiro já está na `caixa_entrada` do dispositivo de B (gravado no passo 3, antes de qualquer tentativa de entrega). O serviço dispara *push* pelo canal do sistema operacional.
3. Ao abrir o aplicativo, o dispositivo conecta, o gateway registra a sessão e envia o conteúdo pendente da caixa de entrada; cada item é removido ao ser confirmado. O histórico completo é buscado por demanda via HTTP.

**Presença.** Heartbeat a cada ~30 s renova o TTL da sessão; sem heartbeat por 2 intervalos, a sessão expira e o usuário passa a "offline" (a tolerância evita oscilação em quedas rápidas de rede). "Visto por último" é gravado **apenas na desconexão** (não a cada heartbeat), e o status "online" vem do registro de sessões. Presença só é transmitida a quem está com a conversa ou lista de contatos aberta, não a todos os contatos.

## Aprofundamentos

**1. Rotear até a conexão certa.** A mensagem entra num gateway e o destinatário pode estar em qualquer outro dos ~750. As alternativas:
- *Hash consistente de usuário para gateway*: previsível, mas exige registro e redistribuição de conexões quando a frota muda, com risco de rajada de reconexões.
- *Pub/sub com um canal por usuário*: simples de raciocinar, mas 75 M de canais têm custo de memória e de gerenciamento altos (e fazer um tópico por usuário num log como Kafka é impraticável).
- *Registro de sessões + um canal por gateway (escolhido)*: o serviço descobre o gateway do dispositivo e publica no canal **daquele gateway** (~750 canais, não 75 M). O registro é leve (uma chave por dispositivo, TTL pelo heartbeat) e particionado por `usuario_id`. Essa hop é **no máximo uma vez**: se o gateway cair ou a mensagem se perder, a caixa de entrada (fonte da verdade) cobre, por ACK com tempo limite e por *pull* na reconexão. A conexão nunca é a garantia de entrega.

**2. Entrega garantida, ordem e duplicatas.** Entrega "exatamente uma vez" não existe de ponta a ponta numa rede que perde pacotes; o que se constrói é **pelo menos uma vez + idempotência**. O remetente reenvia até receber `enviada` (`client_msg_id` dedupa); o servidor reenvia até receber `ack` (o dispositivo dedupa por `message_id`). Ordem: o `message_id` Snowflake dá ordem global aproximada e ordem de exibição dentro da conversa; servidores diferentes podem gerar IDs com diferença de milissegundos, aceitável para exibição. Atenção ao porquê da caixa de entrada: se o dispositivo sincronizasse por "maior `message_id` visto" e uma mensagem com ID menor fosse gravada depois, ela seria perdida. O ponteiro por dispositivo, removido só no ACK, é imune a isso.

**3. Armazenamento e chaves quentes.** Chave de partição `(conversa_id, janela)` mantém "últimas 50 mensagens" numa partição, e a janela limita o tamanho de cada uma. O risco é uma conversa muito ativa (ou um canal grande) concentrar leitura numa partição: coalescência de requisições idênticas num serviço de dados à frente do banco e roteamento por `conversa_id` (hash consistente) para que leituras iguais cheguem à mesma instância reduzem a pressão. Um sistema real que guarda trilhões de mensagens relatou exatamente esse problema de partições quentes e a solução de coalescer leituras.

**4. Vários dispositivos e sincronização.** Cada dispositivo tem sua própria caixa de entrada e seu cursor de leitura; o envio gera ponteiros para todos os dispositivos do destinatário **e** para os outros dispositivos do remetente (para que o histórico apareça em todos). Um novo dispositivo baixa o histórico por paginação HTTP e depois assina a caixa de entrada. O recibo de leitura é por usuário e conversa, propagado ao remetente.

## Trade-offs e gargalos

- **Servidor com histórico vs relay criptografado.** Guardar histórico no servidor permite sincronizar novo dispositivo, buscar e moderar; o custo é armazenamento (~1,75 PB/ano) e exposição de conteúdo. Com criptografia de ponta a ponta o servidor só vê texto cifrado: o histórico passa a viver nos dispositivos, a sincronização entre dispositivos exige distribuição de chaves e a caixa de entrada vira o único armazenamento do servidor, com expiração curta.
- **Cópia do corpo por destinatário vs ponteiro.** Copiar a mensagem inteira para a caixa de cada membro simplifica o cliente, mas multiplica armazenamento e escrita pelo tamanho do grupo (e não escala para grupos grandes). Guardar o corpo uma vez e um ponteiro por dispositivo custa uma leitura extra na entrega offline.
- **Pub/sub por gateway vs por usuário.** Já justificado: menos canais, mais simples de operar; o preço é o serviço precisar do registro de sessões.
- **WebSocket vs alternativas.** *Server-Sent Events* resolve só o sentido servidor→cliente; MQTT é eficiente em redes ruins e baixo consumo de bateria, mas é outro protocolo para operar. WebSocket é o denominador comum de navegadores e aplicativos.
- **Frequência de heartbeat.** Mais frequente detecta queda mais cedo e custa tráfego (5 s → 15 milhões de pings/s); menos frequente poupa tráfego e demora a marcar offline. 30 s também mantém abertas conexões ociosas em balanceadores e NAT.
- **Grupos grandes.** Fan-out de ponteiro é aceitável até ~100 membros; acima disso a abordagem muda (canal com assinatura e leitura por cursor, como difusão), e a presença deixa de ser transmitida.
- **Gargalos reais**: tempestade de reconexão quando um gateway cai (200 mil clientes reconectando; use *backoff* exponencial com *jitter* e limite de aceitação de conexões novas por segundo), conversas muito ativas (partição quente) e a escrita na caixa de entrada em picos, absorvida por fila e escala horizontal.

## Erros comuns

- Escolher HTTP polling "porque é simples" sem estimar o custo de 75 milhões de clientes perguntando.
- Tratar a conexão WebSocket como garantia de entrega: sem caixa de entrada durável, a mensagem some quando a conexão cai.
- Gerar ordem com `timestamp` do cliente ou do servidor sem tratar empate e relógios diferentes.
- Não definir idempotência (`client_msg_id`): reenvio por timeout vira mensagem duplicada.
- Misturar o histórico (para ler) com a fila de entrega (para entregar): têm retenção, acesso e chave diferentes.
- Marcar online/offline a cada heartbeat gravando no banco: milhões de escritas por segundo sem necessidade.
- Esquecer mídia: passar bytes pelo serviço de chat em vez de URL assinada para o armazenamento de objetos.
- Não pensar no gateway com estado: sem estratégia de saída e reconexão, uma implantação derruba todos os clientes ao mesmo tempo.
- Ignorar grupos: copiar a mensagem para cada membro sem discutir limite de tamanho.

## Follow-ups do entrevistador

- **E se o gateway do destinatário cair no meio da entrega?** → O ponteiro continua na caixa de entrada (só some no ACK). O cliente reconecta (com *backoff*), outro gateway registra a sessão e envia o pendente. Sem ACK dentro do tempo limite, o serviço reenvia; o dispositivo dedupa por `message_id`.
- **Como garantir a ordem das mensagens?** → Ordem de exibição por `message_id` Snowflake; ordem de entrega não é garantida, e o cliente reordena na inserção. Se o produto exigir ordem estrita por conversa, atribui-se um número de sequência por conversa por um único escritor (partição do log por `conversa_id`).
- **Como funciona o recibo de leitura em grupo?** → Cada membro grava seu `ultimo_lido_id` por conversa; o remetente vê "lida por N" calculado desses cursores, não uma mensagem por leitura.
- **Como escalar de 100 para 100.000 membros?** → Troca de modelo: sem ponteiro por membro; os membros consultam o log da conversa por cursor (difusão), a presença sai e as notificações são agregadas.
- **Como você detecta cliente morto?** → Heartbeat com tempo limite curto (dois intervalos); sem ele, o TTL da sessão expira. O ACK de entrega é um sinal complementar, mais lento.
- **Como funciona o envio de imagem?** → O cliente pede uma URL assinada, envia o arquivo direto ao armazenamento de objetos e manda pelo chat só a `midia_ref`. O serviço de chat nunca carrega os bytes.
- **Como lidar com um usuário offline por semanas?** → A caixa de entrada tem TTL de 30 dias; passado isso, os ponteiros expiram, mas as mensagens seguem no histórico (neste desenho) e o cliente reconstrói por paginação ao voltar.
- **Como fazer implantação sem derrubar conexões?** → Drenagem: o gateway para de aceitar novas conexões, pede aos clientes que reconectem em outro nó de forma escalonada (com *jitter*) e só então encerra.

## Ligações com o Atlas

- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): WebSocket, SSE e polling como contratos com o cliente.
- [Semânticas de entrega e confirmação](../../assuntos/mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao.md): no máximo uma vez, pelo menos uma vez e o papel do ACK.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): `client_msg_id` e `message_id` para absorver reenvios.
- [A ilusão do exactly-once](../../assuntos/sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md): por que a garantia é pelo menos uma vez com idempotência.
- [Sincronização offline e local-first](../../assuntos/sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first.md): cursor de sincronização e reconexão de dispositivos.
- [Identificadores ordenáveis por tempo](../../assuntos/tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo.md): Snowflake como identificador de mensagem e ordem.
- [Notificações push, SMS e in-app](../../assuntos/componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app.md): como acordar o dispositivo quando a conexão não existe.
- [Serviços stateless e externalização de estado](../../assuntos/escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado.md): separar o serviço de chat (sem estado) do gateway (com estado).

## Referências

**Livros**
- Alex Xu, *System Design Interview*, cap. "Design a Chat System" — https://bytebytego.com/courses/system-design-interview/design-a-chat-system — embasa: polling vs long polling vs WebSocket, serviços com e sem estado, descoberta de serviço, ID de mensagem ordenável (Snowflake ou sequência local), caixa de sincronização por destinatário, heartbeat de presença, armazenamento chave-valor e partição por canal.

**Blogs**
- Discord Engineering, "How Discord Stores Trillions of Messages" — https://discord.com/blog/how-discord-stores-trillions-of-messages — embasa: IDs Snowflake ordenáveis, partição por canal e janela de tempo, partições quentes, serviços de dados com coalescência de requisições e roteamento por hash consistente do ID do canal.
- WhatsApp Blog, "1 million is so 2011" — https://blog.whatsapp.com/1-million-is-so-2011 — embasa: mais de 2 milhões de conexões TCP numa única máquina (FreeBSD + Erlang, 96 GB), usada como limite superior de referência e não como capacidade de produção.

**Sites/guias de referência**
- Hello Interview, "Design WhatsApp" — https://www.hellointerview.com/learn/system-design/problem-breakdowns/whatsapp — embasa: caixa de entrada por destinatário removida no ACK, roteamento entre servidores por Redis pub/sub, heartbeat de 10 a 30 s, vários dispositivos, mídia por URL assinada, "visto por último" gravado na desconexão.
