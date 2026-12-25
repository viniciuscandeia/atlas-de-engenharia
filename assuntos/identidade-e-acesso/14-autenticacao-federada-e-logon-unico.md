---
assunto: identidade-e-acesso
topico: autenticacao-federada-e-logon-unico
resumo: "Como aceitar identidades afirmadas por outro domínio (OIDC, SAML): confiança, validação de asserções, descoberta, mapeamento de atributos, JIT, logout único e ataques típicos."
quando_ler: "ao oferecer logon único corporativo ou login social, ao integrar o provedor de identidade de um cliente, ao validar token ou asserção de terceiro, ao projetar logout único"
relacionados: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/02-modelagem-de-contas-e-identidades, identidade-e-acesso/09-sessoes, identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/13-autorizacao-delegada, identidade-e-acesso/15-provedor-de-identidade-construir-ou-adotar, identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis, identidade-e-acesso/21-organizacoes-grupos-e-administracao-delegada, identidade-e-acesso/26-provisionamento-e-desprovisionamento, multi-tenancy]
---
# Autenticação federada e logon único

## Conceitos

**Federação.** A aplicação (parte confiante, *relying party*, RP; em SAML, *service provider*) não autentica o usuário: aceita uma afirmação sobre ele emitida por outro domínio (provedor de identidade, IdP; em OIDC, *OpenID Provider*, OP). A relação de confiança é configurada de antemão e é bilateral: o IdP conhece a RP (identificador, endereços de retorno permitidos) e a RP conhece o IdP (identificador do emissor, chaves de verificação, endpoints). Sem essa configuração, qualquer um poderia se declarar emissor.

**Logon único (SSO).** O usuário autentica uma vez no IdP e várias RPs aceitam essa autenticação sem pedir credencial de novo. O SSO é uma propriedade da sessão do IdP, não das RPs: cada RP ainda cria a **sua** sessão local ([09-sessoes](./09-sessoes.md)). A asserção serve para criar essa sessão e depois deve ser descartada; ela não é a sessão.

**Duas famílias de protocolo usadas como exemplo.**

- OIDC: camada de identidade sobre autorização delegada ([13-autorizacao-delegada](./13-autorizacao-delegada.md)). O resultado é um *token de identidade* (JWT assinado) com declarações (`iss`, `sub`, `aud`, `exp`, `iat`, `nonce`, `auth_time`...). A RP é um cliente registrado; o fluxo recomendado é o de código de autorização, em que a RP troca o código no endpoint de token por canal direto e autenticado.
- SAML: asserção em XML assinada, entregue por navegador (POST para o endpoint de consumo de asserções, ACS) ou por referência resolvida em canal de retaguarda. A segurança depende de assinatura XML, que é fonte histórica de falhas (ver Antipadrões).

**Canal frontal e canal de retaguarda.** Canal frontal: a mensagem trafega pelo navegador (visível, repetível, vazável em log e histórico). Canal de retaguarda: a RP e o IdP conversam servidor a servidor, com autenticação mútua. Quanto mais sensível a afirmação, mais ela deve ficar no canal de retaguarda; a orientação de federação do NIST exige proteção adicional (criptografia para a RP) quando a asserção atravessa o navegador.

**Fluxo iniciado pela aplicação (SP-initiated) vs. pelo provedor (IdP-initiated).** No primeiro, a RP cria a requisição, guarda um estado correlacionável (identificador da requisição, `state`, `nonce`) e o IdP responde a essa requisição específica; isso prova que a resposta é esperada. No segundo, o IdP envia uma asserção sem requisição prévia: não há o que correlacionar, o que abre espaço para injeção e repetição.

**Metadados e descoberta.** O IdP publica um documento com emissor, endpoints, algoritmos suportados e URL do conjunto de chaves públicas. Com isso a RP configura um cliente a partir de um único endereço e rotaciona chaves sem intervenção manual. *Descoberta do provedor a partir do domínio do usuário* (home realm discovery) é outra coisa: decidir **qual** IdP usar para o e-mail digitado.

**Modelo de identidade resultante.** A identidade externa é o par (emissor, identificador do sujeito). O identificador do sujeito só é único dentro do emissor; guardá-lo sem o emissor permite colisão entre provedores ([02-modelagem-de-contas-e-identidades](./02-modelagem-de-contas-e-identidades.md)).

