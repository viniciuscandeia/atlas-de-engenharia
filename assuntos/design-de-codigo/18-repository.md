---
assunto: design-de-codigo
topico: repository
resumo: Repository como coleção de agregados em memória, com interface definida pelo domínio e implementação na infraestrutura; um por raiz de agregado, desenho da interface, críticas ao repositório genérico, leitura fora do repositório, versão em memória e antipadrões.
quando_ler: ao desenhar como o código de negócio carrega e guarda agregados, ao decidir entre repositório próprio, repositório genérico ou uso direto da biblioteca de mapeamento, ao ver consultas e estruturas de persistência vazando para o domínio, ou ao revisar interfaces de acesso a dados.
relacionados: [design-de-codigo/09-injecao-de-dependencia, design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/13-agregados, design-de-codigo/14-servicos-de-dominio-fabricas-e-especificacoes, design-de-codigo/16-servicos-de-aplicacao-e-objetos-de-transferencia, design-de-codigo/17-padroes-de-mapeamento-objeto-relacional-no-codigo, design-de-codigo/19-unidade-de-trabalho-e-fronteira-transacional, banco-de-dados/11-acesso-a-dados-pela-aplicacao, banco-de-dados/10-otimizacao-de-consultas]
---
# Padrão Repository

## Conceitos

**Definição.** Repository é um objeto que dá ao código de negócio a ilusão de uma coleção de agregados em memória. O cliente adiciona, obtém e remove agregados como faria com uma coleção; o código por trás da interface decide como isso vira leitura e escrita no armazenamento. Ele fica entre o domínio e o mapeamento de dados e mantém a dependência em um único sentido: o armazenamento conhece o domínio, o domínio não conhece o armazenamento.

**Problema que resolve.**

1. Sem ele, o código de negócio mistura regra com consultas e detalhes de persistência, e a mesma consulta se duplica em vários pontos.
2. O domínio fica preso à tecnologia de armazenamento, o que impede testar regra sem infraestrutura.
3. Sem um ponto único de carga e gravação, nada garante que o agregado seja sempre carregado inteiro e consistente. O repositório é o guardião dessa fronteira (ver [agregados](./13-agregados.md)).

**Quem define a interface.** A interface pertence ao domínio (ou à camada de aplicação que o usa) e é escrita na linguagem do negócio. A implementação pertence à infraestrutura e depende da interface (inversão de dependência; ver [injeção de dependência](./09-injecao-de-dependencia.md)). Quem escreve a regra de negócio nunca importa o módulo da implementação.

**Um repositório por raiz de agregado.** Só a raiz é obtida por fora do agregado. Entidades internas e objetos de valor são carregados e gravados junto com a raiz, porque a raiz garante as invariantes e a unidade de consistência. Repositório por tabela quebra essa garantia: permite mudar parte do agregado sem passar pela raiz.

**Estilos de repositório.**

| Estilo | Como funciona | Consequência |
|---|---|---|
| Orientado a coleção | Obtém o agregado, altera em memória e o repositório "percebe" a mudança (ao confirmar a transação, via rastreamento de mudanças). Há `adicionar`, `obter`, `remover`; não há `atualizar`. | Mais próximo da ideia original; exige mecanismo que rastreie mudanças ([unidade de trabalho](./19-unidade-de-trabalho-e-fronteira-transacional.md)). |
| Orientado a persistência | O cliente chama `salvar(agregado)` explicitamente depois de alterar. | Funciona sem rastreamento; o chamador precisa lembrar de salvar, e o tamanho da gravação fica a critério da implementação. |

Os dois são válidos. O estilo de coleção é o ideal conceitual; o de persistência é o comum quando o mecanismo de mapeamento não rastreia mudanças. O que não muda: o repositório trabalha com agregados do domínio, nunca com linhas, registros ou estruturas de persistência.

**Repository × objeto de acesso a dados (DAO) × gateway.**

| Aspecto | Repository | DAO | Gateway de tabela/linha |
|---|---|---|---|
| Unidade | Agregado (raiz) | Tabela ou linha | Tabela ou registro |
| Vocabulário | Domínio ("pedidos abertos do cliente") | Persistência ("selecionar por coluna") | Estrutura do esquema |
| Devolve | Objetos de domínio | Estruturas de dados ou entidades anêmicas | Linhas |
| Dono da interface | Domínio | Camada de dados | Camada de dados |
| Transação | Fora (unidade de trabalho) | Frequente na própria operação | Frequente |

