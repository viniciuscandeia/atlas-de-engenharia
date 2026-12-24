---
assunto: resiliencia-e-tolerancia-a-falhas
topico: circuit-breaker
resumo: Interromper chamadas a uma dependência que está falhando para falhar rápido, poupar recursos do chamador e dar espaço à recuperação do chamado.
quando_ler: ao proteger uma chamada síncrona a dependência remota, ao definir limiares de abertura e sondagem de recuperação, ou ao investigar um circuito que abre demais, de menos ou oscila
relacionados: [resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks, resiliencia-e-tolerancia-a-falhas/21-analise-de-modos-de-falha-e-composicao-de-padroes, observabilidade-e-operacao]
---
# Circuit breaker

## Conceitos

**Definição.** Circuit breaker (disjuntor) é um proxy em torno de uma chamada a uma dependência que observa os resultados recentes e, quando a dependência parece estar falhando, passa a rejeitar chamadas localmente, sem executá-las. Ao rejeitar, o chamador recebe erro imediato em vez de esperar o timeout.

**Problema que resolve (e que timeout e retentativa não resolvem).**

- Timeout limita a espera de *uma* chamada, mas cada chamada ainda gasta o orçamento inteiro de espera. Com dependência lenta ou morta e tráfego constante, todas as requisições esperam até o timeout e retêm threads, conexões e memória até esgotar o recurso compartilhado. Ver [timeouts e propagação de prazos](./04-timeouts-e-propagacao-de-prazos.md).
- Retentativa assume que a falha é transitória e tenta de novo. Contra falha persistente ou sobrecarga, multiplica a carga sobre a dependência já degradada. Ver [retentativas](./05-retentativas-backoff-e-jitter.md) e [falhas em cascata](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md).
- O circuit breaker adiciona **memória**: lembra que a dependência falhou há pouco e deixa de tentar. Retentativa é otimista (vai funcionar); o disjuntor é pessimista (provavelmente não vai funcionar, não gaste recurso).

**Benefícios.** (1) Falha rápida: latência de erro cai de "timeout" para quase zero. (2) Libera recursos do chamador. (3) Reduz carga sobre a dependência, abrindo espaço para recuperação. (4) Dá um ponto único para decidir o que fazer na falha (fallback, enfileirar, erro).

**Máquina de estados.**

| Estado | Comportamento | Transição |
|---|---|---|
| Fechado | Chamadas passam; resultados são contabilizados | Abre quando o critério de falha é atingido |
| Aberto | Toda chamada é rejeitada localmente, sem tocar a dependência | Após o tempo de espera, vai a meio aberto |
| Meio aberto | Admite um número limitado de chamadas de prova | Fecha se as provas passam; reabre se qualquer prova falha |

O estado deriva de dois dados: o contador/taxa de falhas e o tempo desde a abertura.

**Critérios de abertura.**

- *Falhas consecutivas*: simples, reage a queda total; ignora falha parcial.
- *Contagem em janela*: N falhas em T segundos. Evita que falhas esparsas acumuladas abram o circuito.
- *Taxa de erro em janela, com volume mínimo*: erros/total acima de X% com pelo menos M chamadas na janela. É o critério dominante em tráfego variável. O volume mínimo impede abertura por 1 erro em 2 chamadas.
- *Taxa de chamadas lentas*: chamadas acima de um limiar de latência contam como falha. Cobre degradação que não gera erro explícito.
- *Limiares por classe de erro*: tolerar mais timeouts que erros de conexão recusada, por exemplo.
- *Abertura acelerada*: a própria resposta da dependência pode indicar "não volte antes de X", e o disjuntor abre de imediato por ao menos esse tempo.

**Janelas.** Por contagem (últimas N chamadas) reage na mesma velocidade qualquer que seja o tráfego, mas com tráfego baixo olha para um passado distante. Por tempo (últimos T segundos) é previsível em duração, mas precisa de volume mínimo. Contador que zera periodicamente é a versão mais simples; janela deslizante em baldes é mais suave e evita efeito de borda. A janela é reiniciada quando o circuito volta a fechado; do contrário, as falhas que o abriram ainda contam e o reabrem na primeira chamada.

