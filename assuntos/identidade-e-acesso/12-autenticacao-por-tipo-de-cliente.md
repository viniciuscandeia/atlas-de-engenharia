---
assunto: identidade-e-acesso
topico: autenticacao-por-tipo-de-cliente
resumo: "Como obter, guardar e renovar o estado de autenticação em cada tipo de cliente (web no servidor, SPA, nativo, desktop, linha de comando, dispositivo sem teclado, conexão persistente) e quais armazenamentos e fluxos usar."
quando_ler: "ao escolher o fluxo de login e o local de armazenamento de credenciais para um cliente novo, ou ao autenticar conexões persistentes e dispositivos de entrada limitada"
relacionados: [identidade-e-acesso/09-sessoes, identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/13-autorizacao-delegada, identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/07-passkeys-e-autenticacao-sem-senha, identidade-e-acesso/06-autenticacao-multifator, identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina, seguranca-por-design, arquitetura-de-clientes]
---
# Autenticação por tipo de cliente

## Conceitos

**Cliente confidencial** é o que consegue guardar um segredo de forma que o usuário e terceiros não o extraiam: código executado em servidor sob controle do operador. **Cliente público** é o que roda em ambiente controlado por quem o usa ou por código de terceiros: navegador, aplicativo móvel, aplicativo de desktop, ferramenta de linha de comando distribuída, dispositivo de consumo. Qualquer segredo embutido em artefato distribuído é recuperável e portanto não identifica o cliente. A classificação decide o fluxo: cliente confidencial pode autenticar-se perante o servidor de autorização; cliente público depende de prova por transação (PKCE, ver abaixo) e de restrições de redirecionamento.

**Fluxo de código de autorização com PKCE** é o fluxo-base para todo cliente interativo com navegador. O cliente gera um segredo aleatório por tentativa (verificador), envia seu resumo criptográfico (desafio) na requisição de autorização e apresenta o verificador na troca do código por tokens. Quem interceptar só o código não consegue trocá-lo. PKCE substitui o segredo do cliente nos clientes públicos e, nas orientações atuais, também é recomendado para clientes confidenciais.

**Agente de usuário externo** é o navegador do sistema (ou uma aba de navegador integrada ao sistema que roda fora do controle do aplicativo). **Visão web embutida** é um componente de renderização controlado pelo próprio aplicativo: o aplicativo enxerga teclas digitadas, cookies e pode preencher formulários. Por isso, login de terceiros em visão embutida é inaceitável.

**Intermediário no servidor para o navegador (padrão BFF / token handler)**: um componente confidencial, no mesmo site da SPA, executa o fluxo OAuth, guarda os tokens no servidor e associa o navegador a uma sessão por cookie. A SPA chama apenas o intermediário, que anexa o token de acesso ao repassar a chamada à API. Nenhum token chega ao JavaScript. Na orientação do IETF para aplicações de navegador (RFC 10017), é o padrão mais seguro; em seguida vem o **backend mediador de tokens** (o servidor obtém os tokens, guarda o de renovação e entrega o de acesso ao navegador), e por último o **cliente puramente no navegador**, exposto a todos os cenários de ataque.

**Por que o armazenamento no navegador não resolve o XSS.** Qualquer script injetado roda com os mesmos privilégios do código legítimo: lê armazenamento persistente, chama a API a partir da origem da aplicação, pode abrir um iframe oculto e executar um novo fluxo de autorização silencioso, e até interceptar canais de mensagem para capturar tokens guardados "em memória". Logo, memória, worker ou armazenamento persistente apenas mudam o esforço do atacante. O que o BFF muda é o que o roubo rende: o atacante consegue usar a sessão enquanto a vítima estiver com a página aberta (proxy de requisições), mas não exfiltra um token reutilizável fora do navegador, e a revogação é uma ação de servidor.

