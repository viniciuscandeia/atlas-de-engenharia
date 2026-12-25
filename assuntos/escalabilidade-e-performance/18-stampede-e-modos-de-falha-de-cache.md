---
assunto: escalabilidade-e-performance
topico: stampede-e-modos-de-falha-de-cache
resumo: Falhas que o cache provoca ou amplifica (stampede, avalanche, penetração, chaves quentes, partida a frio) e as defesas em cada camada, incluindo como dimensionar a origem para sobreviver sem cache.
quando_ler: ao introduzir ou revisar um cache em caminho quente, ao definir TTL de chaves populares, ao planejar implantação ou reinício de um cache, ao dimensionar a origem de um serviço cacheado ou ao investigar pico de carga na origem após expiração, falha ou reinício do cache
relacionados: [escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/21-cache-http, escalabilidade-e-performance/22-cdn, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/24-capacity-planning, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, resiliencia-e-tolerancia-a-falhas, concorrencia-e-estado, seguranca-por-design]
---
# Stampede e modos de falha de cache

## Conceitos

**Premissa.** Um cache troca trabalho caro por trabalho barato com base em uma suposição: a maior parte das leituras acerta. Todo modo de falha deste tópico é a violação dessa suposição em um instante, em um conjunto de chaves ou em uma camada inteira, enquanto o sistema continua dimensionado como se ela valesse. A origem (banco, serviço dependente, cálculo caro) passa a receber a carga que o cache absorvia, no pior momento e de forma concentrada.

**Cache de latência × cache de capacidade.** Com um *cache de latência*, o sistema sustenta a carga esperada mesmo com o cache vazio; o cache só o deixa mais rápido. Com um *cache de capacidade*, o sistema não sustenta a carga sem ele. Caches adicionados "só por desempenho" costumam virar de capacidade sem que ninguém decida isso: a origem é reduzida, o tráfego cresce, e o cache passa a ser dependência rígida. Todo o tópico gira em torno de saber qual dos dois você tem e de evitar o segundo sem decisão explícita.

**Comportamento modal.** O sistema tem dois regimes estáveis: cache cheio (origem folgada, latência baixa) e cache vazio (origem saturada, latência alta, misses que não conseguem repovoar o cache porque as respostas demoram ou falham). Uma perturbação pequena pode jogar o sistema no segundo regime, e ele não volta sozinho: é uma falha metaestável, sustentada por um laço de realimentação (mais lentidão, mais requisições concorrentes, mais carga na origem, menos goodput). O cache de laço aberto, que não reage à lentidão, é o mais perigoso. Caches com realimentação (concorrência limitada, contrapressão) degradam em vez de colapsar. O tratamento geral de falhas metaestáveis e cascata está em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/); aqui interessa o que é específico do cache.

**Taxonomia.** A literatura usa nomes sobrepostos. Este tópico adota:

| Nome | O que é | Gatilho | Defesa principal |
|---|---|---|---|
| Stampede (efeito manada, dogpile, *cache breakdown*) | Muitas requisições concorrentes recomputam a mesma chave | Expiração ou remoção de uma chave popular; cache frio | Coalescência, trava/lease, expiração antecipada, servir obsoleto |
| Avalanche | Muitas chaves (ou o cache todo) deixam de servir ao mesmo tempo | TTLs sincronizados; queda ou reinício do cache | Variação aleatória de TTL, alta disponibilidade, ramp-up, origem dimensionada |
| Penetração | Consultas repetidas por chaves que não existem passam sempre pela origem | Chaves inexistentes (erro, varredura, abuso) | Cache negativo, filtro de existência, validação de entrada |
| Chave quente | Uma chave concentra carga além da capacidade de um nó | Distribuição de acesso desigual | Cache local de vida curta, réplicas, divisão de chave |
| Partida a frio | Instância ou cluster novo começa sem dados | Implantação, escala, reinício, manutenção | Aquecimento, ramp-up, cache compartilhado, origem dimensionada |

**Mecânica do stampede.** O padrão ingênuo é "lê do cache; se faltar, calcula e grava". O tamanho do stampede não depende só da taxa de requisições, mas do tempo de recomputação: uma chave lida 10 vezes por segundo e recomputada em 3 segundos faz 30 requisições recomputarem o mesmo valor. As recomputações concorrentes lentificam umas às outras, o que alonga a janela e atrai mais requisições para o stampede: é um laço de reforço, por isso o stampede é uma porta de entrada típica de falha em cascata.

