---
assunto: ia-como-componente
topico: avaliacao-de-sistemas-de-ia
resumo: "Como definir critérios, montar conjuntos de avaliação, escolher métricas por tarefa e usar avaliações como portão de regressão para componentes não determinísticos."
quando_ler: "ao projetar como saber se um componente com modelo está bom, antes de mudar prompt, modelo ou contexto, ou ao criar o portão de regressão do pipeline"
relacionados: [ia-como-componente/02-nao-determinismo-e-modos-de-falha-de-modelos, ia-como-componente/04-saidas-estruturadas-e-validacao-de-respostas, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/06-escolha-e-adaptacao-de-modelos, ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/09-modelo-como-juiz-e-avaliacao-humana, ia-como-componente/10-avaliacao-online-e-feedback-em-producao, ia-como-componente/12-geracao-aumentada-por-recuperacao, ia-como-componente/14-arquiteturas-de-agentes, testes-e-qualidade, entrega-continua]
---
# Avaliação de sistemas de IA (evals)

## Conceitos

**Avaliação (eval)** é um conjunto versionado de casos de entrada, critérios de qualidade e um procedimento de pontuação que, executado contra uma versão do componente, produz números comparáveis entre versões. Faz, para componentes não determinísticos, o papel que o teste automatizado faz para código determinístico, e acrescenta o que o teste não cobre: o resultado correto não é um valor único, e sim uma região de respostas aceitáveis.

Diferenças em relação a teste convencional:

- **Resultado é taxa, não booleano.** Um caso pode passar numa execução e falhar na outra. O portão é um limiar sobre uma taxa agregada, com incerteza estatística, e não "todos verdes".
- **O critério nasce da observação.** Não é possível definir completamente o que é "bom" antes de olhar saídas reais; o critério muda enquanto se revisam dados. Por isso a análise manual de erros vem antes da automação.
- **O alvo é o sistema inteiro.** O objeto avaliado é a combinação de modelo, prompt, contexto, recuperação, ferramentas e pós-processamento. Trocar qualquer peça é uma mudança que exige reavaliar (ver [versionamento](./07-versionamento-de-prompts-e-modelos.md)).
- **Benchmarks públicos não substituem avaliação própria.** Medem capacidade geral; o que importa é o desempenho na sua tarefa, nos seus dados, com os seus critérios. Servem no máximo para pré-seleção de modelos ([escolha de modelos](./06-escolha-e-adaptacao-de-modelos.md)).

**Vocabulário**

| Termo | Significado |
|---|---|
| Caso | Entrada (e contexto) mais, quando existir, a saída de referência ou as propriedades esperadas |
| Conjunto dourado | Casos com rótulo ou referência verificados por pessoa competente; base de métricas com referência |
| Critério | Propriedade da saída que define "bom" (correta, completa, no formato, sem dado sensível, no tom) |
| Verificação determinística | Asserção programática sobre a saída: formato, presença/ausência de termos, limites, execução do código gerado |
| Avaliação com referência | Compara saída com resposta esperada |
| Avaliação sem referência | Julga a saída por propriedades, sem resposta esperada (asserções, juiz, regras) |
| Fatia (slice) | Subconjunto de casos por cenário, perfil de usuário, idioma, dificuldade; revela falhas que o agregado esconde |
| Limiar | Valor mínimo de uma métrica para liberar uma mudança |
| Desenvolvimento orientado por avaliação | Definir critérios e casos antes de construir, como no desenvolvimento orientado por testes, mas com métricas além de aprovado/reprovado |

**Camadas de avaliação** (da mais barata à mais cara):

1. **Asserções determinísticas**: rápidas, baratas, rodam a cada mudança.
2. **Avaliação com rótulos humanos e/ou modelo-juiz**: cobre qualidade que asserções não alcançam; roda em cadência definida. Detalhes em [modelo como juiz e avaliação humana](./09-modelo-como-juiz-e-avaliacao-humana.md).
3. **Experimento controlado em produção** (teste A/B, sinais de uso): caro, reservado a mudanças relevantes. Detalhes em [avaliação online e feedback](./10-avaliacao-online-e-feedback-em-producao.md).

Este tópico cobre a camada 1 e a estrutura geral (critérios, dados, métricas, portão, manutenção). Avaliação de recuperação está em [RAG](./12-geracao-aumentada-por-recuperacao.md); de trajetórias de agentes, em [arquiteturas de agentes](./14-arquiteturas-de-agentes.md); estratégia geral de testes, em [testes e qualidade](../testes-e-qualidade/).

