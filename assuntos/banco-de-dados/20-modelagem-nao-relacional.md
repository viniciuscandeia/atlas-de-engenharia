---
assunto: "banco-de-dados"
topico: "modelagem-nao-relacional"
resumo: "Como modelar dados depois de escolher um banco não relacional: partir dos padrões de acesso, agregados como unidade, embutir × referenciar, chaves de partição e ordenação, single-table, índices secundários, grafos de propriedades, evolução de esquema implícito e consistência entre itens."
quando_ler: "ao projetar o modelo de um banco de documentos, chave-valor, wide-column ou grafo já escolhido, antes de criar coleções, tabelas, chaves ou índices."
relacionados: [banco-de-dados/19-escolha-do-modelo-de-dados, banco-de-dados/06-desnormalizacao-consciente, banco-de-dados/07-padroes-de-modelagem-recorrentes, banco-de-dados/09-indices, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/15-migrations-de-schema, banco-de-dados/16-particionamento, banco-de-dados/18-sharding, banco-de-dados/23-cdc-captura-de-mudancas]
---
# Modelagem em bancos não relacionais

Este tópico assume que a família de banco já foi escolhida; os critérios de escolha estão em [19](./19-escolha-do-modelo-de-dados.md). Chave-valor usado como cache está em outro assunto (`../escalabilidade-e-performance/`); consistência eventual e resolução de conflitos em teoria estão em `../sistemas-distribuidos-e-consistencia/`. Colunas JSON dentro de banco relacional estão em [07](./07-padroes-de-modelagem-recorrentes.md). Desnormalização no relacional está em [06](./06-desnormalizacao-consciente.md); índices em geral em [09](./09-indices.md); transações em [12](./12-transacoes-e-niveis-de-isolamento.md); particionamento e sharding em [16](./16-particionamento.md) e [18](./18-sharding.md).

## Conceitos

**Inversão do processo.** No relacional, modela-se o domínio normalizado e as consultas vêm depois, porque o otimizador e os joins absorvem consultas novas. Nos bancos não relacionais de agregados (chave-valor, documentos, wide-column), o modelo é derivado das consultas: sem a lista de padrões de acesso não há como decidir chaves, agrupamento nem índices. Entidades e relacionamentos do modelo conceitual ([02](./02-modelagem-conceitual.md)) continuam sendo a matéria-prima, mas o desenho físico nasce dos padrões de acesso.

**Agregado.** Unidade de armazenamento e de acesso: uma estrutura rica de dados fortemente relacionados, lida e gravada junta. Chave-valor, documentos e famílias de colunas são "orientados a agregados"; grafos não são. O agregado é também a unidade natural de distribuição (o que é acessado junto fica junto, no mesmo nó). O custo: consultas que cortam agregados por outro eixo (ex.: vendas por produto atravessando pedidos) são caras e exigem cópias, visões materializadas ou processamento em lote.

**Padrão de acesso.** Uma operação concreta da aplicação, descrita com: entrada (chaves/filtros), saída (campos), ordenação, volume esperado, frequência (leituras/s, escritas/s), latência alvo e consistência exigida. É o insumo do modelo.

**Esquema implícito (schema-on-read).** O banco não impõe estrutura; a aplicação assume uma. O esquema existe, mas vive no código. Consequência: leitores precisam tolerar vários formatos coexistindo, e a evolução é responsabilidade da aplicação.

**Famílias e o que modelar em cada uma.**

| Família | Unidade | Decisão central de modelagem |
|---|---|---|
| Chave-valor | valor opaco ou semiestruturado por chave | desenho da chave; sem consulta por conteúdo |
| Documentos | documento hierárquico em coleção | embutir × referenciar; índices secundários |
| Wide-column / chave composta | linha/item em partição, ordenado por chave de ordenação | chave de partição + chave de ordenação; uma tabela por consulta |
| Grafo de propriedades | nós, relacionamentos, propriedades | quais conceitos viram nó, relação ou propriedade; direção e tipos |

**Chave de partição e de ordenação.** A chave de partição passa por uma função de hash e define em que nó/partição o dado mora; todos os itens com a mesma chave de partição formam uma coleção contígua. A chave de ordenação (ou de clustering) ordena os itens dentro da partição e permite leituras por faixa e prefixo. Uma consulta eficiente fixa a chave de partição por igualdade e restringe a de ordenação por igualdade, faixa ou prefixo.

**Limites duros costumam ditar o modelo.** Tamanho máximo de item/documento (da ordem de centenas de KB a poucos MB), teto de vazão por partição, tamanho de coleção de itens quando há índice local, número de índices secundários e tamanho de transação. Consulte o limite do produto escolhido antes de fixar o modelo.

