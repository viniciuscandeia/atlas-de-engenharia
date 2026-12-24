---
assunto: sistemas-distribuidos-e-consistencia
topico: protocolos-epidemicos-e-associacao-ao-grupo
resumo: Como espalhar estado e conhecimento de quem pertence ao grupo sem coordenação central (gossip, suspeita com refutação, visão fraca de membros) e como mudanças de membros e partições de visão violam segurança se tratadas como disseminação.
quando_ler: ao projetar descoberta de membros de um cluster, propagação de metadados entre nós, entrada/saída/substituição de nós, ou ao decidir se a lista de membros pode ser aproximada ou precisa ser acordada.
relacionados: [sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao, sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/22-metodos-formais-para-protocolos-distribuidos, resiliencia-e-tolerancia-a-falhas, infraestrutura-e-runtime]
---
# Protocolos epidêmicos e associação ao grupo

## Conceitos

**Difusão epidêmica (gossip).** A cada rodada, cada nó que tem uma informação escolhe pares aleatórios e troca estado com eles. Não há coordenador, não há lista fixa de destinatários e nenhum nó é crítico. A informação se espalha como uma infecção: cada nó infectado infecta outros, e o número de infectados cresce de forma exponencial até saturar. O tempo para atingir todos cresce com **O(log N)** rodadas, e a carga por nó por rodada é **constante** (independe de N). Essas duas propriedades são a razão de ser da técnica.

**Estados de um nó em relação a uma informação** (modelo infectado/suscetível/removido):

- *suscetível*: ainda não recebeu;
- *infectado*: tem e está espalhando;
- *removido*: tem, mas parou de espalhar.

**Dois estilos que não devem ser confundidos:**

- **Anti-entropia**: nós comparam estado e reconciliam diferenças, continuamente, até a informação ser superada por outra mais nova. Converge com probabilidade 1 (se o grafo de pares é suficientemente conexo), mas custa mais por troca. Aqui é tratada como mecanismo de *difusão de metadados do grupo*. A anti-entropia de dados replicados (árvores de hash, reparo de réplicas) é assunto de [consistência eventual na prática](./07-consistencia-eventual-na-pratica.md).
- **Rumor mongering (difusão com perda de interesse)**: o nó espalha uma atualização nova por um tempo e para quando recebe sinais suficientes de que os pares já a conhecem (por contador de duplicatas ou por moeda). É barato e rápido, mas **não garante cobertura total**: sobra uma fração residual de nós sem a informação (o *resíduo*), que cai rápido quando se aumenta o limiar de parada.

**Três formas de troca por rodada:**

- **push**: o nó envia seu estado ao par. Rápido no início (poucos infectados, cada um empurra), lento no final: quando quase todos já têm, os poucos suscetíveis dependem de serem escolhidos por acaso.
- **pull**: o nó pergunta ao par o que ele sabe. Lento no início, mas muito rápido no final: cada suscetível pergunta e provavelmente encontra um infectado. Por isso o pull termina a cobertura mais cedo que o push.
- **push-pull**: o nó envia um resumo (chaves e versões, sem valores), o par devolve o que o nó não tem e lista o que ele próprio não tem, e o nó envia o restante. É a forma mais eficiente e a base prática da maioria dos sistemas.

**Estado mesclável.** Para o gossip convergir, o estado precisa ter uma operação de mescla comutativa, associativa e idempotente (ex.: "vence a versão maior por chave", união de conjuntos, máximo). Cada nó só escreve diretamente a sua própria entrada; entradas alheias só mudam por gossip. Sem isso, entregas duplicadas e fora de ordem (inevitáveis) corrompem o estado.

**Associação ao grupo (membership).** Cada nó mantém uma *visão*: a lista local de quem considera membro vivo. O protocolo precisa tratar três eventos: entrada, saída voluntária e falha. A associação tem duas funções distintas que protocolos ingênuos fundem:

1. **detecção de falha** (descobrir que um membro parou de responder);
2. **disseminação de atualizações** (espalhar entradas, saídas e falhas).

Fundir as duas (todos enviam batimento a todos) gera carga quadrática em N, ou tempo de detecção que cresce com N, ou taxa alta de falsos positivos. Separá-las e usar sondagem aleatória para a primeira e disseminação epidêmica para a segunda dá carga constante por membro e tempo esperado de detecção constante. O mecanismo detalhado de detecção de falha como prática de resiliência (acurácia, timeouts adaptativos, failover) é assunto de [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/); aqui interessa apenas o que o detector produz para a visão.

**Sondagem aleatória com suspeita (família SWIM).** A cada período de protocolo, o nó A escolhe um alvo B e envia uma sondagem direta. Sem resposta, A pede a *k* outros membros que sondem B em seu nome (sondagem indireta), o que filtra falhas do enlace A-B. Se ninguém obtém resposta, A **não declara B falho**: marca B como **suspeito** e espalha isso. B permanece na lista e continua sendo sondado. Se B responder (ou se B ouvir a própria suspeita), B refuta publicando que está vivo. Se o prazo de suspeita expira sem refutação, A declara B falho, remove-o e espalha a confirmação.

**Número de encarnação.** Suspeita e refutação sobre o mesmo membro se repetem ao longo da vida dele e precisam ser ordenáveis. Cada membro tem um contador de encarnação que **só ele incrementa**, e apenas ao refutar uma suspeita sobre si. Regras de precedência para a mesma encarnação: *falho* vence *suspeito* e *vivo*; *suspeito* vence *vivo*; para encarnação maior, *vivo* vence *suspeito* de encarnação menor. Uma confirmação de falha sobre uma encarnação não é desfeita por *vivo* da mesma encarnação (o membro precisa reentrar com identidade nova ou encarnação maior, conforme o protocolo).

**Disseminação por carona (piggyback).** As atualizações de associação viajam anexadas às mensagens que o detector já envia (sondagens e respostas). Não há mensagens extras. Cada atualização é anexada um número limitado de vezes, da ordem de c·log N, e as menos retransmitidas têm prioridade. Latência de disseminação cresce com log N.

**Visão fraca versus visão acordada.**

- **Visão fraca (fracamente consistente)**: nós diferentes podem ter listas diferentes no mesmo instante; elas convergem se pararem as mudanças. Barata, escalável, sem coordenador. Serve quando a lista é uma *dica*: escolher pares para gossip, rotear requisições com tolerância a destino errado, distribuir carga, alimentar um painel.
- **Visão acordada (forte)**: todos os membros adotam a mesma sequência de visões numeradas (ou a mesma configuração por época), decididas por consenso ou sequenciador. Cara e limitada em escala, mas necessária quando a **segurança depende de quem é membro**: definir quóruns, eleger líder, decidir quem pode escrever, fazer reconfiguração de grupo replicado. O mecanismo é [consenso e máquina de estados replicada](./12-consenso-e-maquina-de-estados-replicada.md); os quóruns dependem de uma visão acordada para a interseção valer ([quóruns](./09-quoruns.md)).

**Partição de visão (visão dividida).** Dois subconjuntos de nós, cada um com uma visão internamente consistente que *exclui* ou *ignora* o outro, ambos acreditando ser o grupo legítimo. Não exige partição de rede: pode nascer só de entrada de nós por administradores diferentes, em pontos de contato diferentes, sem que as visões se encontrem. Com visão fraca isso é consequência esperada do desenho, não um defeito. Vira corrupção quando o sistema permite que cada lado tome decisões exclusivas (escritas aceitas como autoritativas, dois líderes). O problema geral é de consistência de associação: o grupo é um recurso que precisa ser decidido de forma única, e não apenas observado.

