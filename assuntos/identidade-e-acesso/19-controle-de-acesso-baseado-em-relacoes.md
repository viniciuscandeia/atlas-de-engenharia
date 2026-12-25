---
assunto: identidade-e-acesso
topico: controle-de-acesso-baseado-em-relacoes
resumo: "Permissão derivada de relações entre sujeitos e objetos em um grafo: tuplas, conjuntos de usuários, reescrita de relações, herança por hierarquia, consistência (inimigo novo) e custo de verificação e listagem."
quando_ler: "ao modelar compartilhamento, pastas, grupos aninhados ou propriedade, ao decidir entre RBAC, ABAC e ReBAC, ou ao projetar um serviço de autorização com relações armazenadas"
relacionados: [identidade-e-acesso/16-fundamentos-de-autorizacao, identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis, identidade-e-acesso/18-controle-de-acesso-baseado-em-atributos-e-politicas, identidade-e-acesso/20-arquitetura-de-decisao-de-autorizacao, identidade-e-acesso/21-organizacoes-grupos-e-administracao-delegada, sistemas-distribuidos-e-consistencia, mensageria-e-processamento-assincrono, multi-tenancy]
---
# Controle de acesso baseado em relações (ReBAC)

## Conceitos

**Ideia central.** Em ReBAC, "pode fazer X no objeto O" não é uma linha de tabela de permissões: é a existência de um caminho no grafo de relações entre o sujeito e O. Exemplo: o usuário é membro de um grupo; o grupo é leitor de uma pasta; o documento está dentro da pasta; logo o usuário lê o documento. A permissão é **derivada**, nunca armazenada por objeto.

**Posição entre os modelos.** RBAC (papéis, ver [17](./17-controle-de-acesso-baseado-em-papeis.md)) pergunta "que papel o sujeito tem?". ABAC (atributos e políticas, ver [18](./18-controle-de-acesso-baseado-em-atributos-e-politicas.md)) pergunta "os atributos do sujeito, do recurso e do contexto satisfazem a política?". ReBAC pergunta "como sujeito e recurso se relacionam?". Papel é um caso particular de relação, e relação é um caso particular de atributo; nem todo atributo é relação (a marca "público" de um recurso é atributo). Na prática os três se combinam: relações para a estrutura (quem está ligado a quê), atributos para condições (horário, rede, estado do recurso). Fundamentos gerais de decisão: [16](./16-fundamentos-de-autorizacao.md).

**Primitivas do modelo** (convergentes entre o artigo de referência do Google, as implementações abertas e o modelo acadêmico de Fong):

| Primitiva | Definição |
|---|---|
| Objeto | Entidade protegida ou participante do grafo, identificada por tipo + id (`documento:123`, `grupo:eng`). |
| Relação | Nome definido no esquema que liga sujeito a objeto (`dono`, `editor`, `leitor`, `membro`, `pai`). |
| Tupla de relação | Fato armazenado: `objeto#relação@sujeito`. Chave primária: tipo, id, relação, sujeito. |
| Conjunto de usuários (userset) | Sujeito que é outro par `objeto#relação` ("os membros do grupo G"). Permite grupos aninhados e referência entre ACLs. |
| Relação abstrata | Tupla que só liga objetos (`documento:1#pai@pasta:A`) e não concede acesso por si; só tem efeito via regras de reescrita. |
| Reescrita de conjunto (userset rewrite) | Regra por relação, **no esquema** e agnóstica ao objeto: "leitor = leitores diretos ∪ editores ∪ leitores do pai". |
| Operadores | União, interseção, exclusão. |
| Relação computada | Referencia outra relação do mesmo objeto (todo dono é editor; todo editor é leitor). |
| Travessia de tupla (tuple-to-userset, "seta") | Segue uma relação de objeto-para-objeto (`pai`) e avalia uma relação no objeto alcançado. Expressa herança por hierarquia com **uma tupla por salto**. |

**Por que tuplas e não ACL por objeto.** Tuplas unificam ACL e grupo (grupo é só um objeto cuja relação tem semântica de pertencimento), permitem leitura e atualização incrementais e evitam copiar a permissão em cada filho. A herança vive na regra do esquema: mudar a regra de herança não exige reescrever milhões de tuplas.

**Operações de API** (conjunto comum a todos os sistemas do gênero):