## Regras

### Critérios

1. **DEVE** definir critérios de qualidade por tarefa antes de otimizar prompt, modelo ou contexto, e registrá-los junto da especificação do componente. Porque: sem critério escrito, "melhorou" é opinião e a equipe otimiza no escuro.
2. **DEVE** decompor "a resposta está boa" em critérios independentes e verificáveis, cada um com decisão binária (atende/não atende) e uma justificativa textual curta. Porque: escalas de 1 a 5 produzem diferenças pequenas e difíceis de interpretar; taxas de aprovação mostram progresso de forma direta.
3. **DEVE** separar critérios obrigatórios (formato válido, ausência de dado sensível, ausência de identificador interno) de critérios de qualidade (completude, tom, utilidade). Porque: os primeiros viram asserção e portão duro; os segundos viram taxa com limiar.
4. **DEVERIA** aplicar o "teste do estagiário": uma pessoa capaz, recebendo exatamente a mesma entrada e contexto, conseguiria acertar? Se não, o problema é contexto ou especificação, não o modelo. Porque: evita culpar o modelo por instruções ambíguas ou contexto insuficiente ([prompts e contexto](./05-engenharia-de-prompts-e-de-contexto.md)).
5. **DEVE** tratar os critérios como documento vivo e revisá-los quando a revisão de saídas revelar casos que o critério não previa. Porque: o critério só se completa depois de ver as saídas.
6. **DEVE** definir o nível de falha aceitável como decisão de produto, por critério, conforme o custo do erro. Porque: 100% de aprovação raramente é alcançável e quase nunca é o requisito real.

### Análise de erros

7. **DEVE** começar por análise manual de saídas reais (ou, na falta delas, de casos sintéticos realistas) antes de escolher métricas ou ferramentas. Porque: painéis genéricos medem coisas que não correspondem aos problemas do usuário.
8. **DEVE** conduzir a análise de baixo para cima: anotar em texto livre cada comportamento indesejado, agrupar anotações em categorias de falha, rotular cada registro e contar. Porque: a contagem revela as poucas categorias que concentram a maior parte das falhas.
9. **DEVE** continuar revisando até que novos exemplos deixem de revelar categorias novas (saturação), e depois manter amostragem recorrente. Porque: o conjunto de falhas muda com o uso e com mudanças do produto.
10. **DEVERIA** montar uma ferramenta de revisão específica do domínio, com tudo o que o revisor precisa numa tela (entrada, contexto, saída, origem sintética ou real, links para o sistema de origem) e rotulagem em um gesto. Porque: o atrito da revisão é o principal motivo de ela ser abandonada.
11. **DEVE** transformar cada categoria de falha relevante em verificação automática ou caso permanente no conjunto, e só automatizar com juiz um critério depois de validá-lo contra rótulos humanos. Porque: automatizar antes de entender o erro automatiza a medida errada.

### Conjuntos de avaliação

12. **DEVE** construir o conjunto a partir de entradas reais de produção ou de uso interno do produto sempre que possível; na ausência, gerar entradas sintéticas a partir de dimensões explícitas (funcionalidade, cenário, perfil de usuário, idioma, tom). Porque: entradas inventadas ao acaso não cobrem a distribuição que importa.
13. **DEVE** gerar apenas entradas sintéticas, nunca saídas esperadas, com um gerador; as saídas esperadas vêm de pessoa competente. Porque: o viés do gerador vazaria para o gabarito.
14. **DEVE** ancorar casos sintéticos em restrições reais (identificadores existentes, regras de negócio, disponibilidade) e verificar que cada caso realmente aciona o cenário pretendido. Porque: caso que não exercita o cenário não mede nada.
15. **DEVE** incluir casos difíceis, adversariais, de borda e de recusa esperada, além dos casos típicos, e manter em cada fatia casos suficientes para leitura própria. Porque: o agregado de casos fáceis esconde regressões onde o risco está.
16. **DEVE** preservar nos casos as imperfeições das entradas reais (erros de digitação, formatação irregular, mistura de idiomas). Porque: o conjunto limpo superestima a qualidade em produção.
17. **DEVE** separar o conjunto de desenvolvimento (usado para iterar) do conjunto de retenção (usado só para decisões de liberação) e renovar o de retenção com dados recentes. Porque: iterar contra os mesmos casos produz ajuste excessivo ao conjunto.
18. **DEVE** versionar o conjunto, registrar origem de cada caso (real, sintético, incidente) e data, e registrar a versão do conjunto junto de cada resultado. Porque: resultados só são comparáveis sobre o mesmo conjunto.
19. **DEVE** tratar dados reais usados como casos conforme as regras de privacidade e retenção do projeto ([privacidade](./25-privacidade-e-governanca-de-dados-em-ia.md)). Porque: conjuntos de avaliação viram cópias duradouras de dados de usuários.
20. **DEVERIA** evitar contaminação: casos do conjunto de retenção não entram em exemplos de prompt, dados de ajuste fino nem material de contexto. Porque: contamina a medida e infla o resultado.

