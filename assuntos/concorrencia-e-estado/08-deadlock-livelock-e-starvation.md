---
assunto: concorrencia-e-estado
topico: deadlock-livelock-e-starvation
resumo: "Falhas de progresso na aplicação (deadlock, livelock, starvation, inversão de prioridade, comboio de locks): condições, prevenção por ordenação e prazo, formas ocultas em pools e código assíncrono, detecção e recuperação."
quando_ler: "ao projetar código que adquire mais de um lock ou recurso, ao aninhar chamadas bloqueantes em pools, ao misturar código síncrono e assíncrono, ao desenhar retentativas locais, ou ao investigar um serviço que 'trava' sem consumir CPU"
relacionados: [concorrencia-e-estado/01-fundamentos-de-concorrencia-e-estado-compartilhado, concorrencia-e-estado/05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads, concorrencia-e-estado/06-programacao-assincrona-e-concorrencia-estruturada, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/09-operacoes-atomicas-e-algoritmos-sem-bloqueio, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, concorrencia-e-estado/15-diagnostico-de-problemas-de-concorrencia, banco-de-dados/13-locks-e-contencao-no-banco, resiliencia-e-tolerancia-a-falhas, mensageria-e-processamento-assincrono]
---
# Deadlock, livelock e starvation

## Conceitos

**Falha de progresso** é o estado em que o sistema está vivo (processo de pé, threads existentes) mas uma ou mais unidades de execução não avançam. Três formas distintas, com sintomas opostos:

| Forma | O que acontece | Consumo de CPU | Sintoma típico |
|---|---|---|---|
| **Deadlock** | Conjunto de atividades espera, em ciclo, por recursos que só outro membro do conjunto pode liberar. Ninguém avança, para sempre. | Baixo (todos bloqueados) | Requisições penduradas, fila crescendo, pool esgotado, nenhum erro nos logs |
| **Livelock** | As atividades continuam executando e reagindo umas às outras, mas o estado visível não progride (recuo simétrico, desistência e nova tentativa em fase, reprocessamento que sempre falha). | Alto | CPU alta, vazão útil zero, logs repetitivos |
| **Starvation (inanição)** | Há progresso global, mas uma atividade específica nunca (ou quase nunca) é atendida porque outras são sempre preferidas. | Normal | Latência de cauda sem limite, uma classe de trabalho nunca termina |

Starvation-freedom é garantia mais forte que deadlock-freedom: um algoritmo pode nunca travar e ainda assim deixar alguém esperando indefinidamente (por exemplo, quando dois candidatos esperam e o sistema escolhe sempre o mesmo).

**As quatro condições necessárias (Coffman).** Deadlock só ocorre se as quatro valem ao mesmo tempo. Quebrar qualquer uma elimina a classe de falha:

1. **Exclusão mútua**: o recurso é de uso exclusivo (um lock, uma conexão, um slot de pool, uma permissão de semáforo).
2. **Posse e espera (hold-and-wait)**: quem já detém um recurso pede outro sem soltar o primeiro.
3. **Não preempção**: o recurso não pode ser tomado à força do detentor.
4. **Espera circular**: existe uma cadeia de atividades em que cada uma espera por recurso detido pela próxima, fechando um ciclo.

**Grafo de espera (wait-for graph).** Nós são atividades; uma aresta A → B significa "A espera por recurso detido por B". Ciclo no grafo, com recursos de uma única instância, é deadlock. É o modelo usado tanto para raciocinar no projeto quanto por detectores em tempo de execução.

**"Recurso" é mais amplo que lock.** Qualquer coisa de capacidade finita que uma atividade segura enquanto espera outra entra no grafo: lock de memória, permissão de semáforo, thread de um pool, conexão de um pool de banco, lock de linha no banco, slot de concorrência de um cliente remoto, o "contexto de execução de thread única" de um laço de eventos ou de uma interface gráfica, e até a resposta de uma chamada remota. A maioria dos deadlocks de produção modernos não tem a palavra "lock" no código.

**Por que acontecem se a regra é simples.** Duas causas estruturais: (a) em bases de código grandes, componentes dependem circularmente uns dos outros (A chama B que chama A de volta); (b) encapsulamento esconde os locks: um método "seguro para threads" que recebe dois objetos de mesmo tipo e trava ambos em ordem arbitrária deadlocka quando duas threads o chamam com os argumentos invertidos (`a.mesclar(b)` × `b.mesclar(a)`), sem que o chamador veja nenhum lock.

