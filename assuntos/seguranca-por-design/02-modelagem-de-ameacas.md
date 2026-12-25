---
assunto: seguranca-por-design
topico: modelagem-de-ameacas
resumo: "Processo leve e contínuo para descobrir, antes de construir, o que pode dar errado do ponto de vista de um adversário, decidir o tratamento de cada ameaça e registrar a decisão."
quando_ler: "ao desenhar um sistema ou feature nova, ao cruzar uma fronteira de confiança nova (integração, ator, armazenamento, rede), ao mudar autenticação ou autorização, e antes de priorizar trabalho de segurança"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/03-owasp-top-ten-e-catalogos-de-riscos, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/14-ciclo-de-desenvolvimento-seguro, seguranca-por-design/15-testes-de-seguranca, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/17-gestao-de-vulnerabilidades-e-resposta-a-incidentes, seguranca-por-design/18-abuso-e-fraude, seguranca-por-design/19-privacidade-por-design, identidade-e-acesso, resiliencia-e-tolerancia-a-falhas, decisoes-e-documentacao]
---
# Modelagem de ameaças (threat modeling)

## Conceitos

**Definição.** Modelagem de ameaças é um processo estruturado e repetível para entender as características de segurança de um sistema: modelar o sistema, identificar o que pode dar errado sob a ótica de um adversário e decidir como responder. É análise de projeto, feita antes e durante a construção, não uma auditoria posterior.

**As quatro perguntas.** Todo threat model, de qualquer método, responde a:

1. **O que estamos construindo?** Escopo e modelo do sistema (diagrama, inventário de ativos, atores, fronteiras de confiança).
2. **O que pode dar errado?** Enumeração de ameaças com uma técnica de elicitação (taxonomia, árvore de ataque, caso de abuso, catálogo de padrões de ataque).
3. **O que vamos fazer a respeito?** Tratamento de cada ameaça (mitigar, eliminar, transferir, aceitar) e transformação em requisitos e testes.
4. **Fizemos um trabalho bom o bastante?** Validação: o diagrama reflete o sistema, toda ameaça tem resposta, as mitigações são testáveis e reduzem o risco ao nível aceito.

**Modelo versus diagrama.** O diagrama de fluxo de dados é uma entrada. O threat model é o conjunto: diagrama, premissas, ameaças, decisões e verificações. Quem entrega só o diagrama não modelou ameaças.

**Modelagem versus gestão de risco.** Threat modeling descobre o que pode dar errado. Gestão de risco decide quanto custa e o que tratar. A pontuação de risco entra na pergunta 3, não substitui a pergunta 2. Pontuar vulnerabilidades já conhecidas também não é threat modeling: não descobre ameaças de projeto.

**Fronteira de confiança.** Linha onde muda o nível de confiança ou o dono do controle: entre processos com privilégios diferentes, entre rede interna e externa, entre organizações, entre inquilinos, entre cliente e servidor, entre código próprio e de terceiros. Ameaças se concentram onde dados cruzam essas linhas, por isso elas são o melhor ponto de partida.

**Diagrama de fluxo de dados (DFD).** Quatro elementos: entidade externa (ator ou sistema fora do seu controle), processo (código que transforma dados), repositório de dados (dados em repouso) e fluxo de dados (dados em trânsito entre os três). Fronteiras de confiança são desenhadas como linhas ou áreas sobre o diagrama.

**Três perspectivas de modelagem.** O ponto de partida determina o que se enxerga:

| Foco | Pergunta de partida | Força | Risco |
|---|---|---|---|
| Centrado no software | "Como este desenho pode ser subvertido?" (DFD e fronteiras) | Cobre o que será construído, é acionável por engenharia | Pode ignorar motivação e ativos de negócio |
| Centrado no ativo | "O que vale proteger e quem quer isso?" | Liga ameaças a impacto de negócio | Lista de ativos vira exercício sem fim; ativo ambíguo (máquina, dado ou ambos) |
| Centrado no atacante | "Quem ataca, com que recursos e objetivos?" | Torna a ameaça concreta, calibra investimento | Perfis inventados sem dados; fixar-se em um adversário e esquecer outros |

A posição dominante é partir do software (diagrama do sistema inteiro, de cima para baixo) e usar ativo e atacante como lentes para priorizar e calibrar.

