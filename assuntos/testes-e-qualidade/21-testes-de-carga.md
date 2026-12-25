---
assunto: testes-e-qualidade
topico: testes-de-carga
resumo: "Como verificar o comportamento de um sistema sob carga: tipos de teste e a pergunta de cada um, modelo de carga realista, geradores abertos e fechados, omissão coordenada, critérios de aprovação, ambiente, produção e análise."
quando_ler: "ao planejar, escrever, executar ou interpretar um teste de carga, estresse, pico ou resistência, ou ao escolher o gerador de carga e os critérios de aprovação"
relacionados: [testes-e-qualidade/01-fundamentos-de-testes-e-qualidade, testes-e-qualidade/13-dados-de-teste, testes-e-qualidade/14-isolamento-hermeticidade-e-dependencias-externas, testes-e-qualidade/18-testes-de-sistemas-concorrentes-e-distribuidos, testes-e-qualidade/20-suite-de-testes-em-escala, testes-e-qualidade/22-testes-em-producao, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes, escalabilidade-e-performance, observabilidade-e-operacao, resiliencia-e-tolerancia-a-falhas]
---
# Testes de carga e de desempenho

## Conceitos

**Teste de desempenho** é a investigação técnica que determina ou valida velocidade, escalabilidade e estabilidade do sistema. É o termo genérico; carga, estresse, pico, resistência e capacidade são subtipos, cada um com uma pergunta própria. Escolher o tipo errado produz um resultado correto para uma pergunta que ninguém fez.

**Teste de carga** é uma verificação, não uma exploração: o sistema, sob a carga esperada (normal e de pico), cumpre os objetivos de serviço? O resultado é aprovado ou reprovado contra critérios escritos antes da execução.

**Dois ofícios distintos.** Um teste de carga *valida* (compara com critério) e um teste de estresse *descobre* (procura o ponto em que o sistema quebra e como ele quebra). O primeiro exige realismo; o segundo exige agressividade. Misturar os dois num só teste estraga ambos.

### Tipos de teste e a pergunta que cada um responde

| Tipo | Forma da carga | Pergunta | Risco que cobre |
|---|---|---|---|
| Fumaça de desempenho | Carga mínima, curta | O script, a coleta e o ambiente funcionam? | Gastar horas num teste inválido |
| Carga | Rampa até a carga esperada, depois patamar | Atende aos objetivos sob carga normal e de pico? | Violar objetivos de serviço no uso previsto |
| Estresse | Rampa além do pico, ou recursos reduzidos | Como o sistema falha e se recupera acima do limite? | Falha catastrófica, perda ou corrupção de dados, defeitos que só aparecem sob alta contenção |
| Pico (spike) | Salto brusco e curto muito acima do normal, repetido | Sobrevive a surtos súbitos e volta ao normal? | Divulgação em massa, reconexão simultânea, retomada após queda |
| Resistência (soak) | Carga esperada por horas ou dias | Há degradação lenta (vazamento de memória, de conexões, de descritores, crescimento de fila, de disco)? | Falha tardia que testes curtos não veem |
| Ponto de ruptura | Rampa lenta até o primeiro objetivo violado | Qual a carga máxima que o sistema suporta dentro dos objetivos? | Não saber a margem de segurança |
| Escalabilidade | Mesma carga com 1, 2, 4... instâncias, ou carga proporcional | O desempenho cresce com os recursos adicionados? Onde deixa de crescer? | Escalar custa dinheiro e não adianta |
| Capacidade | Série de testes de ruptura sob modelos de crescimento | Quantos recursos a demanda futura exige? | Planejamento de capacidade (ver abaixo) |

Resistência é, na literatura dominante, um subconjunto do teste de carga (carga esperada por tempo prolongado) e pico é um subconjunto do estresse (cargas que repetidamente passam do previsto por períodos curtos).

### Os dois modelos de geração de carga

- **Modelo fechado.** Há uma população fixa de N usuários virtuais. Cada um envia um pedido, espera a resposta, pensa (tempo de reflexão) e envia o próximo. Uma chegada só é disparada por uma conclusão. A carga é *autolimitada*: se o sistema fica lento, os usuários virtuais ficam bloqueados esperando e a taxa de pedidos cai.
- **Modelo aberto.** Os pedidos chegam por um processo independente das respostas (por exemplo, a uma taxa média de X por segundo, com chegadas aleatórias). Não há teto de pedidos em andamento: se o sistema fica lento, a fila cresce sem limite.
- **Modelo parcialmente aberto.** Sessões chegam por processo aberto; dentro da sessão, o usuário faz um pedido, pensa e, com probabilidade p, faz outro; com probabilidade 1−p, sai. Descreve melhor a maioria dos sistemas voltados a pessoas.

