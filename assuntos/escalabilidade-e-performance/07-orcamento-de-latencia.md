---
assunto: escalabilidade-e-performance
topico: orcamento-de-latencia
resumo: Como derivar uma meta de latência da experiência do usuário, repartí-la entre os saltos do caminho da requisição com composição estatística correta, propagar o prazo restante pela cadeia e manter o orçamento verificado contra medições.
quando_ler: ao definir a meta de latência de uma funcionalidade nova, ao adicionar uma dependência síncrona ao caminho de uma requisição, ao desenhar fan-out ou cadeias de chamadas, ou quando a soma das latências dos componentes não cabe na meta.
relacionados: [escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade, escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/25-prevencao-de-regressoes-de-desempenho, resiliencia-e-tolerancia-a-falhas, observabilidade-e-operacao, arquitetura-de-clientes, apis-e-contratos]
---
# Orçamento de latência

## Conceitos

**Orçamento de latência** é a meta de tempo de resposta de ponta a ponta, definida a partir da experiência que o usuário (ou o sistema chamador) precisa ter, repartida entre os componentes do caminho crítico da requisição. Cada componente recebe uma fatia que deve respeitar, do mesmo modo que um orçamento financeiro: a soma das fatias, mais uma reserva, não pode exceder o total. O orçamento transforma "o sistema está lento" em "o componente X gastou 140 ms de uma fatia de 100 ms".

**Por que existe.** Sem orçamento, cada time otimiza o próprio componente contra um critério local ("p99 abaixo de 200 ms") e ninguém é dono da soma. A latência de ponta a ponta degrada por acúmulo de fatias razoáveis. O orçamento dá a cada decisão de projeto (nova dependência síncrona, nova chamada na cadeia, nova validação) um custo mensurável contra um total finito.

**Meta, orçamento e SLO.** A meta é o resultado desejado para o usuário. O orçamento é a decomposição da meta por componente. O SLO é o compromisso formal medido e o seu error budget; a definição formal deles está em [../observabilidade-e-operacao/](../observabilidade-e-operacao/) e não é repetida aqui. Timeouts, retry e circuit breaker são mecanismos de proteção e estão em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/). Este tópico trata de como o orçamento dimensiona esses valores, não de como os mecanismos funcionam.

### Limiares de percepção humana

Três limites clássicos de tempo de resposta, atribuídos a pesquisa dos anos 1960 e consolidados na literatura de interação:

| Limite | Percepção | Consequência de projeto |
|---|---|---|
| ~0,1 s | O sistema reage "instantaneamente"; o resultado é o próprio feedback | Manipulação direta (seleção, arrastar, digitar) deve ser atendida sem ir ao servidor |
| ~1 s | O fluxo de pensamento se mantém; o usuário nota o atraso, mas continua livre | Meta para navegação e consulta; acima disso, indicar que o sistema está ocupado |
| ~10 s | Limite da atenção; o usuário passa a fazer outra coisa | Operação acima disso vira fluxo assíncrono com progresso percentual e cancelamento |

Valores complementares usados em desempenho percebido: resposta visível a uma ação em até ~100 ms, o que deixa ~50 ms para o tratamento da entrada porque trabalho em segundo plano ocupa a thread em fatias de até 50 ms; quadros de animação a cada ~16 ms (60 quadros/s), dos quais ~10 ms são do código da aplicação. Atraso perceptível começa em ~100–200 ms; acima de ~300 ms a interação parece lenta; perto de 1 s o usuário começa a trocar de tarefa mentalmente. O orçamento de carregamento e renderização do cliente é tratado em [../arquitetura-de-clientes/](../arquitetura-de-clientes/).

**Consequência decisiva:** o orçamento de 100 ms para feedback não cabe numa ida ao servidor em quase nenhum caso real (ver piso físico abaixo). Feedback imediato é responsabilidade do cliente (resposta otimista, estado local); o servidor entra no orçamento de ~1 s.

### Piso físico da rede

