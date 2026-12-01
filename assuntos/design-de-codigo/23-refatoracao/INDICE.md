---
assunto: "design-de-codigo"
topico: "23-refatoracao"
resumo: "Refatoração como disciplina: definição estrita (mudar estrutura sem mudar comportamento observável), passos pequenos com verificação, quando refatorar e quando não, catálogo por grupo com mecânica, ferramentas e separação no histórico, mudanças de grande porte dentro da base e a escolha entre refatorar e reescrever."
quando_ler: "ao decidir se e quando arrumar um código antes de mudá-lo, ao planejar a sequência de passos de uma reestruturação, ao escolher a refatoração certa para um sintoma, ao trocar um fornecedor ou interface usado em muitos pontos, ou ao ouvir a proposta de reescrever"
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/06-principios-solid, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/22-code-smells, design-de-codigo/24-codigo-legado-e-costuras, design-de-codigo/25-metricas-e-analise-estatica-de-codigo, design-de-codigo/26-calibragem-do-design-ao-contexto, testes-e-qualidade, entrega-continua, decisoes-e-documentacao, integracao-e-legado]
---
# Refatoração

## Resumo

Refatoração é uma mudança na estrutura interna do código que o torna mais fácil de entender e mais barato de modificar, sem alterar o comportamento observável. Feita em passos pequenos, cada um verificado por testes e terminando em estado verde, é a ferramenta cotidiana que mantém o código mudável. Acontece no fluxo de trabalho (preparando uma mudança, ao entender código, ao passar por uma área feia, no passo de refatoração do ciclo de testes), não como projeto à parte. O catálogo de refatorações associa sintomas (code smells) a transformações com mecânica conhecida. Mudanças grandes usam coexistência (mudança paralela, abstração de ramificação, método Mikado) para que o sistema continue entregável. Estrutura e comportamento mudam em commits ou pedidos distintos. Reescrever é exceção, e restrita a trechos com comportamento especificado por testes.

## Perguntas-chave e respostas curtas

| Pergunta | Resposta curta | Onde |
|---|---|---|
| O que distingue refatoração de qualquer outra alteração de código? | Preserva o comportamento observável e mantém o sistema funcionando; muda só a estrutura. Alteração que muda resultado, erro ou efeito, ou que quebra o sistema por dias, não é refatoração | [01](./01-definicao-e-passos-seguros.md) |
| Em que momentos do trabalho diário a refatoração deve acontecer? | Antes da mudança que ficou difícil (preparatória), ao entender código (compreensão), ao passar por área incômoda (oportunista), no passo de refatoração do ciclo de testes; planejada e de longo prazo como exceção | [02](./02-quando-refatorar-e-quando-nao.md) |
| Como executar uma refatoração em passos seguros e reversíveis? | Testes verdes antes; um passo pequeno por vez; testes a cada passo; commit a cada verde; reverter ao verde se o vermelho passar de poucos minutos | [01](./01-definicao-e-passos-seguros.md) |
| Qual refatoração aplicar a cada sintoma, e como? | Catálogo por grupo (compor funções, mover responsabilidades, organizar dados, simplificar condicionais, reorganizar interfaces, lidar com herança) com motivação e mecânica | [03](./03-catalogo-compor-mover-e-organizar-dados.md), [04](./04-catalogo-condicionais-interfaces-e-heranca.md) |
| Ferramenta ou edição manual? | Ferramenta para passos mecânicos, com testes e conferência depois; manual em passos pequenos para o resto; na prática, a maior parte é manual | [05](./05-ferramentas-e-separacao-no-historico.md) |
| Por que separar alterações estruturais das comportamentais? | Revisão, reversão e diagnóstico diferem; misturar retarda a revisão, deixa ambígua a causa de regressão e prende uma à outra na reversão | [05](./05-ferramentas-e-separacao-no-historico.md) |
| Como conduzir uma mudança estrutural grande sem interromper as entregas? | Ponto de coexistência: mudança paralela (expandir, migrar, contrair), abstração de ramificação, método Mikado; integrar cada etapa | [06](./06-mudancas-de-grande-porte-no-codigo.md) |
| Quando reescrever é melhor do que refatorar? | Trechos pequenos, delimitados e com comportamento fixado por testes, ou plataforma sem suporte; reescrita total de produto em uso é a opção mais arriscada | [07](./07-refatorar-ou-reescrever-e-descontrole.md) |
| Como saber que a refatoração saiu do controle? | Vermelho prolongado, escopo crescente, testes editados, mistura de tipos de mudança, ramificação longa, ausência de objetivo escrito | [07](./07-refatorar-ou-reescrever-e-descontrole.md) |

## Regras-núcleo

