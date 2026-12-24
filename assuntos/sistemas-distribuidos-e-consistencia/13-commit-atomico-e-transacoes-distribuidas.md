---
assunto: sistemas-distribuidos-e-consistencia
topico: commit-atomico-e-transacoes-distribuidas
resumo: Como obter atomicidade entre vários participantes (2PC, 3PC, commit sobre consenso, execução determinística), quanto isso custa e quando é melhor limitar a transação a uma única unidade de consistência.
quando_ler: ao desenhar uma operação que precisa alterar dados em mais de uma partição, serviço ou recurso de forma atômica, ou ao decidir se aceita ou evita uma transação distribuída.
relacionados: [sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/18-sharding]
---
# Commit atômico e transações distribuídas

## Conceitos

**Problema do commit atômico.** Uma transação toca dados em N participantes (partições, serviços, bancos). Cada participante executa sua parte e pode ter motivo próprio para não poder concluí-la (violação de restrição, deadlock, falta de recurso, falha local). O resultado global precisa ser único: ou todos tornam as mudanças definitivas (commit) ou todos as descartam (abort). Não pode haver participante que confirmou enquanto outro desfez. Isso é um problema de **acordo** com uma regra de validade assimétrica: commit só é permitido se todos votaram sim; abort é sempre permitido. É distinto do consenso geral (que escolhe qualquer valor proposto): no commit atômico um único voto "não" força o abort, e a decisão não pode ser "inventada" sem os votos.

**Commit em duas fases (2PC).** Um coordenador conduz dois passos.

1. *Preparar (votação):* o coordenador pergunta a cada participante se pode confirmar. O participante executa o trabalho, grava de forma durável tudo o que precisa para confirmar ou desfazer mesmo após reinício, mantém seus bloqueios e responde sim ou não. Responder "sim" é uma **promessa irrevogável**: a partir daí o participante perdeu o direito de abortar sozinho.
2. *Decidir:* se todos votaram sim, o coordenador grava a decisão "commit" de forma durável (esse é o **ponto sem retorno**) e a envia; caso contrário decide "abort". Cada participante aplica a decisão, libera bloqueios e confirma o recebimento.

**Estado de dúvida (in-doubt).** Intervalo em que o participante já votou sim e ainda não conhece a decisão. Nesse intervalo ele não pode confirmar (talvez a decisão seja abort) nem abortar (talvez seja commit) e precisa **manter bloqueios** sobre os dados da transação. Todo o custo operacional do 2PC vem dessa janela.

**Bloqueio.** Se o coordenador falha após coletar os votos e antes de entregar a decisão a algum participante, os participantes em dúvida só podem esperar a recuperação do coordenador: nem outro participante nem uma consulta mútua resolvem o caso quando nenhum deles viu a decisão (a decisão existe só no log do coordenador). Enquanto isso, transações que conflitam com os dados bloqueados também param. Por isso o 2PC é um protocolo **bloqueante**: preserva segurança (atomicidade) sacrificando vivacidade (progresso) sob falha do coordenador.

**Recuperação.** Depende de logs duráveis:

- Participante grava "preparado" antes de responder sim; no reinício, se encontra "preparado" sem decisão, volta ao estado de dúvida e consulta o coordenador (ou outros participantes que possam conhecer a decisão). Se não encontra "preparado", pode abortar sozinho.
- Coordenador grava a decisão antes de enviá-la; no reinício, reenvia a decisão registrada aos participantes que não confirmaram. Se não há decisão registrada, a política padrão (*presumed abort*) é tratar como abort, o que dispensa registrar aborts e reduz escritas e mensagens.
- Participantes que perguntam por uma transação desconhecida recebem "abort" sob *presumed abort*. "Desconhecida" significa sem registro no log **e** sem votação em curso: enquanto o coordenador ainda pode decidir commit, a resposta é "sem decisão" e o participante continua em dúvida.

**Variantes e alternativas.**

