---
assunto: decisoes-e-documentacao
topico: avaliacao-e-selecao-de-tecnologia
resumo: "Processo para escolher linguagem, plataforma, banco, framework ou serviço com requisitos, critérios ponderados, prova de conceito, custo total, orçamento de inovação e portfólio governado, registrando a escolha e os gatilhos de reavaliação."
quando_ler: "ao escolher ou propor uma tecnologia nova, ao comparar candidatas, ao desenhar uma prova de conceito ou ao definir regras de diversidade tecnológica de uma organização"
relacionados: [decisoes-e-documentacao/01-fundamentos-de-decisoes-arquiteturais, decisoes-e-documentacao/02-processo-de-decisao-e-governanca-de-arquitetura, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/08-arquitetura-evolutiva, decisoes-e-documentacao/09-fitness-functions, decisoes-e-documentacao/14-criterios-de-escolha-de-dependencias, decisoes-e-documentacao/15-ciclo-de-vida-e-atualizacao-de-dependencias, decisoes-e-documentacao/17-construir-comprar-ou-adotar, decisoes-e-documentacao/18-dependencia-de-fornecedor-e-estrategia-de-saida]
---
# Avaliação e seleção de tecnologia

## Conceitos

**Seleção de tecnologia** é a decisão de adotar uma linguagem, plataforma, banco, framework ou serviço gerenciado para resolver um problema de negócio. É uma decisão arquitetural de custo de reversão alto: a tecnologia vira dependência de código, de operação, de contratação e de conhecimento da equipe por anos. Ver [fundamentos de decisões arquiteturais](./01-fundamentos-de-decisoes-arquiteturais.md).

**Modelo mental.** Cada tecnologia é uma aresta entre um problema de negócio e uma solução técnica. A aresta tem benefício (velocidade de entrega, capacidade nova) e custo contínuo (operar, monitorar, depurar, contratar, treinar, migrar, sair). A decisão correta minimiza custo total menos benefício, não maximiza benefício local. Adicionar é barato; operar em nível profissional é caro e o custo recorrente costuma superar a conveniência inicial.

**Conhecidos e desconhecidos.** Toda tecnologia tem falhas conhecidas (lacunas que se sabe nomear) e falhas desconhecidas (surpresas que ninguém previu). Tecnologia nova tem mais das duas. "Consolidada" (ou "entediante") significa que os modos de falha são bem compreendidos, não que a tecnologia seja ruim.

> Nota (efeito Lindy, heurística): para coisas não perecíveis (sem data de validade inevitável, como livros e ideias, e por extensão tecnologias), a expectativa de vida restante tende a crescer com a idade já sobrevivida, e Nassim Taleb (*Antifragile*, 2012) deu esse nome à ideia; a Wikipedia registra que a origem é uma observação informal de 1964 sobre a duração de espetáculos. Para seleção de tecnologia, maturidade e longevidade são evidência de que ela deve continuar existindo, não prova: serve para desempatar a favor da consolidada e desconfiar de novidade ainda não testada pelo tempo, sem substituir os critérios, a prova de conceito e o custo total. É heurística estatística, não lei: um estudo recente (Toby Ord) examina em que condições o efeito vale e indica que a aplicabilidade depende de propriedades matemáticas específicas e de como o fenômeno é gerado, e que o efeito foi confirmado em algumas categorias e não em outras. Inferência deste tópico (não afirmada pelas fontes): não se aplica bem a produto de fornecedor único cujo destino depende de decisão da empresa (preço, descontinuação, mudança de licença), porque a idade do produto não mede a vontade de quem o controla; nesse caso pesam os critérios de saída e de fornecedor ([18-dependencia-de-fornecedor-e-estrategia-de-saida](./18-dependencia-de-fornecedor-e-estrategia-de-saida.md)). Não confundir longevidade com mérito: o que sobreviveu pode ser inadequado ao seu problema.

**Orçamento de inovação.** Cada organização suporta um número pequeno de apostas incomuns ao mesmo tempo (a referência popular é cerca de três no início da vida de uma empresa). Cada tecnologia nova e pouco compreendida gasta uma unidade. Gastar unidades em infraestrutura deixa menos para o produto, que é onde o diferencial de negócio deveria estar. Organizações tendem a superestimar o orçamento que têm.