**Fluxo de autorização de dispositivo** (device flow): o dispositivo obtém do servidor um código de dispositivo (opaco, de alta entropia, só para o polling) e um código de usuário (curto, digitável), mostra o código e um endereço, e o usuário aprova em outro aparelho com navegador e teclado. O dispositivo consulta o servidor periodicamente até receber os tokens ou um erro terminal. Serve para televisores, impressoras, consoles e também para ferramentas de linha de comando em ambientes sem navegador (máquina remota, contêiner).

**Conexão persistente** (canal bidirecional de longa duração): a autenticação acontece uma vez no estabelecimento, mas a credencial tem validade finita e as permissões do usuário podem mudar durante a conexão. É preciso definir quando e como a credencial é revalidada. O protocolo do canal em si está em [protocolos de tempo real](../apis-e-contratos/) e a persistência local no cliente em geral em [arquitetura de clientes](../arquitetura-de-clientes/); aqui só interessa o estado de autenticação.

**Fora de escopo, com ponteiros.** Política de conteúdo, CORS e CSRF no navegador: ver [seguranca-por-design](../seguranca-por-design/). Persistência local no cliente em geral: ver [arquitetura-de-clientes](../arquitetura-de-clientes/). Ciclo de vida de sessões e tokens: [09-sessoes](./09-sessoes.md), [10-tokens-de-acesso](./10-tokens-de-acesso.md), [11-renovacao-e-revogacao-de-credenciais](./11-renovacao-e-revogacao-de-credenciais.md).

### Matriz resumo por cliente

| Cliente | Confidencialidade | Fluxo | Estado de autenticação | Onde fica a credencial |
|---|---|---|---|---|
| Web renderizada no servidor | Confidencial | Código de autorização (com PKCE) | Sessão por cookie | Tokens e sessão no servidor; cookie opaco no navegador |
| SPA com BFF | Navegador público, BFF confidencial | Código com PKCE executado pelo BFF | Sessão por cookie com o BFF | Tokens no servidor; só cookie opaco no navegador |
| SPA sem backend próprio | Público | Código com PKCE no navegador | Token de acesso no JavaScript | Memória do contexto da página; renovação restrita |
| Aplicativo móvel nativo | Público | Código com PKCE via navegador do sistema | Tokens no aplicativo | Armazenamento seguro do sistema operacional, preso ao dispositivo |
| Aplicativo de desktop | Público | Código com PKCE via navegador do sistema, redirecionamento em interface local | Tokens no aplicativo | Cofre de credenciais do sistema, nunca arquivo de configuração em claro |
| Linha de comando com máquina local | Público | Código com PKCE e redirecionamento local | Tokens locais | Cofre do sistema ou arquivo com permissão restrita |
| Linha de comando sem navegador / dispositivo de entrada limitada | Público | Autorização de dispositivo | Tokens no dispositivo | Armazenamento protegido do dispositivo |
| Automação sem usuário | Confidencial | Credencial de máquina | Token de curta duração | Ver [22-identidade-de-cargas-de-trabalho](./22-identidade-de-cargas-de-trabalho.md) e [24-chaves-de-api-e-credenciais-de-maquina](./24-chaves-de-api-e-credenciais-de-maquina.md) |

## Regras