- *Commit em três fases (3PC):* adiciona um estado intermediário "pré-commit" entre votação e commit, de modo que nenhum participante confirma antes de todos saberem que a decisão será commit. Com isso, em caso de falha do coordenador, os participantes restantes conseguem eleger substituto e concluir sem esperar. A segurança, porém, **exige atrasos de rede e tempos de resposta limitados** (modelo síncrono) e ausência de partições; sob atrasos ilimitados, pausas de processo ou partições, pode violar atomicidade. Custa mais rodadas. Por isso é referência teórica, quase nunca usado.
- *Commit sobre consenso:* o estado da decisão (e de cada voto) é replicado por um protocolo de consenso em vez de ficar em um único coordenador. Uma formulação executa **uma instância de consenso por participante** para registrar o voto dele; um conjunto de aceitadores tolerando F falhas torna a decisão recuperável por qualquer substituto. O resultado é não bloqueante enquanto houver maioria viva. O 2PC é o caso degenerado que tolera zero falhas. Ver [consenso e máquina de estados replicada](./12-consenso-e-maquina-de-estados-replicada.md).
- *Participantes replicados + 2PC:* cada participante é um grupo replicado por consenso; o coordenador também. A falha de **uma máquina** deixa de bloquear a transação, porque o papel falho é assumido por outra réplica com o mesmo log. O 2PC continua existindo e continua custando duas rodadas entre grupos e bloqueios mantidos durante elas; só a disponibilidade melhora. Perda de maioria de um grupo ainda bloqueia.
- *Execução determinística:* abandona a premissa de que cada participante pode vetar por motivos arbitrários. Uma camada de sequenciamento fixa uma ordem global de entradas de transação (em lotes por época); todos os participantes executam as transações na mesma ordem, com bloqueio determinístico, e a decisão de cada transação passa a ser função só dos dados e do código. Falhas de máquina não causam abort: o nó reinicia e reexecuta a partir da entrada replicada. Sem veto no fim, não há segunda fase. Restrições: a transação precisa declarar (ou ter descoberta antes) seu conjunto de leitura e escrita; acessos dependentes de dados (por exemplo, via índice secundário) exigem uma consulta de reconhecimento seguida de reexecução se o conjunto mudou; e a latência inclui o intervalo do lote.

**Transações distribuídas heterogêneas.** Atomicidade entre recursos de naturezas distintas (um banco relacional, um broker de mensagens, outro banco de fornecedor diferente) coordenada por um gerenciador de transações externo, usando uma interface padronizada de preparar/confirmar. Características: o gerenciador é o coordenador e o ponto único de falha; o recurso só vai ao estado de dúvida se implementar de verdade o "preparar" durável; o menor denominador comum das capacidades limita o conjunto (por exemplo, nem todo recurso suporta isso); a recuperação depende de logs do coordenador que precisam sobreviver à máquina; transações em dúvida órfãs prendem bloqueios até intervenção manual; os recursos precisam aceitar bloqueios longos. São frágeis (disponibilidade do conjunto é o produto das disponibilidades) e caras (forçar escritas em log, rodadas extras, bloqueios retidos), e acoplam implantação, versões e ciclo de vida dos componentes.

**Transações particionadas e geodistribuídas.** Sistemas que expõem transações entre partições combinam três mecanismos: (1) controle de concorrência dentro de cada partição (bloqueio em duas fases ou controle por versões); (2) commit atômico entre partições (2PC sobre grupos replicados) ou ordem determinística; (3) uma ordem de serialização global, tipicamente por **carimbos de tempo** de commit. Com relógios de incerteza limitada e conhecida, o coordenador escolhe o carimbo de commit e **espera a incerteza passar** antes de tornar a transação visível (commit wait); isso dá consistência externa (se T1 termina antes de T2 começar, o carimbo de T1 é menor). Leituras somente-leitura podem usar um carimbo escolhido pelo sistema e ler versões antigas sem bloqueios, sem atrapalhar escritas. Ver [relógios físicos e incerteza de tempo](./02-relogios-fisicos-e-incerteza-de-tempo.md). O custo permanece: latência de ao menos uma rodada de consenso por partição mais uma rodada de commit entre partições, bloqueios retidos durante elas e, em implantação multirregião, o tempo de ida e volta entre regiões entra na latência de cada escrita.

