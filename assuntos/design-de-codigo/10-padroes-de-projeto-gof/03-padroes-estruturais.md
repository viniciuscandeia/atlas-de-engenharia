---
assunto: "design-de-codigo"
topico: "10-padroes-de-projeto-gof/03-padroes-estruturais"
resumo: "Adapter, Bridge, Composite, Decorator, Facade, Flyweight e Proxy: intenção, estrutura, variações, consequências e confusões, com o critério de escolha entre os que se parecem (todos delegam a um colaborador)."
quando_ler: "ao integrar uma interface incompatível, ao evitar explosão de subclasses em duas dimensões, ao modelar árvores, ao acrescentar comportamento sem herança, ao esconder um subsistema complexo, ao reduzir memória com muitos objetos parecidos ou ao controlar acesso a um objeto"
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/20-modularizacao-em-pacotes, design-de-codigo/21-design-de-interfaces-de-modulos-e-bibliotecas, design-de-codigo/10-padroes-de-projeto-gof/06-distincao-entre-padroes-parecidos, design-de-codigo/10-padroes-de-projeto-gof/07-padroes-e-recursos-de-linguagem, integracao-e-legado, resiliencia-e-tolerancia-a-falhas]
---
# Padrões estruturais

Padrões estruturais descrevem como compor objetos e classes em estruturas maiores. Quase todos usam o mesmo mecanismo: um objeto guarda uma referência a outro e delega a ele. A diferença está na *intenção*: o que o invólucro muda (interface, comportamento, acesso, custo) e quem controla o ciclo de vida. A tabela comparativa está em [06](./06-distincao-entre-padroes-parecidos.md). Adaptadores de integração entre sistemas (corporativos, mensageria, legado) são tema de [integração e legado](../../integracao-e-legado/); proxies de resiliência (tentativa, disjuntor) pertencem a [resiliência e tolerância a falhas](../../resiliencia-e-tolerancia-a-falhas/).

## Conceitos

**Adapter (adaptador, também "wrapper").**

- *Intenção*: fazer um objeto de interface incompatível trabalhar com o código cliente, traduzindo chamadas e dados entre os dois lados.
- *Estrutura*: Cliente depende de uma interface de cliente; o Adaptador a implementa, guarda o serviço (adaptado) e traduz. Variante de objeto (composição, aplicável em qualquer linguagem) e variante de classe (herança múltipla, só onde existe). Alguns adaptadores são bidirecionais.
- *Usos*: classe legada ou de terceiros que não se pode ou não se deve alterar; camada intermediária que isola o código de uma interface externa desajeitada; reuso de várias subclasses que carecem de uma função comum.
- *Consequências*: separa conversão de lógica de negócio e permite trocar o adaptado sem tocar no cliente. Custo: mais uma interface e classe; às vezes é mais simples alterar a classe original.
- *Confusões*: muda a interface (Proxy mantém; Decorator mantém ou amplia). Costuma envolver um único objeto (Facade cobre um subsistema). É aplicado a algo que já existe; Bridge é projetado de antemão.

**Bridge (ponte).**

- *Intenção*: dividir uma classe, ou um conjunto de classes muito relacionadas, em duas hierarquias independentes, *abstração* (lógica de alto nível) e *implementação* (operações primitivas), ligadas por composição.
- *Problema típico*: estender uma classe em duas dimensões independentes por herança (forma e cor) gera produto cartesiano de subclasses. A ponte extrai uma dimensão para uma hierarquia própria; a classe original guarda uma referência a ela e delega.
- *Estrutura*: Abstração (guarda a referência à implementação), Abstrações refinadas, Implementação (interface), Implementações concretas, Cliente que as liga, em geral pelo construtor.
- *Usos*: classe monolítica com variantes de funcionalidade (por exemplo, vários servidores de banco); duas dimensões ortogonais de extensão; troca de implementação em tempo de execução.
- *Consequências*: independência entre as duas hierarquias, cliente fala com a abstração. Custo: sobrecarga desnecessária se a classe é muito coesa.
- *Confusões*: "abstração" e "implementação" aqui não são interface e classe da linguagem; são camada de controle e camada de plataforma. Estruturalmente parecido com Strategy e State; a diferença é de intenção (projetado de antemão para evoluir em dois eixos).

