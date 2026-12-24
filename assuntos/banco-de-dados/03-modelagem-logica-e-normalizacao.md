---
assunto: banco-de-dados
topico: modelagem-logica-e-normalizacao
resumo: Como traduzir o modelo conceitual em tabelas e como a teoria de dependências funcionais e formas normais valida e corrige o esquema relacional.
quando_ler: ao converter um modelo entidade-relacionamento em tabelas, ao revisar um esquema que repete dados, ou ao decidir até que forma normal levar um esquema transacional
relacionados: [banco-de-dados/01-fundamentos-do-modelo-relacional, banco-de-dados/02-modelagem-conceitual, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/05-modelagem-fisica-e-tipos-de-dados, banco-de-dados/06-desnormalizacao-consciente, banco-de-dados/07-padroes-de-modelagem-recorrentes, banco-de-dados/22-modelagem-dimensional]
---
# Modelagem lógica e normalização

## Conceitos

**Modelagem lógica** é a etapa que transforma o modelo conceitual (entidades, relacionamentos, atributos, ver [02-modelagem-conceitual](./02-modelagem-conceitual.md)) em um esquema relacional: relações (tabelas), colunas, chaves primárias e estrangeiras. Ela ainda não decide tipos físicos, índices ou particionamento (ver [05-modelagem-fisica-e-tipos-de-dados](./05-modelagem-fisica-e-tipos-de-dados.md)). Duas atividades a compõem:

1. **Mapeamento**: aplicar regras mecânicas para converter cada construção do modelo conceitual em relações.
2. **Normalização**: validar o esquema resultante contra as regras de negócio expressas como dependências e decompor as relações que as violam.

**Por que normalizar.** Uma relação que mistura fatos sobre assuntos diferentes repete informação. A repetição causa três anomalias:

- **Anomalia de atualização**: o mesmo fato aparece em várias linhas; alterar uma e esquecer outra deixa o banco inconsistente.
- **Anomalia de inserção**: não é possível registrar um fato sem registrar outro. Exemplo: um departamento só existe se houver ao menos um funcionário nele, ou o endereço de um depósito só existe se o depósito tiver ao menos uma peça. A alternativa é guardar nulos nas colunas do outro assunto.
- **Anomalia de remoção**: apagar o último registro de um assunto apaga, sem intenção, o fato sobre o outro assunto. Exemplo: remover o último funcionário de um departamento apaga o departamento.

Normalizar é decompor relações até que cada fato seja armazenado em um único lugar, com a chave certa. O ganho é integridade garantida pela estrutura, não por disciplina da aplicação.

**Dependência funcional (DF).** `X → Y` vale em uma relação quando duas linhas que concordam em `X` sempre concordam em `Y`. Lê-se "X determina Y". DFs são regras do domínio, não propriedades de uma amostra de dados: uma instância pode satisfazer `X → Y` por acaso sem que a regra valha. A DF só tem sentido com identificadores únicos e sem ambiguidade (o nome de uma pessoa não determina o endereço se há homônimos).

Vocabulário necessário:

| Termo | Definição |
|---|---|
| Superchave | Conjunto de colunas `K` tal que `K → todas as colunas`. |
| Chave candidata | Superchave mínima: nenhum subconjunto próprio dela é superchave. |
| Atributo primo | Coluna que pertence a alguma chave candidata. |
| Atributo não primo | Coluna que não pertence a nenhuma chave candidata. |
| DF trivial | `X → Y` com `Y ⊆ X`; vale sempre. |
| Fecho `X+` | Todas as colunas determinadas por `X`, aplicando transitividade e as demais regras de inferência sobre o conjunto de DFs. |
| Cobertura mínima | Conjunto equivalente de DFs sem DF redundante e sem coluna supérflua à esquerda. |

**Formas normais.** Cada forma normal é um filtro mais estrito sobre as DFs (e, nas formas altas, sobre outras dependências):

