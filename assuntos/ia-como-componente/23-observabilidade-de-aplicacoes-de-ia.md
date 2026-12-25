---
assunto: ia-como-componente
topico: observabilidade-de-aplicacoes-de-ia
resumo: "O que instrumentar a mais quando há modelos no caminho: registro por chamada, rastreio de cadeias e agentes, proteção de conteúdo, qualidade em produção, reprodução de falhas e objetivos de nível de serviço com qualidade."
quando_ler: "ao desenhar a telemetria de um sistema que chama modelos, ao depurar uma resposta ruim em produção ou ao definir objetivos de nível de serviço para uma funcionalidade com IA"
relacionados: [ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/10-avaliacao-online-e-feedback-em-producao, ia-como-componente/12-geracao-aumentada-por-recuperacao, ia-como-componente/14-arquiteturas-de-agentes, ia-como-componente/21-custo-por-token-e-economia-de-inferencia, ia-como-componente/22-latencia-e-vazao-de-inferencia, ia-como-componente/25-privacidade-e-governanca-de-dados-em-ia, ia-como-componente/28-drift-e-monitoramento-de-modelos, observabilidade-e-operacao, ciclo-de-vida-dos-dados]
---
# Observabilidade de aplicações de IA

## Conceitos

**O que muda.** Observabilidade geral (logs, métricas, rastreio, objetivos de nível de serviço, alertas) está em [observabilidade-e-operacao](../observabilidade-e-operacao/) e vale aqui integralmente. Este tópico cobre só o excedente causado por um componente não determinístico no caminho ([02](./02-nao-determinismo-e-modos-de-falha-de-modelos.md)). Três propriedades criam o excedente:

1. **Falha sem erro técnico.** Uma resposta errada, tendenciosa ou inventada volta com status de sucesso e latência normal. Coletores de métricas de requisição a contam como acerto.
2. **Estado oculto na entrada.** O comportamento depende do prompt renderizado, do contexto recuperado, da versão do modelo, dos parâmetros de amostragem, do histórico da conversa e das ferramentas disponíveis. Sem esses dados, uma falha não se explica nem se reproduz.
3. **Mudança sem deploy.** O provedor troca ou atualiza o modelo, os dados indexados mudam, o comportamento dos usuários desloca. O código permanece igual e o sistema degrada.

**Modelo mental.** Monitoramento detecta falhas previstas (disponibilidade, erro, saturação). Observabilidade permite perguntar o que não foi previsto: manter cada requisição como um registro rico e conectado, consultável por qualquer dimensão. Em IA, a meta operacional é **conseguir explicar cada requisição** (por que esta resposta, com este contexto, nesta versão), não só detectar que algo está errado.

**Unidades de telemetria.**

| Unidade | Definição | Para que serve |
|---|---|---|
| **Chamada a modelo** | Um pedido de inferência: entrada, saída, parâmetros, uso, latência. Vira um *span*. | Depurar, auditar, calcular custo e latência |
| **Trace** | Árvore de spans de uma requisição de ponta a ponta: pré-processamento, recuperação, chamadas a modelo, ferramentas, validação. | Localizar o passo que falhou |
| **Sessão/conversa** | Conjunto de traces ligados por um identificador de conversa. | Qualidade ao longo de vários turnos |
| **Avaliação anexa** | Nota, rótulo ou veredito ligado a um span ou trace (automático ou humano). | Qualidade medida, filtrável como qualquer outro atributo |

**Três famílias de sinal** (mesma divisão de métricas, logs e traces, com conteúdo novo):

- **Métricas de sistema:** vazão, disponibilidade, taxas de erro, limites de taxa do provedor.
- **Métricas de modelo e de qualidade:** relevância, fidelidade ao contexto, taxa de alucinação, toxicidade, formato inválido, recusas, vazamento de dado sensível.
- **Métricas de tamanho:** tamanho de consulta, de contexto e de resposta. Mudança brusca na média é sintoma barato de problema a montante.

Para latência e custo, as grandezas específicas (tempo até o primeiro token, tempo por token de saída, tokens de entrada/saída) são tratadas em [22](./22-latencia-e-vazao-de-inferencia.md) e [21](./21-custo-por-token-e-economia-de-inferencia.md); aqui importa registrá-las **por chamada**, com a dimensão que permite cortar por versão, rota e usuário.

## Regras

### Registro por chamada a modelo

