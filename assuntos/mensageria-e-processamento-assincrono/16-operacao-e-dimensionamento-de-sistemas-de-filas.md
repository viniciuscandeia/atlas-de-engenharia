---
assunto: mensageria-e-processamento-assincrono
topico: operacao-e-dimensionamento-de-sistemas-de-filas
resumo: "Sinais de saúde (idade da mensagem mais antiga, atraso do consumidor, taxas de entrada e saída), cálculo de drenagem e de número de consumidores, escala automática estável, dimensionamento do intermediário, reprocessamento em massa e migração sem perda."
quando_ler: "ao definir métricas e alertas de uma fila ou tópico, dimensionar consumidores ou intermediário, tratar um acúmulo em produção, reprocessar um intervalo após corrigir defeito ou migrar filas e intermediário com o sistema em uso"
relacionados: [mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas, observabilidade-e-operacao, escalabilidade-e-performance, custo-e-eficiencia, infraestrutura-e-runtime]
---
# Operação e dimensionamento de sistemas de filas

Este tópico trata do que medir e de como agir em produção sobre filas e logs de mensagens. Métricas, SLO, alertas e runbooks como disciplina geral ficam em [observabilidade-e-operacao](../observabilidade-e-operacao/); escala automática e planejamento de capacidade como técnica geral ficam em [escalabilidade-e-performance](../escalabilidade-e-performance/); custo de capacidade fica em [custo-e-eficiencia](../custo-e-eficiencia/); o ambiente de execução dos consumidores fica em [infraestrutura-e-runtime](../infraestrutura-e-runtime/). Aqui entram apenas as particularidades de mensageria.

## Conceitos

**Sistema de filas como sistema de dois regimes.** Enquanto a taxa de entrada (λ) é menor que a capacidade de saída (μ), a fila fica quase vazia e a latência é o tempo de processamento. Quando λ passa de μ, a fila cresce, a latência de ponta a ponta sobe sem limite aparente e a recuperação leva mais tempo que o evento que causou o acúmulo. Depois de uma indisponibilidade de duração D, é preciso processar o acúmulo e, ao mesmo tempo, a carga nova, usando apenas a folga (μ − λ). O comportamento é bimodal: rápido e previsível de um lado, lento e difícil de recuperar do outro. Toda a operação existe para impedir a entrada no segundo regime ou sair dele rápido.

**Sinais principais.**

- **Idade da mensagem mais antiga** (age of oldest message): `agora − instante de enfileiramento` da mensagem mais antiga ainda não concluída. Em log particionado, é o atraso em tempo do consumidor: `agora − instante de produção da mensagem na posição atual do consumidor`.
- **Atraso do consumidor em unidades** (lag): `posição do fim do log − posição confirmada pelo consumidor`, por partição. Em filas tradicionais, o equivalente é a profundidade de mensagens prontas.
- **Profundidade da fila**: mensagens prontas para entrega (não entregues) e, separadamente, mensagens entregues e ainda não confirmadas (em voo).
- **Taxa de entrada (λ)** e **taxa de saída (μ)**: mensagens publicadas e mensagens confirmadas por unidade de tempo. A saída útil é a de confirmações positivas, não a de entregas.
- **Tempo de processamento por mensagem** (s), em média e em percentis altos, medido no consumidor.
- **Utilização dos consumidores**: fração do tempo em que cada consumidor tem trabalho. Perto de 100% indica que não há folga para rajadas.
- **Volume na fila de mensagens mortas** e **taxa de reentregas**: indicadores defasados de defeito, não de capacidade.

**Por que a idade supera a profundidade.** Profundidade é uma contagem sem unidade de negócio: 10 mil mensagens podem significar 2 segundos de atraso com 5 mil msg/s de vazão, ou 3 horas com 1 msg/s. A idade responde direto à pergunta que o consumidor do sistema faz: "quão defasado está o que estou processando?". Ela também se compara diretamente a um objetivo de latência e ao prazo de retenção (se a idade se aproxima da retenção, há perda iminente). Profundidade só ganha sentido quando dividida pela vazão, o que equivale a estimar a idade. A idade também é menos sensível a mudanças de tamanho de lote, de número de partições e de taxa de publicação.

**Medir a idade só da primeira tentativa.** Retentativas e mensagens que voltam à fila inflam a idade e escondem o sinal sistêmico. Registre o instante original de enfileiramento no cabeçalho da mensagem e calcule a idade de duas formas: (a) idade da primeira entrega, que detecta falta de capacidade geral; (b) idade total até a conclusão, que mostra o que o usuário sente.

**Aproximação por contagem de posições.** Quando o intermediário só expõe contagens, estime o atraso em tempo como `lag ÷ taxa de produção`. A estimativa assume taxa de produção estável; é a maior fraqueza do método. Se o intermediário guarda o instante de cada mensagem, leia o instante da mensagem na posição atual do consumidor em vez de estimar.

**Lei de Little.** `mensagens em processamento = λ × tempo médio de processamento`. Se uma dependência fica 5× mais lenta, a concorrência necessária para a mesma vazão fica 5× maior. Sem folga de concorrência, a vazão cai e o acúmulo cresce.

## Regras

