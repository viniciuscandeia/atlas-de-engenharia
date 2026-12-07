---
categoria: casos-reais
slug: slack-real-time-messaging-channel-servers-hash-ring
titulo: "Slack: mensagens em tempo real com Channel Servers e consistent hash ring"
empresa: "Slack"
ano: 2023
dificuldade: staff
frequencia: alta
atlas: [escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, resiliencia-e-tolerancia-a-falhas/18-arquitetura-multi-regiao, apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, banco-de-dados/18-sharding]
---

# Slack: mensagens em tempo real com Channel Servers e consistent hash ring

## Contexto e escala

O Slack entrega, segundo o post de Sameera Thangudu (abril de 2023), milhões de mensagens por dia em milhões de canais, em tempo real e no mundo todo. O uso é concentrado no horário comercial local (9h às 17h), com picos às 11h e às 14h e uma queda no almoço; cada região tem seu horário nobre. A entrega mundial de uma mensagem leva cerca de 500 ms. No pico, cada Channel Server hospeda cerca de **16 milhões de canais**.

Os quatro serviços centrais do caminho de mensagens são escritos em Java: Gateway Servers, Channel Servers, Admin Servers e Presence Servers. O backend de aplicação (Webapp) é em Hacklang. O Envoy faz balanceamento de carga e terminação de TLS na borda, e o Consul faz descoberta de serviço.

## O problema

Entregar um evento (mensagem, reação, entrada num canal, digitação) a todos os clientes conectados que assinam aquele canal, com baixa latência, em qualquer região, com milhões de conexões WebSocket abertas e tráfego em rajada (o post cita picos no início de cada hora, por lembretes, mensagens agendadas e eventos de calendário). O sistema precisa ainda se recuperar rápido quando um servidor com estado morre.

O post não descreve o desenho anterior nem o incidente que motivou a mudança. Diz apenas que o desenho atual escala de forma linear e que o Slack trabalha para estendê-lo aos próximos maiores clientes.

## Por que a solução óbvia falhou

O post não compara com uma alternativa. O que segue é **inferência** minha, a partir do desenho descrito.

A solução óbvia seria guardar estado de canal numa camada de dados externa (banco ou cache compartilhado) e deixar servidores de borda stateless, consultando-a a cada evento. Em tempo real isso põe um salto de rede e uma leitura em cada mensagem, e a camada de dados vira gargalo nos canais mais quentes. O Slack escolheu o oposto: servidores **com estado em memória**, cada um dono de uma fatia de canais, e o roteamento por hash para achar o dono. Outra pista no post: as chaves do hash são IDs de canal, e os canais de um mesmo time ficam espalhados por todos os Channel Servers. Isso evita que um time gigante concentre carga num único servidor, ao custo de que qualquer time dependa de todos os servidores (a queda de um afeta uma fatia de todos).

O custo explícito dessa escolha, que o post assume: com estado em memória, quando um servidor cai é preciso substituí-lo depressa, e é para isso que existem os CHARMs.

## Solução recomendada

O que o Slack fez, em camadas com responsabilidades distintas:

- **Gateway Servers (GS):** com estado em memória, guardam o usuário e as assinaturas de canal feitas pelo WebSocket. Falam com os clientes e com os Channel Servers. São a **única camada implantada em várias regiões geográficas**.
- **Channel Servers (CS):** com estado em memória, guardam o histórico dos canais. Cada CS é dono de um subconjunto de canais por **hash consistente** do ID do canal. O ID pode representar um usuário, time, enterprise, arquivo, huddle ou canal comum.
- **CHARMs (Consistent Hash Ring Managers):** gerenciam o anel de hash dos CS e substituem CS não saudáveis. Um CS substituto fica pronto para servir em **menos de 20 segundos**. O anel é publicado no Consul; AS e CS consultam o Consul para saber a configuração atual.
- **Admin Servers (AS):** sem estado, ligam o Webapp aos CS, usando o anel para achar o dono do canal.
- **Presence Servers (PS):** guardam quem está online; usuários são distribuídos entre PS por hash. O cliente só recebe presença de quem está visível na tela, com o GS como proxy.

Fluxo de conexão: o cliente pede ao Webapp o token e os dados do WebSocket, conecta à região de borda mais próxima, o Envoy encaminha a um GS, o GS busca os canais do usuário no Webapp, manda a primeira mensagem ao cliente e assina de forma assíncrona os CS donos desses canais.

Fluxo de uma mensagem: o cliente envia pelo Webapp, que passa ao AS; o AS acha o CS dono pelo anel; o CS repassa a mensagem a todos os GS do mundo que assinam o canal; cada GS entrega aos clientes conectados e inscritos. Eventos transitórios (digitação) não são persistidos e seguem cliente, GS, CS, todos os GS assinantes, clientes.

```mermaid
flowchart LR
    C1[Cliente A] -->|WebSocket| GS1[Gateway Server<br/>região 1]
    C2[Cliente B] -->|WebSocket| GS2[Gateway Server<br/>região 2]
    C1 -->|envia mensagem| W[Webapp]
    W --> AS[Admin Server<br/>stateless]
    AS -->|hash do channel ID| CS[Channel Server dono<br/>estado em memória]
    CS --> GS1
    CS --> GS2
    GS1 --> C1
    GS2 --> C2
    CH[CHARMs<br/>gerenciam o anel] -->|publica anel| CON[Consul]
    CON --> AS
    CON --> CS
    CH -.substitui CS doente<br/>em menos de 20 s.-> CS
```

