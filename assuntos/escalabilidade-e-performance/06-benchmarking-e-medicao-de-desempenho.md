---
assunto: "escalabilidade-e-performance"
topico: "benchmarking-e-medicao-de-desempenho"
resumo: "Como produzir números de desempenho válidos, repetíveis e comparáveis: desenho do experimento, armadilhas, estatística, carga aberta × fechada e leitura crítica de benchmarks alheios."
quando_ler: "ao comparar duas implementações ou configurações por desempenho, ao escrever um microbenchmark, ao desenhar um gerador de carga, ao reportar números de desempenho ou ao avaliar um benchmark publicado por terceiros."
relacionados: [escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade, escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/05-profiling, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria, escalabilidade-e-performance/24-capacity-planning, escalabilidade-e-performance/25-prevencao-de-regressoes-de-desempenho, testes-e-qualidade]
---
# Benchmarking e medição rigorosa de desempenho

## Conceitos

**Benchmark** é um experimento controlado: uma carga conhecida aplicada a um sistema sob teste (SUT) em um ambiente definido, produzindo medidas para responder a uma pergunta específica. Sem pergunta definida, o número não tem significado. O produto de um benchmark não é um número, é uma **afirmação com incerteza declarada** ("A é mais rápido que B em ao menos 4%, com 95% de confiança, nesta carga e neste ambiente").

**Fora do escopo deste tópico** (apenas apontado): testes de carga, estresse e resistência como prática de teste estão em [../testes-e-qualidade/](../testes-e-qualidade/); detecção automática de regressão no pipeline, em [25-prevencao-de-regressoes-de-desempenho](./25-prevencao-de-regressoes-de-desempenho.md); uso das medições para dimensionar capacidade, em [24-capacity-planning](./24-capacity-planning.md); percentis e omissão coordenada em detalhe, em [02-latencia-percentis-e-cauda](./02-latencia-percentis-e-cauda.md).

**Tipos, do mais isolado ao mais realista**

- **Microbenchmark**: mede uma operação pequena (uma função, uma estrutura de dados, uma chamada) isolada do resto. Alta resolução e baixo ruído, mas alta distância da produção. Responde "qual implementação desta operação é mais barata em condições idealizadas". Não responde "o sistema ficará mais rápido".
- **Macrobenchmark / benchmark de sistema**: exercita o sistema (ou um serviço inteiro) com carga sintética ou reproduzida. Mede o efeito agregado, com mais ruído e mais fatores.
- **Replay**: reaplica tráfego capturado da produção. Boa representatividade; exige cuidado com estado, dados sensíveis e dependências externas.
- **Padrão da indústria**: carga definida por terceiros, útil para comparar produtos entre si, raramente igual à sua carga.

**Três componentes que podem falsear o resultado**: o SUT, o **gerador de carga** (que também consome recursos, pode ser mono-thread, pode ser o gargalo) e o **ambiente** (vizinhos, rede, frequência de CPU, temperatura, cache de disco). Um benchmark que atinge um limite do gerador de carga mede o gerador.

**Erro sistemático (viés) × erro aleatório**

- Erro aleatório muda de medida para medida, não tem direção e é tratável com repetição e intervalos de confiança.
- Erro sistemático desloca todas as medidas na mesma direção e **nenhuma repetição o remove**: ordem de ligação do binário, tamanho do ambiente de execução do processo, layout de memória, versão diferente do cliente, dados pequenos que cabem em cache. Estatística rigorosa sobre medidas enviesadas produz conclusão errada com aparência de confiável. A única defesa é controlar ou **randomizar a configuração do experimento** e variar fatores deliberadamente.

**Níveis de repetição.** Um experimento tem camadas em que há não determinismo: a iteração dentro de um processo, a execução do processo, a construção do binário, a máquina. Repetir só a camada de baixo (muitas iterações no mesmo processo) subestima a variância total, porque as iterações de um mesmo processo não são independentes entre si; as médias de **processos distintos** são. O intervalo de confiança deve ser calculado sobre unidades independentes.

**Estado estacionário.** Muitos sistemas têm fase de aquecimento (compilação em tempo de execução, caches frios, pools vazios, profile de ramificações, conexões a estabelecer). Medir o regime estacionário e medir a partida são perguntas diferentes e devem ser reportadas separadamente. Um benchmark atinge um **estado independente** quando as medidas sucessivas passam a ser estatisticamente independentes e identicamente distribuídas; verifica-se por gráfico de autocorrelação, gráfico de defasagem e gráfico de sequência da execução. Há cargas que nunca chegam a esse estado em tempo razoável; nesses casos mede-se um estado "inicializado" e repete-se no nível de execução.

**Medida central.** A média é o alvo padrão da estatística clássica (intervalo de confiança da média, testes t, análise de variância). Em microbenchmarks de CPU, onde o ruído só acrescenta tempo, o mínimo é defendido como estimador do melhor caso. Ver Nota minoritária. Para latência de serviços, o que importa é a distribuição, não a média: ver [02-latencia-percentis-e-cauda](./02-latencia-percentis-e-cauda.md).

