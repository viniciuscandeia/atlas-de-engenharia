---
assunto: identidade-e-acesso
topico: fundamentos-de-identidade-e-acesso
resumo: "Vocabulário e modelo mental de identidade e acesso: identificar, autenticar, autorizar e registrar como etapas distintas, atores, fronteiras de confiança, níveis de garantia e propriedades de um sistema de produção."
quando_ler: "ao iniciar o desenho de qualquer sistema com usuários, serviços ou integradores, antes de escolher mecanismos de login, token ou controle de acesso"
relacionados: [identidade-e-acesso/02-modelagem-de-contas-e-identidades, identidade-e-acesso/03-autenticacao-por-senha, identidade-e-acesso/09-sessoes, identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/16-fundamentos-de-autorizacao, identidade-e-acesso/22-identidade-de-cargas-de-trabalho, identidade-e-acesso/28-antipadroes-e-criterios-de-escolha-em-identidade-e-acesso, seguranca-por-design]
---
# Fundamentos de identidade e acesso

## Conceitos

**Mapa mental.** Identidade e acesso responde a quatro perguntas em sequência, cada uma com mecanismo, dados e falhas próprios:

| Etapa | Pergunta | Resultado |
|---|---|---|
| Identificação (e verificação de identidade, ou *proofing*) | Quem alega ser e que vínculo isso tem com a realidade? | Um identificador, com maior ou menor garantia de corresponder a uma pessoa ou carga de trabalho real |
| Autenticação | Quem apresenta a alegação controla de fato o autenticador ligado a essa identidade? | Uma declaração (asserção) de resultado, com nível de garantia |
| Autorização | Este principal pode executar esta ação neste recurso agora? | Decisão permitir ou negar |
| Prestação de contas (*accountability*) | O que foi feito, por quem, sob qual autoridade? | Trilha de auditoria atribuível |

Autenticação prova controle de um autenticador. Não decide privilégios: a decisão de acesso é separada e pertence a quem protege o recurso. Autorizar é conceder acesso a um principal sobre certa informação ou recurso, tipicamente avaliando atributos do sujeito, do recurso e do contexto.

**Vocabulário mínimo.**

- **Principal**: entidade a que se atribuem ações e permissões (pessoa, serviço, dispositivo, processo).
- **Sujeito**: a parte que a identidade digital representa; em uma requisição, quem age em nome de um principal.
- **Identidade digital**: representação única de um sujeito dentro de um serviço. Não revela necessariamente a pessoa real.
- **Identificador**: valor que nomeia a identidade de forma estável. Identificar não é autenticar: saber o identificador não prova nada.
- **Autenticador**: algo que guarda o segredo ou a chave usada para provar controle (segredo memorizado, chave criptográfica, dispositivo). Resposta de pergunta pessoal e biometria isolada não são segredos confiáveis por si.
- **Credencial**: vínculo emitido e mantido por um provedor entre um autenticador e um identificador, com estado (ativa, suspensa, revogada).
- **Atributo**: fato sobre o sujeito, o recurso ou o contexto (departamento, jurisdição, nível de garantia, horário).
- **Declaração (asserção/claim)**: afirmação assinada por um emissor sobre autenticação ou atributos, consumida por outra parte. Sempre vale tanto quanto a confiança no emissor e a proteção do canal.
- **Requerente (*claimant*)**: quem tenta autenticar. **Verificador**: quem confere o autenticador e produz a declaração.

**Papéis arquiteturais.**

- **Provedor de identidade (IdP/CSP)**: registra, verifica, emite e mantém credenciais e, em federação, emite declarações assinadas.
- **Parte confiante (*relying party*)**: aplicação que depende do resultado de autenticação e toma a decisão final de acesso.
- **Servidor de recursos**: guarda os dados ou operações protegidos e aplica a autorização, seja decidindo sozinho, seja consultando um ponto de decisão.
- **Ponto de decisão (PDP) e ponto de aplicação (PEP)**: decidir e executar são funções separáveis. O PEP precisa estar no caminho de toda requisição (ver [arquitetura de decisão](./20-arquitetura-de-decisao-de-autorizacao.md)).

Em sistemas pequenos IdP, parte confiante e servidor de recursos são o mesmo processo. Os papéis continuam existindo; só não há fronteira de rede entre eles.

