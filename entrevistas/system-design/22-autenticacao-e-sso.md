---
categoria: system-design
slug: autenticacao-e-sso
titulo: "Projete um serviço de autenticação, autorização e SSO"
dificuldade: senior
frequencia: alta
atlas: [identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/13-autorizacao-delegada, identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/09-sessoes, identidade-e-acesso/03-autenticacao-por-senha, identidade-e-acesso/20-arquitetura-de-decisao-de-autorizacao, identidade-e-acesso/15-provedor-de-identidade-construir-ou-adotar]
---

# Projete um serviço de autenticação, autorização e SSO

## Pergunta

Projete o serviço de identidade de uma empresa com dezenas de aplicações (web, mobile, APIs internas): o usuário se cadastra, entra com senha e segundo fator, faz **logon único** (entra uma vez e acessa todas as aplicações), e cada serviço decide o que ele pode fazer. Pede-se também logout, revogação de acesso e proteção contra ataques de credenciais. A pergunta mistura protocolos (OAuth 2.0 e OpenID Connect), criptografia, estado distribuído e um serviço do qual **todo o resto depende**, então o entrevistador observa se você separa autenticação de autorização e se pensa na disponibilidade do componente central.

## Esclarecimentos

**Requisitos funcionais**
- Cadastro, login por e-mail e senha, segundo fator (TOTP, chave de segurança/passkey), recuperação de conta.
- **SSO**: uma sessão central; aplicações web e mobile obtêm identidade sem pedir senha de novo.
- Autorização: papéis e permissões por aplicação e por organização (multi-tenant); APIs recebem uma credencial verificável.
- Logout (em uma aplicação e global) e revogação imediata de um usuário ou dispositivo comprometido.
- Login federado (provedor externo ou SAML de clientes corporativos) como extensão.
- Auditoria de eventos de segurança.

**Requisitos não funcionais**
- Login p99 abaixo de 500 ms (inclui o custo proposital do hash da senha); validação de credencial em API abaixo de 1 ms.
- Disponibilidade do serviço de login de 99,95%, e **degradação graciosa**: se ele cair, quem já está logado continua usando as aplicações por alguns minutos.
- Segurança acima de conveniência: senhas nunca em claro, tokens de vida curta, detecção de abuso.
- Conformidade (LGPD): minimização de dados pessoais e trilha de auditoria.

**Fora de escopo**: antifraude por comportamento, KYC, gestão de dispositivo (MDM), implementação do protocolo SAML (cito como extensão).

## Estimativas

Premissas: 100 milhões de contas, 20 milhões de DAU, 1 login interativo por usuário ativo por dia, TTL do token de acesso de 10 min, 2 horas ativas por dia, 200 chamadas de API por usuário ativo por dia.

- **Logins**: 20 M / 86.400 s ≈ **230/s** na média; pico de 10x (início do expediente) ≈ **2.300/s**.
- **Renovações de token**: 2 h / 10 min = 12 renovações por usuário ativo por dia; 20 M × 12 = 240 M/dia / 86.400 ≈ **2.800/s**; pico de 5x ≈ **14.000/s** (cada uma lê e grava o token de renovação).
- **Chamadas de API autenticadas**: 20 M × 200 = 4 bilhões/dia / 86.400 ≈ **46.000/s**; pico de 5x ≈ **230.000/s**. Se cada chamada consultasse o serviço de identidade, ele receberia 230 mil consultas/s: é o número que justifica **validar o token localmente**, pela assinatura.
- **CPU do hash de senha**: com uma função de hash de senha cara (premissa: ~50 ms de CPU por verificação, a calibrar no hardware real), 2.300/s × 0,05 s = **115 núcleos ocupados** só com hash no pico, e 115 × 19 MiB ≈ 2,2 GB de memória de trabalho. Dimensiona o parque de servidores de login e mostra por que ele é a parte cara do sistema.
- **Verificação de assinatura de token**: ~0,1 ms por verificação de assinatura de curva elíptica (premissa) × 230.000/s ≈ 23 núcleos distribuídos entre todos os serviços. Desprezível.
- **Banda do token**: JWT de ~800 B × 230.000/s ≈ 185 MB/s (1,5 Gbps) só de cabeçalhos no pico. Mostra que **token deve ser enxuto** (poucas claims).
- **Armazenamento**: contas 100 M × 1 KB = **100 GB**; sessões ativas 20 M × 300 B = **6 GB** (memória); famílias de token de renovação ~50 M × 200 B = **10 GB**; auditoria 20 M × 500 B = 10 GB/dia ≈ **3,6 TB/ano**.

