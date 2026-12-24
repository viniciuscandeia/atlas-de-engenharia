---
assunto: design-de-codigo
topico: organizacao-da-logica-de-negocio
resumo: Como estruturar as regras de negócio no código — roteiro de transação, módulo de tabela, modelo de domínio e camada de serviço — com o critério de escolha pela complexidade da lógica, modelo anêmico × rico, onde cada regra mora, sinais de esgotamento e migração gradual.
quando_ler: ao decidir como organizar regras de negócio numa funcionalidade ou serviço novo, ao ver regra espalhada em controladores/consultas/interface, ao avaliar se um modelo anêmico é problema, ou ao planejar a migração de roteiros de transação para modelo de domínio.
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/13-agregados, design-de-codigo/14-servicos-de-dominio-fabricas-e-especificacoes, design-de-codigo/16-servicos-de-aplicacao-e-objetos-de-transferencia, design-de-codigo/17-padroes-de-mapeamento-objeto-relacional-no-codigo, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/26-calibragem-do-design-ao-contexto, banco-de-dados/14-logica-no-banco, arquitetura-e-estilos, planejamento-e-requisitos]
---
# Organização da lógica de negócio: roteiro de transação, modelo de domínio e camada de serviço

## Conceitos

**Lógica de negócio** (ou lógica de domínio) é o conjunto de validações, cálculos, decisões e transições de estado que representam as regras do negócio, independentemente de como a requisição chega (interface, API, tarefa agendada) e de como os dados são guardados. Organizá-la é escolher **onde essas regras moram e que forma o código toma**. A escolha define o custo de mudar uma regra daqui a um ano, e o custo cresce de modo diferente conforme o padrão.

Os quatro padrões de referência (Fowler, catálogo de padrões de aplicações corporativas):

| Padrão | Estrutura | Unidade de organização |
|---|---|---|
| **Roteiro de transação** (*transaction script*) | Um procedimento por operação do sistema. Cada procedimento valida, calcula, lê e grava de ponta a ponta, chamando o armazenamento diretamente ou por um invólucro fino. Subrotinas comuns podem ser extraídas. | A operação (caso de uso) |
| **Módulo de tabela** (*table module*) | Uma instância por tabela ou visão, com procedimentos que operam sobre **todas** as linhas, normalmente recebidas como um conjunto de registros genérico. | A tabela |
| **Modelo de domínio** (*domain model*) | Rede de objetos em que cada objeto representa um conceito do negócio (da empresa à linha de pedido) e combina **dados e comportamento**. Pode usar herança, estratégias e polimorfismo para eliminar condicionais. | O conceito de negócio (uma instância por registro lógico) |
| **Camada de serviço** (*service layer*) | Fronteira de operações que a aplicação oferece a seus clientes (interfaces, integrações, cargas). Coordena a resposta, controla a transação e delega. **Não é uma alternativa aos três acima**: pode ficar sobre qualquer um deles. | O caso de uso, visto de fora |

**Modelo anêmico.** Objetos nomeados com substantivos do domínio e cheios de relacionamentos, mas quase sem comportamento: apenas leitores e gravadores de atributos. As regras ficam em objetos de serviço que calculam e empurram o resultado de volta para esses objetos. Fowler o classifica como antipadrão porque paga o custo do modelo de domínio (camada de mapeamento objeto-relacional, objetos por registro) sem colher o benefício (comportamento junto dos dados), e na prática é um roteiro de transação disfarçado. A posição **deliberada** equivalente é o **modelo de persistência**: entidades que espelham as tabelas, sem pretensão de proteger invariantes, escolhidas conscientemente para domínios dirigidos a dados (ver Nota minoritária).

**Modelo de domínio simples × rico.** O simples segue o esquema de armazenamento (um objeto por tabela) e pode usar registro ativo; o rico diverge do esquema, com muitos objetos pequenos e interligados, e costuma exigir um mapeador de dados para isolar o modelo do banco. Ver [17-padroes-de-mapeamento-objeto-relacional-no-codigo](./17-padroes-de-mapeamento-objeto-relacional-no-codigo.md).

**Complexidade da lógica** é o eixo de escolha: quantidade e variedade de regras, frequência de mudança e interação entre elas (validações condicionais, cálculos derivados que dependem de tipo, data ou contexto). Não é o tamanho do esquema de dados: um esquema grande com regras triviais continua sendo um problema de dados, não de lógica.