A latência de um salto de rede é a soma de propagação (distância ÷ velocidade do sinal), transmissão (tamanho ÷ taxa do enlace), processamento nos equipamentos e enfileiramento. A propagação em fibra é cerca de dois terços da velocidade da luz no vácuo: no melhor caso, **~1 ms de RTT por 100 km** de distância. Exemplos de RTT ideal em fibra: ~56 ms entre duas cidades a 5.600 km; ~160 ms a 16.000 km, e 200–300 ms na prática por causa do roteamento. O último trecho até o usuário frequentemente pesa mais que o trecho de longa distância (da ordem de 10–65 ms conforme a tecnologia de acesso). O piso é física, não otimização: nenhuma engenharia de servidor o reduz. Latência entre regiões e arquitetura multi-região estão em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/).

### Composição: porque médias e percentis não se somam

Seja `T = T1 + T2 + ... + Tk` uma cadeia **em série** de componentes independentes.

- A **média** soma: `E[T] = ΣE[Ti]`. A **variância** soma (sob independência).
- Os **percentis não somam.** O p99 da soma não é a soma dos p99. Somar médias subestima o tempo real da cauda. Somar percentis altos pode superestimar (caudas independentes raramente coincidem) ou, para caudas pesadas e componentes correlacionados (sobrecarga compartilhada, mesma réplica lenta), subestimar.
- **Limite conservador garantido** (desigualdade de união): `P(T > Σ qi) ≤ Σ εi`, onde `qi` é o quantil `1−εi` do componente `i`. Logo, se a soma dos quantis `1−ε/k` de `k` componentes cabe na meta, o quantil `1−ε` da cadeia cabe. Para meta de p99 (`ε = 1%`) em 5 etapas em série, orce cada etapa em p99,8.
- A cauda de uma cadeia não cresce linearmente com o comprimento: o p99 de 10 etapas não é 10 vezes o p99 de uma. Mas a **probabilidade de pelo menos uma etapa cair na cauda** cresce: `1 − (1−ε)^k`.

Seja agora um **fan-out paralelo** em que a resposta espera todos os `N` ramos (`T = max(T1..TN)`):

- A fração de requisições que excedem o limiar `t` é `1 − (1−ε)^N`, onde `ε` é a probabilidade de um ramo exceder `t`.

| ε por ramo | N=1 | N=10 | N=100 | N=1000 |
|---|---|---|---|---|
| 1% (p99) | 1% | 9,6% | 63,4% | ~100% |
| 0,1% (p99,9) | 0,1% | 1,0% | 9,5% | 63,2% |
| 0,01% (p99,99) | 0,01% | 0,1% | 1,0% | 9,5% |

Com ramos em p99,99 e 2.000 destinos, quase uma em cada cinco requisições (18%) excede o limiar. Regra de projeto: para que o fan-out de `N` ramos cumpra o quantil `1−ε` de ponta a ponta, cada ramo precisa cumprir o limite em aproximadamente `1−ε/N`. Fan-out de 100 com meta de p99 exige ramos em p99,99.

Em um **quórum** (esperar `k` de `n` respostas) as respostas mais lentas são ignoradas e o p99 cai muito em relação a esperar todas ou a uma cadeia: é a alavanca de composição mais forte contra a cauda, ao custo de redundância.

### Fila: o orçamento só vale para uma carga declarada

Em uma fila simples, o número médio de itens no sistema cresce como `ρ/(1−ρ)`: ~1 com 50% de utilização, ~9 com 90%, ~99 com 99%. A latência explode perto da saturação. Todo orçamento por componente é válido para um **nível de carga declarado**; um aumento modesto de tráfego ou perda de capacidade empurra a utilização e estoura fatias que cabiam. Latência de cauda alta é um bom indicador antecipado de sobrecarga. Detalhes em [./03-leis-de-escalabilidade-e-teoria-de-filas.md](./03-leis-de-escalabilidade-e-teoria-de-filas.md).

### Propagação de prazo

Em vez de cada serviço aplicar um timeout fixo e independente às chamadas que faz, o **prazo é definido uma vez no topo da cadeia** e cada chamada seguinte herda o que **resta**. Com 30 s de orçamento e 7 s já gastos, a próxima chamada recebe 23 s. Efeitos:

- Serviço a jusante não inicia nem termina trabalho que o chamador já abandonou (esforço sem crédito durante sobrecarga).
- A fatia de cada salto se ajusta ao tempo real consumido pelos anteriores, não a uma divisão fixa.
- Na rede, transmitir o **tempo restante** (relativo) em vez do instante absoluto evita erro por relógios dessincronizados; cada receptor converte para um prazo local usando o relógio monotônico próprio.

