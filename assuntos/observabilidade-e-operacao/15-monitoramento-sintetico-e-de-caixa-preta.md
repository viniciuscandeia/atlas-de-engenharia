---
assunto: observabilidade-e-operacao
topico: monitoramento-sintetico-e-de-caixa-preta
resumo: "Verificação ativa de fora para dentro (sondas e transações sintéticas): o que ela detecta que a telemetria interna não detecta, como evitar falso alarme, isolar dados de teste e combinar com usuário real e caixa-branca."
quando_ler: "ao decidir como detectar indisponibilidade percebida pelo usuário, ao desenhar sondas ou transações sintéticas, ao precisar de sinal em sistema de baixo tráfego ou ao criar contas e dados de teste em produção"
relacionados: [observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, observabilidade-e-operacao/12-slo-e-error-budget, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima, observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono, observabilidade-e-operacao/10-dashboards-e-visualizacao-operacional, observabilidade-e-operacao/01-fundamentos-de-observabilidade-e-operabilidade, testes-e-qualidade, infraestrutura-e-runtime]
---
# Monitoramento sintético e de caixa-preta

## Conceitos

**Caixa-preta (black-box)**: observa o comportamento externamente visível, como o usuário o vê, sem acesso à implementação. Orientada a sintoma: diz que algo está quebrado agora. **Caixa-branca (white-box)**: usa instrumentação interna (métricas, logs, traces, estado de filas) e enxerga causas, problemas iminentes e falhas escondidas por retentativas. A posição dominante nas fontes é: usar caixa-branca como base e caixa-preta em papel menor, porém crítico.

**Sonda (prober)**: componente que, em intervalo fixo, emite uma requisição sintética a um alvo e registra sucesso, latência e conteúdo. **Transação sintética**: sequência de passos que reproduz uma jornada de negócio (autenticar, buscar, adicionar, pagar, verificar estado final), usando um subconjunto dos testes automatizados executado contra produção de forma recorrente. Sonda simples verifica "responde"; transação sintética verifica "cumpre o objetivo de negócio".

**Ponto de observação (vantage point)**: local de rede de onde a sonda executa. Falha vista de um só ponto pode ser problema do caminho de rede ou da própria sonda; falha vista de vários pontos independentes é problema do serviço.

**O que só a sondagem externa detecta**

- Falhas na borda que a telemetria interna não vê: DNS quebrado ou expirado, certificado expirado ou inválido, roteamento, CDN, balanceador, firewall, provedor de rede. Se o tráfego nem chega ao sistema, nenhuma métrica interna registra a falha.
- Falha total do próprio sistema de monitoramento interno: a sonda externa é o fallback.
- Respostas "bem-sucedidas" com conteúdo errado (código de sucesso com corpo vazio ou de erro), quando a sonda valida o conteúdo.
- Jornadas inteiras quebradas por composição de versões de vários serviços que nenhum teste pré-produção cobriu.
- Ausência de tráfego: silêncio não gera erro em métrica de requisições. Sem usuários, a sonda ainda "usa" o sistema.
- Pipeline de alerta inteiro (da coleta ao canal de notificação) quebrado: só um teste ponta a ponta com sinal artificial prova que ele funciona.

**O que ela não faz**: não prevê (só vê sintoma presente), não diagnostica (não diz o porquê), não representa a diversidade real de requisições, usuários e estados. Uma sonda verde não prova que usuários reais estão bem; uma sonda é amostra regular e sintética, enquanto o tráfego real é irregular e variado.

**Relação com SLI/SLO**: a taxa de sucesso das sondas pode ser um SLI de disponibilidade, com a limitação de representatividade acima. Veja [SLI](./11-indicadores-de-nivel-de-servico.md), [SLO e error budget](./12-slo-e-error-budget.md) e [alertas por taxa de queima](./14-alertas-baseados-em-slo-e-taxa-de-queima.md).

**Fronteiras**: verificações de saúde e prontidão consumidas por orquestrador ou balanceador são do tópico de infraestrutura (veja [infraestrutura-e-runtime](../infraestrutura-e-runtime/)); testes em produção como estratégia de teste e testes de carga ficam em [testes-e-qualidade](../testes-e-qualidade/); medição de usuário real no cliente é de outro tópico desta base (veja [fundamentos](./01-fundamentos-de-observabilidade-e-operabilidade.md) e [seleção de sinais](./05-selecao-de-sinais-de-monitoramento.md)).

## Regras

