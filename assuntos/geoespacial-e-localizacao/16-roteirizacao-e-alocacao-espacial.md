---
assunto: geoespacial-e-localizacao
topico: roteirizacao-e-alocacao-espacial
resumo: "Como formular e resolver sequenciamento de paradas, roteirização de frota com restrições e pareamento oferta-demanda (despacho), com heurísticas, lotes por janela curta, reotimização e medição de qualidade sem ótimo conhecido."
quando_ler: "ao projetar sistema que decide quem atende o quê e em que ordem (entregas, coletas, visitas técnicas, corridas, despacho), ou ao escolher entre regra gulosa, heurística própria e resolvedor"
relacionados: [geoespacial-e-localizacao/14-grafos-viarios-e-calculo-de-rotas, geoespacial-e-localizacao/15-tempo-de-deslocamento-matrizes-e-isocronas, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial, geoespacial-e-localizacao/09-cercas-geograficas, geoespacial-e-localizacao/19-rastreamento-em-tempo-real-e-ingestao-de-posicoes, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais, mensageria-e-processamento-assincrono, componentes-comuns-de-produto]
---
# Roteirização de múltiplas paradas e alocação espacial

## Conceitos

**O que é.** Roteirização e alocação são problemas de *decisão* sobre custos de deslocamento já calculados. Entrada: um conjunto de tarefas com localização, um conjunto de recursos (veículos, entregadores, técnicos) e uma função de custo entre pontos (matriz de tempos ou distâncias, ver [tempo de deslocamento e matrizes](./15-tempo-de-deslocamento-matrizes-e-isocronas.md)). Saída: quem atende cada tarefa e em que ordem. Este tópico não calcula caminho entre dois pontos ([grafos viários](./14-grafos-viarios-e-calculo-de-rotas.md)) nem constrói a matriz; consome ambos.

**Família de problemas (do mais simples ao mais rico).**
- **Sequenciamento de paradas (TSP):** um recurso, N paradas, menor custo de ciclo ou caminho. NP-difícil, mas na prática resolvido com boa qualidade para milhares de pontos.
- **Roteirização com capacidade (CVRP):** vários recursos saindo de um ou mais depósitos, cada tarefa com demanda de carga, cada recurso com capacidade. Cada tarefa é atendida por exatamente um recurso.
- **Com janelas de tempo (VRPTW):** cada parada só pode começar dentro de um intervalo. Chegar cedo implica esperar; chegar tarde é inviável (restrição rígida) ou penalizado (restrição suave).
- **Coleta e entrega (PDP/PDPTW):** tarefas em pares (origem, destino). Exigem *mesmo recurso* para os dois pontos, *precedência* (coleta antes da entrega) e carga a bordo entre eles.
- **Despacho dinâmico:** tarefas chegam ao longo do tempo e os recursos já estão em movimento. A decisão é repetida; o problema nunca é "fechado".
- **Alocação pura (pareamento):** cada recurso recebe no máximo uma tarefa e cada tarefa um recurso. Sem ordem, sem rota. É um problema de atribuição ponderada (pareamento bipartido de peso máximo ou custo mínimo), resolvido em tempo polinomial.

**Objetivo e restrições.** O custo real de negócio raramente é "distância total". Componentes típicos: tempo de deslocamento, número de recursos usados (custo fixo por veículo), atraso ponderado, espera do cliente, equilíbrio de carga entre recursos, prioridade de tarefas não atendidas. A escolha do objetivo muda a solução tanto quanto o algoritmo. Exemplo canônico: minimizar a distância total pode concentrar toda a carga em um recurso; minimizar a maior rota (span) equilibra, mas pode aumentar o total.

**Habilidades e compatibilidade.** Tarefa que exige competência, equipamento ou tipo de veículo só pode ir a recurso compatível. Modele como restrição de elegibilidade (conjunto de recursos permitidos), não como custo alto, para que o resolvedor poda o espaço de busca.

