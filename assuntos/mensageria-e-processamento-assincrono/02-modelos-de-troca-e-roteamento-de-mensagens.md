---
assunto: mensageria-e-processamento-assincrono
topico: modelos-de-troca-e-roteamento-de-mensagens
resumo: "Topologias de entrega dentro do intermediário (ponto a ponto, publicação/assinatura, consumidores concorrentes, fan-out), estratégias de roteamento e filtragem, entrega por push × pull e critérios para dimensionar a granularidade dos canais."
quando_ler: "ao desenhar como uma mensagem sai do produtor e chega a um ou vários consumidores, ao criar filas, tópicos ou assinaturas novas, ou ao decidir entre rotear no intermediário e filtrar no consumidor"
relacionados: [mensageria-e-processamento-assincrono/01-fundamentos-de-comunicacao-assincrona, mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/11-anatomia-da-mensagem-e-padroes-de-transporte, mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas, mensageria-e-processamento-assincrono/18-antipadroes-e-criterios-de-escolha-em-mensageria]
---
# Modelos de troca e roteamento de mensagens

## Conceitos

**Canal** é o caminho lógico que liga produtores a consumidores dentro do intermediário (broker). O produtor escreve em uma entrada; o intermediário decide, segundo a topologia configurada, em quais saídas a mensagem aparece. Toda decisão deste tópico é uma decisão sobre essa topologia: quantas entradas, quantas saídas, quem recebe cópia e quem compete.

**Ponto a ponto (point-to-point).** Cada mensagem é entregue a exatamente um receptor, mesmo que vários estejam escutando. O canal arbitra a disputa, então os receptores não precisam se coordenar. Serve para comandos e tarefas ("faça isto uma vez").

**Consumidores concorrentes (competing consumers).** Vários consumidores idênticos leem de um mesmo canal ponto a ponto. O intermediário escolhe quem recebe cada mensagem. É o mecanismo de escala horizontal do processamento: mais instâncias, mais vazão, sem coordenação entre elas. Só faz sentido em canal ponto a ponto; em um canal de publicação, consumidor extra só recebe mais cópias.

**Publicação e assinatura (publish/subscribe).** O produtor publica um evento sem saber quem o consome. O canal tem uma entrada e uma saída por assinante; cada saída recebe sua própria cópia, e o assinante consome essa cópia uma vez. Serve para eventos ("isto aconteceu").

**Assinatura (subscription).** É a saída individual de um assinante, com seu próprio armazenamento e seu próprio ritmo. A confusão mais comum do assunto é tratar o tópico como se ele guardasse mensagens: quem guarda é a assinatura. A combinação correta é: **tópico entre editor e assinaturas (cópia); fila ou assinatura com réplicas do mesmo consumidor (competição)**. Dois consumidores na mesma assinatura competem; dois consumidores em assinaturas distintas do mesmo tópico recebem cada um sua cópia.

**Assinatura durável × efêmera.** Na durável, o intermediário retém as mensagens publicadas enquanto o assinante está desconectado e as entrega na volta. Na efêmera (não durável), o assinante só vê o que é publicado enquanto está conectado; o resto se perde. Conectado, os dois comportamentos são iguais; a diferença só aparece na ausência.

**Fan-out.** Distribuição de uma mensagem a vários destinos. Pode ser estático (todo assinante do canal recebe) ou calculado por mensagem (lista de destinatários determinada pelo conteúdo ou por preferências).

**Roteamento.** Escolha do destino de uma mensagem sem alterar seu conteúdo. Há três eixos:

- **Por chave exata:** a mensagem carrega uma chave de roteamento; cada fila declara a chave que aceita (vínculo, ou binding). Várias filas com a mesma chave recebem cópias.
- **Por tópico hierárquico:** a chave é um caminho com segmentos (`pedido.criado.br`) e o vínculo é um padrão com curingas por segmento e por sufixo. Permite assinar famílias de eventos sem enumerá-los.
- **Por conteúdo ou atributos:** o roteador inspeciona campos do corpo ou do cabeçalho e aplica regras. É o mais flexível e o mais acoplado ao formato da mensagem.

**Filtro de assinatura.** Regra aplicada na saída de um assinante: mensagens que não casam são descartadas antes de chegar ao consumidor. É um roteador de uma única saída. Pode viver no intermediário (filtro declarado na assinatura) ou no consumidor (o código lê e ignora).

