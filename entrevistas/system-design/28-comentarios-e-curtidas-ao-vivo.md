---
categoria: system-design
slug: comentarios-e-curtidas-ao-vivo
titulo: "Projete comentários ao vivo e contador de curtidas em tempo real"
dificuldade: senior
frequencia: alta
atlas: [apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, dominios-especializados/02-sistemas-de-tempo-real, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, resiliencia-e-tolerancia-a-falhas/12-load-shedding, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/19-crdts]
---

# Projete comentários ao vivo e contador de curtidas em tempo real

## Pergunta

Numa transmissão ao vivo (estilo Facebook Live, Twitch, YouTube Live), os espectadores comentam e curtem; todos os demais espectadores veem os comentários chegarem e o contador de curtidas subir em tempo quase real. Projete o sistema. A dificuldade não está em guardar um comentário: está no **fan-out**. Uma transmissão com 500 mil espectadores e 200 comentários por segundo implicaria 100 milhões de entregas por segundo se cada comentário fosse enviado a cada espectador. O desenho precisa decidir o que entregar, a quem, em que ritmo e o que fazer quando o sistema não aguenta.

## Esclarecimentos

**Requisitos funcionais**
- Postar comentário numa transmissão ao vivo; todos os espectadores o veem em segundos.
- Ao entrar, o espectador vê os comentários recentes e continua recebendo os novos sem lacuna.
- Curtir (a transmissão, via reações em massa) e curtir um comentário; contador visível e atualizado ao vivo.
- Moderação: apagar comentário, silenciar usuário, modo lento.

**Requisitos não funcionais**
- Latência de postagem até a tela dos espectadores: p95 abaixo de 500 ms em transmissões comuns; em transmissões gigantes, 1 a 2 s é aceitável.
- Disponibilidade acima de consistência: ver um comentário um pouco depois ou perder alguns numa transmissão gigante é tolerável; derrubar a transmissão não.
- Comentário aceito precisa ser **durável** (ele aparece no histórico e na repetição), mesmo que a entrega ao vivo seja de melhor esforço.
- Ordem estável por transmissão; sem duplicatas visíveis.
- Retratação (apagar) nunca pode ser atrasada nem amostrada.

**Fora de escopo**: o vídeo em si, respostas aninhadas, menções e notificações, ranking de comentários e a camada de moderação por aprendizado de máquina (cito onde entra).

## Estimativas

Premissas minhas: 5 milhões de espectadores simultâneos no total, 20.000 transmissões ao vivo; maior transmissão com 500 mil espectadores.

- **Comentários globais**: 10.000/s na média, pico de 3x = **30.000/s**. Referência de ordem de grandeza: o Facebook relatou em 2011 cerca de 650 mil comentários por minuto (~10.800/s).
- **Armazenamento**: 10.000 × 86.400 = 864 M comentários/dia × ~300 B = **260 GB/dia**; janela quente de 30 dias ≈ 7,8 TB; com replicação 3, ~23 TB.
- **Curtidas**: 50.000/s globais na média (reações em massa são muito mais frequentes que comentários); uma transmissão quente recebe ~20.000/s. Evento de ~50 B: 50.000 × 50 B = 2,5 MB/s de entrada, irrisório. O custo está na contenção e na entrega, não no volume.
- **Conexões**: 5 M de conexões longas. Com ~50.000 por servidor de entrega (testes públicos já mostraram ~100.000 por máquina; deixo metade como folga), são **100 servidores**, ~130 com reserva.
- **Fan-out ingênuo** numa transmissão grande: 500.000 espectadores × 200 comentários/s = **10⁸ entregas/s**. Inviável e inútil: ninguém lê 200 linhas por segundo.
- **Fan-out com decisão de projeto**: lotes de 1 s na transmissão gigante, com no máximo ~20 comentários exibidos por lote (amostragem): 500.000 conexões × 1 envio/s = **500.000 escritas/s**, dividido em ~15 servidores ≈ 33.000/s cada. Viável. Em transmissões comuns (10.000 espectadores), lote de 250 ms: 10.000 × 4 = 40.000 escritas/s para todos os espectadores da transmissão.
- **Cache de recentes**: 20.000 transmissões × últimos 200 comentários × 300 B = **1,2 GB** em memória. Trivial.

