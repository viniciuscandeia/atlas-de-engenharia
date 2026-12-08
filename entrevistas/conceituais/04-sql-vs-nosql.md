---
categoria: conceituais
slug: sql-vs-nosql
titulo: "Quando escolher um banco SQL e quando escolher NoSQL?"
dificuldade: junior
frequencia: alta
atlas: [banco-de-dados/19-escolha-do-modelo-de-dados, banco-de-dados/01-fundamentos-do-modelo-relacional, banco-de-dados/20-modelagem-nao-relacional, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/18-sharding, banco-de-dados/17-replicacao-e-replicas-de-leitura, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes]
---

# Quando escolher um banco SQL e quando escolher NoSQL?

## Pergunta

Você vai desenhar um sistema novo. Como decide entre um banco relacional (SQL) e um NoSQL? Dê critérios, e diga o que escolheria para um e-commerce.

## Resposta em 30 segundos

Meu padrão é **começar relacional**: dados com relações, consultas variadas que ainda não conheço, transações e integridade vêm de graça, e a ferramenta é madura. Troco (ou acrescento) um NoSQL quando um requisito concreto aponta para ele: **padrão de acesso simples e conhecido** (buscar por chave), **volume ou vazão que ultrapassa um nó** com escrita pesada, **forma de dado muito variável** ou **latência muito baixa**. "NoSQL" não é uma coisa: é chave-valor, documento, coluna larga e grafo, cada um para um padrão de acesso. E o mesmo sistema costuma usar mais de um (persistência poliglota). Decida por **padrão de acesso, consistência exigida, forma dos dados e escala**, não por moda.

## Solução recomendada

**1. Desfazer o falso dilema.** SQL e NoSQL não são o "antigo" e o "novo". São respostas a perguntas diferentes:
- **Relacional**: modelo de tabelas e relações, esquema declarado, junções, transações ACID e linguagem de consulta rica. Bom quando as consultas não são todas conhecidas de antemão.
- **NoSQL**: família de modelos não relacionais, que o MongoDB resume em quatro tipos: **documento** (JSON aninhado), **chave-valor**, **coluna larga** e **grafo**. Em geral nasceram para escalar horizontalmente e aceitar esquema flexível.

**2. Os critérios, em ordem.**

| Pergunta | Aponta para relacional | Aponta para NoSQL |
|---|---|---|
| Quão bem conheço as consultas? | Variadas, ad hoc, com junções | Poucas, fixas, quase sempre por chave |
| Que integridade preciso? | Transações multilinha, chaves estrangeiras, restrições | Operação por item ou documento; invariantes tratadas na aplicação |
| Qual consistência? | Forte, imediata | Eventual aceitável (carrinho, sessão, feed) |
| Como é a forma dos dados? | Estruturada, estável | Semiestruturada, variável por registro |
| Quanto cresce? | Cabe em um nó com réplicas de leitura (ou com particionamento planejado) | Terabytes a petabytes e escrita alta que exigem distribuir por vários nós |
| Qual a latência alvo? | Dezenas de ms com índices bem feitos | Sub-ms a poucos ms, por chave |

O *System Design Primer* lista os mesmos eixos: SQL para dados estruturados, esquema estrito, junções complexas e transações; NoSQL para dados semiestruturados, esquema flexível, sem junções complexas, muitos TB ou PB e vazão de IOPS muito alta.

**3. A recomendação, com a justificativa.** Martin Fowler, ao defender a persistência poliglota, afirma que a maioria dos projetos ainda é mais bem servida por bancos relacionais, embora uma minoria significativa não seja, e que a escolha deve avaliar alternativas por dois motivos: reduzir atrito de desenvolvimento (o modelo de dados do domínio encaixa mal em tabelas) ou lidar com dados intensivos. Siga a mesma ordem: **relacional por padrão; NoSQL com motivo escrito**.

Dois pontos reduzem o medo de "ficar preso":
- Um relacional moderno também guarda dado semiestruturado. O PostgreSQL oferece `jsonb`, com índices GIN para consultas por contenção e existência de chave. Para variabilidade moderada de campos, isso costuma bastar sem outro banco.
- A escala de um nó vai longe: réplicas de leitura, cache, índices e particionamento adiam por muito tempo a necessidade de distribuir.

**4. Quando o NoSQL é a resposta certa (com um caso real).** O Dynamo da Amazon nasceu porque muitos serviços (carrinho, sessões, catálogo) só precisam de *get* e *put* por chave primária, sem esquema relacional nem operação multi-item; as opções de replicação disponíveis em bancos relacionais favoreciam consistência sobre disponibilidade, e escalar horizontalmente era difícil. O resultado foi um armazenamento chave-valor eventualmente consistente, em que o dono do serviço ajusta N, R e W. Repare no raciocínio: padrão de acesso (só por chave), requisito (nunca recusar uma escrita no carrinho) e custo aceito (conflitos reconciliados depois).

