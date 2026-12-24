---
assunto: planejamento-e-requisitos
topico: riscos-premissas-e-incertezas
resumo: Como identificar e priorizar riscos técnicos, registrar e validar premissas, reduzir incerteza com spikes e provas de conceito, e decidir quando parar de planejar e construir.
quando_ler: ao fechar o plano técnico inicial, ao escolher quanto de projeto antecipado fazer, ao notar que o plano depende de algo não verificado (volume, integração, tecnologia nova, capacidade do time) ou antes de comprometer prazo e arquitetura.
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/02-atributos-de-qualidade, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, planejamento-e-requisitos/16-arquitetura-minima-viavel, planejamento-e-requisitos/17-estimativa, planejamento-e-requisitos/18-priorizacao-de-escopo, planejamento-e-requisitos/19-roadmap-incremental, decisoes-e-documentacao, testes-e-qualidade]
---
# Riscos, premissas e incertezas no planejamento técnico

## Conceitos

**Por que a técnica existe.** Todo plano técnico contém afirmações não verificadas ("o volume será X", "a integração aceita Y", "o time domina Z"). Se uma delas é falsa e foi descoberta tarde, o custo é retrabalho de arquitetura ou projeto cancelado. Planejar com base em risco consiste em localizar essas afirmações, medir o quanto cada uma ameaça o projeto e gastar esforço de projeto e investigação apenas onde há ameaça relevante. É o oposto de dois extremos: projeto antecipado exaustivo e nenhum projeto antecipado.

### Vocabulário

- **Risco.** Evento ou condição incerta que, se ocorrer, prejudica o resultado. Formulação operacional: *risco = probabilidade percebida de falha × impacto percebido*. "Percebido" importa: a incerteza entra na conta, de modo que algo nunca testado é percebido como mais arriscado do que algo analisado ou testado, mesmo que na realidade seja igual. Aplicar análise ou teste reduz a incerteza e, portanto, o risco percebido.
- **Problema.** Risco que já ocorreu. Risco é um problema que ainda não aconteceu. Gerir risco é planejar a correção enquanto o problema ainda é hipotético; o oposto é gestão de crise, em que a resposta é improvisada depois do fato.
- **Premissa.** Afirmação aceita como verdadeira para que o plano funcione, ainda sem evidência suficiente. Toda premissa de alto impacto e baixa confiança é um risco candidato. Requisito, inclusive o de atributo de qualidade, também é hipótese sobre valor e deve poder ser testado.
- **Incerteza.** Falta de conhecimento sobre o que é verdadeiro ou o que vai acontecer. Pode ser reduzida investigando.
- **Incógnita conhecida (known unknown).** Lacuna que o time reconhece ("não sabemos se o provedor externo suporta 500 requisições por segundo"). Cabe na gestão de risco convencional: vira risco ou premissa registrada.
- **Incógnita desconhecida (unknown unknown).** Lacuna que o time não reconhece. Muitas são *conhecíveis*: ninguém se deu ao trabalho de procurar. Técnicas de reconhecimento dirigido convertem parte delas em incógnitas conhecidas; o restante exige estrutura que tolere surpresa (entrega incremental, reversibilidade, folga).
- **Risco de engenharia × risco de gestão.** Risco de engenharia: "o componente pode não escalar até 1000 usuários", "o parser das respostas pode estar incorreto", "o sistema funciona, mas qualquer mudança o quebra". Risco de gestão: "líder técnico sai", "necessidade do cliente não compreendida". Só técnicas de engenharia mitigam risco de engenharia, e só técnicas de gestão mitigam risco de gestão.
- **Risco técnico × risco não técnico.** Técnico: pensar mal o problema, falhar em coordenar times em torno de uma tarefa de engenharia compartilhada. Não técnico: prazo de chegada ao mercado, construir a coisa errada.
- **Exposição ao risco (RE).** Probabilidade de um resultado insatisfatório × perda causada. **Alavancagem da redução de risco**: queda de exposição obtida por unidade de custo da ação de mitigação. Serve para comparar ações candidatas: faça primeiro as de maior alavancagem.
- **Indicador de transição (gatilho).** Sinal observável que antecede a materialização do risco (o equivalente a tropas se concentrando na fronteira antes de uma invasão). Todo risco gerido deve ter um; alguns indicadores são mais úteis que outros, e o melhor é o mais cedo viável.
- **Mitigação.** Trabalho feito *antes* do ponto de transição para manter a correção possível depois (manter opções abertas). Custa tempo e dinheiro e pode se mostrar desnecessária; isso é inerente e deve ser dito de antemão.
- **Contingência.** Ação corretiva predefinida, disparada quando o indicador de transição aparece. Ações que podem esperar ficam como contingência; as que precisam de antecedência viram mitigação.

### Modelo dirigido por risco (risk-driven)

O volume de arquitetura e projeto deve ser proporcional ao risco de falha. Ciclo de três passos, aplicável a qualquer processo (cascata, iterativo ou ágil), que orienta apenas o projeto arquitetural, não o ciclo de vida inteiro:

1. **Identificar e priorizar riscos.**
2. **Selecionar e aplicar técnicas** que os reduzam.
3. **Avaliar a redução de risco** e perguntar: "o risco está mitigado e posso começar (ou retomar) a codificar?"

