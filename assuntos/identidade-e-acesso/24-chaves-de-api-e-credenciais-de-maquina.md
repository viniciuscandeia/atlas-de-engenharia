---
assunto: identidade-e-acesso
topico: chaves-de-api-e-credenciais-de-maquina
resumo: "Como emitir, armazenar, escopar, rotacionar, revogar e atribuir a um dono as credenciais de longa duração que o sistema entrega a integradores (chaves de API, tokens pessoais, contas de serviço), e quando trocá-las por credenciais de cliente ou assinatura de requisição."
quando_ler: "ao projetar acesso programático para clientes ou parceiros, ao desenhar o formato e o ciclo de vida de uma chave de API, ou ao decidir o que fazer com credenciais de quem sai da organização"
relacionados: [identidade-e-acesso/02-modelagem-de-contas-e-identidades, identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/13-autorizacao-delegada, identidade-e-acesso/22-identidade-de-cargas-de-trabalho, identidade-e-acesso/23-propagacao-de-identidade-entre-servicos, identidade-e-acesso/25-ciclo-de-vida-de-contas, identidade-e-acesso/26-provisionamento-e-desprovisionamento, seguranca-por-design, apis-e-contratos]
---
# Chaves de API e credenciais emitidas a integradores

## Conceitos

**Credencial de máquina emitida a terceiros.** É um segredo (ou par de chaves) que o sistema gera e entrega a um integrador para que um programa, e não uma pessoa diante de uma tela, chame a API. Quatro formas aparecem na prática:

- **Chave de API**: segredo opaco de longa duração que identifica um cliente da API (uma aplicação, uma integração) e é enviado a cada requisição como segredo ao portador.
- **Token de acesso pessoal**: credencial que uma pessoa gera para si mesma para automatizar o que ela própria já pode fazer. Age *em nome* da pessoa, herda no máximo as permissões dela e deve morrer com o vínculo dela.
- **Conta de serviço**: identidade não humana com dono organizacional, à qual se prendem papéis e credenciais. A credencial pertence à conta, não a uma pessoa.
- **Cliente de máquina (credenciais de cliente em autorização delegada)**: o integrador guarda um identificador e um segredo (ou chave pública) de longa duração, mas só os usa no endpoint de emissão para obter tokens de acesso de vida curta. O segredo de longa duração nunca trafega para a API de recursos.

**Segredo ao portador.** Quem possui a string é aceito. Não há prova de posse separada. Por isso o ciclo de vida da chave (vazar, expirar, revogar) é o controle central, e não a verificação criptográfica.

**Princípio de projeto.** Uma chave de API é uma senha de máquina com três diferenças em relação a uma senha humana: (1) pode ser gerada com entropia alta, então basta um resumo rápido para armazená-la; (2) circula em código, pipelines e arquivos de configuração, então vaza com frequência; (3) não tem humano para "lembrar", então precisa de dono, expiração e inventário explícitos.

**Identificação de vazamento.** Formato com prefixo fixo e soma de verificação transforma um segredo opaco em algo detectável por varredura automática (em repositórios, logs, tickets). O prefixo reduz falsos positivos e a soma de verificação, calculável sem consultar o banco, os elimina quase por completo. Isso permite que terceiros (plataformas de código, varredores) notifiquem o emissor, que revoga a chave antes do abuso.

**Alternativas ao segredo ao portador.**

- *Credenciais de cliente + token curto*: o segredo de longa duração sai de circulação na API; um token vazado expira sozinho em minutos. Ver [Autorização delegada](./13-autorizacao-delegada.md) e [Tokens de acesso e de identidade](./10-tokens-de-acesso.md).
- *Assinatura de requisição*: o cliente assina componentes da requisição (método, caminho, cabeçalhos, resumo do corpo, instante de criação) com uma chave privada ou segredo compartilhado; o servidor reconstrói a base assinada e verifica. O segredo nunca viaja; interceptar uma requisição não permite reutilizá-la em outra.
- *Autenticação mútua de transporte com certificado de cliente*: prova de posse na camada de transporte, útil para poucos parceiros de alto privilégio.

