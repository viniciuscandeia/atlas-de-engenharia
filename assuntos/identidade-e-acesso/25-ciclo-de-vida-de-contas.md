---
assunto: identidade-e-acesso
topico: ciclo-de-vida-de-contas
resumo: "Estados, transições e efeitos de uma conta do cadastro ao encerramento: máquina de estados explícita, o que revogar em cada transição, carência, contas inativas, reuso de identificadores e eventos de ciclo de vida."
quando_ler: "ao projetar cadastro, suspensão, desativação, encerramento ou expiração de contas, ou ao decidir se um e-mail ou nome de usuário pode ser reutilizado"
relacionados: [identidade-e-acesso/02-modelagem-de-contas-e-identidades, identidade-e-acesso/05-recuperacao-de-conta-e-verificacao-de-contato, identidade-e-acesso/09-sessoes, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina, identidade-e-acesso/26-provisionamento-e-desprovisionamento, identidade-e-acesso/27-acesso-privilegiado-e-governanca-de-acessos]
---
# Ciclo de vida de contas

## Conceitos

**Conta** é o registro que representa um sujeito perante o sistema e ao qual credenciais, sessões, papéis e dados se associam (modelagem em [02](./02-modelagem-de-contas-e-identidades.md)). **Ciclo de vida** é o conjunto de estados que a conta atravessa e das transições permitidas entre eles. Todo comportamento de acesso ("pode entrar?", "o token ainda vale?", "o e-mail está livre?") deve derivar do estado, não de flags soltas.

**Máquina de estados explícita.** O estado da conta é um campo único, de enumeração fechada, alterado apenas por uma função de transição que valida origem, destino, ator e motivo. Flags booleanas independentes (`ativo`, `bloqueado`, `excluido`) geram combinações impossíveis e divergência entre serviços. A técnica de modelagem em si está em [design-de-codigo](../design-de-codigo/).

Estados de referência (nomes ilustrativos; adapte ao domínio, mas mantenha a separação semântica):

| Estado | Significado | Pode autenticar? | Dados e identificadores |
|---|---|---|---|
| `pendente` (não verificada) | Criada, contato ainda não provado | Não, ou só com limites estritos | Identificador reservado por tempo limitado |
| `ativa` | Operação normal | Sim | Mantidos |
| `suspensa` | Retida por decisão do operador (risco, fraude, pedido do titular, inadimplência de política) | Não | Mantidos; identificador reservado |
| `bloqueada` | Retida por controle automático (força bruta, comprometimento suspeito) | Não, até reverificação | Mantidos; identificador reservado |
| `desativada` | Pausa reversível pedida pelo titular ou aplicada por inatividade | Não, exceto o fluxo de reativação | Mantidos, ocultos |
| `em_encerramento` | Encerramento agendado, em período de carência | Não, exceto o fluxo de cancelamento | Mantidos até o fim da carência |
| `encerrada` | Fim definitivo; sem retorno | Não | Registro mínimo (tombstone); dados pessoais tratados conforme [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/) |

Distinções que importam: **suspensão** e **bloqueio** são retenções impostas por terceiros (a primeira por decisão humana ou de política, o segundo por controle automático) e saem por decisão do operador ou por reverificação. **Desativação** é decisão do titular e sai por ato do titular. **Encerramento** tem carência cancelável e depois ponto sem retorno. Misturar os três faz o suporte reativar conta que o operador suspendeu por fraude.

**Origens de criação.** Autosserviço (o próprio sujeito cadastra, conta nasce `pendente`), convite (um terceiro autorizado cria o convite, o convidado o aceita e ativa) e administrador (conta criada por quem tem poder sobre ela, o sujeito ainda não provou controle das credenciais). Cada origem muda o nível de confiança inicial e o que a conta pode fazer antes da ativação. Provisionamento automatizado a partir de diretório externo está em [26](./26-provisionamento-e-desprovisionamento.md).

