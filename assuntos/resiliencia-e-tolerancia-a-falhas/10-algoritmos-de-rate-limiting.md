---
assunto: resiliencia-e-tolerancia-a-falhas
topico: algoritmos-de-rate-limiting
resumo: Funcionamento, garantias, custo por chave e implementação distribuída dos algoritmos de limitação de taxa e de concorrência.
quando_ler: ao escolher ou implementar o algoritmo de um limitador de taxa ou de concorrência, local ou distribuído
relacionados: [resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao, resiliencia-e-tolerancia-a-falhas/12-load-shedding, apis-e-contratos, multi-tenancy]
---
# Algoritmos de rate limiting

## Conceitos

**Limitador de taxa** decide, para cada unidade de trabalho que chega associada a uma **chave** (cliente, token, origem, rota, recurso), se ela passa agora, espera ou é rejeitada, de modo que o volume admitido respeite uma taxa média `r` (unidades por segundo) e uma tolerância a rajadas `B` (unidades). O algoritmo é o mecanismo; a escolha de chave, de limites e de ação em caso de excesso é política (ver [Rate limiting como proteção do sistema](./11-rate-limiting-como-protecao.md)). O contrato exposto ao cliente (cabeçalhos, códigos, quotas) está em [apis-e-contratos](../apis-e-contratos/). Descarte por saturação global está em [Load shedding](./12-load-shedding.md).

**Dois parâmetros, duas perguntas.** Todo limitador sério responde: qual a taxa sustentada e quanto de rajada tolera. Algoritmos diferem em (a) como expressam essas duas grandezas, (b) o pior caso que admitem num intervalo, (c) estado por chave, (d) se suavizam a saída ou apenas decidem admitir/negar.

**Envelope de admissão.** Para um intervalo qualquer de duração `t`, um balde de fichas (capacidade `B`, taxa `r`) admite no máximo `B + r·t`. Essa é a referência para comparar algoritmos.

### Famílias

1. **Balde de fichas (token bucket).** O balde tem capacidade `B` e recebe fichas à taxa `r`, sem passar de `B`. Cada unidade consome fichas (1 ou custo proporcional ao trabalho); sem fichas suficientes, é negada (ou espera). Permite rajada de até `B` instantaneamente e depois converge a `r`. Estado: `(fichas, instante_da_última_atualização)`. O reabastecimento é calculado de forma preguiçosa na chegada: `fichas = min(B, fichas + r · (agora − último))`. Não há processo de fundo.
2. **Balde furado como medidor (leaky bucket as meter).** Um contador de nível sobe a cada unidade e vaza à taxa `r`; se o nível passaria de `B`, nega. É o espelho matemático do balde de fichas (nível = `B − fichas`): mesmo conjunto de sequências admitidas. A diferença é só de vocabulário.
3. **Balde furado como fila (leaky bucket as queue).** Unidades entram numa fila FIFO de tamanho `B` e saem a taxa constante `r`; fila cheia rejeita. Não deixa passar rajada: **suaviza a saída** ao custo de latência de espera, e rajadas antigas podem ocupar a fila e fazer unidades recentes serem rejeitadas. Serve quando o destino exige fluxo uniforme, não quando o cliente espera resposta imediata.
4. **Algoritmo genérico de taxa de células (GCRA).** Formulação do balde furado que guarda **um único valor** por chave: o **instante teórico de chegada** (TAT, o momento em que o balde "esvaziaria"). Parâmetros: intervalo de emissão `T = 1/r` e tolerância `τ ≈ (B − 1)·T`. Uma unidade que chega em `agora` é admitida se `TAT − τ ≤ agora`; ao admitir, `TAT = max(TAT, agora) + T`. Admite exatamente as mesmas sequências do balde de fichas/medidor com `B−1 = τ/T`, com estado mínimo e sem reabastecimento.
5. **Janela fixa (fixed window counter).** Um contador por janela alinhada ao relógio (ex.: por minuto); zera a cada janela. Barato e atômico (um incremento). **Problema de borda**: `L` unidades no fim da janela `k` e `L` no início da `k+1` passam em instantes consecutivos, ou seja, até `2L` num intervalo curto, o dobro do limite declarado.
6. **Janela deslizante por registro (sliding window log).** Guarda o instante de cada unidade admitida; a cada chegada, descarta os que saíram da janela e conta o restante. Exato, mas memória O(L) por chave e custo de limpeza por requisição; guardar também rejeitadas (variante comum) piora o consumo sob ataque.
7. **Janela deslizante por contador ponderado (sliding window counter).** Dois contadores (janela atual `c`, anterior `p`). Estimativa: `taxa ≈ p · (1 − f) + c`, em que `f` é a fração já decorrida da janela atual. Ex.: limite 50/min, anterior 42, atual 18, decorridos 15 s: `42·0,75 + 18 = 49,5`. Pressupõe distribuição uniforme na janela anterior; é aproximação, com erro pequeno na prática (a medição pública citada em Referências encontrou erro médio de 6% na taxa e 0,003% de decisões erradas em centenas de milhões de requisições). Estado: 2 inteiros.
8. **Janela deslizante por sub-janelas (bucketed sliding window).** Divide a janela em `n` sub-janelas (ex.: 60) com um contador cada e soma as que cobrem a janela. Erro limitado a `1/n` da janela; memória O(n) por chave, bem menor que o registro. Para não subcontar quando o instante não alinha com a sub-janela, somar a sub-janela parcial extra (pende para o lado rígido).
9. **Marcadores de três cores, de taxa única e de taxa dupla (medidores de tráfego).** Dois baldes de fichas encadeiam compromisso e excesso: no de taxa única, o transbordo do balde comprometido (`CBS`) enche o balde de excesso (`EBS`); no de taxa dupla, um balde de pico (`PIR/PBS`) e um comprometido (`CIR/CBS`). Resultado em três classes: conforme (verde), excedente tolerado (amarelo), violação (vermelho). Útil para política em camadas: aceitar, aceitar com prioridade baixa/marcar, rejeitar.

