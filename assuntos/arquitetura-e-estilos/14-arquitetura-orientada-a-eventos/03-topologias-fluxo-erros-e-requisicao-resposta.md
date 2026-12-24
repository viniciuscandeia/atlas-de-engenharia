---
assunto: arquitetura-e-estilos
topico: 14-arquitetura-orientada-a-eventos/03-topologias-fluxo-erros-e-requisicao-resposta
resumo: Topologia com intermediário simples versus com mediador, como manter o fluxo de negócio visível e depurável, tratamento de erro em fluxos assíncronos e requisição e resposta sobre canais assíncronos.
quando_ler: ao escolher entre fluxo encadeado por eventos e fluxo coordenado, ao projetar rastreio e tratamento de falha de um processo de várias etapas, ou quando um produtor precisa de resposta de um consumidor
relacionados: [arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/01-eventos-comandos-consultas-e-mensagens, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/04-acoplamento-residual-e-consistencia-eventual, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/05-antipadroes-e-quando-adotar, mensageria-e-processamento-assincrono, sistemas-distribuidos-e-consistencia, observabilidade-e-operacao, resiliencia-e-tolerancia-a-falhas]
---
# Topologias, fluxo, erros e requisição e resposta

## Conceitos

**Elementos do estilo.** Produtores geram eventos; consumidores escutam; canais (intermediários de eventos) os transportam. A entrega é quase em tempo real, e os consumidores independem uns dos outros: no modelo de publicação e assinatura, cada assinante vê todos os eventos; no modelo de fluxo, os eventos ficam em um registro durável e cada cliente lê da posição que quiser. Diferenças entre fila, fluxo, semântica de entrega e contrapressão: [mensageria-e-processamento-assincrono](../../mensageria-e-processamento-assincrono/).

**Topologia com intermediário simples.** Não há coordenador. Um componente produz um evento inicial; os processadores interessados o consomem, e cada um pode publicar novos eventos que desencadeiam os próximos passos. O fluxo emerge das assinaturas.

- Ganhos: alta agilidade (novo comportamento é ligar um processador a um canal existente, como uma trilha de auditoria), alto paralelismo e vazão, ótima escalabilidade, tolerância a falha por componente.
- Custos: ninguém é dono do estado de uma transação de negócio de várias etapas, nem sabe que uma etapa falhou; não há mecanismo embutido de reinício ou reprodução; a coordenação é diluída; a observabilidade é difícil; a carga cognitiva é alta; transações distribuídas são arriscadas e a topologia é fonte de inconsistência de dados.
- Indicada quando o fluxo é relativamente simples e não exige orquestração central.

**Topologia com mediador.** Um componente central, o mediador, conhece o fluxo do negócio: recebe o evento inicial, mantém o estado do processo, despacha **comandos** a canais dedicados de cada processador, acompanha as respostas e trata erro e reinício.

- Ganhos: coordenação e sequenciamento mais simples; tratamento de erro distribuído centralizado; consistência mais próxima de transacional; fluxo explícito em um só lugar.
- Custos: mais acoplamento entre mediador e processadores; evoluir exige mudar dois lugares (processador e mediador); o mediador vira gargalo, ponto de falha e, se concentrar o fluxo de todos, um centro de decisão que a equipe responsável pode transformar em gargalo organizacional.
- Observação: no mediador, o que circula do mediador para o processador é **comando** (um destinatário, uma execução), não evento. Isso é coerente, não um erro de modelagem ([01](./01-eventos-comandos-consultas-e-mensagens.md)).

| Aspecto | Intermediário simples (encadeado por eventos) | Mediador |
|---|---|---|
| Quem conhece o fluxo | Ninguém por inteiro | O mediador |
| Mensagens | Eventos | Comandos do mediador, eventos de resposta |
| Tratamento de erro | Em cada consumidor, mais infraestrutura de erro | Centralizado no mediador |
| Extensibilidade | Alta: assinar basta | Média: alterar o fluxo no mediador |
| Acoplamento | Baixo | Maior, entre mediador e processadores |
| Paralelismo | Alto, natural | Definido pelo fluxo do mediador |
| Risco | Fluxo invisível, falha silenciosa | Gargalo, ponto único de falha, mediador monolítico |

