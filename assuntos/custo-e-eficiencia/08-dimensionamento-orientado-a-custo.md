---
assunto: custo-e-eficiencia
topico: dimensionamento-orientado-a-custo
resumo: "Como ajustar o tamanho de recursos ao uso real: metas de utilização, custo da folga, análise de histórico por percentis, escolha por preço-desempenho, requisições e limites, empacotamento, bancos e revisão contínua."
quando_ler: "ao definir ou revisar o tamanho de instâncias, contêineres, bancos e filas de trabalho, ou ao investigar utilização baixa e custo alto em recursos alocados"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/02-modelos-de-cobranca-e-compromisso-de-capacidade, custo-e-eficiencia/03-modelagem-e-previsao-de-custo, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo, custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade, custo-e-eficiencia/11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo, custo-e-eficiencia/16-desperdicio-de-recursos, escalabilidade-e-performance, banco-de-dados/24-operacao-e-saude-do-banco]
---
# Dimensionamento orientado a custo

## Conceitos

**Dimensionamento (rightsizing)** é escolher, para cada recurso alocado, o tipo, o tamanho e a quantidade que atendem ao requisito técnico (latência, vazão, durabilidade, disponibilidade) pelo menor custo. O requisito vem primeiro: reduzir custo violando o requisito é degradação, não otimização.

**Modelo mental.** Todo recurso alocado tem três números: o que foi **pedido ou comprado** (capacidade alocada), o que foi **reservado** na prática (o que a plataforma garante) e o que é **usado** (consumo medido). Custo acompanha o primeiro; valor acompanha o terceiro. A diferença entre alocado e usado é a **folga** (*slack*):

```
folga_relativa = (alocado - usado) / alocado        # usar pico/percentil, não média
utilizacao     = usado / alocado = 1 - folga_relativa
custo_da_folga = folga_relativa * custo_do_recurso   # dinheiro pago por capacidade que ninguém usa
```

**Folga tem duas naturezas e só uma é desperdício.**

- **Folga de segurança**: margem deliberada para picos, falhas parciais, crescimento até a próxima revisão e erro de estimativa. É custo de confiabilidade e deve ser explícita, medida e justificada (ver [10-trade-off-custo-desempenho-e-confiabilidade](./10-trade-off-custo-desempenho-e-confiabilidade.md)).
- **Folga por superdimensionamento crônico**: capacidade acima de qualquer necessidade plausível. É desperdício e é o alvo deste tópico (identificação sistemática em [16-desperdicio-de-recursos](./16-desperdicio-de-recursos.md)).

**Por que o superdimensionamento é a regra, não a exceção.** Quem dimensiona assimetricamente paga pouco por sobrar e muito por faltar: faltar gera degradação, morte do processo por falta de memória ou incidente, com dono e nome; sobrar gera uma linha numa fatura que ninguém atribui a ninguém. O usuário racional superestima de propósito. Causas recorrentes:

1. estimativa feita antes de existir carga real e nunca revista;
2. dimensionamento copiado de ambiente anterior, de exemplo ou de teste de carga extremo;
3. tamanho escolhido para o pico raro e mantido 24 horas por dia;
4. aversão a risco sem custo visível (a folga é "grátis" para quem decide);
5. falta de dado de memória e de rede (só se mede CPU) e, por isso, recomendações cautelosas demais;
6. recurso criado para projeto encerrado e esquecido;
7. compromisso de capacidade comprado antes do ajuste, que cristaliza o tamanho errado (ver [02-modelos-de-cobranca-e-compromisso-de-capacidade](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md)).

Dados de grandes frotas confirmam a ordem de grandeza. Em análise de rastros de produção, a utilização média de memória de tarefas ficou perto de 50%; em frota com gestão manual de limites, a folga relativa média ficou entre 46% e 60% (conforme o limite seja flexível ou rígido), e a mesma frota, com limites ajustados automaticamente a partir de histórico, chegou a 23% a 31%. A diferença absoluta, somada na frota, foi de milhares de máquinas. Servidores de centros de dados passam a maior parte do tempo entre 10% e 50% de utilização de CPU e quase nunca ficam ociosos nem saturados.

**Dimensionar não é um evento.** O ótimo muda quando o uso muda, quando surgem tipos de recurso novos, quando preços mudam e quando o software muda. Por isso o ciclo (medir, recomendar, validar, aplicar, reavaliar) é parte do conceito. Pode ser pontual apenas quando o custo do esforço de ajustar supera a economia esperada durante a vida da carga.

**Fronteiras.** Previsão de demanda, planejamento de capacidade e teste de carga estão em [escalabilidade-e-performance](../escalabilidade-e-performance/). Mecanismos de autoescalonamento também. Otimizar o código para consumir menos é outro assunto. Isolamento entre vizinhos está em outros assuntos. Este tópico trata apenas de **quanto comprar ou reservar dado o uso medido**, sob a ótica financeira. A elasticidade como alternativa a dimensionar para o pico está em [09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo](./09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md).

### Metas de utilização por tipo de recurso

Não existe uma meta universal. A meta depende de **quão caro é errar para cima e para baixo** e de **como o recurso degrada ao saturar**.

