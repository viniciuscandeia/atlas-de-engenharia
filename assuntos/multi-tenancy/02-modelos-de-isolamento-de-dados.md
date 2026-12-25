---
assunto: multi-tenancy
topico: modelos-de-isolamento-de-dados
resumo: "Como armazenar dados de vários tenants: banco dedicado, schema dedicado ou linhas compartilhadas com coluna de tenant, híbridos, modelagem de chaves e extensão a cache, busca, fila e objetos."
quando_ler: "ao escolher onde os dados de cada tenant ficam fisicamente, ao modelar tabelas, chaves e índices de um sistema multi-tenant, ou ao decidir como migrar tenants entre modelos"
relacionados: [multi-tenancy/01-fundamentos-e-modelos-de-tenancy, multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento, multi-tenancy/05-noisy-neighbor, multi-tenancy/07-posicionamento-e-roteamento-de-tenants, multi-tenancy/09-evolucao-de-schema-e-versoes-entre-tenants, multi-tenancy/12-criptografia-e-conformidade-por-tenant, banco-de-dados/18-sharding, banco-de-dados/04-chaves-e-integridade-referencial]
---
# Modelos de isolamento de dados: banco, schema e linha

## Conceitos

**Modelo de isolamento de dados** é a regra que mapeia os dados de um tenant para uma unidade física ou lógica de armazenamento. A escolha define a fronteira que separa tenants: instância, banco, schema ou linha. Não altera a função da aplicação, mas altera custo, escala, operação, risco de vazamento e a possibilidade de personalizar por tenant. Trocar de modelo depois é caro, porque o discriminador de tenant e o roteamento permeiam consultas, chaves, índices, rotinas de backup e migrações.

Os três modelos clássicos, ordenados do mais isolado ao mais compartilhado:

| Modelo | Unidade de isolamento | Nome no particionamento de dados |
|---|---|---|
| **Banco por tenant** | Um banco dedicado por tenant, em servidor próprio ou em instância compartilhada | silo com servidor próprio; ponte (bridge) em instância compartilhada |
| **Schema por tenant** | Um namespace de objetos (tabelas, índices) por tenant dentro de um banco compartilhado | ponte (bridge) |
| **Linhas compartilhadas** | Tabelas únicas; cada linha traz o identificador do tenant (discriminador) | pool |

"Ponte" tem dois sentidos neste assunto. Aqui é um arranjo de armazenamento: fronteira lógica por tenant sobre um servidor comum. Em [fundamentos](./01-fundamentos-e-modelos-de-tenancy.md) é o sistema que mistura silo e pool por componente. A distinção importa porque banco por tenant em instância compartilhada não dá o isolamento de desempenho e de falha do silo.

Variantes:

- **Particionamento por tenant:** tabelas compartilhadas, mas particionadas pelo discriminador (uma partição por tenant ou por grupo de tenants). Mantém o modelo lógico de linhas compartilhadas e permite poda de partições e movimentação física de um tenant.
- **Banco fragmentado (shard) com linhas compartilhadas:** vários bancos, cada um com vários tenants; todos os dados de um tenant ficam em um único shard. Escala quase sem limite porque a maioria dos SaaS acessa um tenant por vez. Exige catálogo tenant → shard (ver [roteamento](./07-posicionamento-e-roteamento-de-tenants.md)) e que o discriminador lidere as chaves das tabelas fragmentadas.
- **Híbrido:** o esquema é o mesmo em todos os bancos (todos carregam o discriminador), e a quantidade de tenants por banco é decisão de posicionamento, não de código. Tenants pequenos dividem um banco; um tenant grande ou regulado ocupa um banco só seu; o tenant pode ser movido nos dois sentidos.
- **Partição vertical de implantações:** a maioria dos tenants em infraestrutura compartilhada e alguns em infraestrutura dedicada (stamps), com a mesma base de código.

Dois eixos independentes, que não devem ser confundidos:

- **Isolamento lógico** (quem pode ler o quê): garantido por filtro, permissão ou política. Vale para linhas compartilhadas e, em parte, schema por tenant.
- **Isolamento de desempenho e de falha** (quem consome o quê): só existe de verdade quando há recurso físico dedicado ou cota imposta. Schema por tenant e linhas compartilhadas dividem CPU, memória, E/S e conexões do mesmo servidor, logo sofrem de [noisy neighbor](./05-noisy-neighbor.md).

Isolamento é um espectro, não um binário, e pode variar por camada: aplicação compartilhada com dados isolados, ou dados compartilhados com cache isolado.

### Comparação

