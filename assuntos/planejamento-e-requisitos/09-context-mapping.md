---
assunto: "planejamento-e-requisitos"
topico: "context-mapping"
resumo: "Mapa de contextos como ferramenta de planejamento: padrões de relacionamento entre bounded contexts, direção upstream/downstream, dinâmica de poder entre times, como desenhar, manter e usar o mapa para achar riscos de integração e dependências de roadmap."
quando_ler: "ao integrar dois ou mais bounded contexts ou times, ao planejar dependências de roadmap, ao escolher entre aceitar o modelo de outro contexto, traduzi-lo ou separar caminhos, ou ao herdar um sistema cujas fronteiras ninguém sabe descrever."
relacionados: [planejamento-e-requisitos/05-riscos-premissas-e-incertezas, planejamento-e-requisitos/06-linguagem-ubiqua, planejamento-e-requisitos/07-subdominios-e-destilacao-do-dominio, planejamento-e-requisitos/08-bounded-contexts, planejamento-e-requisitos/10-event-storming, planejamento-e-requisitos/17-estimativa, planejamento-e-requisitos/18-priorizacao-de-escopo, planejamento-e-requisitos/19-roadmap-incremental]
---
# Context mapping: relações entre contextos

## Conceitos

**Context map (mapa de contextos).** Visão global e realista de todos os modelos em jogo no projeto e nos sistemas com que ele se integra. Cada nó é um bounded context ([08-bounded-contexts](./08-bounded-contexts.md)); cada aresta é um ponto de contato com um padrão de relacionamento nomeado. O mapa descreve o terreno existente; transformações vêm depois. Ele existe porque as restrições entre contextos chegam por canais não técnicos (prioridade de outro time, calendário, política) e são difíceis de relacionar às decisões de design que afetam. O mapa torna esses canais visíveis.

**Duas dimensões em cada aresta.** Toda relação tem (a) um lado técnico: onde os modelos se tocam, qual contrato atravessa a fronteira, como a tradução é feita; e (b) um lado organizacional: quem controla cada lado, quem pode mudar o contrato, quem depende de quem. O mapa só serve ao planejamento quando registra as duas.

**Relações entre times (classificação de partida).**

- **Mutuamente dependentes:** as entregas de ambos só funcionam juntas. Aponta para *partnership*.
- **Upstream/downstream:** as ações do upstream afetam o downstream; as do downstream não afetam de modo significativo o upstream. O upstream pode ter sucesso independentemente do destino do downstream. A influência (código, calendário, capacidade de resposta a mudanças) flui do upstream ao downstream, nunca o contrário.
- **Livres:** mudanças no outro contexto não afetam o sucesso nem o fracasso. Sem vínculo técnico ou organizacional. Aponta para *separate ways*.

**Padrões de relacionamento.**

| Padrão | Definição | Papel |
|---|---|---|
| **Partnership** | Dois contextos cujas falhas de desenvolvimento derrubam a entrega de ambos. Planejamento coordenado, integração gerida em conjunto, interfaces evoluídas por cooperação, funcionalidades interdependentes agendadas para o mesmo release. | Simétrico |
| **Shared kernel** | Subconjunto pequeno e explicitamente delimitado do modelo (com o código ou esquema de dados associado), compartilhado por dois times. Não muda sem consulta ao outro time. Exige integração contínua do kernel. | Simétrico |
| **Customer/supplier** | Upstream-downstream em que as prioridades do downstream entram no planejamento do upstream; requisitos do downstream são negociados e orçados. Testes de aceitação conjuntos, rodando na integração contínua do upstream, protegem a interface. | Assimétrico, com negociação |
| **Conformist** | O downstream adota o modelo do upstream sem tradução. Simplifica a integração e compartilha a linguagem, mas limita o design do downstream. | Assimétrico, downstream cede |
| **Anticorruption layer (ACL)** | O downstream isola seu modelo com uma camada que fala com o upstream pela interface existente e traduz entre os dois modelos. Pouca ou nenhuma mudança no upstream. | Assimétrico, downstream se defende |
| **Open host service (OHS)** | O upstream define um protocolo aberto que expõe o subsistema como conjunto de serviços para todos os que precisam integrar. Casos idiossincráticos de um único cliente são atendidos por tradutores pontuais, e o protocolo permanece simples. | Upstream serve muitos |
| **Published language (PL)** | Linguagem compartilhada, bem documentada, que expressa a informação de domínio necessária como meio de comunicação entre contextos. Pode ser padrão da indústria ou criada pela organização. Frequentemente combinada com OHS. | Upstream (formato de troca) |
| **Separate ways** | Contextos sem relação significativa ficam totalmente desconectados; cada um encontra soluções simples e especializadas. Integração é sempre cara e, às vezes, o benefício é pequeno. | Nenhum vínculo |
| **Big ball of mud** | Parte do sistema com modelos misturados e fronteiras inconsistentes. Não é meta: é marcação de risco. O objetivo é impedir que a bagunça se propague para os contextos vizinhos. | Marcação de qualidade |

