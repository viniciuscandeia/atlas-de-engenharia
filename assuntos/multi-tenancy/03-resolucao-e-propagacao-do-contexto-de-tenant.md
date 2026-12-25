---
assunto: multi-tenancy
topico: resolucao-e-propagacao-do-contexto-de-tenant
resumo: "Como identificar o tenant de cada operação a partir de fonte autenticada e levar esse contexto, sem vazar, até o último acesso a dados: requisições, serviços, mensagens, jobs, operações de sistema e de suporte."
quando_ler: "ao projetar a entrada de requisições de um sistema multi-tenant, ao criar jobs, consumidores de mensagens ou chamadas entre serviços, ou ao revisar onde o identificador de tenant é lido e usado"
relacionados: [multi-tenancy/01-fundamentos-e-modelos-de-tenancy, multi-tenancy/02-modelos-de-isolamento-de-dados, multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento, multi-tenancy/05-noisy-neighbor, multi-tenancy/07-posicionamento-e-roteamento-de-tenants, multi-tenancy/11-observabilidade-e-medicao-por-tenant]
---
# Resolução do tenant e propagação do contexto

## Conceitos

**Contexto de tenant** é a identidade do tenant em nome do qual a operação corrente executa, mais os atributos derivados que as camadas internas precisam (plano, região, modelo de isolamento, chaves de partição). Toda operação do sistema tem exatamente um contexto: um tenant, "sistema" (sem tenant) ou "cruzamento autorizado" (vários tenants, com trilha).

**Resolução** é o passo que, na borda, transforma o que a requisição traz (nome de host, caminho, cabeçalho, claim de token, credencial de API) em um tenant verificado. **Propagação** é o transporte desse contexto até cada ponto que decide ou executa acesso a dados: camadas internas do mesmo processo, outros serviços, mensagens, jobs e tarefas agendadas.

Dois eixos de decisão independentes:

1. **De onde vem a identidade.** Fonte *autenticada* (claim de token assinado, credencial de API emitida pelo sistema, certificado de cliente, host mapeado em registro controlado pelo servidor e validado contra a autorização do usuário) versus fonte *livre* (parâmetro, cabeçalho ou corpo escolhidos pelo cliente). A fonte livre é no máximo um **seletor**: diz qual tenant o chamador *quer*; nunca prova que ele *pode*.
2. **Como o contexto trafega.** Objeto **explícito** (passado como argumento ou capturado em um objeto de requisição imutável) versus **implícito** (armazenamento ligado ao fluxo de execução: local à thread, local à corrotina, escopo de requisição). O implícito é cômodo, mas sobrevive onde não deveria (recursos reutilizados) e some onde deveria continuar (troca de thread, fila, job).

Resolução de tenant é atividade distinta de autenticação do usuário e de autorização. Saber *quem* é o usuário e *em qual tenant* ele trabalha são duas respostas; um usuário pode pertencer a vários tenants, e a requisição precisa dizer qual está em uso. Protocolos de autenticação e modelos de autorização estão em [identidade-e-acesso](../identidade-e-acesso/). Este tópico trata só do que o contexto de tenant exige deles.

Por que existe: sem contexto confiável e propagado de ponta a ponta, as defesas de isolamento (filtros por tenant em consultas, segurança por linha, chaves de cache, cotas) ficam sem entrada correta. Todo vazamento entre tenants nasce de um de três defeitos: tenant resolvido de fonte não confiável, contexto perdido ao trocar de fluxo, ou contexto de outra requisição reaproveitado. Ver [04-garantia-de-isolamento-e-prevencao-de-vazamento](./04-garantia-de-isolamento-e-prevencao-de-vazamento.md) para a camada de defesa e [02-modelos-de-isolamento-de-dados](./02-modelos-de-isolamento-de-dados.md) para o que consome o contexto.

### Fontes de resolução

