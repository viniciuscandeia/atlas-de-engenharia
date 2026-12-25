---
assunto: observabilidade-e-operacao
topico: tracing-distribuido
resumo: "Modelo de trace e span, nomeação e granularidade, modelagem de chamadas síncronas, filas, lotes e fan-out, leitura de traces (cascata, caminho crítico) e análise agregada."
quando_ler: "ao definir quais operações viram span, ao modelar fila ou lote em um trace, ao ler um trace lento ou ao extrair métricas e mapa de dependências de traces."
relacionados: [observabilidade-e-operacao/01-fundamentos-de-observabilidade-e-operabilidade, observabilidade-e-operacao/02-instrumentacao-de-aplicacoes, observabilidade-e-operacao/03-logs-estruturados, observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/07-propagacao-de-contexto-e-correlacao-de-sinais, observabilidade-e-operacao/08-amostragem-e-controle-de-volume-de-telemetria, observabilidade-e-operacao/09-pipeline-de-telemetria, observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono, observabilidade-e-operacao/20-debugging-em-producao, observabilidade-e-operacao/25-metricas-operacionais-e-antipadroes, mensageria-e-processamento-assincrono, escalabilidade-e-performance]
---
# Tracing distribuído

## Conceitos

**Trace.** Registro estruturado de todo o trabalho feito por um sistema em nome de um iniciador (uma requisição de usuário, uma mensagem consumida, um job agendado). Todos os registros do trace compartilham um identificador de trace. O trace é a única forma de sinal que preserva a **causalidade entre componentes**: logs dizem o que aconteceu num processo, métricas dizem quanto aconteceu em agregado, o trace diz **por que este pedido específico demorou ou falhou e passando por onde**.

**Span.** Unidade de trabalho com início, fim, nome, identificador próprio, referência ao span que o causou (pai), atributos, eventos, estado e papel. Um span é, no fundo, um log estruturado com duração e posição numa árvore causal. O modelo original de tracing em larga escala descreve o trace como árvore de spans, em que cada aresta indica relação causal entre um span e seu pai; spans sem pai são raízes; um span de chamada remota carrega marcações do lado do cliente e do lado do servidor, ou seja, pode conter informação de dois hosts.

**Contexto do span.** Parte imutável do span que atravessa fronteiras de processo: identificador do trace, identificador do span, flags (por exemplo, "amostrado") e estado opaco de vendor. É o que permite criar filhos remotos e criar links. Como ele viaja entre processos é assunto de [propagação de contexto](./07-propagacao-de-contexto-e-correlacao-de-sinais.md).

**Elementos de um span**

| Elemento | Função | Quando usar |
|---|---|---|
| Nome | Classe da operação (baixa cardinalidade) | Sempre; agrupa spans na análise |
| Atributos | Pares chave/valor sobre a operação inteira | Dados que descrevem o span (identificadores, tamanhos, resultado) |
| Eventos | Anotações com carimbo de tempo dentro do span | Quando o **instante** importa (cache miss, retry, exceção, fim de fase) |
| Estado | Não definido, erro ou ok explícito | Marcar falha da operação para filtros e análises |
| Papel | Interno, cliente, servidor, produtor, consumidor | Diz como o span se relaciona com a outra ponta |
| Links | Referência causal a outros spans (mesmo trace ou outro) | Quando a causa não é um único pai: lote, fan-in, trabalho assíncrono desacoplado |

**Relações entre spans.** Há duas famílias.

- **Pai-filho (espera):** o pai espera a conclusão do filho (chamada síncrona) ou ao menos o contém no tempo. Define a árvore. Só relações pai-filho são confiáveis para análise de caminho crítico.
- **Link (causalidade sem contenção):** o span aponta para o contexto de outro sem ser seu filho. Serve quando um span tem **várias causas** (processamento de lote), quando a causa terminou antes (mensagem enfileirada, consumida horas depois) ou quando o trabalho seria longo demais para caber no mesmo trace.

**O que só um trace responde**

1. Em qual hop do caminho de **uma** requisição o tempo foi gasto (e quanto estava em paralelo, quanto em série).
2. Qual chamada é a responsável por uma falha que apareceu três níveis acima, e como o erro se propagou.
3. Quais dependências uma operação **realmente** usa em produção (inclusive dependências inesperadas) e quantas vezes cada uma é chamada por requisição (amplificação).
4. Se há chamadas seriais que poderiam ser paralelas, chamadas repetidas (N+1 entre serviços) e trabalho desperdiçado.
5. Como o tempo se divide entre trabalho útil, espera em fila e rede, para a mesma operação, comparando requisições rápidas e lentas.

