---
assunto: mensageria-e-processamento-assincrono
tipo: critica de conteudo
data: 2026-12-24
---
# Crítica: mensageria-e-processamento-assincrono

## Achados

### A01 · média · [julgamento] · `01-fundamentos-de-comunicacao-assincrona.md` › Conceitos (Absorção de picos) e Decisões 1
- **Problema:** "Dimensiona-se o consumidor para a carga média, não para o pico" e, na tabela, "Nivelar carga com fila e dimensionar consumidor para a média". Com capacidade igual à média, a utilização é 1: a fila formada no pico nunca drena e qualquer variação a faz crescer sem limite. O próprio tópico diz, logo abaixo, que "a recuperação exige capacidade extra por algum tempo depois da falha", e o 16 dimensiona por T = B / (μ − λ), que exige μ > λ.
- **Consequência:** quem segue a frase ao pé da letra entrega um sistema que acumula backlog a cada pico e nunca volta ao zero.
- **Correção:** "Dimensiona-se o consumidor acima da carga média, com folga suficiente para drenar o acúmulo do pico dentro do prazo aceite→conclusão (ver [16], T = B / (μ − λ)), e não para o pico." Ajustar a linha da tabela no mesmo sentido.
- **Fonte:** não se aplica (aritmética de filas; coerência com o tópico 16).
- **Destino:** aplicado: consumidor dimensionado acima da média, com folga para drenar no prazo e remissão ao 16, no conceito e na tabela.

### A02 · baixa · [verificável] · `01-fundamentos-de-comunicacao-assincrona.md` › Exemplo agnóstico (`aceitar_pedido`)
- **Problema:** o exemplo faz `existente = buscar_trabalho(chave_idempotencia)` e depois `inserir trabalho(...)`. Duas requisições simultâneas com a mesma chave passam juntas pela busca; a segunda estoura a restrição `unico` e o pseudocódigo não trata o erro. É o "consultar e depois inserir" que o 06 (regra 4) proíbe.
- **Consequência:** a repetição concorrente do cliente (o caso que a chave existe para cobrir) recebe erro em vez do mesmo identificador de trabalho.
- **Correção:** inserir primeiro e tratar a violação de unicidade: `tentar inserir; se violacao_de_unicidade: retornar aceito(buscar_trabalho(chave).id, ...)`.
- **Fonte:** não se aplica (seguimento do pseudocódigo).
- **Destino:** aplicado: inserção com chave única primeiro; só quem insere publica, e a repetição recebe o mesmo identificador.

### A03 · baixa · [verificável] · `02-modelos-de-troca-e-roteamento-de-mensagens.md` › Exemplo agnóstico (consumidor `faturamento`)
- **Problema:** `se ja_processado(msg.id): confirmar; retornar` seguido de `faturar(...)`, `enfileirar(...)`, `confirmar(msg)`. Ninguém grava a marca de processado; a verificação é leitura seguida de efeito, sem unicidade nem transação; e `enfileirar` fica fora de qualquer atomicidade com `faturar`. Com 3 réplicas na mesma fila (o cenário do exemplo), a reentrega concorrente fatura duas vezes. Contradiz o 06 (regras 3 e 4) e o 05 (escrita dupla).
- **Consequência:** o leitor copia um "idempotente" que não é; o texto de leitura do exemplo afirma "daí a idempotência".
- **Correção:** trocar por `em transacao: inserir_marca_unica(msg.id) (violação = duplicata: confirmar e sair); faturar; registrar_para_publicacao(emitir_nota)` ou reduzir a um comentário que remeta ao 06, sem fingir a implementação.
- **Fonte:** não se aplica (seguimento do pseudocódigo).
- **Destino:** aplicado: marca única, efeito e registro do comando derivado na mesma transação, com confirmação após o commit. Mesmo padrão corrigido no replicador do 11 e no consumidor do 05; comentário de chave única no 04.

### A04 · média · [julgamento] · `05-publicacao-confiavel-e-durabilidade-de-mensagens.md` › Decisões (linha "Latência de publicação é crítica ... e a perda tem custo")
- **Problema:** a ação é "Confirmação líder-apenas com réplicas síncronas rápidas". A expressão é contraditória: no nível "líder" (definido no próprio tópico) o intermediário responde sem esperar réplica alguma, então não existe "réplica síncrona" nesse modo. A linha também contradiz a regra 7 e o antipadrão "Nível de confirmação 'líder' com réplicas assíncronas para dados críticos", sem dizer quanta perda se aceita.
- **Consequência:** o leitor escolhe confirmação só do líder para dado com custo de perda acreditando ter replicação síncrona; perde o que foi confirmado em qualquer troca de líder.
- **Correção:** "Se a perda tem custo, mantenha confirmação por maioria/sincronizados e reduza a latência por outros meios (réplicas na mesma região de baixa latência, lote curto, confirmação assíncrona). Confirmação só do líder apenas se a perda das últimas mensagens em troca de líder estiver aceita e documentada."
- **Fonte:** não se aplica (contradição interna com a definição de níveis do tópico).
- **Destino:** aplicado: linha da tabela reescrita: manter maioria/sincronizados e reduzir latência por outros meios; líder só com perda aceita e documentada.

