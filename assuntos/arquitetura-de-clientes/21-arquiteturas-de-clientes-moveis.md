---
assunto: arquitetura-de-clientes
topico: arquiteturas-de-clientes-moveis
resumo: "Escolha entre nativo, multiplataforma, híbrido e web instalável, e como o ciclo de vida imposto pelo sistema, a restauração de estado, o trabalho em segundo plano, o push, as permissões e a adaptação de tela moldam a arquitetura do aplicativo."
quando_ler: "ao decidir a abordagem de um aplicativo móvel novo, ao desenhar estado, segundo plano, push ou permissões, ou ao suportar tablets e dobráveis"
relacionados: [arquitetura-de-clientes/01-fundamentos-de-arquitetura-de-clientes, arquitetura-de-clientes/06-gerencia-de-estado-no-cliente, arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede, arquitetura-de-clientes/15-persistencia-local-no-cliente, arquitetura-de-clientes/18-performance-mobile, arquitetura-de-clientes/22-distribuicao-de-clientes-moveis, arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo, arquitetura-de-clientes/25-antipadroes-e-criterios-de-escolha-em-clientes]
---
# Arquiteturas de clientes móveis

## Conceitos

**O que torna o móvel diferente.** O cliente móvel roda em um dispositivo com recursos limitados, sob um sistema operacional que é dono do ciclo de vida: ele cria, pausa, recria e mata componentes e o próprio processo sem pedir permissão, e sem garantir aviso prévio. Qualquer arquitetura de cliente móvel é, antes de tudo, uma resposta a quatro fatos: (1) o processo é descartável; (2) os componentes de tela são efêmeros e podem ser recriados por mudança de configuração (rotação, tamanho de janela, idioma); (3) o acesso a recursos sensíveis é mediado pelo usuário em tempo de uso; (4) o código chega ao usuário como binário versionado, atualizado no ritmo dele (ver [distribuição](./22-distribuicao-de-clientes-moveis.md) e [versões antigas em campo](./23-convivencia-com-versoes-antigas-em-campo.md)).

**Quatro famílias de abordagem.**

| Família | O que é | Interface | Acesso ao dispositivo |
|---|---|---|---|
| Nativo | Um código-base por plataforma, na linguagem e nos kits oficiais | Componentes da plataforma | Total e imediato |
| Multiplataforma com interface própria | Um código-base compartilhado; o framework desenha os pixels com seu motor de renderização | Componentes do framework, não da plataforma | Via camada de ponte ou plugins |
| Multiplataforma com componentes nativos | Um código-base compartilhado (lógica e descrição de tela); a árvore é traduzida para componentes da plataforma | Componentes da plataforma, comandados por ponte | Via ponte ou módulos nativos |
| Híbrido (visão web embutida) | Aplicação web dentro de um contêiner nativo com uma visão web | Web, dentro do contêiner | Via ponte contêiner-web |
| Web instalável | Aplicação web com manifesto e trabalhador de serviço, instalada pelo navegador | Web, em janela própria | Só o que o navegador expõe |

Uma sexta variante é comum: **compartilhar só a lógica** (domínio, regras, rede, persistência) em um módulo comum e manter a interface nativa em cada plataforma.

**Camadas do cliente.** A orientação dominante para clientes móveis é: camada de interface (elementos de tela mais um mantenedor de estado por tela), camada de dados (repositórios que abstraem fontes) e camada de domínio opcional (casos de uso reutilizados por vários mantenedores de estado). O estado de cada tipo de dado tem uma única fonte de verdade que o expõe de forma imutável; eventos sobem, estado desce (fluxo unidirecional). Os padrões de apresentação em si (MVC, MVP, MVVM) estão em [arquitetura-e-estilos](../arquitetura-e-estilos/); a gerência de estado em geral está em [gerência de estado no cliente](./06-gerencia-de-estado-no-cliente.md).