**Famílias de defesa.**

1. *Impedir a falta*: renovar antes de expirar (em segundo plano ou por expiração antecipada probabilística).
2. *Não duplicar o trabalho*: coalescência em voo único dentro do processo; trava ou lease entre processos.
3. *Tolerar a falta*: servir o valor obsoleto enquanto um único ator revalida, ou enquanto a origem falha.
4. *Espalhar no tempo*: variação aleatória de TTL, ramp-up de tráfego, aquecimento gradual.
5. *Limitar o dano na origem*: limite de concorrência, contrapressão, origem dimensionada para o pior caso.

**Expiração antecipada probabilística.** Cada requisição que lê o valor decide, de forma independente e sem coordenação, se vai renová-lo antes do vencimento; a probabilidade cresce à medida que a expiração se aproxima. Equivale a cada requisição "fingir ser de um instante futuro" e conferir se o valor já teria expirado. A versão exponencial (ótima, segundo a análise de Vattani et al.) renova quando:

```
agora - delta * beta * ln(aleatorio_em_(0,1]) >= instante_de_expiracao
```

`delta` é o tempo medido da última recomputação, guardado junto ao valor; `beta` (padrão 1) escala o quanto cedo se renova. Propriedades demonstradas: o parâmetro não precisa depender da taxa de requisições (não exige ajuste por chave); com `beta = 1` o tamanho esperado do stampede cai a cerca de 2,4 requisições e a antecipação máxima fica em torno de `ln(n)` unidades de tempo, em que `n` é o número de acessos por tempo de recomputação; nenhuma distribuição independente de `n` faz melhor nos dois eixos. A distribuição uniforme, usada por algumas bibliotecas, é bem pior: para reduzir um stampede de `n` a `√n` exige antecipar até `√n/2`. No exemplo do artigo, 10.000 acessos por minuto e recomputação de 1 minuto: a exponencial dá stampede de cerca de 2,4 com antecipação de cerca de 9 minutos; a uniforme precisaria de cerca de 50 minutos de antecipação para chegar a 100. Limite: não há garantia estrita de uma única recomputação (pode haver zero ou mais de uma), e com taxa de leitura baixa a renovação antecipada pode nunca disparar antes do vencimento.

**Servir obsoleto.** Duas variantes padronizadas na semântica de cache HTTP: servir a resposta vencida por uma janela enquanto se revalida de forma assíncrona (a revalidação só ocorre se chegar uma requisição dentro da janela; com tráfego esparso, algumas requisições bloqueiam), e servir a resposta vencida quando a origem erra (falhas de servidor e indisponibilidade). A mesma ideia vale em qualquer cache de aplicação como *TTL suave × TTL rígido*: ao atingir o TTL suave, um ator tenta renovar; se a origem falhar, o valor antigo continua em uso até o TTL rígido. Detalhes de cabeçalhos em [./21-cache-http.md](./21-cache-http.md).

**Coalescência (voo único).** Para cada chave, no máximo uma chamada à origem está em voo por processo; as demais esperam e recebem o mesmo resultado, inclusive o mesmo erro. Reduz a carga de `N` requisições concorrentes para 1 por processo, não 1 global: com `P` instâncias, a origem ainda recebe até `P` chamadas simultâneas por chave. Para 1 global é preciso trava ou lease no cache compartilhado (primitiva de trava em [../concorrencia-e-estado/](../concorrencia-e-estado/)).

**Lease de recomputação.** O cache compartilhado entrega um token de recomputação a no máximo um cliente por chave por intervalo; os demais recebem "espere um pouco e tente de novo" ou o valor obsoleto. O token também impede gravação obsoleta (o set com token invalidado por um delete é rejeitado). Medido em produção de larga escala: com intervalo de 10 s por chave, o pico de consultas à origem nas chaves mais sujeitas a manada caiu de cerca de 17 mil/s para cerca de 1,3 mil/s.

**Trava simples com TTL.** Variante mais fraca do lease: no miss, o cliente tenta criar atomicamente uma chave de trava com TTL; só quem consegue recomputa. Custos: uma escrita extra por miss, ajuste do TTL da trava (maior que a recomputação, menor que o intervalo de recomputação), e falta de tolerância a falha (se o detentor morre, ninguém repovoa até a trava expirar). Armadilha clássica: liberar a trava com remoção incondicional pode apagar a trava de outro cliente se a sua já expirou; a liberação deve comparar o token do dono.