### A05 · média · [verificável] · `05-publicacao-confiavel-e-durabilidade-de-mensagens.md` › Exemplo agnóstico
- **Problema:** três falhas ao seguir o pseudocódigo. (1) `agendar_reenvio(p)` e o laço da partida são reenvio feito pela aplicação; a regra 6 diz que esse reenvio "recebe nova sequência e a dedupe do intermediário não o reconhece", mas o comentário afirma "consumidor ou intermediário deduplica". (2) O exemplo carrega `chave_ordem`, mas o reenvio agendado de `p1` acontece depois de `p2` da mesma chave já ter sido confirmada, e a partida reenvia `armazenamento_local.todos()` sem ordem definida: a ordem por destino quebra, contra a regra 11. (3) O teto é `agora() - p.criada_em > 30 s`: toda mensagem gravada no buffer durável durante uma indisponibilidade maior que 30 s (ou reenviada após reinício) vira `marcar_falha_definitiva`, o que anula o motivo do buffer persistente ("gravar em armazenamento durável local e reenviar depois").
- **Consequência:** quem copia o exemplo perde ordem em retentativa e descarta, em qualquer queda de mais de 30 s, justamente as mensagens que decidiu não perder.
- **Correção:** (1) comentar "só o consumidor deduplica o reenvio da aplicação"; (2) reenviar por `chave_ordem` em ordem de criação e bloquear as posteriores da mesma chave enquanto a anterior estiver pendente (ou declarar que o exemplo não preserva ordem); (3) separar o teto da tentativa do cliente (30 s) do prazo de vida da pendência no buffer (horas/dias, alinhado ao tamanho máximo do buffer), e só marcar falha definitiva pelo segundo.
- **Fonte:** não se aplica (seguimento do pseudocódigo contra as regras 6, 10 e 11 do próprio tópico).
- **Destino:** aplicado: despachante com um envio por vez por chave, na ordem de uma sequência local durável; chave retida em falha definitiva; prazo da tentativa separado do prazo de vida da pendência (também na regra 8); comentários dizem que só o consumidor deduplica o reenvio da aplicação.

### A06 · alta · [julgamento] · `07-particionamento-ordem-e-grupos-de-consumidores.md` › "Como uma mensagem que falha bloqueia..." (saída 5), Decisões e Exemplo; `09-dead-letter-queue-e-reprocessamento.md` › regras 38(c) e 39
- **Problema:** "Versão e 'última vence'", "descarte de eventos obsoletos" e, no exemplo, `se m.versao <= ultima_versao_aplicada(m.chave): descartar` aparecem como saída geral para ordem quebrada. Só o tópico 11 (regra 21) restringe a técnica a "mensagem de estado completo". Para evento incremental ou comando (item adicionado, débito, mudança parcial), descartar a versão menor é perder o efeito: a mensagem que foi à fila morta e é reinjetada depois de as seguintes terem sido aplicadas é jogada fora em silêncio. O exemplo do 07 ainda combina esse descarte com "DLQ e continua" e nunca detecta lacuna, embora a regra 9 do próprio tópico peça "detectar lacuna".
- **Consequência:** fluxo de eventos incrementais com fila morta perde atualizações sem erro, métrica nem alerta, e a reinjeção "bem-sucedida" não tem efeito.
- **Correção:** em 07 (saída 5 e linha da tabela) e 09 (regra 38c): "válido só quando cada mensagem carrega o estado completo da entidade ou é integralmente superada pelas seguintes; para eventos incrementais, use bloqueio da chave ou fila lateral por chave, ou ressincronize a entidade a partir da origem". No exemplo do 07: tratar `m.versao > ultima + 1` como lacuna (reter a chave e alertar) e contar os descartes por versão em métrica.
- **Fonte:** não se aplica (coerência com 03 regra 9 e 11 regra 21, que já fazem a restrição).
- **Destino:** aplicado. Em assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md, a regra 14 e o receptor do exemplo passam a tratar lacuna de mensagem incremental. Nesta pasta: descarte por versão restrito a mensagem de estado completo em 07 (conceito, saída 5, tabela, antipadrão), 09 (regras 38c e 39, antipadrão, reinjeção), 08 (regra 19, antipadrão), 06 (regra 12, tabela), 18 (tabela) e INDICE. Exemplo do 07 refeito para evento incremental: aplica só a versão seguinte, sob trava; lacuna e falha vão para fila lateral durável por chave, sem parar a partição; descartes e lacunas contados.

### A07 · média · [verificável] · `08-retentativas-no-consumidor-e-mensagens-venenosas.md` › Exemplo agnóstico
- **Problema:** `senao se tentativa >= max_tentativas ou nao orcamento.tentar(): enviar(destino_final, msg, motivo="TENTATIVAS_ESGOTADAS", ...)`. Quando o orçamento global de retentativas estoura (o caso típico é dependência fora do ar, com milhares de falhas juntas), o exemplo manda todas as mensagens para o destino final, com motivo falso. Contradiz a regra 12 do próprio tópico ("pausar o consumo quando a dependência estiver sabidamente indisponível"), o antipadrão "Todas as mensagens vão ao destino final de uma vez" e a regra 7 do 09 ("EVITAR enviar à fila morta falhas causadas por dependência indisponível"). O passo 3 também repete o padrão `ja_processado(...)` → `processar` → `registrar_processado` em passos separados (ver A03).
- **Consequência:** uma queda de dependência de minutos inunda a fila morta e obriga a reinjeção em massa, que o 09 trata como incidente à parte.
- **Correção:** separar os ramos: `se tentativa >= max_tentativas: destino_final(TENTATIVAS_ESGOTADAS)`; `senao se nao orcamento.tentar(): pausar_consumo(canal_origem, sondagem); retornar sem confirmar` (a mensagem fica na origem).
- **Fonte:** não se aplica (seguimento do pseudocódigo contra regras 12 do 08 e 7 do 09).
- **Destino:** aplicado: ramos separados: dependência indisponível ou orçamento esgotado pausam o canal e deixam a mensagem na origem, sem contar tentativa; só tentativas esgotadas vão ao destino final com esse motivo. Marca e efeito na mesma transação.

