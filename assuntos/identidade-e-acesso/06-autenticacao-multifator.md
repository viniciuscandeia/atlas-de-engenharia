---
assunto: identidade-e-acesso
topico: autenticacao-multifator
resumo: "Como escolher, cadastrar, exigir e remover segundo fatores (MFA) usando resistência a phishing e a retransmissão em tempo real como critério central, sem abrir atalhos para o atacante."
quando_ler: "ao projetar ou revisar o segundo fator de um login, ao escolher quais fatores oferecer, ao desenhar cadastro/remoção de fatores ou ao impor MFA a uma base de usuários existente"
relacionados: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/02-modelagem-de-contas-e-identidades, identidade-e-acesso/03-autenticacao-por-senha, identidade-e-acesso/04-protecao-dos-fluxos-de-autenticacao, identidade-e-acesso/05-recuperacao-de-conta-e-verificacao-de-contato, identidade-e-acesso/07-passkeys-e-autenticacao-sem-senha, identidade-e-acesso/08-autenticacao-adaptativa-e-reautenticacao, identidade-e-acesso/09-sessoes, identidade-e-acesso/27-acesso-privilegiado-e-governanca-de-acessos]
---
# Autenticação multifator

## Conceitos

**MFA (autenticação multifator)** exige que o usuário apresente dois ou mais autenticadores de categorias diferentes antes de obter uma sessão. Existe porque a senha sozinha vaza, é reutilizada e é capturada por phishing; o segundo fator faz uma senha comprometida deixar de ser suficiente.

**Fatores (categorias).**

- **Conhecimento**: algo que o usuário sabe (senha, PIN). Perguntas de segurança não são mais aceitas como fator.
- **Posse**: algo que o usuário tem (chave de segurança física, aplicativo gerador de código, celular que recebe mensagem, cartão inteligente).
- **Inerência**: algo que o usuário é (biometria). Na prática é quase sempre verificação **local** que destrava uma chave guardada no dispositivo; o servidor não recebe a biometria.

**O que conta como fator independente.** Duas credenciais da mesma categoria (senha + PIN, senha + pergunta de segurança) não são MFA. Localização, IP, horário e reputação do dispositivo são **sinais de risco**, não fatores (ver [autenticação adaptativa](./08-autenticacao-adaptativa-e-reautenticacao.md)). Um único autenticador criptográfico pode ser multifator quando exige verificação do usuário (posse da chave + PIN ou biometria local). Um toque simples na chave prova só presença: a verificação do usuário precisa ser exigida e validada pelo servidor para contar como segundo fator.

**Famílias de segundo fator.**

| Família | Como funciona | Observações |
|---|---|---|
| Código de uso único por contador (HOTP) | Código = HMAC(segredo, contador); contador avança a cada uso | Exige resincronização do contador; usado em tokens físicos |
| Código de uso único por tempo (TOTP) | Código = HMAC(segredo, floor(tempo / passo)); passo padrão de 30 s | Segredo compartilhado entre servidor e aplicativo; digitado manualmente |
| Código por mensagem curta ou voz (OTP fora de banda) | Servidor gera segredo e o envia pela rede telefônica | Fator "restrito"; vulnerável a troca de chip, redirecionamento de número e phishing |
| Aprovação por notificação (push) | Servidor notifica o aplicativo; usuário aprova | Sem número de confirmação, é vulnerável a fadiga de aprovação |
| Push com correspondência de número | Usuário digita no aplicativo um número mostrado na tela de login | Resiste a fadiga; ainda é retransmissível por proxy de phishing |
| Chave de segurança física ou autenticador de plataforma (criptográfico, vinculado à origem) | Assinatura de desafio com chave privada não exportável, ligada ao domínio do verificador | Resistente a phishing e a retransmissão; padrão de referência |
| Códigos de recuperação (lookup secrets) | Lista de códigos de uso único gerada no cadastro | Fator de reserva, não de uso diário |
| Cartão inteligente / certificado de cliente | Chave em chip, canal TLS autenticado pelo cliente | Resistente a phishing; exige maturidade de gestão de certificados |

**Critério central: resistência a phishing e a retransmissão em tempo real.** Um autenticador é *resistente a phishing* quando o protocolo impede que o segredo ou a saída válida cheguem a um verificador falso **sem depender da atenção do usuário**. Isso só ocorre com autenticação criptográfica que amarra a resposta à identidade do verificador (vínculo de nome do verificador, como no WebAuthn) ou ao canal (vínculo de canal, como TLS com certificado de cliente). Qualquer coisa que o usuário **digita ou aprova** (código de mensagem, TOTP, push, número de confirmação) pode ser retransmitida: o site falso abre uma sessão real em paralelo, repassa o desafio, o usuário responde e o atacante usa a resposta em segundos. O uso único do código não impede isso, porque o atacante o gasta primeiro. Esse ataque é o "homem no meio" clássico, descrito já nos tokens de desafio-resposta bancários.

