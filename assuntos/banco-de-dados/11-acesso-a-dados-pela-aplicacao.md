---
assunto: banco-de-dados
topico: acesso-a-dados-pela-aplicacao
resumo: Como a aplicação conversa com o banco sem gerar consultas excessivas, conexões em excesso, paginação lenta, cargas que travam ou consultas sem limite de tempo.
quando_ler: ao escrever ou revisar código que consulta ou grava no banco, ao configurar pool de conexões e timeouts, ao implementar listagens paginadas ou cargas em lote
relacionados: [seguranca-por-design/, apis-e-contratos/, resiliencia-e-tolerancia-a-falhas/, escalabilidade-e-performance/, banco-de-dados/09-indices, banco-de-dados/10-otimizacao-de-consultas, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/24-operacao-e-saude-do-banco]
---
# Acesso a dados pela aplicação

## Conceitos

**A fronteira.** Entre o código da aplicação e o banco existe uma fronteira com custo: cada ida ao banco paga latência de rede, uma conexão, parse/planejamento e execução. A maior parte dos problemas de desempenho "do banco" nasce nessa fronteira: a aplicação pede dados demais, em consultas demais, por conexões demais, sem limite de tempo.

**Descompasso objeto-relacional.** O banco armazena conjuntos de tuplas com chaves e junções. A aplicação manipula grafos de objetos em memória. Sincronizar as duas representações é um problema difícil por natureza: as mudanças podem ocorrer nos dois lados, há concorrência e normalmente não se mantém transação aberta enquanto o objeto é manipulado em memória. Um mapeador objeto-relacional (ORM) resolve a maior parte do trabalho repetitivo (cerca de 80–90% segundo a posição dominante), mas a parte restante exige conhecimento do modelo relacional. O mapeador é uma abstração que vaza: ignorar o SQL que ele gera é a origem dos problemas abaixo.

**Carregamento ansioso × preguiçoso.**

- *Ansioso (eager):* a associação vem junto com a entidade principal, mesmo que nunca seja usada. Custo: dados e junções desnecessários.
- *Preguiçoso (lazy):* a associação só é carregada no primeiro acesso, por proxy, marcador ou objeto fantasma. Custo: cada acesso pode disparar uma consulta, e o acesso fora do contexto/transação que carregou o objeto falha.

**Problema N+1.** Uma consulta traz N linhas e o código dispara mais N consultas, uma por linha, para obter dados relacionados que cabiam na primeira. Cada consulta extra é rápida, então o registro de consultas lentas não a detecta; o dano está no volume e na latência acumulada. Tanto o carregamento preguiçoso (acesso em laço) quanto o ansioso mal configurado (a associação ansiosa vira consulta separada por linha) produzem N+1.

**Consulta parametrizada e prepared statement.** O texto SQL fica separado dos valores. O servidor faz parse e análise uma vez e executa várias vezes com parâmetros diferentes. Dois ganhos: (1) menos trabalho repetido de parse/planejamento; (2) valores tratados como dados, nunca como código SQL (a prevenção de injeção como controle de segurança é tratada em [../seguranca-por-design/](../seguranca-por-design/)). O plano pode ser *genérico* (igual para todos os valores, sem custo de replanejar, mas cego aos valores) ou *customizado* (replanejado por valor, mais preciso, mais caro por execução). Um prepared statement vive na sessão que o criou, o que interage com pool de conexões (ver abaixo).

**Pool de conexões.** Abrir uma conexão é caro (rede, autenticação, processo/thread e memória no servidor). O pool mantém um conjunto pequeno de conexões abertas e as empresta às requisições. O banco só executa de fato um número limitado de consultas em paralelo (limitado por núcleos de CPU e I/O); conexões acima disso não geram vazão, geram troca de contexto e contenção. Por isso o pool deve ser pequeno e as threads da aplicação esperam na fila do pool, não dentro do banco.

**Modos de pooling em proxy externo.**

- *Por sessão:* a conexão do servidor fica com o cliente enquanto ele estiver conectado. Compatível com tudo, mas multiplexa pouco.
- *Por transação:* a conexão do servidor é atribuída só durante uma transação. Multiplexa muito (milhares de clientes sobre dezenas de conexões), mas quebra recursos de estado de sessão: variáveis de sessão alteradas com `SET`, tabelas temporárias persistentes, cursores que sobrevivem ao commit, locks de sessão, `LISTEN`, e prepared statements em nível de sessão (a menos que o proxy os suporte no protocolo).
- *Por comando:* como o anterior, mas proíbe transação com vários comandos (força autocommit).

**Timeouts do lado do banco.** Cinco limites distintos, todos desabilitados por padrão:

- *statement timeout:* aborta um comando que passe do tempo.
- *lock timeout:* aborta um comando que espere por lock além do tempo.
- *idle-in-transaction timeout:* encerra a sessão parada dentro de uma transação aberta.
- *idle session timeout:* encerra sessão ociosa fora de transação.
- *transaction timeout:* limita a duração total da transação.

