---
assunto: identidade-e-acesso
topico: provisionamento-e-desprovisionamento
resumo: "Como sincronizar contas, grupos e atributos entre a fonte de verdade do cliente e o sistema (SCIM como exemplo): JIT versus sincronização antecipada, mapeamento de grupos para papéis, desprovisionamento com corte de sessões e credenciais, contas órfãs, reconciliação, idempotência e captura de domínio."
quando_ler: "ao oferecer integração com diretório corporativo de clientes B2B, ao implementar um endpoint de provisionamento, ao definir o que acontece quando alguém sai da empresa ou ao decidir entre criação no primeiro acesso e sincronização antecipada"
relacionados: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/02-modelagem-de-contas-e-identidades, identidade-e-acesso/05-recuperacao-de-conta-e-verificacao-de-contato, identidade-e-acesso/09-sessoes, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/13-autorizacao-delegada, identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/15-provedor-de-identidade-construir-ou-adotar, identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis, identidade-e-acesso/21-organizacoes-grupos-e-administracao-delegada, identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina, identidade-e-acesso/25-ciclo-de-vida-de-contas, identidade-e-acesso/27-acesso-privilegiado-e-governanca-de-acessos, integracao-e-legado, multi-tenancy, resiliencia-e-tolerancia-a-falhas]
---
# Provisionamento e desprovisionamento

## Conceitos

**Provisionamento** é manter, no sistema consumidor, o conjunto de contas, associações a organizações, grupos e atributos coerente com a **fonte autoritativa** de uma organização cliente (em geral o diretório corporativo ou o sistema de RH). **Desprovisionamento** é a metade que retira acesso: suspender ou remover a conta e, sobretudo, cortar tudo o que já foi concedido a ela. O problema que a técnica resolve é a divergência: a pessoa sai ou muda de função no diretório, e o sistema continua tratando-a como antes.

**Papéis na sincronização.** O *cliente de provisionamento* (o diretório ou o orquestrador de identidade do cliente) empurra mudanças. O *provedor de serviço* (o sistema que você constrói) expõe uma interface padronizada, recebe as mudanças e é o dono do que fazer com elas. A fronteira de responsabilidade importa: o protocolo move **estado de identidade**; ele não define o que o sistema faz com sessões, tokens e chaves já emitidos. Essa parte é sua.

**Ciclo joiner-mover-leaver.**

- *Entrada (joiner)*: pessoa passa a existir no diretório; a conta e a associação à organização são criadas, com atributos e grupos iniciais.
- *Movimentação (mover)*: mudança de departamento, cargo ou gestor altera atributos e grupos; as permissões derivadas devem mudar junto, inclusive **removendo** o que deixou de caber.
- *Saída (leaver)*: a pessoa é desativada no diretório; o acesso precisa cessar em minutos, não no próximo login nem na expiração natural da sessão.

**Modelos de provisionamento.**

- *Criação no primeiro acesso (just-in-time, JIT)*: a conta nasce quando a pessoa autentica pela primeira vez via logon único federado ([federação](./14-autenticacao-federada-e-logon-unico.md)). Os atributos chegam na asserção de login.
- *Sincronização antecipada (push)*: o cliente de provisionamento chama a interface do sistema para criar, atualizar e desativar contas e grupos independentemente de login.
- *Sincronização por consulta (pull)*: o sistema busca periodicamente na fonte. Aceitável como complemento de reconciliação; ruim como único mecanismo de saída por causa da latência.
- *Notificação de mudança*: a origem avisa que algo mudou e o destino consulta só o subconjunto relevante (útil quando o destino quer controlar a carga).

**Interface padronizada (SCIM como exemplo).** Define esquema comum para usuário e grupo e um protocolo REST. Pontos que moldam o desenho:

- O identificador interno (`id`) é **sempre emitido pelo provedor de serviço** e nunca enviado pelo cliente. O cliente guarda esse `id` e também pode mandar um `externalId`, seu identificador próprio, que serve para localizar o recurso sem manter tabela de mapeamento.
- `userName` é obrigatório e único; criar duplicado retorna conflito (409).
- `active` é o indicador administrativo de que a conta está ativa. Grande parte dos diretórios desativa com atualização parcial (`active=false`) em vez de excluir; o protocolo também prevê exclusão (DELETE), que o provedor pode implementar como remoção lógica.
- A pertinência a grupos é **somente leitura no usuário** e se altera pelo recurso de grupo; grupos podem ser aninhados, e a pertinência pode ser direta ou indireta.
- Atualização parcial é atômica (ou tudo ou nada), aplica operações em ordem, e `add` de valor já presente é inócuo. Substituição respeita a mutabilidade: atributo imutável com valor diferente é erro 400.
- Há versionamento por validador de entidade (condição de "só se a versão coincidir", falha 412), operações em lote opcionais e paginação por índice sem estado.

**Fonte autoritativa por atributo.** Cada atributo tem **um dono**. Nome, e-mail corporativo, cargo, gestor e situação de emprego pertencem ao diretório do cliente; preferências de idioma, foto escolhida pela pessoa e configurações de produto pertencem ao sistema. Sem essa declaração, push do diretório e edição local entram em disputa e o último a escrever vence ao acaso.

**Conta órfã.** Conta ativa no sistema sem correspondente ativo na fonte autoritativa: a pessoa saiu e a saída nunca chegou, o evento foi perdido, a conta foi criada por JIT e nunca removida, ou o vínculo com a fonte foi cortado. É o principal resíduo de risco do provisionamento.

**Domínio verificado e captura de contas.** O cliente prova controle de um domínio de e-mail (por registro de DNS, por exemplo). Com isso o sistema pode: (a) restringir quem entra com aquele domínio ao fluxo corporativo; (b) bloquear novos cadastros pessoais naquele domínio; (c) **capturar** contas pessoais pré-existentes cujo e-mail pertence ao domínio, migrando-as para a organização ou removendo seu acesso direto. Captura altera o dono efetivo da conta e é difícil de desfazer.

## Regras