Por que importa: para a mesma carga média e a mesma demanda de serviço, o tempo de resposta médio num sistema aberto pode ser ordens de grandeza maior que num fechado, e a convergência do fechado para o aberto quando N cresce é lenta na prática. O modelo fechado *esconde* a saturação porque o próprio gerador se contém. O gerador não é um detalhe de ferramenta: é uma hipótese sobre quem gera a carga.

### Omissão coordenada

Defeito do gerador de carga (não do sistema testado). Um gerador que, em cada fio de execução, espera a resposta antes de enviar o próximo pedido deixa de enviar exatamente os pedidos que teriam sido lentos. Quando uma resposta demora, o gerador também *omite as observações* que deveria ter feito durante a espera. Os dados registrados perdem as medições ruins e mantêm as boas, e os percentis ficam artificialmente baixos, às vezes por ordens de grandeza. Exemplo clássico: um pedido a cada 1 ms, com 10 pedidos que demoraram ~536 ms cada; cada parada deveria ter produzido cerca de 535 observações lentas adicionais, ~5.350 observações ausentes, e o percentil 99,99 passa de "bom" para pelo menos ~582 ms.

A correção é medir cada latência **a partir do instante em que o pedido deveria ter sido enviado** (horário previsto pelo cronograma), não do instante em que foi realmente enviado. Isso exige um gerador de **cronograma aberto**: os horários de envio são fixados antes e não dependem das respostas.

Percentis, latência de cauda e o conceito de medir latência corretamente estão em [escalabilidade-e-performance](../escalabilidade-e-performance/). Aqui interessa a consequência para o gerador de carga.

### Modelo de carga (workload model)

Descrição de *quem* faz *o quê*, *com que frequência*, *com que dados*, *com que ritmo* e *em que volume*. Componentes:

- **Cenários-chave:** os fluxos de uso que importam (mais frequentes, mais caros, críticos para o negócio, contratuais).
- **Mistura:** percentual de cada cenário no total.
- **Perfil de sessão:** caminhos de navegação, duração, tempo de reflexão, abandono, proporção de usuários novos e recorrentes.
- **Volume-alvo:** taxa de chegada de sessões (ou de pedidos) por unidade de tempo, em média e no pico, e como o pico se forma e quanto dura.
- **Dados:** volume e variedade dos dados de entrada e do conjunto residente.
- **Carga de fundo:** processos em lote, integrações e usuários não humanos que competem pelos mesmos recursos.

"Usuários simultâneos" é uma medida enganosa para sistemas sem estado: o servidor vê atividades concorrentes, não usuários. Especifique volume como **sessões por unidade de tempo** (e duração de sessão), ou **pedidos por segundo**, e derive a concorrência (lei de Little: concorrência = taxa × tempo de permanência).

### Critério de aprovação

Condição objetiva e escrita antes do teste que decide aprovado ou reprovado. Três famílias, nas palavras do guia dominante: tempo de resposta (preocupação do usuário), vazão (preocupação do negócio) e uso de recursos (preocupação do sistema). Distinção operacional:

- **Requisito:** não negociável (contrato, acordo de nível de serviço, necessidade fixa). Se não atrasaria o lançamento, não é requisito.
- **Meta:** desejável, negociável (3,3 s contra meta de 3 s provavelmente é aceito).

## Regras

### Objetivo e escolha do teste

1. **DEVE** declarar a pergunta do teste e o critério de aprovação antes de gerar carga. Porque: sem hipótese e critério, qualquer resultado é interpretável a favor de quem o lê.
2. **DEVE** escolher o tipo pelo risco que se quer reduzir (ver tabela de Decisões), não pelo nome da ferramenta ou pelo hábito. Porque: cada tipo responde a uma pergunta diferente e o resultado de um não substitui o de outro.
3. **DEVE** separar teste de validação (carga) de teste de descoberta (estresse, ruptura). Porque: validar exige carga realista; descobrir exige carga que ultrapasse o limite.
4. **DEVERIA** repetir testes de carga quando muda o que afeta desempenho (código, configuração, volume de dados, topologia, mix de uso). Porque: um resultado vale para a versão e para a configuração em que foi medido.

### Modelo de carga

