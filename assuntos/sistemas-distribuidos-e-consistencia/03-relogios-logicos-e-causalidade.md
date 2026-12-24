---
assunto: "sistemas-distribuidos-e-consistencia"
topico: "relogios-logicos-e-causalidade"
resumo: "Como capturar ordem e causalidade sem tempo físico confiável: aconteceu-antes, relógios de Lamport, vetoriais, vetores de versão (com pontos), relógios híbridos, cortes consistentes e custo dos metadados."
quando_ler: "ao decidir como detectar escritas concorrentes em dados replicados, ao projetar timestamps de eventos ou versões, ou ao escolher entre tempo físico, contador lógico e relógio híbrido."
relacionados: [sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo, sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/19-crdts, sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes]
---
# Relógios lógicos e causalidade

Escopo: representar e comparar ordem causal entre eventos e versões. Sincronização e erro de relógios físicos estão em [02-relogios-fisicos-e-incerteza-de-tempo](./02-relogios-fisicos-e-incerteza-de-tempo.md). Difusão e ordenação total de mensagens estão em [04-ordenacao-de-eventos-e-difusao](./04-ordenacao-de-eventos-e-difusao.md). O que fazer depois de detectar um conflito está em [10-conflitos-em-replicacao-multi-lider-e-sem-lider](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md) e [19-crdts](./19-crdts.md).

## Conceitos

### Aconteceu-antes e concorrência

- **Evento**: ação atômica em um nó (passo local, envio ou recebimento de mensagem). Em dados replicados, também uma escrita aceita por uma réplica.
- **Aconteceu-antes (`a → b`)**: menor relação que satisfaz (1) `a` e `b` no mesmo nó e `a` ocorre antes de `b`; (2) `a` é o envio de uma mensagem e `b` é o recebimento dela; (3) transitividade. É uma ordem parcial estrita (irreflexiva, transitiva).
- **Concorrentes (`a ‖ b`)**: nem `a → b` nem `b → a`. Significa "um não podia saber do outro", não "ocorreram no mesmo instante". Duas operações separadas por horas podem ser concorrentes se uma rede interrompida impediu que uma conhecesse a outra; duas operações quase simultâneas não são concorrentes se uma leu o resultado da outra.
- `→` é **causalidade potencial**: `a → b` diz que `a` pode ter influenciado `b`, não que influenciou. O sistema não sabe a semântica da aplicação, só o fluxo de informação.
- Para qualquer par de eventos há exatamente três casos: `a → b`, `b → a` ou `a ‖ b`. Se `a → b`, o posterior deve sobrescrever o anterior. Se `a ‖ b`, há conflito a resolver (fora do escopo aqui).
- O tempo físico não serve como definição: relógios físicos sincronizados podem atribuir ao efeito um timestamp menor que o da causa quando os nós têm erros de relógio distintos. Veja o erro em [02-relogios-fisicos-e-incerteza-de-tempo](./02-relogios-fisicos-e-incerteza-de-tempo.md).

### Relógio lógico (condição de relógio)
Um relógio lógico atribui a cada evento `e` um timestamp `C(e)` de um conjunto parcialmente ordenado. Propriedades que se querem:

- **Consistência com causalidade** (condição de relógio): `a → b ⇒ C(a) < C(b)`.
- **Caracterização de causalidade** (recíproca): `C(a) < C(b) ⇒ a → b`. Só relógios que a satisfazem permitem detectar concorrência.

### Relógio de Lamport

- Um contador inteiro por nó. Evento local: `t := t + 1`. Envio: incrementa e anexa `t`. Recebimento: `t := max(t, t_msg) + 1`.
- Garante consistência: `a → b ⇒ L(a) < L(b)`. **Não** garante a recíproca: `L(a) < L(b)` é compatível com `a → b` ou `a ‖ b`. Dois eventos distintos podem ter o mesmo valor.
- Responde: "`b` pode ter causado `a`?" Se `L(a) < L(b)`, então `b → a` é impossível. Não responde: "são concorrentes?" nem "um causou o outro?".
- **Ordem total derivada**: comparar o par `(L, id_do_nó)` lexicograficamente. É uma extensão linear de `→` (respeita toda causalidade), mas ordena concorrentes de modo arbitrário (determinístico, porém sem significado). Usar essa ordem para ordenar eventos com efeito colateral exige saber quando nenhum evento menor ainda vai chegar, que é o assunto de [04-ordenacao-de-eventos-e-difusao](./04-ordenacao-de-eventos-e-difusao.md).
- Custo: O(1) inteiros por timestamp e por mensagem. Pressupõe nós que não perdem o contador; com recuperação após falha, o contador precisa estar em armazenamento durável, ou o nó reaparece com identidade/época nova.

