---
categoria: conceituais
slug: sharding-vs-replicacao
titulo: "Qual a diferença entre sharding (particionamento) e replicação de banco de dados?"
dificuldade: pleno
frequencia: alta
atlas: [banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/18-sharding, banco-de-dados/16-particionamento, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache]
---

# Qual a diferença entre sharding (particionamento) e replicação de banco de dados?

## Pergunta

Qual a diferença entre sharding e replicação? Quando você usaria cada um, e eles se combinam?

## Resposta em 30 segundos

**Replicação** mantém **cópias do mesmo dado** em vários nós: dá disponibilidade (failover), durabilidade e escala de **leitura**, mas não aumenta a capacidade de escrita nem de armazenamento, porque todo nó guarda tudo e toda escrita chega a todos. **Sharding** **divide o dado** em fatias, cada uma em um nó (ou grupo de nós), por uma chave: escala **armazenamento e escrita**, mas não protege sozinho contra falha de um nó (perder um shard é perder aquela fatia) e complica consultas e transações que cruzam shards. São ortogonais e **quase sempre combinados**: cada shard é, ele próprio, um conjunto replicado. Ordem de uso: esgote antes as soluções baratas (índices, cache, réplicas de leitura, máquina maior) e faça sharding quando a escrita ou o volume não couber mais em um nó.

## Solução recomendada

**1. As duas ideias, lado a lado.**

| | Replicação | Sharding |
|---|---|---|
| O que faz | N cópias do mesmo conjunto de dados | Divide o conjunto de dados em K fatias disjuntas |
| Resolve | Disponibilidade, durabilidade, leitura | Volume que não cabe em um nó, escrita alta |
| Escala escrita? | Não (todo nó aplica toda escrita) | Sim (cada shard recebe parte) |
| Escala leitura? | Sim (leitura em réplicas) | Sim (cada shard atende a sua parte) |
| Tolera perda de nó? | Sim, se houver réplica para promover | Não sozinho: precisa de réplicas por shard |
| Custo principal | Atraso de replicação, conflito, failover | Escolha da chave, shard quente, consulta entre shards, resharding |

**2. Replicação: o que vale dizer.**
- **Líder-seguidor** (primário-réplicas): as escritas vão ao líder e se propagam. Serviços gerenciados criam réplicas de leitura com replicação assíncrona, usadas para escalar leitura além de uma instância, servir relatórios e recuperação de desastre (promover a réplica).
- **Síncrona versus assíncrona**: a documentação do PostgreSQL resume bem. Assíncrona: o primário não espera, tem menos latência, mas uma falha dele pode perder escritas recentes. Síncrona: não perde dado em falha do primário, mas o commit espera outros servidores e escrita pesada gera atrasos. Escolha por **RPO** (quanto dado posso perder) versus latência de escrita.
- **Atraso de replicação**: a réplica assíncrona lê dado defasado. Mitigue lendo do líder após escrever (ler as próprias escritas) ou exigindo que a réplica alcance a posição da escrita. É consistência eventual na leitura.
- **Multi-líder e sem líder**: permitem escrever em mais de um nó, mas introduzem conflitos que alguém precisa resolver; o *Primer* lista os riscos: coordenação de escrita, consistência frouxa ou latência maior, e resolução de conflito mais difícil.
- **Failover**: detectar a falha, promover uma réplica e redirecionar clientes. Exige cuidado com perda de escritas não replicadas e com dois líderes ao mesmo tempo.

**3. Sharding: o que vale dizer.**
- **Chave de shard** (*shard key*): campo(s) que determinam onde o dado mora. É a decisão mais difícil de reverter; mudar exige redistribuir (*resharding*), que é caro.
- **Hash versus intervalo** (a documentação do MongoDB compara): por **hash**, a distribuição é uniforme, inclusive para chaves crescentes (timestamp, ID sequencial), mas consultas por faixa viram *broadcast* a todos os shards. Por **intervalo**, faixas contíguas ficam juntas e consultas por faixa são eficientes, mas uma chave ruim concentra carga e dados em poucos shards.
- **Shard quente** (*hot shard*): chave monotônica ou usuário muito ativo concentra escrita em um shard. Mitigue com hash, chave composta ou subdivisão da chave quente.
- **Roteamento**: consulta que inclui a chave vai a um shard (direcionada); sem a chave, vai a todos (*scatter-gather*) e é lenta. No MongoDB o roteador é o `mongos`.
- **Rebalanceamento**: adicionar shards exige mover dados; hash consistente reduz a quantidade movida (*Primer*), e um balanceador migra faixas em segundo plano.
- **Custos**: junções e transações entre shards são difíceis ou proibitivas, a lógica de aplicação e o SQL ficam mais complexos, e a distribuição pode ficar desigual.

