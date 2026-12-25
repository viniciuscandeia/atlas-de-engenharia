---
assunto: multi-tenancy
topico: evolucao-de-schema-e-versoes-entre-tenants
resumo: "Como migrar schema e implantar versões quando há N bancos, schemas ou unidades por tenant: migração em leque com retomada, registro de versão por tenant, drift, convivência de versões e implantação progressiva por anéis."
quando_ler: "ao projetar o pipeline de migração e de release de um sistema com banco ou schema por tenant, ao decidir se tenants podem ficar em versões diferentes, ou ao planejar uma migração pesada no modelo compartilhado"
relacionados: [multi-tenancy/01-fundamentos-e-modelos-de-tenancy, multi-tenancy/02-modelos-de-isolamento-de-dados, multi-tenancy/05-noisy-neighbor, multi-tenancy/07-posicionamento-e-roteamento-de-tenants, multi-tenancy/08-ciclo-de-vida-do-tenant, multi-tenancy/10-configuracao-e-personalizacao-por-tenant, multi-tenancy/11-observabilidade-e-medicao-por-tenant, banco-de-dados/15-migrations-de-schema]
---
# Evolução de schema e de versão em muitos tenants

Este tópico trata do que **muda** quando a mesma alteração precisa chegar a N unidades de dados e de execução. A técnica de cada migração individual (DDL online, backfill, expand/contract) está em [Migrations de schema](../banco-de-dados/15-migrations-de-schema.md). A ordem entre schema e aplicação, canary e blue/green em geral, e feature flags como mecanismo, estão em [entrega contínua](../entrega-continua/). Versionamento de API está em [APIs e contratos](../apis-e-contratos/). Aqui o foco é a camada acima: orquestrar, registrar, retomar, detectar divergência e escolher a ordem entre tenants.

## Conceitos

**Unidade de migração.** O menor alvo ao qual uma migração se aplica e que pode ter sucesso ou falhar de forma independente: um banco por tenant, um schema por tenant, uma célula (stamp) que agrupa vários tenants, ou o banco compartilhado único. A unidade define o modelo de falha. Veja [modelos de isolamento](./02-modelos-de-isolamento-de-dados.md) e [fundamentos](./01-fundamentos-e-modelos-de-tenancy.md).

**Migração em leque (fan-out).** Aplicar a mesma migração a todas as unidades a partir de uma fila de trabalho. Em modelo isolado (silo), o custo e o tempo crescem linearmente com o número de unidades e o resultado é parcial por natureza: a qualquer momento algumas unidades estão na versão nova e outras na antiga. Em modelo compartilhado (pool), há uma única migração, mas o raio de impacto é todos os tenants de uma vez.

**Registro de versão por tenant.** Um catálogo central (parte do plano de controle) que mapeia cada tenant ao seu estado: versão de schema aplicada, versão de aplicação alvo, anel, estado da última tentativa (pendente, em andamento, ok, falhou) e timestamps. Quando a unidade hospeda vários tenants, versão e tentativa são da unidade, e cada tenant herda as da sua. É a fonte operacional da verdade do rollout. Complementa-se com um registro local em cada unidade (tabela de histórico de migrações), que é a verdade sobre o que a unidade realmente contém.

**Divergência (drift).** Diferença entre o schema real de uma unidade e o schema esperado para a versão que o catálogo diz que ela está. Causas: migração aplicada pela metade, alteração manual de suporte, hotfix aplicado fora do pipeline, restauração de backup antigo, migração aplicada fora de ordem.

**Skew de versão.** Convivência temporária ou permanente de versões diferentes de schema e de aplicação entre tenants. Temporária é inevitável durante qualquer rollout em leque. Permanente (tenant fixado em versão) é uma decisão de produto com custo operacional contínuo.

**Anel de implantação.** Grupo ordenado de tenants ou células que recebe uma versão em sequência: primeiro tenants internos e canário, depois adotantes antecipados, depois a maioria. Cada anel só recebe a versão depois que o anterior passou por um período de observação.

