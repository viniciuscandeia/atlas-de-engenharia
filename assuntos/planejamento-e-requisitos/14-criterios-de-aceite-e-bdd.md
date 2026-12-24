---
assunto: "planejamento-e-requisitos"
topico: "criterios-de-aceite-e-bdd"
resumo: "Como definir \"pronto\" de forma verificável: critérios de aceite como regras e exemplos concretos descobertos em conversa (três amigos, example mapping), formulados em cenários Dado-Quando-Então declarativos e, só então, automatizados como documentação viva; inclui NFRs, definition of ready/done e antipadrões."
quando_ler: "ao detalhar uma história ou requisito antes de implementar, ao escrever ou revisar critérios de aceite e cenários, ao conduzir uma conversa de refinamento com negócio, desenvolvimento e teste, ao decidir como expressar um requisito não funcional como critério verificável, ao notar cenários frágeis, redundantes ou usados só como script de teste"
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/06-linguagem-ubiqua, planejamento-e-requisitos/10-event-storming, planejamento-e-requisitos/12-casos-de-uso-e-especificacao-funcional, planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, testes-e-qualidade/, apis-e-contratos/, decisoes-e-documentacao/, produto-ux-e-processo/]
---
# Critérios de aceite, especificação por exemplos e BDD

## Conceitos

**Problema que resolve.** Requisito em prosa geral é lido de modos diferentes por negócio, desenvolvimento e teste. A divergência aparece tarde: no código pronto, no teste manual ou em produção. A técnica desta página força o entendimento comum cedo, por meio de exemplos concretos discutidos em conjunto, e deixa como subproduto uma especificação verificável.

**Critério de aceite.** Condição, específica de um item de trabalho (história, requisito, mudança), que o comportamento entregue deve satisfazer para o item ser aceito. Define escopo ("o que significa pronto para este item") e é testável: dá para decidir passou/não passou sem interpretação. Pode ser escrito como regra ("pedido acima do limite exige aprovação") ou como cenário concreto. O conjunto dos critérios de um item é, na prática, o comportamento especificado para ele.

**Especificação por exemplos (SbE).** Conjunto de padrões de processo para especificar mudanças com exemplos concretos, em colaboração, e manter esses exemplos como documentação viva e verificada. Sequência de padrões: derivar o escopo a partir de objetivos de negócio, especificar em colaboração, ilustrar com exemplos, refinar a especificação, automatizar a validação sem alterar a especificação, validar com frequência, evoluir o sistema de documentação. Máxima do método: testes são especificações e especificações são testes. Exemplos ilustram poucos pontos e deixam o leitor generalizar; por isso complementam, e não substituem, a conversa e o modelo do domínio.

**BDD (desenvolvimento guiado por comportamento).** Abordagem que une negócio e técnica por três ideias: colaboração entre papéis, ciclos curtos e documentação do sistema verificada contra o comportamento real. Organiza-se em três práticas, aplicadas a cada mudança pequena e nesta ordem:

| Prática | Pergunta | Resultado |
|---|---|---|
| Descoberta | O que o sistema *poderia* fazer? | Regras, exemplos e perguntas acordados em conversa. |
| Formulação | O que o sistema *deveria* fazer? | Exemplos escritos em cenários estruturados, legíveis por negócio e por máquina, revisados por todos. |
| Automação | O que o sistema *realmente* faz? | Cada cenário ligado ao sistema como verificação automática, falhando até a implementação existir. |

BDD não é uma ferramenta nem um formato de arquivo. A prática que gera valor é a conversa estruturada e no momento certo; cenários e automação são consequências úteis. Cenários escritos depois do código, sem conversa, por uma só pessoa, são teste automatizado com sintaxe diferente, não BDD.