**Por que existe.** Contas esquecidas, mal encerradas ou reativadas sem controle são vetor de ataque: contas abandonadas tendem a ter senhas antigas ou reutilizadas e menos segundo fator, e um identificador liberado cedo demais permite que terceiro herde a identidade percebida do titular anterior.

## Regras

1. **DEVE** modelar o estado como enumeração única com tabela de transições permitidas, aplicada em um único ponto do código. Porque: estados derivados de flags permitem combinações inválidas e cada serviço interpreta de um jeito.
2. **DEVE** registrar em cada transição: estado anterior, novo estado, ator (titular, operador, sistema), motivo codificado e instante, em trilha append-only. Porque: sem isso não se reconstrói por que uma conta está bloqueada nem se prova conformidade.
3. **DEVE** checar o estado da conta em toda autenticação **e** em toda validação de sessão ou token, não só no login. Porque: uma verificação apenas no login deixa sessões e tokens emitidos antes da transição operando até expirar.
4. **DEVE** revogar, no momento de qualquer transição para um estado sem acesso (`suspensa`, `bloqueada`, `desativada`, `em_encerramento`, `encerrada`), as sessões ativas e os tokens de renovação, e invalidar credenciais pendentes (links de recuperação, convites, códigos). Mecânica em [09](./09-sessoes.md) e [11](./11-renovacao-e-revogacao-de-credenciais.md). Porque: o estado novo só vale se nada emitido antes dele sobreviver.
5. **DEVE** tratar tokens de acesso autocontidos (verificados sem consulta ao servidor) como risco residual até o fim da validade: usar vida curta e, para suspensão por segurança, lista de revogação ou consulta de estado em operações sensíveis. Porque: a revogação de sessão não alcança um token que o recurso valida sozinho.
6. **DEVE** definir por transição o destino de chaves de API, credenciais de integração e consentimentos delegados da conta ([24](./24-chaves-de-api-e-credenciais-de-maquina.md), [13](./13-autorizacao-delegada.md)): suspender o titular suspende o que ele criou, ou transfere a propriedade a outra conta antes. Porque: credenciais de máquina órfãs continuam funcionando depois que o dono some.
7. **DEVE** dar a toda conta `pendente` limite de tempo e de capacidades: sem acesso a dados de terceiros, sem ações irreversíveis, sem emissão de credenciais de longa duração, expiração automática se a verificação não ocorrer. Porque: conta não verificada é a de menor confiança e a mais usada para abuso em massa e para squatting de identificadores.
8. **DEVE** ativar a conta só após prova de controle do contato primário (fluxo em [05](./05-recuperacao-de-conta-e-verificacao-de-contato.md)) quando o contato for identificador de login ou canal de recuperação. Porque: identificador não verificado permite cadastrar o e-mail de outra pessoa e bloquear ou pré-sequestrar a conta dela.
9. **DEVE** usar identificador interno imutável, aleatório e nunca reutilizado como chave de todas as referências; e-mail e nome de usuário são atributos de login, mutáveis. Porque: referências por e-mail transferem dados e permissões a quem herdar o endereço.
10. **DEVE** normalizar o identificador de login (caixa, espaços, equivalências Unicode) antes de comparar e aplicar unicidade sobre a forma normalizada. Porque: `Ana@x` e `ana@x` criam contas duplicadas e brechas de impersonação.
11. **DEVE** responder de forma indistinguível (mensagem, código e tempo) a login, cadastro e recuperação para contas inexistentes, bloqueadas, suspensas e desativadas, quando a divulgação do estado ajudar o atacante. Detalhes ao titular legítimo vão por canal verificado. Porque: respostas distintas permitem enumerar contas e estados.
12. **DEVE** impor carência cancelável ao encerramento iniciado pelo titular (ordem de 14 a 30 dias é prática comum), com e-mail de aviso ao iniciar, lembrete antes do fim e confirmação ao concluir, e exigir reautenticação recente para iniciar e para cancelar ([08](./08-autenticacao-adaptativa-e-reautenticacao.md)). Porque: encerramento por sessão sequestrada ou por engano não pode ser irreversível na hora.
13. **DEVE** tornar o ponto de não retorno explícito, automático e auditável: ao fim da carência o job de finalização transita para `encerrada`, remove ou anonimiza o que a política de dados determina e emite o evento. Porque: encerramento "meio feito" deixa dado pessoal retido sem base e conta semiativa.
14. **DEVE** exigir reautenticação, e preferencialmente segundo fator, para reativar conta `desativada` ou cancelar encerramento, sem restaurar sessões antigas. Porque: quem reativa precisa provar que é o titular, e sessões antigas podem estar comprometidas.
15. **DEVE** definir quem pode executar cada transição (titular, suporte, administrador do cliente, sistema) e exigir dupla aprovação ou justificativa registrada para reativar conta suspensa por segurança e para encerrar conta de terceiros ([27](./27-acesso-privilegiado-e-governanca-de-acessos.md)). Porque: transição administrativa é ferramenta de engenharia social e de abuso interno.
16. **DEVE** emitir evento de domínio por transição, de forma atômica com a mudança de estado (outbox), com identificador da conta, estados, motivo e versão; consumidores devem ser idempotentes. Porque: serviços dependentes (cobrança, e-mail, busca, integrações) precisam reagir e não podem divergir do estado de origem. Padrões em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/) e [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/).
17. **DEVE** definir política para contas inativas: critério de inatividade por atividade autêntica, avisos em mais de um canal, prazo, e ação (desativar, depois encerrar). Porque: conta abandonada acumula risco sem dono que o perceba.
18. **DEVERIA** reservar o identificador de login durante `suspensa`, `bloqueada`, `desativada` e `em_encerramento`, e liberar só após `encerrada` mais quarentena. Porque: liberar durante a carência impede a reativação e abre herança de identidade.
19. **DEVERIA** quando houver reuso de identificador após encerramento, impor quarentena longa (meses), nunca herdar dados, papéis, convites pendentes, listas de contatos, e tratar o novo titular como conta inédita, inclusive notificando integrações que referenciavam o identificador. Porque: o novo dono do e-mail recebe, por inércia de terceiros, confiança que não conquistou.
20. **DEVERIA** impedir por padrão o reuso de nome de usuário público (handle) e de e-mail de contas encerradas por violação ou fraude. Porque: reuso reabre a identidade usada para o abuso e burla bloqueios.
21. **DEVERIA** guardar, após o encerramento, um tombstone mínimo (identificador interno, hash salgado do identificador de login para detectar reuso e burla de bloqueio, data, motivo categorizado) pelo prazo que a política de dados permitir. Porque: sem isso não se detecta reincidência nem se responde a disputas; o que reter e por quanto tempo é decisão de [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/).
22. **DEVERIA** tratar contas duplicadas por prevenção (normalização, unicidade, resolução na entrada) e por fluxo de fusão explícito, com prova de controle de ambas, escolha de conta sobrevivente, migração de credenciais e dados, revogação do que se funde e registro do vínculo. Porque: fusão ad hoc por suporte é fonte clássica de tomada de conta.
23. **DEVERIA** definir política escrita para contas de menores (idade mínima, consentimento de responsável verificável, limites de recurso e de dados, transição ao completar a maioridade) e para titulares falecidos ou incapacitados (contato herdeiro designado previamente ou rito de prova documental, com escopo limitado e auditoria). Porque: ambos têm obrigações legais e risco de abuso, e improviso de suporte gera vazamento.
24. **DEVERIA** notificar o titular, em pelo menos dois endereços independentes quando existirem, a cada transição que ele não iniciou. Porque: é o principal mecanismo de detecção de abuso pelo próprio titular.
25. **EVITAR** "exclusão" física imediata como primeira operação. Porque: perde-se a reversão, a trilha e o vínculo de referências; use encerramento em dois tempos.
26. **EVITAR** reativar conta por simples login bem-sucedido sem aviso e sem reverificação. Porque: um atacante com a senha vazada desfaz o encerramento que o titular pediu.
27. **EVITAR** reuso de identificador interno e de chave primária da conta. Porque: registros externos, logs e backups continuam apontando para o sujeito antigo.
28. **EVITAR** expiração de conta inativa que apaga dados sem aviso, sem prazo de contestação e sem exceção para contas com obrigação ativa (saldo, contrato, retenção legal). Porque: gera perda irreversível e litígio.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O titular pede para sair, com possibilidade de voltar | `desativada`: dados mantidos e ocultos, reativação com reautenticação | Se não há volta prevista, `em_encerramento` com carência |
| O titular pede encerramento | `em_encerramento` com carência de 14 a 30 dias, revogação imediata de sessões | Obrigação legal de efeito imediato: encurte a carência, mas mantenha confirmação por canal verificado |
| O operador suspeita de fraude ou abuso | `suspensa`, revoga tudo, identificador reservado, notificação conforme política | Se o risco é só excesso de tentativas, `bloqueada` com saída automática por reverificação |
| Falhas de login acima do limite | `bloqueada` temporária por conta com recuperação preservada (limitar abuso como negação de serviço, ver [04](./04-protecao-dos-fluxos-de-autenticacao.md)) | Atraso progressivo e desafio, sem bloqueio permanente de login |
| Credencial comprometida, mas conta legítima | Invalidar a credencial, forçar nova, manter conta `ativa` ou `suspensa` até reverificação | Conta sob controle do atacante: `suspensa`, recuperação com prova forte |
| Cadastro por autosserviço | `pendente` até provar contato; limites e expiração curta | Cadastro de baixo risco sem contato obrigatório: capacidades mínimas e sem identificador de recuperação |
| Cadastro por convite | Convite de uso único, com expiração e vínculo ao contato; conta ativa só ao aceitar e verificar | Convite aberto por link só com limite de uso, domínio e aprovação |
| Cadastro por administrador | Conta `pendente` com credencial de primeiro uso expirável e troca obrigatória | Federada: ativar no primeiro login do provedor confiável ([14](./14-autenticacao-federada-e-logon-unico.md)) |
| Identificador de encerrada será reutilizado | Quarentena longa, nada herdado, novo sujeito = conta nova | Sistemas sem necessidade de reuso: nunca liberar (padrão recomendado) |
| Conta inativa e sem obrigação ativa | Aviso escalonado, desativar, depois encerrar | Conta com saldo, contrato ou dado sob retenção: manter, reduzir privilégios e cobrar reautenticação no retorno |
| Conta com credenciais de máquina | Suspender junto ou transferir propriedade antes | Credencial de longa duração sem dono: revogar |
| Titular falecido | Rito documentado: contato herdeiro prévio ou prova documental, escopo restrito, conta `encerrada` ou memorial | Sem rito: não conceder acesso a terceiros, só encerrar a pedido comprovado |
| Menor de idade | Política de idade e responsável verificável; limites de recursos | Fora do público-alvo: bloquear cadastro na entrada e não coletar mais dados que o necessário |