**Ciclo de adoção.** Mercados adotam tecnologia em estágios: inovadores, adotantes iniciais, maioria inicial, maioria tardia e retardatários. Há uma lacuna entre adotantes iniciais (toleram produto incompleto) e maioria inicial (pragmática, exige o "produto completo": ecossistema, suporte, ferramentas, pessoas disponíveis). Escolher tecnologia antes da lacuna é apostar; depois dela é comprar um ecossistema.

**Portfólio de tecnologia.** Visão organizacional de tudo que está em uso, classificado por estágio de adoção. Estágios típicos:

| Estágio | Significado |
|---|---|
| Adotar | Ampla adoção, investimento de longo prazo, caminho padronizado com suporte da plataforma |
| Testar | Experimento em produção com patrocinador responsável por desinvestir se falhar |
| Avaliar | Estudo fora de produção, sem compromisso |
| Evitar/Reter | Nenhum sistema novo pode usar; existentes migram ou ficam em manutenção |

**Caminho padronizado.** Conjunto de escolhas pré-validadas, com ferramentas, observabilidade, pipeline e suporte prontos. Seguir o caminho é a opção de menor atrito; desviar exige justificativa. A padronização dá alavanca (um time de plataforma melhora todos); a exploração evita máximo local. As duas forças se equilibram, nunca se eliminam.

**Fora do escopo deste tópico** (tratados em tópicos próprios): critérios de bibliotecas e pacotes em [critérios de escolha de dependências](./14-criterios-de-escolha-de-dependencias.md); decidir entre construir, comprar ou adotar em [construir × comprar × adotar](./17-construir-comprar-ou-adotar.md); critérios específicos de cada área em `../banco-de-dados/INDICE.md`, `../arquitetura-e-estilos/`, `../mensageria-e-processamento-assincrono/` e `../infraestrutura-e-runtime/`; análise de trade-offs como técnica em `../planejamento-e-requisitos/`; modelagem de custo de infraestrutura em `../custo-e-eficiencia/`; saída de fornecedor em [dependência de fornecedor e estratégia de saída](./18-dependencia-de-fornecedor-e-estrategia-de-saida.md).

## Regras

