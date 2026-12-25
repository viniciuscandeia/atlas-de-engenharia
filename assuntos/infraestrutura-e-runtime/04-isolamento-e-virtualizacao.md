---
assunto: infraestrutura-e-runtime
topico: isolamento-e-virtualizacao
resumo: "Como máquinas virtuais, contêineres, micromáquinas virtuais e runtimes em sandbox isolam cargas, o que cada fronteira compartilha com o hospedeiro e quanto custa em partida, memória e desempenho."
quando_ler: "ao escolher o mecanismo de isolamento para uma carga (própria, de terceiros ou de vários inquilinos), ao avaliar a força de uma fronteira de execução ou ao estimar densidade e tempo de partida."
relacionados: [infraestrutura-e-runtime/03-modelos-de-computacao-e-criterios-de-escolha, infraestrutura-e-runtime/05-imagens-de-conteiner, infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/07-gestao-de-recursos-do-processo, infraestrutura-e-runtime/08-mecanica-de-execucao-sem-servidor, infraestrutura-e-runtime/01-fundamentos-de-infraestrutura-e-runtime, seguranca-por-design/, multi-tenancy/]
---
# Isolamento e virtualização: como máquinas virtuais e contêineres funcionam

## Conceitos

**Isolar** é impedir que uma carga observe, altere ou degrade outra carga ou o hospedeiro, exceto por canais explicitamente permitidos. Todo isolamento é uma **fronteira** sobre uma **interface**. A força da fronteira depende de três coisas: (1) quão estreita e simples é a interface exposta ao código não confiável; (2) quanto código privilegiado está atrás dessa interface (a **base de computação confiável**, TCB); (3) quanto estado físico é compartilhado (cache, memória, dispositivos).

Há quatro famílias, em ordem aproximada de interface exposta, da mais larga para a mais estreita:

1. **Processo comum**: isolamento de memória virtual entre processos. Interface exposta: toda a superfície de chamadas de sistema do núcleo, o sistema de arquivos, a rede e o conjunto de identificadores globais.
2. **Contêiner**: um processo comum (ou grupo deles) cujo núcleo do sistema operacional hospedeiro foi instruído a mostrar uma visão restrita do mundo. É um conjunto de **recursos do núcleo compartilhado**, não uma entidade do núcleo. Não existe "contêiner" como objeto do núcleo, apenas a composição dos mecanismos abaixo.
3. **Runtime em sandbox (núcleo em espaço de usuário)**: um núcleo reimplementado em espaço de usuário intercepta as chamadas de sistema da aplicação e só faz um conjunto reduzido de chamadas ao núcleo real. A interface exposta ao hospedeiro encolhe, mas continua sendo uma interface de software do sistema operacional.
4. **Máquina virtual (VM) e micromáquina virtual (microVM)**: a carga roda com seu **próprio núcleo convidado** sobre hardware virtual. A fronteira com o hospedeiro é a interface de virtualização assistida por hardware, mais a emulação de dispositivos feita pelo monitor de máquina virtual (VMM).

### Mecanismos de isolamento por recursos do núcleo (contêineres)

Um contêiner é a soma de cinco classes de mecanismo. Cada uma isola uma dimensão distinta e nenhuma delas isola as outras.

| Mecanismo | O que controla | O que NÃO controla |
|---|---|---|
| **Espaços de nomes** (namespaces) | **Visibilidade**: o que o processo enxerga. Existem espaços de nomes para identificadores de processo, pontos de montagem, pilha de rede (interfaces, rotas, portas), comunicação entre processos, nome do hospedeiro, identificadores de usuário e grupo, hierarquia de grupos de controle e relógios. | Não limitam consumo. Não filtram chamadas de sistema. Recursos sem espaço de nomes continuam globais (módulos do núcleo, relógio de tempo real, parte do registro do núcleo, dispositivos). |
| **Grupos de controle** (cgroups) | **Consumo**: quanto de CPU, memória, processos, E/S o conjunto pode usar; contabilização e congelamento. | Não escondem nada. Detalhes de limites e reservas em [07-gestao-de-recursos-do-processo](./07-gestao-de-recursos-do-processo.md). |
| **Capacidades** (capabilities) | **Privilégio**: divide o poder do superusuário em unidades independentes por thread. Ao descartar as desnecessárias, "root dentro do contêiner" faz menos. | Uma capacidade ampla (a de administração do sistema) concede dezenas de operações heterogêneas e é, na prática, quase equivalente a root; conceder essa capacidade enfraquece a fronteira de forma grave. |
| **Filtro de chamadas de sistema** | **Interface**: programa pequeno executado a cada chamada que aceita, nega (com erro), mata o processo ou delega a um supervisor. Decide por número da chamada e valor dos argumentos. | Vê só valores de registradores, não o conteúdo apontado por ponteiros. Não protege contra bugs dentro das chamadas permitidas. Chamadas resolvidas em espaço de usuário (leitura de relógio via página compartilhada do núcleo) escapam ao filtro. |
| **Módulos de segurança obrigatórios** e **caminhos mascarados/somente leitura** | **Acesso a objetos** (arquivos, interfaces de depuração, estado do núcleo exposto por pseudo-sistemas de arquivos). | Dependem de política correta e de perfil por carga. |

