---
categoria: casos-reais
slug: uber-ringpop-gossip-consistent-hashing
titulo: "Uber Ringpop: sharding de aplicação com gossip SWIM e consistent hashing"
empresa: "Uber"
ano: 2016
dificuldade: senior
frequencia: media
atlas: [escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, sistemas-distribuidos-e-consistencia/11-protocolos-epidemicos-e-associacao-ao-grupo, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, geoespacial-e-localizacao/19-rastreamento-em-tempo-real-e-ingestao-de-posicoes, geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, banco-de-dados/18-sharding]
---

# Uber Ringpop: sharding de aplicação com gossip SWIM e consistent hashing

## Contexto e escala

O Uber, plataforma de transporte por aplicativo, descreveu o Ringpop em 04/02/2016 (Lucie Lozinski, blog de engenharia). O contexto é o *Geospatial*, a primeira camada do sistema de matching: rastreia em tempo real a posição dos motoristas online e a pesquisa quando um passageiro abre o app. Os únicos números de escala do post são "muitos milhões de corridas por dia" e operação em seis continentes. Não há contagem de veículos, latência ou QPS.

## O problema

O sistema anterior mantinha todos os veículos ativos em memória e, para achar carros perto de um ponto de embarque, varria todos eles, inclusive os distantes. O post diz que isso funcionou por um tempo e se tornou insustentável com o crescimento. Guardar a posição em banco não servia: o dado é efêmero, e o post o descreve como inútil por causa da fugacidade da localização.

O problema real tem duas metades: (1) o custo por pedido cresce com a frota inteira; (2) para escalar na horizontal é preciso repartir os veículos entre instâncias, e alguém tem de saber qual instância é dona de qual pedaço, mesmo com instâncias entrando e saindo.

## Por que a solução óbvia falhou

**Solução óbvia: manter tudo em memória num serviço e escalar com mais máquinas idênticas.** Duas variantes ingênuas:

- *Réplicas idênticas, cada uma com a frota toda:* a varredura completa continua por pedido; mais máquinas aumentam vazão, não reduzem o custo de cada busca, e cada instância recebe todas as atualizações de posição (**inferência**).
- *Particionar a mão com um mapa estático (nó X cuida da faixa Y), ou `hash % N`:* exige reatribuir manualmente ao mudar a capacidade; com `hash % N`, mudar N realoca quase todas as chaves (**inferência**, propriedade clássica de hash modular). O post cita como motivação justamente dispensar o rebalanceamento manual.

O que faltava era um jeito de as próprias instâncias descobrirem umas às outras, dividirem o espaço de chaves e reagirem a entrada e queda sem coordenador central.

## Solução recomendada

O Ringpop é uma biblioteca Node.js de código aberto, embutida na aplicação, que forma um anel de nós cooperantes. Tem três partes:

1. **Associação ao grupo por gossip.** Variação do protocolo SWIM, por TCP, com checksums de membership e de anel; membros caídos permanecem na lista. Processos novos descobrem uns aos outros e trocam pings até todos conhecerem todos. Bootstrap por arquivo ou lista de hosts (o post diz "No multi-cast, yet"). No paper original do SWIM, a detecção separa-se da disseminação: cada membro sonda periodicamente um par aleatório; sem resposta, pede a *k* outros que sondem (ping-req); só então o marca como suspeito e, depois de um prazo, como falho. As mudanças de membership vão de carona (*piggyback*) nos pings e acks. O paper afirma que a carga de mensagens por membro e o tempo esperado de detecção não variam com o tamanho do grupo. O post do Uber só diz que implementa uma variação do SWIM, sem detalhar suspeita, timeouts ou pings indiretos; esses detalhes valem para o SWIM do paper, não necessariamente para o Ringpop.
2. **Consistent hashing.** FarmHash como função de hash, árvore rubro-negra para o anel e número uniforme de pontos de réplica por nó. Objetos são atribuídos a intervalos do anel, não a workers específicos, então redimensionar não exige reatribuição manual. Se um nó cai, seu intervalo passa ao seguinte.
3. **Encaminhamento (handle-or-forward).** Qualquer nó pode receber a requisição: calcula o hash da chave e trata localmente ou encaminha ao dono, via TChannel (HTTP sobre TChannel). A lógica de negócio não cuida de roteamento, e o cliente não precisa conhecer o esquema de sharding.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as Nó A (qualquer)
    participant B as Nó B (dono da chave)
    participant G as Demais nós

    Note over A,G: gossip SWIM mantém a lista de membros (carona nos pings)
    C->>A: requisição com chave K
    A->>A: hash(K) no anel → dono = B
    alt A é o dono
        A-->>C: trata localmente
    else outro nó é o dono
        A->>B: encaminha (TChannel)
        B-->>A: resposta
        A-->>C: resposta
    end
    Note over B,G: B cai → pings sem resposta → suspeito → falho → intervalo vai ao nó seguinte
