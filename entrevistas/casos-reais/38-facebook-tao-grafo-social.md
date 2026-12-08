---
categoria: casos-reais
slug: facebook-tao-grafo-social
titulo: "TAO: o armazenamento de grafo do Facebook"
empresa: "Facebook"
ano: 2013
dificuldade: staff
frequencia: alta
atlas: [apis-e-contratos/05-apis-de-consulta-em-grafo, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/18-sharding, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/20-cache-distribuido, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes]
---

# TAO: o armazenamento de grafo do Facebook

## Contexto e escala

O Facebook modela quase tudo como um grafo social: pessoas, páginas, fotos, check-ins e comentários são nós; amizades, curtidas, "marcado em" e "comentou em" são arestas. Cada página renderizada consulta centenas ou milhares desses itens e precisa ficar pronta em "algumas centenas de milissegundos" (post de engenharia do Facebook, 2013).

Números de escala da fonte: mais de 1 bilhão de usuários ativos; TAO atende mais de 1 bilhão de leituras por segundo e milhões de escritas por segundo, com milhares de tipos de dados; os dados ficam em centenas de milhares de shards. O paper (USENIX ATC 2013) acrescenta: milhares de máquinas, vários petabytes de dados e várias regiões geográficas.

Antes do TAO, a pilha era PHP, MySQL como armazenamento persistente e memcache como cache "lookaside" (o cliente consulta o cache, em caso de falta consulta o banco e grava o resultado no cache). O memcache entrou nos servidores web em 2005; em 2007 criou-se uma API de objetos e associações em PHP por cima dele; o projeto TAO começou em 2009 (post do Facebook).

## O problema

O grafo social tem um padrão de acesso muito particular, e a combinação MySQL + memcache lidava mal com ele:

1. **Listas de arestas.** Quase toda consulta é "as N arestas mais recentes de tipo X saindo do nó Y" (as 50 últimas curtidas, os últimos comentários). O dado é majoritariamente antigo, mas as consultas miram o recente.
2. **Muitas consultas sobre relações que não existem.** "Este usuário curtiu esta história?" quase sempre dá falso, e a resposta negativa também precisa ser rápida.
3. **Consistência entre regiões.** O MySQL replicava de forma assíncrona entre regiões; um usuário que escrevia e logo lia na região-réplica podia não ver a própria escrita.
4. **Dois modelos de dados para o engenheiro de produto** (tabelas SQL e pares chave-valor do cache) e mudanças de esquema que exigiam coordenação com quem operava os clusters MySQL.

## Por que a solução óbvia falhou

A solução óbvia era a que já existia: **memcache lookaside em frente ao MySQL, com a lógica de cache nos clientes**. O paper lista os motivos concretos de ela não escalar para o grafo:

- **Lista de arestas num cache chave-valor.** Cada consulta busca a lista inteira, e a alteração de uma única aresta obriga a recarregar a lista inteira. Coordenar atualizações incrementais concorrentes numa lista cacheada exige algo bem mais complexo que um `get`/`set`.
- **Lógica de controle distribuída nos clientes.** Clientes que não conversam entre si multiplicam os modos de falha e tornam difícil evitar o thundering herd (muitos clientes reconstruindo a mesma chave ao mesmo tempo). O memcache também não preenchia o cache sozinho numa falta nem mantinha a consistência; isso ficava a cargo do código de produto.
- **Read-after-write caro entre regiões.** A saída conhecida era marcar chaves "sabidamente velhas" e redirecionar a leitura à região mestre, o que custa viagens entre regiões.
- **Cache de blocos do InnoDB poluído.** Pouca localidade espacial e muitas consultas a arestas inexistentes não combinam com o cache de páginas do banco.

## Solução recomendada

O que o Facebook fez: trocou o cache genérico por **um serviço que implementa o modelo do grafo** (objetos e associações) e coloca a lógica de cache e de consistência dentro dele.