### Limite de concorrência versus limite de taxa

- **Taxa** limita chegadas por unidade de tempo. **Concorrência** limita o número de unidades **em andamento**. Pela lei de Little, `L = λ · W`: concorrência = taxa × latência. Com `W` constante, os dois são equivalentes; quando `W` sobe (dependência lenta, contenção), um limite de taxa continua admitindo `λ` e a concorrência cresce sem teto, enquanto um limite de concorrência **reduz a taxa admitida automaticamente**.
- Implementação: conjunto das permissões ativas por chave; a entrada insere uma permissão e a saída a remove. Exige **liberação garantida** (finally/desistência/timeout) e **prazo de validade em cada permissão** (lease), para recuperar a vaga quando o processo morre. Um TTL no contador inteiro não serve: renovado a cada entrada, nunca vence sob tráfego contínuo e as permissões vazadas se acumulam; contado desde a criação, zera com trabalhos ainda em andamento e admite acima do limite.
- Use taxa para proteger orçamento (custo, quota, abuso); concorrência para proteger recursos que saturam por contenção (CPU, conexões, trabalho caro e lento). Muitos sistemas usam os dois em camadas. Ver também [Bulkhead e isolamento de recursos](./08-bulkhead-e-isolamento-de-recursos.md).

### Propriedades comparadas

| Algoritmo | Rajada | Pior caso num intervalo | Estado por chave | Custo por decisão | Suaviza saída |
|---|---|---|---|---|---|
| Balde de fichas | até `B` | `B + r·t` | 2 valores | O(1) | não |
| Balde furado medidor / GCRA | até `B` | `B + r·t` | 1 valor (GCRA) | O(1) | não |
| Balde furado fila | nenhuma (enfileira) | `r·t` | fila de até `B` | O(1) + espera | sim |
| Janela fixa | até `L` por janela | `2L` na borda | 1 contador | O(1), 1 incremento | não |
| Registro deslizante | exata | `L` | O(L) instantes | O(L) limpeza | não |
| Contador ponderado | quase exata | ≈ `L` (aprox.) | 2 contadores | O(1) | não |
| Sub-janelas | erro ≤ `1/n` | ≈ `L(1 + 1/n)` | n contadores | O(n) | não |

### Distribuição do limite

Com várias instâncias, o estado do limitador precisa ser compartilhado ou repartido. Três estratégias:

