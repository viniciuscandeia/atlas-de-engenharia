---
assunto: multi-tenancy
topico: configuracao-e-personalizacao-por-tenant
resumo: "Como atender diferenças entre tenants com uma única base de código: configuração em camadas, entitlements por plano, campos personalizados, extensão por pontos estáveis e limites à explosão de variantes."
quando_ler: "ao projetar o modelo de configuração de tenants, ao receber um pedido de funcionalidade específica de um cliente, ao decidir como armazenar campos personalizados ou ao permitir código do tenant"
relacionados: [multi-tenancy/01-fundamentos-e-modelos-de-tenancy, multi-tenancy/02-modelos-de-isolamento-de-dados, multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento, multi-tenancy/06-quotas-por-tenant, multi-tenancy/08-ciclo-de-vida-do-tenant, multi-tenancy/09-evolucao-de-schema-e-versoes-entre-tenants, multi-tenancy/13-antipadroes-e-evolucao-da-arquitetura-multi-tenant]
---
# Configuração, personalização e extensibilidade por tenant

## Conceitos

**Problema.** Tenants diferentes querem comportamentos, campos, fluxos, marcas e integrações diferentes. A resposta ingênua (ramificar o código ou a infraestrutura por cliente) destrói a economia do modelo multi-tenant: cada variante exige teste, implantação, atualização e suporte próprios. A técnica consiste em transformar diferenças em **dados** (configuração, entitlements, metadados) interpretados por um núcleo único, e em oferecer **pontos de extensão** estáveis para o que não cabe em dados.

**Modelo de maturidade.** Uma escala clássica de SaaS distingue: (0) cópias ad hoc com código sob medida por cliente; (1) mesma base de código configurável por tenant, mas uma instância por cliente; (2) configurável e multi-tenant, com autoatendimento do tenant para ajustar interface, regras de negócio e modelo de dados por configuração, sem intervenção do provedor; (3) o mesmo, mais escala horizontal. O objetivo deste tópico é o nível 2: toda personalização via configuração, sem código por cliente.

**Quatro naturezas de diferença** (não confundir; cada uma tem armazenamento, ciclo de vida e dono distintos):

| Natureza | Quem decide | Exemplo | Mecanismo |
|---|---|---|---|
| Entitlement (direito) | O contrato/plano comercial | "Exportação avançada está incluída", "até 50 usuários" | Sistema de entitlements, autoridade é o comercial |
| Configuração | O tenant (dentro do que o plano permite) | Fuso horário, regras de aprovação, marca, domínio | Configuração validada por esquema, escopo de tenant |
| Extensão do modelo de dados | O tenant | Campo "código do contrato interno" em pedidos | Metadados de campos personalizados |
| Extensão de comportamento | O tenant ou parceiro | Webhook, regra de validação própria, script | Pontos de extensão isolados e limitados |

**Entitlement não é configuração nem feature flag.** Entitlement responde "o que este tenant pode usar", por acordo comercial. Configuração responde "como o tenant quer que o produto se comporte" dentro dessa permissão. Feature flag de entrega responde "esta versão já está liberada para este grupo" e é temporária (ver [entrega contínua](../entrega-continua/)). Misturar os três produz flags permanentes que ninguém ousa remover.

**Escopos de entitlement.** Usuário (um usuário acessa a funcionalidade), tenant (todos os usuários do tenant), recurso (quantidade de projetos, dispositivos, ambientes), consumo (volume comprado ou capacidade reservada) e nível de serviço (isolamento, desempenho, região). Modele o escopo explicitamente; não infira direito de tenant a partir de papel de usuário. O entitlement é a fonte do que foi comprado, inclusive quantidades. O valor de quota por tenant em [quotas por tenant](./06-quotas-por-tenant.md) é derivado dele, gerado pelo evento comercial e nunca editado à parte; lá ficam a contagem e a aplicação do limite; papéis e permissões dentro do tenant ficam em [identidade e acesso](../identidade-e-acesso/).

