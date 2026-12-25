---
assunto: escalabilidade-e-performance
topico: latencia-percentis-e-cauda
resumo: Como descrever, medir, agregar e reduzir a latência de cauda, e como o fan-out transforma eventos raros de um componente em experiência comum do usuário.
quando_ler: ao definir quais métricas de latência observar, ao projetar chamadas em paralelo ou em série entre componentes, ao desenhar ou interpretar um teste de carga, ou ao decidir usar requisições redundantes e respostas parciais.
relacionados: [escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/07-orcamento-de-latencia, escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, escalabilidade-e-performance/13-balanceamento-de-carga, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, resiliencia-e-tolerancia-a-falhas, observabilidade-e-operacao]
---
# Latência: distribuições, percentis e cauda

## Conceitos

**Latência não é um número, é uma distribuição.** Cada requisição produz uma amostra. Resumir milhões de amostras em um único valor descarta justamente o que importa: a forma da distribuição. Distribuições reais de latência são assimétricas, de cauda longa e frequentemente multimodais (um modo para acerto de cache, outro para falha, outro para retransmissão). Não seguem distribuição normal, então média e desvio padrão não descrevem o comportamento e não permitem extrapolar para extremos.

**Termos usados aqui.**

- *Tempo de resposta*: o que o cliente observa, do instante em que a requisição foi (ou deveria ter sido) enviada até o recebimento da resposta. Inclui espera em filas, rede, estabelecimento de conexão e processamento.
- *Tempo de serviço*: só o tempo de processamento depois que a requisição começou a ser atendida.
- *Latência* (sentido estrito): tempo em que a requisição aguarda para ser atendida. Na prática, "latência" costuma ser usada como sinônimo de tempo de resposta; sempre declare qual intervalo está medindo.
- *Percentil pN*: valor abaixo do qual caem N% das amostras. p50 é a mediana. *Cauda* é a região de percentis altos (p99, p99,9 e acima).
- *Fan-out*: uma requisição de entrada dispara N subrequisições, em paralelo ou em série, e só conclui quando (quase) todas respondem.
- *Cauda tolerante*: sistema construído para entregar resposta previsível a partir de componentes imprevisíveis, de modo análogo a um sistema tolerante a falhas que é confiável apesar de componentes não confiáveis.

**Por que a média engana.** A média mistura o caso comum com os raros e não corresponde a nenhuma experiência real. Se 99% das requisições levam 1 ms e 1% leva 1 s, a média é cerca de 11 ms: nenhuma requisição levou 11 ms, e o 1% lento fica invisível. Além disso, 1% das requisições 50 vezes mais lentas que a média implica que as outras 99% são cerca de duas vezes mais rápidas que a média. Supor que a média representa a maioria é esperança, não medição.

**Por que a cauda importa mais que a proporção sugere.**

1. *Usuários e sessões*: um usuário faz muitas requisições por sessão. Com 20 requisições independentes e 1% de chance de lentidão cada, a probabilidade de ao menos uma lenta é 1 − 0,99^20 ≈ 18%.
2. *Fan-out*: ver a aritmética abaixo.
3. *Valor desigual*: clientes com mais dados ou mais atividade tendem a sofrer as requisições mais lentas e costumam ser os mais valiosos.
4. *Sinal precoce de saturação*: latência de cauda em janela curta sobe antes de a média e de erros se moverem.

**Aritmética da amplificação por fan-out** (formulada como "cauda em escala" em *The Tail at Scale*, Dean e Barroso, CACM, 2013; ver Referências). Seja p a probabilidade de uma subrequisição ser "lenta" (acima de um limiar T) e N o número de subrequisições obrigatórias em paralelo, independentes:

- P(requisição composta > T) = 1 − (1 − p)^N
- p = 1%, N = 1 → 1%; N = 10 → 9,6%; N = 100 → 63,4%.
- p = 0,01% (1 em 10.000), N = 2.000 → cerca de 18%.
- Inversão: para que uma fração q das requisições compostas fique abaixo de T, o componente precisa atender T no percentil q^(1/N). Com N = 100: q = 99% exige que o componente cumpra T em p99,99; q = 50% (a mediana composta) exige p99,3. Ou seja, o p99 de um componente vira a mediana do chamador quando N ≈ 70.
- Medição real em árvore de fan-out: p99 de uma folha = 10 ms; p99 de esperar todas as folhas = 140 ms; esperar 95% das folhas = 70 ms. Os 5% mais lentos respondem por metade do p99 total, então técnicas que atacam os outliers rendem muito.

