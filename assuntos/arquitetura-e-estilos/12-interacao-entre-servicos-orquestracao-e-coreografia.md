---
assunto: arquitetura-e-estilos
topico: interacao-entre-servicos-orquestracao-e-coreografia
resumo: Como escolher, por fluxo de negócio, entre interação síncrona e assíncrona e entre coordenação por orquestrador e por coreografia, medindo o efeito em disponibilidade, latência, acoplamento, visibilidade do fluxo e tratamento de erro.
quando_ler: ao desenhar a comunicação entre serviços, ao decidir quem conduz um fluxo de negócio que atravessa vários serviços, ou ao diagnosticar cadeias de chamadas lentas, frágeis ou impossíveis de entender
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/08-arquitetura-baseada-em-servicos-e-soa, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos, arquitetura-e-estilos/13-decomposicao-de-monolito-em-servicos, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, sistemas-distribuidos-e-consistencia, mensageria-e-processamento-assincrono, resiliencia-e-tolerancia-a-falhas, apis-e-contratos, observabilidade-e-operacao]
---
# Estilos de interação entre serviços: síncrono, assíncrono, orquestração e coreografia

## Conceitos

**Problema que resolve.** Depois que o sistema é dividido em serviços ([09 — microsserviços](./09-microsservicos.md), [08 — serviços e SOA](./08-arquitetura-baseada-em-servicos-e-soa.md)), cada fluxo de negócio passa a cruzar fronteiras de processo. Duas decisões então deixam de ser detalhe de implementação e viram decisão de arquitetura: **como os serviços se comunicam** (esperar a resposta ou não) e **quem conduz o fluxo** (um coordenador ou os próprios participantes). Escolhas erradas aparecem como indisponibilidade em cascata, latência alta, mudanças que exigem alterar vários serviços ao mesmo tempo e fluxos que ninguém consegue descrever de ponta a ponta ([10 — monolito distribuído](./10-granularidade-de-servicos-e-monolito-distribuido.md)).

**Três dimensões independentes.** Tratá-las como uma só é a origem da maioria dos erros de projeto.

| Dimensão | Pergunta | Valores |
|---|---|---|
| Comunicação | O chamador fica bloqueado esperando o resultado enquanto a conversa dura? | síncrona, assíncrona |
| Colaboração (forma da mensagem) | Quantos destinatários, e a mensagem espera resposta? | requisição-resposta, mensagem unidirecional, publicação-assinatura |
| Coordenação | Quem sabe a sequência do fluxo e decide o próximo passo? | orquestração, coreografia |

Uma quarta dimensão, a **consistência** (atômica ou eventual), interage com as três e é tratada em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Esta nota cobre as três primeiras e como combiná-las com a quarta.

**Comunicação síncrona.** O chamador envia a requisição e permanece bloqueado, com recursos retidos (conexão, thread, contexto), até receber a resposta ou estourar o tempo limite. Para a chamada ter sucesso, chamador e chamado precisam estar disponíveis **no mesmo intervalo de tempo**. Essa exigência é o **acoplamento temporal**.

**Comunicação assíncrona.** O chamador entrega a mensagem a um canal intermediário durável e segue adiante; o receptor processa quando puder. Remetente e consumidor deixam de depender de estar no ar simultaneamente. O custo: um intermediário que também precisa estar altamente disponível, resposta (quando há) que chega depois e correlacionada à pergunta, e raciocínio mais difícil sobre ordem, duplicidade e estado intermediário (detalhes de canais e semânticas de entrega em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/)).

> Síncrono e assíncrono descrevem **espera**, não o protocolo. Uma chamada sobre um protocolo de requisição e resposta pode ser assíncrona (aceita agora, resultado depois por retorno de chamada ou consulta); um canal de mensagens pode ser usado de forma quase síncrona (o remetente bloqueia até a resposta). Avalie sempre se o chamador fica bloqueado e se a disponibilidade do receptor condiciona o sucesso do chamador.

**Formas de colaboração.**

- **Requisição-resposta:** o remetente precisa de um resultado para continuar. Pode ser síncrona ou assíncrona (requisição, depois resposta em canal separado, com identificador de correlação).
- **Mensagem unidirecional:** o remetente não espera resposta (notificação ou comando sem retorno). Reduz espera, mas o remetente passa a ignorar se a ação ocorreu.
- **Publicação-assinatura:** a mensagem vai a zero ou mais destinatários que o remetente não conhece; cada assinante recebe sua própria cópia. É a forma natural de propagar fatos ocorridos. Topologias e tipos de evento: [14 — orientada a eventos](./14-arquitetura-orientada-a-eventos/INDICE.md).

**Comando × evento: a diferença é de intenção.** Um **comando** pede que alguém faça algo; tem destinatário conhecido pelo remetente e o remetente espera que seja executado. Um **evento** relata um fato passado; o emissor não sabe quem reage nem espera reação. A distinção vale independentemente do mecanismo: mensagem em fila pode ser comando; mensagem em tópico pode ser evento. Armadilha: o **comando disfarçado de evento**, em que o emissor espera que um participante específico execute uma ação, mas a publica como se fosse um fato. O acoplamento real existe e fica invisível.

