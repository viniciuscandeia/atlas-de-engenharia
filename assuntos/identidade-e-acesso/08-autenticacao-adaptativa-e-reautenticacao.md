---
assunto: identidade-e-acesso
topico: autenticacao-adaptativa-e-reautenticacao
resumo: "Autenticação como decisão proporcional ao risco: sinais de contexto, elevação de garantia (step-up), reautenticação recente, expressão de nível e momento da autenticação em sessões e tokens, e reação a mudança de risco durante a sessão."
quando_ler: "ao definir quais operações exigem reautenticação ou fator mais forte, ao desenhar claims de nível/momento de autenticação em tokens, ou ao projetar avaliação de risco e reação no meio da sessão"
relacionados: [identidade-e-acesso/03-autenticacao-por-senha, identidade-e-acesso/04-protecao-dos-fluxos-de-autenticacao, identidade-e-acesso/05-recuperacao-de-conta-e-verificacao-de-contato, identidade-e-acesso/06-autenticacao-multifator, identidade-e-acesso/07-passkeys-e-autenticacao-sem-senha, identidade-e-acesso/09-sessoes, identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/20-arquitetura-de-decisao-de-autorizacao, seguranca-por-design]
---
# Autenticação adaptativa, elevação e reautenticação

## Conceitos

**Autenticação como decisão contínua.** O login clássico é um evento único: passou, ganhou sessão, acabou. A abordagem adaptativa trata a confiança como um valor que depende de quem pede, de onde, com que dispositivo, para fazer o quê e há quanto tempo foi provada a identidade. O nível de prova exigido é proporcional ao risco da operação e ao risco do contexto.

**Dois eixos independentes, que não se confundem.**

- **Garantia (força):** quão forte foi o método usado no evento de autenticação (um fator, dois fatores, fator resistente a phishing). Expressa-se como uma classe de contexto de autenticação (ACR) e, opcionalmente, como lista de métodos usados (AMR).
- **Recência (momento):** quando o usuário provou ativamente a identidade pela última vez (`auth_time`). Uma sessão pode estar viva há dias; a última prova ativa pode ter sido há minutos ou há semanas.

Operação sensível costuma exigir um dos eixos, o outro ou ambos: "garantia mínima X **e** prova há no máximo N segundos".

**Termos.**

- **Evento de autenticação:** o momento em que o usuário interagiu com o provedor de identidade e provou controle de um autenticador. Renovar token ou reutilizar cookie de sessão **não** é evento de autenticação.
- **Step-up (elevação):** subir a garantia (ou a recência) da sessão existente quando uma operação exige mais do que o já provado. A sessão não é destruída; ganha um evento de autenticação mais forte ou mais novo.
- **Reautenticação:** repetir a prova de identidade numa sessão viva, para renovar a recência. Pode ser com o mesmo método do login ou com um método mais forte.
- **Autenticação adaptativa / baseada em risco:** o sistema calcula risco a partir de sinais e escolhe a ação: permitir, pedir fator adicional, bloquear, revogar.
- **Avaliação contínua de acesso:** o emissor de credenciais e o consumidor (serviço protegido) trocam sinais durante a sessão para que mudanças de estado (conta desativada, senha trocada, risco elevado, mudança de rede) tenham efeito em minutos, não só quando o token expira.

**Relação com MFA.** A autenticação multifator (MFA) é o principal mecanismo de elevação: o "fator adicional" dos desafios é um segundo ou terceiro fator, e a "garantia" é função de quais fatores foram combinados. A mecânica de cada fator está em [Autenticação multifator](./06-autenticacao-multifator.md) e [Passkeys e autenticação sem senha](./07-passkeys-e-autenticacao-sem-senha.md); este tópico trata de **quando** pedir e **como** o serviço sabe. Motores de fraude transacional ficam fora do escopo (ver [seguranca-por-design](../seguranca-por-design/) e [dominios-especializados](../dominios-especializados/)); sessões e tokens em [Sessões](./09-sessoes.md) e [Tokens de acesso e de identidade](./10-tokens-de-acesso.md); revogação em [Renovação e revogação](./11-renovacao-e-revogacao-de-credenciais.md); recuperação em [Recuperação de conta](./05-recuperacao-de-conta-e-verificacao-de-contato.md).