**Entrega por push (orientada a evento).** O intermediário empurra a mensagem ao consumidor assim que ela está disponível; o consumidor não ocupa recurso enquanto espera. **Entrega por pull (consulta).** O consumidor pede uma mensagem quando quer, controlando o momento. A diferença central é quem controla o ritmo: no pull, o consumidor; no push, o intermediário, que por isso precisa de um limite de mensagens em voo por consumidor (ver [back-pressure e controle de fluxo](./10-back-pressure-e-controle-de-fluxo.md)).

**Canal por tipo de dado (datatype channel).** Cada canal carrega apenas um tipo de mensagem, e o receptor deduz o tipo pelo canal em que a mensagem chegou. É a base da decisão de granularidade, tratada nas Decisões.

**Por que isso existe.** Um canal simples liga um emissor a um consumidor. Quando surgem vários consumidores com necessidades diferentes, o emissor teria de conhecer todos, entregar a cada um e tratar falhas individualmente. O modelo de troca move essa responsabilidade para o intermediário: o emissor publica uma vez; a topologia decide quem recebe, quantas cópias e com que isolamento.

Fora do escopo, com link: diferença entre fila e log persistente em [filas × streams](./03-filas-versus-logs-de-eventos.md); semântica de confirmação e reentrega em [semânticas de entrega](./04-semanticas-de-entrega-e-confirmacao.md); ordem e grupos de consumidores em [particionamento e ordem](./07-particionamento-ordem-e-grupos-de-consumidores.md); formato e versionamento do conteúdo em [apis-e-contratos](../apis-e-contratos/) e [anatomia da mensagem](./11-anatomia-da-mensagem-e-padroes-de-transporte.md); orquestração × coreografia em [arquitetura-e-estilos](../arquitetura-e-estilos/); integração com terceiros em [integracao-e-legado](../integracao-e-legado/).

## Regras

