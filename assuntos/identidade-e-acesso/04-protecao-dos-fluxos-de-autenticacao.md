---
assunto: identidade-e-acesso
topico: protecao-dos-fluxos-de-autenticacao
resumo: "Defesa dos pontos de entrada de autenticação (login, cadastro, recuperação) contra preenchimento de credenciais, força bruta, pulverização de senhas e enumeração de contas, sem abrir caminho para negação de serviço contra o próprio usuário."
quando_ler: "ao projetar ou revisar telas e endpoints de login, cadastro, recuperação de senha, mensagens de erro, limites de tentativas e avisos de segurança ao titular da conta"
relacionados: [identidade-e-acesso/03-autenticacao-por-senha, identidade-e-acesso/05-recuperacao-de-conta-e-verificacao-de-contato, identidade-e-acesso/06-autenticacao-multifator, identidade-e-acesso/07-passkeys-e-autenticacao-sem-senha, identidade-e-acesso/08-autenticacao-adaptativa-e-reautenticacao, identidade-e-acesso/09-sessoes]
---
# Proteção dos fluxos de autenticação contra abuso

## Conceitos

**Superfície.** Todo ponto que aceita um segredo ou revela se uma conta existe é alvo de automação: login, cadastro, início de recuperação, confirmação de código, endpoints de API usados pelo aplicativo móvel, login de integradores. O atacante usa a mesma superfície que o usuário, então a defesa separa tráfego legítimo de abusivo por volume, origem, dispositivo e padrão, nunca por "quem é" a pessoa.

**Quatro ataques distintos, quatro formatos de tráfego.**

| Ataque | O que o atacante tem | Formato do tráfego | Onde o controle por conta falha |
|---|---|---|---|
| Força bruta | Um alvo, muitas senhas | Muitas falhas na mesma conta | Não falha: o contador por conta o vê |
| Pulverização de senhas | Poucas senhas comuns, muitas contas | 1 a 3 falhas por conta, volume alto no total | Falha: nenhuma conta atinge o limite |
| Preenchimento de credenciais | Pares usuário e senha vazados de outro serviço | Uma tentativa por conta, taxa de acerto muito acima do acaso | Falha: cada conta vê 1 tentativa |
| Enumeração de contas | Lista de e-mails, telefones ou nomes de usuário | Sondagem de existência, sem senha válida | Não é adivinhação: é coleta de alvos para os outros três |

O preenchimento de credenciais existe porque usuários reutilizam senhas e porque listas vazadas circulam em larga escala. A análise de credenciais expostas em estudo longitudinal sobre roubo de credenciais mostrou que uma fração relevante das senhas vazadas em outros serviços coincide com a senha atual da conta (de 7% a 25% no caso estudado, conforme o vetor de roubo), e medições de tráfego indicam que a esmagadora maioria das tentativas com senhas vazadas vem de automação. Consequência de projeto: a senha correta, sozinha, não prova a identidade; a defesa precisa agir sobre o contexto da tentativa e sobre fatores adicionais.

**Dois modelos de limitação que se complementam.**

- *Por conta* (chave: identificador da conta ou do identificador digitado): freia força bruta e impõe o teto de tentativas por autenticador. Não vê pulverização nem preenchimento.
- *Por origem e por dispositivo* (chaves: endereço de rede, faixa de rede, sistema autônomo, impressão digital de dispositivo ou de conexão, sessão anônima): vê varredura ampla. Pode ser contornada com rede distribuída de endereços residenciais, e atinge usuários legítimos atrás de tradução de endereços compartilhada.
Nenhum dos dois basta sozinho. O mecanismo de contagem em si (balde de fichas, janela deslizante) pertence ao assunto de escalabilidade e ao contrato da API: ver [escalabilidade-e-performance](../escalabilidade-e-performance/) e [apis-e-contratos](../apis-e-contratos/). Este tópico trata de **o que contar, por qual chave e que resposta dar**.