### Relógio vetorial

- Um vetor de contadores, uma entrada por nó `T[1..n]`. Evento local em `i`: `T[i] += 1`. Envio: incrementa `T[i]` e anexa `T`. Recebimento: `T[j] := max(T[j], T_msg[j])` para todo `j`, depois `T[i] += 1`.
- A entrada `T[j]` é "quantos eventos do nó `j` este evento conhece (inclui indiretamente, por transitividade)". O vetor representa o conjunto `{e} ∪ {a | a → e}`.
- Ordem: `V ≤ V'` se todas as entradas são `≤`; `V < V'` se `≤` e diferentes; `V ‖ V'` se nenhum `≤` o outro.
- Caracteriza exatamente a causalidade: `V(a) < V(b) ⇔ a → b`; `V(a) ‖ V(b) ⇔ a ‖ b`; `V(a) = V(b) ⇔ a = b`.
- Custo: O(n) inteiros por evento e por mensagem. Resultado clássico da literatura (Charron-Bost): para caracterizar causalidade de forma exata em geral, são necessárias n entradas; não existe truque geral de relógio vetorial menor.
- Não confundir com o vetor usado na difusão causal (em que cada entrada conta mensagens entregues de cada remetente, não eventos); veja [04-ordenacao-de-eventos-e-difusao](./04-ordenacao-de-eventos-e-difusao.md).

### Vetor de versão

- Mesma estrutura (mapa de identificador de réplica para contador) com **propósito diferente**: comparar estados de réplicas de um item de dado, não ordenar todos os eventos de uma computação. Regras de atualização diferem: só **atualizações** do item incrementam o contador da réplica que as aceita; envio e recebimento de mensagens não geram eventos; sincronização entre réplicas faz o máximo por entrada.
- Resultado da comparação entre duas versões: iguais, uma domina a outra (a dominada é obsoleta e pode ser descartada), ou concorrentes (ambas devem ser mantidas até haver merge).
- Variantes na literatura tratam tamanho e escala: vetores de versão concisos, limitados, selos de versão e relógios de árvore de intervalos (população dinâmica de identificadores), e vetores de versão com ponto.

### Quem é o "ator" (identificador de entrada)

| Identificador da entrada | Efeito | Problema |
|---|---|---|
| Cliente | Metadado cresce com o número de clientes (potencialmente ilimitado). | Exige que cada cliente nunca reutilize um contador: se ler um vetor velho (ou reiniciar sem estado) e reemitir o mesmo ou menor evento, o sistema descarta como "já visto" dado novo (escrita perdida). Exige ler as próprias escritas. |
| Réplica/servidor que coordena a escrita | Metadado limitado ao grau de replicação. | Sem ponto, dois clientes que escrevem a partir do mesmo contexto na mesma réplica são vistos como sequenciais (perda de escrita) ou, com a regra conservadora de falsa concorrência, geram irmãos em excesso. |
| Réplica + **ponto** | Metadado limitado ao grau de replicação e sem falsa concorrência. | Implementação mais sutil; exige armazenar o ponto por valor. |

### Vetor de versão com ponto (dotted version vector)

- Cada valor armazenado recebe um **ponto** `(réplica, n)`: o evento exato de sua criação. O **contexto** (vetor comum) resume o que o cliente já viu.
- Escrita chega com contexto `ctx` à réplica `r`: novo contador `n = max do contador de r na réplica e em ctx` + 1; o novo valor recebe o ponto `(r, n)`; todos os valores armazenados cujo ponto é coberto por `ctx` (`ctx[id] ≥ n_ponto`) são removidos (foram vistos e mesclados); os demais permanecem como irmãos concorrentes.
- Captura causalidade completa entre escritas, com metadado linear no número de réplicas que registram atualizações do item, não no número de clientes nem de atualizações.