**Fronteiras.** Segredos que o próprio sistema consome (senhas de banco, chaves de terceiros) são outro problema: ver [segurança por design](../seguranca-por-design/). Limitação de taxa e cotas por chave: ver [APIs e contratos](../apis-e-contratos/). Assinatura de webhooks enviados pelo sistema: ver [APIs e contratos](../apis-e-contratos/) e [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/). Identidade de serviços internos: ver [Identidade de cargas de trabalho](./22-identidade-de-cargas-de-trabalho.md) e [Propagação de identidade](./23-propagacao-de-identidade-entre-servicos.md).

**Identidade entre serviços.** Chaves de API são o mecanismo mais fraco de identidade entre serviços: o chamador é "quem sabe o segredo". Entre serviços sob o mesmo controle, prefira identidade de carga de trabalho com credencial efêmera emitida pela plataforma (tópico 22). Reserve chaves de API para fronteiras que o sistema não controla: integradores externos, scripts de clientes.

## Regras

### Geração e formato

1. **DEVE** gerar a parte secreta com gerador criptograficamente seguro, com no mínimo 128 bits de entropia (recomendado 160 a 256). Porque: o resumo rápido usado no armazenamento só é seguro se a chave for inviável de adivinhar.
2. **DEVE** montar a chave como `<prefixo-de-tipo>_<identificador-publico>_<segredo><soma>`, ou variação equivalente, com separador que não pertença ao alfabeto do segredo (por exemplo, sublinhado em alfabeto alfanumérico). Porque: separador e prefixo tornam a chave reconhecível por varredores e evitam colisão com resumos hexadecimais comuns.
3. **DEVE** usar prefixo que identifique emissor e tipo (chave de servidor, token pessoal, segredo de cliente, chave publicável) e, quando houver, ambiente (teste × produção). Porque: permite triagem imediata de gravidade e impede usar chave de teste em produção por engano.
4. **DEVE** incluir soma de verificação (CRC de 32 bits codificado em base 62 nos últimos caracteres é suficiente) calculável sem acesso ao banco. Porque: o varredor descarta falsos positivos offline e o servidor rejeita chaves com erro de digitação sem consultar o armazenamento, o que também reduz a carga de ataques de enumeração. A soma não é controle de segurança; não confie nela para autenticar.
5. **DEVERIA** separar um identificador público curto (não secreto) do segredo. Porque: permite buscar o registro por índice, exibir "chave …a3f9" na interface e registrar em logs sem expor o segredo.
6. **EVITAR** prefixos genéricos ou ausentes e chaves puramente hexadecimais. Porque: são indistinguíveis de resumos e identificadores, o que inutiliza a varredura de segredos.
7. **DEVERIA** registrar o formato como esquema de URI de segredo ou padrão público documentado e publicar a expressão regular de detecção quando o emissor aderir a programa de varredura de terceiros. Porque: o objetivo do prefixo é ser encontrado.

### Exibição e armazenamento

8. **DEVE** exibir a chave completa uma única vez, na criação, e nunca mais. Porque: o sistema não guarda o valor; se perder, o integrador cria outra.
9. **DEVE** armazenar apenas um resumo da chave (hash rápido de uso geral com chave de servidor ou sem, por ser segredo de alta entropia), junto do identificador público, e comparar em tempo constante. Porque: vazamento do banco não entrega credenciais utilizáveis.
10. **DEVERIA** aplicar HMAC com chave de aplicação (pimenta) guardada fora do banco sobre o segredo antes de gravar. Porque: mesmo um dump completo do banco não permite validar candidatos offline.
11. **NÃO DEVE** usar hash lento (derivação de chave de senhas) como obrigatório para chaves de alta entropia. Porque: custa milissegundos a centenas de milissegundos por requisição sem ganho, já que a força vem da entropia. Use hash lento apenas se a chave puder ter entropia baixa (ex.: escolhida pelo usuário), o que já é erro de projeto.
12. **DEVE** impedir que a chave apareça em logs, rastros, mensagens de erro, URLs, relatórios de falha e telemetria; registrar só o identificador público. Porque: URLs e logs são o canal de vazamento mais comum; envie a chave em cabeçalho de autorização, nunca em caminho ou consulta.
13. **DEVE** exigir TLS em todo uso e rejeitar a chave recebida em conexão sem criptografia. Porque: segredo ao portador em claro é capturado passivamente. Se a chave chegar por canal inseguro, trate como exposta e revogue.
14. **DEVERIA** exigir reautenticação forte (segundo fator, ver [Elevação e reautenticação](./08-autenticacao-adaptativa-e-reautenticacao.md)) para criar, rotacionar ou revogar chaves de alto privilégio. Porque: sequestro de sessão não deve render credencial persistente.