**Taxonomias de ameaça.** Listas de prompts que evitam a página em branco.

- **Seis categorias por propriedade violada.** Falsificação de identidade (autenticidade), adulteração (integridade), repúdio (não repúdio, não exige mentira: basta não haver prova), divulgação de informação (confidencialidade), negação de serviço (disponibilidade), elevação de privilégio (autorização). É o ponto de partida padrão para projeto técnico.
- **Taxonomia de privacidade.** Existe taxonomia própria para ameaças a privacidade, análoga à de seis categorias. Tratada em [privacidade por design](./19-privacidade-por-design.md).
- **Catálogo de padrões de ataque.** Enumeração pública de padrões comuns de ataque, com mecanismo de execução e mitigação. Serve na elicitação (definir ameaças plausíveis) e no teste (guiar testes de intrusão).
- **Base de conhecimento de comportamento de adversário.** Organiza táticas (objetivo), técnicas (como) e procedimentos (observados). Útil para detecção e emulação, e para calibrar o atacante; não é lista de verificação para cobrir 100%.
- **Métodos de processo.** Métodos ligados a negócio, a risco organizacional ou a escala de muitas equipes existem; escolha só quando o contexto pedir e declare o que o método não cobre.

**Árvore de ataque.** Representa as formas de atingir um objetivo do adversário: raiz é o objetivo (ou o estado ruim), filhos são subobjetivos, folhas são passos elementares. Nós **OU** exigem um único filho; nós **E** exigem todos. Valores nas folhas propagam para a raiz: booleanos (OU verdadeiro se algum filho for; E se todos forem) ou contínuos como custo (OU assume o filho mais barato; E soma os filhos). A árvore mostra o caminho mais barato e revela que o elo fraco costuma ser o ambiente, não o algoritmo.

**Caso de abuso.** Adaptação do caso de uso: especifica interações completas entre um ator hostil e o sistema que resultam em dano. Pareia com o caso de uso legítimo e transforma intenção maliciosa em requisito e teste. Cobre também uso válido do fluxo para fim indevido (por exemplo, esgotar cota legítima, extrair dados por consulta permitida).

**Tratamento de ameaça.** Quatro respostas:

- **Mitigar:** reduzir a probabilidade ou o impacto com controle.
- **Eliminar:** remover a funcionalidade, o componente ou o dado que causa a ameaça. É o único tratamento que zera a superfície.
- **Transferir:** passar a responsabilidade por contrato, seguro ou serviço terceirizado. Não reduz a ameaça; exige registrar quem detém o controle e o risco residual.
- **Aceitar:** não agir, com dono nomeado, justificativa e revisão. "Ignorar" sem registro não é aceitar.

**Ameaças de segunda ordem.** Depois de planejar uma mitigação, modele como o atacante a contorna (ladrão que quebra a janela e depois liga o carro sem chave). Toda mitigação cria uma nova superfície a modelar.

**Modelo transversal de autenticação e autorização.** Autenticação e autorização aparecem em quase todo fluxo, então seu modelo de ameaças é construído uma vez, em nível de sistema, e alimenta o assunto que detalha os mecanismos ([identidade e acesso](../identidade-e-acesso/)). Este tópico entrega o *modelo*; o *mecanismo* fica lá. Ver a seção "Exemplo agnóstico" e a regra 14.

## Regras

