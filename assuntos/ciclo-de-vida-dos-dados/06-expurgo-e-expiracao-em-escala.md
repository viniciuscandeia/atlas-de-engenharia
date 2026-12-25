---
assunto: ciclo-de-vida-dos-dados
topico: expurgo-e-expiracao-em-escala
resumo: "Como executar a retenção na prática: expiração por tempo de vida, descarte de partições, exclusão em lotes com controle de ritmo, tarefas idempotentes, ordem entre dependentes, verificação e travas contra exclusão em massa indevida."
quando_ler: "ao desenhar o job que apaga dados vencidos, ao escolher entre DELETE em lote, partição ou TTL, ou ao investigar lag de replicação, crescimento de disco ou exclusão indevida causada por expurgo"
relacionados: [ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados, ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/08-arquivamento-de-dados, ciclo-de-vida-dos-dados/09-auditoria-de-dados, banco-de-dados/16-particionamento, banco-de-dados/17-replicacao-e-replicas-de-leitura, mensageria-e-processamento-assincrono, observabilidade-e-operacao]
---
# Expurgo e expiração em escala

Este tópico trata de **executar** a política de retenção: a mecânica de apagar dado vencido sem derrubar o sistema e sem apagar dado válido. Os prazos vêm de [Política de retenção de dados](./03-politica-de-retencao.md). Particionamento e DDL estão em [particionamento](../banco-de-dados/16-particionamento.md). Agendamento e execução assíncrona de tarefas estão em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/). Ciclo de vida de arquivos e blobs de produto está em [componentes comuns de produto](../componentes-comuns-de-produto/).

## Conceitos

**Expurgo** é a remoção física e deliberada de dados cujo prazo de retenção venceu. **Expiração** é a forma declarativa: o registro carrega o instante em que deixa de valer e o sistema o remove sozinho. Os dois são o lado operacional da retenção; sem eles a política existe só no papel.

**Quatro mecanismos, em ordem decrescente de custo por registro removido:**

1. **Descarte de unidade inteira** (partição, segmento, arquivo de armazenamento, tabela por período): remove milhões de registros como operação de metadados. Não gera log por linha nem fragmentação. Exige que todos os registros da unidade vençam juntos.
2. **Expiração por tempo de vida (TTL) nativa do armazenamento**: o motor remove por conta própria, em segundo plano. Custa pouco, mas o instante exato da remoção física não é garantido (costuma ser "dentro de uma janela", que pode chegar a dias).
3. **Exclusão em lotes** (job que apaga por faixa de chave): serve a qualquer critério, mas cada linha apagada gera log de transação, replicação, versões mortas e trabalho de limpeza. É o mecanismo que degrada o sistema quando mal controlado.
4. **Copiar o que fica e trocar** (cria estrutura nova só com os registros mantidos, troca por renomeação atômica, descarta a antiga): vale quando se apaga mais da metade do volume e a estrutura pode ficar sem escrita durante a cópia.

**Apagar não é liberar.** Em muitos motores a remoção lógica não devolve espaço ao sistema de arquivos: o espaço é reaproveitado dentro da própria estrutura, e devolvê-lo exige reconstrução. Em motores de log com compactação, a remoção é um marcador (lápide) que só elimina o dado de fato quando a compactação o alcança, sem prazo garantido. Pesquisa sobre motores desse tipo confirma que a persistência da exclusão pode ter latência ilimitada, o que importa quando há exigência legal de prazo para eliminar.

**Invisível para a aplicação ≠ removido.** Dado expirado pode continuar legível até o expurgo físico. Por isso a leitura deve filtrar por validade independentemente do expurgo (ver regra 4).

**Expurgo é uma operação em massa de alto risco.** O capítulo de integridade de dados de um livro de SRE de referência relata um caso em que um pipeline de exclusão refatorado removeu referências válidas e só foi percebido mais de um mês depois da primeira execução: cerca de 600 mil referências apagadas, 21 mil usuários afetados, recuperação a partir de fita em quase 7 dias, com cerca de 161 mil itens fora do backup, que precisaram ser recompostos por outras fontes. Causa: condição de corrida entre estágios que usavam cópias de vida curta em armazenamento secundário, sem coordenar a idade delas. O mesmo capítulo conclui que as perdas mais comuns visíveis ao usuário vêm de bugs que apagam dados ou quebram integridade referencial, e que os piores casos são exclusões de baixo volume descobertas semanas ou meses depois. Todo desenho deste tópico parte desse risco.

