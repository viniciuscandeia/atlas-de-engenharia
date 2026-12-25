---
assunto: identidade-e-acesso
topico: autorizacao-delegada
resumo: "Como conceder a um cliente acesso limitado a recursos em nome do dono, sem compartilhar credenciais: papéis, fluxo de código com PKCE, credenciais do cliente, escopos, consentimento, redirecionamento, ataques e perfis de alta segurança."
quando_ler: "ao desenhar ou consumir uma API que terceiros ou apps próprios acessam em nome de um usuário, ao definir escopos e telas de consentimento, ao escolher o fluxo para cada tipo de cliente ou ao decidir operar um servidor de autorização próprio"
relacionados: [identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/12-autenticacao-por-tipo-de-cliente, identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/15-provedor-de-identidade-construir-ou-adotar, identidade-e-acesso/16-fundamentos-de-autorizacao, identidade-e-acesso/22-identidade-de-cargas-de-trabalho, identidade-e-acesso/23-propagacao-de-identidade-entre-servicos, identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina, identidade-e-acesso/28-antipadroes-e-criterios-de-escolha-em-identidade-e-acesso]
---
# Autorização delegada

Fora de escopo, com link: autenticação do usuário final e logon único em [14](./14-autenticacao-federada-e-logon-unico.md); formato e validação do token em [10](./10-tokens-de-acesso.md); contrato e documentação da API protegida em [apis-e-contratos](../apis-e-contratos/). Renovação e revogação em [11](./11-renovacao-e-revogacao-de-credenciais.md).

## Conceitos

**Problema.** Um cliente (app, site, integração) precisa agir sobre dados de um usuário em outro sistema. Pedir a senha do usuário ao cliente dá acesso total, irrevogável isoladamente e sem trilha por cliente. A autorização delegada troca a senha por uma concessão limitada, revogável e atribuível a um cliente específico. OAuth é o protocolo de referência; o modelo vale para qualquer desenho equivalente.

**Papéis.**

- **Dono do recurso**: quem pode conceder acesso (normalmente o usuário final).
- **Cliente**: aplicação que pede acesso. Não é o usuário e não é "o app do usuário" no sentido de confiança.
- **Servidor de autorização (SA)**: autentica o dono, colhe o consentimento e emite tokens. Pode ser o mesmo sistema que o servidor de recursos ou um serviço separado.
- **Servidor de recursos (SR)**: a API protegida. Aceita tokens e aplica o que o token permite.

**Concessão (grant).** Registro no SA: "o dono D autorizou o cliente C a fazer as ações A sobre os recursos R". Tokens de acesso e de renovação são derivados da concessão. Revogar a concessão invalida tudo que derivou dela.

**Tipos de cliente.**

- **Confidencial**: consegue guardar credencial própria (servidor de aplicação, serviço de retaguarda).
- **Público**: não consegue (app nativo, aplicação de navegador). Qualquer segredo embutido é extraível.
- Um mesmo identificador de cliente não deve valer como dois tipos.

**Canal de frente e canal de retaguarda.** O canal de frente passa pelo agente do usuário (navegador): é observável, manipulável e deixa rastros em histórico, logs e cabeçalhos. O canal de retaguarda é conexão direta cliente-SA, com autenticação do cliente. Princípio de desenho: pelo canal de frente trafegam só referências e códigos de uso único; segredos e tokens trafegam pela retaguarda.

**Fluxo de código de autorização (referência).**

1. Cliente gera, por transação, um segredo de prova (verificador) e seu resumo (desafio), e um valor de estado ligado ao agente do usuário.
2. Cliente redireciona o usuário ao SA com tipo de resposta "código", identificador do cliente, URI de redirecionamento, escopos, estado, desafio e método do desafio.
3. SA autentica o usuário (ver [14](./14-autenticacao-federada-e-logon-unico.md)), exibe o consentimento e redireciona ao cliente com código curto de uso único, o estado e o identificador do emissor.
4. Cliente confere estado e emissor, depois troca o código pela retaguarda, apresentando o verificador (e sua credencial, se confidencial).
5. SA confere que o resumo do verificador bate com o desafio guardado com o código, que o código é novo e que a URI é idêntica à da requisição inicial; emite os tokens.