**Cadeias em série.** Latências somam. O percentil da soma não é a soma dos percentis: depende da forma das distribuições e da correlação entre etapas. Componentes correlacionados (sobrecarga compartilhada, fila comum) elevam as caudas juntos; efeitos de cache podem anticorrelacioná-los. Por isso não se projeta o p99 ponta a ponta somando p99 de etapas, e não se infere um percentil a partir de outro. Meça ponta a ponta (ver [orçamento de latência](./07-orcamento-de-latencia.md)).

**Causas comuns de cauda e como reconhecê-las.**

| Causa | Assinatura observável | Como confirmar |
|---|---|---|
| Pausas de coleta de lixo ou de gerenciamento de memória | Picos periódicos, correlacionados com taxa de alocação; todas as requisições em voo no processo param juntas | Logs do runtime de memória; correlacionar picos com pausas; lacunas de timestamp no log |
| Filas (aplicação, pool de conexões, rede, disco) | Latência sobe com utilização e profundidade de fila; tempo de serviço permanece estável | Medir tempo de espera separado do tempo de serviço; profundidade das filas |
| Bloqueio na cabeça da fila (requisição cara na frente de baratas) | Requisições baratas lentas só quando há uma cara por perto; variância de custo intrínseco alta | Latência por classe/tamanho de requisição; histograma bimodal |
| Vizinho barulhento / recursos compartilhados (CPU, cache de processador, banda de memória, rede, disco) | Lentidão em só alguns hosts, intermitente, sem causa na aplicação; tempo "roubado" de CPU | Comparar hosts; métricas de contenção do hospedeiro; mover a carga e ver se a cauda segue |
| Tarefas de fundo (compactação, reconstrução de dados, backup, coleta periódica, rotação de logs) | Picos com período fixo (a cada minuto, hora); autocorrelação temporal | Série temporal por host; cruzar com agenda das tarefas |
| Gerenciamento de energia e térmico | Primeira requisição após ociosidade lenta; degrau de desempenho sob carga sustentada | Variação com a frequência do processador; correlação com ociosidade |
| Rede (perda, retransmissão, incast em respostas simultâneas, congestionamento de chaves) | Modos discretos em múltiplos do timeout de retransmissão (centenas de ms, 1 s); explosão quando muitas respostas chegam juntas a um agregador | Contadores de retransmissão; histograma com modos separados por valores fixos |
| Estabelecimento de conexão, resolução de nomes, partida a frio, falha de cache | Latência alta nas primeiras requisições de uma conexão, instância ou chave | Separar por conexão nova × reutilizada, e por acerto × falha de cache |
| Memória e armazenamento com coleta interna de blocos | Escritas concorrentes elevam muito a latência de leitura (ordem de 100×) | Correlacionar leitura lenta com taxa de escrita |

Eliminar todas as fontes é inviável em ambientes compartilhados e de grande escala; a estratégia correta combina reduzir variabilidade nos componentes e tolerar o que sobra no desenho do caminho da requisição.

**Medir pelo lado do cliente e a omissão coordenada.** O servidor só enxerga o tempo desde que aceitou a requisição. Ficam fora da medição do servidor: espera na fila de aceitação, fila no pool de conexões do cliente, rede, handshakes, e tudo o que acontece em um servidor travado que não registra nada. Quando o medidor *espera a resposta anterior para enviar a próxima* (laço fechado), um travamento suspende também o envio, e as requisições que usuários reais teriam feito durante o travamento — que seriam justamente as lentas — nunca entram nos dados. Isso é a **omissão coordenada**: a medição é coordenada com o sistema sob teste e omite as piores amostras, e o p99 e p99,9 saem muito melhores que a realidade. Exemplo: teste com uma requisição planejada a cada 10 ms durante 1.000 s (100.000 amostras planejadas), com um único travamento de 100 s. Sem correção, o registro tem ~90.000 amostras rápidas e 1 de 100 s: p99,99 parece rápido. Corrigido, as ~10.000 requisições que deveriam ter sido emitidas durante o travamento entram com latências decrescentes de 100 s a 10 ms: o p99 passa a ~90 s e a mediana da cauda é de dezenas de segundos.

