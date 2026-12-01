---
assunto: "design-de-codigo"
topico: "10-padroes-de-projeto-gof/02-padroes-criacionais"
resumo: "Factory Method, Abstract Factory, Builder e Prototype (e métodos de criação simples como etapa anterior): intenção, estrutura, variações, consequências e confusões, com critério para escolher entre eles. Singleton está em arquivo próprio."
quando_ler: "ao isolar a escolha de classe concreta, ao criar famílias de objetos compatíveis, ao enfrentar construtores com muitos parâmetros opcionais, ao copiar objetos sem conhecer o tipo concreto, ou ao revisar fábricas e construtores de objetos"
relacionados: [design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/14-servicos-de-dominio-fabricas-e-especificacoes, design-de-codigo/10-padroes-de-projeto-gof/01-natureza-do-padrao-e-catalogo, design-de-codigo/10-padroes-de-projeto-gof/06-distincao-entre-padroes-parecidos, design-de-codigo/10-padroes-de-projeto-gof/08-instancia-unica-global-e-alternativas, design-de-codigo/22-code-smells]
---
# Padrões criacionais

Padrões criacionais isolam *quem decide qual classe concreta criar* e *como o objeto é montado*. O ganho é desacoplar o código que usa o objeto da classe concreta que o produz. A instância única global (Singleton) está em [08](./08-instancia-unica-global-e-alternativas.md). A fábrica como peça do modelo de domínio (criação que respeita invariantes de agregado) está em [14](../14-servicos-de-dominio-fabricas-e-especificacoes.md). A fiação de dependências por contêiner ou na raiz de composição é tema de [09](../09-injecao-de-dependencia.md).

## Conceitos

**Ponto de partida: criação sem padrão.** Antes de qualquer padrão criacional, três recursos simples resolvem a maior parte dos casos:

- *Construtor comum*, quando a classe concreta é conhecida e a montagem é trivial.
- *Método ou função de criação nomeado* (por exemplo, `Pedido.vazio()`, `Duracao.deMinutos(n)`), quando o construtor é ambíguo, tem sobrecargas que confundem ou precisa expressar intenção. Não exige hierarquia.
- *Função que devolve o objeto*, quando a escolha da variante depende de dados e não precisa de subclasses.

Os padrões abaixo entram quando esses recursos deixam de bastar.

**Factory Method (método de fábrica).**

- *Intenção*: definir, numa classe base, um método de criação que as subclasses sobrescrevem para decidir o tipo concreto do produto; a lógica da classe base trabalha só com a interface do produto.
- *Estrutura*: Criador (declara o método de criação, tem lógica que usa o produto), Criadores concretos (sobrescrevem), Produto (interface), Produtos concretos.
- *Variações*: método de criação parametrizado, com condicional que escolhe o tipo (útil para evitar subclasse por produto); método com implementação padrão; método de criação usado como um passo dentro de um Template Method.
- *Usos*: criador não conhece de antemão os tipos que vai manipular; pontos de extensão de bibliotecas, em que o usuário sobrescreve o método para fornecer o próprio componente; reaproveitar objetos caros de um conjunto (pool, cache), pois um construtor sempre devolve instância nova mas um método de criação pode devolver uma existente.
- *Consequências*: desacopla criador e produto, concentra a criação, permite novos produtos sem mexer no cliente. Custo: tende a exigir uma subclasse de criador por produto; funciona melhor introduzido numa hierarquia de criadores já existente.
- *Confusões*: não é a "fábrica simples" (função estática que escolhe o tipo, sem herança; não é padrão do catálogo). É uma especialização do Template Method (o método de criação é um passo do algoritmo). Projetos costumam evoluir de Factory Method para Abstract Factory, Prototype ou Builder quando precisam de mais flexibilidade.

**Abstract Factory (fábrica abstrata).**