**Princípio de fronteira.** Sinais de risco **não substituem** um fator de autenticação e **não elevam** o nível de garantia. Servem para decidir quando pedir mais, nunca para dispensar a prova que a operação exige. A garantia vem do método usado no evento; o risco decide se aquele evento ainda é suficiente.

**Quem decide o quê (separação de responsabilidades).**

- O **serviço protegido** conhece a sensibilidade da operação, então é ele quem declara "preciso de garantia X, prova com no máximo N segundos".
- O **provedor de identidade** sabe como autenticar, então executa o desafio e emite a prova no formato padronizado.
- O **cliente** é o intermediário: recebe o desafio do serviço, leva o usuário ao provedor e repete a chamada com a credencial nova.
- O **motor de risco** (no provedor ou ao lado dele) produz pontuação a partir de sinais e a entrega como decisão ou como sinal.

**Autoridade na sessão federada.** O provedor de identidade e a aplicação mantêm sessões separadas. A sessão da aplicação pode expirar enquanto a do provedor segue viva, e o provedor pode emitir nova asserção sem nova prova ativa. Por isso, a aplicação (ou o serviço) é a autoridade sobre se o requisito de recência foi atendido: deve ler o momento real do evento de autenticação, e não confiar que "veio do provedor agora".

## Regras