Se o objeto que se chama "repositório" tem um método por operação de tabela, recebe parâmetro de transação ou devolve estruturas de persistência, é um DAO com nome de repositório. O assunto de gateways e mapeadores está em [17](./17-padroes-de-mapeamento-objeto-relacional-no-codigo.md); o repositório normalmente se apoia em um mapeador e fica acima dele.

**Fronteira deste tópico.** O repositório define *o que* o domínio pede ao armazenamento. Otimização de consultas, índices, paginação e N+1 ficam em [banco de dados: acesso a dados pela aplicação](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md) e [otimização de consultas](../banco-de-dados/10-otimizacao-de-consultas.md). Confirmação transacional e rastreamento de mudanças estão em [19](./19-unidade-de-trabalho-e-fronteira-transacional.md). Modelos de leitura e projeções em CQRS estão em [arquitetura-e-estilos](../arquitetura-e-estilos/). Cache de resultados está em [escalabilidade-e-performance](../escalabilidade-e-performance/). Dublês e estratégia de teste de persistência estão em [testes-e-qualidade](../testes-e-qualidade/).

## Regras

1. **DEVE** existir no máximo um repositório por raiz de agregado, e nenhum para entidades internas ou objetos de valor. Porque: a raiz protege as invariantes e a consistência; acesso direto a parte do agregado as contorna.
2. **DEVE** definir a interface do repositório no domínio (ou na camada que o consome) e a implementação na infraestrutura. Porque: a dependência aponta para o domínio, que passa a ser testável e independente da tecnologia de armazenamento.
3. **DEVE** devolver agregados completos e consistentes do domínio, nunca linhas, registros, entidades de mapeamento ou estruturas de persistência. Porque: a estrutura de persistência vazada obriga o domínio a conhecer o esquema.
4. **DEVE** carregar o agregado inteiro de forma que suas invariantes possam ser verificadas ao alterá-lo. Porque: agregado parcial leva a regra aplicada sobre estado incompleto.
5. **DEVE** nomear os métodos com a intenção de negócio (`pedidosAbertosDoCliente`, `contasVencidasAte(data)`), não com o mecanismo (`selecionarPorColuna`, `executarConsulta`). Porque: o nome deve funcionar como linguagem do domínio e esconder o como.
6. **DEVE** manter regra de negócio fora do repositório. Ele carrega, grava e localiza; decisões ficam em agregados, serviços de domínio e serviços de aplicação ([11](./11-organizacao-da-logica-de-negocio.md), [16](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md)). Porque: regra no repositório fica invisível ao modelo e se duplica ao trocar a implementação.
7. **DEVE** deixar a demarcação da transação fora do repositório (a cargo da unidade de trabalho ou do serviço de aplicação). Porque: um repositório que recebe parâmetro de transação já perdeu a abstração, e a unidade de consistência é o agregado, não a chamada isolada.
8. **DEVE** expor interface mínima: `adicionar`, `obter por identidade` (e `remover`, se o negócio permite), mais consultas nomeadas que o domínio realmente usa. Porque: cada método extra amplia a superfície que a implementação em memória e a real precisam manter.
9. **DEVERIA** omitir operações que o negócio proíbe (exclusão física, atualização livre). Porque: a interface deve expressar o que o domínio permite; exclusão lógica costuma ser um comportamento do agregado.
10. **DEVERIA** devolver ausência de forma explícita (tipo opcional ou erro de "não encontrado") em `obter`. Porque: valor nulo silencioso empurra a falha para longe da causa.
11. **DEVERIA** ter uma implementação em memória, simples (coleção indexada pela identidade), usada nos testes de regra de negócio. Porque: o custo de criá-la mede a simplicidade da interface; se for difícil, a abstração está complicada demais.
12. **DEVERIA** consultar um mesmo repositório com poucas consultas nomeadas, e levar critérios combináveis para uma especificação apenas quando o domínio já a usa ([14](./14-servicos-de-dominio-fabricas-e-especificacoes.md)). Porque: especificação é conceito de negócio; usá-la só como montador de consulta é preocupação de acesso a dados.
13. **DEVERIA** deixar a tradução do critério do domínio para a consulta do armazenamento dentro da implementação da infraestrutura. Porque: o domínio não deve depender da linguagem de consulta nem de seus construtos.
14. **DEVERIA** servir telas, relatórios e consultas de leitura por um caminho separado (serviço de consulta que devolve objetos de leitura), não por métodos adicionais no repositório. Porque: o repositório é do lado de escrita do modelo e é desenhado em torno do agregado; leitura precisa de formas diferentes e de junções livres.
15. **DEVERIA** testar a implementação real contra um armazenamento real (teste de integração), além de usar a versão em memória nos testes de regra. Porque: o fake não prova que o mapeamento, as consultas e a concorrência funcionam.
16. **EVITAR** repositório genérico que oferece o mesmo conjunto de operações para qualquer entidade (`obterTodos`, `atualizar`, `excluir`, `buscar(criterio)`). Porque: perde a intenção, expõe operações que o domínio proíbe e vira um invólucro vazado sobre o mecanismo de acesso. Uma base genérica restrita a raízes de agregado, só para reutilizar o código interno de cada repositório específico, é aceitável.
17. **EVITAR** que o chamador monte consultas livres sobre o repositório (receber uma consulta composável, um construtor de filtros ou uma expressão do mecanismo de acesso). Porque: o repositório deixa de ser abstração e o comportamento passa a depender do provedor.
18. **EVITAR** método que devolve "agregado com extras" (`pedidoComClienteEEstoque`) ou carrega dados de outro agregado para atender uma tela. Porque: indica que a fronteira do agregado está errada ou que o caso é de leitura.
19. **EVITAR** projeções parciais da raiz no repositório de escrita. Porque: o agregado deve ser sempre inteiro; exceção justificada só quando carregá-lo completo afeta de forma medida um caso de uso crítico, e nesse caso o caminho é um serviço de leitura.
20. **EVITAR** criar repositório sobre uma abstração que já o oferece sem que haja ganho concreto (ver Decisões). Porque: camada que apenas repassa chamadas aumenta custo de manutenção sem proteger nada.
21. **EVITAR** exigir repositório em todo o sistema por convenção. Porque: em partes que são apenas manipulação de dados, sem domínio rico, o repositório vira indireção sem objetivo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há modelo de domínio com agregados e invariantes | Um repositório por raiz de agregado, interface no domínio | Use acesso direto a dados ou roteiro de transação ([11](./11-organizacao-da-logica-de-negocio.md)); repositório não protege nada |
| A parte do sistema é CRUD sem regra relevante | Não crie repositório; use a biblioteca de acesso direto ou um gateway ([17](./17-padroes-de-mapeamento-objeto-relacional-no-codigo.md)) | Se surgir regra, introduza o repositório quando ela aparecer |
| A biblioteca de mapeamento já faz o papel de coleção e rastreia mudanças | Decida pelo ganho concreto: repositório próprio se a interface do domínio é mais estreita e simplifica testes, ou se há risco real de trocar o mecanismo | Se nenhum desses ganhos existe, use a biblioteca direto dentro da camada de aplicação e não adicione camada redundante |
| O domínio deve ser testável sem armazenamento | Interface no domínio e implementação em memória para testes de regra | Teste contra o armazenamento real quando o repositório tem pouca lógica a isolar |
| A necessidade é obter o agregado por identidade e adicionar | Interface mínima (`obter`, `adicionar`) | Acrescente consultas nomeadas só quando o caso de uso exigir |
| A consulta é do negócio e se repete (ex.: "contas vencidas") | Método nomeado no repositório | Se o critério varia muito e é conceito do domínio, use especificação traduzida na infraestrutura |
| O critério vem de filtros livres de tela ou relatório | Serviço de consulta separado que devolve objetos de leitura | Nunca adicione `buscar(filtroLivre)` ao repositório do agregado |
| Vários repositórios por tabela parecem necessários | Revise as fronteiras: quase sempre o agregado está errado ou é caso de leitura | Se de fato são entidades independentes, cada uma é raiz do seu agregado |
| Uma invariante exige olhar mais de um agregado (ex.: unicidade) | Resolva fora do agregado: serviço de domínio com consulta, restrição de unicidade no armazenamento, ou consistência eventual | Não carregue o outro agregado dentro do primeiro |
| Já existe repositório genérico e ele está inchando | Reduza a base genérica a reaproveitamento interno; exponha interfaces específicas por agregado | Se só serve de invólucro fino, remova |
| Quer reaproveitar código entre implementações | Base genérica restrita a raízes de agregado, com interface específica por cima | Evite expor a base genérica ao código de negócio |