**Custo de escala.** Se cada transação toca em média k partições, a capacidade útil do sistema tende a (soma da capacidade dos nós) / k: com k = 2, dois nós rendem o mesmo que um. Perto da saturação, duas transações que disputam duas partições podem cada uma segurar uma e falhar, de modo que adicionar partições pode **reduzir** vazão útil. Atomicidade entre partições é, na prática, o oposto de escalar por partição.

**Limitar a transação a uma unidade de consistência.** Alternativa de projeto: definir **entidades** (agregados) com chave única, cada uma inteira em uma só partição, e aceitar transações atômicas apenas **dentro** de uma entidade. Entre entidades, a coordenação passa a ser por mensagens endereçadas à chave, entrega ao-menos-uma-vez, processamento idempotente e estado por relação (atividade) para tratar duplicatas, reordenação e negociação tentativa. A razão estrutural: duas entidades só podem ser alteradas atomicamente se uma chave única as unifica, e então já é uma entidade. A colocação física é decisão da camada inferior e muda com repartição; um teste que "funciona" porque duas chaves vizinhas caíram na mesma máquina quebra quando os dados migram. Ver [saga](./15-saga.md), [outbox](./14-escrita-dupla-e-outbox.md) e [reserva, reconciliação e invariantes entre serviços](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md).

Fora de escopo aqui: níveis de isolamento e transações locais ([banco-de-dados/12](../banco-de-dados/12-transacoes-e-niveis-de-isolamento.md)), particionamento e sharding como técnica de banco ([banco-de-dados/18](../banco-de-dados/18-sharding.md)), e os mecanismos de saga e outbox (tópicos próprios acima).

## Regras