**4. Os dois juntos.** O padrão é cada shard ser um conjunto de réplicas: a documentação do MongoDB diz que cada shard deve ser implantado como *replica set* para dar alta disponibilidade à sua fatia. Resultado: `K shards × N réplicas` nós.

```mermaid
flowchart TD
    APP[Aplicação] --> RT[Roteador por chave de shard]
    RT --> S1
    RT --> S2
    RT --> S3
    subgraph S1[Shard 1: usuários A a H]
      L1[(Líder)] --> F1[(Réplica)]
      L1 --> F1b[(Réplica)]
    end
    subgraph S2[Shard 2: usuários I a P]
      L2[(Líder)] --> F2[(Réplica)]
      L2 --> F2b[(Réplica)]
    end
    subgraph S3[Shard 3: usuários Q a Z]
      L3[(Líder)] --> F3[(Réplica)]
      L3 --> F3b[(Réplica)]
    end
```

**5. A ordem de decisão que defendo.** Sharding tem custo permanente de complexidade; só o adote com número que o justifique:
1. Consultas e índices ajustados; cache nas leituras repetidas.
2. Máquina maior (escala vertical), enquanto custo e limites de hardware permitirem.
3. **Réplicas de leitura** se o gargalo é leitura; replicação síncrona ou semissíncrona se o requisito é não perder dado.
4. **Particionamento de tabelas no mesmo nó** (por data, por exemplo) para gerir tabelas grandes e expurgo.
5. **Separação por função** (federação): bancos distintos para usuários, produtos, pedidos, o que reduz tráfego por banco e permite escritas paralelas, sem resolver tabelas gigantes.
6. **Sharding por chave** quando a escrita ou o volume de uma tabela não cabe mais em um nó, com a chave escolhida a partir das consultas dominantes.

## Exemplo

Plataforma com 6 TB de dados de usuários e 30.000 escritas/s no pico. Suponha (hipótese de dimensionamento, não propriedade de produto) que um nó confortável aguenta 1 TB e 8.000 escritas/s.

- **Só réplicas**: cada réplica ainda teria 6 TB e aplicaria as 30.000 escritas/s; o líder continua sendo o gargalo. Replicação não resolve.
- **Sharding**: volume exige ⌈6 / 1⌉ = 6 shards; escrita exige ⌈30.000 / 8.000⌉ = 4 shards. Fica-se com 6, e com folga de 50% para crescimento e picos, cerca de 9 shards: ≈ 0,67 TB e ≈ 3.300 escritas/s por shard.
- **Com réplicas por shard** (1 líder + 2 seguidores): 9 × 3 = 27 nós, e cada shard tolera perder um nó sem perder dado nem disponibilidade.
- **Chave de shard**: `id_usuario` com hash. Consultas por usuário vão a um shard; "todos os usuários de uma cidade" vira *scatter-gather* e é resolvido por um índice secundário ou uma visão derivada, não pela tabela principal.

## Quando usar e quando evitar

- **Replicação**: sempre, em produção, para disponibilidade e durabilidade; réplicas de leitura quando a leitura é o gargalo e a defasagem é tolerável.
- **Sharding**: quando escrita ou armazenamento excede o que um nó (bem ajustado) suporta e a carga tem uma chave natural que distribui bem e aparece na maioria das consultas.
- **Evite sharding precoce**: se uma máquina vertical, cache e réplicas resolvem, o custo de roteamento, resharding e consultas entre shards é desperdício. A própria documentação do MongoDB nota que sharding exige planejamento e manutenção cuidadosos e adiciona complexidade de infraestrutura.
- **Evite** réplica de leitura para ler dado que não tolera defasagem (saldo logo após o depósito) sem a técnica de ler as próprias escritas.
- **Evite** chave de shard de baixa cardinalidade (país, status), de crescimento monotônico sem hash, ou ausente nas consultas mais frequentes.

## Pegadinhas