Perguntas que o trace **não** responde bem: "quantas requisições falham?" (métrica), "o que o processo imprimiu?" (log), "o que a CPU fez dentro desta função?" (profiling; ver [escalabilidade e performance](../escalabilidade-e-performance/)). O trace aponta **onde** olhar; nem sempre revela a causa raiz (por exemplo, uma requisição lenta porque outras estavam na fila à frente dela só aparece se o tamanho de fila for anotado).

**Dois usos distintos.** (a) *Investigação individual*: abrir um trace específico (de um alerta, de um ticket) e ler a cascata. (b) *Análise agregada*: extrair atributos derivados de milhões de traces (latência por operação, tempo no caminho crítico, contagem de chamadas por dependência) e consultá-los como um conjunto de dados. O segundo uso é o que justifica a instrumentação consistente; o primeiro é o que a maioria das equipes usa e esgota rapidamente.

**Modelo em árvore versus modelo em grafo.** O modelo clássico é a árvore de spans, natural para chamadas síncronas. Sistemas com filas, múltiplos pais, streaming e comunicação bidirecional exigem relações causais explícitas além da hierarquia. Sistemas de tracing em larga escala evoluíram para um modelo mais geral (unidades de execução, blocos de computação, pontos instantâneos e arestas causais entre blocos) e mapeiam as APIs de instrumentação sobre ele; a razão é que um modelo de trace simples demais descarta relações causais úteis ("perda de sinal") e obriga a gambiarras. Em sistemas que usam o modelo padrão de spans, as arestas extras são os **links**.

## Regras