**Prova de posse do código (PKCE).** O código sozinho não basta para resgatar tokens: quem o resgata precisa do verificador, que só o cliente originador conhece. Isso neutraliza código interceptado (app malicioso, log, histórico) e injeção de código. O método de resumo por hash é o único que não expõe o verificador na requisição; o método "simples" só existe por compatibilidade.

**Credenciais do cliente (grant sem usuário).** O cliente obtém token em nome próprio, sem dono do recurso. Serve a serviço-a-serviço e tarefas de retaguarda. Não há consentimento. Ver [22](./22-identidade-de-cargas-de-trabalho.md) e [24](./24-chaves-de-api-e-credenciais-de-maquina.md).

**Fluxos para dispositivos sem navegador ou sem teclado.** O dispositivo exibe um código curto; o usuário o digita em outro aparelho e aprova; o dispositivo consulta o SA até receber a decisão. Exige código de usuário de alta entropia relativa, expiração curta, limite de tentativas e consulta com intervalo mínimo.

**Fluxos obsoletos.**

- **Implícito** (token na resposta de frente): token em fragmento de URI vaza por histórico, referenciador, extensões e injeção; não há autenticação do cliente nem prova de posse; não permite renovação segura. Substituído por código com PKCE.
- **Credenciais de senha do dono** (cliente coleta a senha e a troca por token): reintroduz o problema original, treina o usuário a digitar senha em terceiros, impede MFA e logon federado. Proibido.

**Registro e autenticação de clientes.** O registro fixa tipo, URIs de redirecionamento, escopos permitidos, método de autenticação e metadados exibíveis no consentimento. A autenticação de cliente confidencial no canal de retaguarda deve preferir métodos assimétricos (assinatura com chave privada do cliente ou TLS mútuo) a segredo compartilhado. Identificador de cliente não é segredo e não autentica.

**Escopo.** Cadeia definida pelo SA que nomeia um subconjunto de ações/recursos. Concedido pode diferir de solicitado; o SA informa o concedido. Escopo é limite de teto: o token nunca pode fazer mais do que o dono pode, e o escopo não substitui a decisão de autorização do SR sobre o recurso concreto (ver [16](./16-fundamentos-de-autorizacao.md)).

**Consentimento.** Decisão informada do dono sobre o que o cliente pode fazer. Pode ser dispensada por política quando o cliente é de confiança plena do mesmo operador (primeira parte) ou quando o administrador da organização pré-aprova; nesses casos a dispensa é decisão registrada, não omissão.

**Audiência e recurso.** O cliente pode indicar em qual SR pretende usar o token. O SA restringe o token a essa audiência, e o SR rejeita tokens que não lhe foram destinados. Evita que um SR comprometido reutilize tokens em outro.

**Autorização rica e requisições empurradas.**

- *Pushed authorization requests*: o cliente envia os parâmetros da autorização pela retaguarda, autenticado, e recebe uma referência opaca de uso único e vida curta; o redirecionamento de frente carrega só o identificador do cliente e a referência. Ganha integridade, confidencialidade e rejeição precoce.
- *Autorização rica*: parâmetro estruturado (lista de objetos com tipo, locais, ações, tipos de dado, identificador, privilégios) para pedidos que "escopo" não expressa, como "pagar até X ao beneficiário Y". Escopo e detalhes estruturados podem coexistir; o consentimento exibe o conjunto e o dono pode aprovar parte.

**Ataques e controles (visão geral).**

| Ataque | Controle |
|---|---|
| Injeção/interceptação de código | PKCE com hash, código de uso único e curto, URI idêntica na troca |
| Redirecionamento para URI do atacante | Comparação exata de string com URI registrada, sem curinga, sem redirecionador aberto |
| CSRF no retorno | PKCE reforçado por estado de uso único ligado ao agente do usuário |
| Confusão entre servidores de autorização (mix-up) | Conferir emissor na resposta contra o armazenado por transação |
| Vazamento por referenciador/log | Parâmetros sensíveis fora da URL (requisição empurrada), sem recursos de terceiros nas páginas do SA |
| Reuso de token roubado | Token restrito por audiência e preso ao remetente |
| Clickjacking na tela de consentimento | Proibir enquadramento por política de conteúdo |
| Credencial do usuário reenviada em redirecionamento | Redirecionar com status que não preserva método e corpo |
| Falsificação de cliente | Autenticar clientes confidenciais; mostrar identidade verificável no consentimento |

