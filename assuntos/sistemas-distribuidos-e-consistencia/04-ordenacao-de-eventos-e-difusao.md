---
assunto: sistemas-distribuidos-e-consistencia
topico: ordenacao-de-eventos-e-difusao
resumo: Quanto de ordem um problema exige (FIFO, por chave, causal, total), o custo de cada nível, as abstrações de difusão e como o receptor trata eventos fora de ordem, lacunas e duplicatas.
quando_ler: ao decidir que garantia de ordem exigir de um canal de eventos, de um log ou de uma réplica, ou ao projetar um consumidor que reconstrói estado a partir de eventos.
relacionados: [sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, mensageria-e-processamento-assincrono, arquitetura-e-estilos]
---
# Ordenação de eventos e difusão confiável

## Conceitos

**Ordem é uma garantia que se compra, não uma propriedade que a rede dá.** A rede reordena, atrasa, duplica e perde mensagens; qualquer ordem observada no receptor foi construída por um protocolo (números de sequência, retenção em buffer, sequenciador ou acordo). Cada nível de ordem custa mais coordenação que o anterior. O trabalho de projeto é escolher o nível mais fraco que preserva as invariantes do problema.

**Níveis de ordem (do mais fraco ao mais forte).**

- **Sem ordem (melhor esforço):** mensagens chegam em qualquer ordem, podem se perder se o remetente falhar no meio do envio.
- **Ordem FIFO (por remetente):** se o mesmo remetente envia `m1` antes de `m2`, todo receptor entrega `m1` antes de `m2`. Receptores distintos podem intercalar remetentes diferentes de formas distintas.
- **Ordem por chave (por entidade):** FIFO generalizado: eventos da mesma chave (conta, pedido, documento) chegam em ordem, independentemente do remetente físico, desde que um único ponto serialize aquela chave. Eventos de chaves diferentes não têm ordem relativa definida.
- **Ordem causal:** se o envio de `m1` aconteceu antes do envio de `m2` (mesmo processo, ou `m2` foi enviado depois de o remetente entregar `m1`, ou por transitividade), todo receptor entrega `m1` antes de `m2`. Mensagens concorrentes podem ser entregues em ordens distintas. Causal equivale a FIFO mais ordem local (quem entregou `m1` e depois enviou `m2` impõe `m1` antes de `m2`). Detalhes de relógios e relação "aconteceu antes" em [03-relogios-logicos-e-causalidade](./03-relogios-logicos-e-causalidade.md).
- **Ordem total:** se um receptor entrega `m1` antes de `m2`, todos entregam `m1` antes de `m2`. A ordem exata é arbitrária, mas única. Ordem total sozinha não implica FIFO nem causal; a variante **FIFO-ordem total** combina as duas e é a forma usada na prática. Hierarquia: ordem total FIFO é estritamente mais forte que causal, que é mais forte que FIFO, que é mais forte que difusão confiável.

**Abstrações de difusão (difusão = enviar a um grupo).**

| Abstração | Propriedades |
|---|---|
| Melhor esforço | Se o remetente é correto, todos os corretos entregam. Remetente que cai no meio pode deixar parte do grupo sem a mensagem. |
| Confiável | Validade (remetente correto entrega a si), acordo (se um correto entrega, todos os corretos entregam), integridade (no máximo uma vez, e só se foi enviada). Sem ordem. |
| FIFO / causal | Confiável mais a ordem correspondente. |
| Ordem total (difusão atômica) | Confiável mais ordem total. Na forma uniforme, a ordem e o acordo valem também para processos que falham depois de entregar. |

**Acordo uniforme versus não uniforme.** Na versão uniforme, nenhum processo, mesmo defeituoso, entrega fora de ordem ou entrega algo que os corretos nunca entregarão. Na não uniforme, a restrição vale só para processos corretos. Um sequenciador que atribui número, entrega a si e cai antes de a mensagem sair viola o acordo uniforme sem violar o não uniforme. A versão não uniforme é mais barata; só é aceitável se o efeito externo do processo que falhou (resposta ao cliente, escrita em sistema externo) puder ser desfeito ou confirmado por maioria de réplicas.

**Construção em camadas.** Primeiro torna-se a difusão confiável (retransmitir; reenviar na primeira recepção, com custo O(n²) mensagens por difusão; ou disseminação epidêmica, probabilística e eficiente em grupos grandes). Depois impõe-se a ordem de entrega sobre a camada confiável, retendo mensagens recebidas até que as anteriores cheguem.