1. **DEVE** classificar as operações por sensibilidade e declarar, por operação, a garantia mínima e a recência máxima exigidas, em política centralizada e versionada. Porque: sem classificação explícita, o step-up vira decisão ad hoc, inconsistente entre serviços.
2. **DEVE** exigir reautenticação recente (ou elevação) antes de operações que dão controle permanente da conta ou movem valor: trocar ou remover credencial e fator, trocar e-mail ou telefone de recuperação, cadastrar dispositivo confiável, gerar ou revogar chave de API, alterar dados de pagamento ou destino de pagamento, exportar dados em massa, excluir a conta, conceder papel administrativo, aprovar transação acima de um limite. Porque: esses são os alvos de quem sequestrou uma sessão; o atacante tem a sessão, não a credencial.
3. **DEVE** distinguir garantia e recência e guardar ambos no evento de autenticação: nível/método (ACR, AMR) e instante (`auth_time`). Porque: um serviço só consegue exigir "mais forte" ou "mais recente" se os dois dados existem na credencial que ele recebe.
4. **DEVE** fazer o serviço protegido validar o nível e a recência a cada operação sensível, com a credencial apresentada, e responder com um desafio padronizado quando não bastarem (código de erro de autenticação insuficiente, com o nível e/ou a idade máxima exigidos). Porque: validar só no login deixa a elevação contornável por chamada direta à API.
5. **DEVE** ligar o nível e o instante ao evento de autenticação e mantê-los **imutáveis** em renovações. Renovar um token não pode "rejuvenescer" `auth_time` nem subir o ACR. Porque: renovação é prova de posse do token, não prova de identidade do usuário.
6. **DEVE** fazer o provedor de identidade falhar de forma explícita quando não puder atender o nível pedido (erro de requisitos de autenticação não atendidos), em vez de devolver credencial de nível inferior. Porque: devolver credencial insuficiente cria laço infinito de desafio, redirecionamento e rejeição.
7. **DEVE** fazer o desafio sobreviver ao redirecionamento: o cliente guarda a intenção (a operação e o estado da tela), leva o usuário à reautenticação e retoma a operação sem perder dados. Porque: elevar no meio de um formulário longo e perder o que foi digitado gera abandono e pressão por afrouxar a regra.
8. **DEVE** tratar o ACR/AMR e `auth_time` como dados informados pelo provedor de identidade e verificados criptograficamente (assinatura da credencial ou introspecção autenticada); nunca como dado informado pelo cliente. Porque: o cliente controla o próprio corpo de requisição e pode mentir.
9. **DEVE** invalidar ou rotacionar a sessão e as credenciais ao elevar ou reautenticar (novo identificador de sessão, refresh rotacionado). Porque: evita fixação de sessão e limita o uso de credenciais emitidas antes da prova.
10. **DEVE** definir limites de sessão por duas contagens: duração absoluta desde a autenticação ou última reautenticação, e inatividade; ambos reiniciados por reautenticação bem-sucedida, e a atividade reinicia só a inatividade. Porque: sem limite absoluto, uma sessão roubada vive enquanto o atacante a usar.
11. **DEVE** escalonar limites pela garantia: quanto maior o nível, menor a janela (referência normativa: garantia mais alta com duração absoluta de até 12 horas e inatividade recomendada de até 15 minutos; garantia intermediária com até 24 horas e inatividade de até 1 hora; garantia mais baixa com duração absoluta definida, recomendada até 30 dias). Porque: sessões de maior garantia protegem ativos mais valiosos e merecem prova mais frequente.
12. **DEVERIA** usar sinais de contexto como entrada de pontuação: reputação e tipo de rede (proxy anônimo, hospedagem em nuvem, bloco incomum), geolocalização e viagem impossível, dispositivo conhecido ou novo, postura do dispositivo (gerenciado, atualizado, sem comprometimento), horário e padrão de uso, comportamento (velocidade de digitação, sequência de telas), histórico de falhas e tentativas anteriores. Porque: nenhum sinal isolado é confiável; a combinação reduz falso positivo.
13. **DEVERIA** mapear faixas de risco a ações graduadas e explícitas: baixo = permitir; médio = fator adicional ou confirmação; alto = fator forte e resistente a phishing, ou negar; crítico = revogar a sessão e notificar. Porque: resposta binária (permite/bloqueia) maximiza atrito para legítimos ou deixa o atacante passar.
14. **DEVERIA** tratar dado ausente ou de baixa confiança como "desconhecido", com peso neutro por padrão, não como "suspeito". Porque: bloquear por falta de sinal pune quem usa navegação privada, rede compartilhada ou aplicativo sem telemetria.
15. **DEVERIA** reconhecer dispositivo por credencial de dispositivo emitida pelo servidor e associada à conta (segredo gerado no servidor, preferencialmente vinculado ao hardware do dispositivo), e não por impressão digital passiva do navegador. Porque: impressão digital muda com atualizações e é falsificável; credencial do servidor pode ser revogada.
16. **DEVERIA** subscrever sinais de segurança de terceiros e do próprio provedor (conta desativada, credencial alterada, sessão revogada, nível de garantia alterado, conformidade do dispositivo alterada, nível de risco alterado) e reagir em minutos. Porque: depender só da expiração do token deixa janela entre a mudança de estado e a aplicação dela.
17. **DEVERIA** permitir que o serviço rejeite uma credencial **não expirada** por ordem de avaliação contínua, devolvendo um desafio que obrigue o cliente a ignorar o cache e buscar nova credencial. Porque: é o único jeito de aplicar revogação por evento a credenciais de curta duração que já foram emitidas.
18. **DEVERIA** notificar o usuário (canal já verificado) quando houver step-up forçado por risco, novo dispositivo, ou revogação por risco, indicando como contestar. Porque: o usuário legítimo percebe a ocorrência e o atacante perde a invisibilidade.
19. **DEVERIA** deixar o desafio de step-up **mínimo** em informação: não revelar na resposta pública a política interna, quem é privilegiado ou quais operações existem a quem não está autenticado. Porque: parâmetros do desafio vazam política e servem para mirar phishing em usuários de alto privilégio.
20. **EVITAR** perguntas de segurança, "verificação" por conhecimento público e senha repetida como forma de elevação. Porque: são fracas e vulneráveis a engenharia social; elevar com um fator de garantia superior à sessão original.
21. **EVITAR** reduzir o TTL do token a segundos para "simular" reação a risco. Porque: aumenta tráfego ao provedor, degrada experiência e disponibilidade sem eliminar a janela; prefira credencial mais longa mais avaliação contínua.
22. **EVITAR** pedir reautenticação em toda ação ou em intervalos curtos sem relação com risco. Porque: fadiga de desafio treina o usuário a aprovar sem pensar (aprovação por cansaço) e favorece phishing em tempo real.
23. **EVITAR** que sinais de risco se tornem o único portão de acesso a operação sensível. Porque: sinais são probabilísticos; a operação sensível precisa de prova determinística de recência e garantia.
24. **EVITAR** decidir risco com sinais cuja coleta não tenha base e finalidade documentadas. Porque: coletar sem critério cria passivo legal; a base legal e a privacidade da coleta estão em `../seguranca-por-design/` e `../ciclo-de-vida-dos-dados/`.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Operação dá controle permanente da conta (credencial, fator, recuperação, chave de API, papel administrativo) | Exigir reautenticação com recência curta (minutos) **e** garantia mínima igual à da conta | Se a conta tem só um fator, exigir a prova do fator disponível, e oferecer cadastro de segundo fator |
| Operação move valor ou destino de valor, acima de limite | Step-up com fator mais forte; confirmação com os dados da transação (valor, destino) vinculados ao desafio | Para valores baixos e destinos já conhecidos, permitir com sessão normal |
| Leitura de dado sensível agregado (saldo, resumo) | Permitir com sessão normal | Para detalhe de alta sensibilidade (dados completos, documentos), exigir garantia ou recência maior |
| Usuário já elevado dentro da janela de recência | Não repetir o desafio; reutilizar o evento | Se a janela venceu, novo desafio |
| Risco do login: baixo | Método normal | Médio: fator adicional; alto: fator resistente a phishing ou negar com caminho de recuperação |
| Dispositivo novo, conta com histórico estável | Fator adicional no primeiro uso e registrar o dispositivo com credencial do servidor | Dispositivo já registrado e saudável: sem atrito extra |
| Risco muda durante a sessão (rede nova, conta marcada de alto risco, dispositivo fora de conformidade) | Marcar a sessão como degradada; exigir step-up na próxima operação sensível ou imediatamente, conforme a faixa | Se crítico (credencial vazada, administrador revogou): revogar a sessão e as credenciais |
| Serviços protegidos próprios e provedor sob mesmo controle | Entregar eventos de segurança por canal de sinais compartilhados e avaliar nos serviços | Sem canal: encurtar TTL só dos recursos de maior risco e usar introspecção em operações sensíveis |
| Credencial é opaca para o serviço | Usar introspecção para obter ACR e `auth_time` | Credencial assinada e legível: validar localmente as claims |
| Cliente não sabe interpretar o desafio de elevação | Resposta degradada para fluxo de login completo com os mesmos parâmetros | Cliente padrão: tratar o desafio, ignorar cache e repetir |
| Elevação não pode ser cumprida (usuário sem fator suficiente) | Falhar com erro explícito e indicar caminho de cadastro do fator | Nunca devolver credencial inferior em silêncio |
| Autenticação inicial já usa método de alta garantia resistente a phishing | Reutilizar o mesmo evento até a recência vencer | Se foi só senha, step-up para a operação sensível |

