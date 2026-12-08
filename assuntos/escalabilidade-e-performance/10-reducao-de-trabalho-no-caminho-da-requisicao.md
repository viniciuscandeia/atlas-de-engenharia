---
assunto: "escalabilidade-e-performance"
topico: "reducao-de-trabalho-no-caminho-da-requisicao"
resumo: "Padrões que tornam uma operação rápida fazendo menos trabalho na hora do pedido: pré-computar, adiar, responder antes de concluir, carregar sob demanda, aproximar, filtrar trabalho inútil, deduplicar, otimizar o caso comum e impor teto de trabalho por requisição."
quando_ler: "ao projetar ou revisar um endpoint lento ou caro, ao decidir entre calcular na escrita ou na leitura, ao dimensionar o que uma única requisição pode custar, ou ao escolher entre resposta exata, aproximada ou parcial"
relacionados: [escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/07-orcamento-de-latencia, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, banco-de-dados/06-desnormalizacao-consciente, banco-de-dados/11-acesso-a-dados-pela-aplicacao, mensageria-e-processamento-assincrono, arquitetura-e-estilos, resiliencia-e-tolerancia-a-falhas, apis-e-contratos]
---
# Redução de trabalho no caminho da requisição

## Conceitos

**Caminho da requisição** é a sequência de passos que o chamador espera concluir antes de receber a resposta. Latência e consumo de recursos por requisição são a soma do trabalho feito nesse caminho. A forma mais barata de acelerar é não fazer o trabalho ali. Para cada unidade de trabalho existem cinco destinos possíveis:

| Destino | Significado | Técnica típica |
|---|---|---|
| Antes do pedido | Resultado calculado antecipadamente e guardado | Pré-computação, materialização, cálculo na escrita |
| Depois do pedido | Trabalho executado fora do caminho síncrono | Resposta antecipada com conclusão posterior |
| Só se necessário | Trabalho executado apenas quando o dado é de fato usado | Carregamento sob demanda, busca limitada, projeção mínima |
| Uma vez só | Trabalho compartilhado por vários pedidos idênticos | Coalescência, deduplicação de execuções em andamento |
| Nunca | Trabalho cujo resultado seria descartado ou é dispensável | Filtro probabilístico, resultado aproximado, rejeição antecipada, teto de trabalho |

**Princípio central.** A operação tem um custo total. Mover trabalho não o elimina: troca latência do usuário por custo em outro lugar (armazenamento, escrita, complexidade, defasagem do dado). Cada técnica deste tópico compra latência de leitura com algum desses outros custos. A decisão correta depende da razão entre leituras e escritas, da tolerância a dado desatualizado e da distribuição de acesso.

**Calcular na escrita ou na leitura.** Calcular na leitura (sob demanda) paga o custo a cada pedido e entrega o dado sempre atual. Calcular na escrita (pré-computar) paga o custo uma vez por mudança, deixa a leitura quase gratuita e aceita um intervalo de defasagem. O ponto de equilíbrio é aproximadamente: custo de calcular × taxa de leituras vs custo de manter × taxa de escritas. Quando um mesmo resultado é lido muito mais vezes do que o dado que o origina muda, pré-computar vence. Em um problema de linha do tempo de rede social, por exemplo, a taxa de publicações é ordens de grandeza menor que a de leituras de linhas do tempo, o que favorece pré-montar a linha do tempo de cada leitor no momento da publicação. Em contrapartida, uma conta com audiência enorme torna a escrita cara demais, e o desenho usual vira híbrido: pré-computar para o caso comum e calcular na leitura para o caso extremo.

**Caminho rápido para o caso comum.** Sistemas reais têm um caso frequente e um caso raro. O caso comum deve ser rápido; o caso raro precisa apenas progredir corretamente. Isso orienta onde investir esforço de otimização (ver [04](./04-metodologias-de-analise-de-desempenho.md) para localizar o caso comum por medição) e justifica estruturas que respondem rápido à maioria dos pedidos e delegam o resto a um caminho mais lento.

**Estruturas probabilísticas.** Trocam exatidão por espaço e tempo, com erro de natureza conhecida. Um filtro de pertinência (filtro de Bloom) responde "definitivamente ausente" ou "possivelmente presente": nunca erra para ausente, pode errar para presente. Serve para evitar um acesso caro quando a resposta mais provável é "não existe". Um sketch de contagem de frequência (count-min) estima quantas vezes algo ocorreu usando espaço sublinear, com erro apenas para cima. Ambos são úteis quando o erro unilateral é aceitável e verificável por um teste secundário.

**Estruturas probabilísticas: o que cada uma responde e como erra.** Cada estrutura troca exatidão por memória limitada e tem direção de erro conhecida. Declarar a taxa e a direção do erro é parte do contrato (regra 41).

