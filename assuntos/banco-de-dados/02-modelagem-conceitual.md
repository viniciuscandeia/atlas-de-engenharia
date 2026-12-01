---
assunto: banco-de-dados
topico: modelagem-conceitual
resumo: Como capturar o domínio em um modelo de entidades, atributos e relacionamentos independente de tecnologia, com cardinalidade, participação, entidades fracas, generalização e entidades associativas.
quando_ler: ao extrair um modelo de dados a partir de requisitos, antes de desenhar qualquer tabela, e ao revisar um modelo suspeito de erro estrutural
relacionados: [banco-de-dados/01-fundamentos-do-modelo-relacional, banco-de-dados/03-modelagem-logica-e-normalizacao, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/07-padroes-de-modelagem-recorrentes, banco-de-dados/22-modelagem-dimensional]
---
# Modelagem conceitual de dados

## Conceitos

**Modelo conceitual**: descrição das coisas de interesse do domínio, das informações guardadas sobre elas e das regras que valem entre elas. É independente de SGBD, de sistema operacional, de modelo de dados de destino e de caminho de acesso. Responde a três perguntas: quais entidades e relacionamentos interessam, que informação sobre eles deve ser guardada, e que restrições (regras de negócio) devem valer. A modelagem conceitual é o primeiro nível de visão dos dados; o nível lógico (tabelas) e o físico (armazenamento, índices) vêm depois e derivam dele (ver [03-modelagem-logica-e-normalizacao](./03-modelagem-logica-e-normalizacao.md) e [05-modelagem-fisica-e-tipos-de-dados](./05-modelagem-fisica-e-tipos-de-dados.md)).

**Por que existe**: o modelo relacional sozinho pode perder semântica do mundo real (por exemplo, o que é entidade e o que é associação). O modelo entidade-relacionamento (ER) acrescenta uma visão em que o mundo consiste em entidades e relacionamentos, com vantagem de comunicação com quem conhece o negócio e de poder ser mapeado para vários modelos de dados.

Vocabulário:

| Termo | Definição |
|---|---|
| Entidade | Coisa distinguível das demais (pessoa, contrato, evento). Tem existência própria no domínio. |
| Tipo de entidade / conjunto de entidades | Coleção de entidades com os mesmos atributos. O tipo é o esquema; o conjunto é o conteúdo num instante. |
| Atributo | Propriedade descritiva de uma entidade ou relacionamento, com um domínio (conjunto de valores permitidos). Pode ser simples, composto, multivalorado ou derivado. |
| Identificador (chave) | Conjunto mínimo de atributos que distingue cada entidade do tipo. Pode haver vários candidatos; escolhe-se um como primário. |
| Relacionamento | Associação entre entidades. O tipo de relacionamento liga *n* tipos de entidade; *n* é o grau (binário, ternário...). |
| Papel | Nome da forma como uma entidade participa do relacionamento. Obrigatório em relacionamento recursivo (ex.: subordinado e supervisor). |
| Cardinalidade | Quantas instâncias de um lado podem se associar a uma instância do outro: 1:1, 1:N, N:M. |
| Participação | Se toda entidade do tipo precisa estar no relacionamento (total, mínimo 1) ou pode estar fora dele (parcial, mínimo 0). |
| Restrição mín-máx | Par (mín, máx) em cada lado do relacionamento; unifica cardinalidade e participação. |
| Entidade fraca | Entidade sem identificador próprio suficiente; pega emprestado o identificador de uma entidade dona por um relacionamento identificador. Tem chave parcial (discriminador) e participação total. |
| Generalização / especialização | Especialização: definir subtipos de um supertipo (top-down). Generalização: extrair o supertipo de tipos com características comuns (bottom-up). Subtipo herda atributos, relacionamentos e identificador do supertipo. |
| Restrição de especialização | Disjunta ou sobreposta (uma instância em no máximo um subtipo ou em vários); total ou parcial (toda instância do supertipo precisa estar em algum subtipo ou não). |
| Entidade associativa (agregação) | Relacionamento promovido a entidade, para ter identidade própria, atributos próprios e participar de outros relacionamentos. |

