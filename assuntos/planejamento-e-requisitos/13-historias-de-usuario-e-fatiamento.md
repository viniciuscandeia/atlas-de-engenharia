---
assunto: planejamento-e-requisitos
topico: historias-de-usuario-e-fatiamento
resumo: Histórias de usuário como unidade de escopo (cartão, conversa, confirmação; INVEST), fatiamento vertical de ponta a ponta com padrões de divisão, elephant carpaccio, user story mapping como ponte entre requisitos, MVP e roadmap, e tratamento de trabalho técnico e requisitos não funcionais no backlog.
quando_ler: ao quebrar um requisito ou épico em itens entregáveis, ao notar histórias grandes demais ou fatiadas por camada, ao montar o backlog inicial de um sistema novo, ao derivar releases ou um esqueleto funcional a partir de um mapa, ao decidir como registrar requisito não funcional ou trabalho técnico no backlog
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, planejamento-e-requisitos/12-casos-de-uso-e-especificacao-funcional, planejamento-e-requisitos/14-criterios-de-aceite-e-bdd, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, planejamento-e-requisitos/16-arquitetura-minima-viavel, planejamento-e-requisitos/17-estimativa, planejamento-e-requisitos/18-priorizacao-de-escopo, planejamento-e-requisitos/19-roadmap-incremental, produto-ux-e-processo/, entrega-continua/, testes-e-qualidade/]
---
# Histórias de usuário, fatiamento vertical e user story mapping

## Conceitos

**História de usuário.** Unidade pequena de escopo que descreve um incremento de comportamento do sistema com valor reconhecível para alguém (usuário, cliente, operador, o próprio negócio). Não é documento de requisitos: é um token que promete uma conversa. O texto existe para identificar o requisito, lembrar o time do que foi discutido e permitir planejar; o detalhe nasce da conversa e é fixado em exemplos e testes.

**Os três Cs.**

- **Cartão**: descrição curta (um cartão físico ou um item de backlog). Serve para identificar, ordenar, estimar e anotar prioridade e custo. Formato usual: "Como <papel>, quero <capacidade>, para <benefício>". O formato é ferramenta de raciocínio, não regra: o "para" é a parte que ancora o valor.
- **Conversa**: troca contínua entre quem conhece o negócio e quem constrói. É onde objetivos, trade-offs, casos de borda e regras de negócio são decididos. Ocorre na estimativa, no planejamento da entrega e de novo quando a história entra em desenvolvimento.
- **Confirmação**: testes de aceitação que removem a incerteza residual e provam que a história está pronta. Exemplos concretos valem mais que prosa. Detalhe em [Critérios de aceite e BDD](./14-criterios-de-aceite-e-bdd.md).

**INVEST.** Checklist de qualidade de uma história:

| Letra | Critério | Significa na prática |
|---|---|---|
| I | Independent | Pouca sobreposição conceitual; pode ser agendada em qualquer ordem. Dependências residuais são aceitas e declaradas. |
| N | Negotiable | Captura a essência, não o contrato do detalhe; cliente e time co-criam os detalhes. |
| V | Valuable | Tem valor para o cliente ou usuário, não só para quem constrói. Camada isolada não tem valor. |
| E | Estimable | O time consegue dimensionar o bastante para ordenar. Falha por falta de entendimento, tamanho excessivo ou falta de experiência. |
| S | Small | Cabe com folga em um ciclo de entrega; vários cabem no mesmo ciclo. |
| T | Testable | Dá para dizer como verificar. Se ninguém sabe testar, a história é vaga ou não tem valor claro. |

**Épico, tema e feature.** Épico é só uma história grande demais para um ciclo de entrega: o rótulo sinaliza "ainda precisa ser dividida". Tema é um agrupamento de histórias relacionadas (por exemplo, tudo de relatórios), sem relação de tamanho com épico. "Feature" costuma designar o que é grande o bastante para ser liberado ou percebido pelo usuário; use como etiqueta, não como nível obrigatório de hierarquia. Ferramentas de backlog usam esses nomes com sentidos próprios: adote o vocabulário da ferramenta e registre-o no glossário do projeto ([Linguagem ubíqua](./06-linguagem-ubiqua.md)).

