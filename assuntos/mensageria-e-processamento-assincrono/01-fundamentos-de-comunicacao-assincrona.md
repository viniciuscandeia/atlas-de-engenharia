---
assunto: mensageria-e-processamento-assincrono
topico: fundamentos-de-comunicacao-assincrona
resumo: "O que muda ao trocar uma chamada síncrona por uma mensagem (desacoplamento, absorção de picos, isolamento de falhas) e o preço pago (latência, complexidade operacional, perda da resposta imediata), com critérios para decidir o que sai do caminho da requisição."
quando_ler: "ao decidir se uma operação deve ser síncrona ou assíncrona, ao introduzir um intermediário de mensagens, ou ao revisar um desenho que enfileira trabalho sem avaliar o custo."
relacionados: [mensageria-e-processamento-assincrono/02-modelos-de-troca-e-roteamento-de-mensagens, mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/05-publicacao-confiavel-e-durabilidade-de-mensagens, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/12-jobs-em-background, mensageria-e-processamento-assincrono/18-antipadroes-e-criterios-de-escolha-em-mensageria, resiliencia-e-tolerancia-a-falhas, arquitetura-e-estilos]
---
# Fundamentos de comunicação assíncrona e quando adotá-la

## Conceitos

**Comunicação síncrona.** O chamador envia um pedido e fica bloqueado (ou ao menos dependente) até receber a resposta. Chamador e chamado precisam estar disponíveis ao mesmo tempo, durante toda a interação. É o modelo mais simples, familiar e sem intermediário.

**Comunicação assíncrona por mensagens.** O emissor entrega uma mensagem a um canal e segue seu trabalho. O sistema de mensagens guarda a mensagem e a encaminha depois (armazenar e encaminhar). O emissor só espera que a mensagem seja aceita pelo canal, não que seja recebida nem processada. Qualquer resultado ou confirmação de negócio exige outra mensagem ou outro mecanismo de consulta.

**Vocabulário mínimo.**

| Termo | Definição |
|---|---|
| Mensagem | Pacote de dados com cabeçalho (metadados lidos pela infraestrutura: identificador, correlação, momento de criação) e corpo (carga de negócio). |
| Produtor (emissor) | Quem cria e entrega a mensagem ao canal. |
| Consumidor (receptor) | Quem retira a mensagem do canal e a processa. |
| Canal | Caminho lógico que transporta mensagens do produtor ao consumidor (fila, tópico, assinatura). |
| Intermediário (broker) | Componente que hospeda canais, armazena mensagens e as entrega. Também chamado de sistema de mensageria. |
| Endpoint | Ponto de conexão entre a aplicação e o sistema de mensagens. |
| Confirmação (ack) | Sinal do consumidor ao intermediário de que a mensagem foi tratada e pode ser descartada. Sem ela, o intermediário assume falha e pode reentregar. Detalhes em [04](./04-semanticas-de-entrega-e-confirmacao.md). |
| Aceite do produtor | Sinal do intermediário ao produtor de que a mensagem foi recebida e guardada. Não significa que foi processada. |

**Duas formas de comunicação sem resposta imediata.**

- **Mensagem direta, sem intermediário:** produtor e consumidor falam entre si por conexão própria. Faz parte dessa forma assumir que ambos estão no ar; perda de mensagem vira problema do código da aplicação.
- **Intermediário centralizado:** o produtor escreve no intermediário, o consumidor lê dele. O intermediário vira buffer quando o destinatário está indisponível ou lento, e desacopla emissor e receptor em localização e em tempo.

**O que se desacopla.**

- **Espacial:** o produtor não precisa saber onde nem quantas instâncias do consumidor existem. Conhece só o canal.
- **Temporal:** produtor e consumidor não precisam estar ativos juntos nem operar no mesmo ritmo.
- **De ritmo:** cada lado maximiza sua própria vazão. O consumidor controla a taxa em que processa, sem bloquear quem envia.
- **De plataforma:** o formato da mensagem é o contrato; linguagens e plataformas dos dois lados são independentes.

**O que não se desacopla.** O contrato de dados (formato, semântica dos campos, versionamento) continua sendo acoplamento. A assincronia troca acoplamento em tempo de execução por acoplamento de contrato e de comportamento esperado. Ver [11](./11-anatomia-da-mensagem-e-padroes-de-transporte.md).