1. **DEVE** criar um span para cada fronteira de processo atravessada: cada chamada remota sai como span de cliente na origem e como span de servidor no destino. Porque: sem os dois lados não se separa tempo de rede e fila do tempo de processamento no destino.
2. **DEVE** dar ao span um nome de **baixa cardinalidade**: classe da operação (verbo e recurso genérico, ou rota parametrizada), nunca identificadores de instância. Os valores variáveis vão em atributos. Porque: análise agregada agrupa por nome; nomes únicos destroem o agrupamento, as consultas e os painéis.
3. **DEVE** usar uma convenção única de nomes de span e de atributos em todos os serviços, de preferência a convenção padrão aberta do ecossistema. Porque: análise entre serviços (mapa de dependências, caminho crítico agregado) só funciona se a mesma coisa tiver o mesmo nome em todo lugar.
4. **DEVE** marcar o estado do span como erro quando a operação **falhou do ponto de vista do span** (exceção não tratada, resposta de falha, timeout) e registrar a exceção como evento. Porque: sem estado de erro não há filtro "traces com erro", nem propagação de falha na leitura, nem taxa de erro derivada.
5. **DEVERIA** deixar o estado "ok" explícito apenas para casos em que se quer suprimir um erro que a convenção marcaria (por exemplo, "não encontrado" esperado). Porque: o padrão "não definido" já significa sucesso; marcar tudo como ok apaga distinções e, em alguns modelos, é irreversível.
6. **DEVE** definir atributos que a decisão de amostragem usa **na criação** do span (operação, destino, tipo de sistema). Porque: a decisão de amostragem por cabeça só enxerga o que existe quando o span nasce. Ver [amostragem](./08-amostragem-e-controle-de-volume-de-telemetria.md).
7. **DEVE** usar atributos para dados que descrevem a operação inteira e eventos para momentos dentro dela. Porque: evento tem carimbo de tempo e custo de armazenamento próprio; atributo não tem tempo e é indexável.
8. **DEVERIA** instrumentar o menor trabalho que importa: chamadas de saída (rede, banco, cache, fila), fases do processamento com duração relevante e pontos de espera (fila interna, lock, pool). Porque: spans demais produzem traces ilegíveis, caros e lentos de consultar; spans de menos escondem onde o tempo foi.
9. **EVITAR** um span por chamada de função, e especialmente por iteração de laço. Use um span para o laço com atributo de contagem de iterações (e, se preciso, eventos para exceções). Porque: centenas de spans de microssegundos poluem a cascata e multiplicam custo sem informação.
10. **DEVE** modelar mensagem assíncrona com **links** entre o span de publicação e o span de processamento, não com um trace de duração arbitrária. Pai-filho direto só em processamento de mensagem única e quando não há outro contexto ativo. Porque: um span tem um único pai; só links expressam várias causas e processamento muito posterior à publicação.
11. **DEVE** criar, para processamento em lote, **um** span de processamento do lote com um link para o contexto de criação de cada mensagem, e **um** span por mensagem quando o tempo e o erro por mensagem importam. Porque: sem os links, o trace de cada mensagem perde o consumo; sem span por mensagem, não se sabe qual mensagem falhou ou atrasou.
12. **DEVE** anotar o tamanho do lote (quantidade de mensagens) como atributo em todo span que cobre um lote, e **NÃO** anotar a quantidade em APIs de mensagem única. Porque: a contagem permite normalizar duração por item; em mensagem única ela é ruído.
13. **DEVERIA** pôr no span de lote os atributos que são iguais em todas as mensagens, e nos links os atributos que diferem por mensagem. Porque: evita duplicar dados e preserva a informação por mensagem.
14. **DEVE** ter spans de espera visíveis: tempo em fila antes do processamento (diferença entre publicação e início do processamento, anotada como atributo ou span próprio) e tempo de espera por recurso (pool de conexão, lock). Porque: sem eles a latência aparece como "tempo no serviço" e a causa real (fila) fica invisível.
15. **DEVE** registrar `trace_id` nos logs estruturados do mesmo processo (ver [logs estruturados](./03-logs-estruturados.md)) e usar o identificador de trace como chave de junção com eventos e exceções. Porque: o trace dá a posição causal; o log dá o detalhe local.
16. **DEVERIA** dividir operações muito longas em spans por fase ou por intervalo, ou usar links para encadear traces, em vez de manter um span aberto por minutos ou horas. Porque: spans e traces enormes são caros de armazenar e consultar, e podem exceder limites de ingestão.
17. **DEVE** tratar relógios de hosts diferentes como não confiáveis: nunca concluir ordem ou duração de uma aresta entre hosts sem lembrar que o cliente envia antes de o servidor receber (e o servidor responde antes de o cliente receber). Porque: o desvio de relógio faz spans filhos parecerem começar antes do pai ou chamadas seriais parecerem paralelas.
18. **DEVERIA** limitar o número e o tamanho dos atributos e anotações por span. Porque: dados de volume ilimitado ou valores grandes encarecem o trace e podem deslocar a informação estrutural.
19. **EVITAR** colocar dados pessoais ou segredos em atributos e eventos (corpo de requisição, tokens, documentos). Porque: o trace é armazenado como dado de longa retenção e acessado por muita gente.
20. **DEVERIA** usar análise agregada de traces como produto de primeira classe (conjunto de dados derivado, consultável), não só visualização de traces avulsos. Porque: a maior parte do valor de longo prazo está em padrões entre muitos traces (caminho crítico agregado, mapa de dependências, comparação de populações).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Chamada remota síncrona | Span de cliente na origem, span de servidor no destino como filho | Se o destino não é instrumentado, o span de cliente é o único; anote atributos do destino nele |
| Chamada em processo, sem fronteira | Só crie span se a duração for relevante ou houver espera/paralelismo | Use evento no span pai |
| Operação repetida em laço | Um span do laço, atributo de contagem | Um span por iteração só se cada iteração é cara e distinta (chamada remota) |
| Publicação de mensagem | Span de produtor (publicação), contexto de criação anexado à mensagem | Sem contexto na mensagem, o consumo não se liga à causa; corrija na origem |
| Consumo de mensagem única, sem contexto ativo | Span de processamento filho do contexto de criação, mais link opcional | Com contexto ativo (por exemplo, tratador de requisição já tem span): span novo como filho do ativo, mais link para a criação |
| Consumo em lote | Span de lote com links para todas as mensagens; span por mensagem com link próprio quando se precisa de erro e tempo por item | Só o span de lote, se itens são homogêneos e o erro é do lote inteiro |
| Mensagem consumida muito depois | Link (novo trace no consumidor) | Pai-filho só se o tempo total ainda cabe num trace legível |
| Fan-out paralelo (uma requisição dispara N chamadas) | N spans irmãos sob o mesmo pai, com início próximo | Se N é grande e uniforme, span agregador e amostra dos filhos |
| Fan-in (um trabalho depende de N requisições) | Links do span de agregação para os N contextos | Registrar só contagem como atributo se os N não importam individualmente |
| Retry | Um span por tentativa, sob um span "operação com retry" que contém o resultado final | Evento "retry" no span único, se a tentativa é barata |
| Cache | Atributo `hit`/`miss` no span da operação; span só da carga em caso de miss | Evento no span pai |
| Erro esperado (ex.: recurso não encontrado) | Não marcar como erro; atributo com resultado | Marcar como erro só se a convenção do protocolo o fizer |
| Investigar uma requisição lenta | Cascata, depois caminho crítico, depois comparar com trace bom | Se só há agregados, extrair conjunto de dados por operação e percentil |
| Mapa de dependências | Derivar de spans cliente/servidor com atributos do destino | Não manter diagrama manual |
| Trace lento sem span explicando | Adicionar span de espera (fila, lock, pool) ou evento | Deixar como "tempo próprio" só se o código local realmente computa |

