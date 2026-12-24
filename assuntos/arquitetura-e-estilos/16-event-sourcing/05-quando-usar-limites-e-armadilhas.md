---
assunto: arquitetura-e-estilos
topico: 16-event-sourcing/05-quando-usar-limites-e-armadilhas
resumo: Em que domínios event sourcing compensa, como diferenciá-lo de orientação a eventos, de registro de auditoria e de CDC, por que eventos internos não são contrato externo e quais custos e armadilhas aparecem em produção.
quando_ler: ao decidir se um componente deve usar event sourcing, ao publicar eventos de um serviço que o adota, ou ao revisar uma adoção que está cara, lenta ou acoplada
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos, arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/16-event-sourcing/01-eventos-fluxos-e-reidratacao, arquitetura-e-estilos/16-event-sourcing/04-evolucao-correcao-e-dados-pessoais, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, banco-de-dados/23-cdc-captura-de-mudancas, mensageria-e-processamento-assincrono, apis-e-contratos, sistemas-distribuidos-e-consistencia, decisoes-e-documentacao, ciclo-de-vida-dos-dados]
---
# Quando usar event sourcing, limites e armadilhas

## Conceitos

### Quatro coisas que se confundem

| Conceito | O que é | Fonte de verdade do estado | O log pode reconstruir o estado? |
|---|---|---|---|
| **Event sourcing** | Persistência do estado como sequência de eventos de domínio | O log de eventos | Sim, é o propósito |
| **Orientação a eventos** | Estilo em que componentes se comunicam por eventos (notificação, transferência de estado por evento) | Cada componente tem o seu estado | Não necessariamente; o evento pode ser efêmero |
| **Registro de auditoria** | Registro paralelo de quem fez o quê, ao lado do estado atual | O estado atual | Não; pode divergir do estado |
| **Captura de mudanças de dados (CDC)** | Leitura das mudanças de linhas de um banco como fatos técnicos | O estado atual no banco | Em geral não; descreve mudança de dado, sem intenção de negócio |

- A diferença entre event sourcing e registro de auditoria (ou log de transações) é a **intenção** capturada e o fato de o log ser a fonte: o sistema usa os eventos para decidir e reconstruir, então eles não podem estar errados ou faltar sem quebrar o sistema. Um registro de auditoria é escrito depois, ao lado, e pode estar incompleto sem que nada falhe.
- Event sourcing e orientação a eventos são decisões independentes. Um serviço pode usar event sourcing internamente e publicar eventos; pode usar orientação a eventos com estado convencional; pode ser só um deles. O estilo e suas garantias estão em [14-arquitetura-orientada-a-eventos](../14-arquitetura-orientada-a-eventos/INDICE.md). CDC é mecanismo de banco, tratado em [banco-de-dados/23-cdc-captura-de-mudancas](../../banco-de-dados/23-cdc-captura-de-mudancas.md).
- Event sourcing e CQRS costumam aparecer juntos e se complementam (o log alimenta as projeções), mas nenhum implica o outro. CQRS "não é sobre eventos" e funciona com estado convencional; event sourcing funciona sem modelo de leitura separado, só com reidratação e consultas por identificador. Ver [15-cqrs](../15-cqrs.md).
- **Armazém de eventos não é broker de mensagens.** O armazém lê um fluxo por entidade, anexa com versão esperada e entrega ordem confiável por fluxo; o broker move mensagens e guarda por durabilidade operacional, não para ser consultado como estado. Um broker típico não oferece anexar condicional por fluxo nem leitura por entidade. Use o armazém como fonte e o broker como distribuição.
- Fluxo de eventos para integração em larga escala (log distribuído) é a visão que une processamento de fluxos e event sourcing; processamento de fluxos como tema está em [engenharia-de-dados-e-analitica](../../engenharia-de-dados-e-analitica/). Transporte e entrega: [mensageria-e-processamento-assincrono](../../mensageria-e-processamento-assincrono/).

### Eventos internos não são o contrato externo

**Dois públicos, duas granularidades.**

- *Eventos internos*: do fluxo do agregado. Granulares, com a forma que o modelo de domínio precisa, mudam com o código. Quem os consome precisa conhecer o funcionamento interno (por exemplo, que o total do carrinho depende de itens adicionados e removidos).
- *Eventos externos*: publicados para outros módulos e sistemas. Enriquecidos, estáveis, em termos do que o consumidor precisa para agir, sem expor como o módulo funciona (ex.: `StatusDoPedidoAlterado` em lugar de cinco eventos internos que mudam o status). São uma API.