**5. Escolha por tipo de NoSQL.**
- **Chave-valor** (ex.: Redis, DynamoDB): cache, sessão, contadores, buscas rápidas por chave.
- **Documento** (ex.: MongoDB, Couchbase): agregados autocontidos lidos de uma vez (um pedido com seus itens), esquema que evolui.
- **Coluna larga** (ex.: Cassandra, HBase): grandes volumes de escrita com consultas previsíveis por chave de partição (telemetria, séries temporais, trilhas de eventos).
- **Grafo** (ex.: Neo4j, Neptune): consultas sobre relações profundas (recomendação, detecção de fraude).

**6. Consequências que você assume ao escolher NoSQL.**
- **Modelar a partir da consulta**: você desenha o dado para as perguntas que fará; perguntas novas podem exigir reprocessar ou duplicar dados.
- **Menos junções e transações multi-item**: invariantes entre registros passam para a aplicação (alguns produtos oferecem transações multidocumento, mas com custo e restrições).
- **Consistência**: muitos são eventualmente consistentes por padrão.
- **Esquema implícito**: o esquema não some; vai para o código, e a migração de dados antigos continua sendo seu problema. O MongoDB, por exemplo, oferece validação de esquema opcional.
- **Custo operacional e de aprendizado**: cada tecnologia nova é uma interface, um modo de falha e um conjunto de métricas a dominar (aviso de Fowler).

```mermaid
flowchart TD
    A[Novo dado ou serviço] --> B{Preciso de transação multi-registro<br/>e consultas variadas?}
    B -- sim --> R[Relacional]
    B -- não --> C{Acesso quase sempre por chave<br/>ou escala além de um nó?}
    C -- não --> R
    C -- sim --> D{Que forma?}
    D -- "valor por chave" --> KV[Chave-valor]
    D -- "agregado JSON" --> DOC[Documento]
    D -- "escrita massiva por partição" --> COL[Coluna larga]
    D -- "relações profundas" --> G[Grafo]
```

## Exemplo

E-commerce com 2 milhões de pedidos por mês (cerca de 0,8 por segundo em média, com picos de uma ou duas ordens de grandeza em promoções).

- **Pedidos, pagamentos, estoque, clientes**: **relacional**. São dados relacionados, com invariantes (não vender além do estoque, pagamento ligado a pedido) e relatórios variados. A vazão é pequena para um nó com índices e réplica de leitura.
- **Carrinho e sessão**: **chave-valor** com TTL. Acesso só por ID, perda tolerável, latência baixa; é o caso clássico do Dynamo.
- **Catálogo com atributos muito diferentes por categoria** (um notebook e uma camiseta): **documento** ou coluna `jsonb` no próprio banco relacional. Comece com `jsonb` e só crie outro banco se a vazão ou a consulta pedir.
- **Cliques e eventos de navegação** (dezenas de milhares por segundo, só gravação e agregação): **coluna larga** ou armazém de logs, fora do caminho de venda.

Conclusão defendida: **relacional no núcleo transacional; NoSQL nas bordas com padrão de acesso simples e escala própria**. Cada NoSQL entra com um motivo escrito e um dono.

## Quando usar e quando evitar

- **Relacional**: núcleo de negócio com regras de integridade, consultas e relatórios que mudam, equipes pequenas (menos tecnologias a operar), e quando você ainda não conhece os padrões de acesso.
- **NoSQL**: acesso por chave bem conhecido, volumes ou vazões que exigem distribuir, formas de dado variáveis, requisitos de latência muito baixos, dados de baixo valor por registro (logs, sessões).
- **Evite NoSQL** por "escalabilidade futura" sem número: um nó bem indexado com réplicas atende muito mais do que se imagina. Evite também usar um relacional para tudo quando o padrão de acesso é só chave e a vazão é extrema.
- **Evite** adotar uma tecnologia nova no caminho crítico sem alguém que saiba operá-la: o gargalo costuma ser armazenamento, e é aí que o desconhecimento dói.

## Pegadinhas

