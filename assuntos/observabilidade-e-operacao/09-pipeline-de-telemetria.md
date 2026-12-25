---
assunto: observabilidade-e-operacao
topico: pipeline-de-telemetria
resumo: "Arquitetura do caminho da telemetria (coleta, buffer, processamento em trânsito, armazenamento por sinal, retenção, acesso) e como mantê-lo independente, observável e estável sob pico."
quando_ler: "ao desenhar ou revisar como logs, métricas e traces saem das aplicações até o armazenamento, ao definir retenção, ou ao planejar o que acontece com a telemetria durante um incidente"
relacionados: [observabilidade-e-operacao/01-fundamentos-de-observabilidade-e-operabilidade, observabilidade-e-operacao/03-logs-estruturados, observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, observabilidade-e-operacao/06-tracing-distribuido, observabilidade-e-operacao/08-amostragem-e-controle-de-volume-de-telemetria, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/25-metricas-operacionais-e-antipadroes, resiliencia-e-tolerancia-a-falhas, multi-tenancy, identidade-e-acesso, ciclo-de-vida-dos-dados, custo-e-eficiencia]
---
# Pipeline de telemetria: coleta, transporte, armazenamento e retenção

## Conceitos

**Pipeline de telemetria** é o caminho completo que um sinal (log, métrica, trace, evento) percorre da emissão até a consulta: emissão na aplicação, coleta por agente local, transporte, processamento em trânsito, armazenamento e consulta. Cada estágio é um sistema distribuído com falhas próprias. O pipeline é um sistema de produção como qualquer outro e precisa de requisitos, capacidade, SLO e dono.

**Estágios e papéis**

- **Emissor:** a aplicação ou o host. Só deve conhecer um destino local e estável, nunca o backend final.
- **Agente:** processo ao lado do emissor (por host, por nó ou por instância). Absorve rajadas, retenta, enriquece com dados locais (host, região, versão) e isola a aplicação de falhas do destino.
- **Gateway (camada central):** serviço sem estado, ou quase, que recebe de muitos agentes. Concentra roteamento, redação, regras de amostragem, autenticação e políticas por inquilino. Escala horizontalmente atrás de um balanceador.
- **Buffer durável (opcional):** fila persistente entre camadas, que desacopla produção de consumo quando o backend para ou fica lento.
- **Armazenamento:** um por tipo de sinal, escolhido pelo padrão de consulta e pela taxa de escrita, não por uniformidade.
- **Consulta:** camada que impõe controle de acesso, limites por inquilino e custo máximo por consulta.

**Princípio de desacoplamento.** O emissor fala um protocolo neutro com um agente local. Trocar de backend, adicionar um segundo destino (por exemplo, arquivo frio de baixo custo) ou mudar a política de redação é mudança de configuração no pipeline, sem reinstrumentar nem reimplantar aplicações.

**Contrapressão (backpressure).** Ocorre quando um estágio recebe mais do que consegue enviar adiante. As únicas respostas possíveis são: armazenar em buffer (limitado), recusar entrada (empurra o problema a montante), descartar (perde dado) ou escalar. Um pipeline sem política explícita escolhe uma dessas por acidente, normalmente a pior: encher memória até o processo morrer.

**Camadas quente e fria.** Dado recente, caro de armazenar e rápido de consultar (memória ou disco local), serve alertas e depuração de incidentes. Dado antigo vai para armazenamento barato (objeto) com consulta lenta, em geral reduzido em resolução ou amostrado. O custo cai à medida que o dado envelhece e a pergunta típica muda de "o que está quebrado agora" para "como evoluiu".

**Resolução e retenção.** Retenção é por quanto tempo o dado existe; resolução é a granularidade temporal (métricas) ou a fração mantida (traces, logs). São eixos independentes: é comum manter resolução bruta por dias e agregada (por exemplo, a cada 5 minutos e a cada hora) por meses ou anos. Redução de resolução acelera consultas de intervalo longo; raramente reduz espaço (costuma manter as camadas brutas e adicionar as agregadas).