1. **DEVE** tratar a fonte autoritativa do cliente como verdade sobre quem existe e está ativo, e o sistema como seguidor. Porque: dois donos do mesmo fato geram divergência permanente.
2. **DEVE** declarar, por atributo, quem é a fonte autoritativa e rejeitar ou ignorar escritas locais nos atributos geridos pelo diretório. Porque: sem dono único o valor oscila a cada sincronização.
3. **DEVE** emitir internamente o identificador da conta e guardar o identificador externo do cliente como atributo de correlação separado. Porque: o identificador do cliente pode mudar ou colidir entre clientes; o interno é estável.
4. **DEVE** escopar toda operação de provisionamento à organização da credencial usada: cada conexão tem credencial própria e só enxerga e altera contas da sua organização. Porque: credencial compartilhada permite um cliente criar ou desativar contas de outro ([multi-tenancy](../multi-tenancy/)).
5. **DEVE** autenticar a interface de provisionamento com credencial por conexão, rotacionável e revogável, sobre transporte cifrado, e registrar toda operação em trilha de auditoria. Porque: quem controla essa interface cria contas e concede acesso.
6. **DEVE** tratar a desativação como **evento de segurança**, não como atualização de campo: ao receber a desativação, executar a sequência completa de corte (regra 7) antes de considerar a saída concluída. Porque: marcar a conta como inativa não revoga credenciais já emitidas; o acesso vem da credencial que o cliente possui, não de nova consulta ao cadastro.
7. **DEVE** cortar, na desativação: sessões ativas daquela pessoa naquela organização, refresh tokens e tokens de acesso longos, chaves de API e tokens pessoais criados por ela, convites pendentes, e notificar aplicações dependentes para encerrar sessões próprias. Porque: cada um é um caminho de acesso independente ([sessões](./09-sessoes.md), [revogação](./11-renovacao-e-revogacao-de-credenciais.md), [chaves de API](./24-chaves-de-api-e-credenciais-de-maquina.md)).
8. **DEVE** verificar a conta e a associação a cada requisição de acesso que mude estado ou leia dado sensível, ou tornar curtos os tokens de acesso. Porque: se o corte depende só de revogação explícita e ela falha, o token vivo é a janela de exposição.
9. **DEVE** preferir desativar a excluir como primeira resposta à saída: preserva histórico, integridade referencial, auditoria e reativação; a exclusão definitiva vem depois, por política de retenção ([ciclo de vida de contas](./25-ciclo-de-vida-de-contas.md)). Porque: excluir de imediato quebra referências e destrói evidência.
10. **DEVE** transferir ou deixar sem dono, de forma explícita, os recursos da pessoa desativada (propriedade de documentos, chaves de integração, tarefas agendadas) antes ou junto do corte. Porque: recurso órfão com credencial viva sobrevive à pessoa.
11. **DEVE** tornar cada operação de provisionamento idempotente: criar algo que já existe com o mesmo identificador externo converge para o estado desejado (ou retorna conflito identificável que o cliente resolve), desativar o já desativado é sucesso, adicionar membro já presente não muda nada. Porque: o cliente reenvia após timeout e o mesmo evento chega duas vezes.
12. **DEVE** aplicar atualizações de forma ordenada ou comutativa: usar versão/validador de entidade ou carimbo de origem e descartar mudança mais antiga que o estado atual. Porque: eventos fora de ordem reativariam quem acabou de ser desativado.
13. **DEVE** responder com limitação de taxa explícita (código de espera com tempo de retentativa) quando sobrecarregado, em vez de aceitar e perder. Porque: clientes de provisionamento retentam com recuo e abandonam depois de um número finito de tentativas.
14. **DEVE** casar usuário já existente com o recebido por chave estável (identificador externo ou e-mail verificado do domínio verificado) antes de criar nova conta, e nunca vincular só por e-mail não verificado. Porque: duplicar fragmenta histórico; vincular por e-mail não verificado permite sequestro de conta ([modelagem de contas](./02-modelagem-de-contas-e-identidades.md)).
15. **DEVE** mapear grupos do diretório para papéis por uma **tabela de mapeamento por organização, configurável pelo administrador do cliente**, e nunca por nomes de grupo fixos no código. Porque: cada cliente nomeia grupos como quer; acoplar o produto a nomes de um cliente impede escalar.
16. **DEVE** tratar membros de grupo mapeado como concessão **derivada**, recalculada a cada sincronização, distinguível de concessão manual. Porque: ao sair do grupo, só o derivado deve ser removido; o manual precisa sobreviver e ser auditável.
17. **DEVE** definir o que acontece com a pessoa que fica **sem nenhum grupo mapeado**: acesso mínimo ou nenhum, nunca o último papel conhecido. Porque: "manter o que tinha" transforma remoção de grupo em no-op silencioso.
18. **DEVE**, quando a sincronização desligar o último administrador, cortar sessões e credenciais como em qualquer saída (regras 6 e 7) e reter só a remoção do papel: marcar a organização como "sem administrador ativo", alertar o contato de cobrança ou do domínio verificado e abrir a recuperação de [administração delegada](./21-organizacoes-grupos-e-administracao-delegada.md) (regra 40). Porque: manter o acesso para não ficar sem administrador deixa o ex-funcionário com o maior privilégio; o papel retido em associação suspensa não dá acesso.
19. **DEVE** exigir verificação de propriedade do domínio antes de habilitar qualquer regra baseada em domínio (restrição de login, bloqueio de cadastro pessoal, captura). Porque: sem prova, qualquer um reivindica o domínio alheio.
20. **DEVE** ao capturar contas pessoais existentes: avisar os usuários, dar prazo e caminho de migração de dados pessoais, revogar sessões e chaves da conta capturada, e exigir federação ativa antes. Porque: captura sem aviso destrói trabalho e confiança; sem federação, a conta capturada não tem como entrar.
21. **DEVERIA** oferecer sincronização antecipada (SCIM ou equivalente) como recurso de plano corporativo e manter a criação no primeiro acesso como caminho padrão simples. Porque: JIT cobre a entrada; só a sincronização antecipada cobre saída, movimentação e visibilidade prévia de quem existe.
22. **DEVERIA** reconciliar periodicamente (completo, não só incremental): comparar a lista de ativos da fonte com a do sistema e corrigir divergências, com limite de mudança por execução. Porque: eventos se perdem; a reconciliação é a rede de segurança.
23. **DEVERIA** persistir cada evento de provisionamento recebido (corpo, resultado, carimbo) antes de processá-lo, com fila e reprocessamento. Porque: permite retentar, auditar e provar ao cliente o horário exato da desativação.
24. **DEVERIA** permitir reativação com semântica clara: a conta volta ativa, mas **credenciais revogadas não voltam**; a pessoa reautentica e recebe as concessões derivadas do estado atual dos grupos. Porque: reativar com tokens antigos reabre acessos que o corte fechou.
25. **EVITAR** depender de expiração natural de sessão como mecanismo de saída. Porque: a janela vai de minutos a dias, conforme a configuração.
26. **EVITAR** excluir ou desativar em massa por causa de uma lista vazia ou truncada vinda da fonte. Porque: falha de exportação do cliente não é demissão coletiva (ver limite de mudança na decisão abaixo).
27. **EVITAR** guardar grupo ou papel dentro do atributo do usuário editável pela própria pessoa. Porque: permite autoconcessão.
28. **EVITAR** criar a conta por JIT com papel privilegiado derivado de atributo livre da asserção sem mapeamento controlado. Porque: o cliente (ou um atacante com acesso ao seu diretório) escolhe o papel.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Cliente pequeno, risco de acesso residual aceitável, sem exigência de grupos | Criação no primeiro acesso, sessões curtas, revisão de acesso periódica | Sincronização antecipada |
| Cliente exige saída automática, grupos do diretório, conformidade ou visibilidade de contas que nunca logaram | Sincronização antecipada com a interface padronizada | JIT mais processo manual documentado (com risco explícito) |
| Plataforma B2B com clientes de portes diversos | Combinar: JIT para o primeiro acesso, sincronização para o ciclo de vida, regra de convergência entre os dois | Apenas um dos dois |
| Diretório do cliente desativa por atualização de `active` | Tratar `active=false` como gatilho de corte completo | Tratar exclusão idêntica: mesmo corte |
| Cliente exclui definitivamente no diretório | Executar o corte, manter registro mínimo para auditoria e aplicar retenção | Desativar e reter |
| Ordem de eventos não é garantida | Comparar versão/carimbo e descartar o mais antigo; reconciliar | Fila ordenada por entidade |
| Sistema recebe push com baixa latência | Corte executado ao receber; reconciliação como segurança | Reduzir intervalo de polling para minutos e compensar com tokens curtos |
| Grupo do diretório mapeia para papel | Tabela de mapeamento por organização; papel derivado; padrão sem acesso | Papel manual atribuído por administrador |
| Pessoa em vários grupos mapeados com papéis diferentes | União das concessões aditivas (padrão); precedência explícita se houver papel exclusivo | Rejeitar configuração ambígua na hora de salvar o mapeamento |
| Atributo editável nos dois lados | Declarar um dono; o outro lado só lê | Se for inevitável, política documentada por atributo (último escritor por carimbo de origem) |
| Pessoa existente no sistema com mesmo e-mail do diretório | Vincular se o domínio é verificado e o e-mail é verificado; senão exigir confirmação pela própria pessoa | Criar conta separada e sinalizar duplicata ao administrador |
| Lista da fonte vem vazia ou reduz mais que o limite (por exemplo, mais de uma fração configurada da base) | Suspender a execução, alertar e exigir confirmação humana | Aplicar normalmente |
| Domínio verificado, cliente quer capturar contas pessoais | Ativar captura só com federação habilitada, aviso e prazo | Apenas bloquear novos cadastros pessoais |
| Chave de API ou token pessoal pertence à pessoa desativada | Desativar com a conta, ou transferir a um dono explícito antes | Manter por exceção com dono registrado e prazo |