1. **DEVE** tratar a sondagem como complemento da caixa-branca, nunca como substituta. Porque: caixa-preta só vê sintoma presente e é limitada em cobertura; caixa-branca vê causas, degradação iminente e falhas mascaradas por retentativa.
2. **DEVE** sondar a partir de fora da infraestrutura que o serviço usa (outra rede, outro provedor, outra região), exercitando o caminho completo do usuário (DNS, TLS, borda, balanceador, aplicação). Porque: sonda dentro do mesmo domínio de falha cai junto e não vê falha de borda.
3. **DEVE** usar vários pontos de observação independentes e só alertar por consenso (por exemplo, falha confirmada em pelo menos dois pontos por uma janela mínima). Porque: um único ponto confunde falha do caminho de rede ou da sonda com falha do serviço.
4. **DEVE** monitorar a própria sonda: sinal de que a sonda executou (heartbeat), duração, taxa de erro de execução e distinção entre "alvo falhou" e "sonda não rodou". Porque: sonda parada ou com defeito produz silêncio que parece saúde, ou falha que parece incidente.
5. **DEVE** validar conteúdo e estado, não só código de status, nas jornadas críticas (texto esperado, campo na resposta, efeito observável no estado final). Porque: resposta de sucesso pode carregar conteúdo errado e só teste ponta a ponta detecta.
6. **DEVE** escolher as jornadas sintéticas pelo valor de negócio e pela falha silenciosa possível: poucas, críticas e estáveis (autenticação, caminho de receita, operação central de leitura e de escrita, fluxo de recuperação de conta). Porque: cada jornada tem custo de manutenção e de falso alarme, e a cobertura total é inviável em serviço complexo.
7. **DEVE** definir a frequência pelo objetivo de disponibilidade e pelo tempo de detecção exigido, não pelo mínimo técnico. Porque: para meta de 99,9% por ano, sondar mais de uma ou duas vezes por minuto é excessivo; intervalo maior que o orçamento de detecção atrasa o alerta e menor só gera custo, carga e ruído.
8. **DEVE** identificar de forma inequívoca todo tráfego e dado sintético: conta de teste dedicada, marca no identificador (prefixo ou sufixo reservado), atributo de contexto propagado a todos os serviços a jusante e marca nos registros persistidos. A marca **DEVE** nascer na borda, da identidade autenticada da conta sintética (lista fechada, credencial própria): a borda remove qualquer marca vinda de fora e a reinjeta só para essas contas, e os serviços a jusante confiam nela apenas dentro do perímetro (regras 24 e 28 de [propagação de contexto](./07-propagacao-de-contexto-e-correlacao-de-sinais.md)). Supressão de cobrança ou de outro efeito de negócio confere a conta autenticada, não a marca. Porque: sem identificação, o tráfego sintético contamina análises, faturamento e métricas de negócio; e marca aceita do cliente deixa qualquer um sair do faturamento e do monitoramento.
9. **DEVE** excluir o tráfego sintético das métricas de negócio, de produto, de faturamento e de relatórios (e dos SLIs de tráfego real, salvo soma declarada, ver regra 9 de [SLI](./11-indicadores-de-nivel-de-servico.md)), mantendo-o em métricas técnicas próprias, rotuladas como sintéticas. Porque: contagem de conversões, receita e usuários ativos inflada ou distorcida leva a decisões erradas.
10. **DEVE** garantir que a jornada sintética não produza efeito colateral externo real: sem cobrança real, envio real de mensagens a terceiros, emissão de documentos fiscais, reserva de estoque escasso ou acionamento de integração paga. Use modo de teste do parceiro, destino simulado ou reversão (compensação) ao final. Porque: sondas rodam continuamente e multiplicam qualquer efeito.
11. **DEVE** garantir que a sonda limpe o próprio estado ou use contas e dados que não se acumulam sem limite (reinício do estado da conta no início da execução, ou remoção programada). Porque: milhares de execuções por dia enchem tabelas, filas e caixas de entrada.
12. **DEVE** conceder à conta sintética o menor privilégio possível, isolada de dados reais de clientes, com credenciais rotacionadas e guardadas em cofre de segredos. Porque: é uma identidade permanente em produção e alvo atraente.
13. **DEVE** verificar a validade e a expiração de certificados, a resolução e propagação de DNS e a expiração de domínio, e alertar com antecedência proporcional à validade (ver [certificados](../infraestrutura-e-runtime/20-tls-e-gestao-de-certificados.md)). Porque: são falhas previsíveis que a caixa-branca raramente enxerga e que derrubam o serviço por completo.
14. **DEVE** distinguir o alerta por falha de sonda (página, se a jornada for crítica e a falha confirmada) do alerta por expiração futura (ticket ou notificação não urgente). Porque: urgência diferente exige canal diferente; veja [princípios de alertas](./13-principios-de-alertas.md).
15. **DEVERIA** sondar dependências externas das quais o serviço depende criticamente (provedor de identidade, gateway de pagamento, API de terceiros) com uma sonda própria e separada, para distinguir "o nosso serviço caiu" de "o fornecedor caiu". Porque: acelera o diagnóstico e embasa a decisão de comunicar ou ativar contingência. Detalhes de instrumentação de dependências em [observabilidade de dependências](./16-observabilidade-de-dependencias-e-processamento-assincrono.md).
16. **DEVERIA** em sistemas de baixo tráfego gerar atividade sintética regular para obter sinal estatístico e reutilizar a lógica de alerta e as metas existentes. Porque: com poucas requisições reais, uma única falha vira taxa de erro alta e dispara alerta sem significado, e a ausência de tráfego esconde a falha.
17. **DEVERIA** executar as sondas a partir do mesmo repositório e pipeline de entrega do serviço, versionadas como código, com implantação automática e revisão. Porque: sondas desatualizadas com a interface geram falso positivo a cada mudança.
18. **DEVERIA** validar também o tempo de resposta total da jornada e a latência por etapa, com limite próprio. Porque: lentidão extrema é indisponibilidade para o usuário.
19. **DEVERIA** acrescentar à notificação da sonda evidências de depuração: etapa que falhou, captura da resposta, tempos por fase, ponto de observação, registro de rastreamento da requisição sintética. Porque: reduz o tempo até a causa e permite descartar falha da sonda.
20. **DEVERIA** sinalizar janelas de manutenção e implantações conhecidas na plataforma de sondas (suprimir notificação mantendo a execução e marcando o resultado). Porque: mantém o histórico contínuo sem páginas por mudança planejada.
21. **EVITAR** usar contas ou dados de clientes reais na jornada sintética. Porque: risco de privacidade, de efeito indevido sobre o cliente e de contaminação de dados.
22. **EVITAR** paginar por causa interna detectada só por sonda (por exemplo, "disco a 80%") ou por falha única e isolada. Porque: sonda serve a sintoma; página deve ser urgente, acionável e ligada a impacto no usuário.
23. **EVITAR** tentar cobrir todas as rotas e estados com sondas. Porque: a superfície é grande demais; serviços com estado multiplicam casos e a manutenção supera o valor. Complete com telemetria de usuário real e caixa-branca.
24. **EVITAR** que a sonda dependa de infraestrutura compartilhada com o alvo para decidir sucesso (mesmo DNS interno, mesmo cache, mesma credencial administrativa). Porque: falha comum a ambos deixa a sonda cega.
25. **EVITAR** que a sonda use caminhos privilegiados ou internos que o usuário não usa (atalho em rede interna, bypass de CDN ou de limitação de taxa). Porque: o sinal deixa de refletir a experiência real.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço tem jornada de valor crítico e falha silenciosa possível (pagamento, login, ingestão) | Transação sintética ponta a ponta com validação de estado final | Sonda simples de disponibilidade com validação de conteúdo |
| Serviço tem tráfego real alto e contínuo | Caixa-branca e métrica de sucesso por requisição como base; sonda só para borda e jornadas críticas | Sonda como fonte principal de SLI, com atividade sintética regular |
| Serviço tem baixo tráfego ou tráfego em rajada/horário comercial | Atividade sintética contínua para manter sinal; alerta por consenso de pontos | Alerta por orçamento de erros sobre tráfego real apenas, aceitando atraso na detecção |
| Quer evitar falso positivo por rede da sonda | Mínimo de 3 pontos de observação independentes; alertar com falha em pelo menos 2 por janela mínima | Se só houver um ponto, exigir N falhas consecutivas e sonda auxiliar de rede (ICMP/TCP) para separar rede de aplicação |
| Jornada tem efeito externo irreversível (cobrança, envio, emissão) | Usar modo de teste do parceiro, destino simulado ou parar antes do efeito e verificar estado intermediário | Não criar transação sintética para essa etapa; cobrir por revisão de caixa-branca |
| Jornada escreve dados persistentes | Conta de teste dedicada e marcada, limpeza programada, exclusão de relatórios | Se escrita não puder ser isolada, limitar a jornada a leitura |
| Execuções concorrentes de sonda são necessárias | Conta nova por execução (identificador marcado e removido ao final) | Conta compartilhada reiniciada a cada execução, sem concorrência |
| Serviço é API sem interface | Marcar com atributo de contexto da requisição e validar contrato de resposta | Sonda de interface automatizada (navegador) só se houver fluxo web essencial |
| Dependência externa crítica | Sonda dedicada a essa dependência, separada da sonda da jornada | Apenas métricas de chamada vistas pelo próprio serviço |
| Falha prevista e determinística (certificado, domínio, DNS) | Verificação periódica com alerta antecipado (ticket ou notificação) | Automatizar renovação e ainda assim verificar o resultado de fora |
| Precisa de disponibilidade "do ponto de vista do usuário" | Combinar sonda (regular, barata) com métrica de requisições reais por usuário | Só sonda: documentar a limitação de representatividade |
| Jornada longa e frágil, com muito falso alarme | Dividir em jornadas curtas independentes, com tolerância a pequenas variações de interface | Reduzir a verificação a invariantes estáveis (estado final, não texto da interface) |

