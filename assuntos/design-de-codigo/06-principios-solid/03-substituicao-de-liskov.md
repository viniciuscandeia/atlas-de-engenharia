---
assunto: "design-de-codigo"
topico: "06-principios-solid/03-substituicao-de-liskov"
resumo: "Substituição de Liskov como subtipagem comportamental: as regras que um subtipo deve obedecer (assinatura, pré e pós-condição, invariante, restrição de histórico), como violações aparecem em produção e como corrigi-las."
quando_ler: "ao criar subclasse ou nova implementação de interface existente, ao ver verificação de tipo ou erro de \"operação não suportada\" em código cliente, ao revisar hierarquias \"é-um\" ou ao desenhar contratos de substituição entre versões"
relacionados: [design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid/02-aberto-fechado, design-de-codigo/06-principios-solid/04-segregacao-de-interfaces, design-de-codigo/06-principios-solid/06-relacao-criticas-e-excessos, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/22-code-smells, testes-e-qualidade, apis-e-contratos]
---
# Princípio da substituição de Liskov (LSP)

## Conceitos

**Propriedade de substituição (Liskov, 1987/88).** Se para cada objeto o1 do tipo S existe um objeto o2 do tipo T tal que, para todo programa P escrito em termos de T, o comportamento de P não muda quando o2 é substituído por o1 (o1 é usado no lugar de o2), então S é um subtipo de T. A formulação de Martin: funções que usam referências a uma base devem poder usar objetos derivados sem saber disso.

**Subtipagem comportamental (Liskov e Wing, 1994).** Subtipo é uma questão semântica sobre comportamento: os objetos do subtipo devem se comportar como os do supertipo, no que qualquer programa que use objetos do supertipo possa perceber. Exigência central (*requisito do subtipo*): toda propriedade demonstrável sobre objetos do supertipo vale também para objetos do subtipo. O relacionamento "é-um" que importa é o comportamental, visto de fora, que os clientes dependem: não o comportamento privado e interno. Um quadrado matemático é um retângulo, mas um objeto quadrado mutável não se comporta como um objeto retângulo mutável.

**Regras que o subtipo deve cumprir.**

| Regra | Exigência sobre o subtipo | Intuição |
|---|---|---|
| Argumentos | Contravariantes: o método do subtipo aceita tipos iguais ou mais gerais | Quem chama conforme o supertipo não deve ser rejeitado |
| Resultado | Covariante: devolve tipo igual ou mais específico | O cliente espera o supertipo e recebe algo utilizável como ele |
| Exceções | As que o subtipo sinaliza estão contidas no conjunto sinalizado pelo supertipo | O cliente não trata erro que não conhece |
| Pré-condição | Igual ou **mais fraca** (aceita ao menos o que o supertipo aceitava) | Toda chamada válida no supertipo deve ser válida no subtipo |
| Pós-condição | Igual ou **mais forte** (promete ao menos o que o supertipo prometia) | O que o cliente prova sobre o resultado continua verdadeiro |
| Invariante | Preserva os invariantes do supertipo (mapeados ao seu estado) | Toda propriedade sempre verdadeira continua sempre verdadeira |
| Restrição de histórico | Toda propriedade sobre a evolução do estado no supertipo (por exemplo, "o limite nunca muda") continua valendo | Mutações novas não podem quebrar o que o cliente supõe sobre como o estado evolui |

A regra de Meyer é a mesma dos métodos: ao redefinir uma rotina, só se pode trocar a pré-condição por uma mais fraca e a pós-condição por uma mais forte. A técnica geral de contratos (pré, pós, invariantes) está em [07-contratos-invariantes-e-modelagem-com-tipos](../07-contratos-invariantes-e-modelagem-com-tipos.md); aqui interessa só o que a substituição exige.

**Casos canônicos do artigo de Liskov e Wing.**