**Estados do aplicativo.** Modelo comum às plataformas: *não em execução* → *inativo* (em primeiro plano sem receber eventos, ex.: chamada recebida) → *ativo* → *segundo plano* (executa código por tempo limitado) → *suspenso* (na memória, sem executar) → encerrado pelo sistema sem aviso. O estado de tela segue outro ciclo (criada, visível, com foco, parada, destruída) e é afetado por eventos que não encerram o aplicativo: rotação, redimensionamento, entrada em multijanela, dobra do aparelho, troca de idioma.

**Dois tipos de morte que o código deve distinguir.**

- *Recriação por mudança de configuração*: o processo continua vivo; a tela é destruída e reconstruída. Um objeto retido em memória (mantenedor de estado) sobrevive.
- *Morte do processo*: o sistema mata o processo em segundo plano para liberar memória. Tudo o que estava só em memória some, inclusive o mantenedor de estado. Ao voltar, o usuário espera ver a mesma tela, com o mesmo conteúdo digitado. O retorno é uma recriação a partir do estado persistido ou salvo, não um simples "retomar".

**Estados de execução em segundo plano.** Em segundo plano, o sistema restringe CPU, rede e lançamento de serviços. Existem três categorias de trabalho: *assíncrono* (vive enquanto o aplicativo está em primeiro plano; some junto com ele), *agendado e garantido* (executa mesmo depois de o usuário sair; o sistema escolhe o momento conforme condições como rede e carga) e *serviço visível ao usuário* (execução contínua com indicação persistente, para o que não pode ser interrompido). Existem também APIs especializadas (geocerca, transferência iniciada pelo usuário, imagem em imagem) que substituem o serviço contínuo.

**Notificação push (lado cliente).** O servidor do produto envia a mensagem ao serviço de entrega da plataforma, que a entrega ao dispositivo. Há dois tipos de carga: *de notificação* (o sistema exibe sozinho quando o aplicativo está em segundo plano ou encerrado; o código só roda se o aplicativo estiver em primeiro plano ou quando o usuário toca) e *de dados* (entregue ao código do aplicativo, sujeita às restrições de segundo plano e de economia de energia). Um push com ação é, na prática, um link profundo: toca, abre uma tela específica com contexto. Entregabilidade, preferências e fan-out do lado do servidor estão em [componentes-comuns-de-produto](../componentes-comuns-de-produto/).

**Permissões em tempo de uso.** Acesso a dados ou sensores sensíveis (localização, câmera, microfone, contatos, notificações) exige consentimento do usuário no momento do uso. O sistema exibe um diálogo padrão que o aplicativo **não pode customizar**; o aplicativo só controla *quando* pede e o que mostra antes e depois. Quantas vezes o diálogo aparece depende da plataforma: numa, a segunda recusa já é permanente; noutra, o sistema pergunta uma única vez e guarda a resposta. Projete como se houvesse um só pedido. Existem concessões únicas (só desta vez), revogação a qualquer momento (o que pode matar o processo) e redefinição automática de permissões de aplicativos sem uso.

## Regras