### Escopo e restrição

15. **DEVE** emitir chaves com o menor conjunto de permissões necessárias, escolhido na criação, e tornar a chave sem permissões amplas o caminho padrão. Porque: chave irrestrita transforma qualquer vazamento em comprometimento total; trate chave sem escopo como exceção justificada, ou elimine-a.
16. **DEVE** garantir que a chave nunca exceda as permissões do dono: a autorização efetiva é a interseção entre o escopo da chave e as permissões atuais do dono (para token pessoal) ou da conta de serviço. Porque: remover permissões do dono deve reduzir imediatamente o alcance de suas chaves. Ver [Fundamentos de autorização](./16-fundamentos-de-autorizacao.md).
17. **DEVERIA** permitir restringir a chave por recurso (organização, projeto, repositório de dados específico), por origem de rede (faixas de endereços, região, ou rede do provedor de nuvem do integrador) e por ambiente. Porque: chave roubada fora do local esperado vira tentativa bloqueada e alerta, não acesso.
18. **DEVE** separar chaves por ambiente e por finalidade (uma por integração ou serviço, nunca uma chave compartilhada por todos). Porque: permite revogar uma sem quebrar as outras e atribuir uso e abuso a quem o causou.
19. **DEVE** diferenciar chave **publicável** (identifica o projeto, pode estar em cliente público, capacidade mínima e inofensiva isoladamente) de chave **secreta**, e nunca aceitar operação sensível com a publicável. Porque: aplicativos distribuídos podem ser desmontados; qualquer segredo embutido neles deve ser considerado público.
20. **DEVE** retornar 401 para chave ausente, inválida, expirada ou revogada e 403 para chave válida sem permissão no recurso, com mensagens que não revelem se o identificador existe. Porque: evita enumeração e mantém o contrato previsível para o integrador.
21. **NÃO DEVE** usar chave de API para autenticar usuários finais nem como prova de identidade de pessoa. Porque: ela identifica a aplicação cliente, não quem a opera; para pessoas use os fluxos dos tópicos 12 e 13.

### Expiração, rotação e revogação

22. **DEVE** exigir data de expiração padrão em toda chave, com teto máximo definido por política (por exemplo, 90 a 365 dias) e prazo menor para chaves de privilégio alto; ausência de expiração só com justificativa registrada. Porque: credenciais sem prazo se acumulam e viram risco invisível.
23. **DEVE** permitir duas chaves ativas por integração simultaneamente, com expiração configurável da antiga no momento de criar a nova (janela de sobreposição, por exemplo, 7 dias). Porque: rotação sem interrupção exige que antiga e nova funcionem juntas enquanto o integrador migra.
24. **DEVE** seguir o roteiro de rotação: criar nova chave, distribuir, observar pelo registro de último uso que a antiga ficou sem tráfego por um período, e só então revogar; manter botão de "revogar agora" que ignora a janela em caso de vazamento. Porque: a janela é ferramenta de migração, nunca de tolerância a comprometimento.
25. **DEVE** tornar a revogação efetiva imediata ou em tempo limitado e conhecido (propagação de cache documentada) e registrar tentativa de uso de chave revogada como evento de segurança. Porque: tentativa pós-revogação indica vazamento ativo.
26. **DEVERIA** enviar avisos de expiração iminente ao dono e a contatos do integrador com antecedência (por exemplo, 30, 7 e 1 dias) e rotação automática assistida quando o integrador usar cofre integrável. Porque: a maior causa de interrupção em rotação é esquecimento.
27. **DEVERIA** desativar automaticamente chaves sem uso após um período (por exemplo, 180 a 365 dias) com possibilidade de reativação. Porque: chaves esquecidas são alvo preferido de ataque.
28. **DEVE** rotacionar chaves imediatamente quando alguém com acesso a elas sai da equipe do integrador ou do próprio emissor, quando há suspeita de exposição, mesmo sem evidência de uso, e na mudança de função do dono. Porque: exposição já é comprometimento.