**Tenant canário.** Tenant (interno, de teste ou voluntário) escolhido para receber a mudança primeiro e revelar problemas com baixo custo de negócio.

**Célula (stamp).** Cópia independente da pilha completa que atende um subconjunto de tenants. Facilita a evolução porque cada célula pode ser atualizada separadamente, o que a torna a unidade natural de um anel. Ver [posicionamento e roteamento](./07-posicionamento-e-roteamento-de-tenants.md).

**Por que isto é um problema próprio.** Num sistema de tenant único há um alvo e um resultado binário. Com N unidades surgem falha parcial, estado misto, tempo de execução longo, tenants inalcançáveis (suspensos, em manutenção, inadimplentes) e pressão por exceções contratuais. O ganho de manutenção do multi-tenancy (uma base de código única, uma versão operada) só se mantém se a evolução permanecer sob controle central; a literatura de evolução de software aponta que a manutenção de sistemas multi-tenant pode virar pesadelo quando a complexidade se espalha pelas camadas sem disciplina.

## Regras

### Execução da migração em leque

1. **DEVE** manter um catálogo central com a versão de schema, o estado da última tentativa e o anel de cada tenant, atualizado junto com o resultado de cada migração. Porque: sem ele não há como responder quais tenants estão na versão N, quais estão atrás e quais falharam no meio.
2. **DEVE** manter também o histórico de migrações dentro de cada unidade (banco ou schema) e tratá-lo como a verdade local. Porque: o catálogo central pode divergir da unidade real (falha entre aplicar e registrar); o histórico local viaja com backup, restauração e movimentação do tenant.
3. **DEVE** construir a fila de trabalho a partir do catálogo (tenants com versão abaixo do alvo) e não de uma lista fixa. Porque: torna a execução idempotente e retomável; reexecutar só processa o que falta. Unidade "em andamento" cuja reivindicação venceu também falta: o worker que a segurava caiu.
4. **DEVE** tornar cada migração idempotente por unidade e aplicá-la em transação (ou com marca de progresso) junto com o registro da versão. Porque: sucesso e registro precisam acontecer ou falhar juntos; migrações não transacionais precisam de passos que possam ser repetidos sem efeito duplicado.
5. **DEVE** limitar o paralelismo e tratá-lo como parâmetro da migração, não do orquestrador. Porque: sequencial demora horas; paralelismo total derruba a infraestrutura compartilhada (conexões, I/O, replicação) e dificulta rastrear falhas. Mudanças aditivas e baratas toleram mais concorrência que reescritas de tabela.
6. **DEVE** ter um disjuntor: parar o leque e alertar quando a taxa de falhas passar de um limiar, depois de um número mínimo de falhas. Porque: uma migração defeituosa que falha em todas as unidades não pode continuar a ser disparada; o mínimo evita parar por uma única falha isolada.
7. **DEVE** registrar cada falha com tenant, versão de origem, versão de destino, erro e tempo, e reverter a unidade falha ao estado anterior consistente. Porque: o estado misto só é gerenciável se for observável e se cada unidade estiver sempre em um estado conhecido.
8. **DEVE** exigir que uma unidade atrás por várias versões receba todas as migrações intermediárias, em ordem. Porque: aplicar a versão N diretamente a uma unidade em N-5 é causa comum de falhas difíceis de diagnosticar.
9. **DEVE** usar o schema de referência mais recente (snapshot por release) para provisionar tenants novos, e não reexecutar todo o histórico. Porque: é mais rápido e evita rodar migrações antigas que o código atual já não suporta. Ver [ciclo de vida do tenant](./08-ciclo-de-vida-do-tenant.md).
10. **DEVE** testar a migração em uma amostra representativa de tenants antes do leque, incluindo os maiores e os com histórico mais antigo. Porque: volume de dados e desvios históricos de schema fazem uma migração passar em tenant pequeno e falhar em tenant grande.
11. **DEVERIA** executar a migração por uma tarefa agendada de longa duração e com estado persistido (fluxo de trabalho durável), não por um script que vive no processo do deploy. Porque: leques duram horas e precisam sobreviver a reinícios, pausas e retomadas manuais.
12. **DEVERIA** ordenar a fila para que tenants de baixo risco (pequenos, internos, canário) venham primeiro e os de maior valor ou volume por último. Porque: os problemas aparecem onde custam menos.
13. **DEVERIA** pular com registro explícito os tenants inalcançáveis ou em estado que não aceita mudança (`migrando`, ou `suspenso` em unidade dedicada) e garantir uma passada de recuperação ao reativá-los. Porque: sem isso eles ficam para trás indefinidamente e o skew cresce. Ver [ciclo de vida do tenant](./08-ciclo-de-vida-do-tenant.md).
14. **EVITAR** reconciliar versões por inspeção manual ou por comandos soltos em unidades individuais. Porque: é a principal fonte de drift.
15. **EVITAR** migrações que dependam do tamanho do tenant para terminar em tempo útil sem limite de duração, bloqueio ou corte. Porque: o tenant maior define a cauda do leque e pode estourar a janela.