- **"Replicação escala escrita"**: não. Em líder único, a escrita é do tamanho do líder; réplicas só ajudam a leitura. Escalar escrita exige particionar (ou multi-líder, com conflitos).
- **"Sharding dá alta disponibilidade"**: não sozinho. Sem réplicas, perder um shard é indisponibilizar parte dos dados.
- **Nomes diferentes para a mesma ideia.** A documentação do PostgreSQL chama de "data partitioning" o que a indústria chama de sharding; "partição" também designa a divisão dentro de um nó. Cheque se a conversa é sobre dividir **entre** nós ou **dentro** de um.
- **Leitura em réplica assíncrona pode ser velha**, e promover uma réplica pode perder as últimas escritas.
- **Chave monotônica sem hash** (ID autoincremental, timestamp) manda toda a escrita nova para um shard só.
- **Consulta sem a chave de shard** vira *broadcast* e piora com o número de shards; mais shards não melhoram essas consultas.
- **Transações entre shards** exigem commit distribuído ou sagas; desenhe os limites de transação para ficarem dentro de um shard.
- **Resharding é caro** (migração de dados, espaço extra, impacto em desempenho): planeje o número de fatias lógicas com folga e pense em como crescer.
- **Réplica não é backup.** Uma exclusão ou corrupção se replica; backup e retenção são outra camada.

## Follow-ups do entrevistador

- **Como escolher a chave de shard?** → Alta cardinalidade, distribuição uniforme de dados e carga, presente nas consultas dominantes; hash para distribuir, intervalo se faixas são centrais, e atenção a chaves monotônicas.
- **O que é um shard quente e como resolver?** → Um shard que recebe desproporção de carga (usuário famoso, chave crescente). Hash ou chave composta, subdividir a chave quente e cache na frente.
- **Como adicionar um shard sem derrubar o sistema?** → Muitas fatias lógicas mapeadas a poucos nós, migração em segundo plano por faixa, hash consistente para mover só uma fração dos dados, e dupla leitura durante a transição.
- **Como fazer uma consulta que cruza shards?** → Evitar pelo desenho; senão scatter-gather com agregação no roteador, índice secundário global ou cópia derivada para a consulta (CQRS).
- **Replicação síncrona ou assíncrona?** → Pelo RPO: zero perda aceitável pede síncrona (ou semissíncrona) com custo de latência; tolerância a perder segundos pede assíncrona, mais rápida. Muitos usam síncrona para uma réplica e assíncrona para as demais.
- **Como lidar com atraso de replicação na aplicação?** → Ler do líder após escrever, token de posição, ou aceitar a defasagem em telas que toleram.
- **Federação é sharding?** → Não: divide por função (bancos de usuários, produtos), não por fatias do mesmo conjunto; reduz carga por banco, mas não resolve uma tabela enorme.

## Ligações com o Atlas

- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): líder-seguidor, síncrono e assíncrono, defasagem e promoção.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): chave de shard, roteamento, rebalanceamento e custos.
- [Particionamento](../../assuntos/banco-de-dados/16-particionamento.md): divisão de tabelas dentro de um nó, por faixa, lista ou hash.
- [Quóruns](../../assuntos/sistemas-distribuidos-e-consistencia/09-quoruns.md): consistência e disponibilidade em replicação sem líder.
- [Conflitos em replicação multi-líder e sem líder](../../assuntos/sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider.md): o preço de aceitar escrita em mais de um nó.
- [CAP e PACELC](../../assuntos/sistemas-distribuidos-e-consistencia/05-cap-e-pacelc.md): latência versus consistência na replicação.
- [Detecção de falhas e failover](../../assuntos/resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover.md): como promover uma réplica sem perder dados nem criar dois líderes.
- [Fundamentos e camadas de cache](../../assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md): a alternativa barata antes de replicar ou particionar.

## Referências

**Livros**
- Martin Kleppmann, *Designing Data-Intensive Applications* (partes sobre replicação e particionamento) — https://dataintensive.net/ — embasa: livro de referência do tema (a página consultada só descreve o livro; os detalhes citados acima vêm das fontes seguintes).

**Sites/guias de referência**
- PostgreSQL, documentação "High Availability, Load Balancing, and Replication" — https://www.postgresql.org/docs/current/different-replication-solutions.html — embasa: comparação de soluções de replicação, síncrona versus assíncrona, multimaster e "data partitioning" entre servidores.
- Amazon Web Services, documentação de réplicas de leitura do RDS — https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ReadRepl.html — embasa: réplica de leitura como cópia somente leitura com replicação assíncrona, casos de uso (escalar leitura, relatórios, recuperação de desastre) e dados possivelmente defasados.
- MongoDB, documentação "Sharding" — https://www.mongodb.com/docs/manual/sharding/ — embasa: escala vertical versus horizontal, shards como replica sets, chave de shard, hash versus intervalo, roteador, balanceador e custo de resharding.
- Donne Martin, *System Design Primer* (seção "Replication, federation, and sharding") — https://github.com/donnemartin/system-design-primer — embasa: replicação mestre-escravo e mestre-mestre, federação, sharding e suas desvantagens.
