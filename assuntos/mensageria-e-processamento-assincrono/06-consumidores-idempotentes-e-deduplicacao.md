---
assunto: mensageria-e-processamento-assincrono
topico: consumidores-idempotentes-e-deduplicacao
resumo: "Como o consumidor tolera a mesma mensagem mais de uma vez: escolha da chave de deduplicação, registro de processadas gravado na mesma transação do efeito, janela de retenção, corridas entre entregas e efeitos externos."
quando_ler: "ao escrever ou revisar um consumidor de mensagens com entrega ao-menos-uma-vez, ao decidir a chave de deduplicação ou ao lidar com efeito colateral externo dentro de um handler"
relacionados: [mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/05-publicacao-confiavel-e-durabilidade-de-mensagens, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, apis-e-contratos, banco-de-dados/12-transacoes-e-niveis-de-isolamento, sistemas-distribuidos-e-consistencia]
---
# Consumidores idempotentes e deduplicação

## Conceitos

**Por que o consumidor recebe duplicatas.** Com confirmação posterior ao processamento, o intermediário reentrega até receber a confirmação. O consumidor pode efetivar o efeito e cair antes de confirmar, ou a confirmação pode se perder na rede, ou o prazo de invisibilidade/processamento pode expirar com o handler ainda vivo. Em todos os casos a mensagem chega de novo. Detalhes das semânticas em [04](./04-semanticas-de-entrega-e-confirmacao.md). Duplicata também nasce no produtor (reenvio após timeout, publicação repetida) e em reprocessamento deliberado ([09](./09-dead-letter-queue-e-reprocessamento.md)). Logo, duplicata é condição normal de operação, não exceção.

**Consumidor idempotente.** O resultado de processar a mesma mensagem N vezes é igual ao de processá-la uma vez. O conceito geral de idempotência está em `sistemas-distribuidos-e-consistencia` e `apis-e-contratos` (chaves de idempotência em HTTP); aqui só interessa a aplicação ao consumo de mensagens.

**Duas famílias de solução.**

1. **Semântica idempotente:** o efeito é naturalmente repetível (atribuir valor absoluto, upsert por chave de negócio, apagar por identificador, transição de estado condicionada ao estado atual).
2. **Deduplicação explícita:** o consumidor lembra quais mensagens já processou e descarta repetições.

**Operação relativa × absoluta.** "Definir saldo = X" é idempotente. "Subtrair V do saldo" não é: cada repetição corrompe o dado. Operações relativas exigem deduplicação ou conversão para absolutas/versionadas.

**Escrita condicional e por versão.** O efeito só é aplicado se uma condição sobre o estado atual vale, avaliada atomicamente com a escrita (comparar versão esperada, ou comparar o maior identificador monotônico já visto para aquela entidade). Uma repetição encontra a condição falsa e vira no-op.

**Registro de mensagens processadas (caixa de entrada).** Tabela (ou campo) com a chave de deduplicação já efetivada. O registro e o efeito são gravados na mesma unidade atômica. Se o registro for gravado separadamente do efeito, existe uma janela em que ou o efeito acontece sem marca (duplicata futura reexecuta) ou a marca existe sem efeito (mensagem perdida).

**Identificador de mensagem × identificador de negócio.**

- *De mensagem:* gerado pelo produtor ao criar o envelope, estável entre reenvios da mesma mensagem lógica. Detecta "a mesma entrega repetida". Não detecta duas mensagens distintas que expressam a mesma intenção.
- *De negócio / de operação:* identifica a intenção (pedido 123 confirmado, transferência T). Detecta duplicidade semântica mesmo se o produtor emitir duas mensagens. Exige que a chave exista no domínio e seja estável.
- *Por conteúdo (hash do corpo):* só serve quando duas mensagens com o mesmo corpo significam, de fato, a mesma coisa. Falha quando mensagens legitimamente idênticas se repetem (duas compras iguais).

**Quem gera.** Sempre o originador da intenção, antes da primeira tentativa de envio, e reutiliza o mesmo valor em toda retentativa. Identificador gerado pelo intermediário no momento da entrega muda a cada reentrega e é inútil para deduplicar. Identificador gerado por um nó intermediário só protege a partir dele.