A omissão coordenada ocorre também fora de ferramentas de carga: sondas de monitoramento que aguardam o fim para agendar a próxima, bibliotecas cliente que iniciam o cronômetro só depois de obter uma conexão do pool, e cronômetros iniciados na entrada do servidor. A distinção entre modelo **aberto** (chegadas independentes das respostas) e **fechado** (nova requisição só após a resposta anterior, com tempo de reflexão) é decisiva: no mesmo nível de carga, o tempo de resposta médio é muito menor em sistema fechado, a diferença pode ser de ordens de grandeza em carga alta, e convergem apenas lentamente conforme o número de usuários simultâneos cresce. Um modelo *parcialmente aberto* (sessões com poucas ou muitas requisições) aproxima-se de aberto quando a sessão tem cerca de 5 requisições ou menos e de fechado quando tem cerca de 10 ou mais.

**Agregação correta.** Um percentil é uma estatística de ordem: depende da distribuição completa e não pode ser recombinado depois de calculado. A média dos p99 de duas instâncias não é o p99 do conjunto. Exemplo: hosts A e B com p99 de 100 ms e 1.000 ms; a média, 550 ms, não corresponde a nenhum percentil real do fleet. Ponderar pelo volume de requisições também não reconstrói a distribuição. O mesmo vale para janelas de tempo (média de p99 por minuto não é o p99 da hora) e para shards. A forma correta: **agregar histogramas, não percentis**. Histogramas com a mesma definição de buckets são aditivos: soma-se a contagem de cada bucket entre instâncias e entre janelas e calcula-se o percentil sobre o histograma somado. A precisão é limitada pela largura do bucket; buckets de resolução relativa fixa (exponenciais, ou de alto alcance dinâmico com número fixo de dígitos significativos) mantêm erro relativo pequeno com memória constante. Alternativa também agregável: guardar contadores de "requisições abaixo do limiar" e "total", e computar a fração boa agregada.

**Técnicas tolerantes a cauda no caminho da requisição.** Dividem-se em duas classes: *dentro da requisição* (escala de dezenas de milissegundos) e *entre requisições* (escala de segundos a minutos).

- *Requisição protegida (hedged)*: enviar a mesma requisição a uma réplica e, se não houver resposta após um atraso (tipicamente o p95 esperado da classe), enviar uma cópia a outra réplica; usar a primeira resposta e cancelar as demais. Limita a carga extra a ~5% e encurta muito a cauda, porque a lentidão costuma vir de interferência, não da requisição em si. Medição de referência: leitura de 1.000 chaves distribuídas em 100 servidores; hedge após 10 ms reduziu o p99,9 de 1.800 ms para 74 ms com 2% de requisições a mais.
- *Requisição amarrada (tied)*: enfileirar cópias em duas réplicas ao mesmo tempo, cada cópia sabendo da outra; quando uma começa a executar, cancela a outra. Há uma janela de cerca de um atraso médio de rede em que ambas podem começar; o cliente introduz um atraso de ~2× o atraso médio de rede (≤ 1 ms em rede de datacenter) entre as duas cópias. Resultado de referência em leitura de armazenamento distribuído sem cache: mediana −16%, p99 −37%, p99,9 −38% em cluster ocioso; com carga concorrente pesada o perfil ficou quase igual ao de um cluster ocioso sem a técnica, com menos de 1% de overhead de disco.
- *Escolha de réplica por fila ou latência*: sondar filas e enviar à menos carregada é benéfico, mas menos eficaz que enfileirar em duas réplicas, porque a carga muda entre sondagem e envio, o tempo de serviço é difícil de prever, e clientes que escolhem simultaneamente a mesma "menos carregada" criam pontos quentes (efeito manada). Escolher entre duas réplicas aleatórias pela menor fila melhora exponencialmente o balanceamento em relação à escolha uniforme (ver [balanceamento de carga](./13-balanceamento-de-carga.md)).
- *Micropartições*: criar muito mais partições que máquinas (da ordem de 20 por máquina) e atribuí-las dinamicamente. Permite deslocar carga em passos de ~5% em 1/20 do tempo de um mapeamento 1:1, e acelera recuperação de falhas porque muitas máquinas assumem uma fração cada. Ver [hash consistente e distribuição de chaves](./14-hash-consistente-e-distribuicao-de-chaves.md).
- *Replicação seletiva*: detectar ou prever partições quentes e criar réplicas extras delas, sem mover dados.
- *Quarentena por latência*: intermediários observam a distribuição de latência por máquina e excluem temporariamente a lenta, continuando a enviar requisições-sombra para saber quando se recuperou. A lentidão costuma ser temporária e perceptível sob carga alta; remover capacidade de um sistema vivo durante carga alta pode melhorar a latência.
- *Respostas boas o suficiente*: após uma fração suficiente das folhas responder, devolver resultado parcial em troca de latência menor. Só vale quando o resultado de qualquer parte isolada tem baixa importância; precisa ser raro, medido e sinalizado. Também serve para pular subsistemas não essenciais que não respondem a tempo.
- *Requisição canário*: em fan-out muito grande, enviar primeiro a uma ou duas folhas e só expandir se responderem bem; protege contra caminho de código não testado que derrubaria milhares de servidores ao mesmo tempo, com custo de latência pequeno.

