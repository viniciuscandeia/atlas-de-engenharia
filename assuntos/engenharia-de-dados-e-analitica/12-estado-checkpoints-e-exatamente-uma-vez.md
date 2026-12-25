---
assunto: engenharia-de-dados-e-analitica
topico: estado-checkpoints-e-exatamente-uma-vez
resumo: "Como operadores de stream com estado sobrevivem a falhas: estado por chave, snapshots distribuídos por marcadores, repetição a partir da fonte, efeito exatamente uma vez de ponta a ponta, controle de crescimento e redistribuição do estado."
quando_ler: "ao projetar um job de streaming com estado (agregações, deduplicação, junções), ao escolher a garantia de entrega do pipeline ou ao dimensionar e escalar o estado"
relacionados: [engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams, engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados, engenharia-de-dados-e-analitica/13-juncoes-e-enriquecimento-em-streams, engenharia-de-dados-e-analitica/15-operacao-de-jobs-de-streaming, engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream, mensageria-e-processamento-assincrono, resiliencia-e-tolerancia-a-falhas, sistemas-distribuidos-e-consistencia]
---
# Estado, checkpoints e processamento exatamente uma vez

## Conceitos

**Processamento de streams com estado.** Um operador com estado produz saída que depende dos eventos anteriores (contagem, soma, janela aberta, conjunto de chaves já vistas, lado de uma junção). O estado é parte do resultado: perdê-lo ou aplicá-lo duas vezes corrompe a saída. Fundamentos do modelo de fluxo estão em [10](./10-fundamentos-de-processamento-de-streams.md); janelas e watermarks, que geram boa parte do estado, em [11](./11-janelas-watermarks-e-dados-atrasados.md).

**Estado por chave (keyed).** O fluxo é particionado por uma chave determinística; cada operador paralelo guarda um repositório chave-valor para as chaves que lhe cabem. Primitivas típicas: valor único, lista, mapa, agregado incremental (redutor/acumulador). Toda leitura e escrita se refere à chave do evento corrente. A função que extrai a chave DEVE ser determinística, ou o evento cai em outra partição após uma repetição.

**Estado de operador (não chaveado).** Pertence a uma instância paralela do operador, não a uma chave. Exemplo clássico: as posições de leitura (offsets) que cada instância de uma fonte mantém por partição de entrada. Aparece sobretudo em fontes e destinos. Na redistribuição, é uma lista de elementos independentes, dividida em partes ou copiada por inteiro a todas as instâncias. Há também o estado difundido (broadcast): o mesmo conteúdo replicado em todas as instâncias, alimentado por uma entrada de difusão.

**Armazenamento do estado (state backend).** Dois níveis distintos:

- *Estado de trabalho*: onde o operador lê e escreve a cada evento. Opções: memória do processo (rápido, limitado pela memória e sujeito à coleta de lixo) ou armazenamento local em disco com estrutura LSM (cabe mais que a memória, acesso mais lento, cerca de uma ordem de grandeza, por causa da serialização; permite snapshots incrementais).
- *Armazenamento de checkpoint*: onde as cópias duráveis vão (sistema de arquivos distribuído ou armazenamento de objetos). O estado de trabalho local é descartável; a verdade durável é a cópia remota mais a posição na fonte.

**Snapshot distribuído consistente.** Imagem global do job: posição de leitura em cada fonte e cópia do estado de cada operador, tal que o estado reflita exatamente os eventos até aquelas posições. Base: algoritmo de snapshot de Chandy e Lamport (1985), que registra estado local e mensagens em trânsito usando marcadores. Em fluxos de dados acíclicos, a variante assíncrona por barreiras dispensa guardar mensagens em trânsito: só o estado dos operadores entra no snapshot (em ciclos, guarda-se um log mínimo).

**Mecânica das barreiras.**

1. Um coordenador dispara o checkpoint *n*. Cada fonte grava sua posição e injeta uma barreira numerada no fluxo.
2. A barreira percorre o grafo com os eventos e separa "antes de *n*" de "depois de *n*".
3. Ao receber a barreira, o operador copia seu estado e a repassa adiante.
4. **Alinhamento**: operador com mais de uma entrada espera a barreira *n* de todas. Enquanto espera, não processa (ou armazena) eventos das entradas que já entregaram a barreira, para que o snapshot não inclua eventos "depois de *n*".
5. A cópia é assíncrona (copy-on-write ou arquivos imutáveis): o processamento continua enquanto o estado antigo é enviado ao armazenamento durável.
6. Quando todos os operadores confirmam, o checkpoint está completo e o coordenador notifica.

