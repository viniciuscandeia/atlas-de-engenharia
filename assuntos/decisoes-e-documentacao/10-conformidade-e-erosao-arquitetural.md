---
assunto: decisoes-e-documentacao
topico: conformidade-e-erosao-arquitetural
resumo: "Como medir e fechar a distância entre a arquitetura pretendida, a documentada e a implementada: recuperar a arquitetura real, compará-la ao modelo, conter a erosão e revisar a saúde periodicamente."
quando_ler: "ao assumir um sistema existente, ao suspeitar que o código não segue mais o desenho, ao definir fronteiras impostas ou ao planejar uma revisão periódica de saúde da arquitetura"
relacionados: [decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/04-fundamentos-de-documentacao-de-arquitetura, decisoes-e-documentacao/07-documentacao-viva-e-docs-como-codigo, decisoes-e-documentacao/08-arquitetura-evolutiva, decisoes-e-documentacao/09-fitness-functions, decisoes-e-documentacao/11-debito-tecnico-conceito-e-taxonomia, decisoes-e-documentacao/12-gestao-de-debito-tecnico, arquitetura-e-estilos, design-de-codigo]
---
# Conformidade e erosão arquitetural

## Conceitos

**Três arquiteturas coexistem em todo sistema vivo.**

- **Pretendida**: o que as decisões e as restrições queriam produzir (fronteiras, direção de dependências, responsabilidades).
- **Documentada**: o que diagramas, registros de decisão e textos afirmam hoje. Pode estar defasada em relação à pretendida e à implementada.
- **Implementada**: o que o código, a configuração e o comportamento em execução realmente fazem. É a única que produz custo e risco.

A **conformidade** é a medida da distância entre a implementada e a pretendida. Conferir conformidade é comparar, de forma sistemática, as relações que existem de fato (chamadas, importações, acessos a dados, mensagens trocadas) com as relações que o modelo permite ou exige.

**Erosão** é a divergência acumulada entre a arquitetura implementada e a pretendida, em que mudanças violam princípios arquiteturais e degradam qualidades como manutenibilidade, desempenho e vida útil. A literatura usa muitos sinônimos (decadência, degeneração, degradação, apodrecimento); os desenvolvedores preferem "erosão".

**Deriva** (drift) é, na definição clássica, a mudança que não viola explicitamente a arquitetura, mas a torna menos clara, ao ignorar a intenção: o sistema se afasta do desenho sem nenhuma regra quebrada, porque a regra nunca foi explícita ou o desenho ficou ambíguo. Erosão = violação de regra existente; deriva = perda de aderência à intenção por insensibilidade a ela.

> Nota (posição minoritária): a maior parte dos estudos e dos profissionais usa erosão e deriva como sinônimos para "implementação divergiu do desenho". Use a distinção apenas quando ela mudar a ação: violação detectável de regra explícita pede correção ou exceção formal; deriva pede explicitar a intenção que faltava.

**Por que acontece.** Estudos empíricos com desenvolvedores apontam causas técnicas e não técnicas, e as não técnicas pesam tanto quanto as técnicas:

- Mudanças arquiteturais inadequadas (a causa mais citada), falhas no desenho original, acúmulo de débito técnico, complexidade crescente, falta de manutenção.
- Desconexão entre quem projeta e quem implementa: ninguém monitora a implementação, desenvolvedores não participam do desenho ou o papel de arquiteto não existe.
- Evaporação de conhecimento (rotatividade, perda da justificativa das decisões), falta de comunicação, falta de habilidade gerencial, pressão de prazo e de negócio, mudança de requisitos.
- Forças estruturais clássicas da "grande bola de lama": prazo, custo (arquitetura paga devagar), falta de experiência no domínio (as fronteiras certas só aparecem depois de aprender), invisibilidade da estrutura interna para quem decide, mudança que corta as premissas originais e escala.