**Modelo mental (curva de custo).** Roteiro de transação tem custo inicial mínimo, e o esforço por regra nova cresce à medida que as regras se acumulam (duplicação, ramificações, scripts que chamam scripts). Modelo de domínio tem custo inicial alto (modelagem, mapeamento, prática da equipe), mas o custo marginal por regra nova cresce devagar. O ponto de cruzamento depende da complexidade e da familiaridade da equipe. Como migrar de roteiros para modelo de domínio é mais difícil do que começar com o modelo, a decisão inicial importa; ainda assim, a migração é feita em passos (regra "Migrar" abaixo).

**Fronteira com outros tópicos.** Este tópico trata do *critério de escolha e da distribuição das regras*. Aprofundam: [entidades e objetos de valor](./12-entidades-e-objetos-de-valor.md), [agregados](./13-agregados.md), [serviços de domínio, fábricas e especificações](./14-servicos-de-dominio-fabricas-e-especificacoes.md), [serviços de aplicação e casos de uso](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md), [repository](./18-repository.md) e [unidade de trabalho](./19-unidade-de-trabalho-e-fronteira-transacional.md). Camadas e arquiteturas como estilo estão em [arquitetura-e-estilos](../arquitetura-e-estilos/); classificação de subdomínios em [planejamento-e-requisitos](../planejamento-e-requisitos/); regras em funções e gatilhos do banco em [14-logica-no-banco](../banco-de-dados/14-logica-no-banco.md).

## Regras

1. **DEVE** escolher o padrão de organização pela complexidade da lógica de negócio (quantidade, variedade, volatilidade das regras), e registrar a escolha e o gatilho de revisão. Porque: o mesmo padrão que é a melhor escolha para regras simples é a pior para regras ricas, e inversamente.
2. **DEVE** usar roteiro de transação (ou registro ativo, quando o modelo de dados é complexo e a lógica não) quando as regras são poucas e estáveis: verificações de nulidade, somas, validações de campo, fluxos de entrada e saída de dados. Porque: o custo inicial menor entrega mais rápido, e o modelo de domínio só se paga quando há lógica a organizar.
3. **DEVE** adotar modelo de domínio quando as regras são numerosas, variadas e mudam com frequência (validações condicionais, cálculos que variam por tipo, data ou contexto, regras que dependem do estado de vários conceitos). Porque: polimorfismo, estratégias e objetos que guardam as próprias regras reduzem duplicação e mantêm a coerência que procedimentos corridos perdem.
4. **DEVE** manter regras de negócio **fora** de controladores, camada de apresentação, consultas de leitura e mapeadores/repositórios. Porque: a lógica no ponto de entrada é duplicada em cada novo cliente (segunda interface, tarefa agendada, importação) e só é testável pela interface.
5. **DEVE** colocar uma invariante de um conceito (uma regra que precisa valer sempre sobre o estado dele) **no próprio objeto** que guarda esse estado, quando o padrão adotado é modelo de domínio. Porque: se a invariante mora num serviço, qualquer outro chamador pode violá-la ao alterar o objeto diretamente.
6. **DEVE** colocar orquestração (carregar, verificar contra o estado atual, chamar a regra, persistir, publicar, controlar a transação) na camada de serviço/caso de uso, e a regra de negócio no domínio. Porque: orquestração é trabalho repetitivo e igual em toda operação; separá-la permite testar e mudar a regra sem reescrever o encanamento.
7. **DEVE** tratar o modelo anêmico como decisão explícita: ou se assume como **modelo de persistência** (domínio dirigido a dados, sem fingir invariantes) ou se evolui para modelo rico. Porque: o pior caso é o intermediário acidental, com custo de modelo de domínio e comportamento de roteiro de transação.
8. **DEVERIA** começar com a abordagem mais simples que cobre as regras conhecidas e migrar quando surgirem os sinais de esgotamento (seção Decisões), em vez de adotar modelo de domínio por antecipação. Porque: sem regras complexas reais, o modelo de domínio é complexidade acidental, e padrões táticos aplicados a lógica simples só produzem camadas vazias.
9. **DEVERIA** concentrar o investimento de modelagem rica no núcleo do domínio (o que dá valor diferenciado) e aceitar abordagens mais simples nas áreas periféricas. Porque: um modelo perfeito do sistema todo não vale o custo.
10. **DEVERIA** introduzir camada de serviço quando há mais de um cliente para as mesmas operações, ou quando orquestração começa a vazar para os controladores. Porque: com um único cliente e lógica pequena, ela é só uma camada a mais.
11. **DEVERIA** manter a camada de serviço **fina**: coordena, controla a transação e delega; as regras vão para o domínio. Porque: serviço que acumula regras reconstrói um roteiro de transação por cima de objetos sem comportamento.
12. **DEVE** isolar o modelo de domínio de persistência, apresentação e framework (objetos simples, sem dependência de infraestrutura, na linguagem do negócio). Porque: regras mudam com frequência, e acoplar o domínio às camadas vizinhas torna cada mudança cara.
13. **DEVE** migrar de roteiros de transação para modelo de domínio em passos pequenos, com testes cobrindo o comportamento observável, extraindo uma regra por vez para o objeto que detém o estado. Porque: a reescrita em bloco combina risco e prazo, e o comportamento só é preservado com testes.
14. **EVITAR** roteiros que chamam outros roteiros para compartilhar lógica. Porque: cria dependência oculta entre operações e é o sintoma mais comum de que o padrão se esgotou.
15. **EVITAR** objetos de domínio com getters e setters públicos sobre coleções internas quando o objetivo é um modelo rico. Porque: o chamador altera o estado sem passar pelas regras; exponha comandos com nome de negócio (`cancelar`, `confirmar`), não gravação de campos.
16. **EVITAR** misturar lógica de apresentação ou de acesso a dados dentro dos objetos de domínio. Porque: colocar a regra no domínio não autoriza trazer junto formatação, persistência ou chamadas externas; a separação em camadas continua valendo.
17. **EVITAR** escolher o padrão pelo tamanho do esquema de dados. Porque: esquema grande com regras triviais pede registro ativo ou roteiro, não modelo rico.
18. **EVITAR** duplicar a mesma regra entre o código da aplicação e rotinas do banco. Porque: duas fontes da regra divergem e corrompem dados; decida uma casa para cada regra (ver [14-logica-no-banco](../banco-de-dados/14-logica-no-banco.md)).
19. **EVITAR** transformar todo substantivo em objeto de domínio rico e todo verbo em serviço por reflexo. Porque: resulta em monólito anêmico; a granularidade correta vem das regras e invariantes reais.

