---
assunto: escalabilidade-e-performance
topico: antipadroes-e-limites-de-escalabilidade
resumo: Catálogo dos padrões de projeto que fazem um sistema parar de escalar (serialização, custo superlinear, I/O em laço, limites duros, sincronização, chaves quentes, otimização errada) com sinais de reconhecimento e perguntas de revisão por camada.
quando_ler: ao revisar um projeto ou código antes de comprometer a arquitetura com uma meta de crescimento, ou ao investigar um sistema que não escala quando se acrescentam nós.
relacionados: [escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/05-profiling, escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, escalabilidade-e-performance/11-escala-vertical-e-horizontal, escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/23-elasticidade-e-autoscaling, escalabilidade-e-performance/24-capacity-planning, escalabilidade-e-performance/25-prevencao-de-regressoes-de-desempenho, banco-de-dados/11-acesso-a-dados-pela-aplicacao, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/18-sharding, resiliencia-e-tolerancia-a-falhas, concorrencia-e-estado, multi-tenancy, mensageria-e-processamento-assincrono]
---
# Antipadrões e limites ocultos de escalabilidade

## Conceitos

**Antipadrão de escalabilidade** é uma prática recorrente de projeto ou de código que funciona com carga baixa e passa nos testes, mas faz o custo por unidade de trabalho crescer mais depressa que a carga, ou fixa a capacidade total em um recurso que não se multiplica ao acrescentar nós. Costuma ser introduzida por inércia (a forma intuitiva de escrever), por herança (projeto que funcionava em um ambiente com latência e capacidade diferentes) ou por acréscimo gradual de funcionalidades em um desenho inicialmente limpo.

**Por que não aparecem em teste.** Simular usuários, padrões de acesso e volumes de dados reais em ambiente de teste é difícil; o comportamento sob carga real só se observa de fato em produção. Teste de carga continua obrigatório para obter linha de base, mas o projeto deve prever instrumentação e correção em produção.

**Modelo mental: capacidade efetiva e custo marginal.** A capacidade de um sistema é o mínimo, ao longo do caminho de uma requisição, das capacidades de cada recurso que ela usa, medidas na mesma unidade de trabalho. Escalar é fazer cada recurso crescer com a carga. Há três maneiras de falhar:

1. **Teto fixo:** algum recurso do caminho não cresce quando se acrescentam nós (recurso compartilhado único, serialização, limite de plataforma, chave quente).
2. **Custo superlinear:** o trabalho por requisição cresce com o tamanho dos dados, do resultado, do número de nós ou de itens (varredura total, operação quadrática, fan-out sem teto, coordenação todos-com-todos).
3. **Custo fixo alto por chamada:** o sistema paga latência, conexão, serialização ou alocação repetidamente por algo que deveria ser pago uma vez (I/O em laço, instanciação repetida, busca repetida do mesmo dado).

A esses se soma uma quarta família, **decisão errada de otimização:** gastar esforço (e complexidade) em um componente que não é o gargalo, mascarar um defeito com cache, ou construir infraestrutura de escala que nenhuma carga justifica.

**Famílias do catálogo (usadas na tabela de Antipadrões):**

| Família | Mecanismo | Exemplos |
|---|---|---|
| A. Teto fixo | Capacidade não cresce com nós | Recurso compartilhado único; ponto de serialização ("ponte de pista única"); chave ou partição quente; estado local escondido; limites duros de plataforma |
| B. Custo superlinear | Trabalho por pedido cresce com N | Trabalho proporcional ao total; operação quadrática acidental; resultados sem limite; fan-out sem teto; coordenação todos-com-todos |
| C. Custo por chamada | Overhead pago repetidamente | I/O síncrono bloqueante; E/S em laço; instanciação de objetos compartilháveis a cada uso; busca repetida do mesmo dado |
| D. Sincronização de carga | Eventos coincidentes criam picos | Tarefas periódicas alinhadas; expiração simultânea; reinício simultâneo |
| E. Otimização errada | Esforço no lugar errado | Otimizar componente que não é o gargalo; cache como muleta; complexidade de escala sem demanda; trabalho pesado no caminho de atendimento |

**Limites duros de plataforma** são tetos que não dependem do desenho lógico: número de conexões aceitas por um armazenamento, descritores de arquivo e threads por processo, portas efêmeras disponíveis para conexões de saída atrás de tradução de endereços, cotas e taxas de serviços gerenciados, tamanho de tabelas de roteamento. Eles costumam ser descobertos só em produção porque o ambiente de teste usa poucas instâncias e poucas conexões. Regra de bolso: **toda relação "muitos-para-um" ou "muitos-para-poucos" é um limite oculto** — conexões por instância multiplicadas pelo número de instâncias, clientes por servidor, nós por coordenador.