### Divergência de schema

16. **DEVE** detectar drift de forma ativa e periódica, comparando o schema real de cada unidade com o schema esperado para a versão registrada (por fingerprint ou por diff estrutural), e não só pelo histórico de migrações. Porque: alterações fora do pipeline não deixam rastro no histórico.
17. **DEVE** tratar drift detectado como incidente de severidade proporcional (bloqueia a próxima migração naquela unidade até ser classificado). Porque: migrar sobre uma base divergente tende a falhar no meio ou corromper silenciosamente.
18. **DEVERIA** corrigir drift por migração de reconciliação versionada e auditável, nunca por edição direta. Porque: a correção também precisa ser reproduzível em outras unidades e no schema de referência.
19. **DEVERIA** bloquear o acesso humano de escrita de schema em produção por unidade e exigir que toda mudança passe pelo pipeline. Porque: prevenir é mais barato que detectar.
20. **EVITAR** deixar o schema de referência para novos tenants desatualizado em relação à última migração. Porque: cada tenant novo nasce já divergente.

### Convivência de versões

21. **DEVE** garantir compatibilidade em duas direções durante o rollout: toda versão da aplicação precisa funcionar com o schema N-1 e com o schema N ao mesmo tempo, e o schema N precisa aceitar a aplicação N-1. Porque: durante o leque coexistem tenants em ambos os estados, e a aplicação roteia por tenant.
22. **DEVE** concluir a fase destrutiva (contração) apenas quando nenhuma unidade nem nenhuma instância depender mais do formato antigo, confirmado pelo catálogo. Porque: no leque, a contração em uma unidade ainda atrás quebra quem não migrou. A técnica expand/contract está em [Migrations de schema](../banco-de-dados/15-migrations-de-schema.md).
23. **DEVE** definir e publicar uma política de versões: quantas versões simultâneas o produto sustenta, por quanto tempo um tenant pode ficar atrás e o que acontece no prazo final (atualização forçada). Porque: sem limite, o conjunto de versões cresce e cada correção de segurança precisa ser aplicada a todas.
24. **DEVE** reservar o direito contratual de aplicar correções de segurança e hotfixes críticos a qualquer tenant com aviso mínimo. Porque: tenant fixado em versão vulnerável é risco para a plataforma e para os demais.
25. **DEVERIA** adotar versão única operada para todos como padrão e tratar tenant fixado como exceção paga, com prazo e dono. Porque: cada versão extra multiplica testes, suporte, ambientes e correções.
26. **DEVERIA** permitir adiamento temporário (opt-out com teto) e janela de manutenção por tenant, nunca recusa permanente. Porque: equilibra a necessidade do tenant (calendário, regulação) com a capacidade de operar uma só linha de produto.
27. **EVITAR** ramos de código ou schemas específicos de um tenant. Porque: viram forks que exigem manutenção paralela; diferenças por tenant devem ser configuração ou habilitação. Ver [configuração e personalização](./10-configuracao-e-personalizacao-por-tenant.md).
28. **EVITAR** usar feature flag como mecanismo permanente de diferença entre tenants. Porque: flag é para liberação progressiva e deve ser removida; diferença duradoura é configuração ou direito de uso.

