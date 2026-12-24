---
assunto: concorrencia-e-estado
topico: es-bloqueante-e-nao-bloqueante-e-pools-de-threads
resumo: "Como a aplicação espera por E/S (bloqueante, não bloqueante, assíncrona) e como dimensiona, limita e isola seus executores: fórmulas de pool, filas limitadas, rejeição, pools por tipo de trabalho, laço de eventos e threads leves."
quando_ler: "ao escolher o modelo de E/S de um serviço, ao configurar qualquer pool de threads ou fila de trabalho, ao investigar latência alta com CPU baixa, ou ao introduzir chamada bloqueante em código orientado a eventos"
relacionados: [concorrencia-e-estado/01-fundamentos-de-concorrencia-e-estado-compartilhado, concorrencia-e-estado/04-modelos-de-concorrencia, concorrencia-e-estado/06-programacao-assincrona-e-concorrencia-estruturada, concorrencia-e-estado/08-deadlock-livelock-e-starvation, concorrencia-e-estado/15-diagnostico-de-problemas-de-concorrencia, concorrencia-e-estado/16-antipadroes-e-criterios-de-escolha-em-concorrencia]
---
# E/S bloqueante × não bloqueante e dimensionamento de pools de threads

## Conceitos

### Duas fases de uma operação de E/S
Toda leitura tem duas fases: (1) **esperar** que o dado esteja disponível no kernel (rede, disco) e (2) **copiar** o dado do kernel para o buffer da aplicação. Os modelos de E/S diferem em quem espera e em quando a aplicação é avisada.

### Bloqueante, não bloqueante, assíncrono

- **Bloqueante**: a chamada só retorna quando a operação terminou. A thread que chamou fica suspensa, sem usar CPU, mas ocupa uma pilha, um slot de escalonamento e qualquer recurso que segure (conexão, lock, transação).
- **Não bloqueante**: a chamada retorna imediatamente. Se a operação não pode progredir, devolve um erro do tipo "tentar de novo depois". Chamar em laço (polling) desperdiça CPU, por isso o modelo é sempre combinado com um mecanismo de notificação.
- **Assíncrono (no sentido estrito do padrão POSIX)**: a aplicação pede a operação inteira, incluindo a cópia, e é avisada somente quando terminou. Nenhuma fase bloqueia a aplicação.
- Na linguagem corrente, "assíncrono" também designa APIs de linguagem (promessas, futuros, corrotinas) construídas sobre E/S não bloqueante por prontidão. Isso é uma abstração de programação ([06](./06-programacao-assincrona-e-concorrencia-estruturada.md)), não um modelo de E/S do kernel. Distinguir os dois níveis evita discussões vazias.

### Multiplexação por prontidão × por conclusão

| Aspecto | Prontidão (reactor) | Conclusão (proactor) |
|---|---|---|
| O kernel avisa quando | a E/S **pode começar** sem bloquear | a E/S **terminou** (dado já no buffer) |
| Quem executa a leitura/escrita | a aplicação, após o aviso | o kernel ou uma thread auxiliar, em nome da aplicação |
| Chamadas por operação | duas (esperar prontidão, depois ler) | uma submissão e uma coleta de resultado |
| Buffer | alocado quando há prontidão | precisa existir e ficar válido durante toda a operação |
| Disco comum | em geral não é "pronto/não pronto": leitura de arquivo pode bloquear mesmo em modo não bloqueante | atendido, quando a plataforma implementa de fato no kernel |
| Variantes de aviso | por nível (continua avisando enquanto houver dado) e por borda (avisa só na transição) | por fila de conclusões, sinal ou callback |

- A notificação por prontidão é apenas uma **dica**: o descritor pode deixar de estar pronto entre o aviso e a leitura. Por isso a leitura continua não bloqueante.
- Notificação por **borda** exige drenar o descritor até o erro "tentar depois"; um evento perdido ou uma leitura parcial deixa a conexão parada para sempre. Drenar um descritor muito ativo sem limite também causa starvation dos demais.
- Algumas implementações de "conclusão" na verdade usam um pool de threads escondido por baixo, o que as torna caras e pouco escaláveis. Verificar se a plataforma implementa conclusão no kernel antes de assumir o ganho.