## API

Os endpoints seguem os padrões OAuth 2.0 e OpenID Connect em vez de inventar protocolo próprio.

```http
GET  /.well-known/openid-configuration      # descoberta: endpoints, algoritmos, escopos
GET  /jwks.json                              # chaves públicas de assinatura (com kid)

GET  /authorize?response_type=code&client_id=app-web&redirect_uri=https://app.exemplo.com/cb
                &scope=openid profile pedidos:ler&state=xyz&nonce=abc
                &code_challenge=E9Melhoa...&code_challenge_method=S256
→ 302 para a tela de login do IdP, ou, havendo sessão do IdP, 302 de volta com ?code=...&state=xyz

POST /token   grant_type=authorization_code&code=...&redirect_uri=...&code_verifier=...
→ 200 { "id_token": "...", "access_token": "...", "refresh_token": "...", "expires_in": 600 }
POST /token   grant_type=refresh_token&refresh_token=...
→ 200 { novo access_token, NOVO refresh_token }    # rotação a cada uso
→ 400 { "error": "invalid_grant" } código inválido, reutilizado ou verifier incorreto

GET  /userinfo                               # Authorization: Bearer ...  → { sub, nome, email }
POST /revoke  token=...                      # revoga refresh token (e a família)
POST /logout                                 # encerra a sessão do IdP e dispara logout nos clientes

POST /v1/authz/check   { "sujeito": "u-77", "acao": "pedido:cancelar", "recurso": "org-9/pedido-123" }
→ 200 { "decisao": "permitir", "motivo": "papel gerente" }
```

Regras de segurança do contrato: `redirect_uri` comparado **por igualdade exata** com os registrados do cliente; `state` obrigatório (proteção contra CSRF); `nonce` no ID token (contra repetição); PKCE obrigatório com `S256`; nenhum fluxo implícito nem concessão por senha.

## Modelo de dados

```
# Banco relacional (fonte durável), particionado por user_id
usuarios            (user_id PK uuid, email_normalizado UNIQUE, status, criado_em, org_padrao)
credenciais         (user_id PK, senha_hash, algoritmo, parametros, atualizado_em)   -- hash com sal embutido
fatores_mfa         (user_id, tipo, segredo_cifrado | credencial_publica, criado_em)
identidades_externas(provedor, sub_externo, user_id, PK(provedor, sub_externo))
clientes_oauth      (client_id PK, tipo publico|confidencial, redirect_uris[] exatos, escopos, segredo_hash)
papeis              (org_id, papel, permissoes[])         atribuicoes (user_id, org_id, papel)
refresh_tokens      (token_hash PK, familia_id, user_id, client_id, escopo, expira_em, usado_em, substituido_por)
chaves_assinatura   (kid PK, algoritmo, estado ativa|aposentada, criado_em)   -- privadas no HSM/cofre
auditoria           (evento_id, user_id, tipo, ip_hash, user_agent, resultado, em)  -- só inserção

# Memória com expiração (Redis ou equivalente, replicado)
sessao:{sid}        { user_id, auth_time, amr, ip_hash, ua_hash, ocioso_ate, absoluto_ate }
codigo:{hash}       { client_id, redirect_uri, code_challenge, user_id, nonce }   TTL 60 s, uso único
negada:{sid|jti}    marca de revogação imediata, TTL = vida restante do token
limite:{ip|email}   contadores de tentativa de login
```

Códigos de autorização e segredos de renovação são guardados **só como hash** (um vazamento do banco não entrega credenciais utilizáveis). A senha usa função de hash de senha lenta e com consumo de memória (Argon2id), com sal único por usuário e, opcionalmente, um *pepper* guardado fora do banco.

## Solução recomendada