### Relógio lógico híbrido (HLC)

- Timestamp `(l, c)`: `l` acompanha o maior tempo físico visto (próprio ou recebido); `c` é um contador que desempata eventos com mesmo `l`. Comparação lexicográfica.
- Requisitos satisfeitos: (1) `e → f ⇒ hlc(e) < hlc(f)`; (2) O(1) inteiros por timestamp; (3) tamanho limitado; (4) `|l − pt|` limitado pelo erro máximo de relógio `ε` (ou seja, `l` fica próximo do tempo físico `pt`).
- Algoritmo (pseudocódigo; `pt()` lê o relógio físico do nó):
```
inicial: l := 0; c := 0
evento local ou envio:
  l_antigo := l
  l := max(l_antigo, pt())
  se l == l_antigo: c := c + 1  senão: c := 0
  timestamp := (l, c)
recebimento de mensagem com (l_m, c_m):
  l_antigo := l
  l := max(l_antigo, l_m, pt())
  se l == l_antigo == l_m: c := max(c, c_m) + 1
  senão se l == l_antigo:  c := c + 1
  senão se l == l_m:       c := c_m + 1
  senão:                   c := 0
  timestamp := (l, c)
```
- Garantias: se o relógio físico avança ao menos 1 unidade entre eventos de um nó, `c < N·(ε+1)`; com latência de mensagem mínima suficiente para o relógio avançar `d`, `c < ε/d + 1` (N = número de nós). Na prática `c` costuma ficar em um dígito.
- Uma versão ingênua (`l := max(l+1, l_m+1, pt)`, só um escalar) satisfaz causalidade mas **não** limita `|l − pt|` (laços de mensagens fazem `l` correr sem limite à frente do tempo físico).
- Representação compacta usual: 64 bits, com 48 para a parte física (resolução de microssegundos) e 16 para o contador.
- Preserva causalidade em um sentido apenas: `e → f ⇒ hlc(e) < hlc(f)`. Como Lamport, **não** detecta concorrência. Ganho sobre Lamport: o timestamp tem significado físico aproximado, serve de "tempo de leitura" e de limite de snapshot.
- Resiliência: se `l_m` recebido excede `pt()` local por mais do que um limite configurado, o nó rejeita a mensagem em vez de arrastar o relógio à frente (evita que um nó com relógio corrompido contamine todos).

### Corte consistente e snapshot global

- **Corte**: um conjunto de eventos fechado à esquerda em cada nó (um prefixo do histórico de cada nó). **Consistente** se, para todo evento no corte, todos os seus predecessores por `→` também estão no corte; equivalentemente, nenhuma mensagem é recebida dentro do corte e enviada fora dele.
- Com vetores: tomando em cada nó `i` o vetor `V_i` do último evento dentro do corte, o corte é consistente se e somente se `V_i[j] ≤ V_j[j]` para todo par `i, j` (nenhum nó conhece mais eventos de `j` do que `j` registrou no corte).
- Estado global registrado em um corte inconsistente pode ser um estado que o sistema nunca poderia ter visitado (efeito sem causa).
- **Snapshot de Chandy-Lamport** (sem relógio, com marcadores; canais FIFO, sem perda): o iniciador registra seu estado e envia um marcador por cada canal de saída. Ao receber o primeiro marcador num canal `c`, um nó registra seu estado, registra o estado de `c` como vazio, e envia marcadores por todos os canais de saída. Ao receber marcador em outro canal `c'` depois de já ter registrado o estado, registra o estado de `c'` como as mensagens recebidas por `c'` desde o registro do estado até o marcador. O resultado é um estado global consistente (possivelmente nunca visitado exatamente, mas alcançável a partir do estado em que o snapshot começou e que alcança o estado em que terminou).
- **Snapshot por relógio híbrido**: ler o estado de cada nó no instante lógico `(l, c)` fixo, tomando o último estado com timestamp `≤` esse valor. Como o HLC respeita `→`, o conjunto de eventos com timestamp `≤ t` é fechado à esquerda: o corte é consistente, sem coordenação. Detalhe prático: o nó só pode responder a leitura em `t` depois que o seu HLC (não apenas `pt()`) passou de `t` e que as escritas já carimbadas com timestamp `≤ t` terminaram; senão, um evento com timestamp menor ou igual a `t` ainda pode aparecer depois da resposta.