1. **DEVE** registrar em cada chamada a modelo um conjunto fixo de atributos de **identidade e versão**: operação (geração, embedding, reordenação), provedor, modelo solicitado, modelo efetivamente servido (pode diferir do solicitado), nome e versão do template de prompt, versão do esquema de saída, identificador da conversa quando existir. Porque: sem versão não há comparação antes/depois nem auditoria ([07](./07-versionamento-de-prompts-e-modelos.md)).
2. **DEVE** registrar os **parâmetros de amostragem** efetivos (temperatura, amostragem por núcleo, limite de tokens, semente, sequências de parada, nível de raciocínio, formato de saída pedido). Porque: sem eles a reprodução é impossível e mudanças de configuração parecem regressão de modelo.
3. **DEVE** registrar **uso e desfecho**: tokens de entrada, de saída, de raciocínio e de cache (leitura e escrita); motivo de término (parada natural, limite de tamanho, filtro de segurança, erro, interrupção); identificador da resposta no provedor; tipo de erro quando houver. Porque: custo, truncamento e filtragem silenciosa só aparecem aqui.
4. **DEVE** registrar **tempos por chamada**: duração total, tempo até o primeiro token (em streaming), tempo por token de saída, tempo de fila quando conhecido, número de tentativas e de fallbacks usados ([20](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md)). Porque: separa fila/prefill de geração e expõe retentativas ocultas.
5. **DEVE** registrar **dimensões de negócio de baixa cardinalidade e de alta cardinalidade** juntas: funcionalidade, rota, inquilino, coorte de experimento, versão de release; e, como atributos consultáveis (não rótulos de métrica), identificador de usuário pseudonimizado, de sessão e de trace. Porque: o valor da observabilidade em IA vem de cortar por qualquer dimensão depois do fato.
6. **DEVERIA** registrar o resultado da **validação de saída** (esquema válido, número de reparos, regra violada) e de cada **guardrail** (acionado, ação tomada, motivo) como atributos da mesma chamada ([04](./04-saidas-estruturadas-e-validacao-de-respostas.md), [19](./19-guardrails-de-entrada-e-saida.md)). Porque: falha de formato e bloqueio são os modos de falha mais frequentes e mais baratos de medir.
7. **DEVERIA** registrar o **custo estimado** por chamada em unidade monetária, calculado na hora com a tabela de preços vigente, e a versão dessa tabela. Porque: tokens sozinhos não respondem a "quanto custou esta funcionalidade neste mês".
8. **DEVE** usar **nomes e unidades de atributos padronizados** entre serviços e linguagens, seguindo convenção semântica pública quando existir. Porque: painéis, alertas e ferramentas de terceiros passam a funcionar sem mapeamento e trocar de ferramenta deixa de exigir reinstrumentar.

### Rastreio de cadeias, recuperação e agentes

9. **DEVE** modelar cada etapa como span filho na mesma árvore: pré-processamento, cada recuperação, cada chamada a modelo, cada execução de ferramenta, cada validação, cada decisão de roteamento. Porque: a pergunta de depuração é "em que passo falhou": consulta mal reescrita, contexto irrelevante ou resposta errada do modelo.
10. **DEVE** registrar, no span de recuperação: identificador e versão do índice, consulta efetiva (após reescrita), número pedido e retornado, **identificadores e pontuações** dos itens retornados, filtros aplicados e latência ([12](./12-geracao-aumentada-por-recuperacao.md)). Porque: permite separar falha de recuperação de falha de geração sem reexecutar nada.
11. **DEVE** registrar no span de execução de ferramenta: nome, tipo (função, extensão, fonte de dados), identificador da chamada, argumentos, resultado ou erro, duração e se houve efeito colateral ([13](./13-uso-de-ferramentas-por-modelos.md)). Porque: em agentes, o erro típico é argumento inválido, ferramenta errada ou resultado ignorado.
12. **DEVE** criar um span raiz por invocação de agente, com identificador estável, nome de baixa cardinalidade e versão do agente, e dentro dele um span por iteração do laço (raciocínio/planejamento, chamada a modelo, ferramenta) em ordem, com o **número da iteração** como atributo ([14](./14-arquiteturas-de-agentes.md)). Porque: execuções com dezenas de passos só são legíveis como árvore ordenada.
13. **DEVE** propagar o contexto de rastreio por todas as fronteiras: chamadas entre agentes, filas, ferramentas remotas e tarefas assíncronas ([16](./16-sistemas-multiagente.md)). Porque: um trace quebrado em dois esconde justamente o passo delegado que falhou.
14. **DEVE** registrar o **motivo de parada** do agente (resposta final, limite de iterações, limite de custo, limite de tempo, recusa, escalada para humano, erro) e os orçamentos consumidos. Porque: laço sem fim e parada por limite são falhas silenciosas características.
15. **DEVERIA** registrar estado/memória lida e escrita pelo agente como referência com versão, não como cópia integral ([15](./15-memoria-e-estado-de-agentes.md)). Porque: explica decisões baseadas em memória sem duplicar conteúdo sensível na telemetria.
16. **DEVERIA** registrar aprovações e intervenções humanas como eventos no trace, com quem decidiu, quando e o que foi alterado ([17](./17-supervisao-humana-e-controle-de-autonomia.md)). Porque: fecha a trilha de auditoria de ações com efeito no mundo.
17. **DEVE** evitar **contagem dupla** de tokens e custo: totais ficam nas chamadas a modelo; spans de agente e cadeia agregam por soma na consulta ou carregam o total em atributo de nome distinto. Porque: o mesmo uso aparecendo em span pai e filho infla o custo reportado.