**Deduplicação do intermediário.** Alguns intermediários descartam publicações repetidas com o mesmo identificador dentro de uma janela curta. Isso reduz duplicatas na entrada da fila. Limites: cobre só a publicação (não a reentrega ao consumidor após falha de confirmação), a janela é finita e curta, o escopo é por fila/partição/produtor, e nada sabe sobre o efeito do consumidor. Não substitui a deduplicação no consumidor (argumento ponta a ponta: só quem aplica o efeito sabe se ele foi aplicado).

**Janela de retenção.** O registro não pode crescer sem limite. Mantém-se pelo tempo máximo em que uma cópia da mesma mensagem ainda pode chegar (maior atraso de reentrega, tempo máximo de retenção na fila, tempo máximo de reprocessamento permitido) mais margem. Depois da janela, uma duplicata tardia é tratada como nova: a janela é uma decisão de risco explícita.

**Efeitos externos.** Chamada a sistema que não participa da transação local (e-mail, pagamento, outro serviço) não pode ser desfeita junto com o rollback nem marcada atomicamente. A solução é propagar uma chave de idempotência ao sistema externo, ou registrar a intenção localmente e executar o efeito por um processo separado que ele próprio seja idempotente.

## Regras

1. **DEVE** assumir entrega duplicada em todo consumidor de entrega ao-menos-uma-vez e projetar o handler para ser seguro sob repetição. Porque: duplicata decorre de falha de confirmação, não de bug evitável.
2. **DEVE** preferir semântica naturalmente idempotente (valor absoluto, upsert por chave de negócio, transição de estado condicionada) antes de adicionar tabela de deduplicação. Porque: menos estado, menos janela de erro, nada a expirar.
3. **DEVE** gravar a marca de processamento e o efeito na mesma transação atômica local. Porque: gravá-los em passos separados cria perda ou reexecução em caso de falha entre os passos.
4. **DEVE** garantir unicidade da chave de deduplicação por restrição do armazenamento (chave única/primária), nunca por "consultar e depois inserir". Porque: duas entregas simultâneas passam juntas pela consulta e ambas aplicam o efeito.
5. **DEVE** escopar a chave por consumidor lógico (grupo/assinante) quando a mesma mensagem é entregue a vários consumidores independentes: chave composta (consumidor, identificador). Porque: sem escopo, o primeiro consumidor a processar faz os demais descartarem a mensagem.
6. **DEVE** usar como chave um identificador gerado pelo originador antes do primeiro envio e preservado em toda reentrega e reprocessamento. Porque: identificador atribuído na entrega ou no reenvio muda e não deduplica.
7. **DEVE** confirmar a mensagem também quando a duplicata é detectada. Porque: sem confirmação, o intermediário reentrega indefinidamente e a mensagem vira venenosa ([08](./08-retentativas-no-consumidor-e-mensagens-venenosas.md)).
8. **DEVE** definir e documentar a janela de retenção do registro com base no maior atraso possível de duplicata (retenção da fila, reprocessamento, reenvio do produtor) e garantir que o registro dure ao menos isso. Porque: expirar antes da última cópia possível reabre a porta à duplicata.
9. **DEVE** tratar a resposta a uma duplicata como sucesso equivalente ao original (descartar e confirmar, ou reproduzir o resultado), não como erro. Porque: tratar como falha dispara retentativas e DLQ por algo que já deu certo.
10. **DEVE** propagar uma chave de idempotência determinística (derivada da chave de deduplicação da mensagem) a todo efeito externo que a suporte, e contar com ela só durante o prazo em que o sistema externo guarda a chave. Para cópia que possa chegar depois (reinjeção da fila morta, replay), **DEVE** guardar localmente o efeito concluído com o identificador externo, por prazo ao menos igual ao da regra 8, e consultá-lo antes de chamar. Porque: o sistema externo é o único que pode recusar o segundo efeito, e deixa de recusá-lo quando esquece a chave.
11. **DEVERIA** preferir chave de negócio quando a intenção é única no domínio e existe no payload; usar identificador de mensagem quando a mesma intenção pode legitimamente ocorrer várias vezes. Porque: a chave deve ter a mesma granularidade da intenção que não pode repetir.
12. **DEVERIA** usar escrita condicional por versão ou por maior identificador monotônico por entidade (este, só quando a mensagem traz o estado completo ou a entrega não pula nenhuma) quando o armazenamento não oferece transação multi-registro. Porque: verificação e efeito viram uma única operação atômica sem tabela auxiliar.
13. **DEVERIA** armazenar junto da chave um resumo do payload (ou o resultado) quando a repetição com chave igual e conteúdo diferente deve ser detectada. Porque: mesma chave com conteúdo diferente é erro de produtor, não duplicata.
14. **DEVERIA** limpar o registro por processo em lote, por partição de tempo (descartar partições antigas) ou por TTL do armazenamento. Porque: remoção linha a linha em tabela quente gera contenção e inchaço.
15. **DEVERIA** medir a taxa de duplicatas detectadas e alertar em variação. Porque: aumento súbito indica problema de confirmação, prazo de processamento curto demais ou produtor reenviando.
16. **EVITAR** deduplicar apenas por conteúdo (hash do corpo) quando mensagens idênticas podem ser legítimas. Porque: descarta operações reais.
17. **EVITAR** confiar apenas na deduplicação do intermediário. Porque: ela cobre só a publicação, numa janela curta, e não impede reentrega ao consumidor.
18. **EVITAR** gravar a marca "processada" antes do efeito, em transação separada. Porque: queda entre as duas gravações perde a mensagem para sempre.
19. **EVITAR** gravar o efeito antes da marca, em transações separadas, sem tornar o efeito idempotente. Porque: queda entre elas deixa o efeito aplicado sem marca e a reentrega o repete.
20. **EVITAR** segurar transação aberta ou lock do registro durante chamada externa lenta. Porque: prende conexões e bloqueia entregas concorrentes da mesma chave por todo o tempo da chamada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O efeito é atribuir valor absoluto, upsert por chave de negócio ou apagar por id | Nenhum registro de deduplicação: a semântica já é idempotente | Aplicar uma das linhas abaixo |
| O efeito é relativo (incrementar, subtrair, anexar) e há banco com transação multi-registro | Tabela de mensagens processadas com chave única, inserida na mesma transação do efeito | Escrita condicional por versão ou por maior id por entidade |
| Armazenamento sem transação multi-registro (só operação atômica por item) | Guardar o conjunto de ids processados ou o maior id visto dentro do próprio item alterado, com atualização condicional | Mover o estado para armazenamento transacional |
| Mensagens de uma mesma entidade chegam com identificador monotônico e em ordem por entidade, e nenhuma é ultrapassada (por exemplo, enquanto está na fila morta) | Guardar maior id por entidade e rejeitar id menor ou igual | Conjunto de ids ou tabela de processadas (não depende de ordem) |
| Há muitos produtores por entidade ou ids não monotônicos | Tabela/conjunto de ids de mensagem | Não usar "maior id visto": descartaria mensagens válidas fora de ordem |
| A intenção é única no domínio (pedido, pagamento, transferência) | Chave de negócio como chave de deduplicação | Identificador de mensagem gerado pelo produtor |
| Vários consumidores independentes recebem a mesma mensagem | Chave composta (consumidor, id) | Chave simples só se há um único consumidor lógico |
| Entregas simultâneas da mesma mensagem a instâncias diferentes | Restrição de unicidade na transação; quem perde a inserção descarta e confirma | Particionar por chave para serializar o processamento ([07](./07-particionamento-ordem-e-grupos-de-consumidores.md)) como reforço, nunca como único mecanismo |
| O efeito é chamada externa com suporte a chave de idempotência | Enviar chave derivada do id da mensagem em toda tentativa; registro local do efeito concluído para cópias que cheguem depois de o externo esquecer a chave | Registro local de intenção + executor idempotente separado |
| O efeito externo não é idempotente e não aceita chave | Estados "iniciado/concluído" locais, consulta ao externo antes de repetir, e compensação ou revisão manual para o resultado incerto | Trocar o sistema externo ou aceitar e documentar o risco de efeito duplicado |
| Intermediário oferece deduplicação de publicação | Usar como redução de ruído, mantendo a deduplicação do consumidor | Deduplicação só no consumidor |
| Mensagens podem ser reprocessadas depois do prazo normal (replay, DLQ) | Janela do registro ≥ prazo de replay, ou replay com identificador novo e semântica idempotente | Replay só com registro correspondente preservado |
| Volume alto de mensagens | Particionar a tabela por tempo e descartar partições expiradas | Remoção em lote por intervalo de chaves, fora do horário de pico |