**Problemas que a assincronia resolve.**

1. **Disponibilidade composta.** Numa cadeia de chamadas síncronas, a disponibilidade da operação tende ao produto das disponibilidades dos componentes (dois componentes de 99% rendem cerca de 98%). Com intermediário durável, a falha do consumidor não derruba o produtor.
2. **Absorção de picos.** O intermediário guarda o excesso e o consumidor drena no seu ritmo. Dimensiona-se o consumidor acima da carga média, com folga para drenar o acúmulo do pico dentro do prazo entre aceite e conclusão, e não para o próprio pico: com capacidade igual à média, o acúmulo nunca drena. Ver [16](./16-operacao-e-dimensionamento-de-sistemas-de-filas.md), [10](./10-back-pressure-e-controle-de-fluxo.md) e [escalabilidade-e-performance](../escalabilidade-e-performance/).
3. **Isolamento de falhas.** Uma dependência lenta ou fora do ar atrasa o processamento, mas não bloqueia a intake. Ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/).
4. **Throttling natural.** Quem consome decide a taxa; o destino frágil não é inundado por requisições concorrentes.
5. **Reentrega após falha.** Uma mensagem não confirmada volta a ser entregue, em vez de se perder junto com a requisição.
6. **Operação desconectada.** Clientes e sistemas offline acumulam mensagens e sincronizam quando a rede volta.
7. **Fan-out.** Um produtor serve vários consumidores sem conhecê-los ([02](./02-modelos-de-troca-e-roteamento-de-mensagens.md)).

**Problemas que a assincronia cria.**

1. **Perda da resposta imediata.** O chamador não sabe se o trabalho deu certo quando a chamada retorna. Precisa de correlação, consulta de estado ou notificação.
2. **Latência ponta a ponta maior e variável.** O tempo total passa a incluir permanência em fila, que cresce sem limite quando a chegada supera o processamento. Fila é um modo degradado oculto: com backlog, a latência sobe continuamente e a recuperação exige capacidade extra por algum tempo depois da falha.
3. **Modelo de programação mais complexo.** Um chamar-e-receber vira mensagem de pedido, canal de resposta, identificador de correlação e tratamento de mensagens inválidas. A lógica passa a ser um conjunto de tratadores de eventos.
4. **Ordem e duplicidade.** O canal garante a entrega, não o momento nem a ordem. Entrega ao menos uma vez implica duplicatas ([06](./06-consumidores-idempotentes-e-deduplicacao.md), [07](./07-particionamento-ordem-e-grupos-de-consumidores.md)).
5. **Operação extra.** O intermediário é um componente a mais, que precisa de alta disponibilidade, monitoramento de profundidade e idade das mensagens, e capacidade ([16](./16-operacao-e-dimensionamento-de-sistemas-de-filas.md)).
6. **Falha silenciosa.** O erro deixa de aparecer na resposta ao usuário e passa a viver na fila de mensagens que falharam ([08](./08-retentativas-no-consumidor-e-mensagens-venenosas.md), [09](./09-dead-letter-queue-e-reprocessamento.md)).
7. **Depuração e teste mais difíceis.** O fluxo cruza processos e tempo ([17](./17-testes-de-sistemas-assincronos.md)).
8. **Consistência eventual visível ao usuário.** Entre aceitar e concluir, o sistema está num estado intermediário que a interface e as regras precisam representar.

**Alternativas de integração (e quando cada uma basta).**

| Estilo | Natureza | Basta quando |
|---|---|---|
| Chamada remota síncrona | Tempo real, pede/responde | O chamador precisa do resultado para continuar e o chamado é rápido e confiável. |
| Banco compartilhado | Dados lidos no mesmo esquema | Dois módulos do mesmo sistema, mesma equipe, sem fronteira de implantação. Cria acoplamento forte de esquema. |
| Transferência de arquivo | Lote periódico | Volume alto, atraso de horas aceitável, sem necessidade de reação rápida. |
| Mensagens | Assíncrono, guardar e encaminhar | Há fronteira de falha ou de ritmo e o chamador pode seguir sem o resultado. |
| Tabela de trabalho no próprio banco | Linhas pendentes consumidas por um processo | Mesmo banco, volume moderado, sem fan-out, sem necessidade de intermediário dedicado. |

## Regras

