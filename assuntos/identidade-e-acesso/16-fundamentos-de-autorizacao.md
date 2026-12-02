---
assunto: identidade-e-acesso
topico: fundamentos-de-autorizacao
resumo: "Base comum dos modelos de controle de acesso: sujeito, ação, recurso e contexto; negação por padrão, mediação completa, níveis de função/objeto/campo, listagens filtradas na consulta, delegado confuso e critérios para escolher entre papéis, atributos e relações."
quando_ler: "ao desenhar a autorização de um sistema novo, ao criar um endpoint que recebe identificador de objeto, ao autorizar listagens ou buscas, ou ao escolher entre RBAC, ABAC e ReBAC"
relacionados: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/13-autorizacao-delegada, identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis, identidade-e-acesso/18-controle-de-acesso-baseado-em-atributos-e-politicas, identidade-e-acesso/19-controle-de-acesso-baseado-em-relacoes, identidade-e-acesso/20-arquitetura-de-decisao-de-autorizacao, identidade-e-acesso/23-propagacao-de-identidade-entre-servicos, seguranca-por-design, multi-tenancy, banco-de-dados]
---
# Fundamentos de autorização

## Conceitos

**Autorização** decide se uma identidade já autenticada pode executar uma ação sobre um recurso, em dado contexto. Autenticação responde "quem é"; autorização responde "pode fazer isto, com isto, agora". Ver [fundamentos de identidade e acesso](./01-fundamentos-de-identidade-e-acesso.md).

**Modelo de uma decisão.** Toda decisão é uma função `decidir(sujeito, ação, recurso, contexto) -> permitir | negar`.

- *Sujeito*: usuário, serviço ou carga de trabalho, mais seus atributos (papéis, grupos, organização, nível de garantia da autenticação).
- *Ação*: operação nomeada do domínio (`ler`, `aprovar`, `exportar`), não apenas verbo HTTP.
- *Recurso*: instância concreta (a fatura 42), não apenas o tipo (faturas).
- *Contexto*: hora, rede, dispositivo, estado do recurso (rascunho, fechado), risco da sessão.

**Separação PEP/PDP.** O *ponto de aplicação* (PEP) intercepta a requisição e impõe a decisão; o *ponto de decisão* (PDP) avalia as regras. Os dois podem estar no mesmo processo. Detalhes de arquitetura em [arquitetura de decisão e aplicação](./20-arquitetura-de-decisao-de-autorizacao.md).

**Princípios de projeto de mecanismos de proteção** (base clássica, ainda válida):

- *Padrões à prova de falha*: acesso negado salvo concessão explícita. Um erro que nega é notado logo; um erro que permite passa despercebido.
- *Mediação completa*: todo acesso a todo objeto é checado, inclusive em rotinas de inicialização, recuperação e manutenção. Resultados em cache precisam ser invalidados quando a permissão muda.
- *Menor privilégio*: cada sujeito recebe só o necessário para a tarefa.
- *Economia de mecanismo*: mecanismo pequeno e simples é auditável.
- *Projeto aberto*: a segurança não depende do sigilo das regras.
- *Separação de privilégio*: operações críticas exigem duas condições independentes.

**Controle discricionário (DAC) versus mandatório (MAC).**

- DAC: o dono do recurso decide quem mais acessa (compartilhar um documento). Flexível; o risco é propagação não controlada por usuários.
- MAC: uma política central, imposta ao sistema, classifica sujeitos e recursos (rótulos, níveis); o dono não pode contorná-la. Usado onde a política vem de regulação ou de classificação de dados.
- Sistemas de produto costumam combinar: DAC dentro de limites impostos por política mandatória (por exemplo, "documento classificado nunca sai do domínio, mesmo que o dono queira").

**Listas de controle de acesso (ACL) versus capacidades.** Visão da matriz sujeito × recurso:

