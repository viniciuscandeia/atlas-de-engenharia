---
assunto: infraestrutura-e-runtime
topico: verificacoes-de-saude-e-prontidao
resumo: "Como desenhar verificações de partida, vivacidade e prontidão: o que cada uma testa, a ação que dispara, o risco de incluir dependências e a calibração de limiares, intervalos e tempos de espera."
quando_ler: "ao expor endpoints de saúde de um serviço, ao configurar verificações na plataforma de execução, ao investigar reinícios em loop ou retirada em massa de instâncias, ou ao definir saúde de consumidores e tarefas sem porta de entrada"
relacionados: [infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/07-gestao-de-recursos-do-processo, infraestrutura-e-runtime/09-inicializacao-do-processo-e-sinais, infraestrutura-e-runtime/11-desligamento-gracioso, resiliencia-e-tolerancia-a-falhas, escalabilidade-e-performance, observabilidade-e-operacao]
---
# Verificações de saúde e prontidão

## Conceitos

**Verificação de saúde** é uma sonda periódica que a plataforma (orquestrador, balanceador, supervisor de processos) executa contra um processo para decidir uma ação automática sobre ele. O ponto central do desenho: cada verificação existe para disparar uma ação específica, e a pergunta que ela faz deve corresponder a essa ação. Verificação sem ação associada é telemetria; verificação com ação errada derruba sistemas.

Três verificações distintas, três perguntas, três ações:

| Verificação | Pergunta | Ação quando falha | Quando roda |
|---|---|---|---|
| **Partida** | O processo terminou de inicializar? | Se esgotar o orçamento de partida, reiniciar. Enquanto não passa, suspende vivacidade e prontidão | Só até o primeiro sucesso |
| **Vivacidade** | O processo está preso em um estado do qual não se recupera sozinho? | **Reiniciar** o processo | Toda a vida do processo |
| **Prontidão** | Esta instância pode receber trabalho agora? | **Retirar do tráfego** (sem reiniciar); recolocar quando voltar a passar | Toda a vida do processo, reversível |

Modelo mental: vivacidade responde "reiniciar resolve?"; prontidão responde "mandar tráfego para cá é útil agora?". Se reiniciar não resolve o problema (dependência externa fora do ar, sobrecarga temporária), a falha não pertence à vivacidade. Reiniciar é destrutivo (perde estado em memória, cache aquecido, conexões, trabalho em andamento) e custa tempo de nova partida; retirar do tráfego é barato e reversível.

**Profundidade.** Verificação *rasa* confirma que o processo responde, sem tocar em nada fora dele. Verificação *profunda* exercita dependências (banco, cache, outros serviços). Profundidade é um custo e um risco, não uma virtude: quanto mais profunda, mais falsos positivos coletivos e mais carga extra sobre o que ela testa.

**Classes de verificação** (por escopo do que testam):

- **Processo**: a porta aceita conexão, o laço principal avança.
- **Local**: recursos que não são compartilhados com o resto da frota (disco gravável, processos auxiliares essenciais, fila interna de trabalho, memória). Falha local é improvável de acontecer em todas as instâncias ao mesmo tempo.
- **Dependência**: a instância consegue falar com vizinhos (banco, serviços, configuração). Detecta problema local de conectividade, mas também dispara quando a falha é da dependência, e então dispara em todas as instâncias juntas.
- **Anomalia/comparação**: compara instâncias entre si (versão, relógio, taxa de erro). Roda em sistema central, não no processo; não é escopo deste tópico.

**Falha correlacionada** é o risco dominante: o pior defeito de verificação é fazer todas as instâncias tomarem a mesma decisão errada ao mesmo tempo. Uma verificação que depende de algo compartilhado transforma essa coisa em dependência rígida de toda a frota, sem que o código de negócio tenha pedido isso.

**Fora de escopo aqui**: uso dos sinais pelo balanceador (ver [escalabilidade e performance](../escalabilidade-e-performance/)), detecção de falhas e failover entre réplicas e regiões (ver [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/)), monitoramento sintético e alertas (ver [observabilidade e operação](../observabilidade-e-operacao/)), saúde do banco em si (ver [banco de dados](../banco-de-dados/INDICE.md)). A partida do processo e os sinais estão em [09](./09-inicializacao-do-processo-e-sinais.md); o encerramento em [11](./11-desligamento-gracioso.md).

