---
assunto: mensageria-e-processamento-assincrono
topico: workflows-de-longa-duracao-e-execucao-duravel
resumo: "Como um processo de várias etapas dura de minutos a meses e sobrevive a falhas e implantações: histórico persistido, reexecução determinística, atividades separadas da orquestração, temporizadores e sinais duráveis, versionamento e critérios para adotar um motor."
quando_ler: "ao projetar um processo com várias etapas, esperas longas, aprovação humana ou prazos, ao decidir entre jobs encadeados e um motor de workflow, ou ao alterar código de workflows em andamento"
relacionados: [mensageria-e-processamento-assincrono/12-jobs-em-background, mensageria-e-processamento-assincrono/14-agendamento-de-tarefas, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/05-publicacao-confiavel-e-durabilidade-de-mensagens, mensageria-e-processamento-assincrono/18-antipadroes-e-criterios-de-escolha-em-mensageria, sistemas-distribuidos-e-consistencia, arquitetura-e-estilos]
---
# Workflows de longa duração e execução durável

## Conceitos

**Workflow de longa duração**: processo de várias etapas cujo tempo de relógio (minutos a meses) é dominado por espera: resposta de pessoa, prazo, sistema externo lento, janela de negócio. O processo precisa sobreviver a reinício de processos, falhas de máquina e novas implantações sem perder o ponto em que estava.

**Execução durável**: o runtime persiste o progresso do processo a cada passo e o retoma em qualquer worker disponível. Variáveis locais e o ponto de execução "sobrevivem" porque o estado é reconstruído, não porque a memória é salva. Resolve o que fila e job isolados não resolvem: um job é uma unidade sem memória do todo; quem coordena várias etapas precisa guardar à mão o estado, os retries, os timeouts, as esperas e um varredor que encontre trabalho incompleto. A execução durável entrega esse conjunto como mecanismo único.

**Duas partes com papéis opostos**:

| Parte | Papel | Restrição |
|---|---|---|
| **Orquestração** (código do workflow) | Decide a ordem, ramifica, espera, agrega resultados | Determinística, sem efeito colateral, sem I/O direto |
| **Atividade** | Executa um efeito colateral (chamada externa, gravação, e-mail) | Livre, mas pode rodar mais de uma vez: deve ser idempotente |

**Histórico de eventos**: log ordenado e durável de tudo que já aconteceu na execução: atividade agendada, atividade concluída com resultado, temporizador iniciado e disparado, sinal recebido, filho iniciado. É a fonte da verdade do estado. O código de orquestração emite **comandos** (agendar atividade, iniciar temporizador); o motor os converte em **eventos** persistidos.

**Reexecução determinística (replay)**: para retomar, o motor não restaura um snapshot de memória. Ele roda o código de orquestração desde o início e, a cada comando, consulta o histórico: se o evento correspondente já existe, devolve o resultado gravado em vez de refazer o trabalho; ao chegar ao primeiro comando sem evento, executa-o de verdade. Atividades concluídas não rodam de novo no replay. O mesmo mecanismo é chamado de event sourcing do estado do processo (gravar o log de decisões e reconstruir por reexecução).

**Temporizador durável**: espera registrada como evento. Sobrevive a quedas; ao reiniciar, dispara se o prazo já passou. Esperar não consome thread nem processo, então milhões de esperas coexistem. A duração é mínima, não exata.

**Sinal (mensagem para dentro)**: dado entregue a uma execução em andamento, gravado no histórico. **Consulta**: leitura do estado sem alterá-lo nem gravar no histórico. **Atualização**: sinal com validação e resposta síncrona. Mecanismo de espera por aprovação humana, callback de terceiros e cancelamento externo.

**Workflow filho**: execução independente iniciada por outra, com histórico próprio. Serve para particionar histórico, isolar falhas e reutilizar fluxos.

**Continuação (reinício com histórico novo)**: a execução se encerra e dá lugar a outra, com o mesmo identificador lógico e histórico vazio, carregando como entrada apenas o estado necessário. Resolve o crescimento do histórico e a permanência em código antigo.

