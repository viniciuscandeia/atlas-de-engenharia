---
assunto: infraestrutura-e-runtime
topico: inicializacao-do-processo-e-sinais
resumo: "Como o processo deve partir (validar, falhar cedo, abrir dependências, aquecer, só então aceitar tráfego), o papel do processo raiz do contêiner (repasse de sinais e coleta de órfãos), semântica dos sinais, códigos de saída, política de reinício com recuo e tempo de partida."
quando_ler: "ao desenhar a sequência de partida de um serviço, definir o ponto de entrada de uma imagem, escolher política de reinício ou investigar laço de falha, processo zumbi ou parada que demora e termina em morte forçada"
relacionados: [infraestrutura-e-runtime/02-aplicacao-de-doze-fatores, infraestrutura-e-runtime/05-imagens-de-conteiner, infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/07-gestao-de-recursos-do-processo, infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao, infraestrutura-e-runtime/11-desligamento-gracioso, infraestrutura-e-runtime/13-configuracao-em-runtime, infraestrutura-e-runtime/08-mecanica-de-execucao-sem-servidor, resiliencia-e-tolerancia-a-falhas]
---
# Inicialização do processo, sinais e processo raiz

## Conceitos

**Partida como fase própria.** O processo passa por estados distintos: *iniciando* (ainda não serve), *pronto* (aceita tráfego), *encerrando*. Esta nota cobre a primeira fase e o que a cerca: sequência de partida, o processo raiz do contêiner, sinais, códigos de saída e reinício. Verificações de saúde e prontidão estão em [10-verificacoes-de-saude-e-prontidao](./10-verificacoes-de-saude-e-prontidao.md); o desligamento está em [11-desligamento-gracioso](./11-desligamento-gracioso.md). Recuperação rápida como estratégia de resiliência (crash-only) está em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Fontes e validação de configuração em profundidade estão em [13-configuracao-em-runtime](./13-configuracao-em-runtime.md). Partida a frio em funções está em [08-mecanica-de-execucao-sem-servidor](./08-mecanica-de-execucao-sem-servidor.md).

**Sequência canônica de partida.**

1. Carregar configuração (ambiente, arquivos, segredos).
2. Validar configuração por completo: tipos, obrigatórios, coerência entre campos. Falha aqui encerra o processo.
3. Inicializar observabilidade mínima (log, métricas) para que as falhas seguintes sejam visíveis.
4. Abrir dependências *obrigatórias* (banco, broker, cache de que o serviço não vive sem), com tempo limite e número limitado de tentativas.
5. Aquecer: carregar caches, compilar o que for preguiçoso, estabelecer pools de conexões.
6. Registrar manipuladores de sinais (na prática, bem antes: ver regra 6).
7. Só então abrir o ponto de escuta e declarar-se pronto.

**Falhar cedo (fail fast).** Se o processo já pode determinar que não conseguirá cumprir sua função, deve sair imediatamente com erro claro, em vez de subir "degradado" e falhar de forma difusa sob carga. Falha na partida é barata e visível: o orquestrador a vê, a métrica conta, o log diz o motivo. Falha em produção, horas depois, é cara e ambígua.

**Dependência obrigatória, opcional e transitória.** *Obrigatória*: sem ela o serviço não tem função (armazenamento primário). *Opcional*: o serviço funciona de modo reduzido sem ela (recomendações, cache). *Transitória*: está indisponível agora, mas voltará (a outra parte também está partindo). A resposta correta para cada uma é diferente (ver Decisões).

**Travamento circular na partida.** Se A espera B para partir e B espera A, nenhum parte. A forma sutil: A só fica "pronto" após B responder à sua verificação de prontidão e B só fica pronto após A responder. Dependência estrita na partida deve formar um grafo acíclico; ciclos reais se quebram fazendo um dos lados subir sem o outro e se reconectar depois.

**Processo raiz (PID 1) do contêiner.** Em um espaço de nomes de processos isolado, o primeiro processo recebe o identificador 1 e herda duas responsabilidades do sistema init clássico, além do seu trabalho:

- *Coletar órfãos (reaping).* Quando um processo morre, seu estado de saída permanece na tabela de processos até o pai chamar `wait`. Se o pai morre antes, os filhos são adotados pelo processo raiz. Se este não chama `wait`, os mortos permanecem como zumbis, ocupam entradas da tabela de processos e podem esgotá-la, impedindo novos processos.
- *Repassar sinais.* O processo raiz não recebe o tratamento padrão de sinais: um sinal para o qual ele não instalou manipulador é ignorado, não termina o processo. Por isso um programa comum, quando vira processo raiz, deixa de morrer com o sinal de término. O orquestrador espera o prazo de graça e então mata à força.

**Armadilha do shell como processo raiz.** Se o ponto de entrada é um comando em forma de linha de shell, o shell vira processo raiz e a aplicação é filha. O shell tipicamente não repassa sinais ao filho e só sai quando o filho sai. Resultado: o sinal de término não chega à aplicação, e a parada vira morte forçada após o prazo. Solução: forma de vetor de argumentos (sem shell) ou substituir o shell pela aplicação (`exec`) no último comando do script.

**Init mínimo.** Programa pequeno que será o processo raiz, inicia um único filho, coleta órfãos, repassa sinais (opcionalmente ao grupo de processos inteiro), espera o filho terminar e sai com o mesmo código dele. Muitas plataformas oferecem ativá-lo com uma opção. Pode ser dispensado quando a aplicação é um único processo que já trata sinais corretamente e nunca cria filhos que sobrevivam ao pai. Na dúvida, use.

**Sinais relevantes (semântica POSIX).**

| Sinal | Natureza | Padrão | Uso na operação |
|---|---|---|---|
| término (TERM) | pedido de término, capturável | termina | pedido normal de parada; dispara o desligamento gracioso |
| interrupção (INT) | teclado, capturável | termina | desenvolvimento local; tratar igual ao TERM |
| morte (KILL) | incondicional, **não capturável, bloqueável nem ignorável** | termina | último recurso após o prazo de graça; sem limpeza |
| parada (STOP) | **não capturável** | para o processo | depuração; não usar como mecanismo de operação |
| desconexão (HUP) | terminal perdido | termina | por convenção, recarga de configuração em alguns serviços; escolha e documente |
| filho (CHLD) | mudança de estado de um filho | ignora | gatilho para coletar filhos mortos |
| pipe quebrado (PIPE) | escrita sem leitor | termina | tratar como erro de escrita, não como morte do processo |

O sinal de morte não permite limpeza: arquivos parciais, transações abertas, itens de fila não devolvidos. Todo o desenho de término depende de o TERM chegar e ser tratado dentro do prazo; o KILL deve ser a exceção, não o caminho normal.

**Códigos de saída.** Zero significa sucesso. Não zero significa falha; convenções comuns: 1 para erro genérico, 2 para uso incorreto/configuração inválida, 126/127 para comando não executável ou inexistente, e 128+N para morte pelo sinal N (137 para KILL, geralmente falta de memória ou parada forçada; 143 para TERM). O código de saída é o único canal de diagnóstico que sobrevive ao processo e alimenta a política de reinício.

**Política de reinício e recuo.** O supervisor (orquestrador ou gerenciador de serviços) decide se reinicia o processo conforme o código de saída. As políticas típicas: nunca; sempre; só em falha; só em término anormal (sinal, tempo esgotado). Para cargas de longa duração, a escolha usual é "só em falha" ou "sempre". Para tarefas finitas, "só em falha" ou "nunca". Reinício imediato e ilimitado produz um **laço de falha na partida**: o processo cai, reinicia, cai de novo, consome CPU, enche o log e castiga a dependência que talvez seja a causa. O **recuo exponencial** (atraso que dobra a cada falha, com teto e zerado após um período estável) é a mitigação padrão; valores típicos de mercado: início em dezenas de segundos ou menos, teto de poucos minutos, reinício do contador após alguns minutos sem falha. Um **jitter** (atraso aleatório) evita que muitas réplicas reiniciem em sincronia.

**Tempo de partida como propriedade de projeto.** O tempo entre "processo criado" e "pronto" determina: velocidade de reação a pico de carga (escala), tempo de recuperação após falha de nó, duração de implantações graduais e custo de ociosidade. Orçamento sugerido: segundos, não minutos. O que cabe em partida: leitura de configuração, abertura de conexões, aquecimento. O que não cabe: migração de esquema longa, download grande de dados, compilação.

## Regras