**Livelock.** Variante ativa do deadlock. Casos clássicos: (i) duas atividades que tentam adquirir dois locks com tentativa-e-recuo, soltam tudo ao falhar e retentam em lockstep, colidindo para sempre; (ii) duas partes que cedem uma à outra no mesmo ritmo; (iii) uma unidade de trabalho que falha de forma determinística e é devolvida à fila e reprocessada sem limite (mensagem venenosa), consumindo capacidade sem nunca completar. A cura estrutural é quebrar a simetria (aleatoriedade, prioridade total entre pares) e impor limite de tentativas.

**Starvation.** Causas: agendador que prefere sempre a classe de maior prioridade; lock injusto (quem chega e encontra o lock livre "fura a fila" e o acesso é decidido por sorte); filas sem envelhecimento; leitores que renovam continuamente um lock de leitura e nunca deixam o escritor entrar (preferência de leitor); trabalho longo ocupando todos os workers. Mitigação: justiça (FIFO) onde latência de cauda importa, **envelhecimento** (aging: prioridade efetiva cresce com o tempo de espera), cotas mínimas por classe e pools separados por classe.

**Inversão de prioridade.** Uma atividade de prioridade alta espera por um lock detido por uma de prioridade baixa; como atividades de prioridade média podem preemptar a de baixa, a de alta fica bloqueada por tempo indefinido (inversão *não controlada*). O caso emblemático foi o de uma sonda espacial que reiniciava o computador porque uma tarefa de distribuição de dados, de alta prioridade, esperava um mutex retido por uma tarefa de baixa prioridade preemptada por tarefas médias; um temporizador de verificação interpretou o atraso como falha e reiniciou o sistema. A correção foi habilitar **herança de prioridade** no mutex. Herança de prioridade: o detentor do lock herda temporariamente a maior prioridade entre os que esperam por ele, terminando a seção crítica depressa. O **protocolo de teto de prioridade** (priority ceiling) limita o bloqueio a, no máximo, uma seção crítica de uma tarefa de menor prioridade e **também previne deadlock**; herança básica sozinha não previne deadlock.

**Comboio de locks (lock convoy).** Muitas atividades de mesma prioridade disputam repetidamente o mesmo lock muito disputado. Ao falhar, cada uma abre mão do restante da sua fatia de CPU, gerando trocas de contexto em cascata; ninguém trava, todos progridem, mas a vazão colapsa e a fila "anda como engarrafamento". Aparece em locks que serializam recursos muito compartilhados (alocador de memória, pool de threads, contador global, log síncrono). Não é deadlock nem livelock: o diagnóstico é alta troca de contexto com baixa vazão e um lock sempre na lista dos disputados.

**Resumo das famílias de remédio.**

| Objetivo | Técnicas |
|---|---|
| Prevenir (impedir uma das 4 condições) | ordenação global de locks; adquirir tudo de uma vez; tentativa com prazo e recuo; reduzir exclusão mútua (imutabilidade, confinamento, estruturas sem bloqueio) |
| Evitar (decidir em tempo de execução) | escalonamento com conhecimento prévio dos recursos; só viável em ambientes fechados com demanda máxima conhecida |
| Detectar e recuperar | detector de ciclos periódico, prazos (timeouts) em toda espera, watchdog de progresso, reinício controlado |
| Limitar o dano | prazo em toda espera bloqueante, pools separados por classe, bulkheads, desligamento seguro |

## Regras

