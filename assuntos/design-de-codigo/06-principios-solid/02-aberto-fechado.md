---
assunto: "design-de-codigo"
topico: "06-principios-solid/02-aberto-fechado"
resumo: "Princípio aberto-fechado (estender sem modificar o que já funciona): origem, mecanismo por abstração, fechamento estratégico e critério de custo para decidir onde criar pontos de extensão e onde isso vira especulação."
quando_ler: "ao ver a mesma decisão por tipo repetida em vários pontos do código, ao decidir se vale criar um ponto de extensão, ao projetar biblioteca ou sistema de plug-ins ou ao questionar uma abstração \"para o futuro\""
relacionados: [design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid/03-substituicao-de-liskov, design-de-codigo/06-principios-solid/05-inversao-de-dependencia, design-de-codigo/06-principios-solid/06-relacao-criticas-e-excessos, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/23-refatoracao, design-de-codigo/26-calibragem-do-design-ao-contexto, arquitetura-e-estilos]
---
# Princípio aberto-fechado (OCP)

## Conceitos

**Origem e duas leituras.**

- *Meyer (1988).* Um módulo deve ser aberto e fechado. **Fechado**: outros módulos já podem usá-lo, porque tem interface estável e bem definida e seus clientes não são afetados por serviços novos de que não precisam. **Aberto**: ainda é possível estendê-lo, pois não há garantia de que todo serviço útil esteja presente desde o início. A solução de Meyer usava herança de implementação: classe pronta muda só para corrigir erro; o novo comportamento entra em uma subclasse.
- *Leitura polimórfica (Martin, 1996 em diante).* "Entidades de software (classes, módulos, funções) devem ser abertas para extensão e fechadas para modificação." O código-fonte do módulo fica intocado; o comportamento se estende acrescentando código novo. A abstração é a chave: o módulo depende de uma abstração fixa, e o conjunto ilimitado de comportamentos possíveis é representado por todas as implementações dela. A interface é o que fica fechado; as implementações ficam abertas. É a leitura dominante.
- *Leitura por variação protegida.* "Fechado em relação a X" significa que os clientes não são afetados se X mudar (Larman, a partir de Cockburn). Descreve uma relação entre trechos de código, não uma propriedade isolada de um módulo, e é a formulação mais clara.

**Problema que resolve.** Quando uma mudança de requisito provoca cascata de alterações em módulos dependentes, o sistema fica rígido e frágil. O caso típico de violação é a decisão por código de tipo repetida: uma função percorre uma lista e escolhe o tratamento por um campo de tipo; cada tipo novo obriga a editar essa função e todas as outras que repetem a decisão (a cirurgia em vários pontos). A correção é uma abstração com a operação (por exemplo `desenhar()`), implementada por cada tipo; a função passa a só chamar a operação.

**Fechamento estratégico.** Nenhum módulo é 100% fechado: sempre haverá uma mudança contra a qual ele não está fechado (por exemplo, a regra "desenhe todos os círculos antes dos quadrados" quebra a função fechada para novos tipos). Como o fechamento não pode ser completo, deve ser **estratégico**: o projetista escolhe contra quais mudanças fechar, com base na probabilidade estimada a partir de conhecimento do domínio e de experiência, e fecha o design para as mais prováveis. Fechar contra uma nova classe de mudança exige uma nova abstração (por exemplo, uma abstração de ordenação), ou uma tabela de dados que concentra a variação em um único lugar editável.

**Mecanismos de extensão.** Polimorfismo por interface; funções passadas como argumento (funções de ordem superior, callbacks); tabelas ou configuração de dados; eventos e registro de tratadores; módulos de extensão carregados por fora (sistema de plug-ins, com dependências invertidas nas fronteiras para que o plug-in dependa do sistema e nunca o contrário). Herança de implementação é o mecanismo menos recomendado: acopla o extensor aos detalhes internos da base.

**O que "fechado" não significa.** Não significa proibir qualquer edição: corrigir defeito e mudar um comportamento errado continuam permitidos. Significa que o comportamento previsto como variável deve poder crescer sem edição do código já testado.

## Regras

