---
assunto: identidade-e-acesso
topico: organizacoes-grupos-e-administracao-delegada
resumo: "Como modelar organizações, equipes, grupos, associações com papéis por organização, convites, administração delegada com teto de concessão, último administrador, herança hierárquica e compartilhamento por link."
quando_ler: "ao desenhar o modelo de organização/equipe de um sistema B2B, ao implementar convites, ao permitir que administradores concedam papéis a outros ou ao definir o que ocorre quando o único dono sai"
relacionados: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/02-modelagem-de-contas-e-identidades, identidade-e-acesso/05-recuperacao-de-conta-e-verificacao-de-contato, identidade-e-acesso/16-fundamentos-de-autorizacao, identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis, identidade-e-acesso/19-controle-de-acesso-baseado-em-relacoes, identidade-e-acesso/20-arquitetura-de-decisao-de-autorizacao, identidade-e-acesso/25-ciclo-de-vida-de-contas, identidade-e-acesso/26-provisionamento-e-desprovisionamento, identidade-e-acesso/27-acesso-privilegiado-e-governanca-de-acessos, multi-tenancy, componentes-comuns-de-produto]
---
# Organizações, grupos e administração delegada

## Conceitos

**Organização** é a unidade de produto que agrupa pessoas e recursos sob uma mesma gestão (empresa cliente, conta, espaço de trabalho). É o escopo onde papéis são atribuídos e onde alguém tem autoridade administrativa. Se a organização também é a fronteira de isolamento de dados, isso é tratado em [multi-tenancy](../multi-tenancy/); aqui o foco é a camada de **autorização e gestão**: quem pertence, com que papel, quem pode mudar isso.

**Identidade global, associação local.** A pessoa (conta, ver [modelagem de contas](./02-modelagem-de-contas-e-identidades.md)) existe uma vez. Cada vínculo com uma organização é uma **associação** (membership) com ciclo de vida e papéis próprios. Autorização nunca deve depender só do usuário: depende do par (usuário, organização) e, quando há, da equipe e do recurso.

**Estruturas comuns**

- *Organização*: raiz do escopo administrativo.
- *Equipe/grupo*: subconjunto de membros dentro da organização, usado para conceder acesso em lote. Pode ser aninhado (grupo contém grupo).
- *Pasta/projeto/recurso*: nós da hierarquia de recursos que herdam concessões do pai.
- *Convidado/colaborador externo*: principal com acesso restrito a recursos específicos, sem ser membro pleno.

**Papel por escopo.** Um papel só tem sentido ligado a um escopo: "administrador da organização A", "editor do projeto P". O mesmo usuário pode ser dono em uma organização e leitor em outra. Nomes de papel só precisam ser únicos dentro da organização.

**Administração delegada.** Quem administra o sistema não é um superadministrador único: autoridade é repartida por domínios administrativos. O modelo clássico de administração de RBAC com RBAC (Sandhu et al.) formaliza isso com três ideias:

- *papéis administrativos* distintos dos papéis regulares;
- *can-assign(admin, pré-condição, intervalo)*: um administrador só atribui papéis dentro de um **intervalo** da hierarquia, e apenas a usuários que já satisfaçam uma **pré-condição** (ex.: já ser membro do departamento);
- *can-revoke(admin, intervalo)*: revogação também limitada a um intervalo; a revogação direta é "fraca" (não remove papéis herdados por papéis superiores) e a "forte" é uma sequência de revogações fracas, cada uma autorizada.

A lição de projeto é que **a autoridade de conceder é um dado separado da autoridade de usar**, e é limitada. Sem esse limite, delegação vira escalada de privilégio.

**Escalada de privilégio por delegação.** Ocorre quando um principal consegue, direta ou indiretamente, obter ou conceder acesso maior que o seu: concedendo a si mesmo, concedendo a um cúmplice, criando papel com permissões que não tem, editando a hierarquia de papéis, ou sendo convidado por alguém e convidando de volta com mais poder.

**Herança hierárquica.** Concessões feitas em um nó se aplicam aos descendentes. Em modelos aditivos, o acesso efetivo é a **união** das concessões do próprio nó e das herdadas; uma concessão mais baixa não anula uma mais alta (a menos que exista negação explícita, que é um mecanismo à parte e mais difícil de raciocinar).