Distinção entre coreografia e orquestração entre serviços, com critérios de escolha: [12 — estilos de interação entre serviços](../12-interacao-entre-servicos-orquestracao-e-coreografia.md). Sagas e compensação: [sistemas-distribuidos-e-consistencia](../../sistemas-distribuidos-e-consistencia/).

**Híbrido.** É comum e saudável usar mediador (ou orquestrador) em processos que exigem sequência, pontos de verificação e compensação, e intermediário simples em ramificações de fan-out de alto volume ou de extensão (auditoria, notificação, indexação). O mediador deve ser por processo ou por domínio, não um único coordenador global.

**Manter o fluxo visível e depurável.** Em uma chamada síncrona, a pilha de chamadas mostra o caminho. Em um sistema orientado a eventos não há contexto de chamada compartilhado: uma transação de negócio atravessa produtores, canais e consumidores independentes. A visibilidade precisa ser projetada desde o início, pois instrumentar depois é muito mais difícil.

- **Identificador de correlação** em todo evento, propagado por todo consumidor que publica evento ou comando derivado; **identificador de causação** (qual evento originou este) permite reconstruir a árvore.
- **Catálogo de eventos**: para cada evento, dono, esquema, produtores, consumidores conhecidos e processo de negócio a que pertence. Pode ser gerado a partir de metadados e mantido junto ao código.
- **Mapa do fluxo** por processo de negócio, mantido como documento vivo (diagrama gerado ou revisado a cada mudança), porque o fluxo não existe em nenhum arquivo de código.
- **Rastreamento distribuído** com correlação entre produção e consumo; logs estruturados com identificador do processo.
- **Métricas de processo**, não só de componente: tempo de ponta a ponta, taxa de processos concluídos, **processos parados** (início sem desfecho dentro de um prazo, detectado por um temporizador que emite um evento de expiração).
- **Testes de fluxo ponta a ponta** com transações sintéticas em produção ou em ambiente equivalente, porque testar componentes isolados não prova o fluxo.
- Observabilidade em geral: [observabilidade-e-operacao](../../observabilidade-e-operacao/).

**Tratamento de erro.** A comunicação assíncrona torna o erro assíncrono: o produtor já seguiu adiante quando o consumidor falha.

- **Falha técnica** (consumidor indisponível, exceção transitória): retentativa com limite e espera crescente. **Falha permanente** (mensagem inválida, regra violada): vai a um fluxo de erro para inspeção (fila de mensagens mortas, detalhes em [mensageria-e-processamento-assincrono](../../mensageria-e-processamento-assincrono/)). Reenvio após correção pode reordenar eventos.
- **Falha de negócio** é fato, não exceção: o processo que não pode seguir publica `PagamentoRecusado`, `EstoqueInsuficiente`, e os interessados reagem (cancelar, avisar, compensar). Modelar o desfecho negativo como evento é o que torna o fluxo completo.
- **Compensação**: quando um processo atravessa vários serviços, uma etapa posterior que falha exige desfazer logicamente as anteriores (sagas: [sistemas-distribuidos-e-consistencia](../../sistemas-distribuidos-e-consistencia/)).
- **Perda de dados**: se um componente cai antes de entregar o evento ao próximo, ele se perde. Persistir o evento em trânsito e só remover do canal depois de o próximo componente confirmar. Duplicidade resultante: consumidores idempotentes ([mensageria-e-processamento-assincrono](../../mensageria-e-processamento-assincrono/)).
- **Quem trata**: no intermediário simples, cada consumidor mais um processador de erro dedicado; no mediador, o próprio mediador.

**Requisição e resposta sobre canais assíncronos.** Às vezes o produtor precisa de um resultado imediato de um consumidor (por exemplo, elegibilidade do cliente antes de seguir). Sobre mensageria isso se faz com um par de mensagens: o solicitante envia a requisição a um canal de requisição, e o respondedor devolve a resposta a um canal de resposta.

