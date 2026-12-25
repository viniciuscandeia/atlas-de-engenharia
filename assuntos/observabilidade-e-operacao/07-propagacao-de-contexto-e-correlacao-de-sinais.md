---
assunto: observabilidade-e-operacao
topico: propagacao-de-contexto-e-correlacao-de-sinais
resumo: "Como o contexto de execução (identificadores de trace, bagagem, identificadores de negócio) atravessa threads, processos, filas e lotes sem se perder nem vazar, e como logs, métricas e traces são ligados por esses identificadores."
quando_ler: "ao definir como o identificador de correlação viaja entre serviços, filas e jobs, ao tratar cabeçalhos vindos de fora, ao ligar alerta, trace e log, ou ao investigar traces quebrados"
relacionados: [observabilidade-e-operacao/02-instrumentacao-de-aplicacoes, observabilidade-e-operacao/03-logs-estruturados, observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, observabilidade-e-operacao/06-tracing-distribuido, observabilidade-e-operacao/08-amostragem-e-controle-de-volume-de-telemetria, observabilidade-e-operacao/10-dashboards-e-visualizacao-operacional, observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono, observabilidade-e-operacao/20-debugging-em-producao, identidade-e-acesso, mensageria-e-processamento-assincrono, tempo-dinheiro-e-identificadores]
---
# Propagação de contexto e correlação entre sinais

## Conceitos

**Contexto de execução.** Pequeno contêiner imutável e barato de copiar, associado à unidade de trabalho em andamento (uma requisição, uma mensagem, uma execução de job). Carrega no mínimo o identificador do trace e o identificador do span corrente, mais a decisão de amostragem. Opcionalmente carrega bagagem (pares chave-valor definidos pela aplicação). Sem contexto propagado, cada processo produz telemetria isolada e nenhuma ferramenta consegue reconstruir causalidade.

**Propagação** é o mecanismo que move o contexto. Tem duas metades com problemas distintos:

- **Dentro do processo:** o contexto fica associado à thread, corrotina ou tarefa que executa o trabalho e precisa acompanhá-lo quando o trabalho muda de executor (pool de threads, callback, tarefa agendada, continuação assíncrona). O padrão histórico é guardar o contexto em armazenamento local à thread (ou equivalente local à corrotina) e fazer toda abstração de execução diferida capturar o contexto do criador e restaurá-lo na execução.
- **Entre processos:** o remetente **injeta** o contexto em um portador (cabeçalhos de requisição, metadados de mensagem, campos de um registro de job) e o destinatário **extrai** o contexto desse portador. Inject e extract são operações simétricas, isoladas em um componente (propagador) para que o resto do código não conheça o formato.

**Identificador de trace e identificador de requisição.** O identificador de trace liga spans de um mesmo fluxo causal e vem de um padrão aberto de cabeçalho (versão, trace-id de 16 bytes, parent-id de 8 bytes, flags com o bit de amostragem), acompanhado de um cabeçalho de estado opcional de pares por fornecedor. Identificador de requisição ou "id de correlação" é o nome informal do mesmo papel em sistemas sem tracing: um valor opaco gerado na borda e copiado em todo log e chamada. Em sistema novo, use o identificador de trace como id de correlação único; manter dois identificadores paralelos duplica a propagação e quebra a navegação entre sinais. Geração e formato de identificadores em geral: [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).

**Bagagem (baggage).** Contêiner de pares chave-valor propagado junto com o contexto, para que qualquer serviço a jusante leia valores definidos a montante (tenant, tipo de cliente, origem da campanha). É uma generalização da propagação de metadados causais de ponta a ponta: viaja por fronteiras de thread, aplicação e máquina. Três propriedades dominam o projeto: (1) trafega em cabeçalhos e portanto chega a proxies e a serviços de terceiros; (2) não tem verificação de integridade, qualquer participante pode adicionar, alterar ou remover entradas; (3) **não vira atributo de telemetria sozinha**, é um armazenamento separado que precisa ser lido e copiado explicitamente para spans, logs e métricas. O padrão aberto exige suportar ao menos 64 membros e 8192 bytes no total e proíbe propagar membro parcial ao exceder o limite.

**Correlação de sinais.** Os três sinais são ligados por campos comuns:

| Ligação | Mecanismo | Direção de navegação |
|---|---|---|
| log → trace | cada registro de log recebe trace-id e span-id do contexto ativo no momento da emissão | do log ao span exato; do trace aos logs do span |
| métrica → trace | **exemplar**: amostra de medição (valor, instante, trace-id, span-id, atributos filtrados) anexada a um ponto de métrica agregado | do ponto do gráfico a uma requisição concreta |
| qualquer sinal → qualquer sinal | atributos de recurso (serviço, versão, instância, ambiente) iguais nos três sinais | agrupar e filtrar por origem |
| qualquer sinal → negócio | identificador de negócio (tenant, pedido, usuário) como atributo | investigar "tudo que aconteceu com o pedido X" |

**Identificadores de negócio como eixo de investigação.** O trace-id responde "o que aconteceu nesta requisição"; o identificador de negócio responde "o que aconteceu com esta entidade em todas as requisições". São eixos complementares. Quando o fluxo é assíncrono e longo, o identificador de negócio muitas vezes é a única forma de ligar etapas separadas por horas.