**Convite.** É uma concessão de acesso pendente, em duas etapas: o administrador expressa a intenção e o convidado decide aceitar. Convite é um **evento de concessão de acesso** e deve ser tratado com o rigor de uma credencial, não de um e-mail comum.

**Compartilhamento por link.** Concessão de acesso a quem possui um segredo (a URL), sem identificar o principal. Conveniente e perigoso: o acesso se propaga por encaminhamento, histórico, logs e referenciadores.

## Regras

### Modelo de associação e papéis

1. **DEVE** modelar associação como entidade própria (usuário, organização, papéis, estado, datas, quem convidou), nunca como coluna do usuário. Porque: um usuário pertence a várias organizações com papéis diferentes e cada vínculo tem ciclo de vida independente.
2. **DEVE** resolver toda checagem de acesso pelo par (usuário, organização) e confirmar que existe associação **ativa** antes de avaliar papéis. Porque: papel sem associação válida é o caminho clássico para acesso cruzado entre organizações.
3. **DEVE** tornar a organização ativa explícita em cada requisição (identificador no caminho, no token com escopo ou no contexto resolvido no servidor) e revalidar a associação no servidor; troca de organização é uma operação que emite novo contexto, não uma mudança de campo no cliente. Porque: contexto vindo do cliente sem validação permite agir em organização alheia.
4. **DEVE** escopar papéis e atribuições por organização (chave: usuário, organização, papel; e recurso quando aplicável). Porque: papel global confunde "administrador do sistema" com "administrador da organização".
5. **DEVE** identificar usuários, associações e recursos por identificadores internos com escopo, nunca por e-mail ou nome como chave de acesso entre organizações. Porque: atributos compartilhados e mutáveis permitem confundir identidades de organizações diferentes.
6. **DEVERIA** invalidar caches de permissão quando a associação ou o papel mudar (ex.: versão de ACL por organização). Porque: revogação que demora a valer é concessão residual.
7. **DEVERIA** permitir papéis padrão da plataforma e, se houver papéis personalizados, exigir que derivem de um modelo existente e limitar sua quantidade. Porque: papéis livres geram explosão e opacidade.
8. **EVITAR** papéis que misturam administração (gerir membros e configurações) com uso (operar dados). Porque: separa quem concede de quem usa e permite menor privilégio.

### Equipes e grupos

9. **DEVE** conceder acesso a grupos em vez de a usuários individuais quando o acesso é por função, e controlar quem administra cada grupo. Porque: o acesso efetivo passa a ser auditável pela associação ao grupo.
10. **DEVE** definir, para grupos aninhados, a regra de herança (o membro do grupo filho herda o que o grupo pai tem? o contrário?) e **detectar ciclos** na gravação. Porque: ciclo causa laço infinito ou acesso indevido na resolução.
11. **DEVERIA** limitar a profundidade de aninhamento e calcular a pertinência transitiva de forma eficiente (fecho materializado ou consulta recursiva com limite). Porque: resolução ilimitada degrada latência de toda decisão.
12. **DEVE** tratar a união como regra de composição padrão: acesso efetivo é a soma das concessões diretas, de grupos e herdadas. Negação explícita só se for requisito, documentada e testada. Porque: com negação, a ordem de avaliação vira fonte de bugs.

### Convites

