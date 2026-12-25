---
assunto: multi-tenancy
topico: garantia-de-isolamento-e-prevencao-de-vazamento
resumo: "Como impedir por construção que um tenant leia ou altere dados de outro: escopo obrigatório, políticas no armazenamento, credenciais restritas, fechamento dos pontos de vazamento e verificação contínua."
quando_ler: "ao desenhar a camada de acesso a dados de um sistema com tenants compartilhando infraestrutura, ao adicionar cache, busca, arquivos, logs ou exportações, ou ao montar testes de isolamento"
relacionados: [multi-tenancy/01-fundamentos-e-modelos-de-tenancy, multi-tenancy/02-modelos-de-isolamento-de-dados, multi-tenancy/03-resolucao-e-propagacao-do-contexto-de-tenant, multi-tenancy/05-noisy-neighbor, multi-tenancy/12-criptografia-e-conformidade-por-tenant, multi-tenancy/13-antipadroes-e-evolucao-da-arquitetura-multi-tenant, seguranca-por-design, identidade-e-acesso, testes-e-qualidade, erros-e-validacao]
---
# Garantia do isolamento e prevenção de vazamento entre tenants

## Conceitos

**Isolamento de tenant** é o conjunto de mecanismos que usam o contexto do tenant corrente para limitar quais recursos são acessíveis, para todos os usuários desse tenant. É distinto de autenticação e autorização: um usuário pode estar autenticado e autorizado e ainda assim alcançar recurso de outro tenant, se nada no sistema amarrar o acesso ao tenant. Papéis dentro do tenant são tema de [identidade-e-acesso](../identidade-e-acesso/); aqui o assunto é a fronteira entre tenants.

**Por construção, não por disciplina.** Um sistema em que cada desenvolvedor lembra de escrever o filtro de tenant em cada consulta é isolado apenas de forma provável. O objetivo é isolamento em que esquecer o filtro produza erro ou resultado vazio, nunca dados de outro tenant. Três princípios sustentam isso:

1. **Negar por padrão.** Sem contexto de tenant válido, a operação falha. Nunca cai para consulta sem escopo.
2. **Ponto de estrangulamento.** O escopo é aplicado em uma fronteira que todo acesso a dado de tenant atravessa (camada de acesso a dados, política no armazenamento, credencial emitida), não espalhado pelo código de negócio.
3. **Defesa em profundidade.** Pelo menos duas camadas independentes (aplicação e armazenamento) aplicam o escopo. Falha de uma não expõe dados.

**Camadas de enforcement**

| Camada | Mecanismo | O que protege | Ponto fraco |
|---|---|---|---|
| Aplicação | filtro automático injetado pela camada de acesso a dados; rejeição se faltar contexto | consultas feitas pelo caminho normal | consulta bruta, relatório, job e script fogem dele |
| Armazenamento | política de segurança em nível de linha, com a condição `tenant_id = contexto da sessão` | qualquer consulta pela conexão de aplicação, inclusive a bruta | papel privilegiado ou dono da tabela ignora a política; contexto vazado entre requisições; quem controla o texto da consulta pode redefinir o contexto da sessão |
| Credencial | papel ou token que só alcança recursos do tenant, emitido em runtime por requisição | recursos fora do banco relacional: objetos, filas, bancos dedicados | emissão com escopo largo demais; reutilização de credencial entre tenants |
| Infraestrutura | recursos dedicados (silo) por tenant | o modelo inteiro, por separação física | custo e operação; ver [01](./01-fundamentos-e-modelos-de-tenancy.md) e [02](./02-modelos-de-isolamento-de-dados.md) |

**Origem do contexto.** O contexto do tenant vem de identidade verificada no servidor e da relação atual entre o principal e o tenant. Identificadores enviados pelo cliente (cabeçalho, parâmetro, corpo, mensagem em fila) são apenas seletores a validar. Resolução e propagação estão em [03](./03-resolucao-e-propagacao-do-contexto-de-tenant.md); este tópico parte do contexto já resolvido e cuida de aplicá-lo.