Fatos que o agente precisa conhecer:

- **Espaço de nomes de usuário** mapeia identificadores internos para identificadores externos. Um processo pode criar um sem privilégio e ter privilégios totais **dentro** dele; esses privilégios valem apenas para recursos pertencentes àquele espaço. Isso viabiliza contêineres **sem root** no hospedeiro, mas aumenta a superfície do núcleo acessível a processos sem privilégio (muitas rotas de código antes restritas a root passam a ser alcançáveis). O núcleo limita quantos espaços de nomes cada usuário cria.
- **Espaço de nomes de PID** faz o primeiro processo ter identificador 1 e ser responsável por reaproveitar órfãos e tratar sinais. Ver [09-inicializacao-do-processo-e-sinais](./09-inicializacao-do-processo-e-sinais.md).
- **Grupos de controle v2** usam hierarquia única; processos só ficam em nós folha (regra de "sem processos internos"); a subárvore pode ser delegada a um usuário sem privilégio.
- Um espaço de nomes vive enquanto houver processo, referência aberta ou montagem apontando para ele.
- O **filtro de chamadas de sistema** é preferivelmente **lista de permissão** (nega por padrão). Listas de bloqueio falham por omissão (chamadas novas, variantes por arquitetura, chamadas alternativas com o mesmo efeito).
- A especificação de runtime de contêiner padroniza como o runtime de baixo nível recebe esses parâmetros (espaços de nomes, limites, filtro, capacidades, caminhos mascarados). Contêineres de diferentes runtimes e orquestradores são, portanto, configurações do mesmo conjunto de mecanismos. Imagens: [05-imagens-de-conteiner](./05-imagens-de-conteiner.md).

### Virtualização assistida por hardware

- **Condição teórica clássica** (requisitos de equivalência, controle de recursos e eficiência): uma arquitetura é virtualizável de forma eficiente se toda instrução sensível (que depende ou altera a configuração de recursos) for também privilegiada (gera interceptação em modo não privilegiado). Assim o hipervisor executa a maior parte do código convidado diretamente na CPU e **intercepta e emula** apenas o sensível.
- Arquiteturas de uso geral violaram essa condição por anos; contornou-se com tradução binária ou modificação do convidado (paravirtualização). Extensões de CPU introduzidas por volta de 2005 criaram um modo adicional de execução (convidado × hospedeiro) e restauraram a virtualização eficiente. Hoje a **virtualização assistida por hardware** é o padrão: CPU executa o convidado nativamente; páginas de memória do convidado são traduzidas por um segundo nível de tabelas de páginas (custo extra em falha de TLB); eventos sensíveis causam **saída da VM** para o hipervisor.
- **Hipervisor tipo 1** roda direto sobre o hardware; **tipo 2** roda como programa sobre um sistema operacional. Na prática, hipervisores modernos fundem as duas ideias: um módulo do núcleo hospedeiro provê CPU e memória virtuais, e um **VMM em espaço de usuário** emula dispositivos (disco, rede, console, temporizadores). O módulo é pequeno e estável; o VMM é a parte grande, com mais bugs históricos.
- **Dispositivos**: emulação completa de hardware real é lenta e ampla; **dispositivos paravirtuais** (filas compartilhadas entre convidado e hospedeiro) são rápidos e têm interface menor. Passagem direta de dispositivo físico (E/S direta) dá desempenho quase nativo mas amarra a VM ao hardware e amplia a superfície.
- **Reduzir a TCB**: o risco de uma VM está no VMM e nos dispositivos emulados, não na CPU. Reescrever o VMM com poucos dispositivos, em linguagem segura quanto à memória, é o caminho para a **microVM**.

### Micromáquinas virtuais

Uma microVM é uma VM com VMM minimalista: conjunto mínimo de dispositivos paravirtuais (rede, bloco, console, canal hospedeiro-convidado), sem BIOS legado, sem emulação de placas gráficas ou USB, núcleo convidado enxuto e carregado diretamente (sem firmware). Objetivos: **partida em dezenas a poucas centenas de milissegundos**, **sobrecarga de memória de poucos MB por instância** e **taxa alta de criação** por hospedeiro. O monitor roda dentro de uma segunda camada de contenção (isolamento por espaços de nomes, privilégios reduzidos, filtro de chamadas de sistema muito restrito, limites por grupo de controle), de modo que **uma fuga da VM cai em um processo confinado, não no hospedeiro**. Limitadores de taxa de E/S ficam no próprio emulador de dispositivos, porque o convidado não é confiável para limitar a si mesmo.

