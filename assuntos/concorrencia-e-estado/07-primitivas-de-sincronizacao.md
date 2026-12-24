---
assunto: concorrencia-e-estado
topico: primitivas-de-sincronizacao
resumo: "Catálogo e critério de uso das primitivas de exclusão e coordenação em memória (mutex, lock reentrante, leitura/escrita, semáforo, variável de condição, barreira, latch, init única) e a disciplina de granularidade e escopo do lock."
quando_ler: "ao proteger estado compartilhado em memória com locks, ao escolher entre mutex, semáforo, lock de leitura/escrita ou variável de condição, ao esperar uma condição entre threads ou ao decidir o que pode rodar com lock retido"
relacionados: [concorrencia-e-estado/01-fundamentos-de-concorrencia-e-estado-compartilhado, concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/03-modelo-de-memoria-e-visibilidade, concorrencia-e-estado/06-programacao-assincrona-e-concorrencia-estruturada, concorrencia-e-estado/08-deadlock-livelock-e-starvation, concorrencia-e-estado/09-operacoes-atomicas-e-algoritmos-sem-bloqueio, concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, banco-de-dados/13-locks-e-contencao-no-banco]
---
# Primitivas de sincronização

Escopo: primitivas de exclusão e coordenação **dentro de um processo**. Fora deste tópico: deadlock e demais falhas de progresso ([08](./08-deadlock-livelock-e-starvation.md)), operações atômicas e estruturas sem bloqueio ([09](./09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md)), locks distribuídos entre processos ([12](./12-locks-distribuidos-leases-e-fencing-tokens.md)) e locks de linha, tabela e contenção no banco ([banco-de-dados/13](../banco-de-dados/13-locks-e-contencao-no-banco.md)).

## Conceitos

**Problema que as primitivas resolvem.** Duas necessidades distintas, que não devem ser confundidas:

- **Exclusão mútua**: no máximo uma thread executa a seção crítica sobre um conjunto de estado. Resolve a condição de corrida ([02](./02-condicoes-de-corrida.md)) e, como efeito colateral exigido, estabelece visibilidade e ordenação entre quem libera e quem adquire o lock ([03](./03-modelo-de-memoria-e-visibilidade.md)).
- **Coordenação (espera por condição)**: uma thread precisa esperar até que o estado compartilhado satisfaça um predicado, ou que outra thread termine algo. Exclusão sozinha não resolve; girar em laço consultando o estado desperdiça CPU, e dormir por tempo fixo é lento ou impreciso.

**Catálogo.**

| Primitiva | O que garante | Pergunta que responde |
|---|---|---|
| Mutex (lock de exclusão) | 1 dono por vez; só o dono libera | "Quem pode mexer neste estado agora?" |
| Lock reentrante | Mutex que a mesma thread pode readquirir; contador de aquisições | "A mesma thread pode entrar de novo sem travar a si mesma?" |
| Lock de leitura e escrita | N leitores simultâneos **ou** 1 escritor | "Leituras longas e frequentes bloqueiam-se sem necessidade?" |
| Semáforo contador | Contador de permissões, nunca abaixo de zero; sem noção de dono | "Quantos participantes podem usar este recurso limitado ao mesmo tempo?" |
| Semáforo binário | Contador 0/1; qualquer thread pode liberar | "Como sinalizar de uma thread para outra (não é exclusão)?" |
| Monitor | Mutex + estado protegido + variáveis de condição, encapsulados no mesmo objeto | "Como estruturar estado e espera por condição juntos?" |
| Variável de condição | Fila de espera atrelada a um mutex; espera libera o mutex atomicamente | "Como dormir até o predicado ficar verdadeiro?" |
| Evento / latch de uso único | Flag que, uma vez ligada, libera todos os esperadores (presentes e futuros) | "Como esperar que algo aconteça uma vez?" |
| Contador de espera (count-down latch) | Libera esperadores quando o contador chega a zero; não reutilizável | "Como esperar N tarefas terminarem?" |
| Barreira | N threads esperam umas pelas outras; liberadas juntas; reutilizável por fase | "Como sincronizar fases de um trabalho paralelo?" |
| Inicialização única (once) | A rotina roda exatamente uma vez; as demais esperam o fim | "Como inicializar preguiçosamente sem corrida?" |

