---
assunto: sistemas-distribuidos-e-consistencia
tipo: critica de conteudo
data: 2026-12-24
---
# Crítica: sistemas-distribuidos-e-consistencia

## Achados

### A01 · alta · [verificável] · `01-modelos-de-sistema-e-limites-teoricos.md` › Exemplo agnóstico
- **Problema:** o pseudocódigo declara a safety "S1 acordo: dois nós nunca decidem valores diferentes para a mesma posição", mas o receptor aceita qualquer proposta com `se p >= promessa: gravar_duravel(promessa = p, valor_aceito = v)`, sem fase de preparação que obrigue o proponente a adotar um valor já aceito. Traço: o cliente A envia (p=1, X), a maioria {n1, n2} aceita e A recebe SUCESSO (X decidido); o cliente B envia (p=2, Y), os mesmos nós aceitam porque 2 >= 1 e sobrescrevem `valor_aceito`; B recebe SUCESSO (Y decidido). Dois valores decididos para a mesma posição. Além disso, `>=` aceita dois valores diferentes com o mesmo `p`; `escrever` não define de onde vem `p`; `promessa` não é indexada por posição; e "se maioria recusou: retornar FALHA" não é definitivo, porque a minoria que aceitou pode ter o valor adotado e decidido por um proponente posterior.
- **Consequência:** o agente copia o esquema como "registro replicado seguro" e obtém escrita perdida e decisão divergente, exatamente o erro que a regra 13 do mesmo tópico manda evitar (protocolo de acordo a partir de descrição informal).
- **Correção:** ou rebaixar o exemplo a especificação pura (manter MODELO, SAFETY, LIVENESS e a operação com SUCESSO/FALHA/DESCONHECIDO, removendo o bloco "NÓ (receptor)" e apontando o protocolo para o tópico 12), ou completar o protocolo: fase 1 (preparar com número de proposta único por proponente; o nó promete e devolve o valor já aceito de maior número), fase 2 (o proponente propõe o valor de maior número recebido, ou o seu se não houver; o nó aceita só se `p >= promessa` e grava), estado indexado por posição, e trocar "FALHA" por "não decidido por esta proposta; consultar antes de reenviar outro valor".
- **Fonte:** Lamport, Paxos Made Simple, https://lamport.azurewebsites.net/pubs/paxos-simple.pdf (seção 2.2: a condição P2c e a fase de preparação existem justamente para que uma proposta posterior carregue o valor já escolhido).
- **Destino:** aplicado: exemplo do 01 rebaixado a contrato, com três resultados (decidido, posição ocupada, desconhecido); bloco do receptor removido; L1 passa a falar da posição, não de cada proposta; parágrafo explica por que uma rodada só não basta e aponta para o 12. Conferido em Paxos Made Simple, seção 2.2.

### A02 · média · [verificável] · `03-relogios-logicos-e-causalidade.md` › Exemplo agnóstico (leitura consistente por HLC) e Conceitos › Corte consistente
- **Problema:** o exemplo diz "Cada réplica espera `pt() ≥ 100`, responde com a última versão de timestamp `≤ t`" para `t = (l=100, c=0)`. Pelo algoritmo do próprio tópico, um nó com HLC em `(99, k)` e `pt() = 100` gera no próximo evento local `l = max(99, 100) = 100`, `c = 0`, isto é, timestamp `(100, 0) ≤ t`, depois de já ter respondido à leitura. A condição `pt() ≥ l` não impede um evento posterior com timestamp igual a `t`; o Conceito correspondente ("depois que seu relógio local passou de t") está certo, o exemplo não. Também falta dizer o que fazer com escritas que já receberam timestamp `≤ t` e ainda não foram aplicadas.
- **Consequência:** snapshot "consistente" que perde uma escrita com timestamp igual ao de leitura; duas leituras do mesmo `t` devolvem estados diferentes.
- **Correção:** trocar por: "antes de responder, a réplica avança o próprio HLC para além de `t` (trata `t` como timestamp recebido: `l := max(l, t.l, pt())` com a regra de `c`), de modo que todo evento futuro tenha timestamp `> t`, e espera concluírem as escritas pendentes com timestamp `≤ t`; só então devolve a última versão `≤ t`".
- **Fonte:** Kulkarni et al., Logical Physical Clocks, https://cse.buffalo.edu/tech-reports/2014-04.pdf (seção de snapshots: a leitura em `t` é segura quando o HLC do nó já ultrapassou `t`; o algoritmo de evento local reproduzido no tópico permite `(pt, 0)` quando `pt > l`). Dedução direta do pseudocódigo do tópico.
- **Destino:** aplicado: leitura em `t` avança o HLC para além de `t`, persiste, espera as escritas já carimbadas e só então responde; corrigido também em Conceitos. A condição é dedução do algoritmo: a seção 6.1 do artigo não a enuncia.