- *ACL*: organizada por recurso. Cada recurso guarda quem pode o quê. Fácil responder "quem acessa X?" e revogar (edita-se a lista). Depende de identificar o chamador e de um espaço de nomes compartilhado.
- *Capacidade*: organizada por sujeito. Quem possui a referência não falsificável tem a autoridade; designar o recurso e autorizar o acesso são a mesma coisa. Facilita menor privilégio e delegação fina (entrega-se só a referência necessária) e elimina autoridade ambiente. Revogar exige indireção ou expiração curta; auditar "quem tem acesso a X?" é mais difícil.
- Na prática: ACL/regras no servidor para autorização de usuários; capacidades para compartilhamento pontual (link com segredo, token com escopo restrito) e para delegação entre componentes.

**Autoridade ambiente e delegado confuso.** Autoridade ambiente é o poder que um programa carrega independentemente do pedido que atende (permissões da própria conta de serviço). Um *delegado confuso* é um componente privilegiado que atende vários chamadores e é induzido por um deles a usar sua autoridade em benefício dele. Exemplo canônico: um compilador com permissão de escrita em um diretório de faturamento recebe do usuário o nome do arquivo de saída; o usuário informa o arquivo de faturamento e o compilador o sobrescreve com a permissão do compilador, não a do usuário. Em sistemas web: um serviço interno com acesso amplo ao banco que busca "o objeto com este id" a pedido de qualquer usuário, sem verificar se o usuário pode vê-lo; ou um serviço que busca uma URL informada pelo cliente com a rede privilegiada do servidor. A defesa: o componente deve agir com a autoridade do *requisitante* (propagar identidade, ver [propagação de identidade entre serviços](./23-propagacao-de-identidade-entre-servicos.md)) ou receber uma capacidade restrita, nunca usar sua autoridade ampla com um identificador que veio de fora.

**Granularidade das verificações.**

- *Nível de função* (de endpoint/operação): o sujeito pode chamar esta operação? Falha típica: operação administrativa acessível a usuário comum.
- *Nível de objeto*: o sujeito pode aplicar esta operação *a este objeto*? Falha típica: trocar o identificador na requisição e acessar objeto de outro usuário. É a falha de controle de acesso mais comum em APIs.
- *Nível de campo (propriedade)*: o sujeito pode ler ou alterar *este campo* do objeto? Falhas típicas: resposta que devolve campos internos que o cliente filtra na tela; atribuição em massa que permite o cliente gravar campo privilegiado (papel, dono, preço).

Uma operação precisa passar nos três níveis. Passar no nível de função não implica nada sobre o de objeto.

**Verificação no cliente é cosmética.** Esconder botão, rota ou campo na interface melhora a experiência; não protege nada, pois o atacante fala direto com o servidor. A decisão que vale é a do servidor (ou de uma camada de rede sob seu controle).

**Modelos de acesso (visão geral para escolha).**

- *RBAC*: permissões agrupadas em papéis atribuídos a sujeitos. Simples, auditável; sofre explosão de papéis e não expressa bem "só os documentos do próprio projeto". Ver [RBAC](./17-controle-de-acesso-baseado-em-papeis.md).
- *ABAC*: decisão por política sobre atributos de sujeito, recurso, ação e ambiente. Expressivo e contextual; custa governança de atributos e dificulta responder "quem acessa X?". Ver [ABAC](./18-controle-de-acesso-baseado-em-atributos-e-politicas.md).
- *ReBAC*: acesso derivado de relações entre sujeitos e recursos (dono, membro da equipe que possui a pasta, pasta pai do documento), com herança por grafo. Natural para recursos hierárquicos e compartilhamento. Ver [ReBAC](./19-controle-de-acesso-baseado-em-relacoes.md).
- Os modelos se combinam: papéis como atributos, relações como atributos, ou papéis escopados a um recurso (papel "editor" na pasta X).

## Regras