**Dado-Quando-Então (Given-When-Then).** Estrutura de três partes para um exemplo: *Dado* o estado inicial (contexto, passado, sem interação do usuário), *Quando* ocorre o evento ou ação que se especifica, *Então* o resultado observável. Equivale a Arrange-Act-Assert e à fase de preparação, exercício e verificação de um teste. Cada cenário descreve um único comportamento: um Quando, um resultado coerente.

**Regra × exemplo.** Regra é a afirmação geral de negócio ("frete grátis a partir de um valor mínimo"). Exemplo é um caso concreto que a ilustra, com valores reais ("pedido de 120,00 com limite de 100,00: frete zero"; "pedido de 99,99: frete cobrado"). Cada regra tem um ou mais exemplos; o conjunto de exemplos de uma regra delimita seus casos de borda.

**Declarativo × imperativo.** Cenário declarativo descreve o comportamento e o valor para o usuário do sistema ("Quando Bob se autentica"). Cenário imperativo descreve a operação ("abrir a página, preencher campo, clicar no botão"). O declarativo sobrevive a mudança de interface e de implementação e serve como documentação; o imperativo quebra a cada mudança cosmética e esconde a regra no meio dos passos. Detalhes de mecanismo (valores técnicos, usuários de teste, ações de tela) pertencem à camada de automação, não ao cenário.

**Critério de aceite × definition of done × definition of ready.**

| Conceito | Escopo | Natureza | Pergunta |
|---|---|---|---|
| Critério de aceite | Um item de trabalho | Específico, negociável com o escopo do item | O comportamento deste item está correto? |
| Definition of done (DoD) | Todo incremento | Compromisso de qualidade da equipe, não negociável item a item | O incremento está em condição de liberação (revisão, testes, integração, documentação, implantável)? |
| Definition of ready (DoR) | Entrada de um item no trabalho | Diretriz de refinamento | O item está claro o bastante para começar? |

Critérios de aceite atendidos são condição necessária, não suficiente, para "pronto": o item satisfaz seus critérios *e* a DoD. Escrever "atende a todos os critérios de aceite" dentro da DoD reduz a DoD ao nível da história e esconde dívida (revisão, integração, documentação).

**Documentação viva.** Especificação legível por humanos e executada contra o sistema a cada mudança. Falha quando a especificação e o comportamento divergem, o que a mantém confiável. Trate-a como produto com leitores próprios (negócio, suporte, novos membros), não como subproduto de teste.

## Regras