1. **DEVE** tratar a idade da mensagem mais antiga (ou o atraso em tempo) como sinal principal de saúde e alertar sobre ela contra um objetivo de latência da carga de trabalho. Porque: é a única métrica que se compara direto ao que o negócio tolera e à retenção.
2. **DEVE** gravar o instante de enfileiramento original em cada mensagem (cabeçalho de metadados, não campo do negócio) e preservá-lo em retentativas e republicações. Porque: sem ele não é possível medir idade da primeira tentativa nem idade total.
3. **DEVE** medir profundidade pronta e mensagens em voo separadamente. Porque: muitas mensagens em voo apontam para consumidores travados ou confirmações que não chegam, e não para falta de consumidores.
4. **DEVE** acompanhar λ e μ lado a lado e alertar quando `λ > μ` por janela sustentada, antes de a idade explodir. Porque: o acúmulo cresce na diferença; o sinal de taxa antecipa o de idade.
5. **DEVE** alertar para a idade em relação à retenção do log (ex.: idade acima de 50% do prazo de retenção). Porque: acima de 100% as mensagens são apagadas antes de serem consumidas, e a perda é silenciosa.
6. **DEVE** medir o atraso por partição (ou por fila), nunca só o total do grupo de consumidores. Porque: uma partição presa por uma mensagem lenta ou por um intermediário defeituoso desaparece na média.
7. **DEVE** distinguir "atraso alto e caindo" de "atraso alto e estável ou subindo", além de "consumidor parado" (sem confirmar nada com atraso positivo). Porque: limiares fixos de atraso geram falsos alarmes durante rajadas e deixam passar consumidores travados com atraso baixo.
8. **DEVE** alertar para qualquer mensagem na fila de mensagens mortas e para taxa de reentrega acima da linha de base. Porque: indicam defeito de código ou de dados, que escala não resolve. Ver [09-dead-letter-queue-e-reprocessamento](./09-dead-letter-queue-e-reprocessamento.md).
9. **DEVE** calcular o tempo de drenagem antes de agir sobre qualquer acúmulo: `T = B ÷ (μ − λ)`, com `μ > λ`. Se `μ ≤ λ`, o acúmulo nunca drena e é preciso mudar μ ou λ. Porque: decide entre esperar, escalar, descartar ou isolar.
10. **DEVE** dimensionar consumidores com folga para drenar acúmulos sem sobrecarregar as dependências. Porque: capacidade igual à carga média faz toda rajada virar acúmulo permanente.
11. **DEVE** limitar a escala máxima de consumidores por (a) número de partições, em log particionado, e (b) capacidade das dependências a jusante. Porque: consumidores acima do número de partições ficam ociosos, e consumidores acima da capacidade da dependência a derrubam e ampliam o acúmulo.
12. **DEVE** escalar consumidores sobre um sinal de backlog por consumidor (ou idade), com piso dado pela taxa de entrada, subida rápida e descida lenta. Porque: backlog sozinho só mantém réplicas enquanto há fila, e o sistema se estabiliza com atraso permanente e sem folga; subir devagar prolonga o acúmulo; descer rápido provoca oscilação (flapping), rebalanceamentos e novo acúmulo.
13. **DEVE** garantir encerramento gracioso de consumidores no escalonamento para baixo: parar de buscar mensagens novas, concluir ou devolver o que está em voo, só então sair, com prazo de encerramento maior que o tempo máximo de uma mensagem. Porque: o orquestrador escolhe o consumidor a remover, mesmo no meio de uma tarefa.
14. **DEVE** ter um limite de mensagens em voo por consumidor (prefetch ou janela) finito e pequeno. Porque: confirmação automática ou janelas enormes inundam consumidores lentos, aumentam memória, e causam entregas duplicadas quando o prazo de visibilidade expira.
15. **DEVE** garantir que o tempo de processamento fique abaixo do prazo de visibilidade/confirmação, ou que o consumidor estenda o prazo periodicamente. Porque: estouro de prazo gera entrega paralela da mesma mensagem justamente em sobrecarga, o que a piora.
16. **DEVE** ensaiar o reprocessamento (reposicionamento do consumidor, redrive) em simulação ou em modo "ver sem aplicar" antes de executar. Porque: a operação é difícil de desfazer e atua sobre muitas mensagens.
17. **DEVE** garantir consumidores idempotentes antes de qualquer reprocessamento em massa. Porque: reprocessar reentrega mensagens já aplicadas. Ver [06-consumidores-idempotentes-e-deduplicacao](./06-consumidores-idempotentes-e-deduplicacao.md).
18. **DEVE** parar (ou pausar) os consumidores do grupo antes de reposicionar o ponteiro de leitura. Porque: confirmações de consumidores ativos sobrescrevem a nova posição.
19. **DEVE** dimensionar a retenção do log para cobrir `maior tempo de recuperação aceitável + tempo de detecção + tempo de correção do defeito + tempo de reprocessamento`, com margem. Porque: se o defeito for corrigido depois do fim da retenção, a mensagem não existe mais para ser reprocessada.
20. **DEVE** definir limites de tamanho/idade por fila e uma política de excesso (descartar mais antigas, rejeitar novas, desviar para fila de transbordo) conscientemente. Porque: sem limite, o intermediário esgota memória ou disco e para todas as cargas.
21. **DEVE** monitorar recursos do próprio intermediário (memória, disco livre, descritores de arquivo, rede, latência de disco, replicação) além das filas. Porque: esgotamento de disco ou memória bloqueia a publicação de todos e pode causar perda de dados.
22. **DEVE** tratar mudança de número de partições como mudança de contrato de ordem. Porque: o mapeamento chave → partição muda e a ordem por chave pode ser violada durante a transição. Ver [07-particionamento-ordem-e-grupos-de-consumidores](./07-particionamento-ordem-e-grupos-de-consumidores.md).
23. **DEVE** migrar tópicos, filas ou intermediário por etapas reversíveis, com verificação de contagem e atraso em cada etapa. Porque: migração é a operação de maior risco de perda e de duplicação de mensagens.
24. **DEVERIA**, quando o dado perde valor com o tempo e não há requisito de ordem por chave (ou cada mensagem traz o estado completo com versão), priorizar trabalho recente na drenagem de acúmulo: desviar mensagens antigas para uma fila de pendências e processar primeiro o fluxo vivo. Porque: usuários querem resultados atuais, e mensagens antigas podem estar obsoletas; fora dessas condições, o desvio aplica a mensagem antiga depois da mais nova da mesma chave ou adia sem fim trabalho que não perde valor (ver [07](./07-particionamento-ordem-e-grupos-de-consumidores.md)).
25. **DEVERIA** descartar ou expirar mensagens cujo valor expirou (deltas substituídos por sincronização completa, comandos com prazo). Porque: processá-las consome capacidade que retarda o que ainda importa.
26. **DEVERIA** isolar cargas por fila ou por conjunto de filas (por tenant, por tipo de trabalho) com consumidores e limites próprios. Porque: um único tenant ou tipo de mensagem caro cria acúmulo que atrasa todos. Ver [13-prioridade-justica-e-isolamento-de-cargas](./13-prioridade-justica-e-isolamento-de-cargas.md).
27. **DEVERIA** usar mais de uma fila ou partição por carga em vez de uma única fila gigante. Porque: uma fila costuma ser limitada ao processamento de um núcleo no intermediário, e é ponto único de contenção.
28. **DEVERIA** coletar métricas em intervalos de 15 a 60 segundos e calcular taxas sobre janelas de pelo menos quatro intervalos. Porque: intervalos curtos sobrecarregam o intermediário e taxas sobre janelas curtas oscilam.
29. **DEVERIA** propagar identificador de correlação ou de rastreamento na mensagem. Porque: falhas assíncronas atravessam hosts e só se reconstroem com o rastro.
30. **EVITAR** alertar sobre profundidade absoluta como único critério. Porque: sem a vazão a contagem não tem significado e gera falso positivo ou falso negativo.
31. **EVITAR** limiares fixos de atraso para todas as cargas. Porque: cada carga tem latência tolerada e vazão próprias; um limiar único alerta demais para umas e de menos para outras.
32. **EVITAR** escalar consumidores para tratar mensagem venenosa ou defeito. Porque: mais consumidores multiplicam retentativas inúteis e a pressão sobre dependências.
33. **EVITAR** aumentar a taxa de saída sem checar a capacidade da dependência a jusante. Porque: o acúmulo apenas muda de lugar e a dependência cai.
34. **EVITAR** rebalancear partições e consumidores em horário de pico sem limite de vazão de replicação. Porque: a cópia de dados compete com o tráfego normal e pode travar a replicação.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Idade da mais antiga acima do objetivo e `μ > λ` | Calcule `T = B ÷ (μ − λ)`; se `T` couber na tolerância, aguarde ou aumente μ moderadamente | Se `T` não couber, escale; sidelinhe antigas ou descarte só nas condições da regra 24 |
| `μ ≤ λ` sustentado | Aumente μ (consumidores, concorrência, lote) ou reduza λ (limite de taxa, back-pressure) | Aceite que o acúmulo cresce e proteja com limites e descarte |
| Atraso alto e consumidores com baixa utilização | Investigue consumidor travado, partição presa, mensagem lenta ou dependência | Atraso alto e utilização alta: falta capacidade, escale |
| Atraso concentrado em uma partição | Procure mensagem venenosa/lenta, chave quente ou líder do intermediário defeituoso | Atraso uniforme: capacidade geral insuficiente |
| Taxa de reentrega e fila de mortas subindo | Corrija o defeito, depois reprocesse | Não escale: escala não resolve defeito |
| Log particionado e consumidores = partições | Aumente partições (com plano de ordem) ou reduza o tempo por mensagem | Consumidores a menos que partições: escale consumidores |
| Fila tradicional e consumidores concorrentes | Escale consumidores até o limite da dependência | Dependência saturada: limite concorrência, não escale |
| Acúmulo enorme (idade ≫ tolerância), dados perecíveis e sem ordem por chave | Priorize fluxo recente; desvie ou descarte antigas | Dados não perecíveis ou com ordem: drene tudo, em ordem, com capacidade extra gradual |
| Defeito corrigido e mensagens ainda dentro da retenção | Reposicione o consumidor por instante, com consumidores parados e idempotência | Fora da retenção: reconstrua a partir da fonte de verdade |
| Poucas mensagens a reprocessar (conjunto conhecido) | Reenvie com redrive da fila de mortas, com taxa limitada | Muitas mensagens: reposicione o ponteiro ou use grupo de consumidores separado |
| Reprocessamento deve conviver com tráfego vivo | Use grupo de consumidores ou fila separados com taxa limitada | Pode parar o tráfego: reposicione o grupo existente |
| Precisa trocar de intermediário ou topologia | Execute em etapas. Topologia: criar destino, trocar produtores, drenar origem, aposentar. Intermediário: ponte da origem para o destino, migrar consumidores, depois produtores | Pode ter janela de parada: pare, drene, troque |
| Mensagem sem ordem exigida | Migre consumidores livremente entre origem e destino | Ordem exigida: drene a origem inteira antes de ligar o destino por chave |
| Carga muito variável com cauda longa | Escale por backlog por consumidor com subida rápida e descida lenta | Carga estável: capacidade fixa com folga |

