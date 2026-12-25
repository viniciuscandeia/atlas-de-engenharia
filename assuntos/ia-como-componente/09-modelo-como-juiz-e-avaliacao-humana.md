---
assunto: ia-como-componente
topico: modelo-como-juiz-e-avaliacao-humana
resumo: "Como avaliar saídas abertas com um modelo como juiz e com anotação humana: rubricas binárias, comparação par a par, vieses, calibração contra rótulos humanos, concordância, amostragem e custo."
quando_ler: "ao avaliar saídas sem resposta única (texto livre, resumos, conversas, agentes), ao decidir usar um modelo como avaliador, ao desenhar rubricas ou protocolo de anotação, ou ao definir quanta revisão humana manter."
relacionados: [ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/10-avaliacao-online-e-feedback-em-producao, ia-como-componente/17-supervisao-humana-e-controle-de-autonomia, ia-como-componente/02-nao-determinismo-e-modos-de-falha-de-modelos, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/19-guardrails-de-entrada-e-saida, ia-como-componente/21-custo-por-token-e-economia-de-inferencia, testes-e-qualidade]
---
# Modelo como juiz e avaliação humana

## Conceitos

**Saída aberta.** Saída para a qual não existe resposta única: resumo, resposta de conversa, redação, plano de agente. Comparação exata com um gabarito não funciona. É preciso um julgador que aplique critérios.

**Juiz (modelo como avaliador).** Um modelo recebe a entrada, a saída a avaliar, um critério e, às vezes, uma referência, e devolve um veredito. É um **instrumento de medição**, não uma fonte de verdade. Como todo instrumento, precisa ser calibrado contra um padrão: rótulos de humanos qualificados.

**Modos de julgamento.**

- **Direto (pontual):** o juiz avalia uma saída contra um critério e devolve binário (aprovado/reprovado) ou nota em escala. Serve para critérios objetivos: fidelidade à fonte, presença de conteúdo proibido, formato, completude.
- **Par a par:** o juiz escolhe a melhor entre duas saídas (ou empate). Serve para critérios subjetivos (tom, persuasão, utilidade percebida) e para comparar duas versões do sistema. Não exige escala absoluta.
- **Com referência:** o juiz compara a saída com uma resposta de referência ou com fatos conhecidos. Reduz arbitrariedade, mas só existe onde há referência.
- **Painel:** vários juízes (de preferência modelos diferentes e menores) votam e o resultado é agregado. Costuma custar menos que um único juiz grande e reduz o viés de um modelo específico.

**Rubrica.** Lista de critérios com definição operacional de cada nível de resposta e exemplos de fronteira. Boa rubrica faz dois humanos treinados chegarem ao mesmo veredito sem conversar.

**Rótulo de ouro (referência humana).** Conjunto de itens julgados por humanos qualificados, com concordância mensurada. É o padrão contra o qual juiz e sistema são calibrados.

**Concordância.** Medida de quanto avaliadores (humanos ou automáticos) dão o mesmo veredito:

- *Concordância percentual:* simples, mas não desconta o acaso e engana quando uma classe é rara.
- *Kappa de Cohen* (2 avaliadores), *kappa de Fleiss* (N avaliadores fixos), *alfa de Krippendorff* (N avaliadores, dados faltantes, níveis nominal/ordinal/intervalar): descontam a concordância esperada por acaso. Dependem da prevalência da classe.
- *Correlações de postos e correlação intraclasse:* para escalas ordenadas. Tendem a parecer mais altas que o kappa.
- *Sensibilidade e especificidade do juiz contra o rótulo humano:* para juízes binários, com a convenção deste tópico, **positivo = reprovado**. Sensibilidade (taxa de verdadeiros positivos, TPR) é a fração das falhas humanas que o juiz reprova; especificidade (taxa de verdadeiros negativos, TNR) é a fração dos aprovados humanos que o juiz aprova. Declare a convenção: invertida, mede a taxa errada.