1. **DEVE** tratar o processo como descartável: todo estado que o usuário não admitiria perder (rascunho, posição de fluxo, itens selecionados) é persistido ou salvo fora da memória do processo. Porque: o sistema mata processos em segundo plano sem aviso e sem chamar callback de encerramento.
2. **DEVE** salvar o estado ao entrar em segundo plano, nunca no evento de encerramento. Porque: o evento de encerramento é raro ou inexistente quando o sistema mata o processo.
3. **DEVE** separar estado de tela (efêmero, vive no mantenedor de estado e é recriável) de estado de aplicação (persistente, com fonte única de verdade em camada de dados). Porque: componentes de tela são destruídos e recriados com frequência.
4. **DEVE** não guardar dados nem estado nos pontos de entrada do sistema (telas, serviços, receptores de eventos). Porque: são lançados isoladamente, fora de ordem, e destruídos a qualquer momento.
5. **DEVE** restaurar o estado com um mecanismo em dois níveis: o mantenedor de estado em memória cobre a recriação por mudança de configuração; um mecanismo de estado salvo, pequeno e serializável (identificadores, não objetos), cobre a morte do processo; o dado volumoso vem da camada de dados persistente. Porque: o primeiro é rápido mas não sobrevive à morte do processo; o segundo sobrevive mas tem cota pequena.
6. **DEVE** guardar no estado salvo só identificadores e entradas do usuário e recarregar o conteúdo da fonte de verdade. Porque: estado salvo grande estoura cota e fica obsoleto.
7. **DEVE** testar a morte do processo explicitamente (matar em segundo plano e reabrir, em todas as telas e fluxos de várias etapas). Porque: o teste normal nunca exercita esse caminho e a falha só aparece em produção.
8. **DEVE** pedir permissão em contexto, quando o usuário inicia a funcionalidade que a exige, nunca na abertura do aplicativo. Porque: o pedido sem contexto é negado com mais frequência e a primeira negação já pode ser a última: há plataforma que não pergunta de novo.
9. **DEVE** verificar a permissão a cada uso do recurso, não só uma vez. Porque: o usuário pode revogar a qualquer momento e o sistema pode redefinir automaticamente.
10. **DEVE** degradar com elegância na recusa: manter o que funciona sem a permissão, indicar na própria interface o que ficou indisponível e por quê, sem bloquear a tela inteira. Porque: o usuário precisa poder continuar e a recusa é uma decisão legítima.
11. **DEVE** respeitar a recusa: não reinsistir nem empurrar o usuário às configurações com insistência. Porque: pressão repetida corrói a confiança e as plataformas penalizam o comportamento.
12. **DEVERIA** exibir uma explicação própria (tela de contexto) antes do diálogo do sistema quando o motivo não for óbvio, sempre com opção de dispensar. Porque: o diálogo do sistema diz o que, não por quê.
13. **DEVERIA** pedir a permissão mais estreita que atende ao caso (aproximada em vez de precisa, só em uso em vez de sempre, seletor do sistema em vez de acesso total). Porque: reduz o atrito e a superfície de privacidade.
14. **DEVE** escolher a categoria de trabalho em segundo plano pelo requisito, nesta ordem: assíncrono se pode morrer com a tela; agendado e garantido se pode ser adiado; serviço visível ao usuário só se interrompê-lo estraga a experiência e há indicação ao usuário; API especializada, se existir, antes de qualquer serviço contínuo. Porque: cada degrau acima custa bateria e é mais restrito pelo sistema.
15. **DEVE** tornar todo trabalho agendado idempotente, retomável e curto (quebrar em subtarefas; trabalho longo é interrompido). Porque: o sistema decide quando e se executa, e pode interromper.
16. **EVITAR** consulta periódica ao servidor. Porque: gasta bateria; use push para sinalizar e trabalho agendado para sincronizar sob demanda.
17. **DEVE** tratar o push como entrada com o aplicativo em qualquer estado: primeiro plano (decidir se exibe, atualiza a tela ou ignora), segundo plano (o sistema exibe; ao toque, rotear com o contexto da carga), encerrado (o toque inicia o processo; o roteamento ocorre na inicialização). Porque: o código recebe o mesmo evento por caminhos diferentes em cada estado.
18. **DEVE** tratar a carga do push como dica, não como fonte de verdade: ao abrir pelo toque, buscar o dado atual em vez de confiar no conteúdo da carga. Porque: a entrega é sem garantia de ordem, pode atrasar, duplicar ou ser descartada.
19. **DEVE** deduplicar e aceitar fora de ordem o processamento de mensagens push de dados (identificador de mensagem, versão do recurso). Porque: o serviço de entrega não garante exatamente uma vez nem ordem.
20. **DEVE** tratar a notificação, a permissão de notificação e o link profundo como um só caminho de entrada, com um roteador único. Porque: push, link externo e restauração entram por portas diferentes e precisam chegar à mesma tela com o mesmo estado.
21. **DEVE** tolerar o usuário sem permissão de notificação: o fluxo não pode depender do push para funcionar. Porque: o usuário pode desativar, e o push não é garantido.
22. **DEVE** dimensionar o layout pela janela disponível (classes de tamanho por largura e altura), nunca pelo tipo do aparelho. Porque: a janela muda durante a vida do aplicativo (multijanela, dobra, redimensionamento) e um aparelho não garante um tamanho.
23. **DEVE** preservar o estado de interface em mudanças de configuração e em redimensionamentos, tratando-os como eventos normais. Porque: rotação e dobra recriam a tela e o usuário não pode perder o que digitou.
24. **DEVERIA** projetar layouts canônicos (lista e detalhe, painel de apoio, feed) a partir da maior largura e depois reduzir, com componentes reutilizáveis e recompostos conforme a classe. Porque: o espaço extra é onde há mais decisões de design; reduzir é mais simples que ampliar.
25. **DEVE** isolar o acesso à API da plataforma em poucos adaptadores na borda e manter o restante do código sem dependência dela. Porque: reduz acoplamento, viabiliza teste e é o que permite trocar ou compartilhar a camada de lógica.
26. **DEVE** decidir a abordagem (nativo, multiplataforma, híbrido, web) com os critérios da seção Decisões, registrar a decisão e os gatilhos de revisão. Porque: a troca depois custa uma reescrita e a decisão errada é difícil de reverter.
27. **EVITAR** escolher multiplataforma só para "ter um código-base" sem medir o custo da camada de integração, das atualizações do framework e de falhas só reproduzíveis em um dispositivo. Porque: a economia some quando o produto exige profundidade de plataforma.
28. **EVITAR** dependência de segundo plano para correção funcional (ex.: "a sincronização rodará à noite"). Porque: o sistema não garante o horário nem a execução.
29. **DEVE** planejar links profundos e restauração de estado desde o início da arquitetura. Porque: acrescentá-los depois exige mudar a navegação inteira e todos os pontos de entrada.
30. **DEVE** definir cedo a política de versões mínimas de sistema suportadas. Porque: cada versão antiga mantida multiplica os caminhos de teste e as exceções de comportamento.