**Por que isto falha em silêncio.** Perder propagação não gera erro: gera um trace curto, órfão ou raiz duplicada. O custo aparece só na investigação de um incidente. Por isso detectar quebra de propagação é requisito do próprio sistema, não conveniência.

**Escopo.** Modelo de spans, tipos de span e relações pai-filho: [06-tracing-distribuido](./06-tracing-distribuido.md). Identidade e autorização do chamador: [identidade-e-acesso](../identidade-e-acesso/). Propagação de prazos e cancelamento: [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/). Geração de identificadores: [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).

## Regras

### Propagação dentro do processo

1. **DEVE** representar o contexto como valor imutável, copiável, acessado por uma API única (obter, definir, restaurar). Porque: mutação compartilhada entre tarefas concorrentes corrompe o pai de spans e mistura requisições.
2. **DEVE** capturar o contexto no momento em que o trabalho é **criado** (submetido ao pool, registrado como callback, agendado) e restaurá-lo no momento em que o trabalho **executa**, restaurando o valor anterior ao terminar. Porque: o executor reaproveita threads; contexto não restaurado vaza para a próxima tarefa e atribui telemetria à requisição errada.
3. **DEVE** concentrar a captura-e-restauração nas abstrações de execução da casa (executores, agendadores, utilitários de callback, adaptadores de concorrência) e proibir uso de primitivas cruas de criação de thread ou tarefa no código de negócio. Porque: um único ponto não instrumentado quebra o trace inteiro; poucos pontos de instrumentação é o que torna a propagação confiável em escala.
4. **DEVE** passar o contexto explicitamente quando a linguagem ou o modelo de concorrência não oferecer armazenamento ambiente confiável (parâmetro de contexto como primeiro argumento). Porque: armazenamento local à thread não acompanha corrotinas, fibras ou pipelines reativos que trocam de thread.
5. **DEVE** garantir que trabalho disparado e esquecido (fire and forget) levado a outro executor carregue o contexto, e decidir conscientemente se continua o trace ou abre um trace novo com link para o original. Porque: trabalho assíncrono sem decisão explícita ou fica órfão ou estende o trace do pai muito além da resposta ao usuário.
6. **DEVERIA** cobrir com teste automatizado cada abstração de execução: propagar o contexto, restaurar o anterior e não vazar entre tarefas consecutivas na mesma thread. Porque: regressões de propagação não geram erro e só são vistas em produção.

### Propagação entre processos

7. **DEVE** isolar inject e extract em um propagador por protocolo (requisição síncrona, mensagem, job) e usar o formato padrão aberto de contexto de trace como formato de fio. Porque: formato padrão preserva o trace através de componentes de fornecedores diferentes e de intermediários.
8. **DEVE** injetar o contexto em **toda** chamada de saída (cliente de rede, publicação de mensagem, enfileiramento de job, chamada a armazenamento e a serviço de terceiros que aceite). Porque: um cliente esquecido é uma quebra por si só.
9. **DEVE** incluir o contexto nos metadados da mensagem (cabeçalhos ou propriedades da mensagem), não no corpo do payload de negócio. Porque: separa preocupação operacional de contrato de domínio e evita versionar o schema de negócio por causa de telemetria.
10. **DEVE** tratar intermediários (proxies, gateways, malhas de serviço, barramentos) de modo que repassem os cabeçalhos de contexto sem alteração, exceto as mutações permitidas pelo padrão (novo parent-id, bit de amostragem com novo parent-id, reinício do trace, atualização do estado por fornecedor). Porque: remover ou reescrever campos de outros fornecedores quebra a correlação.
11. **DEVE** ao extrair contexto inválido (versão proibida, identificadores zerados, formato malformado) ignorar o cabeçalho, iniciar trace novo e descartar o estado por fornecedor associado. Porque: é o comportamento definido no padrão e impede que lixo se espalhe.
12. **DEVE** persistir o contexto junto com o registro quando o trabalho é adiado por armazenamento (job agendado, outbox, tabela de tarefas, fila durável): gravar contexto do criador no registro e extraí-lo na execução. Porque: sem isso, o trabalho executado minutos ou dias depois não tem como se ligar à origem.
13. **DEVERIA** registrar na mensagem o instante de criação e, ao iniciar o processamento, gravar a espera na fila como atributo do primeiro span do consumidor. Porque: a latência de espera é invisível em traces que só medem processamento e é frequentemente a causa real da lentidão ponta a ponta.

### Filas, retentativas, lotes e jobs