- **1FN**: cada coluna guarda um valor atômico do ponto de vista do domínio e não há grupos repetidos (colunas `telefone1`, `telefone2`, `telefone3`, ou lista dentro de uma coluna). Todas as linhas têm a mesma estrutura.
- **2FN**: está em 1FN e nenhuma coluna não prima depende de apenas parte de uma chave candidata composta. Só pode ser violada quando existe chave composta. Exemplo: `(peça, depósito, quantidade, endereço_do_depósito)` com chave `(peça, depósito)`; `endereço_do_depósito` depende só de `depósito`.
- **3FN**: está em 2FN e nenhuma coluna não prima depende de outra coluna não prima (dependência transitiva). Definição geral: para toda DF não trivial `X → Y` da relação, vale pelo menos uma de: `X` é superchave; cada coluna de `Y − X` é prima. Resumo em uma frase: cada coluna fornece um fato sobre a chave, sobre a chave inteira e sobre nada além da chave. Exemplo: `(funcionário, departamento, local_do_departamento)` com chave `funcionário`; `local` depende de `departamento`.
- **BCNF** (Boyce-Codd): para toda DF não trivial `X → Y`, `X` é superchave. É a 3FN sem a cláusula dos atributos primos. Toda relação em BCNF está em 3FN.
- **4FN**: está em BCNF e não contém duas ou mais dependências multivaloradas independentes não triviais sobre o mesmo sujeito. Exemplo: `(funcionário, habilidade, idioma)` onde habilidades e idiomas são independentes entre si. Todas as combinações têm de existir para manter a regularidade; isso gera produto cartesiano, e cada nova habilidade exige uma linha por idioma. Mesmo sem nenhuma DF não trivial a relação está em BCNF e ainda assim sofre anomalias.
- **5FN** (forma de projeção-junção): está em 4FN e toda dependência de junção decorre das chaves candidatas. Aparece quando um fato ternário (ou maior) só pode ser reconstruído pela junção de três ou mais projeções, não de duas. Exemplo: `(agente, empresa, produto)` com a regra "se o agente vende o produto, representa a empresa que o fabrica e vende para ela, então vende esse produto para essa empresa" se decompõe em três tabelas binárias. Sem essa regra cíclica, a decomposição em três perderia informação e a relação ternária deve permanecer inteira.
- Existem formas além da 5FN (por exemplo a 6FN, voltada a dados temporais) e variantes entre 3FN e BCNF; são raras em modelagem transacional.

Hierarquia: `5FN ⊂ 4FN ⊂ BCNF ⊂ 3FN ⊂ 2FN ⊂ 1FN`.

**Decomposição.** Normalizar é dividir uma relação `R` em `R1` e `R2` tais que `R1 ∪ R2 = R`. A decomposição é boa quando tem duas propriedades:

- **Sem perda de junção (lossless)**: `R1 ⋈ R2 = R` exatamente, sem linhas espúrias nem faltantes. Condição suficiente para duas partes: a interseção `R1 ∩ R2` determina `R1` ou determina `R2` (é superchave de pelo menos uma das partes). Se a relação satisfaz `X → Y`, ela se decompõe sem perda em `X ∪ Y` e `X ∪ (R − Y)` (teorema de Heath).
- **Preservação de dependências**: toda DF original pode ser verificada olhando uma única relação resultante, sem junção. Formalmente, a união das DFs projetadas nas partes é equivalente ao conjunto original.

Decomposição com perda, exemplo: `funcionário(id, nome, rua, cidade, salário)` partida em `(id, nome)` e `(nome, rua, cidade, salário)`. A interseção `nome` não é chave; com dois funcionários de mesmo nome a junção devolve linhas que nunca existiram.

Projetar DFs não é só filtrar colunas: com `A → B` e `B → C`, a projeção sobre `{A, C}` contém `A → C`, que não está no conjunto original mas decorre dele.

## Regras

### Mapeamento do modelo conceitual

