---
assunto: arquitetura-e-estilos
topico: 16-event-sourcing/03-projecoes-e-modelos-de-leitura
resumo: Como derivar modelos de leitura dos eventos, construir e reconstruir projeções sem interromper o sistema, tratar efeitos externos em reprocessamento e usar o histórico para consultas temporais e auditoria.
quando_ler: ao criar ou alterar um modelo de leitura sobre um armazém de eventos, ao planejar reconstrução de projeções, ao responder "qual era o estado em tal data" ou ao separar reações com efeito externo de projeções reproduzíveis
relacionados: [arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos, arquitetura-e-estilos/16-event-sourcing/01-eventos-fluxos-e-reidratacao, arquitetura-e-estilos/16-event-sourcing/02-concorrencia-snapshots-e-fluxos-longos, arquitetura-e-estilos/16-event-sourcing/04-evolucao-correcao-e-dados-pessoais, banco-de-dados/23-cdc-captura-de-mudancas, mensageria-e-processamento-assincrono, engenharia-de-dados-e-analitica, ciclo-de-vida-dos-dados]
---
# Projeções e modelos de leitura

A separação entre modelos de escrita e leitura em geral (por que separar, quando) é tema do tópico [15-cqrs](../15-cqrs.md). Aqui entra o que é específico de ter eventos como fonte: derivação, reconstrução e reprocessamento.

## Conceitos

**Projeção.** Função que consome os eventos em ordem e mantém um modelo de leitura: `aplicar(estado_de_leitura, evento) -> estado_de_leitura`. O modelo pode ser uma tabela, um documento, um índice de busca, um agregado em memória. Ele é **derivado**: não é fonte de verdade, pode ser apagado e refeito a partir dos eventos. Um mesmo log alimenta quantas projeções o negócio precisar, cada uma na forma ideal para sua consulta. O armazém de eventos serve para ler um fluxo por identificador; consulta por conteúdo ("pedidos acima de X") é sempre projeção.

**Projeção em linha versus assíncrona.**

- *Em linha*: atualizada na mesma transação do anexar. Dá consistência imediata para aquela leitura, mas alonga a transação de escrita, impede escrita em lote e deixa uma projeção defeituosa bloquear a gravação de eventos. Serve a casos simples, de um só fluxo.
- *Assíncrona*: um processador lê o log a partir de um ponto e atualiza o modelo depois. É o padrão para projeções complexas, entre fluxos ou com muita carga. Traz **consistência eventual**: entre anexar e projetar há atraso, e novos eventos podem chegar nesse intervalo.

**Checkpoint.** O processador grava a posição global do último evento tratado, na mesma transação que grava o efeito no modelo, e retoma dali após queda. Reconstruir é, em essência, zerar o checkpoint e reprocessar.

**Posição segura.** A posição global é atribuída ao anexar, mas o evento só fica visível no commit. Se a transação da posição 101 confirma antes da 100, um processador que lê até a 101 grava o checkpoint e nunca mais vê a 100: a projeção perde um evento em silêncio. Por isso a leitura vai só até a **posição segura**, abaixo da menor posição de transação ainda aberta. Alternativas: atribuir a posição com um único escritor por vez (mais simples, limita a vazão) ou ler pelo log de transações do banco, que já sai em ordem de commit. O mesmo problema e as mesmas saídas estão em [outbox](../../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md).

**Consistência eventual e leitura do próprio efeito.** O modelo de leitura pode estar atrás do armazém. O que o negócio vê muda: após um comando aceito, a tela pode ainda mostrar o estado anterior. Estratégias: devolver a versão ou posição produzida pelo comando e consultar apenas quando o checkpoint da projeção a alcançar; atualizar a tela otimisticamente; avisar que a atualização está em curso. Nunca decidir comandos com base no modelo de leitura.

**Projeção versus reação.** Duas coisas diferentes consomem eventos:

- *Projeção*: determinística, sem efeito externo, reproduzível. Pode ser refeita quantas vezes for preciso.
- *Reação (tratador com efeito)*: envia mensagem, cobra, chama serviço. Não deve repetir em reprocessamento: o sistema externo não distingue reenvio de ação nova.
Separe os dois em componentes distintos. A reprodução de eventos passados deve rodar em modo que suprima efeitos externos (os efeitos ficam atrás de um ponto único de saída, que sabe se está em reprodução) ou os efeitos ficam em tratadores que só avançam, sem rebobinar.