**Independência do monitoramento.** O monitoramento deve continuar útil quando o sistema monitorado falha. Isso exige que o pipeline não compartilhe com o monitorado: dependências críticas (mesmo banco, mesma fila, mesmo cluster, mesma zona de falha, mesmo provedor de identidade), nem o mesmo caminho de implantação sem alternativa. A literatura de monitoramento em larga escala projeta o armazenamento de telemetria para preferir disponibilidade a consistência forte: gravar e ler deve funcionar durante partições e desastres, mesmo ao custo de dados levemente defasados ou divergentes entre réplicas.

**Meta-monitoramento.** Monitorar o monitoramento: o pipeline emite telemetria sobre si mesmo (entrada aceita, recusada, enviada, falha de envio, tamanho de fila, descarte, atraso) e há um mecanismo externo e independente que detecta quando o pipeline para de entregar. A ausência de dado é, por si só, um sinal que precisa de alerta.

**Fronteira com outros tópicos.** Decidir quanto amostrar e como controlar cardinalidade está em [Amostragem e controle de volume](./08-amostragem-e-controle-de-volume-de-telemetria.md). Pipelines de dados analíticos e ETL estão em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/). Transporte de mensagens em geral está em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/). Retenção e anonimização como política de dados do produto estão em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/). Infraestrutura como código do ambiente está em [infraestrutura-e-runtime](../infraestrutura-e-runtime/). Aqui só se trata do que é específico do caminho da telemetria.

## Regras