### Implantação progressiva por tenant

29. **DEVE** implantar em anéis ordenados, com um período de observação (bake time) por anel e alarmes que cancelam a promoção automaticamente. Porque: o objetivo é limitar o raio de impacto e descobrir falhas antes que atinjam a maioria.
30. **DEVE** incluir tenants internos e canário no primeiro anel e medir saúde **por tenant** (erro, latência, falha de migração), não só agregada. Porque: a degradação de um tenant pequeno some na média global. Ver [observabilidade por tenant](./11-observabilidade-e-medicao-por-tenant.md).
31. **DEVE** tornar o anel de cada tenant um dado do catálogo, editável sem novo deploy. Porque: mover um tenant sensível para um anel posterior, ou um voluntário para o canário, é operação de rotina.
32. **DEVERIA** aumentar o tamanho dos anéis a cada passo e encurtar o bake time dos anéis tardios. Porque: a confiança cresce com a exposição acumulada e o custo de espera também.
33. **DEVERIA** ordenar tenants dentro e entre anéis por risco: tolerância declarada a mudanças, criticidade contratual (plano), volume e complexidade de dados, regulação, sazonalidade do negócio. Porque: reduz o impacto esperado de um defeito não detectado.
34. **DEVERIA** respeitar janelas por tenant e evitar períodos de pico do tenant (calendário comercial, fechamento contábil), bloqueando promoção nesses períodos. Porque: o risco é o mesmo, o custo para o tenant é muito maior.
35. **DEVERIA** pausar automaticamente novos rollouts enquanto houver alarme ativo em algum anel anterior. Porque: evita empilhar mudanças sobre um problema em curso.
36. **EVITAR** o anel único "todos de uma vez" para mudanças com schema. Porque: a migração é a parte menos reversível da mudança.

### Migração pesada em modelo compartilhado