### Conteúdo (prompts e respostas) e dados pessoais

18. **DEVE** tratar **conteúdo de prompt, resposta, instruções de sistema, argumentos e resultados de ferramentas, contexto recuperado e mensagens de exceção** como dado potencialmente pessoal ou confidencial. Porque: entradas de usuário e documentos recuperados carregam dados pessoais, segredos e propriedade intelectual, e erros ecoam esse conteúdo.
19. **DEVE** separar **metadados** (sempre coletados) de **conteúdo** (coletado por opção explícita, por ambiente, funcionalidade e amostra). Porque: metadados bastam para custo, latência, erro e uso; conteúdo só se justifica onde há ganho de depuração ou avaliação.
20. **DEVE** aplicar **redação na origem, antes de exportar**: detecção e mascaramento de identificadores pessoais, credenciais e números sensíveis no processo da aplicação ou em um coletor sob seu controle, nunca depois de gravado em ferramenta de terceiros. Porque: o que chega ao armazenamento de telemetria já está replicado e difícil de apagar.
21. **DEVERIA** gravar conteúdo bruto em **armazenamento separado, com controle de acesso estrito**, e deixar na telemetria só uma **referência** (identificador do objeto) mais metadados. Porque: separa o ciclo de vida, o acesso e a retenção do conteúdo daqueles da telemetria operacional. A referência não deve conter credenciais nem URLs assinadas.
22. **DEVE** definir **retenção diferenciada**: metadados longos; conteúdo curto; conteúdo amostrado para avaliação e conjuntos de regressão com retenção própria e anonimizado. Direito de exclusão deve alcançar o armazenamento de conteúdo por identificador pseudonimizado. A política em si (prazos, bases legais, anonimização) pertence a [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/) e a [25](./25-privacidade-e-governanca-de-dados-em-ia.md). Porque: telemetria de conteúdo é um repositório de dados pessoais como outro qualquer.
23. **DEVE** aplicar controle de acesso por papel à visualização de traces com conteúdo e **registrar o acesso**. Porque: a ferramenta de inspeção vira o maior ponto de exposição.
24. **EVITAR** enviar conteúdo bruto a fornecedores de observabilidade fora do perímetro contratual da empresa. Porque: é transferência de dado pessoal; quando inevitável, exigir redação prévia e contrato.
25. **EVITAR** usar conteúdo de produção para treino, ajuste ou conjuntos de avaliação sem base e anonimização explícitas. Porque: reaproveitamento secundário exige finalidade declarada.

### Qualidade em produção