1. **DEVE** manter no caminho da requisição apenas o que o chamador precisa para receber uma resposta correta: validação, autorização, decisão que muda a resposta e gravação do registro que prova o aceite. Porque: tudo que fica no caminho soma latência e herda a indisponibilidade de cada dependência.
2. **DEVE** mover para fora do caminho o trabalho que satisfaz ao menos um critério de saída e que o chamador não precisa para continuar (ver tabela de decisão): lento, instável, de efeito colateral externo, de volume em rajada, ou de vários destinatários. Porque: são esses os casos em que a assincronia compra algo.
3. **DEVE** validar o pedido antes de aceitá-lo e rejeitar de imediato o que é inválido. Porque: aceitar lixo e descobrir a falha minutos depois transfere o erro para um canal que o usuário não vê.
4. **DEVE** responder ao chamador, ao aceitar um trabalho assíncrono, com um identificador do trabalho e um meio de consultar ou ser avisado do desfecho (estado consultável ou notificação). Porque: o chamador perdeu a resposta imediata e precisa de um substituto.
5. **DEVE** modelar o estado intermediário (aceito, em processamento, concluído, falhou, cancelado) como parte do domínio e da interface. Porque: o usuário e outros sistemas observarão o intervalo entre aceitar e concluir.
6. **DEVE** exigir do intermediário, para o desacoplamento ser real: (a) durabilidade da mensagem aceita antes de confirmar ao produtor; (b) entrega ao consumidor com confirmação explícita e reentrega em caso de falha; (c) retenção suficiente para cobrir a pior indisponibilidade esperada do consumidor; (d) mecanismo de isolamento de mensagens que falham de forma permanente; (e) alta disponibilidade do próprio intermediário; (f) visibilidade da profundidade e da idade da fila. Porque: sem isso a mensagem some com o intermediário ou com o consumidor e o desacoplamento é só aparente.
7. **DEVE** projetar o consumidor para tolerar duplicatas e reordenação, salvo prova de que o intermediário e o desenho as excluem. Porque: a maioria dos intermediários entrega ao menos uma vez e não preserva ordem global sob paralelismo ([04](./04-semanticas-de-entrega-e-confirmacao.md), [06](./06-consumidores-idempotentes-e-deduplicacao.md)).
8. **DEVE** limitar a taxa em que os consumidores pressionam o recurso a jusante, mesmo quando escalam. Porque: escalar consumidores sem limite de taxa agregada só empurra a sobrecarga para a dependência seguinte ([10](./10-back-pressure-e-controle-de-fluxo.md)).
9. **DEVE** medir a idade da mensagem mais antiga (desde a entrada até a primeira tentativa de processamento) e a profundidade da fila, e alertar sobre elas. Porque: o risco oculto da assincronia é o backlog; erro em produtor ou consumidor isolados dá visão incompleta.
10. **DEVE** definir, por tipo de trabalho, o prazo máximo tolerável entre aceite e conclusão e o que ocorre ao ultrapassá-lo (descartar, priorizar o recente, alertar). Porque: sem prazo não há como distinguir fila saudável de fila degradada.
11. **DEVE** tratar a gravação de estado e a publicação da mensagem correspondente como problema de atomicidade, não como duas chamadas independentes. Porque: sem transação comum, falhar entre as duas deixa efeito sem mensagem ou mensagem sem efeito. Ver [05](./05-publicacao-confiavel-e-durabilidade-de-mensagens.md).
12. **DEVERIA** propagar um identificador de correlação do pedido original em todas as mensagens derivadas. Porque: é o que permite reconstruir o fluxo em depuração e rastreamento.
13. **DEVERIA** preferir o desenho mais simples que satisfaça o critério de saída: chamada direta com timeout e retentativa, ou tabela de trabalho no banco existente, antes de um intermediário dedicado. Porque: cada componente novo é custo operacional permanente.
14. **DEVERIA** começar com no máximo uma chamada síncrona entre serviços por requisição de usuário em fluxos críticos de disponibilidade. Porque: cada chamada síncrona encadeada multiplica a indisponibilidade.
15. **EVITAR** assincronia quando o chamador precisa do resultado para o próximo passo e o chamado é rápido. Porque: o preço (correlação, polling, estados intermediários) supera o ganho.
16. **EVITAR** fingir síncrono sobre assíncrono (enfileirar e bloquear esperando a resposta com timeout longo). Porque: acumula os custos dos dois modelos e mantém o acoplamento temporal.
17. **EVITAR** quebrar um grande volume de dados em muitíssimas mensagens pequenas. Porque: a sobrecarga por mensagem (criar, enviar, receber, confirmar) domina; para carga inicial volumosa use cópia em lote e reserve mensagens para manter os sistemas sincronizados depois.
18. **EVITAR** usar o intermediário como banco de dados ou como fonte de verdade de negócio sem decisão consciente de retenção e reprocessamento. Porque: mensagens são transporte; o estado autoritativo vive no armazenamento de dados do serviço, exceto no desenho que adota log de eventos como fonte de verdade ([03](./03-filas-versus-logs-de-eventos.md)).