O cancelamento acompanha o prazo: ao expirar, o chamador falha a chamada e o receptor é cancelado, mas o cancelamento não interrompe sozinho o trabalho já iniciado; a aplicação precisa verificar o estado de cancelamento em pontos seguros e parar.

## Regras

**Derivação da meta**

1. **DEVE** derivar a meta da experiência exigida (limiar de percepção do tipo de interação ou prazo do sistema chamador), nunca da latência que o sistema já tem. Porque: uma meta derivada do estado atual legitima a degradação acumulada.
2. **DEVE** declarar a meta como par (limite, percentil, janela e carga), por exemplo "p99 ≤ 800 ms, medido no cliente, com carga de até X req/s". Porque: limite sem percentil e sem carga não é verificável nem composto.
3. **DEVE** usar percentis (p95, p99 ou p99,9 conforme a criticidade), não a média, como base do orçamento do caminho interativo. Porque: a média esconde a cauda, e o usuário percebe a cauda; em fan-out a cauda domina.
4. **DEVERIA** definir metas distintas por classe de requisição (interativa, em lote, escrita, leitura leve), não uma meta global. Porque: cargas heterogêneas têm exigências heterogêneas e uma meta única fica folgada para umas e inviável para outras.
5. **DEVE** tratar feedback de manipulação direta (≤ ~100 ms) como orçamento do cliente, resolvido localmente, e orçar o servidor contra o limiar de ~1 s. Porque: o piso de rede mais o último trecho consomem sozinhos a maior parte de 100 ms.
6. **DEVE** converter operações que passam de ~10 s em fluxo assíncrono com progresso e cancelamento, em vez de tentar encaixá-las em um orçamento síncrono. Porque: acima desse limite o usuário abandona a atenção.

**Decomposição e composição**

7. **DEVE** começar o orçamento pelo desconto das parcelas não controláveis: processamento e renderização do cliente, rede até a borda (no percentil real da população de usuários) e a reserva de retorno (montar, serializar e enviar a resposta). Porque: o que sobra é o orçamento que os componentes de servidor podem repartir.
8. **DEVE** mapear o grafo de chamadas e identificar o **caminho crítico**: em série, as fatias somam; em paralelo, vale a do ramo mais lento exigido. Porque: ramos fora do caminho crítico não consomem orçamento, e otimizá-los não reduz a latência de ponta a ponta.
9. **DEVE** repartir o orçamento por **fatias medidas** (piso mais variância de cada componente), não em partes iguais nem em percentuais fixos. Porque: divisão fixa falha quando uma etapa tem variação legítima maior e quando outras terminam mais cedo.
10. **DEVE** distribuir a probabilidade de excedência entre os componentes: com `k` etapas em série, cada uma é orçada em um percentil mais alto que o da meta (aproximadamente `1−ε/k`); com fan-out de `N` ramos obrigatórios, cada ramo em `1−ε/N`. Porque: somar fatias no mesmo percentil da meta subestima a cauda composta.
11. **DEVE** validar a composição por **simulação a partir de distribuições medidas** (amostras reais dos componentes, preservando correlação quando houver traços conjuntos) ou por medição de ponta a ponta, antes de aceitar um orçamento. Porque: percentis não são aditivos e o limite conservador da desigualdade de união pode ser caro demais para ser a única ferramenta.
12. **DEVE** manter uma **reserva explícita** de folga (ponto de partida: 10% a 20% da meta, a calibrar por medição) além das fatias. Porque: variação de rede, coleta de lixo, mudança de carga e dependências novas consomem a folga antes de consumirem a meta.
13. **DEVE** declarar por dependência a carga para a qual a fatia vale (taxa de chamadas, tamanho de carga útil, utilização) e manter folga de capacidade abaixo da região de saturação. Porque: a latência cresce de forma abrupta perto de 100% de utilização e invalida o orçamento.

**Propagação de prazo, profundidade e fan-out**

