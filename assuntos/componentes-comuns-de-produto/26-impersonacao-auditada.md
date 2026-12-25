---
assunto: componentes-comuns-de-produto
topico: impersonacao-auditada
resumo: "Como deixar um operador ver ou agir como um usuário sem conhecer suas credenciais: sessão com ator e sujeito, escopo e duração limitados, bloqueios, aviso visível, auditoria dupla e alternativas."
quando_ler: "ao projetar o botão 'entrar como usuário' do backoffice, ao revisar o acesso do suporte a dados de clientes ou ao modelar identidade de ator e sujeito em registros de auditoria"
relacionados: [componentes-comuns-de-produto/25-arquitetura-de-backoffice, componentes-comuns-de-produto/27-correcao-manual-de-dados, componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha]
---
# Impersonação auditada

## Conceitos

**Impersonação auditada** é um mecanismo do backoffice que permite a um operador (o **ator**) ver ou executar ações no produto com a visão e, conforme o modo, com os direitos de um usuário final (o **sujeito**), sem conhecer a credencial do sujeito e deixando prova de quem fez o quê. Existe porque o suporte precisa reproduzir o que o cliente vê; sem mecanismo próprio, as equipes pedem senhas, compartilham contas ou abrem acesso direto ao banco, e todas essas saídas são piores.

**Dois significados do termo.** Na semântica de troca de token (RFC 8693), *impersonação* em sentido estrito significa que A passa a ser B dentro do contexto autorizado, indistinguível dele; *delegação* significa que A mantém identidade própria e age como agente de B. Em produto, a palavra "impersonação" cobre os dois. **Regra deste tópico: implementar sempre com semântica de delegação** (duas identidades visíveis), mesmo que a experiência de tela seja "ver como o usuário". Impersonação indistinguível é o desenho que corrompe a auditoria.

**Papéis na sessão**

- **Ator (impersonador):** o operador autenticado de verdade, com credenciais e MFA próprios. Nunca deixa de existir na sessão.
- **Sujeito (impersonado):** o usuário final cuja visão ou direitos são usados.
- **Sessão de impersonação:** artefato de sessão próprio, distinto da sessão normal do operador e da do sujeito, com identidade do sujeito como principal efetivo e identidade do ator como campo imutável.

**Modos (do menos ao mais invasivo)**

| Modo | O que o ator faz | Risco |
|---|---|---|
| Visão somente leitura | Vê as telas do sujeito; todo pedido que muda estado é recusado | Exposição de dados do sujeito |
| Ação delegada com lista de permissões | Executa apenas operações explicitamente liberadas (ex.: reenviar convite) | Operação liberada por engano |
| Sessão completa | Age com todos os direitos do sujeito, exceto os bloqueios permanentes | Alto: dano acidental, abuso, escalada |
| Reprodução sem sessão (alternativa) | Vê dado mascarado ou gravação sanitizada, sem assumir identidade | Baixo |

**Princípio de interseção.** Os direitos efetivos da sessão são a **interseção** entre o teto do ator e o que o sujeito pode fazer, nunca a união. O teto do ator é o que a permissão de impersonar lhe concede nesta sessão (modo, escopo de organização, operações liberadas), e não os direitos dele como usuário do produto: o operador em geral não pertence à organização do cliente, e dar-lhe papel amplo nela recriaria a autoridade permanente. O sujeito não "empresta" direito acima desse teto.

**Impersonação não é delegação entre serviços.** Como sessões, tokens e troca de token funcionam está em [identidade-e-acesso](../identidade-e-acesso/). Este tópico trata do componente de produto: política, fluxo, tela, registro e riscos. Armazenamento e integridade da trilha estão em [seguranca-por-design](../seguranca-por-design/); base legal de acesso a dados pessoais está em [seguranca-por-design](../seguranca-por-design/) e [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/). O contexto de ferramentas de suporte está em [25-arquitetura-de-backoffice](./25-arquitetura-de-backoffice.md); a correção manual de dados, que não deve ser feita "dentro" de uma sessão impersonada, em [27-correcao-manual-de-dados](./27-correcao-manual-de-dados.md).

