---
assunto: sistemas-distribuidos-e-consistencia
topico: consenso-e-maquina-de-estados-replicada
resumo: Problema do consenso, replicação de máquina de estados sobre log replicado, protocolos com líder e quórum de maioria (Paxos, Raft, replicação por visões), mandatos, commit, leituras linearizáveis, reconfiguração, snapshots, visão geral bizantina e quando delegar a um serviço de coordenação.
quando_ler: ao decidir se o sistema precisa de consenso, ao escolher entre implementar um protocolo de consenso ou delegar a um serviço de coordenação, ao projetar ou revisar um log replicado, eleição de líder, leitura linearizável, troca de membros do grupo ou recuperação de réplicas.
relacionados: [sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao, sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/11-protocolos-epidemicos-e-associacao-ao-grupo, sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas, sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes, sistemas-distribuidos-e-consistencia/22-metodos-formais-para-protocolos-distribuidos, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes, resiliencia-e-tolerancia-a-falhas, banco-de-dados/INDICE]
---
# Consenso e máquina de estados replicada

## Conceitos

**Consenso.** Um conjunto de processos, cada um propondo um valor, precisa decidir um único valor. Propriedades exigidas:

- **Acordo (agreement):** dois processos corretos nunca decidem valores diferentes.
- **Validade:** o valor decidido foi proposto por algum processo. Impede protocolos que sempre decidem uma constante.
- **Integridade:** cada processo decide no máximo uma vez.
- **Terminação (liveness):** todo processo correto acaba por decidir.

Acordo, validade e integridade são propriedades de **segurança** (nada de errado acontece) e devem valer sempre, mesmo sob partição, atraso arbitrário e reinício de nós. Terminação é **vivacidade** e só pode ser garantida quando o sistema se comporta de forma suficientemente síncrona por tempo suficiente. Em modelo assíncrono com ao menos uma falha por parada possível, nenhum algoritmo determinístico garante terminação (impossibilidade FLP, ver [modelos de sistema e limites teóricos](./01-modelos-de-sistema-e-limites-teoricos.md)). Protocolos práticos escolhem: segurança nunca é sacrificada; progresso exige que a rede e os relógios de timeout se comportem por um intervalo.

**Máquina de estados replicada (SMR).** Um serviço modelado como máquina de estados determinística (estado + função de transição por comando) é replicado em N nós. Se todas as réplicas começam no mesmo estado e aplicam **os mesmos comandos na mesma ordem**, chegam ao mesmo estado e produzem as mesmas respostas. Todo o problema de replicar um serviço reduz-se a concordar na sequência de comandos. Essa sequência é o **log replicado**: cada posição (índice) é uma instância de consenso. Exige:

- **Determinismo:** a transição não pode depender de hora local, aleatoriedade, ordem de iteração de estruturas, identificadores gerados localmente ou versão do código divergente entre réplicas.
- **Acordo e ordem:** toda réplica não falha recebe todo comando, e na mesma ordem.

Com falhas por parada, SMR tolera f falhas com 2f+1 réplicas (maioria sobrevive). Com falhas bizantinas, 3f+1.

**Consenso e difusão atômica são equivalentes.** Difusão com ordem total (todos entregam as mesmas mensagens na mesma ordem) pode ser construída sobre consenso e vice-versa ([ordenação de eventos e difusão](./04-ordenacao-de-eventos-e-difusao.md)). O log replicado é a forma prática dessa difusão.

**Família baseada em líder e maioria.** Os protocolos práticos de falha por parada compartilham o desenho:

1. Um **líder** (proposer distinto, primário) recebe comandos dos clientes, atribui posições no log e as replica.
2. Uma entrada está **comprometida (committed)** quando armazenada de forma durável em um **quórum de maioria**. Só então pode ser aplicada à máquina de estados e respondida ao cliente.
3. Uma **época** (mandato, número de visão, número de balota) identifica cada reinado de líder. Épocas crescem monotonicamente. Mensagens com época menor são rejeitadas.
4. Quando o líder falha ou é suspeito de ter falhado, uma **eleição** inicia uma época nova. A interseção entre quóruns de maioria garante que o novo líder descubra (ou já possua) tudo que foi comprometido ([quóruns](./09-quoruns.md)).

Variantes, todas com a mesma estrutura de segurança:

- **Paxos (instância única):** duas fases por valor. Fase 1 (prepare): o proponente escolhe um número de proposta n e obtém promessa de maioria de não aceitar números menores; aprendendo o valor de maior número já aceito, se houver. Fase 2 (accept): propõe o valor (o aprendido, se existir; senão o seu próprio) e a maioria o aceita se não prometeu número maior. Um valor é escolhido quando uma maioria o aceita. A restrição central (todo valor proposto com número n é o valor do maior número já aceito por alguma maioria) preserva a segurança. Dois proponentes concorrentes podem se atrapalhar indefinidamente; progresso exige um proponente distinto (líder) eleito por mecanismo de timeout.
- **Paxos com múltiplas instâncias (log):** uma instância por posição. Um líder estável executa a fase 1 uma vez para todas as posições futuras e depois só a fase 2 por comando, 1 viagem de ida e volta a uma maioria. Lacunas no log são possíveis (decisões fora de ordem) e exigem preenchimento (com comandos de no-op) antes de aplicar.
- **Raft:** log sem lacunas, decisões em ordem, eleição restrita (só vence candidato com log tão atualizado quanto o de uma maioria). O líder nunca precisa receber entradas de outros, só impõe seu log. Decomposição em eleição, replicação de log e segurança.
- **Replicação por visões (Viewstamped Replication):** primário designado por número de visão (rodízio determinístico entre réplicas). Em troca de visão, a maioria envia seus logs ao novo primário, que reconstrói o log mais atualizado. Tolera 2f+1 réplicas com f falhas. Estruturalmente é o mesmo que Paxos multi-instância com líder estável.