- *Filtro de pertinência* (filtro de Bloom): "o item está no conjunto?". Nunca há falso negativo; há falsos positivos numa taxa escolhida no dimensionamento. A taxa cresce se o filtro passa da capacidade prevista, e o filtro simples não suporta remoção (variantes suportam). Uma estimativa de guia: cerca de 9,6 bits por item para 1% de falsos positivos.
- *Estimador de cardinalidade* (HyperLogLog): "quantos itens distintos?". Usa memória fixa (uma tabela de m registradores), com erro padrão relativo de aproximadamente 1,04/√m, para cima ou para baixo. Não lista nem recupera os itens.
- *Sketch de frequência* (count-min): "quantas vezes este item ocorreu?". Só superestima (colisões somam contagem); o erro é limitado a uma fração ε do total de eventos, com probabilidade 1 − δ. Contagens baixas ficam abaixo do ruído e devem ser descartadas; só serve para itens frequentes.
- *Itens mais frequentes* (top-K, heavy hitters): "quais são os K mais frequentes?". Combina um sketch com uma estrutura ordenada pequena de K itens. Aproximado: pode errar a ordem e a pertinência perto do corte.
- *Ranking exato* (placar): quando K é pequeno, o conjunto de itens é conhecido e a ordem exata importa, use uma estrutura ordenada exata (ordenada por pontuação), que custa memória proporcional ao número de itens ranqueados. O sketch só compensa quando a cardinalidade é enorme e a aproximação é aceitável.

**Mesclagem.** Estimadores de cardinalidade e sketches de frequência de mesmo formato e mesmos parâmetros de hash podem ser combinados (união de cardinalidade; soma das tabelas de frequência), o que permite agregar por partição, por réplica e por janela de tempo sem reprocessar os eventos. O resultado mesclado é uma aproximação do conjunto unido, com o mesmo erro, e não a soma das cardinalidades (itens repetidos entre partes contam uma vez).

**Coalescência.** Quando muitas requisições idênticas estão em andamento ao mesmo tempo, executar o trabalho uma vez e entregar o mesmo resultado a todos remove trabalho redundante. É deduplicação de execuções em voo, não cache: o resultado não é retido depois de entregue. O tratamento de rajadas sobre chaves expiradas é do tópico [18](./18-stampede-e-modos-de-falha-de-cache.md).

**Teto de trabalho por requisição.** Uma requisição cujo custo não tem limite superior (devolve todas as linhas, percorre toda a coleção, expande um grafo inteiro) pode consumir recursos suficientes para degradar todas as outras. Limitar o trabalho máximo de cada requisição protege a latência dos demais e torna o dimensionamento previsível.

**Resposta parcial ou "boa o bastante".** Quando um fator de incerteza ou lentidão impede a resposta completa a tempo, devolver o que já se tem, sinalizado como incompleto, pode servir melhor ao usuário do que esperar o mais lento componente. Isso é uma técnica de redução de latência da cauda por abandono de trabalho, distinta de hedging e requisições atadas, que adicionam trabalho (ver [02](./02-latencia-percentis-e-cauda.md)).

**Fronteiras deste tópico.**

- Filas, jobs em background e agendamento como mecanismo: ver [../mensageria-e-processamento-assincrono/](../mensageria-e-processamento-assincrono/).
- CQRS e modelos de leitura como estilo arquitetural: ver [../arquitetura-e-estilos/](../arquitetura-e-estilos/).
- Views materializadas, desnormalização e paginação dentro do banco: ver [../banco-de-dados/06-desnormalizacao-consciente.md](../banco-de-dados/06-desnormalizacao-consciente.md) e [../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md).
- Cache em todas as formas: ver [15](./15-fundamentos-e-camadas-de-cache.md), [16](./16-padroes-de-leitura-e-escrita-em-cache.md), [17](./17-invalidacao-e-consistencia-de-cache.md).
- Degradação graciosa sob falha: ver [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/).

## Regras

### Triagem do trabalho

1. **DEVE** classificar cada passo do caminho da requisição em um dos cinco destinos (antes, depois, só se necessário, uma vez só, nunca) antes de otimizar o passo em si. Porque: eliminar ou mover trabalho rende mais do que acelerá-lo.
2. **DEVE** medir o caso comum e a cauda separadamente e otimizar primeiro o que domina o tempo total acumulado. Porque: acelerar um caminho raro não altera a experiência típica, e o caminho comum é onde o ganho se multiplica. Ver [04](./04-metodologias-de-analise-de-desempenho.md).
3. **DEVE** definir, para cada resultado pré-computado ou adiado, a defasagem máxima aceitável antes de escolher o mecanismo. Porque: a defasagem é a dimensão que decide entre atualização por evento, por agenda ou sob demanda.
4. **EVITAR** otimizar com pré-computação quando a leitura é rara, o resultado raramente é reutilizado ou o dado muda mais rápido do que é lido. Porque: o custo de manter supera o de calcular e a complexidade extra não paga.

### Pré-computação e materialização

5. **DEVE** tratar todo resultado pré-computado como descartável e reconstruível a partir da fonte de verdade, com procedimento de reconstrução testado. Porque: a atualização incremental falha e perde eventos; sem reconstrução, a divergência se acumula sem reparo.
6. **DEVE** publicar uma nova versão do resultado pré-computado de forma atômica (construir, validar, trocar) em vez de sobrescrever no lugar. Porque: leitores devem sempre ver uma versão completa, nunca um estado intermediário.
7. **DEVE** monitorar a idade do resultado pré-computado e alertar quando excede a defasagem aceitável. Porque: se o sinal que dispara a atualização se perde, o resultado fica velho em silêncio.
8. **DEVERIA** preferir atualização incremental (aplicar a diferença) à recomputação completa quando existir uma forma barata de combinar o dado antigo com a mudança. Porque: reduz o custo de manutenção na escrita proporcionalmente ao tamanho da mudança, não ao tamanho do conjunto.
9. **DEVERIA** limitar a escrita multiplicada (fan-out na escrita) por um limiar de audiência e tratar os casos acima do limiar por cálculo na leitura. Porque: o custo de escrita cresce com o número de destinatários e pode atrasar a entrega para todos.
10. **EVITAR** pré-computar para muitas variações de consulta sem medir a taxa de reutilização. Porque: armazenamento e custo de refresh crescem com o número de visões, e visões pouco lidas são só custo.
11. **DEVE** aplicar às cópias pré-computadas o mesmo controle de acesso, retenção e exclusão da fonte. Porque: uma cópia derivada que vaza linhas ou sobrevive à exclusão cria exposição de dados.