**Renovação em segundo plano.** Um processo separado repõe as chaves quentes antes do vencimento. Elimina o stampede por construção, mas exige operar e monitorar esse processo, saber quais chaves manter e evita desperdício apenas se limitado a chaves realmente lidas.

**Variação aleatória de TTL (jitter).** Somar um valor aleatório ao TTL de chaves gravadas no mesmo instante (carga em lote, aquecimento, reinício) espalha as expirações no tempo e evita avalanche por sincronia.

**Penetração.** Chaves inexistentes nunca são gravadas no cache, então toda consulta chega à origem. Defesas: *cache negativo* (gravar "não existe" com TTL curto e TTL próprio, diferente do TTL positivo), *filtro de existência* (estrutura probabilística compacta com as chaves válidas, que responde "definitivamente ausente" ou "talvez presente", sem falso negativo; não suporta remoção sem reconstrução) e *validação de entrada* conforme regras de negócio antes de consultar. O cache negativo também vale para erros da origem: sem algo no cache em caso de erro, uma origem indisponível recebe tráfego contínuo e o problema se agrava.

**Chaves quentes e itens grandes.** Uma chave muito acessada concentra carga no nó que a hospeda, e o hash consistente não corrige isso, porque a chave não se divide. Redistribuir as chaves de um nó falho entre os nós restantes pode propagar o problema: em um caso real, uma única chave respondia por 20% das requisições de um servidor, e quem herdasse essa chave também sobrecarregaria. Itens grandes têm efeito parecido: saturam banda e CPU de serialização do nó e ocupam memória que expulsa muitas chaves pequenas. Detalhes de distribuição em [./14-hash-consistente-e-distribuicao-de-chaves.md](./14-hash-consistente-e-distribuicao-de-chaves.md) e [./20-cache-distribuido.md](./20-cache-distribuido.md).

**Partida a frio.** Instância ou cluster novo começa com 100% de misses, e cada miss é caro. Ocorre em implantação, escalonamento, reinício de tarefa, recolocação de um cluster em serviço após manutenção e perda de nó. Cache local de processo sofre o problema em cada instância e a carga na origem cresce com o tamanho da frota; cache compartilhado externo evita a partida a frio por implantação, mas concentra o risco de queda total.

## Regras

