---
categoria: casos-reais
slug: uber-schemaless-mysql
titulo: "Schemaless: datastore do Uber sobre MySQL"
empresa: "Uber"
ano: 2016
dificuldade: staff
frequencia: alta
atlas: [banco-de-dados/18-sharding, banco-de-dados/09-indices, banco-de-dados/06-desnormalizacao-consciente, banco-de-dados/23-cdc-captura-de-mudancas, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas, mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, arquitetura-e-estilos/16-event-sourcing/01-eventos-fluxos-e-reidratacao]
---

# Schemaless: datastore do Uber sobre MySQL

## Contexto e escala

O Uber, plataforma de transporte por aplicativo, publicou em janeiro de 2016 (Jakob Holdgaard Thomsen, engenharia do Uber) a primeira de três partes sobre o **Schemaless**, o datastore que construiu para guardar dados de viagens. No início de 2014, o crescimento das viagens esgotava o espaço do banco; a equipe concluiu que a infraestrutura falharia até o fim do ano porque o Postgres não comportava dados de viagens suficientes. A parte 2 informa que o sistema está em produção desde outubro de 2014.

Os textos não trazem volume de dados, número de nós ou QPS: as únicas medidas são a defasagem entre célula e índice (bem abaixo de 20 ms) e parâmetros do desenho (por exemplo, 4096 shards).

## O problema

O armazenamento de viagens precisava de cinco propriedades, segundo o post:

1. **Escala linear**: adicionar servidores devia aumentar o armazenamento e reduzir latências. O Postgres não tinha essa propriedade.
2. **Disponibilidade de escrita** acima de *read-your-writes*.
3. **Notificação de dependentes**: cobrança, analytics e outros passos disparados por mudanças nos dados. O sistema de eventos de então, sobre Kafka 0.7, não rodava sem perder mensagens.
4. **Índices secundários**, como no Postgres, para buscar viagens por outros campos.
5. **Confiança operacional**: o dado é crítico e a equipe precisava saber consertar o sistema rápido.

O Redis, usado como buffer, também falhava: quando a escrita no Postgres falhava, a viagem ficava no Redis e era reenviada depois, mas enquanto estava ali não podia ser lida do Postgres, o que afetava a cobrança. O mecanismo deixou de escalar.

## Por que a solução óbvia falhou

**Solução óbvia: adotar um NoSQL pronto** (Cassandra, Riak, MongoDB foram avaliados). O post conclui que nenhum atendia aos requisitos no prazo:

- todos escalam linearmente, mas só alguns aceitam escritas durante failover;
- nenhum tinha notificação nativa de mudanças, que ficaria na aplicação;
- índices em campos de muitos valores ficam lentos, porque as consultas viram *scatter-gather* em todos os nós;
- a decisão final pesou a confiança operacional e a experiência prévia da equipe.

O próprio post registra que Cassandra e Riak foram depois adotados com sucesso em outras áreas do Uber: a decisão foi sobre aquele prazo e aquele time, não sobre a qualidade desses sistemas.

A outra opção, continuar com Postgres e escalar, esbarrava no item 1 acima.

## Solução recomendada

O Uber construiu uma camada de armazenamento chave-valor sobre **MySQL shardeado e append-only**, inspirada no design do FriendFeed e no foco operacional do Pinterest, com quatro peças.

**1. Modelo de dados.** Um mapa persistente, esparso, de três dimensões, semelhante ao Bigtable. A unidade é a **célula**, um blob JSON imutável identificado por:

- **row key**: um UUID (comparável a uma chave primária);
- **column name**: string definida pela aplicação;
- **ref key**: inteiro de versão. Atualizar é gravar uma nova célula com ref key maior; vale a de maior ref key.

Não há schema imposto; colunas agrupam o que muda junto. Exemplo do post: uma viagem tem colunas BASE (dados básicos, escritos uma vez), STATUS (uma célula por tentativa de cobrança), NOTES e FARE ADJUSTMENTS, separadas para evitar *data races* e escrever menos a cada atualização.

**2. Armazenamento e escrita (parte 2).** Número fixo de shards (tipicamente 4096), mapeados a clusters de storage; cada cluster tem um master e dois minions em datacenters diferentes, com replicação assíncrona do MySQL. Cada shard é um banco MySQL com uma tabela de células e uma tabela por índice secundário. **Escritas com buffer**: como a replicação assíncrona pode perder uma escrita se o master cair antes de replicar, o worker grava primeiro num cluster secundário (tabela de buffer) e depois no primário; o cliente só recebe sucesso se ambas funcionarem; um job remove do buffer quando a célula aparece nas réplicas do primário. Isso garante o dado em pelo menos dois hosts de clusters diferentes. A idempotência vem da tripla (row key, column name, ref key): duplicatas são rejeitadas.

**3. Triggers.** Como as células são imutáveis, o conjunto delas é um log de mudanças. Cada shard tem ordem total (pelo `added_id` autoincrementado), e assinantes leem o shard nessa ordem. Exemplo do post: a escrita da coluna BASE aciona o serviço de cobrança, que tenta cobrar o cartão e grava o resultado na coluna STATUS. Efeito: o Schemaless funciona como barramento de eventos assíncrono. Pelo que o post descreve, a posição de leitura de cada assinante é o `added_id` (o termo "offset" não aparece; a equivalência com offset de log é **inferência**).