14. **DEVE** definir o prazo uma vez no ponto de entrada e propagá-lo como tempo restante a cada chamada a jusante; a fatia da chamada é `min(teto local da operação, prazo − agora − reserva posterior)`. Porque: cada salto gasta de um orçamento único e decrescente, e não recebe um novo timeout.
15. **DEVE** descontar de cada prazo propagado uma margem para trânsito de rede e processamento local de retorno, e manter um teto de prazo para dependências rápidas ou não críticas. Porque: sem a margem, o chamador desiste antes de receber a resposta que o receptor entregou a tempo.
16. **DEVE** contar o **tempo de fila** (espera em fila, pool de conexões e pool de threads) como consumo do orçamento, e rejeitar na entrada trabalho cujo prazo já expirou ou cujo tempo restante é menor que o mínimo útil. Porque: executar trabalho de quem já desistiu consome capacidade sem entregar valor.
17. **DEVE** propagar cancelamento junto com o prazo e verificar o tempo restante antes de cada etapa de uma requisição de múltiplos estágios. Porque: sem isso a árvore de chamadas continua trabalhando para uma requisição já perdida.
18. **DEVE** dimensionar tentativas adicionais (retry, requisição redundante) com o tempo **restante**, jamais com o teto original; abster-se de repetir quando o restante é menor que o mínimo útil da dependência. Porque: uma repetição com prazo menor que a latência normal da dependência só adiciona carga. Mecanismos em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/).
19. **DEVE** limitar a **profundidade síncrona** do caminho crítico (ponto de partida: três a quatro saltos) e o **fan-out por requisição**, registrando os limites no orçamento. Porque: cada salto custa processamento, serialização, rede e fila próprios, e cada ramo adicional aumenta a probabilidade de a cauda aparecer.
20. **DEVERIA** classificar ramos de fan-out em **obrigatórios** e **opcionais**, dando aos opcionais fatia menor e resposta degradada marcada em vez de espera. Porque: um ramo opcional lento não deve segurar a resposta inteira.
21. **EVITAR** timeout fixo por serviço sem relação com o prazo restante, ou sem prazo algum. Porque: sem prazo, uma requisição pode ocupar recursos indefinidamente; com prazo longo demais, camadas superiores esgotam recursos quando as inferiores sofrem.
22. **EVITAR** que a soma dos tetos locais das chamadas em série exceda o prazo da cadeia sem ser percebido. Porque: os tetos serão sempre cortados pelo prazo restante, e a última dependência da cadeia fica sistematicamente sem tempo.

**Governança e verificação**

23. **DEVE** tratar a fatia de cada dependência como **contrato** entre times: latência (p50, p99, p99,9) em carga declarada, taxa de chamadas esperada, tamanho de carga útil e procedimento em caso de violação. Porque: sem contrato, a negociação ocorre no incidente. Contratos de API em [../apis-e-contratos/](../apis-e-contratos/).
24. **DEVE** comparar continuamente a latência medida por componente (traços distribuídos, durações por trecho no caminho crítico) com a fatia orçada, e alertar quando um componente consome sua fatia de forma sustentada. Porque: o orçamento sem medição vira documento desatualizado. Instrumentação em [../observabilidade-e-operacao/](../observabilidade-e-operacao/).
25. **DEVE** validar o orçamento em teste de desempenho automatizado que falha quando o caminho crítico excede a meta, e reavaliar o orçamento a cada dependência síncrona nova, mudança de fan-out ou mudança de tamanho de dados. Porque: regressão pequena e acumulada é a forma normal de o orçamento estourar. Ver [./25-prevencao-de-regressoes-de-desempenho.md](./25-prevencao-de-regressoes-de-desempenho.md) e [./06-benchmarking-e-medicao-de-desempenho.md](./06-benchmarking-e-medicao-de-desempenho.md).
26. **DEVERIA** manter o orçamento como artefato versionado junto ao código ou ao documento de arquitetura (meta, fatias, premissas de carga, reserva, data da última verificação). Porque: ele precisa ser lido e alterado na revisão da mudança que o afeta.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A interação é manipulação direta (digitar, arrastar, alternar) | Resolva no cliente com estado local ou resposta otimista; orce o servidor como confirmação posterior | Orce o servidor contra o limiar de ~1 s |
| A operação passa de ~10 s | Fluxo assíncrono com identificador, progresso e cancelamento ([../mensageria-e-processamento-assincrono/](../mensageria-e-processamento-assincrono/)) | Mantenha síncrono dentro do orçamento |
| A soma das fatias em série cabe na meta só com médias | Recalcule com percentis altos por etapa (`1−ε/k`) e valide por simulação | Aceite o orçamento após validação ponta a ponta |
| Há fan-out `N` com espera por todos os ramos e meta de cauda | Exija `1−ε/N` por ramo; avalie quórum, requisição redundante com atraso ou resposta suficiente | Mantenha espera por todos se `N` for pequeno e o ramo tiver cauda curta |
| O ramo é opcional ou degradável | Fatia menor, resposta parcial marcada | Trate como obrigatório e orce na cadeia |
| A cadeia síncrona passa de 3–4 saltos | Colapse saltos (agregue, co-localize, mova para assíncrono) | Mantenha, mas deduza o custo fixo por salto do orçamento do último componente |
| Chamadas independentes estão em série | Paralelize; o custo passa de soma para máximo | Mantenha em série se há dependência de dados |
| Dado muda pouco e é lido muito | Cache ou pré-computação para tirar a chamada do caminho ([./10-reducao-de-trabalho-no-caminho-da-requisicao.md](./10-reducao-de-trabalho-no-caminho-da-requisicao.md), [./15-fundamentos-e-camadas-de-cache.md](./15-fundamentos-e-camadas-de-cache.md)) | Reduza o custo da própria chamada (consulta, índice, carga útil) |
| Trabalho não precisa terminar antes da resposta | Mova para fora do caminho crítico (fila, evento, processamento posterior) | Mantenha síncrono e orce |
| A cauda vem de poucas réplicas lentas | Requisição redundante após atraso no percentil alto, com cancelamento da perdedora | Corrija a fonte de variabilidade (compactação, coleta de lixo, interferência) |
| Mesmo com as alavancas a soma não fecha | Renegocie a meta com o produto, mudando a experiência (progresso, carregamento em etapas) | Reduza o escopo da requisição |
| O componente está perto da saturação | Ganhe folga de capacidade antes de otimizar código | Otimize o código se há folga e o custo é de CPU |