## Regras

1. **DEVE** separar vivacidade, prontidão e partida em verificações distintas (endpoints ou comandos distintos), cada uma ligada à sua ação. Porque: um único endpoint "saúde" misturado força a mesma ação (reiniciar ou retirar) para problemas de natureza diferente.
2. **DEVE** manter a vivacidade rasa e local: testa apenas que o próprio processo está avançando (laço principal, pool de trabalho respondendo). Porque: reiniciar não conserta dependência externa, e reinício em massa durante uma indisponibilidade de dependência a prolonga.
3. **NUNCA** incluir na vivacidade banco, cache, fila, outros serviços, DNS ou qualquer coisa fora do processo. Porque: a queda da dependência vira reinício simultâneo de toda a frota, perda de cache aquecido e tempestade de reconexões na recuperação.
4. **DEVE** fazer a vivacidade exercitar o mesmo caminho de execução que atende clientes (mesma fila de trabalho, mesmo pool de threads ou laço de eventos), de forma barata, ou medir o progresso dele: quando esse caminho pode ficar cheio de trabalho lento e legítimo, a resposta sai de fora do pool e falha só se há trabalho em curso e nenhum terminou dentro do prazo (regra 21). Porque: um endpoint de status em servidor ou pool separado, que não olha o caminho real, responde "vivo" enquanto ele está travado; e um que espera vaga no pool cheio reinicia a instância que só está ocupada.
5. **DEVE** usar verificação de partida (ou atraso inicial maior que o pior caso de inicialização) para processos de partida lenta ou variável; enquanto a partida não passa, vivacidade e prontidão não rodam. Porque: vivacidade com atraso curto mata o processo no meio da inicialização e cria laço de reinícios que nunca termina.
6. **DEVE** dimensionar o orçamento de partida (`intervalo × limiar de falhas`) acima do pior tempo de partida observado, com folga, e revisá-lo quando dados, tamanho de cache ou topologia mudarem. Porque: o tempo de partida cresce com o tempo e com a carga de infraestrutura, e o orçamento fixo envelhece em silêncio.
7. **DEVE** fazer a prontidão refletir apenas o que impede a instância de **servir** trabalho: inicialização concluída, dependências *necessárias e exclusivas* da instância utilizáveis, capacidade local não esgotada. Porque: prontidão que retira instância por motivo que não a impede de servir reduz capacidade sem ganho.
8. **EVITAR** dependências compartilhadas por toda a frota na prontidão (autenticação central, banco compartilhado, serviço de configuração). Se for inevitável, tratar como degradação (ver regra 9), não como falha. Porque: um pico de latência na dependência faz todas as instâncias saírem juntas e o serviço inteiro fica indisponível por causa da própria sonda.
9. **DEVERIA** distinguir dependência crítica de opcional: opcional ausente não retira a instância; a instância opera degradada e sinaliza o estado (por métrica ou campo informativo), sem mudar o resultado binário da verificação. Porque: retirar a instância por funcionalidade secundária transforma defeito parcial em indisponibilidade total.
10. **DEVE** limitar cada checagem de dependência dentro da prontidão com timeout próprio, menor que o timeout da sonda, e idealmente executá-la em segundo plano, atualizando um estado em memória que a sonda apenas lê. Porque: sondas lentas acumulam, consomem conexões e CPU do serviço e, sob carga, fazem a própria verificação estourar o tempo.
11. **DEVERIA** aplicar proteção contra falha em massa: a retirada automática deve se limitar a uma fração da frota, ou o mecanismo deve **falhar aberto** (se todas as instâncias reprovam, tratar todas como aptas e continuar enviando tráfego). Porque: o pior estado é a frota inteira fora; tráfego para instâncias possivelmente degradadas costuma ser melhor que nenhum tráfego.
12. **DEVE** tratar falha aberta como rede de segurança, não como desenho: não escrever verificações que dependam dela para funcionar. Porque: o comportamento varia entre plataformas e não é garantido em todo cenário de sobrecarga ou falha parcial.
13. **DEVE** usar limiares de falhas consecutivas e timeouts calibrados com a latência real sob carga, não os padrões da plataforma. Porque: padrões baixos (timeout de 1 s, 3 falhas) reprovam processos apenas lentos durante picos, e o reinício ou retirada agrava a carga nos demais.
14. **DEVE** dar à verificação prioridade sobre o trabalho normal (worker ou conexão reservada, limite de concorrência), sem fazê-la custosa. Porque: sob saturação a sonda enfileira atrás do tráfego e a instância é retirada exatamente quando mais precisa de ar, em espiral descendente.
15. **DEVE** fazer a prontidão passar a falhar **assim que o desligamento começa** (ao receber o sinal de encerramento), antes de parar de aceitar conexões, e manter o processo servindo o que já está em andamento até a drenagem terminar. Porque: o balanceador e a lista de endpoints propagam com atraso; sem sinalizar, chegam requisições novas a um processo que está fechando. Detalhes em [11](./11-desligamento-gracioso.md).
16. **DEVE** fazer a prontidão ficar falsa durante aquecimento necessário (carga de cache, JIT, modelos, conexões do pool) e passar para verdadeira só quando a primeira requisição real já teria latência aceitável. Porque: tráfego em instância fria produz erros e latência que parecem falha da aplicação.
17. **EVITAR** que a sonda altere estado de produção ou dispare efeitos externos (escrita, cobrança, mensagem). Porque: a sonda roda com frequência, em todas as instâncias, e qualquer efeito colateral se multiplica.
18. **DEVE** proteger endpoints de saúde: expor externamente apenas o mínimo (código de status), detalhes de diagnóstico só para origem autorizada ou rede interna. Porque: detalhes de dependências e versões ajudam atacantes, e endpoints profundos são vetor de negação de serviço.
19. **DEVE** deixar a prontidão se recuperar sozinha (reversível) e exigir sucessos consecutivos configurados antes de recolocar no tráfego quando houver oscilação. Porque: instância que alterna entre apta e inapta a cada ciclo causa oscilação de capacidade; o limiar de sucesso amortece.
20. **DEVE** definir para cargas sem porta (consumidores, tarefas, trabalhadores em segundo plano) uma verificação de *progresso* e não de porta: ver seção de cargas sem requisições abaixo. Porque: porta aberta não prova que a mensagem está sendo consumida.
21. **EVITAR** reiniciar por vivacidade um processo que está apenas processando trabalho longo e legítimo. Porque: a sonda deve distinguir "ocupado" de "preso"; o sinal certo é progresso dentro de um prazo, não ausência de resposta rápida.
22. **DEVERIA** registrar, a cada falha de verificação, o motivo (qual checagem, qual dependência, quanto tempo) e emitir métrica de reinícios e retiradas. Porque: reinício em loop e retirada em massa são invisíveis sem isso, e a causa costuma ser a própria configuração.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O processo é lento ou variável para iniciar | Verificação de partida com orçamento folgado; vivacidade e prontidão só começam depois | Basta atraso inicial curto na vivacidade, ou só prontidão |
| O problema só se resolve com reinício (deadlock, laço travado, pool esgotado sem recuperação) | Vivacidade rasa que detecta esse estado | Não use vivacidade: use prontidão ou deixe a falha emergir para a observabilidade |
| Dependência necessária está fora, e ela é **exclusiva da instância** (cache local, banco privado do processo) | Prontidão falha: retirar do tráfego | Se é compartilhada, não reprovar a instância; degradar, usar cache/valor antigo e alertar |
| Dependência fora é **compartilhada pela frota** | Manter prontidão passando; proteger o caminho de código com timeout, disjuntor e resposta degradada; alerta humano ou sistema central decide | Se a funcionalidade é impossível sem ela e a instância devolve erro de qualquer modo, aceitar a retirada limitada por fração máxima |
| Dependência é opcional | Não influencia o resultado; reportar estado degradado informativo | Se é necessária, entra na prontidão |
| Frota pequena (2–3 instâncias) | Retirada máxima por fração e falhar aberto; prontidão conservadora | Frota grande tolera mais agressividade local, ainda sem dependência compartilhada |
| Checagem de dependência é cara | Executar em segundo plano, guardar resultado com TTL pequeno, sonda lê o cache | Se barata e rara, pode ser inline com timeout curto |
| Sonda sob carga estoura tempo | Aumentar timeout e limiar; reservar capacidade para a sonda | Reduzir custo da checagem; não reduzir o limiar |
| Carga é consumidor de fila | Vivacidade por progresso (marca de tempo do último ciclo/mensagem), com ressalva de fila vazia | Se tem porta de administração, ainda assim prefira progresso a porta |
| Carga é tarefa finita (job) | Prazo máximo de execução e código de saída; vivacidade só se há laço interno longo | Para tarefa curta, o próprio término ou o prazo bastam |
| Instância em desligamento | Prontidão falsa imediatamente, vivacidade segue verdadeira até o fim da drenagem | Matar por vivacidade durante a drenagem é erro |
| O que se quer é detectar degradação de *comportamento* (taxa de erro, latência) | Métricas, alertas e verificações externas | Não force isso para dentro da vivacidade/prontidão |