**Reconfiguração.** Mudança do conjunto de membros que participam de decisões (quórum). Trocar diretamente da configuração antiga para a nova **não é seguro**: os nós não mudam atomicamente, então há um intervalo em que duas maiorias disjuntas (uma da antiga, uma da nova) podem decidir ao mesmo tempo. A solução segura usa duas fases (configuração conjunta, em que decisões exigem maioria da antiga *e* da nova, ou desabilitar a antiga antes de habilitar a nova) ou restringe a mudança a um membro por vez, de modo que toda maioria antiga intersecte toda maioria nova; nesse caso, o líder precisa antes comprometer uma entrada do próprio mandato (ver [consenso](./12-consenso-e-maquina-de-estados-replicada.md), regra 12).

## Regras

1. **DEVE** usar difusão epidêmica só para informação **monotônica e mesclável**, em que entregas atrasadas, duplicadas e fora de ordem são inofensivas. Porque: o gossip não oferece ordem nem entrega única; sem mescla idempotente, o estado diverge.
2. **DEVE** versionar cada entrada de estado espalhado por quem a escreve (contador por escritor, encarnação, tempo lógico) e fazer a mescla escolher a maior versão. A versão é o par (geração, contador), comparado primeiro pela geração; a geração é persistida e cresce a cada início do processo. Porque: sem versão não se distingue notícia nova de velha, e um estado removido ressuscita; sem geração, o nó reiniciado volta a publicar versões baixas e os pares as descartam como velhas.
3. **DEVE** representar remoções como marcadores (lápide com versão e tempo de retenção) e mantê-los por mais tempo que a maior ausência tolerada de um nó. Porque: se a lápide expira antes de um nó atrasado voltar, o dado antigo reaparece e é propagado de novo.
4. **DEVE** dimensionar as rodadas de disseminação em função de log N e do fanout, e medir a cobertura (resíduo) em teste de simulação antes de produção. Porque: o resíduo do rumor mongering é probabilístico e depende de parâmetros que não têm valor universal.
5. **DEVE** combinar um canal rápido (rumor ou carona) com um canal de garantia (anti-entropia periódica ou push-pull). Porque: o rumor sozinho deixa nós sem a informação; a reconciliação periódica fecha a lacuna com probabilidade 1.
6. **DEVE** passar a suspeita antes da declaração de falha e dar ao suspeito o direito e o meio de refutar (encarnação que só ele incrementa; avisar o suspeito diretamente). Porque: nó lento, pausado ou com enlace ruim é indistinguível de nó morto, e declarar falha de imediato expulsa nós saudáveis.
7. **DEVE** usar sondagem indireta por *k* intermediários antes de suspeitar. Porque: separa falha do alvo de falha do enlace entre o sondador e o alvo.
8. **DEVE** exigir visão acordada (consenso) sempre que a segurança depender de quem é membro: quórum de escrita, eleição de líder, decisão de posse de dados com exclusividade. Porque: com visão fraca, dois grupos podem ter quóruns disjuntos.
9. **DEVE** tratar entrada e saída de membros em grupos que decidem por quórum como reconfiguração em duas fases (configuração conjunta) ou um membro por vez, este só depois de o líder comprometer uma entrada do próprio mandato; nunca como troca direta. Porque: a troca direta admite duas maiorias independentes durante a transição, e mudanças de um membro iniciadas em mandatos diferentes também.
10. **DEVE** adicionar o novo membro primeiro sem direito a voto, deixá-lo alcançar o estado e só então promovê-lo. Porque: um membro vazio no quórum pode paralisar o progresso até alcançar.
11. **DEVE** impedir que membros removidos perturbem o grupo (ignorar solicitações de eleição de quem não está na configuração, ou enquanto há líder ativo recente). Porque: um nó removido que não recebe sinais de vida inicia eleições com número maior e derruba o líder repetidamente.
12. **DEVE** usar um mecanismo externo ao gossip para unir grupos recém-criados (pontos de contato conhecidos de todos, configuração estática ou serviço de configuração) e fazer todo nó reconciliar periodicamente com eles. Porque: sem isso, entradas feitas em pontos diferentes geram grupos que nunca se descobrem.
13. **DEVE** usar número de geração (época) monotônico que acompanha toda mensagem de autoridade e é rejeitado quando menor que o atual do receptor, junto com expiração de autoridade (lease) no lado que age. Porque: impede que um líder ou grupo antigo, que ainda acredita ser legítimo, aplique decisões após ser substituído.
14. **DEVERIA** distinguir saída voluntária (anunciada, sem período de suspeita) de falha (inferida), e distinguir indisponibilidade transitória de saída permanente. Porque: tratar toda indisponibilidade como saída dispara rebalanceamento e cópia de dados desnecessários.
15. **DEVERIA** fazer entrada e remoção permanente de membros serem **operações explícitas**, registradas com tempo e persistidas, e propagá-las por gossip como histórico, em vez de inferi-las do detector. Porque: falha detectada é transitória; remoção e entrada acidental (nó iniciado por engano) alteram a posse de dados.
16. **DEVERIA** escolher o alvo de sondagem em rodízio (lista embaralhada percorrida inteira, com novos membros inseridos em posição aleatória) em vez de sorteio puro a cada período. Porque: o rodízio dá limite determinístico (da ordem de N períodos) para um membro falho ser sondado por alguém, enquanto o sorteio puro só garante isso em média.
17. **DEVERIA** fazer o nó adaptar a sua própria cautela à própria saúde local (se está atrasado em processar mensagens, tolerar mais antes de acusar os outros) e encurtar o prazo de suspeita quando vários membros independentes a confirmam. Porque: o maior causador de falsos positivos é o próprio nó lento, e confirmações independentes distinguem falha real de falha local.
18. **DEVERIA** limitar a taxa de atualizações e o tamanho das mensagens de gossip (controle de fluxo). Porque: sob carga alta o canal tem capacidade finita; atualizações viram latência ilimitada e o estado diverge por atraso.
19. **DEVERIA** preferir pares próximos na topologia de rede quando houver enlaces longos caros, sem eliminar a escolha de pares distantes. Porque: gossip uniforme sobrecarrega enlaces críticos; o enviesamento total prejudica a convergência em topologias irregulares.
20. **EVITAR** usar a visão fraca como fonte de verdade para exclusão mútua, posse de recurso ou decisão de quórum. Porque: duas visões divergentes simultâneas são a condição normal desse desenho.
21. **EVITAR** declarar falha de membro por um único timeout sem suspeita nem refutação. Porque: gera falsos positivos em massa sob pausa de coleta de lixo, saturação de CPU ou perda de pacotes.
22. **EVITAR** gossip com todos os pares ou envio de batimento de todos para todos em grupos grandes. Porque: a carga é quadrática em N.
23. **EVITAR** usar gossip para dados de aplicação de alta taxa de escrita. Porque: o tamanho de mensagem cresce com N e a latência de convergência pode crescer sem limite.
24. **EVITAR** presumir que a ausência de resposta de uma região inteira significa que ela saiu do grupo. Porque: em partição de rede, ambos os lados veem o outro como falho, e ambos podem agir como grupo legítimo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A informação é metadado pequeno, monotônico e mesclável (membros, versões de esquema, capacidade, rotas) e atraso de segundos é aceitável | Gossip push-pull com estado versionado por escritor | Se precisa de ordem total ou decisão exclusiva, use consenso |
| Atualizações novas, raras e que devem chegar rápido | Rumor mongering (ou carona) com anti-entropia periódica de garantia | Se são frequentes e cobertura total é obrigatória, só anti-entropia com resumos |
| Final da propagação está lento (poucos nós sem a informação) | Adicionar pull ou push-pull ao push | Se a carga de conexões é limitante, aumentar o fanout só nas últimas rodadas |
| Grupo grande (centenas a milhares) e sem exigência de visão única | Detector por sondagem aleatória + disseminação por carona | Grupo pequeno (poucas dezenas) e tolerável: batimento direto ou consenso para a visão |
| A lista de membros alimenta quórum, líder ou posse exclusiva | Visão acordada por consenso, reconfiguração em duas fases ou um por vez | Se só roteia ou escolhe pares, visão fraca basta |
| Perda de um nó é frequentemente transitória | Entrada e saída permanentes explícitas; indisponibilidade só marca o nó e dispara tratamento temporário | Se a infraestrutura garante que saída é sempre definitiva, a detecção pode virar remoção após prazo longo |
| Falsos positivos de falha custam caro (rebalanceamento, cópia) | Suspeita com refutação, sondagem indireta, prazo de suspeita maior e adaptativo | Se o custo de falso negativo é maior (ex.: leitura de réplica morta), encurtar o prazo |
| Grupos podem se formar por entradas em pontos diferentes | Pontos de contato externos conhecidos por todos e reconciliação contínua com eles | Se a formação é central e única, basta registrar o primeiro nó e exigir que os demais entrem por ele |
| Há risco de dois grupos ou dois líderes agirem | Época monotônica em toda mensagem de autoridade, rejeição de época menor, lease e quórum de maioria para agir | Se a disponibilidade vale mais que a exclusividade, aceitar divergência e reconciliar depois com mescla (ver [conflitos em replicação](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md)) |
| Adição de nó novo a um grupo que decide por quórum | Entrar como não votante, alcançar, depois promover por reconfiguração | Se o grupo não decide por quórum (visão fraca), entrada direta por ponto de contato |
| Mensagens de gossip estão saturadas | Controlar taxa de atualização e priorizar deltas mais recentes por escritor | Se o dado não é de metadados, tirar do gossip e usar canal de dados |

