---
assunto: mensageria-e-processamento-assincrono
topico: jobs-em-background
resumo: "Execução de trabalho fora do caminho da requisição por trabalhadores: argumentos mínimos, fila no banco × broker, detecção de trabalhador morto, jobs retomáveis, progresso visível, implantação sem quebrar jobs em trânsito e enfileiramento só após o commit."
quando_ler: "ao tirar trabalho do caminho da requisição, ao projetar ou revisar o contrato de um job (argumentos, tempo limite, retomada), ao escolher entre tabela no banco e broker como fila de jobs, ao planejar desligamento e implantação de trabalhadores, ou quando jobs falham por rodar antes do commit ou somem quando um trabalhador morre"
relacionados: [mensageria-e-processamento-assincrono/01-fundamentos-de-comunicacao-assincrona, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/05-publicacao-confiavel-e-durabilidade-de-mensagens, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas, mensageria-e-processamento-assincrono/14-agendamento-de-tarefas, mensageria-e-processamento-assincrono/15-workflows-de-longa-duracao-e-execucao-duravel, mensageria-e-processamento-assincrono/16-operacao-e-dimensionamento-de-sistemas-de-filas, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, apis-e-contratos, entrega-continua, resiliencia-e-tolerancia-a-falhas]
---
# Jobs em background e filas de trabalho

## Conceitos

**Job em background.** Unidade de trabalho que o sistema executa fora do caminho da requisição que a originou, por um processo trabalhador (worker) separado do processo que atende o usuário. O solicitante entrega uma descrição do trabalho e segue adiante; o resultado chega depois, ou nem chega. O critério central para virar job é: a tarefa pode rodar sem o usuário esperar nem interagir. O que exige resposta imediata não é candidato.

**Fila de trabalho (work queue).** Estrutura que guarda jobs pendentes e os entrega a trabalhadores concorrentes. Cada item é independente dos demais e pode ser processado sem interação com eles. Ela serve a três objetivos: tirar latência do caminho do usuário, absorver picos (a fila armazena a demanda e os trabalhadores consomem em ritmo controlado) e permitir escalar trabalhadores separadamente do restante do sistema. Esta é a forma mais simples de processamento em lote: a lógica de enfileirar, entregar, confirmar e recuperar é genérica; só o corpo do trabalho é específico.

**Job × mensagem.** Uma mensagem comunica um fato ou pedido entre componentes que podem não se conhecer. Um job é um comando endereçado a um trabalhador conhecido, do mesmo sistema, normalmente da mesma base de código. Isso traz uma consequência: o job pode referenciar dados do próprio sistema por identificador e ser implantado junto com o código que o executa. Também traz um risco: o emissor e o executor evoluem em momentos diferentes (ver compatibilidade de jobs em trânsito).

**Anatomia mínima de um job.** Identificador único, tipo (nome do manipulador), argumentos pequenos e serializáveis, estado (pendente, em execução, concluído, falho, cancelado), contagem de tentativas, instante de disponibilidade, e, quando houver sinal de vida, dono atual e instante do último sinal.

**Argumentos × dados.** Os argumentos dizem *qual* trabalho fazer e *sobre qual* entidade. Os dados da entidade são lidos na hora da execução. O job fica na fila segundos ou dias; o que foi copiado para os argumentos envelhece, e o que é buscado na execução reflete o estado atual.

**Sinal de vida (heartbeat) e arrendamento (lease).** Um trabalhador que pega um job o reivindica por um prazo. Se o trabalhador morre, o sistema só descobre pela expiração desse prazo. O sinal de vida estende o prazo enquanto o trabalho progride; sem ele, o prazo precisa cobrir o pior caso e a recuperação fica lenta, ou é curto demais e gera execução duplicada.

**Tempo limite (timeout).** Teto de duração de uma execução. Há dois níveis: um limite brando, que avisa o job para encerrar com limpeza, e um limite duro, que mata a execução à força. O limite é rede de proteção; o mecanismo principal são os tempos limite explícitos nas chamadas de E/S dentro do job.

**Job retomável.** Job longo dividido em unidades pequenas com ponto de progresso (cursor) persistido. Ao ser interrompido, volta à fila e continua do último ponto salvo, não do início.

**Desligamento gracioso e drenagem.** Ao receber o sinal de término, o trabalhador para de aceitar jobs novos, conclui ou checkpointa o job corrente dentro de um prazo e devolve à fila o que não terminou. Drenar é esperar os trabalhadores antigos esvaziarem durante uma implantação.

**Compatibilidade de job em trânsito.** Um job enfileirado pela versão N pode ser executado pela versão N+1 (ou pela N, se houver reversão). O formato dos argumentos e o nome do manipulador são um contrato entre versões.