1. **DEVE** isolar a aplicação do destino por um agente local (ou biblioteca com fila interna limitada) e o emissor nunca bloquear a requisição de negócio por causa da telemetria. Porque: a telemetria falhando não pode derrubar ou degradar o sistema que ela observa, e o caso mais perigoso é o backend lento fazendo threads da aplicação esperarem.
2. **DEVE** definir política explícita de saturação por estágio: limite de memória, tamanho máximo de fila, tempo máximo de retentativa e ação ao encher (descartar com contagem, ou recusar com sinal de retentativa). Porque: sem limite o pipeline consome memória até morrer e perde tudo de uma vez, em vez de perder uma fração controlada.
3. **DEVE** colocar limitador de memória como primeiro passo de processamento em qualquer componente que receba dados, recusando entrada ao se aproximar do limite. Porque: recusar cedo devolve a contrapressão ao remetente, que retenta, enquanto esgotar memória derruba o processo e perde também o buffer.
4. **DEVE** descartar, e não bloquear, quando a prioridade é proteger a aplicação, e contar cada descarte em métrica própria. Porque: descarte silencioso é indistinguível de "tudo bem"; descarte contado vira alerta e permite medir perda.
5. **DEVE** isolar destinos entre si quando houver mais de um. Porque: se um destino lento aplicar contrapressão a todos, um backend secundário (arquivo, auditoria) degrada o alerta de produção.
6. **DEVE** emitir telemetria interna de todo estágio (aceito, recusado, enviado, falha de envio, falha de enfileiramento, tamanho e capacidade de fila, descarte, atraso fim a fim) e alertar sobre ela. Porque: um processo em execução não prova entrega; só métricas de fluxo provam.
7. **DEVE** ter um alarme de ausência de dados e um sinal de vida ("heartbeat") fim a fim, avaliado por mecanismo fora do pipeline monitorado. Porque: quando o pipeline para, nenhum alerta interno dispara; só uma verificação externa percebe o silêncio.
8. **DEVE** manter o caminho de alerta crítico independente do caminho de análise: o que dispara páginas passa por menos estágios, menos dependências compartilhadas e não depende do sistema monitorado. Porque: alertas precisam funcionar justamente quando o resto está degradado.
9. **DEVE** redigir dado sensível o mais perto possível da origem (na biblioteca ou no agente) e reforçar no gateway com lista de permissão de atributos. Porque: dado sensível que entra na rede de telemetria já está replicado em buffers, filas e backups, e a redação tardia não o remove.
10. **DEVE** enriquecer com atributos de contexto de baixa cardinalidade e estáveis (ambiente, região, serviço, versão, inquilino) no agente ou gateway, e não com valores ilimitados. Porque: enriquecimento padronizado no pipeline evita que cada equipe invente rótulos e protege o armazenamento de explosão de cardinalidade.
11. **DEVE** autenticar e cifrar cada salto (emissor-agente, agente-gateway, gateway-armazenamento) e ligar receptores a interfaces específicas, nunca a todas as interfaces. Porque: o pipeline recebe dado de todos os serviços e é um ponto privilegiado de ataque e vazamento.
12. **DEVE** escolher o armazenamento por sinal segundo padrão de consulta e taxa de escrita: série temporal para métricas agregadas, armazenamento de eventos de alta cardinalidade para traces e eventos largos, armazenamento indexado ou colunar para logs. Porque: um armazenamento único para tudo falha em custo, em latência ou em cardinalidade.
13. **DEVE** definir retenção e resolução por sinal e por camada, com dono e justificativa, e deixar a compactação e a expiração monitoradas. Em logs e traces, a justificativa é a finalidade e o conteúdo pessoal ([política de retenção](../ciclo-de-vida-dos-dados/03-politica-de-retencao.md)); havendo identificador de titular, mesmo opaco, declarar o mecanismo de eliminação: prazo curto, ou identificador cifrado por escopo com descarte da chave ([propagação da exclusão](../ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva.md)). Porque: o job de expiração parado vira crescimento ilimitado de custo sem aviso, e telemetria é cópia derivada que precisa entrar no alcance da exclusão.
14. **DEVE** manter retenção bruta maior que a janela em que a redução de resolução ocorre. Porque: dado bruto expirado antes da agregação produz buraco permanente.
15. **DEVE** impor identidade de inquilino na entrada e filtrá-la na consulta, com limites por inquilino (taxa de ingestão, cardinalidade, retenção, custo de consulta). Porque: sem isso, um inquilino ruidoso consome a capacidade de todos e consultas cruzadas vazam dados.
16. **DEVERIA** usar duas camadas (agente e gateway) em ambientes com mais de poucos serviços. Porque: o agente isola a aplicação e o gateway centraliza políticas, e os dois saltos são onde a resiliência se concentra.
17. **DEVERIA** usar fila persistente em disco no agente ou no gateway para telemetria cuja perda é cara (auditoria, eventos de negócio) e fila só em memória para o restante. Porque: persistência custa I/O e complexidade; deve ser paga onde o dado vale.
18. **DEVERIA** colocar buffer durável entre camadas quando a janela de indisponibilidade tolerada do backend for maior que o que a fila local aguenta, e dimensioná-lo para a duração do pior incidente aceito. Porque: ele desacopla a taxa de produção da de consumo e permite reprocessar.
19. **DEVERIA** balancear por saltos cientes do protocolo (camada de aplicação) e não por conexão. Porque: balanceador de conexão fixa um cliente em uma instância e anula a escala horizontal de conexões longas.
20. **DEVERIA** rotear por chave consistente (identificador de trace, serviço) à camada que faz processamento com estado (amostragem por cauda, agregação de spans). Porque: se os trechos de um mesmo trace caem em instâncias diferentes, cada uma decide sozinha e o trace chega incompleto.
21. **DEVERIA** separar camadas de coleta por tipo de sinal quando um domina o volume. Porque: logs em pico não devem esgotar a capacidade de métricas de alerta.
22. **DEVERIA** pré-agregar na coleta métricas de altíssimo volume cujas dimensões de origem ninguém consulta (por exemplo, por processo individual quando se quer por serviço). Porque: armazenar bilhões de séries para ler só o agregado é custo sem uso.
23. **DEVERIA** versionar a configuração do pipeline, revisá-la como código e testá-la em ambiente de teste com tráfego representativo antes de aplicar. Porque: a mudança de regra de redação ou roteamento afeta toda a telemetria de uma vez.
24. **DEVERIA** manter uma distribuição mínima de componentes (só o que está em uso). Porque: reduz superfície de ataque e de falha.
25. **EVITAR** que agentes ou gateways escalem por simples adição de réplicas quando o gargalo é o backend. Porque: mais produtores contra um backend saturado só aumenta a carga; escale o backend ou reduza o volume.
26. **EVITAR** processadores lentos em um receptor compartilhado por vários fluxos. Porque: um processador bloqueado trava todos os outros fluxos alimentados pelo mesmo receptor.
27. **EVITAR** hospedar o monitoramento no mesmo cluster, rede ou conta do sistema que ele monitora, sem pelo menos um caminho de alerta externo. Porque: o desastre que derruba o sistema leva o monitoramento junto.
28. **EVITAR** coletar sinais que não aparecem em nenhum painel, alerta ou rotina de investigação. Porque: dado sem uso é custo, ruído e superfície de vazamento.
29. **EVITAR** permissão ampla de consulta a toda a telemetria. Porque: logs e traces carregam dados pessoais, segredos acidentais e topologia interna.
30. **DEVE** tratar a exportação com retentativa como entrega **ao menos uma vez**: lote com identificador estável entre tentativas e destino idempotente (deduplicar por identificador de lote, de trecho ou de registro). Porque: se o destino gravou e a confirmação se perdeu, o reenvio duplica logs e trechos e conta em dobro métrica delta; contador cumulativo é seguro à repetição.
31. **DEVE** reconciliar contagens entre estágios (emitido na origem, aceito no gateway, gravado no destino) e alertar sobre a diferença e sobre reinício de agente. Porque: a queda do processo perde a fila em memória e também os contadores de descarte; a perda não aparece como descarte.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Poucos serviços, um runtime, backend único | Aplicação envia a um agente local ou direto ao backend com fila limitada e descarte contado | Duas camadas: agente por host e gateway central |
| Linguagem sem agregação local boa ou necessidade de trocar destino sem redeploy | Agente local recebendo medições brutas e agregando | Biblioteca exporta direto, aceitando que mudar destino é redeploy |
| Backend fica indisponível por minutos com frequência | Fila persistente em disco no agente e no gateway | Fila em memória com limite e descarte contado |
| Indisponibilidade tolerada do backend é horas, ou há necessidade de reprocessar | Buffer durável entre gateway e consumidores | Fila persistente local basta |
| Dado é de auditoria, segurança ou cobrança | Pipeline separado, persistente, com bloqueio na saturação e reconciliação de contagem | Descarte contado, com amostragem permitida |
| Volume de traces exige amostragem por cauda | Camada de roteamento por identificador de trace em frente à camada com estado | Amostragem de cabeça na origem (ver tópico 08) |
| Coletor sob recusa crescente com limitador de memória ativo e backend saudável | Escalar a camada de coleta | Escalar o backend; não adicionar coletores |
| Fila do exportador passa de ~60 a 70% da capacidade de forma sustentada | Escalar coletores se o backend tem folga | Investigar backend e rede antes |
| Dado contém atributo potencialmente sensível | Lista de permissão de atributos na origem e redação por padrão no gateway | Lista de bloqueio por padrão (menos segura) apenas como complemento |
| Painéis de intervalo longo estão lentos | Reduzir resolução em camadas (5 min, 1 h) e consultar a camada adequada | Aumentar recursos de consulta ou pré-computar regras de gravação |
| Custo de armazenamento domina | Reduzir cardinalidade e volume na origem; mover para camada fria; encurtar retenção bruta | Reduzir só o intervalo de coleta (efeito menor por causa da compressão) |
| Vários inquilinos compartilham o backend | Cabeçalho de inquilino obrigatório, isolamento na consulta e limites por inquilino | Backends separados por inquilino quando o isolamento é requisito regulatório |
| Sistema monitorado é crítico | Segunda cópia do caminho de alerta fora da zona de falha, e verificação sintética externa | Um pipeline, com alarme de ausência de dado externo |
| Pico de volume durante incidente | Cotas por origem, descarte priorizado (debug antes de erro) e buffer dimensionado | Proteger só o caminho de alerta e aceitar perda de logs detalhados |