14. **DEVE** decidir, por fluxo, entre **continuar o trace** (consumidor como filho do produtor) e **abrir trace novo ligado por link**. Usar a regra: continuar quando o processamento faz parte do que o usuário pediu, o tempo total tem um objetivo de nível de serviço e há poucos consumidores; ligar por link quando o processamento é efeito colateral, pode demorar horas, tem muitos consumidores ou o fan-out é grande. Porque: um trace aberto por horas ou com centenas de ramos fica inutilizável e some das janelas de consulta.
15. **DEVE** usar links (não relação pai-filho) quando um único processamento representa **várias** mensagens (lote, agregação, compactação). O span do lote liga o contexto de criação de cada mensagem; atributos que variam por mensagem vão no link, os iguais vão no span. Porque: um span só tem um pai e a causalidade de lote é de N para 1.
16. **DEVE** preservar o contexto **original** da mensagem em todas as retentativas e no reenvio para fila de mensagens mortas, e dar a cada tentativa um span próprio com número da tentativa como atributo. Porque: reinjetar o contexto do consumidor que falhou desvincula a mensagem da origem; sem span por tentativa, a retentativa é invisível.
17. **DEVE** em jobs agendados e periódicos (sem requisição de origem) abrir um trace raiz por execução e atribuir a ele identificador de negócio quando houver (lote, janela, tenant). Porque: execuções de job não têm chamador a continuar; um trace único longo para todas as execuções é inútil.
18. **DEVE** em processamento em lote offline associar o identificador de correlação a uma unidade de trabalho significativa (faixa de chaves, partição, shard), não a "a execução inteira". Porque: o trace-id único por lote responsabiliza uma requisição por trabalho agregado de muitas; a unidade significativa é o que o operador consulta.
19. **DEVERIA** propagar o bit de amostragem do pai ao consumidor para que a decisão de manter ou descartar seja coerente entre produtor e consumidor. Em trace novo ligado por link, herdar a decisão (e o peso) do contexto de origem em vez de sortear de novo. Porque: amostragem por trace inteiro evita raiz descartada com filhos mantidos, e sortear de novo faz o link apontar para trace descartado. Política de amostragem: [08-amostragem-e-controle-de-volume-de-telemetria](./08-amostragem-e-controle-de-volume-de-telemetria.md).
20. **EVITAR** reutilizar o mesmo span como pai de todas as mensagens de um fan-out grande sem avaliar link. Porque: um trace com milhares de filhos estoura limites de visualização e de armazenamento.

### Bagagem e fronteiras de confiança

21. **DEVE** manter uma lista fechada (allowlist) de chaves de bagagem, com dono, formato, tamanho máximo e finalidade documentados. Porque: bagagem sem catálogo vira depósito de dados e cresce a cada chamada.
22. **DEVE** propagar como bagagem apenas valores curtos, não sensíveis e úteis para análise em vários serviços a jusante (identificador de tenant, classe de cliente, identificador de experimento, identificador de pedido). Porque: tudo que entra é replicado em cada chamada, em cada log e em cada intermediário.
23. **NUNCA** propagar como bagagem credenciais, tokens, segredos, dados pessoais, dados financeiros ou de saúde, nem identificadores que permitam enumerar entidades internas quando a chamada puder chegar a terceiros. Porque: o cabeçalho trafega em claro por proxies e sistemas externos e é logado por qualquer um deles.
24. **NUNCA** usar bagagem ou qualquer valor de contexto de correlação para decidir autenticação, autorização, roteamento de segurança ou cobrança. Porque: não há verificação de integridade e o valor pode ter sido forjado ou alterado por qualquer participante. Identidade do chamador: [identidade-e-acesso](../identidade-e-acesso/).
25. **DEVE** copiar bagagem para atributos de span, log ou métrica de forma **explícita e só para as chaves permitidas**. Porque: copiar tudo deixa o chamador injetar atributos arbitrários na sua telemetria (explosão de cardinalidade, poluição, injeção de conteúdo).
26. **DEVE** impor limite de tamanho (bytes e número de membros) na extração e na injeção e descartar membros inteiros, nunca parciais, ao exceder. Porque: bagagem sem teto aumenta cabeçalhos até a recusa por intermediários e é vetor de negação de serviço.
27. **DEVERIA** monitorar o tamanho médio e o máximo da bagagem e do cabeçalho de contexto por rota. Porque: crescimento silencioso é a falha típica da bagagem.
28. **DEVE** na borda com o público externo (gateway, balanceador de entrada) tratar contexto de entrada como não confiável: validar formato e tamanho, **descartar a bagagem recebida** e decidir se o trace-id recebido é aceito, tornado link ou substituído por um novo (regra 29). Porque: contexto externo pode ser forjado, pode colidir com identificadores existentes e faz o seu serviço continuar um trace que não é seu.
29. **DEVE** para chamadas recebidas de clientes e parceiros não confiáveis **iniciar trace novo** e guardar o identificador externo recebido como atributo ou link; aceitar o trace-id externo como continuação apenas de parceiros contratualmente identificados e autenticados. Porque: o padrão recomenda reinício de trace em fronteiras de confiança para mitigar correlação indevida, ataques de colisão e custo induzido.
30. **DEVE** na saída para terceiros e endpoints públicos **remover bagagem e estado de fornecedor** e decidir caso a caso se envia o contexto de trace. Porque: vaza identificadores internos e a versão do software de monitoramento.
31. **DEVE** não devolver cabeçalhos de propagação nem estado de fornecedor em respostas a chamadores que não participam do trace. A resposta de erro devolve, no corpo, só o identificador de correlação opaco (o próprio trace-id gerado na borda ou um identificador de ocorrência mapeado a ele), como define [mensagens de erro por audiência](../erros-e-validacao/19-mensagens-de-erro-por-audiencia.md). Porque: os cabeçalhos expõem topologia e estado interno, mas o suporte precisa de um valor para localizar o registro.
32. **DEVERIA** limitar a taxa de traces forçados por chamadores externos e distinguir chamadas autenticadas das anônimas ao honrar o bit de amostragem. Porque: um chamador malicioso pode forçar amostragem total e aumentar o custo da telemetria.
33. **DEVE** gerar identificadores de trace com fonte aleatória própria, sem derivar de IP, usuário ou outros dados identificáveis. Porque: identificador previsível ou derivado é dado pessoal e facilita colisão.