**Por que não expor os internos.**

- *Acoplamento*: o consumidor vaza a lógica do produtor; qualquer mudança em evento interno vira negociação com todos os consumidores.
- *Falha silenciosa*: um consumidor que reconstrói o total do carrinho ignorando o evento de remoção cobra a mais; a falha é do desenho exposto.
- *Monolito distribuído*: serviços que conhecem os eventos internos uns dos outros mudam juntos ([10-granularidade-de-servicos-e-monolito-distribuido](../10-granularidade-de-servicos-e-monolito-distribuido.md)).
- *Evolução*: o esquema interno precisa poder mudar (ver [04](./04-evolucao-correcao-e-dados-pessoais.md)); o externo, não.

**Como mapear.** Um tratador consome o evento interno, carrega o estado necessário (no ponto do fluxo do evento interno, para não ler um estado já afetado por mudança posterior, como um cancelamento), monta o evento externo e o publica em canal distinto. A saída pode ser por assinatura do log, por tabela de envio transacional ou por fluxo externo dedicado. A garantia entre armazenamento e publicação está em [sistemas-distribuidos-e-consistencia](../../sistemas-distribuidos-e-consistencia/); o contrato (esquema, compatibilidade) em [apis-e-contratos](../../apis-e-contratos/). Um evento pode ser interno e externo ao mesmo tempo quando seu conteúdo já serve ao consumidor externo; a separação é decisão consciente, não regra mecânica. Cálculos de negócio (totais, descontos) ficam na origem, e o evento externo os carrega prontos.

### Quando compensa

Sinais de domínio em que o padrão tende a compensar:

- O **histórico e a intenção têm valor de negócio**: contabilidade e razão financeira (o registro de lançamentos é naturalmente um log de eventos), reservas, logística e rastreamento, conformidade e domínios regulados, processos com várias etapas e reversões.
- A **auditoria completa** é requisito, com a necessidade de dizer quem fez o quê e por quê.
- Há **alta contenção colaborativa** na escrita e a necessidade de reduzir conflitos de atualização no mesmo registro.
- É preciso **reprodução e consulta temporal**: reproduzir produção em teste, reconstruir o estado em uma data, reprocessar após correção de defeito.
- Há **múltiplos modelos de leitura** que mudam com frequência, derivados do mesmo histórico.
- O domínio **usa eventos naturalmente**, e a persistência por eventos exige pouco esforço adicional.
- Regras de negócio mudam muito e é valioso reinterpretar o passado.

Sinais de que **não** compensa:

- CRUD simples sem requisito de histórico, auditoria ou reprodução; dados de referência e cadastros estáticos; configuração.
- Domínio ainda em descoberta, com conceitos instáveis: reeventar o modelo depois de gravar eventos custa caro.
- Protótipo, MVP ou sistema de vida curta: o investimento em modelagem de eventos, evolução e projeções não retorna.
- Requisito de leituras com consistência forte e atualização imediata em todas as visões.
- Dados "estruturais" que só repassam informação pouco interessante (receber e reenviar sem lógica): modelar como evento é desperdício.
- Equipe sem experiência em eventos e consistência eventual, sem tempo de aprender.
- Necessidade de consultas ad hoc e relatórios sobre o histórico sem projeção planejada.

**Aplicação seletiva.** Event sourcing se decide por componente (por contexto delimitado ou agregado), não pelo sistema. Use-o onde o benefício for explícito (livro-razão de pagamentos, pipeline de pedidos) e estado convencional nas partes em que a complexidade não se justifica (perfil de usuário, configuração). Migrar para ou desde event sourcing é caro e, uma vez adotado, restringe decisões futuras da parte que o usa. Registre a decisão e o motivo em ADR ([decisoes-e-documentacao](../../decisoes-e-documentacao/)).

### Custos e armadilhas em produção