> Nota (posição minoritária): parte da literatura trata a tabela de processadas como inevitável para qualquer consumidor com efeito relativo e a coloca como padrão; a posição dominante, adotada aqui, é preferir semântica idempotente quando possível e reservar a tabela para efeitos que não podem ser reescritos como absolutos ou condicionais. Outra corrente defende chave por conteúdo para simplicidade; só é seguro quando conteúdo idêntico implica intenção idêntica.

> Nota (posição minoritária): alguns intermediários anunciam "exatamente uma vez" de ponta a ponta. A garantia vale dentro do próprio intermediário (leitura-processamento-escrita nele mesmo). Efeitos em banco ou serviços externos continuam repetíveis, então a posição dominante, adotada aqui, mantém a idempotência no consumidor.

### Respostas diretas às perguntas-chave

- **Chave e quem a gera:** o originador da intenção, antes do primeiro envio, reutilizada em toda tentativa; chave de negócio quando a intenção é única, identificador de mensagem estável caso contrário; nunca atribuída na entrega.
- **Atomicidade efeito + marca:** mesma transação local; a inserção com restrição de unicidade vem primeiro ou no mesmo commit do efeito; sem transação multi-registro, condição e escrita viram uma só operação atômica sobre o item.
- **Quanto tempo guardar:** ao menos o maior atraso possível de uma cópia (retenção da fila, prazo de replay, tempo máximo de reenvio do produtor) mais margem; expirar por partição de tempo.
- **Duas entregas simultâneas:** a restrição de unicidade serializa; a transação perdedora falha na inserção, faz rollback, descarta e confirma. Para consumidores diferentes, a chave leva o identificador do consumidor.
- **Efeito externo não idempotente:** chave de idempotência derivada da mensagem, ou registro de intenção + executor separado; se nada disso for possível, consulta prévia ao estado externo e tratamento explícito do resultado incerto.
- **Por que a do intermediário não basta:** só cobre publicação, em janela curta e por escopo restrito; a reentrega por falha de confirmação e o efeito no consumidor ficam de fora.