## Regras

### Representação de ator e sujeito

1. **DEVE** representar ator e sujeito como identidades separadas na sessão: o principal efetivo é o sujeito e um campo distinto e imutável (`ator`) guarda o operador. Porque: trocar o identificador do sujeito pelo do ator, ou o contrário, faz toda ação parecer do usuário e apaga a prova do operador.
2. **DEVE** propagar o ator a todos os serviços internos junto da identidade do sujeito, no mesmo contexto de requisição (não em cabeçalho opcional). Porque: serviço que só enxerga o sujeito não consegue registrar nem bloquear.
3. **DEVE** carregar na sessão o modo (`somente_leitura`, `delegada`, `completa`), o escopo, a expiração, o identificador do caso e o identificador da própria sessão de impersonação. Porque: o servidor decide cada pedido só com o que a sessão afirma, sem consultar tela.
4. **DEVE** tratar o campo de ator como informação de controle: a decisão de acesso usa só o ator corrente da sessão; qualquer histórico de atores é informativo. Porque: decidir por atores antigos reabre a escalada.
5. **EVITAR** reutilizar a credencial, a sessão ou o token do sujeito, e **EVITAR** gerar token que seja cópia do token real do sujeito. Porque: o artefato passaria a ser indistinguível e não revogável de forma independente.
6. **DEVE** gerar uma sessão nova a cada início e a cada troca de sujeito, e descartar a sessão normal do operador só ao encerrar (ou mantê-la separada). Porque: mudança de privilégio exige novo identificador de sessão; reaproveitar abre fixação e confusão de identidade.
7. **DEVE** ocultar a sessão de impersonação da lista de "sessões ativas" do sujeito, ou exibi-la rotulada como "acesso do suporte" quando a política de transparência exigir. Porque: sessão do operador misturada às do usuário gera alarme falso ou esconde acesso real.

### Quem pode impersonar, quem pode ser impersonado

8. **DEVE** exigir permissão própria e granular para impersonar (por modo e por conjunto de sujeitos), concedida a poucos papéis, com autenticação forte do ator e reautenticação no momento de iniciar. Porque: é a funcionalidade de maior risco do backoffice.
9. **DEVE** impedir impersonar usuário com privilégio igual ou superior ao do ator, e impedir impersonar outro operador interno. Porque: sem hierarquia, um operador comum se torna administrador por impersonação.
10. **DEVE** impedir autoimpersonação e encadeamento: sessão impersonada nunca abre outra. Para escalar ao suporte de nível superior, encerrar a sessão e abrir uma nova, com o novo ator e sua própria aprovação. Porque: cadeias escondem o responsável e ampliam direitos.
11. **DEVE** limitar a sessão ao conjunto onde o ator tem autorização: em sujeito que pertence a várias organizações, o ator escolhe uma e só nela opera. Porque: o cruzamento de organizações vaza dados entre clientes.
12. **DEVERIA** deixar a funcionalidade desligada por padrão em cada ambiente e ligá-la por configuração explícita. Porque: ambiente sem necessidade não deve ter a superfície.

### Escopo, duração e modo

13. **DEVE** usar somente leitura como modo padrão e exigir escolha explícita (com justificativa) para modos que alteram estado. Porque: a maioria dos casos de suporte é "o que o usuário está vendo".
14. **DEVE** impor expiração absoluta curta (referência: 30 a 60 minutos) sem renovação silenciosa; passar disso exige iniciar nova sessão, com novo registro. Porque: sessão longa vira acesso permanente informal.
15. **DEVERIA** acrescentar expiração por inatividade (poucos minutos) para modos que alteram estado. Porque: aba esquecida aberta é risco de ação indevida.
16. **DEVE** validar modo e bloqueios no servidor, a cada requisição, nunca só ocultando botões. Porque: o cliente é controlável pelo ator.
17. **DEVE** exigir que todo ponto de entrada de escrita seja classificado explicitamente como permitido ou proibido em sessão somente leitura, com verificação no build ou na CI que falhe se uma rota nova não for classificada. Porque: rota nova sem classificação é a causa mais comum de escrita acidental em sessão de leitura.
18. **EVITAR** impor somente leitura apenas por conexão de banco somente leitura. Porque: leituras legítimas gravam coisas (revogação de token, registro de auditoria, contadores) e a abordagem quebra.