> Nota (posição minoritária): parte dos guias de arquitetura em nuvem recomenda verificações profundas de dependência para prontidão, argumentando que instância sem dependência necessária não serve trabalho e deve sair do tráfego, e mitiga o risco com timeouts, disjuntores e estado "degradado". A posição dominante em operações de larga escala é mais restritiva: verificações profundas ficam fora do caminho de decisão automática por instância e alimentam sistemas centrais e alarmes humanos. Este tópico adota a posição restritiva como padrão (regras 3, 8, 11) e permite a profunda apenas para dependências necessárias e exclusivas da instância.

> Nota (posição minoritária): alguns autores desaconselham sondas de vivacidade na maioria dos serviços, porque o benefício (reiniciar processo preso) raramente compensa o risco de reinício em cascata. Adote vivacidade quando houver um modo de travamento conhecido e recuperável por reinício; sem esse modo, preferir somente prontidão e partida.

## Checklist

**Ao planejar**

- [ ] Cada verificação tem a pergunta e a ação escritas (reiniciar, retirar do tráfego, bloquear partida).
- [ ] Vivacidade é rasa, local e exercita o caminho real de execução.
- [ ] Lista de dependências classificada: necessária/opcional, exclusiva/compartilhada.
- [ ] Orçamento de partida calculado a partir do pior tempo medido, com folga.
- [ ] Tempo de aquecimento conhecido e refletido na prontidão.
- [ ] Timeout, intervalo, limiar de falha e de sucesso escolhidos a partir de latência sob carga.
- [ ] Defesa contra falha em massa definida (fração máxima de retirada ou falhar aberto, com verificação de que a plataforma suporta).
- [ ] Comportamento de desligamento definido: prontidão falsa primeiro, depois drenagem.
- [ ] Para consumidores e tarefas: sinal de progresso, prazo e tratamento de fila vazia.
- [ ] Endpoints de saúde restritos a origem autorizada e sem efeitos colaterais.

