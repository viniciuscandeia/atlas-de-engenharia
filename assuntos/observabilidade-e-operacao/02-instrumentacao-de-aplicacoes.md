---
assunto: observabilidade-e-operacao
topico: instrumentacao-de-aplicacoes
resumo: "Onde e como instrumentar código: pontos obrigatórios, automática versus manual, bibliotecas, convenções de nomes, atributos de recurso, custo, falha segura, testes e evolução do esquema de telemetria."
quando_ler: "ao projetar um serviço novo, ao escrever uma biblioteca ou middleware compartilhado, ao definir padrão de telemetria entre times ou ao revisar código que emite telemetria"
relacionados: [observabilidade-e-operacao/01-fundamentos-de-observabilidade-e-operabilidade, observabilidade-e-operacao/03-logs-estruturados, observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/06-tracing-distribuido, observabilidade-e-operacao/07-propagacao-de-contexto-e-correlacao-de-sinais, observabilidade-e-operacao/08-amostragem-e-controle-de-volume-de-telemetria, observabilidade-e-operacao/09-pipeline-de-telemetria, observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono, observabilidade-e-operacao/24-revisao-de-prontidao-para-producao]
---
# Instrumentação de aplicações

Este tópico trata do **código que emite telemetria**: onde colocar pontos de medição, quanto deixar para a instrumentação automática, como nomear tudo, como proteger o caminho da requisição e como manter a telemetria testável e evolutiva. Formato de logs está em [Logs estruturados e eventos](./03-logs-estruturados.md). Modelo de métricas e cardinalidade está em [Métricas: tipos, modelo de dados e cardinalidade](./04-metricas-tipos-modelo-e-cardinalidade.md). Profiling não é tratado aqui (assunto 5) e observabilidade no cliente web e móvel pertence ao assunto 19 ([arquitetura de clientes](../arquitetura-de-clientes/)).

## Conceitos

**Instrumentação** é o código que faz um sistema descrever o próprio comportamento: spans (ou eventos), métricas e registros. Sem ela não há observabilidade, pois nenhum pipeline ou painel cria informação que a aplicação não emitiu. Ver [Fundamentos de observabilidade e operabilidade](./01-fundamentos-de-observabilidade-e-operabilidade.md).

**Modelo mental: unidade de trabalho + contexto.** A instrumentação é útil quando cada *unidade de trabalho* (requisição recebida, mensagem consumida, job executado) produz um registro rico (um evento largo ou um span) com muitos atributos, e esse registro se liga às unidades vizinhas por um identificador de trace. Métricas agregadas são derivadas ou complementares, não substitutas. Uma única estrutura passada pelas etapas do processamento e serializada uma vez ao final evita registros dispersos.

**Fronteiras versus interior.** O código observa bem as suas *fronteiras*: o que entra (requisições, mensagens), o que sai (chamadas a dependências) e os limites de recursos (filas, pools, caches). O interior (regras de negócio, decisões) só é visível se alguém o instrumentar de propósito.

**Instrumentação automática** (sem código ou por agente/biblioteca) cobre as fronteiras de bibliotecas conhecidas: servidor de protocolo, cliente de banco, cliente de mensageria. **Instrumentação manual** (por código) acrescenta contexto de negócio e cobre o que nenhuma biblioteca conhece. As duas se complementam: a automática dá cobertura ampla rápido, a manual dá profundidade.

**Convenções semânticas** são nomes compartilhados para operações e atributos comuns (método de requisição, rota, destino de mensageria, código de erro). Seu valor está em usar um único esquema de nomes entre código próprio, bibliotecas e plataformas, de modo que consultas, painéis e alertas funcionem sem tradução entre times. Uma convenção aberta e independente de fornecedor permite trocar o destino da telemetria sem reescrever a instrumentação.

**Atributos de recurso** descrevem *quem* emite, não *o que* aconteceu: nome lógico do serviço, versão, instância, ambiente, região. Ficam anexados a toda a telemetria do processo uma única vez.

**Separação API/implementação.** A instrumentação chama uma interface pequena e estável (API). A implementação concreta (coleta, amostragem, exportação) é configurada pela aplicação final. Sem implementação configurada, a API vira operação nula: o código instrumentado não faz nada e não custa nada. Isso permite que bibliotecas sejam instrumentadas sem impor escolhas a quem as usa.

**Falha segura da telemetria.** A telemetria é secundária ao produto: os próprios padrões abertos afirmam que é preferível perder dados a alterar o comportamento da aplicação instrumentada. Nenhuma chamada de instrumentação pode lançar exceção que chegue ao chamador, bloquear indefinidamente ou consumir memória sem limite.