**Quem resiste a quê** (ordem aproximada, do mais ao menos forte):

| Fator | Phishing em tempo real | Fadiga de aprovação | Troca de chip / SS7 | Veredito |
|---|---|---|---|---|
| Chave criptográfica vinculada à origem (física ou de plataforma) | Resiste | Não aplicável | Não aplicável | Resistente a phishing |
| Cartão inteligente / certificado de cliente | Resiste | Não aplicável | Não aplicável | Resistente a phishing |
| Push com número / TOTP / token de código | Retransmissível | Resiste (com número) | Não aplicável | Eleva o custo; não resiste a phishing |
| Push sem número (só "aprovar") | Retransmissível | Vulnerável | Não aplicável | Inaceitável em contas de valor |
| Código por mensagem ou voz | Retransmissível | Não aplicável | Vulnerável | Último recurso; transição |

Dados empíricos (estudo de grande escala sobre sequestro de contas): código por mensagem bloqueou 100% dos robôs automatizados, 96% do phishing em massa e 76% dos ataques direcionados; prompt no dispositivo, 99% e 90% nos dois últimos; entre usuários que usavam **apenas** chaves de segurança, nenhum foi vítima de phishing direcionado no período. Ou seja: qualquer fator vale muito contra ataque automatizado, e a diferença aparece contra ataque direcionado.

**Ataques específicos.**

- **Fadiga de aprovação (push bombing)**: o atacante, já com a senha, dispara dezenas de notificações até o usuário aprovar por cansaço ou engano.
- **Troca de chip (SIM swap) e redirecionamento de número**: o atacante convence a operadora a transferir o número e passa a receber os códigos. Fragilidades correlatas: explorar protocolos de sinalização da rede telefônica, ler mensagens na tela bloqueada, malware que lê mensagens, e abuso de custo (esgotar orçamento de envio).
- **Proxy reverso de phishing (retransmissão)**: descrito acima; captura também o cookie de sessão resultante.
- **Rebaixamento (downgrade)**: o atacante força o fluxo a usar o fator mais fraco que a conta aceita (fallback), contornando a chave forte.
- **Atalho por fluxos laterais**: recuperação de conta, API legada, aplicativo móvel ou protocolo antigo que não exigem o segundo fator.

**Fator de reserva** é um fator adicional cadastrado para uso quando o principal estiver indisponível. Todo fator de reserva tem a **segurança do fator mais fraco que consegue autenticar a conta**: o nível efetivo da conta é o do caminho mais fraco, não o do mais forte. A recuperação após perda total dos fatores é outro tópico: [recuperação de conta](./05-recuperacao-de-conta-e-verificacao-de-contato.md).

**Fora do escopo aqui.** Passkeys como substituto da senha: [passkeys e autenticação sem senha](./07-passkeys-e-autenticacao-sem-senha.md). Decisão por risco e reautenticação: [autenticação adaptativa](./08-autenticacao-adaptativa-e-reautenticacao.md). Limitação de tentativas e proteção de fluxos contra abuso em geral: [proteção dos fluxos](./04-protecao-dos-fluxos-de-autenticacao.md).

## Regras

