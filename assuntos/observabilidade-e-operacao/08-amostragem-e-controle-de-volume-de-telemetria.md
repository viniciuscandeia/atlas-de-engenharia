---
assunto: observabilidade-e-operacao
topico: amostragem-e-controle-de-volume-de-telemetria
resumo: "Como reduzir o volume e o custo de telemetria (traces, logs, eventos, métricas) preservando erros, casos lentos e a correção estatística dos agregados."
quando_ler: "ao definir a política de amostragem de traces, logs ou eventos, ao ver a conta de telemetria crescer mais rápido que o tráfego, ou ao calcular taxas, contagens e percentis sobre dados amostrados"
relacionados: [observabilidade-e-operacao/03-logs-estruturados, observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, observabilidade-e-operacao/06-tracing-distribuido, observabilidade-e-operacao/07-propagacao-de-contexto-e-correlacao-de-sinais, observabilidade-e-operacao/09-pipeline-de-telemetria, observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, observabilidade-e-operacao/25-metricas-operacionais-e-antipadroes]
---
# Amostragem e controle de volume e custo de telemetria

## Conceitos

**Por que existe.** Telemetria cresce com o tráfego, com o número de serviços e com a profundidade da instrumentação, e o custo de coletar, transportar, armazenar e consultar cresce junto. A maior parte dos eventos é saudável e quase idêntica; o valor diagnóstico está nos erros, nos casos lentos e nos eventos raros. Amostrar é descartar deliberadamente parte dos dados, escolhendo o que descartar, e guardar informação suficiente para reconstituir os totais verdadeiros.

**Unidade de amostragem.** Para traces, a unidade é o trace inteiro: manter alguns spans e perder outros gera árvores quebradas e inúteis. Para logs e eventos, a unidade é o evento (ou o evento estruturado de uma requisição). Métricas agregadas normalmente **não** são amostradas: controlam-se por agregação e por limite de cardinalidade (ver [métricas e cardinalidade](./04-metricas-tipos-modelo-e-cardinalidade.md)).

**Taxa de amostragem.** Probabilidade `p` de manter um item. Cada item mantido representa `1/p` itens originais; esse valor é o **peso** (ou contagem ajustada). Uma taxa "1 em N" equivale a `p = 1/N`. Sem o peso gravado junto do item, qualquer contagem ou soma sobre dados amostrados é subestimada.

**Amostragem na cabeça (head).** A decisão é tomada no início do trace, antes de conhecer o desfecho, normalmente a partir do identificador do trace e de uma probabilidade. É barata, sem estado, pode rodar no próprio processo e propaga-se pelo contexto do trace. Não consegue considerar erro, latência total ou atributos de spans posteriores.

**Amostragem na cauda (tail).** A decisão é tomada depois que o trace (ou a maior parte dele) foi observado, em um componente que mantém spans em memória por uma janela de espera. Permite políticas como "manter todo trace com erro" e "manter todo trace acima de X ms". Custa estado, memória, roteamento por trace ID e operação.

**Amostragem probabilística consistente.** Todos os participantes derivam um valor pseudoaleatório do mesmo identificador e comparam com um limiar derivado da probabilidade. O identificador só serve de fonte quando se sabe que os bits usados foram gerados aleatoriamente; senão a raiz gera um valor aleatório explícito e o propaga. Como o valor é compartilhado, quem tem limiar menor mantém tudo o que quem tem limiar maior mantém, e a decisão é a mesma em qualquer serviço ou etapa do pipeline. O limiar efetivo é propagado junto do contexto para que etapas posteriores reponderem corretamente.

**Taxa-alvo (por vazão).** Em vez de uma probabilidade fixa, define-se a quantidade desejada de itens mantidos por unidade de tempo; a probabilidade efetiva é derivada do tráfego recente. Serviços de baixo tráfego sobem sua taxa sozinhos e os de alto tráfego a reduzem.

**Amostragem por chave (dinâmica).** O tráfego é agrupado por uma chave (por exemplo rota, classe de status, tenant), cada grupo tem sua taxa, e grupos frequentes são amostrados mais agressivamente que grupos raros. Com uma taxa-alvo média, a taxa de cada grupo é ajustada periodicamente com base na contagem recente do grupo.