**Monitor e semântica de sinal.** Um monitor agrupa o lock, o estado e as condições. Existem duas semânticas de `signal`: na de **handoff** (estilo Hoare) a thread despertada roda imediatamente e o predicado vale ao retomar; na de **dica** (a usada por praticamente todas as implementações reais) o sinal apenas acorda a thread, que precisa readquirir o lock, e outra thread pode ter alterado o estado antes disso. Consequência prática: um sinal é uma **dica de que o estado pode ter mudado**, nunca uma garantia de que o predicado é verdadeiro.

**Despertar espúrio.** A thread pode retornar da espera sem que ninguém tenha sinalizado (detalhe de implementação da plataforma), ou ser acordada por um sinal cujo predicado outra thread já consumiu. Ambos são cobertos pela mesma regra: esperar sempre dentro de um laço que retesta o predicado.

**Sinal perdido.** Sinalizar quando ninguém espera não deixa rastro: a variável de condição não guarda o sinal. Se a thread esperadora testar o predicado e dormir sem manter o mutex entre o teste e a espera, a outra thread pode alterar o estado e sinalizar nessa janela, e a esperadora dorme para sempre. A cura é estrutural: o **predicado vive no estado protegido pelo mesmo mutex da condição**, e o par "testar predicado + esperar" é atômico em relação a quem altera o estado, porque a espera libera o mutex atomicamente ao dormir. O semáforo não sofre sinal perdido porque o contador memoriza a liberação; a variável de condição sofre.

**Espera ocupada × bloqueio.** Espera ocupada (spin) mantém a thread na CPU consultando o lock; vale apenas se a seção crítica é muito curta, há mais de um núcleo e o dono está de fato executando. Bloqueio entrega a CPU ao escalonador e custa uma troca de contexto. Implementações boas misturam: giram um pouco e depois dormem. Em um núcleo só, girar nunca ajuda (o dono não roda enquanto a thread gira). Sob preempção, girar contra um dono descalonado desperdiça um quantum inteiro.

**Custo e justiça.** Um mutex moderno sem contenção custa dezenas de nanossegundos e não entra no núcleo do sistema; o custo relevante é a **contenção**, não o lock em si. Justiça (ordem de chegada) reduz variância e starvation, mas reduz vazão: permitir que uma thread recém-chegada "fure a fila" evita trocas de contexto e é o padrão em implementações focadas em desempenho. Nenhuma primitiva padrão garante FIFO a menos que documentado; não dependa de ordem de despertar.

**Reentrância.** Um lock reentrante deixa a thread dona readquirir o lock; só a última liberação o solta. Esconde dois defeitos: (1) invariante quebrada no meio de uma operação fica visível a um método chamado de dentro dela (que "já tem o lock" e portanto lê/escreve estado inconsistente sem alarme); (2) a espera por condição com lock readquirido várias vezes só libera o contador integral se a implementação o fizer, e laços de chamada recursiva ocultam o tamanho real da seção crítica.

**Seção crítica e escopo.** O lock protege **estado e invariantes**, não trechos de código. Tamanho da seção crítica é a variável de desempenho dominante (tempo de espera cresce de forma não linear com a ocupação do lock). Granularidade é um espectro: um lock para todo o subsistema (simples, sem deadlock entre locks, concorrência limitada) até um lock por elemento (mais concorrência, mais custo de aquisição, risco de deadlock por ordem de aquisição). A vazão tende a subir ao sair do fino extremo, atingir um ótimo e cair no grosso extremo; o ótimo se acha medindo.

**Locks e código assíncrono.** Em modelo cooperativo (tarefas em um laço de eventos), as primitivas equivalentes são específicas do modelo e **não são seguras entre threads do sistema**. Uma suspensão (ponto de `await`) com lock retido mantém o lock enquanto a tarefa está parada; qualquer tarefa que precise dele fica bloqueada pelo tempo da E/S. Um lock de thread retido através de um ponto de suspensão pode travar o laço inteiro se a continuação precisar rodar na mesma thread. Ver [06](./06-programacao-assincrona-e-concorrencia-estruturada.md).

## Regras