**Papéis que se combinam.** OHS e PL são papéis do lado upstream; conformist e ACL são papéis do lado downstream. Um upstream com OHS tem clientes downstream, e cada um deles pode ser conformista ou construir sua ACL. Partnership e shared kernel são simétricos: trocar os lados não muda o significado. Customer/supplier é a forma de upstream-downstream em que o downstream tem voz no planejamento; upstream-downstream genérico não implica customer/supplier e isso deve ser declarado.

**Dinâmica de poder.** O padrão correto depende de quem tem a palavra final sobre o contrato. Uma escala útil para registrar o poder do downstream: sem voz, influência informal, voz consultiva, direito de veto, decisão plena do contrato (monopólio do consumidor). Quanto menor o poder do downstream, mais o padrão tende a conformist ou ACL; quanto maior, mais tende a customer/supplier ou partnership.

**Custo de cada família de padrões.** Padrões de cooperação (partnership, shared kernel, customer/supplier) gastam pouco código e muita comunicação; exigem processo e disciplina entre os times. ACL gasta código e quase nenhuma comunicação. Os padrões não são intercambiáveis: tentar partnership em ambiente sem colaboração é beco sem saída.

**Tamanho prático.** O time é em geral a maior unidade que consegue compartilhar um modelo de forma eficaz. Vários contextos podem pertencer ao mesmo time (então a relação é decisão sobretudo arquitetural), mas um contexto não deveria pertencer a vários times.

**O que o mapa não é.** Não é diagrama de componentes nem de implantação, e não é UML rigoroso. É um instrumento de trabalho, "fuzzy" como um quadro branco, revisado conforme o entendimento cresce.

### Como desenhar e manter o mapa (procedimento)

1. **Definir a pergunta e o público.** Uma pergunta por mapa. Quem decide com este mapa? Mapas diferentes servem a perspectivas diferentes (risco de entrega, propagação do modelo, influência entre times).
2. **Reunir as pessoas.** Representantes dos contextos envolvidos (engenharia, produto, especialistas de domínio). O mapa exige julgamento; o consenso se constrói em discussão, e consenso rápido pode refletir viés comum, então desafie candidatos recorrentes.
3. **Levantar candidatos a contexto.** A partir do mapeamento de eventos do domínio ([10-event-storming](./10-event-storming.md)) e do desenho do sistema existente. Sinais de contexto distinto: mesmo termo com significados diferentes (homônimos), mesmo conceito com usos diferentes, sistema externo, componente legado, propriedade de time, coesão de dados, fonte única de verdade, escopo cognitivo.
4. **Delimitar e nomear.** Dar nome a cada contexto. Só entram os que interagem com o escopo. Registrar subdomínio ([07-subdominios-e-destilacao-do-dominio](./07-subdominios-e-destilacao-do-dominio.md)) e dono.
5. **Levantar as relações.** Um contexto de cada vez, ouvindo os dois lados; mesclar e usar as divergências como pauta. Definir direção (influência) e padrão por lado; registrar contrato, mecanismo e poder do downstream.
6. **Marcar problemas.** Ambiguidades, sobreposições, propriedade incerta, big ball of mud.
7. **Simplificar.** Retirar separate ways e contextos sem importância para a pergunta; remover contextos cujo contato está encapsulado por um OHS estável; gerar mapas filtrados por tipo de relação.
8. **Validar.** Mostrar ao produto e aos times envolvidos; conferir contra o código e contra os incidentes passados.
9. **Usar.** Alimentar o planejamento do roadmap, a priorização, as estimativas e o registro de riscos (ver abaixo).
10. **Manter.** Versionar junto com a documentação (texto simples versionável é preferível a imagem sem fonte), com dono e gatilhos de revisão. Atualizar quando as decisões de integração mudarem e referenciar o mapa em revisões de código ao decidir onde um conceito pertence.

### Usando o mapa para riscos e roadmap

