---
assunto: produto-ux-e-processo
topico: pesquisa-quantitativa-e-questionarios
resumo: "Como desenhar questionários e usar instrumentos padronizados de usabilidade e recomendação para medir atitude e percepção com erro conhecido, e como cruzar o resultado com comportamento observado."
quando_ler: "ao planejar uma pesquisa de satisfação, usabilidade ou recomendação, ao redigir itens de questionário, ao interpretar uma pontuação padronizada ou ao decidir se um número de survey sustenta uma decisão de produto"
relacionados: [produto-ux-e-processo/04-pesquisa-qualitativa-com-usuarios, produto-ux-e-processo/06-testes-de-usabilidade-e-avaliacao-de-interface, produto-ux-e-processo/08-operacao-de-pesquisa-e-gestao-de-achados, produto-ux-e-processo/09-feedback-continuo-de-usuarios-em-producao, produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas, produto-ux-e-processo/11-analise-de-comportamento-de-uso, produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/15-analise-estatistica-de-experimentos]
---
# Pesquisa quantitativa de UX e questionários

## Conceitos

**Pesquisa de atitude e pesquisa de comportamento.** Atitude é o que as pessoas dizem pensar, sentir ou pretender; comportamento é o que fazem. As duas costumam divergir: o autorrelato é limitado pelo que a pessoa percebe, lembra e aceita informar. Questionário é, por construção, método de atitude e quantitativo: mede e categoriza percepções de muita gente com instrumento indireto, responde "quantos" e "quanto", ajuda a priorizar, e não explica "por quê" nem "como corrigir" (isso é papel de métodos qualitativos; ver [pesquisa qualitativa](./04-pesquisa-qualitativa-com-usuarios.md)).

**Questionário como processo, não como formulário.** Um survey é um processo para obter respostas a perguntas de uma amostra de pessoas. Etapas: definir objetivo; decidir quem perguntar e quantos; construir e testar o questionário; executar (convite, lembrete, encerramento); limpar e analisar; apresentar. A qualidade final é limitada pelo elo mais fraco.

**Erro total de survey.** O resultado difere da verdade por vários erros distintos, e a margem de erro estatística cobre só um deles:

- Validade: a pergunta não mede o construto que importa.
- Cobertura: a lista de onde se amostra exclui parte da população-alvo.
- Amostragem: variação aleatória por usar uma amostra.
- Não resposta: quem responde difere de quem não responde.
- Mensuração: a pergunta é mal entendida, induz ou é respondida sem cuidado.
- Processamento e ajuste: erros de limpeza, codificação e ponderação.

**Como uma pessoa responde.** Para cada item ela precisa entender a pergunta, buscar a informação na memória, julgar e escolher a opção. Cada etapa é ponto de falha. Quando o esforço percebido supera a recompensa percebida, ela "satisfaz": escolhe a primeira opção plausível, concorda com tudo (aquiescência) ou abandona.

**Instrumento padronizado.** Questionário com itens fixos, regra de pontuação definida e, idealmente, distribuição de referência (benchmark) e evidência de confiabilidade e validade. Vale pela comparabilidade (entre versões, produtos, tempo) e por dispensar redesenhar itens.

**Instrumentos usuais.**

- *Escala de usabilidade padronizada de 10 itens (SUS)*: itens alternados positivos e negativos, resposta de 1 a 5. Pontuação: itens ímpares valem resposta menos 1; itens pares valem 5 menos a resposta; soma vezes 2,5, resultando em 0 a 100. Mede usabilidade percebida do sistema como um todo; dois itens (4 e 10) formam subescala de aprendizado e oito formam a de usabilidade. A média histórica fica perto de 68; 68 equivale a uma nota mediana, acima de ~80 está no décimo superior da distribuição, abaixo de ~51 está nos 15% piores. A pontuação não é porcentagem: comunique como posição percentil.
- *Recomendação (NPS)*: um item de intenção de recomendar, escala de 0 a 10. Promotores: 9–10; neutros: 7–8; detratores: 0–6. Índice = % promotores − % detratores, de −100 a +100.
- *Esforço (CES)*: um item sobre o esforço para resolver algo específico (em geral um contato de suporte ou tarefa). A versão original usava 5 pontos de "esforço"; a corrente usa 7 pontos de concordância com uma afirmação de facilidade, sem a palavra "esforço", reportada como média ou como proporção das três respostas mais altas. Versões diferentes não são comparáveis.
- *Satisfação (CSAT)*: item de satisfação com uma interação ou com o produto; reportado como média ou proporção das respostas mais favoráveis.