**Relacionamento não tem chave própria**: ele é identificado pelas chaves das entidades que participa. Atributo de relacionamento é o que só faz sentido no contexto da associação (data, quantidade, preço da oferta).

**Notações**: o conteúdo semântico é o mesmo; muda o desenho.

- Chen: retângulo (entidade), losango (relacionamento), elipse (atributo), retângulo duplo e losango duplo (fraca e identificadora). Expressa bem relacionamentos de grau alto e atributos de relacionamento.
- Pé de galinha: entidades como caixas, relacionamentos como linhas com símbolos nas pontas (um, muitos, zero ou um, um ou muitos). Compacto; é a notação dominante em ferramentas de modelagem.
- Diagrama de classes (UML): multiplicidades `0..1`, `1`, `0..*`, `1..*` nas pontas das associações; herança como seta triangular; classe de associação para entidade associativa.
- Mín-máx (Elmasri/Navathe): (mín, máx) em cada ponta, sem símbolos especiais.

Escolha a notação que o time e a ferramenta suportam, mas registre sempre cardinalidade E participação; várias notações simplificadas escondem o mínimo.

**Fronteira com outros tópicos**: este tópico para no modelo conceitual. A tradução para tabelas, a normalização e a decisão de chaves substitutas ficam em [03-modelagem-logica-e-normalizacao](./03-modelagem-logica-e-normalizacao.md) e [04-chaves-e-integridade-referencial](./04-chaves-e-integridade-referencial.md). Fronteiras de contexto, linguagem ubíqua e mapa de contextos pertencem ao DDD estratégico (ver `../planejamento-e-requisitos/`); agregados, entidades e objetos de valor do código pertencem ao DDD tático (ver `../design-de-codigo/`). O modelo conceitual de dados não é o modelo de objetos do código, embora se alimentem da mesma linguagem do domínio.

### Processo para extrair o modelo

1. **Coletar a linguagem do domínio**: requisitos, glossário, documentos reais (formulários, relatórios, planilhas), entrevistas, regras escritas. Os substantivos viram candidatos a entidade ou atributo; os verbos viram candidatos a relacionamento; adjetivos e números viram atributos e restrições.
2. **Identificar tipos de entidade**: separar coisa de propriedade (teste: tem identidade própria, vários atributos, instâncias múltiplas e relacionamentos próprios? então é entidade).
3. **Identificar tipos de relacionamento** entre elas, com papéis e verbos nos dois sentidos.
4. **Associar atributos** às entidades e relacionamentos; definir domínio de cada um; marcar opcionais, multivalorados e derivados.
5. **Definir identificadores** de cada tipo de entidade (candidatos naturais do negócio; a chave técnica é decisão lógica).
6. **Refinar cardinalidade e participação** em cada ponta, por pergunta explícita ao negócio.
7. **Projetar generalização/especialização** onde houver subgrupos relevantes, com restrições disjunta/sobreposta e total/parcial.
8. **Promover relacionamentos a entidades associativas** quando houver atributos, identidade ou participação em outros relacionamentos.
9. **Validar** com especialistas do domínio lendo o modelo em frases ("Um pedido tem uma ou mais linhas; uma linha pertence a exatamente um pedido") e com casos de uso reais ("onde guardo X?", "como consulto Y?").

## Regras