> Nota (posição minoritária): alguns sistemas liberam e-mails e nomes de usuário logo após a exclusão, para evitar que o espaço de nomes se esgote e por simplicidade. A posição dominante em segurança é reservar e, se houver reuso, impor quarentena e herança zero. Quando o identificador de login é um e-mail do próprio titular (controlado por provedor de e-mail terceiro), o reuso é risco de terceiro: o provedor de e-mail pode reciclar o endereço, por isso o sistema deve tratar o e-mail como contato revalidável, não como prova perpétua de identidade.

> Nota (posição minoritária): parte dos autores recomenda carência curta (cerca de 10 dias) por causa de prazos legais de atendimento ao pedido de exclusão; prática comum de grandes plataformas usa 14 a 30 dias. Valide o prazo com o jurídico antes de fixar; a retenção em si pertence a [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/).

## Checklist

**Ao planejar**

- [ ] Há enumeração de estados com semântica distinta para suspensão, bloqueio, desativação e encerramento
- [ ] Existe tabela de transições (origem, destino, ator, pré-condições, efeitos) e um único ponto de aplicação
- [ ] Para cada transição está definido o que revogar: sessões, renovação, tokens, chaves, convites, links, consentimentos
- [ ] Está definido o que acontece com credenciais de máquina e recursos criados pela conta
- [ ] Cadastro por autosserviço, convite e administrador têm nível de confiança e limites próprios para `pendente`
- [ ] Há prazo de expiração para `pendente` e para convites
- [ ] Carência de encerramento tem prazo, avisos e cancelamento com reautenticação
- [ ] Política de reuso de identificadores decidida (padrão: não reutilizar) e tombstone definido
- [ ] Política de inatividade definida: critério de atividade, avisos, prazos, exceções
- [ ] Políticas para menores, falecidos, duplicadas e fusão de contas escritas
- [ ] Eventos de ciclo de vida definidos, com esquema versionado e entrega atômica