**Sintomas** (o que se observa antes do colapso): dependências cíclicas e acoplamento crescente entre elementos que deveriam ser separados; camadas e encapsulamento furados "por desempenho"; código morto ou sobreposto; bibliotecas obsoletas; mudanças simples que quebram partes distantes; estimativas inflando; defeitos de regressão; dificuldade de integrar pessoas novas; aumento de rotatividade.

**Custo.** Queda de produtividade (cada atalho acelera hoje e retarda toda mudança futura, e o custo é composto), mais defeitos, qualidades de execução degradadas (confiabilidade, desempenho), refatorações caras e, no limite, reescrita. Segundo a hipótese da resistência do design (ver [08](./08-arquitetura-evolutiva.md)), cortar qualidade interna só compensa por algumas semanas; é juízo de experiência, não medição.

**Recuperação da arquitetura.** Conjunto de métodos para extrair informação arquitetural de representações de baixo nível, normalmente agrupando entidades de código (arquivos, classes, funções) em subsistemas. Abordagens estáticas (código, manifestos de build, esquemas) são a base; em código com forte polimorfismo e ligação dinâmica, a análise dinâmica (traços de execução, telemetria, mapa de chamadas observado) é indispensável. Uma terceira fonte é o histórico de versionamento, que mostra como o sistema é de fato alterado.

**Modelo de reflexão** (reflexion model). Técnica de comparação em quatro passos:

1. O engenheiro escolhe um **modelo de alto nível** parcial (módulos e interações esperadas).
2. Extrai um **modelo-fonte** do código (chamadas, referências a dados), por análise estática ou dinâmica.
3. Define um **mapeamento** de entidades de código para módulos do modelo.
4. Uma ferramenta calcula o resultado e rotula cada interação como **convergência** (esperada e presente), **divergência** (presente e não esperada) ou **ausência** (esperada e não encontrada).

Cada aresta resume N interações de código, e o engenheiro abre qualquer uma para ver as chamadas concretas. O processo é iterativo (começa com mapeamento grosso, refina), parcial (só o que importa para a tarefa) e barato (modelos úteis em poucas horas, no relato original).

**Acoplamento por mudança conjunta** (change coupling, acoplamento temporal). Módulos que mudam juntos repetidamente, nos mesmos commits ou em janela curta, estão acoplados mesmo sem dependência estática. Revela dependências implícitas (duplicação, produtor-consumidor, responsabilidade deslocada, acoplamento entre linguagens ou entre serviços) que a análise de código não vê. Combinado a **pontos quentes** (hotspots: alta frequência de mudança sobreposta a alta complexidade), prioriza onde gastar atenção escassa.

**Estratégias de controle** (agrupadas pela literatura em minimizar, prevenir e reparar): conformidade orientada a processo, gestão da evolução da arquitetura, imposição do desenho, ligação arquitetura-implementação, autoadaptação e restauração (recuperação, descoberta e reconciliação). Conclusão dominante: nenhuma estratégia sozinha resolve; combine.

## Regras

