---
assunto: "design-de-codigo"
topico: "10-padroes-de-projeto-gof"
resumo: "O catálogo clássico de vinte e três padrões de projeto e seu uso criterioso: natureza do padrão, criacionais, estruturais e comportamentais, distinção entre padrões parecidos, absorção por recursos de linguagem, o problema da instância única global e a refatoração para padrões como antídoto ao uso excessivo."
quando_ler: "ao pensar em aplicar um padrão do catálogo, ao escolher entre padrões parecidos, ao revisar código com padrões, ao decidir se a linguagem já oferece o recurso, ao enfrentar acesso global a uma instância compartilhada, ou ao suspeitar de excesso de padrões"
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/26-calibragem-do-design-ao-contexto, arquitetura-e-estilos]
---
# Padrões de projeto GoF

## Resumo

Um padrão de projeto descreve uma solução recorrente para um problema recorrente, num contexto delimitado, equilibrando *forças* em conflito e registrando as consequências. O catálogo clássico traz vinte e três padrões orientados a objetos em três categorias (criacionais, estruturais, comportamentais), sustentados por dois princípios: programar para interface e preferir composição a herança. O catálogo vale como vocabulário compartilhado e registro de consequências, e custa indireção, tipos extras e aprendizado. Por isso o uso criterioso segue quatro ideias: partir da força real e não do nome; distinguir padrões parecidos pela intenção, não pelo diagrama; verificar antes se a linguagem já oferece o recurso (função de primeira classe, tipo soma, módulo, iteração embutida, valores imutáveis), o que encolhe ou elimina parte do catálogo; e chegar ao padrão por refatoração, a partir da forma mais simples, removendo-o quando deixa de se pagar. A instância única com acesso global é hoje o caso mais criticado e tem alternativas claras.

## Perguntas-chave

| Pergunta | Resposta curta | Onde |
|---|---|---|
| Que problema cada padrão resolve e que forças justificam seu custo? | Cada padrão tem intenção, aplicabilidade e consequências; o custo (indireção, classes, fluxo menos linear) só compensa com variação real, mudança repetida em vários pontos ou fronteira que protege algo instável | [01](./01-natureza-do-padrao-e-catalogo.md), [02](./02-padroes-criacionais.md), [03](./03-padroes-estruturais.md), [04](./04-comportamentais-algoritmo-estado-e-comando.md), [05](./05-comportamentais-colaboracao-e-travessia.md) |
| Como distinguir estratégia × estado, decorador × proxy, adaptador × fachada? | Pela intenção e por quatro eixos: o que muda na interface, quem controla a troca, quantos colaboradores, o que o colaborador sabe. Estratégia: o cliente escolhe; estado: as transições fazem parte do comportamento. Adaptador converte; decorador acrescenta; proxy controla; fachada simplifica | [06](./06-distincao-entre-padroes-parecidos.md) |
| Quais padrões se tornam triviais com funções de primeira classe e tipos algébricos? | Strategy, Command, Template Method, observador e Iterator interno viram função; Visitor e Interpreter viram tipo soma com casamento; Facade vira módulo; Abstract Factory e Factory Method simplificam com tipos como valores; Prototype e Memento ganham de valores imutáveis | [07](./07-padroes-e-recursos-de-linguagem.md) |
| Por que a instância única global é problemática e quais as alternativas? | É estado global encapsulado, com acoplamento oculto, teste difícil, risco de concorrência e duas responsabilidades. Alternativas: passar a dependência, injeção com instância criada na raiz de composição, dissolver o gerenciador, módulo | [08](./08-instancia-unica-global-e-alternativas.md) |
| Como chegar a um padrão por refatoração em vez de aplicá-lo de antemão? | Teste de caracterização, forma mais simples primeiro, passos pequenos do sintoma ao padrão, escolha fora do contexto, e remoção se a variação não crescer | [09](./09-refatoracao-para-padroes-e-uso-excessivo.md) |
| Que sinais indicam uso excessivo de padrões? | Muitos padrões em poucas linhas, interfaces de implementação única, camadas que só repassam, fluxo que exige abrir muitos arquivos, mudança fácil só na direção prevista, padrão justificado por "boa prática" | [09](./09-refatoracao-para-padroes-e-uso-excessivo.md) |