### Modelos de servidor

- **Thread por requisição (ou por conexão)**: código sequencial e simples; cada requisição ocupa uma thread durante toda a espera. A concorrência máxima é o tamanho do pool.
- **Reator**: poucas threads (muitas vezes uma) executam um laço que espera prontidão em muitos descritores e despacha manipuladores curtos. Escala em conexões ociosas, mas **todo manipulador executa no laço**: um manipulador lento atrasa todos os clientes daquela thread.
- **Proactor**: variante assíncrona do reator; manipuladores são chamados na conclusão.
- **Estágios com filas**: o serviço é dividido em estágios, cada um com fila limitada, pool próprio e controle de admissão. Usa threads para paralelismo e filas para desacoplamento e para tornar a sobrecarga explícita.
- **Threads leves (virtuais, corrotinas sobre agendador)**: o runtime multiplexa muitas threads baratas sobre poucas threads de sistema; o código volta a ser sequencial, mas a espera por E/S não segura uma thread de sistema.

### Por que thread por requisição degrada

- Cada thread custa memória de pilha e estado no escalonador; a troca de contexto custa ciclos e esvazia caches.
- Medições clássicas mostram vazão crescendo com o número de threads até um ponto e depois **caindo**, com tempo de resposta crescendo sem limite quando as filas internas crescem. O comportamento desejado é o oposto: **degradação graciosa**, em que, acima da capacidade, a vazão se mantém e o tempo de resposta cresce de forma previsível.
- Threads em espera consomem recursos mesmo sem CPU: conexões a outros sistemas, memória, descritores.

### Carga limitada por CPU × por E/S

- **Limitada por processamento (CPU-bound)**: a thread quase nunca espera. Mais threads que núcleos só acrescentam troca de contexto.
- **Limitada por E/S (I/O-bound)**: a thread passa a maior parte do tempo esperando. Mais threads que núcleos aumentam a utilização da CPU, porque enquanto uma espera outra executa.
- Cargas reais são mistas, e a razão **espera/computação (W/C)** muda por dependência e por hora. Por isso o número é ponto de partida e deve ser validado com teste de carga.

### Dimensionamento (ponto de partida)

- CPU-bound: `N_threads ≈ N_núcleos` (às vezes `N_núcleos + 1` para cobrir faltas de página ou pausas ocasionais).
- Com espera: `N_threads ≈ N_núcleos × U × (1 + W/C)`, em que `U` é a utilização alvo da CPU (0 a 1), `W` o tempo médio de espera e `C` o tempo médio de computação por tarefa.
- A fórmula supõe que o pool tem os núcleos só para si. Com vários pools no mesmo processo, reparta `U` entre eles (e o laço de eventos): a soma das utilizações alvo não passa de 1.
- Equivalente por concorrência necessária: `em_voo ≈ vazão_alvo × latência_média` (lei de Little). O pool precisa comportar o número de tarefas em voo, mas nunca mais que o recurso mais escasso permite.
- **Teto do recurso a jusante**: se cada tarefa precisa de uma conexão e há 10 conexões, o pool de threads se comporta como se tivesse 10 threads. O número efetivo é o mínimo entre a fórmula e o limite de qualquer recurso escasso. Dimensionamento do pool de conexões em si: [banco-de-dados](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md).
- Pool pequeno com clientes esperando é o estado saudável: o excesso aguarda na fila (limitada), não consome recursos do recurso a jusante. Aumentar o pool além da capacidade do recurso derruba a vazão (mais troca de contexto, mais contenção).
- Teoria de filas e leis de escalabilidade: [escalabilidade-e-performance](../escalabilidade-e-performance/). Capacity planning do serviço inteiro: mesmo assunto.

### Fila de trabalho e saturação