### Justificativa, aprovação e consentimento

19. **DEVE** exigir justificativa estruturada antes de iniciar: identificador de caso verificável (chamado, incidente) mais motivo curto, validado programaticamente quando possível. Porque: justificativa genérica ("preciso ver") não é auditável.
20. **DEVE** alertar a equipe de revisão sobre justificativas genéricas ou sobre sessões sem caso associado. Porque: sem revisão, a justificativa vira ritual.
21. **DEVE** exigir aprovação de um segundo operador (autorização de múltiplas partes) para modo que altera estado, para sujeito de alto risco (conta financeira, administrador do cliente, menor de idade, conta regulada) e para sessão fora do horário ou da região esperada. Porque: um único ator não deve poder agir como o usuário sozinho em casos de alto impacto.
22. **DEVE** mostrar ao aprovador exatamente o que será liberado (sujeito, modo, escopo, duração, caso) e permitir recusa real. Porque: aprovação cega, por pressão social, não reduz risco.
23. **DEVE** definir por política a transparência para o usuário: no mínimo registro visível ao usuário ("o suporte acessou sua conta em..., motivo...") e, em contas empresariais ou dados sensíveis, **consentimento prévio** do administrador do cliente por solicitação de autorização no produto. Porque: acesso oculto destrói confiança; e e-mail de concordância avulso não é prova técnica de consentimento.
24. **DEVE** deixar o cliente empresarial revogar a permissão de suporte (desligar o acesso de impersonação da sua organização). Porque: o dono dos dados controla quem os vê.
25. **EVITAR** impersonar em ambientes de alta regulação (acordo de confidencialidade estrito, dados classificados) sem decisão jurídica e técnica específica; preferir alternativas sem acesso à conta. Porque: o risco legal supera o ganho de suporte.

### Ações bloqueadas durante a impersonação

26. **DEVE** bloquear permanentemente, em qualquer modo: ver, alterar ou redefinir senha e segredos; cadastrar, remover ou usar fatores de autenticação; consumir ou emitir códigos de verificação; alterar e-mail ou telefone de recuperação; criar chaves de API ou tokens de longa duração; aceitar termos ou consentimentos em nome do usuário; encerrar a própria impersonação por outra sessão. Porque: são as ações que transformam acesso temporário em tomada de conta.
27. **DEVE** bloquear movimentação de dinheiro em nome do sujeito: pagamento, transferência, reembolso, alteração de meio de pagamento, aprovação de cobrança. Se o negócio exigir, o suporte usa uma ação própria do backoffice com aprovação, não a sessão impersonada. Porque: fraude interna e erro caro.
28. **DEVE** bloquear exportação e download em massa de dados e a visualização de dado sensível bruto; exibir versões mascaradas ou atributos derivados (ex.: "maior de idade") quando a investigação não exige o valor. Porque: a impersonação não pode virar canal de extração.
29. **DEVE** bloquear a criação de outros administradores, a mudança de permissões e a ação de impersonar a partir da sessão impersonada. Porque: é o caminho direto de escalada.
30. **DEVE** bloquear ações com efeito irreversível ou externo (exclusão definitiva, envio de mensagens aos contatos do usuário, compartilhamento público) ou exigir aprovação específica. Porque: o usuário não pode desfazer o que o operador fez em seu nome.
31. **DEVERIA** bloquear efeitos colaterais ao usuário real durante leitura (marcar notificação como lida, registrar "último acesso", disparar e-mails). Porque: impersonar não deve alterar a experiência do sujeito.

