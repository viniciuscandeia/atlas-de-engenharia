---
assunto: arquitetura-e-estilos
topico: 14-arquitetura-orientada-a-eventos/01-eventos-comandos-consultas-e-mensagens
resumo: Distinção entre mensagem, comando, consulta e evento, anatomia e nomeação do evento, e a diferença entre evento de domínio (interno ao contexto) e evento de integração (contrato entre contextos).
quando_ler: ao decidir se algo deve ser publicado como evento ou enviado como comando, ao nomear e desenhar um evento novo, ou ao separar o que circula dentro de um serviço do que é exposto a outros
relacionados: [arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/16-event-sourcing, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/02-padroes-de-uso-e-conteudo-do-evento, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/05-antipadroes-e-quando-adotar, mensageria-e-processamento-assincrono, apis-e-contratos, design-de-codigo]
---
# Eventos, comandos, consultas e mensagens

## Conceitos

**Mensagem é o gênero; comando, evento, consulta e documento são intenções.** Uma mensagem é um registro de dados transmitido por um canal, com cabeçalho (identificador, tipo, instante, correlação, endereço de retorno) e corpo. O sistema de transporte não distingue o que ela significa. Quem distingue é o contrato entre emissor e receptor: o que o emissor espera que aconteça depois do envio. Essa expectativa é o critério que separa os quatro tipos.

| Tipo | Intenção do emissor | Tempo verbal do nome | Destinatário | Pode ser recusado | Espera algo de volta |
|---|---|---|---|---|---|
| **Comando** | Quero que este comportamento seja executado | Imperativo: `ConfirmarPedido` | Exatamente um, conhecido do emissor | Sim (valida e rejeita) | Resultado ou, no mínimo, aceite ou rejeição |
| **Consulta** | Quero ler este dado | Interrogativo ou substantivo: `ObterSaldo` | Um que detém o dado | Sim (erro, sem permissão) | Sempre: a resposta é o objetivo |
| **Evento** | Isto aconteceu | Passado: `PedidoConfirmado` | Zero a n, desconhecidos do emissor | Não: o fato já ocorreu | Nada: o emissor não espera reação |
| **Documento** | Aqui estão estes dados | Substantivo: `ExtratoMensal` | Um ou mais | Depende | Nada específico |

**Evento.** Registro imutável de algo relevante que já aconteceu no negócio ou no sistema. Três propriedades o definem:

- **É fato passado.** Não se pede ao receptor que faça algo; informa-se que algo ocorreu. Não existe "recusar" um fato; o receptor pode ignorá-lo, mas não desfazê-lo.
- **É imutável.** Corrigir um fato é publicar outro fato (`PedidoCancelado`), nunca editar o anterior.
- **O produtor não sabe quem escuta nem se alguém escuta.** Essa ignorância é a fonte do desacoplamento e também a causa dos riscos tratados em [04](./04-acoplamento-residual-e-consistencia-eventual.md).

**Comando.** Pedido de execução de comportamento. O emissor sabe quem deve executar e quer que execute; está acoplado à capacidade do destinatário. Um comando é processado uma única vez por um único tratador, e costuma produzir eventos como resultado. Um evento, ao contrário, pode ser processado zero ou n vezes, por tratadores com propósitos diferentes.

**Consulta.** Pedido de dado sem efeito colateral. O resultado é o propósito. Se o emissor precisa da resposta para continuar, a interação é requisição e resposta, tratada em [03](./03-topologias-fluxo-erros-e-requisicao-resposta.md); consultas sobre modelos de leitura derivados de eventos são o tema de [15 — CQRS](../15-cqrs.md).

**Evento versus documento.** A diferença está no tempo e no conteúdo. O documento existe para transferir dados e pode ser lido a qualquer momento. O evento existe para ser reagido logo; seu conteúdo costuma ser secundário, e muitos eventos são quase vazios porque a simples ocorrência já indica ao observador que deve agir. O quanto o evento carrega é uma decisão de projeto: [02](./02-padroes-de-uso-e-conteudo-do-evento.md).

**Por que confundir gera acoplamento oculto.**