### Correlação de sinais

34. **DEVE** que todo registro de log emitido durante o processamento de uma unidade de trabalho carregue trace-id e span-id do contexto ativo, injetados pela camada de log (nunca montados à mão em cada chamada). Porque: é o que permite ir de um span aos logs e vice-versa. Formato de logs: [03-logs-estruturados](./03-logs-estruturados.md).
35. **DEVE** emitir logs fora de qualquer contexto (inicialização, rotinas de fundo sem trace) com campo de trace vazio e atributos de recurso, nunca com identificador inventado. Porque: um identificador falso gera links para traces inexistentes.
36. **DEVE** que logs, métricas e traces do mesmo serviço usem o mesmo conjunto de atributos de recurso com os mesmos nomes e valores (nome do serviço, versão, ambiente, região, instância). Porque: sem nomes idênticos, o filtro de um sinal não encontra o outro.
37. **DEVERIA** anexar exemplares a métricas de latência e de erro (histogramas e contadores de falha) quando o sinal tiver o contexto ativo, com limite de um pequeno número de exemplares por ponto e preferência por amostras de traces mantidos. Porque: é o único elo direto de um ponto agregado de gráfico até uma requisição concreta; exemplar apontando para trace descartado não leva a lugar nenhum. Com amostragem na cauda o emissor não sabe o destino do trace: aceite exemplares mortos e reduza-os mantendo na cauda os traces referenciados por exemplar recente, ou gere os exemplares no pipeline depois da decisão.
38. **EVITAR** colocar trace-id, span-id ou identificador de negócio de alta cardinalidade como **rótulo de métrica**. Porque: cada valor cria uma série; o lugar desses identificadores é exemplar, log e span. Cardinalidade: [04-metricas-tipos-modelo-e-cardinalidade](./04-metricas-tipos-modelo-e-cardinalidade.md).
39. **DEVE** registrar identificadores de negócio autorizados (tenant, pedido) como atributos de span e de log em nível de **raiz da unidade de trabalho** e nos spans de acesso a recursos relevantes, nunca em métricas de alta cardinalidade. Porque: permite filtrar traces e logs por entidade sem inflar métricas.
40. **DEVE** tratar identificador de negócio que seja dado pessoal (identificador de usuário, e-mail, documento) como dado sujeito a retenção e mascaramento: usar identificador interno opaco (preferido) ou hash com chave mantida fora do pipeline (nunca hash simples nem com sal fixo; ver regra 31 de [03-logs-estruturados](./03-logs-estruturados.md)), e aplicar as mesmas regras de acesso da telemetria. Porque: a telemetria costuma ter retenção e acesso mais frouxos que o banco de origem.
41. **DEVERIA** padronizar nomes dos atributos de negócio em um catálogo comum (tenant, pedido, usuário, canal) para todos os serviços. Porque: nomes divergentes por equipe impedem consultas transversais.
42. **DEVE** em eventos assíncronos que cruzam sistemas sem tracing (parceiro, sistema legado) carregar também o identificador de negócio no próprio evento. Porque: é o único elo que sobrevive quando o contexto de trace não acompanha.

### Detecção e correção de quebras