- Um executor tem três parâmetros que se combinam: tamanho do pool (núcleo e máximo), **fila** e **política de rejeição**.
- **Fila ilimitada**: nunca rejeita; sob sobrecarga cresce até esgotar memória, e antes disso o tempo de espera na fila já tornou as respostas inúteis. O pool nunca passa do tamanho núcleo (a fila absorve tudo), então o parâmetro "máximo" é inoperante. É um defeito latente: funciona em teste e falha em pico.
- **Fila limitada**: ao encher, aplica a política de saturação.
- **Entrega direta (sem fila)**: a tarefa só é aceita se houver thread livre ou se ainda couber criar uma; senão, rejeita. Adequado quando se quer rejeição imediata.
- **Políticas de rejeição**:
  - *Abortar*: levantar erro ao chamador. Padrão mais seguro: a sobrecarga fica visível.
  - *Executar no chamador*: a thread que submete faz o trabalho; reduz naturalmente o ritmo de entrada e propaga a pressão até a camada de rede. Perigosa se o chamador for o laço de eventos ou uma thread que não pode bloquear.
  - *Descartar a nova* e *descartar a mais antiga*: perda silenciosa. Só aceitável para trabalho descartável (telemetria, atualização que será substituída), e sempre com contador.

### Esgotamento e deadlock

- **Esgotamento por dependência lenta**: se uma chamada externa passa a demorar (ou não responde), cada requisição que a usa prende uma thread até o fim do tempo limite. Com taxa de chegada `λ` e latência `W`, as threads ocupadas são `λ × W`; quando `W` salta de 50 ms para 30 s, o pool inteiro fica preso e requisições que nem usam a dependência também esperam. A falha de um componente periférico vira indisponibilidade total.
- **Deadlock por fome de threads**: uma tarefa que submete outra ao **mesmo pool** e espera o resultado. Se todas as threads do pool estão ocupadas com tarefas "pai" esperando "filhas" que estão na fila, ninguém progride. Num pool de uma thread basta uma única dependência. Vale também para recursos: uma thread que adquire várias conexões do mesmo pool pode travar o pool; o mínimo para evitar travamento é `T × (C − 1) + 1`, com `T` threads e `C` recursos simultâneos por thread (mínimo, não ótimo).
- **Bloqueio do laço de eventos**: qualquer chamada bloqueante, laço de CPU longo, serialização de objeto grande, expressão regular com retrocesso explosivo, API síncrona de arquivo ou de criptografia dentro de um manipulador congela todas as conexões atendidas por aquela thread. Uma única entrada hostil pode causar negação de serviço.

### Quando as threads são leves

- Threads leves tornam barato o modelo "uma tarefa, uma thread" mesmo para esperar E/S: a concorrência deixa de ser limitada pelo custo de pilha.
- **Não se faz pool de threads leves**: uma thread leve representa uma tarefa, não um recurso escasso. Pool é para recursos caros.
- O que passa a limitar a concorrência é o recurso a jusante (conexões, serviço externo, CPU), e o limite deve ser expresso por **semáforo ou limitador explícito** em volta do uso do recurso, não pelo tamanho de um pool de threads. As threads bloqueadas no semáforo formam a fila.
- Threads leves aumentam vazão (mais tarefas em voo), não reduzem latência. Não ajudam cargas CPU-bound; para estas continua valendo `N_núcleos`.
- Ressalvas típicas: trechos que prendem a thread de sistema subjacente durante uma espera (chamada nativa e, em versões antigas de algumas plataformas, seção crítica com monitor; confirme na documentação da versão em uso) reduzem a escalabilidade; estado por thread (armazenamento local) multiplicado por milhões de threads vira consumo de memória; limitar a concorrência continua sendo obrigatório.

## Regras

