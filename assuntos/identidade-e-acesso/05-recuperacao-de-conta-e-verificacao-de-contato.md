---
assunto: identidade-e-acesso
topico: recuperacao-de-conta-e-verificacao-de-contato
resumo: "Como provar posse de e-mail e telefone, redefinir senha, trocar contato e recuperar conta sem fator, de modo que a recuperação não seja o elo mais fraco da autenticação."
quando_ler: "ao projetar redefinição de senha, verificação de e-mail ou telefone, troca de contato principal, códigos de recuperação ou o roteiro do suporte para contas bloqueadas"
relacionados: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/02-modelagem-de-contas-e-identidades, identidade-e-acesso/03-autenticacao-por-senha, identidade-e-acesso/04-protecao-dos-fluxos-de-autenticacao, identidade-e-acesso/06-autenticacao-multifator, identidade-e-acesso/07-passkeys-e-autenticacao-sem-senha, identidade-e-acesso/08-autenticacao-adaptativa-e-reautenticacao, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/25-ciclo-de-vida-de-contas, identidade-e-acesso/28-antipadroes-e-criterios-de-escolha-em-identidade-e-acesso]
---
# Recuperação de conta e verificação de contato

## Conceitos

**Recuperação** é o conjunto de caminhos que devolve acesso a quem não consegue mais autenticar com o que o sistema exige. Qualquer caminho que conceda acesso sem a credencial principal é, por definição, uma segunda porta de entrada. O atacante escolhe a porta mais fraca, não a mais usada. A força real da autenticação é, portanto, a do **elo mais fraco entre o login e todos os caminhos de recuperação**: um login com passkey ou segundo fator forte vale pouco se uma redefinição por e-mail sem salvaguardas o contorna.

Em escala o recurso é inevitável: um serviço grande recupera milhares de contas por dia e precisa fazê-lo quase sempre sem intervenção humana. Esquecer a senha é o evento mais comum; perder o segundo fator ou a passkey é o mais difícil, porque não há outro fator forte para apoiar a prova.

Distinções que guiam o desenho:

- **Verificação de contato**: provar que o usuário controla um canal (endereço de e-mail, número de telefone) no momento do cadastro ou da troca. Não é autenticação do usuário; é prova de alcançabilidade e de posse do canal naquele instante.
- **Redefinição de senha com outro fator disponível**: quando o usuário ainda se autentica por outro meio no nível exigido, trocar a senha é apenas vincular um novo autenticador, sem o rigor da recuperação plena.
- **Recuperação propriamente dita**: o usuário perdeu o acesso aos autenticadores necessários para o nível de garantia da conta. É menos conveniente por desenho e pode envolver tempo de espera.
- **Canal de recuperação como autenticador de fato**: quem controla a caixa de e-mail ou o número de telefone cadastrado controla a conta. O e-mail e o telefone herdam a segurança das contas e das operadoras que os sustentam, que o sistema não controla.
- **Segredo de uso único de recuperação**: token ou código gerado aleatoriamente, de vida curta, aceito uma vez e vinculado a uma conta e a um propósito. O desenho do token é o núcleo técnico de todos os fluxos deste tópico.

Estatísticas de apoio (pesquisa publicada): um canal de recuperação por telefone ou dispositivo bloqueia quase todos os ataques automatizados e a grande maioria do phishing em massa, mas é bem menos eficaz contra ataques dirigidos; e perguntas de segurança são fracas e difíceis de lembrar (cerca de 40% dos usuários de uma amostra de língua inglesa nos EUA não lembravam as respostas, enquanto códigos de redefinição por SMS tinham sucesso acima de 80%).

## Regras

### Verificação de e-mail e telefone