## Regras-núcleo

1. **DEVE** partir do problema e das forças, escrevendo a força concreta que justifica o padrão, e não do nome do padrão. Porque: padrão sem força é custo sem benefício. Ver [01](./01-natureza-do-padrao-e-catalogo.md), [09](./09-refatoracao-para-padroes-e-uso-excessivo.md).
2. **DEVE** começar pela implementação mais simples (condicional, função, construtor) e introduzir o padrão quando a variação ou a duplicação reais aparecem, refatorando em passos com testes. Porque: o padrão antecipado é palpite, e removê-lo custa mais que introduzi-lo. Ver [09](./09-refatoracao-para-padroes-e-uso-excessivo.md).
3. **DEVE** distinguir padrões de estrutura parecida pela intenção, e nomear a classe pelo padrão que ela implementa de fato. Porque: o nome comunica o problema ao leitor. Ver [06](./06-distincao-entre-padroes-parecidos.md).
4. **DEVE** verificar o recurso equivalente da linguagem antes de implementar o padrão com classes (função como parâmetro, tipo soma com casamento exaustivo, módulo, iteração embutida, valores imutáveis). Porque: o molde de classes é o que a linguagem moderna elimina. Ver [07](./07-padroes-e-recursos-de-linguagem.md).
5. **DEVE** passar dependências explicitamente e decidir a unicidade de uma instância na raiz de composição, nunca por acesso estático global na classe. Porque: o acesso global esconde dependências, impede o teste e propaga a restrição. Ver [08](./08-instancia-unica-global-e-alternativas.md), [09](../09-injecao-de-dependencia.md).
6. **DEVERIA** usar Decorator, Proxy, Adapter e Facade segundo o que o invólucro faz (acrescenta, controla, converte, simplifica), mantendo o contrato do envolvido em Decorator e Proxy. Porque: a substituição transparente é a razão de ser desses padrões. Ver [03](./03-padroes-estruturais.md).
7. **DEVERIA** escolher entre soma/Visitor e polimorfismo comum pelo eixo que cresce (operações ou casos), e entre Strategy e Template Method por variar em tempo de execução ou por herança. Porque: cada forma torna barato um eixo e caro o outro. Ver [04](./04-comportamentais-algoritmo-estado-e-comando.md), [05](./05-comportamentais-colaboracao-e-travessia.md).
8. **DEVERIA** definir, em Observer, o ciclo de vida das inscrições e tratar a notificação como síncrona. Porque: assinante esquecido vaza memória e assinante lento bloqueia o publicador. Ver [05](./05-comportamentais-colaboracao-e-travessia.md).
9. **EVITAR** padrão sem variação real, interface de implementação única sem fronteira, camadas que só repassam e a contagem de padrões como medida de qualidade. Porque: são os sinais de uso excessivo, com custo de leitura e de mudança. Ver [09](./09-refatoracao-para-padroes-e-uso-excessivo.md).

## Subtópicos