**Retenção garantida.** Regras que mantêm toda uma classe (erros, casos lentos, tráfego de depuração explícita, tenants em investigação), até um teto por chave, com taxa 1 **naquela etapa**. O peso final é o produto com as etapas anteriores: depois de uma cabeça a 1 em 10, um erro mantido na cauda pesa 10, não 1.

**Orçamento de telemetria.** Cota de volume (eventos/s, bytes/dia, séries ativas) atribuída a um serviço ou time, com medição, alerta de consumo e ação definida ao estourar.

## Regras

1. **DEVE** gravar a taxa de amostragem (peso ou limiar) em cada item mantido, no momento da decisão. Porque: sem o peso não há como reconstituir contagens, somas e percentis verdadeiros, e cada mudança de taxa quebra a comparação histórica.
2. **DEVE** tomar a decisão de amostragem uma vez por trace e propagá-la a todos os serviços, de modo que o trace seja mantido inteiro ou descartado inteiro. Porque: spans soltos não formam trace e distorcem análises de caminho crítico.
3. **DEVE** reter todos os traces com erro e os acima de um limiar de latência definido a partir do SLO **até um teto por chave e por dono** (ex.: N traces/s por rota e tipo de erro). Acima do teto, amostrar a classe com probabilidade consistente e peso gravado, mantendo a contagem exata em métrica na origem (ver regra 27 de [registro e agregação de erros](../erros-e-validacao/20-registro-e-agregacao-de-erros.md)). Porque: são os casos que a investigação precisa, e a amostragem uniforme os perde com probabilidade `1 - p`; sem teto, um incidente em que tudo falha multiplica o volume retido em até `1 / p` e derruba o pipeline quando ele mais importa.
4. **DEVE** avaliar a retenção garantida antes da amostragem dinâmica ou por taxa; ela só cede ao seu próprio teto e ao limite duro do orçamento. Porque: uma regra dinâmica mal calibrada não pode ter poder de descartar um erro.
5. **DEVE** calcular agregados sobre dados amostrados com ponderação (contagem = soma dos pesos; soma = soma de valor × peso; média = soma ponderada / contagem ponderada). Porque: média simples dos itens mantidos superestima as classes raras retidas com taxa 1.
6. **DEVE** calcular SLIs, taxas de erro e contadores de alerta a partir de métricas agregadas na origem (contadores e histogramas completos), não de traces ou logs amostrados. Porque: indicadores de nível de serviço exigem contagem exata e estabilidade de série; ver [SLI](./11-indicadores-de-nivel-de-servico.md).
7. **DEVE** garantir que, em amostragem na cauda, todos os spans de um trace cheguem à mesma instância do decisor (roteamento determinístico por trace ID entre uma camada de entrada e uma camada decisora). Porque: réplicas diferentes tomariam decisões diferentes e produziriam traces incompletos.
8. **DEVE** dimensionar e monitorar o componente de cauda: traces em memória, janela de espera, spans descartados por estouro, spans que chegam depois da decisão, decisões divergentes. Porque: ele é stateful e, sob pressão, falha em silêncio descartando ou mantendo errado.
9. **DEVE** definir o que acontece quando o decisor de cauda ou o pipeline estoura capacidade (degradar para amostragem na cabeça, limitar taxa, descartar por prioridade) e fazer essa degradação visível em métrica. Porque: descarte não planejado é amostragem enviesada sem peso.
10. **DEVE** limitar a cardinalidade da chave de amostragem dinâmica (dezenas de chaves, raramente mais de poucas centenas) e usar atributos da raiz do trace quando possível. Porque: chave de alta cardinalidade faz cada chave parecer rara, recebe taxa baixa e a taxa-alvo nunca é atingida.
11. **DEVERIA** combinar as duas técnicas em sistemas de alto volume: amostragem na cabeça grossa (ou limitação de taxa) para proteger o pipeline, seguida de amostragem na cauda para manter o que importa. Porque: a cauda sozinha precisa receber e bufferizar 100% do tráfego.
12. **DEVERIA** usar taxa-alvo por vazão em vez de probabilidade global fixa. Porque: probabilidade fixa baixa é boa para alto tráfego, mas perde eventos de serviços de baixo tráfego; a taxa-alvo equilibra os dois sem ajuste manual.
13. **DEVERIA** preferir taxas constantes e previsíveis durante incidentes e planejamento de capacidade, e dinâmicas para o regime normal. Porque: taxa que muda sozinha dificulta raciocinar sobre o que se está vendo no meio de uma crise.
14. **DEVERIA** registrar em cada trace mantido o motivo da retenção (regra que casou, chave usada). Porque: permite auditar a política, medir quanto de cada classe é mantido e depurar "por que este trace existe".
15. **DEVERIA** ter um modo de simulação (marcar a taxa que seria aplicada sem descartar) e uma visão de contagens sem ponderação ao ajustar política. Porque: a política só é confiável depois de ver o efeito sobre dados reais.
16. **DEVERIA** manter uma via de sobrescrita explícita para depuração (flag propagada que força manter o trace) com expiração e limite de taxa. Porque: investigar um caso específico exige poder ligar o rastreamento sob demanda.
17. **DEVERIA** atribuir telemetria a dono (serviço, time, tenant) por rótulo obrigatório e medir volume por dono, com orçamento, alerta de consumo e limite duro de segurança. Porque: sem atribuição ninguém é responsável pelo custo e o crescimento vira problema da plataforma.
18. **DEVERIA** avaliar cada sinal por valor decisório versus custo (quem consulta, com que frequência, que decisão muda, quanto custa por mês) e rebaixar, agregar ou remover o que ninguém usa. Porque: o volume mais barato é o que não é produzido.
19. **DEVERIA** reduzir volume antes do envio sempre que o consumo for agregado: pré-agregar contadores e histogramas, resumir logs repetitivos em contagem, filtrar eventos de baixo valor na origem. Porque: custo de rede e processamento também cai, e não se perde a contagem.
20. **EVITAR** amostrar eventos raros e de alto valor por probabilidade uniforme (falha de segurança, mudança de configuração, transação financeira auditável, resultado de decisão regulada). Porque: a perda de um único evento é inaceitável; use retenção garantida ou registro completo fora do caminho de telemetria de depuração.
21. **EVITAR** decidir amostragem com base em atributo que só existe depois do início do trace usando amostragem na cabeça. Porque: a decisão já foi tomada sem a informação; use cauda ou retenção posterior.
22. **EVITAR** descartar silenciosamente por limite de fila, de memória ou de cota do backend. Porque: o descarte vira viés sem peso gravado; trate overflow como evento medido e, se possível, com prioridade (erros primeiro).
23. **EVITAR** reamostrar em etapas posteriores sem atualizar o peso. Porque: cada etapa que descarta precisa multiplicar o peso (ou elevar o limiar) do item mantido; caso contrário os totais encolhem.
24. **EVITAR** contar distintos (usuários únicos, valores únicos) sobre dados amostrados como se fossem totais. Porque: estimadores de cardinalidade sobre amostra não são corrigidos por peso; calcule na origem.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Volume baixo (poucas dezenas de traces/s), consumo só em agregado, ou obrigação de não descartar | Não amostrar; aplicar agregação e retenção | Amostrar |
| Traces saudáveis e uniformes, sem critério além de volume, e custo de operar decisor stateful não compensa | Amostragem na cabeça, taxa-alvo por serviço | Considerar cauda |
| Precisa manter erros e traces lentos (até o teto) | Cauda sem cabeça antes (ou cabeça mais retenção de erros por outro caminho, como log de erro completo) | Cabeça simples |
| Volume muito alto e orçamento de pipeline limitado | Cabeça grossa para proteger + cauda para reter o importante | Cauda direta, se o pipeline suporta 100% |
| Serviços com tráfego muito diferente | Taxa-alvo por serviço ou amostragem por chave | Probabilidade fixa única |
| Tráfego com poucas classes bem conhecidas (rota, status) | Por chave com taxa-alvo, e regra fixa para erros e lentos | Taxa constante por regra |
| Chave de classificação tem alta cardinalidade | Reduzir a chave (classe de status, rota normalizada, atributo da raiz) | Amostragem uniforme com retenção garantida |
| Incidente em andamento ou planejamento de capacidade | Taxas constantes e previsíveis; elevar retenção do serviço afetado com prazo | Dinâmica normal |
| Decisor de cauda saturado | Degradar para cabeça + limite de taxa, com métrica do evento | Escalar camada decisora |
| Precisa investigar um usuário ou requisição específica | Flag de depuração propagada, com expiração | Retenção temporária por regra (atributo do tenant/usuário) |
| Evento de auditoria ou segurança | Registro completo em trilha própria, fora da amostragem | Nunca amostrar |
| Custo de logs domina | Nível por serviço, amostrar logs de sucesso repetitivos com peso, manter erros até o teto por tipo | Reduzir volume na origem |
| Time estourou orçamento | Limitar taxa do time, alertar o dono, rebaixar sinais de baixo valor | Elevar orçamento com justificativa de valor |

