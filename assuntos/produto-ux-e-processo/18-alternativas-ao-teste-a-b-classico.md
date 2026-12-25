---
assunto: produto-ux-e-processo
topico: alternativas-ao-teste-a-b-classico
resumo: "Desenhos para quando a randomização por usuário não serve: grupo/região, alternância no tempo, intercalação, bandidos, orçamento dividido e quase-experimentos, com premissas e força de evidência de cada um."
quando_ler: "ao precisar medir o efeito de uma mudança em mercado de dois lados, com efeito de rede, com pouco tráfego, sem grupo de controle ou já lançada para todos"
relacionados: [produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/15-analise-estatistica-de-experimentos, produto-ux-e-processo/16-infraestrutura-de-experimentacao, produto-ux-e-processo/17-validade-e-armadilhas-de-experimentos, produto-ux-e-processo/19-programa-de-experimentacao-governanca-e-etica]
---
# Alternativas ao teste A/B clássico

## Conceitos

**Teste A/B clássico** atribui cada unidade (usuário) independentemente ao acaso e compara médias. Ele só é não viesado se vale a premissa de não interferência (o resultado de uma unidade não depende do tratamento de outras) e se há tráfego suficiente. Fundamentos em [14](./14-fundamentos-de-experimentacao-e-testes-a-b.md), análise em [15](./15-analise-estatistica-de-experimentos.md), armadilhas de validade em [17](./17-validade-e-armadilhas-de-experimentos.md). Este tópico cobre o que fazer quando a randomização por usuário é impossível, enviesada ou cara.

**Quatro motivos para sair do A/B por usuário**

1. **Interferência.** Tratados e controles competem pelo mesmo recurso (oferta, estoque, motoristas, orçamento) ou se influenciam (rede social). A diferença de médias deixa de estimar o efeito de lançar para todos.
2. **Unidade natural é maior que o usuário.** Preço, algoritmo de despacho, campanha de mídia, política de uma cidade: só existe uma versão por mercado.
3. **Sensibilidade insuficiente.** Pouco tráfego ou métrica ruidosa (ordenação de resultados de busca).
4. **Não há grupo de controle.** A mudança já foi lançada para todos, ou a randomização é antiética/inviável.

**Estimando o contrafactual.** Todo desenho abaixo é uma forma diferente de construir "o que teria acontecido sem a mudança". A força da evidência cai à medida que o contrafactual passa de **construído por sorteio** (randomização) para **construído por modelo** (quase-experimento). Escada de força, da maior para a menor:

| Nível | Desenho | O que sustenta o contrafactual |
|---|---|---|
| 1 | Randomização por grupo, alternância no tempo, orçamento dividido, intercalação | Sorteio; premissas fracas e checáveis |
| 2 | Bandido (alocação adaptativa) | Sorteio com probabilidades variáveis; foco em decidir, não em medir |
| 3 | Descontinuidade de regressão | Atribuição por regra com corte; continuidade local |
| 4 | Diferença em diferenças, controle sintético | Tendências paralelas ou combinação de doadores; não testável diretamente |
| 5 | Série temporal interrompida, impacto causal bayesiano | Extrapolação do passado, covariáveis não afetadas |
| 6 | Antes e depois simples | Nada; não use para decidir |

**Efeito medido varia por desenho.** Randomização em apenas um lado de um mercado mede um efeito "parcial" (tratados contra controles competindo); alternância no tempo e randomização por região medem mais perto do efeito total de lançar a todos, ao custo de poucas unidades e potência baixa.

## Regras