1. **DEVE** descobrir os critérios em conversa entre ao menos três perspectivas (negócio/produto, desenvolvimento, teste) antes de implementar. Porque: cada papel enxerga lacunas diferentes (escopo e valor; restrições técnicas e o "senão" do fluxo; formas de falhar), e o custo de corrigir entendimento cai a quase zero antes do código.
2. **DEVE** ancorar cada critério em um objetivo de negócio explícito (o porquê da história). Porque: sem o porquê, a equipe prescreve solução e não consegue cortar critérios sem valor.
3. **DEVE** escrever critérios que descrevem *o quê* (comportamento observável) e não *como* (tela, tabela, classe, tecnologia). Porque: critério que prescreve solução trava o design e quebra com qualquer mudança de implementação.
4. **DEVE** tornar cada critério testável de forma binária, com valores concretos (números, estados, entradas reais), nunca "rápido", "amigável", "robusto" ou respostas sim/não. Porque: critério que admite duas leituras reproduz o mal-entendido que deveria evitar. Teste mental: se não dá para desenhar um caso de teste de caixa-preta para ele, a informação ainda não basta para construir.
5. **DEVE** ilustrar cada regra com ao menos um exemplo concreto, e cada regra não trivial com exemplos de borda (limites, vazio, duplicado, concorrência de ordem, permissão insuficiente). Porque: o exemplo expõe a ambiguidade da regra; a borda é onde as interpretações divergem.
6. **DEVE** registrar como pergunta (não como exemplo) todo caso cujo resultado ninguém no grupo sabe afirmar, e atribuir um responsável por respondê-la. Porque: inventar um resultado para fechar o exemplo transforma dúvida em suposição silenciosa.
7. **DEVE** escrever cenários em linguagem ubíqua do domínio, com um termo por conceito, igual ao usado no código e na conversa. Porque: o vocabulário compartilhado é o principal ganho de formular em conjunto; sinônimos reabrem o mal-entendido. Ver [06-linguagem-ubiqua](./06-linguagem-ubiqua.md).
8. **DEVE** manter cada cenário focado em um único comportamento (um Quando, resultado coerente) e com um propósito evidente no nome. Porque: cenário que testa várias regras falha sem dizer qual regra quebrou, e seu nome deixa de documentar.
9. **DEVE** escrever o contexto (Dado) só com o que influencia o resultado; o restante vai para valores padrão na camada de automação. Porque: detalhe incidental esconde o que importa e acopla o cenário a dados irrelevantes.
10. **DEVE** expressar o Então como efeito observável por quem usa o sistema (resposta, estado visível por interface pública, evento emitido), não como inspeção direta de tabela interna. Porque: verificar o armazenamento acopla o critério à implementação.
11. **DEVE** verificar a regra de negócio abaixo da interface gráfica e deixar a interface com poucas especificações próprias. Porque: interface muda mais rápido que regra, é lenta e instável; regra de negócio verificada por tela quebra sem que a regra tenha mudado.
12. **DEVE** tornar critérios de requisitos não funcionais mensuráveis, com carga, ambiente, métrica, percentil ou limite e janela de medição. Porque: "escalável" não é verificável; "p95 abaixo do limite sob a carga de pico por 30 minutos" é. Ver [03-cenarios-de-atributos-de-qualidade](./03-cenarios-de-atributos-de-qualidade.md).
13. **DEVE** manter a DoD como lista explícita, enxuta, visível e de nível de incremento, separada dos critérios de aceite do item. Porque: transparência sobre qualidade exige um padrão único que não seja renegociado por história.
14. **DEVE** versionar a especificação junto do código e fazê-la falhar quando o comportamento divergir. Porque: documentação que não falha apodrece; a utilidade da documentação viva vem de ser verificada.
15. **DEVERIA** escrever o critério antes de estimar e antes de implementar, no momento certo do refinamento (próximo do uso), não com semanas de antecedência. Porque: critério antecipado demais envelhece, e o excesso de prescrição inicial inibe a discussão.
16. **DEVERIA** trazer para a sessão de descoberta apenas exemplos básicos, não uma especificação pronta. Porque: material fechado transforma a conversa em aprovação.
17. **DEVERIA** separar a descoberta (cartões, conversa) da formulação (escrita de cenários): quem formula depois são tipicamente um desenvolvedor e um testador, com revisão ativa de produto. Porque: escrever notação durante a descoberta desvia o foco da compreensão para a sintaxe. Nas primeiras histórias, formule em grupo para fixar vocabulário e estilo.
18. **DEVERIA** usar o esquema de cenário com tabela de exemplos quando o mesmo comportamento varia por poucos valores de entrada/saída, e dados de partição de equivalência e de borda em linhas. Porque: reduz repetição sem esconder a regra. Evitar essa forma em verificações lentas.
19. **DEVERIA** elevar o nível de abstração quando houver muitos exemplos ou exemplos muito complexos para uma regra (agrupar em conceito de domínio, dividir a regra). Porque: especificação longa não é lida, e muitos exemplos indicam regra mal decomposta.
20. **DEVERIA** tratar o código de automação com o mesmo rigor do código de produção e organizar as definições de passos por conceito de domínio. Porque: passos acoplados a uma funcionalidade proliferam, duplicam e encarecem a manutenção.
21. **EVITAR** usar a DoR como portão rígido de entrada (exigir todo o desenho concluído antes de iniciar). Porque: reintroduz passagem de bastão em cascata e impede sobreposição de análise, construção e teste. Prefira diretrizes ("perguntas críticas respondidas, resto resolvível na iteração").
22. **EVITAR** medir BDD pelo número de cenários ou de verificações automatizadas. Porque: quantidade não mede entendimento compartilhado; alta contagem costuma indicar cenários ruidosos e lentos.
23. **EVITAR** escrever cenários só depois de o código existir, por uma pessoa isolada (analista ou testador). Porque: perde-se o ganho de alinhamento; o resultado é teste com outro formato, difícil de automatizar e sem dono coletivo.
24. **EVITAR** prescrever roteiro, fluxo de telas ou sequência de operações da interface no critério. Porque: descreve implementação; o critério deve descrever o resultado de negócio.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A história é bem compreendida e de bom tamanho | Sessão curta de example mapping (cerca de 25 min) com negócio, desenvolvimento e teste | Se o grupo não consegue fechar em ~25 min: dividir a história ou adiar para o produto resolver as perguntas |
| Há muitas perguntas abertas | Adiar a história; o dono do produto resolve as dúvidas | Se são poucas e menores, prosseguir e resolvê-las durante o trabalho |
| Há muitas regras na mesma história | Dividir a história por regra ou grupo de regras (ver [13-historias-de-usuario-e-fatiamento](./13-historias-de-usuario-e-fatiamento.md)) | Se uma regra tem exemplos demais: decompor a regra |
| Regra simples e óbvia | Um critério em frase, sem cenário | Se há ambiguidade possível: um exemplo com valores |
| Regra com variações só de dados | Esquema de cenário com tabela de exemplos | Se cada variação tem contexto ou fluxo diferente: cenários separados |
| O critério menciona tela, botão ou campo | Reescrever como comportamento e mover o detalhe para a automação | Se a própria interface é o requisito (layout, acessibilidade): especificar a interface à parte, por protótipo e checklist |
| Cenário exige o mesmo contexto em quase todos | Contexto comum compartilhado, curto e relevante | Se o contexto compartilhado ficou longo ou distante: voltar a contexto por cenário |
| Requisito não funcional | Cenário com carga, métrica e limite numéricos; automatizar com ferramenta apropriada à carga | Se o valor ainda não é conhecido: registrar como pergunta ou premissa e usar exemplo de referência/protótipo (ver [05-riscos-premissas-e-incertezas](./05-riscos-premissas-e-incertezas.md)) |
| Aspecto subjetivo difícil de quantificar (usabilidade, estética) | Exemplo de referência, protótipo de baixa fidelidade, checklist acordado | Se for crítico para negócio: teste com usuários como critério de aceite explícito |
| O comportamento envolve outro sistema | Especificar o efeito na fronteira; usar dublê para o externo na automação | Contratos entre sistemas: ver [apis-e-contratos](../apis-e-contratos/) |
| Time novo na técnica | Começar pela descoberta; formular em grupo; automatizar depois | Se já maduro: descoberta com produto, formulação por desenvolvedor + testador |
| Equipe quer DoR | Diretrizes leves, permitindo sobreposição | Se há dependência de outra equipe ou fornecedor: exigi-la como condição de entrada |
| Estratégia, pirâmide e automação de teste de aceitação | Fora deste tópico: ver [testes-e-qualidade](../testes-e-qualidade/) | n/a |

