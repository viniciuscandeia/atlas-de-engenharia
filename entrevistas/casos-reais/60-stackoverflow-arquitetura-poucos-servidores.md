---
categoria: casos-reais
slug: stackoverflow-arquitetura-poucos-servidores
titulo: "Stack Overflow: escalar com poucos servidores, cache L1/L2 e monolito multi-tenant"
empresa: "Stack Overflow"
ano: 2016
dificuldade: pleno
frequencia: media
atlas: [escalabilidade-e-performance/11-escala-vertical-e-horizontal, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/20-cache-distribuido, arquitetura-e-estilos/07-monolito-modular, multi-tenancy/01-fundamentos-e-modelos-de-tenancy, componentes-comuns-de-produto/06-fundamentos-de-busca-textual]
---

# Stack Overflow: escalar com poucos servidores, cache L1/L2 e monolito multi-tenant

## Contexto e escala

O Stack Overflow, site de perguntas e respostas de programação, teve sua arquitetura descrita por Nick Craver, engenheiro da empresa na época, em 17/02/2016 (edição 2016). A fonte é o blog pessoal dele, não o blog corporativo. Dados do dia 09/02/2016, segundo o post:

- 209.420.973 requisições HTTP ao balanceador; 66.294.789 carregamentos de página; 1,24 TB de tráfego HTTP enviado.
- 504.816.843 consultas SQL originadas de requisições HTTP; 5.831.683.114 hits no Redis; 17.158.874 buscas no Elasticsearch; 3.661.134 requisições ao Tag Engine.
- Renderização média: 22,71 ms na página de pergunta (49.180.275 renders; 19,12 ms dentro do ASP.NET) e 11,80 ms na home.

Hardware: 9 servidores web IIS primários (mais 2 de dev/meta), 4 servidores Microsoft SQL Server, 2 Redis principais (mestre e réplica) mais 2 dedicados a machine learning, 3 servidores do Tag Engine, 3 nós de Elasticsearch por cluster, 4 balanceadores HAProxy. Tudo redundante, e os serviços são duplicados num data center no Colorado.

## O problema

Servir um site de leitura intensa e alto tráfego mantendo páginas rápidas. O post trata desempenho como funcionalidade ("performance is still a feature"). Os desafios concretos: o banco SQL é o recurso caro (a busca textual no SQL consumiria CPU do banco), listas de perguntas por tag são caras de montar, e vários servidores web precisam compartilhar cache sem ir ao banco a cada requisição.

## Por que a solução óbvia falhou

O post não relata uma tentativa fracassada de microsserviços; contraste com isso é **inferência** nossa a partir do que a fonte descreve. As "soluções óbvias" que a arquitetura evita, com o motivo dado ou deduzido:

- **Full-text no SQL Server:** o post explica a troca para Elasticsearch por escalabilidade melhor e custo menor, já que CPU de SQL é cara, e pela necessidade de busca entre vários índices. O Solr foi descartado porque, na época da decisão, não suportava busca entre muitos índices pela rede.
- **Um serviço ou instalação por site da rede:** a aplicação Q&A é multi-tenant, e uma só aplicação atende todos os sites. O autor afirma que a rede inteira poderia rodar de um único application pool em um único servidor. Menos deploys, menos capacidade ociosa (**inferência**).
- **Cache só local ou só Redis:** só local deixa cada servidor com cache frio e valores divergentes; só Redis paga uma ida à rede a cada leitura. O post de 2019 do mesmo autor quantifica: RAM local custa cerca de 100 ns, Redis na LAN cerca de 0,17 ms de ida e volta (0,2 a 0,5 ms no total para valores pequenos), ou 2.000 a 5.000 vezes mais lento que a memória local, e uma página de ~18 a 20 ms faz várias chamadas.
- **Escalar para fora a qualquer custo:** o post não discute escala vertical contra horizontal de forma explícita; mostra servidores superdimensionados para folga e builds rolantes e máquinas grandes (SQL com muita RAM e SSD PCIe, Elasticsearch "beefier than average"). A conclusão de que a empresa prefere poucas máquinas fortes é **inferência**.

## Solução recomendada

O que a empresa descreve:

1. **Um aplicativo multi-tenant** para todo o Q&A; Careers, API v2 e API móvel são aplicativos separados.
2. **Cache em duas camadas.** L1: cache HTTP em memória em cada servidor web, com chave por prefixo do site. L2: Redis, com chave por ID do banco do site; valores serializados em Protobuf. Em miss nas duas camadas, o servidor busca na origem e grava em ambas; os demais servidores acham o valor no L2.
3. **Invalidação por pub/sub do Redis.** Um servidor publica e todos os assinantes recebem; serve para limpar os L1 dos outros servidores web depois de uma remoção. O post de 2019 detalha o protocolo: primeiro apaga ou substitui a chave no Redis, depois publica o nome da chave num canal de purga; a ordem importa, porque inverter criaria uma corrida. O valor novo não é empurrado: cada servidor relê do Redis se precisar. O mesmo texto descreve proteção contra stampede: um lock por chave por servidor garante uma única busca, e serve-se valor antigo enquanto se renova em segundo plano (ex.: "cache por 60 s, servir stale por 5 min").
4. **Tag Engine:** serviço próprio, em 3 servidores (não 9), que mantém em memória as listas de perguntas por tag e as atualiza a cada 2 minutos carregando do SQL as mudanças; atende `/questions/tagged/...` e todo o matching fora de `/search`.
5. **Elasticsearch** para `/search`, perguntas relacionadas e sugestões ao perguntar; um índice por site; indexação incremental comparando o `ROWVERSION` do SQL com um documento de "última posição" no Elastic.