| Subtópico | Arquivo | Quando ler |
|---|---|---|
| Natureza do padrão e catálogo | [01-natureza-do-padrao-e-catalogo.md](./01-natureza-do-padrao-e-catalogo.md) | Para fixar o que é um padrão (problema, contexto, forças, consequências), ver o mapa dos 23 padrões e decidir se vale pagar o custo |
| Padrões criacionais | [02-padroes-criacionais.md](./02-padroes-criacionais.md) | Para escolher entre Factory Method, Abstract Factory, Builder e Prototype, ou entre eles e a criação simples |
| Padrões estruturais | [03-padroes-estruturais.md](./03-padroes-estruturais.md) | Para usar Adapter, Bridge, Composite, Decorator, Facade, Flyweight e Proxy, ou revisar invólucros e camadas |
| Comportamentais: algoritmo, estado e comando | [04-comportamentais-algoritmo-estado-e-comando.md](./04-comportamentais-algoritmo-estado-e-comando.md) | Para substituir condicionais por Strategy ou State, fixar processos com Template Method, enfileirar e desfazer com Command e Memento |
| Comportamentais: colaboração e travessia | [05-comportamentais-colaboracao-e-travessia.md](./05-comportamentais-colaboracao-e-travessia.md) | Para desacoplar com Observer, Mediator ou Chain of Responsibility, percorrer com Iterator, e operar sobre estruturas com Visitor ou Interpreter |
| Distinção entre padrões parecidos | [06-distincao-entre-padroes-parecidos.md](./06-distincao-entre-padroes-parecidos.md) | Para escolher entre dois padrões de estrutura semelhante e validar o nome dado a uma classe |
| Padrões e recursos de linguagem | [07-padroes-e-recursos-de-linguagem.md](./07-padroes-e-recursos-de-linguagem.md) | Para saber que padrões a linguagem absorve (função, soma, módulo, iteração, imutabilidade) e o que ainda vale |
| Instância única global e alternativas | [08-instancia-unica-global-e-alternativas.md](./08-instancia-unica-global-e-alternativas.md) | Para evitar ou remover Singleton, compartilhar recursos únicos e tornar testável o código com acesso global |
| Refatoração para padrões e uso excessivo | [09-refatoracao-para-padroes-e-uso-excessivo.md](./09-refatoracao-para-padroes-e-uso-excessivo.md) | Para decidir se o padrão entra agora ou depois, mapear sintoma a padrão e detectar excesso |

## Catálogo rápido: padrão, categoria e onde ler

| Categoria | Padrões | Arquivo |
|---|---|---|
| Criacional | Factory Method, Abstract Factory, Builder, Prototype | [02](./02-padroes-criacionais.md) |
| Criacional | Singleton | [08](./08-instancia-unica-global-e-alternativas.md) |
| Estrutural | Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy | [03](./03-padroes-estruturais.md) |
| Comportamental | Strategy, State, Template Method, Command, Memento | [04](./04-comportamentais-algoritmo-estado-e-comando.md) |
| Comportamental | Observer, Mediator, Chain of Responsibility, Iterator, Visitor, Interpreter | [05](./05-comportamentais-colaboracao-e-travessia.md) |

## Fora de escopo (ver outros tópicos)

- Padrões arquiteturais e de apresentação: [arquitetura e estilos](../../arquitetura-e-estilos/).
- Padrões de acesso a dados no código (registro ativo, mapeador de dados, gateways): [17-padroes-de-mapeamento-objeto-relacional-no-codigo](../17-padroes-de-mapeamento-objeto-relacional-no-codigo.md); Repository: [18-repository](../18-repository.md); Unit of Work e transações no código: [19-unidade-de-trabalho-e-fronteira-transacional](../19-unidade-de-trabalho-e-fronteira-transacional.md).
- Padrões de integração empresarial: [integração e legado](../../integracao-e-legado/).
- Padrões de concorrência e máquinas de estado explícitas como técnica: [concorrência e estado](../../concorrencia-e-estado/).
- Padrões de resiliência (tentativa, disjuntor, isolamento): [resiliência e tolerância a falhas](../../resiliencia-e-tolerancia-a-falhas/).
- Injeção de dependência e inversão de controle: [09-injecao-de-dependencia](../09-injecao-de-dependencia.md).
- Fundamentos de orientação a objetos e SOLID: [05](../05-fundamentos-de-orientacao-a-objetos.md), [06](../06-principios-solid/INDICE.md). Estilo funcional e imutabilidade: [08](../08-paradigma-funcional-e-imutabilidade/INDICE.md).
- Sintomas de código e mecânica de refatoração: [22-code-smells](../22-code-smells.md), [23-refatoracao](../23-refatoracao/INDICE.md), [24-codigo-legado-e-costuras](../24-codigo-legado-e-costuras.md). Calibragem do design ao contexto: [26-calibragem-do-design-ao-contexto](../26-calibragem-do-design-ao-contexto.md).