> Nota (posição minoritária): parte dos praticantes de BDD, incluindo vozes importantes do próprio movimento, avalia que a notação em linguagem natural é cara de manter e prefere expressar exemplos por código com vocabulário de domínio, mantendo o ganho da conversa. Outros defendem escrever critérios Dado-Quando-Então mesmo sem automatizar, porque o retorno vem do alinhamento antecipado. A posição dominante: a descoberta em grupo é indispensável; a automação em notação textual é opcional e deve se pagar pelo valor como documentação viva.

> Nota (posição minoritária): parte da comunidade ágil trata a DoR como antipadrão por criar portões. A posição adotada aqui é conciliatória: critérios de aceite claros e perguntas críticas respondidas são desejáveis para começar; formalizá-los como checklist rígido de entrada é o risco.

## Checklist

**Ao planejar**

- [ ] O objetivo de negócio da história está escrito e é a base dos critérios.
- [ ] Participam da conversa ao menos negócio/produto, desenvolvimento e teste.
- [ ] Há um facilitador ou, no mínimo, alguém registrando tudo o que é dito em cartões ou tópicos (história, regras, exemplos, perguntas).
- [ ] Cada regra conhecida tem ao menos um exemplo concreto com valores reais; regras triviais estão marcadas como dispensáveis de exemplo.
- [ ] Os casos de borda foram perguntados: vazio, limite exato, acima/abaixo do limite, duplicado, ordem, permissão, falha de dependência.
- [ ] Perguntas sem resposta estão registradas com responsável, e a decisão de seguir ou adiar foi tomada.
- [ ] O grupo avaliou os sinais de história não pronta: muitas perguntas, muitas regras, regra com exemplos demais, sessão estourando o tempo.
- [ ] Requisitos não funcionais relevantes à história têm critério mensurável ou pergunta registrada.
- [ ] O vocabulário dos exemplos segue a linguagem ubíqua; termos novos foram para o glossário.
- [ ] A DoD está escrita e é conhecida; os critérios do item não a repetem.

