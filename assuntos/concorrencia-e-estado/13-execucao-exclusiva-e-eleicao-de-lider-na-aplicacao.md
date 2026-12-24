---
assunto: concorrencia-e-estado
topico: execucao-exclusiva-e-eleicao-de-lider-na-aplicacao
resumo: "Como garantir que apenas uma instância execute um trabalho entre várias réplicas usando leases (líder, posse de partições, itens reivindicados), assumindo que dois líderes coexistirão em janelas e tornando o trabalho seguro mesmo assim."
quando_ler: "ao projetar tarefa periódica, processo único, dono de partição ou fila de itens reivindicados que roda em mais de uma réplica, ou ao revisar código que usa lock distribuído como única proteção."
relacionados: [concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, concorrencia-e-estado/14-maquinas-de-estado-explicitas, concorrencia-e-estado/15-diagnostico-de-problemas-de-concorrencia, concorrencia-e-estado/16-antipadroes-e-criterios-de-escolha-em-concorrencia, sistemas-distribuidos-e-consistencia, mensageria-e-processamento-assincrono, resiliencia-e-tolerancia-a-falhas]
---
# Execução exclusiva e eleição de líder na aplicação

Este tópico trata do uso da aplicação, não do protocolo. O primitivo (lease, fencing token, lock distribuído) está em [12-locks-distribuidos-leases-e-fencing-tokens](./12-locks-distribuidos-leases-e-fencing-tokens.md); aqui está o que se constrói em cima dele: processo único entre réplicas, líder com reservas, posse de partições, itens reivindicados e a postura da aplicação quando a exclusividade falha. Consenso e eleição em nível de protocolo ficam em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/); agendadores e grupos de consumidores de broker ficam em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/); detecção de falhas e failover de infraestrutura ficam em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/); hash consistente fica em [escalabilidade-e-performance](../escalabilidade-e-performance/).

## Conceitos

**Problema.** A aplicação roda em N réplicas idênticas (escala, disponibilidade, implantação sem parada), mas parte do trabalho não pode rodar em N cópias: tarefa periódica que envia cobranças, migração de dados, reconciliação, compactação, consumo de uma fila ordenada, escrita em recurso que não tolera concorrência. Preciso de exclusividade sobre um recurso lógico (o "posto"), tolerando que a réplica dona caia, trave ou fique isolada.

**Lease como base.** Lease é uma posse com prazo: a instância pede o posto por um tempo limitado, renova enquanto estiver saudável e, se parar de renovar (queda, partição, pausa longa), o posto fica livre após o prazo. O prazo é o que impede um dono morto de bloquear o posto para sempre. Eleição de líder na aplicação é, na prática, "todas as réplicas disputam o mesmo lease; quem o detém é o líder; as demais são reservas e voltam a disputar quando ele expira ou é liberado". O lease vive num armazém com escrita condicional atômica (comparar-e-trocar) ou num serviço de coordenação; a aplicação não implementa consenso, usa um.

**Quatro formas de exclusividade**, da mais grossa à mais fina:

| Forma | Posto | Cardinalidade | Exemplo |
|---|---|---|---|
| Processo único | um lease global | 1 dono por sistema | tarefa periódica que não pode duplicar |
| Líder e reservas | um lease global, reservas prontas | 1 dono, N-1 em espera | coordenador que distribui trabalho |
| Posse de partições | um lease por partição | muitos donos, cada partição com 1 | consumo de fluxo particionado, varredura por faixa |
| Item reivindicado | lease curto por item | 1 dono por item, por prazo | fila de tarefas com prazo de visibilidade |

Elas são o mesmo mecanismo em granularidades diferentes. Quanto mais fino o posto, menor o raio de impacto de uma falha e maior o paralelismo, ao custo de mais escrita de coordenação e de lógica de redistribuição.

**Sempre haverá janelas com dois líderes.** Não existe, em sistema assíncrono com falhas, garantia de exatamente um líder: há momentos com zero (lacuna) e momentos com dois. Causas típicas: o líder sofreu uma pausa (coleta de lixo, suspensão da máquina virtual, travamento de E/S) entre verificar o lease e agir; o pedido de renovação ficou atrasado na rede e o lease expirou do ponto de vista do armazém enquanto o líder ainda se acha líder; relógios com deriva; partição de rede. Não dá para distinguir um líder morto de um líder isolado ou lento. Portanto a pergunta de projeto não é "como evito dois líderes" e sim "o que acontece quando houver dois".

**Duas finalidades, duas exigências.** Exclusividade por eficiência (evitar trabalho duplicado e custo, onde duplicar de vez em quando é tolerável) aceita um lease simples. Exclusividade por correção (dois executores corromperiam dado ou repetiriam efeito irreversível) exige que o recurso protegido recuse o executor antigo (fencing, ver tópico 12) ou que o trabalho seja idempotente. Lease sozinho nunca garante correção.