13. **DEVE** gerar o token de convite com entropia criptográfica alta, **guardar apenas seu hash**, entregá-lo uma única vez e **nunca** devolvê-lo em respostas de API, estado de interface, logs ou painéis de administração. Porque: se o administrador ou um log enxerga o link, o convite deixa de ser controlado só pelo convidado e permite sequestro.
14. **DEVE** vincular o convite a uma organização, a um endereço de destino e a papéis fixados no momento do envio, com validade curta e uso único. Porque: token genérico ou reutilizável vira credencial perdida.
15. **DEVE** exigir que o convidado se autentique e aceite explicitamente; a associação só vira ativa após o aceite. O inviter **não pode** completar o cadastro nem aceitar em nome do convidado. Porque: caso contrário, o administrador cria identidade ligada ao e-mail alheio sem controlar a caixa de entrada.
16. **DEVE** conferir, no aceite, que a identidade autenticada corresponde ao destino do convite (endereço verificado igual, ou domínio verificado e autorizado pela organização). Porque: aceitar com qualquer conta que possua o link permite a qualquer pessoa que o intercepte entrar.
17. **DEVE** tratar convite para e-mail já existente como **vínculo à conta existente** após autenticação dessa conta, sem mesclar contas nem sobrescrever dados do titular. Porque: vinculação silenciosa por e-mail é vetor de tomada de conta e de confusão entre organizações.
18. **DEVE** validar o papel concedido no convite contra o teto do convidante no envio **e** no aceite (o convidante pode ter perdido poder entre os dois momentos). Porque: o convite é uma concessão adiada.
19. **DEVE** permitir revogar convites pendentes, invalidar convites anteriores ao reenviar para o mesmo destino e tornar o aceite idempotente e seguro a corridas (o primeiro vence). Porque: múltiplos tokens vivos ampliam a superfície e geram dúvida sobre qual vale.
20. **DEVERIA** aplicar limites de taxa por convidante e por organização e registrar em auditoria criação, reenvio, aceite, revogação e expiração. Porque: convites podem ser usados para spam e enumeração.
21. **DEVERIA** não revelar, na resposta de criação ou aceite, se um e-mail já tem conta. Porque: enumeração de contas. Ver [proteção dos fluxos](./04-protecao-dos-fluxos-de-autenticacao.md).
22. **DEVE** tratar o aceite do convite como verificação do contato **apenas** quando o token chegou ao canal verificado e foi aceito logo após o envio; fora disso, exigir verificação. Porque: ver [recuperação e verificação de contato](./05-recuperacao-de-conta-e-verificacao-de-contato.md).
23. **EVITAR** senhas iniciais compartilhadas ou geradas pelo administrador e pedidos de entrada aprovados sem checar domínio. Porque: a identidade do convidado passa a ser conhecida por terceiros.

### Pedidos de entrada e domínios

24. **DEVE** exigir aprovação por quem tem autoridade de gestão de membros para pedidos de entrada, e conferir a elegibilidade (ex.: domínio de e-mail verificado e declarado como pertencente à organização). Porque: entrada automática por domínio não verificado deixa qualquer um entrar.
25. **DEVERIA** deixar a organização decidir se aceita entrada automática por domínio, e com que papel mínimo. Porque: o risco é da organização, a política deve ser dela.

### Convidados e colaboradores externos

26. **DEVE** representar o externo como principal com associação do tipo convidado, limitado a recursos concedidos explicitamente, sem acesso a diretório de membros, configuração ou outros recursos. Porque: privilégio mínimo; convidado não é membro de segunda classe com acesso amplo.
27. **DEVERIA** impor validade e revisão periódica de acessos de convidados, e permitir que a organização veja todos os convidados e seus alcances. Porque: acessos externos esquecidos são a forma mais comum de acesso residual.

### Administração delegada

28. **DEVE** garantir o **teto de concessão**: um principal só pode atribuir, modificar ou convidar para papéis cujo conjunto de permissões seja **subconjunto** do que ele próprio possui, no escopo em que atua. Porque: impede que o administrador crie um mais poderoso que ele.
29. **DEVE** verificar o teto no servidor, no momento da escrita, contra o estado atual do concedente, e também ao criar ou editar papéis personalizados (um papel não pode conter permissão que o editor não tem). Porque: o teto aplicado só na interface é contornável e papéis editáveis furam o limite.
30. **DEVE** separar os direitos "conceder", "revogar" e "modificar a hierarquia de papéis", cada um com intervalo próprio de papéis e pré-condições sobre o alvo. Porque: o modelo administrativo clássico mostra que misturar os três cria caminhos indiretos de escalada.
31. **DEVE** impedir que o concedente altere o próprio papel ou convide a si mesmo para um papel maior, e exigir um segundo principal para mudanças nos papéis de maior poder (proprietário). Porque: autoatribuição é o caso mais simples de escalada.
32. **DEVE** garantir que alterar uma relação de hierarquia (tornar um papel júnior de outro, mover um grupo ou pasta) não conceda indiretamente a terceiros poder fora do intervalo do autor, e que papéis referenciados por regras de delegação não possam ser apagados. Porque: a mudança local de um administrador de projeto pode criar relações entre papéis fora do seu domínio.
33. **DEVE** definir se revogar um papel remove também o que o usuário herda por outros papéis ou grupos, e mostrar na interface o acesso **efetivo** restante. Porque: revogação "fraca" que deixa acesso herdado dá falsa sensação de remoção.
34. **DEVE** registrar em auditoria imutável toda concessão, revogação, convite, mudança de papel e alteração de hierarquia com autor, alvo, escopo, antes e depois. Porque: delegação sem trilha impede reconstruir quem tinha acesso quando.
35. **DEVERIA** oferecer papéis administrativos pré-definidos e estreitos (gestor de membros, gestor de cobrança, gestor de segurança) em vez de um papel único "administrador". Porque: delegar com granularidade reduz o impacto de uma conta administrativa comprometida.