1. **DEVE** mapear cada entidade forte para uma relação com chave primária própria e uma coluna por atributo simples. Atributo composto vira suas componentes simples. Porque: é o passo de base; todos os outros referenciam essas chaves.
2. **DEVE** mapear entidade fraca para uma relação que inclui como chave estrangeira a chave do dono; a chave primária é a chave do dono mais a chave parcial da fraca. Porque: a existência e a identidade da fraca dependem do dono, e a chave estrangeira garante isso.
3. **DEVE** mapear relacionamento 1:N colocando uma chave estrangeira na relação do lado N, apontando para a relação do lado 1, e levando para ela os atributos do relacionamento. Porque: é a forma mais simples e não introduz relação extra.
4. **DEVE** mapear relacionamento N:N em uma relação própria (associativa) com chaves estrangeiras para as duas entidades; a chave primária é a combinação delas (ou combinação mais atributo que distinga ocorrências repetidas do mesmo par), e atributos do relacionamento viram colunas dessa relação. Porque: uma célula não guarda conjunto de chaves sem quebrar a 1FN.
5. **DEVE** mapear relacionamento n-ário (n > 2) em uma relação com chave estrangeira para cada participante. Porque: decompor um ternário em binários sem checar a 5FN pode perder fatos.
6. **DEVE** mapear atributo multivalorado em uma relação própria com a chave do dono como chave estrangeira; a chave primária é a chave do dono mais o valor. Porque: evita colunas repetidas e listas em coluna.
7. **DEVE** mapear relacionamento 1:1 por uma de três abordagens: chave estrangeira com restrição de unicidade em um dos lados; fusão das duas entidades em uma relação; relação de referência cruzada. Escolha como lado da chave estrangeira a entidade com participação total. Porque: a participação total permite declarar a coluna como não nula e evita nulos.
8. **DEVERIA** preferir a fusão em uma relação só quando as duas participações são totais, as duas entidades têm o mesmo ciclo de vida e ninguém referencia uma sem a outra. Porque: fora disso a fusão força nulos ou acopla ciclos de vida diferentes.
9. **DEVERIA** reservar a relação de referência cruzada para 1:1 com participação parcial nos dois lados e relacionamento esparso. Porque: evita colunas majoritariamente nulas nos dois lados, ao custo de uma junção.
10. **DEVE** declarar a cardinalidade mínima no esquema: chave estrangeira `NOT NULL` para participação total do lado N em 1:N; restrição de unicidade na chave estrangeira para 1:1. Porque: o que o modelo conceitual afirma e o esquema não impõe vira regra só de aplicação.

### Hierarquias (generalização e especialização)

11. **DEVE** escolher uma das quatro estratégias de mapeamento conforme a hierarquia ser total ou parcial e disjunta ou sobreposta (tabela em Decisões): relações para superclasse e subclasses; relações só para subclasses; relação única com um atributo de tipo; relação única com um indicador booleano por subclasse. Porque: cada uma tem pré-condições de correção distintas.
12. **DEVERIA** adotar por padrão superclasse e subclasses em relações separadas, cada subclasse com chave primária que também é chave estrangeira para a superclasse. Porque: funciona para qualquer hierarquia, mantém colunas obrigatórias como `NOT NULL` e permite referenciar a superclasse por chave estrangeira.
13. **DEVE**, ao usar relação única com atributo de tipo, impor por restrição de verificação que as colunas de uma subclasse só sejam preenchidas quando o tipo for o dela e sejam obrigatórias nesse caso. Porque: sem isso a relação aceita combinações impossíveis de colunas.
14. **EVITAR** relação só de subclasses (sem superclasse) quando outras relações precisam referenciar "qualquer membro da superclasse". Porque: não há uma chave estrangeira única que aponte para todas as tabelas de subclasse.

### Normalização