## Decisões

**Escolha do padrão pela complexidade da lógica**

| Se | Faça | Senão |
|---|---|---|
| Lógica simples (validações de campo, somas, poucas regras estáveis), dados simples | Roteiro de transação, com subrotinas por assunto | Suba um nível na linha seguinte |
| Lógica simples, mas modelo de dados complexo e o acesso a dados é o maior encargo | Registro ativo (ver [17](./17-padroes-de-mapeamento-objeto-relacional-no-codigo.md)), com roteiros de transação por cima | — |
| Lógica de tamanho médio e o restante da aplicação já gira em torno de conjuntos de registros tabulares genéricos (relatórios, agregações) | Módulo de tabela, testável sobre conjuntos de registros em memória | Modelo de domínio simples |
| Regras numerosas, variadas e voláteis (validação e cálculo dependentes de tipo, data, contexto) | Modelo de domínio (simples se objetos e tabelas se parecem; rico com mapeador de dados se divergem) | Mantenha roteiro e registre o gatilho de migração |
| Equipe sem prática em objetos, sem acesso a especialista de domínio, prazo apertado, domínio dirigido a dados | Roteiro de transação ou modelo de persistência assumido | Invista em prática e modelagem se o domínio é o diferencial do produto |
| Dúvida entre os dois, regras ainda não conhecidas | Comece pelo roteiro de transação, isolado em operações pequenas, com teste por operação | — |

**Onde colocar cada tipo de regra (com modelo de domínio)**