## API

```http
POST /v1/streams/{stream_id}/comments
Idempotency-Key: 0c7f...                       # evita duplicar no reenvio
{ "texto": "que gol!" }
→ 202 { "comment_id": "c-9", "seq": null, "estado": "aceito" }   # seq chega pelo próprio fluxo
→ 429 modo lento ou limite do usuário · 403 usuário silenciado

GET /v1/streams/{stream_id}/comments?limite=50&antes=<seq>        # histórico, paginação por cursor
→ 200 { "itens": [...], "ultimo_seq": 48213 }

GET /v1/streams/{stream_id}/live?desde=<seq>                      # SSE (text/event-stream)
   Last-Event-ID: <seq>                                           # reconexão
→ event: lote    id: 48230   data: { "comentarios": [...], "curtidas_total": 18420, "reacoes_por_s": 311 }
→ event: remover id: 48231   data: { "seq": 48177 }              # moderação, nunca amostrada

PUT    /v1/comments/{comment_id}/likes      → 204 (idempotente: curtir de novo não muda nada)
DELETE /v1/comments/{comment_id}/likes      → 204
POST   /v1/streams/{stream_id}/reacoes      { "tipo": "coracao", "qtd": 5 }  → 202 (toques agrupados no cliente)
```

Escolho **SSE** (fluxo unidirecional sobre HTTP) em vez de WebSocket: o tráfego é muito mais de leitura do que de escrita, a postagem já tem seu `POST`, SSE atravessa proxies e firewalls com mais facilidade e a reconexão com `Last-Event-ID` vem de graça. WebSocket só se houvesse necessidade de baixa latência bidirecional.

## Modelo de dados

```
comentarios (stream_id, seq, comment_id, user_id, texto, estado, criado_em)
   PK: ((stream_id), seq)        -- particionado por transmissão, ordenado por seq
   estado: ativo | removido | retido_para_revisao      -- remoção é lógica, mantém a trilha

curtidas_comentario (comment_id, user_id, criado_em)   PK: (comment_id, user_id)   -- uma por usuário
contadores (objeto_id, total, atualizado_em)           -- instantâneo durável do contador

Memória (Redis):
  recentes:{stream_id}            -- ring buffer dos últimos 200 comentários
  contador:{objeto_id}:{fragmento}-- N fragmentos para objetos quentes; soma = total
  canal:{hash(stream_id) % 256}   -- canais de publicação e assinatura
```

Banco: armazenamento colunar largo ou chave-valor particionado (Cassandra ou DynamoDB, por exemplo). Acesso é sempre por `stream_id` + intervalo de `seq`, sem junções. O `seq` é por transmissão: o servidor o atribui (ver Solução), nunca o relógio do cliente.

## Solução recomendada

**Decisão**: **escrita durável antes da entrega**, com um log por transmissão que dá o número de sequência; **entrega por SSE** a servidores de tempo real que assinam apenas os canais das transmissões que têm espectadores locais (pub/sub particionado); **lotes e amostragem** controlam o fan-out, com três modos que mudam por limiar (normal, amostrado, instantâneo via CDN); **contador de curtidas eventual**, agregado em janelas e enviado dentro do mesmo lote dos comentários. "Push é otimização, recuperação por `seq` é a correção".

