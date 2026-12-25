---
assunto: identidade-e-acesso
topico: antipadroes-e-criterios-de-escolha-em-identidade-e-acesso
resumo: "Síntese para decisão: antipadrões recorrentes de identidade e acesso, perguntas que decidem entre as alternativas de cada tema, ordem de evolução do produto e lista de prontidão para produção."
quando_ler: "ao desenhar ou revisar a identidade de um produto, ao escolher entre sessão e token, entre RBAC, ABAC e ReBAC, ou entre construir e adotar, e antes de liberar para produção"
relacionados: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/06-autenticacao-multifator, identidade-e-acesso/09-sessoes, identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/15-provedor-de-identidade-construir-ou-adotar, identidade-e-acesso/16-fundamentos-de-autorizacao, identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis, identidade-e-acesso/18-controle-de-acesso-baseado-em-atributos-e-politicas, identidade-e-acesso/19-controle-de-acesso-baseado-em-relacoes, identidade-e-acesso/20-arquitetura-de-decisao-de-autorizacao, identidade-e-acesso/22-identidade-de-cargas-de-trabalho, identidade-e-acesso/23-propagacao-de-identidade-entre-servicos]
---
# Antipadrões e critérios de escolha em identidade e acesso

## Conceitos

Este tópico é uma síntese transversal. Não ensina nenhum mecanismo em detalhe: cada mecanismo tem tópico próprio e é linkado aqui. O objetivo é três coisas: reconhecer erros de desenho que se repetem, decidir entre alternativas com poucas perguntas e saber em que ordem construir.

Quatro ideias organizam o assunto.

- **Autenticação responde "quem é"; autorização responde "o que pode".** A maior parte dos incidentes graves vem de confundir as duas, ou de resolver só uma. Ver [fundamentos](./01-fundamentos-de-identidade-e-acesso.md) e [fundamentos de autorização](./16-fundamentos-de-autorizacao.md).
- **Toda credencial é um segredo ao portador até prova em contrário.** Quem a possui age como o dono. Por isso, o desenho se resume a três atributos: quanto tempo vale, o que ela permite e como se desfaz o dano quando vaza.
- **O elo mais fraco define o nível real.** Um login forte com recuperação fraca, ou uma borda rígida com serviços internos abertos, vale o nível do caminho mais fraco, porque o atacante escolhe esse caminho.
- **Identidade é problema de produto de longa duração.** Decisões baratas no início (papéis no código, conta compartilhada, protocolo próprio) viram migrações caras quando chegam clientes corporativos, auditoria ou escala.

Os antipadrões abaixo seguem a mesma lógica: um atalho local que remove um controle global.

Mapa de decisões deste tópico:

| Tema | Pergunta central | Onde detalhar |
|---|---|---|
| Sessão ou token | Quem consome a credencial e quão rápido ela precisa ser revogada? | [sessões](./09-sessoes.md), [tokens](./10-tokens-de-acesso.md), [renovação e revogação](./11-renovacao-e-revogacao-de-credenciais.md) |
| Modelo de autorização | A decisão depende só de papel, de atributos ou de relação com o recurso? | [RBAC](./17-controle-de-acesso-baseado-em-papeis.md), [ABAC](./18-controle-de-acesso-baseado-em-atributos-e-politicas.md), [ReBAC](./19-controle-de-acesso-baseado-em-relacoes.md) |
| Construir ou adotar | Identidade é diferencial do produto? | [provedor de identidade](./15-provedor-de-identidade-construir-ou-adotar.md) |
| Segundo fator | Qual fator resiste a phishing e como se recupera? | [MFA](./06-autenticacao-multifator.md), [passkeys](./07-passkeys-e-autenticacao-sem-senha.md) |
| Identidade entre serviços | Quem chama e em nome de quem? | [cargas de trabalho](./22-identidade-de-cargas-de-trabalho.md), [propagação](./23-propagacao-de-identidade-entre-servicos.md) |

Riscos gerais de segurança de aplicações (lista exaustiva de ameaças) ficam em [segurança por design](../seguranca-por-design/). Antipadrões de isolamento entre inquilinos ficam em [multi-tenancy](../multi-tenancy/).

## Regras