**Escopo deste tópico.** Provisionamento e desprovisionamento vindos do diretório do cliente: [26-provisionamento-e-desprovisionamento](./26-provisionamento-e-desprovisionamento.md). Modelo e isolamento de tenant: [multi-tenancy](../multi-tenancy/). Construir ou adotar o IdP: [15-provedor-de-identidade-construir-ou-adotar](./15-provedor-de-identidade-construir-ou-adotar.md).

## Regras

### Validação da asserção ou do token de identidade

1. **DEVE** validar a assinatura com chaves obtidas do emissor **configurado** para aquele cliente/conexão (conjunto de chaves publicado no metadado, ou certificado fixado), nunca com chave ou certificado embutido na própria mensagem. Porque: uma mensagem que traz a chave que a valida é forjável por qualquer um.
2. **DEVE** fixar a lista de algoritmos aceitos na configuração da RP e rejeitar `none`, algoritmos de MAC com segredo compartilhado quando se espera assinatura assimétrica, e algoritmos fracos (digest ou assinatura baseados em SHA-1). Porque: o atacante controla o cabeçalho da mensagem, e deixá-lo escolher o algoritmo permite desativar ou rebaixar a verificação.
3. **DEVE** conferir que o emissor da mensagem é idêntico (comparação exata, sem normalização) ao emissor configurado para a conexão que iniciou o fluxo, e que o documento de metadados lido declara o mesmo emissor do endereço de onde foi buscado. Porque: sem isso um IdP malicioso publica metadados alegando ser outro. Quando o mesmo emissor serve a várias organizações, a igualdade do emissor não basta: ver regra 19.
4. **DEVE** conferir que a audiência contém o identificador da própria RP e rejeitar audiências adicionais não confiáveis; em OIDC, se houver parte autorizada (`azp`), ela deve ser a própria RP. Porque: impede que uma asserção emitida para outra RP seja injetada aqui (confused deputy).
5. **DEVE** conferir o destino: em SAML, `Destination` e `Recipient` iguais ao endereço do ACS da RP; em OIDC, o endereço de retorno registrado já fixado pela RP. Porque: impede a asserção capturada em um destino ser apresentada a outro.
6. **DEVE** impor a janela de validade (`exp`, `NotOnOrAfter`, `NotBefore`) com tolerância de relógio pequena e fixa (da ordem de segundos a poucos minutos), com relógios sincronizados. Porque: asserção sem prazo vale como credencial permanente.
7. **DEVE** correlacionar a resposta com a requisição da RP: `nonce` do token igual ao enviado, `state` igual ao guardado na sessão do navegador, `InResponseTo` igual ao identificador emitido. Rejeitar se não houver requisição pendente. Com mais de um IdP, **DEVE** também impedir a troca de um IdP por outro (*mix-up*): endereço de retorno distinto por conexão, ou emissor devolvido na resposta, conferido contra a conexão da requisição pendente **antes** de enviar o código a qualquer endpoint de token; abortar em divergência ([13](./13-autorizacao-delegada.md), regra 11). Porque: um IdP hostil cadastrado por um tenant pode receber código e verificador destinados a outro; e, sem correlação, a RP aceita resposta que um atacante obteve em outra sessão (login CSRF, fixação de sessão).
8. **DEVE** tornar cada asserção de uso único: registrar o identificador (`jti`, `ID` da asserção, ou o par nonce/estado) até o fim da validade e recusar repetição. Porque: asserção vazada por log, proxy ou histórico do navegador é reutilizável como credencial.
9. **DEVE** validar o token recebido diretamente do endpoint de token (canal de retaguarda autenticado) ao menos para emissor, audiência, validade e `nonce`; a dispensa da verificação de assinatura nesse caso só é aceitável com TLS validado ao emissor correto. Porque: reduz custo sem abrir mão do essencial; para tokens vindos pelo navegador a assinatura é obrigatória.
10. **DEVE**, se a RP pediu autenticação recente ou um nível de garantia (`max_age`, contexto de autenticação), verificar `auth_time` e o contexto devolvidos em vez de supor que o IdP atendeu ([08-autenticacao-adaptativa-e-reautenticacao](./08-autenticacao-adaptativa-e-reautenticacao.md)). Porque: o IdP pode devolver sessão antiga ou nível inferior ao pedido.
11. **DEVE** usar o fluxo de código de autorização com PKCE (OIDC) e não o fluxo implícito, em qualquer RP nova. Porque: o token não passa pelo navegador e o código roubado é inútil sem o verificador.
12. **DEVE** tratar o token de identidade como prova de autenticação **para a RP**, não como token de acesso a APIs, e nunca aceitá-lo como credencial em um serviço de recursos ([10-tokens-de-acesso](./10-tokens-de-acesso.md)). Porque: audiência e finalidade diferentes; aceitar o token errado permite substituição de token.

