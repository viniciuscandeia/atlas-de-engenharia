---
assunto: design-de-codigo
topico: 23-refatoracao/02-quando-refatorar-e-quando-nao
resumo: Os momentos do trabalho diário em que a refatoração acontece (preparatória, de compreensão, oportunista, guiada por teste, planejada, de longo prazo), a regra de três, a economia de arrumar antes, depois ou nunca, e os casos em que não refatorar.
quando_ler: ao começar uma tarefa em código que resiste à mudança, ao decidir se uma limpeza entra na mudança atual, ao ser tentado a abrir uma refatoração grande agendada, ou ao decidir não mexer em um trecho feio
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao/01-definicao-e-passos-seguros, design-de-codigo/23-refatoracao/05-ferramentas-e-separacao-no-historico, design-de-codigo/23-refatoracao/07-refatorar-ou-reescrever-e-descontrole, design-de-codigo/24-codigo-legado-e-costuras, design-de-codigo/26-calibragem-do-design-ao-contexto, decisoes-e-documentacao, entrega-continua]
---
# Quando refatorar e quando não

Débito técnico e sua negociação com o negócio ficam em [decisoes-e-documentacao](../../decisoes-e-documentacao/); aqui entra o critério de momento: em que ponto do trabalho a refatoração se paga.

## Conceitos

Refatoração é parte do trabalho diário de programar, não um projeto à parte. A razão econômica: código saudável torna as mudanças futuras mais baratas e rápidas; o custo da refatoração é pago uma vez, o retorno vem em cada mudança seguinte. As formas abaixo se distinguem pelo gatilho.

| Forma | Gatilho | Quando faz sentido |
|---|---|---|
| **Preparatória** | Antes de acrescentar uma funcionalidade ou corrigir algo, a estrutura atual torna a mudança difícil | Sempre que "seria fácil se o código estivesse organizado de outro jeito": primeiro reorganiza-se, depois faz-se a mudança desejada |
| **De compreensão** | Ao ler código que não se entende | Ao tornar explícito, no próprio código, o que se acabou de entender (nome, extração, variável explicativa), para que a próxima leitura seja mais barata |
| **Oportunista (pega-lixo)** | Ao passar por código que está pior do que deveria | Arrumações pequenas, de segundos a minutos, na área em que se está trabalhando, seguindo a regra do acampamento: deixar o código melhor do que se encontrou |
| **Guiada por teste** | Teste acabou de passar (verde) | Terceiro passo do ciclo de TDD: eliminar duplicação e melhorar nomes do código que acabou de nascer |
| **Planejada** | Área problemática específica que resiste ao fluxo normal | Exceção, não regra: uma equipe que refatora bem raramente precisa agendá-la |
| **De longo prazo** | Mudança estrutural grande demais para uma só entrega | Muitos passos distribuídos ao longo de semanas, cada um integrável, com todos empurrando na mesma direção ([06](./06-mudancas-de-grande-porte-no-codigo.md)) |

A forma "oportunista" é a posição dominante: refatorar quando a oportunidade aparece, em vez de agendar. A taxonomia acima segue os títulos usados pelo autor da técnica.

**Preparatória, em uma frase:** torne a mudança fácil (o que pode ser trabalhoso) e depois faça a mudança fácil. Tem duração variável, de minutos a dias, e é feita com o chapéu de refatoração: testes verdes, comportamento intacto, e só depois o chapéu de funcionalidade ([01](./01-definicao-e-passos-seguros.md)).

**Regra de três.** Na primeira vez, faz-se; na segunda, tolera-se a repetição, mesmo incomodado; na terceira, refatora-se. Dois casos parecidos são insuficientes para saber o que é comum e o que é acidental; abstrair cedo demais escolhe a abstração errada, que custa mais que a duplicação (ver [04](../04-abstracao-duplicacao-e-simplicidade.md)).

