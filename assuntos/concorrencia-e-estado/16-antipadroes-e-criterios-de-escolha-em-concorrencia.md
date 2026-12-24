---
assunto: concorrencia-e-estado
topico: antipadroes-e-criterios-de-escolha-em-concorrencia
resumo: "Roteiro de decisão para escolher modelo de concorrência, proteção de estado e coordenação entre instâncias, mais catálogo de antipadrões e checklist de revisão de projeto."
quando_ler: "ao desenhar um serviço que mantém estado ou roda em várias threads/instâncias, ao revisar um projeto com locks, filas, pools ou jobs exclusivos, ou ao decidir se a concorrência vale o custo"
relacionados: [concorrencia-e-estado/01-fundamentos-de-concorrencia-e-estado-compartilhado, concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/04-modelos-de-concorrencia, concorrencia-e-estado/05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads, concorrencia-e-estado/06-programacao-assincrona-e-concorrencia-estruturada, concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/08-deadlock-livelock-e-starvation, concorrencia-e-estado/09-operacoes-atomicas-e-algoritmos-sem-bloqueio, concorrencia-e-estado/10-confinamento-imutabilidade-e-estruturas-concorrentes, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao, concorrencia-e-estado/14-maquinas-de-estado-explicitas, concorrencia-e-estado/15-diagnostico-de-problemas-de-concorrencia]
---
# Antipadrões e critérios de escolha em concorrência e estado

Este tópico é a síntese decisória do assunto. Cada técnica é detalhada no tópico próprio; aqui ficam a ordem de escolha, os antipadrões que mais geram incidente e a lista de verificação de revisão. Antipadrões de escalabilidade, de mensageria e de consistência distribuída pertencem a outros assuntos: ver [escalabilidade e performance](../escalabilidade-e-performance/), [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/) e [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/). O registro formal das decisões tomadas aqui pertence a [decisões e documentação](../decisoes-e-documentacao/).

## Conceitos

**Estado compartilhado mutável é a origem do problema.** Um programa está errado quando várias linhas de execução acessam a mesma variável mutável e ao menos uma escreve sem coordenação. Só existem três saídas: não compartilhar o estado, torná-lo imutável ou coordenar todo acesso. A ordem é de preferência: cada passo para baixo adiciona custo de raciocínio. Ver [fundamentos](./01-fundamentos-de-concorrencia-e-estado-compartilhado.md) e [confinamento e imutabilidade](./10-confinamento-imutabilidade-e-estruturas-concorrentes.md).

**Concorrência é meio, não objetivo.** Ela existe para melhorar desempenho: reduzir latência de uma unidade de trabalho, esconder latência de uma espera longa ou aumentar vazão. Se o sistema já atende o requisito sem ela, concorrência adicional é só risco. A maioria dos engenheiros não precisa escrever código com sincronização de baixo nível: pode obter concorrência usando componentes já paralelos (banco, broker, servidor de aplicação, runtime) e usando-os bem.

**Não determinismo.** Linhas de execução com memória compartilhada produzem muitas intercalações possíveis, e o programador "poda" as indesejadas com locks e disciplina. Alternativa defendida na literatura: partir de componentes determinísticos e compostos, e introduzir não determinismo explicitamente apenas onde é necessário (passagem de mensagens, filas, atores, fluxos). Isso fundamenta a ordem de preferência abaixo.

**Caminho quente e caminho frio.** Código que precisa rodar em paralelo para entregar a vazão (quente) é diferente do que roda raramente: inicialização, administração, desligamento (frio). A maior parte do código é fria. Paralelizar caminho frio é desperdício e perigoso, porque costuma ser a parte mais sujeita a erro.

**Escopo da coordenação.** Há três níveis de proteção, com custos e garantias diferentes:

1. Dentro de um processo: memória compartilhada, locks, atômicos, confinamento ([07](./07-primitivas-de-sincronizacao.md), [09](./09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md)).
2. Entre instâncias do mesmo serviço: escrita condicional no armazenamento, lock distribuído, líder, serialização por chave ([11](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md), [12](./12-locks-distribuidos-leases-e-fencing-tokens.md), [13](./13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md)).
3. Entre ciclos de vida de uma entidade: máquina de estado com transições válidas ([14](./14-maquinas-de-estado-explicitas.md)).