1. **Contador/estado central atômico** (armazenamento em memória compartilhado): decisão exata, ao custo de uma ida e volta por requisição, de um ponto de falha e de latência. Operações compostas (ler, calcular, gravar) **não são atômicas** por padrão: duas requisições concorrentes leem o mesmo valor e ambas escrevem, e o limite vaza. Soluções: operação atômica nativa do armazenamento (incremento atômico, que serve janela fixa e contador ponderado), script executado de forma atômica no servidor, ou formulação de um único valor (GCRA) com comparação e troca (CAS).
2. **Contagem local com sincronização aproximada**: cada instância decide com estado local e reconcilia periodicamente (ou por eventos) com os pares/centro. Latência quase nula e sem ponto único; o excesso possível é limitado por `instâncias × taxa local × intervalo de sincronização`. Variante: cada instância recebe do centro uma **fatia de fichas** (lease de quota) e só volta ao centro ao esgotá-la. Variante: partições de capacidade com exclusão mútua distribuída por lease de curta duração.
3. **Afinidade de chave**: roteamento determinístico da chave para uma instância (hash consistente ou roteamento por origem) para que o contador seja local e exato; perde precisão quando a topologia muda e concentra carga em chaves quentes.

Padrão de menor impacto na latência: **contagem fora do caminho da requisição** (incremento assíncrono) e, ao ultrapassar o limite, gravar um **marcador de mitigação com prazo de fim** que as instâncias cacheiam localmente; o caminho quente só consulta o marcador.

Relógio: em estado central, usar o relógio do próprio armazenamento, não o das instâncias; desvio entre máquinas gera falsos positivos/negativos em algoritmos baseados em instantes (GCRA, registro, sub-janelas).

## Regras