### SAML e XML

13. **DEVE** garantir que o elemento processado para decisões (identidade, atributos) é exatamente o elemento coberto pela assinatura validada: usar a biblioteca para devolver apenas o conteúdo assinado, ou marcar o elemento validado e consumir só esse; localizar elementos por caminho absoluto, nunca por busca de nome de tag em todo o documento. Porque: ataques de *wrapping* de assinatura inserem uma asserção forjada ao lado da assinada.
14. **DEVE** rejeitar mensagens sem assinatura quando a política exige assinatura (nunca tratar "sem assinatura" como "sem o que verificar") e conferir que a assinatura cobre a asserção, não apenas um envelope. Porque: a exclusão da assinatura foi falha real em vários frameworks.
15. **DEVE** desabilitar DTD, entidades externas e carregamento automático de esquemas no parser, e validar contra esquemas locais. Porque: XXE e esquemas remotos são vetores além da assinatura.
16. **DEVE** extrair o identificador do sujeito do texto completo do nó, rejeitando nó com mais de um filho de texto ou comentário no meio. Porque: injeção de comentário faz o parser da assinatura e o da aplicação enxergarem valores diferentes (`admin<!---->@x` lido como `admin`).
17. **EVITAR** fluxo iniciado pelo provedor sem controles extras. Se for exigido (clientes corporativos o pedem), **DEVE** aplicar detecção de repetição estrita, janela curta, lista de permissão para o destino pós-login (`RelayState`) e criar sessão sem reaproveitar identificador de sessão anterior. Porque: não há requisição para correlacionar, então todo o peso recai sobre repetição e destino.

### Conta local, atributos e papéis

18. **DEVE** identificar o usuário federado por (emissor, identificador do sujeito) e **nunca** vincular a conta local apenas pelo e-mail afirmado. Vincular a conta existente por e-mail só é aceitável quando o IdP é o dono comprovado do domínio do e-mail (domínio verificado do cliente) e a declaração de e-mail verificado vem desse IdP. Porque: provedor social ou IdP de tenant mal configurado afirma qualquer e-mail, e isso vira tomada de conta (*account takeover* por e-mail não verificado).
19. **DEVE** limitar cada conexão federada aos domínios e ao tenant que o cliente comprovou controlar; o IdP do cliente A não pode produzir identidade que entre na conta do cliente B. Buscar o vínculo dentro da conexão, exigir associação ativa da conta ao tenant dela e conta ativa. Em emissor compartilhado entre organizações, **DEVE** exigir que a declaração de organização do token seja igual à configurada na conexão; pedir a organização na requisição ou olhar o domínio do e-mail não substitui. Porque: IdP é configurável pelo cliente; sem escopo ele é um token de impersonação.
20. **DEVERIA** mapear declarações do provedor para papéis locais por uma tabela de tradução configurável por conexão (grupo externo → papel interno), mantida na RP, e não consumir nomes de grupo como permissões. Porque: o vocabulário do cliente muda sem aviso; a RP precisa de um ponto de adaptação ([17-controle-de-acesso-baseado-em-papeis](./17-controle-de-acesso-baseado-em-papeis.md), [21-organizacoes-grupos-e-administracao-delegada](./21-organizacoes-grupos-e-administracao-delegada.md)).
21. **DEVE** ter papel padrão de menor privilégio quando nenhuma regra de mapeamento casar, e recusar atributos que o IdP não deveria poder afirmar (por exemplo, papel de administrador da plataforma). Porque: IdP comprometido ou mal configurado não pode escalar para o nível máximo.
22. **DEVERIA** reavaliar o mapeamento de papéis a cada login (atributos como fonte da verdade da sessão corrente) e registrar a mudança; para revogação fora de login, usar o provisionamento ([26-provisionamento-e-desprovisionamento](./26-provisionamento-e-desprovisionamento.md)). Porque: o login federado só vê o estado do instante; sem reavaliação, papéis ficam obsoletos.
23. **DEVERIA** pedir o mínimo de atributos e tratá-los como dados externos não confiáveis (validar formato e tamanho). Porque: minimização de dados e menor superfície de injeção.
24. **DEVE** definir, por conexão, a política de criação de conta no primeiro acesso (JIT): permitida ou não, em que tenant, com que papel padrão, e se exige convite ou domínio verificado. Porque: JIT sem política é cadastro aberto para qualquer pessoa que o IdP autentique.
25. **DEVE** registrar em auditoria cada login federado: emissor, sujeito, conexão, identificador da asserção, resultado da validação e motivo de rejeição (sem registrar a asserção inteira). Porque: investigação de incidente depende disso.