**Enfileirar após o commit.** Se o job é enfileirado dentro de uma transação aberta e o trabalhador é mais rápido que o commit, o job roda sem enxergar os dados. Se a transação é revertida, o job é órfão. Se o enfileiramento acontece depois do commit e o processo cai entre os dois, o trabalho se perde sem alarme. Os três modos de falha só se fecham com um mecanismo transacional (ver Decisões).

**Fora de escopo, com ponteiros.** A publicação transacional geral de mensagens (outbox) está em [05 Publicação confiável](./05-publicacao-confiavel-e-durabilidade-de-mensagens.md). O contrato HTTP de operações assíncronas (202, recurso de status, polling) está em [apis-e-contratos](../apis-e-contratos/). Importação e exportação iniciadas pelo usuário estão em [componentes-comuns-de-produto](../componentes-comuns-de-produto/). Pipelines de dados em lote estão em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/). Workflows duráveis de várias etapas com compensação estão em [15 Workflows de longa duração](./15-workflows-de-longa-duracao-e-execucao-duravel.md). Este tópico cobre o job individual, a fila que o entrega e o ciclo de vida do trabalhador.

## Regras

### Contrato do job

1. **DEVE** passar nos argumentos apenas identificadores e parâmetros pequenos de tipos simples (texto, inteiro, decimal, booleano, nulo, listas e mapas desses tipos). Porque: o argumento é serializado e desserializado; tipos ricos (datas, objetos, enumerações, chaves simbólicas) mudam na viagem ou quebram entre versões.
2. **DEVE** buscar o estado da entidade na hora da execução, não copiá-lo para os argumentos. Porque: o dado copiado envelhece enquanto o job espera, e a execução passaria a agir sobre um estado que já não existe.
3. **DEVE** tratar a ausência da entidade na execução como resultado esperado e decidir explicitamente (encerrar com sucesso, descartar com registro, ou falhar de forma permanente). Porque: a entidade pode ter sido removida ou alterada entre o enfileiramento e a execução; retentar para sempre algo que não existe só consome capacidade.
4. **DEVE** manter o tamanho dos argumentos sob um limite pequeno e documentado (ordem de poucos quilobytes) e passar referência a um armazenamento quando o dado for grande. Porque: argumentos grandes inflam a fila, o tráfego e o custo de cada tentativa.
5. **DEVE** manter dados sensíveis fora dos argumentos e passar apenas uma referência. Porque: argumentos aparecem em logs, filas mortas, painéis e depuração.
6. **DEVE** tornar cada job idempotente, assumindo execução ao menos uma vez. Porque: reentrega após falha, expiração de arrendamento e reinício de infraestrutura repetem trabalho parcialmente concluído. Detalhes em [06 Consumidores idempotentes](./06-consumidores-idempotentes-e-deduplicacao.md) e [04 Semânticas de entrega](./04-semanticas-de-entrega-e-confirmacao.md).
7. **DEVE** envolver as mudanças do job no banco em transação, ou escrever o código tolerante a falha no meio. Porque: um job que falha na metade deixa estado parcial que a próxima tentativa encontra.
8. **DEVERIA** usar o identificador do job (ou uma chave de negócio) como chave de idempotência em chamadas a sistemas externos. Porque: sem chave, uma retentativa repete o efeito externo (cobrança, envio).
9. **DEVERIA** manter um job pequeno e focado em uma responsabilidade, evitando granularidade tão fina que a sobrecarga de enfileirar supere o trabalho. Porque: jobs pequenos paralelizam e se recuperam barato, mas o custo fixo por job tem de ser menor que o benefício.

### Enfileiramento

10. **DEVE** garantir que o job só se torne visível aos trabalhadores depois que a transação que o originou for confirmada, e que seja descartado se ela for revertida. Porque: executar antes do commit falha por dado invisível; executar após rollback nunca tem sucesso.
11. **DEVE** fechar também a janela entre o commit e o enfileiramento (processo que cai nesse intervalo), ou aceitar e documentar a perda. Porque: enfileirar “depois do commit” em memória perde o job sem sinal observável.
12. **EVITAR** o remédio de deixar o job falhar e retentar até o commit aparecer. Porque: gera ruído de erro e trabalho jogado fora, e não cobre o rollback.
13. **EVITAR** enfileirar jobs a partir de dentro de outros jobs sem limite de profundidade ou de volume. Porque: cascatas de jobs saturam a fila e escondem a origem do problema.

### Fila no banco relacional

