---
categoria: conceituais
slug: autenticacao-vs-autorizacao-oauth2-jwt
titulo: "Qual a diferença entre autenticação e autorização, e como funcionam OAuth2 e JWT?"
dificuldade: pleno
frequencia: alta
atlas: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/13-autorizacao-delegada, identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/16-fundamentos-de-autorizacao, identidade-e-acesso/12-autenticacao-por-tipo-de-cliente, identidade-e-acesso/23-propagacao-de-identidade-entre-servicos]
---

# Qual a diferença entre autenticação e autorização, e como funcionam OAuth2 e JWT?

## Pergunta

Qual a diferença entre autenticação e autorização? Onde entram OAuth 2.0 e JWT, e como você os usaria para proteger uma API consumida por um aplicativo web e um aplicativo móvel?

## Resposta em 30 segundos

**Autenticação** responde "quem é você?"; **autorização** responde "o que você pode fazer aqui?". São etapas diferentes e, em geral, feitas por componentes diferentes. **OAuth 2.0** é um *framework de autorização delegada*: permite que um aplicativo (cliente) obtenha acesso limitado a uma API em nome do usuário, sem receber a senha dele, por meio de um **token de acesso** com escopo e prazo. OAuth, sozinho, **não é um protocolo de autenticação**; quem acrescenta identidade é o **OpenID Connect (OIDC)**, que emite um **ID Token**. **JWT** é só um **formato** de token: três partes (cabeçalho, claims, assinatura) em base64url; serve de ID Token, e muitas vezes de token de acesso. Meu desenho padrão: **OIDC com fluxo de código de autorização + PKCE** contra um provedor de identidade, **tokens de acesso curtos** validados pela API (assinatura, emissor, audiência, expiração) e **autorização aplicada na API**, com escopos para o grosso e regras de domínio para o fino.

## Solução recomendada

**Escolha: delegar autenticação a um provedor de identidade via OIDC (código de autorização + PKCE), usar tokens de acesso curtos com audiência restrita, validar tudo na API e decidir autorização no servidor de recursos.**

**1. As duas perguntas separadas.**
- **Autenticação (AuthN)**: provar identidade (senha, passkey, MFA, certificado). Resultado: "esta é a conta X, autenticada às 10h por MFA".
- **Autorização (AuthZ)**: decidir se a identidade (ou o aplicativo agindo por ela) pode executar a ação sobre o recurso. Resultado: permitir ou negar, com base em papéis, atributos, relações ou escopos.
- Erro clássico: tratar "tem um token válido" como "pode fazer isto". O token diz que alguém emitiu algo; a decisão sobre aquele recurso específico (por exemplo, o pedido 42 é desse usuário?) é da API.

**2. Os papéis do OAuth 2.0 (RFC 6749).**
- **Dono do recurso**: o usuário.
- **Cliente**: o aplicativo que quer acessar a API.
- **Servidor de autorização**: autentica o usuário, obtém consentimento e emite tokens.
- **Servidor de recursos**: a API; aceita requisições com token de acesso.
- **Escopo**: lista de permissões pedidas e concedidas (`pedidos:ler`), que limita o que o token faz.
- **Token de acesso**: credencial de curta duração para chamar a API. **Token de renovação** (*refresh*): credencial opcional, enviada só ao servidor de autorização, para obter novos tokens de acesso.

**3. O fluxo que eu uso: código de autorização com PKCE.**
1. O cliente gera um `code_verifier` aleatório e calcula o `code_challenge` (SHA-256, método `S256`).
2. Redireciona o navegador ao servidor de autorização com `client_id`, `scope`, `redirect_uri`, `state` e o `code_challenge`.
3. O usuário se autentica no servidor de autorização (aqui acontece a autenticação, inclusive MFA) e consente.
4. O servidor redireciona de volta com um **código** de curta vida.
5. O cliente troca o código no endpoint de token enviando o `code_verifier`; o servidor confere contra o *challenge*. Recebe ID Token, token de acesso e, se aplicável, token de renovação.
6. O cliente chama a API com `Authorization: Bearer <token de acesso>`.

O PKCE (RFC 7636) liga o código ao cliente que o pediu: quem intercepta o código (por exemplo, outro aplicativo registrado no mesmo esquema de URL) não consegue resgatá-lo sem o `code_verifier`. A RFC 9700 (práticas de segurança atuais) exige PKCE para clientes públicos e o recomenda para os confidenciais, desaconselha o fluxo implícito, **remove** a concessão por senha do dono do recurso (o cliente passa a conhecer a senha do usuário, e isso é vedado), manda comparar `redirect_uri` por igualdade exata e pede tokens de renovação de clientes públicos protegidos por rotação ou vínculo ao remetente.