**Esquema de telemetria.** O conjunto de nomes de spans, métricas e atributos, com seus tipos e unidades, é um contrato com consumidores (painéis, alertas, consultas, SLOs). Mudar um nome quebra consumidores silenciosamente, então o esquema tem ciclo de vida: criar, estabilizar, depreciar, remover.

## Regras

### O que emitir por padrão

1. **DEVE** emitir, para todo serviço antes de produção, os sinais de fronteira de entrada: contagem, latência (distribuição, não só média) e resultado de cada operação recebida, com resultado classificado (sucesso, erro causado pelo cliente, erro causado pelo servidor). Porque: sem isso não é possível calcular disponibilidade, latência nem taxa de erro, base dos indicadores de nível de serviço ([SLI](./11-indicadores-de-nivel-de-servico.md)).
2. **DEVE** emitir, para toda chamada de saída a dependência (banco, outro serviço, cache, fila, API externa), um span ou evento com destino, operação, duração, resultado e número da tentativa. Porque: sem a visão do chamador, não se distingue falha própria de falha de dependência.
3. **DEVE** medir separadamente a latência de respostas bem-sucedidas e de respostas com erro. Porque: erros rápidos (rejeição, limitação de taxa) escondem lentidão real quando misturados à média.
4. **DEVE** instrumentar cada limite de recurso: profundidade e tempo de espera de filas, ocupação de pools de threads e de conexões, taxa de acerto e ocupação de caches, tamanho de lote. Porque: saturação é o sinal antecedente de degradação, e filas só são diagnosticáveis com profundidade e idade da mensagem.
5. **DEVE** carimbar cada mensagem com o instante de enfileiramento e propagar o identificador de trace por ela, medindo o tempo em fila no consumidor. Porque: tempo em fila é parte da latência percebida e não aparece no tempo de processamento. Ver [Observabilidade de dependências, filas e trabalho em segundo plano](./16-observabilidade-de-dependencias-e-processamento-assincrono.md).
6. **DEVE** instrumentar decisões de negócio relevantes (aprovação, recusa, escolha de rota, regra de desconto aplicada, variante de experimento) como atributos da unidade de trabalho. Porque: é o que separa "o serviço está lento" de "o serviço está lento para o plano X no fluxo Y".
7. **DEVE** emitir um sinal periódico de vida (valor 1/0 ou contador de heartbeat) para componentes cuja falha é silenciosa (líder eleito, consumidor ativo, agendador). Porque: ausência de eventos é indistinguível de ausência de tráfego.
8. **DEVE** registrar o contexto da requisição *cedo*, antes de autenticação, validação e limitação, para que rejeições também fiquem registradas. Porque: requisições rejeitadas cedo são as mais difíceis de investigar depois.
9. **DEVE** incluir, em toda unidade de trabalho, identificador de trace, identificador do chamador (ou classe do chamador), operação e categoria do recurso. Porque: permite responder "quem foi afetado" e correlacionar sinais ([Propagação de contexto e correlação entre sinais](./07-propagacao-de-contexto-e-correlacao-de-sinais.md)).
10. **DEVERIA** cobrir os quatro sinais clássicos por componente (latência, tráfego, erros, saturação) e escolher os demais conforme [Seleção de sinais](./05-selecao-de-sinais-de-monitoramento.md). Porque: cobre a maioria das falhas observáveis sem acumular sinais ociosos.
11. **DEVERIA** instrumentar processamento em lote ou offline com: início, fim, duração por etapa, quantidade processada, quantidade com falha e instante da última execução bem-sucedida. Porque: serviços sem requisição precisam de sinais de progresso e de frescor.
12. **DEVERIA** registrar periodicamente o progresso de fluxos de longa duração, não só o início e o fim. Porque: sem isso, um fluxo travado é invisível até acabar.

### Instrumentação automática versus manual

13. **DEVE** começar por instrumentação automática nas fronteiras e acrescentar manual onde houver lógica de negócio, decisão ou operação que as bibliotecas não enxergam. Porque: ganha-se cobertura imediata e a manual fica focada onde agrega valor.
14. **DEVE** tratar a manual como complemento que reutiliza o mesmo trace ativo (spans filhos e atributos no span corrente), nunca como uma segunda árvore paralela. Porque: duas árvores quebram a causalidade.
15. **DEVERIA** adicionar atributos de negócio ao span de entrada já existente, em vez de criar um span novo para cada função. Porque: poucos spans largos custam menos e são mais fáceis de consultar que muitos spans estreitos.
16. **DEVERIA** criar span manual somente para operação com duração própria que importe diagnosticar (chamada a dependência não coberta, etapa pesada, espera em fila, fan-out). Porque: span sem decisão de diagnóstico associada é custo sem retorno.
17. **EVITAR** instrumentar toda função ou todo método. Porque: gera volume, ruído e sobrecarga sem aumentar a capacidade de diagnóstico.
18. **EVITAR** depender só da automática em fluxos críticos de negócio. Porque: ela só conhece o que a biblioteca expõe; o significado do negócio fica fora.