### Relógios físicos, lógicos e híbridos: o que cada um dá

| Propriedade | Físico | Lamport | Vetorial / vetor de versão | Híbrido (HLC) |
|---|---|---|---|---|
| `a → b ⇒ ts(a) < ts(b)` | Não garante (depende do erro) | Sim | Sim | Sim |
| `ts(a) < ts(b) ⇒ a → b` (detecta concorrência) | Não | Não | Sim | Não |
| Tamanho | O(1) | O(1) | O(n) | O(1) |
| Significado em tempo real | Sim, com erro | Nenhum | Nenhum | Aproximado, limitado por `ε` |
| Precisa de relógio sincronizado | Sim | Não | Não | Sim, para os limites (correção de causalidade não) |

## Regras

1. **DEVE** definir concorrência por ausência de conhecimento causal (`nem a → b nem b → a`), nunca por proximidade de timestamps físicos. Porque: timestamps físicos de nós distintos não ordenam causa e efeito de forma confiável.
2. **DEVE** usar um mecanismo com recíproca (vetor de versão, vetor com ponto ou equivalente) quando a decisão exige distinguir "sobrescreve" de "concorrente". Porque: Lamport e HLC só garantem `a → b ⇒ ts(a) < ts(b)`; `ts(a) < ts(b)` não prova `a → b`.
3. **DEVE** tratar timestamp de Lamport ou HLC como compatível com causalidade e nada além disso. Porque: usar `<` para dizer "um viu o outro" causa descarte silencioso de escritas concorrentes.
4. **DEVE** atribuir identificadores de entrada de vetor a participantes de número limitado e controlado (réplicas), e não a clientes efêmeros. Porque: o metadado cresce com o número de identificadores distintos e identificadores de cliente exigem monotonicidade estrita por cliente.
5. **DEVE**, ao usar identificador de réplica para versionar valores de clientes diferentes, usar pontos (ou equivalente) em vez de apenas incrementar a entrada da réplica. Porque: sem ponto, ou escritas concorrentes na mesma réplica aparecem como sequenciais (perda), ou toda escrita concorrente gera irmãos (explosão).
6. **DEVE** fazer a leitura devolver o contexto causal (vetor) ao cliente e exigir que a escrita o devolva. Porque: é o único meio de o servidor saber o que o cliente viu sem interpretar o valor.
7. **DEVE** tratar escrita sem contexto como concorrente com tudo o que existe. Porque: ela não declara o que sabe; sobrescrever seria assumir conhecimento que não há.
8. **DEVE** manter todos os valores concorrentes (irmãos) até que um merge explícito produza um valor que domine todos, ou aplicar uma política de resolução declarada em [10-conflitos-em-replicacao-multi-lider-e-sem-lider](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md). Porque: descartar um irmão sem política é perda de dado reportada como sucesso.
9. **DEVE** representar remoções como marcadores com versão (lápides) enquanto puder haver irmãos concorrentes. Porque: a união de irmãos ressuscita o item removido em apenas um deles.
10. **DEVE** persistir o contador local (Lamport, vetorial, `(l, c)` do HLC) ou iniciar nova identidade/época ao recuperar de falha. Porque: um contador que volta atrás reemite eventos com timestamps já usados e quebra a condição de relógio.
11. **DEVE**, em HLC, rejeitar (ou limitar) timestamps recebidos cujo `l` exceda o relógio físico local por mais que um desvio máximo configurado. Porque: um único relógio errado à frente puxa o `l` de todos e invalida o limite `|l − pt| ≤ ε`.
12. **DEVE** exigir, em HLC, que o relógio físico lido nunca retroceda dentro do nó (ou aplicar `max` com o `l` atual, como no algoritmo). Porque: sem monotonicidade local a unicidade e a ordem local se perdem.
13. **DEVERIA** preferir HLC a Lamport quando o timestamp também serve de "tempo de leitura" (leituras em um instante passado, expiração, auditoria humana). Porque: `l` é próximo do tempo físico e mantém a causalidade sem espera de incerteza.
14. **DEVERIA** preferir Lamport (ou contador por réplica) quando não há necessidade de significado em tempo real e a ordem total arbitrária por `(contador, id)` basta. Porque: O(1), sem dependência de relógio físico.
15. **DEVERIA** usar corte por marcadores ou por HLC para snapshots globais, em vez de ler cada nó "ao mesmo tempo" por relógio físico. Porque: leitura simultânea por relógio físico pode pegar efeito sem causa.
16. **DEVERIA** limitar o tamanho do vetor pelo grau de replicação e monitorar o número médio de irmãos por item. Porque: ambos são sintomas diretos de metadado ou de falsa concorrência fora de controle.
17. **EVITAR** poda de entradas de vetor sem política que prefira erro para o lado da concorrência. Porque: remover uma entrada pode fazer uma versão parecer dominar outra que ela não conhecia, o que apaga escrita (veja Decisões e Antipadrões).
18. **EVITAR** relógios vetoriais por evento de aplicação com n grande e dinâmico (milhares de nós, clientes). Porque: custo O(n) em espaço e comparação em cada mensagem; use identificadores de réplica, pontos ou estruturas de população dinâmica.
19. **EVITAR** usar último-escritor-vence por timestamp físico como detector de concorrência. Porque: ele força uma ordem arbitrária sobre escritas concorrentes e pode até descartar escritas não concorrentes se os relógios divergirem.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa só de ordem total consistente com causalidade, sem detectar concorrência, sem significado de tempo real | Relógio de Lamport com desempate por identificador de nó | Passe adiante |
| Precisa ordenar e também aproximar tempo real (leitura em instante, expiração, depuração), com relógios físicos razoavelmente sincronizados | HLC, com rejeição de `l` fora do desvio máximo | Se os relógios são arbitrariamente ruins, Lamport |
| Precisa distinguir "sobrescreve" de "concorrente" para um item replicado | Vetor de versão por item, com identificadores de réplica | Se aceita perder escritas concorrentes, escolha política explícita de descarte (tópico de conflitos) |
| Várias escritas de clientes diferentes entram pela mesma réplica a partir do mesmo estado | Vetor de versão com ponto e contexto devolvido pelo cliente | Sem pontos, aceite falsa concorrência (irmãos extras) como custo consciente |
| População de réplicas é pequena e fixa (até dezenas) | Vetor por réplica sem poda | Ver a próxima linha |
| População de identificadores é grande, dinâmica ou com entradas e saídas frequentes | Estruturas de população dinâmica (selos de versão, relógios de árvore de intervalos), ou reduzir o conjunto de coordenadores de escrita | Poda com idade e limite, aceitando falsa concorrência e evitando falsa ordem |
| Cada cliente é um participante durável com identidade estável e armazenamento próprio (cliente local-first) | Pode usar identificador de cliente se o contador for persistido e nunca reemitido | Caso contrário, não use identificador de cliente |
| Precisa de estado global consistente para depuração, verificação de invariante ou checkpoint | Marcadores (canais FIFO) ou leitura por timestamp HLC fechado | Não use leitura "simultânea" por relógio físico |
| Dois itens tocados por uma transação precisam do mesmo ponto de leitura | Timestamp de leitura HLC (ou físico com incerteza) | Se há transações, ver [13-commit-atomico-e-transacoes-distribuidas](./13-commit-atomico-e-transacoes-distribuidas.md) |
| Precisa de ordem total com bloqueio de entrega ou difusão | Fora do escopo: ver [04-ordenacao-de-eventos-e-difusao](./04-ordenacao-de-eventos-e-difusao.md) | |

