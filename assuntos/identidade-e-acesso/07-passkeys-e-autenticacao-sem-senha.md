---
assunto: identidade-e-acesso
topico: passkeys-e-autenticacao-sem-senha
resumo: "Autenticação por par de chaves assimétricas vinculado à origem (passkeys): cerimônias de registro e autenticação, o que o servidor armazena e valida, credenciais sincronizadas versus presas ao dispositivo, atestação, migração a partir de senha e limites de links e códigos enviados."
quando_ler: "ao introduzir passkeys em um produto com senha e MFA, ao implementar ou revisar o servidor de registro e autenticação por chave pública, ou ao decidir entre passkey, link mágico e código por canal externo"
relacionados: [identidade-e-acesso/03-autenticacao-por-senha, identidade-e-acesso/05-recuperacao-de-conta-e-verificacao-de-contato, identidade-e-acesso/06-autenticacao-multifator, identidade-e-acesso/08-autenticacao-adaptativa-e-reautenticacao, identidade-e-acesso/12-autenticacao-por-tipo-de-cliente, identidade-e-acesso/04-protecao-dos-fluxos-de-autenticacao]
---
# Passkeys e autenticação sem senha

## Conceitos

**Ideia central.** O usuário prova a posse de uma chave privada que nunca sai do autenticador. O servidor guarda apenas a chave pública. Não existe segredo compartilhado para vazar do banco do servidor nem para ser digitado em um site falso.

**Papéis.**

- *Parte confiante* (RP): o serviço que autentica. Define um identificador de RP, normalmente um domínio ou sufixo registrável do domínio.
- *Autenticador*: o componente que cria e guarda o par de chaves e assina desafios. Pode ser da plataforma (embutido no dispositivo) ou itinerante (chave de segurança externa, ou outro dispositivo via transporte entre dispositivos).
- *Cliente* (navegador ou SO): intermediário confiável que conhece a origem real da página e a repassa ao autenticador.
- *Provedor de passkeys*: app ou serviço que guarda e gerencia as credenciais (gerenciador do SO ou de terceiros).

**Passkey** é o nome de consumo para uma credencial de chave pública descobrível (ver abaixo), normalmente protegida por verificação de usuário. Tecnicamente é uma credencial desse padrão de autenticação web; o nome não muda o protocolo.

**Por que resiste a phishing (vinculação à origem).** Ao criar a credencial, o autenticador a associa ao identificador de RP. Na autenticação, o cliente (não a página, não o usuário) calcula o hash do identificador de RP pedido e inclui nos dados assinados a origem real vista pelo navegador. O autenticador só assina para credenciais cujo identificador de RP confere. Um site falso em outra origem não consegue obter assinatura utilizável: ou o autenticador nem oferece a credencial, ou o servidor legítimo rejeita a origem/hash. A proteção não depende da vigilância do usuário. É o que as diretrizes de assurance chamam de vinculação ao nome do verificador. Códigos digitados (OTP, código por e-mail ou SMS) não têm essa propriedade: o usuário pode entregá-los a um impostor, que os repassa ao servidor real.

**Credencial descobrível (residente).** O autenticador guarda o identificador do usuário (*user handle*) junto com a chave. Permite autenticar sem o servidor dizer antes quem é o usuário (lista de credenciais permitidas vazia) e habilita seleção de conta pelo navegador e preenchimento automático. Passkeys são descobríveis. Credenciais não descobríveis exigem que o servidor informe o ID da credencial, logo exigem identificar o usuário antes.

**Sincronizada versus presa ao dispositivo.**

- *Multi-dispositivo (elegível a backup)*: o provedor replica a chave entre dispositivos do usuário, com criptografia ponta a ponta. Ganho: sobrevive à perda de um dispositivo e reduz suporte. Custo: a chave é exportável pelo provedor; a segurança passa a depender da conta do provedor e do seu processo de recuperação.
- *Presa ao dispositivo (single-device)*: a chave nunca sai do hardware (chaves de segurança, módulos seguros). Garantia maior, adequada a conformidade estrita e papéis privilegiados; custo: perder o dispositivo perde a credencial.
- O autenticador sinaliza nos dados de autenticador duas flags: *elegível a backup* (BE), fixa por credencial desde a criação, e *estado de backup* (BS), que pode mudar com o tempo. O servidor lê essas flags para rotular a credencial e aplicar política.
- Diretrizes de assurance (NIST SP 800-63B) tratam autenticadores sincronizáveis como aceitáveis até o nível AAL2 e não aceitáveis em AAL3, que exige chave não exportável em hardware isolado.