### Múltiplos provedores e descoberta

26. **DEVE** modelar a conexão federada como entidade própria do tenant (emissor, metadados ou chaves, domínios verificados, mapeamento de atributos, política de JIT, estado ativo/rascunho/exigido), e não como configuração global. Porque: cada cliente tem o seu IdP e o ciclo de vida diferente.
27. **DEVE** escolher a conexão a usar antes da autenticação por (a) subdomínio ou caminho do tenant, (b) domínio do e-mail digitado resolvido contra domínios **verificados** de cada tenant, ou (c) seletor explícito, nessa ordem de preferência. Se nenhuma regra casar, cair para o login padrão, sem revelar quais domínios existem. Porque: descoberta por domínio não verificado deixa qualquer tenant sequestrar logins de outro domínio.
28. **DEVE** exigir prova de posse do domínio (registro de DNS ou equivalente) antes de associar domínio a conexão, tratar domínios de e-mail público (webmail) como não associáveis e tornar subdomínios herdados um ajuste explícito. Porque: a associação domínio → IdP é uma decisão de confiança.
29. **DEVERIA** permitir "SSO exigido" por tenant: com ele ligado, senha e MFA locais ficam bloqueados para aquele domínio, com uma exceção controlada e auditada para administrador de emergência. Porque: se o cliente exige SSO, a via local é um desvio de política; sem exceção, erro de configuração tranca o tenant.
30. **DEVERIA** aceitar vários IdPs por tenant (migração, fusão) com seletor explícito, preferindo uma conexão por domínio. Porque: troca de IdP sem janela de convivência derruba logins.
31. **DEVE** testar a conexão (login de teste, metadados válidos, certificado dentro da validade) antes de ativá-la, e permitir ao administrador do cliente corrigir sem intervenção do suporte da plataforma. Porque: configuração errada (certificado, emissor, domínio) é a causa mais comum de falha de SSO corporativo.

### Login social

32. **DEVE** tratar provedor social como IdP federado comum: sujeito escopado ao emissor, sem vincular a conta por e-mail não verificado, e sem presumir que o e-mail é do usuário; tratar o e-mail como contato opcional a verificar ([05-recuperacao-de-conta-e-verificacao-de-contato](./05-recuperacao-de-conta-e-verificacao-de-contato.md)). Porque: o e-mail social pode ser alterado, reciclado ou não verificado.
33. **DEVERIA** pedir só escopos de identidade; escopos de acesso a dados ficam em fluxo separado, só quando a funcionalidade os usa. Porque: consentimento mínimo; ver [13-autorizacao-delegada](./13-autorizacao-delegada.md).

### Rotação de chaves e certificados

34. **DEVE** obter as chaves do IdP por documento de metadados com cache de duração limitada e **recarregar quando aparecer identificador de chave desconhecido**, com limite de frequência para evitar amplificação de requisições por tokens forjados. Porque: rotação automática sem janela de indisponibilidade.
35. **DEVE**, quando as chaves são fixadas (certificado carregado manualmente), suportar mais de um certificado por conexão (atual e próximo), alertar antes do vencimento e dar ao administrador do cliente um caminho de atualização. Porque: certificado expirado derruba o login do tenant inteiro, sempre no pior momento.
36. **EVITAR** confiar em qualquer chave que o metadado traga e que não tenha sido aprovada; metadado atualizado automaticamente a partir de endereço não autenticado equivale a deixar o IdP trocar a própria identidade. Porque: o metadado é o ponto de confiança, então precisa de integridade (TLS validado, assinatura de metadados ou aprovação humana na mudança de emissor).

### Logout