1. **DEVE** classificar cada cache como de latência ou de capacidade e registrar a decisão. Porque: cache de capacidade implica dependência rígida e exige tratamento de disponibilidade, de partida a frio e de dimensionamento da origem que um cache de latência dispensa.
2. **DEVE** garantir que a origem sobreviva, ainda que degradada, com o cache vazio, ou então proteger a origem com limite de concorrência e rejeição controlada de excesso. Porque: o cache vazio não é falha rara, é o estado de toda implantação, reinício e perda de nó.
3. **DEVE** testar o sistema com o cache desabilitado e com o cache reiniciado vazio sob carga realista, com distribuição de chaves de cauda pesada. Porque: testes de carga com chaves uniformes ou cache sempre quente não exercitam o regime ruim.
4. **DEVE** coalescer recomputações concorrentes da mesma chave dentro do processo. Porque: reduz `N` chamadas concorrentes por chave a 1 por instância com custo e complexidade mínimos.
5. **DEVE** aplicar variação aleatória ao TTL de chaves criadas em lote ou ao mesmo tempo. Porque: TTLs idênticos fazem as chaves expirarem juntas e transformam um carregamento em avalanche periódica.
6. **DEVE** limitar a concorrência e o tempo de espera das chamadas à origem feitas após um miss. Porque: sem limite, a lentidão da origem aumenta o número de requisições em voo e fecha o laço de realimentação.
7. **DEVE** tratar falha do cache (timeout, erro, nó fora) como ausência de valor com limite de tentativas e disjuntor, nunca como erro fatal para o chamador, e proteger a origem durante essa degradação. Porque: o cache não pode derrubar a disponibilidade do serviço, e o fallback irrestrito para a origem a derruba.
8. **DEVE** distinguir TTL suave (quando renovar) de TTL rígido (quando parar de servir) em dados que toleram obsolescência, e servir o valor antigo quando a renovação falhar. Porque: transforma indisponibilidade da origem em dado levemente obsoleto.
9. **DEVE** usar token de dono ao liberar trava de recomputação e TTL de trava maior que a recomputação esperada. Porque: remover a trava alheia ou deixá-la expirar durante o cálculo reabre o stampede que a trava devia impedir.
10. **DEVE** gravar resultados negativos (inexistente, erro conhecido) com TTL curto e próprio quando a origem for cara ou frágil. Porque: sem cache negativo, chaves inexistentes e origem indisponível geram tráfego contínuo e sem proveito.
11. **DEVE** validar a forma e o domínio da chave antes de consultar cache e origem. Porque: a defesa mais barata contra penetração é recusar a requisição ilegítima; o alcance de abuso deliberado fica em [../seguranca-por-design/](../seguranca-por-design/).
12. **DEVERIA** usar expiração antecipada probabilística (ou renovação em segundo plano) nas poucas chaves de leitura muito alta e recomputação cara, mantendo trava/lease como reserva para misses reais. Porque: evita a janela de bloqueio da expiração e dispensa coordenação.
13. **DEVERIA** usar lease ou trava no cache compartilhado quando a origem não tolerar `P` chamadas concorrentes por chave (`P` = instâncias). Porque: coalescência local limita a 1 por processo, não 1 global.
14. **DEVERIA** aquecer o cache antes de expor tráfego, de forma gradual e limitada em taxa, ou ampliar o tráfego aos poucos até o cache aquecer. Porque: o aquecimento sem limite impõe um pico à origem tão grande quanto o do cache frio.
15. **DEVERIA** manter um cache secundário ou de reserva (local ou de pool dedicado, de vida curta) para absorver falhas de poucos nós do cache primário. Porque: remapear as chaves do nó falho para os demais pode sobrecarregá-los (chave quente) e a origem, antes que a remediação automática atue.
16. **DEVERIA** medir taxa de acerto por família de chaves, chamadas à origem por segundo, número de recomputações concorrentes por chave, taxa de acerto negativo, chaves mais acessadas e tamanho dos itens. Porque: a taxa de acerto global esconde stampede em uma chave e queda de acerto em uma família.
17. **DEVERIA** dimensionar a origem com folga para a carga sem cache durante o tempo de aquecimento esperado, ou impor limite de admissão e modo degradado explícito. Porque: sem isso, o primeiro evento de cache frio é o teste de carga.
18. **EVITAR** TTL longo e igual para toda a família de chaves sem variação. Porque: sincroniza expirações e envelhece o dado por igual.
19. **EVITAR** reiniciar ou limpar todo o cache em horário de pico, ou substituir toda a frota de cache de uma vez. Porque: gera partida a frio total com carga máxima.
20. **EVITAR** cache sem limite de tamanho por item. Porque: itens grandes saturam rede e CPU do nó e expulsam muitas chaves pequenas.
21. **EVITAR** confiar em tentativas repetidas (*retry*) sem recuo e sem orçamento quando o cache ou a origem falham. Porque: multiplica a carga justamente durante a falha.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Qualquer cache com recomputação concorrente possível | Coalescência em voo único por processo | Aceite o stampede só se a recomputação for barata e a origem folgada |
| Origem não tolera `P` chamadas simultâneas por chave | Lease ou trava no cache compartilhado, com valor obsoleto para quem espera | Coalescência local basta |
| Chave com leitura muito alta e recomputação cara | Expiração antecipada probabilística ou renovação em segundo plano | Trava/lease ou coalescência já bastam |
| Dado tolera obsolescência por segundos ou minutos | Servir obsoleto enquanto um ator revalida (TTL suave/rígido) | Trava com espera curta ou falha rápida |
| Precisa de garantia estrita de uma única recomputação | Lease/trava com token de dono; renovação em segundo plano com réplica única | Probabilística não garante; só reduz |
| Tráfego por chave baixo, mal servido por qualquer renovação em requisição | TTL com jitter e renovação em segundo plano para chaves selecionadas | Expiração antecipada na própria leitura |
| Conjunto de chaves carregado de uma vez | Jitter no TTL e carga escalonada | TTL fixo só se não houver sincronia |
| Chaves inexistentes consultadas com frequência | Cache negativo com TTL curto; validar entrada | Filtro de existência se o conjunto de chaves válidas for grande e estável |
| Conjunto de chaves válidas é grande, estável e a defesa precisa ser barata | Filtro de existência (aceite falso positivo, sem falso negativo) | Cache negativo basta |
| Chave quente de leitura | Cache local de vida curta no cliente, ou réplicas da chave | Divisão em sufixos aleatórios para chave mutável (leitura agrega) |
| Chave quente de escrita (contador) | Divisão da chave em partes, soma na leitura | Aceite serialização em um nó se a taxa couber |
| Detecção de chave quente imprevista | Contagem aproximada de acessos por chave no cliente ou no log; promoção automática a cache local | Lista manual de chaves conhecidas |
| Deploy ou escala de instância com cache local | Aquecimento limitado em taxa a partir de uma fonte quente, ou ramp-up de tráfego | Cache compartilhado reduz o efeito |
| Cluster ou frota de cache novo | Preencher a partir de um cache quente em vez da origem, ou ramp-up gradual | Aquecimento lento a partir da origem, com limite de taxa |
| Cache cai ou fica inalcançável | Disjuntor, cache local de reserva, limite de admissão na origem | Rejeitar o excesso em vez de repassar tudo |
| Falha de poucos nós do cache | Pool de reserva de vida curta (cerca de 1% da frota é suficiente no caso medido) | Remapear chaves só se não houver chave quente |
| Origem fora do orçamento sem cache | Tratar como cache de capacidade: replicar o cache, aquecer antes de expor, ramp-up e rejeição controlada | Superdimensionar a origem para a carga fria |
| Cache compartilhado e local convivem | Local pequeno e de vida curta à frente; compartilhado atrás; origem por último | Só compartilhado se a latência permitir |