1. **DEVE** tratar a resistência a phishing e a retransmissão como critério primário ao escolher quais fatores oferecer e exigir. Porque: é a única propriedade que independe da vigilância do usuário; os demais critérios (custo, conveniência) vêm depois.
2. **DEVE** oferecer pelo menos um fator resistente a phishing a todos os usuários e **exigi-lo** de contas privilegiadas (administradores, finanças, suporte com poder de alterar contas). Porque: são o alvo de ataques direcionados, onde fatores retransmissíveis falham.
3. **DEVE** exigir fatores de categorias distintas; não contar senha + PIN, nem sinais de risco, como MFA. Porque: dois fatores da mesma categoria caem juntos pelo mesmo ataque.
4. **DEVE** verificar no servidor a verificação do usuário (PIN ou biometria local) quando contar um autenticador criptográfico como multifator, e não apenas a presença. Porque: sem isso, quem roubou a chave física passa.
5. **DEVE** impor MFA em **todos** os caminhos de autenticação: web, aplicativo móvel, API, protocolos legados e fluxos de recuperação. Porque: o atacante usa o caminho que não exige o segundo fator.
6. **DEVE** exigir push com correspondência de número (o usuário digita um valor mostrado na tela de login) ou substituí-lo por código/chave; **EVITAR** push de simples "aprovar". Porque: aprovação cega viabiliza fadiga e erro; o requisito de transferir um segredo entre canais obriga atenção ao pedido.
7. **DEVE** limitar a taxa de notificações push e de envios de código por conta e por período, e alertar sobre rajadas. Porque: reduz fadiga de aprovação e abuso de custo; gerar novo código não pode zerar o contador de falhas.
8. **DEVE** limitar tentativas falhas do segundo fator **por conta e por fator** (limite baixo, com atraso crescente ou bloqueio do fator) e notificar o usuário de falhas. Porque: códigos de 6 dígitos têm só 10^6 possibilidades; sem limite, são forçáveis. O limite máximo de referência do padrão de identidade digital é 100 falhas consecutivas por autenticador; adote bem menos (ordem de 5 a 10 com atraso).
9. **DEVE** tornar cada código de uso único **realmente** de uso único: após a primeira validação bem-sucedida, rejeitar o mesmo código mesmo dentro da janela, e registrar o último passo de tempo aceito de forma atômica. Porque: requisições paralelas reaproveitam o código; a janela de 30 s é longa para um atacante.
10. **DEVE** gerar segredos de OTP com gerador criptograficamente seguro, com pelo menos 112 bits (na prática 160 bits ou o tamanho da saída do HMAC), únicos por usuário e fator. Porque: segredo previsível ou compartilhado entre contas anula o fator.
11. **DEVE** armazenar segredos de TOTP/HOTP cifrados (idealmente com chave em módulo de hardware ou serviço de chaves), decifrar só para verificar e **nunca** devolver o segredo ao cliente após o cadastro. Porque: o verificador guarda o segredo compartilhado; vazamento do banco compromete todos os usuários.
12. **DEVE** usar passo de tempo de 30 s e aceitar no máximo o passo atual e **um** anterior; absorver relógio defasado registrando a deriva **por fator**, não alargando a janela para todos. Porque: janela maior amplia a oportunidade de retransmissão.
13. **DEVE** exigir, para **qualquer** mudança de fatores (adicionar, remover, trocar número, regenerar códigos de reserva), reautenticação com um fator já cadastrado, sem confiar só na sessão ativa, e notificar o usuário por canal independente. Porque: sessão sequestrada é o caminho para o atacante instalar o próprio fator e travar o dono.
14. **DEVE** tratar a troca do número de telefone usado em fator por mensagem como cadastro de novo autenticador, não como edição de perfil. Porque: o número é o fator; editá-lo livremente equivale a trocar o fator sem prova.
15. **DEVE** gerar códigos de recuperação de uso único no cadastro do primeiro fator, mostrá-los uma única vez, armazená-los como hash e invalidar a lista anterior ao regenerar. Porque: é o fator de reserva de menor superfície de ataque; guardar em claro transforma o banco em atalho.
16. **DEVERIA** estimular o cadastro de pelo menos dois fatores de tipos diferentes, preferindo duas chaves criptográficas (uso diário e reserva guardada em local seguro). Porque: perder o único fator empurra o usuário para o suporte, e o suporte é o caminho mais fraco.
17. **DEVE** impedir que fator mais fraco seja aceito como substituto quando a conta tem fator resistente a phishing, salvo política documentada (por exemplo, contas de consumidor com recuperação controlada). Porque: sem isso o atacante simplesmente escolhe "usar outro método" e o fator forte não protege nada (rebaixamento).
18. **DEVE** notificar o usuário por canal independente (não o fator alterado) quando um fator for adicionado, removido ou falhar repetidamente, com horário, dispositivo e localização aproximada. Porque: é o principal sinal de comprometimento que o dono da conta pode perceber.
19. **EVITAR** código por mensagem ou voz como único fator em sistemas com dados pessoais ou risco financeiro; se for inevitável, registre a aceitação de risco, limite taxa por conta, consulte sinais de troca de chip/portabilidade antes de enviar e planeje a migração. Porque: o canal é controlado por terceiros (operadora) e retransmissível.
20. **EVITAR** enviar o código para o mesmo dispositivo que está sendo autenticado quando houver alternativa. Porque: malware ou notificação na tela bloqueada anulam a separação de canais.
21. **EVITAR** perguntas de segurança, e-mail como único segundo fator em contas de valor, e "aprovação" por link clicável sem vínculo com a sessão que originou o pedido. Porque: são conhecimento reutilizável ou canal sem vínculo, sem separação real de fatores.
22. **DEVE** vincular a prova do segundo fator à sessão que a originou (o desafio é emitido para uma tentativa específica e invalidado após uso ou expiração curta). Porque: impede que uma resposta obtida para uma tentativa seja usada em outra.
23. **DEVE** registrar em log os eventos de MFA (cadastro, remoção, sucesso, falha, rebaixamento, regeneração) **sem** registrar códigos, segredos ou respostas. Porque: sustenta detecção e auditoria sem criar um novo repositório de segredos.