**Modelo mental do job de expurgo:** `selecionar candidatos (critério determinístico) → travar contra suspensão → apagar em ordem segura, em lotes pequenos → registrar progresso → verificar → medir`. Cada etapa tem uma falha própria e uma salvaguarda própria, descritas abaixo.

## Regras

1. **DEVE** escolher o mecanismo pela forma do dado, nesta ordem de preferência: descarte de unidade inteira, expiração nativa, exclusão em lotes, cópia-e-troca (ver Decisões). Porque: cada degrau acima custa ordens de grandeza menos que apagar linha a linha.
2. **DEVE** desenhar a estrutura de armazenamento para o expurgo desde o início quando o volume for grande e o dado tiver vida curta (por exemplo, particionar por instante de criação ou de vencimento). Porque: depois que a tabela tem bilhões de linhas, migrar para descarte por partição custa mais que o expurgo em si.
3. **DEVE** garantir, para descarte de unidade inteira, que todos os registros da unidade vencem juntos. Se o critério de vencimento depende de outro atributo (por exemplo, "fim do contrato"), o instante de partição NÃO serve de chave de expurgo. Porque: descartar a unidade apaga registros ainda dentro do prazo.
4. **DEVE** filtrar por validade na leitura quando a remoção física puder atrasar (expiração nativa, lotes noturnos, compactação). Porque: o dado vencido não pode aparecer para a aplicação só porque o expurgo ainda não passou.
5. **DEVE** tornar cada execução idempotente e retomável: o critério de seleção é reavaliado a cada lote, o progresso é guardado como a passada em curso, o corte dela e a última chave processada, e reexecutar um lote já concluído não tem efeito nem erro. Uma passada interrompida retoma com o mesmo corte; concluída, a seguinte recomeça da primeira chave com corte novo. Porque: o job será interrompido (deploy, falha, desligamento) e reexecutado, e um cursor que atravessa passadas pula para sempre o que venceu atrás dele.
6. **DEVE** apagar em lotes pequenos e curtos, delimitados por faixa de chave indexada (não por deslocamento), com transação própria por lote e pausa entre lotes. Porque: um DELETE gigante gera uma transação enorme, bloqueios longos, explosão de log e atraso de réplicas.
7. **DEVE** controlar o ritmo por realimentação, não por constante fixa: reduzir ou pausar o job quando atraso de replicação, latência das consultas transacionais, fila de escrita em disco ou uso de CPU passarem de um limite, e retomar quando normalizarem. Porque: a capacidade ociosa varia ao longo do dia, e o expurgo deve ser o primeiro a ceder.
8. **DEVE** executar o expurgo com prioridade inferior à carga transacional e, quando possível, fora do horário de pico, com janela e limite máximo de duração por execução. Porque: expurgo atrasado alguns dias é tolerável; transação lenta, não.
9. **DEVE** respeitar a ordem de exclusão entre dependentes: filhos antes de pais, derivados antes de origem, e a referência por último. Quando a exclusão em cascata do banco for usada em grande volume, tratá-la como não controlável em ritmo e preferir apagar explicitamente por camada, em lotes. Porque: cascata em massa roda numa transação única que não pode ser limitada.
10. **DEVE** excluir do expurgo tudo que estiver sob suspensão, por licença de descarte obtida do ponto central dentro da transação do lote, decidida uma vez por item e válida para pai e filhos; sem licença, o lote não apaga (ver [Retenção legal e suspensão de descarte](./04-retencao-legal-e-suspensao-de-descarte.md)). Porque: o expurgo é o ponto onde uma suspensão esquecida vira destruição de prova.
11. **DEVE** impor travas de volume: antes de apagar, calcular quantos registros o critério alcança e comparar com o esperado; abortar sem apagar se passar da fração esperada do total. Além disso, limitar por um teto absoluto o que cada execução pode apagar. Primeira execução, acúmulo após parada e liberação de suspensão passam do limite por motivo legítimo: preveja liberação explícita para aquela passada, com aprovador, motivo e quantidade máxima. Porque: erro de critério (filtro invertido, data nula, fuso errado, parâmetro vazio) alcança tudo de uma vez, e trava sem saída acaba desligada.
12. **DEVE** suportar execução em modo de ensaio (contar e listar amostra sem apagar) e usá-lo em toda mudança de critério antes de ligar a exclusão real. Porque: é a forma barata de ver o estrago antes de causá-lo.
13. **DEVE** ter um alerta global sobre a taxa de exclusão do sistema, com limiar alto (a referência de SRE cita algo como 10 vezes o percentil 95 observado), em vez de depender só de limites por usuário ou por job. Porque: limiares por entidade são ruidosos; o limiar global pega a exclusão descontrolada de qualquer origem.
14. **DEVE** medir e alertar sobre **atraso de expurgo**: idade do registro vencido mais antigo ainda presente, volume vencido pendente, e tempo desde a última execução bem-sucedida. Porque: expurgo que parou silenciosamente acumula passivo legal e custo e só aparece em auditoria.
15. **DEVE** verificar o resultado por consulta independente do job (existem registros vencidos além de prazo + tolerância?) e registrar a evidência: critério, janela, contagem apagada, contagem residual, executor. Porque: "o job rodou" não prova "o dado sumiu".
16. **DEVERIA** combinar exclusão lógica com adiamento antes do expurgo físico quando o risco de erro de critério for relevante, com janela de recuperação definida (ver [Soft delete × hard delete](./05-soft-delete-e-hard-delete.md)). Porque: dá tempo de descobrir um critério errado enquanto o dado ainda existe. A janela precisa caber no prazo legal máximo de eliminação.
17. **DEVERIA** usar chaves de lote estáveis e únicas (chave primária ou combinação com desempate) e evitar ordenação por coluna não única sem desempate. Porque: com chaves repetidas o lote pode não avançar ou repetir faixas indefinidamente.
18. **DEVERIA** devolver espaço em disco de forma planejada: descarte de unidade devolve espaço imediatamente; exclusão em lotes não devolve, e a reconstrução (que exige espaço para duas cópias e carga extra) deve ser agendada à parte. Porque: planejar capacidade achando que o expurgo "liberou" espaço leva a disco cheio.
19. **DEVERIA** propagar o expurgo para cópias derivadas (réplicas analíticas, índices de busca, caches, extratos) como etapa explícita, tratada em [Propagação da exclusão e eliminação definitiva](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md). Porque: apagar só na origem deixa o dado vivo em outro lugar.
20. **EVITAR** `DELETE` único com critério por data sobre tabela grande. Porque: é o padrão que produz transação longa, bloqueios e atraso de réplica.
21. **EVITAR** paginação por deslocamento (`OFFSET`) para percorrer o que apagar. Porque: o custo cresce com a posição e o deslocamento se altera à medida que linhas somem.
22. **EVITAR** apagar dentro da mesma transação que processa o fluxo de negócio. Porque: acopla a latência do usuário ao volume do expurgo.
23. **EVITAR** modo de falha "continuar mesmo assim" no job: erro inesperado deve parar e alertar. Porque: continuar após falha de pré-condição transforma um defeito em exclusão em massa.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Todo registro de um intervalo de tempo vence junto (log, evento, métrica, sessão, rascunho) e o volume é alto | Particionar por tempo e descartar a partição vencida (separar antes se precisar arquivar) | Seguir abaixo |
| O armazenamento oferece TTL nativo e a janela de remoção física (horas a dias) é aceitável pelo prazo legal | Gravar o instante de expiração no registro; filtrar por validade na leitura; monitorar o atraso | Exclusão em lotes ou partição, conforme abaixo |
| Motor orientado a log com compactação e dado de vida curta e ordenado no tempo | Agrupar por janela de tempo para que arquivos inteiros expirem; não misturar dado antigo com novo na mesma unidade | Reavaliar: marcadores de exclusão acumulados degradam leitura |
| O critério depende de atributo que varia por registro (fim de contrato, status, titular) | Exclusão em lotes por faixa de chave, com travas e ensaio | Descarte de unidade só se o atributo for a chave de partição |
| Vai apagar mais da metade da tabela e há janela sem escrita | Copiar o que fica para estrutura nova, trocar por renomeação atômica e descartar a antiga depois de um período de reversão | Lotes |
| Dependentes por chave estrangeira | Apagar por camada (folhas primeiro), lote a lote | Se o volume for pequeno, cascata do banco é aceitável |
| Replicação assíncrona e atraso sensível | Lotes menores, pausa maior e limite por atraso medido | Lotes padrão com pausa fixa |
| Critério mudou ou job novo | Modo de ensaio, revisão da contagem, depois execução real com trava de volume baixa | Execução real direta só para jobs antigos e estáveis |
| Existe suspensão legal ativa | Excluir os itens suspensos do conjunto candidato e registrar o motivo | Sem suspensão: seguir normalmente |
| Dado precisa sumir em prazo curto e firme (obrigação legal) | Expurgo físico explícito e verificado; não confiar só em compactação ou TTL sem prazo garantido | TTL nativo basta se a janela cabe no prazo |
| Tamanho do lote | Começar em torno de mil linhas e ajustar para que cada lote leve cerca de 1 segundo; reduzir se houver atraso de réplica | Lotes muito pequenos (poucas centenas) perdem para o custo fixo por lote |