- **FIFO:** cada remetente numera suas mensagens (0, 1, 2…). O receptor mantém, por remetente, o próximo número esperado; entrega apenas a mensagem com esse número e retém as demais.
- **Causal:** cada mensagem leva um vetor com, por remetente, quantas mensagens o remetente já havia entregado. O receptor só entrega quando já entregou tudo que o vetor declara como dependência. Esse vetor conta mensagens entregues, e não eventos locais.
- **Ordem total, cinco famílias de algoritmos** (taxonomia de levantamento clássico): (1) **sequenciador fixo**: um processo atribui números e redistribui; simples e de baixa latência, mas ponto único de falha e gargalo; (2) **sequenciador móvel**: o papel circula, reduz a carga, mais complexo; (3) **baseada em privilégio**: um token circula e quem o detém numera e envia; exige conjunto de remetentes conhecido, ruim para grupos abertos; (4) **histórico de comunicação**: cada mensagem carrega um timestamp lógico e o receptor entrega em ordem de timestamp quando sabe que nada menor pode chegar (exige ouvir de todos os remetentes, e a queda de um para o grupo); (5) **acordo entre destinatários**: os destinatários concordam sobre a posição de cada mensagem (propostas de timestamp ou consenso). Nenhuma das variantes simples (sequenciador fixo, histórico de comunicação) tolera falha sem mecanismo extra de troca de líder ou de associação ao grupo.

**Equivalência entre difusão em ordem total e consenso.**

- De difusão total para consenso: cada proponente difunde seu valor; o primeiro valor entregue é o valor decidido.
- De consenso para difusão total: executa-se uma instância de consenso por posição (1ª, 2ª, 3ª mensagem entregue); os processos propõem mensagens para a próxima posição livre.
- Consequências: (a) difusão em ordem total tolerante a falhas herda todos os limites do consenso: não existe solução determinística e sempre terminante em modelo assíncrono com uma falha possível (impossibilidade FLP); na prática exige sincronia parcial, detector de falhas e quórum de maioria; (b) tolerar `f` falhas de parada exige `2f+1` réplicas; (c) durante partição, o lado sem maioria não entrega, ou seja, ordem total sacrifica disponibilidade (ver [05-cap-e-pacelc](./05-cap-e-pacelc.md)); (d) protocolos de log replicado baseados em líder implementam difusão FIFO-ordem total por construção, ver [12-consenso-e-maquina-de-estados-replicada](./12-consenso-e-maquina-de-estados-replicada.md).

**Log compartilhado.** Log é uma sequência de registros apenas de acréscimo, totalmente ordenada, onde cada registro tem um número de posição único e crescente. O número de posição funciona como relógio lógico desacoplado do tempo físico: a posição mais alta já aplicada por uma réplica descreve completamente seu estado. Duas réplicas determinísticas que partem do mesmo estado e aplicam o mesmo log na mesma ordem terminam no mesmo estado (replicação por máquina de estados). Log é a materialização de difusão em ordem total. No modelo primário-réplica, o líder serializa as confirmações e difunde o log de mudanças; isso é difusão total de registros de confirmação.

**Particionar o log troca ordem global por vazão.** Para escalar, o log é dividido em partições independentes, cada uma ordenada em si e replicada. A ordem total global se perde; resta ordem total dentro de cada partição. Isso funciona porque a ordem global quase nunca é exigida pelo problema: o que importa é a ordem de eventos que interagem (mesma entidade). Garantias específicas de brokers e filas estão em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).

**Números de sequência e versão por entidade.** Em vez de pedir ordem global ao transporte, o produtor carimba cada evento com uma versão monotônica da entidade (1, 2, 3…) atribuída por quem serializa as escritas daquela entidade (o dono do agregado, protegido por bloqueio otimista ou transação local). O consumidor usa a versão para detectar duplicata (versão já aplicada), lacuna (versão maior que a esperada) e reordenação (versão menor que a esperada ainda não aplicada). Isso troca difusão global por FIFO por chave, que é barato e escalável.

## Regras