1. **DEVE** tratar todo lock, permissão de semáforo, thread de pool, conexão de pool e chamada remota síncrona como "recurso" no grafo de espera, e revisar ciclos entre eles, não apenas entre locks explícitos. Porque: a maioria dos deadlocks atuais envolve pools, conexões e espera por resultado, não mutexes.
2. **DEVE** definir uma **ordem global total** de aquisição para todo conjunto de locks que possa ser mantido simultaneamente e documentá-la no código dos locks (comentário no ponto de declaração ou tabela de níveis). Porque: com ordem total não existe ciclo, logo não existe deadlock (quebra a condição 4).
3. **DEVE**, quando a função recebe dois ou mais recursos do mesmo tipo (transferência, mesclagem, comparação), ordená-los por uma chave estável e única (identificador, endereço, chave primária) antes de travar, tratando o caso de recursos iguais (travar uma vez). Porque: a ordem passada pelo chamador é arbitrária e dois chamadores com argumentos invertidos formam o ciclo.
4. **DEVE** manter o conjunto de locks por operação mínimo e a seção crítica curta; preferir **um lock só** por operação quando a consistência permitir (particionar o estado em vez de aninhar locks). Porque: sem aninhamento não há posse e espera; Lu et al. mostram que quase todos os deadlocks reais envolvem no máximo dois recursos, então eliminar o segundo lock elimina a maioria.
5. **DEVE** usar **aquisição com tentativa e prazo** (try-lock com timeout) em todo caminho que não possa seguir a ordem global (adquirir em ordem inversa por necessidade, locks vindos de módulos independentes). Ao falhar, soltar tudo o que detém, aguardar com **recuo aleatório** e tentar de novo, com limite de tentativas. Porque: transforma "esperar para sempre" em "falhar e tentar outra vez", quebrando a condição 3 por desistência voluntária; a aleatoriedade e o limite evitam transformar o deadlock em livelock.
6. **DEVE** liberar tudo o que foi adquirido antes de retentar (inclusive memória e outros recursos obtidos entre as duas aquisições). Porque: retentar segurando o primeiro recurso mantém o deadlock; vazar estado parcial cria um novo bug.
7. **DEVE** definir prazo (timeout) para toda espera potencialmente ilimitada: aquisição de lock, espera de resultado, aquisição de conexão do pool, chamada remota. Porque: o prazo é o único mecanismo que converte qualquer deadlock não previsto em erro visível e recuperável.
8. **DEVE NÃO** chamar código desconhecido (callbacks, ouvintes de evento, métodos sobrescritíveis, plug-ins, outros módulos) enquanto segura um lock; copiar o que for preciso sob o lock, soltar, e então chamar (**chamada aberta**, open call). Porque: o código chamado pode adquirir locks na ordem oposta ou chamar de volta, criando ciclos que o autor do lock não consegue enxergar.
9. **DEVE NÃO** bloquear uma thread esperando o resultado de uma tarefa que será executada pelo **mesmo** executor, pool ou contexto de execução (por exemplo, tarefa de um pool de N threads que submete subtarefa ao mesmo pool e espera por ela). Porque: com N tarefas assim em curso todas as threads ficam esperando subtarefas que nunca obtêm thread (deadlock por esgotamento de pool, também chamado deadlock de dependência entre tarefas).
10. **DEVE** usar pools separados (ou limites separados) para trabalho que depende de outro trabalho: o nível de cima espera, o nível de baixo executa, e o nível de baixo nunca depende do de cima. Porque: a hierarquia de pools é a "ordem global de locks" aplicada a threads.
11. **DEVE NÃO** bloquear sincronamente em resultado assíncrono dentro de um contexto que precisa executar a continuação (laço de eventos de thread única, contexto de interface gráfica, contexto de requisição que serializa a execução). Propagar a assincronia até o ponto de entrada (**"assíncrono até o fim"**); se for inevitável ponte síncrona, executá-la em ponto de entrada sem contexto serializado e com prazo. Porque: o bloqueio segura a única thread do contexto, a continuação precisa dessa thread para completar a tarefa, e os dois se esperam.
12. **DEVE NÃO** segurar um lock de thread (que exige ser liberado pela mesma thread) através de um ponto de suspensão assíncrono; usar primitiva de exclusão assíncrona própria para esse fim. Porque: a continuação pode retomar em outra thread, o lock pode nunca ser liberado ou o código que o libera pode estar esperando por ele.
13. **DEVE** respeitar uma hierarquia de recursos externos: adquirir conexão de banco **depois** dos locks de aplicação, nunca esperar por lock de aplicação (ou por outra conexão) com uma conexão de banco já retida, e adquirir no máximo **uma** conexão do pool por unidade de trabalho. Porque: N unidades de trabalho, cada uma retendo uma conexão e pedindo a segunda, esgotam o pool e ficam em deadlock sem nenhum lock explícito.
14. **DEVE** evitar ciclos em chamadas remotas síncronas (A chama B, que chama A de volta) quando o número de workers por serviço é limitado; se o ciclo for inevitável, cada nível com pool próprio e prazo estritamente decrescente. Porque: com workers todos ocupados esperando a resposta uns dos outros, não resta worker para atender a chamada de retorno.
15. **DEVERIA** quando a transação de banco e os locks de aplicação coexistem, adotar uma ordem fixa entre os dois (por exemplo, sempre lock de aplicação antes de abrir a transação) e ordenar as linhas atualizadas por chave. Porque: deadlock entre lock de aplicação e lock de linha não é visto por nenhum dos detectores (o do banco e o da aplicação); veja o tratamento de deadlocks dentro do banco em [../banco-de-dados/13-locks-e-contencao-no-banco.md](../banco-de-dados/13-locks-e-contencao-no-banco.md).
16. **DEVERIA** preferir locks **com justiça** (acesso em ordem de chegada) para recursos em que a latência de cauda importa, aceitando a perda de vazão, e locks sem justiça onde a vazão importa e a espera é curta. Porque: lock injusto maximiza vazão (a thread que acaba de rodar reaproveita o lock quente) mas permite inanição; lock justo causa mais trocas de contexto e é mais suscetível a comboio.
17. **DEVERIA** aplicar envelhecimento ou cotas mínimas em qualquer fila com classes de prioridade em processo único. Porque: prioridade estrita sem envelhecimento garante inanição da classe mais baixa sob carga sustentada. (Justiça entre cargas em filas de mensagens fica em [../mensageria-e-processamento-assincrono/](../mensageria-e-processamento-assincrono/).)
18. **DEVERIA** usar herança de prioridade (ou teto de prioridade) em todo lock compartilhado entre atividades de prioridades diferentes, quando o ambiente de execução tiver prioridades de preempção. Porque: sem isso, atividades médias seguram indefinidamente a de baixa, que segura o lock exigido pela de alta (inversão não controlada). Em ambiente sem prioridades de preempção, a regra equivalente é não misturar classes de prioridade no mesmo lock: isole por pool.
19. **DEVERIA** reduzir a contenção de locks muito disputados (dividir em fatias por chave, usar contadores por thread somados sob demanda, estruturas sem bloqueio) em vez de aumentar o número de threads. Porque: comboio de locks e cascatas de contexto pioram com mais threads.
20. **DEVERIA** impor limite de tentativas e destino terminal (fila de mensagens mortas, estado de falha) em todo reprocessamento automático local. Porque: reprocessamento sem limite de uma unidade determinística de falha é livelock que ocupa capacidade para sempre. (Detalhes de recuo e jitter entre serviços ficam em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/).)
21. **DEVERIA** conectar um **watchdog de progresso** (contador de itens concluídos por janela, não apenas "processo vivo") a toda tarefa de longa duração e ação de recuperação definida (reiniciar worker, derrubar instância, escalar alarme). Porque: deadlock e livelock são invisíveis para verificação de saúde que só confere se o processo responde ou usa memória.
22. **DEVERIA** capturar, em caso de suspeita de travamento, um despejo de pilhas de todas as threads e o estado de pools e filas antes de reiniciar. Porque: reiniciar apaga a única evidência do ciclo. (Interpretação de despejos e ferramentas: [./15-diagnostico-de-problemas-de-concorrencia.md](./15-diagnostico-de-problemas-de-concorrencia.md).)
23. **EVITAR** adquirir todos os locks de uma vez por meio de um lock global de "pré-aquisição" como solução geral. Porque: exige conhecer todos os locks de antemão (quebra encapsulamento) e serializa o sistema. Use apenas em fluxos pequenos e fechados.
24. **EVITAR** "resolver" deadlock removendo um lock sem análise. Porque: em estudo de bugs reais, a correção mais comum (cerca de 61%) foi fazer uma thread desistir de um recurso, e os próprios mantenedores reconheceram que isso pode introduzir condição de corrida nova. Reanalise a invariante protegida.
25. **EVITAR** depender de convenção oral para ordem de locks. Porque: ordem é convenção e qualquer descuido a quebra; torne-a verificável (níveis numéricos no tipo do lock, verificador em tempo de teste que registra a ordem observada e falha ao ver inversão).
26. **EVITAR** esperar ocupado (busca contínua sem recuo) por um lock ou condição. Porque: gasta CPU que o detentor precisa para liberar o recurso e pode virar livelock sob carga.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Uma operação precisa de dois ou mais locks e todos são conhecidos no projeto | Ordem global total, documentada e verificada em teste | Ordem parcial por camadas (nível de lock) com verificação de nível ao adquirir |
| Função recebe dois recursos do mesmo tipo | Ordenar por chave estável; tratar igualdade | Tentativa com prazo e recuo aleatório |
| Não é possível seguir a ordem (módulos independentes) | Aquisição com tentativa e prazo, soltar tudo, recuo aleatório, limite de tentativas | Reestruturar para dono único do estado (mensagens para um dono, veja [./04-modelos-de-concorrencia.md](./04-modelos-de-concorrencia.md)) |
| Callback ou código externo precisa rodar durante a operação | Chamada aberta: copiar estado sob lock, soltar, chamar | Se não puder soltar, documentar que o callback não pode travar nem chamar de volta, e proibir por verificação |
| Tarefa de pool precisa do resultado de subtarefa | Pool distinto para a subtarefa, ou compor sem esperar (encadear continuação) | Executar a subtarefa na própria thread (em linha) |
| Código síncrono precisa chamar código assíncrono | Tornar o chamador assíncrono até o ponto de entrada | Ponte síncrona só em ponto de entrada sem contexto serializado, com prazo |
| Unidade de trabalho precisa de mais de uma conexão de pool | Reestruturar para uma conexão por vez | Limitar a concorrência de entrada `T` e reservar pool dedicado com pelo menos `T × (C − 1) + 1` conexões, sendo `C` o número de conexões simultâneas por unidade ([05](./05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md)) |
| Locks com atividades de prioridades diferentes e prioridade de preempção disponível | Herança ou teto de prioridade | Pools isolados por classe e nenhum lock compartilhado entre classes |
| Latência de cauda limitada é requisito | Lock/fila justa, envelhecimento | Lock injusto + prazo + observação de cauda |
| Lock com contenção alta (comboio) | Fatiar por chave, estrutura sem bloqueio, reduzir seção crítica | Reduzir paralelismo na região (fila única com um consumidor) |
| Deadlock raro, custo baixo, impossível provar ausência | Prazo em toda espera + detecção + reinício controlado | Prevenção estrutural (ordem, hierarquia) |
| Ambiente fechado com demanda máxima conhecida por tarefa | Avaliar escalonamento que evita deadlock | Prevenção e detecção (evitação clássica é pouco usada em uso geral) |
| Falha determinística de uma unidade de trabalho em reprocessamento | Limite de tentativas + fila de falhas + alerta | Descartar com registro |

