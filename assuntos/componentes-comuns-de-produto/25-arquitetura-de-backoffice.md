---
assunto: componentes-comuns-de-produto
topico: arquitetura-de-backoffice
resumo: "Como projetar o console interno de operação e suporte como produto governado: ações como comandos de domínio, menor privilégio com acesso temporário, justificativa vinculada a chamado, mascaramento por padrão, registro de toda ação e defesa contra conta interna comprometida."
quando_ler: "ao projetar ou revisar qualquer ferramenta interna que opere sobre dados ou contas de clientes (console de suporte, painel de operação, scripts de correção) ou ao substituir acesso direto ao banco por uma ferramenta governada"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/26-impersonacao-auditada, componentes-comuns-de-produto/27-correcao-manual-de-dados, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha, identidade-e-acesso, seguranca-por-design, ciclo-de-vida-dos-dados, observabilidade-e-operacao, multi-tenancy]
---
# Arquitetura de ferramentas de backoffice e suporte

## Conceitos

**Backoffice** é a superfície interna pela qual pessoas da própria organização (suporte, operações, financeiro, risco, engenharia de plantão) enxergam e alteram o estado de clientes e do sistema. Não é "a aplicação do cliente com mais botões": é um produto distinto, com usuários, ameaças e requisitos próprios.

**Por que existe.** Todo produto real gera casos que o fluxo normal não resolve: reembolso excepcional, conta travada, dado importado errado, cobrança duplicada, pedido de exclusão, investigação de fraude. Sem backoffice projetado, essas necessidades são atendidas por três caminhos informais: pedido a engenheiros, scripts avulsos e consultas diretas ao banco de produção. Os três concentram poder sem governança, sem rastro e sem teste.

**Por que tratar como produto.** O backoffice tem o maior poder do sistema (pode mudar dados de qualquer cliente) e a menor atenção de engenharia. É o alvo preferido de atacantes: comprometer um operador rende mais que comprometer um cliente. Um incidente público de 2020 em uma grande plataforma social mostrou o padrão: engenharia social por telefone levou à captura de credenciais de funcionários, e a partir deles as ferramentas internas de suporte foram usadas para redefinir acesso a contas de alto perfil. Não houve exploração técnica sofisticada; o poder estava nas ferramentas e a barreira estava nas pessoas. Backoffice que tem requisitos, backlog, testes, revisão de segurança e dono responde a esse risco; painel improvisado não.

**Modelo mental.** Três camadas:

1. **Superfície de operação** (UI do console): busca, visão unificada do cliente, linha do tempo, formulários de ação.
2. **Camada de comandos de domínio**: cada ação de suporte é um comando nomeado, validado, autorizado e auditado, executado pelo mesmo núcleo de domínio que a aplicação do cliente usa (mesmas invariantes, mesmos eventos).
3. **Plano de controle de acesso interno**: identidade do operador, papéis mínimos, concessões temporárias, justificativa, aprovação, registro.

**Ação como comando, não como acesso.** A diferença central: em vez de "o operador pode escrever na tabela de pedidos", existe "cancelar pedido (id, motivo)", que verifica estado, aplica regras, emite eventos e grava quem/quando/por quê. Acesso direto ao armazenamento ignora invariantes, não deixa rastro semântico e dá ao operador (ou a quem roubar sua credencial) poder ilimitado e silencioso. Superfícies pequenas e funcionais são mais fáceis de autorizar, limitar por taxa e auditar do que interfaces abertas como shell ou console SQL.

**Ambient authority.** Poder permanente e sempre ligado (conta com privilégio amplo o dia todo) é o oposto do desejado. O alvo é: privilégio mínimo por padrão, elevação sob demanda, com prazo e motivo.

**Fronteiras deste tópico.** Aqui: arquitetura do console e da governança de operação. Fora: modelos de autorização (RBAC, ABAC, ReBAC) em [identidade-e-acesso](../identidade-e-acesso/); auditoria de segurança e detecção em [seguranca-por-design](../seguranca-por-design/); técnica de mascaramento e pseudonimização em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/); runbooks e resposta a incidentes em [observabilidade-e-operacao](../observabilidade-e-operacao/); configuração em runtime e flags em [infraestrutura-e-runtime](../infraestrutura-e-runtime/) e [entrega-continua](../entrega-continua/); administração de tenant em [multi-tenancy](../multi-tenancy/). Impersonação e correção manual têm tópicos próprios: [26-impersonacao-auditada](./26-impersonacao-auditada.md) e [27-correcao-manual-de-dados](./27-correcao-manual-de-dados.md).

