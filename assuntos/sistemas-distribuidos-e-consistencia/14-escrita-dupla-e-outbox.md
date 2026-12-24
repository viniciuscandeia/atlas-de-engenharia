---
assunto: sistemas-distribuidos-e-consistencia
topico: escrita-dupla-e-outbox
resumo: Por que gravar estado e publicar mensagem em dois sistemas sem transação comum diverge, e como o outbox transacional, a retransmissão e o inbox eliminam o problema com entrega pelo menos uma vez e ordem por agregado.
quando_ler: ao desenhar um serviço que muda estado e precisa avisar outros serviços, ao ver evento perdido ou fantasma em produção, ao escolher entre varredura e leitura do log para retransmitir, ao operar a tabela de outbox
relacionados: [sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas, sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/08-garantias-de-sessao, sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, banco-de-dados/23-cdc-captura-de-mudancas, mensageria-e-processamento-assincrono]
---
# Problema da escrita dupla e padrão outbox

## Conceitos

**Escrita dupla (dual write).** O código de um mesmo comando grava em dois sistemas independentes que não participam de uma transação comum: tipicamente o banco que guarda o estado e o broker (ou índice, cache, serviço externo) que recebe a notificação. Não existe operação atômica sobre os dois. Cada gravação pode ter sucesso ou falhar sozinha, e o processo pode morrer entre elas.

**Por que nenhuma ordem de gravação resolve.** Há duas ordens possíveis e cada uma tem uma janela fatal:

| Ordem | Falha | Resultado |
|---|---|---|
| 1. Confirmar no banco, depois publicar | Processo cai, rede falha ou broker recusa entre os dois passos | Estado mudou e **nenhum evento existe**: evento perdido. Consumidores nunca saberão. |
| 2. Publicar, depois confirmar no banco | Confirmação falha, transação sofre rollback ou processo cai | Evento publicado para um estado que **nunca existiu**: evento fantasma. |
| 2'. Publicar dentro da transação, antes do commit | Mesmo que a ordem 2, mais mensagem visível antes do estado | Consumidor lê o banco e ainda não vê o dado do evento. |
| 3. Qualquer ordem com nova tentativa | A resposta do broker se perde (timeout), mas a mensagem entrou | A nova tentativa **duplica** o evento. O emissor não distingue "não chegou" de "chegou e a confirmação se perdeu". |

Há ainda uma falha que **não é crash**: concorrência. Dois escritores A e B atualizam o mesmo item; no banco chega A e depois B, no segundo sistema chega B e depois A. Todas as gravações têm sucesso, nenhum erro é emitido e os dois sistemas ficam **divergentes de forma permanente**, até que alguém regrave o item. Tentar compensar com tentativas, rollback manual ou ordem "mais segura" não elimina a janela, só a desloca.

Resumo do diagnóstico: o problema não é falta de tratamento de erro. É a **ausência de um ponto único de decisão** sobre "o fato aconteceu".

**Saídas possíveis.**

1. Transação distribuída (commit atômico entre os dois sistemas): em geral indisponível no broker, acopla disponibilidade dos dois e tem custo de coordenação. Ver [commit atômico e transações distribuídas](./13-commit-atomico-e-transacoes-distribuidas.md).
2. **Um único escritor, o resto derivado.** Gravar somente em um sistema e fazer os demais lerem dele em ordem. Duas variantes: o **banco** é a fonte e o log de commits dele alimenta os outros (captura de mudanças); ou um **log de eventos** é a fonte e o banco passa a ser uma visão derivada dele (publicação a partir do log como fonte da verdade).
3. **Outbox transacional.** Variante prática da saída 2 quando já existe um banco com transações locais: a intenção de enviar a mensagem vira uma linha no mesmo banco, na mesma transação da mudança de estado. A publicação passa a ser um segundo passo assíncrono, repetível e idempotente.