**Regime de carga: fechado, aberto e parcialmente aberto**

- **Fechado**: população fixa de N clientes; cada um envia uma requisição, espera a resposta, "pensa" e repete. Uma nova requisição só nasce quando a anterior termina. A carga é regulada por N e pelo tempo de reflexão.
- **Aberto**: requisições chegam a uma taxa λ independente do sistema; a conclusão de uma não dispara outra. A carga é taxa de chegada × demanda de serviço.
- **Parcialmente aberto**: sessões chegam a uma taxa λ; após cada requisição, o usuário continua com probabilidade p ou sai. Requisições por sessão = 1/(1−p).

Por que importa: num sistema fechado, se o SUT desacelera, o gerador **para de enviar** (cada cliente está ocupado esperando). O número de requisições em andamento é limitado por N, a fila nunca cresce além disso e o tempo de resposta fica contido. Num sistema aberto, a chegada continua e a fila cresce sem limite sob sobrecarga. Para a mesma carga média, o tempo de resposta médio em regime aberto pode ser uma ordem de grandeza ou mais superior ao do fechado, e a diferença cresce com a utilização e com a variabilidade das demandas. O fechado só converge para o aberto com N muito grande (da ordem de centenas a milhares, conforme a variabilidade). Um gerador fechado aplicado a uma carga que é aberta na produção **subestima** latência e **subestima o ganho de políticas de escalonamento**. O efeito sobre a cauda e a "omissão coordenada" (medir o tempo a partir do envio real em vez do instante previsto) é tratado em [02-latencia-percentis-e-cauda](./02-latencia-percentis-e-cauda.md).

**Benchmarking ativo.** Método de medir enquanto se analisa: durante a execução do benchmark, observa-se o SUT, o gerador e o ambiente com outras ferramentas (utilização, saturação, erros por recurso) para identificar o **fator limitante real**. Contrasta com benchmarking passivo ("dispara e esquece"), que entrega dados sem informação. Critério de aceitação: quem mediu explica por que o resultado é X e não 2X, citando o recurso que limitou. Metodologias de localização de gargalo estão em [04-metodologias-de-analise-de-desempenho](./04-metodologias-de-analise-de-desempenho.md); amostragem de onde o tempo é gasto, em [05-profiling](./05-profiling/INDICE.md).

**Desempenho não é composicional.** O custo de A mais o custo de B medidos isoladamente não é o custo de A seguido de B (caches, ramificações, alocação, contenção, otimização entre fronteiras). Por isso microbenchmarks sustentam hipóteses locais, não previsões do sistema.

## Regras

**Desenho do experimento**

1. **DEVE** começar por uma pergunta escrita, a métrica que a responde e o critério de decisão antes de medir (por exemplo "adotar B se p95 cair ao menos 5% com confiança de 95% na carga X"). Porque: metas definidas depois dos dados viram racionalização, e objetivos enviesados ("mostrar que o nosso é melhor") invalidam o experimento.
2. **DEVE** escolher a técnica de acordo com a pergunta: microbenchmark para escolher entre implementações de uma operação; macrobenchmark ou replay para decidir sobre o sistema; modelo analítico quando o sistema não existe. Porque: técnica errada responde outra pergunta.
3. **DEVE** listar os parâmetros que afetam o desempenho (do sistema e da carga) e escolher quais variar como fatores. Fatores omitidos viram viés oculto. Porque: tamanho de dados, concorrência, tamanho de heap/memória, quantidade de núcleos e hardware mudam conclusões, até a ponto de inverter a ordem entre alternativas.
4. **DEVE** variar um fator por vez ao comparar A e B; todo o resto (versão do cliente, caminho de rede, tipo de instância, configuração, dados) fica idêntico e registrado. Porque: mudar vários fatores impede atribuir a diferença.
5. **DEVE** tratar a configuração do experimento como fonte de viés e, quando o objetivo é desempenho independente do layout, randomizar o que for incidental (ordem de ligação, ambiente de execução, alocação inicial) e repetir. Porque: efeitos pequenos e aparentemente inócuos da preparação geram conclusões erradas; a randomização transforma viés sistemático em variância mensurável. Observação: a randomização pode também deslocar o desempenho de forma consistente em alguns programas, então confira por experimento inicial.
6. **DEVE** configurar o SUT com o mesmo cuidado para todas as alternativas, inclusive a concorrente ou a antiga. Porque: tunar só a sua versão é viés de confirmação; configuração errada da outra ("fogo amigo" ou "benchmarking da concorrência") produz resultado sem credibilidade.

**Execução e ambiente**

