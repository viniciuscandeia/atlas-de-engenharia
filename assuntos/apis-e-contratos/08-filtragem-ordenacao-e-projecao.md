---
assunto: apis-e-contratos
topico: filtragem-ordenacao-e-projecao
resumo: "Como declarar no contrato de leitura de coleções os filtros, a ordenação, a busca, a seleção de campos e a expansão de relacionados, com limites que protegem o servidor."
quando_ler: "ao desenhar ou revisar um endpoint que lista coleções, ao decidir entre parâmetros simples e linguagem de filtro, ou ao oferecer seleção de campos e expansão de recursos relacionados"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/05-apis-de-consulta-em-grafo, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/07-convencoes-de-representacao-de-dados, apis-e-contratos/09-paginacao, apis-e-contratos/10-formato-de-erro, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, banco-de-dados/09-indices, banco-de-dados/10-otimizacao-de-consultas]
---
# Filtragem, ordenação, busca e projeção de campos

## Conceitos

**Leitura de coleção moldada pelo cliente.** Um endpoint de coleção devolve, por padrão, todos os itens com todos os campos. Cinco mecanismos opcionais permitem ao cliente moldar o resultado, cada um com custo e superfície de contrato próprios:

| Mecanismo | Pergunta que responde | Efeito |
|---|---|---|
| Filtro | Quais itens? | Reduz linhas |
| Ordenação | Em que ordem? | Define a sequência, necessária para paginar de forma estável |
| Busca textual | Quais itens "parecem com" este termo? | Reduz linhas por relevância, não por predicado exato |
| Projeção (seleção de campos) | Quais atributos de cada item? | Reduz colunas; chamada de "response shaping" ou "wish list" |
| Expansão | Quais recursos relacionados vêm embutidos? | Aumenta o conteúdo de cada item; evita chamadas extras |

**Contrato, não implementação.** Cada parâmetro é uma promessa pública. Os nomes aceitos de campos filtráveis, ordenáveis, selecionáveis e expansíveis formam o vocabulário da API e são **desacoplados** do esquema interno de armazenamento. Expor o nome de coluna física como nome de filtro acopla clientes ao modelo interno e torna qualquer refatoração uma quebra de contrato.

**Superfície mínima útil.** Adicionar um parâmetro opcional é compatível; removê-lo ou mudar seu significado é quebra. Por isso a postura padrão é começar pequeno (poucos campos filtráveis, poucas chaves de ordenação, nenhuma expansão) e crescer por demanda comprovada. Os guias de referência tratam filtro, ordenação e seleção como opcionais ("pode suportar") por essa razão.

**Parâmetros simples versus linguagem de filtro.**

- *Parâmetros simples*: um parâmetro por campo, com igualdade implícita (`estado=aberto`), às vezes com sufixos ou intervalos (`criado_apos`, `criado_antes`). Fácil de documentar, de validar, de cachear e de mapear a índices.
- *Linguagem de filtro*: uma única expressão textual (`estado = "aberto" AND prioridade >= 3`) com gramática formal, operadores lógicos, comparação, negação, agrupamento e funções. Expressiva, mas é uma segunda linguagem a especificar, parsear, validar, limitar e manter para sempre.
- *Filtro estruturado em corpo JSON*: árvore de condições enviada em corpo de requisição de consulta; contorna limite de tamanho de URL e evita escape, ao custo de perder cache por URL e semântica de GET.

**Projeção.** O cliente envia uma lista de desejos (campos a devolver). Variantes: lista plana de nomes, caminhos com ponto para aninhados, ou lista com aninhamento entre parênteses. A projeção reduz carga de transferência e serialização; **não** reduz, por si, o custo de consulta no servidor, a menos que o servidor propague a projeção até a camada de dados.

**Expansão (embutir relacionados).** Em vez de devolver só o identificador do recurso relacionado, o servidor o embute no item. Resolve o problema de múltiplas chamadas por tela, mas cria o risco de consultas N+1, de grafos arbitrariamente profundos e de vazamento de dados que o chamador não deveria ver. Guias de referência avisam que implementar a expansão corretamente é difícil.