> Nota (posição minoritária): algumas abordagens de divisão de SLA entre serviços partem da simples soma dos percentis por serviço como fatia. A posição dominante, adotada aqui, é usar a soma como ponto de partida conservador e validar por simulação ou medição, porque percentis não são aditivos. Outra nota: a média, descartada para o orçamento de cauda, continua útil para medir eficiência e dimensionar capacidade; percentis altos servem como indicador antecipado de sobrecarga, não como medida de eficiência.

> Nota (posição minoritária): defende-se também que deadlines absolutos propagados pela infraestrutura sejam suficientes e que orçamentos por componente sejam desnecessários. Na prática o prazo propagado impede desperdício, mas não diz quem estourou a fatia nem quando uma dependência nova torna a meta inviável; ambos são necessários.

> Nota (limiar de Doherty, fonte secundária): cita-se com frequência um limiar de cerca de 400 ms de resposta, atribuído a Doherty e Thadani (IBM, 1982, "The Economic Value of Rapid Response Time"), abaixo do qual a interação deixaria de impor espera ao usuário. O atlas só conseguiu verificar fontes secundárias; o relatório primário não foi lido. Uma delas afirma que o valor de 400 ms não é uma conclusão enunciada no relatório, e sim uma síntese posterior (o relatório defenderia resposta abaixo de 1 s de modo geral e traria medições, e não um limiar único). Trate o número como heurística conhecida, não como regra: os limites de 0,1 s, 1 s e 10 s de Nielsen continuam sendo a referência deste tópico.

## Checklist

**Ao planejar**

- [ ] A meta de ponta a ponta está derivada de um limiar de percepção ou de um prazo do chamador, com percentil, janela e carga declarados.
- [ ] O feedback imediato está no cliente; o servidor está orçado contra o limiar de ~1 s.
- [ ] As parcelas não controláveis (cliente, rede no percentil real, reserva de retorno) foram descontadas primeiro.
- [ ] O grafo de chamadas foi desenhado, com caminho crítico, ramos paralelos e ramos opcionais marcados.
- [ ] Cada fatia está definida por medição ou estimativa justificada, no percentil ajustado por `ε/k` ou `ε/N`.
- [ ] A composição foi validada por simulação com distribuições medidas ou por protótipo medido.
- [ ] Reserva de folga (10–20% como ponto de partida) está explícita.
- [ ] Profundidade síncrona máxima e fan-out máximo por requisição estão registrados.
- [ ] O prazo é definido na entrada e propagado como tempo restante, com cancelamento; margem de trânsito definida.
- [ ] Cada dependência tem contrato de fatia (percentis, carga, taxa de chamadas, ação em caso de violação).
- [ ] A estratégia para quando a soma não fecha está escolhida (paralelizar, cachear, pré-computar, assíncrono, reduzir saltos).