## Decisões

### Escolha da abordagem

| Se | Faça | Senão |
|---|---|---|
| O produto depende de recursos profundos do dispositivo (câmera avançada, sensores contínuos, segundo plano pesado, acessibilidade fina, realidade aumentada, jogos de alto desempenho) | **Nativo** | Considerar multiplataforma |
| O desempenho e o "sentimento" da plataforma são o diferencial e há equipe por plataforma | **Nativo** | Multiplataforma |
| Há uma equipe só, orçamento limitado e interface majoritariamente padrão (formulários, listas, fluxos de negócio) | **Multiplataforma** com componentes nativos | Nativo para a parte crítica |
| A marca exige a mesma interface exata nas plataformas, com pouca integração de sistema | **Multiplataforma com interface própria** | Componentes nativos |
| A regra de negócio é complexa, estável e deve ser idêntica nas plataformas, mas a interface precisa ser nativa | **Lógica compartilhada, interface nativa** | Multiplataforma completa |
| Já existe aplicação web madura, o conteúdo é majoritariamente documento ou formulário e o acesso ao dispositivo é mínimo | **Híbrido**: contêiner nativo com visão web (só para as telas que o exigem) | Web instalável |
| Alcance imediato, instalação sem loja, atualização instantânea, uso eventual, acesso limitado ao dispositivo e aceitação de limitações de plataforma | **Web instalável** | Híbrido ou nativo |
| Precisa de presença em loja, mas a base é web | Web instalável **empacotada** para a loja, ou híbrido | Nativo |
| Precisa de push, badges, atalhos e segundo plano confiáveis em todos os sistemas | **Nativo ou multiplataforma** (o suporte da web varia por plataforma) | Web instalável com degradação |
| O time tem competência em um stack web e o produto tolera perda de fidelidade | Web instalável ou híbrido | Nativo |
| O produto é interno ou de vida curta | A abordagem mais barata que atende (web instalável ou multiplataforma) | Nativo |