> Nota (posição minoritária): o guia de manutenção de um motor de log com compactação oferece um modo que descarta arquivos expirados sem verificar se eles cobrem dados mais novos; a própria documentação o descreve como arriscado, pois pode perder dado ou ressuscitar dado já excluído. Adote só com garantia de que dado antigo e novo nunca se misturam na mesma unidade.

> Nota (posição minoritária): alguns autores preferem `DELETE ... LIMIT N` repetido até não haver mais linhas por ser mais simples. É aceitável em volume pequeno com índice no critério e ordenação determinística; em escala, a faixa de chave é preferível porque evita varrer repetidamente linhas já passadas e evita não determinismo em replicação baseada em instruções.

## Checklist

**Ao planejar**

- [ ] O prazo e o critério vêm da política de retenção, não do job.
- [ ] Mecanismo escolhido por volume e padrão de acesso, com justificativa registrada (partição, TTL, lotes, cópia-e-troca).
- [ ] Se for partição ou unidade, todos os registros da unidade vencem juntos pelo mesmo critério.
- [ ] Ordem de exclusão entre dependentes definida e testada (filhos antes de pais).
- [ ] Derivados e cópias (réplicas analíticas, índices, caches, backups) listados com a estratégia de propagação.
- [ ] Mecanismo de suspensão consultado no momento do apagamento.
- [ ] Limites de impacto definidos: atraso de replicação máximo, latência máxima, janela horária, duração máxima por execução.
- [ ] Trava de volume e valor esperado por execução definidos.
- [ ] Plano de espaço: o que devolve disco, o que não devolve, quando reconstruir.
- [ ] Prazo máximo de atraso tolerado e quem recebe o alerta.