1. **DEVE** usar protocolos e formatos padronizados e implementações maduras para autenticação, federação e tokens, e nunca inventar protocolo próprio. Porque: criptografia e protocolos de autenticação falham por detalhes que só décadas de revisão pública encontram.
2. **DEVE** tratar sessão do usuário e token como mecanismos distintos, escolhidos por quem os consome. Porque: token autocontido usado como sessão herda a falta de revogação sem ganhar nada, quando o único consumidor é o servidor que o emitiu.
3. **DEVE** garantir que todo token autocontido tenha validade curta, emissor, audiência e finalidade validados e algoritmo fixado pelo verificador. Porque: sem isso, um token emitido para um destinatário ou uso é aceito em outro, e algoritmos escolhidos pelo token permitem forjá-lo.
4. **DEVE** ter caminho de revogação para toda credencial que dá acesso a dados do usuário (sessão, token de renovação, chave de API), com efeito em tempo conhecido. Porque: vazamento é questão de quando, e sem revogação o único remédio é trocar chaves de assinatura para todos.
5. **DEVE** aplicar autorização no servidor que detém o recurso, em toda requisição, com negação por padrão. Porque: verificação só no cliente ou só na borda é contornável por chamada direta, rota esquecida ou serviço interno.
6. **DEVE** manter regras de objeto (esta pessoa pode ver este registro) dentro do serviço dono do dado, e deixar na borda apenas filtros grosseiros. Porque: a borda não conhece o contexto de negócio, e a falha mais comum em APIs é a falta dessa verificação por objeto.
7. **DEVE** tornar a recuperação de conta tão forte quanto o login mais forte que a conta usa, e não permitir que um fator fraco emita um fator forte. Porque: o atacante ignora a porta forte e usa a recuperação.
8. **DEVE** autenticar cada serviço chamador e autorizar cada chamada interna, mesmo dentro da rede privada. Porque: o perímetro cai por um único serviço comprometido, e a rede interna deixa de ser prova de identidade.
9. **DEVE** usar uma identidade por pessoa e uma identidade por carga de trabalho, nunca conta compartilhada. Porque: sem identidade individual não há trilha de auditoria, desligamento seletivo nem revogação sem interromper todos.
10. **DEVE** aplicar o segundo fator, quando exigido (ver Decisões), em todos os canais de acesso: login, ações sensíveis, APIs e clientes móveis; e desativar caminhos legados que o contornam. Porque: o segundo fator só vale o canal menos protegido.
11. **DEVE** expressar permissões como dados (papéis, políticas, relações) alterados sem nova versão do código. Porque: papéis codificados em condicionais espalham a regra, impedem auditoria e travam a evolução para requisitos corporativos.
12. **DEVERIA** preferir fatores resistentes a phishing quando o risco ou a regulação justifica, e tratar códigos por SMS ou voz como fallback de risco aceito explicitamente. Porque: códigos digitados podem ser retransmitidos por um proxy, e o canal telefônico sofre troca de chip e redirecionamento.
13. **DEVERIA** adotar um provedor de identidade existente, salvo se identidade for o diferencial do produto ou houver restrição de soberania ou custo comprovada. Porque: o custo recorrente está em manutenção, abuso e conformidade, não na primeira versão.
14. **DEVERIA** centralizar a decisão de autorização em um ponto de decisão com interface única, mantendo a aplicação distribuída nos pontos de aplicação. Porque: regras espalhadas divergem, e uma mudança de política passa a exigir caça por todo o código.
15. **DEVERIA** evoluir identidade na ordem da seção Decisões (roteiro), antecipando só o que o próximo marco do produto exige. Porque: construir recursos corporativos cedo demais é custo sem cliente, e adiar a separação de conta e credencial ou a associação conta–organização cobra o preço mais alto.
16. **EVITAR** armazenar credenciais de longa duração em local acessível a código de página ou a qualquer processo do dispositivo sem proteção. Porque: uma única falha de injeção de script ou de leitura de disco entrega a conta por meses.
17. **EVITAR** que o mesmo segredo sirva a vários ambientes, serviços ou finalidades. Porque: o vazamento em um ambiente fraco compromete o forte.
18. **EVITAR** depender de rótulos de interface (botão oculto, rota não listada) como controle de acesso. Porque: o usuário controla o cliente.

## Decisões

