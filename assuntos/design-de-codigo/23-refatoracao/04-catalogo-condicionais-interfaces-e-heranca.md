---
assunto: design-de-codigo
topico: 23-refatoracao/04-catalogo-condicionais-interfaces-e-heranca
resumo: Catálogo de refatorações para simplificar lógica condicional, reorganizar interfaces de funções e lidar com herança, com sinal de uso, motivação, mecânica em passos pequenos e a migração segura de assinaturas com chamadores.
quando_ler: ao achatar condicionais aninhadas, ao trocar condicional por polimorfismo, ao renomear ou mudar assinatura de função usada por muitos chamadores, ao separar consulta de comando, ao subir, descer ou desfazer herança
relacionados: [design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/21-design-de-interfaces-de-modulos-e-bibliotecas, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao/03-catalogo-compor-mover-e-organizar-dados, design-de-codigo/23-refatoracao/06-mudancas-de-grande-porte-no-codigo]
---
# Catálogo: condicionais, interfaces e herança

Continuação de [03](./03-catalogo-compor-mover-e-organizar-dados.md). Mesmas convenções: nome em português, nome original entre parênteses, mecânica em passos pequenos com teste a cada um ([01](./01-definicao-e-passos-seguros.md)).

## Conceitos

### Grupo 4: simplificar lógica condicional

Sinal geral: condicional aninhada em vários níveis, mesma condicional repetida em muitos pontos, expressão booleana que exige decifrar, variável de controle de laço, verificação de nulo espalhada.

**Decompor Condicional (Decompose Conditional)**

- Motivação: a condição e cada ramo escondem a intenção; dar função própria e nome à condição e a cada ramo torna o `se` legível como prosa.
- Mecânica: aplique Extrair Função à condição, ao ramo verdadeiro e ao ramo falso.

**Consolidar Expressão Condicional (Consolidate Conditional Expression)**

- Motivação: várias verificações seguidas levam ao mesmo resultado; reuni-las numa só expressão com nome mostra que é uma só pergunta.
- Mecânica: confirme que nenhuma das condições tem efeito colateral; una-as com `e` ou `ou`; extraia a expressão para função com nome de intenção.

**Substituir Condicional Aninhada por Cláusulas de Guarda (Replace Nested Conditional with Guard Clauses)**

- Motivação: o aninhamento empurra o fluxo normal para a direita e esconde o caso comum entre casos raros; as cláusulas de guarda tratam os casos especiais no começo e saem cedo, deixando o caminho principal plano.
- Mecânica: remova efeitos colaterais da condição se houver (Separar Consulta de Modificador ajuda); reúna as verificações que lançam erro ou devolvem valor imediatamente no início da função; depois dos testes, una guardas que levam ao mesmo resultado (Consolidar Expressão Condicional).

**Substituir Condicional por Polimorfismo (Replace Conditional with Polymorphism)**

- Motivação: a mesma decisão por tipo, estado ou valor de campo se repete em várias funções; ao acrescentar um caso, é preciso achar todas as ocorrências. Com uma variante por caso, o novo caso é uma classe nova e as chamadas ficam sem condicional. Vale quando a variação cresce e se repete; para uma condicional simples e estável, o `se` basta ([04](../04-abstracao-duplicacao-e-simplicidade.md), [06](../06-principios-solid/INDICE.md)).
- Mecânica: (1) tenha a hierarquia (ou o conjunto de variantes); se não tem, crie-a (Substituir Código de Tipo por Subclasses, ou composição); (2) se a condicional está numa função que faz outras coisas, isole-a com Extrair Função; (3) em cada variante, sobrescreva a função e mova o ramo correspondente; (4) remova o ramo da condicional original; (5) repita até a condicional esvaziar; (6) apague-a e declare a função abstrata na base.

**Introduzir Caso Especial (Introduce Special Case)**

- Motivação: verificações repetidas do mesmo valor especial (nulo, "cliente desconhecido") espalhadas pelos clientes; um objeto de caso especial com o comportamento padrão elimina as verificações (variante conhecida como objeto nulo).
- Mecânica: crie a classe do caso especial com a mesma interface; devolva-a onde antes havia o valor especial; substitua as verificações por chamadas polimórficas; remova o teste do valor especial.

**Introduzir Asserção (Introduce Assertion)**

- Motivação: pressuposto implícito sobre estado ou entrada vira declaração que falha cedo e documenta o contrato. Use para erros de programação, não para dados de entrada do usuário ([07](../07-contratos-invariantes-e-modelagem-com-tipos.md)).

