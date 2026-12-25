---
assunto: "escalabilidade-e-performance"
topico: "prevencao-de-regressoes-de-desempenho"
resumo: "Como impedir que o desempenho se degrade aos poucos: orçamentos por operação e recurso, verificações no pipeline, benchmarks contínuos com tratamento de ruído, detecção estatística de mudança de nível, comparação em produção, atribuição à mudança causadora e crescimento de dados como fonte silenciosa de regressão."
quando_ler: "ao definir como o desempenho será protegido ao longo da vida do sistema, ao desenhar verificações de desempenho no pipeline ou em produção, ao decidir limites por operação, ao investigar uma degradação gradual sem causa óbvia, ou quando alertas de desempenho do time estão sendo ignorados por excesso de falsos positivos."
relacionados: [escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade, escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/05-profiling, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/07-orcamento-de-latencia, escalabilidade-e-performance/24-capacity-planning, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, entrega-continua, testes-e-qualidade, observabilidade-e-operacao, arquitetura-de-clientes]
---
# Prevenção de regressões de desempenho

## Conceitos

**Regressão de desempenho** é qualquer piora sustentada de latência, vazão, consumo de recurso ou custo por unidade de trabalho, em relação a uma linha de base, que não foi decidida deliberadamente. O ponto central do tópico: desempenho não se degrada em um evento visível, e sim por acúmulo de mudanças individualmente pequenas, cada uma abaixo do que alguém notaria. A prevenção é um **processo contínuo de medição, comparação e atribuição**, não uma fase de otimização no fim do projeto.

**Formas da regressão** (determinam o detector adequado):

| Forma | Descrição | Exemplo | Detector natural |
|---|---|---|---|
| Degrau | Mudança súbita de nível, atribuível a um ponto no tempo | Uma mudança troca um acesso em lote por acessos individuais | Detecção de mudança de nível; comparação antes/depois |
| Deriva | Muitas mudanças pequenas somam uma queda lenta | Cada liberação adiciona 0,5% de latência | Comparação com linha de base fixa (última versão estável) e orçamento absoluto |
| Dependente de dados | Nenhuma mudança de código; o volume ou a distribuição dos dados cresce | A consulta que lia 10 mil linhas passa a ler 10 milhões | Monitoramento de custo por unidade de trabalho contra o tamanho dos dados |
| Dependente de carga ou mix | Mudança no padrão de uso ou na composição das requisições | Nova funcionalidade desloca o tráfego para a operação mais cara | Monitoramento por operação e por segmento, não só agregado |
| Ambiental | Plataforma, dependência, configuração ou vizinhança mudou | Atualização de biblioteca ou de hardware virtual | Testes controle (canário do ambiente) e correlação entre sistemas |

**Sinal e ruído.** Toda medição é `S = P + N`: desempenho real mais ruído. O ruído tem ao menos três componentes: da plataforma de teste (CPU, rede, sistema operacional, vizinhos), do próprio software (não determinismo, alocação, layout de código gerado) e do gerador de carga. Esses componentes podem ser **correlacionados no tempo** (comportamento variável do provedor de nuvem), o que quebra a premissa de observações independentes de muitos testes estatísticos. O ruído pode ser reduzido, nunca eliminado; o desenho precisa **conviver com ele**.

**Funil de detecção.** Nenhuma etapa sozinha serve. Cada uma troca fidelidade por custo e velocidade de feedback:

| Etapa | Fidelidade ao real | Custo | Feedback | O que pega bem | O que perde |
|---|---|---|---|---|---|
| Análise estática e revisão | Baixa | Baixo | Imediato | Mudança de complexidade algorítmica, acesso em laço, chamada bloqueante nova | Efeito real depende do tamanho dos dados |
| Orçamentos de recursos e de contagem (determinísticos) | Média | Baixo | Imediato | Aumento de consultas por requisição, bytes, alocações, chamadas remotas | Tempo real e contenção |
| Benchmark no pipeline (por mudança) | Média | Médio | Minutos | Degraus grandes, em caminhos críticos | Regressões pequenas no ruído; efeitos de dados e carga |
| Benchmark contínuo pós-integração (série histórica) | Média | Alto | Horas a dias | Degraus pequenos e deriva, com detecção de mudança de nível | O último ponto nunca é classificado; atraso estrutural |
| Liberação gradual com comparação | Alta | Médio | Minutos a horas | Efeitos de carga e de dados reais; comparação controlada entre versões | Fração pequena do tráfego; efeitos raros e de longa duração |
| Produção contínua (perfil e métricas por versão) | Total | Baixo a médio | Contínuo | Deriva, crescimento de dados, mudança de mix | Atribuição fina exige anotação de versão e de mudança |