1. **DEVE** construir o modelo a partir da linguagem do domínio e dos requisitos, com nomes do negócio. Porque: nomes técnicos ou de tabela embutem decisões de implementação e escondem divergência de entendimento.
2. **DEVE** manter o modelo conceitual livre de tecnologia (tipos físicos, índices, chaves técnicas, tabelas de junção, campos de auditoria). Porque: o nível conceitual existe para ser estável quando a tecnologia muda.
3. **DEVE** registrar cardinalidade e participação (mínimo e máximo) em cada ponta de cada relacionamento. Porque: o mínimo decide se a ligação é obrigatória; esquecê-lo gera dados órfãos ou campos obrigatórios que não deveriam ser.
4. **DEVE** perguntar ao negócio os dois sentidos de cada relacionamento ("um X tem quantos Y?" e "um Y pertence a quantos X?"). Porque: a cardinalidade lida num só sentido é a causa mais comum de relação 1:N que na verdade é N:M.
5. **DEVE** modelar como entidade o que tem identidade, ciclo de vida, vários atributos ou relacionamentos próprios, e como atributo o que é só descrição de uma entidade. Porque: atributo que precisava ser entidade impede consultas estruturadas e repete dados; entidade que era atributo gera tipos sem utilidade.
6. **DEVE** dar a todo tipo de entidade um identificador, próprio ou herdado do dono (entidade fraca). Porque: sem identificador as instâncias não se distinguem e relacionamentos não podem referenciá-las.
7. **DEVE** nomear papéis em relacionamentos recursivos e em dois relacionamentos entre os mesmos tipos. Porque: sem papel a semântica é ambígua (quem é supervisor, quem é subordinado).
8. **DEVE** transformar relacionamento N:M em entidade associativa quando ele tiver atributos, quando as ocorrências precisarem de identidade, histórico ou ciclo de vida, ou quando participar de outros relacionamentos. Porque: atributo que só existe na associação não cabe em nenhuma das duas entidades.
9. **DEVE** tratar valor que muda por combinação (preço por fornecedor e produto, e por período) como atributo de relacionamento ou entidade associativa com a dimensão extra, nunca como atributo de uma só entidade. Porque: o valor depende da associação, não de um dos lados.
10. **DEVERIA** preferir relacionamentos binários e só usar ternário quando a associação entre os três só existe como conjunto (ex.: fornecedor entrega peça a departamento sob um contrato). Porque: ternário decomposto em binários perde a informação de qual combinação foi acordada; ternário usado onde a regra era binária cria restrições erradas.
11. **DEVERIA** decompor um ternário em entidade associativa mais binários quando uma das pontas tiver restrição de unicidade própria (ex.: cada apólice tem um único titular). Porque: a restrição de chave no ternário diria que a apólice cobre só um dependente.
12. **DEVERIA** usar generalização/especialização só quando os subtipos têm atributos ou relacionamentos próprios, ou comportamento de regra diferente, e quando a pergunta "toda instância do supertipo é um subtipo?" for respondida. Porque: hierarquia sem diferença é complexidade sem ganho; hierarquia sem restrição declarada é ambígua.
13. **DEVERIA** declarar para cada especialização se é disjunta ou sobreposta, total ou parcial. Porque: essas duas restrições determinam validações e a forma de implementação depois.
14. **DEVERIA** definir o grão de cada entidade em uma frase ("uma linha de pedido é um produto em uma quantidade dentro de um pedido"). Porque: grão ambíguo é a origem de duplicidade e de agregações erradas.
15. **DEVERIA** marcar atributos derivados como derivados e não os tratar como dados primários. Porque: derivado pode ser recalculado; guardá-lo é decisão física posterior (ver [06-desnormalizacao-consciente](./06-desnormalizacao-consciente.md)).
16. **EVITAR** a "entidade universal" ou supertipo genérico demais (coisa, objeto, parte envolvida sem restrição). Porque: abstração máxima remove a capacidade do modelo de expressar regras e empurra semântica para dados e código.
17. **EVITAR** relacionamentos redundantes (ciclos em que um caminho é derivável por outros). Porque: duplicam a mesma informação e podem se contradizer.
18. **EVITAR** modelar estados e papéis transitórios como tipos de entidade separados quando são apenas valores de um atributo ou um papel de relacionamento. Porque: a entidade passa a "mudar de tipo" e o modelo não representa a transição.
19. **EVITAR** misturar nível conceitual com decisões de desempenho (ex.: duplicar atributos "para consulta"). Porque: otimização pertence ao nível físico e deve ser reversível.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O conceito tem identidade própria, vários atributos e/ou relacionamentos próprios | Entidade | Atributo da entidade dona |
| O conceito é estruturado (endereço com rua, cidade, código) e precisa ser consultado por partes | Entidade, ou atributo composto se for sempre lido inteiro | Atributo simples |
| A informação pode ter vários valores por instância (telefones, dependentes) | Atributo multivalorado se for só rótulo; entidade (fraca) se tiver atributos ou ciclo de vida | Atributo simples |
| A associação tem atributos próprios, identidade, histórico ou participa de outro relacionamento | Entidade associativa | Relacionamento simples |
| A associação é N:M e não tem nada além das duas chaves | Relacionamento N:M, a ser resolvido no nível lógico | — |
| A instância não tem identificador próprio e só existe dentro de outra (item de pedido, seção de curso) | Entidade fraca com relacionamento identificador e participação total | Entidade forte com identificador próprio |
| A existência de um lado depende do outro, mas ele tem identificador global (ex.: documento oficial) | Entidade forte com participação total | Participação parcial |
| Todo X deve ter ao menos um Y | Mínimo 1 no lado de Y (participação total de X) | Mínimo 0 |
| Cada X tem no máximo um Y | Máximo 1 no lado de Y | Máximo N |
| Há subgrupos com atributos ou relacionamentos próprios | Especialização com restrições declaradas | Um único tipo com atributo de categoria |
| Subgrupos não têm diferença estrutural, só rótulo | Atributo de categoria (domínio enumerado) | Especialização |
| Uma instância pode ser de vários subtipos ao mesmo tempo | Especialização sobreposta (ou relacionamento de papel com entidade de papel) | Disjunta |
| O subtipo da instância muda ao longo da vida (candidato vira funcionário vira ex-funcionário) | Modelar papéis como relacionamentos com período, não como subtipos fixos | Especialização |
| A associação envolve três tipos e só existe como combinação | Ternário ou entidade associativa de três pontas | Dois ou três binários |
| A regra de unicidade só vale para parte das pontas de um ternário | Decompor em entidade associativa e binários | Ternário |
| Há dúvida se algo é entidade ou relacionamento (ex.: casamento, contrato) | Escolha a leitura que atende o uso (se tem atributos, histórico e identidade, é entidade) e registre a decisão | — |
| O modelo precisa de tipos muito parecidos em vários domínios | Consultar padrões de modelagem reaproveitáveis ([07-padroes-de-modelagem-recorrentes](./07-padroes-de-modelagem-recorrentes.md)) | Modelar do zero |
| O objetivo é análise e relatórios, não transação | Modelo conceitual do negócio primeiro; depois [22-modelagem-dimensional](./22-modelagem-dimensional.md) | — |

