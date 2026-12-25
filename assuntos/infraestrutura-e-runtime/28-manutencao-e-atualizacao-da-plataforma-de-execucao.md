---
assunto: infraestrutura-e-runtime
topico: manutencao-e-atualizacao-da-plataforma-de-execucao
resumo: "Como atualizar nós, imagens de máquina e plano de controle sem derrubar cargas: orçamento de interrupção, drenagem, capacidade de sobra, avisos de retirada e propriedades que a aplicação precisa ter."
quando_ler: "ao planejar atualização de nós ou do plano de controle, ao definir orçamento de interrupção de uma carga, ao usar instâncias interrompíveis pelo provedor ou ao revisar se uma aplicação tolera substituição frequente de instâncias"
relacionados: [infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/07-gestao-de-recursos-do-processo, infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao, infraestrutura-e-runtime/11-desligamento-gracioso, infraestrutura-e-runtime/12-armazenamento-no-runtime, infraestrutura-e-runtime/16-infraestrutura-imutavel, infraestrutura-e-runtime/15-infraestrutura-como-codigo, infraestrutura-e-runtime/29-antipadroes-e-criterios-de-escolha-em-infraestrutura, entrega-continua, seguranca-por-design, observabilidade-e-operacao, custo-e-eficiencia, resiliencia-e-tolerancia-a-falhas]
---
# Manutenção e atualização da plataforma de execução

## Conceitos

**Plataforma de execução** é a camada que hospeda as cargas: máquinas (físicas ou virtuais), sistema operacional, agente local de cada nó, plano de controle (agendador, controladores, API de gestão) e componentes de rede e armazenamento. Ela envelhece: o provedor descontinua versões, correções de segurança chegam, imagens de máquina ficam defasadas. Manter a plataforma é uma atividade permanente, não um evento. O objetivo é fazer isso sem que a carga perceba.

**Interrupção** é qualquer evento que tira uma instância de carga de serviço. Dois tipos:

- **Involuntária**: não evitável pela aplicação nem pelo operador. Falha de hardware, queda do hospedeiro, pânico do kernel, partição de rede que isola o nó, despejo por falta de recursos no nó. A plataforma pode apenas reagir (reagendar) e a aplicação precisa tolerar.
- **Voluntária**: iniciada por pessoa ou controlador. Esvaziamento de nó para atualização ou reparo, redução do cluster por autoescalonamento, substituição de nó por imagem nova, realocação para compactar nós, atualização de modelo da carga. É **previsível e controlável**. É onde existe espaço para política.

A distinção importa porque a única proteção que a plataforma consegue oferecer de forma ativa é contra a voluntária. Interrupção involuntária não é bloqueada por nenhum orçamento, mas **consome** o orçamento: se uma instância já caiu por falha, a margem para interrupção voluntária diminui na mesma medida.

**Orçamento de interrupção** é uma declaração, por carga, de quantas instâncias podem estar indisponíveis ao mesmo tempo por interrupção voluntária. Pode ser expresso como mínimo disponível ou como máximo indisponível, em número absoluto ou percentual. Quem executa a manutenção (ferramenta de esvaziamento, autoescalonador, controlador de atualização de nós) **consulta** o orçamento antes de remover cada instância e recua se removê-la o violaria. O orçamento só funciona se a remoção passar pelo caminho que o consulta (uma API de despejo), nunca por exclusão direta.

**Isolamento (cordon) e drenagem (drain)** são as duas operações elementares sobre um nó:

1. *Isolar*: marcar o nó como não elegível para novas instâncias. Nada que já roda é afetado.
2. *Drenar*: pedir o despejo gracioso de cada instância do nó, respeitando orçamento de interrupção e período de desligamento. As instâncias são recriadas em outros nós pelo controlador da carga. Só quando a drenagem termina com sucesso o nó pode ser desligado ou destruído.

**Substituição progressiva** (rolling replacement) é o padrão dominante de atualização: em vez de modificar um nó existente, cria-se um nó novo já na versão desejada (imagem nova), isola-se e drena-se um nó antigo, destrói-se o antigo, e repete-se em lotes pequenos. Isso é a aplicação de infraestrutura imutável ao nó (ver [16-infraestrutura-imutavel](./16-infraestrutura-imutavel.md)). A variante "surge" cria o nó novo **antes** de drenar o antigo, mantendo a capacidade total; a variante "sem surge" drena primeiro e exige folga já existente.