**Escalabilidade não é eficiência.** Um sistema pode escalar quase linearmente porque seu custo fixo por unidade é enorme: acrescentar nós paraleliza o desperdício. A métrica COST (configuração que supera uma única thread competente) formaliza o ponto: se são necessários centenas de núcleos para superar uma implementação simples de uma só thread, a escala é evidência de sobrecarga, não de boa engenharia. Uma otimização que remove sobrecarga paralelizável pode até piorar a curva de "speed-up" enquanto melhora o desempenho absoluto em toda configuração. Portanto, avaliar escala sempre em conjunto com desempenho absoluto (ver [Leis de escalabilidade](./03-leis-de-escalabilidade-e-teoria-de-filas.md) e [Metodologias de análise](./04-metodologias-de-analise-de-desempenho.md)).

## Regras

1. **DEVE** escrever, para cada operação do caminho crítico, sua ordem de crescimento em função das variáveis que mudam (dados totais, itens por pedido, usuários, nós, tamanho do resultado) e rejeitar em revisão qualquer termo superlinear sem teto explícito. Porque: custo que cresce mais rápido que a carga garante um ponto de ruptura; só a escrita explícita o revela antes da produção.
2. **DEVE** identificar, por camada, o recurso compartilhado único (armazenamento primário, fila, coordenador, lock global, sequência, relógio, serviço de identidade) e declarar sua capacidade máxima e o plano para ultrapassá-la. Porque: uma camada elástica à frente de um recurso fixo só transfere a fila para o recurso fixo.
3. **DEVE** manter o trabalho por requisição proporcional ao pedido, não ao total armazenado: acesso por índice ou chave, paginação, janela de tempo, agregados incrementais. Porque: varrer o total funciona com 10 mil linhas e falha com 100 milhões, sem aviso.
4. **DEVE** impor teto a todo resultado, fan-out, lote, profundidade de recursão e tamanho de payload (limite padrão, máximo rígido, paginação obrigatória para consultas abertas). Porque: um único pedido sem limite pode consumir os recursos de todos os outros.
5. **DEVE** tornar o número de chamadas remotas por requisição independente do tamanho dos dados: busca em lote, junção no armazenamento, endpoint que devolve o agregado necessário. Porque: uma chamada por item multiplica latência e conexões pelo número de itens (por exemplo, 45 consultas em uma única operação de listagem).
6. **DEVE** reutilizar objetos que encapsulam conexões ou recursos externos (clientes de rede, clientes de armazenamento, pools) durante toda a vida do processo, desde que seguros para uso concorrente. Porque: criar e destruir um por requisição esgota portas, descritores e conexões e gasta tempo de inicialização.
7. **DEVE** listar os limites duros da plataforma (conexões, descritores, threads, portas de saída, cotas, taxas) e calcular o consumo previsto na carga-alvo multiplicado pelo número de instâncias, incluindo o pico de escala. Porque: o teto "muitos-para-um" cresce com a própria elasticidade que foi construída.
8. **DEVE** usar E/S assíncrona (ou pool dimensionado) em toda chamada de rede ou disco do caminho de atendimento, e tratar bibliotecas que bloqueiam internamente como risco de cadeia bloqueada. Porque: threads bloqueadas esperando E/S fazem a fila de entrada crescer, e a falha aparece como tempo esgotado sob carga moderada.
9. **DEVE** adicionar jitter determinístico por instância a toda tarefa periódica, expiração e reinício agendado; evitar horários redondos coincidentes. Porque: instâncias sincronizadas geram picos de carga idênticos no mesmo segundo; espalhar o trabalho permite atender a mesma carga com menos capacidade.
10. **DEVE** medir a distribuição real de acesso por chave (cabeça da distribuição, não a média) e dimensionar o particionamento pelos poucos itens mais acessados. Porque: o desempenho é limitado pela partição que recebe a chave mais quente; acrescentar partições não ajuda esse caso.
11. **DEVE** evitar chaves de inserção monotônicas (data/hora, sequência) como único critério de colocação quando a taxa de escrita for alta; usar bucket por hash, chave composta ou múltiplos destinos de escrita consolidados depois. Porque: todas as escritas disputam o mesmo ponto físico, que vira ponte de pista única.
12. **DEVE** manter o estado de sessão e de trabalho fora dos nós de atendimento (ver [Serviços stateless](./12-servicos-stateless-e-externalizacao-de-estado.md)); onde houver estado local inevitável (cache em processo, arquivo temporário, afinidade), declará-lo e dimensioná-lo. Porque: estado local escondido limita a elasticidade, força afinidade e transforma cada nó novo em cache frio.
13. **DEVE** separar dados com padrões de uso diferentes (logs e telemetria, filas, blobs, dados transacionais, cache) em armazenamentos ou recursos isolados. Porque: gravações sequenciais intensas de logs competem com acesso aleatório transacional pelo mesmo recurso e o saturam.
14. **DEVE** mover trabalho intensivo de CPU ou de memória para fora do caminho de atendimento, com fila e consumidores dimensionados separadamente; trabalho em threads de fundo do mesmo processo também consome o recurso do atendimento. Porque: "assíncrono" no mesmo processo não elimina custo, apenas o adia dentro do mesmo recurso.
15. **DEVE** dimensionar o armazenamento e as dependências para a carga que sobrevive sem o cache, ou ter proteção explícita (limite de taxa, descarte de carga, dado obsoleto) quando o cache falha ou está frio. Porque: o cache vira peça crítica sem ninguém decidir; dependências reduzidas à carga filtrada pelo cache caem na primeira falta de acerto.
16. **DEVERIA** comparar o desempenho absoluto de cada componente com uma implementação simples de linha de base (uma thread, um nó) antes de justificar a escala horizontal por complexidade. Porque: sem a comparação, não se distingue escala real de sobrecarga paralelizada.
17. **DEVERIA** testar com dados e distribuição em escala de produção (volume, cardinalidade, assimetria), plotando tempo contra tamanho da entrada para detectar curvas quadráticas; uma transformação (raiz do tempo contra tamanho) torna a relação quadrática uma reta. Porque: operações quadráticas acidentais passam no teste com entradas pequenas e dominam quando os dados crescem lentamente.
18. **DEVERIA** projetar para um múltiplo da carga atual, implementar para uma fração desse múltiplo e provisionar para o que a demanda imediata exige (ordem de grandeza comum: projetar para 20 vezes, implementar para 3, provisionar 1,5). Porque: projetar demais gera complexidade que é ela mesma um limite; projetar de menos impede a evolução.
19. **DEVERIA** evitar coordenação síncrona entre todos os nós (consenso para cada operação, broadcast de invalidação, bloqueio distribuído no caminho comum); preferir particionar por dono, coordenar só nos limites e relaxar restrições temporais onde o negócio tolera. Porque: o custo de coordenação cresce com o número de participantes e anula o ganho de acrescentar nós.
20. **EVITAR** colocar processamento pesado dentro do armazenamento compartilhado (formatação, cálculo de apresentação, regras de negócio extensas), mantendo nele o que ele faz melhor (filtro, agregação, junção). Porque: o armazenamento é um recurso compartilhado e difícil de escalar horizontalmente; gasta ciclos que deveriam servir leituras e escritas.
21. **EVITAR** o oposto: buscar tudo "para o caso de precisar" e filtrar na aplicação. Porque: extrai e transmite muito mais dados do que a resposta usa (por exemplo, 280 KB lidos para devolver 14 bytes) e satura rede e armazenamento.
22. **EVITAR** repetir tentativas de forma imediata e sem decaimento quando um limite é atingido (portas esgotadas, cota excedida). Porque: a insistência mantém a exaustão; ver [resiliência](../resiliencia-e-tolerancia-a-falhas/) para retry storm.
23. **EVITAR** cache como remendo para um custo que devia ser eliminado no projeto (consulta sem índice, N consultas por pedido, resultado sem limite). Porque: o cache esconde o defeito, cria comportamento bimodal (acerto contra falha) e transfere a falha para o momento da perda do cache.
24. **EVITAR** criar infraestrutura de escala (partição, mensageria, múltiplas regiões) sem demanda medida que a exija. Porque: complexidade é inimiga da escalabilidade; cada peça adicional é nova fonte de coordenação, limite e falha.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O custo por pedido depende do volume total de dados | Introduza acesso indexado, janela, paginação ou agregado incremental | Se inevitável (relatório), execute como lote fora do caminho de atendimento com recurso próprio |
| O resultado ou fan-out não tem teto natural | Imponha limite padrão e máximo rígido com continuação por cursor | Rejeite o pedido com erro explícito em vez de aceitar sem limite |
| Uma operação faz uma chamada por item | Agrupe em chamada única (lote, junção, endpoint agregador) | Se os itens forem independentes e poucos, paralelize com teto de concorrência |
| Chamadas em lote ficam grandes demais | Fixe tamanho máximo de lote e busque só campos necessários | Separe dados frequentes de dados raros (duas visões) |
| Dados de uso diferente compartilham armazenamento | Separe por padrão de acesso (log, fila, blob, transacional) | Se o custo operacional de separar for alto, isole ao menos por recursos (cota, pool) |
| A camada de atendimento escala e o armazenamento não | Calcule o teto do armazenamento; reduza trabalho (cache, lote, réplica de leitura) e planeje particionar antes de precisar | Escale verticalmente só como degrau declarado, com data de revisão |
| Uma chave concentra carga desproporcional | Dividir a chave em subchaves (leituras consultam todas e agregam), replicar o item quente, ou colocar cache à frente (só ajuda leitura) | Para escrita quente, desenhar o dado para ser comutativo/agregável e consolidar depois |
| Chave de escrita é monotônica | Hash/bucket na chave, ou múltiplos destinos consolidados depois | Aceite somente se a taxa de escrita for baixa e estável |
| Conexões de saída ou de armazenamento aproximam-se de um limite | Reutilizar e agrupar conexões; limitar pool por instância; mediador de conexões; mais endereços de origem se for a causa | Reduza o número de instâncias por carga (instâncias maiores) |
| Há tarefas periódicas em muitas instâncias | Jitter determinístico por instância; eleger executor único para trabalho que não precisa de réplica | Distribua horários por hash do identificador da instância |
| Um cache sustenta a carga do armazenamento | Dimensione o armazenamento para o pior caso sem cache, ou proteja-o com limite de taxa e dado obsoleto | Aceite o risco por escrito e teste com cache desligado |
| O componente é lento e a equipe quer paralelizá-lo | Compare com a implementação simples de linha de base primeiro | Se a linha de base já é mais lenta que o requisito, paralelize |
| A meta de crescimento é incerta | Projete para ordem de grandeza maior, implemente o mínimo, e registre os limites conhecidos | Não construa a partição agora; deixe o ponto de corte documentado |