**Margem de erro.** Intervalo de confiança que expressa a incerteza amostral de um número. Para dados contínuos (notas): média ± ~2 × (desvio padrão / √n), com multiplicador maior para n pequeno. Para proporções: método de Wald ajustado (somar 2 aos sucessos e 4 ao total antes de calcular). Não corrige viés de cobertura, não resposta ou mensuração. Contas úteis, a 95%:

- *Respostas para uma proporção com margem e*: n ≈ 1/e² (±5 pontos pedem ~400; ±7 pontos, ~200).
- *NPS*: é diferença de duas proporções da mesma amostra, com erro-padrão √((p_prom + p_detr − NPS²)/n), NPS em fração. A fórmula de uma proporção subestima a margem. Exemplo: 50% de promotores, 19% de detratores e n = 400 dão NPS 31 ± 7,5 pontos.
- *Comparar duas ondas de NPS*: nesse exemplo, ~5.100 respostas por onda dão margem de ±3 pontos na diferença; para detectar 3 pontos com 80% de poder são ~10.400 por onda.

**Triangulação.** Combinar o que a pessoa diz (atitude) com o que ela faz (comportamento observado em teste, em registros de uso, em dados operacionais) e com o porquê (qualitativo). Um método sozinho tem ponto cego conhecido; a convergência dá confiança, a divergência é achado a investigar.

## Regras

