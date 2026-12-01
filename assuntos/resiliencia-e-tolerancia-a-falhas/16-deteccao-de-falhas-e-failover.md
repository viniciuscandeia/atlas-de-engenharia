---
assunto: resiliencia-e-tolerancia-a-falhas
topico: deteccao-de-falhas-e-failover
resumo: Como perceber que um componente falhou (batimento, sondagem, observação passiva), decidir com segurança e transferir o trabalho sem criar dupla atividade nem oscilação.
quando_ler: ao projetar verificações de saúde, balanceamento com remoção automática, promoção de réplica/reserva, redirecionamento de clientes ou plano de retorno ao primário
relacionados: [resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/17-recuperacao-rapida-e-software-crash-only, resiliencia-e-tolerancia-a-falhas/18-arquitetura-multi-regiao, resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo, sistemas-distribuidos-e-consistencia, banco-de-dados, observabilidade-e-operacao]
---
# Detecção de falhas e failover

## Conceitos

**Detector de falhas** é o componente que emite um veredito (confiável ou suspeito) sobre outro componente. Em rede assíncrona um nó lento, um nó com perda de pacotes e um nó morto são indistinguíveis do lado de quem observa: o detector nunca "sabe", ele apenas **suspeita**. Todo detector prático escolhe entre duas propriedades que não podem ser maximizadas juntas:

- **Completude**: toda falha real é, cedo ou tarde, detectada (em geral por todos os observadores corretos).
- **Acurácia**: nenhum componente saudável é declarado falho (zero falso positivo).

Na prática garante-se completude e administra-se a taxa de falsos positivos. As métricas de qualidade de um detector são: **tempo de detecção** (da falha real ao veredito), **taxa de falsos positivos** (suspeitas erradas por unidade de tempo), **duração do erro** (quanto tempo uma suspeita errada persiste) e **carga de mensagens** gerada.

**Três famílias de sinal**

| Família | Como funciona | Força | Fraqueza |
|---|---|---|---|
| Batimento (heartbeat, passivo para o monitor) | O monitorado envia sinal periódico; ausência por um prazo gera suspeita. | Barato, simples, o monitor não precisa conhecer o protocolo de negócio. | Prova só que o emissor do batimento vive, não que o caminho de trabalho funciona. |
| Sondagem ativa (ping, health check) | O monitor pergunta; resposta, atraso ou erro geram o veredito. | Pode exercitar o caminho real (profundidade ajustável); funciona sem cooperação contínua do alvo. | Custa capacidade do alvo e do monitor; o próprio monitor pode estar com problema. |
| Observação passiva do tráfego | Taxas de erro, latência e timeouts do tráfego real, vistos por clientes, proxies ou pares. | Vê exatamente o que o usuário vê; detecta falhas parciais e lentidão. | Precisa de tráfego suficiente; ruído estatístico; atrasa em baixo volume. |

**Falha cinza (gray failure)**. Em vez de parar, o componente degrada: lentidão severa, perda aleatória, I/O instável, exceções não fatais. Definição operacional: pelo menos um cliente observa o componente como doente enquanto o observador responsável pela recuperação o observa como saudável (**observabilidade diferencial**). Exemplo típico: o módulo de batimento segue vivo enquanto o módulo de atendimento está travado. A maior parte dos incidentes sérios em escala é falha cinza, não parada limpa (fail-stop). Falha cinza costuma evoluir: falha latente, degradação visível só para clientes, parada total.

**Detecção adaptativa**. Prazo fixo (timeout) escolhido uma vez é ruim em redes e cargas variáveis. Detectores adaptativos medem a distribuição dos intervalos de chegada dos batimentos e ajustam o prazo. O **detector de acúmulo (accrual)** vai além: em vez de veredito binário devolve um **nível de suspeita contínuo**; cada consumidor escolhe o seu limiar. Forma canônica do φ: mantém-se uma janela deslizante dos últimos intervalos entre batimentos, modela-se a distribuição (normal é a escolha usual) e calcula-se

```
phi(agora) = -log10( P(próximo batimento chegar depois de (agora - ultimo_batimento)) )
```

