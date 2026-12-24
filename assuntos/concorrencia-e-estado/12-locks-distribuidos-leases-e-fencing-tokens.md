---
assunto: concorrencia-e-estado
topico: locks-distribuidos-leases-e-fencing-tokens
resumo: "Exclusão mútua entre processos e máquinas: lease como lock com prazo, token de cerca verificado pelo recurso, escolha do armazenamento de coordenação e alternativas que dispensam o lock."
quando_ler: "ao precisar que apenas um processo por vez execute uma seção crítica ou escreva em um recurso compartilhado entre máquinas, ou ao revisar um lock distribuído existente"
relacionados: [concorrencia-e-estado/07-primitivas-de-sincronizacao, concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao, concorrencia-e-estado/08-deadlock-livelock-e-starvation, concorrencia-e-estado/02-condicoes-de-corrida, sistemas-distribuidos-e-consistencia, resiliencia-e-tolerancia-a-falhas, banco-de-dados]
---
# Locks distribuídos, leases e fencing tokens

## Conceitos

**Lock distribuído** é um acordo entre processos em máquinas diferentes de que, num dado intervalo, só um deles executa uma seção crítica. Ele **não** é um lock local com rede no meio. Um lock local (veja [primitivas de sincronização](./07-primitivas-de-sincronizacao.md)) sustenta-se em memória compartilhada e em um dono cuja morte o sistema operacional percebe. Entre máquinas não existe observador confiável da falha: não se distingue processo morto de processo lento, de rede lenta ou de partição. Todo lock distribuído é, portanto, uma **aposta temporal** sobre quem ainda está vivo.

**Lease** é um lock com prazo. O coordenador concede o direito por um tempo finito; o dono precisa renová-lo antes do vencimento; se parar de renovar, o direito expira sozinho e outro processo pode adquiri-lo. O prazo resolve a morte do dono (o lock não fica preso para sempre), mas introduz o problema central do tópico: **o lease pode vencer enquanto o dono ainda acredita ser dono**.

Causas de "dono que não sabe que deixou de ser dono":

- **Pausa do processo** entre a checagem de validade e a ação: coleta de lixo com parada total, falta de página, E/S lenta, contenção de CPU, suspensão da máquina virtual, sinal de parada. Pausas de segundos a minutos são reais.
- **Atraso de rede**: uma escrita emitida quando o lease era válido chega ao recurso depois do vencimento e depois que outro dono já agiu.
- **Desvio ou salto de relógio**: se a expiração depende de relógio de parede, correções de sincronização de hora e ajustes manuais fazem o lease vencer cedo ou tarde demais. Relógio monotônico local mede duração com segurança; não mede "agora" em comum entre máquinas (teoria em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/)).
- **Partição**: o dono não alcança o coordenador, não renova, e continua trabalhando.

Consequência estrutural: **nenhuma checagem do lado do dono é suficiente**. Verificar "meu lease ainda é válido?" imediatamente antes de escrever deixa uma janela entre a checagem e a escrita. Só o **recurso protegido** vê a ordem real em que as escritas chegam, e só ele pode rejeitar a escrita de um dono antigo.

**Token de cerca (fencing token)** é um número estritamente crescente emitido a cada concessão do lock. O cliente o anexa a toda escrita feita sob o lock; o recurso guarda o maior token já aceito e rejeita qualquer escrita com token menor. Assim, depois que o recurso registra o token do dono novo, a escrita do antigo é recusada, mesmo que os dois acreditem ser donos. Entre a concessão e esse registro, o recurso ainda aceita o antigo; por isso o dono novo registra o token antes de ler o estado. O mesmo mecanismo aparece como número de geração ou época em protocolos de liderança.

**Lock por eficiência × lock por correção**

- **Eficiência**: evita trabalho duplicado (dois processos calculando o mesmo relatório, dois envios do mesmo e-mail). Se falhar, o custo é um desperdício ou um duplicado tolerável.
- **Correção**: protege estado compartilhado cuja corrupção é inaceitável (saldo, estoque, arquivo, registro mestre). Se falhar, há dado corrompido ou perdido.

A distinção decide o mecanismo. Eficiência tolera coordenador simples, replicação assíncrona e perda ocasional de exclusão. Correção exige coordenador com garantia de consenso **e** verificação de token no recurso, ou então dispensar o lock (seção Decisões).