1. **DEVE** usar canal ponto a ponto com consumidores concorrentes para comandos e tarefas (uma execução por mensagem) e publicação/assinatura para eventos (uma cópia por interessado). Porque: misturar as duas semânticas no mesmo canal faz tarefas rodarem várias vezes ou eventos serem perdidos para quem não os recebeu.
2. **DEVE** dar a cada consumidor lógico independente a sua própria assinatura (ou fila) sobre o tópico, e escalar esse consumidor com réplicas na mesma assinatura. Porque: assinatura compartilhada entre serviços diferentes os põe em competição e cada um perde mensagens que o outro levou.
3. **DEVE** isolar consumidores no armazenamento, não só no código: acúmulo, retentativa e falha de um assinante ficam na assinatura dele. Porque: um consumidor lento, parado ou com mensagem venenosa não pode atrasar nem bloquear os demais.
4. **DEVE** tornar durável a assinatura de qualquer consumidor que não pode perder eventos durante indisponibilidade, e DEVE criá-la antes do primeiro evento relevante ser publicado. Porque: assinatura efêmera ou criada tarde nunca recebe o que foi publicado antes; o intermediário só retém para assinaturas que já existem.
5. **DEVE** definir expiração e limite de retenção para assinaturas duráveis. Porque: assinante abandonado, mas durável, acumula mensagens indefinidamente e consome recursos do intermediário.
6. **DEVE** projetar consumidores concorrentes para tolerar reordenação e reentrega (idempotência). Porque: a ordem de recebimento entre réplicas não é garantida nem reflete a ordem de criação. Se a ordem importar, use o mecanismo de afinidade por chave de [particionamento e ordem](./07-particionamento-ordem-e-grupos-de-consumidores.md).
7. **DEVE** limitar o número de mensagens não confirmadas por consumidor em entrega por push (janela de pré-busca ou equivalente). Porque: sem limite, o intermediário despeja a fila inteira em um consumidor, que fica sobrecarregado enquanto os outros ficam ociosos e uma falha devolve tudo de uma vez.
8. **DEVERIA** rotear por chave ou por tópico hierárquico, declarados no vínculo, quando o critério de decisão cabe em um atributo curto que o produtor já conhece. Porque: chave no cabeçalho desacopla o roteador do formato do corpo e evita que ele precise ser alterado a cada campo novo.
9. **DEVERIA** usar roteamento por conteúdo (regras sobre o corpo) apenas quando o critério não pode virar chave, e mantê-lo em um único lugar configurável. Porque: o roteador por conteúdo conhece o formato da mensagem e os canais de destino, e vira ponto de manutenção frequente.
10. **DEVERIA** filtrar no intermediário quando a maioria das mensagens é descartável por assinante, e filtrar no consumidor quando a regra é complexa, muda sempre ou depende de estado que só o consumidor tem. Porque: filtro no intermediário poupa rede, cópias armazenadas e processamento; filtro no consumidor evita lógica de negócio dentro da infraestrutura.
11. **DEVERIA** preferir entrega por push com limite de mensagens em voo para consumidores de vazão contínua, e pull para consumidores que controlam o próprio ritmo (lotes, janelas de manutenção, recursos escassos, processamento sob demanda). Porque: o push reduz latência e consulta ociosa; o pull dá ao consumidor controle de carga sem depender de configuração do intermediário.
12. **DEVERIA** nomear canais pelo tipo de mensagem ou pela finalidade (`pedidos.criados`), nunca pelo consumidor atual no canal do produtor. Porque: o nome no lado do produtor expressa o contrato do evento; consumidores vêm e vão sem exigir mudança no produtor.
13. **DEVERIA** incluir em toda mensagem um identificador de correlação e, quando houver roteamento, a chave de roteamento no cabeçalho. Porque: o intermediário desacopla emissor e receptor e esconde o fluxo; sem correlação, o rastreio fim a fim não existe.
14. **EVITAR** que o produtor conheça a lista de consumidores ou escreva diretamente em filas de consumidores. Porque: reintroduz o acoplamento que o intermediário deveria eliminar; cada consumidor novo exigiria mudança no produtor. Exceção legítima: lista de destinatários calculada por mensagem, em um componente de roteamento dedicado.
15. **EVITAR** um único canal genérico com campo "tipo" que todos os consumidores precisam filtrar. Porque: todo consumidor recebe e lê tudo, acopla todos ao formato conjunto e dificulta autorização, retenção e dimensionamento por tipo.
16. **EVITAR** polling com intervalo curto e fixo sobre canal quase sempre vazio. Porque: gera carga de consulta sem benefício. Prefira recebimento bloqueante com espera longa, ou push.
17. **EVITAR** colocar um roteador central único no caminho de todas as mensagens quando a vazão for alta. Porque: ele processa uma mensagem de cada vez e vira gargalo e ponto único de falha; parta a responsabilidade por domínio ou delegue o roteamento ao próprio intermediário.
18. **DEVE** autenticar e autorizar publicadores e assinantes por canal. Porque: publicador não autorizado injetando mensagens danifica o sistema tanto quanto assinante não autorizado lendo-as.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A mensagem é uma tarefa que deve ser executada uma vez por um de N workers | Fila ponto a ponto com consumidores concorrentes | Se vários sistemas distintos precisam reagir, use publicação/assinatura |
| A mensagem é um fato que vários consumidores independentes devem receber | Tópico com uma assinatura (fila) por consumidor lógico | Se há só um consumidor e nenhum previsto, fila simples basta |
| Preciso escalar o processamento de um consumidor | Mais réplicas na mesma assinatura (competição) | Se a ordem por entidade importa, afinidade por chave ([07](./07-particionamento-ordem-e-grupos-de-consumidores.md)) |
| Um consumidor lento não pode atrasar os outros | Assinaturas separadas com armazenamento próprio | Se ficam na mesma assinatura, são o mesmo consumidor lógico |
| O consumidor não pode perder eventos quando offline | Assinatura durável criada antes do primeiro evento, com expiração | Se perder é aceitável (monitoramento, cache de exibição), assinatura efêmera |
| O critério de destino é um atributo simples e estável | Roteamento por chave exata | Se há famílias hierárquicas de eventos, roteamento por tópico hierárquico |
| O critério depende de vários campos ou de regras de negócio | Roteamento ou filtro por atributos de cabeçalho | Se só o corpo contém o critério, roteador por conteúdo isolado e testado |
| A maioria das mensagens é irrelevante para a assinatura | Filtro no intermediário (chave, tópico ou regra declarada) | Se a regra é complexa ou muda a cada versão, filtro no consumidor |
| Todo assinante recebe tudo | Fan-out simples do canal de publicação | Se os destinos mudam por mensagem, lista de destinatários calculada |
| Consumidor processa em fluxo contínuo e quer baixa latência | Push com limite de mensagens em voo | Se o ritmo vem de recurso externo ou há janelas, pull |
| Consumidor precisa decidir quando e quantas mensagens ler | Pull (recebimento sob demanda, em lote se possível) | Se a latência importa, push com limite pequeno |
| Mensagens têm formatos e ciclos de vida diferentes | Um canal por tipo de mensagem | Se são variações do mesmo tipo e mesmo consumidor, um canal com atributo de subtipo |
| Consumidores exigem políticas diferentes (retenção, prioridade, autorização) | Canais ou assinaturas separados por política | Se as políticas são idênticas, agrupe para reduzir a quantidade a operar |
| Muitas ocorrências por entidade, poucos tipos de evento | Tópico por tipo de evento, chave de entidade na mensagem | Evite um canal por entidade: explode a quantidade de canais |

