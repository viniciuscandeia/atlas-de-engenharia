---
categoria: casos-reais
slug: slack-flannel-edge-cache-reconnect-storm
titulo: "Slack: Flannel, edge cache de aplicação para clientes e reconnect storms"
empresa: "Slack"
ano: 2017
dificuldade: senior
frequencia: media
atlas: [escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente]
---

# Slack: Flannel, edge cache de aplicação para clientes e reconnect storms

## Contexto e escala

O Slack é um produto de mensagens para equipes. Em maio de 2017, Bing Wei (engenharia de backend) descreveu o Flannel, um cache de aplicação posto nos pontos de presença (PoPs) de borda, entre os clientes e a região principal do Slack na AWS. Números do post: o Flannel rodava nas bordas desde janeiro daquele ano e, no pico, atendia **4 milhões de conexões simultâneas** e **600 mil consultas de cliente por segundo**.

Antes do Flannel, o cliente do Slack começava a sessão chamando a API `rtm.start`. A descrição do post: o servidor devolve um "snapshot completo" dos dados do time, com usuários, canais, membros de canais, últimas mensagens, DMs e DMs em grupo. Só depois o cliente abre um WebSocket para receber eventos em tempo real.

## O problema

Carregar tudo no início funciona em time pequeno e quebra à medida que o time cresce. O post diz que, em times com mais de dezenas de milhares de usuários, aparecem quatro sintomas:

1. Tempo de conexão longo (tela de carregamento, primeira mensagem lenta ao trocar de canal).
2. Pegada de memória grande no cliente.
3. Reconexões caras depois de reinícios.
4. Reconnect storms que consomem muitos recursos, como quando um escritório perde a rede e todos reconectam de uma vez.

O post trata a tempestade de reconexão de forma qualitativa: não relata um incidente específico nem traz métricas dele.

## Por que a solução óbvia falhou

A solução óbvia era manter o contrato antigo (snapshot completo no `rtm.start`) e escalar o backend para aguentar. O custo desse snapshot cresce com o tamanho do time, não com o que o usuário vai realmente ver na tela. Numa reconexão em massa, o backend refaz o mesmo trabalho caro para milhares de clientes do mesmo time ao mesmo tempo, e o trabalho repetido é justamente o que a sobrecarga amplifica. **Inferência**: essa explicação do mecanismo da falha é minha leitura dos sintomas listados no post, que não descreve a causa dentro do backend.

O que o post afirma é a conclusão: o modelo "baixar tudo e depender do backend" não escala para times grandes, então o dado precisa ficar mais perto do cliente e ser carregado sob demanda.

## Solução recomendada

O que o Slack fez: um cache de aplicação nos PoPs de borda, com consulta sob demanda, push proativo e roteamento por hash consistente.

- **Cache de dados de startup.** O Flannel guarda usuários, canais, bots e outros objetos. Ele abre seu próprio WebSocket para a região principal e consome os eventos em tempo real para manter o cache atual.
- **Payload enxuto.** O cliente conecta ao Flannel, que junta os dados completos de startup e devolve uma versão reduzida. Usuários e membros de canais são carregados de forma preguiçosa.
- **APIs de consulta.** Recursos como Quick Switcher e autocomplete de menções consultam o Flannel quando o usuário começa a digitar, porque o cliente já não tem todos os dados do time.
- **Push proativo.** Quando alguém é mencionado, o Flannel envia o dado do usuário aos clientes que ainda não o carregaram, logo antes da mensagem, para poupar uma ida e volta.
- **Hash consistente.** Usuários do mesmo time e da mesma região de rede caem na mesma instância do Flannel, o que melhora o acerto de cache. Quem reconecta é atendido pelo cache, e o backend sente menos a tempestade.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant LB as Roteamento (hash por time + região)
    participant F as Flannel (PoP de borda)
    participant B as Backend (região principal)

    C->>LB: conectar (time T)
    LB->>F: mesma instância para o time T na região
    alt cache frio
        F->>B: dados completos de startup
        F->>B: abre WebSocket de eventos
    else cache quente (reconexão)
        Note over F: atende sem tocar o backend
    end
    F-->>C: payload enxuto (usuários e membros sob demanda)
    C->>F: consulta (Quick Switcher, menções)
    F-->>C: resultado do cache
    B-->>F: eventos em tempo real
    F-->>C: push proativo de dados que o cliente vai precisar