**Verificação de usuário (UV) e presença (UP).** UP confirma que alguém interagiu com o autenticador. UV confirma biometria, PIN ou senha do dispositivo. Com UV, uma única credencial já é fator duplo (posse + inerência/conhecimento local), por isso passkey com UV substitui senha + segundo fator.

**Uso entre dispositivos.** Uma passkey em um telefone pode autenticar em outro dispositivo (típico: QR code no desktop, telefone assina), usando um transporte que comprova proximidade física (Bluetooth de baixa energia) mais canal criptografado. O servidor não participa e vê uma asserção normal. A credencial sincronizada num provedor é o caminho principal; o uso entre dispositivos cobre dispositivos sem a credencial.

**Atestação.** Declaração opcional do autenticador, no registro, sobre sua origem (modelo, fabricante), assinada por cadeia que o servidor valida contra âncoras de confiança. Preferências de transporte da atestação: nenhuma, indireta (anonimizada) e direta. Atestação identifica o modelo do autenticador e pode ser usada para identificar usuários, por isso só se pede o necessário. Serve para impor política de hardware (ex.: só chaves certificadas), não para provar que a pessoa é quem diz.

**Alternativas sem senha por link ou código enviado.** O servidor envia um segredo de uso único por canal externo (e-mail, SMS) e o usuário o entrega de volta. Elimina a senha armazenada, mas continua sendo *segredo compartilhado transitório entregue por canal*: não é resistente a phishing, depende da segurança da caixa de entrada ou da linha, e herda os problemas de entregabilidade e de interceptação. Diretrizes de assurance recentes proíbem e-mail como canal de autenticação fora de banda (risco de interceptação em trânsito, de redirecionamento de DNS e de acesso apenas por senha). Códigos de confirmação para verificar um endereço, ou códigos de recuperação, não são autenticação e ficam fora dessa vedação. Detalhes de verificação de contato e recuperação em [recuperação de conta e verificação de contato](./05-recuperacao-de-conta-e-verificacao-de-contato.md).

**Fora do escopo aqui.** Recuperação quando todas as passkeys são perdidas: [recuperação de conta](./05-recuperacao-de-conta-e-verificacao-de-contato.md). Algoritmos e primitivas de assinatura: ver [seguranca-por-design](../seguranca-por-design/). Desenho detalhado da tela de login: [arquitetura-de-clientes](../arquitetura-de-clientes/) e [produto-ux-e-processo](../produto-ux-e-processo/). Multifator em geral: [autenticação multifator](./06-autenticacao-multifator.md).

## Regras

