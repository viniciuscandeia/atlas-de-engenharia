---
assunto: arquitetura-e-estilos
topico: 14-arquitetura-orientada-a-eventos/05-antipadroes-e-quando-adotar
resumo: Catálogo de antipadrões da arquitetura orientada a eventos (evento como comando disfarçado, eventos genéricos de alteração, cadeias invisíveis, consumidor que consulta o produtor a cada evento) e critérios para saber quando o estilo é indicado ou é complexidade desnecessária.
quando_ler: ao decidir se adota o estilo, ao revisar um sistema que já usa eventos e está difícil de entender, ou quando suspeitar que uma chamada direta bastaria
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/16-event-sourcing, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/01-eventos-comandos-consultas-e-mensagens, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/03-topologias-fluxo-erros-e-requisicao-resposta, mensageria-e-processamento-assincrono, decisoes-e-documentacao]
---
# Antipadrões e quando adotar a arquitetura orientada a eventos

## Conceitos

**Estilo orientado a eventos.** Produtores geram eventos, consumidores reagem, canais transportam. O estilo troca simplicidade de raciocínio por flexibilidade: o fluxo deixa de estar escrito em código e passa a emergir das assinaturas; o estado deixa de ser atômico e passa a ser eventual; o erro deixa de voltar ao chamador. Quem adota deve ganhar algo que compense essa troca.

**Quando é indicado.** O guia de referência aponta as seguintes condições:

- Vários subsistemas precisam processar os mesmos eventos (fan-out).
- É preciso reagir com o mínimo de atraso, em quase tempo real.
- Há processamento de eventos complexo (padrões, agregação em janelas de tempo; ver [engenharia-de-dados-e-analitica](../../engenharia-de-dados-e-analitica/)).
- Alto volume e alta velocidade de dados, como telemetria.
- É preciso desacoplar produtores e consumidores para escalar e falhar de forma independente, ou para que equipes evoluam sem coordenação de chamadas.

Em termos práticos, vale quando: novos interessados surgem com frequência e o produtor não deve mudar a cada um; picos precisam ser absorvidos por um canal; equipes autônomas integram por fatos de negócio; há valor em reconstruir ou auditar o que aconteceu; ou uma etapa lenta e opcional não pode atrasar a operação principal.

**Quando é complexidade desnecessária.**

- O fluxo é simples, de requisição e resposta, e a chamada síncrona atende latência e vazão: o custo operacional do intermediário, do erro assíncrono e da consistência eventual não se justifica.
- A transação de negócio exige consistência forte entre serviços: a janela de divergência trabalha contra o requisito.
- A equipe não tem experiência em operar sistemas assíncronos distribuídos: depuração, monitoramento e recuperação de erro são substancialmente diferentes e a curva de aprendizado afeta o prazo.
- Há poucos eventos por dia, um só consumidor por evento, e o produtor espera resposta: o estilo agrega infraestrutura sem agregar desacoplamento.

**Combinações.** O estilo costuma ser combinado a microsserviços, ao estilo pipeline e a eventos como fonte de verdade; é um estilo híbrido por natureza. Critérios de seleção e combinação: [21](../21-selecao-combinacao-e-evolucao-de-estilos.md).

**Degrau incremental.** Um bom caminho de adoção é começar com eventos de domínio dentro de um monólito modular ([07](../07-monolito-modular.md)), tornando explícitos os efeitos colaterais entre módulos, e só depois promover a eventos de integração os fatos que realmente cruzam fronteiras ([01](./01-eventos-comandos-consultas-e-mensagens.md)). Assim, a equipe aprende nomes, contratos e correlação antes de arcar com a infraestrutura distribuída.

## Regras