**Posse de partições.** Divide-se o espaço de trabalho em partições estáveis (por faixa de chave, por fatia de um identificador, por shard de fonte). Cada partição tem um registro de lease com dono, contador de versão e posição de progresso (checkpoint). Cada instância tenta manter uma cota justa de partições; ao entrar uma instância, ela adquire partições livres ou assume partições de instâncias sobrecarregadas; ao sair ou morrer, os leases expiram e outras instâncias os adquirem.

**Item reivindicado com prazo de visibilidade.** Em vez de lease por recurso longo, cada item de trabalho é reivindicado por um dono por um prazo curto; durante o prazo, os demais não o veem. Se o dono conclui, remove o item; se não conclui no prazo, o item reaparece e outro o reivindica. É um lease por item com "renovação" opcional (estender o prazo). A garantia resultante é no mínimo uma vez, nunca exatamente uma: o item pode ser entregue de novo mesmo dentro do prazo, e um dono lento pode concluir depois de o item ter sido reentregue.

## Regras

1. **DEVE** tratar a exclusividade como probabilística e projetar o trabalho para sobreviver a dois executores simultâneos (idempotência, escrita condicional, fencing). Porque: nenhum mecanismo baseado em lease e relógio elimina a janela de dois líderes.
2. **DEVE** classificar cada posto como "eficiência" ou "correção" antes de escolher o mecanismo. Porque: eficiência tolera lease simples e armazém barato; correção exige proteção no recurso e armazém consistente.
3. **DEVE** usar, para correção, armazém de lease com escrita condicional linearizável ou serviço de coordenação com consenso, nunca réplica assíncrona nem cache sem garantias. Porque: lease emitido por armazém que pode divergir permite dois donos legítimos ao mesmo tempo.
4. **DEVE** associar a cada posse um token monotônico crescente (versão do lease, época) e fazer o recurso protegido recusar escritas com token menor que o já visto. Porque: é a única defesa contra o líder antigo que acorda após uma pausa e já perdeu o lease sem saber.
5. **DEVE** medir a validade do lease com relógio monotônico local, contando o tempo desde o início do pedido de renovação (não desde a resposta), e agir somente com margem de segurança. Porque: relógio de parede salta; resposta atrasada faz o líder superestimar a validade.
6. **DEVE** parar o trabalho exclusivo quando o lease expirar ou quando a renovação não puder ser confirmada, sem esperar o erro explícito. Porque: expiração do lease não interrompe o processo antigo; quem para é a lógica da própria aplicação.
7. **DEVE** verificar o tempo restante do lease imediatamente antes de cada efeito colateral externo e abortar se a margem acabou. Porque: o dano ocorre no efeito, não no momento da eleição.
8. **DEVE** fazer o trabalho do líder idempotente e retomável a partir de estado durável (checkpoint, estado do trabalho no armazém), não de memória do processo. Porque: o novo líder precisa refazer com segurança o que o anterior deixou pela metade.
9. **DEVE** definir o prazo do lease como compromisso explícito: renovação a cerca de um terço do prazo, prazo maior que o pior atraso esperado de renovação mais a pausa tolerada, e prazo que caiba na meta de recuperação. Porque: prazo curto demais causa trocas de líder espúrias; longo demais aumenta a lacuna após falha.
10. **DEVE** renovar o lease na mesma linha de execução (ou sob supervisão direta) que faz o trabalho, ou ligar a renovação a um indicador de progresso. Porque: renovação em tarefa de fundo independente mantém o posto de um líder que já travou, bloqueando o takeover.
11. **DEVE** liberar o lease explicitamente no desligamento ordenado, depois de parar ou checkpointar o trabalho. Porque: sem liberação o sucessor espera o prazo inteiro; liberar antes de parar cria sobreposição.
12. **DEVE** ter identidade única e estável por instância (não só nome de máquina reutilizável) gravada no lease. Porque: identidades duplicadas fazem uma instância "renovar" o lease de outra.
13. **DEVE** escopar cada lease por recurso lógico com nome derivado do componente e do ambiente. Porque: nomes genéricos colidem entre implantações paralelas e entre ambientes que compartilham o armazém.
14. **DEVE** para partições: contador de versão por lease, atualização condicional na versão lida, e checkpoint gravado junto ao resultado do trabalho. Porque: o dono antigo detecta que perdeu a partição na próxima gravação e o novo dono retoma do ponto certo.
15. **DEVE** para itens reivindicados: prazo maior que o tempo normal de processamento, extensão periódica para itens longos, limite máximo de tentativas e destino para itens que falham repetidamente. Porque: prazo curto duplica trabalho; sem limite, item venenoso circula para sempre.
16. **DEVERIA** preferir, quando o trabalho puder ser idempotente, concorrência livre com escrita condicional ou chave de deduplicação a eleger líder. Porque: elimina o armazém de coordenação, a lacuna de failover e o ponto de falha.
17. **DEVERIA** particionar o posto (um líder por partição) em vez de um líder global quando o trabalho é divisível. Porque: reduz raio de impacto, remove o gargalo e permite escalar horizontalmente.
18. **DEVERIA** manter o líder como coordenador leve (decide e distribui) e deixar a execução pesada para todas as instâncias. Porque: líder que também executa tudo vira gargalo e ponto único de lentidão.
19. **DEVERIA** registrar aquisição, perda, liberação e renovações falhas do lease, expor quem é o líder atual e a idade do último progresso. Porque: sem esse sinal, lacuna e troca excessiva só aparecem como efeito colateral no negócio.
20. **DEVERIA** randomizar o atraso de nova tentativa de aquisição entre reservas. Porque: evita manada e disputas sincronizadas que reduzem a taxa de sucesso.
21. **EVITAR** eleger líder para o que um bloqueio otimista ou uma restrição de unicidade do banco já resolve. Porque: coordenação externa adiciona dependência e falha onde não era necessária (ver [11-controle-otimista-e-pessimista-e-tratamento-de-conflito](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md)).
22. **EVITAR** construir a eleição com batimentos cardíacos e "mate o outro" ou boatos entre instâncias. Porque: sem consenso, partição produz dois líderes ou nenhum, e a correção é de fato irrecuperável.
23. **EVITAR** guardar no líder estado que só ele conhece. Porque: perda do líder vira perda do estado.
24. **EVITAR** prazo de lease ajustado só para o caminho feliz. Porque: o comportamento em pausa e em partição é o que decide a segurança.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O trabalho pode ser repetido sem efeito extra (idempotente) | Execute em todas as réplicas com escrita condicional ou deduplicação; sem líder | Use lease, e adicione fencing se duplicar corrompe |
| Duplicar de vez em quando só custa dinheiro ou tempo | Lease simples em armazém barato (finalidade eficiência) | Lease em armazém consistente + fencing no recurso (correção) |
| Existe um dono natural sempre disponível (processo dedicado reiniciado por supervisor) | Use o processo único dedicado | Eleição entre réplicas |
| Só precisa serializar acesso a um dado | Bloqueio otimista ou pessimista no próprio dado | Lease no recurso lógico |
| A tarefa periódica precisa rodar uma vez por disparo | Lease por disparo (chave inclui a janela de tempo) + registro de execução | Todas disparam e a primeira a gravar a execução vence |
| O trabalho é divisível em partições estáveis | Posse de partições, um lease por partição | Líder global com reservas |
| Trabalho em itens independentes, vindo de fila | Reivindicação com prazo de visibilidade e extensão | Posse de partições, se a ordem por chave importa |
| Ordem estrita por chave | Uma partição com um dono por chave | Itens livres sem ordem |
| Item excede o prazo máximo de visibilidade | Quebre em etapas com checkpoint ou use máquina de estado ([14-maquinas-de-estado-explicitas](./14-maquinas-de-estado-explicitas.md)) | Aumente o prazo com extensão periódica |
| Instância entra ou sai | Redistribua por cota justa: adquira livres primeiro, só depois tome de sobrecarregadas | Mantenha a posse até o lease expirar |
| Implantação progressiva | Instância antiga para o trabalho, checkpointa e libera; a nova adquire | Aceite a lacuna de um prazo de lease e planeje para ela |
| Mais de um posto elegível por instância | Limite de partições por instância para evitar acúmulo na primeira a subir | Sem limite apenas se a carga for trivial |

