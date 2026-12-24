---
assunto: mensageria-e-processamento-assincrono
topico: agendamento-de-tarefas
resumo: "Como disparar trabalho por tempo (periódico, pontual, com atraso) sem disparo duplicado, sem sobreposição, sem perda silenciosa e sem picos sincronizados, separando disparar de executar."
quando_ler: "ao projetar tarefas periódicas, mensagens com atraso, lembretes ou agendamentos criados por usuários, ou ao rodar um agendador em mais de um nó"
relacionados: [mensageria-e-processamento-assincrono/12-jobs-em-background, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas, mensageria-e-processamento-assincrono/15-workflows-de-longa-duracao-e-execucao-duravel, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, tempo-dinheiro-e-identificadores, sistemas-distribuidos-e-consistencia, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao]
---
# Agendamento de tarefas e execução adiada

## Conceitos

**Agendamento** é o disparo de trabalho por tempo, não por evento externo. Há três formas:

- **Periódica**: regra de recorrência (a cada N minutos, diariamente às 02:00). Gera uma sequência de disparos futuros a partir de uma regra.
- **Pontual**: um único disparo em um instante futuro absoluto (lembrete, expiração de reserva, cobrança em data X).
- **Mensagem com atraso**: uma mensagem comum que só fica visível ao consumidor após um intervalo relativo a partir do envio.

**Disparar × executar.** Disparar é decidir "agora é a hora desta tarefa" e registrar essa decisão. Executar é fazer o trabalho. O agendador só dispara: coloca uma mensagem de trabalho em uma fila durável. Quem executa são os trabalhadores (ver [12-jobs-em-background](./12-jobs-em-background.md)). Essa separação dá escala independente, isolamento de falhas, reaproveitamento de retentativa e DLQ, e mantém o agendador pequeno.

**Identidade de um disparo.** Todo disparo é identificado por `(id_da_tarefa, instante_agendado)`, nunca só pelo id da tarefa. O instante agendado é o instante lógico da regra, não o instante em que o código rodou. É a chave de deduplicação, de auditoria e de recuperação.

**Modos de falha de um agendador** (o problema de fundo):

| Falha | Efeito |
|---|---|
| Disparo duplicado | Trabalho feito duas vezes (e-mail em dobro, cobrança em dobro) |
| Disparo perdido | Trabalho não feito (folha não gerada) |
| Sobreposição | Execução N+1 começa com a N ainda rodando |
| Pico sincronizado | Milhares de tarefas no mesmo segundo (início do minuto, meia-noite) |
| Atraso excessivo | Disparo ocorre muito depois do instante agendado |

Não existe agendador com "exatamente uma vez" fim a fim: o disparo é no melhor caso "no máximo uma vez" ou "ao menos uma vez" (ver [04-semanticas-de-entrega-e-confirmacao](./04-semanticas-de-entrega-e-confirmacao.md)). A pergunta de projeto é qual falha é mais barata para cada tarefa. Pular um disparo de coleta de lixo a cada 5 minutos é irrelevante; pular a folha mensal não é. Desfazer um e-mail duplicado é mais difícil do que recuperar um disparo pulado, então o padrão conservador é falhar fechado (preferir pular a duplicar) e compensar o pulo com política de recuperação explícita.

**Agendador único × distribuído.** Um agendador de nó único é simples, mas é ponto único de falha: se cai, nada dispara. Para alta disponibilidade rodam-se várias réplicas, e então surge o problema central: garantir que apenas uma réplica dispare cada ocorrência. Duas famílias de solução:

1. **Líder único**: uma réplica eleita é a única que lê a agenda e dispara; as demais acompanham o estado e assumem na falha. A eleição está em [execução exclusiva e eleição de líder](../concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md) e o lock em [locks distribuídos, leases e tokens de cerca](../concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md).
2. **Todas disparam, o armazenamento deduplica**: todas as réplicas tentam registrar o disparo `(tarefa, instante)` com inserção condicional ou chave única; só uma tem sucesso e só ela enfileira. Mais simples, sem eleição, e correto desde que o registro e o enfileiramento sejam recuperáveis (ver Regras 2 e 3).