26. **DEVE** medir qualidade em produção com **avaliadores automáticos executados sobre tráfego real**, anexando o resultado ao trace. Avaliadores baratos (regras, formato, presença de citação, tamanho, recusa) rodam em 100% do tráfego; avaliadores caros (modelo como juiz, [09](./09-modelo-como-juiz-e-avaliacao-humana.md)) rodam em amostra. Porque: combinar verificação exaustiva com verificação por amostragem é o equilíbrio de custo e cobertura.
27. **DEVE** calibrar cada avaliador automático contra rótulos humanos (concordância, precisão e revocação por classe, não acurácia simples quando as classes são desbalanceadas) e reavaliar a calibração periodicamente. Porque: avaliador não calibrado produz número bonito e sem significado.
28. **DEVE** acompanhar **indicadores de qualidade indiretos**, que existem sem avaliador: taxa de reformulação do pedido, regeneração, abandono, correção pelo usuário, escalada para humano, taxa de recusa, taxa de reparo de formato, taxa de uso do resultado ([10](./10-avaliacao-online-e-feedback-em-producao.md) detalha coleta e comparação de variantes). Porque: são baratos, em tempo real e sensíveis a degradação.
29. **DEVE** reservar **revisão humana regular de amostra de traces reais**, com ferramenta que remova atrito (busca, filtro, rótulo binário bom/ruim, anotação de causa, link para o contexto do cliente). Porque: critérios de qualidade só emergem olhando dados; revisão contínua alimenta novos avaliadores e casos de teste ([08](./08-avaliacao-de-sistemas-de-ia.md)).
30. **DEVE** fechar o ciclo: traces ruins, depois de rotulados e anonimizados, entram no conjunto de regressão offline. Porque: cada incidente deve virar teste permanente.
31. **DEVERIA** segmentar toda métrica de qualidade por versão de prompt, de modelo, de índice, rota, coorte, idioma e tipo de tarefa. Porque: média global esconde degradação concentrada num segmento.

### Degradação silenciosa

32. **DEVE** definir **linha de base** de cada indicador (qualidade, tamanho, taxa de recusa, distribuição de ferramentas usadas, distribuição de tópicos de entrada) e alertar por **desvio estatístico** com janela e piso de volume. Porque: sem erro técnico, o único sinal é mudança de distribuição.
33. **DEVE** executar uma **sonda sintética contínua**: conjunto fixo e pequeno de entradas canônicas enviado periodicamente pela rota de produção, com avaliação automática. Porque: isola mudança do modelo ou do provedor da mudança de tráfego.
34. **DEVE** alertar em **mudança do modelo efetivamente servido** e do identificador de versão devolvido pelo provedor, mesmo sem alteração local. Porque: atualização de provedor é causa comum de regressão sem deploy.
35. **DEVERIA** correlacionar degradação a eventos: troca de prompt, reindexação, mudança de parâmetros, deploy, atualização de provedor, mudança de coorte. Manter linha do tempo de mudanças ao lado dos gráficos. Porque: reduz o tempo de diagnóstico.
36. **DEVERIA** monitorar distribuição de entradas (tamanho, idioma, tópico) e de saídas (tamanho, formato, recusa) com atenção a efeitos de realimentação (saída do sistema voltando como entrada). Drift de modelos preditivos clássicos está em [28](./28-drift-e-monitoramento-de-modelos.md). Porque: o deslocamento de uso é causa frequente de queda sem mudança no modelo.

### Inspeção e reprodução

37. **DEVE** permitir **abrir um trace e ver tudo em uma tela**: árvore de spans, entradas e saídas de cada passo com conteúdo (sujeito a permissão), contexto recuperado, prompt renderizado final, versões, parâmetros, avaliações anexas, link para o feedback do usuário. Porque: reduz o atrito de olhar dados, que determina se a revisão acontece.
38. **DEVE** capturar o suficiente para **reexecutar um passo**: prompt renderizado completo (ou template mais variáveis mais versão), parâmetros, semente quando suportada, identificador da versão do modelo, resultado recuperado congelado, resultados de ferramentas gravados. Porque: reproduzir exige a mesma entrada, e a recuperação e as ferramentas mudam com o tempo.
39. **DEVE** oferecer **reprodução em dois modos**: (a) *repetição fiel*: reenviar o prompt gravado ao mesmo modelo e parâmetros, com ferramentas e recuperação simuladas a partir do registro; (b) *repetição com variação*: trocar prompt, modelo, parâmetro ou índice e comparar com a saída original. Porque: o primeiro separa o que é variância de amostragem do que é defeito; o segundo valida a correção.
40. **DEVE** tratar a reprodução como **estatística**: executar N repetições e comparar taxa de falha, não uma execução. Porque: a falha pode ser probabilística; uma execução verde não prova correção.
41. **DEVE** converter o trace problemático em **caso de teste** (entrada, contexto congelado, critério de aceite) com um comando. Porque: fecha o ciclo da regra 30.
42. **DEVERIA** permitir comparar lado a lado dois traces (bom e ruim) com diferenças de versão, contexto e parâmetros destacadas. Porque: o modo mais rápido de achar a causa é ver o que difere.
43. **EVITAR** reproduzir contra produção com efeitos reais. Porque: ferramentas com efeito colateral (envio, pagamento, escrita) devem ser simuladas ou bloqueadas no modo de repetição.