1. **DEVE** definir o limite com dois números explícitos, taxa sustentada e rajada máxima, e documentar o pior caso admitido num intervalo (`B + r·t` ou `2L`). Porque: sem o pior caso, o dimensionamento do recurso protegido é adivinhação.
2. **DEVE** escolher o algoritmo pelo comportamento de rajada exigido, não por familiaridade: rajada tolerada, token bucket/GCRA; saída uniforme, balde furado fila; aproximação barata de janela, contador ponderado; exatidão, registro (só com limite baixo). Porque: cada um admite sequências diferentes.
3. **DEVE** tornar a atualização de estado atômica (incremento atômico, script atômico ou CAS sobre valor único). Porque: ler-calcular-gravar concorrente deixa passar mais que o limite.
4. **DEVE** calcular o reabastecimento de forma preguiçosa na chegada (ou usar GCRA), sem processo de fundo por chave. Porque: tarefas periódicas por balde não escalam e, se atrasam, rejeitam indevidamente.
5. **DEVE** definir TTL/expiração do estado por chave igual ao tempo para o balde voltar ao cheio (ou ao fim da janela). Porque: sem expiração, chaves inativas ou aleatórias consomem memória indefinidamente.
6. **DEVE** liberar a permissão de concorrência em todos os caminhos de saída e dar prazo de validade a cada permissão (não ao contador), maior que o prazo máximo do trabalho. Porque: queda sem liberação prende a vaga; TTL no contador não a recupera sob tráfego contínuo.
7. **DEVE** decidir explicitamente o comportamento quando o armazenamento do limitador falha (abrir ou fechar) e ter chave de desligamento do limitador. Porque: o limitador não pode ser a causa de indisponibilidade; abrir é o padrão para proteção de capacidade, fechar só quando o limite é requisito de segurança/custo.
8. **DEVE** lançar um novo limitador primeiro em modo observação (calcula e registra o que bloquearia, sem aplicar). Porque: limites mal calibrados derrubam tráfego legítimo.
9. **DEVERIA** preferir contador ponderado ou sub-janelas à janela fixa quando o limite protege capacidade. Porque: a borda de janela fixa permite o dobro do limite justamente nos picos.
10. **DEVERIA** preferir GCRA ou balde de fichas de estado único quando o armazenamento é compartilhado. Porque: um valor por chave, uma operação atômica, menor memória.
11. **DEVERIA** cobrar custo proporcional ao trabalho (fichas por unidade, não 1 fixo) quando as operações têm custos muito diferentes. Porque: taxa de requisições ignora requisições caras.
12. **DEVERIA** combinar limite de taxa com limite de concorrência em dependências cuja latência varia. Porque: a taxa não reage ao aumento de latência; a concorrência sim.
13. **DEVERIA** usar contagem local com sincronização aproximada, ou fatias de quota, quando a latência do centro é inaceitável, e dimensionar o excesso máximo toleravel. Porque: troca precisão limitada por latência e disponibilidade.
14. **EVITAR** janela fixa para proteger capacidade e registro deslizante para limites altos ou chaves de cardinalidade ilimitada. Porque: dobro na borda; memória O(L) por chave.
15. **EVITAR** relógios de instâncias diferentes como fonte de tempo em estado compartilhado. Porque: desvio produz decisões inconsistentes.
16. **EVITAR** balde furado como fila para tráfego interativo. Porque: a espera na fila vira latência, e rajadas antigas fazem requisições novas serem rejeitadas.
17. **EVITAR** fixar a precisão como requisito absoluto por padrão. Porque: erro de poucos por cento é aceitável em proteção de capacidade e custa muito menos em memória e latência.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Rajadas curtas são legítimas e o destino as absorve | Balde de fichas ou GCRA com `B` ajustado | Balde furado fila ou `B` pequeno |
| O destino exige fluxo uniforme e tolera atraso | Balde furado fila (com fila limitada e prazo de espera) | Medidor: balde de fichas |
| Estado em armazenamento compartilhado, uma operação por decisão | GCRA (1 valor + CAS) ou incremento atômico em contador | Script atômico para balde de fichas |
| Só há incremento atômico disponível | Contador ponderado (2 contadores) | Sub-janelas |
| Precisão exata e limite baixo (dezenas) | Registro deslizante | Contador ponderado |
| Cardinalidade de chaves muito grande ou adversária | Contador ponderado/GCRA com TTL; estado de poucos bytes | Limitar por camada antes (origem, depois cliente) |
| Operações com custo heterogêneo | Fichas proporcionais ao custo | Classes de rota com limites próprios |
| Latência do destino varia ou recurso satura por contenção | Limite de concorrência (+ taxa) | Apenas taxa |
| Latência do estado central é inaceitável | Local com sincronização aproximada ou fatias de quota | Central atômico |
| Precisão global estrita é requisito (custo, segurança) | Central atômico, afinidade de chave ou fechar em falha | Aceitar excesso limitado |
| Tráfego de um cliente cai sempre no mesmo ponto de presença | Estado isolado por ponto de presença, sem centro global | Estado central |
| Prioridades entre conforme/excedente | Dois baldes (medidor de três cores) | Um balde, regra binária |

> Nota (posição minoritária): parte das fontes de entrevistas e livros didáticos trata balde de fichas e balde furado como algoritmos distintos e aponta como defeito comum a dificuldade de ajustar dois parâmetros. A posição adotada aqui é a da literatura de redes: o balde furado como medidor e o balde de fichas aceitam as mesmas sequências, e só o balde furado como fila (com atraso) é comportamentalmente diferente. Outra divergência: há quem prefira janela deslizante por registro por exatidão; a posição dominante em escala é a aproximação com contadores.

> Nota (posição minoritária): uma fonte pública sobre limitação de abuso recomenda não sinalizar a rejeição ao atacante (descartar silenciosamente) para que não troque de identidade. Isso é política de abuso, não algoritmo; a posição dominante é sinalizar a rejeição ao cliente legítimo (ver [Rate limiting como proteção do sistema](./11-rate-limiting-como-protecao.md)).

## Checklist

**Ao planejar**

- [ ] Taxa sustentada, rajada e unidade de custo definidas e justificadas pela capacidade do recurso protegido.
- [ ] Pior caso por intervalo calculado e comparado à capacidade.
- [ ] Algoritmo escolhido conforme a tabela de decisão, com a razão registrada.
- [ ] Chave de limitação, cardinalidade esperada e adversária estimadas; TTL de estado definido.
- [ ] Estratégia de distribuição escolhida (central, local sincronizado, afinidade) e excesso máximo tolerado calculado.
- [ ] Atomicidade da atualização de estado definida.
- [ ] Fonte de tempo definida (relógio do armazenamento).
- [ ] Política de falha do limitador (abrir/fechar) e chave de desligamento definidas.
- [ ] Necessidade de limite de concorrência avaliada.
- [ ] Plano de lançamento em modo observação antes de aplicar.