**Gerenciador de processo (Process Manager)**: padrão de integração em que um componente central mantém o estado de uma sequência de passos e decide o próximo com base em resultados intermediários, em oposição a uma sequência fixa e linear (Routing Slip). Cada instância é iniciada por uma mensagem de gatilho e correlacionada às respostas. Um motor de execução durável é uma implementação robusta desse padrão, com o estado persistido pelo histórico. Custo conhecido do padrão: o centro vira gargalo e ponto de acoplamento.

**Fluxo declarativo × fluxo como código**:

| Aspecto | Declarativo (máquina de estados em dados) | Como código (programa determinístico) |
|---|---|---|
| Forma | Grafo de estados em documento (JSON, diagrama executável) | Função em linguagem de uso geral |
| Ramificação, laços, composição | Limitada ao vocabulário da definição | Toda a linguagem, com abstração e testes unitários |
| Visualização | Nativa, auditável por não programadores | Reconstruída do histórico |
| Versionamento | Definição versionada como dado; execuções fixam a versão | Exige disciplina de compatibilidade de replay |
| Integrações | Conectores prontos, pouca cola de código | Atividades escritas à mão |
| Risco típico | Lógica espalhada em expressões dentro do documento | Quebrar determinismo sem perceber |

Os dois compartilham o mesmo contrato: estado persistido por passo, efeitos fora do orquestrador.

**Garantias de execução**: o motor garante que o fluxo progride; a atividade, em geral, é entregue **ao menos uma vez** (retentativa após timeout ou queda do worker). Alguns motores declarativos oferecem execução "uma vez por estado" para modo durável. O modo de curta duração e alto volume é "ao menos uma vez" quando disparado de forma assíncrona e "no máximo uma vez" quando chamado de forma síncrona (não reinicia após falha: a retentativa fica com o chamador); nos dois, o estado não é persistido entre passos. A escolha entre durável e curto é uma escolha entre auditoria e custo.

## Regras