- Uma pilha limitada é subtipo de uma coleção limitada ("bag"): o método de retirada da coleção é não determinístico (retira um elemento qualquer) e o da pilha, determinístico, é um dos comportamentos permitidos.
- Um conjunto de inteiros que cresce e encolhe **não** é subtipo de um conjunto que só cresce: viola a restrição de histórico (a propriedade "só cresce" deixa de valer).
- Um par imutável tem como subtipos o trio imutável e o trio semimutável cujo terceiro elemento pode ser substituído, porque a mutação é invisível por meio dos métodos do par. Um subtipo mutável de um supertipo imutável é possível se a mutação for invisível pelos métodos do supertipo.

**Validade não é intrínseca.** Um modelo visto isolado não pode ser validado; a validade se mede contra as suposições razoáveis dos clientes. O quadrado que mantém altura e largura iguais é consistente consigo mesmo, mas o cliente que fixa largura 5 e altura 4 e espera área 20 falha. A pós-condição "mudar a largura não altera a altura" é parte do contrato do retângulo; o quadrado a enfraquece.

**Alcance.** O princípio vale para **subtipos**, não só para herança: toda implementação de uma interface e todo objeto de tipagem dinâmica com interface implícita (duck type) é subtipo; se uma implementação surpreende o cliente, multiplicam-se `if` e `switch` para tratar casos. Também vale para versões de um contrato entre serviços ([apis-e-contratos](../../apis-e-contratos/)): a versão nova deve aceitar tudo que a antiga aceitava (pré-condição mais fraca) e prometer ao menos o que ela prometia (pós-condição mais forte).

**Ligação com o aberto-fechado.** A função que precisa conhecer cada derivado para tratá-lo viola o aberto-fechado ([02-aberto-fechado](./02-aberto-fechado.md)). A substituibilidade é o que mantém o código cliente fechado: quando ela falha, os clientes voltam a verificar o tipo concreto.

## Regras

1. **DEVE** definir subtipo pelo comportamento observável pelos clientes (contrato), não pela relação "é-um" do domínio nem pela herança estrutural. Porque: "é-um" no mundo real não garante o mesmo comportamento no código (quadrado e retângulo mutáveis).
2. **DEVE** escrever e documentar o contrato do supertipo (pré, pós, invariantes, exceções, restrição de histórico) antes de aceitar subtipos. Porque: sem contrato explícito não há como julgar a substituibilidade.
3. **DEVE** garantir que o subtipo aceita toda entrada que o supertipo aceitava (pré-condição igual ou mais fraca), e que não sinaliza erros novos fora do conjunto do supertipo. Porque: o cliente que cumpre o contrato do supertipo não pode ser rejeitado por um subtipo.
4. **DEVE** garantir que o subtipo entrega ao menos o que o supertipo prometia (pós-condição igual ou mais forte) e preserva os invariantes e as restrições de histórico. Porque: o cliente raciocina sobre o supertipo; quebrar a promessa invalida esse raciocínio.
5. **DEVE** tratar como violação qualquer subtipo cujo uso obrigue o cliente a verificar o tipo concreto ou a capturar uma exceção "não suportado". Porque: o cliente deixa de ser independente do subtipo e perde o fechamento.
6. **EVITAR** sobrescrita que desliga, ignora ou lança erro em operação herdada, e método "vazio" que só satisfaz o compilador. Porque: é a forma mais comum de violar a pós-condição e a pré-condição.
7. **EVITAR** modelar por hierarquia tipos mutáveis cujo contrato muda a restrição de histórico (um tipo cuja característica é "só cresce" ou "nunca muda" e outro que a viola). Porque: o requisito do subtipo exige que as propriedades de histórico se preservem.
8. **DEVERIA** corrigir violação reestruturando: separar as hierarquias e extrair a abstração comum (as operações de leitura, de pertinência, de iteração) em um supertipo comum menor, ou usar composição em vez de herança. Porque: a operação que causa a violação (por exemplo, "adicionar" de qualquer elemento) não pertence ao contrato comum.
9. **DEVERIA** escrever uma suíte de testes de contrato compartilhada e executá-la contra toda implementação de uma interface. Porque: transforma a substituibilidade de acordo informal em verificação automática; ver [testes-e-qualidade](../../testes-e-qualidade/).
10. **DEVERIA** tornar a restrição visível no tipo quando possível: tipo imutável em vez de convenção, operação ausente em vez de operação que falha. Porque: erro de compilação aparece onde está a decisão errada; erro em execução aparece longe da causa.
11. **EVITAR** resolver por convenção ("só este módulo conhece o subtipo") a violação de substituição. Porque: a convenção é violada por quem não sabe dela, e uma violação arruína a estrutura.
12. **DEVERIA** aplicar covariância de resultado e contravariância de argumentos ao tipar subtipos; tratar contêiner mutável que aceita elementos como invariante no tipo do elemento. Porque: a posição de argumento é contravariante; tratar o contêiner como covariante permite inserir elemento do tipo errado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O subtipo precisa rejeitar entradas que o supertipo aceitava | Não é subtipo: extrair um supertipo menor ou compor | Se a rejeição é só mais um erro previsto no contrato, declarar no supertipo |
| O subtipo precisa de operação "não suportada" | Tirar a operação do contrato comum (interface menor, [04-segregacao-de-interfaces](./04-segregacao-de-interfaces.md)) | Implementar de verdade |
| O subtipo só reaproveita implementação da base | Composição e delegação | Herança só se o contrato for integralmente respeitado |
| Tipo mutável e tipo imutável compartilham interface | Separar hierarquias ou limitar o contrato comum à leitura | Subtipo mutável só se a mutação for invisível pelo supertipo |
| Código cliente verifica o tipo concreto para escolher o fluxo | Considerar o subtipo mal formado e corrigir a hierarquia | Se é só decisão de criação, mover para a fábrica |
| Nova versão de contrato entre serviços | Aceitar tudo que a anterior aceitava e prometer ao menos o mesmo | Mudança incompatível com versionamento explícito |
| Múltiplas implementações de uma interface | Suíte de contrato compartilhada | Revisão por inspeção do contrato escrito |

