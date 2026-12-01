---
assunto: arquitetura-e-estilos
topico: 14-arquitetura-orientada-a-eventos/02-padroes-de-uso-e-conteudo-do-evento
resumo: Os quatro usos distintos de eventos (notificação, transferência de estado carregada pelo evento, evento resumo e eventos como fonte de verdade) e o critério para publicar eventos enxutos ou completos.
quando_ler: ao decidir o que um evento carrega, ao escolher entre avisar e replicar dados, ou quando consumidores pedem campos extras ou chamam o produtor a cada evento
relacionados: [arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos, arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/16-event-sourcing, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/01-eventos-comandos-consultas-e-mensagens, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/04-acoplamento-residual-e-consistencia-eventual, apis-e-contratos, mensageria-e-processamento-assincrono, ciclo-de-vida-dos-dados]
---
# Padrões de uso e conteúdo do evento

## Conceitos

"Orientado a eventos" nomeia pelo menos quatro padrões diferentes, com custos diferentes. Misturá-los é fonte comum de projetos mal avaliados: uma equipe atribui à comunicação assíncrona a complexidade que vem de outro padrão. Nenhum dos quatro exige, por definição, comunicação assíncrona.

**1. Notificação de evento.** O produtor avisa que algo aconteceu; não espera resposta e não se importa muito com a reação. A lógica que emite fica separada da lógica que reage.

- Ganho: baixo acoplamento e implementação simples. Um novo interessado se inscreve sem alterar o produtor.
- Custo: o fluxo lógico que atravessa várias notificações não aparece em nenhum trecho de código. Costuma ser descoberto só observando o sistema em produção, o que dificulta depurar e mudar o fluxo ([03](./03-topologias-fluxo-erros-e-requisicao-resposta.md)).
- Conteúdo típico: mínimo, com identificador e instante, talvez uma referência ao produtor. Quando o receptor precisa de detalhes, consulta o produtor de volta, o que reintroduz um acoplamento de disponibilidade e de tempo.

**2. Transferência de estado carregada pelo evento.** O evento leva os dados que mudaram, e o consumidor atualiza uma cópia local, sem consultar a origem.

- Ganhos: o consumidor continua funcionando se o produtor estiver fora do ar; não há latência de chamada remota; a origem recebe menos carga.
- Custos: muitos dados em trânsito e muitas cópias; o consumidor fica mais complexo porque mantém estado; surgem vários sistemas de registro aparentes, com risco de divergência; contrato e versionamento ficam mais pesados; dados pessoais se espalham.
- Exigências: ordem ou controle de versão para não sobrescrever dado novo com evento antigo; estratégia para criar a cópia inicial (carga completa e depois eventos); a cópia é de leitura, e o dono do dado continua sendo o produtor ([11 — dados em arquiteturas de serviços](../11-dados-em-arquiteturas-de-servicos.md)).

**3. Evento resumo (fato de negócio com informação completa).** Em vez de expor eventos granulares internos, publica-se um evento que representa um fato de negócio e traz as informações completas de que os consumidores precisam para cumprir a sua parte do processo. Difere da transferência de estado porque expressa o fato e pode disparar os próximos passos do fluxo, em vez de apenas replicar estado. Quando consumidores distintos precisam de etapas distintas, pode haver mais de um evento resumo.

**4. Eventos como fonte de verdade.** O registro de eventos é o armazenamento primário e o estado atual é derivado dele (reprodução, instantâneos). Fica fora do escopo deste tópico: [16 — event sourcing](../16-event-sourcing/INDICE.md). Separar leitura e escrita em modelos distintos, costumeiramente alimentado por eventos, é [15 — CQRS](../15-cqrs.md). O que importa aqui: event sourcing e CQRS são decisões independentes entre si e independentes de usar mensageria entre serviços; usar eventos para integrar serviços **não** exige armazenar estado como eventos.