| Critério | Banco por tenant | Schema por tenant | Linhas compartilhadas |
|---|---|---|---|
| Isolamento de dados | Alto (permissão por banco, sem filtro de linha) | Médio (permissão por namespace; sem filtro de linha) | Baixo: depende de filtro e política corretos em toda consulta |
| Isolamento de desempenho | Alto se o servidor for dedicado; médio se o servidor for dividido | Baixo | Baixo |
| Custo por tenant | Alto (menor com pool de recursos entre bancos) | Baixo a médio | Mais baixo |
| Escala em número de tenants | Dezenas sem automação; até a ordem de centenas de milhares em plataforma gerenciada com pool de recursos (número do fornecedor, não benchmark); limitada por objetos de catálogo, conexões e operação | Algumas centenas a poucos milhares por banco, limitada pelo catálogo; mais com fragmentação | Milhares a milhões, limitada pelo tamanho do banco e pela fragmentação |
| Pool de conexões | Um pool (ou conexão) por banco: multiplica conexões; exige multiplexação | Um pool serve todos, mas o contexto de nomes precisa ser definido a cada transação | Um pool serve todos; contexto de tenant definido a cada transação |
| Backup e restauração de um tenant | Direto: restaura um banco, sem afetar outros | Difícil: restaura o banco inteiro em área separada e copia o schema do tenant | Difícil: restaura em área separada e extrai as linhas por discriminador |
| Migração de schema | N execuções, uma por banco; exige orquestração, estado por tenant e tolerância a falha parcial | N execuções por schema; mais barata que por banco, mas ainda N | Uma execução; mas cada operação é global e afeta todos |
| Consulta entre tenants e relatórios | Difícil: fan-out ou cópia para repositório analítico | Difícil (fan-out no mesmo banco, menos custoso) | Fácil (mas exige controle estrito de quem pode fazê-la) |
| Personalização de schema por tenant | Direta (mas gera divergência a operar) | Possível, com o mesmo custo de divergência | Difícil; usar mecanismos de extensão |
| Chave de criptografia, região e política de retenção por tenant | Possível por banco ou servidor | Só com o banco inteiro compartilhando a chave | Só por coluna ou por aplicação |
| Onboarding | Mais lento (provisionar banco) | Médio (criar schema) | Imediato (inserir linha de tenant) |

Os números de escala variam com o motor e o hardware. Trate-os como ordem de grandeza e valide com a sua carga: as fontes dão ceilings que são estimativas de prática, não resultados de benchmark.

### Por que o schema por tenant tem teto

Cada tenant multiplica as tabelas e os índices do produto: 1.000 tenants × 20 índices viram 20.000 índices. Os problemas que aparecem, nesta ordem:

1. **Catálogo do banco:** as tabelas de metadados (classes, atributos, dependências) crescem com a quantidade de tabelas, colunas e índices somados; o cache de metadados perde eficácia, DDL fica lento, e a limpeza de espaço morto do próprio catálogo precisa de ajuste.
2. **Operação:** cada migração roda N vezes; sem orquestrador com estado por tenant, falha parcial deixa a frota em versões divergentes.
3. **Conexões e memória:** servidores com processo por conexão não toleram milhares de conexões ociosas; ferramenta de multiplexação por transação vira requisito, e com ela o estado de sessão (contexto de nomes, variáveis) não pode ser confiado entre transações.
4. **Planos e estatísticas:** o otimizador mantém estatística por tabela; com milhares de réplicas da mesma tabela, a coleta e o cache de planos viram custo próprio.

Por isso o guia de armazenamento de um grande fornecedor de nuvem classifica **tabelas por tenant dentro de um único banco** como antipadrão, e recomenda ou tabelas compartilhadas com discriminador ou bancos separados. Schema por tenant fica como opção para poucos tenants que precisam de fronteira de permissão sem custo de banco, ou para aplicações legadas que não admitem discriminador.

### Por que o banco por tenant tem teto

- Cada banco tem custo fixo (memória, processos, arquivos de log, configuração). Com pool de recursos entre bancos e automação, uma plataforma gerenciada declara operar bem mais de cem mil bancos (número do fornecedor, não benchmark); sem isso, fica viável na faixa de dezenas de tenants.
- **Migração é o caso mais difícil**: aplicar uma mudança em 10.000 bancos, falhar no 5.000º e ter de reconciliar exige infraestrutura de rollout com estado por tenant.
- Conexões: um pool por banco multiplica sockets abertos; o roteador precisa abrir e fechar pools sob demanda.
- Consultas e relatórios entre tenants exigem fan-out ou cópia para repositório analítico.

## Regras

**Escolha do modelo**

