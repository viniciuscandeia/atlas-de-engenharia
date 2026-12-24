---
assunto: design-de-codigo
topico: servicos-de-aplicacao-e-objetos-de-transferencia
resumo: Camada de casos de uso que orquestra o domínio (sem regra de negócio), e os modelos de entrada, saída e transferência que protegem o domínio nas bordas.
quando_ler: ao criar ou revisar o código entre a borda (HTTP, fila, tela, tarefa agendada) e o modelo de domínio, ao decidir se há DTO, mapeamento ou modelos separados, ou ao ver entidade de domínio saindo por uma interface externa.
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/13-agregados, design-de-codigo/14-servicos-de-dominio-fabricas-e-especificacoes, design-de-codigo/15-eventos-de-dominio-no-codigo, design-de-codigo/17-padroes-de-mapeamento-objeto-relacional-no-codigo, design-de-codigo/18-repository, design-de-codigo/19-unidade-de-trabalho-e-fronteira-transacional, design-de-codigo/26-calibragem-do-design-ao-contexto, apis-e-contratos, arquitetura-e-estilos, erros-e-validacao, identidade-e-acesso, seguranca-por-design, integracao-e-legado]
---
# Serviços de aplicação, casos de uso e objetos de transferência

## Conceitos

**Serviço de aplicação (camada de serviço, camada de casos de uso).** Código na borda do núcleo da aplicação que define o conjunto de operações que o sistema oferece e coordena a resposta a cada uma. Todos os pontos de entrada (API, tela, consumidor de mensagens, tarefa agendada, linha de comando) chamam as mesmas operações em vez de repetir a orquestração. É um *cliente* do modelo de domínio, não parte dele.

**Caso de uso.** A unidade de trabalho dessa camada: uma intenção do ator ("registrar pedido", "cancelar assinatura") implementada como uma operação. Tem entrada explícita, saída explícita e um desfecho (sucesso ou falha tipada). A *especificação* funcional do caso de uso é assunto de [planejamento-e-requisitos](../planejamento-e-requisitos/); aqui se trata do código que o executa.

**Roteiro de um caso de uso.** Quase sempre são os mesmos quatro passos: (1) obter o que é necessário (carregar agregados por um repositório, ler a identidade do chamador); (2) verificar pré-condições que dependem do estado externo (existência, permissão de chamada); (3) delegar a decisão ao domínio (chamar um método de entidade, de agregado ou de serviço de domínio); (4) persistir o resultado, publicar efeitos e montar a resposta. O passo 3 é uma chamada, não um bloco de lógica.

**Orquestração × regra de negócio.** Orquestração responde "em que ordem, com quem e dentro de que transação". Regra de negócio responde "o que é permitido, quanto custa, qual o próximo estado". Teste prático: se a regra continuaria verdadeira com outra interface (outra API, um lote noturno, um teste), ela é do domínio; se muda quando o ponto de entrada muda, é da borda ou da orquestração.

**Duas formas clássicas da camada.** (a) *Fachada sobre o domínio*: o serviço só delega, sem lógica própria; o domínio é rico. (b) *Roteiro de operação*: o serviço contém a lógica da operação e usa objetos de domínio como apoio. A posição dominante na literatura de DDD e de arquitetura limpa é a (a); a (b) é aceitável quando a lógica é simples e o modelo é anêmico por escolha consciente (ver [11-organizacao-da-logica-de-negocio](./11-organizacao-da-logica-de-negocio.md)).

**Comando, consulta e manipulador.** Forma de organizar casos de uso: cada intenção vira um objeto de requisição (comando se muda estado; consulta se só lê) e um manipulador dedicado que a executa. Comandos podem devolver um resultado mínimo (identificador criado, versão). Consultas não alteram estado. O estilo arquitetural CQRS, com modelos de leitura e escrita separados fisicamente, é outro assunto ([arquitetura-e-estilos](../arquitetura-e-estilos/)); aqui a separação é só de organização de código.