> Nota (posição minoritária): parte da literatura de modelagem para negócios defende generalizar fortemente (supertipos amplos como "parte", "ativo", "evento") para obter modelos pequenos e estáveis, até chegar a um "modelo universal". A posição dominante em prática de projeto de banco é modelar no nível de abstração que o negócio reconhece e generalizar apenas onde houver ganho comprovado de regras compartilhadas, porque a generalização excessiva transfere regras para dados e dificulta restrições de integridade.

> Nota (posição minoritária): relacionamento ou entidade? A abordagem original ER aceita que o mesmo fato seja visto como entidade ou relacionamento conforme o contexto e delega a decisão ao responsável pelo modelo do negócio. A posição dominante em projeto é: se há atributos próprios, identidade ou participação em outras associações, é entidade (associativa).

## Checklist

**Ao planejar**

- [ ] Os requisitos, o glossário e documentos reais do negócio estão reunidos, com os termos ambíguos listados.
- [ ] Há ao menos um especialista de domínio disponível para validar o modelo em frases.
- [ ] Está definido o escopo: quais processos e dados entram neste modelo e quais ficam fora.
- [ ] Está escolhida uma notação que mostre mínimo e máximo nas duas pontas.
- [ ] Está decidido onde o modelo vive (repositório versionado) e quem o mantém.
- [ ] As fronteiras com o DDD estratégico e com o modelo de objetos do código estão claras.

**Ao revisar**