> Nota (posição minoritária): parte dos autores defende evitar eleição de líder a todo custo e tratar a necessidade dela como sinal de que o trabalho deveria ser idempotente ou a divisão de dados mudada. A posição dominante, adotada aqui, é: prefira idempotência quando possível, mas reconheça que há trabalho que exige dono único (ordenação, coordenação de partições, efeitos externos não repetíveis) e que, nesse caso, lease mais proteção no recurso é o desenho correto.

> Nota (posição minoritária): há quem sustente que, para eficiência apenas, qualquer lease sobre um armazém único e simples basta, sem consenso. Está de acordo com a regra 2; a divergência é só sobre onde traçar a linha entre "eficiência" e "correção", e por isso a classificação deve ser explícita e revisada.

## Como projetar o trabalho para tolerar dois líderes

O objetivo é que a janela de dois líderes seja um evento sem consequência observável.

1. **Idempotência por chave.** Cada unidade de trabalho tem identificador determinístico (por exemplo, `tarefa + janela`, `partição + posição`). Efeitos gravam com condição "se ainda não aplicado". O segundo líder reaplica e nada muda.
2. **Escrita condicional na versão.** Ao gravar progresso ou resultado, inclua a versão do lease ou do registro lido. Se outro líder já avançou, a escrita falha e o executor antigo se aposenta.
3. **Fencing no recurso.** Para efeitos em outro sistema, envie o token da posse; o recurso recusa token menor que o maior já aceito. Se o recurso não aceita token, reduza o efeito a uma operação condicional ou a uma gravação em tabela de saída que um único escritor transmite.
4. **Efeitos externos por saída transacional.** Grave a intenção do efeito junto ao estado, no mesmo commit; um entregador separado, com idempotência no destino, executa. Evita "fiz o efeito mas não registrei" e "registrei mas não fiz".
5. **Estado durável e retomável.** Progresso em checkpoint no armazém, nunca só em memória. Novo líder lê o checkpoint e continua; trabalho parcial precisa ser reexecutável ou compensável.
6. **Verificação de validade antes do efeito.** Calcule `restante = expiracao_local - agora_monotonico - margem`; se menor que a duração máxima do efeito, não inicie.
7. **Duração máxima do efeito ≤ margem.** Dimensione o lease de modo que um efeito individual caiba na margem; caso contrário não há como verificar com segurança antes de executar.
8. **Reconciliação periódica.** Uma varredura corrige o que escapou (itens em estado intermediário há muito tempo), com o mesmo mecanismo de exclusividade e com a mesma idempotência.

