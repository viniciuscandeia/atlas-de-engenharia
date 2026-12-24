---
assunto: mensageria-e-processamento-assincrono
topico: particionamento-ordem-e-grupos-de-consumidores
resumo: "Como trocar ordem por paralelismo: chave de partição, ordem só dentro da partição ou do grupo de mensagens, chaves quentes, redistribuição de partições e bloqueio de cabeça de fila."
quando_ler: "ao definir a chave de partição de um tópico ou fila, ao dimensionar consumidores, ao aumentar partições, ao paralelizar o processamento dentro de um consumidor ou ao investigar eventos processados fora de ordem."
relacionados: [mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas, sistemas-distribuidos-e-consistencia]
---
# Particionamento, ordem de entrega e grupos de consumidores

## Conceitos

**Ordem e paralelismo são opostos.** Processar mensagens estritamente na ordem de chegada exige um único processador por vez. Processar em paralelo exige que mensagens sejam tratadas sem coordenação entre si. Todo sistema de mensageria escalável resolve isso do mesmo modo: divide o fluxo em **subfluxos independentes**, garante ordem apenas **dentro** de cada subfluxo e deixa subfluxos diferentes sem nenhuma relação de ordem.

**Vocabulário.**

- **Partição** (em logs particionados): subsequência totalmente ordenada, anexada apenas no fim. É a unidade de ordem e a unidade de paralelismo.
- **Grupo de mensagens** (em filas com ordem): rótulo na mensagem que define o subfluxo. Mensagens com o mesmo rótulo são entregues em ordem e uma por vez. Também aparece como "sessão" ou "grupo de ordenação".
- **Chave de partição / chave de ordenação:** valor escolhido pelo produtor. Um hash da chave decide a partição (ou o grupo). Mesma chave, mesmo subfluxo.
- **Grupo de consumidores:** conjunto de instâncias que dividem entre si o trabalho de uma assinatura. Cada partição (ou grupo de mensagens) tem no máximo **um dono ativo** por vez dentro do grupo. Grupos distintos leem o mesmo fluxo de modo independente, cada um com sua própria posição.
- **Redistribuição (rebalanceamento):** reatribuição de partições entre membros do grupo quando membros entram, saem, falham ou quando o número de partições muda.
- **Bloqueio de cabeça de fila (head-of-line blocking):** a mensagem na frente do subfluxo não consegue ser concluída, e as seguintes do mesmo subfluxo esperam atrás dela.

**Consequências estruturais.**

1. O grau máximo de paralelismo de um consumidor é o número de subfluxos ativos. Em log particionado, instâncias além do número de partições ficam ociosas.
2. A ordem global não existe. O que existe é ordem por chave. Quem precisa de relação de ordem entre chaves diferentes tem de resolver isso fora do transporte (ver [consistência e ordenação em sistemas distribuídos](../sistemas-distribuidos-e-consistencia/)).
3. A ordem entregue ao consumidor só vale até o primeiro ponto onde se introduz concorrência: retentativa do produtor, múltiplos pedidos em voo, múltiplas threads no consumidor, reentrega após falha.
4. Ordem de **entrega** não é ordem de **ocorrência**. O transporte ordena pela ordem em que as mensagens chegaram a ele. Produtores diferentes, ou rede com latência variável, já podem inverter a ordem de ocorrência antes da chegada.

Este tópico cobre a mecânica de transporte. Garantias de consistência (ordem total, causal) e relógios lógicos ficam em [sistemas-distribuídos-e-consistência](../sistemas-distribuidos-e-consistencia/). Hash consistente está em [escalabilidade-e-performance](../escalabilidade-e-performance/) e particionamento de banco de dados em [banco-de-dados](../banco-de-dados/INDICE.md). Junções e janelas sobre streams estão em [engenharia-de-dados-e-analítica](../engenharia-de-dados-e-analitica/). A escolha entre fila e log está em [03](./03-filas-versus-logs-de-eventos.md); semântica de reentrega em [04](./04-semanticas-de-entrega-e-confirmacao.md).

### Qual o menor escopo de ordem que o negócio precisa?

