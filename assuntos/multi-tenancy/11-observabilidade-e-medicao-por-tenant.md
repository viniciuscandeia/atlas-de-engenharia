---
assunto: multi-tenancy
topico: observabilidade-e-medicao-por-tenant
resumo: "Como dar visão por tenant à telemetria sem explodir cardinalidade, medir consumo em recursos compartilhados e montar a operação e o suporte por tenant."
quando_ler: "ao definir o que logs, métricas e traces carregam sobre o tenant, ao desenhar medição de consumo para quota, cobrança ou custo, ou ao projetar console administrativo, acesso de suporte e comunicação de incidente"
relacionados: [multi-tenancy/03-resolucao-e-propagacao-do-contexto-de-tenant, multi-tenancy/05-noisy-neighbor, multi-tenancy/06-quotas-por-tenant, multi-tenancy/07-posicionamento-e-roteamento-de-tenants, multi-tenancy/08-ciclo-de-vida-do-tenant, multi-tenancy/12-criptografia-e-conformidade-por-tenant, observabilidade-e-operacao, custo-e-eficiencia, seguranca-por-design, componentes-comuns-de-produto]
---
# Observabilidade, medição de consumo e operação por tenant

Este tópico cobre apenas a visão por tenant. Práticas gerais de logs, métricas, tracing, SLO e alertas estão em [observabilidade-e-operacao](../observabilidade-e-operacao/). Alocação de custo como prática financeira está em [custo-e-eficiencia](../custo-e-eficiencia/). Trilha de auditoria de segurança está em [seguranca-por-design](../seguranca-por-design/). Eventos de analytics de produto estão em [componentes-comuns-de-produto](../componentes-comuns-de-produto/).

## Conceitos

**Por que a visão por tenant existe.** Em infraestrutura compartilhada, a média global esconde o tenant que está mal. Um tenant pode ter 40% de erro enquanto o painel global mostra 0,4%. Sem tenant na telemetria, o suporte não responde "o problema do cliente X é nosso?", a operação não responde "quem foi afetado?" e o negócio não responde "quanto custa servir X?". O mesmo dado de tenant alimenta três usos: diagnóstico, nível de serviço e consumo.

**Três usos, três exigências diferentes.**

| Uso | Precisão exigida | Tolerância a perda | Latência aceitável |
|---|---|---|---|
| Diagnóstico e suporte (logs, traces, eventos) | Alta no detalhe, pode amostrar | Média | Segundos a minutos |
| Saúde e nível de serviço por tenant (métricas agregadas) | Média | Média | Minutos |
| Medição de consumo (quota, cobrança, custo) | Alta para cobrança, aproximada para custo | Nenhuma para cobrança | Lote, horas |

Telemetria de observabilidade é projetada para amostrar e descartar. Medição de consumo para cobrança não pode amostrar. Misturar os dois usos num único pipeline é a origem dos erros mais caros do tópico.

**Cardinalidade.** É o número de valores distintos de uma dimensão. Identificador de tenant é cardinalidade alta, mas limitada e conhecida (milhares a milhões), ao contrário de identificador de usuário ou de requisição (ilimitado). Em armazenamento de séries temporais, cada combinação distinta de valores de rótulo cria uma série nova; custo de memória, de armazenamento e de consulta cresce com o produto das cardinalidades. Em armazenamento de eventos largos, a cardinalidade custa pouco, pois o tenant é só mais um campo em cada evento. Consequência de projeto: **o tenant entra por padrão em eventos (logs estruturados, spans), e entra em métricas agregadas somente de forma controlada**.

**Contexto de tenant na telemetria.** O identificador do tenant resolvido na borda ([03-resolucao-e-propagacao-do-contexto-de-tenant](./03-resolucao-e-propagacao-do-contexto-de-tenant.md)) é copiado para atributos de log, de span e de métrica por um ponto central (middleware, biblioteca de log, processador de spans), nunca pelo código de negócio de cada chamada. Junto do identificador vão atributos de baixa cardinalidade: plano (tier), região ou célula de implantação, modelo de isolamento (silo/pool).