**Variantes.** *Sem alinhamento* (unaligned): a barreira ultrapassa eventos em filas e estes entram no snapshot; reduz latência sob contrapressão ao custo de snapshots maiores. *Alinhamento relaxado* (garantia pelo menos uma vez): não espera as demais entradas; o estado pode contar eventos duas vezes após recuperação, mas há menos latência.

**Checkpoint versus savepoint.** Checkpoint: automático, para recuperação de falha, otimizado para restauração rápida, pode ser incremental e é descartado conforme política de retenção. Savepoint: disparado por operador humano ou automação, completo, otimizado para portabilidade (atualizar código, mudar paralelismo, migrar). Ver [15](./15-operacao-de-jobs-de-streaming.md).

**Recuperação.** Ao falhar: (1) reinicia as tarefas, (2) restaura o estado de cada operador a partir do último checkpoint completo, (3) reposiciona as fontes nas posições gravadas, (4) repete os eventos posteriores. Os eventos entre o checkpoint e a falha são reprocessados. A saída produzida nesse intervalo pode já ter saído do job.

**O que "exatamente uma vez" significa.** Não é cada evento processado uma única vez (a recuperação repete eventos). É: cada evento afeta o **estado gerenciado** exatamente uma vez, e, de ponta a ponta, afeta o **destino externo** exatamente uma vez. Níveis de garantia: no máximo uma vez (perde dados), pelo menos uma vez (duplica efeitos), exatamente uma vez (nem perde nem duplica o efeito observável).

**Exigências de ponta a ponta.**

1. **Fonte reproduzível**: permite reler a partir de uma posição (log particionado com posições estáveis, tabela versionada, arquivos imutáveis). Fonte que não permite releitura limita a garantia a no máximo uma vez.
2. **Estado restaurável**: checkpoint consistente, como acima.
3. **Destino idempotente ou transacional**: a repetição não pode duplicar o efeito externo.

**Destino idempotente.** Escritas repetidas produzem o mesmo resultado (upsert por chave determinística, escrita em caminho derivado do identificador do lote/checkpoint, "substituir partição"). Simples, sem coordenação, mas a chave de idempotência deve ser estável entre tentativas e o destino precisa expor a operação. Se a escrita leva guarda de versão (só grava se for mais nova), a versão precisa ter ordem total **por chave**: posição na fonte serve quando todos os eventos da chave vêm da mesma partição, e não serve para comparar partições diferentes. Durante a repetição, consumidores podem ver valores intermediários antigos até a convergência.

**Destino transacional (duas fases acopladas ao checkpoint).** Protocolo:

- *Início de transação*: o destino abre uma transação para o intervalo entre dois checkpoints e escreve nela.
- *Pré-confirmação (pre-commit)*: ao chegar a barreira, o destino descarrega e fecha a transação, torna-a durável porém invisível, abre outra para o próximo intervalo e inclui o identificador da transação pendente no estado do checkpoint.
- *Confirmação (commit)*: quando o coordenador anuncia que todos os operadores concluíram o checkpoint, o destino confirma a transação, tornando as escritas visíveis.
- *Falha*: se algum pré-commit falha, tudo aborta e volta ao checkpoint anterior. Se a falha ocorre entre pré-commit e commit, a restauração encontra a transação pendente no estado e a **confirma de novo** (o resultado já está decidido); por isso o commit DEVE ser idempotente e tolerar "transação já confirmada". Se o destino já expirou ou abortou a transação, os dados do intervalo se perderam: o commit não pode tratar isso como sucesso (regra 22). Transações pendentes não registradas em nenhum checkpoint são abortadas.
- Custo: a saída só fica visível a cada checkpoint, então a latência de ponta a ponta é pelo menos o intervalo de checkpoint; e o destino precisa suportar transações com tempo-limite maior que a duração máxima do checkpoint somada à maior parada tolerada.