**Ao revisar**

- [ ] Nenhum caminho altera o estado sem passar pela função de transição
- [ ] Toda validação de sessão e de token consulta ou respeita o estado da conta
- [ ] Teste: suspender conta revoga sessão aberta e renovação em segundos, e token de acesso expira dentro da vida curta definida
- [ ] Respostas de login e recuperação não distinguem inexistente, suspensa e desativada
- [ ] Reativação exige reautenticação e não restaura sessões antigas
- [ ] Unicidade é aplicada sobre forma normalizada do identificador
- [ ] Job de finalização é idempotente, auditável e tem alarme de falha
- [ ] Reuso de identificador, se existir, não herda dados, papéis nem convites
- [ ] Notificações de transição chegam por canal verificado, incluindo aviso de inatividade
- [ ] Consumidores dos eventos toleram duplicata e reordenação

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Colunas `is_active`, `is_blocked`, `is_deleted` independentes | Estado único com transições validadas |
| Conta "excluída" ainda loga ou ainda tem token válido por horas | Checar estado em todo uso e revogar na transição |
| Suporte reativa conta suspensa por fraude a pedido do próprio suspeito | Reativação por motivo exige reverificação e aprovação separada |
| Cadastro com e-mail de terceiro dá acesso a funções antes da verificação | `pendente` com capacidades mínimas e expiração |
| Novo usuário com e-mail antigo herda permissões ou convites do dono anterior | Identificador interno imutável, quarentena, herança zero |
| Chaves de API da conta encerrada continuam válidas | Vincular credencial de máquina à conta e revogar junto |
| Encerramento imediato por um clique, sem aviso nem desfazer | Carência com avisos e cancelamento |
| Login bem-sucedido durante a carência reativa a conta em silêncio | Cancelamento explícito, com reautenticação e aviso |
| `Ana@x` e `ana@x` coexistem | Normalização e unicidade na forma canônica |
| Mensagem diferente para "conta bloqueada" e "senha errada" | Resposta genérica, detalhes por canal verificado |
| Contas sem uso há anos, com senha antiga e sem segundo fator | Política de inatividade com aviso, desativação e encerramento |
| Eventos de ciclo de vida emitidos após o commit por chamada direta, às vezes perdidos | Outbox atômico, consumidores idempotentes |
| Fusão de contas feita por suporte copiando dados na mão | Fluxo de fusão com prova de controle das duas contas e trilha |
| Conta de menor tratada como adulta por falta de política | Política de idade, responsável verificável e limites |