1. **DEVE** definir explicitamente o nível de ordem exigido por cada fluxo (nenhum, FIFO, por chave, causal, total) e o escopo (por entidade, por grupo, global) antes de escolher transporte ou armazenamento. Porque: cada degrau acima custa latência, vazão e disponibilidade, e o transporte padrão quase nunca dá o que se presume.
2. **DEVE** partir de ordem por entidade (chave de particionamento = identificador da entidade cujas invariantes os eventos protegem) e só subir para causal ou total se houver invariante que cruze entidades e não possa ser tratada por reserva, compensação ou confluência. Porque: a ordem global raramente é necessária e é o que mais limita escala.
3. **DEVE** atribuir a posição ou versão do evento no ponto que serializa a entidade (mesma transação que grava o estado), nunca no consumidor nem por relógio físico. Porque: relógios físicos têm erro e empates; só o serializador sabe a ordem real.
4. **DEVE** tornar todo consumidor tolerante a duplicata: aplicar um evento duas vezes deve ter o mesmo efeito que uma (idempotência por identificador do evento ou por versão). Porque: retransmissão para tolerar perda produz duplicatas inevitavelmente; ver [18-ilusao-do-exactly-once](./18-ilusao-do-exactly-once.md).
5. **DEVE** tratar versão recebida menor ou igual à última aplicada como duplicata (descartar), igual a última+1 como aplicável, e maior que última+1 como lacuna (reter em buffer limitado, ou buscar o intervalo faltante na fonte). Porque: é o único mecanismo local que distingue duplicata, reordenação e perda.
6. **DEVE** limitar o buffer de reordenação (tamanho e tempo) e definir o que fazer ao estourar: reconsultar a fonte de verdade da entidade, ressincronizar o snapshot ou enviar para fila de análise. Porque: lacuna pode ser perda permanente; esperar para sempre bloqueia a entidade.
7. **DEVE** quando exigir ordem total tolerante a falhas, usar um serviço de log replicado por consenso (quórum de maioria) em vez de sequenciador de nó único. Porque: sequenciador único é ponto único de falha e a troca manual de líder é lenta e arriscada (dois líderes simultâneos violam a ordem total).
8. **DEVE** em sequenciador ou líder com troca automática, impedir que o líder antigo continue numerando (época/termo crescente validada pelos receptores ou por quórum). Porque: sem isso, partição produz dois sequenciadores e duas ordens divergentes (cérebro dividido).
9. **DEVERIA** entregar ao cliente o efeito de uma escrita só depois de ela ser entregue pelo próprio nó em ordem total, quando a consistência exigir leitura do que acabou de escrever. Porque: em difusão total o remetente não entrega a si imediatamente; o ciclo de ida e volta é parte da latência.
10. **DEVERIA** preferir operações comutativas e idempotentes quando a ordem entre eventos concorrentes é indiferente (somar, unir conjuntos, registrar o maior valor). Porque: elimina a necessidade de ordem para convergir; ver [17-coordenacao-minima-e-monotonicidade](./17-coordenacao-minima-e-monotonicidade.md).
11. **DEVERIA** usar ordem causal (e não total) quando o requisito é "ninguém vê resposta antes da pergunta" (comentário antes do post, remoção depois da inserção). Porque: causal não exige coordenação entre remetentes concorrentes e permanece disponível durante partições, com os vetores de dependência como custo.
12. **DEVERIA** carregar no evento os metadados de dependência que o consumidor precisa (identificador da entidade, versão, versão da entidade pai ou do evento causador) em vez de supor ordem do canal. Porque: permite reordenar no receptor e funciona mesmo se o canal mudar.
13. **EVITAR** ordem total global para tráfego que cabe em ordem por chave. Porque: serializa todo o sistema em um sequenciador ou em uma rodada de consenso por mensagem, limitando vazão ao de um nó e adicionando um ciclo de rede à latência.
14. **EVITAR** ordenar por timestamp de relógio físico de nós diferentes. Porque: desvio e salto de relógio inverte a ordem causal; só usar com intervalo de incerteza limitado, ver [02-relogios-fisicos-e-incerteza-de-tempo](./02-relogios-fisicos-e-incerteza-de-tempo.md).
15. **EVITAR** assumir que "o canal é FIFO" depois de retentativas, múltiplos produtores, particionamento ou reprocessamento. Porque: retentativa reordena a mensagem retentada em relação às seguintes; múltiplos produtores da mesma chave não têm ordem entre si sem serializador.
16. **EVITAR** deduplicar apenas por janela de tempo quando a perda de uma duplicata corrompe estado. Porque: duplicata atrasada além da janela é reaplicada; versão por entidade não expira.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Invariantes envolvem uma única entidade (saldo da conta, estado do pedido) | Ordem por chave: serializar escritas da entidade, versionar eventos, consumidor aplica em ordem de versão | Veja próximas linhas |
| Eventos precisam respeitar causa e efeito entre entidades, sem ordem entre concorrentes | Ordem causal: propagar dependências (versão do evento causador ou vetor) e reter até satisfeitas | Se há tolerância a anomalias raras, FIFO por chave com reconciliação |
| Todos os nós precisam ver exatamente a mesma sequência (réplicas de máquina de estados, unicidade global, eleição) | Difusão em ordem total por log replicado por consenso | Particionar por entidade e evitar o requisito global |
| Ordem total é exigida, mas o grupo é pequeno e falhas raras são toleráveis com intervenção | Sequenciador fixo com réplica passiva e troca controlada | Consenso para troca automática segura |
| Operações são comutativas, idempotentes e monotônicas | Sem ordem; receptor aplica na chegada | Ordem por chave |
| Consumidor recebe versão maior que a esperada | Reter em buffer limitado, pedir intervalo faltante, ressincronizar ao estourar | Se versão é contígua, aplicar |
| Consumidor recebe versão menor ou igual à aplicada | Descartar como duplicata (idempotente) | Aplicar e avançar a versão |
| Evento carrega estado completo da entidade (não delta) | Aplicar se versão maior que a atual, ignorar o resto (último vence) e tolerar lacunas | Evento delta: exigir sequência contígua |
| Precisa ler o que acabou de escrever em ordem total | Esperar a entrega da própria escrita no log antes de responder | Leitura do líder |
| Requisito de ordem total e disponibilidade durante partição | Impossível ao mesmo tempo no lado sem maioria; escolher qual relaxar | Relaxar para causal ou por chave com resolução de conflitos |