> Nota (posição minoritária): parte da literatura de arquitetura de confiança zero defende reavaliar confiança por **cada requisição**, com pontuação contínua e quase nenhuma sessão persistente. A posição dominante em produto é híbrida: sessão com limites, step-up por operação e avaliação contínua por eventos, porque a avaliação por requisição custa latência e fragiliza a disponibilidade.

> Nota (posição minoritária): alguns guias aceitam "lembrar dispositivo" como substituto do segundo fator indefinidamente. A posição dominante é tratá-lo como **sinal** que reduz atrito, limitado no tempo e revogável, nunca como autenticação.

## Checklist

**Ao planejar**

- [ ] Existe inventário de operações por sensibilidade, com garantia mínima e recência máxima para cada uma.
- [ ] Os valores de nível de garantia (ACR) estão definidos e anunciados pelo provedor de identidade; há mapeamento de métodos para níveis.
- [ ] A credencial que chega ao serviço carrega nível, métodos e instante do evento de autenticação, imutáveis em renovação.
- [ ] O serviço sabe devolver o desafio padronizado e o cliente sabe tratá-lo (inclusive em aplicativos móveis e aplicações de página única) preservando o estado.
- [ ] Limites de sessão (absoluto e inatividade) estão definidos por nível de garantia e documentados.
- [ ] Faixas de risco, sinais usados, pesos e ação por faixa estão definidos, com tratamento de dado ausente.
- [ ] Há caminho para o usuário que não consegue cumprir o desafio (perdeu fator, sem segundo dispositivo), ligado à recuperação.
- [ ] Os sinais de segurança relevantes (credencial alterada, conta desativada, sessão revogada, risco alterado) têm origem, canal e destino definidos, com latência-alvo.
- [ ] Base legal e minimização da coleta de sinais foram validadas.