**Reduzir a variabilidade no componente (antes de tolerar).** Classes de serviço diferenciadas (interativo sobre lote); filas de baixo nível curtas para que políticas de alto nível tenham efeito rápido; quebrar requisições longas em pedaços menores para intercalar as curtas (reduz bloqueio na cabeça da fila); limitar, fatiar e agendar para horários de baixa carga as atividades de fundo; em fan-out grande, sincronizar atividades de fundo entre máquinas para que a perturbação ocorra em janela curta e previsível, em vez de sempre haver alguma máquina ocupada empurrando a cauda de todas as requisições. Cache ajuda a latência média, mas não ataca diretamente a cauda, exceto se todo o conjunto de trabalho cabe nele.

## Regras

1. **DEVE** descrever latência por distribuição (histograma ou percentis múltiplos mais máximo), nunca só pela média. Porque: a média esconde a cauda e não representa nenhuma experiência real.
2. **DEVE** escolher os percentis pela situação: p50 para experiência típica; p95–p99 para requisições isoladas e para sinal precoce de saturação; p99,9 ou acima quando há fan-out grande, muitas requisições por sessão ou clientes de alto valor. Porque: o percentil relevante cresce com o número de chamadas que o usuário depende.
3. **DEVE** calcular a exposição à cauda por fan-out antes de projetar: P(lenta) = 1 − (1 − p)^N, e o percentil exigido do componente = q^(1/N). Porque: transforma "raro por componente" em "comum para o usuário" de forma quantitativa.
4. **DEVE** agregar latência entre instâncias, shards e janelas somando histogramas com buckets idênticos (ou contadores de fração dentro do limiar), nunca fazendo média ou soma de percentis. Porque: percentil não é recombinável.
5. **DEVE** medir tempo de resposta no ponto de vista do cliente (ou da borda mais externa controlada), com o cronômetro iniciado no instante *pretendido* de envio. Porque: a medição no servidor omite filas, rede e travamentos totais.
6. **DEVE** usar gerador de carga em modelo aberto (ou parcialmente aberto) quando a população real não aguarda resposta para chegar, e corrigir ou evitar a omissão coordenada em qualquer medição por laço. Porque: laço fechado esconde a cauda justamente quando o sistema degrada.
7. **DEVE** registrar timeouts e erros lentos como amostras com o valor do tempo decorrido (pelo menos o do timeout), não descartá-los. Porque: filtrar falhas lentas truca a distribuição; erro lento costuma ser pior que erro rápido.
8. **DEVE** armazenar e consultar latência com resolução temporal curta (janelas de cerca de um minuto) e preservar histogramas brutos o bastante para recompor percentis em janelas maiores. Porque: janelas longas diluem picos e médias de percentis em cima de janelas não podem ser refeitas.
9. **DEVE** limitar requisições redundantes por orçamento (fração máxima de requisições protegidas, p.ex. ≤ 5%) e desativá-las sob saturação. Porque: redundância sem teto converte lentidão em sobrecarga e agrava a cauda.
10. **DEVE** restringir hedge e tied a operações idempotentes ou sem efeito colateral crítico, com cancelamento da cópia perdedora. Porque: execução dupla de mutação não idempotente corrompe estado; sem cancelamento a carga extra é pura perda.
11. **DEVERIA** definir o atraso do hedge a partir do percentil (p95) *recente e por classe de requisição* medido nas requisições primárias, e ajustá-lo dinamicamente. Porque: limiar fixo dispara para tudo quando a latência sobe, dobrando a carga justamente no pior momento; medir sobre requisições já protegidas enviesa o limiar.
12. **DEVERIA** marcar cópias redundantes com prioridade menor que as primárias. Porque: reduz o custo da técnica para o tráfego essencial.
13. **DEVERIA** aplicar técnicas tolerantes a cauda somente quando as causas de lentidão forem não correlacionadas entre réplicas (interferência local, GC, fila local). Porque: se todas as réplicas ficam lentas juntas (dependência compartilhada, sobrecarga global), a cópia também será lenta.
14. **DEVERIA** reduzir fan-out e o número de dependências obrigatórias antes de tolerar a cauda (rotear só para as partições necessárias, tornar dependências opcionais, usar resposta parcial). Porque: diminuir N reduz a exposição exponencialmente.
15. **DEVERIA** separar tempo de espera em fila de tempo de serviço nas métricas. Porque: distingue saturação (fila) de lentidão intrínseca (serviço) e orienta a correção.
16. **DEVERIA** sinalizar e contar respostas parciais ("boas o suficiente") e mantê-las raras. Porque: resposta degradada frequente é defeito mascarado.
17. **EVITAR** projetar percentil ponta a ponta somando percentis das etapas. Porque: o percentil da soma depende da forma das distribuições e da correlação.
18. **EVITAR** comparar percentis calculados com janelas, buckets ou amostragens diferentes. Porque: os números deixam de ser comparáveis.
19. **EVITAR** estimar p99,9 com poucas amostras. Porque: o percentil fica instável; regra prática de ao menos ~10/(1 − q) amostras por janela (cerca de 1.000 para p99, 10.000 para p99,9), senão reporte o máximo ou aumente a janela.
20. **EVITAR** escolher a réplica "menos carregada" com informação velha e idêntica para todos os clientes. Porque: causa efeito manada; use dois sorteios, contagem de pendentes local e aleatoriedade.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Requisição toca 1 componente e o usuário faz poucas por sessão | Observe p50 e p95–p99 | Se tem muitas requisições por sessão ou fan-out, suba para p99,9 e calcule q^(1/N) |
| Fan-out N grande (dezenas a milhares) em paralelo | Reduza N (roteamento, opcionalidade), use hedge/tied, resposta parcial e canário | Se N pequeno (≤ 10) e p99 do componente é baixo, otimize o componente |
| Agregar latência entre instâncias/janelas | Some histogramas de buckets idênticos | Se só há percentis prontos, não agregue: exiba por instância ou reinstrumente |
| Precisão de percentil alto é necessária | Buckets de resolução relativa fixa ou histograma de alto alcance dinâmico | Se buckets lineares grossos, aceite erro de até a largura do bucket e documente |
| Operação de leitura idempotente com réplicas e cauda por interferência local | Hedge após p95 recente, com orçamento e cancelamento | Se mutação não idempotente, use idempotência por chave ou não duplique |
| Lentidão vem de fila local de servidor ocupado e cancelamento entre servidores é possível | Tied (cópia nas duas filas, cancelamento mútuo) | Se cancelamento é lento ou caro, hedge com atraso |
| Todas as réplicas lentas juntas (dependência comum, sobrecarga global) | Corrija causa, aplique limitação de carga e degradação; não use redundância | — |
| Sistema saturado ou perto do limite | Desative hedge, descarte carga excedente | Se há folga, hedge dentro do orçamento |
| Resultado de uma parte isolada tem baixo valor (busca, recomendação, anúncios) | Resposta "boa o suficiente" após fração ou prazo | Se resultado exato obrigatório, espere ou falhe com clareza |
| Fan-out em caminho de código raro ou novo | Requisição canário antes da expansão | Se caminho bem exercitado e barato, dispense |
| Carga desbalanceada por partições ou itens quentes | Micropartições (~20 por máquina) e réplica seletiva | Se carga uniforme e estável, partição estática basta |
| Uma máquina ou instância lenta de forma persistente | Quarentena por latência com requisições-sombra | Se lenta só sob carga global, trate capacidade |
| Teste de carga com população real que não espera respostas | Gerador aberto; latência desde o instante pretendido | Se população fixa que realmente aguarda, fechado; sempre corrija omissão |
| Interações em sessão curta (≤ ~5 requisições) | Modele como aberto | Se sessões longas (≥ ~10), modele como fechado ou parcialmente aberto |
| Cauda com picos periódicos | Procure tarefa de fundo, pausa de memória ou agenda; sincronize ou desloque | Se aleatória e correlacionada com utilização, ataque filas e capacidade |