1. **DEVE** declarar antes de rodar qual premissa de identificação sustenta o desenho e como será checada. Porque: sem premissa explícita, o resultado vira opinião com intervalo de confiança.
2. **DEVE** preferir desenho randomizado a quase-experimento sempre que alguma forma de randomização, mesmo grossa (região, tempo, orçamento), for viável. Porque: sorteio elimina viés de seleção que modelo nenhum remove por completo.
3. **DEVE** testar interferência antes de confiar em A/B por usuário em mercado de dois lados ou rede: comparar o estimado por randomização por usuário com um desenho que a contenha (grupo, tempo, orçamento) ao menos uma vez. Porque: em mercados, o viés por interferência pode ser tão grande quanto o próprio efeito.
4. **DEVE**, em randomização por grupo, analisar no nível do grupo (ou com erros-padrão robustos por grupo) e dimensionar a potência pelo número de grupos, não de usuários. Porque: observações dentro do grupo são correlacionadas; tratar usuários como independentes subestima o erro.
5. **DEVE**, em alternância no tempo, escolher o tamanho do bloco a partir de uma estimativa do tempo de persistência do efeito (carryover) e descartar ou modelar um período de transição. Porque: o efeito de um bloco vaza para o seguinte; blocos curtos demais enviesam, longos demais perdem potência.
6. **DEVE**, em alternância no tempo, randomizar os horários de início e fim dos blocos e cobrir ciclos (hora do dia, dia da semana). Porque: horários fixos confundem tratamento com sazonalidade e com intervenções simultâneas.
7. **DEVE**, em diferença em diferenças, exibir a série de pré-período por grupo (estudo de eventos) e rodar teste de falseamento (grupo não afetado, métrica não afetada). Porque: a premissa de tendências paralelas é contrafactual e não é testável diretamente; os checks só enfraquecem explicações alternativas.
8. **DEVE** em controle sintético ou impacto causal bayesiano: restringir pesos (não negativos, soma 1), excluir doadores potencialmente afetados pela mudança e validar com placebos (aplicar o método a cada doador) e com janela de pré-período reservada. Porque: pesos livres extrapolam e sobreajustam; doador contaminado anula o contrafactual.
9. **DEVE**, em descontinuidade de regressão, checar manipulação da variável de corte (teste de densidade) e sensibilidade à largura de banda. Porque: se as unidades escolhem o lado do corte, a comparação local quebra.
10. **DEVERIA** usar intercalação para comparar ordenações/buscas/recomendações, com A/B por usuário só para confirmar o impacto em métricas de negócio. Porque: intercalação tem sensibilidade muito maior por mensurar preferência dentro do mesmo usuário.
11. **DEVERIA** usar bandido quando o objetivo é minimizar perda (regret) durante a coleta, os braços são muitos ou de vida curta e a recompensa chega rápido. Porque: ele desloca tráfego para o melhor braço sem esperar o fim do teste.
12. **DEVERIA** registrar probabilidade de atribuição (propensão) de cada decisão de bandido ou desenho adaptativo. Porque: sem ela não há avaliação offline nem estimativa não viesada depois.
13. **EVITAR** bandido quando o objetivo é estimar o tamanho do efeito com inferência confiável, quando a recompensa é atrasada ou o ambiente é não estacionário sem tratamento explícito. Porque: alocação adaptativa enviesa estimativas simples e otimiza o curto prazo.
14. **EVITAR** antes e depois sem controle e comparação com "mesmo período do ano passado" como evidência causal. Porque: tendência, sazonalidade e eventos externos aparecem como efeito.
15. **EVITAR** usar unidades já tratadas como controle em diferença em diferenças com adoção escalonada, a menos que o estimador trate isso. Porque: o controle já tratado carrega o efeito que varia no tempo e enviesa a estimativa.
16. **DEVERIA** relatar a força da evidência junto do número: desenho, premissa principal, checks feitos e resultado deles. Porque: o leitor da decisão precisa calibrar a confiança.

## Decisões

### Escolha do desenho

