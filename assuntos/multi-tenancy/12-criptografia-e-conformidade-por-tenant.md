---
assunto: multi-tenancy
topico: criptografia-e-conformidade-por-tenant
resumo: "Como resolver por tenant as exigências de contrato e regulação: chave por tenant, chave do cliente, descarte por destruição de chave, isolamento dedicado, evidências para auditoria e o efeito disso no modelo de tenancy e no custo."
quando_ler: "ao receber exigência de cliente regulado (chave própria, isolamento físico, questionário de segurança, auditoria) ou ao decidir se a plataforma terá camadas de isolamento por tenant"
relacionados: [multi-tenancy/01-fundamentos-e-modelos-de-tenancy, multi-tenancy/02-modelos-de-isolamento-de-dados, multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento, multi-tenancy/07-posicionamento-e-roteamento-de-tenants, multi-tenancy/08-ciclo-de-vida-do-tenant, multi-tenancy/13-antipadroes-e-evolucao-da-arquitetura-multi-tenant, seguranca-por-design, identidade-e-acesso, ciclo-de-vida-dos-dados, infraestrutura-e-runtime]
---
# Chaves, criptografia e exigências de conformidade por tenant

## Conceitos

**Isolamento lógico × criptográfico × físico.** Isolamento lógico é imposto por código e política (coluna de tenant, filtro de linha, schema). Isolamento criptográfico é imposto por chave: o texto cifrado de um tenant é ilegível sem a chave daquele tenant, mesmo que a camada lógica falhe. Isolamento físico (pilha, conta, rede ou hardware dedicados) é imposto pela infraestrutura. Cada nível reduz o raio de impacto de uma falha do nível anterior; nenhum substitui autorização correta. Os mecanismos de isolamento de dados estão em [02](./02-modelos-de-isolamento-de-dados.md) e a prevenção de vazamento em [04](./04-garantia-de-isolamento-e-prevencao-de-vazamento.md).

**Hierarquia de chaves (cifragem em envelope).** Cada objeto ou lote é cifrado por uma chave de dados (DEK) aleatória. Uma chave de proteção de chaves (KEK), de longa duração e não exportável em claro, cifra (“embrulha”) a DEK. Armazena-se o texto cifrado mais a DEK embrulhada. Uma KEK por tenant (ou por tenant e classe de dado) cria a fronteira criptográfica. Rotação da KEK reembrulha DEKs sem recifrar os dados. Algoritmos, rotação e custódia em geral: ver [seguranca-por-design](../seguranca-por-design/).

**Chave gerenciada pelo cliente (CMK/BYOK).** A KEK do tenant fica sob controle do cliente, em um serviço de chaves da conta ou do ambiente dele, e o provedor recebe apenas permissão de usar (cifrar, decifrar, gerar chave de dados), nunca de administrar, desabilitar ou apagar. Variantes: o cliente importa material de chave; o cliente hospeda a chave em equipamento próprio acessado por rede (maior latência e risco de disponibilidade). O valor para o cliente é o “botão vermelho” (revogar o acesso) e o registro de cada uso em log dele.

**Descarte por destruição de chave (crypto-shredding).** Se todo dado do tenant está cifrado sob chaves exclusivas dele, destruir essas chaves torna o dado irrecuperável em todas as cópias (réplicas, backups, logs de transação), sem precisar localizá-las. É o único meio realista de “apagar” dado em backups imutáveis. Direitos do titular e retenção: [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/).

**Isolamento exigido por contrato e regulação.** Vem de três fontes: setor do tenant (saúde, finanças, governo), localização do tenant (leis locais) e terceiros do provedor (seguradora de risco cibernético, auditores). O requisito chega como cláusula contratual, questionário de segurança ou item de auditoria, e quase sempre pede evidência, não apenas o controle.

**Fronteira de conformidade.** Grupo de tenants que compartilham as mesmas exigências, mapeado para um conjunto de recursos (pilha, assinatura, região) com políticas, acessos e processos próprios. Pode ser a plataforma inteira, um segmento ou um único tenant.