1. **DEVE** proteger todo estado mutável compartilhado com **um lock identificado**, usado em **toda** leitura e escrita desse estado, inclusive leituras. Porque: leitura sem o lock vê estado inconsistente ou obsoleto e quebra a garantia de visibilidade.
2. **DEVE** usar um mesmo lock para todas as variáveis que participam da mesma invariante. Porque: dois locks diferentes não impedem que outra thread observe a invariante quebrada entre as duas atualizações.
3. **DEVE** documentar, junto da declaração do estado, qual lock o protege ("guardado por X") e, em cada função que exige o lock retido, a pré-condição "chamar com X retido". Porque: a relação lock-estado não aparece no código e o revisor não consegue verificá-la sem a anotação.
4. **DEVE** liberar o lock em todos os caminhos de saída (construção de escopo/`finally`/finalizador de bloco), incluindo exceção e retorno antecipado. Porque: lock vazado trava o sistema de modo difícil de diagnosticar.
5. **DEVE** esperar uma condição **sempre dentro de um laço** que retesta o predicado (`while not predicado: esperar`), nunca com `if`. Porque: a semântica de dica e o despertar espúrio fazem o predicado poder estar falso ao retomar.
6. **DEVE** manter o predicado em estado protegido pelo mesmo mutex da variável de condição, e alterar esse estado com o mutex retido antes de sinalizar. Porque: sem isso o sinal pode ser perdido na janela entre o teste e a espera.
7. **DEVE** chamar sinalização e espera com o mutex retido (a espera exige isso por semântica; sinalizar com o lock retido é a forma simples e correta). Porque: sinalizar fora do lock é válido só em casos particulares e reabre janelas de corrida.
8. **DEVE** usar `broadcast` (acordar todos) quando uma mudança de estado pode satisfazer vários esperadores com predicados diferentes, ou quando um mesmo estado atende condições distintas. Porque: `signal` único pode acordar a thread errada e deixar a certa dormindo ("condição de cobertura").
9. **DEVE** usar variáveis de condição **separadas por predicado** quando há classes distintas de esperadores (ex.: "não cheio" e "não vazio" em um buffer limitado). Porque: um sinal sobre condição compartilhada pode acordar o tipo errado, que volta a dormir, e o sinal se perde.
10. **DEVE** manter a seção crítica restrita ao acesso ao estado protegido: copiar o que precisa sob o lock, soltar, e então processar. Porque: o tempo de espera cresce de forma não linear com o tempo de retenção.
11. **DEVE NÃO** realizar E/S (rede, disco, console, serialização lenta, logs síncronos) nem dormir com lock retido; espera por condição é a exceção, porque libera o lock. Porque: a latência externa passa a ser a latência de todas as threads que precisam do lock e abre caminho para deadlock se a E/S depender de outra thread.
12. **DEVE NÃO** chamar código desconhecido com lock retido (callbacks, ouvintes, métodos sobrescrevíveis, funções passadas pelo chamador); fazer **chamada aberta**: sob o lock decidir e copiar, soltar, então chamar. Porque: o código externo pode adquirir outros locks (deadlock), bloquear por tempo ilimitado, ou reentrar e ver invariante quebrada.
13. **DEVE** usar semáforo contador para limitar concorrência sobre recurso de capacidade fixa (conexões, slots, tarefas simultâneas) e semáforo com variante limitada (erro em liberação acima do inicial) quando disponível. Porque: o contador expressa capacidade, e a variante limitada detecta liberação sem aquisição.
14. **DEVERIA** preferir mutex a semáforo binário para exclusão. Porque: o mutex tem dono (só o dono libera, ferramentas detectam uso errado) e o semáforo binário permite que qualquer thread libere, o que mascara bugs.
15. **DEVERIA** começar com **um lock grosso por objeto/subsistema** (padrão monitor), medir a contenção e só então refinar. Porque: lock fino adiciona custo por operação e risco de deadlock; otimização sem medição é especulação.
16. **DEVERIA** reduzir contenção, nesta ordem: reduzir tempo de retenção, dividir o lock por estado independente (lock splitting), fracionar por partição de chave (lock striping), e só então considerar estruturas concorrentes prontas ou sem bloqueio ([10](./10-confinamento-imutabilidade-e-estruturas-concorrentes.md), [09](./09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md)). Porque: a primeira ação é a mais barata e menos arriscada.
17. **DEVERIA** usar lock de leitura e escrita apenas quando: leituras muito mais frequentes que escritas, seção de leitura longa o bastante para o custo do lock pesar mais que a sincronização do próprio lock, e medição confirmar ganho. Porque: o lock de leitura/escrita é mais caro que um mutex simples e em seções curtas costuma ser mais lento que ele.
18. **DEVERIA** quando houver estado raramente alterado, trocar o lock de leitura por **cópia imutável substituída** (leitura sem lock; escrita copia e publica) ([10](./10-confinamento-imutabilidade-e-estruturas-concorrentes.md)). Porque: elimina a contenção de leitura por completo.
19. **DEVERIA** adquirir múltiplos locks sempre na mesma ordem global e tentar com limite de tempo quando a ordem não for conhecível. Porque: ordem fixa impede ciclo de espera (detalhes em [08](./08-deadlock-livelock-e-starvation.md)).
20. **DEVERIA** usar um objeto de lock privado e interno em vez do próprio objeto exposto. Porque: lock visível ao cliente permite que terceiros o adquiram e criem contenção ou deadlock que o autor da classe não controla.
21. **DEVERIA** usar o mecanismo de inicialização única da plataforma para inicialização preguiçosa, não a verificação dupla manual. Porque: a verificação dupla sem barreira de memória correta publica objeto parcialmente construído ([03](./03-modelo-de-memoria-e-visibilidade.md)).
22. **EVITAR** lock reentrante por padrão. Porque: esconde a invariante quebrada visível a chamadas internas e o desenho de "quem adquire o lock" fica frouxo; usar apenas quando a recursão sobre o mesmo objeto é inevitável.
23. **EVITAR** upgrade de leitura para escrita (segurar leitura e pedir escrita): em implementações usuais trava para sempre. Liberar a leitura, adquirir a escrita, **retestar** o estado; o downgrade (escrita → leitura) costuma ser suportado.
24. **EVITAR** confiar em ordem de despertar, justiça ou FIFO que a primitiva não documenta. Porque: a ordem varia entre implementações e versões.
25. **EVITAR** reusar uma barreira ou latch de uso único após quebra por erro ou tempo esgotado sem reiniciá-lo explicitamente. Porque: esperadores recebem erro de barreira quebrada e o resto do grupo trava ou falha em cascata.
26. **EVITAR** reter lock de thread através de ponto de suspensão em código cooperativo. Porque: o lock fica preso por toda a E/S e outra tarefa na mesma thread pode esperar por ele e travar o laço.
27. **DEVERIA** dispensar o lock em trecho **sem** ponto de suspensão acessado por tarefas da mesma thread, e usar o lock cooperativo (próprio do modelo) só quando a invariante atravessa uma suspensão, com seção curta e prazo. Porque: sem suspensão no meio, o trecho já é atômico entre essas tarefas; com suspensão, outra tarefa pode intercalar e ver a invariante quebrada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Várias threads mexem em estado compartilhado, seção curta | Mutex, um lock por objeto (monitor) | Se o estado é só um contador/flag, ver [09](./09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md) |
| Precisa esperar predicado sobre estado compartilhado | Variável de condição + mutex + laço `while` | Se é "esperar um evento único", usar evento/latch; se é "esperar N tarefas", contador de espera |
| Limitar N usos simultâneos de recurso | Semáforo contador (limitado) | Se N = 1 e é exclusão, usar mutex |
| Sinalizar de uma thread para outra sem estado compartilhado | Semáforo (contador memoriza) ou evento | Variável de condição exige predicado em estado protegido |
| Leituras ≫ escritas e seção de leitura longa e medida | Lock de leitura/escrita (ou cópia imutável publicada) | Seção curta ou escritas frequentes: mutex simples |
| Estado quase imutável, atualização rara | Troca atômica de referência para cópia imutável | Atualização frequente: lock ou estrutura concorrente |
| Contenção medida em um lock grosso | Reduzir tempo de retenção; depois dividir/fracionar o lock | Sem medição de contenção: manter o lock grosso |
| Mapa/coleção com chaves independentes sob contenção | Fracionar por hash da chave (stripes) ou usar estrutura concorrente pronta | Operação que toca várias chaves: ordem fixa de aquisição, ou lock grosso |
| Fases de trabalho paralelo exigem todos juntos | Barreira reutilizável | Só uma etapa final: contador de espera |
| Recursão sobre o mesmo objeto é inevitável | Lock reentrante, documentando a invariante entre as chamadas | Reestruturar: método público adquire o lock e chama versão interna "sem lock" |
| Seção crítica muito curta, vários núcleos, dono rodando | Spin curto, depois bloqueio (híbrido) | Sob dúvida, bloquear: usar o mutex da plataforma |
| Precisa chamar código externo ou fazer E/S | Copiar estado sob o lock, soltar, depois chamar/E/S | Se o resultado precisa ser atômico com o estado, redesenhar (transação, versionamento, controle otimista; ver [11](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md)) |
| Código assíncrono cooperativo | Primitivas do próprio modelo; sem suspensão dentro da seção crítica quando possível | Se a invariante atravessa suspensão, lock cooperativo mantendo a seção curta, com limite de tempo |
| Exclusão entre processos ou máquinas | Fora do escopo | Ver [12](./12-locks-distribuidos-leases-e-fencing-tokens.md) e [banco-de-dados/13](../banco-de-dados/13-locks-e-contencao-no-banco.md) |