**Modelo mental do outbox.** Dois efeitos em sistemas diferentes viram **uma transação local atômica** (estado + registro da intenção) **mais uma entrega assíncrona confiável** (retransmissor). A atomicidade fica garantida pelo banco; a entrega fica garantida por repetição até confirmação, o que produz entrega **pelo menos uma vez**. Duplicatas são tratadas no receptor (inbox ou idempotência natural). Esse arranjo é a aplicação concreta do princípio de que, entre escopos que não compartilham transação, a mensagem deve ser enfileirada transacionalmente com a mudança de estado e entregue de forma assíncrona, com receptor idempotente.

**Componentes.**

- **Emissor**: o código de negócio que muda o estado e insere a linha de outbox.
- **Tabela de outbox**: linhas imutáveis, uma por mensagem, no mesmo banco (e, se o banco isola por esquema ou partição, no mesmo escopo transacional) dos dados de negócio. Em bancos de documentos sem transação multi-registro, o equivalente é uma lista de mensagens pendentes dentro do próprio registro alterado.
- **Retransmissor (relay)**: lê a outbox e publica. Duas formas: **varredura periódica** (polling publisher) ou **leitura do log de transações** (log tailing).
- **Receptor idempotente**, com ou sem **inbox**: tabela de mensagens já processadas, atualizada na mesma transação do efeito.

**O que o outbox não resolve.** Ele garante que *a mudança de estado e a intenção de publicar são atômicas* dentro de um banco. Não garante entrega exatamente uma vez ponta a ponta (ver [a ilusão do exactly-once](./18-ilusao-do-exactly-once.md)), não define o formato do evento (ver [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/)), não implementa a captura de mudanças em si (ver [CDC](../banco-de-dados/23-cdc-captura-de-mudancas.md)), não substitui uma saga para coordenar vários serviços (ver [saga](./15-saga.md)) e não é event sourcing: no outbox o estado atual continua sendo a fonte da verdade e o evento é um aviso derivado. Entrega semântica em brokers, filas mortas e deduplicação no broker pertencem ao assunto de mensageria.

### Desenho da tabela de outbox

Esquema neutro mínimo:

```sql
CREATE TABLE outbox (
  seq            BIGINT       NOT NULL,  -- sequência monotônica crescente de inserção
  id             VARCHAR(36)  NOT NULL,  -- id único e estável da mensagem (chave de deduplicação)
  aggregate_type VARCHAR(100) NOT NULL,  -- raiz de agregado; define o destino lógico
  aggregate_id   VARCHAR(100) NOT NULL,  -- chave de ordenação e de roteamento
  aggregate_ver  BIGINT,                 -- versão do agregado que gerou a mensagem (opcional, ajuda o consumidor)
  event_type     VARCHAR(100) NOT NULL,
  payload        TEXT         NOT NULL,  -- contrato publicado, não o modelo interno
  created_at     TIMESTAMP    NOT NULL,
  published_at   TIMESTAMP,              -- nulo = pendente (só varredura)
  attempts       INT          NOT NULL DEFAULT 0,
  status         VARCHAR(20)  NOT NULL DEFAULT 'PENDING', -- PENDING | PUBLISHED | QUARANTINED
  PRIMARY KEY (seq)
);
CREATE UNIQUE INDEX outbox_id ON outbox (id);
CREATE INDEX outbox_pending ON outbox (status, seq);  -- varredura barata
```

Pontos de desenho: o `id` nasce na transação do emissor (não no retransmissor) para que toda republicação carregue o mesmo identificador; `aggregate_id` vira a chave de ordenação; o `payload` é escrito explicitamente como contrato, desacoplado das tabelas internas.

## Regras