## Checklist

**Ao planejar**

- [ ] Cada handler está classificado: naturalmente idempotente, condicional/versionado ou exige deduplicação explícita.
- [ ] A chave de deduplicação está definida por tipo de mensagem, com seu gerador (originador) e sua granularidade (negócio × mensagem).
- [ ] O contrato do evento inclui o identificador e prevê que seja preservado em retentativas e reprocessamentos ([11](./11-anatomia-da-mensagem-e-padroes-de-transporte.md)).
- [ ] A janela de retenção está calculada a partir do maior atraso de duplicata e registrada como decisão.
- [ ] Há um mecanismo de limpeza do registro (partição por tempo, TTL ou lote) com custo estimado.
- [ ] O armazenamento do efeito permite transação com o registro ou escrita condicional atômica.
- [ ] Todo efeito externo está listado, com o suporte à chave de idempotência verificado ou o plano alternativo definido.
- [ ] Está definido o comportamento ao detectar duplicata (confirmar e descartar, ou devolver o resultado anterior).
- [ ] O caso de chave igual com conteúdo diferente tem tratamento (rejeitar e alertar).

**Ao revisar**

- [ ] Marca e efeito são gravados na mesma transação; não há commit separado.
- [ ] A unicidade é garantida por restrição do armazenamento, não por leitura seguida de escrita.
- [ ] A chave inclui o identificador do consumidor quando há vários assinantes da mesma mensagem.
- [ ] A duplicata é confirmada ao intermediário e não conta como falha de retentativa.
- [ ] Nenhuma chamada externa lenta ocorre com transação ou lock do registro aberto.
- [ ] A chave enviada ao sistema externo é determinística (a mesma em toda tentativa).
- [ ] A janela do registro é maior que a retenção da fila e o prazo de replay.
- [ ] Existe teste que entrega a mesma mensagem duas vezes em sequência e em paralelo e verifica um único efeito.
- [ ] Existe teste que injeta falha entre efeito e confirmação e verifica que a reentrega não repete o efeito.
- [ ] Há métrica de duplicatas detectadas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Handler faz "consultar se já processou" e depois "inserir marca" em comandos separados, e há saldo/estoque duplicado sob carga | Inserir com restrição de unicidade e tratar a violação como duplicata |
| Marca gravada num passo e efeito em outro; mensagens perdidas ou efeitos repetidos após queda do processo | Uma transação única para marca e efeito |
| Chave gerada no consumidor ou no momento da entrega | Mover a geração para o originador, antes do primeiro envio |
| Hash do corpo como chave e pedidos legítimos idênticos descartados | Usar chave de negócio ou id de mensagem do produtor |
| Chave sem identificador do consumidor; um assinante processa e os demais ignoram a mensagem | Chave composta (consumidor, id) |
| Tabela de processadas cresce sem fim; consultas e inserções lentas | Janela explícita e limpeza por partição de tempo |
| Janela de retenção menor que a retenção da fila ou prazo de replay; efeito duplicado em replay | Alinhar a janela ao maior atraso possível de cópia |
| Duplicata detectada devolve erro e a mensagem vai para DLQ | Tratar como sucesso: confirmar e descartar |
| Confiança exclusiva na deduplicação do intermediário; duplicata chega após falha de confirmação | Manter deduplicação no consumidor |
| E-mail ou cobrança enviados duas vezes após reentrega | Chave de idempotência no sistema externo ou executor idempotente com registro de intenção |
| Transação mantida aberta durante chamada externa; esgotamento de conexões e entregas concorrentes bloqueadas | Registrar intenção, confirmar a transação, executar o efeito externo fora dela |
| "Maior id visto" usado com ids não monotônicos ou vários produtores; mensagens válidas descartadas | Usar conjunto/tabela de ids |
| Chave igual com conteúdo diferente aceita silenciosamente | Guardar resumo do payload e rejeitar a divergência |
| Consumidor "idempotente" apenas porque o teste passa com uma entrega | Teste com entrega dupla, concorrente e com falha injetada |