**Bloqueio versus atraso.** Bloqueio temporário de conta muda o estado da conta com base em ação de terceiro; qualquer um que conheça o identificador pode travar a vítima (negação de serviço contra o usuário). Atraso progressivo e desafios aplicados à *tentativa* (não à conta) reduzem a taxa de adivinhação sem tirar o titular do sistema. O ponto de equilíbrio dominante: tetos altos por autenticador, atraso e desafio como resposta primária, e travar apenas o *autenticador* sob ataque, nunca a conta inteira.

**Enumeração.** Qualquer diferença observável entre "conta existe" e "conta não existe" é um oráculo: texto da mensagem, código de status, tamanho da resposta, cabeçalhos, tempo de resposta, redirecionamento, comportamento do campo no cadastro, e-mail enviado ou não. O oráculo mais difícil de eliminar é o do cadastro, porque o usuário precisa ser avisado de que o e-mail já está em uso. A solução é mover a revelação para um canal que só o dono do contato lê (a caixa de entrada).

**Ordem de grandeza do atacante.** Quem enumera e adivinha em escala usa rotação de endereços; a limitação por origem tem vida útil curta e é um redutor de custo, não uma barreira. Fator adicional de autenticação, credenciais resistentes a phishing e verificação de senhas vazadas atacam a causa (a senha reaproveitada) e por isso valem mais do que qualquer filtro de tráfego.

## Regras

### Mensagens, respostas e enumeração

1. **DEVE** devolver resposta idêntica (texto, código de status, tamanho, cabeçalhos, redirecionamento) para "conta inexistente", "senha errada", "conta bloqueada" e "conta desativada" no login. Porque: qualquer diferença vira oráculo de existência de conta.
2. **DEVE** executar o mesmo caminho de código, com o mesmo custo de hash de senha, quando a conta não existe (verificar a senha contra um hash fictício de custo equivalente). Porque: saída antecipada gera diferença de tempo mensurável mesmo com mensagem idêntica.
3. **DEVE** responder à recuperação de senha com mensagem fixa do tipo "se o endereço estiver cadastrado, enviaremos instruções", e processar o envio de forma assíncrona (fila) para que o tempo de resposta não dependa da existência da conta. Porque: envio síncrono de mensagem só para contas reais revela quais existem.
4. **DEVE** tratar o cadastro com identificador já existente sem revelar a existência na resposta da tela: responder "enviamos um e-mail para continuar" e, para o titular existente, enviar mensagem dizendo que já há conta (com atalho para recuperação); para o novo, enviar o link de confirmação. Porque: a existência só é revelada a quem controla a caixa de entrada.
5. **DEVE** limitar por conta e por origem também a verificação de existência embutida em recursos auxiliares (campo "este nome de usuário está livre?", verificação de e-mail ao digitar, pré-validação de telefone). Porque: são enumeradores gratuitos e sem senha.
6. **DEVE** usar o mesmo comportamento de limitação (mesma resposta de "tente depois") para contas existentes e inexistentes. Porque: se só contas reais atingem o limite, o limite denuncia a conta.
7. **DEVERIA** evitar usar o e-mail como nome de usuário público quando o produto permitir identificador próprio ou gerado e imprevisível. Porque: listas vazadas são pares e-mail e senha; um identificador diferente invalida parte da lista.
8. **DEVERIA** separar mensagens detalhadas para quem prova controle do contato (código no e-mail) de mensagens genéricas na tela, orientando "falhou" com caminho para suporte. Porque: mensagens genéricas confundem usuário legítimo; o detalhe vai para o canal privado.
9. **EVITAR** perguntas de segurança como desafio adicional. Porque: respostas são adivinháveis ou públicas e funcionam como senha fraca extra.

### Limitação e bloqueio

