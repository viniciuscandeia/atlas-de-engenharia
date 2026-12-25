---
assunto: "multi-tenancy"
resumo: "Como um sistema atende vários clientes (tenants) com isolamento, justiça de recursos, operação e evolução por tenant: modelos de tenancy, dados, contexto, isolamento, quotas, posicionamento, ciclo de vida, configuração, observabilidade e conformidade."
quando_ler: "Ao desenhar ou revisar um produto usado por vários clientes, ao decidir o que compartilhar e o que dedicar, ao investigar vazamento entre clientes ou lentidão que atinge vários ao mesmo tempo, ao converter sistema de cliente único, ou ao atender exigência de cliente regulado."
---

# Multi-tenancy: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist e antipadrões.

## Regras-núcleo

1. DEVE definir o que é tenant e qual nível da hierarquia é a unidade de isolamento antes de desenhar dados, rede ou cobrança, e decidir o isolamento por camada (computação, dados, mensageria, rede), porque um modelo único para o produto inteiro força custo ou risco desnecessários. Ver [01](01-fundamentos-e-modelos-de-tenancy.md).
2. DEVE manter tenant como entidade lógica separada da implantação, com catálogo tenant para unidade, e usar o mesmo código e os mesmos artefatos em implantações compartilhadas e dedicadas, porque isso permite mover tenants entre modelos sem reescrever o sistema. Ver [01](01-fundamentos-e-modelos-de-tenancy.md), [07](07-posicionamento-e-roteamento-de-tenants.md).
3. DEVE ter o identificador de tenant em toda tabela, evento, chave de cache, índice de busca e caminho de objeto desde o primeiro esquema, liderando PK, unicidade e índices, porque retrofitar o discriminador é a conversão mais cara. Ver [02](02-modelos-de-isolamento-de-dados.md), [13](13-antipadroes-e-evolucao-da-arquitetura-multi-tenant.md).
4. DEVE resolver o tenant uma só vez na borda, a partir de fonte autenticada, validar o valor do cliente contra a claim e o vínculo do usuário, e falhar fechado se o contexto faltar ou divergir, porque identificador de domínio ou cabeçalho sozinho é forjável. Ver [03](03-resolucao-e-propagacao-do-contexto-de-tenant.md).
5. DEVE propagar o contexto por requisição, mensagem, job e agendamento em metadado autenticado, limpá-lo em bloco de finalização e reaplicá-lo a cada empréstimo de conexão do pool, com escopo de transação, porque threads e conexões reaproveitadas vazam o tenant anterior. Ver [03](03-resolucao-e-propagacao-do-contexto-de-tenant.md), [02](02-modelos-de-isolamento-de-dados.md).
6. DEVE negar por padrão: escopo de tenant aplicado em um único ponto da camada de dados mais política no armazenamento, com papel da aplicação sem bypass, porque um filtro esquecido em uma consulta expõe todos os tenants. Ver [04](04-garantia-de-isolamento-e-prevencao-de-vazamento.md).
7. DEVE fechar os vazamentos fora do banco (cache, busca, fila, objetos, URLs assinadas, logs, exportações) com fronteira de tenant própria, e provar o isolamento com testes usando papel e pool de produção e tenants canário, porque isolamento não verificado se degrada em silêncio. Ver [04](04-garantia-de-isolamento-e-prevencao-de-vazamento.md), [02](02-modelos-de-isolamento-de-dados.md).
8. DEVE identificar o tenant em toda requisição, tarefa e mensagem, medir consumo por tenant e usar filas e limites de concorrência por tenant, com teto de conexões de banco e lote separado de interativo; EVITAR FIFO global único, porque um tenant pesado degrada todos. Ver [05](05-noisy-neighbor.md).
9. DEVE separar quota contratual (visível ao tenant) de proteção do sistema (capacidade), guardar limites como dado em catálogo, plano e sobrescrita com expiração, e escolher a política de falha do medidor por dimensão; EVITAR código especial por tenant. Ver [06](06-quotas-por-tenant.md).
10. DEVE tornar a movimentação de tenants uma operação comum, retomável e idempotente (instantâneo, sincronização, verificação, corte atômico com pausa curta de escrita, replicação reversa, só depois limpeza), com roteador simples que falha fechado e unidade que recusa tenant que não é dela, porque cache obsoleto de roteamento não pode gravar no lugar errado. Ver [07](07-posicionamento-e-roteamento-de-tenants.md).
11. DEVE tratar o ciclo de vida como máquina de estados explícita no plano de controle, com estado comercial separado do técnico, provisionamento idempotente com compensação, encerramento em que reativar e remover disputam uma só transição atômica, inventário de repositórios com verificação independente e registro de eliminações reaplicado em todo restore. Ver [08](08-ciclo-de-vida-do-tenant.md).
12. DEVE migrar schema e versão em muitos tenants com catálogo de versão por tenant, paralelismo limitado, disjuntor, compatibilidade nos dois sentidos e implantação em anéis; versão única como padrão, tenant fixado só como exceção com prazo. Ver [09](09-evolucao-de-schema-e-versoes-entre-tenants.md).
13. DEVE transformar diferenças entre tenants em dados (configuração em camadas, entitlements, campos por metadados) sobre uma única base de código, classificar todo pedido específico antes de implementar e rodar código do tenant só em sandbox; EVITAR coluna, tabela ou ramificação por cliente. Ver [10](10-configuracao-e-personalizacao-por-tenant.md), [13](13-antipadroes-e-evolucao-da-arquitetura-multi-tenant.md).
14. DEVE incluir tenant em eventos largos, logs e spans e usar tenant como rótulo de métrica só de forma curada, com orçamento de séries; medição para cobrança vai em pipeline próprio, sem amostragem e reconciliado. Ver [11](11-observabilidade-e-medicao-por-tenant.md).
15. DEVERIA oferecer chave por tenant e isolamento dedicado como camada de produto (mesma versão e mesmo plano de controle) quando houver exigência regulada, e destruir a chave na eliminação do tenant, adiando só por obrigação de reter; chave por tenant não substitui autorização. Ver [12](12-criptografia-e-conformidade-por-tenant.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos e modelos de tenancy](01-fundamentos-e-modelos-de-tenancy.md) | Tenant, silo, pool, ponte, híbrido, plano de controle versus aplicação, hierarquia | Início do desenho, decidir o que compartilhar e o que dedicar |
| 02 | [Modelos de isolamento de dados](02-modelos-de-isolamento-de-dados.md) | Banco, schema e linha por tenant, chaves e índices, extensão a cache, busca, fila e objetos | Escolher onde os dados ficam, modelar tabelas e chaves |
| 03 | [Resolução e propagação do contexto](03-resolucao-e-propagacao-do-contexto-de-tenant.md) | Fontes de resolução, contexto explícito e implícito, pools, mensagens, jobs, contexto de sistema | Entrada de requisições, jobs, consumidores, chamadas entre serviços |
| 04 | [Garantia de isolamento e vazamento](04-garantia-de-isolamento-e-prevencao-de-vazamento.md) | Negar por padrão, política no armazenamento, vazamentos laterais, testes, credenciais com escopo | Camada de acesso a dados, cache, busca, arquivos, testes de isolamento |
| 05 | [Noisy neighbor](05-noisy-neighbor.md) | Contenção, detecção, filas justas, shuffle sharding, promoção a dedicado | Lentidão em vários tenants, filas, pools, workers compartilhados |
| 06 | [Quotas por tenant](06-quotas-por-tenant.md) | Quota como contrato, limites rígidos e flexíveis, medição distribuída, falha do medidor | Definir consumo por tenant, limite no caminho da requisição |
| 07 | [Posicionamento e roteamento](07-posicionamento-e-roteamento-de-tenants.md) | Catálogo de tenants, roteador, posicionamento, movimentação viva, residência de dados | Onde o tenant mora, mover ou promover tenant, catálogo fora do ar |
| 08 | [Ciclo de vida do tenant](08-ciclo-de-vida-do-tenant.md) | Provisionamento, suspensão, plano, exportação, restauração, encerramento, tenants de teste | Onboarding, inadimplência, restaurar ou apagar um tenant |
| 09 | [Evolução de schema e versões](09-evolucao-de-schema-e-versoes-entre-tenants.md) | Migração em leque, drift, convivência de versões, anéis, migração pesada compartilhada | Pipeline de migração e release com N unidades |
| 10 | [Configuração e personalização](10-configuracao-e-personalizacao-por-tenant.md) | Configuração em camadas, entitlements, campos personalizados, extensão, sandbox | Pedido específico de cliente, campos customizados |
| 11 | [Observabilidade e medição](11-observabilidade-e-medicao-por-tenant.md) | Cardinalidade, medição de consumo, rateio, console e suporte por tenant | Telemetria por tenant, cobrança por uso, suporte e incidentes |
| 12 | [Criptografia e conformidade](12-criptografia-e-conformidade-por-tenant.md) | Chave por tenant, chave do cliente, descarte por chave, dedicado, evidências de auditoria | Cliente regulado, questionário de segurança, camada premium |
| 13 | [Antipadrões e evolução](13-antipadroes-e-evolucao-da-arquitetura-multi-tenant.md) | Antipadrões, conversão de tenant único, consolidação, sinais de mudança de modelo, prontidão | Converter sistema existente, revisar arquitetura, checklist de produção |