> Nota (posição minoritária): parte das fontes recomenda **sinalizar depois de soltar o lock** para evitar que a thread despertada acorde e bloqueie imediatamente no lock ainda retido; a posição dominante (e a mais simples) é sinalizar com o lock retido, aceitando a possível troca de contexto extra. Otimização válida somente se o predicado já foi alterado sob o lock e as janelas de corrida foram analisadas. Outra divergência: guias de desempenho sugerem liberar o lock antes de notificar para reduzir a contenção, enquanto guias de correção preferem sinalizar retido; adote retido por padrão.

> Nota (posição minoritária): mutex com justiça estrita (FIFO) reduz starvation e variância de latência; a posição dominante em bibliotecas de desempenho é permitir "fura-fila" (não justo) por maior vazão. Escolha justo apenas quando a variação de latência ou a starvation for requisito observado.

## Checklist

**Ao planejar**

- [ ] Todo estado mutável compartilhado tem **um lock designado**, nomeado e documentado ("guardado por").
- [ ] Invariantes que envolvem mais de uma variável foram identificadas e cada grupo compartilha um lock.
- [ ] Necessidades de coordenação (esperar predicado, evento único, contagem, fases) foram separadas das de exclusão e mapeadas à primitiva certa.
- [ ] Granularidade inicial grossa (um lock por objeto) e critério de refino baseado em medição de contenção definidos.
- [ ] Lista de chamadas externas, callbacks e E/S do componente revisada: nenhuma ocorre dentro de seção crítica.
- [ ] Ordem global de aquisição definida quando mais de um lock pode ser retido.
- [ ] Limites de concorrência (semáforos) dimensionados e documentados (o que o número representa).
- [ ] Decisão sobre justiça e reentrância explícita, não herdada do padrão.