1. **DEVE** persistir o progresso de cada passo antes de considerá-lo concluído, em armazenamento durável com escrita atômica do evento. Porque: o ponto de retomada depende desse registro; sem ele, queda no meio do passo perde ou duplica trabalho.
2. **DEVE** manter o código de orquestração determinístico: mesmas decisões para o mesmo histórico. Porque: o replay compara o que o código pede com o que o histórico registra; divergência quebra a execução.
3. **DEVE** mover para atividades toda leitura de relógio, aleatoriedade, geração de identificador, rede, disco, banco, variável de ambiente e estado global mutável. Alternativa: usar as APIs do próprio motor para tempo, sorteio e identificador, que são gravadas e reproduzidas. Porque: esses valores mudam entre execuções e produzem caminhos diferentes no replay.
4. **DEVE** usar temporizadores duráveis do motor em vez de sleep, espera de thread ou agendador externo ad hoc. Porque: sleep comum não sobrevive a reinício e prende recursos; o temporizador durável é evento do histórico.
5. **DEVE** tornar cada atividade idempotente ou protegê-la com chave de idempotência estável entre retentativas (por exemplo, identificador da execução + identificador do passo, nunca valor sorteado a cada tentativa). Porque: a atividade pode rodar de novo após timeout, queda do worker ou perda da confirmação; ver [consumidores idempotentes](./06-consumidores-idempotentes-e-deduplicacao.md).
6. **DEVE** definir timeout por atividade e política de retentativa explícita (intervalo inicial, fator de recuo, intervalo máximo, limite total de duração, lista de erros não retentáveis). Porque: o motor não distingue atividade lenta de worker morto sem um prazo; padrão de retentativa ilimitada esconde falha permanente.
7. **DEVE** classificar erros: transitório (retentar), permanente (não retentar, ex.: entrada inválida, cartão recusado) e de negócio (tratado no fluxo como ramo, não como exceção técnica). Porque: retentar erro permanente só queima recurso e atrasa a falha visível.
8. **DEVE** usar heartbeat (sinal de vida periódico) em atividades longas, com timeout de heartbeat menor que o timeout total. Porque: detecta worker morto em segundos em vez de esperar o prazo inteiro.
9. **DEVE** tratar versionamento antes da primeira implantação em produção: escolher estratégia (versões isoladas por implantação, ramificação por marcador de versão no código, ou ambas) e criar teste de replay contra históricos reais. Porque: execuções em andamento reexecutam o código novo; adicionar, remover ou reordenar passos quebra o replay.
10. **DEVE** controlar o tamanho do histórico: limitar eventos por execução e usar filhos e continuação antes dos limites do motor. Porque: histórico grande degrada o replay e, ao passar do limite rígido, a execução é encerrada à força.
11. **DEVE** passar às atividades e aos filhos entradas pequenas e serializáveis (identificadores e referências, não documentos grandes). Porque: toda entrada e saída é gravada no histórico e pesa em replay, armazenamento e limite de payload.
12. **DEVE** tornar a espera por evento externo sempre limitada por prazo (corrida entre sinal e temporizador) e definir o que acontece no prazo vencido: escalar, lembrar, cancelar ou compensar. Porque: espera sem prazo vira processo zumbi que ninguém enxerga.
13. **DEVE** garantir que sinais não se percam em continuação: preservar ou reencaminhar os pendentes na entrada da nova execução. Porque: sinal recebido entre o último passo e o reinício some se não for tratado.
14. **DEVE** definir semântica de cancelamento: pedido de cancelamento chega ao fluxo como evento, o fluxo decide como encerrar atividades em curso (cooperativo, com limpeza) e quais compensações aplicar. Porque: cancelar à força deixa efeitos colaterais parciais; o desenho de compensação em si é assunto de [consistência distribuída](../sistemas-distribuidos-e-consistencia/).
15. **DEVERIA** usar identificador de negócio como identificador da execução (pedido, contrato) e rejeitar o início duplicado. Porque: torna o início idempotente e permite localizar a execução sem tabela de apoio.
16. **DEVERIA** passar um único objeto de entrada ao workflow, com campos opcionais acrescentados ao longo do tempo. Porque: mudar a assinatura quebra o início de novas execuções e a compatibilidade com as antigas.
17. **DEVERIA** quebrar atividade grande em atividades menores quando as partes têm falhas e custos de retentativa distintos. Porque: só o passo que falhou reexecuta. Contrapartida: cada atividade adiciona eventos ao histórico.
18. **DEVERIA** expor estado de negócio consultável (etapa atual, pendências, prazo) por consulta ou por campos pesquisáveis, em vez de exigir leitura do histórico bruto. Porque: suporte e produto precisam de resposta sem decodificar eventos.
19. **DEVERIA** incluir identificador da execução e do passo em logs e métricas de atividades, e métricas de execuções abertas por tipo e idade. Porque: depurar execução travada exige correlação entre histórico e logs da atividade.
20. **EVITAR** lógica de retentativa dentro da atividade quando o motor já retenta. Porque: esconde a falha das métricas do motor e multiplica tentativas (N × M).
21. **EVITAR** laços sem limite no orquestrador (processar fila inteira, paginação sem teto). Porque: cada iteração com atividade cresce o histórico; use lotes com limite e continuação.
22. **EVITAR** compartilhar variáveis globais ou singletons mutáveis entre execuções e dentro do orquestrador. Porque: estado fora do histórico diverge entre workers e entre replays.
23. **EVITAR** iterar sobre coleção sem ordem estável (mapa, conjunto) ao agendar comandos. Porque: a ordem diferente no replay muda a sequência de comandos e quebra a correspondência.
24. **EVITAR** modelar como workflow o que cabe numa única transação ou num único job. Porque: o motor tem custo operacional e cognitivo; ver árvore de decisão abaixo.

### Mudanças compatíveis e incompatíveis com replay