**Compatibilidade de versões (version skew)** é a faixa de diferença de versão que a plataforma suporta entre seus componentes. Normalmente: o componente central (API de gestão) é o mais novo ou igual; os componentes que falam com ele (agentes de nó, controladores, ferramentas de linha de comando) podem estar no mesmo nível ou até N versões menores atrás, nunca à frente. Daí a **ordem de atualização**: plano de controle primeiro, depois agentes de nó. Pular versões menores não é suportado; a atualização passa por cada uma.

**Descontinuação de interfaces** é a remoção, pelo mantenedor da plataforma, de versões de API, campos ou recursos. Uma carga que usa interface removida deixa de funcionar na atualização do plano de controle. O defeito se origina no manifesto da carga, mas só aparece na atualização.

**Instância interrompível pelo provedor** (capacidade ociosa vendida com desconto, ou capacidade sujeita a retomada) pode ser retirada com **aviso curto**, de **30 segundos a 2 minutos conforme o provedor**, entregue em melhor esforço por serviço de metadados local ou por evento. Há provedor cujo padrão é não dar aviso separado: o sinal de desligamento já abre um período de até 30 segundos. Levante o valor do seu provedor antes de fixar o período de desligamento. Equivale a interrupção voluntária *do ponto de vista do provedor* e involuntária do ponto de vista da carga: o orçamento não a bloqueia. A economia dessas instâncias está em [custo-e-eficiência](../custo-e-eficiencia/); aqui só interessa como tolerá-las.

**Rotatividade contínua**: com substituição progressiva, autoescalonamento e instâncias interrompíveis, a vida média de uma instância cai para horas ou dias. A aplicação deve tratar o encerramento de instância como evento rotineiro, não excepcional.

## Regras

### Orçamento de interrupção

1. **DEVE** declarar um orçamento de interrupção para toda carga replicada de produção. Porque: sem ele, a drenagem de nós pode remover todas as réplicas de uma vez.
2. **DEVE** escolher o orçamento a partir da capacidade mínima necessária para atender a demanda (carga sem estado) ou do quórum (carga com consenso): "no mínimo N disponíveis" ou "no máximo 1 indisponível". Porque: o orçamento traduz um requisito de negócio em limite que a plataforma consegue aplicar.
3. **DEVE** permitir pelo menos uma interrupção por vez (nunca "zero indisponíveis" nem "100% disponíveis") em carga que precisa ser atualizada. Porque: orçamento que nunca permite despejo trava toda drenagem e a manutenção fica refém dele.
4. **DEVE** garantir que o número de réplicas seja maior que o mínimo exigido. Porque: com réplicas iguais ao mínimo, o orçamento permite zero interrupções.
5. **DEVE** configurar o orçamento para que instâncias já não saudáveis possam ser despejadas. Porque: se o orçamento exige saúde de todas, uma instância travada impede a drenagem justamente do nó que a hospeda.
6. **DEVE** garantir que cada instância seja coberta por no máximo um orçamento. Porque: orçamentos sobrepostos fazem a plataforma recusar o despejo.
7. **DEVERIA** preferir "máximo indisponível" quando o número de réplicas varia com o autoescalonamento e "mínimo disponível" quando há piso de capacidade fixo. Porque: o primeiro acompanha o tamanho da carga; o segundo protege o piso.
8. **DEVERIA** definir o orçamento de cargas com instância única como incompatível com alta disponibilidade e tratá-las explicitamente: ou replicar, ou aceitar janela de indisponibilidade planejada. Porque: orçamento "zero" numa instância única só empurra o problema para quem for drenar o nó.
9. **EVITAR** usar o orçamento como substituto de projeto tolerante a falhas. Porque: ele não protege de exclusão direta, de falha involuntária nem de atualização gerida pelo próprio controlador da carga.
10. **EVITAR** esperar que o orçamento limite a atualização de versão da aplicação. Porque: esse processo tem controle próprio (ver [entrega-continua](../entrega-continua/)); as instâncias removidas nela só contam no orçamento, sem serem bloqueadas por ele.

### Drenagem e substituição de nós

