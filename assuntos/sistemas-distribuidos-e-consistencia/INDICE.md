---
assunto: "sistemas-distribuidos-e-consistencia"
resumo: "Como raciocinar e escolher garantias de consistência em sistemas com estado em vários nós ou serviços: modelos de falha, tempo e causalidade, CAP e modelos de consistência, replicação e quóruns, consenso, transações distribuídas, sagas, outbox, idempotência, CRDTs, offline e multi-região."
quando_ler: "Ao replicar dados, dividir uma transação entre serviços, escolher o nível de consistência de uma operação, resolver conflitos de escrita, ordenar eventos, projetar sincronização offline ou multi-região, ou avaliar o que um componente promete (exactly-once, linearizável, CP/AP)."
---

# Sistemas distribuídos e consistência: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist, antipadrões e exemplo em pseudocódigo.

## Regras-núcleo

1. DEVE declarar por escrito o modelo de sistema (enlace, falha de nó, sincronia) e assumir assíncrono ou parcialmente síncrono como piso, porque "sem resposta" é estado desconhecido e a safety não pode depender de um timeout ter acertado. Ver [01](./01-modelos-de-sistema-e-limites-teoricos.md).
2. DEVE usar relógio monotônico para durações e nunca ordenar escritas entre nós por carimbo de relógio de parede quando perda é inaceitável, porque relógio adiantado descarta escrita legítima em silêncio e a segurança não pode depender de expiração por relógio. Ver [02](./02-relogios-fisicos-e-incerteza-de-tempo.md).
3. DEVE detectar concorrência por vetor de versão (preferir com pontos) e não por tempo físico; Lamport e HLC só dão a → b implica ts(a) < ts(b), porque só o vetor distingue ordem de concorrência. Ver [03](./03-relogios-logicos-e-causalidade.md).
4. DEVE partir de ordem por entidade e atribuir a versão no serializador da entidade, na mesma transação do estado; ordem total global exige log replicado por consenso e custa disponibilidade, porque o consumidor idempotente precisa distinguir duplicata, aplicável e lacuna. Ver [04](./04-ordenacao-de-eventos-e-difusao.md).
5. DEVE decidir consistência por operação e invariante, não rotular o sistema como CP ou AP; sem partição a escolha real é latência versus consistência (PACELC), porque a garantia depende da operação e da configuração. Ver [05](./05-cap-e-pacelc.md), [06](./06-modelos-de-consistencia.md).
6. DEVE escolher o modelo mais fraco que preserva a invariante de negócio; unicidade, trava e eleição de líder exigem linearizabilidade por chave, porque linearizável não é serializável e só o estrito implica os dois. Ver [06](./06-modelos-de-consistencia.md), [23](./23-escolha-de-garantias-e-antipadroes.md).
7. DEVE declarar limite de defasagem por dado (tempo e versões), medir a janela de inconsistência e dar garantias de sessão por token de versão, tratando afinidade como otimização, porque "eventual" sem número não é testável. Ver [07](./07-consistencia-eventual-na-pratica.md), [08](./08-garantias-de-sessao.md).
8. DEVE lembrar que R + W > N dá interseção, não linearizabilidade, e calcular a tolerância por operação e por domínio de falha com N ímpar ou testemunha, porque escrita parcial, concorrência e leitura que retrocede continuam possíveis. Ver [09](./09-quoruns.md).
9. DEVERIA evitar conflito por desenho (dono único de escrita por item); se houver multi-líder ou sem líder, fundir por função determinística, comutativa e idempotente e tratar remoção como escrita com lápide, porque última-escrita-vence perde dados silenciosamente. Ver [10](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md), [19](./19-crdts.md).
10. DEVE usar consenso só para ordem total, unicidade ou exclusividade, com maioria estrita em N ímpar, mandato monotônico e commit só de entradas do mandato corrente; para membros e configuração, delegar a um serviço de coordenação, porque consenso é caro e tem corretude sutil. Ver [12](./12-consenso-e-maquina-de-estados-replicada.md), [11](./11-protocolos-epidemicos-e-associacao-ao-grupo.md).
11. DEVE gravar o voto "preparado" e a decisão do coordenador de forma durável antes de responder ou enviar, e preferir transação local por entidade; EVITAR transação distribuída entre recursos heterogêneos e 3PC, porque o sim é promessa irrevogável e o 2PC bloqueia em dúvida. Ver [13](./13-commit-atomico-e-transacoes-distribuidas.md).
12. DEVE gravar estado e linha de outbox na mesma transação local, com id estável por mensagem e receptor idempotente, porque escrita dupla em dois sistemas sempre tem uma sequência de falha que diverge. Ver [14](./14-escrita-dupla-e-outbox.md).
13. DEVE modelar invariante entre serviços como processo: saga com passos compensáveis, pivô e reexecutáveis, reservas com prazo e dono único, reconciliação periódica e estado terminal "exige intervenção", porque não há atomicidade nem isolamento entre serviços. Ver [15](./15-saga.md), [16](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md).
14. DEVE classificar cada par (invariante, operação) como confluente ou não e coordenar só o intrinsecamente não confluente (unicidade de valor escolhido, limite com decremento), porque coordenação mínima, não zero, é o objetivo. Ver [17](./17-coordenacao-minima-e-monotonicidade.md).
15. DEVE tratar exactly-once como pelo menos uma vez mais deduplicação, com id gerado na origem e gravado com o efeito na mesma transação, e ler a promessa de um componente só dentro da fronteira que ele controla, porque a entrega única é impossível. Ver [18](./18-ilusao-do-exactly-once.md).
16. DEVE ler e escrever no armazenamento local em clientes offline, com fila de mutações durável, servidor revalidando cada mutação e remoção por lápide com retenção; em multi-região, classificar dado em global forte, regional, local ou convergente e fixar dono de escrita por registro, porque RTT inter-regional e RPO assíncrono são físicos. Ver [20](./20-sincronizacao-offline-e-local-first.md), [21](./21-consistencia-de-dados-entre-regioes.md).
17. DEVERIA validar protocolos críticos com especificação formal, simulação determinística e checagem de históricos, porque intuição e reputação não bastam, e testar o contrato de garantias com falha injetada. Ver [22](./22-metodos-formais-para-protocolos-distribuidos.md), [23](./23-escolha-de-garantias-e-antipadroes.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Modelos de sistema e limites teóricos](./01-modelos-de-sistema-e-limites-teoricos.md) | Eixos do modelo, safety e liveness, falácias, dois generais, bizantinos, FLP, detectores | Antes de escolher qualquer protocolo; ao avaliar premissas de timeout e falha |
| 02 | [Relógios físicos e incerteza de tempo](./02-relogios-fisicos-e-incerteza-de-tempo.md) | Deriva, sincronização, segundos intercalares, monotônico, intervalos de incerteza, pausas | Usar timestamp, expiração, lease ou ordenar por tempo |
| 03 | [Relógios lógicos e causalidade](./03-relogios-logicos-e-causalidade.md) | Aconteceu-antes, Lamport, vetores, vetor de versão, HLC, cortes e snapshots | Detectar concorrência, versionar réplicas, ler snapshot consistente |
| 04 | [Ordenação de eventos e difusão](./04-ordenacao-de-eventos-e-difusao.md) | FIFO, causal, total, difusão confiável, log, versão por entidade, reordenação no receptor | Consumir eventos, projetar log compartilhado, decidir nível de ordem |
| 05 | [CAP e PACELC](./05-cap-e-pacelc.md) | Enunciado formal, equívocos, PACELC, ciclo de Brewer, política por operação | Discutir disponibilidade vs consistência, projetar modo de partição |
| 06 | [Modelos de consistência](./06-modelos-de-consistencia.md) | Hierarquia, linearizável vs serializável, disponibilidade sob partição, leitura de promessas | Escolher ou auditar o modelo de um componente |
| 07 | [Consistência eventual na prática](./07-consistencia-eventual-na-pratica.md) | Janela de inconsistência, k e t, mecanismos de convergência, BASE, impacto no produto | Aceitar réplica atrasada, medir defasagem, desenhar estados intermediários |
| 08 | [Garantias de sessão](./08-garantias-de-sessao.md) | Ler as próprias escritas, leituras monotônicas, tokens de versão, multi-dispositivo | Usuário não vê a própria escrita; leitura em réplica |
| 09 | [Quóruns](./09-quoruns.md) | R/W/N, maioria, ponderado, flexível, frouxo, cauda, domínios de falha | Definir quantas réplicas confirmam; distribuir réplicas |
| 10 | [Conflitos em replicação multi-líder e sem líder](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md) | Dono único, vetor com pontos, fusão, lápides, topologias | Escrita em vários pontos, resolução de conflito |
| 11 | [Protocolos epidêmicos e associação ao grupo](./11-protocolos-epidemicos-e-associacao-ao-grupo.md) | Gossip, sondagem com suspeita, visão acordada, reconfiguração, cérebro dividido | Disseminar estado, manter lista de membros |
| 12 | [Consenso e máquina de estados replicada](./12-consenso-e-maquina-de-estados-replicada.md) | Paxos, Raft, mandato, commit, leitura linearizável, reconfiguração, snapshots | Eleição de líder, log replicado, decidir se consenso é necessário |
| 13 | [Commit atômico e transações distribuídas](./13-commit-atomico-e-transacoes-distribuidas.md) | 2PC, 3PC, commit sobre consenso, execução determinística, custo de escala | Transação entre partições ou recursos |
| 14 | [Escrita dupla e outbox](./14-escrita-dupla-e-outbox.md) | Falhas da escrita dupla, outbox, varredura e log, inbox, operação | Gravar no banco e publicar mensagem |
| 15 | [Saga](./15-saga.md) | Compensação, pivô, anomalias e contramedidas, falha de compensação | Fluxo de negócio em vários serviços |
| 16 | [Reserva, reconciliação e invariantes entre serviços](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md) | Reserva com prazo, escrow, desculpas, reconciliação, livro-razão, dono único | Estoque, saldo, cota entre serviços |
| 17 | [Coordenação mínima e monotonicidade](./17-coordenacao-minima-e-monotonicidade.md) | CALM, I-confluência, reformulação de invariantes | Decidir se uma invariante exige coordenação |
| 18 | [A ilusão do exactly-once](./18-ilusao-do-exactly-once.md) | Entrega, processamento e efeito, id de operação, janela de deduplicação, zumbis | Avaliar promessa de exactly-once; evitar duplicidade |
| 19 | [CRDTs](./19-crdts.md) | Semirreticulado, variantes, catálogo de tipos, sequências, metadados, limites | Dados replicados sem conflito, edição colaborativa |
| 20 | [Sincronização offline e local-first](./20-sincronizacao-offline-e-local-first.md) | Fila de mutações, cursor, conflitos no cliente, schema, estados de UX | Aplicativo que funciona sem rede |
| 21 | [Consistência de dados entre regiões](./21-consistencia-de-dados-entre-regioes.md) | RTT, síncrono vs assíncrono, dono por registro, causal+, região isolada | Replicar entre regiões, definir RPO por classe de dado |
| 22 | [Métodos formais para protocolos distribuídos](./22-metodos-formais-para-protocolos-distribuidos.md) | Propriedades, modelo do ambiente, contraexemplos, simulação determinística, históricos | Protocolo novo ou crítico; investir em verificação |
| 23 | [Escolha de garantias e antipadrões](./23-escolha-de-garantias-e-antipadroes.md) | Escada de mecanismos, tabelas de decisão, contrato de garantias, antipadrões | Levantar invariantes por operação; revisar desenho |