1. **DEVE** classificar cada cliente como confidencial ou público antes de escolher o fluxo, e registrar o tipo no servidor de autorização. Porque: o servidor aplica exigências diferentes (autenticação do cliente, PKCE obrigatório, tempo de vida de renovação) conforme o tipo.
2. **DEVE** usar fluxo de código de autorização com PKCE em todo cliente interativo, e **NÃO DEVE** usar o fluxo implícito nem a concessão de senha do usuário diretamente no cliente. Porque: o implícito expõe o token no redirecionamento e não admite renovação segura; a concessão de senha ensina o usuário a digitar credenciais fora do provedor e quebra MFA, passkeys e logon único.
3. **NÃO DEVE** embutir segredo de cliente em aplicativo móvel, desktop, SPA ou ferramenta distribuída, e **NÃO DEVE** tratá-lo como prova de identidade do cliente. Porque: o artefato é inspecionável; o segredo vaza na primeira engenharia reversa.
4. **DEVE** executar login em aplicativo nativo no navegador do sistema (ou aba integrada ao sistema), e **NÃO DEVE** usar visão web embutida para autenticar com o provedor. Porque: a visão embutida permite ao aplicativo capturar senha e cookies, impede reuso da sessão do navegador (logon único) e treina o usuário a digitar credenciais sem verificar o endereço; provedores podem bloquear esse agente de usuário.
5. **DEVE** preferir, no redirecionamento de aplicativo móvel, o endereço https associado ao aplicativo e verificado pelo sistema operacional; esquema privado (domínio reverso) só como alternativa; endereço de loopback (`127.0.0.1` ou `[::1]`) em desktop e linha de comando. Porque: esquemas privados podem ser registrados por aplicativos concorrentes; o endereço verificado prova a identidade do aplicativo.
6. **DEVE** cadastrar redirecionamentos completos e compará-los por igualdade exata (exceto a porta no loopback), gerar `state` ou equivalente de alta entropia por tentativa e rejeitar respostas sem tentativa pendente correspondente. Porque: impede redirecionamento aberto, falsificação de requisição entre aplicativos e confusão entre servidores de autorização.
7. **DEVE** ligar o listener de loopback apenas à interface de loopback, usar porta efêmera, e fechá-lo após a resposta. Porque: outro processo ou host da rede não pode alcançar o código de autorização.
8. **DEVERIA** usar, para SPA com backend próprio ou possível, o padrão de intermediário no servidor (BFF): tokens só no servidor, navegador com cookie de sessão opaco. Porque: elimina o token do JavaScript, e com ele o roubo persistente, a exfiltração e a reutilização fora do navegador.
9. **DEVE**, no BFF, emitir o cookie de sessão com `Secure` e `HttpOnly`, escopo mais estreito possível (sem atributo de domínio, caminho `/`, prefixo de nome que obrigue esses atributos), `SameSite` estrito quando o desenho permitir, e conteúdo opaco ou cifrado; DEVE implementar defesa contra CSRF própria (ver [seguranca-por-design](../seguranca-por-design/)), pois `SameSite` sozinho não basta quando subdomínios irmãos compartilham o mesmo site. Porque: o cookie é agora a credencial; o BFF herda a superfície CSRF.
10. **DEVE**, no BFF, manter o token de renovação no servidor, vinculado à sessão, e encerrar ambos juntos no logout; a API do BFF recebe apenas chamadas de mesma origem. Porque: sem esse vínculo, o logout deixa um token vivo.
11. **DEVE**, quando uma SPA for forçada a ser cliente puramente no navegador, guardar o token de acesso em memória do contexto de execução (sem armazenamento persistente), com vida curta e escopo mínimo, e tratar XSS como risco residual inevitável. Porque: armazenamento persistente cria janela de roubo que sobrevive à sessão.
12. **DEVE**, para token de renovação em cliente de navegador, exigir rotação a cada uso ou vínculo ao remetente, limite máximo absoluto de vida (rotação não estende o prazo original) e expiração por inatividade, amarrada à sessão do usuário. Porque: o token de renovação em cliente público é um portador sem outra defesa e o roubo dele é o pior cenário. Detalhes de rotação em [11-renovacao-e-revogacao-de-credenciais](./11-renovacao-e-revogacao-de-credenciais.md).
13. **DEVE** guardar tokens de aplicativo móvel e desktop no armazenamento seguro do sistema operacional (cofre com chaves em hardware quando existir), e **NÃO DEVE** gravá-los em arquivos de preferências, bancos locais sem cifra, logs, cópias de segurança ou variáveis de ambiente persistentes. Porque: outros processos, cópias de segurança e depuração acessam esses locais.
14. **DEVERIA** atrelar credenciais móveis ao dispositivo (chave que não sai do hardware, invalidada por mudança de biometria cadastrada) quando houver ação sensível, e exigir reautenticação local ou elevação nesses casos. Porque: dispositivo desbloqueado nas mãos de outra pessoa não deve bastar para ações de alto risco. Ver [08-autenticacao-adaptativa-e-reautenticacao](./08-autenticacao-adaptativa-e-reautenticacao.md).
15. **DEVE**, em aplicativos nativos, desligar o acesso dos tokens a cópias de segurança automáticas e limpar o armazenamento de tokens ao logout e à desinstalação lógica. Porque: dados sensíveis sobrevivem à sessão e migram para backup em nuvem.
16. **DEVE**, no fluxo de autorização de dispositivo, tratar o código de dispositivo como segredo de alta entropia (só para o polling) e o código de usuário como curto, sem caracteres ambíguos, com vida finita, normalizado (sem separadores, caixa uniforme) e protegido por limite de tentativas. Porque: o código de usuário é digitável e portanto adivinhável por força bruta.
17. **DEVE**, no dispositivo, respeitar o intervalo de polling informado (cinco segundos por padrão), aumentá-lo em cinco segundos a cada pedido de desaceleração, recuar exponencialmente após falha de rede, e parar em negação ou expiração. Porque: polling agressivo sobrecarrega o servidor e é tratado como abuso.
18. **DEVE**, na tela de aprovação do fluxo de dispositivo, mostrar ao usuário qual dispositivo/aplicativo e qual escopo está sendo autorizado e pedir confirmação explícita de que o dispositivo está em sua posse; **DEVERIA** evitar o endereço de verificação pré-preenchido com o código quando o risco de phishing for relevante. Porque: um atacante pode iniciar o fluxo no próprio dispositivo e induzir a vítima a aprovar (phishing remoto do código).
19. **DEVERIA** usar, em linha de comando com navegador local, o fluxo de código com PKCE e loopback; reservar autorização de dispositivo para máquinas sem navegador. Porque: o fluxo de código oferece melhor experiência (um clique, sessão do navegador reaproveitada) e menor superfície de phishing.
20. **DEVE** guardar credenciais de linha de comando no cofre do sistema quando existir, ou em arquivo com permissão exclusiva do usuário e vida curta, e **NÃO DEVE** aceitar token como argumento de linha de comando visível em listagem de processos. Porque: argumentos e variáveis de ambiente vazam por listagem de processos, histórico do shell e logs de integração contínua.
21. **DEVE** autenticar a conexão persistente no estabelecimento, antes de alocar recursos relevantes, por uma de três vias: cookie de sessão de mesma origem (com verificação de `Origin`), token de vida curta na primeira mensagem com prazo máximo para autenticar, ou bilhete de uso único e vida de segundos obtido por chamada autenticada. **NÃO DEVE** colocar token de longa duração na URL. Porque: URLs vão para logs, histórico e cabeçalhos de referência; conexões não autenticadas esgotam recursos.
22. **DEVE** definir explicitamente o que acontece quando a credencial da conexão expira: renovação no próprio canal antes do vencimento (preferida), ou desconexão com código de fechamento distinto e reconexão com credencial nova. **NÃO DEVE** deixar a conexão viva com credencial vencida. Porque: a validação só no estabelecimento mantém acesso após o vencimento, a revogação e a mudança de permissão.
23. **DEVE** reverificar autorização por mensagem ou ação sensível em conexões longas, e **DEVERIA** aceitar um evento de revogação que derrube a conexão imediatamente. Porque: a autenticação do estabelecimento não prova permissões atuais.
24. **DEVE**, em requisições de longa duração (envios grandes, fluxos de eventos do servidor, polling longo), validar o token no início e **DEVERIA** limitar a duração máxima da requisição ao menor tempo de vida do token ou exigir reinício com token novo; para operações assíncronas, o trabalho em segundo plano roda com identidade do usuário capturada na submissão, não com o token da requisição. Porque: o token pode expirar ou ser revogado no meio, e o trabalho posterior não pode depender de um token de curta duração.
25. **DEVE**, quando o mesmo usuário usa vários tipos de cliente, tratar cada instalação como uma sessão/autorização revogável separadamente, com identificador do cliente e do dispositivo. Porque: permite listar e revogar um dispositivo perdido sem derrubar os demais.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Aplicação web renderizada no servidor | Cliente confidencial; fluxo de código; sessão por cookie; tokens só no servidor | n/a |
| SPA e é possível manter um componente servidor no mesmo site | BFF: servidor executa o fluxo, guarda tokens, SPA usa cookie de sessão | Backend mediador de tokens, se as APIs precisarem ser chamadas direto pelo navegador |
| SPA sem nenhum componente servidor próprio | Cliente de navegador com PKCE, token em memória, vida curta, rotação ou vínculo ao remetente no token de renovação | Rever a arquitetura: um servidor mínimo costuma custar menos do que o risco |
| APIs de terceiros em outra origem são chamadas direto pela SPA | Backend mediador ou BFF com repasse | Aceitar o risco do cliente puro e vida curta de token |
| Aplicativo móvel | Navegador do sistema, endereço https verificado, PKCE, armazenamento seguro do sistema | Esquema privado se o https verificado for impossível |
| Aplicativo de desktop | Navegador do sistema, loopback com porta efêmera, PKCE, cofre do sistema | Esquema privado registrado, com atenção à interceptação |
| Ferramenta de linha de comando com navegador local | Código com PKCE e loopback | n/a |
| Linha de comando em máquina remota, contêiner ou sem navegador | Autorização de dispositivo | Credencial de máquina se não houver usuário (ver [24](./24-chaves-de-api-e-credenciais-de-maquina.md)) |
| Televisor, console, impressora, dispositivo de IoT | Autorização de dispositivo | Pareamento por QR ou login em aplicativo móvel já autenticado |
| Conexão persistente, mesma origem do site | Cookie de sessão com verificação de `Origin` | Bilhete de uso único na URL ou token na primeira mensagem |
| Conexão persistente, origem diferente | Bilhete de uso único e vida de segundos, ou token na primeira mensagem com prazo | Token de vida curta na URL, aceitando o vazamento em logs |
| Token vence durante a conexão persistente | Renovar no canal antes do vencimento (margem de dezenas de segundos) | Fechar com código distinto e reconectar com token novo (reassinar subscrições e cursores) |
| Revogação imediata é exigida em conexão longa | Canal de eventos de revogação ou consulta de lista por mensagem | Vida de token muito curta |
| Mesmo provedor atende web, móvel e dispositivo | Um cliente registrado por tipo, com redirecionamentos e escopos próprios | Cliente único compartilhado só se os tipos forem idênticos |