1. **DEVE** gerar um desafio aleatório, imprevisível e de uso único no servidor para cada cerimônia, com validade curta, associado à sessão da cerimônia e descartado após uso ou falha. Porque: o desafio impede repetição de asserções capturadas.
2. **DEVE** validar, no registro e na autenticação, o tipo da operação (criação ou obtenção), o desafio, a origem exata esperada (lista fechada de origens) e o hash do identificador de RP. Porque: essas três checagens implementam a vinculação à origem; sem elas o phishing volta.
3. **DEVE** exigir o bit de presença do usuário ligado e, quando a política exige, o bit de verificação de usuário ligado, lendo o valor nos dados do autenticador e não confiando só no que foi solicitado. Porque: a verificação de usuário "preferida" pode ser ignorada pelo autenticador.
4. **DEVE** verificar a assinatura na autenticação sobre os dados do autenticador concatenados ao hash dos dados do cliente, usando a chave pública armazenada para o ID de credencial recebido. Porque: é a prova de posse da chave privada.
5. **DEVE** armazenar por credencial: ID da credencial (único), chave pública e algoritmo, usuário dono, contador de assinatura, transportes informados no registro, flags BE e BS, identificador do modelo do autenticador (AAGUID), nome dado pelo usuário, datas de criação e último uso. Porque: sustentam verificação, política, rotulagem e gestão por conta.
6. **DEVE** usar como identificador do usuário na credencial um valor opaco, estável e sem dado pessoal (máximo 64 bytes), distinto de nome de usuário e e-mail editáveis. Porque: fica gravado no autenticador e é devolvido na autenticação; se mudar ou vazar PII, quebra a descoberta e expõe dados.
7. **DEVE** rejeitar registro cujo ID de credencial já exista para outro usuário. Porque: colisão de ID é erro ou ataque; aceitar permitiria sequestro de conta.
8. **DEVE** só permitir criar passkey em sessão já autenticada por método forte (senha mais segundo fator, ou verificação por canal confirmado, ou outra passkey). Porque: quem registra uma passkey ganha acesso permanente; senha vazada sozinha não pode bastar.
9. **DEVE** notificar o usuário por canal independente a cada nova credencial registrada ou removida. Porque: é o único sinal de registro não autorizado.
10. **DEVE** listar as credenciais existentes em `excludeCredentials` ao registrar mais uma no mesmo dispositivo. Porque: evita duplicatas no mesmo autenticador.
11. **DEVE** exigir que o canal cliente-servidor seja HTTPS e que o identificador de RP seja domínio ou sufixo registrável (nunca sufixo público). Porque: é restrição do protocolo e base da vinculação.
12. **DEVE** usar biblioteca de servidor madura para decodificar e validar as estruturas binárias (CBOR, cadeias de atestação). Porque: erros de parsing e verificação criptográfica manual são fonte comum de vulnerabilidade.
13. **DEVERIA** pedir atestação nenhuma por padrão. Porque: a maioria dos produtos não precisa conhecer o modelo; pedir mais reduz privacidade e pode reduzir conversão, pois alguns provedores sintéticos não fornecem atestação verificável.
14. **DEVERIA** pedir atestação direta e validar contra âncoras de confiança apenas quando houver requisito regulatório ou de política de hardware (ex.: só chaves certificadas para papéis privilegiados). Porque: é o único uso em que a atestação protege algo.
15. **DEVERIA** tratar contador de assinatura como indício, não como prova: se ambos forem zero, ignorar; se o novo valor não for maior que o armazenado, sinalizar possível clonagem, decidir por risco (negar ou exigir outra prova) e não rebaixar o valor armazenado. Porque: credenciais sincronizadas costumam manter contador em zero e não oferecem detecção de clonagem por contador.
16. **DEVERIA** permitir várias credenciais por conta, com nomes legíveis, rótulo sincronizada/presa ao dispositivo (pelas flags), data de último uso e remoção individual, impedindo remover a última credencial sem antes existir outro método de acesso válido. Porque: reduz bloqueio de conta e permite higiene de credenciais.
17. **DEVERIA** sinalizar ao provedor de passkeys quando uma credencial deixa de existir no servidor (por remoção ou registro falho), onde a plataforma oferecer essa API. Porque: evita que o usuário veja uma passkey que sempre falha.
18. **DEVERIA** oferecer o preenchimento automático (mediação condicional) no campo de identificador, com a chamada pendente cancelável. Porque: é o caminho de menor atrito e convive com o fluxo de senha existente.
19. **DEVERIA** manter métodos fora de passkeys apenas como alternativa explícita e com a mesma proteção contra abuso. Ver [proteção dos fluxos de autenticação](./04-protecao-dos-fluxos-de-autenticacao.md).
20. **EVITAR** confiar em verificação de usuário "preferida" como se fosse obrigatória. Porque: o autenticador pode não aplicá-la.
21. **EVITAR** tratar link ou código por e-mail ou SMS como equivalente a passkey ou como fator resistente a phishing. Porque: o segredo trafega por canal interceptável e pode ser repassado a impostor.
22. **EVITAR** derivar o identificador de RP de entrada do cliente. Porque: o identificador e a origem esperados são configuração do servidor.
23. **EVITAR** exigir credencial presa ao dispositivo para todo o público. Porque: eleva muito a taxa de perda de acesso; reservar a papéis que exigem o nível de assurance maior ([acesso privilegiado](./27-acesso-privilegiado-e-governanca-de-acessos.md)).
24. **DEVERIA** preferir lista permitida vazia (credencial descobrível) no início da autenticação. Se o fluxo começar pelo identificador, **DEVE** devolver resposta indistinguível para conta inexistente ou sem passkey (identificadores de credencial fictícios, plausíveis e estáveis por identificador digitado, derivados com chave do servidor), limitar por origem e responder à falha sem dizer se a conta ou a assinatura estava errada. Porque: a lista de credenciais permitidas é devolvida antes de qualquer autenticação e revela quais contas existem.
25. **DEVE** abrir a sessão só com a conta ativa e a credencial não revogada, conferidas depois da verificação criptográfica. Porque: assinatura válida prova posse da chave, não que a conta ainda pode entrar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Produto de consumo, sem exigência regulatória de hardware | Aceite credenciais sincronizadas, atestação nenhuma | Defina política por papel e exija presa ao dispositivo onde necessário |
| Papéis privilegiados ou nível de assurance máximo exigido | Exija credencial presa ao dispositivo (BE desligado), atestação direta validada, chave não exportável | Aceite sincronizada com UV exigido |
| Usuário já tem senha e MFA | Ofereça passkey após login forte, mantenha senha como alternativa, mova a senha para "último recurso" gradualmente | Se conta nova, ofereça passkey no cadastro com recuperação definida |
| Fluxo precisa funcionar sem saber quem é o usuário | Use credenciais descobríveis e lista permitida vazia | Fluxo começa pelo identificador: envie a lista daquele usuário ou uma lista fictícia indistinguível (regra 24) |
| Login começa por campo de identificador | Habilite preenchimento automático com mediação condicional e, se falhar, siga ao fluxo por identificador | Botão explícito "entrar com passkey" |
| Passkey do usuário só existe em outro dispositivo | Use autenticação entre dispositivos (QR, proximidade) | Mantenha método de acesso alternativo |
| Verificação de usuário é requisito da política | Exija UV no pedido e confira o bit no servidor | Aceite UP apenas, e se UV for 0 peça segundo fator |
| Precisa de login sem senha sem suporte a passkey no cliente | Link ou código com expiração curta, uso único, limite de tentativas | Trate como autenticação de nível baixo, sem ligar a ações sensíveis |
| Várias credenciais por conta | Exiba lista com nome, tipo, último uso; permita remover | Se só uma credencial, bloqueie a remoção sem outro método |
| Muitos domínios do mesmo produto | Use sufixo de domínio compartilhado ou mecanismo de origens relacionadas | Cada domínio com credenciais próprias |