Um lock em memória não protege nada que outra instância possa tocar. Um lock distribuído sem cerca não protege correção.

**Lock para eficiência versus lock para correção.** Lock de eficiência evita trabalho duplicado: se falhar, o custo é um e-mail repetido ou uma recomputação. Lock de correção protege dados: se falhar, há corrupção ou inconsistência permanente. As exigências são diferentes. O primeiro pode ser aproximado e documentado como tal; o segundo exige consenso ou, preferivelmente, verificação no próprio recurso protegido (cerca monotônica ou escrita condicional).

## Regras

1. **DEVE** seguir a ordem de preferência para cada estado mutável: (1) não compartilhar (confinar a uma linha de execução, a um processo, a um ator ou a uma chave serializada); (2) tornar imutável, trocando a referência de forma atômica quando o valor muda; (3) coordenar com operação atômica ou lock. Porque: cada degrau adicional multiplica as intercalações que o revisor precisa raciocinar.
2. **DEVE** justificar por escrito qualquer concorrência nova com o ganho esperado (latência, vazão) e a medida que o comprova. Porque: concorrência sem requisito de desempenho só adiciona risco.
3. **DEVE** classificar cada região de código como caminho quente ou frio. Em caminho frio ou desconhecido, **DEVE** usar uma única trava grossa. Porque: o mais comum é o caminho "frio" estar sendo tratado como quente por intuição, e o refinamento deve ser guiado por medição.
4. **DEVE** proteger cada invariante com um único mecanismo, e todas as variáveis que participam da mesma invariante com o mesmo lock. Porque: sincronizar só parte do estado ou usar locks diferentes para a mesma invariante não protege nada.
5. **DEVE** documentar, para cada lock ou fila, quem é o dono (que dado protege), qual a ordem de aquisição relativa a outros locks e o tempo máximo de retenção esperado. Porque: lock sem dono documentado é a fonte de deadlock e de alterações que quebram a invariante.
6. **DEVE** tratar ações compostas (verificar e agir, ler-modificar-escrever) como uma só operação atômica, e não como duas chamadas individualmente seguras. Porque: o intervalo entre verificação e ação é a janela da condição de corrida ([02](./02-condicoes-de-corrida.md)).
7. **DEVE** manter todo lock fora de operações de E/S, chamadas remotas e código desconhecido (callbacks, pontos de extensão). Porque: reter lock durante espera externa converte lentidão alheia em bloqueio local.
8. **DEVE** limitar toda fila, pool e número de tentativas, e definir prazo (timeout) para toda espera e toda chamada remota. Porque: recurso ilimitado esconde sobrecarga até a falha total, e espera sem prazo vira thread presa para sempre.
9. **DEVE** usar, para exclusão entre instâncias, primeiro a coordenação no armazenamento de dados (escrita condicional por versão, restrição de unicidade, atualização atômica); lock distribuído só quando não houver recurso de dados onde verificar. Porque: o armazenamento já é o árbitro da verdade e já tem atomicidade; um lock externo é um segundo árbitro que pode discordar do primeiro.
10. **DEVE** exigir cerca (token monotônico verificado pelo recurso) quando um lock distribuído protege correção. Porque: pausas de processo, atrasos de rede e saltos de relógio fazem o dono de um lease acreditar que ainda o possui depois que expirou, e verificar a validade antes de escrever não fecha a janela.
11. **DEVE** modelar como máquina de estado explícita qualquer entidade com ciclo de vida (pedido, pagamento, tarefa), com transições válidas aplicadas de forma condicional ao estado de origem. Porque: combinações de booleanos permitem estados que o domínio proíbe.
12. **DEVE** limitar controle otimista com número máximo de tentativas, recuo exponencial com variação aleatória (jitter) e escopo de retentativa em uma só camada. Porque: retentativas sem controle ampliam a carga justamente quando o sistema está saturado e multiplicam-se entre camadas.
13. **DEVE** manter o serviço sem estado de sessão ou de negócio em memória da instância quando há mais de uma réplica; estado vive no armazenamento compartilhado ou é reconstruível. Porque: memória de instância diverge entre réplicas e se perde em reinício.
14. **DEVERIA** preferir passagem de mensagens ou serialização por chave a memória compartilhada quando o estado já se particiona naturalmente por entidade. Porque: reduz o espaço de intercalações a uma sequência por chave.
15. **DEVERIA** reduzir o tempo de retenção do lock antes de dividi-lo em locks menores (mover trabalho para fora da região crítica, melhorar o algoritmo). Porque: dividir locks aumenta a complexidade e a chance de deadlock, e muitas vezes o ganho vem da região curta.
16. **DEVERIA** usar locks com dono (mutex) em vez de semáforos genéricos quando o objetivo é exclusão mútua. Porque: a noção de dono permite detectar recursão e deadlock e descobrir quem esqueceu de liberar.
17. **DEVERIA** projetar componentes compostos: trava interna ao componente, nunca devolvida ao chamador, ou componente sem trava, com serialização a cargo do cliente. Porque: lock que escapa pela interface obriga o chamador a conhecer a ordem interna.
18. **EVITAR** estruturas sem bloqueio (lock-free, wait-free) fora de contextos onde lock é logicamente impossível. Porque: os modos de falha são piores (livelock é mais difícil que deadlock), o custo de manutenção é alto e o ganho costuma ser nulo.
19. **EVITAR** lock de leitura/escrita como "otimização" para estrutura lida com frequência. Porque: a contagem de leitores é um ponto de contenção atômico; sem retenção longa, não escala melhor que um mutex simples.
20. **EVITAR** paralelizar o que a carga não exige. Porque: a resposta correta a "concorrência não se paga" é simplificar (ver Decisões).