**Cadeias de chamadas síncronas e disponibilidade composta.** Se a resposta ao usuário depende de uma sequência de chamadas síncronas, o sucesso exige que **todos** os elos funcionem. Com falhas independentes, a disponibilidade da cadeia é aproximadamente o produto das disponibilidades:

```
A_cadeia = A1 × A2 × ... × An
5 serviços a 99,9% cada  → ≈ 99,5%  (≈ 3,6 h/mês de indisponibilidade, contra ≈ 43 min de um serviço só)
10 serviços a 99,9% cada → ≈ 99,0%  (≈ 7,2 h/mês)
```

Esse é o teto ideal; na prática a latência de cauda e a lentidão pioram o quadro. A **latência** da cadeia soma as latências de cada elo; em chamadas paralelas (fan-out) o tempo total acompanha o elo **mais lento**, então percentis altos de cada serviço dominam o percentil do conjunto. Um serviço **lento** costuma ser pior que um serviço **fora do ar**: o chamador fica bloqueado, esgota seus recursos (threads, conexões) e a lentidão se propaga para montante. Mecanismos de contenção (limites de tempo, novas tentativas, disjuntor, isolamento) pertencem a [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/); aqui interessa o fato arquitetural: cada elo síncrono adicional é uma decisão de acoplar a disponibilidade de A à de B.

**Princípio de responsabilidade por falha.** Falha em componente a jusante não deve virar problema do chamador a montante nem do usuário final. O componente dono da responsabilidade (por exemplo, o serviço de pagamento para cartão recusado) é quem trata nova tentativa, tempo limite e compensação; quem apenas o aciona recebe um estado claro (aceito, pendente, rejeitado) em vez de uma exceção de infraestrutura. Novas tentativas exigem operações idempotentes ([sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/)).

**Coordenação por orquestração.** Um componente coordenador conhece a sequência do fluxo, envia **comandos** a cada participante, recebe os resultados (ou eventos de conclusão) e decide o próximo passo, incluindo tratamento de erro e compensação. O participante conhece só a sua tarefa e o contrato do comando que recebe. O fluxo existe como **definição explícita** (código ou modelo de processo) em um lugar.

**Coordenação por coreografia.** Não há coordenador. Cada participante reage a **eventos** publicados por outros, executa sua parte e publica novos eventos. O fluxo é uma **propriedade emergente** da soma das reações; nenhum artefato único o descreve. Cada participante conhece os eventos que consome e produz.

**Dois equívocos recorrentes.**

- *Orquestração não implica coordenador central de toda a organização.* Pode ser **local**: um serviço usa uma máquina de estados interna para gerir o seu processo (por exemplo, o ciclo de vida de um pedido), enquanto fala com os demais por mensagens. O que se evita é um coordenador **compartilhado** que dirige serviços de domínios distintos.
- *Coreografia não implica baixo acoplamento.* Quando um participante reage a um evento que só existe para ele (comando disfarçado), ou quando cada nova regra de negócio obriga a alterar vários consumidores, o acoplamento é alto, só que implícito.

**Onde fica o estado do fluxo.**

| Abordagem | Estado do fluxo (em que passo está, o que falta, quando expira) | Consequência |
|---|---|---|
| Orquestração | No orquestrador, em armazenamento próprio do fluxo | Consulta de status, auditoria, tempo limite e reprocessamento em um ponto; o orquestrador vira dono de dado durável e ponto de falha do fluxo |
| Coreografia sem estado de fluxo | Fragmentado: cada serviço guarda só o seu estado local | Máxima autonomia; responder "em que passo está o pedido X?" exige consultar vários serviços e reconstruir a história |
| Coreografia com controlador de entrada (*front controller*) | Em um serviço de domínio, em geral o primeiro da cadeia, que acompanha o andamento ouvindo os demais | Um lugar para consultar status e tratar erros; esse serviço acumula lógica de coordenação e tende a virar mini-orquestrador |
| Coreografia com estado carregado na mensagem | Dentro da própria mensagem, acrescentado a cada passo | Sem armazenamento central; mensagens maiores e acoplamento de formato entre participantes |

**Quem responde pelos erros.**

- *Orquestração:* o orquestrador. Novas tentativas, esperas, compensações e a decisão de falhar o fluxo ficam em um lugar, com o histórico de passos concluídos. Custo: precisa ser construído e operado com esse nível de responsabilidade.
- *Coreografia:* cada participante trata o que lhe diz respeito e precisa saber a quem avisar. Erros que exigem desfazer passos anteriores obrigam a novos eventos de volta e a mais caminhos de comunicação entre serviços; sem identificador de correlação e rastreamento, o diagnóstico é difícil. Padrões de compensação: [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/).

**Comparação por dimensão.**