### Sessão ou token

| Se | Faça | Senão |
|---|---|---|
| O consumidor é um navegador falando com o próprio backend do produto, no mesmo site | Sessão com identificador opaco no servidor, transportado por cookie restrito ao site e protegido contra falsificação de requisição | Considere token de acesso |
| É preciso revogar acesso em segundos (desligamento, comprometimento) | Sessão no servidor, ou token curto com verificação online da revogação | Token autocontido curto, de poucos minutos, aceitando janela de exposição |
| A credencial atravessa serviços ou organizações diferentes do emissor, ou é entregue a terceiros | Token com audiência e escopo restritos, emitido por servidor de autorização ([autorização delegada](./13-autorizacao-delegada.md)) | Sessão opaca |
| Cliente móvel ou nativo sem cookie confiável | Token curto com renovação rotacionada e armazenamento em cofre do sistema ([por tipo de cliente](./12-autenticacao-por-tipo-de-cliente.md)) | Sessão por cookie |
| Serviço verifica milhares de chamadas por segundo e não pode consultar o emissor | Token autocontido assinado, com validade curta e lista de revogação distribuída só para o que for crítico | Sessão com cache local de curta duração |
| Mesmo assim o token é carregado pelo navegador | Evite guardar em armazenamento acessível por script; use cookie restrito ou intermediário no servidor que guarda o token | Aceitar o risco de script apenas com política de conteúdo rígida |

> Nota (posição minoritária): parte da comunidade aceita token autocontido como sessão de navegador desde que de vida curta e com renovação. A posição dominante em guias de segurança é preferir identificador opaco com estado no servidor para esse caso, porque o estado resolve revogação, logout e rotação sem artefatos extras.

### Modelo de autorização

| Se | Faça | Senão |
|---|---|---|
| Há poucos perfis estáveis (admin, editor, leitor) e a decisão depende só do perfil | RBAC | Avalie ABAC ou ReBAC |
| Papéis começam a multiplicar por contexto (região, valor, horário, classificação) | ABAC com políticas como código sobre atributos, mantendo papéis como um dos atributos | Continue com RBAC limitado |
| A permissão depende da relação com o objeto (dono, membro do projeto, pasta pai, compartilhado com) | ReBAC com grafo de relações, mantido por serviço de decisão | ABAC com atributos de propriedade |
| Dados de autorização vêm de vários serviços e o custo de reunir contexto é alto | Ponto de decisão central com réplica local dos dados de relação ([arquitetura de decisão](./20-arquitetura-de-decisao-de-autorizacao.md)) | Cada serviço decide com dados locais |
| Há conformidade exigindo trilha de "quem pôde o quê, quando" | Decisões e políticas versionadas, com log de cada decisão | Apenas log de acesso |
| O produto é pequeno e a lista de permissões cabe em uma tabela | RBAC simples, bem encapsulado atrás de uma função única de decisão | Evite motor externo antes de precisar |

Regra de bolso: comece com RBAC encapsulado; adicione atributos quando papéis passarem de algumas dezenas ou ganharem sufixos de contexto; adicione relações quando surgirem compartilhamento por objeto e hierarquia de recursos. Os modelos se combinam: papéis podem ser relações, e relações podem alimentar atributos.

> Nota (posição minoritária): alguns guias recomendam ABAC ou ReBAC em vez de RBAC desde o início. A posição prática dominante em produtos pequenos é RBAC encapsulado, porque a complexidade de políticas e de grafo só se paga quando a necessidade aparece, desde que a interface de decisão já esteja isolada.

### Construir ou adotar

| Se | Faça | Senão |
|---|---|---|
| Identidade não é diferencial e há equipe pequena | Adotar provedor de identidade gerenciado | Hospedar solução aberta |
| Há exigência de residência de dados, isolamento total ou personalização que o gerenciado não cobre | Hospedar solução aberta madura, com equipe operando | Construir apenas a camada de produto sobre protocolo padrão |
| Clientes corporativos pedem logon único e provisionamento automático | Provedor com federação e provisionamento prontos ([federação](./14-autenticacao-federada-e-logon-unico.md), [provisionamento](./26-provisionamento-e-desprovisionamento.md)) | Construir só se o catálogo de integrações for o produto |
| Já existe base de usuários em sistema próprio | Importar os hashes em lote quando exportáveis e atualizar o formato no login ([provedor](./15-provedor-de-identidade-construir-ou-adotar.md)) | Migração gradual no login só para o que não pode ser exportado, com prazo para desligar o legado |
| Contas e modelo de acesso do domínio são complexos | Adotar a autenticação, e manter a modelagem de organização e autorização como parte do produto | Adotar também a autorização, se simples |