**Fatia vertical versus horizontal.** Uma fatia vertical atravessa todas as camadas necessárias (interface, lógica, persistência, integração, testes) para entregar um cenário estreito e funcionando. Uma fatia horizontal entrega uma camada inteira ("a API", "o esquema de dados", "a tela"). A fatia vertical pode ser demonstrada, testada de ponta a ponta e dá feedback real; a horizontal só funciona quando todas as outras camadas terminam, empurra integração e teste para o fim e esconde risco. O fatiamento vertical reduz o escopo do cenário (um caminho, um tipo de dado, uma regra), não a profundidade da implementação (uma fatia vertical não é "meia implementação sem testes").

**Elephant carpaccio.** Exercício e metáfora: cortar uma iniciativa em fatias tão finas (na versão do exercício, 2 a 6 minutos cada, 10 a 20 fatias) que cada uma ainda é visivelmente diferente da anterior, tem interface, entrada e saída, e entrega mais valor ou reduz mais risco que a anterior. Ensina que o corte deve ser guiado pela situação de negócio, não pela tecnologia. Ressalva do próprio criador: empilhar fatias não produz o todo automaticamente; a disciplina de qualidade interna (testes, refatoração) precisa acompanhar cada fatia.

**User story mapping.** Técnica de Jeff Patton que organiza histórias em um modelo bidimensional em vez de uma lista plana:

- **Eixo horizontal (narrativa)**: ordem em que se contaria o uso do sistema. Linha superior: **atividades** (grandes objetivos de usuário, "gerenciar pedidos"); abaixo, **tarefas** de usuário (verbos curtos, "criar pedido", "cancelar pedido") em nível de objetivo comparável. Atividades e tarefas formam a **espinha dorsal (backbone)**.
- **Eixo vertical (prioridade e detalhe)**: sob cada tarefa, histórias, variações, exceções e detalhes. Quanto mais alto, mais necessário. As "costelas" pendem da espinha.
- **Fatias de release**: linhas horizontais que cortam o mapa de ponta a ponta. A fatia superior é o menor conjunto de tarefas que permite ao usuário-alvo atingir seu objetivo (candidata a **esqueleto funcional**, walking skeleton, e a MVP). As seguintes aumentam riqueza e completude.
- **Por que supera a lista plana**: uma lista em ordem de construção não mostra o que o sistema faz, dificulta ver lacunas e obriga a priorizar centenas de itens um a um. O mapa mostra o todo, expõe passos ausentes e prioriza **variações dentro de uma atividade**, nunca atividades contra atividades (a espinha não se prioriza contra si mesma).

**Por que a técnica existe.** Requisitos (ver [Fundamentos de requisitos](./01-fundamentos-de-requisitos.md)) são abstratos demais para planejar entrega. Histórias os quebram em incrementos negociáveis; fatias verticais garantem que cada incremento seja verificável; o mapa devolve o contexto que a quebra em itens destrói e liga requisitos a MVP ([MVP](./15-mvp-produto-minimo-viavel.md)) e roadmap ([Roadmap incremental](./19-roadmap-incremental.md)).

**Fora deste tópico.** Casos de uso e especificação detalhada: [Casos de uso e especificação funcional](./12-casos-de-uso-e-especificacao-funcional.md). Critérios de aceite e BDD: [14](./14-criterios-de-aceite-e-bdd.md). Priorização: [18](./18-priorizacao-de-escopo.md). Estimativa: [17](./17-estimativa.md). Cerimônias, métodos de gestão do fluxo e descoberta de produto com pesquisa de usuários: [Produto, UX e processo](../produto-ux-e-processo/).

## Regras

