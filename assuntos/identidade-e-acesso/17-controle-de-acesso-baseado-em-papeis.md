---
assunto: identidade-e-acesso
topico: controle-de-acesso-baseado-em-papeis
resumo: "Modelo RBAC em profundidade: usuários, papéis, permissões e sessões, hierarquia, separação de funções, papéis fixos e personalizados, escopo por organização ou recurso, explosão de papéis e onde RBAC cede lugar a ABAC e ReBAC."
quando_ler: "ao desenhar o catálogo de permissões e papéis de um sistema, ao oferecer papéis personalizados a clientes, ao implementar separação de funções ou quando a lista de papéis começa a crescer sem controle"
relacionados: [identidade-e-acesso/16-fundamentos-de-autorizacao, identidade-e-acesso/18-controle-de-acesso-baseado-em-atributos-e-politicas, identidade-e-acesso/19-controle-de-acesso-baseado-em-relacoes, identidade-e-acesso/20-arquitetura-de-decisao-de-autorizacao, identidade-e-acesso/21-organizacoes-grupos-e-administracao-delegada, identidade-e-acesso/27-acesso-privilegiado-e-governanca-de-acessos, identidade-e-acesso/09-sessoes, identidade-e-acesso/10-tokens-de-acesso]
---
# Controle de acesso baseado em papéis (RBAC)

Este tópico trata do modelo de papéis em si. Regras por atributo e contexto estão em [ABAC](./18-controle-de-acesso-baseado-em-atributos-e-politicas.md). Permissão derivada de relação com o recurso está em [ReBAC](./19-controle-de-acesso-baseado-em-relacoes.md). Planos comerciais e entitlements estão em [componentes comuns de produto](../componentes-comuns-de-produto/). A teoria geral de autorização (sujeito, ação, recurso, política, decisão) está em [fundamentos de autorização](./16-fundamentos-de-autorizacao.md).

## Conceitos

**Ideia central.** Em vez de ligar cada usuário a cada permissão, introduz-se um nível intermediário: o papel. Permissões são atribuídas a papéis; usuários são atribuídos a papéis. A autorização passa a perguntar "algum dos papéis ativos deste usuário contém a permissão P?". O ganho é administrativo: a política fala em funções de negócio (poucas dezenas), não em identidades individuais (milhares). Um sistema com N usuários e M permissões deixa de manter até N×M ligações e passa a manter assinaturas de usuário→papel e papel→permissão.

**Elementos do modelo de referência.**

| Elemento | Definição | Observação de projeto |
|---|---|---|
| Usuário | Sujeito que age (pessoa; por extensão, conta de serviço) | Identidade vem de [contas e identidades](./02-modelagem-de-contas-e-identidades.md) |
| Papel | Conjunto nomeado de permissões que corresponde a uma função de trabalho | Nome expressa função, não pessoa nem tela |
| Permissão | Aprovação para executar uma operação sobre um tipo de objeto | Par (ação, tipo de recurso); a granularidade é decisão do projeto |
| Operação / objeto | O que se faz / sobre o que se faz | Operações podem ser primitivas (ler, gravar) ou abstratas (aprovar pagamento) |
| Atribuição usuário→papel | Relação muitos-para-muitos | Deve permitir listar usuários de um papel e papéis de um usuário (revisão) |
| Atribuição papel→permissão | Relação muitos-para-muitos | Deve permitir listar permissões de um papel |
| Sessão | Contexto em que o usuário ativa um subconjunto dos seus papéis | Define quais papéis valem **agora** |

**Papel não é grupo.** Grupo é uma lista de pessoas; papel é um conjunto de permissões que alguém assume por um período. Os dois se combinam: o grupo "gerentes" pode conter quem assume o papel "gerente interino da filial X". Em aplicações de produto, tratar grupo como "papel com membros" é aceitável desde que o conjunto de permissões fique explícito. Administração de grupos e organizações está em [organizações, grupos e administração delegada](./21-organizacoes-grupos-e-administracao-delegada.md).

**Os quatro níveis do modelo normativo (cumulativos).**

