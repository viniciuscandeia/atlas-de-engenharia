---
assunto: identidade-e-acesso
topico: sessoes
resumo: "Como manter o estado autenticado ao longo do tempo: modelo com estado ou autocontido, identificadores, ciclo de vida, expiração, revogação, logout, dispositivos e armazenamento distribuído."
quando_ler: "ao projetar o que acontece depois do login: escolher o modelo de sessão, definir expirações, logout, revogação e listagem de dispositivos"
relacionados: [identidade-e-acesso/03-autenticacao-por-senha, identidade-e-acesso/08-autenticacao-adaptativa-e-reautenticacao, identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/12-autenticacao-por-tipo-de-cliente, identidade-e-acesso/14-autenticacao-federada-e-logon-unico]
---
# Sessões

## Conceitos

**Sessão** é o estado que liga uma sequência de requisições a um sujeito já autenticado, para que ele não precise provar identidade a cada chamada. A autenticação acontece uma vez (ou poucas); a sessão carrega o resultado no tempo. O **segredo de sessão** é o que o cliente apresenta em cada requisição. Quem o possui é, para o servidor, o sujeito: é um credencial ao portador (bearer). Roubar o segredo equivale a roubar a conta pelo tempo em que ele valer, sem passar por senha nem segundo fator.

Consequências:

- A sessão herda o nível de garantia do evento de autenticação que a criou. Pode ser tratada como de nível menor, nunca maior.
- A segurança da sessão é limitada por três coisas: imprevisibilidade do identificador, proteção do segredo no cliente e no transporte, e capacidade do servidor de encerrá-la.
- A presença de um segredo de sessão prova continuidade, não presença atual do usuário. Por isso existem expirações e reautenticação.

**Modelos de sessão**

| Modelo | Onde mora o estado | Segredo apresentado | Revogação | Custo por requisição |
|---|---|---|---|---|
| Opaco com estado no servidor | Armazenamento de sessões do servidor | Identificador aleatório sem significado | Imediata: apagar o registro | Uma consulta ao armazenamento |
| Autocontido (sem estado) | No próprio segredo, assinado ou cifrado | Credencial com atributos e validade embutidos | Difícil: válido até expirar, salvo lista de revogação | Verificação criptográfica local |
| Híbrido | Credencial de vida curta autocontida + registro de sessão no servidor | Credencial curta, renovada contra o registro | Efetiva em até a vida da credencial curta | Local; consulta só na renovação |

Pontos de projeto que todo modelo compartilha: identificador ou segredo imprevisível, expiração por inatividade e absoluta aplicadas no servidor, renovação do segredo em mudança de privilégio, logout que invalida de fato, e visibilidade das sessões ativas.

**Fixação e sequestro.** Na *fixação*, o atacante faz a vítima autenticar-se usando um identificador que o atacante já conhece (obtido antes do login); sem renovação após o login, o atacante passa a ter uma sessão autenticada. No *sequestro*, o atacante obtém o segredo de uma sessão legítima (script injetado, malware no cliente, interceptação, log, referência em URL) e o reutiliza em outro dispositivo.

**Vinculação ao contexto do cliente.** Ligar a sessão a propriedades do cliente (rede, tipo de agente, certificado, chave criptográfica do dispositivo) permite detectar uso por quem não é o cliente original. Propriedades fracas (endereço de rede, descrição do agente) geram falso positivo e servem como sinal, não como prova. Vinculação por chave privada guardada em hardware no dispositivo, com renovação periódica por prova de posse, torna o segredo roubado inútil fora do dispositivo, mas depende de suporte do cliente.

**Sessão da aplicação e sessão no provedor de identidade.** Em logon único, existem duas (ou mais) sessões independentes: a do provedor de identidade e a de cada aplicação. Encerrar uma não encerra a outra por padrão. A aplicação é autoridade sobre as próprias regras de reautenticação, mesmo que o provedor consiga emitir nova asserção a partir da sessão dele. Detalhes de protocolo ficam em [Autenticação federada e logon único](./14-autenticacao-federada-e-logon-unico.md).