1. **DEVE** tratar o contato como não verificado até a prova de posse, e restringir seu uso (recuperação, notificações de segurança, login por contato) até a confirmação. Porque: um endereço digitado por engano ou por atacante não pode receber segredos nem servir de recuperação.
2. **DEVE** provar posse enviando ao canal um segredo aleatório gerado por gerador criptográfico e exigindo seu retorno dentro de uma janela curta. Porque: só quem recebe a mensagem conhece o segredo.
3. **DEVE** usar vida curta e uso único para o segredo de verificação: ordem de 10 minutos para canal de mensagem curta ou voz e até 24 horas para e-mail; invalidar ao primeiro uso e ao emitir um novo. Porque: segredos longevos acumulam janelas de interceptação e reutilização.
4. **DEVE** limitar tentativas de acerto e a taxa de envio por conta, por contato e por origem; o contador de falhas **NÃO DEVE** zerar ao emitir novo código. Porque: códigos numéricos curtos têm entropia baixa (seis dígitos decimais valem cerca de 20 bits) e só resistem com limite de tentativas; reenvio ilimitado também vira canal de assédio por spam.
5. **DEVE** normalizar o identificador de contato antes de comparar (caixa, espaços, formato internacional do telefone) e garantir unicidade onde o contato servir de identificador. Porque: variantes do mesmo endereço criam contas duplicadas e contornam bloqueios.
6. **DEVERIA** enviar um link com o segredo e também permitir digitação manual do código. Porque: o link favorece o fluxo no mesmo dispositivo; o código serve quando o link é aberto em outro contexto.
7. **DEVERIA** tratar a verificação como expirável: reverificar periodicamente os contatos usados em recuperação ou quando houver sinal de reciclagem. Porque: um contato verificado há anos pode ter mudado de dono (ver reciclagem abaixo).
8. **EVITAR** tratar a verificação de e-mail como autenticação por canal fora de banda. Porque: e-mail pode ser exposto a quem só conhece a senha da caixa, a interceptação ou a redirecionamento de DNS; códigos de confirmação de endereço não são autenticação, mas também não a substituem.

### Redefinição de senha

9. **DEVE** responder da mesma forma, no mesmo código de status e com tempo de resposta equivalente, exista ou não a conta. Mensagem típica: "se o endereço existir em nossa base, enviamos instruções". Porque: evita enumeração de contas pelo formulário de recuperação.
10. **DEVE** executar o mesmo caminho de código nos dois casos (conta existente ou não), preferencialmente enfileirando o envio de forma assíncrona. Porque: diferenças de latência revelam quais contas existem.
11. **DEVE** gerar o token com gerador de números aleatórios criptográfico, longo o bastante para resistir a força bruta (no mínimo 128 bits para token em link; no mínimo 64 bits para código guardado e usado como credencial), vinculado a uma única conta e a um único propósito. Porque: token previsível ou reaproveitável entre contas é tomada de conta.
12. **DEVE** armazenar apenas o resumo (hash) do token, nunca o valor emitido. Porque: vazamento da tabela não pode permitir redefinir senhas. Tokens de alta entropia dispensam sal e custo elevado; um hash rápido e resistente a colisões basta.
13. **DEVE** expirar o token em janela curta (de 15 a 60 minutos para link por e-mail é a prática corrente; o limite de 24 horas da norma de referência é teto, não meta), invalidá-lo ao primeiro uso e invalidar tokens pendentes anteriores quando outro for emitido, quando a senha mudar ou quando o e-mail da conta mudar. Porque: reduz a janela e impede reutilização de links antigos em caixas de entrada comprometidas.
14. **DEVE** construir a URL do link a partir de base configurada ou de lista de domínios confiáveis, nunca a partir do cabeçalho de host da requisição. Porque: manipulação do host faz o link apontar para o atacante e vazar o token.
15. **DEVE** servir o link só por transporte cifrado, entregar a página de redefinição com política de referenciador que suprime o cabeçalho e, ao abrir o link, trocar o token por uma sessão restrita (ou remover o token da URL por redirecionamento). Porque: o token na URL vaza por registros, histórico e referenciador a terceiros.
16. **DEVE** limitar a taxa de tentativas de adivinhar o token por origem e por conta. Porque: mesmo tokens longos não devem ser alvo de tentativa ilimitada.
17. **DEVE** exigir a nova senha duas vezes (ou oferecer campo com revelação), aplicar a mesma política de senhas do cadastro e gravá-la com o armazenamento seguro de senhas (ver [Autenticação por senha](./03-autenticacao-por-senha.md)). Porque: a redefinição não pode ser uma porta de política mais frouxa que o cadastro.
18. **DEVE** encerrar todas as sessões e invalidar tokens de renovação ao concluir a redefinição, sem deixar a escolha ao usuário. Porque: se a senha foi comprometida, sessões do atacante sobrevivem à troca (ver [Renovação e revogação](./11-renovacao-e-revogacao-de-credenciais.md)).
19. **DEVE** notificar o usuário, no canal verificado, de que a senha mudou, sem incluir a senha, com instrução clara para contestar. Porque: é o único sinal que o dono legítimo recebe de uma tomada silenciosa.
20. **DEVERIA** exigir login normal após a redefinição, sem autenticar automaticamente. Porque: confirma que o novo segredo funciona e mantém um único ponto de emissão de sessão.
21. **NÃO DEVE** bloquear a conta por solicitações de recuperação, nem deixar que o bloqueio por falha de login impeça a redefinição. Porque: bloqueio por solicitação permite negação de serviço contra contas conhecidas; a recuperação é justamente a saída de um bloqueio.
22. **DEVE**, quando a conta tem segundo fator ou passkey, tratar a redefinição de senha como insuficiente para obter sessão com nível pleno: o token de e-mail autoriza trocar a senha, e o acesso ainda exige o fator vigente (ou o caminho de recuperação de fator abaixo). Porque: é o ponto em que a recuperação vira o elo mais fraco.

