---
assunto: planejamento-e-requisitos
topico: domain-storytelling-e-modelagem-colaborativa
resumo: Técnicas de oficina complementares ao event storming (domain storytelling, event modeling, fluxo de mensagens de domínio, impact mapping, mapa de evolução, canvas) e o roteiro que as encadeia, com critérios para escolher a técnica por objetivo e público.
quando_ler: ao decidir como descobrir ou alinhar o domínio com especialistas antes de especificar ou construir, ao escolher a oficina certa para uma situação, ou ao desenhar a interação entre contextos candidatos antes de implementar.
relacionados: [planejamento-e-requisitos/06-linguagem-ubiqua, planejamento-e-requisitos/07-subdominios-e-destilacao-do-dominio, planejamento-e-requisitos/08-bounded-contexts, planejamento-e-requisitos/09-context-mapping, planejamento-e-requisitos/10-event-storming, planejamento-e-requisitos/12-casos-de-uso-e-especificacao-funcional, planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento, planejamento-e-requisitos/14-criterios-de-aceite-e-bdd, planejamento-e-requisitos/18-priorizacao-de-escopo, arquitetura-e-estilos, produto-ux-e-processo, sociotecnico]
---
# Domain storytelling e outras técnicas de modelagem colaborativa

Este tópico cobre as técnicas de oficina que complementam o event storming ([./10-event-storming.md](./10-event-storming.md)). Não explica event storming, user story mapping ([./13-historias-de-usuario-e-fatiamento.md](./13-historias-de-usuario-e-fatiamento.md)), pesquisa com usuários e jornadas ([../produto-ux-e-processo/](../produto-ux-e-processo/)) nem diagramas de arquitetura ([../arquitetura-e-estilos/](../arquitetura-e-estilos/)).

## Conceitos

**Modelagem colaborativa.** Conjunto de oficinas visuais em que especialistas de negócio, pessoas de produto e de engenharia constroem juntos um modelo do domínio ou do plano. O produto principal é a conversa e o entendimento compartilhado; o desenho é memória de apoio, não documento autônomo. Por isso quem só recebe o desenho pronto perde o contexto que a construção ao vivo dá. A técnica existe para tirar conhecimento tácito de poucas cabeças antes que vire requisito errado ou código errado, e para dar ao especialista feedback imediato sobre se foi entendido.

**Cada técnica responde a uma pergunta diferente.** Escolher técnica é escolher a pergunta:

| Pergunta | Técnica | Saída |
|---|---|---|
| Por que construir e que comportamento precisa mudar? | Impact mapping | Árvore objetivo → atores → impactos → entregáveis |
| Onde vale competir, onde comprar? | Mapa de evolução (Wardley) e canvas de negócio/produto | Mapa de componentes por visibilidade e maturidade |
| Quem faz o quê, com quem, usando o quê? | Domain storytelling | Histórias pictográficas numeradas |
| Que fatos acontecem ao longo do tempo? | Event storming (tópico 10) | Linha do tempo de eventos de domínio |
| Como o sistema se comporta e como fatiá-lo? | Event modeling | Plano em linha do tempo: telas, comandos, eventos, visões |
| Como contextos candidatos conversam num cenário? | Domain message flow modelling | Um diagrama de mensagens por cenário |
| Em que ordem aplicar tudo? | Roteiro de modelagem inicial (DDD Starter Modelling Process) | Oito passos não lineares |

### Domain storytelling

Técnica de duas partes: uma **notação pictográfica** e um **formato de oficina**. Funcionam melhor juntos. Especialistas contam como trabalham; um moderador desenha a história enquanto ela é contada, e todos veem e corrigem o desenho na hora.

Elementos da notação:

- **Ator:** pessoa, grupo de pessoas ou sistema de software que age. Aparece uma só vez por história. Sistemas só viram atores quando têm papel ativo no processo.
- **Objeto de trabalho:** documento, coisa física, objeto digital ou informação sobre eles. O mesmo objeto pode mudar de ícone ao mudar de meio (impresso, enviado por mensagem eletrônica).
- **Atividade:** seta rotulada com **verbo do vocabulário do domínio**. Atores e objetos são substantivos.
- **Número de sequência:** na origem da seta. A ordem vem do número, não da posição; o leiaute é livre, e agrupamentos espaciais podem carregar significado (local, subdomínio).
- **Anotação:** texto livre para variações, passos opcionais, erros possíveis, definição de termo, premissa.
- **Grupo:** contorno rotulado que agrupa trechos (repetição, opção, local, fronteira organizacional, subdomínio).
- **Frase:** sujeito, predicado, objeto. Cada atividade ganha o seu objeto de trabalho, mesmo que ele já tenha aparecido.