1. **DEVE** validar toda a configuração antes de abrir qualquer dependência ou ponto de escuta, e sair com código não zero e mensagem que nomeie o campo inválido. Porque: configuração errada é erro permanente; reiniciar nunca o corrige e subir parcialmente esconde o defeito.
2. **DEVE** falhar cedo quando uma dependência obrigatória permanece indisponível após o limite de tentativas. Porque: subir sem ela cria um processo "vivo" que responde erro a tudo, enganando balanceadores e operadores.
3. **DEVE** só abrir o ponto de escuta (ou declarar prontidão) depois de dependências obrigatórias abertas e aquecimento concluído. Vale para a partida: depois dela, a queda de dependência compartilhada pela frota não derruba a prontidão ([10](./10-verificacoes-de-saude-e-prontidao.md), regra 8). Porque: tráfego recebido antes da hora vira erro para o usuário.
4. **DEVE** limitar toda espera por dependência na partida com tempo limite por tentativa e total, usando recuo com jitter entre tentativas. Porque: espera infinita é travamento silencioso; tentativas sem recuo martelam uma dependência já em dificuldade.
5. **DEVE** separar o erro de configuração (permanente, não reiniciar em laço rápido) do erro de dependência (transitório, tentar de novo) por códigos de saída distintos. Porque: o supervisor e o operador precisam saber se reiniciar adianta.
6. **DEVE** instalar o tratamento dos sinais de término e interrupção o mais cedo possível na partida, antes de operações demoradas. Porque: um término recebido durante a partida deve interromper a partida de forma limpa, não ser ignorado até o prazo expirar.
7. **DEVE** garantir que o ponto de entrada da imagem execute a aplicação sem intermediário de shell ou com substituição do shell pela aplicação, e que o processo raiz receba os sinais e os repasse. Porque: shell como processo raiz engole o término e causa morte forçada em toda parada.
8. **DEVE** usar um init mínimo como processo raiz sempre que o contêiner possa criar processos filhos ou rodar software de terceiros não auditado quanto à coleta de órfãos. Porque: sem coleta, zumbis esgotam a tabela de processos; sem repasse, o término não alcança a aplicação.
9. **DEVE** tratar término (TERM) e interrupção (INT) pelo mesmo caminho de desligamento; o comportamento detalhado está em [11-desligamento-gracioso](./11-desligamento-gracioso.md). Porque: o ambiente local usa INT e produção usa TERM; os dois devem testar o mesmo código.
10. **DEVE** configurar política de reinício com recuo exponencial, teto e reinício do contador após período estável, e jitter quando houver muitas réplicas. Porque: reinício imediato transforma falha de partida em carga adicional e logs inúteis.
11. **DEVERIA** registrar a causa da falha de partida no log de erro antes de sair, com a dependência, o endereço lógico e o número da tentativa, nunca com segredos. Porque: o processo morre, o log é tudo que resta.
12. **DEVERIA** retornar códigos de saída com convenção documentada pelo serviço (configuração inválida, dependência indisponível, falha interna) e mapear termos do sinal em código 128+N de forma consciente. Porque: o supervisor e os alertas dependem de distinguir os casos; um término por sinal tratado deveria sair com zero ou com código explicitamente aceito como sucesso, para não ser contado como falha.
13. **DEVERIA** mover para etapa anterior à partida (tarefa de inicialização separada, ou passo de implantação) o que for longo, destrutivo ou executado uma vez (migração de esquema, preparação de dados). Porque: partida roda a cada reinício e a cada réplica; trabalho pesado ali multiplica o tempo e a corrida entre réplicas.
14. **DEVERIA** medir o tempo de partida por fase (configuração, dependências, aquecimento, até pronto) e tratá-lo como orçamento com alerta de regressão. Porque: partida lenta degrada escala e recuperação e só é notada tarde se ninguém mede.
15. **DEVERIA** aquecer o que for crítico para a latência (pools, caches pequenos, caminhos de código quentes) *antes* de declarar prontidão, mas com tempo limite. Porque: a primeira requisição não deve pagar pelo aquecimento, mas aquecimento ilimitado é partida lenta.
16. **EVITAR** esperar dependências no processo de aplicação com laço infinito sem limite quando a plataforma oferece etapa de inicialização separada ou verificação de prontidão. Porque: espera embutida mascara o motivo da lentidão e acopla a aplicação à topologia.
17. **EVITAR** ordenar a partida de componentes por atrasos fixos ("dormir 30 segundos"). Porque: é frágil, lento no caso bom e insuficiente no caso ruim; use condição verificável.
18. **EVITAR** dependências cíclicas de prontidão na partida. Porque: o ciclo trava todos os participantes; quebre-o permitindo que um lado suba sem o outro.
19. **EVITAR** encadear o sinal de parada/suspensão ou o de morte como parte do fluxo normal de operação. Porque: ambos são incapturáveis e não permitem limpeza.
20. **EVITAR** subir "degradado" sem sinalização por dependência *obrigatória* ausente. Porque: o estado degradado precisa ser explícito (métrica, prontidão parcial); caso contrário é falha silenciosa.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Configuração inválida ou ausente | Sair imediatamente, código de configuração, mensagem nomeando o campo; política de reinício com recuo longo ou sem reinício rápido | Prosseguir para a abertura de dependências |
| Dependência obrigatória indisponível na partida | Tentar de novo com recuo e jitter, limite de tentativas e de tempo total; esgotado, sair com código de dependência | Se a plataforma tem etapa de inicialização separada, mover a espera para lá |
| Dependência opcional indisponível | Subir sem ela, marcar a capacidade como reduzida (métrica, prontidão parcial) e reconectar em segundo plano | Tratar como obrigatória |
| Dependência transitória por partida concorrente (a outra parte também está subindo) | Esperar com limite e recuo; não ordenar por atraso fixo | Falhar cedo e deixar o supervisor reiniciar com recuo |
| Dois serviços que se esperam mutuamente | Quebrar o ciclo: um lado sobe sem o outro e se reconecta | Nunca exigir prontidão mútua |
| Processo único que trata sinais e não cria filhos sobreviventes | Pode ser o processo raiz diretamente | Usar init mínimo |
| Contêiner com vários processos, scripts de shell ou software de terceiros | Init mínimo como raiz; se não puder ser raiz, registrá-lo como coletor adotivo (subreaper) | — |
| Aplicação não recebe TERM quando parada | Verificar se há shell como raiz; usar vetor de argumentos ou substituição do shell | Usar init mínimo com repasse ao grupo de processos |
| Carga de longa duração (serviço) | Reiniciar sempre ou só em falha, com recuo | — |
| Tarefa finita (lote) | Reiniciar só em falha, com número máximo de tentativas | Não reiniciar se o erro for de configuração |
| Código de saída indica erro permanente | Não reiniciar, ou recuo longo e alerta | Recuo exponencial normal |
| Réplicas numerosas reiniciando juntas | Adicionar jitter ao recuo e escalonar a implantação | — |
| Partida lenta compromete escala ou recuperação | Reduzir (mover trabalho pesado para antes da partida, lazy para o não crítico) e, só como paliativo, esticar o prazo de partida | Manter o orçamento e alertar na regressão |
| Aquecimento é longo e necessário | Declarar prontidão só após ele, com tempo limite, e usar verificação de partida separada (ver [10-verificacoes-de-saude-e-prontidao](./10-verificacoes-de-saude-e-prontidao.md)) | Aquecer em segundo plano e aceitar a primeira requisição lenta |