Construir por conta própria só se justifica com requisito que o mercado não cobre e com equipe dedicada para abuso, atualização criptográfica e conformidade. Mesmo adotando, o produto continua dono do modelo de contas, das regras de autorização e das integrações.

### Segundo fator e recuperação

| Se | Faça | Senão |
|---|---|---|
| Há dados pessoais, financeiros ou administrativos | MFA obrigatório, com ao menos uma opção resistente a phishing | MFA opcional com estímulo e obrigatório para administradores |
| Alvo frequente de proxy de phishing ou fraude de conta | Passkeys ou chave de segurança como fator principal | Aplicativo de código temporário com confirmação por número |
| Código por SMS é o único fator viável | Aceitar o risco por escrito, limitar envio, monitorar troca de chip e planejar migração | Não usar para contas de alto valor |
| Usuário perde o segundo fator | Códigos de recuperação gerados no cadastro, guardados com hash e de uso único; sem eles, processo com verificação de identidade e período de espera com aviso | Nunca devolver acesso por e-mail simples quando a conta exige fator forte |

### Identidade entre serviços

| Se | Faça | Senão |
|---|---|---|
| Serviços chamam serviços dentro da plataforma | Identidade de carga de trabalho com credencial de curta duração, autenticação mútua ou token emitido por emissor interno | Segredo compartilhado por rotação automática |
| A operação é em nome do usuário | Propagar contexto do usuário em formato verificável e autenticar o serviço chamador à parte ([propagação](./23-propagacao-de-identidade-entre-servicos.md)) | Chamar como o serviço, se o resultado não depende do usuário |
| Integrador externo precisa chamar a API | Credencial por integrador com escopo, expiração e revogação ([chaves de API](./24-chaves-de-api-e-credenciais-de-maquina.md)) | Token delegado, se um usuário autoriza |
| Há gateway na frente | Gateway faz filtros grosseiros; cada serviço autoriza suas operações | Nunca depender só do gateway |

### Roteiro de evolução

Ordem sugerida, cada etapa só depois da anterior estar estável:

| Etapa | Capacidade | Gatilho para avançar |
|---|---|---|
| 1. Fundação | Modelo de conta separado de credencial e de perfil ([modelagem](./02-modelagem-de-contas-e-identidades.md)); senha com armazenamento adequado e checagem de senhas conhecidas vazadas ([senha](./03-autenticacao-por-senha.md)); sessão segura; limite de tentativas e resposta uniforme ([proteção dos fluxos](./04-protecao-dos-fluxos-de-autenticacao.md)); verificação de contato e recuperação por token de uso único ([recuperação](./05-recuperacao-de-conta-e-verificacao-de-contato.md)); função única de autorização; negação por padrão | Antes do primeiro usuário real |
| 2. Higiene | Detecção de abuso automatizado e alerta de picos; códigos de recuperação e canais alternativos; log de eventos de segurança; aviso ao usuário em mudança de credencial | Primeiros usuários pagantes |
| 3. Segundo fator | MFA para contas e ações sensíveis, depois passkeys; reautenticação em ações críticas ([adaptativa](./08-autenticacao-adaptativa-e-reautenticacao.md)) | Dados sensíveis ou fraude observada |
| 4. Clientes e APIs | Tokens por tipo de cliente, renovação com rotação, revogação ([clientes](./12-autenticacao-por-tipo-de-cliente.md)); chaves de API para integradores | Aplicativo móvel ou API pública |
| 5. Organizações | Contas de organização, grupos, administração delegada ([organizações](./21-organizacoes-grupos-e-administracao-delegada.md)); papéis por organização | Primeiros clientes empresariais ou uso em equipe |
| 6. Corporativo | Logon único federado, provisionamento e desprovisionamento automáticos, trilha de auditoria ([federação](./14-autenticacao-federada-e-logon-unico.md), [provisionamento](./26-provisionamento-e-desprovisionamento.md)) | Exigências de segurança de contratos grandes |
| 7. Autorização fina | ABAC ou ReBAC, serviço de decisão, políticas versionadas | Papéis explodindo ou compartilhamento por objeto |
| 8. Governança | Revisão periódica de acessos, acesso privilegiado com elevação temporária ([governança](./27-acesso-privilegiado-e-governanca-de-acessos.md)); ciclo de vida completo ([ciclo de vida](./25-ciclo-de-vida-de-contas.md)) | Auditoria, certificações, equipe interna crescente |