**Ao revisar**

- [ ] O job reexecutado após interrupção no meio de um lote não duplica efeito nem falha.
- [ ] Progresso guardado como última chave, fora da transação de apagamento ou junto dela de forma consistente.
- [ ] Lotes por faixa de chave indexada, com tamanho e pausa configuráveis; nenhum `OFFSET`.
- [ ] Pausa/redução automática por atraso de réplica, latência ou carga.
- [ ] Modo de ensaio existe e foi usado na última mudança de critério.
- [ ] A última faixa (menos linhas que um lote) é apagada, inclusive em tabela pequena, e uma segunda passada alcança o que venceu depois da primeira.
- [ ] Trava de volume aborta sem apagar quando a contagem passa do limite; testada com critério deliberadamente errado.
- [ ] Datas nulas, fuso e parâmetros vazios tratados: critério com valor nulo não alcança tudo.
- [ ] Erro inesperado interrompe o job e alerta; não há fallback que continue.
- [ ] Métricas: volume apagado por execução, duração, idade do vencido mais antigo, residual, taxa de exclusão global.
- [ ] Verificação independente do job registrada como evidência.
- [ ] Leitura filtra registros vencidos enquanto a remoção física não ocorre.
- [ ] Concorrência: duas instâncias do job não apagam a mesma faixa ao mesmo tempo (exclusão mútua ou particionamento do trabalho).
- [ ] O expurgo não roda sobre cópia secundária defasada para decidir o que apagar.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `DELETE` único com filtro por data em tabela de centenas de milhões de linhas; réplica atrasa minutos ou horas | Lotes por faixa de chave com pausa e limite por atraso, ou descarte de partição |
| Job noturno "sempre foi rápido" que passa a durar horas e invade o horário de pico | Janela máxima, limite de duração, ajuste de ritmo e alerta de duração |
| Expurgo roda por meses sem falha aparente mas há dados de anos atrás ainda presentes | Métrica de idade do vencido mais antigo e consulta de verificação independente |
| Disco continua cheio depois de apagar metade da tabela | Entender que a remoção lógica não devolve espaço; planejar descarte de unidade, reconstrução ou cópia-e-troca |
| Estrutura fragmentada e leituras lentas depois de expurgo grande | Limpeza/compactação agendada e medida; lotes menores para o motor acompanhar |
| Cascata do banco apagando milhões de filhos numa transação | Apagar por camada em lotes explícitos |
| Critério com data nula ou parâmetro vazio apaga tudo | Trava de volume, validação do critério, ensaio, falha fechada |
| Alguém reexecuta o job após interrupção e ele repete ou duplica efeito | Idempotência: reavaliar critério por lote, retomar por última chave |
| Partição descartada contém registros ainda dentro do prazo | Particionar pela chave que realmente define o vencimento ou usar lotes |
| Job de expurgo opera sobre réplica defasada e decide errado | Decidir sobre a fonte da verdade ou ler com consistência adequada |
| Dado expirado aparece na tela porque o TTL ainda não removeu | Filtro por validade na leitura |
| Job apaga item sob suspensão legal | Licença de descarte do ponto central por lote, com os bloqueados registrados |
| Trava de volume desligada porque barrava o acúmulo legítimo | Teto por execução e liberação aprovada por passada |
| Dois jobs concorrentes colidem em deadlock ou bloqueio | Exclusão mútua, divisão por faixa, lotes curtos |
| Backup e réplica analítica mantêm o dado "eliminado" indefinidamente | Tratar em [propagação da exclusão](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md) e fixar retenção dos backups |
| Falha do job só descoberta em auditoria | Alerta de tempo desde a última execução bem-sucedida |
| Alerta por usuário ou por job nunca dispara a tempo | Alerta global de taxa de exclusão com limiar alto |
| Contagens do job incompatíveis com a contagem da tabela (nada reconciliado) | Reconciliar apagados + residual com o inventário e registrar |

