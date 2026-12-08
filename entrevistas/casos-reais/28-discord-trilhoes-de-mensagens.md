---
categoria: casos-reais
slug: discord-trilhoes-de-mensagens
titulo: "Como o Discord armazena trilhões de mensagens"
empresa: "Discord"
ano: 2023
dificuldade: senior
frequencia: alta
atlas: [banco-de-dados/16-particionamento, banco-de-dados/18-sharding, escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado]
---

# Como o Discord armazena trilhões de mensagens

## Contexto e escala

O Discord é uma plataforma de chat por voz e texto organizada em servidores e canais. O post de 2023 ("How Discord Stores Trillions of Messages") conta a evolução do armazenamento de mensagens. Em 2015, o Discord nasceu em menos de dois meses, em um único conjunto de réplicas de MongoDB. Por volta de novembro de 2015 chegou a 100 milhões de mensagens e a latência ficou imprevisível, porque dados e índices passaram da memória. Foi para o Cassandra (banco NoSQL de colunas largas, com escala linear e failover automático).

Em 2017 (post anterior do Discord), eram 12 nós Cassandra com fator de replicação 3 guardando bilhões de mensagens, com cerca de 1 TB comprimido por nó, e o volume passava de 120 milhões de mensagens por dia. No início de 2022 eram 177 nós guardando trilhões de mensagens. O post de 2023 não dá o total exato.

## O problema

Três dores se acumularam no cluster de 177 nós:

- **Partições quentes (hot partitions).** As mensagens são particionadas por canal mais um bucket de tempo. Muito tráfego em um mesmo par canal-bucket (um canal grande, uma conversa viral) sobrecarrega os nós que o guardam. Como leituras e escritas usam consistência de quórum, um nó lento prejudica também consultas de outras partições, e a latência se espalha.
- **Compactação atrasada.** O cluster frequentemente ficava atrás nas compactações, o que encarece leituras e causa latência em cascata. A operação virou uma "dança de gossip": retirar nós da rotação para compactar e devolvê-los para receber hints até zerar o atraso.
- **Pausas de GC da JVM.** Exigiam ajuste pesado; algumas pausas seguidas eram longas o bastante para um operador reiniciar o nó à mão. O post não informa duração.

## Por que a solução óbvia falhou

**Solução óbvia 1: só adicionar nós.** Em 5 anos o cluster foi de 12 para 177 nós. Mais nós não eliminam a partição quente (ela vive em poucos nós) nem os problemas de GC e compactação, que são do próprio banco.

**Solução óbvia 2: deixar as consultas concorrerem sem limite na partição.** O post diz que concorrência sem limite em uma partição quente fez a latência das consultas seguintes crescer: cada leitura repetida da mesma linha vira mais uma consulta ao banco.

**Solução óbvia 3: migrar de banco sem tratar o tráfego.** O post descreve a camada de serviços de dados que reduziu os picos de tráfego mas "não eliminou" as partições quentes no Cassandra. Foi preciso trocar o banco (para ScyllaDB; que o fim das pausas de GC da JVM tenha pesado na troca é **inferência** minha, o post não detalha) e também a camada em volta.

## Solução recomendada

O que o Discord fez, em três partes:

**1. Serviços de dados em Rust entre a API e o banco.** Um serviço intermediário por tipo de dado, com aproximadamente um endpoint gRPC por consulta de banco e sem lógica de negócio. Duas técnicas:

- **Coalescência de requisições.** Se várias requisições concorrentes pedem a mesma linha, só uma consulta vai ao banco: a primeira dispara uma tarefa de trabalho e as seguintes se inscrevem no resultado.
- **Roteamento por hash consistente.** Para mensagens, a chave de roteamento é o ID do canal; pedidos do mesmo canal chegam à mesma instância do serviço, o que torna a coalescência muito mais eficaz.

**2. Troca do banco para ScyllaDB.** Em 2020 todos os bancos, menos o de mensagens, já estavam no ScyllaDB. O migrador original (Spark) estimava 3 meses; o Discord escreveu em uma tarde um migrador em Rust, reaproveitando a biblioteca dos serviços de dados, e a estimativa caiu para 9 dias. Pico de 3,2 milhões de mensagens por segundo. A migração parou em 99,9999% porque os últimos intervalos de tokens tinham grandes intervalos de tombstones que nunca haviam sido compactados no Cassandra; compactá-los terminou o trabalho. Validação: um pequeno percentual das leituras ia aos dois bancos e os resultados eram comparados. Virada em maio de 2022.

**3. Modelo de dados mantido.** A chave continua `((channel_id, bucket), message_id)`, com `message_id` Snowflake (ordenável por tempo) e bucket de cerca de 10 dias, desenho de 2017 para manter partições abaixo de aproximadamente 100 MB.