11. **DEVE** isolar o nó antes de drená-lo e drenar antes de destruí-lo. Porque: isolar impede que a instância despejada volte ao mesmo nó.
12. **DEVE** tratar drenagem que não terminou com sucesso como "nó não está pronto para ser desligado". Porque: instâncias não despejadas seriam mortas abruptamente.
13. **DEVE** esvaziar um nó por vez, ou em lotes cujo tamanho a folga de capacidade e os orçamentos comportem. Porque: drenagens paralelas respeitam o orçamento, mas competem pela mesma capacidade restante.
14. **DEVE** definir tempo máximo de drenagem e política para quando ele estoura (parar e alertar; nunca forçar sem decisão). Exceção decidida de antemão e automática: na retirada pelo provedor, o que o orçamento recusar é encerrado com o período de desligamento antes do fim do aviso (regra 40). Porque: despejo bloqueado por orçamento indica problema real na carga, e forçá-lo normalmente derruba disponibilidade.
15. **DEVE** substituir nós por imagem nova em vez de atualizar pacotes no nó em uso. Porque: elimina deriva de configuração e torna toda atualização reversível pela imagem anterior (ver [16-infraestrutura-imutavel](./16-infraestrutura-imutavel.md)).
16. **DEVE** versionar a imagem de máquina, a configuração de nó e a versão da plataforma no repositório de infraestrutura como código ([15-infraestrutura-como-codigo](./15-infraestrutura-como-codigo.md)). Porque: a atualização vira mudança revisável, reproduzível e desfazível.
17. **DEVERIA** atualizar primeiro um grupo de nós piloto (ou ambiente intermediário com a mesma topologia) e observar antes de estender. Porque: defeitos de imagem ou de agente aparecem com carga real.
18. **DEVERIA** distribuir a substituição entre domínios de falha (zonas) em sequência, não todos ao mesmo tempo. Porque: erro de imagem não deve atingir todas as zonas simultaneamente (ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/)).
19. **DEVERIA** impor idade máxima de nó (por exemplo, substituir todos em N dias) em vez de só reagir a vulnerabilidades. Porque: rotatividade rotineira mantém o procedimento ensaiado e o parque homogêneo; a priorização das correções em si é tema de [seguranca-por-design](../seguranca-por-design/).
20. **EVITAR** que cargas tolerem a marca de "não agendável" do nó isolado, exceto agentes que devem existir em todos os nós. Porque: elas voltariam ao nó em drenagem.
21. **EVITAR** fixar instância num nó específico por nome. Porque: contorna o agendador, e a drenagem não consegue reposicioná-la.

### Plano de controle e compatibilidade

22. **DEVE** respeitar a política de compatibilidade de versões: plano de controle antes, componentes de nó depois, nunca componente de nó à frente do controle. Porque: versão à frente chama interfaces que o controle ainda não tem.
23. **DEVE** atualizar uma versão menor por vez, passando antes pelo último patch da versão atual. Porque: saltos não são testados nem suportados.
24. **DEVE** atualizar réplicas do plano de controle uma a uma, e manter durante a janela só a diferença de versão que a política permite. Porque: a faixa permitida para os demais componentes é definida pela réplica mais antiga.
25. **DEVE** drenar o nó antes de atualizar a versão menor do agente local. Porque: atualização in loco de versão menor do agente não é suportada e reinicia os contêineres.
26. **DEVE** fazer backup do estado do plano de controle (armazenamento de configuração) e testar a restauração antes de atualizar. Porque: downgrade de versão menor normalmente não é caminho suportado; a recuperação passa pelo backup.
27. **DEVE** executar, antes da atualização do plano de controle, uma varredura das cargas por interfaces e recursos descontinuados ou removidos na versão alvo, e corrigi-los antes. Porque: a falha aparece só depois que o plano de controle sobe.
28. **DEVE** verificar a compatibilidade com extensões que interceptam requisições (webhooks de admissão), controladores de terceiros, drivers de rede e armazenamento antes de atualizar. Porque: extensões incompatíveis bloqueiam criação de instâncias e derrubam a reconciliação.
29. **DEVERIA** acompanhar o calendário de fim de suporte do mantenedor e planejar a atualização com folga (a plataforma costuma suportar apenas as 2 a 3 versões menores mais recentes, em ciclos de aproximadamente um ano). Porque: versão fora de suporte deixa de receber correção, e atualização emergencial acumulada com vários saltos é a mais arriscada.
30. **DEVERIA** preferir plano de controle gerenciado pelo provedor quando a equipe não tiver a operação como competência. Porque: o provedor assume a atualização do controle; ainda restam nós e cargas.
31. **EVITAR** atualização de plano de controle e de nós na mesma janela e no mesmo passo. Porque: duas variáveis mudando impedem isolar a causa de uma falha.

### Capacidade de sobra