1. **RBAC plano (núcleo):** usuários, papéis, permissões, sessões; atribuições muitos-para-muitos; revisão de quem tem qual papel.
2. **RBAC hierárquico:** acrescenta herança entre papéis (papel sênior herda as permissões do júnior). A hierarquia pode ser geral (ordem parcial) ou limitada (árvore); árvores são a implementação mais comum.
3. **RBAC com restrições:** acrescenta separação de funções (SoD), estática e dinâmica.
4. **RBAC simétrico:** acrescenta revisão permissão→papel (descobrir quais papéis e usuários alcançam uma permissão), distinguindo permissão direta de herdada.

**Separação de funções (SoD).** Para um conjunto de operações sensíveis, nenhum indivíduo pode executar todas. Exemplo canônico: quem inicia um pagamento não é quem o autoriza. Existem duas formas:

- **Estática (SSD):** restrição sobre a **atribuição**. O mesmo usuário nunca recebe dois papéis de um conjunto conflitante. Verifica-se olhando só as atribuições, sem rodar o sistema.
- **Dinâmica (DSD):** restrição sobre a **ativação**. O usuário pode possuir os dois papéis, mas não os ativa na mesma sessão; ou, na variante por objeto, pode ter ambos mas não autoriza o que ele mesmo iniciou. A conformidade só se verifica em operação, e exige identidade do usuário e histórico da transação, não só papéis.

SoD é uma restrição de **proibição**. A própria literatura registra que a forma exata de SoD varia por aplicação e que existem formas centradas em papel, em permissão e em usuário.

**Hierarquia de papéis.** Herança reduz repetição (o "editor" inclui tudo do "leitor") e corresponde a organogramas simples. Custa clareza: a permissão efetiva de um papel passa a depender dos ancestrais, e uma mudança num papel-base propaga silenciosamente.

**Sessões e ativação.** O modelo prevê que o usuário ative só os papéis de que precisa para a tarefa (privilégio mínimo no tempo). Na prática de produto, a maioria dos sistemas ativa todos os papéis atribuídos em toda sessão ou requisição; ativação seletiva fica reservada a papéis de alto privilégio (ver [acesso privilegiado](./27-acesso-privilegiado-e-governanca-de-acessos.md) e [elevação](./08-autenticacao-adaptativa-e-reautenticacao.md)). O modelo normativo deliberadamente não especifica a semântica de revogação: o que acontece com sessões vivas quando o papel é removido é decisão do projeto (ver Regras).

**Escopo do papel.** Papel sem escopo é global ao sistema. Em produtos reais a pergunta é sempre "papel **onde**?". As formas são:

- **Global:** vale em todo o sistema (ex.: operador da plataforma).
- **Por organização (tenant):** a atribuição carrega o identificador da organização; a mesma pessoa pode ser administradora em uma e leitora em outra.
- **Por recurso ou contêiner:** a atribuição carrega o recurso (projeto, pasta, conta). É o ponto onde RBAC começa a tocar [ReBAC](./19-controle-de-acesso-baseado-em-relacoes.md).

**Permissões granulares e papéis como agrupamentos.** O desenho que escala trata a **permissão** como unidade estável e o **papel** como pacote editável. Permissões são atômicas, nomeadas por `area:verbo` (ex.: `fatura:ler`, `fatura:aprovar`), e o código só verifica permissões. Papéis são combinações administrativas dessas permissões. O código nunca pergunta "é administrador?", pergunta "pode `fatura:aprovar` neste contexto?". Assim, criar ou ajustar um papel não exige alterar código.

**Papéis do sistema versus papéis personalizados.** Papéis do sistema são definidos e versionados pelo produto; clientes não os alteram. Papéis personalizados são criados por administradores do cliente dentro de limites definidos pelo produto. O modelo híbrido mais usado: modelos (templates) globais de papel, e papéis do tenant derivados de um modelo por clonagem e ajuste.

