---
assunto: design-de-codigo
topico: 23-refatoracao/03-catalogo-compor-mover-e-organizar-dados
resumo: Catálogo de refatorações para compor funções, mover responsabilidades entre unidades e organizar dados, cada uma com sinal de uso, motivação, mecânica em passos pequenos e a refatoração inversa.
quando_ler: ao quebrar função longa, ao mover comportamento para onde estão os dados, ao dividir ou fundir classes, ao encapsular campo ou coleção, ao trocar valor primitivo por tipo próprio
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao/01-definicao-e-passos-seguros, design-de-codigo/23-refatoracao/04-catalogo-condicionais-interfaces-e-heranca]
---
# Catálogo: compor funções, mover responsabilidades e organizar dados

Os nomes seguem o catálogo da 2ª edição da obra de referência; entre parênteses vai o nome original, para localizar a entrada. Cada refatoração tem uma inversa, e a escolha entre as duas depende do código que se tem. A seleção abaixo é a das refatorações mais usadas, não o catálogo inteiro; as demais estão em [04](./04-catalogo-condicionais-interfaces-e-heranca.md) e no site do catálogo. O número de entradas varia entre edições e a versão web.

## Conceitos

O sinal de uso de cada refatoração vem de um **code smell** ([22](../22-code-smells.md)): o sintoma aponta o provável destino. A **mecânica** é a receita em passos pequenos; não é o único caminho, mas funciona na maioria dos casos. Em toda mecânica vale a regra de [01](./01-definicao-e-passos-seguros.md): testes a cada passo, reverter ao verde se ficar vermelho.

### Grupo 1: compor funções

Sinal geral: função longa, comentário explicando um bloco, expressão que exige decifrar, variável temporária que carrega valor derivado.

**Extrair Função (Extract Function)** — inversa: Internalizar Função.

- Motivação: separar a intenção (o nome) da implementação (o corpo); funções pequenas e bem nomeadas dispensam comentário e podem ser reutilizadas. Um bloco que exige comentário para dizer o que faz é candidato.
- Mecânica: (1) crie a função nova com nome que diga o propósito; (2) copie o trecho para ela; variáveis declaradas só dentro do trecho viram locais; (3) variáveis lidas e declaradas antes viram parâmetros (ou elimine-as com Substituir Temporária por Consulta); (4) se o trecho altera uma variável local que a rotina original ainda usa, devolva o valor; (5) substitua o trecho original pela chamada; (6) rode os testes.

**Internalizar Função (Inline Function)** — inversa de Extrair Função.

- Motivação: o corpo é tão claro quanto o nome; excesso de delegação; reorganizar um conjunto de funções mal divididas antes de extrair de novo.
- Mecânica: confirme que a função não é polimórfica; localize todos os chamadores; substitua cada chamada pelo corpo, um chamador por vez, com testes; remova a definição.

**Extrair Variável (Extract Variable)** / **Internalizar Variável (Inline Variable)**

- Motivação: dar nome a uma subexpressão complexa; a inversa vale quando o nome não diz mais que a expressão.
- Mecânica: garanta que a expressão não tem efeito colateral; declare variável imutável com a expressão; substitua o trecho; teste.

**Substituir Temporária por Consulta (Replace Temp with Query)**

- Motivação: variável temporária que guarda um valor derivado impede extrair o trecho (precisa ser parâmetro); transformá-la em função que calcula o valor libera a extração e remove duplicação.
- Mecânica: confirme que a variável é atribuída uma só vez; extraia a expressão para função; substitua as leituras da variável pela chamada; remova a variável.

**Separar Fase (Split Phase)**

- Motivação: um bloco faz duas coisas em sequência com dados intermediários (interpretar entrada, depois calcular); separar em duas fases, ligadas por uma estrutura de dados intermediária, deixa cada uma compreensível e testável.
- Mecânica: extraia a segunda fase em função; introduza o objeto intermediário e passe-o à segunda fase; mova o que pertence à primeira fase para seu início; extraia a primeira fase como função que devolve o intermediário.

**Separar Laço (Split Loop)** e **Deslizar Instruções (Slide Statements)**

- Separar Laço: um laço que faz duas tarefas vira dois laços de uma tarefa cada; preparar extração. Custo de desempenho costuma ser desprezível; meça se importar.
- Deslizar Instruções: aproximar declaração e uso, ou agrupar código relacionado; verifique que a ordem não altera resultado (efeitos colaterais, dependências).

### Grupo 2: mover responsabilidades