**Composite (composto).**

- *Intenção*: organizar objetos em árvore para que cliente trate folha e contêiner pela mesma interface.
- *Estrutura*: Componente (interface comum), Folha (faz o trabalho), Contêiner/Composto (guarda filhos do tipo Componente, delega e combina resultados), Cliente.
- *Usos*: o modelo central é uma árvore (pedido com itens e caixas de itens, menus, diretórios, expressões); o cliente não deve diferenciar simples de composto.
- *Consequências*: recursão faz o trabalho de percorrer; novos tipos de elemento sem tocar no cliente. Custo: interface comum difícil quando as classes diferem muito; colocar `adicionar`/`remover` na interface comum obriga folhas a implementar operações sem sentido (tensão com a segregação de interfaces); alternativa é declarar as operações de gestão apenas no contêiner e aceitar o custo de o cliente distinguir.
- *Confusões*: Decorator tem estrutura parecida (composição recursiva), mas envolve um só filho e *acrescenta* responsabilidade; Composite tem muitos filhos e *combina* resultados. Os dois combinam: decorar um nó de uma árvore composta. Visitor percorre a árvore; Iterator a percorre linearmente; Builder a constrói; Flyweight pode compartilhar folhas.

**Decorator (decorador).**

- *Intenção*: acrescentar comportamento a um objeto envolvendo-o em outro que implementa a mesma interface e delega ao envolvido.
- *Problema típico*: combinar variantes por herança gera explosão combinatória de classes (canais de notificação combináveis); herança é estática e de pai único.
- *Estrutura*: Componente (interface), Componente concreto, Decorador base (guarda o componente e repassa), Decoradores concretos (agem antes e/ou depois da delegação), Cliente que empilha as camadas.
- *Usos*: acrescentar ou retirar responsabilidades em tempo de execução; separar lógica em camadas combináveis (registro, cache, validação, compressão); estender classe que não pode ser subclasse.
- *Consequências*: comportamento acrescentado sem subclasses, combinável por empilhamento, cada decorador com uma responsabilidade. Custo: difícil remover um decorador do meio da pilha; o comportamento pode depender da ordem; a montagem das camadas pode ficar confusa; depurar pilhas longas exige seguir várias delegações.
- *Confusões*: muda a "pele" do objeto, Strategy muda as "entranhas". Diferente de Chain of Responsibility: lá o tratador pode interromper o fluxo; o decorador não rompe o fluxo, estende. Diferente de Proxy: o cliente controla a composição dos decoradores e o proxy costuma gerenciar o ciclo de vida do serviço.

**Facade (fachada).**

- *Intenção*: oferecer interface simples, restrita ao que o cliente usa, sobre um subsistema complexo.
- *Estrutura*: Fachada (conhece e coordena as classes do subsistema), classes do subsistema (não conhecem a fachada e continuam acessíveis), Cliente.
- *Usos*: usar só uma parte de uma biblioteca ou subsistema grande; criar atalhos para os casos comuns; dividir sistema em camadas, com uma fachada por camada, para reduzir acoplamento.
- *Consequências*: isola o código do subsistema; atualização ou troca do subsistema afeta só a fachada. Custo: a fachada pode virar objeto-deus acoplado a quase tudo; mitigar dividindo em fachadas especializadas.
- *Confusões*: Adapter torna utilizável uma interface existente (um objeto); Facade define interface nova e simplificada sobre vários objetos. Mediator centraliza a *comunicação* e os componentes só conhecem o mediador; Facade não acrescenta funcionalidade e o subsistema pode continuar a conversar diretamente. Proxy tem a mesma interface do serviço; Facade, interface diferente e mais simples. Em linguagens com módulos, a fachada se reduz a exportar só os nomes que formam a interface (ver [07](./07-padroes-e-recursos-de-linguagem.md)).

**Flyweight (peso-mosca).**