Uma **história é um cenário concreto**, do início ao fim, sem ramificação nem "se". Começa pelo caminho feliz do caso mais comum (os "80%"). Alternativas importantes viram histórias separadas; variações menores viram anotação. Duas ou três histórias costumam bastar por assunto.

Os três eixos de escopo, que devem ser declarados antes de começar:

- **Granularidade:** visão grossa (a empresa inteira como um ator) a visão fina (um passo vira sub-história; sistemas, telas e serviços aparecem como atores).
- **Momento:** **as-is** (como é hoje; serve para entender e achar problemas) ou **to-be** (como poderia ser; serve para projetar o efeito do software novo).
- **Pureza:** **pura** (sem software, só o trabalho) ou **digitalizada** (inclui o software).

Papéis na oficina: **especialistas** (contam e corrigem; vêm de vários departamentos), **pessoas de TI** (participam e perguntam), **moderador** (conduz com perguntas como "o que acontece depois?" e "como você decide o que fazer?", usa a linguagem dos participantes, não impõe opinião, desenha). Em grupo grande (20 a 30 pessoas), um segundo moderador acompanha conversas laterais e participação.

Passos: (1) o grupo conta, o moderador desenha passo a passo; (2) o grupo corrige o desenho; (3) ao fim, o moderador **reconta a história do começo** para achar lacunas e confirmar concordância; (4) revisam-se as anotações e decide-se o que é variação e o que merece história própria; (5) o desenho fica como memória de apoio.

Alimenta: linguagem ubíqua ([./06-linguagem-ubiqua.md](./06-linguagem-ubiqua.md)), fronteiras de subdomínio e de contexto ([./08-bounded-contexts.md](./08-bounded-contexts.md)), requisitos e backlog ([./13-historias-de-usuario-e-fatiamento.md](./13-historias-de-usuario-e-fatiamento.md)) e modelo de objetos. Em histórias de granularidade fina e escopo to-be: objeto de trabalho vira classe ou entidade; atividade vira operação ou comando; dados necessários viram propriedades; objeto central pode virar agregado; conceitos como tempo ou valor monetário viram objetos de valor.

### Event modeling

Método de projeto de sistemas de informação como **linha do tempo de eventos que mudam estado**. Detalha comportamento e já gera unidades de trabalho. Blocos:

- **Gatilho:** o que inicia um caso de uso (pessoa via tela, sistema externo via interface pública, processo automático).
- **Comando:** intenção de mudar o estado, com parâmetros.
- **Evento:** fato de negócio persistido, na ordem do tempo, com nome do negócio e dados realistas. É a peça central.
- **Visão (modelo de leitura):** consulta que lê eventos passados e os organiza para tela, relatório ou processo automático. É passiva: não rejeita nada.
- **Tela (wireframe):** faixa superior que mostra o que o usuário vê em cada ponto.
- **Raia:** agrupa usuários ou sistemas; serve para separar partes autônomas por equipe.

Quatro padrões combinam os blocos: **comando** (gatilho → comando → eventos), **visão** (eventos → visão), **automação** (eventos → visão como lista de tarefas → gatilho automático → comando → eventos; o processo não contém regra de negócio) e **tradução** (como automação, mas para transmitir fatos de um sistema a outros; a leitura é de um sistema só, a escrita pode alcançar vários).

Sete passos: (1) tempestade de eventos imaginados (leituras que não mudam estado ficam de fora); (2) enredo: ordenar numa linha do tempo plausível, sem ramificação; (3) storyboard: telas e origem e destino de cada campo; (4) entradas: ligar comandos às ações de tela; (5) saídas: ligar visões às telas; (6) aplicar a Lei de Conway: agrupar eventos em raias de times autônomos; (7) elaborar cenários **dado-quando-então**, cada um preso a exatamente um comando ou visão (visões usam dado-então).