1. **DEVE** escolher o modelo de isolamento a partir de requisitos explícitos: exigência regulatória ou contratual de separação, chave de criptografia por tenant, região por tenant, restauração por tenant, SLO diferenciado, variação de tamanho entre tenants e número esperado de tenants. Porque: a escolha é comercial e técnica, e trocar depois custa semanas ou meses.
2. **DEVE** tratar isolamento de dados e isolamento de desempenho como decisões separadas. Porque: schema por tenant dá separação lógica mas não protege contra noisy neighbor.
3. **DEVERIA** modelar o sistema de forma que **todo banco, mesmo dedicado, carregue o discriminador de tenant e o mesmo esquema**. Porque: isso torna o modelo híbrido uma decisão de posicionamento, permite mover tenants nos dois sentidos e evita bifurcar o código.
4. **DEVERIA** manter uma única base de código e artefatos para todos os modelos oferecidos. Porque: cada modelo extra multiplica teste, release e suporte; forks por tenant impedem escalar e atualizar.
5. **EVITAR** tabelas por tenant em um mesmo banco. Porque: não escala em catálogo, consulta e manutenção.
6. **EVITAR** colunas ou tabelas criadas para um tenant específico no esquema compartilhado. Porque: o esquema vira o conjunto de todas as exceções e a migração deixa de ser uniforme. Use mecanismo de extensão (regra 24).

**Modelo de linhas compartilhadas**

7. **DEVE** colocar o discriminador de tenant em **toda** tabela que contém dado de tenant, inclusive tabelas de junção e de filhos distantes na hierarquia, com tipo e nome iguais em todo o esquema, `NOT NULL`. Porque: uma tabela sem a coluna só pode ser isolada por junção, o que não é verificável e quebra o particionamento.
8. **DEVE** incluir o discriminador como **primeira coluna** de todas as chaves primárias compostas (`(tenant_id, id)`). Porque: garante unicidade por tenant e é o requisito de qualquer fragmentação ou movimentação posterior por tenant. Em motor que organiza a tabela pela chave primária, também agrupa fisicamente os dados do tenant; em motor que guarda a tabela sem ordem (heap), essa localidade vem de particionamento ou reorganização.
9. **DEVE** incluir o discriminador nas chaves estrangeiras (`(tenant_id, pai_id) → pai(tenant_id, id)`). Porque: sem ele o banco aceita uma linha do tenant A apontando para um pai do tenant B, e o erro só aparece como vazamento.
10. **DEVE** incluir o discriminador em toda restrição de unicidade de negócio (código, número de documento, e-mail de contato de um cliente do tenant), a menos que a regra seja deliberadamente global entre tenants. O e-mail de login não é dado de negócio do tenant: pertence à conta da pessoa e segue [modelagem de contas e identidades](../identidade-e-acesso/02-modelagem-de-contas-e-identidades.md). Porque: unicidade por tenant é o que o produto espera; unicidade global revela a existência de dados de outro tenant (colisão = informação) e impede dois tenants de usarem o mesmo código.
11. **DEVERIA** liderar os índices secundários com o discriminador (`(tenant_id, coluna)`), exceto quando houver motivo medido. Porque: toda consulta filtra por tenant; o índice poda para a faixa do tenant e evita varredura de linhas de outros.
12. **DEVE** garantir que toda consulta, atualização e exclusão filtre por tenant, e que junções incluam o discriminador nos dois lados. Porque: a consulta que ainda funciona ao acrescentar "e tenant = X" em cada tabela é a consulta correta para o modelo (e o mecanismo contra vazamento está em [garantia do isolamento](./04-garantia-de-isolamento-e-prevencao-de-vazamento.md)).
13. **DEVE** localizar todo registro pelo par (tenant, id), mesmo quando o id for globalmente único; o identificador exposto DEVERIA ser não adivinhável. Porque: o par impede que um id de outro tenant seja resolvido, e um id sequencial, global ou por tenant, permite enumerar e revela volume.
14. **DEVERIA** manter tabelas de referência compartilhadas (países, moedas, catálogo do produto) separadas, sem discriminador, e somente leitura para tenants. Porque: não são dado de tenant e duplicá-las por tenant desperdiça espaço e complica a migração.
15. **DEVERIA** criar índices parciais por tenant apenas para tenants grandes com padrão de acesso próprio. Porque: índice global para uma necessidade de um tenant penaliza escrita de todos.
16. **EVITAR** o discriminador como coluna nula, ou com valor "global" misturado nas linhas de tenant. Porque: o valor especial vaza com facilidade em filtros "OU" e dificulta a política de isolamento.