15. **DEVE** levantar as DFs a partir das regras de negócio, perguntando "dado este valor, quantos valores desta outra coluna são possíveis?", e nunca a partir da inspeção de uma amostra. Porque: uma instância pode satisfazer uma DF por acaso; só a regra de negócio a garante.
16. **DEVE** colocar todo esquema transacional em 1FN, 2FN e 3FN no mínimo, e visar BCNF. Porque: elimina as anomalias de atualização, inserção e remoção para DFs.
17. **DEVE** garantir que toda decomposição seja sem perda de junção: a interseção das partes é chave de pelo menos uma delas. Porque: decomposição com perda produz linhas falsas.
18. **DEVERIA** preferir decomposições que preservam dependências. Porque: DF que atravessa relações só é verificável por junção a cada escrita, custosa, ou fica sem garantia.
19. **DEVE**, quando BCNF e preservação de dependências forem incompatíveis, ficar em 3FN e proteger por outro meio a DF cujo determinante não é superchave (tabela do determinante com chave estrangeira composta, verificação por gatilho ou por regra transacional). Porque: 3FN sempre admite decomposição sem perda e com preservação, BCNF nem sempre; mas em 3FN a chave não impede que o mesmo determinante apareça com dois valores.
20. **DEVE** separar, em relações distintas, fatos multivalorados independentes sobre o mesmo sujeito (4FN). Porque: manter os dois na mesma relação exige produto cartesiano e multiplica linhas a cada inserção.
21. **DEVERIA** verificar 5FN somente em relações ternárias ou maiores cujas colunas formam chave composta inteira. Porque: é onde dependências de junção aparecem; em relações com chave simples ela é consequência de BCNF.
22. **DEVE** usar valores atômicos conforme o domínio: se a aplicação consulta ou restringe a parte de um valor (dia de uma data, DDD de um telefone), a parte deve ser coluna; se trata o valor como opaco, pode ficar em uma coluna. Porque: atomicidade é relativa ao uso, não ao formato.
23. **EVITAR** colunas numeradas (`item1`, `item2`) e listas separadas por delimitador dentro de uma coluna. Porque: violam a 1FN, impedem restrição de integridade referencial e quebram quando o limite muda.
24. **EVITAR** repetir o mesmo fato em duas relações diferentes. Porque: as formas normais só detectam redundância dentro de uma relação; a redundância entre relações precisa ser percebida na revisão do modelo.
25. **DEVE** tratar desnormalização como decisão posterior, medida e documentada, não como ponto de partida. Porque: normalizar primeiro preserva a referência de correção (ver [06-desnormalizacao-consciente](./06-desnormalizacao-consciente.md)).

## Decisões

### Qual forma normal visar

| Se | Faça | Senão |
|---|---|---|
| Esquema transacional (muitas escritas, integridade importa) | Visar BCNF; aceitar 3FN quando BCNF perderia dependência | Ver desnormalização consciente ou modelagem dimensional |
| Relação em 3FN com todas as chaves candidatas sem sobreposição | Já está em BCNF; nada a fazer | Verificar DFs em que o determinante não é superchave |
| BCNF obrigaria perder uma DF que cruza relações | Manter 3FN e proteger a DF com restrição adicional | Decompor em BCNF |
| Relação com dois ou mais conjuntos multivalorados independentes sobre o mesmo sujeito | Separar em uma relação por conjunto (4FN) | Se os conjuntos são correlacionados, manter junto e registrar a correlação como regra |
| Relação ternária ou maior sem DFs próprias entre as colunas | Perguntar se o fato decompõe em pares sem perda; só então 5FN | Manter ternária inteira |
| Consultas analíticas dominam e a escrita é rara ou em lote | Ver [22-modelagem-dimensional](./22-modelagem-dimensional.md) | Seguir a linha de transacional |

### 3FN ou BCNF

| Se | Faça | Senão |
|---|---|---|
| Existe DF `X → Y` com `X` não superchave e `Y` formado só por colunas primas | Relação está em 3FN mas não em BCNF; decida pela tabela de baixo | Já em BCNF |
| Decomposição em BCNF preserva todas as DFs | Decomponha em BCNF | Escolha entre as duas linhas abaixo |
| Redundância residual da 3FN é pequena e a DF de determinante não chave pode ser protegida | Fique em 3FN | |
| A redundância da 3FN é grande ou exige nulos para fatos legítimos | Decomponha em BCNF e proteja a DF perdida fora da estrutura | |

Exemplo do caso em que importa: relação `orientação(aluno, orientador, departamento)` com `orientador → departamento` e `(aluno, departamento) → orientador`. Chaves candidatas: `(aluno, departamento)` e `(aluno, orientador)`. Está em 3FN (`departamento` é primo), mas não em BCNF (`orientador` não é superchave). Qualquer decomposição para BCNF perde a DF `(aluno, departamento) → orientador`, porque nenhuma parte contém as três colunas, e a regra "um aluno não tem dois orientadores no mesmo departamento" deixa de ser verificável sem junção. O custo de ficar em 3FN é repetir o departamento a cada par aluno-orientador.

### Mapeamento de relacionamento 1:1

| Se | Faça | Senão |
|---|---|---|
| Uma entidade tem participação total | Chave estrangeira nela, `NOT NULL` e única | Próxima linha |
| As duas têm participação total e ciclo de vida idêntico | Fundir em uma relação | Próxima linha |
| As duas têm participação parcial e o vínculo é esparso | Relação de referência cruzada com as duas chaves, cada uma única | Chave estrangeira única e anulável no lado que tende a existir |

