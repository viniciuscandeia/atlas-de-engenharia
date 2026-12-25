---
assunto: apis-e-contratos
topico: 09-paginacao
resumo: "Como paginar coleções em APIs: deslocamento, página, conjunto de chaves e cursor opaco, com ordenação total, limites de página, contagem total, links, expiração e migração."
quando_ler: "ao projetar qualquer endpoint que devolve uma coleção, ao escolher a técnica de paginação, ao receber relato de itens duplicados ou perdidos entre páginas, ou ao adicionar paginação a um endpoint existente"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/05-apis-de-consulta-em-grafo, apis-e-contratos/07-convencoes-de-representacao-de-dados, apis-e-contratos/08-filtragem-ordenacao-e-projecao, apis-e-contratos/10-formato-de-erro, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/25-antipadroes-e-criterios-de-escolha-em-apis, banco-de-dados/09-indices, banco-de-dados/10-otimizacao-de-consultas]
---
# Paginação

## Conceitos

**Paginação** é a divisão do resultado de uma consulta sobre coleção em blocos (páginas) entregues em chamadas sucessivas. Resolve três problemas: limitar memória, tempo e banda por resposta; dar ao cliente um ponto de retomada; e proteger o servidor de consultas sem limite. Ela é parte do contrato: tamanho padrão, máximo, ordem, sinal de fim e comportamento sob escrita concorrente são promessas públicas.

Quatro técnicas, distintas pela forma de identificar a posição:

| Técnica | Posição identificada por | Mapeamento típico no armazenamento |
|---|---|---|
| **Por deslocamento** | quantos itens pular + quantos devolver | `LIMIT n OFFSET k` |
| **Por número de página** | índice da página (equivale a `deslocamento = tamanho × (página − 1)`) | idem, com aritmética |
| **Por conjunto de chaves** (keyset, método seek) | valores das chaves de ordenação do último item visto | `WHERE (chaves) > (valores) ORDER BY chaves LIMIT n` |
| **Por cursor opaco** | token emitido pelo servidor que codifica a posição | qualquer uma das anteriores, escondida atrás do token |

Relação entre elas: conjunto de chaves é uma estratégia de **execução** (a consulta); cursor opaco é uma estratégia de **contrato** (o que o cliente vê). O cursor opaco costuma carregar os valores de chaves do último item, mas também pode carregar um deslocamento. Por isso o cursor permite trocar a técnica interna sem quebrar clientes.

**Modelo mental.** Deslocamento e página são posições *posicionais* (o "décimo item"): se a coleção muda, o décimo item é outro. Chave e cursor são posições *ancoradas em dados* (o "item depois de X"): a âncora continua válida quando itens são inseridos antes dela.

**Por que deslocamento degrada.** O armazenamento não consegue "saltar" k linhas sem produzi-las e descartá-las: o custo cresce linearmente com a profundidade (páginas fundas custam O(k + n)). Soma-se a instabilidade: uma inserção no início desloca todos os itens seguintes e a próxima página repete um item já visto; uma remoção produz salto (um item nunca é visto). Cada janela é calculada contra um estado diferente da coleção.

**Por que conjunto de chaves funciona.** O filtro "depois da última chave vista" é um predicado de faixa sobre colunas ordenadas e indexadas. O banco inicia a leitura no ponto exato (custo independente da profundidade) e escritas fora da janela não alteram o que vem depois da âncora. Preço: não há salto para página arbitrária e a consulta é mais difícil de escrever corretamente.

**Garantias reais.** Nenhuma técnica sem snapshot entrega uma visão consistente no tempo. Com âncora em dados, o cliente nunca vê o mesmo item duas vezes por causa de inserções e remoções, mas pode não ver itens inseridos *antes* da âncora após ela passar, e itens cuja chave de ordenação muda (por exemplo, "última atualização") podem aparecer duas vezes ou nunca. Só um snapshot (leitura em versão fixa, ou conjunto de IDs materializado) dá consistência de ponto no tempo, a custo de armazenamento e expiração.