> Nota (posição minoritária): parte da indústria de pagamentos e do governo ainda não reconhece passkeys sincronizadas como "MFA formal" ou como nível máximo de assurance, e o NIST as exclui do AAL3; a posição dominante da indústria de consumo é que passkey sincronizada com verificação de usuário é a melhor opção prática disponível, superior a senha com OTP.

> Nota (posição minoritária): alguns autores recomendam sempre pedir atestação direta para conhecer a origem do autenticador. A orientação dominante é não pedir, por privacidade e compatibilidade.

## Checklist

**Ao planejar**

- [ ] Definido o identificador de RP e o conjunto fechado de origens aceitas.
- [ ] Decidido o nível de assurance por papel e se credencial sincronizada é aceitável em cada um.
- [ ] Decidido se atestação é necessária (padrão: não).
- [ ] Definido o esquema de armazenamento por credencial (ID, chave pública, contador, flags, AAGUID, nomes, datas, transportes).
- [ ] Definido o identificador opaco de usuário para uso nas credenciais.
- [ ] Definido método forte para permitir o registro de nova passkey (e a notificação ao usuário).
- [ ] Definida a convivência com senha e MFA: ordem de oferta, retirada gradual da senha, rota de recuperação ([recuperação de conta](./05-recuperacao-de-conta-e-verificacao-de-contato.md)).
- [ ] Definida a gestão de várias credenciais, incluindo bloqueio de remoção da última.
- [ ] Previsto o fluxo de detecção de suporte do cliente e fallback.

**Ao revisar**

- [ ] O desafio é aleatório, de uso único, com expiração e vinculado à sessão da cerimônia.
- [ ] Origem, tipo da operação e hash do identificador de RP são conferidos nas duas cerimônias.
- [ ] UP sempre exigido; UV lido nos dados quando exigido.
- [ ] Assinatura verificada com a chave pública do ID recebido; ID desconhecido falha.
- [ ] ID de credencial duplicado para outro usuário é rejeitado.
- [ ] Contador tratado como indício e flags BE/BS atualizadas a cada autenticação.
- [ ] Notificação enviada em registro e remoção de credencial.
- [ ] Não há como registrar passkey apenas com senha.
- [ ] Rate limit e logs nas rotas de cerimônia ([proteção dos fluxos](./04-protecao-dos-fluxos-de-autenticacao.md)).
- [ ] Ao remover credencial no servidor, o provedor é sinalizado quando possível.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Servidor aceita qualquer origem ou só confere o domínio por substring | Comparar a origem exata com lista fechada |
| Desafio fixo, previsível ou reutilizável | Gerar aleatório por cerimônia e invalidar após uso |
| Registro de passkey liberado a sessão aberta só com senha | Exigir método forte ou segundo fator antes do registro |
| Identificador de usuário na credencial é e-mail ou número sequencial | Usar identificador opaco, aleatório e estável |
| Contador igual a zero tratado como clonagem em credenciais sincronizadas | Ignorar quando ambos forem zero; decidir por risco |
| Atestação direta pedida a todos e cadastro falha para quem não a fornece | Pedir nenhuma por padrão; exigir só onde a política manda |
| Exigir credencial presa ao dispositivo a todos os usuários | Reservar a papéis privilegiados |
| Link mágico apresentado como "resistente a phishing" | Rotular como método de assurance baixo e preferir passkey |
| Link com validade longa, reutilizável ou sem limite de tentativas | Uso único, curto (minutos), limite de tentativas |
| Usuário não consegue ver ou remover credenciais, ou remove a última e perde a conta | Tela de gestão com bloqueio da última e notificação |
| Senha mantida indefinidamente ao lado da passkey, anulando o ganho | Retirar a senha gradualmente ou condicionar a uso de risco baixo |
| Biblioteca caseira para parsing e validação de atestação | Usar biblioteca madura e mantida |
| Credencial removida no servidor continua oferecida ao usuário | Sinalizar o provedor ou orientar remoção manual |