Sinal geral: inveja de característica (função usa mais dados de outra unidade do que da sua), mudança divergente, mudança em tiro de espingarda (muda um conceito, edita muitos lugares), classe com responsabilidades demais ou de menos.

**Mover Função (Move Function)** — também chamada de Mover Método.

- Motivação: melhorar coesão (a função mora com os dados que mais usa) e reduzir acoplamento (a unidade de origem pode deixar de depender da de destino).
- Mecânica: (1) examine tudo o que a função usa na unidade de origem; o que só ela usa deve ir junto; verifique se há versões em superclasses ou subclasses (mover sem polimorfismo pode ser inseguro); (2) declare a função na unidade de destino, com nome adequado ao novo papel; (3) arranje o acesso ao objeto de destino (campo existente, parâmetro, método); (4) faça a original delegar à nova, ou apague-a e atualize os chamadores; (5) teste.

**Mover Campo (Move Field)**

- Motivação: o dado é mais usado ou alterado em outra unidade; ao mover campo, move-se junto o comportamento que o usa.
- Mecânica: encapsule o campo (acesso só por funções); crie o campo no destino; faça os acessores da origem delegarem; teste; ajuste chamadores; remova o campo antigo.

**Extrair Classe (Extract Class)** / **Internalizar Classe (Inline Class)**

- Motivação: classe com duas responsabilidades coesas por conjuntos distintos de dados e métodos deve ser dividida; a inversa funde classe que ficou sem papel claro.
- Mecânica de extração: defina a responsabilidade a separar; crie a classe nova; ligue-a à antiga; mova campo por campo e função por função (Mover Campo, Mover Função), testando a cada movimento; decida se a nova classe é exposta ou fica oculta; revise nomes e relações.

**Ocultar Delegado (Hide Delegate)** / **Remover Intermediário (Remove Middle Man)**

- Ocultar Delegado: o cliente navega por uma cadeia de objetos (`a.b.c`); criar uma função na unidade do meio que esconde a cadeia reduz acoplamento a cada elo.
- Remover Intermediário: quando a unidade só repassa chamadas, a delegação é custo sem retorno; deixe o cliente falar com o delegado. As duas são inversas; a medida certa é a que torna a mudança de estrutura mais barata.

### Grupo 3: organizar dados

Sinal geral: campo público, coleção exposta, primitivo que acumulou regras, variável que muda de papel, valores derivados guardados e desatualizados.

**Encapsular Variável (Encapsulate Variable)**

- Motivação: dado acessado de muitos lugares é difícil de mudar; centralizar o acesso permite validar, observar e mudar a representação.
- Mecânica: crie funções de leitura e escrita; substitua os acessos diretos, um a um, com testes; restrinja a visibilidade da variável.

**Encapsular Coleção (Encapsulate Collection)**

- Motivação: devolver a coleção pela leitura direta deixa clientes alterá-la sem o dono saber; setter que troca a coleção inteira tira o controle sobre inclusões e remoções individuais.
- Mecânica: crie operações de incluir e remover elemento; inicialize a coleção vazia no construtor; troque os usos do setter pelas novas operações (ou faça o setter delegar a elas); troque quem altera o resultado da leitura pelas operações novas; faça a leitura devolver visão somente leitura (ou cópia); mova para dentro da classe a lógica que os clientes faziam sobre a coleção.

**Substituir Primitivo por Objeto (Replace Primitive with Object)**

- Motivação: um número ou texto que ganhou regras (formatação, validação, comparação, unidade) e se repete em várias classes merece tipo próprio; o tipo concentra as regras, evita misturar unidades e permite que o compilador impeça erros ([07](../07-contratos-invariantes-e-modelagem-com-tipos.md), [12](../12-entidades-e-objetos-de-valor.md)).
- Mecânica: se o campo é acessado diretamente dentro da classe, encapsule-o antes; crie a classe do valor, com construtor que recebe o valor simples e sem setter (cada novo valor é um objeto novo); troque o tipo do campo; faça a leitura devolver o valor do objeto; faça a escrita criar o objeto novo; teste; mova para o novo tipo a lógica que lhe pertence.

**Dividir Variável (Split Variable)**

- Motivação: variável atribuída mais de uma vez com papéis diferentes (e que não é acumulador nem índice de laço) engana o leitor; uma variável por papel.
- Mecânica: renomeie na declaração e nos usos até a atribuição seguinte; torne imutável; teste; repita para a próxima atribuição.

**Substituir Variável Derivada por Consulta (Replace Derived Variable with Query)**