**Verificação de completude:** todo campo tem origem e destino, e cada evento carrega os campos necessários à transição seguinte. Isso expõe dado faltante antes de codificar. Cada padrão no quadro é uma **fatia**, a menor unidade que um desenvolvedor pega, da interface à persistência; por isso a estimativa tende a ficar estável quando prioridades mudam.

**O que acrescenta em relação ao event storming:** event storming explora e descobre (laissez-faire, muitas pessoas, vocabulário); event modeling **fecha o desenho**: telas, campos, comandos e visões, cenários e fatias. É mais prescritivo e exige que o domínio já esteja razoavelmente entendido.

### Domain message flow modelling

Notação leve para mostrar o fluxo de **mensagens** (comandos, eventos, consultas) entre atores, contextos delimitados e sistemas, **para um único cenário**. Cada mensagem tem **nome, dados significativos e ordem**. Para consultas, requisição e resposta formam uma unidade. Dois formatos livres: mensagem e conteúdo separados (começa só com mensagens, depois entram dados) ou combinados. Usa-se quando já existem contextos candidatos e é preciso projetar o acoplamento entre eles, não só as fronteiras. Fluxo complexo, com muitas dependências e relações bidirecionais, indica desenho frágil ([./09-context-mapping.md](./09-context-mapping.md)). Meta de 5 a 9 mensagens por diagrama.

### Impact mapping

Técnica leve de planejamento que liga **comportamento de pessoas** a objetivo de negócio e a entregáveis. Estrutura (mapa mental ou lista hierárquica):

1. **Por quê (objetivo):** o resultado de negócio que define sucesso, não só utilidade.
2. **Quem (atores):** personas e categorias que podem produzir ou impedir o resultado.
3. **Como (impactos):** mudanças de comportamento desses atores que fariam grande diferença.
4. **O quê (entregáveis):** o que a organização pode fazer para apoiar cada impacto.

Priorizar de cima para baixo: objetivo antes de impacto antes de entregável. Cada ramo é uma **premissa visível** (se este ator mudar assim, o objetivo avança; este entregável provoca a mudança). Em geral só parte do mapa é entregue; o mapa serve para **cortar** escopo que não alimenta o objetivo. Mapa inicial de descoberta é hipótese a validar, não roadmap ([./18-priorizacao-de-escopo.md](./18-priorizacao-de-escopo.md)).

### Mapa de evolução (Wardley) aplicado ao domínio

Mapa estratégico: eixo vertical é **visibilidade para o usuário** (o usuário e sua necessidade no topo, componentes que a atendem abaixo, com dependências em linhas); eixo horizontal é **evolução** em quatro estágios: gênese (novo, incerto), construído sob medida (escasso, ainda diferencia), produto (estável, vários fornecedores) e commodity (padronizado, serviço de utilidade). Componentes se movem para a direita com o tempo. Leitura prática para decisão de domínio: **diferenciar** onde o componente é gênese ou sob medida (investir e construir internamente), **otimizar** onde é produto ou commodity (comprar, terceirizar, padronizar). Isso reforça a classificação núcleo, suporte e genérico de [./07-subdominios-e-destilacao-do-dominio.md](./07-subdominios-e-destilacao-do-dominio.md) com um argumento de maturidade de mercado. O valor do mapa está em **expor premissas**, permitir contestação e criar consenso.

### Canvas de modelo de negócio e de produto

Quadros de uma página que fixam proposta de valor, segmentos, canais, fontes de receita, custos e metas de produto. Entram como **entrada** do roteiro: dão ao grupo o contexto de negócio antes de explorar processos. Não substituem as demais técnicas.

### Roteiro de modelagem inicial (oito passos)

Guia, não sequência fixa; na prática se vai e volta. Passos, técnica recomendada ou típica e quem envolver:

| Passo | Objetivo | Técnicas típicas |
|---|---|---|
| 1. Entender | Alinhar a modelagem ao modelo de negócio, necessidades dos usuários e metas | Impact mapping, canvas de negócio e de produto, mapa de evolução, story mapping |
| 2. Descobrir | Explorar o domínio visualmente (não pular) | Event storming (ponto de partida recomendado), domain storytelling, mapeamento por exemplos, jornada de usuário |
| 3. Decompor | Dividir em subdomínios fracamente acoplados | Fatiar a tempestade de eventos, mapa de contextos, capacidades de negócio |
| 4. Estratégia | Achar o domínio núcleo; decidir construir, comprar ou terceirizar | Gráfico de domínio núcleo, modelo de alinhamento de propósito, mapa de evolução |
| 5. Conectar | Projetar interações entre subdomínios com casos de uso ponta a ponta | **Fluxo de mensagens de domínio**, notação de processo, diagramas de sequência |
| 6. Organizar | Formar times autônomos alinhados às fronteiras | Mapa de contextos, topologias de times |
| 7. Definir | Papéis e responsabilidades de cada contexto, decisões cedo | Canvas de contexto delimitado, diagrama de contexto de sistema, quality storming |
| 8. Codificar | Implementar alinhado à linguagem | Canvas de agregado, event storming de projeto, **event modeling**, arquitetura hexagonal, mob programming |

Variações oficiais: começar por qualquer passo; ir ao código cedo para MVP ou domínio mais bem entendido em código; **repetir descobrir a organizar** com decomposições e estruturas de times alternativas; considerar **organizar antes de definir**, para não desenhar arquitetura que a organização não consegue operar; misturar definir e codificar.

### Facilitação

Técnica sozinha não basta. A modelagem colaborativa falha por hierarquia, viés cognitivo e conflito mais que por notação. Cuidados: preparar e conduzir a sessão, obter todo o conhecimento necessário do grupo, reconhecer como posição hierárquica e poder afetam a participação e criar ambiente equitativo, nomear vieses (ex.: disponibilidade), tratar resistência e conflito, e fechar com documentação e relato aos interessados.

## Regras