### Troca de e-mail e de telefone

23. **DEVE** exigir sessão autenticada recente (reautenticação com senha ou segundo fator) para iniciar a troca de contato principal ou de recuperação. Porque: uma sessão esquecida aberta não pode virar posse permanente da conta.
24. **DEVE** guardar o novo contato como pendente e só efetivá-lo após confirmação por segredo enviado ao **novo** canal; o contato antigo continua válido até lá. Porque: impede trocar para um endereço que o usuário não controla.
25. **DEVE** notificar o canal **antigo** sobre a troca solicitada e concluída, com ação de contestação e **janela de reversão** (por exemplo, 7 a 30 dias em que o dono anterior pode desfazer a troca). Porque: a notificação ao canal antigo é a única defesa contra tomada de conta feita por quem tem sessão roubada.
26. **DEVERIA** aplicar período de espera ou limites em ações sensíveis depois da troca (saques, mudança de destino de pagamento, remoção de fatores) quando o contato foi alterado recentemente. Porque: o atacante precisa de tempo de uso para lucrar; a espera dá tempo ao dono de reagir.
27. **DEVERIA**, sem segundo fator na conta, exigir confirmação nos dois endereços (antigo e novo), além da senha atual. Porque: reforça o caso mais fraco.
28. **DEVE** tratar a troca de telefone como vinculação de novo autenticador: autenticar no nível exigido, confirmar o novo número com código e notificar por canal independente da transação. Porque: o telefone pode ser fator e canal de recuperação ao mesmo tempo.
29. **DEVE** verificar sinais de risco antes de enviar código por rede telefônica (troca recente de cartão SIM, portabilidade de número) e rebaixar ou bloquear o uso do número como recuperação quando houver. Porque: troca de chip fraudulenta e portabilidade são o vetor dominante de tomada de conta por telefone.

### Recuperação com perda do segundo fator ou da passkey

30. **DEVE** oferecer ao menos um caminho de recuperação para toda conta, inclusive as protegidas por segundo fator, mesmo que passe por suporte humano. Porque: sem caminho, o resultado é perda definitiva de dados e abandono; com caminho mal desenhado, é tomada de conta.
31. **DEVE** emitir **códigos de recuperação guardados** no cadastro do segundo fator: aleatórios, de pelo menos 64 bits cada, armazenados apenas como hash, usados uma única vez (cada uso invalida o código e idealmente emite um novo), com limite de tentativas, e com possibilidade de o usuário pedir novo conjunto a qualquer momento (o que gera notificação de recuperação). Porque: é o único caminho que não depende de canal controlável por terceiros.
32. **DEVE** exigir, para recuperação de conta protegida por segundo fator, **duas provas independentes** de métodos diferentes (por exemplo, código guardado mais código enviado a contato verificado; ou um código mais um autenticador de fator único previamente vinculado), em vez de uma prova só. Porque: um único canal fraco não deve igualar-se a um fator forte.
33. **DEVERIA** estimular o cadastro de **mais de um autenticador** (idealmente dois fatores de tipos distintos, ou duas passkeys em dispositivos diferentes) e a manutenção dessa redundância; em contas privilegiadas, **DEVE** exigi-lo (ver [Autenticação multifator](./06-autenticacao-multifator.md), regra 16). Porque: a melhor recuperação é a que não precisa acontecer.
34. **DEVERIA** oferecer **contatos de confiança**: o usuário indica pessoas que recebem códigos emitidos; mesmas regras do código emitido, com validade um pouco maior; o usuário deve poder listar e remover contatos, e o sistema deve lembrá-lo da revisão periodicamente (por exemplo, anualmente). Porque: alternativa sem tecnologia adicional para quem não guardou códigos.
35. **DEVERIA** impor **espera** na recuperação sem códigos guardados (por exemplo, de 24 horas a alguns dias), com notificações em todos os canais durante a espera e possibilidade de o dono legítimo cancelar o processo. Porque: transforma uma tomada silenciosa em evento que o dono pode barrar.
36. **DEVE**, ao concluir a recuperação: invalidar todas as sessões, tokens de renovação, links e códigos pendentes; suspender autenticadores suspeitos; rever com o dono os contatos de recuperação e os fatores cadastrados e remover o que ele não reconhecer; notificar todos os endereços estabelecidos; e registrar o evento na trilha de auditoria. Porque: o atacante costuma plantar contatos e fatores próprios para voltar depois.
37. **NÃO DEVE** restaurar automaticamente contato ou fator que tenha sido trocado recentemente, nem confiar só em dados alterados nos últimos dias como prova. Porque: o atacante muda os dados de recuperação logo ao entrar; use evidência estabelecida antes do incidente (códigos guardados, histórico antigo).
38. **DEVE** documentar a análise de risco de qualquer método de recuperação adicional e considerar o nível de garantia exigido pela conta: quanto maior o valor da conta, mais fortes e mais lentos os métodos. Porque: recuperação equivalente à autenticação normal sem equivalência de força quebra a classificação de risco.
39. **DEVE**, quando a conta foi aberta com prova de identidade, permitir a repetição da prova de identidade como caminho de recuperação. A mecânica da prova de identidade documental e das verificações regulatórias de cadastro está fora do escopo deste tópico (assunto 28 da base).