**Ao revisar**

- [ ] Toda operação sensível chama a verificação de nível e recência no serviço, e não só na interface.
- [ ] Renovar token não altera `auth_time` nem ACR (teste automatizado).
- [ ] Chamada direta à API sem elevação recebe o desafio, não a resposta de sucesso.
- [ ] Falha de elevação devolve erro explícito, sem laço de redirecionamento.
- [ ] Após elevação, o identificador de sessão e as credenciais foram rotacionados.
- [ ] Taxas de desafio, de sucesso, de abandono e de falso positivo são medidas por faixa de risco e por operação.
- [ ] Eventos de revogação por risco derrubam a sessão em todos os consumidores dentro da latência-alvo.
- [ ] Resposta pública do desafio não revela política interna.
- [ ] O usuário é notificado em step-up forçado e em revogação por risco.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Elevação só na tela; a API aceita a chamada sem checar recência | Verificar nível e recência no serviço, a cada operação sensível |
| Renovação de token devolve `auth_time` novo ou nível maior | Copiar do evento original; só novo evento de autenticação altera |
| Desafio de elevação em toda ação, mesmo de baixo risco | Classificar operações; reutilizar a janela de recência |
| Usuários aprovam pedidos de segundo fator sem olhar, ou relatam "cansaço" de notificações | Reduzir frequência, exigir casamento de número ou fator resistente a phishing, bloquear tentativas em rajada |
| Bloqueio de usuário que viaja, usa VPN ou rede de operadora compartilhada | Tratar sinal de rede como peso, não como veto; combinar com dispositivo conhecido; oferecer step-up em vez de bloqueio |
| Alto volume de chamados "fui bloqueado e não sei por quê" | Mensagens com ação seguinte clara; métricas de falso positivo por sinal; ajustar pesos |
| Pontuação de risco tratada como autenticação (risco baixo dispensa o fator) | Risco só pode **adicionar** exigência; garantia vem de evento |
| "Dispositivo confiável" eterno e sem revogação | Expiração, revogação pelo usuário e por evento; credencial do servidor |
| Impressão digital passiva como identidade do dispositivo | Credencial de dispositivo gerada no servidor, vinculada ao hardware quando possível |
| Serviço devolve erro genérico de acesso negado em vez do desafio | Devolver o desafio com nível e/ou idade exigidos para o cliente poder agir |
| Cliente em laço: desafio, login, credencial sem o nível, desafio... | Provedor falha explicitamente quando não puder atender; cliente limita tentativas |
| Credencial assinada de 24 horas e nenhum canal de revogação | Avaliação contínua por eventos, ou TTL curto nos recursos críticos |
| Política de step-up copiada em cada serviço, com valores divergentes | Política única e versionada; serviços só aplicam |
| Sessão elevada mantida indefinidamente após a operação sensível | Elevação com prazo curto (janela de recência); volta ao nível anterior |
| Coleta de sinais sem finalidade ou retenção definida | Inventário de sinais com finalidade, base legal e retenção |
| Resposta de desafio detalhada para quem não está autenticado | Responder com o mínimo; detalhar só para sessão autenticada |