1. **DEVE** gravar a mudança de estado e a linha de outbox na **mesma transação local, no mesmo banco**. Porque: é a única forma de a intenção de publicar existir se e somente se o estado confirmar; outbox em outro banco recria a escrita dupla.
2. **DEVE** tratar a entrega como **pelo menos uma vez** e exigir receptor idempotente. Porque: o retransmissor pode publicar e cair antes de registrar que publicou, e a mesma mensagem sai de novo ao reiniciar.
3. **DEVE** gerar o identificador da mensagem na transação do emissor e mantê-lo em todas as republicações. Porque: é a chave de deduplicação do receptor; um id novo a cada envio torna a deduplicação impossível.
4. **DEVE** usar o identificador do agregado como chave de ordenação e garantir que mensagens do mesmo agregado sejam retransmitidas em série, sem publicações concorrentes em voo para a mesma chave. Porque: ordem só é garantida por chave; envios paralelos da mesma chave podem inverter na chegada.
5. **DEVE** ordenar a retransmissão por uma sequência atribuída pelo banco, **nunca** por relógio de parede (`created_at`) do emissor. Porque: relógios divergem entre instâncias e dois commits no mesmo milissegundo ficam ambíguos (ver [relógios físicos](./02-relogios-fisicos-e-incerteza-de-tempo.md)).
6. **DEVE** tratar o buraco de sequência na varredura: valores de sequência são atribuídos na inserção, mas **a visibilidade se dá no commit**, e uma transação mais lenta pode confirmar uma linha de `seq` menor depois de o retransmissor já ter lido uma de `seq` maior. Porque: um cursor "último seq lido" pula essas linhas para sempre. Mitigações em Decisões.
7. **DEVE** persistir o progresso do retransmissor (marca de publicado, ou posição no log) **depois** da confirmação do broker, nunca antes. Porque: marcar antes transforma falha em perda silenciosa; marcar depois só produz duplicata, tolerável pela regra 2.
8. **DEVE** executar a gravação do efeito no receptor e o registro do identificador processado na mesma transação local do receptor (inbox), ou tornar o efeito naturalmente idempotente. Porque: processar e marcar em transações separadas recria a escrita dupla no lado do consumidor.
9. **DEVE** monitorar o atraso de retransmissão (idade da mensagem pendente mais antiga) e alertar por limite. Porque: a falha típica do outbox é silenciosa: o sistema para de propagar e nenhum erro aparece na transação do usuário.
10. **DEVE** definir política para mensagem que falha repetidamente (limite de tentativas, quarentena, alerta) antes de ir para produção. Porque: com ordem por agregado, uma mensagem envenenada bloqueia todas as seguintes daquele agregado.
11. **DEVE** definir retenção e limpeza da tabela de outbox e da tabela de inbox. Porque: crescem sem limite, degradam índices e a varredura, e pressionam armazenamento do banco primário.
12. **DEVERIA** centralizar a inserção na outbox em um ponto da camada de domínio ou de persistência (por exemplo, registrar eventos no agregado e persisti-los junto com ele). Porque: o ponto fraco declarado do padrão é o desenvolvedor esquecer de inserir a mensagem após alterar o banco.
13. **DEVERIA** publicar um contrato explícito no `payload`, versionado, e não um espelho da linha alterada. Porque: o evento é API do produtor e acoplá-lo ao modelo interno bloqueia refatorações (ver [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/)).
14. **DEVERIA** incluir a versão do agregado na mensagem quando o consumidor precisar detectar reordenação ou perda. Porque: permite descartar mensagem obsoleta e identificar lacuna sem depender só da ordem do canal. Pular versões só é seguro quando cada mensagem traz o estado completo; com mensagem incremental, a lacuna retém a chave até a versão que falta chegar (ver [particionamento e ordem](../mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores.md)).
15. **DEVERIA** manter a transação do emissor curta e sem chamadas externas. Porque: transação longa atrasa a visibilidade das linhas de outbox e pode segurar o horizonte seguro de leitura do retransmissor.
16. **DEVERIA** projetar a interface assumindo defasagem entre a escrita e a chegada do evento. Porque: o efeito derivado só aparece depois do retransmissor; quem precisa ler a própria escrita deve ler da fonte (ver [garantias de sessão](./08-garantias-de-sessao.md) e [consistência eventual na prática](./07-consistencia-eventual-na-pratica.md)).
17. **EVITAR** publicar diretamente do código de negócio "como otimização" em paralelo ao outbox. Porque: reintroduz as duas janelas e gera duplicata mais ordem imprevisível.
18. **EVITAR** apagar a linha de outbox antes de confirmar a publicação (na varredura). Porque: perde a mensagem se a publicação falhar. Na leitura do log, apagar a linha na mesma transação que a inseriu é seguro porque o log já registrou a inserção.
19. **EVITAR** assumir ordem global entre agregados ou entre tipos de mensagem. Porque: a garantia é por chave; ordem total exige canal único serial e destrói paralelismo.
20. **EVITAR** colocar na outbox dados sensíveis em claro ou payloads grandes. Porque: a tabela vira cópia duradoura e quente de dados, com custo de I/O no caminho da transação de negócio. Prefira referência e identificadores quando o consumidor puder buscar o dado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Estado e mensagem precisam ser atômicos e há um banco transacional local | Outbox transacional | Se o estado não vive em banco transacional, usar o log de eventos como fonte (linha abaixo) |
| Cada comando precisa produzir mensagem e há transação local, mas o destino não participa de commit atômico | Outbox + receptor idempotente | Commit atômico distribuído só se todos os participantes o suportam e o acoplamento de disponibilidade é aceito |
| Latência de propagação tolerada é de centenas de milissegundos a segundos, volume moderado, banco sem acesso ao log | **Varredura** periódica | Se a latência precisa ser de dezenas de milissegundos ou o volume é alto, leitura do log |
| Latência baixa, volume alto, o banco expõe o log de transações e a equipe opera o componente de captura | **Leitura do log** (a ordem de commit vem de graça) | Varredura, aceitando custo de consulta e atraso do intervalo |
| Varredura com várias instâncias do retransmissor | Particionar por hash do agregado (cada partição tem um único leitor ativo) ou eleger líder/arrendamento; reivindicar lote sem bloquear linhas já reivindicadas | Uma instância ativa com standby, se o volume permitir |
| Varredura sujeita a buraco de sequência | Ler só linhas abaixo do horizonte seguro (menor sequência de transação ainda aberta), ou reler uma janela de segurança com deduplicação, ou usar sequência atribuída no commit | Escritor serializado por agregado, de modo que o buraco só ocorra entre agregados distintos |
| Consumidor precisa de ordem por agregado | Chave de ordenação = id do agregado; um publicador serial por chave; versão do agregado na mensagem | Consumidor reordena por versão se o canal não garante ordem |
| Receptor tem efeito naturalmente idempotente (atribuição de valor absoluto com checagem de versão, upsert) | Dispensar inbox; usar a versão para ignorar mensagem antiga | Inbox com chave (consumidor, id da mensagem) na mesma transação do efeito |
| Efeito do receptor é incremento, cobrança, envio externo | Inbox obrigatório, ou chave de idempotência repassada ao sistema externo | Nunca confiar apenas em "o broker não duplica" |
| Mensagem falha N vezes seguidas | Quarentena com alerta e **decisão explícita**: pular (e aceitar perda dessa mensagem), manter bloqueado o agregado, ou parar o retransmissor | Retentar indefinidamente só se o erro for comprovadamente transitório |
| Limpeza da outbox | Varredura: apagar em lote após publicado + retenção curta para diagnóstico; ou descartar partições antigas por tempo. Leitura do log: inserir e apagar na mesma transação (a tabela fica vazia; o log guarda o histórico) | Manter para reprocessamento só se houver política de retenção explícita |
| Precisa reprocessar o histórico de mensagens | Retenção maior na outbox ou, de preferência, reprocessar a partir do broker com retenção longa | Reconstruir a partir do estado atual publicando eventos de snapshot, se o contrato permitir |
| O sistema precisa que **o log seja a fonte**, e os bancos, visões | Gravar somente no log ordenado, e cada armazenamento consome em ordem; aceitar ausência de leitura da própria escrita no banco | Outbox, quando o banco já é a fonte e há restrições (unicidade, integridade) que exigem decisão síncrona |
| Mensagem destinada a chamada externa (API de terceiro) e não a broker | Mesmo outbox, com o retransmissor fazendo a chamada com chave de idempotência estável | Se o terceiro não suporta idempotência, tratar o efeito como "talvez duas vezes" e reconciliar (ver [reserva e reconciliação](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)) |