## Regras

### Processo

1. **DEVE** listar os padrões de acesso antes de desenhar qualquer estrutura, com entrada, saída, ordenação, frequência, volume e consistência exigida; para sistema existente, extrair da telemetria/logs de consultas. Porque: o modelo é função dessa lista; modelar entidades primeiro reproduz o relacional e força scans ou joins na aplicação.
2. **DEVE** mapear cada padrão de acesso para a estrutura que o atende com o menor número de requisições (idealmente uma) e registrar o mapeamento (tabela padrão → chave/índice → consulta). Porque: torna o modelo auditável e mostra quais padrões ficaram sem suporte.
3. **DEVE** tratar a lista de padrões como contrato: padrão novo exige revisão de modelo, não "uma consulta a mais". Porque: nesses bancos acesso novo pode exigir novo índice, nova cópia ou reescrita de itens existentes.
4. **DEVERIA** classificar os padrões por criticidade e volume e otimizar o modelo para os poucos dominantes, atendendo os raros por índice secundário, cópia assíncrona ou processamento em lote. Porque: modelo único perfeito para tudo não existe; o caso raro não deve deformar o caso típico.
5. **DEVERIA** validar o modelo com carga representativa (volume, distribuição de chaves, tamanho de item) antes de produção. Porque: hot spots e itens gigantes só aparecem com dados realistas.
6. **EVITAR** análise ad hoc e relatórios cruzando agregados no banco operacional. Porque: o modelo foi otimizado para outros eixos; use cópia analítica ([21](./21-oltp-olap-e-armazenamento-colunar.md), [23](./23-cdc-captura-de-mudancas.md)).

### Agregados e documentos

7. **DEVE** agrupar no mesmo agregado o que é lido e gravado junto ("dados acessados juntos ficam juntos"). Porque: uma leitura, uma escrita atômica, localidade na distribuição.
8. **DEVE** embutir quando a relação é "contém/tem um", os dados são consultados e atualizados juntos, e o lado embutido tem cardinalidade pequena e limitada. Porque: evita junções na aplicação e dá atomicidade de escrita em um único documento.
9. **DEVE** referenciar quando o lado filho tem alta cardinalidade, cresce sem limite, é escrito em momentos diferentes, pode existir sem o pai, ou o tamanho combinado pesa em memória/banda. Porque: crescimento ilimitado estoura o limite de tamanho e degrada índices e leituras.
10. **DEVE** impor limite superior explícito a qualquer lista embutida (tamanho máximo, ou migrar para referência/bucket ao ultrapassar). Porque: lista sem teto é bomba-relógio de tamanho de item.
11. **DEVERIA** usar *subset*: embutir só os N itens mais acessados (ex.: 5 avaliações mais recentes) e manter o restante em coleção própria. Porque: reduz tamanho do documento e working set mantendo o caso comum em uma leitura.
12. **DEVERIA** usar *referência estendida*: copiar para o pai apenas os poucos campos do referenciado usados no caso comum (nome, id), mantendo o resto por referência. Porque: remove a junção do caminho quente com duplicação mínima.
13. **DEVE** classificar todo dado duplicado e decidir a política de atualização: imutável (data de criação) duplica livremente; temporal/histórico (endereço do pedido no momento da compra) é cópia intencional que não deve ser sincronizada; sensível a obsolescência (estoque) exige atualização transacional; tolerante (recomendações) pode ser atualizado em segundo plano. Porque: duplicação sem política vira inconsistência.
14. **EVITAR** duplicar dado que muda com frequência em muitos itens. Porque: o custo e o risco da atualização crescem com o número de cópias; prefira referência.
15. **EVITAR** muitas coleções/tabelas minúsculas para variações do mesmo conceito. Porque: aumenta custo operacional; consolide com campo discriminador de tipo (polimorfismo).
16. **EVITAR** documentos inchados com campos raramente lidos. Porque: toda leitura paga o tamanho; mova o frio para outro documento e use projeção.

### Chaves: chave-valor e wide-column