**Economia de arrumar (tidying).** Arrumações estruturais pequenas têm quatro momentos possíveis: antes da mudança de comportamento, depois dela, mais tarde, ou nunca. Antes compensa quando reduz o custo da mudança que vem a seguir; depois compensa quando há folga e o código será tocado de novo; mais tarde vale quando o ganho não é urgente; nunca vale para código estável que ninguém altera. Dois argumentos opostos pesam: dinheiro entregue hoje vale mais que dinheiro depois (favorece entregar logo), mas a estrutura cria opções para as mudanças futuras (favorece arrumar antes). A dependência entre elementos é o que torna a mudança cara: uma alteração se propaga aos elementos acoplados, e reduzir acoplamento reduz o custo.

**Quanto arrumar antes.** Arrumação preparatória deve ser o mínimo que facilita a mudança seguinte. Mais de cerca de uma hora de arrumação seguida antes de tocar o comportamento sugere que se perdeu o fio do mínimo necessário.

**Quando não refatorar.** Não se refatora:

- sistema que não funciona (não há comportamento a preservar; conserte primeiro);
- código sem teste e sem costura: crie a rede antes ([24](../24-codigo-legado-e-costuras.md));
- código estável que ninguém vai alterar, ou código descartável;
- quando a reescrita do trecho for realmente mais barata que a refatoração ([07](./07-refatorar-ou-reescrever-e-descontrole.md));
- sob prazo inegociável: entrega-se a funcionalidade e anota-se a arrumação, com compromisso de data (ver nota abaixo).

**Cerca de Chesterton.** Antes de remover ou afrouxar algo que parece inútil (verificação, restrição, validação, ramo de código), descubra por que foi posto ali. A razão pode ter deixado de valer, mas é preciso saber qual era. Origem: G. K. Chesterton, *The Thing* (1929), a imagem da cerca atravessada na estrada.

**Armadilha do buraco de coelho.** Ao refatorar, enxerga-se um problema atrás do outro. Seguir todos leva a mudanças enormes sem fim. É preciso julgamento para parar: anota-se o que se viu e volta-se a ele em outra visita ao código.

## Regras

1. **DEVE** fazer a refatoração preparatória antes da funcionalidade quando a estrutura atual torna a mudança difícil, em passos separados da mudança de comportamento. Porque: a mudança fica menor, mais segura e mais fácil de revisar.
2. **DEVE** deixar a área em que trabalha um pouco melhor do que a encontrou, com arrumações de segundos a minutos. Porque: pequenas melhorias de todos, diariamente, mantêm a base saudável sem projeto de limpeza.
3. **DEVE** refatorar apenas com testes verdes e acrescentar um ou dois testes se a cobertura for fraca. Porque: sem rede, a refatoração vira alteração de comportamento sem aviso ([01](./01-definicao-e-passos-seguros.md)).
4. **DEVERIA** aplicar a regra de três antes de extrair uma abstração a partir de duplicação. Porque: com dois exemplos a forma comum ainda é palpite.
5. **DEVERIA** anotar a ideia de refatoração interrompida e retomá-la no mesmo dia. Porque: "outro dia" costuma não chegar.
6. **DEVERIA** limitar a arrumação preparatória ao mínimo que torna a mudança seguinte fácil e parar quando o tempo passar de cerca de uma hora. Porque: além disso, o risco é arrumar sem objetivo.
7. **DEVERIA** tratar o desânimo diante de uma refatoração pequena como sinal para levar à equipe (revisão, retrospectiva). Porque: o atrito (propriedade rígida, ramificações longas, revisão lenta) é problema de processo, não de código.
8. **EVITAR** seguir cada problema novo que aparece (buraco de coelho). Porque: o escopo cresce até a mudança original se perder.
9. **EVITAR** agendar refatoração como projeto separado como método principal. Porque: projetos de limpeza são cortados quando o prazo aperta; a refatoração embutida no trabalho se mantém.
10. **EVITAR** refatorar código estável, que não muda e não atrapalha. Porque: custo e risco sem retorno.
11. **DEVE**, antes de remover verificação, restrição, validação ou código aparentemente inútil, descobrir por que existe (histórico de versões, registro de decisão, dono, testes que o cobrem). Se não for possível descobrir, remover atrás de mecanismo reversível (sinalizador desligável ou remoção isolada em uma única alteração fácil de reverter) e observar. Porque: o que parece inútil costuma proteger contra uma falha que a remoção reintroduz (cerca de Chesterton).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A mudança pedida seria fácil com outra estrutura | Refatoração preparatória, depois a mudança, em passos separados | Faça a mudança direto |
| Ao ler, o código não ficou claro | Refatoração de compreensão: nomeie, extraia, deixe o entendimento no código | Siga em frente |
| Na área onde trabalha há um incômodo pequeno | Arrume agora (oportunista), no mesmo dia | Anote para outra visita |
| O teste acabou de passar e há duplicação ou nome ruim recém-criados | Refatoração no passo do ciclo de TDD | — |
| A duplicação apareceu duas vezes | Tolere e anote | Na terceira ocorrência, extraia |
| Há uma área problemática que dá retrabalho recorrente | Refatoração planejada, com objetivo e prazo | Prefira as formas embutidas |
| A mudança estrutural não cabe numa entrega | Refatoração de longo prazo: etapas integráveis ([06](./06-mudancas-de-grande-porte-no-codigo.md)) | Refatore em uma só mudança pequena |
| O código não será alterado de novo | Não refatore | Aplique as regras acima |
| Prazo inegociável e a estrutura atrapalha | Entregue, registre a arrumação com data e responsável | Arrume antes se o ganho no prazo for evidente |
| Há descoberta de problema fora do escopo durante a refatoração | Anote e continue o objetivo atual | Abra tarefa à parte |