```mermaid
sequenceDiagram
    autonumber
    participant U as Usuário (navegador)
    participant C as Cliente (app web/móvel)
    participant A as Servidor de autorização / OIDC
    participant R as API (servidor de recursos)
    C->>C: gera code_verifier e code_challenge (S256)
    C->>U: redireciona para /authorize (scope=openid pedidos:ler, state, challenge)
    U->>A: autentica (senha, passkey, MFA) e consente
    A-->>C: redireciona com code
    C->>A: POST /token (code, code_verifier)
    A-->>C: ID Token + access token (+ refresh token)
    C->>R: GET /pedidos  Authorization: Bearer access token
    R->>R: valida assinatura, iss, aud, exp, escopo e regra de domínio
    R-->>C: 200 ou 403
```

**4. OIDC: onde nasce a autenticação.** O OpenID Connect é uma camada de identidade sobre o OAuth 2.0. O cliente pede o escopo `openid` e recebe um **ID Token**, um JWT assinado com, entre outros, `iss` (emissor), `sub` (identificador estável do usuário), `aud` (o `client_id` do cliente), `exp`, `iat` e `nonce` (anti-replay, conferido pelo cliente). O cliente valida emissor, audiência, assinatura, expiração e `nonce`. O ID Token é para **o cliente** saber quem entrou; **não** se envia à API como credencial de acesso. Dados adicionais vêm do endpoint *UserInfo*, usando o token de acesso.

**5. JWT: o formato, não o protocolo.** Um JWT (RFC 7519) é `base64url(cabeçalho).base64url(claims).assinatura`. Claims registradas: `iss`, `sub`, `aud`, `exp`, `nbf`, `iat`, `jti`. Assinado (JWS) é **legível por qualquer um**, só protegido contra adulteração; cifrado (JWE) esconde o conteúdo. Consequências práticas:
- Nunca coloque segredo ou dado sensível num JWT apenas assinado.
- A API **não deve confiar no conteúdo antes de verificar a assinatura** com a chave pública do emissor (obtida do conjunto de chaves publicado, JWKS).
- As boas práticas da RFC 8725: fixar a lista de algoritmos aceitos (e uma chave por algoritmo), **rejeitar `alg: none`**, validar `iss` e `aud` e usar o cabeçalho `typ` para distinguir tipos de token e evitar substituição de um tipo pelo outro.

**6. Validação na API (esqueleto TypeScript, biblioteca `jose`).**

```typescript
import { createRemoteJWKSet, jwtVerify } from "jose";

const jwks = createRemoteJWKSet(new URL("https://idp.exemplo.com/.well-known/jwks.json"));

export async function autenticarRequisicao(authorization: string | undefined) {
  const token = authorization?.replace(/^Bearer /, "");
  if (!token) throw new Error("401: token ausente");
  const { payload } = await jwtVerify(token, jwks, {
    issuer: "https://idp.exemplo.com",
    audience: "api-pedidos",     // esta API; token emitido para outra audiência é rejeitado
    algorithms: ["RS256"],       // lista fixa; nunca aceitar o que o token declarar
  });
  return { usuarioId: payload.sub as string, escopos: String(payload.scope ?? "").split(" ") };
}

export function exigirEscopo(escopos: string[], necessario: string) {
  if (!escopos.includes(necessario)) throw new Error("403: escopo insuficiente");
}
// Escopo é o teto; a regra de domínio ("este pedido é seu?") ainda roda no serviço.
```

**7. Autorização na API, em duas camadas.** (a) **Escopo** do token como piso grosso ("este aplicativo pode ler pedidos"). (b) **Regra de domínio** no serviço, com base na identidade (`sub`) e no recurso (papéis, atributos, relação dono-recurso). Os escopos dizem o que o *aplicativo* pode fazer em nome do usuário; não substituem o controle de acesso sobre cada recurso.

**8. Tempo de vida, renovação e revogação (escolhas de projeto).**
- Token de acesso de vida curta (minutos): limita o estrago de um vazamento. Token de renovação com **rotação** (cada uso emite um novo e invalida o anterior; reuso de um antigo derruba a cadeia).
- JWT autocontido não é revogável antes do `exp` sem estado adicional. Se precisar de revogação imediata, use lista de revogação consultada pela API, tokens opacos com introspecção no servidor de autorização ou prazos ainda menores. Escolha pelo risco: operações de dinheiro justificam consulta online; leitura de catálogo, não.
- Restrinja a **audiência** de cada token a uma API; a RFC 9700 recomenda também vincular tokens ao remetente (mTLS ou DPoP) para que token roubado valha menos.