1. **DEVE** definir o objetivo da oficina e a pergunta a responder antes de escolher a técnica (entender, descobrir, projetar to-be, desenhar interação, fatiar, priorizar). Porque: cada técnica responde a uma pergunta diferente; técnica errada produz artefato bonito e inútil.
2. **DEVE** incluir especialistas de negócio que fazem o trabalho, não só gerentes que o descrevem. Porque: sem quem conhece a realidade, o modelo codifica suposição.
3. **DEVE** modelar um cenário concreto por história no domain storytelling, começando pelo caminho feliz mais comum. Porque: ramificação na mesma história destrói a legibilidade e esconde o caso típico.
4. **DEVE** declarar granularidade, momento (as-is ou to-be) e pureza (com ou sem software) antes de começar. Porque: misturar níveis na mesma história gera discussão sobre o nível, não sobre o domínio.
5. **DEVE** nomear atividades com verbos e atores e objetos com substantivos do vocabulário que os especialistas usam, e registrar termos ambíguos como anotação. Porque: é a matéria-prima da linguagem ubíqua ([./06-linguagem-ubiqua.md](./06-linguagem-ubiqua.md)).
6. **DEVE** recontar a história inteira do começo ao fim antes de encerrar e anotar premissas que ficaram implícitas. Porque: acha lacunas e confirma que o desenho é o que os especialistas disseram.
7. **DEVE** desenhar e corrigir o modelo na frente de todos, ao vivo. Porque: o feedback imediato do especialista é o ganho da técnica; modelo montado a sós e apresentado depois vira documento passivo.
8. **DEVE**, no event modeling, rodar a verificação de completude (todo campo com origem e destino). Porque: sem ela o plano parece pronto e esconde dado faltante que só aparece na implementação.
9. **DEVE** manter automações sem regra de negócio no event modeling e toda regra em comando, eventos e visões. Porque: regra escondida em processo de fundo não aparece no modelo e não é testável por cenário.
10. **DEVE** limitar cada diagrama de fluxo de mensagens a um cenário e em torno de 5 a 9 mensagens. Porque: acima disso o diagrama vira mapa do sistema e deixa de revelar acoplamento.
11. **DEVE**, no impact mapping, começar do objetivo e só depois listar atores, impactos e entregáveis, descartando entregável sem impacto ligado. Porque: lista de entregáveis sem objetivo é só backlog com aparência de estratégia.
12. **DEVE** tratar cada ramo de impact map e de mapa de evolução como premissa a validar. Porque: ambos expõem hipóteses; apresentá-las como fato legitima suposição não testada.
13. **DEVERIA** começar pelo que dá menor custo de entrada: entrevistar uma pessoa e modelar a história dela antes de reunir o grupo. Porque: conflito entre pessoas é mais difícil de conduzir que a notação.
14. **DEVERIA** usar um segundo facilitador em grupo grande ou remoto, para seguir conversas laterais e observar quem não falou. Porque: o moderador que desenha não vê o grupo.
15. **DEVERIA** trocar de notação quando a conversa chegar em interfaces, protocolos ou classes de software. Porque: detalhe técnico forçado num modelo de processo de negócio o torna ilegível para os especialistas.
16. **DEVERIA** repetir descobrir, decompor e organizar com alternativas antes de fixar contextos. Porque: a primeira decomposição raramente é a melhor, e fronteira errada custa mais que modelar duas vezes.
17. **DEVERIA** considerar restrições de times antes de definir arquitetura de cada contexto. Porque: desenho que a organização não consegue operar não é desenho.
18. **DEVERIA** registrar ao fim da oficina decisões, dúvidas abertas, premissas e próximos passos, e relatar aos interessados. Porque: o desenho sozinho não carrega o porquê.
19. **EVITAR** tratar o desenho de oficina como documentação autossuficiente para quem não participou. Porque: o contexto está na conversa; leitor externo reinterpreta.
20. **EVITAR** forçar uma técnica única em todos os casos. Porque: não há abordagem única para modelar domínio; combinar técnicas na mesma iniciativa é normal.
21. **EVITAR** usar domain storytelling sem moderador que domine a notação. Porque: moderador hesitante vira gargalo e o grupo perde o ritmo.
22. **EVITAR** tratar o roteiro de oito passos como processo obrigatório e linear. Porque: é guia para quem começa; a descoberta é contínua.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Processo bem conhecido por quem o executa, com muitos atores e sistemas interagindo, e a pergunta é "quem faz o quê com quem" | Domain storytelling | Se o domínio é de mudanças de estado ao longo do tempo, event storming |
| Domínio pouco claro, exploração livre, muitas vozes, vocabulário ainda em formação | Event storming ([./10-event-storming.md](./10-event-storming.md)) | Se o processo já é descritível, domain storytelling |
| Público com pouca bagagem técnica | Domain storytelling (notação lê-se como frase) | Event storming com explicação prévia do vocabulário dos pós-its |
| Precisa de visão geral e depois de detalhe de uma parte crítica | Event storming amplo, depois domain storytelling na fatia crítica | Ou, o inverso: histórias do processo, depois event storming para a parte transacional |
| Precisa projetar o processo futuro e o papel do software nele | Domain storytelling to-be (digitalizado) | Se o foco é entender o problema atual, as-is puro |
| Sabe os eventos e precisa fechar telas, campos, comandos, cenários e fatias | Event modeling | Se ainda não entende o domínio, voltar à descoberta |
| Há contextos candidatos e é preciso testar a colaboração entre eles | Fluxo de mensagens de domínio por cenário | Se ainda não há contextos, decompor primeiro ([./08-bounded-contexts.md](./08-bounded-contexts.md)) |
| Há muitas ideias de entregáveis e nenhum objetivo mensurável | Impact mapping | Se o objetivo já existe e falta ordem de entrega, [./18-priorizacao-de-escopo.md](./18-priorizacao-de-escopo.md) |
| Decisão de construir, comprar ou terceirizar um componente | Mapa de evolução, junto à classificação de subdomínios | Se só há um fornecedor óbvio e baixo risco, decidir sem oficina |
| Nunca se fez modelagem e o time é novo | Roteiro de oito passos, começando por descobrir | Se o time domina o domínio, começar por onde o risco é maior |
| Domínio simples e conhecido, MVP | Pular para código e modelar no código | Se a complexidade é alta e o domínio nebuloso, voltar à descoberta |
| Grupo grande (acima de ~12) ou remoto | Dois facilitadores, quadro digital compartilhado, interações dirigidas | Grupo pequeno presencial: um facilitador basta |
| Conversa desceu a APIs, protocolos, classes | Trocar para diagrama técnico apropriado ([../arquitetura-e-estilos/](../arquitetura-e-estilos/)) | Manter a notação de negócio enquanto o tema for trabalho |
| Existem tensões de poder ou discordância aberta | Entrevistar individualmente antes, nivelar participação, facilitar o conflito | Sem tensão, oficina direta |