10. **DEVE** contar falhas por *autenticador* e por *conta*, não somente por endereço de rede. Porque: atacante que roda endereços escapa de limite por origem.
11. **DEVE** impor um teto de falhas consecutivas por autenticador e, ao atingi-lo, desativar aquele autenticador exigindo religação por caminho seguro; o teto deve ser alto o bastante (ordem de dezenas, norma de referência aceita até 100) para que erros humanos não disparem o bloqueio. Porque: a norma de referência define esse teto como limite máximo e o teto alto reduz negação de serviço.
12. **DEVE** zerar o contador de falhas após autenticação bem-sucedida, sem elevar o nível de garantia da sessão por causa do reset. Porque: usuário legítimo que acerta não deve herdar penalidade.
13. **DEVE** aplicar limite próprio e mais rígido à verificação de segredos curtos (códigos de uso único, códigos enviados por canal externo, códigos de recuperação) e **NÃO DEVE** zerar a contagem quando um novo código é gerado. Porque: gerar código novo a cada rodada devolveria tentativas ilimitadas ao atacante.
14. **DEVERIA** preferir atraso progressivo curto (segundos, crescendo) e desafio sobre a tentativa a bloqueio de conta, com no máximo 2 ou 3 degraus antes de exigir verificação mais forte. Porque: o atraso freia automação sem bloquear o titular; escalonamento ilimitado vira bloqueio disfarçado. Aplique o atraso recusando a tentativa com o tempo de espera, não segurando a conexão aberta: conexões presas consomem o servidor e não freiam tentativas paralelas.
15. **DEVERIA** permitir que o titular legítimo saia do estado de limitação por um caminho que o atacante não controla (link enviado ao contato verificado, dispositivo já conhecido, fator forte). Porque: sem saída própria, o bloqueio externo vira negação de serviço.
16. **DEVERIA** dar peso diferente à falha conforme a origem: tentativa a partir de dispositivo ou rede já associados com sucesso à conta tem limite próprio e mais folgado que tentativa de origem nunca vista. O dispositivo é reconhecido por um segredo aleatório que o servidor emitiu após login bem-sucedido e guarda como hash, nunca por impressão declarada pelo cliente. Porque: impressão é copiável; o atacante raramente reproduz o histórico de dispositivos do titular; isso protege o titular mesmo sob bloqueio externo.
17. **EVITAR** bloqueio permanente ou que exija intervenção manual como resposta padrão a falhas. Porque: dá ao atacante uma arma de negação de serviço contra qualquer conta cujo identificador ele conheça.
18. **EVITAR** bloquear conta em resposta a atividade de recuperação de senha. Porque: o identificador é público para quem inicia a recuperação, então o bloqueio seria acionável por terceiros.
19. **DEVE** limitar, por conta e por destino, o número de mensagens que os fluxos de cadastro, recuperação e verificação podem disparar (e-mail, SMS, ligação, push). Porque: o fluxo vira canal de assédio e de custo (spam ao titular, fraude de tráfego de SMS) se não houver teto.

### Detecção de preenchimento de credenciais

20. **DEVE** medir e alertar sobre as taxas agregadas do endpoint de login: tentativas por minuto, proporção de falha, número de identificadores distintos por origem, número de origens distintas por identificador, proporção de identificadores inexistentes, proporção de senhas que coincidem com bases vazadas. Porque: pulverização e preenchimento só aparecem no agregado.
21. **DEVE** tratar como sinais de preenchimento: muitos identificadores distintos de uma mesma origem ou faixa, taxa de falha alta com identificadores existentes, ausência de histórico do dispositivo, cliente que não executa a lógica do aplicativo ou da página, desencontro entre o dispositivo declarado e a impressão da conexão, ordem alfabética ou sequencial de identificadores, tentativas únicas por conta espalhadas por muitos endereços, horário e rajadas regulares. Porque: tráfego legítimo tem poucos identificadores por origem, histórico de dispositivo e distribuição humana de tempo.
22. **DEVERIA** classificar origens (hospedagem em nuvem, rede de anonimização, residencial, móvel) e ajustar limites e desafios por classe. Porque: tráfego de usuário legítimo vindo de data center é raro, enquanto redes residenciais compartilhadas exigem folga.
23. **DEVERIA** verificar senhas escolhidas ou usadas no login contra bases de senhas vazadas (por comparação de prefixo de hash, sem enviar a senha) e forçar troca ou fator adicional quando houver coincidência. Porque: ataca diretamente a causa do preenchimento. Detalhe da política de senha: [03-autenticacao-por-senha](./03-autenticacao-por-senha.md).
24. **DEVERIA** dividir o login em etapas (identificador, depois segredo) somente se as respostas da primeira etapa não vazarem existência de conta. Porque: dobra o custo por tentativa do atacante, mas é mais um ponto de enumeração.
25. **EVITAR** depender de um único filtro (somente endereço de rede, somente agente de usuário, somente exigir JavaScript). Porque: cada um é contornável isoladamente e alguns excluem usuários com tecnologia assistiva.
26. **EVITAR** limite fixo único de volume. Porque: ataques em rajada curta, em volume alto e em ritmo baixo e constante exigem janelas distintas.