**Vieses conhecidos de juízes automáticos.**

- *Posição:* preferência por uma posição (em geral a primeira) em comparações par a par, independente da qualidade.
- *Verbosidade:* preferência por respostas mais longas.
- *Autopreferência:* favorecimento de saídas geradas por modelo da mesma família ou com estilo parecido; juízes também tendem a favorecer texto gerado por modelos.
- *Leniência e compressão de escala:* notas altas demais, pouca variância, concentração em valores intermediários.
- *Estilo e formatação:* favorecimento de listas, exemplos e tom confiante.
- *Limites de raciocínio:* erro em matemática, lógica e checagem factual quando o juiz não tem referência nem ferramenta.
- *Sensibilidade ao prompt:* mudança pequena de redação do critério muda o resultado.

**Deriva de critério.** Critérios não nascem prontos: ao ler saídas reais, o avaliador descobre critérios novos e muda os antigos. Rubrica estática escrita antes de olhar os dados envelhece mal. O processo de avaliação é iterativo.

**Por que existe.** Humanos não escalam: lento, caro, inconsistente entre pessoas e ao longo do tempo. Juízes automáticos escalam, mas herdam vieses. A técnica combina os dois: humanos definem e calibram o padrão, o juiz aplica em volume, humanos auditam por amostragem.

Fronteiras: conjuntos de avaliação, métricas básicas e execução de evals ficam em [08-avaliacao-de-sistemas-de-ia](./08-avaliacao-de-sistemas-de-ia.md). Aprovação humana de ações em tempo de execução fica em [17-supervisao-humana-e-controle-de-autonomia](./17-supervisao-humana-e-controle-de-autonomia.md). Revisão de código fica em [testes-e-qualidade](../testes-e-qualidade/).

## Regras