1. **DEVE** tratar "preparar" como promessa durável: gravar em armazenamento estável, com a escrita forçada, antes de responder sim. Porque: se o participante esquecer o voto após reinício, a atomicidade se perde.
2. **DEVE** gravar de forma durável a decisão do coordenador antes de enviá-la a qualquer participante. Porque: esse registro é o ponto sem retorno; sem ele, após falha o coordenador pode decidir de modo diferente do que um participante já aplicou.
3. **DEVE** implementar recuperação de ambos os lados: coordenador reenvia decisões não confirmadas; participante em dúvida reconsulta periodicamente. Porque: sem isso, bloqueios ficam presos para sempre após uma falha.
4. **DEVE** tornar a aplicação da decisão (commit ou abort) idempotente no participante. Porque: decisões são reenviadas na recuperação e chegam duplicadas.
5. **DEVE** definir tempo máximo e política para a fase de preparação (voto "não" por tempo esgotado do lado do coordenador antes de decidir). Porque: antes da decisão o coordenador pode abortar livremente; esperar sem limite mantém bloqueios sem ganho.
6. **DEVE** impedir que um participante que votou sim aborte ou libere bloqueios por conta própria por tempo esgotado, salvo resolução heurística explícita, auditada e tratada como incidente. Porque: decisão heurística pode produzir resultado divergente (parte commit, parte abort) e exige reconciliação manual.
7. **DEVE** expor transações em dúvida há mais que um limite (idade, bloqueios retidos) como métrica e alerta. Porque: transação órfã em dúvida é a causa típica de travamento em produção.
8. **DEVE** manter bloqueios e fazer trabalho dentro da janela de preparação o mínimo possível: validar, reservar e só então preparar; não chamar serviços externos entre preparar e decidir. Porque: a janela de dúvida multiplica a contenção.
9. **DEVE** usar o mesmo identificador de transação em todos os participantes e em todos os logs. Porque: recuperação e diagnóstico dependem de correlacionar o estado de cada participante.
10. **DEVERIA** colocar dados que mudam juntos na mesma partição (chave de partição escolhida pelo agregado transacional). Porque: transforma transações distribuídas em locais e elimina a rodada de commit.
11. **DEVERIA** preferir transação local por entidade com mensagens idempotentes e invariantes protegidos por reserva ou reconciliação quando a escala ou o número de serviços for grande. Porque: disponibilidade e vazão não degradam com o número de participantes.
12. **DEVERIA**, quando a atomicidade entre partições for requisito real, usar commit atômico sobre grupos replicados (ou execução determinística) em vez de um coordenador único não replicado. Porque: remove o ponto único de bloqueio por falha de máquina.
13. **DEVERIA** aplicar a otimização de participantes somente-leitura (que votam sem preparar e saem do protocolo) e de aborto presumido, este só para transação sem registro e sem votação em curso no coordenador. Porque: reduz escritas forçadas e mensagens sem alterar garantias; presumir aborto durante a votação deixa um participante abortar e outro confirmar.
14. **DEVERIA** declarar, em transações determinísticas, o conjunto de chaves lido e escrito, e reexecutar quando acessos dependentes de dados mudarem o conjunto. Porque: o escalonamento determinístico só funciona com conjuntos conhecidos de antemão.
15. **EVITAR** transação distribuída entre recursos heterogêneos (banco + broker + outro serviço) como mecanismo padrão de integração. Porque: acopla disponibilidade, exige suporte de preparar em todos, tem coordenador frágil e recuperação manual; use [outbox](./14-escrita-dupla-e-outbox.md) ou [saga](./15-saga.md).
16. **EVITAR** 3PC como solução de não bloqueio em redes reais. Porque: depende de atraso limitado e sem partições; use commit sobre consenso.
17. **EVITAR** transações que envolvem muitas partições ou muitos serviços (k alto). Porque: vazão cai com 1/k e a probabilidade de falha ou contenção cresce com o número de participantes.
18. **EVITAR** depender de que duas chaves distintas estejam no mesmo local físico. Porque: a repartição futura quebra a atomicidade silenciosamente.
19. **EVITAR** bloqueios longos retidos por transações distribuídas, inclusive cursor ou sessão aberta entre preparar e decidir. Porque: o estado de dúvida já é longo o bastante; qualquer atraso adicional é repassado a todas as transações conflitantes.
20. **EVITAR** atomicidade entre partições sem testar falha do coordenador entre votação e decisão. Porque: é exatamente o caso em que o protocolo bloqueia ou diverge, e quase nunca ocorre em testes felizes.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Os dados que mudam juntos cabem em uma única partição ou entidade | Transação local; escolha a chave de partição pelo agregado | Passe às linhas abaixo |
| O invariante entre entidades pode ser relaxado ou protegido por reserva/compensação | [Saga](./15-saga.md), [reserva e reconciliação](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md), mensagens idempotentes | Passe à linha seguinte |
| Efeito colateral externo (mensagem, evento) acompanha mudança local | [Outbox](./14-escrita-dupla-e-outbox.md): grave evento na mesma transação local | Passe à linha seguinte |
| Atomicidade entre partições é requisito real, todas sob o mesmo sistema de armazenamento | Use o suporte nativo (2PC sobre grupos replicados, ou execução determinística); mantenha k baixo | Passe à linha seguinte |
| Atomicidade entre recursos heterogêneos é inevitável (legado, regulação) | 2PC com gerenciador externo replicado, transações curtas, monitoração de dúvida e procedimento manual de resolução | Redesenhe a fronteira |
| Cargas de leitura intensiva entre partições | Leituras somente-leitura em versão (carimbo) sem bloqueios | Aceite leitura em dúvida com limites de obsolescência |
| Transações são conhecidas de antemão, de conjuntos de acesso previsíveis, e a latência de lote é aceitável | Execução determinística com sequenciador (evita 2PC) | 2PC sobre grupos replicados |
| Falha do coordenador não pode bloquear dados | Commit sobre consenso ou coordenador replicado | Aceitar bloqueio com recuperação manual documentada |
| Rede de atraso ilimitado (WAN, nuvem) | Nunca 3PC; consenso | — |
| Multirregião com consistência externa | Relógios com incerteza limitada e espera de commit; aceite latência de escrita ≥ ida e volta entre regiões | Particionar por região (afinidade) e evitar escritas entre regiões |