> Nota (posição minoritária): parte da literatura de sistemas de associação defende visão virtualmente síncrona (visão forte) como padrão para qualquer grupo, por simplificar o raciocínio de aplicações; o argumento dominante em grupos grandes, que este tópico adota, é que a visão forte tem limite de escala e que visão fraca com detector separado e suspeita cobre a maioria dos usos, reservando o consenso para o que depende de membros para segurança. Há também uma divergência prática sobre **entrada automática versus explícita**: sistemas de gossip puro aceitam que qualquer nó se anuncie, enquanto a prática de produção de repositórios com posse de dados (um dos sistemas de referência) exige comando administrativo explícito para entrada e remoção permanente; adotamos a segunda para grupos que possuem dados.

> Nota (limite da disseminação): os resultados de log N pressupõem pares escolhidos de forma uniforme e conexões independentes. Topologias com enlaces assimétricos, pares enviesados por localidade ou grafos parciais (cada nó vê só um subconjunto) mudam as constantes e podem tornar a cobertura muito pior. Meça sob a topologia real.

## Checklist

**Ao planejar**

- [ ] Defini o que a lista de membros decide: apenas dica (visão fraca) ou segurança (visão acordada)?
- [ ] Toda informação espalhada tem versão por escritor e mescla comutativa, associativa e idempotente?
- [ ] Defini estilo (push, pull, push-pull), fanout, período de rodada e critério de parada do rumor; há canal de anti-entropia de garantia?
- [ ] Estimei rodadas até cobertura (ordem de log N) e o resíduo aceitável, e validei por simulação com perda de mensagem e falhas?
- [ ] Defini período de protocolo, número de sondagens indiretas, prazo de suspeita e política de retransmissão por carona?
- [ ] Defini a política de refutação (encarnação) e a precedência entre falho, suspeito e vivo?
- [ ] Defini retenção de lápides maior que a maior ausência tolerada?
- [ ] Entrada e remoção permanentes são explícitas, auditáveis e propagadas como histórico?
- [ ] Defini como grupos formados em pontos diferentes se unem (pontos de contato externos)?
- [ ] Defini reconfiguração em duas fases ou um membro por vez, com membro novo sem voto até alcançar?
- [ ] Defini época monotônica e lease para impedir decisões de grupo ou líder antigo?
- [ ] Defini o comportamento sob partição: quem pode agir (maioria) e quem para?
- [ ] Defini limite de taxa e de tamanho de mensagem do gossip?