17. **DEVE** escolher chave de partição com alta cardinalidade e acesso uniforme (ex.: id de usuário com muitos usuários, id de dispositivo com tráfego similar). Porque: a vazão por partição é limitada; poucos valores ou um valor dominante criam partição quente com estrangulamento.
18. **EVITAR** chave de partição de baixa cardinalidade (status, tipo, país com poucos valores) ou temporal puro (dia/hora corrente). Porque: toda a escrita atual cai em uma partição.
19. **DEVE** manter cada partição/coleção de itens limitada em tamanho e em número de itens (a diretriz de um dos guias é da ordem de 100 mil valores e 100 MB por partição). Porque: partições gigantes degradam leitura, reparo, compactação e rebalanceamento.
20. **DEVE** incluir um componente de limitação temporal (bucket de dia, mês, janela) na chave de partição de dados que crescem indefinidamente por entidade (séries, logs, mensagens). Porque: sem ele a partição do entidade mais ativa cresce sem teto.
21. **DEVE** aplicar *write sharding* quando uma única chave lógica recebe mais escrita do que uma partição suporta: acrescentar sufixo à chave de partição, aleatório (máxima dispersão, leitura exige consultar todos os sufixos e mesclar) ou calculado a partir de um atributo consultável, como hash do id do pedido (permite leitura pontual e ainda exige consultar todos os sufixos para varrer o grupo). Porque: expande o espaço de chaves e distribui a escrita; o preço é leitura em leque.
22. **DEVE** modelar a chave de ordenação para a ordem e os filtros de faixa que as consultas pedem (tempo, versão, prefixo hierárquico). Porque: ordenação e faixa dentro da partição são o único "índice" gratuito.
23. **DEVERIA** usar chave de ordenação composta hierárquica (`país#estado#cidade#cep`) com consulta por prefixo quando há mais de dois níveis e se quer qualquer nível trazendo os subníveis. Porque: um padrão por nível sem índice extra; não serve quando se quer só um nível sem os mais fundos.
24. **DEVERIA** colocar pai e filhos na mesma coleção de itens (mesma chave de partição, tipos distinguidos por prefixo da chave de ordenação) quando o padrão é "traga o pai e seus filhos". Porque: uma consulta emula o join.
25. **DEVE** em wide-column com consulta fixa: uma tabela por consulta, copiando a entidade para quantas tabelas forem necessárias, e manter as cópias por escrita múltipla. Porque: sem joins e sem índice barato, a leitura de tabela única só se obtém duplicando na escrita.
26. **EVITAR** projetar a chave de partição a partir da chave primária natural do modelo relacional sem checar uniformidade de acesso. Porque: id único não implica carga uniforme.

### Single-table e tabelas múltiplas

27. **DEVERIA** usar tabela única (vários tipos de entidade na mesma tabela, chaves genéricas) quando há padrões que leem várias entidades juntas e latência/custo de leitura dominam. Porque: a coleção de itens "pré-junta" entidades e elimina requisições em série.
28. **DEVERIA** usar tabelas separadas quando as entidades não são consultadas juntas, têm requisitos operacionais distintos (backup, criptografia, retenção, fluxo de mudanças, camada de armazenamento) ou a equipe valoriza agilidade e clareza sobre o último ganho de desempenho. Porque: tabela única acopla ciclo de vida, backup, permissões e fluxo de mudanças de tudo, tem curva de aprendizado íngreme e dificulta análise.
29. **EVITAR** tabela única quando as consultas são expostas por resolvedores independentes por entidade (ex.: camada de consulta federada), ou o produto de acesso mapeia uma classe por tabela. Porque: perde-se o benefício e mantêm-se os custos.
30. **DEVE** em tabela única documentar o dicionário de chaves (formato de cada prefixo, tipo de item, padrões que cada chave atende) e ler/escrever só por camada de acesso dedicada. Porque: chaves genéricas são ilegíveis sem convenção.

### Relacionamentos

31. **DEVE** escolher para cada relação 1:N entre: lista embutida no pai (limitada, sem consulta direta nos filhos); cópia do dado do pai em cada filho (dado imutável ou raramente alterado); mesma coleção de itens com chave composta (padrão geral); índice secundário (quando a chave primária já serve a outro fim ou há vários níveis). Porque: cada opção troca atomicidade, duplicação e flexibilidade de consulta.
32. **DEVE** modelar N:N em chave composta/wide-column com lista de adjacência: cada entidade é uma partição; cada relação é um item na partição de um lado, com a chave de ordenação igual ao id do outro lado; o sentido inverso sai de índice secundário com chaves invertidas (ou de item duplicado). Porque: duplicação mínima e consulta "todos os relacionados" por uma requisição.
33. **DEVERIA** em documentos modelar N:N com array de referências do lado de menor cardinalidade (ou coleção associativa quando a relação tem atributos ou é grande). Porque: array embutido só é seguro quando limitado.
34. **DEVE** aceitar que consulta não prevista custa caro: o plano é índice adicional, nova cópia ou exportação para sistema analítico, não consulta de varredura em produção. Porque: varredura em banco de agregados lê tudo e compete com a carga operacional.

### Índices secundários