**O lock distribuído é advisory**: ele só exclui quem o consulta. Quem protege o recurso é o recurso, não o serviço de lock.

## Regras

1. **DEVE** classificar cada lock como de eficiência ou de correção antes de escolher o mecanismo, e registrar a classificação junto ao código. Porque: o custo e a complexidade corretos dependem dela, e a maioria dos incidentes vem de lock de eficiência usado, sem verificação, como lock de correção.
2. **DEVE** tratar lock de correção como inseguro sem verificação no recurso: o recurso protegido precisa aplicar token de cerca, escrita condicional ou equivalente em toda escrita feita sob o lock. Porque: pausa, atraso de rede e partição fazem dois donos coexistirem, e nenhum lock sozinho impede isso.
3. **DEVE** obter o token de cerca de uma fonte estritamente monotônica e atômica com a concessão (contador de um coordenador com consenso, versão do registro de lock, número de geração). Porque: um valor aleatório ou um contador por nó independente não permite ordenar donos.
4. **DEVE** fazer o recurso guardar o maior token aceito **por lock** (não por chave gravada) e rejeitar token menor **na mesma operação atômica** da escrita, com a comparação dentro do comando que atualiza o maior token. Porque: ler, comparar e escrever em passos separados reabre a corrida, e token por chave deixa o dono antigo escrever nas chaves que o novo ainda não tocou.
5. **DEVE** aceitar token **igual** e tratar a repetição de operação não idempotente com identificador de operação, separado do token. Porque: duas concessões nunca compartilham token, então igual é o mesmo dono, que faz várias escritas na mesma posse; a cerca ordena donos, não detecta repetição.
6. **DEVE** medir duração do lease com relógio monotônico local do dono e do coordenador, nunca comparando instantes de parede entre máquinas. Porque: saltos de relógio quebram a exclusão sem qualquer falha de processo.
7. **DEVE** fazer o dono assumir o pior caso no cálculo de tempo restante: descontar o tempo de ida e volta da renovação e uma margem para deriva de relógio, e considerar o lease vencido antes do coordenador considerá-lo. Porque: o dono precisa parar antes que outro possa começar.
8. **DEVE** identificar o dono com valor único por concessão (identificador aleatório ou token) e liberar com operação atômica "se o valor ainda é o meu, libere", sem apagar o contador de token. Porque: liberação por chave pura apaga o lock de outro dono que adquiriu depois do vencimento do primeiro.
9. **DEVE** fazer o dono parar imediatamente de agir ao perder ou não conseguir renovar o lease, tratando "não sei se ainda sou dono" como "não sou dono". Porque: continuar trabalhando em dúvida é a origem dos dois donos simultâneos.
10. **DEVE** definir lease finito em todo lock; nunca lock sem prazo. Porque: sem prazo, a morte do dono bloqueia o recurso para sempre.
11. **DEVERIA** dimensionar o lease como múltiplo do intervalo de renovação (ordem de três renovações possíveis dentro do prazo) e do pior atraso observado, e renovar em torno de um terço do prazo. Porque: tolera perda de uma ou duas renovações sem perder o lock por jitter.
12. **DEVERIA** renovar o lease na mesma linha de execução que faz o trabalho, ou garantir que a renovação só ocorra enquanto o trabalho progride. Porque: renovador em segundo plano mantém o lease vivo enquanto o trabalho está travado, e o inverso deixa o trabalho rodar com lease vencido.
13. **DEVERIA** consultar o tempo restante antes de cada efeito externo ao recurso (chamada a terceiro, envio de mensagem) e abortar abaixo de um piso. Porque: efeitos externos não passam por token.
14. **DEVERIA** manter o trabalho sob o lock curto e dividido em passos retomáveis, cada um com sua verificação. Porque: o risco cresce com o tempo de posse.
15. **DEVERIA** impor um atraso após a liberação por falha antes de conceder o lock a outro (período de segurança ao menos igual ao atraso máximo esperado de rede), quando o recurso **não** consegue verificar token. Porque: reduz, sem eliminar, o risco de escrita atrasada do dono antigo.
16. **DEVERIA** preferir um serviço de coordenação existente e testado, ou o lock do banco quando o recurso já vive nele, a escrever protocolo próprio. Porque: os casos de borda (reinício, reordenação, sessão perdida) são numerosos e sutis.
17. **DEVERIA** registrar em log e métrica cada aquisição, renovação, perda, token e tempo de posse. Porque: sem isso a dupla posse não é diagnosticável (veja [diagnóstico](./15-diagnostico-de-problemas-de-concorrencia.md)).
18. **EVITAR** lock distribuído quando escrita condicional, idempotência ou serialização por chave resolvem o problema. Porque: eliminam a classe inteira de riscos temporais.
19. **EVITAR** lock de correção sustentado por coordenador de nó único, por replicação assíncrona, ou por maioria de instâncias independentes que dependem de relógio e de pausas limitadas. Porque: a exclusão passa a depender de hipóteses síncronas que o ambiente não garante.
20. **EVITAR** lease curto demais (menor que algumas pausas plausíveis) e longo demais (bloqueia o recurso após falha). Porque: o primeiro gera perda espúria de lock, o segundo gera indisponibilidade.
21. **EVITAR** lock fino (por operação, segundos ou menos) em coordenador compartilhado de uso geral. Porque: a taxa de aquisição vira carga no coordenador; locks de longa duração (eleição de dono) são o uso natural.
22. **EVITAR** reentrada, aninhamento e aquisição de vários locks distribuídos. Porque: multiplicam os modos de falha e trazem deadlock sem detector confiável (veja [deadlock](./08-deadlock-livelock-e-starvation.md)).
23. **DEVE** fazer o dono novo registrar seu token no recurso **antes de ler** o estado que vai alterar, ou condicionar toda escrita também à versão do dado lido. Porque: até o recurso ver o token novo, uma escrita atrasada do dono antigo é aceita, e o novo gravaria por cima sem tê-la visto.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Falha de exclusão só gera trabalho duplicado tolerável | Lock por eficiência: coordenador simples com lease, marcado como aproximado | Trate como correção (linhas abaixo) |
| Falha de exclusão corrompe estado | Lock de coordenador com consenso **mais** token de cerca verificado no recurso | Dispense o lock (linhas abaixo) |
| O recurso é um banco com escrita condicional por versão | Dispense o lock: leitura com versão e escrita "se versão igual" ([controle otimista](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md)) | Continue na linha seguinte |
| A operação pode ser repetida sem efeito extra | Use chave de idempotência e deixe dois executores conviverem (conceito em [resiliência](../resiliencia-e-tolerancia-a-falhas/)) | Continue na linha seguinte |
| O trabalho pode ser particionado por chave | Fila ou partição por chave com um único consumidor ativo por chave; o lock vira atribuição de partição | Use lock com token |
| O recurso aceita número monotônico em escrita | Verificação de token no recurso, rejeitando menor | Continue na linha seguinte |
| O recurso não verifica token (API externa, arquivo, dispositivo) | Coloque uma camada própria na frente que verifica o token e serializa; ou aplique atraso pós-falha e margem, e assuma risco residual registrado | Não use lock de correção: mude o recurso ou a arquitetura |
| Precisa de lock curto e de alta taxa | Lock local por partição ou por dono de fatia, com dono único atribuído por lease longo | Lock distribuído por operação só se a taxa for baixa |
| Coordenador indisponível ou partição | Dono para de agir ao expirar o lease local; sistema perde disponibilidade para essa seção, não segurança | Se disponibilidade for mais importante, rebaixe para eficiência e aceite duplicidade, com idempotência |
| Vários locks seriam necessários | Reduza a um lock sobre uma unidade maior (entidade agregadora) | Ordem global fixa de aquisição e prazo curto |
| Banco já é o armazenamento do recurso | Use o lock transacional do banco ([banco de dados](../banco-de-dados/INDICE.md)) em vez de um serviço externo | Serviço de coordenação com consenso |