φ=1 significa ~10% de chance de a suspeita estar errada, φ=2 ~1%, φ=3 ~0,1%. Limiar baixo dá detecção rápida e mais erros; limiar alto o inverso. A vantagem estrutural: separa **monitoramento** (coletar e modelar) de **interpretação** (qual ação a quais níveis), permitindo reações escalonadas (nível baixo: parar de enviar trabalho novo; médio: cancelar o que está em curso; alto: remover do grupo).

**Failover** é a transferência de responsabilidade de um componente (primário) para outro (reserva), mais o redirecionamento de quem o consome. Tem quatro etapas distintas, cada uma com risco próprio: (1) detectar, (2) decidir (e garantir que o antigo não age mais), (3) promover o substituto, (4) redirecionar clientes. O detector só cobre a etapa 1; a maior parte dos desastres vem das etapas 2 e 4.

**Dupla atividade (split brain)**. Detector errado, ou partição de rede, faz o reserva ser promovido enquanto o primário segue vivo e aceitando escritas. Resultado: dois nós ativos com estados divergentes. Como suspeita não é prova, **todo failover é uma ação tomada sob incerteza** e precisa de mecanismo que torne o antigo primário incapaz de causar dano: a **cerca (fencing)**. Os mecanismos (concessões com validade, tokens monotônicos, desligamento forçado do nó) e a eleição de líder e o consenso estão em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/). Este tópico trata de quando exigi-los e como encaixá-los no fluxo.

**Retorno ao primário (failback)** é uma segunda transferência, geralmente planejada, com os mesmos riscos do failover e a vantagem de poder ser feita com calma.

## Regras

### Detecção

1. **DEVE** tratar o veredito do detector como suspeita, nunca como fato. Porque: em rede assíncrona não há como distinguir lento, particionado e morto; toda ação posterior precisa ser segura sob suspeita errada.
2. **DEVE** definir o tempo máximo de detecção e a taxa tolerável de falsos positivos como requisitos explícitos antes de escolher intervalos e limiares. Porque: os dois se opõem; sem alvo numérico qualquer valor é arbitrário.
3. **DEVE** derivar o prazo de suspeita de um múltiplo do intervalo de envio (várias perdas consecutivas), e o intervalo deve ser maior que o tempo de ida e volta da rede entre os nós. Porque: uma única perda de pacote ou um pico de latência não deve gerar suspeita.
4. **DEVE** exigir N falhas consecutivas (ou fração de falhas numa janela) para marcar não saudável e M sucessos consecutivos para voltar a saudável, com M ≥ N em sistemas propensos a oscilação. Porque: histerese evita que o componente entre e saia da rotação a cada flutuação.
5. **DEVERIA** usar detector adaptativo (prazo derivado da distribuição observada) ou detector de acúmulo quando a latência da rede ou a carga variam muito, ou quando consumidores diferentes precisam de reações diferentes. Porque: prazo fixo é conservador demais em dias bons e agressivo demais em dias ruins.
6. **DEVERIA** usar sondagem indireta (pedir a terceiros que sondem o alvo) antes de declarar falha em grupos grandes, e um estado intermediário "suspeito" com período de contestação antes de "falho". Porque: reduz falsos positivos causados por falha do caminho entre um único par observador-alvo, não por falha do alvo.
7. **DEVERIA** separar detecção de disseminação do veredito e não usar batimento todos-para-todos em grupos grandes. Porque: a carga cresce com o quadrado do tamanho do grupo; sondagem aleatória periódica com disseminação por piggyback mantém carga constante por membro.
8. **DEVE** combinar sinais de famílias diferentes (batimento + sondagem profunda + observação passiva do tráfego/pares). Porque: cada família é cega a uma classe de falha; falha cinza só aparece quando um observador exercita o caminho que o cliente usa.
9. **DEVERIA** incluir observação do ponto de vista do cliente (taxa de erro e latência medidas por quem chama, comparação do componente com seus pares) como sinal de detecção. Porque: elimina a observabilidade diferencial, que é a essência da falha cinza.
10. **EVITAR** usar apenas o batimento de um processo auxiliar (agente, thread dedicada) como prova de saúde do serviço. Porque: o auxiliar pode viver com o caminho de atendimento travado; o sinal precisa depender do mesmo caminho que o trabalho real.
11. **DEVE** medir e alertar sobre o próprio detector (se a rotina de verificação parou, se o monitor está saudável, idade da última verificação). Porque: detector morto vira "tudo saudável" silencioso; verificação rodando em thread de segundo plano que morre deixa o nó parado em estado antigo.
12. **DEVE** garantir que a verificação de saúde tenha capacidade reservada (pool/threads próprios, limite de concorrência) e que o monitor não use relógio dessincronizado para medir prazos. Porque: nó sobrecarregado que não responde à verificação é removido, o que sobrecarrega os restantes e dispara o colapso em cadeia (ver [03](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md)).