**Medição de consumo (metering).** Registro de quanto cada tenant usou de uma grandeza (requisições, armazenamento, tempo de CPU, transações de negócio, tokens, mensagens). É a fonte de verdade para quota ([06-quotas-por-tenant](./06-quotas-por-tenant.md)), para cobrança por uso e para atribuição de custo. Difere de telemetria: é um registro contábil, com eventos únicos, idempotentes e retidos.

**Rateio de recurso compartilhado.** O custo de um recurso que atende vários tenants (banco, fila, cluster) é dividido entre eles por uma chave de rateio: igualmente, proporcional a uma métrica indicativa (armazenamento, requisições, tempo de processamento) ou proporcional a uma amostra medida. A escolha depende do propósito: estimar custo médio, calcular custo exato para cobrar, ou achar tenants discrepantes. Para achar discrepantes, medição aproximada basta.

**Operação por tenant.** O conjunto de ferramentas internas que trata tenant como objeto de primeira classe: console administrativo (estado, plano, versão, célula, quotas, flags), visão de saúde, acesso de suporte com escopo e trilha, diagnóstico restrito a um tenant e comunicação de incidente segmentada.

## Regras

### Telemetria com tenant

1. **DEVE** incluir o identificador do tenant em todo log estruturado e em todo span, injetado por mecanismo central a partir do contexto de requisição. Porque: injeção manual falha silenciosamente e deixa linhas sem tenant justamente no incidente.
2. **DEVE** registrar tenant também em processos sem requisição (jobs, consumidores de mensagem, tarefas agendadas), propagando o contexto no envelope da mensagem. Porque: carga assíncrona é grande parte do consumo e some do diagnóstico se não carregar tenant.
3. **DEVE** registrar o valor "sem tenant" de forma explícita e alertar sobre a sua taxa, em vez de omitir o campo. Porque: telemetria sem tenant indica falha de propagação ou código fora do caminho padrão.
4. **DEVE** incluir atributos de agrupamento de baixa cardinalidade (plano, célula, região, modelo de isolamento) ao lado do tenant. Porque: permitem agregar por plano ou por célula sem consultar milhares de séries.
5. **DEVE** validar o tenant lido de contexto propagado entre serviços (formato, tamanho, valor conhecido) antes de usá-lo como atributo de telemetria. Porque: contexto propagado não tem verificação de integridade e qualquer ponto do caminho pode alterá-lo. Nunca usar esse valor para decisão de autorização ([04-garantia-de-isolamento-e-prevencao-de-vazamento](./04-garantia-de-isolamento-e-prevencao-de-vazamento.md)).
6. **DEVE** garantir que consulta a logs e traces por usuários da plataforma respeite o escopo de quem consulta, e que o tenant cliente nunca veja telemetria de outro. Porque: telemetria contém dados do tenant e é vetor de vazamento.
7. **DEVERIA** mascarar ou omitir dados pessoais e segredos do tenant em logs, e tratar identificador de tenant como dado interno que não deve ser exposto a terceiros por cabeçalho propagado. Porque: contexto propagado pode chegar a serviços fora do seu controle.

### Cardinalidade em métricas

8. **DEVE** decidir explicitamente, por métrica, se ela tem rótulo de tenant. Padrão: métricas de plataforma e de infraestrutura sem tenant; métricas de aplicação com plano, célula e rota; métrica por tenant só para um conjunto curado (taxa de requisições, taxa de erro, latência em histograma, throttling, consumo). Porque: cada rótulo multiplica séries.
9. **DEVE** estimar séries ativas antes de liberar: `tenants × rotas × códigos de status × buckets de histograma`. Porque: histograma por tenant e por rota é a causa clássica de estouro.
10. **DEVE** impor limite de séries por métrica e por serviço no coletor, com alerta antes do corte. Porque: um tenant novo, um erro de rótulo ou uma rota parametrizada pode multiplicar o custo sem aviso.
11. **DEVE** manter fora de rótulos de métrica qualquer valor ilimitado (usuário, requisição, sessão, caminho com parâmetro). Porque: cardinalidade ilimitada derruba o armazenamento de métricas.
12. **DEVERIA** usar eventos largos (um evento por requisição com tenant, usuário, rota, duração, resultado, célula, versão) como fonte para perguntas por tenant, e derivar delas métricas por tenant somente para os tenants relevantes. Porque: o evento preserva o contexto da requisição e responde a perguntas não previstas.
13. **DEVERIA** agregar em dois níveis: série por tenant para os N maiores consumidores e para tenants marcados como sensíveis (contratos com nível de serviço, tenants em migração), e série por plano ou por faixa para a cauda. Porque: limita o custo mantendo visão do que importa.
14. **EVITAR** amostragem uniforme de traces e eventos sem considerar o tenant. Porque: tenants pequenos desaparecem da amostra. Preferir amostragem por tenant com piso mínimo, e retenção total para erros e para requisições lentas.
15. **EVITAR** tratar a perda de granularidade na cauda como defeito. Porque: o custo de manter série por tenant para milhões de tenants inativos não se paga; a consulta de detalhe é feita sob demanda sobre eventos.