> Nota: a especificação de amostragem probabilística consistente (limiar e valor aleatório propagados no contexto) e a indicação de identificador aleatório ainda estão em desenvolvimento na fonte. Fixe a versão e isole nomes e chaves em um único ponto do código.

> Nota (posição minoritária): parte dos praticantes defende que, se o sistema tolera, não se deve amostrar traces: capturar tudo e controlar o custo por retenção curta em armazenamento barato, consultando só o que for preciso. A posição dominante nas fontes consultadas é amostrar acima de ~1.000 traces/s quando a maioria é saudável, mas o próprio guia de referência da amostragem lista "volume muito baixo", "uso só agregado" e "regulação que proíbe descartar sem via barata" como casos de não amostrar. Outra divergência: o papel original de tracing em larga escala defende que, para serviços de alto tráfego, taxas muito baixas (1 em 1024) bastam porque padrões relevantes aparecem milhares de vezes; a literatura de observabilidade orientada a eventos argumenta que isso falha para eventos raros e favorece cauda e amostragem por chave.

## O que tratar em cada ponto

### Cabeça versus cauda

- **Cabeça**: custo constante e baixo; decisão independente do desfecho; permite desligar a instrumentação antes de gerar spans (economiza CPU na aplicação). Ideal como primeira linha de proteção.
- **Cauda**: decisão com informação completa. Exige: (a) camada de roteamento por trace ID; (b) memória proporcional a `traces/s × janela de espera`; (c) tratamento de spans tardios (herdar decisão anterior mantida em cache de decisões, ou aceitar decisão nova divergente); (d) limite de spans por trace para traces gigantes (decidir ao atingir o limite); (e) monitoramento próprio.
- **Janela de espera**: deve cobrir a duração típica de um trace mais folga; trace mais longo que a janela é decidido incompleto. Medie a fração de traces decididos incompletos.
- **Decisão tomada no meio do caminho**: quando o critério só existe parcialmente (uma parte do caminho conhece o atributo), pode-se bufferizar localmente e confirmar ou descartar depois da decisão do servidor; só é viável com poucos componentes e hops conhecidos, pois desligar requer avisar todos os que já receberam o ID.