Transação aberta e ociosa segura locks e impede a limpeza de versões antigas de linhas (inchaço de tabela), por isso é o caso mais perigoso.

**Paginação no nível da consulta.**

- *Offset:* `LIMIT n OFFSET k`. O banco precisa produzir e descartar as k linhas anteriores; o custo cresce linearmente com a profundidade. Sem contexto da última linha vista, inserções concorrentes deslocam as páginas e geram linhas repetidas ou perdidas.
- *Keyset (método de busca, "seek"):* guarda-se o valor da chave da última linha vista e filtra-se pelo que vem depois dela (`WHERE chave > :ultima`). Com índice na ordenação, o banco vai direto ao ponto de partida: custo constante por página e estável sob inserções. Limitação: não existe "ir à página 50"; navegação para trás exige inverter comparação e ordenação.

(O contrato de paginação exposto em API, com cursor opaco, é tratado em [../apis-e-contratos/](../apis-e-contratos/).)

**Operações em lote.** Agrupar muitas linhas por viagem ao banco: inserção com várias linhas por comando, lotes de comandos parametrizados enviados de uma vez, carga em massa pelo caminho dedicado do banco, e *upsert* (inserir ou atualizar atomicamente por chave única). O ganho vem de menos viagens de rede e menos commits. O risco vem do outro lado: um comando enorme segura locks por muito tempo, infla o log de transações, atrasa réplicas e pode escalar locks.

**Roteamento de leitura e escrita.** Escritas vão ao primário; leituras toleráveis a defasagem vão a réplicas. O ponto de decisão é a aplicação (ou um proxy). O custo é a defasagem de replicação (ver [17-replicacao-e-replicas-de-leitura](./17-replicacao-e-replicas-de-leitura.md)).

## Regras

### N+1, carregamento e ORM

1. **DEVE** tornar o carregamento preguiçoso o padrão para associações e declarar explicitamente, por caso de uso, o que buscar junto (junção, busca em lote ou projeção). Porque: carregamento ansioso fixo traz dados que o caso de uso não usa e ainda não elimina N+1 em consultas escritas à mão.
2. **DEVE** contar as consultas por requisição em testes automatizados dos caminhos críticos e falhar acima de um teto (ex.: 5 consultas numa listagem). Porque: cada consulta de N+1 é rápida e invisível ao log de consultas lentas; só a contagem a revela.
3. **DEVE** resolver N+1 com uma de três técnicas: junção na própria consulta, busca em lote por lista de chaves (`WHERE chave IN (...)`, uma consulta por associação, não por linha) ou projeção direta para um objeto de leitura. Porque: reduz de N+1 para 1 ou 2 consultas, independentemente de N.
4. **DEVE** usar projeção (só as colunas necessárias) em telas, listagens e relatórios de leitura, sem carregar entidades gerenciadas. Porque: entidades completas custam colunas lidas, memória e rastreamento de mudanças que a leitura não usa.
5. **DEVE** limitar o resultado de qualquer consulta de listagem (paginação ou `LIMIT`). Porque: consulta sem limite cresce com a tabela e derruba aplicação e banco por memória.
6. **DEVE** manter o acesso a associações preguiçosas dentro da transação ou do escopo que carregou a entidade, e carregar tudo o que a camada de apresentação precisa antes de sair dele. Porque: acesso fora do escopo falha em tempo de execução ou, se o escopo for estendido até a renderização, mantém conexão presa durante trabalho que não é de banco.
7. **DEVERIA** registrar o SQL gerado pelo mapeador em ambiente de desenvolvimento e inspecionar o plano das consultas dos casos de uso principais. Porque: o mapeador é abstração que vaza; quem não lê o SQL não vê o problema.
8. **DEVERIA** usar o mapeador para escritas simples e para o grafo de agregado, e SQL explícito para leituras analíticas, junções complexas, agregações, atualizações em massa e qualquer consulta cujo plano precise ser controlado. Porque: o mapeamento resolve o trivial; o complexo precisa do poder expressivo do SQL.
9. **EVITAR** alterar milhares de linhas carregando entidades e salvando uma a uma. Porque: gera N leituras e N escritas; um único `UPDATE` por predicado faz o mesmo em uma viagem.
10. **EVITAR** esconder acesso ao banco atrás de propriedades que parecem atributos simples. Porque: um laço sobre uma coleção preguiçosa vira N consultas sem que o código pareça acessar o banco.

### Consultas parametrizadas