- *Evento que é comando disfarçado* (publicado esperando que um consumidor específico aja): o produtor passa a depender, em tempo de execução, de que alguém reaja. O código não mostra isso; remover ou atrasar o consumidor quebra o processo sem erro no produtor. Não há tratador de falha porque ninguém "devia" nada formalmente.
- *Comando enviado por publicação com vários assinantes*: dois consumidores executam o mesmo pedido, ou nenhum o faz, e a responsabilidade pelo resultado some.
- *Evento sem informação de causa* (`ClienteAlterado`): o consumidor infere o motivo a partir dos dados e infere errado; cada consumidor reimplementa uma regra de negócio que pertencia ao produtor.
- *Consulta modelada como evento*: o produtor publica e bloqueia à espera de resposta; é chamada síncrona com custo de infraestrutura assíncrona.

**Teste de uma pergunta para classificar.** Quem decide a ação seguinte? Se o emissor decide e exige a ação, é comando. Se o emissor só declara o fato e cada receptor decide o que fazer, é evento. Se o emissor precisa de um valor de volta, é consulta.

**Evento de domínio e evento de integração.** Semanticamente ambos são "algo aconteceu"; diferem em escopo, transporte e compromisso de contrato.

| Aspecto | Evento de domínio (interno, "de dentro") | Evento de integração (externo, "de fora") |
|---|---|---|
| Alcance | Dentro de um contexto delimitado ou serviço | Entre contextos, serviços ou sistemas externos |
| Vocabulário | Linguagem interna do contexto; granular | Linguagem estável, compreensível fora do contexto |
| Transporte | Despachante em memória ou canal interno | Canal de mensageria entre processos |
| Síncrono ou assíncrono | Pode ser síncrono, dentro da transação | Sempre assíncrono |
| Quando é emitido | Ao ocorrer na operação, antes ou depois do commit conforme a estratégia | Só depois que a mudança foi persistida com sucesso |
| Compromisso de contrato | Interno; livre para mudar com o código | API pública: versionado, documentado, com dono |
| Conteúdo | O que o contexto precisa para suas reações | O que os consumidores externos precisam, sem expor o modelo interno |

Eventos de domínio servem para tornar explícitos os efeitos colaterais de uma operação entre agregados do mesmo contexto: a regra "quando X acontece, Y também acontece" deixa de estar escondida em código acoplado e vira um evento nomeado com tratadores. O conjunto de tratadores é aberto: acrescentar um novo não altera o código que levanta o evento. Um tratador de evento de domínio pode, por sua vez, criar e publicar um evento de integração.

> Nota (posição minoritária): há três posições sobre a fronteira. (a) Guia do ecossistema de microsserviços da plataforma de um fornecedor: os dois são semanticamente idênticos e só a implementação difere (despacho em memória versus mensageria). (b) Prática de autores de eventos orientados a fluxo: evitar os dois termos por confusos e falar de eventos **internos** e **externos**, ambos de domínio, com canais separados. (c) Posição de Comartin: nem todo evento de domínio deve ficar preso ao contexto; eventos de domínio comportamentais, estáveis e compreendidos fora do contexto podem ser publicados como estão, enquanto eventos de propagação de dados ou de natureza CRUD devem virar eventos de integração. As três concordam no essencial: o que cruza a fronteira é contrato público e precisa ser projetado como tal. Adote a separação em dois níveis (interno livre, externo contratado) e a promoção explícita de um evento interno a externo.

## Regras