### Quando exigir o segundo fator

24. **DEVE** definir a política de exigência explicitamente em três eixos: (a) por conta (obrigatório para perfis privilegiados, opcional ou gradual para os demais), (b) por evento (login em dispositivo não reconhecido, localização atípica) e (c) por operação sensível (alterar senha, e-mail, telefone ou fatores, desativar MFA, elevar para sessão administrativa, mover dinheiro, exportar dados, criar credencial de integração). Porque: o segundo fator é caro em atrito; deve cobrir a ameaça, não todo clique.
25. **DEVERIA** exigir o segundo fator **em todo login** para contas privilegiadas e de alto valor, sem "lembrar dispositivo", e usar chave resistente a phishing nelas. Porque: a janela de confiança é justamente o que o atacante com sessão ou cookie roubado explora.
26. **DEVE** tratar "sinal de risco" apenas como **redutor de frequência** do pedido de fator, nunca como substituto dele, e ter piso de reapresentação periódica. Porque: sinais são forjáveis (proxies residenciais); o fator é a prova.

### Lembrar dispositivo confiável

27. **DEVERIA** oferecer "lembrar este dispositivo" apenas para contas de risco baixo ou médio, com consentimento explícito, por tempo limitado (dias, não meses) e com revogação visível ao usuário. Porque: reduz atrito, mas cria um segundo caminho de autenticação cuja segurança é a do dispositivo.
28. **DEVE**, se lembrar dispositivos, emitir um token aleatório de alta entropia por dispositivo, armazenar apenas o hash no servidor, atrelá-lo à conta, ao cliente e a uma data de expiração, e **invalidar todos** ao trocar senha, adicionar ou remover fator, ou ao acionar "encerrar todas as sessões". Porque: token de "dispositivo confiável" roubado vale como segundo fator permanente.
29. **DEVE** exigir o segundo fator completo mesmo em dispositivo lembrado para as operações sensíveis do item 24(c). Porque: lembrar dispositivo cobre o login, não a elevação.
30. **EVITAR** tratar cookie comum de navegador como prova de posse de dispositivo para fins de fator. Porque: cookie é segredo de sessão exportável; só serve como mecanismo de redução de atrito, nunca como autenticador.

### Cadastro, reserva e remoção

31. **DEVE** exigir, para cadastrar o **primeiro** segundo fator, uma sessão recém-autenticada por senha, e para cadastrar fatores adicionais, reautenticação com um fator já ativo. Porque: o cadastro é o momento em que o atacante com senha instala o próprio fator.
32. **DEVE** só ativar o fator depois de uma **prova de posse** no cadastro (o usuário digita um código válido gerado pelo segredo recém-criado, ou conclui uma asserção da chave). Porque: evita fator mal cadastrado que trancaria o usuário para fora e confirma que o usuário de fato controla o autenticador.
33. **DEVERIA** permitir nomear cada fator (ex.: "chave da gaveta"), mostrar data de cadastro e último uso, e exibir a lista na área de segurança da conta. Porque: o usuário só revoga o que consegue identificar.
34. **DEVE** impedir a remoção do **último** fator forte sem substituto quando a política da conta exige MFA, e **não** permitir "desativar MFA" por simples confirmação de senha. Porque: desativação é o ataque mais barato; remover exige reautenticação com fator e aplica atraso ou notificação.
35. **DEVERIA** aplicar **atraso e janela de cancelamento** (horas) para remoção de fator ou troca de número em contas de alto valor, com aviso aos fatores remanescentes. Porque: dá ao dono da conta tempo de ver e reverter o ataque.
36. **DEVE** permitir revogar um fator imediatamente se perda ou roubo for suspeita, e invalidar sessões originadas por ele quando aplicável. Porque: é o mecanismo de resposta a incidente do usuário.
37. **DEVE**, se o segredo de TOTP puder ter sido exposto, exigir o cadastro de **novo** segredo; trocar a senha não invalida o segredo. Porque: o segredo é independente da senha.
38. **DEVE** garantir que a recuperação de conta (perda de todos os fatores) não seja um caminho para contornar o MFA com nível de garantia menor; os requisitos estão em [recuperação de conta](./05-recuperacao-de-conta-e-verificacao-de-contato.md). Porque: a recuperação passa a ser o nível efetivo da conta.

### Obrigatoriedade e adoção gradual