**9. Qual concessão para qual cliente.**
- Aplicativo web com servidor, SPA e aplicativo móvel: **código de autorização + PKCE**.
- Serviço chamando serviço, sem usuário: **credenciais do cliente** (*client credentials*) com segredo ou certificado.
- Evitar: fluxo implícito (o token vai no fragmento da URL) e concessão por senha (o cliente vê a senha).

## Exemplo

Aplicativo móvel de um banco acessa a API de extratos.

- O usuário toca em "Entrar": o app abre o navegador do sistema no provedor de identidade (OIDC + PKCE). O provedor pede senha e segundo fator e mostra o consentimento ("ver extrato").
- O app recebe um **ID Token** (usado só para exibir "Olá, Maria" e guardar o `sub`) e um **token de acesso** de 10 minutos com `aud=api-extratos` e `scope=extrato:ler`, mais um token de renovação rotativo guardado no armazenamento seguro do dispositivo.
- A API de extratos valida assinatura, `iss`, `aud` e `exp`, exige o escopo `extrato:ler` e só devolve contas cujo titular é o `sub` do token. Se o app tentar `GET /contas/999/extrato` de outra pessoa, recebe `403`, mesmo com token perfeito.
- Aos 10 minutos o app troca o token de renovação por um novo par; o antigo deixa de valer. Se o celular for roubado, o usuário revoga as sessões no provedor e a cadeia de renovação morre; o token de acesso em mãos do ladrão ainda vale até expirar, o que é aceito pelo prazo curto.

## Quando usar e quando evitar

- **Use OAuth 2.0/OIDC** com provedor de identidade quando há vários clientes (web, móvel, parceiros), login único, delegação a terceiros ou necessidade de MFA e passkeys sem reimplementar. **Use JWT** como token de acesso quando as APIs precisam validar localmente sem chamar o provedor a cada requisição.
- **Evite JWT como sessão de navegador "por padrão"**: para um único site com um único backend, cookie de sessão com identificador opaco, `HttpOnly`, `Secure` e `SameSite`, guardado no servidor, é mais simples e revogável na hora.
- **Evite construir seu próprio servidor de autorização** sem necessidade: erros de implementação são caros. Adote um produto ou serviço consolidado.
- **Evite OAuth "sem OIDC" para login**: usar o token de acesso como prova de login confunde audiência e finalidade.
- **Evite colocar permissões detalhadas dentro do token** que mudam com frequência (lista de milhares de recursos): infla o token e envelhece rápido; decida no servidor.

## Pegadinhas

- **OAuth não autentica.** O cliente recebe um token, mas não aprende quem autorizou nem se o usuário ainda está presente. Autenticação vem do OIDC (ID Token). Tratar o token de acesso como prova de login é o erro clássico: o token é destinado à API, pode ter sido emitido sem usuário presente e pode ser reutilizado por outro cliente se a audiência não for conferida.
- **JWT assinado não é secreto**: qualquer um decodifica o payload. Assinatura garante integridade e origem, não confidencialidade.
- **`alg: none` e confusão de algoritmo**: configure a lista de algoritmos no verificador; nunca confie no cabeçalho do token para escolher.
- **Validar só a assinatura não basta**: `iss`, `aud` e `exp` (e `nbf`) fazem parte da validação. Token válido emitido para outra API não deve ser aceito.
- **Token de acesso não é ID Token**: finalidades e audiências diferentes; a API aceita o primeiro, o cliente consome o segundo.
- **Escopo não é permissão sobre o recurso**: um token com `pedidos:ler` não autoriza ler o pedido de outro usuário.
- **Revogação de JWT**: autocontido significa que a API não consulta o emissor; sem estado extra, vale até expirar.
- **`redirect_uri` com curinga ou prefixo** abre redirecionamento aberto e vazamento de código; a RFC 9700 manda comparação exata.
- **Armazenar tokens em `localStorage`** expõe a ataques de XSS (escolha de projeto: prefira cookies `HttpOnly` mediados por um backend do próprio aplicativo web).

## Follow-ups do entrevistador