43. **DEVE** medir a saúde da propagação como métrica própria: proporção de traces com raiz ausente, de spans cujo pai não existe, de traces com um único span e de consumidores que iniciam trace sem contexto extraído. Porque: sem métrica, a quebra só é descoberta no incidente.
44. **DEVE** emitir métrica (contador) de extração: contexto presente e válido, ausente, inválido, por serviço e protocolo. Porque: ausência súbita em um consumidor identifica o ponto exato da quebra.
45. **DEVERIA** incluir um teste sintético ou de contrato de ponta a ponta que atravessa cada tipo de fronteira (síncrona, fila, job, lote) com identificador conhecido e verifica o mesmo trace-id e o encadeamento de pais no coletor. Porque: é a única verificação que pega uma biblioteca atualizada que deixou de propagar.
46. **DEVE** ao diagnosticar trace quebrado seguir a árvore de causas (ver Decisões): janela de tempo da consulta, descarte por limite de taxa, amostragem que descarta a raiz mas mantém filhos, exportador que descarta spans sob carga, destino errado, continuação de trace externo, fronteira não instrumentada. Porque: a maioria dos "traces quebrados" é problema de coleta e amostragem, não de propagação.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Chamada síncrona entre serviços próprios | Injetar e extrair o contexto padrão; filho do span cliente | Se o protocolo não tem cabeçalhos (binário legado), adicionar campo de metadados no envelope |
| Chamada recebida de cliente público ou parceiro não confiável | Iniciar trace novo, descartar bagagem, guardar identificador externo como atributo ou link | Parceiro autenticado e contratado: aceitar o trace-id e validar tamanho e formato |
| Chamada de saída para terceiro | Remover bagagem e estado de fornecedor; enviar contexto de trace só se houver contrato | Serviço interno: propagar tudo |
| Mensagem processada faz parte do que o usuário pediu, poucos consumidores, há objetivo de tempo total | Continuar o trace (consumidor filho do produtor) | Efeito colateral, consumo tardio ou fan-out grande: trace novo com link para o produtor |
| Um processamento cobre N mensagens | Span de lote com N links para os contextos de criação | Mensagem única: filho direto do contexto de criação |
| Retentativa ou reentrega | Manter o contexto original; novo span por tentativa com número da tentativa | Reprocessamento manual muito posterior: trace novo com link ao contexto original |
| Job agendado ou periódico | Trace raiz por execução + identificador de negócio da execução | Job disparado por evento: seguir regra de mensagem |
| Trabalho adiado em armazenamento (outbox, tarefas) | Gravar contexto no registro; extrair na execução | Sem armazenamento do contexto: gravar ao menos o identificador de negócio e abrir trace com link manual |
| Valor útil em vários serviços a jusante, curto e não sensível | Bagagem (chave catalogada) + cópia explícita para atributos | Valor só útil no serviço corrente: atributo local, sem propagar |
| Valor sensível ou identificador interno enumerável | Não propagar; resolver por identificador opaco na origem | Precisa decidir autorização: usar o contexto de identidade, não bagagem |
| Precisa ir de gráfico/alerta a uma requisição | Exemplar na métrica com trace-id mantido pela amostragem | Sem exemplares: consultar traces por janela, serviço e atributo do alerta |
| Precisa de "tudo sobre o pedido X" | Consultar logs e traces por atributo de negócio | Fluxo sem tracing: usar o identificador de negócio presente em todos os eventos |
| Trace com spans órfãos (pai ausente) | Verificar na ordem: janela de consulta, limites de ingestão, amostragem por trace, exportador, destino, fronteira sem inject | Se o pai nunca foi emitido, corrigir o ponto de inject do chamador |
| Trace com várias raízes para uma mesma requisição | Procurar fronteira que não extrai (consumidor, gateway que remove cabeçalho, thread sem contexto) | Se o gateway remove cabeçalhos de propósito, tornar a decisão explícita e documentada |
| Trace gigante, cobrindo horas ou milhares de spans | Trocar parent-child por link na fronteira assíncrona | Se o objetivo é medir o tempo total, manter e restringir o fan-out |

> Nota (posição minoritária): parte da prática e da documentação de ferramentas de mensageria recomenda sempre continuar o trace pelo produtor (relação pai-filho) por simplicidade. A posição dominante nas especificações atuais de convenções para mensageria é usar **links** como correlação padrão, e relação pai-filho só em mensagem única e quando o processamento não ocorre dentro de outro span; adota-se aqui essa posição, com a exceção de continuar o trace quando há objetivo de tempo ponta a ponta.

> Nota (posição minoritária): há quem trate bagagem como mecanismo de uso geral para passar qualquer metadado entre serviços (inclusive feature flags e rotas). Aqui, bagagem é reservada a metadados de observabilidade; decisão de negócio, roteamento e segurança não devem depender dela, porque não há verificação de integridade.

> Nota (posição minoritária): para pequenas empresas sem tracing, um identificador de requisição gerado na borda e copiado em logs é suficiente e mais barato. Funciona, mas quando tracing for adotado, migre o valor para o identificador de trace; não mantenha os dois.

## Checklist

**Ao planejar**

- [ ] Definido um único identificador de correlação (o identificador de trace) e o formato de fio padrão aberto.
- [ ] Catalogadas as fronteiras: requisição síncrona, mensagem, job, lote, chamada a terceiro, chamada vinda de fora.
- [ ] Para cada fronteira assíncrona, decidido: continuar o trace ou link; documentada a razão.
- [ ] Listadas todas as abstrações de execução (executores, agendadores, callbacks) e escolhido onde a captura e restauração do contexto ficam centralizadas.
- [ ] Definido o catálogo de bagagem: chaves, dono, tamanho máximo, finalidade; proibição de sensíveis explícita.
- [ ] Definida a política de borda: o que acontece com contexto vindo de fora (trace novo, bagagem descartada, identificador externo guardado).
- [ ] Definida a política de saída para terceiros (remover bagagem e estado de fornecedor).
- [ ] Definido o catálogo de identificadores de negócio e o tratamento de privacidade de cada um.
- [ ] Definidos atributos de recurso comuns aos três sinais.
- [ ] Planejado onde exemplares serão emitidos e como serão alinhados com a amostragem.
- [ ] Definidos os indicadores de saúde da propagação e o teste de ponta a ponta por tipo de fronteira.