14. **DEVE** reivindicar jobs com bloqueio de linha que **pula** linhas já bloqueadas por outros trabalhadores, em vez de bloquear esperando. Porque: sem o salto, trabalhadores concorrentes serializam na mesma linha ou recebem o mesmo job.
15. **DEVE** manter transações curtas no caminho de reivindicar e de concluir; reivindicar marcando estado e dono, e processar fora da transação. Porque: uma transação aberta durante o trabalho segura bloqueio e snapshot por toda a duração do job.
16. **DEVE** monitorar transações longas no mesmo banco da fila e impor tempo limite de instrução e de ociosidade em transação. Porque: uma transação antiga, mesmo de outro componente, impede a limpeza de linhas removidas e degrada a busca de jobs de forma auto-reforçada (ver Antipadrões).
17. **DEVERIA** indexar a fila apenas pelo necessário (estado e instante de disponibilidade) e remover ou arquivar jobs concluídos continuamente. Porque: tabelas de alta rotatividade incham e índices acumulam entradas mortas.
18. **DEVERIA** isolar o banco da fila do banco de uso geral quando o volume ou a contenção crescerem, ou mover para um intermediário dedicado. Porque: o banco compartilhado entre equipes herda as transações longas de todos.

### Detecção e recuperação de trabalhador morto

19. **DEVE** ter um mecanismo que devolva à fila o job de um trabalhador que morreu: expiração de arrendamento, desconexão detectada pelo intermediário, ou varredura de jobs “em execução” sem sinal de vida recente. Porque: sem isso o job fica preso em “em execução” para sempre e ninguém é alertado.
20. **DEVE** confirmar o job (marcar como concluído) somente depois do trabalho terminar, e não ao recebê-lo, quando o job for idempotente. Porque: confirmar antes perde o job se o trabalhador morrer; confirmar depois o repete, o que a regra 6 já tolera.
21. **DEVE** dimensionar o arrendamento pelo tempo esperado de uma unidade de trabalho e estendê-lo por sinal de vida periódico enquanto houver progresso. Porque: um prazo fixo longo atrasa a recuperação; um curto demais reentrega um job que ainda está vivo.
22. **DEVE** impedir que um trabalhador cujo arrendamento expirou grave resultado ou confirme conclusão por cima do novo dono (exigir em toda gravação, inclusive devolução e cancelamento, a ficha recebida na reivindicação, que cresce a cada uma). Porque: dois trabalhadores concluindo o mesmo job produzem efeitos duplicados, e só a identidade do trabalhador não distingue duas reivindicações feitas por ele. Ver [leases e tokens de cerca](../concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md).
23. **DEVERIA** respeitar um teto absoluto de arrendamento do intermediário (quando existir) e dividir o trabalho em etapas, em vez de estendê-lo sem fim. Porque: intermediários impõem limites duros; jobs maiores que o limite precisam ser divididos.
24. **DEVERIA** limitar o número de tentativas e rotear falhas permanentes direto para a fila morta, distinguindo-as das transitórias. Porque: retentar payload malformado só consome tentativas. Ver [08](./08-retentativas-no-consumidor-e-mensagens-venenosas.md) e [09](./09-dead-letter-queue-e-reprocessamento.md).

### Tempo limite e cancelamento

25. **DEVE** definir tempo limite explícito em toda chamada de E/S feita pelo job (rede, banco, armazenamento). Porque: chamadas pendurarem é a causa mais comum de trabalhador travado.
26. **DEVE** impor um limite de duração por job, com sinal brando seguido de limite duro, tratando o encerramento forçado como falha que aciona a retentativa e os ganchos de erro. Porque: sem teto, um job travado ocupa um trabalhador indefinidamente.
27. **DEVE** implementar cancelamento como pedido cooperativo: o solicitante registra a intenção de cancelar, e o job a verifica em pontos seguros entre unidades de trabalho e encerra com limpeza. Porque: matar um job no meio de uma escrita deixa estado inconsistente.
28. **DEVE** definir o estado final de um job cancelado de forma distinta de falha e de sucesso. Porque: o solicitante e o monitoramento precisam diferenciar “não fez porque pedimos” de “quebrou”.
29. **DEVERIA** tratar a efetividade do cancelamento como assíncrona e documentar isso ao solicitante. Porque: o job só observa o pedido ao fim da unidade corrente; trabalho já feito não é desfeito sem compensação (ver [15](./15-workflows-de-longa-duracao-e-execucao-duravel.md)).

### Jobs longos e retomáveis