- **Endereço de retorno**: a requisição informa onde a resposta deve ser enviada, no cabeçalho; o respondedor não precisa conhecer o canal de antemão.
- **Identificador de correlação**: o solicitante gera um identificador na requisição, e o respondedor o copia para a resposta, para o solicitante associar resposta e requisição.
- O canal de requisição pode ser ponto a ponto ou de publicação e assinatura; o de resposta quase sempre é ponto a ponto, pois transmitir respostas a todos raramente faz sentido.
- **Dois modos de espera**: bloqueio síncrono (uma linha de execução envia e espera; simples, mas difícil de restabelecer se o solicitante cai) ou retorno por chamada (outra linha de execução escuta as respostas e invoca a continuação; permite várias requisições pendentes, com mais complexidade para restabelecer o contexto).
- Prever **prazo limite** e tratamento de resposta tardia ou ausente; sem isso o solicitante espera para sempre.

> Nota (posição minoritária): o guia de arquitetura aberto apresenta requisição e resposta sobre canais como técnica válida do estilo. Parte da literatura prática a classifica como antipadrão: síncrono disfarçado de assíncrono, que mistura o custo do intermediário e do prazo limite com a acoplagem temporal de uma chamada direta, e recomenda chamada síncrona com retentativas e disjuntor para interações de requisição e resposta. Adote: use requisição e resposta sobre canal só quando o canal assíncrono já existe e traz valor próprio (absorção de pico, isolamento de falha, entrega a vários processadores); do contrário, chamada direta ([12](../12-interacao-entre-servicos-orquestracao-e-coreografia.md)).

## Regras

1. **DEVE** escolher a topologia pelo fluxo: intermediário simples para reações independentes ou fluxos curtos sem sequência obrigatória; mediador (ou orquestrador) para processos com sequência, pontos de verificação, tempo limite e compensação. Porque: sem dono do estado, falha em etapa intermediária deixa o processo parado sem ninguém saber.
2. **DEVE** definir um dono para cada processo de negócio de várias etapas, mesmo na topologia encadeada, e detectar processos que não chegam a um desfecho em um prazo. Porque: o fluxo sem dono falha em silêncio.
3. **DEVE** incluir identificador de correlação em todo evento e comando, propagá-lo em tudo o que um consumidor publica e registrá-lo em todo log. Porque: sem isso não há como juntar as pontas de uma transação assíncrona.
4. **DEVE** manter catálogo de eventos com dono, produtores e consumidores, e um mapa do fluxo de cada processo relevante. Porque: o fluxo não aparece em código algum; a documentação é o único modo de ler o sistema inteiro.
5. **DEVE** modelar o desfecho negativo do processo como evento explícito (`PagamentoRecusado`), não como exceção engolida. Porque: os demais participantes precisam reagir a ele.
6. **DEVE** persistir o evento em trânsito e confirmar o recebimento só depois do processamento. Porque: um componente que cai entre receber e entregar perde o evento.
7. **DEVE** ter fluxo de erro explícito (retentativas limitadas, destino de falhas permanentes, reprocessamento) e alarme sobre ele. Porque: erro assíncrono não chega ao produtor; sem fluxo de erro, falhas se acumulam sem ser vistas.
8. **DEVE** definir prazo limite, correlação e tratamento de resposta tardia em toda requisição e resposta sobre canais. Porque: sem prazo, uma resposta que nunca chega prende o solicitante.
9. **DEVERIA** usar mediador por processo ou por domínio e mantê-lo sem lógica de negócio dos processadores. Porque: um mediador global ou com regras de negócio vira monólito e gargalo de equipe.
10. **DEVERIA** limitar o número de saltos de eventos de um processo encadeado e revisar cadeias longas. Porque: confiabilidade se compõe a cada elo, e cadeias longas são pipelines sequenciais disfarçados de eventos.
11. **DEVERIA** testar o fluxo de ponta a ponta com transações sintéticas, e simular atraso e falha de consumidores. Porque: testes de componente não detectam fluxo quebrado entre componentes.
12. **EVITAR** compensar por tentativa e erro dentro de cada consumidor. Porque: a lógica de compensação espalhada se contradiz; centralize em orquestrador ou projete saga.
13. **EVITAR** requisição e resposta sobre canal quando uma chamada direta atende à latência. Porque: soma custo operacional do intermediário sem ganhar desacoplamento temporal.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Os processadores reagem de forma independente, sem ordem obrigatória | Intermediário simples (encadeado) | Se há ordem, pontos de verificação ou compensação, mediador |
| O processo precisa de estado, reinício, compensação e visão central | Mediador ou orquestrador, por processo | Se exige alta vazão e o fluxo é simples, encadeado |
| Há ramificações de alto volume dentro de um processo coordenado | Híbrido: mediador no núcleo, fan-out por eventos nas bordas | Mantenha um só estilo por simplicidade |
| O produtor precisa de resposta imediata | Chamada direta (requisição e resposta síncrona) | Requisição e resposta sobre canal, com correlação e prazo, só se o canal traz valor próprio |
| O processo atravessa serviços e uma etapa tardia pode falhar | Saga com compensação | Se uma transação local basta, não use saga |
| O fluxo é difícil de explicar sem rodar o sistema | Catálogo, mapa do fluxo, correlação e métricas de processo | Se não há como, reduza o número de saltos |
| Há muitos eventos finos e um processo difícil de analisar | Consolidar em eventos de resultado do negócio | Mantenha, se cada um tem consumidor próprio |

