---
assunto: escalabilidade-e-performance
topico: servicos-stateless-e-externalizacao-de-estado
resumo: Como tornar instâncias de um serviço intercambiáveis e descartáveis, movendo para fora do processo todo estado cuja perda ou ausência cause incorreção, e como tratar o que não pode sair.
quando_ler: ao projetar uma camada de aplicação que precisa escalar horizontalmente, ao decidir onde guardar sessão, ao ver sessão pegajosa, cache local, arquivo em disco ou agendador em memória num serviço replicado, ou ao migrar um serviço de instância única para várias.
relacionados: [escalabilidade-e-performance/11-escala-vertical-e-horizontal, escalabilidade-e-performance/13-balanceamento-de-carga, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/23-elasticidade-e-autoscaling, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, identidade-e-acesso, seguranca-por-design, infraestrutura-e-runtime, arquitetura-de-clientes, concorrencia-e-estado, resiliencia-e-tolerancia-a-falhas]
---
# Serviços stateless e externalização de estado

## Conceitos

**Serviço stateless** é aquele em que nenhuma requisição depende de dados que ficaram guardados no processo, no disco local ou na memória de uma instância por causa de requisições anteriores. Todo dado necessário vem na própria requisição ou é lido de um armazenamento compartilhado. Consequência operacional: qualquer instância pode atender qualquer requisição, e qualquer instância pode ser destruída, substituída ou duplicada sem perda de correção. Esse é o critério de teste, mais útil que qualquer definição formal: **instâncias intercambiáveis e descartáveis**.

Stateless não significa "sem estado no sistema". O estado do sistema continua existindo, mas é deslocado para fronteiras onde é tratado de forma deliberada: o cliente, um armazenamento durável compartilhado, ou um componente stateful dedicado. A camada de aplicação vira computação pura sobre dados trazidos de fora. O estado "sai" do meio, onde dificulta escala, e fica nas bordas, onde há ferramentas específicas para replicar, particionar e recuperar.

**Por que a técnica existe.** Escala horizontal (ver [escala vertical e horizontal](./11-escala-vertical-e-horizontal.md)) só funciona se acrescentar uma instância aumentar a capacidade de forma proporcional. Estado local quebra isso por três vias:

1. **Roteamento forçado:** se a requisição N+1 precisa da instância que viu a requisição N, o balanceador perde liberdade e a carga fica desigual.
2. **Perda na falha:** se a instância morre, o estado morre junto; a falha de um nó vira falha visível ao usuário.
3. **Imobilidade operacional:** não se pode escalar para dentro, implantar com substituição contínua ou mover instâncias sem destruir estado de alguém.

O estilo cliente-servidor sem estado de sessão no servidor induz três propriedades: **visibilidade** (cada requisição é compreensível isoladamente, o que ajuda monitoração), **confiabilidade** (recuperar de falha parcial é mais simples) e **escalabilidade** (o servidor libera recursos logo após a resposta e não gerencia uso entre requisições). O custo declarado é **sobrecarga por interação** (o contexto se repete em cada requisição) e **perda de controle do servidor** sobre o comportamento quando o estado de aplicação mora no cliente.

### O que conta como estado escondido

Estado é qualquer informação que uma instância guarda e da qual o resultado de uma requisição futura depende. As formas mais comuns, muitas delas invisíveis no código:

| Forma | Exemplo | Por que quebra a intercambialidade |
|---|---|---|
| Sessão em memória | objeto de sessão do usuário no processo | outra instância não o encontra; a instância morta o leva |
| Cache local usado como fonte de verdade | mapa em memória com dados "carregados uma vez" | instâncias divergem entre si e do armazenamento |
| Arquivos em disco local | upload gravado em diretório local, relatório gerado e baixado depois | a requisição seguinte cai em instância sem o arquivo |
| Tarefas em andamento | job assíncrono rastreado num mapa em memória; pedido de "status" vai para outra instância | status inexistente; trabalho perdido na morte do processo |
| Agendamentos em memória | temporizador que dispara rotina periódica em cada instância | execução duplicada com N instâncias ou nenhuma após reinício |
| Contadores e limites locais | limitador de taxa por instância, contador de tentativas | o limite efetivo vira N vezes o configurado; reinício zera |
| Estado de conexão | conexão persistente bidirecional, assinaturas ativas, cursor de stream | ligado ao processo que mantém o soquete |
| Conexões e transações abertas | transação mantida aberta entre duas requisições | exige a mesma conexão física na segunda requisição |
| Configuração mutável local | flag alterada em runtime em uma instância | instâncias comportam-se de forma diferente |
| Identidade da instância | geração de IDs sequenciais locais, "eu sou o nó 3" em lógica de negócio | colisão ou dependência de topologia |
| Dados de ciclo de vida da instância | fila interna de eventos pendentes de envio | perdida em desligamento abrupto |

