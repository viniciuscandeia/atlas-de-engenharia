---
categoria: casos-reais
slug: discord-passive-sessions-relays-midjourney
titulo: "Discord: sessions passivas e relays para servidores com milhões de membros (Midjourney)"
empresa: "Discord"
ano: 2023
dificuldade: staff
frequencia: alta
atlas: [apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, escalabilidade-e-performance/05-profiling/02-amostragem-instrumentacao-vieses-e-pilhas, concorrencia-e-estado/04-modelos-de-concorrencia, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo]
---

# Discord: sessions passivas e relays para servidores com milhões de membros (Midjourney)

## Contexto e escala

O Discord, plataforma de comunidades com chat e voz, publicou em 25 de outubro de 2023 (Yuliy Pisetsky, engenheiro staff) como levou o servidor do Midjourney (gerador de imagens que opera dentro do Discord) a **mais de 10 milhões de membros, com mais de 1 milhão online ao mesmo tempo**. Na plataforma toda, o Discord cresceu de dezenas de milhares de usuários concorrentes a quase 2 milhões ao longo de alguns anos.

Arquitetura (do post): cada servidor (guild) tem **um processo Elixir** que é o ponto central de roteamento: conhece as sessions dos membros e distribui cada ação a elas. Cada cliente conectado tem um processo de **session**, que encaminha as atualizações por websocket. Algumas operações exigem visão completa do servidor (por exemplo, quem está num canal de voz), por isso o guild não pode ser simplesmente dividido em vários processos.

## O problema

O trabalho de fanout cresce de forma **quadrática** com o número de usuários online, porque mais gente online gera mais atividade, e cada atividade vai para mais gente. O exemplo do post: 1.000 pessoas online, cada uma dizendo uma frase uma vez, dão 1 milhão de notificações; 10.000 pessoas dão 100 milhões; **100.000 dão 10 bilhões**. Com mais de 1 milhão online no Midjourney, o processo do guild não aguentava entregar tudo a todos, além de verificar permissões.

Dois problemas secundários apareceram ao escalar: relays que guardavam a lista completa de membros (dezenas de cópias de dezenas de milhões de membros em RAM), e criar um relay novo exigia serializar e enviar todos esses dados, o que **parava o guild por dezenas de segundos**.

## Por que a solução óbvia falhou

**Solução óbvia: dar a toda session conectada todos os eventos do servidor e verificar permissão por mensagem.** É o modelo que servia comunidades pequenas. O custo por evento é proporcional ao número de sessions online, e cada mensagem exige checar, para cada destinatário, as permissões do usuário contra os papéis do servidor e as regras de cada canal. O resultado é o crescimento quadrático acima: 100 mil online significaria 10 bilhões de notificações para uma única frase por pessoa.

**Solução óbvia 2: escalar o guild adicionando máquinas.** Não resolve, porque o guild é um único processo (o post dá o motivo: algumas operações precisam da visão completa) e o gargalo é o trabalho dentro dele. O Discord já tinha otimizado o fanout em 2017 (Manifold); em 2023 o limite era o volume de trabalho, não só o custo por envio. O post dá a regra prática: reduzir o trabalho em 10 vezes aumenta o tamanho máximo da comunidade em cerca de 3 vezes (efeito do crescimento quadrático).

## Solução recomendada

O que o Discord fez, em três frentes:

**1. Sessions passivas.** Em servidores grandes, a maioria das conexões usuário-guild fica num modo passivo: o usuário está no servidor, mas não está olhando para ele. A pergunta do post: e se não enviarmos tudo até o usuário clicar? Uma session passiva recebe muito menos dados e pula a verificação de permissão por mensagem; ela vira ativa quando o usuário entra no servidor (o post não detalha a mecânica da transição). **Cerca de 90% das conexões usuário-guild em servidores grandes eram passivas**, o que tornou o fanout cerca de 90% mais barato.

**2. Relays.** Relays ficam entre o guild e as sessions. Cada relay mantém a conexão com um grupo de sessions (**até 15.000 por relay**) e faz o fanout para elas, incluindo as verificações de permissão. O guild envia cada evento a poucos relays em vez de a todas as sessions, e várias máquinas dividem o trabalho. A lógica de fanout virou uma biblioteca compartilhada entre guilds e relays. Mensagens de voz passam pelo relay com alterações mínimas até o guild. Os relays viabilizaram comunidades de centenas de milhares de membros.

**3. Estado enxuto no relay e otimização guiada por medição.** O relay passou a receber só os membros de que precisa, uma fração pequena do total, o que acabou com as cópias completas e com a parada de dezenas de segundos ao criar um relay. Mover membros grandes (às vezes vários GB) para um processo de trabalho evitou que cada handoff do guild parasse por minutos. O Discord também usou **Manifold Offload** (um processo separado faz o envio entre nós, poupando o guild e isolando-o do back-pressure da BEAM quando um link enche). Ao ligá-lo houve uma degradação grande; a causa, achada em traces, era coleta de lixo disparada pelo heap virtual de binários, que copiava um heap de gigabytes para liberar algumas centenas de KB. Subir a flag `min_bin_vheap_size` para alguns megabytes resolveu e o Offload passou a dar ganho significativo.

```mermaid
flowchart TD
    E["Evento no servidor"] --> G["Processo do guild"]
    G --> R1["Relay 1: até 15 mil sessions"]
    G --> R2["Relay 2: até 15 mil sessions"]
    G --> RN["Relay N"]
    R1 --> A1["Sessions ativas: recebem tudo, com checagem de permissão"]
    R1 --> P1["Sessions passivas: recebem o mínimo"]
    R2 --> A2["Sessions ativas"]
    R2 --> P2["Sessions passivas"]
    A1 --> C["Clientes por websocket"]
    A2 --> C
```