### Sinalização visível

32. **DEVE** exibir indicação persistente e impossível de ocultar enquanto a sessão durar: moldura ou faixa fixa, nome do sujeito, modo, tempo restante e botão de encerrar. Porque: o operador não pode esquecer que está como outro usuário.
33. **DEVE** diferenciar visualmente o modo (somente leitura, ação delegada, completa). Porque: ação em modo completo exige atenção redobrada.
34. **DEVERIA** usar o idioma e as preferências do ator na interface administrativa quando isso não distorcer a reprodução, e informar claramente quando o sujeito não tem acesso à página ("sujeito sem permissão", com botão de encerrar). Porque: evita diagnosticar como bug o que é permissão.
35. **DEVE** registrar a sessão nas telas do próprio sujeito ou do administrador do cliente, quando a política de transparência (regra 23) assim determinar. Porque: a visibilidade ao titular é parte do controle.

### Registro

36. **DEVE** registrar o início da sessão: ator, sujeito, modo, escopo, duração, caso, justificativa, aprovador, origem (rede, dispositivo), instante. Porque: é o evento que responde "quem entrou como quem e por quê".
37. **DEVE** registrar **cada** ação feita ou lida na sessão com as duas identidades, o identificador da sessão de impersonação e o resultado (permitido, recusado por bloqueio). Porque: tentativas recusadas são o sinal mais útil de abuso.
38. **DEVE** registrar também o encerramento, com motivo (ator encerrou, expirou, revogada, política), e as renovações. Porque: sem fim registrado, a duração real é desconhecida.
39. **DEVE** gravar o registro em duas visões: a do operador (todo o histórico do ator) e a do sujeito/organização (todo acesso ao sujeito). Porque: cada parte precisa responder a uma pergunta diferente.
40. **DEVE** ligar o evento de impersonação a todos os eventos de auditoria de domínio gerados na sessão (campo `ator`), não só ao log técnico. Porque: sem isso o histórico de negócio mostra "o usuário fez" quando foi o operador.
41. **DEVE** manter fora dos registros senhas, tokens, identificadores brutos de sessão e dados sensíveis; usar hash salgado do identificador de sessão para correlação. Porque: o log criado para vigiar a impersonação não pode vazar credenciais.
42. **DEVERIA** ter revisão periódica independente do uso: amostragem, sessões sem caso, concentração por operador, horários atípicos, uso frequente do mesmo sujeito. Porque: auditoria sem revisão não detecta nada.

### Término e revogação

43. **DEVE** encerrar a sessão de forma explícita e por todos os caminhos: ação do ator, expiração, revogação administrativa, perda de permissão do ator, desligamento do ator, suspensão do sujeito. Porque: acesso não deve sobreviver à causa que o justificou.
44. **DEVE** permitir revogação imediata de uma sessão ativa antes da expiração (por segurança, pelo cliente, pelo aprovador), com verificação do estado da sessão a cada requisição. Porque: expiração curta não basta quando há abuso em curso.
45. **DEVE** invalidar a sessão no servidor e devolver o operador à sua sessão normal, sem vazar estado do sujeito no cliente (cache, armazenamento local). Porque: o resíduo expõe dados do sujeito à próxima navegação.
46. **DEVERIA** permitir troca direta de sujeito dentro da mesma permissão, registrada como fim de uma sessão e início de outra. Porque: mantém a auditoria sem atrito.

### Alternativas e quando impersonar