39. **DEVE**, ao impor MFA a uma base existente, fazê-lo em fases por risco e coorte, nunca de uma vez: (1) privilegiados e internos, (2) contas com dinheiro ou dados sensíveis, (3) restante. Porque: concentra o ganho de segurança onde a perda é maior e limita o impacto no suporte.
40. **DEVERIA** usar etapas por conta: *convite* (oferta no login, pulável) → *lembrete com prazo* (contagem regressiva, pulável poucas vezes) → *obrigatório* (login exige cadastrar). Porque: usuário avisado e com data cumpre; imposição súbita gera lockout em massa.
41. **DEVE** garantir que o usuário **sempre cadastre o fator no ato** em que a obrigatoriedade passa a valer (fluxo "cadastre agora" após senha correta), em vez de bloqueá-lo. Porque: bloquear sem caminho de cadastro cria chamado de suporte; cadastrar logo após a senha é seguro se a sessão foi recém-autenticada e o fator é ativado só após prova de posse.
42. **DEVERIA** oferecer, no cadastro, a melhor opção disponível no dispositivo (chave de plataforma) e uma alternativa (código por aplicativo), sem cair em código por mensagem como padrão. Porque: o padrão determina o que a maioria usa.
43. **DEVERIA** medir cobertura (contas com MFA por perfil), taxa de falha por fator, volume de recuperações e chamados de suporte, e usar isso para ajustar prazos. Porque: sem medição, a fase seguinte é chute.
44. **DEVE** retirar caminhos que não suportam MFA (autenticação básica em protocolo legado, tokens de longa duração sem segundo fator) antes ou junto da obrigatoriedade, ou isolá-los com credencial específica e escopo mínimo. Porque: o atacante migra para o caminho que ficou sem MFA.
45. **DEVE** definir exceções (contas de serviço, acessibilidade, regiões sem cobertura telefônica) como política documentada com dono e prazo, e oferecer fator alternativo equivalente. Porque: exceção sem prazo vira regra.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A conta é privilegiada, financeira ou alvo de ataque direcionado | Exija fator resistente a phishing (chave criptográfica vinculada à origem) em todo login, sem lembrar dispositivo | Passe à linha seguinte |
| O sistema guarda dados pessoais ou movimenta dinheiro e a base é geral | Ofereça fator resistente a phishing + TOTP ou push com número como alternativa; exija pelo menos um segundo fator | Segundo fator opcional com incentivo é aceitável só em contas de baixo risco |
| Só dá para suportar um fator hoje | TOTP ou push com número; código por mensagem só se for inevitável, com risco aceito e migração planejada | Não lançar sem segundo fator para contas de valor |
| Usuários sem smartphone ou sem cobertura | Chave física, token de código ou códigos de recuperação como fator regular | Código por voz/mensagem com controles de risco e limite de taxa |
| Quando pedir o segundo fator? | Contas privilegiadas: sempre. Demais: em dispositivo novo ou sinal de risco, com piso de reapresentação periódica, **e** em toda operação sensível | Pedir só no login e ignorar operações sensíveis deixa a sessão sequestrada livre |
| Há "lembrar dispositivo" | Token por dispositivo, expiração curta, revogável, invalidado em mudança de credencial | Se não há como invalidar com segurança, não ofereça |
| O usuário está perdendo o fator | Use fator de reserva cadastrado (segunda chave, códigos de recuperação) | Fluxo de [recuperação de conta](./05-recuperacao-de-conta-e-verificacao-de-contato.md), sem rebaixar a garantia |
| Quer remover um fator | Reautentique com outro fator, avise por canal independente, aplique atraso em alto valor | Nunca remova com base só em sessão ativa ou senha |
| Base existente sem MFA | Fases por risco, com convite, prazo e cadastro no ato | Não impor de uma vez em toda a base |
| Há push sem número em uso | Habilite número de confirmação e limite de taxa; planeje substituir | Se não der, descontinue o push |
| Nova capacidade de login sem senha (passkeys) | Veja [passkeys e autenticação sem senha](./07-passkeys-e-autenticacao-sem-senha.md) | Mantenha senha + MFA conforme este tópico |

> Nota (posição minoritária): parte da literatura e dos guias de mercado trata TOTP e push com número como "MFA forte" suficiente para a maioria. A posição dominante em guias recentes de identidade digital e de agências de segurança é que só a autenticação criptográfica vinculada à origem resiste a phishing; os demais "elevam o custo" mas continuam retransmissíveis. Adote a posição dominante para contas privilegiadas e trate TOTP/push com número como alternativa aceitável (não resistente) para o restante. Uma segunda divergência: o guia de identidade digital permite relaxar a reautenticação após inatividade com apenas a senha mais o segredo de sessão em AAL2; para contas privilegiadas, exija o fator completo.