| Se | Faça | Senão |
|---|---|---|
| Unidades independentes, tráfego suficiente, sem competição por recurso | A/B por usuário ([14](./14-fundamentos-de-experimentacao-e-testes-a-b.md)) | Linhas abaixo |
| Mercado de dois lados com oferta e demanda compartilhadas; mudança afeta preço, alocação ou orçamento | Orçamento dividido (se há orçamento), randomização por região/aglomerado ou alternância no tempo | Randomização por um lado só: o lado escasso (ver a tabela de mercados abaixo) |
| Efeito de rede social (amigos influenciam) | Randomização por aglomerados do grafo | Randomização por usuário com estimativa de viés via desenho cruzado |
| Intervenção global ou por mercado único (despacho, preço de cidade) e o efeito se dissipa em minutos ou horas | Alternância no tempo (switchback) | Randomização por região, se há muitas regiões |
| Efeito dura dias ou semanas (hábito, aprendizado, expectativa) | Randomização por região ou grupo | Quase-experimento (DiD, controle sintético) |
| Comparar ordenações, buscas ou recomendações com pouco tráfego | Intercalação | A/B por usuário com métrica mais sensível |
| Muitas variantes de vida curta (manchetes, anúncios) e recompensa rápida | Bandido (contextual se há contexto útil) | A/B com alocação fixa |
| Precisa do efeito com intervalo confiável e decisão única | A/B de alocação fixa | Bandido só como etapa de triagem |
| Mudança já lançada para todos, mas existe grupo ou região que não recebeu (ou recebeu depois) | Diferença em diferenças / estudo de eventos | Controle sintético |
| Poucas unidades tratadas (uma cidade, um produto), muitas não tratadas | Controle sintético | Impacto causal bayesiano com séries de covariáveis |
| Só há uma série agregada e covariáveis não afetadas | Impacto causal bayesiano / série temporal interrompida | Aceitar que o efeito não é identificável |
| Atribuição por regra com corte (nota, limiar, data) | Descontinuidade de regressão | DiD, se o corte vira com o tempo |
| Randomização por grupo é possível mas há poucos grupos | Randomização estratificada/pareada, DiD sobre o desenho randomizado | Combinar com controle sintético |

> Nota (posição minoritária): parte da literatura de engenharia trata o bandido como substituto geral do A/B ("sem esperar o fim do teste"). A posição dominante em experimentação rigorosa é que bandido otimiza decisão, não mede efeito; usar o A/B para medir e o bandido para operação contínua.

### Mercados de dois lados: o que escolher

| Se | Faça | Senão |
|---|---|---|
| Mudança altera como se disputa oferta (ranking, preço, desconto) | Randomizar o lado escasso: compradores quando a demanda limita o mercado (sobra oferta), oferta (anúncios, vendedores, motoristas) quando ela limita. Unidades do lado abundante, se randomizadas, disputam entre si o lado escasso, e essa disputa enviesa o efeito. Confirmar o regime com dados de ocupação; no meio-termo os dois desenhos são enviesados | Aglomerados de mercado (cidade, categoria) |
| Há orçamento finito de comprador (anúncios, cupons) | Dividir o orçamento entre variantes simultaneamente | Alternância no tempo |
| Mercados geográficos independentes e numerosos | Randomização por região | Alternância no tempo por região (região × tempo) |
| Poucos mercados | Alternância no tempo em cada mercado (replicando) | DiD ou controle sintético sobre o rollout |
| Aglomerados de baixa qualidade (muita sobreposição entre aglomerados) | Não confiar na randomização por aglomerado; medir ganho de viés com ao menos um teste comparativo | Alternância no tempo |

### Bandido ou A/B de alocação fixa

| Se | Faça | Senão |
|---|---|---|
| Objetivo: minimizar custo de oportunidade durante a coleta | Bandido (amostragem de Thompson ou limite superior de confiança) | A/B |
| Objetivo: estimar efeito com precisão e intervalo | A/B fixo (ou sequencial com regras de parada válidas) | Bandido com amostra reservada para inferência |
| Contexto disponível (usuário, item) que muda qual braço é melhor | Bandido contextual | Bandido simples por segmento |
| Recompensa com atraso longo ou métrica de longo prazo | A/B fixo | Bandido com recompensa substituta validada |
| Efeito muda com o tempo (novidade, sazonalidade) | Bandido com descarte/decaimento de dados antigos, ou A/B com repetição | A/B |
| Poucas variantes e decisão duradoura | A/B | Bandido |