**Armazenamento de agendamentos em grande volume.** Para milhões de agendamentos individuais (um por usuário, por pedido), varrer toda a tabela a cada tick não escala. O modelo é um índice ordenado por próximo instante de disparo, consultado por janela (`WHERE proximo_disparo <= agora`), com particionamento da agenda entre réplicas. Em memória, para temporizadores de curta duração, usam-se estruturas de temporizadores:

| Estrutura | Iniciar | Cancelar | Por tick | Quando |
|---|---|---|---|---|
| Lista não ordenada | O(1) | O(1) | O(n) | Poucos temporizadores |
| Lista ordenada | O(n) | O(1) com lista dupla | O(1) | Poucos temporizadores, muita leitura |
| Heap / árvore | O(log n) | O(log n) | O(1) para ler o mínimo | Uso geral, volume moderado |
| Roda de temporizadores simples | O(1) | O(1) | O(1) | Intervalo máximo pequeno e conhecido |
| Roda com hash (listas não ordenadas por posição) | O(1) | O(1) | média O(1), pior caso O(n) | Muitos temporizadores de curta duração |
| Rodas hierárquicas | O(níveis) | O(1) | média O(1) | Muitos temporizadores com alcance longo (horas a dias) |

Na roda com hash, um temporizador que expira em `j` ticks vai para a posição `j mod N` com contador de voltas `j div N`; a cada tick avança-se o ponteiro e expiram os itens da posição com contador zero. Na hierárquica, rodas de granularidades diferentes (segundos, minutos, horas) são encadeadas, e os temporizadores migram para a roda mais fina ao se aproximar. Para armazenamento durável de longo prazo, a estrutura em memória é só cache de curto horizonte: a fonte de verdade é o índice ordenado no armazenamento, e o agendador carrega à frente a janela dos próximos minutos.

**Fronteira.** Fusos horários, horário de verão e aritmética de calendário ficam em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/). Relógios físicos, incerteza de tempo e consenso em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Locks, leases e tokens de cerca em [concorrencia-e-estado/12](../concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md); eleição de líder na aplicação em [concorrencia-e-estado/13](../concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md). Orquestração de pipelines de dados em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/). Este tópico trata do desenho do disparo.

## Regras