### Componentes de um backoffice bem desenhado

| Componente | Função |
|---|---|
| Console separado | Aplicação distinta da do cliente: outro domínio/host, outro deploy, outra autenticação, rede restrita |
| Catálogo de comandos | Lista versionada de ações de suporte, cada uma com validação, permissão exigida, risco e política de aprovação |
| Visão unificada do cliente | Página agregada (perfil, assinatura, pagamentos, pedidos, notificações, arquivos) por leitura de várias fontes |
| Busca de clientes | Localização por identificadores com limites e registro de consulta |
| Linha do tempo | Sequência cronológica de eventos do cliente (de domínio e de suporte) para entender "o que aconteceu" |
| Papéis internos | Poucos papéis, estreitos, ligados à função real |
| Concessão temporária | Elevação com prazo, justificativa e, quando preciso, aprovação |
| Mascaramento | Dados sensíveis ocultos por padrão, revelação explícita e registrada |
| Registro de ações | Evento imutável por ação: quem, o quê, em quem, quando, por quê, resultado |
| Acesso de emergência | Caminho excepcional, raro, monitorado e revisado |

## Regras

1. **DEVE** tratar o backoffice como produto com dono, backlog, requisitos de segurança, testes e revisão de design. Porque: ele concentra o maior poder do sistema e é alvo prioritário de ataque.
2. **DEVE** implantar o console como superfície separada da aplicação do cliente (host, autenticação, política de rede e ciclo de deploy próprios). Porque: separar reduz a superfície exposta e impede que falha do lado do cliente herde poder interno.
3. **DEVE** modelar cada ação de suporte como comando de domínio nomeado, que passa pelas mesmas regras de negócio da aplicação do cliente. Porque: preserva invariantes, gera eventos coerentes e permite autorizar e auditar por ação.
4. **DEVE** proibir acesso direto de pessoas ao banco de produção para operação rotineira. Porque: contorna validações, não deixa rastro semântico e concede poder ilimitado.
5. **DEVE** aplicar menor privilégio: papéis internos estreitos, sem poder permanente além do necessário para a função diária. Porque: limita o dano de erro, abuso e credencial roubada.
6. **DEVE** conceder privilégios elevados de forma temporária (prazo curto, expiração automática), sob demanda. Porque: privilégio permanente é autoridade ambiente; acesso com prazo cria ponto claro de auditoria de quem tinha o quê e quando.
7. **DEVE** exigir justificativa estruturada, vinculada a um identificador verificável de chamado ou caso, para ações que leem dados sensíveis ou alteram estado. Porque: justificativa em texto livre não é verificável nem automatizável; ID de chamado permite checagem cruzada.
8. **DEVE** validar que o chamado referenciado existe, está aberto e diz respeito ao cliente acessado. Porque: justificativa genérica ("preciso de acesso") é sinal de processo quebrado e deve disparar alerta.
9. **DEVE** mascarar dados sensíveis por padrão em listas, buscas, detalhes e exportações; revelar apenas por ação explícita, por campo, com registro. Porque: a maioria dos casos se resolve sem ver o dado completo, e leitura ampla pode causar vazamento em massa.
10. **DEVE** registrar toda ação interna (leitura sensível, comando, concessão, revelação, falha e negação) em registro de acesso append-only com quem, o quê, alvo, quando, por quê e resultado. Porque: sem rastro não há responsabilização, investigação nem detecção de abuso.
11. **DEVE** registrar o parâmetro significativo da ação, não só "executou comando" (ex.: o valor reembolsado, o campo e os valores antes e depois). Porque: log granular permite reconstruir o que mudou.
12. **DEVE** gravar o registro de ações em armazenamento que o próprio operador e o código do console não consigam alterar ou apagar. Porque: log editável por quem é auditado não vale como evidência.
13. **DEVE** autenticar operadores com a mesma identidade corporativa, autenticação forte resistente a phishing e verificação de dispositivo, e não conceder confiança por estar na rede interna. Porque: localização de rede não é credencial; perímetro violado dá acesso total.
14. **DEVE** impor limites de taxa e de volume por operador (consultas, revelações, ações destrutivas por janela). Porque: conta comprometida ou insider mal-intencionado é contida pela vazão, não só pela permissão.
15. **DEVE** exigir aprovação de segunda pessoa (autorização multipartes) para ações de alto impacto, com o aprovador vendo exatamente o que aprova e podendo recusar. Porque: reduz erro, dissuade abuso e eleva o custo de ataque; aprovação sem contexto ou sem poder de recusar é teatro.
16. **DEVE** garantir que o solicitante nunca aprove a própria solicitação, nem por papel acumulado (segregação de funções). Porque: auto-aprovação anula o controle.
17. **DEVE** prover acesso de emergência ("quebra-vidro") separado, raro, restrito, monitorado em tempo real, testado periodicamente e revisado após cada uso. Porque: o sistema precisa ser operável quando o controle normal falha, sem que a exceção vire rotina.
18. **DEVERIA** oferecer visão unificada do cliente e linha do tempo para que o operador resolva o caso dentro do console, sem recorrer a consultas ou scripts. Porque: ferramenta incompleta empurra o operador para atalhos fora do controle.
19. **DEVERIA** mostrar ao operador, na ação, o impacto esperado (pré-visualização, "dry run") e exigir confirmação para ações destrutivas ou irreversíveis. Porque: reduz erro humano em operação de alto risco.
20. **DEVERIA** classificar comandos por risco (leitura, escrita reversível, escrita irreversível, financeira) e vincular a política (justificativa, aprovação, limite) ao nível. Porque: controle proporcional evita atrito desnecessário no comum e rigor no crítico.
21. **DEVERIA** negar sem revelar detalhes de política a quem não tem permissão, oferecendo mensagem genérica; quem é privilegiado pode receber o caminho para solicitar acesso. Porque: detalhes de política ajudam a engenharia reversa por atacante; mas fricção sem caminho de solução incentiva contornos.
22. **DEVERIA** disponibilizar à pessoa que gerencia acesso as consultas "quem pode acessar isto?" e "o que esta pessoa pode acessar?". Porque: política granular sem ferramenta de inspeção vira ininteligível.
23. **DEVERIA** versionar e testar permissões por perfil (cenários automáticos: este papel faz isto, não faz aquilo) antes de alterar políticas. Porque: regressão de permissão é silenciosa.
24. **DEVERIA** revisar periodicamente concessões, papéis e uso real, retirando o que não é usado. Porque: privilégio acumula sem revisão.
25. **EVITAR** console SQL livre, shell interativo ou ferramenta de "executar qualquer coisa" como interface de suporte. Porque: superfície enorme, difícil de limitar e de auditar; gravar a sessão é fraco contra insider determinado.
26. **EVITAR** compartilhar credencial ou conta de serviço entre operadores. Porque: apaga a responsabilização individual.
27. **EVITAR** exibir segredos (senhas, tokens, números completos de cartão ou documentos) em qualquer tela do console, mesmo para papéis privilegiados. Porque: nenhum caso de suporte exige o segredo bruto; o comando "redefinir" substitui a necessidade de ver.
28. **EVITAR** que o console tenha ações de bypass de regra de negócio sem comando específico, auditado e aprovado. Porque: "ajuste manual" genérico vira a porta dos fundos permanente.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Existe ação recorrente de suporte (mais de poucas vezes por mês) | Transformar em comando de domínio no catálogo, com validação e auditoria | Se é caso único raro, tratar pelo fluxo de correção manual governada ([27](./27-correcao-manual-de-dados.md)) |
| Operador precisa de ação fora do seu papel | Concessão temporária com prazo, justificativa com ID de chamado e, se risco alto, aprovação de segundo operador | Se o pedido é frequente, revisar o papel ou criar comando novo |
| Ação é de alto impacto (financeira, irreversível, em massa, em conta privilegiada) | Exigir autorização multipartes com contexto completo | Ação de baixo risco e reversível: justificativa e registro bastam |
| Caso exige ver dado sensível | Revelação por campo, mascarada por padrão, com justificativa e registro | Se o caso se resolve sem o dado (ex.: "últimos 4 dígitos" basta), não revelar |
| Operador precisa agir como o cliente para reproduzir problema | Usar impersonação auditada com escopo, prazo e restrições ([26](./26-impersonacao-auditada.md)) | Se basta ver o que o cliente vê, usar visão somente leitura do console |
| Dado está errado e nenhum comando cobre a correção | Procedimento de correção manual com revisão, execução por ferramenta governada, registro antes/depois ([27](./27-correcao-manual-de-dados.md)) | Se o erro é sistêmico, corrigir a causa no produto, não repetir correção manual |
| Sistema está degradado e o controle normal indisponível | Acesso de emergência, com alerta imediato e revisão obrigatória após uso | Em operação normal, nunca usar emergência para ganho de conveniência |
| Equipe pequena, poucos casos | Começar com console mínimo: busca, visão do cliente, 3 a 5 comandos, registro | Não adiar registro e menor privilégio por "ser pequeno": o risco não escala com o tamanho da equipe |
| Console será exposto na internet pública | Passar por proxy ciente de identidade, com autenticação forte e checagem de dispositivo; nunca depender só de VPN | Rede interna sem autenticação forte por usuário e dispositivo não protege |
| Equipe externa (terceirizada) usa o console | Papéis ainda mais estreitos, escopo por carteira de clientes, mascaramento máximo, sessões com prazo | Mesmo padrão dos internos não basta: o vínculo e o risco diferem |
| Precisa construir ou comprar console | Comprar/adotar quadro de ferramenta interna se houver comandos, papéis, mascaramento e registro suficientes; construir o núcleo de comandos e governança sobre ele | Se a ferramenta adotada acessa o banco diretamente, é a mesma dívida com UI melhor |