**Ao revisar**

- [ ] A mudança adiciona dependência síncrona, salto ou ramo de fan-out? Se sim, o orçamento foi atualizado.
- [ ] Os traços mostram duração por trecho no caminho crítico e a comparação com a fatia orçada.
- [ ] Nenhuma chamada a jusante usa timeout fixo desligado do prazo restante.
- [ ] O serviço rejeita trabalho com prazo expirado ou restante menor que o mínimo útil.
- [ ] Repetições e requisições redundantes usam o prazo restante e a mesma raiz de prazo.
- [ ] O tempo de fila e de espera por conexão está contado no orçamento.
- [ ] Existe teste de desempenho automatizado que falha se o caminho crítico exceder a meta.
- [ ] Os percentis medidos de cada componente cabem na fatia sob a carga atual, com folga de capacidade.
- [ ] A data da última verificação do orçamento é recente e as premissas de carga ainda valem.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Orçamento montado somando médias ou p50 dos componentes | Reorce em percentis altos por etapa; valide por simulação ou medição |
| Cada serviço tem "p99 de 200 ms" e o ponto de entrada tem "p99 de 600 ms" para uma cadeia de seis | Orce a partir do total para baixo; calcule o limite composto |
| Fan-out de dezenas ou centenas de ramos com espera por todos e orçamento em p99 | Orce ramos em `1−ε/N`; reduza `N`; use quórum, requisição redundante ou resposta suficiente |
| Cadeia síncrona de cinco ou mais saltos para uma leitura simples | Colapse saltos, agregue dados, pré-compute ou mova trabalho para fora do caminho |
| Timeout fixo em cada salto, sem relação com o prazo da requisição original | Prazo único na entrada, tempo restante propagado |
| Nenhum prazo definido; requisições ficam pendentes por minutos | Defina sempre um prazo realista na entrada; teste de carga para calibrar |
| Serviço a jusante processa requisições cujo chamador já desistiu | Rejeitar na entrada por prazo expirado; propagar e respeitar cancelamento |
| Retry com o teto original da chamada, esgotando o prazo da cadeia | Retry com tempo restante; pular se menor que o mínimo útil |
| Tetos locais das chamadas em série somam mais que o prazo da cadeia | Reconciliar tetos com o prazo; a última etapa não pode depender de "sobra" |
| Orçamento em documento que ninguém lê desde o lançamento | Orçamento versionado, verificado em teste automatizado e em painel de componentes |
| Meta de 100 ms para uma operação que cruza regiões ou o último trecho de rede | Resolver feedback no cliente; reposicionar o serviço mais perto; mudar a meta |
| Orçamento válido apenas no laboratório; em produção estoura em horário de pico | Declarar carga, medir utilização, manter folga de capacidade |
| Otimização de ramo fora do caminho crítico | Medir o caminho crítico antes de otimizar |
| Reserva de folga inexistente: a soma das fatias é exatamente a meta | Reserve 10–20% (calibrar) para rede, cauda e variação |
| Time dono da dependência altera latência ou carga útil sem avisar consumidores | Contrato de fatia com procedimento de violação e verificação no CI |

## Exemplo agnóstico

### 1. Orçamento de uma consulta interativa

Meta derivada da experiência: navegação e consulta devem manter o fluxo de pensamento (~1 s) para 99% das requisições, medido no cliente. Meta: **p99 ≤ 1000 ms**, carga de até 500 req/s.

```
Parcela                                      Fatia (ms)   Observação (ε = parte do 1% que pode exceder)
-------------------------------------------  ----------   ---------------------------------
Cliente: processamento + renderização            250      recebido do orçamento do cliente; ε nas demais
Rede cliente <-> borda (p99,7 da população)      150      ε = 0,3%; medido por região, não por média
Borda / balanceador / gateway                     20
Autenticação e autorização                        30      decisão em cache com prazo de revogação declarado
Serviço orquestrador, trabalho próprio            60
Fan-out paralelo de 3 serviços de domínio        300      ε = 0,5%; máximo dos 3; teto por ramo = 300
   por ramo: lógica 50 + 2 leituras seq. 2x100 + hop 50
Reserva de retorno (montar e enviar resposta)     40      demais parcelas somadas: ε = 0,2%
Margem para variação e cauda                     150      15% da meta
-------------------------------------------  ----------
Total                                           1000
```