### Armazenamento de coordenação conforme a garantia

| Garantia exigida | Armazenamento aceitável | Observação |
|---|---|---|
| Eficiência, perda ocasional tolerada | Cache em memória de nó único com "criar se ausente" + prazo | Liberação por comparação atômica do valor do dono |
| Eficiência com alta disponibilidade | Cache replicado assíncrono | Durante o failover pode haver dois donos; aceitável por definição |
| Correção | Serviço de coordenação replicado por consenso, linearizável, com sessões/leases e versão monotônica por registro | Token vem da versão ou do contador do registro de lock |
| Correção sem serviço dedicado | Banco transacional forte, com tabela de lock e coluna de contador incrementada na aquisição | O recurso, se for o mesmo banco, usa transação e dispensa o token |
| Maioria de instâncias independentes sem consenso | **Não** use para correção | Sem token monotônico e dependente de relógio e de pausas limitadas |

Requisitos do armazenamento para lock seguro: escrita linearizável (aquisição e liberação enxergam uma ordem única), durabilidade das concessões após reinício (ou atraso de reinício maior que o maior prazo), contador ou versão estritamente crescente exposto ao cliente, expiração baseada em duração do coordenador, e remoção de efêmeros apenas após o vencimento da sessão.

> Nota (posição minoritária): defensores de locks por maioria de instâncias independentes afirmam que basta tempo relativo com erro limitado, que a verificação em duas etapas (antes e depois de contatar a maioria) cobre atrasos durante a aquisição, e que a pausa depois da última checagem é problema de todo lock com liberação automática. Afirmam também que um token só protege recursos transacionais e que um valor aleatório com comparação e troca no recurso cumpre papel equivalente. A posição dominante, adotada aqui, é a oposta quanto à segurança: sem token monotônico verificado no recurso e sem consenso, o lock vale para eficiência, não para correção. O ponto de convergência é que relógio monotônico é obrigatório e que a pausa pós-checagem é irredutível sem cooperação do recurso.

