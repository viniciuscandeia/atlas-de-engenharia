---
assunto: design-de-codigo
topico: 10-padroes-de-projeto-gof/09-refatoracao-para-padroes-e-uso-excessivo
resumo: Como chegar a um padrão por refatoração (da implementação simples até o padrão, quando a necessidade aparece), o mapa de sintoma de código para padrão, os sinais de uso excessivo e de uso insuficiente, e o antipadrão de aplicar padrão sem a força que o justifica.
quando_ler: ao decidir se um padrão entra agora ou depois, ao revisar código com muitas camadas e interfaces de implementação única, ao refatorar condicional extensa, duplicação ou construtores longos, ou ao calibrar a quantidade de padrões em um projeto
relacionados: [design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/24-codigo-legado-e-costuras, design-de-codigo/26-calibragem-do-design-ao-contexto, design-de-codigo/10-padroes-de-projeto-gof/01-natureza-do-padrao-e-catalogo, design-de-codigo/10-padroes-de-projeto-gof/06-distincao-entre-padroes-parecidos, testes-e-qualidade]
---
# Refatoração para padrões e uso excessivo

Mecânica de refatoração (passos pequenos, testes, ferramentas) está em [23](../23-refatoracao/INDICE.md); o catálogo de sintomas de código em [22](../22-code-smells.md); a calibragem de quanto design aplicar em [26](../26-calibragem-do-design-ao-contexto.md); trabalho sem testes em [24](../24-codigo-legado-e-costuras.md). Aqui entra a relação específica entre padrões e evolução do código.

## Conceitos

**Padrão como destino, não como ponto de partida.** A tese central: aplicar padrões para melhorar um projeto *existente* funciona melhor do que aplicá-los cedo em um projeto novo. Refatorar *para*, *em direção a* ou *para longe de* um padrão, por sequências de refatorações pequenas que preservam o comportamento. Os padrões documentam estruturas de propriedades conhecidas e são bons destinos: a refatoração precisa ter para onde ir.

**Por que tarde costuma ser melhor.**

- A força (variação real, duplicação real) só fica nítida depois de duas ou três ocorrências; antes disso, o padrão é palpite.
- Flexibilidade construída para um caso que não vem tem custo de esforço imediato e complexidade permanente, e pode tornar a mudança mais difícil em todas as direções, menos na que foi prevista.
- Trabalhar na solução errada cedo é mais desperdício que trabalhar na certa cedo.
- É mais fácil refatorar um excesso de projeto do que a ausência de projeto: a condição é manter o hábito de refatorar e errar para o lado do projeto um pouco mais simples que o necessário.

**Múltiplas implementações de um padrão.** Um mesmo padrão tem formas diferentes de implementar. A forma mais simples que resolve o problema vem primeiro (uma condicional pode ser a "estratégia" certa por enquanto); evolui-se para a forma completa quando as forças exigem.

**Do sintoma ao padrão.** Padrões não surgem da vontade de usar um padrão; surgem de sintomas (code smells) que a refatoração resolve na direção de um padrão:

| Sintoma no código | Refatoração em direção a | Padrão |
|---|---|---|
| Condicional extensa escolhendo algoritmo | Substituir lógica condicional por estratégia | Strategy |
| Condicionais sobre estado que alteram o próprio estado | Substituir condicionais que alteram estado por estados | State |
| Decoração opcional espalhada por flags e condicionais | Mover o embelezamento para um decorador | Decorator |
| Despachante condicional de comandos por tipo ou texto | Substituir despachante condicional por comandos | Command |
| Duas rotinas quase idênticas com passos diferentes | Formar método-modelo | Template Method |
| Estrutura em árvore implícita (listas dentro de listas, códigos de tipo) | Substituir árvore implícita por composto | Composite |
| Muitas notificações codificadas à mão ("depois de salvar, chame A, B e C") | Substituir notificação fixa por observador | Observer |
| Interfaces diferentes para a mesma função | Unificar interfaces com adaptador; extrair adaptador | Adapter |
| Mini-linguagem implícita em condicionais e cadeias de texto | Substituir linguagem implícita por interpretador | Interpreter |
| Acumulação espalhada percorrendo uma estrutura | Mover acumulação para parâmetro coletor ou visitante | Visitor |
| Construtores demais ou ambíguos | Substituir construtores por métodos de criação; depois, Builder se a montagem é em passos | Creation methods, Builder |
| Código de tipo (inteiro ou texto que decide comportamento) | Substituir código de tipo por classe; depois por estado ou estratégia | State, Strategy |
| Conhecimento de criação espalhado | Mover conhecimento de criação para fábrica | Factory |
| Singleton que atrapalha teste | Inline Singleton (eliminar o acesso global) | Ver [08](./08-instancia-unica-global-e-alternativas.md) |