**Granularidade dos canais: três eixos.**

- **Por tipo de mensagem.** Padrão preferido para eventos. Vantagens: o consumidor assina só o que usa, o canal tem contrato único, a autorização e a retenção são por tipo e a evolução é isolada. Custo: mais canais, e um fluxo que envolve vários tipos exige várias assinaturas.
- **Por consumidor.** Uma fila por consumidor, alimentada por vínculos do tópico. É a forma de implementar o isolamento (regra 2) e nunca deve ser o ponto de escrita do produtor.
- **Por finalidade (domínio ou fluxo).** Um canal agrupa mensagens relacionadas ao mesmo processo de negócio, usando chave de roteamento ou tópico hierárquico para separar subtipos. Reduz a quantidade de canais e mantém o contexto do fluxo, ao custo de acoplar consumidores à família inteira.

Efeito sobre isolamento e evolução: canais amplos agrupam cargas diferentes e propagam problemas (um tipo volumoso atrasa um raro); canais estreitos isolam, mas multiplicam a operação. Regra prática: parta pelo tipo de mensagem, agrupe por finalidade apenas tipos que sempre andam juntos, com o mesmo ciclo de vida e o mesmo conjunto de consumidores, e use tópico hierárquico para dar visão agregada sem perder a granularidade. Alterações compatíveis de formato (campo opcional novo) não pedem canal novo; quebras de compatibilidade pedem canal ou tópico versionado ([apis-e-contratos](../apis-e-contratos/)). Para isolar cargas por prioridade ou locatário, veja [13-prioridade-justica-e-isolamento-de-cargas](./13-prioridade-justica-e-isolamento-de-cargas.md).

> Nota (posição minoritária): parte da literatura de integração descreve pull como "altamente ineficiente" e recomenda sempre push. A posição dominante em desenho de sistemas é mais matizada: pull é a escolha correta quando o consumidor precisa controlar carga, lote ou janela, e o custo de consulta se resolve com espera longa em vez de intervalo curto.

> Nota (posição minoritária): alguns autores defendem um único canal com muitos subtipos e filtros nos consumidores, pela simplicidade operacional. A posição dominante é um canal por tipo, porque o filtro no consumidor já paga o custo de entrega, cópia e leitura de mensagens descartadas e acopla todos ao formato conjunto.

## Checklist

**Ao planejar**

- [ ] Cada mensagem está classificada como comando/tarefa (uma execução) ou evento/fato (uma cópia por interessado).
- [ ] Para cada consumidor lógico existe uma assinatura ou fila própria; réplicas do mesmo consumidor compartilham essa assinatura.
- [ ] Definido, por consumidor, se a assinatura é durável ou efêmera, com expiração e limite de retenção.
- [ ] As assinaturas duráveis são criadas antes do primeiro evento relevante (ordem de implantação definida).
- [ ] Definida a estratégia de roteamento (chave, tópico hierárquico, atributos ou conteúdo) e quem a mantém.
- [ ] Definido onde filtrar (intermediário ou consumidor) e justificado pela proporção de mensagens descartáveis.
- [ ] Definido push ou pull por consumidor, com o limite de mensagens em voo (push) ou o tamanho de lote e espera (pull).
- [ ] Convenção de nomes de canais e chaves registrada; granularidade decidida por tipo, consumidor ou finalidade.
- [ ] Consumidores concorrentes são idempotentes e não dependem de ordem entre réplicas (ou usam afinidade por chave).
- [ ] Autenticação e autorização por canal definidas para publicadores e assinantes.
- [ ] Definido como correlacionar mensagens entre canais (identificador de correlação propagado).

**Ao revisar**