### Amostragem e custo da telemetria

44. **DEVE** amostrar com a **decisão no fim do trace** (amostragem por cauda) quando possível: reter 100% dos traces com erro, filtro acionado, avaliação ruim, feedback negativo, custo ou latência altos, e uma fração dos demais. Gravar em cada trace retido o motivo e a probabilidade de retenção, e manter todos em retenção curta (horas ou dias) para que feedback tardio possa promovê-los. Porque: os traces raros são os que explicam; amostragem uniforme os descarta. Peso de amostragem em [amostragem e controle de volume](../observabilidade-e-operacao/08-amostragem-e-controle-de-volume-de-telemetria.md).
45. **DEVERIA** limitar tamanho de atributos de conteúdo (truncar com marcador e referência ao conteúdo completo). Porque: prompts longos e contextos grandes explodem o armazenamento e o custo.
46. **DEVERIA** tornar a captura de conteúdo configurável sem redeploy (por rota, coorte, nível de log). Porque: permite elevar a captura durante um incidente e voltar depois.

### Objetivos de nível de serviço com qualidade

47. **DEVE** definir os objetivos de nível de serviço por **jornada de usuário** com três eixos: disponibilidade/erro, latência (incluindo tempo até o primeiro token em respostas em fluxo), e **qualidade** (proporção de respostas aprovadas pelo avaliador calibrado, por tipo de tarefa). Porque: um serviço rápido e disponível que responde errado viola o objetivo do produto.
48. **DEVE** expressar o objetivo de qualidade como **proporção em janela** com limiar claro (ex.: "95% das respostas das tarefas do tipo T aprovadas pelo avaliador A em 28 dias") e orçamento de erro consumido por respostas reprovadas. A proporção sai da amostra uniforme do juiz, sorteada **antes** da decisão de retenção, ou é ponderada pelo inverso da probabilidade de seleção; nunca é a taxa bruta dos traces guardados. Porque: dá regra de alerta como nos demais objetivos, e os traces guardados concentram os ruins.
49. **DEVE** declarar a **incerteza da medição**: tamanho da amostra, intervalo de confiança, versão do avaliador e do conjunto. Porque: objetivo de qualidade sobre amostra pequena e avaliador instável gera alarme falso e confiança falsa.
50. **DEVERIA** definir também objetivos de **custo por tarefa** e de **taxa de intervenção humana**. Porque: qualidade comprada com custo ilimitado ou com revisão humana crescente não é sustentável.
51. **DEVERIA** ligar o orçamento de qualidade a decisões: ao esgotar, congelar mudanças de prompt/modelo, ativar rota de contingência ([20](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md)) ou reduzir autonomia ([17](./17-supervisao-humana-e-controle-de-autonomia.md)). Porque: objetivo sem consequência vira painel decorativo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sistema chama modelo de terceiros | Instrumentar por chamada com versão, parâmetros, uso e desfecho desde o primeiro dia | (não há senão: é o mínimo) |
| Há ferramenta de rastreio geral já adotada | Estender com convenção semântica pública para IA nos mesmos spans | Adotar ferramenta específica de IA somente se faltar visualização de agente, avaliação anexa ou reprodução, mantendo exportação em formato aberto |
| Conteúdo precisa ser inspecionado | Redação na origem, conteúdo em armazenamento separado, referência no span, acesso por papel | Só metadados e amostra anonimizada |
| Dados regulados (saúde, finanças, menores) | Conteúdo desligado por padrão; captura temporária e mascarada em incidente | Captura por amostra com retenção curta |
| Tráfego alto | Amostragem por cauda + avaliadores baratos em 100% + juiz em amostra | Avaliar tudo, se o volume e o custo permitirem |
| Falha reportada, trace disponível | Abrir trace, localizar passo, repetição fiel N vezes, depois com variação | Sem trace: ampliar captura e esperar recorrência; não adivinhar |
| Qualidade caiu sem erro | Verificar mudança de modelo servido, de índice, de prompt, de coorte; rodar sondas sintéticas | Se nada mudou, revisar distribuição de entrada e avaliador |
| Agente com muitos passos | Span raiz + span por iteração + motivo de parada + orçamentos | Cadeia fixa: spans por etapa bastam |
| Ainda sem avaliador calibrado | Indicadores indiretos e revisão humana de amostra | Construir avaliador a partir dos rótulos humanos acumulados |
| Objetivo de qualidade proposto | Só com avaliador calibrado, amostra mínima e intervalo declarados | Objetivo provisório, apenas informativo |