> Nota (posição minoritária): o cartão com PIN e a biometria local são contados como "multifator em um só dispositivo" por alguns padrões; outros preferem exigir o servidor registrar a verificação do usuário (flag) e a política da conta decidir. Adote a segunda: valide a verificação no servidor.

## Checklist

**Ao planejar**

- [ ] Os fatores oferecidos foram classificados por resistência a phishing e a retransmissão, e há pelo menos um resistente.
- [ ] A política de exigência cobre contas privilegiadas, eventos (dispositivo novo) e operações sensíveis, por escrito.
- [ ] Todos os caminhos de autenticação (web, móvel, API, legados, recuperação) foram mapeados e cobertos ou isolados.
- [ ] O fator mais fraco aceito por conta está definido, e o rebaixamento é bloqueado onde há fator forte.
- [ ] Fluxo de cadastro: sessão recém-autenticada, prova de posse antes de ativar, nomeação, listagem.
- [ ] Fatores de reserva: segunda chave e/ou códigos de recuperação; regeneração invalida a lista anterior.
- [ ] Remoção/troca: reautenticação com fator, notificação independente, atraso para alto valor, impedimento de remover o último fator forte.
- [ ] Armazenamento de segredos (cifrados, nunca devolvidos), geração com CSPRNG e tamanho mínimo.
- [ ] Limites de tentativa e de envio por conta e por fator; alerta de rajada.
- [ ] Plano de adoção em fases (convite, prazo, obrigatório), métricas de cobertura e de suporte.
- [ ] Política de "lembrar dispositivo" (se houver): escopo, prazo, revogação, invalidação em mudança de credencial.

**Ao revisar**

- [ ] Nenhuma rota de login ou API aceita só senha onde o MFA é exigido.
- [ ] O mesmo código TOTP não é aceito duas vezes (teste de duas requisições simultâneas).
- [ ] N códigos errados simultâneos gastam N tentativas e não passam do limite do fator.
- [ ] Janela de tolerância é de no máximo um passo anterior; deriva é por fator.
- [ ] Push sem número de confirmação não existe, ou existe com limite de taxa e plano de remoção.
- [ ] Adicionar/remover fator exige reautenticação com fator, não só a sessão.
- [ ] A lista de fatores mostra nome, data e último uso, e permite revogar.
- [ ] Alterar telefone/e-mail de fator passa pelo mesmo fluxo de novo autenticador.
- [ ] Logs de MFA não contêm códigos, segredos, nem respostas de desafio.
- [ ] Notificações de alteração e de falhas chegam por canal independente.
- [ ] "Lembrar dispositivo" é invalidado ao trocar senha ou fator.
- [ ] A recuperação de conta não é um desvio para contornar o fator.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Código por mensagem como único segundo fator em sistema financeiro ou com dados pessoais | Oferecer chave criptográfica e TOTP; deixar mensagem só como transição, com controles |
| Push com botão "Aprovar" sem número | Exigir correspondência de número; limitar taxa de envio |
| Usuários recebem 10+ notificações em minutos sem alerta | Limite e alarme por conta; bloquear o fator após rajada |
| TOTP aceito duas vezes na mesma janela | Registrar último passo aceito, atomicamente, e rejeitar reuso |
| Janela de tolerância larga (vários minutos) para "ajudar usuários" | Passo de 30 s, no máximo um passo anterior; deriva por fator |
| Segredo de TOTP em texto claro, ou exibido de novo na tela de configurações | Cifrar; mostrar só no cadastro; novo cadastro em caso de suspeita |
| Fator pode ser removido ou desativado com confirmação de senha ou sessão ativa | Exigir fator já cadastrado, notificar, aplicar atraso |
| Usuário com chave física pode "escolher outro método" na tela de login | Bloquear rebaixamento; permitir só fator de reserva de mesma força ou fluxo de recuperação |
| Segundo fator pedido no site, mas a API ou o app móvel aceitam só senha | Aplicar MFA em todos os pontos de entrada; desativar autenticação legada |
| Cookie de "dispositivo confiável" sem expiração e sem revogação | Token por dispositivo, curto, hash no servidor, invalidado em mudança de credencial |
| Obrigatoriedade ligada de uma vez para toda a base | Fases por risco, com convite, prazo e cadastro no ato |
| Bloqueio de login sem caminho de cadastro quando a obrigatoriedade começa | Cadastro de fator imediatamente após senha correta e sessão recém-autenticada |
| Exceções permanentes "porque o usuário reclamou" | Exceção com dono, justificativa e prazo; fator alternativo equivalente |
| Códigos de recuperação guardados em claro ou nunca regenerados | Guardar hash; mostrar uma vez; regeneração invalida a lista anterior |
| Biometria "verificada" no servidor (imagem ou modelo enviados) | Verificação local ao dispositivo, que desbloqueia chave; o servidor valida a asserção |
| Segundo fator tratado como sinal de risco ("IP conhecido, pulamos") | Sinal reduz frequência; fator continua sendo prova; piso de reapresentação |
| O suporte redefine MFA por telefone ou chat após perguntas fáceis | Recuperação com nível de garantia equivalente; atraso e notificação |