**Configuração em camadas com herança.** O valor efetivo de uma chave resolve-se por precedência: *padrão do produto → padrão do plano → padrão do grupo/região (opcional) → sobrescrita do tenant → (opcional) sobrescrita de unidade interna do tenant*. Cada camada só pode sobrescrever o que a camada acima declara como sobrescrevível, e dentro de limites validados (um plano pode fixar um teto que o tenant não ultrapassa).

**Extensão do modelo de dados.** Quatro técnicas dominam, cada uma com custo diferente em consulta, índice e validação:

1. *Colunas reservadas (flex)*: a tabela compartilhada tem N colunas genéricas (texto de tamanho variável) e um dicionário de metadados mapeia "campo X do objeto Y do tenant T" para a coluna k. Tipos são convertidos em leitura e escrita. Índices nativos sobre essas colunas não servem (tipos misturados); mantém-se uma **tabela de índice dinâmica (pivot)** com colunas fortemente tipadas, sincronizada na escrita, apenas para campos marcados como indexados; unicidade exige tabela própria com índice único.
2. *Tabela de atributos (entidade-atributo-valor, EAV)*: linhas (entidade, atributo, valor). Máxima flexibilidade e custo máximo: reconstruir um objeto exige junções ou pivotagem, integridade referencial e tipagem ficam fracas, restrições de obrigatoriedade viram código.
3. *Documento semiestruturado em uma coluna* (JSON ou equivalente): leitura do objeto inteiro é barata; consulta e índice dependem de suporte do SGBD a índices sobre expressões do documento; validação fica no esquema de metadados do tenant, não no banco.
4. *Tabela de extensão por tipo/tenant*: uma tabela extra por tenant ou por grupo de campos. Boa integridade, mas explode o número de tabelas e complica migração (ver [evolução de schema](./09-evolucao-de-schema-e-versoes-entre-tenants.md)).

**Coluna por cliente no esquema comum** (adicionar `campo_do_cliente_x` à tabela compartilhada) é antipadrão: aceitável para poucos casos, ingerenciável para muitos. A alternativa recomendada é rastrear dados personalizados em estrutura dedicada, não no esquema principal.

**Núcleo dirigido por metadados.** Em plataformas maduras, definir objeto, campo, regra de validação ou layout é gravar metadados privados do tenant, sem alterar o esquema físico, sem bloqueio e sem implantação. Um núcleo (kernel) gerenciado pelo provedor interpreta metadados em tempo de execução; isso separa a evolução do produto da evolução das personalizações do tenant. O preço: otimizador de consultas sem estatísticas por tenant erra planos; plataformas assim mantêm estatísticas por tenant e medem seletividade antes de montar a consulta final, e impõem **limites de governança** (CPU, memória, número de consultas por transação) para proteger recursos compartilhados.

**Domínio, marca e fluxo configuráveis.** Identidade visual (logotipo, cores, textos), domínio próprio, e-mails remetentes, fluxos de aprovação e regras são dados do tenant lidos em tempo de requisição. Domínios próprios exigem verificação de propriedade, emissão e renovação de certificados e roteamento por nome de host (ver [resolução do tenant](./03-resolucao-e-propagacao-do-contexto-de-tenant.md)).

**Extensão de comportamento.** Pontos de extensão são contratos documentados (eventos, webhooks, APIs, hooks síncronos com tempo limite, ou execução de lógica do tenant). Quem opera o código e onde ele roda definem o nível de isolamento exigido: integração por API ou evento externo roda fora do seu ambiente e é a opção mais segura; código do tenant dentro do seu ambiente exige validação e isolamento fortes.

## Regras