> Nota (posição minoritária): a recomendação dominante em catálogos de escala para aplicações web é "escalar horizontalmente primeiro" (clonar, separar por função e por cliente, usar máquinas comuns). A crítica baseada em COST defende o oposto como ponto de partida: antes de distribuir, demonstrar que uma implementação eficiente de nó único não basta. As duas se conciliam pela regra 16: distribuir quando a linha de base de um nó não atende, não por padrão. Outra divergência: parte da literatura de desempenho aceita deliberadamente trabalho em fila até esgotar capacidade e depois "escalar a fila"; a abordagem de estabilidade ressalta que isso só vale se o consumidor e as dependências também tiverem capacidade (capacidades desbalanceadas).

## Checklist

**Ao planejar**

- [ ] Cada operação crítica tem a ordem de crescimento escrita (por dados, por itens, por usuários, por nós).
- [ ] Os recursos compartilhados únicos estão listados com capacidade máxima e plano para superá-la.
- [ ] A distribuição esperada de acesso por chave foi estimada, com atenção ao topo (chaves quentes, grandes clientes, conteúdo viral).
- [ ] Os limites duros da plataforma foram levantados (conexões, descritores, threads, portas de saída, cotas e taxas) e multiplicados pelo número de instâncias no pico.
- [ ] Todo resultado, lote, fan-out, profundidade e tamanho de payload tem teto definido.
- [ ] Decidido onde o estado vive; nenhum nó guarda estado indispensável.
- [ ] Definido o que acontece com cache frio, indisponível ou com acerto baixo.
- [ ] Tarefas periódicas, expirações e reinícios têm dispersão (jitter).
- [ ] Meta de carga e margem estão registradas, com a data de revisão dos limites.
- [ ] Há uma implementação simples de linha de base com a qual comparar antes de adotar distribuição.