## Exemplo agnóstico

Pseudocódigo do verificador de código por tempo, com proteção contra reuso, deriva e força bruta, e do cadastro de fator com prova de posse.

```
// Esquema neutro
tabela fator(
  id, conta_id, tipo,                 // "totp" | "chave_cripto" | "codigos_reserva"
  nome, criado_em, ultimo_uso_em,
  segredo_cifrado,                    // só para totp; nunca devolvido ao cliente
  ultimo_passo_aceito,                // inteiro; evita reuso
  deriva_passos,                      // inteiro por fator
  estado,                             // "pendente" | "ativo" | "revogado"
  falhas_consecutivas, bloqueado_ate
)

constante PASSO_S = 30
constante DIGITOS = 6
constante MAX_FALHAS = 5

funcao verificar_totp(fator, codigo, agora):
    // reserva a tentativa ANTES de verificar: N códigos simultâneos gastam N tentativas
    n = UPDATE fator SET falhas_consecutivas = falhas_consecutivas + 1,
               bloqueado_ate = SE falhas_consecutivas + 1 >= MAX_FALHAS
                               ENTAO agora + atraso_crescente(falhas_consecutivas + 1) SENAO bloqueado_ate
        WHERE id = fator.id AND estado = "ativo" AND (bloqueado_ate IS NULL OR bloqueado_ate <= agora)
        RETURNING falhas_consecutivas
    se nenhuma linha: retornar BLOQUEADO

    passo_atual = piso(agora / PASSO_S)
    // aceita passo atual e no máximo UM anterior, mais a deriva já medida desse fator
    candidatos = { passo_atual + fator.deriva_passos, passo_atual + fator.deriva_passos - 1 }

    segredo = decifrar(fator.segredo_cifrado)
    para passo em candidatos:
        se passo <= fator.ultimo_passo_aceito: continuar       // já consumido
        se comparar_tempo_constante(hotp(segredo, passo, DIGITOS), codigo):
            // atualização atômica: só vence quem avançar o passo primeiro; o sucesso zera a contagem
            ok = UPDATE fator SET ultimo_passo_aceito = passo, falhas_consecutivas = 0, bloqueado_ate = NULL
                 WHERE id = fator.id AND estado = "ativo" AND ultimo_passo_aceito < passo
            se ok.linhas_afetadas == 1:
                registrar_evento("mfa_sucesso", conta, fator)   // sem o código
                retornar SUCESSO
            sair do laco                                         // corrida perdida: conta como falha

    se n >= MAX_FALHAS: notificar(conta, "falhas repetidas no segundo fator", canal_independente)
    registrar_evento("mfa_falha", conta, fator)
    retornar FALHA
    // em todas as saídas: apagar_da_memoria(segredo)

funcao cadastrar_fator_totp(sessao):
    se conta.tem_fator_ativo: exigir reautenticar(sessao, fator_ativo)      // sessão recente não basta
    senao:                    exigir sessao.recem_autenticada_por_senha
    segredo = gerar_aleatorio_seguro(bytes = 20)
    fator = criar(estado = "pendente", segredo_cifrado = cifrar(segredo))
    retornar uri_de_cadastro(segredo)           // mostrado UMA vez
// o usuário digita o primeiro código; só então:
funcao confirmar_cadastro(fator, codigo):
    se verificar_totp_pendente(fator, codigo) == SUCESSO:
        fator.estado = "ativo"
        se conta.codigos_reserva_inexistentes: gerar_e_mostrar_uma_vez()
        notificar(conta, "novo fator adicionado", canal_independente)

funcao remover_fator(sessao, fator_alvo):
    exigir reautenticar(sessao, qualquer_fator_ativo)       // o próprio alvo serve quando é o único
    em transacao, com a conta travada:                      // duas remoções paralelas não zeram os fatores
        se conta.politica_exige_mfa e restantes_fortes(conta, sem = fator_alvo) == 0: negar
        se conta.alto_valor: agendar_remocao(fator_alvo, daqui_a = 24h, cancelavel = verdadeiro)
        senao: revogar(fator_alvo); invalidar_dispositivos_lembrados(conta)
    notificar(conta, "fator removido", canal_independente)
```