- [ ] Cada entidade tem nome do domínio, definição de uma frase, grão e identificador.
- [ ] Cada relacionamento tem nome, papéis, cardinalidade e participação nas duas pontas, e lê-se como frase correta nos dois sentidos.
- [ ] Nenhum N:M com atributo ficou sem entidade associativa.
- [ ] Nenhum conceito com identidade própria foi reduzido a atributo, e nenhum atributo foi inflado em entidade sem necessidade.
- [ ] Entidades fracas têm dono, relacionamento identificador e participação total.
- [ ] Cada generalização declara disjunta/sobreposta e total/parcial, e cada subtipo tem diferença real.
- [ ] Não há relacionamentos redundantes nem atributos derivados tratados como primários.
- [ ] Não há atributos multivalorados ou compostos sem decisão explícita.
- [ ] O modelo não contém termos físicos (tabela, índice, tipo de coluna, chave técnica).
- [ ] Os cenários de uso reais passam: cada pergunta do negócio tem caminho no modelo, sem ambiguidade de caminho.
- [ ] Existe registro das decisões duvidosas (entidade ou atributo, ternário ou binários) e das regras que o modelo não consegue expressar.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Relacionamento entre as mesmas duas entidades com dois sentidos lidos de forma diferente pelo negócio | Reler cardinalidade nos dois sentidos; normalmente é N:M disfarçado de 1:N |
| Atributo "preço" na entidade produto, mas o preço varia por fornecedor ou por período | Mover para a associação (atributo de relacionamento ou entidade associativa com período) |
| Campos repetidos `telefone1`, `telefone2`, `telefone3` | Atributo multivalorado ou entidade fraca de contato |
| Entidade "item de pedido" com identificador global próprio, sem uso fora do pedido | Entidade fraca, identificada por pedido mais número de linha |
| Atributo `tipo` com valores que mudam as colunas obrigatórias | Especialização com subtipos e atributos próprios |
| Hierarquia de subtipos em que as instâncias trocam de subtipo ao longo do tempo | Papéis com período em vez de subtipos fixos |
| Tipo de entidade "Genérico" ou "Item" que guarda coisas diferentes com atributos chave-valor | Modelar as entidades específicas e só generalizar onde houver regra compartilhada |
| Ternário usado onde duas das três pontas se explicam por uma binária (e restrição de unicidade é impossível de expressar) | Decompor em entidade associativa e binários, com papéis explícitos |
| Três binários entre três tipos onde o negócio exige o acordo conjunto | Ternário ou entidade associativa de três pontas |
| Relacionamentos em triângulo cujo terceiro é derivável dos outros dois | Remover o redundante, ou justificar a diferença semântica |
| Entidade sem identificador natural e sem dono | Procurar a regra de unicidade do negócio; se for dependente, torná-la fraca |
| Mínimo omitido: "um pedido tem itens" sem dizer se pode ter zero | Perguntar e registrar (1..N ou 0..N) |
| Atributo derivado (total, idade) guardado como dado primário no modelo | Marcar como derivado; decidir persistência só no físico |
| Modelo já com nomes de tabela, tipos, chaves técnicas e junções | Separar: voltar ao conceitual e deixar esses detalhes para o lógico e físico |
| Entidade "Cliente" cobrindo pessoa, empresa, fornecedor e funcionário sem diferença declarada | Supertipo "parte" com subtipos ou papéis, com restrição explícita |
| Estado do ciclo de vida modelado como tipos de entidade diferentes (pedido aberto, pedido pago) | Atributo de estado, mais histórico de transições se o negócio precisar |
| Nenhum especialista validou o modelo | Rodada de leitura em frases e casos reais antes de seguir para o lógico |
| Modelo com dezenas de entidades em um único diagrama ilegível | Dividir por subdomínio com entidades de ligação visíveis; um diagrama por pergunta |

## Exemplo agnóstico

Requisito em linguagem do domínio: "Clientes fazem pedidos. Um pedido tem uma ou mais linhas, cada uma para um produto e uma quantidade. Fornecedores oferecem produtos a um preço que muda com o tempo. Funcionários se reportam a um supervisor. Clientes podem ser pessoa ou empresa. Um funcionário pode ter dependentes."

Entidades e identificadores:

```
CLIENTE        id: documento_fiscal
  especializa-se em PESSOA_FISICA (nome, nascimento) | EMPRESA (razão_social)
  restrição: disjunta, total
PEDIDO         id: número            atributos: data_emissão
LINHA_PEDIDO   (fraca, dona: PEDIDO)  chave parcial: nº_linha   atributos: quantidade
PRODUTO        id: código            atributos: descrição
FORNECEDOR     id: documento_fiscal  atributos: nome
FUNCIONARIO    id: matrícula         atributos: nome
DEPENDENTE     (fraca, dona: FUNCIONARIO)  chave parcial: nome   atributos: parentesco
OFERTA         (entidade associativa FORNECEDOR x PRODUTO)
               atributos: preço, vigência_início, vigência_fim
```