### Saúde e nível de serviço por tenant

16. **DEVE** calcular indicadores de nível de serviço (disponibilidade, taxa de erro, latência) por tenant além do agregado global, ao menos para tenants de planos com compromisso contratual. Porque: a média global esconde tenants degradados.
17. **DEVE** medir o nível de serviço do ponto de vista do tenant (requisições dele, com o resultado que ele recebeu), contando como falha as respostas de rejeição por quota apenas quando a quota não for a causa legítima. Porque: erro por limite excedido é comportamento esperado e polui o indicador de saúde se não for separado.
18. **DEVERIA** definir objetivos por plano (não por tenant individual) e tratar exceções contratuais como configuração. Porque: um objetivo por tenant não escala operacionalmente.
19. **DEVERIA** alertar sobre desvio do tenant em relação ao seu próprio histórico (queda de tráfego, salto de erro), além de limites absolutos. Porque: tenant que para de usar o produto é sinal de falha silenciosa.
20. **DEVERIA** produzir um ranking contínuo dos maiores consumidores por recurso (CPU, I/O, armazenamento, requisições, fila) e da maior variação recente. Porque: é o insumo imediato para investigar vizinho ruidoso ([05-noisy-neighbor](./05-noisy-neighbor.md)) e para ajustar quotas.
21. **EVITAR** orçamento de erro único para todos os tenants num sistema onde um tenant grande concentra o tráfego. Porque: um tenant grande indisponível consome todo o orçamento, e os pequenos podem estar totalmente fora sem que o orçamento mostre.

### Medição de consumo

22. **DEVE** definir o propósito da medição antes de escolher o método: custo médio por tenant, custo exato para cobrança, identificação de discrepantes ou redução de custo total. Porque: o propósito determina a precisão e evita engenharia excessiva.
23. **DEVE** registrar eventos de uso para cobrança e para quota em pipeline próprio, separado da telemetria de observabilidade, sem amostragem. Porque: amostragem e descarte são aceitáveis para diagnóstico e inaceitáveis para contabilidade.
24. **DEVE** tornar o evento de uso idempotente (identificador único do evento ou chave natural), derivado da operação e não gerado por tentativa, gravado na mesma transação do efeito cobrado ou por tabela de saída, com tenant, grandeza, quantidade, unidade, instante de ocorrência e instante de registro. Porque: reentrega é a regra em sistemas distribuídos e duplica cobrança se o evento não for idempotente; gravado fora da transação, uma queda perde o uso ou cobra o que não aconteceu.
25. **DEVE** agregar o consumo de forma assíncrona em lote (janelas por hora ou por dia), mantendo os eventos brutos pelo prazo de contestação. Evento atrasado entra na janela durante um prazo de tolerância; depois do fechamento vira ajuste no ciclo seguinte, nunca alteração de fatura emitida. Porque: precisão em tempo real raramente é necessária e custa caro; os eventos brutos permitem recalcular quando uma regra de preço mudar.
26. **DEVE** reconciliar periodicamente a soma do uso por tenant com o uso total medido no próprio recurso, e o faturado com o sistema de cobrança; o que sobra vira linha "não atribuído", com alerta acima da tolerância. Porque: comparar o custo já rateado com a fatura fecha sempre; só o uso não atribuído revela métrica faltando ou carga sem tenant.
27. **DEVERIA** escolher uma métrica indicativa por recurso compartilhado e revisar a hipótese com medição real de tempos em tempos. Porque: armazenamento pode não representar a carga de computação de um tenant que lê muito.
28. **DEVERIA** preferir métrica de transação de negócio (documentos criados, pedidos processados) quando existir uma função central e fácil de medir. Porque: é barata de instrumentar, em um só ponto, e explicável ao cliente.
29. **DEVERIA** usar métrica ponderada por custo (tempo de processamento, unidades de trabalho) em vez de contagem de requisições quando as requisições tiverem custos muito diferentes. Porque: contar requisições presume que todas custam o mesmo.
30. **DEVERIA** instrumentar os pontos de medição no caminho comum (gateway, camada de acesso a dados, adaptador de fila, camada de armazenamento de objetos), não em cada serviço. Porque: um ponto central cobre serviços novos e evita divergência.
31. **EVITAR** engenharia de precisão acima do necessário. Porque: com tenants pequenos, uniformes e individualmente abaixo de poucos por cento do total, a estimativa por proporção basta e a precisão extra é complexidade frágil.
32. **EVITAR** usar a ferramenta de monitoramento como livro-razão de cobrança. Porque: ela amostra, expira dados e não oferece garantias contábeis.
33. **EVITAR** deixar de medir porque o recurso é compartilhado. Porque: sem linha de base não há como prever custo com crescimento de tenants nem detectar discrepantes.