- **Dependência de entrega.** Cada aresta upstream-downstream é uma dependência de planejamento. Toda entrega do downstream que precisa de algo novo do upstream herda a capacidade e a prioridade do upstream. Registre essas dependências no roadmap ([19-roadmap-incremental](./19-roadmap-incremental.md)) e na estimativa ([17-estimativa](./17-estimativa.md)).
- **Gargalo.** Um contexto upstream com muitos downstreams e pouca capacidade é gargalo organizacional. Respostas: OHS com PL para reduzir a negociação caso a caso, replanejar ordem de entrega, ou elevar o contexto a prioridade ([18-priorizacao-de-escopo](./18-priorizacao-de-escopo.md)).
- **Risco de poder assimétrico.** Downstream sem voz sobre um upstream instável: registre como risco em [05-riscos-premissas-e-incertezas](./05-riscos-premissas-e-incertezas.md) e prepare mitigação (ACL, contrato testado, plano B).
- **Risco de cooperação sem condições.** Partnership ou shared kernel entre times sem cadência comum é risco de atraso para ambos.
- **Risco de propriedade.** Contexto sem dono claro: nenhuma decisão de integração é possível. Resolver a propriedade antes de comprometer data.
- **Descompasso entre mapa e organização.** O mapa revela quando a organização trabalha contra o projeto (fronteiras de time cortando o modelo, ou vários times no mesmo contexto). Estruturas de times e o efeito da organização na arquitetura são tratados em [../sociotecnico/](../sociotecnico/); aqui basta registrar o descompasso como risco e escolher padrões que o toleram (por exemplo, ACL quando a organização não permite colaboração).
- **Planejamento de mudança de padrão.** Passar de conformista para ACL, de shared kernel para OHS, ou de separate ways para integração é trabalho planejável. A implementação da camada anticorrupção e as estratégias de migração gradual de legado estão em [../integracao-e-legado/](../integracao-e-legado/). Contratos e versionamento de interfaces estão em [../apis-e-contratos/](../apis-e-contratos/). Notações de diagramas de arquitetura estão em [../decisoes-e-documentacao/](../decisoes-e-documentacao/). A estruturação em estilos arquiteturais está em [../arquitetura-e-estilos/](../arquitetura-e-estilos/).

## Regras