**Heurística construtiva vs. melhoria vs. meta-heurística.**
- *Construtiva:* monta a primeira solução. Famílias: vizinho mais próximo; inserção (insere a tarefa na posição de menor acréscimo de custo); economias (parte de uma rota por tarefa e funde pares de rotas pela maior economia); varredura angular em torno do depósito (agrupa por ângulo, depois sequencia). Rápidas, tipicamente dezenas de por cento acima do melhor conhecido.
- *Melhoria local:* parte de uma solução e aplica movimentos enquanto o custo cai: troca de arestas dentro da rota (2-opt, 3-opt, Or-opt), realocação de uma tarefa para outra rota, troca de tarefas entre rotas. Termina em ótimo local.
- *Meta-heurística:* escapa de ótimos locais aceitando pioras controladas (busca local guiada por penalidades, recozimento simulado, busca tabu, busca em vizinhança grande adaptativa que destrói e reconstrói parte da solução). A família dominante hoje combina construtiva por inserção ou economias, melhoria local e uma meta-heurística com limite de tempo.

**Resolvedor de restrições vs. heurística própria.** Resolvedor genérico de roteirização (biblioteca de roteirização com modelagem declarativa de dimensões e restrições) entrega, com pouco código, construção, busca local e meta-heurística sobre restrições ricas. Heurística própria só compensa quando o problema é estreito (ex.: um recurso, sem janelas) ou quando a latência exige respostas em milissegundos.

**Guloso imediato vs. lote.** Guloso imediato pareia cada tarefa, assim que chega, com o recurso mais próximo/barato. Em lote, o sistema acumula tarefas e recursos livres por uma janela curta (segundos) e resolve a atribuição global. O guloso é míope: o recurso ideal para a tarefa 1 pode ser o único viável para a tarefa 2 que chega segundos depois. Exemplo numérico de fonte aberta: dois passageiros, dois motoristas; passageiro 1 está a 3 min do motorista A e 2 min do B; passageiro 2 está a 10 min de A e 5 min de B. O guloso atribui B ao 1 e A ao 2 (2 + 10 = 12 min); a atribuição cruzada dá 3 + 5 = 8 min. O guloso custa 50% mais. A contrapartida é latência: a espera da janela atrasa a confirmação ao cliente.

**Reotimização.** Quando tarefas chegam com rotas em execução, há duas estratégias: (a) *inserção incremental* (cada novo pedido é inserido na melhor posição das rotas atuais, sem tocar no resto), (b) *reotimização periódica* (a cada época de decisão, resolve de novo o problema com o estado corrente: posição atual dos recursos, tarefas já cumpridas removidas, tarefas em curso fixadas). Há também *espera/redistribuição* (recurso fica ou se reposiciona esperando demanda provável) e *buffer de pedidos* (adiar a atribuição de pedidos sem urgência para atribuir primeiro os urgentes). Mede-se o quanto o problema é dinâmico pela fração de pedidos revelados após o início e pelo tempo médio de revelação normalizado pelo horizonte; quanto mais tarde chega o pedido em relação à janela de atendimento, menor a margem de reação.

**Estabilidade.** Reotimizar livremente muda a rota que o motorista já viu e que o cliente já recebeu com horário previsto. Estabilidade é requisito de produto: compromissos comunicados viram restrições (ou custo de mudança) na reotimização seguinte.

**Zonas e territórios.** Dividir a área em zonas de atendimento reduz o tamanho de cada subproblema e dá previsibilidade (o mesmo recurso atende a mesma região). Custa otimalidade nas fronteiras e pode deixar recursos ociosos numa zona enquanto outra está saturada. Decomposição geográfica também é a forma de escalar: resolver clusters em paralelo e reconciliar.

**Qualidade sem ótimo.** O ótimo raramente é conhecido. Alternativas: (1) *limite inferior* (relaxação), dando um gap garantido: (custo − limite) / limite; (2) *comparação com a melhor solução conhecida* em instâncias de referência publicadas (gap contra a melhor conhecida); (3) *baseline operacional* (a regra gulosa atual, ou o plano humano) em A/B ou em repetição offline sobre dias históricos; (4) *curva de qualidade × tempo* (quanto melhora ao dobrar o tempo); (5) para problemas dinâmicos, comparar com o plano retroativo ótimo-conhecido-a-posteriori (razão de competitividade) e com o plano guloso, em experimento alternado no tempo ou por região.