| Fonte | Como resolve | Força | Limites |
|---|---|---|---|
| Subdomínio ou domínio próprio | Lê o nome de host original (preservado pelo proxy) e consulta registro host → tenant | Boa para web; permite rotear antes de autenticar | Exige descoberta pelo usuário (como ele sabe o host?), entrada central de login precisa de seletor, mudança de host ao migrar tenant depende de TTL de DNS. O host sozinho não autoriza |
| Caminho da URL | Primeiro segmento = identificador do tenant | Simples, sem DNS | Seletor livre; polui rotas e cache; fácil de errar em links relativos |
| Cabeçalho próprio | Cabeçalho com o id do tenant | Adequado para API e clientes controlados | Inútil em navegação por GET de navegador; proxies podem remover ou reescrever. Seletor livre |
| Parâmetro de consulta | `?tenant=...` | Funciona em qualquer cliente | Seletor livre; vai a logs e referências; evitar como fonte principal |
| Claim de token assinado | Claim de tenant emitido na autenticação | **Preferida** para APIs: assinada, curta, viaja com o usuário, não exige consulta extra | Usuário em vários tenants precisa de fluxo de seleção e novo token; todos os emissores devem emitir claims consistentes |
| Credencial de API | Chave gerada pelo sistema, única entre tenants, mapeada a um tenant (tabela de consulta ou chave assinada contendo o id) | Boa para integrações máquina a máquina | Longa vida, rotação difícil; chave escolhida pelo cliente não serve |
| Certificado de cliente | Atributos do certificado mapeiam o tenant | Forte para serviço a serviço e dispositivos | Custo de emissão e renovação |
| Nome do usuário/e-mail → consulta de membership | Descobre o(s) tenant(s) do usuário na tabela de vínculos | Útil no login sem seletor | Uma consulta por requisição se não for levada ao token |

O proxy reverso ou o gateway de borda pode fazer o mapeamento (host, caminho, cabeçalho, claim) e encaminhar à infraestrutura correta do tenant, tirando a tarefa da aplicação. Isso resolve *roteamento*; a aplicação ainda valida que a requisição é autorizada para aquele tenant (ver [07-posicionamento-e-roteamento-de-tenants](./07-posicionamento-e-roteamento-de-tenants.md)).

### Identidade de SaaS

O padrão dominante: ligar o usuário ao tenant no momento do cadastro e autenticação, de modo que o token do usuário carregue usuário e tenant juntos ("identidade de SaaS"). Dentro do sistema, o tenant flui por todas as camadas na credencial interna de cada chamada, e é usado para logs com tenant, métricas, medição de consumo e aplicação do isolamento. Cada serviço adquire o contexto da credencial que recebeu, sem chamada a outro serviço, que acrescentaria latência e gargalo. O token externo do usuário termina na borda; como a identidade segue dali em diante está em [propagação de identidade entre serviços](../identidade-e-acesso/23-propagacao-de-identidade-entre-servicos.md). Mecanismos independentes que mapeiam usuário a tenant fora da identidade enfraquecem a segurança e criam pontos únicos de congestão.

### Contexto explícito × implícito

- **Explícito**: um objeto imutável `ContextoTenant` passado por argumento ou mantido em objeto de requisição. Verboso em assinaturas, porém testável, visível em revisão e impossível de vazar para outra requisição por reutilização de recurso.
- **Implícito**: armazenamento ligado ao fluxo (local à thread, à corrotina, escopo de requisição de contêiner). Reduz ruído, mas: (a) pertence à thread e não à requisição, então persiste em threads reaproveitadas se não for limpo; (b) não acompanha trabalho enviado a outra thread, fila ou processo; (c) falha de forma silenciosa (valor nulo ou, pior, valor antigo).

Regra prática: contexto de tenant é dado crítico de segurança; a camada de acesso a dados deve receber o contexto de forma que não dependa de limpeza manual. Use implícito só como conveniência dentro de uma fronteira de requisição com ciclo de vida garantido pelo framework, com cópia deliberada ao cruzar threads.

## Regras

