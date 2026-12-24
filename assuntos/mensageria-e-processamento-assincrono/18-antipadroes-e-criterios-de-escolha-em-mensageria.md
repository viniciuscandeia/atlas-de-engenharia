---
assunto: mensageria-e-processamento-assincrono
topico: antipadroes-e-criterios-de-escolha-em-mensageria
resumo: "Perguntas que escolhem o mecanismo assíncrono (fila, log, fila de jobs, agendador, motor de workflow ou nenhum), catálogo dos antipadrões recorrentes e requisitos mínimos de prontidão para produção."
quando_ler: "ao decidir se um fluxo deve usar mensageria e qual mecanismo, ao revisar um desenho assíncrono antes de produção ou ao diagnosticar um sistema de filas que acumula, duplica ou perde trabalho"
relacionados: [mensageria-e-processamento-assincrono/01-fundamentos-de-comunicacao-assincrona, mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/05-publicacao-confiavel-e-durabilidade-de-mensagens, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/12-jobs-em-background, mensageria-e-processamento-assincrono/14-agendamento-de-tarefas, mensageria-e-processamento-assincrono/15-workflows-de-longa-duracao-e-execucao-duravel, mensageria-e-processamento-assincrono/16-operacao-e-dimensionamento-de-sistemas-de-filas]
---
# Antipadrões e critérios de escolha em mensageria

## Conceitos

**Mensageria é um meio de transporte e desacoplamento temporal, não uma solução de desenho.** Ela resolve quatro problemas: desacoplar disponibilidade de produtor e consumidor, nivelar picos de carga (o consumidor processa em ritmo próprio), distribuir trabalho entre consumidores concorrentes e entregar com durabilidade apesar de falhas parciais. Fora desses quatro, ela quase sempre acrescenta custo sem benefício.

**Mecanismos candidatos e o que cada um é de fato:**

| Mecanismo | Unidade | Estado que mantém | Pergunta que responde |
|---|---|---|---|
| Fila de mensagens (broker) | mensagem consumida e removida | pendente, em voo, descartada | "Quem faz este trabalho?" (distribuição com entrega durável) |
| Log particionado | registro retido e relido por posição | histórico ordenado por partição + posição de cada leitor | "O que aconteceu?" (vários leitores independentes, replay) |
| Fila de jobs em background | job com argumentos, tentativas e prazo | estado do job (pendente, executando, falhou) | "Execute esta função fora da requisição." |
| Agendador | gatilho por tempo | próxima execução, histórico | "Execute isto neste instante ou de forma recorrente." |
| Motor de workflow durável | instância de processo | estado completo, histórico, temporizadores, compensações | "Conduza este processo de vários passos até o fim, mesmo com falhas e esperas longas." |
| Nada disso (chamada síncrona, transação local, consulta direta) | n/a | n/a | "O chamador precisa do resultado agora ou a consistência é local." |

**Comando versus evento.** Comando pede uma ação a um destinatário conhecido e precisa de entrega pelo menos uma vez com processamento efetivamente único. Evento anuncia um fato, pode ter zero ou N assinantes e o emissor não espera reação. Usar evento para exigir ação ("comando passivo-agressivo") esconde acoplamento: o emissor depende de um consumidor que ele finge não conhecer.

**Limite físico.** Todo sistema tem um recurso que satura (banco, API externa, disco, CPU, banda). Uma fila não aumenta esse limite. Ela só converte excesso momentâneo de chegada em latência. Se a taxa média de chegada excede a taxa média de saída por tempo suficiente, o buffer enche e a falha ocorre depois e de forma pior. Quem decide o que cede (desacelerar a entrada, descartar, rejeitar) é o desenho, não o broker.

**Mensageria como esconderijo.** Sinal de desenho mal resolvido: a fila entra para "não esperar", mas o chamador precisa do resultado; entra para "desacoplar", mas dois serviços compartilham modelo e implantação; entra para "escalar", mas o gargalo é o banco que todos os consumidores atacam; entra para "garantir", mas ninguém definiu o que acontece quando a mensagem falha.