1. **DEVE** responder às quatro perguntas, por escrito, para cada sistema ou mudança relevante. Porque: sem a quarta pergunta não há como saber se o trabalho serviu, e sem a segunda só há diagrama.
2. **DEVE** começar cedo, no desenho, e repetir a cada mudança que altere fronteira, dado ou ator. Porque: o custo de corrigir uma decisão de arquitetura cresce a cada fase e as decisões difíceis de reverter são tomadas cedo.
3. **DEVE** partir de um diagrama do sistema inteiro (nível mais alto possível dentro do que a organização controla) e depois detalhar componentes. Porque: modelos de features isoladas não se compõem em modelo de sistema e perdem fluxos entre componentes.
4. **DEVE** marcar fronteiras de confiança no diagrama e examinar primeiro o que as cruza. Porque: ameaças de maior valor se concentram nas travessias.
5. **DEVE** incluir no diagrama todos os repositórios de dados, todos os fluxos que cruzam fronteira, entidades externas (inclusive operadores, administradores, integrações e provedores) e canais de gestão (deploy, acesso operacional, backups). Porque: ataques entram por canais que ninguém desenhou.
6. **DEVE** registrar premissas explícitas (o que o sistema assume ser confiável, o que está fora de escopo e por quê). Porque: premissa oculta é onde o modelo falha.
7. **DEVE** dar a cada ameaça identificada uma decisão de tratamento, um dono e um estado (aberta, mitigada, eliminada, transferida, aceita). Porque: ameaça sem decisão é admiração do problema.
8. **DEVE** converter mitigações em requisitos verificáveis e itens rastreáveis no mesmo fluxo de trabalho das demais tarefas (tarefa, teste, critério de aceite). Porque: mitigação que mora só no documento não é construída.
9. **DEVE** atribuir cada aceite de risco a uma pessoa com autoridade para aceitá-lo, com data de revisão. Porque: aceite anônimo vira dívida invisível.
10. **DEVE** versionar o threat model junto do código ou da especificação e reavaliá-lo quando o sistema mudar. Porque: modelo desatualizado dá falsa segurança.
11. **DEVE** envolver quem conhece o sistema (engenharia, operação, produto) e, quando possível, quem conhece segurança. Porque: o ponto de vista diverso acha ameaças que um grupo homogêneo não vê.
12. **DEVE** capturar cada ameaça no momento em que aparece, mesmo fora da técnica em uso. Porque: a estrutura serve a descoberta, não a limita.
13. **DEVE** tratar o modelo e seu acesso como informação sensível: a lista de ameaças abertas é um mapa de ataque. Porque: o documento pode expor os pontos fracos do sistema.
14. **DEVE** produzir o modelo de ameaças transversal de autenticação e autorização (ver abaixo) antes de detalhar os mecanismos e entregá-lo como entrada para [identidade e acesso](../identidade-e-acesso/). Porque: toda ameaça de identidade e de permissão aparece em todo fluxo e precisa de uma resposta única e coerente.
15. **DEVERIA** começar simples e rápido (uma hora por componente, com moderador experiente) e crescer em profundidade conforme a sensibilidade dos dados. Porque: fazer as quatro perguntas de forma barata supera não fazer.
16. **DEVERIA** usar uma técnica de elicitação principal e complementar com outra só quando houver lacuna declarada (por exemplo, árvore de ataque para um objetivo crítico). Porque: acumular técnicas para parecer completo desperdiça tempo.
17. **DEVERIA** iterar em largura (todas as fronteiras, depois todos os elementos) antes de aprofundar em um componente. Porque: aprofundar cedo esgota o tempo antes de cobrir o sistema.
18. **DEVERIA** definir um critério de "pronto" testável: diagrama aceito por todos e ameaças registradas como itens de trabalho. Porque: modelagem sem critério de término nunca termina.
19. **DEVERIA** usar mais de uma representação do sistema (fluxo de dados, sequência de mensagens para fluxos críticos, lista de componentes) quando uma só esconder um problema. Porque: nenhuma visão é ideal.
20. **DEVERIA** priorizar por impacto de negócio e por custo de correção, não só por probabilidade vezes impacto. Porque: a fórmula teórica ignora o esforço de corrigir e é difícil de estimar.
21. **DEVERIA** acrescentar a cada mitigação a pergunta de segunda ordem ("como se contorna isto?"). Porque: controles falham pelo desvio, não pelo ataque frontal.
22. **DEVERIA** manter bibliotecas reutilizáveis de ameaças e mitigações por tipo de componente (fila, armazenamento de objetos, fluxo de login, integração com terceiro). Porque: reduz o custo de cada novo modelo e preserva o aprendizado.
23. **EVITAR** depender de um "especialista herói" que modela sozinho. Porque: não escala, vira gargalo e a equipe não aprende.
24. **EVITAR** parar na lista de problemas sem solução prática. Porque: ameaça sem ação não melhora a segurança.
25. **EVITAR** focar só em adversário, só em ativo ou só em técnica. Porque: as partes do modelo são interdependentes e cada foco isolado deixa pontos cegos.
26. **EVITAR** buscar a representação perfeita. Porque: tempo gasto na forma é tempo tirado da descoberta; o diagrama existe para comunicar o que está na cabeça de cada um.
27. **EVITAR** modelos de ameaça feitos uma só vez, no fim, para cumprir exigência de conformidade. Porque: perdem o efeito sobre o projeto e envelhecem no primeiro mês.
28. **EVITAR** esquemas de pontuação com fatores subjetivos que geram debate sem decisão. Porque: o objetivo é ordenar o trabalho, não discutir números.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sistema ou feature novo, com desenho em aberto | Faça um modelo de sistema inteiro: DFD, fronteiras, atores, quatro perguntas | Se é mudança pontual, faça modelo incremental só do componente e das fronteiras tocadas |
| Primeira vez da equipe | Use o DFD com a taxonomia de seis categorias | Se a equipe já domina, adicione árvore de ataque ou casos de abuso para objetivos críticos |
| Há um objetivo de adversário claro e de alto impacto (fraude, vazamento, tomada de conta) | Árvore de ataque com raiz no objetivo, árvore OU | Se o objetivo é difuso, volte para o DFD |
| O abuso é uso válido de um fluxo legítimo | Caso de abuso pareado com o caso de uso | Se é ataque técnico de entrada, use taxonomia de seis categorias |
| Dados pessoais em jogo | Acrescente a taxonomia de privacidade ([19](./19-privacidade-por-design.md)) | Sem dados pessoais, dispensável |
| Faltam ideias de ataque ou há dúvida de completude | Consulte catálogos de padrões de ataque e de táticas e técnicas de adversário | Se já há cobertura declarada, não adicione catálogo por obrigação |
| Ameaça tem remoção barata (funcionalidade ou dado dispensável) | Eliminar | Se a funcionalidade é essencial, mitigar |
| Mitigar custa mais que o impacto esperado e o impacto é tolerável | Aceitar, com dono e revisão | Se o impacto é alto ou regulado, mitigar ou transferir |
| Outra parte (provedor, parceiro) detém o controle melhor | Transferir e registrar o risco residual e o responsável | Se não há quem assuma contratualmente, mitigar internamente |
| A mitigação cria novas superfícies | Reaplicar o método no componente de mitigação (segunda ordem) | Se o controle é simples e padronizado, registrar a premissa |
| Mudança de fronteira, ator, dado sensível, integração ou mecanismo de login | Reabrir o modelo | Mudança interna sem impacto no diagrama: sem reabertura |
| Priorização com poucos dados | Classificação informal por fatores e impulsionadores | Com dados e processo maduro, método repetível com médias e pesos calibrados |

