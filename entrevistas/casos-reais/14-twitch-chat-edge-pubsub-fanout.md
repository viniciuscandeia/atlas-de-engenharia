---
categoria: casos-reais
slug: twitch-chat-edge-pubsub-fanout
titulo: "Twitch: chat com camadas Edge e Pubsub e o caso TwitchPlaysPokemon"
empresa: "Twitch"
ano: 2015
dificuldade: pleno
frequencia: media
atlas: [mensageria-e-processamento-assincrono/02-modelos-de-troca-e-roteamento-de-mensagens, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado, escalabilidade-e-performance/13-balanceamento-de-carga, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas]
---

# Twitch: chat com camadas Edge e Pubsub e o caso TwitchPlaysPokemon

## Contexto e escala

A Twitch é uma plataforma de transmissão ao vivo de vídeo em que o chat ao lado do vídeo é parte central do produto. Em dezembro de 2015 o blog de engenharia da empresa publicou uma visão geral da arquitetura. O chat é descrito ali como um sistema distribuído em tempo real escrito em Go, com suporte a IRC (protocolo de chat em texto sobre TCP), de modo que desenvolvedores de terceiros podem escrever bots que acrescentam recursos ao chat.

Componentes citados no post:

- **Edge**: recebe e distribui mensagens entre clientes e serviços de backend; fala IRC sobre TCP puro e sobre WebSocket.
- **Pubsub**: distribui mensagens entre os nós Edge. Juntos, Edge e Pubsub formam um sistema de distribuição hierárquico para fanout em larga escala.
- **Clue**: analisa as ações dos usuários e aplica regras de negócio (banimento, status de assinante, comportamento abusivo), agregando dados de bancos, APIs internas e caches.
- **Room**: gerencia as listas de espectadores, agregando e consultando a associação de usuários em todos os Edges.

Números de escala do post de 2015: picos de mais de 2 milhões de streams de vídeo simultâneos e mais de 30 mil pessoas transmitindo ao mesmo tempo. **Atenção: o volume de mensagens não é confiável.** O mesmo post diz que o chat entrega "mais de 10 bilhões de mensagens por dia" numa seção e "centenas de bilhões" em outra, uma diferença de 10 a 100 vezes que o texto não explica. Não cite um número de mensagens por dia desse post sem essa ressalva.

O segundo post, de fevereiro de 2014, conta o episódio do TwitchPlaysPokemon, um experimento em que milhares de espectadores controlavam um jogo digitando comandos no chat: milhões de espectadores únicos e mais de 100 mil espectadores simultâneos no pico, segundo a Twitch.

## O problema

Chat ao vivo é um problema de fanout: cada mensagem enviada a um canal precisa chegar a todos os espectadores conectados àquele canal, em tempo real. O custo cresce com o produto entre mensagens por segundo e espectadores. Exemplo ilustrativo, **não vindo da fonte**: um canal com 100 mil espectadores e 1.000 mensagens por segundo exigiria 100 mil × 1.000 = 100 milhões de entregas por segundo para um só canal.

O TwitchPlaysPokemon exerceu o que o post de 2014 chama de estresse "enorme (e imprevisto)" sobre o sistema de chat. O post cita um "problema fundamental" nos servidores Redis (banco em memória usado como armazenamento auxiliar), encontrado e corrigido, mas não detalha como ele se manifestava. A lição prática é que um único canal anômalo, com audiência e taxa de mensagens muito acima da média, pode degradar o serviço para todos os outros canais que compartilham os mesmos servidores.

## Por que a solução óbvia falhou

A solução óbvia é um servidor de chat (ou um pool de servidores idênticos) que mantém as conexões dos clientes, com uma estrutura "canal → conexões" em cada servidor e algum caminho para espalhar a mensagem. O post de 2014 mostra o limite dessa abordagem na prática: o canal do TwitchPlaysPokemon dividia os chat servers gerais com todos os outros canais. Na primeira reação, em domingo, 16 de fevereiro, a Twitch moveu o canal para um servidor de chat dedicado a eventos, do tipo usado em The International e LCS. O post diz que isso ajudou, mas não resolveu os problemas de fundo.