**Visões nomeadas.** Alternativa à projeção livre: o contrato define poucas visões (por exemplo, `resumo` e `completa`) que fixam um conjunto de campos. Mais previsível, cacheável e testável do que seleção livre, ao custo de menos flexibilidade.

**Ordenação e paginação são inseparáveis.** A paginação só é correta sobre uma ordem total e determinística. Se a chave de ordenação escolhida não for única, a API precisa de desempate implícito (tipicamente o identificador). Filtro e ordenação devem permanecer idênticos entre páginas de uma mesma consulta.

## Regras

1. **DEVE** declarar no contrato a lista explícita (lista branca) de campos filtráveis, de campos ordenáveis e de caminhos expansíveis, por recurso, no mesmo artefato formal que descreve a API ([descrição formal](./06-descricao-formal-de-contratos.md)). Porque: o que não está declarado vira superfície implícita que clientes descobrem por tentativa e que o servidor não pode remover.
2. **DEVE** rejeitar com erro de cliente (requisição inválida) qualquer parâmetro de consulta desconhecido, campo de filtro não declarado, chave de ordenação não suportada, caminho de expansão não suportado ou operador não suportado, usando o [formato de erro padrão](./10-formato-de-erro.md) e indicando qual parâmetro e qual valor falharam. Porque: ignorar em silêncio devolve dados diferentes do pedido e o cliente acredita que o filtro foi aplicado.
3. **DEVE** garantir que cada campo filtrável ou ordenável tenha suporte de acesso eficiente (índice ou equivalente) para o conjunto de combinações que o contrato permite, ou que o contrato declare a combinação como cara e a limite. Porque: filtro sem índice transforma o contrato em convite a varredura completa; veja [índices](../banco-de-dados/09-indices.md) e [otimização de consultas](../banco-de-dados/10-otimizacao-de-consultas.md).
4. **DEVE** usar nomes públicos estáveis para campos de filtro, ordenação, projeção e expansão, mapeados explicitamente para o modelo interno. Porque: renomear coluna não pode quebrar clientes.
5. **DEVE** definir ordem total e determinística: toda ordenação recebe desempate implícito por chave única, documentado. Porque: sem isso a paginação duplica ou perde itens entre páginas ([paginação](./09-paginacao.md)).
6. **DEVE** exigir que filtro, ordenação e busca não mudem entre páginas de uma mesma sequência, e rejeitar token de continuação usado com parâmetros diferentes dos originais. Porque: a página seguinte só faz sentido sobre a mesma consulta.
7. **DEVE** impor limites do lado do servidor, declarados no contrato: tamanho máximo de página, número máximo de condições no filtro, profundidade máxima de expansão, número máximo de caminhos expandidos, número máximo de chaves de ordenação, tamanho máximo da expressão. Porque: parâmetros ilimitados são vetor de negação de serviço por consulta cara; veja [rate limiting e quotas](./18-contrato-de-rate-limiting-e-quotas.md).
8. **DEVE** aplicar autorização de leitura **antes** de filtrar, ordenar, projetar ou expandir, em cada recurso envolvido, inclusive nos expandidos. Porque: filtrar por campo que o chamador não pode ler vaza o valor por inferência (resultado vazio versus não vazio), e expandir recurso relacionado sem checar permissão expõe dados de outro escopo.
9. **DEVE** tratar projeção como filtro de saída: quando o cliente restringe campos, o servidor não devolve outros campos além dos pedidos (exceto o identificador, se o contrato disser). Porque: a promessa de economia de banda e de minimização de dados depende disso.
10. **DEVE** documentar o comportamento padrão sem parâmetros (todos os campos ou visão padrão, ordem padrão, sem expansão) e tratar a mudança desse padrão como quebra de contrato. Porque: clientes dependem do padrão implícito ([compatibilidade](./14-compatibilidade-e-evolucao-de-schema.md)).
11. **DEVE** definir semântica de valores nulos na ordenação (nulos primeiro ou últimos) e de filtro sobre campo ausente. Porque: sem regra, a ordem muda entre motores e versões. Prática dominante: nulo ordena como menor que qualquer valor; registrar a escolha.
12. **DEVERIA** começar com parâmetros simples (um por campo, igualdade, intervalos explícitos) e só adotar linguagem de filtro quando houver necessidade comprovada de combinações lógicas arbitrárias (ou, negação, agrupamento) que parâmetros simples não expressam. Porque: cada parâmetro simples é testável e indexável isoladamente; uma gramática é custo permanente.
13. **DEVERIA** ter um único parâmetro de filtro textual (e não vários dialetos) quando adotar linguagem de filtro, com gramática formal publicada, precedência de operadores documentada e tipos de literais definidos (texto, número, booleano, instante em formato padrão, duração). Porque: ambiguidade de precedência e de tipos é a principal fonte de bugs de cliente.
14. **DEVERIA** usar o mesmo formato de lista em todos os parâmetros (por exemplo, itens separados por vírgula) e a mesma convenção de direção de ordenação em toda a API. Porque: consistência reduz esforço de aprendizado e de geração de SDK ([convenções de representação](./07-convencoes-de-representacao-de-dados.md)).
15. **DEVERIA** oferecer ordenação por múltiplas chaves com aplicação na ordem declarada, ascendente por padrão e marcador explícito de descendente. Porque: é o formato dominante nos guias e evita uma chave de ordenação por parâmetro.
16. **DEVERIA** não devolver total de itens por padrão; se oferecido, torná-lo opt-in e declarar que pode ser aproximado ou caro. Porque: contagem exata sobre filtro arbitrário costuma exigir varredura.
17. **DEVERIA** modelar busca textual como um único parâmetro de consulta livre, separado dos filtros exatos, com lista documentada dos campos pesquisados e semântica documentada (conjunção de termos, prefixo, tolerância a erro). Porque: o cliente precisa saber o que a busca cobre; a implementação da busca em si é tema de outro tópico (veja Escopo).
18. **DEVERIA** preferir expansão por lista branca de relações nomeadas, com profundidade máxima pequena (1 por padrão) e sem filtro ou paginação aninhados, a oferecer um grafo livre. Porque: cada nível multiplica custo e superfície; se o cliente precisa de consulta arbitrária em grafo, o estilo certo é outro ([consulta em grafo](./05-apis-de-consulta-em-grafo.md)).
19. **DEVERIA** devolver itens expandidos com o mesmo formato do recurso relacionado em sua representação normal, em área distinta (por exemplo, um bloco de embutidos) ou no próprio campo, de modo consistente em toda a API. Porque: o cliente reutiliza o mesmo código de leitura.
20. **DEVERIA** oferecer atalhos nomeados (visão resumida, consulta salva, subcoleção) para consultas frequentes. Porque: reduz a necessidade de parâmetros complexos e permite otimização dedicada.
21. **EVITAR** seleção livre de campos quando o servidor não consegue propagá-la até a camada de dados e a serialização. Porque: o cliente espera economia que não existe; prefira visões nomeadas.
22. **EVITAR** filtro por qualquer campo "porque o modelo tem". Porque: cada campo filtrável vira compromisso de índice e de compatibilidade.
23. **EVITAR** expressões de filtro que o servidor repassa sem análise para a camada de dados (concatenar texto em consulta). Porque: abre injeção e consultas ilimitadas; sempre parsear para árvore, validar contra a lista branca e parametrizar.
24. **EVITAR** que o mesmo parâmetro mude de significado conforme combinações (por exemplo, ordem padrão que muda se um filtro estiver presente). Porque: torna o contrato imprevisível e a paginação instável.
25. **EVITAR** valor padrão para o parâmetro de seleção de campos que pareça uma restrição. Porque: consumidores estranham que a ausência do parâmetro devolva menos do que "tudo" ou a visão padrão documentada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Poucos campos filtráveis, predicados de igualdade ou intervalo, combinados só por "e" | Parâmetros simples, um por campo; intervalos com par de limites explícitos | Avalie linguagem de filtro |
| Clientes precisam de "ou", negação, agrupamento ou comparações variadas em vários campos | Linguagem de filtro textual com gramática formal, lista branca de campos e operadores, limites de tamanho | Mantenha parâmetros simples e adicione parâmetros por caso real |
| Filtro é grande, aninhado ou gerado por máquina e excede limites de URL | Consulta com corpo pelo método QUERY, se o caminho inteiro o suporta; senão, POST documentado como leitura ([03](./03-apis-orientadas-a-recursos.md), regra 24) | Mantenha em parâmetros de URL, que são cacheáveis e auditáveis |
| Filtro serve a um caso de uso recorrente e nomeado | Atalho nomeado (visão ou consulta salva) em vez de ampliar a gramática | Deixe o cliente compor com os parâmetros existentes |
| Há busca textual por relevância além do filtro exato | Parâmetro de busca separado; relevância como ordem especial documentada; veja [busca e indexação de texto](../componentes-comuns-de-produto/06-fundamentos-de-busca-textual.md) para a implementação | Use apenas filtros exatos e prefixos sobre campos indexados |
| Cliente precisa só de alguns atributos de itens grandes | Seleção de campos por lista de caminhos, validada contra lista branca | Se a economia é irrelevante, devolva visão única |
| Há dois ou três perfis de uso estáveis (lista, detalhe) | Visões nomeadas (resumida, completa) | Seleção livre se os perfis forem muitos e imprevisíveis |
| Cliente precisa de relacionados na mesma resposta e o custo é controlável | Expansão por lista branca, profundidade 1, limite de caminhos | Devolva só identificadores e links; o cliente faz chamadas separadas |
| Telas precisam de grafo profundo e variável | Considere estilo de consulta em grafo ([05](./05-apis-de-consulta-em-grafo.md)) ou endpoint agregador dedicado | Mantenha expansão rasa |
| Chave de ordenação não é única | Desempate implícito pelo identificador | Rejeite ordenação que não consiga ser determinística |
| Combinação filtro + ordenação não tem índice | Rejeite a combinação, limite o conjunto de resultados ou declare-a "cara" com quota própria | Crie o índice antes de expor |
| Total de itens é pedido por clientes | Opt-in, documentado como possivelmente aproximado | Omita; ofereça "há mais" via paginação |