```mermaid
flowchart LR
    API[API monolito] -->|gRPC por channel_id| R[Roteamento por<br/>hash consistente]
    R --> S1[Serviço de dados<br/>instância A]
    R --> S2[Serviço de dados<br/>instância B]
    S1 --> C{Já há consulta<br/>em andamento<br/>para esta linha?}
    C -->|sim| W[Inscreve-se<br/>no resultado]
    C -->|não| Q[Dispara a consulta<br/>ao ScyllaDB]
    Q --> DB[(ScyllaDB<br/>72 nós)]
    W --> OUT[Resposta a todos<br/>os solicitantes]
    Q --> OUT
```

## Resultados

Segundo o post: de 177 nós Cassandra para 72 nós ScyllaDB, cada um com 9 TB de disco (a média era 4 TB por nó Cassandra). Latência p99 de leitura de histórico: de 40 a 125 ms para 15 ms. Latência p99 de inserção: de 5 a 70 ms para estáveis 5 ms. O post não separa quanto do ganho vem do ScyllaDB e quanto dos serviços de dados em Rust; atribuir o ganho só à troca de banco é **inferência** sem respaldo na fonte. Tampouco traz o número de incidentes de partição quente.

## Lição reaproveitável

**Padrão:** proteja o banco com uma camada que coalesce requisições idênticas e roteie pela mesma chave de partição. Se pedidos da mesma chave sempre chegam à mesma instância, a coalescência em memória funciona sem coordenação. Isso reduz a carga de leituras repetidas em chave quente sem cache externo nem invalidação. Segunda lição: migração de dados com risco se faz com validação por leitura dupla, migrador próprio e etapa final dos casos difíceis (aqui, tombstones).

**Quando aplicar:** leituras muito concentradas em poucas chaves (canal grande, produto viral), banco com latência de cauda sensível a partição quente, necessidade de migrar o banco sem mudar o modelo de dados.

**Quando não aplicar:** carga uniforme e baixa (a camada extra só soma um salto de rede); dados que mudam entre a primeira requisição e as inscritas na coalescência e exigem leitura estritamente atual (a coalescência junta só requisições concorrentes, então o risco é pequeno, mas cabe avaliar). Também não se justifica migrar de banco quando o problema é só de modelagem de partição, que se resolve mais barato com bucket menor ou outra chave.

## Como usar numa entrevista

Cite em: "projete um sistema de chat / armazenamento de mensagens", "como lidar com hot partition ou hot key", "como migrar um banco com bilhões de linhas sem parar" e "por que o p99 do banco explodiu".

Frase pronta: "Eu particionaria as mensagens por canal mais um bucket de tempo, como o Discord, e protegeria o banco com um serviço que coalesce leituras concorrentes da mesma linha e roteia por channel_id com hash consistente, para a mesma instância ver todos os pedidos do canal. Para a migração, leitura dupla para comparar e um migrador próprio. O Discord foi de 177 nós Cassandra para 72 ScyllaDB e o p99 de leitura caiu de 40-125 ms para 15 ms."

Aprofundamentos prováveis: por que bucket de tempo e quais os riscos (canal quente num bucket só); como a coalescência lida com timeout e erro (o post não detalha); como ordenar mensagens (Snowflake).

## Ligações com o Atlas

- [Particionamento](../../assuntos/banco-de-dados/16-particionamento.md): chave de partição composta por canal e bucket de tempo e o risco de partição quente.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): distribuição de dados entre nós e o custo de uma chave mal escolhida.
- [Latência, percentis e cauda](../../assuntos/escalabilidade-e-performance/02-latencia-percentis-e-cauda.md): por que o p99 importa e como um nó lento contamina a cauda.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): a coalescência de requisições como defesa contra rajada na mesma chave.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): rotear por canal para a mesma instância.
- [Coexistência e migração de dados do legado](../../assuntos/integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado.md): leitura dupla e validação ao trocar de armazenamento.
- Perguntas relacionadas: [Chat em tempo real](../system-design/04-chat-em-tempo-real.md), [Sharding vs replicação](../conceituais/05-sharding-vs-replicacao.md), [Cache stampede após expiração](../incidentes/04-cache-stampede-apos-expiracao.md).

## Referências

**Blogs**
- Discord, *How Discord Stores Trillions of Messages* (2023) — https://discord.com/blog/how-discord-stores-trillions-of-messages — embasa: 177 nós Cassandra, 72 nós ScyllaDB, p99 antes e depois, partições quentes, serviços de dados em Rust, coalescência, roteamento por canal e detalhes da migração (fonte primária da empresa)
- Discord, *How Discord Stores Billions of Messages* (2017) — https://discord.com/blog/how-discord-stores-billions-of-messages — embasa: MongoDB em 2015, escolha do Cassandra, chave `((channel_id, bucket), message_id)`, bucket de cerca de 10 dias, 12 nós e mais de 120 milhões de mensagens por dia (fonte primária da empresa)

**Sites/guias de referência**
- Apache Cassandra, *Overview* (arquitetura) — https://cassandra.apache.org/doc/latest/cassandra/architecture/overview.html — embasa: papel da chave de partição na localização das linhas e chave primária composta por partição mais colunas de clustering