**Estratégias de reconstrução.**

- *No lugar*: apaga o modelo e reprocessa tudo. Simples; durante a reconstrução as consultas retornam vazio ou desatualizado, o que implica indisponibilidade ou leitura defasada.
- *Azul e verde*: cria a nova versão da projeção em paralelo (nova tabela, novo índice), processa o histórico em segundo plano enquanto a antiga atende, e troca o destino das consultas quando a nova alcança o log (ou chega a um limite de atraso aceito). Evita a janela vazia e permite voltar atrás.
- *Novo modelo de leitura*: para uma consulta nova, um processador assíncrono preenche o modelo a partir de todo o histórico.
A decisão padrão é criar um modelo novo para um requisito novo, em vez de alterar o existente: reduz acoplamento entre consultas e carga cognitiva. Reaproveitar só se os dois modelos sempre evoluirão juntos.

**Concorrência na reconstrução.** Eventos novos chegam durante a reconstrução; projeções em linha podem entrar em corrida com ela; múltiplas instâncias do processador podem tentar reconstruir a mesma projeção ao mesmo tempo. Garanta um único dono por projeção (exclusão mútua e posse registradas de forma durável, fora do estado da conexão) e um estado persistente da projeção (`ativa`, `reconstruindo`) que sobreviva a queda: se o processo morre, a projeção continua marcada como em reconstrução e nenhuma escrita em linha altera um modelo parcial.

**Idempotência.** A entrega de eventos a consumidores costuma ser ao menos uma vez. O tratador precisa suportar o mesmo evento duas vezes: guardar o último número processado por consumidor e ignorar repetição, ou fazer operações naturalmente repetíveis. Sem isso, projeções divergem do log e efeitos disparam duas vezes. A idempotência também protege reconstruções iniciadas enquanto há arquivamento de períodos.

**Reconstrução lenta e seus custos.** Reprocessar o histórico inteiro vira gargalo com o crescimento do log. Mitigações: reconstruir apenas as projeções afetadas; paralelizar por faixa de fluxos quando a projeção permitir; armazenamento mais rápido; podar eventos obsoletos para armazenamento frio; agendar reconstruções longas para janelas de baixo uso. Reconstrução em escala deve ser planejada como uma operação de implantação, não como um evento extraordinário.

**Consultas temporais e auditoria.** Como o estado é derivado do histórico, é possível responder a "qual era o estado desta entidade no instante T (ou na versão V)" reidratando o fluxo até o ponto pedido, e "como chegamos aqui" lendo os eventos. Isso exige: horário de ocorrência no negócio e horário de registro nos metadados; autor e causa de cada evento; e consciência da diferença entre os dois horários. Consultas **bitemporais** (estado como era sabido em T1 sobre o que valia em T2) e reprocessamento de eventos antigos com regras novas ficam complexos; evite-os, a menos que o negócio exija. Auditoria vem "de graça" apenas para o que os eventos registram: se o autor não está no envelope, o histórico não diz quem agiu. A política de auditoria, retenção e acesso é tema de [ciclo-de-vida-dos-dados](../../ciclo-de-vida-dos-dados/).

**Efeitos externos que leem dados.** Uma reprodução pode precisar do valor externo "como era" quando o evento foi tratado, não do valor de hoje. Soluções: gravar o valor no evento (preferível), usar fonte que aceite consulta histórica, ou registrar as respostas das consultas externas para reutilizá-las na reprodução.

## Regras