### Desafios de prova humana

27. **DEVERIA** exibir o desafio de prova humana apenas sob suspeita (após falhas, origem de risco, cliente atípico), não na primeira tentativa de todo usuário. Porque: desafio custa conversão e acessibilidade, e serviços de resolução humana ou automática já derrotam muitos.
28. **DEVE** oferecer alternativa acessível ao desafio e **NÃO DEVE** tratá-lo como controle primário. Porque: é camada de defesa em profundidade, que eleva o custo e não impede.
29. **DEVERIA** monitorar a taxa de resolução do desafio (queda indica atrito para humanos; taxa anormalmente alta indica resolução automática). Porque: o desafio degrada sem aviso.
30. **DEVERIA** usar, como alternativa ao desafio visual, prova de trabalho de custo ajustável ou atraso imposto, que não depende do usuário. Porque: aumenta o custo do atacante sem fricção para quem tem poucas tentativas. Limite: custo computacional pesa em dispositivos fracos.

### Fatores adicionais, avisos e telemetria

31. **DEVE** tratar fator adicional de autenticação (ver [06-autenticacao-multifator](./06-autenticacao-multifator.md)) e credenciais resistentes a phishing ([07-passkeys-e-autenticacao-sem-senha](./07-passkeys-e-autenticacao-sem-senha.md)) como a defesa principal contra senha reaproveitada; limites e desafios são camadas de apoio. Porque: sozinhos, eles reduzem a taxa do ataque, não o tornam inviável.
32. **DEVE** notificar o titular, por canal independente da sessão em curso e em todos os contatos verificados, nestes eventos: troca de senha, troca ou remoção de contato, adição ou remoção de fator, login a partir de dispositivo ou local novo, senha correta com falha no segundo fator, conclusão de recuperação de conta, desativação de autenticador por excesso de falhas, vínculo ou desvínculo de identidade externa e término de sessões em massa. Porque: são os eventos em que o titular detecta fraude que o sistema não pode provar.
33. **NÃO DEVE** notificar a cada senha errada. Porque: ruído treina o usuário a ignorar avisos e permite que o atacante o sature.
34. **DEVE** incluir em toda notificação instrução clara e contato para repúdio ("não fui eu"), com ação que encerre sessões e force redefinição. Porque: aviso sem ação de reversão é só informação.
35. **DEVERIA** mostrar ao titular, autenticado, o histórico recente de acessos (data, hora, local aproximado, dispositivo) e permitir encerrar sessões e dispositivos lembrados. Porque: dá ao titular detecção ativa. Ver [09-sessoes](./09-sessoes.md).
36. **DEVE** registrar log estruturado de todo evento de autenticação: sucesso, cada falha com motivo interno (distinto da mensagem externa), bloqueio, desativação de autenticador, desafio exibido e resultado, mudança de fator, recuperação. Campos: identificador interno da conta (nunca a senha tentada), origem, dispositivo, resultado, motivo, correlação. Porque: sem telemetria não há detecção nem ajuste de limite. Ver [observabilidade-e-operacao](../observabilidade-e-operacao/).
37. **NÃO DEVE** registrar senhas tentadas, nem em falha. Porque: a senha errada costuma ser a senha certa de outra conta do usuário, ou um erro de digitação dela.
38. **DEVERIA** acionar o fluxo de proteção da conta (exigir troca de senha, fator adicional, encerrar sessões, avisar o titular) quando uma origem já associada à conta for depois classificada como maliciosa. Porque: a credencial pode já estar comprometida.
39. **DEVE** manter por padrão a mesma proteção em todos os clientes (web, móvel, API, integradores). Porque: o atacante escolhe o ponto de entrada mais fraco, em geral a API usada pelo aplicativo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Tráfego agregado mostra muitos identificadores por origem ou muitas origens por identificador | Desafio e atraso sobre as tentativas daquela origem e daquele agrupamento; alerta de preenchimento | Manter limite por conta e por autenticador |
| Conta atinge o teto de falhas | Desativar o autenticador e liberar por recuperação ou fator forte | Atraso progressivo curto e continuar aceitando tentativas de dispositivo conhecido |
| Uma conta está sob ataque externo conhecido | Dar prioridade a dispositivo já conhecido do titular; exigir fator adicional para origem nova | Não bloquear a conta inteira |
| O produto aceita cadastro livre de e-mail | Resposta única e mensagem enviada por e-mail para existente e novo | Se a UX exigir feedback imediato, limitar fortemente a verificação por origem e por conta e aceitar o vazamento residual |
| O recurso "nome de usuário disponível" é necessário | Limitar por origem e sessão, exigir desafio acima de pequeno volume, preferir identificador gerado | Revelar disponibilidade só depois de enviar o formulário |
| Há senhas vazadas no login | Exigir troca de senha ou fator adicional antes de conceder sessão plena | Registrar o sinal para o motor de risco |
| Envios de código ou recuperação são alvo de abuso (SMS, e-mail) | Teto por conta e por destino, atraso crescente entre reenvios, desafio antes de enviar | Fila com limite e alerta de custo |
| Usuários legítimos vêm de rede compartilhada de grande porte | Chavear por conta e dispositivo e relaxar o limite por endereço | Aplicar limite por origem com folga para faixa |
| O desafio de prova humana prejudica conversão | Restringir a risco e oferecer alternativa acessível | Atraso ou prova de trabalho |
| O risco exige decisão por contexto para pedir fator adicional | Delegar ao motor de autenticação adaptativa: [08-autenticacao-adaptativa-e-reautenticacao](./08-autenticacao-adaptativa-e-reautenticacao.md) | Regras estáticas acima |