**Ao revisar**

- [ ] Nenhum fluxo ler-calcular-gravar sem atomicidade.
- [ ] Reabastecimento preguiçoso, sem tarefas de fundo por chave.
- [ ] Estado de chaves inativas expira.
- [ ] Permissões de concorrência liberadas em todos os caminhos, cada uma com prazo de validade próprio.
- [ ] Teste de borda: rajada no fim e no início de janela não excede o pior caso declarado.
- [ ] Teste de concorrência: N requisições simultâneas não ultrapassam o limite além da tolerância documentada.
- [ ] Teste de falha do armazenamento do limitador confirma o comportamento escolhido.
- [ ] Métricas de admitidos, negados e negados em modo observação por chave/classe.
- [ ] Latência do limitador no caminho quente medida e dentro do orçamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Picos de até o dobro do limite logo após a virada de janela | Trocar janela fixa por contador ponderado ou sub-janelas |
| Limite ultrapassado sob carga concorrente, correto em teste sequencial | Tornar a atualização atômica (incremento, script, CAS) |
| Memória do limitador cresce com o tempo ou com ataques de chaves aleatórias | TTL por chave; estado compacto; limitar por camada de origem |
| Memória alta por chave em limites de milhares por janela | Sair do registro deslizante para contador ponderado/sub-janelas |
| Requisições legítimas rejeitadas após fila antiga cheia | Não usar balde furado fila para tráfego interativo; balde de fichas |
| Dependência lenta continua recebendo a taxa nominal e satura | Acrescentar limite de concorrência |
| Chaves de concorrência "presas" após crash | Prazo de validade por permissão (não no contador) e liberação em finally |
| Falha do armazenamento do limitador derruba a API | Política de abrir em falha, timeout curto, desligamento por chave |
| Decisões inconsistentes entre instâncias, falsos bloqueios | Fonte de tempo única (armazenamento) ou algoritmo sem instantes |
| Limite global estoura com N instâncias, cada uma com o limite cheio | Dividir o limite entre instâncias, usar fatias de quota ou estado central |
| Limitador novo bloqueia tráfego legítimo no dia do lançamento | Modo observação, depois aplicação gradual |
| Todas as requisições custam 1 mas uma rota consome 100x | Custo em fichas proporcional ao trabalho |
| Processo de fundo "pinga" fichas e atrasa sob carga | Reabastecimento preguiçoso ou GCRA |

## Exemplo agnóstico

```
// GCRA: um valor por chave. T = 1/taxa; tau = (rajada - 1) * T
function permitir(chave, custo = 1):
    agora = relogio_do_armazenamento()
    repetir ate sucesso:
        tat = ler(chave) ou agora
        novo_tat = max(tat, agora) + custo * T
        se novo_tat - agora > tau + T:         // balde excederia a capacidade
            retornar NEGADO(espera = novo_tat - agora - (tau + T))
        se comparar_e_trocar(chave, esperado=tat, novo=novo_tat, ttl=tau + T):
            retornar ADMITIDO

// Balde de fichas (estado: fichas, ultimo), executado atomicamente
function permitir_balde(chave, custo = 1):
    atomico:
        (fichas, ultimo) = ler(chave) ou (B, agora)
        fichas = min(B, fichas + r * (agora - ultimo))
        se fichas < custo: gravar(chave, fichas, agora); retornar NEGADO
        gravar(chave, fichas - custo, agora, ttl = (B - fichas + custo) / r)
        retornar ADMITIDO

// Janela deslizante com contador ponderado
function permitir_janela(chave, L, janela):
    k = piso(agora / janela); f = (agora - k*janela) / janela
    p = ler(chave, k - 1) ou 0
    c = incrementar_e_ler(chave, k, ttl = 2 * janela)
    se p * (1 - f) + c > L: retornar NEGADO   // incrementa mesmo negado: simples, pende ao rigor
    retornar ADMITIDO

// Limite de concorrencia com lease por permissao (conjunto ordenado: id -> instante de expiracao)
// PRAZO_PERMISSAO > prazo_maximo_do_trabalho, senao a vaga volta com o trabalho ainda em curso
function executar_limitado(chave, maximo, trabalho):
    id = identificador_unico()
    atomico:
        agora = relogio_do_armazenamento()
        remover_expirados(chave, ate = agora)          // recupera vagas de processos que morreram
        admitido = contar(chave) < maximo
        se admitido:
            inserir(chave, id, expira = agora + PRAZO_PERMISSAO)
            definir_ttl(chave, PRAZO_PERMISSAO)        // so limpa a chave ociosa; nao decide a vaga
    se nao admitido: retornar REJEITADO
    tentar: retornar trabalho(prazo = prazo_maximo_do_trabalho)
    finalmente: remover(chave, id)                     // remover id ja expirado nao tem efeito
```