1. **DEVE** resolver o tenant na borda, uma única vez, em um ponto central (filtro, interceptador, middleware de entrada), antes de qualquer lógica de negócio. Porque: espalhar a leitura do identificador multiplica os pontos onde ele pode ser lido de fonte errada.
2. **DEVE** derivar o tenant de fonte autenticada (claim de token verificado, credencial de API emitida pelo sistema, certificado) e tratar qualquer identificador vindo do cliente (host, caminho, cabeçalho, parâmetro, corpo) apenas como seletor. Porque: o cliente controla esses valores; confiar neles permite que um usuário do tenant A peça os dados do tenant B.
3. **DEVE** verificar que o principal autenticado tem vínculo atual com o tenant selecionado, mesmo quando o host ou caminho já indicou o tenant. O tenant vem da claim; vínculo e estado do tenant vêm de cópia local com atraso máximo declarado (vida curta do token, ou revogação propagada por evento), e operação sensível reconsulta a origem. Porque: um identificador de tenant presente na requisição não concede acesso (princípio de assumir violação), e sem atraso máximo declarado um vínculo removido vale até o token vencer.
4. **DEVE** falhar fechado quando o contexto estiver ausente, ambíguo ou inconsistente (seletor diferente da claim, múltiplos tenants sem seleção): rejeitar a operação com erro explícito. Porque: assumir um tenant padrão ou "sem filtro" transforma bug de propagação em vazamento.
5. **DEVE** ignorar ou rejeitar tenant fornecido pelo cliente em campos de corpo e parâmetros quando o contexto já foi resolvido; o contexto resolvido prevalece e divergência é erro. Porque: evita que um campo "tenant_id" no payload sobrescreva o contexto verificado.
6. **DEVE** usar bibliotecas e middleware consagrados para validar assinatura, emissor, audiência e expiração do token e certificados; nunca implementar a criptografia. Porque: o erro de validação é a falha mais cara da cadeia.
7. **DEVE** levar o contexto verificado, não o identificador cru, até a camada de acesso a dados, e fazer com que essa camada o aplique de forma obrigatória (filtro automático, segurança por linha, escolha de conexão ou schema). Porque: contexto que chega mas não é aplicado em um único ponto central depende da disciplina de cada consulta.
8. **DEVE** vincular o contexto implícito ao escopo da requisição e limpá-lo ao final, inclusive em exceção e retorno antecipado (remoção em bloco de finalização, não atribuição de nulo). Porque: threads e conexões são reaproveitadas, e o valor antigo vira o tenant da requisição seguinte.
9. **DEVE** definir o contexto da conexão com escopo de transação, em toda transação. Valor de sessão, redefinido no empréstimo e na devolução, só é aceitável com conexão dedicada ao cliente, sem multiplexação por transação. Porque: configuração de sessão persiste na conexão reutilizada, e com multiplexador a transação seguinte de outro cliente pode receber a mesma conexão do servidor.
10. **DEVE** copiar o contexto de forma deliberada ao enviar trabalho para outra thread ou corrotina (envolver o executor para capturar e restaurar) ou passá-lo explicitamente. Porque: o armazenamento local à thread não acompanha a tarefa.
11. **DEVE** incluir o tenant em toda mensagem, evento, job e tarefa agendada, em metadado autenticado ou carga com integridade protegida, derivado do contexto verificado do produtor, e **re-estabelecer** o contexto no consumidor antes de qualquer acesso a dados. Porque: fila compartilhada não é fronteira de isolamento, e o consumidor roda fora da requisição original.
12. **DEVE** o consumidor autenticar o caminho do produtor e autorizar a operação e o recurso-alvo; o tenant no corpo da mensagem não é autorização. Porque: qualquer produtor com acesso à fila poderia forjar tenant.
13. **DEVE** rejeitar mensagem sem tenant, com tenant desconhecido ou em estado que não permite processamento ([matriz de estados](./08-ciclo-de-vida-do-tenant.md)), enviando-a para tratamento de falha (fila de mensagens mortas por tenant) em vez de processá-la com padrão. Porque: mensagem antiga pode apontar tenant que mudou de estado.
14. **DEVE** repetir, no consumidor, a verificação de vínculo, estado do tenant e autorização quando a execução é adiada (fila longa, agendamento). Porque: a decisão da hora do envio pode estar velha.
15. **DEVE** levar o tenant entre serviços dentro de credencial verificável pelo destino (token interno emitido na borda ou obtido por troca, com audiência restrita) e autenticar o serviço chamador. Repasse do token do usuário só no caso estreito previsto em [propagação de identidade entre serviços](../identidade-e-acesso/23-propagacao-de-identidade-entre-servicos.md); nunca cabeçalho interno de tenant sem autenticação. Porque: rede interna não é fronteira de confiança, e um token externo que circula vira credencial portável em cada serviço.
16. **DEVERIA** carregar o tenant no token em vez de consultar um serviço de mapeamento a cada requisição; para o que muda antes de o token vencer (vínculo, estado, posicionamento), usar cópia local com atraso máximo declarado e invalidação ao suspender, mover ou encerrar o tenant. Porque: o mapeamento roda em toda requisição e vira gargalo e ponto único de falha.
17. **DEVE** incluir o tenant em toda chave de cache, de idempotência, de bloqueio e de armazenamento de objetos cujo valor ou autorização varie por tenant; autorizar antes de ler entrada protegida. Porque: chave sem tenant devolve dado de um tenant a outro; separação de chaves não substitui autorização.
18. **DEVE** modelar operações sem tenant (migrações, manutenção, rotinas globais) como contexto "sistema" explícito, com identidade de serviço própria, privilégio mínimo e sem acesso a dados de tenant por padrão. Porque: ausência de tenant não pode significar "tudo".
19. **DEVE** modelar operações entre tenants (suporte, administração, personificação) como caminho separado, com autorização própria, escopo e duração definidos, motivo registrado, identidade real do operador preservada e trilha de auditoria imutável; o caminho comum de requisição jamais executa consultas sem escopo. Porque: acesso privilegiado é o vetor mais comum de abuso e precisa ser rastreável e visível ao tenant afetado.
20. **DEVE** registrar o tenant e, quando houver, o ator em todo log, métrica e evento de auditoria derivado do contexto verificado. Porque: sem isso não há investigação nem medição por tenant (ver [11-observabilidade-e-medicao-por-tenant](./11-observabilidade-e-medicao-por-tenant.md)).
21. **EVITAR** cabeçalho de tenant como única fonte em API pública, e query string como fonte principal. Porque: ambos são totalmente controlados pelo cliente e propensos a erro de proxy ou cache.
22. **EVITAR** contexto global mutável (variável estática, singleton com campo de tenant). Porque: é compartilhado por todas as requisições concorrentes.
23. **EVITAR** que código de negócio leia o identificador de tenant de fonte própria (parâmetro, corpo). Porque: duplica a resolução e abre caminho para divergência.
24. **EVITAR** identificadores de tenant sequenciais ou previsíveis expostos a clientes; prefira opacos. Porque: reduz enumeração, mas não é controle de autorização.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| API consumida por clientes autenticados por token | Claim de tenant no token assinado, validada na borda | Credencial de API única por tenant, gerada pelo sistema |
| Aplicação web com identidade visível ao usuário (subdomínio ou domínio próprio) | Resolver host → tenant em registro do servidor e **também** exigir vínculo do usuário autenticado com esse tenant | Caminho da URL como seletor, com a mesma validação |
| Usuário pertence a vários tenants | Fluxo explícito de seleção de tenant que reemite o token com um único tenant ativo | Sem seleção: a conta tem um só vínculo, ainda modelado como vínculo (ver [modelagem de contas](../identidade-e-acesso/02-modelagem-de-contas-e-identidades.md)) |
| Existe ponto de entrada central de login | Descobrir tenant por e-mail/domínio de organização ou seletor e redirecionar | Exigir host do tenant desde o início |
| Cliente não controlado e proxies intermediários | Tenant em host, caminho ou token; não em cabeçalho próprio | Cabeçalho próprio permitido só em API sob controle do cliente |
| Integração máquina a máquina | Token curto de credencial de cliente com claim de tenant, ou credencial de API assinada | Certificado de cliente quando a infraestrutura de emissão existe |
| Contexto precisa chegar a camada de dados | Objeto explícito por argumento ou objeto de requisição imutável | Implícito com ciclo de vida garantido pelo framework, limpeza em bloco de finalização e testes |
| Trabalho cruza threads | Passar o contexto como argumento do trabalho | Executor que captura e restaura o contexto |
| Mensagem ou job assíncrono | Tenant em metadado autenticado/assinado + re-estabelecimento no consumidor | Fila dedicada por tenant (isolamento por roteamento), ainda com verificação no consumidor |
| Fila compartilhada com risco de monopólio por um tenant | Partição/agrupamento por tenant e limites de concorrência por tenant (ver [05-noisy-neighbor](./05-noisy-neighbor.md)) | Fila por tenant quando o isolamento de fluxo for requisito |
| Contexto ausente | Falhar fechado com erro explícito | Nunca assumir padrão; exceção só para rotas públicas sem dados de tenant, declaradas e testadas |
| Tarefa agendada que opera para todos os tenants | Um agendador de sistema que enumera tenants ativos e dispara **um job por tenant** com contexto próprio | Job único que itera tenants só se cada iteração entra e sai do contexto em bloco de finalização |
| Suporte precisa ver dados de um tenant | Acesso por concessão com motivo, escopo, prazo e auditoria; personificação marca ator real e ator personificado | Visão agregada/anonimizada sem acesso a dados de tenant |
| Migração ou manutenção global | Contexto "sistema" com identidade e conexão privilegiadas separadas das de requisição | Iterar por tenant com contexto de cada um |
| Tenant movido de infraestrutura | Registro de mapeamento com versão e estado de migração; TTL curto ou cache invalidado | Janela de manutenção com redirecionamento temporário |