**Pontos de vazamento fora do banco principal.** Cache, índice de busca, armazenamento de arquivos e URLs assinadas, logs e traces, mensagens de erro, exportações e relatórios, fila e jobs assíncronos, consultas brutas, referência direta a identificador alheio, e canais laterais (tempo de resposta, contagem, mensagem diferente para "não existe" e "proibido", unicidade global). Cada um é uma segunda fronteira de isolamento e exige controle próprio.

## Regras

1. **DEVE** negar por padrão: sem contexto de tenant verificado, a camada de acesso a dados lança erro e não executa a operação. Porque: um fallback para consulta sem escopo transforma um bug de propagação em vazamento total.
2. **DEVE** aplicar o escopo de tenant em um único ponto da camada de acesso a dados (filtro automático em leitura, preenchimento e verificação do tenant em escrita), nunca por convenção em cada consulta. Porque: o que depende de lembrança humana será esquecido.
3. **DEVE** ter, para dados em tabelas compartilhadas, uma segunda camada no armazenamento (política em nível de linha) além do filtro da aplicação. Porque: o filtro de aplicação não alcança consulta bruta escrita pela equipe, script, migração ou ferramenta de suporte. A política por variável de sessão protege contra esquecimento de filtro, não contra consulta hostil: pressupõe que só o código da aplicação define a variável. Texto de consulta controlado por terceiro pede papel de banco por tenant; contra injeção vale consulta parametrizada (ver [segurança por design](../seguranca-por-design/)).
4. **DEVE** fazer a política do armazenamento falhar fechada: se o contexto de tenant da sessão estiver ausente, a leitura do parâmetro gera erro (ou compara com valor impossível), nunca retorna tudo. Porque: parâmetro ausente que vira nulo pode virar "sem restrição" conforme a expressão.
5. **DEVE** conectar a aplicação ao banco com papel sem privilégio de administrador e sem permissão de ignorar políticas, e forçar a política também para o dono das tabelas. Porque: superusuário, papéis com atributo de bypass e (por padrão) o dono da tabela ignoram a política, e a política passa a ser decorativa.
6. **DEVE** verificar o papel realmente implantado, não só o declarado na configuração, em teste automatizado do ambiente. Porque: o desvio entre o papel declarado e o real é a causa típica de política que "existe" mas não age.
7. **DEVE** escopar o contexto de tenant da sessão de banco à transação (valor local à transação) e restabelecê-lo a cada transação, devolvendo a conexão ao pool limpa. Porque: valor definido na sessão sobrevive no pool e a requisição seguinte, de outro tenant, herda o contexto anterior.
8. **DEVE** escrever políticas com duas cláusulas: uma de visibilidade (linhas existentes) e outra de verificação de escrita (linhas novas ou alteradas) amarradas ao tenant. Porque: sem verificação de escrita, um tenant pode inserir ou mover linhas para outro tenant.
9. **DEVE** incluir o tenant na chave de todo valor de cache cujo conteúdo ou autorização varia por tenant, e classificar cada valor em cache como global, por tenant ou por usuário. Porque: chave sem tenant serve a resposta do tenant A ao tenant B.
10. **DEVE** autorizar a requisição antes de ler uma entrada de cache protegida. Porque: separar chaves não substitui autorização.
11. **DEVE** isolar índices de busca por tenant (índice, partição ou filtro obrigatório injetado no servidor de busca, nunca montado pelo cliente) e aplicar o mesmo escopo a sugestões, facetas e contagens. Porque: busca textual compartilhada é o vazamento mais comum fora do banco principal.
12. **DEVE** tratar arquivos e objetos com chaves ou contêineres por tenant, autorizar tenant, objeto e operação antes de upload, download, exclusão ou emissão de URL assinada, e emitir URLs de um objeto, uma operação e validade curta. Porque: prefixo de nome não é fronteira de autorização, e URL assinada vale para quem a possuir.
13. **DEVE** validar identificadores de tenant e de caminho contra formato canônico em lista de permissão (sem `..`, separadores ou caminho absoluto) e, ao apagar por prefixo, usar prefixo exato terminado em separador. Porque: o prefixo `t1` também casa `t10`.
14. **DEVE** buscar todo recurso por tenant e identificador juntos, e responder "não encontrado" (não "proibido") para recurso de outro tenant. Porque: identificador opaco reduz enumeração mas não é controle de acesso, e a resposta "proibido" confirma que o recurso existe.
15. **DEVE** emitir credenciais de acesso a recursos auxiliares (objetos, filas, bancos dedicados, APIs internas) em runtime, com escopo restrito ao tenant da requisição e vida curta, por um componente central de emissão. Porque: credencial de serviço com acesso a tudo anula o isolamento no momento em que o código esquece de filtrar.
16. **DEVE** vincular credenciais de API de tenant a um conjunto explícito de tenants, ambientes e permissões, gerá-las com aleatoriedade criptográfica forte, exibir uma vez e guardar só o hash. Porque: credencial que alcança mais de um tenant torna o comprometimento de um cliente em incidente multi-tenant.
17. **DEVE** gravar o tenant verificado e o ator em logs, auditoria e traces, e aplicar escopo de tenant na leitura desses dados (inclusive em painel de observabilidade compartilhado). Porque: log central sem controle de leitura é um repositório cross-tenant.
18. **DEVE** manter qualquer acesso cross-tenant legítimo (suporte, operação, analítica global) em caminho explícito, separadamente autorizado, com identidade própria de privilégio mínimo e auditoria. Porque: exceção implícita ao escopo vira vulnerabilidade permanente.
19. **DEVE** tratar consulta bruta, relatório ad hoc, exportação e carga em lote como rotas de fuga: passam pelo mesmo ponto de estrangulamento ou executam sob papel sujeito às políticas. Porque: são os caminhos que desviam do filtro automático.
20. **DEVE** testar isolamento de forma automatizada e contínua (ver Decisões e Checklist), usando o mesmo papel de banco, caminho de conexão e modo de pool da produção. Porque: teste com conexão privilegiada esconde exatamente as falhas reais.
21. **DEVE** classificar toda tabela nova como por tenant, compartilhada intencionalmente ou isolada de outra forma, e barrar a mudança de esquema que não classifique. Porque: a tabela esquecida é a que vaza.
22. **DEVERIA** colocar o tenant em chaves compostas e índices de tabelas por tenant (tenant primeiro), e restrições de unicidade escopadas ao tenant. Porque: garante a associação a cada linha, melhora a seletividade das consultas filtradas e elimina o canal lateral de unicidade global.
23. **DEVERIA** fazer jobs, consumidores de fila e tarefas agendadas restabelecerem o contexto de tenant a partir de campo assinado ou verificado na mensagem e falharem se ele faltar. Porque: processamento assíncrono é onde o contexto da requisição se perde.
24. **DEVERIA** monitorar e alertar tentativas de acesso cross-tenant negadas e falhas dos controles de isolamento. Porque: tentativa negada é sinal de bug de propagação ou de ataque, e ambos pedem investigação.
25. **DEVERIA** manter canários: tenants sintéticos com dados marcadores reconhecíveis, cujo aparecimento em qualquer resposta, log, índice ou exportação de outro tenant dispara alerta. Porque: detecta vazamento em produção que testes de pré-produção não pegaram. Prática sem fonte aberta neste tópico.
26. **EVITAR** confiar em ORM ou filtro de aplicação como única barreira. Porque: gravação em lote, instruções de baixo nível e SQL bruto frequentemente fogem dele.
27. **EVITAR** políticas de linha que consultam outras tabelas. Porque: custam desempenho e, sob certos níveis de isolamento de transação, podem enxergar estado antigo e vazar; prefira condição sobre a própria linha, com tenant em toda tabela.
28. **EVITAR** funções e visões com privilégio do definidor em consultas de tenant sem reaplicar o escopo dentro delas; quando o motor permitir, defina a visão para usar as permissões e políticas de quem consulta. Porque: por padrão rodam com as políticas do dono, e uma visão de relatório criada pelo papel de migração pode devolver linhas de todos os tenants.
29. **EVITAR** mensagens de erro, tempos de resposta e contagens que distingam "não existe" de "existe em outro tenant". Porque: revelam a existência de dados alheios (a forma geral das mensagens está em [erros-e-validacao](../erros-e-validacao/)).
30. **EVITAR** identificadores sequenciais expostos como única proteção, ou aleatórios como proteção suficiente. Porque: o controle é o escopo na busca, o formato do identificador só reduz enumeração.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dados de vários tenants na mesma tabela | Filtro automático na aplicação **e** política no armazenamento, papel de aplicação sem bypass, política forçada ao dono | Se modelo é banco ou instância dedicada por tenant, a fronteira é a credencial e a rede: restrinja credencial ao banco do tenant |
| O texto da consulta é controlado por cliente ou terceiro (relatório com consulta livre, acesso direto ao banco) | Papel de banco por tenant, com a política comparando o papel corrente, sem permissão de trocar de papel; variável de sessão não serve, porque quem escreve a consulta a redefine | Se só a equipe escreve consulta bruta, política por variável de sessão com papel sem bypass |
| Escrita por tenant em tabelas compartilhadas | Política com verificação de escrita e preenchimento automático do tenant pelo contexto (o cliente nunca informa o tenant no corpo) | Rejeite o campo de tenant vindo do cliente |
| Pool de conexões em modo que reaproveita sessão entre requisições | Contexto local à transação, reposto a cada transação; teste com requisições alternadas | Se o contexto não puder ser local à transação, use papel por tenant com conexão dedicada |
| Número de tenants é grande (milhares) | Contexto local à transação com um único papel de aplicação, desde que só o código da aplicação escreva as consultas | Papel de banco por tenant para poucos tenants de alto valor e obrigatório para quem tem acesso direto; o custo de gestão de papéis cresce linearmente |
| Acesso a objetos, filas ou recursos nativos de nuvem | Credencial com escopo do tenant emitida em runtime por componente central, vida curta | Prefixos validados no código apenas como camada extra, jamais como única |
| Cache compartilhado entre tenants | Chave com tenant, namespace global explícito para o que é idêntico, autorização antes da leitura | Cache dedicado por tenant quando a exigência é isolamento físico |
| Índice de busca compartilhado | Filtro de tenant injetado no servidor, sem permitir remoção pelo cliente | Índice por tenant se o filtro não puder ser garantido ou para tenants grandes |
| Exigência contratual ou regulatória de isolamento forte | Silo (banco ou implantação dedicada) para esse tenant; ver [01](./01-fundamentos-e-modelos-de-tenancy.md), [02](./02-modelos-de-isolamento-de-dados.md), [12](./12-criptografia-e-conformidade-por-tenant.md) | Pool com camadas acima |
| Operador ou suporte precisa ver dados de tenant | Caminho de acesso explícito, autorizado por motivo, com auditoria e, se possível, consentimento do tenant | Sem exceção, nenhum acesso cross-tenant |
| Há política que precisa consultar outra tabela | Replique o tenant na tabela consultada ou use função isolada cuidadosamente revisada | Aceite o custo com teste de concorrência |