**Escopo deste tópico.** Federação de identidade e autenticação por tenant: [identidade-e-acesso](../identidade-e-acesso/). Segmentação de rede em geral: [infraestrutura-e-runtime](../infraestrutura-e-runtime/). Residência de dados como critério de posicionamento: [07](./07-posicionamento-e-roteamento-de-tenants.md). Aqui entram apenas como requisito de isolamento que influencia a decisão de arquitetura.

## Regras

1. **DEVE** levantar as exigências de isolamento, retenção, localização e acesso de pessoal de cada tenant antes de colocá-lo em ambiente compartilhado. Porque: migrar depois de assinado o contrato é caro e disruptivo; a verificação no onboarding evita isso.
2. **DEVE** tratar a chave por tenant como defesa em profundidade, nunca como substituta de autorização. Porque: quem tem credenciais de aplicação válidas obtém texto claro; a chave só limita o dano quando a camada lógica falha.
3. **DEVE** usar cifragem em envelope com KEK por tenant quando o requisito for isolamento criptográfico, descarte por destruição de chave ou revogação independente. Porque: sem chave exclusiva não há como revogar ou destruir um tenant sem afetar os demais.
4. **DEVE** impedir que a mesma chave de dados cifre dados de tenants diferentes. Porque: uma DEK compartilhada reintroduz a fronteira lógica dentro da camada criptográfica.
5. **DEVE** vincular o uso da chave ao contexto do tenant (contexto de cifragem autenticado, escopo de política por tenant). Porque: impede que um tenant, ou um bug de roteamento, decifre dado de outro mesmo dentro da mesma chave compartilhada.
6. **DEVE** conceder ao provedor, na chave do cliente, somente as operações de uso (cifrar, decifrar, gerar chave de dados, descrever). Porque: administrar, apagar ou alterar a política da chave dá ao provedor poderes que o cliente quer reter.
7. **DEVE** definir e publicar, por escrito, a semântica de revogação da chave do cliente: tempo máximo até o acesso cessar, comportamento da aplicação (erro explícito, não degradação silenciosa), e caminho de restauração. Porque: o cache de chaves determina quanto tempo o acesso persiste após a revogação, e o cliente baseia a decisão de risco nesse número.
8. **DEVE** tratar a perda ou destruição não intencional da chave como perda do dado, com salvaguardas operacionais: desabilitar primeiro (reversível), destruir após janela curta contada no prazo prometido, confirmação em duas etapas, alerta ao tenant. Porque: desabilitar tem volta, destruir não.
9. **DEVE** destruir a chave do tenant como parte da eliminação, no encerramento. Só a **obrigação de reter** (guarda legal, prazo contratual de recuperação, suspensão de descarte, disputa) adia; backup que ainda não expirou não adia. O que está sob obrigação é segregado antes sob chave própria, e a destruição alcança todas as cópias da chave (com raiz do cliente, a chave intermediária do provedor e as DEKs embrulhadas). As condições e os passos são os de [propagação da exclusão](../ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva.md). Porque: tornar ilegíveis backups e réplicas que ainda existem é a finalidade do descarte; depois que todos expiram, destruir a chave já não elimina nada.
10. **DEVE** produzir telemetria própria sobre uso de chave por tenant (decifrações, falhas, negações), mesmo quando o log do cliente existir. Porque: cache de chaves reduz a visibilidade no log do serviço de chaves.
11. **DEVE** definir a evidência de isolamento junto com o controle: inventário de armazenamentos que guardam dado do tenant, trilha de auditoria por tenant, resultado de testes de isolamento, configuração verificável. Porque: cliente e auditor pedem prova, e reconstruir evidência depois é inviável.
12. **DEVE** estar preparado para um tenant pedir auditoria de seus dados e para listar todos os locais onde dado dele pode estar: bancos, armazenamento de objetos, sistemas de identidade compartilhados, logs, data warehouse, caches, backups. Porque: o escopo de auditoria é o conjunto de armazenamentos, não só o banco principal.
13. **DEVE** testar o isolamento pelo mesmo caminho e papel usados em produção, inclusive restauração de um tenant a partir de backup multi-tenant. Porque: conexão privilegiada de teste esconde falhas reais.
14. **DEVERIA** adotar uma linha de base comum estrita para todos os tenants e acrescentar controles por segmento ou por tenant onde necessário. Porque: manter uma versão de controle por tenant não escala; o excedente deve ser a exceção.
15. **DEVERIA** oferecer as variantes de isolamento (chave própria, ambiente dedicado) como camadas de produto, com preço, e não como personalização caso a caso. Porque: sem camada comercial, os ambientes dedicados proliferam e o modelo degenera em silo completo.
16. **DEVERIA** exigir que ambientes dedicados rodem a mesma versão do produto que o ambiente compartilhado, gerenciados pelo mesmo plano de controle. Porque: ambiente dedicado vira clone do compartilhado e mantém a operação unificada.
17. **DEVERIA** registrar, por tenant, a classificação de requisitos (localização, acesso de pessoal, chave, retenção, nível de isolamento) como dado de configuração consultável pelo plano de controle. Porque: colocação, migração e auditoria dependem dele.
18. **DEVERIA** usar hierarquia com três níveis (chave do cliente, chave do tenant, chave de dados) quando o cliente fornecer a raiz. Porque: limita a quantidade de chamadas à chave do cliente e o raio de impacto, e evita cifrar volumes enormes sob uma única chave de dados.
19. **EVITAR** prometer “isolamento total” com base apenas em chave por tenant. Porque: a chave não protege contra credencial de aplicação válida, bug de autorização nem comprometimento do próprio serviço de chaves.
20. **EVITAR** chave por tenant para todos os tenants e todas as classes de dado por padrão. Porque: multiplica custo, chamadas de chave e complexidade operacional; aplique onde há requisito, risco ou camada de produto que o justifique.
21. **EVITAR** cache longo de chave do cliente sem mecanismo de invalidação. Porque: enfraquece o botão vermelho e contradiz a promessa feita ao cliente.
22. **EVITAR** acesso direto do cliente a bancos ou armazenamentos compartilhados. Porque: a exceção quebra o isolamento dos demais; ofereça API, exportação automatizada ou acesso delegado de escopo mínimo e prazo curto.
23. **EVITAR** colocar dado sensível em etiquetas, nomes de recurso ou logs de implantação. Porque: aparecem em relatórios de custo, histórico e logs.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Nenhum tenant exige controle criptográfico e há isolamento lógico verificado | Chave de plataforma por classe de dado, contexto de cifragem por tenant | Avance para a linha seguinte |
| Tenant ou segmento exige isolamento criptográfico, revogação ou descarte por chave | KEK por tenant em hierarquia de envelope, mantida pelo provedor | Mantenha chave compartilhada com contexto de cifragem |
| Cliente quer controlar a chave e poder cortar o acesso | Chave do cliente na raiz, permissão limitada a uso, cache curto com invalidação, telemetria própria | Chave do provedor por tenant (o cliente não obtém log nem botão vermelho próprios) |
| Cliente exige chave em equipamento dele | Aceite só se ele aceitar latência e risco de disponibilidade, com cache e desenho distribuído; preço de camada premium | Equipamento de chaves dedicado e operado pelo provedor, ou serviço de chaves em nuvem com certificação |
| Exigência é de localização ou soberania | Pilha ou partição por região; ver [07](./07-posicionamento-e-roteamento-de-tenants.md) | Posicionamento no ambiente compartilhado |
| Exigência restringe quem do provedor pode acessar (nacionalidade, habilitação) | Ambiente dedicado com hierarquia de acesso própria; se a identidade ou hierarquia compartilhada não permitir, diretório de identidade e hierarquia de recursos separados | Controle de acesso por grupo, privilégio sob demanda e registro no ambiente compartilhado |
| Exigência contratual de “instância dedicada” sem base regulatória | Negocie o requisito real (chave, rede, acesso) e atenda com a camada mais leve possível | Ambiente dedicado cobrado como camada premium |
| Poucos tenants com exigência estrita | Camada premium dedicada (pilha ou partição), mesma versão do compartilhado | Segmento compartilhado com controles adicionais |
| Muitos tenants no mesmo conjunto de exigências | Segmento (pilha de implantação, região, assinatura) com política comum | Linha de base comum para todos |
| Cliente quer eliminar o dado e há backups imutáveis | Destruição da chave do tenant já na eliminação, em dois passos, com o que está sob obrigação de reter segregado antes | Sem chave por tenant: apagar as cópias vivas, declarar o prazo de expiração dos backups e reaplicar a eliminação em todo restore |
| Tenant exige que os dados não sejam usados em agregação ou treino | Exclusão técnica do tenant dos pipelines analíticos e registro contratual | Dados agregados ou anonimizados, comunicados ao tenant |