1. **DEVE** separar disparar de executar: o agendador só persiste o disparo e enfileira uma mensagem de trabalho; o trabalho roda em trabalhadores. Porque: execução longa no agendador bloqueia outros disparos, acopla escala e falha, e perde retentativa e DLQ.
2. **DEVE** identificar cada disparo por `(id_da_tarefa, instante_agendado)` e tornar o registro desse par atômico e único (inserção condicional ou chave única). Porque: é o que impede duplicação entre réplicas, reinícios e trocas de líder, e permite saber se um disparo já ocorreu.
3. **DEVE** derivar o id da mensagem de trabalho de forma determinística a partir da identidade do disparo. Porque: se o agendador cair entre registrar e enfileirar, quem assumir reenfileira com o mesmo id e o consumidor ou a fila deduplicam.
4. **DEVE** tratar a tarefa executada como ao-menos-uma-vez: o executor é idempotente ou consulta se a operação já ocorreu, usando a identidade do disparo como chave de idempotência (ver [06-consumidores-idempotentes-e-deduplicacao](./06-consumidores-idempotentes-e-deduplicacao.md)). Porque: nenhum mecanismo de agendamento elimina duplicata em todos os cenários de falha.
5. **DEVE** definir, por tarefa, a política de concorrência: permitir, proibir (pular se a anterior não terminou, inclusive se ainda está na fila) ou substituir (cancelar a anterior). Porque: o padrão implícito (permitir) acumula execuções sobrepostas quando a tarefa fica mais lenta que o intervalo.
6. **DEVE** definir, por tarefa, a política de disparo perdido: ignorar, executar uma vez para o mais recente perdido, ou executar todos os perdidos em ordem, com um prazo máximo de atraso tolerado após o qual o disparo é descartado (e registrado como pulado). Porque: sem política, a recuperação após indisponibilidade ou dispara uma rajada incontrolada ou perde trabalho sem ninguém saber.
7. **DEVE** limitar a recuperação em massa: se há muitos disparos perdidos acumulados, colapsar em um só (o mais recente) ou aplicar limite, e emitir alerta. Porque: reexecutar centenas de ocorrências de uma só vez derruba o sistema que já estava se recuperando.
8. **DEVE** espalhar horários que não precisam ser exatos: deixar o sistema escolher minuto/segundo a partir de um hash estável da tarefa, ou aplicar jitter limitado. Porque: horários redondos (início do minuto, meia-noite) sincronizam milhares de tarefas e geram picos que exigem capacidade ociosa.
9. **DEVERIA** preferir deslocamento determinístico por tarefa (derivado do identificador) a jitter aleatório a cada disparo. Porque: o padrão se repete, então uma sobrecarga recorrente é reproduzível e diagnosticável; jitter puramente aleatório torna o pico aparentemente aleatório.
10. **DEVE** gravar o estado de cada disparo (agendado, enfileirado, em execução, concluído, pulado, falho) e um prazo de conclusão por execução. Porque: um supervisor periódico precisa encontrar execuções "em execução" com prazo vencido e agir; sem estado, execução travada é invisível.
11. **DEVE** garantir que a réplica que perde a liderança pare imediatamente de disparar, e que o tempo de failover seja bem menor que o menor intervalo relevante. Porque: líder antigo e novo disparando juntos duplicam; failover lento perde disparos.
12. **DEVE** concluir, na troca de líder ou reinício, os disparos abertos (iniciados e não concluídos) usando os ids determinísticos: procurar cada um e disparar só o que falta. Porque: um disparo lógico pode envolver várias chamadas e o agendador pode morrer no meio.
13. **DEVE** usar índice ordenado por próximo instante de disparo, consulta por janela e particionamento da agenda quando houver agendamentos criados por usuários em grande volume. Porque: varredura completa por tick é O(total) e não escala.
14. **DEVERIA** carregar em memória só a janela de curto horizonte e usar estrutura de temporizadores com custo O(1) de inserção e cancelamento (roda com hash ou hierárquica) para volume alto de temporizadores de curta duração. Porque: heap tem custo logarítmico por operação e listas ordenadas custam linear.
15. **DEVE** permitir cancelar e reprogramar um agendamento pontual, com a mensagem de trabalho validando no momento da execução se o agendamento ainda é válido. Porque: cancelar mensagem já enfileirada é, em geral, impossível; o estado atual é a fonte da verdade.
16. **DEVE** persistir mensagens com atraso em armazenamento durável e documentar o atraso máximo suportado pelo mecanismo de fila. Porque: filas de atraso nativas costumam ter teto curto, e atrasos não persistentes se perdem com o reinício do componente que os guarda.
17. **DEVERIA** aplicar prazo de início (disparo atrasado além do limite vira pulado) e prazo de conclusão por execução. Porque: trabalho velho demais pode ser incorreto ou inútil, e execução sem prazo trava a política de concorrência "proibir".
18. **DEVERIA** aplicar controle de admissão no enfileiramento (fila limitada, limite de execuções simultâneas por tarefa, ver [10-back-pressure-e-controle-de-fluxo](./10-back-pressure-e-controle-de-fluxo.md)). Porque: o agendador nunca perde o que aceitou; se o consumidor fica lento, o acúmulo cresce sem limite e sem sinal.
19. **EVITAR** executar o corpo da tarefa dentro do processo do agendador ou da réplica que a disparou. Porque: acopla duração da tarefa à disponibilidade do agendador e impede isolar cargas (ver [13-prioridade-justica-e-isolamento-de-cargas](./13-prioridade-justica-e-isolamento-de-cargas.md)).
20. **EVITAR** um agendador por nó de aplicação sem coordenação, com a mesma agenda em todos. Porque: N nós disparam N vezes.
21. **EVITAR** agendar por polling de relógio com igualdade exata (`agora == instante`). Porque: o tick pode atrasar ou ser pulado; use comparação `<=` com marcação do disparo como feito.
22. **EVITAR** persistir o próximo disparo só em memória do agendador. Porque: o reinício apaga o estado e causa perda ou repetição.
23. **DEVERIA** monitorar atraso de disparo (instante real − instante agendado), disparos pulados, execuções com prazo vencido e tamanho da agenda atrasada. Porque: falhas de agendamento são silenciosas por natureza.
24. **DEVERIA** pausar a agenda de uma tarefa sem apagá-la, sem afetar execuções já iniciadas. Porque: é a ferramenta de contenção em incidente.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Duplicar é pior que pular (cobrança, envio externo) | Falhar fechado: no máximo uma vez no disparo, com política de recuperação explícita e executor idempotente | Ao-menos-uma-vez no disparo, com executor idempotente |
| Tarefa é idempotente e pular é aceitável (limpeza periódica) | Política de concorrência "proibir"; perdidos: ignorar | Registrar cada disparo e recuperar os perdidos |
| Execução pode durar mais que o intervalo e a anterior ainda é válida | "Proibir": pular a nova e registrar | Se a nova torna a anterior obsoleta, "substituir" com cancelamento cooperativo |
| Execuções independentes por ocorrência (um lote por hora, cada um autônomo) | "Permitir" com limite de simultaneidade | Evitar "permitir" sem limite |
| Disparos perdidos importam e cada ocorrência tem dados próprios (fechamento de cada dia) | Recuperar todos os perdidos em ordem, com taxa limitada | Recuperar só o mais recente quando a tarefa processa "tudo até agora" |
| Disparo muito atrasado deixa de fazer sentido | Prazo de início: descartar e registrar | Sem prazo, executar sempre |
| Vários nós, quer simplicidade | Todas as réplicas tentam; registro único `(tarefa, instante)` decide | Líder eleito quando precisar de ordem total ou carga de leitura mínima na agenda |
| Poucas tarefas (centenas) | Agenda em tabela, varredura por janela, um agendador | Índice por próximo disparo particionado entre réplicas |
| Milhões de agendamentos de usuários | Índice ordenado durável + janela em memória + rodas de temporizadores | Evitar um temporizador de processo por agendamento |
| Atraso de segundos a poucos minutos, sem cancelamento | Mensagem com atraso nativa da fila | Armazenamento de agendamento durável e disparo na hora |
| Atraso longo, cancelável ou milhões de pontuais | Serviço/tabela de agendamento durável que enfileira no horário | Nunca guardar atraso longo só em memória |
| Horário não precisa ser exato | Deslocamento determinístico por hash da tarefa | Horário exato só quando houver requisito de negócio, e dimensionar para o pico |
| Tarefa é multietapa com compensação | Supervisor com estado por etapa e prazo (ver [15-workflows-de-longa-duracao-e-execucao-duravel](./15-workflows-de-longa-duracao-e-execucao-duravel.md)) | Tarefa simples: reenfileirar com a mesma identidade |