## Regras

1. **DEVE** justificar o uso de mensageria por pelo menos um dos quatro ganhos (desacoplamento temporal, nivelamento de carga, distribuição de trabalho, entrega durável). Porque: sem ganho nomeado, o custo (consistência eventual, duplicatas, operação de broker, depuração mais difícil) é puro prejuízo.
2. **DEVE** tratar o fluxo síncrono como padrão quando o chamador precisa do resultado para prosseguir e o prazo é curto. Porque: pedido-resposta sobre mensagens reimplementa chamada de procedimento com mais latência, mais estado de correlação e mais modos de falha.
3. **DEVE** identificar o recurso que satura antes de introduzir fila e colocar controle de admissão (limite, rejeição, desaceleração) à frente dele. Porque: fila sem limite transforma sobrecarga sustentada em backlog crescente e latência sem teto.
4. **DEVE** limitar toda fila ou aceitar explicitamente a política de crescimento (descartar, rejeitar, expirar por TTL). Porque: fila ilimitada é a decisão de "não decidir", e o esgotamento de disco ou memória do broker derruba todos os fluxos que o compartilham.
5. **DEVE** tornar o consumidor idempotente e nunca depender de entrega "exatamente uma vez" fornecida pelo transporte. Porque: reentrega após falha ou expiração de prazo é inerente ao protocolo; o efeito único se obtém com idempotência no destino (ver [consumidores idempotentes](./06-consumidores-idempotentes-e-deduplicacao.md) e [semânticas de entrega](./04-semanticas-de-entrega-e-confirmacao.md)).
6. **DEVE** confirmar a mensagem somente depois que o efeito estiver durável (ou for idempotente a repetir). Porque: confirmar antes do efeito converte uma falha do consumidor em perda silenciosa.
7. **DEVE** publicar mensagem e gravar o estado de negócio de forma atômica (caixa de saída transacional ou equivalente), nunca como duas escritas independentes. Porque: escrita dupla perde mensagem ou emite mensagem de transação desfeita (ver [publicação confiável](./05-publicacao-confiavel-e-durabilidade-de-mensagens.md)).
8. **DEVE** dar a toda fila de mensagens mortas um dono nomeado, um alarme por contagem e por idade da mais antiga e um procedimento de reprocessamento. Porque: fila morta sem dono é perda de dados com atraso (ver [DLQ](./09-dead-letter-queue-e-reprocessamento.md)).
9. **DEVE** alarmar por idade da mensagem mais antiga e por tempo desde a primeira tentativa, não só por taxa de erro ou profundidade. Porque: profundidade não distingue pico absorvido de consumo parado; retentativas bem-sucedidas mascaram falha em métricas só do consumidor.
10. **DEVE** manter mensagens pequenas e carregar dados volumosos por referência a um armazenamento externo, com dono do ciclo de vida da carga. Porque: mensagens grandes pressionam memória e disco do broker, derrubam vazão e estouram limites (ver [anatomia da mensagem](./11-anatomia-da-mensagem-e-padroes-de-transporte.md)).
11. **DEVE** passar ao job identificadores e recarregar o estado atual ao executar, quando a ação depende do estado de uma entidade. Porque: argumentos copiados no momento do enfileiramento ficam obsoletos durante a espera e o job age sobre uma realidade que já não existe.
12. **DEVE** declarar, para cada fluxo, que ordem precisa e em que escopo (por chave), e garantir essa ordem pelo particionamento ou por tolerância no consumidor. Porque: ordem global não existe em sistema com consumidores concorrentes e retentativas (ver [particionamento e ordem](./07-particionamento-ordem-e-grupos-de-consumidores.md)).
13. **DEVE** usar motor de workflow durável (ou orquestrador com estado persistente) quando o processo tem vários passos, esperas longas, compensações ou precisa responder "onde está este caso?". Porque: cadeia de jobs ou eventos deixa o fluxo implícito, sem consulta, sem visão de atraso e sem tratamento uniforme de falha (ver [workflows duráveis](./15-workflows-de-longa-duracao-e-execucao-duravel.md)).
14. **DEVERIA** isolar cargas com filas ou cotas separadas por cliente, tipo de trabalho ou criticidade. Porque: uma carga ruidosa ou um cliente com falha esgota a capacidade compartilhada (ver [prioridade e isolamento](./13-prioridade-justica-e-isolamento-de-cargas.md)).
15. **DEVERIA** definir prazo de utilidade (TTL) para trabalho que perde valor com o tempo. Porque: processar backlog velho antes do recente aumenta a latência de quem ainda importa.
16. **EVITAR** usar a fila como armazenamento, fonte de verdade ou estrutura de consulta. Porque: fila não oferece consulta por chave, retenção auditável ou integridade referencial; a mensagem some ao ser consumida.
17. **EVITAR** múltiplas camadas de retentativa independentes (cliente, consumidor, broker, orquestrador). Porque: os limites se multiplicam e amplificam a carga sobre a dependência que já falha (ver [retentativas](./08-retentativas-no-consumidor-e-mensagens-venenosas.md)).
18. **EVITAR** regra de negócio complexa em filtros de roteamento do broker. Porque: roteamento fica invisível e fora do controle de versão do serviço; use transporte simples e decisão no consumidor.