**Varredura × leitura do log, em resumo**

| Critério | Varredura periódica | Leitura do log de transações |
|---|---|---|
| Latência | Limitada pelo intervalo de varredura (mais curto = mais carga) | Próxima do commit |
| Carga no banco | Consultas repetidas na tabela, mesmo ociosa; escrita extra para marcar publicado/apagar | Leitura sequencial do log; sem consulta na tabela |
| Ordem | Precisa de sequência e tratamento do buraco de visibilidade | Ordem de commit nativa |
| Portabilidade | Qualquer banco relacional (SQL padrão) | Específica do banco; mais difícil de operar |
| Duplicatas | Janela entre publicar e marcar | Janela entre publicar e persistir posição |
| Falha típica | Varredura lenta com tabela inchada; buraco de sequência | Posição perdida; retenção do log no primário cresce se o leitor para |
| Quando preferir | Volume baixo/moderado, simplicidade, banco sem acesso ao log | Volume alto, latência baixa, equipe com maturidade operacional |

> Nota (posição minoritária): parte dos autores trata a leitura do log como "mais correta" por eliminar o buraco de ordenação e a carga de consulta, e considera a varredura uma solução provisória. A posição dominante na prática é começar pela varredura em volume moderado, por ser portátil e fácil de operar, e migrar para o log quando latência ou carga justificarem. Em ambos os casos a garantia é a mesma (pelo menos uma vez, ordem por chave).

