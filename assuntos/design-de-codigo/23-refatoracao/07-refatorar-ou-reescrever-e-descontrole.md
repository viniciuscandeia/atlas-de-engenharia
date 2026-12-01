---
assunto: design-de-codigo
topico: 23-refatoracao/07-refatorar-ou-reescrever-e-descontrole
resumo: Critérios para escolher entre refatorar e reescrever (em geral e por trecho), o que se perde numa reescrita total, e os riscos e sinais de que uma refatoração saiu do controle, com as medidas de contenção.
quando_ler: ao ouvir "isso está tão ruim que é melhor reescrever", ao estimar a reescrita de um módulo, ao ver uma refatoração se alongar ou crescer de escopo, ou ao decidir parar e reverter
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao/01-definicao-e-passos-seguros, design-de-codigo/23-refatoracao/02-quando-refatorar-e-quando-nao, design-de-codigo/23-refatoracao/06-mudancas-de-grande-porte-no-codigo, design-de-codigo/24-codigo-legado-e-costuras, design-de-codigo/26-calibragem-do-design-ao-contexto, integracao-e-legado, decisoes-e-documentacao]
---
# Refatorar ou reescrever, e quando a refatoração sai do controle

Migração de sistemas legados por estrangulamento e substituição gradual: [integracao-e-legado](../../integracao-e-legado/). Negociação de débito técnico e registro de decisões: [decisoes-e-documentacao](../../decisoes-e-documentacao/). Aqui entra o critério do código: o que dizer a quem propõe reescrever e como perceber que uma refatoração degenerou.

## Conceitos

**Reescrever** é produzir de novo uma unidade (função, módulo, programa inteiro) descartando a implementação atual. **Refatorar** é transformar a implementação atual por passos que preservam comportamento ([01](./01-definicao-e-passos-seguros.md)). A diferença que importa é o que se faz com o conhecimento embutido: a refatoração o conserva; a reescrita total exige redescobri-lo.

**O que o código antigo guarda.** Trechos de aparência estranha costumam ser correções de defeitos reais (incompatibilidades, falhas em casos raros, comportamentos de ambientes), que levaram dias para serem achadas e ocupam uma ou duas linhas. Código que está em uso passou por teste em produção; ele não "apodrece" por ficar parado. A impressão de que código alheio está confuso vem, em boa parte, de que ler é mais difícil que escrever: é a tentação de recomeçar. Uma reescrita total deixa o produto envelhecendo por anos sem poder acompanhar o mercado, gasta muito para recriar o que existe, e a equipe nova tende a repetir os erros antigos e acrescentar os seus. Há casos documentados em que a reescrita total de um produto líder paralisou a evolução por vários anos e foi seguida de perda de mercado.

**As três queixas típicas e seus remédios sem reescrita.**

| Queixa | Remédio sem reescrever tudo |
|---|---|
| Arquitetura ruim (módulos emaranhados, camadas confusas) | Refatoração e reorganização incrementais ([06](./06-mudancas-de-grande-porte-no-codigo.md)) |
| Desempenho ruim | Medir; otimizar ou reescrever só o trecho lento |
| Feiura (inconsistência de estilo, nomes, formatação) | Ferramentas de formatação e de análise estática, em commit próprio ([05](./05-ferramentas-e-separacao-no-historico.md)) |

**Quando reescrever é razoável.** Trecho pequeno e delimitado cujo comportamento está especificado por testes (ou pode ser) e que pode ser trocado por trás de uma fronteira; código tão desorganizado que passos pequenos não o melhoram, e há tempo para antes escrever testes que fixem o comportamento (caracterização, [24](../24-codigo-legado-e-costuras.md)); plataforma ou tecnologia sem suporte que força a troca (nesse caso, a abstração de ramificação e o estrangulamento mantêm o produto entregável); protótipo ou experimento pequeno, que pode ser jogado fora. Em todos, o critério é o mesmo: o comportamento a preservar está registrado em testes antes da troca.