1. **DEVE** partir do problema e dos requisitos, nunca da tecnologia. Escrever antes: requisitos funcionais relevantes, atributos de qualidade com meta mensurável, restrições (legais, orçamento, prazo, equipe, plataforma existente). Porque: sem isso, a comparação mede preferência, não adequação.
2. **DEVE** perguntar primeiro "como resolveríamos isto sem adicionar nada novo?" e listar cada passo desajeitado da alternativa. Compare o peso desses passos com o custo de operar algo novo. Porque: a resposta costuma ser "dá, com mais esforço", e o esforço pode custar menos que a operação nova.
3. **DEVE** registrar o que, concretamente, torna o problema proibitivo na pilha atual. Porque: a justificativa real costuma ser mais estreita que a primeira formulação.
4. **DEVE** parar se a motivação real for "alguém quer usar essa tecnologia". Porque: preferência pessoal e desejo de currículo não são requisito.
5. **DEVE** tratar a decisão como conversa organizacional com visibilidade ampla, não como escolha individual. Porque: o custo recai sobre operação, contratação e todos os times que herdarão o sistema.
6. **DEVE** separar requisitos eliminatórios (portão) de critérios comparativos (pontuados). Candidata que falha um portão sai; não é compensada por nota alta em outro critério. Porque: média ponderada esconde falha fatal.
7. **DEVE** definir critérios e pesos antes de avaliar as candidatas, e registrar a aprovação deles antes da pontuação. Porque: pesos ajustados depois da pontuação racionalizam uma escolha já feita.
8. **DEVE** incluir na lista de critérios os frequentemente esquecidos: operação (monitoramento, backup, atualização, resposta a incidentes), pessoas (contratação, curva de aprendizado, treinamento), saída (exportação de dados, portabilidade, custo de migração), maturidade do ecossistema, estabilidade entre versões, suporte e licenciamento. Porque: critérios de funcionalidade favorecem a novidade; os esquecidos são os que cobram depois.
9. **DEVE** estimar custo total ao longo da vida útil (adoção, operação, aprendizado, contratação, atualização, migração, saída), não só custo de licença ou de desenvolvimento inicial. Porque: custo de pessoal costuma ser o maior componente e cresce com o tempo.
10. **DEVE** exigir evidência medida para afirmações de desempenho, escala e produtividade: benchmark com carga representativa ou prova de conceito. Porque: material de fornecedor e opinião de comunidade não representam a carga da organização.
11. **DEVE** desenhar prova de conceito com hipóteses, critérios de saída (passa/falha) e prazo definidos antes de começar, e tratar o resultado negativo como resultado válido. Porque: prova sem critério de saída vira adoção por inércia.
12. **DEVE** exigir, para tecnologia que substitui outra, compromisso de migrar e aposentar a antiga, com prazo. Manter caminho de volta enquanto a nova não está provada. Porque: sistemas redundantes indefinidos dobram custo operacional.
13. **DEVE** registrar a decisão em registro de decisão de arquitetura com contexto, candidatas, critérios, evidência, consequências, dono e gatilhos de reavaliação. Ver [registros de decisão de arquitetura](./03-registros-de-decisao-de-arquitetura.md). Porque: sem registro, a justificativa se perde e a decisão é refeita ou cegamente mantida.
14. **DEVERIA** preferir tecnologia consolidada para tudo que não é diferencial de negócio, e reservar inovação para onde ela gera vantagem competitiva. Porque: o orçamento de inovação é finito.
15. **DEVERIA** preferir a opção "menos ruim" no conjunto de problemas da organização à "melhor" para um problema isolado. Porque: o custo de cada tecnologia extra é pago por toda a organização.
16. **DEVERIA** exigir ganho de ordem de grandeza em alguma dimensão relevante, sem regressão material nas demais, para justificar uma exploração fora do padrão. Porque: ganhos marginais não pagam o custo de divergir e migrar.
17. **DEVERIA** limitar o número de explorações simultâneas na organização (da ordem de duas ou três para uma organização de mil engenheiros). Porque: cada exploração gera dívida e consome atenção da plataforma.
18. **DEVERIA** limitar a quantidade de tecnologias novas introduzidas por sistema ou por equipe ao mesmo tempo, preferindo uma por projeto. Porque: a absorção da equipe é o gargalo; várias novidades juntas impedem separar a causa de um problema.
19. **DEVERIA** manter o portfólio visível e revisado em cadência fixa, com responsáveis por estágio e por escopo (backend, dados, clientes, infraestrutura). Porque: portfólio sem dono degrada em lista histórica.
20. **DEVERIA** definir critérios explícitos para promover uma tecnologia a "adotar": diretrizes de ciclo de vida de ambientes, integração com pipeline de entrega, observabilidade, comunidade interna e externa saudável, capacidade de contratar, práticas de análise de desempenho. Porque: promove-se por critério, não por entusiasmo.
21. **DEVERIA** decidir por princípios documentados ("preferir decisões da organização a locais", "preferir profundidade a amplitude"), não por preferência. Porque: raciocínio por princípio é auditável e reproduzível.
22. **EVITAR** decidir por moda, por currículo, por "o que a grande empresa usa" ou por conferência. Porque: a escala, o orçamento e os problemas dessas empresas não são os seus; copiar a solução sem o contexto importa o custo sem o benefício.
23. **EVITAR** adicionar quase-duplicata do que já se opera (segunda linguagem equivalente, segundo cache, segundo broker). Porque: soma complexidade operacional com ganho pequeno.
24. **EVITAR** prova de conceito que vira produção por pressão de prazo. Porque: código descartável sem testes, observabilidade e segurança entra no caminho crítico.
25. **EVITAR** aprovar exceção sem dono, sem prazo e sem plano de convergência ou de promoção. Porque: exceção permanente é diversidade não governada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A pilha atual resolve o problema com esforço maior, mas aceitável | Mantenha a pilha; registre os passos desajeitados e reavalie por gatilho | Siga para levantamento de candidatas |
| Existe caminho padronizado que cobre os requisitos | Use o caminho padronizado | Abra proposta de exceção ou de exploração |
| Candidata falha um requisito eliminatório | Descarte-a sem pontuar | Pontue nos critérios comparativos |
| Duas candidatas empatam na matriz dentro da margem de erro | Escolha a mais consolidada, a mais barata de sair ou a que a equipe já domina | Escolha a de maior nota |
| Incerteza concentrada em um ponto (desempenho sob carga, integração, ergonomia) | Prova de conceito focada nesse ponto, com critério de saída | Decida por análise documental |
| Incerteza espalhada em muitos pontos | Reduza escopo da decisão ou adie; faça piloto pequeno em produção de baixo risco | Decida e registre premissas |
| Tecnologia é diferencial de negócio | Pode gastar orçamento de inovação, com patrocinador e gatilho de saída | Escolha consolidada |
| Tecnologia está em infraestrutura genérica sem diferencial | Escolha consolidada ou serviço gerenciado (ver [construir × comprar × adotar](./17-construir-comprar-ou-adotar.md)) | Justifique o gasto de inovação |
| Orçamento de inovação da equipe ou da organização já está gasto | Adie a nova aposta até aposentar ou estabilizar uma em andamento | Prossiga com patrocinador |
| Tecnologia nova substitui uma existente | Aprove só com plano de migração, prazo e caminho de volta | Trate como adição e exija ganho de ordem de grandeza |
| Tecnologia está na fase de adotantes iniciais, sem ecossistema completo | Trate como aposta; limite a sistemas de baixo impacto e exija saída | Se já há produto completo e referências, avalie como consolidada |
| Equipe nunca operou a tecnologia | Inclua custo de aprendizado e período de operação assistida na estimativa | Reduza o custo de aprendizado no cálculo, com evidência |
| Gatilho de reavaliação disparou | Reabra o registro de decisão, reavalie com os critérios atuais | Mantenha e registre a revalidação |
| Proposta de exceção ao portfólio | Aprove com dono, prazo, escopo e plano de convergência ou promoção | Recuse e use o caminho padronizado |