> Nota (posição minoritária): parte da literatura de vendedores sustenta que JIT mais sessões curtas e verificação de autorização a cada requisição dispensa sincronização antecipada para clientes pequenos. A posição dominante é que só a sincronização cobre usuários que nunca mais autenticam e mudanças de grupo sem login; JIT sozinho é aceitável somente com o risco assumido.

> Nota (divergência de semântica): provedores de diretório diferem em **desativar** versus **excluir**. Não presuma um comportamento: implemente os dois caminhos com o mesmo corte.

## Checklist

**Ao planejar**

- [ ] Definir quais clientes terão JIT apenas e quais terão sincronização antecipada, e o critério de oferta.
- [ ] Listar atributos e declarar a fonte autoritativa de cada um.
- [ ] Modelar `id` interno, identificador externo do cliente e associação (usuário, organização) com estado e origem (manual, JIT, sincronizada).
- [ ] Desenhar a tabela de mapeamento grupo-para-papel por organização, com padrão seguro para quem não casa com nada.
- [ ] Enumerar **todos** os caminhos de acesso a cortar na saída (sessões, refresh, tokens longos, chaves, convites, aplicações satélite, tarefas agendadas) e o responsável por cada um.
- [ ] Definir latência-alvo de corte (por exemplo, em minutos) e como medi-la.
- [ ] Definir política de desativar versus excluir, retenção e reativação.
- [ ] Especificar idempotência, ordenação, limites de taxa, fila e reprocessamento.
- [ ] Planejar reconciliação periódica e limite de mudança por execução.
- [ ] Planejar verificação de domínio, bloqueio de cadastro pessoal e, se houver, captura (com aviso, prazo e migração).
- [ ] Definir o que ocorre ao desativar o último administrador (acesso cortado, papel retido, recuperação aberta) e o dono de recursos.
- [ ] Definir autenticação, rotação e escopo da credencial de cada conexão.