> Nota (posição minoritária): fontes de fornecedores de plataformas de sondas tendem a tratar a monitoração sintética como base de disponibilidade e a recomendar jornadas amplas e frequentes de interface. A posição dominante em engenharia de confiabilidade é manter a caixa-branca como base e a sonda como camada crítica, porém limitada, o que este tópico adota. Há também divergência sobre o SLI: o trabalho sobre disponibilidade significativa argumenta que a medição por usuário real é superior à sonda por ser mais representativa, enquanto a prática de sondar continua indispensável para ausência de tráfego e falhas de borda.

> Nota (posição minoritária): alguns autores aceitam alertar por falha de um único ponto de observação com poucas repetições, privilegiando a rapidez. Adotamos consenso entre pontos, porque falha de caminho de rede é a principal fonte de falso alarme.

## Checklist

**Ao planejar**

- [ ] Listadas as falhas que só uma sonda externa detectaria (borda, DNS, certificado, silêncio de tráfego, conteúdo errado) e quais já têm cobertura interna.
- [ ] Jornadas sintéticas escolhidas por valor de negócio e risco de falha silenciosa, em número pequeno.
- [ ] Pontos de observação independentes da infraestrutura do serviço, no mínimo três, e regra de consenso definida.
- [ ] Frequência derivada da meta de disponibilidade e do tempo de detecção, com custo e carga estimados.
- [ ] Identificação do tráfego sintético definida (conta em lista fechada, identificador marcado, marca aplicada pela borda, marca persistida) e honrada por todos os serviços da cadeia; marca enviada por cliente comum é removida, com teste.
- [ ] Exclusão do tráfego sintético de métricas de negócio, produto, faturamento e relatórios definida e testada.
- [ ] Efeitos colaterais externos mapeados e neutralizados (modo de teste, destino simulado, compensação).
- [ ] Estratégia de limpeza de estado e teto de crescimento de dados definidos.
- [ ] Credenciais da conta sintética com menor privilégio, em cofre de segredos, com rotação.
- [ ] Verificações de certificado, DNS e expiração de domínio previstas, com antecedência de alerta.
- [ ] Plano para baixo tráfego: atividade sintética contínua, se aplicável.
- [ ] Sonda tratada como software: versionada, revisada, implantada pelo pipeline e monitorada.
- [ ] Papel de cada sinal definido: sonda detecta sintoma de borda e jornada; usuário real mede experiência; caixa-branca diagnostica.