**Ao revisar**

*Cliente e borda*

- [ ] Um cliente pode causar N chamadas para uma ação (lista com detalhe por item)? Os clientes sincronizam seus relógios (polling, expiração de token, reconexão)?
- [ ] Há limite por cliente e por tenant? Um cliente grande consegue consumir a capacidade dos demais (ver [multi-tenancy](../multi-tenancy/))?

*Balanceamento e rede*

- [ ] O balanceador tem afinidade que concentra carga? Há limite de conexões ou de portas de saída? As conexões são reutilizadas?
- [ ] A comunicação entre componentes é em lote ou em muitas chamadas pequenas ([rede e comunicação](./09-desempenho-de-rede-e-comunicacao.md))?

*Aplicação*

- [ ] Alguma operação bloqueia thread em E/S? Há seção crítica global, mutex singleton ou lock coarse-grained no caminho comum?
- [ ] Algum laço faz E/S ou chamada remota? Algum objeto compartilhável é criado a cada uso?
- [ ] O trabalho de CPU pesado está no caminho de atendimento ou em consumidores separados?
- [ ] Há estrutura quadrática oculta (busca linear dentro de laço, concatenação repetida, comparação todos-com-todos, serialização repetida)?

*Cache*

- [ ] O sistema sobrevive a 0% de acerto durante o tempo de reaquecimento? A carga do armazenamento sem cache é conhecida?
- [ ] O cache esconde um custo que poderia ser eliminado (consulta sem índice, N+1)? A taxa de acerto é medida?

*Dados*

- [ ] Consultas sem limite, sem índice ou que varrem o total? Agregação feita no cliente sobre dados extraídos? Colunas desnecessárias?
- [ ] Chave de inserção monotônica? Partição ou chave quente? Dados de uso diferente no mesmo armazenamento? Detalhes em [Acesso a dados](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md) e [Sharding](../banco-de-dados/18-sharding.md).

*Mensageria e trabalho assíncrono*

- [ ] Fila sem teto de profundidade e sem consumidor dimensionado? Quem consome tem capacidade para o ritmo de quem produz?

