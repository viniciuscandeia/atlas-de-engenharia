---
assunto: infraestrutura-e-runtime
topico: orquestracao-de-conteineres
resumo: "Como um orquestrador converte declarações em cargas em execução por laços de reconciliação e agendamento, quais tipos de carga existem, como compor contêineres no mesmo grupo e quando o orquestrador é excesso."
quando_ler: "ao escolher o tipo de carga para um componente, ao definir posicionamento, espalhamento e prioridade de réplicas, ao desenhar contêiner auxiliar ou inicializador, ou ao decidir se adotar um orquestrador."
relacionados: [infraestrutura-e-runtime/04-isolamento-e-virtualizacao, infraestrutura-e-runtime/05-imagens-de-conteiner, infraestrutura-e-runtime/07-gestao-de-recursos-do-processo, infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao, infraestrutura-e-runtime/11-desligamento-gracioso, infraestrutura-e-runtime/12-armazenamento-no-runtime, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/23-descoberta-de-servicos, infraestrutura-e-runtime/28-manutencao-e-atualizacao-da-plataforma-de-execucao, infraestrutura-e-runtime/29-antipadroes-e-criterios-de-escolha-em-infraestrutura]
---
# Orquestração de contêineres: agendamento, reconciliação e tipos de carga

## Conceitos

**Orquestrador.** Sistema que recebe uma declaração do estado desejado (quantas cópias de qual carga, com que requisitos e restrições) e trabalha continuamente para que o estado real coincida com ela. O usuário não diz "execute isto na máquina 7"; diz "quero 5 réplicas disso, espalhadas, com esta prioridade". Quem decide onde e quando executar, e quem repõe o que falha, é o orquestrador.

**Plano de controle e nós.** O plano de controle guarda o estado desejado e o observado em um repositório consistente e replicado, expõe uma API única e abriga os controladores e o agendador. Os nós executam as cargas por meio de um agente local que recebe ordens, executa contêineres e reporta o estado. O agente do nó continua mantendo as cargas em execução mesmo se perder contato com o plano de controle; as cargas não caem só porque o plano de controle ficou indisponível.

**Laço de reconciliação (controlador).** Laço sem fim que compara o estado desejado (campo de especificação de um objeto) com o estado observado e emite ações para reduzir a diferença. Propriedades que importam:

- É dirigido por nível, não por evento: o controlador olha "quantas réplicas existem agora versus quantas deveriam existir", portanto sobrevive a eventos perdidos, reinícios e execução duplicada. Ações devem ser idempotentes.
- Cada controlador cuida de um aspecto e posse é explícita: um controlador só mexe em objetos que carregam sua marca de propriedade (rótulos e referência ao dono). Um controlador de tarefas não apaga cargas criadas por um controlador de serviços.
- Controladores agem por meio da API (criam e removem objetos; outros componentes agendam e executam). Alguns agem direto em recursos externos (por exemplo, provisionar máquinas) e reportam o estado de volta.
- O sistema nunca está "estável" de forma definitiva; assume-se mudança constante e converge-se continuamente.

**Agendador.** Componente que atribui cada carga pendente a um nó. Funciona em duas fases:

1. **Filtragem (viabilidade):** descarta nós que não podem receber a carga (recursos insuficientes, restrições duras de afinidade, marcas de repulsão não toleradas, volumes inacessíveis). Nesta fase, recursos ocupados por cargas de menor prioridade que podem ser expulsas contam como disponíveis.
2. **Pontuação:** ordena os nós viáveis por critérios ponderados (preferências do usuário, espalhamento por domínios de falha, qualidade de empacotamento, presença local da imagem, mínimo de preempções) e escolhe o melhor.

O agendador decide apenas no momento da criação. Depois que a carga foi posicionada, ele não a move: mudanças posteriores no cluster (novos nós, rótulos alterados, fragmentação) não corrigem posicionamentos antigos. Um componente opcional de redistribuição pode expulsar cargas para que sejam reposicionadas, evitando cargas críticas, sem controlador dono, com armazenamento local e agentes por nó.

**Unidade de agendamento: grupo de contêineres coagendados.** Conjunto de um ou mais contêineres que são sempre colocados no mesmo nó, compartilham rede local (comunicação por endereço de loopback), volumes e ciclo de vida de agendamento. É a base dos padrões de composição (seção Regras) e equivale, historicamente, à reserva de recursos de um nó dentro da qual várias tarefas rodam juntas. Sem essa abstração, os padrões de auxiliar acoplado, embaixador e adaptador não existem.