## Decisões

**1. Fica no caminho da requisição ou vai para processamento assíncrono?**

| Se | Faça | Senão |
|---|---|---|
| O chamador precisa do resultado para decidir o próximo passo (preço, disponibilidade, validação com regra externa) | Mantenha síncrono, com timeout, retentativa limitada e proteção contra dependência lenta | Avalie as linhas abaixo |
| O trabalho é lento (acima do orçamento de latência da resposta) e o resultado pode chegar depois | Aceite, enfileire, responda com identificador e estado consultável | Mantenha síncrono |
| O destino é instável, lento ou com limite de taxa e o chamador não depende dele para concluir | Intermediário entre o chamador e o destino, com consumo limitado em taxa | Chamada direta com isolamento de falhas |
| A carga chega em rajadas acima da capacidade do destino, mas a média cabe nela | Nivelar carga com fila e dimensionar o consumidor acima da média, com folga para drenar o acúmulo no prazo ([16](./16-operacao-e-dimensionamento-de-sistemas-de-filas.md)) | Escale o destino ou rejeite no limite (shed load) |
| Vários consumidores independentes precisam reagir ao mesmo fato | Publicar a mensagem uma vez com distribuição a vários destinatários ([02](./02-modelos-de-troca-e-roteamento-de-mensagens.md)) | Chamada direta se houver um só destinatário estável e do mesmo dono |
| O trabalho é um efeito colateral externo (e-mail, notificação, integração com terceiros) | Fora do caminho, com retentativa e idempotência | Síncrono só se o usuário precisa ver o resultado do efeito |
| O trabalho é longo (minutos a horas) ou tem várias etapas | Job em background ou fluxo durável ([12](./12-jobs-em-background.md), [15](./15-workflows-de-longa-duracao-e-execucao-duravel.md)) | Síncrono |
| O trabalho deve ocorrer em horário futuro | Execução adiada ([14](./14-agendamento-de-tarefas.md)) | Imediato |
| Volume previsivelmente baixo e estável, mesmo banco, um consumidor | Tabela de trabalho no banco existente, sem intermediário dedicado | Intermediário dedicado quando surgirem fan-out, volume, ou isolamento operacional |

**2. Intermediário dedicado, tabela de trabalho ou chamada direta?**

| Se | Faça | Senão |
|---|---|---|
| Produtor e consumidor estão no mesmo processo ou no mesmo banco, o volume é baixo e não há fan-out | Tabela de trabalho (linhas com estado, consumidas com bloqueio de linha e salto de linhas já travadas) ou fila em memória, se perder em reinício for aceitável | Intermediário dedicado |
| Há fronteira de implantação ou de equipe, vários produtores ou consumidores, picos, ou necessidade de retenção e redistribuição | Intermediário dedicado | Chamada direta com timeout |
| O consumidor precisa estar sempre no ar e a perda de mensagem é inaceitável, sem tolerância a atraso | Chamada síncrona confiável com retentativa idempotente; considere se a mensagem durável realmente agrega | Intermediário durável |
| O ambiente dos dois lados é confiável e ambos estão sempre no ar, a perda ocasional é tolerável e a latência baixa é crítica | Comunicação direta sem intermediário, aceitando que perda é problema da aplicação | Intermediário |
| Já existe intermediário operado pela organização | Reutilize; avalie custo marginal | Avalie custo de operar um novo contra custo de uma tabela de trabalho |

**3. Como o chamador recebe o desfecho?**