1. **DEVE** tratar a arquitetura implementada como fonte de verdade sobre o que o sistema faz, e a pretendida como fonte de verdade sobre o que ele deveria fazer. Porque: confundir as duas esconde a distância que se quer medir.
2. **DEVE** tornar as regras arquiteturais explícitas e verificáveis (direção de dependências, quem pode acessar quais dados, quais fronteiras não se cruzam) antes de falar em conformidade. Porque: sem regra explícita não há violação detectável, só deriva.
3. **DEVE** impor as fronteiras mais importantes automaticamente no pipeline de entrega (falha de build ou de revisão ao introduzir dependência proibida). Porque: fronteira apenas documentada é erodida por pressão de prazo; fronteira imposta exige decisão consciente para ser rompida. O catálogo e a automação dessas verificações estão em [Fitness functions arquiteturais](./09-fitness-functions.md).
4. **DEVE** começar a recuperação de arquitetura de um sistema desconhecido com uma pergunta concreta (que fronteira, que subsistema, que decisão) e um modelo parcial. Porque: recuperar tudo é caro, rende diagrama que ninguém usa e envelhece antes do uso.
5. **DEVE** combinar ao menos duas fontes de evidência da arquitetura real: estrutura estática, comportamento em execução e histórico de mudanças. Porque: cada uma tem ponto cego (estática não vê ligação dinâmica; execução cobre só os caminhos exercitados; histórico não mostra dependência que nunca mudou).
6. **DEVE** classificar cada divergência encontrada em uma de três saídas: corrigir o código, corrigir o modelo ou a decisão, ou registrar exceção temporária com dono e prazo. Porque: divergência sem destino vira ruído e é ignorada.
7. **DEVE** atualizar a decisão (e o registro dela) quando a realidade estiver certa, isto é, quando a divergência representa uma solução melhor ou um requisito novo que o desenho não previa. Porque: forçar o código de volta a um modelo obsoleto desperdiça trabalho e destrói a confiança na documentação. Ver [Registros de decisão de arquitetura](./03-registros-de-decisao-de-arquitetura.md).
8. **DEVE** registrar violações aceitas como débito arquitetural rastreável, com custo estimado e condição de pagamento. Porque: pressão de prazo é legítima quando monitorada; o dano vem da violação invisível. Inventário e priorização em [Gestão de débito técnico](./12-gestao-de-debito-tecnico.md).
9. **DEVERIA** medir tendência, não valor absoluto: contagem de violações, ciclos de dependência e acoplamento normalizados pelo tamanho do código, comparados entre versões. Porque: o código cresce, e o ponto em que a curva começa a piorar indica a mudança que causou a degradação.
10. **DEVERIA** realizar revisão periódica de saúde da arquitetura em cadência fixa e disparos por evento (ver Decisões). Porque: erosão é gradual e nenhuma mudança isolada parece grave.
11. **DEVERIA** envolver arquitetos na revisão de mudanças que tocam fronteiras, e desenvolvedores na explicação das decisões. Porque: a desconexão entre quem desenha e quem implementa é uma das principais causas relatadas.
12. **DEVERIA** usar o mapeamento do modelo de reflexão como artefato versionado junto ao código. Porque: ele é a ponte executável entre o modelo e o código e permite repetir a comparação a cada mudança.
13. **DEVERIA** tratar acoplamento por mudança conjunta entre unidades supostamente independentes (módulos, serviços, repositórios) como candidato a violação de fronteira. Porque: indica dependência implícita que o grafo de chamadas não mostra.
14. **EVITAR** reescrita total como resposta a erosão. Porque: é o último recurso, caro e de alto risco; isolar a parte ruim atrás de uma interface e reparar de forma incremental costuma bastar.
15. **EVITAR** depender só de revisão de código manual como defesa. Porque: funciona em equipe pequena e perde eficácia com escala e rotatividade.
16. **EVITAR** relatório de recuperação sem consumidor. Porque: análise que não alimenta decisão, regra imposta ou meta de correção não reduz a distância.
17. **EVITAR** corrigir sintomas de dependência (mover classes, renomear pacotes) sem entender a causa (fronteira mal desenhada, responsabilidade no lugar errado). Porque: o acoplamento reaparece.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sistema herdado sem documentação confiável | Recuperar arquitetura com pergunta delimitada: estrutura estática primeiro, depois execução e histórico de mudanças; registrar o resultado como modelo parcial | Se há modelo atual e confiável, pule a recuperação e vá direto à comparação |
| Há modelo pretendido (mesmo informal) e se quer saber a distância | Montar modelo de reflexão: modelo de alto nível, mapeamento, extração, cálculo de convergências, divergências e ausências | Sem modelo, derive um do código recuperado, revise com quem conhece o sistema e só então compare |
| Divergência encontrada e a regra violada ainda é válida | Corrigir o código (ou isolar o trecho atrás de interface, se a correção for grande) e impor a regra automaticamente | Se a regra deixou de fazer sentido, ver a linha seguinte |
| Divergência encontrada e a implementação é a melhor solução | Atualizar o modelo e o registro de decisão; remover a regra obsoleta | Se não está claro, abrir decisão explícita antes de mexer em código ou modelo |
| Ausência (interação esperada que não existe) | Verificar se a funcionalidade foi removida, nunca implementada ou contornada por outro caminho; corrigir o modelo ou o código conforme o caso | Se é dependência opcional, remova-a do modelo |
| Divergência aceita por prazo | Registrar exceção com dono, prazo, custo e gatilho de revisão; incluir no inventário de débito | Sem prazo nem dono, trate como violação e corrija |
| Violações existentes numerosas ao introduzir imposição automática | Congelar o estado atual (linha de base), impedir novas violações e reduzir as antigas por meta | Impor tudo de uma vez só se o número for pequeno; do contrário o build quebra e a regra é desligada |
| Unidades "independentes" mudam sempre juntas | Investigar: fusão, extração de módulo comum, correção de contrato ou fronteira mal traçada | Se a mudança conjunta é esperada (contrato e consumidor), isole e documente o acoplamento |
| Escolher cadência de revisão de saúde | Revisão leve contínua (verificações automáticas a cada mudança) + revisão trimestral ou semestral de tendências + disparo por evento (grande mudança de requisitos, saída de pessoa-chave, incidente ligado à estrutura, antes de projeto grande) | Se o sistema é pequeno e estável, semestral ou anual bastam |
| Estrutura tão degradada que cada mudança é arriscada | Restaurar em passos: testes de caracterização, isolar camada anticorrupção, extrair fronteiras uma a uma | Reescrita só se o custo de reparo superar o de reconstrução e houver paridade verificável |
| Decomposição de monolito é a proposta | Ver [arquitetura e estilos](../arquitetura-e-estilos/); aqui, só confirme que a fronteira desejada pode ser imposta antes de distribuir | — |