1. **DEVE** negar por padrão: toda requisição termina em permitir ou negar explícito, inclusive quando nenhuma regra casa ou a avaliação falha. Porque: falha que permite passa despercebida; falha que nega aparece no primeiro teste.
2. **DEVE** impor a autorização no servidor (ou em camada sob controle do servidor) para toda requisição, de qualquer origem (API, tarefa assíncrona, webhook, console interno). Porque: o cliente é controlado pelo atacante.
3. **DEVE** aplicar mediação completa por mecanismo central (filtro, interceptador, camada de serviço única), não por verificação escrita à mão em cada handler. Porque: o atacante só precisa de uma verificação esquecida.
4. **DEVE** checar autorização no nível do objeto em toda operação que recebe identificador vindo do cliente: o sujeito pode executar *esta ação neste objeto*? Porque: tipo permitido não implica instância permitida.
5. **DEVE** tratar identificadores imprevisíveis como defesa em profundidade, nunca como controle de acesso. Porque: identificadores vazam (logs, referências, links compartilhados) e ofuscação não é autorização.
6. **DEVE** derivar o escopo do contexto autenticado quando possível: buscar "meus pedidos" pelo id do sujeito da sessão, não aceitar `usuario_id` do cliente. Porque: o parâmetro que não existe não pode ser manipulado.
7. **DEVE** incluir o predicado de autorização na própria consulta que busca dados, em listagens, buscas, contagens, agregações e exportações. Porque: carregar tudo e filtrar depois vaza dados por contagem total, paginação, ordenação e tempo de resposta, e não escala.
8. **DEVE** validar autorização de campo em escrita e leitura: lista explícita de campos graváveis por perfil (sem atribuição em massa de objetos inteiros) e representação de saída montada por campo permitido. Porque: o cliente não pode escolher o que grava nem receber o que não deve ver.
9. **DEVE** autorizar a operação por função *e* por objeto; operações administrativas ficam em módulo separado com verificação de papel herdada por construção, não pelo caminho da URL. Porque: caminho "parece admin" não é controle.
10. **DEVE** propagar a identidade do requisitante (ou uma capacidade restrita) quando um serviço privilegiado age a pedido de outro; o serviço intermediário não usa sua autoridade ampla com identificadores externos. Porque: evita o delegado confuso.
11. **DEVE** tratar falha do componente de decisão (indisponível, timeout, política ilegível) como negação. Porque: falha aberta transforma indisponibilidade em brecha.
12. **DEVE** invalidar decisões em cache quando papéis, relações ou atributos mudam, com tempo de vida máximo limitado. Porque: mediação completa vale também para permissões revogadas.
13. **DEVE** retornar resposta uniforme sem detalhes internos em negação; para recursos cuja existência é sensível, responder "não encontrado" para inexistente e para não autorizado. Porque: evita enumeração de objetos.
14. **DEVE** registrar decisões relevantes (sujeito, ação, recurso, resultado, motivo) em formato consistente, sem dados sensíveis. Porque: investigação e auditoria dependem disso.
15. **DEVE** cobrir a autorização com testes: negação padrão, acesso cruzado entre dois sujeitos do mesmo tipo, função administrativa chamada por usuário comum, campos proibidos na escrita, listagens que não contêm itens alheios. Porque: autorização quebra silenciosamente em mudanças aparentemente alheias.
16. **DEVERIA** aplicar menor privilégio com concessão incremental: começar sem acesso e adicionar o justificável, em vez de partir de acesso amplo e remover. Porque: revisão de excessos raramente acontece.
17. **DEVERIA** usar capacidades (tokens ou links com escopo mínimo, expiração curta, atenuáveis) para compartilhamento pontual e delegação entre componentes, em vez de ampliar a participação em grupos. Porque: concede só o recurso necessário e elimina autoridade ambiente.
18. **DEVERIA** nomear ações do domínio e separar a política (quem pode) do código de negócio. Porque: política em `if` espalhado não é auditável nem testável como conjunto.
19. **DEVERIA** incluir arquivos estáticos e objetos em armazenamento de blobs na mesma política de acesso dos dados que os descrevem. Porque: o bypass costuma estar no arquivo, não na API.
20. **EVITAR** verificar apenas que o identificador da requisição é igual ao identificador do sujeito da sessão como solução geral. Porque: cobre só o caso "recurso do próprio usuário"; compartilhamento, hierarquia e delegação ficam descobertos.
21. **EVITAR** confiar na verificação do cliente, no roteador de interface ou na ocultação de URL. Porque: nenhuma delas é fronteira de confiança.
22. **EVITAR** confiar que biblioteca ou framework implementa a autorização que o domínio exige; configure explicitamente e teste a configuração real. Porque: padrões de framework mudam e raramente cobrem objeto e campo.
23. **EVITAR** que o mesmo componente misture papel de decisão e de dados de forma que uma consulta de lista não possa carregar o filtro (ver regra 7). Porque: obriga a filtrar em memória.