37. **DEVE** distinguir três operações: sair da RP (encerra só a sessão local), sair do IdP (encerra a sessão central) e logout único (propaga a saída às outras RPs). Oferecer ao usuário o que o sistema consegue cumprir. Porque: o rótulo "sair" prometido em um nível e executado em outro dá falsa sensação de segurança.
38. **DEVE** implementar o endpoint de logout de retaguarda quando o IdP suportar: receber o token de logout assinado, validar como o token de identidade (assinatura, emissor, audiência, validade), exigir o tipo de evento correto, **recusar** token que contenha `nonce`, procurar a sessão por (emissor, sujeito) e/ou identificador de sessão do IdP, encerrá-la e responder sucesso também quando a sessão já não existir, com resposta sem cache. Porque: é o único mecanismo que independe do navegador do usuário.
39. **DEVE** guardar na sessão local o identificador de sessão do IdP e o sujeito no momento do login, indexados para busca. Porque: sem esse índice o logout de retaguarda não encontra a sessão a encerrar.
40. **DEVERIA** usar logout de canal frontal apenas como esforço complementar e nunca como garantia. Porque: depende de iframe/redirecionamento e de cookies de terceiros, que navegadores bloqueiam.
41. **DEVE** aplicar a revogação, não só a limpeza de cookie: invalidar a sessão no servidor e revogar tokens de renovação emitidos sem acesso offline ([11-renovacao-e-revogacao-de-credenciais](./11-renovacao-e-revogacao-de-credenciais.md)). Porque: apagar o cookie do navegador não encerra sessão que um atacante já copiou.
42. **DEVERIA** tornar a duração da sessão local limitada e independente do SSO, e usar reautenticação para operações sensíveis ([08-autenticacao-adaptativa-e-reautenticacao](./08-autenticacao-adaptativa-e-reautenticacao.md)). Porque: se o logout único falha, o teto de duração é a rede de proteção.
43. **EVITAR** prometer em contrato "logout em todas as aplicações". Porque: depende de todos os participantes cooperarem (ver Decisões).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| RP nova, cliente aceita OIDC | OIDC com código de autorização + PKCE, descoberta por metadados | SAML com fluxo iniciado pela RP |
| Cliente só oferece SAML | SAML, assinatura exigida na asserção, ACS fixo, biblioteca madura que devolve apenas conteúdo assinado | Pedir ao cliente um intermediário (broker) que converta para OIDC |
| Cliente exige fluxo iniciado pelo IdP | Aceitar com repetição estrita, janela curta, destino em lista de permissão | Recusar e oferecer um atalho (link) na RP que inicia o fluxo por ela |
| Muitos clientes, cada um com IdP | Uma conexão por tenant, descoberta por domínio verificado/subdomínio, uma única RP registrada por IdP | Produto único para poucos clientes: configurar por contrato, mas já com o modelo de conexão por tenant |
| Cliente com um único domínio e IdP | Roteamento direto pela conexão do tenant (subdomínio) | Descoberta por domínio do e-mail com seletor de fallback |
| Mapeamento de grupos | Tabela grupo externo → papel por conexão, com padrão de menor privilégio | Papel vem de convite/administração local, e o IdP só autentica |
| Cliente quer revogar acesso na demissão | Provisionamento automático + SSO, com sessões de duração limitada | Só SSO: documentar que remoção no IdP não encerra sessão ativa da RP |
| IdP suporta logout de retaguarda | Implementar o endpoint, combinar com sessão curta | Só encerramento local + sessão curta, e documentar o limite |
| Falha ou ausência de logout único | Registrar como risco aceito, duração curta, reautenticação para ações sensíveis | Revogação ativa por sinal de risco (compartilhamento de eventos de segurança) |
| Login social em produto B2B | Permitir só para tenants que ativarem; nunca vincular por e-mail | Desabilitar, exigindo SSO corporativo |
| E-mail do usuário igual ao de conta existente | Vincular só com prova de posse (e-mail verificado do domínio do tenant) e confirmação pelo usuário | Criar conta separada e pedir ao administrador do tenant que una |
| Asserção criptografada exigida | Aceitar apenas com chave de decifragem por conexão, rotacionável | Sem criptografia só em canal de retaguarda |

> Nota (posição minoritária): parte dos praticantes prefere abrir mão de logout único e confiar apenas em sessões curtas e revogação por eventos de segurança, porque o logout único é de melhor esforço e depende de todos os participantes (a própria especificação de SAML o descreve assim). A posição dominante, adotada aqui, é implementar o canal de retaguarda quando há suporte e **não** tratar o logout único como garantia.

> Nota (posição minoritária): a decisão de validar a assinatura do token de identidade recebido pelo endpoint de token é considerada por parte das orientações como dispensável (o TLS ao emissor autentica o token); a prática dominante, adotada aqui, é validar de qualquer forma quando a biblioteca já o faz.

## Checklist

**Ao planejar**