## Ordem de leitura sugerida

- Sistema novo: 01, 02, 03, 04, 10, 08, 11; depois 06 e 07.
- Converter sistema de cliente único: 13, 01, 02, 03, 04, 07.
- Suspeita de vazamento entre tenants: 04, 03, 02, 11.
- Lentidão que atinge vários tenants: 05, 06, 11, 07.
- Crescimento de volume ou tenant gigante: 07, 05, 02, 06, 09.
- Cliente regulado ou exigência de chave própria: 12, 01, 04, 07, 08.
- Migração de schema ou release com muitos tenants: 09, 02, 07, 08.
- Pedido de funcionalidade específica de cliente: 10, 13, 06.
- Cobrança por uso e custo por tenant: 11, 06.
- Onboarding, suspensão, encerramento, restauração: 08, 02, 12.
- Revisão final antes de produção: 13, 04, 05, 08, 11.

## Bibliografia essencial

- Golding, Tod. Building Multi-Tenant SaaS Architectures. O'Reilly, 2024. Citado por conhecimento consolidado em vários tópicos (texto não aberto). https://www.oreilly.com/library/view/building-multi-tenant-saas/9781098140632/
- Guia de arquitetura multitenant (Microsoft Azure Architecture Center): modelos de tenancy, plano de controle, ciclo de vida, identidade, mapeamento de requisições, atualizações. https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/overview
- AWS Well-Architected SaaS Lens e whitepaper SaaS Architecture Fundamentals: silo, pool e ponte, isolamento, identidade, operação. https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/silo-pool-and-bridge-models.html
- OWASP, Multi-Tenant Security Cheat Sheet. https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html
- Chong, Carraro, Wolter. Multi-Tenant Data Architecture. Microsoft, 2006. https://docs.citusdata.com/en/v8.0/_static/mt-data-arch.pdf
- Beyer et al. Site Reliability Engineering, cap. Handling Overload (quotas por cliente, throttling). https://sre.google/sre-book/handling-overload/
- Amazon Builders' Library: Fairness in multi-tenant systems; Workload isolation using shuffle sharding; Avoiding insurmountable queue backlogs. https://builder.aws.com/content/3Eupj3d2bo4fEvlzYbICMZNhQ3B/fairness-in-multi-tenant-systems
- Das et al. Albatross: Lightweight Elasticity in Shared Storage Databases (migração viva de tenants). https://www.vldb.org/pvldb/vol4/p494-das.pdf
- Salesforce. Multitenant Architecture (arquitetura dirigida por metadados). https://architect.salesforce.com/fundamentals/platform-multitenant-architecture
- PostgreSQL, Row Security Policies. https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- Documentação do Citus sobre multi-tenancy e modelagem de dados. https://docs.citusdata.com/en/stable/use_cases/multi_tenant.html