### A08 · baixa · [verificável] · `10-back-pressure-e-controle-de-fluxo.md` › Exemplo agnóstico (laço do consumidor)
- **Problema:** o `tentar` só tem o ramo "em erro transitório". Erro permanente não confirma nem rejeita: a mensagem fica não confirmada para sempre, ocupa uma das 20 vagas de `max_nao_confirmadas` e, após 20 mensagens assim, o consumidor para de receber sem erro algum.
- **Consequência:** consumidor travado em silêncio, com a fila crescendo; exatamente o sintoma que o tópico ensina a evitar.
- **Correção:** acrescentar `senão em erro permanente: enviar_para_fila_morta(msg, motivo); fila.confirmar(msg)` (ver 08 e 09).
- **Fonte:** não se aplica (seguimento do pseudocódigo).
- **Destino:** aplicado: todo erro tem desfecho: transitório ou não classificado volta com atraso até o limite; permanente ou esgotado vai à fila morta e só então é confirmado.

### A09 · baixa · [julgamento] · `11-anatomia-da-mensagem-e-padroes-de-transporte.md` › regra 15 e exemplo (limpeza do conteúdo externo)
- **Problema:** "manter a retenção do conteúdo maior que a expiração/retenção da mensagem" e, no exemplo, `removerOnde(idade > retencaoDaMensagem + folga ...)`. A mensagem vive mais que a retenção do canal de origem: a fila morta tem, por regra do 09 (regra 17), retenção maior que a da origem; o log pode ser relido dentro da retenção; e a reinjeção pode ocorrer dias depois.
- **Consequência:** mensagem reinjetada da fila morta ou relida do log aponta para conteúdo já apagado e vira falha permanente na reinjeção.
- **Correção:** "retenção do conteúdo ≥ a maior entre: retenção do canal, retenção da fila morta e janela de reprocessamento/replay, mais folga".
- **Fonte:** não se aplica (coerência com 09 regra 17 e 06 regra 8).
- **Destino:** aplicado: retenção do conteúdo maior que a maior entre canal, fila morta e janela de reprocessamento, na regra 15, nos checklists, no antipadrão e no exemplo.

### A10 · média · [verificável] · `12-jobs-em-background.md` › Exemplo agnóstico (passos 2 a 4)
- **Problema:** (1) `tentativas+=1` é feito na reivindicação e o passo 3, ao receber o sinal de término, faz "devolver j a pendente" sem desfazer a contagem. Cada implantação que interrompe o job consome uma tentativa; o passo 4 manda para `falho` e fila morta "ao ultrapassar o teto de tentativas". O job longo e retomável da regra 30 ("ambiente com implantações frequentes") morre por número de implantações, não por falha. (2) A proteção contra dono antigo é só `dono=eu`; a regra 22 pede "verificar dono e versão". Se `eu` for a identidade do processo e o mesmo processo reivindicar de novo o job após o recuperador devolvê-lo, a execução antiga travada passa no teste `dono=eu` e grava cursor e resultado por cima. (3) O ramo de cancelamento grava `estado=cancelado` sem a condição `dono=eu`.
- **Consequência:** jobs longos saudáveis vão para a fila morta após N implantações; duas execuções do mesmo job podem ambas concluir.
- **Correção:** na devolução graciosa, não contar tentativa (`tentativas-=1`, ou contador separado de interrupções); usar ficha de arrendamento única por reivindicação (`ficha = novo_id()` gravada na linha e exigida em toda atualização: `onde id=j.id E ficha=minha_ficha`), inclusive no cancelamento.
- **Fonte:** não se aplica (seguimento do pseudocódigo contra as regras 22 e 30 do próprio tópico).
- **Destino:** aplicado: ficha inteira que cresce a cada reivindicação, exigida em toda gravação (progresso, conclusão, devolução, cancelamento e falha); devolução graciosa não consome tentativa; regras 22 e 44 ajustadas.

### A11 · média · [verificável] · `14-agendamento-de-tarefas.md` › Exemplo agnóstico
- **Problema:** (1) Nenhum trecho grava o estado `EXECUTANDO`: o trabalhador vai de `ENFILEIRADO` direto a `CONCLUIDO`. Logo `existe_executando(t.id)` é sempre falso e a política `PROIBIR` nunca impede sobreposição; `execucao_atual(t.id)` de `SUBSTITUIR` também não acha nada. Mesmo corrigido, `PROIBIR` precisa considerar o disparo `ENFILEIRADO` ainda não iniciado. (2) O supervisor reenfileira todo disparo `EXECUTANDO` com `concluir_ate < agora` "com o MESMO id": se a execução original só está lenta, passa a haver duas execuções simultâneas (o `operacao_ja_feita` do trabalhador só fica verdadeiro no fim), o que viola a própria política de concorrência. (3) A queda entre o `INSERT` e o `fila.publicar` só é reparada quando `concluir_ate` vence, isto é, depois do prazo de conclusão inteiro, possivelmente além de `prazo_inicio_s`, que o trabalhador não verifica.
- **Consequência:** quem copia o exemplo acredita ter "proibir sobreposição" e não tem; execução lenta vira execução em dobro.
- **Correção:** trabalhador marca `EXECUTANDO` de forma condicional (`UPDATE ... SET estado=EXECUTANDO WHERE estado=ENFILEIRADO` e segue só se afetou 1 linha) e renova `concluir_ate` por sinal de vida; `PROIBIR` consulta `estado IN (ENFILEIRADO, EXECUTANDO)`; supervisor trata os dois estados separadamente (ENFILEIRADO sem início após prazo curto de publicação → reenfileirar; EXECUTANDO vencido → pedir cancelamento e só reenfileirar após a execução antiga perder o arrendamento); trabalhador descarta como `PULADO` se `agora - inst > prazo_inicio_s`.
- **Fonte:** não se aplica (seguimento do pseudocódigo contra as regras 5, 10 e 17 do próprio tópico).
- **Destino:** aplicado: exemplo refeito: início condicional com ficha e arrendamento renovado, prazo de conclusão separado e não renovável, PROIBIR considera ENFILEIRADO e EXECUTANDO sob trava da tarefa, SUBSTITUIR espera a anterior parar, publicação pendente marcada e refeita por processo próprio, supervisor trata os dois estados, prazo de início verificado pelo trabalhador. Regra 5 ajustada.