1. **DEVE** nomear eventos no passado, na linguagem do domínio, descrevendo o fato de negócio (`PedidoConfirmado`, `PagamentoRecusado`), e comandos no imperativo (`ConfirmarPedido`). Porque: o tempo verbal torna a intenção visível e impede confundir pedido com fato.
2. **DEVE** classificar cada interação antes de escolher o canal: comando tem destinatário único e conhecido; evento tem destinatários abertos; consulta exige resposta. Porque: o canal de publicação com vários assinantes aplicado a um comando perde a garantia de um único executor.
3. **DEVE** tratar o evento como imutável e corrigir fatos publicando novos eventos. Porque: consumidores já agiram sobre o fato original; reescrevê-lo deixa estados divergentes sem rastro.
4. **DEVE** incluir em todo evento ao menos: identificador único do evento, tipo, instante em que o fato ocorreu (distinto do instante de publicação), identificador da entidade ou agregado afetado e identificador de correlação do processo. Porque: sem eles não há deduplicação, ordenação lógica nem rastreio ponta a ponta ([03](./03-topologias-fluxo-erros-e-requisicao-resposta.md)).
5. **DEVE** registrar no evento o motivo de negócio da mudança, não só os campos alterados (`EnderecoCorrigido` versus `EnderecoMudouDeCidade`, e não `ClienteAlterado`). Porque: o consumidor decide pelo significado; sem ele, infere a causa pelos dados e erra.
6. **DEVE** emitir eventos de integração somente depois que a mudança foi persistida, de modo que a publicação e a persistência não divirjam. Porque: evento de algo que não aconteceu faz consumidores agirem sobre um estado que não existe. Mecanismo de garantia: [sistemas-distribuidos-e-consistencia](../../sistemas-distribuidos-e-consistencia/).
7. **DEVE** tratar o evento de integração como API pública: dono nomeado, esquema documentado, versão e política de compatibilidade. Porque: consumidores desconhecidos tornam toda mudança potencialmente quebrante. Esquema e versionamento: [apis-e-contratos](../../apis-e-contratos/).
8. **DEVERIA** manter eventos internos granulares e privados, e promover a evento externo apenas o que tem significado fora do contexto, em canal próprio. Porque: expor eventos internos acopla consumidores ao funcionamento interno e congela a implementação.
9. **DEVERIA** usar eventos de domínio dentro do contexto para explicitar efeitos colaterais entre agregados, em vez de chamadas encadeadas ocultas. Porque: a regra fica nomeada e aberta a novos tratadores sem alterar o código que a dispara.
10. **EVITAR** publicar comando como evento esperando um consumidor específico. Porque: cria dependência de execução que o código e o contrato não mostram. Se há destinatário único que deve agir e responder, é comando ([05](./05-antipadroes-e-quando-adotar.md)).
11. **EVITAR** eventos genéricos de alteração (`RegistroAtualizado`, `EntidadeAlterada`). Porque: dizem que algo mudou, não o que aconteceu no negócio; empurram para cada consumidor a interpretação.
12. **EVITAR** eventos de domínio que carregam o objeto de domínio inteiro ou referências ao modelo interno. Porque: o consumidor passa a depender do modelo e das mudanças dele.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O emissor exige que um serviço específico execute algo e precisa saber se deu certo | Comando para um destinatário, com resultado ou aceite/rejeição | Se só informa o fato e não se importa com reação, publique evento |
| O emissor precisa de um dado para continuar | Consulta (requisição e resposta); avalie chamada direta | Se o dado pode chegar antes por evento, mantenha cópia local ([02](./02-padroes-de-uso-e-conteudo-do-evento.md)) |
| O fato interessa a outras partes do mesmo contexto | Evento de domínio, tratado no processo | Se interessa a outros contextos, promova a evento de integração |
| Um consumidor externo precisa reagir ao fato | Evento de integração publicado em canal externo, com contrato | Se só o mesmo time consome, mantenha interno |
| O evento de domínio é comportamental, estável e compreendido fora do contexto | Pode ser publicado externamente como está, versionado | Se é de propagação de dados ou nome CRUD, crie um evento de integração específico |
| Os efeitos entre agregados devem valer na mesma transação | Despacho síncrono dentro da transação | Se aceita atraso, despacho assíncrono e consistência eventual ([04](./04-acoplamento-residual-e-consistencia-eventual.md)) |

## Checklist

**Ao planejar**

- [ ] Cada interação foi classificada como comando, consulta, evento ou documento antes de escolher o canal.
- [ ] Todo evento tem nome no passado e descreve um fato de negócio, não uma operação sobre dados.
- [ ] Está definido o que é evento interno e o que é evento externo, e o caminho de promoção.
- [ ] Cada evento externo tem dono, esquema, versão e consumidores conhecidos (mesmo que o produtor não os acione).
- [ ] O momento de emissão em relação ao commit está decidido e não admite divergência.

**Ao revisar**