> Nota (posição minoritária): parte dos guias recomenda bloqueio temporário de conta após poucas falhas (3 a 5). A posição dominante em normas atuais, e que este tópico adota, é teto alto por autenticador com atraso e desafio, porque o bloqueio baixo habilita negação de serviço contra o titular. O bloqueio baixo ainda aparece em ambientes fechados (terminais corporativos, contas de alto valor com suporte presencial) em que o atacante não consegue listar identificadores e o custo do suporte é aceitável.

> Nota (posição minoritária): alguns guias de produto consideram o desafio de prova humana um controle de primeira linha. As fontes de referência o tratam como camada de apoio, justamente porque é derrotável por serviços de resolução.

## Checklist

**Ao planejar**

- [ ] Os quatro ataques (força bruta, pulverização, preenchimento, enumeração) estão modelados contra cada ponto de entrada, incluindo API de aplicativo e integradores.
- [ ] Há chave de limitação por conta, por autenticador, por origem e por dispositivo, com limites distintos por janela (rajada, hora, dia).
- [ ] O mecanismo de contagem vem da plataforma de limitação ([escalabilidade-e-performance](../escalabilidade-e-performance/)) e o contrato de resposta de limite está na API ([apis-e-contratos](../apis-e-contratos/)).
- [ ] Existe caminho de saída do estado de limitação para o titular legítimo.
- [ ] A decisão de revelar existência de conta no cadastro está tomada e documentada, com mensagem por e-mail para existente e novo.
- [ ] A lista de eventos que geram aviso ao titular e os canais (mais de um contato) estão definidos.
- [ ] Há plano de resposta a ataque em curso: endurecer desafio, forçar troca, avisar titulares, invalidar sessões.
- [ ] Verificação de senhas vazadas e fator adicional estão no roteiro de entrega, não só filtros.