> Nota (posição minoritária): a afirmação "a média é inútil" é considerada exagerada por parte dos autores. A média continua válida para vazão em série (1/latência média), para a Lei de Little e para totais de volume; o que ela não serve é para descrever experiência de usuário ou cauda. Use média, percentis, máximo e histogramas conforme a pergunta. Ver [leis de escalabilidade e teoria de filas](./03-leis-de-escalabilidade-e-teoria-de-filas.md).

> Nota (posição minoritária): atrasos de hedge menores que o p95 (por exemplo p90 ou p50) reduzem mais a cauda, mas aumentam proporcionalmente a carga extra (≈10% e ≈50%). A prática dominante é p95 com cancelamento rápido; mais agressivo só quando o cancelamento é barato e há capacidade ociosa.

> Nota (limite da técnica): a eficácia de requisições redundantes supõe fenômenos de lentidão não correlacionados entre réplicas. Retries, timeouts e backoff como mecanismos de resiliência estão no assunto [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/); aqui só a redundância com objetivo de latência. Definição de SLI/SLO e alertas de latência, e instrumentação de métricas e tracing, estão em [observabilidade e operação](../observabilidade-e-operacao/).

## Checklist

**Ao planejar**

- [ ] Declarou qual intervalo "latência" mede (cliente × borda × servidor; com ou sem fila).
- [ ] Listou percentis alvo por tipo de requisição e justificou (fan-out, requisições por sessão, valor do cliente).
- [ ] Calculou P(lenta) = 1 − (1 − p)^N e o percentil exigido do componente para cada fan-out.
- [ ] Identificou dependências obrigatórias que podem virar opcionais ou ter resposta parcial.
- [ ] Definiu como a latência será agregada: histogramas com buckets idênticos, janelas curtas, retenção bruta suficiente.
- [ ] Escolheu o modelo de carga (aberto, fechado, parcialmente aberto) a partir do número de usuários simultâneos e de requisições por sessão.
- [ ] Para cada operação candidata a hedge: confirmou idempotência, cancelamento e orçamento de carga extra.
- [ ] Planejou separar tempo de fila e tempo de serviço, e tratar timeouts como amostras.
- [ ] Previu classes de serviço, filas curtas e agenda de tarefas de fundo.