Cálculo de exemplo: `r = 10/s`, `B = 20`. Em 3 s o máximo admitido é `20 + 10·3 = 50`. Com janela fixa de 1 s e `L = 10`, a borda permite 20 em ~0 s de intervalo.

## Referências

**Livros**

- Alex Xu, *System Design Interview: An Insider's Guide*, cap. "Design a Rate Limiter" — https://bytebytego.com/courses/system-design-interview/design-a-rate-limiter — embasa: parâmetros, prós e contras de balde de fichas, balde furado, janela fixa, registro e contador deslizante; fórmula do contador ponderado; condição de corrida e sincronização distribuída (página do curso do próprio autor, resumo do capítulo).
- Andrew S. Tanenbaum, *Computer Networks*, seção sobre traffic shaping (leaky bucket e token bucket) — (não aberto: citado por conhecimento consolidado) — embasa: balde furado como suavizador de saída e balde de fichas como permissão de rajada; confirmado também pelas RFC 2697/2698 abertas abaixo.

**Artigos/papers**

- IETF, RFC 2697, *A Single Rate Three Color Marker* — https://www.rfc-editor.org/rfc/rfc2697 — embasa: dois baldes (CBS, EBS) com transbordo, cores verde/amarelo/vermelho.
- IETF, RFC 2698, *A Two Rate Three Color Marker* — https://www.rfc-editor.org/rfc/rfc2698 — embasa: baldes de pico e comprometido, decisão por cor.

**Blogs**

- Paul Tarjan, Stripe Blog, *Scaling your API with rate limiters* — https://stripe.com/blog/rate-limiters — embasa: balde de fichas, limitador de concorrência, falhar aberto, chave de desligamento, lançamento em modo observação.
- Paul Tarjan, código do limitador de requisições concorrentes ligado ao artigo acima — https://gist.github.com/ptarjan/e38f45f2dfe601419ca3af937fff574d — embasa: conjunto ordenado com uma entrada datada por requisição, remoção das vencidas antes de contar, inserção só abaixo do limite e remoção ao terminar.
- Cloudflare Blog, *How we built rate limiting capable of scaling to millions of domains* — https://blog.cloudflare.com/counting-things-a-lot-of-different-things/ — embasa: contador deslizante ponderado, exemplo numérico, medição de erro, contagem assíncrona fora do caminho da requisição, marcador de mitigação em cache, isolamento por ponto de presença.
- Figma Blog, *An alternative approach to rate limiting* — https://www.figma.com/blog/an-alternative-approach-to-rate-limiting/ — embasa: condição de corrida no balde de fichas, sub-janelas, estimativa de memória registro versus contadores, rejeição silenciosa (nota minoritária).
- Brandur Leach, *Rate Limiting, Cells, and GCRA* — https://brandur.org/rate-limiting — embasa: GCRA com um valor (TAT), vantagem sobre balde furado com processo de fundo, relógio do armazenamento contra desvio.

**Sites/guias de referência**

- Azure Architecture Center, *Rate Limiting pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/rate-limiting-pattern — embasa: partições de capacidade com lease distribuído, limite de concorrência quando o gargalo não é a taxa, coordenação com retentativas.
- Google Cloud Architecture Center, *Rate-limiting strategies and techniques* — https://docs.cloud.google.com/architecture/rate-limiting-strategies-techniques — embasa apenas o enquadramento geral (quotas por projeto, proteção contra sobrecarga e custo); a página não detalha os algoritmos.