> Nota (posição minoritária): a recomendação dominante para telemetria operacional é descartar com contagem antes de bloquear a aplicação. Uma corrente minoritária, válida para trilhas de auditoria, segurança e cobrança, prefere bloquear ou persistir toda a telemetria para não perder nenhum evento, aceitando acoplar a aplicação ao pipeline. Resolva separando fluxos: operacional descarta; auditoria persiste em pipeline próprio.

> Nota (posição minoritária): parte dos autores recomenda mover a telemetria diretamente da aplicação ao backend, sem coletor intermediário, para reduzir componentes. Funciona em escala pequena; em escala maior perde isolamento, troca de destino sem redeploy e redação central.

## Checklist

**Ao planejar**

- [ ] Cada sinal tem requisito de perda aceitável, latência de disponibilidade, retenção e resolução, com dono.
- [ ] Separar fluxos por criticidade: alerta de produção, depuração, análise, auditoria.
- [ ] Topologia definida (agente, gateway, buffer durável) com justificativa para cada salto e para cada fila persistente.
- [ ] Política de saturação por estágio: limite de memória, tamanho e persistência da fila, tempo de retentativa, ação ao encher.
- [ ] Capacidade dimensionada para o pico de incidente (múltiplo do normal), não para o normal; alvo de ordem de 2 a 5 vezes ou medido em incidentes anteriores.
- [ ] O pipeline não compartilha zona de falha, conta, cluster ou dependência crítica com o sistema monitorado, ou há um caminho de alerta alternativo.
- [ ] Redação e enriquecimento definidos: o que é redigido na origem, o que no gateway, quais atributos padrão são anexados.
- [ ] Armazenamento escolhido por sinal segundo padrão de consulta e taxa de escrita.
- [ ] Retenção e resolução por camada, com a retenção bruta maior que a janela de redução.
- [ ] Modelo de acesso: quem consulta o quê, por inquilino e por sensibilidade; limites por inquilino.
- [ ] Meta-monitoramento planejado: métricas internas, alarme de ausência de dado, sinal de vida fim a fim, verificação externa.
- [ ] Orçamento de custo por sinal e por inquilino, com alerta de desvio.