> Nota (posição minoritária): algumas fontes de monitoramento de log particionado recomendam alertar apenas por tendência do atraso (crescente por janela) e não por valor, avaliando o estado do consumidor (parado, travado, atrasado) em vez de comparar com um número. Este tópico adota a posição dominante de alertar por idade contra um objetivo, e usa a tendência como sinal complementar de estado.

> Nota (posição minoritária): em fluxos como recebimento de pedidos, aceitar tudo e priorizar internamente pode ser melhor que rejeitar na entrada. Para a maioria das cargas, a posição dominante é limitar a taxa de entrada por cliente e aplicar back-pressure.

### Fórmulas de dimensionamento

Notação: λ = taxa de entrada (msg/s); s = tempo médio de processamento por mensagem (s); c = concorrência por consumidor; μ₁ = c ÷ s = vazão de um consumidor; u = utilização alvo (0,5 a 0,7 é um ponto de partida; use o valor que a carga em rajada tolerar); B = acúmulo (mensagens); T = tempo alvo de drenagem (s).

- Consumidores em regime: `N = ceil(λ × s ÷ (c × u))`.
- Consumidores para drenar `B` em `T`: `N = ceil((λ + B ÷ T) × s ÷ c)`. Aqui a utilização alvo vale 1 durante a drenagem; limite o resultado pela dependência a jusante e pelo número de partições.
- Tempo de drenagem com `N` consumidores: `T = B ÷ (N × μ₁ − λ)`, válido apenas se `N × μ₁ > λ`.
- Tempo de recuperação após interrupção de duração `D` com taxa constante: `T = λ × D ÷ (μ − λ)`. Se `μ = 2λ`, a recuperação dura tanto quanto a interrupção; se `μ = 1,2λ`, dura 5× a interrupção.
- Alvo de backlog por consumidor para escala automática: `B_alvo = latência_alvo × μ₁`. Se cada consumidor processa 20 msg/s e a latência tolerada é 30 s, `B_alvo = 600` mensagens por consumidor. Réplicas desejadas = `max(N em regime com a λ medida, ceil(B_total ÷ B_alvo))`. Só o segundo termo estabilizaria com fila permanente, de atraso próximo da latência alvo, e utilização 1.
- Memória em voo: `λ × s × tamanho médio da mensagem`, mais o prefetch total `N × prefetch × tamanho`.
- Banda: `taxa p95 × tamanho p95 × 1,1 × 8` bits/s, acrescida do tráfego de replicação (fator de replicação − 1) e de consumidores (grupos de consumidores × tráfego de saída).
- Armazenamento do log: `taxa de produção × tamanho médio × retenção × fator de replicação`, com 30% a 40% de folga para picos e recuperação.