**Eventos enxutos versus completos.** Dois extremos de conteúdo:

- *Enxuto*: só identificadores (e talvez o instante em que a informação era válida). O consumidor busca o resto junto ao dono do dado.
- *Completo*: carrega todos os atributos de que os consumidores precisam.

| Critério | Enxuto | Completo |
|---|---|---|
| Fonte única de verdade | Preservada: o dono é consultado | Várias cópias; risco de divergência |
| Acoplamento de formato e versionamento | Baixo: contrato pequeno | Alto: todo consumidor depende dos campos |
| Carga na origem | Alta: cada consumidor consulta de volta | Baixa |
| Resiliência do consumidor a queda do produtor | Baixa: depende da consulta | Alta: tem o dado no evento |
| Latência do consumidor | Maior (chamada extra) | Menor |
| Banda e armazenamento | Menor | Maior |
| Consistência do que o consumidor lê | Lê o estado atual, que pode ter mudado depois do evento | Lê o estado do instante do evento (pode estar defasado) |
| Exposição de dados sensíveis | Menor | Maior: o evento é visível a todos os assinantes |
| Complexidade do consumidor | Menor (sem estado local) | Maior (mantém cópia, trata ordem) |

A escolha é de tradeoff, não de preferência estética, e pode variar por consumidor quando o produtor controla os consumidores.

> Nota (posição minoritária): a literatura diverge. Uma corrente (produtores de plataformas de mensageria orientada a serviços autônomos) afirma que eventos grandes são um cheiro de projeto: serviços compartilhariam só identificadores e instante, e dados adicionais deveriam chegar ao serviço dono por comandos prévios (por exemplo, o endereço de entrega é enviado ao serviço de entrega antes de o pedido ser efetivado), de modo que o evento apenas sinaliza. Outra corrente defende que eventos **externos** devem ser enriquecidos, justamente para evitar que cada consumidor reconstrua o estado a partir de eventos granulares e duplique lógica de negócio. A posição adotada aqui: eventos internos enxutos e granulares; eventos externos completos o bastante para o fato de negócio que anunciam, sem expor o modelo interno; transferência de estado completa só quando o objetivo declarado do consumidor é manter cópia local; e, se precisar trocar muitos dados entre dois serviços, reexaminar as fronteiras e a propriedade dos dados.

## Regras