| Dimensão | Orquestração | Coreografia |
|---|---|---|
| Visibilidade do fluxo | Alta: sequência explícita em um artefato | Baixa: implícita, espalhada em reações |
| Acoplamento | Orquestrador acoplado a todos os participantes que chama; participantes pouco acoplados entre si | Participantes acoplados aos eventos uns dos outros; sem acoplamento ao coordenador, que não existe |
| Evolução (inserir, remover ou reordenar passo) | Alterar o orquestrador; participantes quase intactos | Alterar vários consumidores e produtores; risco de efeito colateral invisível |
| Tratamento de erro e compensação | Centralizado | Distribuído, mais complexo |
| Estado do fluxo | Explícito, centralizado | Fragmentado ou emulado |
| Paralelismo e vazão | O coordenador pode limitar paralelismo e virar gargalo (mitigável por particionamento e escala horizontal) | Sem ponto central na rota crítica; escala por participante |
| Tolerância a falha do coordenador | O coordenador é ponto único de falha do fluxo | Não há coordenador a perder |
| Risco típico | Orquestrador "deus", concentrando regra de negócio dos participantes | Fluxo impossível de entender e de alterar com segurança |

**Combinações com comunicação e consistência.** Uma obra de referência sobre arquitetura moderna descreve a escolha de padrão de transação distribuída como combinação de três dimensões binárias: comunicação (síncrona/assíncrona), consistência (atômica/eventual) e coordenação (orquestrada/coreografada), que geram oito combinações. Padrão de leitura:

| Comunicação | Consistência | Coordenação | Leitura |
|---|---|---|---|
| Síncrona | Atômica | Orquestrada | Mais simples de raciocinar; o orquestrador espera cada passo e faz desfazer coordenado; acopla disponibilidade e latência |
| Síncrona | Atômica | Coreografada | Cada serviço chama o próximo e espera; difícil de manter, pouco recomendável |
| Síncrona | Eventual | Orquestrada | Orquestrador chama passo a passo e aceita estados intermediários visíveis |
| Síncrona | Eventual | Coreografada | Cadeia de chamadas sem coordenador e sem atomicidade; raciocínio difícil |
| Assíncrona | Atômica | Orquestrada | Orquestrador esperando por respostas assíncronas para simular atomicidade; complexo, custo sem benefício proporcional |
| Assíncrona | Atômica | Coreografada | Combinação mais difícil: exige atomicidade sem coordenador sobre canais assíncronos; evitar |
| Assíncrona | Eventual | Orquestrada | Boa vazão e controle: etapas em paralelo, estado e erros centralizados |
| Assíncrona | Eventual | Coreografada | Maior desacoplamento e vazão; menor visibilidade e controle de erro |

"Atômica" nesta tabela quer dizer **tudo ou nada no desfecho**, obtido por compensação ou por transação distribuída. Com compensação não há isolamento: outros leitores veem os passos intermediários, e a própria compensação pode falhar e precisa de nova tentativa e de escalada ([saga](../sistemas-distribuidos-e-consistencia/15-saga.md)).