### Perguntas de segurança

40. **NÃO DEVE** usar perguntas de segurança (conhecimento pessoal) como método de recuperação ou de reautenticação. Porque: respostas são adivinháveis, muitas são públicas, usuários mentem de forma previsível e as perguntas mais seguras são as mais esquecidas.
41. **EVITAR** perguntas de segurança até como sinal adicional; se existirem por legado, tratar como sinal fraco de risco, nunca como fator isolado, e planejar a remoção. Porque: a evidência indica que não há pergunta ao mesmo tempo segura e memorável.

### Suporte humano

42. **DEVE** tratar o suporte como superfície de ataque de engenharia social e definir um roteiro escrito de verificação, com as mesmas exigências do fluxo automático (duas provas independentes, espera, notificações), em vez de decisão por convicção do atendente. Porque: persuasão e pretexto vencem triagem informal.
43. **DEVE** limitar o que o suporte pode fazer: ele **inicia** o fluxo de recuperação e nunca vê, define ou comunica senhas, tokens ou códigos; nunca altera contato de recuperação sem prova; nunca desativa fator apenas com base em dados do cadastro. Porque: o atendente que pode tudo é o elo mais fraco.
44. **DEVE** exigir duas pessoas (ou aprovação de nível superior) para recuperar contas de alto valor ou privilegiadas, e registrar quem fez o quê. Porque: limita fraude interna e corrupção de atendentes.
45. **DEVE** retornar o contato por canal já estabelecido (não por número informado na ligação) e notificar o dono pelos canais anteriores à solicitação. Porque: o atacante fornece os dados de contato novos.
46. **DEVERIA** treinar atendentes para reconhecer pressão por urgência, pretextos e pedidos fora do roteiro, e medir recuperações por atendente. Porque: o treino e a auditoria sustentam o processo.

### Reciclagem de números e de endereços

