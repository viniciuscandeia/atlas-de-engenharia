---
categoria: incidentes
slug: dados-inconsistentes-entre-servicos
titulo: "Os dados ficaram inconsistentes entre microsserviços: como corrigir e prevenir?"
dificuldade: senior
frequencia: alta
atlas: [sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, integracao-e-legado/11-reconciliacao-com-sistemas-externos, banco-de-dados/23-cdc-captura-de-mudancas]
---

# Os dados ficaram inconsistentes entre microsserviços: como corrigir e prevenir?

## Cenário

Um e-commerce com serviços separados de **Pedidos**, **Pagamentos** e **Estoque**, cada um com seu banco, conversando por eventos (`PedidoCriado`, `PagamentoAprovado`, `EstoqueReservado`) em um broker de mensagens. Na segunda-feira, o financeiro nota 1.800 pedidos com status `PAGO` em Pedidos, mas sem reserva de estoque, e 230 reservas de estoque de pedidos que o serviço de Pedidos considera `CANCELADO`. O suporte recebe reclamações de clientes que pagaram e não receberam. A pergunta: como estancar, quantificar, corrigir os dados e impedir que se repita?

Ponto de partida conceitual: com banco por serviço, **não existe transação atômica entre eles**. A documentação do padrão Saga (Azure Architecture Center) descreve exatamente isso: sem as garantias ACID entre armazenamentos independentes, é preciso coordenar uma sequência de transações locais com compensações, e o resultado é consistência eventual, não atomicidade.

## Perguntas a fazer

- **Qual é a invariante violada?** "Todo pedido pago tem reserva de estoque" é a regra de negócio que define o que é "inconsistente" e quem é a fonte de verdade.
- **Qual serviço é a fonte da verdade de cada fato?** Pagamento é do serviço de Pagamentos; estoque é do serviço de Estoque. Sem isso, não há como reparar.
- **Quando começou e qual a taxa?** Constante (bug permanente) ou concentrada em uma janela (incidente do broker, deploy, migração)?
- **O que mudou?** Deploy, mudança de schema de evento, migração de broker, troca de versão de cliente, alteração de retentativas.
- **A inconsistência ainda está sendo produzida?** Decide se a prioridade é estancar ou reparar.
- **Há efeito externo irreversível?** E-mails enviados, cobranças capturadas, produtos despachados.
- **Qual o impacto por classe?** Dinheiro (pago sem pedido), promessa (pedido sem estoque), contagem (estoque negativo).

## Mitigação imediata

1. **Parar de produzir inconsistência.** Se um consumidor está falhando ou duplicando, pausar o consumo daquele fluxo (`pause` do consumidor, `kubectl scale deployment/consumidor-estoque --replicas=0`) mantendo as mensagens no broker. Não limpar filas, não reiniciar o broker: a fila é evidência e também a lista do que ainda precisa ser processado.
2. **Preservar evidência**: copiar a DLQ (fila de mensagens mortas), exportar o outbox e os logs do período, tirar um snapshot das tabelas envolvidas.
3. **Proteger o cliente**: bloquear o despacho de pedidos sem reserva confirmada, e pausar cobranças ou estornos automáticos que dependam do estado duvidoso. Preferir "esperar e revisar" a "corrigir às cegas": uma segunda mudança sobre estado já incerto aumenta a bagunça.
4. **Comunicar**: suporte e financeiro recebem a lista dos IDs afetados e o texto padrão para o cliente.
5. **Não "corrigir na mão" em um dos bancos** sem saber qual é a fonte da verdade nem registrar a ação (ver Solução recomendada).

## Diagnóstico

Ordem por probabilidade; cada hipótese vem com o sinal que a confirma.

**1. Escrita dupla sem atomicidade (dual write).** O serviço grava no próprio banco e depois publica o evento. Se o processo cai, a rede falha ou o broker está indisponível entre os dois passos, o banco tem o dado e o resto do sistema nunca soube. A página do padrão Transactional Outbox descreve o problema exatamente nesses termos: erro entre salvar o pedido e publicar `OrderCreated` deixa outros serviços sem notificação e eventos perdidos.
- Confirma: pedidos em Pedidos sem nenhum evento correspondente no broker (ou no log de publicação); janela do problema coincide com falha do broker, deploy ou reinício; ausência de tabela outbox no serviço.
- Consulta: `SELECT p.id FROM pedidos p LEFT JOIN outbox o ON o.aggregate_id = p.id WHERE o.id IS NULL AND p.criado_em > :inicio;` (se não há outbox, é a própria confirmação).