37. **DEVE** tratar toda migração no banco compartilhado como evento de risco para todos os tenants e preparar controle de carga (limite de taxa, lotes pequenos, pausas) para o backfill. Porque: uma operação longa consome I/O e conexões de todos; ver [noisy neighbor](./05-noisy-neighbor.md).
38. **DEVE** executar mudanças grandes em lotes com limite de taxa adaptativo, observando latência e atraso de replicação dos tenants, e pausar sozinha quando passar de um limiar. Porque: o dano se manifesta como degradação distribuída, difícil de atribuir.
39. **DEVE** evitar operações que travem tabelas compartilhadas por mais que o tempo máximo aceito de bloqueio e usar a variante online da operação quando existir. Porque: o bloqueio atinge todos os tenants simultaneamente.
40. **DEVERIA** ativar o novo caminho de leitura ou escrita por tenant, em anéis, depois que os dados estiverem preparados, em vez de virar para todos de uma vez. Porque: separa a carga pesada (preparação) do risco funcional (ativação), e a ativação é reversível por tenant.
41. **DEVERIA** executar a parte pesada fora de horário de pico agregado e, se os tenants forem de fusos diferentes, por faixa de fuso. Porque: reduz a contenção com o tráfego ao vivo.
42. **DEVERIA** considerar mover os tenants muito grandes para unidades dedicadas antes de uma migração que não escala com o tamanho. Porque: o tenant grande deixa de ditar o risco do restante. Ver [posicionamento e roteamento](./07-posicionamento-e-roteamento-de-tenants.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há banco ou schema por tenant (silo) | Migração em leque a partir do catálogo, com paralelismo limitado, disjuntor e histórico local por unidade | Se for banco compartilhado único, uma migração com controle de carga e ativação por tenant |
| Centenas a milhares de unidades | Orquestrador durável com fila, retomada e painel de estado por tenant | Poucas dezenas: execução por pipeline com paralelismo fixo pode bastar |
| Unidade ficou para trás (suspensa, inalcançável) | Marcar como pendente; na reativação, aplicar todas as intermediárias em ordem | Se o atraso exceder o teto da política, atualizar antes de reativar e comunicar |
| Migração é só aditiva e barata | Paralelismo maior, anéis curtos | Reescrita ou backfill pesado: paralelismo menor, lotes pequenos, canário longo |
| Migração destrutiva (remover, renomear, restringir) | Expandir, migrar, contrair só quando o catálogo mostrar 100% fora do formato antigo | Nunca contrair com unidades ainda no formato antigo |
| Contrato permite tenant fixado em versão | Aceitar como exceção com prazo, preço e custo de suporte explícitos, e teto de versões | Versão única para todos, com adiamento temporário e janela de manutenção |
| Tenants têm exigências regulatórias de aprovação prévia | Anel próprio, depois dos demais, com janela acordada | Anel regular por risco |
| Muitos tenants por unidade (célula) | Usar a célula como unidade do anel; atualizar célula a célula | Um tenant por unidade: anel é lista de tenants no catálogo |
| Correção crítica de segurança | Caminho acelerado, anéis comprimidos, aviso mínimo (previsto em contrato) | Cadência normal |
| Tenant novo | Provisionar a partir do snapshot da versão atual e registrar no catálogo no anel certo | Nunca reexecutar o histórico completo |
| Drift detectado em unidade | Bloquear migração naquela unidade, classificar, corrigir por migração de reconciliação | Se for recorrente, fechar a origem (acesso manual, hotfix fora do pipeline) |

> Nota (posição minoritária): há quem defenda migração preguiçosa (pull): cada unidade consulta um catálogo de scripts e se atualiza no próximo acesso, sem orquestração central nem estado de leque. Funciona para unidades pequenas e autônomas (por exemplo, bancos embutidos por tenant), mas dá pouca visibilidade de rollout, não oferece anéis nem disjuntor e deixa a falha para o caminho de requisição do tenant. A posição dominante nas fontes consultadas é orquestração central com catálogo; o modelo pull só deve entrar com um limite de tempo e um mecanismo de forçar a conclusão.

> Nota (posição minoritária): parte da literatura sobre SaaS trata janela de manutenção com indisponibilidade como prática ultrapassada e recomenda zero downtime sempre. A posição dominante é projetar para zero downtime, mas ainda publicar uma janela regular de mudança por tenant ou por anel para fins de comunicação e de expectativa contratual.

## Checklist

**Ao planejar**

- [ ] A unidade de migração está definida (banco, schema, célula ou banco compartilhado) e o modelo de falha parcial está descrito.
- [ ] Existe catálogo central de versão por tenant e histórico local por unidade, com regra de reconciliação entre os dois.
- [ ] A fila vem do catálogo, a migração é idempotente e a retomada foi testada interrompendo o leque no meio.
- [ ] Paralelismo máximo, limiar do disjuntor e critério de retomada estão definidos por tipo de migração.
- [ ] Os anéis, seus critérios de entrada, o bake time e os alarmes de cancelamento estão definidos; o anel de cada tenant é dado, não código.
- [ ] A política de versões simultâneas, prazo máximo de atraso e atualização forçada está escrita e consta em contrato.
- [ ] Há caminho acelerado e previsto em contrato para correções críticas de segurança.
- [ ] Tenants inalcançáveis têm tratamento definido (pular, registrar, recuperar na reativação).
- [ ] O snapshot de schema por release existe e é usado no provisionamento de tenants novos.
- [ ] Migrações no banco compartilhado têm plano de controle de carga e ativação por tenant.
- [ ] Os tenants muito grandes e os mais antigos fazem parte da amostra de teste.

**Ao revisar**

- [ ] Cada migração é compatível com a aplicação N-1 e a N, e a contração foi separada e condicionada ao catálogo.
- [ ] O orquestrador registra falha com tenant, versões e erro, e não deixa unidade em estado desconhecido.
- [ ] Nenhuma unidade pode ser migrada fora de ordem; unidades atrasadas recebem todas as intermediárias.
- [ ] A detecção de drift roda periodicamente e compara o schema real com o esperado.
- [ ] Não há ramo, schema ou script específico de um tenant fora da configuração.
- [ ] A saúde é medida por tenant durante o bake, incluindo os canários, e não só agregada.
- [ ] O suporte consegue ver, por tenant, a versão atual, a anterior e a data da última mudança.
- [ ] A promoção entre anéis pausa com alarme ativo e respeita janelas por tenant.
- [ ] O backfill no banco compartilhado tem limite de taxa e pausa automática por latência.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Script manual percorre uma lista de tenants em loop, sem registro de resultado | Orquestrador baseado em catálogo, com estado por tenant e retomada |
| Ninguém sabe dizer quantos tenants estão em cada versão de schema | Catálogo de versão por tenant e painel do rollout |
| Migrações de uma versão pulam para a última em tenant atrasado | Aplicar intermediárias em ordem; testar caminho de catch-up |
| Falha em 30% das unidades e o leque continua disparando | Disjuntor com limiar e mínimo de falhas |
| Paralelismo total para "terminar logo" e a infraestrutura compartilhada cai | Paralelismo limitado, configurado por tipo de migração |
| Tenant grande demora dias e segura o fechamento do rollout | Migrar por último, com tratamento próprio ou mover para unidade dedicada |
| Contração (remover coluna) executada com unidades ainda atrás | Contração condicionada ao catálogo mostrar 100% na versão nova |
| Hotfix de suporte aplicado direto no banco do tenant | Bloquear escrita de schema fora do pipeline; reconciliar via migração |
| Schemas diferentes entre tenants "porque sempre foi assim" | Detecção de drift, reconciliação e fechamento da origem |
| Um tenant com ramo de código próprio ou fixado em versão antiga sem prazo | Converter em configuração; política de versões com teto e prazo |
| Número de versões suportadas só cresce | Limite contratual de versões, atualização forçada ao fim do prazo |
| Deploy "todos de uma vez" com migração de schema | Anéis com canário e bake time |
| Promoção continua com alarme aberto em um anel anterior | Bloqueio automático por alarme ativo |
| Migração pesada no banco compartilhado em horário de pico | Lotes com limite de taxa e pausa por latência; fora de pico; ativação por tenant |
| Tenant novo nasce executando todo o histórico de migrações | Provisionar a partir do snapshot da versão atual |
| Média global de erros fica verde enquanto um tenant está fora do ar | Saúde por tenant, com alarme escopado ao canário |
| Flags de liberação permanecem anos como diferença entre tenants | Remover a flag; modelar a diferença como configuração ou direito de uso |

## Exemplo agnóstico

Catálogo e fila (esquema neutro):

```
tenant_catalog(
  tenant_id, unit_id,
  blocked_until, window_rule           -- janela e adiamento por tenant
)

unit_catalog(                          -- a versão de um tenant é a da sua unidade
  unit_id, ring,                       -- ring: 0=interno/canário, 1=adotante antecipado, 2=geral, 3=sensível
  schema_version,
  status,                              -- pending | running | ok | failed | skipped
  claim_id, lease_until,               -- reivindicação do worker, com validade
  last_attempt_at, last_error
)

-- histórico local, dentro de cada unidade
unit_migration_history(version, applied_at, checksum)
```

Leque com paralelismo limitado, disjuntor e retomada:

```
function run_fanout(target_version, ring_filter, max_parallel, breaker):
  queue = SELECT unit_id FROM unit_catalog          -- uma vez por unidade, não por tenant
          WHERE schema_version < target_version
            AND ring IN ring_filter
            AND (status != 'running' OR lease_until < now())   -- worker morto: volta à fila
          ORDER BY ring ASC, unit_size ASC          -- baixo risco primeiro

  results = new SharedCounter()
  pool = WorkerPool(max_parallel, submit = bloqueante)   -- só enfileira quando há worker livre
  for unit_id in queue:
    if breaker.tripped(results): break              -- ex.: falhas >= 3 e taxa > limiar
    pool.submit(migrate_unit, unit_id, target_version, results, breaker)
  pool.wait()
  return results

function migrate_unit(unit_id, target_version, results, breaker):
  if breaker.tripped(results): return
  if unit_has_tenant_that_refuses_change(unit_id):  -- em movimentação, adiado; em unidade dedicada, suspenso
    mark_if_not_running(unit_id, 'skipped', motivo); return    -- recuperado ao reativar (regra 13)

  claim = new_id()
  n = UPDATE unit_catalog SET status = 'running', claim_id = claim, lease_until = now() + T
      WHERE unit_id = :unit_id AND (status != 'running' OR lease_until < now())
  if n == 0: return                                 -- outra execução já está com esta unidade

  unit = connect(unit_id)
  try:
    unit.acquire_exclusive_lock('migracao')         -- da conexão: cai junto com o worker
    start_renewing(unit_id, claim)                  -- renova lease_until; se falhar, interrompe
    local = unit.read_history_max_version()         -- lida já com a trava; é a verdade local
    recorded = catalog.version(unit_id)
    if local < recorded: fail('unidade atrás do catálogo')        -- ex.: backup antigo restaurado
    if local > recorded: catalog.set_version(unit_id, local)      -- caiu antes de registrar: reconcilia
    if not fingerprint_matches(unit, expected_schema(local)): fail('drift detectado')

    for v in range(local + 1, target_version + 1):  -- sempre em ordem, sem pular
      transaction(unit):
        apply(migration[v])
        unit.append_history(v, checksum(migration[v]))
      catalog.set_version(unit_id, v)
    mark(unit_id, claim, 'ok'); results.ok()        -- só grava se a reivindicação ainda for esta
  catch error:
    mark(unit_id, claim, 'failed', error); results.fail()   -- unidade no último estado consistente
  finally:
    unit.close()                                    -- solta a trava
```

Nota de consistência: se o processo cair entre o commit na unidade e a atualização do catálogo, a próxima execução lê a versão local e reconcilia o catálogo, por isso a verdade local vence. A exceção é a unidade que aparece atrás do catálogo: isso indica restauração antiga ou troca de unidade, e exige investigação antes de migrar.

Anéis e promoção:

```
rings = [
  {id: 0, scope: "tenants internos + canário",     bake: "1h",  size: ~1%},
  {id: 1, scope: "adotantes antecipados",           bake: "12h", size: ~5%},
  {id: 2, scope: "maioria, em lotes por célula",    bake: "4h",  size: ~50%},
  {id: 3, scope: "sensíveis / regulados / grandes", bake: "—",   size: resto, janela por tenant}
]

for ring in rings:
  run_fanout(target, [ring.id], max_parallel=8, breaker=2% após >=3 falhas)
  wait(ring.bake)
  if alarm_active(ring) or failure_rate(ring) > limite:
    pause_rollout(); page_oncall(); break           -- não promove, não inicia nova mudança
  -- critério de saída: 0 unidades failed no anel, saúde por tenant estável
```

Migração pesada no banco compartilhado (separar preparação de ativação):

```
phase 1 (expandir):   adicionar estrutura nova, sem uso            -- barato, para todos
phase 2 (preparar):   backfill em lotes, com limite de taxa
          while rows_pending:
            batch = take(rows_pending, size = adaptive_size)
            apply(batch)
            if p95_latency(any_tenant) > limite or replication_lag > limite:
              slow_down()
            sleep(interval)
phase 3 (ativar):     ligar o novo caminho por tenant, em anéis  -- reversível por tenant
phase 4 (contrair):   só quando 100% ativado e estável
```

## Referências

**Livros**

- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024), capítulos sobre automação de implantação multi-tenant, escopo de implantações e releases direcionados (DevOps multi-tenant) — (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403 e a prévia comercial foi bloqueada) — embasa: papel do plano de controle e do catálogo de tenants no rollout, e implantação direcionada por tenant; as regras 29 a 31 estão confirmadas também pelas fontes abertas abaixo.