O que NÃO se adia: a separação conta/credencial, a função única de autorização, o identificador interno estável do usuário e a associação conta–organização como entidade própria, mesmo com uma organização por conta. Os quatro custam pouco no início e muito para corrigir depois.

## Checklist

**Ao planejar**

- [ ] Há um modelo de conta separado de credencial, com identificador interno imutável que não é e-mail nem nome.
- [ ] A escolha entre sessão e token foi feita pelo consumidor e pelo prazo de revogação, e está registrada.
- [ ] A decisão entre construir e adotar um provedor foi registrada com os custos recorrentes (abuso, conformidade, manutenção).
- [ ] Toda credencial tem dono, duração, escopo, forma de revogação e local de armazenamento definidos.
- [ ] O modelo de autorização inicial está encapsulado atrás de uma interface de decisão única.
- [ ] A recuperação de conta foi desenhada junto com o login, com o mesmo nível de garantia.
- [ ] O próximo marco do produto (equipes, aplicativo, API, clientes corporativos) está mapeado contra o roteiro.

**Ao revisar**

- [ ] Nenhum protocolo de autenticação ou formato de token próprio foi criado onde existe padrão.
- [ ] Tokens autocontidos verificam algoritmo fixo, emissor, audiência, finalidade e expiração.
- [ ] Nenhuma credencial de longa duração está em local legível por script de página ou sem proteção do sistema.
- [ ] Logout, troca de senha e mudança de fator invalidam sessões e credenciais derivadas no servidor.
- [ ] Toda rota e toda operação autorizam no servidor dono do dado, com negação por padrão, inclusive chamadas internas.
- [ ] Referência a objeto por identificador exige checagem de acesso ao objeto, e a leitura e escrita de campos individuais também.
- [ ] Papéis, políticas e relações são dados auditáveis, não condicionais no código.
- [ ] Não há conta compartilhada nem identidade de serviço com credencial estática comum a vários ambientes.
- [ ] MFA vale para todos os canais, e caminhos legados que o contornam estão desativados.
- [ ] A recuperação não permite obter um fator forte a partir de um fraco, gera aviso fora de banda e invalida sessões.
- [ ] Rede interna não substitui autenticação nem autorização entre serviços.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Protocolo de autenticação inventado em casa**: cifra ou assinatura combinada à mão, "token" montado com concatenação e hash, fluxo de login sem padrão público | Substituir por protocolo padronizado e biblioteca madura; migrar com dupla validação temporária |
| **Token autocontido como sessão sem revogação**: logout só apaga o token no cliente; trocar a senha não derruba nada; "banir usuário" espera expirar | Sessão opaca com estado no servidor, ou token curto com renovação revogável e lista de revogação para eventos críticos |
| **Token autocontido sem validação rigorosa**: aceita o algoritmo declarado no cabeçalho, ignora audiência, usa segredo fraco, usa o mesmo formato para tipos diferentes | Fixar algoritmos no verificador, validar emissor e audiência, usar chaves com entropia adequada e tipos distintos para finalidades distintas |
| **Credenciais de vida longa ao portador**: token de acesso de dias ou meses, chave de API sem expiração, token de renovação reutilizável em local exposto | Acesso curto, renovação com rotação e detecção de reuso, credenciais de máquina com expiração, vínculo do token ao emissor da requisição quando disponível |
| **Autorização só no cliente**: botão escondido, rota de interface protegida, API aceita qualquer requisição autenticada | Verificar no servidor em toda requisição; tratar a interface como conveniência |
| **Autorização só na borda**: gateway valida, serviços internos confiam em qualquer chamada; acesso direto ao serviço contorna tudo | Cada serviço autoriza sua operação; bloquear acesso que contorna o gateway; gateway só complementa |
| **Referência direta a objeto sem checagem**: trocar o identificador na URL devolve o registro de outra pessoa | Checar acesso ao objeto em toda leitura e escrita, e a nível de propriedade quando campos têm sensibilidades diferentes |
| **Papéis codificados no código**: condicionais com nome de papel espalhadas, novo perfil exige nova versão | Mover para dados: permissões atribuídas a papéis, papéis a sujeitos, verificação por permissão em vez de por papel |
| **Explosão de papéis**: dezenas de papéis com sufixos de região, cliente ou projeto | Introduzir atributos ou relações; manter papéis só para funções estáveis |
| **Recuperação mais fraca que o login**: conta com segundo fator se recupera por pergunta secreta, por e-mail sem verificação extra ou por suporte sem prova | Recuperação com códigos guardados no cadastro, prova de identidade equivalente e período de espera com aviso a todos os canais |
| **Mensagens que enumeram contas**: "e-mail não encontrado" na recuperação, tempo de resposta distinto | Resposta idêntica e tempo uniforme, com envio assíncrono |
| **Confiança implícita na rede interna**: serviços sem autenticação porque "só a rede interna chega", segredo único compartilhado entre serviços | Identidade por carga de trabalho, autenticação mútua ou token curto, autorização por chamada |
| **Contas compartilhadas**: um login de equipe, conta "admin" usada por muitos, credencial de serviço usada por pessoas | Uma identidade por pessoa e por carga de trabalho; acesso privilegiado por elevação temporária e registrada |
| **MFA contornável**: fallback por SMS ou perguntas, aprovação por toque sem correspondência, API ou protocolo legado sem segundo fator, "lembrar dispositivo" eterno | Fator resistente a phishing, correspondência de número, limite de notificações, desativar caminhos legados, expiração do "lembrar" |
| **Fadiga de MFA**: usuários aprovam notificações repetidas | Limitar tentativas, exigir correspondência de número, alertar em picos |
| **Identificador de usuário mutável**: e-mail usado como chave primária e como vínculo com provedor externo | Identificador interno imutável; e-mail é atributo verificado e mutável |
| **Segredos em código, repositório ou log** | Cofre de segredos, rotação, varredura em integração contínua; presumir comprometido o que vazou e rotacionar |
| **Elevação permanente de privilégio**: administradores sempre com poder total, sem revisão | Elevação temporária com justificativa, revisão periódica de acessos |
| **Desligamento incompleto**: pessoa sai e mantém sessões, chaves de API e acesso em sistemas satélites | Desprovisionamento automático ligado ao evento de saída, revogação de sessões e credenciais derivadas |
| **Autenticação sem registro**: sem trilha de login, falha, mudança de fator e decisão negada | Log estruturado de eventos de identidade, protegido contra alteração e com alerta |