> Nota (posição minoritária): parte da literatura e da prática chama vetor de versão de "relógio vetorial" e usa os termos como sinônimos. A posição adotada aqui, dominante entre os pesquisadores do tema, é separar: relógio vetorial ordena eventos de uma computação (inclui eventos de mensagem), vetor de versão compara estados de réplicas (só atualizações). Quando uma documentação de produto diz "relógio vetorial", leia o que ela incrementa e quando.

> Nota (posição minoritária): alguns sistemas de produção usam identificador de cliente por simplicidade e toleram crescimento de metadado e a exigência de leitura das próprias escritas. A posição dominante em desenho para escala é identificador de réplica com pontos.

## Checklist
**Ao planejar**

- [ ] Defini que pergunta o timestamp precisa responder: ordenar (Lamport/HLC), detectar concorrência (vetor) ou aproximar tempo real (HLC).
- [ ] Escolhi os participantes que viram identificadores de entrada e limitei seu número máximo.
- [ ] Defini onde o contexto causal trafega (resposta de leitura e requisição de escrita) e seu formato opaco para o cliente.
- [ ] Defini política para irmãos: quem faz o merge, quando, e o que acontece se o merge falhar.
- [ ] Defini como remoções são representadas (lápides com versão) e quando podem ser descartadas.
- [ ] Defini desvio máximo tolerado de relógio (`ε`) e o comportamento ao exceder (rejeitar, alertar), se usar HLC.
- [ ] Decidi persistência do contador e identidade/época após recuperação de falha.
- [ ] Defini política de poda de metadados, ou justifiquei que não há poda.
- [ ] Defini métrica para irmãos por item e tamanho médio e máximo do vetor.