Uma formulação em cinco passos (achar, priorizar, escolher técnicas, aplicar, avaliar eficácia) descreve o mesmo ciclo. Critério de parada: fazer arquitetura *até que o risco de falha técnica fique abaixo dos riscos não técnicos* (prazo, construir a coisa certa). Nunca se elimina o risco de engenharia: tempo e custo também são riscos, e eliminar todo risco técnico atrasaria o projeto de modo inaceitável.

Efeito prático: a profundidade varia por região do sistema. O que tem risco alto recebe modelo detalhado, análise ou protótipo; o que tem risco baixo fica esboçado ou ausente. Exemplo de contraste: o componente exposto a usuários externos tem riscos de usabilidade e segurança; o componente interno de processamento tem riscos de vazão e escala. Cada um pede técnicas diferentes, não o mesmo gabarito.

### Origem em processo iterativo dirigido por risco

O modelo em espiral de Boehm já trata risco como motor do processo: cada ciclo considera as condições de sucesso das partes interessadas críticas, avalia alternativas, identifica e resolve riscos da abordagem escolhida e obtém compromisso para o ciclo seguinte. O risco determina o nível de esforço (quanta especificação, quanto protótipo) e até o modelo de processo: cascata, incremental e prototipação são casos particulares que servem a certos padrões de risco. Concepções erradas comuns: espiral não é sequência de incrementos em cascata, nem exige executar toda atividade na ordem do diagrama.

### Famílias de técnicas de redução de incerteza (do mais barato ao mais caro)

| Técnica | Pergunta que responde | Artefato | Destino |
|---|---|---|---|
| Análise ou modelo parcial (vazão, latência, dependências, consistência) | "A conta fecha no papel?" | Planilha, diagrama, modelo | Documentado |
| Consulta a fonte (documentação do fornecedor, referência de quem já usou, benchmark público) | "Alguém já resolveu isto nestas condições?" | Nota com evidência | Documentado |
| **Spike** | "Conseguimos X? Como? Quanto custa?" | Conhecimento, nota de decisão | Código descartado |
| **Prova de conceito (PoC)** | "A abordagem funciona na nossa condição crítica?" | Fatia mínima executável com medição | Descartado ou promovido |
| **Protótipo descartável** | "É isto que o usuário precisa? A interação funciona?" | Experiência simulada | Descartado |
| **Esqueleto ambulante / fatia fina de ponta a ponta** | "A arquitetura sustenta o fluxo real em ambiente parecido com produção?" | Código de qualidade de produção | Mantido e evoluído |
| **Estudo de viabilidade técnica** | "Vale tentar? Há alternativa viável a custo aceitável?" | Relatório curto com recomendação | Entrada de decisão |

- **Spike**: atividade de tempo fixo para o time aprender sobre algo. Não entrega capacidade; entrega conhecimento. Por ter tempo fixo, limita o investimento: ao fim do tempo o time decide (inclusive investir mais tempo em aprender). Variantes: *técnico* (efeito de nova tecnologia na implementação atual, a mais comum) e *funcional* (como uma funcionalidade interage com o sistema).
- **Prova de conceito**: prova ou refuta uma hipótese específica de viabilidade com o mínimo construído. Fatia representativa da capacidade do sistema, não o sistema inteiro, executada em ambiente próximo ao de produção e instrumentada.
- **Protótipo descartável**: serve para aprender e é jogado fora; não vira base do produto. Quando o objetivo é que a fatia permaneça, o nome correto é esqueleto ambulante (ver [arquitetura mínima viável](./16-arquitetura-minima-viavel.md)).
- **Estudo de viabilidade**: reúne análise técnica, análise custo-benefício, protótipo e referência de terceiros para responder se algo no limite da capacidade técnica do time ou da tecnologia é possível. Corresponde à família de técnicas associada ao risco de "esticar as capacidades da área" (ver tabela em Decisões).

## Regras

### Identificação

1. **DEVE** identificar riscos antes de comprometer arquitetura, prazo ou escopo, e repetir a identificação a cada marco de planejamento. Porque: risco descoberto depois do compromisso custa retrabalho; risco novo surge conforme o projeto muda.
2. **DEVE** escrever cada risco de engenharia como cenário de falha testável (condição, estímulo, consequência mensurável), nunca como rótulo de atributo de qualidade. Exemplo: "em pico de carga, usuários percebem latência de interface acima de 5 s" em lugar de "performance". Porque: rótulo vago não orienta técnica nem permite saber se o risco foi reduzido. Ver [cenários de atributos de qualidade](./03-cenarios-de-atributos-de-qualidade.md).
3. **DEVE** começar a busca por riscos nos requisitos difíceis de atingir, sobretudo os de atributo de qualidade ([atributos de qualidade](./02-atributos-de-qualidade/INDICE.md)), e nos pontos em que o projeto foge da norma do seu tipo de sistema. Porque: o mesmo requisito (tempo de reinício de 10 minutos) é irrelevante num sistema administrativo e crítico num sistema hospitalar.
4. **DEVE** cobrir pelo menos três famílias de risco: pessoas (tamanho e habilidades do time, saída de pessoa-chave), processo (clareza do modo de trabalhar, orçamento, eventos externos como mudança regulatória) e tecnologia (atendimento aos atributos de qualidade, estabilidade e maturidade de tecnologias). Porque: risco de engenharia mitigado ignora que o risco real era de pessoas ou de processo.
5. **DEVERIA** usar mais de uma técnica de descoberta combinada (risk storming, pre-mortem, varredura de premissas, checklist de riscos clássicos). Porque: cada técnica enxerga lacunas diferentes e nenhuma esgota o assunto; a lista de riscos não está completa só porque a conversa esgotou.
6. **DEVERIA** usar listas de riscos recorrentes de projetos de software como prompt, não como substituto de raciocínio. Exemplos clássicos: pessoal insuficiente, prazo e orçamento irrealistas, funções ou interface erradas, perfeccionismo, fluxo contínuo de mudança de requisitos, componentes e tarefas de terceiros abaixo do esperado, desempenho em tempo real, esticar a capacidade técnica. Porque: aceleram a descoberta, mas o contexto do projeto decide o que vale.
7. **EVITAR** deixar um único autor produzir a lista de riscos. Porque: a visão individual é subjetiva; riscos percebidos por uma só pessoa são justamente os que mais merecem atenção posterior.