Critérios ponderáveis, em ordem usual de peso: profundidade de acesso ao dispositivo; requisitos de desempenho e de fluidez; competência e tamanho da equipe; tempo até o mercado; custo de manutenção a longo prazo (atualizações do framework, dívida das pontes); fidelidade ao padrão visual de cada plataforma; acessibilidade; necessidade de loja e de controle de versões; política de atualização (instantânea na web, mediada por loja no binário).

> Nota (posição minoritária): parte da indústria adota multiplataforma com sucesso em escala e argumenta que a diferença de desempenho é irrelevante para a maioria dos produtos. Há também relatos de empresas grandes que abandonaram multiplataforma depois de anos, citando custo de integração, falhas dependentes de dispositivo, dependência de pontes e dificuldade de contratar. Adote a posição dominante: decida por critérios do produto e da equipe, e trate a escolha como reversível apenas a alto custo.

### Estado e restauração

| Se | Faça | Senão |
|---|---|---|
| O dado é preferência de tela ou rascunho pequeno | Estado salvo da tela (serializável, pequeno) | Persistir em armazenamento local |
| O dado é conteúdo da camada de dados | Reler da fonte de verdade ao restaurar; guardar só o identificador | Cache local persistente |
| O usuário está no meio de um fluxo de várias etapas | Persistir o rascunho a cada passo, não só ao sair | Salvar ao entrar em segundo plano |
| A tela só precisa sobreviver à rotação | Mantenedor de estado em memória | Estado salvo |
| O estado contém dado sensível | Não salvar em estado restaurável sem proteção | Descartar e pedir de novo |

### Segundo plano

| Se | Faça | Senão |
|---|---|---|
| O trabalho só interessa com a tela visível | Trabalho assíncrono atrelado ao ciclo de vida da tela | Agendado |
| Pode ser adiado e deve terminar mesmo se o usuário sair | Tarefa agendada e garantida, com condições (rede, carga) | Serviço visível |
| Precisa começar agora e é curto, disparado por evento | Trabalho curto na janela dada pelo sistema; passar o resto para tarefa agendada | Serviço visível |
| É contínuo, percebido pelo usuário (navegação, gravação, reprodução) | Serviço visível com indicação persistente | API especializada |
| Existe API especializada (geocerca, transferência grande, imagem em imagem) | Usar a API especializada | Serviço visível |
| Quer saber de novidade no servidor | Push como sinal, tarefa agendada para sincronizar | Consulta periódica (evitar) |

### Permissões

| Se | Faça | Senão |
|---|---|---|
| A permissão é para funcionalidade que o usuário acabou de acionar | Pedir agora, com contexto | Tela explicativa e depois pedir |
| O diálogo ainda não foi exibido e o motivo não é óbvio pela ação | Explicação própria e dispensável antes do diálogo do sistema | Pedir direto |
| A plataforma dá o sinal de que vale explicar depois de uma recusa | Mostrar explicação dispensável e pedir de novo | Sem esse sinal: tratar a recusa como permanente |
| Recusa permanente (o diálogo não aparece mais) | Mostrar o estado indisponível e oferecer caminho opcional para as configurações do sistema, sem insistir | Degradar |
| Existe alternativa sem permissão (seletor do sistema, teclado, entrada manual) | Preferir a alternativa | Pedir a permissão mais estreita |
| A funcionalidade precisa de acesso em segundo plano | Exigir a permissão de segundo plano separadamente, depois da de uso em primeiro plano, com justificativa | Reavaliar a necessidade |

### Push do lado do cliente

| Se | Faça | Senão |
|---|---|---|
| O aplicativo está em primeiro plano | Tratar no código: atualizar a tela, exibir aviso interno ou suprimir | Deixar o sistema exibir |
| Em segundo plano, carga de notificação | O sistema exibe; ao toque, rotear pelo contexto da carga e buscar dado atual | Carga de dados com exibição própria |
| Encerrado, toque do usuário | Inicializar, ler a intenção de lançamento e rotear após a restauração | Abrir na tela inicial |
| Carga só de dados | Processar rápido, agendar trabalho para o resto, tolerar descarte pelo sistema | Preferir carga de notificação |
| Mensagem pode chegar duplicada ou fora de ordem | Deduplicar por identificador e comparar versão | Idempotência no dado |