**Granularidade.** O disjuntor deve cobrir o menor conjunto de chamadas que compartilha a mesma causa de falha:

- Por dependência lógica inteira: simples, mas corta tráfego saudável quando só parte falha.
- Por instância/endpoint de rede da dependência: uma réplica ruim não derruba o acesso às boas.
- Por operação ou rota: uma operação cara ou com bug não contamina as baratas.
- Por partição/shard/tenant: dados misturados de partições independentes fazem falhas de uma bloquearem as outras.
Granularidade muito fina dá amostra estatística pequena e muitos circuitos para operar; muito grossa mascara e propaga. Combinar com [bulkhead](./08-bulkhead-e-isolamento-de-recursos.md): isolamento limita o recurso consumido, o disjuntor decide se vale tentar.

**Onde mora o estado.** Estado local por processo é o padrão: sem dependência extra, sem latência, mas cada instância aprende sozinha e com amostra pequena. Estado compartilhado entre instâncias converge mais rápido, mas cria nova dependência e novo ponto de falha; raramente compensa.

**O que conta como falha.**

- Conta: timeout, conexão recusada/resetada, erro de infraestrutura da dependência, indicação explícita de indisponibilidade ou sobrecarga, resposta lenta além do limiar.
- Não conta: erros de negócio (recurso não encontrado, validação, conflito), erros causados pelo chamador (requisição malformada, não autorizado), cancelamento feito pelo próprio cliente. Esses refletem resultado normal da lógica, não saúde da dependência. Contá-los abre o circuito por culpa de entrada ruim e transforma um usuário defeituoso em indisponibilidade para todos.
- Caso ambíguo: sinal de limitação de taxa pela dependência. Indica que o chamador deve reduzir volume; conta como falha para fins de abertura e, de preferência, abre com tempo mínimo indicado pela dependência.

**Comportamento com o circuito aberto.** O chamador deve ter decisão explícita: (a) devolver erro rápido e tipado, distinguível de erro da dependência; (b) acionar fallback ou resposta degradada ([degradação graciosa](./13-degradacao-graciosa-e-fallbacks.md)); (c) enfileirar a operação para reprocessamento posterior, quando é assíncrona por natureza e idempotente. A escolha pertence ao chamador, não ao disjuntor.

**Sondagem de recuperação (meio aberto).** Após o tempo de espera, permitir poucas chamadas reais ou uma verificação de saúde dedicada. Objetivo: descobrir se a dependência voltou sem soltar de volta todo o tráfego, o que a derrubaria de novo. O tempo de espera pode crescer a cada reabertura consecutiva (backoff com jitter), para que muitos clientes não sondem sincronizados.

**Alternativa: limitação adaptativa no cliente.** Em vez de um corte binário, cada cliente mantém, numa janela de poucos minutos, o total de requisições que tentou enviar e o total que a dependência aceitou. Enquanto tentativas ≤ K × aceitas, envia tudo. Acima disso, descarta localmente cada nova requisição com probabilidade que cresce com a razão. O descarte local não conta como aceito, então a razão continua alta enquanto a dependência rejeita. Resultado: o tráfego converge suavemente para algo próximo do que a dependência aceita, sem oscilar entre tudo e nada, sem dependência adicional e sem latência extra. K menor é mais agressivo; K próximo de 2 propaga mais rápido a volta da dependência. Limita-se quando rejeitar custa quase o mesmo que processar (reduzir K) e quando o cliente envia tráfego esparso (visão pobre do estado). Variante relacionada: reservar um orçamento de retentativas (balde que enche com sucessos e esvazia a cada retentativa), que também degrada de forma contínua. Ver também [load shedding](./12-load-shedding.md) para o lado do servidor.

**Problemas conhecidos.**