## Exemplo agnóstico

Tabela de transições (esquema neutro) e função única de transição:

```
-- estados: pendente, ativa, suspensa, bloqueada, desativada, em_encerramento, encerrada
-- transicao(origem, destino, atores_permitidos, exige_reautenticacao, revoga_acesso)
-- a chave inclui o ator: a mesma origem e destino podem ter exigências diferentes por ator
pendente        -> ativa            [sistema (contato verificado), titular]        nao  nao
pendente        -> encerrada        [sistema (expiracao)]                          nao  sim
ativa           -> suspensa         [operador]                                     nao  sim
ativa           -> bloqueada        [sistema]                                      nao  sim
ativa           -> desativada       [titular]                                      sim  sim
ativa           -> desativada       [sistema (inatividade)]                        nao  sim
ativa           -> em_encerramento  [titular, operador]                            sim  sim
suspensa        -> ativa            [operador (aprovador distinto do suspensor)]   sim  nao
bloqueada       -> ativa            [titular (reverificacao), operador]            sim  nao
suspensa        -> em_encerramento  [operador, titular (canal verificado)]         sim  sim
bloqueada       -> em_encerramento  [titular (reverificacao)]                      sim  sim
suspensa        -> encerrada        [operador (dupla aprovacao)]                   sim  sim
bloqueada       -> encerrada        [operador (dupla aprovacao)]                   sim  sim
desativada      -> ativa            [titular]                                      sim  nao
desativada      -> em_encerramento  [titular, sistema (inatividade)]               nao  sim
em_encerramento -> ativa            [titular (cancelar na carencia, veio de ativa ou desativada)]  sim  nao
em_encerramento -> suspensa         [titular (cancelar na carencia, veio de suspensa ou bloqueada)] sim sim   -- encerrar e cancelar nao contorna a retencao
em_encerramento -> encerrada        [sistema (fim da carencia)]                    nao  sim
-- qualquer outra combinacao: rejeitar

funcao transitar(conta_id, destino, ator, motivo, condicao = nenhuma):
  abrir transacao
    conta = ler_para_atualizar(conta_id)
    origem = conta.estado
    regra = tabela[(origem, destino, tipo(ator))]
    se regra nao existe ou qualificacao entre parenteses nao comprovada: rejeitar
    se condicao existe e nao condicao(conta): rejeitar     -- reconferida com a linha travada
    se regra.exige_reautenticacao e nao reautenticacao_recente(ator): rejeitar
    conta.estado = destino
    conta.versao += 1
    inserir historico(conta_id, origem, destino, ator, motivo, agora)
    se regra.revoga_acesso:
      conta.acesso_revogado_em = agora                     -- corte dos tokens autocontidos, ver validar_acesso
      revogar_sessoes(conta_id)
      revogar_tokens_de_renovacao(conta_id)
      invalidar_links_e_codigos_pendentes(conta_id)
      aplicar_politica_de_credenciais_de_maquina(conta_id, destino)
    se destino == em_encerramento:
      conta.finaliza_em = agora + carencia
    se destino == encerrada:
      gravar_tombstone(conta.id_interno, hash_salgado(conta.login_normalizado), motivo, agora)
      liberar_dados_conforme_politica_de_dados(conta_id)
      conta.login_normalizado = nulo
      reservar_identificador_ate(agora + quarentena)
    inserir evento_outbox("conta.estado_alterado", conta_id, origem, destino, motivo, conta.versao)
  fechar transacao

-- verificacao em todo uso (nao so no login)
funcao validar_acesso(sessao_ou_token):
  conta = ler(sessao_ou_token.conta_id)
  se conta.estado != ativa: negar
  se sessao_ou_token.emitido_em <= conta.acesso_revogado_em: negar

-- inatividade
job inatividade_diario():
  para conta ativa com ultima_atividade_autentica < agora - limite_aviso
        e (aviso_enviado_em nulo ou aviso_enviado_em <= ultima_atividade_autentica):   -- um aviso por periodo parado
    enviar_aviso(conta, canais_verificados)                -- repeticao inofensiva se cair antes da linha seguinte
    conta.aviso_enviado_em = agora
  para conta ativa com aviso_enviado_em < agora - prazo_contestacao e sem obrigacao_ativa:
    transitar(conta, desativada, sistema, "inatividade",
              condicao = c -> c.ultima_atividade_autentica < c.aviso_enviado_em e sem obrigacao_ativa)
    -- quem voltou depois do aviso nao e desativado, mesmo que entre durante o job
```