> Nota (posição minoritária): alguns times mantêm o mapeamento usuário → tenant em um serviço ou diretório separado, consultado por requisição, para poder alterar vínculos sem reemitir tokens. A posição dominante (guias de arquitetura de SaaS) coloca o tenant na própria identidade e recomenda evitar mecanismos independentes de mapeamento. Se o diretório separado for inevitável, trate-o como dependência crítica: cache com invalidação, disponibilidade equivalente à do emissor de tokens, e verificação de revogação por tempo curto de vida do token.

> Nota (posição minoritária): contexto implícito (local à thread) é largamente usado e aceito para infraestrutura como log e rastreamento. Para dados de segurança como o tenant, parte das fontes prefere contexto explícito. Adote implícito apenas com limpeza garantida e testes de thread reutilizada.

## Checklist

**Ao planejar**

- [ ] Cada tipo de entrada (web, API, integração, webhook recebido, mensagem, job, agendamento, console administrativo) tem fonte de tenant definida e autenticada.
- [ ] Definido o que acontece com usuário em vários tenants (seleção e reemissão do token).
- [ ] Definido o ponto único de resolução e o objeto de contexto (campos mínimos: tenant, ator, tipo de contexto: tenant/sistema/cruzado).
- [ ] Definida a política de contexto ausente: falhar fechado, com o código de erro.
- [ ] Definido o formato do tenant em mensagens, eventos e jobs, e quem o assina ou autentica.
- [ ] Definidos os papéis privilegiados: identidade de sistema, concessão de suporte, personificação, com escopo, prazo, motivo e auditoria.
- [ ] Mapeamento tenant → infraestrutura tem estado de ciclo de vida (o conjunto de [08](./08-ciclo-de-vida-do-tenant.md)) e estratégia de cache, com atraso máximo declarado para vínculo e estado.
- [ ] Contexto aplicado na camada de dados por mecanismo obrigatório, não por convenção.
- [ ] Previsto o impacto de resolução por requisição em desempenho (cache, tamanho do token).