Percentis por componente (derivados da regra `1−ε/N` e `1−ε/k`; `0,3% + 0,5% + 0,2% = 1%`, que é o ε do p99):

```
fan-out de 3 ramos obrigatórios      -> cada ramo cumpre 300 ms em ~p99,83   (0,5% / 3)
2 leituras seq. dentro do ramo       -> cada leitura cumpre 100 ms em ~p99,92  (0,5% / 6)
(a ser validado por simulação; a soma de quantis é limite conservador)
```

Orçamento de servidor (borda até a resposta) = 1000 − 250 − 150 = 600 ms, incluindo a margem.

### 2. Prazo propagado por requisição

```
// Todos os tempos em milissegundos, relógio monotônico local.
function tratar(req):
    restante = req.tempo_restante           // recebido na requisição (relativo)
    prazo    = req.instante_de_chegada + restante   // prazo local; a espera em fila já está contada
    restante = prazo - relogio_monotonico()
    if restante <= MINIMO_UTIL_DO_SERVICO:
        return erro(PRAZO_INSUFICIENTE)     // rejeita na entrada; não inicia trabalho

    // a reserva de cada etapa contém só o que vem DEPOIS dela
    reserva_apos_a     = fatia_p_alto(dep_b) + RESERVA_RETORNO    // depois de a: o ramo obrigatório e o retorno
    reserva_apos_ramos = RESERVA_RETORNO                          // depois dos ramos: só o retorno

    dados_a = chamar(dep_a, orcamento = min(TETO_A, prazo - relogio_monotonico() - reserva_apos_a - MARGEM_REDE))
    if dados_a.falhou: return erro(...)

    // ramos paralelos: mesmo prazo base; opcionais com teto menor
    ramos = paralelo(
        chamar(dep_b, orcamento = min(TETO_B, prazo - relogio_monotonico() - reserva_apos_ramos - MARGEM_REDE)),   // obrigatório
        chamar(dep_c, orcamento = min(TETO_C_OPCIONAL, prazo - relogio_monotonico() - reserva_apos_ramos - MARGEM_REDE))   // opcional
    )
    if ramos.b.falhou:   cancelar(ramos.c); return erro(...)
    if ramos.c.falhou:   resposta.marcar_degradada("c")

    return montar(dados_a, ramos)

function chamar(dep, orcamento):
    if orcamento < MINIMO_UTIL(dep): return FALHA_SEM_TEMPO   // sem repetir e sem chamar
    chamada = enviar(dep, tempo_restante = orcamento)         // dep reaplica a mesma regra
    r = aguardar(chamada, timeout = orcamento + MARGEM_REDE)  // quem chama também desiste: dep pode ter travado
    if r é TIMEOUT: cancelar(chamada); return FALHA_PRAZO
    return r
```

### 3. Validação por simulação

```
// amostras: durações reais por componente, de traços de produção
// (preserve linhas de traço para manter correlação entre componentes)
function simular(grafo, amostras, n = 100000):
    resultados = []
    repetir n vezes:
        tracos = sortear_traco(amostras)                 // um traço inteiro, não componente a componente
        t = compor(grafo, tracos)                        // série: soma; paralelo: máximo; quórum: k-ésimo menor
        resultados.adicionar(t)
    return percentil(resultados, 99)

assert simular(grafo, amostras) <= META_P99 - RESERVA     // falha o build se estourar
```

### 4. Verificação contínua

```
por componente c, por janela de 5 min:
    medido_p99[c] = percentil(duracoes_no_caminho_critico[c], 99)
    consumo[c]    = medido_p99[c] / fatia[c]
    se consumo[c] > 1,0 por 3 janelas seguidas: alerta ao time dono de c
ponta a ponta:
    se p99 medido no cliente > META_P99 - RESERVA: abrir revisão do orçamento
em cada mudança que adiciona salto, ramo ou dependência:
    refazer simulação com as fatias novas; falhar a revisão se não couber
```

## Referências

**Livros**