**Substituição guiada por teste.** Para trocar a lógica de uma unidade sem mover código, escreve-se o substituto por TDD, mantendo os testes da unidade antiga como especificação, e então troca-se uma pela outra. É refatoração enquanto os testes antigos continuam passando sem edição; é o meio-termo entre refatorar passo a passo e reescrever sem rede.

### Refatoração fora de controle

Sinais, por ordem de gravidade:

1. **Vermelho prolongado:** testes falhando por mais que alguns minutos no mesmo passo.
2. **Escopo crescente:** o diff cresce a cada hora; surgem arquivos que não estavam no plano (buraco de coelho, [02](./02-quando-refatorar-e-quando-nao.md)).
3. **Testes editados** para acompanhar o código: o comportamento mudou, ou o teste olhava a estrutura interna.
4. **Mistura:** correções, funcionalidade e otimização entram "de passagem" ([05](./05-ferramentas-e-separacao-no-historico.md)).
5. **Ramificação longa:** dias sem integrar; conflitos crescentes.
6. **Falta de objetivo:** a mudança melhora o gosto de quem a faz mas não reduz custo de mudar; abstração especulativa (superengenharia) que pode custar mais que a duplicação removida.
7. **Dependência de uma pessoa:** só quem iniciou entende o estado intermediário.
8. **Desânimo diante de arrumações pequenas** na equipe: sinal de atrito de processo (propriedade rígida, revisão lenta), não de código.

**Contenção.** Reverter ao último verde e refazer em passos menores; limitar o escopo por escrito (objetivo estrutural e área); anotar o excedente em vez de segui-lo; separar mudanças por tipo; integrar com frequência; usar o grafo de pré-requisitos quando o escopo é incerto ([06](./06-mudancas-de-grande-porte-no-codigo.md)); e aceitar parar: um estado intermediário integrado e verde é melhor que um estado final perfeito jamais alcançado.

**Riscos específicos da refatoração.**

- *Regressão silenciosa* por falta de testes ou por testes que não cobrem o caso tocado.
- *Falsa sensação de segurança* pela ferramenta automatizada (pontos que a análise estática não vê, [05](./05-ferramentas-e-separacao-no-historico.md)).
- *Superengenharia:* criar flexibilidade ou padrões que ninguém pediu. A refatoração deve levar ao design mais simples que atenda às necessidades atuais; padrões entram quando a necessidade aparece, não antes ([10/09](../10-padroes-de-projeto-gof/09-refatoracao-para-padroes-e-uso-excessivo.md)).
- *Desempenho:* muitas refatorações aumentam a quantidade de chamadas e de objetos; só importa onde há restrição medida. Primeiro deixe o código claro, depois meça e otimize onde há gargalo.
- *Conflito com outros desenvolvedores:* movimentação grande de código gera conflitos; integrar cedo e comunicar reduz.
- *Interface publicada:* mudar o contrato de quem não se controla é mudança de comportamento ([06](./06-mudancas-de-grande-porte-no-codigo.md)).

## Regras