> Nota (posição minoritária): parte da literatura apresenta o log totalmente ordenado como o padrão unificador de integração. A posição dominante em projetos escaláveis é particionar esse log, abrindo mão da ordem global por ela ser mais rígida que o necessário; o próprio texto de referência do log admite isso. Outra nota: ordem total e linearizabilidade são relacionadas mas não equivalentes (difusão total garante uma ordem única de entrega, não que a leitura reflita a última escrita sem esperar a entrega); linearizabilidade de operação "comparar e trocar" é equivalente a consenso.

## Checklist
**Ao planejar**

- [ ] Para cada fluxo de eventos, está escrito o nível de ordem (nenhum, FIFO, por chave, causal, total) e o escopo.
- [ ] Existe justificativa por invariante para qualquer exigência acima de ordem por chave.
- [ ] A chave de particionamento coincide com a entidade cujas invariantes os eventos protegem.
- [ ] Quem atribui a versão da entidade está identificado, e a atribuição ocorre na mesma transação que grava o estado.
- [ ] O evento carrega identificador único, identificador da entidade e versão (ou dependências).
- [ ] Está definido o tamanho e o tempo máximos do buffer de reordenação e a ação ao estourar.
- [ ] Está definido o comportamento do consumidor em lacuna permanente (reconsulta, snapshot, fila de análise).
- [ ] Se há ordem total, está decidido: sequenciador replicado por consenso, tamanho do grupo, comportamento sem maioria.
- [ ] A troca de líder do sequenciador está protegida por época monotônica.

**Ao revisar**