## Decisões

**Árvore de perguntas, nesta ordem.**

| Pergunta | Se a resposta for | Então |
|---|---|---|
| 1. O chamador precisa do resultado para continuar, em prazo de uma requisição? | sim | Chamada síncrona com timeout, limite de concorrência e idempotência. Não use mensagens. |
| 2. O efeito precisa ser atômico com a gravação local e o destino está no mesmo armazenamento? | sim | Transação local. Mensageria só se houver ganho adicional. |
| 3. O trabalho é "rodar esta função depois, fora da requisição", sem processo de vários passos? | sim | Fila de jobs em background ([12](./12-jobs-em-background.md)). |
| 4. O gatilho é o relógio (instante ou recorrência) e não um fato de negócio? | sim | Agendador ([14](./14-agendamento-de-tarefas.md)). Se for "daqui a N minutos para este caso", atraso por caso, não cron. |
| 5. O processo tem vários passos com estado, esperas longas, compensação, prazos ou exige visibilidade por caso? | sim | Motor de workflow durável ([15](./15-workflows-de-longa-duracao-e-execucao-duravel.md)). |
| 6. Vários consumidores independentes precisam ler os mesmos fatos, com replay ou reconstrução de estado? | sim | Log particionado ([03](./03-filas-versus-logs-de-eventos.md)). |
| 7. Um comando deve ser executado uma vez por um dos N trabalhadores, com confirmação e reentrega? | sim | Fila de mensagens ([03](./03-filas-versus-logs-de-eventos.md)). |
| 8. O sistema tem de ser notificado de um fato sem esperar reação e sem conhecer os consumidores? | sim | Publicação de evento (notificação), sem esperar resposta. Se algum consumidor *precisa* agir, é comando. |
| 9. Nenhuma das anteriores? | sim | Nada assíncrono: reavalie o requisito. |

**Escolhas de borda.**