1. **DEVE** escrever cada história como resultado observável por um papel identificável, com o benefício explícito. Porque: sem o "para quê" o time não negocia escopo nem reconhece quando a necessidade foi atendida.
2. **DEVE** tratar o cartão como promessa de conversa e registrar a confirmação (exemplos ou testes de aceitação) antes de a história entrar em desenvolvimento. Porque: história sem confirmação vira interpretação individual e retrabalho.
3. **DEVE** fatiar verticalmente: cada história atravessa as camadas necessárias para um cenário estreito e funcionando. Porque: só fatia vertical é demonstrável, testável e gera feedback antes do fim.
4. **DEVE** garantir que a história seja demonstrável a quem decide, mesmo que ainda não esteja liberada ao usuário final (liberação é decisão separada, controlável por mecanismos de liberação progressiva). Porque: "pronta" mede qualidade e comportamento; "liberada" mede estratégia.
5. **DEVE** dividir um épico só quando ele se aproxima do desenvolvimento, e dividi-lo junto (negócio e time técnico). Porque: dividir cedo gera desperdício quando prioridades mudam; dividir sem o técnico ignora complexidade e risco.
6. **DEVE** restringir deliberadamente cada fatia (um caminho, um papel, um tipo de dado, uma plataforma, uma regra) e registrar o que ficou de fora como histórias seguintes. Porque: o happy path primeiro é decisão; esquecer o erro é falha.
7. **DEVE** verificar INVEST (exceto "pequena") antes de dividir. Se a "história" é tarefa ou componente, agrupe-a com o que a torna valiosa antes de dividir. Porque: dividir item sem valor produz fragmentos sem valor.
8. **DEVE** representar requisitos não funcionais com alvo mensurável ([Cenários de atributos de qualidade](./03-cenarios-de-atributos-de-qualidade.md)) como restrição aplicada a várias histórias (critério de pronto ou critério de aceite) ou, se o trabalho for grande e isolável, como histórias próprias com valor declarado. Porque: requisito não funcional sem lugar no backlog não é construído nem verificado.
9. **DEVERIA** construir um mapa de histórias para qualquer produto ou funcionalidade com mais de poucas dezenas de itens, antes de ordenar o backlog. Porque: expõe lacunas, preserva contexto e permite fatiar releases por resultado.
10. **DEVERIA** formar o primeiro release a partir de uma fatia fina de ponta a ponta (esqueleto funcional) que exercite as camadas e as integrações de maior risco ([Arquitetura mínima viável](./16-arquitetura-minima-viavel.md)). Porque: valida arquitetura e entrega cedo, em vez de descobrir problemas de integração no fim.
11. **DEVERIA** preferir o divisor que isola o trabalho de menor valor (descartável) e que gera histórias de tamanho semelhante. Porque: permite cortar escopo sem mutilar o restante e dá liberdade de ordenação.
12. **DEVERIA** manter uma história de investigação (spike) apenas como último recurso, com prazo curto e critérios na forma de perguntas a responder. Porque: construir uma fatia fina costuma ensinar mais que investigar; investigação sem fim vira atraso.
13. **DEVERIA** envolver juntos quem entende o negócio, quem constrói e quem testa ao refinar uma história. Porque: cada um enxerga um conjunto distinto de casos, regras e riscos.
14. **EVITAR** dividir por camada ou por papel profissional ("backend", "frontend", "teste", "banco"). Porque: produz tarefas disfarçadas de histórias que só funcionam juntas e escondem integração tardia.
15. **EVITAR** dividir em tarefas minúsculas de uma pessoa. Porque: história descreve resultado e colaboração; tarefa organiza trabalho. Fino demais perde o resultado.
16. **EVITAR** forçar todo trabalho técnico no formato "Como… quero… para…". Porque: se o formato não fica claro, use item técnico, investigação ou tarefa com valor declarado em termos de risco, custo ou operação.
17. **EVITAR** hierarquias fixas de cinco níveis (tema, épico, feature, história, tarefa) quando o mapa já dá o contexto. Porque: níveis em excesso viram burocracia e discussão de rótulo.
18. **EVITAR** priorizar atividades da espinha entre si. Porque: sem todas as atividades o usuário não atinge o objetivo; a escolha real está nas variações de cada uma.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A história é grande demais para um ciclo de entrega | Aplique os padrões de divisão (abaixo) até obter fatias verticais pequenas | Se for pequena e testável, não divida |
| Fluxo com vários passos | Divida por **passos do fluxo**: fatia fina pelo caso mais comum de ponta a ponta, depois passos intermediários e exceções | Se o fluxo é um passo só, passe aos próximos padrões |
| Palavra como "gerenciar", "administrar" | Divida por **operações** (criar, consultar, alterar, remover) | Siga para regras |
| Mesmo objetivo atingível por caminhos ou regras distintos | Divida por **caminhos** ou **variações de regra de negócio**; implemente o caminho mais simples primeiro | Siga para dados |
| Complexidade vem da variedade de dados (tipos, formatos, volume) | Comece com um subconjunto e acrescente variações em histórias seguintes | Siga para interface |
| Complexidade está na interface | Interface mais simples primeiro; interface rica depois. Variante: API ou linha de comando antes da tela | Siga para esforço principal |
| A maior parte do esforço está na primeira variação e as demais são incrementais | A primeira história carrega a infraestrutura; as demais são pequenas e ordenáveis | Siga para simples/complexo |
| A história cresce a cada "e se…?" | Capture a versão mais simples como história própria com critérios mínimos; cada variação vira outra | Siga para qualidade |
| O difícil é ser rápido, seguro ou escalável, não funcionar | Divida em "funciona" e "atinge o alvo X"; marque o primeiro como dívida declarada, nunca como concluído em definitivo | Siga para investigação |
| Ninguém sabe como implementar e nenhum divisor de negócio ajuda | Spike curto com perguntas por critério, depois história de implementação | Tente outra vez com padrões diferentes |
| Nenhuma divisão útil existe | Permita a história ocupar dois ciclos, tratando como exceção que se inspeciona | Nunca normalize histórias grandes |
| Comprar resolve parte do problema | Fatia inicial com solução pronta ou processo manual; substitua depois se o valor se confirmar | Construa direto se o volume ou a estratégia exigir |
| Requisito não funcional afeta todas as histórias (ex.: acessibilidade, auditoria, tempo de resposta) | Critério de pronto ou restrição com alvo mensurável | Se o trabalho de atendê-lo for isolável e grande, vire história própria ligada a um valor |
| Trabalho técnico habilita funcionalidade futura | Item técnico no backlog com o risco ou custo evitado declarado, preferindo entregá-lo **dentro** da primeira fatia vertical que o exige | Se não houver primeira fatia que o exija, questione se é necessário agora |
| Sistema ou funcionalidade nova, escopo difuso | Mapa de histórias: enquadrar, mapear o todo (amplo e raso), explorar, fatiar releases | Para mudança pequena e entendida, basta uma lista curta |
| Vários caminhos de fatiar o primeiro release | Esqueleto funcional (fase de abertura), depois fase intermediária (completar), depois fase final (refinar) | Se o escopo já é uma única fatia, entregue direto |
| Produto existente | Identifique a espinha atual, priorize as novidades e faça um mapa pequeno por funcionalidade | Mapa do produto inteiro só se for revisar o todo |