**Substituir Sinalizador de Controle por Saída Antecipada (Replace Control Flag with Break)**

- Motivação: variável booleana que controla a saída de um laço atrapalha a leitura; saída direta (interromper, devolver) expressa a intenção.

### Grupo 5: reorganizar interfaces (chamadas e assinaturas)

Sinal geral: nome que não diz o que a função faz, lista longa de parâmetros, parâmetros que sempre andam juntos, função que devolve valor e altera estado, parâmetro booleano que escolhe o comportamento, construtor que precisa de nome.

**Mudar Declaração de Função (Change Function Declaration)** — inclui renomear, acrescentar, remover e reordenar parâmetros.

- Motivação: o nome é a documentação mais lida; renomear é a refatoração mais frequente, e um nome difícil de achar costuma revelar um problema de design.
- Mecânica simples (poucos chamadores, todos sob controle): altere a declaração e todos os chamadores, testando. Mecânica com migração (muitos chamadores ou interface publicada): (1) crie a função nova com o nome ou assinatura desejados e faça a antiga chamá-la; (2) migre os chamadores um a um, testando; (3) quando nenhum usar a antiga, remova-a, ou, se faz parte de interface pública, mantenha-a marcada como obsoleta pelo período combinado ([06](./06-mudancas-de-grande-porte-no-codigo.md)).

**Separar Consulta de Modificador (Separate Query from Modifier)**

- Motivação: função que devolve valor e muda estado visível não pode ser chamada para ler sem consequência; consultas sem efeito podem ser repetidas, reordenadas e testadas à vontade. O cache interno em campo privado costuma ser inofensivo.
- Mecânica: crie função de consulta que devolve o que a original devolvia; faça a original devolver apenas o resultado da consulta; troque cada chamada da original por: chamada do modificador, depois chamada da consulta (isso evita pular ou repetir o efeito quando a chamada está em condição ou laço); deixe a original só com a modificação. Exceção: quando o par é inseparável (ler e consumir atomicamente numa fila), mantenha junto e documente.

**Parametrizar Função (Parameterize Function)** / **Remover Argumento Sinalizador (Remove Flag Argument)**

- Parametrizar: funções quase iguais, diferentes por um valor, viram uma só com o valor como parâmetro.
- Remover Sinalizador: parâmetro booleano ou de modo que escolhe o ramo esconde duas operações; separe em duas funções com nomes claros.

**Introduzir Objeto de Parâmetro (Introduce Parameter Object)**

- Motivação: o mesmo grupo de parâmetros acompanha várias funções; juntá-los remove duplicação e dá um lugar para a lógica que os une.
- Mecânica: crie uma classe imutável para o grupo; acrescente à função um parâmetro com o objeto novo, e atualize os chamadores para passá-lo; remova os parâmetros antigos um a um, testando; verifique se parte da lógica pertence à classe nova e mova-a.

**Preservar Objeto Inteiro (Preserve Whole Object)** / **Substituir Parâmetro por Consulta (Replace Parameter with Query)** / **Substituir Consulta por Parâmetro (Replace Query with Parameter)**

- Passar o objeto em vez de vários campos extraídos dele; deixar a função obter por si um dado que consegue derivar; ou, ao contrário, passar o dado quando a função depende de algo global ou mutável que se quer tornar explícito (função mais pura; [08](../08-paradigma-funcional-e-imutabilidade/INDICE.md)).

**Remover Método de Escrita (Remove Setting Method)** / **Substituir Construtor por Função de Fábrica (Replace Constructor with Factory Function)** / **Substituir Função por Comando e o inverso (Replace Function with Command / Replace Command with Function)**

- Campo que só deve ser definido na criação perde o setter; construtor com limitações (nome fixo, tipo fixo) dá lugar a fábrica; função complexa com muitos locais vira objeto de comando para decompor, e o comando que não paga o custo volta a ser função.

### Grupo 6: lidar com herança

Sinal geral: subclasses com métodos idênticos, subclasse que herda o que não usa ou não deveria expor, hierarquia com um campo de tipo que dispara condicionais, subclasse que quase não difere da base, herança usada só para reaproveitar código.

**Subir Função/Campo/Corpo do Construtor (Pull Up Method / Field / Constructor Body)**

