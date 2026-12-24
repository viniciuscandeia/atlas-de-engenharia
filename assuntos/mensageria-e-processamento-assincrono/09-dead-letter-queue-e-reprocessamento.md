---
assunto: mensageria-e-processamento-assincrono
topico: dead-letter-queue-e-reprocessamento
resumo: "Canal de mensagens não processáveis ou não entregáveis: critérios de entrada, metadados, dono, triagem, reinjeção segura, ordem, duplicidade e descarte consciente."
quando_ler: "ao definir o que acontece com uma mensagem depois que as tentativas acabaram, ao criar ou revisar uma fila morta, ao projetar reinjeção em massa, ou quando uma fila morta começa a crescer sem dono"
relacionados: [mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/05-publicacao-confiavel-e-durabilidade-de-mensagens, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/12-jobs-em-background, mensageria-e-processamento-assincrono/16-operacao-e-dimensionamento-de-sistemas-de-filas, observabilidade-e-operacao, sistemas-distribuidos-e-consistencia]
---
# Dead letter queue e reprocessamento

## Conceitos

**Fila morta (dead letter queue, DLQ; também canal de mensagens mortas).** Destino secundário para onde uma mensagem é movida quando o sistema decide que não pode ou não deve continuar tentando entregá-la ou processá-la. Ela não resolve o defeito: apenas tira a mensagem do caminho principal, preserva o conteúdo e cria um ponto de inspeção. A mensagem deixa de bloquear o tráfego saudável e deixa de ser perdida em silêncio.

**Dois canais com donos de decisão diferentes** (distinção do catálogo clássico de padrões de integração):

- *Canal de mensagens mortas*: quem move é a **infraestrutura de mensageria**, porque não conseguiu entregar (destino inexistente ou desativado, expiração, cabeçalho inválido, limite de entregas esgotado).
- *Canal de mensagens inválidas*: quem move é o **consumidor**, porque a mensagem foi entregue mas o conteúdo ou os cabeçalhos obrigatórios não fazem sentido (payload malformado, versão desconhecida, falha de autenticação da mensagem).

Na prática muitos produtos oferecem só uma fila morta e os dois casos caem nela. O modelo mental permanece útil: o motivo de entrada é parte do dado, e a ação corretiva depende dele.

**Motivos de entrada (taxonomia mínima).**

| Motivo | Origem | Natureza | Reinjetável após correção? |
|---|---|---|---|
| Tentativas esgotadas | infraestrutura ou consumidor | falha persistente no processamento | sim, depois de corrigir a causa |
| Rejeição explícita (não processável) | consumidor | conteúdo inválido, regra de negócio violada | só se a mensagem for corrigida ou a regra mudar |
| Expiração (TTL vencido) | infraestrutura | mensagem velha demais para ter valor | quase nunca; avaliar se o fato ainda importa |
| Destino inexistente ou desativado | infraestrutura | defeito de configuração ou roteamento | sim, depois de restaurar o destino |
| Limite de tamanho ou de fila excedido | infraestrutura | capacidade | depende; tratar a capacidade primeiro |
| Violação de contrato (esquema, sessão, chave de partição ausente) | infraestrutura ou consumidor | defeito do produtor | só com correção do produtor ou transformação |
| Saltos de encaminhamento excedidos (ciclo) | infraestrutura | defeito de topologia | não reinjetar antes de eliminar o ciclo |

**Fila morta é ponto de dívida operacional.** Mensagem na fila morta é trabalho que o negócio acredita feito (pedido, pagamento, notificação) e não foi. Sem dono, sem alerta e sem processo, a fila morta vira um cemitério que só é descoberto quando um cliente reclama ou quando a retenção apaga as evidências.

**Reinjeção (redrive).** Ato de devolver mensagens da fila morta a um destino de processamento (a fila de origem, uma fila de retentativa ou um destino dedicado). É uma operação de produção com risco próprio: reordena, duplica, pode reproduzir o mesmo defeito e pode sobrecarregar um consumidor que acabou de se recuperar.