> Nota (posição minoritária): parte dos autores (por exemplo, a defesa pragmática de segurança web) argumenta que, como o XSS dá controle total da aplicação, a escolha entre memória, worker e armazenamento persistente muda pouco, e o esforço deve ir à prevenção de XSS e a defesas em profundidade; admitem armazenamento persistente quando o resto está bem feito. A posição dominante nas diretrizes atuais é a de não deixar token no navegador sempre que viável (BFF). Adote o BFF; para o cliente puro, não gaste esforço em esconder o token e sim em reduzir seu alcance e vida.

> Nota (posição minoritária): sobre o fluxo de código com loopback em desktop, algumas fontes preferem endereços https verificados também no desktop e outras esquemas privados; a especificação para aplicativos nativos aceita as três formas e o servidor deve suportá-las. Escolha pela plataforma disponível.

## Checklist

**Ao planejar**

- [ ] Cada tipo de cliente foi classificado como confidencial ou público e registrado.
- [ ] Para SPA, o BFF foi avaliado antes do cliente puro; a decisão e o risco residual ficaram registrados.
- [ ] Aplicativos nativos usam navegador do sistema e redirecionamento verificado ou loopback.
- [ ] Todo cliente público usa PKCE; nenhum fluxo implícito ou concessão de senha.
- [ ] Local de armazenamento de credencial definido por plataforma (cofre do sistema, memória, servidor).
- [ ] Dispositivos sem teclado e linha de comando remota têm fluxo de dispositivo definido, com limite de tentativas e tempo de vida do código.
- [ ] Conexões persistentes têm via de autenticação, prazo de autenticação, estratégia de renovação e política de expiração/revogação.
- [ ] Revogação por dispositivo e por cliente prevista.