### Rateio e atribuição

34. **DEVE** etiquetar recursos dedicados com o identificador do tenant e recursos compartilhados com o identificador do grupo (célula, fragmento, pool), mantendo o mapa grupo → tenants em tabela própria. Porque: etiquetas têm limite de quantidade e não cabe uma por tenant num recurso compartilhado.
35. **DEVE** ratear o custo de recurso compartilhado por uma chave explícita e versionada, registrada junto do resultado. Porque: sem a chave registrada, o número é inauditável e não reproduzível.
36. **DEVERIA** separar o custo em três classes: dedicado (atribuição direta), compartilhado variável (rateio por uso) e compartilhado fixo (plataforma, base mínima; rateio por número de tenants ou por receita, ou não rateado). Porque: misturar as classes distorce o custo marginal do tenant.
37. **DEVERIA** relacionar consumo e custo atribuído à receita do tenant, para detectar tenants não lucrativos em planos de preço fixo. Porque: planos fixos exigem política de uso justo baseada em dados.
38. **EVITAR** cobrar do tenant o custo atribuído exato em arquiteturas compartilhadas complexas. Porque: o custo exato por tenant é difícil de obter e a cobrança precisa só é viável para recursos dedicados e extensões específicas.

### Operação e suporte

39. **DEVE** ter, desde a primeira versão em produção, um caminho de leitura por tenant com escopo e trilha; com poucos tenants basta um conjunto de consultas e scripts versionados. **DEVERIA** evoluí-lo para console quando houver dezenas de tenants ou equipe de suporte separada, com: estado do ciclo de vida, plano, célula/região, versão, quotas e consumo corrente, flags e configuração efetiva, saúde (erro, latência, throttling), eventos recentes e acesso aos logs e traces filtrados pelo tenant. Porque: sem ele, o suporte depende de consulta manual ao banco, que é lenta e é fonte de vazamento.
40. **DEVE** usar uma identidade e um caminho de acesso de suporte distintos dos de usuários do tenant, com acesso mínimo, por tempo limitado, com justificativa registrada (ticket) e trilha de tudo que foi visto e alterado. Porque: o suporte acessa dados de cliente e isso precisa ser autorizado e auditável. A trilha em si segue [seguranca-por-design](../seguranca-por-design/).
41. **DEVERIA** exigir consentimento do tenant, ou aprovação de segundo operador, para acesso a conteúdo (não a metadados) em tenants com exigência contratual. Porque: separa o diagnóstico operacional (metadados, taxas, estados) do acesso a dados de negócio.
42. **DEVERIA** oferecer "ver como o tenant" (simulação com escopo e somente leitura) em vez de compartilhar credenciais ou trocar para a identidade do usuário. Porque: reproduz o problema sem expor segredos e sem confundir a autoria nas trilhas.
43. **DEVE** permitir restringir o diagnóstico a um tenant: filtro obrigatório de tenant em consultas de logs, traces e métricas de suporte, com perfil de acesso por escopo (um tenant, um plano, uma célula). Porque: o operador de um chamado não deve ver telemetria de outros tenants.
44. **DEVERIA** permitir ações operacionais com escopo no tenant (aumentar quota temporária, pausar jobs do tenant, limitar taxa, forçar nova leitura de configuração, mover o tenant de célula), todas pelo console e com trilha. Porque: contenção de um tenant problemático não deve exigir mudança global.
45. **DEVERIA** manter chaves de correlação que permitam ir do relato do cliente à evidência (identificador de requisição retornado ao cliente, identificador de tenant e de usuário). Porque: encurta a investigação.