**Fora deste tópico.** Atributos de cookie, CSRF e demais defesas do navegador: [seguranca-por-design](../seguranca-por-design/) e [Autenticação por tipo de cliente](./12-autenticacao-por-tipo-de-cliente.md). Formato e validação de tokens: [Tokens de acesso e de identidade](./10-tokens-de-acesso.md). "Sessão" como garantia de consistência (ler as próprias escritas): [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Cache e armazenamento distribuído em geral: [escalabilidade-e-performance](../escalabilidade-e-performance/). Mecânica de renovação e revogação de credenciais em geral: [Renovação e revogação de sessões e tokens](./11-renovacao-e-revogacao-de-credenciais.md).

## Regras

### Identificador e segredo

1. **DEVE** gerar o segredo de sessão com gerador criptográfico de números aleatórios, com pelo menos 128 bits de aleatoriedade (o piso normativo é 64 bits). Porque: 64 bits é o mínimo para resistir a adivinhação online; 128 dá folga contra identificadores com parte previsível.
2. **DEVE** tratar o identificador como valor opaco sem significado: sem ID de usuário, papel, horário nem dado pessoal dentro dele. Porque: o conteúdo vaza por logs e inspeção, e dados na sessão ficam do lado do servidor.
3. **DEVE** aceitar apenas identificadores emitidos pelo próprio servidor (modo estrito): identificador desconhecido recebe um novo e gera alerta. Porque: bloqueia fixação por identificador injetado.
4. **DEVE** criar o segredo somente como resposta direta a um evento de autenticação, nunca antes de ele ocorrer com privilégio. Porque: sessão pré-login nunca deve valer como sessão autenticada.
5. **DEVE** transportar o segredo apenas por canal protegido, nunca em URL, e nunca rebaixar uma sessão autenticada para canal sem proteção. Porque: URL vaza por histórico, logs e cabeçalho de referência.
6. **DEVE** validar o identificador recebido como qualquer entrada não confiável (formato e tamanho) antes de consultar o armazenamento. Porque: evita injeção e consultas custosas com lixo.
7. **DEVERIA** guardar no servidor apenas um verificador do segredo (resumo criptográfico), separando um identificador público de consulta de um segredo secreto, e comparar em tempo constante. Porque: vazamento do armazenamento não entrega sessões utilizáveis.
8. **DEVERIA** usar nome genérico para o cookie/campo de sessão. Porque: nomes que revelam a tecnologia facilitam reconhecimento.
9. **EVITAR** guardar o segredo de sessão em armazenamento do navegador legível por script. Porque: qualquer injeção de script o lê; prefira mecanismo inacessível a script (detalhes em [seguranca-por-design](../seguranca-por-design/)).
10. **EVITAR** persistir o segredo ao portador entre reinicializações do aplicativo ou do dispositivo, salvo recurso explícito "manter conectado". Porque: reduz a janela de roubo.

### Ciclo de vida

11. **DEVE** emitir um segredo novo e destruir o antigo no login, na elevação de privilégio, na troca de senha, na mudança de papel e ao entrar em operação sensível que exija reautenticação. Porque: fecha fixação e invalida segredo que um atacante possa ter observado antes do evento.
12. **DEVE** aplicar expiração por inatividade e expiração absoluta, ambas no servidor, em toda sessão. Porque: só a inatividade permite que atividade de atacante mantenha a sessão viva para sempre; só a absoluta deixa sessão ociosa aberta.
13. **DEVE** resetar ambos os temporizadores quando houver reautenticação bem-sucedida, e apenas o de inatividade quando houver atividade. Porque: atividade não prova presença do usuário, então não pode estender o limite absoluto.
14. **DEVE** tratar a expiração do cookie ou do segredo no cliente como conveniência, nunca como mecanismo de aplicação. Porque: o cliente pode reapresentar o segredo depois do prazo, e navegadores podem restaurar sessões.
15. **DEVE** exigir reautenticação antes de ações sensíveis (troca de senha, e-mail, fator, dado de pagamento) e depois de login de dispositivo novo ou suspeito, conforme [Autenticação adaptativa, elevação e reautenticação](./08-autenticacao-adaptativa-e-reautenticacao.md). Porque: sessão antiga pode estar em mãos erradas.
16. **DEVERIA** renovar periodicamente o segredo em sessões longas, mantendo o antigo válido por uma janela curta e retirando-o depois que o cliente trocar. Porque: limita a vida de cada segredo; a janela cobre requisições em voo, mas deixa uma corrida com quem tiver o antigo.
17. **DEVERIA** avisar o usuário antes da expiração quando a interface permitir, oferecendo continuar. Porque: evita perda de trabalho e reduz pressão para prazos longos.
18. **EVITAR** deixar o cliente controlar o relógio da sessão (prazo vindo do cliente). Porque: o cliente é não confiável.

### Logout, revogação e encerramento

19. **DEVE** invalidar a sessão no servidor no logout, e revogar todos os segredos da sessão lógica, inclusive os de rotação e os em janela de tolerância. Porque: apagar o cookie no cliente não encerra o segredo copiado.
20. **DEVE** encerrar todas as outras sessões e famílias de renovação na troca de senha, na redefinição e na remoção de fator. A sessão que fez a troca, com reautenticação, continua com segredo novo; na redefinição por recuperação, nenhuma continua. Porque: troca de senha após suspeita é inútil se a sessão do atacante continua válida. Referências: [Renovação e revogação](./11-renovacao-e-revogacao-de-credenciais.md) e [Recuperação de conta e verificação de contato](./05-recuperacao-de-conta-e-verificacao-de-contato.md).
21. **DEVE** permitir ao usuário listar as sessões e dispositivos ativos (rótulo do dispositivo, criação, último uso, local aproximado) e encerrar qualquer uma ou todas, exigindo reautenticação para o encerramento em massa. Porque: dá ao titular controle sobre acessos esquecidos e é o único meio de reação do usuário.
22. **DEVE** ter encerramento administrativo de sessões de um usuário, protegido por privilégio forte e registrado em auditoria. Porque: resposta a incidente e desligamento de pessoas.
23. **DEVE** definir explicitamente o alcance do logout: local (só este dispositivo), global (todos os dispositivos da conta) e, em logon único, também o encerramento da sessão do provedor de identidade e a propagação às demais aplicações. Porque: expectativas conflitantes sobre "sair" geram sessões órfãs.
24. **DEVERIA** registrar eventos de ciclo de vida (criação, renovação, destruição, expiração, encerramento forçado, uso inválido) com identificador de correlação derivado por resumo salgado, nunca o segredo bruto. Porque: o log vira insumo de detecção sem se tornar fonte de sequestro.
25. **EVITAR** logout que apenas remove o segredo do cliente em modelos autocontidos sem nenhum mecanismo de revogação no servidor. Porque: o segredo continua válido até expirar.

### Vinculação, detecção e simultaneidade

26. **DEVERIA** vincular a sessão a sinais do cliente e tratar mudança durante a sessão como evento de risco (alertar, pedir reautenticação, encerrar), não como autenticação. Porque: rede móvel, proxies e agentes forjados tornam esses sinais ruidosos.
27. **DEVERIA** detectar bifurcação de sessão: o servidor guarda o último marcador emitido e compara com o recebido; marcador antigo indica cópia do segredo em uso. Porque: é um dos poucos sinais de roubo que não dependem de heurística de rede.
28. **DEVERIA**, para clientes que suportam, vincular a sessão a chave privada do dispositivo, com credencial de vida curta renovada por prova de posse. Porque: torna o segredo roubado inútil fora do dispositivo. A lista de clientes compatíveis ainda é restrita; mantenha fallback.
29. **DEVE** decidir de forma explícita se permite sessões simultâneas por conta e, se limitar, escolher entre encerrar a mais antiga ou deixar o usuário escolher. Porque: o comportamento implícito costuma divergir do requisito.
30. **EVITAR** tratar endereço de rede ou descrição do agente como prova de identidade da sessão. Porque: são falsificáveis e instáveis.

### Armazenamento e escala

31. **DEVE** tratar o armazenamento de sessões como componente crítico de disponibilidade e segurança: acesso restrito, cifragem de backups e réplicas, TTL nativo para expiração automática. Porque: perder o armazenamento desloga todos; vazá-lo (sem verificadores) entrega todas as sessões.
32. **DEVE** projetar a falha do armazenamento: definir se a aplicação falha fechada (nega acesso) ou usa cache local curto, e nunca aceitar sessão não verificada. Porque: falhar aberto é fuga de autenticação.
33. **DEVERIA** manter a sessão fora da memória de cada instância (armazenamento compartilhado e replicado, ou credencial autocontida), em vez de afinidade de instância. Porque: afinidade acopla a sessão à instância e impede escala e substituição livres.
34. **DEVERIA** indexar sessões por usuário além do identificador. Porque: logout global, listagem de dispositivos e troca de senha precisam encontrar todas as sessões de uma conta.
35. **DEVERIA**, em modelo autocontido, manter uma lista de revogação dimensionada pela vida máxima do segredo (só entram nela sessões que ainda não expiraram), distribuída aos verificadores. Porque: entradas mais antigas que a validade são inúteis.
36. **EVITAR** gravar no armazenamento de sessões em toda requisição só para atualizar "último acesso". Porque: gera carga de escrita; atualize em intervalos (por exemplo, a cada alguns minutos).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Revogação imediata, logout global e lista de dispositivos são requisitos, e o cliente é um navegador do seu domínio | Sessão opaca com estado no servidor | Avalie híbrido |
| Muitos serviços ou fronteiras de confiança precisam validar a sessão sem consultar um armazenamento central | Credencial autocontida de vida curta (minutos), com sessão renovável registrada no servidor (híbrido) | Opaca com estado, validada por um serviço de sessão |
| Credencial autocontida pura e a revogação imediata é exigida | Complemente com lista de revogação limitada pela vida da credencial, ou encurte a vida | Aceite a janela de expiração como risco documentado |
| Tráfego tão alto que a consulta por requisição é o gargalo medido | Cache local curto no verificador (TTL de segundos) sobre o armazenamento de sessões, aceitando atraso de revogação igual ao TTL | Consulta direta |
| Aplicação de alto valor (financeiro, administrativo) | Inatividade de 2 a 15 minutos, absoluta de horas, reautenticação para operações sensíveis | Inatividade de 15 a 30 minutos para baixo risco |
| Aplicação de uso corrido em jornada de trabalho | Absoluta de 4 a 8 horas, inatividade de 15 a 30 minutos | Ajuste ao nível de garantia exigido (tabela a seguir) |
| Recurso "manter conectado" | Segredo separado de longa vida, de uso restrito a reemitir sessões, com rotação e vinculação ao dispositivo, e reautenticação periódica | Sem recurso, sessão curta |
| Cliente suporta vinculação por chave de dispositivo | Credencial curta + renovação por prova de posse | Sessão com sinais de risco e detecção de bifurcação |
| Login único corporativo | Sessão própria da aplicação com limites próprios; logout local + canal de logout propagado | Aceite que sair da aplicação não sai do provedor e informe o usuário |
| Troca de senha, redefinição ou remoção de fator | Encerrar todas as outras sessões; a que fez a troca continua com segredo novo | Redefinição por recuperação: encerrar todas, sem exceção |
| Várias instâncias da aplicação | Armazenamento replicado com TTL e índice por usuário | Credencial autocontida |

**Referência normativa para limites de reautenticação** (níveis de garantia de autenticação, valores máximos de referência):

| Nível | Limite absoluto | Inatividade |
|---|---|---|
| Baixo (1) | no máximo 30 dias (recomendado) | opcional |
| Intermediário (2) | no máximo 24 horas (recomendado) | no máximo 1 hora (recomendado) |
| Alto (3) | no máximo 12 horas (exigido) | no máximo 15 minutos (recomendado) |

O padrão de verificação de aplicações, na edição vigente, não fixa números: pede que os prazos de inatividade e absoluto venham de análise de risco documentada, com justificativa para cada desvio da norma acima. Os valores dependem do valor protegido, do risco da fraude, do tipo de dispositivo (compartilhado ou pessoal) e do custo de nova autenticação para o usuário; documente-os.

> Nota (posição minoritária): parte da literatura defende credenciais autocontidas como padrão para escalar sem estado no servidor. A posição dominante em guias de segurança de aplicações é manter o significado da sessão no servidor e usar credenciais autocontidas apenas com vida curta e renovação contra o servidor. Empresas em grande escala combinam os dois: credencial autocontida nos gateways mais um conjunto de revogações distribuído, mantido só pela janela de validade.

> Nota (posição minoritária): o padrão de verificação de aplicações pede apenas oferecer ao usuário a opção de encerrar as outras sessões depois de trocar um fator. Este tópico encerra sempre, porque quem troca a senha por suspeita não deve depender de marcar uma caixa.

> Nota (posição minoritária): vincular a sessão ao endereço de rede é recomendado por alguns guias como controle padrão; a prática atual o trata como sinal de risco, porque usuários móveis trocam de rede com frequência.

## Checklist

**Ao planejar**

- [ ] O modelo (opaco, autocontido, híbrido) foi escolhido pelo requisito de revogação e de escala, e documentado.
- [ ] Limites de inatividade e absoluto estão definidos por perfil de risco e nível de garantia.
- [ ] Está definido o que é logout local, global e (se houver logon único) propagado.
- [ ] Eventos que renovam o segredo estão listados (login, elevação, troca de senha, mudança de papel).
- [ ] Eventos que encerram sessões estão listados (troca e reset de senha, remoção de fator, suspensão da conta, desprovisionamento).
- [ ] Armazenamento de sessões tem TTL, índice por usuário, replicação e comportamento definido na falha.
- [ ] Há tela de dispositivos ativos com encerramento individual e em massa.
- [ ] Política de sessões simultâneas decidida.
- [ ] Sinais de risco (vinculação, bifurcação) definidos, com resposta graduada.
- [ ] Logs de ciclo de vida definidos, sem segredo bruto.

**Ao revisar**

- [ ] O identificador vem de gerador criptográfico e tem pelo menos 128 bits.
- [ ] O identificador não contém dado de usuário e nunca aparece em URL, log ou mensagem de erro.
- [ ] Identificador desconhecido é rejeitado, não adotado.
- [ ] O segredo muda no login e em mudança de privilégio, e o antigo morre.
- [ ] Ambos os temporizadores são aplicados no servidor; o cliente não define prazos.
- [ ] Logout invalida no servidor, inclusive segredos em rotação.
- [ ] Troca/reset de senha encerra as demais sessões; testado.
- [ ] Teste de sessão encerrada reapresentada (replay) retorna negação.
- [ ] A falha do armazenamento não abre acesso.
- [ ] O verificador está armazenado como resumo; o armazenamento é restrito e cifrado em repouso.
- [ ] A atualização de "último acesso" não gera escrita por requisição.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mesmo identificador antes e depois do login | Regenerar o segredo na autenticação e destruir o anterior |
| Identificador previsível (contador, horário, ID de usuário codificado) | Aleatoriedade criptográfica e identificador opaco |
| Aplicação aceita o identificador enviado em URL ou parâmetro | Aceitar só pelo canal definido e rejeitar o resto |
| Logout só apaga o cookie no navegador | Invalidar no servidor e revogar todos os segredos da sessão |
| Credencial autocontida de dias ou semanas sem lista de revogação | Vida de minutos com renovação contra registro de sessão, ou lista de revogação |
| Só há expiração por inatividade | Adicionar limite absoluto |
| Só há expiração absoluta e nenhuma por inatividade | Adicionar limite por inatividade |
| Troca de senha não encerra sessões antigas | Encerrar as demais sessões sempre, sem depender de escolha do usuário |
| Sessão guardada na memória de uma instância com afinidade | Armazenamento compartilhado ou credencial autocontida |
| Armazenamento de sessões é ponto único sem replicação | Replicar, definir falha fechada, dimensionar capacidade de leitura |
| Armazenamento guarda o segredo em claro | Guardar identificador público + resumo do verificador |
| Gravação de "último acesso" a cada requisição | Atualizar em intervalos |
| Segredo bruto em logs, traces ou relatórios de erro | Registrar apenas resumo salgado |
| Sessão encerrada se o endereço de rede muda, sem exceção | Usar como sinal de risco e pedir reautenticação |
| Painel administrativo de sessões sem proteção forte | Privilégio forte, reautenticação e auditoria |
| Sessão da aplicação sobrevive ao desligamento do usuário no provedor | Propagar o encerramento (canal de logout, ou vida curta + renovação consultando o provedor) |
| Prazo de expiração vindo do cliente | Prazos só no servidor |

## Exemplo agnóstico

Modelo híbrido: registro de sessão no servidor, credencial de acesso autocontida de vida curta, logout global por contador de versão.

```text
-- esquema neutro
tabela sessao (
  id_publico        texto  chave,         -- aleatório, 128 bits, sem significado
  verificador_hash  texto,                -- hash do segredo; segredo nunca armazenado
  id_usuario        id,
  versao_usuario    inteiro,              -- cópia de usuario.versao_sessoes na criação
  criada_em         instante,
  ultimo_uso        instante,
  expira_absoluta   instante,             -- última autenticação + limite absoluto
  rotulo_dispositivo texto,
  contexto          json,                 -- sinais de risco no login (rede aproximada, agente)
  revogada_em       instante nulo
)
indice sessao(id_usuario)
tabela usuario ( ..., versao_sessoes inteiro )   -- incrementar = logout global

função criar_sessao(usuario, contexto, nivel_autenticacao, expira_absoluta):
    id       = aleatorio_criptografico(16 bytes)
    segredo  = aleatorio_criptografico(24 bytes)
    gravar sessao(id, hash(segredo), usuario.id, usuario.versao_sessoes,
                  agora, agora, expira_absoluta, ...)
    retornar id + "." + segredo        -- ao cliente, uma única vez

função validar_sessao(segredo_recebido):
    (id, segredo) = separar(segredo_recebido)
    se formato_invalido(id, segredo): negar
    s = buscar sessao onde id_publico = id
    se s é nulo ou não comparar_tempo_constante(hash(segredo), s.verificador_hash): negar
    se s.revogada_em não é nulo: negar
    se agora > s.expira_absoluta: negar
    se agora - s.ultimo_uso > LIMITE_INATIVIDADE: negar
    se s.versao_usuario < usuario(s.id_usuario).versao_sessoes: negar   -- logout global
    se agora - s.ultimo_uso > INTERVALO_ATUALIZACAO: s.ultimo_uso = agora   -- não gravar toda vez
    retornar s

-- login: criar_sessao(..., expira_absoluta = agora + LIMITE_ABSOLUTO[nivel])

função trocar_segredo(sessao, nivel, reautenticou):    -- elevação, mudança de papel ou de organização
    em transação:
        se revogar_se_ativa(sessao) não alterou linha: negar        -- já encerrada por logout paralelo
        prazo = reautenticou ? agora + LIMITE_ABSOLUTO[nivel] : sessao.expira_absoluta   -- sem prova nova, herda
        retornar criar_sessao(usuario, contexto_atual, nivel, prazo)

função logout_local(sessao):  sessao.revogada_em = agora
função logout_global(usuario_id):
    em transação:
        usuario.versao_sessoes += 1            -- invalida todas, inclusive credenciais em voo
        marcar todas as sessao do usuario como revogadas   -- limpeza e listagem

função trocar_senha(usuario, sessao_atual, senha_atual, senha_nova):
    exigir senha_atual correta                 -- reautenticação na hora
    em transação, com a linha do usuario travada:
        exigir sessao_atual ainda ativa
        gravar credencial nova
        logout_global(usuario)                 -- derruba também a sessão atual
        nova = criar_sessao(usuario, contexto_atual, nivel, agora + LIMITE_ABSOLUTO[nivel])   -- lê a versão já incrementada
        inserir_saida("credencial_alterada", usuario)      -- aviso e propagação, ver tópico 11
    retornar nova                              -- resposta perdida: o usuário entra com a senha nova

função emitir_credencial_acesso(sessao):       -- vida curta, para os demais serviços
    retornar assinar({sub: usuario, sid: sessao.id, ver: sessao.versao_usuario,
                      exp: agora + 5 minutos})

função renovar_credencial(sessao_validada):    -- passa por validar_sessao: é aqui que a revogação passa a valer
    retornar emitir_credencial_acesso(sessao_validada)
```

Efeitos: logout local e global valem na próxima validação de sessão; serviços que só verificam a credencial curta percebem a revogação em até 5 minutos; reduzir esse prazo ou propagar um conjunto de revogações aos verificadores (apenas sessões ainda não expiradas) encurta a janela.

## Referências

**Livros**

- Neil Madden, *API Security in Action*, cap. 6 (tokens autocontidos, revogação, tokens híbridos) — https://livebook.manning.com/book/api-security-in-action/chapter-6 — embasa: compromisso entre estado no cliente e armazenamento no servidor e o recurso de tokens híbridos para revogação (só o sumário e o texto de abertura foram acessíveis; o detalhe do capítulo é citado por conhecimento consolidado, e a regra equivalente é confirmada pelas fontes abertas abaixo).

**Artigos/papers**

- NIST, *SP 800-63B-4: Digital Identity Guidelines — Authentication and Authenticator Management*, seção de gestão de sessão e seções de nível de garantia — https://pages.nist.gov/800-63-4/sp800-63b/session/ e https://pages.nist.gov/800-63-4/sp800-63b.html — embasa: segredo de pelo menos 64 bits, limites absoluto e de inatividade por nível de garantia, herança do nível, reautenticação reinicia temporizadores, segredo de sessão em armazenamento legível por script desaconselhado, sessões vinculadas a posse de chave com limites mantidos, autoridade da aplicação em sessão federada.
- Google Chrome, *Device Bound Session Credentials* (documentação e rascunho W3C associado) — https://developer.chrome.com/docs/web-platform/device-bound-session-credentials.md.txt — embasa: vinculação da sessão a chave de dispositivo, credencial curta renovada por prova de posse, fallback e limitações.

**Blogs**

- Slack Engineering, *Catching Compromised Cookies* — https://slack.engineering/catching-compromised-cookies/ — embasa: detecção de bifurcação por marcador de último acesso, atualização em duas fases, falsos positivos por requisições concorrentes e clientes que não recebem a atualização.
- Canva Engineering, *Session revocations at scale* — https://canva.dev/blog/engineering/session-revocations-at-scale — embasa: conjunto de revogações distribuído aos verificadores e dimensionado pela janela de validade, consulta direta ao armazenamento na renovação, evitar carga de inicialização no banco.

**Sites/guias de referência**

- OWASP, *Session Management Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — embasa: propriedades do identificador, armazenamento de verificador, modo estrito, renovação em mudança de privilégio, expirações (valores sugeridos), logout, sessões simultâneas, vinculação e detecção.
- OWASP, *Application Security Verification Standard 5.0.0 (maio de 2025), capítulo V7 Gestão de sessão* — https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x16-V7-Session-Management.md — embasa: requisitos 7.1.1 e 7.3.x (prazos por análise de risco documentada), 7.2.3 e 7.2.4 (128 bits de entropia, segredo novo na autenticação e na reautenticação), 7.4.x (encerramento no servidor, ao desativar a conta, opção de encerrar as demais sessões após troca de fator, encerramento administrativo) e 7.5.2 (ver e encerrar sessões).
- MDN Web Docs, *Using HTTP cookies* — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies — embasa: cookies de sessão versus persistentes, expiração no cliente não confiável, regeneração do cookie ao autenticar contra fixação.