30. **DEVE** dividir um job longo em unidades pequenas e independentes com cursor persistido (posição, último identificador processado, página), de modo que a interrupção retome do último ponto salvo. Porque: um job de horas que recomeça do zero a cada reinício nunca termina em ambiente com implantações frequentes.
31. **DEVE** garantir que cada unidade termine dentro da janela de desligamento gracioso. Porque: uma unidade mais longa que o prazo de desligamento é morta à força e perde o progresso da unidade.
32. **DEVE** salvar o cursor em intervalos curtos e a cada erro, e tornar o reprocessamento do trecho entre o último salvamento e a queda inofensivo (idempotência por unidade). Porque: uma queda reverte o cursor ao último salvamento e repete itens.
33. **DEVE** serializar o cursor em formato simples e versionável. Porque: o cursor sobrevive a implantações e precisa ser lido pelo código novo.
34. **DEVERIA** preferir fan-out a um job único quando as unidades forem independentes (um job coordenador enfileira jobs por lote). Porque: lotes pequenos paralelizam e falham isoladamente. Cuidado com a regra 13.
35. **EVITAR** que um job espere de forma síncrona o resultado de outro job que ele mesmo enfileirou. Porque: consome um trabalhador esperando e pode travar por esgotamento do conjunto de trabalhadores; use encadeamento ou chamada de retorno.

### Progresso e resultado

36. **DEVE** persistir o estado do job em um local que o solicitante possa consultar (registro de job, ou campo de estado na própria entidade), com identificador devolvido no ato de enfileirar. Porque: sem registro, o usuário não distingue “em andamento”, “falhou” e “nunca começou”.
37. **DEVE** expor estados finitos e documentados (enfileirado, em execução, concluído, falho, cancelado) e, quando houver, o motivo legível da falha, sem vazar detalhes internos. Porque: o cliente precisa decidir entre esperar, retentar manualmente ou desistir.
38. **DEVERIA** publicar progresso apenas se alguém o consome, com granularidade grossa (percentual ou contagem a cada N itens ou a cada intervalo de tempo). Porque: gravar progresso a cada item multiplica as escritas e gera contenção.
39. **DEVERIA** descartar o armazenamento de resultado de jobs cujo resultado ninguém lê, e expirar os que são lidos. Porque: guardar resultados inúteis desperdiça tempo e armazenamento.
40. **DEVERIA** escolher o mecanismo de entrega do resultado pelo solicitante: consulta periódica de um recurso de status, fila de resposta, evento publicado, chamada de retorno a uma URL do solicitante, ou escrita em armazenamento compartilhado. Porque: cada um serve a um perfil de cliente; o contrato HTTP está em [apis-e-contratos](../apis-e-contratos/).

### Lotes e encadeamento

41. **DEVE** tratar um lote como conjunto de jobs com identificador comum e política explícita para falha parcial (continuar, abortar, concluir com ressalvas). Porque: sem política, um lote com 1% de falhas fica indeterminado.
42. **DEVE** definir se o gancho de conclusão do lote dispara quando todos terminaram (com sucesso ou não) ou só quando todos tiveram sucesso. Porque: confundir os dois deixa etapas seguintes rodando sobre dados incompletos.
43. **DEVERIA** encadear a etapa seguinte pelo término da anterior (gancho de sucesso ou job enfileirado ao fim), sem espera ativa, e limitar-se a cadeias curtas. Porque: cadeias longas com compensação são workflows e pedem o tratamento de [15](./15-workflows-de-longa-duracao-e-execucao-duravel.md).

### Desligamento, drenagem e implantação

44. **DEVE** tratar o sinal de término no trabalhador: parar de buscar jobs novos, deixar o job corrente terminar ou checkpointar dentro do prazo, e devolver à fila o que sobrou sem consumir tentativa. Porque: um desligamento abrupto reentrega trabalho e arrisca execução duplicada.
45. **DEVE** configurar o prazo de graça da plataforma maior que o prazo interno de desligamento do trabalhador, e este maior que a unidade de trabalho típica. Porque: se a plataforma matar antes do trabalhador terminar de devolver o job, a recuperação cai para a expiração do arrendamento.
46. **DEVE** projetar para morte súbita, não só para término limpo. Porque: falha de hardware e morte por falta de memória não enviam sinal; o desligamento gracioso é otimização, e a recuperação por arrendamento é a garantia.
47. **DEVE** manter compatível o formato dos argumentos entre a versão que enfileira e a que executa: adicionar campos opcionais com padrão, nunca renomear nem remover campo ou manipulador enquanto houver jobs antigos em trânsito. Porque: jobs enfileirados antes da implantação rodam no código novo, e reversões os fazem rodar no antigo.
48. **DEVE** fazer mudanças incompatíveis em fases (expandir, migrar, contrair): o executor passa a aceitar os dois formatos; depois o emissor passa a produzir o novo; só então o antigo é removido, após drenar a fila. Porque: é a mesma disciplina de evolução de esquema, aplicada ao contrato do job. Ver [entrega-continua](../entrega-continua/).
49. **DEVERIA** versionar o tipo do job ou incluir campo de versão nos argumentos quando a mudança for inevitável. Porque: permite ao executor ramificar por versão.
50. **DEVERIA** na implantação subir os novos trabalhadores antes de encerrar os antigos (substituição gradual) e, quando preciso, pausar a retirada de jobs novos nos antigos e esperar a drenagem. Porque: evita janela sem capacidade e execução simultânea de formatos incompatíveis.