47. **DEVERIA** tentar antes alternativas menos invasivas (ver Decisões) e tratar a impersonação como último recurso, com taxa de uso monitorada. Porque: uso frequente indica ferramenta de suporte faltando.
48. **DEVE** ter dono nomeado (equipe responsável) pela funcionalidade, com testes de segurança específicos (inclusive tentativa de escalada) a cada mudança. Porque: funcionalidade de alto risco sem dono apodrece.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O suporte precisa só entender o que o usuário vê | Visão somente leitura com dados sensíveis mascarados | Considerar alternativas sem sessão (abaixo) |
| O problema se resolve com dados do cliente (estado, configuração, histórico) | Tela de suporte no backoffice com consulta por sujeito, sem sessão | Visão somente leitura |
| É preciso reproduzir um erro de tela | Reproduzir com gravação sanitizada ou conta de teste com dados clonados e mascarados | Visão somente leitura com caso aprovado |
| É preciso executar uma operação específica pelo usuário | Operação delegada com lista de permissões, ou ação própria do backoffice com aprovação | Nunca liberar sessão completa por conveniência |
| É preciso corrigir dado | Seguir [27-correcao-manual-de-dados](./27-correcao-manual-de-dados.md), com registro e aprovação | Não corrigir dentro da sessão impersonada |
| O sujeito é conta empresarial ou dado sensível | Consentimento prévio do administrador do cliente por solicitação no produto | Aviso e registro visível ao titular |
| Sujeito tem privilégio maior ou igual ao do ator | Recusar; escalar a quem tenha privilégio | Seguir política normal |
| O modo altera estado | Aprovação de segundo operador e justificativa verificável | Aprovação só do gestor, se política permitir |
| Há pedido de acesso fora de horário ou região esperados | Elevar para aprovação adicional e alerta | Seguir fluxo normal |
| Ambiente regulado ou contrato proíbe acesso | Não impersonar; diagnóstico fora da conta (replicação mascarada, permissão temporária de leitura) | Seguir a política regulatória |
| Impersonação é usada com frequência para a mesma tarefa | Construir ferramenta de suporte específica e retirar o caso da impersonação | Manter com revisão |
| Mais de um serviço precisa respeitar o ator | Propagar ator no contexto padrão de identidade ([identidade-e-acesso](../identidade-e-acesso/)) | Não adotar impersonação até haver propagação |

> Nota (posição minoritária): parte dos autores defende que a impersonação nunca deve existir, e que o suporte receba apenas permissões temporárias e explícitas por recurso (acesso delegado a dados, nunca "ser o usuário"). A posição dominante em produto é admitir a impersonação como último recurso, em modo somente leitura por padrão, com todos os controles acima. As duas concordam em quatro pontos: manter a identidade do ator, minimizar escopo e duração, auditar tudo e preferir alternativas.

> Nota (posição minoritária): alguns produtos não pedem aprovação prévia para somente leitura e confiam apenas no papel do ator mais auditoria. Adote essa simplificação só para sujeitos de baixo risco e com sinalização ao titular.

## Checklist

**Ao planejar**

- [ ] Modos definidos (leitura, delegada, completa) e o padrão é leitura.
- [ ] Modelo de sessão tem ator imutável, sujeito, modo, escopo, expiração, caso.
- [ ] Hierarquia de quem pode impersonar quem, incluindo recusa de alvos com privilégio igual ou superior.
- [ ] Lista de ações bloqueadas permanentemente (credenciais, fatores, pagamento, exportação, permissões).
- [ ] Política de consentimento e de aviso ao titular por tipo de conta.
- [ ] Regras de aprovação por segundo operador (modo, sujeito, contexto).
- [ ] Duração máxima, inatividade, e caminho de revogação imediata.
- [ ] Desenho da indicação visual persistente.
- [ ] Propagação do ator entre serviços e para a auditoria de domínio.
- [ ] Alternativas avaliadas e documentadas antes de construir.
- [ ] Equipe dona, revisão periódica de uso e testes de escalada definidos.

**Ao revisar**