1. **DEVE** tratar a decisão repetida por tipo (cadeia de condicionais sobre código de tipo ou sobre classe concreta, em mais de um ponto) como o sinal para criar a abstração. Porque: cada novo caso obriga a achar e editar todos os pontos, e o esquecimento de um gera defeito.
2. **DEVE** fechar de forma estratégica: escolher as mudanças prováveis (variantes que o negócio já tem ou já pediu, fronteiras entre equipes ou implantações, detalhes voláteis como meio de entrega, formato ou fornecedor externo) e fechar contra elas. Porque: o fechamento completo é impossível e o parcial sem critério vira especulação.
3. **EVITAR** criar ponto de extensão para uma variação que ninguém tem nem pediu. Porque: prever demais custa abstração que nunca é usada e acaba errada; prever de menos custa mudar código existente ou acrescentar interface "estendida" por cima. Cobrar o custo da mudança só quando a variação real aparece é aceitável quando refatorar o ponto for barato.
4. **DEVERIA** tornar a criação do ponto de extensão barata em vez de antecipá-la: código coberto por testes e com dependências claras permite introduzir a abstração quando a segunda variante aparecer ([23-refatoracao](../23-refatoracao/INDICE.md)). Porque: transforma o risco de prever mal em custo pequeno e conhecido.
5. **DEVE** concentrar a decisão por tipo num ponto único de criação (fábrica ou raiz de composição) quando for inevitável escolher a variante, e manter o restante do código falando só com a abstração. Porque: a escolha da variante tem de acontecer em algum lugar; um lugar só é um ponto de edição, enquanto o espalhamento é uma violação.
6. **DEVE** exigir de quem estende a abstração o cumprimento do contrato dela. Porque: a extensão só é segura se as novas implementações forem substituíveis ([03-substituicao-de-liskov](./03-substituicao-de-liskov.md)); do contrário o código "fechado" volta a precisar de verificações por tipo.
7. **DEVERIA** priorizar o princípio em fronteiras entre módulos de autores ou de ciclos de entrega diferentes (bibliotecas, plug-ins, núcleo e extensões) e dentro do núcleo de regras de negócio isolado de interface, protocolo e banco. Porque: é onde modificar o código existente é caro ou impossível para o consumidor.
8. **DEVERIA** preferir composição e funções passadas como argumento a herança de implementação como mecanismo de extensão. Porque: herança de implementação acopla o extensor ao interior da base e só funciona se a base foi projetada para isso ([05-fundamentos-de-orientacao-a-objetos](../05-fundamentos-de-orientacao-a-objetos.md)).
9. **EVITAR** ler "fechado para modificação" como proibição de corrigir erros ou refatorar. Porque: leva a camadas de remendo sobre código errado.
10. **DEVE** reconhecer a convenção de encapsulamento como caso do mesmo princípio: dados privados mantêm o resto do código fechado contra mudança de representação. Porque: dado público ou global deixa todo dependente exposto a qualquer escritor.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A mesma cadeia de condicionais por tipo existe em dois ou mais pontos e já surgiu um tipo novo | Introduzir abstração com a operação; cada tipo implementa | Se existe só um ponto e os tipos são fixos e poucos, manter o condicional simples |
| Há uma única variante hoje e nenhuma pedida | Não criar ponto de extensão; manter o código concreto e testado | Criar a abstração quando a segunda variante entrar |
| Variante pertence a outra equipe, outro ciclo de entrega ou ao consumidor de uma biblioteca | Ponto de extensão explícito e estável (interface, callback ou evento), documentado | Editar o código diretamente |
| A variação é só um valor ou uma regra de ordenação ou prioridade | Tabela de dados ou parâmetro | Interface com implementações apenas se o comportamento difere |
| Variação é um passo de um algoritmo | Função passada como argumento ou método de passo | Estratégia com interface se houver várias operações juntas |
| Detalhe volátil na fronteira (fornecedor, formato, canal) | Fechar o núcleo contra ele com abstração pertencente ao núcleo ([05-inversao-de-dependencia](./05-inversao-de-dependencia.md)) | Depender diretamente se o detalhe é estável |
| Precisa extensão e o autor da base não projetou para herança | Composição | Herança só se a base documentar os pontos de extensão |

> Nota (posição minoritária): crítica de que o princípio era conselho razoável quando alterar código era caro e arriscado, mas hoje o código é maleável e "fechar" produz acúmulo de resíduos (North); outra crítica (Skeet) acha o nome e a redação enganosos e prefere "variação protegida" (identificar pontos de variação prevista e criar uma interface estável em volta deles). Em ambas, a parte que se mantém é a mesma deste tópico: abstrair onde a variação é real e provável, e ao menor custo. A réplica dominante considera o princípio uma diretriz a ser ponderada contra custos, não uma regra de proibição.

## Checklist

**Ao planejar**

- [ ] Quais variações o negócio já tem ou já pediu? Só para essas há ponto de extensão?
- [ ] Quais mudanças são prováveis e caras (fronteiras entre equipes, fornecedores, formatos)? O núcleo está fechado contra elas?
- [ ] A escolha da variante concentra-se em um ponto de criação?
- [ ] Os extensores têm um contrato claro a cumprir?

**Ao revisar**