35. **DEVE** manter o menor número possível de índices secundários, cada um ligado a um padrão de acesso nomeado. Porque: cada índice consome armazenamento, memória e custo de escrita; os não usados só pioram escritas.
36. **DEVE** projetar para o índice apenas os atributos que as consultas dele retornam; projeção total em tabela com muita escrita pode dobrar o custo de escrita e de armazenamento. Porque: toda atualização de atributo projetado reescreve o índice; atributo não projetado força segunda leitura do item.
37. **DEVE** tratar índice secundário global como eventualmente consistente com a tabela base e com vazão própria que pode estrangular a tabela. Porque: lag e hot spot no índice repercutem na escrita base.
38. **DEVERIA** sobrecarregar um índice (atributo genérico cujo significado depende do tipo do item) para atender vários padrões com um só índice, e usar índice esparso (só itens que têm o atributo entram) para consultas sobre subconjunto raro (ex.: "pedidos abertos"). Porque: reduz o número de índices e seu custo.
39. **EVITAR** índice local de partição quando a coleção de itens pode ultrapassar o teto de tamanho do produto, ou quando ele não pode ser removido depois de criado. Porque: ao passar do teto as escritas falham; decisão irreversível.
40. **DEVERIA** em documentos indexar campos usados em filtro, ordenação e junção; usar índice composto na ordem igualdade, ordenação, faixa. Porque: reduz CPU e E/S; veja [09](./09-indices.md).

### Grafos de propriedades

41. **DEVE** partir das perguntas (casos de uso) e das travessias esperadas: extrair entidades, desenhar o modelo inicial, testar as perguntas contra ele (de preferência com dados de teste e medição de desempenho) e só então carregar. Porque: o grafo se modela pelas travessias, e refatorar grafo povoado é caro.
42. **DEVE** modelar como **nó** o que tem identidade e conexões próprias (e vira ponto de partida ou de passagem de travessia); como **relacionamento** o vínculo entre dois nós, com tipo em verbo e direção; como **propriedade** o valor de contexto que não precisa de conexões. Porque: valor que precisa de conexões e foi guardado como propriedade não pode ser atravessado.
43. **DEVE** usar tipos de relacionamento específicos por semântica (`TRABALHOU_EM`, `PROXIMO_NA_PRODUCAO`) em vez de um tipo genérico com propriedade de tipo. Porque: o tipo é filtrado na travessia sem ler propriedades; dois significados no mesmo tipo contaminam as travessias.
44. **DEVE** usar nó intermediário quando um fato envolve mais de dois participantes (o grafo de propriedades não tem hiperarestas): um evento "emprego" ligando pessoa, empresa e cargo; um nó mensagem ligado a remetente e destinatários. Porque: preserva o fato como unidade e permite conectá-lo a outros nós.
45. **DEVERIA** usar nó intermediário também para reduzir a densidade de um nó com número muito grande de relações (nó-hub), por exemplo agrupando por período. Porque: travessias que passam por hub examinam todas as suas relações.
46. **DEVERIA** adotar uma única direção por relacionamento, escolhida para a leitura natural; a consulta pode atravessar nos dois sentidos. Porque: relação duplicada em dois sentidos dobra a escrita sem ganho.
47. **DEVERIA** modelar sequências e tempo com listas encadeadas (`PROXIMO`), ponteiros de cabeça/cauda/último, e intervalos de validade (`inicio`, `fim`) em relações ou nós de evento. Porque: permite consultar ordem e sobreposição por travessia.
48. **EVITAR** usar banco de grafo para agregações em massa sobre todo o conjunto, ou simular grafo em armazenamento de chave composta quando as travessias têm vários saltos com latência de milissegundos. Porque: travessia profunda em tabela de adjacência exige uma requisição por salto.

### Esquema implícito e evolução

49. **DEVE** gravar em cada documento/item um marcador explícito de versão de esquema (ex.: `schema_version`), tratando o ausente como versão 1. Porque: o leitor decide o tratamento sem inferir por presença de campos.
50. **DEVE** manter na aplicação um tratador por versão aceita e falhar de forma explícita em versão desconhecida. Porque: versões coexistem; versão inesperada não pode ser lida como se fosse outra.
51. **DEVE** escolher a estratégia de migração por tipo de dado: completa em lote (dado pequeno ou obrigatório), sob demanda na escrita/leitura (dado grande, versões antigas toleráveis), ou nenhuma (histórico imutável). Porque: sem esquema imposto, não há migração obrigatória; há decisão de custo.
52. **DEVE** seguir expandir-migrar-contrair: ler versões nova e antiga; passar a gravar a nova; migrar o legado; só então remover o tratador antigo. Porque: permite rollback e evolução sem parada ([15](./15-migrations-de-schema.md)).
53. **DEVE** prever índice duplicado durante a migração quando o campo indexado muda de lugar entre versões. Porque: consultas precisam achar as duas formas até o fim da migração.
54. **DEVERIA** ligar validação de esquema opcional no banco (tipos, enumerações, obrigatórios) assim que a estrutura estabilizar, sem exigir todos os campos. Porque: captura erro de escrita cedo sem perder flexibilidade.
55. **EVITAR** mudar o significado de um campo mantendo o nome e a versão. Porque: leitores antigos interpretam errado em silêncio.
56. **EVITAR** reestruturar a chave de partição ou de ordenação in loco. Porque: chaves não mudam; é preciso criar nova tabela/índice, copiar e trocar o acesso. Trate a chave como a decisão menos reversível.