> Nota (posição minoritária): parte da literatura defende cobrir 100% do tráfego com avaliação automática, inclusive juiz por modelo. A posição dominante é combinar verificações baratas exaustivas com verificações caras por amostra, porque o custo de avaliar tudo costuma rivalizar com o custo de servir.

> Nota (posição minoritária): alguns times tratam conteúdo como parte normal dos logs de aplicação (tudo no mesmo lugar). A posição dominante nas convenções públicas é conteúdo como **opt-in**, por conter dado pessoal; seguimos a dominante.

> Nota: nas convenções públicas atuais, os atributos de IA ainda estão em estado de desenvolvimento e mudam. Isole o mapeamento de atributos em uma camada de instrumentação para absorver renomeações.

## Checklist

**Ao planejar**

- [ ] Definidas as perguntas que a telemetria deve responder (por que esta resposta? quanto custou? o que mudou?).
- [ ] Lista fixa de atributos por chamada a modelo (regras 1 a 5) com nomes padronizados.
- [ ] Árvore de spans desenhada para cadeia, recuperação, ferramentas e agente, com propagação de contexto.
- [ ] Política de conteúdo decidida: o que é capturado, onde, por quanto tempo, quem acessa, o que é redigido.
- [ ] Avaliadores automáticos escolhidos (baratos e caros), plano de calibração com rótulos humanos.
- [ ] Linha de base e sondas sintéticas previstas; alerta em troca de modelo servido.
- [ ] Objetivos de nível de serviço com eixo de qualidade, amostra mínima e intervalo.
- [ ] Estratégia de amostragem e orçamento de armazenamento da telemetria.
- [ ] Ferramenta de inspeção e de reprodução escolhida, com controle de acesso.

**Ao revisar**

- [ ] Todo span de modelo tem versão de prompt, modelo servido, parâmetros, uso, motivo de término.
- [ ] Nenhum conteúdo bruto em atributos de métrica nem em rótulos; sem credenciais em referências.
- [ ] Redação ocorre antes da exportação; teste com entradas contendo dados pessoais fictícios.
- [ ] Traces com erro, filtro acionado e feedback negativo são sempre retidos.
- [ ] Um trace real de agente com 10+ passos é legível como árvore e tem motivo de parada.
- [ ] Reprodução fiel funciona sem efeitos colaterais; trace vira caso de teste em um passo.
- [ ] Tokens e custo não são contados duas vezes na agregação.
- [ ] Alertas de qualidade têm limiar, janela, piso de volume e dono.
- [ ] Existe rotina semanal de revisão de amostra de traces.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Painel verde (latência, erro) e usuários reclamando de respostas ruins | Adicionar avaliadores em produção, indicadores indiretos e sondas sintéticas |
| Só se registra a resposta final | Registrar prompt renderizado, contexto recuperado, chamadas de ferramenta e parâmetros |
| Não se sabe qual versão de prompt/modelo gerou uma resposta | Versão como atributo obrigatório em todo span |
| Prompts e respostas completos em log de aplicação aberto a toda a equipe | Redação na origem, armazenamento separado, acesso por papel e retenção curta |
| Identificador de usuário como rótulo de métrica | Mover para atributo de trace; métrica só com dimensões de baixa cardinalidade |
| Trace do agente em pedaços desconexos | Propagar contexto em todas as fronteiras; span raiz por invocação |
| Média global de qualidade estável enquanto um segmento piora | Segmentar por versão, rota, coorte, idioma, tarefa |
| Juiz por modelo sem calibração, tratado como verdade | Calibrar contra rótulos humanos; versionar o avaliador |
| Reprodução com uma única execução | N execuções e comparação de taxas |
| Reprodução dispara ação real (e-mail, pagamento) | Simular ferramentas no modo de repetição |
| Amostragem uniforme de 1% descarta os raros erros | Amostragem por cauda com retenção integral dos traces anômalos |
| Só se olha dado quando há incidente | Revisão recorrente de amostra de traces |
| Regressão sem causa: ninguém sabe se o provedor trocou o modelo | Alerta de mudança do modelo servido + sonda sintética |
| Objetivo de qualidade sem tamanho de amostra | Declarar amostra e intervalo; alertar só acima do piso de volume |
| Telemetria de conteúdo sem política de exclusão | Indexar por identificador pseudonimizado e implementar exclusão |
| Custo da telemetria maior que o da inferência | Truncar conteúdo, amostrar por cauda, reduzir retenção de conteúdo |

