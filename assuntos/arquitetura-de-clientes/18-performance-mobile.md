---
assunto: arquitetura-de-clientes
topico: performance-mobile
resumo: "Desempenho de apps móveis: partida a frio/morna/quente, fluidez de quadros, memória e encerramento do processo, rádio e bateria, limites de segundo plano, tamanho do app, dispositivos fracos e custo de pontes multiplataforma."
quando_ler: "ao definir orçamento de desempenho de um app móvel, ao projetar a partida, listas, rede em segundo plano, ou ao reduzir tamanho e consumo de energia"
relacionados: [arquitetura-de-clientes/17-performance-web, arquitetura-de-clientes/15-persistencia-local-no-cliente, arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede, arquitetura-de-clientes/21-arquiteturas-de-clientes-moveis, arquitetura-de-clientes/22-distribuicao-de-clientes-moveis, arquitetura-de-clientes/16-build-empacotamento-e-compatibilidade-de-plataformas, arquitetura-de-clientes/24-observabilidade-no-cliente, escalabilidade-e-performance, sistemas-distribuidos-e-consistencia]
---
# Performance mobile

## Conceitos

**Premissa do ambiente.** Um app móvel roda em um dispositivo com CPU, memória, bateria e rádio limitados, sob um sistema operacional que arbitra todos esses recursos entre muitos apps. O sistema, não o app, decide quando o processo nasce, quando morre, quando pode trabalhar em segundo plano e quanto de rede pode consumir. Projetar para mobile é projetar para a perda: de processo, de memória, de rede e de execução.

**Partida (launch).** Três estados:

- **Fria**: não há processo. O sistema cria o processo, inicializa o runtime, o app executa sua inicialização global, cria a tela principal e desenha o primeiro quadro. É o pior caso e a base de otimização: melhorar a partida fria melhora as demais.
- **Morna**: o processo pode existir, mas a tela precisa ser recriada, ou o processo foi encerrado e a tela é restaurada a partir de estado salvo.
- **Quente**: o app volta ao primeiro plano com a interface ainda residente; só falta redesenhar. Se a memória foi reduzida por eventos de pressão, parte dos objetos precisa ser recriada.

**Métricas de partida.**

- **Tempo até a exibição inicial (TTID)**: do gesto de abrir até o primeiro quadro desenhado. Diz ao usuário que algo está acontecendo.
- **Tempo até a exibição completa (TTFD)**: até o conteúdo principal estar visível e utilizável, incluindo dados carregados de forma assíncrona. O sistema não consegue inferi-lo; o app precisa sinalizá-lo explicitamente.
- Ambas importam: TTID baixo com TTFD alto é um app que "abre" e não serve.

**O que domina a partida fria.** Trabalho síncrono na thread principal antes do primeiro quadro: inicialização eager de bibliotecas e singletons globais, E/S de disco, desserialização, criação de hierarquias de interface grandes, decodificação de imagens, inicialização de subsistemas que a primeira tela não usa. Em plataformas com carregamento dinâmico de bibliotecas, a quantidade de módulos carregados e inicializadores estáticos também pesa antes mesmo do código do app. Código executado interpretado ou compilado sob demanda na primeira execução é mais lento que código pré-compilado.

**Orçamento de quadro.** A tela é atualizada a uma taxa fixa (60, 90, 120 Hz). O tempo disponível por quadro é 1/taxa: cerca de 16 ms a 60 Hz, 11 ms a 90 Hz, 8 ms a 120 Hz. Estourar o orçamento não atrasa o quadro em alguns milissegundos: o quadro inteiro é descartado e o usuário percebe travamento (*jank*). Classes comuns de gravidade: quadro lento (acima do orçamento até ~700 ms), quadro congelado (acima de ~700 ms) e app sem resposta (segundos, com possível encerramento pelo sistema).