> Nota (posição minoritária): parte da literatura defende liberdade total por equipe (cada time escolhe o que quer, e a organização arca com a diversidade) como forma de reter talento e acelerar. A posição dominante em organizações que operam o que constroem é de padronização com válvula de exploração controlada, porque o custo de operar muitas tecnologias recai sobre quem atende incidentes e sobre a mobilidade de pessoas entre times. Outra nota minoritária: a regra "ordem de grandeza de ganho" é uma heurística, não um limiar medido; use-a como filtro de proposta, não como cálculo.

> Nota (posição minoritária): o "número três" do orçamento de inovação é ilustrativo. Organizações maduras e estáveis podem ter mais; o essencial é que seja finito, visível e contabilizado.

## Checklist

**Ao planejar**

- [ ] O problema, os requisitos, os atributos de qualidade com metas e as restrições estão escritos.
- [ ] Foi respondida por escrito a pergunta "resolvemos sem adicionar nada novo?", com a lista de passos desajeitados.
- [ ] Verificou-se se já existe caminho padronizado no portfólio.
- [ ] Os requisitos eliminatórios estão separados dos critérios comparativos.
- [ ] Critérios e pesos foram aprovados antes de qualquer pontuação.
- [ ] Os critérios incluem operação, pessoas, saída, ecossistema, estabilidade entre versões, suporte e licenciamento.
- [ ] Há pelo menos uma alternativa consolidada na lista, inclusive "manter a atual".
- [ ] O estágio de adoção de cada candidata foi classificado (inovadora, ampla, consolidada).
- [ ] O orçamento de inovação disponível (equipe e organização) foi consultado.
- [ ] O custo total de vida foi estimado com os componentes: adoção, operação, aprendizado, contratação, atualização, migração e saída.
- [ ] A prova de conceito tem hipóteses, critérios de saída, prazo, dados representativos e responsável.
- [ ] Se substitui algo, há plano e prazo de aposentadoria, mais caminho de volta.
- [ ] Os gatilhos de reavaliação foram definidos antes da decisão.