1. **DEVE** justificar por escrito, por fluxo, o ganho esperado do estilo (fan-out, absorção de pico, autonomia de equipe, auditoria) antes de adotá-lo, e registrar a decisão ([decisoes-e-documentacao](../../decisoes-e-documentacao/)). Porque: o estilo cobra consistência eventual, erro assíncrono e perda de visibilidade; sem ganho claro, é custo puro.
2. **DEVE** preferir chamada direta quando há um só interessado, o produtor precisa do resultado e a latência é aceitável. Porque: elimina intermediário, prazo limite e correlação sem perder nada.
3. **DEVE** usar comando, não evento, quando o emissor exige que um destinatário específico execute algo. Porque: o evento disfarçado esconde a dependência e a responsabilidade pela falha.
4. **DEVE** exigir que todo evento tenha dono e ao menos um consumidor real, ou um motivo explícito (auditoria, extensão futura prevista). Porque: eventos sem consumidor viram ruído, custo de canal e armazenamento, e documentação enganosa.
5. **DEVE** medir a saúde do estilo: número de saltos por processo, processos sem desfecho, atraso dos consumidores e taxa de erro. Porque: os sintomas de abuso (cadeias invisíveis, retentativas) só aparecem com métrica.
6. **DEVERIA** limitar a granularidade externa: publicar resultados de negócio, tratar passos internos como registro de log. Porque: cada ação que dispara muitos eventos externos transfere ruído a todos os consumidores.
7. **DEVERIA** consolidar eventos finos em eventos de resultado quando consumidores precisam inspecionar o conteúdo para decidir se reagem. Porque: eventos demais ou finos demais saturam o sistema e tornam o fluxo ilegível.
8. **DEVERIA** adotar o estilo de forma incremental, começando por um fluxo de valor claro, com equipe treinada em observabilidade e tratamento de erro assíncrono. Porque: adoção ampla sem prática produz sistemas que ninguém consegue depurar.
9. **EVITAR** eventos genéricos de alteração de registro (`RegistroAtualizado`, `ClienteAlterado` com todos os campos, ou um evento por propriedade). Porque: dizem que algo mudou, não por quê; cada consumidor deduz a causa a partir dos dados e pode concluir errado; a regra de negócio vaza para os consumidores.
10. **EVITAR** cadeias de reações em que cada consumidor publica o gatilho do próximo e ninguém tem a visão do todo. Porque: o fluxo só é descoberto em produção, e a falha de uma etapa derruba as seguintes em silêncio.
11. **EVITAR** consumidor que consulta o produtor a cada evento. Porque: é chamada síncrona disfarçada, acopla a disponibilidade e duplica carga.
12. **EVITAR** adotar o estilo por tendência ("somos orientados a eventos") ou usar o mesmo mecanismo para tudo. Porque: o estilo é ferramenta para fan-out e desacoplamento temporal, não padrão universal de comunicação.
13. **EVITAR** publicar eventos internos para outros times sem passá-los por contrato externo. Porque: congela a implementação interna e produz monólito distribuído.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há um interessado, o produtor precisa do resultado | Chamada direta | Se há vários interessados que variam, eventos |
| Vários subsistemas reagem ao mesmo fato e o conjunto cresce | Eventos de integração com contrato | Se o conjunto é fixo e pequeno, chamadas diretas podem bastar |
| O produtor exige ação de um destinatário específico | Comando para esse destinatário | Se não exige, evento |
| A operação exige consistência forte entre serviços | Transação local ou rever fronteira; não use eventos como mecanismo de consistência forte | Se aceita atraso, eventos com consistência eventual |
| A equipe ainda não opera sistemas assíncronos | Começar por eventos de domínio no monólito modular e um fluxo piloto | Se já domina observabilidade e erro assíncrono, ampliar |
| Um fluxo tem sequência, compensação e estado | Mediador ou orquestrador por processo ([03](./03-topologias-fluxo-erros-e-requisicao-resposta.md)) | Se é reação independente, encadeado |
| Os eventos de um fluxo são muitos e finos | Consolidar em eventos de resultado de negócio | Mantenha se cada um tem consumidor próprio |
| Poucos eventos, um consumidor, produtor espera resposta | Voltar à chamada direta | Mantenha o canal só se há valor próprio (isolamento, absorção de pico) |

