---
assunto: design-de-codigo
topico: 23-refatoracao/05-ferramentas-e-separacao-no-historico
resumo: Refatoração automatizada e manual (o que as ferramentas garantem e o que a prática mostra), e a separação de mudanças estruturais e comportamentais em commits e pedidos de integração distintos, com como revisar, rotular e desembaraçar mudanças misturadas.
quando_ler: ao decidir entre ferramenta e edição manual, ao preparar o commit ou pedido de revisão de uma refatoração, ao revisar mudança que mistura reestruturação e funcionalidade, ou ao desembaraçar uma mudança que já saiu misturada
relacionados: [design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/23-refatoracao/01-definicao-e-passos-seguros, design-de-codigo/23-refatoracao/02-quando-refatorar-e-quando-nao, design-de-codigo/23-refatoracao/06-mudancas-de-grande-porte-no-codigo, design-de-codigo/25-metricas-e-analise-estatica-de-codigo, entrega-continua, testes-e-qualidade]
---
# Ferramentas e separação no histórico

Integração frequente, ramificações curtas e desenvolvimento em tronco único ficam em [entrega-continua](../../entrega-continua/); aqui entra o recorte do histórico de mudanças para quem refatora.

## Conceitos

### Automatizada × manual

**Refatoração automatizada** é a aplicação de uma refatoração por ferramenta (editor, ambiente de desenvolvimento, analisador), que verifica pré-condições (o novo nome não colide, o trecho pode ser extraído) e altera todos os pontos afetados de uma vez. **Manual** é a edição à mão, em passos pequenos, apoiada por testes e pelo verificador de tipos.

O que a ferramenta oferece: velocidade, ausência de erro de transcrição, atualização de todos os chamadores conhecidos, verificação de pré-condições (conservadora: se não consegue provar, recusa). O que ela não garante: preservação de comportamento em casos que a análise estática não vê (reflexão, chamadas por nome, configuração textual, consumidores fora da base analisada), nem que o resultado melhora o design.

O que a prática mostra, em estudos sobre registros de uso de ferramentas e histórico de repositórios (milhares de programadores, centenas de milhares de refatorações): quase 90% das refatorações são feitas à mão, mesmo havendo ferramenta; renomear é a refatoração mais feita com ferramenta; cerca de 40% das refatorações com ferramenta ocorrem em lote; cerca de 90% das configurações padrão das ferramentas ficam como estão; e programadores intercalam refatoração e outras alterações ("refatoração de fio dental", em oposição à refatoração em bloco demorado). Também: mensagens de commit não indicam com confiabilidade quando houve refatoração, o que enfraquece qualquer política que dependa de ler a mensagem.

**Consequências para o procedimento:** a ferramenta é preferível para os passos mecânicos que ela cobre bem (renomear, extrair, mover, mudar assinatura); o que ela não cobre se faz à mão em passos pequenos; em ambos os casos o verificador automático roda depois.

### Separação entre estrutural e comportamental

**Mudança estrutural** altera a organização sem alterar o comportamento (refatoração, arrumação). **Mudança comportamental** altera o que o sistema faz. As duas têm perfis diferentes de risco, de revisão e de reversão:

| Aspecto | Estrutural | Comportamental |
|---|---|---|
| Efeito para o usuário | Nenhum esperado | Esperado |
| Reversibilidade | Em geral reversível sem consequência de dados | Pode ter efeitos que não se desfazem (dados gravados, mensagens enviadas) |
| Revisão | Verificar que os testes não mudaram e que o diff é mecânico | Verificar a regra de negócio e os casos de borda |
| Tamanho típico | Muitos arquivos, alterações repetitivas | Poucos arquivos, lógica nova |

Misturá-las tem três custos: a revisão fica mais lenta (o revisor precisa separar mentalmente o que é movimento do que é lógica); a causa de uma regressão fica ambígua; e reverter a funcionalidade arrasta junto a reestruturação (ou o contrário). Separar permite aprovação rápida das mudanças estruturais, mudanças comportamentais menores e histórico em que cada commit conta uma coisa.

**Níveis de separação**, do mais forte ao mais fraco: pedidos de integração separados (um tipo de mudança por pedido, rotulado como estrutural ou comportamental); commits separados dentro do mesmo pedido; e, no mínimo, commits sem mistura na ordem em que foram feitos. Se a mudança estrutural for pré-requisito da funcionalidade, ela entra antes, em pedido ou commit próprio.

**Mudança emaranhada.** Quando estrutura e comportamento já saíram juntos, há três saídas: entregar como está (aceitável quando pequena e de baixo risco), desembaraçar (separar em commits ou pedidos, reordenando o histórico local ou refazendo o trabalho em duas partes) ou descartar e refazer a funcionalidade sobre a estrutura já arrumada. Desembaraçar dá trabalho; vale quando a mudança é grande, arriscada ou difícil de revisar.