### Bibliotecas, middleware e código compartilhado

19. **DEVE** fazer a biblioteca depender somente da API de instrumentação, nunca da implementação concreta. Porque: a aplicação final é dona da configuração; a biblioteca não pode impor coleta, exportação nem versão.
20. **DEVE** garantir que a biblioteca instrumentada funcione sem custo perceptível quando nenhuma implementação estiver configurada. Porque: a API opera como nula e a biblioteca precisa continuar leve para quem não usa telemetria.
21. **DEVE** identificar a biblioteca instrumentadora (nome e versão do escopo de instrumentação) em toda telemetria que ela emite. Porque: permite filtrar e depurar a origem de dados estranhos.
22. **DEVERIA** instrumentar uma biblioteca apenas quando ela tiver valor próprio: chamadas de rede ou E/S lenta e sujeita a falha, tratadores de requisição ou mensagem, ou envelope de API remota com tentativas. Se ela é uma camada fina sobre APIs já instrumentadas e nenhuma convenção se aplica, não instrumentar. Porque: instrumentação duplicada polui o trace e cobra custo duas vezes.
23. **DEVERIA** criar spans por *operação lógica* e registrar tentativas de rede individuais como spans filhos apenas quando a biblioteca faz retentativas. Porque: retentativa e paginação precisam estar separadas da latência real de rede.
24. **DEVERIA** colocar detalhes verbosos em eventos do span ou em logs, não em spans adicionais. Porque: evita explosão de spans.
25. **DEVERIA** distribuir a instrumentação de biblioteca instável em pacote separado ou opcional, até que nomes e atributos se estabilizem. Porque: mudanças de convenção não devem quebrar quem não usa telemetria.
26. **DEVE** extrair o contexto de trace das requisições e mensagens recebidas e injetá-lo nas chamadas de saída e nas mensagens publicadas, em todo middleware e cliente compartilhado. Porque: uma única biblioteca que não propaga contexto corta o trace para tudo que vem depois.
27. **DEVE** capturar o contexto do chamador no ponto de entrada público da biblioteca e propagá-lo explicitamente por fronteiras assíncronas internas. Porque: execução em outra thread ou tarefa perde o contexto implícito.

### Nomes, atributos e convenções

28. **DEVE** usar a convenção semântica existente antes de inventar nome. Porque: nome padronizado funciona em ferramentas, painéis e bibliotecas sem mapeamento.
29. **DEVE** nomear atributos em minúsculas, com namespaces separados por ponto e palavras compostas em snake_case (por exemplo `pedido.valor_total`). Porque: é a forma que as convenções abertas adotam e evita variantes de grafia.
30. **DEVE** prefixar atributos próprios com um namespace da organização ou da aplicação, nunca com um namespace reservado ou já definido por convenção pública. Porque: reduz o risco de colisão quando a convenção pública adicionar o mesmo nome.
31. **DEVE** manter nome de span de baixa cardinalidade: operação + rota *template* (ou nome lógico da operação), nunca caminho com identificadores nem valores variáveis. Porque: nome de span é chave de agregação; identificadores no nome criam milhões de chaves.
32. **DEVE** colocar dados de alta cardinalidade (identificador de pedido, de usuário, caminho real) em *atributos* de span ou evento, nunca em nomes nem em rótulos de métricas. Porque: atributos de evento suportam alta cardinalidade; rótulos de métrica não ([Métricas: tipos, modelo de dados e cardinalidade](./04-metricas-tipos-modelo-e-cardinalidade.md)).
33. **DEVE** usar nomes de atributos com significado estável, uma só unidade por atributo e a unidade no nome ou na documentação (`duracao_ms`, `tamanho_bytes`). Porque: unidade ambígua produz somas e gráficos errados.
34. **DEVE** definir o nome de um atributo uma única vez em um catálogo versionado (código ou arquivo de esquema) e referenciá-lo por constante, não por string repetida. Porque: evita erros de digitação e permite revisão e busca.
35. **DEVERIA** usar singular para atributo de entidade única e plural com valor em lista para vários. Porque: mantém previsibilidade de consulta.
36. **DEVERIA** marcar nomes de atributos com origem em outro sistema usando o nome do sistema como raiz do namespace. Porque: evita ambiguidade entre domínios.
37. **EVITAR** nomes genéricos (`id`, `type`, `status`, `rule`) sem namespace. Porque: colidem entre componentes e perdem significado.
38. **EVITAR** abreviações que não sejam amplamente reconhecidas. Porque: leitores e ferramentas não as interpretam de modo uniforme.