Há uma variante "contêiner dentro de microVM": o runtime de contêiner padrão cria uma microVM por pod ou por contêiner e executa os processos no núcleo convidado. O orquestrador e a imagem não mudam; só a fronteira.

### Runtimes em sandbox (núcleo em espaço de usuário)

Um núcleo de aplicação escrito em linguagem segura roda como processo no hospedeiro. Uma camada de interceptação desvia as chamadas de sistema da aplicação para ele; ele implementa sinais, memória, threads, rede e sistema de arquivos por conta própria e acessa o hospedeiro por um conjunto pequeno de chamadas. O acesso a arquivos passa por um processo mediador separado com menos privilégio. Resultado: não há núcleo convidado completo nem hardware virtual, mas a interface exposta ao núcleo real é muito menor que a de um contêiner puro.

Trade-offs: **sobrecarga por chamada de sistema** (alta em cargas que fazem muitas chamadas pequenas ou muito E/S de arquivo), **compatibilidade parcial** (nem toda chamada, pseudo-arquivo ou ioctl está implementado) e consumo de memória do próprio runtime. Cargas dominadas por CPU quase não sofrem.

### Unikernels e sandboxes de linguagem (menção)

Unikernel empacota aplicação e núcleo mínimo em uma imagem única sobre um hipervisor: partida muito rápida, TCB mínima, mas exige código adaptado ao ambiente. Isolamento por máquina virtual de linguagem (bytecode, módulos compilados para máquina abstrata com acesso só a capacidades explicitamente concedidas) tem partida em microssegundos, mas só executa código compilado para aquele alvo e não aceita binários arbitrários. Servem quando a carga é controlável; não resolvem "executar binário qualquer de terceiro".

### O que um contêiner compartilha e o que isola (resposta direta)

**Compartilha com o hospedeiro e com os demais contêineres**: o núcleo do sistema operacional (todo o seu código, seus drivers, seus bugs), o escalonador, o gerenciador de memória, a pilha de rede em nível de código, módulos carregados, relógio de tempo real, entropia, o hardware (CPU, caches, barramentos, dispositivos) e qualquer recurso sem espaço de nomes.
**Isola (visão e limites)**: a lista de processos, o sistema de arquivos visível, interfaces e portas de rede, identificadores de usuário, nome do hospedeiro, filas de comunicação entre processos; mais limites de consumo e um conjunto reduzido de privilégios e de chamadas de sistema permitidas.
**Consequência**: uma vulnerabilidade explorável por uma chamada de sistema permitida, por um driver ou por um recurso sem espaço de nomes dá ao atacante o núcleo inteiro e, com ele, todos os contêineres do nó. A fronteira de contêiner é de **visibilidade e política**, não de **hardware**.

### Fronteira de VM × fronteira de contêiner

| Aspecto | Contêiner (núcleo compartilhado) | Runtime em sandbox | VM / microVM |
|---|---|---|---|
| Núcleo que executa a carga | O do hospedeiro | Núcleo de aplicação em espaço de usuário; o do hospedeiro só atende o runtime | Próprio (convidado) |
| Interface exposta ao código não confiável | Centenas de chamadas de sistema, pseudo-sistemas de arquivos, ioctls (reduzida por filtro) | Interface do núcleo de aplicação; ao hospedeiro, conjunto pequeno de chamadas | Instruções de virtualização + dispositivos emulados |
| O que precisa falhar para escapar | Bug do núcleo ou má configuração | Bug do núcleo de aplicação **e** depois bug do núcleo real (duas camadas) | Bug do VMM/hipervisor ou de canal lateral de hardware |
| Compatibilidade com binários | Total (mesma ABI do hospedeiro) | Parcial | Total (núcleo convidado completo) |
| Memória fixa por instância | Quase nula | Baixa a moderada | Núcleo convidado + VMM (MiB a dezenas de MiB; microVM minimiza) |
| Partida típica | Dezenas de ms a poucos s (dominada pelo pull e pela inicialização da aplicação) | Semelhante a contêiner, com custo extra de runtime | VM tradicional: segundos; microVM: ~125 ms até o código da aplicação |
| Densidade | Maior | Alta | Menor (microVM aproxima) |
| Canais laterais de microarquitetura | Compartilhados (todos os contêineres veem o mesmo cache e as mesmas threads de hardware) | Compartilhados | Mitigáveis (agendar convidados distintos em núcleos distintos, desabilitar threads simultâneas), mas ainda existem |