1. **DEVE** classificar cada tipo de trabalho como CPU-bound, I/O-bound ou misto antes de escolher modelo e tamanho de pool. Porque: o tamanho correto depende de W/C, e erro de classificação gera subutilização ou troca de contexto excessiva.
2. **DEVE** dimensionar pools de CPU-bound em torno do número de núcleos disponíveis ao processo (respeitando cotas de contêiner), não do número de núcleos da máquina. Porque: o escalonador limita a CPU efetiva; contar núcleos errados cria threads demais.
3. **DEVE** tratar a fórmula `N_núcleos × U × (1 + W/C)` como ponto de partida, medir W/C com dados reais e validar com teste de carga. Porque: W/C varia por dependência, horário e degradação a jusante.
4. **DEVE** limitar o tamanho do pool pelo recurso a jusante mais escasso que cada tarefa usa. Porque: threads além desse limite só esperam e aumentam a contenção.
5. **DEVE** usar fila de trabalho **limitada** em todo executor, com tamanho derivado de quanto atraso de espera é tolerável (`tamanho_fila ≈ vazão × atraso_máximo_aceitável`). Porque: fila ilimitada converte sobrecarga em consumo de memória e em latência inútil, e mascara o problema até a queda.
6. **DEVE** definir explicitamente a política de rejeição de cada executor e mapear a rejeição para uma resposta clara ao cliente (erro de indisponibilidade temporária, com indicação de nova tentativa). Porque: rejeitar rápido preserva a capacidade de atender o que já foi aceito.
7. **DEVE** emitir métricas por pool: threads ativas, tamanho da fila, tarefas rejeitadas, tempo de espera na fila e tempo de execução. Porque: sem elas, saturação e esgotamento só são vistos como "lentidão geral".
8. **DEVE** dar nome identificável às threads de cada pool. Porque: dumps de threads e perfis só são úteis se for possível dizer a qual pool uma thread pertence.
9. **DEVE** manter código bloqueante fora do laço de eventos: ou a operação tem versão não bloqueante, ou é delegada a um pool dedicado a trabalho bloqueante, com resultado devolvido por notificação. Porque: um manipulador bloqueado congela todas as conexões da thread.
10. **DEVE** limitar o tamanho e a complexidade de entradas processadas no laço de eventos (tamanho de corpo, profundidade de documento, expressões regulares sem retrocesso explosivo). Porque: o custo por manipulador deve ter pior caso conhecido.
11. **DEVE** particionar trabalho longo no laço de eventos em fatias curtas que devolvem o controle, ou movê-lo para fora. Porque: justiça entre clientes depende de manipuladores curtos.
12. **DEVE** evitar que uma tarefa submeta outra ao mesmo pool e espere o resultado. Se for inevitável, usar pool distinto para cada nível de dependência ou reescrever em continuação (não esperar, encadear). Porque: é a causa do deadlock por fome de threads. Aumentar a fila não resolve: com todas as threads esperando, a subtarefa fica enfileirada para sempre.
13. **DEVE** definir tempo limite em toda espera por recurso externo executada por thread de pool. Porque: sem limite, uma dependência travada prende threads para sempre. Política de timeouts e bulkhead como padrão: [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/).
14. **DEVERIA** separar pools por tipo de trabalho quando houver diferença grande de duração ou de criticidade (requisições interativas × tarefas de lote; chamadas a dependências distintas). Porque: uma classe lenta não deve consumir a capacidade de outra.
15. **DEVERIA** manter tarefas de um mesmo pool homogêneas em duração e independentes entre si. Porque: misturar longas e curtas entope o pool; dependências entre tarefas criam deadlock.
16. **DEVERIA** preferir executar no chamador como política de saturação apenas quando o chamador puder bloquear com segurança e quando o efeito desejado for reduzir o ritmo de entrada. Porque: em threads críticas (laço de eventos) transforma saturação em congelamento.
17. **DEVERIA** usar notificação por prontidão em modo de nível, salvo quando houver necessidade medida de borda e o código drene sempre até "tentar depois" com limite por rodada. Porque: modo de borda esconde falhas de drenagem como conexões travadas.
18. **DEVERIA**, com threads leves, usar uma tarefa por thread e controlar a concorrência por limitadores explícitos nos recursos escassos. Porque: o pool de threads deixa de ser o mecanismo natural de limite.
19. **DEVERIA** manter trabalho CPU-bound fora dos executores de threads leves, em pool de tamanho fixo próximo ao número de núcleos. Porque: threads leves não aceleram CPU e podem ocupar todos os carregadores.
20. **EVITAR** fila ilimitada, número máximo de threads "ilimitado" e criação de uma thread por tarefa em código sob carga externa. Porque: ambos transformam pico de carga em esgotamento de memória ou de escalonador.
21. **EVITAR** pools "grandes por segurança". Porque: pool excessivo reduz vazão (troca de contexto, contenção) e sobrecarrega o recurso a jusante.
22. **EVITAR** descartar tarefas silenciosamente. Porque: perda sem contador é corrupção invisível de resultado.
23. **EVITAR** esperar dentro de uma thread de pool pelo resultado de outra tarefa do mesmo pool. Porque: uma dependência cíclica de capacidade vira deadlock sob carga.
24. **EVITAR** confiar em bibliotecas de terceiros sem saber se suas chamadas bloqueiam. Porque: um cliente "assíncrono" pode bloquear internamente e travar o laço.
25. **EVITAR** migrar para E/S não bloqueante só porque "é mais rápido" quando a concorrência real é baixa e a carga é de CPU. Porque: o modelo orientado a eventos custa em complexidade e não traz ganho sem muita espera ociosa.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Concorrência esperada é baixa (dezenas a centenas de conexões simultâneas) e a equipe domina código sequencial | Thread por requisição com pool limitado | Considerar reator ou threads leves |
| Milhares a centenas de milhares de conexões, maior parte ociosa ou esperando | Reator com E/S não bloqueante, ou threads leves com limitadores | Pool de threads de plataforma limitado |
| Runtime oferece threads leves e o código atual é sequencial e bloqueante | Uma tarefa por thread leve + limitador por recurso a jusante | Reator com API assíncrona de linguagem |
| Carga CPU-bound | Pool fixo ≈ núcleos disponíveis, fila limitada | Medir W/C e usar a fórmula com espera |
| Carga com espera relevante | `N_núcleos × U × (1 + W/C)`, limitado pelo recurso a jusante | Tratar como CPU-bound |
| Tarefa precisa chamar API bloqueante dentro de modelo orientado a eventos | Pool separado para bloqueantes, resultado devolvido ao laço | Trocar por versão não bloqueante |
| Manipulador do laço de eventos tem custo variável ou proporcional à entrada | Limitar entrada e particionar em fatias, ou delegar a pool de CPU | Manter no laço apenas se pior caso for pequeno e conhecido |
| Mistura de tarefas curtas interativas e longas de lote | Pools separados com tamanhos próprios | Um só pool apenas se durações forem parecidas |
| Tarefa pai espera tarefas filhas | Pools distintos por nível, ou encadear continuações | Nunca esperar no mesmo pool |
| Fila cheia e rejeição não é aceitável ao cliente | Aumentar capacidade ou aplicar controle de admissão antes (limite de taxa, descarte de carga por prioridade) | Abortar com erro explícito e reenvio sugerido |
| Chamador é a thread do laço de eventos | Abortar ao saturar | Executar no chamador só em threads que podem bloquear |
| Plataforma implementa E/S assíncrona por conclusão de verdade no kernel e o ganho foi medido | Usar modelo por conclusão | Manter prontidão + pool para operações que bloqueiam |
| Back-pressure entre serviços ou em filas de mensagens | Ver [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/) | Não resolver só com tamanho de fila local |