| Se | Faça | Senão |
|---|---|---|
| Picos curtos e consumo normalmente acompanha a chegada | Fila para nivelar carga, com limite e TTL | Controle de admissão na entrada e rejeição explícita |
| Chegada excede saída de forma sustentada | Aumente capacidade do gargalo ou rejeite/descarte na borda | Não adicione fila ou trabalhadores à frente do mesmo gargalo |
| Carga volumosa em cada mensagem | Referência a armazenamento externo (cheque de reivindicação) | Compressão, divisão em partes independentes ou camada de transporte com limite maior |
| Precisa de ordem por entidade | Chave de partição ou de grupo e consumo serial por chave | Consumidor tolerante a fora de ordem: tratamento comutativo, ou versão por entidade se cada mensagem traz o estado completo |
| Fluxo ponta a ponta atravessa 3 ou mais serviços e alguém pergunta "o que está travado?" | Orquestração explícita (motor ou supervisor de estado) | Coreografia com rastreamento correlacionado, aceitando consulta limitada |
| Time sem experiência operacional com broker e carga baixa | Fila de jobs sobre armazenamento já operado, com limites conhecidos | Broker dedicado quando volume, isolamento ou durabilidade exigirem |
| Duas escritas em sistemas distintos (estado e mensagem) | Caixa de saída transacional com retransmissor | Evento como fonte única do estado (apenas se houver motivo de auditoria) |

> Nota (posição minoritária): defende-se que uma tabela em banco relacional como fila de jobs é aceitável e até preferível em baixo volume, porque entrega atomicidade com a gravação de negócio e dispensa um componente a operar. A posição dominante, adotada aqui, é: aceitável apenas com reivindicação atômica por linha, recuperação por expiração de reivindicação, limpeza de linhas concluídas e consciência de que o custo cresce com volume e concorrência; a tabela passa a ser antipadrão quando faz papel de log, de histórico de consulta ou de barramento entre muitos serviços.

> Nota (posição minoritária): coreografia de eventos sem orquestrador é defendida para máximo desacoplamento entre equipes. Adote orquestração quando o fluxo tiver passos dependentes e necessidade de visibilidade; mantenha coreografia para notificações independentes.

## Checklist

**Ao planejar**

- [ ] Nomeei qual dos quatro ganhos justifica a mensageria; descartei chamada síncrona e transação local com motivo.
- [ ] Classifiquei cada mensagem como comando ou evento e não uso evento para exigir ação.
- [ ] Identifiquei o recurso que satura e o ponto de controle de admissão à frente dele.
- [ ] Defini política de limite para cada fila (tamanho, TTL, rejeição ou descarte) e a taxa máxima aceita por produtor.
- [ ] Defini requisito de ordem por chave (ou declarei que não há) e a chave.
- [ ] Defini o efeito único por idempotência, com chave de deduplicação estável entre tentativas.
- [ ] Defini o ponto de confirmação (após efeito durável) e o prazo de visibilidade maior que o tempo máximo de processamento.
- [ ] Defini atomicidade entre gravação de estado e publicação (caixa de saída ou equivalente).
- [ ] Defini tamanho máximo de mensagem e política para cargas volumosas.
- [ ] Defini, para jobs, que argumentos são identificadores e o que acontece se a entidade mudou ou sumiu.
- [ ] Defini dono, alarme e procedimento de reprocessamento da fila morta.
- [ ] Defini isolamento entre cargas e clientes e prioridade, quando houver mais de uma carga.
- [ ] Se o processo tem vários passos, decidi entre orquestração explícita e coreografia e registrei por quê.

**Ao revisar**

- [ ] Alguma resposta síncrona depende de mensagem de resposta com espera bloqueante?
- [ ] Existe fila sem limite, sem TTL e sem alarme de idade?
- [ ] A confirmação ocorre antes do efeito, ou o efeito não é idempotente?
- [ ] O código supõe ordem global ou entrega exatamente uma vez?
- [ ] A fila morta tem dono e alarme, e já foi exercitada com mensagem real?
- [ ] Mensagens carregam documentos, imagens ou listas ilimitadas?
- [ ] Jobs recebem objetos completos em vez de identificadores?
- [ ] Há uma cadeia de jobs ou eventos que implementa um processo de vários passos sem estado central?
- [ ] Retentativas existem em mais de uma camada, sem orçamento total?
- [ ] Há consulta ou lógica de negócio dependendo de ler o conteúdo da fila?
- [ ] Os trabalhadores lidam com sinal de encerramento e liberam ou renovam a reivindicação?