**Objeto de transferência de dados (DTO).** Objeto sem comportamento de negócio que carrega dados através de uma fronteira. Origem: reduzir chamadas em comunicação remota, onde cada chamada é cara, agrupando tudo o que uma chamada precisa; e isolar o mecanismo de serialização. Um *montador* (assembler) fora do DTO copia dados entre ele e os objetos de domínio. Não confundir com objeto de valor do DDD (tem identidade por valor e comportamento) nem com a fachada remota (grão grosso, sem lógica de domínio, que normalmente o usa).

**Modelos de entrada e de saída.** Entrada: comando ou consulta, com apenas os campos que o caso de uso precisa. Saída: visão de leitura (resposta) com apenas o que o chamador precisa. Ambos pertencem ao *contrato do caso de uso*, não ao domínio nem à persistência.

**Três modelos que podem coexistir.** Modelo de domínio (comportamento e invariantes), modelo de persistência (formato de armazenamento) e modelo de contrato (formato exposto a clientes). Cada um muda por motivo diferente: regra de negócio, esquema de dados e evolução de clientes. Separar é pagar mapeamento para ganhar independência de mudança.

**Montadores e tradutores.** Código que converte um modelo em outro. Fica na fronteira que o consome: o tradutor da borda web converte contrato ↔ comando/resposta; o tradutor de persistência converte domínio ↔ registro. Tradutores entre *contextos ou sistemas* (camada anticorrupção) são tema de [integracao-e-legado](../integracao-e-legado/) e de [arquitetura-e-estilos](../arquitetura-e-estilos/).

## Regras