## Exemplo agnóstico

Esquema neutro: tabela de eventos `evento(id, criado_em, vence_em, ...)` e filha `evento_item(evento_id, ...)`. `vence_em` já é a data elegível calculada pela [política](./03-politica-de-retencao.md), com a folga do lado certo; o job não a recalcula. As suspensões ficam no ponto central do [tópico 04](./04-retencao-legal-e-suspensao-de-descarte.md), não em coluna nem tabela deste banco.

```
-- Parâmetros (por job, em configuração):
TAMANHO_LOTE        = 1000
PAUSA_BASE_SEG      = 1
LIMITE_ATRASO_REPL  = 5      -- segundos
LIMITE_FRACAO       = 0.02   -- trava de critério: fração do total esperada por passada, calibrada por tabela
TETO_POR_EXECUCAO   = 500000 -- linhas apagadas por execução; o resto fica para a próxima
JANELA_MAX_SEG      = 3600

progresso_expurgo(job, passada_id, corte, cursor, bloqueados, estado)   -- estado = EM_CURSO | CONCLUIDA

funcao expurgar(agora, modo):                  -- modo = ENSAIO | REAL
  obter trava exclusiva do job ou sair
  encerrar licença que uma execução anterior deixou aberta (tópico 04)
  anterior = ultima_passada("expurgo_evento")
  se anterior.estado = EM_CURSO: passada = anterior          -- retoma com o mesmo corte e o mesmo cursor
  senao: passada = nova_passada(corte = agora, cursor = ANTES_DA_PRIMEIRA_CHAVE)
                                               -- id aleatório: sequência do banco repetiria após um restore
  se passada.corte é nulo ou passada.corte > agora: abortar("critério inválido")

  candidatos = contar(evento onde vence_em < passada.corte) - bloqueados da última passada concluída
  se candidatos > LIMITE_FRACAO * contar(evento):
     se modo = REAL e nao existe liberacao aprovada(passada.id, maximo >= candidatos):
        alertar("expurgo acima do esperado"); abortar sem apagar

  se modo = ENSAIO: devolver(candidatos, amostra(20)); fim   -- não grava passada

  gravar passada se nova
  se registro_de_eliminacoes.anulada(passada.id): marcar CONCLUIDA; fim      -- passada desfeita por erro de critério
  registro_de_eliminacoes.garantir_ordem(passada.id, critério, corte, versão da política)   -- tópico 11; antes de apagar
  inicio = relogio(); apagados_exec = 0
  repetir:
    se relogio() - inicio > JANELA_MAX_SEG ou apagados_exec >= TETO_POR_EXECUCAO: fim   -- passada segue EM_CURSO

    se medir_atraso_replicacao() > LIMITE_ATRASO_REPL ou latencia_p95_transacional() > LIMITE:
        dormir(PAUSA_BASE_SEG * 5); continuar

    fim_faixa = proxima_chave(evento, apos=cursor, deslocamento=TAMANHO_LOTE)  -- índice na chave
    ultima    = fim_faixa é nulo                              -- restam menos linhas que um lote
    se ultima: fim_faixa = maior_chave(evento) ou cursor      -- tabela vazia: faixa vazia

    -- um lote = uma transação curta, reavaliando o critério dentro dela
    iniciar_transacao
      ids = selecionar id de evento
              onde id > cursor e id <= fim_faixa e vence_em < passada.corte, com trava de linha
      lic = autorizar_descarte("expurgo_evento", (passada.id, cursor), ids, "prazo")  -- erro: desfazer, alertar, parar
      apagar evento_item onde evento_id em lic.permitidos     -- filhos primeiro, pela mesma decisão
      apagar evento      onde id        em lic.permitidos
      gravar em saida("evento.eliminado", lic.permitidos)     -- propagação, tópico 07
      gravar_progresso(passada, cursor=fim_faixa, bloqueados += tamanho(lic.bloqueados),
                       estado = CONCLUIDA se ultima, senao EM_CURSO)
    confirmar
    encerrar_licenca(lic, executada)                          -- se a transação foi desfeita: desfeita

    registrar_metricas(lic.permitidos, lic.bloqueados, fim_faixa)
    apagados_exec += tamanho(lic.permitidos); cursor = fim_faixa
    se ultima: registro_de_eliminacoes.concluir(passada.id, este_sistema); sair
    dormir(PAUSA_BASE_SEG)

-- Verificação independente (job separado, após o expurgo):
residual = contar(evento onde vence_em < agora - TOLERANCIA_VERIFICACAO) - sob suspensão segundo o ponto central
registrar_evidencia(criterio, corte, apagados_total, residual, executor)
se residual > 0: alertar("atraso de expurgo", idade_do_mais_antigo)
```