> Nota (posição minoritária): parte da literatura de sistemas operacionais trata "detectar e recuperar" como estratégia de primeira classe e aceita deadlocks ocasionais quando raros e baratos (reiniciar resolve). A posição dominante em código de aplicação, adotada aqui, é prevenir estruturalmente o que for previsível (ordem, hierarquia de pools, prazos) e usar detecção e recuperação como rede de segurança, porque o reinício de um serviço com estado em memória raramente é barato.

> Nota (posição minoritária): alguns autores recomendam eliminar locks por completo (algoritmos sem bloqueio ou passagem de mensagens) como forma de quebrar a exclusão mútua. É válido, mas não remove livelock (laços de repetição em operação atômica competem entre si) nem starvation; o raciocínio de progresso continua necessário (veja [./09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md](./09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md)).

## Checklist

**Ao planejar**

- [ ] Listei todos os recursos finitos que uma atividade pode reter enquanto espera por outro (locks, pools de threads, pools de conexões, locks de linha, slots de concorrência, chamadas remotas síncronas).
- [ ] Desenhei o grafo de dependência entre componentes e confirmei que não há ciclo de chamadas entre módulos que travam.
- [ ] Defini ordem global (ou níveis) de locks e onde ela está registrada.
- [ ] Defini pool por nível de dependência e confirmei que nível inferior não espera nível superior.
- [ ] Decidi, para cada recurso retido em espera, o prazo máximo e o comportamento ao expirar.
- [ ] Decidi política de justiça por recurso (justo, injusto, com envelhecimento) conforme a necessidade de latência de cauda.
- [ ] Decidi política de retentativa local: limite, recuo aleatório, destino terminal.
- [ ] Defini watchdog de progresso e ação de recuperação, e o que se captura antes do reinício.