1. **DEVE** manter uma única base de código e um único processo de implantação para todos os tenants, inclusive os dedicados. Porque: implantação dedicada com o mesmo código não é bifurcação; código ou infraestrutura divergente por tenant é, e impede escalar, testar e atualizar.
2. **DEVE** classificar todo pedido específico de tenant antes de implementar: capacidade compartilhada, configuração, entitlement, extensão/integração, experimento temporário, serviço sob medida ou requisito não suportado. Porque: cada classe tem tratamento arquitetural distinto e a decisão deliberada evita variantes acidentais.
3. **DEVE** tratar configuração do tenant como dado do tenant: isolada, autorizada, auditada, versionada, com cópia de segurança e ciclo de vida ([ciclo de vida do tenant](./08-ciclo-de-vida-do-tenant.md)). Porque: configuração que afeta segurança ou acesso a dados é superfície de ataque e de vazamento ([garantia de isolamento](./04-garantia-de-isolamento-e-prevencao-de-vazamento.md)).
4. **DEVE** validar toda configuração contra um esquema declarado (tipos, limites, valores permitidos, dependências entre chaves) na escrita e na leitura, e rejeitar chaves desconhecidas. Porque: configuração arbitrária não validável gera falhas específicas de tenant, difíceis de reproduzir.
5. **DEVE** impor limite ao tamanho e à complexidade da superfície de configuração (número de chaves por tenant, tamanho de valores, profundidade de regras). Porque: cada opção multiplica combinações a testar.
6. **DEVE** manter entitlements em sistema próprio (ou módulo dedicado) como fonte autoritativa do que foi comprado, separado do provedor de identidade e de feature flags. Porque: regras de licenciamento (por assento, por período, concorrência) são complexas e acoplar ao provedor de identidade cria dependência dele.
7. **DEVE** definir, para o sistema de entitlements, como recebe mudanças do faturamento, em quanto tempo elas valem e qual o comportamento quando ele está indisponível (padrão seguro, normalmente o último estado conhecido em cache com validade limitada). Porque: entitlement incorreto ou indisponível ou bloqueia cliente pagante ou libera o que não foi pago.
8. **DEVE** aplicar entitlements e configurações que afetam segurança ou acesso a dados com lógica determinística no servidor, nunca apenas ocultando elementos na interface. Porque: o cliente é controlado pelo usuário.
9. **DEVE** resolver configuração por camadas com precedência explícita e documentada (produto, plano, tenant) e permitir inspecionar o valor efetivo e sua origem por chave. Porque: suporte precisa responder "por que este tenant se comporta assim" sem ler código.
10. **DEVE** atribuir dono a cada opção de configuração, entitlement e interface de extensão, com data de revisão. Porque: sem dono, opções nunca são aposentadas e o conjunto cresce sem limite.
11. **DEVE** executar código fornecido pelo tenant apenas em ambiente isolado, com limites de CPU, memória, tempo, rede e quantidade de chamadas, sem acesso a dados de outros tenants nem a credenciais da plataforma, com contexto de tenant injetado pela plataforma. Porque: código do tenant é entrada não confiável e roda em recursos compartilhados ([noisy neighbor](./05-noisy-neighbor.md)).
12. **DEVE** definir compatibilidade e migração quando o esquema de configuração ou uma interface de extensão muda: configurações existentes continuam válidas ou são migradas por script verificável. Porque: o tenant não controla o ciclo de versões do produto.
13. **DEVERIA** armazenar campos personalizados por metadados (dicionário de campos por tenant e objeto) em vez de alterar o esquema físico por tenant. Porque: alteração de metadados é rápida, sem bloqueio e sem migração por tenant.
14. **DEVERIA** limitar o número e o tipo de campos personalizados por objeto e por plano, e o número de campos indexados. Porque: cada campo indexado custa escrita sincronizada em estrutura auxiliar.
15. **DEVERIA** oferecer a opção por integração (webhook, evento, API) antes de oferecer execução de código do tenant. Porque: integração roda no ambiente do tenant e reduz risco e custo de operação.
16. **DEVERIA** entregar webhooks com assinatura, reentrega com recuo exponencial, desativação automática de destinos que falham e isolamento por tenant na fila de saída. Porque: o destino do tenant é um sistema externo não confiável e lento.
17. **DEVERIA** cachear configuração resolvida por tenant com invalidação por evento ou versão, e TTL como rede de segurança. Porque: configuração é lida em toda requisição e lida mais do que escrita.
18. **DEVERIA** auditar quem alterou cada configuração, quando, valor anterior e novo. Porque: alterações de configuração são causa frequente de incidentes e de disputas contratuais.
19. **DEVERIA** monitorar quais configurações e extensões os tenants realmente usam. Porque: dados de uso orientam cobertura de testes e a aposentadoria de opções.
20. **EVITAR** feature flag como mecanismo permanente de configuração ou de entitlement. Porque: flags de entrega têm ciclo curto; usá-las como direito comercial deixa caminhos de código eternos e remoções arriscadas.
21. **EVITAR** aceitar compromisso contratual com um tenant que gere variante não suportada (código, versão, processo operacional) sem registrar como dívida técnica com dono e prazo. Porque: arquitetura conduzida por contrato vira exceções acumuladas.
22. **EVITAR** expor ao tenant as tabelas primárias, credenciais do banco ou réplicas de leitura para "personalização" de relatórios. Porque: prejudica segurança e desempenho de todos; use repositório de integração dedicado.
23. **EVITAR** avaliar expressões ou templates do tenant com o motor completo da linguagem do produto. Porque: permite execução arbitrária; use linguagem de expressão restrita, sem efeitos colaterais e com limite de custo.
24. **EVITAR** esquema por tenant ou tabela por tenant como mecanismo de personalização de modelo de dados em banco compartilhado. Porque: não escala em número de tenants e torna consulta, gestão e atualização cada vez mais difíceis ([isolamento de dados](./02-modelos-de-isolamento-de-dados.md)).
25. **DEVE** tratar todo endereço fornecido pelo tenant (webhook, URL de retorno, endpoint de integração ou de provedor de identidade) como entrada hostil: validar o destino a cada entrega, conectar no endereço validado, sair por proxy dedicado sem rota para a rede interna, não seguir redirecionamento e não devolver ao tenant o corpo da resposta além do necessário. Porque: a requisição parte da rede da plataforma, e o tenant pode apontá-la para um serviço interno. Os controles estão em [SSRF e controle de saída](../seguranca-por-design/06-ssrf-e-controle-de-saida.md).