### A12 · baixa · [julgamento] · `06-consumidores-idempotentes-e-deduplicacao.md` › Conceitos (Janela de retenção) e regra sobre efeito externo com chave de idempotência

- **Problema:** o tópico dimensiona a janela do registro próprio (regra 8) pelo maior atraso possível de duplicata, mas, para efeito externo, manda apenas enviar ao provedor uma chave de idempotência determinística. Não diz que a retenção dessa chave no provedor também é finita e definida por ele, quase sempre menor que a retenção da fila morta e que o prazo de replay do consumidor.
- **Consequência:** uma reinjeção da fila morta ou um replay dias depois reenvia a mesma chave a um provedor que já a esqueceu; o efeito externo (cobrança, envio) é executado de novo, embora todas as regras do tópico tenham sido cumpridas.
- **Correção:** acrescentar regra: a janela efetiva de proteção de um efeito externo é o mínimo entre o registro próprio e a retenção da chave no provedor; para reentrega além dela, o resultado do efeito deve ficar gravado localmente (registro de "efeito concluído" com o identificador externo) e ser consultado antes de chamar o provedor. Alinha com a regra 11 de `sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md` (consultar o estado externo antes de repetir). A retenção do registro no lado de quem recebe a chave já está em `apis-e-contratos/12-idempotency-keys.md` e em `resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md` (regra 11); falta aqui a consequência para quem chama.
- **Fonte:** não confirmado em fonte primária (nenhuma documentação de provedor foi aberta); registrado como lacuna de raciocínio, sem número de retenção.
- **Destino:** aplicado: regra 10 e tabela passam a limitar a proteção ao prazo de guarda da chave no externo e exigem registro local do efeito concluído; exemplo guarda a chave única e o identificador externo e não chama às cegas depois do prazo.

### A13 · média · [verificável] · `16-operacao-e-dimensionamento-de-sistemas-de-filas.md` › Exemplo agnóstico (regra de escala automática)

- **Problema:** dois defeitos no pseudocódigo, contra o texto do próprio tópico. (1) O único sinal é o backlog (`desejado = ceil(profundidade / 600)`) e o piso é `minimo = 6` (120 msg/s). Com os números do exemplo (λ = 400 msg/s mantida, `N_regime = 34` calculado linhas acima), o laço só se estabiliza com acúmulo permanente: para sustentar as 20 réplicas que empatam com λ (20 × 20 = 400) é preciso profundidade acima de 19 × 600 = 11.400 mensagens, cerca de 28 s de idade constante e utilização 1, não os 0,6 de folga do dimensionamento. Piso abaixo do regime é legítimo em carga variável, mas o exemplo não diz que o sinal de backlog anula a folga calculada. (2) Na leitura literal, a condição de descida "senão se [desejado é] menor que todos os valores desejados dos últimos 10 min" é o inverso de uma janela de estabilização: é verdadeira quando o valor atual é um novo mínimo (um vale momentâneo) e falsa quando o desejado está constante ou oscila num patamar baixo (a comparação é estrita), caso em que as réplicas nunca descem.
- **Consequência:** quem copia a regra roda sem folga, com metade do objetivo de 60 s já consumida em regime, viola o objetivo em qualquer rajada e desce réplicas no vale (ou nunca desce). Contradiz as regras 10 e 12 do tópico.
- **Correção:** `desejado = max(ceil(lambda_medida * s / (c * u)), ceil(profundidade_pronta / alvo))`, ou piso igual ao regime quando a carga base é conhecida; na descida, `desejado_estavel = max(valores desejados dos últimos 10 min)` e descer para ele com o limite de 10% por passo. Dizer no texto que escala só por backlog estabiliza com fila de `latencia_alvo` de atraso.
- **Fonte:** não se aplica (aritmética e seguimento do pseudocódigo com os números do próprio exemplo).
- **Destino:** aplicado: réplicas = máximo entre regime (λ medida) e drenagem; descida para o maior desejado dos últimos 10 min, até 10% por passo; regra 12, fórmulas, seção de escala e INDICE dizem que backlog sozinho estabiliza com atraso.

### A14 · média · [julgamento] · `16-operacao-e-dimensionamento-de-sistemas-de-filas.md` › Migração de filas, tópicos ou intermediário (topologia no mesmo intermediário, passos 2 a 4)

- **Problema:** o procedimento manda publicar nos dois (passo 2), ligar consumidores novos no destino mantendo os antigos na origem (passo 3) e só trocar os produtores "quando a origem estiver vazia" (passo 4). Com escrita dupla e os dois grupos ativos, toda mensagem é processada duas vezes durante a janela inteira, e a origem nunca fica vazia enquanto os produtores ainda escrevem nela: a condição do passo 4 depende do passo que ela autoriza. A exigência de idempotência aparece só na subseção de troca de intermediário, não aqui.
- **Consequência:** efeito duplicado em 100% do tráfego da janela se o consumidor não deduplicar por um identificador comum às duas publicações; e operador preso esperando uma origem que não esvazia, ou que corta ao ver "idade zero" momentânea com mensagens ainda em voo.
- **Correção:** dentro do mesmo intermediário, dispensar a escrita dupla: criar o destino; trocar os produtores para o destino; deixar os consumidores antigos drenarem a origem até idade zero e zero em voo; ligar os consumidores novos (de imediato se não há ordem por chave, só depois da drenagem se há). Se a escrita dupla for mantida como opção, declarar que apenas um dos lados aplica efeito (o outro em modo sombra) ou que os dois compartilham o mesmo registro de deduplicação com o mesmo identificador de mensagem.
- **Fonte:** não se aplica (seguimento dos passos).
- **Destino:** aplicado: procedimento sem escrita dupla: trocar produtores, drenar a origem, ligar os novos consumidores conforme a ordem; condição de origem vazia definida; escrita dupla só para comparar, com um lado sem efeito ou deduplicação comum. Tabela ajustada.