**Ao revisar**

- [ ] Algum caminho usa a visão fraca para decidir quórum, líder ou exclusividade?
- [ ] Algum nó declara outro falho sem suspeita, sem sondagem indireta ou sem chance de refutar?
- [ ] A mescla é idempotente e comutativa, ou uma entrega duplicada muda o estado?
- [ ] A remoção ressuscita se um nó voltar depois do tempo de retenção da lápide?
- [ ] O prazo de suspeita é fixo e curto demais para pausas conhecidas do ambiente?
- [ ] Reconfiguração troca direto de configuração? Há instante com duas maiorias disjuntas possíveis?
- [ ] Membro removido consegue disparar eleições e derrubar o líder?
- [ ] Dois grupos podem existir sem nunca se descobrir?
- [ ] Mensagens de autoridade carregam época e são rejeitadas quando menores?
- [ ] O custo por nó cresce com N em algum ponto (batimento todos-para-todos, mensagem de estado completo)?
- [ ] Existe teste com perda de mensagens, nós lentos e partição que mostre a convergência e a ausência de decisões duplas?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Lista de membros por gossip usada para escolher quem forma maioria de escrita | Separar: lista fraca para roteamento; quórum definido por configuração acordada por consenso |
| Dois subgrupos aceitam escritas como autoritativas após uma partição ou entrada em pontos distintos | Exigir maioria da configuração acordada para agir; unir grupos via pontos de contato; época monotônica |
| Cluster expulsa nós saudáveis em picos de carga ou pausas | Suspeita com refutação, sondagem indireta, saúde local adaptativa, prazo de suspeita maior |
| Dados removidos reaparecem depois de um nó ficar fora do ar | Lápide com retenção maior que a ausência máxima, ou exigir reentrada com limpeza total de estado |
| Carga de rede cresce quadraticamente com o tamanho do grupo | Trocar batimento todos-para-todos por sondagem aleatória e disseminação por carona |
| Alguns nós ficam semanas sem saber de uma mudança | Adicionar anti-entropia periódica de garantia; checar que os pares escolhidos formam grafo conexo |
| Troca de configuração em uma só etapa em grupo com quórum | Configuração conjunta (maioria das duas) ou um membro por vez |
| Membro removido continua pedindo eleição e derrubando o líder | Ignorar pedidos de eleição enquanto há líder recente; membro removido desliga ao ver que saiu da configuração |
| Nó novo entra no quórum sem dados e o grupo para de confirmar escritas | Entrar como não votante, alcançar, promover |
| Toda indisponibilidade vira remoção e dispara cópia massiva de dados | Separar indisponibilidade transitória (tratamento temporário) de saída permanente (explícita) |
| Gossip carregando dados de aplicação e atrasando cada vez mais | Limitar taxa, priorizar deltas recentes, mover dados para canal próprio |
| Reconfiguração presumida segura porque "todos receberam a nova lista" | Provar por invariante de interseção de quórum e testar com adversário (ver [métodos formais](./22-metodos-formais-para-protocolos-distribuidos.md)) |