**Quando dividir.** Mantenha o épico como épico enquanto estiver distante; divida quando se aproximar do desenvolvimento (de um ciclo e meio a três ciclos antes). Dividir tarde ainda é melhor que levar uma história grande para dentro do ciclo.

**Divisores em uma frase.** Passos de fluxo; operações; variações de regra; variações de dados; métodos de entrada ou interface; maior esforço primeiro; simples versus complexo; deferir desempenho ou outro atributo de qualidade; spike. Metapadrão: ache a complexidade central (em geral comportamento humano ou dependência externa), liste as variações (regras, tipos de usuário, interfaces, dados, entidades) e reduza-as a uma fatia completa que atravesse a parte complexa.

**Outros cortes úteis.** Manual versus automático; processamento em lote versus interativo; usuário único versus múltiplos; transitório versus persistente; estático versus dinâmico; ignorar versus tratar erros (sem engolir exceções); 0, 1, muitos; fluxo principal versus fluxos alternativos; escala pequena versus grande. "Esqueleto sobre muletas": entregar a parte visível ao usuário sobre solução provisória e trocar o motor depois, desde que a troca seja invisível.

> Nota (posição minoritária): alguns autores admitem histórias "técnicas" ou por camada quando o valor é de infraestrutura (trabalhos habilitadores com valor declarado) e as tratam como itens de backlog de primeira classe. A posição dominante, adotada aqui, é que se deve evitar a fatia por camada e embutir a infraestrutura na primeira fatia vertical que a exige; use itens habilitadores quando o trabalho é compartilhado por várias histórias, grande e não encaixável numa só. Divergência menor: o tamanho máximo vai de "poucos dias" a "poucas semanas de uma pessoa" conforme o autor; adote o limite que garante vários itens por ciclo de entrega e feedback frequente.

