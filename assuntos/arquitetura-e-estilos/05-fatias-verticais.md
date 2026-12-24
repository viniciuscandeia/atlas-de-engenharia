---
assunto: arquitetura-e-estilos
topico: fatias-verticais
resumo: Organizar o código por funcionalidade ou caso de uso (da entrada à persistência) em vez de por camada técnica, com acoplamento baixo entre fatias e alto dentro de cada uma.
quando_ler: ao definir a estrutura de pastas e módulos de uma aplicação nova, ao decidir o que compartilhar entre funcionalidades, ou quando uma mudança simples exige tocar muitas camadas
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/02-arquitetura-em-camadas, arquitetura-e-estilos/03-arquitetura-hexagonal, arquitetura-e-estilos/04-arquiteturas-clean-e-onion, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, design-de-codigo, decisoes-e-documentacao]
---
# Arquitetura em fatias verticais

## Conceitos

**Fatia vertical.** Unidade de código que reúne tudo o que um caso de uso ou requisição precisa, da borda de entrada (rota, tela, consumidor de mensagem) até o acesso a dados: entrada, validação, regra, persistência e formato de saída. Uma funcionalidade nova ou alterada normalmente muda dentro de uma única fatia.

**Eixo de mudança.** Código muda junto por funcionalidade, não por camada. O particionamento por camada (técnico) agrupa por papel técnico; o particionamento por funcionalidade (de domínio) agrupa pelo que muda junto. A regra de acoplamento do estilo: **minimizar o acoplamento entre fatias e maximizar o acoplamento dentro de cada fatia**. Em termos de projeto, o critério é coesão: o que muda junto fica junto.

**Problema que o estilo resolve.** No particionamento por camada:

- uma mudança de funcionalidade atravessa todas as camadas (tela, serviço, repositório, modelos), então o custo de mudar é espalhado por várias pastas e vários módulos;
- o domínio fica diluído em todas as camadas;
- as regras de dependência impõem abstrações que não precisam existir (um controlador que só pode chamar um serviço, que só pode chamar um repositório), mesmo quando a requisição é uma leitura simples;
- o mesmo molde pesado (camadas, interfaces, dublês de teste) é aplicado a todas as requisições, embora ele só se justifique para uma minoria delas;
- a estrutura de pastas diz qual tecnologia foi usada e não o que o sistema faz (ver "arquitetura que grita" nas Referências).

**Anatomia de uma fatia.**

- Contrato de entrada e de saída próprios da fatia (não reutilizados de outras fatias).
- Validação da entrada.
- Orquestração do caso de uso e regras específicas dele.
- Acesso a dados na forma exata que a fatia precisa, sem exigir um repositório genérico compartilhado.
- Testes da fatia ao lado do código dela.

**Camadas continuam existindo, dentro da fatia.** O estilo não proíbe separar responsabilidades; ele muda onde a fronteira é traçada. Cada fatia pode ter seus papéis internos (entrada, regra, dados), e as dependências tecnológicas ficam escopadas à fatia, o que permite migrar uma tecnologia de acesso a dados fatia por fatia.

**Nível de sofisticação por fatia.** Cada fatia escolhe seu próprio padrão interno. Começa-se pelo mais simples (um roteiro procedural de transação) e evolui-se para um modelo de domínio rico apenas quando cheiros de código na regra de negócio justificarem. Padrões emergem de refatoração, não de decisão antecipada. Pré-requisito: a equipe reconhecer cheiros e refatorar; sem isso, fatias degeneram em código procedural duplicado.

**Relações com outros estilos e práticas.**