## Exemplo agnóstico

Pseudocódigo da lista de prontidão aplicada como porta de liberação: cada item é verificável e produz evidência.

```
// Porta de prontidão de identidade: cada controle devolve (ok, evidência).
controles = [
  { id: "credencial.ciclo",     verifica: "toda credencial tem duração, escopo, dono e forma de revogação" },
  { id: "sessao.revogacao",     verifica: "logout, troca de senha e mudança de fator invalidam no servidor" },
  { id: "token.validacao",      verifica: "algoritmo fixo, emissor, audiência, finalidade e expiração conferidos" },
  { id: "autz.servidor",        verifica: "toda rota autoriza no servidor com negação por padrão" },
  { id: "autz.objeto",          verifica: "teste: usuário A não lê nem altera objeto do usuário B (incluindo campos)" },
  { id: "autz.interna",         verifica: "chamada direta ao serviço sem passar pela borda é negada" },
  { id: "mfa.canais",           verifica: "MFA em login, ações sensíveis, API e móvel; legado desativado" },
  { id: "recuperacao.paridade", verifica: "recuperação não obtém fator mais forte que o usado; aviso fora de banda" },
  { id: "servico.identidade",   verifica: "cada serviço tem credencial própria, curta e rotacionada" },
  { id: "conta.compartilhada",  verifica: "nenhuma conta compartilhada ativa; privilégio por elevação temporária" },
  { id: "ciclo.desligamento",   verifica: "evento de saída revoga sessões, chaves e vínculos em minutos" },
  { id: "auditoria.eventos",    verifica: "log de login, falha, mudança de fator, decisão negada, retenção definida" },
  { id: "abuso.limites",        verifica: "limite de tentativas, resposta uniforme, alerta de picos" },
  { id: "recuperacao.desastre", verifica: "chaves de assinatura rotacionáveis sem indisponibilidade; plano testado" },
]

funcao pronto_para_producao(sistema):
    falhas = []
    para c em controles:
        (ok, evidencia) = executar_verificacao(sistema, c)   // teste automatizado ou revisão registrada
        se não ok: falhas.adicionar(c.id)
    retornar falhas == []     // qualquer falha bloqueia a liberação

// Decisão encapsulada: ponto único que o roteiro permite evoluir de RBAC para ABAC/ReBAC sem tocar nos chamadores.
funcao decidir(sujeito, acao, recurso, contexto) -> {permitido, motivo}:
    se sujeito é nulo ou acao desconhecida: retornar {false, "negado por padrão"}
    retornar motor_de_politica.avaliar(sujeito, acao, recurso, contexto)   // hoje papéis; depois atributos e relações
```