> Nota (posição minoritária): parte da literatura trata a política de linha no armazenamento como opcional quando a camada de acesso a dados é única e bem testada, por custo de desempenho e complexidade operacional. A posição dominante em guias de segurança e de arquitetura é combinar as duas camadas, porque o custo de um vazamento é desproporcional e a política cobre exatamente as rotas que o filtro de aplicação não vê.

> Nota (posição minoritária): o guia de segurança de referência observa que uma coluna literal de tenant não é exigida por toda arquitetura; o requisito é uma associação aplicável de cada dado ao tenant. Neste tópico adota-se a coluna explícita como padrão para tabelas compartilhadas, por ser a forma mais simples de aplicar e verificar.

### Como tornar impossível esquecer o filtro

1. Camada de acesso a dados única; código de negócio não executa consulta fora dela.
2. A camada exige contexto de tenant para construir qualquer consulta (tipo ou parâmetro obrigatório, não opcional).
3. Escrita preenche o tenant pelo contexto e rejeita registro com tenant divergente.
4. No armazenamento, política forçada: mesmo que o filtro falte, a linha de outro tenant não retorna.
5. Teste e análise estática barram acesso direto ao driver de banco fora da camada.
6. Esquema novo sem classificação de tenant quebra o build.

### Canais laterais