*Plataforma e operação*

- [ ] O autoscaling consegue ultrapassar o limite do recurso compartilhado, ou só aumenta a pressão sobre ele ([elasticidade](./23-elasticidade-e-autoscaling.md))?
- [ ] O que acontece quando se acrescentam 10 vezes mais instâncias? Que limite aparece primeiro?
- [ ] Existe operação administrativa (reindexação, verificação, arquivamento, campanha de envio) que pode saturar o sistema que ela mesma mantém? O crescimento lento dos dados é monitorado?

**Pergunta de ordem de grandeza (por camada).** Para cada camada, responder por escrito: "Se a carga for 10 vezes maior, qual recurso desta camada satura primeiro, com quanto, e o que o acrescentar de nós muda?". Camada sem resposta numérica não passa na revisão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Recurso compartilhado único atrás de camada elástica.** Acrescentar instâncias não aumenta a vazão; a utilização do armazenamento, fila ou coordenador chega a 100% antes do restante | Medir e calcular o teto do recurso; reduzir demanda (lote, cache, leitura em réplica), particionar por dono, ou isolar por padrão de uso; não escalar a camada que já está à frente do gargalo |
| **Ponte de pista única.** Operações precisam passar por um ponto serializado (lock global, sequência, thread única, chamada síncrona a processo não concorrente, inserção no fim de uma estrutura ordenada); vazão estabiliza e tempo de residência explode perto da saturação | Reduzir o tempo de serviço no ponto, distribuir em vários pontos (buckets, partições) e consolidar depois; tempo de residência ≈ S/(1 − λS), então cada ms retirado de S rende mais que acrescentar nós |
| **Seção crítica global / contenção.** Desempenho cai quando se aumenta a concorrência; CPU ociosa com requisições em espera | Particionar o estado protegido, reduzir a região crítica, remover trabalho caro de dentro dela; detalhes em [concorrência e estado](../concorrencia-e-estado/) e [locks no banco](../banco-de-dados/13-locks-e-contencao-no-banco.md) |
| **Trabalho proporcional ao total.** Latência cresce com o volume de dados sem que o pedido tenha mudado; varreduras totais, contagens sobre tudo, relatório em tempo real sobre histórico completo | Acesso por chave/índice, janela, agregados mantidos incrementalmente, pré-cálculo fora do caminho de atendimento |
| **Operação quadrática acidental.** Tempo plotado contra tamanho forma uma parábola; um núcleo a 100% em laço apertado; pausas de minutos quando uma coleção cresce lentamente; a operação mantém um lock e bloqueia terceiros | Perfilar com entradas grandes ([profiling](./05-profiling/INDICE.md)); trocar busca linear aninhada por estrutura indexada; limitar tamanho da coleção; testar em volume de produção |
| **Resultados sem limite / fan-out sem teto.** Respostas e memória variam por ordens de grandeza conforme o cliente; picos de memória, tempo esgotado em consultas "abertas" | Limite padrão e máximo, paginação por cursor, rejeitar excesso explicitamente, teto de fan-out e de profundidade |
| **Chamadas em laço / E/S tagarela.** Muitas chamadas pequenas ao mesmo serviço, arquivo ou armazenamento por operação; alta latência com baixa utilização de CPU | Chamada em lote, junção no armazenamento, endpoint de recurso completo, buffer de escrita (considerando a durabilidade do que fica em memória). Detalhe de N+1 em [acesso a dados](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md) |
| **Busca excessiva (extraneous fetching).** Bytes lidos do armazenamento muito maiores que os bytes respondidos; agregação no cliente | Projeção e filtro no armazenamento, agregação onde o dado mora, paginação; monitorar a razão entre dados lidos e dados devolvidos |
| **Processamento excessivo no armazenamento (busy database).** CPU do armazenamento alta com pouco tráfego de dados; formatação e regras dentro de consultas | Mover cálculo de apresentação e regras para camada que escala horizontalmente; manter no armazenamento só o que ele faz melhor |
| **E/S síncrona bloqueante.** Filas de requisição crescem com CPU baixa; tempo esgotado e erros de indisponibilidade em carga moderada; bibliotecas que bloqueiam internamente | E/S assíncrona de ponta a ponta; cuidado com adaptadores que apenas movem o bloqueio para outra thread; aceitar síncrono só para E/S curta e sem contenção |
| **Instanciação repetida (improper instantiation).** Exceções de esgotamento de portas, descritores ou conexões; memória e coleta de lixo altas; tempo de criação domina | Instância única ou pool de objetos compartilháveis e seguros para concorrência; configurar propriedades uma vez; não reter conexões escassas além do necessário |
| **Busca repetida do mesmo dado (sem cache).** Mesma consulta executada centenas de milhares de vezes; excesso de chamadas a serviço com cota | Cache com expiração e invalidação, instrumentação de acerto/falha, proteção contra cache frio ([stampede](./18-stampede-e-modos-de-falha-de-cache.md), [fundamentos de cache](./15-fundamentos-e-camadas-de-cache.md)) |
| **Cache mascarando projeto ruim.** Sistema inviável sem cache; armazenamento reduzido à carga filtrada; um reinício derruba o armazenamento; falhas bimodais | Corrigir o custo na origem; dimensionar o armazenamento para o pior caso; testar com cache desligado; descarte de carga, dado obsoleto ou limite de taxa em fallback |
| **Estado local escondido.** Instância nova começa lenta; usuário "grudado" em um nó; perda de sessão ao reduzir; cache em processo cresce com o número de instâncias e multiplica a carga a jusante | Externalizar estado ([stateless](./12-servicos-stateless-e-externalizacao-de-estado.md)); dimensionar caches locais; reaquecer antes de receber tráfego |
| **Coordenação excessiva entre nós.** Vazão por nó cai à medida que o cluster cresce; mensagens crescem com o quadrado de participantes; consenso ou bloqueio distribuído a cada operação | Particionar por dono, coordenar em lote e nos limites, relaxar consistência onde o negócio permite ([leis de escalabilidade](./03-leis-de-escalabilidade-e-teoria-de-filas.md)) |
| **Chave ou partição quente.** Uma partição com latência e erros enquanto as demais ficam ociosas; adicionar partições não resolve; escrita concentrada em "hoje" ou no "mais recente"; cliente ou conteúdo gigante | Medir a cabeça da distribuição; subdividir chaves; replicar itens quentes; hash em chaves temporais; considerar que cache só alivia leitura ([distribuição de chaves](./14-hash-consistente-e-distribuicao-de-chaves.md), [sharding](../banco-de-dados/18-sharding.md)) |
| **Limite duro de plataforma.** Falhas intermitentes ao ultrapassar certo número de instâncias ou conexões; erros de "sem portas", "muitos arquivos abertos", "cota excedida" | Reutilizar e agrupar conexões, limitar o pool por instância e o total, mediador de conexões, acrescentar origens, pedir aumento de cota com antecedência, monitorar a utilização de cada limite |
| **Monolítico de persistência.** Todos os dados (transações, logs, filas, blobs) no mesmo armazenamento; contenção e falhas de conexão correlacionadas | Separar por padrão de acesso; armazenamentos específicos ou ao menos isolamento de recursos |
| **Ocupação do atendimento por trabalho de fundo (busy front end).** Tarefas de CPU em threads do mesmo processo; latência de requisições leves sobe com o volume das pesadas | Fila + consumidores separados, dimensionados à parte; nivelamento de carga; limite de taxa por classe |
| **Tarefas periódicas sincronizadas.** Picos regulares no início do minuto/hora/meia-noite; capacidade dimensionada para o pico de um segundo | Jitter determinístico por instância, janelas distribuídas, executor único para o que não precisa de réplica |
| **Efeito de escala "muitos-para-um".** O sistema funciona com 10 instâncias e quebra com 100 por causa de conexões, fila de espera ou coordenador comum | Calcular consumo = instâncias × uso por instância em cada recurso compartilhado; mediador, camada intermediária ou particionar o recurso |
| **Capacidades desbalanceadas.** Uma camada recebeu muita capacidade (ou autoscaling) e a camada seguinte, não | Dimensionar a cadeia inteira em conjunto; backpressure e limite de taxa na fronteira |
| **Otimização do componente errado.** Esforço grande em componente com pouca fração do tempo; melhora local sem efeito no total; ou melhora que apenas desloca o gargalo para o próximo recurso | Medir antes ([metodologias](./04-metodologias-de-analise-de-desempenho.md), [profiling](./05-profiling/INDICE.md)); lei de Amdahl; repetir a medição depois de cada correção, porque o gargalo muda de lugar |
| **Escala como prova de qualidade.** Speed-up impressionante com milhares de núcleos e desempenho absoluto inferior ao de uma thread; escalabilidade citada sem linha de base | Comparar com linha de base eficiente de nó único; só distribuir quando ela não atende |
| **Complexidade de escala sem demanda.** Partições, mensageria, múltiplas regiões ou camadas de cache sem carga medida que as justifique; cada peça introduz coordenação e novos limites | Projetar para ordem de grandeza maior, implementar o mínimo, documentar o ponto de corte e revisar com dados |
| **Ação do próprio sistema contra si (autonegação).** Campanha, promoção, reprocessamento ou operação administrativa multiplica a carga e derruba o serviço | Capacidade e limites planejados junto com lançamentos; throttling por origem; janelas e dispersão nas operações em lote |