### Priorização

8. **DEVE** pontuar cada risco por probabilidade e impacto numa escala curta (1 a 3 ou 1 a 5) e ordenar pelo produto; registrar também o critério usado. Porque: ordenação explícita permite discutir e revisar; "todos são importantes" não decide nada.
9. **DEVERIA** ordenar também por duas dimensões auxiliares quando a escala numérica não separar os riscos: prioridade para as partes interessadas e dificuldade percebida pelo time. Porque: o que o time acha difícil nem sempre é o que importa para o negócio, e o contrário vale para escolhas de plataforma que o negócio não sabe julgar.
10. **DEVERIA** priorizar ações pela alavancagem (queda de exposição por unidade de custo), não só pela exposição do risco. Porque: um risco enorme e caro de reduzir pode perder para três moderados e baratos.
11. **DEVE** registrar também os itens avaliados e descartados como "não-risco", com o motivo. Porque: evita rediscutir a mesma preocupação a cada reunião.
12. **EVITAR** matrizes formais de risco (classes de severidade e frequência normatizadas) fora de sistemas de alta consequência (segurança de vidas, material perigoso). Porque: o custo do formalismo supera o ganho na maioria dos sistemas.

### Dosagem do projeto antecipado

13. **DEVE** fazer projeto e investigação de arquitetura proporcionais ao risco: nenhum para o que tem risco percebido desprezível, até a convicção razoável de adequação para o que ameaça o projeto. Porque: esforço desconectado do risco (percentual fixo do cronograma, pacote de documentação obrigatório, decisão sempre ad hoc) gasta onde não precisa e falta onde precisa.
14. **DEVE** escolher técnicas pelo risco, usando uma pergunta de cada vez: "qual risco esta técnica reduz e quanto?". Considerar custo de oportunidade: uma técnica útil pode ser a errada agora (se a escolha de tecnologia é o maior risco, prototipe-a em vez de refinar usabilidade). Porque: lista de técnicas disponíveis é maior que o orçamento.
15. **DEVERIA** preferir técnicas que reduzam vários riscos de uma vez. Porque: o orçamento de redução é finito.
16. **DEVERIA** distinguir problemas de *achar* (um projeto que escale, um limite de campo) de problemas de *provar* (todos os casos de uma API, ausência de deadlock). Testar atende melhor o primeiro tipo; análise formal ou revisão sistemática atende o segundo. Porque: usar o tipo errado de técnica gera falsa confiança.
17. **DEVERIA** casar a visão do modelo com o risco: modificabilidade se raciocina na visão de módulos, desempenho na visão de execução, ponto único de falha na visão de alocação, segurança nas visões de implantação e módulos. Porque: modelo que omite o detalhe relevante não responde à pergunta.
18. **DEVERIA** tratar o trabalho de redução de risco como item de backlog priorizado junto com funcionalidades, e resolver riscos pequenos dentro da própria iteração. Porque: risco fora do backlog não recebe tempo.
19. **EVITAR** ignorar um atributo de qualidade porque os requisitos são incertos. Porque: ignorar é uma decisão, e arriscada. Ver [análise de trade-offs](./04-analise-de-trade-offs.md).

### Premissas

20. **DEVE** manter um registro de premissas do plano com: enunciado verificável, impacto se for falsa, confiança atual e evidência existente, dono, forma e prazo de validação, e disposição (validar, mitigar, monitorar ou aceitar). Porque: premissa não nomeada não pode ser validada, monitorada nem contornada.
21. **DEVE** pontuar premissas por impacto e confiança, e calcular o risco como impacto × (escala − confiança), em equipe e com pontuação inicial privada. Porque: a pontuação privada evita ancoragem e a inversão da confiança coloca no topo o que é importante e pouco conhecido.
22. **DEVE** testar primeiro a premissa de maior pontuação e pela via mais rápida (pergunta-guia: qual a forma mais rápida de testar nossa premissa mais arriscada?). Porque: o objetivo é reduzir exposição com o menor custo, não validar tudo.
23. **DEVE** definir, antes de validar, a evidência que confirmaria ou refutaria a premissa e o critério de falha. Porque: teste que não pode falhar não reduz incerteza.
24. **DEVE** revisar o registro de premissas a cada marco e quando houver mudança de contexto. Porque: premissa validada pode deixar de valer.
25. **DEVERIA** colocar quem não é dono da premissa para avaliar a evidência. Porque: o dono tende a ver confirmação onde não há.
26. **EVITAR** registrar toda decisão de projeto como premissa. Porque: o registro vira tão grande quanto o projeto e ninguém o lê. Registre afirmações com impacto alto e confiança baixa; decisões vão para o registro de decisões (ver [decisões e documentação](../decisoes-e-documentacao/)).