5. **DEVE** derivar o modelo de carga de dados observados (registros de acesso, rastros, métricas de produção) sempre que existirem; sem eles, usar estimativa de negócio e registrar como suposição. Porque: o modelo imaginado costuma ter o mix, o ritmo e a distribuição de dados errados.
6. **DEVE** modelar sessões e taxa de chegada, não "N usuários simultâneos". Porque: a concorrência real é consequência da taxa e do tempo de permanência, e a contagem de usuários simultâneos é ambígua.
7. **DEVE** limitar os cenários por heurística explícita (contratuais, mais frequentes, críticos, mais caros, de preocupação técnica ou de partes interessadas) e revisar a lista com a equipe e com quem opera o sistema. Porque: simular tudo é inviável e quem não está na sala conhece efeitos colaterais que o testador ignora.
8. **DEVE** incluir variabilidade de uso: dados diferentes por usuário virtual, caminhos alternativos, entradas inválidas, usuários novos e recorrentes, abandono. Porque: usuários idênticos que repetem o mesmo caminho acertam o cache e escondem contenção que o uso real exporia.
9. **DEVE** cobrir variação no tempo (hora, dia da semana, fechamento de mês, campanha) quando o uso varia com ela. Porque: o pico relevante é o do calendário de negócio, não o do dia comum.
10. **DEVERIA** rodar pelo menos três modelos por carga-alvo: uso esperado, melhor caso e pior caso (mix inclinado para operações caras). Porque: o modelo é uma estimativa; a diferença entre os três dá um intervalo de confiança grosseiro e um fator de segurança.
11. **DEVERIA** incluir cargas de fundo (lotes, integrações, tarefas periódicas) quando elas existem em produção. Porque: competem pelos mesmos recursos e sua ausência subestima a utilização.
12. **DEVERIA** começar a testar com um modelo utilizável e refiná-lo incrementalmente. Porque: esperar o modelo perfeito atrasa o aprendizado, e o modelo só melhora com resultados e dados reais.
13. **EVITAR** alterar o modelo porque ele é difícil de implementar na ferramenta; se não for possível implementá-lo como projetado, registrar o que foi de fato implementado. Porque: o resultado só vale para o modelo realmente executado.

### Gerador de carga

14. **DEVE** usar gerador de modelo aberto (ou parcialmente aberto) quando a carga vem de uma população grande e independente, tal como tráfego público, chamadas entre serviços e eventos de filas externas; usar fechado apenas quando a população é realmente finita e limitada (poucos usuários que esperam a resposta, como operadores internos, ou clientes com limite de requisições em andamento). Porque: o gerador fechado se autolimita quando o sistema degrada e subestima tempos de resposta.
15. **DEVE** medir latência a partir do instante previsto no cronograma de envio, ou usar gerador que corrija a omissão coordenada, e reportar a latência assim medida. Porque: sem isso, os percentis do teste ficam otimistas exatamente nas paradas que importam.
16. **DEVE** descobrir se a ferramenta é aberta ou fechada, e como mede latência, antes de confiar nela; a documentação frequentemente não diz. Porque: a escolha do modelo costuma ser ditada pela ferramenta disponível, não por decisão consciente.
17. **DEVE** monitorar o próprio gerador (processador, memória, rede, filas internas, atraso entre o horário previsto e o real de envio) e manter folga ampla. Porque: gerador saturado vira o gargalo e produz medidas do gerador, não do sistema.
18. **DEVERIA** usar mais de uma máquina geradora, com relógios sincronizados, quando a carga-alvo se aproxima da capacidade de um gerador. Porque: um gerador único limita taxa e distorce o cronograma.
19. **DEVERIA** definir limite de espera por pedido (timeout) coerente com o usuário real e contar timeouts como falhas na taxa de erro, não descartá-los das latências. Porque: descartar o pedido que estourou o tempo é outra forma de omitir a pior observação.
20. **EVITAR** o tempo de reflexão como parâmetro principal de calibração em sistemas parcialmente abertos. Porque: ele afeta pouco o tempo de resposta médio; o que dimensiona a carga é a taxa de chegada de sessões e a quantidade de pedidos por sessão.

### Critérios de aprovação

21. **DEVE** expressar critérios como limite numérico sobre uma métrica, uma carga e um percentil ou taxa, ligados aos objetivos de serviço (por exemplo, "p95 do pedido X abaixo de T sob carga C, taxa de erro abaixo de E, utilização de processador abaixo de U"). Porque: critérios vagos ("rápido", "média de 3 s") não são testáveis.
22. **DEVE** usar percentis para tempo de resposta e jamais a média isolada. Porque: a média esconde a cauda, que é o que os usuários sentem.
23. **DEVE** incluir correção funcional no critério (transações concluídas, dados gravados, contagens conferidas), não só latência. Porque: sob estresse o sistema pode devolver rápido respostas erradas ou vazias.
24. **DEVE** definir o estado do sistema ao qual o critério se aplica (carga, tamanho dos dados, estado do cache, instâncias). Porque: requisito sem condição é ambíguo e não repetível.
25. **DEVERIA** ancorar metas comparativas ("não mais lento que a versão anterior") numa linha de base medida nas mesmas condições. Porque: comparação sem baseline é opinião.
26. **DEVERIA** marcar cada caso como aprovado, reprovado ou inconclusivo (carga não atingida, ambiente fora do projetado, gerador saturado). Porque: "inconclusivo" evita aprovar o que não foi realmente testado.
27. **EVITAR** critérios derivados do ambiente de teste ("fica abaixo de 70% de processador") sem ligá-los ao objetivo de serviço. Porque: utilização é indicador de risco, o objetivo é o que o usuário e o negócio exigem.