## Exemplo agnóstico

Árvore de spans de uma requisição de assistente com recuperação e agente (atributos em nomes neutros; o mapeamento para convenção pública está em Referências; ela ainda está em desenvolvimento e pode renomear atributos, então mantenha os nomes atrás de uma camada própria de instrumentação):

```
trace 7f3a  (conversa=c-9912, release=2026.12.1, coorte=B)
└─ span invocar_agente  nome="assistente-suporte" versao_agente=14
   │   motivo_parada=resposta_final  iteracoes=3
   │   orcamento: tokens_usados=9.4k/20k  tempo=6.1s/30s  custo=0.021
   ├─ span recuperar  indice="base-suporte" versao_indice=88
   │     consulta_efetiva="prazo de reembolso cartão"  pedidos=8 retornados=8
   │     itens=[{id:d41,score:0.82},{id:d07,score:0.79},...]  duracao=0.12s
   ├─ span chamar_modelo  op=gerar  modelo_pedido="M" modelo_servido="M-2026-11-03"
   │     prompt={nome:"suporte-resposta", versao:31}  esquema_saida=v4
   │     params={max_tokens:2000, esforco_raciocinio:"baixo"}
   │     uso={entrada:3120, saida:210, cache_leitura:2800, raciocinio:0}
   │     termino="chamada_de_ferramenta"  ttft=0.41s  duracao=1.9s  tentativas=1
   │     conteudo_ref="obj://telemetria-conteudo/7f3a/2"   // conteúdo fora do span
   ├─ span executar_ferramenta  nome="consultar_pedido" tipo=funcao
   │     argumentos_ref=...  resultado_ref=...  erro=nenhum  duracao=0.33s
   ├─ span chamar_modelo  ...  termino="parada"  validacao_saida={ok:true, reparos:0}
   │     guardrail_saida={acionado:false}
   └─ avaliacoes anexas:
        formato: ok (regra)   fidelidade_ao_contexto: 0.91 (juiz v3, amostrado)
        feedback_usuario: nenhum
```

Reprodução de uma interação problemática:

```
função reproduzir(trace_id, modo, n=10):
    t = obter_trace(trace_id)                       # exige permissão e registra acesso
    passo = escolher_passo_problematico(t)
    entrada = {prompt: passo.prompt_renderizado, params: passo.params,
               modelo: passo.modelo_servido}
    se modo == "fiel":
        ferramentas = simular_a_partir_do_registro(t)   # sem efeito colateral
        recuperacao = congelar(t.recuperacao)
    senão:
        entrada = aplicar_variacao(entrada)             # novo prompt, modelo ou índice
    resultados = [executar(entrada, ferramentas, recuperacao) para _ em 1..n]
    devolver comparar(taxa_falha(resultados), taxa_falha_original=t.avaliacoes)

função promover_a_teste(trace_id):
    t = obter_trace(trace_id); anonimizar(t)
    adicionar_ao_conjunto_de_regressao({entrada: t.entrada, contexto: t.contexto_congelado,
                                        criterio: rotulo_humano(t)})
```

Objetivo de nível de serviço com qualidade (esquema neutro):

```
jornada: "responder dúvida de reembolso"
  disponibilidade:  >= 99.5%   em 28 dias
  latencia:         p95 do tempo até o primeiro token <= 1.5s
  qualidade:        >= 95% aprovadas pelo avaliador "fidelidade+utilidade" v3
                    (amostra uniforme, sorteada antes da retenção, mínimo 400/dia; intervalo de confiança 95% declarado)
  custo:            <= 0.03 por conversa resolvida
  se orçamento de qualidade esgotado: congelar mudanças de prompt; rota de contingência
```

## Referências

**Livros**