> Nota (posição minoritária): parte dos profissionais defende que agilidade e arquitetura emergente aumentam o risco de erosão (a mudança contínua sem orientação arquitetural acumula decisões locais incoerentes). A posição dominante é que o problema não é o método, é a ausência de verificação contínua da arquitetura; por isso a recomendação é imposição automática e revisão periódica, não abandono da evolução incremental. Ver [Arquitetura evolutiva](./08-arquitetura-evolutiva.md).

## Checklist
**Ao planejar**

- [ ] As regras arquiteturais relevantes estão escritas de forma verificável (quem depende de quem, o que é proibido).
- [ ] Cada regra tem dono e um mecanismo de verificação ou uma data para criá-lo.
- [ ] O modelo pretendido existe, mesmo que parcial, e está versionado junto ao código.
- [ ] Há um mapeamento de modelo para código, também versionado.
- [ ] A cadência da revisão de saúde está definida (contínua, periódica, por evento) e tem responsável.
- [ ] Há política de exceção: quem aprova, prazo máximo, onde se registra.
- [ ] Para sistema herdado: definida a pergunta que a recuperação responde e as fontes de evidência (estática, execução, histórico).

**Ao revisar**

- [ ] Rodou a comparação modelo × código e todas as divergências e ausências têm destino (corrigir código, corrigir modelo, exceção).
- [ ] Nenhuma exceção está vencida ou sem dono.
- [ ] A tendência (violações, ciclos, acoplamento normalizado) está estável ou melhorando; piora tem causa identificada.
- [ ] Mudanças recentes que cruzaram fronteiras passaram por revisão arquitetural.
- [ ] Pares de unidades com mudança conjunta frequente foram analisados.
- [ ] Os pontos quentes (mudança frequente + complexidade) têm plano.
- [ ] Diagramas e registros de decisão ainda refletem a implementação, ou foram atualizados na revisão.
- [ ] Os sintomas de equipe (estimativas inflando, regressões, dificuldade de integrar pessoas) foram considerados junto aos números.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Diagrama de arquitetura "oficial" que ninguém na equipe reconhece | Recuperar a arquitetura real, comparar e reconciliar; gerar diagramas a partir do código quando possível ([Documentação viva](./07-documentacao-viva-e-docs-como-codigo.md)) |
| Regra de camadas só no documento; o código tem dependências cruzadas e ciclos | Impor a regra no pipeline com linha de base e redução gradual |
| Verificação de conformidade desligada "só dessa vez" e nunca religada | Exceção formal com prazo, em vez de desligar a verificação |
| Violação "temporária" sem dono ou data | Registrar como débito com custo e gatilho; vencimento obrigatório |
| Recuperação de arquitetura feita uma vez, em grande escala, e arquivada | Recuperação sob demanda, parcial e repetível; mapeamento versionado |
| Reforçar o modelo antigo mesmo quando a implementação divergente é melhor | Atualizar a decisão e o modelo; registrar a mudança de decisão |
| Número absoluto de violações como único indicador | Normalizar por tamanho e acompanhar a tendência entre versões |
| Ignorar histórico de mudanças e olhar só dependências estáticas | Analisar mudança conjunta e pontos quentes para achar acoplamento implícito |
| Dar toda a responsabilidade ao arquiteto, sem envolver quem implementa | Compartilhar regras e justificativas; revisão de fronteiras como prática da equipe |
| Fachada que esconde a bagunça e nunca é limpa | Usar a fachada como isolamento transitório com plano de reparo |
| Reescrita completa sem paridade verificável | Reparo incremental com testes de caracterização; reescrita só como último recurso |
| Revisão de saúde só depois de um incidente | Cadência fixa mais disparos por evento |
| Cada divergência tratada como "bug do código" | Triagem em três saídas (código, modelo, exceção) |