A diferença **importa** quando: (a) o código é de terceiros ou não revisado; (b) cargas de proprietários distintos dividem o nó; (c) a carga precisa de recursos privilegiados do núcleo (módulos, montagens, rede avançada) que não seriam concedidos a um contêiner comum; (d) há exigência regulatória de isolamento forte. **Não importa** (ou importa pouco) quando todo o código em um nó pertence à mesma organização e passou pelo mesmo processo de revisão e entrega, e o orçamento de risco aceita "comprometer o nó".

### Nuances sobre "força" de isolamento

- A distinção VM × contêiner é mais um **espectro** que uma dicotomia: filtro de chamadas e espaços de nomes de usuário podem ser aplicados dentro de uma VM; uma VM é um processo do hospedeiro; runtimes em sandbox ficam no meio.
- **Menos código nem sempre é mais seguro**: medições que contaram funções do núcleo tocadas mostraram diferenças modestas (ordem de 10–30%) entre contêiner comum e contêiner em microVM, e um runtime em sandbox pode tocar mais funções do hospedeiro se o próprio runtime for intensivo em chamadas. O que conta é a **interface**, e interfaces como "sistema de arquivos compartilhado entre convidado e hospedeiro" já produziram falhas.
- **Execução especulativa e canais laterais** (vazamentos por cache, por threads simultâneas, por estado de predição) atravessam todas as fronteiras de software; algumas afetam contêineres e não VMs (por exemplo, leitura da memória do núcleo), outras afetam VMs de forma especialmente grave. Mitigações são do hospedeiro e do firmware, e custam desempenho.

### Custos de desempenho e de partida

- **CPU**: contêiner e runtime em sandbox executam instruções nativas (custo ≈ 0). VM paga saídas de VM em eventos sensíveis (ordem de microssegundos cada) e tradução de memória de dois níveis (poucos pontos percentuais em cargas com muitas falhas de TLB; páginas grandes reduzem).
- **Chamadas de sistema**: contêiner ≈ nativo mais custo do filtro (pequeno por chamada). Runtime em sandbox paga interceptação em cada chamada (dependendo da técnica de interceptação, de modesta a pesada); cargas de muitas chamadas pequenas sofrem muito mais que cargas de computação.
- **E/S de arquivo e de rede**: contêiner ≈ nativo (camadas de sobreposição de sistema de arquivos e rede virtual acrescentam custo mensurável). VM paga caminho paravirtual (fila → VMM → hospedeiro); microVM com poucos dispositivos tem menos vazão que passagem direta. Runtime em sandbox paga travessia do mediador de arquivos e pilha de rede própria (mais lenta em geral).
- **Partida**: VM tradicional com firmware completo leva segundos. MicroVM chega a ~125 ms até o código da aplicação, com taxa de criação de até 150 por segundo por hospedeiro, e **menos de 5 MB** de sobrecarga de memória por instância (números do desenho original publicado para um serviço sem servidor; dependem de hardware e núcleo convidado enxuto). Contêiner comum sobe em dezenas de milissegundos de mecanismo, mas o tempo percebido é dominado por obter a imagem e iniciar a aplicação.
- **Pools pré-aquecidos**: se a criação leva *t* e a taxa é *r*, o tamanho médio do pool é *r × t* (lei de Little). Partida rápida reduz o pool e o desperdício; ver [08-mecanica-de-execucao-sem-servidor](./08-mecanica-de-execucao-sem-servidor.md).
- **Densidade**: sobrecarga fixa por instância limita quantas cabem. Com cargas pequenas e efêmeras (funções), sobrecarga fixa de dezenas de MiB inviabiliza economicamente; de poucos MiB, viabiliza. Multiplexar cargas não correlacionadas em um hospedeiro reduz a razão entre pico e média aproximadamente com a raiz do número de cargas; cargas do mesmo dono se comportam como uma só.

### Que nível de isolamento exigir

O nível depende de **quem escreve o código** e **do que o atacante ganha**. Escala resumida:

0. Mesmo processo / bibliotecas: sem isolamento; só para código totalmente confiável.
1. Contêiner comum endurecido: código próprio, mesma equipe de revisão, mesmo domínio de confiança.
2. Contêiner com sandbox de núcleo em espaço de usuário ou com perfil de chamadas muito restrito: código de equipes distintas da mesma organização; cargas com dados sensíveis dividindo nó.
3. MicroVM (ou VM): código de terceiros, plugins e funções de clientes, multi-inquilino com fronteira contratual.
4. VM em hospedeiro dedicado (sem co-residência) ou hardware dedicado: dados regulados, risco de canais laterais inaceitável.

Camadas se combinam: a prática dominante em plataformas de computação compartilhada é **VM/microVM como fronteira entre inquilinos** e **contêiner dentro dela** como fronteira entre cargas do mesmo inquilino. Isolamento de dados e de recursos entre inquilinos (modelo de dados, cotas por inquilino) não é coberto aqui: ver [multi-tenancy](../multi-tenancy/). Menor privilégio e contenção como controle de segurança: ver [seguranca-por-design](../seguranca-por-design/).