11. **DEVE** passar todo valor variável como parâmetro, nunca por concatenação no texto SQL. Porque: o valor é tratado como dado, o servidor reaproveita parse/plano e elimina a classe mais comum de injeção.
12. **DEVE** parametrizar valores, mas não identificadores (nomes de tabela, coluna, direção de ordenação): para esses, validar contra lista fechada. Porque: parâmetros só substituem valores; identificadores dinâmicos são vetor de injeção.
13. **DEVERIA** reaproveitar prepared statements (cache de statements no cliente) em caminhos quentes. Porque: poupa parse e análise repetidos quando a mesma sessão executa muitas consultas parecidas.
14. **DEVERIA** observar o plano genérico quando a consulta preparada ficar lenta apenas com certos valores (distribuição de dados muito desigual) e, se necessário, forçar plano customizado para essa consulta. Porque: o plano genérico ignora os valores e pode escolher mal para valores raros ou muito frequentes.
15. **EVITAR** listas de `IN` com número variável de itens gerando um texto SQL diferente a cada chamada. Porque: cada variante é um statement distinto, que polui o cache de statements e planos; padronize em tamanhos fixos (1, 2, 4, 8, 16...) ou use parâmetro de array/tabela temporária.

### Pool de conexões

16. **DEVE** dimensionar o pool pelo hardware do banco, não pelo número de usuários, threads ou instâncias de aplicação. Ponto de partida: `conexões ≈ (núcleos físicos × 2) + discos efetivos` (zero quando os dados ativos cabem em cache), validado por teste de carga variando em torno do valor. Porque: o banco executa em paralelo só o que seus núcleos e discos sustentam; o excedente só adiciona troca de contexto e contenção.
17. **DEVE** somar os pools de todas as instâncias da aplicação (e de jobs, migrations, ferramentas de BI) e garantir que o total fique abaixo do máximo de conexões do banco, com folga para administração e réplicas. Porque: escalar a aplicação horizontalmente multiplica o pool; o total é o que o banco enxerga.
18. **DEVE** definir tempo máximo de espera por conexão no pool (falhar rápido, na casa de segundos) e métricas de ocupação, espera e tempo de empréstimo. Porque: sem limite, a espera na fila do pool vira acúmulo de requisições presas e queda em cascata.
19. **DEVE** devolver a conexão ao pool o mais cedo possível: não segurar conexão durante chamadas de rede externas, processamento pesado, espera de usuário ou renderização. Porque: o tempo de empréstimo, não o tempo da requisição, determina quantas requisições o pool atende.
20. **DEVE** garantir que cada thread que mantém uma conexão não precise de outra do mesmo pool ao mesmo tempo, ou que o pool tenha pelo menos `T × (C − 1) + 1` conexões (T = threads simultâneas, C = conexões simultâneas por thread). Porque: abaixo desse mínimo, todas as threads seguram uma conexão e esperam a segunda: deadlock no pool.
21. **DEVERIA** preferir pool pequeno com fila a pool grande. Aumentar o pool só depois de medir que o banco tem folga de CPU e I/O e que a espera no pool é o gargalo. Porque: ao reduzir um pool de milhares para dezenas, relatos de campo mostram queda de ordens de grandeza na latência.
22. **DEVERIA** separar pools para cargas de natureza diferente (transações curtas interativas × jobs e relatórios longos). Porque: mistura de transações longas e curtas é difícil de ajustar e as longas esgotam o pool das curtas.
23. **DEVERIA** usar proxy de conexões em modo por transação quando houver muitas instâncias de aplicação ou clientes efêmeros (funções sem estado, muitos processos), e mantê-lo em modo por sessão quando a aplicação depender de estado de sessão. Porque: a multiplexação reduz conexões reais ao servidor, mas só é segura se a aplicação evita estado de sessão.
24. **DEVE**, atrás de proxy em modo por transação, não depender de variáveis de sessão, tabelas temporárias persistentes, locks de sessão, `LISTEN` ou prepared statements de sessão (a não ser que o proxy os suporte explicitamente). Porque: a próxima transação pode cair em outra conexão do servidor, sem esse estado.
25. **EVITAR** reconexão por requisição sem pool e "pools dentro de pools" (pool da aplicação somado a pool de proxy sem planejamento). Porque: o primeiro paga o custo de abertura a cada chamada; o segundo cria filas em camadas difíceis de diagnosticar.

### Timeouts