**Orçamento de desempenho** é um limite numérico, mensurável e verificável automaticamente, atribuído a uma operação ou a um recurso (por exemplo, latência p99 de uma operação, número máximo de consultas por requisição, memória de pico, CPU por requisição). Difere de objetivo (SLO): o objetivo descreve a experiência desejada pelo usuário; o orçamento traduz o objetivo em **limites que cada mudança de código pode ser medida contra**. A decomposição de um objetivo de latência entre componentes está em [Orçamento de latência](./07-orcamento-de-latencia.md); aqui o foco é **impor** o limite ao longo do tempo. SLO, alertas e consumo de error budget em produção ficam em [observabilidade e operação](../observabilidade-e-operacao/).

**Detecção por mudança de nível (change point).** Em vez de comparar um ponto com um limiar, analisa-se a série histórica de resultados e procura-se o instante em que a **distribuição** muda. Divide a série recursivamente em trechos estáveis, escolhe o ponto de maior divergência estatística entre os dois lados e repete até a divergência deixar de ser significativa (tipicamente por teste de permutação). Propriedades que importam: não exige suposição de distribuição além de média finita, funciona sem dados de treino, aceita múltiplas mudanças na mesma série e é **retroativo**. Consequências: o resultado mais recente nunca é classificado como mudança (são necessários vários resultados posteriores; atrasos de três a cinco dias foram relatados), o ponto detectado pode se mover quando chegam novos dados, e duas mudanças muito próximas (regressão e correção logo em seguida) podem ser fundidas. Trata bem ruído independente e mal ruído correlacionado.

**Atribuição.** Detectar que o nível mudou não identifica a causa. Quando nem toda mudança é testada, o detector aponta apenas o **intervalo de mudanças suspeitas** entre o último resultado bom e o primeiro ruim; é preciso executar o teste nas mudanças intermediárias (bisseção) para isolar a culpada. Em produção, a atribuição usa anotações (versão, configuração, flag, mudança de dados) alinhadas à série temporal.

**Crescimento de dados como regressão silenciosa.** O custo de uma operação costuma depender do tamanho de uma entrada que cresce sem que haja deploy: linhas de uma tabela, tamanho de um índice, cardinalidade de uma chave, tamanho do conjunto de trabalho de um cache, número de itens por usuário. A mesma consulta e o mesmo código ficam mais lentos. Uma suíte de desempenho com volume de dados fixo e pequeno é cega a essa classe por construção.

## Regras

### Orçamentos e requisitos

1. **DEVE** tratar desempenho como requisito contínuo, com dono, limite numérico e verificação automática, e não como fase de otimização antes da entrega. Porque: a correção tardia exige atribuir dezenas de mudanças acumuladas, atrasa liberações e frequentemente é enviada ao cliente assim mesmo.
2. **DEVE** definir orçamento **por operação crítica** (as de maior volume, as de maior custo e as de maior impacto no usuário), não um único número global. Porque: uma média global mascara a degradação de uma operação específica e a composição do tráfego muda com o tempo.
3. **DEVE** expressar o orçamento sobre **percentis de cauda** (p95, p99) além da mediana, e sobre recursos (CPU, memória de pico, consultas, bytes, chamadas remotas por requisição). Porque: média e mediana escondem pioras na cauda, que é onde a experiência quebra (ver [Latência: distribuições, percentis e cauda](./02-latencia-percentis-e-cauda.md)).
4. **DEVERIA** combinar métricas de **quantidade** (contagens, bytes, alocações, consultas) com métricas de **tempo**. Porque: contagens são quase determinísticas e barateiam a detecção; tempo reflete a experiência, mas carrega ruído. Uma sozinha engana.
5. **DEVE** derivar cada orçamento de um objetivo e de medições reais, com margem explícita, e registrar a justificativa. Porque: limite sem origem vira número arbitrário que o time aprende a ignorar ou a elevar sem critério.
6. **DEVE** definir procedimento de exceção: quem aprova estourar um orçamento, por quanto tempo, e como o limite é revisto. Porque: orçamento que não admite exceção justificada é contornado em silêncio, e o time acaba desligando a verificação.
7. **DEVERIA** quando um orçamento é estourado, oferecer três saídas explícitas: otimizar a mudança, remover algo existente para compensar, ou não adicionar a mudança. Porque: transforma o estouro em decisão de produto registrada em vez de dívida invisível.
8. **DEVERIA** rever periodicamente orçamentos que deixaram de refletir o objetivo (muito folgados ou sempre violados). Porque: orçamento folgado não protege e orçamento sempre violado treina o time a ignorar.
9. **DEVE** deixar orçamentos de carregamento e renderização no cliente para [arquitetura de clientes](../arquitetura-de-clientes/). Porque: têm métricas, ferramentas e condições de medição próprias.

### Medição e ruído