| Operação | Pergunta | Observação |
|---|---|---|
| Verificar (check) | "O sujeito S tem a relação R com O?" | Caminho quente; booleana; avalia a reescrita. |
| Ler tuplas (read) | "Quais tuplas armazenadas casam com este filtro?" | **Não** aplica reescrita: ler `leitor` não devolve quem é leitor por ser editor. Serve para exibir/editar ACL e preparar escrita. |
| Expandir (expand) | "Qual é o conjunto efetivo de sujeitos com R em O?" | Devolve árvore com união/interseção/exclusão; base para índices de busca e para "quem tem acesso" em telas de auditoria. |
| Listar objetos (list objects / reverse lookup) | "A quais objetos de tipo T o sujeito S tem R?" | Travessia reversa; cara; ver Regras de listagem. |
| Listar sujeitos (list users) | "Quais sujeitos de tipo T têm R em O?" | Mesma família da expansão, filtrada por tipo. |
| Observar (watch) | Fluxo ordenado de modificações de tuplas | Alimenta índices secundários, caches e auditoria. |
| Escrever | Adicionar/remover tuplas | Escrita é de duas a três ordens de grandeza mais rara que leitura em produção; otimize leitura. |

**O problema do inimigo novo (new enemy problem).** Surge quando a decisão ignora a ordem causal entre mudanças de permissão e mudanças de conteúdo. Dois casos canônicos:

- *A, ordem das ACLs ignorada:* Alice remove Bob da pasta; depois pede a Charlie que mova documentos novos para a pasta (cujos documentos herdam a ACL da pasta). Se a verificação enxergar a inclusão do filho mas ainda não a remoção de Bob, Bob vê os documentos novos.
- *B, ACL antiga aplicada a conteúdo novo:* Alice remove Bob de um documento; depois Charlie adiciona conteúdo. Se a verificação usar uma cópia da ACL anterior à remoção, Bob vê o conteúdo novo.

O mecanismo de defesa tem duas peças: (1) as escritas de relações recebem uma **ordem total que respeita a causalidade** (instantâneo consistente, tipicamente por um armazenamento com consistência externa ou por versão monotônica única); (2) o **marcador de consistência** (token opaco que codifica um ponto no tempo). Na hora de gravar/alterar o conteúdo, a aplicação obtém um marcador (a partir de uma verificação de "posso alterar" avaliada no instantâneo mais recente, ou da resposta de uma escrita de relação) e o **grava atomicamente junto com o conteúdo**. Em toda leitura desse conteúdo, a verificação recebe o marcador e é avaliada em instantâneo **no mínimo tão recente** quanto ele. Assim o sistema pode servir a maioria das verificações a partir de réplicas locais e de caches em instantâneo "seguro", e só paga latência quando o chamador exige frescor. O marcador é opaco de propósito: o cliente não escolhe timestamps arbitrários.