> Nota (posição minoritária): parte dos autores recusa o repositório sobre bibliotecas de mapeamento modernas e prefere usar o mecanismo de acesso diretamente, com o comportamento do agregado no próprio agregado e com testes de integração contra o armazenamento real. O argumento é que o repositório esconde detalhes importantes da persistência e que, com CQRS, ele quase não faz falta. A posição dominante em DDD mantém o repositório como a forma de dar ao domínio uma interface estreita e testável, mas reconhece que ele não é obrigatório: o agregado e o modelo rico importam mais.

> Nota (posição minoritária sobre repositório genérico): alguns autores defendem uma interface genérica por tipo, com consultas específicas na interface derivada, como forma de reaproveitar código. A crítica dominante é que a interface genérica expõe operações que a entidade não deveria permitir (por exemplo, exclusão física) e esvazia a linguagem do domínio.

## Checklist

**Ao planejar**

- [ ] Os agregados e suas raízes estão definidos ([13](./13-agregados.md)) antes de criar qualquer repositório.
- [ ] Há exatamente um repositório por raiz, e nenhum por tabela ou entidade interna.
- [ ] A interface está no domínio, na linguagem do negócio, com métodos de intenção.
- [ ] Está definido quem demarca a transação (unidade de trabalho ou serviço de aplicação), nunca o repositório.
- [ ] Está decidido o estilo (coleção ou persistência) e, se for coleção, quem rastreia mudanças.
- [ ] As leituras de tela e relatório têm caminho próprio fora do repositório.
- [ ] Foi avaliado se a biblioteca de mapeamento já cobre o papel e se o repositório traz ganho concreto.
- [ ] Há plano de implementação em memória para testes de regra e de teste de integração para a real.