> Nota (posição minoritária): a literatura de agendamento distribuído em escala de datacenter prefere falhar fechado (pular a duplicar) e confirma cada disparo por consenso replicado antes de lançá-lo. Plataformas de orquestração de contêineres assumem postura mais permissiva: declaram o disparo "aproximadamente uma vez" (pode haver duplicata ou perda) e transferem a responsabilidade para o trabalho idempotente. Adote a primeira para tarefas não idempotentes de alto impacto e a segunda, mais barata, para o resto. Em ambos os casos o executor precisa ser idempotente.

> Nota (posição minoritária): alguns sistemas aceitam jitter aleatório por disparo para tarefas de clientes externos que não controlam. Deslocamento determinístico é preferível quando você controla a agenda.

## Checklist

**Ao planejar**

- [ ] Cada tarefa tem classificação: idempotente ou não; pular é aceitável ou não; duplicar é aceitável ou não.
- [ ] Definida a política de concorrência por tarefa (permitir, proibir, substituir).
- [ ] Definida a política de disparo perdido e o prazo máximo de atraso por tarefa.
- [ ] Definido o limite para recuperação em massa e o alerta correspondente.
- [ ] A identidade do disparo `(tarefa, instante_agendado)` está modelada e o registro é atômico e único.
- [ ] O id da mensagem de trabalho é derivado da identidade do disparo.
- [ ] O agendador só enfileira; o corpo da tarefa roda em trabalhadores com fila própria.
- [ ] Escolhido o modelo multinó (líder ou todos tentam com registro único) e o tempo de failover está dentro do menor intervalo.
- [ ] Horários redondos substituídos por deslocamento determinístico onde não houver requisito de exatidão.
- [ ] Para volume alto: índice por próximo disparo, particionamento e janela em memória dimensionados.
- [ ] Mensagens com atraso: atraso máximo do mecanismo conferido contra o requisito; durabilidade definida.
- [ ] Cancelamento e reprogramação definidos, com validação do estado atual na execução.
- [ ] Estado e prazo de cada execução gravados; supervisor periódico definido.