| Se | Faça | Senão |
|---|---|---|
| O cliente pode consultar e o desfecho é consumido por uma pessoa ou sistema que pode esperar | Aceite com código de "aceito", identificador, endereço de consulta e sugestão de intervalo; endpoint de estado com estados padronizados; tempo de retenção do estado | Avalie notificação |
| O cliente tem endpoint acessível e confiável para receber chamadas | Notificação por callback (assinada e idempotente), com consulta como reserva | Consulta periódica |
| O resultado precisa chegar em tempo real à interface | Canal de empurrar ao cliente (fora do escopo: [comunicação em tempo real](../apis-e-contratos/)) | Consulta periódica |
| Um pedido pode ser repetido pelo cliente por falha de rede | Chave de idempotência no pedido; repetição devolve o mesmo identificador de trabalho | Duplicará o trabalho |
| O fluxo exige resposta mensagem a mensagem entre serviços | Canal de resposta e identificador de correlação; defina expiração | Evite pedir resposta por mensagem se uma consulta direta ao dono do dado resolver |

**4. Que garantias o intermediário precisa oferecer?**

| Se | Faça | Senão |
|---|---|---|
| A mensagem não pode ser perdida | Exigir persistência em disco ou replicação antes do aceite ao produtor | Aceitar perda explícita e documentá-la |
| O consumidor pode cair no meio do processamento | Confirmação após o processamento e reentrega em ausência de confirmação | Mensagem some com o consumidor |
| Algumas mensagens falham sempre | Isolamento (fila de descarte) com alarme e reprocessamento controlado | A mensagem bloqueia a fila ou circula sem fim |
| O backlog pode crescer mais que a retenção | Retenção maior que a pior indisponibilidade, ou descarte planejado por idade | Perda por expiração |
| Ordem importa | Garantia de ordem por chave e consumo serializado por chave ([07](./07-particionamento-ordem-e-grupos-de-consumidores.md)) | Desenhar o consumidor para qualquer ordem |

> Nota (posição minoritária): parte dos autores de arquitetura de integração afirma que a mensageria pode dar ao receptor a garantia de exatamente uma cópia. A posição dominante em sistemas reais é que a entrega é ao menos uma vez e que o efeito único se obtém por idempotência no consumidor. Adote a segunda.

> Nota (posição minoritária): há quem sustente que sistemas simples devem começar assíncronos para evitar reescrever depois. A posição dominante é a inversa: começar síncrono e extrair a assincronia onde um critério de saída da tabela 1 se confirmar, porque o custo permanente da assincronia só se paga quando há ganho concreto.

## Checklist

**Ao planejar**

- [ ] O trabalho que vai sair do caminho satisfaz um critério de saída explícito (lento, instável, picos, fan-out, efeito externo, longo, adiado)?
- [ ] O chamador realmente não precisa do resultado para continuar? Se precisa, o desenho síncrono foi descartado com motivo?
- [ ] Existe alternativa mais simples (chamada direta com timeout, tabela de trabalho) avaliada e descartada?
- [ ] O contrato de resposta ao aceitar está definido: identificador, forma de consultar ou ser avisado, estados e tempo de retenção?
- [ ] O pedido inválido é rejeitado antes de enfileirar?
- [ ] O pedido do cliente tem chave de idempotência para tolerar repetição?
- [ ] O prazo máximo aceite→conclusão está definido, com ação ao estourar?
- [ ] As garantias exigidas do intermediário (durabilidade, confirmação, reentrega, retenção, descarte de falhas, alta disponibilidade, métricas) estão listadas e verificadas contra o produto escolhido?
- [ ] O consumidor foi desenhado para duplicata e reordenação?
- [ ] A atomicidade entre gravação de estado e publicação foi resolvida ([05](./05-publicacao-confiavel-e-durabilidade-de-mensagens.md))?
- [ ] O limite de taxa e de concorrência dos consumidores sobre a dependência a jusante está definido?
- [ ] Quem opera o intermediário e como se monitora está decidido?

**Ao revisar**