## Decisões

**Classificação do pedido de um tenant**

| Se | Faça | Senão |
|---|---|---|
| O pedido beneficia vários tenants de forma repetível | Capacidade compartilhada no núcleo, testada para todos aplicáveis | Próxima linha |
| O comportamento é uma escolha dentro de um conjunto finito de valores | Chave de configuração validada, com padrão por plano | Próxima linha |
| A capacidade existe mas deve valer só para quem comprou | Entitlement (por plano ou contrato) | Próxima linha |
| A necessidade é fora da fronteira do sistema (integração, transformação própria) | Ponto de extensão: API, evento, webhook, extensão isolada | Próxima linha |
| É teste de hipótese temporário | Feature flag com dono, critério de sucesso e data de remoção | Próxima linha |
| É específico de um tenant e não pertence ao produto | Serviço fora do núcleo, com dono e suporte próprios | Recusar ou propor alternativa suportada |

**Onde guardar campos personalizados**

| Se | Faça | Senão |
|---|---|---|
| Poucos campos, tenants numerosos, consultas por esses campos raras, o SGBD indexa expressões de documento | Coluna de documento semiestruturado + metadados de validação | Próxima linha |
| Campos filtráveis/ordenáveis com frequência, tipos variados, muitos tenants | Colunas reservadas tipadas + tabela de índice dinâmica só para campos marcados | Próxima linha |
| Poucos campos de alto valor que viram parte do produto | Promover a coluna real no esquema comum, para todos os tenants | Próxima linha |
| Dados esparsos, consultados quase só por objeto inteiro, integridade fraca aceitável | Tabela de atributos (EAV) com limites rígidos | Evitar; reavaliar o requisito |
| Tenant dedicado (banco próprio) com requisito forte de integridade | Tabela de extensão no banco do tenant, aplicada pelo mesmo pipeline de migração | Voltar às opções compartilhadas |

**Custo comparado das técnicas** (qualitativo)