## Exemplo agnóstico

Revisão de um endpoint "listar pedidos de um cliente com itens e preços". O texto abaixo usa pseudocódigo neutro e a planilha de crescimento que toda revisão deve produzir.

```text
-- Versão com antipadrões: custo cresce com pedidos, itens e total armazenado
function listarPedidos(clienteId):
    cliente  = repo.carregarCliente(clienteId)                 -- 1 chamada
    pedidos  = repo.todosOsPedidos()                           -- varre o total, sem limite
    pedidos  = filtrar(pedidos, p -> p.clienteId == clienteId) -- filtra na aplicação
    para cada p em pedidos:                                    -- N pedidos
        p.itens = repo.itensDoPedido(p.id)                     -- N chamadas
        para cada i em p.itens:                                -- M itens por pedido
            i.preco = servicoPreco.consultar(i.produtoId)      -- N x M chamadas remotas
    cliente_http = novoClienteHttp()                           -- instância por requisição
    ...
    retornar pedidos                                           -- sem teto

-- Planilha de crescimento (obrigatória em revisão)
-- operação                    variável dominante     crescimento          teto?
-- todosOsPedidos              total de pedidos T     O(T) por requisição  não
-- itensDoPedido (laço)        pedidos do cliente N   O(N) chamadas        não
-- consultar preço (laço)      N x M                  O(N x M) chamadas    não
-- novoClienteHttp             requisições R          R conexões abertas   limite de portas
```