10. **DEVE** medir cada combinação de (operação, configuração, ambiente, métrica) como **série própria**. Porque: níveis de ruído diferem entre testes e entre configurações; um limiar comum nunca serve a um teste estável e a um ruidoso ao mesmo tempo.
11. **DEVE** repetir cada medição e resumir com estatística robusta, escolhida por métrica: máximo observado para memória de pico, mediana para tempo de resposta, mínimo entre repetições quando os outliers são sempre para cima. Porque: um único ponto confunde ruído com sinal; a escolha do resumo deve refletir o que causa dano.
12. **DEVE** planejar o número de repetições em **cada nível** de variação (compilação ou build, execução do processo, iteração dentro da execução) e relatar a variação, não só um número. Porque: a variância se concentra em níveis específicos e repetir no nível errado gasta tempo sem estreitar o intervalo. Rigor do experimento em si: [Benchmarking e medição rigorosa de desempenho](./06-benchmarking-e-medicao-de-desempenho.md).
13. **DEVE** comparar versões por **tamanho do efeito com intervalo de confiança** (razão ou diferença de médias, com incerteza), nunca por diferença bruta entre duas execuções. Porque: a diferença percentual de duas execuções individuais é dominada por ruído, especialmente em operações rápidas, onde variações pequenas em termos absolutos viram grandes percentuais.
14. **DEVE** manter **testes controle (canários do ambiente)**: cargas cujo resultado não depende do software sob teste e deve ser constante. Mudança nesses resultados invalida a execução e **não** gera tarefa para quem desenvolve a funcionalidade. Porque: separa degradação do ambiente de degradação do código.
15. **DEVERIA** reduzir ruído na origem (hardware dedicado ou isolado, frequência de CPU fixa, afinidade, ordem de execução aleatória, geradores de carga estáveis) antes de sofisticar a estatística. Porque: ruído evitado vale mais que ruído filtrado.
16. **EVITAR** rejeitar e reexecutar automaticamente resultados classificados como outlier sem limite de custo. Porque: em um caso relatado, uma mudança real e curta no desempenho do ambiente de teste fez quase todas as execuções serem rejeitadas e repetidas três ou mais vezes, com grande custo e nenhum ganho; o mecanismo precisa de um modo de silêncio e de teto de repetições.

### Detecção

17. **DEVE** substituir limiares fixos únicos por limiares derivados do próprio histórico da série. Porque: com limiar fixo de 10%, relatos publicados registram falsos positivos em testes ruidosos, regressões menores que o limiar nunca detectadas, e alertas em mudanças inocentes quando o ruído soma-se a uma queda pequena. Em uma comparação, cerca de cem alertas automáticos resultavam em um útil.
18. **DEVE** usar, para benchmarks contínuos sobre séries históricas, **detecção de mudança de nível** em janela limitada (centenas de pontos, poucos meses). Porque: identifica degraus pequenos no ruído e aponta o ponto em que ocorreram, o que a comparação com o ponto anterior não faz. A janela limitada mantém o custo trivial e foca nas mudanças recentes.
19. **DEVERIA** combinar duas camadas: **detecção de anomalia** (ponto fora de n desvios-padrão da média dos m resultados anteriores) como **falha** na verificação por mudança, e **detecção de mudança de nível** como **aviso** que exige investigação antes de uma liberação candidata. Porque: a primeira dá feedback rápido e se ajusta ao ruído; a segunda detecta o que a primeira perde. Em um relato, a combinação reduziu os alertas a cerca de um décimo, com muito mais execuções validadas, e deixou de alertar as mudanças seguintes que herdam a regressão (porque média e desvio sobem).
20. **DEVE** ordenar os achados por **gravidade** e não por percentual bruto. Gravidade útil: logaritmo da razão entre a média antes e a média depois do ponto de mudança (uma queda de 33% e uma subida de 50% têm a mesma magnitude e se cancelam). Porque: concentra a triagem nas regressões de maior impacto.
21. **DEVE** tratar melhorias como achados de primeira classe, também com triagem. Porque: pegam bugs de correção (verificação que deixou de executar), travam o ganho obtido e dão retorno positivo a quem otimizou.
22. **DEVERIA** monitorar também percentis e subpopulações (versão do cliente, região, tipo de dispositivo, perfil de dados), além da média. Porque: uma regressão pode deixar a média igual e piorar a cauda; ou afetar só um segmento.

### Pipeline e produção