**Ao revisar**

- [ ] A vivacidade não chama nenhuma dependência externa (inclusive transitivamente, via biblioteca de cliente).
- [ ] Uma indisponibilidade simulada de dependência compartilhada não retira nem reinicia a frota inteira.
- [ ] Sob carga, a sonda responde dentro do timeout (teste de carga com sonda ativa).
- [ ] Partida lenta simulada (cache frio, rede lenta) não gera loop de reinícios.
- [ ] Durante o desligamento, a prontidão falha antes de fechar o listener e nenhuma requisição aceita é perdida.
- [ ] Reiniciar a frota periodicamente em ambiente de teste confirma que o tempo de partida cabe no orçamento.
- [ ] Há métrica/log de motivo de cada falha, de reinícios e de retiradas.
- [ ] Prontidão não oscila (limiar de sucesso configurado) e volta sozinha.
- [ ] Verificações de dependência têm timeout menor que o da sonda e rodam fora do caminho da requisição quando caras.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Instâncias reiniciam em massa quando o banco ou outro serviço tem lentidão | Remover dependência da vivacidade; deixar só verificação local e rasa |
| Reinício em loop logo após deploy ou escala, nunca chega a servir | Adicionar verificação de partida ou aumentar orçamento de partida; checar se a vivacidade começou antes da inicialização terminar |
| Toda a frota fica "não pronta" ao mesmo tempo e o serviço cai, enquanto os processos estão saudáveis | Retirar dependência compartilhada da prontidão; limitar retirada por fração; falhar aberto |
| Endpoint único `/health` usado para tudo | Separar partida, vivacidade e prontidão |
| Endpoint de saúde em porta/pool separados do tráfego e sempre verde | Fazer a verificação passar pelo mesmo caminho de execução do serviço |
| Sonda de 1 s de timeout e 3 falhas em serviço com picos de latência de vários segundos | Calibrar timeout e limiar pela latência observada sob carga |
| Sondas lentas empilham e esgotam conexões ou threads | Timeout, execução em segundo plano com estado em cache, reserva de capacidade |
| Instância continua recebendo tráfego após ordem de desligamento e erros 5xx durante deploys | Prontidão falsa ao receber sinal de término; esperar propagação; drenar |
| Instância "pronta" mas fria: erros e latência nos primeiros segundos | Prontidão só após aquecimento |
| Processo morto por vivacidade enquanto trabalha em tarefa longa legítima | Medir progresso por marca de tempo e prazo, não por resposta de porta; separar pool de saúde |
| Consumidor de fila "saudável" pela porta mas sem consumir há horas | Vivacidade por progresso do laço de consumo; alertar sobre atraso da fila em observabilidade |
| Verificação profunda executa escrita ou consulta pesada a cada sonda | Somente leitura leve, em segundo plano, com TTL |
| Resultado de verificação em cache antigo mascara falha | TTL calibrado ao atraso de detecção aceitável |
| Verificação de saúde pública que devolve versões, hosts e erros detalhados | Resposta mínima ao exterior; detalhe só em rede interna/autenticado |
| Ninguém sabe por que a instância foi retirada | Registrar motivo, métricas de transições e reinícios |