## Regras

1. **DEVE** usar fluxo de código de autorização com PKCE (hash) para todo cliente que age em nome de um usuário: público e, por padrão, confidencial. Porque: código só é útil a quem prova o verificador; cobre injeção, interceptação e boa parte do CSRF.
2. **DEVE** (no SA) impor PKCE: recusar troca com verificador quando a requisição inicial não trouxe desafio, e exigir verificador quando trouxe. Porque: sem isso o atacante simplesmente omite o desafio (ataque de rebaixamento).
3. **DEVE** (no SA) comparar a URI de redirecionamento por igualdade exata de string com valor registrado (única tolerância: porta variável em loopback de app nativo) e repetir a verificação na troca do código. Porque: correspondência parcial ou por padrão vira vazamento de código via redirecionador aberto.
4. **DEVE** (no SA) mostrar erro ao usuário, sem redirecionar, quando identificador de cliente ou URI forem inválidos. Porque: redirecionar o transforma em redirecionador aberto.
5. **DEVE** exigir HTTPS nas URIs de redirecionamento, exceto loopback e esquemas privados de app nativo. Porque: o código passa por elas.
6. **DEVE NÃO** (proibido) usar o fluxo de senha do dono do recurso. Porque: expõe a senha ao cliente e impede MFA e federação.
7. **DEVE NÃO** emitir token de acesso diretamente na resposta de frente (fluxo implícito). Porque: tokens em URI vazam e não têm prova de posse.
8. **DEVE** emitir códigos de autorização de uso único, vida de segundos (alvo de 60 s no máximo; teto histórico de 10 min) e ligados a cliente, URI, dono, desafio e escopos; ao detectar segundo resgate, rejeitar e revogar o que derivou do primeiro. Porque: reduz a janela e revela roubo.
9. **DEVE** gerar o verificador por transação, com aleatoriedade criptográfica (cerca de 256 bits; 43 a 128 caracteres), e jamais reutilizar nem derivar de dados previsíveis. Porque: a segurança do PKCE é a imprevisibilidade do verificador.
10. **DEVE** usar valor de estado imprevisível, de uso único, ligado ao agente do usuário (cookie ou sessão), quando o SA não for confirmadamente capaz de impor PKCE; e invalidá-lo após o uso. Porque: sem proteção contra CSRF o atacante injeta código próprio na sessão da vítima.
11. **DEVE** (no cliente) falar com mais de um SA somente com defesa contra mix-up: guardar o emissor esperado por transação e comparar com o emissor devolvido na resposta (incluindo respostas de erro); abortar se divergir. Porque: um SA hostil pode receber códigos destinados a outro.
12. **DEVE** autenticar clientes confidenciais no canal de retaguarda; preferir assinatura com chave privada ou TLS mútuo a segredo compartilhado. Porque: segredo compartilhado vaza com mais facilidade e não prova posse.
13. **DEVE NÃO** emitir segredo a cliente público nem tratá-lo como autenticação. Porque: segredo embutido em app distribuído é extraível por qualquer um.
14. **DEVE** restringir tokens ao mínimo: escopos consentidos, recursos consentidos e audiência específica; o SR rejeita token não destinado a ele. Porque: limita o dano de vazamento e de SR comprometido.
15. **DEVERIA** ligar tokens ao remetente (prova de posse por chave do cliente) para APIs sensíveis, e exigir isso na alta segurança. Porque: token de portador roubado serve a qualquer um.
16. **DEVE** (cliente) nunca enviar token de acesso em parâmetro de URL; usar cabeçalho de autorização. Porque: URLs são registradas em logs, histórico e referenciadores.
17. **DEVE** (SA) impedir enquadramento das telas de autorização e consentimento por política de conteúdo, com lista de origens permitidas por cliente quando necessário. Porque: clickjacking induz consentimento.
18. **DEVE** (SA) não redirecionar com status que preserva método e corpo quando a requisição pode conter credenciais do usuário; usar o status "ver outro". Porque: o corpo com a senha seria reenviado ao cliente.
19. **DEVE NÃO** incluir scripts, imagens ou links de terceiros nas páginas de autorização e de resposta do cliente. Porque: o cabeçalho de referência vazaria código e estado.
20. **DEVE** em cada concessão registrar cliente, dono, escopos, audiência, data e origem do consentimento, com listagem e revogação pelo dono. Porque: sem isso o consentimento não é gerenciável nem auditável.
21. **DEVE** definir escopos por capacidade de negócio (recurso e operação), em número pequeno, com nomes estáveis e descrições legíveis por leigos; separar leitura de escrita e isolar o que é sensível, destrutivo ou faturável em escopo próprio. Porque: consentimento ilegível é aprovado sem leitura.
22. **DEVE** verificar escopo no SR em cada operação e responder "proibido por escopo insuficiente" distinto de "não autenticado". Porque: escopo no token sem checagem é decoração.
23. **DEVERIA** pedir escopo incremental, no momento em que a funcionalidade é usada, e não tudo no primeiro acesso. Porque: eleva a compreensão e a taxa de aprovação, e reduz o privilégio ocioso.
24. **DEVERIA** publicar metadados do SA (emissor, endpoints, métodos suportados, suporte a PKCE e ao parâmetro de emissor). Porque: evita configuração manual divergente e habilita validação do emissor.
25. **DEVE** (SA) escolher se emite token de renovação por avaliação de risco; para clientes públicos, renovação com rotação ou ligada ao remetente; token de renovação preso aos escopos e recursos consentidos. Detalhes em [11](./11-renovacao-e-revogacao-de-credenciais.md). Porque: token de longa vida em app público é o alvo mais valioso.
26. **DEVE** em app nativo usar o navegador do sistema (ou componente equivalente com barra de endereço e cookies compartilhados), nunca visão web embutida própria. Porque: o usuário não consegue verificar onde digita credenciais e o app as vê.
27. **DEVERIA** usar requisição empurrada quando houver parâmetros sensíveis, longos ou que exijam integridade (alta segurança, pagamentos, autorização rica). Porque: protege os parâmetros do agente do usuário e valida o cliente antes de qualquer interação.
28. **DEVE** em autorização rica definir cada tipo de detalhe com nome colisão-resistente, validar no SA e fazer o SR reaplicar a restrição concedida. Porque: o SR é quem executa; detalhe que ele ignora não limita nada.
29. **EVITAR** aceitar registro dinâmico aberto de clientes sem moderação. Porque: permite falsificar identidade exibida no consentimento e abusar de recursos do SA.
30. **EVITAR** informações de identidade do cliente fornecidas pelo próprio cliente (nome, logotipo, URL) sem verificação no consentimento. Porque: o atacante se passa por cliente confiável.
31. **EVITAR** permitir que o cliente influencie seu identificador ou alegações que se confundam com as de um dono do recurso. Porque: token de cliente poderia ser tomado por token de usuário no SR.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Cliente age por um usuário, com navegador (web, servidor de aplicação) | Código + PKCE; autenticação de cliente assimétrica no retorno | — |
| Aplicação de navegador sem camada de servidor própria | Código + PKCE como cliente público; tokens de curta vida; considerar intermediário de servidor que guarda tokens (padrão de proxy) | Evitar guardar token de renovação no navegador sem rotação |
| App nativo | Código + PKCE no navegador do sistema; redirecionamento por link verificado do SO ou esquema privado ou loopback | Nunca visão web embutida |
| Dispositivo sem navegador/teclado | Fluxo de dispositivo | Se houver navegador no dispositivo, código + PKCE |
| Serviço sem usuário | Credenciais do cliente com autenticação assimétrica ([22](./22-identidade-de-cargas-de-trabalho.md)) | Para agir por usuário, usar propagação ([23](./23-propagacao-de-identidade-entre-servicos.md)) |
| Cliente é primeira parte do mesmo operador | Mesmo código + PKCE; consentimento pode ser dispensado por política registrada | Terceiros: consentimento sempre |
| Cliente em fluxo antigo (implícito ou senha) | Planejar migração para código + PKCE; bloquear no SA por configuração | Nunca implementar em sistema novo |
| Pedido que escopo não descreve (valor, beneficiário, conta específica) | Autorização rica, via requisição empurrada | Escopos finos só se a combinação for pequena e estável |
| Vários recursos com contratos distintos | Token por recurso, com audiência específica | Multi-audiência só com alta confiança entre os SR |
| Alta segurança (financeiro, saúde, dados regulados) | Perfil de alta segurança: requisição empurrada obrigatória, PKCE hash, tokens ligados ao remetente, autenticação de cliente assimétrica, emissor validado, código de até 60 s; sem rotação do token de renovação de cliente confidencial (se ela for inevitável, aceitar nova tentativa com o token antigo por tempo limitado) | Perfil básico + controles dos ataques acima |
| Precisa operar SA próprio para API pública? | Só se a API terá terceiros, múltiplos tipos de cliente, escopos e consentimento próprios que o provedor de identidade existente não cobre; avaliar adotar ([15](./15-provedor-de-identidade-construir-ou-adotar.md)) | Se só há apps próprios e usuários já num provedor, estender o provedor existente |
| API pública só para integradores B2B sem usuário final | Credenciais do cliente ou chaves ([24](./24-chaves-de-api-e-credenciais-de-maquina.md)) | Se houver acesso a dado de usuário final, voltar a código + PKCE |
| Muitos SA (multi-emissor) | Distinguir emissor por transação; URIs distintas só se o SA não devolver emissor | — |