Regra de detecção: se reiniciar uma instância no meio do tráfego, ou enviar a mesma sequência de requisições a instâncias diferentes, mudar o resultado, há estado escondido.

### Estratégias para estado de sessão

Sessão é o conjunto de dados do usuário que persiste entre requisições. Há três lugares possíveis, mais um paliativo.

| Estratégia | Onde o estado mora | Ganho | Custo |
|---|---|---|---|
| **No cliente** | enviado em cada requisição (cookie, cabeçalho, corpo) | zero armazenamento no servidor; qualquer instância serve; sem ponto único | tamanho limitado e repetido em cada requisição (largura de banda); servidor perde controle; dado precisa ser assinado e, se sensível, cifrado; revogação difícil; versão do cliente precisa interpretar corretamente |
| **Em armazenamento compartilhado** | armazenamento de acesso rápido com expiração por tempo, externo às instâncias | qualquer instância serve; revogação e leitura imediatas; estado grande cabe | uma consulta de rede por requisição (latência); novo componente crítico para disponibilidade; dimensionamento e replicação do armazenamento passam a ser problema |
| **No banco de dados da aplicação** | sessão como dado comprometido no banco principal | durabilidade; sobrevive a falha total do cache | gera carga de leitura/escrita no banco, o recurso mais caro de escalar; limpeza de sessões abandonadas |
| **Afinidade de sessão (paliativo)** | memória da instância; balanceador reencaminha o mesmo usuário à mesma instância | nenhuma mudança na aplicação | ver abaixo; não é externalização |

Padrão recomendado em escala: **cliente guarda só um identificador opaco (ou um token autocontido pequeno), o servidor lê o resto de armazenamento compartilhado com expiração**, e a camada de aplicação trata esse armazenamento como cache de sessão reconstruível quando possível.

### Tokens autocontidos × sessão no servidor (visão de escala)

| Aspecto | Token autocontido (assinado, carrega as afirmações) | Identificador opaco + sessão no servidor |
|---|---|---|
| Consulta por requisição | nenhuma; validação por assinatura é local e barata | uma leitura no armazenamento compartilhado |
| Escala da validação | linear com instâncias, sem ponto central | depende da capacidade do armazenamento de sessão |
| Revogação imediata | difícil: exige lista de revogação consultada (que reintroduz estado) ou vida curta | trivial: apagar a chave |
| Tamanho em tráfego | cresce com as afirmações, repetido em toda requisição | pequeno e fixo |
| Dado obsoleto | afirmações valem até expirar | sempre o valor atual |
| Rotação de chaves | exige distribuição e período de convivência de chaves | não se aplica ao dado de sessão |

Posição dominante: token autocontido de **vida curta** para autorização rotineira entre serviços, mais mecanismo de renovação com estado no servidor (que pode ser revogado). Detalhes de segurança, emissão, revogação e armazenamento seguro estão em [identidade e acesso](../identidade-e-acesso/) e [segurança por design](../seguranca-por-design/); aqui o que importa é o efeito sobre escala: o token elimina a consulta por requisição, ao custo de reintroduzir estado quando se exige revogação imediata.

### Afinidade de sessão (sessão pegajosa)

Afinidade roteia as requisições de um mesmo cliente à mesma instância, por hash de endereço de origem ou por marcador aplicativo (cookie). Resolve o sintoma (estado local passa a ser achado) sem tratar a causa.

Efeitos negativos:

- **Carga desigual:** usuários pesados concentram-se numa instância; a distribuição deixa de ser controlada pelo balanceador.
- **Escala para fora ineficaz:** instâncias novas recebem pouco ou nenhum tráfego, porque os clientes existentes continuam presos às antigas; o autoscaling "reage" sem aliviar o gargalo.
- **Falha sem failover transparente:** quando a instância some, todas as sessões presas nela somem; o cliente cai em outra instância e perde o estado.
- **Escala para dentro e implantação custosas:** retirar instâncias descarta sessões ou exige drenagem longa; implantações contínuas expulsam usuários.
- **Afinidade por endereço de origem falha com intermediários:** usuários atrás de tradução de endereço agrupam-se em uma instância; camadas intermediárias (cache, proxy) fazem todo o tráfego parecer vir de poucos endereços e algumas instâncias ficam sem tráfego. Para tráfego externo, o rastreamento por marcador aplicativo é preferível ao por IP.
- **Dependência de suporte do cliente:** afinidade por cookie falha em clientes que não o guardam.
- **Mascara o problema:** a aplicação continua com estado local, então o primeiro evento que quebra a afinidade (reinício, escala, falha) vira incidente.