**Ao revisar**

- [ ] Login responde igual (texto, status, tamanho, tempo) para conta inexistente, senha errada e conta bloqueada; teste automatizado compara respostas e distribuição de tempos.
- [ ] Recuperação e cadastro respondem igual para existente e inexistente; envio é assíncrono.
- [ ] Nenhum recurso auxiliar (disponibilidade de nome, validação de e-mail ou telefone) é enumerador livre.
- [ ] Não há bloqueio permanente nem bloqueio de conta acionável por terceiro; o teto por autenticador é alto.
- [ ] Gerar novo código não zera o contador de tentativas.
- [ ] Reenvios de mensagens de verificação têm teto por conta e por destino.
- [ ] O desafio de prova humana aparece só sob suspeita, tem alternativa acessível e taxa de resolução monitorada.
- [ ] Logs de autenticação têm motivo interno, origem e dispositivo, e nunca contêm senha tentada.
- [ ] Notificação é independente da sessão e traz instrução de repúdio; falhas simples de senha não notificam.
- [ ] Todos os clientes têm a mesma proteção.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mensagens "usuário não encontrado" e "senha incorreta" diferentes | Mensagem única e genérica |
| Login de conta inexistente responde em 5 ms e de conta real em 200 ms | Hash fictício de custo equivalente, ou processamento assíncrono uniforme |
| Recuperação diz "e-mail não cadastrado" | Mensagem fixa e envio assíncrono |
| Cadastro diz "e-mail já em uso" | Resposta única e e-mail para o titular existente |
| Conta bloqueada por 3 falhas até o suporte liberar | Teto alto por autenticador, atraso curto, saída por contato verificado |
| Limite apenas por endereço de rede | Somar limites por conta, autenticador e dispositivo |
| Limite só por conta | Somar agregados por origem e detecção de pulverização |
| Só contas existentes recebem "muitas tentativas" | Mesma resposta de limitação para contas inexistentes |
| Desafio de prova humana em todo login | Exibir sob suspeita, com alternativa acessível |
| Aviso de "tentativa de login falhou" a cada erro | Avisar em eventos de maior sinal (login novo, falha de segundo fator, recuperação) |
| Gerar novo código de verificação reinicia contagem | Contador por conta e por finalidade, independente do código |
| Senha tentada gravada em log | Registrar apenas resultado e motivo |
| API do aplicativo sem a limitação do site | Mesma camada de proteção em todos os clientes |
| Reenvio de SMS ou e-mail sem teto | Teto por conta e por destino, com atraso crescente |
| Nenhum alerta sobre aumento de falhas no login | Painel e alerta de taxa, proporção de falha e identificadores distintos por origem |

## Exemplo agnóstico

Pseudocódigo do ponto de entrada de login, com resposta uniforme, limitação em camadas e atraso por tentativa.