- *Intenção*: criar *famílias* de objetos relacionados sem nomear suas classes concretas, garantindo que os produtos de uma mesma fábrica sejam compatíveis entre si.
- *Estrutura*: Fábrica abstrata (um método de criação por tipo de produto), Fábricas concretas (uma por família), Produtos abstratos, Produtos concretos de cada família.
- *Variações*: fábrica implementada como conjunto de Factory Methods; fábrica que compõe seus métodos de criação com Prototype; fábrica escolhida uma única vez, na inicialização, e injetada.
- *Usos*: o código precisa funcionar com várias famílias de produtos (por exemplo, o mesmo conjunto de componentes de interface para plataformas diferentes) e o requisito de compatibilidade é forte.
- *Consequências*: garante coerência entre produtos; isola criação em um lugar; novas famílias sem mexer no cliente. Custo: muitas interfaces e classes; acrescentar um *tipo* de produto novo obriga a alterar a interface e todas as fábricas concretas.
- *Confusões*: Factory Method cria *um* produto por herança; Abstract Factory cria *família* por composição de objetos. Pode substituir um Facade quando o único objetivo é esconder *como* os objetos do subsistema são criados. Combina bem com Bridge quando algumas abstrações só funcionam com certas implementações.

**Builder (construtor passo a passo).**

- *Intenção*: construir objeto complexo em passos, com o mesmo processo de construção capaz de gerar representações diferentes. O Diretor (opcional) guarda uma sequência fixa de passos.
- *Estrutura*: Construtor (interface de passos), Construtores concretos, Produto, Diretor (opcional), Cliente.
- *Variações*: Builder fluente (encadeia chamadas e termina em `construir()`), usado só para evitar lista longa de parâmetros; Builder recursivo para montar árvores (Composite), em que cada passo pode ser chamado recursivamente; o objeto parcial nunca é exposto ao cliente.
- *Usos*: classes com muitos parâmetros opcionais (o "construtor telescópico"); o mesmo roteiro de montagem para produtos distintos (documento exportado para vários formatos); montagem de estruturas em árvore.
- *Consequências*: montagem incremental, reuso do código de montagem entre variantes, separação entre lógica de construção e lógica do produto. Custo: várias classes novas. Quando a linguagem oferece parâmetros nomeados, valores padrão ou literais de registro com cópia modificada, o Builder fluente costuma ser desnecessário (ver [07](./07-padroes-e-recursos-de-linguagem.md)).
- *Confusões*: Abstract Factory devolve o produto imediatamente e especializa-se em famílias; Builder permite passos extras antes de entregar o produto e foca na montagem de *um* objeto complexo.

**Prototype (protótipo).**

- *Intenção*: criar objetos copiando uma instância existente por meio de uma interface comum (`clonar()`), sem acoplar o código à classe concreta.
- *Estrutura*: interface Prototype com `clonar`, protótipos concretos, Cliente (e, opcionalmente, um registro de protótipos pré-configurados).
- *Usos*: copiar objetos cuja classe concreta é desconhecida (recebidos por interface); substituir subclasses que só diferem na inicialização por protótipos pré-configurados.
- *Consequências*: evita acoplamento com classes concretas e repete menos inicialização. Custo: clonar objetos com referências circulares é difícil; é preciso decidir entre cópia rasa e profunda. Em linguagens com valores imutáveis e "copiar com alteração", o padrão praticamente desaparece.
- *Confusões*: Prototype pode ser alternativa mais simples ao Memento para guardar estado, quando o objeto é simples e sem ligações externas (ou elas são fáceis de restabelecer). Prototype evita herança mas exige inicialização complexa da cópia; Factory Method usa herança sem etapa de inicialização.

**Singleton.** Um só objeto com acesso global. Tratado em [08](./08-instancia-unica-global-e-alternativas.md), pelo custo que carrega.

## Regras