**Ao revisar**

- [ ] Nenhum código de negócio lê tenant de parâmetro, cabeçalho ou corpo; só do contexto resolvido.
- [ ] Seletor do cliente é comparado com a claim e com o vínculo; divergência rejeita.
- [ ] Contexto implícito é limpo em bloco de finalização; há teste de dois pedidos consecutivos em thread reaproveitada, com tenants diferentes, e de falha no meio.
- [ ] Cada ponto de troca de fluxo (executor, corrotina, fila, evento, job, chamada HTTP interna) propaga o contexto de forma testada.
- [ ] Contexto de conexão (schema, parâmetro de segurança por linha) é definido dentro de cada transação; valor de sessão só com conexão dedicada, sem multiplexação por transação.
- [ ] Mensagem sem tenant, ou com tenant inválido, vai para tratamento de falha; consumidor valida estado do tenant.
- [ ] Chaves de cache, idempotência e armazenamento contêm tenant; nenhuma chave global para dado que varia por tenant.
- [ ] Conexões de requisição não usam papel privilegiado nem ignoram segurança por linha; conexão privilegiada só em migração e jobs de sistema.
- [ ] Caminhos cruzando tenants são explícitos, autorizados, auditados e alertados; auditoria é append-only.
- [ ] Logs, métricas e auditoria trazem tenant e ator verificados.
- [ ] Rotas sem tenant estão listadas, são poucas e não tocam dados de tenant.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Handler lê `tenant_id` do corpo ou da query e o usa nas consultas | Remover; usar o contexto resolvido e rejeitar divergência |
| Cabeçalho de tenant aceito sem comparar com a identidade autenticada | Tratar como seletor e validar vínculo; preferir claim |
| Contexto ausente cai em "tenant padrão" ou consulta sem filtro | Falhar fechado; erro explícito e alerta |
| Contexto local à thread definido no filtro e nunca removido | Remoção em bloco de finalização; teste com thread reutilizada |
| Atribuição de nulo em vez de remoção do contexto | Remover a entrada; nulo mascara bugs e retém memória |
| Valor de sessão de conexão definido uma vez e reutilizado do pool | Escopo por transação; redefinição em cada empréstimo e devolução só com conexão dedicada, sem multiplexação |
| Tarefa enviada a executor perde o tenant (nulo) ou herda o da thread anterior | Envolver executor para capturar/restaurar ou passar contexto como argumento |
| Job de segundo plano roda sem tenant "porque é interno" | Todo job carrega tenant ou tipo "sistema" explícito; sem contexto, rejeitar |
| Tarefa agendada itera todos os tenants e um erro deixa o contexto do anterior ativo | Um job por tenant, ou entrada/saída de contexto em bloco de finalização por iteração |
| Mensagem sem tenant processada com o último tenant visto no consumidor | Validar tenant obrigatório; falha vai para fila de mensagens mortas |
| Tenant do corpo da mensagem aceito como autorização | Autenticar produtor, autorizar operação e recurso, reverificar vínculo em execução adiada |
| Cache ou chave de idempotência sem tenant na chave | Incluir tenant; classificar dados em global, por tenant, por usuário |
| Serviço de mapeamento usuário → tenant consultado em cada chamada interna | Levar o tenant na credencial interna, emitida na borda ou por troca |
| Cabeçalho interno de tenant aceito de qualquer origem na rede | Autenticar o serviço chamador e exigir o tenant em credencial interna verificável |
| Acesso de suporte feito com credencial compartilhada ou ignorando segurança por linha | Concessão nominal, com motivo, prazo, escopo e auditoria; papel separado |
| Personificação registra só o usuário personificado | Registrar ator real e ator personificado em toda ação |
| Consultas sem escopo no caminho comum "para relatórios" | Caminho cruzado separado, com papel e auditoria próprios, ou pipeline analítico dedicado |
| Resolução por host sem validar que o usuário pertence ao tenant do host | Exigir vínculo; host é seletor |
| Validação de token escrita à mão | Usar biblioteca consagrada; validar emissor, audiência, expiração e assinatura |