**Schema por tenant e banco por tenant**

17. **DEVE** automatizar criação, migração, versionamento e remoção de schemas ou bancos, com tabela de estado de versão por tenant. Porque: operação manual não escala e perde-se a noção de qual versão cada tenant roda.
18. **DEVE** rodar migrações por tenant em lotes, com fronteira transacional por tenant, retomada de onde parou e fora do início da aplicação. Porque: falha parcial é o caso normal; ver [evolução de schema](./09-evolucao-de-schema-e-versoes-entre-tenants.md).
19. **DEVE** manter a aplicação compatível com ao menos uma versão anterior do schema e sequenciar mudanças destrutivas em mais de uma versão. Porque: tenants ficam em versões diferentes durante o rollout.
20. **DEVE**, em schema por tenant com multiplexação de conexões por transação, definir o contexto de nomes **dentro de cada transação** (variável local à transação) e reiniciar o estado antes de devolver conexão ao pool. Porque: estado de sessão sobrevive na conexão e vaza para o próximo tenant.
21. **DEVE**, em banco por tenant, usar catálogo tenant → banco e abrir pools sob demanda com limite máximo e expulsão por inatividade. Porque: um pool por banco, aberto sempre, esgota conexões e memória.
22. **DEVERIA** usar pool de recursos entre bancos de pequenos tenants (capacidade compartilhada, com teto por banco). Porque: reduz o custo do dedicado sem abrir mão do isolamento lógico e da restauração por tenant.
23. **DEVERIA** publicar os dados de cada tenant para um repositório analítico central para relatórios agregados, em vez de consultar N bancos. Porque: fan-out por N bancos não escala; ver [engenharia de dados e analítica](../engenharia-de-dados-e-analitica/).

**Extensão por tenant no esquema compartilhado**

24. **DEVERIA** tratar campos personalizados por tenant com um mecanismo único: coluna de documento semiestruturado, tabela de pares (entidade, campo, valor) ou colunas genéricas pré-alocadas descritas por metadados. Porque: mantêm o esquema físico uniforme; a escolha depende de indexação e tipagem exigidas (ver Decisões). Ver [configuração e personalização](./10-configuracao-e-personalizacao-por-tenant.md).

**Backup, restauração e movimentação**

25. **DEVE** definir, antes de escolher o modelo, o RTO e o RPO por tenant e como se restaura **um** tenant. Porque: em modelos compartilhados a restauração individual exige restaurar o banco inteiro em área separada e extrair as linhas, o que pode ser inaceitável.
26. **DEVERIA** oferecer exportação lógica por tenant (extração por discriminador, com ordem de dependências) como capacidade de primeira classe. Porque: serve a restauração pontual, a portabilidade, a movimentação entre bancos e o encerramento do tenant.
27. **DEVERIA** projetar a movimentação de um tenant entre bancos (instantâneo com escritas liberadas, sincronização contínua, congelamento curto, verificação, corte atômico, janela de reversão, só depois limpeza da origem), mesmo que o primeiro release não a automatize. Porque: é a ponte entre compartilhado e dedicado; ver [posicionamento](./07-posicionamento-e-roteamento-de-tenants.md).

**Armazenamentos fora do banco relacional**