47. **DEVE** tratar número de telefone como identificador reutilizável: operadoras reatribuem números após período de espera, e o novo titular pode receber códigos de recuperação e mensagens do titular anterior. Porque: a posse do número não prova a identidade da pessoa ao longo do tempo.
48. **DEVERIA** permitir e incentivar métodos de recuperação sem telefone (códigos guardados, aplicativo autenticador, chave de segurança) e deixar o número como último recurso de baixo valor. Porque: reduz a exposição a troca de chip e reciclagem.
49. **DEVERIA** reverificar números e endereços usados em recuperação de tempos em tempos, e reagir a sinais de reciclagem (falha de entrega, retorno de erro, mudança de portadora quando disponível). Porque: contatos obsoletos são uma porta aberta para um terceiro.
50. **DEVE**, para endereços de e-mail, tratar domínios que expiram ou provedores que reatribuem endereços inativos como risco análogo: contas cujo e-mail pertence a domínio expirado ou a caixa inativa antiga não devem usá-lo como única recuperação. Porque: quem registra o domínio ou herda a caixa passa a receber os links.
51. **NÃO DEVE** permitir que um número ou endereço de recuperação verificado por uma conta seja usado para criar outra conta como "verificado" sem nova prova. Porque: impede que um contato reciclado abra ou assuma contas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Conta sem segundo fator e de baixo valor | Redefinição por link de e-mail com token curto, uso único e notificação | Tratar como conta de valor maior |
| Conta com segundo fator ou de valor alto | Exigir duas provas independentes de métodos distintos, mais notificações e espera | Se só há uma prova possível, aplicar espera longa e revisão manual |
| O usuário ainda tem sessão ativa ou outro autenticador no nível exigido | Tratar como vinculação de novo autenticador, sem fluxo de recuperação plena | Seguir o fluxo de recuperação |
| Perdeu o segundo fator e tem códigos guardados | Aceitar o código mais uma segunda prova de canal; emitir novo conjunto | Contatos de confiança, ou espera mais verificação reforçada |
| Perdeu tudo e a conta teve prova de identidade | Repetir a prova de identidade e comparar com a conta existente | Espera longa com notificações; conta de alto valor pode exigir presença ou documento |
| Código por canal de mensagem curta é o único contato | Aceitar só para risco baixo; checar sinais de troca de chip e portabilidade | Exigir método sem telefone |
| Troca de e-mail ou telefone solicitada | Reautenticar, confirmar no novo canal, notificar o antigo, abrir janela de reversão | Recusar a troca e acionar revisão |
| Token por link de e-mail | Vida de 15 a 60 minutos, hash armazenado, uso único | Para contas de alto valor, reduzir a vida e exigir segundo fator |
| Pergunta de segurança existente por legado | Remover; no máximo sinal fraco de risco | Nunca como fator único |
| Suporte precisa recuperar manualmente | Roteiro escrito, duas provas, dupla aprovação em contas de alto valor | Negar quando o roteiro não for cumprido |

> Nota (posição minoritária): recomendações de práticas recentes de guias de aplicação (OWASP) aceitam PIN numérico de 6 a 12 dígitos por canal de mensagem curta para redefinição, com sessão restrita; a norma de referência de identidade digital aceita seis dígitos decimais com vida de 10 minutos para mensagem curta, desde que haja limite de tentativas, mas trata o canal telefônico como restrito. Adote link com token longo como padrão e o código curto só com limite rígido de tentativas e sessão restrita.

> Nota (posição minoritária): a norma de referência vê a redefinição de senha com autenticador ainda disponível como vinculação de autenticador (não recuperação), enquanto parte dos guias de aplicação trata todo fluxo "esqueci a senha" como recuperação. A prática segura é a união: quando houver outro fator, exigi-lo; quando só houver e-mail, tratar como recuperação.

> Nota (posição minoritária): alguns autores dizem que o e-mail é suficiente para sites cujo comprometimento tem pouca consequência; para banco, e-mail e contas de alto valor, o padrão é exigir segundo fator. Use o nível de consequência da conta para decidir (ver [Antipadrões e critérios de escolha](./28-antipadroes-e-criterios-de-escolha-em-identidade-e-acesso.md)).

## Checklist

**Ao planejar**

- [ ] Listei todos os caminhos que concedem acesso sem a credencial principal (redefinição, login por contato, suporte, contato de confiança, importação de conta) e atribuí a cada um o nível de garantia mais fraco que ele aceita.
- [ ] Defini que nenhum caminho de recuperação é mais fraco que o login da mesma conta, ou que a diferença é compensada por espera e notificação.
- [ ] Defini os contatos como não verificados por padrão e quais funções dependem de contato verificado.
- [ ] Escolhi o conjunto de métodos de recuperação por nível de risco da conta (códigos guardados, contatos de confiança, repetição de prova de identidade, espera).
- [ ] Defini tempos de vida de tokens e códigos, limites de tentativas e de envio por conta, contato e origem.
- [ ] Decidi como tratar reciclagem de número e de endereço (reverificação, sinais, método sem telefone).
- [ ] Escrevi o roteiro do suporte, os poderes dele e a trilha de auditoria.
- [ ] Defini quais eventos notificam o usuário, em quais canais e com qual instrução de contestação.
- [ ] Defini as ações sensíveis que ficam sob espera após troca de contato ou recuperação.
- [ ] Planejei a remoção de perguntas de segurança em sistemas legados.