- **Curva de aprendizado.** Pensar em eventos e transições de estado em vez de estado e transações é uma mudança grande. Em pesquisa com 25 engenheiros, mais da metade apontou essa curva, e a consistência eventual aparece dentro dela como um dos obstáculos citados. Bugs típicos: decidir a partir de consulta atrasada.
- **Eventos mal modelados.** Eventos técnicos, genéricos ou centrados em campos mudam mais ao longo do tempo e produzem o custo maior: versionamento perpétuo. A causa costuma ser pouco entendimento do domínio.
- **Evolução de esquema.** Maior dor relatada; ver [04](./04-evolucao-correcao-e-dados-pessoais.md).
- **Projeções.** Reconstrução lenta, consistência eventual, mais superfície de teste (projeções, idempotência, caminhos de evolução). Ver [03](./03-projecoes-e-modelos-de-leitura.md).
- **Ferramentas imaturas.** Padronização e manutenção de frameworks e armazéns costumam ser fracas; o custo de construir o que falta é real. Em um projeto documentado que construiu a própria infraestrutura de mensagens e o próprio armazém, muitas tarefas levaram pelo menos o dobro do tempo planejado.
- **Efeitos externos em reprodução.** Reenvio de mensagens e consultas a valores externos exigem desenho específico ([03](./03-projecoes-e-modelos-de-leitura.md)).
- **Privacidade.** Dados pessoais em registro imutável exigem mecanismo desde o início ([04](./04-evolucao-correcao-e-dados-pessoais.md)).
- **Consultas.** Não há consulta por conteúdo no armazém; tudo que não for "por identificador" vira projeção.
- **Retrofit difícil.** Adicionar event sourcing a um sistema existente é muito mais difícil do que começar com ele; a decisão deve vir cedo.
- **Eventos internos como contrato** e **sistema inteiro em event sourcing**: ver acima e abaixo.

## Regras

1. **DEVE** decidir event sourcing por componente (contexto ou agregado), com justificativa de benefício registrada (histórico e intenção, auditoria, reprodução, consulta temporal, contenção). Porque: o custo permanente só se paga onde esses benefícios existem.
2. **DEVE** modelar os eventos com especialistas do domínio e em torno de fatos do negócio, antes de gravar o primeiro. Porque: eventos mal modelados geram o custo mais alto e persistente.
3. **DEVE** manter os eventos do armazém privados ao componente e publicar eventos externos separados e estáveis por mapeamento deliberado. Porque: evita acoplamento, falhas silenciosas e monolito distribuído, e deixa o esquema interno livre para evoluir.
4. **DEVE** planejar, antes de produção, versionamento de eventos, reconstrução de projeções e exclusão de dados pessoais. Porque: são os três custos que mais surpreendem depois do lançamento e são caros de retrofitar.
5. **DEVE** usar armazém com leitura por fluxo e anexar condicional por versão; broker de mensagens apenas distribui. Porque: o broker não oferece essas garantias.
6. **DEVE** garantir que a equipe conhece consistência eventual e o ciclo decidir-aplicar antes de adotar; começar por componente de menor risco. Porque: bugs típicos (decidir sobre leitura atrasada) vêm do desconhecimento.
7. **DEVERIA** aplicar event sourcing apenas onde o domínio já está razoavelmente estável, ou aceitar de antemão o custo de evolução. Porque: conceitos instáveis fazem os eventos gravados envelhecerem mal.
8. **DEVERIA** diferenciar claramente, no vocabulário e nos canais, evento interno, evento externo e comando. Porque: um evento com um único consumidor esperando uma resposta específica é um comando disfarçado.
9. **DEVERIA** aproveitar o log também como trilha de auditoria, registrando autor e causa nos metadados. Porque: o ganho de auditoria é o benefício mais barato do padrão.
10. **DEVERIA** carregar o estado no ponto do fluxo do evento interno ao montar o externo. Porque: lê-lo no estado atual pode já refletir mudança posterior.
11. **EVITAR** event sourcing no sistema inteiro; reservá-lo às partes que o justificam. Porque: aplicado a cadastros e configuração, só acrescenta custo.
12. **EVITAR** usar event sourcing apenas "para ter auditoria" quando um registro de auditoria bastaria. Porque: o custo de modelagem, evolução e projeções é muito maior que o de um log paralelo.
13. **EVITAR** confundir event sourcing com orientação a eventos, CQRS ou CDC; escolher cada um por seus méritos. Porque: acoplar decisões independentes aumenta o custo sem benefício.
14. **EVITAR** publicar diretamente o fluxo interno de eventos a outros times ou serviços. Porque: transforma a estrutura interna em API pública não versionada.
15. **EVITAR** eventos criados "por precaução" sem uso no negócio. Porque: ampliam armazenamento, superfície de versionamento e risco de privacidade.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Histórico, intenção e auditoria têm valor de negócio e o domínio é razoavelmente claro | Event sourcing no componente | Estado convencional com registro de auditoria |
| Só auditoria é necessária | Registro de auditoria ou CDC | Event sourcing se também precisar de reprodução e consulta temporal |
| Já há eventos de comunicação entre serviços, mas o estado é convencional | Orientação a eventos, sem event sourcing | Adotar event sourcing só no componente que precisa do log como fonte |
| Muitas consultas diferentes sobre o mesmo dado | Event sourcing com projeções (ou CQRS com estado convencional) | Estado convencional com índices e visões |
| Parte do sistema é cadastro ou configuração | Estado convencional | Event sourcing apenas onde houver ganho |
| Domínio instável ou protótipo | Estado convencional | Adotar com custo de evolução assumido |
| Outros sistemas precisam saber o que aconteceu | Evento externo mapeado, canal separado | Evento interno exposto apenas dentro do mesmo limite de equipe e módulo |
| Evento interno também serve ao consumidor externo | Pode ser os dois, por decisão consciente | Separar quando as necessidades divergirem |
| Equipe sem experiência | Piloto em componente de baixo risco | Estado convencional |
| Precisa de leitura fortemente consistente e imediata | Estado convencional, ou leitura por reidratação do fluxo | Projeção em linha para um único fluxo |