### Trabalho fora do caminho síncrono

12. **DEVE** retornar do caminho síncrono apenas o que é necessário para o usuário prosseguir e mover o restante (notificações, indexação, auditoria, recálculos, integrações) para depois. Porque: cada passo desnecessário no caminho soma latência e risco de falha à resposta.
13. **DEVE**, ao aceitar um pedido para conclusão posterior, validar o que for barato antes de aceitar, devolver um reconhecimento de recebimento com um identificador consultável, informar quando consultar de novo e oferecer um estado terminal explícito (sucesso, falha, cancelado). Porque: o chamador precisa distinguir "ainda em andamento" de "perdido" sem adivinhar.
14. **DEVE** tornar o pedido aceito idempotente (chave de idempotência fornecida pelo cliente) e definir expiração do estado e do resultado. Porque: o cliente não distingue resposta perdida de pedido não recebido, e repete; resultados antigos acumulam armazenamento.
15. **DEVE** retirar trabalho pesado do processo que atende requisições para uma camada de execução separada, com concorrência limitada, em vez de apenas movê-lo para outra thread do mesmo processo. Porque: o trabalho adiado ainda consome CPU, memória e rede e continua competindo com as requisições em primeiro plano.
16. **EVITAR** responder "sucesso" antes de o trabalho concluir quando o chamador toma decisões irreversíveis a partir dessa resposta. Porque: a resposta antecipada transfere o risco de falha para depois da confirmação.
17. **EVITAR** adiar trabalho que precisa ser visível na próxima leitura do mesmo usuário sem uma estratégia de leitura do próprio resultado (por exemplo, devolver o estado novo na própria resposta ou ler de um local atualizado de forma síncrona). Porque: o usuário percebe a defasagem como bug.

### Carregamento sob demanda e limitação do volume

18. **DEVE** buscar somente os campos e as linhas necessários à operação, aplicar filtro e agregação onde o dado reside e nunca trazer tudo para filtrar na aplicação. Porque: o excesso de dados movimenta I/O e rede, mantém contenção e é descartado em seguida.
19. **DEVE** exigir paginação, com limite máximo imposto pelo servidor, em toda operação cujo resultado não tem tamanho limitado. Porque: sem limite, o custo por requisição é indefinido e a admissão de carga não tem base.
20. **DEVERIA** carregar sob demanda partes caras e pouco usadas (detalhes expansíveis, relações, mídia) e permitir ao cliente pedir só o que precisa. Porque: poupa trabalho no caso comum em que a parte cara não é usada.
21. **EVITAR** compensar muitas pequenas chamadas por uma única chamada que busca tudo "por garantia". Porque: troca o problema de latência acumulada por excesso de dados; o remédio é buscar o conjunto exato de uma vez.

### Resultados aproximados e parciais

22. **DEVE** só usar resultado aproximado, amostrado ou parcial quando o requisito de negócio tolerar o erro e o erro tiver limite conhecido. Porque: o erro não declarado vira dado incorreto em decisão.
23. **DEVE** sinalizar ao consumidor que o resultado é aproximado ou incompleto (campo explícito, indicador de cobertura, intervalo de erro). Porque: o consumidor precisa decidir se aceita ou pede o cálculo exato.
24. **DEVERIA** oferecer, quando relevante, o caminho exato sob demanda (pedido explícito, mais lento) além do aproximado. Porque: permite refinar sem sobrecarregar o caminho comum.
25. **DEVERIA** responder com resultado parcial após atingir uma fração suficiente de respostas quando a consulta se distribui em muitos componentes e esperar o mais lento fere o prazo. Porque: a chance de um componente específico guardar o melhor resultado é pequena, e a espera pelo mais lento estica a latência para todos.
26. **EVITAR** resultado aproximado em dinheiro, estoque, autorização, conformidade ou qualquer valor que sirva de fonte de verdade. Porque: erro pequeno tem consequência desproporcional e não é corrigível depois.

### Filtros probabilísticos e deduplicação

27. **DEVE** usar filtro de pertinência apenas na direção em que o erro é seguro: "ausente" é definitivo e "presente" é confirmado por um teste autoritativo. Porque: o filtro pode errar para "presente" e jamais para "ausente".
28. **DEVE** dimensionar o filtro pela cardinalidade esperada e pela taxa de falso positivo tolerada, e reconstruí-lo ou renová-lo quando a cardinalidade real ultrapassar a projetada. Porque: um filtro saturado responde "presente" para quase tudo e perde a utilidade.
29. **DEVERIA** aplicar o filtro quando a maior parte dos pedidos é por itens inexistentes e a verificação autoritativa é cara. Porque: o ganho vem de evitar o acesso caro na maioria dos pedidos.
30. **DEVERIA** coalescer requisições idênticas em andamento por chave de trabalho quando o mesmo cálculo caro é pedido simultaneamente por muitos chamadores. Porque: executa uma vez e reaproveita o resultado, protegendo a fonte de dados.
31. **DEVE**, ao coalescer, propagar a falha e o cancelamento de forma coerente (todos os esperando recebem o erro; a saída de um chamador não aborta os demais) e limitar o tempo de espera. Porque: um líder lento ou falho pode prender todos os seguidores.
32. **EVITAR** coalescer quando o resultado depende de identidade, autorização ou parâmetros que a chave de coalescência não inclui. Porque: um chamador receberia o resultado de outro.