7. **DEVE** isolar o ambiente: máquina dedicada ou ao menos sem outras cargas, sem execuções de manutenção (backup, indexação), frequência de CPU fixa quando possível, sem economia de energia nem limitação térmica, rede conhecida. Registrar tudo isso. Porque: perturbações externas são a causa mais comum de ruído; em nuvem, vizinhos e limites de recurso por software contaminam as medidas.
8. **DEVE** executar tempo suficiente e em estado estacionário: o teste mais curto que se sustenta é da ordem de segundos apenas para microbenchmarks controlados; para sistemas, de minutos a horas. Porque: execuções de menos de ~1 s são dominadas por perturbações, e ciclos periódicos (descarga de escrita, compactação, coleta de lixo) só aparecem em janelas longas.
9. **DEVE** separar e descartar a fase de aquecimento, definindo o critério de saída por dados (por exemplo, o coeficiente de variação de uma janela de k iterações cai abaixo de 0,01 a 0,02) e conferindo por gráficos, não apenas por limiar fixo. Porque: números de aquecimento e de regime são populações diferentes; misturá-las inflaciona a variância e desloca a média.
10. **DEVE** monitorar erros durante o benchmark e invalidar a medida quando há falhas, timeouts ou respostas vazias. Porque: tempo de resposta baixo de requisições rejeitadas, ou alto de requisições que estouraram timeout por bloqueio de rede, não é desempenho.
11. **DEVE** executar benchmarking ativo: observar utilização e saturação do SUT, do gerador e da rede durante a execução, e explicar o fator limitante. Porque: o problema mais comum é o benchmark não testar o que se imagina (cache de arquivos em vez de disco, cliente mono-thread, limite de rede, throttling de cota).
12. **DEVE** medir o tempo com relógio monotônico de resolução conhecida, e medir o custo e a granularidade do próprio relógio antes de confiar em durações próximas a ele. Porque: a leitura do relógio custa dezenas de nanossegundos, a granularidade varia por plataforma e o relógio pode virar gargalo sob contenção; durações abaixo da resolução saem como zero ou múltiplos de um passo.
13. **DEVERIA** intercalar execuções de A e B (ABABAB) em vez de rodar todas as de A e depois todas as de B. Porque: deriva do ambiente (temperatura, vizinhos, fase do dia) afeta as duas de forma igual e não vira diferença falsa.
14. **DEVERIA** usar uma ferramenta de benchmark consolidada para microbenchmarks em vez de laços e cronômetros artesanais. Porque: ela já trata chamadas, repetições, aquecimento, consumo de resultado e isolamento de processo.

**Armadilhas de microbenchmark**

15. **DEVE** garantir que o resultado do código medido seja consumido (retornado ou entregue a um "sumidouro"), e conferir o código gerado ou o desmonte quando a medida parecer boa demais. Porque: o compilador elimina código morto e pré-computa constantes; o benchmark passa a medir o vazio (custos por operação abaixo do que o hardware consegue são sinal disso).
16. **DEVE** variar as entradas (ou ao menos impedir que sejam constantes conhecidas em tempo de compilação), sem que a geração delas entre na medida. Porque: entrada constante permite dobra de constantes e içamento para fora do laço.
17. **EVITAR** laços escritos à mão dentro do código medido para "amortizar o custo da chamada". Porque: o otimizador desenrola, intercala e iça trabalho para fora do laço, e o custo medido por operação deixa de ser o da operação. Deixe a infraestrutura de medição controlar a repetição, ou confira se cada iteração realmente executa o trabalho.
18. **DEVE** executar cada microbenchmark em processo próprio, ou ao menos reiniciar o processo entre alternativas. Porque: o perfil de execução acumulado (tipos vistos, ramificações observadas) de um teste polui o seguinte; a mesma operação mede lenta ou rápida conforme o que rodou antes.
19. **DEVE** controlar o que se quer medir de cache e predição de ramificação: dados que cabem em cache medem outra coisa que dados maiores que a cache; sequências de ramificação repetitivas são "decoradas" pelo preditor. Escolher conjunto de dados e padrão de acesso representativos, e declarar a escolha. Porque: efeitos de cache, de predição e de layout mudam o custo por ordens de grandeza.
20. **DEVE** manter alocações, coleta de lixo e chamadas ao sistema fora do trecho medido, exceto se são o objeto do teste. Porque: introduzem ruído de natureza diferente do que se mede.
21. **DEVE** medir apenas código com duração muito superior à resolução do relógio e ao custo de medição (da ordem de dezenas de ciclos no mínimo em CPU, mais em plataformas com relógio grosso); abaixo disso, medir em lote. Porque: a sobrecarga de medição passa a dominar.
22. **EVITAR** extrapolar microbenchmark para o sistema. Porque: o desempenho não é composicional e o ambiente idealizado do microbenchmark não existe na produção; confirme o efeito com macrobenchmark ou replay.

**Estatística**