**O que se perde com bandido.** (1) Estimativas por braço ficam enviesadas e com incerteza difícil de reportar, pois a amostra é adaptativa e o braço pior recebe pouco tráfego; (2) não há grupo de controle estável para comparar métricas secundárias ou de longo prazo; (3) a otimização acompanha a métrica de recompensa de curto prazo e pode canibalizar métricas ignoradas; (4) o sistema fica acoplado à infraestrutura de decisão em tempo real; (5) tende a sofrer com não estacionariedade e viés de seleção quando um braço rouba tráfego de outro. O que se ganha: menos tráfego desperdiçado em braços ruins e nenhuma decisão manual de fim de teste.

### Avaliar mudança lançada para todos

| Se | Faça | Senão |
|---|---|---|
| Rollout em fases: partes expostas antes de outras | Tratar as partes ainda não expostas como controle (DiD, estudo de eventos com estimador para adoção escalonada) | Passo seguinte |
| Região ou segmento ficou de fora por motivo não ligado ao resultado | DiD ou controle sintético com essa região como doadora | Passo seguinte |
| Não há grupo sem mudança, mas há longa série pré e covariáveis independentes da mudança | Impacto causal bayesiano / série temporal interrompida | Passo seguinte |
| Nada acima | Reverter para uma fração (holdout) e medir com A/B; se impossível, reportar como "associação", não como efeito causal | |

### Comparar ordenações com pouco tráfego

| Se | Faça | Senão |
|---|---|---|
| Dois ou mais ordenadores, métrica de preferência por clique/ação | Intercalação por equipes alternadas (team-draft) | Intercalação balanceada, se há restrição de implementação |
| Muitos candidatos | Intercalação como filtro, A/B só nos finalistas | Intercalação multi-variante |
| Resultado precisa refletir métrica de negócio (receita, retenção) | Intercalação para triagem + A/B confirmatório | Aceitar a perda de sensibilidade |
| Ordenação personalizada com visão fortemente diferente | Cuidado com viés de posição e cliques fora da lista; validar contra julgamento humano | |

## Desenhos em detalhe

### Randomização por grupo (aglomerado, região)

- Atribui o grupo inteiro ao mesmo braço. A interferência dentro do grupo deixa de contaminar a comparação, desde que o aglomerado capte os canais de interferência.
- Custos: potência cai com o efeito de desenho (1 + (m − 1)·ρ, com m o tamanho médio do grupo e ρ a correlação intra-grupo); com poucos grupos use pareamento ou estratificação por métrica pré-período.
- Viés residual: aglomerados com sobreposição ainda vazam. O ganho depende da qualidade do aglomerado; em mercados, a eficácia varia com a escassez regional entre oferta e demanda.
- Medir antes: verificar balanceamento por pré-período (A/A) e ajustar por covariável pré-período para reduzir variância.

### Alternância no tempo (switchback)

- A mesma unidade (região, plataforma) alterna entre variantes em blocos de tempo. A comparação é entre blocos tratados e blocos de controle da mesma unidade.
- Premissas: efeito de carryover limitado a m blocos anteriores (ordem m conhecida ou estimada); nenhuma tendência não modelada; unidades temporais comparáveis.
- Compromisso: bloco curto → menor variância, mais viés por carryover; bloco longo → menos viés, menos blocos e menos potência.
- Regras de projeto: randomizar blocos (não alternar de forma regular); medir apenas o final de cada bloco ou descartar o início (aquecimento); incluir ao menos um ciclo semanal; analisar com modelos que respeitam aninhamento tempo × região (modelos multinível ou erros por bloco), não um teste t sobre eventos unitários.
- Estimar o tempo de carryover com os próprios dados antes de fixar o desenho; erro de especificação do carryover degrada o desenho, mas o desenho robusto limita o dano.