> Nota (posição minoritária): parte das equipes pequenas prefere acesso somente leitura a uma réplica do banco, em lugar de um console de comandos, como estágio intermediário. A posição dominante em fontes de engenharia de segurança é que leitura ampla também é risco (vazamento em massa) e que, no mínimo, essa réplica deve ter mascaramento, limite de volume e registro de consultas; o ponto de chegada continua sendo a camada de comandos.

> Nota (posição minoritária): alguns defendem registrar sessões inteiras (gravação de tela ou de terminal) como controle principal. A recomendação dominante é decompor o acesso em ações pequenas e auditáveis; gravação de sessão é complemento, fraco contra insider determinado.

## Checklist

**Ao planejar**

- [ ] O console é aplicação separada da do cliente, com autenticação, host e rede próprios?
- [ ] Existe levantamento dos casos de suporte reais e a lista de comandos de domínio que os cobrem?
- [ ] Cada comando declara: permissão exigida, nível de risco, exigência de justificativa, exigência de aprovação, limite de taxa?
- [ ] Papéis internos são poucos, estreitos e baseados em função real?
- [ ] Há desenho de concessão temporária (prazo máximo, expiração automática, quem aprova)?
- [ ] A justificativa é estruturada (ID de chamado validado) e não texto livre?
- [ ] Quais campos são sensíveis? Quais ficam mascarados por padrão e quais exigem revelação registrada?
- [ ] O registro de ações é imutável, separado e fora do alcance dos operadores?
- [ ] Existe acesso de emergência definido, restrito, testado e com revisão obrigatória?
- [ ] O modelo de ameaça inclui: operador enganado por engenharia social, credencial roubada, operador mal-intencionado, estação comprometida?
- [ ] Há plano para migrar scripts avulsos e acessos diretos ao banco para comandos governados, com data de desligamento do acesso direto?
- [ ] Quem é o dono do produto backoffice e quem prioriza o backlog?