**Modelo e API fixos.** Objeto = nó com ID e tipo. Associação = aresta dirigida (id1, tipo, id2) com um campo de tempo de 32 bits, usado para ordenar e para otimizar o cache. Um tipo de associação pode ter inversa, criada e removida automaticamente. Leituras: consulta pontual (id1, tipo, id2), consulta por intervalo (as arestas de (id1, tipo) por ordem de tempo, com limite), contagem em tempo constante. A API não faz travessias complexas nem interseção de conjuntos no servidor; a interseção é feita pelo cliente com consultas simples. Com a API fixa, o servidor entende a semântica do dado e consegue manter listas de arestas sem recarregá-las inteiras.

**Armazenamento em shards.** O MySQL continua como fonte da verdade, um shard lógico por banco, e todo objeto e toda associação de um shard vivem no mesmo banco (a aresta fica no shard de id1). O cluster de armazenamento e o cluster de cache escalam de forma independente.

**Cache em duas camadas por região.** *Seguidores* (followers) atendem os clientes; numa falta, perguntam ao *líder* (leader) do shard. O líder é o único que fala com o MySQL da região para aquele shard, serializa as escritas concorrentes e envia invalidações e *refills* aos seguidores. Como um só líder cuida de cada shard, ele também protege o banco de thundering herds. Escritas passam seguidor → líder → banco; o seguidor que originou a escrita é atualizado na resposta, e os demais por mensagem assíncrona.

**Várias regiões.** Cada shard tem uma região mestre. Seguidores e líderes das outras regiões leem do MySQL local (réplica) e encaminham as escritas ao líder da região mestre. As mensagens de invalidação viajam no próprio fluxo de replicação do MySQL, de modo que o cache só é invalidado depois que a réplica recebeu o dado. O paper justifica a topologia mestre/escravo com um número: as faltas de cache dos seguidores são 25 vezes mais frequentes que as escritas, então vale mandar escritas ao mestre e servir as faltas localmente.

**Consistência.** Padrão: eventual (escolha por desempenho e pelo teorema CAP). Em operação normal, read-after-write para clientes que compartilham um cache. Casos que exigem mais (autenticação, por exemplo) podem fazer uma "leitura crítica" que vai ao mestre.

```mermaid
flowchart LR
    C[Cliente web] --> F[Seguidor<br/>cache regional]
    F -- hit --> C
    F -- miss ou escrita --> L[Líder do shard<br/>cache + serialização]
    L --> DB[(MySQL da região)]
    L -. invalidação / refill .-> F2[Outros seguidores]
    DB -. replicação MySQL<br/>carrega as invalidações .-> DB2[(MySQL região escrava)]
    L2[Líder região escrava] -- escrita encaminhada --> L
    DB2 --> L2
    L2 --> F3[Seguidores região escrava]
```

Detalhes que o paper dá e que aparecem em perguntas de aprofundamento: uma entrada negativa de cache ("não existe aresta") ocupa só 10 bytes e permite manter cerca de 20% mais itens em cache; objetos muito quentes são tratados com clonagem de shard (várias seguidoras servem o mesmo shard) e controle de requisições; objetos com mais de 6.000 associações exigem cuidado nas consultas; a escrita da aresta e da sua inversa envolve dois shards, e uma falha entre as duas deixa uma "aresta pendurada" agendada para reparo.

## Resultados

Da fonte primária (post do Facebook, 2013): mais de 1 bilhão de leituras por segundo e milhões de escritas por segundo. O post não traz benchmarks de latência nem taxa de acerto; remete ao paper.

Do paper (ATC 2013), medições em produção:

- Carga: 99,8% das requisições são leituras e 0,2% escritas.
- Taxa de acerto de leitura nos seguidores: 96,4%.
- Latência de escrita medida entre duas regiões a 58,1 ms de RTT: média de 12,1 ms na região do mestre e 74,4 ms (58,1 + 16,3) na região remota.
- Atraso da replicação: menos de 1 s em 85% das janelas medidas, menos de 3 s em 99% e menos de 10 s em 99,8%.
- Latência de leitura vista pelo cliente: mediana de cerca de 1 ms em acerto e de 5 a 8 ms em falta (a média em falta chega a 75 ms em `obj get`), conforme a tabela de latências do paper.

## Lição reaproveitável

Padrão: **quando o padrão de acesso é restrito e conhecido, trocar o cache genérico por um serviço com API fixa e mover a lógica de cache e consistência para dentro dele**.