**Ao revisar**

- [ ] Cada critério é binário e verificável; não contém adjetivos vagos.
- [ ] Nenhum critério prescreve interface, tecnologia ou implementação.
- [ ] Cada cenário tem um único Quando, um propósito claro no nome e um resultado coerente.
- [ ] Dado contém só o relevante; sem coleta de dados espalhada em vários passos sem necessidade.
- [ ] Então é observável por quem usa o sistema e sem efeito colateral.
- [ ] Mudar a implementação (sem mudar o comportamento) não exigiria editar o cenário.
- [ ] Não há cenários barulhentos (verificar o óbvio sem valor de documentação) nem cenários vagos demais.
- [ ] Os cenários estão agrupados por regra e cada regra tem exemplos suficientes sem excesso.
- [ ] A automação (se existir) liga cada passo a um conceito de domínio reutilizável, e falha quando o comportamento diverge.
- [ ] A especificação está versionada com o código e é revisada por produto.
- [ ] O item só é dado como pronto quando atende aos critérios de aceite *e* à DoD.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cenários com "abrir página, preencher campo, clicar botão" | Reescrever em termos de comportamento ("Quando o cliente confirma o pedido"); mover mecanismos para a camada de automação. Teste: a redação mudaria se a implementação mudasse? Se sim, reescrever. |
| Cenários escritos após o código, por uma pessoa só | Voltar à descoberta em grupo antes de implementar; usar os exemplos para validar entendimento com o negócio. |
| BDD tratado como "usar a ferramenta de cenários" / equivale a automação de teste | Retomar a conversa: descoberta e formulação precedem a automação; medir por defeitos de entendimento evitados, não por contagem de cenários. |
| Centenas de cenários, lentos e repetitivos | Podar ruído, subir o nível de abstração, tirar regras de negócio de verificação por interface, restringir esquemas com tabela a verificações rápidas. |
| Cenário que verifica várias regras juntas | Dividir em um cenário por regra/comportamento, cada um com nome que expressa o propósito. |
| Cenário com vários Quando intermediários (encadeia ações e verifica no meio) | Um comportamento por cenário; transformar o fluxo longo em preparação (Dado) mais um único Quando. |
| Passo "Dado" com conjunção ("tenho X e Y e Z") | Separar em passos atômicos encadeados; manter reuso. |
| Nomes genéricos ("cenário 1", "validação") | Nome com o propósito/regra ilustrada, em linguagem do domínio. |
| Detalhes incidentais (muitos valores irrelevantes no contexto) | Deixar só o que influencia o resultado; defaults na automação. |
| Cenários abstratos demais, sem valores | Dar números e estados concretos; aplicar a regra "precisos, realistas, completos, fáceis de entender". |
| Cenário "barulhento" que verifica o óbvio (ex.: estado vazio sem relevância) | Remover após período ou reescrever com valor de documentação. |
| Passos organizados por funcionalidade, sem reuso | Reorganizar por conceito de domínio. |
| Então que consulta tabelas internas | Verificar pela superfície pública do comportamento. |
| Passos que alteram estado dentro do Então | Verificações sem efeito colateral. |
| Critério "o sistema deve ser rápido/seguro/usável" | Quantificar com carga, métrica, limite e janela; ou transformar em pergunta/premissa. |
| "Atende a todos os critérios de aceite" na DoD | DoD com condições de incremento (revisão, integração, testes, documentação, implantação). |
| DoR com portões que exigem tudo concluído antes de iniciar | Diretrizes que permitem sobreposição; só dependências externas ficam como requisito de entrada. |
| Sessão de descoberta que vira escrita de sintaxe | Registrar em cartões; formular depois, em dupla, com revisão de produto. |
| Especificação longa e inúmeras especificações pequenas para a mesma funcionalidade | Organizar por história, área funcional ou processo de negócio; subir o nível de abstração. |
| Testes de especificação que mudam com muita frequência, ou pequena mudança de negócio altera muitos arquivos | Sinal de acoplamento à interface ou de falta de vocabulário de domínio; refatorar a especificação e a automação. |
| Cenário que presume tela de autenticação em todo caso | Presumir usuário já autenticado, salvo quando a autenticação é o foco. |
| Especificação usada como design (acoplada ao código, a tabelas ou a um fluxo de telas) | Descrever comportamento; deixar o design para o time. |