- Motivação: dado derivado guardado pode ficar fora de sincronia com a fonte; calcular sob demanda elimina a classe de erro. Exceção: o dado derivado de uma fonte imutável pode ser guardado.
- Mecânica: identifique todas as atualizações da variável; crie função que calcula o valor; substitua as leituras; remova a variável e as atualizações.

**Trocar Referência por Valor (Change Reference to Value)** / **Trocar Valor por Referência (Change Value to Reference)**

- Motivação: objeto imutável compara-se por conteúdo e circula sem coordenação; entidade com identidade e estado compartilhado deve existir uma só vez e ser referenciada. A escolha é de modelagem ([12](../12-entidades-e-objetos-de-valor.md)).

## Regras

1. **DEVE** escolher a refatoração pelo sintoma observado e pelo objetivo estrutural, e não pelo nome da técnica. Porque: refatoração sem sintoma é mudança sem retorno.
2. **DEVE** nomear a função extraída pelo que ela faz (intenção), não por como faz. Porque: o nome é o ganho principal da extração.
3. **DEVE** conferir, antes de mover função ou campo, o que depende dele (outras funções, versões em subtipos). Porque: mover sem esse levantamento quebra polimorfismo e acesso.
4. **DEVE** mover em etapas: a unidade antiga delega à nova até todos os chamadores migrarem. Porque: mantém o sistema funcionando e a mudança reversível ([06](./06-mudancas-de-grande-porte-no-codigo.md)).
5. **DEVERIA** extrair sempre que for preciso comentar o que um bloco faz. Porque: o comentário vira nome e deixa de poder ficar desatualizado.
6. **DEVERIA** devolver visão somente leitura (ou cópia) ao expor coleções. Porque: evita alteração por fora das regras do dono.
7. **DEVERIA** aplicar a inversa quando a estrutura criada não paga o custo (função de uma linha tão clara quanto seu corpo; classe sem papel; intermediário que só repassa). Porque: refatoração é meio para a legibilidade, não fim.
8. **EVITAR** extrair para "reduzir linhas" sem nome que explique a intenção. Porque: a indireção sem significado piora a leitura.
9. **EVITAR** reordenar instruções (deslizar) sem checar efeitos colaterais e dependências de dados. Porque: é a refatoração mais fácil de alterar comportamento sem perceber.
10. **EVITAR** extrair classe antes de haver duas responsabilidades visíveis nos dados e nos métodos. Porque: divisão especulativa cria coordenação entre classes sem ganho de coesão.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Bloco exige comentário para ser entendido | Extrair Função com nome de intenção | Deixe como está |
| Variável temporária impede extrair o trecho | Substituir Temporária por Consulta, depois extrair | Passe como parâmetro |
| Função tão clara quanto o nome, ou delegação em excesso | Internalizar Função | Mantenha |
| Bloco faz duas fases em sequência com dados intermediários | Separar Fase | Extrair apenas |
| Função usa mais dados de outra unidade que da sua | Mover Função | Mantenha onde está |
| Classe com dois conjuntos disjuntos de dados e métodos | Extrair Classe | Mantenha |
| Classe sem papel claro, só repassa | Internalizar Classe ou Remover Intermediário | Mantenha |
| Cadeia `a.b.c` espalhada pelos clientes | Ocultar Delegado | Mantenha |
| Coleção exposta e alterada por fora | Encapsular Coleção | Mantenha |
| Primitivo com regras repetidas em vários pontos | Substituir Primitivo por Objeto | Mantenha primitivo |
| Variável reatribuída com papéis distintos | Dividir Variável | Mantenha |
| Valor derivado guardado em campo mutável | Substituir Variável Derivada por Consulta | Mantenha se a fonte é imutável |

> Nota (posição minoritária): parte dos autores prefere funções bem maiores que as do estilo "extraia até não poder mais", argumentando que a indireção custa leitura. A posição dominante é extrair pela intenção e deixar o nome fazer o trabalho; o limite é a função cujo nome não diz mais que seu corpo.

## Checklist

**Ao planejar**

- [ ] O sintoma e a refatoração escolhida estão ligados (smell → técnica).
- [ ] Está claro quem chama a função ou lê o campo a mover, incluindo subtipos.
- [ ] A sequência de passos está definida, com teste a cada um.
- [ ] Há plano para migrar chamadores e remover a estrutura antiga.

**Ao revisar**