### A03 · alta · [verificável] · `12-consenso-e-maquina-de-estados-replicada.md` › Exemplo agnóstico
- **Problema:** o pseudocódigo de log replicado tem três desvios do protocolo que cita, todos com efeito em safety. (a) No seguidor: `indice_commit = min(commit_lider, ultimo_indice(log))`. O protocolo usa o índice da última entrada **nova** recebida naquela mensagem. Traço: seguidor tem entradas velhas 6 e 7 de um mandato anterior; chega um AnexarEntradas vazio (heartbeat) com `prev_ind = 5` casando e `commit_lider = 7`; o seguidor calcula `min(7, 7) = 7` e aplica as suas entradas 6 e 7, que não são as do líder. (b) No seguidor, `mandato_corrente = m` é adotado sem `persistir` (e sem zerar `voto_em`); o mesmo vale para o ramo de `PedirVoto` que nega o voto. Traço: o seguidor confirma a entrada `e` do mandato `m`, reinicia com o mandato `m-1` em disco, e aceita um AnexarEntradas atrasado do líder deposto de `m-1`, apagando `e` como "conflitante" depois de ela ter contado para a maioria. Contradiz a regra 6 do próprio tópico. (c) A deduplicação está no recebimento pelo líder (`se serie já executada para cliente_id: devolver resposta guardada`), não na aplicação: se o cliente repete o comando ao novo líder enquanto a primeira cópia ainda está no log sem aplicar, o comando entra duas vezes e executa duas vezes. A regra 10 diz certo (a máquina de estados guarda a série); o exemplo não. Além disso, o bloco de reconfiguração só recusa "se há mudança anterior não comprometida" e não exige que o líder já tenha comprometido uma entrada do próprio mandato, condição que o texto de Conceitos menciona como causa conhecida de erro.
- **Consequência:** quem usa o exemplo como referência aplica entradas não comprometidas, perde entrada comprometida após reinício e executa comando em dobro.
- **Correção:** (a) `indice_commit = min(commit_lider, indice_da_ultima_entrada_nova)`, e só avançar depois da checagem de consistência; (b) em todo ponto em que `m > mandato_corrente`: `mandato_corrente = m; voto_em = nulo; persistir(mandato_corrente, voto_em)` antes de responder; (c) mover a checagem de série para `aplicar(entrada)`: se `serie <= ultima_serie[cliente_id]`, não executar e devolver a resposta guardada; (d) na reconfiguração: `recusar se não há entrada do mandato_corrente comprometida ou se há mudança anterior não comprometida`.
- **Fonte:** Ongaro e Ousterhout, https://raft.github.io/raft.pdf, Figura 2 (texto extraído do PDF): "(Updated on stable storage before responding to RPCs)" para o estado persistente; "min(leaderCommit, index of last new entry)"; seção 8: o cliente atribui números de série únicos e a máquina de estados guarda o último número processado por cliente. O item (d) vem do aviso de Ongaro sobre mudança de um membro por vez (lista raft-dev, 2015), não aberto nesta revisão: não confirmado em fonte, sustentado pelo próprio texto do tópico.
- **Destino:** aplicado: pseudocódigo do 12 reescrito pela Figura 2 do artigo (itens a, b, c) e pela lista raft-dev, agora aberta (item d). Corrigidos também defeitos não listados: voto repetido ao mesmo candidato, respostas de mandato antigo, commit que podia recuar e membro novo que votava antes de alcançar o líder. O exemplo declara o que omite. Regra 12 e checklist do 12 e Conceitos e regra 9 do 11 ajustados. Simulação aleatória de uma transcrição do algoritmo (6.000 execuções com queda, perda, repetição e reordenação; sem reconfiguração) não violou as invariantes.

### A04 · baixa · [julgamento] · `11-protocolos-epidemicos-e-associacao-ao-grupo.md` › Exemplo agnóstico (estado espalhado) e regra 2
- **Problema:** `atualizar_proprio` usa `versao + 1` e `mesclar` escolhe a maior versão. O texto não diz o que acontece quando o nó reinicia sem o contador: volta a publicar versões baixas e todos os pares descartam o estado novo como velho, até a versão ultrapassar a antiga.
- **Consequência:** nó reiniciado fica "invisível" ou com metadado antigo no grupo por tempo indefinido.
- **Correção:** acrescentar à regra 2: "a versão do escritor é o par (geração, contador); a geração é persistida ou derivada de um valor que cresce a cada início do processo, e compara-se primeiro por geração".
- **Fonte:** não se aplica (dedução do pseudocódigo; o tópico 03, regra 10, já exige isso para contadores lógicos em geral).
- **Destino:** aplicado: versão passa a ser (geração, contador) na regra 2 e no exemplo do 11, com geração persistida antes da primeira troca.