### Consistência da decisão ao longo do trace

- Derive a decisão de um valor determinístico do trace (identificador aleatório ou valor aleatório explícito propagado), nunca de sorteio local por serviço.
- Propague o limiar ou a flag "mantido" no contexto; serviços a jusante obedecem à decisão do pai (a menos que a política local exija forçar retenção de erro, que só é possível se o trace for tratado em cauda).
- Amostradores que ignoram o pai só devem rodar na raiz do trace; no meio do trace use o amostrador "segue o pai".
- Se várias etapas amostram (SDK, agente, coletor), todas devem usar a mesma função de decisão consistente e **elevar** (nunca reduzir) o limiar, regravando o peso.
- Se a etapa não souber a probabilidade efetiva, deve apagar o peso em vez de inventá-lo: peso desconhecido é preferível a peso errado.

### Estatísticas corretas depois de amostrar

- Peso do item = `1 / p`. Contagem estimada = `Σ peso`. Soma estimada = `Σ valor × peso`. Média = `Σ valor × peso / Σ peso`.
- Percentis: ordene por valor e acumule pesos até o quantil desejado (percentil ponderado), não percentil simples dos mantidos.
- Se o item foi amostrado em duas etapas independentes, o peso é o produto dos pesos. É o caso de cabeça seguida de regra de cauda por classe ou por chave. Quando todas as etapas comparam o mesmo valor aleatório com limiares (decisão consistente), não se multiplica: vale o menor `p` efetivo.
- Distintos e outros estimadores não lineares não se corrigem por peso simples.
- Estimativas de classes raras com poucos itens mantidos têm alta variância: mostre o tamanho da amostra junto do resultado.
- Retenção de erros com peso 1 (sem cabeça antes) mais amostragem do restante com peso `N` é válida desde que cada item carregue o seu próprio peso; consultas devem ponderar item a item.
- Para afinar a política, use a visão sem ponderação (contagem bruta de itens mantidos) e compare com a visão ponderada.