### Orçamento dividido

- Quando compradores têm orçamento, divide-se o orçamento de cada comprador entre as variantes simultâneas (cada variante recebe a fração do orçamento). Não há carryover nem competição entre variantes pelo mesmo comprador. Sob premissas de orçamento, é não viesado e mais potente que alternância e randomização de um lado.
- Limite: só se aplica a intervenções que operam via orçamento (anúncios, cupons, lances).

### Intercalação (interleaving)

- Em vez de mostrar uma ordenação por usuário, mostra-se uma lista combinada de dois ordenadores a cada usuário; cliques são atribuídos ao ordenador de origem do item, e vence o que recebe mais crédito. Cada usuário é o próprio controle, o que corta a variância entre usuários.
- Sensibilidade bem superior ao A/B por usuário em estudos empíricos (a fonte aberta confirma estimativa de eficiência estatística e variantes; a ordem de grandeza vem de conhecimento consolidado: ordens de magnitude menos tráfego).
- Variantes: balanceada, por equipes alternadas, probabilística; funções de crédito aprendidas aumentam a sensibilidade.
- Limites: mede preferência relativa, não efeito absoluto em métricas de negócio; não serve para mudanças que não são listas (layout); não captura efeitos de interface fora da lista; exige que a lista combinada seja indistinguível para o usuário.

### Bandidos

- Problema: a cada rodada escolher um braço e observar recompensa; objetivo é minimizar regret (perda acumulada contra o melhor braço).
- Famílias: explorar e depois comprometer (ETC), limite superior de confiança (UCB), amostragem de Thompson, ε-guloso; contextual: a escolha usa um vetor de contexto (usuário, item), com modelo de recompensa por contexto (ex.: modelo linear).
- Avaliação offline: com tráfego aleatório registrado (probabilidade de cada braço conhecida), é possível avaliar qualquer política sem rodá-la ao vivo (estimadores com ponderação inversa por propensão).
- Operação: registrar braço, probabilidade, contexto e recompensa; manter piso de exploração; reservar fração de tráfego uniforme para auditoria; atrasos de recompensa exigem tratamento.

### Quase-experimentos

**Diferença em diferenças (DiD).** Compara a mudança do grupo tratado com a mudança do grupo de comparação. Estima o efeito sobre os tratados sob: (i) tendências paralelas contrafactuais, (ii) sem antecipação, (iii) controles não tratados e não afetados. Checks: estudo de eventos (coeficientes de antes ≈ 0), falseamento com grupo ou métrica não afetados, escolha da data-base. Pré-tendências planas sugerem, mas não provam, paralelismo no pós. Adoção escalonada: não usar já tratados como controle.

**Controle sintético.** Poucas unidades tratadas; constrói-se um controle como média ponderada convexa de doadores não tratados, ajustada ao pré-período. Efeito por período = observado − sintético. Inferência por placebo: aplicar a cada doador e comparar a razão pós/pré-erro. Riscos: ajuste quase perfeito com muitos doadores (sobreajuste), doadores contaminados, unidade tratada fora do envoltório convexo.

**Impacto causal por série temporal estrutural bayesiana.** Prevê o contrafactual da série tratada a partir do pré-período e de séries de covariáveis não afetadas; compara com o observado e reporta o efeito acumulado com intervalo. Generaliza DiD ao permitir efeito variável no tempo e a priori. Premissas: covariáveis não afetadas, relação estável entre covariável e resposta, modelo bem especificado.

**Descontinuidade de regressão (RD).** Tratamento determinado por corte em variável contínua. Estimativa local no corte. Nítida (corte determina) ou difusa (corte muda a probabilidade; efeito sobre os que cumprem, estimado como razão de saltos). Premissa: continuidade dos resultados potenciais; sem manipulação do lado. Checks: teste de densidade, sensibilidade à largura de banda, covariáveis sem salto no corte. Generalização limitada ao corte.