## Exemplo agnóstico

Serviço de requisições com uma dependência necessária e exclusiva (cache local), uma compartilhada (banco) e uma opcional (recomendações). Pseudocódigo neutro:

```
estado = { iniciado: false, encerrando: false,
           cache_ok: false, banco_ok: true, ultimo_batimento: agora() }

# Processo principal: o laço de atendimento atualiza o batimento a cada ciclo
funcao laco_principal():
    enquanto verdadeiro:
        trabalho = fila_interna.pegar(timeout = 1s)
        processar(trabalho)
        estado.ultimo_batimento = agora()      # progresso real do caminho de execução

# Segundo plano: checagens de dependência fora do caminho da sonda
funcao verificador_dependencias():           # a cada 5s, com jitter
    estado.cache_ok = tentar(cache_local.ping, timeout = 500ms)
    estado.banco_ok = tentar(banco.consulta_leve, timeout = 500ms)   # só informativo

# Partida: passa quando a inicialização terminou
GET /partida:
    retorna 200 se estado.iniciado senao 503

# Vivacidade: rasa e local; sem dependência externa
GET /vivacidade:
    se agora() - estado.ultimo_batimento > 30s: retorna 503   # laço travado
    retorna 200
    # encerrando NÃO altera a vivacidade

# Prontidão: só o que impede de servir, e desligamento
GET /prontidao:
    se estado.encerrando: retorna 503
    se nao estado.iniciado: retorna 503
    se nao estado.cache_ok: retorna 503        # exclusiva da instância
    # banco_ok compartilhado: NÃO reprova; vira métrica e resposta degradada
    retorna 200

# Desligamento
ao_receber(sinal_termino):
    estado.encerrando = verdadeiro              # prontidão cai agora
    dormir(atraso_de_propagacao)                # balanceador e lista de endpoints convergem
    parar_de_aceitar_conexoes()
    drenar_em_andamento(prazo = prazo_de_drenagem)
    sair(0)
```