**Requisitos mínimos de prontidão para produção (todo fluxo assíncrono)**

- [ ] Idempotência comprovada por teste com entrega duplicada e fora de ordem (ver [testes assíncronos](./17-testes-de-sistemas-assincronos.md)).
- [ ] Retentativa com espera crescente com aleatoriedade, limite de tentativas e destino final para falha permanente.
- [ ] Mensagem venenosa não bloqueia a fila (isolamento após N tentativas).
- [ ] Fila morta com dono, alarme e rotina de reprocessamento testada.
- [ ] Limites de tamanho de mensagem, de fila, de concorrência e de taxa por produtor.
- [ ] Métricas: idade da mensagem mais antiga, idade na primeira tentativa, profundidade, mensagens em voo, taxa de sucesso, de retentativa e de envio à fila morta.
- [ ] Rastreamento por identificador de correlação do pedido original até o efeito.
- [ ] Atomicidade entre estado e publicação.
- [ ] Capacidade dimensionada com a lei de Little (concorrência = taxa de chegada × latência) e margem para o pior caso de latência da dependência (ver [operação e dimensionamento](./16-operacao-e-dimensionamento-de-sistemas-de-filas.md)).
- [ ] Procedimento operacional para pausar consumo, drenar backlog e reprocessar.
- [ ] Plano de evolução de esquema da mensagem com versões convivendo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Fila usada como banco de dados**: consulta-se "o que há na fila" para decidir negócio; mensagens ficam dias; consumidores espiam sem consumir; mensagens são reescritas | Estado em armazenamento próprio com consulta e retenção; fila só transporta o aviso de trabalho. Se a necessidade é histórico relido, use log retido |
| **Chamada síncrona disfarçada**: produtor envia mensagem e bloqueia esperando resposta em fila de retorno com correlação e timeout | Chamada síncrona direta com timeout e idempotência; ou torne o fluxo realmente assíncrono (aceitar, devolver identificador e notificar a conclusão) |
| **Mensagens gigantes**: tempo de publicação alto, broker com memória ou disco pressionados, rejeições por tamanho, vazão que cai com o volume | Referência a armazenamento externo com dono do ciclo de vida; dados mínimos na mensagem; divisão em partes independentes |
| **Confirmação antes do efeito**: perda de trabalho quando o consumidor cai após confirmar; contagem de entregas igual ao de efeitos faltantes | Confirmar após efeito durável; manter idempotência para tolerar o reenvio |
| **Fila morta sem dono**: contagem cresce por semanas, ninguém sabe a origem; reprocessamento nunca ocorreu | Dono por fila, alarme de contagem e de idade, triagem periódica, correção de causa e reprocessamento controlado |
| **Acúmulo ignorado**: profundidade e idade crescem, alarme só dispara em erro; clientes reclamam de atraso antes da equipe | Alarme de idade da mais antiga e de primeira tentativa; limite de capacidade; política de excedente (TTL, descarte, desvio para fila secundária) |
| **Ordem global presumida**: resultados incorretos sob concorrência ou retentativa; correções de "ordem" com travas globais | Ordem por chave via partição ou grupo; consumo serial por chave; versão por entidade no consumidor |
| **Dependência de entrega exatamente uma vez**: ausência de chave de deduplicação; efeitos duplicados após falha ou reequilíbrio de consumidores | Chave de idempotência estável no efeito; registro de mensagens processadas na mesma transação do efeito |
| **Job com estado obsoleto nos argumentos**: job envia e-mail com preço antigo, cancela pedido já pago, reaplica alteração sobre versão nova | Passar identificador, recarregar e revalidar pré-condições na execução; abortar com segurança se o estado mudou |
| **Cadeia de jobs que reimplementa motor de workflow**: job A enfileira B, que enfileira C; falha no meio deixa estado parcial; ninguém sabe "onde está o caso X"; tabela de status artesanal, temporizadores caseiros e "hospital de mensagens" | Processo com estado explícito (motor durável ou orquestrador persistente) com passos, prazos, compensação e consulta por caso |
| **Coreografia opaca**: fluxo ponta a ponta só existe na cabeça da equipe; mudar o fluxo exige alterar assinaturas em vários serviços | Rastrear o fluxo por correlação; promover a orquestração explícita no ponto de dor |
| **Fila para esconder gargalo**: adicionar trabalhadores ou filas não reduz a latência; o banco ou a API externa continua saturada | Medir o recurso saturado; admissão e rejeição na borda; aumentar capacidade do gargalo |
| **Fila sem limite** | Limite de tamanho e política de rejeição ou descarte com métrica |
| **Retentativas empilhadas**: cliente, consumidor e broker repetem; dependência em falha recebe múltiplas vezes a carga normal | Orçamento único de retentativas num dono; os demais níveis sem repetição |
| **Prazo de visibilidade menor que o processamento**: mesma mensagem processada em paralelo por vários trabalhadores; picos de duplicata | Prazo maior que o pior caso, renovação periódica (batimento) ou parada do trabalho ao expirar |
| **Mensagem não removida após erro de tratamento**: mensagens em voo crescem e a capacidade útil cai | Remover ou devolver explicitamente em todo caminho, inclusive exceção; alarme de mensagens em voo |
| **Fila única para todas as cargas**: um cliente ou tipo de trabalho esgota a capacidade dos demais | Filas ou cotas por carga e por cliente; distribuição de clientes em subconjuntos de filas; prioridade explícita |
| **Escrita dupla (banco e broker)**: mensagens perdidas ou emitidas para transações desfeitas | Caixa de saída transacional com retransmissor; consumidores idempotentes |
| **Evento usado como comando oculto**: o emissor depende de uma reação específica de um consumidor que ele "não conhece" | Se a reação é obrigatória, enviar comando a destinatário nomeado, com resposta ou confirmação |
| **Lógica de negócio nos filtros do broker** | Roteamento simples; decisão no consumidor |