### A15 · baixa · [julgamento] · `16-operacao-e-dimensionamento-de-sistemas-de-filas.md` › Regra 24 e Exemplo agnóstico (incidente)

- **Problema:** a regra 24 (desviar mensagens antigas e processar primeiro o fluxo vivo) não traz a condição de validade: em fluxo com ordem por chave, a mensagem antiga desviada é aplicada depois de uma mais nova da mesma chave. O exemplo aplica o desvio a uma fila de processamento de pedidos com 48 partições, carga que a própria tabela de decisões classificaria como não perecível ("drene tudo com capacidade extra gradual").
- **Consequência:** agente aplica o desvio como reação padrão a acúmulo e quebra a ordem por entidade ou atrasa indefinidamente trabalho que não perde valor.
- **Correção:** condicionar a regra 24 a "sem requisito de ordem por chave, ou com consumidor tolerante a reordenação (versão por entidade), e dado perecível"; no exemplo, trocar a carga por uma perecível ou justificar por que pedidos antigos podem esperar e como a ordem por pedido é preservada. Remeter a `07-particionamento-ordem-e-grupos-de-consumidores.md`. Os vizinhos já trazem a condição: `resiliencia-e-tolerancia-a-falhas/12` (regra 13: "quando há prazo de cliente") e `03` ("dados perdem valor com o tempo").
- **Fonte:** não se aplica.
- **Destino:** aplicado: regra 24, tabela e antipadrão condicionados a dado perecível e sem ordem por chave; exemplo de pedidos drena em ordem no teto de consumidores. Mesma condição na tabela e no antipadrão do 13.

### A16 · baixa · [julgamento] · `17-testes-de-sistemas-assincronos.md` › Regra 7 (sentinela)

- **Problema:** a sentinela só é ponto de sincronização se o consumidor a processa depois da mensagem sob teste. Isso vale com processamento serial por chave; não vale com consumidores concorrentes sem ordem, nem quando a mensagem testada entra na escada de retentativa não bloqueante recomendada em `08-retentativas-no-consumidor-e-mensagens-venenosas.md` (a sentinela passa à frente).
- **Consequência:** teste de ausência passa em falso: a sentinela é processada, a conferência roda, e o efeito indevido acontece depois.
- **Correção:** declarar a premissa na regra 7 (mesma chave de ordenação e caminho sem atraso) e a alternativa para os demais casos: esperar um sinal terminal da própria mensagem (registro de processada/descartada, confirmação observada no intermediário, entrada na fila de falhas).
- **Fonte:** não se aplica.
- **Destino:** aplicado: premissa da sentinela na regra 7 e alternativa por sinal terminal da própria mensagem; tabela, checklist e antipadrão ajustados.

### A17 · baixa · [verificável] · `17-testes-de-sistemas-assincronos.md` › Exemplo agnóstico (teste 6, backoff)

- **Problema:** o teste afirma `intervalos == [1s, 2s, 4s, 8s]`. O Atlas exige aleatoriedade na espera: `18` deste assunto, nos requisitos de prontidão ("espera crescente com aleatoriedade"), e `resiliencia-e-tolerancia-a-falhas/05`, regras 4 e 5 (jitter total como padrão), para onde o tópico `08` delega o algoritmo de espera. Com jitter, igualdade exata nunca vale; o teste só passa numa implementação que viola a regra.
- **Consequência:** quem copia o teste remove o jitter para fazê-lo passar, ou conclui que jitter não é testável.
- **Correção:** injetar a fonte de aleatoriedade junto com o relógio (semente fixa, como a regra 18 já pede) e afirmar a política: cada intervalo dentro de `[0, min(teto, base * 2^n)]`, ou igualdade exata com gerador determinístico declarado.
- **Fonte:** não se aplica (contradição interna entre tópicos do Atlas).
- **Destino:** aplicado: gerador aleatório com semente injetado; o teste afirma cada intervalo dentro de [0, min(teto, base × 2^n)]; regra 11 ajustada.

### A18 · baixa · [verificável] · `18-antipadroes-e-criterios-de-escolha-em-mensageria.md` › Exemplo agnóstico ("Desenho adequado")

- **Problema:** o desenho apresentado como correto tem quatro falhas. (1) `retransmissor()` publica toda linha da caixa de saída em `fila_trabalho` como `{idPedido}`, sem olhar `tipo`: a linha `notificar_cliente` volta para o consumidor `gerarRelatorio`, que vê `estado = "concluido"`, confirma e retorna. A notificação prometida no `202` nunca é enviada. (2) `solicitarRelatorio` insere com `idPedido = req.chaveIdempotencia`; a repetição do cliente com a mesma chave viola a unicidade e o tratador não devolve o pedido já aceito (mesmo padrão de A02). (3) O consumidor decide por leitura (`se p.estado em [...]`) e depois atualiza sem condição: duas entregas concorrentes (prazo de visibilidade estourado, antipadrão listado no próprio tópico) passam pela checagem e inserem duas linhas `notificar_cliente`. (4) A mensagem leva `ttl=24h` sem destino para expiradas: se expirar, o pedido fica em `aceito` para sempre.
- **Consequência:** cliente nunca notificado, erro em retentativa legítima e pedido órfão, no exemplo que o agente vai tomar como modelo.
- **Correção:** retransmissor roteia por `tipo` (fila de trabalho × canal de notificação) e leva o tipo na mensagem; `inserir ... em conflito: devolver 202 com o pedido existente`; `atualizar ... where id = p.id and estado = "aceito"` e só inserir na caixa de saída se uma linha foi afetada; expiração encaminhada à fila morta ou varredor que marca `expirado` os pedidos `aceito` além do prazo.
- **Fonte:** não se aplica (seguimento do pseudocódigo contra `06`, regras de unicidade e atomicidade).
- **Destino:** aplicado: retransmissor roteia por tipo; repetição com a mesma chave devolve o pedido existente; conclusão condicional ao estado `aceito` decide quem notifica; varredor expira pedidos presos (mensagem expirada, morta ou travada) e notifica.