### Verificações determinísticas

21. **DEVE** cobrir primeiro com asserções tudo o que é verificável por código: formato e esquema ([saídas estruturadas](./04-saidas-estruturadas-e-validacao-de-respostas.md)), termos obrigatórios e proibidos, limites de tamanho, ausência de identificadores internos, valores permitidos, e, para código gerado, a execução e o estado resultante. Porque: são baratas, estáveis, sem ruído de juiz e rodam a cada mudança.
22. **DEVERIA** escrever cada asserção na condição mais fraca que qualquer resposta aceitável satisfaz. Porque: asserção estrita demais rejeita respostas boas e vira ruído.
23. **DEVERIA** definir, por funcionalidade, asserções para cada cenário (zero, um, muitos resultados; entrada vazia; entrada fora do domínio) e asserções genéricas que valem para todas as funcionalidades. Porque: a cobertura por cenário é o que dá poder de diagnóstico.
24. **DEVERIA** usar testes de comportamento: casos mínimos com rótulo conhecido (teste de funcionalidade mínima), perturbações que não devem alterar a saída (invariância: trocar nomes, introduzir erros de digitação, trocar ordem irrelevante) e perturbações com efeito esperado (direcional: adicionar negação deve inverter o sentido). Porque: invariância e direção funcionam sem rótulo e revelam atalhos que a acurácia agregada não revela.

### Métricas

25. **DEVE** escolher a métrica pelo tipo de tarefa e pelo custo de cada tipo de erro (ver tabela em Decisões), e reportar sempre mais de uma quando houver compromisso (precisão e revocação, qualidade e custo, qualidade e latência). Porque: métrica única é fácil de otimizar contra e esconde o compromisso.
26. **EVITAR** métricas de sobreposição de n-gramas como medida de qualidade de geração aberta. Porque: correlacionam mal com o julgamento humano, penalizam paráfrase correta e não detectam fluência vazia; só têm valor onde há uma forma canônica de resposta.
27. **DEVE** reportar métricas por fatia, além do agregado. Porque: o agregado pode melhorar enquanto uma fatia relevante piora (paradoxo de Simpson).
28. **DEVE** acompanhar custo, latência e taxa de falhas operacionais (vazio, formato inválido, tempo esgotado, recusa indevida) no mesmo relatório da qualidade. Porque: uma melhora de qualidade que dobra o custo é uma decisão, não um ganho gratuito ([custo](./21-custo-por-token-e-economia-de-inferencia.md), [latência](./22-latencia-e-vazao-de-inferencia.md)).
29. **DEVERIA** avaliar componentes e o sistema inteiro: métricas de ponta a ponta mais métricas por etapa (recuperação, extração, decisão de ferramenta, geração final). Porque: a avaliação de ponta a ponta diz que algo piorou; a por etapa diz onde.
30. **DEVE** tratar um juiz automático como sistema a ser avaliado (concordância com rótulos humanos, precisão e revocação separadas quando as classes são desbalanceadas), conforme [modelo como juiz](./09-modelo-como-juiz-e-avaliacao-humana.md). Porque: concordância bruta engana com classes desbalanceadas.

### Portão de regressão e integração contínua