1. **DEVE** mapear o estado atual (as-is) antes de qualquer desenho de estado desejado (to-be). Porque: mapear o futuro imaginado esconde as restrições reais que vão limitar a mudança.
2. **DEVE** nomear cada bounded context e usar o nome na linguagem ubíqua da equipe ([06-linguagem-ubiqua](./06-linguagem-ubiqua.md)). Porque: contextos sem nome não podem ser discutidos nem protegidos.
3. **DEVE** registrar em cada aresta: os dois contextos, o padrão por lado, a direção upstream/downstream, o que atravessa a fronteira (contrato ou linguagem), o mecanismo técnico de integração, os times donos e o poder do downstream sobre o contrato. Porque: aresta só com um traço não permite achar risco nem decidir prioridade.
4. **DEVE** definir a relação a partir dos dois lados e comparar. Porque: divergência entre a visão do upstream e a do downstream (um acha que é partnership, o outro acha que é conformista) é o sinal mais barato de conflito futuro.
5. **DEVE** decidir upstream/downstream pela direção da influência real (quem pode mudar sem pedir permissão), não pela direção do fluxo de dados nem pela hierarquia no organograma. Porque: um contexto que apenas consome dados pode ser upstream do modelo; um que publica dados pode ser downstream em prioridade.
6. **DEVE** marcar explicitamente áreas ambíguas ou sobrepostas (por exemplo, com um sinal de atenção). Porque: ambiguidade não marcada esconde risco; são as áreas prioritárias para resolver.
7. **DEVE** incluir apenas os contextos com que o seu software interage e que o afetam; o restante pertence a mapas de outros times. Porque: mapa que tenta mostrar tudo fica ilegível.
8. **DEVE** produzir mapas pequenos, cada um para uma pergunta específica (propagação de modelo, influência entre times, riscos de entrega), em vez de um único mapa total. Porque: um mapa completo com muitas relações é ilegível e ninguém o usa.
9. **DEVE** tratar o mapa como artefato versionado, com data, dono e gatilhos de revisão. Porque: mapa sem manutenção vira documento histórico e engana o planejamento.
10. **DEVE** escolher o padrão pela combinação de (a) qualidade de comunicação entre os times, (b) quem tem o poder sobre o contrato, (c) tipo de subdomínio (núcleo, suporte, genérico), (d) estabilidade do modelo upstream. Porque: esses quatro fatores determinam o custo e a viabilidade de cada padrão.
11. **DEVE** isolar o subdomínio núcleo ([07-subdominios-e-destilacao-do-dominio](./07-subdominios-e-destilacao-do-dominio.md)) de modelos externos fracos, com ACL ou fronteira equivalente. Porque: aderir ao modelo de um fornecedor fraco degrada o ativo de maior valor do negócio.
12. **DEVE** manter o kernel compartilhado pequeno, com consulta obrigatória para mudança e testes de integração rodando em todos os contextos que o usam. Porque: o kernel é a dependência mais íntima possível e qualquer mudança afeta todos os lados.
13. **DEVE** combinar partnership e shared kernel com instituição de processo (planejamento conjunto, sincronização frequente). Porque: sem processo, esses padrões viram acoplamento sem governança.
14. **DEVERIA** aceitar ser conformista quando o upstream segue padrão estabelecido e estável, ou quando o modelo do upstream já é adequado ao seu uso. Porque: a conformidade elimina a tradução e compartilha a linguagem a custo mínimo.
15. **DEVERIA** usar ACL quando o upstream é legado, instável, mal fatorado ou sem motivação para atender ao downstream e a integração é necessária. Porque: a interface grande com um modelo estranho acaba por distorcer o modelo do downstream de forma ad hoc.
16. **DEVERIA** oferecer OHS com linguagem publicada quando o contexto atende muitos clientes. Porque: um tradutor sob medida por cliente atola o time com manutenção e medo de mudar.
17. **DEVERIA** escolher separate ways quando duplicar é mais barato do que coordenar, o subdomínio é genérico e não se espera colaboração futura. Porque: a integração é sempre cara e às vezes o benefício é pequeno.
18. **DEVERIA**, em customer/supplier, tratar o downstream como cliente e o upstream como fornecedor: negociar e orçar os requisitos do downstream no planejamento do upstream e incluir testes de aceitação conjuntos na integração contínua do upstream. Porque: dá ao downstream compromisso e prazo conhecidos, libera o upstream para mudar sem medo de efeitos colaterais e protege o downstream de regressões silenciosas.
19. **DEVERIA** cruzar o mapa com o roadmap ([19-roadmap-incremental](./19-roadmap-incremental.md)) e com a priorização ([18-priorizacao-de-escopo](./18-priorizacao-de-escopo.md)): toda entrega que atravessa uma aresta carrega a dependência de planejamento daquela aresta. Porque: o mapa é onde as dependências entre times aparecem antes de virarem atraso.
20. **EVITAR** partnership ou shared kernel entre times sem colaboração real (fusos distantes, falta de cadência comum, um time controlando a integração). Porque: o padrão exige comunicação que não existe e a relação degenera.
21. **EVITAR** confiar em promessas do upstream sem incentivo para cumpri-las e planejar sobre funcionalidades que não existem. Porque: o downstream atrasa até aprender a viver com o que recebe; sem incentivo, tratar a relação como conformista ou usar ACL.
22. **EVITAR** dar ao downstream poder de veto sobre todas as mudanças do upstream, e processos de pedido de mudança com aprovações complexas. Porque: o desenvolvimento do upstream trava; o equilíbrio é negociar e orçar os pedidos.
23. **EVITAR** usar um modelo de domínio existente como linguagem de intercâmbio entre contextos. Porque: ele congela e deixa de responder a novas necessidades; use linguagem publicada própria para a troca.
24. **EVITAR** esconder a ambiguidade de termos com palavras de tradução inventadas. Porque: o mesmo termo com significados distintos indica contextos distintos, não vocabulário a harmonizar.
25. **EVITAR** tratar big ball of mud como destino. Porque: sem fronteiras não há como descrever contextos; trate-o como zona isolada e impeça a propagação do seu modelo.

## Decisões

**Escolha do padrão por lado.**