**Ao revisar**

- [ ] Nenhum código usa `ts(a) < ts(b)` de Lamport ou HLC como prova de que `a` precede `b` causalmente.
- [ ] Nenhuma comparação de versão usa tempo físico para decidir concorrência.
- [ ] Escrita sem contexto cria irmão, não sobrescreve.
- [ ] O servidor remove um valor somente se o contexto recebido cobre seu ponto/versão.
- [ ] Identificadores de entrada não incluem clientes efêmeros nem chaves de alta cardinalidade.
- [ ] O contador sobrevive a reinício, ou o nó muda de identidade/época.
- [ ] Em HLC, há rejeição de `l` muito à frente e leitura do relógio físico é monotônica.
- [ ] Snapshots usam marcadores ou timestamp fechado, nunca leitura por relógio físico "simultâneo".
- [ ] Há teste com escritas concorrentes (mesma réplica, réplicas diferentes), leitura obsoleta, reenvio da mesma escrita e partição.
- [ ] Merge de irmãos é determinístico, comutativo, associativo e idempotente (ver [19-crdts](./19-crdts.md)), ou há justificativa.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Código decide "mais novo" comparando timestamps físicos de nós diferentes e descarta o menor | Vetor de versão para detectar concorrência; só então política explícita. |
| Escritas aceitas e reportadas como sucesso que somem após convergência | Manter irmãos concorrentes; auditar política de descarte. |
| Um único contador por item e múltiplas réplicas aceitando escrita | Vetor com uma entrada por réplica. |
| Identificador de cliente (ou de sessão) como entrada de vetor, vetor cresce sem parar | Identificador de réplica + pontos; ou limitar clientes a participantes duráveis. |
| Cliente reiniciado reemite contador baixo e o sistema ignora a escrita "já vista" | Persistir contador do cliente ou usar identificador de réplica. |
| Contagem de irmãos por item cresce sem parar com poucos clientes | Falta de pontos (falsa concorrência) ou ausência de merge; adotar pontos e merge no cliente de escrita. |
| Item removido reaparece depois do merge | Lápide com versão enquanto houver irmãos concorrentes; coletar só após estabilidade. |
| Poda de entradas antigas e depois valores sobrescritos sem que o cliente os tenha visto | Poda só com política que erre para concorrência (cap com idade e aviso); ou parar de usar o participante podado como coordenador. |
| Tempo lógico usado como identificador único global | Combinar com identificador do nó, ou usar `(contador, id)`. |
| Snapshot por "ler todos os nós às 03:00" | Marcadores (canais FIFO) ou leitura em timestamp HLC fechado. |
| Relógio de nó pula à frente e todos os `l` do HLC pulam junto | Rejeitar mensagens com `l` além de `pt + desvio`; alertar. |
| Contador lógico reinicia em zero após queda | Persistência ou nova época no identificador. |
| Vetor como relógio de evento de toda mensagem de aplicação, em grupo com milhares de nós | Reduzir o conjunto de identificadores a coordenadores de escrita; ou estruturas dinâmicas. |