## Exemplo agnóstico

Objeto de contexto, resolução na borda, aplicação na camada de dados, propagação em mensagens e jobs, e caminho cruzado. Pseudocódigo.

```text
tipo ContextoTenant (imutável)
    tipo        : TENANT | SISTEMA | CRUZADO
    tenant_id   : texto?          // obrigatório se TENANT
    ator        : texto           // quem executa de fato
    em_nome_de  : texto?          // quem pediu, em trabalho adiado
    personificado: texto?         // só em CRUZADO com personificação
    motivo      : texto?          // obrigatório em CRUZADO
    expira_em   : instante?       // obrigatório em CRUZADO

// 1. Borda: único ponto de resolução
funcao resolver(req) -> ContextoTenant
    principal = autenticar(req)                       // biblioteca de validação; falha -> 401
    seletor   = primeiro_nao_nulo(host_para_tenant(req.host), req.caminho_tenant, req.cabecalho_tenant)
    claim     = principal.claim_tenant                // verificada pela assinatura

    se claim e seletor e claim != seletor            -> rejeitar(403)
    tenant = claim ?? seletor
    se tenant é nulo                                  -> rejeitar(400)   // falha fechada
    // cópias locais com atraso máximo; tenant desconhecido recebe a mesma resposta de vínculo ausente
    se nao vinculo_ativo(principal, tenant)           -> rejeitar(403)
    se nao permitido(estado(tenant), req.operacao)    -> rejeitar(403, "tenant_indisponivel")
        // lista de permissão: matriz estado × operação do tópico 08; estado novo ou desconhecido nega
    retornar ContextoTenant(TENANT, tenant, principal.id)

// 2. Escopo da requisição: contexto implícito com ciclo garantido
funcao tratar(req)
    ctx = resolver(req)
    contexto_corrente.definir(ctx)
    tentar
        retornar proximo(req)
    finalmente
        contexto_corrente.remover()                   // remoção, não nulo

// 3. Camada de dados: aplicação obrigatória
funcao abrir_transacao(pool)
    ctx = contexto_corrente.obter()
    se ctx é nulo                                      -> erro
    se ctx.tipo == SISTEMA                             -> erro   // sistema usa outro pool e outro papel
    se ctx.tipo == CRUZADO e agora() >= ctx.expira_em  -> erro
    con = pool.emprestar()
    tentar
        con.iniciar_transacao()
        con.definir_local("tenant_atual", ctx.tenant_id)  // vale só nesta transação
        retornar con                                   // política de linha filtra por tenant_atual
    capturar erro
        con.desfazer(); pool.devolver(con); relançar erro

// 4. Produtor de mensagem: tenant vem do contexto, nunca do argumento
funcao publicar(topico, corpo)
    ctx = contexto_corrente.obter()
    se ctx é nulo ou ctx.tipo != TENANT                -> erro
    msg = { id: novo_id(), corpo, tenant_id: ctx.tenant_id, ator: ctx.em_nome_de ?? ctx.ator, versao_contexto: 1 }
    msg.assinatura = assinar(msg, chave_do_produtor)   // ou metadado autenticado pelo broker
    broker.enviar(topico, msg)

// 5. Consumidor: reestabelece e revalida
funcao consumir(msg)
    se nao verificar(msg.assinatura, produtor_confiavel)  -> mortas(msg, "origem")
    se msg.tenant_id é nulo                               -> mortas(msg, "sem_tenant")
    se nao permitido(estado(msg.tenant_id), "job")        -> mortas(msg, "tenant_inativo")
    se nao autorizado(msg.ator, msg.tenant_id, msg.corpo) -> mortas(msg, "sem_autorizacao")   // decisão de agora
    ctx = ContextoTenant(TENANT, msg.tenant_id, ator="servico:consumidor", em_nome_de=msg.ator)
    contexto_corrente.definir(ctx)
    tentar
        processar(msg.corpo)                          // idempotência com chave (tenant_id, msg.id)
    finalmente
        contexto_corrente.remover()

// 6. Tarefa agendada para todos os tenants: contexto SISTEMA só enumera
funcao agendamento_diario(data_de_referencia)          // a data vem do disparo, não do relógio do job
    com ContextoTenant(SISTEMA, nulo, "agendador"):
        para cada t em tenants_que_permitem("job"):
            // um job por tenant, assinado com a chave do agendador e lido pelo mesmo consumir();
            // o id repetido faz a reexecução do laço não duplicar o fechamento
            publicar_como_sistema("jobs", tenant_id=t.id, ator="agendador",
                id=(t.id, "fechamento", data_de_referencia),
                corpo={tarefa: "fechamento", referencia: data_de_referencia})

// 7. Suporte: contexto CRUZADO explícito, curto e auditado
funcao acessar_como_suporte(operador, tenant_alvo, motivo)
    concessao = exigir concessao_valida(operador, tenant_alvo)    // escopo e prazo definidos
    ctx = ContextoTenant(CRUZADO, tenant_alvo, operador.id, motivo=motivo, expira_em=concessao.expira_em)
    auditar("suporte_entrou", operador.id, tenant_alvo, motivo)  // append-only, visível ao tenant
    retornar ctx
```