### Operação

51. **DEVE** registrar início, conclusão e falha de cada job, com tipo, identificador de correlação, tentativa e duração, e medir também o tempo de espera na fila. Porque: o impacto de negócio é do enfileirar até concluir; um job que roda em 2 segundos depois de 30 minutos na fila atrasou 30 minutos.
52. **DEVE** alertar sobre profundidade e idade do job mais antigo, jobs presos em execução e crescimento da fila morta. Porque: falhas de background são silenciosas sem alarme ativo. Ver [16](./16-operacao-e-dimensionamento-de-sistemas-de-filas.md).
53. **DEVERIA** escalar trabalhadores pela profundidade da fila e idade do mais antigo, não apenas por CPU, e escalar também o recurso a jusante. Porque: mais trabalhadores não ajudam se o gargalo é o banco ou uma API externa. Ver [10](./10-back-pressure-e-controle-de-fluxo.md).
54. **DEVERIA** rotear jobs longos e curtos para filas e trabalhadores distintos. Porque: um job longo ocupa o trabalhador e atrasa os curtos. Ver [13](./13-prioridade-justica-e-isolamento-de-cargas.md).
55. **DEVERIA** dar aos trabalhadores o menor privilégio necessário, separado da identidade da aplicação voltada ao usuário. Porque: jobs costumam ter acesso mais amplo a dados e, se comprometidos, o dano deve ficar contido.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O trabalho cabe no tempo da requisição e o usuário precisa do resultado agora | Execute de forma síncrona | Enfileire como job |
| O volume é modesto (ordem de dezenas a centenas de jobs por segundo), já existe banco relacional transacional e não há transações longas descontroladas no mesmo banco | Tabela do banco como fila, com reivindicação que pula linhas bloqueadas | Broker dedicado |
| É preciso enfileirar atomicamente com a mudança de dados e o volume é alto | Tabela de jobs “em preparo” no mesmo banco e um enfileirador que move em lote para a fila rápida | Enfileirar direto no broker após o commit, aceitando a janela de perda, ou usar a fila no banco |
| O banco é compartilhado entre equipes ou há consultas analíticas longas na mesma instância | Isolar o banco da fila ou usar broker dedicado | Fila no banco com monitoria e encerramento de transações longas |
| A fila precisa de vazão alta, roteamento, prioridade ou fan-out entre muitos consumidores | Broker dedicado (ver [02](./02-modelos-de-troca-e-roteamento-de-mensagens.md), [03](./03-filas-versus-logs-de-eventos.md)) | Fila no banco |
| Trabalhador morre no meio | Arrendamento com expiração e reentrega, job idempotente | Varredura periódica de “em execução” sem sinal de vida |
| Duração do job é previsível e curta | Arrendamento fixo pouco acima do tempo máximo | Sinal de vida periódico estendendo o arrendamento |
| Duração excede o teto do intermediário ou a janela de implantação | Dividir em unidades retomáveis com cursor | Mover para workflow durável ([15](./15-workflows-de-longa-duracao-e-execucao-duravel.md)) |
| O trabalho tem unidades independentes | Coordenador que enfileira jobs por lote (fan-out) | Um job com cursor processando em sequência |
| O solicitante precisa saber o resultado | Registro de estado consultável, com identificador devolvido | Fire-and-forget, com observabilidade interna |
| O solicitante é um sistema externo | Chamada de retorno (webhook) com assinatura e retentativa | Consulta periódica de recurso de status |
| O formato dos argumentos precisa mudar | Expandir, migrar, contrair, aceitando os dois formatos | Novo tipo de job e drenagem do antigo |
| O erro é esperado e faz parte do domínio (saldo insuficiente, regra de negócio) | Tratar na lógica, com estados do domínio | Reservar retentativa para erros inesperados e transitórios |
| Efeito colateral externo não idempotente | Chave de idempotência do job na chamada externa | Registrar “efeito já aplicado” antes de repetir |