32. **DEVE** manter capacidade excedente suficiente para absorver as instâncias do maior lote de nós em manutenção simultânea, mais a falha involuntária de uma unidade de domínio de falha. Porque: sem folga, as instâncias despejadas ficam pendentes e o orçamento é consumido por indisponibilidade real.
33. **DEVE** usar substituição com criação antecipada de capacidade ("surge") em cargas sensíveis e em clusters com pouca folga. Porque: o nó novo entra antes de o antigo sair, e a capacidade total não cai.
34. **DEVE** descontar da capacidade de cada nó a reserva do sistema operacional, do agente local e dos agentes por nó. Porque: a capacidade alocável é menor que a nominal, e a folga calculada sobre a nominal é falsa.
35. **DEVERIA** dimensionar nós de modo que a perda de um nó afete poucas instâncias de cada carga. Porque: nós muito grandes concentram réplicas e fazem a manutenção de um nó reagendar muitas de uma vez; nós muito pequenos aumentam a sobrecarga fixa por nó e o número de operações de substituição.
36. **DEVERIA** deixar capacidade "de aquecimento" (instâncias de baixa prioridade que podem ser despejadas) em vez de nós vazios. Porque: a capacidade ociosa é reocupada imediatamente quando preciso e não custa lead time.
37. **DEVERIA** validar que o autoescalonador de nós não reduz capacidade durante a janela de manutenção ou, se reduzir, que a política de redução também respeita os orçamentos. Porque: redução de cluster é interrupção voluntária concorrente.
38. **EVITAR** supor que provisionar nó novo é instantâneo. Porque: levam minutos, e imagens grandes sem cache no nó novo estendem o tempo até a instância pronta.

### Interrupção pelo provedor e avisos de retirada

39. **DEVE** tratar a retirada com aviso como evento de projeto: cada carga em capacidade interrompível precisa concluir o desligamento gracioso em `aviso do provedor - intervalo de sondagem - margem`, que pode ser menor que o período de desligamento padrão (a soma das fases está em [11-desligamento-gracioso](./11-desligamento-gracioso.md), regra 11). Porque: ao fim do aviso o provedor encerra a máquina, com ou sem trabalho pendente.
40. **DEVE** instalar um componente por nó (ou usar suporte nativo do provedor) que observe o aviso e inicie isolamento e drenagem do nó imediatamente. O despejo tenta primeiro o caminho que respeita o orçamento; o que for recusado até restar `período de desligamento + margem` do aviso é encerrado diretamente, com esse período. Porque: sem o componente, a plataforma só descobre a retirada quando o nó some; e, com várias retiradas simultâneas, esperar o orçamento faz a instância morrer sem receber o sinal, sem proteger nada, já que o nó some de qualquer modo.
41. **DEVE** consultar o aviso por sondagem frequente ou assinatura de evento (a ordem de segundos) e tratar o aviso como "melhor esforço", sem garantia de entrega. Porque: a ausência de aviso não prova que a retirada não vai ocorrer.
42. **DEVE** restringir capacidade interrompível a cargas tolerantes: sem estado local insubstituível, reiniciáveis, idempotentes, de preferência com ponto de retomada. Porque: a retirada pode ocorrer a qualquer momento.
43. **DEVE** manter um piso de capacidade não interrompível para cargas de serviço contínuo, e deixar a interrompível como complemento. Porque: o provedor pode retirar muitas instâncias ao mesmo tempo, em correlação com a escassez de capacidade do mesmo tipo.
44. **DEVERIA** diversificar tipos de instância e domínios de falha no conjunto interrompível. Porque: a retirada costuma ser correlacionada por tipo e zona.
45. **DEVERIA** reagir também a sinal prévio de maior risco de retirada (recomendação de rebalanceamento), quando o provedor oferecer, criando nó substituto antes do aviso final. Porque: ganha-se tempo além do aviso final.
46. **EVITAR** colocar o plano de controle, bancos de dados de réplica única ou cargas de quórum pequeno em capacidade interrompível. Porque: uma retirada simultânea pode perder o quórum.

### Janelas de manutenção