| Técnica | Leitura do objeto | Filtro por campo personalizado | Índice | Validação | Principal risco |
|---|---|---|---|---|---|
| Colunas reservadas | Uma linha | Boa se há pivot indexado; conversão de tipo custa | Estrutura auxiliar sincronizada | Por metadados | Limite de colunas; estatísticas do otimizador ruins |
| EAV | Junção ou pivotagem de N linhas | Ruim sem tabela auxiliar | Genérico, pouco seletivo | Quase toda em código | Consultas lentas, integridade fraca |
| Documento | Uma coluna | Depende de índice sobre expressão | Parcial, dependente de SGBD | Por esquema do tenant | Documentos grandes, evolução sem controle |
| Tabela de extensão | Junção 1:1 | Boa | Nativo | Nativa do banco | Explosão de tabelas, migrações |
| Coluna por cliente | Uma linha | Boa | Nativo | Nativa | Esquema cresce sem limite |

**Onde roda a lógica do tenant**

| Se | Faça | Senão |
|---|---|---|
| Basta reagir a eventos do produto | Webhook/evento para o sistema do tenant | Próxima linha |
| Basta escolher entre comportamentos conhecidos | Regras declarativas (condição → ação) sobre catálogo fechado | Próxima linha |
| Precisa de expressões de cálculo ou validação | Linguagem de expressão restrita, sem E/S, com limite de custo | Próxima linha |
| Precisa de código arbitrário | Sandbox isolado, limites rígidos, tempo limite, sem rede por padrão, fora do caminho crítico | Recusar; oferecer integração externa |

**Quanto personalizar**

| Se | Faça | Senão |
|---|---|---|
| O plano é de baixo preço e alto volume | Conjunto fixo de configurações; formatos e transportes padrão | Próxima linha |
| O plano é de alto valor | Mais chaves configuráveis, mapeamento de campos, extensões isoladas, tudo ainda via modelo suportado | Próxima linha |
| O pedido exige código e infraestrutura próprios | Cobrar como serviço sob medida fora do núcleo, ou recusar | Absorver só se virar capacidade compartilhada |

> Nota (posição minoritária): parte da literatura de provedores de plataforma trata o armazenamento de metadados com colunas genéricas como solução geral, enquanto guias de arquitetura em nuvem e a literatura de modelagem relacional recomendam evitar EAV e preferir revisar o modelo para rastrear dados personalizados em estrutura dedicada. Adote: documento ou colunas tipadas com metadados; use EAV só para dados esparsos com limites rígidos.

> Nota (posição minoritária): alguns autores admitem tenants dedicados com código ou configuração de infraestrutura próprios para clientes de contrato grande. A posição dominante dos guias consultados é manter o mesmo código e os mesmos modelos de implantação, aceitando divergência apenas temporária e com prazo de convergência.

## Checklist

**Ao planejar**

- [ ] Os quatro tipos de diferença (entitlement, configuração, campo personalizado, extensão de comportamento) estão separados no modelo.
- [ ] Existe esquema declarado de configuração com tipos, limites, padrões e quais camadas podem sobrescrever cada chave.
- [ ] A ordem de precedência (produto, plano, tenant) está documentada e há ferramenta para ver o valor efetivo e sua origem.
- [ ] Entitlements têm sistema autoritativo, ponto de integração com faturamento, latência de propagação e comportamento em falha definidos.
- [ ] A técnica de campos personalizados foi escolhida por padrão de consulta (filtro, ordenação, relatório) e por número esperado de campos e tenants.
- [ ] Há limite de campos personalizados e de campos indexados por tenant/plano.
- [ ] Domínios próprios têm fluxo de verificação, certificado, renovação e roteamento.
- [ ] Está decidido onde o código do tenant roda, quem o opera e quais limites de CPU, memória, tempo, rede e volume se aplicam.
- [ ] Existe processo de classificação de pedidos específicos de tenant, com responsável pela decisão.
- [ ] Há política de aposentadoria de opções (aviso, substituto, prazo).
- [ ] Estratégia de teste de combinações definida (ver exemplo e [testes e qualidade](../testes-e-qualidade/)).

**Ao revisar**