## Decisões

### Onde verificar (camadas)

| Camada | O que verificar | Observação |
|---|---|---|
| Borda (gateway) | Autenticação, função grossa, limites de taxa | Útil como barreira; não substitui as camadas abaixo |
| Interface/handler | Função, formato, escopo derivado do contexto | Interceptador central que exige declaração de política por rota; rota sem declaração é negada |
| Serviço/caso de uso | Objeto (ação sobre instância) e regras de domínio dependentes do estado | Ponto principal: é onde o objeto carregado e o sujeito estão juntos |
| Repositório/consulta | Predicado de autorização embutido na consulta (listagens, buscas) | Torna a filtragem inevitável e eficiente |
| Representação de saída | Campos permitidos por sujeito | Montar a resposta por lista de permissão, não por "remover o que é secreto" |
| Chamadas entre serviços | Identidade do requisitante ou capacidade restrita | Evita delegado confuso |

Regra prática: a verificação de objeto vive no serviço, perto do dado; a de função, no interceptador; a de listagem, na consulta. Como evitar verificação esquecida: (a) interceptador central com negação padrão (rota sem política declarada responde negação), (b) acesso a dados só via repositório que exige um `contexto de autorização` como argumento obrigatório (a assinatura não compila sem ele), (c) teste automatizado que enumera todas as rotas e falha se alguma não declara política, (d) testes de acesso cruzado por rota.

### Como autorizar listagens e buscas

| Se | Faça | Senão |
|---|---|---|
| A regra de acesso se traduz em predicado sobre colunas/relações já no banco (dono, organização, participação) | Embutir o predicado na consulta (junção ou subconsulta com participação), mantendo paginação, ordenação e contagem corretas no banco | — |
| A regra depende de grafo de relações ou política externa ao banco | Obter do motor de decisão ou do índice de relações o conjunto de identificadores permitidos (paginado) e consultar com `id IN (...)`; ou obter o predicado traduzido em condição de consulta | Se o conjunto permitido é muito grande, preferir o predicado traduzido; se pequeno, o conjunto de ids |
| A listagem mistura itens com regras diferentes por item | Separar em duas fases: consulta com predicado conservador + verificação por item só no resíduo, aceitando a perda de precisão de paginação e documentando-a | Evitar misturar; reestruturar o modelo para que o predicado seja expresso na consulta |
| Já existe busca em índice separado (texto) | Replicar para o índice os atributos de acesso e aplicar o filtro de acesso na própria busca | Nunca devolver contagens ou facetas calculadas antes do filtro |
| Exportação, relatório, agregado | Aplicar o mesmo predicado antes de agregar | Agregado global vaza existência e magnitude de dados alheios |

Filtrar em memória após carregar só é aceitável quando o conjunto total já é pequeno e inteiramente permitido ao chamador por outro motivo; mesmo então, a contagem, a paginação e o tempo de resposta precisam continuar corretos.

### Como prevenir acesso a objeto alheio por manipulação de identificador

| Se | Faça | Senão |
|---|---|---|
| O recurso pertence ao próprio sujeito ("meu perfil") | Não aceitar identificador; derivar do contexto autenticado | — |
| O recurso é buscado por id vindo do cliente | Carregar o objeto e aplicar `autorizar(sujeito, ação, objeto)` antes de qualquer efeito; ou buscar já com o predicado (`WHERE id = ? AND <predicado de acesso>`) e tratar zero linhas como não encontrado | Nunca buscar por id puro e confiar que a camada de cima verifica |
| O id aparece em corpo, cabeçalho, filtro ou relação aninhada (a fatura referencia `cliente_id`) | Autorizar *cada* identificador referenciado, não só o da rota | Identificadores em corpo são vetor tão comum quanto os do caminho |
| Operação em lote com vários ids | Autorizar cada item; falhar o lote inteiro ou reportar item a item sem vazar existência | — |
| Ids sequenciais expostos | Usar identificadores imprevisíveis como camada extra, sem abrir mão da checagem | — |
| Operação com vários objetos relacionados (mover item de A para B) | Autorizar a ação em *ambos* os lados | Verificar só o de origem permite injetar em destino alheio |