## Exemplo agnóstico

**Sessão de descoberta (cartões), história: "Como comprador, quero frete grátis acima de um valor mínimo, para concentrar compras".**

```text
HISTÓRIA   Frete grátis por valor mínimo (objetivo: aumentar valor médio do pedido)

REGRA 1    Pedido com subtotal >= limite não paga frete.
  EX  "O de 120,00 com limite 100,00": frete 0,00
  EX  "O do limite exato": subtotal 100,00: frete 0,00
  EX  "O logo abaixo": subtotal 99,99: frete cobrado conforme tabela da região

REGRA 2    O subtotal considera itens menos descontos de item; não inclui impostos nem frete.
  EX  "O do desconto que derruba abaixo": itens 105,00, desconto de item 10,00: subtotal 95,00: frete cobrado

REGRA 3    O limite vale por região de entrega.
  EX  "O da região com limite maior": região Sul, limite 150,00, subtotal 120,00: frete cobrado conforme tabela da região
  EX  "O de região sem limite definido": padrão global 100,00, subtotal 120,00: frete 0,00

PERGUNTA   Cupom de desconto de pedido entra no subtotal?   (responsável: produto; prazo: antes do início)
PERGUNTA   O que ocorre se o carrinho muda após o cálculo do frete?   (responsável: desenvolvimento)
```

**Formulação (cenários declarativos, um comportamento cada).**

```text
Funcionalidade: Frete grátis por valor mínimo
  Objetivo: concentrar compras em pedidos maiores
  Dado o limite de frete grátis da região é 100,00   (contexto de regra, compartilhado por Regra 1)

  Regra: Pedido que atinge o limite não paga frete
    Exemplo: Pedido acima do limite
      Dado um carrinho com subtotal 120,00
      Quando o comprador consulta o frete
      Então o frete é 0,00

    Exemplo: Pedido exatamente no limite
      Dado um carrinho com subtotal 100,00
      Quando o comprador consulta o frete
      Então o frete é 0,00

    Exemplo: Pedido imediatamente abaixo do limite
      Dado um carrinho com subtotal 99,99
      Quando o comprador consulta o frete
      Então o frete é o da tabela da região

  Regra: O desconto de item é descontado do subtotal
    Exemplo: Desconto de item derruba o pedido abaixo do limite
      Dado um carrinho com itens totalizando 105,00 e desconto de item de 10,00
      Quando o comprador consulta o frete
      Então o frete é o da tabela da região
```