**Fora de escopo (apontamentos).** Índices e planos de consulta que sustentam a ordenação paginada: [índices](../banco-de-dados/09-indices.md) e [otimização de consultas](../banco-de-dados/10-otimizacao-de-consultas.md). Exportação em lote pedida pelo usuário (volume total, não navegação): [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/). Listas virtualizadas e rolagem infinita no cliente: [arquitetura de clientes](../arquitetura-de-clientes/).

**Metadados de resposta.** Uma resposta paginada carrega: os itens; o sinal de continuação (cursor do próximo bloco ausente/vazio no fim, ou indicador booleano "há mais"); opcionalmente cursor do bloco anterior, links de navegação e contagem total.

## Regras

1. **DEVE** paginar toda coleção que possa crescer sem limite, desde a primeira versão do endpoint. Porque: adicionar paginação depois muda o comportamento de clientes existentes (a resposta deixa de ser completa) e é mudança incompatível.
2. **DEVE** impor um tamanho de página padrão finito e um máximo, aplicados de verdade no servidor. Porque: um padrão infinito ou um máximo ausente permite consulta ilimitada e é vetor de exaustão de recursos.
3. **DEVE** tratar tamanho de página omitido ou zero como "usar o padrão" (sem erro), valor acima do máximo como "reduzir ao máximo" e valor negativo como erro de validação do cliente. Porque: comportamento previsível e tolerante evita falhas por diferença de limite entre versões; negativo é erro inequívoco ([formato de erro](./10-formato-de-erro.md)).
4. **DEVE** documentar que o servidor pode devolver menos itens que o pedido, inclusive zero, mesmo havendo mais dados; o único sinal de fim é a ausência do cursor/indicador de continuação. Porque: filtros aplicados após a leitura, limites de tempo e itens ocultos por permissão tornam páginas curtas legítimas; cliente que usa "página curta = fim" perde dados.
5. **DEVE** definir uma ordenação **total e determinística** para toda coleção paginada: as chaves de ordenação do cliente (ou o padrão do servidor) mais um critério de desempate único e imutável (normalmente o identificador do recurso) como última chave. Porque: sem desempate, itens com chave igual saem em ordem arbitrária entre chamadas e páginas se sobrepõem ou pulam itens.
6. **DEVE** usar em cada chave da continuação a direção da ordenação dela, e inverter *todas* as comparações e direções ao paginar para trás. Com direções mistas (`a asc, b desc`), **DEVE** usar a forma expandida por chave (`a > :a OU (a = :a E b < :b)`), nunca comparação de tuplas. Porque: a comparação de tuplas aplica um único sentido a todas as chaves, e inverter parcialmente quebra a equivalência com a ordem total.
7. **DEVE** tornar o cursor opaco: string segura para URL, sem estrutura documentada, que o cliente só recebe e devolve inalterado. Porque: opacidade permite trocar a técnica, os campos e a codificação sem quebrar clientes. Codificação reversível simples (Base64 de texto legível) **não** conta como opacidade; clientes a decodificam e passam a depender dela.
8. **DEVE** tratar o cursor como indicação de **onde continuar**, nunca como autorização: autenticar e autorizar a cada requisição, com ou sem cursor, e nunca incluir dados sensíveis legíveis no token. Porque: o cursor circula em URLs, logs e histórico e pode ser copiado ou forjado.
9. **DEVE** assinar ou proteger contra adulteração (assinatura ou autenticação) todo cursor que codifique valores usados diretamente em consultas, e validar seu conteúdo como entrada não confiável (tipos, faixas, parametrização da consulta). Porque: cursor forjado é entrada controlada pelo atacante e vetor de injeção ou de enumeração fora do escopo permitido.
10. **DEVE** vincular o cursor ao contexto da consulta (filtros, ordenação, versão do schema do cursor) ou rejeitar a requisição quando os demais argumentos diferirem dos usados para emitir o cursor. Porque: reutilizar cursor com filtro ou ordem diferente produz resultados incoerentes sem erro visível. Só o tamanho da página pode variar entre chamadas.
11. **DEVE** devolver erro de validação específico e distinguível para cursor malformado, adulterado ou expirado, com orientação de recomeçar a listagem. Porque: o cliente precisa diferenciar "recomece" de "falha transitória" e não deve receber lista vazia silenciosa.
12. **DEVE** buscar `tamanho + 1` itens (leitura antecipada) para saber se há próxima página, em vez de executar uma consulta de contagem. Porque: custo de uma linha a mais substitui uma varredura completa.
13. **DEVERIA** preferir paginação ancorada em dados (conjunto de chaves, exposta como cursor opaco) como padrão para coleções grandes ou com escrita frequente. Porque: custo constante por página e estabilidade sob escrita concorrente.
14. **DEVERIA** expor sempre o cursor como campo opaco no contrato, mesmo quando a implementação inicial for por deslocamento. Porque: permite migrar para chave depois sem mudar o contrato (ver "Migração").
15. **DEVERIA** tornar a contagem total **opcional e explícita**, documentada como estimativa quando for, e oferecê-la só quando o custo for aceitável. Porque: contar exige varredura do conjunto filtrado a cada requisição; é o custo escondido mais comum da paginação.
16. **DEVERIA** devolver links de navegação completos e prontos (próximo, anterior, primeiro, último quando existirem) quando o contrato for orientado a hipermídia ou quando clientes não precisarem montar consultas. Porque: o cliente segue o link sem conhecer a técnica; a técnica pode mudar sem alterar o cliente. Links ausentes ou nulos indicam indisponibilidade.
17. **DEVERIA** manter o mesmo nome e semântica de parâmetros e de campos de resposta de paginação em todos os endpoints da API. Porque: clientes e bibliotecas cliente implementam iteração automática uma única vez.
18. **DEVERIA** documentar o nível de consistência oferecido: "sem snapshot; itens podem ser duplicados ou pulados se a coleção mudar" ou "snapshot válido por X". Porque: a promessa precisa ser explícita para que o cliente decida se reconcilia dados.
19. **DEVERIA** manter a ordem estável entre sentidos de navegação: avançar e voltar com os mesmos argumentos devem produzir a mesma sequência (o item mais próximo do cursor fica em extremidade previsível). Porque: inversão silenciosa de ordem confunde clientes bidirecionais.
20. **DEVERIA** definir TTL explícito para cursores que dependam de estado no servidor (snapshot, resultado materializado) e documentá-lo; cursores puramente computados (valores de chaves) não precisam expirar por tempo. Porque: estado no servidor é custo retido; sem TTL vaza recurso.
21. **EVITAR** deslocamento e número de página como técnica única em coleções grandes ou voláteis. Porque: custo crescente, duplicatas e saltos.
22. **EVITAR** paginar por chave que não é única nem estável (data de atualização, pontuação, nome) sem desempate e sem aceitar o efeito de mutação da chave. Porque: item cuja chave muda entre chamadas é visto duas vezes ou nunca.
23. **EVITAR** acoplar o cursor a estruturas internas (nome de coluna, tabela, fragmento) em formato documentado. Porque: transforma detalhe interno em contrato permanente.
24. **EVITAR** aceitar `tamanho` e `cursor` e **também** número de página no mesmo endpoint sem regra de precedência. Porque: combinações ambíguas geram resultados imprevisíveis; rejeitar a combinação.
25. **EVITAR** oferecer salto arbitrário (`página = 5000`) a clientes máquina a máquina. Porque: salto é caro e raramente necessário para quem consome tudo em sequência; reserve-o para interfaces humanas com volume limitado.
26. **EVITAR** paginar em memória no servidor após carregar todo o conjunto, exceto para coleções comprovadamente pequenas. Porque: preserva a forma do contrato, mas não protege o recurso que a paginação deveria proteger.
27. **DEVE** paginar só por chaves não nulas, ou tratar o nulo na continuação (predicado por caso ou chave derivada não nula). Porque: comparar com nulo resulta em desconhecido, e as linhas com nulo somem das páginas seguintes sem erro.
28. **DEVE** gravar no cursor o valor da chave com a precisão exata do armazenamento. Porque: truncar microssegundos para milissegundos no token repete ou pula itens no limite da página.
29. **DEVE**, quando o cliente guarda o cursor e volta depois para buscar o que mudou (sincronização incremental), ordenar por uma posição que respeite a ordem de commit (posição no log de mudanças) ou parar a leitura antes da transação aberta mais antiga; e **DEVERIA** oferecer reconciliação periódica. Porque: identificador e carimbo são gerados antes do commit; a transação que confirma depois com valor menor fica atrás do cursor e nunca é entregue.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A coleção cresce sem limite ou recebe escrita frequente | Cursor opaco por conjunto de chaves | Coleção pequena e quase estática: deslocamento é aceitável, ainda sob cursor opaco |
| O cliente humano precisa saltar para a página N e o volume é limitado | Deslocamento/página, com contagem e ordenação total, documentando instabilidade | Cursor, com navegação sequencial apenas |
| O cliente percorre a coleção uma vez, do início ao fim (exportação, carga inicial) | Cursor opaco, avanço apenas | — |
| O cliente retoma do último cursor para buscar novidades (sincronização incremental) | Ordem por posição de commit ou leitura com margem atrás da transação aberta mais antiga, mais reconciliação: ver [captura de mudanças](../banco-de-dados/23-cdc-captura-de-mudancas.md), [marca d'água](../componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice.md) e [sincronização incremental](../integracao-e-legado/10-polling-e-sincronizacao-incremental.md) | Cursor por criação ou identificador só se a perda ocasional for aceitável e documentada |
| A navegação precisa de "voltar" | Cursor bidirecional (cursor do anterior, comparações invertidas) ou pilha de cursores no cliente | Apenas avançar, se voltar for desnecessário |
| A ordenação é por coluna não única | Acrescentar desempate único e imutável como última chave | Nunca paginar sem desempate |
| A ordenação usa campo que pode mudar durante a leitura | Aceitar a limitação e documentar, ou ordenar por campo imutável (criação, identificador sequencial) | Usar snapshot |
| O cliente precisa de visão consistente em um ponto no tempo | Snapshot com TTL, cursor referencia o snapshot | Documentar "sem snapshot" |
| O cliente pede contagem total | Opt-in explícito, estimativa quando o custo for alto, cap ("mais de N") | Omitir; devolver apenas indicador "há mais" |
| O cliente só precisa saber se há mais | Leitura antecipada de `n + 1` | — |
| O endpoint existe sem paginação | Introduzir paginação compatível (ver "Migração") | Endpoint novo versionado, se o contrato antigo for inviável |
| O armazenamento não suporta comparação de tuplas, ou as chaves têm direções diferentes | Reescrever a continuação com comparações escalares (`a < x OU (a = x E b < y)`), com predicado redundante para guiar o índice | Usar comparação de tuplas |
| O conjunto de resultados cruza fragmentos/shards | O cursor codifica uma posição por fragmento | Ordenação global por chave única, mesclando |
| A API é de consulta em grafo | Convenção de conexões com cursor por aresta (ver [05](./05-apis-de-consulta-em-grafo.md)) | Parâmetros e campos da API de recursos |

> Nota (posição minoritária): alguns guias de estilo admitem deslocamento como parâmetro opcional ao lado do cursor (pular itens a partir do ponto atual, p.ex. `pular = 30`), desde que, se não puder ser cumprido, devolva resultado vazio e não erro. A posição dominante é evitá-lo; use só para interfaces humanas pequenas.

> Nota (posição minoritária): uma diretriz de grande plataforma aceita explicitamente páginas sujeitas a duplicatas e saltos, "desde que documentado", em vez de exigir snapshot. É coerente com a regra 18; discorda-se apenas de tratar a limitação como aceitável por padrão em coleções voláteis.

> Nota (posição minoritária): a diretriz que exige paginação "desde o início" contrasta com abordagens que a tratam como otimização posterior. Posição dominante: incompatível adicionar depois, então paginar cedo.

## Checklist

**Ao planejar**

- [ ] A coleção pode crescer? Todo endpoint de coleção é paginado desde a v1.
- [ ] Técnica escolhida registrada com o motivo (volume, volatilidade, tipo de cliente, necessidade de salto).
- [ ] Contrato expõe cursor opaco e sinal de fim (ausência de cursor ou indicador "há mais"), mesmo se a implementação inicial for deslocamento.
- [ ] Tamanho padrão, mínimo e máximo definidos, com comportamento para omitido, zero, negativo e acima do máximo.
- [ ] Ordenação total definida: chaves permitidas + desempate único imutável. Chaves de ordenação cobertas por índice composto (ver [índices](../banco-de-dados/09-indices.md)).
- [ ] Filtros e ordenações que o cliente pode combinar são fechados em lista (ver [08](./08-filtragem-ordenacao-e-projecao.md)).
- [ ] Decisão sobre contagem total (omitida, opcional, estimativa) e custo medido.
- [ ] Decisão sobre navegação para trás, links e snapshot.
- [ ] TTL de cursores que dependam de estado no servidor.
- [ ] Erros definidos: parâmetros inválidos, cursor malformado/expirado/incompatível (ver [10](./10-formato-de-erro.md)).
- [ ] Plano de migração se a coleção existe sem paginação ou usa deslocamento.
- [ ] Interação com limites de taxa: iteração completa de coleção grande consome quota (ver [18](./18-contrato-de-rate-limiting-e-quotas.md)).

**Ao revisar**

- [ ] A última chave de `ORDER BY` é única? Rodar listagem completa com escritas simultâneas e verificar ausência de duplicatas dos itens estáveis.
- [ ] A consulta de continuação usa as mesmas direções da ordenação (forma expandida se forem mistas) e funciona com índice (plano sem varredura e descarte).
- [ ] Nenhuma chave de ordenação admite nulo, ou a continuação trata o nulo; há teste com linhas nulas no limite da página.
- [ ] O cursor guarda as chaves com a precisão do armazenamento.
- [ ] Endpoint usado para sincronização incremental tem teste com transação que confirma fora da ordem dos identificadores.
- [ ] Nenhum cálculo de contagem total é executado por padrão.
- [ ] Cursor é opaco, assinado ou validado, e vinculado ao contexto; nada sensível legível.
- [ ] Última página não devolve cursor; página vazia legítima não é tratada como fim pelo cliente de referência.
- [ ] Validação do tamanho cobre negativo, zero, acima do máximo e não numérico.
- [ ] Cliente de referência itera até o fim sem assumir tamanho de página.
- [ ] Autorização verificada a cada página.
- [ ] Documentação declara consistência (com ou sem snapshot) e expiração.
- [ ] Nenhum campo do cursor aparece em documentação ou exemplo como estrutura contratual.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Latência cresce com a profundidade da página | Passar para conjunto de chaves; índice composto na ordenação |
| Clientes relatam item repetido ou ausente entre páginas | Desempate único + âncora em dados; documentar ou oferecer snapshot |
| `ORDER BY` só por data ou nome | Acrescentar identificador único como última chave |
| Contagem total em toda resposta e lentidão em tabelas grandes | Tornar opt-in, estimar ou omitir |
| Clientes decodificam o cursor e montam cursores próprios | Tornar opaco de verdade (assinatura, formato versionado), publicar apenas o contrato |
| Alterar o cursor quebra integrações | Versionar o formato internamente; aceitar formatos antigos por período |
| Cliente trata "menos itens que o pedido" como fim | Documentar o sinal de fim; teste de página curta no servidor |
| Endpoint devolve tudo e "pagina" no cliente | Paginar no servidor; limite máximo |
| Mesmo cursor funciona com filtros diferentes | Vincular cursor ao contexto; rejeitar mismatch |
| Cursor sem autorização ("quem tem o token lê") | Autorizar a cada chamada |
| Cursor com TTL implícito que apaga após horas sem aviso | TTL documentado + erro específico de expiração |
| Parâmetros de paginação diferentes por endpoint | Padronizar nomes e envelope em toda a API |
| Páginas fundas disparam alertas de CPU e abuso | Teto de profundidade (deslocamento) ou migrar para cursor |
| Integração incremental perde registros sem erro | Ordenar por posição de commit ou manter margem atrás da transação aberta mais antiga; reconciliar |
| Ordenação por campo mutável gera duplicatas | Ordenar por campo imutável ou usar snapshot |
| Voltar página produz ordem diferente | Inverter todas as chaves e depois reverter o bloco para a ordem de exibição |

## Exemplo agnóstico

**Esquema neutro.** Coleção `pedidos(id, criado_em, cliente_id, status)`. Índice composto `(cliente_id, criado_em, id)`.

**Contrato (requisição)**

```
GET /pedidos?cliente=42&ordem=criado_em desc&tamanho=20&cursor=<opaco>
```

**Contrato (resposta)**

```json
{
  "itens": [ ... até 20 itens ... ],
  "proximo_cursor": "<opaco>",   // ausente na última página
  "total": { "valor": 1240, "estimativa": true }   // somente se solicitado
}
```

**Servidor (pseudocódigo)**

```
função listar(cliente, tamanho, cursor):
    tamanho = se tamanho ausente ou 0 então PADRAO
              senão se tamanho < 0 então erro_validacao
              senão min(tamanho, MAXIMO)

    ordem = [criado_em desc, id desc]          // total: id é único

    se cursor presente:
        pos = decodificar_e_verificar(cursor)  // assinatura, versão, contexto (cliente, ordem)
        se inválido ou expirado: erro_cursor
        filtro_cont = (criado_em, id) < (pos.criado_em, pos.id)
    senão:
        filtro_cont = verdadeiro

    linhas = consulta(
        onde cliente_id = cliente E filtro_cont,
        ordenar por criado_em desc, id desc,
        limite tamanho + 1)

    há_mais = tamanho(linhas) > tamanho
    itens = primeiros tamanho de linhas
    proximo = se há_mais
              então codificar(assinar({criado_em: ultimo(itens).criado_em,   // precisão da coluna
                                       id: ultimo(itens).id,
                                       contexto: hash(cliente, ordem), v: 1}))
              senão ausente
    devolver { itens, proximo_cursor: proximo }
```

**Sem comparação de tuplas** (equivalente, com predicado redundante para o índice):

```
(criado_em <= :c)
 E (criado_em < :c OU (criado_em = :c E id < :i))
```

**Paginação para trás.** Inverter a ordem (`criado_em asc, id asc`), trocar `<` por `>`, ler `tamanho + 1`, reverter o bloco para a ordem de exibição; o cursor do bloco anterior codifica o primeiro item do bloco atual.

**Migração de endpoint sem paginação.**

```
Fase 1: aceitar tamanho/cursor opcionais. Sem tamanho: devolver até um limite padrão amplo
        (documentado) e emitir proximo_cursor quando houver mais.
        Só é aditiva se o limite passar da maior coleção existente por consumidor (medir antes);
        se truncar alguém, é mudança incompatível: seguir [16] e [17].
Fase 2: medir clientes que ignoram proximo_cursor (resposta truncada sem consumir cursor).
Fase 3: baixar o limite padrão em etapas, com aviso (ver [14] e [17]).
Fase 4: cursor interno passa de {deslocamento} para {chaves}; o contrato não muda.
```

**Cursor sobre deslocamento (compatibilidade).** Para endpoint legado que só sabe deslocar, o cursor pode codificar `{v:1, desloc: 20}`; o cliente vê só o token e o servidor troca depois a implementação.

## Referências

**Livros**

- Markus Winand, *SQL Performance Explained*, capítulo "Partial Results" (a seção "Fetching the next page" e "Paging Through Results") — https://use-the-index-luke.com/sql/partial-results/fetch-next-page — embasa: método seek, comparação de tuplas, desempate único, ordem determinística, limitações (sem salto) e paginação para trás; conteúdo publicado abertamente pelo autor.
- Olaf Zimmermann et al., *Patterns for API Design* (padrão Pagination, comunidade Microservice API Patterns) — https://microservice-api-patterns.org/patterns/quality/dataTransferParsimony/Pagination — embasa: variantes página, deslocamento, cursor e tempo; instabilidade de página/deslocamento sob mudança; forças do padrão. Página oficial do padrão; texto do livro (capítulo de padrões de qualidade) não aberto, então o detalhe do livro além da página oficial é citado por conhecimento consolidado.
- JJ Geewax, *API Design Patterns*, capítulo "Pagination" (não aberto: citado por conhecimento consolidado) — embasa: tokens opacos, tamanho padrão e máximo; confirmado por AIP-158 (Google AIP) abaixo.

**Artigos/papers**

- GraphQL Cursor Connections Specification — https://relay.dev/graphql/connections.htm — embasa: cursor opaco por aresta, avanço e retrocesso, informações de página (há próxima, há anterior, cursores de início e fim), ordem consistente entre sentidos.
- RFC 8288, Web Linking — https://www.rfc-editor.org/rfc/rfc8288 — embasa: sintaxe do cabeçalho de links e relações de navegação registradas; o RFC define a sintaxe e a estrutura, não os significados de próximo/anterior/primeiro/último.
- JSON:API Specification, seção de paginação — https://jsonapi.org/format/#fetching-pagination — embasa: links de navegação (primeiro, último, anterior, próximo), omitidos ou nulos quando indisponíveis, e neutralidade quanto à técnica.

**Blogs**

- Slack Engineering, "Evolving API Pagination at Slack" — https://slack.engineering/evolving-api-pagination-at-slack/ — embasa: problemas de deslocamento (custo, janela instável, contagem), cursor opaco codificado, leitura de `n + 1`, migração sem reescrever acesso a dados (cursor que codifica deslocamento), cursor com várias posições por fragmento.
- Markus Winand, "No Offset" (Use The Index, Luke) — https://use-the-index-luke.com/no-offset — embasa: custo e instabilidade do deslocamento, ancoragem em dados, impacto da paginação por chave em toda a pilha.

**Sites/guias de referência**

- PostgreSQL, documentação, *Row and Array Comparisons* — https://www.postgresql.org/docs/current/functions-comparisons.html — embasa: comparação de linhas da esquerda para a direita com um só operador, resultado desconhecido quando o par decisivo contém nulo.
- Google AIP-158, Pagination — https://google.aip.dev/158 — embasa: tamanho de página opcional com padrão e máximo, tratamento de negativo, tokens opacos e não autorizadores, sinal de fim por token vazio, contagem total opcional/estimativa, expiração de token, paginação desde o início por compatibilidade, erro por argumentos alterados.
- Microsoft REST API Guidelines (Azure) — https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md — embasa: link absoluto para o próximo, omissão na última página, evitar contagem total por custo, documentar possível duplicação ou salto, paginação não retroativa.
- Documentação de API da Stripe, Pagination — https://docs.stripe.com/pagination e https://docs.stripe.com/api/pagination — embasa: cursor ancorado em identificador (para frente e para trás, mutuamente exclusivos), tamanho padrão 10 e máximo 100, indicador "há mais", iteração automática, ordem reversa cronológica.