### Caminho rápido e trabalho constante

33. **DEVE** manter o caminho do caso comum curto, sem ramificações caras, e tratar o caso raro ou de pior caso em caminho separado que apenas progride. Porque: os requisitos dos dois casos são diferentes e misturá-los degrada o comum.
34. **DEVERIA** avaliar trabalho constante (executar a mesma quantidade de trabalho a cada ciclo, independentemente de carga ou mudança) para dados pequenos e críticos de propagação, como configuração e estado de saúde. Porque: elimina modos de operação, não acumula atraso e se corrige sozinho no ciclo seguinte.
35. **EVITAR** depender de um cache cheio para sustentar a carga que a fonte não aguentaria sem ele. Porque: o sistema passa a ter dois modos estáveis; ao esvaziar o cache, a latência e a carga na fonte sobem e impedem o cache de se repovoar.

### Teto de trabalho por requisição

36. **DEVE** definir, por operação, um limite máximo de linhas, itens, profundidade, tempo e memória, imposto no servidor e não no cliente. Porque: o custo máximo por requisição é a base do dimensionamento e da admissão de carga.
37. **DEVE** propagar o prazo restante da requisição entre componentes e descartar o trabalho cujo prazo já expirou, ao retirar da fila e antes de cada etapa cara. Porque: o trabalho concluído depois de o cliente desistir é desperdício que agrava a sobrecarga.
38. **DEVERIA** rejeitar cedo e barato requisições que excedem o teto, com erro explícito indicando o limite, em vez de executá-las parcialmente. Porque: a rejeição barata protege os demais; a execução parcial consome o recurso sem entregar valor.
39. **DEVERIA** priorizar a continuação de trabalho já iniciado (páginas seguintes, conclusão de operações em andamento) sobre trabalho novo quando houver contenção. Porque: descartar trabalho a meio caminho joga fora o investimento já feito.
40. **EVITAR** excluir as requisições rejeitadas ou abreviadas da medição sem registrá-las à parte. Porque: a latência mediana parece melhor do que a experiência real, e a rejeição indevida passa despercebida.

### Estruturas probabilísticas de contagem e ranking

41. **DEVE** declarar, para cada estrutura probabilística, o erro aceito (taxa de falso positivo, erro padrão, ε e δ) e sua direção (falso positivo, superestimativa, bilateral), junto com o sinal ao consumidor (regra 23). Porque: sem erro declarado o número aproximado vira dado incorreto em decisão.
42. **EVITAR** aproximação em cobrança, cotas que cobram, auditoria ou qualquer contagem sujeita a obrigação legal. Porque: erro pequeno tem consequência financeira ou jurídica e não é corrigível depois (regra 26).
43. **DEVERIA** manter a fonte de verdade exata quando a aproximação alimenta uma decisão que precise ser reproduzível (a estrutura probabilística é só o caminho rápido; o dado exato permite reconferir, reconstruir e auditar). Porque: a mesma entrada pode produzir estimativas diferentes entre implementações, parâmetros e sementes, e a decisão precisa ser explicável.
44. **DEVE** dimensionar a estrutura pela cardinalidade e pelo volume esperados e monitorar o preenchimento (taxa de falso positivo efetiva, total de eventos). Porque: o erro garantido vale só até a capacidade ou o total previstos; acima disso ele cresce sem sinal.
45. **DEVERIA** mesclar sketches por partição e por janela de tempo, com parâmetros idênticos, em vez de enviar eventos a um ponto único; versionar o formato. Porque: reduz tráfego e permite recompor janelas; formatos ou hashes diferentes tornam a mesclagem inválida.
46. **DEVERIA** usar estrutura ordenada exata quando K é pequeno e a ordem exata importa, e sketch com lista dos K quando a cardinalidade é grande e o erro perto do corte é aceitável. Porque: o ranking exato custa pouco nesse caso e elimina o erro; o sketch troca erro por memória.