**Quando a mensageria esconde um problema de desenho.** Cinco indícios: (1) o chamador espera resposta; (2) o gargalo é compartilhado por todos os consumidores; (3) a equipe constrói consulta sobre o conteúdo da fila; (4) a fila liga dois serviços com mesmo ciclo de vida e mesmo dono, que poderiam ser um módulo; (5) a justificativa é "para escalar", sem medir o recurso saturado. Em cada caso, resolva o desenho primeiro (fronteira, gargalo, contrato) e só então decida o transporte.

**Sinais de que é hora de trocar de mecanismo.**

| Sinal | De | Para |
|---|---|---|
| Alguém precisa consultar o estado de cada caso e há tabela de status artesanal, temporizadores caseiros ou compensação manual | Cadeia de jobs ou eventos | Motor de workflow durável |
| Novo consumidor precisa de histórico, ou há necessidade de reconstruir estado ou reprocessar do início | Fila de mensagens | Log retido |
| Exige-se consumo único por trabalhador, confirmação e reentrega por mensagem, sem replay | Log particionado | Fila de mensagens |
| A tabela de jobs sofre inchaço, contenção ou aumento de latência com volume e concorrência | Tabela como fila | Broker dedicado ou fila de jobs especializada |
| Mais de uma carga disputa a mesma capacidade e prioridades divergem | Fila única | Filas isoladas por carga com cotas |
| O volume de agendamentos individuais por caso cresce e o "cron que varre a tabela" fica lento | Varredura periódica | Atraso por mensagem ou temporizador do motor de workflow |
| Resposta é sempre esperada em segundos | Mensageria com resposta | Chamada síncrona com resiliência |
| A fila atua só como buffer e o limite do gargalo é permanente | Fila | Controle de admissão e aumento do gargalo |