## Exemplo agnóstico

Estado espalhado, push-pull com mescla por versão do escritor:

```
estado: mapa  nó -> { versao, valor }          // só o próprio nó escreve a sua entrada
versao = (geracao, contador)                    // comparação lexicográfica; entrada ausente é a menor

iniciar(p, valor):                              // antes da primeira troca com qualquer par
  geracao = ler_duravel(p.id) + 1; gravar_duravel(p.id, geracao)
  p.estado[p.id] = { versao: (geracao, 0), valor }
  // disco perdido: entrar com identidade nova, nunca com geração reiniciada

mesclar(a, b):                                  // comutativa, associativa, idempotente
  para cada nó n em chaves(a) ∪ chaves(b):
    resultado[n] = a[n] se a[n].versao >= b[n].versao senão b[n]
  retornar resultado

rodada(p):                                      // a cada T
  q = escolher_par_aleatorio(p.pares)
  enviar(q, resumo(p.estado))                   // só (nó, versao)
  (faltam_em_p, faltam_em_q) = receber_diferencas(q)
  p.estado = mesclar(p.estado, valores_pedidos_por_q_em(faltam_em_p))
  enviar(q, entradas(p.estado, faltam_em_q))

atualizar_proprio(p, valor):
  p.estado[p.id] = { versao: (geracao, contador + 1), valor }   // contador da versão atual
```