> Nota (posição minoritária): parte da prática prefere uma chave compartilhada com contexto de cifragem e política por tenant, pelo custo menor, e reserva a chave por tenant para quem exige. Uma segunda corrente desconfia de chave hospedada no equipamento do cliente por causa da latência e da disponibilidade. A posição dominante adotada aqui: chave por tenant onde há requisito ou camada de produto, contexto de cifragem no restante, e chave do cliente em serviço de chaves gerenciado.

> Nota (limite de fonte): a recomendação de uma chave por tenant em conta central e o custo por chave vêm de material que não foi aberto integralmente; trate o custo como proporcional ao número de chaves e consulte a tabela de preços do provedor escolhido.

## Efeito no modelo de tenancy e no custo

- **Camadas de isolamento como produto.** O silo completo atende conformidade, elimina vizinho barulhento, simplifica a atribuição de custo e reduz o escopo de falhas, ao preço de escala, agilidade, onboarding mais pesado e monitoramento descentralizado. Por isso costuma ser oferecido como camada premium para poucos tenants, em geral sem anunciar como opção pública, para evitar que a maioria migre e o modelo vire silo total.
- **Híbrido seletivo.** Dedique só o que a exigência cobra (chave, banco, rede, pilha) e mantenha o resto compartilhado. Ver [01](./01-fundamentos-e-modelos-de-tenancy.md).
- **Custo adicional por exigência.** Chave por tenant: custo mensal por chave, chamadas ao serviço de chaves por operação e cache para conter o custo e a latência. Chave do cliente: instrumentação, suporte ao onboarding de chave, plano de incidente quando o cliente revoga ou perde a chave. Dedicação: capacidade ociosa, pipeline de implantação por ambiente, observabilidade agregada. Registre o custo incremental de cada camada e embuta-o no preço.
- **Custo de evidência.** Inventário de dados, retenção de logs, relatórios por tenant e respostas a questionários consomem pessoas e armazenamento; automatize.
- **Efeito sobre a evolução.** Cada ambiente dedicado multiplica o trabalho de migração de schema e versão ([09](./09-evolucao-de-schema-e-versoes-entre-tenants.md)) e de movimentação ([07](./07-posicionamento-e-roteamento-de-tenants.md)). Ao crescer o número de segmentos, exija mais automação para manter políticas, papéis e monitoramento consistentes.