```text
-- Versão corrigida: custo proporcional ao pedido, com teto e reutilização
const LIMITE_PADRAO = 20
const LIMITE_MAXIMO = 100
clienteHttp = novoClienteHttp()          -- criado uma vez no início do processo e compartilhado

function listarPedidos(clienteId, cursor, limite):
    limite  = min(limite ?? LIMITE_PADRAO, LIMITE_MAXIMO)
    pagina  = repo.pedidosDoCliente(clienteId, cursor, limite)       -- índice por (cliente, id), 1 chamada
    itens   = repo.itensDosPedidos(ids(pagina))                      -- em lote, 1 chamada
    precos  = servicoPreco.consultarEmLote(distintos(itens.produtoId)) -- 1 chamada, com cache e teto
    retornar montar(pagina, itens, precos), proximoCursor(pagina)

-- Chamadas por requisição: 3 (constante), independente de T, N e M
-- Pergunta final de revisão: com 10x mais clientes, qual recurso satura primeiro?
--   resposta numérica: índice de pedidos X ops/s, serviço de preço Y req/s, conexões de saída Z
```

Planilha de limites do sistema (uma linha por recurso compartilhado, preenchida com números do projeto):

```text
recurso                     capacidade   consumo = instâncias x uso por instância   margem   plano
conexões do armazenamento   ______       ______                                      ____     ______
portas de saída por origem  ______       ______                                      ____     ______
taxa/cota do serviço externo ______      ______                                      ____     ______
escrita na chave mais quente ______      ______                                      ____     ______
carga sem cache (pior caso) ______       ______                                      ____     ______
```

## Referências

**Livros**

- Michael T. Nygard, *Release It!* (2ª ed.), Parte 1, cap. 4 (antipadrões de estabilidade) — https://pragprog.com/titles/mnee2/release-it-second-edition/ — embasa: lista de antipadrões Integration Points, Blocked Threads, Self-Denial Attacks, Scaling Effects, Unbalanced Capacities, Unbounded Result Sets (a página abriu só o sumário e os títulos; o conteúdo de Scaling Effects, Unbalanced Capacities e Unbounded Result Sets não foi aberto: citado por conhecimento consolidado, cap. 4; as regras 4, 7 e 22 estão confirmadas em fontes abertas listadas abaixo).
- Martin L. Abbott e Michael T. Fisher, *Scalability Rules* (2ª ed.), cap. 1 "Reduce the Equation", cap. 7 "Distribute Your Work", regra 19 (relaxar restrições temporais) — https://www.bennadel.com/blog/3158-scalability-rules-50-principles-for-scaling-web-sites-by-martin-l-abbott-and-michael-t-fisher.htm — embasa: regra de relaxar restrições temporais, prioridade dos eixos X/Y/Z do cubo de escala; as regras 1 a 3 (não superengenhar, projetar para 20x/implementar para 3x/provisionar 1,5x) não foram abertas: citado por conhecimento consolidado, cap. 1, confirmado por Lampson (manter simples) e pelo guia de arquitetura de nuvem abaixo.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 6 (seção sobre cargas assimétricas e alívio de pontos quentes) — https://books.google.com.br/books?id=zFheDgAAQBAJ&pg=PA205&dq=%22skewed+workloads+and+relieving+hot+spots%22&redir_esc=y — embasa: chave quente sob particionamento por hash e divisão da chave em subchaves; a prévia abriu vazia (não aberto: citado por conhecimento consolidado, cap. 6), confirmado pelo artigo de Brooker sobre chaves quentes e pelo One Lane Bridge de Smith e Williams (chaves monotônicas).

**Artigos/papers**