A teoria de confirmação em duas fases e consenso está em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/); idempotência como conceito geral em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/). Semânticas de entrega do broker, confirmação de consumo e deduplicação no consumidor estão em [semânticas de entrega](../mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao.md), dona da regra de que exatamente uma vez só vale dentro do trecho transacional fechado; aqui só entra o acoplamento delas com o checkpoint.

**Alternativa por log de mudanças.** Em vez de snapshots globais, o estado local de cada operador é replicado como log de mudanças em armazenamento durável, escrito junto com as saídas e posições de entrada numa única transação atômica do log. Recuperação: reconstruir o estado relendo o log (ou usar réplicas em espera). Mesma garantia, mecanismo diferente; acopla-se à plataforma de log.

**Crescimento do estado.** Estado por chave cresce com a cardinalidade de chaves e com o histórico retido. Mecanismos de contenção:

- *TTL (expiração)* por entrada, com renovação na criação/escrita ou também na leitura; entradas expiradas devem ser tratadas como ausentes. Limpeza física: ao ler, em segundo plano, ao gerar snapshot completo, de forma incremental em memória, ou durante a compactação do armazenamento local. Sem acesso nem limpeza ativa, entradas expiradas permanecem ocupando espaço.
- *Limpeza por tempo de evento*: janelas e temporizadores removem estado quando o watermark ultrapassa o fim da janela mais a tolerância de atraso ([11](./11-janelas-watermarks-e-dados-atrasados.md)).
- *Chave com ciclo de vida*: um evento de fim ("sessão encerrada") limpa o estado da chave explicitamente.
- *Estruturas aproximadas* (conjuntos probabilísticos, sketches) quando exatidão não é exigida.

**Dimensionamento e redistribuição.** O estado por chave é dividido em um número fixo de **grupos de chaves** (key groups), muito maior que o paralelismo típico; cada instância guarda uma faixa contígua de grupos. Mudar o paralelismo reatribui faixas inteiras de grupos, sem reembaralhar chave a chave. Consequências: o teto de paralelismo é o número de grupos, definido no desenho inicial e difícil de mudar depois sem perder estado; a redistribuição exige restauração a partir de checkpoint/savepoint com o novo paralelismo. Estado de operador é redistribuído em partes iguais ou copiado integralmente a todos; cópia integral para listas grandes sobrecarrega metadados do checkpoint.

## Regras