**Ao revisar**

- [ ] Toda espera de condição está em laço `while` que retesta o predicado; nenhum `if`.
- [ ] O predicado é alterado sob o mesmo mutex da variável de condição, antes do sinal; nada de flag fora do lock.
- [ ] Existe `broadcast` onde os esperadores têm predicados diferentes; variáveis de condição separadas por predicado.
- [ ] Toda aquisição tem liberação em todo caminho (incluindo exceção e retorno antecipado).
- [ ] Nenhuma E/S, `sleep`, chamada de rede, log síncrono ou callback desconhecido dentro de seção crítica.
- [ ] Nenhuma leitura de estado compartilhado fora do lock designado.
- [ ] Lock de leitura/escrita só onde houve medição; sem upgrade de leitura para escrita; escrita retesta estado.
- [ ] Semáforo usado para exclusão foi substituído por mutex; semáforo de capacidade é limitado.
- [ ] Lock reentrante justificado; invariante entre chamadas aninhadas documentada.
- [ ] Barreira/latch tratam erro e tempo esgotado (barreira quebrada).
- [ ] Em código assíncrono não há lock de thread retido através de ponto de suspensão.
- [ ] Teste de carga ou de estresse com intercalação adversa cobre os caminhos de espera e sinalização.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `if (!predicado) esperar()` em vez de `while` | Laço `while` que retesta o predicado após cada retorno |
| Consumidores "às vezes travam para sempre"; bug some com log extra | Sinal perdido: predicado fora do lock ou teste e espera não atômicos; mover predicado para estado protegido |
| Sinalizar sem alterar estado, ou alterar estado sem lock | Alterar o predicado sob o lock, depois sinalizar |
| Uma única variável de condição para "cheio" e "vazio" sem broadcast | Uma condição por predicado, ou `broadcast` |
| Flag booleana consultada em laço com `sleep` curto para "esperar" | Variável de condição, evento ou semáforo |
| Latência de endpoint cai todo-vez que um cliente é lento | Seção crítica contém E/S; copiar sob lock, soltar, depois enviar |
| Lock retido ao chamar ouvinte/callback/método sobrescrevível | Chamada aberta: copiar lista de ouvintes sob o lock, soltar, chamar |
| Lock global "para garantir" em todo o serviço; CPU ociosa, vazão plana | Medir contenção; dividir por estado independente; fracionar por chave |
| Dezenas de locks por objeto sem ordem documentada; deadlock raro em produção | Ordem global de aquisição ou voltar a granularidade grossa ([08](./08-deadlock-livelock-e-starvation.md)) |
| Lock de leitura/escrita em seção de leitura de microssegundos; ficou mais lento | Trocar por mutex simples ou cópia imutável publicada |
| Thread segura leitura e pede escrita; trava para sempre | Soltar leitura, adquirir escrita, retestar; ou adquirir escrita desde o início |
| Métodos públicos chamam uns aos outros e dependem de reentrância | Método público adquire o lock e chama versão interna que assume o lock retido |
| Semáforo binário usado como mutex; liberação por outra thread | Mutex com dono |
| `sleep` dentro de seção crítica para "dar tempo" | Espera por condição com tempo limite (libera o lock) |
| Verificação dupla de inicialização com campo comum | Mecanismo de inicialização única da plataforma, ou campo com semântica de publicação segura |
| Lock de thread retido em `await` em código assíncrono | Lock cooperativo do modelo; encurtar a seção; mover a E/S para fora |
| Variável de lock exposta ou o próprio objeto público usado como lock | Objeto de lock privado |
| Pergunta "qual lock protege isto?" sem resposta no código | Anotação "guardado por X" e pré-condição "chamar com X retido" |
| Código depende de ordem de despertar (FIFO) sem garantia documentada | Remover a dependência ou usar fila explícita |