### Atributos de recurso

39. **DEVE** anexar a toda telemetria, no início do processo e uma só vez: nome lógico do serviço, versão (versão semântica, hash de commit ou identificador de build), identificador da instância, ambiente de implantação e região ou zona. Porque: sem eles não se agrupa por serviço, não se compara versões após implantação nem se isola região com problema.
40. **DEVE** garantir que o nome do serviço tenha valor padrão explícito e não vazio, e que a ausência dele seja detectada em teste ou na implantação. Porque: telemetria sem nome de serviço fica agrupada em um balde "desconhecido".
41. **DEVE** obter esses atributos da configuração do ambiente e do artefato de build, não de constantes no código. Porque: o mesmo artefato roda em ambientes e versões diferentes.
42. **DEVERIA** manter o conjunto de atributos de recurso curto e estável. Porque: cada atributo de recurso entra em todo o volume de telemetria.
43. **EVITAR** identificar o serviço por nome de host. Porque: hosts efêmeros e réplicas distorcem agrupamentos; o host é atributo de instância, não identidade do serviço.

### Custo, sobrecarga e falha segura

44. **DEVE** garantir que toda chamada de instrumentação nunca lance exceção para o chamador. Porque: um erro na telemetria não pode virar erro de negócio.
45. **DEVE** usar filas internas limitadas, com descarte quando cheias e contador de itens descartados. Porque: fila sem limite transforma lentidão do destino de telemetria em esgotamento de memória do serviço.
46. **DEVE** exportar telemetria fora do caminho da requisição (em outra thread ou processo), em lote, com tempo limite em toda exportação e no encerramento. Porque: o caminho da requisição não pode esperar o destino da telemetria.
47. **DEVE** limitar tamanho de campos, quantidade de atributos, de eventos e de links por unidade de trabalho, truncando valores longos e removendo caracteres de controle. Porque: entrada de cliente sem limite causa estouro de custo e de disco.
48. **DEVE** definir de antemão o comportamento quando o destino ou o disco local estiver cheio (descartar, rotacionar, parar de registrar) e monitorar a ocupação. Porque: disco cheio por log derruba o serviço que deveria estar sendo observado.
49. **DEVE** usar a verificação "está gravando?" antes de calcular atributo caro, e informar na criação os atributos necessários à decisão de amostragem. Porque: unidades descartadas pela amostragem não devem pagar o custo de calcular dados que serão jogados fora.
50. **DEVE** emitir telemetria própria de autodiagnóstico (itens descartados, falhas de exportação, tamanho da fila, atraso de exportação), com erros internos registrados uma vez e sem repetição por requisição. Porque: perder telemetria sem saber é pior que perdê-la sabendo.
51. **DEVE** medir o custo da própria instrumentação (CPU, memória, E/S, bytes exportados) em teste de carga sustentado e com carga acima do esperado, por horas. Porque: a sobrecarga só aparece sob carga e sob pico.
52. **DEVERIA** amostrar quando o volume exceder o orçamento, registrando quantos itens foram descartados para permitir estimar totais, e dar prioridade a erros e requisições lentas ([Amostragem e controle de volume e custo de telemetria](./08-amostragem-e-controle-de-volume-de-telemetria.md)). Porque: preserva sinal de diagnóstico e custo previsível.
53. **DEVERIA** oferecer chave de configuração em tempo de execução para elevar a verbosidade por host, por cliente ou por taxa de amostragem, com expiração automática. Porque: permite investigar sem reimplantar e sem deixar o custo alto para sempre.
54. **DEVERIA** permitir modo estrito apenas em ambiente de teste, em que erros de uso da API de telemetria falham em voz alta. Porque: erros de instrumentação são engolidos em produção por projeto e precisam aparecer antes dela.
55. **EVITAR** cálculo de atributo, serialização ou formatação de texto no caminho crítico quando a unidade for descartada ou o nível estiver desligado. Porque: custo invisível é pago por todas as requisições.
56. **EVITAR** I/O síncrona de telemetria (rede ou disco) na thread da requisição. Porque: acopla a latência do serviço à do destino.

### Dados sensíveis

57. **DEVE** usar modelo de adesão explícita (lista permitida) para campos registrados em telemetria, em vez de registrar tudo por padrão. Porque: um novo parâmetro sensível não vaza por omissão.
58. **DEVE** omitir conteúdo de carga útil que não afete roteamento ou comportamento e sanear caminhos e consultas que possam conter segredos. Porque: telemetria costuma ter retenção longa e acesso mais amplo que o banco de produção.
59. **DEVERIA** incluir identidade do chamador suficiente para atender a perguntas de suporte sem expor dado sensível (identificador opaco, classe de cliente). Porque: preserva diagnóstico e privacidade.