### Spikes, provas de conceito e protótipos

27. **DEVE** formular o spike ou a PoC como uma pergunta, com o risco ou premissa que ele ataca, o critério de resposta e o limite de tempo definidos antes de começar. Porque: sem pergunta e prazo, a investigação cresce até virar projeto.
28. **DEVE** limitar o spike por tempo, não por escopo, e decidir ao fim do tempo: resposta obtida, investir mais tempo conscientemente, ou abandonar a abordagem. Porque: o tempo fixo limita o investimento e força a decisão. Duração típica: de horas a poucos dias, cabendo dentro de uma iteração.
29. **DEVE** produzir como saída conhecimento registrado (resultado, evidência, decisão recomendada), não código reaproveitado às cegas. Porque: o valor do spike está na resposta; código de spike não tem a qualidade de produção.
30. **DEVE** executar código para decidir questões empíricas (desempenho, compatibilidade, fit de uma ferramenta) e medi-lo com instrumentação, em ambiente parecido com produção quando a condição ambiental importa. Porque: revisar documento é pouco eficaz para reduzir risco de arquitetura; só código executado gera dado.
31. **DEVE** construir apenas o necessário para o teste: fatia representativa, não o requisito completo. Porque: o objetivo é decidir, não entregar.
32. **DEVE** aceitar resultado negativo e agir sobre ele. Porque: uma PoC cara que refuta uma ferramenta custa uma fração do que custaria descobrir o desajuste com o sistema todo feito.
33. **DEVERIA** usar spike com parcimônia, apenas diante de incerteza excessiva, não de incerteza normal de qualquer trabalho. Porque: uso excessivo estende o tempo até o valor, reduz sobreposição de trabalho entre papéis e pode indicar fuga de decisão.
34. **DEVERIA** preferir, quando viável, construir direto uma fatia fina de funcionalidade a abrir um spike separado. Porque: a fatia já entrega valor e reduz a incerteza ao mesmo tempo.
35. **DEVE** decidir antes se o artefato será descartado ou promovido, e sinalizar no nome e no repositório. Porque: protótipo descartável que vai para produção carrega falhas de qualidade invisíveis.
36. **EVITAR** o spike para eliminar toda incerteza. Porque: o time deve conseguir entrar numa iteração com perguntas em aberto.

### Pre-mortem e risk storming

37. **DEVE** conduzir um pre-mortem no início de iniciativas de risco relevante, após o time conhecer o plano: o facilitador declara que o projeto *falhou espetacularmente*; cada pessoa, individualmente, escreve todas as razões que imagina para a falha, incluindo as que normalmente não diria; depois cada pessoa lê uma razão por vez, em rodadas, sem repetir as já anotadas; o responsável revisa a lista e reforça o plano. Porque: a "retrospectiva do futuro" (imaginar que o evento já ocorreu) aumenta a capacidade de identificar razões, libera dissidentes e reduz o excesso de confiança de quem está muito investido no projeto.
38. **DEVE** conduzir risk storming sobre os diagramas de arquitetura em níveis de abstração diferentes, com todos os papéis (arquitetura, desenvolvimento, testes, gestão, operação): cada pessoa escreve riscos em silêncio, em notas separadas e com cor por prioridade, com tempo limitado; todos colam as notas no elemento a que o risco se refere; revisam-se agrupamentos, riscos vistos por uma só pessoa e divergências de prioridade; produz-se o registro de riscos. Porque: notas sobrepostas em um elemento mostram convergência independente; e as divergências revelam conhecimento desigual.
39. **DEVE** terminar o risk storming com um plano de mitigação priorizado, e reexecutar a técnica após as mudanças para confirmar redução e ausência de novos riscos altos. Porque: identificar sem agir não reduz risco.
40. **DEVERIA** fazer pre-mortem e risk storming em momentos diferentes: o primeiro olha o plano e o contexto (prazo, patrocínio, decisões externas); o segundo olha a arquitetura. Porque: respondem perguntas distintas.

### Incógnitas desconhecidas

41. **DEVE** aplicar reconhecimento dirigido, buscando intencionalmente onde surpresas se escondem: decompor o projeto em subsistemas e avaliar a incerteza de cada um; analisar cenários plausíveis de futuro; usar checklists de projetos anteriores; tratar o plano como hipótese e submetê-lo a revisores independentes com contingências predefinidas; fazer entrevistas longas com perguntas abertas; vigiar sinais fracos (comportamentos inexplicados, resultados confusos). Porque: a maioria das surpresas é conhecível.
42. **DEVERIA** estruturar o plano para tolerar surpresa que sobrar: entregas incrementais curtas, decisões reversíveis adiadas ao último momento responsável, folga explícita em prazo e capacidade, e indicadores de alerta precoce. Porque: o que não se enxerga não se mitiga, mas se contém.
43. **DEVERIA** premiar quem traz notícia ruim cedo e reservar canal para dissenso. Porque: incentivos que punem candor escondem risco emergente.