| Mudança no código do orquestrador | Seguro com execuções em andamento? |
|---|---|
| Alterar duração de um temporizador futuro, timeout ou política de retentativa de atividade | Sim (vale para comandos ainda não emitidos) |
| Alterar valores passados a atividades ainda não agendadas | Sim |
| Acrescentar leitura de metadados do contexto que não gera comando | Sim |
| Adicionar, remover ou reordenar atividade, temporizador, filho, espera por sinal | Não, exige versionamento |
| Trocar o tipo ou o nome de atividade ou filho | Não |
| Alterar tipo de retorno de atividade já registrada no histórico | Não (desserialização do resultado antigo falha) |
| Mudar condição que decide ramo já tomado em execuções antigas | Não |

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O processo cabe numa transação ou num job curto sem espera | Job em background simples ([jobs](./12-jobs-em-background.md)) | Siga abaixo |
| Há 2 a 3 passos, todos curtos, sem espera, e perder o fluxo no meio é tolerável com reprocessamento manual | Jobs encadeados por mensagens, com idempotência e [DLQ](./09-dead-letter-queue-e-reprocessamento.md) | Siga abaixo |
| Há espera longa (horas+), prazo, aprovação humana, retentativa com estado, ramificações por resultado ou necessidade de saber "em que passo está cada instância" | Motor de execução durável (código ou declarativo) | Reavalie: provavelmente é job ou agendamento ([agendamento](./14-agendamento-de-tarefas.md)) |
| A equipe já escreve tabela de estado + varredor + temporizador + retentativa para um fluxo | Migre para motor: você está construindo um mal feito | Mantenha jobs, mas ponha limite de passos |
| O fluxo é diagrama de negócio que não programadores precisam ler e revisar | Declarativo, com atividades como conectores | Fluxo como código |
| A lógica tem laços, composição dinâmica, abstração, muitos testes unitários | Fluxo como código | Declarativo |
| Orquestração de alto volume e curta duração (segundos), efeitos idempotentes | Modo de curta duração, sem estado persistido por passo: disparo assíncrono (ao menos uma vez), ou chamada síncrona (no máximo uma vez) com retentativa do chamador | Modo durável com garantia "uma vez por passo" para efeitos não idempotentes |
| Efeito colateral não idempotente (pagamento, e-mail, reserva) | Chave de idempotência na chamada, mais atividade com timeout curto e sem retentativa cega; se o parceiro não suportar, registrar intenção e consultar o resultado antes de repetir | Marque o passo para revisão humana em caso de resultado desconhecido |
| Histórico se aproxima do limite (eventos ou tamanho) | Continuação com estado mínimo, ou divisão em filhos | Particione o trabalho por lote desde o início |
| Há muitas execuções em andamento e mudança incompatível | Isolar por versão (execuções antigas terminam em workers antigos, novas nascem na versão nova) ou ramificar por marcador | Drenar: parar de aceitar novas e esperar terminar |
| A mudança é compatível com replay | Implantar com teste de replay passando | — |
| Execuções vivem meses e a implantação é frequente | Continuação periódica para migrar para o código novo | Mantenha workers antigos vivos até o fim das execuções |
| Espera por pessoa | Sinal ou atualização + temporizador de lembrete e de expiração | Callback com token entregue ao sistema de tarefas |
| Sistema externo responde por mensagem ou webhook | Espera por sinal correlacionado + prazo | Polling por atividade com intervalo crescente (só se não houver callback) |
| Orquestração × coreografia | Escolha de estilo é decisão de [arquitetura](../arquitetura-e-estilos/) | — |

**Esperas longas e prazos**: modelar como corrida entre "evento esperado" e "temporizador de prazo". Ao ganhar o evento, cancelar o temporizador. Ao ganhar o temporizador, executar a política de vencimento. Lembretes são temporizadores adicionais em laço com limite.

**Intervenção humana**: o fluxo cria a tarefa (atividade), espera o sinal de decisão com prazo e registra quem decidiu. Gestão de tarefas (atribuição, reatribuição por ausência, filas por equipe, escalonamento) é capacidade de produto distinta da espera: se for complexa, use um componente de tarefas humanas e deixe o workflow só esperar o resultado.