Política de exigência por operação (esquema neutro):

```
funcao exigir_segundo_fator(contexto):
    se contexto.conta.privilegiada:                 retornar SEMPRE
    se contexto.operacao in {mudar_senha, mudar_contato, mudar_fatores,
                             desativar_mfa, elevar_privilegio, mover_dinheiro}:
        retornar SEMPRE                              // mesmo em dispositivo lembrado
    se contexto.risco indisponivel ou contexto.risco >= LIMIAR: retornar SIM   // antes do dispositivo lembrado
    se agora - contexto.ultimo_segundo_fator > PISO_REAPRESENTACAO: retornar SIM
    se contexto.dispositivo_lembrado_valido:        retornar NAO
    retornar SIM                                     // dispositivo novo ou não lembrado
```

## Referências

**Livros**

- Ross Anderson, *Security Engineering*, 3ª ed., cap. 4 (Protocolos), seções 4.3.2 (autenticação de dois fatores) e 4.3.3 (ataque MIG-in-the-middle) e cap. 3 — https://www.cl.cam.ac.uk/archive/rja14/Papers/SEv3-ch04.pdf — embasa: geradores de código por desafio-resposta, ataque de homem no meio/retransmissão contra códigos de uso único e troca de chip contra SMS como segundo fator, camadas de defesa. (Capítulo aberto, publicado pelo autor.)
- Yvonne Wilson e Abhishek Hingnikar, *Solving Identity Management in Modern Applications* (não aberto: citado por conhecimento consolidado), cap. de autenticação/MFA — embasa: apenas o enquadramento geral (MFA como camada da autenticação); nenhuma regra deste tópico depende exclusivamente dele, todas confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- NIST SP 800-63B-4, *Digital Identity Guidelines: Authentication and Authenticator Management* — https://pages.nist.gov/800-63-4/sp800-63b.html — embasa: níveis de garantia, definição de resistência a phishing (vínculo de canal e de nome do verificador), OTP/PSTN como "restrito", limite de falhas, entropia/tempo de vida de segredos, push só de aprovação inaceitável e limite de notificações, reautenticação.
- IETF, RFC 6238, *TOTP: Time-Based One-Time Password Algorithm* — https://www.rfc-editor.org/rfc/rfc6238 — embasa: passo de 30 s, uma etapa de atraso de rede, resincronização por deriva, uso único, requisitos de segredo e armazenamento.
- Lang et al., *Security Keys: Practical Cryptographic Second Factors for the Modern Web* (Financial Cryptography 2016) — https://research.google/pubs/security-keys-practical-cryptographic-second-factors-for-the-modern-web/ — embasa: chaves de segurança como segundo fator resistente a phishing e a homem no meio, autocadastro em qualquer serviço compatível, implantação em larga escala.

**Blogs**

- Google Security Blog, *New research: How effective is basic account hygiene at preventing hijacking* (2019) — https://security.googleblog.com/2019/05/new-research-how-effective-is-basic.html?m=1 — embasa: eficácia comparada de código por mensagem, prompt no dispositivo, desafios de conhecimento e chaves de segurança contra robôs, phishing em massa e ataques direcionados; custo de atrito (38% sem o telefone à mão).
- Cloudflare Blog, *The mechanics of a sophisticated phishing scam and how we stopped it* (2022) — https://blog.cloudflare.com/2022-07-sms-phishing-attacks/ — embasa: retransmissão em tempo real de senha e TOTP por página falsa; chave física vinculada à origem barrou o ataque; resposta ao incidente e cultura sem culpa.
- Microsoft Entra, *How number matching works in MFA push notifications* — https://learn.microsoft.com/en-us/entra/identity/authentication/how-to-mfa-number-match — embasa: correspondência de número em push como mitigação da aprovação cega, aplicada também a cadastro e recuperação.

**Sites/guias de referência**

- OWASP, *Multifactor Authentication Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html — embasa: o que é e não é fator, quando exigir, cadastro, fatores de reserva, reautenticação para mudar fatores, riscos de mensagem/voz, fadiga de push, TOTP (janela, deriva por fator, atomicidade), rebaixamento, armazenamento de segredo.
- CISA, *Implementing Phishing-Resistant MFA* (fact sheet, outubro de 2022) — https://cisa.gov/sites/default/files/publications/fact-sheet-implementing-phishing-resistant-mfa-508c.pdf — embasa: ranking de formas de MFA, ameaças (phishing, push bombing, sinalização de rede telefônica, troca de chip), faseamento da migração por recurso e por usuário de alto valor, identificação de sistemas sem suporte a MFA.