### Profundidade e remoção em massa

13. **DEVE** distinguir quatro níveis de verificação e atribuir cada um a quem pode agir com segurança: **vivacidade** (processo responde), **local** (recursos que só este nó usa: disco, caminho do proxy ao app, daemons de apoio), **dependência** (alcança sistemas vizinhos, configuração atual) e **anomalia** (comparação com os pares). Porque: quanto mais fundo o nível, mais a falha é correlacionada entre nós e maior o risco de remoção em massa.
14. **DEVE** restringir a automação rápida do balanceador a vivacidade e verificações locais; verificações de dependência e de anomalia devem alimentar sistema central com limiares, limite de taxa e envolvimento de operador. Porque: um falso positivo que atinge a frota inteira é pior que um nó ruim.
15. **DEVE** limitar a fração máxima de nós que a automação remove de uma vez e **falhar aberto**: se todos (ou mais que o limite) falharem na verificação, manter tráfego em todos em vez de em nenhum. Porque: quando todos "falham" a causa quase sempre é compartilhada (dependência, configuração, a própria verificação), e remover tudo transforma degradação em indisponibilidade total.
16. **EVITAR** incluir dependências compartilhadas ou opcionais na decisão de remover um nó. Porque: cada dependência verificada vira dependência rígida; a queda dela derruba o serviço inteiro, ainda que ele pudesse operar degradado (servir leituras em cache, manter plano de dados sem plano de controle).
17. **DEVERIA** reportar estado degradado (distinto de não saudável) quando só dependência não crítica falha, e usar timeout e circuit breaker ([07](./07-circuit-breaker.md)) dentro da própria verificação profunda. Porque: permite ao consumidor decidir sem remoção.
18. **DEVE** manter a verificação barata: sem escrita em dados de produção, sem efeitos colaterais, sem varredura pesada; cachear o último resultado com TTL calculado contra o atraso de detecção aceitável, e rodar a checagem de dependência em segundo plano atualizando um indicador. Porque: verificação cara compete com tráfego real e excede o timeout do monitor, gerando falso positivo.
19. **DEVERIA** comparar cada nó com seus pares (taxa de erro, latência, versão, resposta suspeitosamente rápida) e incluir a versão em execução na resposta de saúde. Porque: nó que falha rápido atrai mais tráfego em balanceamento por menor carga (buraco negro); nó zumbi volta com software antigo.
20. **DEVE** testar modos de falha parcial (dependência lenta, 50% de erro) além da falha total antes de depender de verificação profunda. Porque: o "falhar aberto" cobre falha total, não a oscilação de nós que entram e saem sem cruzar o limite.

### Failover