**Ao revisar**

- [ ] Nenhum caminho de código de negócio espera pela telemetria sem limite de tempo e de fila.
- [ ] Toda fila e todo buffer têm limite, e há métrica de uso e de descarte para cada um.
- [ ] O limitador de memória é o primeiro processador, e os processadores de receptores compartilhados são rápidos.
- [ ] Receptores escutam em interfaces específicas, com TLS e autenticação.
- [ ] Existe teste de que o pipeline se comporta sob backend indisponível, sob backend lento e sob pico de 5 vezes, e de que a aplicação não degrada.
- [ ] Alerta de ausência de dado e sinal de vida estão ativos e avaliados fora do pipeline.
- [ ] A expiração e a redução de resolução estão monitoradas (job parado gera alerta).
- [ ] Lista de permissão de atributos está em vigor; amostra de dados reais foi inspecionada para dado sensível.
- [ ] Configuração do pipeline está versionada e revisada; a distribuição inclui só os componentes usados.
- [ ] Um incidente simulado confirmou que se enxerga o sistema monitorado com o pipeline degradado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Latência da aplicação sobe quando o backend de logs fica lento | Exportação assíncrona, fila limitada, descarte contado, agente local |
| Processo de coleta morto por falta de memória durante o incidente | Limitador de memória como primeiro processador, limites de fila, recusa antecipada |
| Painéis em branco após incidente sem que nenhum alerta tenha tocado | Alarme de ausência de dado e sinal de vida avaliados externamente |
| Fila interna cheia e mensagens de "descartando dados" só em log do coletor | Métrica de descarte com alerta; log não é canal de alerta |
| Mesmo cluster hospeda a aplicação e todo o monitoramento | Segunda cópia do alerta fora da zona de falha; verificação sintética externa |
| Um backend secundário lento atrasa o principal | Isolar destinos, descartar no secundário |
| Mais coletores adicionados e a fila continua crescendo | Backend ou rede é o gargalo: escalar o backend ou reduzir volume |
| Traces chegam incompletos após ligar amostragem por cauda | Roteamento por identificador de trace à camada com estado |
| Dado pessoal em logs descoberto semanas depois | Lista de permissão na origem, redação no gateway, revisão periódica de amostras |
| Cada equipe adiciona rótulos próprios e a cardinalidade explode | Enriquecimento padronizado no pipeline, limites de cardinalidade por inquilino |
| Retenção igual para todos os sinais "por padrão" | Retenção por sinal e camada, com justificativa |
| Armazenamento cresce sem limite apesar da retenção configurada | Job de expiração e compactação parado: alerta sobre ele |
| Consultas de intervalo longo derrubam o backend | Camadas de resolução reduzida, limite de custo por consulta, timeout |
| Todos consultam tudo com a mesma credencial | Identidade por pessoa ou serviço, controle por inquilino e por sensibilidade, auditoria de consultas |
| Receptor aberto a todas as interfaces sem autenticação | Interface específica, TLS, autenticação por extensão |
| Pico de logs de erro durante incidente esgota a ingestão e perde métricas de alerta | Cotas por origem e fluxo separado para sinais de alerta |
| Agregação de métricas depende de réplicas idênticas fazendo a mesma coleta | Particionar os alvos quando as réplicas escrevem no mesmo destino sem deduplicação (geram amostras duplicadas ou fora de ordem). Réplicas idênticas servem quando cada uma tem armazenamento próprio ou o destino deduplica por rótulo de réplica |
| Trilha de auditoria no mesmo pipeline que logs de depuração, com descarte | Pipeline próprio, persistente e reconciliado |