| A regra... | Mora em | Porque |
|---|---|---|
| ...é uma invariante de um conceito (valor sempre positivo, transição de estado válida, limite de itens) | No objeto que guarda o estado (entidade, objeto de valor ou raiz de agregado, ver [12](./12-entidades-e-objetos-de-valor.md) e [13](./13-agregados.md)) | Garante a regra em qualquer chamador |
| ...cálculo que depende só de dados de um objeto | Método desse objeto | Comportamento junto do dado |
| ...envolve vários objetos de domínio e não pertence naturalmente a nenhum (cálculo de imposto sobre um carrinho, alocação entre lotes) | Serviço de domínio sem estado, nomeado pelo conceito de negócio (ver [14](./14-servicos-de-dominio-fabricas-e-especificacoes.md)) | Evita forçar um dono artificial |
| ...é uma política variável por tipo/contexto | Objeto de estratégia ou polimorfismo no domínio | Substitui condicionais por tipo |
| ...é coordenar o fluxo de um caso de uso: carregar, verificar existência e permissão, chamar o domínio, persistir, publicar, controlar transação | Camada de serviço / caso de uso (ver [16](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md)) | Orquestração não é regra de negócio |
| ...é formato de entrada/saída, códigos de resposta, serialização | Ponto de entrada (controlador, cliente de mensagens) | É preocupação de entrega |
| ...é recorte e projeção de leitura sem regra de negócio | Consulta de leitura dedicada; nunca embutir decisão de negócio nela | Consulta com regra duplica o domínio |
| ...é uma regra com valor de integridade em nível de dado (unicidade, chave estrangeira) | Banco, além da verificação amigável na aplicação | Última linha de defesa contra concorrência |

**Uma regra pertence ao objeto, ao serviço de domínio ou ao caso de uso?** Pergunte, em ordem:

1. A regra só precisa dos dados de um objeto? **Objeto.**
2. Ela precisa de vários objetos de domínio, não tem dono natural, é conceito do negócio e não tem estado próprio? **Serviço de domínio.**
3. Ela é uma decisão de negócio ou um passo do fluxo (carregar, persistir, transacionar, notificar)? Se é decisão, volte à 1 ou 2; se é passo de fluxo, **caso de uso**.
4. Um serviço está muito envolvido com o estado de um conjunto de objetos, lendo seus campos para decidir? Isso indica comportamento deslocado: **mova para os objetos**.

**Camada de serviço**

| Se | Faça | Senão |
|---|---|---|
| Há mais de um cliente para as mesmas operações (interfaces, integrações, cargas), ou operações envolvem transação entre vários recursos | Camada de serviço como fronteira única das operações | Controladores finos chamando diretamente o domínio |
| A orquestração começa a aparecer nos controladores | Extrair para a camada de serviço | Mantenha o controlador, enquanto ele só adapta entrada e saída |
| Domínio é rico | Serviço fino que delega ao domínio | — |
| Domínio é anêmico por escolha | A "camada de serviço" é, na prática, o próprio roteiro de transação: assuma isso e organize por caso de uso | Evite fingir que há modelo por trás |

**Sinais de que roteiros de transação cresceram além do sustentável** (qualquer combinação justifica reavaliar):

- Regra nova obriga a editar vários roteiros, ou a mesma regra existe com pequenas variações em mais de um.
- Roteiros chamam outros roteiros para reaproveitar lógica.
- Uma mudança numa regra tem efeito colateral em outra operação.
- Um único roteiro mistura muitas preocupações e cresce sem fronteira clara.
- Testar uma regra exige montar todas as dependências do roteiro (armazenamento, serviços externos), em vez de testá-la isolada.
- Os mesmos condicionais por tipo ou por contexto se repetem em vários pontos.

**Migração gradual de roteiros para modelo de domínio**

| Passo | Ação | Verificação |
|---|---|---|
| 1 | Cobrir o roteiro com testes do comportamento observável (entrada e resultado) | Testes passam antes de mexer |
| 2 | Identificar uma regra coesa (validação, cálculo, transição de estado) e o objeto que detém os dados dela | Regra tem dono óbvio |
| 3 | Extrair a regra para método desse objeto; o roteiro passa a chamá-lo | Testes continuam passando |
| 4 | Esconder o estado: trocar escrita direta de campos por comandos nomeados; fechar coleções internas | Nenhum chamador altera o estado fora do objeto |
| 5 | Repetir para as demais regras, começando pelas mais duplicadas ou mais voláteis | Roteiro vai encolhendo |
| 6 | Quando o roteiro virou "carregar, chamar o domínio, salvar", ele é um caso de uso fino: consolidar na camada de serviço | Roteiro sem regra de negócio |
| 7 | Só então, se houver invariantes entre vários objetos, definir agregados e fronteiras transacionais (ver [13](./13-agregados.md)) | Cada transação altera um agregado, salvo exceção registrada |