**Ao revisar**

- [ ] Nenhum método devolve linha, registro, entidade de mapeamento ou estrutura de persistência ao domínio.
- [ ] Nenhuma consulta composável ou construto do mecanismo de acesso atravessa a interface.
- [ ] Nenhuma regra de negócio mora no repositório.
- [ ] O repositório não recebe parâmetro de transação nem confirma a transação por conta própria.
- [ ] Não há métodos "com extras" nem carga de outro agregado.
- [ ] O repositório genérico, se existir, só reaproveita código interno e não é visível ao código de negócio.
- [ ] Os métodos de consulta são poucos, nomeados e usados.
- [ ] A implementação em memória cabe em poucas linhas; se não cabe, a interface está grande demais.
- [ ] Existe teste de integração da implementação real.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Um repositório por tabela do banco | Reagrupar por agregado; só a raiz tem repositório |
| Método de repositório devolve linhas, registros ou entidades de mapeamento | Mapear para o agregado do domínio dentro da implementação |
| Regra de negócio (cálculo, validação, decisão) dentro do repositório | Mover para o agregado ou serviço de domínio; o repositório só localiza e persiste |
| Interface com `obterTodos`, `atualizar`, `excluir`, `buscar(criterio)` para qualquer tipo | Interface específica por agregado com métodos de intenção |
| Chamador monta filtro livre, ordenação e paginação sobre o repositório | Consulta nomeada, ou serviço de leitura separado |
| Parâmetro de transação em cada método | Mover a demarcação para a unidade de trabalho ([19](./19-unidade-de-trabalho-e-fronteira-transacional.md)) |
| Repositório que apenas repassa chamadas à biblioteca de mapeamento sem tornar a interface mais estreita | Remover a camada, ou estreitar a interface ao que o domínio precisa |
| Métodos `obterComXeY` para atender telas | Serviço de consulta separado, ou rever a fronteira do agregado |
| Testes de regra só com dublê do repositório, nunca contra o armazenamento real | Manter também teste de integração da implementação real |
| Repositório que confirma a transação ao final de cada método | Remover a confirmação; quem coordena o caso de uso confirma uma vez |
| Interface do repositório fica na infraestrutura e o domínio importa a implementação | Mover a interface para o domínio e inverter a dependência |
| Consulta específica da tela cresce o repositório até dezenas de métodos | Separar leitura do repositório de escrita |

## Exemplo agnóstico

Interface no domínio (pseudocódigo):

```
interface RepositorioDePedidos:
    adicionar(pedido: Pedido) -> vazio
    obter(id: IdPedido) -> Pedido ou NaoEncontrado
    pedidosAbertosDoCliente(idCliente: IdCliente) -> lista de Pedido
    // sem atualizar, sem excluir, sem buscar(criterio), sem transação
```

Implementação em memória (testes de regra):

```
classe RepositorioDePedidosEmMemoria implementa RepositorioDePedidos:
    pedidos = mapa de IdPedido -> Pedido

    adicionar(p): pedidos[p.id] = p
    obter(id): pedidos[id] ou NaoEncontrado
    pedidosAbertosDoCliente(c): [p for p in pedidos.valores se p.cliente == c e p.estaAberto()]
```

Implementação de infraestrutura (esquema neutro): carrega a linha de `pedido` e as linhas de `item_pedido` e monta o agregado; grava o agregado inteiro (o estado do pedido e dos itens) sob a transação aberta pela unidade de trabalho, não dentro do repositório.