## Exemplo agnóstico

Política declarativa por operação, avaliada no serviço protegido:

```text
politica_operacoes:
  trocar_email_recuperacao:   { acr_min: "ac2", idade_max_s: 300 }
  cadastrar_chave_api:        { acr_min: "ac2", idade_max_s: 300 }
  transferir_valor:           { acr_min: "ac3", idade_max_s: 120, vincula: [valor, destino] }
  consultar_extrato_resumo:   { acr_min: "ac1", idade_max_s: 28800 }
  consultar_extrato_detalhe:  { acr_min: "ac2", idade_max_s: 1800 }
  # ac1 < ac2 < ac3; ac3 = fator resistente a phishing
```

Verificação no serviço (pseudocódigo):

```text
funcao autorizar_operacao(requisicao, operacao):
    cred = validar_credencial(requisicao)          # assinatura ou introspecção autenticada
    regra = politica_operacoes[operacao]

    se ordem_acr(cred.acr) < ordem_acr(regra.acr_min)
       ou agora() - cred.auth_time > regra.idade_max_s:
        retornar 401 com desafio {
            erro: "autenticacao_insuficiente",
            acr_values: [regra.acr_min],
            max_age: regra.idade_max_s
        }

    se risco_corrente(cred.sessao_id) em {alto, critico}
       e operacao.sensivel:
        retornar 401 com desafio de elevacao de nivel superior

    executar(operacao)
```

Cliente ao receber o desafio:

```text
resposta = chamar(api, operacao)
se resposta.status == 401 e resposta.desafio.erro == "autenticacao_insuficiente":
    salvar_intencao(operacao, estado_da_tela)
    iniciar_autenticacao(
        acr_values = resposta.desafio.acr_values,
        max_age    = resposta.desafio.max_age,
        prompt     = "login")             # força prova ativa mesmo com sessão no provedor
    # ao voltar: nova credencial com acr/auth_time novos
    restaurar_intencao()
    repetir(operacao, nova_credencial)
```

Provedor de identidade ao receber o pedido:

```text
funcao autenticar(pedido, sessao_idp):
    exigencia = {acr: pedido.acr_values, idade: pedido.max_age}
    se sessao_idp.acr satisfaz exigencia.acr e (agora - sessao_idp.auth_time) <= exigencia.idade:
        evento = sessao_idp.evento_atual           # sem novo desafio
    senao se metodos_disponiveis(usuario) conseguem atingir exigencia.acr:
        evento = desafiar(usuario, metodo_que_atinge(exigencia.acr))
        rotacionar_sessao(sessao_idp)
    senao:
        retornar erro "requisitos_de_autenticacao_nao_atendidos"
    emitir_credencial(acr = evento.acr, amr = evento.metodos, auth_time = evento.instante)
```

Reação a mudança de risco durante a sessão (assinante de sinais):