Para o cotidiano da refatoração e dos testes de caracterização, ver [23-refatoracao](./23-refatoracao/INDICE.md) e [24-codigo-legado-e-costuras](./24-codigo-legado-e-costuras.md). Para a calibragem geral do quanto de design aplicar, [26-calibragem-do-design-ao-contexto](./26-calibragem-do-design-ao-contexto.md).

**Impedir o espalhamento de regras em controladores e consultas**

| Se | Faça | Senão |
|---|---|---|
| Controlador contém `se` sobre estado de negócio, cálculo ou validação que não é de formato | Mover para o caso de uso ou para o domínio; o controlador só traduz entrada, chama uma operação e traduz saída | — |
| Consulta de leitura calcula ou decide algo de negócio (filtro de elegibilidade, preço derivado) | Reutilizar a regra do domínio (ou a especificação) em vez de reescrevê-la em SQL ou na projeção | Se o desempenho exige a regra na consulta, documente a duplicação e teste a equivalência |
| Interface valida regra de negócio para dar feedback rápido | Mantenha a verificação como conveniência, mas a regra autoritativa executa no servidor | Nunca confiar apenas na validação do cliente |
| Mais de um ponto de entrada executa a mesma operação | Todos chamam a mesma operação da camada de serviço | — |

> Nota (posição minoritária 1 — o que a camada de serviço contém): a descrição de catálogo de Fowler diz que a camada de serviço "contém a lógica de negócio" da aplicação e controla transações, enquanto a posição dominante nas fontes de DDD e na literatura de arquitetura (a que este tópico adota) é que ela é **fina** e só orquestra, com as regras no domínio. As duas convergem se se lê "lógica de negócio" como "lógica da aplicação": coordenação do caso de uso. Quando o domínio é simples, uma camada de serviço que concentra a lógica equivale, na prática, a um roteiro de transação organizado por caso de uso: é o mesmo padrão com outro nome.

> Nota (posição minoritária 2 — anêmico como antipadrão): Fowler classifica o modelo anêmico como antipadrão por violar o desenho orientado a objetos (dados e comportamento juntos). Jimmy Bogard sustenta que o rótulo se aplica a uma tentativa fracassada de modelo de domínio, não a um **modelo de persistência** escolhido de propósito para sistemas de formulário sobre dados e gestão de registros, e que, nesses casos, anemia deliberada é aceitável. Este tópico adota ambas: o anêmico é defeito quando é acidental ou finge ser modelo de domínio, e é escolha legítima quando declarada e adequada à complexidade.

> Nota (posição minoritária 3 — módulo de tabela): há autores que veem o módulo de tabela como obstáculo para um modelo de domínio rico porque prende as regras à estrutura relacional (posição relatada em resumos secundários). A orientação adotada: ele é válido onde a aplicação já é dirigida a conjuntos de registros tabulares e as regras são simples, e deixa de servir quando surgem polimorfismo e relações entre instâncias, que ele suporta mal.

## Checklist

**Ao planejar**

- [ ] A complexidade da lógica foi avaliada (quantidade de regras, variedade por tipo/contexto, frequência de mudança) e o padrão escolhido por ela, não pelo tamanho do esquema de dados?
- [ ] Está registrado por que se escolheu o padrão e qual sinal obrigaria a revisão?
- [ ] A equipe tem prática com o padrão escolhido, ou há plano de capacitação (modelo de domínio exige prática)?
- [ ] Para o modelo anêmico: é assumido como modelo de persistência, e o domínio realmente é dirigido a dados?
- [ ] Existe mais de um cliente para as mesmas operações? Se sim, há uma camada de serviço única para elas?
- [ ] Está definido onde moram: invariantes, orquestração, formato de entrada/saída, regras duplicadas na consulta?
- [ ] Está decidido se alguma regra vai para o banco, e que ela não será duplicada na aplicação?
- [ ] As áreas centrais do domínio receberão o modelo rico e as periféricas, abordagem simples?