- Betsy Beyer et al., *Site Reliability Engineering*, capítulo "Addressing Cascading Failures" (seção sobre deadlines e propagação) — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: definir prazo no topo da cadeia, propagar o tempo restante, descontar margem de trânsito, rejeitar trabalho com prazo expirado, propagar cancelamento.
- Betsy Beyer et al., *Site Reliability Engineering*, capítulo "Service Level Objectives" — https://sre.google/sre-book/service-level-objectives/ — embasa: percentis em vez de média para latência, metas distintas por classe de requisição.
- Ilya Grigorik, *High Performance Browser Networking*, capítulo "Primer on Latency and Bandwidth" — https://hpbn.co/primer-on-latency-and-bandwidth/ — embasa: componentes da latência de rede, piso físico por distância, RTT em fibra, latência do último trecho, limiares de percepção.

**Artigos/papers**

- Jeffrey Dean, Luiz André Barroso, *The Tail at Scale*, Communications of the ACM, 2013 — https://www.andrew.cmu.edu/user/gaurij/18-847F-Readings/tail_at_scale.pdf (texto integral) e https://research.google/pubs/the-tail-at-scale/ (resumo) — embasa: efeito do fan-out na cauda (63% com 100 ramos em p99; ~1 em 5 com 2.000 servidores em p99,99), requisições redundantes com atraso (~5% de carga extra), exemplo de leitura de 1.000 chaves reduzindo o p99,9 de 1.800 ms para 74 ms com 2% de requisições a mais, resposta suficiente.
- Jakob Nielsen, *Response Times: The 3 Important Limits*, Nielsen Norman Group — https://www.nngroup.com/articles/response-times-3-important-limits/ — embasa: limiares de 0,1 s, 1 s e 10 s e o tratamento de feedback e progresso.

**Blogs**

- Marc Brooker, *Serial, Parallel, and Quorum Latencies* — https://brooker.co.za/blog/2021/10/20/simulation.html — embasa: composição em série, paralelo e quórum e efeito nos percentis.
- Marc Brooker, *Tail Latency Might Matter More Than You Think* — https://brooker.co.za/blog/2021/04/19/latency.html — embasa: exposição do usuário à cauda quando uma ação faz várias chamadas; fan-out de 10 ramos em p99 gera ~10% de requisições lentas.
- Marc Brooker, *Latency Sneaks Up On You* — https://brooker.co.za/blog/2021/08/05/utilization.html — embasa: crescimento abrupto da latência com a utilização e fragilidade do orçamento perto da saturação; percentis altos como indicador antecipado.
- Amazon Builders' Library, *Timeouts, retries, and backoff with jitter* — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter (a URL original da biblioteca redireciona para esta) — embasa: escolher timeout a partir de uma taxa aceitável de falsos timeouts e do percentil correspondente da dependência.
- OneUptime Blog, *How to Divide an End-to-End Deadline Across a Microservice Call Chain* — https://oneuptime.com/blog/post/2026-07-28-divide-end-to-end-deadline-microservice-call-chain/view — embasa: fatia por chamada como mínimo entre teto local e tempo restante menos reserva de retorno, tempo de fila no orçamento, ramos opcionais com teto menor, repetição com prazo restante, requisição redundante com o mesmo prazo. Fonte única para a fórmula exata; ver regra 14 do tópico, também confirmada pelo livro de SRE.

**Sites/guias de referência**

- Laws of UX, *Doherty Threshold* — https://lawsofux.com/doherty-threshold/ — embasa (fonte secundária): atribuição a Doherty e Thadani (IBM, 1982) e o valor de 400 ms em substituição ao padrão anterior de 2 s; a página nomeia o artigo, mas não o lista como citação formal.
- UX Pickle, *Doherty Threshold* — https://uxpickle.com/glossary/doherty-threshold/ — embasa (fonte secundária): ressalva de que 400 ms não é achado enunciado no artigo original, e sim resumo posterior; citar com cautela. O relatório primário (Doherty e Thadani, 1982) não foi aberto.

- Documentação do gRPC, *Deadlines* — https://grpc.io/docs/guides/deadlines/ — embasa: prazo absoluto versus timeout relativo, propagação do tempo restante (evita problemas de relógio), cancelamento que não interrompe sozinho o trabalho já iniciado, ausência de prazo padrão e calibração por teste de carga.
- web.dev, *Measure performance with the RAIL model* — https://web.dev/articles/rail — embasa: 100 ms para resposta visível, 50 ms para tratamento de entrada, 16 ms por quadro, fatias ociosas de até 50 ms.