**Série temporal interrompida (ITS).** Ajusta tendência antes, mede mudança de nível e inclinação depois. Mais fraco que DiD (sem grupo de controle); adicionar controle (ITS comparativa) fortalece. Ameaças: evento concomitante, mudança de medição, autocorrelação.

## Checklist

**Ao planejar**

- [ ] A questão é causal? Efeito de lançar a todos (total) ou entre tratados e controles (parcial)?
- [ ] A não interferência vale? Se não, qual canal (oferta compartilhada, orçamento, rede, tempo)?
- [ ] Qual unidade de randomização e quantas unidades existem? A potência foi calculada nessa unidade?
- [ ] Em alternância no tempo: tempo de carryover estimado, tamanho do bloco, janela de descarte, ciclos cobertos, horários aleatórios.
- [ ] Em grupo: qualidade do aglomerado, balanceamento pré-período, correlação intra-grupo para a potência.
- [ ] Em intercalação: lista combinada indistinguível; plano de confirmação por métrica de negócio.
- [ ] Em bandido: objetivo é decisão ou medida? Recompensa rápida? Propensões registradas? Piso de exploração? Amostra reservada?
- [ ] Em quase-experimento: premissa principal escrita, checks pré-registrados (pré-tendência, placebo, densidade), critério de exclusão de doadores.
- [ ] Métricas de guarda e de longo prazo definidas fora do braço que a alocação adaptativa otimiza.
- [ ] Nível de evidência esperado informado a quem decide.

**Ao revisar**

- [ ] O desenho ficou fiel ao plano? Houve troca de braço, bloco ou grupo no meio?
- [ ] Erros-padrão no nível certo (grupo, bloco, mercado)?
- [ ] Teste de pré-tendência ou ajuste pré-período apresentado; falseamento rodado.
- [ ] Controle sintético: ajuste do pré-período, pesos e placebos mostrados; resultado estável ao retirar doadores.
- [ ] RD: densidade, largura de banda, covariáveis.
- [ ] Bandido: estimativas por braço não tratadas como A/B; regret e tráfego por braço registrados.
- [ ] Intercalação: concordância com A/B ou julgamento humano em ao menos uma amostra.
- [ ] A conclusão afirma só o que a premissa permite (efeito local, sobre tratados, parcial)?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A/B por comprador em mercado com oferta escassa; o "ganho" some no lançamento | Testar interferência com desenho por aglomerado, tempo ou orçamento; com oferta escassa, randomizar a oferta, não o comprador |
| Alternância a cada poucos minutos sem estimar carryover | Estimar persistência; aumentar bloco; descartar transição |
| Blocos alternados em horário fixo (sempre manhã = tratamento) | Randomizar blocos e cobrir ciclos |
| Teste t sobre pedidos individuais dentro de blocos/regiões | Agregar ao bloco-região ou usar modelo multinível |
| Bandido para "provar" que uma variante tem +2% | Rodar A/B de alocação fixa para estimar; usar bandido para operar |
| Bandido sem registrar probabilidades de escolha | Registrar propensão e manter tráfego de exploração auditável |
| Bandido otimizando clique quando o objetivo é receita ou retenção | Recompensa alinhada à métrica real ou métricas de guarda |
| "Antes e depois" como prova de causa | Adicionar grupo de comparação (DiD) ou controle sintético; sinalizar como associação |
| DiD apresentado sem gráfico de pré-período | Exibir estudo de eventos e falseamento |
| Controle sintético com ajuste perfeito e dezenas de doadores | Restringir pesos, reduzir doadores, validar com placebo e pré-período reservado |
| Doador exposto à mesma mudança por transbordamento | Excluir doadores contaminados; checar sensibilidade |
| RD com corte conhecido e manipulado (a nota é arredondada para passar) | Teste de densidade; usar RD apenas com corte não manipulável |
| Intercalação usada para decidir receita | Intercalação para triagem; confirmação por A/B |
| Efeito de região generalizado para o país sem argumento | Declarar o alvo da inferência; replicar em outras regiões |
| Rollout "gradual" sem registrar quem recebeu quando | Registrar data de exposição por unidade desde o início; viabiliza DiD/eventos depois |