## Comportamento do líder ao perder o lease no meio de uma operação

Perder o lease é um evento normal, não uma exceção. Protocolo:

1. A renovação falha, expira por tempo local ou a escrita condicional é recusada por versão: o estado muda para "não líder" imediatamente, de forma síncrona para o código do trabalho (sinalizador de cancelamento visível a toda a cadeia).
2. Operações em andamento recebem o cancelamento e param em ponto seguro; operações que não podem ser interrompidas terminam sob a regra 7 (já estavam dentro da margem) ou são abandonadas e deixadas para o sucessor refazer.
3. Nenhum novo efeito externo começa. Nenhuma confirmação de "concluído" é enviada sem verificar a posse.
4. O estado parcial permanece no armazém como está (retomável); o sucessor o reconcilia.
5. A instância volta a ser candidata com atraso aleatório. Não tenta "recuperar" o lease com a mesma versão.
6. Se a perda foi por pausa longa e o processo só descobre depois, o primeiro acesso a recurso protegido recusa o token antigo e o processo se aposenta; a descoberta tardia é coberta pela regra 4.
7. Uma instância que não consegue falar com o armazém de lease deve considerar-se sem posse após o prazo local, e não assumir que "sem resposta = ainda tenho".

## Divisão e redistribuição de partições

- **Registro de lease por partição**: chave da partição, dono, contador de versão, prazo, checkpoint, estado (livre, ativa, concluída).
- **Aquisição**: atualização condicional "se livre ou expirada ou meu dono anterior". O contador é incrementado a cada troca.
- **Renovação**: atualização condicional no contador esperado, que a renovação não altera, e só enquanto a partição progride. Se falhar, a partição foi perdida e o processamento dela cessa.
- **Cota justa**: cada instância conhece o número de instâncias vivas (por ler os donos distintos dos leases não expirados) e calcula `alvo = ceil(partições / instâncias)`, contando a si mesma ainda que não tenha lease. Instâncias abaixo do alvo adquirem livres e, se não houver, tomam uma partição por ciclo da instância que tem mais, enquanto a diferença entre as duas for de pelo menos duas.
- **Entrada**: a nova instância encontra poucas partições livres; ela toma das que têm mais, em passos pequenos, para evitar troca em massa.
- **Saída ordenada**: a instância que sai para os trabalhos, grava checkpoint e libera cada lease; as demais veem partições livres no ciclo seguinte.
- **Saída por falha**: os leases expiram; a lacuna por partição é de até um prazo, mais o intervalo de varredura das demais instâncias.
- **Movimento custa**: cada troca perde cache e estado em memória; limite a taxa de redistribuição e adicione histerese: diferença de uma partição entre duas instâncias não dispara troca. Com 10 partições e 3 instâncias, o equilíbrio é 4, 3, 3.
- **Descoberta de partições novas**: se as partições mudam (divisão, junção), um posto único (líder) cria os registros de lease; uma auditoria periódica detecta lacunas ou sobreposições no espaço coberto e dispara correção. A criação dos registros também deve ser idempotente.
- **Ordem entre partições pai e filha**: filha só inicia quando o pai foi concluído, registrado no lease.
- A distribuição de chaves por hash consistente é outro assunto; ver [escalabilidade-e-performance](../escalabilidade-e-performance/).

## Reivindicação de itens com prazo de visibilidade

Ciclo:

1. `reivindicar(n)`: escolhe itens visíveis e marca cada um como invisível até `agora + prazo`, atômico, devolvendo identificador de recibo da reivindicação.
2. Processar. Se o processamento se aproxima do prazo, `estender(recibo, mais)` (limitado a um teto absoluto).
3. Concluir: `remover(recibo)`. A remoção usa o recibo da reivindicação vigente; recibo antigo deve ser recusado ou ignorado.
4. Falha: devolver com prazo zero (visível já) ou deixar expirar.
5. Contagem de entregas por item; acima do limite, mover para uma fila de falhas para inspeção.