- *Comportamento modal e oscilação*: abre, fecha, reabre. O sistema alterna entre dois regimes em vez de modular a carga.
- *Abertura em bloco*: muitos clientes, cada um com sua amostra local, abrem quase juntos e fecham quase juntos; a dependência vê carga desaparecer e voltar em rajada.
- *Piora de falha parcial*: se 20% das chamadas falham e o disjuntor abre, 80% de chamadas que dariam certo são cortadas. A disponibilidade percebida cai abaixo da disponibilidade real da dependência.
- *Amostra pequena e ruidosa*: clientes de baixo volume ou de vida curta decidem com poucos dados; abrem por acaso ou nunca abrem.
- *Mascarar a falha*: com fallback silencioso, o sistema parece saudável enquanto serve dado velho ou vazio; sem alerta, a falha dura horas.
- *Configuração difícil*: tempo de espera longo mantém o circuito aberto depois da recuperação; curto demais gera oscilação e relança carga sobre dependência em convalescença.
- *Falso senso de proteção*: se o timeout é longo, muitas threads ainda ficam presas antes de o disjuntor acumular falhas suficientes.
- *Corte em cadeia*: disjuntores aninhados em vários níveis do grafo de chamadas podem abrir em sequência e transformar degradação localizada em indisponibilidade ampla.

## Regras

1. **DEVE** combinar o disjuntor com timeout curto e dimensionado na chamada protegida. Porque: o disjuntor só enxerga falha depois que a chamada termina; sem timeout, ela retém recurso indefinidamente e o circuito demora a abrir.
2. **DEVE** classificar erros antes de contá-los: só erros de infraestrutura, timeout, sobrecarga e lentidão excessiva contam; erros de negócio e de entrada do chamador não. Porque: contá-los faz um usuário ruim derrubar a dependência para todos.
3. **DEVE** usar taxa de erro em janela com volume mínimo (ou contagem em janela) em vez de falhas consecutivas puras para tráfego real. Porque: abre em falha parcial sustentada e não abre por 1 erro em tráfego baixo.
4. **DEVE** tratar explicitamente o circuito aberto no chamador (erro tipado, fallback ou enfileiramento). Porque: o disjuntor só converte lentidão em erro; sem decisão, o erro estoura para o usuário ou vira falha do próprio chamador.
5. **DEVE** limitar as chamadas de prova no estado meio aberto a poucas e exigir sucesso consecutivo antes de fechar. Porque: soltar todo o tráfego de uma vez reintroduz a sobrecarga que causou a abertura.
6. **DEVE** emitir evento e métrica a cada mudança de estado, com contagem de chamadas rejeitadas e, se possível, a causa. Porque: abertura indica problema real e circuito aberto silencioso mascara falha. Detalhes de alertas em [../observabilidade-e-operacao/](../observabilidade-e-operacao/).
7. **DEVE** posicionar a retentativa *por fora* do disjuntor (a retentativa envolve o disjuntor, e cada tentativa passa por ele) e parar de retentar quando ele sinaliza circuito aberto. Porque: assim cada tentativa alimenta a contagem e consulta o estado; com o disjuntor por fora, ele só vê o resultado final da sequência. A cadeia completa está em [21](./21-analise-de-modos-de-falha-e-composicao-de-padroes.md).
8. **DEVERIA** escolher a granularidade pela independência das causas de falha (instância, operação, partição), não por conveniência de código. Porque: circuito grosso corta tráfego saudável; fino demais gera amostra insuficiente.
9. **DEVERIA** aumentar o tempo de espera a cada reabertura consecutiva, com jitter. Porque: evita sondagem sincronizada de muitos clientes e dá mais tempo a falhas longas.
10. **DEVERIA** oferecer abertura e fechamento manuais por operação. Porque: recuperação de duração muito variável exige decisão humana em incidentes.
11. **DEVERIA** considerar limitação adaptativa no cliente quando a falha típica é sobrecarga parcial e há muitos clientes com tráfego contínuo. Porque: modula a carga de forma contínua e evita o comportamento tudo-ou-nada.
12. **DEVERIA** diferenciar nos dados de falha o que é lentidão do que é erro. Porque: dependência lenta pode ser mais perigosa que dependência morta, pois segura recurso.
13. **EVITAR** compartilhar um mesmo circuito entre partições, tenants ou operações com custo e causa de falha diferentes. Porque: falha de um contamina o outro.
14. **EVITAR** usar o disjuntor como substituto de tratamento de erro de negócio ou de recursos locais em memória. Porque: adiciona custo e complexidade sem proteção real.
15. **EVITAR** fallback silencioso sem métrica nem alerta. Porque: converte incidente visível em degradação invisível.
16. **EVITAR** disjuntores empilhados em vários níveis com limiares independentes sem análise de composição. Porque: aberturas em cascata ampliam o impacto. Ver [composição de padrões](./21-analise-de-modos-de-falha-e-composicao-de-padroes.md).
17. **EVITAR** estado compartilhado entre instâncias para o circuito, salvo necessidade clara. Porque: cria uma nova dependência crítica no caminho de toda chamada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dependência síncrona remota com falha que pode ser prolongada e chamadas retêm recursos | Circuit breaker com timeout curto | Apenas timeout e retentativa limitada |
| Fluxo orientado a mensagens com fila e reentrega | Preferir reentrega, fila de falhas e consumo controlado; disjuntor só se o consumidor chama dependência síncrona | Disjuntor no ponto da chamada síncrona |
| Tráfego alto e contínuo, falhas frequentemente parciais (sobrecarga) | Taxa de erro em janela com volume mínimo, ou limitação adaptativa no cliente | Falhas consecutivas se a falha típica é queda total |
| Tráfego baixo ou esparso | Janela por contagem de chamadas com volume mínimo baixo, ou evitar disjuntor local e confiar em timeout | Janela por tempo |
| Dependência replicada em várias instâncias | Circuito por instância (ou por endpoint), combinado com balanceamento que evita a instância ruim | Circuito único se não há como distinguir instâncias |
| Dependência particionada | Circuito por partição | Circuito único se partições têm a mesma causa de falha |
| Uma operação cara ou defeituosa entre várias baratas | Circuito por operação | Circuito por dependência |
| Falha é rejeição por limite da dependência | Reduzir volume (limitação adaptativa, orçamento de retentativas) e respeitar o tempo indicado | Abertura simples com espera crescente |
| Dependência recupera de forma muito variável | Espera crescente, sondagem por verificação de saúde dedicada, controle manual | Espera fixa curta |
| Existe resposta degradada aceitável | Fallback no circuito aberto, com métrica e alerta | Erro rápido e tipado ao chamador |
| Operação é assíncrona e idempotente | Enfileirar e reprocessar quando fechar | Erro rápido |
| Rede já faz circuit breaking (malha de serviços, gateway) | Evitar duplicar com limiares conflitantes; ver [../arquitetura-e-estilos/](../arquitetura-e-estilos/) e [../infraestrutura-e-runtime/](../infraestrutura-e-runtime/) | Disjuntor na aplicação |
| A causa da falha é o próprio cliente em excesso (carga demais) | Controle de admissão e [rate limiting](./11-rate-limiting-como-protecao.md) | Disjuntor |