- [ ] Nenhuma rota de escrita sem classificação explícita; teste que falha quando surge rota nova.
- [ ] Servidor valida modo e bloqueios; esconder botão não é controle.
- [ ] Todo registro de ação na sessão traz ator, sujeito, sessão de impersonação, resultado.
- [ ] Nenhum segredo, token ou identificador de sessão bruto em log.
- [ ] Sessão impersonada não consegue iniciar outra, criar chave, mudar permissão ou recuperação.
- [ ] Expiração e revogação testadas, inclusive limpeza de estado no cliente.
- [ ] Justificativas genéricas disparam alerta; há revisão efetiva.
- [ ] Efeitos colaterais ao usuário real (leitura, notificações, "último acesso") neutralizados.
- [ ] O titular ou o administrador do cliente consegue ver os acessos.
- [ ] Taxa de uso por operador e por caso monitorada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A sessão do operador carrega apenas o identificador do sujeito; relatório de auditoria mostra "usuário fez" | Campo de ator imutável propagado a serviços e a todos os registros |
| Suporte pede senha do cliente ou usa credencial compartilhada | Mecanismo de impersonação com identidade própria do operador |
| Botões de escrita escondidos na interface mas rotas aceitam POST em modo leitura | Bloqueio no servidor por classificação de rota, verificada na CI |
| Operador impersonado consegue alterar e-mail, senha ou fator | Lista permanente de bloqueios de credencial e recuperação |
| Administrador de nível baixo entra como administrador de nível alto | Hierarquia: ator só impersona alvo de privilégio inferior |
| Sessão de impersonação dura horas e se renova sozinha | Expiração absoluta curta, sem renovação silenciosa |
| Justificativa em texto livre ("ver conta") aceita sem caso | Caso verificável obrigatório, alerta para genérico |
| Sem aviso ou registro ao titular | Registro visível ao titular, consentimento do administrador em contas empresariais |
| Log de depuração da impersonação contém tokens e dados do sujeito | Mascarar, hash salgado do identificador de sessão |
| Impersonação usada em todo chamado | Ferramentas de suporte específicas; impersonar só em último recurso |
| Uma claim nova de ator "embrulhada" em biblioteca compartilhada que todo serviço aceita | Aceitar o modo de impersonação só em serviços com classificação de rotas e lista de bloqueios |
| Ferramentas internas de suporte sem controle porque "são internas" | Mesma exigência de autenticação, autorização e auditoria das telas do produto |
| Corrigir dados em produção dentro da sessão impersonada | Fluxo próprio de correção manual com registro e aprovação |
| Faixa de aviso pode ser fechada ou ocultada por zoom ou outro ator | Indicador persistente renderizado pelo cliente e reforçado por resposta do servidor |

## Exemplo agnóstico

Esquema neutro de sessão e de evento.