**Ao revisar**

- [ ] Nenhuma pessoa tem acesso permanente de escrita ao banco de produção para operação rotineira?
- [ ] Toda ação do console gera registro com quem, o quê, alvo, quando, por quê e resultado (incluindo valores antes/depois)?
- [ ] Algum operador pode aprovar a própria solicitação?
- [ ] A listagem e a busca expõem dado sensível sem máscara?
- [ ] Há exportação ou "ver tudo" sem limite de volume e sem registro?
- [ ] Concessões temporárias expiram sozinhas? Há concessões antigas esquecidas?
- [ ] Justificativas apontam para chamados reais? Existe alerta para justificativas genéricas ou repetidas?
- [ ] O uso de emergência foi revisado após cada ocorrência? Foi testado nos últimos meses?
- [ ] Autenticação do operador exige fator resistente a phishing e checagem do dispositivo?
- [ ] Existe limite por operador para volume de leituras e ações destrutivas?
- [ ] Os testes automáticos de permissão por papel estão passando?
- [ ] Scripts avulsos e consultas ad hoc ainda circulam? Estão inventariados?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Suporte pede a engenheiros para "rodar uma query" no banco de produção | Criar comando de domínio para o caso recorrente; para o raro, usar correção manual governada |
| Pasta de scripts de correção no repositório de alguém, sem revisão, sem testes, sem registro | Inventariar, promover os recorrentes a comandos, retirar os demais, exigir revisão e registro |
| Painel administrativo gerado automaticamente a partir das tabelas, com edição livre de qualquer coluna | Substituir por comandos com validação; remover edição direta de colunas críticas |
| Console no mesmo aplicativo do cliente, protegido por uma flag "é admin" | Separar a superfície; autenticação e rede próprias; remover o caminho do cliente para funções internas |
| Todos os agentes de suporte têm o mesmo papel amplo "suporte" | Dividir por função e por nível; elevar temporariamente por exceção |
| Poder permanente de revelar dados sensíveis | Mascarar por padrão; revelação por campo, com justificativa e registro |
| Justificativa digitada em texto livre ("cliente pediu") | Exigir ID de chamado válido, ligado ao cliente acessado |
| Registro de ações no mesmo banco que o operador pode alterar | Registro append-only em armazenamento separado, escrita pelo serviço, leitura por quem audita |
| Acesso de emergência usado semanalmente | Tratar como falha do processo normal: criar comando ou concessão temporária que cubra o caso; revisar cada uso |
| Conta compartilhada "admin" usada por várias pessoas | Identidade individual obrigatória; remover contas compartilhadas |
| Aprovações rápidas por hábito, sem contexto, aprovador nunca recusa | Mostrar ao aprovador o que muda e em quem; medir taxa de recusa; auditar aprovações independentemente |
| Acesso ao console só por estar na rede interna ou na VPN | Autenticação por usuário e dispositivo; rede não concede privilégio |
| Console exibe senha, token ou documento completo | Remover; oferecer ação de redefinir ou validar sem exibir |
| Ferramenta de "console SQL" liberada por conveniência | Descontinuar; substituir por consultas pré-definidas e mascaradas, com limite e registro |
| Estação de operador comprometida pode executar ações de alto risco sozinha | Aprovação de ação sensível em segundo dispositivo e por segunda pessoa |
| Ninguém é dono do console; correção de bug do backoffice nunca entra no planejamento | Atribuir dono e orçamento; incluir backoffice no roadmap e na revisão de segurança |
| Privilégios nunca revisados; ex-funcionários ou ex-contratados com acesso residual | Revisão periódica; desligamento automático ao fim do vínculo |