**Decisão**: um **provedor de identidade (IdP) central** que implementa **OpenID Connect sobre OAuth 2.0** com fluxo de **código de autorização + PKCE**. O SSO nasce de **uma sessão no próprio IdP** (cookie `__Host-` com `HttpOnly`, `Secure`, `SameSite`). Cada aplicação recebe um **ID token** (quem é o usuário), um **token de acesso JWT de 10 min**, assinado com chave assimétrica e restrito a uma audiência (`aud`), e um **token de renovação opaco com rotação** e detecção de reuso. **Serviços validam o JWT localmente** com as chaves públicas do IdP (JWKS em cache), sem chamar o IdP por requisição. A **autorização** fica nos serviços: papéis grossos vão como claims; decisões finas passam por um ponto de decisão de política (PDP) com cache.

```mermaid
flowchart LR
    U[Usuário / navegador] -->|1. /authorize + PKCE| GW[Borda: WAF, limite de taxa]
    GW --> IDP[IdP: autenticação,<br/>OIDC, emissão de tokens]
    IDP --> SES[(Sessões e códigos<br/>Redis com TTL)]
    IDP --> DB[(Banco de identidade<br/>usuários, refresh, papéis)]
    IDP --> HSM[(Cofre / HSM<br/>chaves de assinatura, pepper)]
    IDP --> MFA[Serviço de MFA<br/>TOTP, passkeys]
    IDP --> AUD[[Log de auditoria]]
    IDP -.->|2. código via redirect| APP[Aplicação web / mobile]
    APP -->|3. /token + code_verifier| IDP
    APP -->|4. Bearer JWT| API[API / microsserviço]
    API -->|valida assinatura, iss, aud, exp<br/>JWKS em cache| JW[(Cache de chaves públicas)]
    API -->|decisões finas, com cache| PDP[Ponto de decisão<br/>de política]
    PDP --> POL[(Papéis, atributos,<br/>relações)]
    IDP -->|logout / revogação| BUS[[Eventos: sessão revogada]]
    BUS --> GW2[Gateway: lista de negados]
```

**Fluxo de login com SSO (primeira aplicação)**
1. A aplicação redireciona o navegador a `/authorize` com `code_challenge` (PKCE), `state` e `nonce`.
2. Sem sessão do IdP, mostra o login. Verifica limite de taxa (por IP e por e-mail), confere a senha (hash Argon2id), exige o segundo fator se o risco ou a política pedirem, e **gera um novo identificador de sessão** (evita fixação de sessão). Grava `sessao:{sid}` e emite o cookie.
3. Cria um **código de autorização** de 60 s e uso único, atrelado a `client_id`, `redirect_uri` e `code_challenge`, e redireciona de volta com `code` e `state`.
4. A aplicação (back-end ou cliente público) troca o código em `/token`, enviando o `code_verifier`. O IdP recalcula o desafio, confere, queima o código e devolve `id_token`, `access_token` e `refresh_token`. A aplicação valida o ID token (`iss`, `aud`, `exp`, `nonce`).

**SSO na segunda aplicação**: o navegador chega a `/authorize` já com o cookie de sessão do IdP; o IdP não pede senha, emite o código direto e redireciona. Zero fricção, e a política de reautenticação (ex.: operação sensível exige `max_age` baixo ou novo MFA) continua valendo.

**Chamada de API**: `Authorization: Bearer <JWT>`. O serviço verifica a assinatura contra o JWKS em cache (por `kid`), `iss`, `aud` (deve ser **ele**), `exp`, e aplica a autorização.

**Renovação**: com o token de acesso expirado, a aplicação chama `/token` com o de renovação; o IdP emite **um novo par** e invalida o antigo, mantendo a `familia_id`. Se um token de renovação **já usado** for apresentado, trata como roubo e **revoga a família inteira**.

**Logout e revogação**: o `/logout` destrói a sessão do IdP no servidor, revoga os tokens de renovação da sessão, e publica o evento `sessão revogada`; o gateway guarda o `sid` na lista de negados pelo restante da vida do token de acesso (≤ 10 min), e aplicações com sessão própria recebem notificação de logout por canal de fundo. Revogar um usuário comprometido: marca `status`, revoga todas as famílias de renovação e publica o evento.