1. **DEVE** tratar o juiz como instrumento a validar: nenhum juiz entra em decisão (gate de release, regressão, ranking) sem ter sido medido contra rótulos humanos em amostra própria do domínio. Porque: concordância em benchmark público não transfere para o seu critério, seus dados e seu prompt.
2. **DEVE** definir o padrão humano antes do juiz: um especialista de domínio (ou grupo pequeno com concordância medida) cujo julgamento define o que é aceitável. Porque: sem padrão, "alinhamento" não tem referência.
3. **DEVE** usar veredito binário por critério (aprovado/reprovado) sempre que o critério permitir, acompanhado de justificativa escrita. Porque: escalas de 1 a 5 produzem discordância entre humanos, notas comprimidas e métricas difíceis de interpretar; binário permite precisão, recall e kappa diretos.
4. **DEVE** avaliar um critério por vez, em juízes ou itens de rubrica separados. Porque: critérios misturados geram veredito ambíguo e impedem localizar a falha.
5. **DEVE** mitigar viés de posição em comparação par a par: julgar cada par nas duas ordens e tratar divergência entre as ordens como empate (ou descartar), ou randomizar a ordem e medir a taxa de inconsistência. Porque: o viés pode ser dominante em alguns modelos e invalida a comparação.
6. **DEVE** reportar métricas de concordância corrigidas por acaso (kappa ou alfa) e as taxas de verdadeiro positivo e verdadeiro negativo, com intervalo de confiança, e não só percentual de concordância. Porque: com falhas raras, um juiz que aprova tudo tem concordância alta e é inútil.
7. **DEVE** dividir os itens rotulados em treino/desenvolvimento (exemplos do prompt e iteração) e teste (congelado), e congelar o prompt do juiz antes de medir no teste. Porque: ajustar o juiz no mesmo conjunto em que é medido superestima a concordância.
8. **DEVE** versionar juiz (modelo, prompt, rubrica, parâmetros) junto com o conjunto de rótulos e recalibrar a cada mudança de qualquer um deles. Porque: trocar o modelo do juiz muda a régua e quebra a comparação histórica (ver [07-versionamento-de-prompts-e-modelos](./07-versionamento-de-prompts-e-modelos.md)).
9. **DEVE** usar juiz de família ou instância diferente da do sistema avaliado quando possível, ou medir explicitamente o viés de autopreferência. Porque: juízes favorecem saídas de si mesmos e de estilo semelhante.
10. **DEVE** manter revisão humana contínua por amostragem depois de automatizar, com meta de concordância e gatilho de recalibração. Porque: o juiz deriva (mudança de modelo, de distribuição de entradas, de critério) sem aviso.
11. **DEVE** documentar a rubrica com definição operacional, exemplos positivos, negativos e de fronteira, e regra para casos ambíguos. Porque: rubrica vaga produz discordância que parece ruído de modelo e é falha de especificação.
12. **DEVE** medir a concordância entre humanos antes de usá-los como padrão e investigar critérios com concordância baixa. Porque: o juiz nunca será mais consistente que o padrão; discordância humana indica critério mal definido, não erro do anotador.
13. **DEVERIA** pedir justificativa (raciocínio curto) antes do veredito, e fixar o formato da resposta do juiz em esquema validável. Porque: melhora o alinhamento e permite auditar; formato livre quebra o processamento (ver [04-saidas-estruturadas-e-validacao-de-respostas](./04-saidas-estruturadas-e-validacao-de-respostas.md)).
14. **DEVERIA** usar critério verificável por código (regex, esquema, consulta, execução) em vez de juiz sempre que o critério for objetivo. Porque: código é determinístico, barato e dispensa calibração.
15. **DEVERIA** usar par a par para critérios subjetivos e comparação de versões, e pontual para critérios objetivos (fidelidade, segurança, formato). Porque: o par a par aproxima melhor a preferência humana em tom e persuasão, mas não é superior em consistência factual.
16. **DEVERIA** controlar o efeito de tamanho da resposta (comparar com limite de tamanho, normalizar ou ajustar estatisticamente a taxa de vitória por comprimento) e testar o juiz com versões perturbadas de uma mesma resposta (mais longa, reordenada, com outro estilo). Porque: expõe verbosidade e estilo como viés mensurável.
17. **DEVERIA** fazer análise de erros dos desacordos juiz×humano e alimentar a rubrica e os exemplos. Porque: o desacordo é o sinal mais útil para refinar o critério e descobrir critérios novos.
18. **DEVERIA** usar juiz pequeno ajustado ou classificador dedicado quando o volume ou a latência de produção tornar inviável o juiz grande com raciocínio. Porque: custo e latência de juiz grande escalam com o tráfego (ver [21-custo-por-token-e-economia-de-inferencia](./21-custo-por-token-e-economia-de-inferencia.md)).
19. **EVITAR** juiz com nota de escala larga como métrica única de release. Porque: pequenas diferenças de média não têm significância e a escala não é intervalar.
20. **EVITAR** usar o mesmo exemplo na rubrica do juiz e no conjunto de teste da calibração. Porque: vazamento infla a concordância.
21. **EVITAR** inferir qualidade de um juiz por correlação com outro juiz automático. Porque: vieses compartilhados parecem concordância.
22. **EVITAR** juiz em domínio de alto risco (saúde, jurídico, financeiro, segurança) como única barreira. Porque: erros raros e graves são justamente os que o juiz deixa passar.
23. **DEVERIA** corrigir a taxa de falha medida pelo juiz antes de reportar meta ou comparar versões: taxa real ≈ (taxa observada + especificidade − 1) ÷ (sensibilidade + especificidade − 1), com a incerteza das duas propagada ao intervalo. Se a soma das duas fica perto de 1, o juiz não informa nada. Porque: com sensibilidade 0,80 e especificidade 0,95, falha real de 10% aparece como 12,5% e falha zero aparece como 5%. Vale só enquanto sensibilidade e especificidade medidas valem para a população atual.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O critério é objetivo e verificável por regra, esquema ou execução | Use verificação por código | Considere juiz |
| O critério exige julgamento (relevância, tom, fidelidade a fonte longa) | Use juiz com rubrica binária e justificativa | Use humano direto |
| O critério é subjetivo e o objetivo é comparar duas versões | Use par a par com troca de ordem | Use pontual com binário |
| Existe resposta de referência confiável | Use juiz com referência | Use juiz sem referência e rubrica explícita |
| Há poucas falhas e o juiz aprova quase tudo | Meça TPR/TNR e kappa; amplie o conjunto com casos de falha | Concordância percentual basta apenas se as classes forem equilibradas |
| Kappa juiz×humano é baixo | Refine rubrica, exemplos e critério; separe critérios; revise rótulos | Se humanos também discordam, corrija a definição do critério antes de culpar o juiz |
| Kappa juiz×humano é comparável ao kappa humano×humano | Automatize com auditoria por amostragem | Mantenha humano na decisão |
| Juiz e sistema são da mesma família de modelos | Troque a família do juiz ou meça autopreferência | Aceite com ressalva registrada |
| Volume de produção alto e latência restrita | Juiz pequeno ajustado ou classificador, calibrado contra o juiz grande e humanos | Juiz grande em lote offline |
| Critérios ainda desconhecidos (sistema novo) | Anote 30 a 100 itens à mão com humanos, descubra os critérios, só então automatize | Rubrica prévia aceita se o domínio for maduro |
| A decisão de release depende do veredito | Exija intervalo de confiança e amostra de teste suficiente | Trate o resultado como indício, não como gate |
| Muitos anotadores, itens faltantes ou escalas ordinais | Alfa de Krippendorff ou correlação intraclasse | Kappa de Cohen/Fleiss para binário e poucos anotadores |
| Alto risco ou irreversível | Humano na decisão; juiz só prioriza a fila | Juiz decide com auditoria |