```text
ao_receber_sinal(s):
    se s.tipo em {conta_desativada, sessao_revogada, credencial_alterada(senha|fator)}:
        revogar_sessoes(s.sujeito); invalidar_cache_de_autorizacao(s.sujeito)
    senao se s.tipo == risco_alterado e s.nivel == ALTO:
        marcar_sessao_degradada(s.sujeito)         # próxima op sensível -> desafio
    senao se s.tipo == conformidade_dispositivo_alterada e s.novo == NAO_CONFORME:
        marcar_sessao_degradada(s.sujeito)
    registrar_auditoria(s, decisao)
```

Pontuação de risco (esquema neutro):

```text
risco = soma(peso[sinal] * valor[sinal]) para sinais disponiveis
        # ausente => valor neutro, nunca "suspeito"
faixa = {baixo: <0.3, medio: <0.6, alto: <0.85, critico: resto}
acao  = {baixo: permitir, medio: fator_adicional, alto: fator_forte_ou_negar, critico: revogar}
```

## Referências

**Livros**

- Evan Gilman, Doug Barth, *Zero Trust Networks* (O'Reilly), capítulos sobre o motor de confiança (trust engine), confiança de dispositivo e de usuário e reavaliação contínua — https://www.google.com/books/feeds/volumes?q=isbn:9781491962190 (aberto só o registro de metadados; o texto do livro não pôde ser lido: prévia bloqueada e página da editora com acesso negado) (não aberto: citado por conhecimento consolidado, capítulos de trust engine e user/device trust) — embasa: confiança como pontuação contextual por recurso e reavaliação contínua, confirmada em NIST SP 800-207 e na doc de avaliação contínua abaixo.

**Artigos/papers**

- IETF, RFC 9470, *OAuth 2.0 Step Up Authentication Challenge Protocol* — https://www.rfc-editor.org/rfc/rfc9470.html — embasa: erro de autenticação insuficiente, `acr_values`, `max_age`, `auth_time`, erro de requisitos não atendidos, transporte por JWT e introspecção, considerações de segurança do desafio.
- NIST, SP 800-63B-4, *Digital Identity Guidelines: Authentication and Authenticator Management* — https://pages.nist.gov/800-63-4/sp800-63b.html — embasa: limites de sessão absolutos e de inatividade por nível de garantia, reautenticação periódica, segredo de sessão, sinais de risco que não elevam o nível, sessões federadas e monitoramento de sessão.
- NIST, SP 800-207, *Zero Trust Architecture* — https://csrc.nist.gov/pubs/sp/800/207/final — embasa: ausência de confiança implícita por rede ou propriedade; autenticação e autorização antes de cada sessão com o recurso (abstract e metadados abertos; a leitura do corpo do PDF falhou).
- OpenID Foundation, *OpenID Continuous Access Evaluation Profile (CAEP) 1.0* — https://openid.net/specs/openid-caep-1_0-final.html — embasa: eventos de sessão revogada, mudança de claims, de credencial, de nível de garantia, de conformidade de dispositivo e de nível de risco; modelo emissor/receptor.

**Blogs**

- Okta Developer Blog, *Step-Up Authentication* — https://developer.okta.com/blog/2023/03/08/step-up-auth — embasa: iniciar o step-up pela aplicação, distinção entre reautenticação forçada e elevação de sessão, `acr_values` e `max_age`.

**Sites/guias de referência**

- OWASP, *Authentication Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — embasa: reautenticação antes de operações sensíveis, autenticação adaptativa, sinais de contexto, invalidar sessões após reautenticação, não usar perguntas de segurança.
- Microsoft Learn, *Continuous access evaluation* — https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-continuous-access-evaluation — embasa: eventos críticos, rejeição de credencial não expirada com desafio de claims, credenciais mais longas com avaliação contínua, limites com IP compartilhado e latência de propagação.
- Okta Developer, guia de step-up (resultado de busca; página do blog acima aberta) — https://developer.okta.com/blog/2023/03/08/step-up-auth — embasa: `max_age` e `auth_time` na validação de recência.