### A05 · média · [verificável] · `14-escrita-dupla-e-outbox.md` › Exemplo agnóstico (2. Retransmissor por varredura; 5. Operação)
- **Problema:** (a) `horizonte = menorSequenciaDeTransacaoAindaAberta() ?? maxSeq()` combinado com `WHERE ... seq < horizonte`: quando não há transação aberta, o horizonte é o maior `seq` existente e a comparação estrita exclui justamente a linha mais nova. Em sistema com pouco tráfego, a última mensagem fica PENDING até que outra seja inserida. (b) Depois de `status = 'QUARANTINED'`, o laço seguinte filtra `status = 'PENDING'` e publica as mensagens posteriores do mesmo agregado, pulando a envenenada. O comentário diz "parar o grupo # preserva a ordem do agregado" e a tabela de Decisões exige "decisão explícita" entre pular, manter bloqueado ou parar; o código decide "pular" em silêncio. (c) Em Operação, "reprocessamento: republicar mensagens com o mesmo id; os consumidores deduplicam" convive com "apagar inbox com processada_em < agora() - JANELA_MAXIMA_DE_REENTREGA": republicar faixa mais antiga que a retenção da inbox não é deduplicado.
- **Consequência:** evento atrasado por tempo indefinido sem alerta de erro; consumidor recebe a versão N+1 sem a N; reprocessamento reaplica efeitos não idempotentes.
- **Correção:** (a) `?? (maxSeq() + 1)` ou `seq <= horizonte` no ramo sem transação aberta; (b) na varredura, excluir do lote todo agregado que tenha linha QUARANTINED de `seq` menor (`AND NOT EXISTS (quarentenada do mesmo aggregate_id)`), e só liberar por ação explícita; (c) acrescentar: "reprocessamento além da retenção da inbox exige efeito idempotente por versão do agregado (`aggregate_ver`) ou consumidor novo que reconstrói do zero".
- **Fonte:** não se aplica (execução passo a passo do pseudocódigo do próprio tópico).
- **Destino:** aplicado: horizonte inclui a última linha e lê o limite antes das transações abertas; agregado com quarentena fica bloqueado até liberação explícita; reprocessamento além da retenção da inbox exige versão do agregado ou consumidor novo.

### A06 · média · [verificável] · `15-saga.md` › Exemplo agnóstico
- **Problema:** (a) em `executar`, `se r == recusa_negócio: se passo < pivô: saga.direção = trás; senão: escalar(saga)`. O pivô é o passo 4 (`autorizarPagamento`), que pode ser recusado por negócio (cartão negado). Com `passo < pivô`, a recusa do próprio pivô cai no `senão` e vira escalonamento humano, em vez de compensar 3, 2 e 1. Contradiz Conceitos ("Pivô: ... se falha, a saga volta"). (b) `compensar` percorre `de saga.passo-1 até 1`. Quando a saga desiste de um passo compensável cujo resultado é desconhecido (timeout, prazo da saga expirado pela regra 14), o passo corrente pode ter executado e não é compensado, embora a regra 6 exija compensação "sempre aplicável" justamente para esse caso.
- **Consequência:** todo pagamento negado vira caso de intervenção manual com crédito e estoque presos; reserva órfã quando a saga expira no meio de um passo.
- **Correção:** (a) `se passo <= pivô: saga.direção = trás`; (b) em `compensar`, começar em `saga.passo` quando o resultado do passo corrente não é uma recusa confirmada (`inicio = saga.passo se resultado_desconhecido senão saga.passo - 1`), apoiado na idempotência e na aplicabilidade de `Ci` a passo não executado.
- **Fonte:** Microsoft, Saga design pattern, https://learn.microsoft.com/en-us/azure/architecture/patterns/saga (fonte já citada pelo tópico: a transação pivô é o ponto sem volta; se ela falha, as anteriores são compensadas). Item (b): dedução das regras 6 e 14 do próprio tópico.
- **Destino:** aplicado: recusa do pivô compensa 3, 2 e 1; passo sem resposta entra na compensação; pivô sem resposta nunca volta antes de se conhecer o resultado; Ci marca a chave para barrar Ti atrasado. A releitura de valor foi movida para antes do pivô, pois abortar depois dele contrariava a regra 5.

### A07 · alta · [verificável] · `13-commit-atomico-e-transacoes-distribuidas.md` › Exemplo agnóstico (1. 2PC com recuperação)
- **Problema:** `ao_receber_consulta(tx.id)` responde só pelo log: `d = log.buscar(tx.id); retornar d ou "ABORT"`. O aborto presumido só é seguro quando a ausência de registro implica que o coordenador nunca decidirá COMMIT; aqui a consulta pode chegar enquanto `coordenar` ainda coleta votos. Traço: P1 vota sim e reinicia; `recuperar_participante` consulta o coordenador; o log ainda não tem a decisão, a resposta é "ABORT" e P1 aborta e libera bloqueios; P2 vota sim; o coordenador vê todos os votos "sim", grava COMMIT e envia; em P1, `decidir` cai em `se ja aplicado(tx.id): retornar ACK` e confirma o COMMIT sem aplicá-lo. P2 confirmou, P1 abortou, e o coordenador registra sucesso.
- **Consequência:** violação de atomicidade silenciosa, exatamente o que o protocolo existe para impedir; o ACK idempotente esconde a divergência.
- **Correção:** em `ao_receber_consulta`: se a transação está ativa na memória do coordenador (coletando votos), ou responder "AINDA_SEM_DECISAO" (o participante continua em dúvida e repete), ou marcar a transação como abortada antes de responder, impedindo o COMMIT posterior; responder "ABORT" por presunção só quando não há registro no log **nem** transação ativa. Em `decidir`: se já há decisão aplicada diferente de `d`, não devolver ACK; registrar divergência e alertar.
- **Fonte:** execução passo a passo do pseudocódigo. A regra de aborto presumido (ausência de informação no coordenador, depois de recuperação, equivale a abort) vem de Mohan, Lindsay e Obermarck, "Transaction Management in the R* Distributed Database Management System", não aberto nesta revisão: a referência fica como não confirmada; o defeito do exemplo independe dela.
- **Destino:** aplicado: consulta durante a votação responde SEM_DECISAO, checando a votação ativa antes do log; aborto presumido só sem votação e sem registro; decisão contrária gera divergência, não ACK; `preparar` responde pelo registro existente; decisão e efeito na mesma gravação. Conceitos, regra 13 e checklist ajustados. O artigo do R* não foi aberto nem citado; a definição já está coberta pela fonte existente.