## Regras

1. **DEVE** separar três camadas: modelo de custo (matriz), modelo de restrições (elegibilidade, capacidade, janelas, precedência) e algoritmo de busca. Porque: trocar o algoritmo sem refazer o modelo, ou o inverso, é o que permite evoluir sem reescrever tudo.
2. **DEVE** explicitar a função objetivo em unidades de negócio (minutos, reais, atrasos ponderados) e registrar o peso de cada termo. Porque: objetivo implícito produz soluções "ótimas" para a métrica errada.
3. **DEVE** definir quais restrições são rígidas e quais são suaves (com penalidade), e permitir que tarefas fiquem não atendidas com custo explícito de não atendimento. Porque: instância infactível sem essa válvula devolve "sem solução" em vez da melhor solução parcial.
4. **DEVE** fixar limite de tempo de cálculo e devolver a melhor solução encontrada até ali (comportamento *anytime*). Porque: o valor decai com a latência e a qualidade cresce de forma decrescente com o tempo.
5. **DEVE** produzir sempre uma primeira solução viável rápida (construtiva) antes de melhorar. Porque: garante resposta mesmo se a busca estourar o tempo ou falhar.
6. **DEVE** modelar coleta e entrega com três restrições juntas: mesmo recurso, coleta antes da entrega e capacidade respeitada entre os dois pontos. Porque: omitir qualquer uma gera rotas fisicamente impossíveis.
7. **DEVE** tratar tempo de serviço em cada parada (descarga, estacionamento, espera do cliente) como parte do custo de tempo e das janelas. Porque: ignorá-lo faz as rotas parecerem cumpríveis no papel e atrasarem no campo.
8. **DEVE** usar matriz de custo coerente com a restrição (tempo para janelas, distância para quilometragem, ambos quando as duas importam) e atualizar a matriz quando o regime de tráfego muda. Porque: otimizar distância com restrição de tempo viola janelas.
9. **DEVE** usar atribuição em lote (pareamento global na janela) em vez de guloso imediato quando existe escassez local de oferta ou demanda concorrente por poucos recursos. Porque: o guloso toma decisões irreversíveis com informação incompleta; o lote corrige a míope.
10. **DEVE** tornar a janela de lote ajustável por região e por horário e medir o efeito em custo médio de deslocamento e em latência de confirmação. Porque: janela longa reduz custo total e aumenta espera; o ponto ótimo depende da densidade.
11. **DEVE** limitar o conjunto de pares candidatos antes de montar a atribuição (filtro por raio, por tempo máximo de chegada, por elegibilidade, por vizinhos mais próximos de cada tarefa, ver [consultas de proximidade](./08-consultas-de-proximidade-e-vizinhos-mais-proximos.md)). Porque: a matriz cheia cresce quadraticamente e a maior parte dos pares é inviável ou ruim.
12. **DEVE** fixar na reotimização tudo o que já foi comunicado ou iniciado (tarefa em curso, parada já informada ao cliente, paradas dentro de um horizonte de congelamento) ou penalizar mudanças. Porque: reordenar rotas em execução destrói confiança e causa deslocamentos desperdiçados.
13. **DEVE** partir a reotimização do estado atual (posição atual do recurso como origem, tarefas concluídas removidas, carga a bordo) e não do plano original. Porque: o plano original assume uma posição que o recurso já deixou.
14. **DEVERIA** reaproveitar a solução anterior como ponto de partida da busca seguinte (partida a quente) em vez de reconstruir do zero. Porque: reduz tempo e produz planos parecidos entre épocas.
15. **DEVERIA** começar por construtiva + melhoria local simples e subir de complexidade (meta-heurística, resolvedor) só se a medição indicar espaço. Porque: a maior parte do ganho vem das primeiras camadas; o resto custa complexidade.
16. **DEVERIA** usar resolvedor genérico de roteirização quando houver pelo menos duas restrições entre capacidade, janelas, precedência, elegibilidade e múltiplos depósitos. Porque: a combinação torna o código próprio frágil.
17. **DEVERIA** decompor por zona ou cluster geográfico quando o número de tarefas por rodada exceder o que o resolvedor resolve dentro do limite de tempo, e reconciliar nas fronteiras (reatribuir tarefas de borda). Porque: tempo de busca cresce mais que linear com o tamanho.
18. **DEVERIA** gravar, por rodada, entrada, parâmetros, tempo gasto, custo da solução inicial e final, tarefas não atendidas e motivo. Porque: sem isso não há depuração nem medição de qualidade.
19. **DEVERIA** comparar toda mudança de algoritmo ou peso em modo sombra (calcular sem aplicar) sobre tráfego real antes de liberar, e depois em experimento alternado no tempo ou por região. Porque: simulação offline não captura reação de motoristas e clientes, e experimento simultâneo em pools compartilhados contamina o controle.
20. **DEVERIA** usar objetivo que equilibre carga (ou penalize rota máxima) quando justiça entre recursos ou término simultâneo importa. Porque: a soma total sozinha pode sobrecarregar um recurso.
21. **EVITAR** parear cada pedido, no instante da chegada, com o recurso mais próximo em sistemas com concorrência por oferta. Porque: é míope e subótimo, como mostra o exemplo de 12 contra 8 minutos.
22. **EVITAR** distância em linha reta como custo de decisão quando a malha viária é restritiva (rios, vias de mão única, barreiras). Porque: o recurso "mais próximo" pode estar a muito mais tempo de distância; use tempo de deslocamento da rede viária ([matrizes](./15-tempo-de-deslocamento-matrizes-e-isocronas.md)).
23. **EVITAR** meta-heurística sem limite de tempo ou sem critério de parada por estagnação. Porque: é a causa comum de rodadas que não terminam e de atraso em cascata.
24. **EVITAR** tratar a solução de resolvedor como verdade: validar a viabilidade (capacidade, janelas, precedência) em verificador independente antes de publicar a rota. Porque: erro de modelagem ou de arredondamento de tempo gera rota inválida silenciosa.
25. **EVITAR** inferir a qualidade pelo número de iterações ou pelo tempo de execução. Porque: ambos não dizem nada sobre a distância ao ótimo; use gap contra limite inferior, melhor conhecida ou baseline.
26. **EVITAR** mudar zonas com frequência ou com regras que o operador não consegue explicar. Porque: territórios são parte do contrato com o recurso (motorista) e com a operação.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Um único recurso, poucas dezenas de paradas, sem janelas | Construtiva por inserção + melhoria por troca de arestas (2-opt/Or-opt); para até cerca de uma dezena de paradas, enumeração exata ou programação dinâmica | Heurística com meta-heurística leve (reinício ou perturbação) para centenas |
| Vários recursos com capacidade, sem janelas, instância média | Construtiva por economias ou varredura + melhoria entre rotas (realocar, trocar) | Resolvedor genérico se houver mais de uma restrição extra |
| Janelas de tempo, precedência, habilidades, vários depósitos | Resolvedor genérico de roteirização com limite de tempo; modelar tempo como dimensão acumulada com folga (espera) | Heurística própria só se a latência exigir resposta abaixo de poucas centenas de ms |
| Só atribuição um-para-um (sem sequência) | Pareamento bipartido ponderado em lote | Se houver sequência ou rota, volte a roteirização |
| Pedidos chegam continuamente, escassez local de recursos | Lote em janela curta (segundos) + atribuição global | Se oferta é folgada e a latência de confirmação é crítica, guloso imediato |
| Pedidos urgentes e não urgentes misturados | Buffer: atribuir urgentes primeiro, adiar os demais até a próxima janela | Janela única uniforme se a urgência é homogênea |
| Pedido novo e rotas em execução, plano comunicado | Inserção incremental na melhor posição + reotimização periódica com compromissos fixados | Reotimização livre só quando nada foi comunicado |
| Volume por rodada ultrapassa o limite do resolvedor | Decompor por zona/cluster, resolver em paralelo, reconciliar fronteiras | Aumentar o limite de tempo apenas se a latência permitir |
| Área homogênea com demanda previsível e rotina diária | Territórios fixos (zonas) + roteirização por zona | Zonas dinâmicas por densidade se a demanda varia muito |
| Objetivo é equilibrar trabalho entre recursos | Penalizar a maior rota (span) ou desvio da média | Soma total se o equilíbrio não importa |
| Pedidos não cabem todos | Marcar tarefas opcionais com penalidade de não atendimento (por prioridade) | Se tudo é obrigatório, aumentar frota ou relaxar janelas |
| Precisa medir qualidade | Gap contra limite inferior quando disponível; senão contra a melhor conhecida em instâncias de referência; senão contra baseline operacional em A/B | Nunca "parece bom" ou "rodou rápido" |
| Oferta é folgada em geral e tarefas são independentes | Guloso imediato com bom filtro e custo em tempo real | Lote em janela curta |