> Nota (posição minoritária): o formato "Como… quero… para…" tem críticos que o consideram um ritual vazio ("zumbi de template"). Alternativas legítimas: histórias de trabalho ("quando <situação>, quero <motivação>, para <resultado>") ou frases livres. O que não é negociável é o valor explícito e a conversa.

## Checklist

**Ao planejar**

- [ ] Os requisitos funcionais e os não funcionais relevantes estão levantados ([Fundamentos de requisitos](./01-fundamentos-de-requisitos.md)) e há um enquadramento (quem, o quê, por quê) para o que se vai mapear.
- [ ] O mapa de histórias cobre ponta a ponta o uso do sistema por cada papel crítico, com atividades e tarefas em nível de objetivo comparável.
- [ ] Variações, exceções e outros papéis foram explorados antes de decidir o corte.
- [ ] Cada release tem resultado-alvo e métrica de sucesso, não só lista de itens.
- [ ] O primeiro release é uma fatia fina de ponta a ponta que exercita camadas e integrações de risco.
- [ ] Os requisitos não funcionais têm alvo mensurável e lugar definido (critério de pronto, restrição ou história).
- [ ] Hipóteses e riscos relevantes viraram itens, spikes curtos ou fatias de aprendizado ([Riscos, premissas e incertezas](./05-riscos-premissas-e-incertezas.md)).
- [ ] O que ficou de fora de cada fatia está registrado como histórias seguintes ou como corte explícito.

**Ao revisar**