## Exemplo agnóstico

Alternância no tempo por região, com randomização dos blocos e análise por bloco:

```
# Planejamento
carryover_estimado = estimar_persistencia(historico)       # ex.: 20 min
bloco = max(4 * carryover_estimado, minimo_operacional)     # ex.: 90 min
descarte_inicial = carryover_estimado                       # janela de aquecimento

para cada regiao r em regioes:
    # sorteio balanceado por dia da semana e hora
    agenda[r] = sortear_blocos(dias=28, tamanho=bloco,
                               fracao_tratamento=0.5, estratificar_por=(dia_semana, faixa_horaria))

# Execução
funcao variante_em(r, t):
    b = bloco_de(t); return agenda[r][b]

# Análise: unidade = (regiao, bloco), nunca pedido individual
para cada (r, b) em agenda:
    janela = pedidos(r, b) apos descarte_inicial
    y[r, b] = metrica_agregada(janela)

modelo: y[r, b] ~ tratamento[r, b] + efeito_regiao[r] + hora_do_dia[b] + dia_da_semana[b]
erro_padrao: agrupado por regiao (ou por bloco, conforme número de grupos)
inferencia_exata: permutar a agenda de tratamento e recalcular a estatistica

# Checagem de premissa
carryover_efetivo = testar_dependencia(y[r, b] contra tratamento[r, b-1])   # deve ser ~ 0
```

Diferença em diferenças com estudo de eventos para mudança lançada em apenas parte dos mercados:

```
dados: painel (mercado m, periodo t, y[m, t], data_lancamento[m] ou nulo)
controles = {m : data_lancamento[m] nulo ou posterior ao fim da janela}
referencia = periodo imediatamente anterior ao primeiro sinal de anuncio

para k em -12..+12 (k != -1):
    beta[k] = diferenca(y[tratados, t0+k] - y[tratados, t0-1]) menos diferenca(y[controles, ...])
# premissa: beta[k] ~ 0 para k < 0
placebo_1 = aplicar o mesmo estimador a metrica nao afetada
placebo_2 = aplicar o estimador a data de lancamento fictícia no pre-periodo
reportar: beta[k>=0] com IC, grafico de pre-tendencia, resultado dos placebos
```

## Referências

**Livros**

- Tor Lattimore e Csaba Szepesvári, *Bandit Algorithms*, cap. 1 (Introdução: aplicações, A/B testing e anúncios), cap. 33 (identificação de melhor braço) — https://tor-lattimore.com/downloads/book/book.pdf — embasa: bandido como alternativa adaptativa ao A/B, contexto como informação lateral, objetivo de regret contra objetivo de identificação.
- Scott Cunningham, *Causal Inference: The Mixtape*, cap. 9 (Diferença em diferenças) — https://mixtape.scunning.com/09-difference_in_differences — embasa: tendências paralelas, sem antecipação, controles já tratados, estudo de eventos, testes de falseamento.
- Matheus Facure, *Causal Inference for the Brave and True*, caps. 13, 15 e 16 — https://matheusfacure.github.io/python-causality-handbook/15-Synthetic-Control.html e https://matheusfacure.github.io/python-causality-handbook/16-Regression-Discontinuity-Design.html — embasa: pesos convexos, placebo, extrapolação e sobreajuste em controle sintético; RD nítida e difusa, continuidade, manipulação, largura de banda.
- Ron Kohavi, Diane Tang e Ya Xu, *Trustworthy Online Controlled Experiments*, caps. sobre interferência e rede (índice: randomização por aglomerados de rede, efeitos de rede) — https://experimentguide.com/ — (não aberto: citado por conhecimento consolidado; só a página do livro foi lida, sem o conteúdo dos capítulos) — embasa: alternativas por aglomerado e opção observacional; confirmado por fontes abertas de artigos e do blog abaixo.