1. **DEVE** tratar o modelo de leitura como descartável e reconstruível a partir dos eventos. Porque: se ele não puder ser refeito, vira uma segunda fonte de verdade que diverge.
2. **DEVE** gravar o checkpoint na mesma transação que grava o efeito da projeção. Se o modelo vive em armazenamento sem transação comum com o checkpoint, grave o efeito primeiro e o checkpoint depois, com tratador repetível (escrita por chave, condicionada à versão do evento). Porque: em separado, uma queda entre os dois duplica o evento, que o tratador repetível absorve; na ordem inversa, ela perde o evento.
3. **DEVE** tornar tratadores idempotentes, guardando o último evento processado ou usando operações repetíveis. Porque: a entrega ao menos uma vez gera duplicatas e reconstruções reprocessam o passado.
4. **DEVE** separar projeção (determinística, reproduzível) de reação (efeito externo). Porque: reprocessar uma projeção não pode reenviar mensagem nem cobrar de novo.
5. **DEVE** manter um único processador ativo por projeção e registrar de forma durável o estado `reconstruindo`. Porque: duas instâncias reconstruindo ao mesmo tempo ou escrita em linha sobre estado parcial corrompem o modelo.
6. **DEVE** planejar reconstrução com estratégia explícita (no lugar ou azul e verde), incluindo o que o usuário vê durante a operação. Porque: reconstrução sem plano produz indisponibilidade ou dado vazio em produção.
7. **DEVE** gravar nos eventos os dados externos de que a projeção depende, ou o horário e identificadores de negócio. Porque: a projeção precisa ser reproduzível sem consultar o mundo atual.
8. **DEVERIA** preferir projeções assíncronas por padrão e reservar projeção em linha para um único fluxo e consulta simples. Porque: a projeção em linha estende a transação de escrita e acopla a disponibilidade da escrita à da leitura.
9. **DEVERIA** criar um modelo de leitura novo para cada requisito de consulta novo, e preferir a estratégia azul e verde para os já em uso. Porque: reduz acoplamento e permite troca sem janela vazia.
10. **DEVERIA** expor aos clientes a posição ou versão do último comando e do checkpoint da projeção quando a UI precisa ler o próprio efeito. Porque: permite esperar a consistência de forma consciente em vez de exibir dado velho.
11. **DEVERIA** registrar autor, causa e horário de ocorrência e de registro em todo evento. Porque: sem eles auditoria e consulta temporal são impossíveis depois.
12. **EVITAR** decidir comandos a partir de uma projeção. Porque: ela é eventualmente consistente e atrasada por natureza.
13. **EVITAR** consultas bitemporais e reprocessamento de eventos antigos com regras novas, a menos que o negócio exija. Porque: a complexidade cresce rapidamente e a semântica fica ambígua.
14. **EVITAR** reconstruir uma projeção reemitindo eventos aos mesmos assinantes que outros contextos também consomem. Porque: os demais veem fluxo duplicado; reconstrua lendo o log em separado, sem republicar.
15. **EVITAR** acoplar duas projeções ao mesmo modelo físico sem necessidade. Porque: a reconstrução de uma afeta a outra.
16. **DEVE** limitar a leitura do log, e portanto o avanço do checkpoint, à posição segura, ou garantir que a ordem das posições seja a ordem de commit. Porque: posição atribuída antes do commit aparece fora de ordem, e o checkpoint que passa por cima de uma transação aberta perde os eventos dela.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Consulta simples sobre um único fluxo e exige consistência imediata | Projeção em linha | Projeção assíncrona |
| Projeção atravessa fluxos ou tem lógica pesada | Projeção assíncrona com checkpoint | Em linha, se o volume permitir |
| Requisito de consulta novo | Novo modelo de leitura, preenchido por reprocessamento do histórico | Alterar o modelo existente apenas se evoluírem sempre juntos |
| Mudança de forma de um modelo em uso | Azul e verde: construir paralelo, trocar quando alcançar | Reconstrução no lugar, com a janela de indisponibilidade acordada |
| Reconstrução lenta | Reconstruir só o afetado, paralelizar, podar histórico obsoleto, agendar | Arquivar eventos obsoletos e aceitar que não serão reprocessados |
| Evento exige reação com efeito externo | Reação separada, com tratamento idempotente e chave de negócio | Reprocessar apenas projeções |
| Precisa de dado externo "como era" | Gravar no evento | Registrar resposta da consulta externa na primeira execução e reutilizar |
| Precisa do estado em T | Reidratar o fluxo até T (ou à versão V) | Projeção histórica dedicada (modelo que guarda versões) se houver muitas consultas |
| Leitura do próprio efeito na UI | Devolver posição do comando e aguardar o checkpoint | Atualização otimista com aviso de atraso |
| Eventos novos chegando durante reconstrução | Retomar do checkpoint após atingir o fim, com estado `reconstruindo` persistido | Bloquear escrita em linha na projeção enquanto reconstrói |