**Observar, depurar e corrigir execução travada**:

1. Verificar a categoria: esperando sinal, esperando temporizador, atividade em retentativa, erro de não determinismo, ou worker ausente.
2. Atividade em retentativa: ler tentativa atual e último erro; corrigir a causa (dependência, dado) e deixar a retentativa seguir, ou marcar erro permanente.
3. Não determinismo após implantação: reverter para o código anterior, ou implantar versão com ramificação compatível; a execução retoma sem perda porque o histórico é intacto.
4. Espera sem fim: enviar o sinal esperado manualmente (com registro de quem e por quê) ou encerrar com compensação.
5. Reproduzir localmente carregando o histórico exportado no código atual (replay offline) e depurar passo a passo.
6. Quando não houver reparo: cancelar de forma cooperativa; terminar à força só em último caso, porque pula limpeza.
7. Para correção em massa, operar por lote sobre consulta de execuções (tipo, estado, idade) com reinício, reenvio de sinal ou cancelamento.

> Nota (posição minoritária): parte da comunidade defende que a execução durável torna desnecessários padrões como saga, outbox, filas de trabalho e máquinas de estado explícitas. A posição dominante em engenharia de integração é que ela os reduz, não os elimina: efeitos em sistemas externos continuam exigindo idempotência e compensação, e consistência entre o histórico do motor e o banco do domínio continua sendo problema do projeto. Quem faz essa afirmação costuma ser vendedor de motor.

> Nota (posição minoritária): alguns defendem nunca ramificar por marcador de versão e sempre isolar por implantação lado a lado; outros usam o marcador como padrão. Ambos funcionam; o isolamento é mais seguro, o marcador mantém a infraestrutura mais simples. Combinar é comum.

## Checklist

**Ao planejar**

- [ ] O processo realmente espera (humano, prazo, terceiro) ou tem estado entre etapas que não cabe num job?
- [ ] Listei cada efeito colateral e decidi a chave de idempotência de cada um.
- [ ] Separei o que é decisão (orquestrador) do que é efeito (atividade).
- [ ] Defini timeout, retentativa, erros não retentáveis e heartbeat de cada atividade.
- [ ] Defini prazo para cada espera externa e a ação no vencimento (lembrar, escalar, cancelar, compensar).
- [ ] Estimei eventos por execução e defini ponto de continuação ou divisão em filhos.
- [ ] Decidi a estratégia de versionamento e criei o teste de replay antes da primeira implantação.
- [ ] Defini identificador de negócio como identificador da execução e política de início duplicado.
- [ ] Defini consulta de estado de negócio e campos pesquisáveis para suporte.
- [ ] Defini retenção do histórico e política de dados pessoais gravados nele (ver [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/)).
- [ ] Decidi o que acontece com execuções em andamento a cada implantação.
- [ ] Defini quem opera execuções travadas e quais ferramentas usa.

**Ao revisar**