### Dono, auditoria e último uso

29. **DEVE** associar toda credencial a um dono (pessoa ou equipe responsável) e a uma conta de serviço ou organização, com nome, finalidade e contato obrigatórios. Porque: sem dono não há quem rotacione, aprove ou responda a um alerta.
30. **DEVE** registrar por chave: criação (quem, quando, a partir de onde), último uso (instante, origem de rede, agente de chamada, recurso), contagem de uso e cada alteração de escopo, rotação e revogação. Porque: sustenta a decisão de revogar antes de excluir e a investigação de incidentes. Atualize o último uso com agregação (no máximo uma escrita por intervalo) para não gerar escrita por requisição.
31. **DEVE** expor ao integrador e à administração a lista de chaves ativas (identificador público, nome, escopo, criação, expiração, último uso, dono), com busca e revogação. Porque: inventário é o pré-requisito para qualquer política de higiene.
32. **DEVERIA** distinguir nos logs o método de autenticação (chave de API, token pessoal, token emitido por credenciais de cliente, assinatura). Porque: permite medir adoção das alternativas mais fortes e identificar uso anômalo.
33. **DEVERIA** notificar o dono por canal independente quando uma chave for usada de origem inédita, em volume atípico, ou após longo período inativo. Porque: detecção rápida limita o dano antes de qualquer varredura externa.

### Destino das chaves quando o dono sai

34. **DEVE** tratar credenciais pessoais (token de acesso pessoal) como dependentes do vínculo: ao desligamento, suspensão ou perda de acesso do dono, revogá-las junto com as sessões, no mesmo evento do ciclo de vida da conta. Porque: token pessoal herda o direito da pessoa; sem o vínculo não há direito para herdar. Ver [Ciclo de vida de contas](./25-ciclo-de-vida-de-contas.md) e [Provisionamento e desprovisionamento](./26-provisionamento-e-desprovisionamento.md).
35. **DEVE** manter credenciais de integração (de produção) presas a conta de serviço ou organização, jamais a uma pessoa; a pessoa é só o *responsável*, que pode ser trocado. Porque: a saída de uma pessoa não deve derrubar a integração nem deixar chave órfã.
36. **DEVE** exigir, antes de concluir o desligamento, a transferência de responsabilidade de cada conta de serviço e chave por ela criada para outra pessoa ou equipe; sem destinatário, a chave entra em quarentena (suspensa, com aviso) após um prazo, e depois é revogada. Porque: chave órfã é ativo sem custódia.
37. **DEVE** rotacionar as chaves de integração que a pessoa pôde ler ou copiar quando ela tinha acesso ao segredo em claro (ex.: quem criou a chave e a viu). Porque: a exibição única não garante que a pessoa não guardou uma cópia.
38. **DEVERIA** rodar revisão periódica (por exemplo, trimestral) de donos inativos, desligados ou transferidos, listando credenciais cujo dono não existe mais ou mudou de função. Porque: o fluxo de desligamento falha; a revisão é a rede de proteção. Ver [Acesso privilegiado e governança de acessos](./27-acesso-privilegiado-e-governanca-de-acessos.md).

### Resposta a chave exposta