> Nota (posição minoritária): para quem aceita abrir mão da leitura da própria escrita e de restrições síncronas, existe a alternativa de tornar o log ordenado a única fonte de escrita e derivar os bancos dele, sem outbox. A posição dominante em sistemas já baseados em banco relacional é manter o banco como fonte e usar outbox ou captura de mudanças, porque preserva transações e restrições locais.

## Checklist

**Ao planejar**

- [ ] Listei todos os pares (estado local, efeito externo) do comando e identifiquei quais exigem atomicidade.
- [ ] Escolhi explicitamente: outbox, captura de mudanças sobre o banco-fonte ou log como fonte. Não restou escrita dupla.
- [ ] A tabela de outbox está no mesmo banco e escopo transacional dos dados de negócio.
- [ ] Defini chave de ordenação (agregado) e o que acontece se a ordem for perdida.
- [ ] Defini forma do retransmissor (varredura ou log), instâncias ativas e como se evita publicação concorrente para a mesma chave.
- [ ] Tratei o buraco de sequência de visibilidade (se varredura).
- [ ] Defini política de duplicata: inbox ou idempotência natural em **cada** consumidor.
- [ ] Defini retenção da outbox e da inbox, e quem faz a limpeza.
- [ ] Defini métricas e alertas: idade da pendente mais antiga, contagem de pendentes, tentativas, taxa de publicação, tamanho da tabela e do log retido.
- [ ] Defini política de quarentena e de reprocessamento, com quem decide.
- [ ] A interface não presume que o efeito derivado já exista logo após a escrita.

**Ao revisar**