1. **DEVE** manter o serviço de aplicação sem regra de negócio: ele carrega, delega ao domínio, persiste e responde. Porque: regra na orquestração é duplicada por cada ponto de entrada e esvazia o modelo (domínio anêmico).
2. **DEVE** dar a cada caso de uso uma entrada e uma saída explícitas, tipadas e específicas daquele caso. Porque: assinatura enxuta documenta o caso, impede parâmetros "por via das dúvidas" e permite evoluir um caso sem afetar outro.
3. **DEVE** definir a fronteira transacional no caso de uso (um caso de uso, uma transação; um agregado alterado por transação como padrão, com as exceções de [13](./13-agregados.md), regra 16). Porque: só o caso de uso sabe o que precisa ser atômico; o domínio não deve gerenciar transação e o ponto de entrada não conhece a operação. Detalhes em [19-unidade-de-trabalho-e-fronteira-transacional](./19-unidade-de-trabalho-e-fronteira-transacional.md) e [13-agregados](./13-agregados.md).
4. **DEVE** realizar no caso de uso (ou em decoração aplicada a ele) a verificação de permissão *da chamada* ("este chamador pode executar esta operação?"). Porque: é a primeira linha de defesa e não pode depender de cada ponto de entrada lembrar. Regras de permissão que dependem do estado do domínio ("só o dono edita") são regras de negócio e vão ao domínio. Modelos de autorização: [identidade-e-acesso](../identidade-e-acesso/).
5. **DEVE** impedir que a camada de serviço dependa de tecnologia de borda (tipos de requisição HTTP, de sessão web, de mensagem do broker, de tela). Porque: o caso de uso deve ser chamável por qualquer ponto de entrada e testável sem infraestrutura. Ver [09-injecao-de-dependencia](./09-injecao-de-dependencia.md).
6. **DEVE** converter entrada externa em comando/consulta na borda e traduzir exceções ou resultados do caso de uso em resposta da interface na borda. Porque: o código de caso de uso não conhece códigos de status, formatos de erro nem serialização.
7. **DEVE** vincular dados de entrada a modelos de entrada com lista explícita de campos, nunca diretamente a entidades ou registros de persistência. Porque: vinculação automática a objetos de domínio permite que o cliente defina campos que não deveria (atribuição em massa).
8. **DEVERIA** preferir um modelo de entrada por caso de uso, com validação sintática (formato, obrigatoriedade, faixa) na própria construção do objeto ou na borda, e validação semântica (contra estado e regras) no domínio e no caso de uso. Porque: separa o que é falha de formato do que é violação de regra, e o modelo de entrada válido por construção simplifica o caso de uso. Técnicas de validação: [erros-e-validacao](../erros-e-validacao/).
9. **DEVERIA** organizar casos de uso como um manipulador (ou uma classe/função) por caso quando o sistema tem muitos casos ou cada um tem dependências distintas. Porque: um serviço "do pedido" com 20 métodos acumula dependências não relacionadas, vira ponto de conflito de mudança e quebra coesão ([02-coesao-e-acoplamento](./02-coesao-e-acoplamento.md)).
10. **DEVERIA** devolver da camada de aplicação um modelo de saída (ou dados primitivos), não a entidade ou o agregado. Porque: quem recebe o objeto de domínio passa a depender do seu formato e pode chamar métodos que mudam estado fora da transação; ver "Entidades expostas" abaixo.
11. **DEVERIA** usar o roteiro de operação (lógica no serviço) apenas quando o caso for simples (CRUD, relatório, transformação sem invariantes) e registrar a escolha. Porque: forçar domínio rico onde não há regra é cerimônia; deixar lógica crescer no serviço sem regra de saída gera o antipadrão.
12. **DEVERIA** manter consultas de leitura (telas, listagens, relatórios) por um caminho de leitura direto que projeta o modelo de saída, sem carregar agregados. Porque: agregados existem para proteger invariantes de escrita; carregá-los para ler custa desempenho e acopla a leitura ao modelo de escrita.
13. **DEVERIA** publicar eventos e efeitos colaterais (mensagem, e-mail) pelo caso de uso depois ou junto da confirmação da transação, conforme o contrato de entrega escolhido ([15-eventos-de-dominio-no-codigo](./15-eventos-de-dominio-no-codigo.md), [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/)). Porque: efeito publicado antes do commit anuncia algo que pode não ter acontecido.
14. **EVITAR** DTOs entre camadas locais sem motivo concreto (processo remoto, descompasso real de apresentação, mensagem entre áreas isoladas). Porque: sem custo de chamada remota a cópia é só código a manter; nas palavras da fonte, o custo de DTOs é "significativo e doloroso".
15. **EVITAR** DTOs "genéricos" e reutilizados por vários casos (um `PedidoDto` para criar, atualizar, listar e detalhar). Porque: campos opcionais "conforme o caso" apagam o contrato, geram validação condicional e vazam campos entre operações.
16. **EVITAR** getters e setters públicos em massa no DTO que viram o modelo de domínio de fato (DTO com lógica, entidade com só dados). Porque: inverte as responsabilidades; a lógica fica espalhada e o DTO acumula dois papéis.
17. **EVITAR** que um caso de uso chame outro caso de uso por intermédio da camada de entrada (controlador chamando vários serviços em sequência para uma só ação do usuário). Porque: a atomicidade e a ordem ficam fora do caso. Se duas ações são uma intenção, existe um caso de uso que as engloba.
18. **EVITAR** manipuladores com cadeia de decoração (autorização, transação, log, validação) escondida e sem ordem documentada. Porque: a ordem importa (autorizar antes de abrir transação; validar antes de autorizar vaza informação ou não); registre-a em um só lugar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sistema pequeno, poucos casos, lógica simples | Um serviço por agregado ou módulo com métodos coesos, ou funções soltas por caso | Um manipulador por caso, em pasta por funcionalidade |
| Muitos casos, cada um com dependências diferentes, vários times | Um manipulador por caso (comando/consulta + manipulador) | Serviço com vários métodos, desde que a classe não passe de ~5 dependências |
| Operação altera estado | Comando com campos mínimos; resposta com identificador ou versão | — |
| Operação só lê, e a tela exige junção de várias tabelas | Consulta direta para modelo de saída, fora do repositório de agregado | Repositório + montador, se o volume é pequeno e o custo de carga é aceitável |
| Domínio tem invariantes e comportamento | Serviço de aplicação fino (fachada) que delega a entidades/agregados | Roteiro de operação com modelo anêmico declarado e regra concentrada em um só lugar |
| Contrato externo muda por outra razão que o domínio (clientes de versões diferentes, segurança, formato legado) | Modelo de contrato separado do domínio, com tradutor na borda | Compartilhar o modelo de entrada do caso de uso como contrato, se o contrato é interno e acompanha o caso |
| Esquema de armazenamento diverge do domínio (herança, colunas legadas, ORM invasivo) | Modelo de persistência separado e mapeador ([17-padroes-de-mapeamento-objeto-relacional-no-codigo](./17-padroes-de-mapeamento-objeto-relacional-no-codigo.md)) | Mapear o domínio direto à persistência se o ORM permite sem poluir o domínio |
| Chamador está em outro processo e a latência pesa | Operação de grão grosso (fachada remota) devolvendo DTO que agrupa o necessário | Operação fina e objetos locais |
| Ponto de entrada é interno, mesmo processo, mesmo time | Chamar o caso de uso passando comando e recebendo modelo de saída; sem DTO extra | DTO de contrato só na borda externa |
| Várias bordas (API, fila, lote) executam o mesmo caso | Um caso de uso único; cada borda traduz sua entrada para o mesmo comando | — |
| Permissão depende só de papel/escopo do chamador | Verificar no início do caso de uso (ou em decoração) | Permissão depende de estado/propriedade: verificar no domínio ou após carregar o agregado, dentro do caso |
| O caso de uso toca mais de um agregado | Uma transação por agregado e consistência eventual por evento; ou uma transação só, se o caso for uma exceção registrada ([13](./13-agregados.md), regra 16) | — |