**Ao revisar**

- [ ] Nenhum segredo de cliente no pacote distribuído.
- [ ] Nenhum token em armazenamento persistente do navegador, em logs, em cópias de segurança ou em argumentos de linha de comando.
- [ ] Cookie do BFF com `Secure`, `HttpOnly`, sem domínio, prefixo restritivo e defesa de CSRF.
- [ ] Redirecionamentos comparados por igualdade exata; `state` verificado.
- [ ] Token de renovação com rotação ou vínculo, limite absoluto e expiração por inatividade.
- [ ] Polling de dispositivo respeita intervalo, desaceleração e backoff.
- [ ] Tela de aprovação de dispositivo mostra aplicativo, escopo e pede confirmação de posse.
- [ ] Conexão persistente verifica `Origin` (quando cookie), expira credencial e não aceita token longo na URL.
- [ ] Logout encerra sessão, token de renovação e conexões abertas do cliente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Login do provedor aberto em visão web embutida no aplicativo | Navegador do sistema ou aba de navegador integrada ao sistema |
| Segredo de cliente no bundle da SPA ou no pacote do aplicativo | Remover; cliente público com PKCE, ou BFF confidencial |
| Fluxo implícito ou concessão de senha direta em cliente novo | Código com PKCE (ou fluxo de dispositivo) |
| Token de acesso e de renovação em armazenamento persistente do navegador | BFF; no mínimo, token só em memória e renovação restrita |
| Token de renovação sem rotação, sem teto e sem vínculo à sessão em SPA | Rotação, limite absoluto, inatividade, vínculo ao logout |
| Cookie do BFF sem defesa de CSRF por confiar apenas em `SameSite` com subdomínios irmãos | Cabeçalho personalizado exigido ou token anti-falsificação |
| Esquema privado de URI como única proteção do redirecionamento móvel | Endereço https verificado pelo sistema, mais PKCE |
| Listener de loopback em todas as interfaces ou porta fixa aberta para sempre | Somente loopback, porta efêmera, fechamento após uso |
| Tokens gravados em arquivo de preferências, banco local em claro ou log | Cofre do sistema operacional, bloqueio de backup, redação de logs |
| Linha de comando recebendo token por argumento ou variável persistente | Fluxo interativo, cofre do sistema ou entrada padrão |
| Código de usuário longo, ambíguo, sem expiração nem limite de tentativas | Código curto, alfabeto sem ambiguidade, vida curta, bloqueio por tentativas |
| Polling de dispositivo a cada segundo ou ignorando pedido de desaceleração | Seguir intervalo, somar penalidade, backoff exponencial |
| Token na URL da conexão persistente com validade de horas | Bilhete de uso único, primeira mensagem, cookie de mesma origem |
| Conexão persistente aberta indefinidamente com token vencido | Renovação no canal, ou desconexão com código distinto e reconexão |
| Cookie de sessão aceito em upgrade de conexão sem verificar `Origin` | Lista de origens permitidas no estabelecimento |
| Trabalho em segundo plano usando o token da requisição original | Capturar identidade do usuário na submissão e autorizar o trabalho por ela |
| Um único cliente registrado para web, móvel e dispositivo | Um cliente por tipo, com redirecionamentos e escopos próprios |