1. **DEVE** escolher conscientemente, por evento, o padrão de uso (notificação, transferência de estado, evento resumo) e registrá-lo na documentação do evento. Porque: cada padrão tem custo distinto e consumidores assumem comportamentos diferentes conforme o que o evento promete.
2. **DEVE** começar por notificação com conteúdo mínimo quando o consumidor só precisa saber que algo aconteceu para cumprir o seu papel. Porque: é o padrão de menor acoplamento e menor custo de contrato.
3. **DEVE** usar transferência de estado somente quando o consumidor precisa de dados do produtor para operar sem chamá-lo (autonomia, latência, volume de leitura) e aceita manter cópia. Porque: a cópia traz consistência eventual, ordem, carga inicial e dados espalhados.
4. **DEVE** incluir, em eventos de transferência de estado, versão ou instante que permita descartar evento mais antigo que o estado já aplicado. Porque: reentrega e reordenação sobrescreveriam dado novo com dado velho.
5. **DEVE** tratar a cópia local como derivada e de leitura, nunca como fonte de escrita sobre o dado do outro serviço. Porque: duas fontes de verdade geram divergência sem árbitro.
6. **DEVE** incluir, em evento enxuto, o instante de validade da informação (ou versão) quando o consumidor consulta o produtor depois. Porque: a consulta devolve o estado atual, que pode já ter mudado, e o consumidor precisa saber se isso importa.
7. **DEVERIA** publicar eventos externos como eventos resumo (fato de negócio completo) em vez de reexpor eventos internos granulares. Porque: consumidores deixam de somar fragmentos e de duplicar regra de negócio do produtor.
8. **DEVERIA** definir o conteúdo do evento externo a partir dos consumidores reais: quantos módulos precisam do dado, se é para cópia local ou para disparar fluxo, volume, presença de dados pessoais e relação de dependência entre as equipes. Porque: dimensiona o contrato pelo uso e evita extremos.
9. **DEVERIA** criar canais ou variantes de evento por público quando consumidores têm necessidades conflitantes. Porque: evita um evento inflado que serve mal a todos.
10. **EVITAR** o consumidor que consulta o produtor a cada evento recebido. Porque: reproduz uma chamada síncrona encoberta, acopla a disponibilidade e dobra a carga no produtor. Se acontece sempre, o evento está enxuto demais para o seu consumidor, ou o fato pertence ao serviço do consumidor.
11. **EVITAR** eventos que carregam o objeto inteiro por precaução ("alguém pode precisar"). Porque: cresce o contrato, vaza modelo interno e dado sensível, e toda mudança de campo vira mudança coordenada.
12. **EVITAR** apresentar event sourcing ou CQRS como parte necessária de integrar por eventos. Porque: são decisões independentes e muito mais caras ([15](../15-cqrs.md), [16](../16-event-sourcing/INDICE.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O consumidor só precisa saber que o fato ocorreu | Notificação com identificador e instante | Se precisa de dados, avalie as próximas linhas |
| O consumidor precisa de poucos dados do dono, só quando age, e tolera a chamada | Evento enxuto, consulta ao dono, com instante de validade | Se não tolera indisponibilidade ou latência, evento com os dados |
| O consumidor precisa operar sem o produtor ou lê o dado com muita frequência | Transferência de estado com versão e carga inicial | Se o volume é baixo e a coerência importa mais, consulta |
| Muitos consumidores externos precisam do mesmo fato de negócio | Evento resumo enriquecido, versionado | Se há necessidades conflitantes, canais por público |
| Consumidores pedem sempre mais campos do evento | Questione o problema de negócio; considere evento resumo ou fronteira errada | Se for caso isolado e legítimo, variante dedicada |
| Os dados cruzam a fronteira só porque os serviços foram cortados errado | Rever fronteiras e propriedade dos dados ([11](../11-dados-em-arquiteturas-de-servicos.md)) | Mantenha o evento e documente a dependência |
| Há exigência de histórico imutável, auditoria forte ou reprodução | Considerar eventos como fonte de verdade ([16](../16-event-sourcing/INDICE.md)) | Não adote por padrão |

## Checklist

**Ao planejar**

- [ ] Cada evento tem o padrão de uso declarado (notificação, transferência de estado, evento resumo).
- [ ] Para cada consumidor está definido por que precisa dos dados e se tolera consultar o produtor.
- [ ] Eventos com dados trazem versão ou instante e há plano de carga inicial da cópia.
- [ ] Dados pessoais e sensíveis no evento foram avaliados contra o princípio de mínimo necessário.
- [ ] O dono de cada dado replicado está explícito.

**Ao revisar**

- [ ] Nenhum consumidor consulta o produtor a cada evento recebido.
- [ ] Nenhum consumidor reconstrói o total ou o estado somando eventos granulares de outro contexto.
- [ ] Nenhum evento externo reexpõe estruturas internas do modelo.
- [ ] O consumidor descarta evento mais antigo que o estado aplicado.
- [ ] Não há uso de event sourcing ou CQRS justificado apenas por "estamos orientados a eventos".

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consumidor recebe evento só com identificador e chama o produtor em todo evento | Evento resumo com os dados necessários, ou rever a fronteira |
| Evento enorme com dezenas de campos "por via das dúvidas" | Reduzir ao fato de negócio; variantes por público |
| Consumidor soma `ItemAdicionado` e `ItemRemovido` para obter o total e erra | Publicar evento resumo com o total |
| Cópia local sobrescrita por evento reentregue ou fora de ordem | Versão no evento e descarte do que é mais antigo |
| Duas equipes escrevendo sobre o mesmo dado replicado | Um dono de escrita; demais leem a cópia |
| Evento de replicação publicado sem carga inicial; consumidor novo nasce vazio | Carga completa (instantâneo) e depois eventos |
| Equipe "migra para eventos" e adota event sourcing e CQRS juntos sem necessidade | Separar as decisões; adotar cada uma só com motivo próprio |

## Exemplo agnóstico

```text
# Notificação (enxuta): consumidor decide o que fazer
PedidoConfirmado { idEvento, pedidoId, ocorridoEm }
  Faturamento recebe, consulta dados do pedido ao dono (Pedidos) e fatura.
  Risco: a consulta devolve o estado atual, não o do instante do evento.

# Transferência de estado: consumidor mantém cópia de leitura
ClienteEnderecoAtualizado {
  idEvento, clienteId, versao: 42, ocorridoEm,
  endereco { rua, cidade, cep }
}
  Entrega aplica: se evento.versao > copia.versao entao copia = evento.endereco
                  senao descarta (reentrega ou fora de ordem)

# Evento resumo: fato de negócio completo para consumidores externos
PedidoConfirmado.v2 {
  idEvento, pedidoId, clienteId, ocorridoEm,
  valorTotal, moeda, formaDeEntrega, prazoPrometido
}
  Sem lista interna de itens, sem estado do agregado.
```

## Referências

**Livros**

- Cesar de la Torre e outros, *.NET Microservices: Architecture for Containerized .NET Applications* (livro eletrônico gratuito da editora), capítulo sobre eventos de domínio — https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/domain-events-design-implementation — embasa: eventos de integração propagam transações já persistidas; consistência eventual entre agregados.
- Gregor Hohpe, Bobby Woolf, *Enterprise Integration Patterns*, padrão Event Message — https://www.enterpriseintegrationpatterns.com/patterns/messaging/EventMessage.html (site de padrões do próprio livro) — embasa: conteúdo de evento é secundário e muitos eventos são vazios; evento versus documento.
- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, capítulo sobre o estilo orientado a eventos (não aberto: citado por conhecimento consolidado) — embasa: eventos como unidade de reação assíncrona; confirmado pelo guia de arquitetura listado abaixo.

**Artigos/papers**

- Patrick Eugster, Pascal Felber, Rachid Guerraoui, Anne-Marie Kermarrec, *The Many Faces of Publish/Subscribe*, ACM Computing Surveys, 2003 — https://www.cs.princeton.edu/courses/archive/spr17/cos598D/PublishSubscribe03.pdf — embasa: interação orientada a eventos como desacoplamento entre produtores e consumidores.

**Blogs**

- Martin Fowler, *What do you mean by "Event-Driven"?* — https://martinfowler.com/articles/201701-event-driven.html — embasa: os quatro padrões (notificação, transferência de estado, event sourcing, CQRS), seus tradeoffs e a confusão entre eles.
- Particular Software, *Putting your events on a diet* — https://particular.net/blog/putting-your-events-on-a-diet — embasa: posição de eventos enxutos, acoplamento de eventos inflados e dados entregues antes por comandos (posição minoritária registrada).
- Oskar Dudycz, *Internal and external events, or how to design event-driven API* — https://event-driven.io/en/internal_external_events/ — embasa: evento resumo, eventos externos enriquecidos, perguntas para dimensionar o contrato.
- Derek Comartin, *Should you publish Domain Events or Integration Events?* — https://codeopinion.com/should-you-publish-domain-events-or-integration-events/ — embasa: propagação de dados (eventos grandes) versus notificação como propósitos do evento.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Event-driven architecture style* — https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/event-driven — embasa: duas formas de estruturar a carga (todos os atributos ou só chaves) e seus tradeoffs de consistência, banda, acoplamento e versionamento.