**Ao revisar**

- [ ] Nenhum código chama callback, método sobrescritível ou outro módulo com lock retido.
- [ ] Nenhuma aquisição de segundo lock na ordem oposta à global; funções com dois recursos do mesmo tipo ordenam por chave.
- [ ] Nenhuma espera bloqueante sem prazo (lock, resultado, conexão, chamada remota).
- [ ] Nenhuma tarefa espera, de forma bloqueante, subtarefa submetida ao mesmo pool/executor.
- [ ] Nenhum bloqueio síncrono sobre resultado assíncrono em contexto de thread única ou serializado.
- [ ] Nenhum lock de thread retido através de suspensão assíncrona.
- [ ] Cada unidade de trabalho segura no máximo uma conexão de pool por vez; se segurar `C` > 1, a concorrência de entrada `T` é limitada e o pool tem pelo menos `T × (C − 1) + 1` conexões. A espera por conexão tem prazo.
- [ ] Ao falhar em try-lock, tudo é liberado, há recuo aleatório e limite de tentativas.
- [ ] Reprocessamento tem limite de tentativas e destino terminal.
- [ ] Locks compartilhados entre prioridades diferentes têm herança/teto, ou as classes estão isoladas.
- [ ] Há teste que força a ordem inversa (ou verificador de ordem em tempo de teste) para os caminhos com mais de um lock.
- [ ] Métrica de progresso (itens concluídos por janela), de threads bloqueadas, de espera por lock e de ocupação de pools está exposta e com alarme.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Requisições penduradas, CPU baixa, pools 100% ocupados, nenhum erro no log | Despejo de pilhas: procurar threads esperando umas pelas outras ou esperando resultado de subtarefa do mesmo pool; separar pools e colocar prazos |
| Dois métodos que travam `a` e depois `b`, chamados com argumentos trocados | Ordenar por chave estável antes de travar |
| `lock(A) { chamar(callback) }` em que o callback pode travar | Chamada aberta: copiar, soltar, chamar |
| Tarefa do pool submete subtarefa ao mesmo pool e espera o resultado | Pool distinto para a subtarefa, ou composição sem espera, ou execução em linha |
| Método síncrono que espera `resultado.aguardar()` de método assíncrono dentro de contexto serializado, travando só em ambiente de produção (em console de teste funciona) | Assíncrono até o fim; ponte síncrona só em ponto de entrada sem contexto, com prazo |
| Lock de thread mantido através de `await` ou suspensão | Primitiva de exclusão assíncrona; não segurar lock entre suspensões |
| Transação segura conexão A e pede conexão B do mesmo pool para uma subtarefa | Reestruturar para uma conexão por unidade de trabalho; aumentar o pool só resolve com concorrência de entrada `T` limitada e pool de pelo menos `T × (C − 1) + 1`; sem limite de entrada, só adia |
| Chamada A → B → A com pool limitado em cada serviço | Remover o ciclo, ou pools e prazos decrescentes por nível, ou torná-la assíncrona |
| Duas threads usando try-lock + soltar + repetir em sincronia; CPU alta, nenhum progresso | Recuo aleatório com crescimento exponencial e limite de tentativas; ou ordem global |
| Mensagem/tarefa devolvida para a fila indefinidamente, CPU alta, nenhum item concluído | Limite de tentativas, fila de falhas, alarme de reprocessamento acima do limite |
| Lock de leitura/escrita em que leitores renovam e o escritor espera sem fim | Política com justiça ou preferência de escritor com limite; ou trocar por cópia na escrita |
| Classe de baixa prioridade com latência crescente sob carga sustentada | Envelhecimento, cota mínima, pool separado |
| Tarefa de alta prioridade perde prazos enquanto uma de baixa segura o lock e as médias a preemptam | Herança/teto de prioridade; isolar classes |
| Vazão cai quando se aumenta o número de threads; troca de contexto alta; um lock sempre no topo da lista | Reduzir seção crítica, fatiar o lock, estrutura sem bloqueio, menos threads |
| "Corrigido" removendo um lock sem rever a invariante; falha reaparece como dado corrompido | Reabrir a análise: qual invariante o lock protegia; outra proteção ou outro desenho |
| Verificação de saúde só confere se o processo responde; instância travada continua no balanceador | Verificação baseada em progresso (itens concluídos na janela) + reinício automático |
| Reinício imediato ao primeiro travamento, sem coleta de evidência | Capturar pilhas e estado de pools antes de reiniciar |
| Lock global de pré-aquisição para todas as operações | Ordem total ou parcial por nível; pré-aquisição só em fluxos pequenos e fechados |