### Estratégias de mapeamento (da mais barata à mais isolada)

| Estratégia | Uso | Custo | Risco |
|---|---|---|---|
| Sem mapeamento: o mesmo modelo cruza as camadas | CRUD simples, protótipo, ferramenta interna | Nenhum de código | Qualquer mudança em um lado atinge todos; domínio exposto; atribuição em massa |
| Bidirecional: cada camada tem modelo próprio e traduz nos dois sentidos | Camadas com formatos próximos | Médio, uma tradução por direção | Tradutor "mágico" por convenção esconde divergência |
| Completo: modelo por fronteira, tradução explícita em cada passagem | Domínio rico, contratos estáveis, equipes separadas | Alto, muito código de cópia | Tentação de generalizar com cópia automática e perder tipos |
| Unidirecional: cada camada define seu modelo e sabe converter *de* o da camada interna | Quando a dependência só pode apontar para dentro | Médio | Inversão difícil se o formato interno muda |

Escolha a estratégia mais barata que mantém a dependência apontando para dentro e a violação de regras impossível. Pode variar por caso de uso: uma leitura trivial pode usar "sem mapeamento" enquanto uma escrita sensível usa "completo". Registre o atalho como decisão consciente.

> Nota (posição minoritária): parte da prática defende devolver o próprio objeto de domínio da camada de serviço para clientes *locais* (mesmo processo), pois DTOs ali só adicionam cópia, e a independência do cliente em relação ao modelo "não vale o custo". É a posição de uma fonte autorizada (Fowler/Stafford) para aplicações cuja interface é local. A posição dominante em DDD e arquitetura limpa é separar o modelo de saída porque o cliente que recebe a entidade pode alterá-la, atravessa a transação e se acopla ao seu formato. Regra de decisão: entidade pode cruzar *dentro* do mesmo módulo ou do mesmo processo sob uma só equipe; nunca pode cruzar fronteira externa (API pública, fila, banco compartilhado, outro sistema).