Interpretação (**inferência**, o post não detalha a causa): um canal que concentra audiência e mensagens num mesmo conjunto de servidores compartilhado rouba capacidade dos demais, e escalar o pool inteiro por causa de um canal é caro. Dois remédios aparecem nos posts: isolar o canal quente em infraestrutura própria (feito em 2014) e organizar a distribuição em camadas para que nenhum servidor precise falar sozinho com todos os espectadores (o desenho Edge e Pubsub descrito em 2015).

## Solução recomendada

O que a Twitch descreve: separar a camada que fala com os clientes (Edge) da camada que distribui mensagens entre Edges (Pubsub), numa hierarquia de fanout. Cada Edge mantém só as conexões de seus próprios clientes, em IRC sobre TCP ou WebSocket. Quando um cliente envia uma mensagem, o Edge a encaminha ao Pubsub; este a entrega aos Edges interessados naquele canal, e cada Edge a escreve nas conexões locais. O Clue aplica as regras de negócio (por exemplo, usuário banido) e o Room guarda quem está em cada sala.

```mermaid
flowchart LR
    A[Cliente A\nIRC via WebSocket] --> E1[Edge 1]
    E1 --> C[Clue\nregras: ban, assinante, abuso]
    C --> P[Pubsub\ndistribuição entre Edges]
    P --> E1
    P --> E2[Edge 2]
    P --> E3[Edge 3]
    E1 --> B[Clientes locais do Edge 1]
    E2 --> D[Clientes locais do Edge 2]
    E3 --> F[Clientes locais do Edge 3]
    E1 -. membros .-> R[Room\nlista de espectadores]
    E2 -. membros .-> R
```

O diagrama é uma **inferência** sobre a ordem exata do fluxo (o post lista as peças e seus papéis, não desenha a sequência de uma mensagem). O que a fonte afirma é: Edge fala IRC sobre TCP e WebSocket, Pubsub distribui entre Edges e o conjunto forma uma hierarquia de fanout.

Por que esse desenho funciona (**inferência** de engenharia): o fanout final, por conexão, fica distribuído entre muitos Edges, cada um escrevendo para uma fração dos espectadores. O Pubsub só envia uma cópia por Edge, e não uma por espectador. Esse é o mesmo princípio da propagação de mensagens de canal descrita na especificação do IRC (RFC 1459, seções 3.2.2 e 3.3.2): numa rede de servidores, a mensagem de canal viaja apenas aos servidores que têm membros do canal, e cada servidor recebe uma cópia e entrega a seus membros locais.

## Resultados

- A fonte de 2015 não traz ganhos medidos (latência, capacidade por nó ou custo) para a arquitetura Edge e Pubsub; descreve só os componentes e o volume do serviço, com números inconsistentes.
- A fonte de 2014 não traz números de carga (mensagens por segundo). Os fatos medidos são de audiência: milhões de espectadores únicos e mais de 100 mil simultâneos no pico do TwitchPlaysPokemon. As ações foram: mover o canal para chat server dedicado de eventos, corrigir o problema nos servidores Redis e atualizar configurações de rede dos servidores de chat durante a semana.

## Lição reaproveitável

Padrão: **fanout em duas camadas (conexão e distribuição) com isolamento do canal quente**.

1. Separe quem segura conexões de longa duração (Edge) de quem roteia mensagens entre nós (Pubsub). A camada de conexão escala com o número de espectadores; o roteamento precisa saber só quais nós têm interesse em cada canal.
2. Mande uma cópia por nó, não uma por conexão, entre as camadas internas.
3. Tenha uma rota de isolamento para canais fora da curva (servidores dedicados a eventos): audiência desigual é a regra em sistemas de broadcast.

**Quando aplicar:** muitos espectadores por emissor, distribuição desigual (poucos canais concentram quase toda a audiência), entrega em tempo real sem necessidade de garantia forte de ordem global.