| Recurso | Como degrada ao saturar | Meta de partida (pico de janela longa) | Justificativa |
|---|---|---|---|
| CPU de serviço com latência crítica | Fila e latência de cauda crescem antes de 100% | 50% a 70% no percentil alto (p95-p99) | Latência de cauda cresce de forma não linear com a utilização |
| CPU de lote tolerante a atraso | Termina mais tarde, sem falha | média próxima de 80% a 90% | Aceitar atraso é o que permite alta utilização |
| Memória | **Morte do processo** ao exceder (não compressível) | pico + margem de 10% a 15%; nunca média | Excesso não degrada devagar: derruba |
| Disco (espaço) | Falha de escrita | 70% a 85% com alerta de crescimento | Crescimento previsível permite folga menor |
| Disco (operações/vazão) | Latência cresce | 60% a 70% do contratado no pico | Cauda de latência de I/O |
| Rede | Perda, retransmissão | 50% a 70% do teto no pico | Rajadas curtas são invisíveis em médias |
| Banco de dados | Contenção, bloqueios, fila de conexões | 40% a 60% de CPU no pico; memória por conjunto de trabalho | Ver seção de bancos |

**As metas valem depois da falha, não antes.** Se a promessa de disponibilidade manda tolerar a perda de um domínio de falha, a carga de cada réplica restante sobe por `c/(c − x)`, com `c` réplicas e `x` no maior domínio (ver [escalabilidade 03](../escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas.md) e [24](../escalabilidade-e-performance/24-capacity-planning.md)). A meta a observar com a frota íntegra é, portanto:

```
meta_com_frota_integra = meta_de_saturacao * (c - x) / c      # 70% em três zonas -> 47%; em duas -> 35%
```

Uma frota em três zonas a 70% de CPU no pico iria a 105% ao perder uma. O mesmo fator vale para a memória proporcional à carga (conexões, sessões, filas em memória), não para a memória fixa do processo.

Os números são **pontos de partida** para ajuste por serviço, não normas. Uma regra de bolso publicada por fornecedor de nuvem: se o máximo de CPU e memória ficou abaixo de 40% durante quatro semanas, é seguro reduzir o recurso à metade; ao escolher o recipiente novo, manter o pico abaixo de cerca de 80% da capacidade dele. Ambas pressupõem janela que cubra os ciclos da carga e não descontam a perda de um domínio de falha: em três zonas, os 80% viram 53% com a frota íntegra.

**Custo da folga, em linguagem de decisão.** Cada ponto percentual de utilização abaixo da meta custa `custo_mensal / (100 × meta)`: com meta de 70%, cerca de 1,4% do custo por ponto, e um recurso a 35% desperdiça metade do que custa. A meta aqui é a da frota íntegra, já com a folga de falha. A pergunta correta nunca é "quanta folga existe?", e sim "**quanta dessa folga eu consigo defender como seguro?**" Se a folga não tem motivo registrado, trate-a como desperdício.

### Quatro mecanismos que reduzem a folga sem reduzir o recurso físico

1. **Reservar menos do que se aloca** (sobrealocação): a plataforma garante o piso e permite estourar até um teto, apostando que nem todos picam juntos.
2. **Empacotar mais carga por máquina** (densidade): mais unidades de trabalho por máquina física.
3. **Misturar classes de carga**: prioridade alta com folga reclamada por prioridade baixa tolerante.
4. **Recomendar tamanho automaticamente** a partir de histórico, com margem e amortecimento, e aplicar sem intervenção humana quando o risco permite.

## Regras

