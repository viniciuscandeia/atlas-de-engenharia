---
assunto: sistemas-distribuidos-e-consistencia
topico: saga
resumo: Saga troca atomicidade e isolamento por uma sequência de transações locais com compensação, exigindo desenho explícito de passos, compensações e contramedidas de isolamento.
quando_ler: ao projetar uma transação de negócio que atravessa serviços com bancos próprios, ao decidir como desfazer efeitos parciais, ou ao investigar anomalias e sagas presas
relacionados: [sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes, mensageria-e-processamento-assincrono, resiliencia-e-tolerancia-a-falhas]
---
# Saga como padrão de consistência

## Conceitos

**Definição.** Saga é uma transação de negócio composta por uma sequência de transações locais T1..Tn. Cada Ti é atômica, isolada e durável dentro de um único participante e **comita de verdade** ao terminar. Não existe transação global: nenhum participante segura trava enquanto os outros trabalham. Isso é o oposto do commit atômico ([13](./13-commit-atomico-e-transacoes-distribuidas.md)), que mantém a atomicidade com travas e coordenação bloqueante.

**Garantia oferecida.** Uma saga garante **atomicidade eventual no nível de negócio**: ou todos os passos executam (T1..Tn), ou os passos executados são anulados por compensações em ordem inversa (T1..Tj, Cj..C1). Ela **não** garante isolamento: estados intermediários ficam visíveis a leitores e a outras sagas. Resumo: uma saga é ACD (atomicidade eventual, consistência por invariantes de negócio, durabilidade), sem o I.

**Compensação (Ci).** Transação de negócio que anula semanticamente o efeito de Ti. Não é rollback: Ti já comitou, foi observada e pode ter disparado efeitos externos. A compensação cria um novo fato ("pedido cancelado", "crédito estornado"), não apaga o antigo.

**Classificação dos passos.**

- **Compensável**: tem Ci e pode ser desfeito. Vem antes do ponto sem volta.
- **Pivô**: o ponto sem volta. Se ele comita, a saga vai até o fim; se falha, a saga volta. Pode ser o último passo compensável, o primeiro reexecutável ou um passo que não é nenhum dos dois.
- **Reexecutável** (retriable): vem depois do pivô, é idempotente e repetido até ter sucesso. Não precisa de compensação, mas **não pode falhar por regra de negócio**.

Estrutura válida: `[compensáveis*] → pivô → [reexecutáveis*]`.

**Recuperação.**

- **Para trás (backward)**: executa compensações até o estado inicial. Usada quando um passo falha por regra de negócio antes do pivô.
- **Para frente (forward)**: reexecuta o passo falho até ter sucesso (ou escolhe alternativa aceitável). Usada para falhas transitórias de infraestrutura e para passos depois do pivô.
- Falha de infraestrutura leva a retentativa. Falha de regra de negócio leva a compensação.

**Anomalias por falta de isolamento.**

- **Atualização perdida**: uma saga sobrescreve, sem ler, a mudança feita por outra.
- **Leitura suja**: uma saga lê dado intermediário de outra, que depois é compensado.
- **Leitura não repetível (fuzzy)**: dois passos da mesma saga leem o mesmo dado e veem valores diferentes.

**Coordenação sob a ótica de consistência.** Coreografia (cada participante reage a eventos) e orquestração (um coordenador envia comandos e guarda o estado da saga) não mudam as garantias; mudam onde o estado da saga vive. Na coreografia o estado está espalhado, o que dificulta observar o progresso e raciocinar sobre ordem de compensação. Na orquestração o estado é explícito e consultável, ao custo de um componente a mais que precisa ser durável. O estilo de interação em si é tratado em [arquitetura-e-estilos](../arquitetura-e-estilos/) e em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/); motores de execução durável e máquinas de estado explícitas ficam em [concorrencia-e-estado](../concorrencia-e-estado/) e [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/). Aqui só importa o que afeta consistência.

**Fronteira do tópico.** Não cobre: commit em duas fases ([13](./13-commit-atomico-e-transacoes-distribuidas.md)); a atomicidade entre atualizar o banco e publicar a mensagem ([14](./14-escrita-dupla-e-outbox.md)); a semântica de entrega ([18](./18-ilusao-do-exactly-once.md)); reserva e reconciliação como técnica geral ([16](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)).

## Regras