### A19 · média · [verificável] · `16-operacao-e-dimensionamento-de-sistemas-de-filas.md` › Exemplo agnóstico (reposicionamento após correção de defeito)

- **Problema:** o exemplo não aplica a regra 9 do próprio tópico. Reposicionar de 16:30 para 14:00 cria acúmulo de 2,5 h × 400 msg/s = 3,6 milhões de mensagens. O passo 6 limita a taxa a "50% de mu": com μ = 800 msg/s (40 consumidores) são 400 msg/s, igual a λ; `μ − λ = 0` e o passo 7 ("terminar quando a posição alcançar o fim do log") nunca termina. Com a capacidade de regime (34 × 20 = 680) o limite é 340 msg/s e o atraso cresce. Mesmo sem limite, `T = 3.600.000 ÷ (800 − 400) = 9.000 s`: 2,5 h em que o tráfego vivo do mesmo grupo `pedidos-v2` fica horas atrasado, contra o objetivo de 60 s do exemplo. A tabela de decisões e o passo 3 do procedimento mandam grupo separado quando o reprocessamento convive com tráfego vivo; o exemplo reposiciona o grupo vivo sem dizer por quê. O passo 2 confere a retenção pela idade atual (2 min), quando o que importa é 14:00 estar dentro das 72 h.
- **Consequência:** runbook copiado deixa o consumo vivo atrasado sem prazo de término; o operador só percebe quando a idade não cai.
- **Correção:** calcular `B` e `T` no exemplo; reprocessar em grupo separado, com taxa limitada pela folga da dependência (`teto − consumo vivo`), aplicando só o efeito corrigido; ou, se o grupo vivo for reposicionado de propósito, declarar a parada aceita, usar a capacidade inteira e mostrar o `T` resultante. Trocar a checagem do passo 2 por "instante alvo dentro da retenção".
- **Fonte:** não se aplica (aritmética com os números do próprio exemplo). Coerente com `engenharia-de-dados-e-analitica/15`, regras 17, 19 e 23.
- **Destino:** aplicado: exemplo reprocessa em grupo separado, em intervalo fechado, com B e T calculados (6 consumidores livres, 8 h 20 min), retenção verificada pelo instante alvo e identidade própria de deduplicação; alternativa de reposicionar o grupo vivo com T = 9.000 s. Procedimento ajustado.

### A20 · baixa · [verificável] · `14-agendamento-de-tarefas.md` › Conceitos (Líder único) e Fronteira

- **Problema:** o tópico manda o leitor a `sistemas-distribuidos-e-consistencia` para "a eleição e o lock" (linha do líder único) e para "locks, leases e eleição de líder" (parágrafo Fronteira). O campo `fronteiras` de `_pesquisa/assuntos.json` dá "locks distribuídos e leases" a `concorrencia-e-estado`, e é lá que os tópicos existem: `concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md` e `13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md`. Em `sistemas-distribuidos-e-consistencia` há só consenso (`12-consenso-e-maquina-de-estados-replicada.md`). O tópico 14 não cita `concorrencia-e-estado` em lugar nenhum.
- **Consequência:** o agente que precisa implementar o agendador com líder único ou o arrendamento do disparo abre o assunto errado e não encontra lease com token de cerca nem execução exclusiva, justamente as peças que evitam o disparo duplo.
- **Correção:** apontar as duas passagens para `../concorrencia-e-estado/12-...` (locks, leases, tokens de cerca) e `../concorrencia-e-estado/13-...` (eleição de líder na aplicação); manter `sistemas-distribuidos-e-consistencia` só para relógios e consenso; incluir os dois tópicos em `relacionados`.
- **Fonte:** `_pesquisa/assuntos.json` (campo `fronteiras`) e listagem de `assuntos/concorrencia-e-estado/`.
- **Destino:** aplicado: as duas passagens apontam para concorrencia-e-estado/12 e 13, incluídos em `relacionados`; sistemas-distribuidos fica para relógios e consenso.

### A21 · baixa · [verificável] · `15-workflows-de-longa-duracao-e-execucao-duravel.md` › Conceitos (Garantias de execução) e Decisões (linha "alto volume e curta duração")

- **Problema:** o tópico resume o modo de curta duração dos motores declarativos como "ao menos uma vez". A fonte citada distingue dois submodos: o assíncrono é ao menos uma vez; o síncrono é **no máximo uma vez** ("Workflows don't restart if an exception occurs"). Nenhum dos dois persiste estado entre transições.
- **Consequência:** quem escolhe o modo curto síncrono para orquestrar uma requisição, contando com retentativa do motor por ser "ao menos uma vez", perde a execução em falha; a idempotência pedida na linha da tabela não cobre perda.
- **Correção:** "modo de curta duração: ao menos uma vez quando disparado de forma assíncrona, no máximo uma vez quando chamado de forma síncrona (a retentativa fica com o chamador); em ambos, sem estado persistido por passo".
- **Fonte:** https://docs.aws.amazon.com/step-functions/latest/dg/concepts-standard-vs-express.html (aberta em 2026-12-24), tabela "Execution guarantees".
- **Destino:** aplicado: conferido na fonte: assíncrono é ao menos uma vez, síncrono é no máximo uma vez, ambos sem estado persistido entre transições; conceito, tabela, referência e registro de fontes corrigidos.

## Cobertura