> Nota (posição minoritária): refatorar *só depois* de entregar sob prazo é defendido por parte dos autores ("termine a funcionalidade e refatore depois"); outra parte alerta que o "depois" raramente acontece e que a arrumação deve ser feita ao longo do trabalho. Posição dominante: arrume o mínimo antes e durante; sob prazo realmente inegociável, adie com registro explícito e data. Também há divergência sobre agendar: a posição dominante prefere refatoração oportunista e trata a planejada como exceção, mas há equipes que reservam fatias de tempo fixas para áreas críticas.

## Checklist

**Ao planejar**

- [ ] A tarefa é difícil por causa da estrutura atual? Se sim, qual é o menor ajuste que a tornaria fácil?
- [ ] A refatoração preparatória é uma mudança separada da funcionalidade.
- [ ] Há testes verdes cobrindo o trecho a refatorar.
- [ ] O limite da arrumação está definido (o mínimo para a mudança seguinte).
- [ ] O que não couber ficou anotado com responsável e data, em vez de ser feito agora.

**Ao revisar**

- [ ] A limpeza incluída é pequena e está na área da mudança.
- [ ] A mudança não cresceu por seguir problemas laterais.
- [ ] A refatoração preparatória está separada da mudança de comportamento ([05](./05-ferramentas-e-separacao-no-historico.md)).
- [ ] Abstração nova nasceu de pelo menos três casos reais, ou a exceção está justificada.
- [ ] Nada foi refatorado só por gosto em código estável.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Vamos limpar tudo depois da entrega" repetido por vários ciclos | Embutir a arrumação mínima na própria tarefa; registrar o resto com data |
| Projeto de refatoração com semanas de duração e sem entrega visível | Quebrar em etapas integráveis ([06](./06-mudancas-de-grande-porte-no-codigo.md)) |
| Mudança de poucas linhas virou dezenas de arquivos | Voltar ao objetivo; anotar o excedente; separar em mudanças |
| Abstração criada com dois usos "para o futuro" | Esperar o terceiro caso e verificar se a forma comum se confirma |
| Equipe evita refatorar por medo de conflito de integração | Integrar com frequência, evitar propriedade rígida e ramificações longas |
| Refatoração em código sem teste que "parece seguro" | Criar rede primeiro ([24](../24-codigo-legado-e-costuras.md)) |
| Arrumação preparatória que consome o dia sem tocar a funcionalidade | Reduzir ao mínimo que torna a mudança fácil |

## Exemplo agnóstico

Tarefa: acrescentar um novo tipo de taxa ao cálculo de frete. A função atual mistura leitura de tabela, escolha da regra e arredondamento num bloco de 80 linhas.