### Ambiente, dados e aquecimento

28. **DEVE** documentar as diferenças entre o ambiente de teste e produção (hardware, topologia, versões, configuração, volume de dados, rede, dependências simuladas) e interpretar os resultados à luz delas. Porque: extrapolar sem conhecer as diferenças dá falsa confiança.
29. **DEVE** usar conjunto de dados com volume, distribuição e cardinalidade parecidos com produção (ver [dados de teste](./13-dados-de-teste.md)). Porque: planos de consulta, caches, índices e contenção dependem do tamanho e da distribuição dos dados.
30. **DEVE** isolar o ambiente de carga de outros usos e garantir que o que não é o alvo do teste (dependências externas) seja substituído por simulações com comportamento de latência e falha realista (ver [isolamento e dependências externas](./14-isolamento-hermeticidade-e-dependencias-externas.md)). Porque: carga que atinge sistemas de terceiros causa dano e variância descontrolada, e simulações instantâneas escondem gargalos de espera.
31. **DEVE** aquecer o sistema (caches, conexões, compilação sob demanda, pools) antes de medir, ou analisar separadamente o início frio e o regime estacionário. Porque: os primeiros minutos medem o aquecimento, não o desempenho estável.
32. **DEVE** repor o estado inicial entre execuções comparáveis (dados, caches, filas) quando a comparação depende dele. Porque: execuções que herdam o estado das anteriores não são comparáveis.
33. **DEVERIA** instrumentar o sistema alvo (utilização e saturação de cada recurso, filas, pools, erros, métricas de aplicação e de negócio) com mínima interferência. Porque: sem isso o teste mostra *que* houve lentidão, mas não *onde*.
34. **DEVERIA** executar a fumaça de desempenho (carga mínima) antes do teste formal. Porque: valida script, coleta de métricas e ambiente a baixo custo.

### Execução

35. **DEVE** subir a carga em rampa, com patamares de estabilização, e medir apenas o patamar de regime estacionário contra o critério. Porque: durante a rampa o sistema não está em regime e o resultado não é comparável.
36. **DEVERIA** continuar subindo além do alvo, até o primeiro limite violado, em teste separado ou no fim do teste de carga. Porque: saber onde o sistema cruza os limites vale tanto quanto o valor das métricas na carga-alvo.
37. **DEVE** registrar o que foi executado de fato: versão, configuração, modelo, carga atingida, horários e anomalias. Porque: resultado sem contexto não pode ser reproduzido nem auditado.
38. **DEVERIA** executar o teste de resistência com duração suficiente para cobrir ciclos do sistema (coleta de lixo, expurgo, rotação de logs, trabalhos periódicos) e acompanhar tendências, não só valores finais. Porque: a degradação lenta aparece como inclinação, não como valor absoluto.
39. **DEVERIA** repetir execuções para estimar variância antes de afirmar que uma diferença é real. Porque: uma execução única não distingue regressão de ruído.

### Estresse e pico

40. **DEVE** definir, em estresse, qual comportamento sob sobrecarga é aceitável (rejeitar com erro explícito, degradar de forma controlada, nunca corromper ou perder dados) e verificar a integridade dos dados após o teste. Porque: o sistema não precisa processar a sobrecarga, precisa falhar de forma aceitável.
41. **DEVE** verificar a recuperação: depois de retirar a sobrecarga, o desempenho e a utilização voltam ao normal sem intervenção. Porque: filas, conexões e memória que não se liberam transformam um pico em indisponibilidade prolongada.
42. **DEVERIA** variar a forma do estresse (mais chegadas, menos tempo de reflexão, mais dados, recursos reduzidos, dependência lenta ou indisponível, mix inclinado para o cenário mais caro) e não só "mais do mesmo". Porque: cada forma expõe um modo de falha diferente.
43. **DEVERIA** gerar picos com salto brusco (todos reconectando no mesmo instante, retomada após queda) além da rampa. Porque: o comportamento de admissão e de filas diante de um degrau difere do da rampa.
44. **DEVERIA** usar o gráfico de saturação (vazão e latência contra carga oferecida) para localizar o joelho. Porque: o ponto de ruptura é o joelho da curva, não o primeiro erro.
45. **EVITAR** estresse contra ambiente compartilhado ou ligado a dependências reais. Porque: pode causar falhas e interrupções fora do escopo do teste. Experimentos de falha deliberada em produção pertencem a [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/).

### Produção