**Ao revisar**

- [ ] A desativação executa corte completo ou só grava `active=false`?
- [ ] Reenviar a mesma criação, desativação ou adição de membro não duplica nem falha?
- [ ] Evento antigo chegando depois de um novo não reativa nem sobrescreve?
- [ ] Remover alguém de um grupo mapeado retira o papel derivado e preserva o manual?
- [ ] Pessoa sem grupo mapeado fica com acesso mínimo?
- [ ] Credencial de uma conexão não alcança contas de outra organização?
- [ ] Há teste de ponta a ponta: desativa no diretório, mede o tempo até a primeira requisição negada com token antigo.
- [ ] Reconciliação detecta contas ativas sem correspondente e relata divergência por organização?
- [ ] Lista vazia ou truncada da fonte não derruba a base?
- [ ] Captura de domínio exige domínio verificado e federação ativa?
- [ ] Toda operação deixa registro de auditoria com origem, ator e resultado?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Handler de desativação só atualiza o campo de situação | Disparar o corte completo (sessões, refresh, chaves, convites) |
| Ex-funcionário continua acessando por dias até a sessão expirar | Corte ativo na desativação; verificação de associação por requisição; tokens curtos |
| Conta criada por JIT nunca é removida e ninguém sabe quantas existem | Sincronização antecipada ou reconciliação periódica; relatório de contas sem vínculo ativo |
| Nomes de grupo de um cliente específico no código | Tabela de mapeamento por organização, editável pelo administrador do cliente |
| Mapeamento "mantém papel anterior" quando o grupo some | Papel derivado recalculado; sem grupo, acesso mínimo |
| Duas contas para a mesma pessoa após entrada por JIT e por convite | Casar por identificador estável e e-mail verificado antes de criar |
| Vinculação automática por e-mail não verificado | Exigir domínio e e-mail verificados, ou confirmação da própria pessoa |
| Atributo editável pelo usuário e sobrescrito pelo diretório (ou vice-versa) | Fonte autoritativa por atributo; o outro lado somente lê |
| Reenvio de criação gera segunda conta ou erro 500 | Idempotência por identificador externo; conflito identificável |
| Evento atrasado reativa conta já desativada | Versão ou carimbo de origem; descartar o mais antigo |
| Endpoint de provisionamento com uma credencial única para todos os clientes | Credencial por conexão, escopada à organização, rotacionável |
| Exclusão definitiva imediata na saída | Desativar, cortar, transferir recursos, excluir pela política de retenção |
| Chave de API de pessoa desligada continua funcionando | Vínculo explícito pessoa-credencial; desativar junto ou transferir a dono registrado |
| Fonte devolve lista vazia e o sistema desativa todos | Limite de mudança por execução e confirmação humana |
| Captura de domínio ativada sem aviso e sem federação | Aviso, prazo, migração e federação obrigatória antes |
| Provisionamento só por consulta periódica com intervalo de horas | Push como principal; consulta como reconciliação; reduzir a janela |
| Último administrador removido por sincronização, ou mantido com acesso para evitar isso | Cortar o acesso, reter só o papel, marcar a organização e abrir a recuperação |
| Fila de eventos sem registro; ninguém prova quando a saída foi processada | Persistir evento e resultado com carimbo; trilha de auditoria |