### Atribuição e limite de custo

- Etiquete toda telemetria com dono (serviço, time, ambiente, tenant quando relevante) na origem ou no pipeline; recuse ou etiquete como "sem dono" o que chegar sem rótulo e cobre isso.
- Meça por dono: spans/s, eventos/s, bytes ingeridos por sinal, séries ativas de métricas, volume de logs por nível.
- Atribua orçamento mensal ou por taxa; alerte em 70-80% de consumo; defina ação em 100% (limitação de taxa, mudança de nível de log, corte de séries de alta cardinalidade); mantenha limite duro global para proteger o backend.
- Limite de taxa por token bucket por dono (rajada limitada, média controlada) evita que erro de configuração de um time derrube todos. Políticas de amostragem declaradas pelo próprio time (dono, estratégia, restrição, validade, nível de detalhe) dão autonomia sem perder o limite global.
- Mostre o custo de volta ao dono (showback), com os sinais mais caros e os menos consultados.
- Custo de infraestrutura em geral está fora do escopo: ver [custo e eficiência](../custo-e-eficiencia/). Retenção por obrigação legal: ver [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/). Amostragem de profiling: ver [escalabilidade e performance](../escalabilidade-e-performance/).

### Valor por sinal versus custo

- Pergunte por sinal: quem consulta, em que decisão, com que frequência, qual o custo mensal, qual a alternativa mais barata (métrica agregada, contagem em log, amostra).
- Ordem de preferência para reduzir: remover o que não é usado → agregar na origem → rebaixar nível/retenção → amostrar com peso → limitar taxa.
- Atributos de alta cardinalidade têm valor alto em eventos e traces (permitem fatiar e depurar) e custo alto como rótulos de métricas; mantenha-os em eventos amostrados e fora das métricas. Ver [métricas e cardinalidade](./04-metricas-tipos-modelo-e-cardinalidade.md).

### Sinais que nunca devem ser amostrados (ou só com garantia)

- Métricas usadas em SLI, SLO e alertas: agregar na origem, contagem exata.
- Eventos de auditoria, segurança, mudança de acesso e transações com obrigação de rastreabilidade.
- Contagem de erros e exceções por tipo: exata, na origem. Os detalhes são retidos por inteiro até o teto e amostrados com peso acima dele.
- Eventos raros por definição: implantações, mudanças de configuração, falhas de infraestrutura, eventos de ciclo de vida.
- Heartbeats e sinais de vivacidade usados como "ausência de dados": amostrar quebra a detecção.
- Traces explicitamente forçados para depuração.
- Dados de sinais de entrada de monitoramento sintético (poucos e de alto valor). Ver [monitoramento sintético](./15-monitoramento-sintetico-e-de-caixa-preta.md).

### Impacto em métricas derivadas e SLIs

- Métricas derivadas de spans (contagem, latência por rota, taxa de erro) calculadas **depois** da amostragem são enviesadas. Gere-as **antes** da amostragem (no SDK ou na camada de entrada do pipeline) ou pondere por peso.
- SLI de disponibilidade e latência: contadores e histogramas na origem. Amostragem não pode alimentar a razão `bons/válidos` salvo ponderação completa e erro de estimativa aceito pelo dono do SLO.
- Alertas baseados em taxa de queima dependem de contagem estável; ver [alertas baseados em SLO](./14-alertas-baseados-em-slo-e-taxa-de-queima.md).
- Mudanças dinâmicas de taxa produzem degraus aparentes em gráficos de contagem bruta; sempre exiba contagem ponderada.
- Retenção de erros com taxa 1 e demais com taxa alta distorce o *mix* observado em contagens brutas (erros parecem mais comuns do que são): sem ponderação, "taxa de erro" calculada sobre os mantidos infla.

## Checklist

**Ao planejar**