- [ ] O orquestrador não lê relógio, aleatório, rede, disco, ambiente nem estado global.
- [ ] Nenhum sleep comum nem espera de thread no orquestrador.
- [ ] Coleções percorridas em ordem estável ao emitir comandos.
- [ ] Nenhuma atividade sem timeout; nenhuma retentativa ilimitada sem limite total.
- [ ] Atividades não idempotentes protegidas por chave estável entre tentativas.
- [ ] Entradas e saídas pequenas; documentos grandes por referência.
- [ ] Laços limitados; continuação preserva sinais pendentes.
- [ ] Mudança de código revisada contra a tabela de compatibilidade de replay; teste de replay com histórico real passa.
- [ ] Cancelamento tratado: atividades param de forma cooperativa e a limpeza roda.
- [ ] Métricas: execuções abertas por tipo e idade, atividades em retentativa, falhas de replay, tamanho de histórico.
- [ ] Erros de negócio tratados como ramos do fluxo, não como exceções técnicas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabela de estado do processo + varredor periódico + coluna "próxima tentativa" para um fluxo de vários passos | Motor de execução durável; jobs encadeados viraram motor mal feito |
| Cadeia de jobs onde cada um enfileira o próximo e ninguém sabe quantas instâncias estão no passo 3 | Estado central do processo com visibilidade por instância |
| Falhas de não determinismo logo após implantação | Aplicar versionamento e teste de replay; reverter o código |
| `now()`, `random()`, `uuid()` ou leitura de config dentro do orquestrador | Usar tempo, sorteio e identificador do contexto, ou passar o valor como entrada ou resultado de atividade |
| Chamada HTTP direta no orquestrador | Mover para atividade |
| Atividade que faz 5 efeitos em sequência e falha no 4º | Dividir em atividades menores ou torná-la idempotente por passo |
| Chave de idempotência gerada a cada tentativa | Derivar da execução e do passo, estável entre tentativas |
| Retentativa ilimitada de erro permanente (dado inválido) | Classificar erro como não retentável e tratar como ramo de negócio |
| Execução com dezenas de milhares de eventos | Continuação periódica e filhos; lotes com limite |
| Passar o documento inteiro como entrada de atividade ou filho | Passar referência; buscar na atividade |
| Espera por aprovação sem prazo | Corrida com temporizador, lembretes e expiração |
| Espera por sinal que ninguém sabe quem envia | Registrar emissor, correlação e tela/ferramenta de reenvio |
| Dois workers com versões diferentes consumindo o mesmo tipo de execução | Isolar fila ou grupo de workers por versão, ou compatibilidade garantida |
| Workflow para tarefa de 200 ms numa única chamada | Função ou job comum |
| Lógica de negócio escondida em expressões dentro do documento declarativo | Mover para atividade ou usar fluxo como código |
| Sinal perdido na continuação | Preservar sinais pendentes ou reenviá-los à nova execução |
| Cancelamento por encerramento forçado | Cancelamento cooperativo com limpeza e compensação |
| Execução travada resolvida por edição direta no armazenamento do motor | Operar por API do motor: sinal, reinício, cancelamento, replay |
| Orquestrador central que conhece o interior de todos os serviços | Atividades como contratos estreitos; considerar coreografia quando o acoplamento crescer (ver [arquitetura](../arquitetura-e-estilos/)) |

## Exemplo agnóstico

Fluxo de aprovação de crédito, com espera humana, lembretes, prazo e efeito não idempotente. Pseudocódigo do orquestrador (determinístico):

```text
workflow aprovar_credito(entrada):          # entrada = { id_proposta, valor, versao_schema }
    # id_execucao = id_proposta (início duplicado é rejeitado)
    resultado_score = atividade(consultar_score, entrada.id_proposta,
                                timeout_total = 2min,
                                retentativa = { inicial: 1s, fator: 2, maximo: 30s,
                                                duracao_maxima: 10min,
                                                nao_retentaveis: [DADO_INVALIDO] })

    se resultado_score.faixa == "REPROVADO":
        atividade(notificar_cliente, id_proposta, "reprovado")   # idempotente por (execucao, passo)
        retornar REPROVADO

    atividade(criar_tarefa_analise, id_proposta)                  # cria item numa fila humana

    prazo = agora_do_contexto() + 3 dias                          # relógio do contexto, não do sistema
    lembrete_n = 0
    enquanto verdadeiro:
        evento = esperar_primeiro(
            sinal("decisao_analista"),
            temporizador_duravel(min(prazo, agora_do_contexto() + 1 dia)) )
        se evento é sinal:
            decisao = evento.dados
            pare
        se agora_do_contexto() >= prazo:
            atividade(escalar_para_gestor, id_proposta)
            retornar EXPIRADO
        lembrete_n += 1
        atividade(lembrar_analista, id_proposta, lembrete_n)

    se decisao.aprovado:
        # efeito não idempotente: chave estável por execução + passo
        atividade(liberar_credito, id_proposta, chave = id_execucao + ":liberar",
                  timeout_total = 30s, retentativa = { maximo_tentativas: 3 })
        retornar APROVADO
    senão:
        atividade(notificar_cliente, id_proposta, "reprovado")
        retornar REPROVADO
```