### Testes e revisão

60. **DEVE** testar a instrumentação em teste automatizado usando um coletor em memória: verificar que a operação X produz um span com nome, tipo, status e atributos esperados, e que o erro registra status de erro. Porque: como a telemetria nunca lança exceção, falhas dela são silenciosas e só os testes as revelam.
61. **DEVE** testar o caminho de falha da telemetria: destino indisponível, fila cheia, exportador que lança exceção, exportador lento. O teste passa se o resultado de negócio e o tempo de resposta permanecem inalterados. Porque: é a garantia de que falha de telemetria não vira falha do sistema.
62. **DEVE** incluir telemetria na definição de pronto de funcionalidades novas: cada fluxo novo declara quais atributos e sinais emite e como será consultado. Porque: instrumentar depois do incidente é tarde ([Revisão de prontidão para produção](./24-revisao-de-prontidao-para-producao.md)).
63. **DEVERIA** validar nomes e tipos de atributos contra o catálogo do esquema em verificação de integração contínua (nome fora do catálogo, namespace reservado, atributo sem unidade). Porque: automatiza o que a revisão manual deixa passar.
64. **DEVERIA** tratar toda investigação que terminou em beco sem saída como defeito de instrumentação e adicionar a medição que faltava. Porque: instrumentação é trabalho contínuo guiado por perguntas reais.
65. **DEVERIA** remover coleta, sinal e alerta que ninguém consulta. Porque: sinal ocioso é custo e ruído.

### Evolução do esquema

66. **DEVE** tratar nomes de spans, métricas e atributos usados por painéis, alertas ou SLOs como contrato, e nunca remover nem renomear sem período de transição. Porque: consumidores quebram sem erro visível.
67. **DEVE** depreciar em vez de remover: emitir nome antigo e novo em paralelo por um período, comunicar o prazo e só então retirar o antigo. Porque: dá tempo para migrar consultas e alertas.
68. **DEVERIA** registrar, na telemetria ou no pacote, a versão do esquema de convenções utilizada. Porque: permite que o destino traduza nomes entre versões.
69. **DEVERIA** adotar versionamento para o catálogo de atributos e revisão (como para uma API pública) quando uma mudança é incompatível. Porque: o catálogo é uma API entre o código e quem consulta.
70. **EVITAR** reutilizar um nome existente com significado ou unidade diferente. Porque: dados históricos e novos ficam misturados sem que se perceba.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço novo, sem telemetria alguma | Ative instrumentação automática nas fronteiras e atributos de recurso; acrescente manual para decisões de negócio | — |
| Não é possível alterar a aplicação (terceiros, legado) | Use instrumentação automática por agente ou sidecar e observe pelas bordas | Se houver acesso ao código, complete com manual |
| A pergunta é de negócio ("para quais clientes falha?") | Atributo manual no span de entrada | Se bastar rota e status, a automática atende |
| Operação tem duração própria que importa e nenhuma biblioteca a cobre | Span manual filho do span ativo | Atributo ou evento no span corrente |
| Detalhe verboso de uma operação | Evento do span ou log correlacionado | Span novo só se tiver duração relevante |
| Escrevendo biblioteca ou middleware compartilhado | Depender só da API, escopo com nome e versão, propagar contexto | Não instrumentar se for camada fina sobre algo já instrumentado |
| Convenção pública cobre o conceito | Use o nome padrão | Crie atributo próprio com prefixo da organização; proponha upstream se for geral |
| Valor de alta cardinalidade (identificador) | Atributo de span/evento | Nunca como rótulo de métrica nem parte do nome de span |
| Volume acima do orçamento | Amostragem com registro do descarte e prioridade para erros e lentidão | Reduzir atributos e tamanho de campos antes de amostrar |
| Destino de telemetria indisponível | Descartar com contador, sem bloquear a requisição | Nunca acumular sem limite |
| Preciso renomear um atributo usado em alertas | Emitir os dois nomes por um período, migrar consumidores, remover o antigo | Nunca renomear em um único passo |
| Telemetria exige dado sensível para diagnosticar | Identificador opaco ou lista permitida de campos | Omitir o campo |

> Nota (posição minoritária): parte da literatura de observabilidade orientada a eventos recomenda registrar *tudo* como evento largo e derivar métricas depois, em vez de manter métricas pré-agregadas. A posição dominante em práticas operacionais mantém os dois: métricas agregadas para alertas e painéis baratos e estáveis, eventos ou spans largos para investigação. Este tópico segue a posição dominante.