```mermaid
flowchart LR
    U[Usuário] --> H[HAProxy]
    H --> W1[Web 1<br/>cache L1 local]
    H --> W2[Web 2<br/>cache L1 local]
    W1 -- miss no L1 --> R[(Redis L2<br/>mestre + réplica)]
    W2 -- miss no L1 --> R
    R -- miss --> S[(SQL Server)]
    W1 -- "1. DEL/replace chave<br/>2. PUBLISH nome da chave" --> R
    R -. "pub/sub: purga L1" .-> W2
    W1 --> T[Tag Engine<br/>listas por tag em memória]
    T -- "a cada 2 min: mudanças" --> S
    W1 --> E[(Elasticsearch<br/>índice por site)]
```

## Resultados

Medidos pela fonte, em 09/02/2016: 209 milhões de requisições HTTP atendidas por 9 servidores web primários e 4 SQL Servers; média de 22,71 ms por página de pergunta (queda de 5,29 ms desde nov/2013) e 11,80 ms na home (queda de 53,2 ms). Cada instância do Redis ficou abaixo de 2% de CPU, geralmente menos. O tempo total no ASP.NET caiu de ~757 horas por dia (2013) para ~447; o autor atribui a queda a upgrade de hardware no início de 2015 e a otimizações no código. O post nota que o site já rodou em apenas um servidor web, testado sem querer várias vezes, e diz que isso não é recomendado. Aviso: os números são de 2016 e de um único dia; a fonte não é o blog corporativo.

## Lição reaproveitável

Padrão: **monolito multi-tenant bem afinado + cache em camadas com invalidação por broadcast + serviços especializados só onde o custo de CPU ou memória justifica** (busca, tags).

**Quando aplicar:** leitura muito maior que escrita, dados toleram pequeno atraso, equipe pequena, domínio coeso (vários "sites" com o mesmo código). Antes de dividir em microsserviços, esgote tuning, cache e hardware melhor.

**Quando não aplicar:**
- Equipes grandes e independentes, que precisam de deploy e ritmo separados (**inferência**).
- Cargas muito distintas que disputam recursos no mesmo processo.
- Quando a invalidação precisa ser garantida: o pub/sub do Redis tem entrega *at-most-once*; mensagem perdida por desconexão do assinante não é reenviada (docs do Redis). O L1 depende então de TTL curto como rede de segurança (**inferência**).
- Quando o requisito é disponibilidade multi-região ativa-ativa sem sua infraestrutura própria: aqui há data center secundário duplicado, mas o desenho é primário-secundário (o post fala em serviços duplicados no Colorado, sem detalhar failover).

## Como usar numa entrevista

Cite em: "monolito ou microsserviços?", "como escalar um site de leitura pesada", "desenhe o cache de um sistema com vários servidores web", "como invalidar cache local em N instâncias", "quando buscar em SQL e quando usar um motor de busca".

Frase pronta: "Antes de dividir em serviços, olho o Stack Overflow: em 2016 ele servia cerca de 209 milhões de requisições por dia com 9 servidores web e 4 SQL Servers, num app multi-tenant. A receita foi cache L1 em memória mais L2 em Redis, com invalidação por pub/sub, Elasticsearch para busca e um serviço dedicado para tags. Eu começaria assim e só extrairia serviços onde um gargalo medido justificasse. A ressalva é que o pub/sub do Redis é at-most-once, então o L1 precisa de TTL como rede de segurança."

## Ligações com o Atlas

- [Escala vertical e horizontal](../../assuntos/escalabilidade-e-performance/11-escala-vertical-e-horizontal.md): poucas máquinas fortes contra muitas pequenas.
- [Fundamentos e camadas de cache](../../assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md): L1 local e L2 compartilhado.
- [Invalidação e consistência de cache](../../assuntos/escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache.md): ordem apagar-depois-publicar e a corrida de inverter.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): lock por chave e serve-stale.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): o papel do Redis como L2.
- [Monolito modular](../../assuntos/arquitetura-e-estilos/07-monolito-modular.md): o monolito como escolha deliberada.
- [Fundamentos e modelos de tenancy](../../assuntos/multi-tenancy/01-fundamentos-e-modelos-de-tenancy.md): uma aplicação servindo vários sites.
- [Fundamentos de busca textual](../../assuntos/componentes-comuns-de-produto/06-fundamentos-de-busca-textual.md): por que tirar a busca do banco relacional.
- Perguntas relacionadas: [Monolito vs microsserviços](../conceituais/07-monolito-vs-microsservicos.md), [Estratégias de cache](../conceituais/06-estrategias-de-cache.md), [Cache distribuído](../system-design/13-cache-distribuido.md).

## Referências

**Blogs**
- Nick Craver, *Stack Overflow: The Architecture - 2016 Edition*, 2016 — https://nickcraver.com/blog/2016/02/17/stack-overflow-the-architecture-2016-edition/ — embasa: estatísticas do dia, hardware, app multi-tenant, cache L1/L2, pub/sub, Tag Engine, Elasticsearch (autor era engenheiro da empresa; blog pessoal)
- Nick Craver, *Stack Overflow: How We Do App Caching*, 2019 — https://nickcraver.com/blog/2019/08/06/stack-overflow-how-we-do-app-caching/ — embasa: protocolo de invalidação (apagar e depois publicar), latências de RAM local contra Redis, lock por chave e serve-stale (mesmo autor, cinco anos depois do post de 2016)

**Sites/guias de referência**
- Redis, *Pub/sub* (documentação oficial) — https://redis.io/docs/latest/develop/pubsub/ — embasa: semântica de entrega at-most-once e perda definitiva de mensagens quando o assinante está desconectado