Ordem tem custo contínuo em throughput e em complexidade operacional. O escopo certo é o **menor conjunto de eventos cujo resultado muda se a ordem mudar**. Escada de escopos, do mais barato ao mais caro:

| Escopo | Exemplo | Custo |
|---|---|---|
| Nenhum | envio de notificação independente, indexação idempotente de documento | competição livre entre consumidores |
| Por entidade (agregado) | eventos de um pedido, de uma conta, de um carrinho | uma chave por entidade, paralelismo = entidades ativas |
| Por relação entre poucas entidades | transferência entre duas contas | chave composta ou a entidade "dona" da invariante |
| Por tenant ou por região | limite agregado por cliente | paralelismo = número de tenants, risco de chave quente |
| Global | contabilidade com sequência única | um processador, sem paralelismo |

Pergunte, para cada fluxo: "se estas duas mensagens forem trocadas, o estado final fica errado?" Se o estado final é o mesmo (operações comutativas, ou cada mensagem traz o estado completo da entidade e o consumidor descarta a versão mais antiga), a ordem não é necessária.

## Regras

1. **DEVE** definir o escopo de ordem por escrito, por fluxo, antes de escolher a chave. Porque: a chave é a tradução técnica do escopo e mudar depois é caro (ver regra 8).
2. **DEVE** usar como chave o identificador da entidade cuja linha do tempo precisa ficar ordenada, e todas as mensagens dessa entidade DEVEM usar a mesma chave. Porque: chaves por tipo de evento, região ou UUID por mensagem espalham a mesma entidade em subfluxos distintos e a ordem se perde.
3. **DEVE** usar uma função de hash estável e idêntica entre produtores (mesmo algoritmo, mesma semente, mesmo número de partições). Porque: funções de hash embutidas em algumas linguagens variam entre processos, e produtores heterogêneos mapeiam a mesma chave para partições diferentes.
4. **DEVE** garantir um único dono ativo por partição (ou grupo de mensagens) e processar as mensagens desse subfluxo **uma por vez, em sequência**, ou com um executor que preserve a ordem por chave (regra 11). Porque: entregar a ordem no transporte e depois reordenar em um pool de threads anula a garantia.
5. **DEVE** configurar o produtor para que retentativa não reordene: usar produção idempotente com número de sequência por produtor e subfluxo, ou limitar a um o número de envios em voo por conexão. Porque: sem isso, um lote que falha e é reenviado pode aparecer depois de um lote posterior.
6. **DEVE** ter política explícita para mensagem que falha: número máximo de tentativas, depois desvio para fila de mensagens mortas ou para uma fila lateral, para liberar o subfluxo. Porque: em subfluxo ordenado, uma mensagem que nunca conclui bloqueia todas as seguintes da mesma chave (ver [08](./08-retentativas-no-consumidor-e-mensagens-venenosas.md) e [09](./09-dead-letter-queue-e-reprocessamento.md)).
7. **DEVE** tratar a redistribuição de partições como evento normal: o consumidor DEVE confirmar (commit) apenas o que concluiu, DEVE parar o trabalho das partições perdidas antes de perdê-las e DEVE ser idempotente. Porque: após a redistribuição, a mensagem em andamento pode ser reprocessada pelo novo dono (ver [06](./06-consumidores-idempotentes-e-deduplicacao.md)).
8. **DEVE** dimensionar o número de partições para o pico futuro (com folga) antes de ir à produção, quando a ordem por chave importa. Porque: aumentar partições altera o mapeamento chave para partição e quebra a ordem para as chaves que mudam de lugar.
9. **DEVERIA** carregar na mensagem um número de sequência ou versão por entidade, e o consumidor DEVERIA verificá-lo (descartar duplicata, detectar lacuna). Porque: é a única defesa que sobrevive a falhas de produtor, reenvio e mudança de partições, e permite detectar a quebra de ordem em vez de ignorá-la.
10. **DEVERIA** monitorar a distribuição de carga por partição e por chave (mensagens por segundo, atraso por partição), não só o atraso total do grupo. Porque: uma chave quente aparece como uma partição atrasada enquanto a média parece saudável.
11. **DEVERIA** paralelizar dentro de uma partição apenas por chave: fila interna por chave (ou hash da chave para um de N trabalhadores), confirmando o avanço da posição só até a menor mensagem ainda não concluída. Porque: ordem por chave é o que o negócio pede, e a ordem da partição inteira é mais forte do que o necessário.
12. **DEVERIA** usar pertencimento estável ao grupo (identidade fixa por instância) e redistribuição incremental quando disponíveis. Porque: reinícios e implantações em sequência deixam de provocar redistribuição total.
13. **DEVERIA** manter o tempo de processamento de uma mensagem muito abaixo do limite de silêncio que o grupo tolera. Porque: um consumidor lento é declarado morto, perde a partição e causa reentrega e redistribuição em cascata.
14. **EVITAR** chave de baixa cardinalidade ou muito concentrada (país, tipo de evento, tenant gigante). Porque: o paralelismo fica limitado pelo número de valores distintos e uma chave domina uma partição.
15. **EVITAR** aumentar o número de partições em fluxo ativo que depende de ordem por chave. Porque: mensagens antigas da chave ainda estão na partição antiga enquanto as novas vão para a nova, e consumidores diferentes processam as duas em paralelo.
16. **EVITAR** exigir ordem global ou ordem entre chaves distintas no transporte. Porque: força um único subfluxo e elimina a escala. Resolva com agregação em um único dono da invariante ou com modelagem (ver [consistência](../sistemas-distribuidos-e-consistencia/)).
17. **EVITAR** deixar produtores diferentes escreverem para a mesma chave quando a ordem entre eles importa. Porque: o transporte ordena por chegada, e a ordem de chegada entre produtores com latências distintas não é a ordem de ocorrência. Use um único produtor por chave ou versão na mensagem.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Mensagens são independentes ou comutativas | Consumidores competindo sem chave, paralelismo livre | Defina uma chave de ordenação |
| Ordem importa só por entidade | Chave = identificador da entidade, partição por hash da chave | Escalone o escopo até o menor que cobre a invariante |
| Ordem importa entre poucas entidades relacionadas | Chave = entidade dona da invariante, ou encaminhe tudo da relação para uma chave comum | Redesenhe para que uma só entidade seja dona da invariante |
| Exige ordem global | Subfluxo único, um consumidor ativo, e aceite o teto de throughput | Reavalie a necessidade; use sequenciador explícito em outro componente |
| Transporte é log particionado | Paralelismo máximo = número de partições; planeje o número para o pico | Em fila com grupos de mensagens, paralelismo = grupos ativos; use muitos grupos |
| Chave quente (uma chave domina) | Medir primeiro. Se a ordem por essa chave importa, otimizar o processamento por mensagem e agrupar em lote; se não importa, dividir a chave (sufixo aleatório ou fatiado) | Se tolera ordem parcial, dividir em subchaves e reconciliar na leitura ou no agregador |
| Precisa de mais paralelismo que partições | Paralelismo por chave dentro do consumidor (regra 11) | Criar nova versão do tópico com mais partições e migrar |
| Precisa aumentar partições com ordem por chave | Parar produção, drenar consumidores, aumentar, retomar; ou criar novo tópico e migrar com corte controlado | Se a ordem não importa, aumentar a qualquer momento |
| Mensagem falha repetidamente | Limite de tentativas, depois fila de mensagens mortas e liberar o subfluxo, se as seguintes não dependem dela | Se dependem (evento incremental), fila lateral por chave ou parar o subfluxo e alertar (ver [08](./08-retentativas-no-consumidor-e-mensagens-venenosas.md)) |
| Mensagens chegam fora de ordem no transporte | Número de sequência por chave e reordenador com buffer e tempo limite | Se cada mensagem traz o estado completo da entidade, aplicar "última versão vence"; em evento incremental, descartar a versão menor perde o efeito |
| Implantações causam redistribuições frequentes | Identidade estável por instância e redistribuição incremental | Reduzir a frequência de reinício, aumentar a tolerância ao silêncio |
| Cargas distintas disputam o mesmo grupo | Separar por grupos de consumidores ou tópicos (ver [13](./13-prioridade-justica-e-isolamento-de-cargas.md)) | Manter juntos só se perfis de carga são equivalentes |