- [ ] A história atende INVEST; se falha em V, é tarefa ou componente e foi agrupada.
- [ ] Atravessa todas as camadas necessárias e pode ser demonstrada sozinha.
- [ ] Tem o "para quê" e um papel concreto (não "o sistema" ou "o usuário" genérico).
- [ ] Tem confirmação: exemplos ou critérios verificáveis ([Critérios de aceite e BDD](./14-criterios-de-aceite-e-bdd.md)).
- [ ] Cabe com folga em um ciclo de entrega, e cabem várias por ciclo.
- [ ] A restrição escolhida (um caminho, um dado, uma regra) é deliberada e visível.
- [ ] Ao dividir, o divisor escolhido isola trabalho de menor valor e dá fatias de tamanho próximo.
- [ ] Nenhuma história é "construir a camada X" ou "testar Y".
- [ ] Itens técnicos declaram o risco, custo ou resultado operacional que justificam.
- [ ] Histórias "funciona agora, rápido depois" estão marcadas com dívida declarada e história de acompanhamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Quadro cheio de itens "backend", "frontend", "banco", "teste"; "ainda não dá para demonstrar" | Refaça o corte por cenário estreito de ponta a ponta |
| Integração e teste acumulam no fim do ciclo | Fatie vertical e integre a cada fatia |
| Histórias que passam a maior parte do ciclo "em andamento" e ficam inacabadas | Divida; use os padrões; trate "meio ciclo ou mais" como alarme |
| "Como usuário, quero…" para todo mundo | Nomeie o papel real e seu objetivo; mapeie por papel |
| Sem "para quê" ou o "para quê" repete o "quero" | Pergunte o resultado de negócio; sem resposta, questione a história |
| Histórias que prescrevem a solução (tabelas, endpoints, componentes) | Reescreva como resultado e deixe o desenho para a conversa |
| Cartão como especificação completa; documento entregue no lugar de conversa | Mantenha o cartão curto; fixe detalhes em exemplos e testes |
| Backlog plano com centenas de itens priorizados um a um | Monte o mapa; priorize variações por fatia de release |
| Priorizar atividades da espinha entre si | Mantenha a espinha inteira; escolha variações dentro de cada atividade |
| Tudo é épico ou o épico nunca é dividido | Divida ao se aproximar do desenvolvimento; separe tema de épico |
| Dividir em tarefas de uma pessoa e chamar de história | Volte ao resultado observável; tarefas ficam dentro da história |
| Fatia fina sem testes ("depois a gente conserta") | Qualidade interna faz parte de cada fatia; a restrição é de escopo, não de qualidade |
| Marcar "funciona" como concluído sem registrar que falta desempenho, segurança ou escala | Crie a história de acompanhamento com alvo mensurável e marque a dívida |
| Spike sem prazo e sem perguntas | Prazo curto e perguntas como critérios; depois construa a menor fatia |
| Requisito não funcional só no documento, não no backlog | Critério de pronto, restrição com alvo ou história com valor |
| Todo trabalho técnico como história de usuário artificial | Item técnico com risco ou custo declarado, ou embutido na fatia que o exige |
| Dividir cedo demais e rever tudo quando a prioridade muda | Dividir de um ciclo e meio a três ciclos antes do uso |
| Histórias "independentes" na teoria, mas com cadeia de dependências | Reagrupe ou refatie por outro divisor; declare as dependências restantes |
| Mapa feito uma vez e esquecido | Mantenha visível; revise a cada release; use para localizar lacunas e dor |
| Template aplicado sem discussão | Priorize a conversa; o formato é só auxílio |

## Exemplo agnóstico

**Entrada (épico).** "Como cliente de uma loja online, quero comprar produtos pelo site." Falha em S, E e T.

**1. Mapa (espinha e costelas).** Esquema em texto; colunas = narrativa, linhas abaixo = detalhe, mais alto = mais necessário.

```
ATIVIDADE:    Encontrar produtos     | Montar pedido        | Pagar               | Acompanhar
TAREFAS:      buscar | ver detalhe   | adicionar | revisar  | informar | confirmar | ver status | cancelar
--- fatia 1 (esqueleto funcional) -------------------------------------------------------------
              busca por nome         | 1 item    | -        | 1 meio   | confirmar | ver status
              (1 critério)           | (qtd 1)   |          | de pag.  | (sem e-mail)
--- fatia 2 ---------------------------------------------------------------------------------
              busca por categoria    | qtd >1    | revisar  | 2º meio  | e-mail de | -
                                     |           | carrinho |          | confirmação
--- fatia 3 ---------------------------------------------------------------------------------
              filtros, ordenação     | cupom     | frete    | parcelado| -         | cancelar
```

**2. Fatia 1, cada história vertical (interface, regra, persistência, integração, teste):**

- "Cliente busca produto por nome e vê resultado" (um critério, dados de teste carregados à mão).
- "Cliente compra 1 unidade de 1 produto com 1 meio de pagamento e vê confirmação" (sem frete, sem cupom, estoque em planilha atualizada à mão).
- "Cliente consulta o status do pedido" (status fixo: confirmado).