## Exemplo agnóstico

Modelo pretendido e mapeamento (pseudocódigo declarativo, versionado com o código):

```
modelo:
  componentes: [interface, aplicacao, dominio, persistencia]
  permitido:
    interface   -> aplicacao
    aplicacao   -> dominio
    aplicacao   -> persistencia
    persistencia-> dominio
  proibido:
    dominio     -> (qualquer outro)
    interface   -> persistencia

mapeamento:
  "src/ui/**"        -> interface
  "src/app/**"       -> aplicacao
  "src/domain/**"    -> dominio
  "src/storage/**"   -> persistencia
```

Cálculo de reflexão (esboço):

```
fonte  = extrair_dependencias(codigo)             # estático; complementar com traços de execução
reais  = agregar(fonte, mapeamento)               # arestas componente -> componente, com contagem
         sem arestas de um componente para ele mesmo

para cada aresta em reais:
  se aresta em modelo.permitido:   marcar CONVERGENCIA
  senão:                           marcar DIVERGENCIA   # + lista de chamadas concretas
para cada aresta em modelo.permitido:
  se aresta nao em reais:          marcar AUSENCIA
```

Triagem e linha de base:

```
para cada divergencia:
  decidir: corrigir_codigo | atualizar_modelo_e_decisao | excecao(dono, prazo, custo)

linha_base = divergencias_aceitas_hoje
no_pipeline:
  falhar se existir divergencia fora da linha_base
  falhar se linha_base contiver divergencia que já não existe   # obriga a encolher
  falhar se excecao vencida
  relatar: total_de_violacoes / mil_linhas, ciclos, tendencia vs versao_anterior
```

Mudança conjunta (histórico de versionamento):

```
para cada par (A, B) de unidades:
  conjuntas = commits que tocam A e B na janela
  grau = conjuntas / min(commits_de_A, commits_de_B)
  ignorar pares com poucas revisões
  se grau alto e nao existe aresta A->B no modelo:
      sinalizar como dependência implícita para investigação
```

Revisão periódica (pauta curta):