- [ ] Nenhuma condição do tipo "se tenant == X" no código; diferenças vêm de configuração, entitlement ou extensão.
- [ ] Nenhuma feature flag funciona como direito comercial permanente.
- [ ] Toda leitura de configuração e entitlement passa pelo contexto de tenant resolvido, nunca por parâmetro vindo do cliente.
- [ ] Configuração e metadados de campos têm chave de tenant e estão cobertos pelos testes de isolamento ([garantia de isolamento](./04-garantia-de-isolamento-e-prevencao-de-vazamento.md)).
- [ ] Alterações de configuração são auditadas e revertíveis.
- [ ] Cache de configuração invalida ao alterar e nunca serve valor de um tenant a outro (chave de cache inclui o tenant).
- [ ] Campos personalizados validam tipo e tamanho na escrita; consultas sobre eles têm plano medido.
- [ ] Sandbox de código do tenant: sem acesso a segredos da plataforma, com tempo limite e com falha isolada (um script lento não segura requisições de outros).
- [ ] Webhooks: assinatura, reentrega limitada, desativação de destino defeituoso, fila separada por tenant, destino validado a cada entrega e saída sem rota para a rede interna.
- [ ] Cada opção e extensão tem dono, documentação e diagnóstico acessível ao suporte.
- [ ] Mudança de esquema de configuração tem migração e compatibilidade para valores existentes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Ramos de código ou repositórios por cliente; condicionais por identificador de tenant espalhadas | Extrair a diferença para configuração, entitlement ou extensão; unificar a base |
| Feature flag "ligada para o cliente X" há meses, usada como plano | Migrar para entitlement; remover a flag |
| Contrato prometendo comportamento exclusivo sem classificação | Classificar; registrar dívida com dono e prazo; converter em capacidade configurável |
| Coluna nova na tabela comum para cada cliente | Metadados de campo personalizado (colunas reservadas ou documento) |
| Tabela por tenant em banco compartilhado para personalizar modelo | Tabela comum com chave de tenant + metadados, ou banco dedicado por tenant |
| EAV para todos os dados do tenant; relatórios exigem muitas junções | Documento ou colunas tipadas; pivot indexado só para campos filtráveis |
| Configuração livre (texto/JSON sem esquema) editada à mão pelo suporte | Esquema validado, interface de edição e auditoria |
| Número de chaves de configuração só cresce; ninguém sabe o que está em uso | Dono por opção, telemetria de uso, política de aposentadoria |
| Suporte não consegue explicar o comportamento de um tenant sem ler código | Ferramenta de valor efetivo com origem por camada; diagnósticos por tenant |
| Script do tenant roda no mesmo processo da aplicação e acessa o banco | Sandbox isolado, API restrita, contexto injetado, limites rígidos |
| Tenant recebe acesso direto ao banco primário para relatórios | Repositório de integração dedicado e exportações assinadas com validade |
| Plano baixo recebe as mesmas opções de integração do plano alto sem custo | Níveis de personalização por plano via entitlements |
| Estatísticas de consulta ruins para campos personalizados; planos instáveis | Medir seletividade por tenant, limitar campos filtráveis, pivot indexado |
| Mudança no esquema de configuração quebra tenants antigos | Migração versionada de configuração; compatibilidade com versão anterior |
| Matriz de testes cresce sem controle; só se testa "a configuração padrão" | Limitar combinações suportadas, testar representativas, de alto risco e de clientes críticos |

## Exemplo agnóstico

**Esquema neutro de configuração em camadas e entitlements**