> Nota (posição minoritária): alguns guias de instrumentação de métricas defendem instrumentar em abundância e filtrar no destino; a recomendação de operação em larga escala é medir apenas o que será usado e remover o resto, porque cada sinal tem custo contínuo.

## Checklist

**Ao planejar**

- [ ] Lista de unidades de trabalho do serviço definida (requisições, mensagens, jobs) e do que cada uma emite.
- [ ] Pontos de saída para dependências enumerados, cada um com span ou evento, duração, resultado e tentativa.
- [ ] Limites de recursos enumerados (filas, pools, caches, conexões) e sinal de saturação para cada um.
- [ ] Decisões de negócio relevantes listadas como atributos, com dono do nome no catálogo.
- [ ] Atributos de recurso definidos (serviço, versão, instância, ambiente, região) e de onde vêm.
- [ ] Convenção de nomes e prefixo de namespace da organização decididos e documentados.
- [ ] Orçamento de volume e de sobrecarga definido (CPU, memória, bytes exportados) e plano de teste de carga.
- [ ] Política de falha da telemetria definida: fila limitada, descarte contado, tempo limite, sem I/O síncrona.
- [ ] Política de dados sensíveis definida (lista permitida, truncamento, saneamento).
- [ ] Estratégia de testes de instrumentação (coletor em memória, falha de exportação) prevista.

**Ao revisar**

- [ ] Cada unidade de trabalho emite registro com identificador de trace, chamador (ou classe), operação e resultado classificado.
- [ ] Rejeições antecipadas (autenticação, validação, limite de taxa) também são registradas.
- [ ] Nomes de span têm baixa cardinalidade; identificadores estão em atributos.
- [ ] Nenhum rótulo de métrica carrega identificador de alta cardinalidade.
- [ ] Atributos novos usam convenção existente ou prefixo próprio, com unidade explícita, e estão no catálogo.
- [ ] Nenhum nome existente mudou de sentido ou unidade; renomeações têm período de transição.
- [ ] Bibliotecas dependem só da API e identificam seu escopo (nome e versão).
- [ ] Contexto de trace é extraído na entrada e injetado na saída, inclusive em filas e tarefas assíncronas.
- [ ] Nenhuma chamada de telemetria pode lançar exceção nem bloquear; há testes de falha do exportador.
- [ ] Há teste com coletor em memória cobrindo nome, tipo, status e atributos principais.
- [ ] Campos de entrada externa têm limite de tamanho e saneamento; nada sensível entra por omissão.
- [ ] Atributos caros são calculados só quando a unidade está sendo gravada.
- [ ] Existe autodiagnóstico da telemetria (descartes, falhas, atraso) e alerta sobre ele.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Span nomeado com caminho real (`GET /pedidos/98123`) | Nome com rota *template*; identificador vai para atributo |
| Painéis com milhares de séries por rótulo de usuário | Mover identificador para atributo de evento; rótulos só de baixa cardinalidade |
| Spans em cada função, traces de centenas de spans sem decisão de diagnóstico | Remover spans sem duração própria relevante; usar atributos no span de entrada |
| Só instrumentação automática; "o serviço está lento" sem saber para quem | Adicionar atributos de negócio ao span de entrada |
| Traces cortados na fila ou na chamada assíncrona | Injetar e extrair contexto em todo produtor e consumidor; carimbo de enfileiramento |
| Latência média única misturando erros rápidos com sucessos | Distribuição separada para sucesso e para erro |
| Telemetria só dos erros 5xx e nenhuma dos 4xx | Classificar erros por causa (cliente, servidor) e contar cada motivo |
| Serviço indisponível porque o coletor de telemetria ficou lento | Fila limitada, exportação assíncrona com tempo limite, descarte contado |
| Disco cheio por registros de requisição | Limites de tamanho, rotação, partição separada, política de disco cheio |
| Biblioteca exigindo implementação concreta de telemetria | Depender só da API; implementação fica com a aplicação |
| Mesma operação instrumentada pela biblioteca e pelo agente automático (spans duplicados) | Desligar uma das duas ou acordar a divisão de responsabilidade |
| Atributos com nomes variantes (`userId`, `user_id`, `usuario`) | Catálogo único, constantes, verificação em integração contínua |
| Atributo próprio no namespace de uma convenção pública | Mover para prefixo da organização |
| Renomeação de atributo que silenciou um alerta | Período de emissão dupla, migração dos consumidores, remoção depois |
| Instrumentação nunca testada; ninguém sabe se emite | Teste com coletor em memória e teste de falha do exportador |
| Telemetria sem nome de serviço ou versão | Atributos de recurso obrigatórios, verificados no pipeline de entrega |
| Corpo de requisição inteiro registrado por padrão | Lista permitida de campos; omitir carga útil |
| Verbosidade alta deixada ligada após investigação | Chave de verbosidade com expiração automática |
| Sinais coletados que ninguém consulta | Remover; custo contínuo sem retorno |