```
decisão: o ponto de extensão não existe -> preparatória

mudança 1 (chapéu de refatoração, testes existentes intactos)
  extrair  escolherRegra(pedido)            -- separa a escolha da regra
  extrair  arredondar(valor)                -- remove duplicação interna
  renomear variável `x` -> `valorBase`
  -> verde, commit "prepara frete para nova taxa"   (sem mudança de comportamento)

mudança 2 (chapéu de funcionalidade)
  escrever teste da nova taxa (falha)
  acrescentar regra nova em escolherRegra          -- agora é uma linha
  -> verde, commit "acrescenta taxa de região remota"

durante a mudança 2 apareceu outro incômodo (tabela com nomes ambíguos)
  fora do escopo -> anotar em lista de arrumações, com a área e o motivo
  (volta no mesmo dia, em mudança própria, ou na próxima visita à área)
```

## Referências

**Livros**

- Martin Fowler, *Refactoring: Improving the Design of Existing Code*, 2ª ed. (2018), cap. 2 "Principles in Refactoring" (seções sobre quando refatorar) — https://martinfowler.com/books/refactoring.html — embasa: formas de refatoração e regra de três. Página oficial aberta; texto do capítulo não aberto: citado por conhecimento consolidado, confirmado pelas fontes abertas abaixo (taxonomia e regra de três).
- Joshua Kerievsky, *Refactoring to Patterns*, cap. 2 "Refactoring" (capítulo de amostra) — https://ptgmedia.pearsoncmg.com/images/0321213351/samplechapter/kerievsky_ch02.pdf — embasa: motivações (facilitar a adição de código, melhorar o design, entender o código), refatoração contínua que convive com prioridades de negócio, entregar primeiro sob prazo.
- Kent Beck, *Tidy First?* (2023) — resenha detalhada https://henrikwarne.com/2024/01/10/tidy-first/ e notas por capítulo https://lethain.com/notes-on-tidy-first/ — embasa: arrumar antes, depois, mais tarde ou nunca; economia de opções contra dinheiro hoje; acoplamento e custo de mudar. O texto do livro não foi aberto (página do editor devolveu acesso negado): regra do limite de cerca de uma hora citada por conhecimento consolidado (cap. 19).

**Artigos/papers**

- Joshua Kerievsky, "Stop Over-Engineering!", Software Development, abr. 2002 — https://www.industriallogic.com/papers/StopOverEngineering.pdf — embasa: refatoração contínua, "não agende pequenas melhorias de design, faça-as quando o código precisa", sub e superengenharia.

**Blogs**

- Farnam Street, "Chesterton's Fence: A Lesson in Second Order Thinking" — https://fs.blog/chestertons-fence/ — embasa: "não remova a cerca até saber por que foi posta", investigar antes de mudar, efeitos não intencionais, agir com humildade.
- Martin Fowler, "Opportunistic Refactoring" — https://martinfowler.com/bliki/OpportunisticRefactoring.html — embasa: regra do acampamento, quando refatorar, buraco de coelho, "outro dia não chega", atrito de propriedade rígida e ramificações longas, planejada como exceção.
- Martin Fowler, "Preparatory refactoring example" — https://martinfowler.com/articles/preparatory-refactoring-example.html — embasa: refatoração preparatória e a máxima "torne a mudança fácil, depois faça a mudança fácil".
- Martin Fowler, "Workflows of Refactoring" (títulos das seções) — https://martinfowler.com/articles/workflowsOfRefactoring/ — embasa: taxonomia (dois chapéus, guiada por TDD, pega-lixo, compreensão, preparatória, planejada, longo prazo); a página aberta lista só os títulos.

**Sites/guias de referência**

- Wikipedia, "Chesterton's fence" — https://en.wikipedia.org/wiki/Wikipedia:Chesterton%27s_fence — embasa: origem em Chesterton, *The Thing* (1929), capítulo "The Drift from Domesticity"; pesquisar o histórico antes de remover.
- refactoring.guru, "When to refactor" — https://refactoring.guru/refactoring/when — embasa: regra de três, refatorar ao acrescentar funcionalidade, corrigir defeito e em revisão de código.