1. **DEVE** começar por construtor comum, método de criação nomeado ou função que devolve o objeto, e só introduzir padrão criacional quando uma força concreta aparecer (escolha de tipo em tempo de execução, família consistente, montagem em passos). Porque: criação trivial não paga fábrica.
2. **DEVE** esconder a classe concreta atrás de uma interface quando o código cliente precisa trocar a variante (teste, plataforma, configuração) e mostrar a classe concreta quando não precisa. Porque: interface de implementação única sem fronteira é custo sem benefício.
3. **DEVE** usar Abstract Factory somente quando a compatibilidade entre produtos de uma família é requisito, e fazer a escolha da família em um só ponto (inicialização ou raiz de composição). Porque: o valor está em garantir coerência; espalhar a escolha reabre o problema.
4. **DEVERIA** usar Factory Method quando o ponto de criação precisa ser estendido por herança (bibliotecas, ganchos de classe base) e, para variação simples, preferir função de criação ou parâmetro. Porque: uma subclasse por produto é cara.
5. **DEVERIA** usar Builder quando a montagem é em passos, tem muitas partes opcionais ou gera estruturas recursivas, e preferir parâmetros nomeados e valores padrão quando a linguagem os oferece. Porque: o Builder duplica a lista de campos do produto.
6. **DEVERIA** garantir que o Builder só entregue produto válido (validar invariantes em `construir()` e nunca expor objeto parcial). Porque: o risco do Builder é produzir objeto meio montado.
7. **DEVERIA** definir a semântica de cópia (rasa ou profunda, tratamento de referências circulares) no contrato de `clonar()`. Porque: cópia ambígua gera aliasing silencioso.
8. **EVITAR** fábricas que devolvem sempre a mesma classe concreta sem variação em vista. Porque: é indireção sem força.
9. **EVITAR** fábrica que consulta estado global para decidir o produto. Porque: a escolha vira dependência oculta e atrapalha o teste; passe a decisão como parâmetro ou injete a fábrica.
10. **EVITAR** hierarquia paralela (criador por produto) quando a variação cabe num mapa de funções de criação. Porque: dobra o número de classes sem ganho.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A classe é concreta, estável e a montagem é trivial | Construtor comum | Siga a linha abaixo |
| O construtor é ambíguo ou tem sobrecargas confusas | Métodos de criação nomeados | Siga adiante |
| O tipo concreto depende de dados em tempo de execução e a lista de tipos é pequena | Função que devolve o objeto (mapa tipo para função de criação) | Factory Method se a escolha pertence a uma classe base estendida por herança |
| Uma biblioteca ou classe base precisa deixar o usuário fornecer o produto | Factory Method (ou função de criação injetada, se não há hierarquia) | Parâmetro ou injeção direta do produto |
| Vários produtos precisam ser da mesma família e trocáveis em bloco | Abstract Factory | Se há uma só família, não crie fábrica abstrata |
| Muitos parâmetros opcionais | Parâmetros nomeados com valores padrão; se a linguagem não os tem, Builder fluente | Objeto de configuração imutável |
| Montagem em passos ou recursiva, ou mesmo roteiro com saídas diferentes | Builder (com Diretor, se o roteiro é fixo) | Função de montagem simples |
| Copiar objeto sem conhecer a classe concreta | Prototype | Se o objeto é imutável, compartilhe a instância |
| Muitas subclasses que só diferem na configuração inicial | Protótipos pré-configurados no registro | Objetos de configuração dados a um construtor |
| A criação deve respeitar invariantes de agregado | Fábrica de domínio ([14](../14-servicos-de-dominio-fabricas-e-especificacoes.md)) | Construtor que valida |

> Nota (posição minoritária): parte da literatura trata a "fábrica simples" (função estática que escolhe o tipo) como se fosse Factory Method. O catálogo clássico reserva o nome Factory Method ao uso de herança com método sobrescrevível; a fábrica simples é uma técnica útil, mas outra coisa.

## Checklist

**Ao planejar**

- [ ] Há variação real de classe concreta, ou o construtor comum basta?
- [ ] A variação precisa ser escolhida em tempo de execução ou só em teste e configuração?
- [ ] Quem decide a família ou o tipo? O ponto de decisão é único?
- [ ] A linguagem oferece parâmetros nomeados, valores padrão ou cópia com alteração que dispensem Builder ou Prototype?
- [ ] Se for Prototype, a semântica de cópia (rasa ou profunda) está definida?

**Ao revisar**

- [ ] A fábrica tem pelo menos duas variantes reais ou um ponto de extensão que a justifique.
- [ ] O Builder valida invariantes e não entrega objeto incompleto.
- [ ] O produto devolvido pelo Factory Method é usado pela interface, sem testar o tipo concreto depois.
- [ ] Nenhuma fábrica lê estado global para decidir.
- [ ] Os produtos de uma Abstract Factory formam de fato uma família que precisa ser consistente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fábrica com uma só classe concreta e interface sem outro implementador | Remova a fábrica e use o construtor |
| Hierarquia de criadores espelhando a de produtos, um para um | Troque por mapa de funções de criação ou parâmetro |
| Builder com os mesmos campos do produto, só para evitar construtor longo, em linguagem com parâmetros nomeados | Use parâmetros nomeados e valores padrão |
| Builder que permite `construir()` em estado inválido | Valide no `construir()`; torne obrigatórios os passos necessários |
| Fábrica que usa `switch` por tipo e cresce a cada novo produto | Registre funções de criação por chave ou use Factory Method |
| `clonar()` que copia referências compartilhadas sem aviso | Defina cópia profunda onde há estado mutável ou torne o estado imutável |
| Abstract Factory usada para criar objetos sem relação de família | Use fábricas independentes ou injete diretamente |
| Fábrica que lê configuração global para escolher o produto | Injete a escolha na inicialização |