## Exemplo agnóstico

Fluxo de saída com corte completo, idempotência e ordenação. Pseudocódigo neutro.

```
-- esquema neutro
conta(id_interno, id_externo, org_id, situacao, versao_origem, versao_grupos, origem, origem_do_corte, atualizada_em)
     -- UNIQUE (org_id, id_externo); id_interno nulo = lápide de quem saiu antes de ser criado
associacao(conta_id, org_id, situacao, papeis_derivados, papeis_manuais)
mapeamento_grupo(org_id, id_grupo_externo, papel)
evento_prov(id, org_id, id_externo, tipo, versao_origem, recebido_em, resultado)
credencial(id, dono_conta_id, tipo, estado)   -- sessão, refresh, chave, token pessoal

funcao aplicar_desativacao(org_id, id_externo, versao_origem):
    registrar evento_prov(...)                       -- antes de processar
    transação:
        conta = buscar para atualizar por (org_id, id_externo)      -- trava; evento paralelo espera
        se conta nao existe:
            gravar lápide (org_id, id_externo, versao_origem, situacao = "desativada")
            retornar OK                              -- criação mais antiga que chegue depois é descartada
        se versao_origem < conta.versao_origem: retornar OK   -- evento antigo, descarta
        -- versão igual: reaplica (idempotente); entre ativar e desativar com a mesma versão, desativar vence
        conta.versao_origem = versao_origem
        cortar(conta, org_id, "fonte")
        registrar resultado e horário do corte

funcao cortar(conta, org_id, origem_do_corte):       -- sempre dentro da transação de quem chama
    conta.situacao = "desativada"; conta.origem_do_corte = origem_do_corte; conta.atualizada_em = agora()
    travar organizacao(org_id)                       -- duas saídas simultâneas não erram a contagem
    ultimo = conta é administradora ativa e contar_administradores_ativos(org_id) == 1
    associacao(conta, org_id).situacao = "suspensa"  -- nega na próxima requisição, também ao último administrador
    associacao.papeis_derivados = ultimo ? { administrador } : {}      -- papel retido, sem efeito enquanto suspensa
    revogar todas credencial onde dono_conta_id = conta.id e org = org_id
    cancelar convites pendentes emitidos por conta
    marcar recursos de conta como "sem dono: atribuir" (fila para o administrador)
    se ultimo:
        organizacao.sem_administrador_ativo = true
        inserir na caixa de saída "organizacao_sem_administrador"      -- alerta ao contato e recuperação (tópico 21)
    inserir na caixa de saída "conta_desativada"     -- aplicações dependentes encerram sessões; entrega repetida até confirmar

funcao aplicar_sincronizacao_grupos(org_id, id_externo, grupos_externos, versao_grupos):
    transação:
        conta = buscar para atualizar por (org_id, id_externo); se nao existe ou é lápide: retornar OK
        se versao_grupos < conta.versao_grupos: retornar OK   -- versão própria: não se compara com a da conta
        se conta.situacao == "desativada": retornar OK        -- não mexe no papel retido
        conta.versao_grupos = versao_grupos
        desejado = { mapeamento_grupo[org_id, g].papel para g em grupos_externos se existe }
        associacao.papeis_derivados = desejado       -- substitui, não acumula
        -- papeis_manuais não são tocados
        se desejado vazio e papeis_manuais vazio: associacao.situacao = "sem_acesso"

funcao reconciliar(org_id):
    inicio = agora()
    ativos_fonte = listar_ativos_da_fonte(org_id)    -- paginado; falha em qualquer página: parar
    ativos_local = contas ativas da org com origem "sincronizada" ou "jit"
    orfas = contas de (ativos_local - ativos_fonte) com atualizada_em < inicio - folga
                                                     -- quem mudou durante a listagem fica para a próxima execução
    se tamanho(orfas) > limite_percentual * tamanho(ativos_local):
        alertar e parar                               -- lista suspeita
    senão: para cada orfa, em transação:
        reler com trava; se ainda ativa e atualizada_em < inicio - folga:
            cortar(orfa, org_id, "reconciliacao")     -- versao_origem fica como está: é da fonte, não do relógio local
    para cada falta em (ativos_fonte - ativos_local):
        criar ou reativar conta (idempotente), exceto se houver corte da fonte ou lápide com versão igual ou maior

-- criar_conta e atualizar_conta seguem a mesma ordem: travar, comparar versao_origem (inclusive da lápide), gravar

funcao autorizar_requisicao(token):
    sessao = validar(token)
    se associacao(sessao.conta, sessao.org).situacao != "ativa": negar
```