> Nota (posição minoritária): parte das fontes aceita que a confirmação seja feita no início da execução (ao-mais-uma-vez com perda possível) para jobs não idempotentes ou baratos de perder, em troca de nunca executar duas vezes. A posição dominante, adotada aqui, é confirmar no fim e tornar o job idempotente; a confirmação antecipada só é defensável quando perder o job é aceitável e está documentado.

> Nota (posição minoritária): a documentação de um dos produtos de fila no banco recomenda, como remédio para a degradação por transações longas, ajustes na consulta de reivindicação (passar o último identificador visto, aleatorizar) e a monitoria agressiva; outra posição, adotada na decisão acima, é eliminar a causa estrutural separando a fila do banco compartilhado ou usando uma fase de preparo no banco com fila rápida. As duas coexistem: ajuste a consulta como paliativo, isole como solução.

## Checklist

**Ao planejar**

- [ ] O trabalho realmente pode sair do caminho da requisição? O que o usuário vê enquanto o job não termina?
- [ ] Os argumentos contêm só identificadores e parâmetros simples e pequenos? Dados sensíveis ficaram de fora?
- [ ] O job busca o estado atual na execução e trata entidade ausente?
- [ ] O job é idempotente? Qual é a chave de idempotência dos efeitos externos?
- [ ] Como o job é enfileirado em relação à transação: ele só fica visível após o commit e some no rollback? Que janela de perda resta e quem a aceitou?
- [ ] A fila é tabela do banco ou broker? O volume, a contenção e a presença de transações longas sustentam a escolha?
- [ ] Qual é o tempo limite por job, o arrendamento e o sinal de vida? O que acontece quando o trabalhador morre?
- [ ] Jobs longos têm unidade pequena, cursor persistido e retomada? Cada unidade cabe na janela de desligamento?
- [ ] Como o cancelamento é pedido, observado e registrado?
- [ ] Onde o solicitante consulta estado e resultado? Que estados existem?
- [ ] Qual é a política de falha parcial de lotes e de conclusão de cadeias?
- [ ] Qual é o prazo de graça do desligamento e como a drenagem acontece na implantação?
- [ ] Qual é a estratégia de evolução do formato dos argumentos?
- [ ] Quais alertas existem: idade do mais antigo, presos em execução, fila morta?

**Ao revisar**

- [ ] Nenhum job recebe objeto completo, tipo rico ou segredo nos argumentos.
- [ ] Nenhum enfileiramento ocorre dentro de transação aberta sem mecanismo de visibilidade pós-commit.
- [ ] Toda chamada de E/S dentro de job tem tempo limite explícito.
- [ ] A conclusão é confirmada só depois do trabalho e só pelo dono atual.
- [ ] O trabalhador trata o sinal de término e devolve jobs; o prazo da plataforma é maior que o do trabalhador.
- [ ] Mudanças em argumentos ou nomes de manipulador são retrocompatíveis com jobs em trânsito.
- [ ] Falhas permanentes e transitórias são distinguidas; há teto de tentativas e destino para esgotadas.
- [ ] Nenhuma transação do banco da fila permanece aberta durante o processamento.
- [ ] Progresso e resultado só são gravados se consumidos, com granularidade grossa.
- [ ] Métricas incluem tempo de espera na fila, não só duração de execução.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Job falha com “registro não encontrado” logo após ser criado, e passa na retentativa | Tornar o job visível só após o commit (fase de preparo no banco ou gancho pós-commit) |
| Jobs órfãos referenciam entidades que nunca existiram (transação revertida) | Enfileirar atomicamente com a transação ou depois dela, nunca antes |
| Dados faltando sem erro: o commit ocorreu e o processo caiu antes de enfileirar | Fase de preparo no mesmo banco, com enfileirador que reenvia até confirmar |
| Argumentos contêm a entidade serializada inteira; o job processa dado desatualizado | Passar identificador e buscar na execução |
| Job falha após deploy com erro de desserialização ou de argumento desconhecido | Evolução em fases e aceitação dos dois formatos até drenar |
| Jobs “em execução” há horas, sem trabalhador vivo | Arrendamento com expiração, sinal de vida e varredura de presos |
| Job duplicado aplica o efeito duas vezes (cobrança, e-mail) | Idempotência por chave, verificação de dono ao concluir |
| Job de horas recomeça do zero a cada deploy e nunca conclui | Cursor persistido, unidades pequenas e retomada |
| Trabalhadores ociosos esperando outros jobs que eles mesmos enfileiraram | Encadeamento por ganchos ou fan-out sem espera síncrona |
| Fila no banco fica cada vez mais lenta mesmo sem aumento de carga, e o tempo de reivindicação cresce | Transação longa impedindo limpeza: encerrar transações longas, impor tempo limite de ociosidade, isolar o banco da fila ou migrar |
| Tabela de jobs com milhões de linhas concluídas e consultas de reivindicação lentas | Remover ou arquivar concluídos continuamente, indexar só o necessário |
| Trabalhadores morrem na implantação e o job corrente é perdido ou duplicado | Tratar o sinal de término, devolver o job, prazo de graça coerente |
| Retentativa infinita sobre erro de domínio esperado | Estado de domínio para o erro esperado, limite de tentativas, fila morta |
| Todos os jobs na mesma fila; um tipo lento atrasa os demais | Filas e trabalhadores por classe de carga |
| Escrita de progresso a cada item gera contenção no banco | Progresso por intervalo de tempo ou contagem em bloco |
| Job de grande carga que o chamador espera por polling sem nunca ver estado | Registro de estado com identificador devolvido no ato |