**Ao revisar**

- [ ] Reiniciar ou matar o agendador no meio de um disparo não duplica nem perde a ocorrência.
- [ ] Duas réplicas ativas simultaneamente não produzem dois disparos para o mesmo instante.
- [ ] Desligar o agendador por N intervalos e religar produz o comportamento previsto pela política.
- [ ] Tarefa lenta (maior que o intervalo) respeita a política de concorrência sem acumular.
- [ ] O executor tolera receber o mesmo disparo duas vezes.
- [ ] Nenhum corpo de tarefa roda no processo agendador.
- [ ] Há métricas de atraso de disparo, pulados, prazo vencido e agenda atrasada, com alerta.
- [ ] Sem comparação de igualdade exata de relógio e sem próximo disparo só em memória.
- [ ] Teste de carga com milhões de agendamentos confirma consulta por janela com custo limitado.
- [ ] A agenda pode ser pausada em incidente sem perder o estado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cada instância da aplicação roda a mesma agenda e e-mails saem N vezes | Registro único `(tarefa, instante)` ou líder único |
| Tarefa roda em dobro após deploy ou troca de líder | Ids determinísticos, conclusão dos disparos abertos, líder antigo para de disparar ao perder a liderança |
| Execuções empilham e o sistema degrada quando a tarefa fica lenta | Política "proibir" ou "substituir", prazo de conclusão |
| Após queda de uma hora, rajada de centenas de execuções ao voltar | Política de perdidos com colapso para o mais recente, limite e taxa |
| Tarefa crítica não rodou e ninguém soube | Registrar disparos pulados, alerta de atraso, política explícita |
| Pico de carga a cada início de minuto, hora e meia-noite | Deslocamento determinístico por hash, medir carga por segundo |
| Agendador executa o trabalho e fica indisponível durante tarefas longas | Só enfileirar; trabalhadores executam |
| Milhões de temporizadores em memória, perdidos no reinício | Índice durável por próximo disparo + janela em memória |
| Varredura completa da tabela de agendamentos a cada segundo | Índice ordenado por instante, consulta por janela, partições |
| Mensagem com atraso desaparece quando o componente reinicia | Atraso durável; staging persistente |
| Usuário cancela o lembrete e ele dispara mesmo assim | Executor valida o estado atual antes de agir |
| Disparo com `agora == instante_agendado` falha em ticks atrasados | Comparar com `<=` e marcar como feito |
| Tarefas diárias de todos os usuários às 00:00 | Distribuir por hash dentro da janela permitida (cálculo do horário local em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/)) |
| Tarefa travada eternamente em "em execução" | Prazo de conclusão e supervisor que reinicia ou escala para operador |
| Camadas de retentativa independentes (executor, fila, supervisor) multiplicam chamadas a dependência falha | Um orçamento de retentativas dono único do fim a fim |

## Exemplo agnóstico

Esquema neutro e pseudocódigo. Cada réplica roda o laço; o registro único decide quem dispara. Depois da publicação, a linha de `disparo`, e não a mensagem, é a fonte de verdade: toda mudança de estado é uma atualização condicional.