Quando é aceitável: como **otimização** (aumentar taxa de acerto de cache local, reduzir leituras repetidas) em que perder a afinidade só custa desempenho e nunca correção; como **ponte temporária** na migração de uma aplicação legada com estado local; para **protocolos de conexão persistente** em que a conexão em si é o estado, com a ressalva de que o estado de sessão do usuário deve estar fora (ver abaixo). Algoritmos e mecânica de afinidade: [balanceamento de carga](./13-balanceamento-de-carga.md) e [hash consistente](./14-hash-consistente-e-distribuicao-de-chaves.md); este tópico cobre só por que a aplicação deve prescindir dela.

### Estado local como otimização descartável

Distinção central: **estado local descartável** pode ser perdido, estar ausente ou desatualizado sem mudar a resposta correta, só a velocidade. **Estado local que causa incorreção** é aquele sem o qual a resposta é errada. Teste: apague o estado local de uma instância a qualquer momento; o resultado das próximas requisições muda além da latência? Se sim, é estado de verdade, não otimização.

Condições para um cache local ser descartável:

1. Tem **fonte de verdade externa** de onde pode ser recarregado.
2. A **obsolescência é tolerada** e delimitada (expiração curta, versão, invalidação por evento), e a divergência entre instâncias é aceitável pelo requisito de negócio.
3. Sua **ausência na partida** não impede o serviço de ficar pronto nem sobrecarrega a fonte (aquecimento controlado, proteção contra avalanche; ver [stampede e modos de falha de cache](./18-stampede-e-modos-de-falha-de-cache.md)).
4. Tem **limite de tamanho**.

Fundamentos de cache em [camadas de cache](./15-fundamentos-e-camadas-de-cache.md) e [cache distribuído](./20-cache-distribuido.md).

### Arquivos, uploads e temporários

Memória e disco locais podem servir de espaço de trabalho **dentro de uma única requisição ou tarefa** (baixar, processar, gravar resultado em armazenamento externo e descartar). Não podem ser lugar onde algo "fica para depois". Regras práticas:

- Dado definitivo vai para **armazenamento de objetos** (ou sistema de arquivos compartilhado) acessível a todas as instâncias.
- Upload grande: o cliente envia **direto ao armazenamento** com credencial temporária e restrita emitida pelo serviço; o serviço só recebe a notificação ou verifica o objeto depois. Isso tira bytes volumosos do caminho da aplicação.
- Upload em partes retomável: o **estado do upload** (partes recebidas, identificador, expiração) mora no armazenamento compartilhado, não na instância que recebeu a primeira parte.
- Relatório ou arquivo gerado sob demanda: gravar no armazenamento compartilhado e devolver uma referência, em vez de guardar localmente e esperar que o download caia na mesma instância.
- Ativos compilados e artefatos: produzir na construção (build), não em runtime por instância.
- Limpar temporários ao fim; espaço local é finito e reinício apaga.

### Tarefas em andamento e agendamentos

- **Tarefa assíncrona:** o identificador, o estado e o resultado ficam em armazenamento durável; qualquer instância responde à consulta de status. O trabalho em si vai por fila, não por thread do processo que recebeu a requisição (ver [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/)).
- **Agendamento periódico:** temporizador em memória de cada instância gera N execuções. Opções: agendador externo único que enfileira a tarefa; ou eleição de líder/trava distribuída com expiração, que **reduz** a duplicação mas não a elimina (a trava pode vencer com o detentor pausado e ainda ativo); ou tarefa idempotente que tolera execução duplicada. Preferir quem enfileira e consumidores idempotentes.
- **Processamento que precisa de continuidade (checkpoint):** gravar o ponto de progresso fora da instância; quem assumir retoma dele.

### Conexões de longa duração

Uma conexão persistente (bidirecional, stream, assinatura) é, por definição, ligada ao processo que a mantém. Não dá para torná-la "stateless", mas dá para separar três coisas:

1. **Estado de conexão** (o soquete, o buffer, a lista de assinaturas ativas): inevitavelmente local, tratado como **descartável e reconstruível**. O cliente reconecta e reassina.
2. **Estado de sessão/aplicação** (quem é o usuário, o que já recebeu, mensagens pendentes): **externo**, para que reconectar em outra instância retome do ponto certo.
3. **Distribuição de mensagens entre instâncias:** quando o destinatário está conectado em outra instância, uma **malha de publicação/assinatura** (barramento compartilhado) entrega ao nó certo. Esse barramento entrega, em geral, no máximo uma vez e sem contrapressão; mensagens que não podem ser perdidas devem ser gravadas em armazenamento durável e entregues na reconexão, com o barramento só acelerando a entrega em tempo real.