## Escala automática de consumidores

1. **Sinal.** Escale por backlog por consumidor (`profundidade ÷ réplicas`) ou por idade; sempre com o piso `N` em regime calculado da taxa de entrada medida; nunca por CPU isolada em consumidores limitados por E/S, que ficam esperando dependências com CPU baixa.
2. **Limites.** Defina mínimo (cobre a carga base e a latência de arranque), máximo (partições, dependência) e, se houver escala a zero, uma condição de ativação (limiar acima de zero para sair do zero, evitando flapping em acúmulos mínimos).
3. **Assimetria.** Janela de estabilização curta ou nula na subida; janela longa na descida (minutos). Limite a velocidade de descida (por exemplo, no máximo 10% a 20% das réplicas por intervalo).
4. **Intervalo de avaliação.** Metade a um quarto do tempo que a carga tolera para reagir, mas nunca menor que o intervalo de coleta da métrica.
5. **Custo de rebalanceamento.** Em log particionado, cada mudança no número de consumidores reatribui partições e pausa o consumo. Minimize mudanças pequenas e frequentes; prefira passos maiores e menos frequentes, e atribuição incremental (cooperativa) quando existir.
6. **Falha da métrica.** Defina comportamento quando a métrica não está disponível: manter o número atual de réplicas, ou o maior entre o atual e um valor seguro. Nunca zerar por falta de dado.
7. **Tarefas longas.** Escalar para baixo pode interromper uma tarefa de minutos. Combine encerramento gracioso com prazo suficiente, ou use execução de tarefa dedicada (um job por unidade de trabalho) quando as tarefas forem longas.
8. **Efeito sobre a dependência.** O escalonador deve conhecer o teto da dependência; sem isso a escala automática é um gerador de carga contra a própria base de dados.

## Dimensionamento do intermediário