> Nota (posição minoritária): parte da comunidade (autores dos sistemas geodistribuídos com 2PC sobre consenso) defende oferecer transações gerais por padrão e deixar o programador tratar gargalos por contenção quando surgirem, em vez de proibi-las e forçar todo mundo a contornar a ausência com código frágil de aplicação. A posição dominante em arquitetura de grande escala é a inversa: limitar a atomicidade à entidade e coordenar o resto por mensagens idempotentes. Adote a dominante por padrão e a minoritária quando o produto exigir invariantes fortes entre dados já colocalizados no mesmo sistema.

> Nota (posição minoritária 2): os defensores do determinismo sustentam que o 2PC é desnecessário se se eliminarem os abortos causados por falhas do sistema e por deadlocks; o custo é perder transações interativas e exigir conjuntos de acesso conhecidos. Em sistemas comuns de mercado, o 2PC continua a opção disponível.

## Checklist

**Ao planejar**

- [ ] Listei os invariantes que realmente exigem atomicidade e para cada um verifiquei se os dados cabem em uma só entidade/partição.
- [ ] Defini a chave de partição pelo agregado transacional e documentei quais pares de entidades NÃO são atômicos.
- [ ] Para cada operação multi-entidade, escolhi explicitamente: saga, reserva, outbox ou transação distribuída, e registrei por quê.
- [ ] Se há transação distribuída: contei os participantes (k), medi latência e contenção esperadas e descrevi o que acontece quando o coordenador cai.
- [ ] O coordenador é replicado e seu log é durável fora da máquina que falha.
- [ ] Todos os participantes suportam preparar durável e aplicação idempotente da decisão.
- [ ] Defini tempos limite, política de aborto presumido e procedimento para transações em dúvida.
- [ ] Defini quem pode tomar decisão heurística, como é auditada e como reconciliar divergências.
- [ ] Em multirregião, defini o orçamento de latência de escrita e a afinidade de dados por região.

**Ao revisar**

- [ ] Nenhum voto "sim" é enviado antes da escrita durável do preparado.
- [ ] A decisão do coordenador é gravada antes de ser enviada.
- [ ] Consulta que chega durante a votação recebe "sem decisão", nunca "abort".
- [ ] Decisão contrária à já aplicada gera alerta, nunca confirmação.
- [ ] Reenvio de decisão e reconsulta de participante em dúvida existem e são idempotentes.
- [ ] Nenhuma chamada externa lenta ocorre entre preparar e decidir.
- [ ] Há métrica e alerta de transações em dúvida e bloqueios retidos por idade.
- [ ] Existe teste de falha do coordenador entre votação e decisão, e de falha de participante após votar sim.
- [ ] Nenhum código assume que duas chaves diferentes estão na mesma partição.
- [ ] Transação distribuída entre recursos heterogêneos tem justificativa escrita e plano de saída.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Transação distribuída envolvendo banco, broker e serviço externo para "garantir consistência" | Outbox na transação local mais consumidor idempotente, ou saga |
| Bloqueios presos horas após queda de um serviço; operadores liberam à mão | Coordenador replicado, recuperação automática, alerta de dúvida; reduzir janela de preparação |
| Participante aborta sozinho por timeout depois de votar sim | Proibir; só decisão heurística auditada, com reconciliação |
| Coordenador envia commit antes de gravar a decisão | Gravar e forçar o log antes do primeiro envio |
| Vazão cai ao adicionar partições | Reduzir k: recolocar dados, mudar chave de partição, remover transações multi-partição |
| Teste de atomicidade entre dois registros passa em desenvolvimento e falha após migração de dados | Não depender de colocalização; transação só dentro da entidade ou protocolo de commit entre partições |
| 3PC adotado "para não bloquear" em rede de nuvem | Commit sobre consenso |
| Chamada HTTP lenta dentro de transação com bloqueios e commit em duas fases | Mover trabalho externo para antes de preparar ou depois do commit (outbox) |
| Índice secundário global atualizado na mesma transação, causando transações de muitas partições | Índice assíncrono e tolerante a atraso, ou índice local com consulta em todas as partições |
| Duas transações disputam as mesmas duas partições e falham juntas sob carga | Ordem global de aquisição, escalonamento determinístico, ou reduzir contenção por redesenho de hotspot |
| Só se testa o caminho feliz de 2PC | Injeção de falha: coordenador após votação, participante após voto, perda e duplicação de mensagens |
| Leituras de relatório adquirem bloqueios em várias partições | Leitura somente-leitura por versão/carimbo |