> Nota (posição minoritária): uma corrente mais restrita define "event sourcing" só pelo uso dos eventos como fonte de estado na escrita, e considera consistência eventual uma consequência de escolhas de implementação (projeções assíncronas), não do padrão. Em reidratação por fluxo e projeção em linha, a consistência pode ser imediata. A posição adotada aqui é a mais citada na prática: assuma consistência eventual onde houver projeção assíncrona.

## Checklist

**Ao planejar**

- [ ] Cada consulta tem um modelo de leitura dedicado e conhecido seu consumidor.
- [ ] Definido se a projeção é em linha ou assíncrona, e por quê.
- [ ] Há checkpoint por projeção, gravado com o efeito.
- [ ] A leitura do log para na posição segura, ou o armazém garante ordem de commit.
- [ ] Reconstrução tem estratégia, dono único, estado persistente e tempo estimado.
- [ ] Reações com efeito externo estão separadas das projeções.
- [ ] Eventos trazem horário de negócio, autor, causa e dados externos necessários.
- [ ] A UI sabe como lidar com atraso entre comando e leitura.

**Ao revisar**

- [ ] Nenhum comando decide a partir de modelo de leitura.
- [ ] Tratadores toleram reentrega do mesmo evento.
- [ ] Reprocessamento não dispara cobrança, e-mail ou chamada externa.
- [ ] Reconstrução não republica para outros consumidores.
- [ ] Um estado `reconstruindo` não é perdido em queda.
- [ ] A consulta temporal exigida é possível com os horários registrados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Rebuild de projeção reenvia e-mails ou refaz cobranças | Separar reação de projeção; suprimir efeitos em reprodução; registrar a intenção de envio com chave única de negócio |
| Projeção com um evento faltando, sem erro no processamento, sob escrita concorrente | Ler só até a posição segura; reconstruir a projeção afetada |
| Dois processos reconstruindo a mesma projeção | Exclusão mútua durável e estado persistente |
| Tabela de leitura sem forma de ser refeita | Garantir reconstrução a partir do log; tratar como derivada |
| Comando validado contra a projeção | Decidir com o estado reidratado |
| Usuário vê a tela antiga após salvar e reenvia | Devolver posição do comando; aguardar checkpoint ou atualizar otimisticamente |
| Troca de esquema de projeção causa tela vazia por 30 minutos | Reconstrução azul e verde |
| Projeção em linha trava a gravação de eventos quando falha | Projeção assíncrona isolada; falha de leitura não bloqueia escrita |
| Reconstruir em bloco leva dias | Reconstruir só o afetado, paralelizar, podar e arquivar |
| Consulta "estado em T" impossível por falta de horário de negócio | Incluir horário de ocorrência e de registro nos metadados |

## Exemplo agnóstico