## Aprofundamentos

**1. O fluxo certo e os fluxos proibidos.** O código de autorização com PKCE é o fluxo recomendado; a RFC 9700 (práticas atuais de segurança do OAuth 2.0) diz que clientes públicos DEVEM usar PKCE e confidenciais é recomendado, que o servidor DEVE comparar `redirect_uri` por igualdade exata, que o fluxo implícito NÃO deve ser usado e que a concessão por senha (o app recebe a senha do usuário) NÃO pode ser usada. PKCE (RFC 7636) resolve a interceptação do código: o `code_verifier` aleatório fica só no cliente, o IdP guarda o `code_challenge = BASE64URL(SHA256(verifier))` e só troca o código por token se o verificador bater; quem roubou o código não tem o verificador. `state` impede CSRF no retorno; `nonce` amarra o ID token à sessão de quem iniciou o fluxo. O **ID token** é o que a OIDC adiciona ao OAuth: um JWT assinado com `iss`, `sub` (identificador estável, nunca reatribuído), `aud` (deve conter o `client_id`), `exp` e `nonce`. OAuth sozinho dá **autorização** (um token de acesso), não identidade.

**2. Tokens: validar localmente vs consultar o IdP.** Com 230.000 chamadas/s no pico, validação local por assinatura é a única opção razoável; o preço é que **um JWT válido não pode ser revogado antes de expirar**. Por isso: vida curta (10 min), lista de negados por `sid` no gateway para casos críticos (perda de acesso imediata), e renovação sempre passando pelo IdP (aí a revogação vale de fato). Regras de validação (RFC 8725): aceitar só uma lista fixa de algoritmos (rejeitar `none` e troca de algoritmo), conferir `iss` e `aud`, tipar o token, validar `kid` contra chaves conhecidas. **Rotação de chaves**: duas chaves ativas, nova assinando e antiga ainda publicada no JWKS por mais de um TTL; serviços fazem cache do JWKS e recarregam ao ver um `kid` desconhecido. Para APIs de alto risco (pagamento), use token opaco com *introspecção* ou token vinculado ao cliente (DPoP/mTLS), aceitando a chamada a mais. A RFC 9700 também manda restringir o token ao mínimo de privilégio e a uma audiência, e que o serviço rejeite token que não foi emitido para ele.

**3. Credenciais e sessão.** Senha: Argon2id, com os parâmetros mínimos do guia da OWASP (memória de 19 MiB, 2 iterações, paralelismo 1) ou equivalentes que troquem memória por iterações; sal único por usuário; opcionalmente um *pepper* em cofre/HSM, tratado como defesa em profundidade. Se for obrigatório usar algoritmo aprovado por FIPS, PBKDF2-HMAC-SHA256 com 600.000 iterações. Atualize o hash transparentemente quando o usuário entra e o parâmetro for fraco. Proteção do login: mensagem de erro igual para "usuário inexistente" e "senha errada", limite de taxa por IP e por conta, atraso progressivo, MFA obrigatório para risco alto, comparação com bases de senhas vazadas no cadastro. Sessão: identificador de pelo menos 128 bits de um gerador criptográfico, cookie com `HttpOnly`, `Secure`, `SameSite` explícito e prefixo `__Host-`, **novo identificador a cada mudança de privilégio** (login, MFA, troca de senha), timeouts de ociosidade e absoluto aplicados **no servidor**, e logout que invalida a sessão no servidor (apagar o cookie não basta). Tudo isso segundo o guia de gestão de sessão da OWASP.

**4. Autorização.** Autenticação responde "quem é você"; autorização, "o que pode fazer". Camadas: (a) **escopos** no token (o que o *cliente* pode pedir em nome do usuário, ex.: `pedidos:ler`); (b) **papéis** do usuário por organização como claims enxutas (`org`, `papeis`), úteis para decisões grossas; (c) **decisões finas** (esse usuário pode cancelar *esse* pedido, que é de outra filial?) num PDP central ou como biblioteca com políticas versionadas, consultado com cache de poucos segundos. Não coloque permissões demais no token: ele fica grande (a conta de banda acima), velho (muda a permissão, o token vale ainda 10 min) e vira contrato. O serviço dono do recurso sempre aplica a decisão final.