- **Retenção.** Em logs, o prazo cobre o pior cenário (ver regra 19). Em filas, defina TTL de mensagem e de fila e limites de tamanho para impedir que um consumidor parado esgote memória e disco.
- **Armazenamento.** Superprovisione disco: replicação, segmentos de log e compactação ocupam mais que o cálculo ingênuo, e o espaço pode não ser liberado rápido. Falta de disco causa indisponibilidade e risco de perda. Use armazenamento local rápido, sem sistema de arquivos distribuído compartilhado entre nós.
- **Memória.** Mantenha o limite de memória do intermediário abaixo do total, deixando pelo menos 30% para o sistema e cache de arquivos; ao atingir o limite alto, o intermediário bloqueia produtores, e vários nós oscilando perto do limite dão falsos alarmes.
- **Partições.** O número de partições define o paralelismo máximo de consumo. Dimensione por `max(vazão alvo ÷ vazão por partição do produtor, vazão alvo ÷ vazão por partição do consumidor)` e adicione folga de crescimento, porque o número não pode ser reduzido depois e aumentá-lo muda o mapeamento de chaves. Partições demais aumentam custo de replicação, tempo de recuperação após falha, uso de descritores e latência de rebalanceamento.
- **Número de filas.** Em filas tradicionais, prefira várias filas moderadas a uma gigante, e evite filas por entidade de curta duração em grande número, que custam memória e tempo de recuperação.
- **Descritores, conexões, canais.** Conexões longas e poucas; conexões separadas para publicação e consumo; limites por usuário e por host virtual em ambientes multitenant.
- **Cluster.** Número ímpar de nós (3, 5, 7); mais de uma dezena de nós sugere vários clusters. Réplicas por fila ou partição em mais da metade dos nós, não em todos.
- **Observar o próprio intermediário.** Partições sub-replicadas, tamanho do conjunto em sincronia, latência de requisição, disco, rede e alarmes de memória e disco são sinais de saúde do intermediário e precedem perdas. Uma réplica atrasada indica nó ou disco ruim.
- **Reatribuição de partições.** A cópia de dados entre nós deve ter limite de largura de banda abaixo da folga de rede, e o limite deve ser removido ao final. Se o limite ficar abaixo da taxa de escrita, a réplica nunca alcança.

## Reprocessamento em massa e reposicionamento

**Quando.** Defeito corrigido no consumidor; novo consumidor que precisa reconstruir estado; perda de efeito colateral a jusante; mudança de lógica que exige reaplicar histórico.

**Procedimento para log particionado.**

1. Confirme que as mensagens ainda estão na retenção e identifique o intervalo (por instante ou posição).
2. Garanta que o consumidor corrigido é idempotente, ou que o efeito do reprocessamento é seguro.
3. Defina como o reprocessamento passa pela deduplicação: com a mesma identidade de consumidor, as marcas antigas o tornam sem efeito; com identidade nova, ele reaplica todos os efeitos do intervalo. Reaplique só o efeito corrigido, sob identidade própria do reprocessamento. Depois, decida entre reposicionar o grupo existente ou criar um grupo novo para o reprocessamento. Grupo novo evita parar o tráfego vivo e permite reprocessar em paralelo, com a velocidade limitada.
4. Se reposicionar o grupo existente: pare todos os consumidores do grupo; execute a simulação (mostra posições novas sem aplicar); confira partições e instantes; aplique; reinicie.
5. Reposicione por instante (a partir do primeiro erro, com margem), por deslocamento relativo ou por posição explícita por partição. Posições fora do intervalo válido são ajustadas para o limite do log; verifique que isso não oculta perda.
6. Limite a taxa para não saturar dependências e para não deixar o fluxo vivo atrasado. Em grupo separado, a taxa máxima é a folga da dependência (`teto − consumo vivo`) e `T = B ÷ taxa`. No grupo existente, a taxa precisa superar λ, ou o reprocessamento nunca termina, e o tráfego vivo espera `T = B ÷ (μ − λ)`.
7. Acompanhe atraso, idade e erros durante o reprocessamento; defina critério de término e de abortar.

**Procedimento para fila tradicional.** Mensagens consumidas deixam de existir; o reprocessamento depende de ter preservado cópia (fila de mortas, fila de arquivo, log de auditoria). Redrive da fila de mortas: mova mensagens de volta à fila de origem a taxa limitada, só depois de corrigir a causa, com limite de tentativas para não recriar o ciclo. Ver [09-dead-letter-queue-e-reprocessamento](./09-dead-letter-queue-e-reprocessamento.md). Se a origem foi esvaziada, reconstrua a partir da fonte de verdade (tabela de origem, saída transacional), não da fila.

**Cuidados.** Ordem entre mensagens reprocessadas e novas pode ser violada; efeitos externos (e-mails, cobranças) precisam de chave de idempotência ou de modo "sem efeito colateral"; preserve o instante original para métricas; registre quem executou, quando e o intervalo.

## Purga, pausa e descarte

- **Pausa de consumo**: preferível à purga quando a causa é a dependência ou um defeito. Interrompe a retirada, mantém a mensagem, e o acúmulo cresce enquanto a retenção permitir. Defina quanto tempo a pausa pode durar sem violar retenção ou limites.
- **Purga**: apaga mensagens; só com decisão explícita, escopo mínimo (uma fila, um intervalo), cópia prévia quando houver dúvida e registro de auditoria. Prefira expirar por idade a esvaziar tudo.
- **Desvio de excesso**: fila de transbordo para tenants acima da taxa contratada, fila de atraso para retentativas e trabalho de baixa prioridade, fila de pendências para mensagens antigas durante a recuperação.
- **Interruptor de publicação**: parar publicações de uma origem específica (limite de taxa por cliente) é melhor do que deixar o acúmulo crescer.