### A08 · média · [verificável] · `07-consistencia-eventual-na-pratica.md` › Exemplo agnóstico (Consumidor, unidade B)
- **Problema:** o consumidor confirma a transação local (`resumo_cliente.total_gasto += m.valor; inserir aplicado(m.id)`) e só depois faz `publicar confirmação ao pedido -> estado = 'confirmado'`, fora da transação. Se o processo cai entre o CONFIRMAR e a publicação, a reentrega de `m` encontra `aplicado(m.id)` e executa `descartar`, sem republicar. O pedido fica `pendente` para sempre. É a escrita dupla que a regra 5 do próprio tópico e o tópico 14 proíbem; a varredura de fundo do exemplo compara pedidos com contribuições aplicadas e não detecta esse caso (a contribuição existe).
- **Consequência:** tela presa em "Processando" e pedido que nunca confirma, sem erro em lugar algum.
- **Correção:** gravar a confirmação como `mensagem_saida` da unidade B dentro da mesma transação do efeito (outbox do consumidor), ou, no ramo de duplicata, republicar a confirmação antes de descartar (a confirmação é idempotente no pedido). Acrescentar à varredura de fundo: "pedido `pendente` há mais que o limite com contribuição aplicada → reenfileirar a confirmação".
- **Fonte:** não se aplica (execução do pseudocódigo com queda entre os dois passos; contradição com `14-escrita-dupla-e-outbox.md`, regra 8).
- **Destino:** aplicado: confirmação sai pela mensagem_saida da unidade B, na transação do efeito; a varredura de fundo detecta pedido pendente com contribuição aplicada.

### A09 · baixa · [verificável] · `17-coordenacao-minima-e-monotonicidade.md` › Exemplo agnóstico
- **Problema:** `conteudo()` é comentado como "função monotônica sobre os dois conjuntos", mas calcula `{ a in adicionados : a.id_op not in removidos }`, que é diferença de conjuntos. O próprio tópico lista "diferença de conjuntos" e "negação" entre as operações não monotônicas: quando `removidos` cresce, a saída encolhe.
- **Consequência:** o leitor conclui que ler o conteúdo do carrinho é seguro sem coordenação em qualquer momento; o que é monotônico é o par de conjuntos e o `merge`, não a consulta. É justamente por isso que o fechamento precisa do manifesto.
- **Correção:** trocar o comentário por "não monotônica (diferença de conjuntos): por isso o valor só é definitivo depois do fechamento; antes disso é palpite", e mover a palavra "monotônica" para `merge` e para os dois conjuntos.
- **Fonte:** Hellerstein e Alvaro, Keeping CALM, https://arxiv.org/pdf/1901.01930 (fonte já citada pelo tópico: o carrinho acumula de forma monotônica; o fechamento é o ponto não monotônico, resolvido pelo manifesto).
- **Destino:** aplicado: `conteudo()` descrita como não monotônica; monotônicos são os dois conjuntos e `merge`; o fechamento lê só o que está no manifesto.

### A10 · baixa · [verificável] · `18-ilusao-do-exactly-once.md` › Exemplo agnóstico (`cobrar_externo`) e Decisões
- **Problema:** (a) depois de `estado = servico_externo.consultar(chave = op_id)` com estado conhecido, o código segue para `registrar_resultado(op_id, resposta)`, gravando a resposta que expirou em vez de `estado`. (b) O texto não diz como interpretar "não encontrado" na consulta feita logo após o timeout: o pedido original ainda pode estar em trânsito ou em processamento, e a linha de Decisões "Se o serviço permite consulta, consulte pelo identificador antes de repetir" leva a repetir sem chave depois de um "não encontrado" prematuro.
- **Consequência:** resultado vazio gravado como resultado da operação; cobrança dupla em serviço externo que aceita consulta mas não aceita chave de operação.
- **Correção:** (a) `registrar_resultado(op_id, estado)` no ramo de consulta; (b) acrescentar a regra: "em serviço sem chave de operação, 'não encontrado' só autoriza repetir depois de esgotado o prazo máximo de processamento do serviço; antes disso o estado continua desconhecido e vai para reconciliação".
- **Fonte:** não se aplica (execução do pseudocódigo e dedução da regra 11 do próprio tópico).
- **Destino:** aplicado: grava o estado consultado; "não encontrado" fica INCERTO; regra 11 e tabela de Decisões condicionam a repetição ao prazo máximo de processamento.

