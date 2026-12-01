---
assunto: "design-de-codigo"
topico: "08-paradigma-funcional-e-imutabilidade"
resumo: "Técnicas do estilo funcional aplicáveis a qualquer linguagem: funções puras, imutabilidade e estruturas persistentes, funções de ordem superior e composição, tipos soma e ausência de valor, núcleo funcional com casca imperativa, e a relação com orientação a objetos, com adoção e armadilhas."
quando_ler: "ao separar lógica de negócio de efeitos, ao tornar tipos imutáveis, ao substituir laços e nulos por transformações e tipos opcionais, ao escolher entre soma com funções e hierarquia com métodos, ou ao decidir quanto do estilo funcional adotar em uma equipe"
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/12-entidades-e-objetos-de-valor, testes-e-qualidade, concorrencia-e-estado, erros-e-validacao]
---
# Paradigma funcional e imutabilidade

## Resumo

O estilo funcional atua sobre três fontes de complexidade: estado mutável compartilhado, entradas e saídas escondidas, e iteração manual. As respostas são funções puras (resultado só dos argumentos, sem efeito observável), valores imutáveis (atualização devolve outro valor, com compartilhamento estrutural para ficar barato), composição de funções pequenas e um desenho em que a lógica de decisão é pura e os efeitos ficam numa casca fina. O estilo é uma caixa de ferramentas, não uma religião: convive com orientação a objetos, e a medida do que adotar é o retorno em teste, raciocínio e concorrência contra o custo de aprendizado, de legibilidade e de desempenho para a equipe.

| Pergunta | Resposta curta | Onde |
|---|---|---|
| O que é função pura e que garantias dá? | Mesmo argumento, mesmo resultado, sem efeito observável; dá teste sem simulação, cache, reordenação e paralelismo | [01](./01-funcoes-puras-e-efeitos.md) |
| Como adotar imutabilidade em base imperativa e qual o custo? | Pelas bordas: mensagens, valores e novos tipos; profundidade real; mutação local contida; custo constante maior, medir | [02](./02-imutabilidade-e-estruturas-persistentes.md) |
| Como estruturas persistentes tornam a imutabilidade viável? | Compartilhamento estrutural: a nova versão reaproveita o que não mudou e copia só o caminho alterado (árvores de alta ramificação, listas) | [02](./02-imutabilidade-e-estruturas-persistentes.md) |
| Como separar decisão de efeito? | Núcleo puro devolve a decisão como valor; casca lê, chama o núcleo e executa; sanduíche impuro, puro, impuro | [05](./05-nucleo-funcional-e-casca-imperativa.md) |
| Quais abstrações funcionais valem o custo para uma equipe comum? | Funções puras, valores imutáveis, mapear/filtrar/dobrar, soma com casamento exaustivo, tipo opcional; o resto só com necessidade comprovada | [03](./03-funcoes-de-ordem-superior-composicao-e-colecoes.md), [04](./04-tipos-algebricos-ausencia-de-valor-e-encadeamento.md), [06](./06-funcional-e-oo-adocao-e-armadilhas.md) |
| Quando o estilo funcional é mais adequado que o orientado a objetos e vice-versa? | Operações crescem e casos são estáveis: soma e funções. Casos crescem e operações são estáveis: interface e classes. Estado com invariantes: objeto encapsulado. Prática dominante: híbrido | [06](./06-funcional-e-oo-adocao-e-armadilhas.md) |

## Regras-núcleo