| Se | Faça | Senão |
|---|---|---|
| Falha em qualquer dos dois contextos derruba a entrega de ambos, e os times colaboram com cadência comum | **Partnership**: planejamento coordenado, interfaces evoluídas em conjunto, funcionalidades interdependentes no mesmo release | Se a colaboração é fraca, não use partnership: customer/supplier, ACL ou separate ways |
| Dois contextos precisam do mesmo submodelo, a duplicação custa mais que a coordenação, e os times são o mesmo ou colaboram forte | **Shared kernel** pequeno, com processo e testes de integração em ambos | Se os times querem evoluir de forma independente ou o submodelo é instável, publique um contrato (OHS/PL) em vez de compartilhar código |
| O downstream tem voz real no planejamento do upstream | **Customer/supplier**: prioridades negociadas e orçadas, testes de aceitação conjuntos | Se o upstream não tem incentivo a atender o downstream, passe a conformist ou ACL |
| O upstream tem o poder e o modelo é adequado, estável ou padrão da indústria | **Conformist** | Se o modelo é ruim, instável ou conflita com o núcleo, **ACL** |
| O upstream tem o poder, o modelo é legado, instável ou estranho e a integração é necessária | **ACL** no downstream | Se o modelo já se encaixa no seu uso, conformist (sem custo de tradução) |
| O contexto serve muitos consumidores | **OHS** com **PL** documentada e versionada | Se há um único consumidor e a relação é pontual, um tradutor pontual ou ACL basta |
| Um cliente tem necessidade idiossincrática e o protocolo aberto não deve mudar por ele | **Tradutor pontual** só para esse cliente, protocolo intacto | Se várias necessidades idênticas surgirem, promova a necessidade ao protocolo |
| Não há relação funcional significativa, ou a coordenação custa mais que a duplicação, e o subdomínio é genérico | **Separate ways**: duplique a capacidade mínima | Se o subdomínio é núcleo, ou a duplicação causa inconsistência, ou colaboração futura é esperada, não separe |
| O contexto não tem fronteiras claras | Marque como **big ball of mud**, isole-o e meça o que atravessa | Se uma fatia coesa pode ser extraída, trate-a como contexto candidato ([08-bounded-contexts](./08-bounded-contexts.md)) |

**Quem é upstream.**

| Pergunta | Se a resposta é "sim" |
|---|---|
| Este contexto pode mudar seu modelo ou contrato sem pedir permissão ao outro? | Ele é upstream em relação ao outro |
| A falha do outro contexto impede este de entregar, e o outro entrega sem este? | Este é downstream: escolha customer/supplier, conformist ou ACL conforme o poder |
| A falha de qualquer um dos dois impede o outro de entregar? | Há dependência mútua: considere partnership, se houver cadência comum |
| Este contexto seguiria seu caminho com o outro desaparecendo? | Ele é upstream ou livre; se não houver relação, separate ways |
| O outro contexto precisa de aprovação do dono deste para mudar o que usa? | Este é upstream com poder; o downstream precisa de padrão defensivo ou de negociação |

**Estado do mapa.**

| Se | Faça | Senão |
|---|---|---|
| O sistema já existe | Mapeie o as-is primeiro; marque dívidas e ambiguidades | Se é projeto novo, desenhe o to-be, mas registre as premissas sobre os times que ainda não existem |
| Há objetivo de mudança | Produza um segundo mapa to-be e liste as mudanças de padrão como trabalho planejável | Se não há objetivo, mantenha só o as-is e revise-o em gatilhos |
| Há mudança de time, de fornecedor ou de contrato | Revise as arestas afetadas | Se nada mudou, revise em cadência fixa (por exemplo, trimestral) |

> Nota (posição minoritária): uma fonte secundária descreve o OHS como o caso em que os consumidores detêm o poder e o upstream os protege com interface estável. A posição dominante (definição original) é que o OHS coloca o provedor na posição upstream, definindo um protocolo para muitos clientes, cada um conformista ou com ACL. As duas leituras concordam no uso prático: o upstream estabiliza a interface porque tem muitos consumidores.

> Nota (posição minoritária): a definição por times (quem é dono do contexto) falha em organizações pequenas ou instáveis, onde a propriedade é incerta. Um relato prático adotou relações definidas pela perspectiva do modelo, não do time. Adote a posição dominante (registrar os times) quando a propriedade é clara e a perspectiva do modelo quando não é, anotando a incerteza de propriedade como risco.

## Checklist

**Ao planejar**

- [ ] A pergunta que o mapa deve responder está escrita (por exemplo, "onde a entrega X depende de outro time?").
- [ ] Os bounded contexts do escopo estão listados, nomeados e com dono (ou com a propriedade marcada como incerta).
- [ ] Os sistemas externos e legados com que se integra estão incluídos como contextos.
- [ ] O vocabulário dos padrões foi explicado a todos os participantes antes de desenhar.
- [ ] Os participantes incluem representantes dos dois lados de cada relação importante.
- [ ] O estado (as-is ou to-be) e a data estão no mapa.
- [ ] Para cada aresta: padrão de cada lado, direção, contrato, mecanismo técnico, times, poder do downstream.
- [ ] Os subdomínios núcleo/suporte/genérico estão anotados em cada contexto.
- [ ] Áreas ambíguas e sobrepostas estão marcadas.
- [ ] As arestas de maior risco estão cruzadas com os itens do roadmap que as atravessam.
- [ ] Há dono do mapa e gatilhos de revisão definidos.

**Ao revisar**