**Ao revisar**

- [ ] A resposta do pedido de redefinição é igual para conta existente e inexistente (conteúdo, status, tempo).
- [ ] O token vem de gerador criptográfico, é guardado apenas como hash, expira, é de uso único e fica vinculado a conta e propósito.
- [ ] A URL do link não depende do cabeçalho de host da requisição, e a página não vaza o token por referenciador.
- [ ] A redefinição encerra sessões e tokens de renovação, notifica o usuário e não autentica automaticamente.
- [ ] A redefinição não contorna o segundo fator ou a passkey da conta.
- [ ] A troca de contato exige reautenticação, confirma o novo canal, notifica o antigo e tem janela de reversão.
- [ ] Códigos de recuperação são aleatórios, de 64 bits ou mais, guardados como hash, de uso único e com limite de tentativas.
- [ ] O contador de tentativas não zera ao reenviar código.
- [ ] Solicitações de recuperação não bloqueiam contas.
- [ ] Após a recuperação, contatos e fatores recentes são revistos e os não reconhecidos removidos.
- [ ] O suporte não vê nem define segredos, segue roteiro e deixa trilha de auditoria.
- [ ] Não há pergunta de segurança como único ou principal método.
- [ ] Há teste para: conta inexistente, token expirado, token reutilizado, token de outra conta, e-mail trocado entre emissão e uso.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Esse e-mail não está cadastrado" aparece no formulário de recuperação | Resposta genérica e mesmo tempo de resposta |
| Link de redefinição vale dias, ou pode ser usado mais de uma vez | Vida curta, uso único, invalidar ao emitir novo |
| Token guardado em texto claro na tabela | Guardar só o hash |
| Token curto ou derivado de dado previsível (hora, id, e-mail) | Gerador criptográfico com 128 bits ou mais |
| O link é montado com o host da requisição | Base configurada ou lista de domínios confiáveis |
| Redefinição por e-mail desliga ou ignora o segundo fator | Exigir o fator vigente ou o fluxo de recuperação de fator |
| Redefinição autentica o usuário e mantém sessões antigas | Login normal e revogação das sessões |
| Troca de e-mail efetiva sem notificar o endereço antigo | Notificação ao canal antigo e janela de reversão |
| Troca de e-mail efetiva antes de confirmar o novo endereço | Contato pendente até confirmação |
| Conta bloqueada por muitos pedidos de recuperação | Limitar a taxa sem bloquear a conta |
| Perguntas de segurança como única recuperação | Removê-las; usar códigos guardados e canais verificados |
| Atendente muda e-mail ou desativa fator com base em dados do cadastro | Roteiro com duas provas, espera e dupla aprovação |
| Código por mensagem curta como único caminho de recuperação de conta de valor | Método sem telefone e verificação de risco de troca de chip |
| Códigos de recuperação que nunca vencem, são reutilizáveis ou ficam em texto claro | Uso único, hash, regeneração com notificação |
| Número recuperado de terceiro continua vinculado como "verificado" | Reverificação periódica e remoção após sinais de reciclagem |
| O contador de falhas zera a cada reenvio de código | Contador acumulado por conta, independente do código |
| Restaurar contato antigo automaticamente após recuperação | Revisar com o dono verificado e não restaurar às cegas |

## Exemplo agnóstico

Redefinição de senha com token de uso único, e troca de e-mail com reversão (pseudocódigo).