**Thread de interface.** Uma única thread processa entrada, layout e gravação de desenho. Qualquer trabalho longo nela bloqueia entrada e animação. A thread de interface deve apenas receber resultados prontos; outras threads postam informação para ela, não o contrário. Parte do desenho ainda ocorre em uma thread de renderização separada, onde operações baratas de gravar podem ser caras de executar (recorte por caminho arbitrário, caminhos grandes alterados a cada quadro, upload de imagens grandes para a GPU).

**Memória e morte de processo.** Memória modificada pelo app não pode ser paginada para disco: só é liberada quando o app solta referências. O sistema impõe um teto de heap por processo (variável por dispositivo) e, sob pressão, mata processos em cache, preferindo os que retêm mais memória. Um app em segundo plano pode ser encerrado a qualquer momento, independentemente do uso. Consequência: o estado de interface necessário para retomar deve ser reconstruível (estado salvo e persistência local), e o app deve reagir a sinais de pressão liberando caches. Dispositivos de entrada têm pouca RAM, CPU lenta, armazenamento lento: lá a pressão é a regra.

**Rádio e bateria.** O rádio celular tem estados de energia controlados pela rede. Sair de ocioso para conectado custa latência (de ~100 ms em redes modernas a segundos em redes antigas) e energia; depois da transferência, o rádio permanece em estado de alta potência até temporizadores expirarem (cauda de energia), e esse tempo **não depende do tamanho da transferência**. Logo, muitas requisições pequenas e espaçadas mantêm o rádio quase sempre ligado e custam muito mais energia que os bytes sugerem. Em ordem de grandeza, o rádio ocioso consome dezenas de vezes menos que conectado e transmitindo.

**Limites de execução em segundo plano.** Para proteger bateria e memória, o sistema restringe: serviços de segundo plano de longa duração, receptores de eventos implícitos declarados estaticamente, alarmes, execução ilimitada após o app sair da tela. O usuário também pode colocar o app em modo restrito (sem execução em segundo plano). A via suportada é delegar o trabalho ao agendador do sistema, declarando condições (tipo de rede, carga da bateria, ociosidade) e deixando o sistema agrupar execuções de vários apps. O sistema pode atrasar, agrupar ou negar a execução; o app não tem garantia de horário.

**Tamanho do app.** Tamanho de download e de instalação afeta conversão de instalação, sucesso de download em redes ruins ou com franquia de dados, espaço do dispositivo e, por consequência, desinstalações. O tamanho também influencia tempo de carga, memória e energia. Os componentes que mais pesam: código (incluindo código gerado e bibliotecas pensadas para servidor/desktop), recursos (imagens, em vários densidades), bibliotecas nativas por arquitetura de CPU, idiomas e ativos de mídia.

**Pontes em soluções multiplataforma.** Em frameworks cuja lógica roda em um runtime separado do código nativo (interpretador de script, motor próprio), cada travessia da fronteira custa serialização, cópia e agendamento entre threads. Fluxos de alta frequência (gestos, rolagem, animação por quadro, listas grandes) que atravessam a ponte a cada quadro estouram o orçamento. A inicialização do runtime também entra na partida fria. A mitigação é manter fluxos por quadro do lado nativo (ou do runtime de interface), travessias raras e em lote, e carregar o runtime e os módulos sob demanda.

## Regras