Reconexão: o cliente usa recuo exponencial com **jitter**, senão a queda de uma instância ou uma implantação provoca reconexão simultânea de todos (avalanche). Um token de retomada (último identificador recebido) permite continuar sem duplicar nem perder.

Afinidade em conexão persistente: o balanceador precisa manter o mesmo destino durante a vida da conexão, mas isso é característica da conexão, não do usuário; a próxima conexão pode ir a qualquer instância. Posição minoritária: tratar afinidade por usuário como necessária em tempo real; a posição mais robusta é tratar como otimização e manter o estado de sessão compartilhado.

### Serviços inerentemente com estado

Alguns componentes existem para guardar estado: bancos, filas, caches distribuídos, brokers, sistemas de arquivos distribuídos, coordenadores. Não se tenta torná-los stateless; **isola-se o estado neles** e mantém-se a camada de aplicação stateless. Para estado na própria aplicação que não dá para externalizar (por exemplo, estado quente em memória por entidade, por exigência de latência), os padrões são:

| Padrão | Ideia | Condição |
|---|---|---|
| **Partição por chave com proprietário único** | cada entidade tem um dono; requisições da entidade roteiam por chave para o dono; estado em memória é cópia de trabalho de estado durável | roteamento por chave (hash consistente); reatribuição na falha; reconstrução a partir do log/armazenamento durável |
| **Réplicas com consenso/replicação** | estado replicado entre nós com protocolo de replicação | só quando o custo de coordenação é justificado; ver [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/) |
| **Estado em memória reconstruível** | projeção em memória gerada de um log durável | tempo de reconstrução aceitável; ponto de retomada (snapshot) |
| **Sessão pegajosa como cache** | afinidade só para acerto de cache; correção não depende dela | miss funciona |

No raciocínio de Helland, o estado de uma entidade é atômico e identificado por chave; a camada de aplicação é stateless e traz o estado da entidade pela chave, enquanto o roteamento e o particionamento ficam nas camadas inferiores. Isso reconcilia "aplicação stateless" com "dado que precisa viver em algum lugar".

### Custos da externalização

Externalizar não é grátis:

- **Latência:** cada leitura de estado externo adiciona um salto de rede ao caminho crítico; entra no [orçamento de latência](./07-orcamento-de-latencia.md).
- **Novo ponto de falha e de capacidade:** o armazenamento de sessão/estado passa a ser dependência crítica; precisa de replicação, dimensionamento e plano de degradação (por exemplo, o que acontece se estiver indisponível: negar acesso, ou degradar para sessão mínima assinada no cliente).
- **Consistência:** leituras de réplica podem ver sessão defasada; escritas concorrentes na mesma sessão (duas abas) precisam de política (última escrita vence, versão otimista).
- **Serialização:** estado precisa ser serializável e versionado; instâncias de versões diferentes convivem durante implantação.

## Regras