**Ao revisar**

- [ ] Todo cliente de saída (rede, fila, job, armazenamento) chama inject; nenhum cria thread ou tarefa fora das abstrações da casa.
- [ ] Contexto restaurado e depois recolocado ao valor anterior após a tarefa; existe teste de não vazamento.
- [ ] Contexto vai em metadados da mensagem e é gravado em registros adiados; retentativas e fila de mortas preservam o contexto original.
- [ ] Mensagens em lote usam links; a espera na fila é registrada.
- [ ] Gateways e proxies repassam cabeçalhos de contexto e não os removem sem decisão explícita.
- [ ] Borda pública valida tamanho e formato, descarta bagagem recebida e inicia trace novo para chamadores não confiáveis.
- [ ] Nenhuma entrada de bagagem com credenciais, dados pessoais ou identificadores enumeráveis; nenhuma decisão de segurança lê bagagem.
- [ ] Cópia de bagagem para atributos limitada à lista permitida.
- [ ] Logs carregam trace-id e span-id automaticamente; logs sem contexto não inventam identificador.
- [ ] Métricas não têm trace-id nem identificadores de negócio de alta cardinalidade como rótulo; exemplares apontam para traces mantidos (com cauda, fração de exemplares mortos medida).
- [ ] Respostas a chamadores externos não vazam cabeçalhos de contexto; o erro traz só o identificador opaco no corpo.
- [ ] Dashboards e alertas oferecem navegação para traces e logs filtrados (ver exemplo).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Traces com um único span por serviço, raízes múltiplas para a mesma requisição | Achar a fronteira que não extrai contexto (consumidor, gateway que remove cabeçalhos, thread sem contexto) e corrigi-la |
| Spans cujo pai não aparece no trace (pai "ausente") | Verificar janela de consulta, descarte por taxa ou exportador, amostragem que descarta a raiz; corrigir amostragem para decidir por trace inteiro |
| Telemetria de uma requisição aparece atribuída a outra | Contexto não restaurado em pool de threads; centralizar captura e restauração e restaurar o valor anterior |
| Trace que dura horas ou tem milhares de filhos | Trocar parent-child por link na fronteira assíncrona; registrar a espera como atributo |
| Retentativa cria trace novo ou apaga a origem | Preservar o contexto original da mensagem e abrir um span por tentativa |
| Dois identificadores de correlação em paralelo (id de requisição e id de trace) | Unificar no identificador de trace; fazer o log emitir só ele |
| Cabeçalho de contexto ou bagagem cresce a cada salto | Impor limites, catalogar chaves, descartar membros inteiros, monitorar tamanho |
| Bagagem com dados pessoais, tokens ou ids internos enviada a terceiros | Remover na saída; catalogar; auditoria periódica de chaves |
| Decisão de acesso, cobrança ou roteamento de segurança lê a bagagem ou o id de correlação | Mover para contexto de identidade verificado; ver identidade-e-acesso |
| Serviço público continua o trace-id enviado pelo cliente | Iniciar trace novo na borda e guardar o id externo como atributo |
| Cabeçalhos de contexto retornam nas respostas públicas | Remover na borda de saída |
| Bagagem copiada integralmente para atributos de span | Copiar só chaves da lista permitida |
| Trace-id ou identificador de negócio como rótulo de métrica | Mover para exemplar, log e atributo de span |
| Logs sem trace-id, ou com id montado manualmente e frequentemente errado | Injetar via camada de log a partir do contexto ativo |
| Nomes de atributos de recurso diferentes entre logs, métricas e traces | Padronizar nomes e valores em catálogo único |
| Exemplares apontam para traces que a amostragem descartou | Alinhar a emissão de exemplares com a decisão de amostragem |
| Job periódico gera um único trace gigante ou nenhum | Trace raiz por execução com identificador de negócio |
| Lote em que uma só requisição "responde" pelo trabalho agregado | Usar links por mensagem; atribuir trace a unidade de trabalho significativa |
| Propagação testada só manualmente após cada upgrade | Teste automatizado de ponta a ponta por tipo de fronteira |
| Telemetria do consumidor sem contexto sem que ninguém perceba | Contador de extração (presente, ausente, inválido) com alerta de variação |

## Exemplo agnóstico

### 1. Propagador: inject e extract

```
interface Propagator:
  inject(context, carrier)     # escreve campos no portador
  extract(carrier) -> context  # lê; contexto vazio se ausente ou inválido

class StandardTraceContextPropagator implements Propagator:
  inject(ctx, carrier):
    if ctx.traceId is valid:
      carrier["trace-header"] = format(version=0, ctx.traceId, ctx.spanId, ctx.flags)
      if ctx.vendorState not empty: carrier["state-header"] = ctx.vendorState
  extract(carrier):
    raw = carrier["trace-header"]
    if raw is null or not valid(raw):          # versão proibida, ids zerados, formato inválido
      return EMPTY_CONTEXT                     # estado por fornecedor também é descartado
    return Context(traceId, parentId, flags, vendorState=carrier["state-header"])
```

### 2. Borda pública: contexto de fora é dado não confiável