```mermaid
flowchart LR
    C[Cliente] -->|POST comentário| API[Serviço de comentários<br/>autenticação, limite, filtro rápido]
    API -->|acks=all, chave stream_id| K[[Kafka<br/>log por transmissão]]
    K --> PUB[Persistir e publicar<br/>consumidor]
    PUB -->|1. grava| DB[(Armazenamento<br/>stream_id, seq)]
    PUB -->|2. ring buffer| RB[(Redis<br/>recentes e contadores)]
    PUB -->|3. publica| PS[(Redis pub/sub<br/>256 canais)]
    PS --> G1[Servidor de tempo real 1<br/>SSE]
    PS --> G2[Servidor de tempo real N<br/>SSE]
    G1 --> V1[Espectadores]
    G2 --> V2[Espectadores]
    LK[Cliente curte] --> LAPI[Serviço de curtidas]
    LAPI -->|insere se novo| LDB[(Curtidas por usuário)]
    LAPI --> K2[[Kafka de curtidas<br/>chave objeto_id]]
    K2 --> AGG[Agregador em janela de 1 s]
    AGG -->|INCRBY por fragmento| RB
    AGG -->|snapshot periódico| CT[(Contadores duráveis)]
    CDN[CDN<br/>modo instantâneo] -.snapshot por segundo.-> V2
    PUB -.ring buffer.-> CDN
```

**Fluxo de comentário**
1. O serviço de comentários autentica o usuário, aplica limite de taxa (por exemplo, balde de fichas de 1 comentário a cada 2 s por usuário, ou o intervalo do modo lento) e um filtro rápido de segurança, com orçamento de ~50 ms. Itens suspeitos vão para `retido_para_revisao` e **não** são publicados.
2. Publica no Kafka com `acks=all`, usando `stream_id` como chave: todos os comentários da transmissão caem na mesma partição, o que dá **ordem total por transmissão**. O `seq` do comentário é o offset da partição (monotônico por transmissão, com lacunas, o que basta). O cliente que postou mostra o comentário de forma otimista.
3. O consumidor "persistir e publicar" executa nesta ordem: grava no armazenamento, atualiza o ring buffer e **só então** publica no canal `hash(stream_id) % 256`. Assim, todo comentário que um espectador recebe existe no histórico; um comentário aceito mas não publicado ainda é recuperável no repasse.
4. Cada servidor de tempo real assina um canal enquanto houver ao menos um espectador local de transmissão naquele canal, e cancela quando o último sai. Ele mantém em memória o mapa `stream_id → conexões`, agrupa os comentários recebidos numa janela e escreve um evento SSE por conexão.

**Fluxo de entrada e reconexão**
1. O cliente faz `GET .../comments?limite=50` e recebe os recentes mais `ultimo_seq`.
2. Abre `GET .../live?desde=ultimo_seq`: o servidor reenvia o que está no ring buffer com `seq` maior, e segue com o fluxo ao vivo. Sem lacuna, sem duplicata (o cliente deduplica por `(stream_id, seq)` e guarda uma janela de IDs recentes).
3. Se a conexão cair, o navegador reconecta sozinho com `Last-Event-ID`; lacunas pequenas são reenviadas do Redis, lacunas grandes redirecionam o cliente para a API de histórico.

**Distribuição de espectadores entre servidores.** Um balanceador de camada 7 usa hash consistente do `stream_id` para **concentrar** os espectadores de uma mesma transmissão em poucos servidores (cada servidor assina menos canais). Para transmissão gigante, o hash inclui `espectador mod k` e `k` cresce com o número de espectadores (k = 1 para pequenas, 16 para a gigante), espalhando-os por vários servidores sem estourar um só. É uma escolha de projeto: sem isso a transmissão de 500 mil espectadores cairia toda num servidor.

**Curtidas**
- *Curtida de comentário* (uma por usuário): `PUT` insere `(comment_id, user_id)` com escrita condicional "se não existe". **Só quando a linha é nova** o evento `+1` vai ao Kafka de curtidas; assim repetir a requisição não duplica.
- *Reações em massa* na transmissão (toques repetidos): não guardam um registro por toque. O cliente agrupa toques (a cada 500 ms) e envia a quantidade; vira evento de contagem.
- O **agregador** soma por `(objeto, fragmento)` numa janela de 1 s e faz `INCRBY` no Redis; um instantâneo periódico no armazenamento torna o contador durável.
- O total acompanha o próximo **lote de comentários** do servidor de tempo real (`curtidas_total`), sem mensagem extra por curtida. O cliente interpola a animação e exibe valores arredondados ("18,4 mil").