1. Uma API estreita (consultas por id, por intervalo, contagem) deixa o servidor entender a estrutura do dado: atualiza listas parcialmente, cacheia ausências, mantém inversas.
2. Cache em duas camadas, com um líder por shard, transforma "N clientes reconstruindo a mesma chave" em "um líder falando com o banco".
3. Carregar a invalidação no fluxo de replicação do banco dá consistência entre cache e réplica sem relógio nem coordenação extra.

**Quando aplicar:** leitura de ordem 100 a 1 sobre escrita, dado naturalmente em grafo ou em listas ordenadas por tempo, tolerância a eventual consistência, volume em que o cache client-side vira fonte de bugs e herds.

**Quando não aplicar:** tráfego pequeno (um cache lookaside simples com lease basta); consultas de grafo arbitrárias (travessias, caminhos, interseções pesadas pedem outro tipo de motor, e o próprio TAO empurra isso para o cliente); dado que exige consistência forte em todas as leituras. Construir um serviço próprio só compensa em escala em que o custo de operar o serviço é menor que o custo dos incidentes de cache.

## Como usar numa entrevista

Cite em: "projete o feed / grafo social / quem curtiu o quê", "projete um sistema de amizades e seguidores", "como escalar leituras com cache sem deixar o banco cair", "cache em várias regiões" e "read-your-writes em réplicas".

Frase pronta: "Eu não deixaria cada cliente falar direto com o cache e o banco: no TAO, o Facebook pôs entre eles um serviço com API de objetos e associações, cache em duas camadas e um líder por shard, que serializa escritas, protege o banco do thundering herd e entrega a invalidação junto com a replicação do MySQL. Com 99,8% de leituras e 96,4% de acerto, isso sustenta bilhões de leituras por segundo com consistência eventual."

O entrevistador pode puxar: como garantir que o usuário veja a própria escrita numa região escrava (o seguidor local é atualizado na resposta; leitura crítica vai ao mestre); o que acontece se o líder cair (seguidores leem direto do banco, com degradação); como modelar a aresta inversa em dois shards (escrita em duas etapas, reparo de arestas penduradas).

## Ligações com o Atlas

- [APIs de consulta em grafo](../../assuntos/apis-e-contratos/05-apis-de-consulta-em-grafo.md): objetos, associações e consultas limitadas, em contraste com travessias arbitrárias.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): replicação assíncrona e o atraso que o TAO esconde com cache.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): centenas de milhares de shards, cada um num banco.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): o líder como ponto único de reconstrução.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): camadas de cache e clonagem de shard quente.
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): o modelo padrão do TAO e as leituras críticas.
- [Consistência de dados entre regiões](../../assuntos/sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes.md): região mestre por shard e escritas encaminhadas.
- Perguntas relacionadas: [Cache distribuído](../system-design/13-cache-distribuido.md), [Feed de notícias](../system-design/03-feed-de-noticias.md), [Leitura de réplica com dado atrasado](../incidentes/19-leitura-de-replica-com-dado-atrasado.md).

## Referências

**Artigos/papers**
- Nathan Bronson et al., *TAO: Facebook's Distributed Data Store for the Social Graph*, USENIX ATC 2013 — https://www.usenix.org/system/files/conference/atc13/atc13-bronson.pdf — embasa: motivos contra o memcache lookaside, líderes e seguidores, consistência, 96,4% de acerto, latências, atraso de replicação, proporção 99,8%/0,2% (fonte primária da empresa)
- Rajesh Nishtala et al., *Scaling Memcache at Facebook*, NSDI 2013 — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: leases contra thundering herd, que o paper do TAO cita como solução geral para o cache lookaside

**Blogs**
- Facebook Engineering, *TAO: The power of the graph*, 2013 — https://engineering.fb.com/2013/06/25/core-infra/tao-the-power-of-the-graph/ — embasa: história (memcache em 2005, API em 2007, TAO em 2009), escala (1 bilhão de leituras/s, milhões de escritas/s, centenas de milhares de shards) e a arquitetura em alto nível (fonte primária da empresa)