```
// --- Pedido de redefinição ---
função solicitarRedefinicao(emailInformado):
    email = normalizar(emailInformado)
    limitarTaxa(chave = email, origem = ipOrigem)          // por conta e por origem
    enfileirar("redefinicao", email)                       // sempre, para tempo constante
    devolver resposta_generica("Se o endereço existir, enviamos instruções.")

função processarRedefinicao(email):                        // tarefa assíncrona
    conta = buscarContaPorContatoVerificado(email)
    se conta é nulo: retornar                              // silêncio: nada a enviar
    invalidarTokensPendentes(conta.id, proposito = "redefinir_senha")
    token = aleatorioCriptografico(32 bytes)               // 256 bits
    gravar(tabela_tokens, {
        conta_id: conta.id, proposito: "redefinir_senha",
        hash: resumo(token), expira_em: agora + 30 min,
        usado_em: nulo, versao_credencial: conta.versao_credencial })
    link = BASE_CONFIGURADA + "/redefinir#" + token        // fragmento não vai ao servidor nem a referenciadores
    enviar(email, modelo_redefinicao, link)

// --- Conclusão ---
função concluirRedefinicao(token, novaSenha, confirmacao):
    validar(novaSenha == confirmacao, politicaDeSenha(novaSenha))
    registro = buscar(tabela_tokens, hash = resumo(token), proposito = "redefinir_senha")   // leitura sem trava: só descarta lixo
    se registro é nulo ou registro.usado_em ≠ nulo ou registro.expira_em <= agora: devolver erro_generico()
    novoHash = hashSenhaSeguro(novaSenha)                    // caro: fora da transação
    resultado = erro_generico()
    transação:
        conta = carregarComBloqueio(registro.conta_id)       // conta sempre antes do token: ordem única de travas
        linhas = UPDATE tabela_tokens SET usado_em = agora
                 WHERE hash = registro.hash AND proposito = "redefinir_senha"
                   AND usado_em IS NULL AND expira_em > agora
        se linhas == 1                                       // duas conclusões simultâneas: só uma altera a linha
           e registro.versao_credencial == conta.versao_credencial   // senha/email não mudou desde a emissão
           e conta.situacao não em {suspensa, encerrada}:
            conta.hashSenha = novoHash
            conta.versao_credencial += 1
            revogarSessoesETokensDeRenovacao(conta.id)
            invalidarTokensPendentes(conta.id)
            inserirSaida("senha_alterada", conta.id)         // aviso a todos os contatos verificados, após confirmar
            resultado = "senha alterada; entre normalmente"  // com o segundo fator, quando houver
    devolver resultado                                       // resposta perdida: o token já foi usado; a senha nova vale

// --- Troca de e-mail ---
função iniciarTrocaEmail(sessao, novoEmail):
    exigirReautenticacaoRecente(sessao, maxIdade = 5 min)  // senha ou segundo fator
    limitarTaxa(conta = sessao.conta.id, destino = normalizar(novoEmail))
    transação:
        conta = carregarComBloqueio(sessao.conta.id)
        se existe troca "efetivada" de conta.id com reversivel_ate > agora:
            recusar("há uma troca recente ainda reversível")   // trocas em cadeia anulariam a reversão do dono
        cancelar trocas_contato de conta.id em "aguardando_confirmacao"
        pendente = gravar(trocas_contato, {
            conta_id: conta.id, canal: "email", novo: normalizar(novoEmail),
            antigo: conta.email, estado: "aguardando_confirmacao", expira_em: agora + 24 h })
        inserirSaida("troca_email_solicitada", pendente.id)
    devolver "Enviamos instruções para o novo endereço."       // igual quando o endereço já tem dono

função processarTrocaSolicitada(pendente):                     // tarefa assíncrona
    enviar(pendente.antigo, "aviso_troca_solicitada", linkContestar(pendente))
    se pendente.novo já é contato verificado de outra conta:
        enviar(pendente.novo, "ja_existe_conta")               // sem token: esta troca não pode ser confirmada
    senão:
        enviar(pendente.novo, "confirmar_troca", tokenUsoUnico(pendente))

função confirmarTrocaEmail(token):
    ref = localizarTrocaPorToken(token); se nulo: devolver erro_generico()
    transação:                                                 // violação de unicidade: desfaz tudo e devolve erro_generico
        conta    = carregarComBloqueio(ref.conta_id)
        pendente = relerComBloqueio(ref.id)
        exigir pendente.estado == "aguardando_confirmacao" e agora < pendente.expira_em
               e conta.email == pendente.antigo
        conta.email = pendente.novo
        conta.versao_credencial += 1
        pendente.estado = "efetivada"                          // o segundo clique no link para na exigência acima
        pendente.reversivel_ate = agora + 14 dias              // o endereço antigo fica reservado a esta conta até lá
        marcarSensivelEmEspera(conta.id, ate = agora + 72 h)   // saques, destinos de pagamento, remoção de fatores
        inserirSaida("troca_email_efetivada", pendente.id)     // aviso ao antigo com linkReverter

função reverterTrocaEmail(tokenDeReversao):
    ref = localizarTrocaPorToken(tokenDeReversao); se nulo: devolver erro_generico()
    transação:
        conta    = carregarComBloqueio(ref.conta_id)
        pendente = relerComBloqueio(ref.id)
        exigir pendente.estado == "efetivada" e agora <= pendente.reversivel_ate
               e conta.email == pendente.novo                  // não desfaz uma troca posterior
        conta.email = pendente.antigo
        conta.versao_credencial += 1
        revogarSessoesETokensDeRenovacao(conta.id)
        pendente.estado = "revertida"
        inserirSaida("troca_email_revertida", pendente.id)
    // revisão adicional da conta é aberta; fatores recentes ficam sob suspeita

// --- Recuperação de conta com segundo fator perdido ---
função recuperarContaComFator(conta, provas):
    // provas: lista de {metodo, valor}
    metodosDistintos = conjunto(provas.map(p => p.metodo))
    exigir tamanho(metodosDistintos) >= 2                  // dois métodos independentes
    para cada p em provas: exigir verificarProva(conta, p) // códigos de uso único, limite de tentativas
    se conta.semCodigosGuardados:
        iniciarEsperaCancelavel(conta, duracao = 72 h, notificarTodosOsCanais = verdadeiro)
        retornar
    concluirRecuperacao(conta)

função concluirRecuperacao(conta):
    revogarSessoesETokensDeRenovacao(conta.id)
    suspenderAutenticadoresRecentes(conta.id)              // não restaurar contatos recentes às cegas
    emitirNovosCodigosGuardados(conta.id)
    notificar(conta, canais = todosOsContatosEstabelecidos, evento = "conta_recuperada")
    registrarAuditoria(conta.id, "recuperacao", metodos = ...)
```