## Regras

1. **DEVE** tratar contêiner de núcleo compartilhado como fronteira de visibilidade e política, não como fronteira de segurança forte contra código hostil. Porque: uma falha do núcleo ou de recurso sem espaço de nomes compromete todos os contêineres do nó.
2. **DEVE** usar fronteira de VM/microVM (ou, no mínimo, runtime em sandbox) para executar código de terceiros, código gerado dinamicamente por usuários ou cargas de inquilinos que não confiam entre si. Porque: a interface exposta ao hospedeiro é muito menor que a do conjunto completo de chamadas de sistema.
3. **DEVE** combinar os cinco mecanismos de contêiner (espaços de nomes, grupos de controle, capacidades, filtro de chamadas, política de acesso a objetos) em vez de confiar em um só. Porque: cada um cobre uma dimensão que os outros não cobrem.
4. **DEVE** executar processos de contêiner com usuário não root, sistema de arquivos raiz somente leitura quando possível, e sem acesso a dispositivos do hospedeiro. Porque: reduz o que um atacante dentro do contêiner pode alterar.
5. **DEVE** descartar todas as capacidades e adicionar só as necessárias. Porque: a capacidade de administração do sistema equivale a quase todo o poder de root e anula a fronteira.
6. **DEVE** usar filtro de chamadas de sistema em lista de permissão (padrão: negar) para cargas não confiáveis. Porque: listas de bloqueio deixam passar chamadas novas, variantes e equivalentes.
7. **DEVE** habilitar a regra de "sem novos privilégios" antes de aplicar filtro e antes de executar binários da carga. Porque: impede que binário com bit de privilégio eleve o processo e contorne a restrição.
8. **DEVE NÃO** executar contêiner em modo privilegiado, nem montar o soquete do runtime de contêiner, nem montar o sistema de arquivos raiz do hospedeiro, nem compartilhar espaços de nomes de PID, rede ou IPC do hospedeiro, exceto em agentes de infraestrutura explicitamente justificados. Porque: cada uma dessas práticas reduz a fronteira a zero ou entrega o controle do nó.
9. **DEVE** manter o núcleo do hospedeiro, o hipervisor e o VMM atualizados e tratar atualização como obrigação operacional contínua. Porque: a segurança de qualquer fronteira é a do código atrás dela. Ver [28-manutencao-e-atualizacao-da-plataforma-de-execucao](./28-manutencao-e-atualizacao-da-plataforma-de-execucao.md).
10. **DEVE** isolar o próprio monitor de VM em um sandbox (usuário sem privilégio, raiz de sistema de arquivos próprio, espaços de nomes, filtro mínimo de chamadas). Porque: uma fuga da VM deve cair em um processo sem poder, não no hospedeiro.
11. **DEVE** impor limites de recursos (CPU, memória, processos, E/S) a toda carga isolada, inclusive para VMs. Porque: isolamento de visibilidade não impede um vizinho de esgotar recursos compartilhados. Ver [07-gestao-de-recursos-do-processo](./07-gestao-de-recursos-do-processo.md).
12. **DEVERIA** usar nós com sistema operacional mínimo, dedicado a executar contêineres, em vez de sistema de uso geral. Porque: menos serviços e pacotes reduz a superfície do hospedeiro.
13. **DEVERIA** segregar nós por nível de confiança (nós para carga sensível separados de nós para carga não confiável), mesmo com contêineres. Porque: limita o raio de dano de uma fuga.
14. **DEVERIA** medir sobrecarga e partida da carga real (ou de uma amostra representativa) antes de fixar o mecanismo. Porque: o custo de runtime em sandbox depende do perfil de chamadas de sistema e de E/S, e o de VM, do dimensionamento do convidado.
15. **DEVERIA** pré-aquecer instâncias isoladas quando a partida está no caminho de requisições. Porque: tamanho do pool = taxa × latência de criação; microVM pequena mantém o pool pequeno.
16. **DEVERIA** habilitar mitigações de canais laterais do hospedeiro em ambientes com inquilinos hostis e aceitar o custo, ou impor não co-residência. Porque: fronteiras de software e de VM compartilham cache e threads de hardware.
17. **EVITAR** espaços de nomes de usuário sem privilégio no hospedeiro quando nenhuma carga os necessita (permitir a criação apenas a quem precisa). Porque: ampliam a superfície do núcleo acessível a código sem privilégio.
18. **EVITAR** passagem direta de dispositivo físico a convidados não confiáveis. Porque: contorna a emulação e amplia a superfície de ataque.
19. **EVITAR** depender de "menos linhas de código" como argumento único de segurança. Porque: o desenho e a estreiteza da interface importam mais que o tamanho bruto.
20. **EVITAR** montar sistemas de arquivos compartilhados amplos entre convidado e hospedeiro. Porque: protocolos de compartilhamento de arquivos já foram fonte de falha no hospedeiro; prefira discos de bloco e canais com interface pequena.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Todo o código do nó é próprio, revisado e entregue pelo mesmo pipeline | Contêiner endurecido (regras 3 a 8) | Suba um nível de isolamento |
| Carga de terceiros, plugin de usuário ou código gerado em tempo de execução | MicroVM ou VM por carga/inquilino | Se compatibilidade de chamadas permitir e E/S for baixa, runtime em sandbox |
| Muitas cargas pequenas e efêmeras, partida em milissegundos importa | MicroVM com núcleo convidado enxuto e pool pré-aquecido | VM tradicional se a partida de segundos for aceitável |
| Carga intensiva em CPU, pouca chamada de sistema e pouca E/S de arquivo, código não confiável | Runtime em sandbox (menor custo que VM, interface menor que contêiner) | Se há muita E/S ou chamadas pequenas, microVM |
| Carga com muitas chamadas de sistema pequenas (cache, servidor estático de alta taxa) e confiável | Contêiner comum | Se não confiável, microVM em vez de sandbox de núcleo |
| Carga exige módulos do núcleo, montagens, rede avançada, drivers próprios | VM (núcleo convidado próprio) | Contêiner privilegiado só em nó dedicado e justificado |
| Binários arbitrários precisam rodar sem modificação | VM/microVM ou contêiner/sandbox | Unikernel ou sandbox de linguagem só se a carga for compilável para o alvo |
| Inquilinos distintos no mesmo hospedeiro | VM/microVM entre inquilinos; contêiner dentro | Hospedeiro dedicado por inquilino se risco de canal lateral for inaceitável |
| Fronteira de risco aceitável é "o nó" e a densidade é prioridade | Contêiner endurecido | Aumente isolamento ou segregue nós |
| Ambiente aninhado (VM dentro de VM) | Evite mecanismos que dependem de virtualização por hardware no aninhado; prefira contêiner ou runtime em sandbox com interceptação em espaço de usuário | Hospedeiro de hardware dedicado (bare metal) para microVMs |
| Partida está no caminho crítico e o custo de pool é alto | Reduzir tamanho/inicialização do convidado; restaurar a partir de instantâneo | Aceitar pool maior e medir custo |