Uso na camada de aplicação (a transação é aberta pelo chamador):

```
casoDeUso cancelarPedido(idPedido):
    dentro de transacao:
        pedido = repositorio.obter(idPedido)
        pedido.cancelar()          // a regra vive no agregado
        // estilo coleção: a unidade de trabalho percebe a mudança
        // estilo persistência: repositorio.salvar(pedido)
```

Leitura de tela fora do repositório:

```
interface ConsultaDeResumoDePedidos:
    resumosDoCliente(idCliente, pagina) -> lista de ResumoDePedido  // objeto de leitura, não é Pedido
```

A implementação da consulta pode juntar tabelas livremente, devolve objetos achatados para a tela e não passa por regras de agregado; ela não altera nada.

## Referências

**Livros**

- Harry Percival, Bob Gregory, *Architecture Patterns with Python*, cap. 2 (Repository Pattern) — https://www.cosmicpython.com/book/chapter_02_repository.html — embasa: repositório como ilusão de coleção em memória, interface abstrata e adaptadores, repositório fake em memória e sinal de que "se é difícil de fazer o fake, a abstração é complicada", custos e benefícios, uso sem domínio rico, confirmação fora do repositório.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, entrada Repository do catálogo (página oficial do autor) — https://martinfowler.com/eaaCatalog/repository.html — embasa: definição (intermediário entre domínio e mapeamento com interface de coleção), consultas declarativas, uso com modelo de domínio complexo; entrada Data Mapper — https://martinfowler.com/eaaCatalog/dataMapper.html — embasa: o repositório se apoia em uma camada de mapeamento.
- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, cap. 6 (Repositories) (não aberto: citado por conhecimento consolidado) — embasa: repositório só para raízes de agregado, ilusão de coleção, interface na linguagem do domínio; confirmado pelo guia da Microsoft e pela página da Three Dots abaixo.
- Vaughn Vernon, *Implementing Domain-Driven Design*, cap. 12 (Repositories) (não aberto: citado por conhecimento consolidado; a distinção repositório sobre agregados × DAO sobre tabelas aparece no texto de Freestone abaixo) — embasa: estilo orientado a coleção × orientado a persistência.

**Artigos/papers**

- Eric Evans, Martin Fowler, *Specifications* — https://martinfowler.com/apsupp/spec.pdf — embasa: especificação como critério booleano (`isSatisfiedBy`) usado para validação, seleção e construção sob encomenda; estratégias de implementação (codificada, parametrizada, composta); desacoplar a declaração do critério do objeto selecionado.

**Blogs**

- Jimmy Bogard, *DDD: Repository Implementation Patterns* — https://lostechies.com/jimmybogard/2009/09/03/ddd-repository-implementation-patterns — embasa: três desenhos de interface (genérica por tipo, método genérico, por papel), perda de intenção e exposição de operações indevidas, tendência de repositório por papel a virar objeto de consulta.
- Jay Freestone, *You might not need the repository pattern* — https://dev.to/jayfreestone/you-might-not-need-the-repository-pattern-46b — embasa: repositório que vira DAO em roupa de DDD, vazamento de transação, métodos fora do escopo do agregado, quando o repositório sobre biblioteca de mapeamento não se paga, alternativas.
- R. Choffardet, *Stop using generic repository* — https://rchoffardet.github.io/articles/4-stop-using-generic-repository/ — embasa: repositório genérico reinventa a biblioteca de mapeamento com menos recursos e cresce em parâmetros e exceções.

**Sites/guias de referência**

- Microsoft Learn, *Designing the infrastructure persistence layer* — https://learn.microsoft.com/en-us/dotnet/standard/microservices-architecture/microservice-ddd-cqrs-patterns/infrastructure-persistence-layer-design — embasa: um repositório por raiz de agregado e nunca por tabela, interface no domínio e implementação na infraestrutura, base genérica restrita a raízes, diferença para a camada de acesso a dados, testes sem banco, leitura por consultas fora do domínio, repositório não obrigatório (com a objeção de Bogard).
- Three Dots Labs, *Repository Pattern* — https://academy.threedots.tech/knowledge/repository-pattern/ — embasa: repositório trabalha com objetos de domínio e não com linhas, repositório por tabela como erro comum, implementação em memória para testes de regra e banco real para integração.
- ABP Framework, *Repositories — best practices* — https://abp.io/docs/latest/framework/architecture/best-practices/repositories — embasa: repositório só para raiz de agregado, interface na camada de domínio, não expor consulta composável à aplicação, evitar projeções parciais e classes compostas.