26. **DEVE** definir statement timeout por papel/conexão (valores diferentes para interativo, job e relatório) e não como padrão global do servidor. Porque: o mesmo limite não serve a todas as cargas, e um global afeta também manutenção e migrations.
27. **DEVE** definir idle-in-transaction timeout para conexões da aplicação (na ordem de segundos a poucos minutos). Porque: transação ociosa segura locks e impede a limpeza de versões antigas de linhas, causando inchaço e bloqueios em cadeia.
28. **DEVE** definir lock timeout (valor baixo) em sessões que executam DDL ou manutenção, e usar tentativas com recuo. Porque: o comando de manutenção que espera por um lock bloqueia atrás de si todas as sessões que chegam depois (ver [./13-locks-e-contencao-no-banco.md](./13-locks-e-contencao-no-banco.md)).
29. **DEVERIA** ordenar os timeouts de modo coerente: lock timeout < statement timeout < tempo máximo de espera do chamador. Porque: um lock timeout igual ou maior que o statement timeout nunca dispara; um chamador que desiste antes do banco deixa trabalho órfão rodando.
30. **DEVERIA** usar timeout de transação como teto de segurança e idle-session timeout apenas para sessões interativas ou usuários específicos. Porque: aplicado a conexões de pool ou proxy, o fechamento inesperado da conexão ociosa pode ser tratado mal pelo middleware.
31. **DEVE** tratar o erro de timeout no código: reverter, liberar a conexão e decidir entre falhar ou repetir (a política geral de retry e resiliência está em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/)). Porque: timeout sem tratamento vira erro opaco ou conexão quebrada devolvida ao pool.

### Paginação

32. **DEVE** usar paginação por keyset em listagens grandes, infinitas ou percorridas até o fim (exportações, feeds, varreduras de jobs). Porque: custo constante por página e resultado estável sob inserções e remoções concorrentes.
33. **DEVE** ordenar de forma determinística: acrescentar ao `ORDER BY` uma coluna única (normalmente a chave primária) como desempate e usar a mesma sequência de colunas no índice e na condição de keyset. Porque: sem desempate, linhas com valor de ordenação repetido são puladas ou repetidas entre páginas.
34. **DEVE** escrever a condição de keyset com comparação de tupla quando o banco a suporta como predicado de acesso a índice (`(a, b) < (:a, :b)`), ou com a forma expandida equivalente (`a < :a OR (a = :a AND b < :b)`) mais uma condição redundante `a <= :a` para viabilizar o índice, quando não suporta. Porque: a forma errada pode produzir resultado correto, mas varrer o índice inteiro.
35. **DEVERIA** criar o índice na ordem exata do `ORDER BY` (inclusive direção) e dos filtros de igualdade que precedem a ordenação. Porque: o índice permite ordenação sem sort e início direto no ponto do cursor (ver [./09-indices.md](./09-indices.md)).
36. **DEVERIA** aceitar offset apenas quando o produto exige "ir à página N" e o conjunto é pequeno ou limitado (ex.: até algumas centenas de páginas), com teto de profundidade. Porque: o custo cresce linearmente com o deslocamento.
37. **EVITAR** `COUNT(*)` exato do total a cada página. Porque: contar é varredura; use estimativa, contagem em cache, ou "há próxima página?" buscando `limite + 1` linhas.
38. **EVITAR** paginar junto com junção de coleção (um-para-muitos) aplicando o limite na memória da aplicação. Porque: o banco devolve todas as linhas e a aplicação descarta a maioria; pagine primeiro as chaves da entidade principal e depois busque as associações dessas chaves.

### Operações em lote

39. **DEVE** agrupar escritas em lotes (várias linhas por comando ou por viagem), com tamanho calibrado por medição, em geral dezenas a poucos milhares de linhas por lote. Porque: reduz viagens de rede e commits sem criar transações longas.
40. **DEVE** processar grandes volumes de atualização ou remoção em lotes limitados por chave (percorrendo a chave primária ou o índice com keyset), com transação curta por lote e pequena pausa entre lotes. Porque: um único comando gigante segura locks, infla o log, atrasa réplicas e pode escalar locks.
41. **DEVE** tornar o processamento em lote idempotente e retomável (guardar o último cursor processado). Porque: o processo pode ser interrompido por timeout, deploy ou falha, e deve continuar de onde parou sem duplicar efeito.
42. **DEVE** usar *upsert* atômico por chave única (inserir ou atualizar em um comando) em vez de "consulta, depois insere/atualiza". Porque: o padrão consulta-depois-escreve tem condição de corrida sob concorrência; o upsert garante um dos dois resultados. O comando de fusão genérico (`MERGE`) não equivale a ele em todos os motores: sob inserção concorrente pode falhar por duplicidade; confirme a garantia do motor ou repita a operação.
43. **DEVE** deduplicar por chave de conflito dentro do mesmo lote antes de enviar um upsert. Porque: dois registros do mesmo lote que colidem com a mesma linha podem causar erro de cardinalidade ou resultado dependente de ordem.
44. **DEVERIA** usar o caminho de carga em massa dedicado do banco para cargas muito grandes e, nelas: uma transação (ou transações grandes por partes), criar índices depois de carregar, suspender verificações de integridade apenas se a carga for validada depois, e atualizar as estatísticas do planejador ao final. Porque: índices e verificações linha a linha dominam o custo de cargas grandes; estatísticas ruins geram planos ruins.
45. **DEVERIA** confirmar que o lote envia mesmo um comando por conjunto: muitos drivers e mapeadores só agrupam se configurados e a geração da chave primária permite (chave gerada no banco por linha pode forçar uma viagem por linha; chave de sequência alocada em blocos ou gerada na aplicação permite agrupar). Porque: "batching" ligado na configuração, mas anulado pelo modo de geração de chave, é falha silenciosa.
46. **EVITAR** carregar o conjunto inteiro em memória para processar em lote; use cursor, fluxo ou lotes por chave. Porque: a memória da aplicação passa a crescer com o volume.
47. **EVITAR** lotes executados dentro de requisições web de vida curta; prefira jobs em segundo plano com limite de tempo e de linhas por execução. Porque: requisição tem timeout; job pode continuar do cursor.