39. **DEVE** manter canal para receber notificações de varredores de terceiros (programa de parceiros de varredura de segredos) e para relatos de segurança, e tratar cada notificação como incidente: validar pela soma de verificação, revogar, notificar o dono, registrar. Porque: a janela entre publicação e abuso, em repositório público, é de minutos.
40. **DEVE** revogar primeiro e investigar depois: revogar a chave exposta (ou desativar proativamente quando o emissor detecta), emitir substituta, auditar o histórico de uso desde a data provável de exposição, avaliar dados acessados, notificar conforme política. Porque: investigar com a chave ativa amplia o dano.
41. **DEVE** orientar o integrador a remover o segredo do código e dos locais onde foi parar, sabendo que reescrever o histórico do repositório não elimina cópias já clonadas; a chave deve ser tratada como pública para sempre. Porque: a revogação é a correção; a limpeza do histórico é higiene.
42. **DEVERIA** oferecer endpoint ou fluxo para que terceiros (inclusive varredores) peçam revogação de uma chave encontrada, protegido contra abuso (a prova de posse da chave é a própria autorização). Porque: reduz o tempo de resposta sem depender de contato manual.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Integrador externo simples, baixo risco, poucos recursos, sem dados sensíveis | Chave de API com escopo, expiração e restrição de origem | Subir para a linha seguinte |
| Integrador de médio ou alto risco, múltiplos recursos, vários ambientes ou várias equipes | Credenciais de cliente: segredo de longa duração só no endpoint de emissão e token de acesso curto (minutos) com escopo na API | Chave de API apenas se o custo de adotar o fluxo for impeditivo e o escopo for mínimo |
| Operações financeiras, mutação irreversível, necessidade de não repúdio ou ambiente hostil (rede não confiável, intermediários) | Assinatura de requisição com chave assimétrica (a privada nunca sai do integrador), instante de criação, expiração curta e nonce | Autenticação mútua de transporte se o parceiro controlar a infraestrutura |
| Sistema interno, serviços sob o mesmo controle | Identidade de cargas de trabalho com credencial efêmera (tópico 22) | Credenciais de cliente por conta de serviço |
| Pessoa automatizando o que ela mesma faz (scripts, CLI) | Token de acesso pessoal com escopo fino, expiração curta e aprovação da organização quando aplicável | Fluxo delegado em nome da pessoa (tópico 13) se houver aplicação de terceiros |
| Aplicação de terceiros que age em nome do usuário | Autorização delegada com consentimento; nunca pedir a chave do usuário | n/a |
| Cliente público (navegador, aplicativo móvel) | Chave publicável sem poder sensível, mais autenticação do usuário | Proxy no servidor do integrador que guarda a chave secreta |
| Integrador não consegue rotacionar sem queda | Janela de sobreposição maior (documentada), duas chaves ativas, aviso | Credenciais de cliente com chaves públicas publicadas em endereço de descoberta (rotação sem coordenação) |
| Dono sai da organização | Revogar credenciais pessoais; transferir ou pôr em quarentena credenciais de serviço; rotacionar o que ele viu | n/a |
| Chave encontrada em repositório público | Revogar já, auditar uso, emitir substituta | n/a |

> Nota (posição minoritária): parte dos emissores armazena chaves com hash lento de derivação de chaves (o mesmo usado para senhas), por uniformidade com o tratamento de senhas. A posição dominante em guias técnicos é hash rápido (ou HMAC) para segredos de alta entropia, pois a lentidão só pesa em cada requisição sem ganho de segurança; use a posição minoritária só se não houver garantia da entropia da chave.

> Nota (posição minoritária): alguns guias de APIs afirmam que chaves de API "nunca" devem ser usadas para autenticação. A posição dominante, adotada aqui, é que servem para *identificar o cliente da API* e autenticá-lo de forma fraca; não substituem autenticação de pessoas e não bastam para recursos de alto valor.

## Checklist

**Ao planejar**