- [ ] O sinal precisa mesmo existir? Há decisão que dependa dele e dono que o consulte?
- [ ] Volume atual por sinal, por serviço e por dono medido (eventos/s, bytes, séries).
- [ ] Defini quais classes têm retenção garantida (erro, lento, depuração), o teto de cada uma e o limiar de lentidão a partir do SLO.
- [ ] Simulei a política com 100% de erro e com 100% de requisições lentas: o volume cabe no orçamento.
- [ ] Escolhi cabeça, cauda ou combinação, com justificativa de volume e de custo operacional.
- [ ] Defini função de decisão consistente e como a decisão e o peso são propagados.
- [ ] Defini o formato do peso gravado (probabilidade, limiar ou "1 em N") e que consultas ponderam.
- [ ] Defini política de overflow: o que se descarta primeiro, o que é sempre mantido, como se mede.
- [ ] Se cauda: dimensionei memória, janela de espera, camada de roteamento por trace ID, cache de decisões e limite de spans por trace.
- [ ] Defini a chave de amostragem dinâmica com cardinalidade controlada e taxa-alvo.
- [ ] SLIs e alertas calculados na origem, sem depender de dados amostrados.
- [ ] Orçamento por dono, alertas de consumo, limite de taxa e ação ao estourar.
- [ ] Mecanismo de depuração sob demanda com expiração.

**Ao revisar**

- [ ] Todo item mantido tem peso; itens sem peso são tratados como desconhecidos e não somados.
- [ ] Nenhum serviço amostra com sorteio local independente no meio do trace.
- [ ] Amostrar em mais de uma etapa não reduz o limiar nem perde o peso.
- [ ] Fração de erros mantidos medida e próxima de 100% enquanto abaixo do teto; fração de traces lentos idem; ativações do teto visíveis.
- [ ] Taxa de traces incompletos, spans tardios e spans descartados por overflow visíveis em dashboard.
- [ ] Contagem ponderada bate com a contagem exata de um contador na origem (teste de reconciliação periódico).
- [ ] Nenhuma chave de amostragem com cardinalidade que impeça atingir a taxa-alvo.
- [ ] Sinais de auditoria, vivacidade e SLI fora da amostragem.
- [ ] Cada serviço e time com dono identificado e volume reportado; custo mostrado de volta.
- [ ] Taxa de amostragem documentada por serviço, com data da última revisão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Contagens e taxas calculadas sobre traces/logs mantidos não batem com os contadores da origem | Gravar peso e ponderar; calcular métricas críticas antes da amostragem |
| Traces com spans faltando ou com raiz ausente | Decisão consistente por trace; amostrador que segue o pai; roteamento por trace ID na cauda |
| Erro raro reportado por cliente não tem trace | Retenção garantida de erros (cauda) ou flag de depuração; não depender de probabilidade uniforme |
| Amostragem uniforme de 1 em 1000 em serviço de poucos requests por segundo | Taxa-alvo por vazão ou taxa 1 para baixo tráfego |
| Decisor de cauda reinicia e traces de uma janela somem | Planejar perda aceitável, réplicas com roteamento determinístico, métrica de traces perdidos |
| Réplicas do decisor recebem spans aleatórios | Camada de entrada que roteia por hash do trace ID |
| Taxa-alvo nunca atingida; muitas chaves | Reduzir cardinalidade da chave, usar atributos da raiz, aumentar intervalo de ajuste |
| Gráfico de requisições sobe ou cai em degraus ao mudar a taxa | Exibir contagem ponderada; registrar mudanças de política |
| SLI de latência baseado em spans amostrados | Histograma na origem |
| Alerta de ausência de dados dispara depois de ativar amostragem | Excluir heartbeats; alertar sobre métrica agregada |
| Fatura de telemetria sobe sem que ninguém responda por ela | Rótulo de dono obrigatório, orçamento e alerta por dono |
| Logs de depuração ligados em produção por semanas | Nível com expiração; amostrar logs de sucesso com peso, manter os de erro até o teto por tipo |
| Rótulo de métrica com identificador de usuário ou de requisição | Mover para eventos/traces amostrados; manter métricas com cardinalidade limitada |
| Ninguém consulta um dashboard ou sinal que gera 20% do custo | Revisão periódica de valor por sinal; remover ou rebaixar |
| Descarte por estouro de fila sem medição | Métrica de descarte por motivo; prioridade para erros; limite por dono |
| Distintos (usuários únicos) calculados em dados amostrados | Calcular na origem ou com estimador específico de cardinalidade antes da amostragem |