> Nota (posição minoritária): o perfil de alta segurança desaconselha rotação de token de renovação (exceto em casos extraordinários, com janela de reutilização), preferindo token ligado ao remetente; a prática corrente geral aceita rotação para clientes públicos como alternativa à ligação. Adote ligação ao remetente quando possível e rotação quando não.

> Nota (posição minoritária): PKCE e valor de nonce de identidade são vistos como equivalentes por algumas implementações confidenciais; a posição dominante (e a mais segura) é exigir PKCE sempre e manter nonce como adicional em fluxos de identidade, sem permitir que o cliente escolha um ou outro.

## Checklist

**Ao planejar**

- [ ] Papéis mapeados: quem é dono, cliente(s), SA e SR; SA separado ou embutido?
- [ ] Tipos de cliente enumerados (confidencial, público, nativo, dispositivo, serviço) e fluxo escolhido para cada.
- [ ] Decisão registrada: construir SA, adotar ou estender o existente ([15](./15-provedor-de-identidade-construir-ou-adotar.md)).
- [ ] Modelo de escopos: lista curta, por capacidade, leitura x escrita, itens sensíveis e faturáveis isolados, descrições legíveis.
- [ ] Política de consentimento: quando exigir, quando dispensar (primeira parte, aprovação administrativa), quando pedir incremental.
- [ ] Política de registro de clientes: manual, autoatendimento moderado ou dinâmico; verificação de identidade exibida.
- [ ] Audiências definidas por SR; tokens por recurso.
- [ ] Nível de segurança por API (básico ou alto) e necessidade de requisição empurrada e ligação ao remetente.
- [ ] Vida de código, de token de acesso e de renovação definidas ([10](./10-tokens-de-acesso.md), [11](./11-renovacao-e-revogacao-de-credenciais.md)).
- [ ] Tela de gestão de concessões do dono e fluxo de revogação.
- [ ] Plano de desativação de fluxos antigos, se houver clientes legados.