Medição: o time amostrou stack traces (cerca de 1.000 traces, 100 ms de intervalo, alguns minutos), instrumentou os processos do guild para registrar contagem, mínimo, máximo, média e tempo total por tipo de mensagem, e ignorou operações abaixo de 1% do tempo total, salvo as que vêm em rajadas.

## Resultados

Medido e citado no post:

- Cerca de 90% das conexões em servidores grandes eram passivas, e o fanout ficou cerca de 90% mais barato com sessions passivas.
- Relays de até 15.000 sessions viabilizaram servidores de centenas de milhares de membros; com as demais mudanças, o Midjourney opera com mais de 10 milhões de membros e mais de 1 milhão online.
- A degradação com Manifold Offload foi resolvida com `min_bin_vheap_size`; o post **não dá percentual de ganho** nem números de CPU ou latência em milissegundos (só descrições como "vários segundos" ou "dezenas de segundos").

## Lição reaproveitável

Padrões:

1. **Corte o fanout pela raiz: não entregue a quem não está olhando.** Dividir o público em ativo e passivo e enviar menos (ou nada) ao passivo reduz o trabalho em proporção ao tamanho do grupo passivo. Funciona para presença, indicadores de digitação, contadores ao vivo.
2. **Quando o fanout de um ponto único não cabe, insira uma camada de relays.** O ponto central envia a poucos relays, e cada relay entrega a um lote de conexões. É a mesma ideia de um CDN ou de um broker em árvore, com o estado mínimo no relay.
3. **Meça antes de otimizar**: amostragem de stack, contagem por tipo de mensagem e ignorar o que fica abaixo de 1% do total.
4. **Cuidado com as armadilhas do runtime:** o ganho esperado do Offload só apareceu depois de ajustar a coleta de lixo.

**Quando aplicar:** público de leitura muito maior do que o de atividade, com crescimento quadrático no fanout; comunidades de centenas de milhares de conectados; verificação de permissão cara por destinatário.

**Quando não aplicar:** o público é pequeno (os relays são complexidade sem retorno); todos os conectados precisam de todos os eventos em tempo real (por exemplo, transmissão ao vivo igual para todos, em que o CDN é a ferramenta); a semântica de "passivo" muda a experiência de forma que o produto não aceita.

## Como usar numa entrevista

Cite em: "projete um chat com milhões de usuários em um canal", "live chat de transmissão com milhões de espectadores", "notificações em tempo real", "como escalar presença", "fanout quadrático".

Frase pronta: "Num canal com N pessoas online, cada mensagem vai para N, e a atividade também cresce com N, então o trabalho é quadrático: o Discord calculou 10 bilhões de notificações para 100 mil pessoas dizendo uma frase. Eles cortaram cerca de 90% do fanout deixando a maioria das conexões passiva até o usuário clicar, e dividiram a entrega em relays de até 15 mil sessions, que também checam permissões."

Aprofundamentos que o entrevistador pode puxar: o que um usuário passivo perde ao abrir o servidor (inferência minha: precisa ressincronizar o estado ao virar ativo); como o relay obtém só os membros de que precisa; onde ficam as permissões para canais privados; o que acontece com a ordem entre relays.

## Ligações com o Atlas

- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): websocket por session e o custo de manter conexões.
- [Redução de trabalho no caminho da requisição](../../assuntos/escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao.md): não fazer o trabalho que ninguém vai ver, como o passivo.
- [Desempenho de rede e comunicação](../../assuntos/escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao.md): fanout em camadas e custo de cópia na rede.
- [Amostragem, instrumentação, vieses e pilhas](../../assuntos/escalabilidade-e-performance/05-profiling/02-amostragem-instrumentacao-vieses-e-pilhas.md): a amostragem de stack traces e a instrumentação por tipo de mensagem.
- [Modelos de concorrência](../../assuntos/concorrencia-e-estado/04-modelos-de-concorrencia.md): processo único por guild como ponto de serialização.
- [Back-pressure e controle de fluxo](../../assuntos/mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo.md): o link que enche e o processo de envio separado.
- Perguntas relacionadas: [Chat em tempo real](../system-design/04-chat-em-tempo-real.md), [Comentários e curtidas ao vivo](../system-design/28-comentarios-e-curtidas-ao-vivo.md).

## Referências

**Artigos/papers**
- Yuliy Pisetsky (Discord), *Maxjourney: Pushing Discord's Limits with a Million+ Online Users in a Single Server* — https://discord.com/blog/maxjourney-pushing-discords-limits-with-a-million-plus-online-users-in-a-single-server — embasa: fanout quadrático, sessions passivas (~90%), relays de até 15 mil sessions, estado enxuto, Manifold Offload e GC, método de medição (fonte primária da empresa)
- Stanislav Vishnevskiy (Discord), *How Discord Scaled Elixir to 5,000,000 Concurrent Users* — https://discord.com/blog/how-discord-scaled-elixir-to-5-000-000-concurrent-users — embasa: modelo guild/session em Elixir e a otimização anterior do fanout com Manifold (fonte primária da empresa)

**Blogs**
- Discord, repositório *manifold* (README) — https://github.com/discord/manifold — embasa: o que é o modo `send_mode: :offload` (processo Sender separado) e o aviso de que offload pode piorar certas cargas