### A11 · baixa · [verificável] · `16-reserva-reconciliacao-e-invariantes-entre-servicos.md` › Exemplo agnóstico (`comprar`)
- **Problema:** no ramo `se resultado == INCERTO: agendar consulta de estado por pedido_id; mantenha reservas` não há retorno; o fluxo continua em `para cada r: confirmar(r)` e confirma o estoque de um pagamento cujo resultado é desconhecido.
- **Consequência:** estoque confirmado sem cobrança quando a consulta posterior revelar falha.
- **Correção:** `se resultado == INCERTO: agendar consulta...; renovar reservas; retorne PENDENTE`, com a confirmação das reservas disparada pela consulta quando o pagamento for confirmado.
- **Fonte:** não se aplica (execução do pseudocódigo).
- **Destino:** aplicado: resultado incerto retorna PENDENTE; a confirmação das reservas passa a `concluir`, chamada só com pagamento confirmado. Nova reserva usa chave nova, porque a antiga devolveria a expirada.

### A12 · média · [verificável] · `10-conflitos-em-replicacao-multi-lider-e-sem-lider.md` › Exemplo agnóstico (`escolher_elemento`)
- **Problema:** a fusão de irmãs usa `q = maximo(v.quantidade para v em versoes)`. Como cada irmã carrega o carrinho inteiro, uma irmã que não tocou no elemento ainda traz a quantidade antiga. Traço: estado comum X=3; irmã A reduz X para 1; irmã B, concorrente, só adiciona Y (X continua 3). `fundir` devolve X=3: a redução confirmada some sem regra declarada. O mesmo vale para a lápide: o teste "nenhuma versão posterior a ela (por vetor) readicionou" compara vetores de versões que, por definição de irmãs, são todas concorrentes; a readição só pode ser decidida pelo `ponto_criacao` do elemento, não pelo vetor da versão.
- **Consequência:** é a mesma anomalia de "item removido reaparece" que o tópico critica (regra 16), agora para quantidade; viola a regra 25 do próprio tópico (toda escrita confirmada está no estado final ou foi descartada por regra declarada).
- **Correção:** dar causalidade por elemento: cada elemento guarda o ponto `(réplica, contador)` da última alteração; na fusão, se o ponto do elemento de uma irmã está contido no vetor da outra, a outra já viu e vence; só quando os pontos são concorrentes aplica-se a regra semântica (máximo, soma de deltas ou manter ambos). Decidir readição × lápide comparando `ponto_criacao` com o ponto da lápide. Alternativa: remeter a quantidade a um contador convergente de `19-crdts.md` e declarar que "máximo" perde reduções concorrentes.
- **Fonte:** Preguiça, Baquero et al., Dotted Version Vectors, https://arxiv.org/pdf/1011.5808 (já citada pelo tópico: o ponto identifica o evento exato; sem ele não se distingue "não vi" de "vi e mantive"). O traço acima é execução do pseudocódigo.
- **Destino:** aplicado: exemplo do 10 reescrito com ponto por escrita de elemento e fusão por cobertura de vetor (que passa a fazer parte do resultado); política para irmãs declarada. Comutatividade, associatividade, idempotência e ausência de perda conferidas em 20.000 execuções aleatórias.

### A13 · baixa · [verificável] · `21-consistencia-de-dados-entre-regioes.md` › Conceitos e Exemplo agnóstico
- **Problema:** (a) "**Quatro** formas de distribuir escritas (classificação de Abadi)" lista três, e a própria seção Referências do tópico diz "três formas de enviar escritas". (b) No exemplo, `write` faz `durable_commit(...)` e depois `publish_to_replication_stream(...)` como dois passos; queda entre eles deixa a escrita confirmada no dono e nunca replicada, o que é a escrita dupla proibida em `14-escrita-dupla-e-outbox.md`. (c) A classe "Convergente sem conflito" aponta "tipos replicados livres de conflito" para o tópico 17; o dono é `19-crdts.md`.
- **Consequência:** (a) leitor procura uma quarta opção que não existe; (b) RPO pior que o "atraso de replicação" declarado na regra 7, sem detecção; (c) ponteiro errado.
- **Correção:** (a) "Três formas"; (b) derivar o fluxo de replicação do log de confirmação do dono (ou gravar o registro de replicação na mesma transação) e dizer isso no comentário; (c) ligar a `19-crdts.md`.
- **Fonte:** Abadi, Consistency Tradeoffs in Modern Distributed Database System Design, https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf (não reaberto nesta revisão; a contagem "três" vem da própria lista de referências do tópico, logo a contradição é interna). Itens (b) e (c): execução do pseudocódigo e leitura do INDICE.
- **Destino:** aplicado: "Três formas" (confirmado no artigo de Abadi, agora aberto); entrada de replicação, versão e resultado da chave gravados na mesma transação; ponteiro para o 19.