1. **DEVE** tratar "reescrever tudo" como última opção e exigir, antes dela, qual das três queixas (arquitetura, desempenho, feiura) a motiva e por que o remédio localizado não resolve. Porque: reescrita total descarta conhecimento embutido e paralisa a evolução por longo tempo.
2. **DEVE** registrar o comportamento a preservar em testes antes de reescrever qualquer trecho. Porque: sem especificação executável a reescrita não tem critério de aceite e reintroduz defeitos antigos.
3. **DEVE** parar, reverter ao último verde e refatiar quando houver sinal de descontrole (vermelho prolongado, escopo crescente, testes editados). Porque: continuar em estado quebrado aumenta o custo de recuperação.
4. **DEVERIA** limitar a reescrita a unidades pequenas atrás de uma fronteira, trocadas por mudança paralela ou abstração de ramificação, mantendo o sistema entregável. Porque: reduz o risco e permite reverter.
5. **DEVERIA** otimizar só onde a medição mostra gargalo, e reescrever apenas o trecho lento. Porque: queixa de desempenho raramente exige reescrita total.
6. **DEVERIA** usar ferramentas de formatação e análise estática para a "feiura", em mudança isolada. Porque: é rápido, mecânico e não exige reescrita.
7. **DEVERIA** escrever o objetivo da refatoração antes de começar e usá-lo como limite de escopo. Porque: sem objetivo escrito, o escopo cresce sem critério de parada.
8. **EVITAR** reescrever por desconforto de ler código alheio. Porque: o desconforto é sinal de falta de testes e de nomes, não de necessidade de reescrita.
9. **EVITAR** abstrações especulativas durante a refatoração. Porque: a refatoração tira complexidade; a superengenharia a devolve.
10. **EVITAR** estados intermediários quebrados que duram dias. Porque: deixam de ser refatoração e inviabilizam entrega e reversão.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A queixa é arquitetura | Refatoração incremental ([06](./06-mudancas-de-grande-porte-no-codigo.md)) | Veja as demais linhas |
| A queixa é desempenho | Medir; otimizar ou reescrever só o gargalo | Não mexer |
| A queixa é feiura | Ferramenta de formatação e análise estática, commit próprio | Refatoração de compreensão ([02](./02-quando-refatorar-e-quando-nao.md)) |
| O trecho é pequeno, delimitado e tem (ou pode ganhar) testes de comportamento | Substituição guiada por teste ou reescrita atrás de fronteira | Refatore |
| O trecho é grande, sem testes, e ninguém o entende | Primeiro testes de caracterização e costuras ([24](../24-codigo-legado-e-costuras.md)); depois decidir | Não reescreva sem rede |
| A plataforma deixou de ter suporte | Abstração de ramificação ou estrangulamento ([integracao-e-legado](../../integracao-e-legado/)) | Refatore |
| O produto inteiro precisa de nova base | Plano por etapas entregáveis; reescrita total só com especificação executável e prazo de convivência | Evolução incremental |
| Testes vermelhos há mais de poucos minutos | Reverter ao verde e refazer em passos menores | Seguir |
| O diff cresce além do plano | Anotar excedente, voltar ao objetivo, separar mudanças | Seguir |
| A equipe hesita em fazer arrumações pequenas | Tratar o atrito de processo (revisão, propriedade, integração) | Seguir |

> Nota (posição minoritária): a posição mais forte contra a reescrita total ("nunca faça") é a dominante para produtos em uso. Reconhece-se que reescrever trechos, e pequenos experimentos inteiros, é aceitável. Há também quem defenda reescrever código muito ruim quando a refatoração passo a passo é impraticável; a condição, aceita por todos os lados, é adicionar testes antes e reservar tempo suficiente.

## Checklist

**Ao planejar**

- [ ] A queixa que motiva a reescrita está classificada (arquitetura, desempenho, feiura) e o remédio localizado foi considerado.
- [ ] O comportamento a preservar está especificado por testes antes de qualquer reescrita de trecho.
- [ ] O trecho a reescrever está atrás de uma fronteira e pode ser trocado por etapas.
- [ ] O objetivo da refatoração está escrito e delimita o escopo.
- [ ] Há critério de parada e de reversão acordado.

**Ao revisar**

- [ ] A mudança não cresceu além do objetivo escrito.
- [ ] Nenhum teste foi editado para "acompanhar" o código.
- [ ] Nada de especulativo (camadas, interfaces de uma só implementação) foi introduzido.
- [ ] A ramificação foi integrada com frequência; o estado intermediário não ficou quebrado.
- [ ] A reescrita eventual de trecho passou nos testes antigos sem edição.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Isso está tão ruim que é melhor jogar fora e fazer de novo" sem lista de queixas | Classificar a queixa e atacar com o remédio localizado |
| Reescrita total estimada em semanas, sem testes sobre o comportamento atual | Escrever testes de caracterização primeiro; reduzir o escopo |
| Duas bases (antiga e nova) mantidas por anos | Plano de convivência com prazo e migração por fatias; remover a antiga |
| Defeitos antigos reaparecem na versão nova | Registrar cada correção do antigo como teste antes de trocar |
| Refatoração que dura semanas sem integrar | Etapas entregáveis ([06](./06-mudancas-de-grande-porte-no-codigo.md)) |
| Nova camada de abstração "para o futuro" no meio da refatoração | Remover; esperar a necessidade real |
| Diff de dezenas de arquivos sem objetivo escrito | Voltar ao objetivo; dividir |