| Canal | Como revela | Mitigação |
|---|---|---|
| Resposta diferente para "não existe" e "outro tenant" | confirma existência do recurso | mesma resposta e mesmo formato para ambos |
| Tempo de resposta | caminho mais lento quando o registro existe em outro tenant | executar a busca escopada; não buscar globalmente para depois comparar; resposta uniforme |
| Unicidade global (código, documento, slug, e-mail de contato) | "já existe" revela dado de outro tenant | unicidade escopada ao tenant; onde ela for global por natureza (e-mail de login, domínio, subdomínio), resposta que não revele o dono e verificação fora de banda (ver [modelagem de contas](../identidade-e-acesso/02-modelagem-de-contas-e-identidades.md)) |
| Chaves estrangeiras e restrições únicas | verificações de integridade ignoram a política de linha e podem sinalizar valores ocultos | restrições com tenant na chave; não aceitar referências cross-tenant |
| Contagens, paginação, estimativas e agregados | totais incluem dados alheios | agregar sempre sob escopo; evitar estatísticas globais expostas |
| Identificadores sequenciais | volume e crescimento do sistema, enumeração | identificador opaco aleatório mais escopo na busca |
| Cache compartilhado | acerto ou erro de cache indica uso de outro tenant | chave com tenant |
| Contenção de recursos | um tenant degrada outro e revela atividade | limites por tenant; ver [05](./05-noisy-neighbor.md) |