### Propriedade e último administrador

36. **DEVE** garantir invariante: toda organização ativa tem **pelo menos um** proprietário/administrador ativo; recomenda-se dois. A invariante é imposta no nível de dados ou numa única operação transacional, nunca só na interface. A única exceção é o desligamento forçado da regra 37. Porque: organização sem administrador não pode ser recuperada pelos próprios meios.
37. **DEVE** aplicar a invariante em **todos** os caminhos que reduzem administradores: remoção, saída voluntária, rebaixamento de papel, exclusão ou desativação da conta, desprovisionamento automático por diretório e fusão de contas. No desligamento por diretório ou por segurança, o acesso da pessoa **DEVE** ser cortado mesmo que ela seja a última: retém-se só o papel, a organização fica marcada "sem administrador ativo" e segue para a regra 40 (ver [26](./26-provisionamento-e-desprovisionamento.md), regra 18). Porque: um único caminho esquecido quebra a garantia.
38. **DEVE** fazer a transferência de propriedade como operação atômica "adicionar sucessor e só então remover/rebaixar o antecessor", com aceite do sucessor, autenticação reforçada de quem transfere e notificação aos demais administradores. Porque: nunca existe instante sem dono, e a ação sensível é confirmada.
39. **DEVE** prever o que acontece quando o passo "adicionar sucessor" falha por razão alheia à propriedade (ex.: limite de assentos do plano): permitir a transferência mesmo no limite, ou oferecer caminho excepcional. Porque: do contrário o dono fica preso, sem poder sair nem transferir.
40. **DEVERIA** definir um procedimento de recuperação sem administrador (verificação de propriedade do domínio ou da cobrança, com prazo de espera e notificação), executado por processo controlado do operador, não por consulta direta ao banco. Porque: o caso real existe (pessoa saiu, conta excluída) e precisa de saída segura. O acesso do operador ao dado do cliente é tratado em [acesso privilegiado e governança](./27-acesso-privilegiado-e-governanca-de-acessos.md).
41. **DEVERIA** ao excluir ou desativar o último dono, bloquear a ação com mensagem clara, ou transferir para o grupo de administradores. Porque: falha silenciosa gera organizações órfãs.

### Herança por hierarquia

42. **DEVE** conceder no menor escopo que atende à necessidade e usar grupos para espalhar concessões em vários nós. Porque: concessão no nó alto se aplica a toda a subárvore.
43. **DEVE** deixar o acesso efetivo consultável em dois sentidos: "o que o principal X pode?" e "quem pode Y?". Porque: sem isso a herança torna a auditoria inviável.
44. **DEVE** definir o que ocorre quando um recurso é movido entre pais (perde herança antiga, ganha a nova) e **autorizar a mudança nos dois lados** (origem e destino). Porque: mover um recurso é uma concessão e uma revogação simultâneas.
45. **EVITAR** hierarquias de recurso profundas e com negação. Porque: ficam inexplicáveis e lentas. Ver [RBAC](./17-controle-de-acesso-baseado-em-papeis.md) e [ReBAC](./19-controle-de-acesso-baseado-em-relacoes.md) para os modelos de herança.

### Compartilhamento por link