A diferença prática relevante entre Paxos com log e Raft está na eleição: no Raft só um candidato com log atualizado pode vencer, e por isso o líder não recupera entradas depois de eleito; no Paxos qualquer nó pode vencer e então precisa buscar entradas faltantes antes de aceitar escritas. As otimizações de um protocolo costumam ser portáveis para o outro.

**Mandato (época) como cerca contra líder antigo.** Um líder isolado por partição ou pausa longa pode continuar acreditando que lidera. Como cada eleição cria uma época maior e toda réplica rejeita mensagens de época menor, o líder antigo não consegue formar quórum de commit: a maioria já prometeu a época nova. Ele só consegue causar dano em efeitos externos fora do log (responder leitura local, escrever em recurso externo). Por isso leituras e ações externas precisam de verificação extra (ver Regras).

**Confirmação de entradas e regra de commit no mandato corrente.** Um líder novo pode encontrar no seu log entradas de mandatos anteriores já presentes em uma maioria, mas não comprometidas de fato: um líder futuro, sem essa entrada, ainda pode ser eleito e sobrescrevê-la. A regra segura: **o líder só considera comprometida, por contagem de réplicas, uma entrada do seu próprio mandato.** Ao comprometer uma entrada do mandato atual, todas as anteriores ficam comprometidas indiretamente pela propriedade de correspondência de logs (se duas entradas têm mesmo índice e mandato, os logs são idênticos até ali). Por isso o líder grava uma entrada vazia (no-op) logo que assume.

**Propriedades de segurança do log com líder.**

- *Um líder por mandato:* no máximo um líder eleito em cada época.
- *Líder só anexa:* o líder nunca apaga nem sobrescreve o próprio log.
- *Correspondência de logs:* mesmo índice e mandato implica mesmo comando e prefixo idêntico.
- *Completude do líder:* entrada comprometida em um mandato está no log de todo líder de mandato maior.
- *Segurança da máquina de estados:* nenhuma réplica aplica comando diferente na mesma posição.

**Leituras linearizáveis.** Ler do estado local do líder sem precauções pode devolver dado defasado, porque o líder pode já ter sido deposto sem saber. Três técnicas:

1. **Passar a leitura pelo log:** comando de leitura é replicado e aplicado como qualquer escrita. Simples e correto, custo igual ao de uma escrita.
2. **Confirmação por quórum (read index):** o líder anota o índice de commit atual, confirma com uma maioria (rodada de heartbeat) que ainda lidera, espera sua máquina de estados aplicar até esse índice e responde localmente. Não escreve no log; exige que o líder já tenha comprometido uma entrada do seu mandato (por isso o no-op inicial).
3. **Lease de líder:** o líder recebe da maioria o direito de responder localmente por um intervalo; nenhuma outra eleição pode terminar antes do fim do lease. Evita a viagem de rede por leitura, mas **a segurança passa a depender de limite de deriva dos relógios** (ver [relógios físicos e incerteza de tempo](./02-relogios-fisicos-e-incerteza-de-tempo.md)). Pausa do processo, salto de relógio ou deriva além do limite quebram linearizabilidade silenciosamente.

Leitura em seguidor, por padrão, é defasada (consistência de sessão ou sequencial no máximo). Pode-se oferecer leitura de seguidor com a garantia de "ao menos tão recente quanto o índice X", obtendo X do líder, e para garantias por sessão ver [garantias de sessão](./08-garantias-de-sessao.md).

**Mudança de composição do grupo (reconfiguração).** Trocar o conjunto de membros é perigoso porque duas maiorias de configurações diferentes podem não se interseccionar: dois líderes legítimos no mesmo mandato. Soluções aceitas:

- **Consenso conjunto:** a configuração intermediária exige maioria **de ambas** (antiga e nova) para eleger e comprometer. A transição é replicada como entradas do próprio log: primeiro a configuração conjunta, depois a nova.
- **Um membro por vez:** adicionar ou remover um único membro garante que toda maioria da configuração antiga intersecciona toda maioria da nova, sem fase conjunta. Mudanças maiores viram sequência de mudanças unitárias. Exige que a mudança anterior esteja comprometida antes de iniciar a próxima e que o líder tenha comprometido uma entrada do próprio mandato antes de anexar a primeira mudança. Sem a segunda condição, mudanças iniciadas em mandatos diferentes podem formar maiorias disjuntas e sobrescrever entrada comprometida.
- **Configuração como parte do estado, aplicada na leitura do log** (não ao comprometer): a configuração vale no momento em que a entrada entra no log, não quando é comprometida. Isso evita janela em que dois grupos discordam sobre quem vota.
- Novos membros entram primeiro como **não votantes** (aprendizes) até alcançarem o líder, para não reduzir a disponibilidade durante a cópia de estado.
- O membro removido não recebe mais heartbeats e pode disparar eleições com mandatos crescentes e atrapalhar o grupo; o protocolo precisa de proteção (ignorar pedidos de voto enquanto há líder recente, ou fase de pré-voto).