Parâmetros de orientação (a calibrar com medições, não valores universais):

```
partida:     intervalo 5s, limiar de falhas = ceil(pior_partida_medida * 2 / 5s)
vivacidade:  intervalo 10s, timeout >= timeout_dos_clientes, falhas consecutivas 3 a 5
prontidao:   intervalo 5s, timeout > pior_latencia_da_dependencia_exclusiva,
             falhas 3, sucessos 1 a 2
regra de ouro: tempo_de_deteccao_de_vivacidade (intervalo * falhas) >> duração de picos normais de latência
```

Consumidor de fila (sem porta de entrada): o laço de consumo grava a marca de tempo do último ciclo concluído, mesmo com fila vazia (o ciclo "tentei buscar, não havia nada" também é progresso); a verificação (comando local lendo um arquivo ou valor em memória exposto em porta administrativa) falha se `agora() - marca > prazo`, sendo `prazo` maior que o processamento mais longo legítimo. Para a prontidão de consumidor, a pergunta é "posso pegar mensagens?": falsa durante a partida, durante o desligamento (para parar de buscar mensagens novas antes de concluir as em curso) e quando perdeu conexão com o broker. Atraso de fila e idade da mensagem mais antiga são sinais de observabilidade, não de saúde da instância (ver [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/)). Tarefa finita: prazo máximo de execução imposto pela plataforma e código de saída; a "prontidão" não se aplica, e a vivacidade só importa se há laço longo com progresso mensurável.

## Referências

**Livros**

- Michael T. Nygard, *Release It!* (2ª edição), cap. 4 (Stability Antipatterns: pontos de integração, falhas em cascata, usuários, bloqueio) e cap. 5 (Stability Patterns: timeouts, disjuntor, fail fast, handshaking, test harness) — resenha/notas de estudo aberta: https://jbcodeforce.github.io/coding/release_it — embasa: falha em cascata por esgotamento de pools, timeouts e disjuntor como defesa, fail fast. (Livro não aberto integralmente: citado por conhecimento consolidado quanto ao desenho de health checks como handshaking aplicativo; confirmado nas fontes abertas abaixo.)

**Artigos/papers**

- David Yanacek, *Implementing health checks*, Amazon Builders' Library — https://builder.aws.com/content/3Ev53O39izHCtWLzp4XU6t8PC1O/implementing-health-checks (redirecionado de aws.amazon.com/builders-library/implementing-health-checks/) — embasa: classes (vivacidade, local, dependência, anomalia), risco de correlação, falhar aberto com cautela, espiral de sobrecarga, checagens em segundo plano, priorização da sonda.

**Blogs**

- Colin Breck, *Kubernetes Liveness and Readiness Probes: How to Avoid Shooting Yourself in the Foot* — https://blog.colinbreck.com/kubernetes-liveness-and-readiness-probes-how-to-avoid-shooting-yourself-in-the-foot/ — embasa: dependências compartilhadas na prontidão, vivacidade sem dependências, caminho real, timeout e limiar acima dos padrões, atraso inicial, cascata de reinícios.

**Sites/guias de referência**

- Documentação do Kubernetes, *Configure Liveness, Readiness and Startup Probes* — https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/ — embasa: semântica e ações das três sondas, mecanismos (comando, HTTP, TCP, gRPC), parâmetros de intervalo, timeout e limiares, partida lenta, sonda por comando para cargas sem porta.
- Azure Architecture Center, *Health Endpoint Monitoring pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/health-endpoint-monitoring — embasa: verificação rasa versus profunda, cascata por sondas profundas, cache do estado com TTL, estado degradado, segurança dos endpoints, comportamento de não excluir toda a frota.
- microservices.io, *Health Check API pattern* — https://microservices.io/patterns/observability/health-check-api.html — embasa: definição do padrão, itens verificados e limitação da checagem periódica (falha logo após a sonda).