> Nota (posição minoritária): parte da literatura de engenharia web reserva "avalanche" apenas à expiração em massa de muitas chaves, e usa "breakdown" para o stampede de uma única chave quente; outra parte inclui a queda do cache em "avalanche". Os termos não são padronizados; use a taxonomia da tabela de Conceitos e nomeie o gatilho (expiração, queda, chave inexistente) em vez de confiar no rótulo.

> Nota (posição minoritária): alguns autores preferem sempre começar com trava por ser mais fácil de raciocinar e dar garantia de recomputação única, e reservar a expiração antecipada para chaves de tráfego muito alto. Outros preferem a abordagem probabilística por dispensar um serviço de coordenação (e sua latência e indisponibilidade). A posição dominante e adotada aqui: use as duas em camadas, expiração antecipada ou renovação em segundo plano na operação normal e trava/lease como reserva para misses reais.

> Nota (posição minoritária): a renovação por um processo externo é considerada por parte dos autores a solução "limpa" por eliminar o stampede; outros a descartam pelo custo operacional e por recomputar chaves que ninguém lê. Prefira-a para um conjunto pequeno, conhecido e estável de chaves quentes.

## Checklist

**Ao planejar**

- [ ] O cache foi classificado como de latência ou de capacidade, e a decisão está registrada?
- [ ] A origem foi dimensionada, ou protegida por limite de admissão, para o cenário de cache vazio?
- [ ] Há estimativa do tempo de aquecimento e da carga na origem durante esse tempo?
- [ ] Existe lista das chaves quentes conhecidas, com estratégia (renovação antecipada, replicação, cache local)?
- [ ] TTLs de lotes e de chaves criadas juntas têm variação aleatória?
- [ ] Há distinção entre TTL suave e TTL rígido e política de servir obsoleto?
- [ ] Resultados negativos e erros têm política de cache própria?
- [ ] O que acontece quando o cache cai está definido (disjuntor, reserva local, rejeição) e testado?
- [ ] Reinício e implantação do cache seguem processo escalonado e fora do pico?
- [ ] Há limite de tamanho por item e por chave?
- [ ] Todas as chamadas à origem têm limite de concorrência e de tempo?

**Ao revisar**