Cada `atividade` grava um evento "agendada" e outro "concluída com resultado" no histórico. Após queda do worker no meio da espera, outro worker reexecuta o código desde o início; as chamadas já concluídas devolvem o resultado gravado, o temporizador pendente continua e o fluxo para na primeira espera sem evento. Esquema neutro do histórico:

```text
execucao(id_execucao PK, tipo, versao_codigo, estado, entrada, criado_em, fechado_em)
evento(id_execucao, seq, tipo, dados, gravado_em, PRIMARY KEY (id_execucao, seq))
  tipos: INICIADA, ATIVIDADE_AGENDADA, ATIVIDADE_CONCLUIDA, ATIVIDADE_FALHOU,
         TEMPORIZADOR_INICIADO, TEMPORIZADOR_DISPAROU, SINAL_RECEBIDO,
         FILHO_INICIADO, FILHO_CONCLUIDO, CANCELAMENTO_SOLICITADO, CONCLUIDA
```

Laço do motor ao retomar uma execução:

```text
retomar(id_execucao):
    historico = ler eventos ordenados
    cursor = 0
    executar orquestrador(entrada, contexto):
        em cada comando c:
            se cursor < len(historico):
                e = historico[cursor++]
                se e não corresponde a c (tipo ou identificador): erro NAO_DETERMINISMO
                devolver e.resultado (ou bloquear se e é "agendada" sem conclusão)
            senão:
                gravar evento de comando; despachar; bloquear até o evento de conclusão
```

Pontos que o exemplo ilustra: relógio vem do contexto; espera por sinal sempre tem prazo; efeito não idempotente tem chave estável; lembretes são laço limitado pelo prazo; saída final é um estado de negócio (aprovado, reprovado, expirado), não exceção.

Versionamento por marcador, quando surge nova etapa antiga/nova:

```text
se versao_do_marcador("exigir_antifraude") >= 1:    # grava marcador no histórico das novas execuções
    atividade(checar_antifraude, id_proposta)
# execuções antigas não têm o marcador e seguem sem a etapa
# depois que as antigas terminam: remover o condicional e depois o marcador
```

## Referências

**Livros**