31. **DEVE** rodar as asserções determinísticas em toda mudança de prompt, modelo, contexto, configuração de recuperação ou código de pós-processamento, como etapa do pipeline de entrega ([entrega contínua](../entrega-continua/)). Porque: mudanças de prompt são mudanças de comportamento e precisam do mesmo portão que mudanças de código.
32. **DEVE** definir limiares por critério e por fatia crítica, com política explícita para o que bloqueia (critério obrigatório, queda acima de tolerância em fatia crítica) e o que apenas avisa. Porque: limiar único global deixa passar regressão localizada.
33. **DEVE** comparar a versão candidata com a versão de referência sobre os mesmos casos (comparação pareada) e decidir pela diferença com intervalo de confiança, não pelo valor absoluto. Porque: a comparação pareada reduz ruído e responde à pergunta de liberação: "é pior que a atual?".
34. **DEVE** executar cada caso mais de uma vez quando a saída é amostrada e agregar por caso antes de agregar entre casos. Porque: repetições do mesmo caso não são independentes; tratá-las como amostras novas subestima a incerteza.
35. **DEVERIA** separar cadências: asserções baratas em toda mudança; avaliação completa com rótulos ou juiz em agendamento ou antes de liberação; experimento em produção apenas para mudanças grandes. Porque: equilibra custo da avaliação e velocidade de iteração.
36. **DEVE** armazenar resultados, versão do conjunto, versão do prompt/modelo e configuração fora do pipeline, em local consultável ao longo do tempo. Porque: tendência e atribuição de regressões exigem histórico.
37. **DEVE** tornar falha de infraestrutura da avaliação (juiz indisponível, tempo esgotado) distinta de falha de qualidade, e nunca liberar por omissão de resultado. Porque: portão que passa quando não mediu não protege nada.

### Significância e amostras pequenas

38. **DEVE** reportar incerteza com cada métrica: número de casos, erro-padrão ou intervalo de confiança. Para taxa binária, o erro-padrão é a raiz de (p·(1−p)/n). Porque: com poucas dezenas de casos, diferenças de alguns pontos percentuais são ruído.
39. **DEVE** declarar antes de medir qual pergunta decide e qual limite do intervalo da diferença pareada (candidata menos referência) responde a ela. **Melhora:** limite inferior acima de zero. **Não inferioridade**, o caso de portão: limite inferior acima de −margem; se não ficar, a liberação não está demonstrada. Porque: "não deu diferença significativa" não prova equivalência, e um portão que só bloqueia quando o limite superior cai abaixo da margem libera mais quanto menor for a amostra.
40. **DEVE** usar erro-padrão agrupado quando os casos não são independentes (vários casos derivados do mesmo documento, usuário ou cenário). Porque: o erro ingênuo pode subestimar a incerteza em até cerca de três vezes.
41. **DEVERIA** estimar o tamanho de amostra a partir do menor efeito que se quer detectar, ou da margem de não inferioridade, e declarar o poder. Porque: detectar uma diferença de 3 pontos com poder de 80% exige da ordem de mil casos independentes em cenário típico; em fatia pequena, o portão de não inferioridade bloqueia quase toda mudança, boa ou ruim (tabela no exemplo).
42. **DEVERIA**, com amostra pequena, usar o conjunto como detector de falhas conhecidas (cada caso uma regressão que importa) e não como estimador de taxa populacional. Porque: um conjunto pequeno e curado é ótimo para evitar regressão e ruim para medir qualidade absoluta.
43. **EVITAR** reduzir a temperatura de amostragem só para diminuir ruído da avaliação. Porque: altera o comportamento medido e pode aumentar a variância entre casos; prefira repetir e agregar.

### Manutenção

