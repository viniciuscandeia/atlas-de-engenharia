---
assunto: mensageria-e-processamento-assincrono
topico: retentativas-no-consumidor-e-mensagens-venenosas
resumo: "Como o consumidor trata falha ao processar uma mensagem: classificar erro, reentregar com atraso sem bloquear a fila, limitar tentativas, detectar mensagem venenosa e não amplificar a falha de dependências."
quando_ler: "ao projetar o tratamento de falha de um consumidor, ao definir limite de tentativas ou filas de retentativa, ou ao investigar um consumidor travado ou em laço de reentrega"
relacionados: [mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, resiliencia-e-tolerancia-a-falhas, erros-e-validacao]
---
# Retentativas no consumidor e mensagens venenosas

## Conceitos

**Falha de processamento.** O consumidor recebeu a mensagem e o handler não chegou a um resultado conclusivo. A mensagem ainda não pode ser confirmada (ver [semânticas de entrega e confirmação](./04-semanticas-de-entrega-e-confirmacao.md)). O que o consumidor faz a seguir define se a falha é absorvida, se a fila trava ou se uma dependência doente é derrubada de vez.

**Erro transitório × permanente.**

- *Transitório*: a mesma mensagem pode passar mais tarde sem mudança de código nem de dado. Exemplos: timeout, indisponibilidade de dependência, deadlock, limite de taxa, conflito de versão otimista, dado dependente que ainda não chegou.
- *Permanente*: nenhuma nova tentativa muda o resultado. Exemplos: carga malformada, campo obrigatório ausente, versão de esquema desconhecida, violação de regra de negócio, defeito de código no handler.
- *Ambíguo*: depende do tempo ou do estado. Consistência eventual faz um "não encontrado" virar sucesso depois; um defeito de código vira "transitório" depois do deploy da correção. Trate o ambíguo como transitório com limite curto de tentativas.

**Mensagem venenosa (poison message).** Mensagem que falha de forma determinística, volta ao consumidor sem nunca ser confirmada e consome capacidade indefinidamente. Duas variantes:

- *Venenosa na entrada*: falha antes do handler (desserialização, validação de esquema). O consumidor nem consegue interpretá-la.
- *Venenosa no processamento*: o formato é válido, mas o handler falha sempre (defeito, estado impossível) ou derruba o processo (estouro de memória, laço infinito, queda do processo).

**Reentrega imediata × retentativa atrasada.**

- *Reentrega imediata*: o broker devolve a mensagem logo após rejeição ou expiração do prazo de confirmação. Barata de implementar, mas golpeia a dependência doente em ritmo máximo e cria laços apertados.
- *Retentativa atrasada*: a mensagem só volta a ser elegível depois de um intervalo. O intervalo dá tempo à dependência e limita a taxa de reexecução.

**Retentativa bloqueante × não bloqueante.**

- *Bloqueante (em linha)*: o consumidor repete a mesma mensagem antes de avançar. Preserva a ordem. Em canal ordenado (partição, grupo de mensagens), a mensagem que falha **bloqueia todas as seguintes** (bloqueio na cabeça da fila). Um atraso de 30 s por tentativa e 5 tentativas param a partição por minutos.
- *Não bloqueante*: após a falha, o consumidor publica a mensagem em um canal de retentativa, confirma o original e segue adiante. O fluxo principal não para, mas a ordem relativa entre mensagens da mesma entidade pode se perder (ver [particionamento e ordem](./07-particionamento-ordem-e-grupos-de-consumidores.md)).

**Sucesso redefinido.** No modelo não bloqueante, "sucesso" do consumidor significa "a mensagem chegou a um estado conclusivo": ou foi processada, ou foi entregue com segurança a outro caminho (retentativa, descarte para análise). Só então o original é confirmado.

**Canais de retentativa em níveis (escada de retentativa).** Cada nível é uma fila ou tópico próprio, com atraso mínimo crescente. Falha no nível *n* publica no nível *n+1*. Falha no último nível encaminha ao destino final de rejeitadas ([dead letter queue e reprocessamento](./09-dead-letter-queue-e-reprocessamento.md)). O atraso é "no mínimo", não exato: a mensagem é processada depois de vencido o atraso, possivelmente mais tarde.

**Contagem de entregas.** Contador por mensagem que sobe a cada tentativa. Pode ser mantido pelo broker (contagem de recebimentos ou de entregas falhas) ou pelo consumidor (cabeçalho de tentativa na mensagem republicada). Alimenta o limite de tentativas e a detecção de mensagem venenosa. Atenção: a contagem do broker pode incluir entregas que o consumidor nunca viu (queda de conexão) e pode não incluir devoluções explícitas; confira exatamente o que incrementa.

