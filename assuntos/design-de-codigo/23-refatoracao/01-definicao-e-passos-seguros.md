---
assunto: design-de-codigo
topico: 23-refatoracao/01-definicao-e-passos-seguros
resumo: Definição precisa de refatoração (mudança de estrutura sem mudança de comportamento observável), o que ela não é, os dois chapéus, passos pequenos com verificação a cada passo, refatoração primitiva e composta, rede de segurança e como reverter.
quando_ler: ao decidir se uma alteração pode ser chamada e tratada como refatoração, ao planejar a sequência de passos de uma refatoração, ao ficar com testes vermelhos no meio de uma reestruturação, ou ao revisar mudança que se diz "só refatoração"
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao/02-quando-refatorar-e-quando-nao, design-de-codigo/23-refatoracao/05-ferramentas-e-separacao-no-historico, design-de-codigo/23-refatoracao/06-mudancas-de-grande-porte-no-codigo, design-de-codigo/24-codigo-legado-e-costuras, testes-e-qualidade]
---
# Definição de refatoração e passos seguros

## Conceitos

**Refatoração (substantivo):** uma mudança na estrutura interna do software que o torna mais fácil de entender e mais barato de modificar, sem alterar seu comportamento observável. **Refatorar (verbo):** reestruturar o software aplicando uma série dessas mudanças. Cada mudança isolada é pequena e deixa o sistema funcionando; o efeito vem do acúmulo.

**Comportamento observável** é tudo o que um chamador, usuário ou sistema vizinho consegue perceber por meio do contrato: resultados, efeitos externos (gravações, mensagens emitidas, chamadas a terceiros), erros lançados. A estrutura interna (nomes, divisão em funções e classes, onde mora cada responsabilidade) não faz parte dele. Desempenho e consumo de recursos costumam variar e só importam quando fazem parte do contrato (limite de tempo, memória); a literatura trata isso como um tipo de comportamento que pode ou não ser preservado.

**O que refatoração não é.** Não é qualquer reestruturação: é uma técnica específica, feita de passos pequenos que preservam comportamento. Quando o sistema fica quebrado por dias durante uma "refatoração", o trabalho é outra coisa (reescrita, migração, redesenho), com outro risco e outro plano. Também não é:

| Atividade | Por que é diferente |
|---|---|
| Acrescentar ou alterar funcionalidade | Muda comportamento observável |
| Corrigir defeito | Muda comportamento (para o correto) |
| Otimizar desempenho | Muda propriedades observáveis; pode piorar a estrutura |
| Reescrever do zero | Descarta o código existente e o conhecimento embutido nele (ver [07](./07-refatorar-ou-reescrever-e-descontrole.md)) |
| Reformatar ou reorganizar arquivos por gosto | Pode ser mecânico e útil, mas só é refatoração se melhora a compreensão ou o custo de mudar |

**Dois chapéus.** A qualquer momento a pessoa está fazendo uma de duas coisas: acrescentando funcionalidade (testes novos, comportamento novo) ou refatorando (testes existentes ficam como estão, estrutura muda). Troca-se de chapéu com frequência, mas nunca se usa os dois ao mesmo tempo. Quando, ao acrescentar funcionalidade, a estrutura atrapalha, para-se, troca-se de chapéu, refatora-se e volta-se.

**Refatoração primitiva e composta.** Primitiva é a transformação elementar (renomear, extrair função, mover campo). Composta é uma sequência de primitivas que realiza uma reestruturação com sentido para quem lê (por exemplo, mover várias operações de uma hierarquia para uma classe única). Quase todo trabalho real é composto; os testes rodam entre as primitivas, não só no fim.

**Preservação de comportamento na prática.** Em geral é indecidível provar que uma transformação preserva todo o comportamento de um programa. A pesquisa propõe pré-condições por refatoração (a ferramenta só aplica se valem), noções mais fracas de preservação (todas as chamadas de método continuam existindo, tipos continuam corretos) e verificação por testes. Para o trabalho diário, a combinação que funciona é: passos pequenos, verificador automático rápido (testes e verificação de tipos) e ferramenta de refatoração para os passos mecânicos.

**Passo pequeno e o ciclo verde.** O estado "tudo passa" funciona como giroscópio: se fica vermelho por mais que alguns minutos, o passo foi grande demais. A resposta é voltar ao último verde e procurar passos menores, quase sempre mais rápidos no total do que insistir no grande. Misturar várias refatorações num único passo "para ir mais rápido" gera falhas que custam mais tempo para consertar do que a soma dos passos pequenos.

**Refatoração guiada por teste (substituição).** Quando o destino não pode ser alcançado movendo código (por exemplo, trocar um algoritmo por outro), escreve-se o substituto com TDD mantendo os testes do código antigo e então troca-se um pelo outro. Também é refatoração, desde que os testes antigos continuem passando sem alteração.