## Checklist

**Ao planejar**

- [ ] Inventário de tudo que guarda dado de tenant: banco, cache, busca, objetos, filas, logs, traces, exportações, backups, analítica.
- [ ] Cada item classificado como global, por tenant ou por usuário, com mecanismo de isolamento definido.
- [ ] Camada única de acesso a dados com escopo obrigatório e falha sem contexto.
- [ ] Política no armazenamento para tabelas compartilhadas, com papel de aplicação sem bypass e política forçada ao dono.
- [ ] Contexto de sessão do banco local à transação e compatível com o modo do pool.
- [ ] Emissor central de credenciais com escopo por tenant para recursos auxiliares.
- [ ] Caminhos cross-tenant legítimos listados, com autorização separada e auditoria.
- [ ] Regra de classificação de tabelas novas ligada ao processo de mudança de esquema.
- [ ] Plano de testes de isolamento e de tenants canário definido antes da primeira funcionalidade.

**Ao revisar**

- [ ] Nenhuma consulta bruta, relatório, exportação ou job fora do ponto de estrangulamento ou fora de papel sujeito às políticas.
- [ ] Papel de banco da aplicação verificado no ambiente real: sem administrador, sem bypass, política forçada.
- [ ] Toda chave de cache, índice de busca, caminho de objeto e URL assinada contém ou impõe o tenant.
- [ ] Busca por identificador sempre com tenant e retorno "não encontrado" para recurso alheio.
- [ ] Unicidade escopada ao tenant; erros uniformes.
- [ ] Logs, traces e métricas com tenant verificado e leitura escopada; sem dados sensíveis em logs.
- [ ] Mensagens de fila e jobs carregam e validam o tenant.
- [ ] Testes: matriz tenant A x B por tabela e por rota, com papel e pool reais; consulta bruta sem o filtro da aplicação não devolve linha alheia; conexão que serviu A, sem novo contexto, erra ou devolve vazio.
- [ ] Teste de inventário compara tabelas do esquema com as políticas existentes e falha em tabela sem classificação.
- [ ] Restauração de backup de um tenant não expõe nem exige dados de outro.
- [ ] Alertas para acesso cross-tenant negado e para marcadores de canário em lugar errado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consultas com `WHERE tenant_id = ?` escrito à mão em cada repositório | Filtro automático na camada de acesso e política no armazenamento |
| Camada de acesso cai para consulta sem filtro quando o tenant é nulo | Falhar com erro; nunca executar sem escopo |
| Aplicação conecta com usuário administrador ou dono das tabelas | Papel dedicado sem bypass; política forçada ao dono; migrações em papel separado |
| Política de linha criada, mas testes passam por conexão privilegiada | Testar com o papel e o pool de produção |
| Contexto de tenant definido na sessão e conexão devolvida ao pool sem limpeza | Contexto local à transação, restabelecido a cada transação |
| Chave de cache `user:123:profile` | `tenant:T:user:123:profile` e classificação de chaves |
| Índice de busca único com filtro de tenant montado no cliente | Filtro imposto no servidor de busca ou índice por tenant |
| Prefixo de objeto como único controle, URL assinada de longa duração | Autorização por tenant, objeto e operação; URL curta e de objeto único |
| Cliente informa o `tenant_id` no corpo e o servidor aceita | Tenant derivado de identidade verificada; campo do cliente rejeitado ou comparado |
| Resposta 403 para recurso de outro tenant | 404 uniforme |
| Código, documento ou slug de negócio único global com erro "já está em uso" | Unicidade por tenant; no que for global por natureza, resposta que não revele o dono |
| Painel de logs ou analítica que qualquer tenant admin consulta sem escopo | Escopo por tenant na leitura; separar administrador de tenant de auditor de plataforma |
| Job assíncrono processa mensagem sem tenant ou com tenant em campo não verificado | Tenant obrigatório e verificado na mensagem; falha sem ele |
| Credencial de serviço única com acesso a todos os objetos | Credenciais emitidas por requisição, escopo do tenant, vida curta |
| Relatório "global" de suporte que lê tabelas sem política | Caminho cross-tenant explícito, autorizado e auditado |
| Tabela nova entra sem política e ninguém percebe | Gate de classificação no pipeline e teste de inventário |
| Isolamento "testado" só com testes unitários do repositório | Testes de isolamento entre tenants nas rotas, no banco real e na produção (canários) |

