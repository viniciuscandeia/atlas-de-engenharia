---
assunto: resiliencia-e-tolerancia-a-falhas
topico: timeouts-e-propagacao-de-prazos
resumo: Toda chamada que cruza processo precisa de limite de espera; o prazo é absoluto, nasce na borda, é propagado e decrescido a cada salto, e o trabalho sem interessado é cancelado.
quando_ler: ao definir ou revisar timeouts de clientes, ao desenhar chamadas encadeadas entre serviços, ao combinar timeout com retentativa, ou ao investigar threads/conexões acumuladas durante lentidão de uma dependência
relacionados: [resiliencia-e-tolerancia-a-falhas/01-fundamentos-de-resiliencia-e-confiabilidade, resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/12-load-shedding, escalabilidade-e-performance, concorrencia-e-estado]
---
# Timeouts e propagação de prazos

## Conceitos

**Timeout** é uma duração máxima de espera. **Prazo (deadline)** é um instante absoluto a partir do qual o chamador original não quer mais a resposta. Um timeout vira prazo quando a operação começa: `prazo = agora + timeout`. A distinção importa porque uma duração reinicia a cada salto, enquanto um instante absoluto é o mesmo para toda a cadeia.

**Por que existe.** Sem limite, uma chamada a uma dependência lenta ou travada bloqueia o recurso do chamador (thread, conexão, memória, slot de concorrência) por tempo indefinido. Em operação normal isso é invisível. Quando a dependência degrada, os recursos do chamador se esgotam, ele também fica lento e o problema sobe a cadeia. O timeout converte "espera ilimitada" em "falha limitada e detectável", o que é pré-requisito para retentativa, circuit breaker, fallback e qualquer outra reação (ver [03](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md) e [07](./07-circuit-breaker.md)). Um timeout é também o sinal que indica ao sistema que há um problema.

**Tipos de timeout** (cada um limita uma fase diferente):

| Tipo | O que limita | Falha típica que captura |
|---|---|---|
| Conexão | Estabelecer o canal (resolução de nome, handshake de transporte, handshake de segurança, se o cliente os inclui) | Destino inalcançável, fila de aceitação cheia, perda de pacotes |
| Leitura / resposta | Intervalo máximo sem receber bytes após enviar a requisição | Destino aceita e trava ou processa lentamente |
| Requisição total | Tempo de relógio da chamada inteira, do início ao último byte | Resposta que goteja bytes e nunca termina (um timeout de leitura por intervalo nunca dispara) |
| Ociosidade | Tempo máximo de uma conexão sem tráfego antes de ser fechada | Conexões mortas em pool, intermediários que descartam conexões silenciosamente |
| Espera por recurso local | Tempo para obter conexão/thread/permissão de um pool | Pool saturado; chamada nem chega ao destino |

Cada implementação cobre um subconjunto dessas fases; algumas não incluem resolução de nome ou handshake de segurança no timer de conexão. É preciso verificar exatamente o que o timer do cliente mede.

**Modelo mental.** Uma requisição do usuário tem um orçamento de tempo finito. Cada salto consome parte dele. O prazo absoluto é o mecanismo que mantém todos os serviços da cadeia de acordo sobre quanto resta. Quando o orçamento acaba, ninguém mais ganha nada continuando: o resultado seria descartado pelo chamador.

**Timeout não é resultado.** Quando o timeout estoura, o chamador só sabe que não recebeu resposta a tempo. A operação pode ter falhado, pode estar em andamento ou pode ter sido concluída no destino com a resposta perdida ou atrasada. O estado é **desconhecido**, não "falhou". Isso governa toda a política de retentativa e compensação (ver [06](./06-idempotencia-conceito.md)).

## Regras