23. **DEVE** definir o que roda por mudança (rápido, barato, quase determinístico) e o que roda contínuo no mainline (caro, estatístico), em vez de tentar fazer tudo no gate da mudança. Porque: execuções longas e ruidosas no gate bloqueiam o fluxo e geram reexecuções até passar.
24. **DEVERIA** executar o conjunto de testes de desempenho de caminhos críticos tanto ao abrir a mudança quanto ao integrá-la, mantendo testes pequenos e focados (uma funcionalidade por teste) que rodam em paralelo. Porque: detecta antes do merge, limita o número de versões afetadas e facilita reverter.
25. **DEVE** comparar versões em produção por **liberação gradual** quando a regressão só aparece com carga e dados reais, usando grupo controle (versão anterior) e tratamento sob tráfego equivalente. Porque: o ambiente de teste nunca replica totalmente a produção. Mecanismo de liberação e de flags: [entrega contínua](../entrega-continua/).
26. **DEVE** usar **testes sequenciais** (com garantia de taxa de falso positivo que vale em qualquer momento) quando a comparação é observada continuamente durante a liberação; **EVITAR** repetir um teste de amostra fixa a cada novo dado. Porque: olhar repetidamente aumenta a probabilidade de falso alarme a cada olhada, corrói a confiança e o ritmo de entrega.
27. **DEVERIA** testar a distribuição inteira (ou os quantis relevantes) e não só a média na comparação entre versões. Porque: média igual com cauda mais pesada é regressão severa para quem espera respostas rápidas.
28. **DEVERIA** definir, na comparação, uma tolerância de relevância prática e uma regra de parada para aceitar "sem diferença relevante". Porque: sem regra de parada, o teste só termina ao detectar regressão e fica aberto indefinidamente quando não há.
29. **DEVE** manter perfil contínuo de baixo custo em produção, anotado por versão e por serviço. Porque: permite atribuir a regressão à função responsável e capturar casos raros ou difíceis de reproduzir, que sem captura retroativa podem passar anos sem explicação (ver [Profiling](./05-profiling/INDICE.md)).
30. **DEVERIA** anotar a série temporal com eventos (versão, configuração, flag, migração, mudança de dados) e alinhar versões pelo **tempo desde a liberação** ao compará-las. Porque: usuários que atualizam primeiro não são representativos (por exemplo, dispositivos mais novos), o que enviesa a comparação.

### Atribuição

31. **DEVE** registrar o resultado por mudança (ou por lote pequeno) e, quando nem toda mudança é testada, executar sob demanda as mudanças do intervalo suspeito para isolar a culpada, reexecutando a detecção depois. Porque: o detector só localiza o intervalo.
32. **DEVE** vincular cada achado a um registro de investigação com mudança de primeiro resultado ruim, mudança de correção e dono. Porque: permite medir a eficácia do detector (quantos alertas viraram problema real) e explicar mudanças na série.
33. **DEVERIA** agrupar achados por mudança e consolidar detecções de diferentes ferramentas em uma única tarefa por problema. Porque: múltiplas ferramentas independentes duplicam alertas e conflitam.
34. **DEVERIA** automatizar a coleta de evidências no momento da detecção (perfil, traços, snapshot de configuração). Porque: quando alguém abre a tarefa, os dados já existem.

### Crescimento de dados

35. **DEVE** testar caminhos críticos com **volume e distribuição de dados representativos do futuro próximo** (por exemplo, 2x a 10x do atual), e não só o volume de hoje. Porque: a classe de regressão por dados só aparece em escala.
36. **DEVE** acompanhar, por operação, o **custo por unidade de trabalho em função do tamanho do dado** (linhas lidas por resposta, bytes por item, tempo por item), além de latência. Porque: custo por unidade crescente com tamanho constante de carga é o sinal precoce.
37. **DEVERIA** acompanhar o crescimento das variáveis de dados que governam custo (tamanho de tabelas e índices, cardinalidade, itens por entidade, tamanho de conjunto de trabalho de cache, tamanho de filas) e definir limites de alerta que antecedam o ponto em que a operação passa do orçamento. Porque: dá tempo de agir (índice, particionamento, arquivamento, cache) antes de violar o objetivo; ligar a [capacity planning](./24-capacity-planning.md).
38. **DEVERIA** impor limites explícitos de entrada (tamanho de página, número máximo de itens por requisição, tempo máximo) como guarda. Porque: o limite converte um crescimento ilimitado em erro previsível. Antipadrões de escala relacionados: [Antipadrões e limites ocultos de escalabilidade](./26-antipadroes-e-limites-de-escalabilidade.md).

### Limites de recurso como guarda

39. **DEVERIA** definir limites de recurso por processo e por componente (memória, CPU, descritores, conexões, tamanho de pool) tratados como orçamento, com teste que falha quando o consumo se aproxima do limite. Porque: um limite visível transforma vazamento lento e crescimento em falha cedo e barata.
40. **EVITAR** elevar um limite de recurso para silenciar o alarme sem entender a causa. Porque: o limite virou o sintoma desligado e a regressão continua.

### Revisão e processo