1. **DEVE** definir o requisito técnico (latência-alvo, vazão, disponibilidade) antes de dimensionar. Porque: sem requisito, qualquer redução é aposta e qualquer folga é indefensável.
2. **DEVE** medir CPU, memória, rede e I/O de disco, não só CPU. Porque: recomendação baseada em um único recurso desconhece o gargalo real e subestima o tamanho necessário, ou deixa de achar o superdimensionamento de memória.
3. **DEVE** decidir sobre percentil alto ou máximo da janela (p95 a p99, ou pico para memória), nunca sobre média, e comparar o resultado com a meta de frota íntegra, `meta × (c − x)/c`. Exceção: CPU de lote que tolera atraso. Porque: a média esconde picos, e o pico que conta é o que sobra para as réplicas restantes depois da falha.
4. **DEVE** usar janela de observação que cubra todos os ciclos relevantes da carga (diário, semanal, mensal, sazonal, fechamento contábil, campanhas). Porque: duas semanas de dados não enxergam um pico mensal e levam a subdimensionar.
5. **DEVE** tratar memória como recurso de falha dura e CPU como recurso de degradação gradual ao definir margens. Porque: memória acima do limite mata o processo; CPU acima do limite só atrasa (e, em muitas plataformas, é limitada por estrangulamento).
6. **DEVE** registrar, para cada recurso relevante, a folga de segurança deliberada (percentual e motivo), com a perda do maior domínio de falha como componente próprio sempre que a disponibilidade prometida a exigir. Porque: separa seguro defensável de desperdício e evita que a próxima revisão a reduza sem saber.
7. **DEVE** validar a mudança de tamanho de forma reversível (canário, uma fração, rollback rápido, SLO monitorado) antes de generalizar. Porque: o dado histórico não prevê o comportamento sob a nova restrição.
8. **DEVE** incluir o custo do esforço e o risco na decisão: ajuste cuja economia no ciclo de vida da carga não paga o esforço não deve ser feito. Porque: dimensionamento tem custo de engenharia e de risco.
9. **DEVE** ajustar o tamanho **antes** de comprar compromisso de capacidade, e reavaliar ao mudar o tamanho. Porque: compromisso sobre base superdimensionada cristaliza o desperdício e distorce a economia estimada.
10. **DEVE** definir requisições (piso garantido) e limites (teto) por recurso em plataformas compartilhadas. Memória: requisição igual ao limite, pelo pico com margem. CPU: requisição que cumpra a meta de utilização; limite só com razão explícita (isolar vizinho, cobrança por limite), nunca para economizar. Porque: o escalonador empacota pela requisição, falta de memória mata o processo e estrangulamento de CPU degrada a latência de cauda (ver [gestão de recursos do processo](../infraestrutura-e-runtime/07-gestao-de-recursos-do-processo.md)).
11. **DEVE** tornar o dimensionamento contínuo: dono nomeado, cadência fixa, recomendações visíveis ao dono do recurso, fila de ações e métrica de adoção. Porque: mutirão esporádico volta ao estado anterior em poucos meses.
12. **DEVE** aplicar histerese e amortecimento ao automatizar (usar o máximo das últimas horas, reduzir devagar, subir rápido). Porque: oscilar o tamanho gera reinícios, perda de cache e instabilidade.
13. **DEVERIA** escolher família e tamanho de recurso pela razão **custo por unidade de trabalho entregue** medida na carga real, não pelo preço por hora nem pelo número de núcleos. Porque: o recurso mais barato por hora pode ser o mais caro por transação.
14. **DEVERIA** preferir poucos recursos maiores quando a carga tem estado em memória, custo por instância fixo (licença, agente, sistema operacional) ou muita comunicação entre partes; preferir muitos menores quando a carga é sem estado e pequenas unidades melhoram a granularidade e o empacotamento. Porque: tamanho do bloco determina fragmentação, custo fixo e raio de falha.
15. **DEVERIA** deixar a recomendação automática ser o padrão e a configuração manual a exceção justificada. Porque: em frotas grandes, limites automáticos reduziram pela metade a folga e em dez vezes o número de tarefas severamente atingidas por falta de memória.
16. **DEVERIA** fazer a meta de utilização variar por classe de serviço (crítico, normal, lote, desenvolvimento). Porque: desenvolvimento e lote toleram utilização alta e custam o mesmo por hora.
17. **DEVERIA** desligar ou reduzir recursos não produtivos fora do horário de uso. Porque: é a redução de maior retorno e de menor risco (ver [09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo](./09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md)).
18. **DEVERIA** expressar economia em valor mensal e em custo por unidade de negócio, não em percentual de utilização. Porque: utilização é meio; o resultado é custo unitário (ver [04-economia-unitaria](./04-economia-unitaria.md)).
19. **EVITAR** dimensionar para o pior caso teórico em tempo integral. Porque: o pior caso raro deve ser coberto por elasticidade ou por degradação planejada, não por capacidade ociosa permanente.
20. **EVITAR** reduzir tamanho de recurso com estado (banco, cache, fila durável) sem teste de carga e sem plano de retorno. Porque: reduzir memória ou largura de banda de um banco pode causar degradação súbita e difícil de reverter.
21. **EVITAR** sobrealocar memória em carga crítica sem teto e sem política de quem sai primeiro. Porque: quando todos usam o que prometeram, a máquina esgota memória e a plataforma mata processos.
22. **EVITAR** confiar em recomendação automática sem conferir a economia estimada contra o preço realmente pago (descontos, compromissos). Porque: a economia anunciada sobre preço de tabela costuma ser maior que a real.
23. **EVITAR** reduzir tudo de uma vez. Porque: perde-se a atribuição de causa se houver degradação.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Pico < 40% (CPU e memória) em janela que cobre os ciclos, e o dobro disso ainda cabe em `meta × (c − x)/c` | Reduzir à metade em etapas, com canário | Manter e reavaliar na próxima cadência |
| Recurso ocioso (utilização desprezível por janela longa, sem dono ou sem tráfego) | Desligar após confirmação do dono; manter cópia para retorno | Se há dono e uso sazonal, agendar liga/desliga |
| Uso varia muito ao longo do dia/semana | Dimensionar o piso e deixar a variação para elasticidade ([09](./09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md)) | Dimensionar para o percentil alto da janela se a carga é estável |
| Memória é o recurso dominante | Escolher família com mais memória por núcleo; dimensionar pelo pico de memória | Se CPU domina, escolher família orientada a computação |
| Carga tolera atraso (lote) | Meta alta (média próxima de 80% a 90%), requisição de CPU próxima da média | Latência crítica: meta baixa, requisição pelo percentil alto dividido pela meta |
| Carga sem estado e pequena | Unidades menores, empacotamento denso | Com estado em memória ou custo fixo por instância: unidades maiores |
| Gasto no recurso é pequeno | Regra simples e automática; sem análise manual | Gasto grande: modelagem de custo e benchmark antes de decidir |
| Novas gerações ou famílias de preço-desempenho melhor disponíveis | Reavaliar: trocar quando o custo por unidade de trabalho cair e o esforço de migração compensar | Manter, registrar a decisão e rever na cadência |
| Compromisso de capacidade já comprado e recurso superdimensionado | Reduzir dentro do compromisso e redirecionar a capacidade sobrando para outras cargas | Não renovar em tamanho antigo; renovar com base ajustada |
| Plataforma compartilhada com escalonador por requisição | Memória: requisição = limite, pelo pico com margem. CPU: requisição pela meta de utilização, limite só com razão explícita | Sobrealocar memória só em carga que tolera ser encerrada, com isso declarado |
| Pouca visibilidade de memória | Instalar coleta de memória antes de dimensionar | Se impossível, aplicar margem maior e reduzir só CPU |
| Mudança aprovada | Aplicar em fração, monitorar SLO por janela completa, ter rollback | Se o SLO degradar, reverter e registrar o limite descoberto |