### A14 · baixa · [verificável] · `22-metodos-formais-para-protocolos-distribuidos.md` › Exemplo agnóstico e Conceitos (checagem de históricos)
- **Problema:** (a) O contraexemplo de sete passos não viola nenhuma das duas propriedades declaradas: `a` nunca passa por `Aceitar` nem `Confirmar`, logo `confirmado` continua vazio, e `n1` líder duas vezes na época 1 ainda é "no máximo um líder por época". (b) A "Correção: persistir a época" não zera as violações do modelo como escrito: `Votar` não compara logs e `Virar_Lider` não adota o log dos votos, então `n1` confirma `(1,a)` com `n2`; `n3` chega à época 2 por dois passos `Eleger` (o primeiro sem votos), recebe o voto de `n2` e vira líder com log vazio, replica `b` na posição 1, `n2` aceita e sobrescreve a posição (o efeito "aplica ao log" não protege entrada confirmada), e `Confirmar` grava `(1,b)`. Dois valores confirmados na mesma posição, sem nenhum reinício. (c) O texto lista "tempo esgotado" no histórico, mas não diz como o verificador o trata: operação sem resposta tem efeito desconhecido e precisa permanecer concorrente com todas as operações posteriores; tratá-la como falha gera falso positivo, descartá-la gera falso negativo.
- **Consequência:** o exemplo ensina que o modelo "passou" depois de uma correção que não o torna seguro, exatamente o erro que a regra 6 do tópico manda evitar (reverificar a correção).
- **Correção:** (a) e (b) acrescentar ao modelo a regra de eleição (o novo líder adota o log mais avançado entre os votos, ou só recebe voto se seu log não for mais atrasado) e trocar o contraexemplo por um que termine em dois `Confirmar` na mesma posição; apresentar a falta de persistência como segunda mutação. (c) uma frase em Conceitos e na regra 15: "operação com tempo esgotado fica aberta até o fim do histórico".
- **Fonte:** itens (a) e (b), execução do modelo do próprio tópico; a regra de eleição é a de Ongaro e Ousterhout, In Search of an Understandable Consensus Algorithm, https://raft.github.io/raft.pdf, seção 5.4.1 (aberto nesta revisão). Item (c): não confirmado em fonte aberta nesta revisão (prática dos verificadores de linearizabilidade; conferir na documentação do Jepsen antes de editar).
- **Destino:** aplicado: modelo com regra de eleição, confirmação só da época corrente e época persistida; retirar cada uma produz contraexemplo, conferido por execução. MaxEpoca sobe para 4, porque o defeito de confirmar época antiga não aparece com 3. Item (c) conferido em jepsen.io/consistency/models e aplicado em Conceitos, regra 15 e no esboço de teste do 06.

### A15 · média · [verificável] · `23-escolha-de-garantias-e-antipadroes.md` › Exemplo agnóstico (`confirmar_pagamento`)
- **Problema:** a função chama `chamar_provedor_externo(...)` dentro de `transacao_local(pagamento)`. Isso contradiz a regra 12 do mesmo tópico ("nunca no meio de uma transação") e o desenho de `18-ilusao-do-exactly-once.md` (registrar a intenção, confirmar, chamar fora da transação, registrar o resultado). Efeitos: a transação e seus bloqueios ficam abertos durante uma chamada de rede com timeout; se a chamada expira e a transação é desfeita, não sobra registro durável de que uma cobrança foi tentada com aquela chave, e a reconciliação "pagamentos sem pedido" não tem de onde partir.
- **Consequência:** é o exemplo de síntese do assunto, o mais provável de ser copiado; quem copia esgota o pool de conexões sob lentidão do provedor e perde o rastro de cobranças com resultado desconhecido.
- **Correção:** três passos: (1) transação curta grava `operacoes(chave_op_pagamento, estado = EM_ANDAMENTO)`; (2) chamada ao provedor fora de transação, com a chave; (3) transação curta grava resultado e outbox. Timeout deixa `EM_ANDAMENTO` para a rotina de consulta por chave. Referenciar o tópico 18 em vez de repetir.
- **Fonte:** não se aplica (contradição interna entre a regra 12 e o exemplo do mesmo arquivo, e com `18-ilusao-do-exactly-once.md`).
- **Destino:** aplicado: três passos (intenção durável, chamada fora de transação, resultado com outbox) e rotina para EM_ANDAMENTO; a restrição única por pedido passa a cobrir a intenção, para barrar segunda cobrança com outra chave.

### A16 · baixa · [verificável] · `02-relogios-fisicos-e-incerteza-de-tempo.md` › Conceitos (Segundos intercalares)
- **Problema:** o tópico trata o segundo intercalar como fato permanente e não registra que a 27ª CGPM (2022, Resolução 4) decidiu aumentar a tolerância máxima de UT1−UTC "em, ou antes de, 2035", e pediu uma proposta de novo limite que mantenha o UTC contínuo por pelo menos um século, a ser levada à 28ª CGPM em 2026 (desfecho dessa reunião não confirmado nesta revisão). Também não diz que nenhum foi inserido desde o fim de 2016 (dado não reaberto nesta revisão).
- **Consequência:** nenhuma regra fica errada (diluição uniforme e relógio monotônico continuam valendo), mas o leitor não sabe que o risco tem data para sair de cena nem que o cenário que resta até lá inclui o segundo intercalar negativo, que o texto cita só como "em teoria".
- **Correção:** uma frase em Conceitos: "A CGPM decidiu em 2022 ampliar a tolerância UT1−UTC até 2035; até lá, mantenha a política uniforme e teste também o caso de segundo removido."
- **Fonte:** BIPM, Resolução 4 da 27ª CGPM (2022), https://www.bipm.org/en/cgpm-2022/resolution-4 (aberta nesta revisão).
- **Destino:** aplicado em parte, com correção diferente da proposta: a Resolução 4 de 2022 foi revista pela Resolução 5 da 28ª CGPM (2026), que torna o UTC contínuo em 20 de maio de 2027 com tolerância de 3 600 s; é isso que o 02 diz agora. Falta em assuntos/tempo-dinheiro-e-identificadores/01-modelo-de-tempo-e-tipos-temporais.md (linha 33) e 05-relogio-como-dependencia.md (linha 18): registrar a mesma data. O 03 daquela pasta não contradiz.