- *Empacotamento por funcionalidade:* é a mesma ideia aplicada à estrutura de pastas e pacotes. Fatia vertical é o estilo; empacotar por funcionalidade é uma de suas expressões. A mecânica de pacotes, visibilidade e módulos é tratada no assunto de design de código (ver [design-de-codigo](../design-de-codigo/)).
- *Empacotamento por componente:* granularidade mais grossa. Um componente é um grupo coeso de funcionalidade com interface pública pequena; o restante é invisível por fora. Funcionalidades ficam dentro do componente. Ver [07-monolito-modular](./07-monolito-modular.md).
- *CQRS em nível de aplicação:* organizar por requisição separa naturalmente comandos (escritas) de consultas (leituras), cada um tratado do seu jeito, sem exigir modelos ou armazenamentos separados. O estilo CQRS completo é assunto de [15-cqrs](./15-cqrs.md).
- *Portas e adaptadores:* complementares. A fatia pode ter, por dentro, um núcleo isolado de regra e portas para o que é externo; o ganho é decidir caso a caso, por fatia, se a indireção compensa. Ver [03-arquitetura-hexagonal](./03-arquitetura-hexagonal.md) e [04-arquiteturas-clean-e-onion](./04-arquiteturas-clean-e-onion.md).
- *Camadas:* o estilo em camadas ([02-arquitetura-em-camadas](./02-arquitetura-em-camadas.md)) é o particionamento técnico; as fatias o invertem, deixando as camadas como detalhe interno.
- *Domínio:* fatias coexistem com um modelo de domínio compartilhado. Elas dividem o mesmo domínio e o mesmo ponto de entrada; o que difere é a forma de uso (uma fatia usa o modelo rico, outra acessa dados diretamente).

## Regras