**Compactação de log e snapshots.** O log cresce indefinidamente. Cada réplica, independentemente, grava um **snapshot** do estado da máquina até um índice aplicado e descarta o log anterior, guardando o último índice e mandato incluídos. Réplica muito atrasada, ou nova, que precisa de entradas já descartadas recebe o snapshot do líder por transferência. Pontos de atenção: snapshot deve ser tirado sem pausar a aplicação (cópia na escrita ou estrutura persistente); critério por tamanho de log em bytes (bem maior que o snapshot) equilibra custo; snapshot carrega a configuração vigente; instalação de snapshot que sobrescreve estado só é permitida se não conflita com entradas comprometidas.

**Durabilidade como parte do protocolo.** A prova de segurança supõe que voto dado, mandato corrente e entradas aceitas sobrevivem a reinício. Cada um deve ser persistido e sincronizado em armazenamento estável **antes** de responder à mensagem que o torna visível. Réplica que perde disco e reinicia "limpa" sem protocolo de recuperação pode votar duas vezes no mesmo mandato ou esquecer entradas aceitas, quebrando a interseção de quóruns.

**Consenso tolerante a falhas bizantinas (visão geral).** Quando réplicas podem mentir, enviar mensagens diferentes a pares diferentes ou ser comprometidas, o modelo é bizantino. Resultados: exige 3f+1 réplicas para tolerar f; quóruns de 2f+1; são necessárias fases extras de troca de mensagens (o líder propõe, réplicas trocam confirmações entre si) e autenticação (assinaturas ou códigos de autenticação). Custo: mais mensagens (quadrático no número de réplicas em protocolos clássicos), mais latência e implementação muito mais complexa. Uso justificado quando os participantes não confiam uns nos outros (consórcios, cadeias de blocos com permissão) ou há risco real de corrupção arbitrária; **dentro de uma só organização com nós confiáveis, falha por parada e quórum de maioria bastam**. Corrupção silenciosa de disco ou memória é tratada melhor com somas de verificação do que com protocolo bizantino.

**Custo de consenso.**

- **Latência:** uma escrita exige ao menos uma viagem de ida e volta do líder a uma maioria mais a escrita durável (sincronizada) em cada réplica da maioria. Em um datacenter, milissegundos. Entre regiões, dezenas a centenas de milissegundos por escrita ([consistência entre regiões](./21-consistencia-de-dados-entre-regioes.md)). A latência vem da réplica mais lenta da maioria mais rápida, não da média.
- **Vazão:** o líder é gargalo único (CPU, rede, disco de log). Mitigação: agrupamento de comandos em lote, pipeline de mensagens sem esperar resposta, escrita em disco agrupada, particionar o espaço de chaves em vários grupos de consenso independentes.
- **Disponibilidade:** com N = 2f+1, o sistema fica indisponível para escrita se mais de f nós forem inalcançáveis. Em partição, só o lado com maioria progride. Isso é o lado "C" da escolha de [CAP e PACELC](./05-cap-e-pacelc.md). Grupo de 3 tolera 1 falha, de 5 tolera 2. Número par não ajuda: 4 nós toleram 1, como 3.
- **Mais nós não é mais rápido:** cada nó adicional aumenta tráfego do líder e o tamanho da maioria; a vazão cai com o tamanho do grupo. Grupos típicos: 3 a 7 nós.
- **Eleição:** durante a troca de líder não há escrita nem leitura linearizável. Duração = tempo de detecção (timeout) + eleição. Timeouts curtos demais geram eleições espúrias em picos de latência; longos demais alongam a indisponibilidade ([protocolos epidêmicos e associação ao grupo](./11-protocolos-epidemicos-e-associacao-ao-grupo.md) para detecção).

**O que exige consenso e o que não exige.**

Exige consenso (ou equivalente): eleição de um único coordenador/líder; ordem total de comandos para uma máquina de estados; metadados que precisam ser linearizáveis (quem é membro, qual partição pertence a quem, configuração corrente); comparação-e-troca atômica sobre um registro compartilhado; unicidade (nome, identificador, reserva) quando duas partes podem competir; commit de transação decidido por um coordenador replicado ([commit atômico](./13-commit-atomico-e-transacoes-distribuidas.md)).

Não exige consenso (alternativa mais barata): contadores, conjuntos e registros cujas operações comutam ou convergem por mesclagem ([CRDTs](./19-crdts.md), [coordenação mínima](./17-coordenacao-minima-e-monotonicidade.md)); dados que toleram consistência eventual com resolução de conflitos ([consistência eventual](./07-consistencia-eventual-na-pratica.md), [conflitos](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md)); leituras/escritas de quórum simples sobre registros individuais sem ordem entre chaves ([quóruns](./09-quoruns.md)); difusão confiável sem ordem total ([ordenação e difusão](./04-ordenacao-de-eventos-e-difusao.md)); replicação síncrona simples de primário para réplica com failover manual ou externo ([replicação de banco](../banco-de-dados/INDICE.md)).

**Delegar a um serviço de coordenação.** Em vez de embutir um protocolo de consenso em cada aplicação, mantenha um **núcleo consistente** pequeno (3 a 5 nós) com API de registros hierárquicos ou chave-valor, versões, observadores de mudança e itens efêmeros atrelados a sessão. O resto do sistema, que pode ser grande, usa o núcleo para eleição de líder, membros do grupo, mapa de partições, configuração e leases, mantendo seus dados fora do núcleo. Critério: consenso próprio só se o consenso é o produto (um banco replicado, um serviço de coordenação) ou se nenhum serviço existente atende aos requisitos de latência, topologia ou garantias. Locks e leases como primitiva de aplicação, com tokens de fencing, são assunto de [concorrência e estado](../concorrencia-e-estado/) e [detecção de falhas e failover](../resiliencia-e-tolerancia-a-falhas/).