> Nota (posição minoritária): parte da literatura de ensino cataloga árvores de ataque como técnica ultrapassada ou exigente demais (pede muita experiência em segurança e pode isolar o resto da equipe). A posição dominante prática: use árvores para objetivos críticos e reaproveite árvores prontas de outros, em vez de criar bibliotecas novas. Fórmulas de pontuação por fator único e métodos baseados em somatório de cinco critérios subjetivos também são tidos como obsoletos pela mesma corrente, que prefere impacto de negócio mais custo de correção.

> Nota (posição minoritária): alguns métodos propõem começar por ativos ou por atacantes. A posição dominante é começar pelo diagrama do sistema e usar ativo e atacante como lentes.

## Checklist

**Ao planejar**

- [ ] Escopo definido: o que está dentro, o que está fora e quem é dono do que está fora.
- [ ] Participantes escolhidos: engenharia, operação, produto e, se houver, segurança.
- [ ] Diagrama inicial desenhado: entidades externas, processos, repositórios, fluxos.
- [ ] Fronteiras de confiança marcadas, inclusive canais de operação e gestão.
- [ ] Ativos e atores listados, com tipos de atacante plausíveis e seus recursos.
- [ ] Premissas escritas.
- [ ] Técnica de elicitação principal escolhida, com a razão e o que não cobre.
- [ ] Ameaças-alvo estimadas (ordem de grandeza proporcional ao tamanho do diagrama) para saber quando parar.
- [ ] Lugar onde o modelo será versionado e tarefas serão rastreadas.
- [ ] Gatilhos de reabertura definidos (mudança de fronteira, dado, ator, integração).

**Ao revisar**