> Nota (limite do token): o token ordena **concessões**, não garante que o trabalho do dono antigo, já iniciado em recurso não transacional, seja desfeito. O token impede escritas do dono antigo que cheguem **depois** do registro do token novo no recurso (regra 23); efeitos já aplicados exigem compensação ou idempotência.

## Checklist

**Ao planejar**

- [ ] O lock foi classificado como eficiência ou correção, e a classificação está documentada.
- [ ] Foi avaliado se escrita condicional, idempotência ou fila por chave dispensam o lock.
- [ ] Se correção: o recurso protegido consegue rejeitar token antigo; se não consegue, há decisão explícita (camada na frente, mudança de recurso ou risco registrado).
- [ ] O armazenamento de coordenação atende aos requisitos da garantia (consenso, durabilidade, contador monotônico).
- [ ] Prazo do lease, intervalo de renovação, margem de deriva e piso de tempo restante foram calculados a partir do pior atraso e da pior pausa medidos.
- [ ] A unidade de lock (granularidade) foi escolhida pela menor entidade que precisa de exclusão, e a contenção esperada foi estimada.
- [ ] O comportamento em partição e em indisponibilidade do coordenador está definido (parar, degradar, duplicar com idempotência).
- [ ] Há política para dono que morre: prazo máximo de bloqueio, atraso de reaquisição, alerta.

**Ao revisar**

- [ ] A liberação compara o valor do dono de forma atômica e preserva o contador de token.
- [ ] Toda escrita sob lock de correção carrega o token e é verificada na mesma operação atômica da escrita, contra o maior token guardado por lock.
- [ ] O dono novo registra o token no recurso antes da primeira leitura do estado protegido.
- [ ] Só renovação confirmada estende o prazo local, contado do início do pedido.
- [ ] O tempo restante usa relógio monotônico e desconta ida e volta e deriva.
- [ ] O dono para ao falhar a renovação; não há renovador em segundo plano independente do trabalho.
- [ ] Efeitos externos checam tempo restante antes de executar.
- [ ] Erros ambíguos de aquisição (tempo esgotado, conexão perdida) levam a verificação de posse antes de seguir, e não a suposição de sucesso ou de falha.
- [ ] Não há reentrada nem vários locks sem ordem global.
- [ ] Há métricas de tempo de posse, renovações perdidas, trocas de dono e rejeições por token antigo.
- [ ] Existe teste com pausa injetada no dono, atraso de pacote, salto de relógio e partição.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Lock "criar se ausente com prazo" protegendo escrita de saldo ou estoque sem token | Adicionar verificação de versão/token no recurso, ou trocar por escrita condicional |
| Checagem "ainda tenho o lock?" imediatamente antes da escrita como única proteção | Mover a proteção para o recurso; a checagem vira otimização |
| Dois processos processaram o mesmo item após uma pausa longa do primeiro | Token de cerca ou idempotência; reduzir o trabalho sob lock |
| Liberação com `delete(chave)` sem comparar dono | Liberar apenas se o valor armazenado for o identificador do dono |
| Lease mensurado com relógio de parede e comparado entre máquinas | Duração por relógio monotônico local, com margem para deriva |
| Thread de renovação independente mantém o lease com o trabalho travado | Renovar a partir do progresso do trabalho, ou abortar o trabalho ao perder progresso |
| Lease igual ao tempo médio da tarefa | Prazo ao menos algumas vezes maior que o intervalo de renovação e que a pior pausa |
| Lock sem prazo, preso após a morte do dono | Prazo finito sempre, mais renovação |
| Lock global único para todo o sistema | Granularidade por entidade ou por partição |
| Aquisição em laço apertado contra o coordenador | Espera por notificação do predecessor na fila de espera, com recuo exponencial e jitter |
| Erro de aquisição por tempo esgotado tratado como "não adquiri" | Verificar posse; a concessão pode ter ocorrido do lado do servidor |
| Coordenador de nó único e replicação assíncrona usado para correção | Coordenador por consenso, ou eliminar o lock |
| Token aleatório usado como se fosse ordenável | Contador estritamente crescente fornecido pelo coordenador |
| Recurso aceita escrita sem token "porque o lock garante" | Recurso rejeita escrita sem token válido |
| Lock distribuído em caminho quente de alta taxa | Particionar por chave com dono único, ou escrita condicional |