1. **DEVE** usar fonte reproduzível (posições estáveis e relíveis) para qualquer job que prometa pelo menos uma vez ou exatamente uma vez. Porque: sem releitura, o rollback do estado não tem de onde repetir.
2. **DEVE** gravar posições de fonte e estado dos operadores no mesmo checkpoint consistente. Porque: posições e estado de momentos diferentes geram perda ou dupla contagem.
3. **DEVE** persistir checkpoints em armazenamento durável e replicado, fora das máquinas que processam. Porque: o estado local some com a máquina; só a cópia remota permite recuperar.
4. **DEVE** tornar o destino idempotente ou transacional acoplado ao checkpoint para obter efeito exatamente uma vez. Porque: a recuperação repete eventos e a saída anterior à falha pode já ter sido emitida.
5. **DEVE** fazer o commit de destino transacional idempotente e registrar no estado do checkpoint o necessário para confirmar ou abortar após reinício. Porque: a falha pode ocorrer entre pré-commit e commit.
6. **DEVE** derivar a chave de idempotência do dado (identificador do evento, posição na fonte, identificador do lote), nunca de relógio local, contador volátil ou valor aleatório gerado na tentativa. Porque: a repetição gera nova tentativa; identificador diferente anula a idempotência.
7. **DEVE** usar função de partição por chave determinística e código de operador determinístico sobre o estado (sem aleatoriedade, sem leitura de relógio de parede para decidir saída). Porque: repetir o mesmo evento deve produzir o mesmo estado e saída.
8. **DEVE** definir expiração para todo estado cujo domínio de chaves não é limitado, e testar a limpeza física. Porque: estado sem expiração cresce até estourar disco ou memória e torna checkpoints e recuperação cada vez mais lentos.
9. **DEVE** definir o número máximo de grupos de chaves com folga sobre o paralelismo máximo previsto, antes da primeira versão em produção. Porque: o teto não muda sem migrar o estado.
10. **DEVE** identificar cada operador com id estável e explícito. Porque: estado restaurado é associado a operadores por esse id; mudar o grafo sem ele impede restaurar.
11. **DEVE** versionar o esquema do estado com estratégia de evolução (formato serializador com compatibilidade). Porque: mudar o tipo guardado quebra a restauração de checkpoints e savepoints.
12. **DEVERIA** usar snapshots assíncronos e incrementais quando o estado é grande e muda pouco por intervalo. Porque: copiar tudo a cada checkpoint pausa o fluxo e satura a rede.
13. **DEVERIA** definir intervalo de checkpoint ponderando custo de repetição (quanto reprocessar) e latência do destino transacional (visibilidade a cada checkpoint). Porque: intervalo curto aumenta custo de snapshot; longo aumenta tempo de recuperação e latência.
14. **DEVERIA** configurar pausa mínima entre checkpoints, tempo-limite e tolerância a falhas de checkpoint, e alertar sobre duração e tamanho. Porque: checkpoints encavalados roubam recursos do processamento.
15. **DEVERIA** gerar savepoint antes de mudar código, paralelismo ou configuração de estado. Porque: o savepoint é o ponto de retorno portátil e confiável.
16. **DEVERIA** monitorar tamanho do estado por operador e por chave quente, duração do alinhamento e atraso da fonte. Porque: são os sinais precoces de estado explosivo, contrapressão e recuperação lenta.
17. **EVITAR** prometer "exatamente uma vez" quando o destino é uma chamada externa não idempotente (envio de e-mail, cobrança, chamada a serviço de terceiros). Porque: sem idempotência no outro lado, o máximo é pelo menos uma vez; tratar com chave de idempotência enviada ao serviço ou aceitar duplicata.
18. **EVITAR** escrever do operador em mais de um destino achando que o checkpoint os coordena. Porque: cada destino precisa do próprio protocolo; atomicidade entre dois destinos exige transação comum ou ordem de escrita com reconciliação.
19. **EVITAR** relaxar o alinhamento (pelo menos uma vez) em job cuja saída é agregada sem deduplicação. Porque: o estado pode contar eventos duas vezes após recuperação.
20. **EVITAR** reduzir o TTL ou reinterpretar dados já guardados sem plano de migração. Porque: mudar a semântica de expiração sobre estado existente leva a leituras inconsistentes.
21. **EVITAR** estado de lista grande em estado de operador com redistribuição por cópia integral. Porque: o metadado do checkpoint e a memória de cada instância explodem.
22. **DEVE**, ao confirmar transação de um checkpoint restaurado, distinguir três estados: já confirmada (nada a fazer), pendente (confirmar) e expirada, abortada ou desconhecida (falhar e alertar). No terceiro, se nenhuma transação do checkpoint n foi confirmada, voltar ao checkpoint n−1, que precisa estar retido; se parte foi confirmada, reparar o intervalo em lote. Porque: transação expirada não volta, e seguir do checkpoint n pula os eventos do intervalo sem nenhum erro; voltar a n−1 com parte confirmada duplica essa parte.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O destino aceita upsert por chave natural ou escrita substitutiva em partição | Destino idempotente com chave derivada do dado | Destino transacional acoplado ao checkpoint |
| O destino suporta transações com pré-confirmação durável e confirmação posterior | Duas fases acopladas ao checkpoint | Idempotência, ou escrita em área de preparo seguida de promoção atômica (renomear/trocar ponteiro) |
| Consumidores leem a saída diretamente e não toleram valores intermediários nem duplicatas | Transacional (leitores só veem confirmados) | Idempotente, com leitura que ignora linhas não confirmadas ou deduplica |
| Latência de saída em segundos é exigida | Idempotente; ou transacional com checkpoint curto | Transacional com intervalo maior, aceitando a latência |
| A saída tem efeito externo não reversível sem chave de idempotência | Pelo menos uma vez com deduplicação do outro lado | Redesenhar para gravar intenção em destino idempotente e executar o efeito por processo separado |
| Estado cabe confortavelmente na memória e o paralelismo é modesto | Estado de trabalho em memória | Estado de trabalho em disco local (LSM) com snapshots incrementais |
| Estado grande que muda pouco entre checkpoints | Snapshots incrementais | Snapshots completos (mais simples, mais custosos) |
| Estado com expiração por tempo de evento (janelas) | Limpeza por watermark e tolerância de atraso | TTL por tempo de processamento, aceitando que ele não acompanha a hora do evento |
| Cardinalidade de chaves ilimitada | TTL + limpeza física ativa + alerta de tamanho | Estrutura aproximada ou reduzir o domínio da chave |
| Sob forte contrapressão, alinhamento domina a duração do checkpoint | Checkpoint sem alinhamento (aceita snapshot maior) | Reduzir carga, rebalancear chaves quentes, ajustar paralelismo |
| Precisa mudar paralelismo | Savepoint, parar, restaurar com novo paralelismo, respeitando teto de grupos de chaves | Se o teto impede, migrar estado por reprocessamento da fonte |
| Fonte não é reproduzível | No máximo uma vez, ou pôr um log durável na frente | — |
| Recuperação por releitura de log longo é inaceitável | Réplicas em espera do estado local / log de mudanças | Checkpoints mais frequentes |