**Ao revisar**

- [ ] Controladores só adaptam entrada e saída e chamam uma operação? Não contêm `se` de negócio?
- [ ] Consultas de leitura não tomam decisões de negócio que o domínio também toma?
- [ ] Cada invariante vale por construção (no objeto), ou depende de que cada chamador "lembre" de aplicá-la?
- [ ] Serviços são finos (carregar, chamar, persistir)? Algum lê vários campos de um objeto para decidir (comportamento deslocado)?
- [ ] Há roteiros chamando roteiros, regra duplicada com variações ou condicionais por tipo repetidos?
- [ ] Objetos de domínio têm comandos com nome de negócio, em vez de setters públicos e coleções expostas?
- [ ] O domínio está livre de infraestrutura, apresentação e acesso a dados?
- [ ] A regra do domínio é testável isolada, sem armazenamento nem interface?
- [ ] Nenhuma regra existe em duas casas (aplicação e banco) sem a equivalência testada?
- [ ] Se há modelo de domínio, ele contém comportamento? Senão, a estrutura é modelo de persistência declarado?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Modelo anêmico acidental:** objetos só com leitores/gravadores, regras em serviços "gerenciadores", camada de mapeamento completa | Declarar modelo de persistência e simplificar (registro ativo/roteiro), ou mover regras para os objetos |
| **Serviço gordo / roteiro disfarçado de domínio:** classe de serviço com centenas de linhas, uma operação por método, nenhuma lógica nos objetos | Extrair regras por assunto para os objetos que detêm o estado; deixar o serviço só orquestrar |
| **Controlador gordo:** `se` de negócio, cálculo e acesso a dados no controlador | Extrair para caso de uso e domínio; controlador só traduz |
| **Regra na consulta:** filtro de elegibilidade ou cálculo de preço reescritos na consulta de leitura | Reutilizar a regra do domínio ou a especificação; se for inevitável, documentar e testar equivalência |
| **Regra na interface:** a regra autoritativa só existe no cliente | Executar a regra no servidor; manter a do cliente só como conveniência |
| **Roteiros que chamam roteiros:** reaproveitamento por chamada entre operações | Extrair a lógica comum para objeto/função de domínio chamado pelos dois |
| **Regra duplicada com variações** em vários roteiros | Centralizar a regra num objeto; um dono único |
| **Condicionais por tipo repetidos** em vários pontos | Polimorfismo ou estratégia no modelo de domínio |
| **Modelo de domínio por antecipação:** modelo rico, agregados e mapeador para um sistema de formulários | Reduzir a registro ativo ou roteiro; religar o investimento às regras reais |
| **Objeto de domínio inchado de infraestrutura:** objeto que persiste, formata e chama serviços externos | Mover essas preocupações para camadas apropriadas; manter o objeto só com regra |
| **Setters públicos e coleções expostas** num suposto modelo rico | Comandos nomeados, coleções encapsuladas, estado privado |
| **Camada de serviço obrigatória por reflexo** num sistema com um cliente e lógica trivial | Controlador fino direto; introduzir a camada quando surgir o segundo cliente ou a orquestração vazar |
| **Mesma regra no código e no banco** | Escolher uma casa; se as duas existem, testar equivalência |
| **Tudo é agregado** e toda transação toca dois agregados | Redesenhar fronteiras pelas invariantes reais (ver [13](./13-agregados.md)) |
| **Reescrita em bloco** de roteiros para modelo de domínio | Migração por regra, com testes, conforme a tabela de passos |

## Exemplo agnóstico

Regra: um pedido só pode ser cancelado se não foi enviado; o cancelamento calcula a taxa conforme o tipo de cliente e a antecedência.

**1) Roteiro de transação (lógica simples, poucas regras)**

```
procedimento cancelarPedido(idPedido, motivo):
    iniciar transação
    linha = armazenamento.lerPedido(idPedido)
    se linha.status == "ENVIADO":
        falhar("não pode cancelar pedido enviado")
    taxa = 0
    se linha.tipoCliente == "PADRAO" e diasAteEntrega(linha) < 2:
        taxa = linha.total * 0.10
    armazenamento.atualizar(idPedido, status="CANCELADO", taxa=taxa)
    confirmar transação
```

