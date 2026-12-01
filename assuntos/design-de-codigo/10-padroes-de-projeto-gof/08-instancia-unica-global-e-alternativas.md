---
assunto: design-de-codigo
topico: 10-padroes-de-projeto-gof/08-instancia-unica-global-e-alternativas
resumo: Por que a instância única com acesso global (Singleton) é hoje considerada problemática (estado global, acoplamento oculto, teste difícil, concorrência, duas responsabilidades) e quais as alternativas, da passagem explícita de dependência ao escopo único gerido pela raiz de composição.
quando_ler: ao ser tentado a escrever um acesso estático a uma instância compartilhada, ao encontrar `obterInstancia()` espalhado pelo código, ao tornar testável código que usa estado global, ou ao decidir como compartilhar um recurso único (conexão, registro, configuração)
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/06-principios-solid, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/10-padroes-de-projeto-gof/02-padroes-criacionais, design-de-codigo/10-padroes-de-projeto-gof/07-padroes-e-recursos-de-linguagem, concorrencia-e-estado, testes-e-qualidade]
---
# Instância única global e alternativas

Injeção de dependência e raiz de composição, que são a alternativa principal, estão em [09](../09-injecao-de-dependencia.md). Sincronização de estado compartilhado e modelos de concorrência estão em [concorrência e estado](../../concorrencia-e-estado/). Aqui entram a natureza do problema, o diagnóstico e o caminho de saída.

## Conceitos

**O padrão.** Singleton garante que uma classe tenha uma só instância e fornece um ponto de acesso global a ela. Implementação típica: construtor privado e método estático (`obterInstancia`) que cria a instância na primeira chamada (inicialização preguiçosa) e a devolve nas seguintes. O catálogo clássico o lista entre os criacionais, e hoje ele é amplamente criticado como antipadrão.

**Duas responsabilidades empacotadas.** O padrão resolve dois problemas juntos:

1. *Limitar o número de instâncias* (um recurso que só pode existir uma vez: um arquivo, um dispositivo).
2. *Dar acesso global conveniente* a essa instância.

O problema real costuma ser o segundo (conveniência); o primeiro vira restrição de projeto imposta a todo chamador. O termo "singleton" hoje é aplicado até a coisas que resolvem apenas um dos dois.

**Por que é problemático.**

- **É estado global encapsulado.** Esconder a variável global atrás de um método não elimina os problemas do estado global; funciona mais como placebo do que como remédio.
- **Acoplamento oculto.** Qualquer módulo pode usar a instância sem declarar a dependência na assinatura: a dependência só aparece lendo o corpo. O módulo de física que passa a incluir o de áudio é o exemplo clássico. Quem controla o acesso às instâncias controla o acoplamento.
- **Teste difícil.** Construtor privado e método estático impedem substituir a dependência por um dublê; testes passam a depender da ordem e do estado deixado pelo anterior, e surgem métodos "reinicializar" só para teste.
- **Concorrência.** A memória global é visível a todas as linhas de execução, com risco de corridas, impasses e erros de sincronização; a inicialização preguiçosa em ambiente concorrente pode criar mais de uma instância (daí a verificação dupla com trava, que é frágil em algumas combinações de linguagem e hardware).
- **Duas responsabilidades na mesma classe.** A classe faz seu trabalho e ainda impõe a própria unicidade (violação do princípio da responsabilidade única).
- **A restrição se espalha.** A unicidade fica embutida em cada ponto de uso; quando surge o requisito de ter duas (um registro por contexto, por inquilino, por teste), é preciso alterar todos os chamadores.
- **Inicialização imprevisível.** A criação ocorre quando alguém chama primeiro, o que dificulta controlar o instante e a memória.
- **Mascara mau design.** Quando muitos módulos precisam da mesma instância, é comum que as responsabilidades estejam mal distribuídas.

**O que NÃO é o problema.** Ter *um* objeto compartilhado é legítimo (uma conexão, um cache, uma configuração lida uma vez). O problema é o *acesso global* e a *unicidade imposta pela classe*. "Escopo único" configurado por quem monta a aplicação, com a instância entregue a quem precisa, é apenas uma instância comum de ciclo de vida longo e não tem as desvantagens acima.