**O que este tópico não cobre.** A estratégia de retentativa que antecede a fila morta (quantidade, espaçamento, distinção transitório × permanente, mensagem venenosa) está em [08 - Retentativas no consumidor e mensagens venenosas](./08-retentativas-no-consumidor-e-mensagens-venenosas.md). Alertas, runbooks e gestão de incidentes em geral estão em [observabilidade e operação](../observabilidade-e-operacao/). Reconciliação entre serviços, para descobrir efeitos que a fila morta não revelou, está em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/).

## Regras

### Entrada na fila morta

1. **DEVE** habilitar fila morta em toda fila ou assinatura que carregue trabalho de negócio. Porque: sem ela, a alternativa à fila morta é reentrega infinita (bloqueio e custo) ou descarte silencioso (perda).
2. **DEVE** definir os critérios de entrada explicitamente por fila: limite de entregas, TTL e rejeição explícita pelo consumidor. Porque: o padrão do produto raramente coincide com a tolerância do negócio.
3. **DEVE** enviar à fila morta imediatamente (sem esgotar tentativas) a mensagem que falha por motivo determinístico: payload malformado, versão não suportada, regra de negócio violada. Porque: repetir uma falha determinística só atrasa o diagnóstico e consome capacidade. A decisão transitório × permanente está em [08](./08-retentativas-no-consumidor-e-mensagens-venenosas.md).
4. **DEVE** fixar o limite de entregas alto o bastante para absorver falhas transitórias e instabilidade de rede, e baixo o bastante para a mensagem defeituosa não ocupar o consumidor por horas. Porque: limite 1 envia à fila morta qualquer solavanco; limite enorme equivale a bloqueio.
5. **DEVE** garantir que a mensagem é gravada com sucesso na fila morta **antes** de ser removida da fila de origem (movimentação com confirmação). Porque: movimentação sem confirmação perde a mensagem quando o destino está indisponível, e é a perda mais silenciosa que existe.
6. **DEVE** tratar como erro de configuração (e alertar na implantação) uma fila morta que não existe ou não aceita aquela origem. Porque: alguns sistemas descartam silenciosamente quando o destino inexiste.
7. **EVITAR** enviar à fila morta falhas causadas por dependência indisponível (banco fora do ar, serviço a jusante em queda). Porque: toda a fila inunda a fila morta e a reinjeção em massa vira um incidente à parte; prefira pausar o consumo ou aplicar controle de fluxo ([10](./10-back-pressure-e-controle-de-fluxo.md)) e disjuntor.
8. **EVITAR** usar a fila morta como mecanismo de espera ou de agendamento (ciclo de expiração para reentrada). Porque: confunde sinal de erro com fluxo normal, esconde problemas reais e cria ciclos; use mecanismo nativo de atraso ([14](./14-agendamento-de-tarefas.md)).

### Metadados e conteúdo

9. **DEVE** preservar o corpo e os cabeçalhos **originais** da mensagem, sem alteração, na entrada da fila morta. Porque: a reinjeção só é fiel se o que volta é o que chegou; transformações do consumidor falho contaminam o diagnóstico.
10. **DEVE** gravar, junto com a mensagem, no mínimo: motivo categorizado (código estável, não texto livre), descrição ou tipo da exceção, contagem de tentativas, instante da primeira falha e da última, identificador do consumidor e da versão do código que falhou, fila ou assinatura de origem, destino pretendido (roteamento original), identificador de correlação e de rastreamento, identificador único da mensagem e instante original de publicação. Porque: sem isso não se agrupa, não se prioriza, não se decide reinjetar nem se diagnostica sem reproduzir.
11. **DEVE** distinguir o primeiro motivo de morte do último quando a mensagem passa por mais de uma fila morta ou por reinjeções sucessivas, e manter um contador de reinjeções. Porque: a mensagem que volta e morre de novo precisa ser reconhecível como reincidente.
12. **DEVERIA** limitar o tamanho do diagnóstico gravado (tipo da falha e resumo, não pilha completa em todas as mensagens) e enviar o detalhe para o sistema de logs, referenciado pelo identificador de correlação. Porque: metadados grandes estouram o limite de tamanho da mensagem e fazem a mensagem ser rejeitada justamente quando morre.
13. **DEVE** tratar a fila morta como armazenamento de dados com a mesma classificação de sensibilidade da fila de origem (acesso, criptografia, mascaramento em ferramentas de inspeção). Porque: a fila morta concentra payloads de falhas e costuma ter controles mais frouxos que a fila principal.
14. **EVITAR** gravar segredos ou dados pessoais no texto do diagnóstico. Porque: o diagnóstico circula por ferramentas de inspeção e relatórios com audiência mais ampla que a do payload.

