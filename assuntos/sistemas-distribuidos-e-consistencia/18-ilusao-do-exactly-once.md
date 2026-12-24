---
assunto: sistemas-distribuidos-e-consistencia
topico: ilusao-do-exactly-once
resumo: Por que entrega exatamente uma vez não existe sobre rede não confiável, como obter efeito único fim a fim com reentrega mais deduplicação atômica com o efeito, onde esse efeito quebra e como ler promessas de exactly-once de componentes.
quando_ler: ao ver "exactly-once" em documentação ou proposta de componente, ao desenhar consumidor que muda estado ou chama sistema externo, ao dimensionar janela de deduplicação, ao investigar efeito duplicado ou perdido após falha, ao revisar pipeline que consome, processa e produz
relacionados: [sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, mensageria-e-processamento-assincrono, resiliencia-e-tolerancia-a-falhas, apis-e-contratos]
---
# A ilusão do exactly-once

## Conceitos

**Três coisas diferentes têm o mesmo nome.** "Exatamente uma vez" pode se referir a:

| Nível | Pergunta | Possível sobre rede não confiável? |
|---|---|---|
| **Entrega** | A mensagem chegou ao receptor exatamente uma vez? | Não. |
| **Processamento** | A lógica do consumidor executou exatamente uma vez para essa mensagem? | Não em geral: o consumidor pode cair no meio da execução. |
| **Efeito** | O estado final do mundo reflete a mensagem como se tivesse sido aplicada exatamente uma vez? | Sim, dentro de um escopo que controla o efeito e o registro de que ele ocorreu. |

O que importa ao negócio é o **efeito**: a cobrança ocorreu uma vez, o estoque baixou uma vez, o e-mail saiu uma vez. Entrega e processamento são meios. O termo correto para o que se constrói é **efeito único** (*effectively once*): entrega pelo menos uma vez, mais deduplicação ou idempotência que torna repetições inofensivas.

**Por que a entrega única é impossível.** Remetente e receptor se comunicam por canal que pode perder, atrasar ou duplicar mensagens, e qualquer um dos dois pode cair. Quando o remetente não recebe confirmação, ele não distingue três mundos: (a) a mensagem se perdeu; (b) o receptor recebeu e caiu antes de agir; (c) o receptor agiu e a confirmação se perdeu. Em (a) e (b) é preciso reenviar; em (c) reenviar duplica. Como (a) e (c) são indistinguíveis para o remetente, ele só pode escolher uma de duas políticas:

1. **No máximo uma vez**: não reenviar. Em (a) e (b) a mensagem é perdida.
2. **Pelo menos uma vez**: reenviar até confirmar. Em (c) há duplicata.

Não existe terceira política que evite os dois defeitos, porque exigiria que as duas pontas concordassem de modo confiável sobre um fato por canal falível. Esse é o conteúdo do problema dos dois generais e, em modelo assíncrono com falhas, dos limites de acordo tratados em [modelos de sistema e limites teóricos](./01-modelos-de-sistema-e-limites-teoricos.md). Não é problema de engenharia que melhor implementação resolva.

**O dilema da confirmação no consumidor.** O mesmo dilema reaparece dentro do consumidor, entre o canal e o efeito:

| Ordem | Falha entre os dois passos | Resultado |
|---|---|---|
| Confirmar recebimento, depois aplicar efeito | Consumidor cai | Efeito perdido (no máximo uma vez) |
| Aplicar efeito, depois confirmar | Consumidor cai | Mensagem reentregue, efeito duplicado (pelo menos uma vez) |

A solução não é achar uma ordem melhor: é tornar "aplicar o efeito" e "registrar que a mensagem foi tratada" **um único ato atômico**, ou tornar o efeito naturalmente repetível.

**Argumento fim a fim.** Funções como supressão de duplicatas, confirmação de entrega e recuperação de falhas só podem ser implementadas de forma completa com conhecimento da aplicação nas pontas. Mesmo que a rede suprima duplicatas, a aplicação gera duplicatas próprias nos seus ciclos de falha e nova tentativa (usuário que reenvia, cliente que repete após timeout, consumidor que reprocessa), e para a camada inferior elas parecem mensagens distintas. Consequências:

- A supressão de duplicatas **precisa existir na aplicação de qualquer forma**; se existe, ela também cobre as duplicatas da camada inferior.
- Uma garantia de camada baixa (transporte confiável, transação local, "exatamente uma vez" do broker) é, no máximo, **otimização de desempenho**. Não substitui a verificação na ponta.
- A confirmação que importa é a da aplicação ("o dado foi guardado com segurança"), não a de entrega ao nó.
- Uma transação de banco atômica não protege contra a rede falhar depois do commit e antes da resposta ao cliente; a nova tentativa executa a transação de novo, a menos que haja identificador de operação.

**Mecanismo de efeito único fim a fim.** Cinco peças:

1. **Identificador de operação** gerado na origem (cliente, ou o primeiro componente que cria a intenção), estável entre tentativas e **propagado por todas as camadas** até onde o efeito acontece. Não é identificador de mensagem do canal: este muda a cada reenvio por produtor que não o preserva.
2. **Reentrega** (pelo menos uma vez) até confirmação.
3. **Registro de operações aplicadas** no mesmo armazenamento onde o efeito é gravado.
4. **Atomicidade** entre "inserir o identificador" e "aplicar o efeito": mesma transação local, ou escrita única condicional.
5. **Resposta repetível**: a repetição devolve o resultado da primeira execução, não erro nem resultado diferente.

Se o efeito é naturalmente idempotente (gravar valor absoluto com versão, apagar por chave, definir estado), a peça 3 pode ser dispensada, porque a repetição converge. Para o conceito e o desenho de operações idempotentes, ver [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/).

**Processamento transacional consumir-processar-produzir.** Quando consumo, mudança de estado e produção de saída acontecem **no mesmo sistema transacional** (o log de entrada, o estado e o log de saída sob uma única unidade atômica), o componente pode garantir que a posição de leitura avança se e somente se o estado e as saídas foram gravados. Isso entrega efeito único **dentro da fronteira** desse sistema:

```
atomicamente:
    ler entradas a partir da posição P
    atualizar estado local
    gravar saídas no log de saída
    avançar posição de leitura para P'
```

Se cai antes do commit, tudo é revertido e a releitura reprocessa; se cai depois, nada é reprocessado. A garantia vale enquanto entrada, estado e saída estão sob o mesmo coordenador transacional. Leitores da saída precisam ignorar dados de transações não confirmadas. O processamento deve ser **determinístico** ou aceitar que a reexecução produza qualquer saída legal entre as possíveis. Detalhes de streams: [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).

**Fronteira.** Toda promessa de exactly-once é uma promessa de **escopo**: entre uma fonte, um estado e um destino que o componente controla. Fora dessa fronteira (chamada a serviço externo, e-mail, pagamento, atuação física, escrita em armazenamento que não participa da transação) o componente não tem como evitar duplicata nem perda, e o fim a fim volta a depender da aplicação.

**Onde o efeito único quebra.**