> Nota (posição minoritária): parte da literatura de despacho defende que lote por janelas fixas, mesmo curtas, é ele mesmo uma política míope, por casar tudo o que está disponível naquele instante sem considerar o futuro. Propõe, como alternativa, ajustar online os pesos da atribuição a partir de uma estimativa do valor futuro de cada recurso (aprendizado por reforço) ou usar previsão de demanda. A posição dominante em produção continua sendo lote curto + pesos bem escolhidos + filtros; as abordagens com valor futuro são refinamentos sobre a mesma formulação de atribuição, não a substituem.

> Nota (posição minoritária): alguns autores indicam que a espera deliberada do recurso depois de atender (em vez de sair já em direção à próxima parada) nunca piora e frequentemente melhora o resultado em problemas dinâmicos com janelas. Isto vale com esperas em local estratégico e com taxa de chegada alta; com demanda rara o ganho é pequeno.

## Checklist

**Ao planejar**
- [ ] Objetivo escrito em unidades de negócio, com pesos por termo e responsável pela decisão do peso.
- [ ] Restrições classificadas em rígidas, suaves e opcionais, com penalidade de não atendimento definida.
- [ ] Fonte de custo escolhida (tempo vs. distância), com política de atualização e de cache da matriz.
- [ ] Tempo de serviço por parada estimado (e variabilidade), incluindo espera do cliente.
- [ ] Tipos de tarefa e recurso mapeados para elegibilidade (habilidades, veículo, jornada, pausas, depósitos de saída e chegada).
- [ ] Escala esperada: tarefas por rodada, recursos por rodada, picos; latência máxima aceitável por rodada.
- [ ] Política de rodada definida: guloso imediato, lote com janela X s, reotimização periódica Y s, ou híbrida.
- [ ] Regra de congelamento: o que é fixo após comunicado, iniciado ou dentro de um horizonte.
- [ ] Decomposição prevista (zonas, clusters) e regra de reconciliação de fronteira.
- [ ] Baseline e método de medição definidos antes da implementação (gap, A/B, instâncias de referência, dias históricos).
- [ ] Comportamento em falha definido: o que acontece se o resolvedor estoura o tempo, falha ou devolve inviável.
- [ ] Privacidade de posição de motoristas e clientes ([privacidade](./24-privacidade-de-dados-de-localizacao.md)) considerada nos logs de rodada.