## Decisões

### 1. Que perguntas levam ao modelo de concorrência de um serviço novo

Responda na ordem. A primeira resposta que servir encerra a busca.

| Pergunta | Se a resposta for | Faça | Senão |
|---|---|---|---|
| O requisito de latência e vazão é atendido por uma única linha de execução com E/S sequencial? | Sim, com folga medida ou estimada | Execução sequencial. Nenhuma sincronização | Próxima pergunta |
| O gargalo é espera de E/S (rede, disco, serviços externos) ou computação? | E/S | Modelo orientado a eventos, assíncrono ou pool dimensionado para espera ([04](./04-modelos-de-concorrencia.md), [05](./05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md), [06](./06-programacao-assincrona-e-concorrencia-estruturada.md)) | Computação: paralelismo de dados com número de workers próximo dos núcleos |
| O trabalho particiona por chave (cliente, conta, pedido)? | Sim | Serialização por chave: uma fila ou ator por partição, estado confinado | Próxima pergunta |
| O estado compartilhado é pequeno e de leitura dominante? | Sim | Imutabilidade com troca atômica da referência (cópia na escrita) | Próxima pergunta |
| A coordenação é um contador, um indicador ou uma referência única? | Sim | Operação atômica ([09](./09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md)) | Próxima pergunta |
| Há invariante envolvendo mais de uma variável? | Sim | Lock único para toda a invariante, região crítica curta | Estrutura concorrente pronta ([10](./10-confinamento-imutabilidade-e-estruturas-concorrentes.md)) |
| A equipe tem experiência com o modelo escolhido e há ferramentas de diagnóstico? | Sim | Prossiga | Escolha o modelo mais simples que a equipe depura ([15](./15-diagnostico-de-problemas-de-concorrencia.md)) |

### 2. Proteção de estado: qual degrau escolher

| Se | Faça | Senão |
|---|---|---|
| O dado pode pertencer a uma só linha de execução ou a um só ator | Confine (não compartilhe) | Próxima linha |
| O dado raramente muda e a leitura precisa de consistência de valor | Imutável com troca atômica da versão | Próxima linha |
| Uma única variável com operação simples | Atômico | Próxima linha |
| Várias variáveis ligadas por invariante, retenção curta, caminho frio ou desconhecido | Um lock grosso | Próxima linha |
| Caminho quente comprovado por medição, com um lock saturado | Reduzir tempo sob lock; depois dividir por partição ou hash de chaves | Considerar redesenho (serialização por chave) |
| Leitura longa e escrita rara, com retenção longa sob a leitura | Lock de leitura/escrita, medindo antes e depois | Mutex simples |

### 3. Coordenação entre instâncias