1. **DEVE** começar pela decisão que o resultado vai informar e escrever as perguntas de pesquisa antes dos itens. Porque: item sem decisão associada gera dado que ninguém usa e aumenta o esforço do respondente.
2. **DEVE** confirmar que survey é o método certo: a pergunta é de atitude ou percepção, o universo é grande o bastante para números, e o respondente consegue responder. Porque: se a pergunta é de comportamento, observe ou meça o comportamento; se é de "por quê", use método qualitativo.
3. **DEVE** perguntar uma coisa por item. Porque: item que mistura dois conceitos ("rápido e fácil") não é interpretável.
4. **DEVE** redigir itens neutros: sem adjetivos carregados, sem pressupor opinião, sem justificar a resposta desejada, sem negações duplas. Porque: o enunciado sozinho desloca resultados por dezenas de pontos percentuais.
5. **DEVE** perguntar sobre comportamento passado específico e recente, não sobre previsões genéricas ("com que frequência costuma…"). Porque: memória e previsão de si são imprecisas; quanto mais concreto e próximo no tempo, menos erro.
6. **DEVE** testar o questionário com poucas pessoas do público antes de enviar, pedindo que expliquem em voz alta o que entenderam de cada item. Porque: é a forma mais barata de achar erro de entendimento e de ordem.
7. **DEVE** usar rótulos de resposta específicos do construto (ex.: "nada fácil … muito fácil") em vez de concordo/discordo quando possível, e rotular todos os pontos ou ao menos os extremos de forma consistente. Porque: escalas de concordância induzem aquiescência; ancoragem ambígua gera leituras diferentes.
8. **DEVE** definir a população-alvo e a lista de onde se amostra (quadro amostral) antes de recrutar, e registrar quem fica de fora. Porque: erro de cobertura não aparece na margem de erro e é invisível sem esse registro.
9. **DEVE** calcular o número de convites a partir do número de respostas necessárias e da taxa de resposta esperada, e reportar intervalo de confiança junto de toda estimativa. Porque: número sem intervalo passa falsa precisão; diferença menor que o intervalo é ruído.
10. **DEVE** medir e reportar a taxa de resposta e comparar respondentes com a população conhecida (segmento, plano, tempo de uso, região). Porque: é o único jeito de detectar viés de não resposta.
11. **DEVE** usar o instrumento padronizado sem alterar itens, ordem, escala ou regra de pontuação quando a intenção é comparar com benchmark ou histórico. Porque: qualquer alteração invalida a comparação e a evidência de validade.
12. **DEVE** pareá-lo com pergunta aberta curta ("qual o principal motivo da sua nota?") quando o objetivo for agir sobre o resultado. Porque: escalas dizem quanto, não o que corrigir.
13. **DEVERIA** colocar perguntas fáceis e relevantes primeiro, sensíveis e demográficas por último, e agrupar por tema. Porque: início fácil reduz abandono; ordem cria efeito de contexto sobre itens seguintes.
14. **DEVERIA** manter o questionário curto e informar o tempo estimado; cada item extra custa resposta. Porque: respondente pesa recompensa contra esforço.
15. **DEVERIA** randomizar a ordem de opções não ordinais e de itens quando o formato permitir. Porque: neutraliza viés de primazia e de recência.
16. **DEVERIA** cruzar o resultado de atitude com dado de comportamento do mesmo grupo ou período antes de concluir. Porque: usuários podem ter dificuldade real e ainda assim dar nota alta, e o contrário.
17. **DEVERIA** dar ao respondente opção honesta de não saber ou não se aplica quando o item pode não valer para ele. Porque: forçar resposta fabrica dado.
18. **DEVERIA** manter anonimato ou confidencialidade explícitos em temas sensíveis e separar a pesquisa de qualquer venda ou cobrança. Porque: confiança afeta a taxa de resposta e a sinceridade.
19. **EVITAR** perguntas sobre intenção hipotética de uso futuro ou disposição a pagar como evidência de demanda. Porque: intenção declarada superestima comportamento.
20. **EVITAR** comparar números de versões diferentes do mesmo instrumento (ex.: esforço em 5 pontos versus 7 pontos) ou de escalas com número de pontos diferentes sem conversão justificada. Porque: o benchmark não transfere.
21. **EVITAR** usar uma pontuação isolada como meta de desempenho individual ou como incentivo. Porque: a medição passa a ser manipulada (lei de Campbell) e perde valor; trate com governança de uso.
22. **EVITAR** tratar pergunta aberta como amostra estatística: ela ilustra e orienta, não quantifica por si. Porque: respondentes de texto livre são subgrupo enviesado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A pergunta é "o que as pessoas fazem?" | Observe ou meça comportamento: [teste de usabilidade](./06-testes-de-usabilidade-e-avaliacao-de-interface.md) ou [análise de uso](./11-analise-de-comportamento-de-uso.md) | Survey se o objetivo é percepção ou motivo declarado |
| A pergunta é "por que?" ou "como corrigir?" | [Pesquisa qualitativa](./04-pesquisa-qualitativa-com-usuarios.md) | Survey com pergunta aberta só para priorizar temas |
| Precisa de nota geral de usabilidade percebida de um sistema, com comparação a referência | Escala de usabilidade padronizada completa, sem alterar itens | Se só importa um aspecto, use itens específicos próprios e não compare com benchmark |
| Quer acompanhar relação geral com o produto e propensão a recomendar | Item único de recomendação + pergunta aberta de motivo, periodicidade fixa | Se o produto não é do tipo que se recomenda (software interno obrigatório), use satisfação ou usabilidade percebida |
| Quer avaliar uma interação ou tarefa específica logo depois dela | Item de esforço ou satisfação com a interação (survey interceptado) | Para relação geral e longa, não use item pós-interação |
| Amostra pequena (dezenas) | Reporte intervalo largo, não compare subgrupos, use como direção | Com amostra grande ainda reporte intervalo; compare subgrupos só com n suficiente |
| Taxa de resposta baixa ou perfil dos respondentes diferente da população | Ponderar pelos atributos conhecidos e declarar a limitação; tentar lembrete e canal alternativo | Sem dado da população, não generalize |
| Número de pesquisa e métrica comportamental contradizem | Trate como achado: investigue com qualitativo e com recorte do comportamento | Se concordam, ganhe confiança, mas verifique cobertura |
| Precisa decidir entre duas variantes de um design | [Experimento controlado](./14-fundamentos-de-experimentacao-e-testes-a-b.md) ou teste comparativo | Survey de preferência declarada só como complemento |
| Vai mudar o instrumento ou a escala em uso | Rode as duas versões em paralelo por um período e registre a quebra de série | Sem paralelo, declare corte e não compare |

> Nota (posição minoritária): parte da literatura de marketing sustenta que o índice de recomendação prevê crescimento melhor que a satisfação; revisões independentes mostram evidência modesta e desigual (explica entre ~10% e ~40% da variação de crescimento conforme a amostra, sem superar de forma consistente a satisfação). Adote a posição dominante: métrica confiável e útil como um entre vários indicadores, sem prova de superioridade e sem aplicar em qualquer contexto. Outra posição minoritária defende descartar a métrica por completo, por ser pouco diagnóstica; a resposta prática é pareá-la com pergunta aberta e governança de uso.