**Ao revisar**
- [ ] A solução publicada passa por verificador independente (capacidade, janelas, precedência, elegibilidade).
- [ ] Há limite de tempo e critério de parada; a melhor solução até ali é devolvida.
- [ ] Existe primeira solução viável antes da melhoria.
- [ ] Tarefas não atendidas são reportadas com motivo, e não escondidas.
- [ ] Reotimização parte do estado atual e respeita compromissos fixados; número de paradas reordenadas após comunicadas é medido.
- [ ] Filtro de candidatos reduz a matriz antes da atribuição; filtros não eliminam o único recurso viável de uma tarefa.
- [ ] Custo de deslocamento usa tempo de rede viária, e não distância em linha reta, quando a malha é restritiva.
- [ ] Logs por rodada permitem reproduzir a decisão (entrada, parâmetros, saída, tempo).
- [ ] Mudanças de peso e algoritmo passaram por modo sombra e por experimento alternado.
- [ ] Qualidade medida contra algo (limite inferior, melhor conhecida, baseline), não contra "tempo de execução".

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cada pedido novo vai ao recurso mais próximo no ato; clientes ao lado de recursos ociosos esperam enquanto um recurso é disputado | Lote por janela curta com atribuição global; custo em tempo, não em linha reta |
| Média de pickup caiu em teste offline, mas piorou em produção | Teste offline ignora reação do campo; usar modo sombra e experimento alternado por região/tempo |
| Rotas ordenadas por "cliente mais próximo do último" e ninguém mede o gap | Vizinho mais próximo fica tipicamente cerca de 25% acima do melhor em instâncias aleatórias; aplicar melhoria local (2-opt/Or-opt) e medir |
| Rota publicada viola janela ou capacidade | Verificador independente antes de publicar; revisar tempo de serviço e arredondamento do modelo |
| Rodada de otimização às vezes passa de minutos | Limite de tempo + devolver melhor solução; decompor por zona; critério de parada por estagnação |
| Motorista vê a rota mudar a cada pedido novo | Congelar o que foi comunicado; inserção incremental; penalizar mudança |
| Sistema devolve "infactível" em dias de pico | Tarefas opcionais com penalidade; relaxar janelas suaves; sinalizar tarefas não atendidas |
| Solução ótima em distância, mas um motorista faz tudo e outros ficam parados | Objetivo com custo fixo por veículo e penalização da maior rota |
| Distância usada como proxy de tempo com janelas ativas | Matriz de tempo com tráfego; revisar a cada mudança de regime |
| Zona fixa deixa recursos ociosos enquanto a vizinha está saturada | Reatribuição de borda ou empréstimo entre zonas; zonas revisadas por densidade |
| Meta-heurística complexa antes de ter baseline | Medir construtiva + melhoria local primeiro; só subir se houver gap relevante |
| Resolvedor roda do zero a cada época e descarta o plano anterior | Partida a quente com a solução anterior e estado atual |
| Matriz cheia de todos os recursos contra todas as tarefas em cada rodada | Filtrar candidatos por raio, tempo máximo e elegibilidade antes de montar a atribuição |
| Qualidade citada como "iterações" ou "ms de execução" | Gap contra limite inferior, melhor conhecida ou baseline |
| Janela de lote fixa em todo lugar e horário | Ajustar por densidade; medir custo × latência de confirmação |