- [ ] O diagrama é aceito por todos como representação fiel do sistema real.
- [ ] Cada fluxo que cruza fronteira foi examinado com a taxonomia escolhida.
- [ ] Cada ameaça tem tratamento, dono, estado e item de trabalho.
- [ ] Cada aceite tem pessoa, justificativa e data de revisão.
- [ ] Cada mitigação tem teste, critério de aceite ou método de verificação.
- [ ] As mitigações foram examinadas quanto a contornos (segunda ordem).
- [ ] Premissas conferidas contra a realidade (configuração, contratos, operação).
- [ ] Autenticação e autorização têm modelo transversal e ele foi entregue a [identidade e acesso](../identidade-e-acesso/).
- [ ] Ameaças com impacto de privacidade, abuso ou fraude foram encaminhadas aos tópicos próprios ([19](./19-privacidade-por-design.md), [18](./18-abuso-e-fraude.md)).
- [ ] O modelo e a lista de ameaças abertas têm acesso restrito a quem precisa.
- [ ] Antes de entregar, os itens marcados como ameaça foram reconferidos e nenhum ficou esquecido.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Só existe o diagrama, sem lista de ameaças nem decisões | Percorra fronteiras e elementos, registre ameaças e trate cada uma |
| Modelo feito uma vez e nunca atualizado; diagrama não bate com o sistema | Versione junto do código, defina gatilhos de reabertura e confira a fidelidade na revisão |
| Uma única pessoa faz todos os modelos | Distribua a responsabilidade pelas equipes; o especialista facilita, não faz sozinho |
| Lista longa de problemas sem itens de trabalho | Cada ameaça vira tarefa com dono, ou decisão registrada de aceitar, transferir ou eliminar |
| Discussão eterna sobre notação do diagrama | Aceite um diagrama suficiente; refine só quando bloquear a descoberta |
| Ameaças só nos componentes "interessantes" | Itere em largura por fronteiras e por todos os elementos |
| Modelo por feature que nunca se junta | Construa a visão do sistema inteiro e derive os modelos de feature a partir dela |
| Pontuação de risco discutida por semanas | Use classificação informal por fatores e impulsionadores; reserve o refinamento para os casos de fronteira |
| "Risco aceito" sem dono nem data | Registre pessoa, justificativa, condição e revisão |
| Mitigações genéricas ("usar criptografia") | Nomeie a ameaça, o ativo, o controle, o ponto de aplicação e o teste |
| Árvore de ataque gigantesca e ilegível | Quebre em subárvores, cada uma em uma página, com árvore de contexto |
| Ataque ao ambiente ignorado ("o algoritmo é forte") | Inclua nós de pessoas, operação, host, cadeia de suprimentos, canais de gestão |
| Ameaças somente externas | Inclua insiders, operadores, contas comprometidas, parceiros e componentes de terceiros |
| Atacante genérico ("hacker") | Perfil com motivação, recursos, acesso e tolerância a risco |
| Casos de abuso desligados do sistema real ("misuse órfão") | Pareie cada caso de abuso com um caso de uso do sistema e com um requisito |
| Quarta pergunta pulada | Valide: diagrama, ameaças, tratamentos, testes; registre o que não foi coberto |
| Ferramenta atada a fornecedor sem necessidade | Formato aberto (texto versionado) e ferramenta como acelerador, não como dependência |
| Modelo exposto a todos | Restringir leitura; a lista de ameaças abertas é sensível |

## Exemplo agnóstico

**1. Sistema e fronteiras (pergunta 1).** Sistema de pedidos com cliente web, serviço de pedidos, serviço de pagamento de terceiro, banco de dados e fila.

```
Entidades externas: Cliente(E1), Operador(E2), ProvedorPagamento(E3)
Processos:          Fachada(P1), ServiçoPedidos(P2), Trabalhador(P3)
Repositórios:       BancoPedidos(D1), Fila(D2), Logs(D3)

Fluxos:
  F1  E1 -> P1   pedido (dados pessoais, itens)       [cruza FT1]
  F2  P1 -> P2   pedido autenticado
  F3  P2 -> D1   gravação de pedido
  F4  P2 -> D2   evento "pedido criado"
  F5  P3 <- D2   consome evento
  F6  P3 -> E3   cobrança                              [cruza FT3]
  F7  E3 -> P1   confirmação assíncrona                [cruza FT3]
  F8  E2 -> P2   console de operação                   [cruza FT2]

Fronteiras de confiança:
  FT1  internet | borda
  FT2  rede de gestão | serviços
  FT3  organização | provedor
Premissas:
  A1  a rede interna entre P1 e P2 é autenticada nas duas pontas
  A2  o provedor assina suas confirmações
```