Notas do exemplo: o progresso é confirmado na mesma transação do lote, então uma queda retoma a passada do ponto exato, com o corte dela. Passada concluída não deixa cursor: a seguinte recomeça da primeira chave e alcança o que venceu nesse meio-tempo. Filhos e pai saem pela mesma licença, então uma suspensão criada no meio do lote não separa um do outro. Depois de um restore, a passada volta ao estado do ponto restaurado, junto com os dados, e o expurgo roda de novo antes de a aplicação subir (ver [Restore testado](./11-restore-testado.md)); o registro guarda o critério da passada, não uma entrada por linha. A verificação roda separada para não confiar na contagem do próprio job.

Variante por partição (volume alto, vencimento uniforme por período):

```
funcao rotacionar(agora):
  criar_particao(para=agora + ANTECEDENCIA)             -- sempre à frente, antes de precisar
  para cada particao onde limite_superior < agora - PRAZO_RETENCAO:
      lic = autorizar_descarte("rotacao", particao, resumo_de_escopo(particao), "prazo")
      se lic tem bloqueados: encerrar_licenca(lic, desfeita); pular e registrar   -- ou copiar os itens suspensos e descartar depois
      se precisa arquivar: desanexar(particao); arquivar(particao); verificar(arquivo)
      descartar(particao)                               -- operação de metadados
      encerrar_licenca(lic, executada)
      registrar_evidencia(particao, linhas_estimadas)
```