**Tempestade de retentativas vinda do consumidor.** Quando a dependência cai, todos os consumidores falham ao mesmo tempo e todos reenviam. A carga na dependência é a carga normal somada às retentativas, e a recuperação fica impedida. Algoritmos de backoff e jitter e circuit breaker são tratados em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/); este tópico trata do que o consumidor de mensagens faz *com a mensagem* enquanto isso.

## Regras

1. **DEVE** classificar a falha antes de decidir o destino: transitória → retentativa; permanente → descarte imediato para análise, sem retentativa. Porque: repetir erro permanente só gasta capacidade e atrasa o diagnóstico.
2. **DEVE** impor um limite máximo de tentativas por mensagem, com contagem confiável de entregas, e um destino terminal definido ao esgotá-lo. Porque: sem limite, a mensagem venenosa circula para sempre e consome capacidade.
3. **DEVE** nunca descartar a mensagem em silêncio ao desistir. Ela segue para o destino final de rejeitadas com o motivo, a contagem de tentativas e o identificador de origem. Porque: descarte silencioso é perda de dado.
4. **DEVE** tornar o handler idempotente antes de habilitar qualquer retentativa. Ver [consumidores idempotentes](./06-consumidores-idempotentes-e-deduplicacao.md). Porque: retentativa e reentrega são execução repetida; falha por timeout não prova que o efeito colateral não ocorreu.
5. **DEVE** isolar a falha por consumidor lógico: cada assinante tem sua própria fila ou tópico de retentativa. Porque: sem isso, a falha de um assinante faz os demais reprocessarem a mensagem já bem-sucedida.
6. **DEVE** tratar falha de desserialização e de validação de esquema como permanente: não retentar, não travar a partição, encaminhar a carga bruta ao destino final. Porque: uma única carga ilegível trava um grupo inteiro de consumidores, pois o consumidor nunca avança além dela.
7. **DEVE** garantir que o prazo de confirmação do broker seja maior que o tempo máximo de processamento (com folga), ou renovar o prazo durante o processamento. Porque: prazo curto gera reentrega espúria de mensagens saudáveis, que o broker contabiliza como tentativas e pode empurrar para o destino final.
8. **DEVE** preservar a mensagem original intacta ao republicá-la em canal de retentativa, e carregar contagem de tentativas, instante da primeira falha, causa da última falha e momento-alvo em metadados. Porque: o original é a evidência; os metadados sustentam atraso, limite e diagnóstico.
9. **DEVERIA** preferir retentativa não bloqueante com atraso quando a ordem entre mensagens do mesmo identificador não for exigida, e bloqueante com limite curto e teto de tempo quando for. Porque: o bloqueio é o preço da ordem; escolha pelo requisito, não pelo hábito.
10. **DEVERIA** usar atraso crescente por nível e dimensionar poucas instâncias para os níveis profundos. Porque: o tráfego neles é pequeno e o atraso funciona como limitador de taxa de reexecução.
11. **DEVERIA** retentar em um único ponto da pilha. Se o handler já tem retentativa local contra a dependência, o consumidor reduz a sua a zero ou uma. Porque: tentativas por camada se multiplicam (3 tentativas em 5 camadas geram 243 vezes a carga).
12. **DEVERIA** impor orçamento global de retentativas por consumidor ou por dependência (fração do tráfego, ou teto de mensagens em retentativa) e pausar o consumo quando a dependência estiver sabidamente indisponível. Porque: o limite por mensagem não limita a carga agregada quando milhares de mensagens falham juntas.
13. **DEVERIA** devolver à fila principal com atraso, e não de imediato, qualquer mensagem rejeitada por falha de dependência. Porque: a reentrega imediata forma laço apertado.
14. **DEVERIA** emitir métricas por caminho: taxa no fluxo principal, em cada nível de retentativa e no destino final, idade da mensagem mais antiga em cada nível e distribuição da contagem de tentativas. Porque: aumento no destino final ou em níveis profundos é o primeiro sinal de mensagem venenosa ou de dependência doente.
15. **EVITAR** retentativa bloqueante em canal ordenado sem teto de tempo. Porque: um erro permanente classificado como transitório para a partição inteira.
16. **EVITAR** devolver mensagem à fila com a operação que não incrementa a contagem de entregas, quando se conta com o limite do broker. Porque: o laço passa a ser ilimitado; use a operação de rejeição que conta como falha ou mantenha contagem própria.
17. **EVITAR** desligar o limite de entregas do broker. Porque: devoluções repetidas desestabilizam a fila.
18. **EVITAR** retentar quando o prazo do chamador original já expirou ou quando a operação tem efeito colateral sem idempotência. Porque: o resultado seria ignorado ou duplicado.
19. **EVITAR** que um nível de retentativa retenha mensagens por mais do que a janela de utilidade do dado (por exemplo, atualizar um estado já superado). Porque: reprocessar uma mensagem velha após eventos mais novos pode sobrescrever o estado correto. Descarte por expiração ou por versão só quando a mensagem traz o estado completo da entidade; mudança parcial exige preservar a ordem por chave ([07](./07-particionamento-ordem-e-grupos-de-consumidores.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Falha por carga malformada, esquema desconhecido, regra de negócio violada | Rejeitar de imediato ao destino final com o motivo, sem retentativa | Classificar como transitória |
| Falha por timeout, indisponibilidade, limite de taxa, dado dependente ausente | Retentativa atrasada com contagem de tentativas | Se a falha persistir após o limite, destino final |
| Falha desconhecida ou ambígua | Tratar como transitória com limite curto (2 a 3 tentativas) e depois destino final | Se for reconhecidamente defeito de código, destino final e alertar |
| A ordem por identificador é obrigatória | Retentativa bloqueante com limite curto e teto de tempo, ou redirecionamento ordenado (abaixo) | Retentativa não bloqueante em níveis |
| A ordem não importa e o volume é alto | Escada de retentativa não bloqueante | Retentativa local curta se a falha for rara e breve |
| A falha é rara e a dependência volta em milissegundos | Pequeno número de tentativas locais imediatas, no handler | Atraso por nível |
| A dependência está indisponível para todos | Pausar o consumo do canal principal (ou abrir o limitador) e retomar por sondagem | Continuar com retentativas por mensagem |
| O broker conta entregas e oferece atraso nativo | Usar a contagem do broker e atraso crescente com a contagem, com destino final configurado | Contagem e atraso no consumidor, por cabeçalhos e níveis |
| O broker não oferece atraso nativo | Níveis com consumo atrasado (o consumidor só lê quando o momento-alvo venceu) | Agendar a reentrega ([agendamento de tarefas](./14-agendamento-de-tarefas.md)) |
| Muitos assinantes lógicos do mesmo evento | Um canal de retentativa por assinante | Canal único apenas se houver um só assinante |
| Muitos tipos de evento e níveis geram sprawl de canais | Um canal de retentativa por nível e assinante, com tipo no cabeçalho | Um canal por tipo e nível apenas se a operação exigir isolamento |
| Mensagem derruba o processo (queda, estouro de memória) | Contagem de entregas pelo broker (conta queda de conexão) e limite baixo | Isolar em consumidor separado e sob orçamento de recursos |

**Redirecionamento ordenado (ordem por chave sem bloquear as outras chaves).** Ao primeiro erro de uma mensagem com chave K: registrar K como "em retentativa" (memória do consumidor, reconstruível por um canal de controle), publicar a mensagem no canal de retentativa e publicar um aviso de controle. Enquanto K estiver marcada, **toda mensagem seguinte de K vai para o canal de retentativa**, preservando a ordem relativa; mensagens de outras chaves seguem normalmente. Quando a retentativa de K conclui, um aviso de remoção desmarca K. Custo: estado extra e complexidade; use apenas quando a ordem por chave for requisito real.

> Nota (posição minoritária): a escada de retentativa de atraso crescente por nível é o padrão dominante em sistemas de log particionado. Parte da literatura prefere um único canal de retentativa com contagem e carimbo de tempo no corpo da mensagem, evitando a proliferação de canais; o custo é perder o atraso "de graça" da escada, que passa a exigir agendamento no consumidor.

> Nota (posição minoritária): alguns autores aceitam descartar mensagens malformadas sem preservá-las quando o fluxo é de telemetria de baixo valor. A posição dominante (e a regra 3 acima) é preservar sempre, pois o custo é baixo e a evidência é útil.

## Checklist

**Ao planejar**

- [ ] Lista de erros do handler classificada em transitório, permanente e ambíguo, com o destino de cada um.
- [ ] Handler idempotente; efeitos colaterais externos protegidos por chave de idempotência.
- [ ] Requisito de ordem por identificador decidido; escolhido bloqueante com teto ou não bloqueante.
- [ ] Limite de tentativas, número de níveis e atraso mínimo por nível definidos por dependência, com tempo total de retentativa menor que a janela de utilidade do dado.
- [ ] Destino final e responsável pela análise definidos ([dead letter queue](./09-dead-letter-queue-e-reprocessamento.md)).
- [ ] Prazo de confirmação maior que o tempo máximo de processamento, ou renovação do prazo.
- [ ] Desserialização e validação de esquema tratadas como falha permanente, sem travar a partição.
- [ ] Retentativa em um só ponto da pilha; orçamento global de retentativas definido.
- [ ] Um canal de retentativa por assinante lógico.
- [ ] Métricas e alertas por caminho (principal, níveis, destino final, idade, contagem).

**Ao revisar**

- [ ] Existe caminho em que uma falha faz o consumidor repetir a mesma mensagem sem limite?
- [ ] A devolução à fila conta como entrega falha, ou a contagem é própria?
- [ ] Alguma mensagem pode ser descartada sem registro?
- [ ] Mensagens retentadas perdem a ordem de forma tolerada, ou o requisito de ordem foi violado?
- [ ] O original é preservado intacto ao republicar, e a contagem e a causa vão nos metadados?
- [ ] Dependência indisponível leva a pausa do consumo, e não a uma corrida de retentativas?
- [ ] O tempo máximo de uma mensagem em retentativa respeita a janela de utilidade do dado?
- [ ] Prefetch ou lote grande não descarta várias mensagens saudáveis junto com a venenosa?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Partição parada com atraso crescente e a mesma mensagem nos logs | Mensagem venenosa em retentativa bloqueante: limite de tentativas e destino final; classificar erro permanente |
| Consumidor reinicia em laço, sempre na mesma posição | Falha de desserialização sem tratamento: encaminhar carga bruta ao destino final e avançar |
| Contagem de entregas nunca chega ao limite apesar de laço infinito | Devolução à fila que não incrementa a contagem: usar rejeição que conta ou contagem própria |
| Dependência se recupera e volta a cair logo em seguida | Tempestade de retentativas: atraso por nível, orçamento global, pausar o consumo |
| Carga na dependência desproporcional ao tráfego de entrada | Retentativa em várias camadas: manter em um único ponto |
| Mensagens saudáveis chegam ao destino final | Prazo de confirmação menor que o processamento ou lote grande descartado junto: ajustar prazo, reduzir prefetch |
| Assinante B reprocessa mensagem já tratada por A | Canal de retentativa compartilhado: um canal por assinante |
| Estado recente sobrescrito por mensagem antiga reprocessada | Retentativa não bloqueante sem versão: com estado completo na mensagem, comparar versão ou descartar por expiração; com mudança parcial, redirecionamento ordenado por chave |
| Duplicidade de efeito (cobrança, e-mail) após retentativa | Handler sem idempotência: chave de idempotência |
| Todas as mensagens vão ao destino final de uma vez | Falha sistêmica de dependência classificada como permanente: reclassificar e reprocessar; pausa de consumo |
| Descarte sem rastro após o último nível | Destino final obrigatório, com motivo e origem |
| Canais de retentativa proliferam por tipo de evento | Parametrizar por nível e assinante, com tipo no cabeçalho |

## Exemplo agnóstico

Pseudocódigo de consumidor com escada de retentativa não bloqueante, classificação e contagem própria.

```
CONFIG
  niveis = [ {canal: "retry-1", atraso_min: 10s},
             {canal: "retry-2", atraso_min: 2min},
             {canal: "retry-3", atraso_min: 20min} ]
  max_tentativas = 1 + tamanho(niveis)       # 1 principal + 1 por nível
  destino_final  = "rejeitadas"
  orcamento      = limitador(max_em_retentativa_por_minuto = 500)

funcao consumir(msg, canal_origem):
  # 1. nível atrasado: só processa quando o momento-alvo venceu
  se msg.meta.momento_alvo > agora():
      pausar_consumo_ate(msg.meta.momento_alvo)    # não confirma, não avança
      retornar

  # 2. entrada inválida: permanente, sem retentativa
  tentar:
      dado = desserializar(msg.corpo)
      validar_esquema(dado)
  capturar erro_entrada:
      enviar(destino_final, msg.bruta, motivo="ENTRADA_INVALIDA", detalhe=erro_entrada)
      confirmar(msg); retornar

  # 3. processamento com idempotência: marca e efeito na mesma transação
  tentar:
      transacao:
          se inserir_marca_unica(CONSUMIDOR, chave_idempotencia(dado)):   # violação = duplicata
              processar(dado)                      # efeito local; do externo, só a intenção (tópico 06)
  capturar erro:                                   # transação desfeita: a marca some junto
      classe = classificar(erro)                   # TRANSITORIO | PERMANENTE | AMBIGUO
      tentativa = msg.meta.tentativa ou 1

      se classe == PERMANENTE:
          enviar(destino_final, msg, motivo=nome(erro), tentativas=tentativa)
      senao se disjuntor_aberto(erro.dependencia) ou (tentativa < max_tentativas e nao orcamento.tentar()):
          pausar_consumo(canal_origem)             # retoma quando a sondagem da dependência passar
          devolver_com_atraso(msg)                 # não confirma; meta.tentativa não muda
          retornar
      senao se tentativa >= max_tentativas:
          enviar(destino_final, msg, motivo="TENTATIVAS_ESGOTADAS", tentativas=tentativa)
      senao:
          nivel = niveis[tentativa - 1]
          enviar(nivel.canal, msg.original_intacta,
                 meta = { tentativa: tentativa + 1,
                          primeira_falha: msg.meta.primeira_falha ou agora(),
                          ultima_causa: nome(erro),
                          momento_alvo: agora() + nivel.atraso_min })
  confirmar(msg)       # só depois do commit ou da publicação bem-sucedida: sucesso = estado conclusivo
```

Observações do exemplo: a confirmação do original só ocorre depois de a publicação no próximo canal ser durável; se a publicação falhar, o consumidor não confirma e a mensagem é reentregue (por isso o handler é idempotente). Dependência fora do ar ou orçamento esgotado pausam o canal e deixam as mensagens na origem: nada vai ao destino final por falha que não é da mensagem. Quem decide que a dependência caiu é o disjuntor, alimentado por todas as mensagens e pela sondagem, e não o erro desta: a mensagem que falha sozinha com a dependência saudável conta tentativa e esgota. Se o intermediário também limita entregas, essa devolução não pode contar no limite dele. Para ordem por chave, acrescente antes do passo 3: `se chave_em_retentativa(dado.chave) então enviar ao nível 1 sem processar`, e a conclusão da retentativa emite o aviso que remove a marca.

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrões Invalid Message Channel e Dead Letter Channel (capítulo Messaging Channels) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/InvalidMessageChannel.html e https://www.enterpriseintegrationpatterns.com/patterns/messaging/DeadLetterChannel.html — embasa: destino para mensagem não processável, desistência após contagem de recebimentos e preservação em vez de descarte (excertos oficiais do livro; texto completo do livro não aberto)
- Michael Nygard, *Release It!*, capítulos sobre padrões de estabilidade (Timeouts, Circuit Breaker) e antipadrões de amplificação (não aberto: citado por conhecimento consolidado) — embasa: retentativa não pode amplificar a falha de uma dependência; confirmado pela fonte aberta da AWS abaixo
- Gwen Shapira, Todd Palino, Rajini Sivaram e Krit Petty, *Kafka: The Definitive Guide*, capítulos sobre consumidores e confirmação de posição (não aberto: citado por conhecimento consolidado) — embasa: o consumidor só avança ao confirmar a posição, logo a falha persistente bloqueia a partição; confirmado pelo blog da Uber abaixo

**Artigos/papers**

- Sem artigo acadêmico aberto para este tópico.

**Blogs**

- Uber Engineering, *Building Reliable Reprocessing and Dead Letter Queues with Apache Kafka* — https://www.uber.com/blog/reliable-reprocessing/ — embasa: bloqueio na cabeça da fila, redefinição de sucesso, escada de retentativa com atraso por nível, isolamento por consumidor, separação de erro transitório e permanente, perda de ordem
- Confluent, *Error Handling Patterns for Apache Kafka Applications* — https://www.confluent.io/blog/error-handling-patterns-in-kafka/ — embasa: parar no erro × destino de rejeitadas × tópico de retentativa × redirecionamento ordenado por chave; efeito de cada padrão na ordem
- AWS Builders' Library, *Timeouts, retries, and backoff with jitter* — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: multiplicação de retentativas entre camadas, retentativa em um só ponto, limites e orçamento, quando não retentar, idempotência

**Sites/guias de referência**

- Documentação do RabbitMQ, *Quorum Queues* (seção Poison Message Handling) — https://www.rabbitmq.com/docs/quorum-queues — embasa: contagem de entregas e limite, diferença entre devolução que conta e que não conta como falha, destino ao exceder o limite, risco de lote com prefetch, recomendação de retentativa atrasada