## Trade-offs e gargalos

- **Construir ou adotar.** Um IdP próprio é muita superfície de ataque. Na prática, **adote** um produto maduro (Keycloak, Auth0, Cognito, Entra ID e similares) e projete as integrações; construa só se houver requisito que nenhum atende. O desenho acima descreve o que esse produto faz e o que você deve exigir dele. A resposta madura numa entrevista menciona isso, depois entrega o desenho pedido.
- **JWT vs token opaco.** JWT: validação local, escala, mas revogação só por expiração e lista de negados. Opaco: revogação imediata, mas cada chamada exige introspecção (230.000/s). Escolhi JWT curto; opaco para APIs críticas.
- **Cookie de sessão vs token no navegador.** Para aplicações web próprias, um *back-end for frontend* mantém os tokens no servidor e fala com o navegador por cookie de sessão; evita guardar token no JavaScript (exposto a XSS). Para mobile e SPAs puras, código + PKCE e armazenamento seguro da plataforma.
- **TTL do token de acesso.** 10 min reduz a janela de roubo, mas custa 14.000 renovações/s no pico; 60 min reduz a carga a um sexto e amplia a janela. Escolha por risco do domínio.
- **Consistência de revogação.** A lista de negados é eventual (propagação em segundos); aceite ou use introspecção nas operações críticas.
- **Disponibilidade.** O IdP é ponto único lógico. Mitigações: várias regiões com sessões replicadas, serviços que continuam validando tokens com o JWKS em cache durante a queda (**estabilidade estática**), TTL de token maior que o tempo típico de recuperação. O pior caso é a queda do cofre de chaves; mantenha a chave de assinatura acessível ao IdP sem ida ao cofre por requisição.
- **Gargalo de custo**: o hash de senha (115 núcleos no pico). Mitigue com limite de taxa na borda antes do hash, para que ataque de preenchimento de credenciais não consuma a CPU.

## Erros comuns

- Misturar autenticação e autorização, ou usar o token de acesso do OAuth como prova de identidade (é para isso que existe o ID token).
- Fluxo implícito ou concessão por senha em projeto novo; `redirect_uri` com padrão em vez de igualdade exata; ausência de `state` e de PKCE.
- Guardar senha com hash rápido (SHA-256 puro) ou sem sal; ou usar bcrypt sem conhecer o limite de 72 bytes.
- Token de acesso com vida de dias e sem rotação do token de renovação.
- Aceitar o JWT sem checar `aud`, `iss` e a lista de algoritmos (aceitar `alg: none` ou usar a chave pública como segredo HMAC).
- Guardar token em `localStorage` sem dizer o risco de XSS.
- Chamar o IdP a cada requisição, derrubando-o sob carga.
- Revogação inexistente: nenhum plano para "demitiram o funcionário agora".
- Não regenerar o identificador de sessão após o login (fixação de sessão).
- Esquecer limite de taxa e mensagens de erro genéricas no login (enumeração de usuários e preenchimento de credenciais).

## Follow-ups do entrevistador

- **Como o logout funciona no SSO?** → Há várias sessões: a do IdP e a de cada aplicação. O logout encerra a do IdP, revoga os tokens de renovação, e notifica as aplicações por canal de fundo (back-channel) para destruir as sessões delas; tokens de acesso já emitidos morrem em até 10 min, ou antes pela lista de negados.
- **Como funciona SSO entre domínios diferentes?** → A sessão do IdP fica no domínio do IdP; cada aplicação, de qualquer domínio, redireciona ao IdP e recebe o código. Não depende de compartilhar cookie entre domínios, ao contrário de SSO por cookie de domínio pai.
- **Um serviço interno chamando outro, sem usuário?** → Credenciais de máquina (`client_credentials` com escopos mínimos, ou identidade de carga de trabalho com mTLS), tokens curtos; para ações em nome do usuário, propague o token ou use troca de token com audiência restrita.
- **Como lidar com enterprise (SAML/SCIM)?** → O IdP atua como *service provider* de IdPs corporativos (federação): mapeia `(provedor, sub_externo)` para `user_id` em `identidades_externas`; SCIM provisiona e desprovisiona contas.
- **Como migrar de hash antigo para Argon2id sem pedir redefinição?** → No login bem-sucedido, o sistema recalcula o hash no algoritmo novo e substitui; para quem não entra, envolva o hash antigo no novo (hash de hash) numa migração em lote.
- **Como detectar token de renovação roubado?** → Rotação com reuso detectado: a segunda apresentação do mesmo token invalida a família; atacante e vítima caem e o usuário reautentica.
- **Qual a vida do código de autorização?** → Curta (a RFC 6749 recomenda no máximo 10 minutos; aqui, 60 s) e de uso único; se reutilizado, nega e revoga os tokens gerados a partir dele.