> Nota: as convenções de nomes para spans de mensageria seguem em desenvolvimento na fonte e podem mudar. Fixe a versão do esquema e isole os nomes em um único ponto do código.

> Nota (posição minoritária): parte dos praticantes prefere representar toda a cadeia de mensagens como um **único trace** com pai-filho entre publicação e processamento, mesmo com atraso, porque a cascata única é mais fácil de ler. A posição dominante (convenções de mensageria e a prática de sistemas em larga escala) é usar links: o pai-filho só é recomendado para mensagem única; em lote e em processamento posterior, links são a única opção consistente, e o trace ficaria enorme e com duração sem sentido.

> Nota (posição minoritária): alguns defendem um modelo de trace mais rico que a árvore (grafo com arestas causais explícitas) já na instrumentação, e outros preferem a árvore + links por simplicidade e compatibilidade. O padrão aberto adota a árvore com links; adote-o salvo necessidade clara de causalidade complexa (streaming, bidirecional), caso em que a ferramenta deve suportar arestas.

## Checklist

**Ao planejar**

- [ ] Listar os iniciadores de trace (requisição externa, mensagem consumida, job agendado, tarefa em lote) e o que será a raiz de cada um.
- [ ] Definir a convenção de nomes de spans e de atributos (padrão aberto + extensões locais registradas).
- [ ] Definir quais dados descritivos entram como atributos de span e quais ficam só em log (volume, cardinalidade, dados pessoais).
- [ ] Para cada fila ou lote, decidir: link, pai-filho ou novo trace; onde está o contexto de criação na mensagem.
- [ ] Definir como o tempo de espera (fila, pool, lock) será visível.
- [ ] Definir os atributos que a amostragem precisa na criação do span.
- [ ] Definir os conjuntos de dados derivados que serão extraídos (latência por operação, tempo no caminho crítico, mapa de dependências).
- [ ] Definir limites de atributos por span, de spans por trace e de duração de span.

**Ao revisar**

- [ ] Nomes de span têm baixa cardinalidade (sem IDs, caminhos completos ou texto de consulta com valores).
- [ ] Todo span que falhou tem estado de erro e evento de exceção.
- [ ] Cliente e servidor de cada chamada remota aparecem como par ligado.
- [ ] Mensagens assíncronas têm link ao contexto de criação; lotes têm contagem e links.
- [ ] Laços não geram um span por iteração.
- [ ] Nenhum trace tem spans órfãos (pai ausente) ou spans fora do intervalo do pai por mais do que o desvio de relógio.
- [ ] Logs do mesmo processo carregam o identificador de trace.
- [ ] Atributos com dados pessoais ou segredos foram revisados.
- [ ] A cascata de um trace típico cabe numa tela (algumas dezenas de spans) e conta uma história.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Nome de span contém identificador de pedido, usuário ou texto de consulta com valores; milhões de nomes distintos | Nome vira classe da operação; valor vai para atributo |
| Cem ou mais spans por requisição, a maioria com microssegundos; cascata ilegível | Remover spans de função; agrupar laços; manter spans de fronteira e de espera |
| Traces "quebrados": fragmentos sem raiz, spans sem pai | Corrigir propagação na fronteira que perdeu o contexto (ver [propagação](./07-propagacao-de-contexto-e-correlacao-de-sinais.md)); instrumentar o serviço intermediário |
| Falhas aparecem como spans com estado normal; filtro por erro devolve quase nada | Marcar erro no span que falhou e registrar a exceção |
| Todo span marcado como "ok" | Voltar ao padrão "não definido" e marcar erro só em falha |
| Trace de processamento assíncrono com duração de horas, ocupando toda a linha do tempo | Usar link e novo trace no consumidor; spans de espera para a fila |
| Lote de mensagens aparece só no trace de uma delas | Span de lote com links para todas; contagem como atributo |
| Fila longa invisível: "tempo no serviço" alto sem causa no código | Registrar instante de publicação e início de processamento; span ou atributo de espera |
| Spans de entrada sem span do cliente correspondente (ou o inverso) | Instrumentar o lado ausente; sem isso o tempo de rede/fila não é separável |
| Atributos com métricas ou logs embutidos, centenas de atributos por span | Mover para métrica ou log; manter só o que descreve a operação |
| Atributos de alta cardinalidade ou dados pessoais indexados sem controle | Remover ou mascarar; limites por span |
| Trace usado só para visualização individual; ninguém extrai agregados | Criar conjunto de dados derivado (por operação, por trace) e painéis |
| Otimização de serviço lento que não reduz a latência de ponta a ponta | Verificar se o serviço está no caminho crítico antes de otimizar |
| Análise de caminho crítico em traces com relógios desalinhados | Tolerância de desvio, truncar/descartar spans fora do pai, ou corrigir sincronização |
| Cada equipe com seu esquema de nomes e atributos | Convenção única; verificação automática na revisão |
| Instrumentação por serviço, sem iniciadores consistentes (alguns traces começam no meio) | Definir raízes explicitamente por tipo de iniciador |
| Tempo das tentativas de retry somado num único span sem visibilidade | Um span por tentativa |
| Trace indisponível quando o incidente acontece (retenção, amostragem agressiva) | Ver [amostragem](./08-amostragem-e-controle-de-volume-de-telemetria.md) e [pipeline](./09-pipeline-de-telemetria.md) |