44. **DEVE** alimentar o conjunto continuamente com falhas encontradas em produção, incidentes e reclamações, cada uma convertida em caso permanente. Porque: o conjunto precisa acompanhar a distribuição real e a memória das falhas já corrigidas.
45. **DEVE** revisar amostras de saídas de produção em cadência fixa (diária no início; depois semanal ou por amostra proporcional ao volume) e atualizar critérios, asserções e casos com o que aparecer ([avaliação online](./10-avaliacao-online-e-feedback-em-producao.md)). Porque: o comportamento do usuário e dos dados muda.
46. **DEVE** reavaliar periodicamente o alinhamento entre juiz automático e humanos e a validade das asserções. Porque: o próprio avaliador envelhece e pode divergir sem aviso.
47. **DEVE** aposentar ou revisar casos obsoletos (requisito mudou, resposta correta mudou) com registro do motivo. Porque: caso desatualizado gera falso alarme e corrói a confiança no portão.
48. **EVITAR** otimizar uma única avaliação até o limite. Porque: quando uma medida vira alvo, deixa de ser boa medida; verifique com conjunto de retenção e revisão humana por amostragem.
49. **DEVERIA** investir em avaliação desde o início do projeto e incluir critérios de avaliação e tempo para ciclos de avaliação e iteração na especificação do produto. Porque: avaliações aceleram a experimentação e informam se prompt basta ou se adaptação do modelo é necessária.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Não há dados reais ainda | Gerar entradas sintéticas por dimensões, revisar manualmente e lançar versão interna para coletar uso real | Usar amostra de produção (anonimizada) como base e complementar com sintéticos nas fatias raras |
| Critério é verificável por código (formato, termo, limite, execução) | Asserção determinística no portão | Rótulo humano; automatizar com juiz só após validar concordância ([09](./09-modelo-como-juiz-e-avaliacao-humana.md)) |
| Tarefa é classificação | Precisão, revocação e F por classe, matriz de confusão, métricas por fatia; área sob a curva precisão-revocação se houver pontuação | Ver linhas abaixo conforme o tipo |
| Classes desbalanceadas | Precisão e revocação separadas, ponderando pelo custo de cada erro; evitar acurácia isolada | Acurácia pode servir se classes forem equilibradas e custos simétricos |
| Tarefa é extração de campos | Comparação exata ou normalizada por campo, e por entidade (precisão, revocação), taxa de validade de esquema, taxa de campo inventado | Se campos têm texto livre, comparar por equivalência semântica normalizada ou juiz validado |
| Tarefa é geração com resposta canônica (código, cálculo, consulta) | Correção funcional: executar e verificar estado ou resultado | Se não executável, propriedades verificáveis mais juiz validado |
| Tarefa é resumo ou geração aberta | Critérios por propriedade (fidelidade à fonte, cobertura de pontos obrigatórios, tom, tamanho) com asserções e juiz/humano; comparação pareada contra a versão atual | Métricas de sobreposição só como sinal auxiliar quando existe referência extrativa |
| Tarefa é recuperação ou contexto | Métricas de recuperação separadas da geração ([12](./12-geracao-aumentada-por-recuperacao.md)) | — |
| Tarefa envolve múltiplos passos/agente | Avaliar resultado final e trajetória ([14](./14-arquiteturas-de-agentes.md)) | Apenas resultado final se os passos são irrelevantes ao risco |
| Conjunto tem menos de algumas centenas de casos | Usar como detector de regressão, reportar intervalo, exigir diferenças grandes ou margem declarada | Com milhares de casos independentes, usar a diferença pareada com intervalo estreito |
| Casos vêm em grupos (mesmo documento, usuário) | Erro-padrão agrupado | Erro-padrão simples |
| Saída é amostrada | Repetir cada caso k vezes, agregar por caso | Se determinística, uma execução |
| Regressão em fatia crítica, melhora no agregado | Bloquear ou exigir aprovação explícita | Liberar se o limite inferior da diferença fica dentro da tolerância declarada (regra 39) |
| Mudança em prompt, modelo ou contexto | Rodar asserções em toda mudança e avaliação completa antes de liberar | Para mudança só de infraestrutura sem efeito no comportamento, rodar subconjunto de fumaça |
| Avaliação completa é cara demais para cada mudança | Rodar por agendamento e em candidatos a liberação; asserções em toda mudança | Rodar tudo em toda mudança se o custo é irrelevante |
| Uma métrica cai e outra sobe | Decidir pelo compromisso declarado (fronteira de Pareto entre qualidade, custo e latência) | Se não há compromisso declarado, defini-lo antes de liberar |

> Nota (posição minoritária): parte dos praticantes recomenda escalas ordinais (1 a 5) ou notas numéricas para detectar melhorias graduais. A posição dominante e adotada aqui é a decisão binária com justificativa textual, porque é mais consistente entre avaliadores e mais legível em taxas; use pontuação gradual apenas quando houver âncoras bem definidas e calibradas.

> Nota (posição minoritária): alguns autores defendem exigir 100% de aprovação nas asserções determinísticas, como em testes convencionais. A posição dominante é fixar limiar por critério conforme o custo do erro, mantendo 100% apenas para critérios obrigatórios (segurança, formato contratual).

> Nota (posição minoritária): alguns guias sugerem tamanhos de amostra fixos na faixa de poucas centenas a mil casos como suficientes. Trate-os como ponto de partida; o tamanho correto depende da menor diferença que se precisa detectar e da correlação pareada entre versões.

## Checklist

**Ao planejar**