1. **DEVE** definir orçamentos de desempenho por dispositivo de referência de entrada (não o aparelho do desenvolvedor): partida fria (TTID e TTFD), taxa de quadros em fluxos centrais, memória de pico, tamanho de download. Porque: sem número e sem aparelho fraco, regressão não é detectada.
2. **DEVE** tratar a partida fria como caso base de otimização. Porque: otimizá-la reduz custo das partidas morna e quente também.
3. **DEVE** manter a thread de interface livre de E/S (disco, rede), parsing, decodificação de imagem, criptografia e cálculo pesado. Porque: um quadro que passa do orçamento é descartado inteiro, e bloqueio longo vira "sem resposta".
4. **DEVE** adiar para depois do primeiro quadro tudo que a primeira tela não precisa: bibliotecas de análise, SDKs de terceiros, caches, sincronizações. Usar inicialização preguiçosa em vez de singletons globais criados na inicialização do processo. Porque: a inicialização global executa antes de qualquer pixel.
5. **DEVE** sinalizar explicitamente o instante de "exibição completa" quando o conteúdo é carregado de forma assíncrona. Porque: sem o sinal, a métrica de TTFD não existe ou mede o ponto errado.
6. **DEVE** desenhar um estado inicial imediato (esqueleto, dados em cache, conteúdo parcial) e preencher depois, em vez de bloquear o primeiro quadro em rede. Porque: rede móvel tem latência de centenas de ms a segundos.
7. **DEVE** usar o mecanismo de tela de abertura do sistema (e não uma tela extra nem a desativação da janela de pré-visualização do sistema). Porque: o mecanismo próprio é mais rápido e evita tempo extra no início.
8. **DEVE** usar listas virtualizadas e reciclagem de itens para coleções longas, com atualizações diferenciais (inserir/remover/mover itens) em vez de recarregar a lista inteira. Porque: a recarga total reassocia, remede e redesenha todos os itens em um único quadro.
9. **DEVE** manter a associação de dados a itens de lista trivial (copiar campos já prontos para as views), com formatação, ordenação e conversões feitas antes, fora da thread de interface. Porque: a associação roda a cada item que entra na tela, dentro do quadro.
10. **DEVE** animar propriedades de desenho (translação, rotação, opacidade, escala), não propriedades de layout (margens, tamanhos). Porque: layout a cada quadro é a causa mais comum de quadros perdidos em animação.
11. **DEVE** decodificar imagens no tamanho de exibição (redução na decodificação), em thread de fundo, com cache limitado e antecipação do upload à GPU quando houver suporte. Porque: bitmap maior que a área exibida desperdiça memória e tempo de upload; imagens são o maior consumidor de memória típico.
12. **DEVE** projetar toda tela para sobreviver à morte do processo: estado mínimo de navegação e entrada salvo no mecanismo de estado salvo do sistema, dados de domínio recuperáveis de persistência local ou do servidor. Porque: o sistema encerra processos em segundo plano sem aviso. Ver [persistência local](./15-persistencia-local-no-cliente.md).
13. **DEVE** reagir a sinais de pressão de memória liberando caches reconstruíveis (imagens, listas pré-computadas), proporcionalmente ao nível do sinal. Porque: processos que retêm menos memória em segundo plano têm mais chance de sobreviver e retomar rápido.
14. **DEVE** dimensionar caches pelo limite de memória consultado do dispositivo, nunca por constante fixa. Porque: o teto de heap varia por ordem de grandeza entre aparelhos.
15. **DEVE** agrupar requisições de rede: coalescer chamadas pequenas, enviar telemetria e eventos em lote e aproveitar janelas em que o rádio já está ativo. Porque: a cauda de energia independe do tamanho do envio.
16. **DEVE** delegar trabalho adiável ao agendador do sistema, com restrições declaradas (rede sem custo, carregando, ocioso) e tarefas idempotentes e retomáveis. Porque: o sistema agrupa execuções entre apps e é o único caminho suportado em segundo plano.
17. **DEVE** substituir polling por notificação enviada pelo servidor (push) ou por escuta de eventos enquanto o app está aberto. Porque: polling periódico mantém o rádio em ciclos de alta potência.
18. **DEVE** liberar recursos de energia (localização, sensores, wake locks, conexões persistentes, animações em segundo plano) assim que não forem necessários, e pedir a menor precisão e frequência suficientes. Porque: um recurso de alto consumo esquecido ligado domina o consumo do app e pode levar o sistema ou o usuário a restringi-lo.
19. **DEVE** testar com o modo de segundo plano restrito e com economia de bateria. Porque: é o comportamento que parte dos usuários realmente tem.
20. **DEVE** medir em build de release (otimizado, não depurável), em aparelho físico de entrada e, quando possível, com perfis pré-compilados do caminho crítico. Porque: builds de depuração desativam otimizações e distorcem a medição.
21. **DEVE** adotar distribuição que entrega apenas o código e os recursos necessários ao dispositivo (divisão por densidade, idioma e arquitetura), e remover código e recursos não usados no build. Porque: o tamanho pesa em instalação, retenção e em redes ruins.
22. **DEVERIA** usar perfis de partida e perfis pré-compilados gerados a partir de jornadas reais (partida, navegação, rolagem) para que o caminho crítico chegue já otimizado. Porque: evita interpretação e compilação sob demanda na primeira execução de cada instalação e atualização.
23. **DEVERIA** entregar recursos grandes e raros (módulos de funcionalidades secundárias, mídia pesada, modelos) sob demanda, após a instalação. Porque: reduz o download inicial; o custo é tratar o estado "ainda não baixado" na interface.
24. **DEVERIA** adaptar-se ao tipo de rede e ao modo de economia de dados: qualidade de imagem, prefetch e sincronização reduzidos em rede com franquia ou lenta. Porque: usuários de dispositivos de entrada costumam estar em rede limitada.
25. **DEVERIA** automatizar testes de desempenho (partida, rolagem da lista principal) no CI com limites de regressão. Porque: desempenho degrada gradualmente e sem teste só é percebido em campo. Coleta de campo: ver [observabilidade no cliente](./24-observabilidade-no-cliente.md).
26. **DEVERIA** em stacks multiplataforma com ponte, manter fluxos por quadro (gestos, animações, rolagem) no lado de interface sem travessia da ponte, e travessias em lote. Porque: cada travessia custa serialização e troca de thread.
27. **EVITAR** inicializar SDKs de terceiros no início do processo "por garantia". Porque: cada um soma tempo de partida e memória, fora do seu controle.
28. **EVITAR** hierarquias de interface profundas, layouts que fazem múltiplas passadas de medição aninhadas, e criar view/tipos de item em excesso. Porque: custo de layout cresce de forma superlinear com o aninhamento.
29. **EVITAR** alocação de objetos em laços executados por quadro. Porque: gera coletas de lixo que podem estourar o orçamento de quadro.
30. **EVITAR** recortes por caminho arbitrário e edição de caminhos grandes a cada quadro. Porque: são baratos de gravar e caros de executar na thread de renderização.
31. **EVITAR** chamadas de comunicação entre processos do sistema na thread de interface (consultas a serviços do sistema dentro de associação de item ou desenho). Porque: bloqueiam a thread de forma imprevisível; armazene o valor em cache ou consulte fora dela.
32. **EVITAR** vetores complexos e animações quadro a quadro em bitmap onde bastaria vetor leve ou animação declarativa. Porque: custo de renderização e de tamanho; por outro lado, vetor grande renderiza mais devagar que bitmap.
33. **EVITAR** bibliotecas projetadas para servidor/desktop e código gerado volumoso (tipos enumerados em excesso, geradores de código que produzem milhares de métodos). Porque: inflam o tamanho do código e a carga de partida.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Inicialização global de módulo lenta (>~10–20 ms) | Mover para inicialização preguiçosa ou para depois do primeiro quadro, em thread de fundo | Manter inline apenas se a primeira tela realmente depende dela |
| Primeira tela depende de rede | Mostrar cache ou esqueleto e sinalizar exibição completa ao chegar o dado | Bloquear apenas se o dado é indispensável e não existe versão local |
| Lista longa e heterogênea | Virtualizar, reduzir tipos de item, atualizar de forma diferencial, preparar dados fora da thread de interface | Lista curta e fixa: renderização direta basta |
| Animação visível | Animar propriedades de desenho; usar animações do compositor/renderizador | Se precisa animar layout, limitar a área e medir em aparelho fraco |
| Tarefa pesada disparada por gesto | Thread de fundo + indicação de progresso | Se < 1 ms, executar inline |
| Sincronização periódica | Agendador do sistema com restrições + push do servidor para dados frescos | Polling só em primeiro plano e por tempo curto |
| Muitas requisições pequenas | Coalescer em lote e enviar com o rádio ativo; telemetria em lote | Requisição interativa (ação do usuário) não espera lote |
| Trabalho deve rodar mesmo se o app fechar | Tarefa persistente no agendador do sistema, idempotente | Se pode ser perdido, rodar em primeiro plano sem garantia |
| Execução longa e visível ao usuário (ex.: reprodução, navegação) | Serviço de primeiro plano com notificação persistente, nos tipos permitidos | Trabalho curto/adiável vai para o agendador |
| Imagens grandes | Reduzir na decodificação ao tamanho exibido, cache com teto, formato de menor tamanho | Ícones pequenos e estáticos: vetor |
| Dispositivo de pouca RAM detectado | Reduzir caches, qualidade de imagem, pré-carregamento e animações; limitar processos auxiliares | Dispositivo comum: perfil padrão |
| Download inicial grande | Divisão por dispositivo + recursos sob demanda + remoção de não usados | Se funcionalidade essencial, mantê-la no pacote base |
| Stack com ponte e fluxo por quadro | Manter o fluxo no lado de interface, sem travessia por quadro | Fluxos de baixa frequência (cliques, carga de tela) toleram a ponte |
| Equipe sem aparelho de entrada | Adquirir/emular aparelho de referência e executar testes nele | Não otimizar às cegas no aparelho topo de linha |