> Nota (posição minoritária): alguns autores preferem que o serviço de aplicação receba apenas tipos primitivos para eliminar o acoplamento dos clientes com o modelo; outros aceitam objetos de valor do domínio como parâmetros. Adote: primitivos ou comando na borda; objetos de valor do domínio criados dentro do caso de uso.

## Checklist

**Ao planejar**

- [ ] Lista de casos de uso nomeados como verbos do ator, cada um com entrada, saída e falhas possíveis.
- [ ] Decidido se a camada é fina (fachada sobre domínio rico) ou de roteiro, com justificativa por módulo.
- [ ] Decidido o formato de organização (manipulador por caso ou serviço agrupado) e o critério para mudar de um para o outro.
- [ ] Definida a fronteira transacional por caso de uso e a regra para o que ocorre quando o caso toca mais de um agregado.
- [ ] Definido onde ocorre a verificação de permissão da chamada e onde as regras de permissão dependentes do estado.
- [ ] Definido o conjunto de modelos (domínio, persistência, contrato) e a estratégia de mapeamento por fronteira, incluindo quais atalhos são aceitos.
- [ ] Identificadas as consultas de leitura pesadas que seguirão caminho direto de leitura.
- [ ] Definido como erros do caso de uso chegam à borda (resultado tipado, exceção de aplicação) e quem traduz.
- [ ] Definido como os efeitos externos (eventos, mensagens) saem em relação ao commit.

**Ao revisar**

- [ ] Nenhuma condição de negócio (`if` sobre estado do domínio, cálculo, transição de estado) dentro do serviço de aplicação.
- [ ] O caso de uso não importa tipos de requisição/resposta HTTP, de mensagem, de sessão ou de tela.
- [ ] Nenhuma entidade ou agregado sai da camada de aplicação para uma interface externa.
- [ ] Nenhuma entrada externa é vinculada diretamente a entidade ou a registro de persistência.
- [ ] Cada caso tem uma transação, aberta e fechada em um só lugar, sem chamada remota longa dentro dela.
- [ ] Permissão da chamada verificada antes de qualquer efeito; verificação sensível ao estado no domínio.
- [ ] Modelos de entrada e saída são específicos do caso; sem campos opcionais "para outros casos".
- [ ] Mapeamento não vaza detalhes de persistência (nomes de colunas, carregamento preguiçoso) para o contrato.
- [ ] Mapeadores têm teste de ida e volta (ou de campos obrigatórios) para detectar campo novo esquecido.
- [ ] Serviço agrupado não tem dependências sem relação entre si (sinal de que deve ser dividido).
- [ ] Efeitos externos não são disparados antes do commit.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Serviço com cálculo de preço, desconto, elegibilidade ou transição de estado | Mover a regra para entidade, agregado ou serviço de domínio; o serviço só chama |
| Entidades com apenas getters/setters e todo o comportamento nos serviços (domínio anêmico) | Mover invariantes e transições para o domínio, ou assumir roteiro de operação de forma explícita |
| Controlador (ou consumidor de mensagem) com lógica de orquestração e acesso a repositório | Extrair um caso de uso; a borda só traduz e chama |
| Serviço "GodService" com dezenas de métodos e dependências heterogêneas | Dividir em manipuladores por caso ou por subdomínio |
| Entidade serializada direto na resposta (inclusive com campos internos, relações carregadas por acaso) | Modelo de saída específico; campo novo na entidade não aparece sozinho no contrato |
| Corpo da requisição vinculado a entidade (campos como papel, dono ou saldo alteráveis pelo cliente) | Modelo de entrada com campos permitidos e cópia explícita para o domínio |
| DTO por camada, copiado idêntico, sem diferença de formato | Eliminar as cópias redundantes; manter DTO apenas onde há fronteira real |
| DTO único para criar, editar e listar, com campos nulos conforme o caso | Um modelo por caso de uso |
| Mapeamento por reflexão automática que copia por nome e quebra em silêncio com renomeação | Mapeamento explícito, ou automático com teste que falha em campo não mapeado |
| Transação aberta no controlador e fechada na resposta, englobando renderização e chamadas externas | Transação no caso de uso, curta, só com leitura e escrita de dados |
| Caso de uso chamando outro caso de uso dentro de transação, cada um commitando | Um caso externo que engloba, ou eventos entre casos independentes |
| Verificação de permissão repetida à mão em cada ponto de entrada | Verificação central no caso de uso ou decoração única |
| Modelo de entrada reaproveitado como modelo de persistência "para economizar" | Separar quando o esquema e o contrato evoluem em ritmos diferentes; aceitar o atalho só com decisão registrada |
| Manipulador devolvendo a entidade recém-criada para "poupar" uma consulta | Devolver identificador ou modelo de saída montado a partir do resultado |
| Camada de aplicação com lógica de apresentação (formatar texto para tela, escolher cor) | Mover para a borda ou para modelo de apresentação |