**Ao revisar**

- [ ] Nenhum painel ou alerta média ou soma percentis entre instâncias ou janelas.
- [ ] O cronômetro começa no instante pretendido de envio, inclusive antes de obter conexão do pool.
- [ ] Teste de carga não é fechado sem justificativa; há correção de omissão coordenada ou gerador aberto.
- [ ] O gerador de carga em si não está saturado (CPU, rede), o que também distorce a cauda.
- [ ] Amostras suficientes por janela para os percentis exibidos.
- [ ] Hedge: atraso baseado em p95 recente por classe, orçamento máximo, desativado sob saturação, cópia com prioridade menor, cancelamento funcionando.
- [ ] Respostas parciais contadas, sinalizadas e raras.
- [ ] Picos periódicos de cauda foram investigados (fundo, pausas, agendas).
- [ ] A cauda foi comparada entre hosts para detectar vizinho barulhento ou máquina degradada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Painel mostra só latência média ou "p99 médio" | Exibir distribuição, percentis múltiplos e máximo; calcular a partir de histogramas somados |
| p99 global calculado como média dos p99 por instância | Somar histogramas por instância e calcular sobre o total |
| Teste de carga com N usuários virtuais aguardando resposta mostra p99 ótimo mesmo quando o sistema trava | Gerador aberto ou correção de omissão coordenada; latência desde o instante pretendido |
| Lacuna de timestamps no log de um teste logo após uma resposta lenta | Sinal de omissão coordenada; refazer medição com corte correto |
| Latência do servidor ótima e reclamação dos clientes | Medir na borda e no cliente; incluir filas de aceitação, pool e rede |
| Erros e timeouts filtrados do cálculo de latência | Incluí-los como amostras com o tempo decorrido |
| Orçamento ponta a ponta somando p99 das etapas | Medir ponta a ponta ou modelar distribuições e correlação |
| Fan-out em todas as partições para toda consulta | Rotear só para as partições necessárias; usar resposta parcial e canário |
| Hedge com atraso fixo e sem teto que duplica o tráfego em lentidão geral | Atraso por p95 recente, orçamento e desativação sob saturação |
| Hedge em escrita não idempotente | Restringir a leituras ou usar chave de idempotência |
| Cópia redundante não cancelada continua consumindo recurso | Cancelamento cruzado e prioridade menor para a cópia |
| Todos os clientes escolhem a mesma réplica "mais rápida" | Escolha entre dois sorteios, contagem local de pendentes, aleatoriedade |
| p99,9 reportado com poucas centenas de amostras | Aumentar janela ou reportar máximo; exigir ≥ ~10/(1 − q) amostras |
| Pico de latência a cada N minutos | Investigar tarefa de fundo, coleta de memória ou agenda; sincronizar ou deslocar |
| Resposta parcial frequente e sem métrica | Contar e alertar; tratar como defeito de capacidade |
| Um host com cauda pior que o resto | Quarentena por latência, comparar hosts, investigar vizinhança |