**Quando não aplicar:** poucos destinatários por mensagem (um pool simples com broker resolve), ou casos em que mensagens perdidas não são aceitáveis: chat de espectadores tolera perda eventual, e isso é decisão de produto, não propriedade do desenho. Entrega garantida e ordem estrita exigem mais (log durável, confirmações), com outro custo.

## Como usar numa entrevista

Cite em: "projete um chat ao vivo / chat de live streaming", "como entregar uma mensagem a 100 mil conectados", "como lidar com um canal viral que derruba o serviço" e "WebSocket em escala".

Frase pronta: "Eu separaria quem segura as conexões de quem distribui as mensagens. A Twitch faz assim: nós Edge falam IRC sobre TCP e WebSocket com os clientes, e uma camada Pubsub distribui entre Edges num fanout hierárquico, então cada nó escreve só para suas conexões locais. E canais fora da curva, como o TwitchPlaysPokemon com mais de 100 mil espectadores, eu isolo em servidores dedicados para não prejudicar os outros canais."

Aprofundamentos prováveis: como o Edge sabe quais canais seus clientes ouvem (inscrição por canal no Pubsub); o que acontece quando um Edge cai (reconexão e perda de mensagens durante o intervalo); limitação de taxa de envio por usuário; ordenação (por canal, não global).

## Ligações com o Atlas

- [Modelos de troca e roteamento de mensagens](../../assuntos/mensageria-e-processamento-assincrono/02-modelos-de-troca-e-roteamento-de-mensagens.md): publicação e assinatura por tópico, base do Pubsub entre Edges.
- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): WebSocket e conexões de longa duração, o que o Edge faz com os clientes.
- [Back-pressure e controle de fluxo](../../assuntos/mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo.md): o que fazer quando o destinatário (cliente lento) não acompanha a taxa de mensagens.
- [Prioridade, justiça e isolamento de cargas](../../assuntos/mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas.md): mover o canal quente para servidor dedicado é isolamento de carga.
- [Falhas em cascata, sobrecarga e metaestabilidade](../../assuntos/resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md): como um canal anômalo degrada o serviço inteiro.
- [Serviços stateless e externalização de estado](../../assuntos/escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado.md): por que o estado de membros fica em um serviço à parte (Room) e não em cada nó.
- Perguntas relacionadas: [Chat em tempo real](../system-design/04-chat-em-tempo-real.md), [Filas vs pub/sub](../conceituais/08-filas-vs-pubsub.md).

## Referências

**Artigos/papers**
- J. Postel e outros, RFC 1459, *Internet Relay Chat Protocol* (1993), seções 1.1, 3.2.2, 3.3.2 — https://www.rfc-editor.org/rfc/rfc1459 — embasa: propagação de mensagens de canal numa árvore de servidores, uma cópia por servidor com membros do canal (a seção 9.1, sobre escalabilidade, ficou fora da parte lida)

**Blogs**
- Twitch Engineering, *Twitch Engineering: An Introduction and Overview*, dezembro de 2015 — https://blog.twitch.tv/en/2015/12/18/twitch-engineering-an-introduction-and-overview-a23917b71a25 — embasa: Edge, Pubsub, Clue, Room, Go, IRC sobre TCP e WebSocket, números de escala e a inconsistência de mensagens por dia (fonte primária da empresa)
- Twitch Engineering, *Recent Chat Issues and TwitchPlaysPokemon*, fevereiro de 2014 — https://blog.twitch.tv/en/2014/02/19/recent-chat-issues-and-twitchplayspokemon-4f8219e479b9 — embasa: audiência do TwitchPlaysPokemon, servidor dedicado a eventos, correção no Redis (fonte primária da empresa)

**Sites/guias de referência**
- Twitch Developers, *Chat and Chatbots: IRC*, documentação oficial — https://dev.twitch.tv/docs/chat/irc/ — embasa: o chat continua exposto como IRC sobre WebSocket (porta 443) e TCP, com capacidades `commands`, `membership` e `tags`