> Nota (posição minoritária): parte da literatura de mensageria defende que "exatamente uma vez" não existe e que o correto é "pelo menos uma vez com efeito idempotente". Em streams com estado, a posição dominante é que a garantia é real e restrita ao **efeito** sobre estado gerenciado e destinos cooperantes; fora desse perímetro vale a posição minoritária. Outra divergência: parte dos sistemas coordena por log de mudanças e transações do log em vez de snapshots globais por barreira; adota-se aqui a abordagem por barreiras como dominante para motores de fluxo de dados, tratando a alternativa como equivalente em garantia.

## Checklist

**Ao planejar**

- [ ] Listar todo estado do job, a chave, o domínio da chave e a regra de expiração.
- [ ] Confirmar que a fonte permite releitura a partir de posição estável.
- [ ] Escolher, por destino, idempotência ou transação acoplada ao checkpoint, e registrar a razão.
- [ ] Definir a chave de idempotência (derivada do dado) e onde ela é aplicada.
- [ ] Definir intervalo, pausa mínima, tempo-limite de checkpoint e retenção; relacionar o intervalo à latência exigida do destino transacional.
- [ ] Definir armazenamento do estado de trabalho e do checkpoint, com durabilidade e capacidade dimensionadas.
- [ ] Fixar o número máximo de grupos de chaves e os ids estáveis de operador.
- [ ] Planejar evolução do esquema do estado e o procedimento de savepoint para mudanças.
- [ ] Estimar tamanho do estado: chaves ativas × bytes por chave × fator de retenção.
- [ ] Definir o que acontece com eventos duplicados da própria fonte (deduplicação lógica é estado e precisa de TTL).

**Ao revisar**