> Nota (posição minoritária): parte dos praticantes defende que o dimensionamento por percentil histórico é frágil e que a automação cega é arriscada, porque ignora mudanças de comportamento e dependências entre componentes; recomendam sempre revisão humana e dimensionamento com base em teste de carga. A posição dominante, adotada aqui, é combinar recomendação automática (com margem e amortecimento) com validação por canário e revisão humana nos recursos de maior custo ou risco.

> Nota (posição minoritária): sobre o primeiro reflexo ao ver recurso subutilizado, algumas orientações dão prioridade a reduzir **quantidade** (desligar, consolidar) antes de reduzir **tamanho**, por ser mais simples de reverter. Adote isto quando o recurso for realmente redundante; se não for, o ajuste de tamanho é o caminho.

### Análise de histórico por percentis

**Procedimento para recomendar um tamanho sem causar degradação**

1. **Coletar** consumo por recurso em granularidade fina (de 1 a 5 minutos) preservando o **máximo** de cada intervalo, não só a média. Médias de intervalo escondem rajadas.
2. **Cobrir a janela**: no mínimo um ciclo completo da carga; para cargas mensais, 30 dias ou mais. Quando há sazonalidade anual conhecida, adicione a previsão do pico (ver [03-modelagem-e-previsao-de-custo](./03-modelagem-e-previsao-de-custo.md)).
3. **Ponderar por recência** com decaimento (meia-vida da ordem de horas a poucos dias) para acompanhar a tendência sem ficar refém de eventos antigos. Frotas grandes usam meia-vida menor para CPU (da ordem de 12 horas) e maior para memória (da ordem de 48 horas), porque errar para baixo em memória custa mais.
4. **Escolher a estatística por tolerância**:
   - CPU de lote: média (ou próxima);
   - CPU de serviço: p90 a p95, conforme sensibilidade à latência;
   - memória com baixa tolerância a falhas: p98 a máximo;
   - memória com tolerância intermediária: o maior entre p60 e metade do pico.
5. **Ponderar pela carga**: o percentil que importa é o do trabalho **processado**, não o do tempo. Um minuto em carga alta pesa mais que um minuto ocioso.
6. **Adicionar margem de segurança** (da ordem de 10% a 15%, menor para limites grandes) e depois **estabilizar**: usar o maior valor recomendado nas últimas horas para evitar oscilação.
   Antes da margem, multiplicar por `c/(c − x)` o que cresce com a carga e cobrir o pico do mesmo ponto do ciclo anterior, lido em janela longa **sem** decaimento: com meia-vida de horas, a amostra de 30 dias atrás já não pesa nada.
7. **Aplicar a assimetria**: subir rápido, descer devagar; reduzir só depois de confirmar que a recomendação se mantém por vários ciclos.
8. **Medir o resultado** pelo par (folga, eventos de falta de recurso). Dimensionamento só melhorou se a folga caiu **sem** aumento de falhas, estrangulamento e latência de cauda.

**Meta-recomendação.** Quando houver muitas cargas, mantenha vários modelos (combinações de decaimento e margem) e escolha, por carga, aquele que teria tido melhor resultado no passado recente. Isto reduziu a folga média de cerca de 31% (janela deslizante única) para cerca de 23% (escolha por carga) em frota de produção.

**Limites do histórico.** O histórico mostra o uso sob a restrição antiga. Se o recurso estava estrangulado, o consumo medido é menor do que a demanda real. Se a carga muda (lançamento, nova funcionalidade), o passado não vale. Por isso a validação em canário e o mecanismo de subida rápida são obrigatórios.

### Preço-desempenho: escolher tamanho e família

O critério é **custo por unidade de trabalho útil** (requisição atendida, transação, gigabyte processado) sob o requisito de latência.

```
custo_unitario(opcao) = preco_hora(opcao) / vazao_sustentavel_no_SLO(opcao)
```

Passos:

1. **Definir o perfil** da carga: intensiva em CPU, memória, rede, disco local, ou acelerador.
2. **Listar candidatos**: famílias de propósito geral, otimizadas para computação, para memória, para armazenamento local, arquiteturas de processador alternativas e gerações mais recentes.
3. **Medir a vazão sustentável** de cada candidato com a carga real ou representativa até o limite do SLO. Não comparar por especificação nominal.
4. **Calcular o custo unitário**, incluindo licenças por núcleo ou por instância, custos de operação e custo de migração (recompilar, retestar, mudar imagem).
5. **Considerar os efeitos de borda**: recursos que oferecem **desempenho de base com créditos de rajada** (tipo "burstable") são baratos para carga baixa e média com picos curtos, e caros ou estrangulados se a carga ficar acima da base por longos períodos.
6. **Reavaliar quando preço ou oferta mudarem.** Ajuste de tamanho pode ser iterativo por mudança de uso e por novas ofertas.

**Tamanhos grandes versus pequenos.** Servidores menores aumentam o custo de rede por porta, pioram o empacotamento (os blocos pequenos deixam sobras que não comportam outro serviço) e aumentam o impacto de algoritmos que dependem de estado global, mas reduzem o raio de falha e o custo por unidade de incremento. Servidores muito grandes concentram risco e podem desperdiçar recursos de uma dimensão enquanto a outra satura (recurso **encalhado**). A escolha depende de granularidade da carga e do custo fixo por instância.