```

## Resultados

Medidos no post:

- Redução do tamanho dos dados de bootstrap do cliente, graças ao carregamento preguiçoso de usuários e membros de canais: **7 vezes** num time de 1,5 mil usuários e **44 vezes** num time de 32 mil.
- Escala em produção: pico de 4 milhões de conexões simultâneas e 600 mil consultas por segundo.
- Presença movida para pub/sub reduziu em um fator de 5 os eventos de presença recebidos pelos clientes.
- O post conclui que o Slack passa a servir times com centenas de milhares de usuários.

Sem número no post: o efeito do cache sobre a carga do backend numa reconnect storm real (o ganho é afirmado, não quantificado) e os tamanhos absolutos de payload (só os fatores 7x e 44x). Fanout de eventos no Flannel, remoção de objetos de canal do bootstrap e versão para mobile aparecem como trabalho futuro, não como resultado.

## Lição reaproveitável

Padrão: **tirar o custo de "estado inicial completo" do backend com um cache de aplicação perto do cliente, entregar só o necessário para a primeira tela e buscar o resto sob demanda.**

1. Um bootstrap que cresce com o tamanho do tenant é uma bomba de reconexão: o pior momento (todos voltam juntos) é o de maior custo por cliente.
2. Cache **de aplicação**, não HTTP: ele entende o modelo de dados, mantém-se atual por eventos, responde consultas parciais e empurra o que o cliente vai precisar.
3. Roteie por afinidade (tenant) com hash consistente para que clientes do mesmo grupo compartilhem o mesmo cache quente.

**Quando aplicar:** tenants de tamanho muito desigual, cliente com estado grande, reconexões correlacionadas (rede cai, deploy reinicia conexões), dado de leitura majoritária que tolera ficar milissegundos atrás dos eventos.

**Quando não aplicar:** o dado exige leitura fortemente consistente (o cache de borda vira mais uma fonte para invalidar e depurar), a base de usuários é pequena e o snapshot completo é barato, ou a carga não é correlacionada. Cache de borda não substitui backoff com jitter no cliente (veja o tópico de retentativas): sem isso, a tempestade ainda chega ao cache em rajada. O post não fala de jitter; esse complemento é **inferência** minha.

## Como usar numa entrevista

Cite em: "projete um chat/Slack", "o que acontece quando 100 mil clientes reconectam ao mesmo tempo?", "como reduzir o tempo de carregamento inicial de um app com muito dado?", "onde cachear dados que o cliente precisa na inicialização?".

Frase pronta: "O Slack tinha um `rtm.start` que mandava o snapshot inteiro do time; em time grande, isso deixava a conexão lenta e a reconexão em massa cara. Eles puseram um cache de aplicação na borda, o Flannel, com hash consistente por time e região, entregando só o essencial e carregando usuários e membros sob demanda. O payload encolheu 7 vezes num time de 1,5 mil usuários e 44 vezes num de 32 mil. Eu faria igual: bootstrap enxuto, dados sob demanda e afinidade por tenant, e ainda colocaria backoff com jitter no cliente."

Aprofundamentos prováveis: como o cache da borda se mantém atual (consumo de eventos) e o que ele serve enquanto está desatualizado; o que acontece se a instância do hash cair (cache frio, a carga volta ao backend); como evitar hot spot num time gigante.

## Ligações com o Atlas

- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): a base do roteamento por time que mantém o cache quente.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): cache em vários nós, afinidade e perda de nó.
- [Redução de trabalho no caminho da requisição](../../assuntos/escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao.md): o payload enxuto e o carregamento sob demanda.
- [Falhas em cascata, sobrecarga e metaestabilidade](../../assuntos/resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md): por que reconexão em massa realimenta a sobrecarga.
- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): a defesa do lado do cliente contra a tempestade.
- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): ciclo de vida da conexão, retomada e escala.
- Perguntas relacionadas: [Chat em tempo real](../system-design/04-chat-em-tempo-real.md), [Cache distribuído](../system-design/13-cache-distribuido.md).

## Referências

**Artigos/papers**
- David Karger et al., *Consistent Hashing and Random Trees: Distributed Caching Protocols for Relieving Hot Spots on the World Wide Web*, STOC 1997 — https://www.cs.princeton.edu/courses/archive/fall09/cos518/papers/chash.pdf — embasa: definição de hash consistente (função que muda o mínimo quando o conjunto de nós muda) e o problema de hot spots que o motivou

**Blogs**
- Bing Wei (Slack), *Flannel: An Application-Level Edge Cache to Make Slack Scale*, 2017 — https://slack.engineering/flannel-an-application-level-edge-cache-to-make-slack-scale/ — embasa: `rtm.start`, sintomas em times grandes, arquitetura do Flannel, 4 milhões de conexões, 600 mil consultas/s, 7x e 44x (fonte primária da empresa)
- Amazon Builders' Library, *Timeouts, retries and backoff with jitter* — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: retentativas correlacionadas colidem de novo e jitter as espalha (usado na lição, como complemento, não como parte do caso do Slack)