21. **DEVE** decidir por classe de componente se o failover é automático ou exige decisão humana (tabela abaixo). Porque: automação é rápida mas decide sob incerteza; humano é lento mas vê contexto.
22. **DEVE** garantir, antes de promover o reserva, que o antigo primário não pode mais aceitar escritas ou efeitos externos (cerca: concessão expirada, desligamento forçado, token monotônico verificado pelo recurso protegido, remoção do acesso ao armazenamento). Porque: sem isso um falso positivo gera dois ativos e dados divergentes, que são caros ou impossíveis de reconciliar.
23. **DEVE** promover apenas reserva comprovadamente elegível: dados suficientemente atualizados (lag/posição conhecidos), versão compatível, capacidade para a carga inteira. Porque: promover réplica atrasada perde escritas confirmadas; reserva subdimensionado transforma failover em sobrecarga.
24. **DEVE** definir, por escrito, a perda aceitável (ponto de recuperação) no failover assíncrono e quem aceita essa perda. Porque: failover com replicação assíncrona descarta escritas não replicadas ([19](./19-recuperacao-de-desastre-rto-e-rpo.md)).
25. **DEVERIA** restringir a automação a fronteiras onde o failover é conhecidamente seguro (por exemplo, dentro de uma região) e exigir decisão humana para cruzar fronteiras maiores (entre regiões). Porque: a promoção entre regiões soma latência que a aplicação pode não suportar e ligeira divergência de dados.
26. **DEVE** limitar a frequência de failover (tempo mínimo entre eventos, máximo por janela) e bloquear failover automático quando o anterior ainda não terminou. Porque: oscilação entre primário e reserva multiplica perda de dados e indisponibilidade.
27. **DEVERIA** preferir manter a capacidade de resposta (estático) a reagir dinamicamente: reservas já provisionados e aquecidos, caminho de dados que não depende de plano de controle para o failover ([14](./14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md)). Porque: o failover acontece quando o ambiente está pior; depender de chamadas a APIs de provisionamento durante a crise falha junto.
28. **DEVE** ter quórum/observadores independentes para a decisão (mais de um ponto de vista, número ímpar, em domínios de falha diferentes). Porque: um único monitor que perde conectividade vê o mundo inteiro como falho.

### Redirecionamento e retorno

29. **DEVE** conhecer e documentar o tempo de redirecionamento real: tempo de detecção + tempo de decisão e promoção + tempo de propagação do novo destino (TTL de nomes, caches de clientes, conexões persistentes, reconexão e reprocessamento). Porque: o RTO efetivo é a soma, e a propagação costuma dominar.
30. **DEVERIA** preferir mecanismos de redirecionamento sob controle do servidor (endereço virtual que migra, balanceador/proxy que muda de destino, registro de serviço com consulta ativa) a depender de caches de nomes de longa duração; quando usar nomes, manter TTL baixo e prever clientes que o ignoram. Porque: cliente que não relê o destino continua falando com o nó antigo.
31. **DEVE** fazer o cliente encerrar conexões e reconectar após erro ou sinalização de papel (nó diz "não sou mais primário"), com retentativa com backoff ([05](./05-retentativas-backoff-e-jitter.md)) e timeouts limitados ([04](./04-timeouts-e-propagacao-de-prazos.md)). Porque: conexão persistente aponta para o primário antigo indefinidamente.
32. **DEVE** tornar o failback uma ação deliberada, não automática por padrão: confirmar que o primário original está saudável, ressincronizado e (se necessário) reconciliado, e então executar como failover planejado (preferencialmente em janela de baixo tráfego). Porque: retorno automático ao primeiro sinal de vida causa segunda interrupção e, se houver divergência, perda de dados.
33. **DEVE** tratar o primário antigo, ao reaparecer, como **zumbi**: ele não pode voltar como primário nem aceitar escritas; deve ser reintegrado como reserva depois de comparar/descartar o que divergiu. Porque: voltar com dados antigos ou divergentes reintroduz a dupla atividade.
34. **DEVE** exercitar o mecanismo de forma regular e em produção (exercícios programados, injeção de falhas, failover real periódico), medir tempo e perda e corrigir o que o exercício revelar ([20](./20-chaos-engineering.md)). Porque: failover raramente executado falha no primeiro uso real; suposições (limites, latências, permissões) apodrecem.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Falha é parada limpa e local (disco, processo morto) de nó sem estado | Remoção automática e rápida pelo balanceador, com limite de fração removida | Escalone para verificação central com limiar e limite de taxa |
| Verificação falha em quase toda a frota ao mesmo tempo | Falhar aberto, manter tráfego, abrir incidente: causa provável é compartilhada ou da própria verificação | Remover o nó isolado |
| Dependência opcional falha | Reportar degradado, usar fallback ([13](./13-degradacao-graciosa-e-fallbacks.md)), não remover | Se dependência é obrigatória e local ao nó, não saudável |
| Componente sem estado e redundante dentro de domínio de falha | Failover automático por remoção do nó e redistribuição | Reserva aquecido |
| Componente com estado, replicação síncrona, cerca disponível e fronteira segura | Failover automático com cerca e promoção só de reserva elegível | Failover assistido: sistema propõe, humano aprova |
| Replicação assíncrona com perda possível, ou failover cruza região | Decisão humana (ou automática só com limite de perda aceita formalmente) | Automático dentro da região |
| Não há cerca confiável para o antigo primário | Não automatizar promoção; exigir desligamento forçado verificado | Automatizar com cerca |
| Rede instável, latência muito variável | Detector adaptativo/acúmulo, prazos maiores, histerese | Prazo fixo com múltiplo do intervalo |
| Grupo grande (dezenas ou centenas de nós) | Sondagem aleatória com indireção e disseminação por piggyback | Batimento todos-para-todos só em grupo pequeno |
| Retorno ao primário original | Failback planejado após ressincronização, em baixo tráfego | Manter o ex-reserva como novo primário e reconstruir o antigo como reserva |
| Clientes cacheiam destino por muito tempo | Redirecionar no servidor (endereço migrável, proxy) | Reduzir TTL e exigir reconexão |