## Exemplo agnóstico

Pseudocódigo de um tratador de requisição e de um consumidor de fila, com unidade de trabalho única, atributos de negócio, dependência, fila e falha segura.

```text
# Configuração única no início do processo (atributos de recurso)
recurso = {
  "servico.nome":      env("SERVICO_NOME", padrao="pagamentos"),   # padrão explícito
  "servico.versao":    build.versao,                               # do artefato, não do código
  "servico.instancia": novo_id_estavel_da_instancia(),
  "ambiente":          env("AMBIENTE"),
  "regiao":            env("REGIAO")
}
telemetria.configurar(recurso, fila_max=2048, lote=512, tempo_limite_export_ms=5000,
                      limite_atributos=64, limite_valor_bytes=1024)

# Tratador de entrada
funcao tratar_requisicao(req):
  span = telemetria.iniciar_span(
      nome = req.metodo + " " + req.rota_template,              # baixa cardinalidade
      tipo = ENTRADA,
      atributos_iniciais = {"metodo": req.metodo, "rota": req.rota_template})  # úteis p/ amostragem
  # contexto registrado ANTES de autenticar/validar
  se span.gravando():
      span.atributo("chamador.classe", classe_do_chamador(req))
      span.atributo("url.caminho", sanear(req.caminho))
  tentar:
      autenticar(req)
      pedido = validar(req)
      span.atributo("pedido.id", pedido.id)                     # alta cardinalidade: atributo
      span.atributo("pedido.plano", pedido.plano)
      resultado = processar(pedido, span)
      span.atributo("pedido.decisao", resultado.decisao)        # decisão de negócio
      retornar resultado
  capturar erro_cliente:
      span.atributo("erro.causa", "cliente"); span.atributo("erro.tipo", erro_cliente.codigo)
      retornar resposta_4xx
  capturar erro_servidor:
      span.estado(ERRO); span.atributo("erro.causa", "servidor"); span.atributo("erro.tipo", ...)
      retornar resposta_5xx
  finalmente:
      span.encerrar()                                           # nunca lança; descarta se fila cheia

# Saída para dependência
funcao chamar_dependencia(destino, operacao, dados, span_pai):
  para tentativa em 1..N:
      s = telemetria.iniciar_span("chamar " + destino + " " + operacao, tipo=SAIDA, pai=span_pai)
      s.atributo("dependencia.destino", destino); s.atributo("tentativa", tentativa)
      injetar_contexto_na_chamada(dados)                         # propagação
      tentar:
          resultado = executar(dados, tempo_limite)
      capturar excecao:
          resultado = falha(classificar(excecao))                # timeout, falha de conexão, ...
      finalmente:
          s.atributo("resultado", resultado.classe)
          se nao resultado.ok: s.estado(ERRO)
          s.encerrar()
      se resultado.ok: retornar resultado
      se nao resultado.repetivel: sair do laço                   # erro do chamador não se repete
  lançar FalhaDeDependencia(destino, resultado)                  # esgotou: nunca termina em silêncio

# Consumidor de fila
funcao consumir(mensagem):
  contexto = extrair_contexto(mensagem.cabecalhos)               # continua o trace do produtor
  espera_ms = maximo(0, agora() - mensagem.enfileirada_em)       # relógios de máquinas diferentes
  span = telemetria.iniciar_span("consumir " + fila.nome, tipo=CONSUMO, pai=contexto)
  span.atributo("fila.espera_ms", espera_ms)
  # idade e profundidade da fila são medidas fora do consumidor (tópico 16): aqui sumiriam com ele
  tentar:
      processar(mensagem)
  capturar e:
      span.estado(ERRO); span.atributo("erro.tipo", classe(e))
      relançar e                                                 # o broker decide reentrega ou fila de mortas
  finalmente:
      span.encerrar()

# Exportador (fora do caminho da requisição)
laco_exportador():
  enquanto verdadeiro:
      lote = fila_telemetria.retirar_ate(512, aguardar_ms=5000)
      tentar com tempo_limite(5000):
          destino.enviar(lote)
      capturar qualquer erro:
          contador_descartes_export.somar(tamanho(lote))
          registrar_uma_vez("falha de exportação")               # sem inundar logs
```

Teste de instrumentação (coletor em memória) e de falha:

```text
teste "requisição com erro de servidor marca span como erro":
  coletor = coletor_em_memoria()
  tratar_requisicao(req_que_causa_5xx)
  s = coletor.span("POST /pagamentos")
  afirmar s.estado == ERRO e s.atributos["erro.causa"] == "servidor"

teste "falha do exportador não altera resposta nem latência":
  telemetria.usar_exportador(exportador_que_lanca_excecao())
  t0 = agora(); resposta = tratar_requisicao(req_valida)
  afirmar resposta.ok e (agora() - t0) < limite_latencia
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (eds.), *Site Reliability Engineering*, cap. 6 "Monitoring Distributed Systems" (publicado abertamente pelo Google) — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: quatro sinais de ouro (latência com sucesso e erro separados, tráfego, erros, saturação), monitoramento caixa-branca versus caixa-preta, histogramas em vez de médias, remover coleta não usada, simplicidade da instrumentação.
- Majors, Fong-Jones, Miranda, *Observability Engineering*, caps. 5 a 7 (eventos largos estruturados, tracing, instrumentação com padrão aberto; automática como ponto de partida e atributos personalizados para contexto de negócio) — https://www.google.com/books/feeds/volumes?q=isbn:9781492076445 (apenas a ficha do livro foi aberta; o conteúdo dos capítulos não foi acessível) (não aberto: citado por conhecimento consolidado). A orientação sobre eventos largos e instrumentação automática mais manual é confirmada por outras fontes abertas desta lista (Honeycomb e documentação do padrão aberto de telemetria).

**Artigos/papers**

- David Yanacek, "Instrumenting distributed systems for operational visibility", Amazon Builders' Library — https://builder.aws.com/content/3EuxPBdIiiUhB5IK47p3O3fxhy7/instrumenting-distributed-systems-for-operational-visibility — embasa: uma entrada estruturada por unidade de trabalho, registro cedo do contexto, limites de tamanho e saneamento de entrada, métricas de sucesso 0/1, latência separada de sucesso, instrumentação por dependência, profundidade e tempo em fila, custo e amostragem com contagem de descartes, lista permitida de campos, teste de carga do envio de logs, política de disco cheio.

**Blogs**

- Honeycomb, "Structured events are the basis of observability" — https://www.honeycomb.io/blog/structured-events-are-the-basis-of-observability — embasa: eventos largos estruturados com alta cardinalidade e alta dimensionalidade como unidade básica; ligação de eventos em traces; adoção de padrão aberto e neutro para instrumentar.

**Sites/guias de referência**

- OpenTelemetry, "Semantic Conventions" (conceito) — https://opentelemetry.io/docs/concepts/semantic-conventions/ — embasa: valor de um esquema único de nomes entre código, bibliotecas e plataformas; cobertura para traces, métricas, logs, perfis e recursos.
- OpenTelemetry, "Attribute Naming" — https://opentelemetry.io/docs/specs/semconv/general/naming/ — embasa: minúsculas, namespaces por ponto, snake_case, prefixos próprios (domínio reverso ou nome da aplicação), não usar namespaces reservados, não remover (depreciar) atributos, abreviações, singular/plural.
- OpenTelemetry, "Resource Semantic Conventions" — https://opentelemetry.io/docs/specs/semconv/resource/ — embasa: nome de serviço com valor padrão, versão como versão semântica, hash ou identificador de build; estabilidade variável de ambiente e nuvem.
- OpenTelemetry, "HTTP Spans" — https://opentelemetry.io/docs/specs/semconv/http/http-spans/ — embasa: nome de span baixa cardinalidade (método + rota template; nunca o caminho), status por classe de resposta, um span por tentativa de cliente, caminho real como atributo.
- OpenTelemetry, "Instrumentation" (conceitos) — https://opentelemetry.io/docs/concepts/instrumentation/ — embasa: automática (sem código) nas bordas versus por código, combinação das duas.
- OpenTelemetry, "Instrumenting libraries" — https://opentelemetry.io/docs/concepts/instrumentation/libraries/ — embasa: depender só da API, operação nula sem implementação, quando instrumentar ou não uma biblioteca, spans por operação lógica, identificação do escopo e versão do esquema, testes com coletor em memória, verificação de gravação antes de atributos caros.
- OpenTelemetry, "Error handling in OpenTelemetry" — https://opentelemetry.io/docs/specs/otel/error-handling/ — embasa: nunca lançar exceção, preferir perder dados a alterar a aplicação, autodiagnóstico, modo de tratamento de erro configurável.
- OpenTelemetry, "Trace SDK" — https://opentelemetry.io/docs/specs/otel/trace/sdk/ — embasa: fila de exportação limitada com descarte, tempo limite de exportação, retornos não bloqueantes, limites de atributos, eventos e links, amostragem na criação, verificação de gravação.