## Exemplo agnóstico

Catálogo de comandos e fluxo de execução, em pseudocódigo neutro.

```
# Definição de comando no catálogo
command RefundPayment:
  permission:   "payments.refund"
  risk:         financial_irreversible
  requires:
    justification: ticket_id           # validado contra o sistema de chamados
    approval:      second_operator     # se valor > limite_por_papel
  limits:
    per_operator_per_day: 20
    max_amount_without_approval: 100.00
  input:  payment_id, amount, reason_code
  effect: calls domain.refund_payment(payment_id, amount, reason_code)

# Execução (camada de comandos)
function execute(operator, command, input, ticket_id, approval_id, idempotency_key):
  h = hash(command.name, input)                             # conteúdo que se aprova é o que se executa
  audited(operator, command.name, input, ticket_id):        # toda negação aqui dentro é registrada
    assert authenticated(operator, strong_factor=true, device_trusted=true)
    assert has_permission(operator, command.permission)     # papel estreito ou concessão ativa
    assert_ticket(ticket_id, target_customer(input))
    if command.requires_approval(input):                    # pedido criado antes, por request_approval
      approval = approvals.get(approval_id)
      assert approval.decision == "granted" and not approval.expired
      assert approval.approver != operator and approval.content_hash == h

  # intenção durável ANTES do efeito; se não gravar, nada executa
  begin transaction
    action = insert_if_absent(action(operator, command, idempotency_key UNIQUE, content_hash=h, status="intended"))
    if already existed:
      deny_and_log if action.content_hash != h
      return action.result if action.status == "done"       # repetição: mesmo resultado
    else:
      reserve_limit(operator, command) or deny_and_log      # contador condicional, mesma transação
      if command.requires_approval(input):
        consume(approval, action.id) or deny_and_log        # uso único
      access_log.append({ action: action.id, phase: "intent", who: operator.id, device: operator.device_id,
                          what: command.name, target: target(input), params: input,
                          why: ticket_id, approved_by: approval?.approver, when: now() })
  commit

  result = command.effect(input, idempotency_key=action.id) # mesmas regras do produto; repetir não refaz
  begin transaction
    action.status = "done"; action.result = result          # recusa do domínio também é resultado
    access_log.append({ action: action.id, phase: "result", before: result.before, after: result.after,
                        result: result.status, when: now() })
  commit
  return result
# varredura: ação "intended" antiga repete o efeito com a mesma chave e grava o resultado, ou alerta

function audited(operator, what, params, ticket_id, checks):  # access_log: só inserção, fora do alcance do operador
  try checks
  on failure(reason): access_log.append(denied_event(operator, what, params, ticket_id, reason)); deny

function assert_ticket(ticket_id, customer_id):             # usado em todo acesso a dado de cliente
  ticket = tickets.get(ticket_id)
  assert ticket exists and ticket.open and ticket.customer == customer_id

# Concessão temporária: pedido e decisão são passos de pessoas diferentes
function request_elevation(requester, role, ticket_id, customer_id, minutes<=60):
  audited: assert_ticket(ticket_id, customer_id)
  return create elevation(role, requester, ticket_id, minutes, status="pending")   # ainda não vale nada

function decide_elevation(approver, elevation_id, decision):
  audited: assert can_approve(approver, elevation.role) and approver != elevation.requester
  update elevation set status=decision, approver, expires_at = now()+minutes where status="pending"
  access_log.append(elevation_event(elevation))
  # só "granted" e dentro do prazo conta em has_permission; expira sozinha

# Visão do cliente (leitura mascarada por padrão)
function customer_view(operator, customer_id, ticket_id):
  audited: assert has_permission(operator, "customer.read"); assert_ticket(ticket_id, customer_id)
  log_read(operator, customer_id, ticket_id)
  return {
    profile:   mask(profile, fields=[document, phone, email]),
    timeline:  merge_sorted(domain_events, support_events, payment_events),
    actions:   commands_available_for(operator)       # só os que ele pode usar
  }

function reveal(operator, customer_id, field, ticket_id):
  audited: assert has_permission(operator, "customer.reveal." + field); assert_ticket(ticket_id, customer_id)
           reserve_limit(operator, "reveal")
  access_log.append(reveal_event(...))                # antes de devolver; se falhar, não revela
  return raw_value(customer_id, field)
```