41. **DEVE** incluir revisão de desempenho no projeto e no código de **caminhos críticos**: complexidade em função do tamanho de dados, acessos por requisição, chamadas remotas em laço, alocação, tamanho de respostas. Porque: o custo de corrigir cai drasticamente quando o problema é capturado no desenho, e modelos simples de desempenho no início detectam problemas arquiteturais antes do código.
42. **DEVERIA** manter a lista de caminhos críticos (operações com orçamento) acessível à revisão, para que mudanças que os toquem exijam evidência de medição. Porque: foca atenção humana onde importa.
43. **DEVE** dar a um papel nomeado a triagem dos achados, com tempo reservado, e não rodízio por quem tem outra prioridade. Porque: em um relato, a triagem feita por pessoas com outro trabalho principal era uma distração; uma equipe dedicada acumulou intuição, heurísticas e melhorias de ferramenta e processou mais resultados com o mesmo esforço.
44. **DEVE** auditar a triagem (aceitar versus ocultar achados), pois triagem agressiva ou botão errado contamina a medição de eficácia. Porque: sem rótulos confiáveis, não se sabe se o detector funciona.

### Confiança do time nas verificações

45. **DEVE** tratar a taxa de falsos positivos como métrica de produto da verificação, com meta (por exemplo, a maioria dos alertas leva a uma ação), e acompanhar a proporção alerta → problema real. Porque: verificação instável é ignorada, e verificação ignorada vale menos que nenhuma, pois dá falsa segurança.
46. **DEVE** quarentenar um teste de desempenho instável (fora do gate, ainda medindo, com dono e prazo para estabilizar ou remover) em vez de reexecutar até passar ou desativar em silêncio. Porque: reexecução até passar destrói o sinal; desativação silenciosa apaga o orçamento.
47. **EVITAR** gates de desempenho bloqueantes baseados em um único ponto ruidoso. Porque: bloquear por ruído ensina o time a reexecutar; bloqueie com limiares determinísticos ou estatisticamente derivados e deixe o restante como aviso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A métrica é determinística (contagem de consultas, bytes, alocações) | Gate no pipeline com limite fixo por operação | Use estatística sobre repetições |
| A métrica é tempo e o ruído é alto | Série histórica com detecção de mudança de nível; gate só para degraus grandes | Gate por razão com intervalo de confiança sobre repetições |
| Nem toda mudança roda o teste caro | Rodar contínuo no mainline e bissecionar o intervalo suspeito | Rodar por mudança com resultados agregados |
| A regressão só aparece com carga ou dados reais | Liberação gradual com comparação controlada e teste sequencial | Benchmark com dados e carga sintéticos representativos |
| Há deriva de longo prazo (muitas mudanças pequenas) | Comparar com a última versão estável e com orçamento absoluto, além do ponto anterior | Detecção de degrau basta |
| O teste fica ruidoso em um período curto | Verificar testes controle; se o ambiente mudou, marcar a execução como suspeita e mutar a repetição | Se o controle está estável, tratar como sinal |
| Um resultado recente pode ser outlier ou degrau | Esperar mais resultados (a detecção retroativa não classifica o último) e exibir como pendente | Tratar como falha só se superar limite de anomalia |
| O volume de dados cresce | Testar em 2x a 10x o volume, acompanhar custo por unidade e crescimento das variáveis de dados | Aumentar o volume de teste só quando a métrica por unidade piorar |
| Muitas ferramentas geram alertas sobre o mesmo problema | Consolidar em uma tarefa por problema | Manter uma ferramenta por classe de sinal |
| O orçamento é violado com frequência | Revisar o limite ou o desenho; não ignorar | Manter e investir na correção |
| O gate é desligado por instabilidade | Quarentena com dono e prazo | Estabilizar o teste ou remover com decisão registrada |
| Sobrecarga para o ambiente de teste (custo) | Reduzir frequência (por lote de mudanças) e aumentar a granularidade só ao detectar mudança | Rodar a cada mudança |

> Nota (posição minoritária): parte das equipes prefere **limiares fixos** sobre métricas determinísticas (contagem de instruções, alocações, consultas) por serem reproduzíveis e simples de explicar, e dispensar estatística. A posição dominante nas fontes abertas para métricas de **tempo** é usar limites derivados do histórico ou detecção de mudança de nível. Ambas convivem: limite fixo para o que é determinístico, estatística para o que é ruidoso.

> Nota (posição minoritária): alguns relatos sugerem comparar diretamente médias e desvios-padrão de regiões estáveis como protótipo de comparação entre versões. Os próprios autores reconhecem que não é o teste estatisticamente correto; serve para triagem (filtrar mudanças abaixo de dois desvios e ordenar por percentual), não para prova.

## Checklist

**Ao planejar**

- [ ] Operações críticas listadas e cada uma com orçamento (cauda e recurso), dono e origem do número.
- [ ] Distinção feita entre métricas determinísticas (gate no pipeline) e métricas de tempo (estatística).
- [ ] Funil definido: o que roda por mudança, o que roda contínuo no mainline, o que roda em liberação gradual e o que roda em produção.
- [ ] Ambiente de teste com ruído medido e testes controle (canários do ambiente) definidos.
- [ ] Repetições e resumo estatístico escolhidos por métrica; variação relatada.
- [ ] Método de detecção escolhido por tipo de regressão (degrau, deriva, dados, mix, ambiente).
- [ ] Volume de dados do teste representativo do futuro próximo; variáveis de crescimento de dados identificadas e monitoradas.
- [ ] Papel e tempo reservados para a triagem; fluxo de investigação com dono.
- [ ] Procedimento de exceção e de revisão de orçamentos definido.
- [ ] Política para testes instáveis (quarentena com prazo) definida.
- [ ] Anotação de versões, flags, configuração e mudanças de dados na série temporal.