```text
-- Sessão de impersonação
sessao_impersonacao {
  id                 -- identificador opaco da sessão (nunca em log bruto)
  ator_id            -- operador autenticado, imutável
  sujeito_id         -- usuário cuja visão é usada
  organizacao_id     -- limite de escopo
  modo               -- somente_leitura | delegada | completa
  operacoes_liberadas-- lista explícita, vazia em somente_leitura
  caso_id            -- chamado/incidente verificado
  motivo             -- texto curto
  aprovador_id       -- nulo se política dispensar
  inicio, expira_em, ultima_atividade
  estado             -- ativa | encerrada | revogada | expirada
  motivo_fim
}

-- Decisão em cada requisição
funcao autorizar(requisicao, sessao):
  se sessao.estado != ativa ou agora > sessao.expira_em:
      negar("sessão encerrada")
  se agora - sessao.ultima_atividade > INATIVIDADE_MAX e sessao.modo != somente_leitura:
      encerrar(sessao, "inatividade"); negar()
  classe = classificar_rota(requisicao.rota)     -- obrigatória; falta = erro de build
  se classe em BLOQUEADAS_SEMPRE:                -- credenciais, fatores, pagamento,
      registrar(requisicao, sessao, "recusado_bloqueio")   -- exportação, permissões,
      negar("bloqueada em impersonação")                    -- nova impersonação
  se classe.muda_estado e sessao.modo == somente_leitura:
      registrar(requisicao, sessao, "recusado_leitura"); negar()
  se classe.muda_estado e sessao.modo == delegada
        e requisicao.operacao nao em sessao.operacoes_liberadas:
      registrar(requisicao, sessao, "recusado_nao_liberada"); negar()
  direitos = interseção(teto(sessao), direitos(sessao.sujeito_id))   -- teto: modo, organização e operações da sessão
  se requisicao.operacao nao em direitos:
      registrar(requisicao, sessao, "recusado_sem_direito"); negar()
  sessao.ultima_atividade = agora
  registrar(requisicao, sessao, "permitido")
  permitir com contexto {principal: sujeito_id, ator: ator_id, sessao: sessao.id}

-- Registro de cada ação
evento_auditoria {
  quando, tipo, objeto, resultado,
  ator_id, sujeito_id, sessao_impersonacao_id,
  caso_id, origem,                -- rede/dispositivo
  correlacao                      -- hash salgado do identificador da sessão
}

-- Início
funcao iniciar(ator, sujeito, modo, caso, motivo):
  exigir permissao(ator, "impersonar", modo) e autenticação recente forte
  exigir nivel(ator) > nivel(sujeito) e sujeito != ator e sujeito nao é operador
  exigir caso verificado e motivo nao genérico
  se modo != somente_leitura ou risco(sujeito) alto:
      exigir aprovação de segundo operador
  se conta empresarial e política exige:
      exigir consentimento do administrador do cliente
  criar sessao nova (expira_em = agora + DURACAO_MAX), registrar início,
  notificar/registrar para o titular conforme política
```

## Referências

**Livros**

- Heather Adkins et al., *Building Secure and Reliable Systems*, cap. 5 "Design for Least Privilege" — https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html — embasa: acesso temporário, justificativa estruturada, autorização de múltiplas partes, auditoria granular, proxy de acesso, acesso de suporte a dados do cliente bloqueado por padrão.
- Heather Adkins et al., *Building Secure and Reliable Systems* (página do livro) — https://sre.google/books/building-secure-reliable-systems/ — embasa: confirmação do título e do escopo da obra.

**Artigos/papers**

- M. Jones et al., RFC 8693, *OAuth 2.0 Token Exchange*, seções 1.1, 4.1, 4.4 e 5 — https://datatracker.ietf.org/doc/html/rfc8693 — embasa: distinção entre impersonação e delegação, claim de ator (`act`), `may_act`, regra de decidir só pelo ator corrente, limitação por escopo e tempo curto.

**Blogs**

- Authress, "The risks of user impersonation" — https://dev.to/authress/the-risks-of-user-impersonation-58nf — embasa: riscos (substituição de identidade, hierarquia, dados sensíveis, logs que vazam, ferramentas internas fracas), preferência por somente leitura, alternativas, consentimento do administrador do cliente.
- Pigment Engineering, "Safe user impersonation" — https://engineering.pigment.com/2026/04/08/safe-user-impersonation/ — embasa: interseção de direitos, expiração curta, indicador de tela, bloqueio de escrita no servidor com classificação obrigatória de rotas, sessão aninhada sempre somente leitura (este tópico é mais restrito e não permite aninhar), ator em claim separada.
- WorkOS, documentação de impersonação — https://workos.com/docs/authkit/impersonation.md — embasa: expiração de sessão, motivo obrigatório registrado no evento de criação, recurso desligado por padrão, campo de impersonador no evento.

**Sites/guias de referência**

- OWASP, *Session Management Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — embasa: interfaces de administração de sessão como risco, novo identificador de sessão ao mudar privilégio, término no servidor, reautenticação em ações sensíveis, hash salgado do identificador nos logs.
- OWASP, *Logging Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — embasa: atributos quem/o quê/quando/onde, registro de ações administrativas e acessos privilegiados, o que nunca registrar, dificuldade de não repúdio.