Teoria geral de consistência (instantâneos, consistência externa, causalidade): [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Este tópico só trata de como aplicá-la à autorização.

**Níveis de consistência por requisição** (padrão nas implementações abertas): *mínima latência* (usa o que provavelmente está em cache; é o padrão da maioria das leituras e reabre a janela do inimigo novo se usada sozinha), *pelo menos tão fresco quanto o marcador X*, *instantâneo exato do marcador X* (para paginação dentro de uma janela curta; pode falhar por expiração) e *totalmente consistente* (ignora cache; mais lento; reservado a quem precisa do dado mais recente, como após escrita de permissão). Escritas de relação usam por padrão consistência total.

**Quando o modelo compensa.** Compensa quando permissão depende de estrutura que muda por ação do usuário final: compartilhamento de documento, pastas aninhadas, equipes com subequipes, propriedade ("o autor pode editar"), hierarquia gerencial, múltiplos tenants com grupos próprios, e quando é preciso responder "quem tem acesso a isto?" e "o que este usuário pode ver?". É excesso quando as permissões são poucas, fixas e globais (papéis bastam), ou quando a decisão depende quase só de atributos do contexto (ABAC).

## Regras

### Modelagem

1. **DEVE** modelar o estado como tuplas de relação mínimas (um fato por tupla) e a lógica de permissão como regras no esquema. Porque: fatos mudam por ação do usuário; regras mudam por deploy; misturar força migrações de dados a cada mudança de regra.
2. **DEVE** separar *relações* (armazenadas, nomeadas como substantivos: `dono`, `pai`, `membro`) de *permissões* (computadas, nomeadas como verbos: `ler`, `editar`, `compartilhar`), de modo que nenhuma tupla referencie uma permissão. Porque: a permissão pode mudar sem migração de dados e a aplicação consulta ações, não papéis.
3. **DEVE** fazer a aplicação verificar **permissões** (`pode_editar`), nunca relações cruas (`é editor`). Porque: isso permite redefinir quem pode editar sem tocar o código chamador.
4. **DEVE** representar hierarquia de recursos com uma relação `pai` por objeto e herança por travessia de tupla (`ler = leitor_direto ∪ editor ∪ pai.ler`). Porque: um salto por tupla mantém o armazenamento linear e permite mudar a regra de herança sem reescrever tuplas.
5. **DEVE** modelar grupos como objetos com relação `membro`, aceitando como sujeito tanto usuário quanto o conjunto `grupo#membro`. Porque: grupos aninhados viram dados, não código.
6. **DEVE** definir "concêntricas" explícitas (dono ⊂ editor ⊂ comentador ⊂ leitor) como relações computadas. Porque: evita gravar quatro tuplas por concessão e evita inconsistência entre elas.
7. **DEVERIA** escolher uma só convenção para propagar de objeto a objeto (conjunto `grupo#membro` ou travessia por `pai`) e documentá-la. Porque: são quase intercambiáveis; misturar dificulta auditar quem alcança o quê.
8. **DEVERIA** manter a relação `pai` como a única fonte de herança por tipo de recurso e evitar recursos com mais de um pai sem necessidade. Porque: múltiplos pais multiplicam caminhos e dificultam revogação ("por que ainda tem acesso?").
9. **DEVERIA** modelar o dono como relação de primeira classe (`autor`/`dono`) e conceder ações próprias a ela (editar o que criou). Porque: propriedade é o caso mais comum e o mais barato de ReBAC.
10. **DEVERIA** usar curingas de sujeito ("qualquer usuário") apenas para leitura pública. Porque: acesso amplo de escrita raramente é intenção e é difícil de auditar.
11. **DEVERIA** acoplar condições (expiração, faixa de rede, atributo do recurso) à tupla ou à permissão como expressão avaliada na verificação, em vez de multiplicar relações. Porque: acesso temporário e restrições contextuais são atributos, e ReBAC com condições cobre o híbrido sem criar um segundo mecanismo. Limite: condições têm teto de custo de avaliação e de tamanho de contexto; mantenha-as simples.
12. **EVITAR** tratar o mesmo tipo de recurso com papéis globais **e** relações ao mesmo tempo (ex.: papel de organização que concede direto o acesso a cada repositório, além do papel no repositório). Porque: criam vários caminhos para o mesmo acesso, o que confunde usuários, auditoria e revogação. Prefira papel organizacional que implique relação no recurso por herança do pai.
13. **EVITAR** permitir que usuários finais definam novas *relações* ou regras do esquema (definir papéis personalizados pode ser aceitável; definir semântica de relações, não). Porque: o esquema é código de segurança, deve ser versionado e revisado.
14. **EVITAR** modelar com `interseção` e `exclusão` sem necessidade. Porque: a negação torna difícil raciocinar sobre "quem pode?", impede otimizações de índice e inverte efeitos de consistência (um dado a menos pode **conceder** acesso).

### Consistência e escrita

15. **DEVE** gravar, junto com o conteúdo protegido e na mesma transação local, o marcador de consistência obtido quando o conteúdo é criado, alterado ou tem a permissão modificada, e enviá-lo em toda verificação desse conteúdo. O marcador só protege contra o que **já está** no armazenamento de relações quando ele é obtido: remoção de acesso ainda em trânsito fica de fora (ver regra 18). Porque: com a remoção gravada antes, é isso que impede o inimigo novo sem exigir consistência total em toda verificação.
16. **DEVE** usar consistência total (ou "pelo menos tão fresco quanto o marcador da escrita") imediatamente após o usuário alterar uma permissão que ele espera ver efetiva (remover um membro, revogar compartilhamento). Porque: leitura-após-escrita falha com cache em instantâneo antigo.
17. **DEVERIA** aceitar frescor moderado (instantâneo "seguro", alguns segundos) nas verificações de leitura comuns que não têm marcador. Porque: é o que permite servir quase todo o tráfego de cache e réplicas locais.
18. **DEVE** tratar a gravação de relações e a gravação do dado de negócio como **escrita dupla** com um sistema de registro único: o dado de negócio (o fato "este documento está nesta pasta", "este usuário é membro") é a fonte da verdade, e as tuplas são derivadas dele por um mecanismo confiável (padrão de caixa de saída ou captura de mudanças, ver [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/)), com reconciliação periódica. A derivação assíncrona serve para concessão e estrutura (`pai`, `autor`). **Remoção de acesso DEVE** estar gravada no serviço de relações antes de responder sucesso a quem a pediu, com a caixa de saída só como repetição; a alternativa é o serviço de relações ser o sistema de registro de pertencimento e compartilhamento. Porque: duas escritas independentes divergem; tupla a menos nega acesso legítimo, tupla a mais concede acesso indevido. Detalhes do padrão geral: [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/).
19. **DEVE**, quando a remoção síncrona falhar e ficar para a caixa de saída, informar que ela está pendente e tratar **revogação** como caminho prioritário (fila própria, alarme de atraso, métrica de "idade da revogação mais antiga pendente") e fazer a criação do recurso falhar fechada. Porque: atraso na concessão incomoda; atraso na revogação é vazamento.
20. **DEVERIA** ordenar a escrita: ao criar, gravar o recurso e depois as relações iniciais (dono, pai) dentro da mesma unidade confiável; ao excluir, remover primeiro as relações de acesso e depois o recurso. Porque: evita janelas de recurso órfão acessível ou de relação apontando para recurso inexistente.
21. **DEVERIA** usar escrita condicional otimista (tupla de trava lida e tocada junto) ou pré-condições ao modificar todas as tuplas de um objeto por ler-modificar-gravar. Porque: duas edições concorrentes de ACL se sobrescrevem sem isso.
22. **DEVERIA** consumir o fluxo de mudanças de tuplas (observar) para índices secundários, auditoria e invalidação de cache, em vez de consultar periodicamente. Porque: preserva ordem e reduz carga.

### Listagem e desempenho

23. **DEVE** distinguir três perguntas e escolher a técnica para cada: "posso?" (verificar), "quem pode?" (expandir/listar sujeitos) e "o que posso ver?" (listar objetos). Porque: a terceira é a mais cara e a mais mal tratada; confundi-las gera varredura de tabela com milhares de verificações.
24. **DEVE** para listas de resultados com filtro de acesso escolher uma estratégia entre: (a) **listar objetos permitidos e filtrar** a consulta de negócio por esse conjunto; (b) **consulta de negócio paginada + verificação em lote** dos candidatos, descartando os negados e buscando mais; (c) **índice de busca com ACL denormalizada** alimentado por expansão e fluxo de mudanças. Porque: cada uma tem custo e frescor diferentes (ver Decisões).
25. **DEVE** impor limites a toda operação de listagem: prazo e número máximo de resultados, e tratar resultado truncado como incompleto, nunca como "lista completa". Porque: listagem reversa varre o grafo e pode ser ilimitada; truncar em silêncio esconde recursos do usuário.
26. **DEVE** limitar a profundidade e a largura da travessia e detectar ciclos. Porque: grupos aninhados e `pai` cíclico causam recursão infinita ou explosão de custo.
27. **DEVERIA** usar verificação em lote (ou paralela quando são poucas) para decorar listas e telas com vários itens. Porque: reduz idas e voltas ao serviço.
28. **DEVERIA** cachear resultados de verificação e leituras intermediárias com o instantâneo na chave, arredondar o instantâneo a uma granularidade grossa (1 a 10 s) para compartilhar cache, deduplicar requisições idênticas simultâneas e antecipar a leitura completa de objetos muito quentes. Porque: a carga de ACL é em rajadas e concentrada em grupos populares e objetos altos na hierarquia.
29. **DEVERIA** denormalizar apenas conjuntos profundos ou muito largos (pertencimento a grupos transitivo) em índice dedicado, atualizado incrementalmente a partir do fluxo de mudanças e combinado com a camada incremental para manter consistência; o armazenamento primário permanece normalizado. Porque: percorrer ponteiros degrada em grupos muito aninhados; a denormalização acelera, mas multiplica atualizações (uma tupla pode gerar dezenas de milhares de eventos de índice).
30. **DEVERIA** isolar desempenho por cliente/consumidor do serviço de autorização (cotas, limites de requisições simultâneas por objeto e por cliente). Porque: um consumidor mal-comportado não deve derrubar a autorização dos demais.
31. **EVITAR** perguntar ao grafo o que é, na verdade, consulta de dados de negócio (ex.: "todos os pedidos do usuário" quando o filtro `usuario_id` basta). Porque: relações são para permissão derivada; propriedade direta e simples pode ser checada com uma coluna.
32. **EVITAR** recursão aplicação-lado sobre o grafo (uma consulta por nível). Porque: gera N consultas; busque a cadeia inteira em uma operação, ou use o serviço de relações.
33. **EVITAR** centralizar no serviço de relações dados que só a aplicação usa para outras finalidades. Porque: força o modelo de dados da aplicação a se moldar ao grafo.

### Operação

34. **DEVE** versionar o esquema e testá-lo com cenários declarativos (sujeito, ação, objeto, esperado), incluindo casos negativos e de revogação. Porque: uma regra de reescrita mudada altera a decisão para todos os objetos de uma vez.
35. **DEVE** ter respostas para "quem tem acesso a este objeto e por quê?" e "o que este sujeito alcança?" para auditoria e atendimento. Porque: ReBAC é opaco sem explicação do caminho; sem ela, ninguém depura acessos.
36. **DEVERIA** registrar em log de auditoria as mudanças de tuplas (quem concedeu, a quem, quando) e as decisões negadas relevantes. Porque: concessão e revogação são os eventos de segurança centrais.
37. **DEVERIA** migrar por fases: escrever tuplas em paralelo (dual-write) e **comparar decisões em modo sombra** com o mecanismo antigo antes de trocar. Porque: divergências aparecem sem afetar usuários.
38. **DEVE** falhar fechado quando o serviço de relações estiver indisponível ou o prazo estourar (negar, com erro distinguível de "sem permissão"). Porque: na ausência de decisão explícita, conceder é pior que negar. Disponibilidade do serviço é requisito de primeira ordem; ver [20](./20-arquitetura-de-decisao-de-autorizacao.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Poucas permissões, fixas, globais (admin/usuário/leitor) | RBAC ([17](./17-controle-de-acesso-baseado-em-papeis.md)) | Avalie ReBAC se houver compartilhamento por objeto |
| Decisão depende de atributos do contexto (horário, rede, valor, status) e não de estrutura | ABAC/políticas ([18](./18-controle-de-acesso-baseado-em-atributos-e-politicas.md)) | ReBAC para a estrutura, condições para o resto |
| Usuários compartilham objetos individuais, pastas, grupos aninhados | ReBAC | RBAC com escopo (papel por recurso) se a estrutura for rasa e fixa |
| Permissão decorre só de "dono do registro" | Coluna de proprietário + verificação local | ReBAC se houver delegação, equipes ou hierarquia |
| Hierarquia de recursos com herança (pasta, projeto, organização) | Relação `pai` + travessia de tupla | Cópia de permissão no filho só se a cópia for inevitável (e assuma o custo de sincronizar) |
| Aplicação exibe lista filtrada por acesso e o conjunto permitido é pequeno | Listar objetos permitidos e filtrar a consulta por eles | Consulta de negócio + verificação em lote paginada |
| Conjunto permitido é enorme e a consulta tem ordenação/filtro pesado | Índice de busca com ACL denormalizada (expansão + fluxo de mudanças) | Verificação em lote sobrescrevendo a página (aceite páginas incompletas) |
| Conteúdo é criado/alterado e depois lido por quem pode ter perdido acesso | Marcador de consistência gravado com o conteúdo; verificar com ele | Consistência total só nos caminhos críticos, aceitando latência |
| O produto tolera atraso de alguns segundos na efetivação | Frescor moderado + consistência total só logo após edição de permissão | Marcadores por conteúdo |
| Revogação precisa ser imediata e universal | Consistência total na verificação dos recursos sensíveis | Cache curto + marcador |
| Grupos muito profundos/largos e latência alta | Índice denormalizado de pertencimento | Travessia direta com cache |
| Um único serviço/banco, poucas relações e escala pequena | Tabela relacional de tuplas + consulta recursiva no mesmo banco, transacional com o dado | Serviço dedicado de relações ao crescer em escala, consumidores ou necessidade de consistência global |
| Vários consumidores (serviços, busca, auditoria) precisam de uma visão única | Serviço central de relações com fluxo de mudanças | Biblioteca local por serviço |

> Nota (posição minoritária): parte da literatura de prática (guias de autorização orientados à aplicação) recomenda **não** centralizar todas as relações em um serviço único, e sim construir a autorização em torno do modelo de dados da aplicação, usando consultas locais para parent-child e propriedade, porque a centralização impõe o modelo de dados e exige escala. A posição dominante em sistemas de grande porte é o serviço central, por consistência entre aplicações e busca com ACL. Adote local primeiro se houver um só consumidor e estrutura rasa.

> Nota (posição minoritária): no artigo de referência, o armazenamento é normalizado e o índice denormalizado é exceção. Implementações abertas oferecem consistência em níveis por requisição com marcador opcional; alguns mantêm a opção de aceitar corridas de relógio no lugar do marcador, ajustando o intervalo de quantização, quando o domínio tolera. Isso desliga a garantia contra o inimigo novo.

## Checklist

**Ao planejar**

- [ ] Listei os substantivos (tipos de objeto) e as ações de cada tipo; as relações são os verbos de ligação.
- [ ] Defini quais relações são armazenadas e quais permissões são computadas, sem tupla que aponte para permissão.
- [ ] Desenhei a hierarquia de recursos (um pai por tipo), a herança (travessia de tupla) e a profundidade máxima aceita.
- [ ] Decidi como grupos se aninham e o limite de profundidade/largura.
- [ ] Defini a fonte da verdade (dado de negócio) e o mecanismo confiável de gravação das tuplas, incluindo reconciliação.
- [ ] Defini, por caminho, o nível de consistência: marcador gravado com o conteúdo, frescor moderado ou total.
- [ ] Defini a estratégia para "o que posso ver?" em cada lista (listar objetos, verificação em lote, índice denormalizado).
- [ ] Defini limites (prazo, máximo de resultados, profundidade) e o que a interface mostra quando truncar.
- [ ] Decidi o que é condição (atributo) e o que é relação.
- [ ] Defini o comportamento em falha (negar) e a métrica de atraso de revogação.

**Ao revisar**

- [ ] A aplicação verifica permissões, não relações.
- [ ] Nenhum recurso tem dois mecanismos concorrentes concedendo a mesma ação (papel global + relação).
- [ ] O marcador de consistência é gravado atomicamente com o conteúdo e enviado nas verificações.
- [ ] Após edição de permissão, a próxima leitura do usuário usa frescor suficiente.
- [ ] Remoção de acesso só responde sucesso depois de gravada no serviço de relações; a pendente tem caminho prioritário e alarme de atraso.
- [ ] Listagens têm prazo/limite e resultado truncado nunca é apresentado como completo.
- [ ] Há detecção de ciclos e teto de profundidade.
- [ ] O esquema está versionado, com testes positivos, negativos e de revogação.
- [ ] Existem consultas "quem tem acesso e por quê" e "o que este sujeito alcança".
- [ ] A reconciliação entre dado de negócio e tuplas está agendada e monitorada.
- [ ] Interseção e exclusão só aparecem com justificativa documentada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tupla para cada filho copiando a permissão do pai | Relação `pai` + travessia de tupla; apague as cópias |
| Mudar a regra de herança exige script que reescreve milhões de tuplas | Mover a lógica para o esquema |
| Aplicação checa `é_editor` em vez de `pode_editar` | Verificar permissões computadas |
| Remover um usuário de um grupo e ele ainda vê conteúdo por alguns minutos | Consistência total após a edição, marcador no conteúdo, invalidação de cache por fluxo de mudanças |
| Documento novo movido para pasta e antigo membro removido ainda o vê | Marcador gravado com a mudança de pai; verificação no mínimo tão fresca quanto ele |
| Tela "meus itens" faz N verificações, uma por linha, em loop | Listar objetos permitidos, verificação em lote ou índice denormalizado |
| Listagem devolve 1.000 itens e a interface acha que é tudo | Tratar limite como incompleto; paginar/aumentar prazo/usar índice |
| Tuplas divergem do banco de negócio (acesso a registros apagados, ou negado a novos) | Sistema de registro único + caixa de saída/captura de mudanças + reconciliação |
| Duas gravações independentes (dado e tupla) sem tratamento de falha parcial | Gravação confiável com repetição idempotente e ordem definida |
| Papel de organização concede direto acesso a todos os recursos e há também papéis por recurso | Um único caminho: papel organizacional como relação no pai |
| Grupo aninhado a 20 níveis e checagem lenta | Teto de profundidade; índice denormalizado de pertencimento |
| Exclusão ("todos exceto bloqueados") usada em várias permissões | Reduzir ao mínimo; entender que atraso na tupla de bloqueio **concede** |
| Usuário final cria relações novas livremente | Esquema fechado, versionado |
| Curinga de "qualquer usuário" em escrita | Restringir curinga a leitura pública |
| Falha do serviço de relações concede acesso por padrão | Falhar fechado |
| Ninguém consegue dizer por que o usuário X acessa Y | Expandir/explicar caminho; auditoria de tuplas |
| ReBAC adotado para três papéis globais | Voltar a RBAC |

## Exemplo agnóstico

Esquema neutro (pseudo-DSL):

```
tipo usuario

tipo grupo
  relação membro: usuario | grupo#membro        # grupos aninhados

tipo pasta
  relação pai:    pasta                          # hierarquia
  relação dono:   usuario
  relação editor: usuario | grupo#membro
  relação leitor: usuario | grupo#membro | usuario:*  # curinga só leitura
  permissão editar = dono + editor + pai.editar
  permissão ler    = leitor + editar + pai.ler

tipo documento
  relação pai:    pasta
  relação autor:  usuario
  relação editor: usuario | grupo#membro
  relação leitor: usuario | grupo#membro
  permissão editar      = autor + editor + pai.editar
  permissão ler         = leitor + editar + pai.ler
  permissão compartilhar = autor + pai.editar
```

Tuplas (estado):

```
grupo:eng#membro@usuario:ana
grupo:plataforma#membro@grupo:eng#membro        # eng é subgrupo de plataforma
pasta:raiz#leitor@grupo:plataforma#membro
pasta:specs#pai@pasta:raiz
documento:d1#pai@pasta:specs
documento:d1#autor@usuario:bia
```

Decisões derivadas: `ana` lê `d1` (ana → eng → plataforma → leitor da raiz → pai de specs → pai de d1). `bia` edita `d1` (autor). `ana` não edita.

Criação de conteúdo com marcador de consistência (pseudocódigo):

```
função salvarConteudo(usuario, doc, novoTexto):
    # verificação "posso alterar?" avaliada no instantâneo mais recente
    r = autorizacao.verificarParaAlteracao(usuario, "editar", doc)
    se !r.permitido: negar
    inicia transação no banco de negócio
        atualiza documentos set texto = novoTexto,
                                marcador = r.marcador
         where id = doc.id
    confirma

função lerConteudo(usuario, doc):
    linha = banco.selecionar(doc.id)                 # traz o marcador gravado
    r = autorizacao.verificar(usuario, "ler", doc,
                              pelo_menos_tão_fresco_quanto = linha.marcador)
    se !r.permitido: negar
    devolver linha.texto
```

Remoção de acesso, com prioridade e ordem:

```
função removerMembro(grupo, usuario):
    transação no banco de negócio:
        delete from membros where grupo = ? and usuario = ?
        evento = insere na caixa_de_saída(tipo="remove_tupla", prioridade="alta",
                                          tupla="grupo:G#membro@usuario:U")
    r = autorizacao.remover_tupla(evento.tupla, prazo=2s)    # síncrona, idempotente, sob a mesma ordem por tupla do entregador
    se r falhou ou esgotou o prazo:
        devolver "remoção pendente"                          # nunca "removido": o acesso ainda pode valer
    marcar evento entregue
    devolver "removido", r.marcador                          # a próxima leitura usa "pelo menos tão fresco quanto"

# Entregador: repete os eventos não entregues, em ordem por tupla, e descarta a remoção
# se já existe evento mais novo da mesma tupla (não apagar uma concessão posterior).
alarme se idade(caixa_de_saída, prioridade="alta") > limite
```

Lista filtrada por acesso (estratégia por tamanho do conjunto):

```
função listarMeusDocumentos(usuario, filtro, página):
    ids = autorizacao.listarObjetos(usuario, "ler", tipo="documento",
                                    prazo=3s, max=1000)
    se ids.truncado:
        # conjunto grande: use índice de busca com ACL denormalizada
        devolver indiceBusca.consultar(filtro, sujeito=usuario, página)
    devolver banco.selecionar(documentos, id in ids.valores, filtro, página)
```

Reconciliação periódica:

```
para cada lote de documentos do banco de negócio:
    divergencias = comparar(derivarTuplas(lote), autorizacao.lerTuplas(filtro do lote))
    esperar(intervalo maior que o atraso normal da caixa de saída)
    persistentes = divergencias que continuam na segunda leitura dos dois lados
    para cada d em persistentes:
        com a linha do fato travada no banco de negócio:       # revalida no momento de aplicar
            se d é adicionar: só se o fato ainda existe e não há remoção pendente da mesma tupla
            se d é remover:   só se o fato não existe
            aplicar(d)
    métrica(divergências)
```

## Referências

**Livros**

- Heather Adkins, Betsy Beyer, Paul Blankinship, Piotr Lewandowski, Ana Oprea, Adam Stubblefield, *Building Secure and Reliable Systems* (Google), cap. 5 "Design for Least Privilege" — https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html — embasa: ACLs e grupos como base da autorização, política externa ao código, trade-off entre expressividade e simplicidade, perguntas "quem acessa isto?" e "o que este usuário acessa?", acesso temporário, auditoria e negação que não vaza detalhes (regras de modelagem, auditoria e explicabilidade). Cobertura indireta: o livro não trata de ReBAC por nome.

**Artigos/papers**

- Ruoming Pang et al., *Zanzibar: Google's Consistent, Global Authorization System*, USENIX ATC 2019 — https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/ (resumo) e texto completo em https://storage.googleapis.com/gweb-research2023-media/pubtools/5068.pdf (aberto; texto extraído localmente) — embasa: tuplas e usersets, reescrita (relação computada, travessia de tupla, união/interseção/exclusão), APIs (read, write, watch, check, expand), inimigo novo (exemplos A e B), marcador de consistência (zookie), instantâneo quantizado, cache distribuído com tabela de travas, hedging, índice Leopard para grupos profundos, isolamento de desempenho, números de produção (leituras ≈ duas ordens de grandeza acima de escritas).
- Philip W. L. Fong, *Relationship-Based Access Control: Protection Model and Policy Language*, CODASPY 2011 — https://dl.acm.org/doi/10.1145/1943513.1943539 — **(não aberto: a página retornou 403; citado por conhecimento consolidado)** — embasa: definição acadêmica de ReBAC como autorização baseada em relações de um grafo social; conteúdo confirmado por outras fontes abertas listadas aqui.

**Blogs**

- Oso, *Authorization Academy — Relationship-Based Access Control (ReBAC)* — https://www.osohq.com/academy/relationship-based-access-control-rebac — embasa: RBAC e ReBAC como subconjuntos de ABAC; padrões de propriedade, pai-filho, grupos e hierarquias; armadilha de misturar papéis e relações no mesmo recurso; recomendação contra deixar usuários definirem relações; custo de recursão e consultas por nível; crítica à centralização total (nota minoritária).
- InfoQ, *Airbnb's Himeji* — https://www.infoq.com/news/2021/05/airbnb-himeji — embasa: serviço central de permissões em tuplas, camadas de orquestração/cache/dados, invalidação de cache por mudança no banco de negócio publicada em mensageria (escrita dupla/captura de mudanças), meta de acerto de cache próxima de 98%, lição de mover verificações da apresentação para a camada de dados.

**Sites/guias de referência**

- OpenFGA, *Getting started with modeling* — https://openfga.dev/docs/modeling/getting-started — embasa: tipos, relações diretas, relações computadas, objeto-para-objeto (hierarquia), grupos e compartilhamento como permissão.
- OpenFGA, *Conditions* — https://openfga.dev/docs/modeling/conditions — embasa: ABAC sobre ReBAC, acesso temporário, contexto na tupla e na requisição, limites de tamanho e custo.
- OpenFGA, *Relationship queries* — https://openfga.dev/docs/interacting/relationship-queries — embasa: distinção entre check, read (sem reescrita), listagem de objetos e de usuários, verificação em lote, limites de prazo e de resultados.
- AuthZed, *Consistency* (SpiceDB) — https://authzed.com/docs/spicedb/concepts/consistency — embasa: níveis de consistência por requisição, token de consistência armazenado junto ao conteúdo, padrões por operação, janela do inimigo novo com mínima latência.
- AuthZed, *Schema language* (SpiceDB) — https://authzed.com/docs/spicedb/concepts/schema — embasa: relações como substantivos e permissões como verbos computados, nenhuma relação referencia permissão, operadores e precedência, seta e custo de interseção, curinga só para leitura, recursão em hierarquias.
- Zanzibar Academy — https://zanzibar.academy/ — embasa: visão geral didática de namespaces, tuplas e checagem (a página aberta não detalha usersets nem marcadores).