## Leitura de traces

**Cascata (visão de linha do tempo).** Cada span é uma barra posicionada no tempo, recuada por profundidade. Procedimento de leitura:

1. Confirme a raiz e a duração total. A duração total é o limite superior; o objetivo é explicá-la.
2. Procure **lacunas**: intervalos em que o pai está ativo e nenhum filho aparece. Lacuna é tempo próprio do pai (computação local) ou trabalho **não instrumentado**; a segunda hipótese precisa ser descartada antes de otimizar.
3. Distinga **série** de **paralelo**: filhos consecutivos sem sobreposição são série (candidatos a paralelizar se independentes); filhos sobrepostos são paralelos (só o mais longo conta).
4. Compare a duração do span de cliente com a do span de servidor correspondente: a diferença é rede, fila no destino e serialização.
5. Procure repetição: o mesmo span (mesmo nome e destino) N vezes em série indica chamada em laço (N+1 entre serviços).
6. Procure erro, retry e timeout: spans com erro, eventos de retry, spans do mesmo nome em sequência.

**Caminho crítico.** Sequência de trabalho dependente cuja duração iguala a duração de ponta a ponta. Só ela determina a latência; encurtar um span fora do caminho não reduz nada. Algoritmo para um trace de chamadas síncronas (partindo do fim do span raiz e voltando):

1. No span atual, siga o filho que **terminou por último**; ele está no caminho.
2. Recursivamente, desça nesse filho.
3. Volte para antes do início desse filho e escolha o filho que terminou logo antes (concatenando).
4. Filhos que terminaram **depois** do início do filho do caminho não são atrasos adicionais (rodavam em paralelo) e são ignorados.
5. Tempo de um span no caminho = tempo **exclusivo** (próprio, sem os filhos) quando o filho está no caminho; tempo inclusivo (com os descendentes) para decidir qual serviço olhar primeiro.

Cuidados: (a) só relações de espera (pai-filho) são confiáveis; uma relação link/fire-and-forget não pertence ao caminho (o pai não espera); (b) desvio de relógio pode fazer chamadas seriais parecerem sobrepostas e atribuir tempo ao pai; use tolerância e descarte spans claramente fora do pai; (c) encurtar um span do caminho pode **mover** o caminho para um trabalho paralelo; recalcule depois de cada mudança; (d) o ganho nunca é maior que a **folga** do próximo concorrente.

**Folga (slack).** Quanto um segmento pode alongar sem aumentar a latência de ponta a ponta, mantidos os demais. Segmentos no caminho crítico têm folga zero. Folga alta indica trabalho que pode ser adiado, reordenado ou rodar em hardware mais barato; folga zero é o que se otimiza ou paraleliza. A folga histórica de uma conexão tende a prever a folga futura, o que permite priorização ativa de trabalho de baixa folga.

**Comparação de bons e ruins.** Para localizar a causa de uma lentidão intermitente, **compare populações**, não só dois traces: selecione traces rápidos e lentos da **mesma operação** (por exemplo, a faixa dos 5% mais lentos contra o restante) e compare por span: quais spans aparecem com mais frequência, quais têm duração maior, quais aparecem só nos lentos (por exemplo, caminho de depuração ativado, retry, miss de cache, outra réplica). Busque atributos que separam as populações (região, versão, tamanho de entrada, locatário, réplica, cache hit). Atributos descritivos ricos em cada span são o que torna esse corte possível.