**Artigos/papers**

- Cor-Paul Bezemer, Andy Zaidman, *Multi-Tenant SaaS Applications: Maintenance Dream or Nightmare?* (IWPSE-EVOL 2010, pp. 88-92) — https://research.tudelft.nl/en/publications/multi-tenant-saas-applications-maintenance-dream-or-nightmare — embasa: a tese de que multi-tenancy facilita a operação mas pode dificultar a manutenção; abri apenas a página bibliográfica (sem texto integral), e o resumo da tese foi confirmado pelo blog do autor abaixo.

**Blogs**

- Cor-Paul Bezemer, *Multi-Tenancy: Maintenance Dream or Nightmare?* (blog do autor, 4/8/2010) — https://multi-tenancy.blogspot.com/2010 — embasa: a manutenção multi-tenant só fica sob controle se a implementação em camadas for bem feita; não trata de schema.
- Amazon Builders' Library, *Automating safe, hands-off deployments* — https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments — embasa: ondas crescentes, estágio de uma única caixa, bake time com mínimo de dados, alarmes que revertem sozinhos, bloqueio de novos deploys com alarme ativo, janelas que evitam períodos de risco (regras 29, 32, 34, 35).

**Sites/guias de referência**

- Azure Architecture Center, *Considerations for updating a multitenant solution* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/updates — embasa: requisitos do cliente, política de versões, adiamento temporário com teto, atualização por tenant, anéis canário/adotante antecipado/usuários, visibilidade de versão por tenant para suporte (regras 23 a 31).
- Azure Architecture Center, *Deployment Stamps pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/deployment-stamp — embasa: célula como unidade de implantação e de anel, atualizações em cadências distintas, drift de configuração e governança como código, custo de mover tenants entre células.
- Azure Architecture Center, *Architectural approaches for the deployment and configuration of multitenant solutions* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/deployment-configuration — embasa: lista de tenants como dado (catálogo) versus configuração, antipadrão de forks por tenant, flag não é mecanismo permanente de diferença.
- *Schema Migrations in Multi-Tenant Systems* (guia de engenharia de backend) — https://alivedise.github.io/backend-engineering-essentials/multi-tenancy/schema-migrations-in-multi-tenant-systems — embasa: catálogo de versão por tenant, fila a partir do catálogo, paralelismo limitado (5 a 10), disjuntor, catch-up em ordem, skew de versões, provisionar a partir do snapshot (regras 1 a 13, 21, 22). Fonte de autoria pessoal; as regras também estão apoiadas pelas fontes da Microsoft e da Amazon.
- Microsoft Learn, *Manage schema in a multi-tenant app* (tutorial arquivado) — https://learn.microsoft.com/en-in/azure/azure-sql/database/saas-multitenantdb-schema-management?view=azuresql — embasa: agente de tarefas que executa mudanças em um grupo de bancos de tenant e mantém um banco-modelo usado para provisionar novos tenants (regra 9).
- Atlas, *Database per tenant* — https://atlasgo.io/use-cases/database-per-tenant — embasa: visão da frota (atualizados, pendentes, falhos), detecção de drift, agrupamento por camada ou localização, canário e execução paralela; material de fornecedor, usado só para corroborar.
- Turso, *How to deploy schema changes to a million databases* — https://turso.tech/blog/how-to-deploy-schema-changes-to-a-million-databases — embasa: a alternativa minoritária de migração preguiçosa (pull) descrita na nota da seção Decisões; o texto não descreve falhas nem anéis.