## Referências

**Livros**

- Neil Madden, *API Security in Action* — https://www.manning.com/books/api-security-in-action — embasa: lista de temas (autenticação, autorização, registro de auditoria, limite de taxa, criptografia) e a abordagem de segurança de APIs; sumário detalhado não aberto: citado por conhecimento consolidado (capítulos sobre tokens, sessões, OAuth2 e autorização baseada em capacidades), confirmado pelas fontes abertas abaixo.

**Artigos/papers**

- IETF, *RFC 8725 — JSON Web Token Best Current Practices* — https://www.rfc-editor.org/rfc/rfc8725.html — embasa: verificação de algoritmo fixado, validação de emissor, audiência e tipo, ameaças de substituição e confusão entre tipos, chaves fracas.
- IETF, *RFC 9700 — Best Current Practice for OAuth 2.0 Security* — https://www.rfc-editor.org/rfc/rfc9700.html — embasa: PKCE, comparação exata de redirecionamento, tokens restritos ao remetente, rotação de renovação, proibição de fluxos inseguros, defesa contra confusão de emissor.
- NIST, *SP 800-63B-4 Digital Identity Guidelines: Authentication and Lifecycle Management* — https://pages.nist.gov/800-63-4/sp800-63b.html — embasa: princípio de que um fator não obtém outro de força maior na recuperação, resistência a phishing por nível, limites de sessão e reautenticação, notificação em eventos de recuperação.

**Blogs**

- Nenhum blog aberto com sucesso (a página de Neil Madden consultada retornou 404). Citações de autor limitadas ao livro acima.

**Sites/guias de referência**

- OWASP, *API Security Top 10 2023* — https://api-security.owasp.org/editions/2023/en/0x11-t10 — embasa: autorização por objeto, por propriedade e por função como riscos mais frequentes em APIs, e autenticação quebrada.
- OWASP, *Session Management Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — embasa: identificador com entropia, cookies restritos, expiração por inatividade e absoluta, regeneração após mudança de privilégio, invalidação no servidor.
- OWASP, *Authorization Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — embasa: negar por padrão, menor privilégio, verificação em toda requisição, centralização, comparação RBAC, ABAC e ReBAC.
- OWASP, *Forgot Password Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html — embasa: respostas uniformes, tokens de uso único, perguntas secretas como fator insuficiente, invalidação de sessões após recuperação.
- OWASP, *Multifactor Authentication Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html — embasa: cobertura de MFA em todos os canais, fadiga de MFA, fraqueza de SMS e voz, recuperação sem contornar o MFA, proxies de phishing.
- OWASP, *Microservices Security Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Microservices_Security_Cheat_Sheet.html — embasa: autorização na borda e em cada serviço, autenticação entre serviços, propagação do contexto do usuário, validação local versus online de tokens.
- Oso, *Authorization Academy* — https://www.osohq.com/academy — embasa: organização do tema em RBAC, ABAC e ReBAC, arquitetura de aplicação e decisão, compartilhamento de dados de autorização entre serviços.