**Percurso típico (condicional a estratégia).**

1. Teste de caracterização cobrindo o comportamento atual.
2. Extraia o corpo de cada ramo para um método (nomeie pela intenção).
3. Se os ramos diferem só na regra e não têm estado, mova cada regra para uma função e substitua a condicional por mapa de funções; se têm estado ou várias operações, extraia interface e classes.
4. Mova a escolha para quem monta o objeto (fora do contexto).
5. Remova o que ficou sem uso. Se a variação não cresceu, volte à condicional (refatorar *para longe do padrão* é legítimo).

**Sinais de uso excessivo.**

- Muitas aplicações de padrões em poucas linhas de código (mais de uma dezena em algumas dezenas de linhas); um padrão para cada coisa simples (decidir com `if` em vez de Strategy).
- Interface com uma só implementação sem fronteira que a justifique.
- Fábrica que devolve sempre a mesma classe; Strategy com uma estratégia; Observer com um só assinante fixo; Decorator que nunca é empilhado.
- Camadas de delegação cujo único trabalho é repassar a chamada.
- Para entender uma operação simples é preciso abrir muitos arquivos; o fluxo não se segue lendo o código (observadores, cadeias, injeção em excesso).
- Código difícil de ler para quem não conhece o padrão (decoradores e métodos plugáveis podem ser tudo menos claros para muitos leitores).
- A mudança só é fácil na direção prevista; as demais ficaram mais caras.
- Nomes carregados de vocabulário de padrão sem responsabilidade clara (`GerenciadorFabricaDeEstrategias`).
- Padrões justificados por necessidade futura hipotética ou por boas práticas genéricas, sem requisito.

**Sinais de uso insuficiente.** Também existe o erro oposto: condicional repetida em vários pontos, que cresce a cada requisito; duplicação de algoritmos quase idênticos; construtores impossíveis; classes que fazem tudo por falta de uma fronteira; tratamento de "tipo" por `switch` espalhado. O custo de *não* ter o padrão é crescente e muda para refatoração quando a dor se repete.

**Custo de cada padrão.** Pagam-se: indireção, mais tipos e arquivos, fluxo menos linear, aprendizado da equipe, mais pontos de falha. Compensa quando a variação é real, a mesma mudança toca vários pontos, ou a fronteira protege de algo instável. A pergunta é sempre: *que mudança isto torna barata, e ela é provável?*

## Regras