## Exemplo agnóstico

Um módulo de cálculo de comissões é descrito como "ilegível" e a equipe propõe reescrevê-lo.

```
1  classificar a queixa
   - difícil de ler (feiura/compreensão)  -> formatação e nomes, em commit próprio
   - lento só no relatório mensal         -> medir; só o laço de agregação é lento
   - acoplado à tabela de clientes        -> arquitetura: Mover Função e fronteira

2  decidir sobre o trecho de agregação (pequeno e delimitado)
   - escrever testes que fixam as saídas atuais, com os casos de borda do histórico de defeitos
   - escrever a agregação nova por TDD atrás de uma interface `agregarComissoes`
   - trocar a chamada, mantendo a antiga por perto até o relatório de um mês coincidir;
     depois remover a antiga

3  o restante do módulo segue por refatoração
   - cláusulas de guarda, extrair funções, mover para onde estão os dados
   - nenhuma reescrita total; entregável a cada etapa

critério de parada: se o diff passar do objetivo escrito ou ficar vermelho por mais de
poucos minutos, reverter ao último verde e refatiar
```

## Referências

**Livros**

- Joshua Kerievsky, *Refactoring to Patterns*, cap. 2 "Refactoring" (capítulo de amostra) — https://ptgmedia.pearsoncmg.com/images/0321213351/samplechapter/kerievsky_ch02.pdf — embasa: refatoração guiada por teste para substituir código (Substituir Algoritmo), passos pequenos, "barra vermelha por mais de poucos minutos", evolução da arquitetura em vez de reescrita total.
- Martin Fowler, *Refactoring*, 2ª ed. — https://www.martinfowler.com/articles/refactoring-2nd-ed.html — embasa: refatoração como técnica de reelaboração contínua para manter o código saudável (artigo da edição, aberto); o capítulo do livro sobre problemas na refatoração e sobre reescrita não foi aberto: citado por conhecimento consolidado, confirmado por Spolsky e Fowler abaixo.

**Artigos/papers**

- Joel Spolsky, "Things You Should Never Do, Part I" (2000) — https://www.joelonsoftware.com/2000/04/06/things-you-should-never-do-part-i/ — embasa: argumento contra a reescrita total, conhecimento embutido em código "feio", as três queixas (arquitetura, desempenho, feiura) e seus remédios.
- Joshua Kerievsky, "Stop Over-Engineering!", Software Development, abr. 2002 — https://www.industriallogic.com/papers/StopOverEngineering.pdf — embasa: superengenharia e subengenharia, ritmo "rápido, lento, mais lento", refatoração contínua.

**Blogs**

- Martin Fowler, "Refactoring Malapropism" — https://martinfowler.com/bliki/RefactoringMalapropism.html — embasa: sistema quebrado por mais que alguns minutos indica que não é refatoração; reestruturação demorada é outra coisa.
- Martin Fowler, "Opportunistic Refactoring" — https://martinfowler.com/bliki/OpportunisticRefactoring.html — embasa: buraco de coelho; desânimo diante de refatoração pequena como alerta; atrito de propriedade rígida e ramificações longas.

**Sites/guias de referência**

- refactoring.guru, "How to refactor" — https://refactoring.guru/refactoring/how-to — embasa: se o código está tão confuso que passos pequenos não o melhoram, considerar reescrever partes, mas só depois de acrescentar testes e reservar tempo suficiente; testes de baixo nível devem ser reescritos.