### Incidente por tenant

46. **DEVE** conseguir responder, em minutos, "quais tenants foram afetados?" para um incidente: pela dimensão de falha (célula, fragmento, versão, dependência, região, rota) cruzada com o mapa de posicionamento ([07-posicionamento-e-roteamento-de-tenants](./07-posicionamento-e-roteamento-de-tenants.md)) e com a telemetria de erro por tenant. Porque: a comunicação e a compensação dependem dessa lista.
47. **DEVE** manter o inventário atualizado: tenant → célula/fragmento → versão → flags → plano → contato de incidente. Porque: o impacto por dimensão de falha só se converte em lista de tenants com esse mapa.
48. **DEVERIA** gerar a lista de tenants afetados de forma automática e com carimbo de tempo (início e fim do impacto por tenant), e usá-la na comunicação proativa, no cálculo de crédito de serviço e no relatório posterior. Porque: o impacto real raramente é uniforme.
49. **DEVERIA** segmentar a comunicação por plano e por tenant afetado, com página de status e canal de contato do tenant, em vez de aviso global. Porque: aviso global alarma quem não foi afetado e informa de menos quem foi.
50. **DEVERIA** classificar o incidente também pelo número e pelo peso (plano, receita) de tenants afetados, além do componente. Porque: priorização por impacto de negócio.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Pergunta é de diagnóstico ("o que aconteceu com o tenant X?") | Consultar eventos e traces filtrados por tenant | Se não houver evento com tenant, corrigir a injeção de contexto antes de qualquer outra coisa |
| Número de tenants é pequeno (dezenas a poucas centenas) e rotas são poucas | Métricas com rótulo de tenant, com limite de séries | Métricas por plano/célula e eventos largos para o tenant |
| Número de tenants é grande (milhares ou mais) | Série por tenant só para top-N, tenants sensíveis e tenants contratuais; cauda agregada por plano | Se todos precisarem de série própria, usar armazenamento de eventos em vez de séries |
| Histograma de latência por tenant estoura o limite | Reduzir buckets, remover rota do rótulo ou calcular por tenant em consulta sobre eventos | Subir o limite só com estimativa de custo aprovada |
| Propósito é cobrança por uso | Pipeline de uso sem amostragem, idempotente, com reconciliação | Se for só custo aproximado, métrica indicativa e rateio proporcional |
| Propósito é achar discrepantes em plano fixo | Medição aproximada por tenant (ranking diário) | Medição exata só se o resultado alimentar cobrança |
| Recurso é dedicado ao tenant | Atribuição direta por etiqueta de tenant | Compartilhado: etiqueta de grupo e rateio por chave |
| Recurso compartilhado com uso muito desigual entre tenants | Rateio por métrica ponderada ou medida | Uso uniforme e tenants pequenos: rateio proporcional a uma métrica indicativa ou igualitário |
| Custo fixo de plataforma | Tratar como custo à parte, rateado por regra simples e declarada | Não ratear ao custo marginal do tenant |
| Tenant tem acordo de nível de serviço próprio | Indicador por tenant, com alerta e relatório próprios | Objetivo por plano |
| Incidente afeta uma dimensão de falha | Listar tenants pelo mapa de posicionamento e confirmar pela telemetria de erro | Incidente sem dimensão clara: consultar telemetria de erro agrupada por tenant |
| Suporte precisa ver dado de negócio | Acesso temporário, justificado, com aprovação e trilha | Para metadados e métricas, acesso padrão de suporte com escopo |