### Roteamento leitura/escrita

48. **DEVE** servir a leitura que precisa ver escrita recente do mesmo usuário, no mesmo fluxo ou nas requisições seguintes, por nó que já a contém: o primário, ou réplica que alcançou a posição da escrita. Porque: réplicas têm defasagem e a leitura pode não enxergar a escrita recém-confirmada. Mecanismos em [17](./17-replicacao-e-replicas-de-leitura.md).
49. **DEVERIA** rotear para réplicas apenas leituras que toleram defasagem (relatórios, listagens, buscas) e escolher o destino por caso de uso, de forma explícita, e não por heurística global. Porque: roteamento implícito por tipo de comando falha em casos de leitura-após-escrita e dentro de transação.
50. **DEVERIA** manter dentro de uma transação todas as operações no mesmo nó. Porque: dividir uma transação entre nós quebra o isolamento esperado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Listagem percorre muitos itens, é infinita ou é varrida por job | Paginação por keyset com desempate único | Offset com teto de profundidade se o produto exige número de página e o conjunto é limitado |
| Produto exige "ir à página 50" em tabela grande | Keyset por faixa + número de página aproximado, ou busca por filtro; evitar offset profundo | Offset se o volume for pequeno e o custo medido aceitável |
| Laço acessa associação por linha | Junção, busca em lote por lista de chaves ou projeção | Tolerar só se N for pequeno e fixo, com teto medido |
| Associação sempre usada junto da entidade em um caso de uso | Declarar busca conjunta nesse caso de uso | Manter preguiçoso por padrão |
| Leitura de tela ou relatório sem alteração | Projeção direta (colunas necessárias) | Entidade completa só quando a escrita se seguirá |
| Consulta com agregação, junções múltiplas, janela ou plano que precisa de controle | SQL explícito parametrizado | Mapeador/construtor de consultas se a consulta é trivial |
| Alterar muitas linhas por predicado simples | Um `UPDATE`/`DELETE` por lotes de chave | Carregar entidades apenas se há regra de negócio por linha que não cabe em SQL |
| Inserir milhares de linhas | Comando com várias linhas ou lote parametrizado, com transação por lote | Carga em massa dedicada acima de dezenas de milhares |
| Importação de milhões de linhas | Caminho de carga em massa, índices depois, estatísticas ao fim | Lotes menores com transação por lote se há réplicas e tráfego concorrente |
| "Inserir se não existe, senão atualizar" | Upsert atômico por chave única | Insert com tratamento do erro de duplicidade e depois update, se o banco não tem upsert |
| Muitas instâncias de aplicação ou clientes efêmeros | Proxy de conexões em modo por transação, sem estado de sessão | Modo por sessão se há estado de sessão |
| Aplicação usa variáveis de sessão, tabelas temporárias persistentes ou locks de sessão | Pool direto ou proxy em modo por sessão | Refatorar para estado por transação (parâmetro local à transação) |
| Latência sobe ao aumentar o pool | Reduzir o pool e medir de novo | Aumentar só se CPU e I/O do banco têm folga e há espera no pool |
| Fila no pool com banco ocioso | Investigar conexões presas (transações longas, chamadas externas segurando conexão) | Aumentar o pool moderadamente |
| Fila no pool com banco saturado | Otimizar consultas e índices, reduzir trabalho; não aumentar o pool | Escalar o banco |
| Pool precisa servir cargas curtas e longas | Pools separados com tetos próprios | Um pool só se as cargas são homogêneas |
| Operação de manutenção/DDL em tabela em uso | Lock timeout baixo + retentativa | Janela de manutenção |
| Leitura logo após escrita do mesmo usuário (mesmo fluxo ou requisição seguinte) | Ler do primário | Réplica se há garantia de posição de replicação alcançada |
| Relatório pesado ou busca tolerante a defasagem | Réplica de leitura | Primário se não há réplica |

> Nota (posição minoritária): parte dos autores defende abandonar o mapeador relacional em favor de SQL explícito em todo o acesso a dados, ou de modelos orientados a conjunto, com o argumento de que o mapeamento objeto-relacional é um problema intratável a longo prazo. A posição dominante (adotada acima) é usar um mapeador para o trivial e manter saídas para SQL explícito.