Teste de regressão mínimo para o vazamento:

```text
teste "contexto nao vaza entre requisicoes na mesma thread"
    pool = executor_com_1_thread()
    r1 = pool.executar(requisicao(tenant="A", falha=verdadeiro))   // lança erro no meio
    // lido dentro da thread do executor, sem definir contexto: a thread do teste estaria sempre vazia
    afirmar pool.executar(() => contexto_corrente.obter()) é nulo
    r2 = pool.executar(requisicao(tenant="B"))
    afirmar r2.tenant_observado == "B"
```

## Referências

**Livros**

- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024), cap. 4 "Onboarding and Identity" e cap. 6 "Tenant Authentication and Routing" — https://www.google.com/books/feeds/volumes?q=isbn:9781098140632 (abri apenas o registro de catálogo, com a descrição: decisões de projeto sobre armazenamento, isolamento, autenticação de tenants e construção de microsserviços; o texto dos capítulos deu 403 na editora) (não aberto: citado por conhecimento consolidado) — embasa: vinculação usuário-tenant na identidade, injeção do contexto de tenant nos serviços e roteamento por tenant; a regra é confirmada pelas fontes abertas abaixo (AWS SaaS Lens e whitepaper de identidade).

**Artigos/papers**

- Nenhum aberto. O tipo é coberto por livro, blog e sites/guias.