> Nota (posição minoritária): North lembra que o princípio é essencialmente "menor surpresa" aplicada à substituição, mas que a palavra "subtipo" é confundida com subclasse e evoca o raciocínio "é-um" de modelagem de entidades dos anos 1980; propõe tipos pequenos e simples que se compõem. Martin responde que o princípio sempre tratou de subtipos, não de herança, e vale para todo implementador de interface e para duck types. Ambos convergem na prática: composição e interfaces pequenas reduzem as ocasiões de violação.

## Checklist

**Ao planejar**

- [ ] O contrato do supertipo (pré, pós, invariantes, exceções, histórico) está escrito?
- [ ] O que o cliente do supertipo supõe, e o subtipo planejado preserva isso?
- [ ] A herança é para substituir ou só para reaproveitar código?

**Ao revisar**

- [ ] Algum cliente verifica o tipo concreto ou captura exceção "não suportado"?
- [ ] Alguma sobrescrita rejeita entrada que a base aceitava, devolve menos, ou esvazia a operação?
- [ ] O subtipo altera o estado de modo que quebra uma propriedade que o supertipo garantia (invariante ou histórico)?
- [ ] Existe suíte de contrato rodando contra todas as implementações?
- [ ] Um subtipo mutável sob supertipo imutável tem mutação visível pelos métodos do supertipo?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cliente com `if tipo == X` ou conversão para o tipo concreto | Corrigir a hierarquia; o cliente deve falar só com o contrato |
| Override que lança "operação não suportada" | Retirar a operação do contrato comum; interfaces por papel |
| Override com corpo vazio para "satisfazer a interface" | Interface menor; composição |
| Quadrado herda de retângulo e mantém lados iguais | Tipos imutáveis separados, ou abstração comum só de leitura (área, perímetro) |
| Lista com semântica diferente (não admite duplicatas, reordena ao adicionar) herdando de uma lista comum | Composição: a nova coleção contém a lista e expõe só as operações que honra |
| Subtipo que aceita só parte das entradas do supertipo ("só objetos persistíveis") | Hierarquias irmãs sob uma abstração comum sem a operação problemática |
| Nova versão do serviço rejeita campo que a anterior aceitava | Manter aceitação; mudar por versão nova com migração |
| Defeito de "objeto errado" que só aparece longe da operação que o causou | Verificar a substituibilidade no ponto de criação; teste de contrato |