## Regras

1. **DEVE** isolar mudanças estruturais de mudanças comportamentais em commits distintos e, preferencialmente, em pedidos de integração distintos. Porque: cada uma é revisada, revertida e depurada por critérios diferentes.
2. **DEVE** rotular o tipo da mudança (estrutural ou comportamental) no título ou na descrição. Porque: o revisor ajusta o que verificar; mensagens livres não identificam refatoração com confiabilidade.
3. **DEVE** rodar a mesma suíte de testes, sem edição, na mudança estrutural. Porque: testes inalterados e verdes são a evidência de preservação.
4. **DEVE** pôr mudanças mecânicas de grande volume (renomear em toda a base, reformatar, mover arquivos) em commit próprio, sem lógica nova. Porque: o diff fica verificável por padrão e o histórico de autoria e a busca por regressões continuam úteis.
5. **DEVERIA** usar ferramenta para refatorações mecânicas e conferir o diff e os testes depois. Porque: elimina erro de transcrição; a verificação residual cobre o que a análise estática não vê.
6. **DEVERIA** integrar a mudança estrutural primeiro e rápido, antes da funcionalidade que depende dela. Porque: reduz conflitos e deixa a funcionalidade pequena.
7. **DEVERIA** dar às mudanças estruturais pequenas e de confiança um caminho de revisão leve, quando a equipe tem confiança e coesão. Porque: a revisão pesada de movimento mecânico desestimula a arrumação.
8. **EVITAR** refatoração em lote por ferramenta sem rodar os testes e sem revisar o resultado. Porque: casos que a análise estática não vê (acessos por nome, configuração textual) passam despercebidos.
9. **EVITAR** depender da mensagem de commit para saber que algo é refatoração. Porque: o rótulo é inconsistente na prática; use convenção de título e revisão.
10. **EVITAR** reestruturar e mudar lógica na mesma linha de código no mesmo commit, "porque já estava mexendo". Porque: é o caminho mais comum para a mudança emaranhada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O passo é mecânico e a ferramenta o cobre | Use a ferramenta; rode testes; confira o diff | Faça à mão em passos pequenos, testes a cada um |
| O código tem acesso por nome, configuração textual ou consumidores fora da base | Procure usos fora da análise (busca textual, testes de contrato) antes de aceitar | Aceite o resultado após testes |
| Estrutura e comportamento vão mudar na mesma tarefa | Mudança estrutural primeiro (pedido ou commit próprio), comportamental depois | Uma só mudança, com um só tipo |
| Já saiu emaranhado e é pequeno e de baixo risco | Entregue com descrição clara dos dois efeitos | Se grande ou arriscada: desembaraçar ou refazer |
| Mudança estrutural muito grande e mecânica | Commit só dela, sem lógica; revisão focada em padrão | Pedido normal |
| A equipe confia e tem testes fortes | Revisão leve para mudanças estruturais rotuladas | Revisão normal |
| É preciso reverter a funcionalidade | Reverter só o commit comportamental, mantendo a estrutura | Reverter tudo se estiver misturado |

> Nota (posição minoritária): o autor que propõe a separação como regra diz que ela é preferível em pedidos distintos, mas aceita commits distintos no mesmo pedido, e reconhece que o desembaraço dá trabalho; outras fontes pedem só "ao menos commits separados". Em contrapartida, o estudo empírico acima mostra que programadores intercalam refatoração e outras mudanças em granularidade fina e raramente rotulam: a separação, portanto, precisa ser convenção ativa da equipe (revisão, rótulo, modelo de descrição), não hábito espontâneo. Posição dominante: separar, no mínimo, em commits.

## Checklist

**Ao planejar**

- [ ] A tarefa foi dividida em mudança estrutural e mudança comportamental, na ordem.
- [ ] Está definido se cada parte vai em pedido próprio ou em commits distintos.
- [ ] A ferramenta de refatoração cobre os passos mecânicos; os demais passos manuais estão listados.
- [ ] Há testes cobrindo os pontos que a análise estática não alcança.

**Ao revisar**