- [ ] Operadores não usam relógio de parede, aleatoriedade ou leitura externa mutável para decidir saída ou estado.
- [ ] Todo destino tem commit idempotente ou chave de idempotência estável; na restauração, transação expirada faz o job falhar, e o checkpoint anterior continua retido.
- [ ] Todo estado ilimitado tem TTL ou limpeza, e a limpeza física foi observada em teste de longa duração.
- [ ] Teste de falha: matar tarefa durante o processamento, entre pré-commit e commit, e durante o checkpoint, inclusive com parada maior que o tempo-limite da transação; conferir saída sem perda nem duplicata.
- [ ] Teste de restauração a partir de savepoint com paralelismo diferente.
- [ ] Métricas e alertas: duração, tamanho e falhas de checkpoint, tamanho de estado, atraso da fonte, tempo de alinhamento.
- [ ] Tempo de recuperação medido e compatível com o objetivo de recuperação.
- [ ] Documentado o perímetro da garantia (quais destinos são exatamente uma vez e quais, pelo menos uma vez).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duplicatas na saída só após falhas ou reinícios | Destino não é idempotente nem transacional; aplicar um dos dois com chave estável |
| Contagens ligeiramente acima do real após recuperação | Alinhamento relaxado ou estado fora do checkpoint; restaurar alinhamento e incluir todo o estado no snapshot |
| Linhas não confirmadas visíveis a leitores, ou dados "sumidos" até o checkpoint seguinte | Visibilidade de transação mal configurada; ler só confirmados e comunicar a latência de visibilidade |
| Estado e checkpoints crescem sem parar | Falta de TTL/limpeza, chave sem ciclo de vida; adicionar expiração, limpeza ativa e alertas |
| Checkpoints ficam mais lentos até falhar por tempo-limite | Estado crescente, contrapressão ou chave quente; incremental, rebalancear, expirar, ajustar paralelismo |
| Não é possível restaurar após mudar o código | Ids de operador implícitos ou tipo de estado alterado; ids explícitos e serializador evolutivo |
| Não é possível aumentar o paralelismo | Teto de grupos de chaves baixo; migrar pelo reprocessamento e fixar teto alto no novo desenho |
| Transação do destino expira durante recuperação | Tempo-limite menor que a duração máxima do checkpoint mais a maior parada tolerada; ajustar ou usar idempotência. A restauração falha e alerta, nunca segue como se tivesse confirmado (regra 22) |
| Efeitos externos (e-mail, cobrança) duplicados | Efeito não idempotente dentro do operador; separar a intenção (destino idempotente) da execução com chave de idempotência |
| Idempotência "quebra" na repetição | Chave gerada com relógio ou aleatório; derivar do identificador do evento ou posição |
| Duas saídas divergentes após falha | Dois destinos tratados como atômicos; protocolo por destino ou reconciliação |
| Estado local é tratado como fonte da verdade, perde-se com a máquina | Só vale o checkpoint durável; configurar armazenamento remoto e retenção |
| Deduplicação por conjunto de identificadores sem expiração | TTL alinhado à janela máxima de duplicata plausível |

## Exemplo agnóstico

Contagem de eventos por usuário, gravada em tabela de resultados, com efeito exatamente uma vez.

```text
-- Estado por chave: contador por usuario (com expiração de 30 dias sem atualização)
state contagem: map<usuario_id, long>  ttl = 30d desde a última escrita

-- Operador (determinístico)
on evento e:
    chave = e.usuario_id
    contagem[chave] = (contagem[chave] ?? 0) + 1
    emit (chave, contagem[chave], e.posicao_fonte)

-- Fonte reproduzível: posições por partição gravadas no snapshot
-- Fonte particionada por usuario_id: a posição ordena todos os eventos de um usuário

-- Variante A: destino idempotente; pos é a do último evento contado
sink.write(chave, valor, pos):
    INSERT INTO resultados (usuario_id, valor, pos) VALUES (:chave, :valor, :pos)
    ON CONFLICT (usuario_id) DO UPDATE SET valor = :valor, pos = :pos
     WHERE resultados.pos < :pos                  -- releitura não faz o total regredir
-- não usar o próprio valor como guarda: depois da expiração o contador recomeça em 1
-- e a linha ficaria presa no total antigo
-- fonte particionada por outra chave: reparticionar antes num log por usuario_id, ou tirar a
-- guarda e aceitar que o total regrida por instantes durante a releitura
-- mudar o número de partições quebra a ordem da guarda: migrar para tabela nova

-- Variante B: destino transacional acoplado ao checkpoint
sink.begin():   tx = abrir_transacao(id = "job-X/chk-" + proximo_checkpoint)
sink.write(r):  tx.stage(r)
sink.preCommit(chk_n):                            -- na chegada da barreira n
    tx.flush_e_tornar_duravel()                   -- invisível a leitores
    estado_do_snapshot.guardar(tx.id)             -- id da transação pendente
    tx = abrir_transacao(id = "job-X/chk-" + (n+1))
sink.commit(chk_n):                               -- quando n completa em todos os operadores
    conforme destino.estado("job-X/chk-n"):       -- o destino guarda o id de toda transação confirmada
        confirmada: nada                          -- idempotente
        pendente:   confirmar()
        outro:      falhar("intervalo n perdido")  -- expirada, abortada ou desconhecida
sink.abort(tx_id): descartar(tx_id)

-- Recuperação
restaurar estado dos operadores do checkpoint n
para cada tx_id pendente no estado restaurado: sink.commit(n)  -- decisão já tomada
abortar toda transação pendente que não consta no checkpoint n
reposicionar fonte nas posições do checkpoint n
se alguma confirmação falhou com "intervalo n perdido": alertar e
    nenhuma transação de n confirmada -> restaurar o checkpoint n-1 (retido) e reler o intervalo
    parte confirmada                  -> parar; reparar em lote só as partições perdidas

-- tempo-limite da transação no destino > duração máxima do checkpoint + maior parada tolerada
```