**Explosão de papéis.** Fenômeno em que o número de papéis cresce combinatoriamente até superar as distinções reais de função. Causas típicas: (a) cada exceção vira um papel novo ("editor sem exportar", "editor só da filial 3"); (b) combinações de função × região × produto × nível codificadas no nome do papel; (c) decisões que dependem de contexto (hora, local, treinamento, propriedade do recurso) forçadas em papéis ad hoc de poucos membros; (d) fusões e reorganizações que deixam hierarquias antigas coexistindo. A literatura de padrões associa a explosão à incapacidade do RBAC de expressar decisões multifatoriais e dinâmicas; a resposta estrutural é complementar o papel com atributos ou relações, não criar mais papéis.

**Engenharia e mineração de papéis.** Role engineering é o processo de projetar o conjunto de papéis; é considerado um dos custos mais altos de adotar RBAC. Abordagens:

- **De cima para baixo:** deriva papéis de processos e funções de negócio. Produz papéis com significado, mas exige especialistas e tempo.
- **De baixo para cima (mineração):** descobre papéis como padrões na relação usuário→permissão já existente. É barata e automatizável, mas papéis sem semântica de negócio são difíceis de usar e manter.
- **Híbrida:** a mineração gera candidatos; especialistas validam, nomeiam e podam. Mineração também serve para **otimizar** um RBAC já existente (achar papéis redundantes), usando uma medida de qualidade como a complexidade estrutural ponderada (soma de papéis, atribuições usuário→papel, papel→permissão e relações da hierarquia).

## Regras