23. **DEVE** repetir o experimento no nível independente mais alto onde há variação aleatória (execuções de processo, não só iterações), com contagem de repetições definida **antes** de olhar os resultados. Porque: iterações dentro do mesmo processo são correlacionadas; escolher a contagem depois permite parar quando o resultado agrada.
24. **DEVE** usar, como piso, 10 repetições independentes (20 é melhor) para comparações A/B; 20 a 30 por nível em experimento exploratório de variância. Porque: com poucas medidas o intervalo é largo ou não calculável, e intervalos de confiança derivados de poucas medidas exigem a distribuição t.
25. **DEVE** reportar média (ou mediana) **com intervalo de confiança**, o tamanho da amostra e o nível de confiança. Para n ≥ 30 vale a aproximação normal; para n < 30 use a distribuição t de Student com n−1 graus de liberdade. Porque: o intervalo expressa a incerteza; um número sem intervalo não permite saber se uma diferença é real.
26. **DEVE** decidir se duas alternativas diferem pelo intervalo de confiança da **diferença** (ou teste apropriado). Se o intervalo contém zero, não há evidência de diferença. Intervalos sobrepostos não permitem concluir diferença; intervalos disjuntos sim, mas o teste da diferença é mais sensível. Para mais de duas alternativas, use análise de variância com comparação múltipla (por exemplo, teste de Tukey), não vários testes t soltos. Porque: múltiplas comparações inflam falsos positivos.
27. **DEVE** usar um teste não paramétrico (comparação de medianas por Mann-Whitney) ou transformação quando a distribuição é fortemente assimétrica ou multimodal, e conferir graficamente (histograma, violino) antes de resumir. Porque: o teorema do limite central protege a média da amostra, mas não torna a média um bom resumo de uma distribuição bimodal.
28. **DEVE** reportar razão de desempenho (speedup) com intervalo de confiança próprio da razão, não a razão das médias sem intervalo. Porque: a razão de duas variáveis aleatórias tem incerteza combinada; há métodos específicos (intervalo de Fieller) e a incerteza relativa da razão cresce com a dos dois componentes.
29. **EVITAR** repetir o benchmark até obter resultado significativo, e **EVITAR** reportar a melhor de N execuções como "o resultado". Porque: repetição seletiva é teste múltiplo (cerca de 5% das comparações saem "significativas" por acaso no nível de 0,05) e o "melhor" não controla o não determinismo; a literatura mostra que ele pode apontar vencedor diferente do que um intervalo de confiança mostraria.
30. **DEVE** tratar valores atípicos por exame: descartar apenas os explicados por perturbação externa conhecida e **registrar o descarte**; os demais fazem parte da distribuição. Porque: remover outliers sem causa embeleza o resultado e esconde cauda real.
31. **DEVERIA** dimensionar o número de repetições por nível a partir de um experimento inicial: estime a variância de cada nível e o custo de repetir naquele nível; repita mais nos níveis baratos e de maior variância, e menos onde o custo é alto, mantendo a repetição no nível mais alto. Porque: a precisão por unidade de tempo de experimento sobe e se evita gastar horas em repetições que não reduzem a incerteza.
32. **DEVE** analisar variância **de entrada e de saída**: variar semente, tamanho e distribuição de dados, e verificar sensibilidade do resultado a parâmetros. Porque: resultado sensível a um parâmetro não controlado é frágil.

**Carga representativa e regime**

33. **DEVE** derivar a carga da produção: mix de operações, distribuição de tamanhos, distribuição de chaves (inclusive chaves quentes), proporção leitura/escrita, simultaneidade, dados com cardinalidade e volume realistas, estados de cache realistas. Porque: carga irreal mede algo que o sistema real nunca faz (dados que cabem em memória, chaves uniformes, ausência de rajadas).
34. **DEVE** representar variabilidade e rajadas, não apenas taxa média constante. Porque: média constante esconde filas, descargas periódicas e contenção que só aparecem em picos.
35. **DEVE** escolher o regime do gerador pela forma como os clientes reais chegam: aberto se as chegadas são independentes do sistema (muitos usuários, poucas requisições por sessão); fechado se a população é limitada e cada cliente espera a resposta (poucos clientes, muitas requisições por sessão, por exemplo trabalhadores internos em lote); parcialmente aberto no intervalo intermediário ou quando a variabilidade da demanda é alta. Porque: o regime errado distorce latência e o ganho de otimizações.
36. **DEVE**, em regime aberto, gerar chegadas por calendário (instantes previstos) e medir a latência **a partir do instante previsto de envio**, não do instante em que o gerador conseguiu enviar. Porque: se o gerador atrasa porque o SUT travou, medir a partir do envio real esconde a espera que o cliente real sofreria. Detalhe em [02-latencia-percentis-e-cauda](./02-latencia-percentis-e-cauda.md).
37. **DEVE** reportar a carga aplicada e a carga realizada (vazão efetiva), a utilização do SUT e do gerador, e variar a carga em degraus para obter curva carga × latência, em vez de um ponto único. Porque: o comportamento perto da saturação é o que informa capacidade (ver [03-leis-de-escalabilidade-e-teoria-de-filas](./03-leis-de-escalabilidade-e-teoria-de-filas.md)).
38. **EVITAR** gerador mono-thread ou na mesma máquina do SUT sem comprovar que ele não é o limite. Porque: o gerador satura antes do SUT e o teste mede o gerador.

**Relato e reprodutibilidade**