### Consistência entre itens

57. **DEVE** tomar como padrão que a atomicidade vale dentro de um único item/documento/linha; o que precisa mudar junto de forma atômica deve morar no mesmo item. Porque: é a garantia barata e universal.
58. **DEVERIA** agrupar em um item atributos frequentemente atualizados juntos em vários itens. Porque: reduz o escopo de transações e conflitos.
59. **DEVE** quando houver transação multi-item usá-la com parcimônia: poucos itens, curta, idempotente (token de cliente), sem uso para carga em massa; contar o custo de preparar e confirmar. Porque: transações aumentam custo e conflitos e algumas não funcionam através de réplicas em regiões.
60. **DEVE** manter cópias desnormalizadas e índices próprios por um destes caminhos: escrita transacional; fluxo de mudanças com consumidor idempotente ([23](./23-cdc-captura-de-mudancas.md)); ou reconciliação periódica que compara origem e cópias. Porque: falha entre a escrita da origem e das cópias é certa em escala.
61. **DEVE** tornar idempotentes e reentrantes as operações que mantêm cópias. Porque: o consumidor de fluxo reprocessa e recebe fora de ordem.
62. **EVITAR** assumir integridade referencial: o banco não impede referência pendente. Porque: remoção do pai deixa órfãos; trate com remoção em cascata na aplicação, verificação periódica ou aceitar leitura tolerante.
63. **EVITAR** depender de ordem global ou de leitura imediata após escrita em índice secundário. Porque: índices e réplicas convergem depois da tabela base.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há lista de padrões de acesso estável | Modele a partir dela e valide cada padrão | Não escolha chaves ainda; levante os padrões primeiro |
| Sub-entidade é "parte de" e lida sempre com o pai | Embuta | Referencie |
| Sub-entidade cresce sem limite ou escrita independente | Referencie (coleção própria, chave do pai) | Embuta com limite superior |
| Pai precisa só de alguns campos do referenciado | Referência estendida | Referência pura |
| Documento grande, caso comum usa poucos itens | Subset | Mantenha embutido |
| Série temporal ou fluxo de eventos por entidade | Bucket por janela (documento) ou chave de partição com janela temporal | Um item por evento só se o volume for baixo |
| Dado copiado muda raramente ou nunca | Duplique | Referencie, ou aceite atualização assíncrona |
| Dado copiado é histórico (valor no momento do fato) | Duplique e não sincronize | Referencie se o valor atual for o desejado |
| Uma chave lógica recebe mais escrita do que uma partição suporta | Write sharding (sufixo calculado se há leitura pontual) | Chave natural sem sufixo |
| Leitura precisa de todos os sufixos de um grupo | Consulta em leque paralela e mescla na aplicação | Reconsidere o agrupamento |
| Padrões leem várias entidades juntas, latência crítica | Tabela única com coleção de itens | Tabela por entidade |
| Consulta alternativa por outro atributo | Índice secundário projetando só o necessário | Cópia em outra tabela (se índice não escala) |
| Muitos padrões, poucos índices permitidos | Sobrecarga de índice e índice esparso | Mais tabelas |
| N:N sem atributos na relação | Lista de adjacência/array limitado | Coleção/item associativo |
| Travessia de vários saltos com baixa latência | Banco de grafo | Adjacência em chave composta só para 1–2 saltos |
| Relação tem mais de dois participantes (grafo) | Nó intermediário | Relacionamento direto |
| Valor precisa de conexões próprias (grafo) | Nó | Propriedade da relação ou do nó |
| Operação precisa de atomicidade em vários itens | Reagrupar em um item; senão transação curta | Fluxo de mudanças com reconciliação |
| Esquema vai mudar sem parada | Versão explícita + tratador por versão + migração gradual | Migração em lote com janela |
| Análise cruzando agregados | Cópia analítica via fluxo de mudanças | Consultas de varredura limitadas e fora de pico |