> Nota (posição minoritária): quanto a event storming × domain storytelling, a posição dominante é que são complementares e não excludentes, e que event storming é o ponto de partida mais comum no roteiro de modelagem. A posição minoritária (praticantes de domain storytelling) prefere domain storytelling quando o processo já é descritível e a moderação precisa ser estrita, usando event storming só para a parte orientada a estado.

> Nota (posição minoritária): sobre mapas de evolução, críticos alertam que o método pode "lavar" premissas em fatos, deslegitimando contestação. A regra de construir em gênese e sob medida e comprar em produto e commodity é a posição dominante, mas há argumento recente de que a queda do custo de construir software a enfraquece. Trate-a como heurística a testar, não como lei.

## Checklist

**Ao planejar**

- [ ] Pergunta da oficina escrita em uma frase (por quê, onde competir, quem faz o quê, que fatos, comportamento e fatias, interação entre contextos).
- [ ] Técnica escolhida a partir da pergunta, do público e da maturidade do domínio.
- [ ] Especialistas que executam o trabalho convidados, de todas as áreas envolvidas.
- [ ] Granularidade, momento (as-is ou to-be) e pureza definidos.
- [ ] Moderador que domina a notação; segundo facilitador se grupo grande ou remoto.
- [ ] Superfície visível a todos (parede, quadro digital, projeção) com notação aplicável.
- [ ] Entrevistas individuais feitas antes, se houver conflito esperado.
- [ ] Plano de saída: quem usa o resultado e para quê (linguagem, requisitos, fronteiras, fatias).
- [ ] Passos do roteiro de oito passos relevantes identificados, sem obrigação de percorrer todos.

**Ao revisar**

- [ ] Cada história domain storytelling é um cenário concreto, sem ramificação, com número em cada atividade.
- [ ] Atividades usam verbos do domínio; atores únicos por história; cada atividade com seu objeto de trabalho.
- [ ] Variações pequenas viraram anotação, alternativas relevantes viraram história própria.
- [ ] Premissas e termos ambíguos registrados como anotação.
- [ ] A história foi recontada ao fim e os especialistas concordaram.
- [ ] No event modeling, todo campo tem origem e destino; cada cenário prende-se a exatamente um comando ou visão; automação sem regra de negócio.
- [ ] Cada fluxo de mensagens cobre um cenário, com 5 a 9 mensagens, cada uma com nome, dados e ordem.
- [ ] Impact map parte de objetivo mensurável; todo entregável liga a um impacto e a um ator.
- [ ] Premissas dos mapas listadas como hipóteses a validar.
- [ ] Decisões, dúvidas abertas e próximos passos registrados e comunicados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| História com "se" e vários desfechos no mesmo desenho | Dividir em cenários concretos; alternativas viram histórias separadas |
| Mesmo ator repetido várias vezes, ou atividade sem objeto de trabalho | Um ator por história; dar objeto a cada atividade |
| Setas rotuladas com substantivos ou termos técnicos de software | Reescrever com verbos que os especialistas usam |
| Só engenheiros na sala; a história descreve o que se imagina que ocorre | Convidar quem executa o trabalho |
| Desenho montado antes da oficina e só apresentado | Construir ao vivo com o grupo; apresentação serve só para revisão |
| Diagrama circulado como documentação para quem não esteve | Complementar com texto de decisões e premissas, ou refazer a conversa |
| Moderador que corrige especialistas e impõe termos | Moderar com perguntas; adotar a linguagem dos participantes |
| Quadro geral de todos os fluxos num diagrama de mensagens | Um cenário por diagrama; 5 a 9 mensagens |
| Mensagens sem dados ou com payload inventado sem dono | Declarar dados significativos e quem os produz |
| Event model com automação que decide regras | Mover regra para comando e eventos; automação só lê visão e dispara comando |
| Event model sem telas ou sem origem dos campos | Rodar a verificação de completude antes de fatiar |
| Impact map que começa por lista de funcionalidades | Recomeçar do objetivo; cortar entregável sem impacto |
| Objetivo vago ("melhorar a experiência") | Redigir resultado mensurável com horizonte |
| Mapa de evolução tratado como verdade, sem contestação | Rotular posições como hipóteses; revisar com quem conhece o mercado |
| Mesma técnica aplicada a qualquer problema | Voltar à tabela de perguntas e escolher pela pergunta |
| Roteiro seguido como sequência obrigatória, sem voltar | Iterar; repetir descobrir a organizar com decomposições alternativas |
| Voz dominante de pessoa sênior orienta o desenho | Nivelar participação, convidar quem não falou, facilitar o conflito |
| Conversa que desce a protocolos e classes dentro do processo de negócio | Mudar de notação; manter a história no nível do trabalho |
| Oficina sem saída: ninguém sabe o que fazer com o desenho | Definir antes quem consome o resultado e registrar decisões ao fim |