> Nota (posição minoritária): parte da literatura de integração propõe resolver ordem **no consumidor** com um reordenador (buffer por chave, liberando só mensagens em sequência), permitindo transporte sem ordem e paralelismo irrestrito. A posição dominante, adotada aqui, é preservar a ordem por chave no transporte e usar números de sequência como defesa e detecção. O reordenador é adequado quando o transporte já perde a ordem (várias rotas, produtores distintos), mas exige buffer sem limite natural e tratamento de sequências que nunca completam.

> Nota (posição minoritária): para chaves quentes, alguns defendem que o sistema redistribua automaticamente a carga. A posição dominante é que o transporte não consegue fazer isso sem quebrar a ordem; a divisão da chave é decisão da aplicação, com custo em leitura e reconciliação.

### Como escolher a chave e o que acontece com chaves quentes

1. Liste as invariantes que dependem de ordem (por exemplo "um pedido cancelado não volta a ser pago"). A entidade dona de cada invariante é candidata a chave.
2. Estime a distribuição real das chaves (não a uniforme). Distribuições com cauda longa são a regra: poucas chaves recebem fração grande do tráfego. Dobrar o número de partições não ajuda a chave mais quente, que continua em uma só partição.
3. Verifique a cardinalidade: precisa ser várias vezes maior que o número de partições para que o hash espalhe razoavelmente.
4. Verifique a estabilidade: o valor da chave não pode mudar durante a vida da entidade. Se a chave muda (por exemplo, entidade que muda de região), a ordem entre o antes e o depois se perde.
5. Faça um teste de carga com a distribuição real, observando atraso por partição.

