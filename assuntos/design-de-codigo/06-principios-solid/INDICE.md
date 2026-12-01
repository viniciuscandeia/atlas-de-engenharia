---
assunto: design-de-codigo
topico: 06-principios-solid
resumo: Os cinco princípios SOLID (responsabilidade única, aberto-fechado, substituição de Liskov, segregação de interfaces, inversão de dependência) com formulação precisa, regras, decisões, violações típicas, relação entre eles, aplicação fora de OO, críticas e excessos.
quando_ler: ao decidir como dividir módulos, onde criar pontos de extensão, se uma subclasse ou implementação é substituível, como dimensionar uma interface, para onde apontam as dependências, ou ao avaliar uma crítica ou um excesso de abstração em revisão de design
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/20-modularizacao-em-pacotes, design-de-codigo/22-code-smells, design-de-codigo/26-calibragem-do-design-ao-contexto, arquitetura-e-estilos]
---
# Princípios SOLID: índice para agentes

## Resumo

Os cinco princípios são heurísticas sobre a estrutura de dependências e de mudança do código, não regras de classes. Em uma linha cada:

1. **Responsabilidade única**: um módulo responde a um só ator (o grupo que pede mudanças nele). Separe o que muda por motivos diferentes e mantenha junto o que muda junto. Não é "uma coisa só" nem "um método por classe".
2. **Aberto-fechado**: o comportamento previsto como variável cresce por código novo, sem editar o código testado; o fechamento é estratégico (contra as mudanças prováveis), e o ponto de extensão se justifica por variação real, fronteira ou custo de mudar depois.
3. **Substituição de Liskov**: subtipo é comportamental. Aceita ao menos o que o supertipo aceitava, promete ao menos o que ele prometia, preserva invariantes e a evolução permitida do estado. Violação aparece como verificação de tipo e "não suportado" no cliente.
4. **Segregação de interfaces**: a interface é dimensionada pelo papel do cliente que a consome; ninguém depende de operação que não usa. Interface por classe sem cliente distinto não é segregação.
5. **Inversão de dependência**: a política não depende do detalhe; ambos dependem de abstração que **pertence à política**. A propriedade da abstração é o que inverte a direção do acoplamento. Não é injeção de dependência.

Regra de bolso: aplique cada princípio quando houver evidência de mudança divergente, de segundo cliente, de segunda variante ou de fronteira cara de mudar; antes disso mantenha o código simples. Priorize a substituição e a direção das dependências, que causam defeito e acoplamento duradouro, sobre a divisão fina de classes, que é reversível.

## Subtópicos

| Subtópico | Arquivo | Quando ler |
|---|---|---|
| Responsabilidade única | [01-responsabilidade-unica.md](./01-responsabilidade-unica.md) | Para decidir se e como dividir uma classe ou módulo, definir responsabilidade pelo ator, tratar duplicação acidental e conflitos de integração, evitar classes minúsculas |
| Aberto-fechado | [02-aberto-fechado.md](./02-aberto-fechado.md) | Para eliminar decisão repetida por tipo, escolher onde criar pontos de extensão, projetar biblioteca ou plug-ins e saber quando a extensão é especulação |
| Substituição de Liskov | [03-substituicao-de-liskov.md](./03-substituicao-de-liskov.md) | Para criar subclasse ou implementação de interface, aplicar as regras de assinatura, pré e pós-condição, invariante e histórico, e corrigir violações |
| Segregação de interfaces | [04-segregacao-de-interfaces.md](./04-segregacao-de-interfaces.md) | Para dimensionar interfaces a partir dos clientes, eliminar implementações vazias, e decidir entre interface por papel e interface-cabeçalho |
| Inversão de dependência | [05-inversao-de-dependencia.md](./05-inversao-de-dependencia.md) | Para decidir a direção de dependência entre regra de negócio e detalhe, saber de quem é a abstração e quando não inverter |
| Relação, aplicação fora de OO, críticas e excessos | [06-relacao-criticas-e-excessos.md](./06-relacao-criticas-e-excessos.md) | Para combinar os princípios, aplicá-los em estilo funcional ou sem classes, avaliar críticas (CUPID e outras) e reconhecer interfaces para tudo e classes minúsculas |

## Perguntas-chave e onde estão as respostas

| Pergunta | Resposta curta | Arquivo |
|---|---|---|
| Como definir responsabilidade sem cair em classes de um método? | Pelo ator que pede a mudança; o que muda junto fica junto | [01](./01-responsabilidade-unica.md) |
| Onde vale criar pontos de extensão e onde o aberto-fechado vira especulação? | Onde a variação é real, provável ou cruza fronteira de equipe, entrega ou volatilidade; senão código concreto e refatoração barata | [02](./02-aberto-fechado.md) |
| Que regras uma subclasse deve obedecer para ser substituível? | Argumentos contravariantes, resultado covariante, exceções contidas, pré-condição mais fraca, pós-condição mais forte, invariante e histórico preservados | [03](./03-substituicao-de-liskov.md) |
| Como dimensionar interfaces a partir de quem as consome? | Levantar clientes e operações usadas; uma interface por papel, nomeada na linguagem do cliente | [04](./04-segregacao-de-interfaces.md) |
| A quem pertence a abstração na inversão de dependência? | À política (cliente de alto nível); por isso o detalhe depende do pacote da política | [05](./05-inversao-de-dependencia.md) |
| Quais as principais críticas e quando procedem? | Vagueza, custo de abstração e fiscalização; procedem contra leitura literal e aplicação especulativa | [06](./06-relacao-criticas-e-excessos.md) |

## Fora de escopo (ver outros tópicos)

- Mecanismo de injeção de dependência, raiz de composição e contêineres: [09-injecao-de-dependencia](../09-injecao-de-dependencia.md).
- Inversão de dependência como regra de arquitetura hexagonal, limpa e em cebola, e camadas: [arquitetura-e-estilos](../../arquitetura-e-estilos/).
- Princípios de coesão e acoplamento de pacotes (agrupar o que muda junto em componentes): [20-modularizacao-em-pacotes](../20-modularizacao-em-pacotes.md); coesão e acoplamento em geral: [02-coesao-e-acoplamento](../02-coesao-e-acoplamento.md).
- Pré-condições, pós-condições e invariantes como técnica geral de projeto: [07-contratos-invariantes-e-modelagem-com-tipos](../07-contratos-invariantes-e-modelagem-com-tipos.md).
- Herança, composição e polimorfismo como fundamentos: [05-fundamentos-de-orientacao-a-objetos](../05-fundamentos-de-orientacao-a-objetos.md).
- Quanto design aplicar a cada contexto: [26-calibragem-do-design-ao-contexto](../26-calibragem-do-design-ao-contexto.md); sinais de problema no código: [22-code-smells](../22-code-smells.md).
- Contratos de API entre serviços e sua evolução: [apis-e-contratos](../../apis-e-contratos/).