## Exemplo agnóstico

Atribuição em lote com filtro, seguida de roteirização local de rotas em curso. Pseudocódigo neutro.

```
// Época de decisão a cada T segundos (T pequeno, ajustável por região)
função rodada(estado, agora):
    tarefas   = tarefas_pendentes(estado)                    // ainda sem atribuição
    recursos  = recursos_elegíveis(estado, agora)            // livres ou com capacidade restante
    congelado = compromissos_comunicados(estado)             // paradas fixas e em curso

    // 1. candidatos por tarefa: filtro barato antes do custo caro
    pares = []
    para t em tarefas:
        cand = k_mais_próximos(t.local, recursos, k = K, tempo_máx = TMAX,
                               onde = elegível(t))      // filtro DENTRO da busca: senão os K mais próximos podem ser todos inelegíveis
        para r em cand:
            c = custo_deslocamento(r.posição_atual, t.local)      // da matriz de tempo
            pares.adicionar((t, r, peso(c, t.prioridade, t.atraso, r.carga)))

    // 2. atribuição global: cada tarefa a no máximo 1 recurso, cada recurso a no máximo cap(r) tarefas
    atribuição = resolver_atribuição(pares, objetivo = max_peso, limite_tempo = LT)

    // 3. reotimização da rota de cada recurso afetado, respeitando compromissos
    para r em recursos_afetados(atribuição):
        rota_anterior = rota_vigente[r]                 // já verificada, sem as tarefas novas
        candidata = melhorar_rota(
            inicio     = r.posição_atual,
            paradas    = rota_anterior + atribuição[r],
            fixas      = congelado[r],        // não reordenar
            restrições = [capacidade, janelas, precedência],
            limite_tempo = LT_ROTA)
        se verificar(candidata) passa: rotas[r] = candidata
        senão: atribuição.remover(r)            // vale a rota anterior; tarefas novas voltam ao buffer

    // o estado pode ter mudado durante o cálculo: publicar por recurso, numa transação condicional
    para r em recursos_afetados(atribuição):
        publicado = gravar(rotas[r], tarefas de atribuição[r] como ATRIBUÍDAS)
                    SE r.versão == versão lida E toda tarefa ainda está PENDENTE
        se não publicado: atribuição.remover(r); rotas.remover(r)   // tarefa cancelada, ou recurso tomado por outra rodada

    // 4. política de não atribuídas
    para t em tarefas sem atribuição publicada:
        se t.urgência alta ou t.espera > ESPERA_MAX: escalar(t)
        senão: manter no buffer para a próxima época

    registrar(rodada, entrada, parâmetros, custo_inicial, custo_final, tempo, não_atendidas)
    retornar atribuição, rotas
```