- **Por que PKCE se meu cliente tem segredo?** → Clientes públicos (móvel, SPA) não conseguem guardar segredo; o PKCE protege contra interceptação do código. A RFC 9700 recomenda também para clientes confidenciais.
- **Qual a diferença entre OAuth 2.0 e OIDC?** → OAuth entrega acesso delegado a APIs; OIDC acrescenta identidade (ID Token, escopo `openid`, UserInfo, descoberta) por cima.
- **Como a API sabe que o token é legítimo?** → Verifica a assinatura com a chave pública do emissor (JWKS), confere `iss`, `aud`, `exp` e `nbf`, e o escopo. Se o token for opaco, consulta o endpoint de introspecção.
- **Como invalidar um JWT já emitido?** → Não dá sem estado: use prazo curto, lista de revogação consultada pela API ou token opaco com introspecção. Para sessões, revogue o token de renovação.
- **Onde guardar o token de acesso em SPA?** → Preferir um backend do próprio aplicativo (BFF) que guarda os tokens e emite cookie de sessão `HttpOnly` ao navegador; guardar em memória é a alternativa menos exposta que `localStorage`.
- **Como um serviço chama outro em nome do usuário?** → Repassar o token com audiência adequada ou trocar por um token específico do serviço de destino (restringindo audiência e escopo); para chamadas sem usuário, credenciais do cliente.
- **RBAC ou ABAC?** → RBAC resolve quando papéis descrevem bem o acesso; ABAC (atributos do usuário, do recurso e do contexto) quando a regra depende de condições como dono, região e horário. Muitas vezes se combinam.

## Ligações com o Atlas

- [Fundamentos de identidade e acesso](../../assuntos/identidade-e-acesso/01-fundamentos-de-identidade-e-acesso.md): vocabulário e a separação entre identificar, autenticar e autorizar.
- [Tokens de acesso](../../assuntos/identidade-e-acesso/10-tokens-de-acesso.md): formatos, opacos versus autocontidos e validação.
- [Renovação e revogação de credenciais](../../assuntos/identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais.md): rotação de refresh tokens e revogação.
- [Autorização delegada](../../assuntos/identidade-e-acesso/13-autorizacao-delegada.md): o modelo do OAuth 2.0 e consentimento.
- [Autenticação federada e logon único](../../assuntos/identidade-e-acesso/14-autenticacao-federada-e-logon-unico.md): onde o OIDC entra.
- [Fundamentos de autorização](../../assuntos/identidade-e-acesso/16-fundamentos-de-autorizacao.md): papéis, atributos e decisão na API.
- [Autenticação por tipo de cliente](../../assuntos/identidade-e-acesso/12-autenticacao-por-tipo-de-cliente.md): web, SPA, móvel e serviço a serviço.
- [Propagação de identidade entre serviços](../../assuntos/identidade-e-acesso/23-propagacao-de-identidade-entre-servicos.md): como a identidade atravessa chamadas internas.

## Referências

**Artigos/papers**
- IETF, RFC 6749, "The OAuth 2.0 Authorization Framework" — https://datatracker.ietf.org/doc/html/rfc6749 — embasa: papéis, fluxo de código de autorização, escopo, token de acesso e de renovação, tipos de concessão.
- IETF, RFC 9700, "Best Current Practice for OAuth 2.0 Security" — https://datatracker.ietf.org/doc/html/rfc9700 — embasa: PKCE, fim do fluxo implícito e da concessão por senha, `redirect_uri` exato, tokens de renovação protegidos, restrição de audiência e tokens vinculados ao remetente.
- IETF, RFC 7636, "Proof Key for Code Exchange" — https://datatracker.ietf.org/doc/html/rfc7636 — embasa: ameaça de interceptação do código, `code_verifier`, `code_challenge` e `S256`.
- IETF, RFC 7519, "JSON Web Token" — https://datatracker.ietf.org/doc/html/rfc7519 — embasa: estrutura, claims registradas, JWS versus JWE e regras de validação.
- IETF, RFC 8725, "JSON Web Token Best Current Practices" — https://datatracker.ietf.org/doc/html/rfc8725 — embasa: verificação de algoritmo, rejeição de `none`, validação de `iss` e `aud` e tipagem explícita.

**Sites/guias de referência**
- OpenID Foundation, "OpenID Connect Core 1.0" — https://openid.net/specs/openid-connect-core-1_0.html — embasa: OIDC como camada de identidade, escopo `openid`, claims e validação do ID Token, UserInfo.
- OAuth.net, "End User Authentication with OAuth 2.0" — https://oauth.net/articles/authentication/ — embasa: distinção entre delegação e autenticação, erros ao usar o token de acesso como prova de login e o papel do ID Token.
- panva, documentação da biblioteca `jose`, função `jwtVerify` — https://github.com/panva/jose/blob/main/docs/jwt/verify/functions/jwtVerify.md — embasa: uso de `jwtVerify` com conjunto de chaves remoto e as opções `issuer` e `audience` do esqueleto de validação.