## Exemplo agnóstico
Item replicado em três réplicas `{A, B, C}`. Cada valor guarda um ponto; o contexto é um vetor.

```
estrutura Item:
  valores: lista de (ponto = (replica, n), dado)   // irmãos atuais
  vetor:   mapa replica -> inteiro                  // tudo que esta réplica conhece

função ler(item) -> (lista de dado, contexto):
  retornar (item.valores.mapa(dado), copia(item.vetor))   // o cliente guarda o contexto

função escrever(item, replica_r, dado_novo, ctx):        // ctx = vazio se cliente não leu
  // 1) novo evento nesta réplica
  n := max(item.vetor[r], ctx[r]) + 1
  item.vetor[r] := n
  ponto := (r, n)
  // 2) remove valores que o cliente já viu (e portanto já mesclou)
  item.valores := item.valores.filtrar(v -> ctx[v.ponto.replica] < v.ponto.n)
  // 3) o novo valor entra como irmão dos que o cliente não viu
  item.valores.adicionar((ponto, dado_novo))
  item.vetor := max_por_entrada(item.vetor, ctx)
  // 4) se há mais de um valor, existem irmãos: o próximo leitor deve fazer merge

função sincronizar(item_local, item_remoto):   // anti-entropia entre réplicas
  uniao := item_local.valores ∪ item_remoto.valores
  uniao := uniao.filtrar(v ->
      // descarta v se o vetor do outro lado já cobre seu ponto e o v não está lá
      não (cobre(item_remoto.vetor, v.ponto) e v ∉ item_remoto.valores) e
      não (cobre(item_local.vetor,  v.ponto) e v ∉ item_local.valores))
  item.valores := uniao
  item.vetor   := max_por_entrada(item_local.vetor, item_remoto.vetor)

função cobre(vetor, (r, n)) := vetor[r] >= n
```

Cenário (carrinho): cliente 1 lê vazio, escreve `{leite}` em A: valor `((A,1), {leite})`, vetor `{A:1}`. Cliente 2 lê vazio e escreve `{ovos}` em A com contexto vazio: `n = max(1, 0) + 1 = 2`, ponto `(A,2)`; `ctx[A] = 0 < 1`, então `{leite}` permanece: irmãos `{leite}` e `{ovos}`, vetor `{A:2}`. Cliente 1 escreve `{leite, farinha}` com contexto `{A:1}`: ponto `(A,3)`; remove `{leite}` (coberto), mantém `{ovos}` (`ctx[A] = 1 < 2`). Um cliente que leu os dois irmãos (contexto `{A:3}`), faz o merge e escreve a união: todos são cobertos e restam um único valor. Sem pontos, a segunda escrita em A seria vista como sucessora da primeira e `{leite}` seria perdido, ou o sistema trataria toda escrita em A como concorrente.

Exemplo de HLC em leitura consistente: nó `X` quer ler todos os itens "no instante" `t = (l=100, c=0)`. Cada item tem um único nó que carimba as suas escritas, e a leitura vai a esse nó, que segue esta ordem:

```
ler_em(t):
  se t.l > pt() + desvio_maximo: esperar ou recusar           // mesma proteção da regra 11
  avançar o HLC como se t tivesse sido recebido em mensagem   // o resultado é sempre > t
  persistir o HLC avançado (regra 10)
  esperar terminar toda escrita local já carimbada com timestamp ≤ t
  devolver, de cada item, a última versão com timestamp ≤ t
```