46. **DEVE** tratar teste de carga em produção como operação de risco, com hipótese definida, forma de medir, **parada de emergência** testada, janela e comunicação a quem opera e a quem é afetado. Porque: a carga sintética soma-se ao tráfego real e pode derrubar o serviço.
47. **DEVE** marcar o tráfego sintético em todas as camadas (cabeçalho do pedido, atributo no rastro, campo no registro) e excluí-lo dos indicadores de experiência do usuário e dos objetivos de serviço. Porque: o tráfego sintético infla a conformidade ou distorce métricas de negócio.
48. **DEVE** garantir que dados e efeitos colaterais do teste sejam isolados (contas de teste, pedidos marcados, integrações externas simuladas ou em modo de teste, e-mails e cobranças desativados) e removíveis. Porque: pedidos, mensagens e cobranças reais gerados por teste são incidente.
49. **DEVE** vigiar os indicadores do usuário real (erro e latência) e abortar automaticamente quando ultrapassarem um limite, e proteger o tráfego real com prioridade quando houver mecanismo para isso. Porque: o objetivo é proteger os usuários, não terminar o teste.
50. **DEVERIA** verificar a margem de erro disponível antes de começar e medir a folga fora do pico e no pico. Porque: carga segura fora do pico pode derrubar o serviço quando soma-se ao tráfego real do pico.
51. **DEVERIA** subir a carga em degraus pequenos a partir da folga conhecida, parando em cada degrau para avaliar. Porque: reduz o raio de dano e acha o limite sem ultrapassá-lo.
52. **DEVERIA** reservar a produção para o que o ambiente de teste não consegue reproduzir (escala, dados reais, topologia real) e usar ambiente de teste para o resto. Porque: produção é o ambiente mais caro e arriscado para errar. Visão geral da prática em [testes em produção](./22-testes-em-producao.md).

### Análise e relatório

53. **DEVE** analisar a latência e as métricas de recurso correlacionadas no tempo, com a carga oferecida no mesmo eixo. Porque: sem ver a carga, não se distingue gargalo de artefato do gerador.
54. **DEVE** procurar o gargalo por método (por recurso: utilização, saturação e erros; por camada, descendo do nível mais alto ao detalhe) e não por tentativa e erro. Porque: alterar parâmetros ao acaso e medir de novo é lento e ensina pouco.
55. **DEVE** confirmar que o gerador, a rede de teste e a coleta de métricas não foram o limite antes de atribuir o resultado ao sistema. Porque: gerador saturado e rede do laboratório fabricam gargalos.
56. **DEVE** reportar resultados com o contexto (modelo, carga, ambiente, diferenças para produção, limitações) e a conclusão contra os critérios (aprovado, reprovado, inconclusivo). Porque: número solto é reutilizado fora de contexto.
57. **DEVERIA** mudar uma variável por vez e repetir o teste para confirmar que a correção resolveu o gargalo e não só o moveu. Porque: o gargalo seguinte aparece assim que o primeiro some.
58. **DEVERIA** arquivar resultados, modelos e linha de base para comparação ao longo do tempo. Porque: tendência entre versões é a informação de maior valor de longo prazo.

### Periodicidade e automação

59. **DEVERIA** automatizar uma versão reduzida e determinística do teste de carga (poucos cenários críticos, carga moderada) no pipeline de entrega, com critérios objetivos que bloqueiam a promoção, e executar a versão completa em cadência (por versão, por período) e antes de eventos de pico. Porque: carga completa é cara e lenta; a reduzida pega regressões grosseiras cedo.
60. **DEVERIA** executar o teste automatizado em ambiente estável e dedicado e tratar flutuação como defeito do teste, não repetir até passar (ver [testes flaky](./19-testes-flaky.md) e [suíte em escala](./20-suite-de-testes-em-escala.md)). Porque: ambiente ruidoso gera falso positivo e a equipe passa a ignorar o resultado.
61. **DEVERIA** repetir o teste completo antes de eventos previsíveis (campanhas, sazonalidade, migrações). Porque: o risco se concentra em períodos conhecidos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A pergunta é "atende ao uso previsto?" | Teste de carga com modelo realista, critérios numéricos e patamar estável | Se a pergunta é outra, escolha uma linha abaixo |
| A pergunta é "como falha acima do limite?" | Teste de estresse com integridade de dados e verificação de recuperação | Se só importa a carga máxima aceitável, teste de ponto de ruptura |
| O risco é surto súbito (divulgação, reconexão em massa) | Teste de pico com salto brusco e verificação da volta ao normal | Rampa não substitui o degrau |
| O risco é degradação lenta (vazamentos, fila, disco) | Teste de resistência com carga esperada por longo tempo e análise de tendência | Teste curto não mostra |
| Quer saber se adicionar recursos adianta | Teste de escalabilidade com recursos variando e carga proporcional | Teste de ruptura repetido para cada configuração |
| Quer prever recursos para demanda futura | Teste de ruptura em ambiente representativo e modelagem de capacidade ([escalabilidade-e-performance](../escalabilidade-e-performance/)) | Não extrapole de um teste de carga em ambiente reduzido sem modelo |
| A carga vem de população grande e independente (público, outros serviços) | Gerador aberto (chegadas independentes das respostas) | Se a população é pequena e limitada, fechado |
| O uso é por sessões de pessoas | Parcialmente aberto: sessões chegam como processo aberto, pedidos por sessão como parâmetro principal | Aberto puro se há quase 1 pedido por sessão |
| Mais de ~1.000 usuários simultâneos, poucos pedidos por sessão | Tratar como aberto | Fechado só se a quantidade de pedidos por sessão passa de ~10 |
| A ferramenta só gera carga fechada e a decisão depende de cauda | Corrigir o cronograma (latência desde o horário previsto) ou trocar de ferramenta | Reportar o resultado como limite inferior otimista, nunca como aprovação |
| Não há dados de uso | Estimar com negócio e entrevistas, registrar como suposição, rodar melhor e pior caso | Se há beta ou lançamento parcial, coletar dados e refazer o modelo |
| O ambiente de teste difere muito de produção | Declarar as diferenças, usar o teste para comparação relativa e achar gargalos | Para números absolutos, testar em ambiente equivalente ou em produção com controles |
| O que se quer só existe em produção (escala, dados reais) | Teste em produção com marcação, limites, aborto automático e janela | Ambiente de teste representativo |
| Já está curto de margem de erro | Corrigir problemas conhecidos antes de procurar novos | Só então testar em produção |
| O teste de carga automatizado oscila | Investigar ambiente, gerador e dados | Não aumentar tolerância sem causa |