## Regras

1. **DEVE** tratar consenso como último recurso depois de verificar se a invariante realmente exige ordem total ou exclusividade. Porque: consenso custa uma viagem a uma maioria por operação, indisponibilidade na minoria e um gargalo no líder.
2. **DEVE** preferir implementação madura e amplamente testada de consenso (biblioteca ou serviço) em vez de escrever o protocolo. Porque: os erros se concentram nos casos de borda (reconfiguração, recuperação, snapshot, durabilidade) e aparecem apenas sob falha, muitas vezes só em testes de injeção de falhas.
3. **DEVE** usar quórum de maioria estrito, com N ímpar, e 3 ou 5 réplicas em geral. Porque: 2f+1 tolera f falhas; número par não aumenta a tolerância e aumenta o custo.
4. **DEVE** garantir que toda máquina de estados replicada seja determinística: sem hora local, aleatoriedade, identificadores gerados na aplicação, chamadas externas nem ordem de iteração não especificada na função de transição. Porque: réplicas divergem em silêncio quando o mesmo comando produz resultados diferentes.
5. **DEVE** versionar o formato dos comandos do log e a lógica de aplicação, e atualizar réplicas em duas etapas (primeiro aceitar o formato novo em todas, depois emitir). Porque: réplicas com versões diferentes aplicando o mesmo log divergem.
6. **DEVE** persistir e sincronizar em armazenamento estável o mandato corrente, o voto dado e as entradas aceitas antes de responder a qualquer mensagem que dependa deles. Porque: a prova de segurança supõe que esse estado sobrevive a reinício; sem isso há voto duplo e perda de entradas comprometidas.
7. **DEVE** rejeitar toda mensagem com mandato menor que o corrente e rebaixar o líder que vê mandato maior. Porque: é o mecanismo que neutraliza líder antigo após partição ou pausa.
8. **DEVE** comprometer por contagem de réplicas apenas entradas do mandato corrente do líder, e iniciar o mandato com uma entrada no-op. Porque: entrada de mandato anterior presente em maioria ainda pode ser sobrescrita por líder futuro, e o no-op permite ao líder conhecer o ponto de commit para servir leituras.
9. **DEVE** responder ao cliente só depois de comprometer a entrada. Porque: resposta antes do commit pode prometer algo que a eleição seguinte descarta.
10. **DEVE** tornar comandos idempotentes por cliente: identificador de cliente e número de série por comando, com a máquina de estados guardando o último número executado e sua resposta. Porque: o cliente repete o comando após timeout sem saber se foi comprometido; sem deduplicação, executa duas vezes ([ilusão do exactly-once](./18-ilusao-do-exactly-once.md)).
11. **DEVE** servir leitura linearizável por uma das técnicas seguras (passar pelo log, confirmação por quórum, ou lease com limite de deriva conhecido e margem). Porque: leitura local do líder sem verificação devolve dado defasado quando ele já foi deposto.
12. **DEVE** fazer reconfiguração por consenso conjunto ou um membro por vez, com cada mudança comprometida antes da próxima, e tratar a configuração como entrada do log. Na mudança de um membro por vez, o líder só anexa configuração depois de comprometer uma entrada do próprio mandato. Porque: duas configurações com maiorias disjuntas elegem dois líderes no mesmo mandato.
13. **DEVE** adicionar membro novo como não votante, e só promovê-lo a votante após alcançar o líder. Porque: um votante vazio reduz a disponibilidade efetiva e pode votar com log incompleto.
14. **DEVE** proteger o grupo contra membro removido ou isolado que dispara eleições com mandatos crescentes (pré-voto ou recusa de votos enquanto há líder recente). Porque: um nó perturbador força trocas de líder repetidas.
15. **DEVE** compactar o log com snapshots e suportar instalação de snapshot em réplica atrasada ou nova. Porque: log infinito esgota disco e alonga a recuperação.
16. **DEVE** tratar perda de disco de uma réplica como saída do grupo e reentrada como membro novo por reconfiguração, nunca como reinício normal. Porque: reinício com estado apagado quebra a promessa de durabilidade em que os quóruns se apoiam.
17. **DEVERIA** randomizar os timeouts de eleição e escolher timeout bem acima do pico de latência de cauda observada. Porque: evita eleições simultâneas empatadas e eleições espúrias sob carga.
18. **DEVERIA** usar lotes, pipeline e escrita agrupada em disco no líder, e particionar o espaço de dados em vários grupos independentes quando um líder único não comporta a carga. Porque: a vazão de um grupo é limitada pelo líder.
19. **DEVERIA** manter dados volumosos fora do grupo de consenso e guardar nele só metadados e ponteiros. Porque: consenso replicando carga grande satura rede e disco do líder.
20. **DEVERIA** colocar réplicas em domínios de falha distintos (zona, rack) com número ímpar de domínios para que a perda de um domínio preserve a maioria. Porque: três réplicas em uma única zona caem juntas.
21. **DEVERIA** testar o sistema com injeção de falhas (partição, pausa de processo, queda e reinício, salto de relógio, mudança de membros durante carga) e verificar linearizabilidade do histórico observado. Porque: os defeitos reais de consenso são de borda e invisíveis em testes sem falha ([métodos formais](./22-metodos-formais-para-protocolos-distribuidos.md)).
22. **DEVERIA** especificar o protocolo (inclusive reconfiguração) em linguagem de especificação formal e verificar por busca exaustiva em modelo pequeno antes de implementar variações. Porque: modificações "pequenas" de protocolo são fonte comum de violações de segurança.
23. **EVITAR** modificar o protocolo (atalhos de eleição, commit antecipado, quórum menor) sem prova. Porque: cada otimização aparentemente inofensiva já causou perda de dados em implementações reais.
24. **EVITAR** quórum de leitura/escrita parcial, quórum frouxo ou membros fora da configuração para decisões de consenso. Porque: destroem a interseção que sustenta a segurança.
25. **EVITAR** consenso entre regiões distantes na rota crítica de cada requisição de usuário. Porque: cada escrita paga a latência da região mais lenta da maioria; prefira grupos locais por região e dados particionados por afinidade ([entre regiões](./21-consistencia-de-dados-entre-regioes.md)).
26. **EVITAR** protocolo bizantino quando os participantes são confiáveis. Porque: custa 3f+1 réplicas, mais mensagens e complexidade sem benefício contra falhas por parada.
27. **EVITAR** relógio de parede como fonte de segurança (leases com deriva mal estimada, comparação de timestamps para decidir líder). Porque: pausa e deriva violam a premissa e causam dois líderes atuantes.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A invariante exige ordem total, unicidade ou exclusividade entre nós concorrentes | Use consenso (log replicado ou comparação-e-troca atômica) | Use mecanismo mais barato: operações comutativas, quórum simples, mesclagem |
| Dados cabem em estado pequeno de metadados (membros, configuração, mapa de partições, eleição de líder) | Delegue a um serviço de coordenação existente com grupo de 3 a 5 nós | Se o consenso é o próprio produto, adote biblioteca madura de consenso |
| Precisa escalar vazão de escrita | Particione o espaço de chaves em vários grupos de consenso independentes, cada um com seu líder | Reduza custo por escrita (lote, pipeline); não aumente o número de nós do grupo |
| Precisa tolerar 1 falha | 3 réplicas | Tolerar 2: 5 réplicas |
| Precisa tolerar perda de uma zona inteira | Distribua em 3 zonas (1 ou 2 réplicas por zona conforme o total) | Aceite indisponibilidade se a zona única cair |
| Leitura precisa ser linearizável e a carga de leitura é moderada | Confirmação por quórum (read index) ou leitura pelo log | Aceite leitura defasada de seguidor com índice mínimo |
| Leitura linearizável de baixa latência é essencial e relógios têm limite de deriva confiável e monitorado | Lease de líder com margem, documentando a dependência de relógio | Confirmação por quórum a cada leitura |
| Leitura tolera defasagem limitada | Leitura em seguidor com garantia de sessão ("ao menos o índice que vi") | Encaminhar ao líder |
| Precisa trocar membros | Um membro por vez, ou consenso conjunto para mudanças múltiplas; novo membro como não votante primeiro | Para substituir vários nós, sequência de substituições unitárias |
| Réplica atrasada pediu entradas já compactadas | Enviar snapshot do líder | Se o snapshot é muito grande, tirar o snapshot na réplica a partir de um backup restaurado e depois alcançar pelo log |
| Réplica perdeu o disco | Remover e reintroduzir como membro novo | Nunca reiniciar com estado vazio mantendo identidade |
| Participantes não confiam uns nos outros ou há risco de comportamento arbitrário | Protocolo tolerante a falhas bizantinas (3f+1, assinaturas) | Falha por parada com maioria (2f+1) |
| Grupo precisa operar entre regiões | Grupo por região com dados por afinidade; ou aceitar latência de maioria interregional só para metadados raros | Quórum flexível, com quórum de replicação pequeno e de eleição grande, só com análise de interseção |
| Escolhendo entre Paxos com log, Raft ou replicação por visões | Escolha o que tem implementação madura e verificada disponível; os três têm a mesma segurança | Em conflito de critério, prefira o de eleição mais simples de operar (eleição restrita por log atualizado) |