1. **DEVE** partir da implementação mais simples que resolve (condicional, função, tipo direto) e só introduzir o padrão quando a necessidade aparece (segunda ou terceira variação, dor repetida). Porque: o padrão antecipado é palpite e custo.
2. **DEVE** ter testes que fixem o comportamento antes de refatorar para um padrão; sem eles, criar costuras primeiro ([24](../24-codigo-legado-e-costuras.md)). Porque: refatoração sem rede de segurança altera comportamento sem perceber.
3. **DEVE** conduzir a refatoração em passos pequenos, cada um com testes verdes e commit possível, em vez de reescrever a estrutura de uma vez. Porque: cada passo é reversível.
4. **DEVE** registrar a força que justificou o padrão (no commit ou comentário de decisão). Porque: permite reavaliar quando a força some.
5. **DEVERIA** aceitar refatorar para longe do padrão (inline, remover camada) quando ele não está pagando o próprio custo. Porque: o padrão é meio, não objetivo.
6. **DEVERIA** usar o nome do sintoma (code smell) para localizar a refatoração, em vez de procurar padrão para encaixar. Porque: o sintoma indica o destino provável.
7. **DEVERIA** quando a variação é certa e visível já nos requisitos (e a equipe já a viveu), projetar o ponto de extensão agora. Porque: antecipar é justificável quando o custo da mudança tardia é alto e a necessidade, conhecida.
8. **DEVERIA** revisar, a cada ciclo de trabalho, as interfaces de implementação única e as camadas de simples repasse. Porque: acumulam-se sem alarme.
9. **EVITAR** justificar padrão por "boa prática", "flexibilidade futura" ou "padrão da empresa". Porque: sem força concreta, é só custo.
10. **EVITAR** forçar o nome de um padrão em estrutura que já resolveu o problema de outra forma. Porque: renomear não melhora o código.
11. **EVITAR** tratar a quantidade de padrões como medida de qualidade ou de senioridade. Porque: o código bom resolve o problema com menos peças.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há uma variação e ela é hipotética | Código direto, sem padrão | Se a segunda variação chegar, refatore na direção do padrão |
| A mesma condicional aparece em vários pontos | Refatore para polimorfismo ou função (Strategy, State, Command) | Se aparece em um ponto só e é estável, mantenha |
| Há duplicação de algoritmos com pequenas diferenças | Template Method ou função com parâmetro | Extração de método simples |
| Construtor tem muitos parâmetros opcionais | Métodos de criação nomeados ou parâmetros nomeados; Builder se há passos | Objeto de configuração imutável |
| Vários efeitos colaterais depois de um evento, codificados à mão | Observer local ou evento de domínio ([15](../15-eventos-de-dominio-no-codigo.md)) | Chamadas explícitas se são poucas e fixas |
| Código legado sem testes e com a dor do padrão | Teste de caracterização ou costura primeiro, depois refatoração | Não refatore sem rede |
| O padrão aplicado não é mais usado como variação | Refatore para longe dele (inline) | Mantenha se a fronteira protege algo instável |
| Requisito certo e conhecido de variação | Introduza a abstração agora, mínima | Espere a necessidade |
| Equipe com pouca familiaridade com o padrão | Forma mais simples e explicação no código | Treine antes de adotar estruturas sofisticadas |

> Nota (posição minoritária): defensores da ênfase em padrões desde o início apontam que os padrões estão sub-enfatizados nas práticas ágeis e que conhecer o catálogo ajuda a enxergar o destino das refatorações. A posição dominante em desenvolvimento evolutivo concilia as duas coisas: aprender os padrões, aplicá-los tarde, implementar a forma mais simples primeiro e removê-los quando não pagam o custo. Parte dos autores acrescenta que, quando a equipe já realizou o mesmo trabalho várias vezes, estruturas antecipadas são justificáveis.

## Checklist

**Ao planejar**

- [ ] A dor é real e repetida (mais de uma ocorrência) ou só hipotética?
- [ ] Existe teste de caracterização cobrindo o comportamento a refatorar?
- [ ] Qual sintoma (smell) estou tratando e qual o destino provável?
- [ ] A forma mais simples do padrão já basta?
- [ ] Registrei a força e como reavaliar mais tarde?

**Ao revisar**

- [ ] Cada interface criada tem ou terá mais de uma implementação, ou protege uma fronteira instável.
- [ ] Não há camada que só repassa chamadas.
- [ ] O fluxo da operação é seguível sem abrir mais arquivos que o necessário.
- [ ] O padrão introduzido resolve um sintoma identificado no código, e não um requisito imaginado.
- [ ] Refatoração feita em passos com testes verdes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Padrões aplicados "de antemão" em código novo, sem variação real | Remova a indireção; reintroduza quando a necessidade aparecer |
| Interfaces e fábricas para classes com uma só implementação | Inline; use a classe diretamente |
| Camadas empilhadas (decorador de proxy de fachada) para uma operação simples | Reduza ao mínimo que resolve cada problema distinto |
| Observer encadeado que ninguém consegue seguir | Chamadas explícitas ou fluxo documentado |
| Estrutura que só facilita a mudança prevista e dificulta todas as outras | Simplifique; refatore para a direção que a evolução real pede |
| Condicional gigante repetida em muitos pontos, nunca tratada | Refatore para polimorfismo ou função, em passos |
| Padrão exigido por norma interna sem requisito | Troque a norma por critério de força e custo |
| Revisão de código que elogia a quantidade de padrões | Mude o critério para problema resolvido e custo de leitura |