**Propagação de erro.** Percorra o trace da raiz até a falha mais profunda com estado de erro. O span mais profundo com erro é candidato à origem; spans acima com erro são consequência. Se um nível acima **absorve** o erro (retry bem-sucedido, fallback), o span fica sem erro: o evento de retry é a única pista. Falha que aparece como "lenta" e não como erro costuma ser timeout sem estado de erro, ou retry repetido.

**Estrutura de leitura em trace assíncrono.** Siga o link do consumidor ao produtor (e vice-versa): o intervalo entre publicação e início do processamento é o tempo em fila. Em lote, o link por mensagem identifica o contexto de cada uma; a duração do span de lote dividida pela contagem dá custo por item.

## Análise agregada

**Do trace para o conjunto de dados.** A prática de sistemas em larga escala é derivar, de cada trace completo, **atributos calculados** (colunas) e armazená-los em conjuntos de dados consultáveis: uma linha por trace (latência total, país, versão do cliente, número de chamadas remotas) e outra por elemento (uma linha por span ou por trecho). Funções de extração são sem estado, operam sobre um trace por vez e podem usar estrutura (contagem de ocorrências de um span, soma de tempo no caminho crítico entre dois pontos). Um trace só é processado quando considerado completo (gatilho: tempo desde o último span, ou marca de fim).

Atributos derivados úteis:

- duração por operação e por percentil (P50, P95, P99);
- tempo exclusivo de cada operação no caminho crítico, agregado por percentil de latência de ponta a ponta (não somar traces brutos: eventos de cauda dominam);
- número de chamadas por dependência por requisição (amplificação);
- taxa de erro por operação e por dependência;
- tempo de espera (fila, lock, pool) por operação;
- fração de traces em que um segmento está no caminho crítico.

**Mapa de dependências derivado.** Grafo de serviços (nós) e chamadas (arestas) construído a partir dos pares cliente-servidor dos spans, anotado com vazão, percentis de latência e contagem de erros por aresta. Vantagens sobre documentação manual: reflete o que ocorre em produção, inclusive dependências inesperadas e dependências compartilhadas (recursos nomeados em atributos, como tabela, fila ou bucket). Limitações: só mostra caminhos exercitados e amostrados; dependências raras ou de falha (fallbacks) podem não aparecer; dependências por mensagem exigem links.

**Descoberta de arquitetura e usos além de latência.** Traces servem para (a) descobrir quem chama quem e o grafo real; (b) atribuir custo a um iniciador (por exemplo, o custo total em chamadas de uma requisição, rede entre regiões por endpoint de origem); (c) verificar invariantes (por exemplo, leituras que deveriam usar réplica de leitura não chegam ao nó de escrita; sistemas sensíveis só se comunicam com quem deveriam); (d) QA de release (comparar a forma do trace antes e depois); (e) ranking de clientes de um serviço compartilhado por tempo gasto; (f) definição de tempos-limite de chamadas com base na distribuição observada; (g) priorização de otimização e de capacidade; (h) integrar exceções e logs por identificador de trace.

**Agregação de caminho crítico.** Cada trace dá um caminho; some o tempo de cada operação no caminho em um conjunto global e resuma por percentil de latência de ponta a ponta, apresentando em mapa de calor ou flame graph. A agregação perde a ordenação e a temporização individual; use-a para priorizar, e volte a traces individuais para entender.

**Inferência de causalidade a partir de logs.** Quando a instrumentação por spans não existe, é possível construir um modelo causal por observação empírica: tratar intervalos entre registros de log da mesma tarefa como segmentos, assumir que qualquer segmento poderia depender de qualquer outro e **rejeitar** a hipótese quando um trace a contradiz. Com milhões de requisições, a variação natural de tempo elimina relações falsas e restam happens-before, exclusão mútua e pipeline. É um recurso de último caso: custa mais dados e processamento que instrumentação explícita e depende de variação suficiente.

## Limitações

- **Coalescência e lote:** trabalho feito para várias requisições de uma vez (escrita em lote, agrupamento de operações) aparece como se pertencesse a uma só; o trace identifica um único responsável. Use links.
- **Causa raiz:** o trace localiza o componente lento, mas nem sempre a causa. Lentidão causada por outras requisições à frente na fila só aparece se o tamanho de fila e a espera forem anotados. Eventos de kernel e perfil de CPU exigem outras ferramentas.
- **Cobertura parcial:** o trace se quebra no primeiro componente não instrumentado ou que não propaga contexto; mapas de dependência e caminhos críticos ficam incompletos.
- **Amostragem:** só traces amostrados existem para análise. Para firefighting, é preciso dados frescos (minutos); análise em lote com horas de atraso serve para pós-morte.
- **Relógios:** spans entre hosts têm incerteza; a análise de caminho crítico e de ordem precisa de tolerância.
- **Carga de trabalho em lote offline:** o trace de requisição não é a unidade natural; associe o identificador a outra unidade de trabalho (partição, intervalo de chaves, shard).
- **Custo:** volume de spans e de atributos cresce com a granularidade; traces enormes consomem armazenamento e deixam a consulta lenta.
- **Modelo:** um modelo de árvore simples demais não representa múltiplos pais, filas e streaming; links e arestas explícitas são a mitigação.