## Exemplo agnóstico

Fila de espera com lease, token de cerca e recurso que verifica. Pseudocódigo neutro.

```
-- Esquema do coordenador (registro de lock, uma linha por nome)
lock(nome PK, dono_id, token BIGINT, vence_em_duracao)

-- Aquisição (atômica no coordenador, linearizável)
adquirir(nome, dono_id, prazo):
  se lock[nome] inexistente ou vencido segundo o relógio do coordenador:
      lock[nome].token  = lock[nome].token + 1      -- estritamente crescente
      lock[nome].dono_id = dono_id
      lock[nome].vence   = agora_monotonico_coord + prazo
      retorna (token = lock[nome].token, prazo)
  senão retorna recusado

-- Renovação (somente o dono atual)
renovar(nome, dono_id, token, prazo):
  se lock[nome].dono_id == dono_id e lock[nome].token == token e não vencido:
      lock[nome].vence = agora_monotonico_coord + prazo
      retorna ok
  senão retorna perdido

-- Liberação segura (compara e remove atomicamente)
liberar(nome, dono_id, token):
  se lock[nome].dono_id == dono_id e lock[nome].token == token:
      lock[nome].vence = agora          -- mantém o contador de token
  -- caso contrário, não faz nada

-- Lado do dono
trabalhar():
  nome = "fatura:123"
  t0 = relogio_monotonico()                               -- antes do pedido
  concessao = adquirir(nome, meu_id, 30s)
  se concessao == recusado: retornar
  (token, prazo) = concessao
  limite_local = t0 + prazo - margem(ida_volta + deriva)   -- pessimista
  renovar_em   = t0 + prazo/3

  se recurso.assumir(nome, token) == TOKEN_ANTIGO: abortar()   -- registra o token antes de ler
  estado = recurso.ler(...)

  para cada passo do trabalho:                             -- cada passo dura bem menos que prazo/3
      se relogio_monotonico() >= renovar_em:
          t1 = relogio_monotonico()                        -- antes do pedido
          r = renovar(nome, meu_id, token, prazo)          -- com tempo limite curto; o token não muda
          se r == perdido: abortar()
          se r == ok:
              limite_local = t1 + prazo - margem(ida_volta + deriva)
              renovar_em   = t1 + prazo/3
          -- sem resposta: limite_local não avança; tenta de novo no próximo passo
      se relogio_monotonico() >= limite_local: abortar()    -- assume que perdeu
      resultado = recurso.escrever(nome, chave, valor, token)
      se resultado == TOKEN_ANTIGO: abortar()               -- fui deposto
  liberar(nome, meu_id, token)

-- Lado do recurso protegido
cerca(nome_lock PK, maior_token)                            -- uma linha por lock, não por chave

registrar_token(nome_lock, token):                          -- roda dentro da transação de quem chama
  inserir em cerca (nome_lock, 0) se ausente
  afetadas = atualizar cerca definir maior_token = :token
             onde nome_lock = :nome_lock e maior_token <= :token   -- igual: mesmo dono
  retorna afetadas == 1

assumir(nome_lock, token):
  transação:
    se não registrar_token(nome_lock, token): rejeitar(TOKEN_ANTIGO)

escrever(nome_lock, chave, valor, token):
  transação:
    se não registrar_token(nome_lock, token): rejeitar(TOKEN_ANTIGO)   -- desfaz a transação
    gravar(chave, valor)
```