> Nota (posição minoritária): uma linha de guias, exemplificada por protocolos padronizados de consulta de dados, defende uma linguagem de filtro padronizada e completa (com operadores, funções, consultas aninhadas em expansão e contagem) como contrato principal de coleções, para reduzir a proliferação de parâmetros ad hoc. A posição dominante nos guias de APIs de produto (guias de grandes fornecedores e de praticantes) é a oposta: parâmetros simples primeiro, linguagem apenas quando justificada, e linguagem sempre restrita por lista branca e limites. Pelo menos um guia recomenda explicitamente consultas simples por parâmetros e, quando a consulta for complexa, estruturas em JSON.

> Nota (posição minoritária): alguns guias definem que filtros e ordenação são aplicados na ordem de um pipeline fixo (filtro, depois ordenação, depois paginação, depois seleção e expansão por último). Outros deixam a ordem de aplicação sem especificação. Adote a primeira: é determinística e testável.

## Checklist

**Ao planejar**

- [ ] Listar os casos de uso reais de leitura (telas, integrações) antes de decidir parâmetros; cada filtro, ordenação e expansão responde a um caso de uso.
- [ ] Decidir parâmetros simples versus linguagem de filtro e registrar o motivo.
- [ ] Declarar, por recurso, campos filtráveis (com operadores permitidos por campo), campos ordenáveis, campos selecionáveis e caminhos expansíveis.
- [ ] Verificar para cada combinação permitida o acesso eficiente (índice) e o plano esperado.
- [ ] Definir ordem padrão, desempate, posição de nulos e valores padrão de todos os parâmetros.
- [ ] Definir limites: tamanho de página, condições por filtro, profundidade e quantidade de expansões, chaves de ordenação, tamanho da expressão, tempo máximo de consulta.
- [ ] Definir o erro de cada violação (parâmetro desconhecido, campo não filtrável, operador inválido, tipo incompatível, limite excedido).
- [ ] Definir como a autorização incide sobre filtro, ordenação, projeção e expansão.
- [ ] Definir como o contrato evolui: novo campo filtrável é compatível; remover ou mudar semântica é quebra.
- [ ] Definir a política de total de itens e de busca textual (campos cobertos, semântica).