**Ao revisar**

- [ ] Só fluxos permitidos habilitados; senha e implícito desligados.
- [ ] PKCE com hash exigido; rebaixamento rejeitado; código de uso único com detecção de reuso.
- [ ] Redirecionamento por igualdade exata; sem curinga; sem redirecionador aberto no SA nem no cliente; erro sem redirecionar em cliente/URI inválidos.
- [ ] Estado (ou PKCE confirmado) protege CSRF; estado de uso único e preso ao agente do usuário.
- [ ] Emissor devolvido e conferido; metadados publicados.
- [ ] Clientes confidenciais autenticados por método assimétrico; nenhum segredo em cliente público.
- [ ] Token com audiência e escopo mínimos; SR rejeita token de outra audiência e valida escopo por operação.
- [ ] Token fora de URL; nenhum log com código, token, estado ou verificador.
- [ ] Páginas do SA sem recursos de terceiros e sem enquadramento; redirecionamento sem preservar corpo.
- [ ] Consentimento mostra cliente verificado, escopos legíveis e permite recusar parte.
- [ ] Concessões listáveis e revogáveis; revogação propaga a tokens derivados.
- [ ] App nativo usa navegador do sistema.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cliente pede a senha do usuário do serviço e a usa na API | Substituir por código + PKCE |
| Token aparece na URL após o `#` ou em query | Migrar do implícito; token só em cabeçalho |
| Redirecionamento aceita prefixo, subdomínio ou curinga | Igualdade exata contra lista registrada |
| `redirect_uri` não conferida na troca do código | Exigir igualdade com a da requisição inicial |
| SA redireciona com erro para URI não validada | Exibir erro local, nunca redirecionar |
| App de navegador/nativo carrega segredo de cliente | Tratar como público; remover segredo; PKCE |
| Verificador previsível, fixo ou gerado por contador | Gerar aleatoriedade criptográfica por transação |
| PKCE só verificado se o desafio vier | Rejeitar verificador sem desafio e exigir PKCE do cliente público |
| Estado fixo, ausente ou não ligado ao navegador | Valor imprevisível, único e ligado ao agente |
| Mesmo identificador de cliente em web e nativo, com segredo | Separar registros por tipo |
| Escopo único "tudo" ou dezenas de escopos técnicos | Escopos por capacidade, poucos e descritivos |
| Consentimento só na primeira vez, sem tela de gestão | Tela de concessões com revogação |
| SR confia no escopo do token e nunca no recurso | Aplicar autorização de recurso ([16](./16-fundamentos-de-autorizacao.md)) |
| Token válido para qualquer SR (sem audiência) | Restringir audiência; SR rejeita estranhos |
| Registro dinâmico aberto com nome e logotipo livres | Moderar, verificar domínio, exibir "não verificado" |
| Código com vida de minutos, reutilizável | Segundos, uso único, revogação em reuso |
| SA comparando URI com normalização frouxa | Igualdade de string sem normalização criativa |
| Tela de consentimento em iframe sem controle | Política de conteúdo proibindo enquadramento |
| Primeiro cliente próprio dispensa consentimento sem registro | Dispensa como política registrada, só para primeira parte |
| Cliente multi-SA sem conferir emissor | Guardar e comparar emissor por transação |