## Exemplo agnóstico

Esquema neutro e fluxo de um job com visibilidade pós-commit, arrendamento, cursor e cancelamento. Pseudocódigo, sem produto.

```text
-- Tabela de jobs (fila no banco; serve também de registro de estado)
jobs(
  id            identificador único,
  tipo          texto,
  argumentos    documento pequeno {versao, entidade_id, parametros simples},
  estado        enum(pendente, em_execucao, concluido, falho, cancelado),
  disponivel_em instante,            -- agendamento e backoff
  tentativas    inteiro,
  dono          texto nulo,          -- trabalhador atual, só para diagnóstico
  ficha         inteiro padrão 0,    -- cresce a cada reivindicação, nunca volta; prova a posse
  arrendado_ate instante nulo,       -- sinal de vida estende este campo
  cursor        documento nulo,      -- progresso retomável
  cancelar      booleano,            -- pedido cooperativo
  resultado     documento nulo,
  criado_em     instante
)
índice(estado, disponivel_em)

-- 1. Solicitante: gravar o job na MESMA transação da mudança de dados
iniciar_transacao
  salvar(pedido)
  inserir jobs(tipo="gerar_comprovante", argumentos={versao:1, pedido_id}, estado=pendente)
confirmar_transacao
-- invisível aos trabalhadores até o commit; desaparece no rollback.
devolver job.id ao cliente

-- 2. Trabalhador: reivindicar (transação curta)
iniciar_transacao
  j = selecionar 1 de jobs
        onde estado=pendente e disponivel_em <= agora
        ordenar por disponivel_em
        bloqueando a linha e PULANDO linhas já bloqueadas
  se j existe:
    atualizar j: estado=em_execucao, dono=eu, ficha+=1, arrendado_ate=agora+60s, tentativas+=1
confirmar_transacao
POSSE = (id=j.id E estado=em_execucao E ficha=j.ficha)   -- ficha já incrementada; condição de toda gravação abaixo

-- 3. Trabalhador: executar FORA da transação
laço sobre unidades a partir de j.cursor:
  se sinal_de_término:
      atualizar jobs onde POSSE: cursor=atual, estado=pendente, dono=nulo, disponivel_em=agora,
                                 tentativas-=1          -- interrupção não é falha do job
      parar
  se j.cancelar relido:
      atualizar jobs onde POSSE: cursor=atual, estado=cancelado
      parar
  processar_unidade()                      -- idempotente por (job, unidade); E/S com tempo limite;
                                           -- dura bem menos que o arrendamento
  a cada 5s ou N unidades:
      atualizar jobs onde POSSE: cursor=atual, arrendado_ate=agora+60s
      se 0 linhas afetadas: abortar sem gravar resultado   -- perdi a posse
atualizar jobs onde POSSE: estado=concluido, resultado=...

-- 4. Recuperador (periódico): a morte do trabalhador conta tentativa
para jobs onde estado=em_execucao e arrendado_ate < agora:     -- condição repetida na própria atualização
   se tentativas < TETO: estado=pendente, dono=nulo, disponivel_em=agora+backoff(tentativas)
   senão, na mesma transação: estado=falho e inserir na fila morta

-- 5. Falha tratada pelo executor (sempre onde POSSE)
se erro permanente (argumento inválido, entidade inexistente de forma definitiva):
    estado=falho, motivo registrado   -- sem retentar
se erro transitório:
    se tentativas < TETO: cursor=atual, estado=pendente, dono=nulo,
                          disponivel_em=agora+backoff_com_jitter(tentativas)
    senão, na mesma transação: estado=falho e inserir na fila morta

-- 6. Compatibilidade na implantação
executor aceita argumentos.versao em {1,2}
fase 1: implantar executor que lê v1 e v2
fase 2: implantar emissor que escreve v2
fase 3: esperar a fila drenar os v1; remover o código de v1
```