## Referências

**Livros**

- Yvonne Wilson, Abhishek Hingnikar, *Solving Identity Management in Modern Applications*, Apress (2ª ed.), capítulos sobre provisionamento de contas e SCIM — https://www.google.com/books/feeds/volumes?q=Solving+Identity+Management+in+Modern+Applications+Wilson+Hingnikar (apenas metadados abertos; o texto não pôde ser lido, pois a prévia exigiu verificação anti-robô) (não aberto: citado por conhecimento consolidado) — embasa: papel do provisionamento de contas ao lado de autenticação e autorização; regras confirmadas pelas RFCs e fontes abaixo.

**Artigos/papers**

- IETF, RFC 7642, *SCIM: Definitions, Overview, Concepts, and Requirements* — https://datatracker.ietf.org/doc/html/rfc7642 — embasa: gatilhos de entrada/movimentação/saída, modelos push, pull e JIT, requisitos de auditoria e segurança.
- IETF, RFC 7643, *SCIM: Core Schema* — https://datatracker.ietf.org/doc/html/rfc7643 — embasa: `id` emitido pelo provedor, `externalId` do cliente, `active`, mutabilidade, grupos (direto/indireto, aninhados, alteração pelo recurso de grupo).
- IETF, RFC 7644, *SCIM: Protocol* — https://datatracker.ietf.org/doc/html/rfc7644 — embasa: operações, conflito 409, PATCH atômico e ordenado, DELETE e conflito de unicidade após exclusão, lote com falha parcial, validador de versão (412), segurança de transporte e credenciais.

**Blogs**

- WorkOS, *What happens if your app doesn't act on SCIM deprovisioning* — https://workos.com/blog/scim-deprovisioning-promise-your-app-breaks — embasa: `active=false` não revoga sessões, refresh tokens e chaves; latência de polling; desativar versus excluir.
- WorkOS, *How SCIM deprovisioning works* — https://workos.com/blog/how-scim-deprovisioning-works — embasa: provedores de diretório divergem entre desativar e excluir; remoção de grupos; eventos ordenados; registros para conformidade.
- Okta, *Inbound SCIM for Customer Identity Cloud is now Generally Available* — https://www.okta.com/blog/product-innovation/inbound-scim-for-okta-customer-identity-cloud-is-now-generally-available/ — embasa: desativação encerra sessões, revoga refresh tokens e aciona logout para aplicações; endpoint e credencial dedicados por cliente.

**Sites/guias de referência**

- Okta Developer, *SCIM concepts* — https://developer.okta.com/docs/concepts/scim/ — embasa: desativação por `active=false` sem DELETE, reativação, casamento de usuários existentes, limite de taxa com retentativa e recuo.
- Auth0, *Intro to IAM: SCIM provisioning vs just-in-time* — https://auth0.com/intro-to-iam/scim-provisioning-vs-just-in-time — embasa: quando JIT basta, seus limites de desprovisionamento e de grupos, combinação dos dois.
- scim.cloud — https://scim.cloud/ — embasa: escopo do padrão (esquema de usuário e grupo mais protocolo REST), extensões de eventos e paginação por cursor.
- Postman Learning Center, *Enable domain capture* — https://learning.postman.com/docs/administration/domain-verification-and-capture/enable-domain-capture — embasa: verificação de domínio, captura de novos e existentes, revogação de sessões e chaves, exigência de federação.