> Nota (posição minoritária): parte da literatura de resiliência defende que o processo *não* deve ter lógica de espera de dependência nem códigos de saída sofisticados: parte, tenta, morre, e o supervisor reinicia (crash-only). Essa linha (resiliência e tolerância a falhas) funciona quando a partida é barata e o recuo do supervisor é bom. A posição dominante nas fontes consultadas é a combinação: falhar cedo para erro permanente, tentativas limitadas com recuo dentro do processo para erro transitório, e o supervisor como rede de segurança.

> Nota (posição minoritária): algumas plataformas dispensam o init mínimo porque o processo único "sempre trata sinais". A recomendação das fontes é não presumir isso para software de terceiros sem auditoria da coleta de órfãos.

## Checklist

**Ao planejar**

- [ ] Sequência de partida escrita: configuração, validação, observabilidade, dependências, aquecimento, escuta.
- [ ] Cada dependência classificada como obrigatória, opcional ou transitória, com a ação definida.
- [ ] Grafo de dependências de partida sem ciclos.
- [ ] Orçamento de tempo de partida definido (alvo e máximo) e fases medidas.
- [ ] Trabalho longo ou único (migração, carga de dados) fora do caminho de partida.
- [ ] Tabela de códigos de saída (configuração, dependência, interna) e política de reinício correspondente.
- [ ] Processo raiz do contêiner definido: init mínimo ou processo único que trata sinais.
- [ ] Estratégia de recuo (início, teto, reinício do contador, jitter) escolhida.