**Alternativas, da mais simples à mais elaborada.**

1. **Questionar se a classe é necessária.** Muitos singletons são "gerenciadores" que se dissolvem movendo o comportamento para os objetos que atendem (a bala sabe se mover e se está na tela, em vez de um `GerenciadorDeBalas`).
2. **Passar a dependência como parâmetro.** Quem precisa do objeto o recebe pela assinatura. É frequentemente a melhor opção; é menos prática para preocupações transversais como registro de log.
3. **Limitar instâncias sem acesso global.** Construtor que verifica um indicador estático e falha se já existe outra instância, sem expor método de acesso público. Custo: a verificação ocorre em tempo de execução, não de compilação.
4. **Injeção de dependência.** O objeto recebe o colaborador pelo construtor (uma interface), e quem monta a aplicação escolhe a implementação. É a alternativa preferida para testabilidade e substituição. O "escopo único" (singleton) de um contêiner de dependências significa só *uma instância compartilhada* de uma classe comum, sem construtor privado nem acesso estático.
5. **Acesso por classe base.** Em hierarquias rasas, uma propriedade protegida da classe base dá acesso às subclasses sem expô-la publicamente.
6. **Objeto global já existente.** Um único objeto global (por exemplo, o "jogo" ou "aplicação") dá acesso aos demais sistemas. Reduz o número de globais, mas acopla o código a esse objeto.
7. **Localizador de serviços.** Uma classe dedicada a fornecer acesso a serviços. Resolve o acesso a preocupações transversais (log) quando passar parâmetros é impraticável, ao custo de todo usuário passar a depender do localizador e de as dependências só se acharem procurando as chamadas ao localizador no código.
8. **Módulo ou classe estática** quando só precisa de uma instância: mais simples que o padrão, sem a falsa promessa de polimorfismo.

**Se o recurso é realmente único** (um dispositivo, um arquivo de bloqueio): a unicidade é decisão do recurso, e o código que o administra pode ser instanciado uma vez na inicialização, falhando de forma clara se uma segunda instância for criada, e entregue a quem precisa.

**Como sair de um Singleton existente (refatoração).**

1. Extraia uma interface com as operações usadas (se o chamador depende da classe concreta).
2. Faça o chamador receber a interface por construtor ou parâmetro.
3. Na raiz de composição, crie a instância uma vez e entregue-a.
4. Mantenha temporariamente o acesso estático delegando à instância criada, para migrar os chamadores em passos pequenos.
5. Remova o método estático e o construtor privado quando não houver mais chamadores.

A refatoração catalogada para o sentido inverso (limitar instanciação) e para este (eliminar o acesso global) existe: *Limit Instantiation with Singleton* e *Inline Singleton* (ver [09](./09-refatoracao-para-padroes-e-uso-excessivo.md)).

## Regras