> Nota (posição minoritária): parte da literatura trata o teste de carga como determinação da capacidade máxima ("quantos usuários aguenta"); o guia dominante, adotado aqui, separa validação contra critérios (carga) de descoberta de limite (ruptura e estresse). A prática de produção em carga completa também divide opiniões: o adotado aqui é só com controles de segurança; quem rejeita argumenta que o risco supera o ganho e prefere ambiente isolado.

> Nota (posição minoritária): a proposta de incluir tempo de reflexão como fator decisivo na escolha entre aberto e fechado é contestada pelo artigo de referência: o tempo de reflexão afeta a carga, não a escolha do modelo. Muitas ferramentas e guias o tratam como parâmetro central.

## Checklist

**Ao planejar**

- [ ] A pergunta do teste está escrita (qual risco, qual decisão depende do resultado).
- [ ] O tipo de teste foi escolhido pelo risco (carga, estresse, pico, resistência, ruptura, escalabilidade).
- [ ] Critérios de aprovação numéricos e condicionados estão escritos e aprovados antes da execução.
- [ ] Requisitos (inegociáveis) e metas (negociáveis) estão separados.
- [ ] O modelo de carga vem de dados reais ou de suposição declarada; há cenários-chave, mix, perfil de sessão, volume e variação temporal.
- [ ] Há modelos de uso esperado, melhor caso e pior caso.
- [ ] O gerador é aberto ou parcialmente aberto quando a carga é de população grande; sabe-se como mede a latência.
- [ ] A medição parte do horário previsto de envio (ou o gerador corrige a omissão coordenada).
- [ ] O ambiente, o conjunto de dados e a carga de fundo foram definidos; diferenças para produção estão documentadas.
- [ ] Dependências externas estão simuladas com latência e falha realistas.
- [ ] Aquecimento, duração do patamar e rampa estão definidos.
- [ ] Métricas de recurso (utilização, saturação, erros), de aplicação e de negócio estão instrumentadas, também no gerador.
- [ ] Em produção: hipótese, parada de emergência testada, marcação do tráfego sintético, isolamento de efeitos, limite de aborto, janela e comunicação definidos.

**Ao revisar**