| Se | Faça | Senão |
|---|---|---|
| O resultado final está em um armazenamento com escrita condicional ou restrição de unicidade | Coordene lá: versão, "inserir se não existe", transição condicional ao estado de origem ([11](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md)) | Próxima linha |
| Operação é idempotente e duplicação só custa recomputação | Lock aproximado de eficiência, documentado como não garantido; ou aceitar a duplicação | Próxima linha |
| Exclusão protege correção e o recurso pode verificar um token | Lock distribuído com lease e cerca verificada no recurso ([12](./12-locks-distribuidos-leases-e-fencing-tokens.md)) | Próxima linha |
| Uma só instância deve executar uma tarefa recorrente ou ser dona de uma partição | Eleição de líder ou atribuição de partição com lease ([13](./13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md)) | Próxima linha |
| A entidade tem vários estágios e várias origens de evento | Máquina de estado com transição condicional no armazenamento ([14](./14-maquinas-de-estado-explicitas.md)) | Reconsiderar: provavelmente uma só instância basta |
| O recurso protegido não pode verificar token nem condição | Não use lock distribuído para correção; mude o recurso ou serialize por chave em um único consumidor | n/a |

### 4. Otimista ou pessimista

| Se | Faça | Senão |
|---|---|---|
| Conflito é raro e o custo de refazer é baixo | Controle otimista com versão, retentativa limitada com jitter | Pessimista |
| Conflito é frequente em poucas linhas quentes ou o trabalho é caro de refazer | Pessimista (bloqueio de linha) ou serialização por chave | Otimista com redução da região disputada |
| A latência de coordenação é alta (várias regiões) | Otimista: coordena só no commit | Pessimista pode ser aceitável em um só local |

### 5. Quando a complexidade de concorrência não se paga

| Se | Faça | Senão |
|---|---|---|
| O volume previsto cabe em uma instância e um fluxo sequencial | Um só consumidor, uma só fila, sem lock | Aplique a tabela 1 |
| O ganho esperado vem de uma operação que já é paralela em outro componente (banco, broker) | Delegue; mantenha o código de aplicação sequencial | Avalie paralelizar o gargalo medido |
| O "lock distribuído" só serve para evitar duplicidade de uma tarefa barata | Tornar a tarefa idempotente e dispensar o lock | Lock de eficiência documentado |
| Dois mecanismos de coordenação protegem o mesmo dado | Remova um; fique com o que está no armazenamento | Documente por que ambos são necessários |
| Ninguém consegue explicar o estado do sistema sem reproduzir uma intercalação | Simplifique: confine, serialize, encurte a região crítica | Mantenha com testes de estresse e instrumentação |

> Nota (posição minoritária): uma corrente defende substituir completamente linhas de execução com memória compartilhada por modelos determinísticos de coordenação (rendezvous, fluxos, atores), tratando a "poda" por locks como abordagem fadada a erro. A posição dominante na prática de produção é pragmática: usar lock com disciplina onde a invariante é local e curta, e usar passagem de mensagens quando o estado particiona por entidade. Outra divergência: parte dos autores aceita lock distribuído baseado em relógio e lease como "bom o bastante" para correção; a posição dominante, adotada aqui, é aceitá-lo só para eficiência, e exigir cerca ou consenso para correção.

## Checklist

**Ao planejar**

- [ ] Cada estado mutável foi classificado: confinado, imutável, atômico, protegido por lock, ou armazenado externamente.
- [ ] Existe requisito de desempenho que justifica a concorrência, com número alvo e forma de medir.
- [ ] Caminhos quentes e frios estão identificados; caminhos frios usam trava grossa ou nenhuma.
- [ ] O modelo de concorrência foi escolhido pelas perguntas da tabela 1, e a equipe sabe depurá-lo.
- [ ] Toda exclusão entre instâncias foi classificada como eficiência ou correção.
- [ ] Para correção, a coordenação ocorre no armazenamento ou há cerca verificada pelo recurso.
- [ ] Entidades com ciclo de vida têm máquina de estado com transições e estados terminais listados.
- [ ] O serviço replicado não depende de memória de instância para decisões de negócio.
- [ ] Filas, pools, buffers e tentativas têm limite e política de rejeição ou contrapressão.
- [ ] Toda espera e chamada remota tem prazo; toda retentativa tem teto, recuo e escopo em uma única camada.
- [ ] A decisão foi registrada em [decisões e documentação](../decisoes-e-documentacao/).

**Ao revisar**