> Nota (posição minoritária): a pesquisa de usabilidade padronizada pode ser aplicada com poucos usuários porque a confiabilidade do instrumento não depende do n; porém o intervalo da média fica largo. Adote: use com n pequeno só como direção e reporte o intervalo.

## Checklist

**Ao planejar**

- [ ] A decisão que o resultado vai informar está escrita e tem dono.
- [ ] Survey é o método certo para a pergunta (atitude/percepção, não comportamento nem "por quê").
- [ ] População-alvo, quadro amostral e quem fica de fora estão definidos.
- [ ] Número de respostas necessário, taxa esperada e número de convites calculados.
- [ ] Instrumento padronizado escolhido quando houver comparação; itens e pontuação intocados.
- [ ] Cada item: um conceito, linguagem neutra, rótulos de escala consistentes, opção de "não se aplica" quando cabível.
- [ ] Pergunta aberta de motivo incluída onde a ação depende dela.
- [ ] Questionário testado em voz alta com poucas pessoas do público.
- [ ] Plano de triangulação: que dado de comportamento será cruzado.
- [ ] Regras de uso do resultado (sem meta individual, sem incentivo atrelado).

**Ao revisar**

- [ ] Toda estimativa vem com intervalo de confiança e n.
- [ ] Taxa de resposta e perfil dos respondentes comparados com a população.
- [ ] Nenhum item induz, mistura dois conceitos, usa negação dupla ou concordo/discordo sem necessidade.
- [ ] Nenhuma comparação entre versões de escala diferentes sem tratamento declarado.
- [ ] Diferenças menores que o intervalo não foram tratadas como achado.
- [ ] A pontuação foi interpretada com referência (percentil, histórico), não como porcentagem.
- [ ] Atitude foi checada contra comportamento antes da conclusão.
- [ ] Respostas abertas foram codificadas por tema, não citadas como amostra estatística.
- [ ] Limitações (cobertura, não resposta) estão no relatório com o resultado.
- [ ] Achados registrados conforme [operação de pesquisa](./08-operacao-de-pesquisa-e-gestao-de-achados.md).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Item do tipo "quão satisfeito você está com nosso rápido e fácil atendimento?" | Separar em itens de um conceito, com enunciado neutro. |
| Todas as opções de escala são afirmações positivas, ou tudo é concordo/discordo | Misturar polaridade só se houver ganho, preferir rótulos do próprio construto. |
| Pesquisa enviada só a quem já usa muito o produto | Definir o quadro amostral para incluir usuários ocasionais e quem abandonou; ponderar. |
| Relatório mostra "NPS subiu de 31 para 34" sem n nem intervalo | Calcular o intervalo da diferença entre as ondas pela variância do NPS (ver Margem de erro); se ele inclui zero, não é achado. |
| Pontuação de usabilidade lida como "72%" | Converter para posição percentil e comparar a referência ou histórico. |
| Itens do instrumento padronizado reescritos "para o nosso caso" e comparados a benchmark | Voltar aos itens originais ou abandonar a comparação. |
| Survey de ideias futuras usado como validação de demanda | Validar com comportamento (protótipo, compromisso real); ver [prototipação](./07-prototipacao-e-validacao-de-hipoteses.md). |
| Alta nota de usabilidade e alta taxa de abandono na mesma jornada | Cruzar com dados de uso e com teste observado; a nota não prova que o fluxo funciona. |
| Questionário de 40 itens, abandono alto | Cortar para o que a decisão exige; mover para entrevistas o que é "por quê". |
| Meta de equipe atrelada à nota; picos suspeitos, pedidos de "dê 10" ao cliente | Remover o incentivo individual, auditar a coleta, governar o uso. |
| Item de esforço aplicado a todos os clientes, a maioria nunca contatou o suporte | Disparar apenas após a interação, para quem a viveu. |
| Taxa de resposta nunca reportada | Registrar e comparar o perfil dos respondentes com a base. |
| Comentários abertos citados como "80% dos usuários dizem…" | Quantificar apenas após codificar todos os comentários e relatar o denominador. |

## Exemplo agnóstico

Pesquisa de percepção de um fluxo de cadastro, cruzada com comportamento.