1. **DEVE** verificar **permissões** no código de aplicação, nunca nomes de papel. Porque: papel é detalhe administrativo mutável; verificar papel no código prende a regra ao deploy e é a causa nº 1 de "exceção a cada requisito novo".
2. **DEVE** definir permissões atômicas como par ação+tipo de recurso, com convenção única de nome (`area:verbo`) e catálogo versionado no repositório. Porque: nomes previsíveis são auditáveis e evitam permissões duplicadas ou ambíguas.
3. **DEVE** negar por padrão: ausência de permissão equivale a negação, e todo endpoint, job e consumidor exige uma permissão declarada explicitamente. Porque: esquecer uma verificação não pode abrir acesso.
4. **DEVE** aplicar a verificação no servidor, em ponto central (middleware, filtro, camada de serviço), em toda requisição, e checar o **objeto específico** acessado, não só o tipo. Porque: validar a maioria das requisições não basta; a lacuna é o ataque. Esconder botão na interface não é controle.
5. **DEVE** incluir o contexto de escopo (organização e, quando aplicável, recurso) em toda atribuição usuário→papel e em toda consulta de autorização. Porque: papel sem escopo vira privilégio global por acidente, e a falha típica é acesso entre tenants (ver [multi-tenancy](../multi-tenancy/)).
6. **DEVE** conferir que o recurso filho pertence ao pai dentro do tenant correto (a tarefa é do projeto, o projeto é do tenant). Porque: autorizar o pai e aceitar qualquer filho por identificador permite acesso indevido.
7. **DEVE** tornar papéis do sistema imutáveis para clientes e versionar mudanças de seu conteúdo, com nota de impacto. Porque: alterar silenciosamente o que "Administrador" pode fazer muda o acesso de todos os clientes.
8. **DEVE** criar papéis personalizados por derivação de um modelo (clonar e ajustar), dentro de um envelope definido: quais permissões o cliente pode incluir, limite de papéis por tenant e nunca incluir permissão que o próprio administrador do cliente não possua. O papel personalizado **NÃO DEVE** reunir permissões de lados opostos de um conjunto de SoD, na criação nem na edição. Porque: sem envelope o cliente fabrica papéis inauditáveis e escala privilégio.
9. **DEVE** impedir que um papel personalizado conceda permissões de plataforma (cruzar tenants, operar o sistema). Porque: separa a administração do cliente da administração do produto.
10. **DEVE** exigir, para atribuir um papel, que quem atribui tenha permissão de administrar aquele papel naquele escopo e que não possa atribuir papel mais poderoso que o seu. Porque: sem isso a administração de papéis é um caminho de escalada.
11. **DEVE** implementar SoD estática no momento da **atribuição** (rejeitar o conjunto conflitante) e registrar o conjunto conflitante como dado, definido sobre **permissões** e não sobre nomes ou modelos de papel, sem `if` espalhado; checagem e gravação na mesma transação, serializadas por usuário e tenant. Porque: conjunto por papel é contornado por papel personalizado, e duas atribuições simultâneas passariam ambas; a restrição é política e precisa de revisão e auditoria.
12. **DEVE** implementar SoD dinâmica na **operação**: comparar o usuário que iniciou com o que aprova, a partir do registro da transação, não só dos papéis. Porque: papéis sozinhos não dizem quem iniciou o quê.
13. **DEVE** tratar a remoção de papel como invalidação de decisões em cache e de credenciais que embutem papéis, com janela máxima documentada. Porque: o modelo não define a semântica; sem decisão explícita, o acesso revogado persiste até a sessão ou o token expirar (ver [renovação e revogação](./11-renovacao-e-revogacao-de-credenciais.md)).
14. **DEVE** registrar em log de auditoria toda mudança de atribuição, de conteúdo de papel e de conjunto de SoD, com autor, escopo, antes e depois. Porque: "quem podia o quê em tal data" é a pergunta de auditoria e investigação.
15. **DEVE** oferecer revisão em ambos os sentidos: "o que este usuário pode" (papéis efetivos e permissões efetivas, incluindo herança) e "quem pode esta permissão". Porque: RBAC sem revisão não responde ao que o auditor pergunta.
16. **DEVERIA** manter o número de papéis do sistema pequeno (dezenas, não centenas), nomeados por função de negócio e não por pessoa, tela ou cliente. Porque: papéis demais indicam que exceções estão sendo codificadas como papéis.
17. **DEVERIA** limitar a profundidade da hierarquia e manter apenas herança em árvore, acíclica, com resolução determinística. Porque: hierarquias profundas ou em ordem parcial tornam a permissão efetiva imprevisível.
18. **DEVERIA** expor ao administrador do cliente **pacotes de capacidades** (agrupamentos amigáveis de permissões atômicas) em vez das permissões cruas. Porque: reduz diferenças minúsculas entre papéis e erros de configuração.
19. **DEVERIA** fornecer visão de diferença entre papéis e detecção de quase-duplicatas antes de permitir criar mais um papel personalizado. Porque: quase-duplicatas são o sinal mais comum de explosão.
20. **DEVERIA** prever atribuições com prazo (expiram sozinhas) e revisão periódica de papéis de alto privilégio. Porque: reduz privilégio acumulado ao longo do tempo (privilege creep).
21. **DEVERIA** carregar papéis em tempo de requisição a partir de uma fonte consistente e curta (cache com invalidação), e não confiar em lista de papéis grande dentro de credencial. Porque: listas de papéis crescem além dos limites de tamanho de cabeçalho e ficam desatualizadas (ver [tokens de acesso](./10-tokens-de-acesso.md)).
22. **DEVERIA** cobrir a matriz papel×permissão com testes automatizados que afirmem tanto o permitido quanto o negado, inclusive entre tenants. Porque: o teste de negação é o que detecta lacunas.
23. **EVITAR** permissões negativas (deny explícito dentro de papéis). Porque: combinadas com hierarquia ficam confusas; use restrições (SoD) ou política de negação separada.
24. **EVITAR** o papel curinga "super administrador" para contas de uso diário; reserve-o a acesso privilegiado com elevação e registro. Porque: concentra risco e viola privilégio mínimo (ver [acesso privilegiado](./27-acesso-privilegiado-e-governanca-de-acessos.md)).
25. **EVITAR** modelar propriedade de recurso ("só o autor edita") como papel por recurso criado automaticamente. Porque: gera milhões de atribuições; use relação com o recurso ([ReBAC](./19-controle-de-acesso-baseado-em-relacoes.md)).
26. **EVITAR** codificar contexto (região, hora, valor, dispositivo) no nome do papel. Porque: é o caminho direto da explosão; use [atributos e política](./18-controle-de-acesso-baseado-em-atributos-e-politicas.md).
27. **EVITAR** reutilizar o mesmo papel para pessoas e para cargas de trabalho. Porque: ciclos de vida e riscos diferem (ver [identidade de cargas de trabalho](./22-identidade-de-cargas-de-trabalho.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O sistema tem poucos tipos de usuário e permissões estáveis por função | RBAC plano com papéis fixos do sistema | Avalie complementar com atributos ou relações |
| Há necessidade de "papel que inclui outro" e a estrutura é naturalmente em árvore | Hierarquia em árvore, rasa | Papéis independentes com permissões repetidas explicitamente |
| Clientes pedem personalizar acesso | Papéis personalizados derivados de modelo, com limite por tenant e envelope de permissões | Sem personalização: ofereça papéis do sistema suficientemente granulares |
| Só 1 a 3 clientes pedem uma variante | Atender com configuração do papel do tenant, não com novo papel global | Se for padrão recorrente, promova a novo papel do sistema |
| Mesma pessoa atua em várias organizações | Atribuição com escopo de tenant (`usuario, tenant, papel`) | Papel global só para funções de plataforma |
| Acesso depende do recurso específico (projeto, pasta) em número grande | Atribuição por contêiner; se a hierarquia de recursos for profunda ou compartilhável, [ReBAC](./19-controle-de-acesso-baseado-em-relacoes.md) | Papel por tenant apenas |
| A decisão depende de atributos do contexto ou do recurso (valor, região, sensibilidade, horário) | Mantenha papéis como atributo do sujeito e adicione [política por atributo](./18-controle-de-acesso-baseado-em-atributos-e-politicas.md) | Mais papéis só se o conjunto for pequeno e estável |
| "Só o dono/autor do recurso" | Relação com o recurso ou atributo de propriedade | Nunca criar papel por objeto |
| Duas operações não podem ser feitas pela mesma pessoa, em qualquer circunstância | SoD estática (papéis conflitantes não coexistem) | SoD dinâmica se a rigidez for cara demais |
| Mesma pessoa pode ter ambas as funções, mas não sobre a mesma transação | SoD dinâmica por objeto (aprovador ≠ iniciador) | SoD estática |
| Papel de alto risco (administração, financeiro) | Ativação sob elevação, prazo e aprovação; registrar | Atribuição permanente apenas com revisão periódica |
| Já existe base grande de usuário→permissão a migrar | Mineração para gerar candidatos, validação por especialistas, depois governança | Projeto de cima para baixo se for sistema novo |
| Necessidade de entitlement por plano comercial | Camada separada de [entitlements](../componentes-comuns-de-produto/), composta com RBAC (plano libera a capacidade; papel autoriza a pessoa) | Não misturar plano em papel |

**Onde RBAC se encaixa entre RBAC, ABAC e ReBAC.** Os três não competem; compõem-se. RBAC responde "que função esta pessoa tem?" e resolve a maior parte do acesso administrativo de forma auditável. ABAC acrescenta condições sobre atributos de sujeito, recurso e ambiente. ReBAC acrescenta permissão derivada do grafo de relações entre sujeito e recurso (dono, membro, herdeiro de pasta). Regra prática: comece com RBAC sobre permissões atômicas; quando surgirem condições, trate o papel como **um atributo** do sujeito e adicione política; quando surgirem relações com instâncias de recurso, adicione relações. A arquitetura de decisão que combina os três está em [arquitetura de decisão e aplicação](./20-arquitetura-de-decisao-de-autorizacao.md).

**Sinais de que é hora de complementar RBAC:**

- Papéis novos com um ou dois membros, criados para uma exceção.
- Nomes de papel com dimensões embutidas ("gerente-regiao-sul-ate-10k").
- Verificações de código do tipo "papel X **e** o recurso é dele" ou "papel X **e** horário comercial".
- A lista de papéis do usuário estoura limites de tamanho de credencial.
- Clientes de porte empresarial pedindo exceções por recurso, filial ou projeto.
- Auditoria incapaz de responder por que alguém tem acesso a um objeto.

> Nota (posição minoritária): alguns guias de segurança de aplicações recomendam adotar ABAC ou ReBAC desde o início e tratar papéis só como um atributo. A posição dominante em produto, adotada aqui, é começar com RBAC sobre permissões atômicas (barato, auditável, compreensível pelo cliente) e evoluir quando os sinais acima aparecerem; as duas posições concordam que papel não deve ser a única base da decisão.

> Nota (posição minoritária): há produtos que deliberadamente não oferecem papéis personalizados e mantêm um conjunto fixo e pequeno de papéis para preservar simplicidade. É válido enquanto os clientes toleram; o custo aparece em contas empresariais.

## Checklist

**Ao planejar**

- [ ] Catálogo de permissões atômicas definido (`area:verbo`), versionado e revisado com o domínio.
- [ ] Papéis do sistema definidos como combinações de permissões e nomeados por função.
- [ ] Escopo de cada papel decidido (global, tenant, recurso); atribuição carrega o escopo.
- [ ] Decidido se haverá papéis personalizados e qual o envelope (limite por tenant, permissões permitidas, partir de modelo).
- [ ] Operações sensíveis identificadas e conjuntos de SoD (estática e dinâmica) definidos.
- [ ] Política de revogação: atraso máximo entre remoção do papel e perda efetiva do acesso.
- [ ] Quem administra papéis e atribuições, em que escopo, e limite para não escalar privilégio.
- [ ] Critério de saída do RBAC puro (sinais da seção Decisões) escrito e com dono.
- [ ] Revisão em ambos os sentidos prevista (usuário→permissões e permissão→usuários).

**Ao revisar**

- [ ] Nenhum ponto de aplicação verifica nome de papel; todos verificam permissão.
- [ ] Negação por padrão: rota nova sem permissão declarada falha em teste.
- [ ] Toda consulta de autorização filtra por tenant; filho confere pai.
- [ ] Teste de matriz papel×permissão cobre permitido, negado e entre tenants.
- [ ] Papéis do sistema não são editáveis pelo cliente; mudanças de conteúdo versionadas.
- [ ] Papel personalizado: origem em modelo, limite por tenant e teto de permissões aplicados no servidor.
- [ ] SoD estática rejeita atribuição conflitante; SoD dinâmica compara iniciador e aprovador.
- [ ] Auditoria registra atribuição, remoção, edição de papel e de SoD.
- [ ] Cache de decisão invalida na remoção de papel dentro da janela definida.
- [ ] Contagem de papéis, quase-duplicatas e papéis sem membros monitoradas periodicamente.
- [ ] Papéis de alto privilégio com prazo ou revisão periódica.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `if (usuario.papel == "admin")` espalhado pelo código | Trocar por verificação de permissão atômica; papel só existe na camada de dados |
| Papel novo para cada pedido de cliente | Exigir derivação de modelo, limite por tenant e diff; ou mover a variação para atributo |
| Papéis com dimensões no nome (região, valor, produto) | Papel de função + política por atributo para as dimensões |
| Papéis com um ou dois membros | Tratar como exceção temporária com prazo ou como atributo; não como papel permanente |
| Muitas quase-duplicatas ("editor", "editor-2", "editor-sem-exportar") | Consolidar; expor pacotes de capacidades e diff |
| Papel "dono" criado por recurso | Relação com o recurso ([ReBAC](./19-controle-de-acesso-baseado-em-relacoes.md)) |
| Papel global usado em sistema multi-organização | Atribuição com escopo de tenant; reservar global à plataforma |
| Cliente cria papel com mais poder que ele próprio | Teto: só conceder permissões que o criador possui |
| Lista de papéis dentro da credencial excedendo tamanho ou desatualizada | Resolver papéis no servidor por requisição, com cache e invalidação |
| Administrador do cliente escala via "gerenciar papéis" | Separar permissão de administrar papéis; proibir atribuir papel acima do próprio |
| SoD apenas em documento de processo | Conjuntos conflitantes como dado, verificados na atribuição e na transação |
| SoD dinâmica verificada só por papéis | Comparar o usuário iniciador com o aprovador no registro da transação |
| Mineração aplicada e papéis adotados sem nomear nem validar | Híbrido: candidatos minerados + revisão de especialistas + dono de papel |
| Papéis nunca revisados; acesso acumulado por transferências de área | Recertificação periódica e atribuições com prazo |
| Permissão negativa em hierarquia | Remover; usar SoD ou política de negação explícita separada |
| Plano comercial implementado como papel ("papel-pro") | Entitlement em camada própria, composto com RBAC |

## Exemplo agnóstico

Esquema neutro de armazenamento, com papéis do sistema, papéis de tenant derivados de modelo e SoD.

```sql
-- catálogo global e imutável para o cliente
permissao(id, acao, tipo_recurso, UNIQUE(acao, tipo_recurso))      -- ex.: ('aprovar','fatura')

modelo_papel(id, nome)                                             -- papéis do sistema
modelo_papel_permissao(modelo_id, permissao_id, PK(modelo_id, permissao_id))

-- papéis efetivos de um tenant (derivados de modelo ou personalizados)
papel(id, tenant_id, modelo_id NULL, nome, personalizado BOOL,
      UNIQUE(tenant_id, nome))
papel_permissao(papel_id, permissao_id, PK(papel_id, permissao_id))

-- atribuição sempre com escopo
atribuicao(usuario_id, tenant_id, papel_id,
           recurso_tipo NULL, recurso_id NULL,    -- escopo opcional de recurso/contêiner
           concedido_por, concedido_em, expira_em NULL,
           INDEX(usuario_id, tenant_id))

-- separação de funções como dado
conjunto_sod(id, tenant_id NULL, nome, tipo,     -- tipo: 'ESTATICA' | 'DINAMICA'
             limite)                             -- máx. de lados do conjunto que um usuário pode reunir (ex.: 1)
conjunto_sod_permissao(conjunto_id, lado, permissao_id,        -- lado: 'iniciar' | 'aprovar' ...
                       PK(conjunto_id, permissao_id))          -- por permissão: vale para papel de modelo ou personalizado

auditoria_acesso(id, quando, autor, tenant_id, tipo_evento, antes, depois)
```

Avaliação (pseudocódigo):

```text
função pode(usuario, permissao, tenant, recurso):
    # 1. escopo estrutural: o recurso pertence ao tenant? (checagem de pai/filho)
    se recurso.tenant != tenant: negar

    # 2. permissões efetivas a partir de atribuições vigentes no escopo
    papeis = atribuicoes(usuario, tenant)
               .vigentes(agora)                       # expira_em
               .cujo_escopo_cobre(recurso)            # global do tenant, contêiner ancestral ou o próprio
    permissoes = união(permissoes_de(p) para p em papeis, incluindo herança em árvore)

    # 3. nega por padrão
    se permissao não em permissoes: negar

    # 4. restrição dinâmica (SoD por objeto), só para operações marcadas
    se permissao.sensivel e permissao.exige_dois_atores:
        se recurso.iniciado_por == usuario: negar

    permitir
```

Atribuição com SoD estática:

```text
função atribuir(admin, usuario, papel, tenant):
    exigir pode(admin, 'administrar', 'papel', tenant)
    em transação:
        travar (usuario, tenant); travar papel para leitura     # serializa atribuições e edição do papel
        exigir permissoes_de(papel) ⊆ permissoes_efetivas(admin, tenant)       # sem escalada
        exigir_sem_conflito(permissoes_efetivas(usuario, tenant) ∪ permissoes_de(papel), tenant)
        gravar atribuicao; gravar auditoria
    invalidar cache de decisões do usuario

função exigir_sem_conflito(permissoes, tenant):               # erro na consulta também rejeita
    para cada conjunto em conjuntos_sod(tenant, tipo = 'ESTATICA'):
        lados = { p.lado para p em conjunto.permissoes se p.permissao_id em permissoes }
        se |lados| > conjunto.limite: rejeitar("conflito de separação de funções")
```

Criação de papel personalizado:

```text
função criar_papel_personalizado(admin, tenant, modelo, ajustes):
    exigir quantidade_de_papeis_personalizados(tenant) < LIMITE_POR_TENANT
    novo = clonar(modelo)
    novo.permissoes = (modelo.permissoes ∪ ajustes.adicionar) − ajustes.remover
    exigir novo.permissoes ⊆ envelope_permitido_ao_cliente
    exigir novo.permissoes ⊆ permissoes_efetivas(admin, tenant)
    exigir_sem_conflito(novo.permissoes, tenant)               # nenhum papel reúne, sozinho, lados opostos
    mostrar diff contra papéis existentes; sinalizar quase-duplicata (>90% de interseção)
    gravar papel; gravar auditoria

# editar_papel: mesmas exigências, em transação com o papel travado para escrita, mais
# exigir_sem_conflito para cada usuário que já tem o papel, com as permissões novas.
```

## Referências

**Livros**

- Ross Anderson, *Security Engineering*, 3ª ed., cap. 6 (Access Control), seção 6.2.1 Groups and roles — https://www.cl.cam.ac.uk/archive/rja14/Papers/SEv3-ch06.pdf — embasa: distinção entre grupo e papel, número reduzido de categorias funcionais, escala da matriz de controle de acesso e o uso de grupos e papéis para comprimir usuários.
- David Ferraiolo, D. Richard Kuhn e Ramaswamy Chandramouli, *Role-Based Access Control*, 2ª ed., caps. sobre modelo de referência, restrições e engenharia de papéis — https://www.google.com/books/feeds/volumes?q=isbn:9781596931138 (aberto apenas o registro de metadados; texto do livro não aberto: citado por conhecimento consolidado) — embasa: modelo de referência RBAC e engenharia de papéis, confirmados pelos artigos abertos abaixo.

**Artigos/papers**

- Ravi Sandhu, David Ferraiolo, Richard Kuhn, *The NIST Model for Role-Based Access Control: Towards a Unified Standard* (2000) — https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=916402 — embasa: quatro níveis (plano, hierárquico, com restrições, simétrico), papel de SoD estática e dinâmica, escalabilidade por número de papéis, permissões negativas, ativação de papéis, revogação e engenharia de papéis fora do escopo do modelo.
- David Ferraiolo e Richard Kuhn, *Role-Based Access Controls* (1992) — https://csrc.nist.gov/CSRC/media/Publications/conference-paper/1992/10/13/role-based-access-controls/documents/ferraiolo-kuhn-92.pdf — embasa: definição original de papéis, SoD estática versus dinâmica (iniciar versus autorizar pagamento) e verificação por papel e identidade.
- Hu et al., *Guide to Attribute Based Access Control (ABAC) Definition and Considerations*, NIST SP 800-162 — https://nvlpubs.nist.gov/nistpubs/specialpublications/NIST.SP.800-162.pdf — embasa: limite do RBAC em decisões multifatoriais e dinâmicas e origem do termo "explosão de papéis".
- Ninghui Li et al., *Role Mining for Engineering and Optimizing Role Based Access Control Systems* (Purdue) — https://www.cs.purdue.edu/homes/ninghui/papers/roleMining.pdf — embasa: engenharia de papéis de cima para baixo e de baixo para cima, mineração de papéis, proliferação de papéis após reorganizações e medida de complexidade estrutural ponderada.

**Blogs**

- WorkOS, *How to design multi-tenant RBAC for SaaS* — https://workos.com/blog/how-to-design-multi-tenant-rbac-saas — embasa: permissões atômicas `area:verbo`, pacotes de capacidades, papéis global/tenant/híbrido, modelos com papéis personalizados clonados, limite por tenant, detecção de quase-duplicatas e esquema de armazenamento.
- Oso, *Authorization Academy: Role-Based Access Control* — https://www.osohq.com/academy/role-based-access-control-rbac — embasa: definição prática (usuário→papel→permissão→recurso), contraste com permissões por usuário, RBAC "necessário, mas não suficiente".

**Sites/guias de referência**

- NIST CSRC, *Role Based Access Control* — https://csrc.nist.gov/projects/role-based-access-control — embasa: histórico e padronização (ANSI/INCITS 359-2004 e revisão de 2012), componentes do modelo de referência e da especificação funcional.
- OWASP, *Authorization Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — embasa: negação por padrão, verificação em toda requisição e no servidor, privilégio mínimo, limitações do RBAC (explosão, tamanho de cabeçalho, multi-tenant), testes de autorização.