Propriedades e armadilhas:

- O prazo de visibilidade é um lease por item: tem as mesmas pausas e os mesmos dois executores. Entrega é pelo menos uma vez; o consumidor precisa ser idempotente.
- Item reentregue enquanto o primeiro dono ainda processa não é bug do mecanismo; é o caso de projeto. A conclusão tardia do dono antigo deve ser inofensiva (idempotência) ou recusada (recibo vencido).
- Prazo muito baixo gera duplicação sob carga; muito alto atrasa a recuperação de itens abandonados. Comece pelo tempo máximo típico de processamento e use extensão periódica em vez de um prazo enorme.
- Tetos absolutos existem; trabalho mais longo que o teto exige etapas com checkpoint, ou máquina de estado com transições explícitas.
- Ordem: se itens de um mesmo grupo precisam de ordem, bloqueie o grupo enquanto um item dele está em voo (entrega por grupo).
- Grupos de consumidores e rebalanceamento de broker são do outro assunto; ver [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).

## Troca de líder em implantações e desligamentos

Metas: sem lacuna prolongada (nenhum trabalho essencial parado por mais que a meta) e sem duplicidade (nenhum efeito aplicado duas vezes).

1. **Desligamento ordenado.** Ao receber o sinal de término: (a) parar de aceitar novo trabalho exclusivo; (b) concluir ou checkpointar o que está em voo dentro do prazo de graça; (c) liberar o lease; (d) encerrar. Nunca liberar antes de parar o trabalho.
2. **Prazo de graça do ambiente** deve ser maior que o tempo de checkpoint e liberação; se o ambiente matar antes, o lease expira normalmente e o sucessor espera o prazo.
3. **Sucessão preparada.** Reservas já estão em execução, saudáveis, tentando adquirir. Liberação explícita do lease faz o sucessor assumir no próximo ciclo de tentativa, não após o prazo. O intervalo de tentativa das reservas, portanto, define a lacuna típica em desligamento planejado.
4. **Cadência de implantação.** Implantação gradual troca réplicas uma a uma; cada troca do líder custa uma sucessão. Evite trocar o líder mais de uma vez por implantação: se possível, atualize reservas primeiro e o líder por último, forçando uma sucessão só.
5. **Versões convivendo.** O líder novo e o antigo podem coexistir por algumas rodadas (a janela de dois líderes), então o formato de estado e checkpoint deve ser compatível entre versões adjacentes.
6. **Meta explícita de recuperação.** Some: detecção de falha (prazo do lease), tempo de reação (intervalo de tentativa), tempo de inicialização do novo líder (carregar estado) e atrasos de nova tentativa. Teste isso; não assuma takeover imediato.
7. **Implantação parcial e testes em fatia pequena** ficam mais difíceis com líder: o líder é uma instância só, e uma versão defeituosa que o assuma afeta o sistema todo. Considere particionar o posto para ter muitos líderes com raio de impacto menor.

## Sinais para saber quem é o líder atual

- Expor (em endpoint de diagnóstico, métrica e log) a identidade do dono atual, a versão do lease, o instante da última renovação e a idade do último progresso útil.
- Métricas mínimas: tempo sem líder (lacuna), número de trocas por intervalo, falhas de renovação, tempo restante do lease no momento de cada efeito, número de escritas recusadas por token antigo, partições por instância e itens reentregues.
- Alertas: lacuna acima da meta; trocas acima da linha de base (indica flapping por rede ou prazo curto); renovação funcionando mas progresso parado (líder travado segurando o posto); escritas recusadas por fencing acima de zero em estado estável (houve dois líderes).
- Registro de auditoria de aquisição, perda e liberação, com identidade e motivo, para reconstruir incidentes.
- O sinal serve a operação e ao diagnóstico, não à decisão: nenhum código deve consultar "quem é o líder?" e agir como se a resposta fosse garantida; a decisão de agir é sempre a posse verificada com margem no momento do efeito. Ver [15-diagnostico-de-problemas-de-concorrencia](./15-diagnostico-de-problemas-de-concorrencia.md) e [observabilidade-e-operacao](../observabilidade-e-operacao/).

## Checklist

**Ao planejar**