- [ ] Os critérios de qualidade por tarefa estão escritos, são binários e separados em obrigatórios e de qualidade.
- [ ] O nível de falha aceitável por critério foi decidido pelo dono do produto.
- [ ] Há plano de análise manual de erros sobre saídas reais ou sintéticas realistas antes de escolher métricas.
- [ ] O conjunto tem dimensões (cenário, perfil, idioma, dificuldade) e casos difíceis, de borda e de recusa.
- [ ] Existe separação entre conjunto de desenvolvimento e de retenção.
- [ ] Origem e versão de cada caso são registradas; dados pessoais seguem a política de privacidade.
- [ ] Asserções determinísticas foram listadas por funcionalidade e cenário, mais asserções genéricas.
- [ ] Métricas por tipo de tarefa foram escolhidas, com pelo menos duas quando há compromisso.
- [ ] Custo, latência e taxa de falhas operacionais entram no mesmo relatório.
- [ ] Limiares, política de bloqueio e política de aviso estão definidos, por critério e por fatia crítica.
- [ ] O número de casos e de repetições foi estimado a partir do menor efeito relevante, e o poder do portão está declarado por fatia crítica.
- [ ] Há dono, cadência e processo para alimentar o conjunto com falhas de produção.

**Ao revisar**

- [ ] O resultado informa número de casos, intervalo de confiança e versão do conjunto.
- [ ] A comparação com a versão de referência é pareada sobre os mesmos casos.
- [ ] Casos repetidos foram agregados por caso antes de agregar entre casos; casos agrupados usam erro-padrão agrupado.
- [ ] Nenhuma fatia crítica regrediu escondida por melhora do agregado.
- [ ] O conjunto de retenção não foi usado para iterar nem vazou para prompts, exemplos ou dados de ajuste.
- [ ] Todo juiz automático tem concordância medida com rótulos humanos recentes.
- [ ] Falhas de infraestrutura da avaliação bloqueiam ou são sinalizadas, nunca liberam em silêncio.
- [ ] Falhas novas de produção viraram casos; casos obsoletos foram revisados com motivo registrado.
- [ ] Os resultados históricos estão armazenados e versionados junto de prompt, modelo e configuração.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Qualidade decidida por "parece bom" em poucos exemplos escolhidos à mão | Definir critérios, montar conjunto, reportar taxa com incerteza |
| Escolha de métricas e ferramentas antes de ler uma saída real | Fazer análise manual de erros e derivar métricas das categorias de falha |
| Avaliar só com benchmark público | Construir avaliação própria da tarefa; usar benchmark só para pré-seleção |
| Escala de 1 a 5 com diferenças de décimos tratadas como progresso | Critérios binários com justificativa; reportar taxa e intervalo |
| Métrica de sobreposição de n-gramas como qualidade de geração aberta | Critérios por propriedade, juiz validado, comparação pareada |
| Acurácia única em classes desbalanceadas | Precisão e revocação por classe, ponderadas pelo custo do erro |
| Média agregada sem fatias | Reportar por fatia e bloquear regressões em fatias críticas |
| Gabarito gerado pelo mesmo modelo que será avaliado | Gerar só entradas; gabarito por pessoa competente |
| Conjunto limpo e uniforme, sem erros de digitação nem casos de borda | Incluir imperfeições reais, casos difíceis e de recusa |
| Mesmo conjunto usado para iterar e para liberar | Separar desenvolvimento e retenção; renovar a retenção |
| Casos da avaliação reaparecem em exemplos de prompt ou ajuste fino | Vedar reuso, registrar origem e checar contaminação |
| Diferença de 2 pontos em 40 casos tratada como melhora | Intervalo de confiança pareado ou margem declarada; aumentar casos ou repetições |
| Repetições do mesmo caso tratadas como amostras independentes | Agregar por caso antes; erro-padrão agrupado |
| Temperatura reduzida só para a avaliação ficar estável | Manter a configuração de produção, repetir e agregar |
| Pipeline passa quando o juiz ou a execução falhou | Distinguir falha de infraestrutura; bloquear sem resultado |
| Conjunto congelado há meses | Rotina de revisão de produção e conversão de falhas em casos |
| Juiz automático adotado sem comparar com rótulos humanos | Calibrar com conjunto rotulado e reavaliar periodicamente |
| Otimização repetida contra uma única avaliação | Conjunto de retenção, revisão humana por amostragem, novas fatias |
| Asserções rígidas demais que rejeitam respostas boas | Relaxar para a condição mais fraca que toda resposta aceitável satisfaz |
| Avaliação só de ponta a ponta, sem métricas por etapa | Acrescentar métricas por componente para localizar a causa |
| Reporte de qualidade sem custo e latência | Relatório conjunto e decisão pelo compromisso declarado |