```sql
CREATE TABLE tarefa_agendada (
  id               TEXT PRIMARY KEY,
  regra            TEXT NOT NULL,        -- recorrência ou instante único
  proximo_disparo  TIMESTAMP NOT NULL,
  deslocamento_s   INTEGER NOT NULL,     -- hash(id) mod janela
  politica_conc    TEXT NOT NULL,        -- PERMITIR | PROIBIR | SUBSTITUIR
  politica_perdido TEXT NOT NULL,        -- IGNORAR | ULTIMO | TODOS
  prazo_inicio_s   INTEGER NOT NULL,
  prazo_conclusao_s INTEGER NOT NULL,
  ativa            BOOLEAN NOT NULL
);
CREATE INDEX ix_proximo ON tarefa_agendada (proximo_disparo) WHERE ativa;

CREATE TABLE disparo (
  tarefa_id        TEXT NOT NULL,
  instante         TIMESTAMP NOT NULL,   -- instante lógico agendado
  estado           TEXT NOT NULL,        -- ENFILEIRADO | EXECUTANDO | CONCLUIDO | PULADO | CANCELADO | FALHO
  publicado_em     TIMESTAMP,            -- nulo: falta publicar na fila
  ficha            INTEGER NOT NULL DEFAULT 0,  -- cresce a cada início; prova a posse
  arrendado_ate    TIMESTAMP,            -- renovado por sinal de vida
  concluir_ate     TIMESTAMP,            -- prazo total, fixado no primeiro início; não é renovado
  cancelar         BOOLEAN NOT NULL DEFAULT FALSE,
  tentativas       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tarefa_id, instante)      -- unicidade = deduplicação
);
```

```text
laço_agendador():                                  # em todas as réplicas
  a cada tick (ex.: 1 s):
    agora = relogio()
    devidas = SELECT * FROM tarefa_agendada
              WHERE ativa AND proximo_disparo <= agora
              ORDER BY proximo_disparo LIMIT lote
    para cada t em devidas:
      transação:
        travar a linha de t, pulando se outra réplica a detém; reler t
        se t.proximo_disparo > agora: continuar               # outra réplica já avançou
        ocorrencias = ocorrencias_perdidas(t, agora)          # instantes lógicos <= agora
        ocorrencias = aplicar(t.politica_perdido, ocorrencias) # ULTIMO colapsa; TODOS limita taxa
        para cada inst em ocorrencias:
          se agora - inst > t.prazo_inicio_s:
            registrar_unico(t.id, inst, PULADO); continuar
          abertos = disparos de t com estado em (ENFILEIRADO, EXECUTANDO)
          se t.politica_conc == PROIBIR e abertos não vazio:
            se t.politica_perdido == TODOS: reter inst e as seguintes para o próximo tick; sair do laço
            registrar_unico(t.id, inst, PULADO); continuar
          se t.politica_conc == SUBSTITUIR:
            abertos ENFILEIRADO -> PULADO; abertos EXECUTANDO -> cancelar = verdadeiro
          INSERT INTO disparo(t.id, inst, ENFILEIRADO) ON CONFLICT DO NOTHING
        avançar t.proximo_disparo para a próxima ocorrência não tratada + t.deslocamento_s

publicador():                                     # periódico, em qualquer réplica
  para cada d em disparo onde estado = ENFILEIRADO e publicado_em é nulo:
    fila.publicar(id = hash(d.tarefa_id, d.instante, d.tentativas), corpo = {d.tarefa_id, d.instante})
    UPDATE d SET publicado_em = agora WHERE estado = ENFILEIRADO
    # queda entre as duas linhas publica de novo com o mesmo id; a cópia não consegue iniciar o disparo duas vezes.
    # tentativas entra no id para a fila não descartar a nova tentativa como repetição da anterior

trabalhador(msg):
  transação:
    travar a linha da tarefa t
    d = ler disparo(msg.tarefa_id, msg.inst)
    se não t.ativa ou (d.tentativas == 0 e agora - d.instante > t.prazo_inicio_s):
      UPDATE d SET estado = PULADO WHERE estado = ENFILEIRADO; confirmar(msg) após o commit; retornar
    se t.politica_conc != PERMITIR e existe outro disparo de t EXECUTANDO:
      devolver msg com atraso; retornar           # SUBSTITUIR espera a anterior parar
    UPDATE d SET estado = EXECUTANDO, ficha = ficha + 1, tentativas = tentativas + 1,
                 arrendado_ate = agora + ARRENDAMENTO,
                 concluir_ate = concluir_ate ou agora + t.prazo_conclusao_s
             WHERE estado = ENFILEIRADO
  confirmar(msg)                                  # a recuperação agora depende da linha, não da mensagem
  se 0 linhas afetadas: retornar                  # cópia repetida: já iniciado ou encerrado
  POSSE = (estado = EXECUTANDO E ficha = a ficha obtida)
  executar(t, msg.inst) em unidades idempotentes por (tarefa, instante, unidade); entre elas:
    UPDATE d SET arrendado_ate = agora + ARRENDAMENTO
             WHERE POSSE E não cancelar E concluir_ate > agora
    se 0 linhas ou sem resposta antes do fim do arrendamento: parar o trabalho
  se concluiu: UPDATE d SET estado = CONCLUIDO WHERE POSSE
  senão:       encerrar_tentativa(d) WHERE POSSE

encerrar_tentativa(d):                            # uma única atualização condicional
  se d.cancelar:                                    estado = CANCELADO
  senão se d.concluir_ate < agora ou d.tentativas >= LIMITE: estado = FALHO; alertar operador
  senão:                                            estado = ENFILEIRADO, publicado_em = nulo

supervisor():                                     # periódico, também idempotente
  para cada d EXECUTANDO com arrendado_ate < agora:
    encerrar_tentativa(d) WHERE estado = EXECUTANDO E arrendado_ate < agora
    # execução lenta mas viva renova o arrendamento e não entra aqui
  para cada d ENFILEIRADO:
    se d.tentativas == 0 e agora - d.instante > prazo_inicio_s: estado = PULADO; alertar
    se d.tentativas > 0 e d.concluir_ate < agora:               estado = FALHO; alertar
    # sempre WHERE estado = ENFILEIRADO; sem isso, mensagem perdida bloquearia PROIBIR para sempre
```