> Nota (posição minoritária): parte da literatura recomenda aplicar o disjuntor *apenas às retentativas*, mantendo a primeira tentativa sempre ativa. Isso evita cortar tráfego que teria sucesso em falha parcial e reduz a carga extra gerada por retentativas. Outra crítica sustenta que disjuntores de cliente são piores que mecanismos contínuos (orçamento de retentativas, limitação adaptativa) por serem modais. A posição dominante em guias de arquitetura continua sendo o disjuntor de três estados; adote-o por padrão em chamadas síncronas e use as variantes quando a falha parcial for o caso comum.

> Nota (posição minoritária): a ordem inversa, disjuntor por fora da retentativa, é configurável em bibliotecas de resiliência. Vale quando se quer que o circuito julgue a operação inteira, isto é, conte só a falha que sobrevive às retentativas, por exemplo para não abrir por erro transitório isolado que a segunda tentativa resolve. O preço: o disjuntor recebe uma amostra por operação em vez de uma por tentativa, demora mais a abrir e não interrompe uma sequência já iniciada.

> Nota (posição minoritária): técnicas de ajuste automático de limiares por aprendizado a partir do histórico de falhas são citadas como evolução, mas têm menos evidência de uso corrente que limiares fixos bem escolhidos e revisados.

## Checklist

**Ao planejar**