## Migração de filas, tópicos ou intermediário

Princípios: o destino existe e está verificado antes do corte; nenhuma etapa apaga a origem antes de confirmar que o destino processou tudo; cada etapa é reversível.

**Migração de topologia dentro do mesmo intermediário (renomear, dividir, mudar partições).**

1. Crie a nova fila ou tópico com a configuração alvo.
2. Troque os produtores para o destino, sem escrita dupla. Produtores da mesma chave trocam juntos quando há ordem.
3. Mantenha os consumidores antigos na origem até esvaziar. A origem só está vazia depois de o último produtor ter trocado (inclusive retransmissores, agendadas e retentativas), com idade da mais antiga igual a zero e nenhuma mensagem em voo ou com atraso pendente.
4. Ligue os consumidores novos no destino: de imediato, se não há ordem por chave; só depois da drenagem da origem, se há.
5. Aposente a origem após um período de observação.
- Escrita dupla só para comparar: toda mensagem chega aos dois lados, então apenas um deles aplica efeito (o outro roda em modo sombra), ou ambos compartilham o mesmo registro de deduplicação com o mesmo identificador de mensagem.
- Se há ordem por chave, drene totalmente a origem de uma chave antes de o destino começar a processar essa chave, ou migre por partição de chave; do contrário, haverá reordenação.
- Para aumentar partições com ordem por chave: crie um tópico novo com o número desejado e migre, em vez de alterar o existente.

**Troca de intermediário.**

1. Introduza uma camada de publicação e consumo que isole o produto concreto.
2. Replique mensagens da origem para o destino (ponte unidirecional) e compare contagens e atrasos.
3. Migre primeiro os consumidores, depois os produtores (consumidores no destino enquanto a ponte ainda alimenta; depois produtores direto no destino, ponte desligada). O inverso, produtores primeiro, é aceitável quando a origem é lida por consumidores antigos que serão desligados por último.
4. Migre ou recrie as posições de leitura: traduza o ponteiro do consumidor por instante, não por posição numérica, porque posições não são comparáveis entre intermediários.
5. Mantenha idempotência durante a janela de duplicação e a possibilidade de voltar.
6. Valide com reconciliação (contagem por chave, soma de verificação por intervalo) antes de desligar a origem.

**Semântica durante a ponte.** Espere reentrega e, em alguns casos, perda de ordem global. Use chaves de idempotência e não dependa de ordem entre origens.

## Checklist

**Ao planejar**

- [ ] Há objetivo de latência (idade máxima tolerada) por carga de trabalho.
- [ ] O instante original de enfileiramento é gravado em cada mensagem.
- [ ] As métricas coletadas incluem idade da mais antiga, atraso por partição ou fila, profundidade pronta, mensagens em voo, λ, μ, reentregas e fila de mortas.
- [ ] `N` de consumidores foi calculado com a fórmula, com folga de utilização e capacidade de drenagem.
- [ ] O limite máximo de consumidores respeita partições e a capacidade das dependências.
- [ ] A regra de escala tem sinal, mínimo, máximo, janela de descida longa, limite de velocidade de descida e comportamento definido para falha da métrica.
- [ ] Consumidores encerram graciosamente, com prazo maior que o maior tempo de mensagem.
- [ ] Prefetch e prazo de visibilidade foram definidos coerentes com o tempo de processamento.
- [ ] Retenção cobre detecção + correção + reprocessamento, com margem.
- [ ] Há limites de tamanho/idade por fila e política de excesso.
- [ ] Disco, memória e descritores do intermediário foram dimensionados e há alarmes.
- [ ] Número de partições considera paralelismo futuro e o fato de não poder ser reduzido.
- [ ] Existe runbook de acúmulo: diagnóstico, cálculo de drenagem, escolha entre escalar, sidelinhar e descartar.
- [ ] Existe runbook de reprocessamento com simulação, parada de consumidores, limite de taxa e critério de término.
- [ ] Existe plano de migração em etapas reversíveis com reconciliação.

**Ao revisar**