Mitigações para chave quente, em ordem de preferência:

1. **Reduzir o custo por mensagem** da chave quente (processamento em lote, escrita em lote, sem chamadas síncronas externas). O teto por chave é 1 ÷ tempo por mensagem.
2. **Tornar a chave menos grossa**: usar entidade mais fina (conta em vez de cliente, pedido em vez de loja).
3. **Dividir a chave** (sufixo de 0 a N-1): preserva ordem só dentro de cada sufixo. Só serve se o consumo posterior tolera ordem parcial ou se há reconciliação. Custo: quem lê tem de consultar todos os sufixos.
4. **Isolar a chave quente** em subfluxo e consumidores dedicados, para que não atrase as demais chaves que dividem a partição (ver [13](./13-prioridade-justica-e-isolamento-de-cargas.md)).
5. **Pré-agregar** antes do transporte (somar contadores no produtor) para reduzir o volume.

Lembre que uma partição contém muitas chaves: a chave quente atrasa também as chaves "vizinhas" na mesma partição.

### O que a redistribuição causa em mensagens em andamento

Sequência típica, em protocolo de revogação total:

1. Um membro entra, sai ou é considerado morto, ou o número de partições muda.
2. Todos os membros revogam suas partições e **param de processar**.
3. O coordenador reatribui. Cada membro retoma a partir da **última posição confirmada** de cada partição.

Efeitos:

- **Pausa do grupo inteiro** durante a redistribuição, proporcional ao número de partições por membro. A redistribuição incremental revoga apenas as partições que mudam de dono, e as demais seguem processando.
- **Reprocessamento:** o que o dono antigo processou mas não confirmou será processado de novo pelo novo dono. Semântica de pelo menos uma vez (ver [04](./04-semanticas-de-entrega-e-confirmacao.md)).
- **Processamento duplo temporário:** se o dono antigo ainda executa uma mensagem quando perde a partição (tarefa longa, executor assíncrono), duas instâncias processam a mesma chave ao mesmo tempo. Isso quebra a ordem e o isolamento.
- **Confirmação tardia rejeitada:** um dono antigo não pode confirmar posição de partição que já não possui.
- **Falso morto:** consumidor lento (processamento acima do tolerado, pausa longa de coleta de memória) é expulso, perde as partições e provoca nova redistribuição quando volta.

Mitigações: processar rápido e em pequenos passos; ao receber o aviso de revogação, interromper após a mensagem atual, confirmar o que foi concluído e liberar; idempotência por chave e versão no destino; identidade estável por instância (reinício rápido não redistribui); tolerância ao silêncio maior que o pior caso de processamento.