## Exemplo agnóstico

Pseudocódigo do fluxo de código com PKCE, requisição empurrada e validações do SA.

```
// ---- CLIENTE: início ----
func iniciarAutorizacao(sessaoNavegador, sa, escopos):
    verificador = aleatorioSeguro(32 bytes) em base64url        // 43 caracteres
    desafio     = base64url(sha256(verificador))
    estado      = aleatorioSeguro(16 bytes)
    sessaoNavegador.guardar(estado, verificador, emissorEsperado = sa.emissor)

    // canal de retaguarda: parâmetros não passam pelo navegador
    resp = POST sa.endpointEmpurrado, autenticado(cliente), corpo {
        tipo_resposta: "code", client_id, redirect_uri: URI_REGISTRADA,
        scope: escopos, state: estado,
        code_challenge: desafio, code_challenge_method: "S256",
        resource: "https://api.exemplo/recursos"
    }
    redirecionar(navegador, sa.endpointAutorizacao,
                 {client_id, request_uri: resp.request_uri})   // só referência

// ---- SA: endpoint de autorização ----
func autorizar(req):
    ref = buscarEUsarUmaVez(req.request_uri)                    // uso único
    se ref == nulo ou expirada: erro_local("requisição inválida")
    cli = registro[ref.client_id]
    se cli == nulo ou req.client_id != ref.client_id ou ref.redirect_uri nao em cli.uris (igualdade exata):
        erro_local("cliente ou URI inválidos")                  // sem redirecionar
    se ref.code_challenge == nulo ou ref.code_challenge_method != "S256":
        devolver_erro(ref, "invalid_request")                   // todo cliente, público ou confidencial
    pedido = ref.scope ∩ cli.escoposPermitidos                  // limite fixado no registro
    se pedido vazio: devolver_erro(ref, "invalid_scope")
    usuario = autenticar(req)                                   // ver tópico 14
    concedido = vazio
    se politica.dispensaConsentimento(cli, pedido) == verdadeiro:   // só primeira parte, registrada; erro não dispensa
        concedido = pedido
    senão:
        decisao = telaConsentimento(cli.nomeVerificado, descricoes(pedido))
        se decisao.negada: devolver_erro(ref, "access_denied")
        concedido = decisao.escoposAprovados ∩ pedido
    se concedido vazio: devolver_erro(ref, "access_denied")
    codigo = novoCodigoOpaco(vida = 60 s)
    guardar(hash(codigo), {cli: cli.id, usuario, concedido, ref.redirect_uri,
                           ref.code_challenge, audiencia: ref.resource, usado: falso, concessao: nulo})
    redirecionar(ref.redirect_uri, {code: codigo, state: ref.state, iss: SA.emissor})

// ---- CLIENTE: retorno ----
func aoRetornar(sessaoNavegador, params):
    guardado = sessaoNavegador.consumir()                       // uso único
    se params.state != guardado.estado: abortar()
    se params.iss  != guardado.emissorEsperado: abortar()       // mix-up
    resp = POST sa.endpointToken, autenticado(cliente), corpo {
        grant_type: "authorization_code", code: params.code,
        redirect_uri: URI_REGISTRADA, code_verifier: guardado.verificador }
    // resp: token de acesso restrito por audiência e escopos concedidos

// ---- SA: endpoint de token ----
func trocarCodigo(req):
    cliente = autenticarCliente(req)     // confidencial: prova a credencial; público: só o client_id declarado
    se cliente == nulo: responder erro("invalid_client")
    resposta = erro("invalid_grant")     // padrão: negar

    iniciar transacao                    // falha antes de confirmar: nada emitido, código segue utilizável
        c = SELECT * FROM codigo WHERE valor = hash(req.code) FOR UPDATE    // serializa trocas do mesmo código
        se c existe e c.cli == cliente.id:                                  // código de outro cliente: nega sem efeito
            se c.usado:
                revogarConcessao(c.concessao)                               // com evento na tabela de saída, ver tópico 11
            senão se agora < c.expira_em
                  e req.redirect_uri == c.redirect_uri
                  e req.code_verifier != nulo
                  e base64url(sha256(req.code_verifier)) == c.code_challenge
                  e contaAtiva(c.usuario):
                concessao = criarConcessao(c.usuario, c.cli, c.concedido, c.audiencia)
                UPDATE codigo SET usado = verdadeiro, concessao = concessao.id WHERE valor = c.valor
                resposta = emitirTokens(concessao, vida = curta)
    confirmar transacao
    responder resposta                   // só aqui: a revogação do segundo resgate já está gravada

// ---- SR: cada operação ----
func atender(req, operacao, recurso):
    t = validarToken(req.cabecalhoAutorizacao)                  // ver tópico 10
    se t.audiencia != MEU_IDENTIFICADOR: 401
    se operacao.escopoNecessario nao em t.escopos: 403 "escopo insuficiente"
    se nao autorizadoSobre(t.sujeito, operacao, recurso): 403  // autorização de recurso; erro na avaliação também nega
```