## Exemplo agnóstico

Pseudocódigo do BFF (SPA sem tokens no navegador):

```
GET /auth/login
    verificador = aleatorio(64 bytes); desafio = hash(verificador); state = aleatorio(32 bytes)
    guardar_em_sessao_pre_login(state, verificador)          # cookie de sessão opaco
    redirecionar(servidor_auth.autorizacao, {client_id, redirect_uri=/auth/callback, scope, state, desafio})

GET /auth/callback?code&state
    exigir state == sessao.state        else 400
    tokens = POST servidor_auth.token {code, verificador, credencial_do_cliente_confidencial}
    sessao = nova_sessao(usuario=tokens.id.sub, access=tokens.access,
                         refresh=tokens.refresh, expira_em=tokens.exp,
                         teto_absoluto=agora()+8h)          # tokens ficam no servidor
    set_cookie(sessao.id, Secure, HttpOnly, SameSite=Strict, sem Domain, prefixo restritivo)
    redirecionar("/")

ANY /api/*   (SPA -> BFF)
    exigir cabecalho_anti_csrf_presente()                    # defesa de CSRF própria
    s = carregar_sessao(cookie); exigir s.valida e agora() < s.teto_absoluto    else 401
    se s.access vence em < 60s:
        r = renovar_sob_trava(s.id)
        caso r:
            ENCERRADA:   apagar_cookie(); responder 401      # a SPA leva o usuário ao login
            TRANSITORIA: se s.access ja venceu: responder 503   # sem encerrar a sessão; senão segue com o access atual
            OK(nova):    s = nova
    resposta = encaminhar(requisicao, Authorization="Bearer " + s.access)
    devolver(resposta)

renovar_sob_trava(id):                                       # uma renovação por sessão; as demais esperam e releem
    se nao adquirir_trava("sessao:" + id, espera=5s, prazo=15s): retornar TRANSITORIA
    ao sair: liberar_trava
    s = reler_sessao(id)
    se s nula ou encerrada:            retornar ENCERRADA
    se s.access vence em >= 60s:       retornar OK(s)        # outra requisição já renovou
    novos = POST servidor_auth.token {refresh=s.refresh}, tempo_limite=5s     # menor que o prazo da trava
    se novos.erro == "invalid_grant":  encerrar_sessao(id); retornar ENCERRADA
    se novos falhou (rede, 5xx):       retornar TRANSITORIA  # nova tentativa usa o mesmo refresh
    gravou = UPDATE sessao SET access, refresh = novos WHERE id = id AND refresh = s.refresh AND nao encerrada
    se gravou == 0:                    revogar(novos.refresh); retornar ENCERRADA     # logout durante a renovação
    retornar OK(s com novos)                                 # responde só depois de gravar

POST /auth/logout
    encerrar_sessao(s.id); apagar_cookie()                   # primeiro o estado local, que nega na hora
    revogar(s.refresh)                                       # com repetição se o servidor de autorização falhar
```