Regra prática: **atomicidade e coreografia são tensões opostas**; quanto mais se exige consistência forte, mais se precisa de coordenação explícita, e quanto mais se aceita consistência eventual, mais viável a coreografia e a comunicação assíncrona. Detalhe de sagas, compensações e saída transacional: [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Mecanismo de execução durável de fluxos longos: [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).

**Postura dominante: nem "sempre orquestrar" nem "sempre coreografar".** A literatura converge em que a escolha é **por fluxo de negócio**, com trade-offs explícitos. O arranjo mais citado combina os dois: **coreografia entre serviços (fronteiras de contexto) e orquestração dentro de um serviço (ou de um contexto delimitado)**, com uma "tradução de evento em comando" na borda: o serviço dono do processo recebe um evento de negócio e passa a emitir comandos para realizá-lo.

**Fora de escopo.** Saga como padrão de consistência, compensações e *outbox*: [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Execução durável e fluxos de longa duração: [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/). Brokers, filas, semânticas de entrega e contrapressão: idem. Estilos e contratos de API e esquema de eventos: [apis-e-contratos](../apis-e-contratos/). Limites de tempo, novas tentativas e disjuntor: [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/). Topologias e tipos de evento: [14 — orientada a eventos](./14-arquitetura-orientada-a-eventos/INDICE.md). Dados próprios de cada serviço e cópias locais por eventos: [11 — dados em arquiteturas de serviços](./11-dados-em-arquiteturas-de-servicos.md).

## Regras

1. **DEVE** decidir comunicação (síncrona ou assíncrona), forma da mensagem e coordenação **por fluxo de negócio**, e registrar a decisão com seus trade-offs. Porque: não existe regra única correta para todo o sistema; cada fluxo tem exigências diferentes de latência, consistência, visibilidade e tolerância a falhas.
2. **DEVE** usar interação síncrona quando o chamador **precisa do resultado para prosseguir** e o usuário está esperando (consulta, validação interativa), e aceitar explicitamente que a disponibilidade do chamador passa a depender da do chamado. Porque: o acoplamento temporal é o preço da resposta imediata e deve ser uma escolha consciente.
3. **DEVE** calcular a disponibilidade e a latência esperadas de cada caminho síncrono crítico (produto das disponibilidades, soma das latências) antes de aprová-lo. Porque: cada elo adicional reduz a disponibilidade e a latência de cauda se acumula.
4. **DEVERIA** preferir interação assíncrona (mensagem unidirecional ou publicação-assinatura) quando o resultado não é necessário para responder ao usuário, quando o trabalho é demorado ou quando o receptor pode estar indisponível. Porque: o intermediário durável absorve indisponibilidade e picos e remove o acoplamento temporal.
5. **DEVE** definir, para cada mensagem, se é **comando** (destinatário conhecido, espera execução) ou **evento** (fato passado, emissor ignora quem reage), pela intenção e não pelo mecanismo. Porque: comando disfarçado de evento cria acoplamento invisível e fluxo que ninguém consegue rastrear.
6. **DEVE** nomear eventos no passado, descrevendo o fato de negócio, e comandos no imperativo, descrevendo a intenção, sem que o nome revele o consumidor. Porque: o nome sinaliza a direção da dependência; evento nomeado a partir de quem o consome inverte a propriedade do contrato.
7. **DEVE** manter o responsável por uma falha como quem a trata: o serviço dono da capacidade faz novas tentativas, espera e compensação, e devolve a quem o aciona um estado de negócio (aceito, pendente, rejeitado) em vez de propagar falha de infraestrutura. Porque: erro a jusante vazando para montante acopla todos os serviços da cadeia aos detalhes uns dos outros.
8. **DEVE** tornar idempotentes as operações que podem ser repetidas por nova tentativa ou entrega duplicada, em qualquer estilo de interação. Porque: sem isso, a repetição de uma mensagem ou chamada duplica o efeito de negócio.
9. **EVITAR** cadeias síncronas profundas (serviço A espera B, que espera C, que espera D). Porque: a disponibilidade multiplica e a latência soma, e o conjunto se comporta como um único sistema com todos os pontos de falha dos elos (sinal de monolito distribuído; [10](./10-granularidade-de-servicos-e-monolito-distribuido.md)). Alternativas: cópia local de dados recebida por eventos ([11](./11-dados-em-arquiteturas-de-servicos.md)), agregação em um único ponto, ou transformar o trecho em assíncrono.
10. **DEVERIA** orquestrar fluxos que têm **muitas compensações, regras de exceção, tempos limite ou exigência de auditoria e consulta de status**, e fluxos em que perder ou rotear errado uma etapa é grave. Porque: erro, estado e visibilidade em um lugar valem o custo do coordenador.
11. **DEVERIA** coreografar fluxos **simples, de alto volume, com erros raros e locais**, em que os participantes já são consumidores naturais do fato e há boa infraestrutura de eventos e de observabilidade. Porque: eliminar o coordenador remove gargalo e ponto único de falha, e a dispersão do fluxo é tolerável quando ele é curto.
12. **DEVE** manter o orquestrador restrito a **sequenciar, aguardar, decidir transições do processo e tratar erro do fluxo**; regra de negócio de cada participante, validação de seus invariantes e acesso aos seus dados permanecem no participante. Porque: sem essa fronteira o orquestrador acumula a lógica de todos os serviços, vira um componente deus difícil de mudar e recria o antigo barramento corporativo de integração.
13. **DEVE** atribuir cada orquestrador à equipe dona do processo e do contexto em que ele vive; **EVITAR** um orquestrador único e compartilhado entre domínios. Porque: o coordenador compartilhado vira gargalo de mudança entre equipes e concentra o risco.
14. **DEVERIA** orquestrar **dentro** de um contexto delimitado (coordenação local, coesa, de uma equipe) e coreografar **entre** contextos. Porque: dentro do contexto, o ganho de visibilidade supera o acoplamento; entre contextos, o acoplamento a um coordenador comum custa mais que a dispersão do fluxo.
15. **DEVE**, ao coreografar, manter um **catálogo de eventos** com produtor, consumidores conhecidos, contrato e versão, e uma **visão do processo ponta a ponta** (identificador de correlação em todas as mensagens, rastreamento distribuído e um modelo de leitura do andamento do fluxo). Porque: sem isso o fluxo só pode ser entendido observando o sistema em produção. Ver [observabilidade-e-operacao](../observabilidade-e-operacao/).
16. **DEVE**, ao coreografar, definir **limite de tempo para o fluxo completo** e detecção de fluxo parado (evento esperado que não chegou). Porque: em coreografia ninguém é dono do "terminou?" e fluxos órfãos passam despercebidos.
17. **EVITAR** que um produtor conheça seus consumidores ou que um consumidor exija mudança no produtor para atender um caso novo. Porque: se cada nova regra de negócio obriga a tocar vários serviços, a coreografia tem acoplamento alto e oculto; mova a decisão para um coordenador local.
18. **EVITAR** ciclos e ramificações profundas de eventos (A dispara B, que dispara C, que reentra em A). Porque: cadeias de eventos longas reproduzem os problemas da cadeia síncrona sem a visibilidade da chamada.
19. **DEVERIA** expor o estado do fluxo por uma consulta própria (estado de negócio: aceito, em andamento, concluído, falho) mesmo em fluxos assíncronos, com resposta imediata de aceite ao usuário. Porque: o usuário precisa de resposta sem esperar a conclusão, e suporte precisa responder "onde está o pedido X?".
20. **DEVERIA** reavaliar a escolha quando o fluxo mudar de natureza (passou a ter compensações, auditoria, volume muito maior, novo participante). Porque: o estilo adequado ao fluxo simples de ontem pode ser o gargalo ou a fonte de confusão de hoje.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O chamador precisa do resultado para responder ao usuário e a operação é rápida | Interação síncrona de requisição e resposta, com contenção de falhas ([resiliência](../resiliencia-e-tolerancia-a-falhas/)) | Assíncrona: aceitar, responder "pendente" e notificar ou permitir consulta depois |
| O receptor pode estar indisponível ou o trabalho é demorado | Mensagem em canal durável; resposta assíncrona correlacionada se houver | Síncrona, desde que a dependência temporal seja aceitável |
| O remetente não deve conhecer quem reage a um fato | Publicação-assinatura de evento no passado | Comando dirigido a um destinatário conhecido |
| O remetente espera que um serviço específico execute algo | Comando (explícito, endereçado) | Se for fato, evento |
| A cadeia síncrona do caminho crítico tem mais de 2 saltos (chamadas em sequência entre serviços) | Reduzir: cópia local de dados por eventos, agregação, ou trecho assíncrono | Aceitar, com a disponibilidade composta registrada |
| O fluxo tem muitas compensações, auditoria, consulta de status ou perda de etapa é grave | Orquestração, com estado do fluxo próprio | Coreografia ou orquestração leve local |
| O fluxo é simples, de alto volume e com erros locais | Coreografia com eventos | Orquestração local no serviço dono |
| Preciso de status do fluxo mas quero evitar coordenador compartilhado | Orquestrar localmente no serviço dono do processo e coreografar entre serviços | Controlador de entrada (*front controller*) |
| Fluxo cruza contextos delimitados de equipes distintas | Coreografia entre contextos, com contratos de evento versionados | Orquestração dentro de cada contexto |
| Exige-se consistência atômica entre vários serviços | Rever a fronteira dos serviços (ver [10](./10-granularidade-de-servicos-e-monolito-distribuido.md)) e manter juntos os dados que precisam mudar juntos; orquestração com compensação só serve se estados intermediários visíveis forem aceitáveis ([saga](../sistemas-distribuidos-e-consistencia/15-saga.md)) | Aceitar consistência eventual e estados intermediários visíveis |
| O orquestrador está acumulando regra de domínio dos participantes | Devolver a regra aos participantes; o orquestrador só sequencia | Dividir o orquestrador por contexto |
| A coreografia exige mudar vários serviços por regra nova ou ninguém descreve o fluxo | Introduzir coordenador local (orquestração) para esse fluxo | Reforçar catálogo, correlação e modelo de leitura do fluxo |
| Nada indica qual estilo | Começar com o estilo mais simples de visualizar e operar (orquestração local ou chamada síncrona curta) e reavaliar com medições | Decidir por experimento com um fluxo representativo |

> Nota (posição minoritária): parte da prática e de textos de promoção da coreografia trata-a como o estilo "naturalmente desacoplado" e preferível por padrão em arquiteturas de serviços. A posição dominante nas fontes consultadas é que desacoplamento de implantação não equivale a desacoplamento do negócio: o fluxo continua existindo, só passou a ser implícito, e a coreografia ganha onde o fluxo é simples e de alto volume. Em sentido oposto, há quem defenda orquestração como regra geral por visibilidade; a ressalva dominante é o risco do coordenador deus e do coordenador compartilhado.

> Nota (divergência de recomendação de fronteira): uma fonte recomenda orquestrar dentro de um contexto delimitado e coreografar entre sistemas; outra recomenda coreografar entre serviços e orquestrar dentro de um serviço. As duas convergem no ponto essencial (coordenação local, eventos entre fronteiras); a diferença é de granularidade, e a escolha entre "serviço" e "contexto" depende de quantos serviços o contexto contém.

## Checklist

**Ao planejar**

- [ ] O fluxo de negócio está desenhado de ponta a ponta, com participantes, passos, resultados esperados e o que acontece em cada falha?
- [ ] Para cada interação: o chamador precisa bloquear? Quem fica indisponível se o receptor cair?
- [ ] Disponibilidade e latência do caminho síncrono crítico foram calculadas (produto e soma, com a cauda)?
- [ ] Cada mensagem está classificada como comando ou evento, com nome coerente com essa intenção?
- [ ] Está decidido, por fluxo, se há coordenador (orquestração) ou não (coreografia), com a justificativa registrada?
- [ ] Se há orquestrador: de quem é, onde guarda estado, o que ele NÃO deve conter (regra de domínio dos participantes)?
- [ ] Se há coreografia: quem responde pelo estado, pelo tempo limite e pela detecção de fluxo parado?
- [ ] O tratamento de erro está desenhado: quem faz nova tentativa, quem compensa, o que o usuário vê?
- [ ] As operações repetíveis são idempotentes e as mensagens têm identificador de correlação?
- [ ] A consistência exigida em cada passo (atômica ou eventual) é compatível com a comunicação e a coordenação escolhidas?

**Ao revisar**

- [ ] Existe cadeia síncrona com mais de 2 saltos no caminho de uma requisição do usuário sem disponibilidade composta calculada e justificada?
- [ ] Algum evento é, na prática, um comando para um consumidor específico?
- [ ] O orquestrador contém regra de negócio dos participantes, validações de invariantes alheios ou acesso a dados alheios?
- [ ] Há um orquestrador compartilhado entre domínios ou equipes?
- [ ] Alguém consegue descrever o fluxo ponta a ponta a partir de um artefato (definição do fluxo ou catálogo de eventos) sem inspecionar produção?
- [ ] Uma regra nova de negócio exige alterar mais de um serviço participante?
- [ ] Existe consulta de status do fluxo e alerta para fluxo que excedeu o limite de tempo?
- [ ] Há ciclos ou cascatas longas de eventos?
- [ ] A resposta imediata ao usuário não depende de um passo que poderia ser assíncrono?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Requisição do usuário percorre 5 ou mais saltos síncronos em sequência; disponibilidade menor que a de qualquer componente | Reduzir elos: cópia local por eventos, agregação, trecho assíncrono; reavaliar fronteiras ([10](./10-granularidade-de-servicos-e-monolito-distribuido.md)) |
| Chamada síncrona para tudo "porque parece chamada local"; serviço lento derruba o chamador por esgotamento de recursos | Limites de tempo e isolamento ([resiliência](../resiliencia-e-tolerancia-a-falhas/)); mover para assíncrono o que não precisa de resposta imediata |
| Evento publicado esperando que um serviço específico faça algo (comando disfarçado) | Transformar em comando endereçado ou explicitar a dependência |
| Produtor muda de formato e quebra vários consumidores desconhecidos | Catálogo de eventos, contrato versionado, testes de contrato ([apis-e-contratos](../apis-e-contratos/)) |
| Orquestrador "deus": contém regras de vários domínios, vira dono de tudo, toda mudança passa por ele | Devolver regra aos participantes; dividir por contexto; orquestrador só sequencia e trata erro do fluxo |
| Um barramento ou orquestrador único dirige todos os fluxos da empresa | Orquestradores por contexto e por equipe dona; coreografia entre contextos |
| Serviços de domínio conhecem exceções de outros (por exemplo, o pagamento sabe de clientes especiais para decidir cobrança) | Mover a decisão para o serviço dono do processo, que emite comandos adequados |
| Fluxo só é descoberto "olhando o sistema em produção"; ninguém sabe dizer quem reage a um evento | Catálogo de eventos, rastreamento com correlação, modelo de leitura do fluxo; coordenador local nos fluxos críticos |
| Cascata de eventos entre muitos serviços ("pinball"), com latência e disponibilidade que pioram a cada passo | Limitar profundidade; trocar trecho por orquestração local; revisar fronteiras |
| Fluxo parado sem alerta; pedidos "sumidos" | Limite de tempo do fluxo, detecção de evento esperado ausente, consulta de estado |
| Orquestrador chama todos os participantes por requisição síncrona em série, acoplando disponibilidade | Comandos assíncronos com resposta correlacionada, paralelizar passos independentes |
| Estado do fluxo escondido em vários serviços sem dono, impossível de consultar | Escolher: orquestrador com estado, controlador de entrada ou modelo de leitura derivado |
| Uma única regra imposta ("tudo assíncrono", "tudo orquestrado") a todos os fluxos | Decidir por fluxo; orquestrar o crítico, coreografar o periférico e de alto volume |
| Orquestrador como ponto único de falha sem mitigação | Replicação, particionamento por instância de fluxo, estado durável, recuperação após reinício |

## Exemplo agnóstico

Fluxo: **cumprir pedido** (reservar estoque, cobrar, despachar, notificar). Três desenhos do mesmo fluxo em pseudocódigo.

**1. Cadeia síncrona (acoplamento temporal em todos os elos).**

```
função criarPedido(dados):
    pedido = salvar(dados)
    estoque.reservar(pedido)      // espera
    pagamento.cobrar(pedido)      // espera
    envio.agendar(pedido)         // espera; falha aqui deixa pedido cobrado e sem envio
    notificacao.avisar(pedido)    // espera; falha aqui derruba tudo?
    retornar pedido.concluído
// disponibilidade ≈ A_pedido × A_estoque × A_pagamento × A_envio × A_notificação
// latência ≈ soma das cinco
// limite de tempo em qualquer passo = resultado desconhecido, e ninguém é dono de desfazer
```

**2. Orquestração local, estado explícito, mensagens assíncronas.** O serviço de pedidos é dono do processo e do estado; os demais só executam comandos.

```
// Cada mensagem é tratada em UMA transação local do serviço de pedidos:
//   1. travar a linha do processo (pedidoId) e ler o estado
//   2. inserir idMensagem com chave única; se já existe, nada a fazer
//   3. gravar o novo estado, o prazo da etapa e os comandos/eventos na saída transacional
// Só depois do commit um despachante envia o que está na saída, repetindo até a confirmação.
// Pedido e processo (AGUARDANDO_RESERVA + comando ReservarEstoque) nascem na mesma transação.
// Prazo é registro durável; ao vencer vira a mensagem Expirou(etapa).

máquina CumprirPedido:
    estado AGUARDANDO_RESERVA (prazo 10 min):
        EstoqueReservado      → CobrarPedido(valor);  ir para AGUARDANDO_PAGAMENTO
        EstoqueIndisponível   → ir para CANCELADO(motivo)
        Expirou               → LiberarEstoque;  ir para CANCELADO("sem resposta de estoque")
    estado AGUARDANDO_PAGAMENTO (prazo 7 dias):
        PagamentoAprovado     → AgendarEnvio;  ir para AGUARDANDO_ENVIO
        PagamentoRecusado     → LiberarEstoque;  ir para CANCELADO(motivo)
        Expirou               → CancelarCobrança, LiberarEstoque;  ir para CANCELADO("não pago")
    estado AGUARDANDO_ENVIO (prazo 1 dia):
        EnvioAgendado         → ir para CONCLUÍDO
        EnvioFalhou           → CancelarCobrança, LiberarEstoque;  ir para CANCELADO(motivo)
        Expirou               → CancelarEnvio;  ir para CANCELANDO_ENVIO   // não se sabe se saiu
    estado CANCELANDO_ENVIO (prazo 1 h, renovado):
        EnvioCancelado        → CancelarCobrança, LiberarEstoque;  ir para CANCELADO(motivo)
        EnvioJáDespachado     → ir para CONCLUÍDO
        Expirou               → CancelarEnvio de novo;  alertar uma pessoa
    estado CONCLUÍDO (final):  ao entrar, registrar evento PedidoConcluído na saída
    estado CANCELADO (final):  ao entrar, registrar evento PedidoCancelado na saída;
                               cada compensação fica pendente até a confirmação e, vencido o
                               prazo, é reenviada e alertada
// responder ao usuário imediatamente: "aceito" + consulta de estado por pedidoId
// regras de preço, estoque e cobrança permanecem nos serviços participantes
```

O que cada estado faz com **toda** mensagem possível, inclusive a que chega tarde. "Avança" é a transição acima; "ignora" confirma a mensagem sem efeito; "alerta" registra a contradição para uma pessoa e não muda o estado.

| Mensagem | AGUARDANDO_RESERVA | AGUARDANDO_PAGAMENTO | AGUARDANDO_ENVIO | CANCELANDO_ENVIO | CONCLUÍDO | CANCELADO |
|---|---|---|---|---|---|---|
| EstoqueReservado | avança | ignora | ignora | ignora | ignora | reenvia LiberarEstoque |
| EstoqueIndisponível | avança | alerta | alerta | alerta | alerta | ignora |
| PagamentoAprovado | alerta | avança | ignora | ignora | ignora | reenvia CancelarCobrança |
| PagamentoRecusado | alerta | avança | alerta | alerta | alerta | ignora |
| EnvioAgendado | alerta | alerta | avança | ignora: vale a resposta ao cancelamento | ignora | reenvia CancelarEnvio |
| EnvioFalhou | alerta | alerta | avança | ignora: vale a resposta ao cancelamento | alerta | ignora |
| EnvioCancelado | alerta | alerta | alerta | avança | alerta | ignora |
| EnvioJáDespachado | alerta | alerta | alerta | avança | ignora | alerta: enviado e estornado |
| EstoqueLiberado, CobrançaCancelada | alerta | alerta | alerta | alerta | alerta | baixa a pendência |
| CompensaçãoFalhou | alerta | alerta | alerta | alerta | alerta | alerta; a pendência continua |
| Expirou(etapa) da própria etapa | avança | avança | avança | reenvia e alerta | não existe | reenvia a compensação pendente |
| Expirou(etapa) de outra etapa | ignora | ignora | ignora | ignora | ignora | ignora |

A tabela só funciona se os participantes cumprirem três pontos do contrato:

- **Idempotência por `pedidoId`.** Comando repetido devolve a mesma resposta, sem novo efeito.
- **Compensação vale em qualquer ordem.** `LiberarEstoque`, `CancelarCobrança` e `CancelarEnvio` desfazem o que existir (cobrança pendente é cancelada, aprovada é estornada). Se chegarem antes do comando original, deixam uma marca que faz o comando atrasado ser recusado.
- **Respostas definitivas.** `EnvioFalhou` significa que o serviço esgotou as próprias tentativas e não despachará mais; `CancelarEnvio` sempre termina em `EnvioCancelado` ou `EnvioJáDespachado`.

Saga, compensação e saída transacional em profundidade: [saga](../sistemas-distribuidos-e-consistencia/15-saga.md) e [outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md).

**3. Coreografia entre serviços (cada um reage a fatos).**

```
// estoque:      ao receber PedidoRealizado           → reservar; publicar EstoqueReservado | EstoqueIndisponível
// pagamento:    ao receber EstoqueReservado          → cobrar;    publicar PagamentoAprovado | PagamentoRecusado
// envio:        ao receber PagamentoAprovado         → agendar;   publicar EnvioAgendado | EnvioFalhou
// estoque:      ao receber PagamentoRecusado | EnvioFalhou → liberar reserva
// pagamento:    ao receber EnvioFalhou               → estornar
// pedidos:      ao receber EnvioAgendado             → marcar como concluído; publicar PedidoConcluído
// pedidos:      ao receber EstoqueIndisponível | PagamentoRecusado | EnvioFalhou → marcar como cancelado
// notificação:  ao receber PedidoConcluído           → avisar o cliente
// cada reação grava efeito, idMensagem e evento de saída na mesma transação local
// sem dono: ninguém percebe o evento que nunca chegou; o prazo e as respostas tardias do
// exemplo 2 teriam de ser repartidos entre os quatro serviços
```

Leitura comparativa do exemplo 3: pagamento depende de quem emite `EstoqueReservado` (evento que só existe para ele: comando disfarçado); uma regra "cliente especial paga por fatura" obriga a alterar pagamento **e** estoque; e a pergunta "em que passo está o pedido X?" não tem resposta em um único lugar.

**Desenho híbrido recomendado para este fluxo:** serviços de domínios distintos (cliente, catálogo, financeiro) coreografam por eventos de negócio estáveis (`PedidoRealizado`, `PagamentoAprovado`); dentro do serviço de pedidos, a máquina de estados do exemplo 2 conduz o processo e traduz o evento `PedidoRealizado` em comandos aos participantes; notificações e análise consomem `PedidoConcluído` por coreografia, pois não afetam o desfecho do pedido.

## Referências

**Livros**

- Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani, *Software Architecture: The Hard Parts*, caps. 11 (gerenciamento de fluxos de trabalho distribuídos) e 12 (sagas transacionais) — https://www.oreilly.com/library/view/software-architecture-the/9781492086888/ — embasa: escolha de orquestração × coreografia como trade-off e não regra, controlador de entrada, combinação das dimensões comunicação, consistência e coordenação (não aberto: citado por conhecimento consolidado; confirmado pelos resumos abertos em software-architecture-guild.com e ben-morris.com, listados abaixo)
- Sam Newman, *Building Microservices*, 2ª ed., cap. 4 (estilos de comunicação) e cap. 6 (fluxo de trabalho) — https://samnewman.io/books/building_microservices_2nd_edition/ — embasa: síncrono × assíncrono, requisição-resposta × colaboração orientada a eventos (aberta apenas a página do autor com sumário e descrição; conteúdo dos capítulos não aberto: citado por conhecimento consolidado)
- Gregor Hohpe, Bobby Woolf, *Enterprise Integration Patterns* — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Messaging.html — embasa: invocação remota síncrona exige disponibilidade simultânea; mensageria como alternativa assíncrona
- Gregor Hohpe, Bobby Woolf, *Enterprise Integration Patterns* — https://www.enterpriseintegrationpatterns.com/patterns/messaging/RequestReply.html — embasa: requisição-resposta assíncrona com canais separados e correlação
- Gregor Hohpe, Bobby Woolf, *Enterprise Integration Patterns* — https://www.enterpriseintegrationpatterns.com/patterns/messaging/PublishSubscribeChannel.html — embasa: publicação-assinatura, cópia por assinante e visibilidade por escuta

**Artigos/papers**

- (nenhum aberto)

**Blogs**

- Bernd Ruecker, *Why service collaboration needs choreography AND orchestration* (cópia reproduzida; original em blog do autor não acessível) — https://cnblogs.com/rongfengliang/p/10351171.html — embasa: coreografia entre serviços e orquestração dentro do serviço, tradução de evento em comando, estado do fluxo de longa duração dentro do serviço dono, problemas de cadeias de eventos
- Martin Fowler, *What do you mean by "Event-Driven"?* — https://martinfowler.com/articles/201701-event-driven.html — embasa: notificação de evento, perda de visibilidade do fluxo, comando disfarçado de evento
- Bernd Ruecker (Camunda), *Developers should become choreographers* — https://camunda.com/blog/2019/09/developers-should-become-choreographers/ — embasa: arquitetura "pinball", latência e disponibilidade que pioram sem coordenação deliberada
- Ben Morris, *Orchestration vs choreography for microservice workflows* — https://www.ben-morris.com/orchestration-vs-choreography-for-microservice-workflows/ — embasa: risco do orquestrador deus, visibilidade e erro em cada estilo, orquestrar dentro do contexto e coreografar entre sistemas

**Sites/guias de referência**

- Chris Richardson, microservices.io, padrão *Messaging* — https://microservices.io/patterns/communication-style/messaging.html — embasa: forças do acoplamento síncrono em tempo de execução, estilos de interação por mensagem, benefícios e custos
- Chris Richardson, microservices.io, padrão *Saga* — https://microservices.io/patterns/data/saga.html — embasa: definição de coordenação por coreografia e por orquestração
- Bernd Ruecker, palestra *Moving from request/reply to event-driven* (InfoQ) — https://www.infoq.com/presentations/moving-request-reply — embasa: acoplamento temporal, disponibilidade e latência de cadeias síncronas, responsabilidade por falha, comando × evento por intenção
- Software Architecture Guild, *Managing Distributed Workflows* — https://software-architecture-guild.com/guide/architecture/boundaries/managing-distributed-workflows/ — embasa: comparação por dimensão, controlador de entrada, coreografia sem estado, critérios de escolha