### Critérios para escolher o modelo

| Se | Faça | Senão |
|---|---|---|
| Poucos perfis estáveis, permissões por função de trabalho, poucos recursos compartilhados | RBAC | Considerar ABAC/ReBAC |
| Permissão depende de propriedade do recurso, estado, hora, local, classificação ou risco | ABAC (política sobre atributos) | RBAC + verificação de domínio no código tende a virar `if` espalhado |
| Recursos hierárquicos ou compartilháveis (pasta → documento, organização → projeto → tarefa), "quem pode ver isto?" e "o que esta pessoa pode ver?" são perguntas frequentes | ReBAC | Atributos podem simular, com custo de manutenção |
| Há necessidade de listar o que um sujeito pode acessar em larga escala | ReBAC com índice de relações, ou ABAC com política traduzível em consulta | Papéis puros respondem mal |
| Há auditoria regulada de "quem tem acesso a quê" | Modelos com concessão explícita e enumerável (papéis, relações) | ABAC puro exige simulação para responder |
| Multi-tenant | Escopo de organização como atributo/relação obrigatório em toda decisão; isolamento em si fica em [multi-tenancy](../multi-tenancy/) | — |
| Tudo acima ao mesmo tempo | Combinar: papéis escopados a recurso + relações para hierarquia + atributos para condições contextuais | Escolher um modelo único e esticar até quebrar |

Papéis e relações costumam resolver a maior parte; reserve condições contextuais (ABAC) para as regras que realmente dependem delas.

> Nota (posição minoritária): parte da literatura de segurança de APIs defende modelos baseados em capacidades como regra geral (tudo é referência com autoridade embutida), em lugar de identidade mais política. É coerente para sistemas fechados e para compartilhamento, mas a prática dominante em produtos com usuários humanos é decisão por identidade no servidor, com capacidades para casos pontuais. Esta base adota a prática dominante e reserva capacidades para delegação e compartilhamento.

> Nota (posição minoritária): fontes de prática recomendam ABAC/ReBAC como padrão para aplicações novas, relegando RBAC puro a casos simples. A posição aqui é mais neutra: comece pelo modelo mais simples que expressa as regras e meça a pressão (explosão de papéis, `if` por tipo de recurso) antes de migrar.

## Checklist

**Ao planejar**

- [ ] Mapeei, para cada tipo de sujeito, os recursos e as ações permitidas (matriz sujeito × recurso × ação).
- [ ] Defini níveis de verificação: função, objeto e campo, e quem os aplica.
- [ ] Escolhi o modelo (papéis, atributos, relações ou combinação) com justificativa e o ponto em que ele deixaria de servir.
- [ ] Decidi onde mora o PEP e o PDP; a política é externa ao código de negócio.
- [ ] Defini como listagens e buscas aplicam o predicado (consulta, conjunto de ids, índice de busca).
- [ ] Defini como identidade ou capacidade é propagada entre serviços; nenhum serviço atende pedido externo com autoridade própria ampla sem verificar o requisitante.
- [ ] Defini o comportamento em falha do PDP (negar) e o tempo de vida de cache de decisões.
- [ ] Planejei testes de acesso cruzado e cobertura de todas as rotas.

**Ao revisar**