## Exemplo agnóstico

**1. Ordem global por chave estável (transferência entre duas contas).**

```
funcao transferir(origem, destino, valor):
    se origem.id == destino.id:
        erro("origem e destino iguais")
    primeiro, segundo = ordenar_por_id(origem, destino)   // ordem total por id
    com_lock(primeiro.lock):
        com_lock(segundo.lock):
            se origem.saldo < valor: erro("saldo insuficiente")
            origem.saldo  -= valor
            destino.saldo += valor
```

Duas chamadas concorrentes `transferir(A,B)` e `transferir(B,A)` travam na mesma ordem (A antes de B): não há ciclo.

**2. Tentativa com prazo e recuo aleatório (quando a ordem global é impossível).**

```
funcao com_dois_locks(l1, l2, corpo, max_tentativas, prazo_total):
    inicio = relogio_monotonico()
    // resto(...) = prazo_total menos o decorrido, nunca negativo
    para tentativa em 1..max_tentativas:
        se resto(prazo_total, inicio) == 0: sair do laço
        se l1.tentar(prazo = resto(prazo_total, inicio)):       // não espera para sempre
            se l2.tentar(prazo = min(curto, resto(prazo_total, inicio))):
                tentar: corpo()
                finalmente: l2.soltar(); l1.soltar()
                retornar OK
            l1.soltar()                                         // solta TUDO antes de retentar
        // recuo nas duas falhas: quebra a simetria (anti-livelock)
        dormir(min(aleatorio(0, base * 2^tentativa), resto(prazo_total, inicio)))
    erro("não obteve os dois locks no prazo")                   // falha visível, nunca espera infinita
```