## Referências

**Livros**

- Adkins, Beyer, Blankinship, Lewandowski, Oprea, Stubblefield, *Building Secure and Reliable Systems*, cap. 5 "Design for Least Privilege" — https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html — embasa: menor privilégio, ausência de autoridade ambiente, APIs pequenas e funcionais em vez de acesso aberto, acesso temporário, proxy, quebra-vidro, auditoria com justificativa estruturada, autorização multipartes, justificativa de negócio, tratamento de negação de acesso, testes de permissão.
- Adkins et al., *Building Secure and Reliable Systems*, cap. 4 "Design Tradeoffs" — https://google.github.io/building-secure-and-reliable-systems/raw/ch04.html — embasa: requisito de definir as circunstâncias exclusivas em que suporte e operação podem acessar dados, risco de insider, importância de monitoramento e registro de auditoria e de revisão de design de segurança.

**Artigos/papers**

- Ward, Beyer, "BeyondCorp: A New Approach to Enterprise Security" — https://research.google/pubs/beyondcorp-a-new-approach-to-enterprise-security/ — embasa: acesso não deve depender de rede interna privilegiada; perímetro violado dá acesso fácil a sistemas internos.

**Blogs**

- TechTarget, "Twitter hackers posed as IT staff, used VPN issues as a lure" (cobertura do relatório do regulador de serviços financeiros de Nova York sobre o incidente de julho de 2020) — https://www.techtarget.com/cybersecurity/news/252490684/Twitter-hackers-posed-as-IT-staff-used-VPN-issues-as-a-lure — embasa: engenharia social por telefone, aprovação de prompts de autenticação multifator por funcionários, primeiro funcionário comprometido sem acesso a ferramentas administrativas, uso dele para descobrir caminho às ferramentas; fundamenta regras de autenticação resistente a phishing, mínimo privilégio e proteção contra o operador como vetor.

**Sites/guias de referência**

- OWASP, Application Security Verification Standard (ASVS) 5.0.0 — https://asvs.owasp.org/ — embasa: uso do ASVS como lista de requisitos de segurança verificáveis para aplicações e serviços web, aplicável ao console interno como qualquer aplicação (página aberta descreve o padrão; requisitos específicos de controle de acesso e registro devem ser consultados no documento completo).

**Fontes sugeridas não abertas (não usadas como base de regra)**

- NIST SP 800-53, controles AC-5 e AC-6 (página consultada não trouxe o texto dos controles); *Site Reliability Engineering* (apenas sumário aberto); Security Engineering (Anderson) (não aberto).