> Nota (posição minoritária): parte da literatura de banco de dados defende failover sempre manual para componentes com estado, porque a perda de dados e a divergência custam mais que alguns minutos de indisponibilidade. A posição dominante em sistemas com cerca e quórum bem construídos é automatizar dentro de fronteiras seguras e exigir humano ao cruzá-las. Uma segunda divergência: há quem prefira nunca "falhar aberto" em verificação profunda e sim remover; a posição dominante (e a dos incidentes de remoção em massa) é manter a frota quando todos falham.

> Nota (posição minoritária): detectores de acúmulo são considerados excelentes em teoria; na prática muitos sistemas usam prazo fixo com múltiplo do intervalo por simplicidade e previsibilidade. Adote o acúmulo quando as redes variarem muito ou quando houver reações escalonadas.

## Checklist

**Ao planejar**

- [ ] Tempo máximo de detecção e taxa tolerável de falsos positivos definidos por componente.
- [ ] Sinais de pelo menos duas famílias (batimento, sondagem, observação passiva) e um sinal do ponto de vista do cliente.
- [ ] Níveis de verificação (vivacidade, local, dependência, anomalia) mapeados a quem age em cada um.
- [ ] Verificação profunda não inclui dependências opcionais nem compartilhadas na decisão de remoção.
- [ ] Limite de fração removida, falha aberta e histerese (N falhas para sair, M sucessos para voltar) definidos.
- [ ] Capacidade reservada para a verificação e custo da sondagem calculado (frequência × instâncias × profundidade).
- [ ] Decisão automático × manual × assistido registrada por componente, com justificativa.
- [ ] Mecanismo de cerca definido; sem ele, sem promoção automática.
- [ ] Critério de elegibilidade do reserva (atraso máximo, versão, capacidade) definido.
- [ ] Tempo de redirecionamento somado (detecção + promoção + propagação aos clientes) comparado ao objetivo de recuperação.
- [ ] Plano de failback e de reintegração do ex-primário como reserva.
- [ ] Limite de frequência de failover e monitor do próprio detector.
- [ ] Exercício periódico agendado.

**Ao revisar**