### Topologia e retenção

15. **DEVERIA** usar **uma fila morta por fila de origem** (ou por consumidor lógico) em fluxos de negócio. Porque: preserva o contexto, permite política, alerta, dono e reinjeção por fluxo, e a reinjeção volta a um destino óbvio.
16. **PODE** usar fila morta **compartilhada** apenas quando muitas filas pequenas pertencem ao mesmo dono e o motivo/origem acompanham cada mensagem. Porque: reduz o número de artefatos, mas mistura donos e volumes e dificulta alertas e reinjeção seletiva.
17. **DEVE** definir retenção da fila morta **maior** que a retenção da fila de origem, e verificar se o produto conta o tempo desde a publicação original ou desde a entrada na fila morta. Porque: quando o relógio é o da publicação original, uma mensagem que passou dias na origem pode ser apagada da fila morta quase imediatamente.
18. **DEVE** exportar mensagens relevantes (ou ao menos seus metadados e identificadores) para armazenamento durável antes de a retenção vencer, quando perder a mensagem tiver custo de negócio. Porque: a retenção apaga a evidência na hora errada, tipicamente no fim de semana.
19. **DEVE** garantir que a fila morta não exige a si mesma um destino de morte (sem fila morta da fila morta) e que expiração não se aplica de forma surpreendente a ela. Porque: o ciclo de mortes é infinito ou apaga evidências sem decisão humana.

### Dono, triagem e processo

20. **DEVE** atribuir um **dono nomeado** (equipe, não pessoa) a cada fila morta, registrado onde a equipe de plantão o encontra. Porque: fila morta sem dono é o modo de falha mais comum.
21. **DEVE** alertar por **presença e por crescimento**, não só por volume absoluto: qualquer mensagem nova em fila de negócio crítico, taxa de entrada, idade da mensagem mais antiga. Porque: o volume normal de uma fila morta é zero ou quase zero; a idade da mais antiga mede o abandono. Detalhes de alerta e runbook ficam em [observabilidade e operação](../observabilidade-e-operacao/).
22. **DEVE** definir um **acordo de tratamento** por fila morta: prazo máximo de triagem, quem decide reinjetar ou descartar, e quem aprova ações em massa. Porque: sem prazo a triagem é eternamente adiada.
23. **DEVE** fazer **triagem por agrupamento** (por código de motivo, tipo de erro, origem, versão do produtor, janela de tempo) antes de agir mensagem a mensagem. Porque: uma causa comum costuma explicar centenas de mensagens; corrigir uma vez e reinjetar em lote é o caminho eficiente.
24. **DEVE** classificar cada grupo em uma de quatro saídas: corrigir o consumidor e reinjetar; corrigir o dado e reinjetar; compensar por outro caminho e descartar; descartar com registro. Porque: força uma decisão explícita em vez de acúmulo.
25. **DEVERIA** tratar toda mensagem que entra na fila morta como **sintoma a ser investigado**, com item de trabalho rastreável quando a causa for um defeito. Porque: a fila morta documenta defeitos que ninguém reportou.
26. **DEVE** ter um limite de capacidade e de idade da fila morta que, ao ser ultrapassado, escala para o dono da prioridade da equipe. Porque: o crescimento contínuo é dívida operacional que se transforma em incidente.