Prever bloqueio de metadados curto na tabela mãe durante o descarte e preferir a forma de desanexar que não bloqueia leitura e escrita, quando o motor oferecer.

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering* (Google), cap. 26 "Data Integrity: What You Read Is What You Wrote" — https://sre.google/sre-book/data-integrity/ — embasa: soft e lazy deletion, janelas de 15 a 60 dias, defesa em camadas (exclusão lógica, backups, validação), replicação não é recuperação, validadores fora do caminho de serviço, caso de exclusão em massa (cerca de 600 mil referências, 21 mil usuários, mais de um mês até a detecção, cerca de 161 mil itens fora do backup) e o alerta global de taxa de exclusão (limiar de ~10x o percentil 95).
- Kleppmann, *Designing Data-Intensive Applications*, caps. 3 (motores de armazenamento, compactação e lápides) e 5 (replicação) (não aberto: citado por conhecimento consolidado) — embasa: remoção em motores de log por lápide e compactação, atraso de réplicas assíncronas; confirmado nas fontes abertas de Sarkar et al. e Cassandra abaixo.
- Campbell, Majors, *Database Reliability Engineering*, caps. sobre gestão de dados e operações (não aberto: citado por conhecimento consolidado) — embasa: tratar mudanças em massa como operações de risco e medir impacto; confirmado pelas fontes abertas acima.

**Artigos/papers**

- Sarkar et al., "Enabling Timely and Persistent Deletion in LSM-Engines" (ACM TODS, 2023) — https://disc.bu.edu/papers/tods2023-sarkar — embasa: exclusão em motores de log com compactação não tem prazo garantido de persistência; exclusão por atributo que não é a chave de ordenação força reescrita; descarte de páginas inteiras evita a reescrita; relevância para eliminação com prazo legal.

**Blogs**

- "MySQL Big DELETEs" (mysql.rjweb.org, documentação técnica de blog pessoal) — https://mysql.rjweb.org/doc.php/deletebig — embasa: lote por faixa de chave de cerca de mil linhas (~1 segundo por lote), pausa entre lotes, atraso de replicação, não determinismo de `DELETE ... LIMIT`, retomada pela última chave, descarte de partição nightly, cópia-e-troca para apagar mais da metade, limites de devolução de espaço.
- Confluent, "Handling GDPR with Apache Kafka: How does a log forget?" — https://www.confluent.io/blog/handling-gdpr-log-forget/ — embasa: expiração por retenção de tempo, exclusão por chave em log compactado, ausência de indicação de quando a remoção ocorre sem ajuste, combinação de compactação e expiração.

**Sites/guias de referência**

- PostgreSQL Documentation, "Table Partitioning" — https://www.postgresql.org/docs/current/ddl-partitioning.html — embasa: descartar ou desanexar partição é muito mais rápido que `DELETE` em massa e evita a limpeza de versões mortas; bloqueio forte na tabela mãe e a variante concorrente; desanexar antes de descartar para arquivar.
- Amazon DynamoDB Developer Guide, "Using time to live (TTL)" — https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html — embasa: expiração declarativa com remoção típica em até alguns dias, sem consumir capacidade de escrita, itens vencidos ainda legíveis até a remoção (filtrar na leitura), exclusão por expiração propagada a réplicas.
- Apache Cassandra Documentation, "Time Window Compaction Strategy" — https://cassandra.apache.org/doc/latest/cassandra/managing/operating/compaction/twcs.html — embasa: agrupar por janela de tempo para descartar arquivos inteiros ao expirar, escritas fora de ordem quebram o efeito, risco do modo agressivo que descarta sem verificar.