**Ao revisar**

- [ ] Alerta da sonda exige confirmação por mais de um ponto e janela mínima.
- [ ] Há alerta para sonda que parou de executar (heartbeat) e para falha de execução distinta de falha do alvo.
- [ ] A jornada valida conteúdo e estado final, não apenas código de status.
- [ ] Nenhum registro sintético aparece em painéis de negócio, relatórios financeiros ou análise de produto.
- [ ] Nenhuma execução gera cobrança, mensagem a terceiro ou documento reais.
- [ ] Dados sintéticos não crescem sem limite; limpeza está funcionando.
- [ ] Notificações de sonda trazem etapa, evidência e ponto de observação.
- [ ] Taxa de falso positivo das sondas medida e abaixo do limite acordado; sondas instáveis corrigidas ou removidas.
- [ ] Alerta de expiração (certificado, domínio) dispara com antecedência suficiente para agir fora do horário de pico.
- [ ] A suposição "sonda verde = usuário bem" não aparece em nenhum painel ou relatório sem o complemento de usuário real.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Página às 3h porque um único ponto de observação não alcançou o serviço | Consenso entre pontos, janela mínima e sonda auxiliar de rede |
| Painel de conversão mostra pico a cada 5 minutos | Marcar tráfego sintético e filtrá-lo de métricas de negócio |
| Sonda verde enquanto clientes reclamam | Sonda cobre só rota trivial; adicionar medição de requisições reais e jornada que reproduza o caso |
| Sonda só verifica código 200 e a página mostra erro no corpo | Validar conteúdo e estado final |
| Incidente porque certificado expirou "sem aviso" | Verificação periódica externa com alerta antecipado, além da renovação automática |
| Sonda executa dentro da mesma rede e provedor do serviço | Mover para pontos externos e independentes |
| Tabelas e caixas de entrada cheias de dados de teste | Limpeza programada, conta reiniciada por execução, retenção curta |
| Cobranças reais ou e-mails reais gerados por sonda | Modo de teste, destino simulado ou interrupção antes do efeito |
| Todas as jornadas e telas cobertas por sondas de navegador, manutenção constante | Reduzir a jornadas críticas e invariantes estáveis; completar com usuário real |
| Sonda parou há dias e ninguém notou | Heartbeat e alerta de ausência de execução |
| Sonda frequente demais derruba serviço de baixa capacidade ou polui logs | Reduzir frequência ao necessário e marcar o tráfego para filtragem |
| Conta sintética com privilégio administrativo e senha em arquivo de configuração | Menor privilégio, cofre de segredos, rotação |
| Equipe confia só em sondas e dispensa telemetria interna | Restabelecer caixa-branca como base; sonda como complemento |
| Dependência de terceiro cai e a equipe só descobre por tickets de clientes | Sonda separada para a dependência, com alerta distinto |
| Sonda ignora o gerenciamento de mudanças; falha a cada implantação de interface | Sondas versionadas junto ao serviço e implantadas no mesmo pipeline |