1. **DEVE** ter testes verdes antes e rodá-los depois de cada passo; sem rede, crie costuras e testes de caracterização primeiro. Porque: o estado verde é o único critério de preservação de comportamento e o ponto de retorno. Ver [01](./01-definicao-e-passos-seguros.md), [24](../24-codigo-legado-e-costuras.md).
2. **DEVE** usar um chapéu por vez: refatorar sem alterar comportamento, ou acrescentar comportamento sem reestruturar. Porque: misturar impede localizar falhas e reverter por partes. Ver [01](./01-definicao-e-passos-seguros.md), [05](./05-ferramentas-e-separacao-no-historico.md).
3. **DEVE** reverter ao último verde e refatiar quando o vermelho passar de poucos minutos. Porque: o custo de consertar um passo grande demais supera o de refazê-lo em passos menores. Ver [01](./01-definicao-e-passos-seguros.md).
4. **DEVE** isolar mudanças estruturais das comportamentais em commits distintos, de preferência em pedidos distintos, e rotular o tipo. Porque: perfis de risco, revisão e reversão diferentes. Ver [05](./05-ferramentas-e-separacao-no-historico.md).
5. **DEVE** manter o sistema entregável a cada etapa de uma mudança grande, com coexistência entre o antigo e o novo, e concluir a remoção do antigo. Porque: é o que distingue refatoração de reescrita demorada; duas formas de fazer a mesma coisa são pior que o ponto de partida. Ver [06](./06-mudancas-de-grande-porte-no-codigo.md).
6. **DEVERIA** refatorar de forma oportunista (preparatória, de compreensão, pega-lixo) e tratar a refatoração planejada como exceção. Porque: pequenas melhorias diárias mantêm a base saudável; projetos de limpeza são cortados sob prazo. Ver [02](./02-quando-refatorar-e-quando-nao.md).
7. **DEVERIA** escolher a refatoração pelo sintoma e pelo objetivo estrutural, e usar a inversa quando a estrutura criada não paga o custo. Porque: refatoração é meio, não fim. Ver [03](./03-catalogo-compor-mover-e-organizar-dados.md), [04](./04-catalogo-condicionais-interfaces-e-heranca.md).
8. **DEVERIA** aplicar a regra de três antes de extrair abstração de duplicação. Porque: com dois casos, a forma comum é palpite. Ver [02](./02-quando-refatorar-e-quando-nao.md).
9. **EVITAR** reescrever por desconforto de ler código alheio; reescrever só trechos com comportamento fixado por testes. Porque: a reescrita total descarta conhecimento embutido e paralisa a evolução. Ver [07](./07-refatorar-ou-reescrever-e-descontrole.md).
10. **EVITAR** ramificações longas, abstrações especulativas e escopo sem objetivo escrito numa refatoração. Porque: são as três origens mais comuns do descontrole. Ver [06](./06-mudancas-de-grande-porte-no-codigo.md), [07](./07-refatorar-ou-reescrever-e-descontrole.md).

## Subtópicos

| Subtópico | Arquivo | Quando ler |
|---|---|---|
| Definição e passos seguros | [01-definicao-e-passos-seguros.md](./01-definicao-e-passos-seguros.md) | Para decidir se uma alteração é refatoração, sequenciar passos, e reagir a teste vermelho no meio do caminho |
| Quando refatorar e quando não | [02-quando-refatorar-e-quando-nao.md](./02-quando-refatorar-e-quando-nao.md) | Para decidir se uma arrumação entra na mudança atual, aplicar a regra de três e resistir ao buraco de coelho |
| Catálogo: compor funções, mover responsabilidades e organizar dados | [03-catalogo-compor-mover-e-organizar-dados.md](./03-catalogo-compor-mover-e-organizar-dados.md) | Para quebrar função longa, mover comportamento para os dados, dividir classes, encapsular coleções e trocar primitivos por tipos |
| Catálogo: condicionais, interfaces e herança | [04-catalogo-condicionais-interfaces-e-heranca.md](./04-catalogo-condicionais-interfaces-e-heranca.md) | Para achatar condicionais, trocar condicional por polimorfismo, mudar assinaturas com migração e lidar com herança |
| Ferramentas e separação no histórico | [05-ferramentas-e-separacao-no-historico.md](./05-ferramentas-e-separacao-no-historico.md) | Para escolher entre ferramenta e edição manual e preparar commits e pedidos de integração de refatoração |
| Mudanças de grande porte dentro da base | [06-mudancas-de-grande-porte-no-codigo.md](./06-mudancas-de-grande-porte-no-codigo.md) | Para trocar fornecedor ou interface usada em muitos pontos sem interromper entregas |
| Refatorar ou reescrever, e descontrole | [07-refatorar-ou-reescrever-e-descontrole.md](./07-refatorar-ou-reescrever-e-descontrole.md) | Para avaliar proposta de reescrita e reconhecer refatoração fora de controle |

## Fora de escopo (ver outros tópicos)

- Débito técnico e negociação com o negócio: [decisoes-e-documentacao](../../decisoes-e-documentacao/).
- TDD e estratégia de testes que sustentam a refatoração: [testes-e-qualidade](../../testes-e-qualidade/).
- Strangler fig e migração de sistemas legados: [integracao-e-legado](../../integracao-e-legado/).
- Decomposição de monolito em serviços: [arquitetura-e-estilos](../../arquitetura-e-estilos/).
- Refatoração de esquema de banco e expansão e contração de dados: [banco-de-dados: migrations](../../banco-de-dados/15-migrations-de-schema.md).
- Chaves de funcionalidade e desenvolvimento em tronco único: [entrega-continua](../../entrega-continua/).
- Trabalho com código sem testes (costuras, testes de caracterização): [24](../24-codigo-legado-e-costuras.md).
- Sintomas que indicam a refatoração: [22](../22-code-smells.md). Refatoração em direção a padrões: [10/09](../10-padroes-de-projeto-gof/09-refatoracao-para-padroes-e-uso-excessivo.md).