- [ ] Nenhum serviço distinto compartilha a mesma assinatura ou fila.
- [ ] O produtor não referencia filas ou consumidores específicos.
- [ ] Não existe canal genérico com campo de tipo filtrado por todos os consumidores.
- [ ] Toda assinatura durável tem dono, expiração e alarme de acúmulo.
- [ ] Todo consumidor em push tem limite de mensagens em voo configurado e justificado.
- [ ] Não há polling de intervalo curto sobre canal ocioso.
- [ ] Regras de roteamento por conteúdo estão em um lugar só, versionadas e cobertas por teste.
- [ ] Padrões de curinga de tópico não casam, por acidente, canais que não deveriam.
- [ ] A quantidade de canais e assinaturas é compatível com o limite operacional do intermediário.
- [ ] Mensagens sem destino (nenhuma regra casa) vão a um canal explícito de não roteadas, não são descartadas em silêncio.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Dois serviços diferentes leem da mesma fila e cada um "perde" mensagens | Uma assinatura por serviço sobre um tópico; réplicas dentro de cada assinatura |
| Uma tarefa rodou várias vezes porque foi publicada em canal de publicação com várias réplicas, cada uma em assinatura própria | Tarefa vai em fila ponto a ponto; réplicas compartilham a mesma fila |
| Evento perdido "porque o serviço novo ainda não existia" | Criar a assinatura antes de publicar, ou fornecer mecanismo de reprocessamento ([09](./09-dead-letter-queue-e-reprocessamento.md)) |
| Assinatura durável de serviço desativado cresce sem parar | Expiração de mensagens, dono registrado, alarme de profundidade, remoção no desligamento |
| Um consumidor lento atrasa todos os outros | Assinaturas independentes; se compartilham armazenamento, separar |
| Um consumidor em push recebe milhares de mensagens e as outras réplicas ficam ociosas | Limite de mensagens em voo por consumidor, baixo o bastante para distribuir |
| Produtor com lista de filas de destino em configuração | Publicar em canal; vínculos feitos pelos consumidores ou pela plataforma |
| Canal único `eventos` com campo `tipo` lido por todos | Um canal por tipo, ou tópico hierárquico com assinatura por padrão |
| Roteador por conteúdo com dezenas de regras que muda a cada versão de formato | Promover os critérios estáveis a chaves de roteamento; reduzir o roteador ao resíduo |
| Roteador central único passando todo o tráfego | Roteamento no intermediário por vínculos, ou roteador por domínio |
| Filtro no consumidor descarta 95% do que recebe | Mover o filtro para o intermediário (chave, tópico ou regra na assinatura) |
| Consumidor faz polling a cada 100 ms sobre fila vazia | Espera bloqueante longa ou push |
| Mensagem publicada com chave sem vínculo desaparece | Canal explícito para mensagens não roteadas, com alarme |
| Um canal por entidade (por cliente, por pedido) | Canal por tipo e chave de entidade no conteúdo |
| Curinga amplo (`#`) assinado por conveniência | Assinar padrões específicos; revisar curingas na revisão |
| Dependência de ordem entre réplicas concorrentes | Idempotência ou afinidade por chave; não contar com a ordem do canal |

## Exemplo agnóstico

Pseudocódigo declarativo da topologia de um fluxo de pedidos. Eventos vão a um tópico hierárquico; cada consumidor lógico tem fila própria, durável, com vínculo por padrão; tarefas vão a uma fila ponto a ponto com réplicas.

```text
# Declaração (infraestrutura, feita antes de publicar)
topico  pedidos            tipo=hierarquico       # chave: pedido.<evento>.<regiao>

fila    faturamento        durabilidade=duravel  expira_apos=7d
vinculo faturamento  <-  pedidos  padrao="pedido.criado.*"

fila    estoque            durabilidade=duravel  expira_apos=7d
vinculo estoque      <-  pedidos  padrao="pedido.*.*"

fila    auditoria          durabilidade=duravel  expira_apos=30d
vinculo auditoria    <-  pedidos  padrao="pedido.#"            # só auditoria assina tudo

fila    mensagens_nao_roteadas  durabilidade=duravel
topico  pedidos  nao_roteada -> mensagens_nao_roteadas

fila    emitir_nota        durabilidade=duravel                # ponto a ponto: tarefas

# Produtor (não conhece consumidores)
publicar(topico="pedidos",
         chave="pedido.criado." + regiao,
         cabecalho={correlacao: id_requisicao},
         corpo={pedido_id, valor})

# Consumidor de faturamento: 3 réplicas na MESMA fila (competição)
consumidor faturamento(replica_i):
    modo = push, em_voo_maximo = 10          # limite de mensagens não confirmadas
    ao_receber(msg):
        em transacao:                        # banco local do faturamento
            se nao inserir_marca_unica("faturamento", msg.id):     # violação de unicidade = duplicata
                desfazer; confirmar(msg); retornar
            faturar(msg.corpo)
            registrar_para_publicacao(fila="emitir_nota",          # comando derivado sai após o commit (ver 05)
                                      id=msg.id + ":emitir_nota",
                                      corpo={pedido_id: msg.corpo.pedido_id})
        confirmar(msg)                       # se cair antes daqui, a reentrega para na marca

# Consumidor de lote noturno: pull, controla o próprio ritmo
consumidor relatorio_noturno:
    lote = receber(fila="auditoria", maximo=500, espera=30s)   # espera longa, não polling curto
    processar(lote); confirmar(lote)

# Filtro no consumidor, só para regra que depende de estado local
consumidor estoque:
    ao_receber(msg):
        se nao item_controlado_localmente(msg.corpo.item): confirmar(msg); retornar
        em transacao:
            se inserir_marca_unica("estoque", msg.id): reservar(msg.corpo)   # violação = duplicata
        confirmar(msg)
```