## Exemplo agnóstico

Pedido de "gerar relatório": três desenhos para o mesmo requisito, com a conclusão de cada um.

```text
-- Desenho ruim A: chamada síncrona disfarçada
handler solicitarRelatorio(req):
  correl = novaCorrelacao()
  fila_pedidos.publicar({correl, tipo: "relatorio", dados: relatorioCompletoDoCliente(req)})  # mensagem gigante
  resp = fila_respostas.esperar(correl, timeout=30s)                                         # bloqueia
  return resp ?? erro("timeout")                                                              # estado desconhecido

-- Desenho ruim B: job com estado obsoleto e confirmação precoce
job gerarRelatorio(clienteSnapshot, filtros):      # snapshot de quando foi enfileirado
  confirmarMensagem()                              # confirma antes do efeito
  r = montar(clienteSnapshot, filtros)             # dados já velhos
  enviarPorEmail(clienteSnapshot.email, r)         # sem idempotência: duplica na reentrega

-- Desenho adequado: aceitar, identificar, processar com idempotência, notificar
handler solicitarRelatorio(req):
  transacao:
    novo = inserir pedido_relatorio(id=novoId(), clienteId=req.clienteId, chave=req.chaveIdempotencia ?? novoId(),
                                    filtros=req.filtros, estado="aceito", prazo=agora()+24h)
           se ausente por (clienteId, chave)                     # único; repetição não insere nada
    se novo: inserir caixa_saida(novo.id, tipo="gerar_relatorio")   # atômico com o pedido
  p = novo ?? ler pedido_relatorio por (clienteId, chave)
  return 202 {idPedido: p.id, consultar: "/relatorios/" + p.id}  # cliente consulta ou recebe notificação

destino = {gerar_relatorio: fila_trabalho, notificar_cliente: fila_notificacao}

retransmissor():                                   # publica linhas da caixa de saída, marca como enviadas
  para cada linha em caixa_saida onde enviada=falso ordenado por id:
    destino[linha.tipo].publicar({id: linha.id, tipo: linha.tipo, idPedido: linha.idPedido})
    marcarEnviada(linha)                           # pode publicar 2x: os consumidores são idempotentes

consumidor gerarRelatorio(msg):                    # lê fila_trabalho
  p = ler pedido_relatorio onde id = msg.idPedido  # recarrega estado atual
  se p.estado != "aceito": confirmar(); return     # concluído, cancelado ou expirado: evita trabalho inútil
  cliente = ler cliente(p.clienteId)               # dados atuais
  caminho = gravarArmazenamentoExterno(montar(cliente, p.filtros), chave = "rel/" + p.id)  # chave determinística
  transacao:
    n = atualizar pedido_relatorio set estado="concluido", localizacao=caminho
        where id = p.id e estado = "aceito"        # a condição decide entre entregas concorrentes
    se n == 1: inserir caixa_saida(p.id, tipo="notificar_cliente")
  confirmar()                                      # só após efeito durável

consumidor notificarCliente(msg):                  # lê fila_notificacao
  p = ler pedido_relatorio onde id = msg.idPedido
  enviarNotificacao(p.clienteId, p.estado, chaveIdempotencia = msg.id); confirmar()

varredor():                                        # periódico: nenhum pedido fica em "aceito" para sempre
  para cada p em pedido_relatorio onde estado="aceito" e prazo < agora():   # mensagem expirada, morta ou travada
    transacao:
      n = atualizar pedido_relatorio set estado="expirado" where id = p.id e estado = "aceito"
      se n == 1: inserir caixa_saida(p.id, tipo="notificar_cliente")

política de fila_trabalho e fila_notificacao:
  tamanho máximo, ttl=24h, tentativas=5 com espera crescente e aleatória
  expirada ou esgotada -> fila_morta(dono="time-relatorios")
  alarmes: idade da mais antiga > 10min; fila_morta > 0; mensagens em voo > 80% do limite
```