- [ ] Nenhum código assume ordem do canal sem a garantia estar documentada para o cenário real (retentativa, reprocessamento, vários produtores).
- [ ] Todo consumidor é idempotente por identificador do evento ou por versão.
- [ ] Nenhuma ordenação depende de relógio físico de nós distintos.
- [ ] Reprocessamento do histórico (replay) produz o mesmo estado; a lógica de aplicação é determinística.
- [ ] Eventos fora de ordem têm teste explícito: duplicata, troca de dois eventos, lacuna, evento atrasado após snapshot.
- [ ] O buffer de reordenação não cresce sem limite e há métrica de idade da lacuna mais antiga.
- [ ] Há métrica de atraso do consumidor por partição (posição consumida versus posição do log).
- [ ] Não existe ponto único de falha oculto no sequenciador.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Requisito "tudo em ordem" sem escopo; um único sequenciador numera todo o tráfego | Escopar por entidade; partição e versão por chave |
| Consumidor atualiza o estado com "último evento recebido vence" por timestamp de relógio | Usar versão da entidade; descartar versão menor |
| Estado divergente após retentativa de produtor (evento 2 antes do 1) | Serializar por chave no produtor ou usar versão e reter no consumidor |
| Consumidor falha ao receber duplicata (violação de unicidade, saldo somado duas vezes) | Idempotência por identificador do evento ou versão aplicada |
| Entidade "trava" esperando versão que nunca chega | Limite de espera e ressincronização por snapshot ou reconsulta |
| Dois líderes numeram eventos simultaneamente após partição | Época crescente validada; líder antigo rejeitado |
| Sequenciador fixo de nó único declarado "altamente disponível" | Log replicado por consenso com quórum de maioria |
| Ordem total usada para unicidade (nome de usuário, reserva de estoque único) quando uma regra de reserva ou chave única resolveria | Reserva por entidade ou unicidade na partição dona da chave, ver [16-reserva-reconciliacao-e-invariantes-entre-servicos](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md) |
| Evento que depende de outro entidade ("comentário" antes do "post") é processado antes | Carregar dependência causal e reter até satisfeita |
| Entrega "fora de ordem" resolvida com atraso fixo (esperar 5 s) | Ordenar por versão, não por tempo de espera |
| Uso de ordem causal em grupo grande com vetor por remetente cresce sem limite | Vetor por entidade, versão por grupo ou dependência explícita ao evento causador |
| Leitura logo após escrita retorna estado antigo mesmo com log em ordem total | Esperar a entrega da própria escrita antes de responder ou ler do líder |
| Eventos de estado completo tratados como delta (ou o inverso) | Declarar o tipo no contrato; delta exige contiguidade, estado completo aceita lacuna |

## Exemplo agnóstico

Consumidor que reconstrói estado por entidade com versão, deduplicação, retenção de lacuna limitada e ressincronização.

```text
const MAX_BUFFER = 1000        // eventos retidos por entidade
const MAX_GAP_AGE = 30s        // espera máxima por evento faltante

estado[entidade] = { versao: 0, dados: vazio }
buffer[entidade] = mapa versao -> evento
lacuna_desde[entidade] = nulo

funcao ao_receber(evento):                 // evento = {id, entidade, versao, carga}
    e = evento.entidade
    atual = estado[e].versao

    se evento.versao <= atual:             // duplicata ou reentrega
        descartar(evento); retornar        // idempotente: nada muda

    buffer[e][evento.versao] = evento      // sobrescrever igual é inofensivo
    drenar(e)

    se buffer[e] nao vazio e lacuna_desde[e] == nulo:
        lacuna_desde[e] = agora()

funcao drenar(e):
    enquanto buffer[e] contem estado[e].versao + 1:
        ev = remover(buffer[e], estado[e].versao + 1)
        estado[e] = aplicar(estado[e], ev)         // deterministica
        // persistir {estado, versao} atomicamente
    se buffer[e] vazio: lacuna_desde[e] = nulo

funcao verificar_lacunas():                // rodar periodicamente
    para cada e com lacuna_desde[e] != nulo:
        se agora() - lacuna_desde[e] > MAX_GAP_AGE ou tamanho(buffer[e]) > MAX_BUFFER:
            faltantes = buscar_intervalo_na_fonte(e, estado[e].versao + 1, menor(buffer[e]) - 1)
            se faltantes disponivel:
                para cada ev em faltantes: buffer[e][ev.versao] = ev
                drenar(e)
            senao:
                snapshot = ler_snapshot_da_fonte(e)
                estado[e] = snapshot; descartar(buffer[e] com versao <= snapshot.versao)
                drenar(e)
            registrar_metrica("lacuna_resolvida", e)
```

Produtor que atribui a versão na mesma transação do estado (ordem por entidade):

```text
funcao executar_comando(entidade, comando):
    iniciar transacao
        linha = ler(entidade) com bloqueio otimista (versao lida = v)
        novo_estado, eventos = decidir(linha.estado, comando)
        escrever(entidade, novo_estado, versao = v + 1)       // falha se v mudou
        gravar_evento(id = novo_uuid(), entidade, versao = v + 1, carga = eventos)
    confirmar transacao
    // o canal publica depois (ver outbox); a ordem de chegada pode variar,
    // a versao permite ao consumidor reconstruir a ordem
```