## Referências

**Livros**

- Phillip J. Windley, *Learning Digital Identity*, cap. 6 "The Digital Relationship Lifecycle" (descoberta, co-criação, propagação, uso, atualização e término da relação; planejamento do ciclo de vida) — https://oreilly.com/library/view/learning-digital-identity/9781098117689 (não aberto: citado por conhecimento consolidado; a estrutura do capítulo foi confirmada pelo resultado de busca e a regra de término e desprovisionamento por NIST SP 800-63B e pela documentação de restauração de usuários) — embasa: modelo de ciclo de vida como relação com início, uso e término, e a necessidade de planejá-lo.
- Yvonne Wilson, Abhishek Hingnikar, *Solving Identity Management in Modern Applications* (não aberto: citado por conhecimento consolidado; capítulos sobre ciclo de vida da identidade e provisionamento) — embasa: tratamento de contas no ciclo de provisionamento, e desprovisionamento como parte do projeto.

**Artigos/papers**

- NIST SP 800-63B, *Digital Identity Guidelines: Authentication and Authenticator Management* (Rev. 4), seções de invalidação de autenticadores, recuperação de conta, notificação de eventos e encerramento de sessão — https://pages.nist.gov/800-63-4/sp800-63b.html — embasa: invalidar autenticadores prontamente ao fim da elegibilidade, morte ou fraude; suspensão temporária de autenticador comprometido com reativação por autenticação válida; notificação de cada evento de vinculação e recuperação; fim de sessão por limite global e de inatividade; preferir invalidar indevidamente a deixar de invalidar um autenticador comprometido.
- NIST SP 800-63A, *Digital Identity Guidelines: Enrollment and Identity Proofing* (Rev. 4), seções de inscrição, unicidade, menores, retenção e ciclo de vida da conta — https://pages.nist.gov/800-63-4/sp800-63a.html — embasa: código de continuação para inscrição em várias sessões (aleatório, hash, uso único, com expiração), notificação de inscrição, verificação de unicidade (duplicadas), política escrita para menores e referências de requerente, política de acesso ou remoção de conta após morte ou incapacidade, e condições documentadas de reverificação (recuperação, abandono).