1. **DEVE** passar dependências explicitamente (parâmetro, construtor), em vez de buscá-las por acesso global. Porque: torna a dependência visível na assinatura, testável e substituível.
2. **DEVE** separar "ter uma só instância" de "ter acesso global a ela": a unicidade é decisão da raiz de composição, não da classe. Porque: a classe sem unicidade embutida é testável e permite duas instâncias quando o requisito mudar.
3. **DEVE** criar a instância compartilhada uma vez, na inicialização, em ponto único e determinístico. Porque: evita inicialização preguiçosa imprevisível e corrida de criação.
4. **DEVERIA** tornar imutável a instância compartilhada, ou proteger seu estado mutável com a sincronização adequada (ver [concorrência e estado](../../concorrencia-e-estado/)). Porque: estado mutável compartilhado é a origem dos erros de concorrência.
5. **DEVERIA** verificar, antes de criar um "gerenciador" único, se seu comportamento pertence aos objetos que ele atende. Porque: muitos gerenciadores são responsabilidade mal posta.
6. **DEVERIA** restringir o localizador de serviços, quando usado, a preocupações transversais e mantê-lo fora do domínio. Porque: as dependências deixam de aparecer nas assinaturas e todo usuário fica acoplado ao localizador.
7. **DEVERIA** preferir módulo ou classe estática, quando basta uma só instância e não há polimorfismo, em vez de simular instância com construtor privado. Porque: é mais simples e honesto.
8. **EVITAR** `obterInstancia()` em código de domínio e de lógica de negócio. Porque: acopla a regra a infraestrutura e ao estado global.
9. **EVITAR** métodos de reinicialização "só para teste" em singleton. Porque: são sintoma de que a unicidade global atrapalha o teste; remova a causa.
10. **EVITAR** verificação dupla com trava feita à mão em ambiente concorrente. Porque: é frágil conforme a combinação de linguagem e hardware; use o mecanismo de inicialização única que a plataforma oferece, ou crie na inicialização.
11. **EVITAR** chamar de Singleton qualquer objeto compartilhado. Porque: o termo carrega o acesso global e a unicidade imposta; objeto único criado na raiz é só um objeto de longa duração.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Vários módulos precisam do mesmo objeto | Crie na raiz de composição e injete por construtor | Se for um objeto trivial e sem estado, módulo de funções |
| Recurso realmente único (dispositivo, bloqueio de arquivo) | Uma instância criada na inicialização, falhando com clareza se duplicada, injetada | Não use acesso estático |
| Preocupação transversal (log, métricas) difícil de passar por todas as assinaturas | Injete uma interface de log; só em último caso localizador de serviços | Passe por parâmetro onde a assinatura já carrega contexto |
| Existe `Gerenciador` único com comportamento de outros objetos | Mova o comportamento para os objetos atendidos | Se é coordenação legítima, objeto injetado |
| Estado compartilhado mutável entre linhas de execução | Torne imutável ou sincronize; considere passar mensagens | Instância por linha de execução |
| Código legado cheio de acesso global | Refatore em passos: interface, injeção, raiz de composição, remoção do acesso | Se não há teste, crie costuras antes ([24](../24-codigo-legado-e-costuras.md)) |
| O requisito evoluiu para duas ou mais instâncias | Remova a unicidade embutida; crie as instâncias na raiz | Se a unicidade estava só na classe, é a hora de removê-la |
| Linguagem tem módulo ou valor por módulo | Valor criado uma vez no módulo e passado adiante | Instância na raiz de composição |

> Nota (posição minoritária): o localizador de serviços é apresentado por parte da literatura como alternativa aceitável ao Singleton para serviços transversais, e há quem o considere equivalente à injeção em classes de uma aplicação que o autor controla (com leve vantagem em simplicidade de comportamento), reservando a injeção para componentes reutilizáveis fora desse controle. Neste tópico adota-se a injeção explícita como padrão, porque deixa as dependências visíveis nas assinaturas, e o localizador como exceção para preocupações transversais. Além disso, um dos autores do catálogo disse, em retrospecto, que queria removê-lo, sem que os demais concordassem.

## Checklist

**Ao planejar**

- [ ] Separei "só uma instância" de "acesso global"?
- [ ] Quem cria a instância e quando (inicialização, raiz de composição)?
- [ ] O objeto precisa mesmo ser compartilhado, ou o comportamento pertence aos objetos atendidos?
- [ ] O estado é imutável ou sincronizado?
- [ ] Como o teste substitui essa dependência?

**Ao revisar**

- [ ] Nenhum código de domínio chama `obterInstancia()` ou equivalente.
- [ ] A dependência aparece na assinatura (construtor ou parâmetro).
- [ ] Não há métodos de reinicialização só para teste.
- [ ] A criação não depende do primeiro chamador.
- [ ] Um novo requisito de duas instâncias exigiria mudar só a raiz de composição.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `Classe.obterInstancia()` em dezenas de pontos | Injete por construtor e crie na raiz |
| Testes que passam sozinhos e falham em conjunto, por estado residual | Remova o estado global; injete a dependência e crie uma instância por teste |
| Método `reiniciar()` na classe só para os testes | Remova a unicidade global |
| `GerenciadorDeX` onipresente | Distribua o comportamento pelos objetos atendidos |
| Singleton mutável acessado por várias linhas de execução, sem sincronização | Imutabilidade ou sincronização; considere instância por contexto |
| Singleton que guarda configuração e é lido em todo lugar | Leia a configuração uma vez na inicialização e passe os valores |
| Singleton para "facilitar" o acesso ao banco ou ao log | Injete interface; localizador só em último caso |
| Inicialização preguiçosa com verificação dupla feita à mão | Crie na inicialização ou use a inicialização única da plataforma |
| Fachada e fábricas implementadas como singleton por reflexo | Instância comum criada na raiz |