- [ ] A chamada tem timeout curto e coerente com o prazo total do pedido.
- [ ] Foi definida a lista de erros que contam e a lista dos que não contam.
- [ ] Foi escolhido o critério de abertura (consecutivas, contagem em janela, taxa com volume mínimo, lentidão) com justificativa.
- [ ] Foi definida a janela e o volume mínimo.
- [ ] Granularidade escolhida conforme independência das causas de falha.
- [ ] Tempo de espera, política de crescimento e número de provas no meio aberto definidos.
- [ ] O chamador sabe o que fazer com circuito aberto (erro tipado, fallback, enfileirar).
- [ ] Retentativa por fora do disjuntor, ou a ordem inversa justificada pela nota acima.
- [ ] Eventos, métricas e alertas de mudança de estado previstos.
- [ ] Existe controle manual de abrir e fechar.
- [ ] Verificado se rede, gateway ou malha já fazem circuit breaking, para evitar duplicação.

**Ao revisar**

- [ ] Erros de negócio e de entrada não alimentam o contador.
- [ ] Volume mínimo impede abertura por amostra pequena.
- [ ] O meio aberto não libera tráfego integral.
- [ ] O circuito aberto não gera retentativas.
- [ ] Fallback no circuito aberto tem métrica e alerta.
- [ ] O circuito não agrupa partições, instâncias ou operações com causas de falha distintas.
- [ ] Testado em falha total, falha parcial, lentidão e recuperação, observando oscilação.
- [ ] Testado com muitos clientes simultâneos (abertura em bloco).
- [ ] Limiares revisados após incidentes reais.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Circuito abre quando usuários enviam entradas inválidas | Excluir erros de negócio e do chamador da contagem |
| Circuito abre após 1 ou 2 erros em tráfego baixo | Volume mínimo na janela |
| Circuito alterna aberto/fechado a cada poucos segundos | Aumentar espera, exigir sucessos consecutivos na prova, crescer a espera a cada reabertura com jitter |
| Dependência recupera mas circuito segue aberto por minutos | Reduzir espera inicial, sondar com verificação de saúde, permitir fechamento manual |
| Tráfego da dependência cai a zero e volta em rajada | Limitar provas, usar jitter, considerar limitação adaptativa |
| Um shard ou instância ruim bloqueia todas as chamadas | Circuito por instância ou partição |
| Disponibilidade percebida menor que a da dependência em falha parcial | Disjuntor só nas retentativas, ou limitação adaptativa em vez de corte total |
| Threads presas antes de o circuito abrir | Timeout menor, limite de concorrência (bulkhead) |
| Retentativas continuam depois da abertura | Retentativa deve respeitar erro de circuito aberto |
| Sistema "saudável" servindo dado vazio ou antigo | Métrica e alerta no fallback; sinalizar degradação ao usuário |
| Vários níveis do grafo com disjuntores independentes abrem em sequência | Concentrar proteção em poucos pontos, alinhar limiares e fallbacks |
| Circuito aberto e dependência nunca testada | Sondagem periódica; teste de falha injetada |
| Estado do circuito guardado em serviço compartilhado que também cai | Estado local por processo |

## Exemplo agnóstico