39. **DEVE** publicar: pergunta, hipótese, versão do SUT e do gerador, configuração completa, hardware e topologia, parâmetros da carga e dos dados, número de repetições, método estatístico, dados brutos (ou histograma completo), e **limitações e premissas**. Porque: sem isso o resultado não é reproduzível nem auditável.
40. **DEVE** reportar a distribuição ou percentis relevantes quando a métrica é latência, e a variância entre execuções quando a métrica é vazão. Porque: o resumo por um só número esconde a cauda.
41. **DEVE** apresentar resultados com análise e interpretação (o que limitou, o que muda a conclusão), preferindo gráficos a tabelas de números soltos. Porque: números sem análise costumam estar errados; investigar um resultado por menos de uma semana de trabalho é sinal de resultado não entendido.
42. **EVITAR** relato enganoso: omitir preço, tamanho do sistema, ou o fato de o teste não ser realista, é mentir por omissão. **EVITAR** projetar o produto para pontuar bem no benchmark em vez de servir a carga real. Porque: perde credibilidade e otimiza a métrica errada.

**Leitura de benchmark de terceiros**

43. **DEVE** exigir, antes de usar um benchmark publicado como evidência: o objetivo e quem o financiou; a carga e se ela se parece com a sua; o regime (aberto/fechado); como a latência foi medida e a partir de quando; erros e rejeições; número de repetições e intervalos de confiança; configuração de cada alternativa; versões e hardware; se houve benchmarking ativo (por que o resultado é X e não 2X); se os dados brutos e os scripts estão disponíveis; se o resultado reproduz em outro dia ou máquina. Porque: a maioria dos defeitos (carga irreal, ambiente perturbado, configuração assimétrica) só é visível nesses itens.
44. **DEVE** reproduzir na sua carga e no seu ambiente antes de decidir com base em benchmark alheio. Porque: o resultado de terceiros é hipótese, não medida.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Quer comparar duas implementações de uma operação pequena | Microbenchmark com ferramenta consolidada, processo isolado, resultado consumido, intervalos de confiança | Se quer saber o efeito no serviço, macrobenchmark ou replay |
| Quer saber se o serviço aguenta a produção | Macrobenchmark em regime aberto com carga derivada da produção, em degraus | Se é só custo relativo entre versões, replay ou carga sintética com mix equivalente |
| Clientes chegam independentes do sistema (muitos usuários, poucas requisições por sessão) | Gerador **aberto** com chegadas por calendário | Poucos clientes e muitas requisições por sessão: fechado; intermediário: parcialmente aberto |
| Gerador fechado é a única opção | Registrar N e tempo de reflexão, tratar latência como limite inferior, não extrapolar capacidade | Preferir aberto |
| Diferença medida é pequena (poucos %) | Mais repetições independentes, intercalar A e B, intervalo da diferença | Se continua inconclusivo, declarar "sem diferença detectável" e parar |
| Tem n < 30 repetições | Distribuição t de Student para o intervalo | n ≥ 30: aproximação normal basta |
| Distribuição é assimétrica ou multimodal | Mediana + teste não paramétrico, gráfico da distribuição | Aproximadamente simétrica: média com IC |
| Mais de duas alternativas | Análise de variância + comparação múltipla | Duas: IC da diferença |
| Resultado "bom demais" | Conferir código morto, constantes, entrada pequena demais, erros ignorados, cache | Se confere, benchmarking ativo para explicar o fator limitante |
| Variância alta entre execuções | Procurar fator não controlado (vizinho, frequência, layout, dados); randomizar configuração | Se é intrínseca, mais repetições no nível de execução |
| Carga não atinge estado independente | Medir estado inicializado e repetir em nível de execução | Atinge: medir iterações em regime após aquecimento |
| Precisa decidir contagem de repetições | Experimento inicial de variância por nível e custo; fixar a contagem antes | Sem tempo: ao menos 10 (ideal 20) execuções independentes |
| Benchmark de terceiros decide a compra/arquitetura | Reproduzir no seu cenário, aplicar o questionário da regra 43 | Usar como hipótese, não como evidência |

> Nota (posição minoritária 1, mínimo × média): o texto-base da avaliação estatística rigorosa rejeita reportar a "melhor" execução, por não controlar o não determinismo, e propõe intervalo de confiança da média. Em microbenchmarks de CPU em condições idealizadas (dados em cache, frequência fixa), há quem prefira o **mínimo** de muitas tentativas curtas, argumentando que o ruído só acrescenta tempo e é aproximadamente log-normal, de modo que a média é arrastada por valores atípicos. Adote o intervalo de confiança como padrão. Use o mínimo apenas em microbenchmark idealizado e declare que ele estima o melhor caso, conferindo que a média esteja próxima do mínimo e que o mínimo varie pouco entre execuções. Não use o mínimo para sistemas, onde o melhor caso nunca é o que o usuário vê.

> Nota (posição minoritária 2, detecção automática de estado estacionário): a metodologia dominante usa um limiar de coeficiente de variação em janela de iterações para decidir o fim do aquecimento. Há crítica de que métodos automáticos desse tipo frequentemente erram (param cedo demais ou repetem em excesso); a recomendação alternativa é inspecionar gráficos de sequência e autocorrelação por benchmark e plataforma e fixar o aquecimento por análise, reaplicando só quando algo muda. Use o limiar como automatização, mas verifique visualmente em benchmarks novos.