```
constante TETO_POR_AUTENTICADOR = 100            // falhas consecutivas até desativar o autenticador
constante DEGRAUS               = [0, 2s, 8s]    // espera após a 1ª, 2ª e da 3ª tentativa em diante
constante DEGRAUS_DISPOSITIVO   = [0, 0, 0, 0, 2s, 8s]   // dispositivo reconhecido: folga maior, nunca ilimitada
constante RESPOSTA_PADRAO       = { status: 401, corpo: "Credenciais inválidas." }
resposta_de_limite(espera)      = { status: 429, repetir_apos: espera, corpo: "Muitas tentativas. Tente mais tarde." }

função login(requisição):
  ident  = normalizar(requisição.identificador)
  chave  = hash(ident)                           // identificador digitado, exista ou não a conta
  origem = classificar(requisição.endereco, requisição.dispositivo)

  // 1. limite por origem, antes de tocar a conta
  se excedeu(limite_por_origem(origem)):
      registrar_evento("limite_origem", chave, origem)
      devolver resposta_de_limite(espera_da_origem)

  // 2. reservar a tentativa ANTES de verificar a senha; idêntico para conta real e inexistente
  conta       = buscar_conta(ident)              // pode ser nula; não muda o caminho
  dispositivo = buscar_dispositivo(conta?.id, hash(requisição.segredo_dispositivo))
  se dispositivo existe: (balde, degraus) = ("disp:" + dispositivo.id, DEGRAUS_DISPOSITIVO)
  senão:                 (balde, degraus) = ("ident:" + chave, DEGRAUS)
  r = reservar_tentativa(balde, degraus)
  se r falhou:      devolver { status: 503 }     // sem contador não há login: falha fechado
  se r.recusada:    devolver resposta_de_limite(r.espera)
  total = incrementar_e_ler(falhas_consecutivas, conta?.id ?? chave)   // atômico; soma todos os baldes e identificadores da conta
  se total falhou:  devolver { status: 503 }

  // 3. mesma quantidade de trabalho com ou sem conta
  senha_ok = verificar_senha(requisição.senha, conta?.hash_senha ?? HASH_FICTICIO_DE_CUSTO_EQUIVALENTE)

  // 4. só agora entram existência e estado
  ok = senha_ok e conta existe e conta.situacao == ATIVA
       e autenticador(conta, senha).estado == ATIVO e total <= TETO_POR_AUTENTICADOR

  se não ok:
      se total >= TETO_POR_AUTENTICADOR: desativar_autenticador_uma_vez(conta?.id, senha)
      incrementar_contadores_agregados(origem, chave)        // detecta pulverização e preenchimento
      registrar_evento("falha", conta?.id, origem, motivo_interno)
      devolver RESPOSTA_PADRAO                               // mesma resposta, mesmo código, mesmo tamanho

  zerar(balde); zerar(falhas_consecutivas, conta.id)
  registrar_evento("senha_correta", conta.id, origem)
  se senha_em_base_vazada(requisição.senha) ou dispositivo é nulo:
      devolver exigir_fator_adicional(conta)                 // ver tópico de MFA; aviso e novo segredo de dispositivo só ao concluir
  devolver criar_sessao(conta)                               // grava só se situacao e versao_credencial não mudaram desde a leitura

// Um único comando atômico no armazenamento: paralelas são enfileiradas pela linha do balde.
função reservar_tentativa(balde, degraus):
  se agora < balde.proxima_em: devolver RECUSADA(espera = balde.proxima_em - agora)   // não conta como falha
  balde.tentativas += 1
  balde.proxima_em  = agora + degraus[min(balde.tentativas, tamanho(degraus)) - 1]
  devolver ACEITA

função desativar_autenticador_uma_vez(id_da_conta, tipo_autenticador):
  em transação:
      linhas = UPDATE autenticador SET estado = DESATIVADO
               WHERE conta_id = id_da_conta AND tipo = tipo_autenticador AND estado = ATIVO
      se linhas == 1: inserir_saida("autenticador_desativado", id_da_conta)   // um aviso por transição; conta nula: 0 linhas

função recuperar_senha(requisição):
  enfileirar(tarefa_envio_se_existir, ident_normalizado)    // assíncrono: tempo independe da existência
  devolver { status: 202, corpo: "Se o endereço estiver cadastrado, enviaremos instruções." }

função cadastrar(requisição):
  enfileirar(tarefa_cadastro_ou_aviso, requisição.email)    // existente: e-mail "você já tem conta"; novo: link de confirmação
  devolver { status: 202, corpo: "Enviamos um e-mail para continuar." }
```

O que acontece em cada caso:

- **N tentativas paralelas:** cada uma reserva sua vez na mesma linha. Passam as que os degraus permitem; as demais são recusadas sem verificar a senha, e nenhuma verificação ocorre fora da contagem do teto.
- **Conta inexistente:** percorre o mesmo caminho, com os mesmos degraus e as mesmas respostas, inclusive a de limite.
- **Queda depois da reserva:** a tentativa conta como falha e o próximo sucesso zera a contagem.
- **Resposta de sucesso perdida:** o usuário tenta de novo com a contagem zerada; a sessão órfã expira por inatividade.
- **Titular sob ataque:** o dispositivo reconhecido usa balde próprio, sem a espera provocada por terceiros. Se o teto desativar a senha, a saída é a recuperação ou um fator forte (regra 15).