**Ao revisar**

- [ ] O contrato formal lista explicitamente campos filtráveis, ordenáveis e expansíveis, e os limites.
- [ ] Parâmetro desconhecido ou valor inválido gera erro, nunca é ignorado.
- [ ] Nenhum nome de campo público é nome físico de coluna sem mapeamento deliberado.
- [ ] Toda ordenação tem desempate determinístico e a paginação foi testada com filtro e ordenação ativos.
- [ ] Teste de carga com a pior combinação permitida (filtro mais caro, ordenação por campo sem índice, expansão máxima).
- [ ] Teste de autorização: usuário sem permissão não consegue inferir valores por filtro, ordenação ou expansão.
- [ ] A expressão de filtro é parseada para estrutura validada e parametrizada; nenhum trecho do texto vai direto à camada de dados.
- [ ] Expansão não gera consultas N+1 (carga em lote ou junção) e respeita profundidade máxima.
- [ ] Documentação mostra exemplo de cada parâmetro e a lista de erros possíveis.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Parâmetro desconhecido é ignorado e a resposta vem sem filtro | Rejeitar com erro de requisição inválida, apontando o parâmetro |
| Qualquer campo do modelo é filtrável e ordenável "automaticamente" | Lista branca por recurso, mapeada a índices existentes |
| Nomes de filtro idênticos aos nomes físicos de coluna | Nomes públicos estáveis com mapeamento explícito |
| Expressão de filtro concatenada em texto de consulta | Parsear para árvore, validar contra lista branca, parametrizar |
| Gramática de filtro própria sem especificação formal, com precedência implícita | Publicar gramática e precedência, ou voltar a parâmetros simples |
| Linguagem de filtro completa adotada no dia um, usada em 3 filtros de igualdade | Parâmetros simples; linguagem só quando surgir necessidade |
| Expansão com profundidade livre ou recursiva | Lista branca de relações, profundidade 1 a 2 e limite de caminhos |
| Expansão que dispara uma consulta por item (N+1) | Carga em lote ou junção; ou remover a expansão |
| Seleção de campos que o servidor ainda carrega e serializa por inteiro | Propagar a projeção à camada de dados ou oferecer visões nomeadas |
| Ordenação por campo não único e paginação com itens repetidos ou perdidos | Desempate implícito por chave única |
| Ordem padrão muda quando um filtro é aplicado | Ordem padrão única e documentada |
| Mudança de filtro entre páginas aceita sem erro | Vincular o token de continuação à consulta original |
| Filtro por campo sensível retorna vazio versus não vazio para quem não pode ler | Aplicar autorização por campo antes de aceitar o filtro; tratar como campo não filtrável |
| Contagem total exata em toda resposta | Opt-in e possivelmente aproximada |
| Busca textual implementada como filtro de substring sem índice | Delegar a mecanismo de busca adequado e declarar o escopo (veja [fundamentos de busca textual](../componentes-comuns-de-produto/06-fundamentos-de-busca-textual.md)) |
| Consultas muito grandes forçando GET com URL enorme | Método QUERY com corpo; POST documentado como leitura onde ele não é suportado |
| Linguagem de filtro a ponto de reimplementar o motor de consulta | Oferecer endpoint agregador ou estilo de [consulta em grafo](./05-apis-de-consulta-em-grafo.md) |