## Exemplo agnóstico

Jornada sintética de "criar pedido e consultar status", executada de três pontos independentes a cada minuto, com consenso e isolamento de dados.

```
# configuração da jornada
journey "criar-pedido":
  interval: 60s
  vantage_points: [A, B, C]           # redes e provedores independentes
  account: "synthetic+<run_id>@reserved-test-domain"   # identificador marcado, conta isolada
  # nenhum cabeçalho marca o tráfego: a borda ignora marca vinda de fora
  timeouts: { step: 5s, total: 20s }

# borda, em toda requisição
function edge(req):
  remove_synthetic_mark(req)                                          # venha de quem vier
  identity = authenticate(req)
  if identity.account in SYNTHETIC_ACCOUNTS:                          # lista fechada, credencial própria
    set_internal_mark(req, synthetic=true, run=identity.run_id)       # propagada só no perímetro
# is_synthetic do pedido é gravado a partir da conta dona, não da marca

# lógica da execução
function run_journey(point):
  start = now()
  try:
    session = login(account, secret_from_vault)                       # 1
    assert session.ok
    order = POST /orders { item: RESERVED_TEST_ITEM, payment: TEST_MODE_TOKEN }
    assert order.status == 201 and order.body.id is not null          # valida conteúdo
    status = GET /orders/{order.body.id}
    assert status.body.state in ["accepted", "queued"]                # valida estado
    record_metric("synthetic_journey_success", 1, labels={journey, point})
  catch failure as f:
    record_metric("synthetic_journey_success", 0, labels={journey, point, step=f.step})
    attach_evidence(f.step, f.response_snippet, f.timings, trace_id)
  finally:
    record_heartbeat("prober", point)                                 # primeiro: prova que a sonda rodou
    record_metric("synthetic_journey_duration", now() - start, labels={journey, point})
    try: cancel_order_if_created()                                    # compensação, sem efeito externo
    catch: record_metric("synthetic_residue_total", +1)               # a varredura recolhe

# varredura periódica: remove pedidos e contas do prefixo reservado com mais de 1 h
# (cobre cancelamento que falhou e sonda morta no meio)

# alerta por consenso (pseudorregra)
alert "jornada-criar-pedido-indisponivel":
  condition: count(points with result in last 3m where all results failed) >= 2
  severity: page                                                      # falha confirmada em jornada crítica
alert "cobertura-externa-perdida":
  condition: count(points in vantage_points with heartbeat in last 5m) < 2   # nenhum batimento conta 0
  severity: page                                                      # consenso impossível: cego por fora
  context: resultado do ponto que restou, se houver
alert "sonda-parada":
  condition: no heartbeat from point P for 5m
  severity: ticket                                                    # falha da sonda, não do serviço
alert "certificado-expira":                                           # fração = restante / validade total
  condition: fraction_left < 1/6 or no reading for 1 day              # a renovação já deveria ter ocorrido
  severity: ticket
alert "certificado-expirando":
  condition: fraction_left < 1/12                                     # inclui já expirado
  severity: page

# regra no consumo de dados de negócio
function business_orders():
  return SELECT * FROM orders WHERE is_synthetic = false               # exclusão explícita
```