1. **DEVE** tratar a camada de aplicação como descartável: qualquer instância pode ser encerrada a qualquer momento sem perda de dado nem de correção. Porque: é o que permite escalar para dentro, implantar por substituição e sobreviver à falha de um nó.
2. **DEVE** manter todo dado que precise sobreviver além de uma requisição ou tarefa em armazenamento externo à instância (banco, armazenamento de objetos, armazenamento chave-valor com expiração). Porque: memória e disco local somem em reinício, implantação ou migração.
3. **DEVE** garantir que nenhuma requisição dependa de a instância ter visto a requisição anterior do mesmo cliente. Porque: o balanceador precisa poder escolher qualquer instância.
4. **DEVE** usar memória e disco locais só como espaço de trabalho dentro de uma requisição ou tarefa, ou como cache descartável com fonte de verdade externa. Porque: qualquer coisa além disso vira estado escondido.
5. **DEVE** colocar sessão em armazenamento compartilhado com expiração por tempo, ou no cliente em forma assinada e pequena. Porque: evita dependência da instância e impede acúmulo ilimitado de sessões abandonadas.
6. **DEVE** definir expiração e limite de tamanho para todo estado externo de sessão. Porque: sessões abandonadas consomem armazenamento indefinidamente e o crescimento passa a ser o gargalo.
7. **DEVE** enviar uploads grandes direto ao armazenamento de objetos, com credencial temporária e restrita, e guardar o estado de uploads em partes fora da instância. Porque: tira volume do caminho da aplicação e impede que o upload fique preso a uma instância.
8. **DEVE** gravar arquivos gerados em armazenamento compartilhado e devolver referência. Porque: a requisição de download pode cair em outra instância.
9. **DEVE** rastrear tarefas assíncronas (identificador, estado, resultado) em armazenamento durável consultável por qualquer instância. Porque: a consulta de status e a retomada após falha não podem depender do processo que iniciou a tarefa.
10. **DEVE** garantir **efeito** único de agendamentos periódicos em ambiente com várias instâncias: agendador externo ou trava com expiração para reduzir execuções repetidas, e efeito idempotente ou token de cerca verificado pelo recurso na gravação para a correção. Trava usada só para eficiência pode dispensar o token, desde que o texto do projeto diga isso e a gravação continue condicional. Porque: temporizador por instância gera execuções duplicadas, e trava ou fila sozinhas não impedem a segunda execução. Ver [locks distribuídos](../concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md) e [a ilusão do exactly-once](../sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once.md).
11. **DEVE** limitar taxa, contar tentativas e coordenar cotas em armazenamento compartilhado quando o limite precisar valer globalmente, ou documentar que o limite é por instância. Porque: limite local vira N vezes o limite real e zera a cada reinício.
12. **DEVE** separar, em serviços de conexão persistente, estado de conexão (local, reconstruível) de estado de sessão (externo). Porque: permite reconectar em qualquer instância e retomar.
13. **DEVE** usar recuo exponencial com jitter na reconexão de clientes. Porque: evita reconexão em massa simultânea após queda ou implantação.
14. **DEVERIA** usar token autocontido de vida curta para autorização rotineira e estado no servidor apenas onde revogação imediata é exigida. Porque: elimina a consulta por requisição sem perder revogação onde importa.
15. **DEVERIA** tratar afinidade de sessão como otimização cuja perda só custa desempenho, nunca como mecanismo de correção. Porque: afinidade quebra em falha, escala e implantação.
16. **DEVERIA** versionar e tornar retrocompatível o formato do estado externo (sessão, tarefas). Porque: durante implantação, instâncias de versões diferentes leem e escrevem o mesmo estado.
17. **DEVERIA** definir o comportamento da aplicação quando o armazenamento de estado externo está indisponível (falha fechada, modo degradado, sessão mínima). Porque: ele passa a ser dependência crítica do caminho de requisição.
18. **DEVERIA** verificar a intercambialidade por teste automatizado (ver Checklist) e não por inspeção. Porque: estado escondido é, por definição, difícil de ver no código.
19. **DEVERIA** limitar o tamanho e o prazo de qualquer cache local e prever partida a frio. Porque: cache local sem limite vira estado e consome memória; partida a frio simultânea sobrecarrega a fonte.
20. **EVITAR** sessão pegajosa como solução de projeto em serviços replicados. Porque: gera carga desigual, torna o autoscaling ineficaz e perde sessões na falha.
21. **EVITAR** guardar estado de aplicação no cliente sem assinatura (e cifra, se sensível) e sem limite de tamanho. Porque: o cliente é não confiável e o tamanho se repete em toda requisição.
22. **EVITAR** gravar no disco local qualquer dado que outra requisição precise ler. Porque: a próxima requisição pode cair em instância sem o arquivo.
23. **EVITAR** reintroduzir estado em "pequenos" mapas globais, singletons mutáveis e variáveis estáticas de processo. Porque: são a fonte mais comum de estado escondido e divergência entre instâncias.
24. **EVITAR** tornar stateless por reflexo um componente cuja função é guardar estado; isolar o estado nele e mantê-lo pequeno em número. Porque: tentar externalizar o próprio armazenamento é circular.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço será replicado atrás de balanceador | Aplicação stateless; estado fora das instâncias | Instância única só com plano de substituição e aceitação de indisponibilidade |
| Sessão pequena e sem dado sensível, vida curta | Estado assinado no cliente (ou token autocontido de vida curta) | Identificador opaco no cliente; sessão em armazenamento compartilhado |
| Sessão com dado grande ou sensível, ou revogação imediata exigida | Identificador opaco + armazenamento compartilhado com expiração | Token autocontido curto + lista de revogação consultada só em operações sensíveis |
| Necessidade de durabilidade da sessão além de falha do armazenamento rápido | Persistir também no banco, ou reconstruir sessão a partir de reautenticação | Armazenamento rápido replicado; aceitar reautenticação na falha |
| Equipe quer afinidade "porque é simples" | Medir o ganho real; se for só cache, aceitar como otimização com perda tolerada | Externalizar estado; descartar afinidade |
| Aplicação legada com estado local que não dá tempo de refatorar | Afinidade como ponte temporária, com plano e prazo de remoção; drenagem nas implantações | Refatorar antes de escalar |
| Cache local acelera leitura frequente | Cache descartável: limite de tamanho, expiração curta, fonte externa | Cache distribuído se a divergência entre instâncias for inaceitável |
| Upload grande | Envio direto ao armazenamento com credencial temporária; estado de partes externo | Proxy pela aplicação com streaming, sem gravar em disco local |
| Tarefa longa disparada por requisição | Fila + registro de estado durável; devolver identificador | Execução síncrona só se curta e dentro do orçamento de latência |
| Tarefa periódica com várias instâncias | Agendador externo que enfileira; consumidores idempotentes | Trava distribuída com expiração (renovável) para eleger executor, mais efeito idempotente ou token de cerca na gravação |
| Conexão persistente com mensagens entre usuários em instâncias diferentes | Barramento de publicação/assinatura + armazenamento durável para o que não pode ser perdido | Afinidade por conexão e estado compartilhado mínimo, se o volume for pequeno |
| Estado quente em memória por exigência de latência | Partição por chave com dono único e estado durável de origem | Réplicas com protocolo de consenso; só se o custo for justificado |
| Requisito de limite de taxa global | Contador em armazenamento compartilhado (ou serviço de cota) | Limite local aceito como aproximação, dividido pelo número de instâncias, com margem |
| Componente por natureza stateful (banco, fila) | Operar como serviço de estado dedicado, com replicação e backup próprios | Usar serviço gerenciado |