### Quando parar de planejar

44. **DEVE** parar de planejar e começar (ou retomar) a construir quando a exposição dos riscos técnicos prioritários estiver abaixo dos riscos não técnicos, incluindo o custo de atrasar. Porque: planejar tem custo e nunca zera a incerteza.
45. **DEVE** justificar a parada com um argumento explícito e revisável: "identificamos A, B e C como riscos, com B como principal; para B fizemos X e obtivemos Y; A e C foram aceitos porque Z". Porque: o julgamento é subjetivo e precisa poder ser contestado.
46. **DEVERIA** definir de antemão um orçamento de tempo para a fase de redução de risco e tratar o estouro como sinal (o risco é maior do que se pensava, ou o time está em paralisia de análise). Porque: sem limite, o planejamento se prolonga indefinidamente.
47. **DEVERIA** continuar reduzindo risco durante a construção, não só antes: iterações curtas expõem cedo interface inutilizável, banco lento ou tecnologia inadequada. Porque: parar de planejar não é parar de gerir risco.
48. **EVITAR** adiar decisões de qualidade (escala, segurança, modificabilidade) até a manutenção por seguir processo puramente orientado a funcionalidades. Porque: é a armadilha do foco em funcionalidade que o modelo dirigido por risco combate.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Risco com exposição baixa e correção barata depois | Aceitar; decidir na hora; sem plano formal | Gerir formalmente (indicador, mitigação, dono) |
| Risco alto e a evidência pode ser obtida lendo documentação, consultando quem já usou ou fazendo uma conta | Análise ou consulta a fonte | Spike ou PoC |
| Pergunta fechada e pontual sobre viabilidade ("a biblioteca faz X?") | Spike com limite de tempo | PoC com fatia representativa |
| Hipótese depende de carga, latência, volume ou ambiente | PoC instrumentada em ambiente parecido com produção | Spike simples basta |
| Hipótese depende de como o usuário reage ou interage | Protótipo descartável de interface e teste com usuários | Spike técnico |
| Risco de a arquitetura não sustentar o fluxo ponta a ponta | Esqueleto ambulante com qualidade de produção ([arquitetura mínima viável](./16-arquitetura-minima-viavel.md)) | PoC pontual |
| Decisão de comprar ou construir, ou de escolha entre alternativas, com risco alto | Estudo de viabilidade com critérios, análise custo-benefício e PoC dos finalistas | Decidir por critérios e registrar a decisão ([decisões e documentação](../decisoes-e-documentacao/)) |
| Muitas pessoas, muitas premissas, plano ainda sem diagramas | Varredura de premissas com pontuação de impacto e confiança | Risk storming sobre os diagramas |
| Plano com patrocínio, prazo e dependências externas incertos | Pre-mortem | Risk storming |
| Arquitetura desenhada, riscos técnicos de componentes a levantar | Risk storming sobre os diagramas | Pre-mortem para visão geral |
| Risco ainda alto após o ciclo | Mais um ciclo de redução (outra técnica ou aprofundar) | Parar e construir |
| Risco principal é de pessoas (habilidade, dependência de pessoa-chave) | Educação, contratação, reestruturação, redundância | Técnica de engenharia não resolve |
| Risco principal é de requisito mal compreendido | Protótipo, cenário de uso, validação com usuário | Revisão de requisitos |
| Risco depende de terceiro (componente ou fornecedor) | Benchmark, inspeção, verificação de referências, análise de compatibilidade, protótipo competitivo | Contrato e plano de saída |
| Risco de desempenho em tempo real | Simulação, benchmark, modelagem, protótipo, instrumentação, ajuste | Aumentar folga de capacidade |
| Fluxo contínuo de mudança de requisitos | Ocultar informação, desenvolvimento incremental, limiar alto de mudança | Adiar mudanças para incrementos futuros |
| Prazo e orçamento irrealistas | Estimativa multifonte, projeto a custo, desenvolvimento incremental, reaproveitamento, depuração de requisitos ([estimativa](./17-estimativa.md), [priorização de escopo](./18-priorizacao-de-escopo.md)) | Renegociar escopo |
| Funcionalidade desnecessária (perfeccionismo) | Depurar requisitos, análise custo-benefício, protótipo | Limitar por [MVP](./15-mvp-produto-minimo-viavel.md) |
| Incógnita desconhecida suspeita (domínio novo, tecnologia nova, time novo) | Reconhecimento dirigido e entrega incremental com marcos curtos | Folga explícita e decisões reversíveis |
| Spike ou PoC estourou o tempo | Decidir: resposta parcial basta, ou pagar mais tempo conscientemente | Abandonar a abordagem |
| Risco é de segurança (modelagem de ameaças) | Ver [segurança por design](../seguranca-por-design/) | — |
| Risco é de falha operacional, recuperação de desastre ou teste de caos | Ver [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/) | — |
| Risco é dívida técnica acumulada | Ver [decisões e documentação](../decisoes-e-documentacao/) | — |
| Risco é incerteza de prazo e previsão | Ver [estimativa](./17-estimativa.md) | — |