**Esquema de cenário com tabela, para a variação de dados:**

```text
Esquema: Frete por subtotal
  Dado o limite da região é 100,00
  Quando o comprador consulta o frete de um carrinho com subtotal <subtotal>
  Então o frete é <frete>
  Exemplos:
    | subtotal | frete          |
    | 99,99    | tabela região  |
    | 100,00   | 0,00           |
    | 100,01   | 0,00           |
```

**Critério de requisito não funcional (mensurável):**

```text
Cenário: Cálculo de frete sob carga de pico
  Dado o serviço de frete no ambiente de validação com dados de produção anonimizados
  Quando 500 consultas por segundo são enviadas por 30 minutos
  Então o percentil 95 do tempo de resposta fica abaixo de 300 ms
  E a taxa de erro fica abaixo de 0,1%
```

Uso de CPU e outras métricas internas ficam em alerta de capacidade, fora do critério de aceite.

**Imperativo (evitar) × declarativo (preferir):**

```text
EVITAR
  Dado que abro a página do carrinho
  E preencho o campo "CEP" com "01000-000"
  E clico em "Calcular"
  Então vejo o texto "Frete: R$ 0,00" no bloco de resumo

PREFERIR
  Dado um carrinho com subtotal acima do limite da região
  Quando o comprador consulta o frete
  Então o frete é 0,00
```

## Referências

**Livros**

- Gojko Adzic, *Specification by Example*, Manning, 2011, cap. 2 "Key process patterns" (não aberto: citado por conhecimento consolidado; abertas só a página oficial e a introdução do capítulo com a lista de seções) — https://www.manning.com/books/specification-by-example e https://livebook.manning.com/book/specification-by-example/chapter-2 — embasa: sete padrões do processo, definição de padrão, documentação viva.
- Gojko Adzic, *Specification by Example*, resumo dos padrões em artigo do InfoQ (regras práticas: exemplos precisos, realistas, completos e fáceis de entender; automatizar sem alterar a especificação; NFRs ilustrados) — https://www.infoq.com/articles/specification-by-example-book — embasa: regras sobre exemplos precisos, testabilidade, vocabulário, verificação abaixo da interface, NFRs e abstração, e a seção de antipadrões de organização da documentação.
- Seb Rose e Gáspár Nagy, *The BDD Books: Formulation* (hoje incorporado a *Effective Behavior-Driven Development*, Manning), página oficial — https://leanpub.com/bddbooks-formulation — embasa: formulação transforma exemplos de descoberta em cenários legíveis por negócio; documentação viva; envolvimento de todos os papéis (só a página de descrição foi aberta; não o texto do livro).

**Artigos/papers**

- Dan North, "Introducing BDD" — https://dannorth.net/blog/introducing-bdd/ — embasa: origem do BDD, comportamento no lugar de teste, linguagem ubíqua, critérios de aceite como conjunto de cenários Dado-Quando-Então, valor da história.
- Matt Wynne, "Introducing Example Mapping", Cucumber Blog — https://cucumber.io/blog/bdd/example-mapping-introduction/ — embasa: cartões (história, regras, exemplos, perguntas), sessão de ~25 min, sinais de história não pronta, participantes, Gherkin fora da sessão.
- Liz Keogh, "Conversational Patterns in BDD" — https://lizkeogh.com/2011/09/22/conversational-patterns-in-bdd/ — embasa: questionamento de contexto e de resultado, BDD como conversa.
- Santos et al., "Using Behavior-Driven Development (BDD) for Non-Functional Requirements", *Software* 3(3), 2024 — https://www.mdpi.com/2674-113X/3/3/14 — embasa: NFRs de desempenho como cenários Dado-Quando-Então com carga, duração e limites numéricos (estudo de caso único, evidência qualitativa).