> Nota (posição minoritária): tabela única é apresentada por vários guias como padrão avançado de desempenho, mas há posição de que, para aplicações novas cujo modelo ainda muda, tabelas separadas por entidade (estilo "relacional com chaves") são preferíveis pela agilidade, aceitando requisições seriais. O guia oficial de um fornecedor trata as duas como igualmente válidas e escolhe pela correlação de acesso e pelas necessidades operacionais. Esta base recomenda a escolha por correlação de acesso.

> Nota (posição minoritária): a visão clássica de bancos de agregados trata o grafo como família à parte (não orientada a agregados). Adotamos essa separação: grafos se modelam pelas travessias, não pelo agregado.

## Checklist

**Ao planejar**

- [ ] Lista de padrões de acesso com entrada, saída, ordenação, frequência, volume e consistência.
- [ ] Padrões classificados por criticidade; os raros marcados como candidatos a cópia assíncrona ou lote.
- [ ] Limites do produto levantados (tamanho de item, vazão por partição, número de índices, tamanho de transação).
- [ ] Para cada padrão: chave/índice/consulta que o atende em uma requisição.
- [ ] Para cada relação: embutir, referenciar ou copiar, com justificativa de cardinalidade e crescimento.
- [ ] Chave de partição com cardinalidade alta e acesso uniforme; janela temporal onde há crescimento ilimitado.
- [ ] Política de atualização para cada dado duplicado.
- [ ] Estratégia de versão de esquema e de migração definida antes do primeiro dado gravado.
- [ ] Plano de consistência entre cópias (transação, fluxo de mudanças ou reconciliação).
- [ ] Padrões sem suporte declarados e destino das análises definido.

**Ao revisar**

- [ ] Nenhuma lista embutida sem limite superior.
- [ ] Nenhum índice sem padrão de acesso associado; projeções mínimas.
- [ ] Nenhuma consulta de varredura no caminho quente.
- [ ] Teste de carga com distribuição de chaves realista: sem partição quente nem partição gigante.
- [ ] Todo documento/item tem marcador de versão; leitor falha em versão desconhecida.
- [ ] Operações que mantêm cópias são idempotentes e têm reconciliação.
- [ ] Dicionário de chaves documentado (tabela única) e acesso só por camada dedicada.
- [ ] Grafo: nós, tipos e direções conferidos contra as perguntas; sem hub não tratado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Modelo desenhado a partir do diagrama de entidades, consultas "descobertas" depois | Voltar à lista de padrões de acesso e refazer chaves |
| Array embutido que só cresce (seguidores, eventos, comentários) | Coleção própria com chave do pai, ou bucket com teto |
| Chave de partição por dia, status ou tipo | Chave de alta cardinalidade; sufixo calculado para dispersar |
| Uma entidade dominante com tráfego muito superior às demais na mesma chave | Write sharding ou dividir a entidade |
| Partição/coleção de itens que cresce indefinidamente por entidade | Bucket temporal na chave de partição |
| Varredura (scan) com filtro para atender consulta frequente | Índice ou cópia desenhados para esse padrão |
| Muitos índices secundários com projeção total | Remover os sem uso; projetar só o necessário; sobrecarregar índice |
| Índice local sujeito a coleção de itens enorme | Índice global, ou outra chave |
| Junções na aplicação em laço (N+1 requisições) | Embutir/copiar campos lidos juntos; mesma coleção de itens |
| Dado duplicado sem dono nem política de atualização | Classificar (imutável/histórico/sensível/tolerante) e definir quem atualiza |
| Documentos com campos opcionais proliferando sem versão | Marcador de versão e tratadores |
| Mudança de semântica de campo sem trocar nome/versão | Novo campo ou nova versão |
| Transação multi-item para quase toda escrita | Reagrupar atributos em um item; fluxo de mudanças |
| Referência para entidade removida | Remoção coordenada, verificação periódica ou leitura tolerante |
| Grafo com tipo de relação genérico e propriedade de tipo | Tipos específicos por semântica |
| Valor com conexões próprias guardado como propriedade | Promover a nó |
| Nó-hub com milhões de relações no caminho de travessia | Nós intermediários por período/categoria |
| Relação com três ou mais participantes forçada em aresta | Nó intermediário (evento/fato) |
| Banco de agregados usado para análise de varredura total | Cópia para armazenamento analítico |

## Exemplo agnóstico

Domínio: loja com clientes, pedidos e itens. Lista de padrões de acesso (P) e mapeamento.

```text
P1  obter cliente por id                              -> leitura pontual, frequência alta
P2  listar pedidos de um cliente, mais recentes antes -> faixa ordenada por data, paginada
P3  obter pedido com seus itens                       -> uma consulta (pedido + itens juntos)
P4  listar pedidos abertos de um dia                  -> índice esparso por "aberto"
P5  obter pedidos que contêm o produto X              -> N:N pedido-produto (adjacência inversa)
P6  contagem de vendas por produto no mês             -> fora do banco operacional (cópia analítica)
```