Sequenciador de ordem total com época (esboço do contrato, sem protocolo de eleição):

```text
// log replicado por quórum; escrever só se a época do líder for a vigente
funcao anexar(mensagem, epoca_do_lider):
    se epoca_do_lider < epoca_corrente: rejeitar
    posicao = proximo_indice++
    replicar(posicao, epoca_do_lider, mensagem) para as réplicas
    esperar confirmação de maioria
    confirmar posicao ao remetente        // só então a entrega é segura

// todo consumidor lê o log por posição crescente; posicao = relógio lógico total
```

## Referências
**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 9 (Consistência e consenso: garantias de ordem, números de sequência, difusão em ordem total, consenso) — (não aberto: citado por conhecimento consolidado); os mesmos pontos (difusão total como base de replicação por máquina de estados, equivalência com consenso, limites do consenso) foram confirmados nas fontes abertas abaixo, em especial https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf e https://db.in.tum.de/teaching/ws2021/clouddataprocessing/slides/CDP_5.pdf — embasa: ordem por números de sequência versus difusão total, nota sobre linearizabilidade versus difusão total.
- Christian Cachin, Rachid Guerraoui, Luís Rodrigues, *Introduction to Reliable and Secure Distributed Programming*, caps. 3 (difusão confiável) e 6 (consenso e difusão em ordem total) — (não aberto: citado por conhecimento consolidado; a página do Google Books não oferece prévia) — embasa: definições de difusão confiável, uniforme versus regular, difusão causal.

**Artigos/papers**

- Xavier Défago, André Schiper, Péter Urbán, *Total Order Broadcast and Multicast Algorithms: Taxonomy and Survey*, ACM Computing Surveys 36(4), 2004 — https://dspace.jaist.ac.jp/dspace/bitstream/10119/4883/1/defago_et_al.pdf — embasa: propriedades de difusão total (validade, acordo uniforme, integridade, ordem total uniforme), versões uniforme e não uniforme, ordem FIFO e causal, taxonomia (sequenciador fixo e móvel, privilégio, histórico de comunicação, acordo entre destinatários), equivalência com consenso e impossibilidade em sistema assíncrono.
- Leslie Lamport, *Time, Clocks, and the Ordering of Events in a Distributed System*, Communications of the ACM, 1978 — https://lamport.azurewebsites.net/pubs/time-clocks.pdf — embasa: relógios lógicos estendidos a ordem total com desempate por identificador de processo; máquina de estados replicada; requisito de ouvir todos os processos e a parada diante de falha de um.

**Blogs**

- Jay Kreps, *The Log: What every software engineer should know about real-time data's unifying abstraction* (tradução completa da parte 1 e resumo comentado) — https://raw.githubusercontent.com/oldratlee/translations/master/log-what-every-software-engineer-should-know-about-real-time-datas-unifying/part1-what-is-a-log.md e https://ethanp.github.io/blog/2015/05/29/summary-of-the-log — embasa: log como sequência apenas de acréscimo totalmente ordenada, posição como relógio lógico, replicação por máquina de estados versus primário-réplica, particionamento do log perdendo a ordem global. O texto original (engineering.linkedin.com) retornou 404 e não foi aberto.

**Sites/guias de referência**

- Martin Kleppmann, *Distributed Systems* (notas do curso, Universidade de Cambridge), cap. 4 (protocolos de difusão e tempo lógico), cap. 5 (replicação) e cap. 6 (consenso) — https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf — embasa: hierarquia FIFO, causal, ordem total e FIFO-ordem total; algoritmos de difusão FIFO e causal com buffer e vetor; sequenciador único e timestamp de Lamport como difusão total não tolerante a falhas; máquina de estados replicada; equivalência entre consenso e difusão total (construções nos dois sentidos).
- Slides de Cloud Data Processing, TUM (baseados em DDIA cap. 9), aula 5 — https://db.in.tum.de/teaching/ws2021/clouddataprocessing/slides/CDP_5.pdf — embasa: limites e custos do consenso (quórum de maioria, 3 nós para 1 falha, 5 para 2, associação estática, dependência de timeouts, desempenho inferior ao assíncrono).