> Nota (posição minoritária): parte dos praticantes defende event sourcing como padrão amplo para sistemas de negócio, argumentando que "todo sistema é um livro-razão" e que o custo cai com a experiência e a ferramenta. A posição dominante nos guias e na pesquisa, adotada aqui, é seletiva: decidir por componente, com benefício explícito, porque a maioria dos sistemas e das partes de um sistema funciona bem com gerenciamento tradicional de dados.

> Nota (posição minoritária): a descrição do armazém de eventos como "o broker" (o armazém entrega os eventos aos assinantes, resolvendo a publicação atômica) aparece em catálogos de padrões para microsserviços. É verdadeiro para assinaturas de um armazém que as oferece; a posição adotada aqui é que um broker de mensagens genérico não substitui o armazém, mas pode distribuir o que o armazém publica.

## Checklist

**Ao planejar**

- [ ] Benefício de event sourcing para este componente escrito e verificável (histórico, intenção, auditoria, reprodução, consulta temporal, contenção).
- [ ] Alternativas consideradas (estado com auditoria, CDC, orientação a eventos) e motivo da escolha.
- [ ] Domínio explorado com especialistas; eventos propostos revisados por eles.
- [ ] Equipe preparada para consistência eventual; piloto escolhido.
- [ ] Planos de versionamento, reconstrução de projeções e exclusão de dados pessoais definidos antes de produção.
- [ ] Separação decidida entre eventos internos e externos, com responsável pelo contrato externo.
- [ ] Decisão registrada em ADR.

**Ao revisar**

- [ ] Event sourcing não foi estendido ao sistema inteiro sem justificativa por componente.
- [ ] Nenhum consumidor externo lê diretamente o fluxo interno.
- [ ] Os eventos externos são enriquecidos, estáveis e não expõem a estrutura interna.
- [ ] O broker é usado só para distribuição, não como fonte de estado.
- [ ] Eventos têm uso no negócio; não há eventos "por precaução" ou genéricos de CRUD.
- [ ] Há testes de leitura de eventos antigos, de projeções e de idempotência.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todo o sistema, inclusive cadastros e configuração, em event sourcing | Restringir aos componentes com benefício; estado convencional no resto |
| Outros serviços assinam os eventos internos do fluxo do agregado | Evento externo mapeado, em canal separado; fechar o acesso ao fluxo interno |
| Consumidor reconstrói total ignorando um tipo de evento | Entregar o evento externo com o total calculado na origem |
| Eventos genéricos `Criado/Atualizado/Excluído` com mapa de campos | Remodelar por fatos de negócio com os especialistas |
| Adoção "para ter auditoria" em sistema CRUD estável | Registro de auditoria dedicado |
| Broker de mensagens como armazém de eventos | Armazém com leitura por fluxo e anexar condicional; broker só distribui |
| Equipe lê modelo de leitura para decidir e viola regras | Treinar em consistência eventual; decidir sobre o estado reidratado |
| Protótipo com eventos pouco entendidos e mudanças semanais de esquema | Estado convencional até o domínio estabilizar |
| Reconstrução de projeção planejada só após o primeiro incidente | Plano de reconstrução e teste antes de produção |
| Event sourcing e CQRS tratados como inseparáveis | Escolher cada um por seus méritos |

## Exemplo agnóstico

Mapeamento de eventos internos para um evento externo estável.