**Identidades humanas e não humanas.** Humanos têm ciclo de vida de contratação, mudança de função e desligamento; autenticam com fatores de conhecimento, posse e inerência. Não humanos (serviços, jobs, dispositivos, integradores, agentes automatizados) não têm "usuário" interativo: autenticam com chaves, certificados ou tokens emitidos por plataforma, e costumam superar humanos em número. Tratá-los como segundo escalão é a origem frequente de segredos estáticos com privilégio excessivo. Detalhes em [identidade de cargas de trabalho](./22-identidade-de-cargas-de-trabalho.md) e [chaves de API](./24-chaves-de-api-e-credenciais-de-maquina.md).

**Níveis de garantia.** Três eixos independentes, escolhidos por análise de risco do que o serviço protege:

- **IAL (identidade)**: quão confiável é a ligação entre o identificador e a pessoa real. **Sem verificação de identidade**: atributos só autodeclarados; fica fora da escala. Nível 1: a identidade alegada existe e os atributos centrais, vindos de evidência ou autodeclarados, são validados contra fonte autoritativa ou crível. Nível 2: mais evidência e processo mais rigoroso de validação e de ligação com a pessoa, remoto ou presencial. Nível 3: agente treinado conduz sessão presencial e coleta ao menos uma biometria.
- **AAL (autenticação)**: quão confiável é a prova de controle do autenticador. Nível 1: confiança básica, fator único aceito. Nível 2: alta confiança, dois fatores distintos, criptografia aprovada, opção resistente a phishing oferecida, reautenticação em até 24 horas e inatividade de até 1 hora (ambos recomendados). Nível 3: confiança muito alta, chave privada não exportável em protocolo de chave pública, resistência a phishing obrigatória, dois fatores, reautenticação em até 12 horas (obrigatória) e inatividade de até 15 minutos (recomendada).
- **FAL (federação)**: força da declaração transmitida do IdP à parte confiante. Nível 1: declaração assinada, destinada à parte confiante e protegida contra repetição. Nível 2: além disso, proteção forte contra injeção de declaração, com transação iniciada pela parte confiante e destinatário único. Nível 3: além disso, a parte confiante verifica um autenticador do próprio sujeito, o que protege mesmo com o IdP comprometido. Cifrar a declaração protege dados pessoais em trânsito por terceiros, mas não define o nível.

Autenticador de digitação manual (código digitado) não resiste à impersonação do verificador, pois nada liga a saída à sessão e ao destino legítimos. Níveis maiores elevam o custo do ataque, mas também o atrito e o custo de recuperação; escolha proporcional ao risco, não o máximo possível.

**Fronteiras de confiança.** Fronteira é onde muda quem controla o código, a rede ou os dados: navegador do usuário, borda pública, serviços internos, provedor externo, parceiro. Tudo que cruza uma fronteira é entrada não confiável até ser verificado: identidade alegada, declaração, token, cabeçalhos de identidade, parâmetros de recurso. Identidade que um componente interno recebe de outro por cabeçalho simples só vale se a fronteira for realmente impenetrável; mesmo assim, preferir declaração verificável a confiança implícita na rede.

**Princípios de proteção (de base).** Seis valem diretamente para identidade e acesso:

1. **Mediação completa**: verificar autoridade em cada acesso a cada objeto, inclusive em partida, recuperação e manutenção; resultados em cache de decisões exigem escrutínio. Um acesso sem verificação é um contorno.
2. **Padrões à prova de falha (*fail-safe defaults*)**: base da decisão é permissão explícita; o padrão é negar, de modo que erro tende a bloquear e não a liberar.
3. **Separação de privilégio**: exigir duas condições independentes para ações de alto impacto.
4. **Privilégio mínimo**: cada principal recebe só o necessário para a tarefa (generalização para infraestrutura em [seguranca-por-design](../seguranca-por-design/)).
5. **Economia de mecanismo**: poucos pontos, simples, onde autenticação e autorização acontecem, para serem revisáveis.
6. **Aceitabilidade psicológica**: se a proteção é difícil de usar, usuários a contornam.

**Deputado confuso.** Um componente com autoridade própria que age a pedido de um chamador sem distinguir de quem é a autoridade usada acaba exercendo seus privilégios para o chamador. A origem é a autoridade ambiente (permissões do processo valem para qualquer pedido). A correção estrutural é o componente usar a autoridade do chamador ou uma referência explícita, que designa o recurso e concede o acesso ao mesmo tempo (capacidade), e não suas permissões próprias. Em sistemas web isso aparece como verificação ausente de propriedade do recurso, serviços internos com credencial ampla e propagação deficiente de identidade ([propagação](./23-propagacao-de-identidade-entre-servicos.md)).