> Nota (posição minoritária): parte dos autores sustenta que a diferença de segurança entre contêiner endurecido e microVM é menor do que o senso comum afirma, porque medições de código tocado no hospedeiro dão diferenças modestas e a microVM herda a complexidade do VMM e do hipervisor. A posição dominante em plataformas multi-inquilino é que a fronteira de hardware mais interface estreita continua sendo a melhor opção disponível para código hostil. Adote a posição dominante; use a minoritária como lembrete de que **configuração e interface** decidem, não o rótulo.

> Nota (posição minoritária): alguns defendem que um runtime em sandbox basta como fronteira de multi-inquilino. A posição dominante o trata como camada intermediária, com a ressalva de que ele ainda depende do núcleo real atrás.

## Checklist

**Ao planejar**

- [ ] Classificar quem escreve o código da carga (própria, de equipe parceira, de cliente, gerada) e o que um atacante ganha ao escapar.
- [ ] Escolher o nível de isolamento pela escala (contêiner endurecido, sandbox, microVM/VM, hospedeiro dedicado) e registrar a justificativa.
- [ ] Verificar se a carga precisa de recursos privilegiados do núcleo ou de binários arbitrários; isso restringe as opções.
- [ ] Estimar partida e sobrecarga fixa por instância com medição; calcular densidade e tamanho de pool pré-aquecido.
- [ ] Verificar suporte do ambiente de execução (nuvem, bare metal, virtualização aninhada) ao mecanismo escolhido.
- [ ] Definir segregação de nós por nível de confiança e política de não co-residência, se aplicável.
- [ ] Definir como o hospedeiro, o hipervisor e o VMM serão atualizados.
- [ ] Definir limites de recursos por instância e por inquilino.

**Ao revisar**