## Exemplo agnóstico

Esquema neutro, política no armazenamento e camada de acesso.

```sql
-- Tabela por tenant
CREATE TABLE pedido (
  tenant_id  uuid NOT NULL,
  id         uuid NOT NULL,
  codigo     text NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, codigo)           -- unicidade por tenant, nunca global
);

ENABLE ROW SECURITY ON pedido;
FORCE  ROW SECURITY ON pedido;          -- vale também para o dono da tabela

-- Falha fechada: se o contexto estiver ausente, a leitura do parâmetro gera erro
CREATE POLICY isolamento_tenant ON pedido
  USING      (tenant_id = contexto_tenant_obrigatorio())
  WITH CHECK (tenant_id = contexto_tenant_obrigatorio());

-- Papel da aplicação: sem administrador, sem bypass de política
CREATE ROLE app_runtime NOSUPERUSER NOBYPASSROW;
```

```text
função contexto_tenant_obrigatorio():
    valor = ler_parametro_sessao("tenant.atual")   // lança erro se ausente; texto vazio também é ausente
    retornar converter_para_uuid(valor)

// Camada de acesso a dados (único caminho para o banco)
função executar_em_tenant(contexto, operacao):
    se contexto.tenant_verificado é nulo:
        lançar ErroSemTenant                        // negar por padrão
    transacao = banco.iniciar()
    tentar:
        transacao.definir_parametro_local("tenant.atual", contexto.tenant_verificado)
        resultado = operacao(transacao)             // filtro automático adiciona tenant_id
        transacao.confirmar()
        retornar resultado
    capturar erro:
        transacao.desfazer()
        relançar erro
    finalmente:
        transacao.devolver_conexao()                // o valor local sumiu ao confirmar ou desfazer

função buscar_pedido(contexto, id):
    linha = executar_em_tenant(contexto, t => t.consultar_um(
        "SELECT * FROM pedido WHERE tenant_id = :tenant AND id = :id",
        tenant = contexto.tenant_verificado, id = id))
    se linha é nula:
        retornar NaoEncontrado                      // mesmo retorno para "não existe" e "é de outro tenant"
    retornar linha

// Chave de cache e de objeto sempre com tenant
função chave_cache(contexto, nome): retornar "t:" + contexto.tenant_verificado + ":" + nome

// Credencial com escopo para recurso auxiliar
função credencial_objetos(contexto):
    retornar emissor.emitir(
        recursos = ["objetos/tenants/" + contexto.tenant_verificado + "/*"],
        acoes = ["ler", "gravar"],
        validade = "15 minutos")

// Teste de isolamento (executa com o papel e o pool de produção)
teste "tenant B não vê nem altera dados de A":
    idA = criar_pedido(contexto(A))
    afirmar buscar_pedido(contexto(B), idA) == NaoEncontrado
    afirmar atualizar_pedido(contexto(B), idA, ...) afetou 0 linhas
    afirmar inserir_pedido(contexto(B), tenant = A) falha na verificação de escrita
    afirmar executar_sem_contexto(consulta_qualquer) lança ErroSemTenant

// Os casos acima passam mesmo com a política desligada, porque a aplicação filtra. Estes exercem só o banco.
teste "a política age sem o filtro da aplicação":
    com conexao do papel_de_producao:
        em transacao com contexto(A):
            afirmar consulta_bruta("SELECT count(*) FROM pedido WHERE tenant_id = :B") == 0
            afirmar consulta_bruta("SELECT count(*) FROM pedido") == total_de(A)   // A tem linhas: não é vazio por engano
        em nova transacao na mesma conexao, sem definir contexto:          // herança de contexto apareceria aqui
            afirmar consulta_bruta("SELECT 1 FROM pedido LIMIT 1") lança erro ou devolve vazio
    afirmar papel_corrente não é administrador, não tem bypass e não é dono de pedido

// Teste de inventário
teste "toda tabela tem classificação e política":
    para cada tabela no esquema:
        afirmar tabela está em {por_tenant, compartilhada, isolada_outra_forma}
        se por_tenant: afirmar tem política ativa e forçada   // lido do catálogo do banco implantado
```