Associação com suspeita, refutação e encarnação:

```
tipos de atualização: VIVO(nó, enc) | SUSPEITO(nó, enc) | FALHO(nó)

precede(novo, atual):                            // mesma regra em todos os nós
  FALHO(n)                  vence qualquer outro sobre n
  SUSPEITO(n,e)             vence VIVO(n,e') se e >= e'  e vence SUSPEITO(n,e') se e > e'
  VIVO(n,e)                 vence VIVO(n,e') ou SUSPEITO(n,e') se e > e'

período_de_protocolo(a):
  b = proximo_do_rodizio(a.lista)                // rodízio embaralhado
  se sondar(b, T_curto) falhar:
    intermediarios = amostra(a.lista, k)
    se nenhum obtiver resposta de b em T_medio:
      aplicar(a, SUSPEITO(b, a.enc[b])); anexar_a_proximas_mensagens(SUSPEITO(b, a.enc[b]))
      agendar(prazo_suspeita, se ainda SUSPEITO(b): aplicar(a, FALHO(b)); espalhar(FALHO(b)))

ao_receber_atualizacao(a, u):
  se u é SUSPEITO(a.id, e) e e >= a.enc:
    a.enc = e + 1                                // só o próprio nó incrementa
    espalhar(VIVO(a.id, a.enc))                  // refutação
  senão se precede(u, estado_local(u.nó)): aplicar(a, u); anexar_a_proximas_mensagens(u, ate N_retransmissoes)
```

Reconfiguração segura de grupo que decide por quórum:

```
reconfigurar(antiga, nova):
  1. adicionar membros novos como NAO_VOTANTES; replicar o estado até alcançarem
  2. decidir e confirmar a configuração CONJUNTA = (antiga, nova)
       // a partir daqui, qualquer decisão exige maioria da antiga E maioria da nova
  3. decidir e confirmar a configuração nova
  4. se o líder não está em nova: renunciar após confirmar a nova
  5. membros removidos ignoram timeouts de eleição ao ver que saíram da configuração;
     os demais ignoram pedidos de voto enquanto há líder recente

regra de ação: acao_permitida = tenho época_atual e maioria da configuração em vigor responde
rejeitar(mensagem) se mensagem.época < minha.época
```

## Referências

**Livros**

- Alex Petrov, *Database Internals*, cap. 12 (Anti-Entropy and Dissemination: gossip, rumor mongering, estados infectado/suscetível/removido, fanout, visões parciais e árvores de difusão híbridas) — https://github.com/Akshat-Jain/database-internals-notes/blob/main/Part%202%3A%20Distributed%20Systems/Chapter%2012%20-%20Anti-Entropy%20and%20Dissemination.md (notas por capítulo, abertas; o texto do livro não foi aberto: citado por conhecimento consolidado para os capítulos 9 e 12, confirmado pelos artigos abaixo) — embasa: modelo infectado/suscetível/removido, perda de interesse por contador ou probabilidade, fanout, visões parciais.
- Unmesh Joshi, *Patterns of Distributed Systems*, cap. 28 (Gossip Dissemination) e padrão Generation Clock — https://martinfowler.com/articles/patterns-of-distributed-systems/ (catálogo e página oficial do livro; o texto do capítulo não foi aberto) — embasa: existência do padrão de disseminação aleatória e catalogação de época monotônica.