**Ao revisar**

- [ ] A decisão cita requisitos, não preferências; os pesos não mudaram após a pontuação.
- [ ] Quem decide e quem opera participou; a decisão teve visibilidade ampla.
- [ ] Cada nota na matriz tem evidência (medição, documento, prova), não impressão.
- [ ] A análise de sensibilidade foi feita: mudar pesos plausíveis muda o vencedor?
- [ ] Os critérios esquecidos (operação, contratação, saída) foram pontuados, não apenas listados.
- [ ] A prova de conceito mediu o ponto de maior incerteza e seu resultado foi comparado ao critério de saída previamente escrito.
- [ ] A escolha está registrada em ADR com consequências, dono e gatilhos.
- [ ] O portfólio foi atualizado (estágio da tecnologia, escopo, responsável).
- [ ] Exceções têm dono, prazo e plano de convergência.
- [ ] O custo de aprendizado e a operação assistida estão no plano de entrega.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Proposta abre com o nome da tecnologia, não com o problema | Reescreva a proposta a partir de requisitos e restrições |
| Pesos dos critérios mudam depois da pontuação | Congele critérios e pesos antes; registre a aprovação |
| Matriz só com critérios de funcionalidade e desempenho | Acrescente operação, pessoas, saída, ecossistema e estabilidade |
| Candidata única na comparação | Inclua a pilha atual e ao menos uma consolidada |
| Prova de conceito sem critério de saída ou com prazo aberto | Reescreva hipóteses, métricas de passa/falha e prazo antes de começar |
| Prova de conceito com dados de brinquedo | Use carga, volume e padrão de acesso representativos |
| Prova de conceito que se torna sistema de produção | Declare-a descartável; exija reconstrução ou endurecimento planejado |
| Benchmark do fornecedor aceito como evidência | Meça com a carga própria |
| "A grande empresa usa" como justificativa | Compare escala, orçamento e problema; justifique pelo contexto próprio |
| Tecnologia nova em todo projeto novo | Imponha orçamento de inovação e uma novidade por projeto |
| Duas tecnologias equivalentes em produção há anos | Exija plano de convergência e aposentadoria com prazo |
| Portfólio sem dono, desatualizado, ignorado | Atribua responsáveis, revise em cadência fixa, ligue às decisões |
| Exceções acumuladas sem prazo | Reavalie periodicamente; converta em padrão ou aposente |
| Padronização rígida, sem canal de exploração | Crie processo de exploração com critérios de adoção e limite de simultaneidade |
| Custo estimado só por licença ou infraestrutura | Inclua pessoas, aprendizado, contratação, migração e saída |
| Decisão tomada e esquecida; ninguém sabe por quê | Registre ADR com gatilhos e revisite quando disparar |
| Escolha por viés de quem decide (currículo, afinidade) | Decisão por princípios, com revisão por pares e matriz auditável |
| Escolha de tecnologia no início, congelada para sempre | Trate como hipótese; ligue a [arquitetura evolutiva](./08-arquitetura-evolutiva.md) e a [fitness functions](./09-fitness-functions.md) |

## Exemplo agnóstico

### 1. Perguntas de entrada

```
problema:        "armazenar e consultar eventos de auditoria com retenção de 7 anos"
sem nada novo:   passos desajeitados = [particionar tabela por mês, arquivar partições antigas,
                                       consulta lenta em histórico]
motivo real:     consulta histórica > meta de latência na pilha atual?  (medido: sim/não)
quem opera:      equipe X; já opera algo similar? (sim/não)
substitui algo?: não -> trata como adição
```

### 2. Requisitos e critérios