## Exemplo agnóstico

Política declarativa para um serviço. Ordem de avaliação: retenção garantida primeiro (até o teto), depois dinâmica. O `budget` é o limite que vence.

```
policy "checkout":
  owner: team-pagamentos
  budget: { max_traces_per_sec: 50, max_bytes_per_day: 40GB }   # limite duro, somadas todas as regras
                                       # estourou: eleva a taxa das regras 5, 4, 2 e 1, nessa ordem, gravando o peso

  rules (first match wins):
    1. if trace.has_error            -> keep, rate=1, reason="error",
                                        cap=20/s por [root.route, error.type]
                                        acima do cap: rate dinâmica, reason="error_capped"
    2. if trace.duration_ms >= 800   -> keep, rate=1, reason="slow",         # derivado do SLO
                                        cap=10/s por [root.route]
                                        acima do cap: rate dinâmica, reason="slow_capped"
    3. if attr("debug_force") == true-> keep, rate=1, reason="debug", ttl=2h
    4. if root.route == "/health"    -> sample, rate=1000, reason="noise"
    5. else per_key_target_rate:
         key = [root.route, status_class]       # < 100 chaves
         goal_average_rate = 50
         adjust_interval = 60s
         reason = "dynamic"

sample_rate_final = sample_rate_cabeca * sample_rate_regra
record on every kept trace: { sample_rate_final, reason, sample_key }
# cabeça a 1 em 10: erro mantido pela regra 1 grava 10. Só há todos os erros se a cabeça for 1 em 1
# ou se o erro tiver caminho próprio (log de erro na origem).
# taxa da cabeça ausente: gravar peso desconhecido, nunca supor 1.
```

Decisão na cabeça (SDK), com propagação:

```
function head_decide(ctx, threshold):            # só na raiz do trace
  if ctx.random_value existe:                   # valor explícito recebido no contexto
    r = ctx.random_value
  else if ctx.trace_id_declarado_aleatorio:     # indicador do contexto: 56 bits baixos aleatórios
    r = low_56_bits(ctx.trace_id)
  else:                                         # identificador sequencial, com relógio ou legado
    r = random_56_bits(); ctx.random_value = r  # propagado sem alteração a todo o trace
  keep = r >= threshold               # threshold = (1 - p) * 2^56
  return { keep, threshold }          # threshold viaja no contexto
# serviço a jusante: segue a decisão e o threshold do pai
```

Pipeline de cauda em duas camadas:

```
camada A (stateless): recebe spans -> hash(trace_id) -> instância da camada B
camada B (stateful):  buffer por trace_id, espera janela_de_espera,
                      avalia regras 1..5, mantém ou descarta o trace inteiro,
                      grava sample_rate_final no item mantido,
                      guarda decisão em cache para spans tardios,
                      expõe: traces_em_memoria, descartes_por_overflow,
                             spans_tardios, traces_incompletos
sob overflow: degrada para amostragem na cabeça + limite de taxa, e conta o evento
```

Consulta ponderada (SQL padrão, esquema `spans(duration_ms, sample_rate, route)`):

```sql
SELECT route,
       SUM(sample_rate)                          AS contagem_estimada,
       SUM(duration_ms * sample_rate) / SUM(sample_rate) AS media_ms
FROM spans
GROUP BY route;
```

Percentil ponderado (pseudocódigo): ordenar por `duration_ms`; acumular `sample_rate` até alcançar `q × Σ sample_rate`; o valor corrente é o percentil `q`.

Atribuição de custo por dono:

```
metrica ingestao_bytes{dono, sinal} ; alerta: > 80% do orçamento do mês
ao atingir 100%: limite de taxa por token bucket do dono (rajada B, média R),
                 rebaixar nível de log, cortar séries de alta cardinalidade
limite duro global protege o backend independentemente dos orçamentos
```

## Referências

**Livros**