**3. Deadlock por esgotamento de pool e a correção por hierarquia.**

```
// ERRADO: pool P com 4 threads; cada tarefa pai espera uma subtarefa do mesmo pool
tarefa_pai():
    sub = P.submeter(tarefa_filha)
    retornar sub.esperar()            // 4 pais ocupam as 4 threads; nenhuma filha roda

// CERTO 1: pools por nível
P_pai.submeter(tarefa_pai)            // tarefa_pai usa P_filha para as filhas
tarefa_pai():
    sub = P_filha.submeter(tarefa_filha)
    retornar sub.esperar(prazo = 2s)  // pai espera, filha sempre tem thread própria

// CERTO 2: sem espera bloqueante
tarefa_pai():
    P.submeter(tarefa_filha).entao(continuacao_do_pai)   // nenhuma thread fica retida
```

**4. Espera por resultado assíncrono em contexto de thread única.**

```
// ERRADO: roda no contexto serializado (só uma continuação por vez)
funcao tratar_requisicao():
    t = buscar_dado_assincrono()      // a continuação de buscar_dado precisa do contexto
    retornar t.esperar_bloqueando()   // contexto ocupado esperando => continuação nunca roda

// CERTO
assincrona funcao tratar_requisicao():
    retornar aguardar buscar_dado_assincrono()   // libera o contexto enquanto espera
```

**5. Recuperação em produção (esboço de watchdog de progresso).**

```
a cada 10s:
    concluidos = contador_de_itens_concluidos.ler_e_zerar()
    pendentes  = fila.tamanho()
    se pendentes > 0 e concluidos == 0 por 3 janelas consecutivas:
        capturar_pilhas_de_todas_as_threads()
        registrar_estado_de_pools_e_locks()
        alarme("sem progresso")
        iniciar_desligamento_controlado()   // o orquestrador sobe nova instância
```