> Nota (posição minoritária): parte da literatura de observabilidade defende registrar tenant (e usuário) em toda dimensão, mesmo em métricas, desde que o armazenamento suporte cardinalidade alta, e trata "cardinalidade alta" como requisito e não como risco. A posição dominante em sistemas com armazenamento de séries temporais convencional é restringir rótulos de tenant a um conjunto curado e usar eventos largos para o detalhe. Adote a minoritária apenas se a plataforma de telemetria for de eventos e o custo por evento estiver orçado.

> Nota (posição minoritária): alguns guias recomendam medir consumo exato por tenant em qualquer arquitetura compartilhada. A posição dominante é medir com a precisão exigida pelo propósito e evitar precisão cara quando o objetivo é só estimar custo ou achar discrepantes.

## Checklist

**Ao planejar**

- [ ] Propósito de cada medida definido: diagnóstico, nível de serviço, quota, cobrança, custo.
- [ ] Ponto único de injeção de tenant em logs, spans e métricas; contexto propagado por jobs e mensagens.
- [ ] Atributos de baixa cardinalidade definidos (plano, célula, região, modelo de isolamento).
- [ ] Orçamento de séries por métrica calculado; limite configurado no coletor.
- [ ] Lista curada de métricas com rótulo de tenant e critério de entrada para tenants (top-N, sensível, contratual).
- [ ] Estratégia de amostragem de traces e eventos por tenant com piso mínimo, e retenção total de erros.
- [ ] Pipeline de uso separado da telemetria, idempotente, sem amostragem, com retenção de eventos brutos.
- [ ] Grandeza de consumo escolhida por recurso compartilhado e chave de rateio declarada.
- [ ] Mapa tenant → célula/fragmento → versão → plano → contato de incidente, mantido automaticamente.
- [ ] Caminho de leitura por tenant (scripts versionados ou console) e acesso de suporte com escopo, prazo, justificativa e trilha previstos desde o início.
- [ ] Modelo de comunicação de incidente por tenant e por plano definido.

**Ao revisar**