1. **DEVE** definir timeout explícito em toda chamada que cruza processo (rede, mesma máquina, fila, pool de recursos), sem confiar em padrão da biblioteca. Porque: o padrão frequente é "sem limite", e uma única dependência travada esgota os recursos do chamador.
2. **DEVE** configurar pelo menos timeout de conexão e timeout de resposta/total separados. Porque: falhar ao conectar é detectável rápido e barato (milissegundos a poucos segundos); a resposta pode legitimamente levar mais. Um valor único mistura os dois e fica errado para ambos.
3. **DEVE** limitar também o tempo total da operação, não só o intervalo entre bytes. Porque: um destino que envia um byte por intervalo nunca estoura um timeout de leitura e prende o recurso indefinidamente.
4. **DEVE** definir timeout para a espera por recurso local (pool, semáforo, fila interna). Porque: sem isso, requisições empilham dentro do próprio processo antes mesmo de sair para a rede, e a fila vira latência invisível.
5. **DEVE** derivar o valor do timeout de dados medidos: escolher uma taxa aceitável de falsos timeouts, ler o percentil de latência correspondente na dependência e usá-lo como base. Porque: valor "redondo" sem medição ou é alto demais (recursos presos) ou baixo demais (falhas espúrias e retentativas).
6. **DEVE** ajustar a base percentílica quando houver latência de rede relevante (acrescentar o pior caso razoável de rede) ou quando a distribuição for muito concentrada (percentil alto próximo da mediana: acrescentar folga). Porque: o percentil medido dentro de um datacenter não vale para clientes distantes, e uma distribuição estreita faz pequenas variações causarem timeouts em massa.
7. **DEVE** tratar o prazo como instante absoluto definido o mais alto possível na pilha (borda do sistema) e passá-lo a todas as chamadas a jusante. Porque: um valor fixo por salto permite que o jusante trabalhe em requisições já abandonadas a montante.
8. **DEVE** calcular, a cada chamada de saída, o tempo restante (`prazo - agora`) e passá-lo adiante; se o restante for zero ou insuficiente para a etapa, falhar imediatamente sem chamar. Porque: iniciar trabalho sem tempo para concluí-lo só consome capacidade.
9. **DEVERIA** subtrair uma margem pequena (da ordem de centenas de milissegundos, proporcional à latência de rede e ao pós-processamento) do prazo repassado ao jusante. Porque: o chamador precisa de tempo para receber e processar a resposta antes de o próprio prazo vencer.
10. **DEVE** propagar o prazo em formato resistente a diferença de relógio entre máquinas: preferir transmitir o **tempo restante** (duração, já descontado o tempo decorrido) a um carimbo absoluto de relógio de parede, ou garantir sincronização de relógio. Porque: relógios dessincronizados fazem um jusante achar que o prazo já venceu ou que ainda sobra tempo.
11. **DEVE** garantir que o timeout do chamador seja maior que o tempo total que o jusante pode gastar (incluindo as próprias retentativas dele), ou, melhor, que o jusante receba e respeite o prazo do chamador. Porque: se o chamado tem timeout maior que o do chamador, o chamador desiste enquanto o chamado continua trabalhando para ninguém, e a retentativa do chamador soma carga em cima do trabalho zumbi.
12. **DEVE** distinguir **timeout por tentativa** de **prazo total** da operação: cada tentativa recebe `min(timeout_da_tentativa, restante_do_prazo_total)`, e o laço de retentativa para quando o prazo total acaba. Porque: com timeout por tentativa e N tentativas mais esperas, o tempo real é `N × timeout + esperas`, que excede o que o usuário ou o SLO toleram.
13. **DEVE** cancelar o trabalho em andamento quando o prazo vence ou o chamador desiste, propagando o cancelamento a chamadas a jusante e a ramos paralelos da mesma requisição. Porque: trabalho concluído depois do prazo não vale nada, e requisições canceladas se espalham para muitos servidores.
14. **DEVE** fazer o código de longa duração verificar periodicamente se foi cancelado ou se o prazo venceu (entre etapas, entre lotes, antes de cada chamada de saída). Porque: o runtime só sinaliza o cancelamento; quem para o trabalho é a aplicação.
15. **DEVE** tratar timeout como resultado de estado desconhecido: só retentar operações idempotentes ou protegidas por chave de idempotência, e fornecer meio de consultar o estado real quando a operação não for idempotente. Porque: o destino pode ter concluído o efeito colateral e o chamador, ao retentar, duplicá-lo.
16. **DEVERIA** falhar rápido quando o destino é sabidamente indisponível (circuit breaker aberto, health check, conexão recusada), sem esperar o timeout completo. Porque: segurar recurso até o prazo para uma chamada já condenada é desperdício puro.
17. **DEVERIA** impor um teto aos timeouts de saída para dependências não críticas ou normalmente rápidas, depois de verificar a mistura de tráfego. Porque: limita o dano de uma dependência opcional lenta; mas um teto baixo demais faz falharem sempre as requisições grandes ou caras.
18. **DEVERIA** registrar e emitir métricas por dependência: contagem de timeouts por tipo, tempo restante do prazo na chegada, requisições recebidas já com prazo vencido, trabalho cancelado. Porque: timeouts mal calibrados só aparecem como taxa de erro e retentativas, e a causa fica opaca.
19. **DEVERIA** estabelecer conexões e aquecer pools antes de receber tráfego, em vez de pagar o custo no primeiro uso. Porque: um timeout curto calibrado para chamadas "quentes" estoura logo após cada implantação, quando conexões novas incluem handshake.
20. **DEVERIA** manter os valores de timeout em configuração central e alterável sem reinício, com padrões sensatos. Porque: calibrar exige ajuste com base em medição, e valores espalhados no código divergem.
21. **EVITAR** timeouts muito acima da latência normal (ordens de grandeza). Porque: se uma pequena fração de chamadas trava, as threads se esgotam antes de o timeout atuar.
22. **EVITAR** valores fixos por salto copiados entre serviços ("30 s em todo lugar"). Porque: a soma ao longo da cadeia ultrapassa o prazo do usuário e nenhum serviço sabe quanto tempo realmente resta.
23. **EVITAR** avaliar timeouts pela latência média. Porque: médias escondem distribuições bimodais, em que uma minoria que atinge o timeout esgota recursos compartilhados.
24. **EVITAR** retentativa em várias camadas combinada com timeouts independentes. Porque: as tentativas se multiplicam por camada (3 tentativas em 5 camadas geram até 243 vezes a carga no último elemento); retentar em um único ponto da pilha (ver [05](./05-retentativas-backoff-e-jitter.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Você precisa escolher o valor de timeout de uma dependência dentro da mesma região/datacenter | Defina taxa aceitável de falso timeout (por exemplo 0,1%), leia o percentil correspondente (p99,9) e use-o como base | Se não há medição, estime por latência de rede + processamento esperado, valide em teste de carga e ajuste com dados reais |
| A dependência é acessada pela internet ou de longe | Percentil medido no cliente + pior caso razoável de rede | Medir no ponto do cliente em vez de no servidor |
| O percentil alto está próximo da mediana (distribuição estreita) | Acrescente folga ao valor | Sem folga, pequenas oscilações geram timeouts em massa |
| A operação tem várias tentativas | Defina prazo total; timeout por tentativa = `min(base, restante)` | Se só há timeout por tentativa, calcule o pior caso `N × timeout + esperas` e confirme que cabe no SLO |
| A requisição atravessa vários serviços | Prazo absoluto definido na borda, repassado como tempo restante a cada salto | Se não há mecanismo de propagação, passe o restante manualmente em cabeçalho/metadado e aplique margem |
| O tempo restante é menor que a latência mínima da etapa seguinte | Falhe imediatamente com erro de prazo excedido | Se a etapa for essencial e puder completar em parte, use ponto de verificação (ver regra abaixo) |
| O destino sabidamente não responde (breaker aberto, conexão recusada) | Falhe rápido, sem esperar o timeout | Consulte [07](./07-circuit-breaker.md) para o critério de abertura |
| A operação não é idempotente e o timeout estourou | Consulte o estado real (consulta por chave) antes de retentar, ou use chave de idempotência | Marque a operação como "resultado desconhecido" e reconcilie depois |
| Operação longa de recuperação que registra progresso (checkpoint) | Verifique o prazo depois de gravar o ponto de verificação, não depois da etapa cara | Sem checkpoint, aborte no prazo e descarte o parcial |
| Dependência não crítica e normalmente rápida | Aplique teto baixo ao prazo de saída, depois de verificar o perfil de tráfego | Se a dependência é crítica, o limite vem do prazo restante |
| Requisições paralelas redundantes (hedging) | Cancele as cópias restantes quando a primeira responde | Sem cancelamento, o hedging multiplica a carga |
| Chamada é trabalho em segundo plano (sem usuário esperando) | Prazo mais longo e orçamento próprio, mas ainda finito | Nunca "sem prazo" |

> Nota (posição minoritária): o critério do percentil (p99,9 para 0,1% de falsos timeouts) é a heurística mais difundida, mas não é universal. Outros guias recomendam apenas estimar pela latência de rede mais o tempo esperado de processamento e validar com teste de carga, tratando a escolha como "arte". Adote o percentil quando há medição; use a estimativa quando não há. Em ambos os casos, valide sob carga.

> Nota (posição minoritária): quanto a comunicar o prazo, a posição dominante é transmitir o tempo restante (duração) e não um carimbo absoluto, por causa da diferença de relógios. Alguns sistemas propagam o carimbo absoluto e dependem de sincronização de relógio. Funciona em ambientes com sincronização confiável, mas é frágil entre organizações ou regiões.

## Checklist

**Ao planejar**

- [ ] Toda chamada que cruza processo tem timeout de conexão, de resposta/total e de espera por recurso local.
- [ ] O prazo absoluto é definido na borda do sistema, a partir do orçamento de tempo da requisição do usuário ou do SLO.
- [ ] Existe mecanismo (nativo ou cabeçalho/metadado) para propagar o tempo restante a todo serviço da cadeia.
- [ ] Cada valor de timeout foi derivado de percentil medido, com taxa de falso timeout declarada, e ajustado para latência de rede e distribuição estreita.
- [ ] O pior caso `tentativas × timeout + esperas` cabe no prazo total e no SLO.
- [ ] A política de retentativa e a de timeout foram desenhadas juntas, com retentativa em um único ponto da pilha.
- [ ] Operações com efeito colateral têm chave de idempotência ou consulta de estado para o caso "timeout com resultado desconhecido".
- [ ] Está definido o que cada serviço faz ao receber prazo já vencido (rejeitar sem processar) e o que faz quando o chamador cancela (parar e liberar recursos).
- [ ] Conexões e pools são estabelecidos na inicialização, antes de aceitar tráfego.

**Ao revisar**

- [ ] Nenhum cliente usa timeout padrão da biblioteca sem confirmação do valor e do que ele cobre.
- [ ] Nenhum timeout de jusante excede o de seu chamador; não há valores fixos copiados entre serviços.
- [ ] Laços de retentativa checam o prazo total antes de cada tentativa.
- [ ] Código longo (lotes, laços, varreduras) verifica cancelamento/prazo entre etapas.
- [ ] O cancelamento chega às chamadas a jusante e aos ramos paralelos, não só ao ponto de entrada.
- [ ] Há margem subtraída do prazo repassado, e a propagação usa duração ou relógios sincronizados.
- [ ] Métricas: timeouts por dependência e tipo, prazo restante na chegada, requisições com prazo vencido, trabalho cancelado.
- [ ] Os valores estão em configuração central e foram validados em teste de carga e injeção de latência.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Threads ou conexões acumulam quando uma dependência desacelera; processo só se recupera com reinício | Timeout explícito em todas as chamadas, incluindo espera por pool |
| Nenhum timeout configurado, ou confiança no padrão da biblioteca | Definir explicitamente; confirmar o padrão e o que ele cobre |
| Timeout do chamador menor que o do chamado; chamado continua trabalhando após o chamador desistir | Propagar prazo; garantir `timeout_chamador > tempo_jusante` e cancelar o chamado |
| Mesmo timeout (por exemplo 30 s) em todos os serviços da cadeia | Prazo absoluto decrescente propagado, com margem por salto |
| Timeout por tentativa multiplicado por tentativas excede o SLO e o usuário já foi embora | Prazo total; `min(timeout_tentativa, restante)` |
| Jusante processa requisições cujo prazo já venceu | Verificar prazo na entrada e antes de cada etapa; rejeitar sem processar |
| Operação duplicada após timeout (pedido, cobrança, envio duas vezes) | Chave de idempotência ou consulta de estado antes de retentar; tratar timeout como estado desconhecido |
| Taxa de timeouts sobe logo após cada implantação | Aquecer conexões e pools antes de receber tráfego; revisar o timeout curto que inclui handshake |
| Timeout muito baixo causa falhas espúrias e tempestade de retentativas; pequena alta de latência vira indisponibilidade | Recalibrar a partir do percentil, com folga; limitar retentativas; ver [05](./05-retentativas-backoff-e-jitter.md) |
| Timeout muito alto (ordens de grandeza acima da latência) e esgotamento de threads com poucas chamadas travadas | Reduzir para o percentil alvo; limitar requisições simultâneas por dependência |
| Resposta que goteja bytes prende o recurso sem estourar o timeout de leitura | Adicionar timeout total de requisição |
| Retentativa em cada camada, com carga multiplicada no último elemento | Retentar em um único ponto; demais camadas falham rápido |
| Requisição cancelada continua consumindo capacidade em vários servidores | Propagar cancelamento pela árvore de chamadas, inclusive aos ramos paralelos |
| Hedging sem cancelamento das cópias | Cancelar as cópias quando a primeira resposta chega |
| Timeout curto "mascarado" por retentativa interna da biblioteca | Desligar ou alinhar a retentativa interna com a política de cima |

## Exemplo agnóstico

Orçamento da requisição do usuário: 3 s. A borda cria o prazo. O serviço A chama B e depois C; B chama o banco com uma retentativa.

```
# Borda
prazo = agora() + 3.000 ms

# Utilitário de cada serviço
funcao restante(prazo): return prazo - agora()

funcao chamar(destino, requisicao, prazo, timeout_tentativa, margem = 100 ms):
    r = restante(prazo) - margem
    se r <= 0: lancar PrazoExcedido           # não chama, falha rápido
    t = min(timeout_tentativa, r)
    enviar(destino, requisicao, tempo_restante = t, conexao_timeout = min(300 ms, t))
    # o destino recebe a DURAÇÃO restante e reconstrói prazo = agora_local + t

# Laço de retentativa com prazo total e timeout por tentativa
funcao chamar_com_retentativa(destino, req, prazo, p99_9):
    para tentativa em 1..3:
        se restante(prazo) <= latencia_minima(destino): lancar PrazoExcedido   # nem a resposta mais rápida caberia
        tente:
            return chamar(destino, req, prazo, timeout_tentativa = p99_9)
        capture Timeout, ErroTransitorio:
            se nao req.idempotente: lancar ResultadoDesconhecido
            esperar(min(backoff_com_jitter(tentativa), restante(prazo)))
    lancar Falha

# Servidor, na entrada de cada requisição
funcao tratar(req):
    prazo = agora() + req.tempo_restante
    se restante(prazo) <= 0: rejeitar(PrazoExcedido); return   # não processa
    ctx = novo_contexto(prazo)
    para cada etapa em etapas:
        se ctx.cancelado() ou restante(prazo) < latencia_minima(etapa):
            abortar_e_liberar_recursos(); return
        etapa.executar(ctx)    # chamadas de saída herdam ctx e o prazo
```

Linha do tempo: a borda fixa 3.000 ms. A usa 150 ms e chama B com 2.750 ms restantes (menos margem). B usa 200 ms, chama o banco com `min(p99,9 do banco, restante)`. Se o banco passa de 400 ms, B retenta uma vez (idempotente) se ainda há tempo. Aos 3.000 ms a borda responde "prazo excedido" ao usuário; B e A, ao verificarem `cancelado()` ou receberem o sinal de cancelamento, param, e o banco descarta a consulta em curso. Nenhum serviço continua trabalhando para uma requisição que ninguém mais espera.

Cálculo do valor base: se o p99,9 do banco, medido dentro da região, é 120 ms e a taxa aceitável de falso timeout é 0,1%, o timeout de resposta por tentativa começa em ~120 ms; se p99,9 é próximo de p50, somar folga (por exemplo +50%); se o cliente está distante, somar o pior caso de rede.

## Referências

**Livros**

- Michael T. Nygard, *Release It!* (2ª ed.), padrões Timeouts, Fail Fast e Circuit Breaker, capítulo de padrões de estabilidade (não aberto: citado por conhecimento consolidado; trechos corroborados por anotações de leitura em https://github.com/nishantsbi/notes/blob/master/%5Bbook%5D%20release_it.md e pela fonte aberta do SRE book abaixo) — embasa: timeouts em todo ponto de integração, falha rápida quando o SLA não pode ser cumprido, timeout como sinal para o circuit breaker, esperas ilimitadas em threads de requisição como causa próxima de falhas em cascata.
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: sempre definir prazo, prazo absoluto propagado com tempo restante decrescente, margem de centenas de milissegundos, evitar prazos fixos no jusante, cancelamento propagado pela árvore de chamadas e de cópias redundantes, evitar prazos muito acima da latência média, retentativa em várias camadas multiplica tentativas (4 por 3 camadas = 64), orçamento de retentativas, exceção do ponto de verificação.

**Artigos/papers**

- Jeffrey Dean, Luiz André Barroso, "The Tail at Scale", CACM, 2013 (página de resumo; texto completo não obtido) — https://research.google/pubs/the-tail-at-scale/ — embasa: contexto de que a cauda de latência cresce com a escala e é tratada com técnicas tolerantes à cauda que reaproveitam recursos de tolerância a falhas; fundamento para o uso de percentis (e não médias) na escolha de timeouts. Detalhes de requisições redundantes com cancelamento vêm do SRE book acima.

**Blogs**

- Marc Brooker, "Timeouts, retries, and backoff with jitter", Amazon Builders' Library — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: timeout em toda chamada entre processos, escolha por taxa de falso timeout (exemplo 0,1% → p99,9), exceções (latência de rede, distribuição estreita), timeouts de conexão e de requisição separados e o que o timer cobre (resolução de nome, handshake de segurança), caso de timeout curto estourando após implantação e correção por conexões antecipadas, retentativa em um único ponto (3^5 = 243), timeout não implica falha do efeito colateral e necessidade de idempotência. O artigo não trata de propagação de prazo (isso vem do SRE book e do guia de RPC).

**Sites/guias de referência**

- grpc.io, guia "Deadlines" — https://grpc.io/docs/guides/deadlines/ — embasa: prazo como instante versus timeout como duração, ausência de prazo por padrão, cancelamento no servidor ao vencer o prazo, aplicação deve parar o trabalho, propagação do prazo do chamador original, envio do tempo restante para evitar problema de relógio dessincronizado, validar prazo com teste de carga.
- Azure Architecture Center, "Transient fault handling" — https://learn.microsoft.com/en-us/azure/architecture/best-practices/transient-faults — embasa: definir timeout em toda chamada de saída antes de implementar retentativa, tempo total = timeouts + esperas + número de tentativas dentro do SLO, imediata no máximo uma vez, orçamento de retentativas, evitar retentativas em cascata entre camadas, idempotência em operações repetidas.