```
// Projeção: pedidos em aberto por cliente (modelo de leitura em tabela)
aplicar(evento):
  caso PedidoCriado:    inserir ou substituir pedidos_abertos(pedido_id, cliente_id, total, criado_em)
  caso PedidoCancelado: remover pedidos_abertos onde pedido_id = evento.pedido_id
  caso PedidoEntregue:  remover pedidos_abertos onde pedido_id = evento.pedido_id

posicao_segura():
  limite   = maior_posicao_ja_atribuida() + 1          // ler ANTES das transações abertas
  aberta   = menor_posicao_de_transacao_ainda_aberta()   // nulo se não há nenhuma
  devolver (min(limite, aberta) se aberta existe, senão limite) - 1

processar_lote(projecao):
  inicia transação
    posicao = travar e ler checkpoint(projecao.nome)   // linha criada com 0 no registro da projeção
    eventos = armazem.ler_log(a_partir_de = posicao + 1, ate = posicao_segura(), limite = 500)
    se eventos é vazio: encerrar sem gravar            // o checkpoint não muda
    para cada e em eventos: projecao.aplicar(e)
    gravar checkpoint(projecao.nome, posicao_do_ultimo(eventos))
  confirma
// queda antes do commit: nem efeito nem checkpoint; o lote é refeito
// segunda instância: espera a trava e lê o checkpoint já avançado

// Reconstrução azul e verde
reconstruir(projecao_v2):
  criar projecao_v2 com estado RECONSTRUINDO e checkpoint 0, se ainda não existe   // retomável após queda
  enquanto posicao_segura() - checkpoint(projecao_v2) > TOLERANCIA:
    processar_lote(projecao_v2)
  marcar estado(projecao_v2) = ATIVA                 // o processador contínuo segue daqui
  roteador_de_consultas.apontar_para(projecao_v2)    // troca; v1 segue atualizada para voltar atrás

// Reação separada, com efeito externo: primeiro a intenção durável, depois o envio
processar_lote_de_avisos():
  inicia transação
    posicao = travar e ler checkpoint("aviso-de-entrega")
    eventos = armazem.ler_log(posicao + 1, posicao_segura(), 500)
    se eventos é vazio: encerrar sem gravar
    para cada e do tipo PedidoEntregue:
      inserir avisos(chave = (e.pedido_id, "entrega"), situacao = PENDENTE) se a chave não existe
    gravar checkpoint("aviso-de-entrega", posicao_do_ultimo(eventos))
  confirma

despachar_avisos():                                   // repetido até não haver pendente
  para cada aviso PENDENTE, tomado com prazo de posse:
    enviar_aviso(id_envio = aviso.chave, ...)
    marcar ENVIADO
// queda entre enviar e marcar: o aviso sai de novo com o mesmo id_envio. Destino que deduplica
// por id_envio mostra um só; se ele não deduplica, a garantia é "ao menos uma vez"
// reconstruir uma projeção não toca neste checkpoint, então não reenvia nada
```

## Referências

**Livros**

- Betts et al. (Microsoft patterns & practices), *Exploring CQRS and Event Sourcing*, Reference 3 "Introducing Event Sourcing" — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591559(v=pandp.10) — embasa: eventos que sincronizam o lado de leitura, reconstrução do lado de leitura por reprocessamento, cuidado com outros contextos que assinam os mesmos eventos, consulta por conteúdo feita no lado de leitura, histórico para consultas temporais e diagnóstico.
- Betts et al., *Exploring CQRS and Event Sourcing*, Reference 4 "A CQRS and ES Deep Dive" — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591577(v=pandp.10) — embasa: projeções para o lado de leitura, versão do agregado no modelo de leitura e no comando, idempotência de mensagens, detecção de ordem por números de sequência.

**Artigos/papers**

- Michiel Overeem, Marten Spoor, Slinger Jansen, Sjaak Brinkkemper, *An Empirical Characterization of Event Sourced Systems and Their Schema Evolution — Lessons from Industry* — https://ar5iv.labs.arxiv.org/html/2104.01146 — embasa: reconstrução de projeções como gargalo e as mitigações relatadas por engenheiros, consistência eventual como principal dificuldade de aprendizado, erro de decidir a partir de consultas atrasadas.

**Blogs**

- Oskar Dudycz, *Rebuilding Event-Driven Read Models in a safe and resilient way* — https://event-driven.io/en/rebuilding_event_driven_read_models — embasa: checkpoints, reconstrução no lugar versus azul e verde versus novo modelo, projeção em linha versus assíncrona, concorrência na reconstrução, posse única, estado persistente que sobrevive a queda.
- Martin Fowler, *Event Sourcing* — https://martinfowler.com/eaaDev/EventSourcing.html — embasa: reprodução completa, consulta temporal, efeitos externos (suprimir em reprodução, registrar respostas de consultas externas), bitemporal como complicação a evitar, replicação de leitura por fluxo.
- Martin Kleppmann, *Stream processing, Event sourcing, Reactive, CEP… and making sense of it all* — https://martin.kleppmann.com/2015/01/29/stream-processing-event-sourcing-reactive-cep.html — embasa: leitura como visão em cache do log, reconstrução de qualquer cache por reprocessamento, múltiplas visões derivadas.
- Kurrent, *How to model event sourced systems efficiently* — https://kurrentdb.kurrent.io/blog/how-to-model-event-sourced-systems-efficiently/ — embasa: eventos arquivados em reconstrução chegam fora de ordem, tratadores idempotentes, horário e identificadores de negócio nos dados do evento.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Event Sourcing pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing — embasa: visões materializadas como projeções, consistência eventual, idempotência de consumidores, entrega ao menos uma vez, regeneração de estado a qualquer momento.