- [ ] A verificação de saúde exercita o mesmo caminho do cliente? Existe cenário em que o batimento vive e o atendimento não?
- [ ] O que acontece quando a dependência compartilhada fica lenta: a frota é removida?
- [ ] Teste de falha parcial (lentidão, 50% de erro) feito, não só falha total.
- [ ] O failover pode ocorrer com o primário ainda vivo? O que impede que ele escreva?
- [ ] Clientes realmente reconectam ao novo destino dentro do tempo planejado? Medido em exercício?
- [ ] Histerese e tempo mínimo entre failovers presentes; oscilação gera alerta.
- [ ] O retorno ao primário é manual/planejado e sem segunda interrupção?
- [ ] O monitor tem monitor? Alerta se a rotina de verificação parar?
- [ ] Reserva dimensionado para a carga inteira no caso de perda de um domínio de falha.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Verificação de saúde profunda consulta banco e serviços externos, e uma queda do banco remove todas as instâncias | Verificação local no balanceador; dependência só em sistema central, com falha aberta e estado degradado |
| Instâncias entram e saem da rotação repetidamente (oscilação) | Histerese assimétrica, aumentar prazo, limitar fração removida, medir a causa |
| Nó que responde rápido com erro recebe mais tráfego | Considerar erros no balanceamento, anomalia por pares, remoção por taxa de erro |
| Batimento vivo, serviço travado; usuários reclamam antes do alerta | Sondagem profunda ou observação passiva exercitando o caminho real |
| Failover automático promove réplica enquanto o primário ainda escreve | Cerca antes da promoção; sem cerca, promoção manual |
| Promoção de réplica atrasada, perda de escritas confirmadas ao cliente | Critério de elegibilidade; registrar perda aceita; replicação síncrona quando RPO exige zero |
| Failover entre regiões automático, aplicação sofre latência intercontinental | Limitar automação à região; humano para cruzar fronteira |
| Failback automático logo que o primário original responde | Retorno manual após ressincronização e reconciliação |
| Primário antigo volta como primário e aceita escritas | Tratar como zumbi; reintegrar como reserva depois de comparar divergência |
| Verificação cara (consultas pesadas) a cada poucos segundos em milhares de nós | Resultado em cache, checagem em segundo plano, sondagem leve; custo medido |
| Tempo de failover medido só como "tempo da promoção" | Medir ponta a ponta incluindo propagação aos clientes |
| Failover nunca exercitado; descobre-se na primeira falha real que falta permissão ou reserva está desatualizado | Exercícios regulares e injeção de falhas |
| Prazos de detecção copiados sem medir rede e carga reais; falsos positivos em picos | Medir distribuição de intervalos, usar prazo adaptativo ou múltiplo calibrado |
| Todos os nós se sondam entre si; custo cresce com o quadrado do tamanho | Sondagem aleatória com indireção e disseminação por piggyback |
| Reinício automático de nó "doente" que na verdade sofre de falta de capacidade; o ciclo reinício-sobrecarga continua | Detectar reinícios repetidos, limitar reinícios e retirar de rotação sem repor carga cega |

## Exemplo agnóstico

Detector de acúmulo com ação escalonada e failover com cerca (pseudocódigo):

```
// monitor: um por (observador, alvo)
janela = JanelaDeslizante(tamanho=1000)         // intervalos entre batimentos
ultimo = None

ao_receber_batimento(t):
    se ultimo != None: janela.adicionar(t - ultimo)
    ultimo = t

suspeita(agora):                                 // phi
    media, desvio = janela.media(), max(janela.desvio(), desvio_minimo)
    p_atraso = 1 - cdf_normal(agora - ultimo, media, desvio)
    retorna -log10(max(p_atraso, epsilon))

a_cada(intervalo_de_avaliacao):
    phi = suspeita(agora())
    se phi >= LIMIAR_BAIXO:  parar_de_enviar_trabalho_novo(alvo)
    se phi >= LIMIAR_MEDIO:  marcar_suspeito(alvo); pedir_sondagem_indireta(alvo, k=3)
    se phi >= LIMIAR_ALTO and confirmado_por_maioria_de_observadores(alvo):
        iniciar_failover(alvo)

// sondagem profunda, mas segura
verificacao_profunda(no):
    resultado = chamar(no.caminho_real_leve, timeout=T_curto)   // caminho do cliente, sem efeito colateral
    retorna resultado.ok and resultado.versao == versao_esperada_da_frota

// remoção automática com freio
decidir_remocao(frota, falhos):
    se len(falhos) > LIMITE_FRACAO * len(frota):
        alertar("verificação em massa: causa provavelmente compartilhada")
        retorna []                               // falhar aberto
    retorna [n para n em falhos se n.falhas_consecutivas >= N]

// failover de componente com estado
iniciar_failover(primario):
    se agora - ultimo_failover(primario.grupo) < TEMPO_MINIMO_ENTRE_FAILOVERS: retorna
    se not politica.permite_automatico(primario.grupo):
        abrir_pedido_de_aprovacao(); retorna
    candidato = escolher_reserva(grupo, atraso_max=ATRASO_MAX, versao=compativel, capacidade=suficiente)
    se candidato == None: alertar_pagina(); retorna

    token = obter_proximo_token_monotonico()     // cerca lógica
    cercar(primario, token)                      // revoga concessão, desliga acesso ao armazenamento,
                                                 // recurso protegido rejeita token < token
    esperar_confirmacao_de_cerca(primario, timeout)   // sem confirmação: aborta e escala para humano
    promover(candidato, token)
    redirecionar_clientes(grupo, candidato)      // registro de serviço/endereço virtual/proxy
    registrar_evento(perda_estimada=candidato.atraso, duracao=...)
    marcar(primario, estado=ZUMBI)               // só volta como reserva, depois de comparar divergência

// failback: nunca automático
failback(antigo_primario):
    exigir antigo.saudavel and antigo.sincronizado and sem_divergencia_ou_reconciliada
    agendar_em_janela_de_baixo_trafego()
    executar_como_failover_planejado(origem=atual, destino=antigo_primario)
```