> Nota (posição minoritária): a literatura inicial relatou concordância de juízes fortes com humanos acima de 80% e comparável à concordância entre humanos; estudos posteriores com outros critérios e outros prompts encontraram alinhamento apenas mediano e forte dependência do modelo de prompt. A posição adotada aqui é a dominante na prática: o resultado não é transferível e deve ser medido caso a caso. Há também trabalhos que sugerem que verbosidade e autopreferência seriam, em parte, manifestações do viés de posição; a regra de mitigar posição primeiro continua válida, mas os vieses devem ser medidos separadamente.

> Nota (posição minoritária): parte dos praticantes defende escalas ordinais curtas com descritores precisos em vez de binário. A posição dominante é preferir binário por critério e decompor critérios complexos em vários binários.

## Checklist

**Ao planejar**

- [ ] Cada critério foi classificado como verificável por código, julgamento objetivo ou julgamento subjetivo.
- [ ] Há especialista de domínio identificado como padrão humano, com tempo reservado.
- [ ] Os itens a anotar cobrem dimensões do produto (funcionalidade, cenário, tipo de usuário) e incluem dados reais, não só sintéticos.
- [ ] A amostra mínima foi estimada: ordem de 30 itens para descobrir critérios e de 100 por modo de falha para validar o juiz, com cerca de 50 da classe rara no teste. Com 10 falhas no teste e 9 acertos, a sensibilidade fica entre 0,60 e 0,98 (Wilson, 95%).
- [ ] Conjuntos de desenvolvimento e teste estão separados e o de teste ficará congelado.
- [ ] Protocolo de anotação definido: rubrica, treinamento, dupla anotação em fração dos itens, resolução de conflitos.
- [ ] Meta de concordância (humano×humano e juiz×humano) e de TPR/TNR fixada antes de medir.
- [ ] Orçamento de avaliação estimado: custo por julgamento do juiz, horas humanas, frequência de recalibração.
- [ ] Política de amostragem para revisão humana contínua definida, com gatilhos de ampliação.
- [ ] Mitigações de viés escolhidas: troca de ordem, família de juiz diferente, controle de comprimento.