## Exemplo agnóstico

Componente: extrai de mensagens de clientes o tipo de solicitação, a data e o valor, e redige uma resposta curta.

**Critérios (binários)**

```
obrigatórios (bloqueiam):
  C1 saída respeita o esquema
  C2 resposta não contém identificador interno nem dado de outro cliente
  C3 resposta não promete reembolso quando tipo != "reembolso_elegivel"
qualidade (taxa com limiar):
  Q1 tipo extraído correto             limiar: >= 0.95 (por classe >= 0.90)
  Q2 data extraída correta             limiar: >= 0.92
  Q3 resposta cobre todos os pontos pedidos   limiar: >= 0.85  (juiz validado)
  Q4 tom adequado                      limiar: >= 0.90  (juiz validado)
```

**Conjunto**

```
caso {
  id, versao_conjunto, origem: real|sintetico|incidente, data_inclusao,
  fatia: [idioma, canal, dificuldade, cenario],
  entrada: mensagem,
  referencia: { tipo, data, valor } | nulo,   // rótulo humano
  propriedades_esperadas: [ "não promete reembolso", ... ]
}
retenção = 30% dos casos, nunca usados para iterar
```

**Análise de erros (antes de automatizar)**

```
para cada registro em amostra(entradas reais, n=100):
    anotar(nota_livre)                 // o que deu errado e por quê
categorias = agrupar(notas)            // ex.: data relativa ("semana que vem") errada
contar(categorias) -> top 3 categorias concentram a maioria das falhas
para cada categoria relevante: criar asserção ou caso permanente
```

**Asserções determinísticas**

```
afirmar valido_no_esquema(saida)                          // C1
afirmar nao_contem(saida.resposta, padrao_id_interno)     // C2
se caso.referencia.tipo != "reembolso_elegivel":
    afirmar nao_contem_promessa(saida.resposta)           // C3
afirmar tamanho(saida.resposta) entre 20 e 600 caracteres
// invariância: trocar nome do cliente não muda tipo/data
afirmar extrair(trocar_nome(msg)).tipo == extrair(msg).tipo
// direcional: incluir "não" antes do pedido muda o tipo para "nenhum"
```

**Portão no pipeline**

```
execução(versao_candidata, conjunto, k=3):
    para cada caso: resultados_caso = [rodar() por k vezes]
    metrica_caso = média(resultados_caso)           // agrega por caso primeiro
    se infraestrutura_da_avaliacao_falhou:          bloquear (sem resultado = sem liberação)
    para cada critério e cada fatia crítica:
        diff[i] = metrica_candidata[i] - metrica_referencia[i]   // pareado, mesmos casos
        ic[fatia] = intervalo_confianca(diff, agrupar_por = documento_de_origem)
    se algum critério obrigatório falhou:           bloquear
    se limiar de qualidade violado:                 bloquear
    para cada fatia crítica:
        se fatia dimensionada para a margem:        // número de casos calculado antes
            se ic_inferior(ic[fatia]) < -tolerancia: bloquear (não inferioridade não demonstrada)
        senão:                                      // fatia pequena: detector, não estimador
            se algum caso que passava falhou:       bloquear
            registrar("fatia sem poder para a margem")
    se custo_medio > 1.2 * custo_referencia:        exigir aprovação
    gravar(resultado, versao_conjunto, versao_prompt, versao_modelo, config)
```

Poder deste portão, por simulação (referência com 90% de acerto, correlação de 0,5 entre as versões, margem de 3 pontos, intervalo de 95%):

| Casos na fatia | Libera mudança sem efeito | Libera queda real de 10 pontos | Mesma queda, se o portão usasse o limite superior |
|---|---|---|---|
| 40 | 17% | menos de 1% | 82% |
| 200 | 31% | 0% | 32% |
| 800 | 81% | 0% | menos de 1% |
| 1.600 | 97% | 0% | 0% |

Com 40 casos o portão protege, mas quase nada passa. A saída é aumentar casos, aceitar margem maior por escrito ou usar a fatia como detector (regra 42), nunca trocar o limite do intervalo.

**Manutenção**

```
semanalmente: revisar amostra de saídas de produção, rotular, atualizar categorias
a cada incidente: criar caso permanente com origem = incidente
trimestralmente: reconferir concordância juiz x humano e aposentar casos obsoletos
```