**Artigos/papers**

- Iavor Bojinov, David Simchi-Levi e Jinglong Zhao, *Design and Analysis of Switchback Experiments* (Management Science, 2023) — https://arxiv.org/abs/2009.00148 — embasa: desenho ótimo por ordem de carryover, inferência por aleatorização, erro de especificação do carryover.
- *Data-Driven Switchback Experiments: Theoretical Tradeoffs and Empirical Bayes Designs* — https://arxiv.org/abs/2406.06768 — embasa: compromisso viés-variância na frequência de alternância; ganho de 33% no erro quadrático em simulação.
- Kay Brodersen et al., *Inferring Causal Impact Using Bayesian Structural Time-Series Models* (Annals of Applied Statistics, 2015) — https://research.google/pubs/inferring-causal-impact-using-bayesian-structural-time-series-models/ — embasa: contrafactual por série temporal estrutural bayesiana, efeito variável no tempo, covariáveis (resumo aberto; premissas inferidas do resumo e de conhecimento consolidado).
- Lihong Li, Wei Chu, John Langford e Robert Schapire, *A Contextual-Bandit Approach to Personalized News Article Recommendation* (WWW 2010) — https://arxiv.org/abs/1003.0146 — embasa: bandido contextual, avaliação offline com tráfego aleatório registrado, ganho em dados escassos.
- Olivier Chapelle, Thorsten Joachims, Filip Radlinski e Yisong Yue, *Large-Scale Validation and Analysis of Interleaved Search Evaluation* (ACM TOIS, 2012) — https://www.microsoft.com/en-us/research/?p=162219 — embasa: intercalação, concordância com julgamentos, eficiência estatística, funções de crédito aprendidas (só o resumo foi aberto; ordem de grandeza da sensibilidade é conhecimento consolidado).
- Ramesh Johari, Hannah Li, Inessa Liskovich e Gabriel Weintraub, *Experimental Design in Two-Sided Platforms: An Analysis of Bias* — https://arxiv.org/abs/2002.05670 — embasa: com demanda muito limitada, randomizar compradores é não viesado e randomizar oferta é viesado; o inverso com oferta muito limitada; vieses relatados tão grandes quanto o efeito.
- *Interference, Bias, and Variance in Two-Sided Marketplace Experimentation: Guidance for Platforms* — https://arxiv.org/abs/2104.12222 — embasa: escolha do lado da randomização conforme oferta e demanda; compromisso viés-variância da proporção de tratamento.
- Artigo sobre o desenho de orçamento dividido (budget-split) em mercados de dois lados (arXiv 2012.08724; título exato não confirmado na página lida) — https://arxiv.org/abs/2012.08724 — embasa: desenho com orçamento dividido não viesado e mais potente que outros desenhos não viesados na literatura.

**Blogs**

- Statsig, *Marketplace challenges in A/B testing and how to address them* — https://statsig.com/blog/marketplace-challenges-in-ab-testing — embasa: contaminação entre grupos, aglomerados, alternância no tempo, lançamento em fases, riscos de bandido.

**Sites/guias de referência**

- Scott Cunningham, *Causal Inference: The Mixtape* (edição online) — https://mixtape.scunning.com/09-difference_in_differences — embasa: DiD (acima).
- Matheus Facure, *Python Causality Handbook* (índice) — https://matheusfacure.github.io/python-causality-handbook/landing-page.html — embasa: mapa de capítulos de experimento, DiD, controle sintético e RD.
- Ron Kohavi et al., site do livro — https://experimentguide.com/ — embasa: existência de material sobre alegações causais refutadas em estudos observacionais.
