---
assunto: "planejamento-e-requisitos"
topico: "priorizacao-de-escopo"
resumo: "Como ordenar e cortar o que construir sob capacidade limitada: técnicas de categorização, pontuação e custo do atraso, ajustes por risco, aprendizado e dependência, e como incluir requisitos não funcionais e trabalho técnico na mesma fila."
quando_ler: "ao decidir a ordem de construção de funcionalidades e requisitos não funcionais, ao cortar escopo para caber em prazo ou capacidade, ou ao escolher e calibrar um modelo de pontuação"
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, planejamento-e-requisitos/16-arquitetura-minima-viavel, planejamento-e-requisitos/17-estimativa, planejamento-e-requisitos/19-roadmap-incremental]
---
# Priorização de escopo e de requisitos

## Conceitos

**Priorizar** é decidir a ordem (e o corte) do que será construído quando a capacidade de entrega é menor que a demanda. Três decisões distintas costumam ser misturadas e DEVEM ser tratadas separadamente:

| Decisão | Pergunta | Saída |
|---|---|---|
| Corte de escopo | O que entra e o que fica de fora deste ciclo? | Conjunto dentro / fora |
| Ordem | Dado o que entra, o que primeiro? | Sequência |
| Classificação dentro de um balde | Entre itens de mesma categoria, qual antes? | Ranking intra-categoria |

Montagem do roadmap fica em [19-roadmap-incremental](./19-roadmap-incremental.md) e estimativa em [17-estimativa](./17-estimativa.md). Técnicas de categorização (MoSCoW, Kano) respondem à primeira e não ordenam dentro das categorias. Técnicas de pontuação e custo do atraso respondem à segunda.

### Mapa de técnicas por tipo de decisão