| Tópico | Lido por inteiro | Achados |
|---|---|---|
| `INDICE.md` | sim | sem achados |
| `01-fundamentos-de-comunicacao-assincrona.md` | sim | A01, A02 |
| `02-modelos-de-troca-e-roteamento-de-mensagens.md` | sim | A03 |
| `03-filas-versus-logs-de-eventos.md` | sim | sem achados |
| `04-semanticas-de-entrega-e-confirmacao.md` | sim | sem achados |
| `05-publicacao-confiavel-e-durabilidade-de-mensagens.md` | sim | A04, A05 |
| `06-consumidores-idempotentes-e-deduplicacao.md` | sim | A12 |
| `07-particionamento-ordem-e-grupos-de-consumidores.md` | sim | A06 |
| `08-retentativas-no-consumidor-e-mensagens-venenosas.md` | sim | A07 |
| `09-dead-letter-queue-e-reprocessamento.md` | sim | A06 (regras 38c e 39) |
| `10-back-pressure-e-controle-de-fluxo.md` | sim | A08 |
| `11-anatomia-da-mensagem-e-padroes-de-transporte.md` | sim | A09 |
| `12-jobs-em-background.md` | sim | A10 |
| `13-prioridade-justica-e-isolamento-de-cargas.md` | sim | sem achados |
| `14-agendamento-de-tarefas.md` | sim | A11, A20 |
| `15-workflows-de-longa-duracao-e-execucao-duravel.md` | sim | A21 |
| `16-operacao-e-dimensionamento-de-sistemas-de-filas.md` | sim | A13, A14, A15, A19 |
| `17-testes-de-sistemas-assincronos.md` | sim | A16, A17 |
| `18-antipadroes-e-criterios-de-escolha-em-mensageria.md` | sim | A18 |

Limites desta crítica:

- Fontes externas: 19 URLs citadas pelos tópicos foram abertas em 2026-12-24 (ver "Conferência factual"). Os achados A01 a A19 continuam apoiados em aritmética, seguimento de pseudocódigo e confronto entre textos do Atlas; só A21 nasceu de fonte externa. Livros marcados nos tópicos como "não aberto" e os artigos acadêmicos (rodas de tempo em `14`) não foram conferidos.
- Vizinhos: foram lidas só as listas de regras, não os tópicos inteiros, de `sistemas-distribuidos-e-consistencia/14` e `18`, `resiliencia-e-tolerancia-a-falhas/05` e `12` (mais trechos de `03` e `06`) e `engenharia-de-dados-e-analitica/10`, `12` e `15`. Nessas regras não há contradição com este assunto: outbox pelo menos uma vez com receptor idempotente e retransmissão por sequência do banco (os retransmissores de `05` e `18` daqui usam marca de enviado, não cursor, e não caem no buraco de sequência); janela de deduplicação pelo maior atraso de reentrega; `3^5 = 243`; jitter total; fila limitada por tamanho e idade e atendimento do mais recente só com prazo de cliente; reprocessamento lado a lado com taxa limitada; alerta de atraso em tempo, por tendência e limite. As divergências achadas estão nos exemplos deste assunto (A15, A17, A19), não nas regras.
- A fronteira com o assunto 7 é respeitada: os tópicos `05` e `18` exigem caixa de saída mas não a reexplicam.

## Conferência factual

Fontes abertas em 2026-12-24, sempre a URL que o próprio tópico cita. As três primeiras linhas resolvem os itens antes marcados "não confirmado".