O que acontece na troca do código:

- **Duas trocas simultâneas:** a segunda espera a trava, encontra `usado` e revoga a concessão da primeira. Nenhum par de tokens sobrevive, e o usuário autoriza de novo.
- **Resposta perdida:** a repetição do cliente cai no mesmo ramo. O cliente não deve repetir a troca; deve reiniciar a autorização.
- **Código de outro cliente:** é negado sem consumir o código nem revogar nada, para que um terceiro não derrube a concessão alheia.
- **Registro do código:** fica guardado enquanto a concessão existir, porque o segundo resgate pode vir depois do vencimento.

## Referências

**Livros**

- Aaron Parecki, *OAuth 2.0 Simplified* — https://aaronparecki.com/oauth-2-simplified/ — embasa: papéis, tipos de cliente, fluxo de código, PKCE, estado, registro de URIs, credenciais do cliente, fluxos legados, apps nativos e desenho do SA (versão aberta pelo próprio autor).
- Justin Richer e Antonio Sanso, *OAuth 2 in Action*, partes sobre protocolo, riscos de implementação e proteção de APIs — https://www.manning.com/books/oauth-2-in-action — página oficial da editora aberta (autores e escopo temático); texto dos capítulos não aberto: citado por conhecimento consolidado, confirmado pelas fontes abertas acima e abaixo.