Se o BFF cair entre receber e gravar o token novo, a repetição com o token antigo só funciona dentro da tolerância do servidor de autorização ([11](./11-renovacao-e-revogacao-de-credenciais.md), regra 20); fora dela, o usuário entra de novo. A tolerância complementa a trava, não a substitui.

Fluxo de dispositivo (cliente):

```
r = POST servidor_auth.autorizacao_dispositivo {client_id, scope}
mostrar("Abra " + r.verification_uri + " e digite " + r.user_code)
intervalo = r.interval ou 5
enquanto agora() < r.expira_em:
    dormir(intervalo)
    t = POST servidor_auth.token {grant=dispositivo, device_code=r.device_code, client_id}
    caso t.erro:
        "authorization_pending": continuar
        "slow_down":              intervalo += 5
        "access_denied":          abortar("negado")
        "expired_token":          abortar("expirou; reiniciar")
        sem erro:                 guardar_no_cofre(t); retornar sucesso
```

Conexão persistente com renovação no canal:

```
ticket = POST /ws/ticket (autenticada)           # uso único, vida de 30s
conectar("wss://.../canal?ticket=" + ticket)     # servidor consome o bilhete e abre sessão
a cada (token.exp - 30s):
    enviar({tipo:"renovar", token: obter_token_novo()})
servidor: ao receber "renovar" -> validar, atualizar permissões, responder "ok"
servidor: se agora() > conexao.token_exp + tolerancia -> fechar(codigo="credencial_expirada")
cliente: ao receber "credencial_expirada" -> obter token novo, reconectar com backoff, reassinar subscrições
```