- [ ] Definidos os tipos de credencial emitidos (chave, token pessoal, conta de serviço, cliente de máquina) e para quem cada uma serve.
- [ ] Escolhido, por perfil de risco, o mecanismo: chave de API, credenciais de cliente + token curto, ou assinatura de requisição.
- [ ] Formato definido: prefixo por emissor, tipo e ambiente; identificador público; soma de verificação; alfabeto e comprimento.
- [ ] Esquema de armazenamento definido: resumo + identificador, nunca o valor; pimenta fora do banco.
- [ ] Modelo de escopo definido: permissões, recurso, origem de rede, ambiente; interseção com as permissões do dono.
- [ ] Política de expiração, teto de validade, janela de sobreposição, aviso de vencimento e desativação por inatividade.
- [ ] Atribuição de dono obrigatória e fluxo de transferência no desligamento (ligado ao ciclo de vida da conta).
- [ ] Registro de último uso, auditoria, alertas por origem ou volume anômalo.
- [ ] Canal de recebimento de notificações de varredura e relato de vazamento, com roteiro de resposta.
- [ ] Contrato de erro: 401 × 403, sem vazar existência.

**Ao revisar**

- [ ] Banco não contém nenhuma chave em claro; busca por identificador, comparação em tempo constante.
- [ ] Chave não aparece em logs, URLs, erros, rastros, painéis administrativos.
- [ ] Toda chave tem dono, nome, finalidade, expiração e escopo; nenhuma "irrestrita" sem justificativa.
- [ ] Rotação testada de ponta a ponta com duas chaves ativas, sem erro para o integrador.
- [ ] Revogação testada: efeito imediato, tentativa pós-revogação gera evento.
- [ ] Desligamento de usuário revoga tokens pessoais e redistribui as credenciais de serviço; há teste.
- [ ] Soma de verificação validada antes de consultar o armazenamento.
- [ ] Último uso é gravado com agregação (sem escrita por requisição) e exibido ao dono.
- [ ] Chaves publicáveis não executam operação sensível.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Chave armazenada em claro ou reversível; interface permite "revelar" chave antiga | Gravar só resumo; exibição única; perdeu, rotaciona |
| Chave igual a UUID, hex de 32 ou 40 caracteres, sem prefixo | Prefixo de emissor e tipo, separador, soma de verificação |
| Chave em URL ou na consulta de requisição | Aceitar só em cabeçalho de autorização; rejeitar e revogar chave recebida em URL |
| Uma chave única "de produção" compartilhada por várias equipes e serviços | Uma por integração e ambiente, com dono |
| Chave sem expiração, nunca rotacionada, ninguém sabe onde é usada | Expiração obrigatória, registro de último uso, desativação por inatividade |
| Rotação só substitui a chave (a antiga morre na hora) e derruba integrações | Duas chaves ativas e janela configurável |
| Chave pessoal de um funcionário em integração de produção | Conta de serviço com responsável substituível |
| Dono desligado e suas chaves continuam ativas por meses | Revogação ligada ao evento de desligamento e revisão periódica |
| Chave com todos os privilégios por padrão | Escopo mínimo, padrão restritivo |
| Segredo embutido em aplicativo móvel ou página de cliente | Chave publicável + autenticação do usuário, ou proxy no servidor |
| Logs registram o cabeçalho de autorização | Mascarar; registrar só identificador público |
| Chave exposta "investigada" por dias antes de revogar | Revogar primeiro, auditar depois |
| Atualiza `ultimo_uso` em cada requisição e satura o banco | Agregar por janela (no máximo uma escrita por minuto por chave) |
| Mensagem diferente para chave inexistente × expirada × revogada na resposta pública | Resposta uniforme 401; detalhes só em log interno e no painel do dono |
| Uso de chave de API para identificar pessoa na interface | Fluxos de autenticação de pessoa; chave só identifica a aplicação |
| Integrador de alto risco ainda usa chave estática | Migrar para credenciais de cliente ou assinatura de requisição |

## Exemplo agnóstico

Formato e verificação offline:

```
# formato:  <emissor><tipo>_<ambiente>_<id_publico>_<segredo><crc>
# exemplo:  zk_live_7Hq2_Zp9...(32 chars base62)...Ab3xY2
#           ^emissor+tipo ^amb ^id (8)  ^segredo 160+ bits  ^CRC32 em base62, 6 chars

funcao gerar_chave(tipo, ambiente):
    id_publico = aleatorio_base62(8)
    segredo    = aleatorio_base62(32)              # CSPRNG, >= 160 bits
    corpo      = tipo + "_" + ambiente + "_" + id_publico + "_" + segredo
    crc        = base62(crc32(corpo)).zero_pad(6)
    chave      = corpo + crc
    resumo     = hmac_sha256(pimenta, segredo)     # pimenta fora do banco
    gravar(credencial {id_publico, tipo, ambiente, resumo, dono, conta_de_servico,
                       escopos[], recursos[], origens_permitidas[], expira_em,
                       criada_em, criada_por, ultimo_uso=nulo, revogada_em=nulo})
    retornar chave                                  # única vez

funcao autenticar(requisicao):
    chave = extrair_de_cabecalho_autorizacao(requisicao)       # nunca de URL
    se nao bem_formada(chave) ou crc_invalido(chave): retornar 401   # sem consultar banco
    (tipo, amb, id, segredo) = decompor(chave)
    cred = buscar_por_id_publico(id)
    se cred nulo ou nao igual_tempo_constante(cred.resumo, hmac_sha256(pimenta, segredo)):
        retornar 401
    se cred.revogada_em ou cred.expira_em < agora:
        registrar_evento("uso_pos_revogacao_ou_expiracao", cred.id_publico, origem(requisicao))
        retornar 401
    se cred.origens_permitidas e origem(requisicao) fora de cred.origens_permitidas:
        alertar(cred.dono); retornar 401
    registrar_ultimo_uso_agregado(cred.id_publico, agora, origem(requisicao))
    permissoes = intersecao(cred.escopos, permissoes_atuais(cred.dono_ou_conta_de_servico))
    retornar contexto {principal: cred.conta_de_servico, credencial: cred.id_publico, permissoes}
```

Rotação com sobreposição:

```
rotacionar(credencial_antiga, validade_antiga = 7 dias):
    nova = gerar_chave(antiga.tipo, antiga.ambiente) com mesmos escopos, dono e restrições
    credencial_antiga.expira_em = min(credencial_antiga.expira_em, agora + validade_antiga)
    avisar(dono, "antiga expira em", credencial_antiga.expira_em)
    retornar nova              # as duas valem até a antiga expirar

# integrador: implantar a nova gradualmente, observar ultimo_uso da antiga estagnar, então
# revogar manualmente; em vazamento usar revogar_agora(antiga) sem janela
```

Desligamento do dono:

```
ao_desativar_conta(pessoa):
    revogar todas as credenciais tipo "token_pessoal" onde dono == pessoa
    para cada conta_de_servico onde responsavel == pessoa:
        se existe responsavel_substituto: transferir(conta, substituto)
        senao: marcar quarentena(conta, prazo = 14 dias); avisar(equipe_dona)
    para cada credencial criada por pessoa e exibida a ela: agendar rotacao
```

Assinatura de requisição como alternativa ao segredo ao portador:

```
cliente:
    base = linhas: metodo, autoridade, caminho, consulta, resumo_do_corpo, instante_criacao, nonce
    assinatura = assinar(chave_privada, base)
    enviar cabecalhos: assinatura, parametros(id_da_chave, instante_criacao, expiracao, nonce)

servidor:
    reconstruir base; chave_publica = buscar(id_da_chave); verificar(assinatura)
    rejeitar se |agora - instante_criacao| > tolerancia (ex.: 60 s) ou expirada
    exigir que componentes obrigatorios (metodo, autoridade, caminho, consulta, resumo do corpo, instante, nonce) estejam cobertos
    // por último, em gravação única e atômica: só requisição válida ocupa o nonce, e de duas iguais passa uma
    se nao gravar_se_ausente(nonces, (id_da_chave, nonce), ate = instante_criacao + tolerancia): rejeitar
    // instante de criação pode estar adiantado: a memória chega a 2 × tolerancia, a largura da janela aceita
    // armazenamento de nonces indisponivel: rejeitar
```