```sql
-- Catálogo de chaves: define o que pode ser configurado e por quem
config_key(
  key            TEXT PRIMARY KEY,
  value_type     TEXT NOT NULL,            -- 'int','bool','enum','json'
  schema         JSON NOT NULL,            -- limites, enum, dependências
  default_value  JSON NOT NULL,
  overridable_by TEXT NOT NULL,            -- 'none','plan','tenant'
  owner          TEXT NOT NULL,
  deprecated_at  TIMESTAMP NULL
)

config_value(
  scope_type TEXT NOT NULL,                -- 'plan' | 'tenant'
  scope_id   TEXT NOT NULL,                -- id do plano ou do tenant
  key        TEXT NOT NULL REFERENCES config_key,
  value      JSON NOT NULL,
  version    INT  NOT NULL,
  updated_by TEXT NOT NULL, updated_at TIMESTAMP NOT NULL,
  PRIMARY KEY (scope_type, scope_id, key)
)

entitlement(
  tenant_id  TEXT NOT NULL,
  capability TEXT NOT NULL,                -- ex.: 'advanced_export'
  scope      TEXT NOT NULL,                -- 'tenant'|'user'|'resource'|'consumption'|'service_level'
  subject_id TEXT NOT NULL,                -- usuário ou recurso; o próprio tenant_id nos demais escopos
  limit_qty  INT NULL,                     -- quantidade comprada; a quota é derivada daqui
  valid_from TIMESTAMP NOT NULL, valid_to TIMESTAMP NULL,   -- NULL = sem fim
  source_ref TEXT NOT NULL,                -- contrato/pedido de origem
  PRIMARY KEY (tenant_id, capability, scope, subject_id, valid_from)   -- cabe a renovação já contratada
)
```

**Resolução do valor efetivo (pseudocódigo)**

```
function effective(tenant, key):
    k = catalog[key]                               # rejeita chave desconhecida
    v = k.default_value
    plan_v   = lookup(scope='plan',   tenant.plan_id, key)
    tenant_v = lookup(scope='tenant', tenant.id,      key)
    origin = 'default'
    if plan_v exists and k.overridable_by != 'none':
        v = plan_v;                    origin = 'plan'
    if tenant_v exists and k.overridable_by == 'tenant':
        candidate = tenant_v
        if validate(k.schema, candidate, ceiling = plan_ceiling(tenant, key)):
            v = candidate;             origin = 'tenant'
        else:
            log_and_alert(tenant, key) # nunca aplica valor inválido
    return (v, origin)

function can_use(tenant, capability, scope, subject_id):
    rows = entitlement_cache.get(tenant.id, capability, scope, subject_id)   # TTL curto + invalidação
    return any e in rows where e.valid_from <= now() and (e.valid_to is null or now() < e.valid_to)
```

**Campos personalizados por metadados (colunas reservadas + pivot)**

```sql
custom_field_def(
  tenant_id TEXT, object_type TEXT, field_id TEXT, label TEXT,
  data_type TEXT, required BOOL, is_indexed BOOL, slot INT,   -- slot => coluna física
  PRIMARY KEY (tenant_id, object_type, field_id),
  UNIQUE (tenant_id, object_type, slot)        -- campo apagado segura o slot até a limpeza
)

record(                                        -- partição/índice por tenant_id
  tenant_id TEXT, id UUID, object_type TEXT, name TEXT,
  v0 TEXT, v1 TEXT, v2 TEXT, ... vN TEXT,     -- valores em formato canônico
  PRIMARY KEY (tenant_id, id)
)

record_index(                                  -- só para campos is_indexed = true
  tenant_id TEXT, object_type TEXT, field_id TEXT, record_id UUID,
  str_value TEXT NULL, num_value NUMERIC NULL, date_value DATE NULL
)
CREATE INDEX ON record_index (tenant_id, object_type, field_id, num_value);
```

Regras da escrita: validar contra `custom_field_def` do tenant; gravar no slot; em campos indexados, atualizar `record_index` na mesma transação. Ao apagar um campo, marcar a definição como apagada e só liberar o slot depois de limpá-lo em todos os registros do tenant; sem isso, os valores antigos reaparecem no campo novo. Consulta filtrada passa por `record_index` (sempre com `tenant_id`) e depois busca o registro. Limite: máximo de campos por objeto e de campos indexados por plano.

**Execução de lógica do tenant (fronteira)**

```
on event(tenant, name, payload):
    hooks = extension_registry.find(tenant.id, name)       # só o que o plano permite
    for h in hooks:
        run_isolated(h,
            input   = redact(payload),
            limits  = {cpu_ms: 50, mem_mb: 64, wall_ms: 200, net: deny, calls: 5},
            context = {tenant_id: tenant.id})              # injetado, não fornecido pelo script
        on timeout or error: record_failure(h); disable_after(N failures)
```