- [ ] Todo caminho que muda o estado relevante insere a linha de outbox (inclusive correções administrativas, jobs e importações).
- [ ] Nenhum código publica no broker dentro ou fora da transação por fora do retransmissor.
- [ ] O identificador da mensagem é gerado antes do commit e preservado nas republicações.
- [ ] Progresso do retransmissor é registrado somente após confirmação do destino.
- [ ] Ordenação não depende de relógio de parede.
- [ ] Cada consumidor registra o identificador processado na mesma transação do efeito (ou prova idempotência natural).
- [ ] Há teste que mata o retransmissor entre publicar e marcar e confirma que a duplicata é inofensiva.
- [ ] Há teste de rollback: a transação que falha não deixa linha de outbox nem mensagem publicada.
- [ ] A limpeza não apaga mensagem ainda não publicada.
- [ ] Mensagem em quarentena bloqueia as seguintes do mesmo agregado até liberação explícita.
- [ ] Existe painel/alerta de atraso de retransmissão com limite acordado e dono.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Código faz `salvar(); publicar();` em sequência e há bug recorrente de "evento não chegou" | Trocar `publicar()` por inserção na outbox na mesma transação de `salvar()` |
| Código publica antes do commit para "ganhar latência" e consumidores veem eventos sem estado correspondente | Publicar só pelo retransmissor, após o commit |
| Tabela de outbox em banco diferente do dado de negócio | Mover para o mesmo banco ou usar outro mecanismo (log como fonte) |
| Retransmissor lê com cursor "último seq lido" e mensagens somem esporadicamente sob carga | Ler só abaixo do horizonte seguro, ou reler janela com deduplicação, ou usar leitura do log |
| Várias instâncias do retransmissor leem a mesma faixa e eventos do mesmo agregado chegam fora de ordem | Particionar por agregado, um leitor ativo por partição, ou arrendamento |
| Ordenação por `created_at` | Ordenar por sequência atribuída pelo banco |
| Marca "publicado" gravada antes de a confirmação do destino | Marcar depois; aceitar duplicata |
| Consumidor sem inbox e sem idempotência (cobra duas vezes após redelivery) | Inbox na mesma transação do efeito, ou chave de idempotência |
| Inbox gravada em transação separada do efeito | Unificar em uma transação local do consumidor |
| Tabela de outbox cresce indefinidamente, varredura degrada | Limpeza em lote ou partições por tempo; índice parcial sobre pendentes |
| Uma mensagem envenenada para toda a propagação de um agregado (ou de tudo) | Limite de tentativas, quarentena, alerta, decisão documentada sobre pular ou bloquear |
| Retransmissor parado há horas e ninguém percebe | Métrica de idade da pendente mais antiga com alerta |
| Leitura do log com leitor parado e disco do primário enche por retenção do log | Alerta de atraso do leitor, limite de retenção, plano de ressincronização |
| Payload espelha a linha do banco; renomear coluna quebra consumidores | Contrato explícito versionado no `payload` |
| Uma transação longa mantém linhas de outbox invisíveis e atrasa tudo | Encurtar a transação; nada de chamada externa dentro dela |
| Desenvolvedor esquece de inserir na outbox em um caminho novo | Centralizar o registro do evento na camada de persistência/domínio; teste que cobre todos os caminhos de escrita |
| Equipe diz "outbox dá exactly-once" | Dizer "pelo menos uma vez" e exigir receptor idempotente (ver [exactly-once](./18-ilusao-do-exactly-once.md)) |
| Evento usado para alimentar leitura imediata do próprio usuário | Ler da fonte; usar garantia de sessão; mostrar estado pendente |

## Exemplo agnóstico

**1. Lado do emissor (uma transação local)**

```
function criarPedido(cmd):
    transacao_local:                 # em alteração, travar a linha do agregado antes de inserir na outbox
        pedido = novoPedido(cmd)
        pedido.versao = 1
        gravar(pedido)
        inserir outbox(
            id            = novoIdUnico(),
            aggregate_type= "Pedido",
            aggregate_id  = pedido.id,
            aggregate_ver = pedido.versao,
            event_type    = "PedidoCriado",
            payload       = contrato(pedido),
            status        = "PENDING")
    # commit: ou os dois existem, ou nenhum
    # nenhuma chamada ao broker aqui
```

**2. Retransmissor por varredura (um líder ativo por partição de agregados)**