- [ ] Os alertas se baseiam em idade ou atraso em tempo, não em profundidade bruta.
- [ ] A idade medida exclui retentativas (primeira tentativa) ou ambas são separadas.
- [ ] O atraso é por partição.
- [ ] A escala não oscila: janela de descida longa e passos controlados.
- [ ] A escala máxima não excede partições nem dependência.
- [ ] Reprocessamentos executam com idempotência e com consumidores parados quando reposicionam o ponteiro.
- [ ] Nenhuma purga ocorre sem escopo, registro e autorização.
- [ ] A fila de mortas tem alerta e dono.
- [ ] Mudanças de partições têm análise de impacto na ordem.
- [ ] A migração não apaga a origem antes de validar o destino.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Alerta "fila com mais de N mensagens" ignorado ou constantemente disparado | Trocar por alerta de idade contra objetivo de latência; manter profundidade como painel de apoio |
| Atraso baixo e tudo "verde", mas nada é confirmado | Alertar para consumidor parado (sem confirmações com mensagens pendentes) e para falta de avanço |
| Atraso médio normal e uma partição com horas de atraso | Medir e alertar por partição; investigar chave quente, mensagem lenta ou nó defeituoso |
| Escala por CPU com consumidores que esperam E/S | Escalar por backlog por consumidor ou idade |
| Número de réplicas oscila a cada minuto | Janela de estabilização longa na descida, limite de velocidade, intervalo de avaliação maior |
| Consumidores sobem sem limite e derrubam o banco de dados | Teto de escala pela dependência; limite de concorrência no consumidor; back-pressure |
| Mais consumidores que partições, metade ociosa | Limitar réplicas ao número de partições ou aumentar partições com plano de ordem |
| Escalar para baixo mata tarefas no meio | Encerramento gracioso, prazo maior que o maior tempo de mensagem, ou execução dedicada por tarefa |
| Mesma mensagem processada por dois consumidores sob carga | Alinhar prazo de visibilidade ao tempo de processamento ou estender periodicamente |
| Prefetch alto e memória do consumidor crescendo | Prefetch pequeno com confirmação manual |
| Retentativas e mensagem venenosa dominando o tráfego | Atraso exponencial, limite de tentativas, fila de mortas; não escalar |
| Uma fila única para todos os clientes e um cliente atrasa todos | Filas por carga, divisão por hash (shuffle sharding), fila de transbordo, limite de taxa por cliente |
| Acúmulo drenado em ordem antiga primeiro enquanto usuários esperam o novo | Se não há ordem por chave e o dado perde valor, desviar antigas para fila de pendências e processar o fluxo vivo primeiro; senão, mais capacidade de drenagem |
| Mensagens expiradas ainda processadas | Descartar mensagens obsoletas por idade ou versão |
| Retenção igual ao padrão e defeito descoberto depois dela | Dimensionar retenção pela fórmula; arquivar para reconstrução |
| Reposicionamento com consumidores ativos e posição sobrescrita | Parar o grupo, simular, aplicar, reiniciar |
| Reprocessamento duplicou cobranças ou e-mails | Chave de idempotência ou modo sem efeito colateral antes do reprocessamento |
| Purga total "para limpar" sem cópia | Escopo mínimo, cópia, auditoria, preferir expiração |
| Aumentar partições e ordem por chave quebrou | Criar novo tópico com o número alvo e migrar, ou aceitar a quebra só em transição |
| Disco do intermediário cheio e publicações bloqueadas | Alarme de espaço livre em margem ampla, limites por fila, disco superprovisionado |
| Troca de intermediário com corte único | Ponte, migração por etapas, reconciliação, reversão |
| Limite de reatribuição de partições acima da folga de rede | Limitar a banda e remover o limite ao final |
| Alertas só de infraestrutura, sem sinais de fila | Combinar sinais de recurso do intermediário com idade, taxas e atraso |

## Exemplo agnóstico

Fila de processamento de pedidos. Objetivo: idade da mais antiga ≤ 60 s no percentil 99 mensal.

Dados medidos: λ = 400 msg/s; s = 0,25 s; c = 4 (concorrência por consumidor); u alvo = 0,6; dependência aceita no máximo 40 consumidores; partições = 48.

```text
mu1 = c / s = 4 / 0.25 = 16 msg/s por consumidor
N_regime = ceil(lambda * s / (c * u)) = ceil(400 * 0.25 / (4 * 0.6)) = ceil(41.67) = 42
```

`N_regime = 42` excede o teto da dependência (40): é uma decisão de projeto, não de operação. Opções: reduzir `s` (otimizar, lotes), subir `u` alvo para 0,65 (`N = 39`), ou ampliar a dependência. Escolha: lotes que reduzem `s` para 0,2 s: `mu1 = 20`, `N = ceil(400*0.2/(4*0.6)) = 34`. Agora o regime cabe com folga.

Incidente: a dependência ficou fora por 10 minutos (D = 600 s), a taxa de entrada se manteve.

```text
B = lambda * D = 400 * 600 = 240000 mensagens
capacidade com N = 40: mu = 40 * 20 = 800 msg/s
T_drenagem = B / (mu - lambda) = 240000 / (800 - 400) = 600 s
```

A drenagem leva 10 minutos, e a idade da mais antiga chega a 600 s antes de cair: a fila passa cerca de 20 minutos acima de 60 s. Medido por tempo, isso cabe no 1% mensal que o objetivo tolera (432 minutos em 30 dias), mas consome parte dele. Pedidos não perdem valor e têm ordem por pedido, então não se desviam mensagens antigas. Ação: subir ao teto de 40 consumidores, drenar tudo em ordem, avisar do atraso e voltar ao regime depois. Se 10 minutos de drenagem forem inaceitáveis, o que muda é o teto da dependência ou o tempo por mensagem.

Regra de escala automática (pseudocódigo). O primeiro termo garante a folga em regime (34 réplicas para λ = 400); o segundo acrescenta réplicas para drenar:

```text
cada 15 s:
  se metrica_indisponivel: continuar    # mantém as réplicas atuais; nunca zera
  regime   = ceil(lambda_medida * s / (c * u))          # lambda_medida: média de poucos minutos
  drenagem = ceil(profundidade_pronta / (latencia_alvo * mu1))   # 30 s * 20 = 600 por réplica
  desejado = clamp(max(regime, drenagem), minimo = 6, maximo = min(particoes, teto_dependencia))
  estavel  = max(valores de desejado dos ultimos 10 min, inclusive o atual)
  se desejado > replicas_atuais:
      replicas = desejado               # sobe de uma vez
  senao se estavel < replicas_atuais:
      replicas = max(estavel, replicas_atuais - ceil(0.1 * replicas_atuais))   # desce até 10% por passo
```