**Ao revisar**

- [ ] O ponto de entrada não usa shell como raiz (ou o substitui pela aplicação).
- [ ] Manipuladores de TERM e INT são instalados antes de operações demoradas da partida.
- [ ] Nenhuma escuta aberta antes das dependências obrigatórias e do aquecimento.
- [ ] Toda espera tem tempo limite, recuo e jitter; nenhuma espera por atraso fixo.
- [ ] Configuração inválida sai com código próprio e mensagem clara, sem segredos.
- [ ] Parar o contêiner termina em segundos com código de saída aceito; nenhuma morte forçada no caminho normal.
- [ ] Não há zumbis acumulados (listar processos após carga e término de filhos).
- [ ] Simulada a indisponibilidade de cada dependência na partida: o comportamento corresponde ao planejado.
- [ ] Simulado o laço de falha: recuo cresce, teto respeitado, alerta dispara.
- [ ] Tempo de partida medido por fase e comparado ao orçamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Parada sempre leva exatamente o prazo de graça e termina com código de morte forçada (137) | Shell como processo raiz ou ausência de manipulador de término; usar vetor de argumentos, substituição do shell ou init mínimo |
| Lista de processos do contêiner cresce com entradas defuntas | Falta coleta de órfãos; adotar init mínimo como raiz |
| Serviço reinicia a cada poucos segundos, logs repetem o mesmo erro | Sem recuo ou erro permanente tratado como transitório; recuo exponencial, código de saída distinto e alerta |
| Serviço "vivo" mas respondendo erro a todas as requisições | Subiu sem dependência obrigatória; falhar cedo ou só declarar prontidão após abri-la |
| Partida demora minutos e varia por réplica | Trabalho pesado ou migração na partida; mover para etapa anterior, aquecimento limitado |
| Duas réplicas executam a mesma migração na partida e uma falha | Migração dentro da partida de cada réplica; etapa única de inicialização separada |
| `dormir N segundos` antes de conectar | Substituir por condição verificável com tempo limite e recuo |
| Todos os serviços travados em "aguardando", nenhum pronto | Ciclo de dependência na partida; um lado sobe sem o outro |
| Término por sinal conta como falha e dispara reinício ou alerta | Mapear saída por sinal tratado como sucesso ou código aceito; reiniciar só em falha real |
| Centenas de réplicas reiniciam e derrubam a dependência juntas | Jitter, recuo e implantação escalonada |
| Configuração inválida só descoberta na primeira requisição | Validar tudo na partida e falhar cedo |
| Segredo ou valor de configuração impresso na mensagem de falha | Registrar o nome do campo, nunca o valor |

## Exemplo agnóstico

Pseudocódigo da partida com falha cedo, espera limitada e tratamento de sinais.

```
const EXIT_OK = 0
const EXIT_CONFIG = 78      // erro permanente: reiniciar não resolve
const EXIT_DEPENDENCY = 69  // erro transitório que esgotou tentativas
const EXIT_INTERNAL = 1

function main():
    shutdown = new Event()
    install_handler(TERM, INT, -> shutdown.set())     // antes de tudo que demora

    cfg, errors = load_and_validate_config()
    if errors not empty:
        log.error("configuração inválida", fields=names_of(errors))   // nunca valores
        return EXIT_CONFIG

    init_logging_and_metrics(cfg)
    t0 = now()

    for dep in cfg.required_dependencies:
        ok = connect_with_backoff(
                dep,
                per_attempt_timeout = cfg.dep_attempt_timeout,
                total_timeout       = cfg.dep_total_timeout,
                backoff             = exponential(start=0.5s, cap=10s, jitter=true),
                abort_if            = shutdown)
        if shutdown.is_set(): return EXIT_OK            // término durante a partida
        if not ok:
            log.error("dependência obrigatória indisponível", dep=dep.name, attempts=dep.attempts)
            return EXIT_DEPENDENCY

    for dep in cfg.optional_dependencies:
        start_background_reconnect(dep)                  // sobe sem ela; capacidade reduzida
        metrics.set("capability_reduced", dep.name, 1)

    warm_up(cfg.pools, cfg.hot_caches, timeout = cfg.warmup_timeout)
    metrics.observe("startup_seconds", now() - t0)

    server = listen(cfg.port)                            // só agora aceita tráfego
    mark_ready()
    shutdown.wait()
    return graceful_stop(server, cfg.drain_timeout)      // ver 11-desligamento-gracioso
```