## Exemplo agnóstico

Fluxo de pedido: gateway recebe a requisição, chama serviço de pedidos, que grava no banco e publica mensagens; um consumidor em lote processa mensagens em outro processo.

```
trace T1 (requisição síncrona, raiz = entrada do gateway)
  span "receber pedido"                 papel=servidor   rota=/pedidos                      [0 ms ........ 240 ms]
    span "criar pedido"                 papel=cliente    destino=servico-pedidos             [10 ........ 230]
      span "criar pedido"               papel=servidor   rota=/pedidos                      [14 ........ 226]
        span "consultar estoque"        papel=cliente    destino=servico-estoque             [20 .. 60]
        span "gravar pedido"            papel=cliente    sistema=banco  operacao=INSERT      [65 ........ 190]
          evento "retry" tentativa=2 @ 120 ms
        span "publicar pedido-criado"   papel=produtor   destino=fila.pedidos                [195 . 205]
          atributos: mensagem.id=m-91, mensagem.tamanho=1.2KB
          (contexto do span anexado à mensagem m-91)

trace T2 (processamento de lote, raiz = recebimento do lote pelo consumidor)
  span "processar fila.pedidos"         papel=consumidor lote.tamanho=3   estado=erro     [t0 ...... t0+800 ms]
    links: [contexto de m-91, contexto de m-92, contexto de m-93]    (um link por mensagem)
    atributos: espera_em_fila_p95=4.2s   (início do processamento - publicação)
    span "processar mensagem"           link->m-91                  [t0+10 .. t0+200]
    span "processar mensagem"           link->m-92                  [t0+210 .. t0+400]
    span "processar mensagem"           link->m-93   estado=erro    [t0+410 .. t0+790]
      evento "excecao" tipo=falha-de-validacao

(span sem estado = "não definido", que já significa sucesso; só a falha é marcada)
```

Leitura de T1: duração total 240 ms. Caminho crítico (de trás para frente): publicar (195–205) → gravar pedido (65–190, tempo exclusivo alto) → consultar estoque (20–60) em série. "Consultar estoque" e "gravar pedido" são seriais; se forem independentes, paralelizá-los reduz até ~40 ms. O evento de retry dentro de "gravar pedido" explica metade da duração.

Leitura de T2: mensagens m-91..m-93 são processadas em série dentro do lote; o span de lote tem link para as três, e cada span por mensagem aponta para o contexto de criação da sua. O erro em m-93 leva o span de lote ao estado de erro. A espera em fila de 4,2 s não aparece em T1 (acabou antes) e só é visível pela diferença entre publicação e início do processamento.

Pseudocódigo de criação do span de lote:

```
function processarLote(mensagens):
    links = [ contextoDe(m) para cada m em mensagens ]        // criados na criação do span
    span = iniciarSpan("processar " + destino, papel=consumidor, links=links,
                       atributos={ "lote.tamanho": mensagens.tamanho, "destino": destino })
    para cada m em mensagens:
        filho = iniciarSpan("processar mensagem", pai=span, links=[contextoDe(m)])
        tente:
            tratar(m)
        capture erro:
            filho.registrarEvento("excecao", erro)
            filho.estado = ERRO
            span.estado = ERRO
        finalmente:
            filho.encerrar()
    span.encerrar()
```

Esquema de conjunto de dados derivado (uma linha por trace):

```
trace_dataset(
  trace_id, operacao_raiz, inicio, duracao_total_ms, tem_erro,
  num_chamadas_remotas, num_spans,
  tempo_critico_por_operacao  -- map<operacao, ms exclusivos no caminho crítico>
)
service_edge(
  servico_origem, servico_destino, operacao, janela_minuto,
  vazao, latencia_p50, latencia_p95, latencia_p99, erros
)
```

## Referências

**Livros**