- [ ] Toda rota/operação declara política; rota sem política é negada.
- [ ] Todo identificador recebido (caminho, consulta, corpo, cabeçalho) é autorizado como objeto.
- [ ] Toda consulta de lista, busca, contagem, agregado e exportação contém o predicado de acesso.
- [ ] Representações de saída são montadas por lista de campos permitidos; escrita usa lista de campos graváveis.
- [ ] Operações administrativas não dependem de caminho de URL para serem protegidas.
- [ ] Verificação no cliente existe só como conveniência; o servidor revalida tudo.
- [ ] Tarefas assíncronas, webhooks e consoles internos passam pela mesma autorização.
- [ ] Mudança de permissão invalida cache; revogação tem prazo máximo conhecido.
- [ ] Respostas de negação não vazam existência nem detalhes internos.
- [ ] Logs registram decisões sem dados sensíveis.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Handler faz `buscar(id)` e só depois (ou nunca) verifica dono | Buscar com predicado de acesso ou autorizar o objeto antes de qualquer efeito |
| `if usuario.papel == "admin"` repetido pelo código | Política central nomeada; interceptador por rota |
| Endpoint aceita `usuario_id` no corpo ou na URL para "meus dados" | Derivar do contexto autenticado |
| Lista carregada inteira e filtrada em memória | Predicado na consulta; conjunto de ids paginado se a política é externa |
| Total de resultados/facetas calculados antes do filtro de acesso | Filtrar antes de contar e agregar |
| Rota nova sem declaração de política passa a ser pública | Negação padrão no interceptador + teste que enumera rotas |
| Interface esconde o botão, mas o endpoint aceita a chamada | Verificar no servidor; tratar a interface como conveniência |
| Atribuição em massa de corpo para objeto (`atualizar(obj, corpo)`) | Lista de campos graváveis por perfil |
| Resposta devolve o objeto completo e a tela filtra | Montar a resposta por campos permitidos |
| Serviço interno busca qualquer objeto "pelo id" com conta de serviço ampla | Propagar identidade do requisitante ou capacidade restrita |
| Servidor busca URL informada pelo cliente com rede privilegiada | Lista de destinos permitidos e identidade/escopo reduzidos para a chamada |
| Identificador imprevisível usado como único controle | Mantê-lo e adicionar autorização por objeto |
| Papéis proliferam (`editor_regiao_sul_temporario`) | Papel escopado a recurso, ou atributos/relações para o escopo |
| Falha do serviço de decisão libera a requisição | Falha fechada (negar), com alarme |
| Cache de decisão sem invalidação após revogação | TTL curto e invalidação por evento de mudança |
| Verificação só em uma das entradas (API sim, fila e tarefa não) | Mesma camada de autorização para todas as entradas |

## Exemplo agnóstico

Pseudocódigo: interceptador com negação padrão, verificação de objeto no serviço, listagem com predicado na consulta e saída por campos.

```
# 1. Interceptador central: rota sem política declarada é negada
função interceptar(requisição, rota):
    política = registro_de_políticas.obter(rota)        # nulo se não declarada
    se política é nulo: retornar NEGAR
    sujeito = autenticar(requisição)                    # falha => NEGAR
    se não política.função_permitida(sujeito): retornar NEGAR
    contexto = ContextoDeAutorização(sujeito, requisição.ip, agora())
    retornar executar(rota, requisição, contexto)

# 2. Serviço: o repositório exige o contexto; não há método sem ele
função ler_fatura(contexto, id):
    fatura = repositorio.buscar_autorizado(contexto, ação="ler", tipo="fatura", id=id)
    se fatura é nulo: retornar NÃO_ENCONTRADO           # inexistente e não autorizado: mesma resposta
    retornar representar(fatura, campos_visíveis(contexto.sujeito, fatura))

# 3. Repositório: predicado de acesso embutido na consulta
função buscar_autorizado(contexto, ação, tipo, id):
    predicado = política.traduzir_em_consulta(contexto.sujeito, ação, tipo)
    # ex.: organização_id = :org  E  (dono_id = :sujeito  OU  existe participação(sujeito, fatura.projeto_id))
    retornar consulta("SELECT * FROM faturas WHERE id = :id AND (" + predicado + ")")

# 4. Listagem: filtro, ordenação, paginação e contagem no banco
função listar_faturas(contexto, filtro, página):
    predicado = política.traduzir_em_consulta(contexto.sujeito, "ler", "fatura")
    linhas = consulta("""SELECT ... FROM faturas
                         WHERE (" + predicado + ") AND <filtros do usuário>
                         ORDER BY emitida_em DESC LIMIT :n OFFSET :o""")
    total  = consulta("SELECT count(*) FROM faturas WHERE (" + predicado + ") AND <filtros>")
    retornar página_de(linhas, total)

# 5. Escrita: campos graváveis por perfil; id referenciado também é autorizado
função atualizar_fatura(contexto, id, corpo):
    fatura = repositorio.buscar_autorizado(contexto, "editar", "fatura", id)
    se fatura é nulo: retornar NÃO_ENCONTRADO
    permitidos = campos_graváveis(contexto.sujeito, fatura)    # lista explícita
    dados = filtrar_por_lista(corpo, permitidos)               # sem atribuição em massa
    se "projeto_id" em dados e não autorizar(contexto, "inserir", projeto(dados.projeto_id)):
        retornar NEGAR                                         # destino também é checado
    repositorio.atualizar(fatura, dados)
```