**Testes de combinações.** Em vez de produto cartesiano completo, manter: (1) a configuração padrão de cada plano; (2) pares de opções que interagem (técnica de cobertura em pares); (3) as combinações de tenants críticos, extraídas por telemetria de uso; (4) propriedades universais (ex.: "valor efetivo sempre valida contra o esquema", "tenant A nunca lê configuração de B").

## Referências

**Livros**

- Bill Karwin, *SQL Antipatterns* (Pragmatic Bookshelf, 2010), capítulo 6 (Entity-Attribute-Value) e capítulo 9 (Metadata Tribbles) — página oficial do livro não aberta; o sumário e os capítulos foram identificados apenas por resultados de busca (não aberto: citado por conhecimento consolidado) — embasa: custo e riscos do EAV, alternativas para atributos variáveis e antipadrão de clonar colunas/tabelas; a posição é confirmada pelas fontes abertas de guia de arquitetura abaixo (antipadrão de personalização por coluna e por tabela).
- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024) — não aberto: citado por conhecimento consolidado — embasa: ver configuração, camadas e níveis de serviço como parte do plano de controle do SaaS; confirmado nas fontes abertas abaixo.

**Artigos/papers**

- Weissman e Bobrowski, *The Design of the Force.com Multitenant Internet Application Development Platform* (SIGMOD 2009); Aulbach et al., *Multi-Tenant Databases for Software as a Service: Schema-Mapping Techniques* (SIGMOD 2008); Chong e Carraro, *Architecture Strategies for Catching the Long Tail* (2006) — não abertos diretamente (acessos falharam); o conteúdo equivalente do primeiro foi lido na página de arquitetura da plataforma abaixo e o do terceiro no modelo de maturidade abaixo.

**Blogs**

- Gianpaolo Carraro, "SaaS Simple Maturity Model" — https://learn.microsoft.com/en-nz/archive/blogs/gianpaolo/saas-simple-maturity-model — embasa: níveis de maturidade 0 a 3, personalização por configuração em autoatendimento como característica do nível 2, ressalvas sobre isolamento e versionamento.

**Sites/guias de referência**

- Azure Architecture Center, "Tenant customization and extensibility in multitenant solutions" — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/customization — embasa: classificação de requisitos, entitlements, limites de configuração, governança do ciclo de vida, testes de variantes, antipadrões (contrato conduzindo arquitetura, bifurcação, configuração ilimitada, flags permanentes).
- Azure Architecture Center, "Architectural considerations for identity in a multitenant solution" (seção Entitlements and licensing) — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/identity — embasa: escopos de entitlement, separação entre entitlement e provedor de identidade, autoridade e comportamento em indisponibilidade.
- Azure Architecture Center, "Architectural approaches for storage and data in multitenant solutions" — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/storage-data — embasa: personalização do modelo de dados deve ser projetada desde o início; antipadrões de isolamento por tabela e personalização por coluna; flags e configuração preferidas a alterar o modelo.
- Azure Architecture Center, "Architectural approaches for the deployment and configuration of multitenant solutions" — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/deployment-configuration — embasa: flags não são mecanismo permanente por tenant (usar configuração ou entitlements); bifurcação por tenant como antipadrão.
- Azure Architecture Center, "Architectural approaches for tenant integration and data access" — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/integration — embasa: webhooks, API com gateway, componentes de integração compostos, camada anticorrupção para lógica por tenant, níveis de integração por plano, não expor armazenamentos primários.
- Azure Architecture Center, "Considerations for updating a multitenant solution" — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/updates — embasa: flags para exposição progressiva de recursos e custo de manter versões distintas por tenant.
- Salesforce Architects, "Platform multitenant architecture" — https://architect.salesforce.com/fundamentals/platform-multitenant-architecture — embasa: arquitetura dirigida por metadados, dicionário universal de dados, colunas flexíveis genéricas, tabelas de índice dinâmicas (pivot), estatísticas e otimização por tenant, limites de governança.