**Razão CPU:memória.** O desperdício mais comum em famílias genéricas é pagar por CPU para obter memória, ou vice-versa. Se a razão do pico de memória para o pico de CPU da carga for muito diferente da razão da família, troque de família antes de reduzir o tamanho.

### Plataformas compartilhadas: requisições, limites e empacotamento

Em plataformas que alocam carga de vários serviços sobre um conjunto de máquinas:

- **Requisição**: quantidade que o escalonador **reserva** e usa para decidir onde colocar a carga. Define o custo que o serviço "ocupa" na frota.
- **Limite**: teto de consumo aplicado em tempo de execução. Para **CPU** (recurso compressível), o excedente é estrangulado: o serviço fica lento. Para **memória** (não compressível), o excedente leva ao encerramento do processo. Consequência de projeto: **o limite de memória precisa de margem sobre o pico; o de CPU só existe com razão explícita** (ver [gestão de recursos do processo](../infraestrutura-e-runtime/07-gestao-de-recursos-do-processo.md)).
- **Soma de limites maior que a capacidade** é sobrealocação deliberada: serviços podem estourar acima da requisição se houver folga na máquina; se todos estourarem juntos, há estrangulamento de CPU e encerramento por memória.
- **Classe de qualidade**: requisição = limite dá a classe mais protegida (últimos a sair sob pressão); requisição menor que limite dá classe intermediária; sem requisição e sem limite, é a primeira a sair. Escolha pela criticidade.

**Estimar a reserva real.** Uma técnica de frota grande: a reserva de cada tarefa começa igual ao limite pedido, **decai devagar** em direção ao uso real mais margem após um período de aquecimento (da ordem de minutos) e **sobe rapidamente** se o uso a ultrapassar. A diferença entre limite e reserva é entregue a cargas tolerantes (lote). Cargas de alta prioridade e sensíveis a latência são escalonadas pelos **limites**, nunca dependem de recurso reclamado e nunca ficam expostas a sobrealocação. Resultado documentado: cerca de 20% da carga rodando em recurso reclamado numa célula mediana, e menos máquinas necessárias. Reduzir a margem aumentou levemente os eventos de falta de memória; a decisão consciente foi aceitar o ajuste intermediário. Mostra que a margem é uma **dial de risco versus custo** a ser calibrada, não um valor fixo.

**Empacotamento.** Escalonar é um problema de encaixe em recipientes (máquinas) em múltiplas dimensões:

- **Melhor encaixe** (preencher ao máximo): deixa máquinas inteiras livres e facilita alocar blocos grandes, mas penaliza qualquer erro de estimativa e prejudica cargas com rajadas.
- **Pior encaixe** (espalhar): deixa folga para picos, mas fragmenta e dificulta alocar cargas grandes.
- **Híbrido que minimiza recurso encalhado** (o que sobra quando outra dimensão da máquina já está cheia): ganho de 3% a 5% de eficiência de empacotamento sobre o melhor encaixe numa frota grande.

**Cuidados**:

- a densidade alta reduz custo por carga, mas aumenta **acoplamento de falhas** e **interferência**; o isolamento entre vizinhos é tratado em outros assuntos (ver [multi-tenancy](../multi-tenancy/) e [infraestrutura-e-runtime](../infraestrutura-e-runtime/));
- sobrealocação de CPU é mais barata de errar que a de memória;
- utilização de máquina muito alta eleva atrasos de agendamento de CPU, mais para cargas de latência crítica; meça atraso de fila de execução, não só porcentagem de uso;
- nós grandes demais encalham recursos; nós pequenos demais não comportam cargas grandes e aumentam custo fixo por nó;
- reservar folga de nó para falha de nó (alocação N+1) é seguro, não desperdício; registre-a.

### Bancos e serviços com estado

Estado muda a conta: reduzir não é reversível em segundos, o recurso não escala facilmente para fora, e o desempenho depende do **conjunto de trabalho** (dados quentes) caber em memória, não da média de CPU.

1. **Memória primeiro**: dimensionar pelo conjunto de trabalho. Reduzir memória abaixo dele aumenta leituras de disco e a latência de forma abrupta.
2. **Meta de CPU mais baixa** (de 40% a 60% no pico), porque a contenção piora a latência e reinícios são caros (aquecimento de cache).
3. **I/O**: capacidade de operações e vazão contratadas são independentes de CPU e memória em muitos serviços; ajustar cada uma por separado costuma economizar mais que trocar a máquina inteira.
4. **Armazenamento**: espaço cresce, mas as capacidades contratadas de I/O não dependem do espaço em todos os produtos; verificar. Dimensionar espaço com folga baixa e alerta de crescimento (ver [12-custo-de-armazenamento-e-de-dados](./12-custo-de-armazenamento-e-de-dados.md)).
5. **Réplicas**: número de réplicas é decisão de disponibilidade e leitura, não só de custo. Réplicas ociosas somente para carga de leitura podem ser reduzidas, mas o requisito de failover vem antes.
6. **Ambientes não produtivos**: bancos de desenvolvimento e homologação são superdimensionados com frequência; reduza tamanho e agende desligamento.
7. **Mudança** só em janela, com teste de carga representativo (técnica em [escalabilidade-e-performance](../escalabilidade-e-performance/)), plano de retorno e observação por um ciclo completo.
8. **Antes de reduzir**, confirme se o gargalo era mesmo recurso: consultas ruins e índices ausentes fazem o banco parecer grande; corrigi-los é mais barato e mais seguro (ver [banco-de-dados/24-operacao-e-saude-do-banco](../banco-de-dados/24-operacao-e-saude-do-banco.md)).
9. **Bancos gerenciados com capacidade provisionada**: avaliar modelo de cobrança por consumo quando a carga for muito variável (ver [14-economia-de-modelos-de-execucao-e-servicos-gerenciados](./14-economia-de-modelos-de-execucao-e-servicos-gerenciados.md)).