## Ordem de leitura sugerida

- **Sistema novo com estado distribuído:** 01, 05, 06, 23, depois 07, 08 e 09 conforme a replicação escolhida.
- **Invariante entre serviços (estoque, saldo, pedido):** 23, 17, 14, 15, 16, 18.
- **Duplicidade ou perda de mensagens:** 14, 18, 04, 06.
- **Conflitos de escrita ou réplicas divergentes:** 03, 10, 19, 09.
- **Usuário vê dado velho ou "some" a própria escrita:** 07, 08, 21.
- **Eleição de líder, trava ou unicidade:** 12, 02, 09, 11.
- **Transação atravessando bancos ou partições:** 13, 15, 12, 17.
- **Aplicativo offline ou colaborativo:** 20, 19, 03, 10.
- **Crescimento para várias regiões:** 21, 05, 09, 12, 13.
- **Protocolo próprio ou incidente de corretude:** 01, 22, 06, 12.
- **Uso de timestamps, TTL ou lease:** 02, 03, 12.

## Bibliografia essencial

- Kleppmann, M. Designing Data-Intensive Applications, caps. 5, 8, 9, 12 (usado em quase todos os tópicos; texto em geral não aberto). https://dataintensive.net/
- Kleppmann, M. Notas do curso Concurrent and Distributed Systems. https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf
- Kleppmann, M. Please stop calling databases CP or AP. https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html
- Kleppmann, M. A critique of the CAP theorem. https://arxiv.org/abs/1509.05393
- Helland, P. Life beyond Distributed Transactions. https://www.cidrdb.org/cidr2007/papers/cidr07p15.pdf
- Helland, P. e Campbell, D. Building on Quicksand. https://arxiv.org/pdf/0909.1788
- Lamport, L. Time, Clocks, and the Ordering of Events. https://lamport.azurewebsites.net/pubs/time-clocks.pdf
- Lamport, L., Shostak, R. e Pease, M. The Byzantine Generals Problem. https://lamport.org/pubs/byz.pdf
- Kulkarni et al. Logical Physical Clocks (HLC). https://cse.buffalo.edu/tech-reports/2014-04.pdf
- Ongaro, D. e Ousterhout, J. In Search of an Understandable Consensus Algorithm (Raft). https://raft.github.io/raft.pdf
- Lamport, L. Paxos Made Simple. https://lamport.azurewebsites.net/pubs/paxos-simple.pdf
- DeCandia et al. Dynamo. https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf
- Corbett et al. Spanner. https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf
- Bailis et al. Coordination Avoidance in Database Systems (I-confluência). https://arxiv.org/pdf/1402.2237
- Hellerstein, J. e Alvaro, P. Keeping CALM. https://arxiv.org/pdf/1901.01930
- Bailis et al. Probabilistically Bounded Staleness. http://vldb.org/pvldb/vol5/p776_peterbailis_vldb2012.pdf
- Terry, D. Replicated Data Consistency Explained Through Baseball. https://www.microsoft.com/en-us/research/wp-content/uploads/2011/10/ConsistencyAndBaseballReport.pdf
- Shapiro et al. Verbete sobre CRDTs (Preguiça, Baquero, Shapiro). https://arxiv.org/pdf/1805.06358.pdf
- Saito, Y. e Shapiro, M. Optimistic Replication. https://pages.cs.wisc.edu/~remzi/Classes/739/Papers/saito-optimistic-05.pdf
- Abadi, D. Consistency Tradeoffs in Modern Distributed Database System Design (PACELC). https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf
- Herlihy, M. e Wing, J. Linearizability. https://cs.brown.edu/~mph/HerlihyW90/p463-herlihy.pdf
- Jepsen. Modelos de consistência. https://jepsen.io/consistency
- Richardson, C. Padrões de dados em microsserviços (outbox, saga). https://microservices.io/patterns/data/saga.html