> Nota (posição minoritária 3, estatística antes ou depois): a ênfase em testes estatísticos pode induzir a confiar em dado inválido. A posição do benchmarking ativo é fazer a análise de causa primeiro e a estatística depois: estatística não corrige resultado errado, apenas pode sinalizá-lo (por exemplo, por coeficiente de variação alto). Combine as duas: valide o que se mede, depois quantifique a incerteza.

## Checklist

**Ao planejar**

- [ ] A pergunta, a métrica e o critério de decisão estão escritos antes de medir.
- [ ] A técnica (micro, macro, replay, modelo) corresponde à pergunta.
- [ ] Fatores e parâmetros listados; um fator varia por vez; o resto está fixo e registrado.
- [ ] A carga é derivada da produção: mix, tamanhos, chaves quentes, rajadas, volume e cardinalidade de dados.
- [ ] O regime do gerador (aberto, fechado, parcialmente aberto) foi escolhido pelo comportamento real dos clientes.
- [ ] O gerador de carga tem folga comprovada e não compartilha recurso com o SUT.
- [ ] Ambiente isolado e registrado: hardware, frequência, vizinhos, rede, versões.
- [ ] Contagem de repetições e critério de aquecimento definidos antes de rodar; repetição no nível independente mais alto.
- [ ] Plano de randomização de configuração incidental (ordem, layout, dados).
- [ ] Plano de observação paralela (benchmarking ativo): quais recursos serão monitorados.

**Ao revisar**

- [ ] O resultado é afirmação com intervalo de confiança e tamanho de amostra, não número solto.
- [ ] A comparação usa o intervalo da diferença ou teste adequado, não só olho em médias.
- [ ] Houve intercalação de A e B ou outro controle de deriva do ambiente.
- [ ] Erros, rejeições e timeouts foram contados e o teste é válido apesar deles.
- [ ] Aquecimento descartado por critério de dados; estado estacionário conferido por gráfico.
- [ ] Microbenchmark: resultado consumido, entradas não constantes, isolado em processo próprio, sem laço artesanal, custo do relógio considerado.
- [ ] Alguém explicou o fator limitante (por que X e não 2X) com observações feitas durante o teste.
- [ ] Em regime aberto, a latência é medida a partir do instante previsto de envio.
- [ ] Outliers descartados só com causa conhecida e descarte registrado.
- [ ] Nenhuma repetição seletiva ("melhor de N", "rodar até dar significativo").
- [ ] Configuração de todas as alternativas foi tratada com o mesmo cuidado.
- [ ] Relato inclui premissas, limitações, versões, dados brutos e instruções de reprodução.
- [ ] Os números reproduzem em outro dia ou outra máquina (ou a variação entre ambientes está reportada).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Custo por operação menor do que o hardware permite | Código morto ou constante pré-computada: consumir resultado, variar entrada, conferir código gerado |
| Laço de milhões de iterações dentro do método medido | Deixar a ferramenta controlar a repetição; garantir que o trabalho não seja içado nem eliminado |
| Dois microbenchmarks no mesmo processo mostram resultados dependentes da ordem | Processo próprio por benchmark (poluição de perfil de execução) |
| "Rodei 3 vezes e peguei a menor/melhor" | Pelo menos 10 a 20 execuções independentes, intervalo de confiança, descarte explicado |
| Média de iterações do mesmo processo apresentada como se fossem independentes | Calcular o intervalo sobre médias por execução; repetir execuções |
| Média única sem intervalo, desvio ou n | Reportar IC, n e nível de confiança; razão com IC da razão |
| Diferença de 2% declarada vitória sem teste | IC da diferença; se contém zero, "sem diferença detectável" |
| Rodar até aparecer p < 0,05 | Fixar n antes; corrigir para múltiplas comparações; declarar todas as tentativas |
| Todas as execuções de A, depois todas as de B | Intercalar para igualar a deriva do ambiente |
| Latência baixa mesmo com o sistema saturado | Gerador fechado escondendo fila; usar gerador aberto e medir do instante previsto |
| Vazão sobe linearmente até o teto e a latência quase não sobe | Gerador é o gargalo ou espera pela resposta; verificar utilização do gerador |
| Taxa média constante, sem rajadas, chaves uniformes | Carga derivada da produção com distribuição real de chaves e tamanhos |
| Conjunto de dados cabe todo em cache | Dados com volume e cardinalidade de produção; declarar estado do cache |
| Dados gerados vazios, repetidos ou ordenados | Dados com distribuição realista (tamanhos, nulos, duplicatas, ordem) |
| Resultado muda ao mudar o ambiente de execução ou a ordem de ligação | Viés de configuração: randomizar e repetir; reportar variação |
| Aumento de erros não é mencionado | Contar erros e rejeições; invalidar medidas com falhas ou reportá-las com a latência |
| Benchmark curto (< 1 s) ou fora de estado estacionário | Janela longa, aquecimento descartado, ciclos periódicos cobertos |
| Rodar benchmark em máquina compartilhada com outras cargas | Ambiente dedicado ou controlar e registrar a perturbação; intercalar |
| Uso de ferramenta "popular" sem entender o que mede | Benchmarking ativo; ler a configuração e o código do gerador |
| "Dados sem análise": tabela de números sem explicar limite | Explicar o fator limitante; sem explicação, o número não é evidência |
| Comparar o seu sistema afinado com a concorrência no padrão | Mesma afinação para todos, configuração documentada |
| Otimizar para o benchmark em vez de para a carga real | Validar com replay ou tráfego real; tratar o benchmark como proxy |
| Resultado de terceiros sem carga, versões ou dados brutos | Tratar como hipótese; reproduzir no seu cenário |
| Reportar só a vitória e omitir custo, escala ou limitações | Relatar premissas, limitações e o que não foi medido |