- [ ] Toda linha de log e todo span em produção têm tenant, ou o valor "sem tenant" explícito com taxa monitorada.
- [ ] Nenhum rótulo de métrica com valor ilimitado; número de séries ativas dentro do orçamento.
- [ ] Contexto de tenant lido de cabeçalho propagado é validado e não é usado para autorização.
- [ ] Consulta de suporte a telemetria exige filtro de tenant e respeita o escopo do operador.
- [ ] Eventos de uso são idempotentes e nascem com o efeito; a soma por tenant é comparada com o uso total medido no recurso, e o não atribuído aparece em linha própria.
- [ ] Evento atrasado tem destino definido: janela em tolerância ou ajuste no ciclo seguinte.
- [ ] A ferramenta de monitoramento não é a fonte da cobrança.
- [ ] Indicadores de saúde separam rejeição por quota de falha do sistema.
- [ ] Existe ranking atualizado de maiores consumidores e dele sai o ajuste de quotas.
- [ ] Simulação de incidente: a lista de tenants afetados sai em minutos.
- [ ] Acesso de suporte a conteúdo é raro, justificado e auditado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Rótulo de tenant em todas as métricas e histogramas; custo de monitoramento cresce com o número de clientes | Curar métricas por tenant; mover detalhe para eventos largos; limite de séries |
| Métrica com rótulo de usuário ou de caminho com parâmetro | Remover o rótulo; registrar no evento |
| Painel só com média global; reclamação de cliente chega antes do alerta | Indicadores por tenant (top-N, sensíveis) e desvio em relação ao próprio histórico |
| Logs sem tenant em jobs e consumidores | Propagar contexto no envelope da mensagem e injetar no consumidor |
| Tenant lido de cabeçalho do chamador sem validação, usado em telemetria e em decisão | Validar formato e existência; autorização só pelo contexto autenticado |
| Cobrança calculada a partir de métricas amostradas do monitoramento | Pipeline de uso próprio, idempotente, sem amostragem |
| Evento de uso sem identificador; reprocessamento duplica consumo | Chave de idempotência e deduplicação na agregação |
| Medição em tempo real de custo e consumo, com sistema complexo e frágil | Agregação em lote assíncrona sobre eventos brutos |
| Custo "exato" por tenant sem chave de rateio documentada | Registrar a chave, versionar e reconciliar com a fatura |
| Soma do consumo por tenant não bate com o total do recurso | Procurar consumo sem tenant (jobs, sistema); acrescentar grandeza faltante |
| Suporte consulta o banco de produção direto, sem trilha | Console administrativo com leitura escopada, justificativa e trilha |
| Suporte usa credenciais do usuário do tenant | "Ver como o tenant" com identidade própria e somente leitura |
| Operador do chamado vê telemetria de todos os tenants | Escopo obrigatório de tenant nas consultas de suporte |
| Descobrir tenants afetados por incidente consultando logs na mão | Inventário de posicionamento atualizado e lista automática por dimensão de falha |
| Aviso de incidente igual para todos os clientes | Comunicação por tenant e por plano afetado |
| Orçamento de erro global único e um tenant grande domina o tráfego | Objetivos por plano e indicadores por tenant sensível |
| Amostragem uniforme de traces faz tenants pequenos sumirem | Amostragem por tenant com piso mínimo; retenção total de erros |
| Tenant inativo mantém séries por anos | Expirar séries e eventos conforme o ciclo de vida ([08-ciclo-de-vida-do-tenant](./08-ciclo-de-vida-do-tenant.md)) |

## Exemplo agnóstico

Pipeline mínimo em quatro camadas, em pseudocódigo neutro.

```text
// 1. Contexto: preenchido uma vez na borda, propagado por requisição, job e mensagem
ctx = { tenant_id, plano, celula, modelo_isolamento }

// 2. Evento largo por requisição (fonte de diagnóstico e de métricas derivadas)
emitir_evento({
  ts, tenant_id, plano, celula, versao, rota_template,   // rota sem parâmetros
  usuario_id, requisicao_id,
  duracao_ms, resultado, rejeitado_por_quota,
  unidades_trabalho                                       // métrica ponderada por custo
})

// 3. Métricas: só o que é curado
metrica_global:   taxa, erro, latencia  por (plano, celula, rota_template)
metrica_tenant:   taxa, erro, latencia, throttling  por (tenant_id)
                  somente se tenant_id em conjunto_monitorado
                  conjunto_monitorado = top_N_consumidores ∪ tenants_sensiveis ∪ tenants_contratuais
limite_series_por_metrica = estimativa(|conjunto_monitorado| × rotas × status × buckets) × folga

// 4. Medição de consumo (fora da telemetria, sem amostragem, idempotente)
// evento_id derivado da operação (ex.: tenant_id + pedido_id + grandeza), igual em toda repetição;
// gravado na transação do efeito, ou na tabela de saída dela
registrar_uso(evento_id, tenant_id, grandeza, quantidade, unidade, ocorrido_em, registrado_em)
  em uma transação:
    INSERT em tabela_uso ON CONFLICT (evento_id) DO NOTHING
    se 0 linhas inseridas: retornar                       // repetido: nem uso nem ajuste de novo
    se a janela de ocorrido_em já fechou: lançar ajuste no ciclo atual

// Agregação em lote por janela
uso_janela(tenant, grandeza, janela) = SOMA(quantidade) em tabela_uso

// Reconciliação: compara uso medido por dois caminhos independentes, antes de ratear
total          = uso_medido_no_recurso(grupo, janela)      // contador do próprio recurso, não a soma dos tenants
nao_atribuido  = total - SOMA(uso_janela(tenant, "unidades_trabalho", janela) para tenant em grupo)
se |nao_atribuido| / total > tolerancia: alertar(grupo, janela, nao_atribuido)

// Rateio de recurso compartilhado: a chave usa o total medido, então o não atribuído não some
chave_rateio_v3(tenant) = uso_janela(tenant, "unidades_trabalho", janela) / total
custo_tenant    = custo_dedicado(tenant)
                + custo_compartilhado_variavel(grupo) × chave_rateio_v3(tenant)
                + custo_fixo_plataforma(grupo) / numero_tenants(grupo)
registrar(custo_tenant, chave = "v3", janela)
registrar_linha("não atribuído", grupo, custo_compartilhado_variavel(grupo) × nao_atribuido / total)

// Incidente: quais tenants foram afetados?
afetados = tenants_em(dimensao_de_falha)                  // via mapa de posicionamento
         ∩ tenants_com_erro_acima_do_normal(janela)       // via telemetria por tenant
comunicar(afetados, segmentado_por = plano)
```