## Exemplo agnóstico

Pseudocódigo de três peças: cálculo de exposição por fan-out, agregação por histograma e requisição protegida com orçamento.

```
# 1. Exposição por fan-out
func prob_lenta(p, N):            return 1 - (1 - p) ** N
func percentil_exigido(q, N):     return q ** (1 / N)       # fração do componente que deve cumprir o limiar

prob_lenta(0.01, 100)             # ~0.634
percentil_exigido(0.99, 100)      # ~0.9999  -> componente precisa cumprir o limiar em p99,99
percentil_exigido(0.50, 100)      # ~0.9931  -> a mediana composta é o p99,3 do componente

# 2. Agregação correta: somar histogramas, depois calcular percentil
# bucket i cobre [limite[i-1], limite[i]); mesma lista `limite` em todas as instâncias
func somar(hs):                   return [ sum(h[i] for h in hs) for i in range(len(limite)) ]
func percentil(h, q):
    if sum(h) == 0: return SEM_DADOS           # janela sem tráfego não é latência ótima; o alerta trata à parte
    alvo = q * sum(h); acum = 0
    for i, c in enumerate(h):
        acum += c
        if acum >= alvo:
            if i == ultimo: return ACIMA_DE(limite[i-1])     # transbordo: o valor real é desconhecido
            return limite[i]                   # limite superior do bucket (erro <= largura do bucket)

p99_fleet = percentil(somar([h_instancia_1, h_instancia_2, ...]), 0.99)   # correto
errado    = media([percentil(h, 0.99) for h in instancias])                # NÃO FAZER

# 3. Requisição protegida com orçamento e cancelamento (apenas operações idempotentes)
func chamar_protegida(classe, req):
    t0 = agora(); prazo = t0 + TIMEOUT                                    # um prazo só para todas as esperas
    primaria = enviar(replica_a(req), req, prioridade=NORMAL)
    atraso = p95_recente(classe) ou ATRASO_PADRAO                         # série `primarias`; padrão se SEM_DADOS
    r = aguardar(primaria, ate=min(t0 + atraso, prazo)); copia = nulo
    if not r.respondeu and orcamento.tentar_consumir(classe) and not sistema_saturado():   # teto de ~5%
        copia = enviar(replica_b(req), req, prioridade=BAIXA)             # outra réplica
    if not r.respondeu:
        r = primeira_a_responder([primaria, copia se houver], ate=prazo)  # sucesso vence erro; erro só se todas falharem
        cancelar(o_que_nao_respondeu)

    # duas séries: o que o cliente sentiu e o que a primária levou
    cliente.registrar(classe, agora() - t0, protegida=(copia != nulo), desfecho=r)       # inclusive timeout e erro
    if primaria.respondeu: primarias.registrar(classe, primaria.duracao)
    else:                  primarias.registrar_pelo_menos(classe, agora() - t0)          # cancelada: censurada, mas conta
    return r.respondeu ? r : erro(PRAZO_ESGOTADO)
# Erro rápido da primária volta ao chamador: repetir é decisão da política de retentativa, não do hedge.
# Sem a segunda série, o p95 só veria amostras menores que o atraso, e o limiar encolheria a cada janela.

# Medição sem omissão coordenada: cronômetro no instante PRETENDIDO de envio
func carga_aberta(taxa, duracao):
    para cada instante_pretendido em agenda_fixa(taxa, duracao):          # independente das respostas
        disparar_assincrono(lambda: {
            r = enviar(req)
            histograma.registrar(agora() - instante_pretendido)           # inclui fila no gerador
        })
```

## Referências

**Livros**