**Ao revisar**

- [ ] A mudança toca caminho crítico? Há evidência de medição antes/depois com incerteza?
- [ ] A mudança altera complexidade em função do tamanho dos dados, acessos por requisição, chamadas remotas em laço, alocação ou tamanho de resposta?
- [ ] Orçamentos afetados continuam cumpridos? Se foi estourado, a exceção está registrada?
- [ ] A comparação usa tamanho de efeito com intervalo de confiança, e não diferença bruta de duas execuções?
- [ ] A taxa de alertas que viram problema real está sendo acompanhada? Alguém ignora o alerta?
- [ ] Testes controle estáveis no período da regressão suspeita?
- [ ] Achado vinculado a registro com mudança de primeiro resultado ruim, correção e dono?
- [ ] Teste instável em quarentena com prazo, e não desativado?
- [ ] A suíte cobre o crescimento de dados (volume maior do que o de produção hoje)?
- [ ] O tempo desde o último orçamento revisto é razoável?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Um limiar percentual fixo (por exemplo, 10%) igual para todos os testes | Limiar derivado da variabilidade de cada série; detecção de mudança de nível |
| Quase todo alerta é falso e o time passou a ignorá-los | Tratar a taxa de falsos positivos como defeito; quarentena; reduzir ruído; reduzir o número de alertas por consolidação |
| Gate falha, o time reexecuta até passar | Gate determinístico ou estatístico com intervalo de confiança; instabilidade vai para quarentena |
| Compara duas execuções e ordena por maior percentual de mudança | Comparar médias de regiões estáveis ou intervalos de confiança; filtrar por tamanho do efeito relativo ao ruído |
| Só média ou mediana no orçamento | Incluir p95/p99 e recursos; monitorar por segmento |
| Orçamento global único | Orçamento por operação crítica |
| Teste de desempenho só antes da liberação, em lote | Contínuo no mainline com detecção de mudança de nível; liberação gradual |
| Detector mostra regressão três a cinco dias depois, ninguém a vê | Tornar o atraso estrutural explícito; mostrar "pendente"; bissecionar o intervalo suspeito |
| Alerta em cada mudança posterior a uma regressão (herda o nível) | Limiar relativo ao histórico (média e desvio sobem) e linha de base que exclui regressões já corrigidas |
| Reexecução automática de todo outlier | Teto de repetições, modo de silêncio e teste controle; reexecutar só quando o controle também mudou |
| Teste de amostra fixa repetido a cada novo dado durante a liberação gradual | Teste sequencial com controle de falso positivo válido em qualquer momento |
| Liberação gradual com fração pequena de tráfego como única defesa | Complementar com testes por mudança e contínuos; a fração pequena perde regressões |
| Suíte com volume de dados fixo e pequeno | Volume representativo (2x a 10x) e monitoramento do custo por unidade ao longo do tempo |
| Consulta ou operação mais lenta sem mudança de código; ninguém liga ao crescimento da tabela | Monitorar crescimento de dados e custo por unidade; alertas antecipados |
| Elevar limite de recurso para o alarme parar | Investigar a causa; documentar a exceção e reduzir depois |
| Triagem por rodízio de quem tem outra prioridade | Equipe ou papel dedicado, com tempo reservado |
| Rótulos de triagem (aceitar/ocultar) inconsistentes | Auditar a triagem; revisar rótulos por amostragem |
| Orçamento sem dono, sem origem ou sempre violado | Atribuir dono, registrar origem, rever ou desfazer |
| Orçamento definido só para a média | Definir para cauda e para recursos |
| Ferramentas separadas gerando alertas duplicados do mesmo problema | Cenário de desempenho único com configuração central e uma tarefa por problema |
| Desempenho tratado como fase final | Requisito contínuo, com revisão de projeto e de código de caminhos críticos |

## Exemplo agnóstico

Declaração neutra de orçamentos e de política de detecção por operação:

```text
operacao: "listar_pedidos_do_cliente"
  objetivo_usuario:  latencia p99 <= 400 ms          # vem do objetivo de nivel de servico
  orcamentos:
    latencia_p95_ms:        <= 220    justificativa: "decomposicao do objetivo (ver orcamento de latencia)"
    latencia_p99_ms:        <= 380
    consultas_por_requisicao: <= 4    # determinístico: gate no pipeline
    bytes_resposta:           <= 64 KiB
    memoria_pico_mb:          <= 300
  volume_de_teste:   2x o maior cliente de producao hoje
  dono: "time-pedidos"
  excecao: "aprovada por <responsavel>, validade 30 dias, registro obrigatorio"
```