- [ ] Cada aresta foi descrita por ambos os lados e as divergências foram resolvidas ou registradas.
- [ ] Nenhuma relação assume padrão de cooperação sem a cadência de comunicação correspondente.
- [ ] Todo conformista foi escolhido de propósito e o custo para o design foi aceito; não é conformidade por omissão.
- [ ] O subdomínio núcleo não depende diretamente de um modelo externo fraco sem ACL ou equivalente.
- [ ] Todo shared kernel tem limite explícito, dono, processo de mudança e testes de integração para todos os usuários.
- [ ] Todo OHS tem linguagem publicada documentada e política de mudança conhecida pelos consumidores.
- [ ] Os separate ways declarados têm justificativa (custo de coordenação, subdomínio genérico, sem colaboração futura).
- [ ] Contextos que são big ball of mud estão isolados e nenhum modelo seu vaza para os vizinhos.
- [ ] Não há contexto com vários times como donos, nem ciclo de dependência upstream-downstream não percebido.
- [ ] O mapa reflete as mudanças recentes de times, fornecedores e contratos.
- [ ] As dependências do mapa aparecem como itens e marcos no roadmap.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mapa gigante com dezenas de relações, ilegível, que ninguém consulta | Dividir em mapas por pergunta; remover separate ways e contextos isolados por OHS bem desenhado; filtrar por tipo de relação |
| Mapa desenhado só uma vez, na kickoff, e nunca revisado | Definir dono, data e gatilhos de revisão; revisar a cada mudança de time, fornecedor ou contrato |
| Aresta sem padrão, só com um traço ("integra com") | Exigir padrão, direção, contrato e times em toda aresta |
| Partnership declarada entre times sem reunião de planejamento comum nem cadência | Reclassificar para customer/supplier, conformista ou ACL; ou instituir o processo de verdade |
| Downstream planeja sobre funcionalidades prometidas pelo upstream sem prioridade nem orçamento | Tratar como conformista ou construir ACL; só contar com o que está orçado e priorizado pelo upstream |
| Time inteiro conformista de um fornecedor fraco, com o modelo do fornecedor espalhado pelo código do núcleo | Introduzir ACL na borda e migrar o núcleo para o modelo próprio |
| ACL em toda integração, mesmo com upstream estável, de padrão da indústria e adequado | Aceitar conformidade nesse caso; reservar ACL ao que ameaça o modelo |
| Shared kernel que cresce sem limite e vira o "modelo central" de tudo | Reduzir ao mínimo, mover o resto para o contexto dono, ou trocar por OHS com linguagem publicada |
| Mudança no kernel feita por um time sem aviso, quebrando o outro | Exigir consulta, testes de integração dos dois lados e versionamento do kernel |
| Pedidos de mudança ao upstream que passam por comitê e levam meses | Instituir customer/supplier com priorização conjunta ou escolher ACL para não depender do upstream |
| Downstream com veto sobre todas as mudanças do upstream, que não consegue evoluir | Substituir o veto por testes de aceitação conjuntos e negociação orçada |
| OHS com tradutor sob medida para cada cliente | Promover as necessidades comuns ao protocolo; manter tradutor pontual só para o caso idiossincrático |
| Linguagem de intercâmbio = modelo interno do upstream | Criar linguagem publicada própria, documentada, versionada e separada do modelo interno |
| Dois contextos duplicam o mesmo conceito com nomes ou regras divergentes e ninguém sabe quem manda | Marcar a sobreposição no mapa; decidir um dono (kernel, customer/supplier) ou separar o conceito |
| Classes duplicadas em partes distintas da base de código (sinal de contextos mal separados na mesma área) | Tornar o contexto explícito; definir a relação entre as partes (kernel, ACL ou separate ways) |
| Separate ways em subdomínio núcleo, gerando duplicação e inconsistência de regra de negócio | Reintegrar com padrão adequado; reservar separate ways a genérico e baixo risco |
| Mapa mostra uma relação, mas times descrevem outra | Reunir os dois lados, acertar o padrão e registrar o acordo |
| Propriedade de contextos incerta; mapa só em termos de times | Descrever as relações do ponto de vista do modelo e tratar a propriedade incerta como risco |
| Mapa desenhado só com engenheiros, sem o negócio nem o produto | Validar contextos e relações com produto e especialistas de domínio |
| Big ball of mud tratado como contexto normal, com relações "bem definidas" | Marcar como zona de risco e proteger os vizinhos |
| Roadmap sem referência às arestas: entregas que dependem de outros times sem data | Anotar em cada item do roadmap as arestas que atravessa e o padrão/prazo da negociação |

## Exemplo agnóstico

### 1. Registro textual de um mapa (pequeno, uma pergunta)

Pergunta do mapa: "Quais entregas do próximo trimestre dependem de outro time e com que risco?" Estado: as-is. Data: AAAA-MM-DD. Dono: arquiteto da plataforma.