| Ponto de quebra | Mecanismo da falha |
|---|---|
| **Efeito externo sem identificador aceito** | O serviço externo não aceita chave de operação nem permite consulta do resultado: a repetição duplica, a não repetição perde. |
| **Efeito externo irreversível** | Mesmo com tentativa única, o resultado de uma chamada que expirou é desconhecido. |
| **Janela de deduplicação finita** | O registro de identificadores é podado por tempo ou tamanho. Reentrega depois da janela é tratada como nova. |
| **Janela curta demais frente ao atraso** | Reentrega tardia (fila parada, consumidor que volta de pausa, reprocessamento manual) excede o tempo de retenção. |
| **Identificador instável** | Identificador regenerado a cada tentativa (gerado no consumidor, ou na camada de reenvio) nunca casa com o anterior. |
| **Identificador não propagado** | Camada intermediária descarta ou troca o identificador: a deduplicação fica local e as camadas além dela duplicam. |
| **Registro em armazenamento diferente do efeito** | Gravar "visto" num lugar e o efeito em outro recria a escrita dupla. Ver [escrita dupla e outbox](./14-escrita-dupla-e-outbox.md). |
| **Zumbi** | Instância antiga, tida como morta, continua escrevendo depois que outra assumiu. Exige cerca por época ou geração. |
| **Reprocessamento deliberado** | Reler o histórico para recalcular reaplica efeitos que não eram idempotentes; deduplicação por janela já expirou. |
| **Não determinismo** | Reexecução lê relógio, aleatório ou serviço externo e produz saída diferente da tentativa interrompida: o efeito "único" é um entre dois. |
| **Mudança de chave de dedup entre versões** | Atualização de código que muda a derivação do identificador reabre a janela de duplicata. |

**Efeitos irreversíveis e externos.** O padrão de contenção é registrar a intenção antes e conciliar depois:

1. Gravar localmente a intenção com identificador (transação local, ver [outbox](./14-escrita-dupla-e-outbox.md)).
2. Executar a chamada externa passando o identificador como chave de operação, quando o serviço aceita.
3. Se a chamada expira ou o resultado é desconhecido, **consultar** o estado no serviço externo pelo identificador antes de repetir.
4. Se o serviço não oferece chave nem consulta, aceitar risco residual, limitar o impacto (valores, volume), detectar por **reconciliação** periódica e compensar. Ver [reserva, reconciliação e invariantes entre serviços](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md) e [saga](./15-saga.md).