**2. Consumidor não idempotente ou com reentrega.** O broker entrega *pelo menos uma vez*; a mesma mensagem processada duas vezes reserva estoque em dobro, ou um consumidor que falha depois de efetuar a mudança e antes de confirmar recebe a mensagem de novo. O guia de microsserviços que abri recomenda gravar o ID do evento na *mesma* transação do efeito de negócio, e checar a chave *antes* do processamento.
- Confirma: reservas duplicadas com o mesmo `event_id`; taxa de redelivery do broker; tabela de eventos processados inexistente.

**3. Mensagens presas na DLQ ou em retentativa infinita ("mensagem venenosa").** Uma mensagem malformada ou um estado inesperado bloqueia uma partição; outras ficam atrás dela, ou vão para a DLQ e ninguém reprocessa.
- Confirma: profundidade da DLQ, atraso do consumidor (*consumer lag*), mesma mensagem falhando em loop nos logs.

**4. Mudança incompatível de schema de evento.** Um produtor renomeou ou removeu um campo; o consumidor interpreta `null` como "sem reserva" e segue sem erro (falha silenciosa).
- Confirma: deploy do produtor coincide com o início; consumidores logando campos ausentes; validação de schema desligada ou apenas "aviso".

**5. Falha no meio de uma saga sem compensação.** O fluxo "criar pedido → cobrar → reservar estoque" falhou no terceiro passo e a compensação (estornar o pagamento) também falhou ou nunca existiu. A documentação do Azure é explícita: compensações podem não ter sucesso e deixar o sistema inconsistente; nesse caso o caso escala para intervenção manual.
- Confirma: pedidos em estado intermediário (`PAGO` sem `RESERVADO`) acima de um limite de idade; ausência de timeout na saga.

**6. Ordenação e concorrência.** Eventos do mesmo agregado processados fora de ordem (`PedidoCancelado` antes de `PedidoCriado`), ou duas sagas disputando o mesmo estoque (as anomalias clássicas de sagas: atualização perdida, leitura suja).
- Confirma: eventos com `version` ou timestamp fora de sequência; consumidores sem chave de partição por agregado.

**7. Intervenção manual em banco ou rotina de correção anterior.** Um `UPDATE` direto para "destravar" um pedido, uma migração de dados com erro.
- Confirma: trilha de auditoria; diferença entre o log de eventos e o estado atual (o estado não é explicado por nenhum evento).

**Quantificar com uma reconciliação (a primeira consulta a rodar).** Comparar as visões, partindo da fonte da verdade:

```sql
-- no serviço de Pedidos: pedidos pagos há mais de 15 min sem reserva confirmada
SELECT id, pago_em FROM pedidos
WHERE status = 'PAGO' AND estoque_confirmado = false AND pago_em < now() - interval '15 minutes';

-- no serviço de Estoque: reservas cujo pedido não existe ou está cancelado (comparado por IDs exportados)
SELECT r.pedido_id FROM reservas r
LEFT JOIN pedidos_snapshot p ON p.id = r.pedido_id
WHERE p.id IS NULL OR p.status = 'CANCELADO';
```

Resultado: duas listas de IDs, classificadas por causa provável (sem evento, evento duplicado, na DLQ, fora de ordem).

## Causas raiz comuns

- Escrita dupla (banco + broker) sem outbox.
- Consumidores que não são idempotentes, ou que deduplicam fora da transação do efeito.
- Ausência de reprocessamento organizado da DLQ.
- Contratos de evento sem versionamento ou sem validação no consumidor.
- Sagas sem timeout, sem compensação idempotente ou sem estado de "pendente de revisão".
- Mais de um serviço escrevendo o mesmo fato (sem dono único).
- Ausência total de reconciliação: o sistema só descobre inconsistência quando o cliente liga.

## Solução recomendada

**Decisão**: combinar quatro mecanismos, cada um fechando uma classe de falha, e **tratar o reparo como processo, não como script isolado**:

1. **Transactional Outbox** em cada serviço que publica eventos: o estado e o evento entram na *mesma transação local* do banco (tabela `outbox`); um relay separado publica no broker e marca como enviado. Elimina a escrita dupla. Entrega continua *pelo menos uma vez*, por isso o próximo item. O Azure observa que a ordem de eventos precisa ser preservada e que a entrega do relay é at-least-once.
2. **Consumidores idempotentes**: tabela `eventos_processados(event_id PK)` gravada na mesma transação do efeito; reentrega vira no-op (`INSERT ... ON CONFLICT DO NOTHING` e, se nada foi inserido, ignora). A deduplicação do broker é um reforço, não a garantia (a janela de deduplicação é finita, como a própria documentação do Azure adverte).
3. **Saga orquestrada para o fluxo crítico (pedido → pagamento → estoque)**: um orquestrador guarda o estado, com timeouts, compensações idempotentes (estornar, liberar reserva) e um estado terminal explícito `REQUER_REVISAO` quando a compensação falha. A orquestração evita ciclos de dependência e centraliza o acompanhamento. Coreografia fica para efeitos laterais pouco críticos (e-mail de boas-vindas).
4. **Reconciliação periódica automática** como rede de segurança: um job compara as visões (pedidos x reservas x pagamentos), classifica as divergências e gera correções ou tickets. É a defesa contra tudo que as outras camadas não previram.

**Por que esta combinação e não 2PC ou "consistência forte em tudo"**: o commit em duas fases entre serviços bloqueia recursos e acopla as disponibilidades de todos os participantes (e, como escolha de projeto, raramente se consegue incluir bancos e brokers heterogêneos nele); o guia de microsserviços que usei recomenda evitá-lo entre serviços. Saga mais outbox troca atomicidade por *consistência eventual com recuperação garantida*, que é o contrato certo para esse domínio.

**Procedimento de reparo dos dados já inconsistentes** (o "como corrigir"):

1. Definir a **fonte da verdade** por fato (pagamento aprovado vem de Pagamentos; reserva vem de Estoque).
2. Gerar a lista de divergências e **classificar** por ação: (a) reprocessar o evento perdido (publicar a partir do outbox ou reconstruir a partir da fonte), (b) executar a compensação (estornar, liberar reserva), (c) revisão manual.
3. **Dry-run**: o script lista o que faria, sem alterar. Revisão por uma segunda pessoa.
4. Executar **idempotente e em lotes** (por exemplo 200 IDs por vez, com pausa), registrando cada ação em tabela de auditoria com o motivo e o ID do incidente.
5. **Reprocessar a DLQ** depois de corrigir a causa (não antes), em ritmo controlado, com consumidores já idempotentes.
6. **Reconciliar de novo** até zerar a divergência e comunicar o fechamento ao negócio.

## Prevenção

- **Alertas**: idade do evento mais antigo no outbox (atraso do relay), profundidade da DLQ, atraso dos consumidores, número de entidades presas em estados intermediários além do limite, resultado do job de reconciliação (divergências > 0).
- **Testes**: teste de falha injetada entre gravar e publicar (derrubar o processo no meio); teste de reentrega duplicada e fora de ordem; teste de contrato de evento entre produtor e consumidor; teste de compensação de cada passo da saga.
- **Contratos**: schema de evento versionado e validado no consumidor; falha ruidosa em campo ausente, nunca "assumir default".
- **Governança**: um dono único por fato; invariantes entre serviços escritas e monitoradas (reserva e reconciliação como componentes de projeto).
- **Runbook de reparo** com o procedimento acima, ensaiado.
- **Evolução futura opcional**: captura de mudanças (CDC) no lugar do relay por polling, para reduzir latência e carga, sem alterar as garantias.

## Erros comuns

- "Corrigir" com `UPDATE` manual em um banco sem definir a fonte da verdade nem registrar a ação.
- Reprocessar a DLQ inteira antes de corrigir a causa (a mesma falha volta e o sistema duplica efeitos).
- Achar que "exactly-once" do broker resolve: o efeito de negócio só é exatamente-uma-vez com idempotência no consumidor.
- Publicar o evento antes do commit, ou depois, "na esperança" (ambos perdem ou antecipam eventos).
- Checar a chave de idempotência *depois* de efetuar o efeito (o guia que abri destaca que isso pode duplicar uma cobrança).
- Compensação não idempotente ou sem tratamento de falha: a compensação também falha.
- Usar lock distribuído como solução geral: adiciona latência e serializa, e deve ser último recurso.
- Não monitorar nada além de erros HTTP: inconsistência assíncrona não gera erro, gera divergência silenciosa.

## Follow-ups do entrevistador