- [ ] Classifiquei cada posto como eficiência ou correção.
- [ ] Verifiquei se idempotência, restrição de unicidade ou bloqueio otimista dispensam a eleição.
- [ ] Defini a granularidade do posto (global, por partição, por item) e justifiquei.
- [ ] Escolhi armazém de lease compatível com a finalidade (consistente para correção).
- [ ] Defini prazo, intervalo de renovação, margem de segurança e meta de recuperação com números.
- [ ] Defini token monotônico e quem o verifica em cada recurso protegido.
- [ ] Defini o comportamento de cada operação ao perder o lease (parar, abandonar, refazer).
- [ ] Defini onde ficam checkpoint e estado do trabalho (durável, acessível a qualquer candidata).
- [ ] Defini o protocolo de desligamento ordenado e o prazo de graça do ambiente.
- [ ] Defini política de redistribuição (cota, passo, histerese) se houver partições.
- [ ] Defini teto de tentativas e destino de itens problemáticos se houver reivindicação.
- [ ] Defini métricas, alertas e auditoria do posto.

**Ao revisar**

- [ ] Todo efeito externo é idempotente ou protegido por token.
- [ ] Nenhum efeito é iniciado sem verificação de validade do lease com margem.
- [ ] Renovação do lease está atrelada ao trabalho, não a uma tarefa de fundo independente.
- [ ] Prazo medido com relógio monotônico local, contado do início do pedido de renovação.
- [ ] Perda do lease cancela o trabalho de modo síncrono e visível.
- [ ] Liberação do lease acontece depois de parar ou checkpointar, nunca antes.
- [ ] Identidade da instância é única e estável.
- [ ] Nome do lease é escopado por componente e ambiente.
- [ ] Teste simulando pausa longa no meio de um efeito demonstra que o executor antigo é recusado.
- [ ] Teste de dois executores simultâneos demonstra resultado correto.
- [ ] Item reentregue enquanto o primeiro dono ainda processa não causa efeito duplicado.
- [ ] Reconciliação periódica existe para o que escapou.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tarefa periódica roda duplicada em várias réplicas após escalar | Adote lease por disparo, ou deduplicação por registro de execução com chave da janela |
| Líder "verifica se é líder" no início e executa por minutos sem reverificar | Verifique a validade antes de cada efeito e cancele ao perder o lease |
| Renovação do lease em tarefa de fundo; trabalho travado, lease continua renovando | Atrele renovação ao progresso ou à mesma linha de execução |
| Lease em armazém sem escrita condicional consistente usado para proteger dado crítico | Use armazém consistente e fencing, ou torne o trabalho idempotente |
| Dois líderes corrompem um recurso depois de pausa longa | Token monotônico verificado pelo recurso; recusar token antigo |
| Líder usa relógio de parede para saber se o lease vale | Relógio monotônico local, com margem |
| Desligamento libera o lease antes de parar o trabalho | Parar, checkpointar, depois liberar |
| Desligamento sem liberar; sucessor espera um prazo inteiro em toda implantação | Liberação explícita no término ordenado; reservas com intervalo de tentativa curto |
| Troca de líder em cascata a cada implantação | Atualizar reservas antes; líder por último |
| Líder com estado só em memória, perdido na troca | Checkpoint durável acessível às candidatas |
| Prazo muito curto causa trocas espúrias sob carga | Alargar o prazo conforme pior atraso mais pausa tolerada; aumentar margem |
| Prazo muito longo deixa o sistema parado por minutos após falha | Reduzir o prazo mantendo margem; liberar explicitamente em saída planejada |
| Todas as instâncias disputam o lease no mesmo instante, em manada | Atraso aleatório entre tentativas |
| Líder global executa todo o trabalho e vira gargalo | Líder só coordena; particionar o posto |
| Uma instância acumula todas as partições ao subir primeiro | Cota justa e limite por instância |
| Redistribuição em massa a cada entrada ou saída | Passo pequeno, histerese e limite de taxa |
| Item reentregue repetidamente, nunca sai da fila | Contador de entregas, teto e fila de falhas |
| Prazo de visibilidade fixo menor que o processamento de itens longos | Extensão periódica até teto; quebrar em etapas |
| Consumidor conclui item reentregue e apaga o resultado do segundo dono | Recibo da reivindicação vigente; conclusão idempotente |
| Eleição própria por batimentos e "mate o outro" | Usar lease sobre armazém consistente ou serviço de coordenação existente |
| Eleição de líder usada para serializar acesso a um dado qualquer | Bloqueio otimista ou restrição de unicidade |
| Ninguém sabe quem é o líder nem há quanto tempo está parado | Expor identidade, versão, idade do progresso e alertar lacuna e flapping |
| Código decide agir consultando "sou líder?" em campo local sem verificar margem | Decisão baseada em posse verificada com margem no instante do efeito |

## Exemplo agnóstico

Pseudocódigo de um posto de processo único com fencing e perda de lease segura. `armazem.adquirir` e `armazem.renovar` são operações condicionais atômicas. A versão do lease cresce a cada aquisição, não muda na renovação nem volta atrás na liberação, e serve de token de fencing. `recurso` e `banco` guardam o maior token por posto e recusam token menor na mesma operação da escrita ([tópico 12](./12-locks-distribuidos-leases-e-fencing-tokens.md)).