### Reinjeção

27. **DEVE** corrigir a causa **antes** de reinjetar e comprovar a correção com a própria mensagem (reprocessar uma amostra pequena e observar). Porque: reinjetar sem corrigir apenas devolve as mensagens à fila morta, com tentativas e custo desperdiçados e a contagem de reinjeções inflada.
28. **DEVE** reinjetar com **taxa controlada e crescente** (rampa), observando a fila de destino e as dependências a jusante, com capacidade de **pausar e cancelar** a reinjeção. Porque: a reinjeção em massa pode derrubar o consumidor recém-corrigido ou a dependência que causou a falha original.
29. **DEVE** exigir que o consumidor de destino seja **idempotente** ([06](./06-consumidores-idempotentes-e-deduplicacao.md)) antes de reinjetar qualquer coisa. Porque: a mensagem pode ter sido parcialmente processada antes de morrer, ou ter chegado por outro caminho, e a reinjeção cria duplicidade por construção.
30. **DEVE** preservar o **identificador original da mensagem** (e a chave de deduplicação do consumidor) ao reinjetar, mesmo que o transporte atribua novo identificador e novo instante de enfileiramento. Porque: a deduplicação do consumidor depende da identidade lógica da mensagem, não do identificador de transporte.
31. **DEVE** avaliar a **validade temporal** de cada mensagem antes de reinjetar (lance expirado, notificação de um evento antigo, comando que dependia de estado que mudou). Porque: processar fato velho como se fosse atual pode causar dano pior que a perda.
32. **DEVERIA** reinjetar para uma **fila de reprocessamento dedicada** (ou para a fila de origem com marca de reinjeção), com contador de reinjeções e limite. Porque: separa tráfego novo do reinjetado, permite priorização e impede o ciclo infinito.
33. **DEVERIA** permitir **reinjeção seletiva** (por filtro de motivo, intervalo, chave) e **transformação** controlada (corrigir campo, atualizar versão do esquema) com registro de quem alterou o quê. Porque: muitas mensagens só voltam a ser processáveis depois de corrigidas; edição manual sem trilha destrói a auditoria.
34. **EVITAR** reinjeção com ferramenta que não filtra nem modifica quando a correção exige alterar a mensagem. Porque: movimentar tudo para a origem reproduz a falha; planeje o caminho de correção antes do incidente.
35. **DEVE** registrar cada operação de reinjeção e descarte (quem, quando, quantas, por quê, resultado). Porque: é a trilha de auditoria da operação mais perigosa do canal.
36. **DEVE** remover a mensagem da fila morta apenas **depois** que o destino confirmou a recepção da reinjeção. Porque: remoção antes da confirmação perde a mensagem se a reinjeção falhar a meio.

### Ordem

37. **DEVE** decidir, por fluxo, entre **ordem estrita** e **entrega sem ordem** antes de adotar fila morta; em fluxo que exige ordem, a fila morta quebra a ordem por definição. Porque: enquanto a mensagem N está fora, a N+1 pode ser processada, e a reinjeção posterior de N viola a sequência.
38. **DEVE**, em fluxo ordenado por chave, escolher uma entre estas políticas: (a) **bloquear a chave** (ou a partição) até a mensagem ser resolvida, aceitando o atraso; (b) enviar à fila morta e **reter** as mensagens seguintes da mesma chave em uma área de espera; (c) tornar o consumidor tolerante a ordem, por tratamento comutativo ou por versão com descarte da mais antiga; o descarte só é válido quando cada mensagem traz o estado completo da entidade ou é integralmente superada pelas seguintes. Porque: sem escolha, o sistema escolhe sozinho e silenciosamente a pior (processar fora de ordem).
39. **DEVE** conferir, na reinjeção, o **estado atual** da entidade afetada antes de reaplicar (número de versão, carimbo de tempo de negócio). Mensagem de estado completo já superada é ignorada e contada; evento incremental cuja vez passou **NÃO DEVE** ser ignorado: ressincronize a entidade a partir da origem. Porque: reaplicar um evento velho sobre estado novo corrompe o estado, e descartar um incremento perde o efeito em silêncio.
40. **EVITAR** reinjetar por uma fila compartilhada com tráfego novo quando a ordem importa. Porque: a reinjeção se intercala com mensagens novas e destrói o que restava da sequência. O particionamento e a ordem estão em [07](./07-particionamento-ordem-e-grupos-de-consumidores.md).