**Blogs**

- Mike Cohn, "Definition of Ready: What It Is and Why It's Dangerous", Mountain Goat Software — https://www.mountaingoatsoftware.com/blog/the-dangers-of-a-definition-of-ready — embasa: crítica da DoR como portão e alternativa por diretrizes.
- Paul Hammant, "BDD acceptance criteria pay for themselves multiple times" — https://paulhammant.com/2017/08/28/bdd-acceptance-criteria-pay-for-themselves-multiple-times/ — embasa: escrever critérios no formato Dado-Quando-Então mesmo sem automatizar; glossário e guia de estilo (evidência apenas experiencial).
- InfoQ, "BDD anti-patterns" (discussão com os criadores do Cucumber) — https://www.infoq.com/news/2016/09/bdd-anti-patterns — embasa: antipadrões (cenários após o código, escritos isoladamente, via interface, ruidosos, abuso de esquemas, regras misturadas, nomes ruins, detalhe incidental, vagos).

**Sites/guias de referência**

- Cucumber, "BDD" — https://cucumber.io/docs/bdd/ — embasa: três práticas (descoberta, formulação, automação), regras e exemplos, documentação verificada.
- Cucumber, "Writing better Gherkin" — https://cucumber.io/docs/bdd/better-gherkin/ — embasa: declarativo × imperativo, detalhes na automação, teste de reescrita.
- Cucumber, "Who does what?" — https://cucumber.io/docs/bdd/who-does-what/ — embasa: três amigos e seus papéis, quem escreve os cenários, passos atômicos, cenário em uma frase.
- Cucumber, "Gherkin Reference" — https://cucumber.io/docs/gherkin/reference/ — embasa: semântica de Dado/Quando/Então, regra, exemplo, contexto compartilhado, esquema com tabela de exemplos.
- Cucumber, "Anti-patterns" — https://cucumber.io/docs/guides/anti-patterns/ — embasa: passos acoplados à funcionalidade e passos com conjunção.
- Cucumber Diseases, "Smells" — https://cucumber-diseases.github.io/smells — embasa: smells em cenários (Then ausente, Given coletor de dados, When intermediário, efeito colateral em Then, passos mortos).
- Martin Fowler, "GivenWhenThen" — https://martinfowler.com/bliki/GivenWhenThen.html — embasa: Dado-Quando-Então como estilo, relação com Arrange-Act-Assert e teste em quatro fases, consultas sem efeito colateral.
- Martin Fowler, "SpecificationByExample" — https://martinfowler.com/bliki/SpecificationByExample.html — embasa: exemplos como especificação, limites (incompletude, nunca única ferramenta, não substitui comunicação).
- Agile Alliance, "Behavior Driven Development" — https://www.agilealliance.org/glossary/bdd/ — embasa: BDD como síntese de TDD e ATDD, foco em valor de negócio, linguagem comum.
- Agile Alliance, "Acceptance Testing" — https://agilealliance.org/glossary/acceptance — embasa: teste de aceitação binário, riscos de detalhes técnicos, controvérsia de custo.
- Agile Alliance, "Definition of Done" — https://www.agilealliance.org/glossary/definition-of-done/ — embasa: DoD como acordo explícito, enxuto e visível.
- Scrum Guide — https://scrumguides.org/scrum-guide.html — embasa: DoD como compromisso de qualidade do incremento; refinamento contínuo e itens prontos para seleção.
- Scrum.org, página sobre critérios de aceite e Definition of Done — https://www.scrum.org/node/12275 — embasa: níveis de pronto (história × incremento) e a armadilha de reduzir a DoD aos critérios de aceite.