## Exemplo agnóstico

**Descrição declarativa de uma coleção** (pseudoesquema neutro):

```
recurso: Chamado
colecao: GET /chamados

filtros:                      # lista branca, cada um com operadores e índice de apoio
  estado:        { tipo: enum[aberto, fechado], operadores: [=, em], indice: idx_estado_criado }
  prioridade:    { tipo: inteiro,   operadores: [=, >=, <=],         indice: idx_prioridade_criado }
                 # na URL: prioridade=3, prioridade_min=3, prioridade_max=5
  criado_em:     { tipo: instante,  operadores: [>=, <],             indice: idx_criado }
  responsavel_id:{ tipo: id,        operadores: [=],                 indice: idx_responsavel_criado }

ordenacao:
  chaves_permitidas: [criado_em, prioridade]
  padrao: "-criado_em"        # '-' = descendente
  desempate: id               # implícito, na direção da última chave, não aparece no contrato
  nulos: primeiro_ao_ascender # prioridade e criado_em não admitem nulo; ver regra 27 da paginação

busca:
  parametro: q
  campos: [assunto, descricao]
  semantica: todos_os_termos

projecao:
  parametro: campos
  campos_permitidos: [id, assunto, estado, prioridade, criado_em, responsavel_id]
  visoes: { resumo: [id, assunto, estado], completa: todos }
  padrao: completa

expansao:
  parametro: expandir
  relacoes_permitidas: [responsavel, cliente]
  profundidade_maxima: 1
  maximo_de_caminhos: 2

limites:
  tamanho_pagina: { padrao: 50, maximo: 200 }
  max_chaves_ordenacao: 2
  max_condicoes_filtro: 8
  tempo_maximo_consulta: 5s

erros:
  parametro_desconhecido, campo_nao_filtravel, operador_invalido,
  valor_incompativel, limite_excedido  -> requisição inválida + parâmetro + valor
```