28. **DEVE** aplicar o mesmo raciocínio de fronteira (qual a unidade de isolamento, qual o discriminador) a cada armazenamento: chave, índice, fila, bucket, cache. Porque: o dado vaza pelo componente menos isolado, não pelo banco bem projetado.
29. **DEVE**, em armazenamento chave-valor ou de documentos compartilhado, tornar o tenant o prefixo da chave de partição ou de acesso, e nunca consultar sem ele. Porque: toda leitura fica restrita a uma partição e a consulta sem tenant fica impossível por construção.
30. **DEVERIA**, nesses armazenamentos, tratar partições quentes de tenants grandes (sufixo de fragmentação na chave, ou tabela/coleção dedicada ao tenant grande). Porque: o tenant como única chave de partição concentra a carga de um tenant em uma partição.
31. **DEVE**, em cache compartilhado, incluir o tenant na chave (`tenant:<id>:<recurso>`), incluir a versão de esquema quando o formato muda e limpar por prefixo na remoção do tenant. Porque: chave sem tenant serve o dado de um tenant a outro; é o vazamento mais comum.
32. **DEVE**, em índice de busca compartilhado, gravar o tenant como campo obrigatório de cada documento e aplicar o filtro de tenant no servidor de consulta, nunca no cliente; usar índice por tenant só para poucos tenants grandes. Porque: um índice por tenant cria milhares de segmentos e sobrecarga de cluster; um filtro opcional vaza resultados.
33. **DEVE**, em fila ou barramento compartilhado, carregar o tenant em todo envelope de mensagem e restabelecer o contexto do tenant ao consumir; usar fila ou tópico dedicado para tenants que exigem isolamento de vazão, e escalonamento justo entre tenants na fila compartilhada. Porque: o consumidor precisa saber de quem é a mensagem, e um tenant com rajada pode monopolizar a fila.
34. **DEVE**, em armazenamento de objetos, separar tenants por prefixo ou contêiner por tenant, conceder acesso por credencial temporária restrita ao prefixo do tenant (nunca por chave permanente do armazenamento) e criar caminhos a partir do tenant autenticado, nunca de entrada do cliente. Porque: o caminho de objeto é uma fronteira de isolamento tão frágil quanto um filtro de consulta.
35. **DEVERIA** usar contêiner ou conta dedicada por tenant quando houver chave de criptografia própria, retenção própria ou região própria. Porque: essas propriedades se aplicam à unidade de armazenamento, não ao prefixo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Muitos tenants pequenos (milhares ou mais), isolamento lógico bastando, custo por tenant crítico | Linhas compartilhadas, discriminador liderando chaves e índices, política de isolamento no banco como segunda barreira | Considerar schema ou banco dedicado conforme as linhas abaixo |
| Poucos tenants (dezenas), cada um grande, com exigência de isolamento forte, chave própria, região própria ou restauração individual | Banco por tenant (ou servidor dedicado quando chave ou região exigirem) | Híbrido: dedicados só para quem paga ou exige |
| Muitos bancos dedicados pequenos | Banco por tenant com pool de recursos entre bancos, catálogo e automação | Agrupar tenants pequenos em bancos compartilhados |
| Requisito de fronteira de permissão sem custo de banco, poucas centenas de tenants, aplicação que não admite discriminador | Schema por tenant, com limite máximo planejado e migrador por lote | Linhas compartilhadas com particionamento por tenant |
| Linhas compartilhadas, e tenants grandes causam contenção | Particionar por tenant ou por grupo; mover grandes para banco ou fragmento próprio | Aplicar cota e justiça ([quotas](./06-quotas-por-tenant.md)) antes de separar |
| Um banco compartilhado se aproxima do limite de tamanho, vazão ou operação | Fragmentar por tenant (shard), com catálogo e discriminador líder da chave de fragmentação | Escalar verticalmente enquanto couber |
| Perfis de tenant muito diferentes (trial, básico, premium, regulado) | Híbrido com mesmo esquema: compartilhado para pequenos, dedicado para grandes; mover entre eles | Um único modelo para todos, se o custo de operar dois não compensar |
| Relatório agregado entre tenants é requisito | Repositório analítico alimentado por todos os tenants (CDC, ETL) | Em linhas compartilhadas, consulta agregada com papel de serviço restrito e auditado |
| Personalização de campo por tenant em linhas compartilhadas | Documento semiestruturado ou colunas genéricas com metadados; índices parciais por tenant | Tabela de pares (entidade, campo, valor), se a quantidade de campos for grande e raramente filtrada |
| Esquema compartilhado, chaves e unicidade | Discriminador líder em chaves, FKs, unicidade e índices | Se a unicidade for deliberadamente global, documentar e proteger contra enumeração |
| Cache ou busca compartilhado | Tenant na chave; filtro de tenant no servidor | Instância ou índice dedicado para tenant que exige isolamento forte |
| Tenant com chave de criptografia própria | Banco (ou servidor) dedicado por tenant, ou criptografia em nível de coluna/aplicação; ver [chaves e conformidade](./12-criptografia-e-conformidade-por-tenant.md) | Criptografia por chave da plataforma para todos |
| Fragmentação, particionamento ou isolamento de transação em si | Ver [sharding](../banco-de-dados/18-sharding.md), [particionamento](../banco-de-dados/16-particionamento.md) e [transações](../banco-de-dados/12-transacoes-e-niveis-de-isolamento.md) | — |

> Nota (posição minoritária): parte dos praticantes recomenda **schema por tenant como padrão** para B2B de médio porte, por dar fronteira de permissão sem filtro de linha e por permitir restauração e movimentação mais simples que as linhas compartilhadas. A posição dominante nos guias de nuvem e de arquitetura SaaS é que o schema por tenant não escala em catálogo e operação e só se justifica em faixa estreita (centenas de tenants, aplicação legada); os ceilings numéricos citados (de centenas a poucos milhares) são estimativas de prática, não benchmarks.