## Exemplo agnóstico

Esquema neutro de armazenamento:

```
credencial(
  id_credencial        bytes   PK,        -- único globalmente
  id_conta             FK conta,
  chave_publica        bytes,
  algoritmo            int,
  contador             int,               -- indício; pode ser 0
  transportes          lista,             -- recebidos no registro
  elegivel_backup      bool,              -- BE, fixo
  estado_backup        bool,              -- BS, atualizado a cada uso
  modelo_autenticador  uuid,              -- AAGUID
  nome                 texto,
  estado               texto,             -- ativa | revogada
  criada_em, ultimo_uso_em  timestamp
)
conta.id_usuario_opaco bytes(<=64)        -- vai no autenticador
```

Registro (servidor):

```
iniciar_registro(sessao):
  exigir sessao.nivel >= FORTE
  desafio = aleatorio(32); sessao.desafio = desafio (expira em minutos)
  retornar { desafio, rp_id, usuario{id_opaco,nome,exibicao},
             algoritmos_aceitos, excluir = ids_da_conta,
             credencial_descobrivel = exigida,
             verificacao_usuario = exigida_ou_preferida,
             atestacao = "nenhuma" }

concluir_registro(sessao, resposta):
  C = json(resposta.dados_cliente)
  exigir C.tipo == "criar" e C.desafio == consumir(sessao.desafio)
  exigir C.origem in ORIGENS_ACEITAS
  A = decodificar(resposta.objeto_atestacao).dados_autenticador
  exigir A.hash_rp == sha256(RP_ID)
  exigir A.presenca; se politica_uv: exigir A.verificado
  exigir A.algoritmo in algoritmos_aceitos
  se atestacao_exigida: validar cadeia contra ancoras por A.modelo
  exigir nao_existe(id_credencial)          -- em nenhuma conta; restrição única no banco
  salvar credencial(A.id, A.chave_publica, A.contador, A.BE, A.BS, A.modelo, ...)
  notificar(conta, "nova passkey")
```

Autenticação:

```
iniciar_autenticacao(identificador?):
  limitar_por_origem()
  se identificador ausente: permitidas = []                       -- preferido: credencial descobrível
  senao:
    permitidas = ids_ativos_da_conta(identificador)               -- mesma consulta exista ou não a conta
    se permitidas vazia: permitidas = ids_ficticios(identificador)  -- derivados com chave do servidor: estáveis e plausíveis
  desafio = aleatorio(32); guardar(desafio, permitidas, expira em minutos)
  retornar { desafio, rp_id, permitidas, verificacao_usuario }

concluir_autenticacao(resposta):          -- qualquer falha ou erro: a mesma resposta genérica, sem sessão
  C = json(resposta.dados_cliente)
  p = consumir(C.desafio); exigir p existe e nao expirou          -- atômico: um desafio, uma tentativa
  c = buscar(resposta.id_credencial); exigir c existe
  se p.permitidas nao vazia: exigir resposta.id_credencial in p.permitidas
  senao:                     exigir resposta.handle presente      -- sem identificador, é ele que diz quem é
  se resposta.handle presente: exigir resposta.handle == c.conta.id_opaco
  exigir C.tipo == "obter", C.origem in ORIGENS_ACEITAS
  A = resposta.dados_autenticador
  exigir A.hash_rp == sha256(RP_ID), A.presenca; se politica_uv: exigir A.verificado
  exigir verificar(c.chave_publica, A || sha256(resposta.dados_cliente), resposta.assinatura)
  em transacao, com a credencial travada:                         -- estado relido aqui: revogação paralela vale
    exigir c.estado == ativa e c.conta.situacao == ATIVA
    regressao = (A.contador != 0 ou c.contador != 0) e A.contador <= c.contador
    se regressao:
      registrar_sinal_de_risco(c)                                 -- grava antes de negar; não rebaixa o contador
    senao: c.contador = A.contador
    permitido = nao regressao ou politica_aceita_regressao(c)     -- erro na avaliação: nega
    se permitido: c.estado_backup = A.BS; c.ultimo_uso_em = agora
  confirmar; exigir permitido
  abrir_sessao(c.conta)
```