### Descarte

41. **DEVE** descartar **conscientemente**, com decisão registrada, nunca por expiração automática desacompanhada. Porque: descarte por retenção é perda sem decisão.
42. **DEVE** descartar quando: a mensagem expirou semanticamente; o efeito já foi obtido por outro caminho (compensação, reprocessamento por reconciliação); é duplicata de outra já processada; o produtor era defeituoso e a mensagem não tem valor; ou o custo de reprocessar supera o valor do fato. Porque: reinjetar o que não deve ser processado é risco sem retorno.
43. **DEVE** descartar mensagens de teste, de carga ou de ambiente errado sem reinjetar. Porque: são ruído que impede enxergar a fila morta real.
44. **DEVERIA** registrar em local durável o resumo do que foi descartado (identificadores, motivo, decisor, data) quando houver exigência de auditoria. Porque: a fila morta é a evidência; descartá-la sem resumo apaga a história.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A falha é determinística (conteúdo inválido, versão desconhecida) | Rejeição explícita para a fila morta no primeiro encontro, com motivo categorizado | Retentativa limitada com espaçamento, depois fila morta (ver [08](./08-retentativas-no-consumidor-e-mensagens-venenosas.md)) |
| A falha é uma dependência fora do ar | Pausar o consumo ou abrir disjuntor; mensagens permanecem na fila | Se for falha só dessa mensagem, tratá-la como permanente |
| Fluxo de negócio com dono único por fila | Uma fila morta por fila de origem | Fila morta compartilhada só com metadados de origem e dono comum |
| Fluxo exige ordem por chave | Bloquear a chave ou reter as seguintes; reinjetar na posição lógica | Se a ordem não importa, fila morta comum e consumidor tolerante a ordem |
| Fluxo exige ordem estrita global | Evitar fila morta automática; parar o consumo e intervir manualmente | Considerar um modelo que tolere reordenação |
| O consumidor de destino não é idempotente | Não reinjetar; primeiro tornar idempotente ([06](./06-consumidores-idempotentes-e-deduplicacao.md)) | Reinjetar com taxa controlada |
| Muitas mensagens da mesma causa | Corrigir uma vez, testar amostra, reinjetar em lote com rampa | Tratar uma a uma só quando poucas e heterogêneas |
| A mensagem precisa de correção para ser processável | Ferramenta de reinjeção com edição auditada ou transformador dedicado | Reinjetar sem alteração |
| A mensagem expirou semanticamente | Descartar com registro ou compensar por outro caminho | Reinjetar com checagem de estado atual |
| Efeito possivelmente já aplicado parcialmente | Reconciliar o estado primeiro (ver [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/)) e só então decidir | Reinjetar com idempotência garantida |
| Fila morta cresce acima do limite | Escalar ao dono e acionar o processo de incidente | Triagem na cadência normal |
| Mensagem volta a morrer após reinjeção | Mover para quarentena com contador; investigar causa distinta | Corrigir e reinjetar de novo |