## Referências

**Livros**

- Ross Anderson, *Security Engineering*, 3ª ed., cap. 3 (Psychology and Usability), seção 3.4.1 (Password recovery) — https://www.cl.cam.ac.uk/~rja14/Papers/SEv3-ch03.pdf — embasa: recuperação como aspecto mais difícil da autenticação; fraqueza de perguntas de segurança; recuperação por e-mail e por segundo fator; troca de chip; "tão forte quanto o fallback mais fraco"; notificação de mudanças.
- Yvonne Wilson, Abhishek Hingnikar, *Solving Identity Management in Modern Applications*, capítulos sobre autenticação e ciclo de vida de contas (não aberto: citado por conhecimento consolidado) — embasa: papel da recuperação no ciclo de vida de identidade, confirmado por NIST SP 800-63B e OWASP acima.

**Artigos/papers**

- Joseph Bonneau, Elie Bursztein, Ilan Caron, Rob Jackson, Mike Williamson, "Secrets, Lies, and Account Recovery: Lessons from the Use of Personal Knowledge Questions at Google", WWW 2015 — https://research.google/pubs/secrets-lies-and-account-recovery-lessons-from-the-use-of-personal-knowledge-questions-at-google/ — embasa: perguntas de segurança como antipadrão (adivinhabilidade, respostas falsas, cerca de 40% sem lembrar na amostra dos EUA, códigos por SMS com sucesso acima de 80%; só o resumo foi lido).
- Kevin Lee, Arvind Narayanan et al., estudo sobre números de telefone reciclados — https://recyclednumbers.cs.princeton.edu/ — embasa: ataques por reciclagem de números, tomada de conta via recuperação e prazo de reatribuição.

**Blogs**

- Brian Krebs, "Why Phone Numbers Stink As Identity Proof" — https://krebsonsecurity.com/2019/03/why-phone-numbers-stink-as-identity-proof/ — embasa: reciclagem de números, troca de chip e recuperação por SMS como identidade frágil.
- Google Security Blog, "New research: How effective is basic account hygiene at preventing hijacking" (2019) — https://security.googleblog.com/2019/05/new-research-how-effective-is-basic.html — acesso apenas à página sem o corpo; números sobre eficácia do telefone de recuperação vêm do cap. 3 de Anderson acima.

**Sites/guias de referência**

- OWASP, Forgot Password Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html — embasa: resposta genérica, tempo constante, tokens, expiração, URL, PIN, perguntas de segurança, passos após redefinição, recuperação de conta comprometida, não bloquear conta.
- OWASP, Authentication Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — embasa: troca de e-mail com notificação ao endereço antigo, enumeração, notificações, treino do suporte.
- NIST SP 800-63B-4, seções 4.1.2.1, 4.2 e 4.6 — https://pages.nist.gov/800-63-4/sp800-63b.html — embasa: códigos guardados e emitidos, validade por canal, contatos de confiança, repetição de prova de identidade, exigências por nível de garantia, notificações, limites de tentativas, e-mail e telefone fora de banda.