## Evidências de isolamento para auditoria e clientes

| Evidência | O que demonstra | Como produzir |
|---|---|---|
| Inventário de armazenamentos por classe de dado | Escopo completo de onde dado do tenant existe | Catálogo mantido por classificação, atualizado no pipeline de entrega |
| Matriz de autorização testada | Operação entre tenants negada, operação no mesmo tenant permitida | Teste automatizado por tabela e por recurso, executado com o papel de produção |
| Descoberta de cobertura | Nenhuma tabela de tenant sem política de isolamento | Comparar o inventário esperado (derivado do schema) com as políticas ativas; falhar se faltar |
| Afirmação de papel | Caminho de requisição sem privilégio de contornar o isolamento | Teste que falha se o papel tiver bypass em ambiente implantado |
| Reuso de conexão | Contexto de tenant não vaza entre requisições | Executar requisições de dois tenants em conexão reaproveitada |
| Restauração por tenant | Backup multi-tenant restaura um tenant sem expor o outro; restauração não autorizada é rejeitada | Teste periódico com registro de origem, destino, motivo e resultado |
| Trilha de auditoria por tenant | Quem fez o quê, com contexto de tenant verificado no servidor | Log só de acréscimo, imutável ou com detecção de adulteração, leitura restrita ao escopo do tenant |
| Log de uso de chave | Cada decifração rastreável; revogação demonstrável | Log do serviço de chaves (do cliente e do provedor) mais telemetria própria |
| Configuração verificável | Controles ativos e sem desvio | Políticas como código e relatório de conformidade contínuo |
| Atestados de terceiros e questionário padronizado | Postura geral do provedor | Controles mapeados a um catálogo de controles de nuvem e a um questionário público de avaliação |