- Betsy Beyer et al., *Site Reliability Engineering*, capítulo "Monitoring Distributed Systems" (livro publicado abertamente pelos autores) — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: média esconde a cauda (1% das requisições levando 5 s com média de 100 ms), o p99 de um backend virar a mediana do frontend, janela curta para sinal precoce de saturação, histogramas com buckets de espaçamento aproximadamente exponencial, não filtrar a latência de erros.
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 1, seção "Describing Performance" (não aberto: citado por conhecimento consolidado) — embasa: distinção entre tempo de resposta e latência, percentis em vez de média, amplificação de latência de cauda em chamadas paralelas, bloqueio na cabeça da fila, "média de percentis não faz sentido: some histogramas". As regras de agregação e de fan-out deste tópico também se apoiam nas fontes abertas abaixo.

**Artigos/papers**

- Jeffrey Dean e Luiz André Barroso, *The Tail at Scale*, Communications of the ACM 56(2), 2013 — https://www.andrew.cmu.edu/user/gaurij/18-847F-Readings/tail_at_scale.pdf (texto lido); resumo em https://research.google/pubs/the-tail-at-scale/ — embasa: causas de variabilidade, aritmética do fan-out (63%, ~18%), medições de 10 ms/70 ms/140 ms, requisições protegidas (1.800 ms para 74 ms com 2% extra), requisições amarradas (−16% mediana, −38% p99,9), micropartições (~20 por máquina), replicação seletiva, quarentena por latência, boas o suficiente, requisições canário, redução de variabilidade por classes de serviço e filas curtas.
- Bianca Schroeder, Adam Wierman e Mor Harchol-Balter, *Open Versus Closed: A Cautionary Tale*, NSDI 2006 — https://www.usenix.org/legacy/events/nsdi06/tech/full_papers/schroeder/schroeder_html/index.html — embasa: diferença de ordens de grandeza entre modelos aberto e fechado, convergência lenta com o número de usuários, modelo parcialmente aberto e limiares de requisições por sessão, recomendação de geradores de carga que suportem os três modelos.

**Blogs**

- Marc Brooker, post de 2021-04-19 sobre latência de cauda — https://brooker.co.za/blog/2021/04/19/latency/ — embasa: fan-out em paralelo e cadeias em série, rara lentidão vira comum, monitorar percentis altos e latência ponta a ponta, cautela com médias aparadas.
- Marc Brooker, post de 2017-12-28 sobre a utilidade da média — https://brooker.co.za/blog/2017/12/28/mean.html — embasa: posição minoritária de que a média continua útil para vazão em série, Lei de Little e totais; exemplo de 1% a 1 s e 99% a 1 ms (média 10,99 ms).
- Gil Tene, mensagem "Coordinated Omission" no grupo mechanical-sympathy — https://groups.google.com/g/mechanical-sympathy/c/icNZJejUHfE/m/BfDekfBEs_sJ — embasa: definição de omissão coordenada, exemplo numérico de amostras omitidas, remédios (correção por intervalo esperado, geradores sem bloqueio, comparar dados com e sem correção, lacunas de timestamp).
- Gil Tene, mensagem sobre somar percentis no grupo mechanical-sympathy — https://groups.google.com/g/mechanical-sympathy/c/gSFlnHP9TBM — embasa: percentis não são somáveis por distribuição multimodal, métricas vizinhas e correlação entre componentes.
- Adrian Colyer, resumo de *The Tail at Scale* — https://blog.acolyer.org/2015/01/15/the-tail-at-scale/ — embasa: confirmação dos números e técnicas do artigo.

**Sites/guias de referência**

- HdrHistogram — http://hdrhistogram.github.io/HdrHistogram/ — embasa: histograma de alto alcance dinâmico com memória fixa e registro em tempo constante, precisão por dígitos significativos (3 dígitos ≈ 0,1% de erro relativo).
- Repositório HdrHistogram — https://github.com/HdrHistogram/HdrHistogram — embasa: histogramas aditivos (somar, depois calcular percentis), correção de omissão coordenada por intervalo esperado (exemplo: 99,99% ≤ 1 ms sem correção contra ~50% com correção), gravadores por thread agregados por uma thread de relatório.
- OpenTelemetry, "Why Histograms?" — https://opentelemetry.io/blog/2023/why-histograms/index.md — embasa: percentis pré-calculados não são agregáveis entre hosts, histogramas permitem mudar consultas sobre dados já coletados, histogramas exponenciais com baixo erro relativo.
- Microsoft Learn, "How to deal with tail latency" — https://learn.microsoft.com/en-gb/training/modules/cmu-build-apps-cloud/6-tail-latency — embasa: aritmética 0,99^100 ≈ 36,6% (63,4% de chance de cauda), causas (recursos compartilhados, daemons, filas, incast, energia) e lista de técnicas tolerantes a cauda.