> Nota (posição minoritária): a política de segurança por linha do banco é recomendada como segunda barreira contra filtro esquecido (não contra consulta escrita por terceiro), mas parte dos guias de arquitetura observa que muitas soluções multi-tenant não a usam, pela complexidade de propagar o contexto de usuário e tenant até o banco e pelo custo de desempenho. Ver [garantia do isolamento](./04-garantia-de-isolamento-e-prevencao-de-vazamento.md).

## Checklist

**Ao planejar**

- [ ] Os requisitos de isolamento (regulatório, contratual, chave, região, RTO/RPO por tenant, SLO) estão escritos por segmento de tenant?
- [ ] Há estimativa de número de tenants, tamanho do maior tenant e distribuição (poucos grandes + cauda longa)?
- [ ] O modelo escolhido tem limite de escala conhecido (catálogo, conexões, tamanho de banco) acima do crescimento previsto em 2 a 3 anos?
- [ ] O esquema é o mesmo em qualquer modelo, com discriminador em todas as tabelas, para viabilizar o híbrido?
- [ ] Existe plano de movimentação de tenant entre compartilhado e dedicado?
- [ ] Como se restaura um tenant? O tempo e o procedimento atendem o RTO?
- [ ] Como rodar migrações em N unidades, com estado e retomada?
- [ ] Como será o relatório agregado entre tenants?
- [ ] Cache, busca, fila e objetos têm fronteira de tenant definida, não só o banco?
- [ ] Há mecanismo de extensão por tenant definido, sem colunas por tenant?

**Ao revisar**

- [ ] Toda tabela de dado de tenant tem o discriminador `NOT NULL`, e ele lidera a chave primária e os índices?
- [ ] Toda FK e toda restrição de unicidade de negócio inclui o discriminador?
- [ ] Toda consulta (incluindo as geradas por ORM, jobs e relatórios) filtra por tenant e junta com o discriminador?
- [ ] O contexto de tenant é definido por transação quando há multiplexação de conexões?
- [ ] O pool de conexões por banco tem limite e expulsão por inatividade?
- [ ] Chaves de cache, campos de busca, envelopes de mensagem e caminhos de objeto incluem o tenant?
- [ ] Credenciais de armazenamento de objetos são temporárias e restritas ao prefixo?
- [ ] Um teste automatizado tenta ler dados do tenant B autenticado como A em cada armazenamento?
- [ ] Nenhuma tabela, coluna ou schema foi criado para um tenant específico fora do mecanismo de extensão?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Milhares de tabelas por tenant no mesmo banco; DDL e backup lentos; catálogo gigante | Migrar para discriminador com particionamento ou para banco por tenant com pool de recursos |
| Chave primária simples (`id`) e FK sem tenant; linha de um tenant aponta para pai de outro | Chaves compostas com o tenant na frente, FKs compostas; corrigir dados cruzados |
| Unicidade global de código ou documento de negócio que revela dados de outro tenant | Incluir o tenant na restrição, ou expor mensagem genérica quando a regra for global |
| Índices que começam por data ou status, e a consulta sempre filtra por tenant | Reordenar com o tenant primeiro; manter o outro como segunda coluna |
| Coluna "extra_cliente_x" adicionada à tabela compartilhada | Mecanismo de extensão; migrar a coluna |
| Migração aplicada manualmente em cada banco, sem registro de versão | Orquestrador com tabela de estado por tenant e lotes |
| Banco por tenant com pool aberto por banco; conexões esgotadas | Multiplexador, pools sob demanda com limite e expulsão |
| Restauração de um tenant exige restaurar o banco todo e demora horas | Exportação lógica por tenant; ou mover o tenant a um banco dedicado; ou reconsiderar o modelo |
| Chave de cache sem tenant (`usuario:42`) | Prefixo `tenant:<id>:`; teste de colisão |
| Índice de busca com filtro de tenant no cliente | Filtro no servidor; campo obrigatório; índice por tenant só para poucos |
| Todos os tenants numa única partição de chave-valor; partição quente | Sufixo de fragmentação ou tabela dedicada para o tenant grande |
| Chave permanente do armazenamento de objetos no cliente ou no código do tenant | Credencial temporária restrita ao prefixo |
| Fork da base de código para um tenant dedicado | Mesma base, mesma versão, esquema igual; diferença só em posicionamento e configuração |
| Relatório agregado consultando N bancos em série | Repositório analítico central alimentado por captura de mudanças |

## Exemplo agnóstico

Esquema neutro para o modelo de linhas compartilhadas, com discriminador líder, chaves compostas, unicidade por tenant e índice liderado pelo tenant:

```sql
-- catálogo de tenants (fora do escopo de qualquer tenant)
CREATE TABLE tenant (
  tenant_id   UUID PRIMARY KEY,
  tier        TEXT NOT NULL,             -- compartilhado | dedicado
  placement   TEXT NOT NULL,             -- identificador do banco/shard
  epoca       INT  NOT NULL              -- sobe a cada corte de movimentação
);

-- em cada banco: quem decide se ele ainda é dono do tenant é ele mesmo
CREATE TABLE posse_local (
  tenant_id   UUID PRIMARY KEY,
  epoca       INT  NOT NULL,
  modo        TEXT NOT NULL              -- dono | congelado | nao_dono
);

CREATE TABLE cliente (
  tenant_id   UUID NOT NULL REFERENCES tenant(tenant_id),
  cliente_id  UUID NOT NULL,
  email       TEXT NOT NULL,             -- contato do cliente do tenant, não login
  extras      DOCUMENT NOT NULL DEFAULT '{}',  -- extensão por tenant
  PRIMARY KEY (tenant_id, cliente_id),
  UNIQUE (tenant_id, email)                    -- unicidade por tenant
);

CREATE TABLE pedido (
  tenant_id   UUID NOT NULL,
  pedido_id   UUID NOT NULL,
  cliente_id  UUID NOT NULL,
  criado_em   TIMESTAMP NOT NULL,
  PRIMARY KEY (tenant_id, pedido_id),
  FOREIGN KEY (tenant_id, cliente_id)
    REFERENCES cliente (tenant_id, cliente_id)  -- FK composta
);

CREATE INDEX pedido_por_data ON pedido (tenant_id, criado_em);

-- consulta correta: tenant em todo predicado e junção
SELECT p.pedido_id
FROM pedido p
JOIN cliente c USING (tenant_id, cliente_id)
WHERE p.tenant_id = :tenant_atual
  AND c.email = :email;
```

Pseudocódigo do acesso e da movimentação em modelo híbrido (a versão completa da movimentação, com replicação reversa, está em [posicionamento](./07-posicionamento-e-roteamento-de-tenants.md)):

```text
função executar(requisicao):
    tenant  = resolver_tenant(requisicao)                  // ver 03-resolucao-...
    rota    = catalogo_em_cache.buscar(tenant.id)          // placement e época
    conexao = pool_por_destino(rota.placement).obter()
    tentar:
        transacao = conexao.iniciar()
        transacao.definir_contexto_local("tenant", tenant.id)   // por transação
        // trava compartilhada até o fim da transação: o corte espera as escritas em curso
        posse = transacao.ler_posse_local(tenant.id, trava = compartilhada)
        se posse é nula ou posse.modo == "nao_dono" ou posse.epoca != rota.epoca:
            lançar ROTA_OBSOLETA                           // reler o catálogo e repetir uma vez
        se requisicao.escreve e posse.modo != "dono":
            lançar TENTE_DE_NOVO                           // congelado: pausa curta do corte
        resultado = logica(transacao, tenant.id)           // todo predicado filtra por tenant
        transacao.confirmar()
        retornar resultado
    capturar erro:
        transacao.desfazer()
        relançar erro
    finalmente:
        conexao.devolver_limpa()                           // sem transação nem contexto na conexão

// Cada passo grava a etapa concluída em uma tabela de movimentação e pode ser reexecutado.
função mover_tenant(mov):                                  // mov: tenant, origem, destino, etapa
    copiar_instantaneo(mov)                                // escritas liberadas; grava por chave, repetir não duplica
    sincronizar_ate_atraso_pequeno(mov)
    origem.posse_local(mov.tenant).modo = "congelado"      // trava exclusiva: espera as transações em curso
    aplicar_o_resto_e_verificar(mov)                       // divergiu: origem volta a "dono" e aborta
    em uma transação do catálogo: placement = destino, epoca = epoca + 1, mov.etapa = "cortado"
    origem.posse_local(mov.tenant).modo = "nao_dono"
    destino.posse_local(mov.tenant) = (epoca nova, "dono") // só agora o destino aceita escrita
    agendar_limpeza_da_origem(mov)                         // outro job, depois da janela de reversão
```

Chaves nos demais armazenamentos:

```text
cache:     "t:<tenant_id>:v3:cliente:<cliente_id>"
busca:     documento { tenant_id (obrigatório), ... }, consulta sempre com filtro tenant_id = :t
fila:      mensagem { tenant_id, tipo, payload }, consumidor restabelece o contexto antes de agir
objetos:   "<tenant_id>/<tipo>/<arquivo>", credencial temporária restrita ao prefixo "<tenant_id>/"
chave-valor: partição = "TENANT#<id>" (ou "TENANT#<id>#<0..N-1>" para tenant grande)
```