46. **DEVE** tratar o link como credencial ao portador: token de alta entropia, escopo mínimo (um recurso, leitura por padrão), validade e revogação, e distinguir "qualquer pessoa com o link" de "pessoas da organização com o link" e de "pessoas específicas". Porque: quem tem o segredo tem o acesso.
47. **DEVE** permitir que a organização desative ou restrinja o compartilhamento público por política administrativa, e listar e revogar todos os links existentes. Porque: o risco de vazamento é da organização, não só do autor do link.
48. **DEVE** impedir que o link conceda mais do que o criador possui, e impedir que o link herde acesso a recursos filhos sem ser dito. Porque: é delegação sem identificação; o teto vale igualmente.
49. **DEVERIA** manter o token fora de referenciadores (política de referência estrita), de logs e de índices de busca, e exigir autenticação para ações de escrita. Porque: a URL vaza por canais laterais.
50. **EVITAR** links permanentes e sem expiração para dados sensíveis. Porque: acesso residual indefinido.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Um usuário precisa estar em várias organizações | Associação com papéis por (usuário, organização); troca de contexto explícita emite novo contexto no servidor | Se só pode haver uma organização por conta, ainda assim use a tabela de associação: custa pouco e evita migração futura |
| Papéis variam muito entre clientes | Papéis-modelo da plataforma + papéis personalizados derivados, com limite e teto de concessão | Papéis fixos pré-definidos |
| Acesso é por função e muda com frequência | Conceder a grupos; sincronizar pertinência do diretório corporativo (a fonte de verdade da pertinência, não das permissões) | Concessão direta a usuários, só para exceções |
| Grupos aninhados | Limitar profundidade, detectar ciclo, materializar fecho transitivo se a leitura dominar | Grupos planos |
| Permissões dependem de relação entre recursos (pasta, projeto) | Herança por hierarquia, com modelo de relações ([ReBAC](./19-controle-de-acesso-baseado-em-relacoes.md)) | Papel por organização é suficiente |
| Administrador delegado precisa conceder papéis | Teto de concessão (subconjunto das próprias permissões) mais intervalo de papéis e pré-condição sobre o alvo | Não delegar: só proprietário concede |
| Papéis personalizados editáveis pelo cliente | Editor só inclui permissões que possui; papéis referenciados por regras não podem ser apagados | Papéis fixos |
| Convidar usuário com conta existente | Vincular após a conta autenticar e aceitar; nunca mesclar | Criar conta nova com convite de cadastro |
| Convidar destino fora do domínio da organização | Exigir correspondência exata do endereço verificado | Permitir qualquer endereço do domínio verificado quando a organização declarou o domínio |
| Último administrador sai | Saída voluntária ou rebaixamento: bloquear e exigir transferência atômica a sucessor. Desligamento por diretório ou segurança: cortar o acesso e marcar a organização | Recuperação excepcional com verificação de propriedade e espera |
| Compartilhamento por link é requisito | Token de alta entropia, escopo e validade mínimos, política administrativa para desligar | Compartilhar só com identidades nomeadas |
| Colaborador externo precisa de acesso | Associação do tipo convidado, restrita a recursos concedidos, com validade | Papel de membro com recursos limitados (evitar) |

> Nota (posição minoritária): parte das plataformas permite que **qualquer administrador** convide e conceda qualquer papel, inclusive o de dono, apostando em confiança na organização. A posição dominante em modelos formais e em guias de autorização é o teto de concessão e a separação de direitos; a permissiva só é aceitável quando a organização é pequena e o papel de dono exige confirmação extra.

> Nota (posição minoritária): a pertinência a papéis por **herança com negação** é oferecida por alguns sistemas de nuvem, mas a recomendação dominante para sistemas novos é composição aditiva sem negação, com negação isolada em camada própria de proteção.

## Checklist

**Ao planejar**