- [ ] O código no caminho da requisição não contém trabalho que deveria estar fora dele, nem o inverso.
- [ ] Nenhum ponto aguarda resposta de um trabalho enfileirado com timeout longo.
- [ ] Existe métrica de idade da mensagem mais antiga e de profundidade, com alarme.
- [ ] A fila de mensagens que falham tem alarme e dono.
- [ ] O estado intermediário aparece na interface e nas APIs.
- [ ] Mensagens carregam identificador de correlação.
- [ ] Mensagens grandes ou muitos fragmentos pequenos foram justificados.
- [ ] O consumidor trata a mesma mensagem duas vezes sem efeito duplicado.
- [ ] Em recuperação de falha, o sistema tem capacidade extra para drenar o backlog sem afetar tráfego novo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fila introduzida em toda integração "para desacoplar", sem critério de saída | Voltar à chamada direta onde o chamador precisa do resultado ou o chamado é estável e rápido. |
| Produtor enfileira e fica em espera ativa pela resposta com timeout longo | Responder com identificador e estado consultável, ou manter síncrono. |
| Usuário vê "sucesso" e depois o trabalho falha sem que ninguém perceba | Estado consultável, notificação de falha, alarme na fila de falhas. |
| Backlog crescendo por horas sem alarme; latência de fila só descoberta por reclamação | Alarme por idade da mensagem mais antiga; política de descarte, priorização do recente ou desvio de mensagens antigas. |
| Escala automática de consumidores derruba o banco a jusante | Limite de concorrência e de taxa agregada dos consumidores. |
| Mensagem confirmada antes de processar, e perdida quando o consumidor cai | Confirmar só após efeito durável; tratar duplicata por idempotência. |
| Mesma mensagem processada duas vezes gera cobrança ou registro duplicado | Consumidor idempotente ([06](./06-consumidores-idempotentes-e-deduplicacao.md)). |
| Serviço grava no banco e depois publica, sem garantia conjunta | Resolver a escrita dupla ([05](./05-publicacao-confiavel-e-durabilidade-de-mensagens.md)). |
| Intermediário sem persistência ou sem replicação em fluxo que não admite perda | Exigir durabilidade ou reclassificar o fluxo como tolerante a perda. |
| Mensagens com efeito dependente de ordem consumidas em paralelo sem chave | Ordenar por chave ou tornar o consumidor insensível à ordem. |
| Mensagem inválida volta à fila indefinidamente | Fila de descarte com limite de tentativas ([08](./08-retentativas-no-consumidor-e-mensagens-venenosas.md), [09](./09-dead-letter-queue-e-reprocessamento.md)). |
| Carga de dados volumosa fragmentada em milhões de mensagens | Cópia em lote para a carga inicial; mensagens só para manter sincronia. |
| Intermediário usado como armazenamento de negócio sem política de retenção | Persistir o estado no serviço dono; tratar mensagens como transporte. |
| Um único cliente ou carga satura a fila e atrasa todos | Isolamento por carga ou cliente ([13](./13-prioridade-justica-e-isolamento-de-cargas.md)). |
| Cadeia síncrona longa entre serviços sem timeout nem isolamento | Reduzir chamadas síncronas por requisição; mover o resto para mensagens. |

## Exemplo agnóstico

Fluxo "emitir comprovante" que sai do caminho da requisição, com resposta consultável.

```text
-- Esquema neutro
tabela trabalho(
  id               identificador unico,
  chave_idempotencia texto unico,
  tipo             texto,
  estado           enum(ACEITO, PROCESSANDO, CONCLUIDO, FALHOU, CANCELADO),
  criado_em        instante,
  atualizado_em    instante,
  resultado_ref    texto nulo,
  erro             texto nulo
)

-- Caminho da requisição (curto: valida, grava, enfileira, responde)
funcao aceitar_pedido(pedido, chave_idempotencia):
    validar(pedido)                       -- erro imediato se inválido
    em transacao:
        novo = inserir trabalho(id = novo_id(), estado = ACEITO, chave_idempotencia) se ausente
                                          -- a chave única decide; não há consulta prévia
        se novo:
            registrar_para_publicacao(mensagem(
                cabecalho{ id_mensagem, id_correlacao = novo.id, criado_em },
                corpo{ trabalho_id = novo.id, dados = pedido }
            ))                            -- atomicidade: ver tópico 05
    t = novo ou buscar_trabalho(chave_idempotencia)   -- repetição recebe o mesmo identificador
    retornar aceito(t.id, url_estado(t.id), sugestao_de_espera = 5s)

-- Consulta de estado (barata, sempre responde)
funcao consultar_estado(id):
    t = buscar_trabalho_por_id(id)
    se nao t: retornar nao_encontrado
    retornar { estado: t.estado, atualizado_em: t.atualizado_em,
               resultado: t.resultado_ref, erro: t.erro }

-- Consumidor (idempotente; confirma só após efeito durável)
funcao tratar(mensagem):
    t = buscar_trabalho_por_id(mensagem.corpo.trabalho_id)
    se t.estado em (CONCLUIDO, CANCELADO): confirmar(mensagem); retornar
    marcar(t, PROCESSANDO)
    tentar:
        ref = executar_efeito(mensagem.corpo.dados, chave = t.id)  -- idempotente
        marcar(t, CONCLUIDO, resultado_ref = ref)
        confirmar(mensagem)
    falhar_transitorio:
        nao_confirmar(mensagem)           -- reentrega após espera
    falhar_permanente:
        marcar(t, FALHOU, erro)
        confirmar_e_desviar(mensagem)     -- vai para fila de descarte com alarme

-- Métricas mínimas
idade_mensagem_mais_antiga, profundidade_fila,
tempo_aceite_ate_conclusao (p50, p99), taxa_de_falha_permanente
```