1. **DEVE** fazer a lógica de decisão receber todos os dados como parâmetros e devolver a decisão como valor, deixando leitura e gravação para uma casca fina. Porque: é o que permite testar a regra com valores, sem simulação. Ver [01](./01-funcoes-puras-e-efeitos.md), [05](./05-nucleo-funcional-e-casca-imperativa.md).
2. **DEVE** tornar imutáveis, por padrão, valores de domínio, mensagens, eventos e dados que cruzam fronteira, com imutabilidade profunda. Porque: valor que não muda é compartilhável sem cópia defensiva e sem sincronização. Ver [02](./02-imutabilidade-e-estruturas-persistentes.md).
3. **DEVE** conter a mutação local (não devolvida, não guardada, não capturada) e medir antes de trocar estrutura imutável por mutável. Porque: o benefício está na fronteira, e o gargalo costuma estar em outro lugar. Ver [02](./02-imutabilidade-e-estruturas-persistentes.md).
4. **DEVE** manter funções passadas a mapear, filtrar e dobrar puras, e nomear as que carregam regra. Porque: pureza e nome tornam a operação reordenável, testável e legível. Ver [03](./03-funcoes-de-ordem-superior-composicao-e-colecoes.md).
5. **DEVE** representar "um entre vários" com tipo soma e casar todos os casos sem curinga, e representar ausência no tipo em vez de nulo. Porque: o compilador aponta cada ponto a revisar quando um caso é acrescentado. Ver [04](./04-tipos-algebricos-ausencia-de-valor-e-encadeamento.md).
6. **DEVERIA** decidir soma com funções ou hierarquia com métodos pelo que cresce mais rápido (operações ou variantes), e usar objetos encapsulados onde há estado com invariantes. Porque: cada estilo torna barato um eixo de extensão e caro o outro. Ver [06](./06-funcional-e-oo-adocao-e-armadilhas.md).
7. **DEVERIA** adotar em trilha curta, pelo que dá mais retorno com menos ensino, e exigir caso concreto para abstrações gerais. Porque: o custo de aprendizado recai sobre toda a equipe. Ver [06](./06-funcional-e-oo-adocao-e-armadilhas.md).
8. **EVITAR** reescrever código estável por estilo, purificar efeitos por natureza e deixar módulos pela metade, mutáveis e imutáveis, sem fronteira. Porque: custo e risco sem retorno, ou o pior de dois regimes. Ver [06](./06-funcional-e-oo-adocao-e-armadilhas.md).

## Subtópicos

| Subtópico | Arquivo | Quando ler |
|---|---|---|
| Funções puras e efeitos | [01-funcoes-puras-e-efeitos.md](./01-funcoes-puras-e-efeitos.md) | Para classificar código em dado, cálculo e ação, remover entradas e saídas implícitas e explicar as garantias da pureza |
| Imutabilidade e estruturas persistentes | [02-imutabilidade-e-estruturas-persistentes.md](./02-imutabilidade-e-estruturas-persistentes.md) | Para decidir o que é imutável, adotar em base existente, avaliar custo de cópia e aceitar mutação local |
| Funções de ordem superior, composição e coleções | [03-funcoes-de-ordem-superior-composicao-e-colecoes.md](./03-funcoes-de-ordem-superior-composicao-e-colecoes.md) | Para trocar laços por transformações, compor estágios, ordenar parâmetros para aplicação parcial e julgar legibilidade de cadeias |
| Tipos algébricos, ausência de valor e encadeamento | [04-tipos-algebricos-ausencia-de-valor-e-encadeamento.md](./04-tipos-algebricos-ausencia-de-valor-e-encadeamento.md) | Para usar soma e casamento exaustivo, tipo opcional, mapear e encadear, e decidir quais abstrações ensinar |
| Núcleo funcional, casca imperativa | [05-nucleo-funcional-e-casca-imperativa.md](./05-nucleo-funcional-e-casca-imperativa.md) | Para estruturar casos de uso em ler, decidir e aplicar, localizar o estado e testar sem simulação |
| Funcional × orientado a objetos, adoção e armadilhas | [06-funcional-e-oo-adocao-e-armadilhas.md](./06-funcional-e-oo-adocao-e-armadilhas.md) | Para escolher soma ou hierarquia, planejar a adoção em equipe e revisar excesso de abstração, desempenho e legibilidade |

## Fora de escopo (ver outros tópicos)

- Modelos de concorrência e primitivas de sincronização: [concorrencia-e-estado](../../concorrencia-e-estado/).
- Exceções × tipos resultado como política de erros: [erros-e-validacao](../../erros-e-validacao/).
- Modelagem de domínio com tipos e estados irrepresentáveis: [07-contratos-invariantes-e-modelagem-com-tipos](../07-contratos-invariantes-e-modelagem-com-tipos.md).
- Event sourcing e fluxos de eventos como estilo: [arquitetura-e-estilos](../../arquitetura-e-estilos/).
- Infraestrutura imutável: [infraestrutura-e-runtime](../../infraestrutura-e-runtime/).
- Processamento de streams de dados: [engenharia-de-dados-e-analitica](../../engenharia-de-dados-e-analitica/).
- Fundamentos de orientação a objetos e SOLID: [05](../05-fundamentos-de-orientacao-a-objetos.md), [06](../06-principios-solid/INDICE.md). Injeção de dependência: [09](../09-injecao-de-dependencia.md).