## Referências

**Livros**

- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024), cap. 9, "Tenant Isolation" (não aberto: citado por conhecimento consolidado; texto atrás de acesso pago). — embasa: isolamento como requisito fundamental de SaaS, separado de autenticação e autorização, e construções centrais (como emissão de credenciais com escopo) para aplicar políticas de tenant de forma consistente; confirmado pelas fontes abertas abaixo (guia AWS de fundamentos e resumo do webinar com o autor).

**Artigos/papers**

- Nenhum artigo ou paper acadêmico foi aberto para este tópico.

**Blogs**

- Citus Data, "Raw SQL access for users with row-level security" — https://www.citusdata.com/blog/2018/04/04/raw-sql-access-with-row-level-security/ — embasa: política de linha por papel de tenant para acesso bruto, tenant como chave de distribuição, aplicação da política em todas as partes do armazenamento, cautela com desempenho.
- Cockroach Labs, "6 takeaways from the multitenancy SaaS webinar" — https://cockroachlabs.com/blog/6-takeaways-multitenancy-saas-webinar — embasa: necessidades de isolamento variam por cliente; construção central (token vending machine) que automatiza a aplicação de políticas de tenant.

**Sites/guias de referência**

- OWASP Cheat Sheet Series, "Multi Tenant Security Cheat Sheet" — https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html — embasa: contexto verificado no servidor, falhar fechado, ponto de estrangulamento, política de linha forçada, papel sem bypass, contexto por transação, cache, arquivos, logs, identificadores e 404, credenciais por tenant, testes de isolamento e inventário de tabelas.
- PostgreSQL Documentation, "Row Security Policies" — https://www.postgresql.org/docs/current/ddl-rowsecurity.html — embasa: negar por padrão sem política, cláusulas de visibilidade e verificação de escrita, bypass por superusuário, atributo de bypass e dono da tabela (e forçar a política), verificações de integridade que ignoram a política (canal lateral), riscos de políticas com subconsultas.
- PostgreSQL Documentation, "SET" e "Customized Options" — https://www.postgresql.org/docs/current/sql-set.html e https://www.postgresql.org/docs/current/runtime-config-custom.html — embasa: só alguns parâmetros exigem privilégio para serem alterados; parâmetro personalizado de duas partes é aceito em qualquer sessão; valor local à transação volta ao da sessão ao confirmar ou desfazer.
- PostgreSQL Documentation, "CREATE VIEW" — https://www.postgresql.org/docs/current/sql-createview.html — embasa: por padrão valem as políticas de linha do dono da visão; a opção de segurança do invocador aplica as de quem consulta.
- AWS, "SaaS Architecture Fundamentals: Tenant isolation" — https://docs.aws.amazon.com/whitepapers/latest/saas-architecture-fundamentals/tenant-isolation.html — embasa: isolamento distinto de autenticação e autorização; uso do contexto do tenant para limitar recursos; mecanismos variam por padrão de arquitetura.
- AWS Well-Architected SaaS Lens, "Tenant Isolation" — https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/tenant-isolation.html — embasa: isolamento como tema fundamental; cruzar a fronteira é evento potencialmente irrecuperável para o negócio; a estratégia depende de domínio, conformidade e modelo de implantação.