## Checklist

**Ao planejar**

- [ ] O ganho do estilo está nomeado por fluxo e comparado com a alternativa de chamada direta.
- [ ] A equipe tem plano de observabilidade, tratamento de erro e teste de fluxo antes do primeiro evento em produção.
- [ ] Fluxo piloto escolhido, com critério de sucesso e critério de recuo.
- [ ] Cada evento planejado tem dono e consumidor real.
- [ ] Decisão registrada com alternativas descartadas.

**Ao revisar**

- [ ] Nenhum evento é comando disfarçado, nem tem nome genérico de alteração.
- [ ] Nenhum consumidor consulta o produtor a cada evento.
- [ ] Nenhum processo depende de uma cadeia que ninguém consiga descrever sem rodar o sistema.
- [ ] Nenhum evento interno é consumido por outro time.
- [ ] Os eventos sem consumidor foram removidos ou justificados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Evento como comando disfarçado**: o produtor falha ou o processo trava se um consumidor específico não reagir | Trocar por comando ao destinatário, com resultado e tratamento de rejeição |
| **Eventos genéricos de alteração** (`Atualizado`, `Alterado`, um evento por propriedade) | Eventos de fato de negócio com o motivo; evento resumo para propagar estado |
| **Cadeia invisível de reações**: cada consumidor publica o gatilho do seguinte, o fluxo só se vê em produção, falha em um elo some | Dono do processo, mapa do fluxo, correlação, orquestrar o trecho sequencial |
| **Consumidor que consulta o produtor a cada evento** | Evento com os dados necessários, cópia local ou rever a fronteira |
| **Evento deus**: dezenas de campos, dado pessoal espalhado, consumidores quebram a cada mudança | Evento específico, só o necessário, canais por público |
| **Sopa de eventos**: centenas de tipos, muitos sem consumidor, novatos levam semanas para entender | Teste "o especialista de domínio se importaria?", catálogo com dono, remover o que não tem consumidor |
| **Serviços tagarelas**: uma ação dispara muitos eventos internos publicados | Passos internos viram log; publicar resultados; agrupar |
| **Síncrono disfarçado de assíncrono**: publica, bloqueia, espera resposta com correlação e prazo | Chamada direta com retentativa e disjuntor, ou canal só se traz valor próprio |
| **Monólito distribuído por cadeia de eventos**: implantação em ordem fixa, falha em cascata | Fan-out a partir do evento original, orquestração do que é sequencial |
| **Adoção por modismo**: infraestrutura de eventos para poucos eventos por dia e um só consumidor | Chamada direta ou fila simples com comando |
| **Evento interno exposto**: outro time depende de granularidade e de nomes internos | Evento externo próprio, enriquecido e versionado ([01](./01-eventos-comandos-consultas-e-mensagens.md)) |
| **Event sourcing ou CQRS adotados por arrasto** | Decidir cada um só com motivo próprio ([15](../15-cqrs.md), [16](../16-event-sourcing/INDICE.md)) |

**Sinais de que uma chamada direta bastaria**

- Cada evento tem um único consumidor e o produtor depende do resultado dele.
- O produtor usa correlação e prazo para esperar uma reação.
- Os consumidores só leem o identificador e chamam o produtor.
- Nenhum consumidor novo apareceu em meses e nenhum é previsto.
- O sistema do produtor e do consumidor estão no mesmo processo e implantação, e a única razão para o evento é "desacoplar".
- A equipe gasta mais tempo depurando o fluxo do que a chamada direta custaria.

## Exemplo agnóstico