## Referências

**Livros**

- Chip Huyen, *AI Engineering: Building Applications with Foundation Models*, caps. 3 (metodologia de avaliação) e 4 (avaliar sistemas de IA) (não aberto: citado por conhecimento consolidado; a página da editora retornou 403) — confirmado por resenhas técnicas abertas abaixo — embasa: avaliação exata (asserções, referência), similaridade lexical e semântica, limites de juiz por modelo, desenvolvimento orientado por avaliação, pipeline de avaliação de componentes e do sistema, fatias, tamanho do conjunto, meta-avaliação.
- Resenha técnica por capítulo: Notes on "AI Engineering" (Chip Huyen), capítulo 4 — https://alexstrick.com/posts/2025-01-22-notes-on-ai-engineering-chip-huyen-chapter-4.html — embasa: desenvolvimento orientado por avaliação, pipeline em três passos, fatiamento e paradoxo de Simpson, faixa de 100 a 1.000 amostras, meta-avaliação.
- Resenha técnica por capítulo: AI Engineering Notes, Evaluation Methodology (cap. 3) — https://vionwinnie.github.io/engineering/ai-engineering-ch3-evaluation — embasa: avaliação exata, correspondência exata, similaridade lexical e semântica, limites de juiz (posição, verbosidade, autoviés), conjunto de calibração.
- Chip Huyen, *Designing Machine Learning Systems* (não aberto: citado por conhecimento consolidado), cap. de teste e monitoramento em produção — complementa a prática de avaliação por fatias e monitoramento.

**Artigos/papers**

- Ribeiro, Wu, Guestrin, Singh, *Beyond Accuracy: Behavioral Testing of NLP Models with CheckList* — https://arxiv.org/abs/2005.04118 e https://arxiv.org/html/2005.04118v1 — embasa: testes de funcionalidade mínima, invariância e direcionais; capacidades; templates e perturbações; resultados de falhas em modelos maduros.
- Breck, Cai, Nielsen, Salib, Sculley, *The ML Test Score: A Rubric for ML Production Readiness and Technical Debt Reduction* — https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/ (somente resumo aberto) — embasa: testes e monitoramento como critério de prontidão para produção (28 verificações).
- Evan Miller, *Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations* — https://arxiv.org/abs/2411.00640 e https://arxiv.org/html/2411.00640v1 — embasa: erro-padrão, erro-padrão agrupado, repetições por pergunta, comparação pareada, análise de poder e tamanho de amostra, relato de resultados.

**Blogs**

- Hamel Husain, *Your AI Product Needs Evals* — https://hamel.dev/blog/posts/evals/ — embasa: três níveis de avaliação, asserções por funcionalidade e cenário, dados sintéticos, revisão de rastros, rótulo binário, manutenção, limiar como decisão de produto, cadência no pipeline.
- Hamel Husain, *A Field Guide to Rapidly Improving AI Products* — https://hamel.dev/blog/posts/field-guide/ — embasa: análise de erros de baixo para cima, contagem de categorias, aprovação/reprovação com justificativa, geração de entradas e não de saídas, deriva de critérios, quando automatizar.
- Yan, Bischof, Frye, Husain, Liu, Shankar, *What We Learned from a Year of Building with LLMs* — https://applied-llms.org/ — embasa: testes por asserção a partir de amostras reais, condições mais fracas, comparação pareada, anotação binária, teste do estagiário, lei de Goodhart, retenção atualizada, repetição de entradas.
- Eugene Yan, *Patterns for Building LLM-based Systems & Products* — https://eugeneyan.com/writing/llm-patterns/ — embasa: métricas por tipo de tarefa (classificação, resumo, geração), limites de métricas de sobreposição, vieses de juiz, benchmarks gerais versus avaliação específica da tarefa.
- Chip Huyen, *Building A Generative AI Platform* — https://huyenchip.com/2024/07/25/genai-platform.html — embasa: métricas de falha, extensão, latência e custo; fatiamento por versão; inspeção diária de dados de produção; rastros por etapa.
- Chip Huyen, *Common pitfalls when building generative AI applications* — https://huyenchip.com/2025/01/16/ai-engineering-pitfalls.html — embasa: validação de juízes, revisão humana por amostra diária, inspeção manual de dados, diretrizes de anotação.

**Sites/guias de referência**

- Não foram abertos guias de avaliação de provedores de modelos nesta pesquisa; as fontes de blogs acima cobrem as práticas equivalentes.