Ponto de entrada correto (esquema neutro) e política de reinício:

```
entrypoint  = [init_minimo, "--", "/app/servico"]        // vetor de argumentos, sem shell
              // init_minimo: raiz, coleta órfãos, repassa sinais, sai com o código do filho

restart:
  policy       = on_failure                              // serviço longo: "always" também vale
  backoff      = exponential(start=10s, factor=2, cap=300s, reset_after_stable=600s)
  no_restart   = [EXIT_CONFIG]                           // ou recuo longo + alerta
  accept_as_success = [143]                              // saída por TERM tratado
```

## Referências

**Livros**

- Michael T. Nygard, *Release It!* (2ª edição), capítulo "Stability Patterns" (Fail Fast, Timeouts, Circuit Breaker, Steady State) — https://www.oreilly.com/library/view/release-it-2nd/9781680504552 (não aberto: citado por conhecimento consolidado; as páginas de trecho do livro retornaram acesso negado, e uma busca confirmou apenas a ideia de que falhar imediatamente poupa o chamador de reter capacidade esperando) — embasa: falhar cedo, a falha na partida como barata e visível, a partida e as dependências como pontos de integração. Confirmado também pelo fator Disposability e pelas demais fontes abertas abaixo.
- Michael Kerrisk, *The Linux Programming Interface*, capítulos sobre sinais, criação e término de processos (não aberto: citado por conhecimento consolidado) — embasa: semântica de sinais, órfãos adotados pelo init, zumbis e `wait`; confirmado pela página de manual de sinais e pelos artigos do processo raiz abaixo.

**Artigos/papers**

- Hongli Lai (Phusion), "Docker and the PID 1 zombie reaping problem" — https://blog.phusion.nl/docker-and-the-pid-1-zombie-reaping-problem/ — embasa: PID 1 deve coletar órfãos e repassar sinais; shell como raiz não repassa término e leva à morte forçada; recomendação de init mínimo.
- Yelp Engineering, "Introducing dumb-init, an init system for Docker containers" — https://engineeringblog.yelp.com/amp/2016/01/dumb-init-an-init-for-docker.html — embasa: PID 1 sem manipulador não termina com o sinal de término; repasse a uma sessão enraizada no init; armadilha da forma de shell no ponto de entrada.

**Blogs**

- Adam Wiggins, *The Twelve-Factor App*, fator IX "Disposability" — https://12factor.net/disposability — embasa: partida rápida em segundos, desligamento com sinal de término, robustez contra morte súbita.

**Sites/guias de referência**

- Linux man-pages, *signal(7)* — https://man7.org/linux/man-pages/man7/signal.7.html — embasa: sinais padrão, disposição padrão, SIGKILL e SIGSTOP não capturáveis, bloqueáveis nem ignoráveis.
- Kubernetes, *Pod Lifecycle* — https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ — embasa: política de reinício (sempre, só em falha, nunca), recuo exponencial de 10s a 300s com reinício após 10 min estáveis, CrashLoopBackOff e suas causas, regras de reinício por código de saída.
- Kubernetes, *Init Containers* — https://kubernetes.io/docs/concepts/workloads/pods/init-containers/ — embasa: etapa de inicialização sequencial antes da aplicação, reinício até o sucesso, uso para esperar dependências.
- Tini (README) — https://raw.githubusercontent.com/krallin/tini/master/README.md — embasa: init mínimo, coleta de zumbis, repasse de sinais, subreaper (Linux 3.4+), saída com o código do filho, remapeamento de código (143 para 0), repasse ao grupo de processos.
- systemd, *systemd.service* — https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html — embasa: valores de política de reinício, códigos de saída considerados sucesso ou que impedem reinício, recuo configurável com passos e teto, aviso de partida concluída e tempo limite de partida.