Pipeline por mudança (rápido, barato) e no mainline (caro, estatístico):

```text
# 1) Por mudança
para cada operacao com orcamento determinístico:
    medir consultas_por_requisicao, bytes_resposta, alocacoes em cenario fixo
    se valor > limite: FALHA (limite fixo, resultado reproduzivel)

para cada teste de tempo (3 repeticoes, ordem aleatoria dos dispositivos):
    valor = resumo(repeticoes)        # regra 11: mediana para tempo de resposta (minimo se os outliers sao so para cima);
                                      # maximo para memoria de pico
    historico = ultimos m=40 resultados da serie (operacao, config, ambiente, metrica)
    se tamanho(historico) < m_minimo: registrar sem bloquear; continuar   # serie nova: ainda sem base
    se valor > media(historico) + n*max(desvio(historico), piso_de_ruido):   # n = 4, exemplo; piso evita desvio zero
        FALHA (anomalia)                                 # para vazao, o sinal se inverte

# 2) Contínuo no mainline, ao fim de cada rodada
para cada serie (operacao, config, ambiente, metrica):
    janela = ultimos 100..500 resultados
    pontos = detectar_mudanca_de_nivel(janela)          # retroativo; nao avalia o ultimo ponto
    para cada ponto em pontos:
        regiao_antes, regiao_depois = trechos estaveis ao redor
        gravidade = abs(log(media(regiao_depois) / media(regiao_antes)))    # magnitude; 2x pior e 2x melhor valem igual
        piorou = direcao(metrica) == "menor e melhor" ? depois > antes : depois < antes   # tempo x vazao
        se piorou: registrar_aviso(ponto, gravidade, intervalo_suspeito)
        se ponto em varias series na mesma mudanca: agrupar por mudanca

# 3) Testes controle do ambiente
para cada teste_controle:
    se mudanca_significativa(teste_controle):
        marcar execucao como suspeita; nao abrir tarefa para o time da funcionalidade
        reexecutar no maximo 1 vez; aplicar modo_silencio se o ambiente mudou de forma duradoura
```

Triagem e atribuição:

```text
fila = pontos_de_mudanca nao_processados que pioraram, ordenados por gravidade desc
para cada ponto em fila:
    se controle mudou no periodo:                  ocultar(ponto, motivo="ambiente")
    senao se grafico mostra ruido correlacionado:  ocultar(ponto, motivo="ruido")
    senao:
        se mudanca_exata_desconhecida:
            executar teste nas mudancas do intervalo_suspeito (bissecao)
            reexecutar deteccao; ponto se move para a mudanca correta
        abrir_registro(ponto, primeira_mudanca_ruim, mudanca_de_correcao, dono)
        se gravidade alta: considerar reverter a mudanca
metricas_do_detector:
    proporcao(alertas_que_viraram_problema_real)       # acompanhar semanalmente
    taxa_de_rotulos_inconsistentes                      # auditoria
```

Comparação em liberação gradual com decisão sequencial (observada continuamente):

```text
grupos: controle = versao_anterior, tratamento = candidata (tráfego equivalente)
a cada novo lote de observacoes:
    atualizar intervalos de confianca validos em qualquer momento para quantis (p50, p95, p99)
    testar H0: tratamento nao e pior que o controle (ordem estocastica)
    se rejeita H0 (taxa de falso positivo controlada em qualquer instante): ABORTAR liberacao
    se intervalo exclui diferenca > tolerancia_pratica: ACEITAR "sem diferenca relevante"
    se numero maximo de observacoes atingido: decidir com a estimativa atual, declarando-a inconclusiva
    se um grupo nao recebe observacoes: nao aceitar; manter a fracao e alertar
```

Monitoramento do crescimento de dados:

```text
# por operacao, semanalmente
linhas_lidas_por_resposta, bytes_por_item, tempo_por_item
tamanho_das_tabelas_e_indices, cardinalidade_das_chaves, itens_por_entidade_p99
tendencia = regressao_simples(metricas, tempo)
se projecao(metrica, 90 dias) > orcamento: abrir_acao("antes de violar")
```

## Referências

**Livros**