## Aprofundamentos

**1. Fan-out: o ponto que o entrevistador vai cavar.** Primeiro mostro a conta (10⁸ entregas/s no ingênuo) e deixo claro que a solução é **reduzir o que se entrega**, não só distribuir melhor. Três camadas: (a) *lote*: agrupar em janelas de 250 ms (transmissões comuns) a 1 s (gigantes) reduz escritas de rede e dá ritmo legível; (b) *amostragem*: quando a taxa passa de um limiar, mostrar uma amostra representativa (priorizando verificados, quem o espectador segue, comentários do próprio usuário, e comentários fixados pela moderação), reduzindo a fração mostrada conforme a velocidade cresce; (c) *modo instantâneo via CDN* para as megatransmissões: o serviço publica a cada segundo um *snapshot* dos últimos 100 a 200 comentários e os clientes o buscam na CDN, com 1 a 2 s de latência adicional e sem conexão longa por espectador. A mudança entre modos usa **histerese** (limiar de entrada maior que o de saída) para não oscilar. O que nunca é amostrado: remoções, fixações e avisos da moderação.

**2. Pub/sub particionado e o mapa de assinaturas.** Fazer cada servidor de tempo real assinar todas as transmissões multiplicaria o trabalho por 100; por isso 256 canais por `hash(stream_id)` e assinatura **sob demanda** (só se há espectador local). É a mesma ideia do LinkedIn em larga escala: o mapa de assinaturas fica em memória nos nós de entrega, a camada intermediária encaminha cada evento apenas aos nós que têm espectadores daquele vídeo, e cada nó só aos soquetes assinantes, nunca em difusão cega. Multirregião: as assinaturas ficam locais à região; o comentário é publicado nas regiões que têm espectadores. O Facebook, em 2011, escolheu "escrever local, ler global" para as associações espectador-conteúdo, por ser a ordem de maior volume de escrita.

**3. Ordem, sequência e recuperação.** Relógios não servem para ordenar: derivam, e retentativas reordenam. O `seq` vem do log da transmissão (offset da partição chaveada por `stream_id`), e a recuperação baseada nele torna a entrega "pelo menos uma vez com deduplicação no cliente" suficiente, bem mais barata que exatamente-uma-vez. Detalhe: o Redis pub/sub é de melhor esforço e pode perder mensagem; a lacuna é detectada pelo cliente (salto no `seq`) e fechada via ring buffer ou API. Reconexão em massa (um servidor com 50.000 conexões cai) pede *jitter* na reconexão do cliente (0 a 5 s aleatórios), limite de novas conexões por segundo no balanceador e *drenagem* planejada nas implantações.

**4. Contador de curtidas sem virar ponto quente.** Um `INCR` na mesma chave tem teto por chave (ordem de dezenas de milhares por segundo, a medir no ambiente); objetos virais podem passar disso. Solução: fragmentar o contador (N chaves `contador:{id}:{0..N-1}`), com o agregador escolhendo o fragmento por hash; o total é a soma (é um contador somente-crescimento, onde cada fragmento é independente e a soma converge, a ideia do G-Counter dos CRDTs). A entrega de um contador "ao vivo" é um **estado**, não um fluxo de eventos: só o valor mais recente interessa, então ele pode ser coalescido (só o último por janela vai ao cliente). Exatidão: o contador exibido é eventual e aproximado; a verdade está na tabela de curtidas por usuário, e um job periódico de recontagem corrige o desvio (o consumidor do Kafka é pelo-menos-uma-vez, então um replay pode contar a mais).

## Trade-offs e gargalos