**Tipos de carga.** O orquestrador oferece controladores especializados porque cada necessidade tem semântica distinta de reposição, identidade e término:

| Tipo | Semântica | Roda até | Identidade |
|---|---|---|---|
| Serviço de longa duração (réplicas intercambiáveis) | mantém N réplicas; repõe as que morrem | ser parado | nenhuma; qualquer réplica substitui outra |
| Tarefa até a conclusão | executa até sucesso; repete em falha; permite N conclusões e paralelismo | terminar | nenhuma (ou índice, se indexada) |
| Tarefa periódica | cria uma tarefa até a conclusão a cada gatilho temporal | ser parada | nenhuma |
| Agente por nó | exatamente uma instância em cada nó elegível; acompanha entrada e saída de nós | ser parado | o nó |
| Carga com identidade estável | réplicas numeradas, nome de rede estável, volume próprio por réplica, criação e atualização ordenadas | ser parada | ordinal estável |

**Agrupamento lógico e cotas.** Espaços de nomes (ou equivalente) agrupam objetos de uma equipe ou ambiente, delimitam escopo de nomes e de permissões. Cotas por espaço de nomes limitam soma de recursos reservados, contagem de objetos e consumo por faixa de prioridade. Cota é controle de admissão: pedido que excede a cota é rejeitado na criação, não fica pendente. Rótulos (pares chave-valor arbitrários) agrupam e selecionam objetos de forma flexível e substituem hierarquias rígidas de "job" como único agrupador.

**Extensão por controladores próprios.** Objetos de tipo novo (definidos pelo usuário) mais um controlador que os reconcilia permitem codificar conhecimento operacional (instalar, escalar, fazer backup, atualizar um sistema com estado) sem alterar o orquestrador. É o "padrão de operador".

**Por que isto existe.** Com dezenas ou centenas de processos, escolher nó à mão, reiniciar o que falha, reequilibrar após falha de máquina e impor prioridades não é gerenciável por humanos. O orquestrador troca controle manual por política declarativa e laços automáticos, ao custo de uma plataforma complexa.

## Regras

### Declaração e reconciliação

1. **DEVE** descrever o sistema como estado desejado versionado e deixar controladores convergirem, em vez de executar comandos imperativos em cargas vivas. Porque: reconciliação por nível recupera de falhas e deriva; comandos pontuais deixam divergência silenciosa.
2. **DEVE** escrever qualquer controlador próprio de forma idempotente, dirigido por nível, com marca de posse explícita nos objetos que cria. Porque: eventos se perdem e reconciliações repetem; sem posse, dois controladores brigam pelo mesmo objeto.
3. **DEVE** declarar requisitos de recursos de cada contêiner (detalhe no tópico [gestão de recursos do processo](./07-gestao-de-recursos-do-processo.md)). Porque: o agendador só enxerga o declarado; sem isso o posicionamento é cego e a ocupação do nó, imprevisível.
4. **EVITAR** carga avulsa sem controlador dono (grupo de contêineres criado diretamente). Porque: se o nó cair, ninguém recria; a redistribuição também não a move.
5. **EVITAR** contar com o agendador para reequilibrar depois. Porque: ele decide uma vez; use espalhamento declarado e, se necessário, redistribuição periódica e consciente.

### Escolha do tipo de carga

6. **DEVE** usar serviço de longa duração para componentes sem estado local relevante, com réplicas intercambiáveis. Porque: qualquer réplica pode morrer e ser reposta em outro nó sem perda.
7. **DEVE** usar carga com identidade estável apenas quando a aplicação exige ao menos uma destas: nome de rede estável por réplica, volume persistente próprio, ordem de criação ou atualização. Porque: custa mais (volumes ficam ao apagar, atualização ordenada pode travar e exige intervenção). Detalhes de armazenamento em [armazenamento no runtime](./12-armazenamento-no-runtime.md).
8. **DEVE** usar tarefa até a conclusão para trabalho finito (migração, lote, processamento de fila com N consumidores), com política de reinício de falha explícita e tarefa idempotente. Porque: o controlador reexecuta em outro nó após falha, então repetição deve ser segura. Semântica de jobs de fundo e filas em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).
9. **DEVE** usar tarefa periódica para gatilho temporal, com política explícita para execuções sobrepostas, perdidas e atrasadas. Porque: o gatilho pode disparar duas vezes ou falhar em disparar; a tarefa criada precisa suportar ambos.
10. **DEVE** usar agente por nó para funções que precisam existir em todo nó (coleta de logs e métricas, rede, armazenamento, segurança do nó), com prioridade alta. Porque: o controlador acompanha entrada e saída de nós sozinho; contar réplicas à mão falha ao escalar o cluster.
11. **EVITAR** forçar carga com estado em serviço intercambiável com volume compartilhado "para simplificar". Porque: perde-se identidade, ordem e isolamento de dados por réplica.
12. **EVITAR** usar agente por nó para aplicações de negócio. Porque: a cardinalidade passa a depender do tamanho do cluster, não da demanda.