- [ ] Nenhum contêiner privilegiado, sem montagem do soquete do runtime, sem compartilhamento de espaços de nomes do hospedeiro, sem montagem da raiz do hospedeiro.
- [ ] Usuário não root, capacidades mínimas, sem novos privilégios, raiz somente leitura.
- [ ] Filtro de chamadas em lista de permissão para cargas não confiáveis.
- [ ] Caminhos sensíveis do pseudo-sistema de arquivos mascarados ou somente leitura.
- [ ] Monitor de VM roda em sandbox próprio e com filtro mínimo.
- [ ] Limites de CPU, memória, processos e E/S presentes em toda carga isolada.
- [ ] Carga de terceiros executa em fronteira de VM/microVM ou sandbox, nunca em contêiner comum.
- [ ] Medição de desempenho foi feita com perfil da carga real, não só com teste sintético.
- [ ] Plano de mitigação de canais laterais documentado para cargas hostis.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Código de cliente executado em contêiner comum no mesmo nó de outros clientes | Migrar para microVM/VM por inquilino ou runtime em sandbox, com contêiner dentro |
| Contêiner com modo privilegiado "para funcionar" | Descobrir a capacidade ou o dispositivo exato necessário e conceder só ele; se não for possível, usar VM |
| Soquete do runtime de contêiner montado dentro de contêiner | Usar API restrita do orquestrador; nunca expor o controle do runtime |
| Capacidade de administração do sistema concedida por conveniência | Remover; conceder capacidades específicas |
| Filtro de chamadas por lista de bloqueio | Reescrever como lista de permissão a partir de um perfil observado |
| Usuário root dentro do contêiner sem espaço de nomes de usuário | Executar como usuário comum; usar mapeamento de usuário se root interno for inevitável |
| Rótulo "isolado" tratado como garantia sem saber qual mecanismo está ativo | Documentar mecanismo, interface exposta e modelo de ameaça |
| VM de uso geral com firmware e dispositivos legados para funções efêmeras | Usar microVM com dispositivos mínimos |
| Runtime em sandbox em carga com milhões de chamadas pequenas por segundo | Medir; se custo for proibitivo, microVM ou contêiner endurecido conforme o risco |
| Pools enormes pré-aquecidos para esconder partida lenta | Reduzir tamanho e inicialização do convidado; restaurar de instantâneo; recalcular pool pela lei de Little |
| Nós misturando cargas sensíveis e hostis | Segregar por nível de confiança |
| Hipervisor/VMM/núcleo sem atualização por meses | Incluir na rotina de patch com janela e prioridade para falhas de fuga |
| Confiança em "sem root = seguro" | Lembrar que o núcleo compartilhado continua exposto; manter filtro e capacidades mínimas |
| Compartilhamento de diretório amplo entre hospedeiro e convidado | Disco de bloco dedicado ou canal de interface mínima |
| Dispositivo físico passado direto a convidado não confiável | Emulação paravirtual |

## Exemplo agnóstico

Política declarativa de isolamento escolhida por classe de carga (pseudocódigo neutro):

```
funcao escolher_isolamento(carga):               # do requisito mais forte ao mais fraco
    se carga.regulada ou carga.risco_canal_lateral_inaceitavel:
        retornar Perfil(tipo = "vm", hospedeiro = "dedicado_ao_inquilino")

    se carga.origem == "propria" e carga.dominio_confianca == no.dominio_confianca:
        retornar Perfil(
            tipo = "conteiner",
            usuario = "nao_root",
            capacidades = [],                    # descartar todas; adicionar só se justificado
            filtro_chamadas = "lista_de_permissao(perfil_da_carga)",
            sem_novos_privilegios = verdadeiro,
            raiz_somente_leitura = verdadeiro,
            espacos_de_nomes = [pid, rede, montagem, ipc, hostname, usuario],
            limites = carga.limites)

    se carga.origem em ["terceiro", "gerada_em_runtime"]:
        se (nao carga.precisa_binario_arbitrario e nao carga.faz_muita_chamada_pequena
            e carga.es_de_arquivo == "baixa"):
            retornar Perfil(tipo = "runtime_em_sandbox",
                            mediador_de_arquivos = verdadeiro,
                            filtro_hospedeiro = "minimo")
        retornar Perfil(tipo = "microvm",            # padrão para código de terceiro
                        nucleo_convidado = "enxuto",
                        dispositivos = [rede_paravirtual, bloco, canal_hospedeiro],
                        monitor_confinado = {usuario_sem_poder, raiz_propria,
                                             espacos_de_nomes, filtro_minimo},
                        limitadores_taxa = carga.limites_es_rede,
                        pool_pre_aquecido = taxa_criacao * latencia_criacao)

    retornar erro("classe de carga sem política")        # nunca cair em contêiner por omissão
```

Verificação operacional antes de liberar uma carga de terceiro:

```
verificar:
    carga.tipo != "conteiner_comum" quando carga.origem != "propria"
    monitor_de_vm.privilegios == nenhum
    hospedeiro.nivel_de_patch >= minimo_exigido
    nos_da_carga.rotulo_confianca == "hostil"      # sem mistura com nós sensíveis
    medicao.partida_p99 <= orcamento_de_partida
    medicao.sobrecarga_memoria_por_instancia * N <= memoria_do_no
```

## Referências

**Livros**