> Nota (posição minoritária): parte da literatura de aplicações de tempo real e jogos defende estado em memória no processo com afinidade e eleição de dono como padrão, aceitando que a "intercambialidade" vale para o início da sessão e não durante ela. A posição dominante, adotada aqui, é manter correção independente da instância e usar afinidade só para desempenho. Outra divergência: parte dos guias aceita sessão pegajosa em frotas pequenas com sessões curtas e reinícios raros, pelo custo de operação; é defensável como decisão consciente e registrada, não como padrão.

> Nota (posição minoritária): tokens autocontidos são apresentados por alguns autores como a forma "de fato stateless" de sessão. Do ponto de vista de escala isso é correto para a validação; entretanto, qualquer revogação imediata, listas de bloqueio ou renovação com rotação reintroduzem estado no servidor, de modo que o sistema é na prática híbrido.

## Checklist

**Ao planejar**

- [ ] Inventariou o estado do serviço: sessão, caches, arquivos, tarefas em andamento, agendamentos, contadores, conexões, identidade da instância.
- [ ] Para cada item, decidiu: externo durável, externo com expiração, cliente, local descartável, ou "stateful por natureza" isolado.
- [ ] Decidiu o mecanismo de sessão (cliente, armazenamento compartilhado, banco) e documentou o custo de latência e a capacidade do armazenamento.
- [ ] Definiu expiração, tamanho máximo e formato versionado do estado externo.
- [ ] Definiu o comportamento quando o armazenamento de estado externo está indisponível.
- [ ] Planejou uploads (direto ao armazenamento, credencial temporária, estado de partes externo) e arquivos gerados.
- [ ] Planejou tarefas assíncronas com estado durável e agendamentos com execução única ou idempotente.
- [ ] Para conexões persistentes: separou estado de conexão e de sessão; definiu distribuição entre instâncias e reconexão com recuo e jitter.
- [ ] Se há afinidade, registrou o motivo, que ela é otimização (ou ponte temporária, com prazo) e o efeito sobre escala, falha e implantação.
- [ ] Revisou o impacto no balanceamento e na drenagem em implantações.

**Ao revisar**