> Nota (posição minoritária): a fórmula `núcleos × 2 + discos` é um ponto de partida de origem empírica, não uma lei; seu autor ressalva que não foi bem estudada para armazenamento em estado sólido, e que o valor correto vem de teste de carga. Algumas operações recomendam pools maiores quando há muito tempo de espera de rede entre aplicação e banco.

> Nota (posição minoritária): alguns autores preferem desligar totalmente o carregamento preguiçoso em aplicações de camada fina (sem camada de apresentação acessando entidades) e declarar tudo por consulta. Em ambos os casos a regra operacional é a mesma: nenhuma consulta por linha de um laço.

## Checklist

**Ao planejar**

- [ ] Para cada caso de uso de leitura, definido o conjunto exato de dados (colunas e associações) e o tipo de consulta (junção, lote por chave, projeção).
- [ ] Listagens com limite máximo de linhas e tipo de paginação escolhido (keyset ou offset com teto), com índice correspondente à ordenação.
- [ ] Ordenação com desempate por coluna única.
- [ ] Pool dimensionado a partir de núcleos e discos do banco; soma dos pools de todas as instâncias abaixo do máximo de conexões, com folga.
- [ ] Decidido se há proxy de conexões e em que modo; levantado se a aplicação usa estado de sessão.
- [ ] Timeouts definidos por papel: statement, lock, idle-in-transaction e (se aplicável) transação, com ordem coerente com o timeout do chamador.
- [ ] Cargas e atualizações em massa desenhadas em lotes por chave, idempotentes e retomáveis, fora do caminho web.
- [ ] Leituras classificadas por tolerância a defasagem; leitura-após-escrita vai ao primário ou a réplica que já alcançou a escrita.
- [ ] Definido onde o código sai do mapeador para SQL explícito.

**Ao revisar**

- [ ] Nenhuma consulta dentro de laço; contagem de consultas por requisição dentro do teto em teste automatizado.
- [ ] O SQL gerado pelo mapeador foi lido e os planos das consultas principais foram inspecionados.
- [ ] Nenhum valor concatenado no texto SQL; identificadores dinâmicos validados por lista fechada.
- [ ] Nenhuma consulta de listagem sem `LIMIT`; nenhum `COUNT(*)` por página sem necessidade.
- [ ] Condição de keyset corresponde ao índice (mesmas colunas, mesma ordem, mesma direção).
- [ ] Conexão devolvida ao pool antes de chamadas externas e processamento longo; sem transação aberta durante espera de usuário ou de serviço externo.
- [ ] Tempo de espera por conexão e métricas do pool configurados.
- [ ] Lotes: tamanho medido, transação curta por lote, pausa entre lotes, cursor persistido.
- [ ] Upsert deduplica o lote por chave de conflito.
- [ ] Erros de timeout tratados: reversão, liberação da conexão, política de repetição.
- [ ] Nada que dependa de estado de sessão se há proxy em modo por transação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma requisição gera dezenas ou centenas de consultas quase idênticas variando só o identificador | N+1: junção, busca em lote por lista de chaves ou projeção; teste de contagem de consultas |
| Tela lenta sem nenhuma consulta lenta no registro do banco | Somar o volume de consultas rápidas; procurar N+1 e consultas por linha |
| Erro de acesso a associação preguiçosa fora de transação "corrigido" estendendo a transação até a renderização | Carregar o necessário no caso de uso e devolver projeção; não manter conexão durante a renderização |
| Associações marcadas como ansiosas por padrão em todo o modelo | Voltar ao preguiçoso e declarar busca conjunta por caso de uso |
| Entidades completas carregadas para exibir duas colunas | Projeção direta |
| Atualização de milhares de linhas lendo cada entidade e salvando uma a uma | Um comando de atualização por predicado, em lotes de chave |
| Pool de centenas de conexões "porque há muitos usuários" | Reduzir para o valor derivado do hardware; deixar fila no pool |
| Latência cai quando o pool é diminuído | Confirmar o dimensionamento por teste de carga e manter o menor valor que sustenta a vazão |
| Soma de pools de N instâncias passa do máximo do servidor; erro de "muitas conexões" ao escalar | Orçamento global de conexões; proxy de conexões; limitar o pool por instância |
| Threads esperam indefinidamente por conexão; requisições empilhadas | Tempo máximo de espera no pool; achar quem segura a conexão; mínimo anti-deadlock do pool |
| Conexão segura durante chamada HTTP externa ou espera de mensagem | Obter a conexão só no trecho de acesso ao banco |
| Sessões "idle in transaction" no catálogo do banco, inchaço de tabela, bloqueios em cadeia | Timeout de transação ociosa; achar o caminho de código que abre transação e espera |
| Comando de DDL espera por um lock e todas as consultas seguintes ficam enfileiradas | Lock timeout baixo no DDL e retentativa em horário de menor tráfego |
| `SET` de sessão, tabela temporária ou lock de sessão atrás de proxy em modo por transação, com comportamento errático | Estado local à transação ou modo por sessão |
| Erros de "prepared statement não existe" ou "já existe" atrás de proxy por transação | Usar suporte de protocolo do proxy a prepared statements ou desabilitar o cache de statements |
| Listagem paginada por offset fica cada vez mais lenta nas páginas finais e mostra linhas repetidas ou perdidas | Keyset com desempate único |
| Keyset sem desempate: linhas somem ou repetem entre páginas | Acrescentar coluna única ao `ORDER BY`, ao índice e ao predicado |
| `COUNT(*)` total em toda página | Estimativa, contagem em cache ou `limite + 1` |
| Limite aplicado na memória da aplicação após junção com coleção | Paginar as chaves da entidade principal no banco e depois buscar associações por lote |
| Comando único atualiza ou remove milhões de linhas e trava a tabela, atrasa réplicas, enche o log | Lotes por chave, transação curta, pausa entre lotes, limite de tempo por execução |
| Upsert feito por "consulta e depois insere ou atualiza" com erros de duplicidade esporádicos | Upsert atômico por chave única |
| Upsert com lote contendo a mesma chave duas vezes e erro intermitente | Deduplicar o lote por chave antes de enviar |
| "Batching" habilitado, mas o log mostra um comando por linha | Verificar geração de chave e configuração do driver; usar chave alocada em blocos ou gerada na aplicação |
| Usuário não vê o que acabou de salvar | Ler do primário, ou de réplica que alcançou a posição da escrita, inclusive nas requisições seguintes |
| Statement timeout global alto ou zero em todos os papéis | Timeouts por papel; teto para o interativo |

