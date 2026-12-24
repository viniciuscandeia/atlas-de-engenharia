---
assunto: "mensageria-e-processamento-assincrono"
resumo: "Como projetar, operar e testar fluxos assíncronos: filas e logs, garantias de entrega, publicação confiável, consumidores idempotentes, ordem, retentativas, filas mortas, back-pressure, jobs, agendamento, workflows duráveis, dimensionamento e antipadrões."
quando_ler: "Ao decidir se uma operação deve sair do caminho da requisição, escolher o mecanismo assíncrono (fila, log, jobs, agendador, motor de workflow), projetar produtor ou consumidor, tratar falha e reentrega, dimensionar ou operar filas, investigar duplicata, perda, desordem ou acúmulo, ou revisar um desenho assíncrono antes de produção."
---

# Mensageria e processamento assíncrono: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, critérios de decisão, checklist, antipadrões e exemplos neutros.

## Regras-núcleo

1. DEVE justificar o uso de mensageria por um ganho concreto (desacoplamento temporal, nivelamento de carga, distribuição de trabalho, entrega durável) e manter no caminho da requisição só o que a resposta correta exige; EVITAR intermediário quando chamada direta com timeout ou tabela de trabalho bastam, porque cada intermediário cobra latência, operação e perda da resposta imediata. Ver [01](01-fundamentos-de-comunicacao-assincrona.md), [18](18-antipadroes-e-criterios-de-escolha-em-mensageria.md).
2. DEVE devolver, ao aceitar trabalho assíncrono, um identificador, a forma de consultar ou ser avisado do desfecho e estados intermediários modelados, porque o chamador perde a resposta imediata e precisa de outro canal para saber o resultado. Ver [01](01-fundamentos-de-comunicacao-assincrona.md), [11](11-anatomia-da-mensagem-e-padroes-de-transporte.md).
3. DEVE escolher o canal pela semântica: comando ou tarefa em fila ponto a ponto com consumidores concorrentes, evento em tópico com uma assinatura por consumidor lógico, e log particionado quando houver releitura ou vários leitores independentes; serviços distintos nunca compartilham assinatura, porque compartilhar divide as mensagens em vez de replicá-las. Ver [02](02-modelos-de-troca-e-roteamento-de-mensagens.md), [03](03-filas-versus-logs-de-eventos.md).
4. DEVE assumir entrega pelo menos uma vez, confirmar só depois do efeito durável e dimensionar o prazo de invisibilidade pelo pior caso realista com renovação; DEVE tratar "exatamente uma vez" como válido só dentro do trecho transacional fechado, porque confirmar antes converte queda em perda e prazo estourado gera execução concorrente. Ver [04](04-semanticas-de-entrega-e-confirmacao.md).
5. DEVE tratar ausência de confirmação de publicação como estado indeterminado e reenviar com identificador estável, e DEVE gravar estado e publicação de forma atômica (caixa de saída transacional); para dado crítico, replicação com confirmação por maioria e piso de réplicas sincronizadas, porque a confirmação só cobre produtor→intermediário e retentativa gera duplicata. Ver [05](05-publicacao-confiavel-e-durabilidade-de-mensagens.md).
6. DEVE tornar todo consumidor idempotente: chave gerada pelo originador antes do primeiro envio, marca de processamento e efeito na mesma transação local com unicidade garantida, janela de retenção cobrindo o maior atraso possível de duplicata, e chave de idempotência determinística para efeito externo, porque a deduplicação do intermediário é curta e não substitui a do consumidor. Ver [06](06-consumidores-idempotentes-e-deduplicacao.md).
7. DEVE definir por escrito o menor escopo de ordem por fluxo e usar como chave de partição o identificador da entidade dona da invariante; EVITAR ordem global e aumento de partições sem plano, porque ordem só existe dentro da partição ou grupo, e remapear chaves a quebra. Descartar por versão ("última vence") só vale quando a mensagem traz o estado completo; em evento incremental, o descarte perde o efeito. Ver [07](07-particionamento-ordem-e-grupos-de-consumidores.md).
8. DEVE classificar a falha antes de retentar (transitória com atraso crescente, permanente direto ao destino final), impor limite de tentativas com contagem confiável de entregas e nunca descartar em silêncio, porque retentativa bloqueante trava a partição e retentativa em várias camadas amplifica a carga. Ver [08](08-retentativas-no-consumidor-e-mensagens-venenosas.md).
9. DEVE dar a toda fila morta um dono, alerta de presença e de idade, retenção maior que a da origem e a mensagem original intacta com motivo e tentativas; DEVE corrigir a causa antes de reinjetar, com taxa limitada e consumidor idempotente, porque fila morta sem dono é perda silenciosa. Ver [09](09-dead-letter-queue-e-reprocessamento.md).
10. DEVE limitar toda fila, buffer e canal (profundidade máxima ≈ latência aceitável × taxa de saída sustentável), escolher explicitamente entre bloquear, descartar e acumular e propagar a pressão até a origem; limitar concorrência à capacidade medida da dependência a jusante, porque escolha implícita equivale a acumular sem limite. Ver [10](10-back-pressure-e-controle-de-fluxo.md).
11. DEVE passar em jobs só identificadores e parâmetros pequenos, enfileirar somente após o commit da transação de origem, detectar trabalhador morto por arrendamento com sinal de vida e desligar com devolução do job, porque argumento obsoleto, job pré-commit e trabalhador morto são as falhas típicas. Ver [12](12-jobs-em-background.md).
12. DEVE separar em filas e pools distintos trabalho de latência e custo muito diferentes e dar justiça entre originadores (limite por chave, rodízio, transbordamento, embaralhamento); prioridade exige mecanismo contra inanição, porque FIFO único deixa um tipo de trabalho ou um originador atrasar todos. Ver [13](13-prioridade-justica-e-isolamento-de-cargas.md).
13. DEVE separar disparar de executar no agendamento, identificar cada disparo por (tarefa, instante agendado), definir política de concorrência e de disparo perdido e espalhar horários com deslocamento determinístico, porque agendador em vários nós duplica, sobrepõe ou perde disparos. Ver [14](14-agendamento-de-tarefas.md).
14. DEVERIA adotar motor de workflow durável quando houver espera longa, prazo, humano ou estado entre passos, com orquestrador determinístico, atividades idempotentes, timeout e retentativa explícitos e versionamento com teste de replay; EVITAR cadeias de jobs ou eventos e tabela de estado com varredor, porque são motor mal feito. Ver [15](15-workflows-de-longa-duracao-e-execucao-duravel.md), [18](18-antipadroes-e-criterios-de-escolha-em-mensageria.md).
15. DEVE alertar pela idade da mensagem mais antiga (medida na primeira tentativa) e não só por erros ou profundidade, dimensionar consumidores por T = B / (μ − λ) e escalar por backlog por consumidor com piso dado pela taxa de entrada e teto dado pela dependência, porque profundidade sem taxa não diz se a fila drena. Ver [16](16-operacao-e-dimensionamento-de-sistemas-de-filas.md).
16. DEVE testar todo consumidor contra duplicata, reordenação, atraso, perda, falha entre efeito e confirmação e mensagem venenosa, com espera por condição (nunca pausa fixa), relógio injetável e broker real quando confirmação, reentrega ou ordem forem o objeto do teste, porque o caminho feliz não exercita nenhuma garantia. Ver [17](17-testes-de-sistemas-assincronos.md).
17. DEVE carregar em toda mensagem identificador único, correlação criada na borda e herdada, causalidade e expiração por tipo, mantendo dados sensíveis fora de cabeçalhos e chaves de roteamento e carga volumosa por referência externa, porque sem metadados o fluxo não é reconstruível. Ver [11](11-anatomia-da-mensagem-e-padroes-de-transporte.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de comunicação assíncrona](01-fundamentos-de-comunicacao-assincrona.md) | Ganhos e custos de trocar chamada por mensagem; o que sai do caminho da requisição; garantias exigidas do intermediário | Decidir síncrono × assíncrono, introduzir intermediário |
| 02 | [Modelos de troca e roteamento](02-modelos-de-troca-e-roteamento-de-mensagens.md) | Ponto a ponto, publicação/assinatura, consumidores concorrentes, fan-out, roteamento, filtros, push × pull, granularidade de canais | Criar filas, tópicos ou assinaturas; rotear no intermediário × filtrar no consumidor |
| 03 | [Filas × logs de eventos](03-filas-versus-logs-de-eventos.md) | Fila (apagada ao confirmar) × log particionado (retido, posição por consumidor); retenção, compactação, combinação | Escolher o tipo de intermediário, reprocessar histórico, backlog ou consumidor travado |
| 04 | [Semânticas de entrega e confirmação](04-semanticas-de-entrega-e-confirmacao.md) | No máximo/ao menos/exatamente uma vez, momento da confirmação, prazo de invisibilidade, posição em log | Escolher onde confirmar, dimensionar prazo, avaliar oferta de exatamente uma vez |
| 05 | [Publicação confiável e durabilidade](05-publicacao-confiavel-e-durabilidade-de-mensagens.md) | Confirmação de publicação, estado indeterminado, produtor idempotente, replicação, perda em troca de líder, intermediário indisponível | Projetar o caminho produtor→intermediário, escolher nível de confirmação |
| 06 | [Consumidores idempotentes e deduplicação](06-consumidores-idempotentes-e-deduplicacao.md) | Chave de deduplicação, registro na mesma transação, janela de retenção, corridas, efeitos externos | Escrever ou revisar consumidor com entrega ao-menos-uma-vez |
| 07 | [Particionamento, ordem e grupos](07-particionamento-ordem-e-grupos-de-consumidores.md) | Chave de partição, ordem por partição, chaves quentes, redistribuição, bloqueio de cabeça de fila | Definir chave, dimensionar consumidores, aumentar partições, eventos fora de ordem |
| 08 | [Retentativas e mensagens venenosas](08-retentativas-no-consumidor-e-mensagens-venenosas.md) | Classificação de erro, retentativa bloqueante × não bloqueante, limite de tentativas, mensagem venenosa | Projetar tratamento de falha, consumidor travado ou em laço de reentrega |
| 09 | [Dead letter queue e reprocessamento](09-dead-letter-queue-e-reprocessamento.md) | Critérios de entrada, metadados, dono, triagem, reinjeção segura, ordem, descarte | Criar ou revisar fila morta, reinjetar em massa, fila morta sem dono |
| 10 | [Back-pressure e controle de fluxo](10-back-pressure-e-controle-de-fluxo.md) | Filas limitadas, bloquear × descartar × acumular, créditos, pré-busca, concorrência, acúmulo que não drena | Dimensionar fila e concorrência, política de descarte, fila que só cresce |
| 11 | [Anatomia da mensagem e padrões de transporte](11-anatomia-da-mensagem-e-padroes-de-transporte.md) | Envelope, correlação, requisição e resposta, referência externa, notificação magra × estado, sensíveis | Definir envelope, requisição/resposta sobre fila, limite de tamanho |
| 12 | [Jobs em background](12-jobs-em-background.md) | Contrato do job, fila no banco × broker, arrendamento, retomada, cancelamento, implantação, enfileirar após commit | Tirar trabalho do caminho da requisição, projetar ou revisar jobs |
| 13 | [Prioridade, justiça e isolamento de cargas](13-prioridade-justica-e-isolamento-de-cargas.md) | Prioridade sem inanição, filas por classe, justiça entre originadores, limite por chave, pools dedicados | Filas compartilhadas por tipos de trabalho ou clientes, atraso causado por vizinho |
| 14 | [Agendamento de tarefas](14-agendamento-de-tarefas.md) | Disparar × executar, identidade do disparo, agendador distribuído, perdidos, jitter, mensagens com atraso | Tarefas periódicas, lembretes, agendador em vários nós |
| 15 | [Workflows de longa duração e execução durável](15-workflows-de-longa-duracao-e-execucao-duravel.md) | Histórico, replay determinístico, atividades, temporizadores, sinais, versionamento, critérios de adoção | Processo com várias etapas, espera longa ou humano, alterar workflow em andamento |
| 16 | [Operação e dimensionamento de filas](16-operacao-e-dimensionamento-de-sistemas-de-filas.md) | Idade × profundidade, drenagem, número de consumidores, escala automática, reprocessamento, migração | Definir métricas e alertas, tratar acúmulo, reprocessar intervalo, migrar |
| 17 | [Testes de sistemas assíncronos](17-testes-de-sistemas-assincronos.md) | Matriz de falhas de entrega, espera por condição, broker real × substituto, tempo virtual, replay | Escrever ou revisar testes de consumidores, produtores, agendamentos, workflows |
| 18 | [Antipadrões e critérios de escolha](18-antipadroes-e-criterios-de-escolha-em-mensageria.md) | Árvore de perguntas para escolher o mecanismo, catálogo de antipadrões, prontidão para produção | Decidir se e qual mecanismo usar, revisar desenho antes de produção, diagnosticar sistema que acumula, duplica ou perde |