### Subdimensionar: riscos e validação segura

**Riscos do subdimensionamento**: estrangulamento de CPU (latência), encerramento por falta de memória (falha), filas crescentes, saturação de rede ou disco, falha em cascata quando uma réplica menor cai e as outras absorvem a carga, e perda de reserva para evento raro (campanha, ataque, fechamento). O custo do incidente pode superar anos de economia.

**Estrutura de validação**

1. **Hipótese escrita**: "reduzir X de A para B mantém o SLO Y".
2. **Escopo pequeno**: uma fração da frota ou um ambiente espelho.
3. **Critérios de sucesso e de reversão**: latência de cauda, taxa de erro, estrangulamento de CPU, eventos de falta de memória, profundidade de filas.
4. **Janela completa**: observar ao menos um ciclo que contenha o pico, ou injetar carga equivalente.
5. **Reversão rápida e treinada**: reverter em minutos, sem redeploy complexo.
6. **Redução em degraus** (por exemplo 50% do excesso por vez), medindo a cada degrau.
7. **Registro** do menor tamanho seguro encontrado e do motivo, para a próxima revisão partir daí.

### Ciclo contínuo

```
medir  ->  recomendar  ->  triar  ->  validar  ->  aplicar  ->  verificar  ->  (repetir)
 |            |             |           |             |            |
 coleta    regras ou     por valor     canário       mudança     economia real
 com       modelo por    e risco       + SLO         rastreada   e SLO mantido
 memória   percentil
```

- **Dono**: o dono do serviço decide; um time de plataforma ou de gestão financeira fornece dados e ferramentas, não impõe corte. Quem paga vê a recomendação.
- **Visibilidade**: recomendação deve aparecer para o dono do recurso mesmo que ele não tenha aderido à automação; isso foi lição de adoção em frota grande.
- **Cadência**: automação contínua para recursos de baixo risco; revisão mensal ou trimestral para alto valor; revisão extraordinária após lançamentos, mudanças de preço ou de oferta.
- **Métricas do processo**: folga relativa por serviço, economia realizada versus recomendada, taxa de adoção, taxa de reversão, incidentes causados por ajuste, idade da última revisão.
- **Triagem por valor**: priorizar por economia mensal potencial dividida por esforço e risco (ver [11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo](./11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md)).
- **Migração automática de classes de baixo risco** (por exemplo, serviços pequenos) amplia a adoção sem custo de atenção.
- **Governança**: política de exceções com prazo (ver [07-pratica-e-governanca-de-finops](./07-pratica-e-governanca-de-finops.md)) e vínculo com alocação de custo ([05-alocacao-e-atribuicao-de-custo](./05-alocacao-e-atribuicao-de-custo.md)).
- **Efeito sobre compromissos**: ao reduzir tamanho, atualizar cobertura de compromisso para não pagar por capacidade comprometida e não usada (ver [02-modelos-de-cobranca-e-compromisso-de-capacidade](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md)).

## Checklist

**Ao planejar**

- [ ] O requisito técnico (latência, vazão, disponibilidade) está escrito e medido.
- [ ] Há coleta de CPU, memória, rede e I/O com máximo por intervalo curto.
- [ ] A janela de observação cobre os ciclos diário, semanal e mensal, e a sazonalidade conhecida.
- [ ] A meta de utilização por classe de recurso e por criticidade está definida.
- [ ] A folga de segurança está explícita (percentual e motivo) e inclui a perda do maior domínio de falha.
- [ ] A comparação de opções usa custo por unidade de trabalho medido na carga real.
- [ ] Em plataforma compartilhada, memória tem requisição igual ao limite, e todo limite de CPU tem razão registrada.
- [ ] Existe dono por recurso e cadência de revisão.
- [ ] Existe plano de validação (canário, critérios de sucesso e de reversão).
- [ ] Compromissos de capacidade serão decididos depois do ajuste.

**Ao revisar**