- [ ] A carga efetivamente aplicada bate com o modelo projetado (taxa, mix, dados).
- [ ] O gerador ficou com folga e o atraso entre horário previsto e real de envio foi pequeno.
- [ ] Os tempos de resposta de pedidos lentos e expirados estão nos dados (sem omissão coordenada).
- [ ] O resultado do patamar estacionário foi separado da rampa e do aquecimento.
- [ ] O critério foi aplicado com percentis e taxa de erro, não só média.
- [ ] Houve verificação funcional (dados gravados, contagens conferidas) além da latência.
- [ ] A conclusão (aprovado, reprovado, inconclusivo) é coerente com os critérios e cita limitações.
- [ ] O gargalo foi localizado por método e a correção foi confirmada com novo teste.
- [ ] Em estresse: integridade dos dados e recuperação foram verificadas.
- [ ] Resultados, modelo e versão foram arquivados para comparação futura.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Latências excelentes com carga alta, mas usuários reais reclamam | Suspeitar de omissão coordenada e de gerador fechado; medir desde o horário previsto e usar chegadas independentes |
| Vazão do teste cai quando o sistema fica lento | O gerador é fechado e se autolimita; usar gerador aberto ou parcialmente aberto |
| "O sistema aguenta 5.000 usuários" sem taxa, mix ou duração | Reescrever como sessões por unidade de tempo, mix de cenários e critérios por percentil |
| Teste aprovado com um único usuário virtual repetindo o mesmo caminho e os mesmos dados | Dados e caminhos variados; cache e contenção reais |
| Só a média é reportada | Percentis (p95, p99, máximo) e taxa de erro |
| Tempo de resposta bom, mas pedidos falham ou retornam vazio | Incluir verificação funcional no critério |
| Ambiente de teste muito menor que produção e resultado extrapolado linearmente | Declarar diferenças; usar comparação relativa; confirmar com teste em ambiente equivalente ou em produção controlada |
| Conjunto de dados minúsculo no teste | Volume e distribuição parecidos com produção |
| Medir os primeiros minutos como se fossem regime estacionário | Aquecer antes de medir; reportar frio e regime separados |
| Gerador com processador alto ou atraso crescente entre horário previsto e real | Mais geradores, menos complexidade por pedido; invalidar a execução se não corrigido |
| Dependências externas simuladas com resposta instantânea | Simular latência e falhas; testar com contrato de tempo realista |
| Um único teste longo mistura carga, estresse e resistência | Testes separados, cada um com sua pergunta e critério |
| "Passou" depois de repetir três vezes até dar verde | Tratar oscilação como defeito do teste ou do ambiente; reportar variância |
| Critério ajustado depois de ver o resultado | Critérios aprovados antes; mudança só com registro e justificativa |
| Teste de carga em produção sem marcação do tráfego sintético | Marcar em todas as camadas e excluir dos indicadores de usuário |
| Teste em produção sem parada de emergência testada | Definir e ensaiar a parada antes; aborto automático por indicadores do usuário real |
| Ajustar parâmetros ao acaso e medir de novo | Método: localizar o gargalo por recurso e por camada, uma variável por vez |
| Atribuir a lentidão a componente de outra equipe sem evidência | Evidência por métrica de saturação e de erro daquele componente |
| Procurar o problema só onde há métrica fácil de ler | Instrumentar recursos e filas relevantes mesmo que exijam trabalho |
| Teste de carga feito uma vez antes do lançamento e nunca repetido | Versão reduzida automatizada e completa em cadência e antes de eventos de pico |
| Concluir "escala linearmente" de dois pontos | Medir mais pontos e procurar o joelho da curva |

## Exemplo agnóstico

Descrição de um teste de carga parcialmente aberto com critérios objetivos, em pseudocódigo neutro.

```text
TESTE "checkout sob carga de pico"
  tipo:            carga (validação)
  pergunta:        o fluxo de compra cumpre o objetivo de serviço no pico previsto?
  ambiente:        réplica de produção em escala 1:1 do serviço; dados com volume e
                   distribuição de produção; dependência de pagamento simulada com
                   latência p50=300ms, p99=1500ms e 1% de falhas
  modelo:
    chegada_de_sessões:   processo aleatório, taxa = 40 sessões/s no pico (derivada de registros
                          de acesso: percentil 99 da taxa por minuto nos últimos 90 dias, + 30%)
    sessão:               [navegar (50%), buscar (30%), comprar (15%), consultar pedido (5%)]
                          pedidos por sessão ~ distribuição observada (média 4,2)
                          reflexão entre pedidos ~ distribuição observada
                          15% das sessões abandonam no meio
    dados:                contas, produtos e termos de busca gerados com a distribuição de produção; se vierem de cópia sanitizada,
                          valem as regras de dado pessoal (tópico 13)
    carga_de_fundo:       lote de reconciliação de pedidos rodando como em produção
    variantes:            esperado; melhor caso (compra 5%); pior caso (compra 30%)

  gerador:
    cronograma:           horários de envio gerados ANTES; independentes das respostas
    latência medida:      resposta_recebida - horário_previsto_de_envio
    timeout por pedido:   10s; expirado conta como erro E entra nas latências
    guarda:               atraso(horário_real - horário_previsto) p99 < 5ms; senão a execução é invalidada
                          utilização do gerador < 50%

  execução:
    1. fumaça: 2 sessões/s por 3 min; validar scripts, coleta e marcação de métricas
    2. rampa: 0 → 40 sessões/s em 15 min, com patamares de 3 min a 10, 20, 30, 40
    3. patamar estacionário: 40 sessões/s por 30 min  (medição só aqui; descartar os 10 primeiros minutos)
    4. continuar: +10% a cada 3 min até violar um critério (ponto de ruptura), registrar a carga
    5. recuperação: voltar a 10 sessões/s por 10 min; verificar retorno ao normal

  critérios (sobre o patamar estacionário):
    comprar:     p95 < 1200ms, p99 < 2500ms
    buscar:      p95 <  400ms, p99 <  900ms
    erros:       < 0,5% dos pedidos (inclui timeouts e respostas semanticamente erradas)
    integridade: pedidos concluídos == registros de pedido gravados; nenhum duplicado
    recursos:    nenhum recurso do serviço com utilização > 80% sustentada ou fila crescente
    veredito:    APROVADO se todos; REPROVADO se algum falhar; INCONCLUSIVO se gerador
                 inválido, carga efetiva < 95% do alvo ou ambiente fora do projetado

  relatório:
    carga oferecida x vazão x latência (p50/p95/p99) no mesmo eixo de tempo
    utilização e saturação por recurso; filas; erros por tipo
    carga do ponto de ruptura e qual recurso saturou primeiro
    diferenças entre ambiente de teste e produção; versão testada; modelo usado

FUNÇÃO medir_latência(pedido):
  // correto: desde o horário previsto, mesmo se o gerador atrasou o envio
  retornar pedido.resposta_recebida - pedido.horário_previsto

  // incorreto (omissão coordenada): desde o envio real
  // retornar pedido.resposta_recebida - pedido.envio_real
```