> Nota (posição minoritária): parte da literatura sustenta que Raft é intrinsecamente mais fácil de entender e implementar que Paxos; estudos comparativos posteriores concluem que a vantagem vem sobretudo da exposição clara e da eleição restrita, e que, no resto, os protocolos são equivalentes e as otimizações são portáveis entre eles. Adote a posição dominante: a escolha deve ser guiada pela maturidade da implementação, não por preferência de protocolo.

> Nota (posição minoritária): parte dos autores defende leituras por lease como padrão por custo; a posição dominante exige explicitar a dependência de relógio e mantê-la como opção, não como padrão, para sistemas em que linearizabilidade é requisito.

## Checklist

**Ao planejar**

- [ ] A invariante a proteger está nomeada e exige mesmo ordem total ou exclusividade? Existe alternativa sem consenso (comutatividade, quórum simples, mesclagem)?
- [ ] Um serviço de coordenação existente atende? Se não, justificar por escrito por que consenso próprio.
- [ ] Número de réplicas ímpar, 3 ou 5, em domínios de falha distintos.
- [ ] Orçamento de latência: tempo de uma viagem a uma maioria + escrita durável; réplica mais lenta da maioria considerada.
- [ ] Vazão alvo cabe em um líder? Se não, plano de particionamento em vários grupos.
- [ ] Política de leitura por operação: linearizável, defasada com limite, por sessão.
- [ ] Função de transição determinística e formato de comando versionado.
- [ ] Deduplicação de comandos por cliente e série definida.
- [ ] Durabilidade: o que é persistido e sincronizado antes de cada resposta; política para perda de disco.
- [ ] Procedimento de reconfiguração, de troca de versão e de recuperação de réplica documentado.
- [ ] Política de snapshot e retenção de log.
- [ ] Timeouts de eleição, aleatorização e comportamento durante a eleição (o que o cliente vê).
- [ ] Plano de testes com injeção de falhas e verificador de linearizabilidade.
- [ ] Modelo de falhas explícito: apenas parada ou bizantino.