Para uso do sketch como porteiro de admissão em cache, ver [19](./19-politicas-de-evicao-e-dimensionamento-de-cache.md); para filtros de Bloom em mecanismos de armazenamento, ver [../banco-de-dados/08-armazenamento-interno-e-motores.md](../banco-de-dados/08-armazenamento-interno-e-motores.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O resultado é lido muito mais vezes do que o dado de origem muda e tolera defasagem | Pré-computar e atualizar na escrita ou por agenda | Calcular na leitura; avaliar cache simples ([15](./15-fundamentos-e-camadas-de-cache.md)) |
| Há um grupo pequeno de itens com custo de escrita desproporcional (audiência extrema) | Híbrido: pré-computar o comum e calcular na leitura os itens extremos, combinando no momento da leitura | Escolher um modo único conforme a razão leitura/escrita |
| O resultado precisa refletir a escrita imediatamente para o mesmo usuário | Calcular na leitura, ou pré-computar de forma síncrona na escrita, ou devolver o estado novo na própria resposta | Pré-computar de forma assíncrona e aceitar a defasagem |
| A operação completa leva mais do que o prazo de resposta do usuário | Aceitar, devolver reconhecimento com identificador de consulta e concluir depois | Manter síncrona e otimizar o passo dominante |
| O chamador precisa do resultado final para prosseguir | Manter síncrona, reduzir o trabalho necessário e ajustar o orçamento ([07](./07-orcamento-de-latencia.md)) | Resposta antecipada com conclusão posterior |
| A consulta soma resultados de muitos componentes e a cauda domina | Resposta parcial após fração suficiente, sinalizada como incompleta | Esperar todos e aceitar a cauda; considerar hedging ([02](./02-latencia-percentis-e-cauda.md)) |
| O requisito tolera erro pequeno e limitado (contagens, rankings, estatística) | Resultado aproximado com erro e cobertura declarados | Resultado exato, possivelmente pré-computado |
| Valor monetário, estoque, autorização ou conformidade | Resultado exato | Nunca aproximar |
| Precisa saber quantos itens distintos (visitantes, chaves) e erro de poucos por cento é aceitável | Estimador de cardinalidade, um por partição e janela, mesclados na consulta | Contagem exata de distintos se for cobrança, cota ou auditoria |
| Precisa da frequência de itens muito frequentes em fluxo de grande cardinalidade | Sketch de frequência, ignorando contagens abaixo do limiar de ruído | Contador exato por chave se o número de chaves cabe em memória |
| Precisa dos K itens mais frequentes, K pequeno, ordem aproximada aceitável | Sketch com lista dos K | Placar exato se a ordem exata importa ou o número de itens é pequeno |
| Placar ou ranking com K pequeno e ordem exata importa (premiação, desempate visível) | Estrutura ordenada exata por pontuação | Sketch só se a cardinalidade inviabilizar a exata |
| A aproximação alimenta decisão que precisa ser reproduzida ou contestada | Manter a fonte exata e usar a estrutura só como caminho rápido | Se a decisão é só indicativa (painel, tendência), a aproximação basta |
| A maioria dos pedidos é por itens inexistentes e confirmar custa caro | Filtro de pertinência antes do acesso caro | Cache negativo ou índice ([15](./15-fundamentos-e-camadas-de-cache.md)) |
| Muitos chamadores pedem o mesmo cálculo caro ao mesmo tempo | Coalescer por chave, com prazo e tratamento de erro | Cache com proteção contra rajada ([18](./18-stampede-e-modos-de-falha-de-cache.md)) |
| A operação pode devolver número ilimitado de itens | Paginação com limite máximo no servidor e continuação por token | Nunca expor consulta sem teto |
| A carga e a configuração a propagar são pequenas e críticas | Trabalho constante (propagação completa em ritmo fixo) | Propagação por evento com reconciliação periódica |
| O caso comum é muito mais frequente que o raro | Caminho rápido dedicado ao comum; raro em caminho separado | Caminho único e simples, se não houver medição que justifique a separação |

> Nota (posição minoritária): a regra clássica de "tornar rápido o caso comum" e de usar caches e dicas para acelerá-lo convive com a posição de que sistemas devem evitar modos distintos de operação. Os defensores do trabalho constante e os críticos de caches sustentando carga argumentam que um caminho rápido que a fonte não aguenta sem ele cria um modo frágil (cache cheio e cache vazio), e que uma troca de modo sob estresse é uma fonte comum de falhas em cascata. A posição dominante em desempenho é otimizar o caso comum; a posição minoritária é relevante quando o caso comum só é sustentável com o atalho. Adote o caminho rápido para latência e, para a carga que a fonte não suportaria sozinha, projete a fonte para o pior caso ou use trabalho constante.

## Checklist

**Ao planejar**

- [ ] Cada passo do caminho da requisição foi classificado em antes, depois, só se necessário, uma vez só ou nunca.
- [ ] A razão entre leituras e escritas do resultado foi estimada, e a escolha escrita × leitura está justificada com número.
- [ ] A defasagem máxima aceitável de cada resultado pré-computado foi acordada com o dono do requisito.
- [ ] Existe procedimento de reconstrução do resultado pré-computado a partir da fonte, e a publicação é atômica.
- [ ] O custo de escrita no pior caso (maior audiência, maior volume por item) foi calculado e há estratégia para o caso extremo.
- [ ] Para operação aceita e concluída depois: identificador consultável, estados terminais, intervalo de consulta, idempotência, expiração e cancelamento estão definidos.
- [ ] Cada operação tem teto de linhas, itens, profundidade, tempo e memória imposto no servidor.
- [ ] Toda operação de listagem pagina com limite máximo no servidor.
- [ ] Onde há resultado aproximado ou parcial, o erro tolerado, o sinal ao consumidor e o caminho exato estão especificados.
- [ ] O caso comum foi identificado por medição, e o caso raro tem caminho separado.
- [ ] Nenhum valor monetário, de estoque ou de autorização depende de resultado aproximado.

**Ao revisar**

- [ ] O volume lido da fonte por requisição é compatível com o volume devolvido ao cliente (razão próxima de 1).
- [ ] Nenhum filtro, projeção ou agregação é feito na aplicação quando a fonte poderia fazê-lo.
- [ ] Trabalho "adiado" não roda na mesma capacidade que atende as requisições sem limite de concorrência.
- [ ] A idade de cada resultado pré-computado é medida e alertada.
- [ ] O filtro probabilístico tem teste autoritativo para o caso "presente" e está dimensionado para a cardinalidade real.
- [ ] A coalescência inclui na chave tudo o que influencia o resultado (identidade, parâmetros, permissões) e tem prazo de espera.
- [ ] O prazo restante é propagado e trabalho expirado é descartado.
- [ ] Requisições rejeitadas por teto são contadas e visíveis nas métricas.
- [ ] O sistema continua suportando a carga se a otimização (cache, pré-computação) estiver vazia ou atrasada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Lista devolve todas as linhas e o cliente mostra só as primeiras | Paginação com limite máximo no servidor; busca limitada |
| A fonte devolve muito mais bytes do que a resposta ao cliente | Projeção, filtro e agregação na fonte; guardar totais já calculados |
| Aplicação lê todos os registros para somar, contar ou filtrar | Empurrar a agregação e o filtro para a fonte, ou manter o valor atualizado na escrita |
| Pedido pesado dispara uma thread no mesmo processo e retorna "aceito" | Camada de execução separada, concorrência limitada, estado consultável |
| Resposta de "aceito" sem identificador, sem estado terminal ou sem expiração | Reconhecimento com identificador consultável, estados explícitos, expiração e idempotência |
| Resultado pré-computado velho sem alerta | Medir idade; alertar acima da defasagem aceitável; reconstrução periódica |
| Atualização incremental sem reconstrução completa | Procedimento de reconstrução e verificação de divergência |
| Pré-computação para muitas variações pouco usadas | Medir reutilização; pré-computar só o que é lido com frequência; calcular o resto sob demanda |
| Escrita multiplicada para todos os destinatários, inclusive os de audiência enorme | Limiar de audiência; casos extremos calculados na leitura |
| Sistema só funciona com cache cheio; reinício derruba a fonte | Dimensionar a fonte para o pior caso; trabalho constante; aquecimento controlado; limitar concorrência |
| Muitos pedidos idênticos executam o mesmo cálculo em paralelo | Coalescência por chave com prazo e tratamento de erro |
| Coalescência devolve resultado de outro usuário | Incluir identidade e permissões na chave ou não coalescer |
| Filtro de pertinência confia no "presente" sem confirmar | Confirmação autoritativa; só o "ausente" é definitivo |
| Filtro com taxa de falso positivo crescente | Reconstruir ou redimensionar pela cardinalidade real |
| Resultado aproximado apresentado como exato | Sinal explícito ao consumidor; erro limitado e documentado |
| Resultado aproximado usado em dinheiro, estoque ou autorização | Resultado exato |
| Sketch ou estimador usado em cobrança, cota que cobra ou auditoria | Contagem exata; aproximar só indicadores |
| Erro da estrutura probabilística não declarado nem monitorado | Declarar erro e direção; medir preenchimento e total de eventos |
| Sketch de frequência exibido como contagem exata, inclusive para itens raros | Descartar contagens abaixo do limiar de ruído; rotular como estimativa |
| Soma de cardinalidades de partições em vez de união | Mesclar os estimadores (itens repetidos contam uma vez) |
| Estimativa sem fonte exata para reconferir decisão contestada | Manter a fonte exata, ainda que em armazenamento frio |
| Servidor executa requisições cujo cliente já expirou | Propagar prazo; descartar ao retirar da fila e entre etapas |
| Requisição sem teto consome recursos e degrada as demais | Teto por requisição; rejeição cedo e barata com erro explícito |
| Latência mediana melhora enquanto o erro aumenta | Contar requisições rejeitadas ou abreviadas à parte; não as excluir do total |

## Exemplo agnóstico

Cenário: um endpoint devolve o "resumo de vendas por produto" e uma linha do tempo de atividades. As leituras são muito mais frequentes do que as escritas.

**1. Pré-computar na escrita com publicação atômica**

```
# Ao registrar um item de venda (caminho de escrita, assíncrono ao usuário)
on SaleRecorded(sale):
    delta = { product: sale.product, total: +sale.value, customers: +1 if firstPurchase(sale) }
    summary.apply(delta)             # atualização incremental barata
    summary.lastUpdatedAt = now()

# Reconstrução periódica, em versão nova, trocada atomicamente
every 24h:
    newView = buildFromSource(sales)         # custo alto, fora do caminho de leitura
    if validate(newView): publish(newView)   # leitores veem sempre uma versão completa

# Leitura: uma busca por chave, custo quase constante
GET /summary/{product}:
    return summary.get(product)              # sem junção, sem agregação
```

**2. Resposta antecipada com conclusão posterior**

```
POST /reports:
    if invalid(request): return 400
    id = idempotencyKey(request)
    job = jobs.getOrCreate(id, request)      # repetição não cria segundo trabalho
    return 202, { statusUrl: "/reports/jobs/" + id, retryAfter: 5 }

GET /reports/jobs/{id}:
    j = jobs.get(id)
    if j.state in (pending, running): return 200, { state: j.state, updatedAt: j.updatedAt }
    if j.state == failed:             return 200, { state: "failed", error: j.error }
    if j.state == succeeded:          return 303, Location: j.resultUrl
    # resultados e estados expiram após o período de retenção
```

**3. Teto de trabalho, prazo e paginação**

```
GET /items?limit=L&after=cursor:
    L = min(L ?? DEFAULT_LIMIT, MAX_LIMIT)        # teto imposto no servidor
    if deadline.remaining() <= 0: return 503      # prazo propagado; não faz trabalho inútil
    rows = source.select(fields=NEEDED, where=filter, after=cursor, limit=L+1)
    next = rows.length > L ? cursorOf(rows[L-1]) : null
    return { items: rows[0:L], next: next }
```

**4. Filtro de pertinência antes de um acesso caro**

```
lookup(key):
    if not filter.mayContain(key): return NOT_FOUND     # "ausente" é definitivo, sem acesso à fonte
    return source.get(key) ?? NOT_FOUND                 # "presente" é confirmado na fonte
```

**4b. Contagem de distintos e frequência, mescláveis**

```
# por partição e janela: estruturas pequenas de formato único, com erro declarado (ex.: ~2% e superestimativa)
hll[p][w].add(userId);  cms[p][w].add(itemId)
# consulta: mesclar as partes (união / soma de tabelas), nunca somar contagens finais
distinct = merge(hll[*][w]).estimate()
freq(item) = merge(cms[*][w]).query(item)   # superestima; descartar abaixo do ruído
# cobrança e auditoria leem a fonte exata, não estas estruturas
```

**5. Coalescência de requisições idênticas em andamento**

```
inFlight = {}                                  # chave -> promessa
compute(key, params, principal):
    k = hash(key, params, principal.scope)     # a chave inclui tudo que altera o resultado
    if k in inFlight: return await inFlight[k] with timeout
    inFlight[k] = start(expensive(key, params))
    try:    return await inFlight[k]
    finally: remove inFlight[k]                # não retém o resultado depois de entregue
```

**6. Resultado parcial sinalizado**

```
search(q, deadline):
    futures = [shard.search(q) for shard in shards]
    answered = waitUntil(futures, fraction >= 0.99 or deadline)
    return { results: merge(answered), complete: len(answered) == len(shards), coverage: len(answered)/len(shards) }
```

## Referências

**Livros**

- Martin L. Abbott, Michael T. Fisher, *Scalability Rules: Principles for Scaling Web Sites*, 2ª ed., amostra oficial da editora (sumário, prefácio e capítulo 2) — https://ptgmedia.pearsoncmg.com/images/9780134431604/samplepages/9780134431604.pdf — embasa: existência e título das regras "Reduce Objects Where Possible" (5), "Don't Check Your Work" (17), "Relax Temporal Constraints" (19), "Don't Select Everything" (35) e "Communicate Asynchronously as Much as Possible" (43), usadas como alinhamento de rotulagem; o corpo das regras 17, 19 e 35 não foi lido no trecho aberto (não aberto: citado por conhecimento consolidado, capítulos 5, 6 e 10 da 2ª edição) — as regras de trabalho evitável aqui estão confirmadas por outras fontes abertas.
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 1 (exemplo de linha do tempo: consulta na leitura × linha do tempo mantida por escrita × híbrido para contas de grande audiência) e capítulo 11 (processamento derivado e atualização incremental) — (não aberto: citado por conhecimento consolidado) — embasa: escolha entre calcular na escrita ou na leitura e o híbrido por audiência; confirmado por fonte aberta secundária abaixo (https://learning-software-engineering.github.io/Topics/System_Design/Twitter_System_Design.html), que descreve as duas abordagens, o custo de escrita proporcional ao número de seguidores e o tratamento diferenciado de contas de grande audiência.

**Artigos/papers**

- Butler W. Lampson, *Hints for Computer System Design* (1983) — https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/acrobat-17.pdf — embasa: "tornar rápido" em vez de geral, tratar caso normal e pior caso separadamente ("o normal deve ser rápido, o pior deve progredir"), cache de respostas de cálculos caros com invalidação por atualização incremental, dicas verificáveis, computar em segundo plano ("fazer o mínimo de trabalho antes de responder"), força bruta quando em dúvida e descarte de carga para controlar a demanda.
- Burton H. Bloom, *Space/Time Trade-offs in Hash Coding with Allowable Errors* (CACM, 1970) — https://www.cs.princeton.edu/courses/archive/spr05/cos598E/bib/p422-bloom.pdf — embasa: troca de espaço por uma pequena fração de erros de comissão, útil quando a grande maioria dos testes é de não membros; o exemplo de hifenização em que regras simples resolvem a maior parte e um dicionário em disco só é consultado para os casos que o filtro não rejeita, com redução de cerca de 84% nos acessos ao disco no exemplo numérico do artigo.
- Jeffrey Dean, Luiz André Barroso, *The Tail at Scale* (CACM, 2013) — https://www.andrew.cmu.edu/user/gaurij/18-847F-Readings/tail_at_scale.pdf — embasa: respostas "boas o bastante" (devolver resultados ligeiramente incompletos após uma fração suficiente de respostas, porque a chance de um componente específico ter o melhor resultado é pequena), requisições canário contra caminhos de código não testados em consultas de alta distribuição, e o enquadramento de hedging e requisições atadas (só mencionadas e delegadas ao tópico 02).

**Blogs**

- Marc Brooker, *Caches, Modes, and Unstable Systems* — https://brooker.co.za/blog/2021/08/27/caches.html — embasa: um cache cria dois modos estáveis (cheio e vazio) e pode manter o sistema preso no modo ruim; boas estratégias têm retroalimentação (contrapressão, concorrência limitada); posição minoritária sobre dependência de cache para sustentar carga.
- Adrian Colyer (The Morning Paper), *The Tail at Scale – Dean and Barroso 2013* — https://blog.acolyer.org/2015/01/15/the-tail-at-scale/ — embasa: resumo secundário das técnicas do artigo original (hedged requests com cerca de 5% de carga extra, requisições atadas, respostas boas o bastante, canário).

**Sites/guias de referência**

- Philippe Flajolet, Éric Fusy, Olivier Gandouet, Frédéric Meunier, *HyperLogLog: the analysis of a near-optimal cardinality estimation algorithm*, AofA 2007 — https://algo.inria.fr/flajolet/Publications/FlFuGaMe07.pdf — embasa: estimativa de cardinalidade em passagem única com memória fixa, erro padrão relativo de cerca de 1,04/√m, exemplo de cardinalidades acima de 10^9 com precisão típica de 2% em 1,5 kB, paralelização.
- Redis, documentação de estruturas probabilísticas — https://redis.io/docs/latest/develop/data-types/probabilistic/ (página-índice) e subpáginas https://redis.io/docs/latest/develop/data-types/probabilistic/bloom-filter/, https://redis.io/docs/latest/develop/data-types/probabilistic/hyperloglogs/, https://redis.io/docs/latest/develop/data-types/probabilistic/count-min-sketch/, https://redis.io/docs/latest/develop/data-types/probabilistic/top-k/ — embasa (guia de implementação; segunda fonte, não independente dos papers): ausência de falso negativo no filtro de Bloom, taxa de falsos positivos crescente acima da capacidade, ~9,6 bits por item a 1%; HyperLogLog em até 12 kB com erro padrão de 0,81% e união por mesclagem; sketch de frequência superestima por colisões, limiar de ruído e mesclagem; top-K com sketch e heap de K itens, dispensando conjunto ordenado separado quando K é pequeno.
- Cormode, Muthukrishnan, *An Improved Data Stream Summary: The Count-Min Sketch and its Applications* (J. Algorithms, 2005) — artigo não aberto (o PDF do autor devolveu 404 e as páginas do editor, 403); o conteúdo foi verificado pela Wikipédia (*Count–min sketch*, linha acima), que enuncia superestimativa, limite ε·N com probabilidade 1 − δ, tamanho ⌈e/ε⌉ × ⌈ln 1/δ⌉ e linearidade (soma de tabelas).

- Microsoft Azure Architecture Center, *Extraneous Fetching antipattern* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/extraneous-fetching/ — embasa: buscar mais dados do que a operação precisa, projeção de campos e agregação onde o dado reside, paginação para consultas sem limite, e a razão volume lido ÷ volume devolvido como sintoma.
- Microsoft Azure Architecture Center, *Busy Front End antipattern* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/busy-front-end/ — embasa: mover trabalho pesado para outra thread do mesmo processo ainda consome recursos e degrada as demais requisições; solução com camada de execução separada e concorrência controlada.
- Microsoft Azure Architecture Center, *Materialized View pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/materialized-view — embasa: visão pré-populada e descartável, estratégias de refresh, defasagem, publicação atômica de nova versão, monitoramento da idade e custo de refresh.
- Microsoft Azure Architecture Center, *Asynchronous Request-Reply pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/async-request-reply — embasa: aceitar e concluir depois com identificador de estado, cabeçalhos de localização e de nova consulta, estados terminais, chave de idempotência, expiração e cancelamento.
- AWS Builders' Library, *Reliability, constant work, and a good cup of coffee* — https://builder.aws.com/content/3F05oqNtNUWxHJ5r6L6I2HrH4rI/reliability-constant-work-and-a-good-cup-of-coffee — embasa: trabalho constante como alternativa a modos de operação; propagação completa em ritmo fixo; custo de desperdício aceitável para dados pequenos e críticos.
- AWS Builders' Library, *Using load shedding to avoid overload* — https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload — embasa: trabalho concluído após o cliente expirar é desperdício; propagar prazo restante; APIs com trabalho limitado por paginação; rejeitar cedo e barato; priorizar continuação de trabalho já iniciado; não excluir requisições rejeitadas da medição.
- Documentação do pacote *singleflight* da biblioteca estendida de Go — https://pkg.go.dev/golang.org/x/sync/singleflight — embasa: supressão de chamadas duplicadas (uma execução por chave em andamento, resultado compartilhado entre os chamadores concorrentes e esquecimento da chave para nova execução).
- Wikipedia, *Count–min sketch* — https://en.wikipedia.org/wiki/Count%E2%80%93min_sketch — embasa: estimativa de frequência em espaço sublinear com erro apenas para cima, limitado por parâmetros de erro e confiança.
- *Twitter Case Study: How to Design the Home Timeline for Massive Scale* (material de estudo secundário) — https://learning-software-engineering.github.io/Topics/System_Design/Twitter_System_Design.html — embasa: contraste entre montar a linha do tempo na leitura e pré-montá-la na escrita, custo de escrita proporcional à audiência e híbrido para contas de audiência muito grande.