- [ ] A associação é entidade própria (usuário, organização, papéis, estado, convidante, datas)?
- [ ] Todo papel está ligado a um escopo (organização, equipe ou recurso)?
- [ ] O contexto da organização ativa é validado no servidor em cada requisição?
- [ ] Está definido o teto de concessão e quem pode convidar, atribuir, revogar e editar papéis?
- [ ] Está definida a regra de herança (união, profundidade máxima, ciclos, mover recursos)?
- [ ] O fluxo de convite define token, hash, validade, destino, papel fixo, aceite explícito e revogação?
- [ ] Está definida a invariante de pelo menos um proprietário e todos os caminhos que a tocam?
- [ ] Está definida a política de convidados externos e a de links compartilháveis?
- [ ] Há trilha de auditoria para toda mudança de acesso?

**Ao revisar**

- [ ] O convidante consegue ver ou usar o link de convite? (não deve)
- [ ] O aceite confere que a identidade autenticada corresponde ao destino?
- [ ] Dá para um administrador conceder papel com permissão que ele não tem, criar papel assim ou convidar a si mesmo?
- [ ] Editar a hierarquia (de papéis, grupos ou pastas) pode ampliar acesso fora do intervalo do autor?
- [ ] Todo caminho que remove administrador (saída, rebaixamento, exclusão de conta, diretório) respeita a invariante?
- [ ] A revogação mostra o acesso efetivo restante (herdado)?
- [ ] Existe teste de acesso cruzado entre organizações para cada recurso?
- [ ] Convites e links expiram e a organização consegue listar e revogar todos?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabela de usuário com coluna `organizacao_id` e `papel` | Tabela de associação com papéis por organização |
| Autorização feita só com o papel, sem checar associação ativa | Resolver associação primeiro, depois papéis |
| Identificador de organização aceito do corpo da requisição sem validação | Derivar do contexto autenticado e validar associação |
| Resolução de acesso por e-mail entre organizações | Chave interna escopada (usuário, organização, associação) |
| Link de convite aparece na resposta da API ou no painel do administrador | Entregar só ao destinatário; armazenar apenas o hash |
| Convite aceito por qualquer conta que tenha o link | Conferir destino e verificação de e-mail no aceite |
| Convidante pode concluir o cadastro do convidado | Aceite só pelo convidado autenticado |
| Convite com papel decidido apenas no aceite | Papel fixado no envio; revalidar teto no aceite |
| Administrador cria papel personalizado com permissões que não tem | Editor só inclui permissões próprias |
| "Administrador" único e todo-poderoso para convidar, editar e cobrar | Papéis administrativos estreitos, com intervalo de papéis |
| Interface esconde o botão, API aceita a chamada | Teto verificado no servidor no momento da escrita |
| Organização sem administrador depois que o dono excluiu a conta | Invariante de mínimo de proprietários em todos os caminhos |
| Dono preso porque a transferência falha por limite de plano | Caminho de transferência tolerante ou exceção controlada |
| Revogação de papel deixa o usuário com acesso herdado e a tela mostra "removido" | Mostrar acesso efetivo e oferecer revogação forte |
| Grupos aninhados sem detecção de ciclo | Validar na escrita; limitar profundidade |
| Link público permanente para dado sensível, sem lista central | Validade, revogação, política administrativa e inventário |
| Entrada automática por domínio sem verificar o domínio | Verificar a propriedade do domínio e fazer a organização optar |

## Exemplo agnóstico

Esquema neutro:

```
usuario(id, ...)
organizacao(id, nome, ...)
associacao(id, usuario_id, organizacao_id, estado, convidada_por, criada_em,
           UNIQUE(usuario_id, organizacao_id))
papel(id, organizacao_id NULL, nome, UNIQUE(organizacao_id, nome))  -- NULL = papel-modelo da plataforma
papel_permissao(papel_id, permissao)
atribuicao(associacao_id, papel_id, escopo_tipo, escopo_id, concedida_por)
grupo(id, organizacao_id, pai_id NULL)
grupo_membro(grupo_id, associacao_id)
convite(id, organizacao_id, destino_normalizado, papel_id, criado_por,
        token_hash, expira_em, estado)   -- estado: pendente|aceito|revogado|expirado
```

Teto de concessão e invariante de último administrador:

```
function concederPapel(ator, alvoAssociacao, papelAlvo, escopo):
  require associacaoAtiva(ator, escopo.organizacao)
  require ator.associacao != alvoAssociacao                -- sem autoatribuição
  require podeConceder(ator, papelAlvo, escopo)            -- can-assign: intervalo de papéis
  require preCondicaoAtendida(alvoAssociacao, papelAlvo)   -- ex.: já é membro do departamento
  require permissoes(papelAlvo) ⊆ permissoesEfetivas(ator, escopo)   -- teto de concessão
  transacao:
    gravar atribuicao(...)
    auditar(ator, alvoAssociacao, papelAlvo, escopo, antes, depois)

function removerAdministrador(ator, associacaoAlvo):
  transacao:
    bloquear linha da organizacao
    if associacaoAlvo é administrador and contarAdministradoresAtivos(org) <= 1:
      rejeitar("transfira a propriedade antes")
    aplicar a remoção
    auditar(...)

function aceitarConvite(sessao, tokenRecebido):
  c = buscar convite por hash(tokenRecebido)
  require c.estado == pendente and agora < c.expira_em
  require sessao.autenticada
  require sessao.emailVerificado and normalizar(sessao.email) == c.destino_normalizado
  require sessao.usuario != c.criado_por                  -- convidante não aceita por outro
  require podeConceder(c.criado_por_atual, c.papel_id, org)   -- revalida o teto no aceite
  transacao:
    c.estado = aceito       -- condição "estado = pendente" evita corrida
    criar associacao ativa e atribuicao do papel fixado no convite
    auditar(...)
```

## Referências

**Livros**

- Yvonne Wilson, Abhishek Hingnikar, *Solving Identity Management in Modern Applications*, capítulos de autorização e de provisionamento de contas — https://www.google.com/books/feeds/volumes?q=isbn:9781484250952 (aberta apenas a descrição bibliográfica; texto do livro não aberto: citado por conhecimento consolidado, capítulos sobre autorização e ciclo de vida de contas) — embasa: contexto geral de gestão de contas e autorização em aplicações; as regras específicas deste tópico estão confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- R. Sandhu, V. Bhamidipati, Q. Munawer, *The ARBAC97 Model for Role-Based Administration of Roles* — https://profsandhu.com/confrnc/rbac/arbac97.pdf — embasa: papéis administrativos, can-assign/can-revoke com pré-condição e intervalo de papéis, revogação fraca e forte, restrições na modificação de hierarquia (integridade de intervalo, papéis referenciados não removíveis), grupos como unidade atribuível.

**Blogs**

- Packetlabs, *Tenant Invitations and the Hidden Risk of Cross-Tenant Identity Confusion* — https://www.packetlabs.net/md/posts/risk-of-cross-tenant-identity-confusion.md — embasa: convidante não pode completar o cadastro, link só para o convidado, aceite explícito, chaves com escopo de organização em vez de e-mail.
- Oso, *Introducing Built-in Roles* — https://osohq.com/post/introducing-builtin-roles — embasa: papéis por organização, equipe e recurso, ordem entre papéis, herança do pai aos filhos, união entre papel direto e de equipe, usuários em várias organizações com papéis distintos.
- WorkOS, *How to design multi-tenant RBAC for SaaS* — https://workos.com/blog/how-to-design-multi-tenant-rbac-saas — embasa: papéis por organização, associação checada antes dos papéis, invalidação de cache por organização, diretório como fonte de verdade da pertinência e não de permissões, trilha de auditoria; observação de que o último administrador não é coberto e deve ser regra explícita.

**Sites/guias de referência**

- WorkOS, *Invitations* (documentação de gestão de usuários) — https://workos.com/docs/user-management/invitations/introduction — embasa: convite com e-mail e organização, duas etapas, usuário existente versus novo, correspondência exata para domínios de consumo, aceite como verificação de e-mail, revogação só de convites pendentes.
- OWASP, *Authorization Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — embasa: privilégio mínimo, negação por padrão, checagem em toda requisição no servidor, escalada horizontal e vertical, administradores também precisam de autorização, registro de falhas.
- Google Cloud, *Resource hierarchy for access control* — https://docs.cloud.google.com/iam/docs/resource-hierarchy-access-control — embasa: herança de concessões pelo pai, união aditiva, conceder no menor escopo, conceder a grupos, manter pelo menos dois proprietários, auditar alterações de política.