- **"SQL não escala, NoSQL escala."** Impreciso. SQL escala verticalmente, com réplicas de leitura e com particionamento (sharding) a um custo de complexidade; os NoSQL são projetados para distribuir desde o início, mas pagam em consultas e consistência. A página do MongoDB (vendor) diz que relacionais são projetados sobretudo para escala vertical, e o próprio *Primer* fala em "padrões de escala claros" para SQL; a resposta madura é "depende de como e do preço".
- **"NoSQL não tem esquema."** O esquema vai para a aplicação. Sem validação, dados inconsistentes se acumulam e cada leitor tem de tolerar todas as formas antigas.
- **"NoSQL não tem transação."** Depende do produto: alguns oferecem transações multidocumento, com restrições. A regra segura é checar a garantia exata do produto e da operação.
- **"NoSQL é eventual."** Muitos são, por padrão, mas é configurável em vários; e relacionais com réplicas assíncronas também têm leitura defasada.
- **"Mais de um banco é sempre melhor."** Persistência poliglota tem custo: cada banco é outro modelo de falha, de backup e de consistência entre eles. Fowler alerta que deixa de existir uma única fonte transacional da verdade.
- **Escolher pelo produto, não pelo modelo.** Primeiro o padrão de acesso e a consistência; depois o produto.
- **Misturar OLTP com análise** no mesmo banco transacional; relatórios pesados pedem réplica ou armazém próprio, independentemente de SQL ou NoSQL.

## Follow-ups do entrevistador

- **Como escalar um banco relacional?** → Em ordem de custo: índices e consultas melhores, cache, réplicas de leitura, particionamento de tabelas no nó, separar por função (federação) e, por último, sharding por chave, que traz junções e transações entre shards difíceis.
- **O que é persistência poliglota?** → Usar tecnologias diferentes de armazenamento para necessidades diferentes dentro do mesmo sistema, com cada componente encapsulando o seu banco; o custo é operar e manter consistência entre vários.
- **Quando documento é melhor que relacional?** → Quando o dado é lido e gravado como um agregado autocontido (pedido com itens), com forma variável e poucas junções entre agregados; um único documento evita junções.
- **E se eu precisar de transações e de escala?** → Considere particionar por uma chave que mantenha as transações dentro de um shard, ou um relacional distribuído; avalie o custo de coordenação entre nós antes de assumir que a escala é de graça.
- **Banco de grafos para quê?** → Consultas que atravessam muitos saltos de relação (amigos de amigos, rotas de fraude), onde junções em cascata no relacional ficam caras.
- **Como migrar de um para o outro?** → Introduza o novo armazenamento para um caso específico, replique ou duplique escrita com cuidado (captura de mudanças), valide em paralelo e só então mova a leitura.
- **Por que não "um banco só" para tudo?** → Simplicidade operacional é um valor real; abra mão dela apenas quando um requisito medido (latência, vazão, forma de dado) exigir.

## Ligações com o Atlas

- [Escolha do modelo de dados](../../assuntos/banco-de-dados/19-escolha-do-modelo-de-dados.md): critérios para escolher entre relacional, documento, chave-valor, coluna larga e grafo.
- [Fundamentos do modelo relacional](../../assuntos/banco-de-dados/01-fundamentos-do-modelo-relacional.md): o que o modelo relacional entrega (esquema, junções, integridade).
- [Modelagem não relacional](../../assuntos/banco-de-dados/20-modelagem-nao-relacional.md): modelar a partir das consultas e dos agregados.
- [Transações e níveis de isolamento](../../assuntos/banco-de-dados/12-transacoes-e-niveis-de-isolamento.md): garantias ACID que o relacional dá e que o NoSQL costuma restringir.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): como o relacional também distribui dados, e a que custo.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): primeiro passo de escala de leitura sem trocar de banco.
- [Escolha de garantias e antipadrões](../../assuntos/sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes.md): consistência mínima por operação ao distribuir dados.

## Referências

**Livros**
- Martin Kleppmann, *Designing Data-Intensive Applications* — https://dataintensive.net/ — embasa: referência de leitura sobre modelos de dados, replicação e particionamento (a página consultada só descreve o livro).

**Artigos/papers**
- Werner Vogels, "Amazon's Dynamo" — https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html — embasa: motivação do Dynamo (acesso por chave, relacional não necessário, disponibilidade sobre consistência, N/R/W, carrinho).

**Blogs**
- Martin Fowler, "Polyglot Persistence" — https://martinfowler.com/bliki/PolyglotPersistence.html — embasa: avaliar alternativas ao relacional por atrito de desenvolvimento ou dados intensivos; a maioria ainda é mais bem servida por relacional; custos de aprendizado e de consistência.
- MongoDB, "NoSQL Explained" — https://www.mongodb.com/resources/basics/databases/nosql-explained — embasa: os quatro tipos de NoSQL, esquema flexível, escala horizontal e BASE (fonte de vendor, que favorece o NoSQL).

**Sites/guias de referência**
- Donne Martin, *System Design Primer* (seção "SQL or NoSQL") — https://github.com/donnemartin/system-design-primer — embasa: razões para SQL e para NoSQL e exemplos de uso.
- PostgreSQL, documentação "JSON Types" — https://www.postgresql.org/docs/current/datatype-json.html — embasa: `jsonb`, índices GIN e quando usá-lo num banco relacional.