## Exemplo agnóstico

Esquema neutro da caixa de entrada:

```sql
CREATE TABLE mensagens_processadas (
  consumidor    VARCHAR(100) NOT NULL,
  chave_dedup   VARCHAR(200) NOT NULL,
  resumo_payload VARCHAR(64),
  processada_em TIMESTAMP    NOT NULL,
  PRIMARY KEY (consumidor, chave_dedup)
);
-- Partição por processada_em; partições além da janela são descartadas.
```

Handler com efeito local atômico:

```
function tratar(mensagem):
    chave = mensagem.chave_negocio ?? mensagem.id   // definida pelo originador
    iniciar_transacao()
    try:
        inserir mensagens_processadas(CONSUMIDOR, chave, hash(mensagem.corpo), agora())
    catch ViolacaoDeUnicidade:
        // duplicata: sequencial ou concorrente
        reverter_transacao()
        se resumo_gravado(CONSUMIDOR, chave) != hash(mensagem.corpo):
            alertar("mesma chave, conteúdo diferente")
        confirmar(mensagem)           // nunca reentregar uma duplicata
        return
    aplicar_efeito_local(mensagem)    // mesma transação da marca
    confirmar_transacao()
    confirmar(mensagem)               // se cair aqui, a reentrega cai no ramo de duplicata
```

Escrita condicional sem transação multi-registro:

```
// Item guarda ultimo_evento_por_entidade[entidade_id]
atualizar item
   definir saldo = novo_saldo, ultimo_evento = mensagem.evento_id
   onde ultimo_evento é nulo OU ultimo_evento < mensagem.evento_id
// condição falsa => duplicata ou mensagem antiga: descartar e confirmar
// seguro porque a mensagem traz o saldo completo; se trouxesse só a variação, descartar a antiga perderia o efeito
```

Efeito externo com registro de intenção e executor idempotente:

```
// Passo 1: dentro da transação do consumidor (junto da marca)
inserir se ausente tarefas_externas(chave_idempotencia = "notificar:" + chave,   // única
                                    estado = PENDENTE, tentada_em = nulo, ...)
// a linha concluída é guardada por prazo >= janela de replay: replay tardio encontra a chave e não cria outra

// Passo 2: executor separado, repetível
para cada tarefa em tarefas_externas onde estado = PENDENTE:
    se tarefa.tentada_em é nulo:
        atualizar tarefa definir tentada_em = agora()          // antes da primeira chamada
    senão se agora() - tarefa.tentada_em >= retencao_da_chave_no_externo - margem:
        consultar o estado no sistema externo; se já executada, marcar CONCLUIDA; senão, revisão manual
        continuar                                              // não chamar às cegas
    resposta = sistema_externo.executar(tarefa.dados, chave_idempotencia = tarefa.chave_idempotencia)
    atualizar tarefa definir estado = CONCLUIDA, id_externo = resposta.id
// Queda entre executar e atualizar repete a chamada com a MESMA chave;
// enquanto guarda a chave, o sistema externo devolve o resultado original em vez de repetir o efeito.
```

Entregas simultâneas: duas instâncias iniciam a transação, ambas tentam inserir a mesma chave; a restrição de unicidade faz uma esperar a outra. Se a primeira confirma, a segunda recebe violação e descarta. Se a primeira reverte, a segunda insere e processa.

## Referências

**Livros**

- Chris Richardson, *Microservices Patterns*, capítulo sobre mensageria assíncrona (padrão Idempotent Consumer) — (não aberto: citado por conhecimento consolidado; o texto equivalente do autor está em https://microservices.io/patterns/communication-style/idempotent-consumer.html e https://microservices.io/post/microservices/patterns/2020/10/16/idempotent-consumer.html, ambos abertos) — embasa: registro de ids processados em tabela com chave (assinante, mensagem), alternativa de guardar ids na própria entidade com atualização condicional, e limite da tabela em armazenamentos sem transação multi-registro.
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrão Idempotent Receiver — https://www.enterpriseintegrationpatterns.com/patterns/messaging/IdempotentReceiver.html (página aberta, truncada antes do detalhe; o texto completo é do livro) — embasa: duas vias, deduplicação explícita e semântica idempotente de mensagem.
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo sobre processamento de fluxos (tolerância a falhas, idempotência) e o argumento ponta a ponta — (não aberto: citado por conhecimento consolidado; confirmado em fonte aberta por https://blog.allegro.tech/2025/12/transactions-arent-enough.html) — embasa: identificador de operação gerado no cliente e propagado até o armazenamento, restrição de unicidade e a ideia de que transação local, protocolo de transporte ou processador de fluxo sozinhos não eliminam duplicatas.

**Artigos/papers**

- Pat Helland, "The I's Have It" (CIDR 2019) — https://vldb.org/cidrdb/2019/the-is-have-it-identity-immutability-idempotence-and-interchangeability-form-the-backbone-of-distributed-computing.html (página aberta; só título e resumo, sem o texto) — embasa: relação entre identidade e idempotência (apenas o título).

**Blogs**

- Amazon Web Services, Builders' Library, "Making retries safe with idempotent APIs" — https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/ — embasa: identificador fornecido pelo chamador, registro atômico do token junto com o efeito, resposta semanticamente equivalente na repetição, expiração do registro e rejeição de mesmo token com parâmetros diferentes.
- Allegro Tech, "Transactions Aren't Enough: The Need For End-To-End Thinking" — https://blog.allegro.tech/2025/12/transactions-arent-enough.html — embasa: identificador de operação ponta a ponta, restrição de unicidade, duplicidade em efeitos externos (e-mail) e dependência da idempotência do fornecedor.
- Chris Richardson, "Handling duplicate messages using the Idempotent consumer pattern" — https://microservices.io/post/microservices/patterns/2020/10/16/idempotent-consumer.html — embasa: causas de duplicata, tabela de processadas na transação, ids na entidade (conjunto de ids e maior id por agregado) e ausência de tratamento de limpeza no texto.

**Sites/guias de referência**

- microservices.io, "Pattern: Idempotent Consumer" — https://microservices.io/patterns/communication-style/idempotent-consumer.html — embasa: chave composta (assinante, mensagem) e inserção que falha na duplicata.
- enterpriseintegrationpatterns.com, "Idempotent Receiver" — https://www.enterpriseintegrationpatterns.com/patterns/messaging/IdempotentReceiver.html — embasa: definição e as duas vias.
- Amazon SQS Developer Guide, "Exactly-once processing in Amazon SQS" — https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-exactly-once-processing.html — embasa: deduplicação do intermediário limitada a publicações repetidas dentro de uma janela curta (cinco minutos nesse produto), com identificador explícito ou hash do corpo.