**Ao revisar**

- [ ] Líder só comprometeu por contagem entradas do próprio mandato; no-op ao assumir.
- [ ] Mensagens de mandato menor rejeitadas; líder rebaixa ao ver mandato maior.
- [ ] Voto, mandato e entradas aceitas sincronizados em disco antes de responder.
- [ ] Resposta ao cliente só após commit.
- [ ] Leitura linearizável protegida (log, quórum ou lease com margem de relógio).
- [ ] Reconfiguração com consenso conjunto ou um membro por vez; mudança anterior comprometida antes da seguinte; líder com entrada do próprio mandato comprometida antes de mudar membros.
- [ ] Remoção de membro tratada: nó removido não perturba o grupo; estado local dele arquivado ou apagado com segurança.
- [ ] Instalação de snapshot atualiza índice, mandato e configuração incluídos.
- [ ] Nenhuma dependência de hora local, aleatoriedade ou chamada externa na aplicação do comando.
- [ ] Todas as réplicas na mesma versão da lógica ao aplicar o mesmo log.
- [ ] Métricas: mandato, índice de commit, índice aplicado, atraso por seguidor, número de eleições, duração da indisponibilidade na troca.
- [ ] Alertas para eleições frequentes, seguidor atrasado e disco lento no líder.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Líder responde leitura da memória local sem confirmação; clientes veem valor antigo após troca de líder | Passar a leitura pelo log, confirmar com maioria (read index) ou usar lease com margem de relógio |
| Leitura vazia ou defasada logo após eleição, em cluster saudável | Gravar no-op ao assumir mandato e só servir leitura após ele ser comprometido |
| Líder comprometeu entrada de mandato anterior só por tê-la em maioria; entrada some após nova eleição | Comprometer por contagem só entradas do mandato corrente |
| Dois líderes ativos no mesmo mandato após troca de membros | Reconfiguração de um membro por vez ou consenso conjunto; configuração como entrada de log |
| Líder isolado remove outros nós e segue sozinho aceitando escritas | Tratar remoção de membro como mudança de configuração votante, exigindo maioria da configuração anterior |
| Nó removido volta com disco antigo e viola invariantes | Arquivar ou apagar estado ao remover; reentrada somente como membro novo |
| Réplica reinicia com disco vazio mantendo identidade; entradas comprometidas desaparecem | Perda de disco = membro novo por reconfiguração |
| Escrita em disco sem sincronização antes do voto ou da confirmação | Sincronizar voto, mandato e entradas antes de responder |
| Réplicas divergem após aplicar o mesmo log | Eliminar não determinismo: hora, aleatoriedade, identificadores, ordem de iteração, versão do código |
| Atualização de versão com formato de comando novo emitido antes de todos os nós entenderem | Duas etapas: aceitar, depois emitir |
| Cliente repete comando após timeout e a operação executa duas vezes | Série por cliente e resposta guardada na máquina de estados |
| Eleições frequentes em picos de latência ou pausas de coleta de lixo | Aumentar timeout acima da cauda, randomizar, pré-voto, reduzir pausas |
| Nó isolado volta com mandato altíssimo e derruba o líder saudável | Pré-voto ou recusa de voto enquanto há líder recente |
| Mais réplicas "para ter mais disponibilidade" e a escrita ficou mais lenta | Manter 3 ou 5; escalar por particionamento em grupos |
| Quatro réplicas "para tolerar mais" | Número par não aumenta a tolerância; usar 3 ou 5 |
| Grupo de consenso entre continentes na rota de cada escrita de usuário | Grupo por região, afinidade de dados, consenso interregional só para metadados raros |
| Lock ou líder baseado em lease continua válido após pausa longa do processo | Cerca por mandato ou token monotônico verificado pelo recurso protegido; não confiar em tempo local |
| Dados volumosos replicados pelo log de consenso; líder saturado | Guardar carga fora e replicar só metadados ou referências |
| Consenso próprio em cada serviço para eleger um líder simples | Delegar a serviço de coordenação compartilhado |
| Consenso usado para contador, conjunto ou registro que poderia comutar | Estrutura convergente ou comutativa ([CRDTs](./19-crdts.md)) |
| Protocolo ajustado "só um pouco" (quórum menor, commit antecipado) sem prova | Reverter ou especificar e verificar formalmente a modificação |
| Teste só com a rede saudável; defeitos aparecem em produção sob falha | Testes com partição, pausa, reinício, mudança de membros e verificação de linearizabilidade do histórico |
| Leitura pelo seguidor assumida como linearizável | Documentar como defasada ou exigir índice mínimo vindo do líder |

## Exemplo agnóstico

Pseudocódigo do núcleo de um grupo com líder, mandatos e log replicado (falha por parada, quórum de maioria), segundo a Figura 2 do artigo citado em Referências. `persistir` grava e sincroniza antes de a execução seguir.

**Omite de propósito:** snapshot e compactação, pré-voto, consenso conjunto, lotes e recuperação de disco perdido. Serve para revisar uma implementação, não para substituir uma já testada (regra 2).