- **SSE vs. WebSocket.** SSE é mais simples e se adapta ao padrão de leitura pesada; seus custos são conexões limitadas por domínio em navegadores (HTTP/1.1), proxies que armazenam o fluxo em buffer e monitoramento de conexões longas. WebSocket serve se houver necessidade de canal bidirecional rápido (jogo, áudio).
- **Pub/sub particionado vs. despachante com registro.** O pub/sub é mais simples; o despachante (um serviço que sabe quais servidores têm quais espectadores, apoiado em etcd ou ZooKeeper) reduz mensagens inúteis, mas é um componente a mais para manter consistente. Fico com o pub/sub e adoto o despachante só se a medição mostrar desperdício.
- **Redis pub/sub vs. Kafka para a entrega.** Pub/sub em memória tem assinaturas dinâmicas baratas (muda sempre que alguém entra ou sai) e latência mínima; Kafka daria durabilidade, mas lida mal com milhares de assinaturas mutáveis. Como o comentário já está durável antes de publicar, perder uma entrega é recuperável.
- **Fidelidade vs. estabilidade.** Amostrar tira comentários da tela para manter o sistema de pé. Defendo: em transmissão de 500 mil pessoas o comentário individual perde valor, e a experiência já é de "fluxo".
- **Persistir antes de publicar.** Adiciona ~10 ms, mas garante que tudo o que se viu está no histórico e simplifica a recuperação. A alternativa (publicar e persistir em paralelo) reduz a latência ao custo de "comentário fantasma" quando a persistência falha.
- **Sequenciador centralizado por transmissão.** Dá ordem total simples; custa um salto entre regiões para quem posta de longe, aceitável porque a leitura domina. Alternativa: ordenação por relógio híbrido com ordem aproximada, que eu só adotaria se a ordem exata não importasse.
- **Gargalos reais**: servidor de tempo real da transmissão gigante, chave quente do contador, partição quente do Kafka (uma transmissão enorme numa partição: ~30.000 comentários/s globais cabem; o que satura é a entrega, não a escrita), e a tempestade de reconexões.

## Erros comuns

- Consultar o banco por *polling* a cada poucos segundos: carga alta e latência ruim, e não escala a milhões de espectadores.
- Não fazer a conta do fan-out; achar que "o pub/sub resolve" sem perceber que 10⁸ mensagens/s é inviável.
- Ordenar por *timestamp* do cliente ou do servidor, sem número de sequência.
- Offset de paginação em vez de cursor: lento em tabela grande e instável enquanto chegam comentários.
- Entregar sem recuperação: sem `seq` e sem ring buffer, qualquer queda de rede vira comentário perdido.
- `UPDATE curtidas SET n = n + 1` no banco relacional a cada toque; ou um contador único sem fragmentação.
- Não deduplicar a curtida por usuário (condição de corrida com dois toques) ou contar de novo no replay.
- Amostrar ou atrasar comandos de moderação junto com o resto.
- Deixar todos os espectadores da transmissão gigante no mesmo servidor por causa do hash consistente.
- Esquecer limite de taxa, spam e o modo lento; sem eles, a primeira transmissão polêmica derruba o serviço.

## Follow-ups do entrevistador