## Referências

**Livros**

- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024), cap. 8 (Data Partitioning) e cap. 9 (Tenant Isolation) — https://www.google.com/books/feeds/volumes?q=isbn:9781098140632 — embasa: modelos silo/pool/ponte e a separação entre partição de dados e isolamento. (não aberto: citado por conhecimento consolidado; apenas a descrição do livro foi aberta. As regras do capítulo estão confirmadas pelos guias abertos abaixo.)

**Artigos/papers**

- Guia de padrões e práticas da Microsoft, *Choosing a Multi-Tenant Data Architecture* (arquivo de documentação) — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/hh534480(v=pandp.10) — embasa: opções de partição de dados (tabela por tenant, chave de partição com tenant, contêiner por tenant), extensão do modelo de dados por tenant, isolamento por credencial restrita.
- Arquitetura de plataforma multi-tenant orientada a metadados (Salesforce Architects, derivada de Weissman e Bobrowski, SIGMOD 2009) — https://architect.salesforce.com/fundamentals/platform-multitenant-architecture — embasa: esquema único com identificador de tenant em toda linha, tabela universal com colunas genéricas, tabelas de apoio para índice e unicidade, particionamento físico por tenant, estatísticas por tenant.

**Blogs**

- Citus Data, *Designing your SaaS Database for High Scalability* — https://www.citusdata.com/blog/2016/10/03/designing-your-saas-database-for-high-scalability/ — embasa: banco por tenant só para dezenas de tenants, migração como caso mais difícil, tabelas compartilhadas com tenant em toda tabela para milhares de tenants, colunas pré-alocadas versus documento semiestruturado.
- DEV Community, *PostgreSQL multitenancy without row-level security* — https://dev.to/software_mvp-factory/postgresql-multitenancy-without-row-level-security-526p — embasa: catálogo cresce em schema por tenant, migração por lotes com estado por tenant, multiplexação de conexões e estado de sessão; os ceilings numéricos do texto são estimativas do autor, sem benchmark.

**Sites/guias de referência**

- Azure Architecture Center, *Architectural approaches for storage and data in multitenant solutions* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/storage-data — embasa: antipadrões (tabela por tenant, coluna por tenant, mudança manual de schema, dependência de versão única), compartilhado/shard/dedicado, restauração por tenant, relatórios agregados, armazenamento de objetos compartilhado.
- Azure Architecture Center, *Tenancy models for a multitenant solution* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/tenancy-models — embasa: isolamento como espectro, tenants versus implantações, partição vertical e horizontal, híbrido.
- Azure SQL Database, *Multitenant SaaS patterns* — https://learn.microsoft.com/en-us/azure/azure-sql/database/saas-tenancy-app-design-patterns — embasa: escala por modelo (banco por tenant até a ordem de centenas de milhares, fragmentado quase ilimitado), tenant líder da chave primária, modelo híbrido, restauração pontual por tenant, pool de recursos.
- AWS Prescriptive Guidance, *Matriz de decisão* e *Modelo de ponte* do guia de PostgreSQL gerenciado para SaaS — https://docs.aws.amazon.com/pt_br/prescriptive-guidance/latest/saas-multitenant-managed-postgresql/matrix.html — embasa: silo como instância ou cluster por tenant; ponte como banco ou schema por tenant em uma única instância; pool como tabelas compartilhadas; a ponte sofre dos mesmos problemas de vizinho barulhento do pool. (tradução oficial; a versão em inglês respondeu 404)
- Azure Architecture Center, *Guidance for using Azure Database for PostgreSQL in a multitenant solution* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/service/postgresql — embasa: tabela comparativa servidor/banco ou schema/tabelas compartilhadas, contexto de tenant por transação com multiplexação, papéis que contornam a política de linha, backup em nível de servidor, fragmentação por linha versus por schema.
- Documentação do Citus, *Multi-tenant Applications* — https://docs.citusdata.com/en/stable/use_cases/multi_tenant.html — embasa: chaves primárias e estrangeiras compostas com a coluna de tenant, filtro de tenant em toda consulta, colunas de documento para personalização, isolamento de tenant grande.
- Documentação do Citus, *Multi-Tenant Data Modeling* — https://docs.citusdata.com/en/stable/sharding/data_modeling.html — embasa: tenant em toda tabela, chave primária liderada pelo tenant, tenant em restrições de unicidade e junções, tabelas de referência.