```text
estado persistente por nó:
  mandato_corrente = 0, voto_em = nulo
  log[]                                    # entrada = (mandato, comando); log[0] é sentinela de mandato 0
estado volátil:
  papel = seguidor, indice_commit = 0, indice_aplicado = 0
  no líder, refeito a cada eleição: proximo_indice[nó], casado_indice[nó]
máquina de estados: dados, ultima_serie[cliente], resposta[cliente]   # muda só ao aplicar o log

# --- primeiro passo ao receber QUALQUER pedido ou resposta com mandato m ---
observar_mandato(m):
  se m > mandato_corrente:
     mandato_corrente = m; voto_em = nulo; papel = seguidor
     persistir(mandato_corrente, voto_em)
  # com m igual ao corrente, voto_em NÃO é zerado: isso daria um segundo voto no mesmo mandato

# --- eleição ---
ao expirar timeout_eleicao_aleatorio e papel != líder:
  papel = candidato; mandato_corrente += 1; voto_em = eu
  persistir(mandato_corrente, voto_em); reiniciar timeout_eleicao
  enviar PedirVoto(mandato_corrente, eu, ultimo_indice(log), ultimo_mandato(log)) aos demais

ao receber PedirVoto(m, candidato, ult_ind, ult_man):
  observar_mandato(m)
  log_candidato_ok = (ult_man > ultimo_mandato(log))
                  ou (ult_man == ultimo_mandato(log) e ult_ind >= ultimo_indice(log))
  se m == mandato_corrente e voto_em em {nulo, candidato} e log_candidato_ok:
     voto_em = candidato; persistir(voto_em); reiniciar timeout_eleicao
     responder Voto(mandato_corrente, concedido)
  senão: responder Voto(mandato_corrente, negado)

ao receber Voto(m, resultado) do nó v:
  observar_mandato(m)
  se papel != candidato ou m != mandato_corrente: ignorar      # resposta de eleição antiga
  se nós distintos que concederam, contando eu, formam maioria:
     papel = líder
     para cada nó s: proximo_indice[s] = ultimo_indice(log) + 1; casado_indice[s] = 0
     anexar_no_lider(NOOP)

# --- replicação (líder) ---
anexar_no_lider(c):
  acrescentar (mandato_corrente, c) ao log; persistir(log)
  casado_indice[eu] = ultimo_indice(log)
  replicar para cada seguidor

ao receber comando (cliente, serie, op):
  se papel != líder: redirecionar
  anexar_no_lider((cliente, serie, op))      # não deduplica aqui: outra cópia pode estar no log sem aplicar

replicar(s):                                 # repetida até confirmar; sem entradas novas, é o heartbeat
  p = proximo_indice[s]
  enviar AnexarEntradas(mandato_corrente, p-1, log[p-1].mandato, log[p..], indice_commit) a s

ao receber Anexou(m, sucesso, ate) do nó s:
  observar_mandato(m)
  se papel != líder ou m != mandato_corrente: ignorar          # resposta atrasada
  se não sucesso: proximo_indice[s] = max(casado_indice[s] + 1, proximo_indice[s] - 1); replicar(s); parar
  casado_indice[s] = max(casado_indice[s], ate)                # respostas podem chegar fora de ordem
  proximo_indice[s] = casado_indice[s] + 1
  n = maior índice tal que uma maioria de nós tem casado_indice >= n
  se n > indice_commit e log[n].mandato == mandato_corrente:   # só mandato corrente, por contagem
     indice_commit = n; aplicar_comprometidas()

# --- replicação (seguidor) ---
ao receber AnexarEntradas(m, prev_ind, prev_man, entradas, commit_lider):
  observar_mandato(m)
  se m < mandato_corrente: responder Anexou(mandato_corrente, falha, 0) e parar
  papel = seguidor; reiniciar timeout_eleicao                  # candidato reconhece o líder do mesmo mandato
  se log não tem prev_ind ou log[prev_ind].mandato != prev_man:
     responder Anexou(mandato_corrente, falha, 0) e parar      # líder recua e tenta de novo
  para cada entrada e, de índice j a partir de prev_ind + 1:
     se log[j] existe e log[j].mandato != e.mandato: apagar log[j] e tudo depois
     se log[j] não existe: log[j] = e
  # sem conflito nada é apagado: mensagem antiga e curta não trunca o que já foi confirmado
  persistir(log) se mudou
  ultima_nova = prev_ind + tamanho(entradas)                   # num heartbeat, é prev_ind
  indice_commit = max(indice_commit, min(commit_lider, ultima_nova))
  # nunca min(commit_lider, ultimo_indice(log)): a cauda local pode ser de um líder antigo
  aplicar_comprometidas()
  responder Anexou(mandato_corrente, sucesso, ultima_nova)

# --- aplicação (todos os nós) ---
aplicar_comprometidas():
  enquanto indice_aplicado < indice_commit:
    indice_aplicado += 1; e = log[indice_aplicado]
    se e.comando é (cliente, serie, op):
       se serie > ultima_serie[cliente]:                       # deduplicação determinística, na aplicação
          resposta[cliente] = executar(op); ultima_serie[cliente] = serie
       se sou líder e o cliente aguarda esta serie: responder resposta[cliente]
  # premissa: cada cliente tem um comando em aberto por vez; série menor que a última é ignorada

# --- leitura linearizável (read index) ---
ao receber leitura, sendo líder:
  exigir: já existe entrada comprometida do mandato_corrente (o NOOP)
  i = indice_commit
  confirmar com maioria, em rodada iniciada depois de anotar i, que ainda lidero o mandato_corrente
  esperar indice_aplicado >= i
  responder do estado local

# --- reconfiguração (um membro por vez) ---
ao receber pedido de mudança de membro, sendo líder:
  se for adição: replicar para o nó novo como não votante até ele alcançar o líder
  recusar se não há entrada comprometida do mandato_corrente ou se há mudança anterior não comprometida
  anexar_no_lider(MUDAR_CONFIG(nova_config))   # vale, em cada nó, desde que entra no log
```