## Referências

**Livros**

- J.D. Meier, Carlos Farre, Prashant Bansode, Scott Barber, Dennis Rea, *Performance Testing Guidance for Web Applications* (Microsoft patterns & practices, 2007), introdução — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924376(v=pandp.10) — embasa: atividades do processo de teste de desempenho, divisão entre ambiente, critérios, modelo, execução e análise.
- Idem, cap. 2 (Types of Performance Testing) — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924357(v=pandp.10) — embasa: tipos de teste (desempenho, carga, estresse, capacidade, resistência, pico, fumaça), pergunta e limitações de cada.
- Idem, cap. 10 (Quantifying End-User Response Time Goals) — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924365(v=pandp.10) — embasa: diferença entre requisito e meta, quantificação testável, ambiguidade de "média" e "usuários simultâneos".
- Idem, cap. 12 (Modeling Application Usage) — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924367(v=pandp.10) — embasa: modelo de carga, cenários-chave, sessões em vez de usuários simultâneos, três modelos de uso, variação temporal.
- Idem, cap. 17 (Load-Testing Web Applications) — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924372(v=pandp.10) — embasa: rampa em degraus, continuar além do alvo, folga do gerador, análise de tendência.
- Idem, cap. 18 (Stress-Testing Web Applications) — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/bb924374(v=pandp.10) — embasa: objetivos de estresse, anti-perfil, casos com aprovado, reprovado ou inconclusivo, sintomas de estresse.
- Betsy Beyer et al. (eds.), *Site Reliability Engineering*, cap. "Testing for Reliability" — https://sre.google/sre-book/testing-reliability/ — embasa: teste de estresse para achar limites e falha catastrófica, testes de desempenho ao longo do ciclo de vida, produção não hermética.
- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, cap. 2 (Methodology) e cap. 12 (Benchmarking) — https://www.brendangregg.com/sysperfbook.html — embasa: existência e escopo dos capítulos de metodologia e de benchmarking (só o índice da página do livro foi aberto; o conteúdo dos capítulos não foi lido, e o que se usa do assunto vem da página de metodologia abaixo).

**Artigos/papers**

- Bianca Schroeder, Adam Wierman, Mor Harchol-Balter, *Open Versus Closed: A Cautionary Tale*, NSDI 2006 — https://www.usenix.org/legacy/event/nsdi06/tech/full_papers/schroeder/schroeder.pdf — embasa: definição dos modelos fechado, aberto e parcialmente aberto, diferença de tempo de resposta, guia para escolha (mais de ~1.000 usuários simultâneos sugere aberto, mais de ~10 pedidos por sessão sugere fechado, tempo de reflexão irrelevante para a escolha).

**Blogs**

- Gil Tene, mensagem "Coordinated Omission" no grupo Mechanical Sympathy — https://groups.google.com/g/mechanical-sympathy/c/icNZJejUHfE/m/BfDekfBEs_sJ — embasa: definição e exemplo numérico de omissão coordenada e correção pelo intervalo esperado (a palestra *How NOT to Measure Latency* não foi aberta; só trechos de resultados de busca).
- Brendan Gregg, página de metodologias de desempenho — https://www.brendangregg.com/methodology.html — embasa: caracterização de carga, método USE, análise descendente, antimetodologias (iluminação de poste, mudança aleatória, culpar outro).
- Honeycomb, "Load testing with fidelity" — https://www.honeycomb.io/blog/load-testing-with-fidelity — embasa: teste de carga em produção com hipótese, parada de emergência, marcação do tráfego sintético, exclusão dos indicadores de usuário, medir folga fora do pico e no pico, comunicação.

**Sites/guias de referência**

- Brendan Gregg, brendangregg.com (metodologia e livro) — https://www.brendangregg.com/methodology.html — embasa: método de análise de gargalos (mesma página acima).
- Site Reliability Engineering, Google — https://sre.google/sre-book/testing-reliability/ — embasa: classificação de testes de produção e estresse (mesma página acima).