- **Outbox com polling ou com CDC?** → Polling é simples e basta na maioria dos casos; CDC (ler o log de transações) reduz latência e carga e preserva a ordem do commit, ao custo de operar o conector. A garantia de atomicidade vem da tabela na mesma transação nos dois.
- **Como garantir ordem?** → Particionar por chave de agregado (ID do pedido) para que os eventos do mesmo pedido cheguem em ordem; o relay publica na ordem do outbox; o consumidor descarta ou segura eventos com versão fora de sequência.
- **Quando usar orquestração e quando coreografia?** → Orquestração para fluxos críticos e complexos (dinheiro, estoque): estado explícito, timeouts, menos ciclos. Coreografia para efeitos independentes e simples; fica difícil de rastrear quando cresce.
- **E se a compensação falhar?** → Tentar de novo (idempotente) com backoff; depois de N tentativas, estado `REQUER_REVISAO` e alerta para um humano, com os dados necessários na tela. A própria documentação do Azure admite que compensações podem falhar.
- **Como lidar com leituras no meio da saga (dirty read)?** → Estados intermediários explícitos (`PENDENTE`), bloqueio semântico (marcar o recurso como "em atualização"), reordenar passos para que ações irreversíveis venham por último (o ponto de pivô).
- **Dá para ter consistência forte?** → Dentro de um serviço, sim (transação local). Entre serviços, só pagando acoplamento e disponibilidade; para invariantes de dinheiro muito críticas, considerar ter essa invariante em um único serviço dono, em vez de distribuí-la.
- **Como provar que corrigiu?** → Reconciliação com divergência zero, mais um contador contínuo no painel por pelo menos um ciclo completo de negócio.

## Ligações com o Atlas

- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): por que dois efeitos sem atomicidade perdem eventos e como o outbox resolve.
- [Saga](../../assuntos/sistemas-distribuidos-e-consistencia/15-saga.md): transações locais, compensações e orquestração x coreografia.
- [Reserva, reconciliação e invariantes entre serviços](../../assuntos/sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos.md): manter regras que cruzam serviços.
- [Ilusão do exactly-once](../../assuntos/sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md): por que o efeito exatamente-uma-vez depende de idempotência.
- [Consumidores idempotentes e deduplicação](../../assuntos/mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md): tabela de eventos processados na mesma transação.
- [Dead-letter queue e reprocessamento](../../assuntos/mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento.md): reprocessar sem repetir a falha.
- [Reconciliação com sistemas externos](../../assuntos/integracao-e-legado/11-reconciliacao-com-sistemas-externos.md): comparar visões e corrigir divergências.
- [CDC: captura de mudanças](../../assuntos/banco-de-dados/23-cdc-captura-de-mudancas.md): alternativa ao relay por polling.

## Referências

**Sites/guias de referência**
- Microsoft, "Saga Design Pattern" (Azure Architecture Center) — https://learn.microsoft.com/en-us/azure/architecture/patterns/saga — embasa: transações locais e compensações, transações pivô e retentáveis, coreografia x orquestração, anomalias (atualização perdida, leitura suja), contramedidas (bloqueio semântico, atualizações comutativas), compensações que podem falhar.
- Microsoft, "Implement the Transactional Outbox Pattern by Using Azure Cosmos DB" — https://learn.microsoft.com/en-us/azure/architecture/databases/guide/transactional-outbox-cosmos — embasa: problema da escrita dupla, estado e evento na mesma transação, relay, ordem dos eventos, entrega at-least-once e deduplicação com janela finita.

**Blogs**
- nitinkc (site pessoal), "Microservices interview: data consistency" — https://nitinkc.github.io/microservices-interview/interview/04-data-consistency/ — embasa: saga com compensação em ordem inversa e escalonamento manual, chave de idempotência verificada antes do processamento, ID do evento na mesma transação do efeito, evitar 2PC entre serviços, lock distribuído como último recurso.
- "Batch job failure" (notas de system design) — https://notes-zeta-gold.vercel.app/docs/system-design/interview-scenarios/batch-job-failure — embasa: estado por registro (pendente/concluído/falho), contagens para conferir pendentes x concluídos, chaves determinísticas e upsert no reprocessamento.

**Livros**
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 12 "Effective Troubleshooting" — https://sre.google/sre-book/effective-troubleshooting/ — embasa: triagem, parar o dano e preservar logs antes de investigar; congelar o sistema quando há risco de corromper dados.