```
// Fluxo interno do agregado "Pedido" (privado ao serviço de pedidos)
PedidoCriado, ItemAdicionado, ItemRemovido, DescontoAplicado, PedidoConfirmado, PedidoCancelado

// Contrato externo (publicado a outros serviços; estável, enriquecido)
PedidoStatusAlterado{
  pedido_id, cliente_id,
  status_anterior, status_novo,
  total_final,              // calculado na origem, com descontos e impostos
  itens: [{sku, quantidade}],
  ocorrido_em
}

tratador_externo(evento_interno):
  se evento_interno não é um de {PedidoConfirmado, PedidoCancelado, PedidoEntregue}: retornar
  estado = reidratar(pedido_id, ate_versao = evento_interno.versao)   // estado no ponto do evento
  externo = PedidoStatusAlterado{
    pedido_id, cliente_id: estado.cliente_id,
    status_anterior: estado_anterior(estado), status_novo: estado.status,
    total_final: estado.total, itens: estado.itens, ocorrido_em: evento_interno.ocorrido_em
  }
  publicar(canal = "pedidos-externo", externo)   // por assinatura do log ou envio transacional
```

## Referências

**Livros**

- Betts et al. (Microsoft patterns & practices), *Exploring CQRS and Event Sourcing*, Journey 8 "Epilogue: Lessons Learned" — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591568(v=pandp.10) — embasa: diferença entre event sourcing e registro de transações (intenção), esforço de infraestrutura do armazém, curva e consistência eventual, critérios para CQRS em domínios colaborativos e de alta contenção, eventos que carregam dados úteis ao assinante.
- Betts et al., *Exploring CQRS and Event Sourcing*, Reference 3 "Introducing Event Sourcing" — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591559(v=pandp.10) — embasa: benefícios (auditoria, histórico, diagnóstico, testes), preocupações (desempenho, versionamento, consulta), o aviso de que ES e CQRS não se implicam, dados estruturais que não valem como eventos.

**Artigos/papers**

- Michiel Overeem, Marten Spoor, Slinger Jansen, Sjaak Brinkkemper, *An Empirical Characterization of Event Sourced Systems and Their Schema Evolution — Lessons from Industry* — https://ar5iv.labs.arxiv.org/html/2104.01146 — embasa: cinco desafios relatados por 25 engenheiros (evolução de esquema, curva de aprendizado, ferramentas, reconstrução de projeções, privacidade), eventos técnicos mudam mais, separação entre eventos internos e externos, evitar adoção com domínio instável.

**Blogs**

- Oskar Dudycz, *Internal vs external events* — https://event-driven.io/en/internal_external_events/ — embasa: eventos internos granulares versus externos enriquecidos, acoplamento e falha silenciosa por vazamento de abstração, mapeamento com estado no ponto do fluxo, evento com um consumidor que espera resposta como comando disfarçado.
- Oskar Dudycz, *Event streaming is not event sourcing* — https://event-driven.io/en/event_streaming_is_not_event_sourcing/ — embasa: armazém de eventos versus broker, ausência de anexar condicional e leitura por entidade em broker, integração entre os dois.
- Martin Fowler, *What do you mean by "Event-Driven"?* — https://martinfowler.com/articles/201701-event-driven.html — embasa: os quatro padrões distintos (notificação, transferência de estado, event sourcing, CQRS), CQRS não é sobre eventos, auditoria e replay, replay problemático com sistemas externos, snapshots e mudança de esquema.
- Martin Fowler, *Event Sourcing* — https://martinfowler.com/eaaDev/EventSourcing.html — embasa: quando usar (auditoria, depuração, contabilidade), armadilhas (interface pouco familiar, sistemas externos, evolução de código, consistência eventual, dificuldade de retrofit).

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Event Sourcing pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing — embasa: quando usar e quando não usar, aplicação seletiva a partes do sistema, custo de migração e restrição de decisões futuras, armazém versus broker, eventos de baixo nível versus eventos de integração.
- Chris Richardson, *Pattern: Event sourcing* (microservices.io) — https://microservices.io/patterns/data/event-sourcing.html — embasa: benefícios (publicação confiável, auditoria, consulta temporal) e custos (estilo pouco familiar, consulta difícil, CQRS e consistência eventual); fonte da nota minoritária sobre o armazém como broker.
- Event Modeling, *What is Event Modeling?* — https://eventmodeling.org/posts/what-is-event-modeling/ — embasa: linha do tempo de fatos, comandos, visões e padrões de tradução como método para modelar eventos com o negócio.