1. **DEVE** nomear o primeiro nível da estrutura pelo que o sistema faz (funcionalidades, capacidades de negócio), não pela tecnologia ou pelo papel técnico. Porque: a estrutura deve comunicar o propósito do sistema e localizar mudanças.
2. **DEVE** manter dentro da fatia tudo o que muda junto com ela: contrato de entrada e saída, validação, regra específica, acesso a dados e testes. Porque: o custo de uma mudança cai quando ela cabe em um lugar só.
3. **DEVE** fazer cada fatia ter seus próprios modelos de requisição e resposta. Porque: modelos aparentemente idênticos divergem com o tempo, e um modelo compartilhado acaba forçando campos opcionais confusos.
4. **DEVE** colocar regra de negócio usada por mais de uma fatia no domínio (entidades, objetos de valor, serviços de domínio), nunca em uma fatia importada por outra. Porque: a regra precisa ter um dono único; o domínio é o ponto de compartilhamento estável.
5. **DEVE** proibir que uma fatia chame diretamente o código interno de outra. Porque: é o acoplamento horizontal que o estilo existe para evitar; a mudança em uma fatia passa a quebrar outra.
6. **DEVERIA** tratar o que é plumbing técnico (registro de eventos, transação, tratamento de erro, autenticação, pipeline de validação) como infraestrutura compartilhada por padrão. Porque: é estável, não carrega regra de negócio e duplicá-lo gera inconsistência.
7. **DEVERIA** deixar código usado por um grupo pequeno de fatias da mesma funcionalidade em uma área compartilhada local daquela funcionalidade (por exemplo, criar e alterar pedido). Porque: remover a funcionalidade remove também esse código, e ele não vira dependência global.
8. **DEVERIA** duplicar, de propósito, código que só parece igual (formato de resposta, mapeamentos, trechos de consulta) até haver uso real e estável em três ou mais fatias. Porque: duplicação custa menos que a abstração errada, e uma abstração prematura é sustentada por custo afundado.
9. **DEVERIA** perguntar, antes de compartilhar, se o conceito é infraestrutura ou domínio, quão estável ele é (muda uma vez por ano ou a cada funcionalidade) e se já há três usos reais idênticos. Porque: estabilidade e identidade real justificam o acoplamento que o compartilhamento cria.
10. **DEVERIA** começar cada fatia com a implementação mais simples que resolve o caso e só adotar modelo de domínio rico, portas ou camadas internas quando houver sinal concreto (regra complexa, necessidade de isolar dependência externa, dificuldade de teste). Porque: a liberdade de sofisticação por fatia só vale se usada; padrão pesado em todas as fatias reproduz o problema das camadas.
11. **DEVERIA** padronizar a forma interna de resolver problemas recorrentes (validação, tratamento de erro, autorização, paginação) mesmo com liberdade entre fatias. Porque: soluções diferentes para o mesmo problema na mesma aplicação surpreendem quem lê e geram inconsistência.
12. **DEVERIA** verificar as fronteiras com testes de arquitetura automatizados que falham a compilação ou o pipeline (por exemplo, "fatia A não referencia fatia B"). Porque: convenção sem verificação erode sob pressão de prazo.
13. **DEVERIA** refatorar quando o cheiro aparecer: regra complexa na fatia vai para o domínio; fatia grande se divide; abstração compartilhada que ganha parâmetros e condicionais volta a ser duplicação por fatia. Porque: o estilo depende de refatoração contínua, não de moldes antecipados.
14. **EVITAR** pastas genéricas de utilidades (comum, auxiliares, utils) como destino automático de código repetido. Porque: viram gaveta de bagunça que acopla funcionalidades não relacionadas por meio dos mesmos auxiliares.
15. **EVITAR** repositório, serviço e controlador genéricos compartilhados apenas por obrigação de camada. Porque: criam abstrações que a fatia não pediu e voltam a acoplar tudo ao mesmo ponto.
16. **EVITAR** fatias que chamam outras fatias para reaproveitar comportamento; se o comportamento é regra, extraia para o domínio; se é efeito colateral, use mensagem ou uma fachada pública de módulo. Porque: preserva o isolamento e a possibilidade de remover ou reescrever uma fatia sozinha.
17. **EVITAR** adotar o estilo sem competência da equipe em reconhecer cheiros de código e refatorar. Porque: sem isso, a liberdade vira duplicação sem critério e regra de negócio espalhada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Muitas funcionalidades pequenas e independentes que compartilham pouco código | Fatias verticais com pasta por funcionalidade | Se há poucas operações, uniformes e quase sem regra, camadas simples bastam |
| Capacidades de negócio claras, com necessidade de encapsulamento forte e possível extração futura | Componente/módulo por capacidade, com fatias dentro | Fatias soltas em uma única pasta de funcionalidades |
| Regra de negócio é usada por várias fatias | Domínio compartilhado (entidade, objeto de valor, serviço de domínio) | Se só uma fatia usa, mantenha a regra nela |
| Código parecido em duas fatias | Duplicar e anotar a semelhança | Em três ou mais usos reais, idênticos e estáveis, extrair para a área compartilhada adequada |
| Código parecido só em fatias da mesma funcionalidade | Área compartilhada local da funcionalidade | Se cruza funcionalidades e é infraestrutura, compartilhar globalmente; se é domínio, levar ao domínio |
| Fatia precisa de comportamento de outra | Extrair regra para o domínio ou publicar evento/mensagem | Fachada pública do módulo dono, nunca chamada ao interior da outra fatia |
| Fatia é leitura simples | Consulta direta no formato necessário, sem repositório nem modelo de domínio | Se a leitura tem regra de apresentação complexa, isolar essa regra dentro da fatia |
| Fatia tem regra complexa, invariantes ou várias entidades | Modelo de domínio rico, com regra no domínio | Roteiro procedural enquanto a regra for pequena |
| Fatia depende de sistema externo instável ou difícil de testar | Porta e adaptador dentro da fatia (ou do módulo) | Chamada direta, sem indireção, se o custo de testar for baixo |
| Estilo com núcleo de domínio isolado já em uso | Manter o núcleo; as fatias são a camada de aplicação, uma por caso de uso | Se não há núcleo, não criar só por simetria |
| Domínio forte, regras transversais densas, muitas fatias mexendo nas mesmas entidades | Fortalecer o domínio compartilhado; considerar módulos com fronteira ([07-monolito-modular](./07-monolito-modular.md)) | Se o domínio é fino, manter fatias com regra local |

Sinais de que uma **fatia cresceu demais** (heurísticas de aplicação, não regras das fontes):

- a fatia atende mais de um caso de uso ou tem ramificações por modo, tipo ou perfil de chamador;
- há mais de um motivo para mudar (regra de preço e regra de entrega na mesma fatia);
- a fatia tem muitos arquivos internos e começa a precisar de suas próprias camadas;
- partes da fatia são chamadas por outras fatias.