- [ ] Nenhuma leitura de arquivo local, mapa global ou variável de processo cuja ausência mude o resultado.
- [ ] Nenhum temporizador interno que dispare trabalho sem coordenação entre instâncias.
- [ ] Nenhum limite ou contador local apresentado como global.
- [ ] Caches locais têm limite, expiração, fonte externa e partida a frio segura.
- [ ] Reiniciar uma instância no pico não derruba sessões nem perde tarefas.
- [ ] Teste de intercambialidade existe e passa (roteamento aleatório entre instâncias, reinício, escala).
- [ ] Teste de escala mostra que nova instância recebe tráfego proporcional (sem afinidade).
- [ ] Formato do estado externo é retrocompatível entre versões que convivem na implantação.
- [ ] Armazenamento de sessão está dimensionado para o pico, com métricas de latência, taxa de erro e ocupação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Usuário "perde" a sessão ou é deslogado após implantação ou reinício de instância | Externalizar sessão; reduzir a dependência de memória local |
| Nova instância sobe e fica com CPU ociosa enquanto as antigas saturam | Remover afinidade ou limitar seu tempo; externalizar estado |
| Uma instância concentra a carga e as demais ficam folgadas | Afinidade por endereço de origem com intermediários; trocar por marcador aplicativo ou eliminar a afinidade |
| Comportamento diferente conforme a instância que respondeu (dado antigo numa, novo noutra) | Cache local usado como verdade; passar a ler de fonte única ou definir invalidação |
| Download falha "às vezes" (404 intermitente) | Arquivo gerado em disco local; gravar em armazenamento compartilhado |
| Upload em partes falha quando a segunda parte cai em outra instância | Estado das partes fora da instância |
| Consulta de status de tarefa devolve "não encontrado" aleatoriamente | Estado da tarefa em memória; registrar em armazenamento durável |
| Rotina periódica executa N vezes (e-mails duplicados, cobranças duplicadas) | Efeito idempotente (chave por janela verificada no destino); agendador externo ou trava com expiração só para reduzir repetição |
| Limite de taxa "não funciona" depois de escalar | Contador local; usar armazenamento compartilhado ou dividir a cota |
| Reinício da instância gera avalanche de reconexões e picos no armazenamento | Recuo exponencial com jitter; partida escalonada; aquecimento controlado |
| Sessões acumulam até esgotar o armazenamento de sessão | Expiração por tempo; limitar tamanho; limpeza |
| Cookie de sessão cresce e a requisição fica grande | Mover o dado para armazenamento compartilhado; manter só identificador |
| Revogação de acesso não tem efeito imediato em tokens autocontidos | Vida curta + renovação com estado; lista de revogação para operações sensíveis |
| Serviço fica indisponível quando o armazenamento de sessão cai | Definir modo degradado, replicar armazenamento, evitar leitura em caminhos que não precisam de sessão |
| IDs sequenciais locais colidem entre instâncias | Identificadores gerados sem coordenação por instância (ver [tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/)) |
| Implantação precisa esperar "esvaziar" sessões antes de retirar instâncias | Estado externo; drenagem curta só de requisições em voo |
| Equipe responde "é só ligar afinidade" a todo problema de estado | Registrar o custo e substituir por externalização |

## Exemplo agnóstico

Cenário: serviço de carrinho e checkout, hoje com sessão em memória e relatório PDF gravado em disco local. Meta: 4 a 40 instâncias intercambiáveis.

**Antes (estado escondido)**
```
instancia.sessoes[idSessao] = {usuario, carrinho}        # memória do processo
gerarRelatorio(): grava /tmp/relatorios/<id>.pdf          # disco local
agenda.cadaHora(enviarResumo)                             # temporizador em cada instância
limiteTaxa[usuario] += 1                                  # contador local
```

**Depois (estado externo, instâncias intercambiáveis)**
```
# 1) Sessão: cliente guarda só um identificador opaco, assinado.
aoReceber(req):
    idSessao = validarAssinatura(req.cookie.sessao)
    sessao   = armazenamentoSessao.ler(idSessao)          # leitura de rede, TTL deslizante
    se sessao == nulo: responder 401 (reautenticar)

# 2) Escrita da sessão com controle otimista (duas abas)
atualizarSessao(idSessao, mutacao):
    repetir até 3 vezes:
        (sessao, versao) = armazenamentoSessao.lerComVersao(idSessao)
        nova = mutacao(sessao)
        se armazenamentoSessao.gravarSe(idSessao, nova, versaoEsperada = versao, ttl = 30min):
            retornar
    falhar("conflito de sessão")

# 3) Relatório: gera, grava fora da instância, devolve referência.
gerarRelatorio(pedido):
    conteudo = montar(pedido)
    chave    = "relatorios/" + pedido.id
    armazenamentoObjetos.gravar(chave, conteudo)
    registro = tarefas.gravar(pedido.id, estado = "pronto", chave = chave)
    retornar urlTemporaria(chave, validade = 10min)

# 4) Agendamento: um agendador externo enfileira; consumidores são idempotentes.
agendador.cadaHora -> fila.publicar({tipo: "enviarResumo", janela: horaCheia()})
consumidor(msg):
    dono = id_unico()
    r = enviados.reivindicar(msg.janela, dono, prazo = 5min)   # uma operação atômica; reivindica também se venceu
    se r == CONCLUIDO: confirmar(msg); retornar
    se r == EM_CURSO:  devolver(msg, atraso = 1min); retornar  # não confirmar: o dono pode morrer
    enviarResumo(msg.janela, chaveIdempotencia = "resumo:" + msg.janela)   # o DESTINO descarta repetição
    enviados.concluir(msg.janela, dono)                        # só vale se ainda for o dono; senão, ignora
    confirmar(msg)
# A reivindicação é uma trava que vence: evita trabalho repetido, não garante envio único. Dono pausado além do
# prazo, ou queda entre enviar e concluir, repete o envio; quem o torna único é a chave no destino.
# Destino sem chave de idempotência: aceitar "ao menos uma vez" por escrito.

# 5) Limite de taxa global
permitir(usuario):
    contagem = contador.incrementarComExpiracao("limite:"+usuario, janela = 60s)
    retornar contagem <= LIMITE_POR_MINUTO

# 6) Cache local descartável (otimização, nunca verdade)
lerCatalogo(id):
    item = cacheLocal.obter(id)                           # limite de tamanho, TTL 30s
    se item == nulo:
        item = bancoDeDados.ler(id)
        cacheLocal.guardar(id, item)
    retornar item
```