- [ ] A função extraída tem nome de intenção e um só nível de abstração.
- [ ] Nenhuma coleção interna é devolvida mutável.
- [ ] O primitivo substituído não ganhou setter nem mutação.
- [ ] A ordem de instruções deslizadas não muda resultado nem efeito colateral.
- [ ] As funções criadas ou movidas estão onde mora a maior parte dos dados que usam.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Funções de uma linha chamadas de um só lugar, com nome tão genérico quanto o corpo | Internalizar Função |
| Funções extraídas com nomes como `parte2` ou `processa` | Renomear pela intenção ou internalizar |
| Classe criada para "separar responsabilidades" que só tem delegação | Internalizar Classe |
| Cadeia de delegação de vários elos entre cliente e dado | Ocultar Delegado, ou Remover Intermediário se o meio só repassa |
| Objeto de valor com setter | Remover o setter; cada mudança cria novo valor |
| Reordenar instruções "para ficar mais bonito" sem teste | Reverter; só deslizar com dependências verificadas |
| Campo derivado e fonte atualizados em pontos diferentes | Substituir Variável Derivada por Consulta |

## Exemplo agnóstico

Rotina que imprime fatura e calcula total, com variável temporária e bloco comentado.

```
antes
  funcao imprimirFatura(fatura):
    total = 0
    para cada item em fatura.itens:
      total = total + item.quantidade * item.precoUnitario
    // imprime cabeçalho
    escrever("Cliente: " + fatura.cliente)
    escrever("Total: " + total)

passo 1  Extrair Função (o laço inteiro, com o acumulador)
  funcao total(fatura): soma de quantidade*precoUnitario sobre fatura.itens
  imprimirFatura passa a fazer: total = total(fatura)              -> teste verde
  // se o laço fizesse outra tarefa, Separar Laço viria antes

passo 2  Internalizar Variável
  imprimirFatura usa total(fatura) direto e perde a variável       -> teste verde

passo 3  Extrair Função (o trecho comentado)
  funcao imprimirCabecalho(fatura): escreve cliente
  imprimirFatura chama imprimirCabecalho(fatura)                  -> teste verde

passo 4  Mover Função
  total(fatura) usa só dados de fatura  ->  vira método de Fatura
  imprimirFatura chama fatura.total()                              -> teste verde

depois
  funcao imprimirFatura(fatura):
    imprimirCabecalho(fatura)
    escrever("Total: " + fatura.total())
```

## Referências

**Livros**

- Martin Fowler, *Refactoring: Improving the Design of Existing Code*, 2ª ed. (2018), catálogo de refatorações — https://martinfowler.com/books/refactoring.html e https://martinfowler.com/articles/refactoring-2nd-changes.html — embasa: nomes, escopo do catálogo, motivação e mecânica por entrada, refatorações renomeadas e acrescentadas na 2ª edição. Texto das entradas não aberto: as mecânicas de Extrair Função, Mover Função, Encapsular Coleção e Substituir Primitivo por Objeto foram confirmadas pelo site abaixo; as de Internalizar Função, Extrair Classe, Separar Fase, Dividir Variável e as demais citadas por conhecimento consolidado desse capítulo.
- Joshua Kerievsky, *Refactoring to Patterns*, cap. 2 "Refactoring" (capítulo de amostra) — https://ptgmedia.pearsoncmg.com/images/0321213351/samplechapter/kerievsky_ch02.pdf — embasa: Extrair Método, Mover Método, Extrair Classe como refatorações de nível baixo que se compõem.

**Artigos/papers**

- Tom Mens, Tom Tourwé, "A Survey of Software Refactoring", IEEE Transactions on Software Engineering, 30(2), 2004 — https://www.eecs.yorku.ca/course_archive/2007-08/F/6431/Mens.pdf — embasa: refatorações primitivas (mover método, extrair método, subir método) como blocos de composição.

**Blogs**

- Martin Fowler, "Second Edition of Refactoring" — https://www.martinfowler.com/articles/refactoring-2nd-ed.html — embasa: mecânica não é o único caminho, mas funciona na maioria dos casos; refatorações menos centradas em classes.

**Sites/guias de referência**

- refactoring.com, catálogo — https://refactoring.com/catalog/ — embasa: lista de refatorações por nome (66 na página aberta), nomes em inglês de cada entrada citada.
- refactoring.guru, Extract Method — https://refactoring.guru/extract-method — embasa: problema, solução, passos e inversa (Inline Method).
- refactoring.guru, Move Method — https://refactoring.guru/move-method — embasa: mecânica e motivação de Mover Função.
- refactoring.guru, Encapsulate Collection — https://refactoring.guru/encapsulate-collection — embasa: mecânica de Encapsular Coleção.
- refactoring.guru, Replace Data Value with Object — https://refactoring.guru/replace-data-value-with-object — embasa: mecânica de Substituir Primitivo por Objeto (sem setter, objeto novo a cada valor).