## Exemplo agnóstico

Antes: acesso global.

```
classe Banco:
    estatico instancia = nulo
    privado construtor(): ...
    estatico obterInstancia():
        se instancia == nulo: instancia = Banco()   // corrida em ambiente concorrente
        devolver instancia
    consultar(sql): ...

classe ServicoDePedidos:
    criar(pedido):
        Banco.obterInstancia().consultar("insert ...")   // dependência escondida
```

Depois: dependência explícita; unicidade decidida na raiz.

```
interface Armazenamento:
    gravar(pedido)

classe ArmazenamentoBanco implementa Armazenamento:
    construtor(conexao)
    gravar(pedido): conexao.executar("insert ...")

classe ServicoDePedidos:
    construtor(armazenamento: Armazenamento)         // dependência visível
    criar(pedido): armazenamento.gravar(pedido)

// Raiz de composição (um só lugar):
conexao = abrirConexao(config)                       // uma instância, criada uma vez
armazenamento = ArmazenamentoBanco(conexao)
servico = ServicoDePedidos(armazenamento)

// Teste: substitui sem estado global
armazenamento = ArmazenamentoEmMemoria()
servico = ServicoDePedidos(armazenamento)
servico.criar(pedido)
verificar(armazenamento.contem(pedido))
```

A conexão continua sendo única, mas por decisão de quem monta a aplicação, e não por imposição da classe. Se amanhã forem necessárias duas conexões (uma de leitura, outra de escrita), só a raiz muda.

## Referências

**Livros**

- Robert Nystrom, *Game Programming Patterns*, capítulo Singleton — https://gameprogrammingpatterns.com/singleton.html — embasa: estado global encapsulado, acoplamento, concorrência, duas responsabilidades empacotadas, inicialização preguiçosa e as alternativas (dissolver a classe, limitar instâncias sem acesso global, passar parâmetro, classe base, objeto global, localizador de serviços, classe estática).
- Joshua Kerievsky, *Refactoring to Patterns*, capítulos Creation e Protection — https://www.informit.com/store/refactoring-to-patterns-9780321213358 — embasa: refatorações Inline Singleton e Limit Instantiation with Singleton.
- Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software*, capítulo 3 — https://www.informit.com/store/design-patterns-elements-of-reusable-object-oriented-9780201633610 — embasa: definição original do Singleton entre os criacionais (página oficial aberta; texto do livro não aberto: citado por conhecimento consolidado; as críticas são confirmadas pelas fontes abertas abaixo).

**Artigos/papers**

- Peter Norvig, *Design Patterns in Dynamic Languages* — https://norvig.com/design-patterns/design-patterns.pdf — embasa: Singleton como memoização e despacho sobre constantes (instância única sem acesso global por classe).

**Blogs**

- Martin Fowler, *Inversion of Control Containers and the Dependency Injection pattern* — https://martinfowler.com/articles/injection.html — embasa: visibilidade das dependências (injeção) versus busca pelas chamadas ao localizador, e a posição de que, em aplicações controladas, as duas formas são quase equivalentes.
- Martin Fowler, *Is Design Dead?* — https://martinfowler.com/articles/designDead.html — embasa: remover o padrão que não paga o próprio custo e preferir a forma mais simples.

**Sites/guias de referência**

- Refactoring Guru, *Singleton* — https://refactoring.guru/design-patterns/singleton — embasa: intenção, dois problemas resolvidos juntos, e desvantagens (responsabilidade única, mascara mau design, multithreading, teste difícil), relação com Flyweight e Facade.
- Wikipedia, *Singleton pattern* — https://en.wikipedia.org/wiki/Singleton_pattern — embasa: crítica (estado global, teste, concorrência, responsabilidade única) e injeção de dependência como alternativa, incluindo o sentido de "escopo único" em contêiner.
- Wikipedia, *Design Patterns (book)* — https://en.wikipedia.org/wiki/Design_Patterns — embasa: retrospectiva de um dos autores sobre remover o Singleton.