> Nota (posição minoritária): alguns guias priorizam descarte agressivo de estado em segundo plano (liberar tudo ao sair da tela) e outros recomendam manter caches quentes para retomada rápida. A posição dominante: caches reconstruíveis são liberados por sinal de pressão, não proativamente; o estado essencial vai para persistência.

> Nota (posição minoritária): em stacks multiplataforma recentes, a ponte assíncrona clássica foi substituída por acesso síncrono direto ao nativo; nesses stacks o custo por travessia é menor, mas a regra de não atravessar a cada quadro continua valendo por precaução e portabilidade.

> Nota (posição minoritária): alguns autores defendem pré-compilar o app inteiro na instalação; a posição dominante é compilar apenas o caminho crítico (perfis), pois compilação total aumenta tempo de instalação, disco e memória.

## Checklist

**Ao planejar**

- [ ] Definido aparelho de referência de entrada e orçamentos: TTID, TTFD, taxa de quadros, memória de pico, tamanho do download.
- [ ] Mapeado o caminho crítico de partida (o que a primeira tela precisa) e o que pode ser adiado.
- [ ] Projetado estado de retomada após morte do processo para cada tela.
- [ ] Planejado quais tarefas vão ao agendador do sistema, quais precisam de serviço de primeiro plano e quais podem ser perdidas.
- [ ] Planejado lote/coalescência de rede e uso de push em lugar de polling.
- [ ] Estratégia de tamanho: divisão por dispositivo, recursos sob demanda, política de imagens e de dependências.
- [ ] Se multiplataforma, identificados fluxos por quadro e como evitam a ponte.
- [ ] Definidos testes automatizados de partida e rolagem no CI.