- Chip Huyen, *AI Engineering* (O'Reilly, 2025), cap. 10 (arquitetura de engenharia de IA e feedback de usuários, com monitoramento e observabilidade) — https://alexstrick.com/posts/2025-02-09-ai-eg-chapter-10.html (resenha técnica por capítulo; texto do livro não aberto: citado por conhecimento consolidado, confirmado pela fonte aberta e pelo blog de Huyen abaixo) — embasa: métricas de qualidade e de falha, monitoramento de componentes, detecção de deriva em prompts, uso e modelos, sinais explícitos e implícitos de feedback.
- Charity Majors, Liz Fong-Jones, George Miranda, *Observability Engineering* (O'Reilly, 2022) (não aberto: citado por conhecimento consolidado; capítulos sobre eventos estruturados de alta cardinalidade, rastreio distribuído e objetivos de nível de serviço) — embasa: registro rico por requisição consultável por qualquer dimensão; confirmado pelo texto aberto do post de observabilidade para IA abaixo.

**Artigos/papers**

- Shreya Shankar, Rolando Garcia, Joseph M. Hellerstein, Aditya G. Parameswaran, *Operationalizing Machine Learning: An Interview Study* — https://arxiv.org/abs/2209.09125 (somente resumo aberto) — embasa: operação de ML como ciclo contínuo de coleta, experimentação, avaliação em estágios e monitoramento; velocidade, validação e versionamento como fatores de sucesso.

**Blogs**

- Chip Huyen, *Building A Generative AI Platform* — https://huyenchip.com/2024/07/25/genai-platform.html — embasa: métricas de sistema e de modelo, modos de falha, métricas de tamanho, granularidade por versão de prompt, amostragem exaustiva e pontual, logs com identificadores de origem, traces com tempo e custo por etapa, inspeção manual diária de dados.
- Hamel Husain, *Your AI Product Needs Evals* — https://hamel.dev/blog/posts/evals/ — embasa: remover atrito para olhar dados, ferramentas próprias de visualização e rotulagem, rótulos binários, traces pesquisáveis como base de depuração, calibração do avaliador automático com humanos, sobreposição entre infraestrutura de avaliação e de depuração.
- Honeycomb, *Observability vs. Monitoring for AI Systems* — https://www.honeycomb.io/blog/observability-vs-monitoring-for-ai-systems — embasa: falhas imprevistas sem erro técnico, estado oculto por requisição, reprodução difícil, acoplamento entre custo, latência e qualidade, meta de explicar cada requisição.

**Sites/guias de referência**

- OpenTelemetry, *Semantic Conventions for Generative AI* (repositório de convenções de IA generativa) — https://github.com/open-telemetry/semantic-conventions-genai (página antiga https://opentelemetry.io/docs/specs/semconv/gen-ai/ apenas aponta para este repositório) — embasa: convenção pública de spans, atributos e métricas para IA, estado em desenvolvimento (consulta em 25 de dezembro de 2026).
- OpenTelemetry, span de inferência — https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/registry/spans/gen_ai.client.inference.md — embasa (nomes de atributos da convenção): `gen_ai.operation.name`, `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.prompt.name`/`gen_ai.prompt.version`, `gen_ai.conversation.id`, `gen_ai.response.finish_reasons`, `gen_ai.usage.input_tokens`/`output_tokens`/`reasoning.output_tokens`, `gen_ai.usage.cache_read.input_tokens`/`cache_write.input_tokens`, atributos de conteúdo opt-in (`gen_ai.input.messages`, `gen_ai.output.messages`, `gen_ai.system_instructions`, `gen_ai.tool.definitions`) e variantes `*_ref` para referência externa, com advertência de dados sensíveis.
- OpenTelemetry, span de agente — https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/registry/spans/gen_ai.client.invoke_agent.md — embasa: span `invoke_agent {gen_ai.agent.name}`, `gen_ai.agent.id`/`name`/`version`, aviso de evitar contagem dupla de tokens entre spans.
- OpenTelemetry, span de ferramenta — https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/registry/spans/gen_ai.execute_tool.md — embasa: span `execute_tool {gen_ai.tool.name}`, `gen_ai.tool.call.id`, `gen_ai.tool.type`, argumentos e resultado como opt-in sensível.
- OpenTelemetry, métricas — https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/registry/metrics/ — embasa: `gen_ai.client.operation.duration`, `gen_ai.server.time_to_first_token`, `gen_ai.server.time_per_output_token`, `gen_ai.server.request.duration` e suas dimensões.