Adequado enquanto houver uma ou duas regras. Sinal de esgotamento: surge `cancelarPedidoParcial`, `cancelarPorFraude`, `alterarPedido`, e cada um repete o teste de status e variantes da taxa.

**2) Modelo anêmico (o caso a evitar, ou a declarar como modelo de persistência)**

```
objeto Pedido { id, status, total, tipoCliente, dataEntrega }   // só dados

serviço PedidoServico.cancelar(idPedido):
    p = repositorio.obter(idPedido)
    se p.status == "ENVIADO": falhar(...)
    p.taxa = calcularTaxa(p)       // regra no serviço
    p.status = "CANCELADO"         // qualquer chamador pode escrever isto
    repositorio.salvar(p)
```

Não há ganho sobre o roteiro e há custo de mapeamento. Qualquer outro chamador pode gravar `status = "CANCELADO"` sem passar pela regra.

**3) Modelo de domínio com camada de serviço fina (lógica rica ou crescente)**

```
objeto Pedido:
    estado privado: status, itens, tipoCliente, dataEntrega, taxaDeCancelamento, eventos = []

    comando cancelar(politicaDeTaxa, agora):
        se status == CANCELADO: retornar taxaDeCancelamento      // repetição: sem novo evento
        invariante: status != ENVIADO   senão falhar("pedido enviado")
        taxaDeCancelamento = politicaDeTaxa.calcular(self, agora)    // estratégia por tipo de cliente
        status = CANCELADO
        eventos.acrescentar(PedidoCancelado(id, taxaDeCancelamento, agora))   // só registra
        retornar taxaDeCancelamento

interface PoliticaDeTaxa: calcular(pedido, agora)
    implementações: TaxaPadrao, TaxaPreferencial, SemTaxa

caso de uso CancelarPedido(idPedido, motivo):      // camada de serviço: só orquestra
    iniciar transação
    pedido = repositorio.obter(idPedido)
    politica = fabricaDePoliticas.para(pedido.tipoCliente)
    taxa = pedido.cancelar(politica, relógio.agora())
    repositorio.salvar(pedido)
    confirmar transação          // grava pedido e eventos juntos; despacho pela unidade de trabalho (ver 15)
    retornar taxa

controlador PUT /pedidos/{id}/cancelamento:        // ponto de entrada: só traduz
    taxa = CancelarPedido(id, corpo.motivo)
    responder 200 { taxa }
```

Teste da regra, sem armazenamento nem interface:

```
teste "pedido enviado não pode ser cancelado":
    pedido = umPedido(status=ENVIADO)
    esperar falha ao chamar pedido.cancelar(TaxaPadrao, agora)
```

**Passo de migração intermediário** (do 1 para o 3): extrair do roteiro a verificação de status e o cálculo de taxa para `Pedido.cancelar`, com o roteiro passando a chamá-lo; depois, trocar a escrita direta do status por comandos, e consolidar o roteiro em caso de uso.

## Referências

**Livros**

- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 9 (Domain Logic Patterns: Transaction Script, Domain Model, Table Module) e Service Layer — https://www.informit.com/articles/article.aspx?p=1398617 e https://www.informit.com/articles/article.aspx?p=1398617&seqNum=2 e https://www.informit.com/articles/article.aspx?p=1398617&seqNum=3 (trechos oficiais da editora, reproduzidos do livro) — embasa: definição de roteiro de transação, modelo de domínio simples × rico, critério pela complexidade da lógica, custo e dificuldade de migrar, aprendizado da equipe, módulo de tabela com conjuntos de registros e relação com modelo de domínio e registro ativo. Complementam as páginas do catálogo: https://martinfowler.com/eaaCatalog/transactionScript.html, https://martinfowler.com/eaaCatalog/domainModel.html, https://martinfowler.com/eaaCatalog/tableModule.html e https://martinfowler.com/eaaCatalog/serviceLayer.html — embasa: definições dos quatro padrões e papel da camada de serviço (operações, coordenação, controle de transação). (Capítulo completo não aberto; passagens que dependem do texto integral estão confirmadas pelos trechos e páginas acima.)
- Harry Percival e Bob Gregory, *Architecture Patterns with Python* (livro gratuito online), cap. 1 (Domain Modeling), cap. 4 (Service Layer) e prefácio — https://www.cosmicpython.com/book/chapter_04_service_layer.html, https://www.cosmicpython.com/book/chapter_01_domain_model.html, https://www.cosmicpython.com/book/preface.html — embasa: separação entre orquestração e regra de negócio, o que fica em ponto de entrada, camada de serviço e domínio, diferença entre serviço de aplicação e serviço de domínio, riscos de serviço gordo levar a domínio anêmico, momento de introduzir a camada de serviço, e a justificativa da modelagem de domínio pela complexidade.
- Vlad Khononov, *Learning Domain-Driven Design*, cap. 5 e 6 (roteiro de transação, registro ativo e modelo de domínio) — https://www.web-developpeur.com/en/library/learning-domain-driven-design/ (resenha técnica; o capítulo em si não foi aberto: citado por conhecimento consolidado quanto às subseções "quando usar" de cada padrão) — embasa: papel de roteiro de transação e registro ativo para lógica simples, modelo de domínio para regras entrelaçadas, risco de "agregados em todo lugar" e de regra duplicada entre aplicação e banco. A heurística simples/dados complexos/lógica complexa vem do artigo abaixo.
- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, partes sobre arquitetura em camadas (camada de aplicação fina) e modelo de domínio (não aberto: citado por conhecimento consolidado) — embasa: camada de aplicação fina que delega a objetos de domínio com as regras; a mesma posição é confirmada pela página de Fowler sobre o modelo anêmico e pelo livro gratuito acima.

**Artigos/papers**

- Nenhum artigo acadêmico foi aberto para este tópico. O texto "Framework Design Guidelines: Domain Logic Patterns" (InformIT, 2009) é excerto do livro de Fowler e está listado em Livros.

**Blogs**

- Martin Fowler, "Anemic Domain Model" — https://martinfowler.com/bliki/AnemicDomainModel.html — embasa: definição de modelo anêmico, por que é antipadrão (custo do modelo sem benefício), relação com roteiro de transação, camada de serviço fina sobre domínio rico, regra de que a lógica no domínio não autoriza misturar persistência/apresentação.
- Martin Fowler, "Presentation Domain Data Layering" — https://martinfowler.com/bliki/PresentationDomainDataLayering.html — embasa: separação de apresentação, domínio e dados; redução do escopo de atenção, substituibilidade (várias apresentações sobre o mesmo domínio) e testabilidade.
- Jimmy Bogard, "Persistence model and domain anemia" — https://lostechies.com/jimmybogard/2009/12/03/persistence-model-and-domain-anemia — embasa: modelo de persistência como anemia deliberada, quando é aceitável (sistemas de formulário e registros, equipe sem prática, sem acesso a especialista, prazo apertado) e traços que distinguem os dois.
- Jimmy Bogard, "Strengthening your domain: a primer" — https://lostechies.com/jimmybogard/2010/02/04/strengthening-your-domain-a-primer/ — embasa: mover comportamento para as entidades, sinais de comportamento deslocado (serviço muito envolvido com um conjunto de entidades, objetos de dados), investir na modelagem rica no domínio central.
- Milan Jovanović, "From Transaction Scripts to Domain Models: A Refactoring Journey" — https://dev.to/milanjovanovictech/from-transaction-scripts-to-domain-models-a-refactoring-journey-3i0e — embasa: passos de migração gradual, sinais de que roteiros esgotaram (regras emaranhadas, duplicação, roteiros chamando roteiros, efeitos colaterais) e quando não migrar.
- Endpoint, "Implementing business logic (DDD) — part 2" — https://www.endpointdev.com/blog/2026/04/implementing-business-logic-ddd-part-2/ — embasa: escolha por complexidade da lógica (simples: roteiro; dados complexos: registro ativo; lógica complexa: modelo de domínio), riscos do registro ativo e a ideia de "não usar padrão mais pesado do que a lógica exige".

**Sites/guias de referência**

- Catálogo de padrões de aplicações corporativas (Fowler): https://martinfowler.com/eaaCatalog/transactionScript.html, https://martinfowler.com/eaaCatalog/domainModel.html, https://martinfowler.com/eaaCatalog/tableModule.html, https://martinfowler.com/eaaCatalog/serviceLayer.html — embasa: definições canônicas dos quatro padrões.