**Requisição de exemplo** (parâmetros simples):

```
GET /chamados?estado=aberto&prioridade_min=3&q=reembolso
              &ordem=-prioridade,criado_em&campos=resumo&expandir=responsavel&limite=50
```

**Variante com linguagem de filtro** (somente se parâmetros simples não bastarem):

```
filtro = (estado = "aberto" OU estado = "pendente") E prioridade >= 3 E NAO responsavel_id : ausente
```

**Fluxo no servidor** (ordem fixa e determinística):

```
function listar(requisicao, principal):
  rejeitar_se_parametro_desconhecido(requisicao.parametros, contrato)
  arvore = parsear_filtro(requisicao.filtro)            # parser formal, nunca texto cru
  validar(arvore, contrato.filtros, limites, principal)  # campos, operadores, tipos, tamanho;
                                                        # campo que o principal não lê = não filtrável
  validar(requisicao.ordem, contrato.ordenacao, limites, principal)
  validar(requisicao.expandir, contrato.expansao, limites)
  validar(requisicao.campos, contrato.projecao)

  escopo = autorizar_leitura(principal, recurso)         # antes de filtrar
  ordem_total = requisicao.ordem + [id na direção da última chave]    # desempate determinístico
  verificar_token_corresponde_a_consulta(token_continuacao, arvore, ordem_total)   # antes de consultar
  pagina = consultar(escopo, arvore, ordem_total, limite, token_continuacao)  # parametrizado; direções
                                                        # mistas usam continuação expandida (paginação)

  itens = carregar_em_lote(pagina, expandir_validado, principal)  # evita N+1, checa permissão nos relacionados
  return projetar(itens, campos_validados)
```

## Referências

**Livros**