Leitura do exemplo: `faturamento`, `estoque` e `auditoria` recebem cópias independentes (assinaturas separadas), e um atraso em `estoque` não afeta `faturamento`. As três réplicas de `faturamento` competem pela mesma fila, então cada pedido é faturado uma vez (ao menos uma, com reentrega possível, daí a idempotência). O padrão com curinga evita enumerar eventos. O filtro por regra de negócio local fica no consumidor, o filtro por tipo e região fica nos vínculos.

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, capítulos Messaging Channels (Point-to-Point Channel, Publish-Subscribe Channel, Datatype Channel, Durable Subscriber), Message Routing (Message Router, Content-Based Router, Message Filter, Recipient List) e Messaging Endpoints (Competing Consumers, Polling Consumer, Event-Driven Consumer) — texto dos padrões lido no site oficial dos autores: https://www.enterpriseintegrationpatterns.com/patterns/messaging/PointToPointChannel.html, https://www.enterpriseintegrationpatterns.com/patterns/messaging/PublishSubscribeChannel.html, https://www.enterpriseintegrationpatterns.com/patterns/messaging/DurableSubscription.html, https://www.enterpriseintegrationpatterns.com/patterns/messaging/DatatypeChannel.html, https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageRouter.html, https://www.enterpriseintegrationpatterns.com/patterns/messaging/ContentBasedRouter.html, https://www.enterpriseintegrationpatterns.com/patterns/messaging/Filter.html, https://www.enterpriseintegrationpatterns.com/patterns/messaging/RecipientList.html, https://www.enterpriseintegrationpatterns.com/patterns/messaging/CompetingConsumers.html, https://www.enterpriseintegrationpatterns.com/patterns/messaging/PollingConsumer.html, https://www.enterpriseintegrationpatterns.com/patterns/messaging/EventDrivenConsumer.html — embasa: definições de ponto a ponto, publicação/assinatura, assinatura durável, canal por tipo de dado, roteador, roteador por conteúdo (risco de manutenção), filtro, lista de destinatários, consumidores concorrentes e consumidores por polling × por evento. A discussão de tradeoffs não explícita nas páginas é inferência deste texto, não afirmação dos autores.

**Blogs**

- Tim Bussmann, *Messaging technologies showdown - scaling clients* — https://timbussmann.github.io/2024/03/03/pubsub-consumers.html — embasa: combinação de publicação/assinatura com consumidores concorrentes (uma fila por aplicação lógica, instâncias compartilhando a fila), dificuldade de broadcast com filas, grupos de assinantes como equivalente de competição, limite de escala por partição.

**Sites/guias de referência**

- Microsoft, Azure Architecture Center, *Competing Consumers pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/competing-consumers — embasa: diferença entre competição e publicação, ausência de garantia de ordem, idempotência, mensagens venenosas, resultados via fila de resposta, escala do próprio intermediário.
- Microsoft, Azure Architecture Center, *Publisher-Subscriber pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/publisher-subscriber — embasa: isolamento de falhas por assinante, granularidade de tópicos, curingas, filtragem por conteúdo, expiração, correlação, segurança por canal, backpressure.
- RabbitMQ, *AMQP 0-9-1 Model Explained* — https://www.rabbitmq.com/tutorials/amqp-concepts — embasa: modelo de trocas e vínculos (direta, fan-out, por tópico, por cabeçalhos), chave de roteamento, push × pull, pré-busca (limite de mensagens em voo). Origem da posição minoritária que chama o pull de "altamente ineficiente".