47. **DEVE** executar a manutenção planejada de forma automatizada, e não manual, com a janela definindo *quando é permitido iniciar*, não *quando o operador está disponível*. Porque: a automação evita erros de sequência e permite fazê-la com mais frequência.
48. **DEVERIA** escolher janelas de baixa demanda, mas projetar para que a manutenção também seja segura fora delas. Porque: a manutenção que só funciona na madrugada é frágil e não atende correção urgente.
49. **DEVERIA** bloquear manutenção durante eventos críticos de negócio (congelamento) e durante incidente aberto. Porque: manutenção concorrente com incidente mascara a causa.
50. **DEVE** instrumentar a manutenção: taxa de despejos bloqueados, tempo de drenagem, instâncias pendentes, taxa de erro e latência por carga durante a janela, com critério de parada ([observabilidade-e-operacao](../observabilidade-e-operacao/)). Porque: sem sinal, não se sabe quando parar.
51. **DEVE** definir critério de abortar e caminho de retorno por etapa (nós: voltar à imagem anterior; plano de controle: restaurar a partir do backup). Porque: cada etapa precisa de saída previsível.

### Propriedades que a aplicação precisa ter

52. **DEVE** ser executada em mais de uma instância, distribuída entre nós e domínios de falha. Porque: com instância única, qualquer manutenção é indisponibilidade.
53. **DEVE** tratar o encerramento por sinal como caminho normal: continuar atendendo enquanto a retirada do roteamento se propaga, parar de aceitar trabalho novo, concluir ou devolver o trabalho em curso, e sair dentro do período concedido ([09-inicializacao-do-processo-e-sinais](./09-inicializacao-do-processo-e-sinais.md), [11-desligamento-gracioso](./11-desligamento-gracioso.md)). Porque: a substituição de nós termina em sinal de término.
54. **DEVE** expor prontidão que reflita só o que é próprio da instância (inicialização concluída, dependências exclusivas dela, capacidade local), sem dependência compartilhada pela frota ([10-verificacoes-de-saude-e-prontidao](./10-verificacoes-de-saude-e-prontidao.md)). Porque: o orçamento e a substituição progressiva assumem que "disponível" significa "pronto"; instância dada como pronta cedo demais anula a proteção.
55. **DEVE** manter o estado fora do processo e do disco local do nó, ou replicado de forma que a perda de uma instância não perca dado ([12-armazenamento-no-runtime](./12-armazenamento-no-runtime.md)). Porque: o nó é descartável.
56. **DEVE** tornar o trabalho assíncrono idempotente e reentregável (mensagem não confirmada volta à fila, tarefa longa grava ponto de retomada). Porque: a interrupção no meio do trabalho produz reexecução.
57. **DEVE** tolerar reconexão: clientes de banco, de fila e de outros serviços reestabelecem conexão, com recuo e aleatoriedade (jitter), sem derrubar o processo. Porque: a instância vizinha ou a dependência também são substituídas.
58. **DEVE** ser compatível com versão anterior e seguinte do contrato durante a janela, já que instâncias de versões diferentes coexistem. Porque: a drenagem e a recriação ocorrem em momentos distintos.
59. **DEVERIA** declarar requisitos de recursos corretos e prioridade relativa. Porque: define quem é despejado primeiro em escassez e permite ao agendador achar lugar durante a drenagem ([07-gestao-de-recursos-do-processo](./07-gestao-de-recursos-do-processo.md)).
60. **DEVERIA** iniciar rápido e ter imagem pequena e pré-aquecível. Porque: o tempo até pronta limita a velocidade segura da substituição.
61. **EVITAR** depender de identidade de máquina, endereço de nó, nome de nó ou arquivo local. Porque: o nó muda a cada ciclo.
62. **EVITAR** processos com período de desligamento longo sem mecanismo de entrega do trabalho a outra instância. Porque: a drenagem demora, ou o fim do aviso do provedor mata a instância no meio.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Carga replicada sem estado, com piso de capacidade | Orçamento "mínimo disponível" (percentual do piso) | Se o número de réplicas varia muito, use "máximo indisponível" |
| Carga com quórum (consenso, réplica de dados) | Orçamento "máximo indisponível = 1" (ou o que o quórum tolerar) | Se o quórum tolera mais, ajuste ao cálculo do quórum |
| Instância única com impacto de negócio | Replicar; se impossível, janela de indisponibilidade acordada e comunicada | Não esconder o problema com orçamento "zero" |
| Carga em lote reiniciável | Sem orçamento; reinício automático e ponto de retomada | Se reinício é caro, tratar como carga com ponto de retomada obrigatório |
| Cluster com pouca folga de capacidade | Substituição com criação antecipada de nós, lote de um nó | Com folga de sobra, drenar antes e lotes maiores |
| Muitos nós e carga uniforme | Lotes percentuais sequenciais por domínio de falha | Poucos nós: um por vez |
| Atualização de plano de controle por versão menor | Atualizar plano de controle, depois nós; sem saltar versões | Se o provedor gerencia o controle, só planejar nós e cargas |
| Imagem de nó nova disponível | Substituir nós (imutável) em lotes, com piloto | Atualização in loco só em caso emergencial e com retorno à imagem na sequência |
| Carga tolera retirada com aviso curto | Pode usar capacidade interrompível, com piso não interrompível | Capacidade sob demanda ou reservada |
| Desligamento gracioso maior que `aviso - sondagem - margem` | Reduzir as fases do desligamento (tarefas menores, ponto de retomada) até caber | Mover a carga para capacidade estável |
| Drenagem bloqueada por orçamento | Investigar saúde e réplicas da carga; corrigir | Nunca forçar o despejo como rotina; a exceção é a retirada pelo provedor (regra 40) |
| Vulnerabilidade crítica no sistema do nó | Substituição acelerada pela mesma trilha automatizada | Se a trilha não suporta urgência, corrigir a trilha |
| Versão da plataforma a 1 versão do fim de suporte | Atualização imediata em ciclo normal | Fora de suporte: plano de emergência com ensaio em ambiente intermediário |