Ação: dividir em fatias menores por caso de uso e mover a regra comum para o domínio.

Sinais de que **várias fatias devem virar um módulo**:

- um grupo de fatias sempre muda junto e compartilha uma área local crescente de código de domínio;
- as fatias do grupo giram em torno das mesmas entidades e invariantes;
- outras partes do sistema só precisam de uma interface pequena desse grupo;
- há donos ou equipes distintos para o grupo;
- a área compartilhada local passou a ser importada de fora da funcionalidade.

Ação: criar o módulo com interface pública, esconder o interior e testar a fronteira ([07-monolito-modular](./07-monolito-modular.md)).

> Nota (posição minoritária): parte dos autores prefere empacotar por componente em vez de por funcionalidade solta, argumentando que sem visibilidade restrita o pacote vira só pasta e a regra de dependência erode; nesse modelo funcionalidades ficam dentro do componente. Outra linha afirma que fatias verticais e arquiteturas hexagonal ou clean não competem, atendem a preocupações diferentes, e que as camadas continuam existindo dentro da fatia. Há ainda quem defenda, contra a dominante, que uma pasta compartilhada dedicada é a primeira escolha para duplicação entre fatias, em vez de aguardar três usos.

## Checklist
**Ao planejar**

- [ ] A estrutura de primeiro nível nomeia funcionalidades ou capacidades de negócio?
- [ ] Cada caso de uso foi mapeado para uma fatia, com contrato de entrada e saída próprios?
- [ ] Está definido onde moram: infraestrutura compartilhada, domínio compartilhado, área local de funcionalidade?
- [ ] Existe regra explícita proibindo chamada direta entre fatias, com teste de arquitetura?
- [ ] A equipe consegue reconhecer cheiros e refatorar? Se não, há acompanhamento previsto?
- [ ] Está definida a forma padrão de lidar com validação, erro, autorização e transação?
- [ ] Foi decidido se há núcleo de domínio e quais regras vão para ele?
- [ ] Foi avaliado se as funcionalidades merecem agrupamento em módulos com fronteira?

**Ao revisar**

- [ ] A mudança coube em uma só fatia (mais domínio, se houver regra nova)?
- [ ] Nenhuma fatia importa tipo interno de outra?
- [ ] Código novo na área compartilhada tem pelo menos três usos reais e estáveis, ou é infraestrutura?
- [ ] Regra de negócio usada por mais de uma fatia está no domínio, e não duplicada nem em auxiliares?
- [ ] Abstração compartilhada não ganhou parâmetros e condicionais por uma fatia específica?
- [ ] A fatia usa o nível de sofisticação proporcional à sua regra?
- [ ] Mudanças em regra de domínio tiveram impacto verificado em todas as fatias que a usam?
- [ ] Testes da fatia estão com a fatia e rodam sem depender de outras fatias?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fatia importa serviço ou modelo interno de outra fatia | Mover a regra para o domínio ou trocar por evento/fachada pública; adicionar teste de arquitetura |
| Pasta de utilidades que cresce a cada tarefa e é importada por quase todas as fatias | Redistribuir: infraestrutura para o compartilhado técnico, regra para o domínio, resto para a funcionalidade dona; proibir o nome genérico |
| Mesma regra de negócio reimplementada em várias fatias, com resultados divergentes | Extrair para o domínio com testes; tratar como defeito de modelagem, não como duplicação aceitável |
| Função compartilhada com parâmetros e condicionais por fatia | Inlinar nas fatias chamadoras, manter só o que cada uma usa, apagar o resto e extrair de novo apenas se a duplicação reaparecer |
| Modelos de requisição e resposta reutilizados entre fatias, com campos opcionais "porque a outra precisa" | Separar por fatia |
| Fatia monolítica atendendo vários casos de uso com ramificações por modo | Dividir por caso de uso |
| Cada fatia resolve validação, erro ou autorização de um jeito próprio | Definir padrão transversal compartilhado e migrar |
| Camadas globais reaparecendo dentro de cada funcionalidade com interfaces vazias (serviço que só delega ao repositório) | Remover indireções sem função; manter portas só onde há dependência externa ou necessidade de teste |
| Domínio fino em todas as fatias e invariantes verificadas só na tela ou na borda | Mover invariantes para o domínio; considerar módulo com modelo rico |
| Grupo de fatias com área compartilhada local gigante e importada de fora | Promover a módulo com interface pública |
| Equipe sem prática de refatoração, fatias copiadas e coladas | Capacitar, adotar revisão por cheiro de código, impor extração quando a regra se repete |
| Estrutura de pastas por camada em um sistema de muitas funcionalidades pequenas, com mudanças que tocam todas as camadas | Migrar incrementalmente, funcionalidade por funcionalidade, mantendo o domínio como está |