### Posicionamento

13. **DEVE** começar pela restrição mais fraca que atenda ao requisito: preferência (suave) antes de exigência (dura). Porque: restrições duras em excesso deixam cargas pendentes para sempre e criam recursos encalhados (por exemplo, memória livre sem CPU livre no mesmo nó).
14. **DEVE** usar seleção de nó por rótulo ou afinidade de nó quando a carga depende de característica do nó (tipo de hardware, zona, disco local). Porque: expressa dependência carga-nó de forma declarativa e portátil.
15. **DEVE** usar marca de repulsão no nó mais tolerância na carga quando o nó deve ser reservado (hardware caro, nós dedicados a uma equipe, nós problemáticos) e combinar com afinidade de nó para atrair a carga certa. Porque: repulsão mantém as demais cargas fora sem alterá-las; afinidade sozinha não exclui terceiros.
16. **DEVE** espalhar réplicas de serviços críticos entre domínios de falha (nó, rack, zona, região) usando restrição de espalhamento com assimetria máxima 1 por domínio relevante, escolhendo suave (agenda mesmo assim) para serviço sem estado e estrita (não agenda se violar) só quando concentrar réplicas é pior que ficar com menos delas, como em quórum. Porque: réplicas no mesmo domínio falham juntas; mas, com o domínio caído e seus nós ainda registrados, a restrição estrita pode impedir as substitutas de subir nos domínios sadios.
17. **DEVERIA** preferir restrição de espalhamento a antiafinidade dura por domínio. Porque: antiafinidade é binária (no máximo uma réplica por domínio), logo trava o escalonamento quando réplicas superam domínios; espalhamento admite balanceamento.
18. **DEVERIA** usar afinidade entre cargas (colocar junto) só quando latência ou localidade de dados justificarem, e antiafinidade para separar cargas que competem por recurso ou que são ponto único de falha em conjunto. Porque: afinidade entre cargas é cara para o agendador e acopla posicionamento.
19. **EVITAR** afinidade e antiafinidade entre cargas em clusters grandes (centenas de nós ou mais) sem medir. Porque: o custo de avaliar rótulos de outras cargas degrada a taxa de agendamento.
20. **EVITAR** fixar a carga diretamente em um nó pelo nome. Porque: contorna o agendador e as marcas de repulsão de agendamento, e prende a carga a um ponto único de falha.
21. **DEVE** garantir que todos os nós tenham os rótulos de domínio usados nas restrições (zona, rack). Porque: nó sem o rótulo causa comportamento imprevisível na restrição.
22. **DEVE** usar rótulos que o agente do nó não consegue alterar quando o rótulo implementa isolamento. Porque: um nó comprometido poderia se autorrotular para atrair cargas sensíveis.
23. **DEVERIA** manter pelo menos tantas posições viáveis quantas réplicas, e ao menos 2 a 3 domínios. Porque: espalhamento estrito com poucos domínios deixa réplicas pendentes quando um deles está cheio ou indisponível.

### Prioridade e preempção

24. **DEVE** definir poucas classes de prioridade com significado documentado (por exemplo: sistema, crítica de negócio, padrão, lote, oportunista) e atribuir classe a toda carga. Porque: sem prioridade, a falta de capacidade é decidida por ordem de chegada.
25. **DEVE** deixar cargas de lote e oportunistas em prioridade baixa e permitir que sejam expulsas, tratando-as como idempotentes e retomáveis. Porque: é o que permite alta utilização: carga de prioridade alta pode ocupar capacidade de carga de prioridade baixa quando necessário.
26. **DEVERIA** usar classe sem preempção (entra na frente da fila, mas não expulsa) para cargas importantes que podem esperar. Porque: evita expulsões em cascata e interrupção de terceiros.
27. **DEVE** restringir quem pode criar cargas nas prioridades mais altas (por cota por faixa de prioridade e controle de acesso). Porque: usuário não confiável com prioridade máxima expulsa ou bloqueia o resto do cluster.
28. **EVITAR** permitir que cargas da mesma faixa alta expulsem umas às outras. Porque: gera cascatas de preempção (A expulsa B, que expulsa C...); a prática de produção é proibir preempção dentro da faixa de produção.
29. **DEVE** considerar que a expulsão envia aviso de término e dá tempo limitado para limpeza (ver [desligamento gracioso](./11-desligamento-gracioso.md)). Porque: expulsão sem aviso perde requisições em andamento. Interrupções voluntárias de nós ficam em [manutenção da plataforma](./28-manutencao-e-atualizacao-da-plataforma-de-execucao.md).