**Ao revisar**

- [ ] Nenhuma E/S, parsing ou decodificação na thread de interface (verificado em rastreio, não só por leitura de código).
- [ ] Inicialização global enxuta; SDKs adiados; medição de partida fria em build de release no aparelho de entrada.
- [ ] O sinal de exibição completa é emitido no ponto certo.
- [ ] Listas com reciclagem, atualização diferencial, poucos tipos de item e associação trivial.
- [ ] Animações usam propriedades de desenho; nenhum layout por quadro.
- [ ] Imagens decodificadas no tamanho exibido; cache com teto vindo do limite do dispositivo; reage a pressão de memória.
- [ ] Teste de morte de processo e de retomada executado (matar processo em segundo plano e reabrir).
- [ ] Sem polling; requisições agrupadas; recursos de energia liberados; testado com economia de bateria e modo restrito.
- [ ] Relatório de tamanho do pacote comparado ao orçamento; código e recursos não usados removidos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Partida fria lenta e inicialização de muitos SDKs no ponto de entrada do processo | Inicialização preguiçosa; adiar para depois do primeiro quadro |
| Tela de abertura própria como atividade extra ou janela de pré-visualização desativada | Usar o mecanismo de tela de abertura do sistema |
| Primeira tela espera resposta de rede para existir | Cache local + esqueleto; carregar em paralelo |
| Rolagem trava ao entrar itens novos; rastreio mostra "inflar"/criar a cada item | Reduzir tipos de item, achatar hierarquia, pré-carregar itens, reciclar |
| Lista inteira recarregada a cada pequena mudança | Atualização diferencial |
| Animação de margem/tamanho a cada quadro | Animar translação/escala/opacidade |
| Imagem 4000×3000 exibida em 200×200 | Reduzir na decodificação; cache por tamanho |
| App perde formulário ou navegação ao voltar do segundo plano | Estado salvo + persistência; testar morte de processo |
| Cache de tamanho fixo derruba o app em aparelho de 2 GB | Dimensionar pelo limite consultado; liberar por sinal |
| Polling a cada 10–60 s | Push do servidor; agendador com restrições |
| Telemetria enviada evento a evento | Lote com envio periódico ou ao ter rádio ativo |
| Wake lock ou localização contínua esquecidos | Escopo explícito e liberação em todos os caminhos de saída |
| Serviço de segundo plano permanente "para manter sincronizado" | Agendador do sistema + push |
| Gesto/rolagem processado via ponte por quadro em stack multiplataforma | Mover para o lado de interface; lote |
| Medição de desempenho só em build de depuração e aparelho topo de linha | Release, aparelho de entrada, rastreio |
| Pacote cresce a cada versão sem controle | Orçamento de tamanho no CI; relatório de composição; remoção de não usados |
| Todos os idiomas, densidades e arquiteturas de CPU no download de todos os usuários | Divisão por dispositivo na distribuição |