## Referências

**Livros**

- Brendan Burns, *Designing Distributed Systems* (O'Reilly, 2018), cap. 10 "Work Queue Systems" (edição gratuita distribuída pela Microsoft) — https://azure.microsoft.com/mediahandler/files/resourcefiles/designing-distributed-systems/Designing_Distributed_Systems.pdf — embasa: independência dos itens, separação entre lógica genérica da fila e corpo do trabalho, rastreio de itens processados e pendentes pelo gerenciador, execução até o sucesso mesmo com falha de máquina.
- Michael T. Nygard, *Release It!* (Pragmatic Bookshelf), capítulos sobre padrões de estabilidade (tempos limite, disjuntor, antepara, "Steady State") (não aberto: citado por conhecimento consolidado) — embasa: tempo limite em toda chamada de E/S, isolamento de cargas e limpeza de estado crescente; as regras 25 e 26 estão confirmadas também pelo guia de tarefas e pelo guia de reliability da Azure listados abaixo.

**Artigos/papers**

- *(nenhum artigo acadêmico foi aberto; os tipos exigidos foram cobertos por livro, blog e sites)*

**Blogs**

- Brandur Leach, "Transactionally Staged Job Drains in Postgres" — https://brandur.org/job-drain — embasa: três modos de falha de enfileirar antes ou depois do commit, fase de preparo no mesmo banco, enfileirador em lote, entrega ao-menos-uma-vez.
- Brandur Leach, "Postgres Job Queues & Failure By MVCC" — https://brandur.org/postgres-queues — embasa: degradação auto-reforçada de fila no banco por transações longas, monitoria e encerramento de transações antigas, consulta de reivindicação mais específica, migração para fila rápida com fase de preparo, isolamento de bancos.
- Crunchy Data, "Message Queuing using Native PostgreSQL" — https://www.crunchydata.com/blog/message-queuing-using-native-postgresql — embasa: reivindicação com bloqueio que pula linhas, transação ligada à duração do trabalho, inchaço de tabela de alta rotatividade.

**Sites/guias de referência**

- Documentação do PostgreSQL, SELECT, cláusula de bloqueio (`FOR UPDATE SKIP LOCKED`) — https://www.postgresql.org/docs/current/sql-select.html — embasa: o salto de linhas bloqueadas serve a tabelas semelhantes a filas, e dá visão inconsistente, inadequada para uso geral.
- Wiki do Sidekiq, "Best Practices" — https://github.com/sidekiq/sidekiq/wiki/Best-Practices — embasa: argumentos pequenos e de tipos simples, identificadores no lugar de objetos, idempotência com execução ao-menos-uma-vez, transações.
- Wiki do Sidekiq, "Error Handling" — https://github.com/sidekiq/sidekiq/wiki/Error-Handling — embasa: retentativa com backoff e jitter, conjunto de jobs mortos, erros esperados tratados na lógica de domínio, perda de jobs em execução quando o processo morre.
- Wiki do Sidekiq, "Iteration" — https://github.com/sidekiq/sidekiq/wiki/Iteration — embasa: jobs interrompíveis e retomáveis com cursor persistido, verificação de interrupção a cada iteração, cancelamento assíncrono, janela de desligamento, repetição de itens após queda.
- Documentação do Celery, "Tasks" — https://docs.celeryq.dev/en/stable/userguide/tasks.html — embasa: confirmação tardia para jobs idempotentes, limites brando e duro de tempo, tempo limite em E/S, IDs em vez de objetos, não esperar subtarefas de forma síncrona, não enfileirar dentro de transação aberta.
- The Twelve-Factor App, "IX. Disposability" — https://12factor.net/disposability — embasa: desligamento gracioso devolvendo o job à fila, robustez contra morte súbita, jobs reentrantes e idempotentes.
- Azure Architecture Center, "Best practices for background jobs" — https://learn.microsoft.com/en-us/azure/architecture/best-practices/background-jobs — embasa: critério para virar job, opções de retorno de resultado, idempotência, checkpoint, desligamento gracioso, falhas permanentes × transitórias, tempo de espera na fila, escala por profundidade da fila.
- Amazon SQS Developer Guide, "Visibility timeout" — https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html — embasa: arrendamento por prazo de visibilidade, extensão periódica como sinal de vida, teto absoluto, reentrega após falha e possibilidade de duplicata.