**2. Ameaças (pergunta 2) — percorrendo F7, que cruza FT3.**

```
F7 confirmação do provedor
  Falsificação      atacante envia confirmação falsa -> pedido marcado como pago
  Adulteração       valor ou identificador do pedido alterado em trânsito
  Repúdio           provedor nega ter enviado; sem registro verificável
  Divulgação        confirmação contém dados do cliente e vaza em log
  Negação serviço   enxurrada de confirmações bloqueia P1
  Elevação          confirmação acionando endpoint administrativo
```

**3. Árvore de ataque (raiz: "receber produto sem pagar").**

```
OU
 ├─ Forjar confirmação de pagamento
 │    E
 │     ├─ descobrir o endpoint de confirmação          custo baixo
 │     └─ burlar a verificação de assinatura           custo alto
 ├─ Reutilizar confirmação legítima (replay)             custo baixo
 ├─ Alterar valor antes da cobrança
 │    └─ parâmetro de preço vindo do cliente            custo baixo
 └─ Comprometer conta de operador e marcar como pago
      └─ credencial reutilizada em outro serviço         custo médio
caminho mais barato = replay ou parâmetro de preço
```

**4. Registro e tratamento (pergunta 3).**

```
id      ameaça                   fronteira  tratamento  mitigação / decisão                                  dono                       estado     verificação
T-007   replay de confirmação    FT3        mitigar     janela de validade + deduplicação pelo id do evento  líder técnico de pedidos   aberta     teste automatizado
T-008   preço vindo do cliente   FT1        eliminar    preço calculado no servidor; campo removido do F1    líder técnico de pedidos   eliminada  teste de contrato
T-011   DoS em F7                FT3        mitigar     na borda própria (P1): limite de taxa e autenticação  líder de plataforma        aberta     teste de carga
                                                        da origem antes de qualquer trabalho caro
T-014   dado pessoal nos logs    —          mitigar     logs sem dados pessoais, barrados no emissor         líder técnico de pedidos   aberta     teste sobre amostra de log
T-019   provedor fora do ar      FT3        aceitar     pedido fica "aguardando pagamento"                   gerente de produto         aceita     aceito por <nome>, diretoria de
                                                                                                                                          operações; revisar em <data>
2ª ordem de T-007: atacante repete eventos antigos válidos dentro da janela -> deduplicação pelo id, na mesma transação do efeito
Dono é pessoa ou papel ocupado por uma pessoa, nunca um processo do diagrama nem uma área.
```

**5. Validação (pergunta 4).**

```
[ ] diagrama conferido com a implementação (confere: F8 faltava; adicionado)
[ ] toda ameaça tem tratamento e item de trabalho
[ ] testes de T-007 e T-008 passam na integração contínua
[ ] reabrir se: novo provedor, novo canal de operação, novo dado sensível
```

**6. Modelo transversal de autenticação e autorização (entrada para [identidade e acesso](../identidade-e-acesso/)).**

```
Ativos: credenciais, segredos de sessão, tokens de acesso, papéis e permissões, trilha de decisões de acesso
Fronteiras: cada ponto onde um principal passa a ser tratado como identificado (login, token entre serviços,
            console de operação, API pública, ferramenta de suporte, chamada de serviço a serviço)

Por categoria (verificar em TODO fluxo autenticado):
  Falsificação  credencial roubada ou reutilizada; recuperação de conta como desvio; sessão sequestrada; serviço
                se passando por outro; token forjado ou sem verificação de emissor e público
  Adulteração   papel ou permissão alterado no cliente ou no token; troca do identificador do recurso na requisição
  Repúdio       ação sem registro do principal; contas compartilhadas; log sem integridade
  Divulgação    erro que revela se a conta existe; credencial em log, URL ou erro; dado de outro dono retornado
  Negação       bloqueio de conta usado contra a vítima; tentativas ilimitadas esgotando verificação de senha
  Elevação      verificação só na borda; checagem de dono ausente; função administrativa alcançável por fluxo comum;
                token com escopo maior que o necessário; confusão entre quem pede e em nome de quem se pede

Perguntas obrigatórias para cada recurso e operação:
  quem pode? sob que condição? onde a decisão é tomada? o que acontece quando a decisão falha ou o serviço de decisão cai?
  quem prova que a decisão foi tomada? como se revoga? como se recupera uma conta sem abrir uma porta lateral?
```