## Exemplo agnóstico

Esquema neutro: `pedido(id, cliente_id, criado_em, total)`, `item(id, pedido_id, produto_id, qtd)`, índice em `pedido(criado_em, id)`.

**N+1 e correção (pseudocódigo)**

```
# Errado: 1 + N consultas
pedidos = consulta("SELECT * FROM pedido WHERE cliente_id = :c LIMIT 50", c)
para cada p em pedidos:
    p.itens = consulta("SELECT * FROM item WHERE pedido_id = :p", p.id)   # N consultas

# Certo (busca em lote): 2 consultas, independente de N
pedidos = consulta("SELECT id, criado_em, total FROM pedido WHERE cliente_id = :c ORDER BY criado_em DESC, id DESC LIMIT 50", c)
ids = [p.id para p em pedidos]
itens = consulta("SELECT pedido_id, produto_id, qtd FROM item WHERE pedido_id IN (:ids)", ids)
agrupado = agrupar(itens, por = pedido_id)
```

**Paginação por keyset**

```
# Primeira página
SELECT id, criado_em, total
  FROM pedido
 ORDER BY criado_em DESC, id DESC
 LIMIT :tamanho + 1                     -- uma linha a mais: indica se há próxima página

# Páginas seguintes: o cursor carrega (criado_em, id) da última linha entregue
SELECT id, criado_em, total
  FROM pedido
 WHERE (criado_em, id) < (:ultimo_criado_em, :ultimo_id)   -- comparação de tupla
 ORDER BY criado_em DESC, id DESC
 LIMIT :tamanho + 1

# Sem comparação de tupla no banco:
 WHERE criado_em <= :ultimo_criado_em
   AND (criado_em < :ultimo_criado_em OR id < :ultimo_id)
```

**Atualização em lotes por chave**

```
cursor = 0
repetir:
    ids = consulta("SELECT id FROM pedido WHERE id > :cursor AND status = 'ANTIGO' ORDER BY id LIMIT 1000", cursor)
    se ids vazio: parar
    iniciar transação
        executa("UPDATE pedido SET status = 'ARQUIVADO' WHERE id IN (:ids) AND status = 'ANTIGO'", ids)
        # repetir o predicado: linha cujo status mudou após a seleção fica intacta
    confirmar transação
    cursor = max(ids)
    persistir(cursor)            # retomável
    dormir(10 ms)                # alivia primário e réplicas
    se tempo_decorrido > limite: reagendar e parar
```

**Upsert em lote**

```
lote = deduplicar(registros, por = chave_unica)          # última ocorrência vence
executa("""
  UPSERT INTO produto_estoque (produto_id, deposito_id, qtd)
  VALUES (:p1, :d1, :q1), (:p2, :d2, :q2), ...
  ON CONFLICT (produto_id, deposito_id) DO UPDATE SET qtd = EXCLUIDO.qtd
""", lote)                                                 -- sintaxe de upsert varia por banco
```

**Configuração de conexões e timeouts (valores ilustrativos)**