- Parker, Spoonhower, Mace, Isaacs, *Distributed Tracing in Practice*, visão geral (instrumentação, coleta e análise; sobrecarga e amostragem; melhoria de desempenho e resposta a regressões) — https://www.microsoft.com/en-us/research/publication/distributed-tracing-in-practice/ — embasa: escopo de um tracing completo (instrumentação, coleta, análise) e uso para desempenho de base e regressões.
- Yuri Shkuro, *Mastering Distributed Tracing*, cap. 9 (grafos de serviço, análise de caminho crítico) e cap. 12 (mineração de dados e extração de atributos de traces) (não aberto: citado por conhecimento consolidado) — embasa: grafos de serviço anotados com vazão, latência e erro; pipeline de extração de atributos de traces. Confirmado de forma independente por Kaldor et al. (extração de atributos por trace) e pelo blog da Uber (agregação de caminho crítico), abaixo. Sumário e títulos de capítulo conferidos apenas por resultados de busca do editor.

**Artigos/papers**

- Sigelman et al., *Dapper, a Large-Scale Distributed Systems Tracing Infrastructure* (2010) — https://static.googleusercontent.com/media/research.google.com/en//archive/papers/dapper-2010-1.pdf — embasa: modelo de árvore, spans e anotações; contexto que acompanha chamadas assíncronas; casos de uso (caminho crítico, dependências, custo); limitações (coalescência, lote, causa raiz, relógios); texto lido a partir do PDF.
- Sigelman et al., página do artigo — https://research.google/pubs/dapper-a-large-scale-distributed-systems-tracing-infrastructure/ — embasa: metas de baixo overhead, transparência e implantação ampla.
- Kaldor et al., *Canopy: An End-to-End Performance Tracing and Analysis System* (SOSP 2017) — https://cs.brown.edu/~jcmace/papers/kaldor2017canopy.pdf — embasa: trace modelado (unidades de execução, blocos, pontos, arestas), limitações do modelo de árvore para filas e múltiplos pais, conjuntos de dados e extração de atributos; texto lido a partir do PDF.
- Facebook Research, página do Canopy — https://research.facebook.com/publications/canopy-end-to-end-performance-tracing-at-scale/ — embasa: escala (bilhões de traces/dia) e derivação de atributos.
- Chow et al., *The Mystery Machine* (OSDI 2014), página — https://www.usenix.org/conference/osdi14/technical-sessions/presentation/chow — embasa: modelo causal inferido de logs por refutação de hipóteses (somente o resumo foi aberto).
- Resumo do artigo *The Mystery Machine* — https://blog.acolyer.org/?p=1205 — embasa: segmentos, relações happens-before/exclusão mútua/pipeline, caminho crítico, folga, comparação dos 5% mais lentos (fonte secundária).
- Resumo do artigo *Canopy* — https://blog.acolyer.org/2017/11/22/canopy-an-end-to-end-performance-tracing-and-analysis-system/ — embasa: evolução do modelo e extração de atributos (fonte secundária).

**Blogs**

- Uber Engineering, *CRISP: Critical Path Analysis for Microservice Architectures* — https://www.uber.com/blog/crisp-critical-path-analysis-for-microservice-architectures/ — embasa: algoritmo de caminho crítico, tempo inclusivo e exclusivo, agregação por percentil, relação de espera versus não espera, limitações (relógios, amostragem).
- Honeycomb, *How Are Structured Logs Different from Events?* — https://www.honeycomb.io/blog/how-are-structured-logs-different-from-events — embasa: evento como registro do trabalho de uma unidade, ligação com a prática de spans como eventos ricos (fonte periférica).

**Sites/guias de referência**

- OpenTelemetry, conceitos de traces — https://opentelemetry.io/docs/concepts/signals/traces/ — embasa: elementos do span, contexto, atributos, eventos, links, estado e papel.
- OpenTelemetry, especificação da API de traces — https://opentelemetry.io/docs/specs/otel/trace/api/ — embasa: nomes de baixa cardinalidade, regras de estado, links na criação, papéis de span.
- OpenTelemetry, convenções semânticas de spans de mensageria — https://opentelemetry.io/docs/specs/semconv/messaging/messaging-spans/ — embasa: links versus pai, lote, nomes, spans de criação, envio, recebimento, processamento e confirmação.
- W3C, *Trace Context* — https://www.w3.org/TR/trace-context/ — embasa: definição de trace-id e identificador do span pai.
- Jaeger, terminologia — https://www.jaegertracing.io/docs/2.23/architecture/terminology/ — embasa: span como unidade de trabalho, trace como grafo acíclico, referências do formato legado versus links.
- Grafana Tempo, boas práticas de instrumentação — https://grafana.com/docs/tempo/latest/set-up-for-tracing/instrument-send/best-practices/ — embasa: limites de tamanho de spans e traces, divisão de operações longas, quantidade de spans e atributos, o que evitar.