## Exemplo agnóstico

Topologia em duas camadas com alerta independente, em pseudoconfiguração neutra.

```
# Agente (um por nó), recebe da aplicação em interface local
agent:
  receivers:  [ sinais_locais(bind=127.0.0.1, protocolo=neutro) ]
  processors:                       # ordem importa
    - limitador_de_memoria(limite=80%, pico_reservado=15%, verificar_a_cada=1s)
    - enriquecer(host, regiao, zona, versao_do_servico)   # só atributos de baixa cardinalidade
    - redigir(permitir=[lista_de_atributos], mascarar=[padroes_sensiveis])
    - lote(max=8192, espera_max=2s)
  exporters:
    gateway:
      destino: gateway.interno (tls=mutuo, autenticacao=sim)
      fila: { tipo=disco_se_critico|memoria, capacidade=N_lotes, ao_encher=descartar_mais_antigo_e_contar }
      retentar: { backoff=exponencial_com_jitter, tempo_max=5min, id_lote=estavel_entre_tentativas }
                                            # ao menos uma vez: o destino deduplica por id_lote

# Gateway (3+ réplicas atrás de balanceador ciente do protocolo)
gateway:
  processors:
    - limitador_de_memoria(...)
    - aplicar_politica_por_inquilino(taxa_max, cardinalidade_max)
    - redigir(permitir=[...])               # segunda barreira
    - rotear(por=tipo_de_sinal e criticidade)
  exporters:
    alerta_critico:  fila_persistente, ao_encher=recusar_com_sinal_de_retentativa
    analise:         fila_em_memoria, ao_encher=descartar_e_contar     # isolada do alerta
    arquivo_frio:    fila_em_memoria, ao_encher=descartar_e_contar

# Meta-monitoramento (executa FORA da zona de falha monitorada)
meta:
  coletar_de: [ agentes.internos, gateways.internos ]   # métricas de fluxo
  regras:
    - alerta se taxa(recusado) > 0 por 5min
    - alerta se taxa(falha_de_envio) > 0 por 10min
    - alerta se tamanho_fila / capacidade_fila > 0.7 por 10min
    - alerta se taxa(descartado) > 0 por 5min
    - alerta se emitido_na_origem > 0 e aceito_no_gateway / emitido_na_origem < 0.99 por 10min   # janela maior que a retentativa
    - alerta se aceito_no_gateway ausente enquanto emitido_na_origem > 0
    - alerta se agente reiniciou e a última fila observada nao estava vazia     # perdeu fila e contadores
    - alerta se atraso_fim_a_fim > limite por 10min
    - alerta se NAO existir sinal_de_vida na janela de 3min     # ausência é sinal
  caminho_de_alerta: independente do pipeline monitorado

# Retenção por sinal e camada
retencao:
  metricas:
    quente_bruta:    15d  (consulta rápida, alerta)
    fria_5min:       1a
    fria_1h:         2a
    nota: retenção bruta > janela de redução (ex.: 40h e 10d)
  traces:   quente=7d (eventos completos, amostrados), frio=30d (somente erros e lentos)
  logs:     quente=14d (indexado), frio=90d (arquivo barato, consulta lenta)
  # prazos ilustrativos: justificar por finalidade e conteúdo pessoal; com identificador de titular,
  # os 90d frios só valem se forem o prazo de eliminação declarado ou se houver descarte de chave
  auditoria: pipeline próprio, retenção definida por exigência normativa (ver ciclo-de-vida-dos-dados)

# Acesso
acesso:
  por_inquilino: cabecalho obrigatório na escrita; filtro automático na leitura
  sensivel: papéis distintos para logs com dados pessoais
  consulta_cruzada: desligada por padrão; habilitada por papel
  auditar: quem consultou o quê
```