| Técnica | Natureza | Serve para | Não serve para |
|---|---|---|---|
| **MoSCoW** (must / should / could / won't) | Categorização por essencialidade | Negociar corte de escopo em prazo ou orçamento fixos; alinhar expectativa | Ordenar dentro do balde; sozinha, tende a empurrar tudo para "must" |
| **Modelo Kano** | Categorização por efeito na satisfação (básico, desempenho, encantador, indiferente, reverso) | Compor o mix do produto; decidir onde investir em diferenciação versus higiene | Sequenciamento; custo; só mede reação do cliente |
| **Necessidades / desejos / aspirações** | Categorização com teste de abandono | Evitar o balde "could" virar depósito | Ordenar dentro das faixas |
| **Valor versus esforço** | Pontuação em duas dimensões | Triagem rápida de backlog grande (ganhos rápidos, apostas, descartes) | Decisões em que o tempo altera o valor |
| **RICE** (alcance × impacto × confiança ÷ esforço) | Pontuação composta | Comparar ideias de produto com métricas de alcance disponíveis | Trabalho sem alcance mensurável (infraestrutura, conformidade) |
| **Pesos relativos** (valor, penalidade, custo, risco) | Pontuação em planilha com normalização | Dezenas de requisitos com estimadores distintos para valor e custo | Itens inegociáveis; centenas de itens |
| **Custo do atraso (CoD)** e **CD3** | Economia do tempo | Sequenciar com capacidade de gargalo escassa; justificar urgência em unidade comum | Quando o gargalo não é tempo de pessoas; quando nada é estimável |
| **WSJF** (CoD relativo ÷ tamanho relativo) | Variante relativa do CD3 | Fila contínua com muitos itens e estimativa relativa barata | Quando falta base para estimar urgência e valor com alguma disciplina |
| **100 pontos / orçamento fixo** | Votação com orçamento | Reduzir viés de "tudo é importante" em grupos de 5 a 15 pessoas | Resultado final sem debate; suscetível à opinião do mais sênior |
| **Comparação par a par** | Julgamento relativo (razão de valor entre dois itens) | Conjunto pequeno de itens com valor difícil de absolutizar | Conjuntos grandes: o número de comparações cresce com n(n−1)/2 |
| **Opportunity scoring** (importância × insatisfação) | Pesquisa com usuários | Achar resultados desejados importantes e mal atendidos | Decisão técnica; exige pesquisa prévia (descoberta de oportunidades e métricas de produto: [produto-ux-e-processo](../produto-ux-e-processo/)) |
| **Risco e aprendizado** | Ajustes de ordem | Antecipar o que reduz incerteza ou valida premissa | Substituir valor e custo |
| **Dependências** | Restrição de ordem | Antecipar habilitadores | Justificar construção antecipada de camadas inteiras |

### Custo do atraso

**Custo do atraso (CoD)** é o efeito do tempo no resultado desejado: formalmente a derivada do valor esperado total em relação ao tempo, com unidade de valor por tempo (por exemplo, valor por semana). Mede, a um só tempo, valor e urgência, que as pessoas tendem a confundir. Perguntas operacionais: quanto custa atrasar este item um mês? Quanto vale entregá-lo um mês antes?

**Perfis de urgência** descrevem a forma da curva do CoD:

| Perfil | Forma | Consequência para a ordem |
|---|---|---|
| Padrão (ciclo de vida longo, pico não afetado pelo atraso) | Benefício sobe e permanece em patamar; atrasar desloca a curva | CoD constante por unidade de tempo: benefício semanal × semanas de atraso |
| Perda de pico (ciclo curto ou vantagem do primeiro a chegar) | O pico cai se entregar tarde | Velocidade vale mais que na média; CoD cresce com a demora |
| Data fixa (prazo externo) | Custo zero até o último início viável; depois acumula | Trabalhar de trás para frente: data-limite menos tempo de ciclo provável = último início; entregar "na hora", nem cedo demais nem tarde |
| Intangível | Custo diferido que cresce de forma não linear (risco acumulado, erosão de capacidade) | Converter em risco esperado ou em CoD dos itens futuros que ficarão mais lentos |

Urgência é necessária mas não suficiente: itens com mesma forma de curva podem ter escalas de valor muito diferentes, e a escala (mais que a forma) costuma dominar a decisão.

### CD3 e WSJF

**CD3** (cost of delay divided by duration) ordena itens pelo quociente `CoD ÷ duração` no recurso gargalo, do maior para o menor. **WSJF** (weighted shortest job first) é o mesmo princípio: priorizar o trabalho mais curto ponderado pelo custo do atraso. Resultado clássico: com um recurso único processando itens em sequência, ordenar por `CoD ÷ duração` minimiza o custo total de atraso (a soma, sobre todos os itens, de CoD × tempo até concluir).

Lógica intuitiva: item curto e caro de atrasar vai primeiro; item longo e barato de atrasar vai depois; a razão resolve o conflito. A duração no denominador também premia **dividir trabalho em lotes menores**: um item fatiado em partes entregáveis passa a ter quociente maior e libera valor mais cedo (ver [13-historias-de-usuario-e-fatiamento](./13-historias-de-usuario-e-fatiamento.md)).

Variante popular em frameworks de escala: estimar o CoD como a **soma de três componentes relativos** (valor para usuário e negócio, criticidade de tempo, redução de risco e/ou habilitação de oportunidade) e dividir pelo tamanho relativo do trabalho, com escala de Fibonacci modificada (1, 2, 3, 5, 8, 13, 20) em que o menor item de cada coluna recebe 1. Reutiliza a facilidade de estimativa relativa, mas a soma de componentes não deriva diretamente da definição de CoD (ver nota minoritária).

### Falsa precisão

Um modelo de pontuação produz um número com casas decimais a partir de entradas que são julgamentos grosseiros. O número parece medida, mas é opinião formatada. Consequências: empate técnico tratado como diferença real; ajuste de números até o resultado bater com a intuição; discussão sobre a casa decimal em vez das premissas. O valor do modelo está em **tornar premissas explícitas e comparar itens de modo consistente**, não em fornecer a resposta exata.

## Regras

**Fundamentos**

1. **DEVE** explicitar o objetivo do ciclo e os critérios antes de pontuar qualquer item. Porque: sem objetivo comum, cada participante otimiza algo diferente e a pontuação vira negociação disfarçada.
2. **DEVE** separar corte de escopo, ordem e ranking dentro de baldes, e escolher a técnica pela decisão. Porque: categorização não ordena e pontuação não negocia fronteira de escopo.
3. **DEVE** priorizar itens do mesmo nível de granularidade (todos casos de uso, todas funcionalidades ou todos requisitos detalhados) e em quantidade administrável (da ordem de dezenas); agrupar antes se houver mais. Porque: misturar níveis compara coisas incomparáveis e listas longas perdem consistência.
4. **DEVE** retirar da pontuação o que é inegociável (obrigação regulatória, restrição externa, núcleo diferenciador, requisito de segurança mínimo) e tratá-lo como condição de entrada. Porque: pontuar o inegociável arrisca que o score o jogue para depois.
5. **DEVE** definir o que cada nível ou categoria significa e quem arbitra desacordos antes da sessão de priorização. Porque: níveis sem definição inflam; sem árbitro a decisão vai para quem insiste mais.
6. **DEVE** separar quem estima o quê: negócio e usuário estimam valor e penalidade; engenharia estima custo e risco; um responsável único arbitra o conflito e revisa a matriz final. Porque: quem não conhece o custo superestima valor, e quem não conhece o valor superestima o que é fácil.
7. **DEVE** registrar premissas, fonte de cada número e nível de confiança junto à pontuação. Porque: sem premissas visíveis não há como reavaliar quando a realidade muda.
8. **DEVE** reavaliar a ordem em cadência contínua e sempre que uma premissa relevante mudar, ignorando custo já gasto: só o trabalho restante entra no tamanho e na duração. Porque: custo afundado não altera a decisão econômica.

**Categorização**

9. **DEVE** limitar a proporção de "must" medida em **esforço**, não em contagem de itens; como referência, "must" não deve passar de cerca de 60% do esforço total estimado, com "could" em torno de 20%. Porque: o que não é "must" funciona como folga de contingência; sem folga, qualquer imprevisto derruba um compromisso.
10. **DEVE** aplicar o teste do "must": se o produto não funciona ou a entrega não tem utilidade sem o item, é "must"; senão, é "should" ou menos. Porque: o teste sobre a consequência da ausência é mais objetivo que a opinião sobre a importância.
11. **DEVE** tratar "won't (nesta vez)" como decisão explícita e registrada, não como omissão. Porque: o corte declarado protege contra reentrada silenciosa de escopo.
12. **DEVERIA** combinar a categorização com um segundo critério para ordenar dentro de cada balde. Porque: categorização sozinha deixa a sequência por conta de pressão e hábito.
13. **EVITAR** deixar o balde "could" crescer sem teste de abandono; usar "desejo que eu abandonaria se o plano exigir" versus "aspiração". Porque: o balde fácil vira depósito.
14. **DEVERIA** validar classificação Kano com usuários por pergunta funcional e disfuncional (como se sentiria com e sem o item), com amostra pequena a moderada, e tratar respostas contraditórias como ruído. Porque: classificar por palpite da equipe reproduz o viés da equipe.
15. **DEVE** reclassificar periodicamente: um encantador vira expectativa à medida que o mercado se acostuma. Porque: categoria Kano não é propriedade permanente do item.

**Economia do tempo**

16. **DEVE** quantificar o custo do atraso, mesmo grosseiramente, quando a ordem muda o valor entregue. Porque: a intuição sobre CoD é pouco confiável (estimativas intuitivas de um mesmo atraso variam por ordens de grandeza) e a quantificação força as premissas a aparecer.
17. **DEVE** usar como duração o tempo em que o **gargalo** fica ocupado pelo item, e investir mais esforço na estimativa do numerador (CoD) que do denominador. Porque: o quociente tolera erro de duração moderado, mas é muito sensível ao CoD.
18. **DEVE** modelar prazo externo como perfil de data fixa: custo zero até o último início viável. Porque: tratar como urgência constante antecipa trabalho sem benefício ou o deixa tarde.
19. **DEVERIA** estimar CoD em unidade de valor por tempo (receita, custo evitado, risco esperado) e, se a organização não está pronta, começar com escala qualitativa de valor × urgência como degrau para a quantificação. Porque: escalas qualitativas misturam dinheiro e tempo e não são transferíveis entre pessoas.
20. **DEVERIA** usar escalas grosseiras para pontuação relativa (sequência de Fibonacci modificada ou ordens de grandeza). Porque: a escala larga recusa precisão que a estimativa não tem.
21. **EVITAR** ordenar apenas por valor sobre esforço (ROI) quando o tempo afeta o valor. Porque: a razão ignora a forma da curva de atraso.
22. **EVITAR** o CD3 quando o recurso limitador não é tempo de pessoas em sequência (por exemplo, janela de mercado única ou orçamento rígido). Porque: a otimização pressupõe um gargalo sequencial.

**Risco, aprendizado e dependência**

23. **DEVE** antecipar o trabalho arriscado que será certamente necessário; adiar o arriscado que talvez seja descartado até ficar claro se é necessário. Porque: o primeiro revela cedo se o risco se materializa; o segundo evita gasto sobre algo que pode não ser feito.
24. **DEVERIA** antecipar itens que geram aprendizado (feedback de usuário sobre uma funcionalidade; conhecimento sobre uma tecnologia ou estimativa) de modo que haja tempo de agir sobre o que se aprender. Porque: aprendizado tardio não muda mais nada.
25. **DEVE** mapear dependências técnicas e elevar o habilitador de baixa prioridade intrínseca para antes do item que o exige. Porque: a ordem de valor é inviável se o pré-requisito não estiver pronto.
26. **EVITAR** usar dependência como pretexto para construir camadas inteiras antes de qualquer valor entregue. Porque: o habilitador mínimo (fatia vertical fina; ver [16-arquitetura-minima-viavel](./16-arquitetura-minima-viavel.md)) atende à dependência sem adiar validação.
27. **DEVERIA** tratar valor e custo como fatores primários e risco, aprendizado e dependência como ajustes que movem o item algumas posições (por exemplo, um ou dois ciclos), em vez de fundi-los numa fórmula. Porque: fórmulas únicas escondem os motivos do ajuste e criam falsa precisão.

**Requisitos não funcionais e trabalho técnico**

28. **DEVE** pôr requisitos não funcionais e trabalho de plataforma na mesma fila e sob o mesmo critério econômico das funcionalidades, cada item com cenário mensurável (ver [03-cenarios-de-atributos-de-qualidade](./03-cenarios-de-atributos-de-qualidade.md)). Porque: fila separada garante disputa política sem critério comum, e requisito vago não pode ser estimado nem comparado.
29. **DEVE** classificar cada requisito não funcional em: (a) **restrição obrigatória** (norma, nível mínimo de segurança, limite contratual), que atua como condição de entrada fora da pontuação; (b) **nível-alvo ajustável**, tratado como item com CoD próprio; (c) **habilitador**, justificado por risco reduzido, opcionalidade criada ou CoD das funcionalidades que desbloqueia. Porque: as três classes têm lógica de decisão diferente e pontuá-las igual distorce.
30. **DEVE** justificar trabalho técnico em termos de efeito esperado: risco reduzido, atraso futuro evitado, capacidade de entregar com mais velocidade ou qualidade. Porque: "é bom para a engenharia" não é critério comparável; o benefício para usuários e equipe aparece como valor, não como exceção.
31. **DEVERIA** reservar capacidade fixa para habilitadores e requisitos não funcionais em vez de disputá-la item a item a cada ciclo. Porque: a disputa item a item é perdida sistematicamente por quem tem valor difuso, e o custo acumula sem aparecer. (Prática de gestão de capacidade; priorização de débito técnico em si fica em [decisoes-e-documentacao](../decisoes-e-documentacao/).)
32. **DEVE** decidir cedo, mesmo sem pontuação, as decisões arquiteturais caras de reverter que afetam requisitos de qualidade críticos. Porque: a ordem por valor não vê o custo de reversão; ele precisa entrar como risco (ver [04-analise-de-trade-offs](./04-analise-de-trade-offs.md) e [05-riscos-premissas-e-incertezas](./05-riscos-premissas-e-incertezas.md)).

**Votação, comparação e disputa**

33. **DEVE** exigir justificativa verbal para alocações extremas em técnicas de orçamento fixo (100 pontos) e limitar o grupo ao necessário (5 a 15 pessoas). Porque: a técnica é suscetível à opinião do mais sênior e a alianças.
34. **DEVERIA** usar comparação par a par só para conjuntos pequenos e ao montar o diagrama custo × valor para discussão, deixando a decisão a gerentes e stakeholders. Porque: o número de comparações explode e a ferramenta serve para apoiar o diálogo.
35. **EVITAR** deixar a ordem decidida por quem fala mais alto, por quem tem mais cargo ou por chegada (FIFO). Porque: nenhum desses critérios tem relação com valor ou custo do atraso; deixar a decisão sem critério declarado apenas esconde o critério real.
36. **EVITAR** ajustar os números até a pontuação concordar com a intuição sem registrar por quê. Porque: quando o resultado discorda da intuição, ou a estimativa está errada ou a intuição está; nos dois casos a discrepância é informação a investigar.
37. **EVITAR** calibrar pesos de uma fórmula por gosto; calibrar contra resultados conhecidos de produtos anteriores e registrar os pesos. Porque: pesos livres permitem produzir qualquer ordem.
38. **DEVERIA** permitir trabalhar fora da ordem calculada (item "mesa de apostas" necessário para fechar venda, dependência) desde que o desvio seja visível e deliberado. Porque: o modelo é guia, não regra; o desvio invisível, porém, destrói a confiança no modelo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Prazo ou orçamento fixos e é preciso fechar o escopo com stakeholders | MoSCoW por esforço (must ≤ ~60%), mais um critério para ordenar dentro dos baldes | Pontuação direta (RICE, pesos relativos ou WSJF) |
| Tempo altera o valor (janela de mercado, prazo externo, receita contínua) | CoD quantificado com perfil de urgência; ordenar por CD3 | Valor versus esforço ou pesos relativos |
| Fila contínua com muitos itens e estimativa relativa barata | WSJF com escala relativa grosseira e revisão contínua | CD3 em unidade monetária para os poucos itens grandes |
| Há métricas de alcance e impacto por usuário | RICE, com escala fixa de impacto e confiança | Valor versus esforço qualitativo |
| Escopo de produto novo sem clareza do que diferencia | Kano com questionário funcional e disfuncional | MoSCoW com teste de ausência |
| Poucas dezenas de requisitos e estimadores distintos para valor e custo | Pesos relativos (valor com penalidade, custo, risco normalizados em %) | Valor versus esforço |
| Grupo grande precisa expressar preferência sem "tudo é prioridade" | 100 pontos com justificativa de extremos | Comparação par a par (conjunto pequeno) |
| Conjunto pequeno (até ~8–10 itens) e valor difícil de absolutizar | Comparação par a par e diagrama custo × valor | 100 pontos |
| Há pesquisa de usuários com importância e satisfação por resultado | Opportunity scoring | Kano |
| Item arriscado e certamente necessário | Antecipar | Se talvez descartado, adiar até a necessidade ficar clara |
| Item gera aprendizado que muda decisões posteriores | Antecipar o suficiente para agir sobre o que se aprender | Manter na ordem por valor e custo |
| Item de baixa prioridade é pré-requisito de item prioritário | Elevar o habilitador mínimo | Deixar na ordem original |
| Requisito não funcional é norma, limite contratual ou nível mínimo | Condição de entrada, fora da pontuação | Item com CoD e cenário mensurável |
| Requisito não funcional é nível-alvo ajustável | Pontuar na mesma fila com CoD (perda esperada por atraso ou por violação) | Cortar o alvo para o nível mínimo e revisar depois |
| Trabalho técnico habilita várias funcionalidades | Estimar como soma do CoD das funcionalidades destravadas (com a dependência modelada) | Justificar por risco reduzido |
| Pontuação difere muito da intuição | Investigar premissas antes de ajustar números | Aceitar o resultado e registrar a decisão |
| Itens com pontuação dentro de faixa estreita | Tratar como empate técnico; decidir por risco, aprendizado ou dependência | Seguir a pontuação |
| Ninguém consegue estimar valor ou urgência | Começar com escala qualitativa valor × urgência, registrando razões | Adiar o item até haver informação (ver [05-riscos-premissas-e-incertezas](./05-riscos-premissas-e-incertezas.md)) |

> Nota (posição minoritária 1): a formulação popular de WSJF em frameworks de escala (CoD como soma de valor, criticidade de tempo e risco/oportunidade, em Fibonacci) é criticada por quem formalizou o CoD: a soma de parâmetros relativos não tem derivação clara a partir da definição e, em certos casos, pode ser pior que ignorar o CoD; a recomendação é quantificar o CoD em unidades de valor por tempo e usar o quociente por duração. A formulação popular segue amplamente adotada por ser barata; use-a como degrau e migre para quantificação para os itens grandes.

> Nota (posição minoritária 2): parte da prática ágil desaconselha combinar fatores numa fórmula, recomendando começar por valor e custo e ajustar por aprendizado, risco e dependências com julgamento. Esta base adota a posição intermediária: fórmula como apoio à conversa para triagem em volume e para itens grandes, e julgamento explícito para os ajustes.

> Nota (posição minoritária 3): o limite de "must" em ~60% do esforço vem de um método com prazo e custo fixos e escopo variável; em contexto de escopo fixo, a regra perde o sentido, e a folga deve vir de outro mecanismo (reserva de capacidade).

## Checklist

**Ao planejar**

- [ ] Objetivo do ciclo e critérios de decisão escritos antes de pontuar.
- [ ] Decidido qual decisão é a que se toma agora: corte, ordem ou ranking dentro de balde.
- [ ] Lista com nível de granularidade único e em quantidade administrável.
- [ ] Inegociáveis (norma, segurança mínima, núcleo) retirados da pontuação e registrados como condição de entrada.
- [ ] Papéis definidos: quem estima valor, quem estima custo e risco, quem arbitra.
- [ ] Técnica escolhida pela decisão e pelo tipo de dado disponível (tabela de decisões).
- [ ] Para itens sensíveis ao tempo: perfil de urgência identificado e CoD em valor por tempo.
- [ ] Duração medida no gargalo e só o trabalho restante conta.
- [ ] Requisitos não funcionais com cenário mensurável e classificados (restrição, nível-alvo, habilitador).
- [ ] Trabalho técnico justificado por efeito esperado (risco reduzido, atraso evitado, CoD destravado).
- [ ] Dependências técnicas mapeadas; habilitadores mínimos identificados.
- [ ] Itens arriscados classificados em "certo" ou "talvez" e itens de aprendizado marcados.
- [ ] Percentual de "must" medido em esforço e dentro do limite combinado.
- [ ] Capacidade reservada para habilitadores e requisitos não funcionais definida.

**Ao revisar**

- [ ] Cada número tem fonte, premissa e confiança registradas.
- [ ] Itens empatados dentro da faixa de erro foram decididos por risco, aprendizado ou dependência, não pela casa decimal.
- [ ] Os "must" somam esforço aceitável; nenhuma lista tem a maioria dos itens na categoria mais alta.
- [ ] Discordâncias entre pontuação e intuição foram investigadas, não "ajustadas".
- [ ] Itens fora de ordem estão sinalizados e com motivo.
- [ ] Requisitos não funcionais e habilitadores aparecem na mesma fila, não em lista paralela.
- [ ] Categoria Kano e CoD foram reavaliados após mudança de mercado ou de premissa.
- [ ] Nenhum item foi priorizado por quem pediu mais alto, por cargo ou por ordem de chegada sem critério declarado.
- [ ] Os "won't" estão registrados com motivo e condição para reabrir.
- [ ] Dependências não viraram pretexto para atrasar a primeira entrega de valor.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Maioria absoluta dos itens classificada como alta prioridade (por exemplo, perto de 85%) | Impor orçamento (100 pontos, limite de esforço de "must"); aplicar teste de ausência; exigir que o solicitante nomeie o que sai |
| Tudo é "must" e a lista de "won't" está vazia | Limitar "must" a ~60% do esforço; "won't" explícito com motivo |
| Score com casas decimais e entradas em escala de 1 a 10 sem definição | Escalas grosseiras e definidas; tratar faixas como empate; registrar premissas |
| Pesos ajustados até o ranking bater com o que já se queria | Calibrar contra produtos anteriores; versionar pesos; registrar discrepâncias |
| Ranking dominado por quem fala mais alto, por cargo ou por chegada | Critério e árbitro definidos de antemão; 100 pontos com justificativa; CoD na mesa |
| Valor e urgência somados em uma só coluna sem unidade | Separar valor e tempo; quantificar CoD em valor por tempo; usar perfil de urgência |
| Item de data fixa tratado como urgente desde já (ou deixado para depois do prazo) | Perfil de data fixa: calcular o último início viável e agendar na janela |
| Itens de longa duração e CoD baixo à frente por serem "importantes" | Ordenar por CD3; fatiar para elevar o quociente |
| Estimativa de duração refinada ao máximo e CoD no chute | Concentrar esforço no numerador (CoD); aceitar duração aproximada |
| Requisito não funcional sempre perde para funcionalidade e vira incidente | Cenário mensurável; classificar como restrição, nível-alvo ou habilitador; reservar capacidade fixa |
| Fila separada para "técnico" que não compete com funcionalidades | Fila única com critério econômico comum; justificar por efeito esperado |
| Plataforma construída inteira antes da primeira entrega "porque há dependências" | Habilitador mínimo em fatia fina; validar valor cedo |
| Risco alto adiado "para quando houver tempo" | Antecipar o arriscado e certo; só adiar o arriscado e talvez descartado |
| Aprendizado empurrado para o fim | Antecipar itens que mudam decisões posteriores |
| Escopo negociado com cada cliente, uma prioridade absoluta por vez | Critérios comuns e arbitragem única; classificar por objetivo do ciclo |
| Ordem calculada uma vez e nunca revista | Cadência contínua e gatilho por mudança de premissa |
| Custo já gasto citado para justificar manter um item | Considerar apenas o trabalho restante |
| Categoria Kano definida por palpite e nunca revisada | Questionário com usuários; reclassificar quando o mercado muda |
| 100 pontos concluídos sem debate; o item mais financiado vence sem conversa | Pedir justificativa de alocações extremas; usar o resultado como entrada de discussão |
| Comparação par a par aplicada a dezenas de itens | Limitar o conjunto ou usar pesos relativos |

## Exemplo agnóstico

### 1. Custo do atraso e CD3

Três itens, um único recurso de gargalo, entrega em sequência. Unidades: CoD em valor por semana, duração em semanas.

```
item  CoD(valor/sem)  duração(sem)  CD3 = CoD/duração
A         10              8            1,25
B          1              1            1,00
C          6              2            3,00
```

Custo total de atraso = soma de CoD × tempo até concluir o item.

```
ordem        conclusão (sem)      custo de atraso
C, A, B      C=2, A=10, B=11      6*2 + 10*10 + 1*11 = 123   <- CD3
C, B, A      C=2, B=3,  A=11      6*2 + 1*3 + 10*11  = 125
B, C, A      B=1, C=3,  A=11      1*1 + 6*3 + 10*11  = 129   <- mais curto primeiro
A, C, B      A=8, C=10, B=11      10*8 + 6*10 + 1*11 = 151   <- maior CoD primeiro
A, B, C      A=8, B=9,  C=11      10*8 + 1*9 + 6*11  = 155   <- ordem de chegada
```

A ordem por CD3 tem o menor custo (123), 21% abaixo da ordem de chegada. Ordenar só por CoD ou só por duração é pior.

### 2. RICE com escalas fixas

```
RICE = alcance * impacto * confiança / esforço
impacto: massivo=3, alto=2, médio=1, baixo=0,5, mínimo=0,25
confiança: alta=100%, média=80%, baixa=50%
esforço: pessoa-mês (inteiros; 0,5 para trabalho bem menor que um mês)

proj  alcance/trim  impacto  confiança  esforço  RICE
1        450          3        100%       2       675
2       2000          1         80%       4       400
3        800          2         50%       1       800
```

O projeto 3 lidera apesar da confiança baixa; a dependência ou um requisito de entrada pode justificar começar pelo 1: desvio permitido se visível e deliberado.

### 3. Pesos relativos (valor, custo, risco)

```
valorTotal   = benefício * pesoBenefício + penalidade * pesoPenalidade      (escala 1-9)
valor%       = valorTotal / soma(valorTotal)
custo%       = custo / soma(custo)       risco% = risco / soma(risco)        (escala 1-9)
prioridade   = valor% / (custo% * pesoCusto + risco% * pesoRisco)

exemplo: benefício 5 (peso 2), penalidade 3 (peso 1) => valorTotal 13
         valor% = 13/154 = 8,4%; custo% = 2/42 = 4,8%; risco% = 1/33 = 3,0%
         prioridade = 8,4 / (4,8*1 + 3,0*0,5) = 1,33
```

Aplicar só aos itens negociáveis; calibrar pesos contra resultados de produtos anteriores; tratar o resultado como guia.

### 4. Pipeline de priorização com condições de entrada, CoD e dependências

```
função ordenar(itens, capacidade):
    para cada i em itens:
        i.duracao = tempoNoGargaloRestante(i)   # ignora custo já gasto

    # 1. Condições de entrada: fora da pontuação, mas ocupam capacidade
    obrigatorios = [i em itens se i.tipo em {norma, limite_contratual, nivel_minimo_seguranca}]
                   + habilitadores que algum deles exige
    candidatos   = itens - obrigatorios
    livre        = capacidade - soma(o.duracao para o em obrigatorios)
    se livre < 0:
        retornar escalar("os inegociáveis não cabem: rever capacidade ou prazo")

    # 2. Pontuação econômica por quociente
    para cada i em candidatos:
        i.cod     = estimarCoD(i)               # valor/tempo, com perfil de urgência e confiança
        i.score   = i.cod / i.duracao

    # 3. Ajustes de risco e aprendizado (deslocamento limitado, com motivo registrado)
    para cada i em candidatos:
        i.ajuste = 0                                     # em posições na fila (positivo adianta); não altera o score
        se i.risco_alto e i.certo:      i.ajuste += 2
        se i.risco_alto e não i.certo:  i.ajuste -= 2    # até a necessidade ficar clara
        se i.gera_aprendizado:          i.ajuste += 1

    # 4. Dependências: elevar habilitador mínimo
    # pacote = habilitador + itens que ele destrava; avaliado por (soma CoD) / (soma duração)
    para cada i em candidatos:
        i.scoreEfetivo = i.score
        se i.dependentes não vazio:
            pacote = {i} + i.dependentes_bloqueados_apenas_por_i (só os que estão em candidatos)
            i.scoreEfetivo = max(i.score, soma(p.cod for p in pacote) / soma(p.duracao for p in pacote))

    # 5. Ordem final com sequenciamento topológico e faixas de empate
    # a cada passo entra o maior scoreEfetivo entre os itens com pré-requisitos já colocados
    ordem = ordenarPorScoreEfetivo(candidatos, respeitandoPrecedencia = verdadeiro)
    para cada i em candidatos com i.ajuste != 0:
        mover(ordem, i, i.ajuste)                # sem passar pré-requisito nem dependente
    marcarEmpateTecnico(ordem, margem = 20%)     # empate decidido por risco/aprendizado/dependência

    # 6. Corte de escopo por capacidade (prefixoQueCabe para no primeiro item que não cabe)
    reserva  = min(reservaParaHabilitadores, livre)
    tecnicos = [i em ordem se i.tipo em {habilitador, requisito_nao_funcional}
                e i não depende, direta ou indiretamente, de funcionalidade em candidatos]
    dentroTecnicos = prefixoQueCabe(tecnicos, reserva)
    sobra    = livre - soma(t.duracao para t em dentroTecnicos)     # reserva não usada volta à fila comum
    dentro   = obrigatorios + dentroTecnicos + prefixoQueCabe(ordem - dentroTecnicos, sobra)
    fora     = itens - dentro                    # registrado como "won't desta vez", com motivo

    retornar (dentro, fora, premissas = registrar(candidatos))
```

Conferência com capacidade 20 e reserva 4 (CoD/duração): obrigatório N dura 5; candidatos A 10/4, B 6/2 (exige H), H 1/3 (habilitador), C 4/4, D 3/3. `livre` = 15. Scores: B 3,0; A 2,5; C e D 1,0 (empate técnico); H 0,33, que sobe para (1+6)/(3+2) = 1,4 pelo pacote com B. Ordem: A, H, B, C, D. H usa a reserva (3 de 4), `sobra` = 12, entram A, B e C (10) e D fica fora. Total: 5 + 3 + 10 = 18, dentro de 20.

### 5. Requisito não funcional na mesma fila

```
item: "Latência p95 de consulta ≤ 300 ms com carga de pico (cenário mensurável)"
  classe: nível-alvo ajustável
  CoD: perda esperada por semana de violação (conversão perdida) + risco de incidente
  duração: 3 semanas de gargalo
  score: CoD / duração, na mesma fila das funcionalidades

item: "Criptografar dado pessoal em repouso (exigência de norma)"
  classe: restrição obrigatória
  tratamento: condição de entrada; fora da pontuação; agendada pelo perfil de data fixa

item: "Isolar o módulo de cobrança em serviço próprio"
  classe: habilitador
  justificativa: soma do CoD das 4 funcionalidades que ficam bloqueadas sem ele
```

## Referências

**Livros**

- Donald G. Reinertsen, *The Principles of Product Development Flow*, caps. sobre economia e sequenciamento (WSJF, CD3, custo do atraso, filas) — https://www.slideshare.net/slideshow/the-principles-of-product-development-flow-a-summary/72489409 (resumo de terceiros dos slides do livro; o livro em si não foi aberto: citado por conhecimento consolidado, com as regras confirmadas por Arnold e pela Wikipedia nas demais referências) — embasa: custo do atraso como medida central, ordem por CoD ÷ duração, ignorar custo afundado, estimativas intuitivas de CoD divergentes, filas e lotes pequenos.
- Mike Cohn, *Agile Estimating and Planning*, caps. 9 e 10 (Prioritizing Themes; fatores: valor financeiro, custo, aprendizado, risco) — https://www.google.com/books/feeds/volumes?q=isbn:9780131479418 (apenas metadados: sem prévia disponível) (não aberto: citado por conhecimento consolidado; capítulo 10) — confirmado em texto aberto por https://www.mountaingoatsoftware.com/blog/5-key-factors-for-effective-product-backlog-prioritization — embasa: valor e custo primeiro, risco, aprendizado e dependência como ajustes, sem fórmula combinada.
- Karl Wiegers e Joy Beatty, *Software Requirements*, cap. 16 (Setting Requirement Priorities) — (não aberto: citado por conhecimento consolidado; página da editora retornou acesso negado) — confirmado em texto aberto pelo artigo precursor do mesmo autor, listado abaixo — embasa: pesos relativos de valor, custo e risco; papéis de quem estima.

**Artigos/papers**

- Karl E. Wiegers, "First Things First: Prioritizing Requirements" — https://www.cs.hmc.edu/~markk/SWE_copies/prioritizing.html — embasa: escala alto/médio/baixo definida, granularidade única, matriz de valor/custo/risco com fórmula e exemplo numérico, "tudo é alta prioridade" (cerca de 85% alta), descope tardio, papéis (clientes valor; desenvolvedores custo e risco), inegociáveis fora da pontuação.
- Noriaki Kano et al., modelo Kano (qualidade atrativa e obrigatória), 1984 — https://en.wikipedia.org/wiki/Kano_model (resumo enciclopédico; o artigo original não foi aberto) — embasa: cinco categorias (obrigatório, unidimensional, atrativo, indiferente, reverso), questionário funcional e disfuncional, tabela de avaliação, dinâmica ao longo do tempo, limites e termos instáveis.
- Wikipedia, "Requirement prioritization" — https://en.wikipedia.org/wiki/Requirement_prioritization — embasa: comparação par a par (AHP) com razões de valor, abordagem custo-valor com diagrama, ICE e RICE, lista de técnicas (100 pontos, MoSCoW).
- Wikipedia, "Outcome-Driven Innovation" — https://en.wikipedia.org/wiki/Outcome-Driven_Innovation — embasa: fórmula de opportunity scoring (importância + max(importância − satisfação, 0)), levantamento de importância e satisfação, lacunas (limiar não definido, duas formas da fórmula).

**Blogs**

- Joshua Arnold, Black Swan Farming, "Cost of Delay" — https://blackswanfarming.com/cost-of-delay/ — embasa: definição de CoD (derivada do valor em relação ao tempo), combinação de valor e urgência, tempo de espera dominando o ciclo, exemplo de custo de atrasar item de alto CoD.
- Joshua Arnold, "Cost of Delay Divided by Duration" — https://blackswanfarming.com/cost-of-delay-divided-by-duration/ — embasa: CD3, premissas (recurso escasso, entrega sequencial, CoD como taxa semanal), foco no numerador, CD3 premia lotes menores, limites.
- Joshua Arnold, "Comparing Cost of Delay approaches" — https://blackswanfarming.com/comparing-cost-of-delay-approaches — embasa: crítica a MoSCoW (empurra para "must"), à fórmula aditiva de framework de escala, a classes de serviço (urgência necessária mas não suficiente), à matriz 3×3, e recomendação de quantificar.
- Joshua Arnold, "Urgency profiles" — https://blackswanfarming.com/urgency-profiles/ — embasa: perfis de urgência (ciclo curto, longo, data fixa), cálculo do último início viável, exemplo de CoD semanal.
- Mike Cohn, Mountain Goat Software, "5 Key Factors for Effective Product Backlog Prioritization" — https://www.mountaingoatsoftware.com/blog/5-key-factors-for-effective-product-backlog-prioritization — embasa: valor, custo, aprendizado, risco e dependências; começar por valor e custo; risco certo cedo, risco talvez tarde; habilitador sobe na fila; sem fórmula combinada.
- Mike Cohn, "A Fresh, Practical Method of Product Backlog Prioritization" — https://www.mountaingoatsoftware.com/blog/needs-wants-and-wishes-on-your-product-backlog — embasa: necessidades, desejos e aspirações com teste de abandono, contra o balde "could" como depósito.
- Sean McBride, Intercom, "RICE: Simple prioritization for product managers" — https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/ — embasa: fórmula RICE, escalas de impacto e confiança, esforço em pessoa-mês, exemplo de três projetos, ressalvas (dependências, requisitos de entrada, desvio visível).

**Sites/guias de referência**

- Agile Business Consortium, MoSCoW (via página de produto equivalente) — https://www.productplan.com/glossary/moscow-prioritization/ — embasa: definições de must, should, could e won't, necessidade de acordo prévio sobre desempate e percentuais, MoSCoW não ordena dentro de baldes, vieses. A regra de "must" em até ~60% do esforço e "could" ~20% vem de https://www.agilebusiness.org/ (conhecimento consolidado; página oficial retornou erro) e foi relatada por fonte secundária na busca.
- Scaled Agile Framework, WSJF — https://framework.scaledagile.com/wsjf/ — embasa: WSJF como CoD relativo ÷ duração relativa, três componentes do CoD, reordenação contínua, ignorar custo afundado, citação de Reinertsen sobre quantificar o CoD. A escala de Fibonacci modificada e o procedimento de dar 1 ao menor item vêm de descrição secundária (conhecimento consolidado; a página oficial limita o conteúdo).
- Wikipedia, "Cost of delay" — https://en.wikipedia.org/wiki/Cost_of_delay — embasa: CoD como derivada do valor esperado total em relação ao tempo, unidade valor/tempo, relação com WSJF e CD3, dispersão de estimativas intuitivas relatada por Reinertsen.
- ProductPlan, "Kano Model" — https://www.productplan.com/glossary/kano-model/ — embasa: Kano aplicado a roadmap, categorias a evitar (indiferente e reverso), comparação satisfação × custo, limitação (só reação do cliente).
- ProductPlan, "Cost of Delay" — https://www.productplan.com/glossary/cost-of-delay/ — embasa: cálculo simplificado de CoD e uso do CoD como argumento contra mudanças de prioridade.
- airfocus, "100-dollar test prioritization" — https://airfocus.com/glossary/what-is-100-dollar-test-prioritization/ — embasa: método dos 100 pontos, grupo de 5 a 15 pessoas, vantagens e suscetibilidade à opinião do mais sênior.