### Composição de contêineres no mesmo grupo

30. **DEVE** usar **inicializador** (executa antes da aplicação, em sequência, cada um até sucesso) para pré-condições: ajustar permissões, gerar configuração a partir de modelo, baixar dados iniciais para um volume, esperar dependência, preparar esquema. Porque: separa ferramentas e privilégios de inicialização da imagem da aplicação, reduz superfície de ataque e dá ciclo de vida próprio.
31. **DEVE** tornar o inicializador idempotente. Porque: se um falha, o grupo reinicia e todos rodam de novo.
32. **EVITAR** inicializador que espera dependência indefinidamente como única proteção de disponibilidade. Porque: a dependência pode cair depois da partida; a aplicação ainda precisa tolerar falha da dependência (ver [verificações de saúde e prontidão](./10-verificacoes-de-saude-e-prontidao.md)).
33. **DEVE** usar **auxiliar acoplado** (sidecar: executa junto, mesmo ciclo de vida de agendamento) para estender a aplicação sem alterá-la: envio de logs, sincronização de conteúdo, coleta e enriquecimento de telemetria, renovação de credenciais, proxy de malha. Porque: o contêiner é unidade de contabilização de recursos, de empacotamento, de reuso, de contenção de falha e de implantação independente.
34. **DEVE** usar **embaixador** (proxy local de saída: a aplicação fala com localhost, o proxy fala com o mundo) para encapsular roteamento, particionamento, TLS, repetições e disjuntor de acesso a serviços remotos, em especial para aplicações legadas ou em várias linguagens. Porque: um componente reusável substitui bibliotecas por linguagem; permite testar a aplicação isolada com uma instância real local.
35. **DEVE** usar **adaptador** (expõe visão homogênea da aplicação ao mundo: métricas, logs, formato de saída) quando aplicações heterogêneas precisam de interface única de monitoramento. Porque: o inverso do embaixador, padroniza sem alterar a aplicação.
36. **DEVE** garantir ordem de partida e de término do auxiliar em relação à aplicação (auxiliar sobe antes e cai depois) usando suporte nativo de auxiliar de longa duração, não atraso manual. Porque: evita disputa em que a aplicação usa o proxy ainda inexistente ou já encerrado.
37. **DEVE** garantir que auxiliar em tarefa até a conclusão não impeça a conclusão da tarefa. Porque: um auxiliar que nunca termina mantém a tarefa para sempre ativa.
38. **EVITAR** auxiliar quando a comunicação com a aplicação é frequente e sensível à latência, a aplicação é pequena (custo do auxiliar por réplica supera o benefício), o componente precisa escalar de forma independente ou a plataforma já oferece a função. Porque: auxiliar soma consumo de recursos por réplica, latência e matriz de versões; nesses casos, use biblioteca, serviço separado ou agente por nó. Ver [proxies e proxy reverso](./21-proxies-e-proxy-reverso.md).
39. **DEVE** reservar recursos próprios para cada contêiner auxiliar. Porque: o auxiliar disputa CPU e memória com a aplicação; sem limite, uma falha do auxiliar derruba o grupo.
40. **EVITAR** colocar no mesmo grupo contêineres que precisam escalar de forma diferente. Porque: o grupo escala como unidade; o componente de escala diferente deve ser carga própria.

### Agrupamento, cotas e extensão