**Ao revisar**

- [ ] O juiz foi medido em dados rotulados por humanos do próprio domínio, com kappa ou alfa, TPR, TNR e intervalo de confiança.
- [ ] A concordância entre os humanos foi medida e é aceitável.
- [ ] O prompt foi congelado antes da medição no teste; exemplos do prompt não estão no teste.
- [ ] Viés de posição, verbosidade e autopreferência foram testados com perturbações controladas.
- [ ] Cada critério tem juiz ou item de rubrica próprio, com definição operacional e exemplos de fronteira.
- [ ] A saída do juiz é validada por esquema e há tratamento de resposta inválida.
- [ ] Juiz, rubrica e conjunto de rótulos estão versionados juntos; mudança de modelo dispara recalibração.
- [ ] Existe revisão humana periódica por amostragem, com registro de discordâncias e análise de causa.
- [ ] A rubrica foi atualizada após cada rodada de análise de erros (deriva de critério tratada).
- [ ] Decisões de alto risco não dependem só do juiz.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Nota de 1 a 5 como única métrica, média sobe e desce sem significado | Decompor em critérios binários; reportar taxas de aprovação com intervalo de confiança |
| "Concordância de 90%" reportada, mas 95% dos itens são aprovados | Reportar kappa e TPR/TNR; ampliar o conjunto com casos de falha |
| Juiz nunca foi comparado com humanos ("o modelo grande sabe avaliar") | Rotular amostra com especialista e medir concordância antes de usar |
| Juiz escolhe a mesma posição na maioria dos pares | Julgar nas duas ordens; divergência vira empate; medir taxa de inconsistência |
| Versão mais longa do sistema ganha sempre, sem ganho percebido pelo usuário | Controlar tamanho; testar com versões perturbadas; critério explícito de concisão |
| Juiz da mesma família do sistema avaliado favorece o próprio sistema | Juiz de outra família, painel diversificado ou medição de autopreferência |
| Rubrica de uma frase ("a resposta é boa?") | Definição operacional, exemplos e fronteiras; um critério por item |
| Prompt do juiz ajustado até a concordância subir, medida no mesmo conjunto | Separar dev/teste; congelar antes do teste |
| Troca de modelo do juiz e série histórica mantida | Recalibrar e marcar quebra de série; reavaliar baseline com o novo juiz |
| Anotadores humanos discordam muito e o desacordo é atribuído a "ruído" | Medir concordância; revisar a definição do critério; treinar e reconciliar casos de fronteira |
| Nenhum humano revê saídas depois da automação | Amostragem contínua com meta de concordância e gatilho de recalibração |
| Juiz único decide aprovação em domínio de alto risco | Humano na decisão; juiz apenas prioriza a fila |
| Rubrica fixa escrita antes de ver qualquer saída e nunca revisada | Anotar primeiro uma amostra real, derivar critérios, iterar |
| Juiz grande com raciocínio roda em 100% do tráfego e o custo domina | Juiz menor calibrado, amostragem, avaliação em lote |
| Juiz devolve texto livre e o pipeline quebra em parsing | Esquema de saída validável e tratamento de falha |

## Exemplo agnóstico

Fluxo de calibração e uso de um juiz binário, em pseudocódigo.