```
loop a cada intervalo curto:
    limite    = maxSeq() + 1                                         # ler ANTES das transações abertas
    horizonte = min(limite, menorSequenciaDeTransacaoAindaAberta() ?? limite)   # evita buraco de visibilidade
    lote = SELECT * FROM outbox o
           WHERE status = 'PENDING' AND seq < horizonte AND hash(aggregate_id) % N = minhaParticao
             AND NOT EXISTS (SELECT 1 FROM outbox q          # agregado com quarentena fica bloqueado
                             WHERE q.aggregate_id = o.aggregate_id AND q.status = 'QUARANTINED' AND q.seq < o.seq)
           ORDER BY seq LIMIT 100
    para cada grupo de lote agrupado por aggregate_id, em ordem de seq:
        para cada msg do grupo:
            ok = publicar(destino = msg.aggregate_type,
                          chave   = msg.aggregate_id,
                          id      = msg.id,
                          corpo   = msg.payload)         # aguarda confirmação antes da próxima da mesma chave
            se ok:
                UPDATE outbox SET status = 'PUBLISHED', published_at = agora() WHERE seq = msg.seq
            senão:
                UPDATE outbox SET attempts = attempts + 1 WHERE seq = msg.seq
                se msg.attempts + 1 >= LIMITE:
                    UPDATE outbox SET status = 'QUARANTINED' WHERE seq = msg.seq
                    alertar(msg)
                parar o grupo      # preserva a ordem do agregado
    # se o processo cair entre publicar e UPDATE, a mensagem sai de novo: duplicata esperada

# decisão explícita e registrada de quem responde pela quarentena; o retransmissor nunca a toma sozinho
liberar(seq, 'REENVIAR'): status = 'PENDING', attempts = 0     # volta a ser a primeira do agregado
liberar(seq, 'PULAR'):    status = 'SKIPPED'                   # as seguintes saem; o consumidor verá a lacuna de versão
```

**3. Variante com leitura do log**

```
transacao_local:
    gravar(estado)
    inserir outbox(...)
    apagar outbox WHERE id = <mesma linha>      # tabela fica vazia; o log registrou a inserção
# componente de captura lê o log em ordem de commit,
# transforma cada INSERT na outbox em mensagem (chave = aggregate_id) e persiste a posição lida
# depois da confirmação do destino; ignora o DELETE
```

**4. Receptor com inbox**

```
function aoReceber(msg):
    transacao_local:
        se existe inbox(consumidor = EU, message_id = msg.id):
            retornar             # duplicata: já processada
        ultima = lerETravarVersaoAplicada(msg.aggregate_id)
        se msg.aggregate_ver <= ultima:
            inserir inbox(EU, msg.id); retornar     # já aplicada, ou superada por estado completo mais novo
        se msg é incremental e msg.aggregate_ver > ultima + 1:
            reterNaFilaLateral(msg); contar("lacuna")   # durável; drenada quando a versão que falta chegar
            inserir inbox(EU, msg.id); retornar
        aplicarEfeito(msg)       # mudança de estado local do consumidor
        gravarVersaoAplicada(msg.aggregate_id, msg.aggregate_ver)
        inserir inbox(consumidor = EU, message_id = msg.id, processada_em = agora())
    # commit: efeito, versão e marca são atômicos
    # a lacuna só é detectável se cada evento do agregado recebe a sua própria versão, sem saltos
    confirmarAoCanal(msg)        # se cair antes disso, o canal reentrega e a inbox absorve
```

**5. Operação**

```
métricas por consumidor e produtor:
    atraso_retransmissao = agora() - min(created_at) dos PENDING
    pendentes            = count(status = PENDING)
    quarentenadas        = count(status = QUARANTINED)
    tentativas_max       = max(attempts)
    tamanho_tabela, tamanho_log_retido
limpeza:
    apagar em lote PUBLISHED com published_at < agora() - RETENCAO
    apagar inbox com processada_em < agora() - JANELA_MAXIMA_DE_REENTREGA
reprocessamento:
    dentro da retenção da inbox: republicar com o mesmo id; os consumidores deduplicam
    além dela: a inbox já esqueceu o id; só com efeito protegido por versão do agregado (aggregate_ver)
               ou com consumidor novo que reconstrói do zero
```