- Majors, Fong-Jones, Miranda, *Observability Engineering*, cap. 17 "Cheap and Accurate Enough: Sampling" (não aberto: citado por conhecimento consolidado; a página do capítulo na editora retornou 403, e o conteúdo foi confirmado por documentação aberta dos mesmos autores/empresa e pela especificação aberta) — https://www.oreilly.com/library/view/observability-engineering/9781492076438/ch17.html — embasa: estratégias de amostragem (constante, por chave, dinâmica, cabeça/cauda), gravar a taxa para ponderar, custo versus valor.
- Shkuro, *Mastering Distributed Tracing*, cap. 8 "Sampling" (não aberto: citado por conhecimento consolidado; as páginas da editora retornaram 403, só trechos de resultado de busca foram vistos) — https://www.oreilly.com/library/view/mastering-distributed-tracing/9781788628464/ch08s02.html — embasa: amostragem na cabeça consistente versus na cauda, amostragem adaptativa, limite de decisão de cabeça para eventos raros.

**Artigos/papers**

- Sigelman et al., *Dapper, a Large-Scale Distributed Systems Tracing Infrastructure* (2010) — https://static.googleusercontent.com/media/research.google.com/en//archive/papers/dapper-2010-1.pdf — embasa: amostragem uniforme 1/1024 como ponto de partida, falha em baixo tráfego, amostragem adaptativa por taxa-alvo, gravar a probabilidade usada junto do trace, amostragem secundária na coleta, taxas agressivas em alto tráfego.
- Kaldor et al., *Canopy: An End-to-End Performance Tracing and Analysis System* (SOSP 2017) — https://cs.brown.edu/~jcmace/papers/kaldor2017canopy.pdf — embasa: token bucket global e por tenant, políticas de amostragem declaradas por dono com restrições e validade, tracing oportunista e seus limites, roteamento por trace ID, limitação da investigação de uma requisição não amostrada.
- Google Research, página do paper Dapper — https://research.google/pubs/dapper-a-large-scale-distributed-systems-tracing-infrastructure/ — embasa: amostragem como escolha de projeto central para baixo overhead.

**Blogs**

- Honeycomb, *Dynamic Sampling by Example* — https://honeycomb.io/blog/dynamic-sampling-by-example — embasa: taxa constante, amostragem por chave com taxa-alvo, limite de cardinalidade da chave, regras para reter erros e lentos, decisão por trace, registro do motivo e da chave.
- Honeycomb, *Dynamic Sampling by Example* (parte 5) — https://www.honeycomb.io/blog/dynamic-sampling-by-example/5 — embasa: composição da chave por trace, escopo na raiz, intervalo de ajuste, recomendação de menos de 100 chaves.

**Sites/guias de referência**

- OpenTelemetry, *Sampling* — https://opentelemetry.io/docs/concepts/sampling/ — embasa: definições de cabeça e cauda, prós e contras, quando amostrar e quando não, combinação das duas.
- OpenTelemetry, *Trace SDK* (seção de amostragem) — https://opentelemetry.io/docs/specs/otel/trace/sdk/ — embasa: decisões drop/record, amostrador que segue o pai, raiz versus meio do trace.
- OpenTelemetry, *TraceState probability sampling* — https://opentelemetry.io/docs/specs/otel/trace/tracestate-probability-sampling/ — embasa: valor aleatório compartilhado, limiar de rejeição, contagem ajustada `1/p`, propagação do limiar, regra de elevar o limiar e apagar quando desconhecido.
- W3C, *Trace Context Level 2* (rascunho de recomendação candidata, 28/03/2024) — https://www.w3.org/TR/trace-context-2/ — embasa: indicador de identificador aleatório e exigência de 7 bytes finais aleatórios.
- OpenTelemetry Collector, README do processador de amostragem na cauda — https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/processor/tailsamplingprocessor/README.md — embasa: políticas (erro, latência, probabilística, limite de taxa, composta), janela de espera, traces em memória, spans tardios e cache de decisões, exigência de mesma instância por trace.
- OpenTelemetry, *Scaling the Collector* — https://opentelemetry.io/docs/collector/scaling/ — embasa: duas camadas com roteamento por trace ID, filas, limitador de memória, backpressure.
- Honeycomb, *Sampled Data in Honeycomb* — https://docs.honeycomb.io/manage-data-volume/sample/sampled-data-in-honeycomb — embasa: atributo de taxa por item, ponderação de contagem, média, soma e percentis, exceção para contagem de distintos, visão sem ponderação.
- Honeycomb, *Sampling guidelines* — https://docs.honeycomb.io/manage-data-volume/sample/guidelines — embasa: quando amostrar (~1.000 traces/s), limites da cabeça, uso combinado, armadilhas de chave de alta cardinalidade.