**O que este tópico não cobre.** Idempotência como conceito e desenho de operações: [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Chaves de idempotência em HTTP: [APIs e contratos](../apis-e-contratos/). Deduplicação no consumidor e semânticas de entrega de brokers: [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/). Retentativas e espera exponencial: [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Processamento de streams: [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).

## Regras

1. **DEVE** tratar "exactly-once" como pelo menos uma vez com deduplicação ou idempotência, nunca como propriedade do transporte. Porque: nenhum transporte distingue mensagem perdida de confirmação perdida.
2. **DEVE** definir a garantia em termos de efeito observável e escopo ("o saldo reflete cada operação uma vez"), não em termos de entrega. Porque: o negócio só observa efeitos.
3. **DEVE** assumir pelo menos uma vez em toda fronteira de rede e projetar todo consumidor que muda estado para tolerar duplicata e reordenação. Porque: remetentes reenviam sempre que não veem confirmação.
4. **DEVE** gerar o identificador de operação na origem da intenção, mantê-lo estável entre tentativas e propagá-lo até o ponto onde o efeito ocorre. Porque: identificador gerado no meio do caminho não reconhece repetição vinda de antes.
5. **DEVE** gravar o registro de "operação já aplicada" no mesmo armazenamento e na mesma transação (ou escrita condicional única) do efeito. Porque: registro e efeito em lugares separados reproduzem o problema da escrita dupla.
6. **DEVE** fazer a repetição de uma operação já aplicada devolver o resultado original. Porque: o cliente que repete precisa da mesma resposta, não de erro de duplicata nem de novo efeito.
7. **DEVE** confirmar o recebimento ao canal **depois** de gravar efeito e registro, e nunca antes. Porque: confirmar antes converte falha do consumidor em perda silenciosa.
8. **DEVE** definir a janela de deduplicação a partir do **maior atraso possível de reentrega** (retenção da fila, tempo de parada de consumidor, reprocessamento permitido) com folga, ou usar efeito naturalmente idempotente que dispensa janela. Porque: reentrega fora da janela é tratada como nova.
9. **DEVE** documentar o que acontece quando a janela expira e como reprocessamentos deliberados evitam reaplicar efeitos. Porque: sem isso o reprocessamento duplica silenciosamente.
10. **DEVE** usar cerca por época ou geração quando puder haver duas instâncias ativas para a mesma partição de trabalho. Porque: um zumbi escreve depois de substituído e burla a deduplicação por posição.
11. **DEVE** registrar a intenção antes de chamar um efeito externo e, em resultado desconhecido, consultar o estado externo pelo identificador antes de repetir. Em serviço sem chave de operação, "não encontrado" só autoriza repetir depois de esgotado o prazo máximo de processamento do serviço; antes disso, o resultado continua desconhecido. Porque: repetir às cegas duplica; não repetir perde; e o pedido original ainda pode estar em trânsito quando a consulta chega.
12. **DEVE** tratar a garantia de um componente como válida somente dentro da fronteira que ele controla e mapear o que fica fora. Porque: a promessa nunca cobre efeito em sistema que não participa da transação.
13. **DEVERIA** preferir operações naturalmente idempotentes (valor absoluto com versão, definir estado, apagar por chave) a registro de identificadores. Porque: elimina janela de deduplicação e o armazenamento do registro.
14. **DEVERIA** usar o transporte com deduplicação por produtor e transação (quando existir) como otimização que reduz duplicatas, mantendo a deduplicação na aplicação. Porque: o argumento fim a fim vale; a camada baixa só reduz custo.
15. **DEVERIA** manter processamento determinístico entre tentativas, ou registrar a saída da primeira tentativa e reutilizá-la. Porque: reexecução não determinística invalida a premissa "refazer dá o mesmo resultado".
16. **DEVERIA** reconciliar periodicamente os efeitos externos contra o registro local. Porque: é a única defesa contra efeito irreversível cujo resultado ficou desconhecido.
17. **DEVERIA** expor métricas de duplicatas detectadas, reentregas e idade da mensagem mais antiga ainda reentregável. Porque: duplicata silenciosa só aparece como defeito de negócio.
18. **EVITAR** deduplicar por conteúdo ou por identificador de mensagem do canal quando o remetente pode reenviar com identificador novo. Porque: duas operações legítimas iguais viram uma, e a repetição real passa.
19. **EVITAR** afirmar ao cliente "exatamente uma vez" em contratos de API ou de evento. Porque: o contrato deve prometer pelo menos uma vez e efeito único mediante identificador.
20. **EVITAR** deduplicação em memória local de instância como única defesa. Porque: reinício, escala horizontal e troca de instância apagam o registro.
21. **EVITAR** compensar efeito externo duplicado com nova repetição automática sem consulta. Porque: pode amplificar o erro.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O efeito é uma escrita absoluta (definir valor, apagar por chave, estabelecer estado) | Use efeito naturalmente idempotente com versão; sem registro de identificadores | Use identificador de operação com registro atômico ao efeito |
| O efeito está no mesmo armazenamento transacional que o registro | Insira identificador e aplique efeito na mesma transação; identificador duplicado vira repetição, devolva resultado anterior | Use outbox e estado compartilhado com operação condicional; se impossível, trate como efeito externo |
| Entrada, estado e saída estão no mesmo sistema transacional | Use processamento transacional consumir-processar-produzir; efeito único dentro da fronteira | Reentrega com deduplicação na aplicação |
| O efeito é uma chamada a serviço externo que aceita chave de operação | Envie o identificador de operação; em resultado desconhecido, repita com a mesma chave | Se o serviço permite consulta, consulte pelo identificador antes de repetir; "não encontrado" antes do prazo máximo de processamento não autoriza repetir (regra 11) |
| O serviço externo não aceita chave nem permite consulta | Registre intenção, limite impacto, reconcilie e compense; documente o risco residual | Não prometa efeito único; prefira no máximo uma vez para efeito mais caro duplicado do que perdido |
| Perder é pior do que duplicar (cobrança, pedido, auditoria) | Pelo menos uma vez com deduplicação | Se duplicar é pior (disparo irreversível, notificação sensível), no máximo uma vez com reconciliação de perdas |
| A janela de dedup pode ser menor que o atraso máximo de reentrega | Estenda retenção do registro ou use versão no estado que sobrevive à janela | Aceite apenas se a reentrega tardia for impossível por construção (fila com retenção menor que a janela) |
| Pode haver duas instâncias ativas | Use época/geração e rejeite escritas de época antiga no armazenamento | Use um único escritor garantido por consenso (ver [consenso e máquina de estados replicada](./12-consenso-e-maquina-de-estados-replicada.md)) |
| Mensagem pode chegar fora de ordem | Use versão por agregado e descarte versão menor ou igual à aplicada | Ordene por chave de partição quando o canal preservar ordem (ver [ordenação de eventos e difusão](./04-ordenacao-de-eventos-e-difusao.md)) |
| Operações são comutativas e monótonas | Dispense coordenação e deduplicação complexa (ver [coordenação mínima e monotonicidade](./17-coordenacao-minima-e-monotonicidade.md)) | Registro de identificadores ou versão |
| Um componente anuncia exactly-once | Aplique as perguntas da seção "Checklist ao revisar" e delimite a fronteira | Não confie na promessa sem delimitar escopo |

> Nota (posição minoritária): alguns autores de componentes afirmam que exactly-once é possível e rotulam como tal o processamento transacional com deduplicação por produtor. A posição dominante em literatura de sistemas distribuídos é que é a mesma garantia, restrita a um escopo, e que o rótulo é aceitável se a fronteira for explícita. Outros comentaristas argumentam que o resultado de impossibilidade de acordo se aplica a liveness e a cenários específicos, e que protocolos de consenso e de commit atômico funcionam na prática. Isso não muda a recomendação: a entrega única como propriedade do canal continua não sendo uma garantia que o desenho possa assumir, e o efeito único depende de deduplicação atômica com o efeito.

> Nota (posição minoritária 2): parte dos praticantes entende que a dificuldade é menos a entrega e mais o **processamento**: em geral não se garante que uma tarefa execute uma só vez, e o recurso prático é idempotência com identificador único. O que varia é a terminologia ("processamento" versus "efeito"), não a técnica.

## Checklist

**Ao planejar**

- [ ] A garantia desejada está escrita como efeito observável e escopo, não como "exactly-once".
- [ ] Todo ponto de reentrega (cliente, produtor, canal, consumidor, tarefa agendada, reprocessamento manual) foi listado.
- [ ] Existe identificador de operação criado na origem, estável entre tentativas e propagado até o efeito.
- [ ] Registro de operações aplicadas e efeito estão no mesmo armazenamento e transação.
- [ ] A janela de dedup foi comparada ao maior atraso possível de reentrega e a política de expiração está definida.
- [ ] Cada efeito externo foi classificado: aceita chave, permite consulta, é irreversível, é compensável.
- [ ] Processamento é determinístico entre tentativas, ou a saída da primeira tentativa é reaproveitada.
- [ ] Há cerca por época se duas instâncias podem estar ativas.
- [ ] O plano de reconciliação de efeitos externos tem dono e periodicidade.

**Ao revisar**

- [ ] Confirmação ao canal ocorre depois de efeito e registro gravados.
- [ ] Nenhuma deduplicação depende só de estado em memória de instância.
- [ ] Repetição devolve o resultado original.
- [ ] Reprocessamento histórico não reaplica efeitos não idempotentes.
- [ ] Mudança de versão não altera a derivação do identificador.
- [ ] Contrato público promete pelo menos uma vez com identificador, não exactly-once.
- [ ] Métricas de duplicata e idade de reentrega estão expostas e com alerta.
- [ ] Diante de componente que anuncia exactly-once, foram respondidas:
  - [ ] Qual é a fronteira exata (fonte, estado, destino) e o que está fora dela?
  - [ ] O efeito no estado e a posição de leitura avançam na mesma transação atômica?
  - [ ] O destino participa da transação? Se é sistema externo, como se evita duplicata?
  - [ ] Quanto tempo o componente guarda o registro de deduplicação e o que acontece depois?
  - [ ] Como o componente trata instâncias zumbis e reinícios?
  - [ ] O que acontece com leitores que ignoram a marcação de confirmado?
  - [ ] A garantia vale sob reprocessamento, mudança de partições e reequilíbrio?
  - [ ] A lógica de usuário precisa ser determinística e de baixo risco para efeitos colaterais?
  - [ ] Qual é o custo em latência e vazão (tamanho de transação, intervalo de confirmação)?
  - [ ] A garantia está documentada com limites, ou é apresentada como absoluta?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Documento de desenho promete "entrega exatamente uma vez" ponta a ponta | Reescrever como pelo menos uma vez mais efeito único por identificador, com escopo |
| Consumidor confirma a mensagem e depois processa | Inverter: efeito e registro primeiro, confirmação depois |
| Consumidor processa e só então grava "já visto" em outro armazenamento | Gravar registro e efeito na mesma transação local |
| Identificador de dedup é o da mensagem do canal e o produtor reenvia com novo identificador | Usar identificador de operação gerado na origem |
| Identificador de operação gerado no consumidor | Gerar na origem e propagar |
| Dedup por conteúdo (hash do corpo) | Usar identificador explícito; conteúdo igual pode ser operação legítima distinta |
| Registro de dedup em cache em memória com expiração curta | Armazenar de forma durável, com retenção maior que o atraso máximo de reentrega |
| Tabela de dedup cresce sem limite e alguém a esvazia "de vez em quando" | Política de retenção explícita ligada ao atraso máximo; efeito idempotente que não depende de janela |
| Reprocessamento manual do histórico duplica efeitos | Efeito idempotente por versão ou modo de reprocessamento que ignora efeitos externos |
| Chamada externa repetida após timeout sem consultar resultado | Registrar intenção, consultar por identificador, só então repetir |
| Cobrança ou envio irreversível dentro do laço de reentrega, sem chave de operação | Isolar o efeito, usar chave aceita pelo serviço, ou reconciliar e compensar |
| Instância substituída continua gravando | Cerca por época com rejeição no armazenamento |
| Sistema "exactly-once" usado como justificativa para dispensar idempotência no destino | Manter idempotência na ponta e tratar a garantia do componente como otimização |
| Resposta à repetição é erro de "duplicado" | Devolver resultado original |
| Contador ou saldo atualizado por incremento relativo reentregue | Gravar valor absoluto com versão, ou registrar identificador junto ao incremento |
| Duplicatas só são descobertas por reclamação | Métrica de duplicatas, reentregas e reconciliação periódica |
| Teste só exercita caminho feliz | Testar falha entre efeito e confirmação, confirmação perdida, reentrega tardia, zumbi, reinício no meio |

## Exemplo agnóstico

Consumidor que aplica um pagamento de forma que reentrega produza efeito único, com saída via outbox no mesmo banco:

```sql
-- esquema neutro
CREATE TABLE operacao_aplicada (
  op_id        VARCHAR(36) PRIMARY KEY,   -- gerado na origem, propagado até aqui
  resultado    TEXT        NOT NULL,      -- resposta da primeira execução
  aplicada_em  TIMESTAMP   NOT NULL
);
CREATE TABLE conta (id VARCHAR(36) PRIMARY KEY, saldo BIGINT NOT NULL, versao BIGINT NOT NULL);
CREATE TABLE outbox (id VARCHAR(36) PRIMARY KEY, destino TEXT, payload TEXT);
```

```
funcao tratar(mensagem):
    op_id = mensagem.op_id            // nunca gerar aqui
    iniciar transacao local
        registro = SELECT resultado FROM operacao_aplicada WHERE op_id = :op_id
        se registro existe:
            confirmar transacao
            confirmar_ao_canal(mensagem)
            retornar registro.resultado          // repetição: mesmo resultado

        UPDATE conta SET saldo = saldo - :valor, versao = versao + 1 WHERE id = :conta
        resultado = montar_resultado(...)
        INSERT INTO operacao_aplicada (op_id, resultado, aplicada_em) VALUES (...)
        INSERT INTO outbox (id, destino, payload) VALUES (novo_id(op_id), 'pagamento.efetuado', ...)
    confirmar transacao                          // efeito, registro e intenção de saída: atômicos
    confirmar_ao_canal(mensagem)                 // só depois
    retornar resultado
```

Cenários:

- Consumidor cai antes de confirmar a transação: nada aplicado; a reentrega reexecuta tudo.
- Cai depois da transação e antes de confirmar ao canal: reentrega encontra `op_id`, devolve o resultado, não debita de novo.
- Dois consumidores recebem a mesma mensagem ao mesmo tempo: a chave primária de `operacao_aplicada` faz um perder; ele reexecuta a leitura e devolve o resultado do outro.
- O identificador na saída é derivado de `op_id` (determinístico), então a retransmissão do outbox e o consumidor seguinte também deduplicam.

Chamada externa com resultado desconhecido:

```
funcao cobrar_externo(op_id, valor):
    op = registrar_intencao_se_ausente(op_id, valor, estado = "PENDENTE")   // transacao local
    se op ja tem resultado: retornar op.resultado
    resposta = servico_externo.cobrar(chave = op_id, valor = valor)   // chave repetida nao cobra de novo
    se resposta expirou:
        resposta = servico_externo.consultar(chave = op_id)           // nao repetir as cegas
        se resposta nao e definitiva:                // sem resposta, em processamento ou "nao encontrado"
            agendar reconciliacao; retornar "INCERTO"
    registrar_resultado(op_id, resposta)             // o estado consultado, nunca a resposta que expirou
    retornar resposta
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 12 ("O argumento fim a fim para bancos de dados": supressão de duplicatas e identificador de operação) e cap. 11 (processamento de streams) — https://stevesuave.github.io/ddia-wiki-quartz/end-to-end-argument (resumo do capítulo, acessado; o texto do livro não foi aberto) — embasa: argumento fim a fim, falha entre commit e resposta, identificador de operação único propagado do cliente ao banco. (não aberto: citado por conhecimento consolidado no que excede o resumo, em especial a discussão do cap. 11 sobre consumir-processar-produzir; a regra do identificador de operação está confirmada também pelas fontes abertas abaixo.)

**Artigos/papers**

- J. H. Saltzer, D. P. Reed, D. D. Clark, *End-to-End Arguments in System Design* — https://web.mit.edu/Saltzer/www/publications/endtoend/endtoend.pdf — embasa: seção "Duplicate message suppression": a aplicação gera duplicatas próprias que a rede não vê; a supressão precisa existir na aplicação; garantias de camada baixa são otimização.
- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion* (CIDR 2007) — https://www.cidrdb.org/cidr2007/papers/cidr07p15.pdf — embasa: a maioria das aplicações usa mensagens pelo menos uma vez; o receptor deve ser idempotente e lembrar o que processou; a lógica de aplicação lida com reordenação e duplicata.

**Blogs**

- Tyler Treat, *You Cannot Have Exactly-Once Delivery* — https://bravenewgeek.com/you-cannot-have-exactly-once-delivery/ — embasa: impossibilidade por dois generais, dilema de confirmar antes/depois, honestidade de promessas de brokers, idempotência e deduplicação no consumidor como forma de simular.
- Marc Brooker, *Exactly-Once Delivery* (2014) — https://brooker.co.za/blog/2014/11/15/exactly-once/ — embasa: o que importa é exactly-once processing/efeito, não entrega; redundância no tempo; identificadores únicos e idempotência como solução prática; limites para efeitos gerais.

**Sites/guias de referência**

- Confluent, *Exactly-once Semantics are Possible: Here's How Apache Kafka Does It* — https://www.confluent.io/blog/exactly-once-semantics-are-possible-heres-how-apache-kafka-does-it/ — embasa: produtor idempotente com números de sequência, transações atômicas entre partições, ciclo consumir-processar-produzir atômico, e os limites explícitos (chamadas externas e clientes fora da fronteira não são cobertos).