## Exemplo agnóstico

Buffer limitado com monitor (um mutex, duas condições, predicado em estado protegido, laço de reteste, E/S fora do lock):

```text
classe BufferLimitado:
    mutex     m
    cond      naoCheio, naoVazio        # uma condição por predicado
    lista     itens                     # guardado por m
    inteiro   capacidade                # imutável, não precisa de lock

    produzir(x):
        adquirir(m)                     # liberado pela saída do bloco, mesmo com exceção
        enquanto tamanho(itens) == capacidade:
            esperar(naoCheio, m)        # libera m ao dormir, readquire ao voltar
        anexar(itens, x)
        sinalizar(naoVazio)             # estado já mudou; sinal com m retido
        liberar(m)

    consumir():
        adquirir(m)
        enquanto vazio(itens):          # while, nunca if: despertar espúrio e dica
            esperar(naoVazio, m)
        x = remover_primeiro(itens)
        sinalizar(naoCheio)
        liberar(m)
        retornar x                      # trabalho com x acontece fora do lock
```

Chamada aberta (código externo fora do lock):

```text
classe Publicador:
    mutex m
    lista ouvintes                      # guardado por m

    notificar(evento):
        adquirir(m)
        copia = copiar(ouvintes)        # cópia sob o lock
        liberar(m)
        para cada o em copia:           # código desconhecido, sem lock retido
            o.aoReceber(evento)
```

Lock de leitura/escrita com retestagem (sem upgrade):

```text
ler_ou_carregar(chave):
    adquirir_leitura(rw)
    v = cache[chave]
    liberar_leitura(rw)
    se v existe: retornar v

    adquirir_escrita(rw)
    v = cache[chave]                    # retesta: outra thread pode ter carregado
    se v não existe:
        v = carregar_da_origem(chave)   # E/S sob lock de escrita: só se inevitável;
        cache[chave] = v                # senão carregar antes e inserir depois
    liberar_escrita(rw)
    retornar v
```

Fracionamento por chave (lock striping):

```text
N = 16 locks; lock_da(chave) = locks[hash(chave) mod N]
atualizar(chave, f): adquirir(lock_da(chave)); mapa[chave] = f(mapa[chave]); liberar(...)
# operação que toca duas chaves: adquirir os stripes em ordem crescente de índice
```