## Exemplo agnóstico

Violação: uma coleção com histórico "só cresce" e outra que remove.

```
interface Colecao
    adicionar(x)
    contem(x)
    tamanho()
    // contrato: tamanho() nunca diminui; contem(x) fica verdadeiro depois de adicionar(x)

class ColecaoMutavel implements Colecao
    remover(x)         // tamanho() diminui: quebra a restrição de histórico de Colecao
```

Violação por pré-condição fortalecida:

```
class Conjunto
    adicionar(x)                 // aceita qualquer x

class ConjuntoPersistente extends Conjunto
    adicionar(x)
        se x nao e Persistivel: lancar erro   // pré-condição mais forte: o cliente de Conjunto quebra
```

Correção: hierarquias irmãs sob um contrato comum menor.

```
interface Consultavel            // leitura, pertinência, iteração
    contem(x)
    iterar()

class Conjunto implements Consultavel
    adicionar(x)

class ConjuntoPersistente implements Consultavel
    adicionar(x: Persistivel)    // o tipo do argumento impede o erro na compilação
```

Teste de contrato compartilhado:

```
para cada implementacao em [ColecaoA, ColecaoB, ColecaoC]
    c = implementacao.nova()
    c.adicionar(1)
    afirmar c.contem(1)
    antes = c.tamanho()
    c.adicionar(2)
    afirmar c.tamanho() >= antes     // restrição de histórico do contrato
```

## Referências

**Livros**

- Robert C. Martin, *Agile Software Development: Principles, Patterns, and Practices*, cap. 10 — (não aberto: citado por conhecimento consolidado; a mesma exposição está no artigo de 1996 abaixo, aberto) — embasa: exemplo do retângulo e do quadrado, projeto por contrato e conjunto persistente.
- Bertrand Meyer, *Object-Oriented Software Construction*, 2ª ed., cap. 11 e cap. 16 — (não aberto: citado por conhecimento consolidado; a regra de redefinição é citada, página 256 da 1ª ed., no artigo de Martin abaixo, aberto) — embasa: pré-condição só mais fraca, pós-condição só mais forte.

**Artigos/papers**

- Barbara Liskov e Jeannette Wing, "A Behavioral Notion of Subtyping", ACM TOPLAS 16(6), 1994 — https://www.cs.cmu.edu/~wing/publications/LiskovWing94.pdf — embasa: requisito do subtipo, regras de assinatura, de métodos e de propriedades (invariante e restrição de histórico), exemplos de pilha e coleção, conjunto que cresce e encolhe, par e trio imutáveis.
- Robert C. Martin, "The Liskov Substitution Principle" (C++ Report, 1996) — https://www.labri.fr/perso/clement/enseignements/ao/LSP.pdf (cópia em material de curso) — embasa: citação da formulação de Liskov, retângulo e quadrado, "validade não é intrínseca", regra de Meyer, caso do conjunto persistente e a separação de hierarquias; a citação de Liskov, "Data Abstraction and Hierarchy" (1987/88), só é conhecida por esta fonte.
- Kevlin Henney, "SOLID Deconstruction" (slides, ACCU 2012) — http://accu.org/conf-docs/PDFs_2012/Kevlin_SOLID_Deconstruction.pdf — embasa: o exemplo de lista de usados recentemente herdando de lista comum (pré e pós-condições de `adicionar`) como violação.

**Blogs**

- Robert C. Martin, "SOLID Relevance" (The Clean Code Blog, 2020) — https://blog.cleancoder.com/uncle-bob/2020/10/18/Solid-Relevance.html — embasa: princípio vale para subtipos e duck types, não só herança.
- Dan North, "CUPID — the back story" — https://dannorth.net/blog/cupid-the-back-story/ — embasa: crítica de confusão entre subtipo e subclasse.
- Entropy Wins, "Why every single argument of Dan North is wrong" — https://www.entropywins.wtf/blog/2017/02/17/why-every-single-argument-of-dan-north-is-wrong/ — embasa: réplica de que o princípio é sobre subtipagem e polimorfismo.