## Regras

1. **DEVE** ter os testes (ou verificação equivalente) passando antes de começar e rodá-los depois de cada passo. Porque: o estado verde anterior é o ponto de retorno e o único critério de que o comportamento foi preservado.
2. **DEVE** usar um chapéu por vez: enquanto refatora, não altera comportamento; enquanto acrescenta comportamento, não reestrutura. Porque: misturar impede saber qual alteração quebrou o quê e impede reverter só uma delas.
3. **DEVE** voltar ao último estado verde, em vez de depurar adiante, quando o vermelho passar de poucos minutos. Porque: o custo de consertar um passo grande demais supera o de refazê-lo em passos menores.
4. **DEVE** manter o sistema compilando e funcionando entre passos, mesmo nas refatorações de grande porte. Porque: sistema quebrado por dias deixa de ser refatoração e torna a entrega e a reversão impossíveis.
5. **DEVE** manter a interface pública antiga funcionando enquanto houver chamadores fora do seu controle, e migrar em etapas ([06](./06-mudancas-de-grande-porte-no-codigo.md)). Porque: alterar o contrato é mudança de comportamento para quem consome.
6. **DEVERIA** escolher passos que levam de segundos a poucos minutos e registrar um ponto de retorno (commit) a cada verde. Porque: passos curtos tornam a reversão barata e o histórico legível.
7. **DEVERIA** deixar os testes existentes intactos durante a refatoração. Porque: teste que precisa mudar junto indica comportamento alterado ou teste acoplado à estrutura interna; em ambos os casos o sinal deve ser examinado, não ignorado.
8. **DEVERIA** preferir a ferramenta automatizada para passos mecânicos e conferir o resultado com os testes ([05](./05-ferramentas-e-separacao-no-historico.md)). Porque: elimina erro de transcrição manual e é mais rápida.
9. **EVITAR** chamar de refatoração mudança que altera comportamento ou que deixa o sistema quebrado por longo tempo. Porque: o rótulo errado cria expectativa de risco baixo e de revisão leve que a mudança não cumpre.
10. **EVITAR** combinar várias refatorações num só passo e refatorar sem verificador automático. Porque: sem rede, cada passo é aposta; sem passos pequenos, a rede não localiza a falha. Sem testes, crie primeiro as costuras e os testes de caracterização ([24](../24-codigo-legado-e-costuras.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A alteração muda um resultado, erro ou efeito visível ao chamador | Trate como mudança de comportamento: chapéu de funcionalidade, testes novos ou alterados | É refatoração: testes existentes devem passar sem edição |
| Testes ficam vermelhos por mais de poucos minutos | Reverta ao último verde e fatie em passos menores | Continue no passo seguinte |
| Teste falha só porque verifica estrutura interna (método privado, ordem de chamadas internas) | Reescreva o teste para verificar comportamento em nível mais alto, em mudança própria | Mantenha o teste como está |
| Não há testes sobre o trecho | Escreva testes de caracterização ou crie costura antes ([24](../24-codigo-legado-e-costuras.md)) | Refatore em passos pequenos |
| O passo é mecânico (renomear, mover, extrair) e existe ferramenta confiável | Use a ferramenta e rode os testes | Faça à mão, em passos ainda menores, com testes a cada um |
| A reestruturação exige dias com o sistema quebrado | Não é refatoração: reformule como mudança paralela, abstração de ramificação ou Mikado ([06](./06-mudancas-de-grande-porte-no-codigo.md)) | Prossiga em passos pequenos |
| O destino não é alcançável movendo código (outro algoritmo) | Substituição guiada por teste: testes antigos intactos | Composição de refatorações primitivas |

> Nota (posição minoritária): parte da literatura e das ferramentas usa "refatoração" no sentido amplo de qualquer reestruturação, inclusive demorada, e a reserva como termo guarda-chuva. A posição dominante entre os autores da técnica é manter o termo estrito (passos que preservam comportamento e mantêm o sistema funcionando), porque o termo carrega uma promessa de baixo risco.

## Checklist

**Ao planejar**

- [ ] O objetivo está dito em termos de estrutura ("a regra de preço fica em um só lugar") e não de funcionalidade.
- [ ] Há verificador automático rápido cobrindo o trecho; se não há, o plano começa por criá-lo.
- [ ] A sequência de passos está escrita e cada passo termina em estado verde.
- [ ] Os chamadores externos à base de código foram identificados e a interface antiga continuará funcionando durante a migração.
- [ ] A alteração de comportamento que motivou a refatoração (se houver) está planejada para depois, em mudança separada.

**Ao revisar**

- [ ] Nenhum teste existente foi alterado, exceto por renomeação mecânica; se foi, a razão está explicada.
- [ ] A mudança não mistura correção de defeito, funcionalidade ou otimização.
- [ ] Cada commit (ou passo) deixa o sistema verde.
- [ ] O resultado é mais fácil de ler ou mais barato de mudar do que antes; se não é, a mudança não se justifica.
- [ ] Nenhuma interface pública sumiu sem período de migração.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Testes vermelhos há mais de dez minutos "só consertando os testes" | Reverter ao verde e refazer em passos menores |
| Mudança descrita como "refatoração" que altera respostas de uma interface | Separar: refatoração em um lado, mudança de comportamento no outro |
| Vários renomes, movimentos e extrações aplicados de uma vez antes de rodar testes | Um passo por vez, testes a cada um |
| Testes editados no mesmo passo que o código de produção para "acompanhar" | Descobrir se o comportamento mudou ou se o teste verifica estrutura; tratar a causa |
| "Refatoração" que dura semanas na ramificação sem integrar | Reformular em etapas integráveis ([06](./06-mudancas-de-grande-porte-no-codigo.md)) |
| Refatorar código sem teste e sem costura "porque é simples" | Criar rede primeiro ([24](../24-codigo-legado-e-costuras.md)) |
| Ferramenta de refatoração aplicada em lote e resultado aceito sem rodar testes | Rodar testes e inspecionar o diff antes de seguir |

## Exemplo agnóstico

Objetivo estrutural: o cálculo de desconto está no meio de uma rotina longa e deve virar função própria e bem nomeada. Comportamento observável não muda.

```
estado inicial: testes verdes (T0)

passo 1: extrair o bloco de desconto para a função calcularDesconto(pedido)
         -- a rotina original passa a chamá-la; nada mais muda
         rodar testes -> verde -> commit "extrai calcularDesconto"

passo 2: renomear variável local `d` para `descontoBruto` dentro da função nova
         rodar testes -> verde -> commit

passo 3: a função recebe pedido inteiro mas usa só total e cliente
         adicionar parâmetros total, cliente; o chamador passa pedido.total, pedido.cliente
         manter a assinatura antiga delegando à nova
         rodar testes -> verde -> commit

passo 4: migrar chamadores um a um para a assinatura nova
         (testes a cada chamador) ; remover a assinatura antiga ao final
         rodar testes -> verde -> commit

se qualquer passo ficar vermelho por mais de alguns minutos:
         voltar ao commit anterior e dividir o passo em dois
```

Em nenhum momento um teste existente foi editado; o comportamento visível da rotina é o mesmo antes e depois.

## Referências

**Livros**

- Martin Fowler, *Refactoring: Improving the Design of Existing Code*, 2ª ed. (2018), cap. 1 e 2 — https://martinfowler.com/books/refactoring.html — embasa: escopo do livro (motivação, mecânica e exemplo por refatoração; passos pequenos). Página oficial aberta; o texto do capítulo 2 não foi aberto: citado por conhecimento consolidado (definição, dois chapéus), confirmado pelas fontes abertas abaixo.
- Joshua Kerievsky, *Refactoring to Patterns*, cap. 2 "Refactoring" (capítulo de amostra da editora) — https://ptgmedia.pearsoncmg.com/images/0321213351/samplechapter/kerievsky_ch02.pdf — embasa: definição, passos pequenos e "barra verde como giroscópio", refatoração composta, refatoração guiada por teste.

**Artigos/papers**

- Tom Mens, Tom Tourwé, "A Survey of Software Refactoring", IEEE Transactions on Software Engineering, 30(2), 2004 — https://www.eecs.yorku.ca/course_archive/2007-08/F/6431/Mens.pdf — embasa: origem do termo, refatoração primitiva e composta, preservação de comportamento (pré-condições, noções fracas, indecidibilidade).
- Joshua Kerievsky, "Stop Over-Engineering!", Software Development, abr. 2002 — https://www.industriallogic.com/papers/StopOverEngineering.pdf — embasa: definição de refatoração como transformação que preserva comportamento e uso contínuo.

**Blogs**

- Martin Fowler, "Refactoring Malapropism" — https://martinfowler.com/bliki/RefactoringMalapropism.html — embasa: uso estrito do termo; sistema quebrado por mais que alguns minutos indica que não é refatoração.
- Martin Fowler, "Definition of Refactoring" — https://martinfowler.com/bliki/DefinitionOfRefactoring.html — embasa: definições nominal e verbal.
- Martin Fowler, "Preparatory refactoring example" — https://martinfowler.com/articles/preparatory-refactoring-example.html — embasa: dois chapéus; refatorar com testes verdes antes de acrescentar o comportamento.

**Sites/guias de referência**

- refactoring.com — https://refactoring.com/ — embasa: definição, "série de pequenas transformações que preservam comportamento", benefícios.
- refactoring.guru, "How to refactor" — https://refactoring.guru/refactoring/how-to — embasa: critérios de refatoração bem feita (código mais limpo, sem funcionalidade nova, testes existentes passam; teste de baixo nível demais deve ser reescrito).