- *Intenção*: caber mais objetos na memória compartilhando a parte comum do estado, em vez de repeti-la em cada objeto.
- *Conceitos*: *estado intrínseco* (constante, imutável, compartilhado: aparência, tabela de dados do tipo) e *estado extrínseco* (específico do contexto: posição, velocidade; guardado pelo cliente ou passado nas chamadas). Partes: Flyweight, Contexto, Fábrica de flyweights (reuso por pool), Cliente.
- *Usos*: só quando há um número enorme de objetos parecidos pressionando a memória e o estado duplicado pode ser extraído.
- *Consequências*: grande economia de memória. Custo: pode trocar memória por CPU (recalcular contexto), complexidade para novos membros; é uma otimização que exige medir antes.
- *Confusões*: parece um Singleton quando todo o estado compartilhado é um só objeto; Singleton tem exatamente uma instância e pode ser mutável, Flyweight tem muitas instâncias de estado intrínseco diferente e é imutável. Pode compartilhar folhas de um Composite.

**Proxy (procurador).**

- *Intenção*: oferecer um substituto, com a mesma interface do serviço, que controla o acesso ao objeto real e executa lógica antes ou depois da requisição.
- *Tipos*: *virtual* (adia a criação de objeto caro até ser necessário); *de proteção* (repassa só se as credenciais atendem a critérios); *remoto* (representante local de um objeto em outro processo ou máquina; trata a comunicação); *de cache* (guarda resultados de requisições, com chave pelos parâmetros); *de referência inteligente* (conta clientes e libera recursos quando nenhum resta); *de registro* (anota cada chamada).
- *Consequências*: controla o serviço sem que o cliente saiba; gerencia o ciclo de vida; funciona mesmo com o serviço ainda indisponível. Custo: muitas classes; respostas podem atrasar.
- *Confusões*: Adapter dá interface diferente; Proxy mantém a mesma. Decorator expõe uma interface ampliada e o cliente compõe as camadas; o Proxy costuma criar e gerir o próprio serviço. Facade tem interface própria; proxy e serviço são intercambiáveis.

## Regras