## Exemplo agnóstico

**1) Experimento A/B com repetição em nível independente e comparação por intervalo**

```
# Entrada: duas alternativas A e B, uma carga W, K execuções independentes por alternativa.
# Pergunta registrada: "B reduz o tempo mediano por operação em pelo menos 5% (IC 95%)?"

K = 20                       # fixado antes de olhar dados
resultados = { A: [], B: [] }

repetir K vezes:
    para alt em embaralhar([A, B]):          # intercala e embaralha a ordem
        processo = iniciar_processo_novo(alt, config_fixa, semente=nova)
        aquecer(processo, W) ate CoV(janela de k iteracoes) < 0.02   # ou limite maximo
        medidas = medir(processo, W, iteracoes=N_estavel)            # so regime estacionário
        validar(processo, erros == 0, timeouts == 0)
        resultados[alt].append( resumo(medidas) )   # um valor por execução independente

# Cada elemento de resultados[alt] é independente: o IC é calculado sobre eles.
para alt em {A, B}:
    reportar(alt, media_ou_mediana, IC_95, n=len(resultados[alt]))

diff = IC_diferenca(resultados[A], resultados[B], nivel=0.95)   # t de Student se n < 30
razao = IC_razao(resultados[B], resultados[A], nivel=0.95)

reducao = 1 - razao                      # intervalo; o critério é o registrado antes, não "difere de zero"
se limite_inferior(reducao) >= 0.05:  "adotar B"
senao se 0 em diff:                   "sem diferença detectável"
senao se limite_superior(reducao) < 0.05:  "diferença menor que o critério (ou piora)"
senao:                                "inconclusivo para o critério: planejar novo experimento com K maior"
sempre: reportar(razao, diff, limitacoes, ambiente, dados_brutos)
```

**2) Gerador aberto com latência medida do instante previsto**

```
taxa = LAMBDA                           # requisições por segundo, independe do SUT
inicio = agora_monotonico()
i = 0
laco:
    previsto = inicio + i / taxa        # calendário de chegadas (ou amostrar de distribuição real)
    esperar_ate(previsto)
    disparar_assincrono( requisicao(i), ao_concluir = (resp) ->
        fim = agora_monotonico()
        latencia = fim - previsto       # a partir do instante PREVISTO, não do envio real
        registrar(latencia, resp.status)
    )
    i = i + 1
# O gerador nunca espera resposta para decidir enviar a próxima.
# Se disparar atrasa (gerador saturado), a latência sai inflada e isso aparece nos dados:
# monitorar atraso do gerador e invalidar o teste se > limite.
# Variar LAMBDA em degraus para obter a curva carga x latência.
```

**3) Esqueleto de microbenchmark**

```
entradas = gerar_conjunto_realista(N, semente)       # fora da medida
sumidouro = novo_sumidouro()
repetir execucoes em processos separados:
    aquecer(operacao, entradas)                      # até estabilizar
    t0 = relogio_monotonico()
    para lote em lotes(entradas, tamanho_lote):      # lote grande o bastante frente à resolução do relógio
        sumidouro.consumir( operacao(lote) )         # resultado usado: impede eliminação
    t1 = relogio_monotonico()
    registrar((t1 - t0) / tamanho(entradas))         # t0..t1 cobre todos os lotes
# Reportar distribuição por execução, IC e, se aplicável, o mínimo como estimador de melhor caso.
```

## Referências

**Livros**

- Raj Jain, *The Art of Computer Systems Performance Analysis*, cap. 2 ("Common Mistakes and How to Avoid Them") — material de curso do próprio autor, slides 2017 — https://classes.engineering.wustl.edu/~jain/cse567-17/ftp/k_02mst.pdf — embasa: lista de 22 erros comuns (metas enviesadas, carga não representativa, métrica errada, parâmetros omitidos, ignorar variabilidade e erros de entrada, tratamento de outliers, apresentação e omissão de premissas) e checklist de 23 perguntas. O livro em si não foi aberto; o conteúdo vem das aulas do próprio autor.
- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, cap. 12 (Benchmarking), trecho publicado pela editora "13 benchmarking sins" (1ª edição) — https://www.computerworld.com/article/1509591/13-benchmarking-sins.html — embasa: erros de benchmarking (casual, fé na ferramenta, números sem análise, testar a coisa errada, ignorar erros, ignorar perturbações, mudar vários fatores, benchmarking da concorrência, fogo amigo, benchmarks enganosos, "specials"). Trecho da 1ª edição; o capítulo da 2ª edição não foi acessível.
- David J. Lilja, *Measuring Computer Performance: A Practitioner's Guide* — (não aberto: citado por conhecimento consolidado) — cap. 4 (técnicas de medição) e cap. 5-7 (estatística para desempenho) — embasa apenas a prática geral de intervalos de confiança e comparação estatística, também coberta pelos artigos abertos abaixo.