**Blogs**

- Google, "Updating our inactive account policies" — https://blog.google/technology/safety-security/updating-our-inactive-account-policies — embasa: política de inatividade de 2 anos, avisos repetidos em e-mail da conta e e-mail de recuperação, definição de atividade (inclui login federado em terceiros), isenção de contas gerenciadas por organização e a justificativa de segurança (contas abandonadas com senhas antigas e raramente com verificação em duas etapas).
- Malwarebytes Labs, "Zombie email rises from grave after 8 years of radio silence" — https://www.malwarebytes.com/blog/news/2019/03/zombie-email-rises-from-grave-after-8-years-of-radio-silence — embasa: conta de e-mail encerrada pelo cliente mantida ativa por anos e usada em abuso; contas dormentes são alvo; necessidade de encerramento efetivo e de política de fechamento.

**Sites/guias de referência**

- OWASP, *Authentication Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — embasa: identificador de usuário aleatório e não sequencial, respostas genéricas e de tempo consistente para login, recuperação e cadastro (anti-enumeração), bloqueio por conta com limites e sem virar negação de serviço, troca de e-mail em duas etapas com notificação, invalidação de sessão após reautenticação.
- Microsoft, "Restore or permanently remove recently deleted user" (documentação do Microsoft Entra) — https://learn.microsoft.com/en-ca/entra/fundamentals/users-restore — embasa: exemplo de exclusão em dois tempos (30 dias em estado suspenso com tudo preservado, depois exclusão permanente automática e irreversível, com opção de exclusão permanente antecipada) e a observação de que o sistema de origem de um usuário sincronizado pode restaurá-lo.