```
CONTEXTOS
  PEDIDOS        subdomínio: núcleo      time: T1   modelo: próprio
  PAGAMENTOS     subdomínio: suporte     time: T2   modelo: próprio
  CATALOGO       subdomínio: suporte     time: T3   modelo: próprio
  FISCAL_EXT     subdomínio: genérico    time: externo (fornecedor)  modelo: do fornecedor
  LEGADO_ESTOQUE subdomínio: suporte     time: T4 (incerto)          modelo: big ball of mud
  RELATORIOS     subdomínio: genérico    time: T5   modelo: próprio

RELAÇÕES   (U = upstream, D = downstream)
  R1  PAGAMENTOS(U) -> PEDIDOS(D)
      padrão U: OHS + PL        padrão D: conformista
      contrato: linguagem publicada de eventos de pagamento, documentada e versionada
      poder do downstream: voz consultiva
      risco: baixo
  R2  CATALOGO(U) -> PEDIDOS(D)
      padrão: customer/supplier
      contrato: consulta de itens/preço; testes de aceitação conjuntos na integração do U
      poder do downstream: influência no planejamento (orçado a cada ciclo)
      capacidade do upstream: limitada
      risco: médio (T3 atende poucos pedidos por ciclo)
  R3  FISCAL_EXT(U) -> PEDIDOS(D)
      padrão U: nenhum (fornecedor decide)      padrão D: ACL
      contrato: formato do fornecedor, traduzido na borda para o modelo de PEDIDOS
      poder do downstream: sem voz              estabilidade do upstream: baixa
      risco: alto (mudança do fornecedor sem aviso; prazo fora do controle)
  R4  LEGADO_ESTOQUE(U) -> PEDIDOS(D)
      padrão U: nenhum                          padrão D: ACL  (estoque é big ball of mud; nada do seu modelo entra em PEDIDOS)
      propriedade do upstream: incerta          poder do downstream: sem voz (não há com quem negociar)
      risco: alto (quem aprova mudança? quem responde por incidente?)
  R5  PEDIDOS(U) -> RELATORIOS(D)
      padrão U: PL (esquema de extração versionado)    padrão D: conformista
      poder do downstream: voz consultiva
      risco: baixo
  R6  CATALOGO <-> LEGADO_ESTOQUE
      padrão: separate ways (nenhuma integração; reconciliação manual por ora)
      risco: aceito; revisitar se o catálogo passar a exibir disponibilidade
  Áreas ambíguas (marcadas): conceito "item de pedido" tem dois significados em PEDIDOS e CATALOGO
```

### 2. Leitura de risco e dependência (pseudocódigo)

```
para cada relação r no mapa:
    se r.padrao == separate_ways:  r.risco = aceito; próxima relação    # não há dependência
    exposicao = 0
    se r.padrao_D == conformista e r.U.qualidade_modelo == fraca:  exposicao += 2
    se r.U.time != r.D.time e r.poder_D == sem_voz:                   exposicao += 2
    se r.U.time != r.D.time e r.poder_D in (informal, consultiva):    exposicao += 1
    se r.U.propriedade == incerta:                                    exposicao += 2
    se r.U.estabilidade == baixa:                                     exposicao += 2   # com qualquer padrão: a ACL
                                                                      # barateia a mudança, não a torna menos provável
    se r.U.capacidade == limitada:                                    exposicao += 2
    se r.padrao_U inclui PL versionada:                               exposicao -= 1
    se r.padrao in (partnership, shared_kernel) e not r.cadencia_comum: exposicao += 3
    se r.divergencia_entre_lados:                                     exposicao += 2
    r.risco = classificar(exposicao)      # até 1 = baixo; 2 ou 3 = médio; 4 ou mais = alto

conferência com o registro acima:
    R1: consultiva 1, PL versionada -1             = 0  baixo
    R2: capacidade limitada 2                      = 2  médio
    R3: sem voz 2, estabilidade baixa 2            = 4  alto
    R4: sem voz 2, propriedade incerta 2           = 4  alto
    R5: consultiva 1, PL versionada -1             = 0  baixo
    R6: separate ways                                   aceito

para cada item i do roadmap:
    arestas = relações atravessadas por i
    i.dependencias = [(r.U.time, r.padrao, r.risco) para r em arestas se r.U.time != i.time]
    se algum r tem risco alto:
        i.acao = "negociar prioridade/orçamento com r.U.time antes de comprometer data"
                 ou "construir ACL/stub e entregar contra o contrato, não contra o upstream"
```