- [ ] A recomendação usou percentil ou máximo da janela, não média.
- [ ] A recomendação considerou memória e rede, não só CPU.
- [ ] A economia foi calculada sobre o preço realmente pago.
- [ ] A redução foi feita em degraus e com SLO monitorado por ciclo completo.
- [ ] Recursos com estado têm teste de carga e plano de retorno.
- [ ] O conjunto de trabalho de bancos e caches cabe na memória prevista.
- [ ] A soma de limites e a sobrealocação têm teto e política de despejo.
- [ ] Ambientes não produtivos foram dimensionados e agendados.
- [ ] A folga restante tem justificativa registrada.
- [ ] Cobertura de compromisso foi reavaliada após a mudança.
- [ ] A métrica de utilização e o custo unitário foram atualizados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Utilização média de CPU e memória abaixo de 20% a 30% por meses, sem motivo registrado | Dimensionar pelo percentil alto; registrar folga de segurança; reduzir em degraus |
| Recurso dimensionado pela média | Trocar por p95-p99 (CPU) e pico (memória) |
| Recomendação baseada só em CPU | Coletar memória e rede antes; combinar os sinais |
| Janela curta (duas semanas) para carga com pico mensal | Estender para um ciclo completo ou mais |
| Mutirão anual de redução que volta ao estado antigo | Transformar em ciclo contínuo com dono e cadência |
| Mesmo tamanho "padrão" para todos os serviços | Dimensionar por carga; padrões só como ponto de partida |
| Compromisso de capacidade comprado sobre recursos ainda superdimensionados | Ajustar primeiro; comprar compromisso sobre a base ajustada |
| Limite de memória igual ao uso médio | Margem sobre o pico; limite abaixo do pico mata o processo |
| Memória sobrealocada na máquina em carga crítica, sem ordem de despejo | Memória com requisição = limite; sobrealocar só carga que tolera ser encerrada |
| Recurso escolhido pelo menor preço por hora | Comparar custo por unidade de trabalho sob o SLO |
| Redução global sem canário | Aplicar em fração, com critérios de reversão |
| Reduzir banco por baixa utilização de CPU sem olhar conjunto de trabalho e I/O | Dimensionar memória pelo conjunto de trabalho; checar I/O e consultas |
| Recomendação ignorada porque o dono não vê o custo | Mostrar recomendação e custo ao dono do recurso |
| Ambiente de desenvolvimento do mesmo tamanho da produção, ligado 24 horas | Reduzir e agendar |
| Oscilação frequente de tamanho em automação | Histerese, maior valor da última janela, descida lenta |
| Economia estimada muito acima da fatura real | Recalcular sobre preço efetivo e compromissos existentes |
| Ajuste de pequenos recursos consumindo tempo de engenheiro caro | Automatizar a regra; priorizar por valor |

## Exemplo agnóstico

Pseudocódigo de recomendador de requisição (reserva) por recurso, com decaimento, percentil ponderado pela carga, ciclo longo, folga de falha e estabilização. A saída é a reserva, não um teto de CPU: usar o percentil do consumo como limite rígido estrangularia o serviço justamente nos intervalos acima dele.

```
function recomendar_requisicao(recurso, serie_de_uso, classe, tolerancia_a_falta):
    # serie_de_uso: lista de (instante, maximo_no_intervalo) em granularidade curta
    if amostras(serie_de_uso) < MINIMO or cobertura(serie_de_uso, janela_longa) < 0.9:
        return MANTER                                  # dado ausente não é uso baixo

    peso(t)   = 0.5 ^ ((agora - t) / meia_vida[classe.recurso])   # CPU ~12h, memoria ~48h
    hist      = histograma_ponderado(serie_de_uso, peso, ponderar_por_carga = true)

    if classe.recurso == "memoria":
        if tolerancia_a_falta == "minima":  base = maximo(hist)
        elif tolerancia_a_falta == "baixa": base = percentil(hist, 98)
        else:                               base = max(percentil(hist, 60), 0.5 * maximo(hist))
    else: # cpu
        if classe.tipo == "lote":           base = media_ponderada(hist)
        elif classe.sensivel_a_latencia:    base = percentil(hist, 95)   # menos tolerância, percentil maior
        else:                               base = percentil(hist, 90)

    if classe.tipo != "lote":               # pico mensal: janela longa, sem decaimento
        base = max(base, pico_do_mesmo_ponto_do_ciclo_anterior(recurso))
    if houve_estrangulamento_ou_morte_por_memoria(recurso, janela_longa):
        base = max(base, teto_vigente(recurso) * 1.2)  # uso medido estava truncado no teto antigo
    if classe.proporcional_a_carga:
        base = base * c / (c - x)                      # réplicas que sobram após o maior domínio de falha

    if classe.recurso == "cpu" and classe.sensivel_a_latencia:
        base = base / meta_de_saturacao                # ex.: 0.7
    else:
        base = base * (1 + margem(base))               # 10-15%, menor para valores grandes
    return max(recomendacoes_das_ultimas_horas + [base])   # estabiliza

function aplicar(recurso, recomend):                   # uma execução por recurso (trava ou escrita condicional)
    if recomend == MANTER: return
    atual = recurso.requisicao
    if mudanca_em_curso(recurso):
        if recomend <= atual: return                   # não abre segundo canário
        reverter_canario(recurso)                      # precisa subir: a descida em curso perde
    if recomend > atual:                               # subir: rapido, com teto
        if recomend > TETO_DE_SUBIDA * recurso.valor_aprovado:
            alertar_dono(recurso, "possível vazamento ou mudança de carga"); return
        definir(recurso, recomend)
    elif recomend < atual * 0.9 and estavel_por(recurso, ciclos = 3):
        novo = atual - 0.5 * (atual - recomend)        # descer: em degraus
        canario(recurso, novo, criterios = {latencia_p99, erros, estrangulamento, faltas_de_memoria},
                janela = ciclo_completo, reverter_se = criterios_violados)

function definir(recurso, valor):
    recurso.requisicao = valor
    if recurso.tipo == "memoria": recurso.limite = valor     # requisição = limite
    # CPU: sem limite; se houver razão registrada para um, 1,5 a 2 vezes o pico

function escolher_opcao(carga, opcoes, slo):
    for o in opcoes:
        o.vazao = medir_vazao_sustentavel(carga, o, slo)          # sob o SLO
        o.custo_unitario = (o.preco_hora + o.custos_fixos_por_hora) / o.vazao
    return argmin(opcoes, chave = custo_unitario) apos descartar quem viola slo ou exige migracao inviavel
```

Esquema neutro para o registro de folga de segurança de um serviço:

```
servico: checkout
recurso: memoria
alocado: 8 GiB
pico_30d: 5.2 GiB          # máximo, não percentil
margem_deliberada: 15%  -> alvo = 6.0 GiB
folga_alem_da_margem: 2 GiB  -> candidata a reducao
motivo_da_margem: crescimento ate a proxima revisao (90 dias) + variacao de campanha
proxima_revisao: 2026-03-01
```

## Referências

**Livros**

- Luiz André Barroso e Urs Hölzle, *The Datacenter as a Computer: An Introduction to the Design of Warehouse-Scale Machines* (1ª ed., 2009), caps. 3 e 5 (tamanho de servidor e empacotamento; perfil de utilização e energia) e cap. 6 (custo e utilização de potência) — https://courses.cs.washington.edu/courses/cse550/21au/papers/CSE550.DCAsAComputer.pdf — embasa: servidores gastam a maior parte do tempo entre 10% e 50% de CPU; servidores menores pioram o empacotamento (problema de encaixe em recipientes); capacidade instalada por potência de pico deixa recurso encalhado quando a média é bem menor.
- J.R. Storment e Mike Fuller, *Cloud FinOps*, 2ª ed., seção "Usage Reduction by Resizing (Rightsizing)", "Common Rightsizing Mistakes" e "Effects on Reserved Instances" — https://oreilly.com/library/view/cloud-finops-2nd/9781492098348 — (não aberto: citado por conhecimento consolidado; apenas o sumário foi visto em resultado de busca, sem o texto do capítulo) — embasa: dimensionamento como prática contínua; ajustar antes de comprar compromisso. A regra vem confirmada pelo guia de arquitetura de nuvem listado abaixo.

**Artigos/papers**

- Verma et al., "Large-scale cluster management at Google with Borg", EuroSys 2015, seções 3.2 (pontuação, melhor e pior encaixe, recurso encalhado) e 5.5 (reclamação de recursos) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/43438.pdf — embasa: requisição versus limite, reserva estimada com decaimento e subida rápida, cerca de 20% da carga em recurso reclamado, ajuste de margem e aumento leve de falta de memória, 3% a 5% de ganho de empacotamento do híbrido sobre o melhor encaixe, recursos compressíveis versus não compressíveis.
- Rzadca et al., "Autopilot: Workload Autoscaling at Google Scale", EuroSys 2020 — https://homepages.dcc.ufmg.br/~cunha/teaching/20221/cloudcomp/readings/10-readings/rzadca20autopilot.pdf (resumo oficial: https://research.google/pubs/autopilot-workload-autoscaling-at-google-scale/) — embasa: folga de 46% a 60% (manual) versus 23% a 31% (automático), redução de dez vezes em tarefas severamente atingidas por falta de memória, janela deslizante com meia-vida de 12 h (CPU) e 48 h (memória), estatísticas por tolerância (média para lote, p95 ou p90 conforme a sensibilidade à latência, p98, máximo), limite de CPU que só estrangula quando há disputa na máquina, margem de 10% a 15%, estabilização pelo máximo da última hora, escolha de modelo por carga, lições de adoção.

**Blogs**

- Nenhum blog foi aberto com sucesso (tentativas bloqueadas por acesso negado). Ver relatório de problemas.

**Sites/guias de referência**

- AWS Well-Architected Framework, Cost Optimization Pillar, "Select the correct resource type, size, and number" e boas práticas COST06-BP01 (modelagem de custo) e COST06-BP02 (seleção baseada em dados) — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/select-the-correct-resource-type-size-and-number.html, https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/cost_type_size_number_resources_cost_modeling.html e https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/cost_type_size_number_resources_data.html — embasa: dimensionamento iterativo ou pontual conforme custo do esforço; modelagem proporcional ao gasto; percentil alto ou máximo em vez de média; janela que cubra ciclos (duas semanas não veem pico mensal); coleta de memória; incluir licenças e operação no custo.
- AWS Compute Optimizer, "Viewing EC2 instance recommendations" e "EC2 instance metrics" — https://docs.aws.amazon.com/whitepapers/latest/cost-optimization-right-sizing/tips-for-right-sizing-your-workloads.html e https://docs.aws.amazon.com/whitepapers/latest/cost-optimization-right-sizing/identifying-opportunities-to-right-size.html (as duas URLs abertas retornaram as páginas de recomendações e de métricas do serviço de recomendação) — embasa: classificação subdimensionado, superdimensionado e otimizado por especificação; risco de desempenho como máximo entre as especificações; uso do máximo em cada intervalo de 5 minutos; recomendação sobre janela de 14 dias por padrão; memória só com coleta instalada; economia estimada em preço de tabela versus preço com compromissos. Regras de bolso de 40% por quatro semanas e 80% de margem vieram de resultado de busca sobre a orientação do mesmo fornecedor, não do texto aberto.
- Kubernetes, "Resource Management for Pods and Containers" — https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ — embasa: escalonamento pela requisição; limite de CPU por estrangulamento e de memória por encerramento do processo; soma de limites acima da capacidade como sobrealocação; classes de qualidade (Guaranteed, Burstable, BestEffort — a última parte da página não foi lida; o texto das classes foi confirmado por conhecimento consolidado).
- Google Cloud Architecture Framework, Cost optimization — https://docs.cloud.google.com/architecture/framework/cost-optimization — embasa: princípios "provisionar apenas o necessário" e "otimizar continuamente"; a página abre apenas os princípios, sem detalhar dimensionamento.