Regras de operação das evidências: acesso de administrador de tenant nunca dá acesso à auditoria da plataforma; cruzar tenants na auditoria exige autorização explícita de plataforma; negações entre tenants geram alerta, mas operação autorizada da plataforma não conta como violação; segredos e dados sensíveis ficam fora dos logs.

## Checklist

**Ao planejar**

- [ ] Mapeei, por tenant ou segmento, as exigências de localização, acesso de pessoal, retenção, chave e nível de isolamento.
- [ ] Defini as camadas de isolamento oferecidas (compartilhado, segmento, chave própria, dedicado) com preço e limite de quantidade.
- [ ] Decidi onde há chave por tenant e onde há contexto de cifragem em chave compartilhada.
- [ ] Desenhei a hierarquia de chaves (raiz, KEK por tenant, DEK) e o plano de rotação por reembrulho.
- [ ] Defini a semântica de revogação da chave do cliente, o tempo de cache e o comportamento da aplicação sem a chave.
- [ ] Defini o processo de descarte por destruição de chave e a janela de segurança: consulta de suspensões, segregação do que é retido, lista de todas as cópias da chave.
- [ ] Listei todos os armazenamentos com dado de tenant (bancos, objetos, logs, cache, analítico, backups).
- [ ] Planejei as evidências (inventário, testes, auditoria, log de uso de chave) junto com cada controle.
- [ ] Estimei o custo incremental de cada camada e o incluí no preço.
- [ ] Defini como o onboarding e o offboarding verificam e encerram cada exigência ([08](./08-ciclo-de-vida-do-tenant.md)).

**Ao revisar**

- [ ] Nenhuma chave de dados cifra dados de mais de um tenant onde a chave por tenant é prometida.
- [ ] O provedor não tem permissão de administrar, desabilitar ou apagar a chave do cliente.
- [ ] Revogar a chave do cliente produz erro explícito e é testado, inclusive com o cache ativo.
- [ ] A chave do tenant encerrado é destruída na eliminação, em todas as cópias, e nenhuma é destruída com obrigação de reter ainda vigente sobre dado não segregado.
- [ ] Tenant com chave destruída não recebe chave nova, nem por escrita atrasada nem por restore.
- [ ] Teste de isolamento usa o papel e a conexão de produção e cobre restauração por tenant.
- [ ] Tabelas novas entram classificadas e com política de isolamento (descoberta automática).
- [ ] Ambientes dedicados rodam a mesma versão do compartilhado e entram no plano de controle único.
- [ ] A promessa comercial de isolamento não excede o que o controle garante.
- [ ] Etiquetas, nomes de recurso e logs não contêm dado sensível.
- [ ] Acesso direto do cliente ao armazenamento compartilhado não existe; há API ou exportação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma única chave de plataforma para todos os tenants, prometida como “criptografia por tenant” | Chave por tenant em hierarquia de envelope, ou reformule a promessa para o que existe |
| Chave por tenant criada para todo o tenant e toda classe de dado sem requisito | Restrinja a quem exige, use contexto de cifragem no restante |
| Suposição de que não há requisitos de conformidade porque nenhum cliente pediu ainda | Adote linha de base de boas práticas e verificação contínua desde o início |
| Requisitos de cliente assumidos sem confirmar | Levante por escrito no onboarding e registre na configuração do tenant |
| Ambiente dedicado sob medida para cada cliente, com versão própria | Camada de produto, mesma versão, mesmo plano de controle |
| Provedor com permissão administrativa sobre a chave do cliente | Reduza a política às operações de uso |
| Cache de chave do cliente sem invalidação, revogação leva horas | TTL curto e verificação de autorização fora de banda para descartar chave em cache |
| Chave do tenant destruída com retenção legal ou suspensão ainda vigente sobre o dado | Segregue o que é retido sob chave própria antes de destruir |
| Chave do tenant encerrado mantida até o último backup expirar | Destrua na eliminação: só a obrigação de reter adia |
| Evidência montada na hora do questionário, com planilhas manuais | Evidência gerada continuamente pelo pipeline e pelo catálogo |
| Teste de isolamento rodando com conexão privilegiada | Testar com o papel, o pooling e o caminho de produção |
| Lista manual de tabelas de tenant para os testes | Derivar do schema ou exigir classificação de toda tabela nova |
| Administrador de tenant lendo a auditoria da plataforma | Separar papéis e escopo de leitura |
| Acesso direto do cliente ao banco compartilhado “só para esta integração” | API, exportação automatizada ou acesso delegado restrito |
| Tags com identificadores sensíveis do cliente | Usar identificador opaco |