- [ ] Cada lock tem dono documentado: o que protege, ordem de aquisição, retenção máxima.
- [ ] Nenhum lock é retido durante E/S, chamada remota, `sleep` ou callback externo.
- [ ] Verificações seguidas de ação (existe, depois cria; lê, depois grava) são atômicas ou condicionais.
- [ ] Não há `sleep` ou laço de espera ocupada para "esperar o outro terminar"; há sinalização, evento ou prazo.
- [ ] Não há bloqueio dentro de código assíncrono ou de laço de eventos (espera síncrona sobre resultado assíncrono, E/S bloqueante em worker compartilhado).
- [ ] Pools têm limite, tamanho justificado por tipo de trabalho (E/S ou CPU) e rejeição explícita; filas têm limite.
- [ ] Lock distribuído: há lease com renovação, cerca monotônica verificada no recurso, e a tarefa tolera dois executores?
- [ ] Booleanos que modelam estado foram trocados por enumeração ou máquina de estado.
- [ ] Retentativa otimista tem número máximo, recuo com jitter, e a falha final é tratada, não ignorada.
- [ ] Nenhum dado de negócio é guardado só em memória da instância em serviço com réplicas.
- [ ] Os testes incluem intercalação adversa (atrasos injetados, pausa de processo, duas instâncias) e não só o caminho feliz.
- [ ] Há métrica de contenção e de profundidade de fila para diagnosticar em produção ([15](./15-diagnostico-de-problemas-de-concorrencia.md)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Sincronizar tudo**: todo método público com exclusão, ou um lock global em todo o serviço, "por segurança" | Proteger invariantes, não métodos. Reduzir o tempo sob lock; confinar ou imutabilizar o que for possível. Só dividir o lock depois de medir contenção |
| **Lock sem dono documentado**: ninguém sabe que dado protege nem em que ordem pegar; locks adquiridos em ordens diferentes em pontos diferentes | Registrar dono, invariante e ordem; impor ordem global; usar mutex com dono; revisar com o checklist |
| **Espera com `sleep`**: laço que dorme e consulta uma condição; atraso fixo "para dar tempo" de outro componente terminar | Sinalização (condição com predicado, evento, futuro), com prazo. Se for retentativa, recuo exponencial com jitter e teto |
| **Pool e fila ilimitados**: fila de tarefas sem teto, pool que cresce sem limite, uma linha de execução por requisição | Limitar fila e pool, rejeitar ou aplicar contrapressão quando cheios, medir profundidade de fila. Dimensionar pool por tipo de trabalho |
| **Lock distribuído sem cerca usado para correção**: lease por tempo sem token verificado no recurso; "o lock garante que só um escreve" | Verificar condição ou token no recurso (escrita condicional por versão), ou usar consenso. Se só há eficiência em jogo, documentar como aproximado |
| **Bloqueio dentro de código assíncrono**: espera síncrona sobre resultado assíncrono; E/S bloqueante em worker de laço de eventos; lock retido através de um ponto de suspensão | Fluxo assíncrono de ponta a ponta, ou isolar o trecho bloqueante em pool dedicado e limitado. Nunca reter lock de thread através de espera assíncrona |
| **Estado implícito em booleanos**: `isProcessing`, `isDone`, `hasFailed` combináveis em estados impossíveis; transições feitas por atribuição sem checar origem | Enumeração de estados com transições válidas e atualização condicional ao estado de origem; estados terminais explícitos |
| **Nova tentativa otimista sem limite**: laço "enquanto falhar, tente de novo" imediato, sem teto; retentativas em várias camadas | Teto de tentativas, recuo exponencial com jitter, orçamento local de retentativa, uma camada responsável. Sob contenção alta, trocar por serialização por chave ou bloqueio pessimista |
| **Estado em memória de instância em serviço replicado**: cache de sessão, contador, deduplicação ou "já processei" guardados no processo | Mover para armazenamento compartilhado, ou tornar o estado reconstruível e a operação idempotente; afinidade por chave só como otimização, nunca como garantia |
| **Lock retido durante E/S ou chamada remota** | Copiar o necessário sob o lock, soltar, executar a chamada, reaplicar com verificação de geração |
| **Lock de leitura/escrita adotado por reflexo** em estrutura de leitura frequente e retenção curta | Mutex simples ou imutabilidade com troca atômica; medir antes de trocar |
| **Semáforo no lugar de mutex** para exclusão | Mutex com dono; deixar semáforo para contagem de recursos |
| **Estruturas sem bloqueio feitas à mão** em código de aplicação | Usar estrutura concorrente pronta ou lock simples; reservar sem bloqueio para casos onde lock é impossível |
| **Dois mecanismos de exclusão para o mesmo dado** (lock externo mais escrita condicional, com regras diferentes) | Escolher o do armazenamento; remover o outro ou documentar a razão |
| **Caminho frio paralelizado** (inicialização, administração) | Trava grossa única; simplificar |
| **Confiar na intuição sobre o que é caminho quente** | Medir sob carga representativa antes de refinar locks |
| **Ignorar a falha final da retentativa** (engolir exceção após esgotar tentativas) | Propagar, registrar, enviar para fila de mensagens mortas ou marcar a entidade em estado de erro |

## Exemplo agnóstico

Roteiro de decisão aplicado a um serviço de pagamentos replicado que precisa evitar cobrança dupla.

```
# Estado: Pagamento { id, versao, estado, valor, chave_idempotencia, iniciado_em }
# estado ∈ {CRIADO, AUTORIZANDO, AUTORIZADO, CAPTURADO, FALHOU}
# Transições válidas:
#   CRIADO -> AUTORIZANDO -> AUTORIZADO -> CAPTURADO
#   AUTORIZANDO -> FALHOU       (só por recusa explícita)
# Todo outro par é inválido (CAPTURADO e FALHOU são terminais).
# AUTORIZANDO sem desfecho após 1 min: a reconciliação resolve com o gateway.

# Classificação do estado:
#   - Pagamento: compartilhado entre instâncias -> coordenar no armazenamento (degrau 3)
#   - Tabela de configuração: imutável, troca atômica de referência (degrau 2)
#   - Cache de leitura local: confinado à instância, descartável, nunca fonte de decisão (degrau 1)

funcao autorizar(pagamento_id, chave_idempotencia):
    # Transição condicional: só uma instância vence. A chave fica gravada antes da chamada.
    linhas = armazenamento.executar(
        "UPDATE pagamento SET estado = 'AUTORIZANDO', versao = versao + 1,
                chave_idempotencia = :chave, iniciado_em = agora()
          WHERE id = :id AND estado = 'CRIADO'", chave_idempotencia, id = pagamento_id)
    se linhas == 0:
        # outra instância já assumiu, ou repetição do pedido: ler e responder o que existe
        atual = armazenamento.ler(pagamento_id)
        se atual.chave_idempotencia != chave_idempotencia: retorne ERRO_CHAVE_DIFERENTE
        retorne atual.estado                           # AUTORIZANDO = em andamento, consulte depois
    retorne concluir(pagamento_id, chave_idempotencia)

funcao concluir(pagamento_id, chave):                  # pode repetir e rodar em paralelo
    # Chamada externa FORA de qualquer lock, com prazo. Mesma chave = mesmo desfecho no gateway.
    resposta = gateway.autorizar(pagamento_id, chave, prazo = 3s)
    escolha resposta:
        APROVADA:     destino = AUTORIZADO
        RECUSADA:     destino = FALHOU
        SEM_RESPOSTA: retorne AUTORIZANDO              # prazo ou transporte: desconhecido, não é falha

    linhas = armazenamento.executar(
        "UPDATE pagamento SET estado = :destino, versao = versao + 1
          WHERE id = :id AND estado = 'AUTORIZANDO'", destino, id = pagamento_id)
    atual = armazenamento.ler(pagamento_id)
    se linhas == 0 e nao (atual.estado == destino
                          ou (destino == AUTORIZADO e atual.estado == CAPTURADO)):
        registrar_anomalia(pagamento_id)               # desfechos divergentes; nunca engolir
    retorne atual.estado

# Resolve queda no meio e resposta perdida
funcao reconciliar():
    para p em pagamentos onde estado = 'AUTORIZANDO' e iniciado_em < agora() - 1 min:
        se idade(p) > validade da chave no gateway: alertar(p); continuar   # repetir poderia cobrar de novo
        concluir(p.id, p.chave_idempotencia)

# Retentativa de conflito: limitada, com recuo e jitter, em uma só camada
funcao com_retentativa(operacao, maximo = 4):
    para n em 1..maximo:
        r = operacao()
        se r.sucesso ou r.erro nao e conflito: retorne r
        dormir(aleatorio(0, min(teto, base * 2^n)))    # jitter
    retorne ERRO_CONFLITO_PERSISTENTE                  # tratado pelo chamador

# Execução periódica de reconciliar() (um só executor por vez):
#   eficiência: a tarefa é idempotente; lock aproximado com lease evita trabalho repetido
#   correção: não depende do lock; cada passo usa a transição condicional acima
#   Se a correção dependesse do lock, o armazenamento teria de rejeitar token antigo
#   na mesma transação da escrita (tópico 12):
#       UPDATE cerca SET maior_token = :meu_token
#        WHERE nome_lock = 'reconciliacao' AND maior_token <= :meu_token   -- 0 linhas: rejeitar
```

Observações: (1) nenhuma região crítica em memória cobre mais de uma instância; (2) a chamada externa não segura lock nem transação aberta; (3) a transição inválida é rejeitada pelo armazenamento, não por convenção; (4) a duplicação da tarefa periódica é tolerada por idempotência; (5) prazo esgotado não vira `FALHOU`: o pagamento fica em `AUTORIZANDO` até o gateway dar resposta explícita.

## Referências

**Livros**

- Brian Goetz et al., *Java Concurrency in Practice*, cap. 1 e 2 (segurança de linha de execução; atomicidade; locks; vivacidade e desempenho) — https://www.cs.tufts.edu/comp/150CCP/lectures/Lecture16.pdf (material de curso baseado no cap. 2, aberto; o texto do livro não foi aberto) — embasa: a tríade não compartilhar / imutável / sincronizar todo acesso, e o padrão verificar-e-agir como forma comum de condição de corrida. Livro citado por conhecimento consolidado quanto ao texto integral: cap. 2 e cap. 10.
- Michael Nygard, *Release It!*, parte de padrões e antipadrões de estabilidade (não aberto: citado por conhecimento consolidado; cap. "Stability Antipatterns") — confirmado por resumo aberto em https://sookocheff.com/post/architecture/stability-antipatterns/ — embasa: threads bloqueadas, conjuntos de resultado ilimitados, respostas lentas e pontos de integração como causas recorrentes de incidente.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 (não aberto: citado por conhecimento consolidado; cap. 8, "The Trouble with Distributed Systems": pausas de processo, relógios, leases e fencing tokens) — confirmado pelo artigo do autor abaixo — embasa: cerca monotônica verificada pelo recurso.

**Artigos/papers**

- Bryan Cantrill e Jeff Bonwick, "Real-world Concurrency", ACM Queue, 2008 — https://www.cs.helsinki.fi/u/kerola/rio/papers/cantrill_bonwick_2008.pdf — embasa: concorrência só para desempenho; caminho quente × frio, trava grossa em caminho frio, medir antes de dividir locks, reduzir tempo sob lock, cautela com lock de leitura/escrita, mutex com dono em vez de semáforo, composição (lock interno ou sem lock), contador de geração ao readquirir, estruturas sem bloqueio só se imprescindível.
- Edward A. Lee, "The Problem with Threads", UC Berkeley, relatório técnico EECS-2006-1 — https://www2.eecs.berkeley.edu/Pubs/TechRpts/2006/EECS-2006-1.pdf — embasa: não determinismo de linhas de execução, "podar" versus partir de componentes determinísticos e introduzir não determinismo só onde necessário (posição minoritária registrada em nota).

**Blogs**

- Martin Kleppmann, "How to do distributed locking", 2016 — https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html — embasa: lock de eficiência × correção, pausas de processo e saltos de relógio, fencing tokens, alternativas (consenso, banco transacional).
- Marc Brooker, "OCC and isolation", 2024 — http://brooker.co.za/blog/2024/12/17/occ-and-isolation/ — embasa: otimista coordena só no commit e é vantajoso quando a latência de coordenação é alta; leitura caracteriza o custo de serializabilidade por conjunto de leitura.
- Sookocheff, "Stability antipatterns" — https://sookocheff.com/post/architecture/stability-antipatterns/ — embasa: resumo dos antipadrões de Nygard.

**Sites/guias de referência**

- Amazon Builders' Library, "Timeouts, retries, and backoff with jitter" — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: prazo em toda chamada, retentativa em um só nível, teto e orçamento local de retentativas, recuo exponencial com jitter, idempotência para retentar com segurança, amplificação de carga.