- [ ] A recomputação concorrente da mesma chave é coalescida dentro do processo?
- [ ] Se há trava, ela tem TTL maior que a recomputação, token do dono e caminho para quem não a obtém (esperar com limite, servir obsoleto ou falhar rápido)?
- [ ] Se há expiração antecipada, o tempo da recomputação (`delta`) é medido e guardado com o valor?
- [ ] O serviço foi testado com o cache desabilitado e com o cache reiniciado vazio sob carga com chaves de cauda pesada?
- [ ] O dashboard mostra chamadas à origem por segundo, recomputações concorrentes por chave e taxa de acerto por família de chaves, não só a taxa global?
- [ ] Alertas cobrem queda abrupta da taxa de acerto e salto de chamadas à origem?
- [ ] A defesa contra chaves inexistentes (validação, cache negativo, filtro) está presente nos endpoints abertos?
- [ ] A estratégia de retry tem recuo exponencial com variação aleatória e orçamento?
- [ ] O aquecimento, quando existe, é limitado em taxa, tem critério de parada mensurável sem tráfego (cobertura) e recebe invalidações desde antes da primeira gravação?
- [ ] Quem não obtém o lease espera ou falha rápido, em vez de ir à origem sem ele?
- [ ] Não existe caminho em que todo o fallback do cache vá direto à origem sem limite?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pico de consultas à origem periódico, no mesmo intervalo do TTL | Jitter no TTL e renovação antecipada nas chaves quentes |
| Latência e erros sobem logo após a expiração de uma chave popular | Coalescência, lease, expiração antecipada, servir obsoleto |
| Reinício ou implantação seguida de saturação da origem | Ramp-up, aquecimento limitado, escalonar a substituição, cache compartilhado |
| A origem só aguenta a carga "porque o cache existe" e ninguém registrou isso | Classificar como cache de capacidade; replicar, aquecer, dimensionar ou limitar admissão |
| Queda do cache vira queda do serviço | Disjuntor, reserva local, rejeição controlada, timeouts curtos |
| Taxa de acerto global alta e origem sobrecarregada | Medir por família de chaves; procurar chave quente ou família com acerto baixo |
| Consultas repetidas por chaves que nunca existem | Cache negativo, validação, filtro de existência |
| Um nó do cache em saturação enquanto os demais ociosos | Chave quente: cache local, réplicas, divisão de chave; checar item grande |
| Após falha de um nó, os vizinhos também caem | Pool de reserva em vez de remapear; tratar chave quente antes |
| Aquecimento do cache que derruba a origem | Limitar taxa, aquecer em ordem de popularidade, parar ao cobrir a parcela alvo das leituras |
| Trava de recomputação que "trava" a chave após queda do detentor | TTL de trava curto, token do dono, servir obsoleto a quem espera |
| Todos os clientes tentam de novo ao mesmo tempo após timeout | Recuo exponencial com variação aleatória e orçamento de retries |
| Teste de carga passa, produção cai na primeira partida a frio | Testar com cache vazio e distribuição de chaves de cauda pesada |
| TTL e tamanho do cache escolhidos arbitrariamente e nunca revisados | Medir hit rate, validar por teste, revisar periodicamente |
| Valor negativo ou erro nunca é cacheado e a origem fora do ar recebe tráfego contínuo | Cache negativo com TTL próprio; servir obsoleto no erro |

## Exemplo agnóstico

Leitura de uma chave com coalescência local, expiração antecipada probabilística, lease global como reserva, servir obsoleto e cache negativo. Pseudocódigo neutro.