- Geewax, J. J., *API Design Patterns*, capítulos de padrões de coleção (filtragem, ordenação, máscaras de campo, paginação) — https://www.google.com/books/feeds/volumes?q=isbn:9781617295850 (apenas o registro bibliográfico foi aberto; texto não aberto: citado por conhecimento consolidado, capítulos de filtragem e de máscaras de campo; as regras estão confirmadas nas fontes abertas AIP-132, AIP-157 e AIP-160) — embasa: uma linguagem de filtro como um único campo textual, ordem por lista com marcador de descendente, máscara de campos como parâmetro auxiliar, adicionar é compatível e remover é quebra.
- Zimmermann, O., Stocker, M., Lübke, D., Zdun, U., Pautasso, C., *Patterns for API Design: Simplifying Integration with Loosely Coupled Message Exchanges*, padrão Wish List (página oficial dos autores; texto do livro não aberto: citado por conhecimento consolidado, capítulo sobre qualidade de transferência de dados) — https://microservice-api-patterns.org/patterns/quality/dataTransferParsimony/WishList — embasa: seleção de campos como lista de desejos enviada pelo cliente, forças de desempenho versus acoplamento, relação com Wish Template, Pagination e Rate Limit.
- Allamaraju, S., *RESTful Web Services Cookbook* (não aberto: citado por conhecimento consolidado, receitas sobre consultas e coleções); regras confirmadas por outras fontes abertas — embasa: consultas por parâmetros de URL simples e documentados.

**Artigos/papers**

- JSON:API Specification 1.1, seções sobre campos esparsos, inclusão, ordenação e filtro — https://jsonapi.org/format/ — embasa: lista de campos por tipo de recurso, caminhos de inclusão com ponto e erro de requisição inválida quando não suportados, ordenação por múltiplas chaves com marcador de descendente, família de filtro sem sintaxe imposta, rejeição de parâmetro desconhecido.
- OASIS OData Version 4.01, Part 2: URL Conventions — https://docs.oasis-open.org/odata/odata/v4.01/odata-v4.01-part2-url-conventions.html — embasa: serviço pode suportar subconjunto das opções de consulta e deve rejeitar as não suportadas; contagem independe de paginação, ordenação e expansão; opções do sistema permitidas por tipo de recurso.
- OData Getting Started, Basic Tutorial — https://www.odata.org/getting-started/basic-tutorial/ — embasa: visão geral de filtro, ordenação, seleção, expansão com opções aninhadas, limite, deslocamento, contagem e busca como família de opções de consulta (posição minoritária de linguagem de filtro padronizada).

**Blogs**

- Sahni, V., *Best Practices for Designing a Pragmatic RESTful API* — https://www.vinaysahni.com/best-practices-for-a-pragmatic-restful-api — embasa: um parâmetro por campo para filtro, ordenação com lista e prefixo de descendente, busca livre em parâmetro próprio, seleção de campos, expansão por parâmetro e aviso de risco N+1, atalhos para consultas comuns.

**Sites/guias de referência**

- IETF, *RFC 10008, The HTTP QUERY Method* — https://www.rfc-editor.org/rfc/rfc10008.html — embasa: consulta com corpo por método seguro, idempotente e cacheável.
- Google AIP-160, Filtering — https://google.aip.dev/160 — embasa: um único campo de filtro textual, gramática formal, operadores lógicos e de comparação, navegação por caminho, erro de argumento inválido, limites documentados pelo serviço.
- Google AIP-132, Standard methods: List (ordenação) — https://google.aip.dev/132 — embasa: lista de campos separados por vírgula, ascendente por padrão, descendente por sufixo, subcampos por ponto, adicionar é possível e remover é quebra, parâmetros iguais entre páginas.
- Google AIP-157, Partial responses — https://google.aip.dev/157 — embasa: seleção de campos como parâmetro auxiliar opcional, omissão devolve tudo ou a visão padrão, mudar o padrão quebra o contrato, campos repetidos intermediários desencorajados.
- Microsoft REST API Guidelines, seção Collections (guia Azure) — https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md — embasa: opções opcionais de consulta, ordem de aplicação (seleção e expansão por último), precedência de operadores, nulo como menor valor, erro para parâmetro desconhecido ou operador/campo de ordenação não suportado, evitar total de itens por ser caro, mesma consulta entre páginas.
- Zalando RESTful API Guidelines — https://opensource.zalando.com/restful-api-guidelines/ — embasa: parâmetros convencionais de ordenação, busca, seleção e expansão; consultas simples por parâmetros e complexas em JSON; seleção de campos com aninhamento entre parênteses e sem valor padrão; embutir sub-recursos é difícil de implementar corretamente.