## Referências

**Livros**

- Remzi H. Arpaci-Dusseau e Andrea C. Arpaci-Dusseau, *Operating Systems: Three Easy Pieces*, capítulo 32 (Common Concurrency Problems), seção 32.3 (Deadlock Bugs) — https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf (página do livro: https://pages.cs.wisc.edu/~remzi/OSTEP/) — embasa: as quatro condições de Coffman, ordenação total e parcial de locks, ordenação por endereço, aquisição de tudo de uma vez, try-lock com recuo e o risco de livelock, evitação por escalonamento, detecção e recuperação, exemplo de encapsulamento que esconde deadlock.
- Silberschatz, Galvin e Gagne, *Operating System Concepts*, capítulo sobre deadlocks (não aberto: citado por conhecimento consolidado) — embasa: grafo de alocação de recursos e de espera, evitação e algoritmo do banqueiro, detecção e recuperação. A regra é confirmada pela fonte aberta do OSTEP acima.

**Artigos/papers**

- Shan Lu, Soyeon Park, Eunsoo Seo e Yuanyuan Zhou, *Learning from Mistakes: A Comprehensive Study on Real World Concurrency Bug Characteristics* (ASPLOS 2008) — https://www.cs.columbia.edu/~junfeng/08fa-e6998/sched/readings/concurrency-bugs.pdf — embasa: 31 deadlocks em 105 bugs de aplicações reais, 97% envolvem no máximo dois recursos e duas threads, 22% por uma thread adquirir recurso que ela mesma detém, correção mais comum (19 de 31) é uma thread desistir de adquirir um recurso e pode introduzir bug novo.
- Lui Sha, Ragunathan Rajkumar e John P. Lehoczky, *Priority Inheritance Protocols: An Approach to Real-Time Synchronization* (IEEE Transactions on Computers, 1990) — https://www.math.unipd.it/~tullio/RTS/2009/SRL-1990.pdf — embasa: definição de inversão de prioridade não controlada, herança básica de prioridade, protocolo de teto de prioridade (bloqueio limitado a uma seção crítica, prevenção de deadlock).
- Stephen Cleary, *Async/Await - Best Practices in Asynchronous Programming* (MSDN Magazine, março de 2013) — https://learn.microsoft.com/archive/msdn-magazine/2013/march/async-await-best-practices-in-asynchronous-programming — embasa: deadlock por bloqueio síncrono em resultado assíncrono em contexto que permite uma única execução por vez, "assíncrono até o fim", contexto de execução independente por método, ausência do problema em contexto de pool, e a mitigação por continuação sem contexto. Também confirma que código assíncrono ainda precisa proteger estado compartilhado, com exclusão assíncrona.
- E. G. Coffman, M. J. Elphick e A. Shoshani, *System Deadlocks* (Computing Surveys, 1971) — não aberto: as quatro condições chegam por intermédio do capítulo do OSTEP acima, que as cita como [C+71].

**Blogs**

- Stephen Cleary, *Don't Block on Async Code* (2012) — não aberto (a página original devolveu acesso negado); o mesmo conteúdo foi lido no artigo da MSDN Magazine acima.

**Sites/guias de referência**

- Relato de Mike Jones sobre o Mars Pathfinder (cópia em material de curso da UNC): *What really happened on Mars?* — https://www.cs.unc.edu/~anderson/teach/comp790/papers/mars_pathfinder_long_version.html — embasa: caso real de inversão de prioridade (tarefa de alta prioridade esperando mutex retido por tarefa de baixa preemptada por médias), reinício por verificação de prazo, correção por herança de prioridade e a lição de testar o recurso de rastreamento em produção.
- Wikipedia, *Lock convoy* — https://en.wikipedia.org/wiki/Lock_convoy — embasa: definição de comboio (disputa repetida por mesmo lock entre threads de mesma prioridade, perda de fatia, ausência de deadlock), onde aparece e mitigações (sem bloqueio, ajuste de prioridades).
- Wikipedia, *Starvation (computer science)* — https://en.wikipedia.org/wiki/Starvation_(computer_science) — embasa: causas (agendamento por prioridade, exclusão mútua injusta), envelhecimento e cotas mínimas, relação entre starvation e deadlock.