Relacionamentos, com (mín, máx) por ponta:

```
CLIENTE      (0,N) --faz--           (1,1) PEDIDO
PEDIDO       (1,N) --contém--        (1,1) LINHA_PEDIDO     identificador de LINHA_PEDIDO
LINHA_PEDIDO (0,N) --refere-se a--   (1,1) PRODUTO
FORNECEDOR   (0,N) --faz-oferta--    (1,1) OFERTA
PRODUTO      (0,N) --é-objeto-de--   (1,1) OFERTA
FUNCIONARIO  (0,N) --supervisiona--  (0,1) FUNCIONARIO     papéis: supervisor / subordinado
FUNCIONARIO  (0,N) --tem--           (1,1) DEPENDENTE      identificador de DEPENDENTE
```

Leitura em frases para validar: "Um pedido tem uma ou mais linhas; cada linha pertence a exatamente um pedido e refere-se a exatamente um produto." "Um fornecedor pode ter nenhuma ou várias ofertas; cada oferta é de um fornecedor para um produto em um período."

Decisões visíveis: preço vive em OFERTA porque depende de fornecedor, produto e período (não cabe em PRODUTO); "pedido-produto" é N:M resolvido em LINHA_PEDIDO porque tem quantidade; "supervisor" tem mínimo 0 para admitir a raiz da hierarquia; dependente é fraca porque só existe como dependente de alguém.

## Referências

**Livros**

- Ramez Elmasri e Shamkant Navathe, *Fundamentals of Database Systems* (7ª ed.), Parte 2, Cap. 3 (modelo ER) e Cap. 4 (modelo EER) — https://www.pearson.com/en-us/subject-catalog/p/fundamentals-of-database-systems/P200000003546/9780137503827 — embasa: escopo do livro (capítulos de ER e EER como base da modelagem conceitual); definições detalhadas foram conferidas na fonte de curso abaixo, não no texto do livro.
- Martin Fowler, *Analysis Patterns: Reusable Object Models* — https://martinfowler.com/books/ap.html — embasa: modelos conceituais reutilizáveis extraídos de domínios reais (saúde, finanças, contabilidade); a página oficial só descreve o livro, e o conteúdo dos padrões não foi lido.

**Artigos/papers**

- Peter P.-S. Chen, *The Entity-Relationship Model: Toward a Unified View of Data*, ACM TODS 1(1), 1976 — https://www.csc.lsu.edu/~chen/pdf/erd-5-pages.pdf — embasa: origem do modelo; níveis de visão dos dados (conceitual antes do estrutural); definição de entidade, conjunto de entidades, relacionamento, papel; observação de que o que é entidade e o que é relacionamento depende de decisão do administrador do domínio. Só o trecho inicial legível (resumo, introdução, seções 2.1 e 2.2) foi lido; as seções posteriores não foram verificadas.

**Blogs**

- Nenhum blog aberto para este tópico.

**Sites/guias de referência**

- Notas de curso UC Davis ECS-165A, *2. Conceptual Modeling using the Entity-Relationship Model*, UC Davis ECS-165A — https://www.cs.ucdavis.edu/~ludaesch/ECS-165A-FQ13/handouts/2-er.pdf — embasa: definições de entidade, atributo, domínio, chaves, relacionamento, papel, atributo de relacionamento, razão de cardinalidade, participação total e parcial, restrições mín-máx, escolhas de projeto (atributo × entidade × relacionamento), especialização e generalização com restrições disjunta/sobreposta e total/parcial, e os sete passos de projeto de um esquema ER.
- Christos Faloutsos e Andy Pavlo, slides de ER (CMU 15-415/615) — https://15415.courses.cs.cmu.edu/spring2014/slides/02ERdiagrams.pdf — embasa: entidades fracas (chave parcial, relacionamento identificador), escolhas entidade × atributo (cônjuge, dependentes), entidade × relacionamento, ternário × binário (exemplo de apólice com restrição de unicidade e de contrato fornecedor-peça-departamento), cobertura e sobreposição em especialização.