## Exemplo agnóstico

Cenário: empresa de locação de equipamentos. Pergunta da oficina: entender o processo atual de uma reserva comum. Escopo: granularidade média, as-is, pura (sem software).

**Domain story, as-is, pura: "Cliente reserva equipamento por telefone"**
```
Atores: Cliente (pessoa), Atendente (pessoa), Responsável de estoque (pessoa)
Objetos: pedido, ficha de reserva (papel), lista de disponibilidade (papel), confirmação

1. Cliente --solicita--> pedido  --> Atendente
2. Atendente --consulta--> lista de disponibilidade  --> Responsável de estoque
3. Responsável de estoque --informa--> disponibilidade --> Atendente
4. Atendente --preenche--> ficha de reserva
5. Atendente --envia--> confirmação --> Cliente

Anotações:
- passo 2: quando o item não está disponível, vira história separada ("reserva com item indisponível").
- premissa: reserva só vale com pagamento adiantado (confirmar com especialista).
- termo: "ficha" = registro único por reserva (nome do domínio, usar na linguagem).
```

**Mesma situação em to-be, digitalizada, escopo fino (trecho)**
```
1. Cliente --escolhe--> equipamento e período  --> Sistema de reservas
2. Sistema de reservas --verifica--> disponibilidade --> Sistema de estoque
3. Sistema de estoque --retorna--> disponibilidade --> Sistema de reservas
4. Sistema de reservas --registra--> reserva
5. Sistema de reservas --envia--> confirmação --> Cliente
```
Leitura para modelo: "reserva" vira entidade; "registra" vira comando; "verifica disponibilidade" vira consulta; período vira objeto de valor.

**Fluxo de mensagens de domínio para o mesmo cenário (contextos candidatos: Reservas, Estoque, Pagamento)**
```
1. Cliente         --Comando: SolicitarReserva(clienteId, equipamento, periodo)--> Reservas
2. Reservas        --Consulta: DisponibilidadeDe(equipamento, periodo)--> Estoque
3. Estoque         --Resposta: Disponivel(sim|nao, quantidade)-----------> Reservas
4. Reservas        --Comando: CobrarAdiantamento(reservaId, valor)-----> Pagamento
5. Pagamento       --Evento: AdiantamentoConfirmado(reservaId)----------> Reservas
6. Reservas        --Evento: ReservaConfirmada(reservaId, clienteId, equipamento, periodo, valor)--> Cliente, Estoque
```
Sinal de alerta: Reservas depende da consulta a Estoque (2) e Estoque depende do evento de Reservas (6), dependência nos dois sentidos. Avaliar se Estoque deve mesmo reagir ao evento ou se a disponibilidade por período pertence a Reservas ([./09-context-mapping.md](./09-context-mapping.md)).

**Trecho de event model (fatia "confirmar reserva")**
```
Tela: Confirmação de reserva (campos: equipamento, período, valor)
Comando: ConfirmarReserva(reservaId)
Evento: ReservaConfirmada(reservaId, clienteId, equipamento, periodo, valor)
Origem dos campos: evento anterior ReservaSolicitada(reservaId, clienteId, equipamento, periodo, valor)
Visão: ReservasDoCliente(clienteId) -> lista de reservas confirmadas

Cenário (dado-quando-então):
  Dado: ReservaSolicitada(R1, C1, E1, P1, V1) e AdiantamentoConfirmado(R1)
  Quando: ConfirmarReserva(R1)
  Então: ReservaConfirmada(R1, C1, E1, P1, V1)

Cenário de visão (dado-então):
  Dado: ReservaConfirmada(R1, C1, E1, P1, V1)
  Então: ReservasDoCliente(C1) contém R1
```

**Impact map (trecho)**
```
Objetivo: reduzir a zero as reservas perdidas por falta de resposta em 2 trimestres
  Ator: cliente
    Impacto: confirma a reserva na mesma conversa em vez de ligar depois
      Entregável: confirmação imediata de disponibilidade
  Ator: atendente
    Impacto: deixa de consultar o estoque manualmente
      Entregável: visão única de disponibilidade
```