Variante sem intermediário dedicado: o consumidor lê da própria tabela `trabalho` as linhas em `ACEITO`, travando uma por vez e saltando as já travadas por outro consumidor. Serve enquanto houver um só destinatário, volume moderado e o mesmo banco.

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrões Messaging e Introdução (companion oficial dos autores) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Messaging.html e https://www.enterpriseintegrationpatterns.com/patterns/messaging/Introduction.html — embasa: vocabulário (canal, mensagem, endpoint), armazenar e encaminhar, benefícios (tempos variáveis, throttling, confiabilidade, operação desconectada) e custos (modelo de programação, sequência, latência, sobrecarga por mensagem).
- Chris Richardson, *Microservices Patterns*, capítulo 3 (padrões Messaging e Remote Procedure Invocation, na página oficial do autor) — https://microservices.io/patterns/communication-style/messaging.html e https://microservices.io/patterns/communication-style/rpi.html — embasa: acoplamento em tempo de execução do RPI, disponibilidade, estilos de mensagens, complexidade do intermediário e do request/reply.
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 11 (resumo técnico por seção, não o texto do livro) — https://stevesuave.github.io/ddia-wiki-quartz/message-brokers — embasa: mensagem direta × intermediário, buffer, confirmação e reentrega, balanceamento e fan-out. Texto do livro não aberto (acesso do editor retornou 403); regra confirmada pelas demais fontes abertas.
- Michael Nygard, *Release It!* (não aberto: citado por conhecimento consolidado, capítulo sobre padrões de estabilidade: timeouts, isolamento por compartimentos, disjuntor) — embasa: isolamento de falhas na integração síncrona; confirmado por https://martinfowler.com/articles/microservices.html.

**Artigos/papers**

- Nenhum artigo/paper aberto. A página sugerida de Jay Kreps (*The Log*) retornou 404 nas duas URLs tentadas.

**Blogs**

- James Lewis e Martin Fowler, *Microservices*, seções sobre comunicação e acoplamento temporal — https://martinfowler.com/articles/microservices.html — embasa: disponibilidade multiplicada em chamadas síncronas encadeadas, "no máximo uma chamada síncrona por requisição", barramento simples com inteligência nos endpoints, acoplamento temporal de transações distribuídas.
- Amazon Builders' Library, *Avoiding insurmountable queue backlogs* — https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs — embasa: modo rápido × degradado, risco de backlog, métrica de idade da mensagem, isolamento de cargas, backpressure, descarte e desvio de mensagens antigas.

**Sites/guias de referência**

- Azure Architecture Center, *Queue-Based Load Leveling* — https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling — embasa: nivelamento de carga, benefícios, quando não usar, escala sem limite que empurra sobrecarga, durabilidade, ao-menos-uma-vez, ordem sob paralelismo.
- Azure Architecture Center, *Asynchronous Request-Reply* — https://learn.microsoft.com/en-us/azure/architecture/patterns/async-request-reply — embasa: contrato de aceite com identificador, endpoint de estado, estados padronizados, intervalo sugerido, retenção, cancelamento, chave de idempotência.
- Enterprise Integration Patterns (site) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Messaging.html — embasa: catálogo de padrões de mensageria.
- Microservices.io, *Transactional outbox* — https://microservices.io/patterns/data/transactional-outbox.html — embasa: ausência de atomicidade entre gravação e publicação (aprofundado em [05](./05-publicacao-confiavel-e-durabilidade-de-mensagens.md)).