**Artigos/papers**

- Andy Georges, Dries Buytaert, Lieven Eeckhout, *Statistically Rigorous Java Performance Evaluation*, OOPSLA 2007 — https://dri.es/files/oopsla07-georges.pdf — embasa: metodologia de múltiplas execuções independentes com várias iterações, critério de estado estacionário por CoV de k iterações (0,01 a 0,02), intervalos de confiança (normal para n ≥ 30, t de Student para n < 30), comparação de duas alternativas pelo IC da diferença e de mais de duas por análise de variância com Tukey, e a crítica aos métodos prevalentes ("melhor", "segunda execução").
- Tomas Kalibera, Richard Jones, *Rigorous Benchmarking in Reasonable Time*, ISMM 2013 — https://kar.kent.ac.uk/id/document/3127886 — embasa: níveis de repetição, estado independente × inicializado e verificação por autocorrelação, dimensionamento do número de repetições por nível a partir de variâncias e custos, 20 a 30 repetições no experimento inicial, intervalo de Fieller para razões de desempenho, e a crítica aos detectores automáticos de estado estacionário.
- Todd Mytkowicz, Amer Diwan, Matthias Hauswirth, Peter F. Sweeney, *Producing Wrong Data Without Doing Anything Obviously Wrong!*, ASPLOS 2009 — https://sape.inf.usi.ch/publications/asplos09 — embasa: viés de medição por aspecto aparentemente inócuo da configuração, levantamento de 133 artigos nenhum dos quais o tratava de forma adequada, análise causal e randomização da configuração. Foi aberta apenas a página de resumo do artigo.
- Bianca Schroeder, Adam Wierman, Mor Harchol-Balter, *Open Versus Closed: A Cautionary Tale*, NSDI 2006 — https://www.usenix.org/legacy/event/nsdi06/tech/full_papers/schroeder/schroeder_html/index.html — embasa: definições de sistema fechado, aberto e parcialmente aberto, diferença de tempo de resposta médio entre eles, convergência lenta do fechado ao aberto, efeito da variabilidade, e critérios (requisições por sessão) para escolher o modelo. Os limiares numéricos vêm de traces de sites web e valem como ordem de grandeza.

**Blogs**

- Brendan Gregg, *Active Benchmarking* — https://www.brendangregg.com/activebenchmarking.html — embasa: benchmarking ativo × passivo, lista de problemas comuns (perturbação, throttling por software, rede, cliente mono-thread, versões diferentes, carga irreal) e a ordem "análise primeiro, estatística depois".
- Daniel Lemire, *Microbenchmarking calls for idealized conditions* — https://lemire.me/blog/2018/01/16/microbenchmarking-calls-for-idealized-conditions/ — embasa: condições idealizadas para microbenchmarks de CPU, uso do mínimo como estimador do melhor caso (posição minoritária), verificação da média frente ao mínimo e ressalvas.
- Aleksey Shipilëv, *Nanotrusting the Nanotime* — https://shipilev.net/blog/2014/nanotrusting-nanotime/ — embasa: custo, granularidade e escalabilidade do relógio de alta resolução, e o princípio de que desempenho não é composicional.

**Sites/guias de referência**

- Exemplos de armadilhas da infraestrutura de microbenchmark JMH (eliminação de código morto, laços, processos separados): https://raw.githubusercontent.com/openjdk/jmh/master/jmh-samples/src/main/java/org/openjdk/jmh/samples/JMHSample_08_DeadCode.java, https://raw.githubusercontent.com/openjdk/jmh/master/jmh-samples/src/main/java/org/openjdk/jmh/samples/JMHSample_11_Loops.java e https://raw.githubusercontent.com/openjdk/jmh/master/jmh-samples/src/main/java/org/openjdk/jmh/samples/JMHSample_12_Forking.java — embasa: consumo do resultado, perigo de laços manuais (desenrolar e içar) e isolamento por processo (poluição de perfil).
- Documentação do pacote `testing` da linguagem Go, seção Benchmarks — https://pkg.go.dev/testing#hdr-Benchmarks — embasa: estrutura de benchmark com laço controlado pelo framework, exclusão do setup da medida, argumentos e resultados mantidos vivos para evitar eliminação pelo compilador, e a indicação de comparação estatística A/B.
- Documentação da ferramenta `benchstat` — https://pkg.go.dev/golang.org/x/perf/cmd/benchstat — embasa: mínimo de 10 execuções (ideal 20) com contagem fixada de antemão, mediana com IC 95% e teste de Mann-Whitney, intercalação de execuções antes/depois, e o aviso contra repetir até obter significância (teste múltiplo).