### Como paralelizar dentro de uma partição sem perder a ordem por chave

Problema: a partição é um subfluxo com muitas chaves, mas só um consumidor a lê. Entregar a um pool de threads sem critério reordena as mensagens da mesma chave.

Solução: **executor por chave.**

1. Um único leitor tira lotes da partição.
2. Para cada mensagem, calcula `trabalhador = hash(chave) mod N` e a coloca na fila daquele trabalhador. Cada trabalhador processa sua fila em sequência. Mesma chave, mesmo trabalhador, mesma ordem.
3. A posição confirmada da partição só avança até o **maior deslocamento contíguo concluído** (marca d'água): se a mensagem 10 terminou e a 9 não, a posição confirmada fica em 8.
4. Para limitar memória, o leitor para de ler (pausa a partição) quando as filas internas passam de um limite (ver [10](./10-back-pressure-e-controle-de-fluxo.md)).
5. Ao revogar a partição, drenar ou descartar filas internas e confirmar só a marca d'água.

Variante mais simples e comum: um trabalho por partição, com paralelismo entre partições apenas. O custo é paralelismo limitado ao número de partições.

Cuidado: com marca d'água, uma mensagem lenta atrasa a confirmação das posteriores já concluídas, e após falha todas as posteriores serão reprocessadas. Idempotência é obrigatória.

### Como uma mensagem que falha bloqueia as seguintes e quais as saídas

Em subfluxo ordenado, a mensagem seguinte só é entregue depois que a anterior foi confirmada (ou expirou e foi reentregue). Se a mensagem falha repetidamente, o subfluxo inteiro (todas as mensagens da mesma chave, e em log particionado, de todas as chaves da partição) fica parado. Três variações:

- **Bloqueio por retentativa imediata:** o consumidor repete a mesma mensagem sem avançar. Atraso da chave cresce sem limite.
- **Bloqueio por expiração de visibilidade:** em fila com grupos, a mensagem em voo mantém o grupo travado até ser confirmada ou até o prazo expirar. Reentrega ocorre no mesmo lugar do grupo, preservando a ordem, mas travando o grupo durante o prazo.
- **Bloqueio por lock de sessão perdido:** o consumidor travado segura o subfluxo até o lock expirar.

Saídas, da mais para a menos preservadora de ordem:

1. **Retentativa com limite e espera crescente no próprio subfluxo**, para falhas transitórias. Mantém a ordem; bloqueia durante as esperas.
2. **Parada do subfluxo com alerta** quando pular a mensagem seria incorreto (ordem estrita, lançamento financeiro). Aceita atraso até intervenção humana.
3. **Desvio para fila de mensagens mortas e continuação**: a mensagem sai do fluxo e as seguintes são processadas. Quebra a ordem de **uma** mensagem, aceitável se as seguintes não dependem dela.
4. **Fila lateral por chave:** a chave com falha passa a ter suas mensagens seguintes desviadas para uma fila de espera, para manter a ordem relativa dessa chave, enquanto outras chaves da partição seguem. Exige estado ("chave bloqueada") e liberação ordenada depois do reprocessamento.
5. **Versão e "última vence"**: a mensagem velha reprocessada depois é descartada pela versão. Válido só quando cada mensagem traz o estado completo da entidade ou é integralmente superada pelas seguintes. Em evento incremental (item adicionado, débito, mudança parcial), o descarte perde o efeito em silêncio: use as saídas 2 ou 4, ou ressincronize a entidade a partir da origem.

Detalhes de classificação de falhas e mensagens venenosas: [08](./08-retentativas-no-consumidor-e-mensagens-venenosas.md). Reprocessamento da fila de mensagens mortas: [09](./09-dead-letter-queue-e-reprocessamento.md). Reprocessar uma mensagem fora de lugar depois de as seguintes terem sido aplicadas **quebra a ordem**: só é seguro com tratamento comutativo ou com estado completo versionado.

## Checklist

**Ao planejar**

- [ ] Para cada fluxo, o escopo mínimo de ordem está escrito e justificado (nenhum, por entidade, por relação, global).
- [ ] A chave de partição é o identificador da entidade dona da invariante, estável durante a vida da entidade e presente em toda mensagem dessa entidade.
- [ ] A cardinalidade da chave é várias vezes maior que o número de partições e a distribuição real foi estimada (cauda longa, chaves gigantes).
- [ ] O número de partições (ou grupos) foi dimensionado para o pico futuro, e há plano para mudar o número sem quebrar a ordem.
- [ ] Produtores usam a mesma função de hash e a configuração de envio preserva ordem sob retentativa (idempotência ou um envio em voo).
- [ ] Há um único produtor por chave, ou versão na mensagem quando há vários.
- [ ] O consumidor processa cada subfluxo em sequência, ou usa executor por chave com marca d'água.
- [ ] A política de falha por mensagem está definida: limite de tentativas, destino da mensagem morta, efeito na ordem.
- [ ] O consumidor é idempotente e tolera reentrega após redistribuição.
- [ ] Existe tratamento de chave quente definido antes do lançamento (isolamento, divisão, lote).
- [ ] O tempo máximo de processamento por mensagem está abaixo do limite de silêncio do grupo.

**Ao revisar**

- [ ] Nenhum pool de threads recebe mensagens de uma partição sem agrupar por chave.
- [ ] A confirmação de posição só avança até o último deslocamento contíguo concluído.
- [ ] O tratamento de aviso de revogação interrompe o trabalho e confirma apenas o concluído.
- [ ] Alterações no número de partições, na função de hash ou na chave passaram por procedimento de migração com a ordem em mente.
- [ ] Há painéis de atraso por partição/grupo e de mensagens por chave mais frequentes.
- [ ] Mensagens mortas e chaves bloqueadas disparam alerta e têm dono.
- [ ] Testes cobrem: falha no meio do lote, redistribuição durante processamento, reentrega, duas mensagens da mesma chave em sequência com a primeira lenta.
- [ ] Nenhum consumidor assume ordem entre chaves diferentes ou entre produtores diferentes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Eventos de uma mesma entidade processados fora de ordem, sem erro de infraestrutura | Verificar chave: pode ser tipo de evento, UUID por mensagem ou campo mutável; usar o identificador da entidade |
| Ordem quebra logo após aumentar partições | Chaves mudaram de partição; para o fluxo, drene, aumente e retome, ou migre para novo tópico |
| Consumidor lê em ordem mas entrega a um pool de threads | Executor por chave com marca d'água, ou um trabalho por partição |
| Uma partição com atraso crescente, as outras vazias | Chave quente: reduzir custo por mensagem, isolar, dividir chave ou refinar a entidade |
| Mais consumidores do que partições e nenhum ganho | Paralelismo máximo é o número de partições; paralelismo por chave interno ou mais partições |
| Reinício de implantação derruba a vazão por minutos | Identidade estável por instância e redistribuição incremental; implantação gradual |
| Mensagens processadas duas vezes pouco depois de uma redistribuição | Idempotência; parar trabalho ao revogar; confirmar apenas o concluído |
| Consumidor é expulso do grupo periodicamente | Processamento por mensagem acima do tolerado; reduzir lote, aumentar tolerância ou mover trabalho pesado para fora do laço de leitura |
| Um único grupo de mensagens para toda a fila "para garantir a ordem" | Escopo menor: um grupo por entidade; vazão cai a um consumidor efetivo caso contrário |
| Subfluxo parado por uma mensagem que nunca é concluída | Limite de tentativas e desvio para fila de mensagens mortas; alerta |
| Retentativa do produtor inverte lotes | Produção idempotente com sequência, ou um envio em voo |
| Dois serviços publicam para a mesma chave e o estado final oscila | Um produtor por chave, ou, se a mensagem traz o estado completo, versão por entidade e "última versão vence" |
| Chave baseada em país, tenant grande ou tipo de evento | Chave de maior cardinalidade (entidade), ou composta |
| Confirmação automática periódica enquanto o trabalho está pendente em segundo plano | Confirmar manualmente após conclusão (marca d'água); perda silenciosa de mensagens caso contrário |
| Exigência de "ordem global" sem análise | Voltar ao escopo mínimo; mover a invariante para um único dono |

## Exemplo agnóstico

Consumidor de uma partição com executor por chave, marca d'água, fila lateral por chave e tratamento de revogação. As mensagens são incrementais: só a versão seguinte à última aplicada pode ser aplicada. Se cada uma trouxesse o estado completo, a condição seria `m.versao > ultima` e a lacuna seria inofensiva. Pseudocódigo neutro.

```
const N_TRABALHADORES = 8
const LIMITE_PENDENTES = 1000

estado por partição:
  pendentes   = conjunto de deslocamentos entregues e ainda não concluídos
  concluidos  = conjunto de deslocamentos concluídos fora da marca d'água
  marca       = último deslocamento contíguo concluído

função ao_receber_lote(partição, mensagens):
  para cada m em mensagens (em ordem):
    pendentes.add(m.deslocamento)
    t = hash_estavel(m.chave) mod N_TRABALHADORES
    fila[t].enfileirar(partição, m)
  se pendentes.tamanho > LIMITE_PENDENTES:
    pausar_leitura(partição)            # back-pressure

função trabalhador(t):
  loop:
    (partição, m) = fila[t].proximo()
    se partição não é mais minha: continue       # revogada
    tratar(m); drenar(m.chave)
    concluir(partição, m.deslocamento)     # tudo que veio de m já está durável
  # se tratar ou drenar terminar em INDISPONIVEL: pausar a partição, esperar a sondagem
  # e repetir com a mesma m, sem concluir (tópico 08)

função tratar(m):
  tentar até K vezes, com espera crescente:
    transação:
      inserir (m.chave, versao 0) se ausente              # sem linha não há o que travar
      ultima = ler_e_travar_ultima_versao(m.chave)
      se m.versao <= ultima:
        contar("versao_descartada")                       # já aplicada: nenhuma versão foi pulada
      senão se m.versao > ultima + 1:                     # lacuna: falta uma anterior
        fila_lateral.inserir_se_ausente(m.chave, m.versao, m, RETIDA)
        contar("lacuna")                                  # alerta se a chave não drenar no prazo
      senão:
        aplicar(m); gravar_ultima_versao(m.chave, m.versao)
  falhou nas K vezes:
    se disjuntor_aberto(): retornar INDISPONIVEL          # a falha não é da mensagem
    fila_lateral.gravar(m.chave, m.versao, m, FALHOU)     # as próximas da chave caem na lacuna e esperam
    alertar(m.chave)

função drenar(chave):                      # também chamada pelo operador depois da correção
  loop:
    transação:
      ultima = ler_e_travar_ultima_versao(chave)
      fila_lateral.apagar(chave, versões <= ultima)
      p = fila_lateral.ler(chave, ultima + 1)
      se p é nulo ou p.estado == FALHOU: retornar         # espera a versão que falta ou a correção
      aplicar(p); gravar_ultima_versao(chave, p.versao); fila_lateral.apagar(chave, p.versao)
    falhou nas K vezes:
      se disjuntor_aberto(): retornar INDISPONIVEL
      marcar p como FALHOU; alertar(chave); retornar

# correção: FALHOU volta a RETIDA e drenar(chave), ou ressincronizar a entidade a partir da origem
# e gravar a versão do estado copiado como última; nunca pular a versão sem isso

função concluir(partição, d):
  pendentes.remove(d); concluidos.add(d)
  enquanto (marca + 1) em concluidos:
    marca += 1; concluidos.remove(marca)
  se pendentes.tamanho <= LIMITE_PENDENTES/2: retomar_leitura(partição)

função confirmar_periodicamente():
  para cada partição minha:
    confirmar_posicao(partição, marca + 1)   # só até o contíguo

função ao_revogar(partições):
  para cada p em partições:
    parar_de_aceitar(p)
    esperar_mensagens_em_execucao(p, prazo_curto)
    confirmar_posicao(p, marca[p] + 1)
    descartar_estado(p)
```

Produtor, lado do envio:

```
função publicar(evento):
  chave  = evento.id_da_entidade             # nunca tipo de evento
  versao = proxima_versao_da_entidade(chave) # sequência por entidade, atribuída na transação da mudança;
                                             # versão atribuída e nunca publicada vira lacuna permanente (ver 05)
  enviar(topico, chave, {versao, ...evento}, idempotente=true, envios_em_voo<=5)
```

Divisão de chave quente (apenas se a ordem entre sufixos for dispensável):

```
chave_efetiva = id_cliente + "#" + (hash(id_mensagem) mod 8)
# leitura: agregar os 8 sufixos
```

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrões Resequencer e Message Sequence — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Resequencer.html — embasa: reordenação por buffer com estado quando mensagens relacionadas chegam fora de ordem; posição minoritária do reordenador no consumidor.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 6 (Partitioning) e cap. 11 (Stream Processing) — https://dataintensive.net/ (página oficial do livro, sem o texto dos capítulos) e resumo do capítulo 6 em https://bizarro.dev.to/codingblocks/designing-data-intensive-applications-partitioning — embasa: partição por hash da chave, funções de hash que variam entre processos, hash não elimina chave quente, divisão de chave com sufixo aleatório e custo na leitura (texto do livro não aberto: citado por conhecimento consolidado; confirmado pelo resumo aberto e por fontes abaixo).
- Neha Narkhede, Gwen Shapira e Todd Palino, *Kafka: The Definitive Guide*, capítulo sobre consumidores (não aberto: citado por conhecimento consolidado; a editora retornou acesso negado) — embasa: grupo de consumidores, um dono por partição, redistribuição e confirmação manual; confirmado pela documentação do Apache Kafka e pelo blog da Confluent abaixo.

**Artigos/papers**

- Nenhum artigo/paper aberto com texto legível nesta pesquisa (o artigo original do Kafka, de 2011, foi aberto mas só retornou PDF binário, não usado como fonte de regra).

**Blogs**

- Confluent, "Multi-threaded Messaging with the Apache Kafka Consumer" — https://www.confluent.io/blog/kafka-consumer-multi-threaded-messaging/ — embasa: um trabalho por partição com pausa, confirmação manual só do processado, tratamento de revogação durante o processamento e risco de duplicata.
- Confluent, "Incremental Cooperative Rebalancing in Apache Kafka" (versão para Streams/ksqlDB) — https://www.confluent.io/blog/cooperative-rebalancing-in-kafka-streams-consumer-ksqldb/ — embasa: redistribuição com revogação total versus incremental e o efeito na pausa de processamento.
- Aiven, "Does Apache Kafka really preserve message ordering?" — https://aiven.io/blog/kafka-real-ordering — embasa: retentativa e envios em voo reordenam, produtor idempotente com número de sequência, latência entre produtores e lotes.
- Gabriel Anhaia, "Event ordering and partition keys: the guarantee you think you have" — https://dev.to/gabrielanhaia/event-ordering-and-partition-keys-the-guarantee-you-think-you-have-13o2 — embasa: aumento de partições remapeia chaves, pool de threads no consumidor reordena, chaves erradas espalham a entidade.
- Marc Brooker, "Hot keys" — https://brooker.co.za/blog/2023/02/07/hot-keys/ — embasa: chaves quentes e distribuições de cauda longa limitam o ganho de adicionar partições.

**Sites/guias de referência**

- Documentação do Apache Kafka, seção Design — https://kafka.apache.org/42/design/design/ — embasa: partições totalmente ordenadas, um consumidor por partição no grupo, particionamento por hash da chave, posição por deslocamento, pertencimento estático ao grupo.
- Amazon SQS, lógica de entrega de filas FIFO — https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-understanding-logic.html — embasa: ordem por identificador de grupo de mensagens, bloqueio do grupo enquanto há mensagem em voo, paralelismo entre grupos, grupo único para ordem estrita.
- Azure Architecture Center, padrão Sequential Convoy — https://learn.microsoft.com/en-us/azure/architecture/patterns/sequential-convoy — embasa: processamento sequencial por categoria e paralelo entre categorias, escolha da chave, mensagem venenosa bloqueando a sessão, bloqueio exclusivo da sessão e tempo de lock, números de sequência.