## Referências

**Livros**

- Stefan Hofer, Henning Schwentner, *Domain Storytelling: A Collaborative, Visual, and Agile Way to Build Domain-Driven Software*, caps. 9 a 12 (linguagem, fronteiras de subdomínio, requisitos com story mapping, modelo de objetos) (não aberto: citado por conhecimento consolidado; confirmado pelas páginas abertas do site do método) — https://domainstorytelling.org/book — embasa: autoria, escopo do livro, como histórias viram requisitos, fronteiras e modelo.
- Gojko Adzic, *Impact Mapping: Making a Big Impact with Software Products and Projects* (não aberto: citado por conhecimento consolidado; confirmado pelo site do método) — https://gojko.net/books/impact-mapping — embasa: origem da técnica, público e uso em planejamento iterativo.
- Evelyn van Kelle, Gien Verschatse, Kenny Baas-Schwegler, *Collaborative Software Design: How to facilitate domain modeling decisions*, caps. 2, 6, 7 e 12 (texto não aberto: citado por conhecimento consolidado; confirmado pela página da editora e por outras fontes abertas) — https://www.manning.com/books/collaborative-software-design — embasa: técnicas cobertas, facilitação, poder, viés cognitivo, documentação pós-oficina.

**Artigos/papers**

- Adam Dymitruk e colaboradores, *What is Event Modeling?* — https://eventmodeling.org/posts/what-is-event-modeling/ — embasa: blocos, sete passos, completude, dado-quando-então.
- *Event Modeling Cheatsheet* — https://eventmodeling.org/posts/event-modeling-cheatsheet/ — embasa: os quatro blocos e os quatro padrões, fatias.
- Impact mapping: *Most impact mapping* (InfoQ) — https://www.infoq.com/articles/most-impact-mapping — embasa: uso do impact mapping para limitar escopo, premissas visíveis, mapa inicial como hipótese.

**Blogs**

- Entrevista com Stefan Hofer (Tech Lead Journal, episódio 75) — https://techleadjournal.dev/episodes/75/ — embasa: história como cenário concreto, as-is e to-be, granularidade, comparação com event storming, dicas de oficina e de oficina remota, pontos de falha, de histórias a modelo.
- Thoughtworks Technology Radar, *Domain storytelling* — https://thoughtworks.com/radar/techniques/domain-storytelling — embasa: domain storytelling como alternativa ou complemento ao event storming.

**Sites/guias de referência**

- Domain Storytelling (site do método) — https://domainstorytelling.org/ — embasa: propósito, recursos e ferramenta aberta de apoio.
- Domain Storytelling, guia rápido — https://domainstorytelling.org/quick-start-guide — embasa: notação, regras de frase, eixos de escopo, papéis e passos da oficina.
- Domain Storytelling para requisitos — https://domainstorytelling.org/requirements — embasa: de histórias a requisitos e backlog.
- Domain Storytelling e DDD — https://domainstorytelling.org/domain-driven-design — embasa: linguagem ubíqua, fronteiras de contextos, ponte para modelo tático.
- Domain Storytelling, artigos — https://domainstorytelling.org/articles — embasa: existência de material sobre comunicação entre contextos e comparação com notações de processo.
- Impact Mapping (site do método) — https://www.impactmapping.org/ — embasa: níveis do mapa, agrupamento por ator, priorização do objetivo ao entregável, como conduzir a sessão.
- DDD Crew, *DDD Starter Modelling Process* — https://github.com/ddd-crew/ddd-starter-modelling-process — embasa: os oito passos, técnicas por passo, quando pular ou iterar.
- DDD Crew, *Domain Message Flow Modelling* — https://github.com/ddd-crew/domain-message-flow-modelling — embasa: notação, passos, faixa de 5 a 9 mensagens, uso após contextos candidatos.
- Wardley Maps, glossário: estágios de evolução — https://www.wardleymaps.com/glossary/evolution-stages — embasa: quatro estágios e implicações de construir, comprar e terceirizar.
- Wikipedia, *Wardley map* — https://en.wikipedia.org/wiki/Wardley_map — embasa: eixos do mapa, movimento dos componentes, crítica sobre premissas.