### A17 · baixa · [verificável] · `21-consistencia-de-dados-entre-regioes.md` › Referências (Abadi, 2019)
- **Problema:** a anotação da referência diz "escritas por consenso entre continentes **não passam de** ~100 ms", que em português se lê como teto ("no máximo 100 ms"). A fonte afirma o contrário: 100 ms é piso.
- **Consequência:** leitor que usa a anotação para estimar latência de escrita global subestima o custo; o corpo do tópico (regra 18, tabela de Decisões) está correto, só a anotação inverte o sentido.
- **Correção:** "escritas por consenso entre continentes não se completam em menos de ~100 ms".
- **Fonte:** Daniel Abadi, The Strict Serializability vs. Low Latency Tradeoff, https://dbmsmusings.blogspot.com/2019/10/ (aberta nesta revisão): "It is impossible to complete a write in less than 100 milliseconds in such deployments."
- **Destino:** aplicado: "não se completam em menos de ~100 ms", conferido na fonte.

### A18 · baixa · [julgamento] · `08-garantias-de-sessao.md` › Regras 10 e 18 × `banco-de-dados/17-replicacao-e-replicas-de-leitura.md` › Regra 4
- **Problema:** o tópico 08 diz que afinidade de sessão é otimização, "nunca único mecanismo" para leituras monotônicas, porque queda de réplica e rebalanceamento a desfazem. O tópico vizinho de banco de dados aceita como **DEVE** "leituras monotônicas por sessão (afinidade de réplica **ou** token de posição)", dando a afinidade como alternativa suficiente.
- **Consequência:** quem lê só o tópico de banco implementa afinidade sem token e perde a garantia na primeira troca de réplica.
- **Correção:** alinhar o texto do vizinho ("token de posição; afinidade só como otimização, ver sistemas-distribuidos-e-consistencia/08") ou registrar em 08 que a divergência é intencional.
- **Fonte:** não se aplica (contradição entre dois tópicos do Atlas).
- **Destino:** aplicado: a regra 4 de assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md já exige token de posição e trata a afinidade só como redução de trocas (mudança do escritor daquela pasta, conferida). O 08 já estava correto e não mudou.

## Conferência factual
| Afirmação | Tópico | URL aberta | Resultado |
|---|---|---|---|
| Estado persistente gravado antes de responder a RPC; seguidor avança o commit para min(commit do líder, índice da última entrada nova); deduplicação por número de série na máquina de estados | 12 | https://raft.github.io/raft.pdf (Fig. 2, seções 5.4.2 e 8) | sustenta as regras do tópico; não sustenta o exemplo, que diverge nos três pontos (A03) |
| Diferença de relógio de parede negativa no segundo intercalar derrubou um serviço de DNS | 02 | https://blog.cloudflare.com/how-and-why-the-leap-second-affected-cloudflare-dns/ | sustenta (valor negativo passado a função de sorteio, que aborta) |
| Segundo intercalar como fato permanente | 02 | https://www.bipm.org/en/cgpm-2022/resolution-4 | sustenta em parte: falta a decisão de 2022 com prazo 2035 (A16) |
| Consistência eventual: sem novas escritas, todo acesso acaba devolvendo o último valor; janela de inconsistência; R+W ≤ N pode não sobrepor leitura e escrita | 07 | https://www.allthingsdistributed.com/2008/12/eventually_consistent.html | sustenta |
| Configurações eventuais chegam a leitura consistente em dezenas de ms; armazenamento rápido reduziu o tempo para 99,9% de ~45 ms para ~2 ms | 07 | https://arxiv.org/abs/1204.6082 (resumo) | sustenta em parte: "dezenas de milissegundos" está no resumo; os valores 45 ms e 2 ms estão no corpo do artigo, não aberto |
| Ler as próprias escritas e escritas monotônicas verificam o conjunto de escritas; leituras monotônicas e escritas seguem leituras verificam o conjunto de leituras | 08 | https://www.cs.cornell.edu/courses/cs734/2000fa/cached%20papers/SessionGuaranteesPDIS_1.html | sustenta |
| Ler as próprias escritas é no máximo disponível de forma aderente; snapshot, sequencial, linearizável e serializável não são totalmente disponíveis | 08, 21 | https://jepsen.io/consistency/models | sustenta; a parte "MR, MW e WFR são totalmente disponíveis" não está explícita nessa página (decorre do artigo HAT, não reaberto) |
| ~99,94% das leituras viram uma única versão; aumento de versões divergentes vem de escritores concorrentes (robôs), não de falhas | 10 | https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html | sustenta |
| Truncamento do vetor de versões com limiar de exemplo 10 | 10 | https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html | sustenta |
| Identificador de mutação sequencial por cliente, último id aplicado guardado no servidor, cursor opaco, rebase atômico, notificação sem conteúdo | 20 | https://doc.replicache.dev/concepts/how-it-works | sustenta |
| Servidor como autoridade, último escritor por propriedade, descarte de atualização que conflita com edição local não confirmada, id com prefixo do cliente, índice fracionário | 20 | https://www.figma.com/blog/how-figmas-multiplayer-technology-works/ | sustenta |
| Entre regiões a comunicação é de 44 a 720 vezes mais lenta que dentro de uma zona; mínimo teórico ~115 ms contra média ~350 ms | 21 | https://www.bailis.org/blog/communication-costs-in-real-world-networks/ | sustenta |
| Votantes a menos de ~1.000 milhas; escrita por consenso entre continentes e o limite de ~100 ms | 21 | https://dbmsmusings.blogspot.com/2019/10/ | sustenta a regra 11; a anotação da referência inverte o sentido do limite (A17) |
| Equidade fraca (ação sempre habilitada acaba ocorrendo) e forte (habilitada intermitentemente); stuttering invalida progresso sem equidade | 22 | https://www.learntla.com/core/temporal-logic.html | sustenta |
| Quórum R+W>N não é linearizável por si; C de CAP é linearizabilidade e A exige resposta de todo nó que não falhou | 05, 23 | https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html | sustenta |