A unidade de trabalho dura bem menos que o arrendamento. Uma execução pausada além dele pode acordar depois de outra ter começado: ela não consegue mais gravar em `disparo`, e o efeito fora do banco depende da idempotência por unidade ou de o recurso recusar `ficha` antiga.

Para mensagens com atraso, a mesma tabela serve com `regra = instante único` e `proximo_disparo = envio + atraso`; o laço move a mensagem para a fila de trabalho no horário. Atrasos curtos e sem cancelamento podem usar o atraso nativo da fila.

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, capítulo "Distributed Periodic Scheduling with Cron" — https://sre.google/sre-book/distributed-periodic-scheduling/ — embasa: preferir pular a duplicar, identidade do disparo por nome mais instante, dois pontos de sincronização por disparo, líder único, conclusão dos disparos abertos por nomes determinísticos, estado pequeno mantido dentro do serviço, extensão de recorrência que deixa o sistema escolher o valor e espalha lançamentos.

**Artigos/papers**

- Varghese e Lauck, "Hashed and Hierarchical Timing Wheels" (1987): o PDF original não pôde ser lido (binário); o conteúdo foi conferido pela resenha técnica abaixo, listada em Blogs.

**Blogs**

- Adrian Colyer, *the morning paper*, "Hashed and Hierarchical Timing Wheels" — https://blog.acolyer.org/2015/11/23/hashed-and-hierarchical-timing-wheels/ — embasa: tabela de esquemas e custos (lista, ordenada, árvore, roda simples, roda com hash, rodas hierárquicas), mecânica de posição `j mod N` com contador de voltas, trade-offs entre os esquemas.
- AWS Builders' Library, "Timeouts, retries, and backoff with jitter" — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: jitter em tarefas periódicas e temporizadores, deslocamento determinístico por host em vez de aleatório, picos sincronizados no início do minuto e à meia-noite.

**Sites/guias de referência**

- Microsoft Learn, Azure Architecture Center, "Scheduler Agent Supervisor pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/scheduler-agent-supervisor — embasa: papéis de agendador, agente e supervisor, estado com prazo de conclusão, supervisor que detecta execuções vencidas, passos idempotentes, orçamento de retentativas, controle de admissão, reivindicação condicional de recuperação.
- Kubernetes Documentation, "CronJob" — https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/ — embasa: política de concorrência (permitir, proibir, substituir), prazo de início para disparo atrasado, semântica "aproximadamente uma vez" com duplicata ou perda possível, comportamento com mais de 100 disparos perdidos, necessidade de tarefas idempotentes.
- Amazon SQS Developer Guide, "Amazon SQS delay queues" — https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-delay-queues.html — embasa: atraso nativo de fila (invisível desde o envio, diferente do tempo de visibilidade), teto de 15 minutos e recomendação de serviço de agendamento dedicado para atrasos longos.