Invariante a conferir em teste: para toda posição `i`, nenhuma réplica jamais aplica comandos diferentes em `i`; para todo mandato, no máximo um líder; toda entrada comprometida aparece no log de todo líder de mandato maior.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 9 (Consistency and Consensus) — https://dataintensive.net/ (página oficial do livro aberta; o texto do capítulo não foi aberto: citado por conhecimento consolidado) — embasa: consenso e difusão com ordem total como problemas equivalentes, linearizabilidade e custo de consenso; confirmado pelas fontes abertas abaixo.
- Unmesh Joshi, *Patterns of Distributed Systems* (catálogo online de padrões: log replicado, líder e seguidores, quórum de maioria, relógio de geração, marca d'água alta, núcleo consistente) — https://martinfowler.com/articles/patterns-of-distributed-systems/ — embasa: vocabulário dos padrões e núcleo pequeno de coordenação delegado pelo restante do sistema.

**Artigos/papers**

- Diego Ongaro, John Ousterhout, *In Search of an Understandable Consensus Algorithm* — https://raft.github.io/raft.pdf — embasa: resumo do algoritmo na Figura 2 (estado persistido antes de responder, avanço do commit do seguidor até a última entrada nova), série por cliente guardada na máquina de estados (seção 8), propriedades de segurança do log com líder, regra de commit no mandato corrente (seção 5.4.2), eleição restrita, consenso conjunto, snapshots, no-op inicial e leituras linearizáveis por confirmação de maioria ou lease.
- Leslie Lamport, *Paxos Made Simple* — https://lamport.azurewebsites.net/pubs/paxos-simple.pdf — embasa: duas fases, restrições de segurança (P2c), proponente distinto para progresso, máquina de estados com múltiplas instâncias.
- Fred B. Schneider, *Implementing Fault-Tolerant Services Using the State Machine Approach: A Tutorial* — https://www.cs.cornell.edu/fbs/publications/SMSurvey.pdf — embasa: abordagem de máquina de estados (determinismo, acordo e ordem, replicação 2f+1 versus bizantina).
- Patrick Hunt et al., *ZooKeeper: Wait-free Coordination for Internet-scale Systems* — https://www.usenix.org/legacy/event/atc10/tech/full_papers/Hunt.pdf — embasa: serviço de coordenação delegado, escritas linearizáveis, leituras locais possivelmente defasadas e leitura com sincronização, nós efêmeros para membros e eleição.
- Heidi Howard, Dahlia Malkhi, Alexander Spiegelman, *Flexible Paxos: Quorum Intersection Revisited* (resumo e referências obtidos por busca) — https://arxiv.org/abs/1608.06696v1 — embasa: interseção só entre quóruns de fases diferentes.
- Heidi Howard, Richard Mortier, *Paxos vs Raft: Have we reached consensus on distributed consensus?* (resumo obtido por busca) — https://arxiv.org/pdf/2004.05074 — embasa: diferença principal na eleição e equivalência no restante.

**Blogs**

- A. Jesse Jiryu Davis, *Paper review: Paxos vs Raft* — https://emptysqua.re/blog/paxos-vs-raft/ — embasa: eleição restrita do Raft, lacunas do log no Paxos, portabilidade de otimizações.
- Kyle Kingsbury, *Jepsen: Redis-Raft 1b3fbf6* — https://jepsen.io/analyses/redis-raft-1b3fbf6 — embasa: falta de no-op ao assumir mandato (leituras defasadas), remoção de membro tratada fora da configuração votante (perda de dados), estado de nó removido, snapshot incompleto.

**Sites/guias de referência**

- Diego Ongaro, *bug in single-server membership changes* (lista raft-dev, 2015) — https://groups.google.com/g/raft-dev/c/t4xj6dJTP6E — embasa: na mudança de um membro por vez, o líder não pode anexar configuração antes de comprometer uma entrada do próprio mandato; contraexemplos com perda de entrada comprometida; o consenso conjunto não é afetado.
- Jepsen, *etcd 3.4.3* — https://jepsen.io/analyses/etcd-3.4.3 — embasa: leituras linearizáveis versus serializáveis e inseguranças de locks baseados em lease com pausas (usar token de cerca).
- Jepsen, lista de análises — https://jepsen.io/analyses — embasa: tipos de falhas observadas em sistemas baseados em consenso.
- Site do Raft — https://raft.github.io/ — embasa: visão geral, visualização, referência à tese com mudança de membros simplificada e especificação formal.
- Martin Fowler, Unmesh Joshi, *Consistent Core*, *High-Water Mark* e *Generation Clock* — https://martinfowler.com/articles/patterns-of-distributed-systems/consistent-core.html, https://martinfowler.com/articles/patterns-of-distributed-systems/high-watermark.html, https://martinfowler.com/articles/patterns-of-distributed-systems/generation.html — embasa: núcleo pequeno (3 a 5 nós), ponto de commit por maioria, número de geração que rejeita líder antigo e persistido.

*Lacunas de verificação:* os textos de *Viewstamped Replication Revisited*, *The Part-Time Parliament*, *Paxos Made Live*, *Practical Byzantine Fault Tolerance* e *Chubby* não foram abertos (servidor inacessível ou não tentados). A descrição de replicação por visões e do consenso bizantino (3f+1) vem de conhecimento consolidado e do que a fonte de Ongaro e Ousterhout cita sobre VR; a regra 3f+1 deve ser conferida em fonte aberta antes de ser tratada como confirmada.