A referência arXiv 2604.15108 do tópico 16 também foi aberta e existe com título e data citados. Não abertos nesta revisão (ficam como "não confirmado", nunca como erro): Paxos Made Simple (base conceitual de A01; o defeito é demonstrado por execução), artigo do R* (A07), corpo do artigo PBS, artigo HAT, PNUTS (85% das escritas na mesma região), TAO (12,1 ms e 74,4 ms), Abadi PACELC (contagem de formas em A13).

## Cobertura
| Tópico | Lido por inteiro | Achados |
|---|---|---|
| INDICE | sim | sem achados |
| 01 | sim | A01 |
| 02 | sim | A16 |
| 03 | sim | A02 |
| 04 | sim | sem achados |
| 05 | sim | sem achados firmes |
| 06 | sim | sem achados (a lacuna de operação com resultado desconhecido no teste de histórico está em A14) |
| 07 | sim | A08 |
| 08 | sim | A18 |
| 09 | sim | sem achados |
| 10 | sim | A12 |
| 11 | sim | A04 |
| 12 | sim | A03 |
| 13 | sim | A07 |
| 14 | sim | A05 |
| 15 | sim | A06 |
| 16 | sim | A11 |
| 17 | sim | A09 |
| 18 | sim | A10 |
| 19 | sim | sem achados |
| 20 | sim | sem achados |
| 21 | sim | A13, A17 |
| 22 | sim | A14 |
| 23 | sim | A15 |

## Temas ausentes do Atlas
- **Replicação em cadeia (chain replication):** alternativa a quórum para armazenamento linearizável com leitura na cauda e reconfiguração por serviço de coordenação externo. Nenhuma ocorrência em `assuntos/` (grep por "chain replication" e "replicação em cadeia"). Caberia como seção de `09-quoruns.md` ou de `12-consenso-e-maquina-de-estados-replicada.md`.
- **Consenso sem líder fixo (família EPaxos) e seu custo em área ampla:** só há uma menção incidental fora deste assunto. O tópico 12 e o 21 assumem líder único; a alternativa mudaria a regra "líder na região de maior escrita". Nenhuma ocorrência de "EPaxos" em `assuntos/`. Lacuna de baixo impacto para o público do Atlas.

## Veredito
Assunto de qualidade alta nos conceitos, regras e tabelas de decisão. A aritmética (quóruns N=5 e N=9, fórmula de defasagem, ppm de relógio) confere por recálculo; das 15 afirmações da conferência factual, 11 são sustentadas por inteiro pela fonte aberta e 4 em parte (A03, A16, A17 e os números do PBS) e nenhuma regra do corpo foi desmentida. FLP, PACELC, artigo PBS, HAT e os números de PNUTS e TAO não foram reabertos. Nos vizinhos, a comparação por grep das regras de quórum, fencing, exactly-once, outbox, deduplicação, ler as próprias escritas e detecção de falhas achou uma única divergência (A18). O problema está concentrado nos blocos "Exemplo agnóstico": 15 dos 18 achados estão em pseudocódigo que quebra quando executado com falha ou concorrência, vários contradizendo regras DEVE do próprio tópico. Os três mais importantes:
1. **A07 (tópico 13):** o coordenador de 2PC responde ABORT a uma consulta enquanto ainda pode decidir COMMIT, quebrando a atomicidade.
2. **A03 (tópico 12):** o esboço de Raft avança o índice de commit do seguidor além do que o líder confirmou e adota termo sem persistir nem limpar o voto.
3. **A01 (tópico 01):** o exemplo de "decisão por maioria" aceita proposta sem fase de preparo e decide dois valores na mesma posição.
Recomendação: corrigir os exemplos dos tópicos 01, 12 e 13 antes de qualquer outra coisa e adotar, para todo exemplo de protocolo, o teste que o tópico 22 prescreve (traçar com queda entre cada par de passos).