41. **DEVE** isolar equipes, ambientes ou inquilinos em espaços de nomes com cota de recursos, de objetos e por prioridade, mais permissões por espaço. Porque: sem cota, um consumidor esgota o cluster; com a cota, o excesso é rejeitado na hora.
42. **DEVE** exigir, onde houver cota de recursos, que toda carga declare requisitos (ou fornecer valores padrão por política). Porque: cota de reserva não consegue contabilizar carga sem declaração.
43. **DEVERIA** codificar operações repetitivas de sistemas complexos (provisionar, escalar, fazer backup, atualizar com migração de esquema) em controlador próprio mais tipo declarativo próprio, depois de procurar uma solução existente. Porque: o laço de reconciliação já é o mecanismo certo; evita runbooks manuais.
44. **EVITAR** controlador próprio para lógica que cabe em tarefa periódica ou em um tipo de carga existente. Porque: cada controlador é software crítico a ser operado, versionado e monitorado.
45. **DEVERIA** manter superfície de depuração aberta: eventos, estado e motivos de pendência acessíveis a quem opera as cargas. Porque: "autoatendimento" na investigação foi lição central de operação em grande escala.

### Quando adotar

46. **DEVE** avaliar o custo operacional do orquestrador (plano de controle, atualizações de versão, rede, armazenamento, segurança, observabilidade, competências da equipe) antes de adotar. Porque: a complexidade é real e permanente. Critérios consolidados em [antipadrões e critérios de escolha em infraestrutura](./29-antipadroes-e-criterios-de-escolha-em-infraestrutura.md).
47. **DEVERIA** preferir serviço gerenciado de plano de controle, ou um modelo de computação de nível mais alto, quando a equipe não precisa operar o plano de controle ([modelos de computação](./03-modelos-de-computacao-e-criterios-de-escolha.md)). Porque: transfere a operação do componente mais difícil.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Componente sem estado local, réplicas intercambiáveis, executa para sempre | Serviço de longa duração | Avalie o tipo seguinte |
| Trabalho finito, com início e fim | Tarefa até a conclusão; use contagem de conclusões e paralelismo para lotes; idempotência obrigatória | Se é gatilho temporal, tarefa periódica |
| Gatilho por horário ou intervalo | Tarefa periódica com política de sobreposição, atraso e perda definida | Se o gatilho é evento ou fila, consumidores em serviço ou tarefa disparada por evento |
| Função que precisa rodar em todo nó (ou nos nós elegíveis) | Agente por nó com prioridade alta e tolerância às marcas de repulsão de nós | Serviço de longa duração com N réplicas |
| Réplicas precisam de nome estável, volume próprio ou ordem | Carga com identidade estável (leia o tópico de armazenamento antes) | Serviço de longa duração; dados em serviço externo gerenciado |
| Réplica deve sobreviver à falha de uma zona | Serviço sem estado: espalhamento suave por zona, assimetria 1, réplicas >= zonas, reserva de capacidade em cada zona e redistribuição quando a zona voltar. Quórum: espalhamento estrito | Se há uma só zona, espalhar por nó e aceitar o risco registrado |
| Poucos domínios e muitas réplicas | Espalhamento suave | Antiafinidade dura apenas se for "no máximo uma por domínio" |
| Carga exige hardware ou região específica | Afinidade de nó (dura) para exigência; suave para preferência | Seleção simples por rótulo |
| Nós reservados a uma classe de cargas | Repulsão no nó + tolerância e afinidade na carga | Pool de nós separado |
| Pré-condição de partida (permissão, esquema, baixar dados, esperar) | Inicializador idempotente | Se for tarefa de longa duração, auxiliar acoplado |
| Função de apoio que vive com a aplicação (logs, telemetria, sincronização, proxy) | Auxiliar acoplado com ordem de partida e término garantida | Biblioteca; agente por nó se for um por nó |
| Aplicação legada ou multilíngue precisa de roteamento, TLS e repetição de saída | Embaixador | Malha de serviços, gateway ou biblioteca ([malha](./25-malha-de-servicos.md)) |
| Aplicações heterogêneas precisam de interface única de métricas | Adaptador | Alterar a aplicação, se for código próprio |
| Há capacidade escassa e cargas de importância diferente | Classes de prioridade + cota por prioridade; lote em prioridade baixa | Pedir mais capacidade; reservas sem prioridade só adiam o problema |
| Carga importante, mas pode esperar | Prioridade alta sem preempção | Prioridade alta com preempção, só para crítica real |
| Poucos serviços, equipe pequena, tráfego previsível | Modelo mais simples (máquina virtual com supervisor, plataforma gerenciada de aplicações, execução sem servidor) | Orquestrador gerenciado |
| Dezenas de serviços, várias equipes, necessidade de autorrecuperação e utilização alta | Orquestrador, de preferência com plano de controle gerenciado | Reavaliar a cada crescimento |