**3. Divisões aplicadas.**

- Pagar → por **caminhos**: um meio de pagamento por história; o primeiro carrega a integração (**maior esforço primeiro**).
- Buscar → por **dados**: nome, depois categoria, depois filtros.
- Estoque → **manual versus automático**: planilha atualizada à mão na fatia 1; sincronização automática depois.
- Tempo de resposta da busca → **deferir desempenho**: fatia 1 "funciona"; história seguinte "busca responde em até N ms no percentil P, sob carga L" (cenário do atributo, [03](./03-cenarios-de-atributos-de-qualidade.md)), marcada como dívida declarada na fatia 1.

**4. Cartão e confirmação (exemplo).**

```
História: Cliente compra 1 unidade com 1 meio de pagamento
Como cliente cadastrado, quero pagar um pedido de 1 item, para receber a confirmação da compra.
Restrição deliberada: 1 item, 1 meio de pagamento, sem frete/cupom; o sistema não altera o estoque.
Confirmação (exemplos):
  dado carrinho com 1 item disponível; ao pagar com meio válido -> pedido "confirmado"
  dado meio de pagamento recusado -> pedido "não confirmado", nada cobrado
Fora desta fatia (histórias seguintes): 2º meio, quantidade >1, frete, cupom, e-mail,
  baixa automática de estoque.
```

**5. Requisitos não funcionais.** "Dados de cartão nunca persistidos em claro" e "toda ação de pedido é auditável" aplicam-se a todas as histórias de pagamento: entram como critério de pronto com verificação objetiva, não como história isolada. "Trilha de auditoria de pedidos" só vira história própria se o trabalho de construir o mecanismo for grande e compartilhado, e nesse caso entra dentro da primeira fatia que o exija.

**6. Release.** Fatia 1 = candidata a esqueleto funcional e primeiro release interno; resultado-alvo: "um cliente consegue concluir uma compra de ponta a ponta"; métrica: compras concluídas sem intervenção manual. Fatias 2 e 3 formam o roteiro incremental ([19](./19-roadmap-incremental.md)); o recorte final do MVP é decisão de [15](./15-mvp-produto-minimo-viavel.md).

## Referências

**Livros**

- Jeff Patton (com Peter Economy), *User Story Mapping: Discover the Whole Story, Build the Right Product*, caps. sobre fatiar releases/MVP e estratégia de desenvolvimento — https://www.uxmatters.com/mt/archives/2017/04/book-review-user-story-mapping.php (resenha técnica detalhada, aberta; o texto do livro em si não foi aberto, página da editora retornou acesso negado) — embasa: espinha dorsal, narrativa, fatias por resultado, MVP derivado de linhas horizontais, fases abertura/intermediária/final, conversa e três cs.
- Mike Cohn, *User Stories Applied: For Agile Software Development* (2004), caps. sobre escrever histórias, épicos e dividir histórias — (não aberto: citado por conhecimento consolidado; texto do livro não acessado por via legítima; as regras de épico, tema e divisão aqui são confirmadas pelas páginas do autor listadas em Blogs) — embasa: formato, épico como história grande, três Cs.
- Gojko Adzic e David Evans, *Fifty Quick Ideas to Improve Your User Stories* (2014) — https://gojko.net/books/fifty-quick-ideas-to-improve-your-user-stories (página oficial dos autores) e https://www.infoq.com/articles/50-ideas-user-stories (resumo) — embasa: dividir para aprender rápido, não fatiar só por camada, esqueleto sobre muletas, histórias como experimentos pequenos, tratamento de requisitos não funcionais e preocupações transversais.

**Artigos/papers**