### Telas, orientação e dobráveis

| Se | Faça | Senão |
|---|---|---|
| Largura compacta (telefone em retrato) | Uma coluna, navegação inferior | — |
| Largura média | Duas colunas opcionais, navegação lateral compacta | Estender o layout compacto |
| Largura expandida ou maior | Lista e detalhe lado a lado, navegação lateral | Layout médio com margens |
| Altura compacta (telefone em paisagem) | Evitar duas colunas, recolher barras | Rolagem |
| Dobrável aberto, posição de mesa | Dividir conteúdo e controles pelo eixo da dobra | Layout da classe de tamanho |
| Redimensionamento livre | Tratar como mudança de classe, sem recriar o fluxo | Preservar estado |

## Checklist

**Ao planejar**

- [ ] Decisão de abordagem registrada com os critérios e os gatilhos de revisão.
- [ ] Lista de recursos do dispositivo usados e das permissões associadas, cada uma com a funcionalidade que a aciona.
- [ ] Política de versões mínimas de sistema e de aparelhos.
- [ ] Estado classificado em: efêmero de tela, salvo para restauração, persistido na camada de dados.
- [ ] Fonte única de verdade definida para cada tipo de dado.
- [ ] Tarefas em segundo plano classificadas (assíncrona, agendada, serviço visível) e com política de repetição.
- [ ] Mapa de pontos de entrada: ícone, link profundo, push, atalhos, retomada; um roteador único.
- [ ] Comportamento do push definido para primeiro plano, segundo plano e encerrado.
- [ ] Comportamento de cada permissão negada, revogada e permanentemente negada.
- [ ] Classes de tamanho e layouts canônicos definidos para telefone, tablet, dobrável e multijanela.
- [ ] Plano de teste de morte do processo e de mudança de configuração em cada tela.

**Ao revisar**

- [ ] Nenhuma tela, serviço ou receptor guarda dado de domínio.
- [ ] Estado salvo contém só identificadores e entradas do usuário, é pequeno e serializável.
- [ ] Salvamento ocorre ao entrar em segundo plano, não no encerramento.
- [ ] Matar o processo em cada tela e reabrir leva ao ponto esperado, sem erro e sem perda de entrada.
- [ ] Permissão é pedida em contexto, verificada a cada uso e tratada na recusa sem bloquear a interface.
- [ ] Nenhuma lógica de negócio depende de execução em segundo plano em horário fixo.
- [ ] Trabalho agendado é idempotente e curto; trabalho contínuo tem indicação ao usuário.
- [ ] Mensagens push são tratadas de forma idempotente, com busca do dado atual ao abrir.
- [ ] O fluxo funciona sem permissão de notificação.
- [ ] Layout decidido por classe de tamanho, não por "é tablet".
- [ ] Receptores e observadores registrados no menor escopo e cancelados ao sair.
- [ ] Dependência da API da plataforma restrita à borda.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Dados de domínio em campos da tela ou do serviço | Mover para mantenedor de estado e camada de dados |
| Rotação ou dobra apaga formulário ou volta ao início | Estado de tela em mantenedor retido e estado salvo |
| Aplicativo "reinicia" do zero ao voltar de segundo plano depois de um tempo | Restauração a partir do estado salvo e da persistência |
| Salvar apenas no evento de encerramento | Salvar ao entrar em segundo plano |
| Pedir todas as permissões na primeira abertura | Pedir em contexto, no momento do uso |
| Tela cheia de bloqueio quando a permissão é negada | Degradar a funcionalidade e indicar o que falta |
| Reinsistir no pedido após recusa | Respeitar; oferecer caminho opcional |
| Assumir que a permissão concedida continua válida | Verificar a cada uso |
| Consultar o servidor em intervalo fixo | Push como sinal e tarefa agendada |
| Lançar thread longa em receptor de evento | Entregar a tarefa agendada |
| Depender de push para correção funcional | Tratar o push como otimização; sincronizar também ao abrir |
| Confiar na ordem e na unicidade das mensagens push | Deduplicar e comparar versão |
| Tratar push, link profundo e restauração com caminhos distintos | Roteador único de entrada |
| Layout por "isTablet" | Classes de tamanho da janela |
| Layout só para telefone em retrato | Layouts canônicos para classes maiores |
| Visão web para o aplicativo inteiro por conveniência | Reservar para telas que exigem; usar nativo ou multiplataforma para o núcleo |
| Escolher multiplataforma sem prova de conceito dos recursos críticos | Construir primeiro a fatia mais difícil |
| Receptor registrado e nunca cancelado | Cancelar no mesmo escopo do registro |
| Mensageria interna do próprio processo por mecanismo entre processos | Usar fluxos observáveis ou callbacks dentro do processo |