- [ ] Nenhum evento é publicado esperando que um consumidor específico aja ou responda.
- [ ] Nenhum comando é publicado em canal com múltiplos assinantes.
- [ ] Nenhum nome é genérico (`Atualizado`, `Alterado`, `Mudou`).
- [ ] Todo evento carrega identificador, instante do fato, entidade afetada e correlação.
- [ ] Eventos internos não aparecem em canais consumidos por outros times.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Evento no passado, mas o produtor para ou falha se ninguém o consome | É comando: envie ao destinatário e trate rejeição e falha |
| Comando publicado para "todos os interessados" e executado duas vezes | Entregue em canal de destinatário único |
| `ClienteAlterado` com 30 campos e consumidores que comparam antes e depois | Eventos específicos de negócio (`EnderecoDeEntregaTrocado`) |
| Eventos internos republicados sem mudança em canal usado por outro time | Evento externo próprio, enriquecido e versionado |
| Evento publicado antes do commit e a transação falha | Emitir após persistir, com garantia de publicação |
| Consumidor reconstrói regra de negócio somando eventos granulares | Evento resumo com o fato de negócio completo ([02](./02-padroes-de-uso-e-conteudo-do-evento.md)) |

## Exemplo agnóstico

```text
# Comando: um destinatário, pede comportamento, pode ser rejeitado
Comando ConfirmarPedido { pedidoId, solicitadoEm, idDeduplicacao }
  -> tratador de Pedidos: valida, persiste, levanta eventos
  <- resultado: Aceito | Rejeitado(motivo)

# Evento de domínio (interno, no mesmo contexto, na mesma transação)
EventoDeDominio PedidoConfirmado { pedidoId, itens[], total, ocorridoEm }
  tratadores internos: reservar-credito, registrar-comprador

# Evento de integração (externo, contrato público, gravado na transação, enviado após o commit)
EventoDeIntegracao PedidoConfirmado.v1 {
  idEvento, tipo, ocorridoEm, correlacaoId,
  pedidoId, clienteId, valorTotal, moeda
}   # sem itens internos nem estado do agregado
  -> publicado depois da persistência, em canal "pedidos-externo"
  -> consumidores: Faturamento, Expedicao, Notificacoes (desconhecidos do produtor)
```

## Referências

**Livros**

- Gregor Hohpe, Bobby Woolf, *Enterprise Integration Patterns*, padrões Message, Command Message e Event Message — https://www.enterpriseintegrationpatterns.com/patterns/messaging/CommandMessage.html e https://www.enterpriseintegrationpatterns.com/patterns/messaging/EventMessage.html (site de padrões do próprio livro) — embasa: comando como mensagem que invoca procedimento em outra aplicação; evento como notificação assíncrona cuja diferença para documento está no tempo e no conteúdo.
- Cesar de la Torre e outros, *.NET Microservices: Architecture for Containerized .NET Applications* (livro eletrônico gratuito da editora), capítulo sobre eventos de domínio — https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/domain-events-design-implementation — embasa: eventos de domínio versus de integração, despacho antes ou depois do commit, evento processado zero ou n vezes versus comando uma vez, nomeação no passado e imutabilidade.
- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, capítulo sobre o estilo orientado a eventos (não aberto: citado por conhecimento consolidado) — embasa: o estilo como conjunto de componentes que reagem assincronamente a eventos; confirmado pelo guia de arquitetura aberto listado abaixo.

**Artigos/papers**

- Brenda Michelson, *Event-Driven Architecture Overview* (trecho introdutório da página) — https://complexevents.com/2006/07/21/event-driven-architecture-overview/ — embasa: definição de evento como ocorrência notável dentro ou fora do negócio que pode acionar serviços.

**Blogs**

- Martin Fowler, *What do you mean by "Event-Driven"?* — https://martinfowler.com/articles/201701-event-driven.html — embasa: evento usado como "comando passivo-agressivo" e a confusão entre padrões.
- Oskar Dudycz, *Internal and external events, or how to design event-driven API* — https://event-driven.io/en/internal_external_events/ — embasa: eventos internos granulares versus externos enriquecidos, canais separados, evento como API.
- Derek Comartin, *Should you publish Domain Events or Integration Events?* — https://codeopinion.com/should-you-publish-domain-events-or-integration-events/ — embasa: critérios de estabilidade, entendimento e requisito do consumidor para expor eventos de domínio.
- Derek Comartin, *Beware of Anti-Patterns in Event Driven Architecture* — https://codeopinion.com/beware-anti-patterns-in-event-driven-architecture/ — embasa: comandos invocam comportamento com um consumidor, eventos notificam; eventos CRUD e vazamento de internos.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Event-driven architecture style* — https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/event-driven — embasa: produtores, consumidores e canais; produtor desconhece consumidores.