> Nota (posição minoritária): parte da prática recente trata o proxy de malha por réplica como custo excessivo e prefere modelo sem auxiliar (agente por nó ou proxy por carga compartilhado). O argumento é o custo de recursos por réplica e a complexidade de ciclo de vida; o contraponto é isolamento por carga e política por réplica. Ambos coexistem; meça o custo antes de generalizar.

> Nota (posição minoritária): a documentação recomenda restrição de espalhamento como mecanismo principal, mas parte da literatura ainda ensina antiafinidade como padrão para "uma réplica por nó". Ambas funcionam; a antiafinidade é adequada quando o requisito é estritamente "no máximo uma por domínio" e o número de domínios supera as réplicas.

## Checklist

**Ao planejar**

- [ ] O tipo de carga foi escolhido pela semântica (intercambiável, finita, periódica, por nó, identidade estável)?
- [ ] Cada contêiner declara requisitos de recursos e tem classe de prioridade?
- [ ] Os domínios de falha estão rotulados e há restrição de espalhamento para serviços críticos (domínios >= réplicas ou espalhamento suave)?
- [ ] Restrições duras foram limitadas ao necessário; há plano para carga pendente por falta de posição viável?
- [ ] Nós especiais usam repulsão e tolerância, e rótulos de isolamento não são alteráveis pelo nó?
- [ ] Funções de apoio estão no padrão certo (inicializador, auxiliar, embaixador, adaptador, agente por nó) e o custo por réplica foi calculado?
- [ ] Tarefas e inicializadores são idempotentes e têm política de reinício, repetição e limpeza de concluídas?
- [ ] Espaços de nomes, cotas (recursos, objetos, prioridade) e permissões definidos por equipe ou ambiente?
- [ ] O custo operacional do orquestrador e a alternativa mais simples foram comparados e registrados?

**Ao revisar**

- [ ] Há alguma carga criada sem controlador dono?
- [ ] Alguma afinidade dura ou antiafinidade dura impede escalar ou recuperar após falha de domínio?
- [ ] Cargas críticas têm prioridade alta; lote e oportunistas podem ser expulsos sem perda?
- [ ] Quem pode usar as prioridades mais altas está restrito?
- [ ] O auxiliar sobe antes e termina depois da aplicação; o auxiliar de tarefa não impede a conclusão?
- [ ] O auxiliar tem recursos próprios e a falha dele não derruba a aplicação sem degradação planejada?
- [ ] Carga com identidade estável tem justificativa (nome, volume ou ordem) e plano para volumes remanescentes?
- [ ] Controlador próprio é idempotente, dirigido por nível, com posse explícita, métricas e eventos?
- [ ] A visibilidade de motivos de pendência e eventos está acessível a quem opera?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cargas pendentes "sem nó viável" após falha de uma zona | Trocar exigências duras por preferências suaves; espalhar com assimetria tolerante; garantir capacidade por domínio |
| Todas as réplicas em um mesmo nó ou zona após reinício em massa | Declarar espalhamento; considerar redistribuição periódica |
| Memória livre inutilizada e CPU esgotada no nó (recursos encalhados) | Reduzir granularidade dos requisitos; misturar perfis de carga; redistribuir |
| Cargas de lote expulsam serviços (ou o contrário) por falta de prioridade definida | Classes de prioridade; lote em prioridade baixa; cota por prioridade |
| Preempção em cascata entre cargas quase da mesma prioridade | Desabilitar preempção dentro da faixa de produção; usar classes sem preempção |
| Carga com identidade estável para aplicação que poderia ser intercambiável | Mover o estado para serviço de dados gerenciado e usar serviço de longa duração |
| Tarefa periódica que dispara execuções sobrepostas e dados duplicados | Política de sobreposição, idempotência, chave de deduplicação |
| Tarefa até a conclusão que nunca termina porque o auxiliar nunca sai | Auxiliar de longa duração com suporte nativo ou encerrar o auxiliar ao fim da tarefa |
| Contêiner único com aplicação, proxy, coletor de logs e cron juntos | Separar em aplicação e auxiliares; cron vira tarefa periódica |
| Auxiliar em cada réplica de uma aplicação minúscula, dobrando o custo | Biblioteca ou agente por nó |
| Inicializador que apenas dorme até a dependência subir e é a única proteção | Aplicação tolera dependência ausente; verificações de prontidão |
| Controlador próprio que cria objetos sem marca de posse e entra em conflito com outro | Posse explícita por rótulo e referência ao dono |
| Cargas fixadas por nome de nó | Rótulo ou afinidade; repulsão para nós dedicados |
| Cluster adotado para três serviços estáticos, com uma pessoa e sem plano de atualização | Modelo mais simples ou plano de controle gerenciado |
| Cota ausente: uma equipe consumiu a capacidade de todas | Cotas por espaço de nomes e por prioridade |