```
eliminatórios (portão):
  E1  suporta retenção de 7 anos com exclusão por regra legal
  E2  roda no ambiente aprovado pela organização
  E3  licença compatível com o uso comercial

comparativos (peso soma 100):
  C1  atende metas de latência e vazão             20
  C2  custo operacional (monitorar, atualizar, backup) 15
  C3  disponibilidade de pessoas (contratar/treinar) 15
  C4  maturidade e ecossistema                     15
  C5  custo e facilidade de saída (exportação)     15
  C6  estabilidade entre versões e suporte         10
  C7  fit com pilha e padrões existentes           10
```

### 3. Matriz (nota 1 a 5; cada nota cita evidência)

```
candidata            C1  C2  C3  C4  C5  C6  C7   total
A (pilha atual)       3   5   5   5   4   5   5    4,45
B (consolidada nova)  4   3   3   4   4   4   3    3,60
C (inovadora)         5   2   2   2   2   2   2    2,60

total = soma(nota * peso) / 100

análise de sensibilidade: C1 sobe para peso 40, demais pesos * 0,75
  A = 4,09   B = 3,70   C = 3,20  -> a ordem se mantém; a decisão não depende do peso de C1
decisão: A ou B conforme a prova de conceito do ponto de maior incerteza
```

### 4. Prova de conceito

```
hipótese:      "B atende p95 < 200 ms com 50 M eventos e 100 consultas/s"
dados:         amostra anonimizada da produção, volume 1x e 3x
critério de saída:
  passa  -> p95 < 200 ms em 3x, operação documentada, restauração de backup < 1 h
  falha  -> qualquer meta violada, ou equipe não opera sem ajuda externa
prazo:         3 semanas; responsável: P; revisão com operação
estado final:  descartável; nada do PoC vai para produção
```

### 5. Registro da decisão (resumo de ADR)

```
decisão:        adotar B em modo piloto, escopo = auditoria
estágio:        "testar"; patrocinador: gerente G (responde por desinvestir)
orçamento:      consome 1 unidade de inovação da área
consequências:  + consulta histórica atende meta; - segunda tecnologia a operar
saída:          exportação em formato aberto testada; custo estimado = N semanas
gatilhos de reavaliação:
  - 2 incidentes graves atribuídos a B em 6 meses
  - fornecedor/mantenedor muda licença ou ciclo de suporte
  - equipe com < 2 pessoas capazes de operar
  - custo total > 1,5x da estimativa
  - alternativa passa a ter ganho de ordem de grandeza em C1 ou C2
  - fim do prazo do piloto (revisão obrigatória em 6 meses)
```

### 6. Governança do portfólio (esquema)

```
portfólio[tecnologia] = { escopo, estágio ∈ {adotar, testar, avaliar, evitar},
                          dono, patrocinador, adr, data_revisão }
regras:
  - sistema novo só usa tecnologia em {adotar} ou {testar com patrocinador}
  - {evitar}: proibido em sistema novo; existentes seguem plano de migração
  - exploração: máximo K simultâneas; cada uma com critério de adoção e prazo
  - exceção: dono + prazo + plano (converter para adotar ou aposentar)
  - revisão em cadência fixa; ADRs com gatilho disparado são reabertos
```

### Resposta às perguntas-chave