## Exemplo agnóstico

Dois exemplos em pseudocódigo neutro.

**1. 2PC com recuperação (visão de coordenador e participante).**

```
// Coordenador
ativas = conjunto em memória                    // transações em votação; some se o processo cair

funcao coordenar(tx, participantes):
    ativas.incluir(tx.id)                       // antes do primeiro "preparar"
    para p em participantes (em paralelo, com limite de tempo T):
        voto[p] = p.preparar(tx.id)             // estourou o tempo -> "nao"
    se todos(voto == "sim"):
        log.gravar_forcado(tx.id, "COMMIT", participantes)   // ponto sem retorno
        decisao = "COMMIT"
    senao:
        decisao = "ABORT"                       // aborto presumido: nao precisa gravar
    ativas.remover(tx.id)                       // so depois de gravar o COMMIT
    entregar(tx.id, decisao, participantes)

funcao entregar(id, decisao, participantes):
    para p em participantes:
        repetir com recuo p.decidir(id, decisao) ate ACK ou DIVERGENCIA
        se DIVERGENCIA: alertar e tratar como incidente      // nunca conta como ACK
    // o registro de COMMIT so pode ser descartado depois do ACK de todos

funcao ao_receber_consulta(id):                 // participante em duvida pergunta
    se id em ativas: retornar "SEM_DECISAO"     // checar ANTES do log: na ordem inversa, o COMMIT
    d = log.buscar(id)                          // pode ser gravado entre as duas checagens
    retornar d ou "ABORT"                       // sem votacao e sem registro => aborto presumido

funcao recuperar_coordenador():                 // votacao interrompida nunca e retomada
    para cada tx com "COMMIT" e sem todos os ACKs:
        entregar(tx.id, "COMMIT", participantes registrados)

// Participante: as funcoes sobre o mesmo id executam uma por vez
funcao preparar(id):
    se ja ha registro de id: retornar "nao" se ABORT, senao "sim"   // pedido repetido ou atrasado
    se nao consegue concluir: gravar_forcado(id, "ABORT"); retornar "nao"
    gravar_forcado(id, "PREPARADO", desfazer, refazer)
    manter_bloqueios(id)
    retornar "sim"                              // promessa irrevogavel

funcao decidir(id, d):                          // idempotente
    atual = registro(id)
    se atual == d: retornar ACK                 // decisao repetida
    se atual e a decisao contraria, ou (d == "COMMIT" e atual != "PREPARADO"):
        alertar; retornar DIVERGENCIA
    em uma so transacao local, com escrita forcada:
        se atual == "PREPARADO": aplicar(d)
        gravar(id, d)                           // sem "PREPARADO", o ABORT barra um preparar atrasado
    liberar_bloqueios(id); retornar ACK

funcao resolver_duvidas():                      // ao reiniciar e periodicamente
    para cada id em "PREPARADO" ha mais que o limite:
        d = coordenador.consultar(id)
        se d em {"COMMIT", "ABORT"}: decidir(id, d)
        senao: manter bloqueios e repetir com recuo          // sem resposta ou SEM_DECISAO
```

**2. Limitar a transação à entidade (sem commit distribuído).**

```
// Entidades: Conta(id) e Pedido(id), em partições possivelmente distintas.
// Em vez de uma transação atômica Conta+Pedido:

transacao_local em Pedido(pedido_id):
    se pedido.estado != "NOVO": retornar            // idempotência
    pedido.estado = "AGUARDA_PAGAMENTO"
    outbox.inserir({ para: Conta(conta_id), tipo: "RESERVAR", chave: pedido_id, valor })

// consumidor, endereçado pela chave da entidade, entrega ao-menos-uma-vez
ao_receber(msg RESERVAR):
    transacao_local em Conta(conta_id):
        se msg.chave ja em conta.atividades: reenviar resposta anterior; retornar
        se conta.saldo >= msg.valor:
            conta.saldo -= msg.valor; conta.atividades[msg.chave] = "RESERVADO"
        senao: conta.atividades[msg.chave] = "RECUSADO"
        outbox.inserir({ para: Pedido(pedido_id), tipo: conta.atividades[msg.chave] })
```