Modelagem de roteirização com janelas e coleta/entrega (esquema declarativo):

```
recursos[r]: início, fim, capacidade, jornada[ini,fim], habilidades, custo_fixo
tarefas[t]:  local, serviço, janela[ini,fim], demanda, exige_habilidades, prioridade
pares[p]:    coleta(t1), entrega(t2)

dimensão tempo:   acumulado(parada) = max(chegada, janela.ini) + serviço; folga = espera permitida
dimensão carga:   acumulado(parada) += demanda; ≤ capacidade[r]
restrições:       mesmo_recurso(coleta, entrega); tempo(coleta) ≤ tempo(entrega)
opcionais:        tarefas podem ficar fora da rota com penalidade proporcional a prioridade
objetivo:         Σ custo_viagem + Σ custo_fixo(r usado) + penalidade_não_atendida + α · maior_rota
construção:       inserção mais barata (rápida, viável)
melhoria:         busca local com meta-heurística; limite de tempo LT; parar por estagnação
saída:            rotas, horários previstos por parada, tarefas não atendidas com motivo
```

Medição de qualidade sem ótimo:

```
gap_LB   = (custo − limite_inferior) / limite_inferior         // garantido, se houver limite
gap_BKS  = (custo − melhor_conhecida) / melhor_conhecida        // em instâncias de referência
ganho    = (custo_baseline − custo) / custo_baseline            // baseline operacional, A/B por região e tempo
curva    = custo(t) para t em {1s, 2s, 4s, 8s, ...}             // retorno decrescente: define LT
```

## Referências

**Livros**
- Paolo Toth e Daniele Vigo (orgs.), *Vehicle Routing: Problems, Methods, and Applications*, 2ª ed., SIAM, 2014, caps. 3, 4, 7 (heurísticas), 9 (janelas de tempo), 10 e 11 (coleta e entrega), 15 (problemas dinâmicos), 17 (software) — https://vufind.katalog.k.utb.cz/Record/kn-ocn896212133/TOC — embasa: estrutura da família de problemas (CVRP, janelas de tempo, coleta e entrega, dinâmico) e onde cada técnica é tratada (conteúdo dos capítulos não aberto: citado por conhecimento consolidado; as regras foram confirmadas pelas fontes abertas abaixo).
- William J. Cook, *In Pursuit of the Traveling Salesman*, Princeton University Press, 2012 — https://press.princeton.edu/books/paperback/9780691163529/in-pursuit-of-the-traveling-salesman — embasa: caracterização do TSP como problema central e de seu estado de resolução (apenas a página da editora foi aberta; detalhes algorítmicos citados por conhecimento consolidado e confirmados na fonte sobre heurísticas do TSP).