> Nota (posição minoritária): parte da prática, especialmente em frotas pequenas ou nós com estado local pesado, prefere atualizar pacotes do nó **in loco** (reinício ordenado) em vez de substituí-lo. A posição dominante, adotada aqui, é substituir o nó por imagem nova; a atualização in loco é aceita quando a recriação do nó é cara (discos locais grandes) e o parque é pequeno, exigindo ainda assim isolamento e drenagem antes do reinício.

> Nota (posição minoritária): alguns autores defendem não usar orçamento de interrupção em cargas pequenas, tratando a manutenção como "janela de avisos". Adotamos a posição dominante: orçamento sempre para carga replicada de produção, ainda que permissivo.

## Checklist

**Ao planejar**

- [ ] Cada carga replicada de produção tem orçamento de interrupção, com número de réplicas acima do mínimo.
- [ ] Nenhum orçamento exige 100% disponível nem se sobrepõe a outro.
- [ ] Orçamentos permitem despejar instância não saudável.
- [ ] Cargas de instância única estão listadas, com decisão explícita (replicar ou aceitar janela).
- [ ] Folga de capacidade comporta o maior lote de manutenção mais uma falha de domínio de falha, descontadas as reservas por nó.
- [ ] Substituição de nós usa imagem versionada, em lotes pequenos, com piloto e distribuição por domínios de falha.
- [ ] Ordem de atualização documentada: plano de controle, depois nós; uma versão menor por vez.
- [ ] Varredura de interfaces descontinuadas feita contra a versão alvo; extensões e componentes de terceiros verificados.
- [ ] Backup do estado do plano de controle feito e restauração testada.
- [ ] Capacidade interrompível: limitada a cargas tolerantes, com piso não interrompível, tipos e zonas diversificados.
- [ ] Componente que observa aviso de retirada e drena o nó instalado e testado.
- [ ] Aviso do provedor levantado; o desligamento gracioso de cada carga cabe em `aviso - sondagem - margem`.
- [ ] Calendário de fim de suporte da plataforma consultado e janela agendada com folga.
- [ ] Critério de parada, caminho de retorno por etapa e métricas da janela definidos.

**Ao revisar**