Cálculo de capacidade de armazenamento de série temporal (aplicável a qualquer implementação):

```
disco_necessario = retencao_em_segundos * amostras_por_segundo * bytes_por_amostra
bytes_por_amostra ~ 1 a 2 (com compressão de séries estáveis)   # reduzir séries rende mais que alongar o intervalo
margem: manter limite de retenção por tamanho em ~80% do disco para compactação
```

## Referências

**Livros**

- Charity Majors, Liz Fong-Jones, George Miranda, *Observability Engineering*, capítulo "Telemetry Management with Pipelines" (cap. 18 da 1ª edição) — https://books.google.com.br/books?id=J5_jzQEACAAJ&redir_esc=y — embasa: papel do pipeline (roteamento, enriquecimento, redação, vários destinos, independência de fornecedor). (não aberto: citado por conhecimento consolidado; a página aberta traz só a descrição do livro, sem o texto do capítulo). Regra confirmada por fonte aberta: Honeycomb (abaixo).

**Artigos/papers**

- Adams et al., *Monarch: Google's Planet-Scale In-Memory Time Series Database*, VLDB 2020 — https://www.vldb.org/pvldb/vol13/p3181-adams.pdf — embasa: preferir disponibilidade a consistência em monitoramento, zonas autônomas, armazenamento em memória isolado da camada persistente, roteadores de ingestão, agregação na coleta, retenção e agregação configuráveis por usuário.
- Pelkonen et al., *Gorilla: A Fast, Scalable, In-Memory Time Series Database*, VLDB 2015 — https://www.vldb.org/pvldb/vol8/p1816-teller.pdf — embasa: camada quente em memória (26 horas), duas réplicas não colocalizadas, disponibilidade de escrita e leitura acima de consistência, compressão de 16 bytes para cerca de 1,37 bytes por ponto, cache de escrita na frente de armazenamento de longo prazo.