```
onRequest(req):
  external = propagator.extract(req.headers)
  trusted = trustedPartner(req)                    # identidade autenticada, não cabeçalho
  continues = external is not EMPTY and trusted
  parent = continues ? external : newRootContext() # decidido ANTES de abrir o span
  span = startSpan("request", parent=parent)
  if external is not EMPTY and not trusted:
    span.addLink(external)                         # só referência; nunca pai
  baggage = trusted ? allowlist(parse(req.headers["baggage-header"])) : EMPTY
  ctx = contextOf(span).withBaggage(baggage)       # os próximos spans são filhos deste
  span.setAttribute("tenant", authenticatedTenant(req))         # dado verificado, não o do cabeçalho
```

### 3. Pool de threads: capturar na criação, restaurar na execução

```
submit(task):
  captured = currentContext()                 # captura quando o trabalho é criado
  executor.run(() ->
    previous = swapContext(captured)          # restaura na execução
    try: task()
    finally: swapContext(previous)            # nunca deixar vazar para a próxima tarefa
  )
```

### 4. Publicação e consumo de mensagem com link, retentativa e espera

```
publish(topic, payload):
  span = startSpan("publish", kind=PRODUCER)
  message = { body: payload, meta: { created_at: now() } }
  propagator.inject(currentContext(), message.meta)   # metadados, não corpo
  broker.send(topic, message)

consume(message):
  origin = propagator.extract(message.meta)           # contexto ORIGINAL, mesmo em retentativa
  span = startSpan("process", kind=CONSUMER,
                   newTrace=true, links=[origin],     # fan-out grande ou processamento tardio
                   sampled=origin.sampled,            # herda a decisão; origem ausente: decide na raiz
                   attributes={ attempt: message.deliveryCount,
                                queue_wait_ms: max(0, now() - enqueuedAt(message)) })
                   # carimbo do broker se houver, senão created_at: relógios de máquinas diferentes
  handle(message)

consumeBatch(messages):
  span = startSpan("process_batch", kind=CONSUMER, newTrace=true,
                   links=[ extract(m.meta) for m in messages ])
```

### 5. Job adiado em armazenamento

```
enqueueJob(job):
  row = { type: job.type, payload: job.payload, run_at: job.runAt,
          trace_context: serialize(currentContext()),   # persistido com o registro
          business_id: job.businessId }
  store.insert("jobs", row)

runJob(row):
  origin = deserialize(row.trace_context)
  span = startSpan("job." + row.type, newTrace=true, links=[origin],
                   attributes={ business_id: row.business_id })
```

### 6. Log correlacionado e exemplar

```
log(level, message, fields):
  ctx = currentContext()
  emit({ time: now(), level, message, ...fields,
         trace_id: ctx.traceId ?? null, span_id: ctx.spanId ?? null,
         resource: SERVICE_RESOURCE })     # mesmos nomes usados em métricas e traces

recordLatency(ms):
  ctx = currentContext()
  histogram.record(ms, labels={ route, status_class },        # sem ids de alta cardinalidade
                   # com amostragem na cauda, sampled não garante que o trace será mantido
                   exemplar = (ctx.sampled ? { trace_id: ctx.traceId, span_id: ctx.spanId, value: ms } : none))
```

### 7. Rota de investigação: alerta, trace, logs

```
1. Alerta dispara em indicador de latência da rota R (janela J).
2. No gráfico do indicador, selecionar o ponto fora do padrão: o exemplar abre o trace T.
   Sem exemplar: buscar traces com serviço=S, rota=R, duração > limite, janela=J.
3. No trace T, localizar o span mais lento ou com erro; ler atributos (tenant, pedido).
4. Do span, abrir os logs filtrados por trace_id=T e span_id=<span>.
5. Para saber se é pontual ou sistêmico: consultar traces e logs por tenant=<x> na janela J
   e comparar com outros tenants.
6. Se o trace estiver incompleto (pai ausente, raiz ausente), seguir a árvore de causas
   da seção Decisões antes de concluir qualquer coisa a partir dele.
```

### 8. Detecção de quebra

```
metrics:
  context_extract_total{service, protocol, result="present|absent|invalid"}
  trace_orphan_span_ratio{service}              # spans cujo pai não chega ao coletor
  trace_single_span_ratio{service, entrypoint}  # entradas sem continuação a jusante

alert quando:
  result="absent" cresce de forma súbita em consumidor que antes recebia contexto
  trace_orphan_span_ratio acima do patamar histórico

teste de contrato (por tipo de fronteira):
  enviar requisição de sonda com identificador conhecido
  esperar no coletor: mesmo trace-id nos spans de todos os serviços,
  encadeamento de pais completo, nenhum span órfão
```

Navegação operacional no restante do assunto: dashboards com link para trace e logs em [10-dashboards-e-visualizacao-operacional](./10-dashboards-e-visualizacao-operacional.md); depuração: [20-debugging-em-producao](./20-debugging-em-producao.md); fila, jobs e dependências: [16-observabilidade-de-dependencias-e-processamento-assincrono](./16-observabilidade-de-dependencias-e-processamento-assincrono.md); instrumentação: [02-instrumentacao-de-aplicacoes](./02-instrumentacao-de-aplicacoes.md); mensageria: [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/); multi-tenancy: [multi-tenancy](../multi-tenancy/); alertas: [13-principios-de-alertas](./13-principios-de-alertas.md).