### Mapeamento de hierarquia

| Se | Faça | Senão |
|---|---|---|
| Qualquer hierarquia (total ou parcial, disjunta ou sobreposta) e subclasses com atributos próprios relevantes | Relações separadas para superclasse e cada subclasse | Próxima linha |
| Hierarquia total e disjunta; ninguém referencia a superclasse como um todo | Só relações de subclasses, repetindo as colunas da superclasse | Superclasse mais subclasses |
| Hierarquia disjunta, poucas colunas específicas, consultas sempre pelo conjunto | Relação única com coluna de tipo e restrições de verificação | Relações separadas |
| Hierarquia sobreposta com poucas subclasses | Relação única com um indicador booleano por subclasse | Relações separadas, uma linha por subclasse a que o membro pertence |

Custos a lembrar: relação única gera muitos nulos e depende de restrições para ficar íntegra; relações separadas exigem junção para reconstruir a entidade completa; só subclasses repete colunas.

### Reconhecer violações em esquema existente

| Se | Faça | Senão |
|---|---|---|
| Há colunas numeradas ou lista em coluna | Mover para relação filha (1FN) | Seguir |
| Chave composta e coluna que só depende de uma parte | Extrair para relação cuja chave é a parte (2FN) | Seguir |
| Coluna não chave que repete igual sempre que outra coluna não chave se repete | Extrair o par para relação própria (3FN) | Seguir |
| Determinante que não é superchave e que não cai nos casos acima | Avaliar BCNF e preservação | Seguir |
| Duas listas independentes na mesma relação | Separar (4FN) | Seguir |

Teste de candidato a DF `X → Y` em dados existentes (evidência, não prova):

```
-- X determina Y nesta instância se a consulta não devolve linhas
SELECT X FROM t GROUP BY X HAVING COUNT(DISTINCT Y) > 1
```

Se devolve linhas, a DF não vale (a regra existe como ideia, mas os dados a contradizem: erro de dado ou regra falsa). Se não devolve, ainda é preciso confirmar com a regra de negócio.

> Nota (posição minoritária): parte da literatura de uso prático trata a 3FN como o limite "necessário para a maioria dos aplicativos" e descreve BCNF, 4FN e 5FN como raramente consideradas (um guia chega a rotular a 4FN como BCNF, o que é incorreto; a 4FN é estritamente mais forte). A posição dominante nas fontes acadêmicas é visar BCNF e verificar 4FN porque as anomalias que elas removem são reais. Outra posição de peso (Kent) é que normalizar não é obrigatório: o projeto deve considerar o custo de recuperação, pois relações mais decompostas exigem mais junções. Este tópico adota normalizar primeiro e relaxar com evidência.

## Checklist

**Ao planejar**

- [ ] Lista de DFs escrita a partir das regras de negócio, com identificadores únicos definidos para cada entidade.
- [ ] Chaves candidatas identificadas para cada relação; chave primária escolhida entre elas.
- [ ] Cada relacionamento classificado em 1:1, 1:N ou N:N, com participação (total ou parcial) anotada.
- [ ] Para cada hierarquia: total ou parcial, disjunta ou sobreposta, definidas, e estratégia de mapeamento escolhida.
- [ ] Atributos multivalorados e compostos identificados e mapeados.
- [ ] Meta de forma normal declarada (padrão BCNF, mínimo 3FN) e exceções previstas.

**Ao revisar**