**Propriedades de um sistema de identidade de produção.**

- Toda requisição que toca dado protegido é mediada, com negação por padrão.
- Credenciais têm ciclo de vida completo: emissão, rotação, suspensão, revogação, com efeito rápido e mensurável.
- Existe recuperação segura, que não é um atalho mais fraco que a autenticação ([recuperação de conta](./05-recuperacao-de-conta-e-verificacao-de-contato.md)).
- Toda decisão relevante e todo evento de credencial deixam trilha atribuível a um principal e imutável para quem a gera.
- Há separação de papéis administrativos, e acesso privilegiado é restrito e auditado ([acesso privilegiado](./27-acesso-privilegiado-e-governanca-de-acessos.md)).
- Há desligamento determinístico de contas e acessos quando a pessoa ou carga sai ([ciclo de vida](./25-ciclo-de-vida-de-contas.md)).
- Nível de garantia é explícito por recurso e verificável no momento da decisão.
- Falha do provedor de identidade tem comportamento definido, sem abrir acesso (negar) e sem derrubar o que não depende dele.
- Segredos nunca em texto aberto em repositório, log ou resposta; armazenamento de segredo de usuário conforme [senhas](./03-autenticacao-por-senha.md).

Modelagem de ameaças e catálogos de riscos ficam em [seguranca-por-design](../seguranca-por-design/).

## Regras