## Exemplo agnóstico

Fluxo de tela de checkout com restauração, permissão em contexto e entrada por push, em pseudocódigo.

```
// Camada de dados: fonte única de verdade, persistente
repositório Pedidos:
    observar(idPedido) -> fluxo<Pedido>      // lê do armazenamento local, atualiza da rede
    atualizar(idPedido, mudança)             // grava local primeiro, sincroniza depois

// Mantenedor de estado da tela (vive enquanto a tela está na pilha de navegação)
classe EstadoCheckout:
    entrada: idPedido                         // vem do estado salvo, não do objeto
    rascunhoCupom: texto                      // entrada do usuário
    estadoUI = combinar(Pedidos.observar(idPedido), rascunhoCupom)

    salvarParaRestauracao() -> mapa:
        retornar { "idPedido": idPedido, "cupom": rascunhoCupom }   // só identificador e entrada
    restaurar(mapa):
        idPedido = mapa["idPedido"]; rascunhoCupom = mapa["cupom"]
        // o conteúdo do pedido NÃO está no mapa: vem de Pedidos.observar

// Ciclo de vida
ao_entrar_em_segundo_plano():
    persistir(EstadoCheckout.salvarParaRestauracao())
    agendar_sincronização(idempotente, exige rede)   // tarefa agendada, não thread própria

ao_criar_tela(mapaSalvo):
    se mapaSalvo existe: EstadoCheckout.restaurar(mapaSalvo)
    senão: EstadoCheckout.entrada = argumentoDeNavegação

// Permissão em contexto
ao_tocar("Escanear cartão"):
    escolher estado_da_permissão(CÂMERA):          // consultado a cada uso: pode ter sido revogada
        concedida:         abrir_scanner()
        nunca_pedida:      mostrar_explicação(dispensável) -> aceitou ? solicitar(CÂMERA) : entrada_manual()
        pode_pedir_de_novo: mostrar_explicação(dispensável) -> aceitou ? solicitar(CÂMERA) : entrada_manual()
                                                    // só na plataforma que dá esse sinal
        recusada, restrita: entrada_manual()        // o diálogo não aparece mais

ao_resultado_permissão(CÂMERA, concedida):
    concedida ? abrir_scanner() : entrada_manual()

entrada_manual():                                   // degradação sem bloqueio
    mostrar_inline("Digite os dados do cartão", ação_opcional = "Permitir câmera nas configurações")

// Entrada única de rota (push, link profundo, restauração)
roteador.abrir(intenção):
    destino = interpretar(intenção)          // ex.: {tela: "pedido", id: 42}
    garantir_pilha_de_navegação(destino)
    // a tela busca o dado atual; a carga do push é só dica

// Push
ao_receber_push(mensagem):
    se duplicada(mensagem.id) ou obsoleta(mensagem.versão): ignorar
    se app_em_primeiro_plano:
        atualizar(Pedidos) ; exibir_aviso_interno_se_relevante()
    senão:
        // sistema exibe a notificação; o toque dispara roteador.abrir(intenção da mensagem)
```