> Nota (posição minoritária): parte da literatura sobre estágios com filas defende **controladores dinâmicos** que ajustam o número de threads e o tamanho de lote em tempo de execução. A prática dominante em produção é pool de tamanho fixo e fila limitada, validados por teste de carga, com ajuste dinâmico apenas em ferramentas maduras. Adote o fixo; automatize apenas se a carga variar muito.

> Nota (posição minoritária): a fórmula `2 × núcleos + discos efetivos` circula para dimensionar pools de conexão de banco e não foi analisada para armazenamento moderno; é um ponto de partida para esse recurso específico, não uma fórmula geral de pool de threads.

> Nota (posição minoritária): alguns defendem notificação por borda como padrão por gerar menos eventos. A recomendação aqui é nível por padrão, porque o custo extra costuma ser pequeno diante do risco de conexão travada.

## Checklist
**Ao planejar**

- [ ] Cada tipo de trabalho está classificado como CPU-bound, I/O-bound ou misto, com W/C estimado por dependência.
- [ ] O modelo de E/S (thread por requisição, reator, estágios, threads leves) foi escolhido pela concorrência esperada e pela maturidade da equipe, e registrado como decisão.
- [ ] Cada pool tem tamanho derivado da fórmula e limitado pelo recurso escasso a jusante.
- [ ] Cada fila é limitada, com tamanho derivado de atraso aceitável.
- [ ] A política de rejeição está definida, com a resposta ao cliente correspondente.
- [ ] Trabalho bloqueante, CPU pesado e dependências lentas têm pools próprios, separados do laço de eventos e entre si.
- [ ] Toda espera externa de uma thread de pool tem tempo limite.
- [ ] Não há tarefa que espere outra do mesmo pool; o grafo de dependências entre pools é acíclico.
- [ ] Os limites de sistema (descritores, threads, memória de pilha, cota de CPU do contêiner) comportam o plano.
- [ ] Métricas por pool e nomes de thread estão previstos.