Falhas descritas: se um CS cai, os CHARMs o substituem e os times cujos canais caem nele veem latência maior por menos de 20 segundos. Se uma região inteira falha, um mecanismo de drenagem move os usuários, de forma transparente, para a região saudável mais próxima.

## Resultados

O post não traz um antes e depois. O que ele mede e afirma:

- Pico de cerca de 16 milhões de canais por Channel Server (o texto também fala em "dezenas de milhões" de canais por host e de clientes conectados).
- Entrega mundial em cerca de 500 ms.
- Substituição de um CS em menos de 20 s.
- Escalabilidade linear, segundo o post, sem número que a sustente.

Sem número no post: ganhos sobre o desenho anterior, taxa de falha de CS, tamanho do anel, latência da cauda.

## Lição reaproveitável

Padrão: **dono único por chave, em memória, com anel de hash gerenciado por um plano de controle separado do plano de dados.**

1. Quando o estado de uma entidade (canal, sala, documento) é lido e escrito em tempo real, ponha-o na memória de um único dono, achado por hash da chave. Sem consulta a banco no caminho quente e sem disputa de escrita entre réplicas.
2. Separe quem **guarda** o estado (CS) de quem **mantém a conexão** com o cliente (GS) e de quem **gerencia a topologia** (CHARMs). Cada camada escala e falha por conta própria; só a camada de conexão precisa ser multirregional.
3. Aceite que a falha de um dono é um evento esperado: o custo é uma janela curta de latência (menos de 20 s no Slack), em troca da simplicidade do caso normal.

**Quando aplicar:** fanout em tempo real por canal ou sala, com distribuição de chaves razoavelmente uniforme e histórico recente que cabe na memória.

**Quando não aplicar:** o dado precisa de durabilidade imediata (o post não explica de onde o CS recupera o histórico ao ser substituído; é a pergunta que um entrevistador fará), uma única chave concentra carga além de um nó (canal gigante: o hash não resolve hot key), ou o sistema é pequeno o bastante para um broker pub/sub comum. Estado em memória sem réplica também significa que a janela de substituição é uma indisponibilidade parcial real; se o produto não tolera isso, é preciso réplica ou consenso, que o post não descreve.

## Como usar numa entrevista

Cite em: "projete um chat", "como entregar mensagens a milhões de conexões WebSocket", "como particionar estado em tempo real", "o que acontece quando o servidor dono do canal cai", "como tornar um sistema com estado multirregional".

Frase pronta: "Eu separaria três coisas, como o Slack faz: gateways que seguram os WebSockets e são os únicos replicados por região; servidores de canal com estado em memória, cada um dono de uma fatia dos canais por hash consistente do ID; e um gerenciador do anel que troca um servidor doente, em menos de 20 segundos no caso deles. A mensagem vai ao dono do canal e ele faz o fanout para todos os gateways assinantes."

Aprofundamentos prováveis: de onde vem o histórico quando um CS é substituído; como evitar hot key (canal com muitos membros); por que espalhar os canais de um time por todos os CS em vez de agrupar por time; ordenação das mensagens dentro de um canal (dono único dá uma ordem natural, **inferência**: o post não discute ordenação).

## Ligações com o Atlas

- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): como o anel muda pouco quando um nó entra ou sai.
- [Serviços stateless e externalização de estado](../../assuntos/escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado.md): o contraste com o desenho do Slack, que mantém estado em memória de propósito.
- [Detecção de falhas e failover](../../assuntos/resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover.md): como os CHARMs decidem trocar um CS.
- [Arquitetura multirregião](../../assuntos/resiliencia-e-tolerancia-a-falhas/18-arquitetura-multi-regiao.md): gateways em várias regiões e drenagem de região.
- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): conexões longas, assinatura e escala.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): a mesma ideia de partição por chave, aqui sobre memória em vez de disco.
- Perguntas relacionadas: [Chat em tempo real](../system-design/04-chat-em-tempo-real.md), [Consistent hashing](../conceituais/18-consistent-hashing.md).

## Referências

**Artigos/papers**
- David Karger et al., *Consistent Hashing and Random Trees: Distributed Caching Protocols for Relieving Hot Spots on the World Wide Web*, STOC 1997 — https://www.cs.princeton.edu/courses/archive/fall09/cos518/papers/chash.pdf — embasa: o conceito de hash consistente usado para distribuir os canais entre os Channel Servers

**Blogs**
- Sameera Thangudu (Slack), *Real-time Messaging*, 2023 — https://slack.engineering/real-time-messaging/ — embasa: escala, papéis de GS, CS, CHARMs, AS e PS, fluxos de conexão e de mensagem, 16 milhões de canais por CS, menos de 20 s, camada multirregional (fonte primária da empresa)
- Bing Wei (Slack), *Flannel: An Application-Level Edge Cache to Make Slack Scale*, 2017 — https://slack.engineering/flannel-an-application-level-edge-cache-to-make-slack-scale/ — embasa: o bootstrap do cliente (`rtm.start`) e o WebSocket para eventos, que fazem parte do contexto desta arquitetura (outro post da mesma empresa, seis anos antes; a ligação entre os dois desenhos é inferência)