```
objetivo:
  decisão = priorizar correção de etapas do cadastro no próximo ciclo
  pergunta = quão fácil o usuário percebe cada etapa? onde sente esforço?

população-alvo:  usuários que iniciaram o cadastro nos últimos 14 dias
quadro amostral: registros de início de cadastro (inclui quem abandonou)
gatilho:         convite logo após o fim ou abandono da sessão; 1 lembrete em 3 dias
meta:            200 respostas (margem de ±7 pontos em proporções); taxa esperada 12% -> convidar ~1700

questionário (6 itens, ~2 min):
  Q1  Você concluiu o cadastro hoje?                    [sim | não | ainda não]
  Q2  Quão fácil foi preencher seus dados?             1 (nada fácil) .. 7 (muito fácil)
  Q3  Quão fácil foi enviar os documentos?             1 .. 7   [não se aplica]
  Q4  Quão fácil foi confirmar seu e-mail?             1 .. 7   [não se aplica]
  Q5  O que mais dificultou?                           texto livre, curto
  Q6  Com que frequência usa serviços online parecidos? [opções fixas]

análise:
  por item: média, desvio, n; IC95 = média ± 2 * dp / raiz(n)
  proporção que concluiu: IC por método ajustado (sucessos+2)/(n+4)
  respondentes vs. base: comparar distribuição por canal de origem e dispositivo;
                         se difere, ponderar e declarar a limitação

triangulação (mesmo período, mesmos usuários, ids pareados com consentimento):
  taxa de abandono por etapa (comportamento) x nota de facilidade da etapa (atitude)
  convergem  -> etapa com pior nota e maior abandono entra primeiro na fila
  divergem   -> etapa bem avaliada com abandono alto: investigar com teste
                observado; nota alta não prova que o fluxo funciona

saída:
  tabela etapa | n | média (IC95) | abandono | temas dos comentários
  limitações: cobertura, taxa de resposta, diferença de perfil
```

## Referências

**Livros**

- Jeff Sauro e James R. Lewis, *Quantifying the User Experience*, capítulos sobre intervalos de confiança, escalas de percepção e métricas padronizadas — (não aberto: citado por conhecimento consolidado; margem de erro e SUS confirmados nas fontes abertas abaixo) — embasa: tratamento estatístico de médias e proporções, pontuação e interpretação do SUS.
- Caroline Jarrett, *Surveys That Work*, processo de survey e erro total de pesquisa — https://www.slideshare.net/cjforms/surveys-that-work-an-introduction-to-using-total-survey-error-in-practice (material do próprio autor; a página da editora retornou acesso negado) — embasa: etapas do processo, componentes do erro total, equilíbrio entre recompensa e esforço, quadro amostral e cálculo de convites.

**Artigos/papers**

- Brooke, J., "SUS: A Quick and Dirty Usability Scale", 1996 — (não aberto: citado por conhecimento consolidado; pontuação e interpretação confirmadas em https://measuringu.com/sus/) — embasa: origem e formato do instrumento.
- Reichheld, F., "The One Number You Need to Grow", Harvard Business Review, 2003 — (não aberto: citado por conhecimento consolidado; discussão crítica confirmada em https://measuringu.com/report-card-for-the-nps/) — embasa: definição de promotores, neutros e detratores e a afirmação original sobre crescimento.

**Blogs**

- MeasuringU, "Measuring Usability with the System Usability Scale (SUS)" — https://measuringu.com/sus/ — embasa: fórmula de pontuação, média ~68, graus percentis, relação fraca com desempenho em tarefa, subescalas, n pequeno.
- MeasuringU, "A Report Card for the Net Promoter Score" — https://measuringu.com/report-card-for-the-nps/ — embasa: confiabilidade, evidência modesta de previsão de crescimento, escala de 11 pontos, limites de uso, nota sobre governança.
- MeasuringU, "To have loyal customers you need satisfied customers…" (esforço do cliente, histórico e comparabilidade de versões) — https://measuringu.com/?p=561 — embasa: versões do item de esforço, evidência independente fraca, aplicabilidade limitada.
- MeasuringU, "Five Steps to Calculate Confidence Intervals" — https://measuringu.com/ci-five-steps/ — embasa: margem de erro para médias e proporções (Wald ajustado).

**Sites/guias de referência**

- Nielsen Norman Group, "When to Use Which User-Experience Research Methods" (Christian Rohrer) — https://www.nngroup.com/articles/which-ux-research-methods/ — embasa: atitudinal versus comportamental, quantitativo versus qualitativo, limites do autorrelato, combinação de métodos.