- [ ] A aplicação tem mais de uma instância em domínios de falha distintos?
- [ ] A prontidão só é verdadeira após inicializar, e não testa dependência compartilhada pela frota?
- [ ] O encerramento por sinal conclui ou devolve o trabalho em curso?
- [ ] Nenhum estado insubstituível fica em disco local ou memória do processo?
- [ ] Trabalho assíncrono é idempotente e reentregável?
- [ ] Clientes reconectam com recuo e jitter?
- [ ] O contrato é compatível entre a versão atual e a vizinha?
- [ ] Nenhuma carga fixa nó por nome nem tolera a marca de não agendável sem ser agente por nó?
- [ ] Drenagens do último ciclo terminaram sem forçar despejo? Quantas foram bloqueadas e por quê?
- [ ] Idade máxima dos nós está dentro da política?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Drenagem de nó trava por horas | Orçamento exige disponibilidade impossível (réplicas = mínimo, instância única, instância não saudável); ajustar orçamento e réplicas |
| Operador força o despejo ou exclui instâncias diretamente para "destravar" | Corrigir a causa; proibir exclusão direta em manutenção, usar a API de despejo (a retirada pelo provedor é a exceção automática da regra 40) |
| Orçamento definido com "100% disponível" ou "zero indisponível" | Permitir ao menos uma interrupção; replicar a carga |
| Dois orçamentos cobrem a mesma instância | Unificar por seletor, um por carga |
| Atualização de plano de controle quebra cargas | Varredura prévia de interfaces descontinuadas e de extensões; ensaio em ambiente intermediário |
| Componente de nó mais novo que o plano de controle | Obedecer a ordem: controle primeiro |
| Pulo de duas ou mais versões menores | Passar por cada versão menor sequencialmente |
| Instâncias pendentes durante a manutenção | Aumentar folga; usar criação antecipada; reduzir lote |
| Manutenção só ocorre "quando o operador pode" | Automatizar e fazer rotineira, com janela como restrição |
| Nós com meses ou anos de idade e configuração divergente | Substituição por imagem nova e idade máxima |
| Atualização manual de pacotes em nós ao vivo | Imagem versionada e substituição |
| Capacidade interrompível usada em serviço crítico sem piso | Criar piso não interrompível; limitar a cargas tolerantes |
| Aviso de retirada ignorado; instâncias mortas no meio de requisições | Observador de aviso por nó com drenagem imediata |
| Período de desligamento da carga maior que o aviso do provedor | Encurtar desligamento ou mudar de capacidade |
| Todas as réplicas de carga no mesmo nó ou zona | Distribuição por domínio de falha |
| Estado importante em disco local do nó | Estado em armazenamento replicado ou externo |
| Instância dada como pronta antes de inicializar | Prontidão correta; a substituição progressiva depende dela |
| Janela de manutenção sem métricas nem critério de parada | Instrumentar e definir abortar |
| Versão da plataforma fora de suporte, com saltos acumulados | Calendário de suporte e atualização contínua |

## Exemplo agnóstico

Orçamento de interrupção e rotina de substituição progressiva (pseudocódigo neutro):