**Ao revisar**

- [ ] Nenhum executor usa fila ilimitada nem máximo de threads ilimitado.
- [ ] Nenhuma chamada bloqueante, laço longo, API síncrona de arquivo, de rede ou de criptografia roda no laço de eventos.
- [ ] Bibliotecas de terceiros usadas em manipuladores foram verificadas quanto a bloqueio interno.
- [ ] Entradas processadas no laço têm limite de tamanho e complexidade conhecida (inclusive expressões regulares).
- [ ] Rejeições são contadas e aparecem em painel e alerta.
- [ ] Teste de carga com dependência lenta simulada mostra que o serviço rejeita ou degrada sem esgotar o pool inteiro.
- [ ] O tamanho do pool não excede o que o recurso a jusante suporta.
- [ ] Com threads leves, há limitadores explícitos em cada recurso escasso e nenhum pool de threads leves.
- [ ] Executar-no-chamador não é usado em thread que não pode bloquear.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Memória cresce sem parar sob pico; reinício por falta de memória; latência de segundos antes da queda | Trocar fila ilimitada por limitada com rejeição explícita |
| CPU baixa, latência alta, todas as threads do pool em espera na mesma chamada externa | Tempo limite, pool/limitador por dependência, rejeitar rápido |
| Serviço inteiro lento por causa de uma única dependência periférica | Isolar a dependência em pool próprio e limitar sua concorrência |
| Laço de eventos com atraso (lag) periódico; conexões ociosas sem resposta durante uma operação pesada | Achar o manipulador bloqueante (perfil, medição de atraso do laço) e movê-lo para pool, fatiar ou limitar entrada |
| Latência aumenta quando se aumenta o pool | Reduzir o pool ao recurso a jusante; medir contenção e troca de contexto |
| Pool de uma thread (ou pequeno) congela sem erro; dump mostra todas as threads esperando resultado | Remover a espera pelo mesmo pool; usar pools por nível ou continuações |
| Pool de conexões esgotado com threads livres, cada uma segurando várias conexões | Reduzir conexões por thread a uma, ou dimensionar o pool com a fórmula mínima `T × (C − 1) + 1` |
| Tarefas desaparecem sob carga sem erro | Remover política de descarte silencioso; contar e alertar |
| Executar-no-chamador congela a thread de recebimento de conexões | Trocar para abortar ou rejeitar na borda |
| Uma tarefa por thread de sistema sem limite sob carga externa | Pool limitado, ou threads leves com limitador |
| Pool de threads leves configurado | Remover o pool; uma thread leve por tarefa, limitador por recurso |
| Código CPU-bound dentro de manipulador do laço ou em executor de threads leves | Mover para pool fixo ≈ núcleos |
| Biblioteca "assíncrona" que congela o laço sob certas chamadas | Isolar em pool de bloqueantes ou substituir |
| Tamanho de pool igual ao número de núcleos da máquina dentro de contêiner com cota menor | Usar a cota real de CPU |
| Todos os tipos de tarefa no mesmo executor global | Separar por duração e criticidade |
| Pool dimensionado por palpite ("100 por garantia") sem teste de carga | Medir W/C, aplicar a fórmula, validar |

## Exemplo agnóstico
Pseudocódigo de um serviço com laço de eventos, pool para trabalho bloqueante, pool de CPU e rejeição explícita.