## Exemplo agnóstico

Esquema neutro e pseudocódigo da hierarquia de chaves com raiz do cliente opcional.

```text
tabela tenant_requisitos
  tenant_id            PK
  nivel_isolamento     {compartilhado, segmento, dedicado}
  modo_chave           {plataforma, tenant, cliente}
  regiao_obrigatoria   texto nulo
  restricao_pessoal    texto nulo
  retencao_dias        inteiro
  versao_requisitos    inteiro

tabela tenant_chave
  tenant_id            FK
  versao               inteiro
  kek_ref              referência opaca no serviço de chaves
  origem               {plataforma, cliente}
  estado               {ativa, substituida, revogada, desabilitada, destruida}
                       -- substituida: versão anterior após rotação, ainda decifra
                       -- destruida: lápide permanente, impede criar chave nova para o tenant
  estado_anterior      para onde a anulação da ordem volta
  destruir_apos        timestamp nulo      -- janela curta entre desabilitar e destruir

função cifrar(tenant_id, classe, dado):
    chave = chave_ativa(tenant_id)                       -- só estado ativa; revogada, desabilitada ou destruída: erro,
                                                         -- nunca cria outra no lugar
    dek = gerar_chave_aleatoria()
    texto_cifrado = cifrar_autenticado(dek, dado, contexto={tenant_id, classe})
    dek_embrulhada = embrulhar(chave.kek_ref, dek, contexto={tenant_id, classe})
    emitir_telemetria("uso_chave", tenant_id, operacao="embrulhar")
    retornar {texto_cifrado, dek_embrulhada, chave.versao}

função decifrar(tenant_id, classe, pacote):
    chave = obter_chave(tenant_id, pacote.versao)
    se chave é nula ou chave.estado não em {ativa, substituida}: lançar ErroChaveIndisponivel(tenant_id)
    dek = cache_curto.obter(tenant_id, pacote.dek_embrulhada)
    se dek ausente:
        dek = desembrulhar(chave.kek_ref, pacote.dek_embrulhada, contexto={tenant_id, classe})
        cache_curto.guardar(tenant_id, pacote.dek_embrulhada, dek, ttl=TTL_REVOGACAO)
    emitir_telemetria("uso_chave", tenant_id, operacao="decifrar")
    retornar decifrar_autenticado(dek, pacote.texto_cifrado, contexto={tenant_id, classe})

função revogar(tenant_id):              -- chamada por evento do cliente ou verificação periódica
    marcar_estado(tenant_id, "revogada")
    cache_curto.invalidar_tenant(tenant_id)
    alertar(tenant_id)

função encerrar_chaves(ordem, tenant_id):   -- passo da remoção do tenant (tópico 08); repetível
    -- segue eliminar_por_chave de ciclo-de-vida-dos-dados/07, com escopo = tenant
    se há dado sob obrigação de reter: recifrar sob chave própria da obrigação e conferir a leitura
        -- não segregável: manter só o acesso bloqueado e adiar até a obrigação acabar
    para cada versão fora de {desabilitada, destruida}:          -- repetir não reinicia a janela
        guardar estado_anterior; marcar "desabilitada" com destruir_apos = agora + JANELA_CURTA
    cache_curto.invalidar_tenant(tenant_id)
    se a ordem foi anulada: voltar cada versão ao estado_anterior; retornar
    se agora < destruir_apos: retornar                           -- a próxima execução do job continua daqui
    repetir a consulta de suspensão de descarte                  -- houve suspensão nova: segregar de novo
    destruir todas as versões, réplicas e cópias de segurança da chave do tenant
        -- origem = cliente: destruir a chave intermediária do provedor e as DEKs embrulhadas
    marcar_estado(tenant_id, "destruida"); registrar conclusão e evidência
```