- Bernd Ruecker, *Practical Process Automation* (O'Reilly, 2021), capítulos sobre motores de workflow, estado durável, temporizadores e tarefas humanas (não aberto: citado por conhecimento consolidado; capítulo 2, "Workflow Engines and Process Solutions") — embasa: papel do motor em processos de longa duração (estado durável, temporização, tarefas humanas, visibilidade), confirmado também por https://camunda.com/blog/2020/02/the-microservices-workflow-automation-cheat-sheet-the-role-of-the-workflow-engine/
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrão Process Manager — https://www.enterpriseintegrationpatterns.com/patterns/messaging/ProcessManager.html — embasa: problema, solução (hub central com estado e decisão do próximo passo), contraste com Routing Slip e custo (gargalo, sobrecarga).

**Artigos/papers**

- Sebastian Burckhardt et al., *Durable Functions: Semantics for Stateful Serverless* (OOPSLA 2021) — https://www.microsoft.com/en-us/research/publication/durable-functions-semantics-for-stateful-serverless/ — embasa: persistência de progresso por registro e reexecução (record-replay) sem exigir checkpoint do runtime da linguagem; equivalência formal com o modelo sem falhas (apenas o resumo foi lido).

**Blogs**

- Temporal, *Building reliable distributed systems in Node* — https://temporal.io/blog/building-reliable-distributed-systems-in-node — embasa: motivação (estado em vários lugares exige tratar falhas entre passos), o que a execução durável substitui (filas e workers de polling, timers em banco, retentativa manual), retentativa por padrão, erros não retentáveis, esperas sem consumo de recursos, sinais e consultas. Fonte de fornecedor: afirmações de superioridade tratadas como opinião.
- Camunda, *Microservices Workflow Automation: The Role of the Workflow Engine* — https://camunda.com/blog/2020/02/the-microservices-workflow-automation-cheat-sheet-the-role-of-the-workflow-engine/ — embasa: motor como responsável por fluxo, timeouts, retentativa com estado e compensação; custo de ser componente central.

**Sites/guias de referência**

- Documentação do Temporal, Workflows — https://docs.temporal.io/workflows — embasa: definição de histórico de eventos como fonte da verdade, replay, restrições de determinismo, timers, atividades como fronteira do mundo externo.
- Documentação do Temporal, Workflow Definition — https://docs.temporal.io/workflow-definition — embasa: mudanças seguras e inseguras com execuções em andamento, correspondência de atividades por tipo e ID, entrada única com campos opcionais, estratégias de versionamento.
- Documentação do Temporal, Event — https://docs.temporal.io/workflow-execution/event — embasa: limites de histórico (aviso em 10.240 eventos; encerramento acima de 51.200 eventos, 2.000 atualizações ou 10.000 sinais), recomendação de continuação.
- Documentação do Temporal, Continue-As-New — https://docs.temporal.io/workflow-execution/continue-as-new — embasa: reinício com histórico novo, mesmo identificador lógico, estado passado como argumento, uso para evitar código antigo.
- Documentação do Temporal, Retry Policies — https://docs.temporal.io/encyclopedia/retry-policies — embasa: padrões de retentativa (inicial 1 s, fator 2, máximo 100×, tentativas ilimitadas), limite por duração total, erros não retentáveis, idempotência.
- Documentação do Temporal, Activities — https://docs.temporal.io/activity-definition — embasa: timeout, heartbeat, idempotência pela chave do serviço chamado, ID da execução + ID da atividade como chave, dividir atividade grande, evitar retentativa interna.
- Documentação do Temporal, Timers e atrasos — https://docs.temporal.io/workflow-execution/timers-delays — embasa: temporizadores persistidos, milhões de esperas por worker, duração como mínimo.
- Documentação do Temporal, Python: versionamento — https://docs.temporal.io/develop/python/workflows/versioning — embasa: ciclo de marcador (adicionar, depreciar, remover), versionamento de workers, teste de replay.
- Microsoft Learn, restrições do código orquestrador (Durable Functions e Durable Task) — https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-code-constraints — embasa: event sourcing, lista de APIs não determinísticas (tempo, identificadores, aleatório, I/O, variáveis estáticas e de ambiente, bloqueio), padrão de timer durável, materialização de tarefas, versionamento.
- Microsoft Learn, versionamento em Durable Functions — https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-versioning — embasa: tipos de mudança incompatível (assinatura de atividade, lógica do orquestrador), erro de orquestração não determinística, estratégias (versionamento da orquestração, lado a lado, parar tudo).
- Microsoft Learn, orquestrações eternas — https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-eternal-orchestrations — embasa: continuação para evitar histórico ilimitado, resultados incompletos descartados, preservação opcional de eventos pendentes, laço periódico sem sobreposição.
- Microsoft Learn, padrão de interação humana — https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-phone-verification — embasa: espera por evento externo com prazo (fonte aberta; usada para o padrão geral de corrida entre evento e temporizador).
- Documentação do AWS Step Functions, escolha de tipo de workflow — https://docs.aws.amazon.com/step-functions/latest/dg/concepts-standard-vs-express.html — embasa: modo durável (até 1 ano, execução uma vez por estado, histórico auditável) × modo de curta duração (5 min; ao menos uma vez no assíncrono, no máximo uma vez no síncrono; sem estado persistido entre transições), adequação a ações não idempotentes.
- Documentação do AWS Step Functions, padrões de integração — https://docs.aws.amazon.com/step-functions/latest/dg/connect-to-resource.html — embasa: espera por callback com token, aprovação humana, timeout de heartbeat para não esperar indefinidamente.