```text
# Cenário: confirmar pedido e emitir fatura

# Antipadrão: evento disfarçado de comando + consulta de volta
publica PedidoAtualizado { pedidoId }                  # nome genérico
  Faturamento (único consumidor) recebe, consulta Pedidos por pedidoId, emite fatura
  Pedidos considera "concluído" só quando a fatura existe, mas nunca verifica

# Correção A: não há motivo de evento (um interessado, resultado necessário)
Pedidos.confirmar():
  em transação: se estado == Aberto, persiste AguardandoFatura      # confirmado antes de chamar
  resposta = Faturamento.emitir(pedido, idDeduplicacao = pedidoId)  # prazo e retentativa; repetir devolve a mesma resposta
  em transação, só se estado ainda == AguardandoFatura:
    emitida: persiste Confirmado
    recusada: persiste Recusado(motivo)
  sem resposta: fica AguardandoFatura                               # resultado desconhecido, não é recusa
Varredura: retoma todo pedido em AguardandoFatura há mais que o prazo, com o mesmo idDeduplicacao

# Correção B: motivo real de evento (vários interessados, extensível)
publica PedidoConfirmado.v1 { pedidoId, clienteId, valorTotal, ocorridoEm, correlacaoId }
  # gravado na mesma transação que confirma o pedido; um despachante envia depois
  Faturamento: emite uma fatura por pedidoId, mesmo com evento repetido, e publica FaturaEmitida | FaturaRecusada
  Expedicao: programa envio
  Auditoria: registra
  Processo "pedido" tem dono e temporizador: se não houver FaturaEmitida em 10 min,
    publica ProcessoExpirado e alerta
```

## Referências

**Livros**

- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, capítulo sobre o estilo orientado a eventos (não aberto: citado por conhecimento consolidado) — embasa: o estilo como adequado a fluxos assíncronos com fan-out e custo em consistência e teste; confirmado pelo guia de arquitetura aberto listado abaixo.
- Gregor Hohpe, Bobby Woolf, *Enterprise Integration Patterns*, padrões Command Message e Event Message — https://www.enterpriseintegrationpatterns.com/patterns/messaging/CommandMessage.html e https://www.enterpriseintegrationpatterns.com/patterns/messaging/EventMessage.html (site de padrões do próprio livro) — embasa: comando para invocar procedimento em outra aplicação versus evento como notificação.
- Cesar de la Torre e outros, *.NET Microservices: Architecture for Containerized .NET Applications* (livro eletrônico gratuito da editora), capítulo sobre eventos de domínio — https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/domain-events-design-implementation — embasa: eventos de domínio dentro do contexto como degrau, abertos a novos tratadores sem alterar o código.

**Artigos/papers**

- Patrick Eugster, Pascal Felber, Rachid Guerraoui, Anne-Marie Kermarrec, *The Many Faces of Publish/Subscribe*, ACM Computing Surveys, 2003 — https://www.cs.princeton.edu/courses/archive/spr17/cos598D/PublishSubscribe03.pdf — embasa: desacoplamento em espaço, tempo e sincronização como o ganho que justifica o estilo.

**Blogs**

- Martin Fowler, *What do you mean by "Event-Driven"?* — https://martinfowler.com/articles/201701-event-driven.html — embasa: evento como comando passivo-agressivo, fluxo invisível, notificação com consulta de volta.
- Derek Comartin, *Beware of Anti-Patterns in Event Driven Architecture* — https://codeopinion.com/beware-anti-patterns-in-event-driven-architecture/ — embasa: comandos versus eventos, eventos CRUD por entidade e por propriedade, vazamento de internos.
- CloudStreet, capítulo de antipadrões do livro aberto *Event-Driven Architecture* — https://cloudstreet-dev.github.io/Event-Driven-Architecture/ch09-anti-patterns.html — embasa: evento deus, sopa de eventos, serviços tagarelas, monólito distribuído, adoção por modismo, síncrono disfarçado de assíncrono.
- Oskar Dudycz, *Internal and external events, or how to design event-driven API* — https://event-driven.io/en/internal_external_events/ — embasa: perigo de expor eventos internos, evento que sempre exige uma ação de um consumidor provavelmente é comando.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Event-driven architecture style* — https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/event-driven — embasa: condições em que o estilo é indicado e em que não é, desafios do estilo, número adequado de eventos, combinação com outros estilos.