- [ ] Protocolo(s) escolhido(s) e justificado(s); fluxo iniciado pela aplicação como padrão.
- [ ] Modelo de dados: conexão federada por tenant; identidade externa = (emissor, sujeito), vinculada por conexão.
- [ ] Conexões com emissor compartilhado identificadas, com a declaração de organização esperada; endereço de retorno por conexão.
- [ ] Política de descoberta: subdomínio, domínio de e-mail verificado, seletor; prova de posse de domínio.
- [ ] Política de criação no primeiro acesso, vinculação por e-mail e papel padrão.
- [ ] Tabela de mapeamento de grupos → papéis por conexão, com limites do que o IdP pode afirmar.
- [ ] Estratégia de chaves: metadados com recarga ou certificados duplos com alerta de vencimento.
- [ ] Semântica de logout documentada: local, IdP, único; duração máxima de sessão local.
- [ ] Plano de acesso de emergência quando o IdP do cliente falha ou o certificado expira.
- [ ] Integração com provisionamento ([26](./26-provisionamento-e-desprovisionamento.md)) e com isolamento de tenant ([multi-tenancy](../multi-tenancy/)).

**Ao revisar**

- [ ] Assinatura validada com chave configurada, algoritmos fixados, `none` e algoritmos fracos recusados.
- [ ] Emissor, audiência, destino, validade, `nonce`/`state`/`InResponseTo` conferidos; resposta sem requisição pendente rejeitada.
- [ ] Repetição bloqueada por identificador de asserção armazenado.
- [ ] SAML: conteúdo processado = conteúdo assinado; parser sem DTD/entidades externas; comentário no identificador rejeitado.
- [ ] Nenhuma vinculação por e-mail não verificado; sem colisão entre emissores.
- [ ] Atributo/grupo desconhecido cai no menor privilégio; papel de administrador de plataforma não vem do IdP.
- [ ] Logout de retaguarda valida o token de logout e rejeita `nonce`; sessão localizável por emissor/sujeito/sessão do IdP.
- [ ] Conta suspensa e conta sem associação ativa ao tenant não recebem sessão por SSO.
- [ ] Testes negativos: outra organização do mesmo emissor, resposta de outra conexão, asserção expirada, audiência errada, assinatura removida, assinatura de outro emissor, asserção repetida, *wrapping*.
- [ ] Logs de auditoria sem a asserção completa nem tokens.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Valida a assinatura mas aceita o certificado que vem na própria mensagem | Verificar com chave/certificado configurado da conexão |
| Biblioteca devolve "assinatura válida" e a aplicação relê o documento inteiro por nome de elemento | Consumir só o conteúdo assinado ou marcar o elemento validado; caminho absoluto |
| Aceita asserção sem assinatura porque "o canal é TLS" | Exigir assinatura (ou canal de retaguarda autenticado) |
| Não confere audiência ou destino | Conferir ambos; rejeitar audiências extras |
| Aceita resposta sem requisição pendente (`state`/`InResponseTo` ausente) | Correlacionar sempre; exceção só no fluxo iniciado pelo IdP, com controles extras |
| Sem armazenamento de identificadores de asserção | Registrar e recusar repetição até o vencimento |
| Conta localizada pelo e-mail afirmado | Chave (emissor, sujeito); vinculação só com e-mail verificado do domínio do tenant |
| IdP do tenant A consegue autenticar usuário do tenant B | Vínculo e associação buscados dentro da conexão; declaração de organização exigida em emissor compartilhado |
| Descoberta por domínio sem prova de posse | Validar domínio por DNS antes de associar |
| Grupos do IdP usados diretamente como permissões do produto | Tabela de tradução por conexão, padrão de menor privilégio |
| Papel de administrador vindo de qualquer atributo | Lista de papéis que o IdP pode afirmar; papéis críticos só por administração local |
| Atributos do IdP tratados como confiáveis (injeção, tamanho) | Validar formato, tamanho e charset |
| JIT aberto para qualquer usuário autenticado pelo IdP | Política por conexão: domínios verificados, convite ou lista |
| Certificado do IdP fixado sem alerta de vencimento | Dois certificados por conexão, alerta com antecedência |
| Recarga de chaves a cada token com `kid` desconhecido, sem limite | Recarga com taxa limitada e cache negativo |
| Atualização automática de metadados sem integridade | TLS validado, assinatura do metadado ou aprovação em mudança de emissor |
| Botão "sair" só limpa o cookie local e a UI afirma "saiu de tudo" | Texto correto, revogação em servidor, logout de retaguarda quando houver |
| Logout de canal frontal tratado como garantia | Sessão curta e revogação como rede de proteção |
| Tela de login exige senha para domínio com SSO exigido | Roteamento pelo domínio, bloqueio de via local com exceção controlada |
| Aceita token de identidade como credencial de API | Exigir token de acesso com a audiência da API |
| Comentários XML no identificador não tratados | Rejeitar nó com mais de um filho de texto |