**Teste de intercambialidade**
```
dado: 3 instâncias com a mesma versão, atrás de roteamento aleatório sem afinidade
para cada cenário em [login, adicionar_item, checkout, gerar_relatorio, baixar_relatorio]:
    executar a sequência de requisições
    para cada requisição: escolher instância aleatória
    esperar mesmo resultado que com instância única
durante a sequência:
    matar uma instância aleatória após cada passo         # perda de estado local
    escalar de 3 para 6 e voltar para 3                   # nova instância recebe tráfego
    reiniciar todas em rolagem                            # sessão e tarefas sobrevivem
verificar: nenhum passo falhou; resposta idêntica; nenhuma tarefa perdida; nenhum efeito duplicado no destino
```

## Referências

**Livros**

- Brendan Burns, *Designing Distributed Systems*, cap. 5 "Replicated Load-Balanced Services" (serviços stateless, probes de prontidão, serviços com rastreamento de sessão, consistência de hash, camada de cache e quebra de afinidade por IP) — https://azure.microsoft.com/mediahandler/files/resourcefiles/designing-distributed-systems/Designing_Distributed_Systems.pdf — embasa: definição de serviço stateless, réplicas para redundância e escala, afinidade por IP × por marcador aplicativo, efeito de caches intermediários sobre a afinidade.
- Martin L. Abbott e Michael T. Fisher, *Scalability Rules*, cap. 10 "Avoid or Distribute State" (regras 40 a 42: buscar ausência de estado, manter sessão no navegador quando possível, usar cache distribuído para estado) — https://www.infoq.com/articles/scalability-rules-review (resenha aberta, que apenas menciona as estratégias de estado) — embasa: lista de regras do capítulo (não aberto: citado por conhecimento consolidado; capítulo 10, regras 40-42). Confirmado por outras fontes abertas (12factor.net, Burns, Fielding).

**Artigos/papers**

- Roy T. Fielding, *Architectural Styles and the Design of Network-based Software Architectures*, seção 5.1.3 "Stateless" — https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm — embasa: restrição stateless, propriedades induzidas (visibilidade, confiabilidade, escalabilidade) e custos (sobrecarga por interação, perda de controle do servidor).
- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion* (CIDR 2007) — https://www.ics.uci.edu/~cs223/papers/cidr07p15.pdf — embasa: entidades com chave, camada de aplicação sem estado que busca a entidade pela chave, mensagens com entrega ao-menos-uma-vez e processamento idempotente.

**Blogs**

- Ably, *When and how to load balance WebSockets at scale* — https://ably.com/topic/when-and-how-to-load-balance-websockets-at-scale — embasa: afinidade frequentemente necessária para conexões persistentes, risco de carga desigual, necessidade de estado de sessão sobreviver à reconexão em outra instância. Fonte de fornecedor; usada só como apoio.

**Sites/guias de referência**

- The Twelve-Factor App, fator VI "Processes" — https://12factor.net/processes — embasa: processos stateless e sem compartilhamento, memória e disco como espaço de trabalho de uma transação, proibição de sessão pegajosa, sessão em armazenamento com expiração, compilação de ativos na construção.
- AWS Well-Architected Framework, REL05-BP06 "Make systems stateless where possible" — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_mitigate_interaction_failure_stateless.html — embasa: servidores substituíveis à vontade, dados do usuário desacoplados, sessão em armazenamento externo, benefício para escala horizontal.
- Heroku Dev Center, *Session Affinity* — https://devcenter.heroku.com/articles/session-affinity — embasa: afinidade como otimização e não como substituto de tratamento correto de estado, afinidade quebra em falha, reinício e escala, dependência de suporte a cookies.