## Exemplo agnóstico

Declaração de um serviço crítico com auxiliar e inicializador, uma tarefa periódica e um agente por nó (pseudocódigo neutro).

```
carga "api-pedidos":
  tipo: servico-de-longa-duracao
  replicas: 6
  prioridade: critica-de-negocio          # preempção permitida contra lote
  grupo-de-conteineres:
    inicializadores:                      # sequenciais, idempotentes
      - nome: gerar-configuracao
        executa: renderizar(modelo -> /dados/config)
    conteineres:
      - nome: aplicacao
        reserva: {cpu: 500m, memoria: 512Mi}
        limite:  {memoria: 512Mi}
      - nome: envio-de-logs               # auxiliar acoplado (ordem: sobe antes, cai depois)
        modo: auxiliar-de-longa-duracao
        reserva: {cpu: 50m, memoria: 64Mi}
      - nome: proxy-de-saida              # embaixador: aplicacao fala com localhost
        modo: auxiliar-de-longa-duracao
        reserva: {cpu: 100m, memoria: 128Mi}
  posicionamento:
    exigir:
      no.possui-rotulo: "pool=geral"
    espalhar:
      - dominio: zona
        assimetria-maxima: 1
        quando-nao-satisfaz: agendar-assim-mesmo   # suave: com uma zona fora, as substitutas sobem nas outras
      - dominio: no
        assimetria-maxima: 1
        quando-nao-satisfaz: agendar-assim-mesmo
    preferir:
      afinidade-de-no: {rotulo: "disco=ssd", peso: 20}

carga "reconciliar-faturas":
  tipo: tarefa-periodica
  agenda: "a cada hora"
  se-ainda-em-execucao: pular             # política de sobreposição explícita
  prazo-de-partida: 300s                  # se atrasar mais, descartar
  modelo-de-tarefa:
    conclusoes: 1
    reinicio-em-falha: reexecutar-ate-3-vezes
    descartar-apos-concluir: 1h
    prioridade: lote                      # baixa; pode ser expulsa; tarefa idempotente

carga "coletor-de-metricas-do-no":
  tipo: agente-por-no
  elegiveis: todos-os-nos
  tolera: [repulsao.no-reservado, repulsao.no-nao-pronto]
  prioridade: sistema

espaco-de-nomes "equipe-pedidos":
  cota:
    soma-reservas-cpu: 40
    soma-reservas-memoria: 80Gi
    contagem-de-cargas: 60
    por-prioridade:
      critica-de-negocio: {contagem: 20}

# Laço do controlador do serviço (conceitual)
repetir sempre:
  desejado = ler(carga.replicas)
  atual    = contar(grupos com dono == carga E vivos)
  se atual < desejado: criar(desejado - atual) grupos pendentes   # o agendador posiciona
  se atual > desejado: remover(atual - desejado)
  atualizar(carga.status)
```

O agendador, para cada grupo pendente, filtra os nós (recursos, rótulo "pool=geral", repulsões, restrições duras de espalhamento, se houver), pontua os viáveis (espalhamento por zona e por nó, preferência por disco rápido, empacotamento) e atribui o melhor. Se nenhum nó é viável e o grupo tem prioridade maior que outros em algum nó, expulsa os de menor prioridade para abrir espaço.

## Referências

**Livros**

- Bilgin Ibryam e Roland Huß, *Kubernetes Patterns*, 2ª ed., capítulos Automated Placement, Batch Job, Periodic Job, Daemon Service, Stateful Service, Init Container, Sidecar, Adapter, Ambassador, Controller e Operator (edição gratuita de divulgação, lida no PDF oficial) — https://www.redhat.com/rhdc/managed-files/cl-oreilly-kubernetes-patterns-ebook-399085-202306-en.pdf — embasa: processo de agendamento, mecanismos de influência (seletor, afinidade de nó, afinidade de cargas, espalhamento, repulsão e tolerância), recursos encalhados, redistribuição, semântica de tarefa e agente por nó, inicializador idempotente.
- Bilgin Ibryam e Roland Huß, *Kubernetes Patterns*, página do livro — https://www.oreilly.com/library/view/kubernetes-patterns-2nd/9781098131678/ — embasa: identificação da obra e sumário (a página retornou acesso negado ao corpo; só o resumo do capítulo apareceu em busca). Também citados por conhecimento consolidado, sem abertura do texto: Brendan Burns, *Designing Distributed Systems* (padrões de contêiner único e multinó), Marko Lukša, *Kubernetes in Action*, Burns/Beda/Hightower, *Kubernetes: Up and Running* (não abertos: citados por conhecimento consolidado; as regras correspondentes estão confirmadas nas fontes abertas acima e abaixo).