> Nota (posição minoritária): parte da literatura de gestão de risco de projeto sugere quantificar probabilidades e perdas em valores e usar árvores de decisão ou simulação para calcular a exposição. A posição dominante na arquitetura de software, adotada aqui, é usar escalas curtas e qualitativas (1 a 3 ou 1 a 5), porque as probabilidades de risco técnico raramente têm base estatística e o objetivo é ordenar, não prever. Use quantificação formal apenas onde o impacto justifica (sistemas críticos de segurança).

> Nota (posição minoritária): na priorização de premissas, a pontuação com peso igual para impacto e confiança é a variante descrita; há a sugestão de dar mais peso ao impacto para times excessivamente confiantes ou que evitam falar de falha, e a de trocar a nota numérica por um quadrante 2x2 (impacto × confiança). Qualquer variante serve se for aplicada de forma consistente e discutida em equipe.

## Checklist

**Ao planejar**

- [ ] Existe lista de riscos do projeto, cobrindo pessoas, processo e tecnologia, com cenário de falha testável por risco de engenharia?
- [ ] Os riscos foram levantados por mais de uma pessoa e mais de uma técnica (risk storming, pre-mortem, varredura de premissas)?
- [ ] Cada risco tem probabilidade, impacto, ordem de prioridade e dono?
- [ ] Os riscos gerenciados têm indicador de transição, mitigação planejada e contingência (quando aplicável)?
- [ ] Os riscos descartados foram registrados como não-risco, com motivo?
- [ ] Existe registro de premissas com impacto, confiança, evidência, dono, forma e prazo de validação e disposição?
- [ ] As premissas de maior pontuação têm teste planejado, com critério de falha definido de antemão?
- [ ] Cada spike ou PoC tem pergunta, risco atacado, limite de tempo, critério de resposta e destino do artefato (descartar ou promover)?
- [ ] O esforço de projeto antecipado por região do sistema foi proporcional ao risco, e o que ficou sem projeto foi declarado?
- [ ] Os itens de redução de risco estão no backlog, junto com funcionalidades?
- [ ] Há critério declarado de parada ("quando começar a construir"), com orçamento de tempo?
- [ ] Há reconhecimento dirigido de incógnitas desconhecidas (decomposição, cenários, revisão independente, sinais fracos)?
- [ ] O plano tolera surpresa (entregas curtas, decisões reversíveis, folga)?

**Ao revisar**

- [ ] A lista de riscos foi revisada no último marco, e riscos novos e retirados foram atualizados?
- [ ] Os riscos de maior exposição ainda têm ação em curso, e a exposição caiu?
- [ ] Algum indicador de transição disparou? A contingência foi acionada?
- [ ] As premissas marcadas "validar" tiveram o teste executado, com evidência anexada e avaliada por alguém que não é o dono?
- [ ] Premissas refutadas geraram mudança de plano ou de arquitetura (e a mudança foi registrada)?
- [ ] Spikes e PoCs terminaram dentro do tempo e produziram decisão registrada? Algum código descartável foi parar em produção sem revisão?
- [ ] O argumento de parada ("riscos A, B, C; B principal; fizemos X e obtivemos Y") está escrito e foi contestado por alguém de fora?
- [ ] Há spikes em excesso (sinal de fuga de decisão)?
- [ ] Atributos de qualidade foram adiados sem justificativa?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Lista de riscos com rótulos genéricos ("desempenho", "segurança", "integração") | Reescrever como cenários de falha testáveis com estímulo e resposta mensurável |
| Registro de riscos feito por uma pessoa, numa reunião, uma vez | Descoberta em grupo, silenciosa e individual antes da discussão; repetir a cada marco |
| Todos os riscos marcados "alto" | Escala curta com critérios fixos; ordenar por exposição e alavancagem |
| Risco sem dono, sem indicador e sem ação | Atribuir dono; definir indicador de transição e mitigação, ou descartar com motivo |
| Registro de premissas que é uma lista de decisões de projeto | Manter só afirmações de alto impacto e baixa confiança; decisões vão ao registro de decisões |
| Premissa "validada" por conversa ou revisão de documento | Validar com evidência executada e medida |
| Teste de premissa que não pode falhar | Definir critério de falha antes de executar |
| Spike sem prazo que vira "mini-projeto" | Limite de tempo, pergunta explícita, decisão ao fim |
| Código de spike ou protótipo promovido a produção | Descartar e reescrever, ou nomear como esqueleto desde o início com qualidade de produção |
| Spikes para tudo, backlog cheio de investigações | Reservar spike a incerteza excessiva; preferir fatia fina de funcionalidade |
| Projeto antecipado idêntico para todo componente (mesmo gabarito, mesmo pacote de documentos) | Dosar por risco por região do sistema |
| Percentual fixo de tempo para arquitetura | Tornar o esforço função do risco remanescente |
| Planejamento sem critério de parada, que avança até "ter certeza" | Critério explícito, orçamento de tempo, argumento de parada escrito |
| Nenhum projeto antecipado e decisões de escala descobertas em produção | Identificar riscos de qualidade nos requisitos difíceis e reduzi-los antes de comprometer |
| Risco de pessoas tratado com solução técnica (ou o inverso) | Casar a técnica com a natureza do risco (engenharia × gestão) |
| Pre-mortem em que o chefe fala primeiro | Escrita individual e simultânea; primeira leitura pelo responsável pelo plano; leitura em rodadas sem repetir |
| Pre-mortem tratado como crítica ("o que pode dar errado?") | Declarar que o projeto *já falhou* e pedir razões |
| Risk storming só com arquitetos | Incluir desenvolvimento, testes, gestão e operação |
| Identificar riscos e nunca reexecutar após a mitigação | Reexecutar para confirmar redução e checar riscos novos |
| Escolha de tecnologia baseada em apresentação do fornecedor | PoC com a condição crítica do projeto, instrumentada |
| Cenário "a plataforma resolve a escala" sem teste | Testar a premissa de escala com carga representativa |
| Requisito inflado ("suportar 10x o volume atual") sem base | Quantificar com cenário e base; tratar como premissa a validar |
| Decisão de qualidade adiada porque o requisito é incerto | Decidir com a melhor estimativa, registrar a premissa e planejar o teste |
| Dissenso que "atrapalha"; notícias ruins escondidas | Papel formal para o cético; recompensar a notícia ruim cedo |