Esquema do inventário usado na operação:

```text
tenant(id, plano, estado, celula, regiao, versao, contato_incidente, criado_em)
acesso_suporte(id, operador, tenant_id, escopo, justificativa_ticket, concedido_ate, aprovador)
trilha_suporte(acesso_id, instante, acao, objeto, resultado)   // detalhes: seguranca-por-design
```

## Referências

**Livros**

- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024), capítulos sobre operações e métricas de SaaS (visão operacional por tenant, métricas e consumo por tenant) — (não aberto: citado por conhecimento consolidado; a regra de que a operação precisa de visões por tenant e por plano é confirmada na fonte aberta do SaaS Lens abaixo) — ficha: http://books.google.com/books?id=bBsEEQAAQBAJ — embasa: contexto de tenant na telemetria, visão operacional por tenant e por plano, medição de consumo.
- Charity Majors, Liz Fong-Jones, George Miranda, *Observability Engineering* (O'Reilly, 2022), capítulos sobre eventos estruturados e dados de alta cardinalidade — (não aberto: citado por conhecimento consolidado; a regra sobre cardinalidade é confirmada na fonte aberta do blog de Honeycomb abaixo) — embasa: eventos largos como fonte, cardinalidade alta em eventos e não em métricas.

**Artigos/papers**

- (nenhum aberto)

**Blogs**

- Honeycomb, "So you want to build an observability tool" (seção sobre cardinalidade) — https://www.honeycomb.io/blog/so-you-want-to-build-an-observability-tool — embasa: definição de cardinalidade, uso de identificador de tenant/usuário em eventos largos, limite de ferramentas de métricas com rótulos de cardinalidade alta, preservação do contexto da requisição no evento.

**Sites/guias de referência**

- Microsoft, Azure Architecture Center, "Measure the consumption of each tenant" — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/measure-consumption — embasa: motivos da medição, métricas indicativas, de transação e por requisição, estimativa quando tenants são pequenos e uniformes, aviso sobre amostragem em ferramenta de monitoramento, dificuldade de custo exato.
- Microsoft, Azure Architecture Center, "Architectural approaches for cost management and allocation in a multitenant solution" — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/cost-management-allocation — embasa: propósito da medição, etiquetas por grupo em recurso compartilhado, instrumentação da aplicação, pipeline próprio para precisão, agregação assíncrona, antipadrões (sem rastreamento, adivinhação, excesso de precisão, tempo real, monitoramento como cobrança).
- AWS, Well-Architected Framework, SaaS Lens, pilar Excelência Operacional, "Operate" (SaaS OPS 1) — https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/operate.html — embasa: visões de saúde por tenant e por plano, drill-down por tenant para suporte, consumo por tenant e por microsserviço, injeção de tenant e plano em logs, instrumentação desde o início.
- OpenTelemetry, "Baggage" — https://opentelemetry.io/docs/concepts/signals/baggage/ — embasa: propagação de identificador de tenant entre serviços, necessidade de copiar explicitamente para atributos, riscos de exposição, ausência de verificação de integridade, validação de chaves esperadas.
- Prometheus, "Metric and label naming" — https://prometheus.io/docs/practices/naming/ — embasa: cada combinação de rótulos cria série nova; não usar rótulos de valor ilimitado.