- [ ] O pedido está rotulado como estrutural ou comportamental; não mistura.
- [ ] Os testes existentes passam sem edição na mudança estrutural.
- [ ] O diff da mudança mecânica em grande volume tem padrão verificável (mesmo renome, mesmo movimento) e nenhuma lógica nova.
- [ ] Reverter só a parte comportamental é possível sem desfazer a estrutura.
- [ ] Os usos fora da análise estática (por nome, configuração textual, consumidores externos) foram conferidos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pedido de revisão enorme com "refatora e acrescenta" no título | Dividir: estrutural primeiro, comportamental depois |
| Revisor reclama do tamanho; outro reclama que as arrumações "não servem para nada" | Separar e rotular; as arrumações pequenas entram juntas, em pedido próprio |
| Renomear em lote aplicado pela ferramenta sem rodar a suíte | Rodar testes, buscar usos por nome e em configuração, depois integrar |
| Formatador aplicado à base inteira dentro de uma correção de defeito | Commit só do formatador, antes ou depois |
| Reverter um defeito derruba também a reestruturação feita junto | Commits separados desde o início |
| Teste alterado no mesmo commit da refatoração para "continuar verde" | Examinar: comportamento mudou ou o teste olhava estrutura? Tratar em mudança própria |
| Política "mensagem diz refatoração" sem rótulo estruturado | Convenção de título e modelo de descrição, conferidos na revisão |

## Exemplo agnóstico

Tarefa: acrescentar suporte a um novo método de pagamento. A função de pagamento tem uma condicional por método repetida em três pontos.

```
mudança A  (estrutural, rotulada "refator")           [integra primeiro]
  commit A1  renomear `proc` -> `processarPagamento`     (ferramenta; testes verdes)
  commit A2  extrair seleção de método para `escolherMetodo(pedido)`
  commit A3  substituir as três condicionais por chamada a `escolherMetodo`
  critério de aceite: nenhum teste foi editado; a suíte inteira continua verde

mudança B  (comportamental, rotulada "funcionalidade") [depois de A]
  commit B1  teste do novo método de pagamento (falha)
  commit B2  implementar o novo método dentro de `escolherMetodo`  (teste passa)

se B precisar ser revertido por defeito:
  reverter B1 e B2; a estrutura da mudança A permanece
```

## Referências

**Livros**

- Kent Beck, *Tidy First?* (2023) — resenha detalhada https://henrikwarne.com/2024/01/10/tidy-first/ e notas por capítulo https://lethain.com/notes-on-tidy-first/ — embasa: separar mudanças estruturais e comportamentais em commits ou pedidos distintos; opções quando já saíram emaranhadas (entregar, desembaraçar, descartar e refazer); revisão leve para arrumações onde há confiança. O texto do livro não foi aberto (página do editor negada): a sugestão de pedidos distintos, "o menor número possível de arrumações por pedido", vem das resenhas e de busca web, não do texto lido.
- Martin Fowler, *Refactoring: Improving the Design of Existing Code*, 2ª ed. (2018) — https://martinfowler.com/books/refactoring.html — embasa: o autor menciona que ferramentas ajudam mas não são obrigatórias (entrevista citada abaixo); texto do livro não aberto.

**Artigos/papers**

- Emerson Murphy-Hill, Chris Parnin, Andrew P. Black, "How We Refactor, and How We Know It", ICSE 2009 — https://people.scs.carleton.ca/~jeanpier/Fall2021/Topic%204-%20About%20Smells%20and%20Refactoring/5-%20HowWeRefactor-icse09.pdf — embasa: quatro conjuntos de dados (mais de 13.000 programadores, 240.000 refatorações com ferramenta, 3.400 commits); renomear é o mais feito com ferramenta; cerca de 40% em lote; cerca de 90% das configurações padrão inalteradas; mensagens de commit não indicam refatoração de forma confiável; programadores intercalam refatoração com outras mudanças; quase 90% das refatorações são feitas à mão.
- Tom Mens, Tom Tourwé, "A Survey of Software Refactoring", IEEE Transactions on Software Engineering, 30(2), 2004 — https://www.eecs.yorku.ca/course_archive/2007-08/F/6431/Mens.pdf — embasa: pré-condições de refatoração, preservação de comportamento e limites da verificação estática.

**Blogs**

- Kent Beck, "Structure and Behavior PRs" (boletim) — https://newsletter.kentbeck.com/p/structure-and-behavior-prs — embasa: separar estrutura e comportamento em pedidos distintos, estrutura reversível e comportamento não; experimento de uma semana com rótulo por pedido; pedidos menores, aprovação rápida dos estruturais, desembaraço dos mistos.
- Martin Fowler / InfoQ, entrevista sobre a 2ª edição — https://www.infoq.com/articles/book-review-refactoring-second-edition — embasa: ferramentas ajudam mas não são necessárias; passos pequenos mantêm o código funcionando.

**Sites/guias de referência**

- refactoring.guru, "How to refactor" — https://refactoring.guru/refactoring/how-to — embasa: manter refatoração e funcionalidade separadas, ao menos em commits distintos; testes existentes devem passar depois.