Efeitos: falha de um único ponto não dispara página; falha de uma sonda gera ticket separado e a perda de duas gera página; pedidos sintéticos são cancelados por compensação e nunca entram na contagem de negócio.

## Referências

**Livros**

- Beyer, B.; Jones, C.; Petoff, J.; Murphy, N. R. (orgs.), *Site Reliability Engineering*, cap. 6 "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: definição de caixa-preta e caixa-branca, foco em sintomas, critérios de página e frequência de sondagem proporcional à meta de disponibilidade.
- Beyer, B.; Murphy, N. R.; Rensin, D.; Kawahara, K.; Thorne, S. (orgs.), *The Site Reliability Workbook*, cap. 5 "Alerting on SLOs" (seção sobre serviços de baixo tráfego e tráfego artificial) — https://sre.google/workbook/alerting-on-slos/ — embasa: sinal em baixo tráfego, tráfego sintético, limites de cobertura e mascaramento de falhas reais.
- Beyer, B.; Murphy, N. R.; Rensin, D.; Kawahara, K.; Thorne, S. (orgs.), *The Site Reliability Workbook*, cap. 4 "Monitoring" — https://sre.google/workbook/monitoring/ — embasa: consulta realizada; a página não trata de sondas, serve apenas ao contexto de instrumentação de dependências.
- Julian, M., *Practical Monitoring* (O'Reilly) — (não aberto: citado por conhecimento consolidado), capítulos sobre tipos de monitoramento e sondagem externa — embasa: papel complementar da sonda externa; a regra está confirmada pelas fontes abertas acima.

**Artigos/papers**

- Hauer, T.; Hoffmann, P.; Lunney, J.; Ardelean, D.; Diwan, A., "Meaningful Availability", NSDI 2020 — https://www.usenix.org/conference/nsdi20/presentation/hauer e https://research.google/pubs/meaningful-availability/ (resumos abertos); resumo detalhado do texto completo em https://blog.acolyer.org/2020/02/26/meaningful-availability/ — embasa: limite de representatividade das sondas, comparação entre sonda e medição por usuário real, limites de métricas por tempo e por contagem.

**Blogs**

- Fowler, M., "Synthetic Monitoring" — https://martinfowler.com/bliki/SyntheticMonitoring.html — embasa: transação sintética como subconjunto de testes em produção, contas de teste (compartilhada, por execução, cabeçalho), propagação de marca para excluir tráfego de analytics, teste de estado final em processamento em lote.
- Colyer, A., "Meaningful availability", The Morning Paper — https://blog.acolyer.org/2020/02/26/meaningful-availability/ — embasa: resumo do paper acima (sonda regular e sintética versus usuário real irregular).

**Sites/guias de referência**

- Prometheus, "Alerting best practices" — https://prometheus.io/docs/practices/alerting/ — embasa: sonda externa torna visíveis problemas invisíveis internamente, serve de fallback à falha do monitoramento interno, teste ponta a ponta do pipeline de alerta, alerta por sintoma.
- Prometheus, repositório do Blackbox exporter — https://github.com/prometheus/blackbox_exporter — embasa: tipos de sonda (HTTP, DNS, TCP, ICMP, gRPC), resolução de DNS a cada sondagem, orçamento de tempo limite, cuidado de não expor a sonda à internet.
- Google Cloud, "Uptime checks" — https://docs.cloud.google.com/monitoring/uptime-checks — embasa: múltiplos pontos de observação (mínimo de três), alerta padrão por falha em pelo menos dois locais por um minuto, validação de conteúdo da resposta, verificação de expiração de certificado, sonda privada para recursos não públicos, ICMP para separar rede de aplicação.