## Referências

**Livros**

- Neil Madden, *API Security in Action*, Manning, 2020, partes sobre autenticação baseada em tokens e capítulo "Capability-based security and macaroons" (cap. 9); capítulos sobre autenticação serviço a serviço e OAuth2 — https://www.manning.com/books/api-security-in-action — embasa: descrição e estrutura do livro (página da editora aberta; texto dos capítulos não aberto: citado por conhecimento consolidado) e a distinção entre segredo ao portador e capacidades com restrições (caveats).
- Prabath Siriwardena, *Advanced API Security*, 2ª ed., Apress, 2019, capítulos sobre OAuth 2.0, credenciais de cliente e TLS mútuo — (não aberto: citado por conhecimento consolidado; confirmado pelas fontes abertas abaixo) — embasa: credenciais de cliente e tokens curtos como alternativa ao segredo estático.

**Artigos/papers**

- RFC 9421, *HTTP Message Signatures* — https://www.rfc-editor.org/rfc/rfc9421.html — embasa: componentes cobertos, base de assinatura, parâmetros de criação, expiração, nonce e identificador de chave, e a necessidade de cobrir o resumo do corpo.
- RFC 6749, *The OAuth 2.0 Authorization Framework*, seções 2.3 e 4.4 — https://www.rfc-editor.org/rfc/rfc6749.html#section-4.4 — embasa: concessão de credenciais do cliente restrita a clientes confidenciais, sem token de renovação, autenticação do cliente no endpoint de emissão.
- RFC 8959, *The "secret-token" URI Scheme* — https://www.rfc-editor.org/rfc/rfc8959.html — embasa: prefixo reconhecível para detecção de vazamento e seus limites (não impede divulgação intencional).

**Blogs**

- GitHub Engineering, *Behind GitHub's new authentication token formats* — https://blog.github.com/engineering/platform-security/behind-githubs-new-authentication-token-formats/ — embasa: prefixo por tipo, separador fora do alfabeto base64, CRC32 em base62 nos 6 últimos caracteres, verificação offline, redução de falsos positivos.
- Octopus Deploy, *Hashing API keys* — https://octopus.com/blog/hashing-api-keys — embasa: armazenar só o resumo, exibição única, várias chaves nomeadas, auditoria do método de autenticação; posição minoritária de usar hash lento.

**Sites/guias de referência**

- Stripe, *API keys* — https://docs.stripe.com/keys — embasa: chaves publicáveis × restritas × secretas, prefixos por tipo e ambiente, exibição única, rotação com janela de sobreposição de até 7 dias, políticas de acesso por origem, limitação por inatividade, chaves de agentes autônomos com regras de aprovação.
- Stripe, *Best practices for managing secret API keys* — https://docs.stripe.com/keys-best-practices — embasa: nunca em código ou aplicativo, privilégio mínimo, rotação periódica, auditoria de logs, tratamento de exposição como comprometimento, desativação proativa pelo emissor.
- GitHub Docs, *Managing your personal access tokens* — https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens — embasa: token pessoal com escopo fino por repositório, expiração, aprovação pela organização, remoção automática por inatividade, pedido de revogação de token alheio vazado.
- GitHub Docs, *About secret scanning* — https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning — embasa: programa de parceiros que notifica o emissor para revogar.
- OWASP, *REST Security Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html — embasa: chave em cabeçalho e não em URL, 401 × 403, 429, só HTTPS, não depender só de chave para recursos críticos.
- OWASP, *Secrets Management Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — embasa: rotação com duas credenciais ativas, TTL explícito, auditoria, detecção de vazamento, revogação e resposta.
- OWASP, *API Security Top 10 2023: API2 Broken Authentication* — https://api-security.owasp.org/editions/2023/en/0xa2-broken-authentication — embasa: chaves de API identificam clientes da API e não autenticam usuários.