```
const PRAZO          = 30s        // validade do lease
const INTERVALO      = PRAZO / 3  // renovação
const LIMITE_CHAMADA = 2s         // prazo de cada chamada ao armazém de lease
const LIMITE_EFEITO  = 4s         // prazo de cada efeito externo
const MARGEM         = 5s         // maior que LIMITE_EFEITO

funcao rodarPosto(nomePosto, identidade, trabalho):
  enquanto aplicacao_ativa:
    t0 = relogio_monotonico()                       // contado do início do pedido
    posse = armazem.adquirir(nomePosto, identidade, PRAZO, limite = LIMITE_CHAMADA)
    se posse == SEM_RESPOSTA:                       // a concessão pode ter ocorrido: verificar
      posse = armazem.posseVigente(nomePosto, identidade, limite = LIMITE_CHAMADA)
        // nulo se o dono é outro ou se também não houver resposta; t0 continua o do primeiro pedido
    se posse != nulo:                               // nulo se ocupado
      // posse = { nome, identidade, versao, valido_ate, renovar_em }
      posse.valido_ate = t0 + PRAZO
      posse.renovar_em = t0 + INTERVALO
      tentar:
        trabalho(posse)
      finalmente:                                   // o trabalho já parou
        armazem.liberar(nomePosto, identidade, posse.versao, limite = LIMITE_CHAMADA)
          // condicional na versão: sem efeito se o posto já é de outro
    se aplicacao_ativa: dormir(INTERVALO + aleatorio(0, INTERVALO))

// chamada pelo próprio trabalho, entre unidades: se ele travar, a renovação para junto
funcao manterPosse(posse):
  se relogio_monotonico() >= posse.renovar_em:
    t0 = relogio_monotonico()
    r = armazem.renovar(posse.nome, posse.identidade, posse.versao, PRAZO, limite = LIMITE_CHAMADA)
    se r == PERDIDO: retornar falso
    se r == OK:
      posse.valido_ate = t0 + PRAZO                 // nunca a hora da resposta
      posse.renovar_em = t0 + INTERVALO
    // sem resposta: valido_ate não avança; tenta de novo na próxima chamada
  retornar tempoRestante(posse) > 0

funcao tempoRestante(posse):
  retornar posse.valido_ate - relogio_monotonico() - MARGEM

// trabalho do líder: idempotente, com checkpoint, fencing e verificação antes do efeito
funcao trabalhoDoLider(posse):
  // registra o token antes de ler o estado: daqui em diante o líder antigo é recusado
  se recurso.assumir(posse.nome, posse.versao, limite = LIMITE_CHAMADA) != OK: retornar
  se banco.assumir(posse.nome, posse.versao, limite = LIMITE_CHAMADA) != OK: retornar

  falhas = 0
  enquanto aplicacao_ativa:
    unidade = proximaUnidadePendente(limite = LIMITE_CHAMADA)   // lida do estado durável
    se nao manterPosse(posse): retornar             // perdeu o posto ou a margem: parar
    se unidade == nulo: dormir(1s); continuar

    r = recurso.aplicar(posse.nome, unidade.id, unidade.dados,
                        token = posse.versao, limite = LIMITE_EFEITO)
      // recusa token menor que o maior já visto e é idempotente por unidade.id
    se r == TOKEN_ANTIGO: retornar
    se r == SEM_RESPOSTA:                           // sem checkpoint: a unidade será repetida
      falhas = falhas + 1
      se falhas >= MAX_FALHAS: retornar             // sem progresso: cede o posto em vez de renovar
      continuar
    falhas = 0
    se banco.gravarCheckpoint(posse.nome, unidade.id, token = posse.versao,
                              limite = LIMITE_CHAMADA) == TOKEN_ANTIGO: retornar
```

Variante com partições (um lease por partição, com redistribuição por cota):

```
ciclo a cada INTERVALO / 2:
  // renovar o que é meu, só se a partição progride
  para cada posse em minhasPosses:
    se semProgresso(posse, LIMITE_SEM_PROGRESSO) ou nao manterPosse(posse):
      pararProcessamento(posse); minhasPosses.remover(posse)   // o lease expira sozinho

  leases = armazem.listarLeases()
  vivos  = donosDistintos(leases onde nao expirado) ∪ {eu}   // conto mesmo sem ter lease
  alvo   = teto(totalPartições / |vivos|)

  // adquirir livres até o alvo
  para p em leases onde livre ou expirado, enquanto |minhasPosses| < alvo:
    assumirPosse(armazem.adquirir(p.chave, eu, PRAZO))         // condicional; pode perder a disputa

  // sem livres suficientes: tomar UMA partição por ciclo de quem tem mais
  doador = donoComMaisPartições(leases onde nao expirado)
  se |minhasPosses| < alvo e quantidade(doador) - |minhasPosses| >= 2:
    p = escolherParticao(doador)
    assumirPosse(armazem.tomar(p.chave, eu, p.versao, PRAZO))  // condicional na versão lida; incrementa a versão

  // semProgresso: há trabalho pendente na partição e nada concluído no período
  // assumirPosse: se obteve, valido_ate e renovar_em contam do início do pedido,
  //   registra o token no recurso, lê o checkpoint e só então processa
  // o processamento verifica tempoRestante(posse) antes de cada efeito, como acima;
  //   valido_ate é lido por ele e escrito pelo ciclo: variável atômica
  // desligamento: parar, checkpoint, liberar cada partição antes de sair
```