**4. Índices secundários.** Definidos sobre campos dos JSONs, ficam no shard escolhido por um **campo de shard** obrigatório, de modo que a consulta vai a um único shard. Podem conter dados desnormalizados (trocar armazenamento por velocidade). O exemplo é o `driver_partner_index`, com `driver_partner_uuid` como campo de shard, que desnormaliza data de criação e cidade para listar viagens de um motorista numa cidade e período. Índice e célula ficam em shards diferentes e não atualizam na mesma transação: são **eventualmente consistentes**, com defasagem típica bem abaixo de 20 ms, porque consistência forte exigiria 2PC.

```mermaid
flowchart LR
    C[Cliente] --> W[Worker node]
    W -->|1. grava primeiro| B[(Cluster secundário<br/>tabela de buffer)]
    W -->|2. grava| P[(Master do cluster primário<br/>tabela de células)]
    P -->|replicação assíncrona| M[(Minions em outros datacenters)]
    B -.->|job remove do buffer<br/>quando a célula chega aos minions| M
    P -->|ordem por added_id| T[Triggers: cobrança, analytics]
    P -.->|atualização assíncrona, mecanismo não detalhado no post| I[(Índice secundário<br/>no shard do campo de shard)]
```

## Resultados

- Sistema em produção desde outubro de 2014 e usado para os dados de viagens, segundo as duas partes.
- O post **não traz** ganhos medidos de latência, vazão ou volume. O único número é a defasagem típica célula-índice, bem abaixo de 20 ms.
- O post afirma que o campo de shard hoje precisa ser imutável e que o grupo estuda torná-lo mutável; campos de baixa cardinalidade (status) são prejudiciais ao armazenamento e IDs de cidade são subótimos.

## Lição reaproveitável

Padrão: **log imutável de versões + sharding por chave de alta cardinalidade + índices derivados assíncronos**.

- Escrever sempre uma nova versão (append-only) dá idempotência, histórico e um log que outros serviços consomem, sem mudar o banco por baixo.
- A chave de shard precisa ser imutável e bem distribuída; UUID é o ideal.
- Índices secundários globais custam: ou coordenar transação distribuída, ou aceitar índice eventualmente consistente.
- Sem produto que atenda, montar sobre um componente que a equipe domina (MySQL) pode ser mais seguro que adotar um sistema desconhecido.

**Quando aplicar:** dados naturalmente em forma de eventos ou versões, escrita mais importante que leitura imediata, vários consumidores derivados.

**Quando não aplicar:** construir o seu só se produtos existentes não atenderem de fato (hoje há muitas opções gerenciadas de KV e documentos; avaliação minha, não do post). Também não serve quando se exige leitura forte de índice logo após a escrita (**inferência**: o post aceita esse custo como trade-off, não o contorna).

## Como usar numa entrevista

Cite em: "projete um key-value store", "como escalar um banco que não cresce mais", "como construir índices secundários em dados shardeados", "como notificar sistemas dependentes de mudanças em dados", "build vs buy de banco".

Frase pronta: "Eu guardaria cada mudança como célula imutável com versão, num MySQL shardeado por UUID, e derivaria os índices de forma assíncrona. O Uber fez isso no Schemaless: escrita primeiro num buffer em outro cluster, depois no primário, índices eventualmente consistentes e triggers lendo o log do shard em ordem."

Aprofundamentos prováveis: por que índice eventualmente consistente em vez de 2PC; como evitar perder escrita no failover; idempotência por chave composta; escolha do campo de shard.

## Ligações com o Atlas

- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): campo de shard imutável, distribuição e roteamento.
- [Índices](../../assuntos/banco-de-dados/09-indices.md): índices secundários locais ao shard versus globais.
- [Desnormalização consciente](../../assuntos/banco-de-dados/06-desnormalizacao-consciente.md): dados copiados no índice para evitar consulta extra.
- [CDC](../../assuntos/banco-de-dados/23-cdc-captura-de-mudancas.md): triggers lendo o log de mudanças do shard.
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): defasagem entre célula e índice.
- [Commit atômico e transações distribuídas](../../assuntos/sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas.md): o custo do 2PC que o Uber evitou.
- [Filas versus logs de eventos](../../assuntos/mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos.md): shard como log particionado lido por posição.
- [Eventos, fluxos e reidratação](../../assuntos/arquitetura-e-estilos/16-event-sourcing/01-eventos-fluxos-e-reidratacao.md): versões imutáveis como fonte de estado.
- Perguntas relacionadas: [Key-value store](../system-design/15-key-value-store.md), [SQL vs NoSQL](../conceituais/04-sql-vs-nosql.md).

## Referências

**Artigos/papers**
- Fay Chang et al. (Google), *Bigtable: A Distributed Storage System for Structured Data*, OSDI 2006 — https://research.google.com/archive/bigtable-osdi06.pdf — embasa: a definição de mapa esparso, distribuído, persistente e ordenado, indexado por row key, column key e timestamp, de que o modelo de células do Schemaless é descrito como semelhante

**Blogs**
- Jakob Holdgaard Thomsen (Uber Engineering), *Schemaless, parte 1: datastore do Uber sobre MySQL*, 2016 — https://www.uber.com/blog/schemaless-part-one-mysql-datastore/ — embasa: motivação, requisitos, alternativas avaliadas, modelo de células, campo de shard, triggers e índices (fonte primária da empresa)
- Uber Engineering, *Schemaless, parte 2: a arquitetura* — https://www.uber.com/blog/schemaless-part-two-architecture/ — embasa: 4096 shards, master e dois minions, buffered writes, tabela de células e `added_id` (fonte primária da empresa)