```
banco: nucleos_fisicos = 8, discos_efetivos = 0 (dados quentes em cache)
pool_total_do_banco ≈ 8*2 + 0 = 16  -> ponto de partida; validar com teste de carga
instancias_da_aplicacao = 4  -> pool por instância = 4
espera_maxima_por_conexao = 2 s

papel interativo:   timeout_comando = 5 s,   timeout_espera_lock = 1 s,   timeout_transacao_ociosa = 15 s
papel job/lote:     timeout_comando = 60 s,  timeout_espera_lock = 5 s,   timeout_transacao_ociosa = 60 s
papel relatório:    timeout_comando = 300 s (réplica de leitura), timeout_transacao_ociosa = 60 s
papel migration:    timeout_espera_lock = 2 s, com retentativa
```

## Referências

**Livros**

- Vlad Mihalcea, *High-Performance Java Persistence*, sumário (cap. 2 gerenciamento de conexões e planejamento de capacidade, cap. 3 batch updates, cap. 4 statement caching, cap. 5 fetching, cap. 13–14 batching e fetching/N+1 em mapeador, parte jOOQ com upsert e keyset) — https://vladmihalcea.com/books/high-performance-java-persistence/ — embasa: escopo das regras de pool, lote, statement cache, fetching e N+1.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 11 (Lazy Load), via página do catálogo — https://martinfowler.com/eaaCatalog/lazyLoad.html — embasa: variantes de carregamento preguiçoso (inicialização preguiçosa, proxy virtual, value holder, ghost).
- Markus Winand, *SQL Performance Explained* (conteúdo correspondente publicado em linha: seek method e "No Offset") — https://use-the-index-luke.com/sql/partial-results/fetch-next-page — embasa: sintaxe de keyset com comparação de tupla, desempate determinístico, índice na ordem do `ORDER BY`, suporte por banco e desvantagens.

**Artigos/papers**

- Jeff Atwood, "Object-Relational Mapping is the Vietnam of Computer Science" (resumo do ensaio de Ted Neward, *The Vietnam of Computer Science*) — https://blog.codinghorror.com/object-relational-mapping-is-the-vietnam-of-computer-science/ — embasa: descompasso objeto-relacional, alternativas (aceitar limitações do ORM, mapeamento manual) e o "segundo esquema". Aberto apenas o comentário de Atwood, não o ensaio original.

**Blogs**

- Vlad Mihalcea, "N+1 query problem with JPA and Hibernate" — https://vladmihalcea.com/n-plus-1-query-problem/ — embasa: mecanismo do N+1, detecção em testes, ansioso × preguiçoso, junção como correção.
- Markus Winand, "Paging Through Results / No Offset" — https://use-the-index-luke.com/no-offset — embasa: por que offset degrada (descarte de linhas, deslocamento por inserção) e por que keyset é estável, limitações e impacto na pilha.
- Martin Fowler, "OrmHate" — https://martinfowler.com/bliki/OrmHate.html — embasa: valor e limite do ORM (80–90% resolvido, saídas para SQL), natureza do descompasso e posição dominante.

**Sites/guias de referência**

- Brett Wooldridge, wiki do HikariCP, "About Pool Sizing" — https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing — embasa: fórmula de dimensionamento, pool pequeno com fila, exemplo de redução de 2048 para 96 conexões, mínimo anti-deadlock do pool, separar pools.
- Documentação do PgBouncer, "Features" — https://www.pgbouncer.org/features.html — embasa: modos de pooling por sessão, transação e comando; recursos que quebram em modo por transação.
- Documentação do PostgreSQL, parâmetros de cliente (timeout_comando, timeout_espera_lock, idle_in_transaction_session_timeout, idle_session_timeout, transaction_timeout) — https://www.postgresql.org/docs/current/runtime-config-client.html — embasa: semântica e avisos dos timeouts.
- Documentação do PostgreSQL, conexões (`max_connections`) — https://www.postgresql.org/docs/current/runtime-config-connection.html — embasa: o servidor aloca recursos com base no máximo de conexões, relação com standby.
- Documentação do PostgreSQL, `PREPARE` — https://www.postgresql.org/docs/current/sql-prepare.html — embasa: parse uma vez e execução repetida, plano genérico × customizado, vida do statement na sessão.
- Documentação do PostgreSQL, `INSERT` — https://www.postgresql.org/docs/current/sql-insert.html — embasa: inserção multilinha, upsert atômico, violação de cardinalidade com chave repetida no lote.
- Documentação do PostgreSQL, `MERGE` — https://www.postgresql.org/docs/current/sql-merge.html — embasa: diferença entre fusão genérica e inserção com tratamento de conflito sob inserção concorrente.
- Documentação do PostgreSQL, "Populating a Database" — https://www.postgresql.org/docs/current/populate.html — embasa: carga em massa (comando dedicado, transação única, índices e chaves estrangeiras depois, estatísticas ao final).
- GitLab, "Batching best practices" — https://docs.gitlab.com/development/database/batching_best_practices/ — embasa: lotes por keyset sobre chave, evitar offset, pausas entre lotes, limite de tempo e de linhas por job, idempotência.