Convivência com senha (migração):

```
após login forte: se cliente_suporta_passkey e conta sem passkey -> oferecer criar
após N logins por passkey: oferecer remover a senha (opcional)
senha e recuperação continuam até a conta ter >=2 credenciais ou outro método válido
```

## Referências

**Livros**

- Yvonne Wilson, Abhishek Hingnikar, *Solving Identity Management in Modern Applications*, capítulos de autenticação e MFA — https://www.google.com/books/feeds/volumes?q=isbn:9781484250952 (aberto apenas o registro bibliográfico; a página da editora retornou acesso negado) — (não aberto: citado por conhecimento consolidado) — embasa: o papel de autenticação forte sem senha no conjunto de identidade (autenticação e autorização); as regras de cerimônia e de assurance foram confirmadas nas fontes abertas abaixo.

**Artigos/papers**

- W3C, *Web Authentication: An API for accessing Public Key Credentials, Level 3* (Recomendação, 25 de agosto de 2026; §7.1 e §7.2, passos de verificação no registro e na autenticação; §14.6.2, enumeração de usuários) — https://www.w3.org/TR/webauthn-3/ — embasa: passos de validação, identificador de credencial único entre contas, `user handle` obrigatório quando o usuário não foi identificado antes, contador como sinal cuja reação cabe à parte confiante, semântica de BE e BS, credenciais descobríveis, regras de RP ID, e lista fictícia estável por identificador contra enumeração (medida não normativa).
- NIST, *SP 800-63B-4, Digital Identity Guidelines: Authentication and Authenticator Management* — https://pages.nist.gov/800-63-4/sp800-63b.html — embasa: resistência a phishing por vinculação ao nome do verificador, autenticadores sincronizáveis (aceitos até AAL2, não em AAL3), vedação de e-mail como canal fora de banda, limites de códigos manuais.
- Bonneau, Herley, van Oorschot, Stajano, *The Quest to Replace Passwords: A Framework for Comparative Evaluation of Web Authentication Schemes*, IEEE S&P 2012 — https://www.cl.cam.ac.uk/~fms27/papers/2012-BonneauHerOorSta-password--oakland.pdf — embasa: quadro de comparação por usabilidade, facilidade de adoção e segurança, e avaliação de alternativas à senha (apenas estrutura legível; texto compactado não foi lido).

**Blogs**

- web.dev, *Passkey registration* — https://web.dev/articles/passkey-registration — embasa: verificar conta antes de registrar, `user.id` opaco, `excludeCredentials`, armazenar AAGUID/BE, nome de credenciais, sinalização de credencial desconhecida, notificação após registro.
- web.dev, *Sign in with a passkey through form autofill* — https://web.dev/articles/passkey-form-autofill — embasa: mediação condicional, desafio novo por tentativa, lista permitida vazia, cancelamento da chamada pendente, fallback para senha.

**Sites/guias de referência**

- passkeys.dev, *What are passkeys?* — https://passkeys.dev/docs/intro/what-are-passkeys/ — embasa: definição, servidor guarda apenas chave pública, uso restrito ao serviço correto.
- passkeys.dev, *Terms* — https://passkeys.dev/docs/reference/terms/ — embasa: definições de credencial descobrível, provedor de passkeys, atestação, UV e UP.
- webauthn.guide — https://webauthn.guide/ — embasa: fluxos de registro e autenticação, o que o servidor armazena e verifica, valores de preferência de atestação.
- FIDO Alliance, *Passkeys* — https://fidoalliance.org/passkeys/ — embasa: sincronizada versus presa ao dispositivo, autenticação entre dispositivos, resistência a phishing, ressalvas regulatórias.