Evidência gerada por tenant: lista de armazenamentos, resultado do teste da matriz de autorização, log de uso de chave, registro de revogação e destruição com carimbo de tempo e ator.

## Referências

**Livros**

- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024), capítulo 9 (Tenant Isolation) — (não aberto: citado por conhecimento consolidado; as páginas da editora retornaram acesso negado) — embasa: isolamento como conceito transversal, silo e pool seletivos e camadas por perfil de tenant; confirmado nas páginas abertas do guia SaaS Lens abaixo.

**Artigos/papers**

- Nenhum artigo ou paper acadêmico foi aberto para este tópico.

**Blogs**

- WorkOS, Cryptographic key isolation in multi-tenant SaaS — https://workos.com/blog/cryptographic-key-isolation-multi-tenant-saas — embasa: isolamento criptográfico × lógico, cifragem em envelope com KEK por contexto, rotação por reembrulho, chave do cliente, revogação imediata por desabilitação, limites (credencial válida ainda obtém texto claro).
- DEV Community, resumo da palestra re:Invent 2025 sobre BYOK para SaaS corporativo — https://dev.to/kazuya_dev/aws-reinvent-2025-byok-the-key-to-meeting-enterprise-saas-security-demands-isv405-ao5 — embasa: permissões mínimas na chave do cliente, corretor de chaves em três níveis, efeito do cache sobre a revogação, perda de chave como perda de dado, telemetria própria, equipamento de chaves do cliente e seus riscos.

**Sites/guias de referência**

- OWASP, Multi Tenant Security Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html — embasa: chave por tenant quando há exigência de isolamento criptográfico, chave só destruída quando se pretende eliminar também as cópias cifradas por ela (backups, réplicas e registros sob guarda legal precisam ter saído da retenção), auditoria por tenant, testes de isolamento (papel, reuso de conexão, restauração por tenant, descoberta de cobertura).
- Microsoft, Azure Architecture Center, Architectural approaches for governance and compliance in multitenant solutions — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/governance-compliance — embasa: fronteiras de conformidade (compartilhada, segmentada, dedicada), linha de base comum mais controles por segmento, evidência de conformidade, restrição de pessoal, acesso do tenant aos dados, ciclo de vida, antipadrões.
- AWS Well-Architected, SaaS Lens, Silo isolation — https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/silo-isolation.html — embasa: silo para conformidade, prós e contras de custo e escala.
- AWS Well-Architected, SaaS Lens, Tier-based isolation — https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/tier-based-isolation.html — embasa: isolamento como camada de produto premium e mesma versão do ambiente compartilhado.
- Cloud Security Alliance, Cloud Controls Matrix — https://cloudsecurityalliance.org/research/cloud-controls-matrix — embasa: catálogo de controles em domínios (incluindo criptografia e gestão de chaves), questionário padronizado, responsabilidade compartilhada, mapeamento a outros padrões.