```
// Constantes derivadas de medição (não de palpite)
NUCLEOS_DISPONIVEIS = cota_de_cpu_do_processo()
U_CPU               = 0.7           // os pools dividem os mesmos núcleos: a soma, com o laço, não passa de 1
U_BLOQ              = 0.2
W_SOBRE_C_BLOQ      = 40            // medido: espera 40x maior que computação

pool_cpu      = Executor(
    threads = max(1, floor(NUCLEOS_DISPONIVEIS * U_CPU)),
    fila    = FilaLimitada(capacidade = 2 * NUCLEOS_DISPONIVEIS),
    rejeicao = ABORTAR)

// Teto: conexões disponíveis para o recurso lento
conexoes_recurso = 20
pool_bloq     = Executor(
    threads = min(ceil(NUCLEOS_DISPONIVEIS * U_BLOQ * (1 + W_SOBRE_C_BLOQ)),
                  conexoes_recurso),
    fila    = FilaLimitada(capacidade = vazao_alvo * atraso_max_aceitavel),
    rejeicao = ABORTAR)

// Laço de eventos: só manipuladores curtos, nunca bloqueantes
laco.ao_receber(requisicao):
    se tamanho(requisicao.corpo) > LIMITE_CORPO:
        responder(requisicao, ERRO_ENTRADA_GRANDE); retornar

    tentar:
        tarefa = pool_bloq.submeter(() => consultar_recurso_lento(requisicao, tempo_limite = 800ms))
    capturar Rejeitada:
        contador("rejeitadas.pool_bloq").incrementar()
        responder(requisicao, INDISPONIVEL_TEMPORARIAMENTE, tentar_novamente_em = 1s)
        retornar

    tarefa.ao_falhar(erro =>                    // inclui o tempo limite de 800 ms
        laco.agendar(() => responder(requisicao, INDISPONIVEL_TEMPORARIAMENTE)))
    tarefa.ao_concluir(resultado =>             // callback, nunca tarefa.esperar()
        pool_cpu.submeter(() => renderizar(resultado))
                .ao_concluir(resposta => laco.agendar(() => responder(requisicao, resposta))))

// Regras explícitas:
//  - consultar_recurso_lento tem tempo limite; sem ele, uma dependência travada prende o pool
//  - nenhuma tarefa de pool_bloq espera resultado de outra tarefa de pool_bloq
//  - resposta volta ao laço por agendamento; escrita na conexão é feita no laço
//  - métricas: ativas, fila, rejeitadas, espera_na_fila, execucao, por pool

// Variante com threads leves (sem pool para o recurso lento)
limitador_recurso = Semaforo(permissoes = conexoes_recurso)

para cada requisicao:
    iniciar_thread_leve(() => {
        limitador_recurso.adquirir(tempo_limite = 200ms) ou rejeitar()
        tentar: resultado = consultar_recurso_lento(requisicao, tempo_limite = 800ms)   // pode bloquear
        finalmente: limitador_recurso.liberar()
        resposta = pool_cpu.submeter(() => renderizar(resultado)).esperar()  // CPU em pool fixo
        responder(requisicao, resposta)
    })
```

Verificação por simulação: com o recurso sem responder, cada `consultar_recurso_lento` estoura em 800 ms. Se a chegada passa de `threads / 0,8 s`, `pool_bloq` e a fila enchem e as novas requisições recebem rejeição em milissegundos, sem espera acumulada; o laço continua livre para aceitar conexões e rejeitar.

## Referências
**Livros**

- Brian Goetz et al., *Java Concurrency in Practice*, cap. 8 (Applying Thread Pools) e cap. 6 (Task Execution) — https://dan-chow.github.io/notes/Java_Concurrency_in_Practice/Ch08_Applying_Thread_Pools.html (resumo detalhado por capítulo, página de terceiros; o texto do livro em si não foi aberto) — embasa: deadlock por fome de threads, filas ilimitada/limitada/entrega direta, políticas de saturação (abortar, executar no chamador, descartar), pools separados por tipo de tarefa, limite implícito por recurso escasso. A fórmula `N_núcleos × U × (1 + W/C)` e a sugestão de `N + 1` para CPU-bound vêm do cap. 8.2 do livro (não aberto: citado por conhecimento consolidado); a forma sem `U` aparece em material de curso encontrado em busca, mas não aberto, portanto a fórmula com espera é confirmada apenas pelo HikariCP abaixo em sua lógica (mais threads só ajudam quando há bloqueio) e por Little.
- W. Richard Stevens, *UNIX Network Programming, vol. 1*, cap. 6 (I/O Multiplexing) — https://notes.shichao.io/unp/ch6/ (notas de leitura do capítulo, página de terceiros; o livro em si não foi aberto) — embasa: duas fases da E/S (espera e cópia), os cinco modelos (bloqueante, não bloqueante, multiplexação, orientado a sinal, assíncrono) e a definição POSIX de síncrono × assíncrono.