- Liz Rice, *Container Security*, cap. 4 (Container Isolation) e cap. 5 (Virtual Machines) — https://www.oreilly.com/library/view/container-security/9781492056690/ — (não aberto: citado por conhecimento consolidado; o acesso ao texto retornou 403, apenas a busca mostrou a prévia do cap. 5, que contrasta VM com núcleo próprio e contêiner com núcleo do hospedeiro) — embasa: composição de contêiner por espaços de nomes, grupos de controle, capacidades e filtros; diferença de fronteira entre VM e contêiner; confirmado por man7 (namespaces, cgroups, capabilities, seccomp), pelo artigo de Randal e pelo artigo do LWN abaixo.
- Michael Kerrisk, *The Linux Programming Interface* — (não aberto: citado por conhecimento consolidado; caps. sobre capacidades, namespaces e cgroups) — embasa: semântica das APIs de espaços de nomes e capacidades; confirmado pelas páginas de manual abaixo.

**Artigos/papers**

- Alexandru Agache et al., *Firecracker: Lightweight Virtualization for Serverless Applications*, NSDI 2020 — https://files.usenix.org/s3fs-public/cdn/nsdi20-paper-agache.pdf — embasa: critérios de escolha de isolamento (isolamento, densidade, desempenho, compatibilidade), VMM mínimo (~50 mil linhas, 96% menos que o VMM generalista comparado), dispositivos mínimos, sandbox do monitor (raiz própria, espaços de nomes, privilégios descartados, filtro com 24 chamadas), partida < 125 ms, até 150 microVMs/s, < 5 MB de sobrecarga, pool pelo teorema de Little.
- Anjali Randal, *The Ideal Versus the Real: Revisiting the History of Virtual Machines and Containers* (arXiv 1904.12226) — https://ar5iv.labs.arxiv.org/html/1904.12226 — embasa: fronteira VM × contêiner como espectro, implementações como abstrações com vazamentos, impacto de execução especulativa, interfaces estreitas.
- Gerald Popek, Robert Goldberg, *Formal Requirements for Virtualizable Third Generation Architectures*, 1974 — https://en.wikipedia.org/wiki/Popek_and_Goldberg_virtualization_requirements (resumo secundário aberto; o paper original não foi aberto) — embasa: instruções sensíveis × privilegiadas, interceptação e emulação, necessidade de extensões de hardware.
- Murugiah Souppaya, John Morello, Karen Scarfone, *Application Container Security Guide*, NIST SP 800-190, 2017 — https://csrc.nist.gov/pubs/sp/800/190/final (apenas a página de resumo foi aberta; o PDF não foi lido) — embasa: contêineres como virtualização em nível de sistema operacional com isolamento como tema central de risco.

**Blogs**

- James Bottomley (cobertura de Jonathan Corbet), *Measuring the security of containers vs. VMs* (LWN, 2018) — https://lwn.net/Articles/773976/ — embasa: perfil de ataque vertical e horizontal, contagem de funções do núcleo tocadas, diferença modesta entre contêiner comum e contêiner em microVM, custo do runtime em sandbox.
- Michael Kerrisk, *Namespaces in operation, part 1: namespaces overview* (LWN, 2013) — https://lwn.net/Articles/531114/ — embasa: espaços de nomes como abstrações de recursos globais, tipos, APIs de criação e entrada, espaços de nomes de usuário sem privilégio.

**Sites/guias de referência**

- Páginas de manual do Linux, *namespaces(7)* — https://man7.org/linux/man-pages/man7/namespaces.7.html — embasa: lista de tipos de espaço de nomes e o que isola, capacidades exigidas, criação sem privilégio de espaços de nomes de usuário, limites por usuário, tempo de vida.
- Páginas de manual do Linux, *cgroups(7)* — https://man7.org/linux/man-pages/man7/cgroups.7.html — embasa: v1 × v2, controladores, delegação, regra de processos apenas em nós folha.
- Páginas de manual do Linux, *capabilities(7)* — https://man7.org/linux/man-pages/man7/capabilities.7.html — embasa: divisão de privilégios de root, capacidade de administração como "novo root", conjuntos de capacidades, relação com espaços de nomes de usuário.
- Páginas de manual do Linux, *seccomp(2)* — https://man7.org/linux/man-pages/man2/seccomp.2.html — embasa: filtros de chamadas por programa BPF, ações, lista de permissão preferida, exigência de no_new_privs, limitações (argumentos por valor, vDSO).
- Documentação do gVisor, *What is gVisor?* — https://gvisor.dev/docs/ — embasa: núcleo de aplicação em espaço de usuário, processo mediador de arquivos, interface reduzida ao hospedeiro, compatibilidade parcial.
- Documentação do gVisor, *Performance Guide* — https://gvisor.dev/docs/architecture_guide/performance/ — embasa: custo por chamada de sistema, E/S de arquivo, memória, quando é adequado.
- Kata Containers, *Learn* — https://katacontainers.io/learn/ — embasa: runtime compatível com OCI/CRI que executa contêineres sobre VM sem reconstruir imagens; hipervisores intercambiáveis.