## Checklist

**Ao planejar**

- [ ] Cada processo de várias etapas tem dono, desfecho positivo e negativo modelados como eventos, e prazo de conclusão.
- [ ] A topologia foi escolhida e justificada por processo (encadeado, mediador ou híbrido).
- [ ] Identificador de correlação e de causação definidos e propagados.
- [ ] Fluxo de erro definido: retentativa, destino de falha permanente, reprocessamento, alarme.
- [ ] Catálogo de eventos e mapa do fluxo previstos e com dono.
- [ ] Requisições e respostas sobre canal têm endereço de retorno, correlação e prazo.

**Ao revisar**

- [ ] É possível descrever o fluxo de cada processo sem executar o sistema, usando só o catálogo e o mapa.
- [ ] Todo processo parado é detectado por métrica ou temporizador.
- [ ] Nenhum consumidor engole exceção de negócio; o desfecho negativo é publicado.
- [ ] Nenhuma cadeia de eventos tem mais saltos do que a equipe consegue rastrear.
- [ ] O mediador não contém regra de negócio dos processadores nem concentra todos os processos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Só se descobre o fluxo olhando tráfego em produção | Catálogo, mapa do fluxo, correlação, métricas de processo |
| Processo "some" no meio: pedido confirmado sem fatura, sem erro algum | Dono do processo, temporizador de expiração, evento de falha |
| Cadeia de seis saltos em que a falha do terceiro derruba o resto | Orquestrar o trecho sequencial; fan-out do evento original para o que é independente |
| Mediador com regra de negócio e todo processo da empresa passando por ele | Um mediador por processo; regra no processador |
| Retentativas infinitas que travam um canal | Limite, destino de falhas permanentes, alarme |
| Solicitante publica pedido e bloqueia esperando resposta com prazo | Chamada direta, ou canal só com valor claro e prazo tratado |
| Cada serviço reinventa compensação | Saga com orquestrador ou desenho explícito de compensações |

## Exemplo agnóstico