- Bill Wake, *INVEST in Good Stories, and SMART Tasks* — https://xp123.com/invest-in-good-stories-and-smart-tasks/ — embasa: definição de cada letra do INVEST, fatiar por todas as camadas, spike quando não estimável, requisitos não funcionais testáveis.
- Bill Wake, *Twenty Ways to Split Stories* — https://xp123.com/twenty-ways-to-split-stories/ — embasa: cortes por qualidade (estático/dinâmico, tratar erros, escala), manual/automático, lote/interativo, comprar/construir, 0-1-muitos.
- Ron Jeffries, *Essential XP: Card, Conversation, Confirmation* — https://ronjeffries.com/xprog/articles/expcardconversationconfirmation/ — embasa: três Cs, cartão como token, confirmação como teste de aceitação.
- Richard Lawrence, *The Humanizing Work Guide to Splitting User Stories* — https://www.humanizingwork.com/the-humanizing-work-guide-to-splitting-user-stories/ — embasa: nove padrões de divisão, metapadrão (achar a complexidade e reduzir variações), duas regras para escolher entre divisões, pré-requisito de INVEST antes de dividir.

**Blogs**

- Mike Cohn, *Story Splitting: How to Split User Stories So Teams Can Finish* — https://www.mountaingoatsoftware.com/agile/user-stories/story-splitting-how-to-split-user-stories-so-teams-can-finish — embasa: erro de fatiar por camada, fatia vertical, "pronto" versus "liberado", quando dividir, o que fazer se não há divisão.
- Mike Cohn, *Epics, Features and User Stories* — https://www.mountaingoatsoftware.com/blog/stories-epics-and-themes — embasa: épico, tema e feature como rótulos, dividir épico perto do uso.
- Mike Cohn, *User Stories* — https://www.mountaingoatsoftware.com/agile/user-stories — embasa: formato, qualidades de uma boa história, trabalho técnico fora do formato de história.
- Mike Cohn, *Non-Functional Requirements as User Stories* — https://www.mountaingoatsoftware.com/blog/non-functional-requirements-as-user-stories — embasa: requisito não funcional como restrição com motivo explícito.
- Mike Cohn, *Five Simple but Powerful Ways to Split User Stories* (SPIDR) — https://mountaingoatsoftware.com/blog/five-simple-but-powerful-ways-to-split-user-stories — embasa: spike, caminhos, interfaces, dados, regras.
- Jeff Patton, *The New Backlog* — https://www.jpattonassociates.com/the-new-backlog/ — embasa: por que a lista plana falha, backbone e esqueleto funcional, priorizar variações e não a espinha, fatias de release.
- Jeff Patton, *Story Map Concepts* (material do autor) — https://www.jpattonassociates.com/wp-content/uploads/2015/03/story_mapping.pdf — embasa: atividades e tarefas, espinha, processo em cinco passos (enquadrar, mapear, explorar, fatiar releases, fatiar estratégia de desenvolvimento).
- Alistair Cockburn, *Elephant Carpaccio* — https://alistaircockburn.com/Elephant-Carpaccio — embasa: fatias finas, decisão guiada pelo negócio.
- Henrik Kniberg e Alistair Cockburn, *Elephant Carpaccio exercise* (guia de facilitação) — https://docs.google.com/document/d/1TCuuu-8Mm14oxsOnlk8DqfZAA1cvtYu9WGv67Yj_sSk/pub — embasa: regras de uma fatia válida, tamanho de 2 a 6 minutos, número de fatias, debrief sobre qualidade.

**Sites/guias de referência**

- Agile Alliance, *User Stories* — https://www.agilealliance.org/glossary/user-stories/ — embasa: história como incremento funcional, INVEST como checklist, detalhe crescente conforme a proximidade da implementação.
- Martin Fowler, *UserStory* — https://martinfowler.com/bliki/UserStory.html — embasa: história como fatia de comportamento para planejar, origem como alternativa à especificação longa, INVEST.
- Scaled Agile Framework, *Story* e *Enablers* — https://framework.scaledagile.com/story/ e https://framework.scaledagile.com/enablers — embasa: história como fatia vertical pequena, itens habilitadores (exploração, arquitetura, infraestrutura, conformidade) como itens de backlog de primeira classe.