## Ligações com o Atlas

- [Autenticação federada e logon único](../../assuntos/identidade-e-acesso/14-autenticacao-federada-e-logon-unico.md): sessão central, OIDC, SAML e login por provedor externo.
- [Autorização delegada](../../assuntos/identidade-e-acesso/13-autorizacao-delegada.md): OAuth 2.0, código com PKCE, escopos e consentimento.
- [Tokens de acesso](../../assuntos/identidade-e-acesso/10-tokens-de-acesso.md): JWT vs opaco, claims, audiência e validação local.
- [Renovação e revogação de credenciais](../../assuntos/identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais.md): rotação de refresh token, reuso e lista de negados.
- [Sessões](../../assuntos/identidade-e-acesso/09-sessoes.md): identificador, cookies, timeouts e fixação de sessão.
- [Autenticação por senha](../../assuntos/identidade-e-acesso/03-autenticacao-por-senha.md): Argon2id, sal, pepper e migração de hash.
- [Arquitetura de decisão de autorização](../../assuntos/identidade-e-acesso/20-arquitetura-de-decisao-de-autorizacao.md): PDP, PEP, cache de decisão e políticas versionadas.
- [Provedor de identidade: construir ou adotar](../../assuntos/identidade-e-acesso/15-provedor-de-identidade-construir-ou-adotar.md): critérios para comprar em vez de construir.

## Referências

**Artigos/papers**
- IETF, RFC 6749, "The OAuth 2.0 Authorization Framework" — https://datatracker.ietf.org/doc/html/rfc6749 — embasa: papéis (dono do recurso, cliente, servidor de autorização, servidor de recurso), fluxo de código de autorização, validade e uso único do código, token de renovação, `redirect_uri` e `state`.
- IETF, RFC 7636, "Proof Key for Code Exchange (PKCE)" — https://datatracker.ietf.org/doc/html/rfc7636 — embasa: `code_verifier`, `code_challenge` com `S256`, ataque de interceptação do código.
- IETF, RFC 9700, "Best Current Practice for OAuth 2.0 Security" — https://datatracker.ietf.org/doc/html/rfc9700 — embasa: PKCE obrigatório para clientes públicos, `redirect_uri` por igualdade exata, fim do fluxo implícito e da concessão por senha, rotação ou vínculo do token de renovação, restrição de audiência e privilégio.
- IETF, RFC 8725, "JSON Web Token Best Current Practices" — https://datatracker.ietf.org/doc/html/rfc8725 — embasa: lista fixa de algoritmos, tratamento de `none`, validação de `iss` e `aud`, tipagem explícita, validação de `kid`.
- OpenID Foundation, "OpenID Connect Core 1.0" — https://openid.net/specs/openid-connect-core-1_0.html — embasa: ID token (`iss`, `sub`, `aud`, `exp`, `nonce`), fluxo de código com escopo `openid`, diferença entre OIDC e OAuth, endpoint UserInfo.

**Sites/guias de referência**
- OWASP, *Password Storage Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — embasa: Argon2id com 19 MiB, 2 iterações e paralelismo 1, PBKDF2 com 600.000 iterações para FIPS, limite de 72 bytes do bcrypt, sal e pepper.
- OWASP, *Session Management Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — embasa: entropia do identificador, `HttpOnly`/`Secure`/`SameSite`/`__Host-`, timeouts de ociosidade e absoluto no servidor, renovação do identificador em mudança de privilégio, invalidação no logout.