| Afirmação | Tópico | URL aberta | Resultado |
|---|---|---|---|
| Limites de histórico do motor: aviso em 10.240 eventos; encerramento acima de 51.200 eventos, 2.000 atualizações ou 10.000 sinais | `15` | https://docs.temporal.io/workflow-execution/event | confirmado |
| Retentativa padrão de atividade: inicial 1 s, fator 2, máximo 100× o inicial, tentativas ilimitadas | `15` | https://docs.temporal.io/encyclopedia/retry-policies | confirmado (a página acrescenta que execuções de workflow não retentam por padrão; o tópico não diz o contrário) |
| Modo durável até 1 ano, uma vez por estado, adequado a ação não idempotente; modo curto 5 min, "ao menos uma vez" | `15` | https://docs.aws.amazon.com/step-functions/latest/dg/concepts-standard-vs-express.html | parcial: durável confirmado; modo curto é ao menos uma vez só no assíncrono, no máximo uma vez no síncrono (A21) |
| Atraso nativo de fila com teto de 15 minutos; serviço de agendamento dedicado para atrasos maiores | `14` | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-delay-queues.html | confirmado |
| Deixar pelo menos 30% da memória para o sistema; disco superprovisionado; nós em número ímpar; réplicas em mais da metade dos nós, não em todos; conexões separadas para publicar e consumir | `16` | https://www.rabbitmq.com/docs/production-checklist | confirmado |
| Coleta de métricas a cada 15 a 60 s; taxas sobre janela de pelo menos quatro intervalos | `16` | https://www.rabbitmq.com/docs/monitoring | confirmado (30 s recomendado, faixa 30 a 60 s; 15 a 30 s no Prometheus) |
| Deduplicação do intermediário cobre só publicação repetida, em janela de cinco minutos, por identificador explícito ou hash do corpo | `06` | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-exactly-once-processing.html | confirmado |
| Prazo de invisibilidade contado do recebimento; renovação não ultrapassa um teto absoluto; não há garantia contra duplicata dentro do prazo; limite de mensagens em voo | `04`, `12` | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html | confirmado (teto de 12 h desde o primeiro recebimento; cerca de 120 mil em voo em fila padrão) |
| Retenção na fila morta contada do enfileiramento original (reinicia em fila com ordem estrita); fila morta deve reter mais que a origem; fila morta quebra ordem estrita | `09` | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html | confirmado |
| Limite de entregas padrão do produto, motivo e descrição como metadados, sem limpeza automática da fila morta, fila morta de transferência | `09` | https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues | confirmado (padrão de 10 entregas) |
| Ordem entre gravar posição e processar define no máximo/pelo menos uma vez; exatamente uma vez só no trecho leitura-processamento-gravação no mesmo log; destino externo exige cooperação | `04` | https://kafka.apache.org/44/design/design/ | confirmado |
| Produtor idempotente por identidade + número de sequência; níveis de confirmação; piso de réplicas sincronizadas; eleição suja | `05` | https://kafka.apache.org/44/design/design/ (o tópico cita a versão `/41/` da mesma página, não aberta) | confirmado; a eleição suja vem desligada por padrão na versão aberta |
| Compactação por chave: posição nunca muda, ordem preservada, segmento ativo não compactado, lápide com prazo de retenção | `03` | https://kafka.apache.org/44/design/design/ | confirmado (prazo padrão da lápide: 24 h) |
| Conjunto sincronizado encolhe até o líder, que confirma sozinho; perda de cerca de 53% das escritas confirmadas | `05` | https://aphyr.com/posts/293-jepsen-kafka | confirmado (520 de 987 confirmadas, 52,7%) |
| Confirmação completa + fator 3 + piso 2 + produtor idempotente; reenvio manual pela aplicação escapa da deduplicação | `05` | https://docs.confluent.io/cloud/current/client-apps/optimizing/durability.html | confirmado nos primeiros 100 mil caracteres da página; o restante não foi lido |
| Até 5 envios em voo preservam ordem com produtor idempotente; 1 sem ele | `05`, `07` | https://aiven.io/blog/kafka-real-ordering | confirmado ("máximo de 5 para o cliente Java"); a página de durabilidade citada em `05` não traz o número 5 no trecho lido |
| Confirmação de publicação só após gravação em disco ou aceite por quórum; ordem das confirmações não garantida; pré-busca usual de dezenas a poucas centenas | `05`, `10` | https://www.rabbitmq.com/docs/confirms | confirmado (faixa de 100 a 300) |
| Fila com ordem por grupo: demais mensagens do grupo ficam retidas enquanto há uma em voo; paralelismo entre grupos; grupo único para ordem estrita | `07` | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-understanding-logic.html | confirmado |
| Reposicionamento do consumidor: simulação por padrão, execução explícita, grupo inativo, por instante ou deslocamento; aumentar partições remapeia chaves e não é possível reduzir; limite de banda na reatribuição removido ao verificar | `16` | https://kafka.apache.org/43/operations/basic-kafka-operations/ | confirmado |
| Resfriamento só para escala a zero; mínimo e máximo de réplicas; contingência quando a métrica falha | `16` | https://keda.sh/docs/latest/reference/scaledobject-spec/ | confirmado (a contingência padrão é um número fixo de réplicas; manter o atual é opção) |
| Idade na primeira tentativa, comportamento bimodal, desvio de mensagens antigas, embaralhamento, batimento de visibilidade, Lei de Little | `16`, `10`, `13` | https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs | confirmado; a fonte não traz ressalva de ordem para o desvio de antigas (a ressalva pedida em A15 é do Atlas, não da fonte) |

Resultado: 21 afirmações conferidas em 19 URLs; 20 sustentadas, 1 parcial (A21). Nenhuma errada e nenhuma desatualizada. As leituras foram feitas por ferramenta que resume a página; citações literais acima vêm desses resumos.

## Temas ausentes do Atlas

- **Intermediário de mensagens em mais de uma região e recuperação de desastre de filas e logs.** Replicação de tópicos entre clusters, tradução de posição de leitura no failover, duplicatas e perda esperadas na troca de região. A busca em `assuntos/` por replicação entre clusters, tradução de posição e failover do intermediário não achou tratamento; `sistemas-distribuidos-e-consistencia/21` classifica "filas de trabalho regionais" como dado local sem replicação e para aí; `resiliencia-e-tolerancia-a-falhas/18` e `19` citam filas só de passagem ("retomada de filas"). O tópico `16` cobre troca de intermediário planejada, não failover.
Temas conferidos e presentes (não são lacuna): retenção da chave de idempotência no receptor (`apis-e-contratos/12`, `resiliencia-e-tolerancia-a-falhas/06`; a lacuna do lado de quem chama está em A12), compactação por chave (`03`), autorização por canal (`02`), registro de esquemas (`apis-e-contratos/15`), webhooks (`apis-e-contratos`, `integracao-e-legado`), protocolos de dispositivos com níveis de qualidade de serviço (`dominios-especializados`).

## Veredito

Assunto sólido nas regras: semânticas de entrega, deduplicação com janela, ordem por partição, escada de retentativa, fila morta, agendamento por (tarefa, instante) e execução durável estão corretos, coerentes entre si e com os vizinhos conferidos. Nenhum fato falso: 21 afirmações decisivas conferidas nas fontes citadas, 20 sustentadas e 1 parcial (A21). Total de 21 achados. Um achado alto (A06), porque é regra e causa perda silenciosa; os defeitos de exemplo ficaram em média porque as regras ao lado estão certas e o dano típico é duplicata ou atraso, não perda. Ainda assim os exemplos são a fraqueza do assunto: em nove tópicos o pseudocódigo viola regra do próprio tópico, e o agente copia exemplo antes de regra.

Três problemas mais importantes:

1. "Última vence" e descarte por versão sem restringir a mensagens de estado completo (A06): eventos delta somem em reinjeção da fila morta e em reordenação.
2. Exemplos que quebram a garantia que ilustram: fila morta inundada em queda de dependência (A07), `PROIBIR`/`SUBSTITUIR` que nunca atuam e execução dupla no agendador (A11), tentativas consumidas por desligamento gracioso e posse sem token (A10), reenvio no produtor que desfaz ordem e deduplicação (A05).
3. Operação e dimensionamento: "carga média" em `01` (A01), escala automática sem folga (A13), migração com escrita dupla que duplica o tráfego (A14) e reposicionamento que nunca alcança o fim do log (A19).