## Exemplo agnóstico

### Ficha de risco (formato mínimo)

```
RISCO R-07
Cenário: em pico de carga (2x a média de pedidos/min), a emissão de documentos fiscais
         leva mais de 5 s em mais de 5% das requisições.
Família: tecnologia (desempenho)          Tipo: engenharia
Probabilidade: 3 (1-3)   Impacto: 3 (1-3)   Exposição: 9 (alta)
Dono: Ana     Origem: risk storming 1 (3 pessoas apontaram o mesmo componente)
Premissa associada: P-02
Indicador de transição: p95 de latência > 3 s em teste de carga semanal
Mitigação (antes): PoC de fila + trabalhador assíncrono com medição (limite: 3 dias)
Contingência (se o indicador disparar): ativar emissão assíncrona com aviso ao usuário
Evidência atual: nenhuma medição
Estado: em mitigação        Revisão: marco M2
```

### Registro de premissas (formato mínimo)

```
PREMISSA P-02
Enunciado: o serviço externo de emissão aceita 50 requisições/s sustentadas.
Impacto se falsa: 8/10 (reprojeto da emissão, atraso do marco M3)
Confiança atual: 2/10 (somente documentação comercial)
Risco = impacto x (10 - confiança) = 8 x 8 = 64
Evidência para confirmar: teste de carga contra o ambiente de homologação do serviço,
                          50 req/s por 10 min, taxa de erro < 1%
Critério de falha: erro >= 1% ou p95 > 2 s
Forma e prazo: PoC instrumentada, 2 dias, concluída antes do marco M1
Dono da premissa: Ana     Avaliador da evidência: Bruno
Disposição: validar
Se falsa: adotar fila com limitação de vazão no nosso lado (R-07, contingência)
```

### Ficha de spike / PoC

```
SPIKE S-03
Pergunta: o serviço externo de emissão sustenta 50 requisições/s por 10 min, com erro < 1%
          e p95 <= 2 s, no ambiente de homologação?
Risco/premissa atacado: P-02 (premissa associada a R-07)
Limite de tempo: 2 dias (decisão ao fim, mesmo sem resposta completa)
Critério de resposta: taxa de erro e p95 medidos em 3 execuções
Artefato: código descartável em ramo isolado, sem merge; nota de resultado
Resultado: [preencher] -> decisão: P-02 confirmada / adotar fila com limitação de vazão / mais um dia (justificar)
```

### Pseudocódigo da decisão "parar de planejar e construir"

```
orcamento = ORCAMENTO_TEMPO_DE_REDUCAO
repita:
    riscos = priorizar(riscos_abertos)                 # exposição, alavancagem
    se riscos vazio ou exposicao(riscos.topo) < exposicao_nao_tecnica:   # prazo, construir a coisa certa
        pare                                           # saída 1: risco técnico deixou de ser o principal
    se orcamento <= 0:                                 # estouro é sinal: quem decide é o dono do risco
        decisao = escalar_ao_dono(riscos.topo)
        se decisao == aceitar_por_escrito:
            registrar_aceite(riscos.topo, dono, justificativa)
            pare                                       # saída 2: risco alto, aceito de forma explícita
        se decisao == encerrar:
            retornar NAO_CONSTRUIR                     # saída 3
        se decisao == reduzir_escopo ou decisao == mudar_abordagem:
            revisar_plano_e_arquitetura()              # muda riscos_abertos; volta a priorizar
        se decisao == novo_ciclo ou decisao == mudar_abordagem:
            orcamento = novo_orcamento(decisao)
        volte ao início do laço
    tecnica = escolher_tecnica(riscos.topo)            # análise, spike, PoC, protótipo, esqueleto
    evidencia = aplicar(tecnica, min(limite_de_tempo, orcamento))
    orcamento = orcamento - tempo_gasto(tecnica)
    atualizar(riscos_abertos, premissas, evidencia)
    se premissa_critica_refutada(evidencia):
        revisar_plano_e_arquitetura()                  # resultado negativo é resultado útil
registrar_argumento_de_parada(riscos_aceitos, riscos_reduzidos, evidencias)
iniciar_construcao_com_monitoramento(indicadores_de_transicao)
```

### Roteiro curto de pre-mortem