```
1. tendência de violações, ciclos e acoplamento normalizado
2. exceções vencidas ou prestes a vencer
3. pontos quentes e pares com mudança conjunta
4. decisões que a implementação já superou -> atualizar registros
5. sintomas de equipe: estimativas, regressões, integração de pessoas
6. saída: lista de ações com dono e prazo
```

## Referências

**Livros**

- Adam Tornhill, *Your Code as a Crime Scene* (e *Software Design X-Rays*), capítulos sobre pontos quentes e acoplamento temporal — (não aberto: citado por conhecimento consolidado; as ideias de acoplamento por mudança conjunta e pontos quentes foram confirmadas no artigo do próprio autor abaixo) — embasa: análise comportamental do histórico de versionamento.
- Neal Ford, Rebecca Parsons, Patrick Kua, Pramod Sadalage, *Building Evolutionary Architectures*, capítulos sobre fitness functions e governança — (não aberto: citado por conhecimento consolidado) — embasa: verificação automatizada de propriedades arquiteturais; confirmado em parte pela prática de imposição relatada em Li et al.
- Len Bass, Paul Clements, Rick Kazman, *Software Architecture in Practice*, capítulos sobre documentação e avaliação de arquitetura — (não aberto: citado por conhecimento consolidado) — embasa: relação entre arquitetura documentada e implementada.

**Artigos/papers**

- Gail Murphy, David Notkin, Kevin Sullivan, *Software Reflexion Models: Bridging the Gap Between Source and High-Level Models* (1995) — https://cs.ubc.ca/~murphy/papers/rm/fse95.html — embasa: o modelo de reflexão como comparação entre modelo de alto nível e código.
- Gail Murphy, *The Software Reflexion Model Technique* (página do autor) — https://www.cs.ubc.ca/~murphy/software/rmtool/rms.html — embasa: convergência, divergência e ausência; mapeamento; iteração e uso parcial.
- Ruiyin Li, Peng Liang, Mohamed Soliman, Paris Avgeriou, *Understanding Architecture Erosion: The Practitioners' Perceptive* (2021) — https://arxiv.org/pdf/2103.11392 — embasa: termos, causas técnicas e não técnicas, sintomas, práticas de detecção (matriz de dependências, conformidade, monitoramento, tendência de smells) e medidas de controle.
- Lakshitha de Silva, Dharini Balasubramaniam, *Controlling software architecture erosion: A survey* (Journal of Systems and Software, 2012), resumo — https://research-portal.st-andrews.ac.uk/en/publications/controlling-software-architecture-erosion-a-survey/ — embasa: estratégias de minimizar, prevenir e reparar; nenhuma estratégia isolada basta.
- Brian Foote, Joseph Yoder, *Big Ball of Mud* — https://www.laputan.org/mud/ — embasa: forças que produzem estrutura degradada (prazo, custo, experiência, visibilidade, mudança, escala) e padrões de contenção e reconstrução.
- Perry, Wolf, *Foundations for the Study of Software Architecture* (1992) — (não aberto: citado por conhecimento consolidado; é a origem dos termos erosão e deriva, e é referenciado em Li et al.) — embasa: distinção clássica entre erosão e deriva.

**Blogs**

- Adam Tornhill, *Code as a Crime Scene* (artigo) — https://www.adamtornhill.com/articles/crimescene/codeascrimescene.htm — embasa: acoplamento por mudança conjunta, pontos quentes, arquitetura a partir do histórico de versionamento.
- Martin Fowler, *Is High Quality Software Worth the Cost?* — https://martinfowler.com/articles/is-quality-worth-cost.html — embasa: custo composto de atalhos (cruft) e curto horizonte em que cortar qualidade interna compensa.

**Sites/guias de referência**

- Wikipédia, *Software architecture recovery* — https://en.wikipedia.org/wiki/Software_architecture_recovery — embasa: definição de recuperação de arquitetura; papel da análise estática e dinâmica.