> Nota (posição minoritária): em fluxos onde a ordem é crítica, alguns autores e produtos desaconselham usar fila morta e preferem parar a partição e intervir (o consumidor trava até a mensagem ser resolvida). A posição dominante em guias de produto é a mesma advertência: não usar fila morta em fila FIFO se a ordem exata não pode ser quebrada. Adote a recomendação de projetar a política de ordem explicitamente (regra 38), porque travar a partição é correto para poucos fluxos e pode parar o sistema em outros.

> Nota (posição minoritária): uma corrente prefere substituir a fila morta como acúmulo passivo por uma **escada de filas de retentativa** com atrasos crescentes e só então a fila morta final (retentativa em estágios por contagem), em vez de limite único de entregas. A escada desbloqueia o fluxo e dá observabilidade por estágio, ao custo de mais filas para operar e de reordenação garantida entre estágios. A decisão de retentativa fica em [08](./08-retentativas-no-consumidor-e-mensagens-venenosas.md); este tópico assume que a mensagem chegou à fila morta final.

## Checklist

**Ao planejar**

- [ ] Cada fila de negócio tem fila morta, com dono nomeado e local de registro do dono.
- [ ] Critérios de entrada definidos: limite de entregas, TTL, rejeição explícita; motivos categorizados com códigos estáveis.
- [ ] Decisão por fluxo sobre ordem (bloquear chave, reter seguintes, tolerar) documentada.
- [ ] Metadados obrigatórios definidos (motivo, tentativas, tempos, origem, consumidor/versão, correlação, identificador original).
- [ ] Retenção da fila morta maior que a da origem, com a regra do relógio do produto conhecida.
- [ ] Consumidor de destino idempotente antes de qualquer reinjeção.
- [ ] Processo de triagem com prazo, limites de capacidade e idade, e responsável pela aprovação de ações em massa.
- [ ] Ferramenta de reinjeção com taxa controlada, pausa/cancelamento, filtro, edição auditada e registro.
- [ ] Política de descarte e critério de validade temporal por tipo de mensagem.
- [ ] Controles de acesso e sensibilidade da fila morta iguais aos da origem.

**Ao revisar**

- [ ] Existe alerta para qualquer mensagem nova e para idade da mais antiga, com destinatário.
- [ ] A movimentação para a fila morta é confirmada antes da remoção da origem.
- [ ] O corpo e os cabeçalhos originais são preservados sem alteração.
- [ ] Reinjeção preserva o identificador lógico e incrementa contador de reinjeções com limite.
- [ ] Nenhuma fila morta sem dono, sem alerta ou com crescimento contínuo sem item de trabalho.
- [ ] Nenhum descarte por expiração automática sem decisão registrada.
- [ ] Falhas de dependência a jusante não alimentam a fila morta em massa.
- [ ] Mensagens reinjetadas em fluxo ordenado verificam o estado atual da entidade.
- [ ] Operações de reinjeção e descarte têm trilha de auditoria.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fila morta com milhares de mensagens com meses de idade e ninguém sabe a causa | Atribuir dono, triar por agrupamento, descartar com registro o que perdeu valor e abrir itens de defeito |
| Fila morta criada "por precaução" sem alerta | Alerta de presença e de idade; dono nomeado; processo de triagem |
| Limite de entregas igual a 1 ou a 100 sem análise | Calibrar pela distribuição real de falhas transitórias e pelo custo de bloqueio |
| Todo erro vai à fila morta, inclusive indisponibilidade de dependência | Distinguir falha transitória de permanente; pausar consumo ou disjuntor para dependência fora |
| Consumidor reescreve o corpo ao falhar e a fila morta guarda a versão modificada | Gravar o original e o diagnóstico separadamente |
| Motivo apenas como texto livre de exceção | Código de motivo estável mais descrição |
| Reinjeção em massa sem taxa e sem pausa derruba o consumidor | Rampa, monitoração da fila de destino, cancelamento |
| Reinjetar sem corrigir a causa e as mensagens voltam em ciclo | Teste com amostra, contador de reinjeções, quarentena |
| Reinjeção cria cobranças ou notificações duplicadas | Idempotência e preservação do identificador lógico antes de reinjetar |
| Fila morta de fluxo ordenado reinjetada junto com tráfego novo e o estado fica corrompido | Política explícita de ordem; verificação de versão antes de aplicar, com descarte só de mensagem de estado completo |
| Retenção da fila morta menor ou igual à da origem; mensagens somem em horas | Retenção maior, exportação para armazenamento durável, alerta de idade |
| Fila morta compartilhada entre dezenas de serviços sem metadados de origem | Uma por origem ou metadados obrigatórios com roteamento de triagem por dono |
| Fila morta usada como espera de reentrada (expira e volta à origem) | Mecanismo nativo de atraso; reservar a fila morta para falhas |
| Fila morta que aceita só log como destino durável | Destino durável e testado; falha na gravação propaga em vez de descartar |
| Ferramenta de inspeção expõe payloads sensíveis a toda a engenharia | Controle de acesso e mascaramento iguais ao da origem |
| Equipe "limpa" a fila morta periodicamente apagando tudo | Descarte só com decisão registrada por grupo de causa |