**Blogs**

- Sandeep Bhardwaj, "ThreadLocal pitfalls and context propagation in Java" — https://scalemind.dev/java/concurrency/threadlocal-pitfalls-and-context-propagation-in-java — embasa: armazenamento local à thread pertence à thread e não à requisição, vaza em threads reaproveitadas, não acompanha tarefas em outra thread, remoção em bloco de finalização, contexto explícito para dado crítico, teste com thread reutilizada.

**Sites/guias de referência**

- Microsoft, Azure Architecture Center, "Map requests to tenants in a multitenant solution" — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/map-requests — embasa: fontes de resolução (domínio, caminho, query, cabeçalho, claim, chave de API, certificado de cliente), limites de cada uma, proxy reverso, validação obrigatória mesmo quando o host indica o tenant, custo de resolução por requisição e cookie de sessão, migração de tenant e DNS.
- OWASP, Multi Tenant Security Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html — embasa: tenant do cliente apenas como seletor, falhar fechado, limpar contexto por requisição em workers e conexões reaproveitadas, contexto por transação, fila compartilhada não é fronteira de isolamento, re-estabelecer e autorizar no consumidor, chaves de cache com tenant, caminhos administrativos entre tenants explícitos e auditados, auditoria append-only.
- AWS Well-Architected Framework, SaaS Lens, "Identity and access management" — https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/identity-and-access-management.html — embasa: identidade de SaaS como vínculo usuário-tenant, tenant como construto de primeira classe no token, contexto levado entre serviços sem consulta adicional (a fonte repassa o próprio token; aqui vale a regra 15).
- AWS Whitepaper, SaaS Architecture Fundamentals, "SaaS identity" — https://docs.aws.amazon.com/whitepapers/latest/saas-architecture-fundamentals/saas-identity.html — embasa: token com usuário e tenant alimenta logs, métricas, medição e isolamento; evitar mapeamento usuário-tenant em mecanismo separado.