A atualização de `cerca` vem antes do dado e trava a linha até o fim da transação, o que põe as escritas concorrentes em fila: com os tokens 33 e 34 ao mesmo tempo, ou a de 33 confirma antes e a de 34 vem depois, ou a de 34 confirma antes e a de 33 afeta zero linhas. `maior_token` nunca regride. Cada chave deve ser protegida por um único lock.

Alternativa sem lock, quando o recurso é transacional:

```
-- leitura com versão e escrita condicional
(v, versao) = ler(conta)
nova = calcular(v)
atualizados = executar("UPDATE conta SET saldo = :nova, versao = versao + 1
                        WHERE id = :id AND versao = :versao")
se atualizados == 0: repetir lendo de novo   -- conflito detectado, nenhum lock
```

Alternativa por serialização por chave: `consumidor = hash(chave) mod N`, com um único consumidor ativo por partição, atribuído por lease longo e com número de geração verificado pelo recurso.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 (problemas de sistemas distribuídos: pausas de processo, relógios, tokens de cerca) e cap. 9 (consistência e consenso: serviços de coordenação) — https://dataintensive.net/ — embasa: pausas, relógios não confiáveis, token de cerca e papel do serviço de coordenação (não aberto: citado por conhecimento consolidado; a página oficial aberta só descreve o livro, e as regras sobre token e pausas foram confirmadas pelo artigo do mesmo autor e pela análise de Jepsen listados abaixo)
- Unmesh Joshi, *Patterns of Distributed Systems*, padrões Lease, Generation Clock, HeartBeat e Consistent Core — https://martinfowler.com/articles/patterns-of-distributed-systems/ e https://martinfowler.com/articles/patterns-of-distributed-systems/generation.html — embasa: lease com renovação por heartbeat sobre núcleo consistente; número de geração crescente como cerca que faz seguidores rejeitarem o líder deposto

**Artigos/papers**

- Mike Burrows, *The Chubby Lock Service for Loosely-Coupled Distributed Systems* (OSDI 2006) — https://static.googleusercontent.com/media/research.google.com/en//archive/chubby-osdi06.pdf — embasa: locks de granularidade grossa, locks advisory, sequenciador (número de geração enviado aos recursos), atraso de lock após falha para recursos sem verificação, lease local conservador, período de graça
- Martin Kleppmann, *How to do distributed locking* — https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html — embasa: lock por eficiência × correção, pausa de processo, token de cerca, dependência de relógio, critério de escolha do armazenamento
- Kyle Kingsbury, análise do serviço de chave-valor distribuído de 3.4.3 (Jepsen) — https://jepsen.io/analyses/etcd-3.4.3 — embasa: locks com lease violam exclusão mesmo em cluster saudável, TTL curto piora, mitigação por token (revisão do registro) e transação guardada

**Blogs**

- Salvatore Sanfilippo, *Is Redlock safe?* — http://antirez.com/news/101 — embasa: posição minoritária (tempo relativo bastaria, verificação em duas etapas, valor aleatório com comparação e troca) e a concessão de que relógio monotônico deve ser usado
- Amazon Builders' Library, *Leader election in distributed systems* — https://builder.aws.com/content/3Ev0vH0hfkcUizISUWYTvHibtcp/leader-election-in-distributed-systems — embasa: preferência por lease, duração local em vez de hora de parede, checar tempo restante antes de efeitos externos, evitar renovação em segundo plano, idempotência para dois líderes

**Sites/guias de referência**

- Documentação conceitual de receita de lock de serviço de coordenação (nós efêmeros sequenciais) — https://zookeeper.apache.org/doc/r3.9.3/recipes.html — embasa: fila de espera com observação só do predecessor (sem efeito manada), recuperação após erro de conexão ao criar o nó, liberação pelo dono
- martinfowler.com, catálogo Patterns of Distributed Systems — https://martinfowler.com/articles/patterns-of-distributed-systems/ — embasa: vocabulário e relação entre Lease, Generation Clock, HeartBeat e núcleo consistente
- jepsen.io, índice de análises — https://jepsen.io/analyses — embasa: localização de análises independentes de serviços de coordenação