## Exemplo agnóstico

Esquema neutro de um registro de mensagem morta e de um processo de reinjeção.

```
-- Registro de mensagem morta (esquema neutro; a infraestrutura pode embuti-lo em cabeçalhos)
DeadMessage {
  message_id           -- identificador lógico, preservado na reinjeção
  transport_id         -- identificador do transporte (pode mudar)
  original_queue
  intended_destination
  body                 -- bytes originais, sem alteração
  headers              -- cabeçalhos originais, sem alteração
  first_published_at
  first_failed_at
  last_failed_at
  attempts
  reason_code          -- ex.: RETRIES_EXHAUSTED | REJECTED | EXPIRED | NO_DESTINATION | CONTRACT_VIOLATION
  reason_detail        -- tipo da falha e resumo curto
  consumer_id, consumer_version
  correlation_id, trace_id
  replay_count         -- quantas vezes já foi reinjetada
  state                -- NEW | TRIAGED | QUARANTINED | READY_TO_REPLAY | REPLAYED | DISCARDED
  decided_by, decided_at, decision_note
}

-- Entrada (no consumidor)
on message m:
  try:
    process(m)                         -- idempotente, usa m.message_id
    ack(m)
  catch DeterministicError e:          -- conteúdo inválido, regra violada
    dead_letter(m, reason=REJECTED, detail=summary(e))
    ack_origin(m)                      -- só depois de dead_letter confirmado
  catch TransientError e:
    if m.attempts >= MAX_ATTEMPTS:
      dead_letter(m, reason=RETRIES_EXHAUSTED, detail=summary(e))
      ack_origin(m)
    else:
      nack_with_delay(m)               -- política de [08]

dead_letter(m, reason, detail):
  write DeadMessage(original body+headers, metadata)   -- gravação durável
  assert write_confirmed                               -- falha aqui NÃO descarta; propaga

-- Triagem (processo do dono)
every working day:
  groups = group_by(reason_code, error_type, origin, producer_version, hour)
  for g in groups:
    choose one of: FIX_CONSUMER_AND_REPLAY | FIX_DATA_AND_REPLAY
                  | COMPENSATE_AND_DISCARD | DISCARD
    record decision, owner, ticket

-- Reinjeção segura
replay(group, rate_limit_start, rate_limit_max):
  require consumer_fix_deployed(group) and consumer_is_idempotent
  sample = take(group, n=5)
  replay_to(replay_queue, sample)
  require sample_all_succeeded within observation_window
  rate = rate_limit_start
  for batch in group:
    for m in batch:
      if m.replay_count >= MAX_REPLAYS: quarantine(m); continue
      if semantically_expired(m): mark_for_discard(m); continue
      if version_already_passed(m):
        if carries_full_state(m): mark_for_discard(m)      -- superada pelas seguintes; contar
        else: resync_entity_from_source(m.key)             -- incremental: descartar perderia o efeito
        continue
      publish(replay_queue, m.body, m.headers + {message_id: m.message_id,
                                                  replay_count: m.replay_count + 1})
      await destination_ack
      remove_from_dead_queue(m)        -- só após confirmação
    rate = min(rate * 1.5, rate_limit_max)
    pause_if(destination_backlog_high or downstream_errors_rise)
  log_operation(who, when, count, group, outcome)

-- Fluxo ordenado por chave (política de bloqueio de chave)
on dead_letter(m) where flow.requires_order:
  hold_key(m.key)                      -- demais mensagens da chave ficam em espera
  alert(owner)
on resolved(m):
  replay in original position, then release_key(m.key)
```

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, capítulo 4 (Messaging Channels), padrões Dead Letter Channel e Invalid Message Channel — https://www.informit.com/articles/article.aspx?p=1398615 (trecho oficial da editora do livro, aberto) e https://www.enterpriseintegrationpatterns.com/patterns/messaging/InvalidMessageChannel.html — embasa: distinção entre mensagem não entregável (decisão da infraestrutura) e inválida (decisão do consumidor), causas de envio (canal inexistente, expiração, cabeçalho inválido), registro de origem e destino original, e monitoramento pelo gestor do sistema. O texto integral do capítulo não foi aberto; a leitura da página oficial do padrão traz só o excerto.