**Artigos/papers**

- Matt Welsh, David Culler, Eric Brewer, *SEDA: An Architecture for Well-Conditioned, Scalable Internet Services*, SOSP 2001 — https://sosp.org/2001/papers/welsh.pdf — embasa: degradação graciosa, vazão que cai com threads demais, pools limitados e rejeição arbitrária ao saturar, estágios com fila limitada e pool próprio, controle de admissão por fila, controladores dinâmicos de pool e de lote.
- Douglas C. Schmidt, *Reactor: An Object Behavioral Pattern for Demultiplexing and Dispatching Handles for Synchronous Events — https://www.dre.vanderbilt.edu/~schmidt/PDF/reactor-siemens.pdf — embasa: demultiplexador síncrono, não bloquear em um único descritor, manipuladores curtos, trabalho longo fora do reator, reator como variante síncrona do proactor.

**Blogs**

- Brett Wooldridge, *About Pool Sizing* (wiki do HikariCP) — https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing — embasa: pool pequeno supera pool grande, troca de contexto, E/S como exceção que permite mais threads que núcleos, fórmula de partida e sua limitação, `T × (C − 1) + 1` contra travamento do pool, pools separados para trabalho longo e curto.
- Marc Brooker, *Random* (blog) — https://brooker.co.za/blog/2014/12/06/random.html — embasa: nota de que espera em lock e troca de contexto (milhões) podem fazer mais threads rodarem mais devagar, reforçando que a vazão não cresce linearmente com threads.
- Brendan Gregg, *Linux Load Averages: Solving the Mystery* — https://www.brendangregg.com/blog/2017-08-08/linux-load-averages.html — embasa: threads em espera ininterruptível (disco, alguns locks) contam na carga; latência de fila de execução como medida de saturação de CPU melhor que a média de carga.

**Sites/guias de referência**

- Dan Kegel, *The C10K problem* — http://www.kegel.com/c10k.html — embasa: estratégias de servidor (muitos clientes por thread com prontidão por nível ou borda, E/S assíncrona por conclusão, thread por cliente), notificação por prontidão como dica, disco que bloqueia, descartar conexões quando saturado, limites de descritores e de threads.
- Guia oficial de um runtime de laço de eventos, *Don't Block the Event Loop (or the Worker Pool)* — https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop — embasa: callbacks curtos, complexidade em função da entrada, expressões regulares com retrocesso explosivo, APIs síncronas a evitar, particionamento e delegação do trabalho pesado, pool de trabalho com tarefas de duração homogênea e pools separados para tarefas curtas e longas.
- Manual do Linux, *epoll(7)* — https://man7.org/linux/man-pages/man7/epoll.7.html — embasa: notificação por nível × por borda, necessidade de modo não bloqueante e de drenar até "tentar depois", starvation em borda, uso de lista de prontos.
- Manual do Linux, *aio(7)* — https://man7.org/linux/man-pages/man7/aio.7.html — embasa: modelo POSIX de E/S assíncrona por conclusão, notificação por sinal ou thread, implementação em espaço de usuário baseada em threads e suas limitações, buffer válido até a conclusão.
- Documentação oficial, *Virtual Threads* (guia da plataforma Java 25) — https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html (a da versão 21, https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html, ainda lista a seção crítica com monitor como causa de fixação) — embasa: threads leves como escala e não velocidade, não fazer pool delas, limitar concorrência com semáforo, fixação (pinning) da thread de sistema, inadequação a CPU-bound, cuidado com estado por thread.
- Wikipedia, *Staged event-driven architecture* — https://en.wikipedia.org/wiki/Staged_event-driven_architecture — embasa: resumo de estágios, filas, controle de admissão e controladores dinâmicos (apoio ao artigo original).