```text
# Topologia encadeada: reações independentes
PedidoConfirmado
  -> Faturamento    : publica FaturaEmitida
  -> Expedicao      : publica EnvioProgramado
  -> Notificacoes   : envia aviso (não publica nada)
  -> Auditoria      : registra (não publica nada)

# Topologia com mediador: processo sequencial com compensação
Mediador "ProcessoDePedido" (estado por pedidoId)
  recebe PedidoConfirmado
  # cada mensagem: uma transação com trava do estado, idMensagem único, novo estado
  # e comandos/eventos na saída transacional
  envia comando  ReservarEstoque   -> espera EstoqueReservado | EstoqueInsuficiente
  se EstoqueInsuficiente: publica PedidoCancelado
  se EstoqueReservado: envia comando CobrarPagamento -> espera PagamentoAprovado | PagamentoRecusado
  se PagamentoAprovado: publica PedidoPago; fim
  se PagamentoRecusado: envia comando LiberarEstoque; publica PedidoCancelado
  se nada em 15 min, em qualquer espera:
    envia comandos CancelarCobranca e LiberarEstoque   # idempotentes; valem mesmo antes do comando original
    publica ProcessoExpirado; alerta
  resposta que chega depois do fim: EstoqueReservado -> LiberarEstoque; PagamentoAprovado -> CancelarCobranca
    (só se o processo terminou cancelado ou expirado; se terminou pago, ignora)
  # tabela completa de estado por mensagem: ../12-interacao-entre-servicos-orquestracao-e-coreografia.md
  todos os eventos e comandos carregam correlacaoId = pedidoId

# Requisição e resposta sobre canais (uso restrito)
Requisicao { correlacaoId: "r-91", enderecoDeRetorno: "respostas-solicitante-A", prazo: 2s }
Resposta   { correlacaoId: "r-91", resultado: Elegivel }
  solicitante: se não houver resposta em 2s, trata como indisponível
```

## Referências

**Livros**

- Gregor Hohpe, Bobby Woolf, *Enterprise Integration Patterns*, padrões Request-Reply, Return Address e Correlation Identifier — https://www.enterpriseintegrationpatterns.com/patterns/messaging/RequestReply.html, https://www.enterpriseintegrationpatterns.com/patterns/messaging/ReturnAddress.html e https://www.enterpriseintegrationpatterns.com/patterns/messaging/CorrelationIdentifier.html (site de padrões do próprio livro) — embasa: par de mensagens em canais de requisição e resposta, endereço de retorno, correlação e os dois modos de espera.
- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, capítulo sobre o estilo orientado a eventos (não aberto: citado por conhecimento consolidado) — embasa: as topologias de intermediário simples e de mediador; confirmado pelo guia de arquitetura aberto listado abaixo.
- Cesar de la Torre e outros, *.NET Microservices: Architecture for Containerized .NET Applications* (livro eletrônico gratuito da editora), capítulo sobre eventos de domínio — https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/domain-events-design-implementation — embasa: ações compensatórias em consistência eventual.

**Artigos/papers**

- Patrick Eugster, Pascal Felber, Rachid Guerraoui, Anne-Marie Kermarrec, *The Many Faces of Publish/Subscribe*, ACM Computing Surveys, 2003 — https://www.cs.princeton.edu/courses/archive/spr17/cos598D/PublishSubscribe03.pdf — embasa: desacoplamento de espaço, tempo e sincronização entre publicador e assinante.

**Blogs**

- Martin Fowler, *What do you mean by "Event-Driven"?* — https://martinfowler.com/articles/201701-event-driven.html — embasa: fluxo lógico que não aparece em nenhum trecho de código e só se descobre monitorando a produção.
- Resumo técnico de topologias de eventos, *Understanding Event-Driven Architecture* — https://thirstyexplorer.substack.com/p/understanding-event-driven-architecture — embasa: comparação de tratamento de erro, observabilidade e tradeoffs entre as duas topologias, e a abordagem híbrida (fonte secundária; a regra vem confirmada pelo guia de arquitetura).
- CloudStreet, capítulo de antipadrões do livro aberto *Event-Driven Architecture* — https://cloudstreet-dev.github.io/Event-Driven-Architecture/ch09-anti-patterns.html — embasa: síncrono disfarçado de assíncrono, cadeias sequenciais como monólito distribuído, fluxo de erro (posição minoritária sobre requisição e resposta).

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Event-driven architecture style* — https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/event-driven — embasa: topologias de intermediário e de mediador, processador de erro, perda de dados e reconhecimento, observabilidade com correlação, requisição e resposta sobre canais.