No exemplo 1, os dois casos que mais enganam: a consulta de quem votou sim e reiniciou enquanto outro ainda vota recebe "SEM_DECISAO", e o participante segue em dúvida; a queda do coordenador antes de gravar COMMIT esvazia `ativas`, e a mesma consulta passa a receber "ABORT", o que é seguro porque aquela votação não será retomada.

No exemplo 2, a invariante "saldo nunca negativo" fica dentro de uma entidade; a relação entre as duas é conduzida por mensagens idempotentes, sem janela de dúvida entre serviços.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 9 (Consistência e Consenso: commit atômico e transações distribuídas) — https://dataintensive.net/ — embasa: enquadramento do commit atômico como problema de acordo, 2PC, transações distribuídas heterogêneas e commit sobre consenso (página oficial da obra aberta; conteúdo do capítulo não aberto: citado por conhecimento consolidado, e as regras correspondentes estão confirmadas nas fontes abertas abaixo: Wikipedia sobre 2PC, post de Abadi, post de Brooker).

**Artigos/papers**

- Jim Gray e Leslie Lamport, *Consensus on Transaction Commit* — https://www.microsoft.com/en-us/research/publication/consensus-on-transaction-commit/ — embasa: commit atômico sobre consenso, uma instância por participante, 2PC como caso que tolera zero falhas, não bloqueio.
- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion* — https://www.ics.uci.edu/~cs223/papers/cidr07p15.pdf — embasa: entidade como escopo de serializabilidade, atomicidade só dentro da entidade, mensagens ao-menos-uma-vez com idempotência e atividades, risco de depender de colocalização.
- James C. Corbett et al., *Spanner: Google's Globally-Distributed Database* — https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf — embasa: 2PC sobre grupos replicados por consenso, bloqueio em duas fases por partição, carimbos de commit com relógio de incerteza limitada e espera de commit, leituras somente-leitura sem bloqueios; posição de que transações gerais devem ser oferecidas e gargalos tratados depois.
- Alexander Thomson et al., *Calvin: Fast Distributed Transactions for Partitioned Database Systems* — https://cs.yale.edu/homes/thomson/publications/calvin-sigmod12.pdf — embasa: sequenciamento global em épocas, replicação de entradas, bloqueio determinístico, eliminação do 2PC, predição otimista de conjunto de bloqueios com consulta de reconhecimento.

**Blogs**

- Daniel Abadi, *It's Time to Move on from Two Phase Commit* (DBMS Musings) — http://dbmsmusings.blogspot.com/2019/01/its-time-to-move-on-from-two-phase.html — embasa: bloqueio por falha do coordenador, latência e contenção por bloqueios retidos, causa raiz (aborto por falha do sistema), alternativa determinística.
- Marc Brooker, *Atomic Commitment: The Unscalability Protocol* — https://brooker.co.za/blog/2022/10/04/commitment.html — embasa: capacidade proporcional a 1/k partições por transação, queda de goodput sob contenção, mais partições podendo piorar o desempenho.

**Sites/guias de referência**

- Wikipedia, *Two-phase commit protocol* — https://en.wikipedia.org/wiki/Two-phase_commit_protocol — embasa: fases, logs forçados, comportamento em falha do coordenador, bloqueio, aborto presumido.
- Wikipedia, *Three-phase commit protocol* — https://en.wikipedia.org/wiki/Three-phase_commit_protocol — embasa: estado de pré-commit, pressuposto de atrasos limitados, garantia de atomicidade perdida sob atrasos ilimitados, três ou mais rodadas.
- Jepsen, *Consistency Models* — https://jepsen.io/consistency — embasa: definição de serialização (execução equivalente a uma ordem total) usada como critério de correção para transações.