- Motivação: subclasses evoluíram separadamente e acumularam código igual; unificar na superclasse elimina duplicação.
- Mecânica (função): (1) compare as funções; se a estrutura difere, reformate até ficarem iguais; (2) padronize os parâmetros; (3) copie para a superclasse; se depende de campos ou funções só das subclasses, suba-os também, ou declare-os abstratos na base; (4) apague as cópias das subclasses, uma por vez, testando; (5) revise chamadas que usam o tipo da subclasse onde a base serviria.

**Descer Função/Campo (Push Down Method / Field)**

- Motivação: comportamento só usado por uma variante pertence a ela; a base fica menor e honesta.

**Substituir Código de Tipo por Subclasses (Replace Type Code with Subclasses)**

- Motivação: campo com valores codificados dirige condicionais; código errado produz comportamento silencioso. Subclasses concentram o comportamento por tipo e preparam Substituir Condicional por Polimorfismo. Evite se a classe já está numa hierarquia ou se o tipo muda durante a vida do objeto; use composição (estado ou estratégia).
- Mecânica: (1) encapsule o campo de tipo; (2) torne o construtor privado e crie uma fábrica que escolhe a subclasse pelo código; (3) crie uma subclasse por valor, sobrescrevendo a leitura do tipo; (4) remova o campo da base e torne a leitura abstrata; (5) desça campos e funções específicos; (6) substitua condicionais restantes por chamadas polimórficas.

**Remover Subclasse (Remove Subclass)** / **Recolher Hierarquia (Collapse Hierarchy)** / **Extrair Superclasse (Extract Superclass)**

- Subclasse que quase não difere (só devolve constante) vira campo; base e subclasse que ficaram iguais são fundidas; classes com comportamento comum ganham superclasse.

**Substituir Subclasse por Delegado (Replace Subclass with Delegate)** / **Substituir Superclasse por Delegado (Replace Superclass with Delegate)**

- Motivação: a herança só serve em um eixo de variação por vez e acopla a subclasse à superclasse; quando a classe herda para reaproveitar código, herda métodos que não deveria expor, ou não é uma versão especializada do pai, troque por composição.
- Mecânica (superclasse por delegado): (1) acrescente à classe um campo para o objeto que era o pai, inicialmente referindo a si mesma; (2) faça as funções chamarem por esse campo; (3) acrescente funções repassadoras para os métodos herdados que o código externo usa; (4) remova a declaração de herança; (5) altere a inicialização do campo para criar um objeto novo do antigo pai. Custo: muitas funções repassadoras pequenas. Benefício: o delegado pode ser trocado (estratégia) e a interface deixa de expor o que não devia.

## Regras