Esquema neutro de contadores (a lógica de balde ou janela fica no assunto de limitação):

```
balde_tentativas(balde, tentativas, proxima_em)                       // expira após a janela sem uso
falhas_consecutivas(conta_id ou hash_identificador, tipo_autenticador, total, atualizado_em)
contador_origem(chave_origem, janela, tentativas, ident_distintos, falhas)
dispositivo_conhecido(id, conta_id, hash_segredo, primeiro_uso, ultimo_uso, revogado_em)
evento_autenticacao(id, conta_id?, tipo, resultado, motivo_interno, origem, dispositivo, instante)
```

## Referências

**Livros**

- Ross Anderson, *Security Engineering* (1ª edição, capítulo 3, "Passwords", seções 3.3 a 3.4: modelos de atacante, detecção de intrusão e negação de serviço por bloqueio) — https://www.cl.cam.ac.uk/~rja14/Papers/SE-03.pdf — embasa: bloqueio de conta como arma de negação de serviço contra o titular, modelos de atacante (alvo único, qualquer conta, negação de serviço) e a distinção entre limitação por conta e adivinhação distribuída.
- Andrew Hoffman, *Web Application Security*, capítulos sobre autenticação (não aberto: citado por conhecimento consolidado) — embasa: uniformidade de mensagens e tempos, e riscos de enumeração em login e recuperação; a regra está confirmada pelas fontes abertas abaixo.

**Artigos/papers**

- Kurt Thomas et al., *Data Breaches, Phishing, or Malware? Understanding the Risks of Stolen Credentials*, ACM CCS 2017 (página de resumo) — https://research.google/pubs/pub46437/ — embasa: fração de senhas vazadas que ainda dá acesso, e o papel de sinais de risco (histórico de local e dispositivo) como defesa.
- NIST, *SP 800-63B (Digital Identity Guidelines, Authentication and Authenticator Management)*, seção 3.2.2 (limitação de tentativas) e seção 4.6 (notificações) — https://pages.nist.gov/800-63-4/sp800-63b.html — embasa: teto de no máximo 100 falhas consecutivas por autenticador, desativação com religação, reset do contador após sucesso, atraso e desafio de bot como mitigação opcional, geração de novo código não zera a contagem, notificação independente da transação.

**Blogs**

- Cloudflare, *Password reuse is rampant: nearly half of observed user logins are compromised* — https://blog.cloudflare.com/password-reuse-rampant-half-user-logins-compromised — embasa: proporção de tentativas com senhas vazadas vindas de automação, baixa taxa de recusa quando faltam limites e fator adicional, recomendação de detecção de senha vazada, limitação e gestão de bots.

**Sites/guias de referência**

- OWASP, *Credential Stuffing Prevention Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html — embasa: fator adicional como defesa principal, desafio só sob suspeita, impressão digital de dispositivo e de conexão, limites variados por janela e classe de origem, defesas por degradação, aviso ao titular sem ruído.
- OWASP, *Authentication Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — embasa: mensagens e códigos de status uniformes, tempo uniforme, limitação por conta, atraso escalonado limitado, risco de negação de serviço por bloqueio, registro de eventos.
- OWASP, *Forgot Password Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html — embasa: resposta e tempo uniformes na recuperação, envio assíncrono, limitação por conta, não bloquear conta por atividade de recuperação, notificação após troca.
- OWASP, *Automated Threats to Web Applications* — https://owasp.org/www-project-automated-threats-to-web-applications/ — embasa: classificação das ameaças automatizadas (força bruta, preenchimento de credenciais, enumeração de contas) como categorias distintas de ameaça (a página abre o índice; o catálogo detalhado está no manual do projeto).