**Artigos/papers**
- Victor Pillac, Michel Gendreau, Christelle Guéret, Andrés L. Medaglia, *A Review of Dynamic Vehicle Routing Problems* (CIRRELT-2011-62; versão publicada em European Journal of Operational Research, 2013) — https://www.cirrelt.ca/DocumentsTravail/CIRRELT-2011-62.pdf — embasa: grau de dinamismo, reotimização periódica por épocas de decisão, pool de soluções, estratégias de espera, relocação e buffer de pedidos, avaliação de desempenho em problemas dinâmicos.
- Equipe de pesquisa da Lyft, *A Better Match for Drivers and Riders: Reinforcement Learning at Lyft* — https://arxiv.org/pdf/2310.13810 — embasa: pareamento em lote a cada poucos segundos, exemplo numérico de falha do guloso (12 contra 8 minutos), formulação como pareamento bipartido de peso máximo, filtro de pares candidatos, contrapartida entre janela maior e latência, e a nota minoritária de pesos por valor futuro.
- Resumo do mesmo artigo — https://arxiv.org/abs/2310.13810 — embasa: abstract e confirmação de autoria e publicação.

**Blogs**
- Uber, *Matching* (página de marketplace) — https://www.uber.com/gb/en/marketplace/matching/ — embasa: pareamento em lote por janela de poucos segundos para reduzir espera média, e "o mais próximo nem sempre é o mais rápido".
- InfoQ, cobertura do redesenho do despacho da DoorDash (2026) — https://infoq.com/news/2026/11/doordash-dispatch-redesign — embasa: separação coordenador com estado e trabalhadores sem estado, decomposição por clusters geográficos e reconciliação, execuções em até 20 s, implantação por modo sombra e experimentos alternados no tempo; fonte secundária.

**Sites/guias de referência**
- Google OR-Tools, guia de roteirização de veículos — https://developers.google.com/optimization/routing/vrp — embasa: formulação do VRP, minimização da maior rota via custo de span global, dimensão de acumulação.
- Google OR-Tools, opções de roteirização — https://developers.google.com/optimization/routing/routing_options — embasa: estratégias de primeira solução (economias, varredura, inserção mais barata, arco mais barato) e meta-heurísticas (descida gulosa, busca local guiada, recozimento simulado, busca tabu).
- Google OR-Tools, janelas de tempo — https://developers.google.com/optimization/routing/vrptw — embasa: dimensão de tempo com folga para espera e restrições de intervalo por parada.
- Google OR-Tools, coleta e entrega — https://developers.google.com/optimization/routing/pickup_delivery — embasa: pares de coleta/entrega, mesmo veículo e precedência por acumulação.
- VROOM, documentação da API — https://github.com/VROOM-Project/vroom/blob/master/docs/API.md — embasa: modelo de dados (tarefa, par coleta-entrega, veículo), habilidades, prioridades, capacidade multidimensional, janelas e pausas.
- VROOM, repositório — https://github.com/VROOM-Project/vroom — embasa: escopo (TSP, CVRP, VRPTW, PDPTW), uso de matriz de custo externa, benchmarks de regressão de qualidade e tempo.
- CVRPLIB — https://galgos.inf.puc-rio.br/cvrplib/index.php/en/ — embasa: instâncias de referência, melhor solução conhecida e indicação de otimalidade para medir gap.
- Wikipedia, *Travelling salesman problem* — https://en.wikipedia.org/wiki/Travelling_salesman_problem — embasa: vizinho mais próximo cerca de 25% acima, Christofides com fator 1,5, 2-opt, 3-opt, Lin-Kernighan, limites inferiores de Held-Karp.

Fontes sugeridas não abertas e não citadas como embasamento: artigos originais de Clarke e Wright (1964) e Dantzig e Ramser (1959) (acesso negado pela editora); o conceito de economias foi confirmado pela descrição da estratégia de economias no guia de opções do OR-Tools. Blog de engenharia da DoorDash (2020) inacessível (acesso negado); o que se usou sobre despacho da DoorDash vem da cobertura secundária acima.