## Referências

**Livros**

- Justin Richer e Antonio Sanso, *OAuth 2 in Action*, capítulos sobre clientes nativos, clientes de navegador e implementação de clientes — https://www.manning.com/books/oauth-2-in-action — embasa: distinção entre clientes confidenciais e públicos e fluxo de código por tipo de cliente (página da editora aberta; o texto dos capítulos não foi aberto: citado por conhecimento consolidado, confirmado por RFC 8252 e pelas orientações para navegador abaixo).
- Neil Madden, *API Security in Action*, capítulos sobre OAuth2 e OpenID Connect, tokens e cookies — https://www.manning.com/books/api-security-in-action — embasa: tokens em clientes de navegador, cookies como credencial e fluxo de dispositivo (página da editora aberta; o texto não foi aberto: citado por conhecimento consolidado, confirmado por fontes abertas abaixo).

**Artigos/papers**

- IETF, *OAuth 2.0 for Native Apps* (RFC 8252) — https://www.rfc-editor.org/rfc/rfc8252 — embasa: agente de usuário externo obrigatório, tipos de redirecionamento, PKCE, `state`, segredos e registro.
- IETF, *OAuth 2.0 Device Authorization Grant* (RFC 8628) — https://www.rfc-editor.org/rfc/rfc8628 — embasa: parâmetros, código de usuário, intervalo, desaceleração, erros e riscos de phishing e força bruta.
- IETF, *OAuth 2.0 for Browser-Based Applications* (RFC 10017, BCP 212, agosto de 2026) — https://www.rfc-editor.org/rfc/rfc10017.html — embasa: padrões BFF, backend mediador e cliente de navegador; ameaças de XSS; cookies do BFF (`Secure` e `HttpOnly` exigidos; `SameSite` estrito, caminho, ausência de domínio e prefixo recomendados); renovação com rotação ou vínculo ao remetente, prazo máximo ou por inatividade, sem estender o prazo original. As regras 9 e 12 são mais estritas que a RFC nos cookies e ao exigir os dois prazos.

**Blogs**

- Philippe De Ryck, *Pragmatic Web Security*, artigo sobre armazenamento de tokens e XSS — https://pragmaticwebsecurity.com/articles/oauthoidc/localstorage-xss.html — embasa: armazenamento no navegador não resolve XSS; nota minoritária.
- websocket.org, *WebSocket Authentication: Tokens, Renewal & Security* — https://websocket.org/guides/authentication/ — embasa: opções de autenticação da conexão, renovação no canal ou por reconexão, verificação de `Origin`, validação por mensagem.

**Sites/guias de referência**

- oauth.net, *OAuth 2.0 for Browser-Based Apps* — https://oauth.net/2/browser-based-apps/ — embasa: código com PKCE, BFF como opção preferida, tokens fora do armazenamento persistente.
- oauth.net, *OAuth 2.0 for Native Apps* — https://oauth.net/2/native-apps/ — embasa: navegador do sistema, https em móvel, esquemas em desktop, ausência de segredo.
- OWASP, *Mobile Application Security Verification Standard (MASVS)* — https://mas.owasp.org/MASVS/ — embasa: categorias de armazenamento e autenticação em aplicativos móveis (cofre de chaves, backup, logs, biometria, elevação); só títulos de controles lidos.