1. **DEVE** usar saga somente quando a operação cruza fronteiras de dados que não podem compartilhar uma transação local e a consistência eventual é aceitável ao negócio. Porque: saga custa compensações, contramedidas e observabilidade; se um único participante pode ser dono de todos os dados, uma transação local resolve.
2. **DEVE** declarar, para cada passo, se é compensável, pivô ou reexecutável, e validar a estrutura `[compensáveis*] → pivô → [reexecutáveis*]`. Porque: sem classificação ninguém sabe o que fazer quando um passo falha.
3. **DEVE** escrever uma compensação para todo passo compensável que é seguido por algum passo que pode falhar por regra de negócio. Passo seguido apenas de passos que não falham por negócio não precisa dela. Porque: compensação só existe para voltar de falha de negócio.
4. **DEVE** tornar toda ação de saga idempotente (passos, compensações e passos reexecutáveis), com chave de idempotência derivada do identificador da saga e do passo. Porque: entrega e retentativa duplicam comandos, e compensação duplicada sem idempotência estorna duas vezes.
5. **DEVE** garantir que passos pós-pivô não falhem por regra de negócio: todas as validações e reservas ficam antes do pivô. Porque: após o pivô não há caminho de volta, e falha lá deixa a saga presa.
6. **DEVE** tornar a compensação **sempre aplicável**: ela precisa funcionar mesmo se o passo original nunca chegou a ser executado, ou executou e a resposta se perdeu, e se o estado do participante mudou depois. Porque: compensação pode chegar antes do comando original (reordenação) ou sem confirmação dele.
7. **DEVE** persistir o estado da saga (passo atual, direção, resultados) de forma atômica com o envio do próximo comando ou evento, usando o padrão de [14](./14-escrita-dupla-e-outbox.md). Porque: sem isso um crash entre "comitei" e "avisei" cria saga presa ou passo órfão.
8. **DEVE** modelar estados intermediários como estados de negócio explícitos (por exemplo `PENDENTE`, `RESERVADO`, `CONFIRMADO`, `CANCELADO`), nunca como flags implícitas. Porque: o estado intermediário é visível e precisa ter significado e regras de leitura definidos.
9. **DEVE** escolher, por anomalia relevante, uma contramedida de isolamento e registrar a escolha. Porque: o padrão deixa as anomalias abertas por construção; ignorá-las é decisão implícita de aceitá-las.
10. **DEVE** tratar a falha da compensação como caso de primeira classe: repetir com recuo exponencial, limitar tentativas, e ao esgotar levar a saga a um estado terminal "exige intervenção" visível, com alerta. Porque: compensação parcial pode deixar o cliente pior do que antes, e falha silenciosa mantém o estado que a saga queria evitar.
11. **DEVE** executar as compensações na ordem inversa de dependência e parar no primeiro passo que não puder ser compensado, em vez de continuar com os anteriores. Porque: compensar o passo N-1 sem ter compensado o N pode quebrar invariantes que N dependia de N-1.
12. **DEVERIA** ordenar os passos de modo que os de maior risco de falha de negócio e os que não têm compensação boa fiquem antes; passos irreversíveis ou com efeito externo visível ficam por último (como pivô) ou depois dele. Porque: cada passo antecipado que falha evita todas as compensações dos passos já feitos.
13. **DEVERIA** substituir efeitos irreversíveis por versões em duas etapas (reservar e confirmar, autorizar e capturar, marcar e efetivar), de modo que o passo reversível vem antes do pivô e a confirmação é reexecutável. Porque: transforma "não dá para desfazer" em "cancelar uma reserva".
14. **DEVERIA** definir um prazo (expiração) para todo estado tentativo e para a saga inteira, com compensação automática ao expirar. Porque: sem prazo, uma reserva de saga abandonada bloqueia o recurso para sempre.
15. **DEVERIA** correlacionar tudo por um identificador de saga (logs, métricas, eventos, tabelas) e expor consulta de estado (passo atual, direção, tentativas, idade). Porque: sem isso a saga travada só é descoberta por reclamação de usuário.
16. **DEVERIA** devolver ao cliente uma resposta coerente com o caráter assíncrono: aceito com identificador e consulta de estado, notificação ao final, ou resposta síncrona apenas ao concluir quando a latência for curta. Porque: o estado "em andamento" é parte do contrato.
17. **EVITAR** compensação que depende de leitura do estado atual para decidir o valor a desfazer. Porque: o estado pode ter mudado por outra saga; a compensação deve usar os dados capturados no passo original.
18. **EVITAR** sagas encadeadas que se compensam em cascata entre muitos participantes. Porque: a superfície de falha parcial cresce combinatoriamente; prefira reduzir o número de participantes.
19. **EVITAR** usar saga onde a invariante é rígida e a anomalia custa caro (dinheiro real, estoque físico final). Porque: ali vale reserva por valor ou transação distribuída para a parte de alto risco; veja [23](./23-escolha-de-garantias-e-antipadroes.md) e [16](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Todos os dados cabem em um participante | Transação local | Considere saga |
| Dados em vários participantes e consistência eventual é aceitável | Saga | Commit atômico ([13](./13-commit-atomico-e-transacoes-distribuidas.md)) só para o trecho de alto risco |
| Falha por regra de negócio antes do pivô | Recuperação para trás (compensar) | Falha transitória: retentar para frente |
| Passo depois do pivô falha | Retentar até ter sucesso (idempotente); se for falha permanente, escalar a humano | Nunca compensar por baixo do pivô |
| Efeito não se desfaz de verdade (e-mail, notificação, cobrança capturada) | Mover para o fim como pivô ou reexecutável; trocar por versão em duas etapas; senão, compensação semântica (pedido de desculpas, estorno, correção) | Se nada serve, não use saga para esse efeito |
| Existe alternativa aceitável ao passo que falhou (item equivalente) | Recuperação para frente com substituto e registro da divergência | Compensar |
| Outra saga pode alterar o mesmo registro enquanto a saga o mantém em estado intermediário | Bloqueio semântico (estado "pendente" que outras sagas respeitam) | Aceitar a anomalia e documentar |
| As operações concorrentes podem ser aplicadas em qualquer ordem | Atualizações comutativas (somar/subtrair delta, não gravar valor absoluto) | Bloqueio semântico ou releitura de valor |
| A saga decide com base em dado que outra saga pode compensar | Visão pessimista: ordenar para que o dado só mude em passo reexecutável, ou esconder a mudança até confirmar | Releitura de valor antes de agir |
| A saga lê um valor no início e age sobre ele no fim | Releitura de valor (compare e troque: verifica se mudou antes de gravar, aborta e reinicia se mudou) | Bloqueio semântico |
| Operações chegam fora de ordem (compensação antes do comando) | Registro de versão: guardar o log das operações por registro e reordenar, ou registrar "cancelamento antecipado" | Rejeitar fora de ordem e reentregar |
| O risco por operação varia muito | Concorrência por valor: saga para valores baixos, mecanismo mais forte (reserva, transação distribuída) para altos | Uma só política |
| Poucos passos, poucos participantes, baixa mudança | Coreografia aceitável | Orquestração, para ter estado único e visível |
| Muitos passos, regras de compensação complexas, necessidade de observar progresso | Orquestração com estado persistente | Coreografia com identificador de correlação e visão agregada |
| Compensação esgotou as tentativas | Estado terminal "exige intervenção", fila durável de casos, ações seguras pré-calculadas | Nunca descartar |

> Nota (posição minoritária): parte da literatura (e da prática em plataformas de execução durável) propõe que, quando há motor durável, a compensação seja só código sequencial com retentativa automática, dispensando uma máquina de estados explícita da saga. O resultado de consistência é o mesmo; o que muda é onde o estado é guardado. Também há quem trate o bloqueio semântico como "ACID de aplicação" e outros como mera aproximação, já que ele não impede leituras sujas por quem o ignora.

> Nota (divergência de terminologia): o conjunto de contramedidas e a classificação em compensável, pivô e reexecutável vêm de uma fonte dominante na literatura de microsserviços. O artigo original de 1987 trata de transações longas num único banco e fala de recuperação para trás e para frente e de pontos de salvamento, sem a nomenclatura de pivô. Use os dois vocabulários como equivalentes.

## Checklist

**Ao planejar**

- [ ] A operação realmente cruza fronteiras de dados e tolera consistência eventual.
- [ ] Cada passo está classificado (compensável, pivô, reexecutável) e a estrutura é válida.
- [ ] O pivô está definido e tudo que pode falhar por negócio vem antes dele.
- [ ] Cada compensação existe, é idempotente, sempre aplicável e usa dados capturados no passo original.
- [ ] Efeitos irreversíveis estão no fim ou convertidos em duas etapas.
- [ ] Estados intermediários têm nome de negócio, regras de leitura e prazo de expiração.
- [ ] Anomalias possíveis (atualização perdida, leitura suja, leitura não repetível) foram listadas, cada uma com contramedida ou aceitação explícita.
- [ ] O estado da saga é persistido atomicamente com o envio da próxima mensagem.
- [ ] Existe política para falha de compensação: tentativas, recuo, estado terminal, quem recebe o alerta.
- [ ] Existe consulta de estado e identificador de correlação.
- [ ] Contrato com o cliente cobre o estado "em andamento".

**Ao revisar**

- [ ] Nenhum passo pós-pivô pode falhar por regra de negócio.
- [ ] Duplicar qualquer comando ou compensação não duplica o efeito.
- [ ] Compensação chegando antes do comando original não deixa o efeito ativo depois.
- [ ] Um leitor concorrente nunca consegue agir sobre estado intermediário como se fosse final (a menos que documentado).
- [ ] Duas sagas sobre o mesmo registro não perdem atualização.
- [ ] Existe alerta para saga mais velha que o limite, em estado terminal de intervenção ou com compensação falhando.
- [ ] Testes cobrem falha em cada passo, falha na compensação, duplicação, reordenação e expiração.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Compensação implementada como "apagar a linha" ou "voltar o valor antigo" | Gravar novo fato semântico (cancelamento, estorno) usando dados do passo original |
| Compensação sem idempotência (estorno em dobro após retentativa) | Chave de idempotência por saga e passo; compensar é "garantir estado cancelado", não "subtrair" |
| Compensação que falha sem alerta e sem retentativa | Retentativa com limite, estado terminal visível e fila de intervenção |
| Passo após o pivô valida regra de negócio e pode recusar | Mover a validação para antes do pivô ou transformar em reserva |
| Saga sem pivô definido: tudo "tenta voltar" até o fim | Identificar o ponto sem volta e separar recuperação para trás de para frente |
| E-mail ou cobrança irreversível no meio da saga | Mover para o fim; autorizar antes e capturar depois; enviar só após confirmar |
| Recurso fica "pendente" para sempre | Prazo para estados tentativos com compensação automática |
| Registro mudado por duas sagas sem proteção; atualização perdida | Bloqueio semântico, delta comutativo ou releitura de valor |
| Tela mostra "aprovado" para pedido que ainda pode ser compensado | Mostrar estado intermediário, ou esconder até o pivô (visão pessimista) |
| Estado da saga só existe espalhado em eventos de vários serviços, ninguém sabe onde ela está | Identificador de correlação, projeção de progresso ou orquestrador com estado persistente |
| Orquestrador mantém estado só em memória | Persistir estado e próximo comando atomicamente |
| Compensação executada em paralelo, sem ordem | Ordem inversa de dependência, com parada no primeiro erro |
| Saga usada para tudo, inclusive onde uma transação local bastaria | Reduzir fronteiras de serviço ou usar transação local |
| Dois participantes se esperam em ciclo (dependência cíclica de comandos) | Redesenhar o fluxo; orquestrador único evita o ciclo |

## Exemplo agnóstico

Saga "criar pedido": criar pedido pendente, reservar crédito, reservar estoque, autorizar pagamento (pivô), capturar pagamento, aprovar pedido.

```
saga CriarPedido(pedido_id):
  passos:
    1. criarPedidoPendente        compensável   C1: marcarPedidoCancelado
    2. reservarCredito            compensável   C2: liberarReservaCredito
    3. reservarEstoque            compensável   C3: liberarReservaEstoque
    4. autorizarPagamento         PIVÔ          (recusado: volta; autorizado: só avança;
                                                 sem resposta: repete com a mesma chave até saber)
    5. capturarPagamento          reexecutável  (idempotente por pedido_id)
    6. aprovarPedido              reexecutável  (nunca recusa por negócio)

estado_saga(saga_id, pedido_id, passo, direção ∈ {frente, trás, intervenção}, compensar_de, tentativas, prazo)

executar(saga):
  enquanto saga.passo ≤ 6 e saga.direção == frente:
    se prazo expirou e saga.passo < pivô: voltar(saga, saga.passo); sair   # o passo atual pode ter executado
    r = enviarComando(saga.passo, chave = saga_id + ":" + saga.passo)      # idempotente
    se r == ok:             avançar(saga)                # persiste com a próxima mensagem; zera tentativas
    se r == recusa_negócio: se saga.passo ≤ pivô: voltar(saga, saga.passo - 1)   # recusa confirmada: nada a desfazer nele
                            senão: escalar(saga)         # não deveria ocorrer
    se r == transitório ou sem resposta:                 # resultado desconhecido
      se tentativas ≤ limite:       reagendar com recuo
      senão se saga.passo < pivô:   voltar(saga, saga.passo)
      senão:                        alerta; continuar repetindo ou consultando  # nunca volta sem saber do pivô

voltar(saga, de):                                        # uma transação local, com a próxima mensagem
  saga.direção = trás; saga.compensar_de = de

compensar(saga):
  enquanto saga.compensar_de ≥ 1:
    i = saga.compensar_de
    r = enviarComando(Ci, chave = saga_id + ":C" + i)
    se r == ok: saga.compensar_de = i - 1; persistir      # queda aqui repete Ci, que é idempotente
    senão, após o limite de tentativas:
      saga.direção = intervenção; alerta; parar           # não compensa i-1 sem i

# No participante, Ci vale mesmo que Ti não tenha executado: grava "cancelado" para a chave de Ti
# na mesma transação, e um Ti atrasado que encontre essa marca é recusado sem efeito.

# Contramedidas
# - bloqueio semântico: pedido em PENDENTE não aceita cancelar nem alterar; cancelar pedido PENDENTE responde "tente depois"
# - delta comutativo: crédito reservado é incremento/decremento do saldo, nunca gravação do saldo calculado
# - releitura de valor: antes de autorizarPagamento (pivô), relê a versão do pedido; se mudou, volta e reinicia
# - visão pessimista: o saldo exibido ao usuário só reflete reservas após a confirmação
```

Cenários de falha esperados: recusa de estoque no passo 3 leva a compensar 2 e 1; pagamento recusado no passo 4 leva a compensar 3, 2 e 1; prazo esgotado com o passo 3 sem resposta leva a compensar 3, 2 e 1; falha de rede no passo 5 leva a retentar até ter sucesso; compensação C2 que falha repetidamente leva à intervenção com C1 intocado e alerta.

## Referências

**Livros**

- Chris Richardson, *Microservices Patterns*, cap. 4 (Managing transactions with sagas), seção 4.3 "Handling the lack of isolation" — https://livebook.manning.com/book/microservices-patterns/chapter-4/143 — embasa: existência e organização do capítulo (página aberta mostra só introdução e títulos de seção); o conteúdo de compensável/pivô/reexecutável e das contramedidas (bloqueio semântico, atualizações comutativas, visão pessimista, releitura de valor, registro de versão, concorrência por valor) é citado por conhecimento consolidado (não aberto: citado por conhecimento consolidado, cap. 4), confirmado na página de padrão do guia de arquitetura da Microsoft (abaixo).
- Chris Richardson, *Microservices Patterns*, cap. 4 — https://microservices.io/patterns/data/saga.html — embasa: definição, coreografia e orquestração, desvantagens (sem rollback automático, sem isolamento, atomicidade entre banco e mensagem, resposta ao cliente); a página remete ao livro e é o resumo do próprio autor.

**Artigos/papers**

- Hector Garcia-Molina e Kenneth Salem, *Sagas* (SIGMOD 1987) — (não aberto: citado por conhecimento consolidado; o PDF em https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf foi acessado mas é uma digitalização sem texto extraível) — embasa: definição T1..Tn com C1..Cn-1, execução completa ou prefixo com compensações em ordem inversa, recuperação para trás e para frente; regra confirmada pelas demais fontes abertas.
- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion* (CIDR 2007) — https://www.ics.uci.edu/~cs223/papers/cidr07p15.pdf — embasa: mensageria at-least-once e necessidade de idempotência, operações tentativas com confirmação ou cancelamento, incerteza gerida pela semântica de negócio, atividades por entidade.

**Blogs**

- Chris Richardson, *Developing sagas (part 1)* — https://microservices.io/post/microservices/2019/07/09/developing-sagas-part-1.html — embasa: exemplo de saga com compensação, anomalia de cancelamento versus aprovação e bloqueio semântico por estado pendente.
- Bernd Ruecker, *Lost in Transaction* (slides) — https://www.slideshare.net/slideshow/2019-lost-in-transaction/141068610 — embasa: agregados como fronteira de consistência, retentativa com estado, idempotência, orquestração versus coreografia e perda de visão do fluxo.
- Gabriel Anhaia, *Saga compensation: when undo is impossible* — https://dev.to/gabrielanhaia/saga-compensation-when-undo-is-impossible-3-patterns-and-the-audit-trail-3c91 — embasa: recuperação para frente com substituto, autorizar antes de capturar, fila de reconciliação, compensação parcial pior que nenhuma, parar no passo que falha, trilha de auditoria.

**Sites/guias de referência**

- Microsoft, *Saga design pattern* (Azure Architecture Center) — https://learn.microsoft.com/en-us/azure/architecture/patterns/saga — embasa: compensável/pivô/reexecutável, anomalias (atualização perdida, leitura suja, leitura não repetível) e as seis contramedidas, considerações sobre compensação que falha e monitoramento.
- AWS, *Saga patterns* (Prescriptive Guidance) — https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-patterns.html — embasa: princípios de continuação (para frente) e compensação (para trás), falha de plataforma versus falha de aplicação, quando preferir coreografia ou orquestração.