1. **DEVE** escolher entre Adapter, Decorator, Proxy e Facade pelo que o invólucro faz com a interface e com o acesso: Adapter converte, Decorator acrescenta, Proxy controla, Facade simplifica. Porque: a estrutura é quase igual e o nome comunica a intenção.
2. **DEVE** isolar interfaces externas (de terceiros, legadas, instáveis) atrás de um adaptador cuja interface pertence ao cliente, e não ao fornecedor. Porque: a troca do fornecedor passa a custar um adaptador, e o domínio não aprende o vocabulário alheio.
3. **DEVE** manter o contrato do invólucro igual ao do envolvido em Decorator e Proxy (mesmo tipo, mesmas garantias). Porque: o cliente não pode notar a substituição; contrato violado quebra a substituição de Liskov.
4. **DEVERIA** usar Bridge quando há duas dimensões independentes de variação já visíveis, e preferir a hierarquia simples quando há uma só. Porque: a ponte é projetada de antemão e custa classes.
5. **DEVERIA** limitar a fachada a um propósito coeso e dividi-la quando crescer, mantendo as classes do subsistema acessíveis onde o uso avançado for legítimo. Porque: fachada grande vira objeto-deus acoplado a tudo.
6. **DEVERIA** manter decoradores pequenos, com uma responsabilidade, e documentar a ordem de empilhamento quando importa (por exemplo, validar antes de registrar). Porque: comportamento que depende da ordem sem registro vira bug de montagem.
7. **DEVERIA** em Composite declarar a interface mínima comum e, se `adicionar` e `remover` não fazem sentido para folhas, mantê-las só no contêiner. Porque: evita operações vazias ou que lançam erro nas folhas.
8. **DEVERIA** aplicar Flyweight somente com medição que demonstre o problema de memória, tornando o estado compartilhado imutável. Porque: otimização prematura e estado compartilhado mutável geram bugs sutis.
9. **EVITAR** proxy que altera o significado da operação (cache sem política de invalidação, proteção que muda o resultado). Porque: o cliente assume que o proxy é transparente.
10. **EVITAR** decorador que depende de saber qual é o decorado concreto. Porque: quebra a composição livre.
11. **EVITAR** chamar de "Facade" uma classe que acumula regra de negócio. Porque: fachada coordena, não decide; regra pertence ao modelo (ver [11](../11-organizacao-da-logica-de-negocio.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há um objeto útil com interface errada para o cliente | Adapter | Se é só nome ou formato de um dado, converta na borda sem classe |
| É preciso acrescentar comportamento (cache, registro, validação) mantendo a interface | Decorator | Para controlar acesso ou ciclo de vida, Proxy |
| É preciso adiar criação, proteger acesso, representar objeto remoto ou cachear mantendo a interface | Proxy (virtual, proteção, remoto, cache) | Se o cliente compõe o comportamento, Decorator |
| Cliente usa pouco de um subsistema grande e conhece detalhes demais | Facade | Se só um objeto precisa de tradução, Adapter |
| Variação em duas dimensões ortogonais por herança | Bridge | Se há uma só dimensão, herança ou Strategy |
| O modelo é árvore e cliente trata folha e grupo igual | Composite | Se há só dois níveis e fixos, listas e tipos simples |
| Muitos objetos parecidos pressionam a memória, medido | Flyweight | Estruturas compactas ou compartilhamento de dados imutáveis |
| Combinar variantes de comportamento sem explosão de subclasses | Decorator ou composição de funções | Se as variantes são trocas de algoritmo, Strategy ([04](./04-comportamentais-algoritmo-estado-e-comando.md)) |
| Linguagem tem módulos com exportação seletiva | Módulo como Facade | Classe de fachada |

> Nota (posição minoritária): Adapter, Bridge, Strategy, State e, em parte, Proxy e Decorator compartilham a estrutura de "composição com delegação". Alguns autores os tratam como variações de um só mecanismo. A posição dominante, que este tópico adota, é distingui-los pela intenção porque o nome informa o problema ao leitor.

## Checklist

**Ao planejar**

- [ ] Defini o que o invólucro muda: interface, comportamento, acesso ou complexidade exposta.
- [ ] A interface do adaptador pertence ao cliente (domínio), não ao fornecedor.
- [ ] Em Decorator e Proxy, o contrato do invólucro é idêntico ao do envolvido.
- [ ] Em Composite, decidi onde ficam as operações de gestão de filhos.
- [ ] Em Flyweight, há medição de memória, e o estado compartilhado é imutável.

**Ao revisar**

- [ ] O nome do padrão corresponde à intenção (o "adaptador" realmente converte, o "proxy" realmente controla).
- [ ] A fachada não contém regra de negócio nem cresce sem fim.
- [ ] A ordem de empilhamento de decoradores está documentada ou testada quando importa.
- [ ] O proxy de cache tem política de invalidação definida.
- [ ] O acoplamento com a biblioteca de terceiros ficou restrito ao adaptador.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Domínio inteiro usa tipos e nomes de uma biblioteca externa | Adaptador na borda com interface própria do domínio |
| Fachada com centenas de métodos e regra de negócio | Divida em fachadas coesas; mova regra para o modelo |
| Decoradores cuja ordem altera o resultado sem documentação | Documente a ordem, concentre a montagem numa função e teste a combinação |
| "Proxy" que muda a interface do serviço | Renomeie para Adapter ou Facade conforme o caso |
| Hierarquia de classes cartesiana (forma × cor × borda) | Extraia as dimensões (Bridge) ou componha por Decorator |
| Composite com operações de gestão lançando erro nas folhas | Mova a gestão para o contêiner ou separe interfaces |
| Flyweight sem medição, com estado compartilhado mutável | Reverta; use cópias ou estado imutável |
| Cache por proxy sem expiração, servindo dado velho | Defina invalidação e tempo de vida no proxy ou mova para política explícita |

## Exemplo agnóstico

Cenário: um repositório de preços lê de um serviço externo; queremos adaptar a interface, acrescentar cache e registro, sem alterar o chamador.

```
// Interface que o domínio possui
interface TabelaDePrecos:
    precoDe(produto) -> Dinheiro

// Adapter: traduz a interface do fornecedor para a do domínio
classe TabelaViaFornecedor implementa TabelaDePrecos:
    construtor(clienteDoFornecedor)
    precoDe(produto):
        resposta = clienteDoFornecedor.consultar(codigoExterno(produto))
        devolver Dinheiro(resposta.valorEmCentavos, resposta.moeda)

// Decorator: acrescenta registro, mesma interface
classe TabelaComRegistro implementa TabelaDePrecos:
    construtor(interna, log)
    precoDe(produto):
        inicio = agora()
        valor = interna.precoDe(produto)
        log.info("preco", produto, duracao = agora() - inicio)
        devolver valor

// Proxy de cache: controla o acesso ao serviço caro, mesma interface
classe TabelaComCache implementa TabelaDePrecos:
    construtor(interna, validadeEmSegundos)
    precoDe(produto):
        se cache.tem(produto) e nao expirou: devolver cache.pega(produto)
        valor = interna.precoDe(produto)
        cache.guarda(produto, valor)
        devolver valor

// Montagem na raiz de composição: a ordem é decisão consciente
tabela = TabelaComRegistro(TabelaComCache(TabelaViaFornecedor(cliente), 60), log)
```

O chamador depende só de `TabelaDePrecos`. A ordem (registro por fora do cache) registra também os acertos de cache; inverter a ordem registraria só as consultas ao fornecedor.

## Referências

**Livros**

- Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software*, capítulo 4 (padrões estruturais) — https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610 — embasa: lista e agrupamento dos padrões estruturais (página oficial e sumário abertos; texto do livro não aberto: citado por conhecimento consolidado, com as regras confirmadas nas páginas de referência abaixo).
- Robert Nystrom, *Game Programming Patterns*, capítulo State (estados estáticos como Flyweight) — https://gameprogrammingpatterns.com/state.html — embasa: estados sem dados por instância como instância compartilhada (Flyweight) e uso de função quando o estado tem um só método.

**Artigos/papers**

- Peter Norvig, *Design Patterns in Dynamic Languages* — https://norvig.com/design-patterns/design-patterns.pdf — embasa: Facade invisível com módulos, Proxy e Flyweight simplificados por tipos como valores de primeira classe.

**Blogs**

- Mark Seemann, *From design patterns to category theory* — https://blog.ploeh.dk/2017/10/04/from-design-patterns-to-category-theory/ — embasa: Composite correspondendo a um monoide e a ambiguidade dos padrões como vocabulário.

**Sites/guias de referência**

- Refactoring Guru, *Adapter* — https://refactoring.guru/design-patterns/adapter — embasa: intenção, variantes de objeto e de classe, relação com Facade, Proxy, Decorator e Bridge.
- Refactoring Guru, *Bridge* — https://refactoring.guru/design-patterns/bridge — embasa: explosão de subclasses em duas dimensões, abstração e implementação, relação com Strategy, State e Adapter.
- Refactoring Guru, *Composite* — https://refactoring.guru/design-patterns/composite — embasa: árvore de folhas e contêineres, tensão com segregação de interfaces, relação com Decorator, Visitor, Iterator e Flyweight.
- Refactoring Guru, *Decorator* — https://refactoring.guru/design-patterns/decorator — embasa: composição recursiva, desvantagens de ordem e remoção, diferença para Proxy, Strategy e Chain of Responsibility.
- Refactoring Guru, *Facade* — https://refactoring.guru/design-patterns/facade — embasa: simplificação de subsistema, risco de objeto-deus, relação com Adapter, Mediator e Proxy.
- Refactoring Guru, *Flyweight* — https://refactoring.guru/design-patterns/flyweight — embasa: estado intrínseco e extrínseco, aplicabilidade restrita e diferença para Singleton.
- Refactoring Guru, *Proxy* — https://refactoring.guru/design-patterns/proxy — embasa: tipos de proxy, vantagens, custos e relação com Adapter, Decorator e Facade.