1. **DEVE** tratar identificação, autenticação, autorização e registro como etapas distintas, com componentes e interfaces separáveis. Porque: misturar faz "estar logado" virar "pode fazer", gerando escalada e brechas de objeto.
2. **DEVE** aplicar mediação completa: toda rota, mensagem, consulta em lote, tarefa em segundo plano e canal administrativo passa pelo mesmo ponto de aplicação. Porque: o caminho esquecido é o explorado.
3. **DEVE** negar por padrão: ausência de regra, falha do ponto de decisão ou erro de avaliação resultam em negação. Porque: erro deve bloquear, não liberar.
4. **DEVE** decidir autorização no servidor de recursos (ou em ponto de decisão consultado por ele), nunca somente no cliente nem somente na borda. Porque: o cliente é controlado pelo atacante e a borda não conhece o dado.
5. **DEVE** autorizar cada acesso a objeto verificando relação entre o principal e o objeto, não apenas o tipo de operação. Porque: sem isso, trocar um identificador na requisição acessa dado alheio.
6. **DEVE** tratar identificador como público e não secreto: conhecer um identificador, e-mail ou número nunca vale prova de identidade. Porque: identificadores vazam, são adivinháveis e reutilizados.
7. **DEVE** definir nível de garantia de identidade e de autenticação por recurso ou operação, a partir de análise de impacto de fraude e erro. Porque: mecanismo desproporcional ao risco é fraco demais ou caro demais.
8. **DEVE** representar cargas de trabalho e integradores como principais de primeira classe, com credenciais próprias, dono responsável e escopo mínimo. Porque: credencial humana compartilhada em máquina apaga a atribuição.
9. **DEVE** validar toda declaração recebida de outra fronteira: emissor, assinatura, público destinatário, validade, e vínculo com o contexto esperado. Porque: declaração aceita sem verificação transfere confiança a quem a forja.
10. **DEVE** registrar decisões de autorização relevantes e eventos de ciclo de vida de credencial com principal, ação, recurso, resultado e horário. Porque: sem registro não há investigação nem prova.
11. **DEVE** definir, para cada fluxo de recuperação, o mesmo nível de garantia da autenticação que ele substitui. Porque: o elo mais fraco define a segurança real.
12. **DEVERIA** propagar a identidade do chamador original entre serviços em vez de usar credencial ampla do serviço intermediário. Porque: evita deputado confuso e preserva atribuição.
13. **DEVERIA** separar emissão de credencial, decisão de acesso e administração em papéis distintos para ações de alto impacto. Porque: nenhum indivíduo isolado deve poder conceder e usar acesso crítico.
14. **DEVERIA** isolar o componente de identidade como serviço ou módulo com contrato estável, mesmo em sistema único. Porque: permite trocar mecanismo ([construir ou adotar](./15-provedor-de-identidade-construir-ou-adotar.md)) sem reescrever regras de negócio.
15. **DEVERIA** usar identificador interno opaco e estável como chave de principal, separado de atributos mutáveis (e-mail, nome de usuário). Porque: atributos mudam; ligar permissões a eles quebra ao renomear ([modelagem](./02-modelagem-de-contas-e-identidades.md)).
16. **EVITAR** autoridade ambiente: um serviço agindo a pedido de terceiros com permissões próprias amplas. Porque: é a causa do deputado confuso.
17. **EVITAR** decidir acesso a partir de dado controlado pelo cliente (papel em campo de formulário, cabeçalho de identidade vindo de fora da fronteira). Porque: o cliente pode forjá-lo.
18. **EVITAR** construir o próprio mecanismo criptográfico ou de protocolo de autenticação quando houver padrão aberto revisado. Porque: o desenho aberto e revisado é o que se confia, não o segredo do mecanismo.
19. **EVITAR** cache de decisão de autorização sem prazo curto e invalidação por mudança de permissão ou revogação. Porque: mediação completa exige que a decisão reflita o estado atual.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O recurso é público e sem dado pessoal ou ação com efeito | Não exigir autenticação; ainda assim limitar abuso | Exigir autenticação conforme o risco |
| Operação de baixo impacto, fraude barata de reverter | Autenticação de nível de garantia baixo (AAL1) | Subir nível proporcional ao impacto |
| Há dado pessoal sensível, dinheiro ou ação irreversível | Fator duplo ou superior (AAL2 ou mais), reautenticação por operação sensível ([elevação](./08-autenticacao-adaptativa-e-reautenticacao.md)) | Autenticação de nível baixo basta |
| Ação de administração, alteração de credenciais ou acesso privilegiado | Nível mais alto disponível, resistente a phishing, com registro e aprovação ([privilegiado](./27-acesso-privilegiado-e-governanca-de-acessos.md)) | Tratar como operação comum |
| Cadastro aberto, sem necessidade de saber quem é a pessoa real | Sem verificação de identidade (fora da escala IAL); atributos autodeclarados tratados como não confirmados | Verificar identidade (IAL1 ou mais) se a lei, o dinheiro ou o risco exigirem |
| Obrigação legal ou risco de fraude exige ligar conta a pessoa real | Verificação de identidade com evidência (IAL2); presencial (IAL3) só quando exigido | Evitar coletar mais evidência que o necessário (minimização de dados) |
| Várias aplicações ou organizações dependem do mesmo cadastro de pessoas | Provedor de identidade central com federação ([federação](./14-autenticacao-federada-e-logon-unico.md)) | Autenticação local no próprio sistema |
| Declaração cruza fronteira para terceiro ou carrega atributos sensíveis | Exigir declaração assinada, destinada só ao receptor e protegida contra injeção (FAL2 ou mais); se levar dado pessoal por intermediário, também cifrada | Declaração assinada básica (FAL1) em ambiente sob controle único |
| Principal é carga de trabalho | Identidade emitida pela plataforma, credencial de vida curta ([cargas](./22-identidade-de-cargas-de-trabalho.md)) | Chave de longa vida só para integrador externo, com rotação ([chaves](./24-chaves-de-api-e-credenciais-de-maquina.md)) |
| Serviço age em nome de usuário | Propagar identidade do usuário e restringir o escopo ([propagação](./23-propagacao-de-identidade-entre-servicos.md)) | Credencial do serviço só para ações do próprio serviço |
| Escolha entre papéis, atributos ou relações | Ver [fundamentos de autorização](./16-fundamentos-de-autorizacao.md) | Papéis simples para permissões grosseiras e estáveis |

> Nota (posição minoritária): parte da literatura de identidade descentralizada defende que a identidade é uma relação e não um registro central, e que o sujeito deve controlar suas credenciais (carteiras e credenciais verificáveis). A posição dominante em sistemas empresariais e de produto continua sendo o provedor de identidade com federação; trate o modelo de carteira como opção a avaliar quando o requisito de controle pelo sujeito for explícito.

> Nota (posição minoritária): o modelo de capacidades (referência que designa e concede ao mesmo tempo) é defendido como solução estrutural do deputado confuso e como mais simples que listas de controle; a prática dominante é lista, papel ou política avaliados por um ponto central, com capacidades usadas em delegação (tokens com escopo) e dentro de plataformas.

## Checklist
**Ao planejar**