## Exemplo agnóstico

Resolução de conexão e validação de um token de identidade (pseudocódigo):

```
-- esquema neutro
conexao_federada(
  id, tenant_id, emissor, url_metadados NULL, chaves_fixadas[],
  protocolo, estado,            -- rascunho | ativa | exigida
  politica_jit,                 -- nenhuma | dominio_verificado | convite
  papel_padrao, tabela_papeis,  -- grupo_externo -> papel_interno
  algoritmos_permitidos[], identificador_audiencia,
  emissor_compartilhado,             -- verdadeiro: a declaração abaixo é obrigatória
  declaracao_organizacao NULL,       -- nome e valor esperados no token
  idp_devolve_emissor                -- a resposta de autorização traz iss
)
dominio_verificado(tenant_id, dominio, conexao_id, verificado_em)
identidade_externa(conta_id, conexao_id, emissor, sujeito)   -- UNIQUE(conexao_id, sujeito): vínculo por conexão
associacao(conta_id, tenant_id, estado)

funcao iniciar_login(email_ou_subdominio):
    tenant = resolver_tenant(subdominio)
    conexao = tenant ? conexao_ativa_do(tenant)
                     : buscar_conexao_por_dominio_verificado(dominio(email_ou_subdominio))
    se conexao ausente: devolver login_padrao()          -- sem revelar domínios cadastrados
    estado, nonce, verificador_pkce = aleatorio(), aleatorio(), aleatorio()
    guardar_na_sessao_do_navegador(estado, nonce, verificador_pkce, conexao.id, hora)
    redirecionar(endpoint_autorizacao(conexao), estado, nonce, desafio(verificador_pkce),
                 retorno = "/sso/retorno/" + conexao.id)  -- um endereço por conexão

-- Qualquer `exigir` não satisfeito ou erro na avaliação: nenhuma sessão, resposta genérica, motivo só na auditoria.
funcao concluir_login(resposta):
    pend = ler_e_apagar_da_sessao_do_navegador()         -- atômico: a mesma resposta não serve duas vezes
    exigir pend presente, dentro do prazo, e pend.estado == resposta.estado
    exigir resposta.rota_conexao == pend.conexao_id      -- mix-up: aborta antes de enviar o código
    conexao = carregar(pend.conexao_id)
    exigir conexao.estado em {ativa, exigida}
    se conexao.idp_devolve_emissor ou resposta.iss presente: exigir resposta.iss == conexao.emissor
    token = trocar_codigo(conexao, resposta.codigo, pend.verificador_pkce)   -- canal de retaguarda
    cab = ler_cabecalho(token)
    exigir cab.alg em conexao.algoritmos_permitidos
    chave = chave_do_emissor(conexao, cab.kid)           -- recarrega 1x com limite de taxa
    exigir verificar_assinatura(token, chave)
    c = declaracoes(token)
    exigir c.iss == conexao.emissor
    se conexao.emissor_compartilhado:
        exigir conexao.declaracao_organizacao presente
               e c[conexao.declaracao_organizacao.nome] == conexao.declaracao_organizacao.valor
    exigir conexao.identificador_audiencia em c.aud e (c.azp ausente ou == identificador)
    exigir agora < c.exp + TOLERANCIA e c.iat plausível
    exigir c.nonce == pend.nonce
    exigir registrar_uma_vez(conexao.id, c.jti ou hash(token), ate = c.exp + TOLERANCIA)   -- inserção única, atômica
    se exigido_autenticacao_recente: exigir agora - c.auth_time <= limite

    vinculo = buscar_identidade_externa(conexao.id, c.sub)
    se vinculo ausente:
        exigir conexao.politica_jit permite (c.email, c.email_verificado, dominio_verificado(conexao.tenant_id))
        se c.email já é de conta existente: devolver iniciar_vinculacao_confirmada()   -- nunca vincular sozinho
        em transacao:                                    -- logins simultâneos: a unicidade decide; quem perde relê o vínculo
            conta = criar_conta(); criar associacao(conta, conexao.tenant_id, ativa, conexao.papel_padrao)
            vinculo = gravar identidade_externa(conta.id, conexao.id, c.iss, c.sub)
    conta = carregar(vinculo.conta_id)
    exigir conta.situacao == ATIVA                       -- suspensão local vale também para login federado
    exigir associacao(conta.id, conexao.tenant_id).estado == ativa
    papeis = traduzir(c.grupos, conexao.tabela_papeis) filtrado por papeis_permitidos_ao_idp
    sessao = criar_sessao_nova(conta, tenant = conexao.tenant_id, papeis, sid_idp = c.sid, iss = c.iss, sub = c.sub)  -- novo identificador
    auditar(login_federado, conexao, c.iss, c.sub, resultado = ok)

funcao receber_logout_retaguarda(token_logout):
    validar como token de identidade (assinatura, iss, aud, exp)
    exigir "evento_logout" em declaracoes e "nonce" ausente
    exigir sub ou sid presentes
    para cada sessao da conexao com (iss, sub) e/ou sid_idp, iniciada até iat: encerrar_e_revogar(sessao)
        -- idempotente: a reentrega do mesmo token conclui o que uma queda interrompeu e não atinge sessão posterior
    responder 200 (também se nada encontrado), sem cache
```