## Exemplo agnóstico

```text
// Contrato do caso de uso (pertence à camada de aplicação)
comando RegistrarPedido
    clienteId: Identificador
    itens: lista de { produtoId: Identificador, quantidade: Inteiro }

resposta PedidoRegistrado
    pedidoId: Identificador
    total: Valor monetário (texto decimal + moeda)
    situação: texto

// Caso de uso: orquestra, não decide
classe RegistrarPedidoManipulador
    dependências: repositórioDePedidos, repositórioDeClientes,
                  catálogoDePreços (porta), caixaDeSaída, relógio

    executar(comando, chamador) -> PedidoRegistrado
        exigir chamador.podeExecutar("pedido.registrar")      // permissão da chamada
        iniciar transação
            cliente = repositórioDeClientes.obter(comando.clienteId)
            // serviço de domínio/fábrica decide as regras de montagem
            pedido = Pedido.registrar(cliente, comando.itens, catálogoDePreços, relógio.agora())
            repositórioDePedidos.adicionar(pedido)
            caixaDeSaída.acrescentar(pedido.eventosPendentes())  // gravados aqui, entregues após o commit
        confirmar transação
        retornar PedidoRegistrado(pedido.id, pedido.total.texto(), pedido.situação.nome)

// Borda web: traduz contrato externo <-> caso de uso; não decide nada
POST /pedidos
    corpo = ler JSON em PedidoRequisição   // modelo de contrato, só campos permitidos
    comando = RegistrarPedido(
        clienteId = chamador.clienteId,    // não vem do corpo: o cliente não escolhe
        itens = corpo.itens mapeados um a um)
    tentar
        r = manipulador.executar(comando, chamador)
        responder 201 com PedidoRespostaJson(r.pedidoId, r.total, r.situação)
    capturar PermissãoNegada     -> responder 403
    capturar ViolaçãoDeRegra e   -> responder 422 com e.código
    capturar NãoEncontrado       -> responder 404

// Consulta de leitura: caminho direto, sem agregado
consulta ListarPedidosDoCliente { clienteId, página, tamanho }
    -> SELECT pedido_id, data, total, situação FROM pedidos_visão WHERE ... LIMIT ...
    -> lista de PedidoResumo (modelo de saída próprio)
```

Observações do exemplo: o identificador do cliente vem da identidade do chamador, não do corpo; a regra de montagem do pedido está no domínio; o evento é gravado com o pedido e entregue após o commit ([15](./15-eventos-de-dominio-no-codigo.md)); a consulta não carrega agregados.

## Referências

**Livros**

- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 9 (Service Layer) — https://martinfowler.com/eaaCatalog/serviceLayer.html — embasa: definição de camada de serviço, fronteira de operações, controle transacional e coordenação de resposta (resumo do catálogo; detalhes das variantes e da segurança estão no capítulo e não foram abertos).
- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 15 (Data Transfer Object) — https://martinfowler.com/eaaCatalog/dataTransferObject.html — embasa: propósito do DTO (reduzir chamadas remotas, encapsular serialização), montador separado, histórico do nome.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 15 (Remote Facade) — https://martinfowler.com/eaaCatalog/remoteFacade.html — embasa: fachada de grão grosso sem lógica de domínio sobre objetos de grão fino.
- Harry Percival, Bob Gregory, *Architecture Patterns with Python*, cap. 4 (Service Layer), texto aberto pelos autores — https://www.cosmicpython.com/book/chapter_04_service_layer.html — embasa: roteiro de quatro passos, orquestração × lógica de negócio, serviço de aplicação × serviço de domínio, vantagens e custos, risco de domínio anêmico, dependência de objetos de domínio nos parâmetros.
- Tom Hombergs, *Get Your Hands Dirty on Clean Architecture*, caps. 5 (Implementing a Use Case) e 9 (Mapping Between Boundaries) — https://reflectoring.io/book/ — embasa: existência de capítulo dedicado a casos de uso e a mapeamento entre fronteiras (apenas o sumário foi aberto); a taxonomia das estratégias de mapeamento (sem, bidirecional, completo, unidirecional) vem desse capítulo (não aberto: citado por conhecimento consolidado; confirmada em parte pelo artigo do mesmo autor abaixo).
- Vaughn Vernon, *Implementing Domain-Driven Design*, cap. 14 (Application: serviços de aplicação, transações, DTO e "Decoupled Service Output") — (não aberto: citado por conhecimento consolidado; o texto exige assinatura; confirmado por Percival/Gregory e Hombergs) — embasa: serviço de aplicação como cliente direto do domínio, controle de transação na camada de aplicação, alternativas a DTOs para a saída.
- Robert C. Martin, *Clean Architecture*, caps. sobre casos de uso e fronteiras (não aberto: citado por conhecimento consolidado; confirmado pelo artigo de Hombergs) — embasa: caso de uso como interator com modelos de entrada e saída simples que cruzam a fronteira.

**Artigos/papers**

- OWASP, *Mass Assignment Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html — embasa: risco de vincular entrada a objetos de domínio, uso de DTOs com lista de campos permitidos, e que isso não substitui autorização.
- Tom Hombergs, *Hexagonal Architecture with Spring Boot* (artigo) — https://reflectoring.io/spring-hexagonal/ — embasa: caso de uso como classe, comando de entrada com validação na construção, saída definida pelo caso de uso, custo do mapeamento entre modelos e a ressalva de que a arquitetura é sobrecarga em CRUD simples.

**Blogs**

- Martin Fowler, bliki *LocalDTO* — https://martinfowler.com/bliki/LocalDTO.html — embasa: DTOs em contexto local são custo sem benefício; exceções (descompasso de apresentação, mensagens entre áreas isoladas); posição minoritária sobre devolver objetos de domínio a clientes locais.
- Jimmy Bogard, *Vertical Slice Architecture* — https://www.jimmybogard.com/vertical-slice-architecture/ — embasa: tratar cada requisição como caso de uso, separação em comandos e consultas, abstrações compartilhadas mínimas, lógica começando como roteiro e movendo-se ao domínio quando surgem sinais.
- Jimmy Bogard, *Put your controllers on a diet: POSTs and commands* — https://lostechies.com/jimmybogard/2013/12/19/put-your-controllers-on-a-diet-posts-and-commands — embasa: comando + manipulador com semântica "modelo entra, modelo sai", controlador fino, validação e autorização como preocupações separadas, ressalva de não aplicar em todo lugar.

**Sites/guias de referência**

- Catálogo de padrões de arquitetura de aplicações corporativas de Fowler — https://martinfowler.com/eaaCatalog/serviceLayer.html e https://martinfowler.com/eaaCatalog/dataTransferObject.html — embasa: definições canônicas citadas acima.