## Referências

**Livros**

- Gergely Orosz, *Building Mobile Apps at Scale: 39 Engineering Challenges*, capítulos sobre estado da aplicação e eventos, notificações push, links profundos, suporte offline e fragmentação — (não aberto: citado por conhecimento consolidado; a lista de desafios do livro foi conferida na série de artigos do autor, listada abaixo) — embasa: estado dirigido por eventos do sistema, push como link profundo com ação, planejar links profundos cedo, política de versões mínimas.

**Artigos/papers**

- Android Developers, *Guide to app architecture* — https://developer.android.com/topic/architecture — embasa: camadas de interface e dados, fonte única de verdade, fluxo unidirecional, não guardar estado em componentes, adaptação a múltiplos formatos de tela.
- Android Developers, *Handle activity state changes* — https://developer.android.com/guide/components/activities/state-changes — embasa: recriação por mudança de configuração, mantenedor de estado mais estado salvo para sobreviver à morte do processo, ausência de garantia de callback de encerramento.
- Apple Developer Documentation, *Managing your app's life cycle* — https://developer.apple.com/documentation/uikit/managing-your-app-s-life-cycle — embasa: estados do aplicativo, salvar ao entrar em segundo plano, restauração de estado por cena. Observação: a extração automática da página retornou conteúdo parcial, completado por conhecimento consolidado da documentação; revalidar nomes de callbacks na fonte antes de implementar.
- Android Developers, *Request runtime permissions* — https://developer.android.com/training/permissions/requesting — embasa: pedir em contexto, não bloquear, degradação graciosa, recusa permanente após mais de uma negação, permissão de uso único, redefinição de permissões sem uso.
- Apple Developer Documentation, *Requesting access to protected resources* — https://developer.apple.com/documentation/uikit/requesting-access-to-protected-resources (texto lido em https://developer.apple.com/tutorials/data/documentation/uikit/requesting-access-to-protected-resources.json) — embasa: o sistema pergunta na primeira tentativa, guarda a escolha e não pergunta de novo; conferir a autorização a cada acesso.
- Android Developers, *Background tasks overview* — https://developer.android.com/develop/background-work/background-tasks — embasa: categorias de trabalho em segundo plano e critérios de escolha, limite prático de execução de tarefas agendadas, push como sinal para sincronizar.
- Android Developers, *Broadcasts overview* — https://developer.android.com/develop/background-work/background-tasks/broadcasts — embasa: receptor de evento com vida curta, não iniciar trabalho longo no receptor, registro no menor escopo, não usar mecanismo entre processos dentro do processo.
- Android Developers, *Window size classes* — https://developer.android.com/develop/ui/compose/layouts/adaptive/window-size-classes — embasa: classes de tamanho por largura e altura, janela dinâmica, não decidir por tipo de aparelho.
- Firebase, *Firebase Cloud Messaging message types* — https://firebase.google.com/docs/cloud-messaging/customize-messages/set-message-type — embasa: cargas de notificação e de dados, comportamento por estado do aplicativo, limite de carga.

**Blogs**

- Gergely Orosz, *10 Engineering Challenges Due to the Nature of Mobile Applications*, The Pragmatic Engineer — https://blog.pragmaticengineer.com/10-engineering-challenges-due-to-the-nature-of-mobile-applications/ — embasa: estado corrompido por eventos assíncronos e encerramento sem aviso, push como link profundo, links profundos subestimados, fragmentação e política de versões mínimas, offline.

**Sites/guias de referência**

- web.dev, *Learn PWA: Installation* — https://web.dev/learn/pwa/installation — embasa: critérios de instalabilidade dependentes do navegador, manifesto, diferenças de instalação por plataforma, empacotamento para lojas.
- web.dev, *Learn PWA: Tools and debug* — https://web.dev/learn/pwa — embasa: requisito de HTTPS para trabalhador de serviço, limites de ferramentas e suporte entre navegadores.