**Artigos/papers**

- Verma et al., *Large-scale cluster management at Google with Borg*, EuroSys 2015 — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/43438.pdf (página de resumo: https://research.google/pubs/large-scale-cluster-management-at-google-with-borg/) — embasa: tipos de carga (serviço de produção e lote), faixas de prioridade, cota como controle de admissão, preempção e proibição de preempção dentro da faixa de produção, agendamento em duas fases (viabilidade e pontuação), pior ajuste versus melhor ajuste e modelo híbrido, espalhamento por domínios de falha, agente do nó que continua operando sem o plano de controle, reagendamento de nó sem resposta, reserva de recursos agrupando tarefas auxiliares, lições (agrupamento só por job é restritivo, introspecção).
- Burns e Oppenheimer, *Design patterns for container-based distributed systems*, HotCloud 2016 — https://files.usenix.org/s3fs-public/cdn/hotcloud16_burns.pdf — embasa: contêiner como unidade de encapsulamento, padrões auxiliar acoplado, embaixador e adaptador, cinco benefícios de separar contêineres (recursos, empacotamento, reuso, contenção de falha, implantação) e o custo da matriz de versões, grupo coagendado como requisito.

**Blogs**

- Nenhum blog aberto neste tópico.

**Sites/guias de referência**

- Documentação do Kubernetes, Controllers — https://kubernetes.io/docs/concepts/architecture/controller/ — embasa: laço de controle, estado desejado versus atual, posse por rótulos, controladores próprios.
- Documentação do Kubernetes, Workloads — https://kubernetes.io/docs/concepts/workloads/ — embasa: tipos de carga e quando usar cada um.
- Documentação do Kubernetes, StatefulSets — https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/ — embasa: identidade estável, volume por réplica, limitações.
- Documentação do Kubernetes, Assigning Pods to Nodes — https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/ — embasa: seletor, afinidade de nó, afinidade e antiafinidade entre cargas, chave de topologia, custo em clusters grandes, rótulos não alteráveis pelo nó.
- Documentação do Kubernetes, Pod Topology Spread Constraints — https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/ — embasa: espalhamento por domínio, assimetria máxima, estrita versus suave, nós marcados como indisponíveis contados no cálculo por padrão, número mínimo de domínios.
- Documentação do Kubernetes, Taints and Tolerations — https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/ — embasa: efeitos de repulsão, comparação com afinidade, desvio por atribuição direta de nó.
- Documentação do Kubernetes, Pod Priority and Preemption — https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/ — embasa: classes de prioridade, ordem de agendamento, classe sem preempção, risco de prioridade para usuários não confiáveis.
- Documentação do Kubernetes, Init Containers — https://kubernetes.io/docs/concepts/workloads/pods/init-containers/ — embasa: inicializadores, ordem, falha e reinício, usos.
- Documentação do Kubernetes, Sidecar Containers — https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/ — embasa: ordem de partida e término do auxiliar, uso em tarefas.
- Documentação do Kubernetes, Resource Quotas — https://kubernetes.io/docs/concepts/policy/resource-quotas/ — embasa: espaço de nomes como agrupamento, cotas, rejeição ao exceder.
- Documentação do Kubernetes, Operator pattern — https://kubernetes.io/docs/concepts/extend-kubernetes/operator/ — embasa: tipos próprios mais controladores, tarefas automatizáveis.
- Azure Architecture Center, Sidecar pattern — https://learn.microsoft.com/en-us/azure/architecture/patterns/sidecar — embasa: quando usar e quando evitar auxiliar acoplado.
- Azure Architecture Center, Ambassador pattern — https://learn.microsoft.com/en-us/azure/architecture/patterns/ambassador — embasa: embaixador, repetições seguras só com operações idempotentes, quando evitar.