```text
# 1. Descobrir critérios com humanos (deriva de critério esperada)
amostra   = amostrar(saidas_reais, estratificar_por=[cenario, tipo_usuario], n=100)
rotulos_h = especialista.rotular(amostra, formato={veredito: aprovado|reprovado, critica: texto})
criterios = agrupar_criticas(rotulos_h)          # ex.: "inventa fato", "ignora restrição", "tom inadequado"

# 2. Definir rubrica por critério
rubrica["inventa_fato"] = {
  definicao:  "Afirma fato ausente da fonte fornecida.",
  reprovar_se: ["número ou nome não presente na fonte", "causa inventada"],
  aprovar_se:  ["paráfrase fiel", "recusa por falta de informação"],
  fronteira:   ["inferência trivial da fonte: aprovar", "inferência especulativa: reprovar"]
}

# 3. Separar dados e construir juiz
rotulos_h     += especialista.rotular(amostrar_suspeitas_de_falha(saidas_reais))
                 # até ~50 reprovadas no teste; guardar a probabilidade de seleção de cada item
(dev, teste)   = dividir(rotulos_h, teste=0.5, estratificar_por=veredito)
juiz           = prompt(rubrica["inventa_fato"], exemplos=selecionar(dev, k=8), saida=ESQUEMA_VEREDITO)

# 4. Medir contra humanos no dev, iterar, congelar, medir no teste
# positivo = reprovado
repetir no maximo MAX_RODADAS, parando quando satisfatorio no dev:
    preds = [juiz(x.entrada, x.saida) para x em dev]
    mostrar(kappa(preds, dev.veredito), sensibilidade(preds, dev), especificidade(preds, dev))
    ajustar(rubrica, exemplos)             # a partir dos desacordos
se nao satisfatorio: manter humano na decisão e rever o critério; parar
congelar(juiz)                              # versão = hash(modelo, prompt, rubrica, parametros)
preds_t = [juiz(x.entrada, x.saida) para x em teste]
relatorio = {kappa, sensibilidade, especificidade, intervalos, n=len(teste), humano_x_humano=kappa_humanos}
exigir(limite_inferior(sensibilidade) >= META_S e limite_inferior(especificidade) >= META_E)
                 # métricas globais (kappa, taxa de falha) reponderadas pela probabilidade de seleção
# reprovou no teste: novo ciclo exige teste novo, não outra medição no mesmo

# taxa de falha do sistema a partir do juiz (regra 23)
taxa_real     = (taxa_observada + especificidade - 1) / (sensibilidade + especificidade - 1)
taxa_real     = limitar(taxa_real, 0, 1); intervalo por reamostragem do lote e do teste

# 5. Comparação par a par com mitigação de posição
funcao comparar(a, b, entrada):
    r1 = juiz_par(entrada, A=a, B=b)        # devolve A | B | empate
    r2 = juiz_par(entrada, A=b, B=a)
    se r1 == inverter(r2): retornar r1      # consistente
    senão: retornar empate                  # inconsistente conta como empate e é registrado
taxa_inconsistencia = fracao(pares, r1 != inverter(r2))   # alerta se alta

# 6. Operação contínua
cada lote de producao:
    resultados = juiz(lote)
    amostra_h  = amostrar(lote, aleatoria=taxa_base)
                 + amostrar(lote, perto_da_fronteira=taxa_incerteza)
                 + amostrar(lote, veredito=reprovado, taxa=taxa_falhas)
    humano.rotular(amostra_h)
    se kappa_movel(juiz, humano) < LIMITE ou mudou(modelo_do_sistema | juiz | distribuicao):
        recalibrar()
```

Protocolo de anotação humana, em esquema neutro:

```text
item_anotacao { id, entrada, saida, criterio_id, rubrica_versao }
rotulo        { item_id, anotador_id, veredito, critica, tempo_gasto, confianca }

processo:
  1. treinar anotadores com 10-20 itens comentados (exemplos e fronteiras)
  2. anotação dupla em 20-30% dos itens; medir kappa/alfa por critério
  3. critério com concordância abaixo da meta -> reescrever a rubrica, não "corrigir" o anotador
  4. conflitos -> terceira pessoa ou reunião de conciliação; registrar regra nova na rubrica
  5. reaplicar itens antigos de controle ao longo do tempo para detectar deriva do anotador
  6. ocultar do anotador o veredito do juiz e a origem da saída (versão A/B), para evitar ancoragem
```

Regra de dimensionamento da revisão humana contínua:

```text
n_revisao_por_ciclo = max(n_minimo_estatistico, taxa_base * volume)
n_minimo_estatistico: o suficiente para estimar o kappa juiz×humano com intervalo de confiança
                      estreito o bastante para detectar a queda que importa (definida antes)
ampliar a amostra (e reduzir o período) quando:
   mudou o modelo avaliado ou o juiz, mudou o tipo de entrada, o kappa móvel caiu,
   ou o critério cobre risco alto
reduzir a taxa gradualmente quando o kappa se mantém estável por vários ciclos,
   sem chegar a zero
```

## Referências

**Livros**

- Chip Huyen, *AI Engineering: Building Applications with Foundation Models*, cap. 3 (Evaluation Methodology; modelo de IA como juiz) e cap. 4 (Evaluate AI Systems) — https://www.google.com/books/feeds/volumes?q=isbn:9781098166304 (aberta apenas a ficha bibliográfica; texto do livro não aberto: citado por conhecimento consolidado) — embasa: juiz de IA como prática comum, critérios de avaliação, necessidade de calibração contra humanos. Confirmado por fonte aberta da mesma autora em https://huyenchip.com/2024/07/25/genai-platform.html (juízes como parte da camada de guardrails de saída, avaliação em todas as etapas, mistura de amostragem e verificação exaustiva, percepção de qualidade muda com a exposição aos dados).

**Artigos/papers**

- Zheng et al., *Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena* — https://arxiv.org/abs/2306.05685 — embasa: vieses de posição, verbosidade e autoavaliação; concordância de juízes fortes com humanos acima de 80%, comparável à concordância entre humanos; troca de ordem como mitigação.
- Shankar et al., *Who Validates the Validators? Aligning LLM-Assisted Evaluation of LLM Outputs with Human Preferences* — https://arxiv.org/abs/2404.12272 — embasa: deriva de critério, avaliação de saídas ajuda a definir critérios, validação de avaliadores contra notas humanas em subconjunto.
- Liu et al., *G-Eval: NLG Evaluation using GPT-4 with Better Human Alignment* — https://arxiv.org/abs/2303.16634 — embasa: avaliação com raciocínio e preenchimento de formulário; métricas baseadas em referência correlacionam mal com humanos; juízes podem favorecer texto gerado por modelos.

**Blogs**

- Hamel Husain, *Creating a LLM-as-a-Judge That Drives Business Results* — https://hamel.dev/blog/posts/llm-judge/ — embasa: especialista de domínio como padrão, julgamentos binários com críticas, divisão treino/dev/teste com prompt congelado, TPR e TNR em vez de só concordância, ordens de grandeza de amostra (≈30 para descobrir, ≈100 por modo de falha, abaixo de ≈60 intervalos amplos), análise de erros, recalibração a cada mudança relevante.
- Hamel Husain e Shreya Shankar, *LLM Evals: Everything You Need to Know* — https://hamel.dev/blog/posts/evals-faq/ — embasa: usar sensibilidade e especificidade do juiz para corrigir a taxa estimada, tamanhos de amostra por classe (consulta em 25 de dezembro de 2026). A fórmula da regra 23 é dedução algébrica da definição das duas taxas.
- Eugene Yan, *Evaluating the Effectiveness of LLM-Evaluators (aka LLM-as-Judge)* — https://eugeneyan.com/writing/llm-evaluators/ — embasa: vieses (posição, verbosidade, autopreferência, leniência), kappa de Cohen versus percentual, par a par versus direto, preferência por saída binária, painel de juízes menores, custo e latência de juízes.

**Sites/guias de referência**

- Wikipedia, *Inter-rater reliability* — https://en.wikipedia.org/wiki/Inter-rater_reliability — embasa: percentual de concordância, kappa de Cohen e de Fleiss, alfa de Krippendorff, correlações e correlação intraclasse, efeito da prevalência, deriva do avaliador.