Modelo de chave composta (tabela única, chaves genéricas PK/SK, prefixo indica o tipo):

```text
PK              SK                      tipo      atributos
CLIENTE#c1      PERFIL                  cliente   nome, email, schema_version=2
CLIENTE#c1      PEDIDO#2026-11-30#p9    pedido    status(cópia), total(cópia), nome_cliente(cópia)      <- P2: faixa por SK
PEDIDO#p9       CAB                     pedido    cliente_id, criado_em, status, total, endereco_na_compra(histórico)
PEDIDO#p9       ITEM#prod7              item      qtd, preco_na_compra, nome_produto(cópia)  <- P3: PK=PEDIDO#p9
PRODUTO#prod7   PEDIDO#p9               relação   qtd                                     <- P5: PK=PRODUTO#prod7
ABERTO#2026-11-30  PEDIDO#p9            índice    (só existe se status=aberto)            <- P4: esparso, sufixo se quente

consultas:
P1: ler(PK=CLIENTE#c1, SK=PERFIL)
P2: consultar(PK=CLIENTE#c1, SK começa com PEDIDO#, ordem desc, limite 20)
P3: consultar(PK=PEDIDO#p9)                     # cabeçalho + itens, uma requisição
P5: consultar(PK=PRODUTO#prod7, SK começa com PEDIDO#)
P4: consultar(PK=ABERTO#2026-11-30)             # +sufixo calculado se o volume diário passar o teto
```

Decisões embutidas: itens são coleção própria do pedido (limitada pelo negócio, lida junto); `nome_cliente` e `nome_produto` são cópias de campos que mudam raramente (referência estendida); `preco_na_compra` e `endereco_na_compra` são cópias históricas e não se sincronizam; a linha `PRODUTO#…/PEDIDO#…` é adjacência duplicada para P5, mantida na mesma transação curta que grava o pedido; `status` e `total` têm fonte em `PEDIDO#…/CAB` e uma cópia em `CLIENTE#…/PEDIDO#…` para P2: toda mudança grava, na mesma transação curta e condicionada ao `status` atual do `CAB`, o `CAB`, a cópia e a criação ou remoção de `ABERTO#…` (até três escritas por mudança; se esse custo pesar, guarde só a cópia das chaves e leia o `CAB`); P6 sai por fluxo de mudanças para armazenamento analítico.

Mesmo domínio em documentos, com a regra de limite:

```text
pedido { _id, cliente_id, cliente: {id, nome},        // referência estendida
         itens: [ {produto_id, nome, qtd, preco} ],   // embutido, máx. 200 (teto de negócio)
         status, criado_em, schema_version: 2 }
cliente { _id, nome, email, ultimos_pedidos: [ids x 5] }  // subset
// pedido com mais de 200 itens -> coleção "item_pedido" com pedido_id (referência)
```

Leitura tolerante a versão:

```text
funcao ler_pedido(doc):
    v = doc.schema_version ou 1
    se v == 1: retorna converter_v1(doc)
    se v == 2: retorna doc
    senão: erro("versão de esquema desconhecida: " + v)
```

Grafo (perguntas: "quem trabalhou na mesma empresa no mesmo período?"):

```text
(:Pessoa)-[:TEVE]->(:Emprego {inicio, fim})-[:NA]->(:Empresa)
(:Emprego)-[:COMO]->(:Cargo)          // evento com 3 participantes -> nó intermediário
consulta: Pessoa A -> Emprego -> Empresa <- Emprego <- Pessoa B, com sobreposição de [inicio, fim]
```

## Referências

**Livros**

- Pramod J. Sadalage e Martin Fowler, *NoSQL Distilled*, parte sobre modelos de dados orientados a agregados — https://martinfowler.com/books/nosql.html — embasa: agregado como unidade de armazenamento, distribuição e persistência poliglota (página oficial do livro; sumário completo não consta nela).
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo "Data Models and Query Languages" — https://dataintensive.net/ — embasa: página oficial do livro, usada apenas como indicação do tratamento de modelos de dados e de esquema na leitura (sem conteúdo de capítulo na página).
- Alex DeBrie, *The DynamoDB Book* — https://www.alexdebrie.com/posts/dynamodb-single-table/ e https://www.alexdebrie.com/posts/dynamodb-one-to-many/ — embasa: estratégias de modelagem 1:N, tabela única e quando não usá-la (artigos do autor derivados do livro).

**Artigos/papers**