- [ ] A mesma decisão por tipo aparece em mais de um lugar?
- [ ] Adicionar um tipo novo exige editar funções antigas e testadas?
- [ ] Existe abstração com uma única implementação e sem motivo de fronteira?
- [ ] Alguma subclasse quebra a expectativa do código que usa a base e obriga verificação de tipo?
- [ ] Dados públicos ou globais permitem que qualquer escritor quebre os dependentes?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Condicional sobre código de tipo ou sobre classe concreta repetido em várias funções | Abstração com a operação; cada tipo implementa |
| Cada novo tipo exige editar N arquivos já existentes (cirurgia em vários pontos) | Mover a decisão para polimorfismo ou tabela; concentrar a criação |
| Interface "genérica" com um único implementador, criada "para o futuro" | Remover a abstração; recriá-la quando a segunda variante existir |
| Ponto de extensão que ninguém usa em dois anos, com parâmetros e ganchos opcionais | Remover; manter o código concreto |
| Interface "estendida" acrescentada por cima da original porque a prevista era pequena demais | Reabrir o contrato, avaliando a refatoração direta quando o consumidor é interno |
| Código "fechado" com remendos acumulados em vez de correção | Corrigir a causa; o princípio não proíbe editar |
| Subclasse que sobrescreve para desligar comportamento e o cliente passa a testar tipo | Reestruturar a hierarquia ([03-substituicao-de-liskov](./03-substituicao-de-liskov.md)) |
| Estado público ou global mudado por qualquer módulo | Encapsular; expor operações |

## Exemplo agnóstico

Violação: o desenhista conhece todos os tipos.

```
funcao desenharTodas(lista)
    para cada f em lista
        escolha f.tipo
            caso CIRCULO: desenharCirculo(f)
            caso QUADRADO: desenharQuadrado(f)
        // novo tipo => editar aqui e em toda função que repete este escolha
```

Aplicação: abstração fechada, implementações abertas.

```
interface Forma
    desenhar()

class Circulo implements Forma ...
class Quadrado implements Forma ...

funcao desenharTodas(lista de Forma)
    para cada f em lista
        f.desenhar()          // novo tipo => nova classe; esta função não muda
```

Fechamento estratégico: a ordem de desenho é uma segunda mudança provável; fecha-se contra ela com uma tabela de ordem editável em um só lugar.

```
ORDEM_DE_DESENHO = ["Circulo", "Quadrado"]    // único ponto a editar

funcao desenharTodas(lista de Forma)
    ordenada = ordenar(lista, por posicao de f.nome em ORDEM_DE_DESENHO)
    para cada f em ordenada
        f.desenhar()
```

Variante por função passada como argumento, sem hierarquia de tipos:

```
funcao processar(itens, regraDeDesconto)    // regraDeDesconto: Item -> Valor
    para cada i em itens
        total += i.preco - regraDeDesconto(i)
```

## Referências

**Livros**

- Bertrand Meyer, *Object-Oriented Software Construction*, 2ª ed., cap. 3 "Modularity" — (não aberto: citado por conhecimento consolidado; a definição foi confirmada pelas citações de Martin e Henney abaixo e a estrutura de capítulos pela página enciclopédica https://en.wikipedia.org/wiki/Object-Oriented_Software_Construction, aberta) — embasa: definição original de aberto e fechado, solução por herança.
- Robert C. Martin, *Agile Software Development: Principles, Patterns, and Practices*, cap. 9 — (não aberto: citado por conhecimento consolidado; a mesma exposição está no artigo de 1996 abaixo, aberto) — embasa: formulação polimórfica e fechamento estratégico.

**Artigos/papers**

- Robert C. Martin, "The Open-Closed Principle" (C++ Report, 1996) — https://courses.cs.duke.edu/compsci307d/current/readings/ocp.pdf — embasa: enunciado, abstração como chave, exemplo da decisão por código de tipo, fechamento estratégico, abordagem por tabela de dados, convenções de encapsulamento e de dados globais como casos do princípio.
- Kevlin Henney, "SOLID Deconstruction" (slides, ACCU 2012) — http://accu.org/conf-docs/PDFs_2012/Kevlin_SOLID_Deconstruction.pdf — embasa: citação da definição original de Meyer (fechado para os clientes, aberto para novos serviços).

**Blogs**

- Robert C. Martin, "The Open-Closed Principle" (The Clean Code Blog, 2014) — https://blog.cleancoder.com/uncle-bob/2014/05/12/TheOpenClosedPrinciple.html — embasa: reformulação "estender sem modificar", cirurgia em vários pontos, sistemas de plug-ins, dependências invertidas nas fronteiras.
- Jon Skeet, "The Open/Closed Principle, in review" — https://codeblog.jonskeet.uk/2013/03/15/the-open-closed-principle-in-review/ — embasa: crítica à redação, variação protegida, custo de prever demais e de prever de menos, extensão por parâmetros, callbacks e eventos.
- Dan North, "CUPID — the back story" — https://dannorth.net/blog/cupid-the-back-story/ — embasa: crítica de que o princípio vem de um tempo em que mudar código era caro.
- Entropy Wins, "Why every single argument of Dan North is wrong" — https://www.entropywins.wtf/blog/2017/02/17/why-every-single-argument-of-dan-north-is-wrong/ — embasa: réplica (diretriz ponderada, composição e funções de ordem superior satisfazem o princípio).

**Sites/guias de referência**

- Wikipédia, "Open–closed principle" — https://en.wikipedia.org/wiki/Open%E2%80%93closed_principle — embasa: leituras de Meyer e polimórfica, ligação de Larman com variação protegida e informação oculta.