- Connie U. Smith e Lloyd G. Williams, *Software Performance AntiPatterns* (WOSP 2000) — https://www.perfeng.com/papers/antipat.pdf — embasa: definição de antipadrão de desempenho; One Lane Bridge (serialização, chave monotônica, tempo de residência S/(1−λS)); Circuitous Treasure Hunt (cadeia de consultas, custo multiplicado pelo número de níveis); Excessive Dynamic Allocation (pool e compartilhamento); Blob/god class.
- Frank McSherry, Michael Isard, Derek G. Murray, *Scalability! But at what COST?* (HotOS 2015) — https://files.usenix.org/s3fs-public/cdn/hotos15-paper-mcsherry.pdf — embasa: a escala pode paralelizar sobrecarga; métrica COST; otimização que melhora o absoluto e piora a curva de speed-up; estrutura de dados trocada (tabela hash por vetor) mudando COST de ~100 para ~10 núcleos.
- Butler W. Lampson, *Hints for Computer System Design* (1983) — https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/acrobat-17.pdf — embasa: manter simples; tratar o caso normal e o pior caso separadamente; dividir recursos de forma fixa em vez de compartilhar; descartar carga (shed load).

**Blogs**

- Bruce Dawson, *O(n^2) again, now in WMI* — https://randomascii.wordpress.com/2019/12/08/on2-again-now-in-wmi/ — embasa: operação quadrática acidental que só aparece quando os dados crescem lentamente; detecção por plotagem de tempo contra tamanho; custo quadrático sob lock bloqueando terceiros; teste com entradas grandes.
- Marc Brooker, *Hot keys* — https://brooker.co.za/blog/2023/02/07/hot-keys/ — embasa: chave quente limita a escalabilidade do particionamento; o dimensionamento depende da cabeça da distribuição; para expoentes de assimetria altos o teto é limitado mesmo com infinitas chaves.
- Marc Brooker, *Metastable failures* — https://brooker.co.za/blog/2021/05/24/metastable.html — embasa: realimentação sustentadora (retry, cache, caminhos de erro lentos) como causa-raiz e operação perto do limite de estabilidade por otimização de eficiência (detalhes em resiliência).

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Performance antipatterns for cloud applications* (índice) — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/ — embasa: catálogo de antipadrões e a ideia de que testes não revelam problemas de carga real.
- Microsoft Azure Architecture Center, *Busy Front End* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/busy-front-end/ — embasa: trabalho intensivo em threads de fundo do atendimento; fila e consumidores separados; ressalva sobre o custo da fila.
- Microsoft Azure Architecture Center, *Improper Instantiation* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/improper-instantiation/ — embasa: reutilização de clientes compartilháveis; esgotamento de soquetes; ressalvas sobre objetos não seguros para concorrência.
- Microsoft Azure Architecture Center, *Chatty I/O* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/chatty-io/ — embasa: chamadas em laço, 45 consultas por operação, melhora de 410 para 3.970 requisições/min; compromisso com busca excessiva.
- Microsoft Azure Architecture Center, *Extraneous Fetching* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/extraneous-fetching/ — embasa: busca excessiva e agregação no cliente; razão entre dados lidos e devolvidos; paginação.
- Microsoft Azure Architecture Center, *Busy Database* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/busy-database/ — embasa: processamento no armazenamento compartilhado; contrapeso de não mover agregação para fora.
- Microsoft Azure Architecture Center, *Monolithic Persistence* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/monolithic-persistence/ — embasa: separar dados por padrão de uso; contenção por dados heterogêneos no mesmo armazenamento.
- Microsoft Azure Architecture Center, *Synchronous I/O* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/synchronous-io/ — embasa: bloqueio de threads, fila de entrada crescente, ressalva sobre adaptadores síncronos e sobre deslocar o gargalo.
- Microsoft Azure Architecture Center, *No Caching* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/no-caching/ — embasa: busca repetida do mesmo dado; ressalvas sobre falha do cache e aumento de carga no front end.
- Microsoft Learn, *Troubleshoot outbound connectivity issues (SNAT port exhaustion)* — https://learn.microsoft.com/en-us/azure/load-balancer/troubleshoot-outbound-connection — embasa: limite duro de portas de saída, alocação fixa por instância, reutilização e agrupamento de conexões, retry menos agressivo.
- Amazon Builders' Library, *Timeouts, retries and backoff with jitter* — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: jitter em tarefas periódicas e timers; jitter consistente por host; efeito multiplicativo de retries (detalhe em resiliência).
- Amazon Builders' Library, *Caching challenges and strategies* — https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies — embasa: cache que se torna crítico sem decisão, comportamento bimodal, dependências reduzidas à carga filtrada, cache frio.
- AWS Well-Architected Framework, *Performance efficiency pillar* — https://docs.aws.amazon.com/wellarchitected/latest/performance-efficiency-pillar/welcome.html — embasa: abordagem orientada por dados, monitorar, testar e revisar escolhas de recursos regularmente.