## Ordem de leitura sugerida

- Sistema novo: 18, 01, 02, 03, 04, 05, 06, 11, 08, 09, 16.
- Decidir qual mecanismo usar: 18, 01, 03, 12, 14, 15.
- Escrever um consumidor: 04, 06, 07, 08, 09, 17.
- Escrever um produtor ou publicar eventos: 05, 11, 04, 06.
- Duplicata ou efeito repetido: 04, 06, 05, 07.
- Mensagem perdida: 05, 04, 09, 03.
- Eventos fora de ordem: 07, 05, 08.
- Fila que cresce ou atraso alto: 16, 10, 13, 08, 12.
- Crescimento de volume: 16, 07, 10, 13, 03.
- Fila morta crescendo ou consumidor travado: 08, 09, 07.
- Jobs em background: 12, 06, 13, 14, 16.
- Agendamento e tarefas com atraso: 14, 06, 12.
- Processo de várias etapas com espera: 15, 12, 18, 17.
- Revisão pré-produção: 18, 16, 17, 09, 05.

## Bibliografia essencial

- Hohpe, Woolf. *Enterprise Integration Patterns*. Catálogo dos padrões de mensageria (canais, roteamento, construção de mensagens, Idempotent Receiver, Dead Letter Channel, Process Manager). https://www.enterpriseintegrationpatterns.com/patterns/messaging/
- Kleppmann. *Designing Data-Intensive Applications*, caps. 6, 8 e 11 (particionamento, falhas, fluxos de eventos). Resumo por capítulo: https://stevesuave.github.io/ddia-wiki-quartz/message-brokers (livro: https://dataintensive.net/)
- Richardson. *Microservices Patterns* (mensageria, caixa de saída transacional, consumidor idempotente). https://microservices.io/patterns/communication-style/messaging.html
- Burns. *Designing Distributed Systems*, cap. 10 (sistemas de fila de trabalho). https://azure.microsoft.com/mediahandler/files/resourcefiles/designing-distributed-systems/Designing_Distributed_Systems.pdf
- Beyer et al. *Site Reliability Engineering*: agendamento periódico distribuído e monitoramento. https://sre.google/sre-book/distributed-periodic-scheduling/ e https://sre.google/sre-book/monitoring-distributed-systems/
- Kreps, Narkhede, Rao. *Kafka: a Distributed Messaging System for Log Processing* (2011), limites das filas clássicas e modelo de log. https://www.microsoft.com/en-us/research/wp-content/uploads/2017/09/Kafka.pdf
- Narkhede, Shapira, Palino. *Kafka: The Definitive Guide* (não aberto; citado por conhecimento consolidado).
- Nygard. *Release It!* (não aberto; resumo de terceiros: https://jbcodeforce.github.io/coding/release_it)
- Amazon Builders' Library: backlogs de filas, retentativas, justiça e isolamento. https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs
- Azure Architecture Center: nivelamento de carga, consumidores concorrentes, publicação/assinatura, claim check, requisição e resposta assíncrona, fila de prioridade. https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling
- Fowler. *What do you mean by Event-Driven?* https://martinfowler.com/articles/201701-event-driven.html
- Kingsbury (Jepsen): perda de escritas confirmadas em intermediários. https://aphyr.com/posts/293-jepsen-kafka
- Hébert: filas não resolvem sobrecarga. https://ferd.ca/queues-don-t-fix-overload.html
- Uber Engineering: reprocessamento confiável com escada de filas. https://www.uber.com/blog/reliable-reprocessing/
- Documentação de Temporal, RabbitMQ, Kafka e SQS: fontes de produto usadas só para confirmar mecanismos (ver registro em `_pesquisa/fontes/mensageria-e-processamento-assincrono.md`).