**Artigos/papers**

- Das, Gupta, Motivala, *SWIM: Scalable Weakly-consistent Infection-style Process Group Membership Protocol* — https://www.cs.cornell.edu/projects/Quicksilver/public_pdfs/SWIM.pdf — embasa: separação detecção/disseminação, sondagem indireta, suspeita com refutação, encarnação e precedência, disseminação por carona, rodízio com limite determinístico, carga constante por membro, visão fracamente consistente versus virtualmente síncrona.
- van Renesse, Dumitriu, Gough, Thomas, *Efficient Reconciliation and Flow Control for Anti-Entropy Protocols* — https://www.cs.cornell.edu/home/rvr/papers/flowgossip.pdf — embasa: push, pull, push-pull, anti-entropia versus rumor mongering, mescla por versão, convergência logarítmica, saturação do canal e controle de fluxo.
- DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store*, seção 4.8 — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — embasa: entrada e saída explícitas, histórico de mudanças de membros propagado por gossip com visão eventualmente consistente, partição lógica do anel e pontos de contato (seeds).
- Ongaro, Ousterhout, *In Search of an Understandable Consensus Algorithm (Raft)*, seção 6 — https://raft.github.io/raft.pdf — embasa: troca direta de configuração é insegura, configuração conjunta, membros não votantes, líder fora da nova configuração, membros removidos que perturbam eleições.
- Demers et al., *Epidemic Algorithms for Replicated Database Maintenance* — o PDF original não pôde ser aberto (acesso negado e versão digitalizada ilegível); o conteúdo (anti-entropia, rumor mongering, resíduo, push/pull, lápides, híbrido) foi confirmado pela resenha de curso abaixo e pelo artigo de van Renesse acima. As aproximações de rodadas (da ordem de log2 N mais ln N para push) são conhecimento consolidado.

**Blogs**

- HashiCorp, *Making Gossip More Robust with Lifeguard* — https://www.hashicorp.com/en/blog/making-gossip-more-robust-with-lifeguard — embasa: nó lento causa falsos positivos; saúde local, prazo de suspeita dinâmico, aviso direto ao suspeito; falsos positivos reduzidos em mais de 50 vezes sem atrasar detecção real.
- Resenhas de curso (Universidade de Wisconsin) do artigo de Demers et al. — https://swift.sites.cs.wisc.edu/classes/cs739-sp12/blog/2012/02/epidemic_algorithms_for_replic.html — embasa: anti-entropia com push/pull/push-pull, pull mais rápido na fase final, resíduo do rumor, híbrido como recomendação, lápides e falha por retenção curta.

**Sites/guias de referência**

- Diego Ongaro, *bug in single-server membership changes* (lista raft-dev, 2015) — https://groups.google.com/g/raft-dev/c/t4xj6dJTP6E — embasa: mudança de um membro por vez exige entrada comprometida do mandato corrente antes de anexar a configuração.
- Martin Fowler, Patterns of Distributed Systems: Gossip Dissemination — https://martinfowler.com/articles/patterns-of-distributed-systems/gossip-dissemination.html — embasa: problema (metadados sem armazenamento compartilhado nem comunicação todos-para-todos) e solução (par aleatório em intervalo regular).
- Martin Fowler, Patterns of Distributed Systems: Generation Clock — https://martinfowler.com/articles/patterns-of-distributed-systems/generation.html — embasa: número de geração monotônico, rejeição de mensagens de líder antigo.