Depois do segundo passo, toda escrita nova recebe timestamp `> t`, e a mesma leitura em `t` devolve sempre o mesmo estado. Esperar só `pt() ≥ 100` não basta: um nó com HLC em `(99, k)` e `pt() = 100` responderia à leitura e depois criaria uma escrita com timestamp `(100, 0)`, que pertence ao corte. O conjunto devolvido é um corte consistente, pois nenhum efeito com timestamp `≤ t` tem causa com timestamp `> t`. Ler em réplica que não carimba exige, além disso, saber que todas as escritas com timestamp `≤ t` já chegaram a ela.

## Referências
**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 5 (Replicação), seções "Detecting Concurrent Writes", "The happens-before relationship and concurrency", "Capturing the happens-before relationship", "Merging concurrently written values", "Version vectors" — https://scylladb.com/wp-content/uploads/ScyllaDB-Designing-Data-Intensive-Applications.pdf (trecho do capítulo distribuído pelo fornecedor; PDF aberto e lido) — embasa: definição de concorrência por falta de conhecimento (não por tempo físico), algoritmo de versão por chave, irmãos, lápides, vetor de versão por réplica, ressalva sobre vetor de versão e relógio vetorial.

**Artigos/papers**

- Leslie Lamport, *Time, Clocks, and the Ordering of Events in a Distributed System*, 1978 — https://lamport.azurewebsites.net/pubs/time-clocks.pdf — embasa: aconteceu-antes, concorrência, condição de relógio, ordem total por desempate, recíproca não vale.
- Sandeep Kulkarni, Murat Demirbas, Deepak Madappa, Bharadwaj Avva, Marcelo Leone, *Logical Physical Clocks and Consistent Snapshots in Globally Distributed Databases*, 2014 — https://cse.buffalo.edu/tech-reports/2014-04.pdf — embasa: algoritmo `(l, c)`, algoritmo ingênuo e deriva ilimitada, requisitos do HLC, snapshots.
- K. Mani Chandy, Leslie Lamport, *Distributed Snapshots: Determining Global States of Distributed Systems*, 1985 — https://lamport.azurewebsites.net/pubs/chandy.pdf — embasa: regras de envio e recebimento de marcadores, estado de canais, estado global consistente.
- Nuno Preguiça, Carlos Baquero, Paulo Sérgio Almeida, Victor Fonte, Ricardo Gonçalves, *Dotted Version Vectors: Logical Clocks for Optimistic Replication* — https://arxiv.org/abs/1011.5808 — embasa: problema de rastrear causalidade em replicação otimista; causalidade completa com metadado limitado pelos servidores que registram atualizações (somente o resumo foi lido; o mecanismo detalhado vem das aulas abaixo).

**Blogs**

- Murat Demirbas, *Hybrid Logical Clocks* (blog Metadata) — https://muratbuffalo.blogspot.com/2014/07/hybrid-logical-clocks.html — embasa: estrutura `(l, c)`, limites de `c`, codificação de 48+16 bits, tolerância a falhas de relógio.

**Sites/guias de referência**

- Martin Kleppmann, notas do curso *Concurrent and Distributed Systems* (Universidade de Cambridge), seção 3.3 "Causality and happens-before" e relógios lógicos — https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf — embasa: algoritmos de Lamport e vetorial, ordem total `(L, nó)`, propriedades da ordem de vetores, distinção do vetor da difusão causal.
- Slides de curso sobre relógios de um sistema de armazenamento replicado (identificadores de cliente × de servidor, falsa concorrência, explosão de irmãos, vetores com ponto) — https://www.cse.chalmers.se/edu/course.2017/pfp/Material/Riak/slides.pdf — embasa: tabela de identificadores de entrada, regras de atualização com ponto, poda de irmãos pelo contexto.
- Verbete "Version vector" — https://en.wikipedia.org/wiki/Version_vector — embasa: regras de atualização e comparação de vetores de versão, diferença para relógios vetoriais, variantes (concisos, limitados, selos de versão, árvore de intervalos).

Observações sobre a base: o resultado de Charron-Bost (n entradas necessárias), a regra de consistência de corte por vetores (`V_i[j] ≤ V_j[j]`) e a análise de poda de entradas (falsa concorrência versus falsa ordem) vêm de conhecimento consolidado da literatura e de dedução direta das definições; a linha de poda não foi confirmada em fonte aberta e deve ser lida como inferência.