## Referências

**Livros**

- Adam Shostack, *Threat Modeling: Designing for Security* (Wiley, 2014), cap. 4 "Attack Trees" e trecho de cap. 7 "Starting the Threat Modeling Project" (excertos oficiais do autor) — https://shostack.org/files/tmbookchapters/threat-modeling-first-edition-Starting-the-Threat-Modeling-Project.pdf — embasa: quando modelar (início, por feature, antes da entrega), duas condições de término testáveis (bugs registrados e diagrama aceito), ordem de iteração em largura, modelagem de cima para baixo, ameaças de segunda ordem e primeiro olhar nas travessias de fronteira.
- Adam Shostack, *Threat Modeling: Designing for Security*, cap. 4 e apêndices "Threat Trees" e "Attacker Lists" — https://adam.shostack.org/books/threat-modeling-book/supplemental — embasa: passos de criação de árvore de ataque (representação, raiz, subnós, completude, poda, apresentação), uso de árvores OU, listas de tipos de atacante.
- Ross Anderson, *Security Engineering* (3ª ed.), cap. 2 "Who is the Opponent?" — https://www.cl.cam.ac.uk/~rja14/book.html — embasa: tipologia de adversários e a razão para calibrar o modelo ao atacante (não aberto: citado por conhecimento consolidado; a página do autor foi aberta, mas o PDF do capítulo não foi legível). A regra de calibrar o modelo ao atacante vem confirmada por Schneier e pelas listas de atacantes do apêndice de Shostack.

**Artigos/papers**

- Bruce Schneier, "Attack Trees", *Dr. Dobb's Journal*, dez. 1999 — https://www.schneier.com/academic/archives/1999/12/attack_trees.html — embasa: estrutura de árvore, nós E/OU, propagação de valores booleanos e contínuos, uso por tipo de atacante, teste de contramedidas, reuso de subárvores e limites.
- John McDermott e Chris Fox, "Using Abuse Case Models for Security Requirements Analysis", ACSAC 1999 — https://www.ida.liu.se/~TDDC90/literature/papers/mcdermott_acsac99.pdf — embasa: abuso como adaptação do caso de uso para capturar e analisar requisitos de segurança de forma compreensível para não especialistas.

**Blogs**

- Adam Shostack, blog — https://shostack.org/blog — embasa: ênfase em que desenvolvedores tomem as decisões de segurança difíceis de reverter e na prática contínua e regular.

**Sites/guias de referência**

- Threat Modeling Manifesto — https://www.threatmodelingmanifesto.org/ — embasa: valores, princípios, padrões (abordagem sistemática, criatividade informada, pontos de vista variados) e antipadrões (herói, admiração do problema, foco excessivo, representação perfeita).
- Threat Modeling Manifesto, capacidades — https://www.threatmodelingmanifesto.org/capabilities/ — embasa: versionamento, formato consistente, bibliotecas de padrões, gatilhos de reanálise, definição de pronto, responsabilidade compartilhada.
- OWASP Threat Modeling Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html — embasa: quatro perguntas, DFD, categorias de seis tipos, escolha de técnica, respostas (mitigar, eliminar, transferir, aceitar), revisão e validação.
- Shostack, recursos de threat modeling — https://shostack.org/resources/threat-modeling — embasa: DFD como entrada e não como modelo completo, separação entre threat modeling e gestão de risco, armadilhas comuns (técnicas obsoletas, pontuação de fator único).
- OWASP Risk Rating Methodology — https://community.owasp.org/OWASP_Risk_Rating_Methodology — embasa: classificação por fatores de probabilidade e impacto, método informal e repetível, impacto de negócio como prioridade, ressalva sobre peso dado à habilidade do atacante.
- MITRE CAPEC — https://capec.mitre.org/about/index.html — embasa: catálogo de padrões de ataque e seu uso em requisitos, desenho e verificação.
- MITRE ATT&CK — https://attack.mitre.org/resources/ — embasa: táticas, técnicas e procedimentos, e a ressalva de não usá-lo como lista de verificação.