## Referências

**Livros**

- Yvonne Wilson, Abhishek Hingnikar, *Solving Identity Management in Modern Applications*, capítulos sobre SAML 2.0, OpenID Connect, logout e provisionamento (não aberto: citado por conhecimento consolidado). Apenas o registro bibliográfico foi aberto: https://www.google.com/books/feeds/volumes?q=isbn:9781484250952 — embasa: escopo do livro (autenticação, autorização, provisionamento e armadilhas comuns); as regras vêm confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- OpenID Foundation, *OpenID Connect Core 1.0* (§3.1.3.7 validação do token de identidade; §3.1.2.1 `prompt` e `max_age`), https://openid.net/specs/openid-connect-core-1_0.html — embasa: regras 2 a 11 e o exemplo de validação.
- OpenID Foundation, *OpenID Connect Discovery 1.0*, https://openid.net/specs/openid-connect-discovery-1_0.html — embasa: metadados, igualdade do emissor, `jwks_uri` e rotação por publicação (regras 3, 34).
- OpenID Foundation, *OpenID Connect Back-Channel Logout 1.0*, https://openid.net/specs/openid-connect-backchannel-1_0.html — embasa: token de logout, validações, ausência de `nonce`, limitações de alcance (regras 38, 39, 43).
- NIST, *SP 800-63C-4 Digital Identity Guidelines: Federation and Assertions*, https://pages.nist.gov/800-63-4/sp800-63c.html — embasa: audiência, validade, repetição, injeção, assinatura conferida com a chave do IdP esperado, canal frontal vs. de retaguarda, níveis de garantia, escopo do identificador por emissor (regras 1 a 8, 18).
- IETF, *Best Current Practice for OAuth 2.0 Security* (RFC 9700, §4.4), https://www.rfc-editor.org/rfc/rfc9700.html — embasa: defesa obrigatória contra *mix-up* em cliente com mais de um servidor de autorização, por emissor na resposta ou endereço de retorno distinto (regra 7).
- Somorovsky, Mayer, Schwenk, Kampmann, Jensen, *On Breaking SAML: Be Whoever You Want to Be*, USENIX Security 2012, https://www.usenix.org/system/files/conference/usenixsecurity12/sec12-final91.pdf — embasa: 11 de 14 frameworks vulneráveis a *wrapping* de assinatura, exclusão de assinatura em 3 de 14, contramedidas "processar só o que foi hasheado" e "marcar elementos assinados" (regras 13, 14).

**Blogs**

- WorkOS, *Single logout*, https://workos.com/blog/single-logout — embasa: por que o logout único falha (cadeia pelo navegador, cookies por domínio, falta de retorno de estado) e a preferência pelo canal de retaguarda (regras 37 a 43).
- Auth0, *Using Auth0 for B2B multi and single tenant SaaS solutions*, https://auth0.com/blog/using-auth0-for-b2b-multi-and-single-tenant-saas-solutions/ — embasa: uma conexão por cliente, descoberta por domínio de e-mail, roteamento por subdomínio (regras 26 a 28).

**Sites/guias de referência**

- OWASP, *SAML Security Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/SAML_Security_Cheat_Sheet.html — embasa: certificado fixado, `Destination`/`Recipient`/`InResponseTo`, janela de validade, repetição, `RelayState`, XSW e parsing seguro de XML (regras 1, 5, 6, 8, 13 a 17).
- Google, *OpenID Connect*, https://developers.google.com/identity/openid-connect/openid-connect — embasa: em emissor compartilhado, conferir no token a declaração de organização (`hd`), e não só pedi-la na requisição (regra 19).
- OpenID Foundation, *How OpenID Connect works*, https://openid.net/developers/how-connect-works/ — embasa: papéis (usuário, cliente/RP, provedor) e o conteúdo mínimo do token de identidade.