- [ ] Nenhuma coluna numerada, lista em coluna ou grupo repetido (1FN).
- [ ] Nenhuma coluna não prima depende de parte de chave composta (2FN).
- [ ] Nenhuma coluna não prima depende de outra coluna não prima (3FN).
- [ ] Todo determinante não trivial é superchave, ou a exceção de 3FN está registrada com a DF protegida por outro meio (BCNF).
- [ ] Nenhuma relação mistura dois conjuntos multivalorados independentes (4FN).
- [ ] Relações ternárias inspecionadas quanto à decomposição em pares (5FN).
- [ ] Cada decomposição é sem perda: a interseção das partes é chave de uma delas.
- [ ] Cada DF original é verificável em uma só relação, ou a perda está documentada e protegida.
- [ ] Chaves estrangeiras e `NOT NULL` refletem a participação total e a cardinalidade do modelo.
- [ ] Nenhum mesmo fato armazenado em duas relações.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Colunas `valor1`, `valor2`, `valor3` | Relação filha com uma linha por valor |
| Coluna com valores separados por vírgula ou delimitador | Relação filha ou relação associativa, conforme a cardinalidade |
| Mesmo nome e endereço de cliente repetidos em cada linha de pedido | Relação própria de cliente referenciada por chave estrangeira |
| Alterar o endereço de um depósito exige `UPDATE` em muitas linhas | Mover o atributo para a relação do depósito (2FN) |
| Relação sem fato próprio para uma entidade; ela só existe quando há filho | Relação própria da entidade (corrige anomalia de inserção) |
| Apagar a última linha filha apaga a informação do pai | Separar pai e filho |
| Colunas que são nulas em todas as linhas de um tipo e preenchidas em outro, sem restrição | Dividir a hierarquia em relações por subclasse, ou impor restrição de verificação por tipo |
| Relação N:N sem relação associativa, com a chave estrangeira guardando lista de chaves | Relação associativa com chave composta |
| Decomposição em que `(id, nome)` e `(nome, resto)` são juntados por `nome` | Decompor por uma coluna determinante (chave) comum |
| Relação `(funcionário, habilidade, idioma)` com todas as combinações | Duas relações: `(funcionário, habilidade)` e `(funcionário, idioma)` |
| Decomposição em BCNF que deixa regra de unicidade verificável só por junção | Voltar à 3FN e proteger a regra com restrição de unicidade ou verificação transacional |
| Fatos de assuntos diferentes na mesma chave porque "a tela mostra junto" | Normalizar o armazenamento; compor na leitura (visão ou consulta) |
| Normalizar até cada coluna virar relação própria sem DF que o justifique | Parar quando todo determinante é chave; fragmentação além disso só adiciona junções |

## Exemplo agnóstico

Relação não normalizada de pedidos de peças:

```
pedido_linha(
  pedido_id, cliente_id, cliente_nome, cliente_cidade, cidade_regiao,
  peca_id, peca_descricao, quantidade
)
chave candidata: (pedido_id, peca_id)
```

DFs vindas das regras de negócio:

```
pedido_id               -> cliente_id
cliente_id              -> cliente_nome, cliente_cidade
cliente_cidade          -> cidade_regiao
peca_id                 -> peca_descricao
(pedido_id, peca_id)    -> quantidade
```

Diagnóstico:

- 1FN: todas as colunas atômicas; ok.
- 2FN: `cliente_id`, `peca_descricao` etc. dependem de parte da chave. Violação.
- 3FN: `cliente_nome` depende de `cliente_id`, que é não primo; `cidade_regiao` depende de `cliente_cidade`. Violação.

Decomposição, cada passo sem perda (a interseção é chave da parte que a contém):

```
pedido_item (pedido_id, peca_id, quantidade)
    PK (pedido_id, peca_id)
    FK pedido_id -> pedido
    FK peca_id   -> peca

pedido (pedido_id, cliente_id)
    PK pedido_id
    FK cliente_id -> cliente

peca (peca_id, peca_descricao)
    PK peca_id

cliente (cliente_id, cliente_nome, cidade_id)
    PK cliente_id
    FK cidade_id -> cidade

cidade (cidade_id, cidade_nome, regiao)
    PK cidade_id
```

Todas as DFs originais permanecem verificáveis em uma relação (`pedido_id -> cliente_id` em `pedido`; `cliente_id -> cliente_nome, cidade_id` em `cliente`; e assim por diante), logo há preservação de dependências. Todo determinante é chave: o esquema está em BCNF.

Mapeamento de N:N com atributo: `aluno` N:N `disciplina` com atributo `nota`:

```
matricula (aluno_id, disciplina_id, nota)
    PK (aluno_id, disciplina_id)
    FK aluno_id      -> aluno
    FK disciplina_id -> disciplina
```

Mapeamento de hierarquia disjunta `pessoa` com subclasses `empregado` e `cliente` (superclasse mais subclasses):

```
pessoa    (pessoa_id, nome, tipo)   PK pessoa_id
empregado (pessoa_id, salario)      PK pessoa_id; FK pessoa_id -> pessoa
cliente   (pessoa_id, limite)       PK pessoa_id; FK pessoa_id -> pessoa
```