Dimensionamento: estado ≈ usuários ativos nos últimos 30 dias × (tamanho da chave + 8 bytes + sobrecarga por entrada). Grupos de chaves = valor fixo muito acima do paralelismo máximo previsto (por exemplo, dezenas de vezes). Para dobrar o paralelismo: savepoint, parar, restaurar com o novo paralelismo; faixas inteiras de grupos mudam de instância.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 11 (Stream Processing: "Fault Tolerance", "Rebuilding state after a failure") (não aberto: citado por conhecimento consolidado); embasa: repetição, atomic commit, idempotência e reconstrução de estado. Tentativa de acesso pela prévia do Google Books (https://books.google.com/books?id=p1heDgAAQBAJ) bloqueada por verificação anti-robô e não contornada; a regra é confirmada pelas fontes abertas abaixo.
- Fabian Hueske e Vasiliki Kalavri, *Stream Processing with Apache Flink*, caps. sobre estado e checkpoints (não aberto: citado por conhecimento consolidado); embasa: estado por chave e de operador, barreiras e destinos transacionais. Confirmado pela documentação aberta abaixo.

**Artigos/papers**

- Carbone et al., *Lightweight Asynchronous Snapshots for Distributed Dataflows* (2015) — https://arxiv.org/abs/1506.08603 — embasa: snapshot assíncrono por barreiras, só estado de operador em grafos acíclicos e log mínimo em ciclos.
- Chandy e Lamport, *Distributed Snapshots: Determining Global States of Distributed Systems* (1985) (não aberto: citado por conhecimento consolidado) — embasa: o algoritmo de marcadores de que o snapshot por barreiras deriva; confirmado pelo artigo de 2015 e pela documentação do Flink.

**Blogs**

- Apache Flink, *An Overview of End-to-End Exactly-Once Processing in Apache Flink (with Apache Kafka, too!)* — https://flink.apache.org/2018/02/28/an-overview-of-end-to-end-exactly-once-processing-in-apache-flink-with-apache-kafka-too/ — embasa: protocolo de duas fases acoplado ao checkpoint, pré-confirmação, commit idempotente, tratamento de falhas e aborto, e perda de dados quando o commit posterior à pré-confirmação nunca se completa.

**Sites/guias de referência**

- Apache Flink, *Fault Tolerance via State Snapshots* (Learn Flink) — https://nightlies.apache.org/flink/flink-docs-stable/docs/learn-flink/fault_tolerance/ — embasa: armazenamento de estado de trabalho e de checkpoint, alinhamento, checkpoint versus savepoint, definição de exatamente uma vez, exigências de fonte reproduzível e destino idempotente/transacional.
- Apache Flink, *Apache Kafka Connector* — https://nightlies.apache.org/flink/flink-docs-stable/docs/connectors/datastream/kafka/ — embasa: tempo-limite da transação maior que a duração máxima do checkpoint mais a do reinício, perda de dados quando a transação pendente expira, e prefixo de transação único por aplicação.
- Apache Flink, *Working with State* — https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/fault-tolerance/state/ — embasa: primitivas de estado por chave, estado de operador e redistribuição (divisão ou união), TTL e estratégias de limpeza, determinismo da chave.
- Apache Flink, *Checkpoints* — https://nightlies.apache.org/flink/flink-docs-stable/docs/ops/state/checkpoints/ — embasa: armazenamento de checkpoint, retenção, estrutura de diretórios e retomada a partir de checkpoint.
- Apache Kafka, *Streams Core Concepts* — https://kafka.apache.org/documentation/streams/core-concepts.html — embasa: níveis de garantia (pelo menos uma vez e exatamente uma vez) e tolerância a falhas do estado por log de mudanças (abordagem alternativa).