```text
// Declaração por carga
orcamento_interrupcao "servico-pagamentos":
  seletor: { carga: "pagamentos" }
  maximo_indisponivel: 1            // ou minimo_disponivel: "80%"
  despejar_nao_saudavel: sempre      // instância travada não bloqueia a drenagem

carga "pagamentos":
  replicas: 5                        // maior que o mínimo exigido (4)
  distribuicao: espalhar_por(zona, no)
  periodo_desligamento: 47s          // soma das fases do tópico 11
  prontidao: somente_apos_inicializar // dependência compartilhada fica fora (tópico 10, regra 8)

// Cabe em capacidade interrompível? periodo_desligamento <= aviso - sondagem - margem
//   aviso de 120s: 120 - 5 - 5 = 110s -> 47s cabem
//   aviso de  30s:  30 - 5 - 5 =  20s -> 47s não cabem: reduzir as fases ou usar capacidade estável

// Rotina de substituição de nós (executada pelo controlador de atualização)
funcao substituir_nos(grupo, imagem_nova, tamanho_lote):   // uma execução por grupo; após queda, reexecutar retoma pelos nós antigos restantes
  se nao varredura_interfaces_descontinuadas_ok(): abortar("corrigir manifestos antes")
  para cada zona em grupo.zonas (uma por vez):
    para cada lote em dividir(nos_antigos(zona), tamanho_lote):
      novos = criar_nos(zona, imagem_nova, quantidade = len(lote))   // surge
      se nao aguardar(novos.prontos, timeout = 10min): alertar(); abortar_rolagem()
      para cada no em lote:
        isolar(no)
        resultado = drenar(no, timeout = 15min)    // usa API de despejo, respeita orçamento
        se resultado != sucesso:
          reverter_isolamento(no); alertar(); abortar_rolagem()
        destruir(no)
      se metricas_pioraram(erro, latencia, pendentes): abortar_rolagem()

// Observador de aviso de retirada (um por nó interrompível)
MARGEM = 5s
tratados = { }                             // em memória: se o observador reiniciar, refaz; os passos são idempotentes
a cada 5s:
  aviso = consultar_aviso_local(limite = 2s)
  se aviso nao existe ou aviso.id em tratados: continuar    // sem resposta: tenta na próxima volta
  se nao isolar(este_no): alertar()          // segue mesmo assim: o nó vai sair
  tratados.incluir(aviso.id)
  para cada instancia em este_no, em paralelo:
    corte = aviso.fim - instancia.periodo_desligamento - MARGEM
    despejou = falso
    enquanto nao despejou e agora() < corte:
      despejou = pedir_despejo(instancia, limite = 2s)      // respeita o orçamento
      se nao despejou: dormir(1s)
    se nao despejou:                                        // recusado, ou aviso curto demais
      encerrar(instancia, periodo = max(1s, min(instancia.periodo_desligamento, aviso.fim - agora() - MARGEM)))

// Se o aviso não chegar (melhor esforço), o nó some sem drenagem:
// réplicas em outros nós, idempotência e ponto de retomada são a defesa.
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 8 (Release Engineering) — https://sre.google/sre-book/release-engineering/ — embasa: rollouts graduais, builds reprodutíveis/herméticos e o princípio de versionar ferramentas e imagens para tornar a mudança reproduzível e desfazível. O capítulo não trata diretamente de manutenção de plataforma; as regras de nós e orçamento vêm das fontes abaixo.
- Rosso et al., *Production Kubernetes*; Burns et al., *Kubernetes Best Practices*; Morris, *Infrastructure as Code* (2ª ed.) — (não aberto: citado por conhecimento consolidado) — capítulos sobre operação de clusters e upgrades (Production Kubernetes), manutenção e disruptions (Best Practices) e mudança segura de infraestrutura (Morris, caps. sobre mudança de infraestrutura e entrega) — embasa: substituição progressiva e ordem de atualização, confirmadas pela documentação oficial abaixo.

**Artigos/papers**

- Verma et al., "Large-scale cluster management at Google with Borg", EuroSys 2015 — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/43438.pdf — embasa: atualizações em rolagem com limite do número de interrupções de tarefas que cada atualização causa; falhas e despejos como regra; reagendamento automático; espalhar tarefas entre domínios de falha; a aplicação precisa tolerar despejos.

**Blogs**

- learnk8s (LearnKube), "Architecting Kubernetes clusters — choosing a worker node size" — https://learnkube.com/kubernetes-node-size — embasa: tamanho dos nós, reserva de recursos por nó, número mínimo de nós para tolerar falha de um, tempo de provisionamento e efeito do tamanho do nó no reagendamento.

**Sites/guias de referência**

- Documentação do Kubernetes, "Disruptions" — https://kubernetes.io/docs/concepts/workloads/pods/disruptions/ — embasa: interrupções voluntárias e involuntárias, orçamento de interrupção, uso da API de despejo, sobreposição de orçamentos, política para instâncias não saudáveis.
- Documentação do Kubernetes, "Specifying a Disruption Budget for your Application" — https://kubernetes.io/docs/tasks/run-application/configure-pdb/ — embasa: mínimo disponível versus máximo indisponível, percentuais e arredondamento, armadilhas do orçamento "100%".
- Documentação do Kubernetes, "Safely Drain a Node" — https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/ — embasa: isolar, drenar, não desligar após drenagem malsucedida, drenagens concorrentes, tolerância ao taint de não agendável e instâncias fixadas por nó.
- Documentação do Kubernetes, "Version Skew Policy" — https://kubernetes.io/releases/version-skew-policy/ — embasa: faixas de compatibilidade, ordem de atualização, não pular versões menores, ciclo de suporte de três versões.
- Documentação do Kubernetes, "Upgrading kubeadm clusters" — https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/ — embasa: uma réplica do plano de controle por vez, drenagem antes da atualização menor do agente, backup, reinício dos contêineres.
- Documentação do Kubernetes, "Node Shutdowns" — https://kubernetes.io/docs/concepts/cluster-administration/node-shutdown/ — embasa: desligamento gracioso de nó, período de carência, encerramento em fases por prioridade.
- Documentação da AWS, "Spot Instance interruption notices" — https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/spot-instance-termination-notices.html — embasa: aviso de dois minutos (neste provedor), entrega em melhor esforço, consulta a cada 5 segundos por metadados ou evento.
- Documentação do Azure, "Use Azure Spot Virtual Machines" — https://learn.microsoft.com/en-us/azure/virtual-machines/spot-vms — embasa: retirada com 30 segundos de aviso, evento entregue em melhor esforço.
- Documentação do Google Cloud, "Spot VMs" — https://docs.cloud.google.com/compute/docs/instances/spot — embasa: aviso prévio de 0 s por padrão ou 120 s por configuração, e período de desligamento em melhor esforço de até 30 segundos.
- AWS Well-Architected Framework, pilar de confiabilidade — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html — embasa: gestão de mudança controlada, testada e automatizada; falha como condição esperada; estabilidade estática versus escalonamento automático.