Se o relatório virar um processo com vários passos (coletar de três serviços, aprovar, compensar), troque o consumidor por uma instância de workflow durável com estado, prazos e consulta por pedido, em vez de encadear novos jobs.

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, "Introduction" (estilos de integração: transferência de arquivo, banco compartilhado, chamada remota e mensageria; vantagens e desafios da mensageria) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Introduction.html — embasa: mensageria como um entre quatro estilos, desafios (ordem, resposta imediata, modelo de programação), controle de carga pelo receptor
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, catálogo de padrões de mensageria — https://www.enterpriseintegrationpatterns.com/patterns/messaging/ — embasa: vocabulário de Guaranteed Delivery, Dead Letter Channel, Claim Check, Idempotent Receiver, Process Manager
- Michael Nygard, *Release It!*, capítulos de antipadrões e padrões de estabilidade (resumo técnico por terceiros, página aberta) — https://jbcodeforce.github.io/coding/release_it — embasa: threads bloqueadas, pontos de integração, falhas em cascata, respostas lentas, timeouts, disjuntor e anteparo
- Bernd Ruecker, *Practical Process Automation*, capítulo 5 (alternativas ao motor de workflow) (não aberto: citado por conhecimento consolidado; a regra de motor de workflow versus cadeias de eventos e "hospital de mensagens" está confirmada no guia do próprio autor listado em Blogs)
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulos 11 (processamento de fluxos) e 12 (entrega exatamente uma vez via idempotência) (não aberto: citado por conhecimento consolidado; a regra de que o efeito único vem de idempotência, não do transporte, está confirmada no artigo de Hébert e na documentação do Azure Architecture Center listados abaixo)

**Artigos/papers**

- Chris Richardson, "Pattern: Transactional outbox" — https://microservices.io/patterns/data/transactional-outbox.html — embasa: escrita dupla, caixa de saída, retransmissor que pode duplicar e exige consumidores idempotentes

**Blogs**

- Fred Hébert, "Queues Don't Fix Overload" — https://ferd.ca/queues-don-t-fix-overload.html — embasa: filas absorvem picos, não sobrecarga sustentada; back-pressure ou descarte explícito; filas apressadas como otimização prematura
- Amazon Builders' Library, "Avoiding insurmountable queue backlogs" — https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs — embasa: backlog, prazo de visibilidade e duplicatas, mensagens não removidas, métricas de idade, isolamento, partilha embaralhada, desvio para fila secundária, batimento
- Martin Fowler, "What do you mean by 'Event-Driven'?" — https://martinfowler.com/articles/201701-event-driven.html — embasa: evento usado como comando oculto, fluxo implícito em cadeias de eventos, confusão entre padrões
- Bernd Ruecker, "The Microservice Workflow Automation Cheat Sheet" — https://dev.to/berndruecker/the-microservice-workflow-automation-cheat-sheet-5f — embasa: riscos da coreografia (fluxo implícito, baixa consulta, "hospital de mensagens"), quando usar motor de workflow, governança do modelo

**Sites/guias de referência**

- Azure Architecture Center, "Asynchronous messaging options" — https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/messaging — embasa: comando versus evento, ganhos do broker, nivelamento de carga, roteamento simples, cheque de reivindicação
- Azure Architecture Center, "Claim Check pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/claim-check — embasa: mensagens grandes, dono do ciclo de vida da carga, consistência entre carga e token, alternativas (compressão, divisão)
- Azure Architecture Center, "Scheduler Agent Supervisor pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/scheduler-agent-supervisor — embasa: orçamento único de retentativas, controle de admissão, escrita dupla, idempotência dos passos, estados de compensação, visibilidade operacional