**Blogs**

- Netflix Technology Blog (via InfoQ), *Observability at Netflix: Edgar* — https://www.infoq.com/articles/observability-edgar-netflix/ — embasa: fan-out de volume, correlação por identificador de trace, onboarding self-service de fontes, amostragem de subconjunto crítico e cobertura opt-in de dados detalhados, custo de observabilidade.
- Honeycomb, *Observability Pipeline* — https://www.honeycomb.io/resources/getting-started/observability-pipeline — embasa: pipeline como camada de roteamento, enriquecimento, redação em trânsito, múltiplos destinos e troca de destino sem reinstrumentar.
- Fluent Bit, *Backpressure* (documentação) — https://docs.fluentbit.io/manual/administration/backpressure — embasa: contrapressão por entrada, buffer em memória versus em sistema de arquivos, descarte do chunk mais antigo ao estourar limite, retentativa pelo cliente.

**Sites/guias de referência**

- OpenTelemetry, *Collector architecture* — https://opentelemetry.io/docs/collector/architecture/ — embasa: modelo de receptores, processadores, exportadores, fluxo por sinal, agente e gateway, risco de processador lento em receptor compartilhado.
- OpenTelemetry, *Collector resiliency* — https://opentelemetry.io/docs/collector/resiliency/ — embasa: retentativa com backoff, fila de envio limitada, persistência em disco, fila de mensagens entre camadas, causas de perda de dados.
- OpenTelemetry, *Collector internal telemetry* — https://opentelemetry.io/docs/collector/internal-telemetry/ — embasa: métricas internas a monitorar, ausência de dado como sinal, rodando não prova entregando.
- OpenTelemetry, *Scaling the Collector* — https://opentelemetry.io/docs/collector/scaling/ — embasa: componentes sem estado versus com estado, balanceador de camada de aplicação, roteamento por identificador de trace, quando não escalar (gargalo no backend), limiar de fila de 60 a 70%.
- OpenTelemetry, *Configuration best practices (segurança)* — https://opentelemetry.io/docs/security/config-best-practices/ — embasa: bind em interface específica, TLS e autenticação, redação por lista de permissão, privilégio mínimo, distribuição mínima.
- Datadog, *Observability Pipelines: buffering and backpressure* — https://docs.datadoghq.com/observability_pipelines/scaling_and_performance/buffering_and_backpressure/ — embasa: bloquear versus descartar ao encher o buffer, isolamento entre destinos, buffer em memória versus disco.
- Prometheus, *Storage* — https://prometheus.io/docs/prometheus/latest/storage/ — embasa: retenção por tempo e tamanho, armazenamento local não replicado, escrita remota para longo prazo, fórmula de capacidade, margem para compactação.
- Thanos, *Compactor* — https://thanos.io/tip/components/compact.md/ — embasa: redução de resolução (5 min após 40 h, 1 h após 10 d), retenção por resolução, redução de resolução como ganho de consulta e não de espaço, job parado impede expiração.
- Grafana Loki, *Multi-tenancy* — https://grafana.com/docs/loki/latest/operations/multi-tenancy/ — embasa: identidade de inquilino por cabeçalho, isolamento de dados e consultas, consulta entre inquilinos desligada por padrão, autenticação delegada a proxy.
- Google, *Site Reliability Engineering*, cap. "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: simplicidade do caminho crítico de alerta, resolução proporcional ao objetivo, histogramas para cauda, remoção de coleta sem uso.