```
config circuito(dependencia, operacao):
    janela            = 30 s (baldes de 1 s)
    volume_minimo     = 20 chamadas na janela
    taxa_limite       = 50 % (erros + lentas) / total
    lenta_acima_de    = 800 ms
    espera_inicial    = 10 s ; espera_max = 120 s ; fator = 2
    provas_max        = 3 simultâneas ; sucessos_para_fechar = 3

estado = FECHADO ; espera = espera_inicial ; aberto_ate = 0 ; geracao = 0

função chamar(req):
    atomicamente:                              // decide e reserva a prova; não chama a dependência aqui
        se estado == ABERTO:
            se agora() < aberto_ate: devolver ErroCircuitoAberto(retry_depois = aberto_ate)
            mudar(MEIO_ABERTO)
        se estado == MEIO_ABERTO:
            se provas >= provas_max: devolver ErroCircuitoAberto
            provas++
        minha_geracao = geracao

    t0 = agora()
    resultado = chamar_dependencia(req, timeout = 1 s)
    falha = classificar(resultado, t0)   // timeout, conexão, sobrecarga, lenta => true
                                         // erro de negócio/entrada => false

    atomicamente:
        se minha_geracao != geracao: devolver resultado   // começou antes da última mudança de estado: não conta
        registrar(janela, falha)
        se estado == MEIO_ABERTO:
            provas--
            se falha:
                espera = min(espera * fator, espera_max)
                abrir(espera com jitter)
            senão:
                sucessos++
                se sucessos >= sucessos_para_fechar: espera = espera_inicial ; mudar(FECHADO)
        senão se total(janela) >= volume_minimo e taxa_falha(janela) >= taxa_limite:
            abrir(espera com jitter)
    devolver resultado

função abrir(t): aberto_ate = agora() + t ; mudar(ABERTO)

função mudar(novo):
    estado = novo ; geracao++ ; provas = 0 ; sucessos = 0
    limpar(janela)                       // as falhas que abriram o circuito não podem reabri-lo
    emitir_evento(novo, motivo)

// chamador
r = chamar(req)
se r é ErroCircuitoAberto: devolver resposta_degradada() ou enfileirar(req)
```

Variante de limitação adaptativa (sem estados):

```
// por cliente, janela de ~2 min
tentativas, aceitas = contadores
K = 2
p_descartar = max(0, (tentativas - K * aceitas) / (tentativas + 1))
função enviar(req):
    tentativas++
    se aleatório() < p_descartar: devolver ErroRejeitadoLocalmente
    r = chamar_dependencia(req)
    se r foi aceita (não rejeitada por sobrecarga): aceitas++
    devolver r
```

## Referências

**Livros**

- Michael T. Nygard, *Release It!*, 2ª ed., padrão Circuit Breaker (capítulo Stability Patterns) — (não aberto: citado por conhecimento consolidado) — embasa: origem do padrão, uso junto com timeout, falhar rápido e proteção contra falha em cascata; confirmado pelas fontes abertas abaixo.
- Beyer, Jones, Petoff, Murphy (org.), *Site Reliability Engineering*, cap. 21 "Handling Overload" — https://sre.google/sre-book/handling-overload/ — embasa: limitação adaptativa no cliente (contadores de tentativas e aceitas, multiplicador K, rejeição local probabilística) e seus limites.

**Artigos/papers**

- Nenhum aberto.

**Blogs**

- Martin Fowler, "CircuitBreaker" — https://martinfowler.com/bliki/CircuitBreaker.html — embasa: três estados, limiar por contagem e taxa, o que conta como falha, registro e alerta de mudanças de estado, controle manual, zerar a contagem ao fechar, reação do cliente (fallback/enfileirar).
- Marc Brooker, "Fixing retries with token buckets and circuit breakers" — https://brooker.co.za/blog/2022/02/28/retries.html — embasa: comportamento modal, abertura precoce com muitos clientes, piora de falha parcial, orçamento de retentativas e variante só para retentativas.

**Sites/guias de referência**

- Azure Architecture Center, "Circuit Breaker pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker — embasa: retentativa por fora do disjuntor, contador zerado ao voltar a fechado, tipos de exceção, recuperabilidade, sondagem por verificação de saúde, diferenciação de recursos (shards), abertura acelerada, quando não usar.
- microservices.io, "Pattern: Circuit Breaker" — https://microservices.io/patterns/reliability/circuit-breaker.html — embasa: contexto de chamadas síncronas entre serviços, esgotamento de threads e dificuldade de escolher timeouts sem falsos positivos.
- Resilience4j, "Getting started" (ordem dos decoradores) — https://resilience4j.readme.io/docs/getting-started-3 — embasa: ordem padrão com a retentativa envolvendo o disjuntor, e a ordem inversa como opção configurável.
- Microsoft Learn, "Build resilient HTTP apps: Key development patterns" — https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience — embasa: cadeia padrão, de fora para dentro: limite de concorrência, prazo total, retentativa, disjuntor, timeout por tentativa; na cadeia com requisições redundantes, o limite de concorrência fica dentro da repetição, antes do disjuntor.