## Exemplo agnóstico

Pseudocódigo da partida com caminho crítico enxuto, sinal de exibição completa e retomada após morte de processo.

```text
// Ponto de entrada do processo: SOMENTE o essencial
onProcessStart():
    registrarTratadorDeFalhas()            // barato
    // NÃO inicializar: análise, anúncios, caches, banco completo

onFirstFrameDrawn():                       // depois do primeiro quadro
    agendarEmFundo(inicializarAnalise)
    agendarEmFundo(aquecerCaches)

onScreenCreate(estadoSalvo):
    ui.desenharEsqueleto()                 // primeiro quadro imediato
    sinalizacao = iniciarSinalDeExibicaoCompleta()   // conta tarefas pendentes

    sinalizacao.registrar("dados")
    emFundo:
        dados = repositorio.lerLocal(chaveDaTela, estadoSalvo)   // rápido, do disco
        naUI: ui.mostrar(dados)
        sinalizacao.liberar("dados")
        dadosNovos = rede.buscar(chaveDaTela)                    // em paralelo
        repositorio.gravarLocal(dadosNovos)
        naUI: ui.atualizarDiferencial(dadosNovos)

    // quando todas as tarefas liberam: marca TTFD

onSaveState():                             // chamado antes de o processo poder morrer
    return { rotaAtual, idSelecionado, textoEmEdicao }   // pequeno; dados grandes vão ao banco local

onMemoryPressure(nivel):
    se nivel >= MODERADO: cacheDeImagens.reduzirPara(50%)
    se nivel >= CRITICO:  cacheDeImagens.esvaziar(); liberarListasPrecomputadas()
```