Invariantes verificáveis: (a) toda linha de negócio confirmada tem sua mensagem de outbox (ou nenhuma delas existe); (b) para cada agregado, a ordem da primeira publicação segue a de commit (vale porque a linha do agregado é travada antes de a mensagem receber `seq`); (c) nenhuma mensagem é marcada publicada sem confirmação do destino; (d) efeito do consumidor aplicado no máximo uma vez por `id`.

## Referências

**Livros**

- Chris Richardson, *Microservices Patterns*, cap. 3 (Interprocess communication, seção de mensageria transacional) e cap. 4 (Sagas) — (não aberto: citado por conhecimento consolidado) — embasa: padrões Transactional Outbox, Polling Publisher e Transaction Log Tailing; a regra é confirmada pelas páginas abertas do site do autor listadas abaixo.
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrão Guaranteed Delivery — https://www.enterpriseintegrationpatterns.com/patterns/messaging/GuaranteedMessaging.html — embasa: persistir a mensagem antes de considerar o envio concluído.
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrão Idempotent Receiver — https://www.enterpriseintegrationpatterns.com/patterns/messaging/IdempotentReceiver.html — embasa: receptor que tolera a mesma mensagem várias vezes, por deduplicação explícita ou por semântica idempotente.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 11 (Stream Processing, "Keeping Systems in Sync") — (não aberto: citado por conhecimento consolidado) — embasa: escrita dupla, log como fonte e captura de mudanças; confirmado pelo post e pelo artigo do autor abaixo.

**Artigos/papers**

- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion* — https://www.cidrdb.org/cidr2007/papers/cidr07p15.pdf — embasa: entidades como escopo de transação, mensagens at-least-once, enfileiramento transacional da mensagem com a mudança de estado, receptor que lembra mensagens processadas.
- Martin Kleppmann, Alastair R. Beresford e Boerge Svingen, *Online Event Processing*, ACM Queue/CACM (2019) — https://martin.kleppmann.com/papers/olep-acm-queue.pdf e https://martin.kleppmann.com/2019/05/01/olep-cacm.html — embasa: escrita não atômica entre sistemas, append em log como operação atômica, processamento at-least-once e idempotência por identificador de evento, limite do exactly-once ao escrever em armazenamento externo.

**Blogs**

- Gunnar Morling, *Reliable Microservices Data Exchange With the Outbox Pattern* (Debezium blog, 2019) — https://debezium.io/blog/2019/02/19/reliable-microservices-data-exchange-with-the-outbox-pattern/ — embasa: desenho da tabela, chave de ordenação por agregado, entrega pelo menos uma vez, consumidor com registro de ids, limpeza por inserir-e-apagar no log, modos de falha e mensagem envenenada.
- Martin Kleppmann, *Using logs to build a solid data infrastructure (or: why dual writes are a bad idea)* — https://www.confluent.io/blog/using-logs-to-build-a-solid-data-infrastructure-or-why-dual-writes-are-a-bad-idea/ — embasa: corrida entre escritores que diverge sem erro, falha parcial, log ordenado como fonte da verdade, limites de consistência.

**Sites/guias de referência**

- microservices.io, padrão Transactional Outbox — https://microservices.io/patterns/data/transactional-outbox.html — embasa: problema, forças, solução, duplicatas e necessidade de consumidor idempotente.
- microservices.io, padrão Polling Publisher — https://microservices.io/patterns/data/polling-publisher.html — embasa: retransmissão por varredura, portabilidade e dificuldade de ordenar.
- microservices.io, padrão Transaction Log Tailing — https://microservices.io/patterns/data/transaction-log-tailing.html — embasa: retransmissão pelo log, dependência do banco e dificuldade de evitar duplicata.