```
const BETA            = 1.0
const TTL_BASE        = 600 s
const JITTER_MAX      = 60 s
const GRACE_OBSOLETO  = 300 s        # quanto tempo pode-se servir obsoleto após o vencimento lógico
const TTL_NEGATIVO    = 30 s
const TIMEOUT_ORIGEM  = 5 s          # >= p99 de delta das chaves cobertas
const TTL_LEASE       = 10 s         # > TIMEOUT_ORIGEM: o lease não vence com o detentor saudável

estrutura Entrada { valor, delta, expira_em, negativo }   # delta = duração da última recomputação

função ler(chave):
    se não chave_valida(chave): retornar erro_entrada_invalida       # barra penetração barata

    r = cache.obter(chave)                                           # ENCONTRADO(e) | VAZIO | FALHA (ou disjuntor aberto)
    e = r é ENCONTRADO ? r.e : nulo

    se e != nulo e não deve_renovar(e):
        retornar conteudo(e)

    # há que renovar, ou não há valor
    se e != nulo e dentro_da_graca(e):
        disparar_renovacao_assincrona(chave)                         # recomputar_unico em segundo plano, um por processo
        retornar conteudo(e)                                         # serve obsoleto, não bloqueia

    # sem valor, ou valor além da graça: este nunca é servido
    retornar recomputar_unico(chave, visto = e != nulo ? e.expira_em : 0, cache_fora = r é FALHA)

função conteudo(e): retornar e.negativo ? NAO_EXISTE : e.valor

função deve_renovar(e):
    # expiração antecipada probabilística (exponencial)
    retornar agora() - e.delta * BETA * ln(aleatorio_aberto_0_1()) >= e.expira_em

função recomputar_unico(chave, visto, cache_fora):
    # coalescência em voo único: um por chave por processo; os demais aguardam e recebem o mesmo resultado
    retornar voo_unico.executar(chave, () => {
        token = nulo
        se não cache_fora:                                           # cache fora: não há lease nem valor a esperar
            limite = min(prazo_restante(), TTL_LEASE)
            repetir:
                r = cache.pegar_lease(chave, visto)                  # CONCEDIDO(token) | OCUPADO | RENOVADO(e) | FALHA
                se r é CONCEDIDO: token = r.token; sair do laço      # inclusive quando o detentor anterior morreu
                se r é RENOVADO:  retornar conteudo(r.e)             # outro processo já gravou valor fresco
                se r é FALHA:     sair do laço
                se tempo_esperado() >= limite: retornar erro_ocupado # não recomputa sem token: seria a manada
                esperar(recuo com jitter)

        inicio = agora()
        resultado = origem.buscar(chave) sob limite_de_concorrencia_da_instancia e TIMEOUT_ORIGEM
        se resultado é erro_da_origem:
            se token != nulo: cache.devolver_lease(chave, token)     # outro tenta sem esperar o vencimento
            retornar erro                                            # dentro da graça, ler() já serviu o obsoleto
        delta = agora() - inicio

        # O lease só evita trabalho repetido; o que protege o dado é a gravação ser condicional:
        # rejeitada se o token venceu ou se a chave foi invalidada desde a concessão (ver 17, regra 5).
        se token != nulo:                                            # sem token, não grava
            se resultado == NAO_EXISTE:
                cache.gravar_se_token(chave, Entrada{negativo=verdadeiro, delta, expira_em=inicio+TTL_NEGATIVO},
                                      token, ttl_fisico=TTL_NEGATIVO)
            senão:
                ttl = TTL_BASE + aleatorio(0, JITTER_MAX)
                cache.gravar_se_token(chave, Entrada{valor=resultado, delta, expira_em=inicio+ttl},
                                      token, ttl_fisico=ttl+GRACE_OBSOLETO)
        retornar resultado                                           # vale mesmo se a gravação foi rejeitada
    })

# pegar_lease é atômico: RENOVADO se a entrada presente vence depois de `visto` (o vencimento da entrada que
# motivou a renovação); senão, CONCEDIDO se não há lease vigente. Assim a renovação antecipada também passa por aqui.
# Liberação de trava ou lease: sempre comparando o token do dono, nunca remoção incondicional.
# Com o cache fora, a origem recebe até uma busca por chave por processo, contida pelo limite da instância:
# dimensionar limite_por_instancia * instancias <= capacidade da origem sem cache.
```

Aquecimento seguro antes de expor tráfego:

```
função aquecer(cache_novo, fonte_quente, chaves_por_popularidade, taxa_maxima, limite_origem, cobertura_alvo):
    # RETENCAO: por quanto tempo uma chave apagada recusa inserções; maior que o atraso das invalidações
    assinar_invalidacoes(cache_novo, retencao = RETENCAO)             # ANTES da primeira gravação
    para cada chave em chaves_por_popularidade:
        esperar para respeitar taxa_maxima
        se carga_da_origem() > limite_origem: pausar com recuo
        lido_em = agora()
        item = fonte_quente.obter(chave)                              # prefira uma réplica quente à origem
        ttl  = item existe ? item.ttl_restante : ttl_com_jitter       # não rejuvenescer o dado copiado
        valor = item existe ? item.valor : origem.buscar(chave)
        se agora() - lido_em < RETENCAO:                              # leitura lenta demais: descartar
            cache_novo.gravar_se_ausente(chave, valor, ttl)           # recusada se apagada há menos de RETENCAO
        se parcela_das_leituras(chaves já percorridas) >= cobertura_alvo: parar   # ex.: 80% das leituras medidas
    # sem tráfego não existe taxa de acerto: ela só passa a valer aqui, ou com tráfego-sombra
    liberar_trafego_em_degraus(5%, 25%, 50%, 100%) com taxa_de_acerto e carga_da_origem como critérios de avanço
```

O aquecimento é probabilístico: uma invalidação que chegue à fonte quente depois de `RETENCAO` ainda deixa valor antigo no cache novo, com o TTL restante como teto. Com versão por valor, troque a retenção pela gravação condicional por versão.

Dimensionamento de checagem: `carga_origem_sem_cache = taxa_total_de_leitura * custo_por_leitura_na_origem`. Se esse valor exceder a capacidade da origem, o cache é de capacidade; a decisão de projeto é replicar o cache, aquecer antes de expor, limitar admissão ou ampliar a origem, e não ignorar o risco.

## Referências

**Livros**

- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy (orgs.), *Site Reliability Engineering*, capítulo "Addressing Cascading Failures" (seções sobre partida lenta e cache frio, cache de latência × capacidade, ramp-up gradual e sobredimensionamento) — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: classificação cache de latência × capacidade, cache como dependência rígida, ramp-up de tráfego, origem dimensionada para cache frio.
- Michael T. Nygard, *Release It!*, 2ª ed., capítulo "Stability Antipatterns" (antipadrões Dogpile, Cascading Failures, Unbalanced Capacities, Slow Responses) — https://pragprog.com/titles/mnee2/release-it-second-edition/ — embasa: existência e enquadramento do Dogpile como antipadrão de estabilidade (página oficial e sumário abertos; o texto do capítulo não foi aberto: conteúdo do capítulo citado por conhecimento consolidado, corroborado pelo capítulo do SRE acima e pelos artigos abaixo).

**Artigos/papers**

- Andrea Vattani, Flavio Chierichetti, Keegan Lowenstein, *Optimal Probabilistic Cache Stampede Prevention* (VLDB 2015) — https://www.vldb.org/pvldb/vol8/p886-vattani.pdf — embasa: definição de stampede e do tamanho em função da taxa e do tempo de recomputação, comparação entre travas, recomputação externa e expiração antecipada, algoritmo exponencial (XFetch), otimalidade, comparação com distribuição uniforme, valores numéricos citados.
- Rajesh Nishtala et al., *Scaling Memcache at Facebook* (NSDI 2013) — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: leases contra manada e gravação obsoleta (pico de 17 mil/s para 1,3 mil/s), valores obsoletos aceitáveis, pool de reserva (Gutter, cerca de 1% da frota, 99% de falhas visíveis a menos), risco de remapear chave quente (20% de um servidor), réplicas e pools regionais, aquecimento de cluster frio por cluster quente (horas em vez de dias).
- IETF RFC 5861, *HTTP Cache-Control Extensions for Stale Content* — https://www.rfc-editor.org/rfc/rfc5861 — embasa: semântica de servir obsoleto durante revalidação e em caso de erro, janela, limites com tráfego esparso.

**Blogs**

- Amazon Web Services, *Caching challenges and strategies* (Builders' Library) — https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies — embasa: comportamento modal, cache como dependência, partida a frio, TTL suave e rígido, servir obsoleto, cache negativo, testar com cache desabilitado, cache local × externo, coalescência.
- Marc Brooker, *Caches, Modes, and Unstable Systems* — https://brooker.co.za/blog/2021/08/27/caches/ — embasa: dois regimes estáveis, caches de laço aberto, premissas de localidade não verificadas, limite dos testes de carga uniformes.
- Marc Brooker, *Metastability and Distributed Systems* — https://brooker.co.za/blog/2021/05/24/metastable/ — embasa: cache como gatilho de falha metaestável e foco no laço de realimentação sustentador.
- Cloudflare, *Sometimes I cache: implementing lock-free probabilistic caching* — https://blog.cloudflare.com/sometimes-i-cache/ — embasa: renovação antecipada sem trava, comparação com travas, ausência de garantia estrita de uma única recomputação.
- Alibaba Cloud, *Struggling with Poor Responsiveness? Unlock the Power of Caching* — https://www.alibabacloud.com/blog/struggling-with-poor-responsiveness-unlock-the-power-of-caching_596214 — embasa: taxonomia penetração/quebra/avalanche, filtro de existência, cache de nulos com TTL curto, TTL aleatório, validação de parâmetros, hot key com cache local e descoberta de hotspots.

**Sites/guias de referência**

- Documentação do pacote de voo único (`golang.org/x/sync/singleflight`) — https://pkg.go.dev/golang.org/x/sync/singleflight — embasa: coalescência de chamadas duplicadas por chave, compartilhamento de resultado e erro, esquecimento da chave.
- Microsoft Azure Architecture Center, *Caching guidance* — https://learn.microsoft.com/en-us/azure/architecture/best-practices/caching — embasa: não introduzir dependência crítica no cache, fallback com disjuntor, origem inundada na recuperação do cache, cache local mais compartilhado, semeadura inicial como carga súbita na origem.
- Guia de prevenção de stampede (redis.antirez.com), *Cache Stampede Prevention* — https://redis.antirez.com/fundamental/cache-stampede-prevention.html — embasa: trava com TTL e token do dono, armadilha de liberar trava alheia, expiração probabilística em chaves de tráfego muito alto, combinação trava mais expiração antecipada.