- [ ] Listados os principais: humanos, serviços, jobs, dispositivos, integradores e parceiros.
- [ ] Desenhadas as fronteiras de confiança e o que cruza cada uma.
- [ ] Definidos os papéis: provedor de identidade, parte confiante, servidor de recursos, pontos de decisão e aplicação.
- [ ] Definido, por recurso ou operação, o nível de garantia de identidade, de autenticação e de federação, com justificativa de risco.
- [ ] Definido o comportamento de negação por padrão e de falha do provedor de identidade.
- [ ] Definidos os eventos de registro obrigatórios e quem os lê.
- [ ] Definido o ciclo de vida completo (entrada, mudança, saída) para humanos e não humanos.
- [ ] Decidido se identidade é construída ou adotada, com contrato isolado.

**Ao revisar**

- [ ] Toda rota, tarefa em segundo plano, consumidor de mensagens e interface administrativa passa pelo ponto de aplicação.
- [ ] Verificação de objeto (o principal tem relação com este recurso) em todo acesso por identificador.
- [ ] Nenhuma decisão baseada em dado fornecido pelo cliente.
- [ ] Nenhum serviço usa credencial ampla ao agir por usuário.
- [ ] Declarações recebidas validam emissor, assinatura, destinatário e validade.
- [ ] Recuperação de conta não é mais fraca que a autenticação.
- [ ] Contas e credenciais órfãs, compartilhadas ou sem dono foram buscadas.
- [ ] Decisões e eventos de credencial deixam trilha atribuível.
- [ ] Cache de decisão tem prazo e invalidação definidos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Está logado" é a única verificação antes de ler ou alterar dado | Acrescentar autorização por ação e por objeto no servidor |
| Mudar um identificador na URL ou corpo retorna dado de outro usuário | Verificar relação principal-objeto em todo acesso ([fundamentos de autorização](./16-fundamentos-de-autorizacao.md)) |
| Papel ou "é administrador" vem de campo do cliente, cookie não protegido ou cabeçalho externo | Derivar de fonte confiável no servidor |
| Serviço interno com credencial ampla, aceitando qualquer chamador interno | Propagar identidade do chamador, escopo mínimo ([propagação](./23-propagacao-de-identidade-entre-servicos.md)) |
| Segredo estático compartilhado entre vários serviços ou pessoas | Credencial por principal, vida curta ou rotação |
| Rota administrativa ou interface de importação sem a mesma verificação da principal | Mediação única, auditoria de rotas |
| Camada de borda faz autenticação e serviços internos confiam em tudo que chega | Verificar declaração em cada fronteira relevante |
| Identificador de principal é e-mail ou nome de usuário reutilizável | Identificador interno opaco e imutável |
| Fluxo "esqueci a senha" ou suporte humano libera acesso com menos prova que o login | Alinhar garantia ([recuperação](./05-recuperacao-de-conta-e-verificacao-de-contato.md)) |
| Falha do provedor de identidade resulta em acesso liberado ou, ao contrário, derruba o sistema inteiro | Negar por padrão, degradar apenas o que depende dele |
| Nível máximo de autenticação aplicado a tudo, e usuários criam contornos | Níveis por risco, elevação sob demanda ([adaptativa](./08-autenticacao-adaptativa-e-reautenticacao.md)) |
| Contas de ex-funcionários e de serviços desativados continuam válidas | Desprovisionamento determinístico ([ciclo de vida](./25-ciclo-de-vida-de-contas.md)) |
| Sem registro de quem fez o quê; log com credenciais ou tokens completos | Registro estruturado atribuível sem segredos |

## Exemplo agnóstico
Sequência mínima, com cada etapa em seu componente, em pseudocódigo:

```text
# Fronteira 1: borda recebe requisição não confiável
req = receive()
declaracao = extract_credential(req)          # cookie/token/chave: ainda não confiável

# Autenticação (verificador): prova de controle do autenticador
principal = verifier.validate(declaracao)     # confere emissor, assinatura, destinatário, validade
if principal is null:
    audit("authn_fail", req.origin); deny(401)

# Contexto de garantia, produzido na autenticação
ctx = { principal_id: principal.id,           # identificador interno opaco
        aal: principal.assurance_level,
        auth_age: now() - principal.authenticated_at,
        kind: principal.kind }                # human | workload

# Fronteira 2: servidor de recursos (ponto de aplicação)
recurso = repo.load(req.resource_id)          # carregar o objeto antes de decidir
acao    = map_action(req.method, req.route)

# Autorização: decisão separada, nega por padrão
decisao = pdp.decide(subject=ctx, action=acao, resource=recurso)
if decisao != PERMIT:                         # inclui erro ou ausência de regra
    audit("authz_deny", ctx.principal_id, acao, recurso.id); deny(403 ou 404)

# Exigência de garantia por operação sensível
if recurso.sensitivity == HIGH and (ctx.aal < 2 or ctx.auth_age > LIMITE):
    return step_up_challenge()                # reautenticação, ver tópico 08

execute(acao, recurso)
audit("authz_permit", ctx.principal_id, acao, recurso.id)

# Chamada a outro serviço: propaga a identidade, não amplia autoridade
downstream.call(op, on_behalf_of=ctx.principal_id, scope=minimo(acao))
```

Esquema neutro de dados de identidade:

```text
principal(id opaco, kind, estado, criado_em)
identificador(principal_id, tipo, valor, verificado_em)     # e-mail, usuário: mutáveis
credencial(id, principal_id, tipo, estado, criado_em, expira_em)
evento_auditoria(id, quando, principal_id, acao, recurso, resultado, origem)
```

## Referências
**Livros**

- Ross Anderson, *Security Engineering* (3ª ed.), cap. 6 (controle de acesso) e cap. 3 (psicologia e usabilidade) — https://www.cl.cam.ac.uk/~rja14/book.html (página oficial aberta; texto do capítulo não legível: citado por conhecimento consolidado) — embasa: principais, listas de controle versus capacidades, monitor de referência, usabilidade de autenticação; regra confirmada pelo artigo de Saltzer e Schroeder e pelo artigo do deputado confuso.
- Phillip J. Windley, *Learning Digital Identity* (O'Reilly, 2023), caps. sobre autenticação, controle de acesso e identidade federada — (não aberto: citado por conhecimento consolidado; sumário visto apenas em resultado de busca, páginas da editora retornaram 403) — embasa: identidade como relação, distinção entre autenticação e autorização, controle de acesso baseado em papéis e atributos; confirmado pela norma de diretrizes de identidade digital.

**Artigos/papers**

- J. Saltzer e M. Schroeder, *The Protection of Information in Computer Systems* (1975), seção "Basic Principles of Information Protection" — https://web.mit.edu/Saltzer/www/publications/protection/Basic.html (e glossário em https://web.mit.edu/Saltzer/www/publications/protection/) — embasa: os oito princípios, mediação completa, padrões à prova de falha, definições de autenticar e autorizar.
- Norm Hardy, *The Confused Deputy (or why capabilities might have been invented)*, 1988 — https://css.csail.mit.edu/6.5660/2011/readings/confused-deputy.html — embasa: deputado confuso, autoridade ambiente, solução por capacidades.
- NIST, *SP 800-63-4 Digital Identity Guidelines* (agosto de 2025, substitui a 63-3) — https://pages.nist.gov/800-63-4/sp800-63.html — embasa: definições (identidade digital, autenticador, credencial, asserção, parte confiante, CSP, verificador), escalas IAL/AAL/FAL, ausência de verificação de identidade como opção fora da escala, modelo de identidade digital.
- NIST, *SP 800-63B-4 Authentication and Authenticator Management* — https://pages.nist.gov/800-63-4/sp800-63b.html — embasa: requisitos por AAL, prazos de reautenticação e inatividade, opção resistente a phishing no nível 2, chave não exportável no nível 3.
- NIST, *SP 800-63C-4 Federation and Assertions* — https://pages.nist.gov/800-63-4/sp800-63c.html — embasa: requisitos por FAL, proteção contra injeção no nível 2, autenticador verificado pela parte confiante no nível 3, papel da cifra.

**Blogs**

- (nenhum blog aberto com sucesso; a página de Phil Windley consultada retornou 404)

**Sites/guias de referência**

- IDPro, *Body of Knowledge* — https://bok.idpro.org/ — embasa: existência de corpo de conhecimento neutro e revisado por pares para a prática de identidade; definições detalhadas ficam nos artigos individuais, não abertos.
- OWASP, *Application Security Verification Standard* — https://asvs.owasp.org/ — embasa: uso do padrão como métrica, guia de construção e especificação de requisitos de segurança de aplicações; os capítulos de autenticação, sessão e controle de acesso não foram lidos nesta página.