## Exemplo agnóstico

Evolução de uma regra de frete, por refatoração, sem padrão antecipado.

```
// Etapa 0: simples e suficiente (duas regras, estáveis)
funcao frete(pedido):
    se pedido.destino.regiao == "local": devolver 10
    devolver 10 + 0.5 * pedido.peso

// Etapa 1: surge a terceira regra e a mesma escolha aparece também na estimativa de prazo.
// Teste de caracterização primeiro; depois extraia cada ramo por intenção.
funcao freteLocal(pedido): devolver 10
funcao freteNacional(pedido): devolver 10 + 0.5 * pedido.peso
funcao freteExpresso(pedido): devolver 25 + 0.8 * pedido.peso

// Etapa 2: a escolha deixa de ser condicional espalhada e vira dado (Strategy como função)
politicas = { "local": freteLocal, "nacional": freteNacional, "expresso": freteExpresso }
funcao frete(pedido): devolver politicas[pedido.modalidade](pedido)

// Etapa 3 (só se a regra ganhar estado, histórico ou várias operações):
// interface PoliticaDeFrete com calcularFrete e estimarPrazo, e classes concretas.
// Se a variação parar de crescer, a etapa 0 continua sendo uma opção válida.
```

Cada etapa só é dada quando o sintoma da anterior aparece; o padrão é o resultado, não o plano.

## Referências

**Livros**

- Joshua Kerievsky, *Refactoring to Patterns* — https://www.industriallogic.com/xp/refactoring/ e https://www.informit.com/store/refactoring-to-patterns-9780321213358 — embasa: padrões como destinos da refatoração (para, em direção a, para longe de), catálogo de refatorações para padrões (Creation, Simplification, Generalization, Protection, Accumulation, Utilities), code smells que motivam cada uma, crítica a aplicar padrões cedo (páginas oficiais e resumo do editor abertos; texto do livro não aberto).
- Robert Nystrom, *Game Programming Patterns*, introdução — https://gameprogrammingpatterns.com/introduction.html — embasa: padrão como ideia sem forma própria, crítica ao pouco cuidado com arquitetura e à fixação em um só padrão.
- Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software* — https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610 — embasa: aplicabilidade e consequências de cada padrão (página oficial aberta; texto do livro não aberto: citado por conhecimento consolidado, com as regras confirmadas pelas demais fontes).

**Artigos/papers**

- Peter Norvig, *Design Patterns in Dynamic Languages* — https://norvig.com/design-patterns/design-patterns.pdf — embasa: padrões "informais" reimplementados a cada uso e a diferença entre padrão como prosa e como construção da linguagem.

**Blogs**

- Martin Fowler, *Is Design Dead?* — https://martinfowler.com/articles/designDead.html — embasa: padrões frequentemente usados em excesso, aplicar tarde, forma mais simples primeiro, remover padrão que não paga custo, flexibilidade especulativa e refatorar o excesso de projeto.

**Sites/guias de referência**

- Wikipedia, *Software design pattern* — https://en.wikipedia.org/wiki/Software_design_pattern — embasa: padrões mal aplicados acrescentam complexidade e indireção, com custo de desempenho.
- Refactoring Guru, *Strategy* — https://refactoring.guru/design-patterns/strategy — embasa: o custo de Strategy é injustificado quando há poucos algoritmos que quase não mudam.
- Refactoring Guru, *State* — https://refactoring.guru/design-patterns/state — embasa: o custo de State é excessivo para máquinas de poucos estados.