## Referências

**Livros**

- Arpaci-Dusseau, R.; Arpaci-Dusseau, A., *Operating Systems: Three Easy Pieces*, caps. 28 (Locks), 30 (Condition Variables) — https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks.pdf e https://pages.cs.wisc.edu/~remzi/OSTEP/threads-cv.pdf — embasa: critérios de avaliação de locks (exclusão, justiça, desempenho), spin × bloqueio, regra "sempre `while`", sinal como dica, despertar espúrio, sinal perdido, `signal`/`wait` com lock retido, condição de cobertura e `broadcast`.
- Downey, A. B., *The Little Book of Semaphores*, página do livro (texto completo gratuito, CC BY-NC-SA) — https://greenteapress.com/wp/semaphores/ — embasa: semáforo como ferramenta de padrões de sincronização (sinalização, exclusão, leitores-escritores, produtor-consumidor) e como contador que memoriza liberações.
- Goetz, B. et al., *Java Concurrency in Practice*, cap. 10 (Avoiding Liveness Hazards: chamadas abertas) e caps. de granularidade/lock splitting/striping (não aberto: citado por conhecimento consolidado) — embasa: chamar código estranho com lock retido e chamada aberta; confirmado por IBM (granularidade), CERT (bloqueio com lock) e MIT 6.031 (monitor, ordem de locks).

**Artigos/papers**

- SEI CERT, *LCK09-J: Do not perform operations that can block while holding a lock* — https://cmu-sei.github.io/secure-coding-standards/sei-cert-oracle-coding-standard-for-java/rules/locking-lck/lck09-j — embasa: não fazer E/S, `sleep` ou operação bloqueante com lock retido; dividir em passo sob lock e passo sem lock.
- MIT 6.031, *Reading 22: Locks and Synchronization* — https://web.mit.edu/6.031/www/fa20/classes/22-locks/ — embasa: padrão monitor, lock coarse × fine, ordem global de locks, "qual lock guarda qual variável" como argumento de segurança documentado, invariantes compartilhando lock.

**Blogs**

- Preshing, J., *Always Use a Lightweight Mutex* — https://preshing.com/20111124/always-use-a-lightweight-mutex/ — embasa: custo de mutex sem contenção (dezenas de ns, sem entrar no núcleo); o custo real é a contenção.

**Sites/guias de referência**

- Documentação da API de variáveis de condição (biblioteca padrão de concorrência de uma linguagem de uso geral), *Condition* — https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/Condition.html — embasa: esperar sempre em laço sobre o predicado, despertar espúrio permitido, espera libera o lock atomicamente e o readquire antes de retornar, lock retido na sinalização.
- Documentação da API de lock de leitura e escrita, *ReentrantReadWriteLock* — https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantReadWriteLock.html — embasa: sem upgrade leitura → escrita, downgrade permitido, modo justo × não justo e adiamento indefinido, quando o lock de leitura/escrita compensa (coleções grandes, mais leitores que escritores, operações caras).
- Documentação do módulo de threads de uma linguagem de script, *threading* — https://docs.python.org/3/library/threading.html — embasa: lock reentrante (só a última liberação solta), espera com predicado, semáforo limitado, barreira reutilizável e quebrada, evento, ausência de garantia de justiça/FIFO.
- Documentação das primitivas de sincronização de tarefas cooperativas, *asyncio synchronization primitives* — https://docs.python.org/3/library/asyncio-sync.html — embasa: primitivas cooperativas não são seguras entre threads do sistema, lock que cobre suspensão mantém o lock durante a E/S, `notify` com lock retido, despertar espúrio em condição.
- Documentação de objetos de lock com `tryLock`, tutorial de concorrência — https://docs.oracle.com/javase/tutorial/essential/concurrency/newlocks.html — embasa: aquisição com desistência (tentativa/tempo limite) para evitar reter um lock enquanto espera outro.
- IBM, *Lock granularity* — https://www.ibm.com/docs/ssw_aix_72/performance/lock_granularity.html — embasa: tradeoff grosso × fino, vazão com ótimo intermediário, reduzir o escopo do lock, nunca fazer E/S bloqueante com lock retido, liberar antes de sinalizar (posição minoritária).