```
1. Apresentar o plano (todos conhecem escopo, prazo, equipe, dependências).
2. Facilitador: "É daqui a seis meses. O projeto falhou de forma espetacular."
3. Cada pessoa escreve, sozinha e em silêncio, todas as razões que imagina.
4. Rodada: cada pessoa lê UMA razão da sua lista, começando pelo responsável;
   repete até acabar; ninguém repete razão já anotada.
5. Responsável revisa a lista depois da sessão e altera o plano:
   novos riscos no registro, novas premissas, novos spikes, novos indicadores.
```

## Referências

**Livros**

- George Fairbanks, *Just Enough Software Architecture: A Risk-Driven Approach*, caps. 2 e 3 (modelo dirigido por risco, aplicação, técnicas) — https://eeskildsen.github.io/posts/just-enough-software-architecture-chapter-3 (resumo detalhado do capítulo 3, lido em lugar do texto; o texto do livro em si não foi aberto) e https://www.georgefairbanks.com/software-architecture/risk-driven-model/ (página do autor sobre o modelo) — embasa: ciclo de passos do modelo, definição de risco, critério de parada, dosagem de projeto antecipado, escolha de técnicas (achar × provar, afinidades, custo de oportunidade).
- Tom DeMarco e Timothy Lister, *Waltzing with Bears: Managing Risk on Software Projects*, cap. 2 "Risk Management Is Project Management for Adults" (trecho da editora) — https://www.informit.com/articles/article.aspx?p=2123314&seqNum=2 (também seqNum=3, 4 e 5) — embasa: risco como problema que ainda não aconteceu, gestão de risco × gestão de crise, indicador de transição, mitigação antes do ponto de transição, passos (descobrir, analisar, triar, indicador, mitigação, exposição, descoberta contínua), "lista não está completa porque o brainstorming secou".
- Barry Boehm, *Software Risk Management*, caps. de identificação, análise e planejamento de risco e lista dos dez maiores riscos — (não aberto: citado por conhecimento consolidado; confirmado pelas notas de aula abertas abaixo) — embasa: exposição ao risco e alavancagem, lista dos dez riscos e técnicas associadas.

**Artigos/papers**

- Gary Klein, "Performing a Project Premortem", *Harvard Business Review*, setembro de 2007 — https://hbr.org/2007/09/performing-a-project-premortem (resumo) e texto completo da reimpressão em https://comprobo24.github.io/assignments/performing_a_project_premortem.pdf — embasa: procedimento do pre-mortem, retrospectiva do futuro (prospective hindsight), rodadas de leitura, exemplos.
- MIT Sloan Management Review, "Reducing Unwelcome Surprises in Project Management" — https://sloanreview.mit.edu/article/reducing-unwelcome-surprises-in-project-management — embasa: incógnitas conhecidas × desconhecidas, reconhecimento dirigido e suas práticas.
- George Fairbanks, "A Risk-Driven Model for Agile Software Architecture", *Methods & Tools* — https://www.methodsandtools.com/archive/agilearchi.html — embasa: três passos do modelo, risco percebido = probabilidade × impacto, risco de engenharia × gestão, exemplos de técnicas, limites do tema "quanto basta", critério de parada e argumento de parada.
- Entrevista com George Fairbanks, InfoQ — https://www.infoq.com/articles/fairbanks-jesa — embasa: partir das preocupações, modelos parciais, esforço de poucas horas ou dias dentro da iteração, riscos de engenharia × de gestão.
- Guia do cético de arquitetura sobre testar premissas arquiteturais (InfoQ) — https://www.infoq.com/articles/architecture-skeptics-guide — embasa: requisitos como hipóteses, testes que podem falhar, instrumentação, PoC de fatia representativa, resultado negativo, custo de descobrir o desajuste tarde.
- Barry Boehm, modelo em espiral (descrição consolidada e invariantes) — https://en.wikipedia.org/wiki/Spiral_model — embasa: ciclo dirigido por risco, esforço determinado por risco, concepções erradas comuns, caso de cascata e incremental como casos particulares.

**Blogs**

- Simon Brown, *Risk-storming* — https://riskstorming.com/ — embasa: quatro passos, participantes, pontuação probabilidade × impacto, famílias de risco, saídas e mitigação.
- Mike Cohn (Mountain Goat Software), "Spikes" — https://www.mountaingoatsoftware.com/blog/spikes — embasa: definição de spike, tempo fixo, uso com parcimônia, itens de backlog.
- Government Digital Service (Reino Unido), "Prioritise the riskiest assumptions in big problem spaces" — https://services.blog.gov.uk/2022/11/03/prioritise-the-riskiest-assumptions-in-big-problem-spaces — embasa: pontuação de impacto e confiança, risco = impacto × (10 − confiança), testar primeiro a premissa mais arriscada.

**Sites/guias de referência**

- Wikipedia, "Spike (software development)" — https://en.wikipedia.org/wiki/Spike_(software_development) — embasa: spike técnico × funcional, tempo limitado, uso com parcimônia, abuso como evitação de decisão.
- University of Western Australia, CITS5502, aula 5 "Risk Management" — https://teaching.csse.uwa.edu.au/units/CITS5502//lectures/wk03/Lec05.pdf — embasa: exposição e alavancagem de risco, lista dos dez riscos de Boehm e técnicas associadas, tipos de risco, tabela de risco.