### 3. Regras de revisão do mapa (gatilhos)

```
revisar quando:
  - mudar dono de um contexto (time criado, fundido ou desfeito)
  - mudar fornecedor ou contrato externo
  - nova integração entre contextos entrar em escopo
  - incidente causado por mudança num contexto vizinho
  - cadência trimestral (se nenhum dos anteriores ocorreu)
```

## Referências

**Livros**

- Eric Evans, *Domain-Driven Design Reference: Definitions and Pattern Summaries* (texto do autor, resumo dos padrões do livro *Domain-Driven Design*, parte "Maintaining Model Integrity"), seções Context Map, Partnership, Shared Kernel, Customer/Supplier, Conformist, Anticorruption Layer, Open-host Service, Published Language, Separate Ways e Big Ball of Mud — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: definições e intenção de cada padrão, o enunciado do context map, upstream/downstream, o cuidado com o veto do downstream e a promessa sem incentivo do upstream.
- Vlad Khononov, *Learning Domain-Driven Design*, cap. 4 "Integrating Bounded Contexts" — https://www.wantedly.com/companies/bebit/post_articles/962082 (resumo do capítulo por terceiros; a página da editora, https://www.oreilly.com/library/view/learning-domain-driven-design/9781098100124/ch04.html, não pôde ser aberta: acesso negado) — embasa: agrupamento em cooperação, customer/supplier e separate ways; critérios de uso e de evitar; guia de decisão (comunicação, poder, tipo de subdomínio, estabilidade do modelo, duplicação versus coordenação); implementação de shared kernel com testes de integração; OHS e linguagem publicada versionada.
- Vaughn Vernon, *Implementing Domain-Driven Design*, cap. 3 "Context Maps" (não aberto: citado por conhecimento consolidado; a página da editora retornou acesso negado). Confirmado em fonte aberta: a ideia de começar mapeando a situação atual do projeto e os relacionamentos de integração, e o conjunto de padrões (partnership, shared kernel, customer-supplier, conformist, ACL, OHS, PL), que também aparecem em https://contextmapper.org/docs/context-map/ — embasa: mapear o estado atual antes de desenhar o futuro.

**Artigos/papers**

- Alberto Brandolini, *Strategic Domain Driven Design with Context Mapping*, InfoQ — https://www.infoq.com/articles/ddd-contextmapping/ — embasa: critérios para separar contextos (homônimos, mesmo conceito com usos diferentes, sistemas externos, legado), mapa como instrumento "fuzzy" de trabalho, marcação de áreas ambíguas, custo comparado de ACL versus cooperação, time como maior unidade de compartilhamento de modelo, mapa que revela a organização contra o projeto.

**Blogs**

- Global App Testing Engineering, *Domain Cartographers: how to draw a Context Map* — https://www.globalapptesting.com/engineering/domain-cartographers-how-to-draw-a-context-map — embasa: processo prático de desenhar o mapa (candidatos, escrutínio, relações vistas dos dois lados, simplificação, mapas filtrados por tipo), a ilegibilidade do mapa completo, a propriedade incerta em organizações pequenas e o uso do mapa em planejamento técnico e revisões de código.

**Sites/guias de referência**

- DDD Crew, *Context Mapping* — https://github.com/ddd-crew/context-mapping — embasa: nove padrões e três relações de times (mutuamente dependentes, upstream-downstream, livres), mapas pequenos por pergunta, múltiplas perspectivas, explicar os padrões antes de desenhar.
- Context Mapper, *Context Map* — https://contextmapper.org/docs/context-map/ — embasa: relações simétricas (partnership, shared kernel) e assimétricas (upstream-downstream, customer-supplier), papéis upstream (OHS, PL) e downstream (conformist, ACL), mapas as-is e to-be, mapas de sistemas e organizacionais, atributo de poder do downstream.
- Context Mapper, *Partnership* — https://contextmapper.org/docs/partnership/ e *Shared Kernel* — https://contextmapper.org/docs/shared-kernel/ — embasa: simetria dessas duas relações.
- InnoQ, *Visualizing sociotechnical architectures with Context Maps* (resumo da palestra, DDD Europe 2020) — https://innoq.com/ch/talks/2020/02/context-map-talk-dddeurope-2020 — embasa: o mapa torna explícita a dinâmica organizacional e política implícita, além das integrações técnicas.
- Three Dots Labs, *Context Mapping* — https://academy.threedots.tech/knowledge/context-mapping — embasa: o que cada ponto de integração deve registrar (pontos de contato, contrato, tipo de relação) e quando fazer o mapa (antes de integrar, ao dividir contextos, quando o sistema orgânico perde coerência).