**Artigos/papers**

- RFC 9700, *Best Current Practice for OAuth 2.0 Security* — https://datatracker.ietf.org/doc/html/rfc9700 — embasa: PKCE obrigatório para públicos, correspondência exata de URI, proibição de senha e implícito, mix-up, CSRF, clickjacking, status de redirecionamento, proteção de token de renovação, audiência e ligação ao remetente.
- RFC 7636, *Proof Key for Code Exchange* — https://datatracker.ietf.org/doc/html/rfc7636 — embasa: verificador, desafio, método de hash, entropia, erros e rebaixamento.
- RFC 6749, *The OAuth 2.0 Authorization Framework* — https://datatracker.ietf.org/doc/html/rfc6749 — embasa: papéis, tipos de cliente, registro, escopo, endpoint de redirecionamento, vida e uso único do código.
- RFC 9126, *OAuth 2.0 Pushed Authorization Requests* — https://datatracker.ietf.org/doc/html/rfc9126 — embasa: endpoint empurrado, referência de uso único, autenticação do cliente, obrigatoriedade configurável.
- RFC 9396, *OAuth 2.0 Rich Authorization Requests* — https://datatracker.ietf.org/doc/html/rfc9396 — embasa: detalhes de autorização estruturados, tipos, campos comuns, relação com escopo e consentimento parcial.
- RFC 8707, *Resource Indicators for OAuth 2.0* — https://datatracker.ietf.org/doc/html/rfc8707 — embasa: indicação de recurso, audiência e erro de alvo inválido.
- RFC 9207, *OAuth 2.0 Authorization Server Issuer Identification* — https://datatracker.ietf.org/doc/html/rfc9207 — embasa: parâmetro de emissor e defesa contra mix-up.
- *The OAuth 2.1 Authorization Framework* (rascunho do IETF) — https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1 — embasa: consolidação (PKCE obrigatório, sem implícito nem senha, URI exata) e definição de tipos de cliente; é rascunho em andamento.
- OpenID Foundation, *FAPI 2.0 Security Profile* — https://openid.net/specs/fapi-security-profile-2_0-final.html — embasa: perfil de alta segurança (requisição empurrada, PKCE hash, tokens ligados ao remetente, autenticação assimétrica, código de até 60 s).

**Blogs**

- Daniel Fett, *PKCE vs. Nonce: Equivalent or Not?* — https://danielfett.de/2020/05/16/pkce-vs-nonce-equivalent-or-not/ — embasa: o que estado, PKCE e nonce previnem, ataque de rebaixamento e de desvio, recomendação de PKCE sempre.

**Sites/guias de referência**

- oauth.com, *OAuth 2.0 Servers* (resposta de autorização, definição de escopos, validação de redirecionamento) — https://www.oauth.com/oauth2-servers/authorization/the-authorization-response/ , https://www.oauth.com/oauth2-servers/scope/defining-scopes/ , https://www.oauth.com/oauth2-servers/redirect-uris/redirect-uri-validation/ — embasa: vida e ligação do código, desenho de escopos, validação em três momentos.
- oauth.net, *OAuth 2.0 Grant Types* e *Scope* — https://oauth.net/2/grant-types/ , https://oauth.net/2/scope/ — embasa: lista de fluxos correntes e legados; escopo definido pelo serviço e concedido podendo diferir do pedido.