## Referências

**Livros**

- Unmesh Joshi, *Patterns of Distributed Systems*, cap. 7 (HeartBeat) — https://martinfowler.com/articles/patterns-of-distributed-systems/heartbeat.html (abri a página do padrão publicada pelo autor; o texto aberto foi truncado, então detalhes de intervalo/timeout vêm do conhecimento consolidado, confirmados pelos artigos abaixo) — embasa: batimento periódico, intervalo maior que o tempo de ida e volta, prazo como múltiplo do intervalo.
- Martin Kleppmann, *Designing Data-Intensive Applications*, caps. 5 e 8 (não aberto: citado por conhecimento consolidado) — embasa: failover com replicação assíncrona, perda de escritas, dupla atividade, falha de prazo não distingue nó lento de morto; regra confirmada por GitHub (incidente) e SWIM.
- Alex Petrov, *Database Internals*, cap. Failure Detection (não aberto: citado por conhecimento consolidado) — embasa: detectores por batimento, sondagem, φ accrual e gossip; confirmado por Hayashibara et al. e Das et al.
- Beyer et al., *Site Reliability Engineering*, caps. 21 e 22 (apenas sumário aberto: https://sre.google/sre-book/table-of-contents/; conteúdo citado por conhecimento consolidado) — embasa: sobrecarga e falhas em cascata causadas por reações automáticas.

**Artigos/papers**

- Hayashibara, Défago, Yared, Katayama, *The φ Accrual Failure Detector* (SRDS 2004; relatório JAIST IS-RR-2004-010) — https://dspace.jaist.ac.jp/dspace/bitstream/10119/4784/1/IS-RR-2004-010.pdf — embasa: nível de suspeita contínuo, limiares múltiplos com reação escalonada, janela deslizante, compromisso entre detecção rápida e erro.
- Das, Gupta, Motivala, *SWIM: Scalable Weakly-consistent Infection-style Process Group Membership Protocol* (2002) — https://www.cs.cornell.edu/projects/Quicksilver/public_pdfs/SWIM.pdf — embasa: custo quadrático do batimento todos-para-todos, sondagem aleatória com carga constante, suspeição antes de declarar falha, separação entre detecção e disseminação, impossibilidade de acurácia e completude simultâneas.
- Huang et al., *Gray Failure: The Achilles' Heel of Cloud-Scale Systems* (HotOS 2017) — https://www.microsoft.com/en-us/research/wp-content/uploads/2017/06/paper-1.pdf — embasa: observabilidade diferencial, módulo de batimento vivo com atendimento travado, recuperação que piora o problema, redundância que reduz disponibilidade com fan-out alto.

**Blogs**

- David Yanacek, *Implementing health checks* (Amazon Builders' Library) — https://builder.aws.com/content/3Ev53O39izHCtWLzp4XU6t8PC1O/implementing-health-checks — embasa: níveis vivacidade, local, dependência e anomalia; falha aberta; automação rápida só para falhas locais; verificação com capacidade reservada; zumbis e relógio.
- GitHub Engineering, *October 21 post-incident analysis* (2018) — https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/ — embasa: failover automático entre regiões após partição de 43 segundos, escritas divergentes dos dois lados, decisão de priorizar integridade de dados sobre tempo de recuperação, restrição de promoção entre regiões.

**Sites/guias de referência**

- Microsoft, *Health Endpoint Monitoring pattern* (Azure Architecture Center) — https://learn.microsoft.com/en-us/azure/architecture/patterns/health-endpoint-monitoring — embasa: verificação rasa × profunda, cascata causada por sondas profundas, estado degradado, cache do resultado e TTL, custo da sonda, segurança do endpoint, TTL de nomes como atraso de redirecionamento.