- **Um comentário é apagado depois de publicado. Como chega a todos?** → O apagamento é um evento `remover` com `seq` próprio, no mesmo canal, com prioridade e sem amostragem; o cliente descarta o original, mesmo que ele chegue depois (apagamento tem precedência). O histórico guarda o estado `removido`, preservando a trilha.
- **O Redis pub/sub cai.** → A entrega ao vivo cai para melhor esforço degradado: clientes detectam o silêncio e passam a buscar o *snapshot* da CDN ou a API de histórico por `seq`; nenhum comentário se perde porque a persistência é independente.
- **Como você garante que o contador de curtidas nunca decresce no tela?** → O cliente só aceita valores maiores que o último exibido em janela curta e o agregador envia o valor acumulado, não deltas. Descurtir pode reduzir o total; nesse caso o servidor marca o valor como decremento legítimo.
- **500 mil pessoas entram no mesmo segundo (gol, lançamento).** → Entrada gradual com *jitter*, limite de novas conexões por servidor, histórico servido a partir do snapshot da CDN em vez do banco, e escalonamento prévio de servidores quando a transmissão é agendada.
- **E se eu quiser mostrar "N pessoas assistindo agora"?** → Contagem aproximada por servidor (número de conexões locais) agregada periodicamente; HyperLogLog se precisar de únicos. Não precisa ser exata.
- **Como testar o desenho?** → Teste de carga com conexões simuladas por servidor (alvo: 50.000), injeção de queda de servidor de tempo real para medir a tempestade de reconexões e comparação do contador com a recontagem do banco.
- **Dá para fazer sem Kafka?** → Em escala pequena, sim: o próprio serviço grava no banco com um sequenciador simples e publica no pub/sub. Kafka entra quando a ordem total por transmissão, o desacoplamento e o replay compensam a operação extra.

## Ligações com o Atlas

- [Comunicação em tempo real com o cliente](../../assuntos/apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente.md): SSE vs. WebSocket vs. polling, reconexão e `Last-Event-ID`.
- [Sistemas de tempo real](../../assuntos/dominios-especializados/02-sistemas-de-tempo-real.md): orçamento de latência e entrega com prazo.
- [Particionamento, ordem e grupos de consumidores](../../assuntos/mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md): chave `stream_id` como garantia de ordem por transmissão.
- [Back-pressure e controle de fluxo](../../assuntos/mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo.md): clientes lentos, lotes e limites de envio.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): co-localizar espectadores da mesma transmissão e espalhar as gigantes.
- [Load shedding](../../assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md): amostragem de comentários como descarte controlado sob sobrecarga.
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): contador aproximado que converge e recontagem corretiva.
- [CRDTs](../../assuntos/sistemas-distribuidos-e-consistencia/19-crdts.md): contador fragmentado somente-crescimento (G-Counter) que soma sem coordenação.

## Referências

**Blogs**
- Hello Interview, "Design Facebook Live Comments" — https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-live-comments — embasa: SSE em vez de WebSocket e polling, paginação por cursor, pub/sub particionado por `hash(videoId) % N` com balanceador por hash consistente, amostragem e snapshots por CDN com histerese, `Last-Event-ID` e janela de reenvio, cliente deduplica por ID.
- Educative, "Live Comments System Design" — https://www.educative.io/blog/live-comments-system-design — embasa: conta do fan-out (10⁸ entregas/s), pipeline ingerir-validar-sequenciar-persistir-publicar, `seq` por transmissão em vez de timestamps, deduplicação no cliente, detecção de transmissão quente e modos de mitigação, reações agregadas, moderação como plano de controle de prioridade.
- Facebook Engineering, "Live Commenting: Behind the Scenes" (2011) — https://engineering.fb.com/2011/02/07/core-data/live-commenting-behind-the-scenes/ — embasa: rejeição do polling, modelo de push com associação espectador-conteúdo, "escrever local, ler global", ordem de grandeza (650 mil comentários/min).
- LinkedIn Engineering, "Engineering LinkedIn Reactions" — https://www.linkedin.com/blog/engineering/member-customer-experience/engineering-linkedin-reactions — embasa: tráfego de curtidas assimétrico (poucos posts virais), cache em memória para posts quentes.

**Artigos/papers**
- Akhilesh Gupta (LinkedIn), "Streaming a Million Likes/Second: Real-Time Interactions on Live Video" (palestra, InfoQ) — https://www.infoq.com/presentations/linkedin-play-akka-distributed-systems — embasa: conexões longas por SSE, tabela de assinaturas em memória, despachantes que só encaminham aos nós com espectadores, conta 100 curtidas/s × 10 mil espectadores ≈ 1 M/s, ~100 mil conexões por máquina, p90 de ~75 ms, entrega de melhor esforço.