Relação única equivalente, com a restrição que a torna íntegra:

```
pessoa (pessoa_id, nome, tipo, salario, limite)
CHECK ( (tipo = 'empregado' AND salario IS NOT NULL AND limite IS NULL)
     OR (tipo = 'cliente'   AND limite  IS NOT NULL AND salario IS NULL) )
```

Caso de 3FN sem BCNF (resolvido em Decisões): `orientacao(aluno, orientador, departamento)`. Se a regra "um aluno não tem dois orientadores no mesmo departamento" precisa ser garantida, manter a relação inteira em 3FN e declarar unicidade em `(aluno, departamento)` preserva a regra. Falta proteger `orientador -> departamento`, que essa chave não cobre; a tabela do determinante com FK composta impede que o mesmo orientador apareça em dois departamentos:

```
orientador (orientador, departamento)         PK orientador; UNIQUE (orientador, departamento)
orientacao (aluno, orientador, departamento)  PK (aluno, departamento);
                                              FK (orientador, departamento) -> orientador (orientador, departamento)
```

A repetição de `departamento` permanece, mas não pode mais divergir.

## Referências

**Livros**

- Silberschatz, Korth, Sudarshan, *Database System Concepts*, 7ª ed., capítulo 7 (Normalization): página oficial do livro — https://www.db-book.com/ ; slides oficiais do capítulo — https://www.db-book.com/slides-dir/PDF-dir/ch7.pdf — embasa: boas características de projeto, DFs, decomposição com e sem perda, BCNF, 3FN, preservação de dependências, comparação BCNF versus 3FN, anomalias da BCNF sem 4FN.
- Elmasri, Navathe, *Fundamentals of Database Systems*, capítulo 7 (mapeamento ER e EER para relacional), slides do livro — https://cs.purdue.edu/homes/bb/cs448_Fall2016/lecture-files/pdf/ch07-Relational%20Database%20Design%20by%20ER-%20and%20EERR-to-Relational%20Mapping.pdf — embasa: passos de mapeamento de entidades fortes e fracas, 1:1 (três abordagens), 1:N, N:N, multivalorados, n-ários e as opções de mapeamento de hierarquia.
- C. J. Date, *Database Design and Relational Theory: Normal Forms and All That Jazz* — páginas do livro (O'Reilly e Springer) retornaram acesso negado na leitura; o livro foi consultado apenas por resultados de busca com descrição do sumário (formas normais até a 6FN), sem embasar regras específicas deste texto.

**Artigos/papers**

- William Kent, *A Simple Guide to Five Normal Forms in Relational Database Theory*, CACM, 1983 — https://www.bkent.net/Doc/simple5.htm — embasa: definições e exemplos de 1FN a 5FN, anomalias, dependência funcional, 4FN com fatos multivalorados independentes, 5FN com decomposição em três partes, observação de que normalização total não é obrigatória e de que a redundância entre relações não é detectada pelas formas normais.

**Blogs**

- (nenhuma fonte de blog aberta nesta pesquisa)

**Sites/guias de referência**

- Stéphane Bressan (baseado em Ling Tok Wang), *6. Normalization*, NUS CS 4221 — https://www.comp.nus.edu.sg/~lingtw/normalization.pdf — embasa: critérios de decomposição (perda, preservação, redundância global), teorema de Heath, projeção de DFs, algoritmo de decomposição binária, síntese de 3FN com cobertura mínima, limitações da decomposição em BCNF.
- Notas de aula SFU CMPT 354, *Comparison of BCNF and 3NF* — https://www2.cs.sfu.ca/CourseCentral/354/zaiane/material/notes/Chap6/node12.html — embasa: ordem de preferência de metas (BCNF sem perda e com preservação; senão 3FN) e custo de junção da decomposição.
- Guia de normalização para iniciantes (Microsoft Learn, arquivado) — https://learn.microsoft.com/en-us/office/troubleshoot/access/database-normalization-description — embasa: exemplos de 1FN a 3FN, posição prática de que a 3FN costuma bastar, ressalva sobre desempenho de muitas tabelas pequenas; contém rótulo incorreto de 4FN como BCNF.
- CMU 15-445/645, notas de aula — https://15445.courses.cs.cmu.edu/fall2024/notes/ — a listagem foi aberta, mas não contém nota sobre normalização; não embasa regras.