Reprocessamento após correção de defeito (log particionado), em grupo separado para não atrasar o tráfego vivo:

```text
1. defeito introduzido em T0 = 14:02; corrigido e implantado em 16:30
2. intervalo: de 14:00 (margem de 2 min) até a posição de cada partição no fim da implantação
   B = 2,5 h * 400 msg/s = 3.600.000 mensagens
3. folga da dependencia = 40 (teto) - 34 (grupo vivo, limitado a 34 enquanto durar) = 6 consumidores
   taxa = 6 * 20 = 120 msg/s;  T = 3.600.000 / 120 = 30.000 s = 8 h 20 min
4. retencao = 72 h; 14:00 terá cerca de 11 h no fim do reprocessamento: dentro da retencao
5. criar o grupo "pedidos-v2-reproc-1" e simular o posicionamento em 14:00;
   conferir a lista de partições, os instantes e a posição final de cada uma
6. o consumidor deste grupo aplica só o efeito corrigido, com marca propria (reproc-1, id da mensagem),
   sem efeitos externos, e nao sobrescreve entidade alterada depois (condicao por versao
   ou recalculo da entidade a partir da origem)
7. iniciar com 6 consumidores; pausar o grupo se a idade do grupo vivo passar de 30 s
8. cada partição para ao chegar à sua posição final; terminar quando todas chegarem;
   reconciliar por contagem e remover o grupo
```

Alternativa: reposicionar o próprio grupo vivo, com ele parado, e usar os 40 consumidores: `T = 3.600.000 ÷ (800 − 400) = 9.000 s`. Termina antes, mas o tráfego vivo chega a ficar 2 h 30 min atrasado; só serve se essa parada for aceita. Limitar a taxa a 50% de μ (400 msg/s) nesse caso igualaria λ e o atraso nunca cairia.

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 6 "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: quatro sinais dourados (latência, tráfego, erros, saturação), alertar por sintomas, percentis em vez de médias, saturação e utilização-alvo, alertas acionáveis.
- Shapira, Palino, Sivaram, Petty, *Kafka: The Definitive Guide*, 2ª ed., capítulos sobre monitoramento e administração (não aberto: citado por conhecimento consolidado; ver o capítulo de monitoramento, seção de monitoramento de clientes e de atraso) — embasa: atraso do consumidor como métrica central de consumidores, monitoramento de partições sub-replicadas e do próprio intermediário; confirmado pelas demais fontes abertas abaixo (documentação do Kafka e blog do AppsFlyer na Confluent). Página do livro consultada para existência: https://oreilly.com/library/view/apache-kafka-the/9781491936153 (acesso ao texto negado).

**Artigos/papers**

- (nenhum aberto neste tópico)

**Blogs**

- Amazon Builders' Library, "Avoiding insurmountable queue backlogs" — https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs — embasa: idade da mensagem como sinal, idade da primeira tentativa, comportamento bimodal, drenagem priorizando o fluxo recente, sidelinhar antigas, filas por carga e shuffle sharding, filas de transbordo e de atraso, redrive da fila de mortas, estouro de prazo de visibilidade e Lei de Little.
- Confluent, "Apache Kafka Lag Monitoring at AppsFlyer" — https://www.confluent.io/blog/kafka-lag-monitoring-and-metrics-at-appsflyer/ — embasa: atraso em unidades versus atraso em tempo, estimativa `lag ÷ taxa de produção` e sua premissa, relação atraso × retenção, métricas por partição para localizar o líder defeituoso.

**Sites/guias de referência**

- Documentação do RabbitMQ, "Monitoring" — https://www.rabbitmq.com/docs/monitoring — embasa: profundidade pronta × em voo, taxas de publicação e entrega, métricas de nó (memória, disco, descritores), alarmes, intervalos de coleta de 30 s (15 a 30 s no Prometheus) e janelas de taxas de pelo menos quatro intervalos, latência de processamento da entrega média e p95.
- Documentação do RabbitMQ, "Production Checklist" — https://www.rabbitmq.com/docs/production-checklist — embasa: limite de memória e folga de 30% para o sistema, disco superprovisionado, cálculo de descritores e de banda, cluster com número ímpar de nós, limites por vhost e por usuário.
- Documentação do RabbitMQ, "Queues" — https://www.rabbitmq.com/docs/queues — embasa: prefetch e confirmação manual, limites de tamanho e TTL, filas longas como antipadrão e uso de várias filas.
- Documentação do Apache Kafka, "Basic Kafka Operations" — https://kafka.apache.org/43/operations/basic-kafka-operations/ — embasa: descrever atraso por partição, reposicionamento do consumidor (simulação por padrão, execução explícita, por instante, deslocamento, início, fim), consumidores parados, efeito de adicionar partições sobre chaves e impossibilidade de reduzir, reatribuição com limite de banda e verificação.
- Documentação do KEDA, "Scaling Deployments" — https://keda.sh/docs/latest/concepts/scaling-deployments/ — embasa: escala por evento, ativação 0↔1 e escala 1↔N, valor de ativação, pausa de escala, tarefas longas e encerramento gracioso.
- Documentação do KEDA, "ScaledObject specification" — https://keda.sh/docs/latest/reference/scaledobject-spec/ — embasa: intervalo de polling, período de resfriamento só para escala a zero, mínimo e máximo de réplicas, janela de estabilização de descida e comportamento de contingência quando a métrica falha.