- **Como estruturar uma comparação que resista a preferências?** Requisitos escritos primeiro, portões eliminatórios, critérios e pesos congelados antes de pontuar, notas com evidência, análise de sensibilidade, revisão por pares e decisão por princípios documentados.
- **Critérios esquecidos?** Operação, contratação e treinamento, estabilidade entre versões, suporte, licenciamento e custo/facilidade de saída.
- **Prova de conceito que reduz incerteza?** Uma hipótese concentrada no ponto de maior incerteza, dados representativos, critério de saída escrito antes, prazo curto, resultado negativo aceito e descarte declarado.
- **Quanto de novidade a equipe absorve?** Pouco: tratar como orçamento finito (da ordem de três apostas incomuns por organização jovem), com uma novidade por projeto e custo de aprendizado explícito.
- **Governar a diversidade?** Portfólio por estágio de adoção, caminho padronizado, limite de explorações simultâneas, exceção com dono e prazo, e revisão periódica.
- **Sinais de reavaliação?** Incidentes recorrentes, perda de mantenedor ou mudança de licença/suporte, queda de pessoas capazes de operar, custo acima do estimado, surgimento de alternativa com ganho de ordem de grandeza, mudança nos requisitos e fim do prazo do piloto.

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 1 (What Is Software Engineering?) — https://abseil.io/resources/swe-book/html/ch01.html — embasa: custo de pessoal e demais custos nas decisões, decisão por evidência medida, decisões revisadas quando os dados mudam, custo de forks e dependências, escala de migrações.
- Geoffrey Moore, *Crossing the Chasm* (não aberto: citado por conhecimento consolidado; cap. 1-2 sobre ciclo de adoção e a lacuna entre adotantes iniciais e maioria inicial) — resumo aberto em https://en.wikipedia.org/wiki/Crossing_the_Chasm — embasa: segmentos do ciclo de adoção, lacuna, pragmáticos e "produto completo".
- Nassim Nicholas Taleb, *Antifragile* (2012) (não aberto: citado por conhecimento consolidado; a atribuição do nome "efeito Lindy" e o resumo da ideia foram lidos na Wikipedia; o texto do próprio Taleb publicado em plataforma de blogs retornou acesso negado) — embasa: efeito Lindy para coisas não perecíveis.
- Neal Ford, Mark Richards, *Fundamentals of Software Architecture* (não aberto: citado por conhecimento consolidado; capítulos sobre decisões arquiteturais e análise de trade-offs) — a página da editora retornou acesso negado e o conteúdo não foi aberto — embasa: tratar a escolha como trade-off registrado e justificado (a regra deve ser lida também nas fontes abertas abaixo).

**Artigos/papers**

- LinkedIn Engineering, "Evaluating language adoption at scale" — https://www.linkedin.com/blog/engineering/accessibility/language-adoption — embasa: critérios de avaliação (produtividade, interoperabilidade, escalabilidade, estabilidade de atualizações, ecossistema, maturidade da comunidade, contratação e treinamento) e medição por simulação.
- Zalando Engineering, "Technology Choices at Zalando - Updating our Tech Radar Process" — https://engineering.zalando.com/posts/2020/07/technology-choices-at-zalando-tech-radar-update.html — embasa: estágios do portfólio, patrocinador responsável por desinvestir, critérios de promoção a adotar, decisão por princípios e não por preferência.
- Toby Ord, "The Lindy Effect" (arXiv:2308.09045, agosto de 2023; só o resumo e os metadados foram abertos) — https://arxiv.org/abs/2308.09045 — embasa: o efeito como tendência estatística de passados longos terem futuros esperados longos, condições matemáticas em que vale, confirmação experimental em algumas categorias e não em outras.

**Blogs**

- Dan McKinley, "Choose Boring Technology" — https://mcfunley.com/choose-boring-technology — embasa: orçamento de inovação, desconhecidos conhecidos e desconhecidos, perguntas antes de adotar, compromisso de aposentar o substituído, opção "menos ruim" no conjunto.
- Will Larson, "Magnitudes of exploration" — https://lethain.com/magnitudes-of-exploration/ — embasa: padronizar versus explorar, ganho de ordem de grandeza, critérios de adoção definidos, limite de explorações simultâneas, migrar ou aposentar por completo.

**Sites/guias de referência**

- Dan McKinley, Boring Technology Club — https://boringtechnology.club — embasa: orçamento de cerca de três apostas, minimizar custo menos benefício, conjunto mínimo de tecnologias, processo de escolha em seis passos.
- Wikipedia, "Lindy effect" — https://en.wikipedia.org/wiki/Lindy_effect — embasa: definição (vida futura de coisa não perecível proporcional à idade), distinção entre perecível e não perecível, nome dado por Taleb em *Antifragile* (2012), origem em 1964 e uso de Mandelbrot como ideia distinta, base em distribuição de potência e ressalvas.
- Thoughtworks, Technology Radar — https://www.thoughtworks.com/radar — embasa: anéis (adotar, testar, avaliar, cautela), quadrantes e movimento entre anéis.
- Thoughtworks, Build your own Radar — https://www.thoughtworks.com/radar/byor — embasa: montar radar próprio como conversa organizacional e revisão do portfólio.