Reivindicação de item com prazo:

```
itens = fila.reivindicar(max = 10, prazo = 60s)    // cada item vem com recibo
para cada item em itens:
  se item.entregas > LIMITE: filaDeFalhas.mover(item); continuar
  iniciar processamento idempotente por item.id
  a cada 20s enquanto processa: fila.estender(item.recibo, +60s, ate_o_teto)
  ao concluir: fila.remover(item.recibo)           // recibo vencido => recusado/ignorado
  em erro:     fila.devolver(item.recibo)          // visível de novo
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 23 "Managing Critical State: Distributed Consensus for Reliability" — https://sre.google/sre-book/managing-critical-state/ — embasa: eleição de líder equivalente a consenso, falha de heartbeats e gossip em split-brain, leases renováveis com tempo limite, fila com reivindicação sob lease, monitorar existência do líder e taxa de trocas.
- Unmesh Joshi, *Patterns of Distributed Systems*, padrões Leader and Followers e Lease (versão publicada no catálogo de padrões) — https://martinfowler.com/articles/patterns-of-distributed-systems/lease.html e https://martinfowler.com/articles/patterns-of-distributed-systems/leader-follower.html — embasa: lease como acesso exclusivo com prazo, renovação periódica pelo dono, líder único que decide e propaga. As páginas abertas cobrem problema e solução em resumo; detalhes de eleição, batimentos e relógio estão nos capítulos do livro (não abertos: citados por conhecimento consolidado).
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 "The Trouble with Distributed Systems" (seção sobre locks, leases e fencing) e cap. 9 (não aberto: citado por conhecimento consolidado; as regras de pausa de processo, token de fencing e relógios são confirmadas pela fonte aberta de Kleppmann abaixo).

**Artigos/papers**

- Martin Kleppmann, *How to do distributed locking* — https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html — embasa: lock por eficiência versus por correção, pausa de processo após expiração do lease, verificação antes de escrever não basta, token de fencing monotônico verificado pelo recurso.
- Mike Burrows, *The Chubby Lock Service for Loosely-Coupled Distributed Systems* (OSDI 2006), resumo — https://research.google/pubs/the-chubby-lock-service-for-loosely-coupled-distributed-systems/ — embasa: serviço de coordenação com locks de granularidade grossa como base de eleição; só o resumo foi aberto.

**Blogs**

- Amazon Builders' Library, *Leader election in distributed systems* — https://builder.aws.com/content/3Ev0vH0hfkcUizISUWYTvHibtcp/leader-election-in-distributed-systems — embasa: impossibilidade de garantir exatamente um líder, idempotência como tolerância a dois líderes, tempo local em vez de relógio sincronizado, não renovar lease em fio de fundo, verificar tempo restante antes de efeitos, trilha de auditoria, custo de líder em implantações parciais, sharding para reduzir raio de impacto, alternativas (APIs idempotentes, bloqueio otimista).

**Sites/guias de referência**

- Microsoft Learn, padrão *Leader Election* — https://learn.microsoft.com/en-us/azure/architecture/patterns/leader-election — embasa: parar trabalho quando posse não pode ser confirmada, recusa de escritas do líder antigo pelo recurso, meta de failover medida, liberar antes de reduzir escala, monitorar progresso além da renovação, líder por partição, quando evitar o padrão.
- Documentação de orquestrador de contêineres, *Leases* — https://kubernetes.io/docs/concepts/architecture/leases/ — embasa: lease com identidade do dono, duração e instante de renovação; nome do lease escopado por componente; takeover aguarda o prazo sem liberação; liberação na saída acelera a sucessão.
- Documentação de serviço de fila gerenciada, *Visibility timeout* — https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html — embasa: reivindicação com prazo de visibilidade, extensão periódica, teto absoluto, entrega pelo menos uma vez, fila de itens com falha repetida, bloqueio por grupo em fila ordenada.
- Documentação de biblioteca consumidora de fluxo particionado, *KCL 1.x and 2.x information* — https://docs.aws.amazon.com/streams/latest/dev/shared-throughput-kcl-consumers.html — embasa: tabela de leases por partição com dono, contador de versão e checkpoint; líder único para sincronizar leases com as partições; auditoria periódica de lacunas; ordem pai e filha.