```text
// Rede em lote e trabalho em segundo plano
telemetria.enfileirar(evento)             // memória, sem rede
agendadorDoSistema.agendarPeriodico(
    tarefa = enviarLoteDeTelemetria,
    restricoes = { redeSemCusto: verdadeiro, ociosoOuCarregando: verdadeiro },
    idempotente = verdadeiro)             // sistema pode atrasar/agrupar

// Lista: atualização diferencial e associação trivial
aoReceberLista(novaLista):
    delta = diferenca(itensAtuais, novaLista, chave = item.id)   // fora da UI
    naUI: lista.aplicar(delta)             // inserções/remoções/movimentos

aoAssociarItem(view, item):                // dentro do quadro: só copiar
    view.titulo = item.tituloPronto
    view.imagem.definirComCancelamento(item.urlMiniatura, tamanho = view.tamanho)
```

Orçamento de exemplo (valores ilustrativos, calibrar por produto):

| Métrica | Aparelho de entrada | Aparelho médio |
|---|---|---|
| Partida fria, TTID | ≤ 2,0 s | ≤ 1,0 s |
| Partida fria, TTFD | ≤ 4,0 s | ≤ 2,5 s |
| Quadros acima do orçamento (rolagem da lista principal) | ≤ 5% | ≤ 1% |
| Quadros congelados (> 700 ms) | 0 | 0 |
| Download | ≤ meta de tamanho definida por mercado | idem |

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking*, cap. 7 "Mobile Networks" (e cap. 8, otimização para aplicações móveis) — https://hpbn.co/mobile-networks/ — embasa: estados do controlador de rádio, cauda de energia independente do tamanho da transferência, custo de latência ocioso→conectado, ordens de grandeza de potência do rádio, recomendação de agrupar requisições e de projetar para o limite inferior de vazão e superior de latência.
- Doug Sillars, *High Performance Android Apps* (O'Reilly) — (não aberto: citado por conhecimento consolidado) caps. sobre rede, bateria, renderização e tamanho — embasa: práticas de rede em lote, renderização e medição em aparelhos reais; confirmado pelas fontes abertas abaixo.
- Gergely Orosz et al., *Building Mobile Apps at Scale* (autopublicado) — (não aberto: citado por conhecimento consolidado) caps. sobre desempenho e tamanho do app — embasa: orçamentos de desempenho e de tamanho como prática de organização e medição em CI; confirmado pelos guias abertos abaixo.

**Artigos/papers**

- Android Developers, "App startup time" — https://developer.android.com/topic/performance/vitals/launch-time — embasa: partida fria/morna/quente, TTID e TTFD, sinalização de exibição completa, inicialização preguiçosa, causas de partida lenta e tela de abertura do sistema.
- Android Developers, "Baseline Profiles overview" — https://developer.android.com/topic/performance/baselineprofiles/overview — embasa: perfis pré-compilados do caminho crítico (~30% de ganho de execução), perfis de partida para layout de código, comparação entre compilação total, parcial e sob demanda.

**Blogs**

- (nenhum blog aberto: as páginas de blog tentadas não estavam acessíveis; ver problemas.)

**Sites/guias de referência**

- Android Developers, "Slow rendering" — https://developer.android.com/topic/performance/vitals/render — embasa: orçamento de quadro por taxa de atualização, quadros lentos e congelados, relação com ANR, atualizações diferenciais de lista, animação de propriedades de desenho, upload de imagens, atrasos de escalonamento e comunicação entre processos, alocação e coleta de lixo.
- Android Developers, "Background optimization" — https://developer.android.com/topic/performance/background-optimization — embasa: limites de segundo plano, modo restrito pelo usuário, agendador do sistema com restrições de rede e carga, substituição de eventos implícitos, simulação de restrição em testes.
- Android Developers, "Overview of memory management" — https://developer.android.com/topic/performance/memory-overview — embasa: memória modificada não paginável, teto de heap por processo, processos em cache mortos sob pressão, coleta de lixo e orçamento de quadro, sinais de pressão de memória, teste de estresse de memória.
- Android Developers, "Reduce your app size" — https://developer.android.com/topic/performance/reduce-apk-size — embasa: efeito do tamanho em instalação e desinstalação, formato de distribuição com divisão por dispositivo, remoção de código e recursos não usados, vetores, formatos de imagem, custo de enumerações e código gerado, limites de tamanho.