- Giuseppe DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store* (SOSP 2007) — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — embasa: modelo chave-valor com valores opacos (objetos pequenos), sem operações que atravessem itens, e versões divergentes reconciliadas com relógios vetoriais.
- Fay Chang et al., *Bigtable: A Distributed Storage System for Structured Data* (2006) — https://research.google/pubs/bigtable-a-distributed-storage-system-for-structured-data/ — embasa: apenas o resumo (modelo simples com controle dinâmico de layout e formato); o texto completo não foi lido.

**Blogs**

- Martin Fowler, *AggregateOrientedDatabase* — https://martinfowler.com/bliki/AggregateOrientedDatabase.html — embasa: definição de banco orientado a agregados, vantagens, limites em consultas entre agregados, relação com DDD.
- MongoDB Blog, *Building with Patterns: The Schema Versioning Pattern* — https://www.mongodb.com/company/blog/building-with-patterns-the-schema-versioning-pattern — embasa: marcador de versão, tratadores por versão, estratégias de migração, índices duplicados.
- MongoDB Blog, *Building with Patterns: The Extended Reference Pattern* — https://www.mongodb.com/company/blog/building-with-patterns-the-extended-reference-pattern — embasa: referência estendida e seus trade-offs.
- MongoDB Blog, *Building with Patterns: The Bucket Pattern* — https://www.mongodb.com/company/blog/building-with-patterns-the-bucket-pattern — embasa: agrupamento de séries temporais em documentos de janela.
- MongoDB Blog, *Building with Patterns: A Summary* — https://www.mongodb.com/company/blog/building-with-patterns-a-summary — embasa: catálogo de padrões (subset, computed, outlier, polimórfico, árvore, versionamento de documento).

**Sites/guias de referência**

- Documentação do MongoDB, *Data Modeling* — https://www.mongodb.com/docs/manual/data-modeling/ — embasa: modelar conforme padrões de acesso, dados acessados juntos ficam juntos.
- Documentação do MongoDB, *Data Modeling Best Practices* — https://www.mongodb.com/docs/manual/data-modeling/best-practices/ — embasa: critérios embutir × referenciar, classes de dado duplicado, atomicidade por documento, custo de índices, validação de esquema.
- Documentação do MongoDB, *Schema Design Anti-Patterns* — https://www.mongodb.com/docs/manual/data-modeling/design-antipatterns/ — embasa: arrays ilimitados, muitas coleções, índices desnecessários, documentos inchados.
- Documentação do MongoDB, *Design Patterns* — https://www.mongodb.com/docs/manual/data-modeling/design-patterns/ — embasa: lista de padrões de projeto (versionamento, arquivamento, coleção única).
- Documentação do Amazon DynamoDB, *First steps for modeling relational data* — https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-modeling-nosql.html — embasa: levantar padrões de acesso antes do esquema; tabela única, múltiplas tabelas e agregados.
- Documentação do Amazon DynamoDB, *Data modeling foundations* — https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/data-modeling-foundations.html — embasa: vantagens e desvantagens de tabela única × múltiplas tabelas.
- Documentação do Amazon DynamoDB, *Partition key design* — https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html e https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-uniform-load.html — embasa: limites de vazão por partição e uniformidade da chave.
- Documentação do Amazon DynamoDB, *Write sharding* — https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-sharding.html — embasa: sufixo aleatório e calculado.
- Documentação do Amazon DynamoDB, *Secondary index guidelines* — https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-indexes-general.html — embasa: custo de índices, projeções, tetos do índice local.
- Documentação do Amazon DynamoDB, *GSI overloading* — https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-gsi-overloading.html — embasa: índice sobrecarregado.
- Documentação do Amazon DynamoDB, *Adjacency lists and materialized graph* — https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-adjacency-graphs.html — embasa: N:N por lista de adjacência e grafo em chave composta; limite para travessias de vários saltos.
- Documentação do Amazon DynamoDB, *Transactions* — https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html — embasa: limites e custo de transações multi-item, idempotência, agrupar atributos em um item.
- Documentação do Apache Cassandra, *Data modeling* — https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/intro.html — embasa: modelagem guiada por consulta, chave de partição/clustering, desnormalização, tamanho de partição.
- Documentação do Neo4j, *Graph data modeling* — https://neo4j.com/docs/getting-started/data-modeling/ — embasa: partir de casos de uso, nós, relacionamentos, propriedades, rótulos, refinamento.
- Documentação do Neo4j, *Modeling designs* — https://neo4j.com/docs/getting-started/data-modeling/modeling-designs/ — embasa: nós intermediários, relacionamento × propriedade, direção, listas encadeadas, intervalos de tempo.