**Artigos/papers**

- Nenhum artigo acadêmico aberto para este tópico; a base é livro, blog e documentação de produtos.

**Blogs**

- Uber Engineering, *Building Reliable Reprocessing and Dead Letter Queues with Apache Kafka* — https://www.uber.com/blog/reliable-reprocessing/ — embasa: escada de filas de retentativa com atrasos crescentes, fila morta final, listagem, expurgo e reinjeção (merge) para o primeiro estágio, perda de ordem em reprocessamento, necessidade de idempotência, falhas determinísticas direto à fila morta.

**Sites/guias de referência**

- Enterprise Integration Patterns, *Dead Letter Channel* — https://www.enterpriseintegrationpatterns.com/patterns/messaging/DeadLetterChannel.html — embasa: definição, contagem de recebimentos até limite, registro de máquina e canal de origem.
- Documentação do Amazon SQS, *Using dead-letter queues in Amazon SQS* — https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html — embasa: limite de recebimentos (maxReceiveCount), restrição de origens permitidas, retenção contada desde o enfileiramento original (e reinício em filas FIFO), recomendação de retenção maior na fila morta, advertência contra fila morta em fila FIFO de ordem estrita.
- Documentação do Amazon SQS, *Configure dead-letter queue redrive* — https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-configure-dead-letter-queue-redrive.html — embasa: reinjeção como tarefa assíncrona com controle de velocidade, rampa gradual recomendada, cancelamento, ausência de filtro e modificação, novas mensagens intercaladas com as reinjetadas, retenção e identificador reiniciados na reinjeção, limite de duração da tarefa.
- Documentação do RabbitMQ, *Dead Letter Exchanges* — https://www.rabbitmq.com/docs/dlx — embasa: motivos de envio (rejeição, expiração, limite de tamanho, limite de entregas), histórico de mortes com motivo e contagem, ciclos, descarte silencioso quando o destino não existe, movimentação com ou sem confirmação, preferência por política em vez de argumentos fixos na declaração.
- Documentação do Azure Service Bus, *Dead-letter queues* — https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues — embasa: motivo e descrição como metadados, limite de entregas padrão, expiração, rejeição explícita pela aplicação, fila morta de transferência, ausência de limpeza automática, reenvio pós-correção com edição, tabela causa × prevenção.
- Apache Camel, *Dead Letter Channel* — https://camel.apache.org/components/next/eips/dead-letter-channel.md — embasa: gravar mensagem original versus modificada, metadados de falha, retentativa antes da fila morta, risco de perda quando o destino da fila morta falha ou não é durável.