```

**Inferência** sobre o uso no Geospatial: o post não diz qual é a chave de sharding nem como a busca por proximidade cruza fronteiras entre shards. O desenho natural é particionar por célula geográfica, de modo que cada nó mantenha só os veículos da sua região e a varredura caia de "todos" para "os da região".

## Resultados

O post não traz resultado quantitativo para o Geospatial: sem latência, sem tamanho de frota, sem comparação antes e depois. Diz apenas que o Ringpop viabiliza a distribuição de carga, a coordenação de workers e, em última instância, a escalabilidade horizontal do Geospatial. Lista outros usos internos: sharding, eleição de líder, batch de escritas, coalescência de requisições, delegação de trabalho, agregação de dados e cache. O README do projeto informa que ele não está mais em desenvolvimento ativo e o repositório foi arquivado em setembro de 2020. É informação relevante para entrevista: a ideia é durável, a biblioteca não foi.

## Lição reaproveitável

Padrão: **sharding embutido na aplicação = membership por gossip + consistent hashing + handle-or-forward**, para estado em memória que precisa de dono único por chave sem coordenador central.

**Quando aplicar:** estado efêmero e quente em memória (posições, sessões, contadores, caches de entidade); requisições com chave clara; fleet que muda de tamanho com frequência; quando um serviço externo de coordenação seria gargalo ou dependência extra.

**Quando não aplicar:**
- Quando o dado precisa de durabilidade e consistência forte: o anel não replica nada por si só, e se o nó dono cai o estado em memória some, a menos que seja reconstruível (**inferência**; o post não fala de replicação).
- Quando a visão de membership precisa ser idêntica em todos os nós: gossip é eventualmente consistente, então por instantes dois nós podem discordar sobre o dono de uma chave e encaminhar a destinos diferentes (**inferência**; o post não discute partições nem reconciliação). Para dono único garantido, use consenso/lease.
- Quando já existe banco ou fila particionada que resolve o problema (Kafka, banco com sharding gerenciado).
- Chaves muito quentes: hash uniforme distribui chaves, não carga; uma chave viral cai num nó só.

## Como usar numa entrevista

Cite em: "projete o serviço de matching/localização de motoristas", "como particionar um serviço stateful em memória", "como escalar um cache ou serviço de sessões sem balanceador sticky", "o que é consistent hashing e onde ele aparece de verdade", "como nós descobrem uns aos outros sem coordenador".

Frase pronta: "O Uber tinha todos os veículos em memória e varria todos a cada pedido. A saída do Ringpop foi embutir sharding na aplicação: gossip SWIM para os nós conhecerem uns aos outros, consistent hashing para atribuir chaves a intervalos do anel, e handle-or-forward, em que qualquer nó recebe e encaminha ao dono. Com isso, adicionar ou perder um nó não exige rebalanceamento manual. O custo é consistência eventual na visão do anel e perda do estado em memória do nó que cai."

## Ligações com o Atlas

- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): o anel, os pontos virtuais e o custo de remapeamento ao mudar N.
- [Protocolos epidêmicos e associação ao grupo](../../assuntos/sistemas-distribuidos-e-consistencia/11-protocolos-epidemicos-e-associacao-ao-grupo.md): gossip e SWIM em detalhe.
- [Detecção de falhas e failover](../../assuntos/resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover.md): suspeita antes de declarar falha e falsos positivos.
- [Rastreamento em tempo real e ingestão de posições](../../assuntos/geoespacial-e-localizacao/19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md): o fluxo de posições que o Geospatial consome.
- [Junções espaciais e particionamento espacial](../../assuntos/geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial.md): como particionar por região para a busca não varrer tudo.
- [Consultas de proximidade e vizinhos mais próximos](../../assuntos/geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos.md): o problema de busca que a varredura completa resolvia mal.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): o mesmo problema de dono por chave, no banco.
- Perguntas relacionadas: [Consistent hashing](../conceituais/18-consistent-hashing.md), [Busca por proximidade](../system-design/25-busca-por-proximidade.md), [Ride sharing](../system-design/06-ride-sharing.md).

## Referências

**Artigos/papers**
- Abhinandan Das, Indranil Gupta, Ashish Motivala, *SWIM: Scalable Weakly-consistent Infection-style Process Group Membership Protocol*, Cornell — https://www.cs.cornell.edu/projects/Quicksilver/public_pdfs/SWIM.pdf — embasa: detecção por sondagem aleatória, ping-req, suspeita antes de declarar falha, disseminação por piggyback, carga constante por membro

**Blogs**
- Lucie Lozinski, *How Ringpop from Uber Engineering Helps Distribute Your Application*, Uber Engineering, 2016 — https://www.uber.com/blog/ringpop-open-source-nodejs-library/ — embasa: problema do Geospatial, três partes do Ringpop, FarmHash, TChannel, bootstrap, ausência de números (fonte primária da empresa)

**Sites/guias de referência**
- Repositório `uber-node/ringpop-node`, README — https://github.com/uber-node/ringpop-node — embasa: descrição da biblioteca e aviso de que não está mais em desenvolvimento ativo (arquivado em 2020)