- Brendan Gregg, *Systems Performance: Enterprise and the Cloud* (2ª ed.), caps. 2 (Metodologia) e 12 (Benchmarking) — https://www.brendangregg.com/systems-performance-2nd-edition-book.html — embasa: estrutura do livro (metodologia, benchmarking, observabilidade); conteúdo dos capítulos não aberto: citado por conhecimento consolidado para o uso de benchmark como forma de comparar escolhas e identificar regressões antes da produção; a regra é confirmada pelas fontes abertas abaixo.
- Connie U. Smith, Lloyd G. Williams, *Performance Solutions: A Practical Guide to Creating Responsive, Scalable Software* (não aberto: citado por conhecimento consolidado), capítulos sobre o processo de engenharia de desempenho de software, princípios e modelos de desempenho — embasa: revisão de desempenho no projeto e uso de modelos simples cedo no ciclo de vida (regra 41); confirmada pelos relatos de Daly et al. e da Netflix, que mostram o custo de descobrir regressões tardiamente.
- Autor não identificado na página, *Fast by Default*, cap. 6 — https://livebook.manning.com/book/fast-by-default/chapter-6 — embasa: orçamentos como limites aplicáveis a mudanças de código, objetivo versus orçamento, granularidade global versus por equipe ou funcionalidade, dono, exceções, revisão de orçamentos (regras 1 a 8). Obs.: a página aberta continha principalmente títulos de seção.

**Artigos/papers**

- David Daly, William Brown, Henrik Ingo, Jim O'Leary, David Bradford, *The Use of Change Point Detection to Identify Software Performance Regressions in a Continuous Integration System* (ICPE 2020) — https://arxiv.org/pdf/2003.00584 — embasa: limiar fixo e seus problemas, decomposição do ruído em plataforma, software e gerador de carga, detecção de mudança de nível, retroatividade e atraso de dias, triagem com gravidade em log da razão, testes controle, ruído correlacionado, bisseção do intervalo suspeito, números de eficácia (regras 10, 14, 17, 18, 20, 21, 31, 32, 44).
- David Daly, *Creating a Virtuous Cycle in Performance Testing at MongoDB* (ICPE 2021) — https://arxiv.org/pdf/2101.10231 — embasa: equipe dedicada de triagem, mais de uma métrica por teste e percentis, descartar resultados suspeitos com teste controle e o custo do mecanismo de repetição, comparação entre versões arbitrárias com filtro de dois desvios (regras 13, 16, 22, 43; nota minoritária).
- Michael Lindon, Chris Sanden, Vaché Shirikian, *Rapid Regression Detection in Software Deployments through Sequential Testing* (2022) — https://arxiv.org/pdf/2205.14762 — embasa: canário como experimento controlado, risco de "olhar repetidamente" testes de amostra fixa, testes sequenciais com controle de falso positivo, regressão além da média (cauda), regra de parada para aceitar equivalência aproximada (regras 25 a 28).
- Tomas Kalibera, Richard Jones, *Rigorous Benchmarking in Reasonable Time* (ISMM 2013) — https://kar.kent.ac.uk/id/document/3127886 (resumo complementar aberto: https://mt-caret.github.io/papers/2019-06-12-rigorous-benchmarking.html) — embasa: variação em múltiplos níveis, número de repetições por nível, relato de intervalo de confiança do efeito entre versões (regras 12 e 13).
- Gang Ren et al., *Google-Wide Profiling: A Continuous Profiling Infrastructure for Data Centers* (IEEE Micro, 2010) — https://research.google/pubs/google-wide-profiling-a-continuous-profiling-infrastructure-for-data-centers/ — embasa: perfil contínuo em produção com custo desprezível (regra 29). Obs.: apenas o resumo foi aberto.

**Blogs**

- Angus Croll, Netflix Technology Blog, *Fixing Performance Regressions Before they Happen* (jan. 2022) — https://noise.getoto.net/2022/01/24/fixing-performance-regressions-before-they-happen/ — embasa: testes por pull request e na integração, três repetições, resumo por métrica, limiar de anomalia sobre janela de resultados, mudança de nível como aviso, queda de alertas. Obs.: o original no site do autor retornou acesso negado; foi aberta uma cópia sindicada do mesmo post (regras 11, 19, 24, 45).
- Engineering at Meta, *Preventing performance regressions with Health Compass and Incident Tracker* (2020) — https://engineering.fb.com/developer-tools/incident-tracker/ — embasa: funil de detecção por estágio com trade-offs, cenário de desempenho único, análise semana a semana e entre liberações alinhada pelo tempo desde o lançamento, filtro por intervalo de confiança, subpopulações e percentis, consolidação de alertas, coleta automática de evidências (regras 22, 30, 33, 34 e funil de detecção).
- Dan Luu, *Reading performance: tracing* — https://danluu.com/perf-tracing/ — embasa: percentis altos em vez de média, captura contínua de baixo custo para casos raros, problemas de causa comum entre componentes, um caso de degradação que durou anos sem detecção (regras 3 e 29).

**Sites/guias de referência**

- web.dev, *Performance budgets 101* — https://web.dev/articles/performance-budgets-101 — embasa: conceito de orçamento, métricas de quantidade e de marco temporal combinadas, orçamento por tipo de página, aplicação no build, três opções ao estourar o limite, acompanhamento ao longo do tempo (regras 4, 7). Aplicação específica ao cliente: ver [arquitetura de clientes](../arquitetura-de-clientes/).