## Referências

**Livros**

- Yuri Shkuro, *Mastering Distributed Tracing*, caps. 3 (fundamentos de tracing e propagação de contexto distribuído, in-process e inter-process) e 4 (instrumentação, inject/extract, baggage) — https://books.google.com.br/books?id=1ia_wQEACAAJ&redir_esc=y (página aberta mostra só a descrição; texto do livro não aberto: citado por conhecimento consolidado) — embasa: divisão da propagação em dentro e entre processos e uso de inject/extract; confirmado pelas fontes abertas OpenTelemetry (contexto e propagadores) e Dapper (contexto em armazenamento de thread).
- Austin Parker, Daniel Spoonhower, Jonathan Mace, Ben Sigelman e Rebecca Isaacs, *Distributed Tracing in Practice* (apêndice de propagação de contexto) e Ted Young e Austin Parker, *Learning OpenTelemetry* — não abertos (páginas da editora retornaram 403 ou apenas índice): não foram usados como fundamento de nenhuma regra.

**Artigos/papers**

- Benjamin H. Sigelman et al., *Dapper, a Large-Scale Distributed Systems Tracing Infrastructure* (2010), seções 2.2 e 6 — https://static.googleusercontent.com/media/research.google.com/en//archive/papers/dapper-2010-1.pdf (aberto e lido via extração de texto do PDF) — embasa: contexto em armazenamento local à thread, captura do contexto do criador em callbacks e pools, instrumentação concentrada em poucas bibliotecas comuns, limitações com coalescência/lotes (um trace-id único atribui o trabalho a uma só requisição) e uso de identificador associado a unidade de trabalho em processamento em lote.
- Jonathan Mace, Ryan Roelke, Rodrigo Fonseca, *Pivot Tracing: Dynamic Causal Monitoring for Distributed Systems* (SOSP 2015) — https://cs.brown.edu/~jcmace/papers/mace15pivot.pdf (aberto e lido via extração de texto do PDF) — embasa: definição de bagagem como contêiner por requisição propagado por fronteiras de thread, aplicação e máquina; custo de sobrecarga proporcional ao que se propaga; necessidade de dividir e juntar bagagem em execuções que ramificam; recurso de limitar o volume empacotado.

**Blogs**

- Martin Thwaites, *Understanding Distributed Tracing with a Message Bus*, Honeycomb — https://www.honeycomb.io/blog/understanding-distributed-tracing-message-bus — embasa: onde o trace começa e termina em fluxo assíncrono, parent-child versus links, contexto nos metadados da mensagem, flags de amostragem herdadas pelo consumidor.
- Jessica Kerr, *Tracing Is for Async, Too*, Honeycomb — https://www.honeycomb.io/blog/tracing-is-for-async-too — embasa: critério entre um único trace e links, registro da espera como atributo do primeiro span do consumidor.

**Sites/guias de referência**

- W3C, *Trace Context* — https://www.w3.org/TR/trace-context/ — embasa: formato do cabeçalho de trace e do estado por fornecedor, mutações permitidas, tratamento de cabeçalho inválido, reinício de trace em fronteira de confiança, privacidade, riscos de negação de serviço, geração aleatória do identificador.
- W3C, *Baggage* — https://www.w3.org/TR/baggage/ — embasa: formato, limites mínimos (64 membros, 8192 bytes), proibição de propagar membro parcial, riscos de privacidade, remoção antes de cruzar fronteira de confiança.
- OpenTelemetry, *Context propagation* — https://opentelemetry.io/docs/concepts/context-propagation/ — embasa: definição de contexto, propagação, inject e extract, desconfiança de contexto externo.
- OpenTelemetry, *Baggage* — https://opentelemetry.io/docs/concepts/signals/baggage/ — embasa: bagagem não vira atributo automaticamente, ausência de integridade, lista de chaves esperadas, não usar para autenticação ou autorização, remoção em chamadas externas.
- OpenTelemetry, *Logs Data Model* — https://opentelemetry.io/docs/specs/otel/logs/data-model/ — embasa: campos de trace-id, span-id e flags em registros de log e atributos de recurso comuns.
- OpenTelemetry, *Metrics Data Model* (seção Exemplars) — https://opentelemetry.io/docs/specs/otel/metrics/data-model/ — embasa: estrutura de exemplar (valor, instante, trace-id, span-id, atributos filtrados) como elo métrica-trace.
- OpenTelemetry, *Semantic conventions: messaging spans* — https://opentelemetry.io/docs/specs/semconv/messaging/messaging-spans/ — embasa: contexto de criação da mensagem, links como correlação padrão, pai-filho só em mensagem única, links por mensagem em lote.
- Honeycomb Docs, *Data in Honeycomb: missing spans and root span* — https://docs.honeycomb.io/troubleshoot/common-issues/data-in-honeycomb.md — embasa: causas de spans órfãos e raiz ausente (janela, limites, amostragem, exportador, destino, trace externo continuado).