Teste de acesso cruzado (esqueleto): criar `fatura_A` do sujeito A e `fatura_B` do sujeito B; como A, chamar leitura, edição, exclusão e exportação de `fatura_B` por id direto, por id em corpo e em lote; esperar `NÃO_ENCONTRADO` em todos e nenhuma ocorrência de `fatura_B` em listagens, buscas, contagens e facetas de A.

## Referências

**Livros**

- Neil Madden, *API Security in Action*, capítulos 8 e 9 (controle de acesso por identidade; segurança baseada em capacidades, delegado confuso) — https://livebook.manning.com/book/api-security-in-action/chapter-9 — embasa: capacidades como alternativa ao controle de acesso por identidade para compartilhamento e delegação, e delegado confuso em controle por identidade. (Aberto apenas o sumário e a introdução do capítulo 9; o conteúdo dos capítulos é citado por conhecimento consolidado, confirmado nas fontes abertas abaixo.)
- Ross Anderson, *Security Engineering*, capítulo sobre controle de acesso (não aberto: citado por conhecimento consolidado) — embasa: DAC versus MAC, matrizes de acesso, ACL versus capacidades; confirmado pelo artigo de Saltzer e Schroeder e pelo resumo de *Capability Myths Demolished* abaixo.

**Artigos/papers**

- Saltzer e Schroeder, *The Protection of Information in Computer Systems* (1975) — https://web.mit.edu/Saltzer/www/publications/protection/Basic.html — embasa: princípios de padrões à prova de falha, mediação completa, menor privilégio, economia de mecanismo; ACL versus tickets/capacidades.
- Miller, Yee e Shapiro, *Capability Myths Demolished* (2003), resumo por Adrian Colyer — https://blog.acolyer.org/2016/02/16/capability-myths-demolished/ — embasa: organização por recurso versus por sujeito, autoridade ambiente, delegado confuso, delegação, revogação e confinamento. (Abertas a página de texto completo do artigo, sem o conteúdo, e o resumo; o PDF original não foi lido.)
- Norm Hardy, *The Confused Deputy* (1988) — não aberto: citado por conhecimento consolidado (exemplo do compilador e do arquivo de faturamento); confirmado pelo resumo de Colyer acima.

**Blogs**

- Oso, documentação de *list filtering* — https://www.osohq.com/docs/develop/enforce/list-filtering — embasa: autorizar listagens retornando conjunto de ids permitidos ou condição de consulta traduzida, paginação no banco, limites por volume.

**Sites/guias de referência**

- OWASP, *Authorization Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — embasa: menor privilégio, negação por padrão, validação em toda requisição, verificação no servidor, prevenção de IDOR, escolha entre RBAC/ABAC/ReBAC, falha segura, testes e logs.
- OWASP, *API Security Top 10 (2023), API1: Broken Object Level Authorization* — https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization — embasa: autorização por objeto em todo uso de id vindo do cliente; comparar id da sessão é insuficiente; ids imprevisíveis como complemento.
- OWASP, *API Security Top 10 (2023), API5: Broken Function Level Authorization* — https://api-security.owasp.org/editions/2023/en/0xa5-broken-function-level-authorization — embasa: módulo de autorização consistente, negação por padrão, não inferir função administrativa pelo caminho.