1. **DEVE** achatar condicionais com cláusulas de guarda antes de qualquer outra reestruturação da função. Porque: o caminho principal visível torna as demais refatorações mais fáceis.
2. **DEVE** migrar assinatura ou nome em duas etapas (nova coexiste com antiga, chamadores migram, antiga sai) quando há muitos chamadores ou interface publicada. Porque: mudar tudo de uma vez quebra quem não foi atualizado e impede reverter.
3. **DEVE** deixar a consulta sem efeito observável e o modificador sem valor de retorno relevante quando possível. Porque: consultas puras podem ser chamadas sem cuidado; modificadores são os pontos que exigem atenção.
4. **DEVERIA** substituir condicional por polimorfismo quando a mesma decisão por tipo aparece em mais de uma função ou o número de casos cresce. Porque: o novo caso vira uma unidade nova em vez de edições espalhadas.
5. **DEVERIA** preferir composição à herança ao herdar apenas para reaproveitar código ou quando a classe não é um caso especial do pai. Porque: a herança acopla à implementação do pai e prende em um único eixo de variação.
6. **DEVERIA** introduzir objeto de parâmetro quando o mesmo grupo de dados viaja junto em várias funções. Porque: concentra regras e encurta assinaturas.
7. **EVITAR** polimorfismo para condicional simples e estável. Porque: uma hierarquia para duas variantes imutáveis custa mais que o `se`.
8. **EVITAR** subir para a superclasse código que só parece igual por acaso. Porque: a base passa a impor acoplamento entre variantes que mudam por razões diferentes.
9. **EVITAR** parâmetros booleanos que escolhem o comportamento. Porque: o chamador lê `faz(x, verdadeiro)` sem saber o que muda.
10. **EVITAR** renomear só em parte: nomes antigo e novo coexistindo indefinidamente. Porque: ninguém sabe qual vale; a etapa final de remoção é parte da refatoração ([06](./06-mudancas-de-grande-porte-no-codigo.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Condicional aninhada com caso comum no meio | Cláusulas de guarda | Mantenha |
| Várias condições levam ao mesmo resultado | Consolidar Expressão Condicional | Mantenha |
| Mesma decisão por tipo repetida em várias funções | Substituir Condicional por Polimorfismo (criar variantes antes se preciso) | Mantenha a condicional |
| Verificação do mesmo valor especial em muitos clientes | Introduzir Caso Especial | Mantenha |
| Nome não diz o que a função faz | Mudar Declaração de Função (renomear) | Mantenha |
| Poucos chamadores, todos sob controle | Mecânica simples: alterar tudo de uma vez | Mecânica com migração (nova convive com antiga) |
| Função devolve valor e altera estado visível | Separar Consulta de Modificador | Mantenha se o par é atômico por necessidade |
| Parâmetro booleano escolhe comportamento | Remover Argumento Sinalizador | Mantenha |
| Grupo de parâmetros repetido em várias funções | Introduzir Objeto de Parâmetro | Mantenha |
| Subclasses com métodos idênticos | Subir Função | Mantenha |
| Subclasse herda o que não usa, ou é só reuso | Substituir Superclasse por Delegado | Mantenha |
| Campo de tipo codificado dirige condicionais | Substituir Código de Tipo por Subclasses (se o tipo é fixo) ou composição (se muda) | Mantenha |

> Nota (posição minoritária): a 2ª edição da obra de referência retirou do catálogo principal algumas refatorações de herança da 1ª (como formar método-modelo) e trocou a ênfase em classes por refatorações que valem também para funções livres; defensores da orientação a objetos clássica mantêm a herança como ferramenta legítima de variação. A posição dominante: herança para especialização verdadeira (é-um com o mesmo contrato, [06](../06-principios-solid/INDICE.md)); composição para reaproveitar código.

## Checklist

**Ao planejar**

- [ ] O sintoma está mapeado para a refatoração (condicional repetida, nome ruim, herança por reuso).
- [ ] Os chamadores da função a alterar foram levantados; há plano de migração se forem muitos ou externos.
- [ ] A hierarquia ou o conjunto de variantes necessário para o polimorfismo já existe ou será criado em passo próprio.
- [ ] Há testes cobrindo cada ramo da condicional que será movida.

**Ao revisar**

- [ ] Cada passo de migração deixou o sistema verde; a assinatura antiga não ficou para trás sem prazo.
- [ ] A consulta não altera estado visível; o modificador não é chamado dentro de condições.
- [ ] As cláusulas de guarda estão no início e tratam só casos especiais.
- [ ] Nenhuma subclasse herda método que não faz sentido para ela.
- [ ] A refatoração não mudou resultado, erro ou efeito para o chamador.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Interface mudada em um só golpe, quebrando consumidores externos | Introduzir a nova e manter a antiga obsoleta até migrar ([06](./06-mudancas-de-grande-porte-no-codigo.md)) |
| Hierarquia criada para duas variantes que nunca crescem | Recolher Hierarquia ou voltar à condicional |
| Função `obter...` que também grava, envia ou consome | Separar Consulta de Modificador |
| Condicional por tipo copiada em oito funções | Polimorfismo (variantes) ou tipo soma com casamento exaustivo ([08](../08-paradigma-funcional-e-imutabilidade/04-tipos-algebricos-ausencia-de-valor-e-encadeamento.md)) |
| Subclasse que só existe para reaproveitar três métodos do pai | Substituir Superclasse por Delegado |
| Guardas misturadas ao meio da função, depois de trabalho já feito | Mover para o início; separar consulta de modificador antes |
| Parâmetro `modo` com cinco valores | Remover Argumento Sinalizador: uma função por modo |

## Exemplo agnóstico

Cálculo de preço com condicionais aninhadas e uma decisão por tipo que se repete.

```
antes
  funcao preco(pedido):
    se pedido.valido:
      se pedido.cliente.ativo:
        se pedido.tipo == "VIP":   resultado = pedido.base * 0.8
        senão se pedido.tipo == "ATACADO": resultado = pedido.base * 0.9
        senão:                     resultado = pedido.base
      senão: resultado = erro("cliente inativo")
    senão: resultado = erro("pedido inválido")
    devolver resultado

passo 1  cláusulas de guarda (testes verdes)
    se não pedido.valido:        devolver erro("pedido inválido")
    se não pedido.cliente.ativo: devolver erro("cliente inativo")
    se pedido.tipo == "VIP":     devolver pedido.base * 0.8
    se pedido.tipo == "ATACADO": devolver pedido.base * 0.9
    devolver pedido.base

passo 2  a decisão por tipo aparece também em prazoDeEntrega e em limiteDeCredito
         -> Substituir Código de Tipo por Subclasses: PedidoVip, PedidoAtacado, PedidoComum
         -> mover cada ramo de preco() para o preco() da variante, testando a cada ramo
         -> a condicional por tipo desaparece de preco(); repetir para as outras duas funções

depois
    funcao preco(pedido):
      se não pedido.valido:        devolver erro("pedido inválido")
      se não pedido.cliente.ativo: devolver erro("cliente inativo")
      devolver pedido.precoBase()         -- cada variante implementa seu desconto
```

## Referências

**Livros**

- Martin Fowler, *Refactoring: Improving the Design of Existing Code*, 2ª ed. (2018), catálogo — https://martinfowler.com/articles/refactoring-2nd-changes.html — embasa: nomes e mudanças do catálogo (Mudar Declaração de Função unifica renomear e acrescentar/remover parâmetro; Substituir Superclasse/Subclasse por Delegado; refatorações retiradas e acrescentadas). O texto das entradas não foi aberto: motivação e mecânica das entradas de condicionais, interfaces e herança não confirmadas pelas fontes abaixo vêm de conhecimento consolidado desse capítulo.
- Joshua Kerievsky, *Refactoring to Patterns*, cap. 2 "Refactoring" (capítulo de amostra) — https://ptgmedia.pearsoncmg.com/images/0321213351/samplechapter/kerievsky_ch02.pdf — embasa: refatoração composta e refatoração por substituição guiada por teste (Substituir Algoritmo).
- *Refactoring*, 2ª ed., capítulo de amostra publicado pela editora (título da página: quando começar e parar de refatorar) — https://www.informit.com/articles/article.aspx?p=2952392 — embasa: renomear como a refatoração mais comum e nome difícil como sinal de problema de design (página aberta contém só o início do capítulo).

**Artigos/papers**

- Joshua Kerievsky, "Stop Over-Engineering!", Software Development, abr. 2002 — https://www.industriallogic.com/papers/StopOverEngineering.pdf — embasa: padrões (Estratégia, Estado, Objeto Nulo) como destino de refatoração e o risco de aplicá-los sem necessidade (condicional simples basta).

**Blogs**

- Martin Fowler, "Parallel Change" — https://martinfowler.com/bliki/ParallelChange.html — embasa: mudar assinatura com versões coexistindo (expandir, migrar, contrair).
- Interview InfoQ com Martin Fowler sobre a 2ª edição — https://www.infoq.com/articles/book-review-refactoring-second-edition — embasa: Mudar Declaração de Função junta renomear e mudar parâmetros e exige abordagem em etapas com muitos chamadores.

**Sites/guias de referência**

- refactoring.guru, Replace Conditional with Polymorphism — https://refactoring.guru/replace-conditional-with-polymorphism — embasa: mecânica e motivação.
- refactoring.guru, Replace Nested Conditional with Guard Clauses — https://refactoring.guru/replace-nested-conditional-with-guard-clauses — embasa: mecânica (separar consulta de modificador antes; guardas no topo; consolidar depois).
- refactoring.guru, Introduce Parameter Object — https://refactoring.guru/introduce-parameter-object — embasa: mecânica (classe imutável, parâmetros removidos um a um).
- refactoring.guru, Separate Query from Modifier — https://refactoring.guru/separate-query-from-modifier — embasa: mecânica e exceção do cache privado.
- refactoring.guru, Rename Method — https://refactoring.guru/rename-method — embasa: mecânica com delegação e obsolescência.
- refactoring.guru, Replace Type Code with Subclasses — https://refactoring.guru/replace-type-code-with-subclasses — embasa: mecânica e quando evitar.
- refactoring.guru, Pull Up Method — https://refactoring.guru/pull-up-method — embasa: mecânica de subir função.
- refactoring.guru, Replace Inheritance with Delegation — https://refactoring.guru/replace-inheritance-with-delegation — embasa: mecânica e custos.
- refactoring.com, catálogo — https://refactoring.com/catalog/ — embasa: nomes originais das refatorações citadas.