## Exemplo agnóstico

Estrutura de pastas:

```
src/
  pedidos/                       # funcionalidade (ou módulo, se houver fronteira)
    criar-pedido/                # fatia: comando
      entrada, saida, validacao, caso-de-uso, dados, testes
    alterar-pedido/              # fatia: comando
    consultar-pedido/            # fatia: consulta, sem modelo de domínio
    listar-pedidos-do-cliente/   # fatia: consulta
    compartilhado/               # só código de criar e alterar pedido
  cobranca/
    emitir-fatura/
    ...
  dominio/                       # regras usadas por várias fatias
    pedido, item, valor-monetario, regra-de-desconto
  infraestrutura/                # plumbing: transação, registro, erro, autenticação
```

Fatia de leitura simples (roteiro direto, sem repositório genérico):

```
fatia consultar-pedido:
  entrada:  { idPedido }
  saida:    { id, situacao, itens[{descricao, quantidade, total}], total }
  executar(entrada, contexto):
    exigir autorizado(contexto, "ler-pedido")
    linha = contexto.dados.consultar(
      "SELECT ... FROM pedido p JOIN item i ON ... WHERE p.id = :id",
      { id: entrada.idPedido })
    se linha vazia: falhar(nao_encontrado)
    retornar montar_saida(linha)      # formato próprio desta fatia
```

Fatia de escrita com regra no domínio compartilhado:

```
fatia criar-pedido:
  entrada:  { idComando, idCliente, itens[{idProduto, quantidade}] }
  saida:    { idPedido }
  executar(entrada, contexto):
    validar(entrada)                          # regras de forma: obrigatório, faixa
    cliente = contexto.dados.carregar_cliente(entrada.idCliente)
    pedido  = Pedido.criar(cliente, entrada.itens)   # invariantes e desconto vivem no domínio
    em transação:                             # pedido e evento juntos; envio depois do commit
      contexto.dados.registrar_comando(entrada.idComando, pedido.id)
        em chave repetida: reverter e retornar o idPedido já gravado   # reenvio não cria outro pedido
      contexto.dados.salvar(pedido)
      contexto.saida.registrar(PedidoCriado(pedido.id))    # efeito para outras funcionalidades
    retornar { idPedido: pedido.id }
```

O evento vai para a saída transacional porque publicar depois de salvar perde o evento se o processo cai entre os dois ([outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md)).

Regra de compartilhamento aplicada:

```
duas fatias montam "resumo do item" de forma parecida
  -> duplicar (dois usos; podem divergir)
terceira fatia usa o mesmo resumo, idêntico e estável
  -> extrair para compartilhado/ da funcionalidade
função compartilhada ganha parâmetro "modoRelatorio"
  -> inlinar de volta em cada fatia e apagar o parâmetro
regra de desconto precisa estar igual em criar e alterar
  -> não é duplicação aceitável: vai para dominio/regra-de-desconto
```

Teste de arquitetura (pseudocódigo):

```
regra: nenhum arquivo em pedidos/criar-pedido referencia pedidos/alterar-pedido
regra: nada fora de pedidos/ referencia pedidos/compartilhado
regra: dominio/ não referencia fatias nem infraestrutura
falha o pipeline se qualquer regra for violada
```

## Referências
**Livros**

- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, capítulo sobre estilos de arquitetura (particionamento técnico × por domínio) — https://danlebrero.com/2021/11/17/fundamentals-of-software-architecture-summary/ (resumo por capítulo; livro em si não aberto: citado por conhecimento consolidado, regra confirmada pelo resumo e por Fowler e Brown abaixo) — embasa: definição de particionamento técnico (domínio espalhado em todas as camadas, bom para apps pequenos, degrada com a complexidade) versus particionamento por domínio.
- Simon Brown, "O capítulo que faltava" em Robert C. Martin, *Clean Architecture* (empacotar por camada, por funcionalidade, por componente, e portas e adaptadores) — https://www.milanjovanovic.tech/blog/clean-architecture-the-missing-chapter (resenha técnica do capítulo; livro não aberto: citado por conhecimento consolidado, confirmado pelo post do mesmo autor abaixo) — embasa: pacote por camada vira "bola de lama" quando tudo é público; pacote por funcionalidade mantém o relacionado junto; componente é mais grosso, com interface pública e interior oculto; testes de arquitetura para impor fronteiras.
- Simon Brown, *Software Architecture for Developers* — https://leanpub.com/software-architecture-for-developers (página aberta; não trata de empacotamento) — embasa: apenas contexto do autor.

**Artigos/papers**

- Martin Fowler, "PresentationDomainDataLayering" — https://martinfowler.com/bliki/PresentationDomainDataLayering.html — embasa: em escala, dividir primeiro por módulos de domínio e deixar camadas dentro; mudanças raramente ficam em uma só camada; troca da camada de dados é rara; equipes por camada criam atrito.
- Simon Brown, "Layers, hexagons, features and components" (reproduzido em https://www.goodreads.com/author_blog_posts/14401770-layers-hexagons-features-and-components) — embasa: com tudo público, pacotes são apenas pastas; pacote por funcionalidade fatia por funcionalidade; componente com interface pública única e implementação oculta; regras que dependem de revisão erodem.

**Blogs**

- Jimmy Bogard, "Vertical Slice Architecture" — https://www.jimmybogard.com/vertical-slice-architecture/ — embasa: crítica às camadas, uma fatia por requisição, regra "minimizar acoplamento entre fatias e maximizar dentro da fatia", nível de domínio por fatia e refatoração como origem dos padrões, limite de equipes sem prática de refatoração.
- Milan Jovanović, "Vertical Slice Architecture: Where Does the Shared Logic Live?" — https://www.milanjovanovic.tech/blog/vertical-slice-architecture-where-does-the-shared-logic-live — embasa: três níveis de compartilhamento (infraestrutura, domínio, local da funcionalidade), regra dos três usos, evitar pastas genéricas, modelos próprios por funcionalidade.
- Derek Comartin, "Organizing Code by Feature using Vertical Slices" — https://codeopinion.com/organizing-code-by-feature-using-vertical-slices/ — embasa: camadas continuam dentro da fatia, dependências escopadas por fatia, migração incremental.
- Derek Comartin, "Restructuring to a Vertical Slice Architecture" — https://codeopinion.com/restructuring-to-a-vertical-slice-architecture/ — embasa: acesso a dados no formato exato da fatia, domínio e ponto de entrada compartilhados, "o que muda junto fica junto".
- NDepend, "Vertical Slice Architecture in ASP.NET Core" — https://blog.ndepend.com/vertical-slice-architecture-in-asp-net-core/ — embasa: custos (duplicação, menos consistência, testabilidade), localidade de código, fatias dependendo de outras como causa de degradação, modelo de domínio único.
- Robert C. Martin, "Screaming Architecture" — https://blog.cleancoder.com/uncle-bob/2011/09/30/Screaming-Architecture.html — embasa: a estrutura de topo deve revelar o propósito do sistema, frameworks como ferramentas, casos de uso testáveis sem servidor nem banco.
- Sandi Metz, "The Wrong Abstraction" — https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction — embasa: duplicação custa menos que abstração errada, sequência de parâmetros e condicionais, inlinar de volta.

**Sites/guias de referência**

- Nenhum site de guia puro aberto; as fontes acima cobrem os tipos livro, artigo e blog.