## Exemplo agnóstico

Cenário: um módulo de notificação precisa enviar mensagens por canais diferentes, escolhidos por configuração, sem que a lógica de envio conheça o canal concreto. Primeiro a versão sem padrão, depois o ponto em que o padrão é justificado.

```
// 1. Sem padrão: função de criação por chave (duas variantes estáveis)
funcao criarCanal(tipo):
    se tipo == "email": devolver CanalEmail(servidor)
    se tipo == "sms":   devolver CanalSms(gateway)
    falhar("canal desconhecido")

// 2. Surge a força: cada canal exige um conjunto de peças compatíveis
//    (conexão, formatador, política de reenvio) e a combinação errada é bug
interface FabricaDeCanal:
    criarConexao() -> Conexao
    criarFormatador() -> Formatador
    criarPoliticaDeReenvio() -> PoliticaDeReenvio

classe FabricaEmail implementa FabricaDeCanal: ...   // peças de e-mail
classe FabricaSms implementa FabricaDeCanal: ...     // peças de SMS

// A escolha da família ocorre uma vez, na inicialização:
fabrica = (config.canal == "sms") ? FabricaSms(...) : FabricaEmail(...)
notificador = Notificador(fabrica)    // Notificador só conhece a interface

// 3. Builder só se a montagem tiver passos e opcionais demais:
mensagem = ConstrutorDeMensagem()
              .para(destino)
              .assunto(texto)
              .anexo(arquivo)       // opcional
              .construir()          // valida: destino e assunto obrigatórios
```

O passo 1 resolve enquanto o problema é "escolher entre duas classes". O passo 2 só é justificado pela força de compatibilidade entre peças. O passo 3 depende de a linguagem não oferecer parâmetros nomeados.

## Referências

**Livros**

- Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software*, capítulo 3 (padrões criacionais) — https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610 — embasa: lista e divisão dos padrões criacionais (página oficial e sumário abertos; texto do livro não aberto: citado por conhecimento consolidado, com as regras confirmadas pelas páginas de referência abaixo).
- Joshua Kerievsky, *Refactoring to Patterns*, capítulo de criação — https://www.informit.com/store/refactoring-to-patterns-9780321213358 — embasa: refatorações de criação (Replace Constructors with Creation Methods, Move Creation Knowledge to Factory, Encapsulate Classes with Factory, Introduce Polymorphic Creation with Factory Method, Encapsulate Composite with Builder).

**Artigos/papers**

- Peter Norvig, *Design Patterns in Dynamic Languages* — https://norvig.com/design-patterns/design-patterns.pdf — embasa: classes como valores de primeira classe dispensam a hierarquia dupla de Abstract Factory e Factory Method; Builder simplifica com despacho múltiplo.

**Blogs**

- Martin Fowler, *Is Design Dead?* — https://martinfowler.com/articles/designDead.html — embasa: custo de flexibilidade antecipada e aplicação tardia de padrões.

**Sites/guias de referência**

- Refactoring Guru, *Factory Method* — https://refactoring.guru/design-patterns/factory-method — embasa: intenção, aplicabilidade, passos de implementação e relação com Template Method.
- Refactoring Guru, *Abstract Factory* — https://refactoring.guru/design-patterns/abstract-factory — embasa: famílias de produtos, vantagens e relação com Factory Method, Builder, Facade e Bridge.
- Refactoring Guru, *Builder* — https://refactoring.guru/design-patterns/builder — embasa: construtor telescópico, Builder recursivo para árvores e diferença para Abstract Factory.
- Refactoring Guru, *Prototype* — https://refactoring.guru/design-patterns/prototype — embasa: clonagem sem acoplamento, dificuldade com referências circulares e relação com Memento.
