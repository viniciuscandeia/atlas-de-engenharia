---
assunto: ciclo-de-vida-dos-dados
topico: politica-de-retencao
resumo: "Como definir, representar como configuração declarativa e comprovar por quanto tempo cada categoria de dado é mantida, a partir de evento gatilho, obrigação legal, necessidade de negócio e risco."
quando_ler: "ao projetar um sistema que guarda dados pessoais ou de negócio, ao criar uma entidade nova, ao definir prazos de expurgo ou ao responder a uma auditoria sobre quanto tempo os dados são mantidos"
relacionados: [ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados, ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados, ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete, ciclo-de-vida-dos-dados/06-expurgo-e-expiracao-em-escala, ciclo-de-vida-dos-dados/08-arquivamento-de-dados, ciclo-de-vida-dos-dados/09-auditoria-de-dados, ciclo-de-vida-dos-dados/10-estrategia-de-backup, ciclo-de-vida-dos-dados/12-anonimizacao, ciclo-de-vida-dos-dados/14-dados-de-producao-fora-de-producao, ciclo-de-vida-dos-dados/15-direitos-do-titular]
---
# Política de retenção de dados

## Conceitos

**Política de retenção** é a decisão documentada, por categoria de dado, de por quanto tempo o dado é mantido, a partir de qual evento, com que justificativa e com que destino ao fim do prazo. Ela responde "quanto tempo e por quê". Executar o descarte é outro problema (ver [Expurgo e expiração em escala](./06-expurgo-e-expiracao-em-escala.md)); suspender o descarte por litígio também (ver [Retenção legal e suspensão de descarte](./04-retencao-legal-e-suspensao-de-descarte.md)).

**Tabela de temporalidade** (retention schedule) é o artefato que materializa a política: uma linha por categoria (série de registros), com descrição, prazo aprovado, gatilho, base, requisitos de proteção e método/destino de disposição. Pode incluir também responsável, local de guarda e data de aprovação.

**Duas obrigações em tensão.** O dever de eliminar (princípio da limitação da conservação: manter o dado identificável apenas pelo tempo necessário à finalidade; no Brasil, o tratamento termina quando a finalidade é alcançada, o dado deixa de ser necessário, o prazo acaba, o titular pede ou a autoridade determina, e o dado é eliminado após o término, salvo exceções) e o dever de guardar (obrigação legal, regulatória, contratual, probatória). A política resolve a tensão por categoria, de forma explícita.

**Prazo = gatilho + duração.** "5 anos" não é um prazo completo. "5 anos contados do encerramento do contrato" é. Sem o evento gatilho, a data de expiração não é calculável. O gatilho pode ser a criação (simples, mas raramente correto), o último uso, a mudança de estado do registro (encerrado, cancelado, quitado) ou um evento externo (fim de vínculo, fim de vida de produto).

**Piso e teto.** Obrigações legais impõem um prazo **mínimo** (não apagar antes). Princípio de limitação e minimização impõem um **máximo** (não manter além do necessário). O prazo adotado fica entre os dois: o maior dos pisos aplicáveis, sem ultrapassar o que a finalidade ou uma base de guarda justifica. Quando só existe teto, adota-se o menor prazo defensável.

**Bases de prazo** (de onde sai o número):

1. Obrigação legal ou regulatória (fiscal, trabalhista, setorial, prevenção à lavagem de dinheiro, saúde).
2. Necessidade de negócio concreta (execução de contrato, suporte, garantia, auditoria, relato).
3. Defesa de direitos e prescrição (guarda probatória pelo prazo em que uma ação ainda pode ser proposta).
4. Risco (sensibilidade, volume, exposição, expectativa razoável do titular): puxa o prazo para baixo.
5. Finalidades especiais (arquivo de interesse público, pesquisa, estatística), com salvaguardas.

**Estado do registro.** O mesmo registro tem retenção diferente por fase: ativo (necessário à operação, sem prazo de expiração enquanto o vínculo existir), encerrado (guarda por obrigação, acesso restrito), expirado (elegível a disposição). A política define a transição e o que muda em cada fase (quem acessa, onde fica, o que é minimizado).

**Disposição.** Fim do prazo leva a: eliminação, anonimização irreversível (ver [Anonimização](./12-anonimizacao.md)), arquivamento em guarda restrita (ver [Arquivamento](./08-arquivamento-de-dados.md)) ou revisão humana. Dado anonimizado de verdade sai do escopo da política de dados pessoais; dado apenas pseudonimizado não sai.

**Dado derivado e cópia.** Toda cópia (cache, réplica, exportação, backup, índice de busca) e todo derivado (agregados com identificação, features, modelos treinados com dados pessoais, relatórios) herdam as restrições da fonte, salvo se forem realmente anônimos. O prazo efetivo de uma cópia é o prazo da política mais a defasagem máxima de sincronização da cópia; em cadeias de cópias, vale a maior soma ao longo da cadeia.

**Laço de retenção.** Quando um dado retorna à própria fonte (um log alimenta um modelo que alimenta o mesmo log), ele pode ser mantido indefinidamente sem que ninguém decida isso. O laço só se quebra com um ponto de anonimização real ou um ponto de corte explícito.

**Política como código.** A política é dado de configuração declarativo, versionado, revisado e aprovado, lido pelo mecanismo de expurgo e pelo inventário. Isso permite que máquinas a apliquem e que auditores a verifiquem, e dá trilha de "qual política valia quando".

## Regras

1. **DEVE** existir uma entrada na tabela de temporalidade para toda categoria de dado do inventário (ver [Inventário e classificação](./02-inventario-e-classificacao-de-dados.md)). Dado sem categoria não tem política e, na prática, fica para sempre. Porque: o que não está no inventário não é governado.
2. **DEVE** definir cada prazo como par (gatilho, duração) e nunca como duração isolada. Porque: sem gatilho não há data de expiração calculável.
3. **DEVE** registrar o evento gatilho como dado de primeira classe no registro (campo de data do evento, estado e responsável pela mudança), com origem confiável (transição de estado do sistema, não digitação livre). Porque: o gatilho errado desloca o prazo inteiro; gatilho ausente congela o dado indefinidamente.
4. **DEVE** documentar para cada prazo a base (norma citada, necessidade de negócio descrita, ou análise de risco) e a data da última revisão. Porque: quem retém precisa justificar e demonstrar a justificativa; "por precaução" não é base.
5. **DEVE** adotar como prazo o maior dos pisos legais aplicáveis e, não havendo piso, o menor prazo que a finalidade sustente. Porque: o teto vem da minimização e o piso, da lei; o excesso de retenção aumenta risco, custo e superfície de vazamento e de descoberta em litígio.
6. **DEVE** manter, quando houver obrigação de guardar uma parte do registro, **apenas os elementos que a obrigação exige**; o restante é eliminado ou anonimizado no prazo da finalidade original. Porque: a obrigação legal justifica a guarda do que ela cobre, não do registro inteiro.
7. **DEVE** restringir o dado em guarda por obrigação ao fim exclusivo dessa obrigação (acesso reduzido, fora de fluxos operacionais, sem reuso para outras finalidades). Porque: a base de guarda não autoriza outros usos.
8. **DEVE** expressar a política em formato declarativo, versionado e validado por esquema, lido pelos processos de expurgo, arquivamento e auditoria, sem prazos fixados em código de aplicação. Porque: prazos espalhados em código divergem, não são auditáveis e exigem deploy para mudar.
9. **DEVE** versionar a política com vigência (data de início e fim de cada versão) e registrar, em cada disposição executada, a versão da política aplicada. Porque: permite provar o que valia na data da decisão.
10. **DEVE** definir a retenção por estado do registro (ativo, encerrado, expirado) e a regra de transição entre estados. Porque: dado ativo não tem expiração por tempo de criação; dado encerrado tem.
11. **DEVE** estender a política aos dados derivados e às cópias: logs, trilhas de auditoria, exportações, índices de busca, caches, replicações, ambientes secundários, caixas de mensagens e backups, cada um com prazo e dono. Porque: é aí que o dado costuma sobreviver à política.
12. **DEVE** atribuir a cada categoria um **dono** (papel, não pessoa) responsável por aprovar e revisar o prazo. Porque: política sem dono não é revisada.
13. **DEVE** tratar dado cujo gatilho ainda não ocorreu como retido, mas com **alerta de gatilho pendente** e teto de espera (ex.: contrato sem encerramento registrado há N anos gera revisão). Porque: "indefinido até o gatilho" é um modo silencioso de retenção infinita.
14. **DEVE** prever o resultado de dois prazos conflitantes sobre o mesmo dado (regra de resolução: prevalece o maior piso legal; teto de finalidade não derruba piso legal) e registrar a decisão. Porque: o conflito aparece em dados compartilhados entre categorias.
15. **DEVE** submeter a política a revisão periódica e a revisão extraordinária por gatilho (mudança de lei, produto novo, nova finalidade, incidente, achado de auditoria). Porque: a política envelhece com o negócio e com a norma.
16. **DEVE** produzir evidência verificável de que a política é cumprida: relatório de idade dos dados por categoria, contagem de registros acima do prazo, registro das disposições (ver [Auditoria de dados](./09-auditoria-de-dados.md)). Porque: demonstrar conformidade é parte da obrigação, não um extra.
17. **DEVE** declarar em cada prazo se ele é piso ou teto e aplicar a **folga** só no lado seguro. Teto (limitação da conservação, prazo prometido ao titular): o expurgo roda antes do limite, para absorver falhas, reprocessamentos e a defasagem das cópias. Piso (obrigação de guarda): o expurgo nunca roda antes do fim do prazo; a folga, se houver, é somada. Porque: atraso operacional não pode ultrapassar um teto, e eliminar antes do piso é irreversível e descumpre a guarda.
18. **DEVERIA** quebrar laços de retenção por anonimização real em um ponto definido do fluxo (ex.: agregação antes do reuso em análise ou treino). Porque: pseudonimizar não muda o prazo; só anonimizar muda.
19. **DEVERIA** associar o rótulo de retenção ao dado na criação (metadado da categoria ou da série), de modo que o dado carregue a regra que o governa, inclusive quando copiado. Porque: reduz a dependência de varredura posterior e de heurísticas.
20. **DEVERIA** definir retenção explícita para dados de menor valor (logs de acesso, anexos, rascunhos, exportações temporárias) e usar padrão curto como fallback. Porque: o esquecimento é a causa mais comum de retenção excessiva.
21. **DEVERIA** definir como o prazo e o gatilho são comunicados ao titular quando a lei exigir informar o período de conservação. Porque: o prazo declarado e o praticado devem coincidir.
22. **EVITAR** prazo único para todo o sistema. Porque: categorias têm obrigações e riscos diferentes; um prazo único ou é curto demais para a obrigação ou longo demais para a minimização.
23. **EVITAR** manter o dado "porque pode ser útil" (análise futura, treinamento hipotético). Porque: finalidade especulativa não é base de prazo; se há valor analítico, defina a finalidade e a versão anonimizada.
24. **EVITAR** gatilhos baseados em data de criação quando o negócio exige guarda após o encerramento do vínculo. Porque: o prazo expira com o vínculo ainda ativo, ou nunca começa a contar.
25. **EVITAR** calcular o prazo por consulta ad hoc de quem executa o expurgo. Porque: a regra deve estar na política, não na cabeça do operador.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há norma que fixa prazo mínimo de guarda para a categoria | Use o maior piso aplicável como prazo; registre a norma como base; elimine o restante do registro no prazo da finalidade | Use o menor prazo que a finalidade e a necessidade de negócio sustentem |
| Há mais de uma norma aplicável ao mesmo dado | Adote o maior piso e registre quais normas coincidem | Siga a única norma e registre-a |
| A obrigação cobre só parte dos campos | Separe: mantenha os campos obrigatórios sob guarda restrita; elimine ou anonimize o resto no prazo da finalidade | Retenha o registro inteiro no prazo único |
| Obrigação de guardar colide com pedido de eliminação do titular | Elimine o que a obrigação não cobre; mantenha o coberto com acesso restrito, informe o titular e programe a eliminação ao fim do prazo (ver [Direitos do titular](./15-direitos-do-titular.md)) | Atenda a eliminação integralmente |
| O gatilho natural (encerramento) só é conhecido depois da criação | Modele o estado do registro e a transição que emite o gatilho; use enquanto isso retenção "ativa" com alerta de gatilho pendente | Use a data de criação ou a do último uso como gatilho, documentando a limitação |
| O negócio quer manter para análise além do prazo | Anonimize ou agregue de verdade e retenha só o resultado | Elimine no prazo |
| O dado é derivado ou copiado da fonte | Herde o prazo da fonte e some a defasagem máxima da cópia | Se anônimo de verdade, defina prazo próprio |
| O dado é log ou trilha | Defina o prazo pela finalidade do log (segurança, auditoria, depuração) e pelo conteúdo pessoal que carrega; minimize o conteúdo na origem | Trate como categoria de baixo valor com prazo curto padrão |
| O prazo já expirou e há litígio, investigação ou ordem | Siga o fluxo de suspensão de descarte | Execute a disposição normal |
| O registro tem prazo e passa a ter nova finalidade | Reavalie: nova finalidade exige base própria e pode estender o prazo só para o que ela cobre | Mantenha o prazo original |
| Incerteza jurídica sobre o piso | Decida com o jurídico, registre a decisão e a data de revisão; não use "o maior prazo possível" como padrão | Adote o prazo documentado e revise com a primeira mudança normativa |

> Nota (posição minoritária): parte da prática de gestão de registros trata prazos longos como seguro contra auditoria e litígio ("guardar por via das dúvidas"). A posição dominante em proteção de dados e em gestão de registros madura é a oposta: reter além do necessário é risco (descoberta em litígio, vazamento, custo), e a política deve ser a fonte da decisão. Sob a regra de piso e teto, o excesso só é aceito quando uma base explícita o sustenta.

> Nota (posição minoritária): alguns programas de gestão de registros usam tabelas de temporalidade apenas por criação/data de documento por simplicidade operacional. Em sistemas, isso falha para categorias cujo prazo corre após um evento de negócio; a posição dominante é modelar o evento gatilho.

## Checklist

**Ao planejar**

- [ ] Todas as categorias do inventário têm linha na tabela de temporalidade (incluindo logs, exportações, anexos, caixas de e-mail e ambientes secundários).
- [ ] Cada linha tem gatilho, duração, base, dono, disposição e requisitos de proteção.
- [ ] O evento gatilho de cada categoria existe como dado confiável no modelo (estado e data da transição).
- [ ] O prazo vem do maior piso legal aplicável ou do menor prazo defensável, com a base registrada e validada pelo jurídico.
- [ ] Obrigações de guarda que cobrem só parte do registro foram separadas dos campos que seguem a finalidade.
- [ ] A política tem formato declarativo com esquema, versão e vigência.
- [ ] A retenção por estado do registro (ativo, encerrado, expirado) e a transição estão definidas.
- [ ] Cópias, derivados e backups têm prazo, defasagem máxima e dono definidos; laços de retenção foram identificados.
- [ ] Gatilhos pendentes têm alerta e teto de espera.
- [ ] A revisão periódica e os gatilhos de revisão extraordinária estão agendados com responsável.
- [ ] A interação com suspensão de descarte e direitos do titular está definida.

**Ao revisar**

- [ ] Nenhum prazo está fixado no código da aplicação fora da política declarativa.
- [ ] Toda disposição registra a versão da política e a categoria aplicadas.
- [ ] Há relatório de idade dos dados por categoria e contagem de registros acima do prazo.
- [ ] Existe verificação direta do estado real dos armazenamentos, não só do código de expurgo.
- [ ] Dados novos (campo novo, tabela nova, exportação nova, ferramenta nova) entraram na política antes de ir para produção.
- [ ] A última revisão de cada linha está dentro do ciclo definido.
- [ ] O prazo comunicado ao titular coincide com o prazo praticado.
- [ ] Nenhum registro com prazo do tipo piso foi eliminado antes do fim do prazo; a folga só antecipa o expurgo de prazos do tipo teto.
- [ ] Os prazos de dado derivado e de cópia incluem a defasagem de sincronização.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Nenhuma coluna ou metadado diz de onde sai o prazo; o time responde "sempre foi assim" | Registrar base e dono por categoria; revisar |
| Prazo expresso só como duração ("5 anos") | Definir o gatilho e armazená-lo como dado do registro |
| Tabela de dados cresce sem parar e nenhum expurgo existe | Incluir a tabela no inventário, atribuir categoria e prazo, ativar disposição |
| Registros com contrato encerrado há anos ainda com estado "ativo" | Corrigir a transição de estado; alerta de gatilho pendente |
| Folga de segurança subtraída de todos os prazos, inclusive da guarda obrigatória | Declarar piso ou teto por prazo; antecipar só o teto |
| Prazo único para todo o sistema | Separar por categoria e por estado |
| Prazos em constantes espalhadas pelo código | Mover para política declarativa lida por todos os consumidores |
| Pedido de eliminação do titular ignorado por "obrigação fiscal" sem análise campo a campo | Aplicar a decisão por campo: eliminar o não coberto, restringir o coberto |
| Dado eliminado na base principal permanece em logs, exportações, caixas de e-mail, índices, caches e ambientes de teste | Inventariar cópias e derivados; incluí-los na política com prazo e dono |
| Modelo ou conjunto analítico alimentado por dado pessoal vive além do prazo da fonte | Definir prazo do derivado; anonimizar antes do reuso; quebrar o laço |
| Backup guardado por prazo arbitrário e nunca revisado | Definir prazo de backup coerente com a política e comunicar o efeito sobre eliminação (ver [Estratégia de backup](./10-estrategia-de-backup.md)) |
| Política em documento de texto sem versão, que ninguém consegue ligar a uma disposição executada | Política declarativa versionada e registro da versão em cada disposição |
| Revisão da política nunca aconteceu | Agendar ciclo, dono e gatilhos extraordinários; registrar o resultado mesmo quando "sem mudança" |
| "Retemos por precaução" como justificativa | Substituir por base explícita ou reduzir o prazo |
| Ambiente de homologação guarda cópia de produção sem prazo | Aplicar a política ou mascarar (ver [Dados de produção fora de produção](./14-dados-de-producao-fora-de-producao.md)) |

## Exemplo agnóstico

Política declarativa (formato neutro, versionado). Cada categoria define gatilho, duração, base, dono, disposição e comportamento por estado.

```yaml
policy_version: 7
effective_from: 2026-01-01
effective_to: null
approved_by: comite-de-dados
review_every_months: 12

categories:
  - id: customer_contract_record
    owner_role: legal
    states:
      active:
        trigger: none            # sem expiração enquanto o vínculo existir
        pending_trigger_alert_after_months: 60
      closed:
        trigger: contract.closed_at
        duration: P5Y
        limit: floor             # piso: nunca eliminar antes
        basis:
          type: legal_obligation
          reference: "<norma citada pelo jurídico>"
          fields_in_scope: [customer_id, contract_terms, payments]
          restrict_access_to: [legal, finance]
    on_expiry: delete            # ou anonymize | archive | review
    fields_outside_obligation:
      trigger: contract.closed_at
      duration: P90D
      limit: ceiling             # teto: nunca manter além
      on_expiry: delete

  - id: access_log
    owner_role: security
    states:
      any:
        trigger: event.created_at
        duration: P180D
        limit: ceiling
        basis: { type: business_need, reference: "investigação de segurança" }
    on_expiry: delete
    contains_personal_data: minimized_at_source

  - id: export_file
    owner_role: data-owner-of-source
    states:
      any:
        trigger: export.created_at
        duration: P30D
        limit: ceiling
        basis: { type: risk, reference: "cópia derivada" }
    on_expiry: delete

derivatives:
  rule: inherit_from_source_plus_max_staleness
  exception: only_if_anonymous
```

Cálculo da data de elegibilidade (pseudocódigo):

```
function eligible_on(record, policy):
  rule = policy.rule_for(record.category, record.state)
  if rule.trigger == none: return NEVER_YET       # ativo, sem prazo
  trigger_date = record.event(rule.trigger)
  if trigger_date is missing:
    flag_pending_trigger(record)                   # alerta, não elimina
    return UNKNOWN
  due = trigger_date + rule.duration
  if rule.limit == floor: return due               # guarda mínima: a folga nunca antecipa
  return due - policy.safety_margin                # teto; o esquema recusa regra sem `limit`

function can_dispose(record, today, policy):
  d = eligible_on(record, policy)
  if d in (NEVER_YET, UNKNOWN): return false
  return today >= d
  # elegível não é autorizado: quem apaga ainda pede a licença de descarte (tópico 04), que consulta os holds
```

Esquema mínimo para o registro da disposição:

```
disposition_log(record_id, category, policy_version, trigger_date,
                duration, limit_kind, disposed_at, action, executor)
```

Relatório de conformidade:

```
select category, count(*) as over_limit
from record_age_view
where today > eligible_on and not on_hold
group by category
-- meta: zero; qualquer valor gera alerta ao dono da categoria

select category, count(*) as disposed_too_early
from disposition_log
where limit_kind = 'floor' and disposed_at < trigger_date + duration
group by category
-- meta: zero; aqui o dano já é irreversível, então qualquer valor é incidente
```

## Referências

**Livros**

- Nishant Bhajaria, *Data Privacy: A Runbook for Engineers* (não aberto: citado por conhecimento consolidado), capítulos sobre classificação de dados e arquitetura de exclusão — https://www.manning.com/books/data-privacy (a página da editora foi aberta e confirma o foco do livro em classificar dados por risco de privacidade, catalogar dados e implementar arquitetura técnica de exclusão; não detalha retenção) — embasa: a relação entre inventário/classificação e exclusão técnica, e a necessidade de definir prazo por categoria antes de automatizar o descarte; confirmado pelo artigo da IAPP e pelo guia de prazos abaixo.
- DAMA International, *DAMA-DMBOK: Data Management Body of Knowledge* (não aberto: citado por conhecimento consolidado), capítulos sobre Data Governance e Document & Content Management — embasa: a retenção como atividade de governança de dados com política, dono e revisão; confirmado pela tabela de temporalidade descrita em https://en.wikipedia.org/wiki/Retention_schedule e pelos princípios de https://www.techtarget.com/it-strategy/definition/Generally-Accepted-Recordkeeping-Principles-the-Principles.

**Artigos/papers**

- Lea Kissner, "Data retention in a distributed system", IAPP — https://www.iapp.org/news/a/data-retention-in-a-distributed-system — embasa: fonte primária única, cópias e derivados com defasagem máxima, laços de retenção, herança de restrições por dado derivado, retenção de logs, folga de execução e monitoramento do estado real.
- Lei nº 13.709/2018 (LGPD), arts. 6º (finalidade, necessidade), 15 e 16 (término do tratamento, eliminação e hipóteses de conservação) — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm — embasa: eventos de término do tratamento, dever de eliminar e exceções de conservação (obrigação legal, pesquisa, transferência, uso exclusivo do controlador anonimizado).
- Regulamento (UE) 2016/679 (GDPR), art. 5(1)(e) e 5(2) — https://gdpr-info.eu/art-5-gdpr/ — embasa: limitação da conservação (forma identificável pelo tempo necessário, exceções para arquivo de interesse público, pesquisa e estatística com salvaguardas) e responsabilização (demonstrar conformidade).
- ISO 15489-1, *Records management* (não aberto: a página da ISO retornou acesso negado; citado por conhecimento consolidado), cláusulas sobre avaliação e retenção de registros — embasa: retenção como decisão de avaliação por série, prazo e disposição; confirmado pelos princípios ARMA e pela tabela de temporalidade abaixo.

**Blogs**

- GDPR Local, "How long should personal data be kept for" — https://gdprlocal.com/how-long-should-personal-data-be-kept-for/ — embasa: três fatores do prazo (obrigação legal, necessidade operacional, impacto sobre o titular), documentação e defesa da decisão, revisão periódica, guarda apenas do que a obrigação exige e cobertura de backups; os exemplos de prazo desse blog são ilustrativos e não vinculam a política (prazos reais exigem validação jurídica).

**Sites/guias de referência**

- Microsoft Learn, "Start retention when an event occurs" — https://learn.microsoft.com/en-us/purview/event-driven-retention — embasa: retenção por evento gatilho (saída de colaborador, fim de contrato, fim de vida de produto), registro retido até o gatilho ocorrer, evento com data e escopo identificado por ativo, e revisão de disposição ao fim do prazo. Atenção ao risco de gatilho sem escopo: aplica o prazo a todo o conteúdo do tipo.
- Wikipedia, "Retention schedule" — https://en.wikipedia.org/wiki/Retention_schedule — embasa: elementos da tabela de temporalidade (série, descrição, prazo aprovado, requisitos de segurança, método de destruição; opcionais: local, responsável, data de aprovação) e o risco de retenção além do exigido (descoberta em litígio).
- TechTarget, "Generally Accepted Recordkeeping Principles" (resumo dos princípios ARMA) — https://www.techtarget.com/it-strategy/definition/Generally-Accepted-Recordkeeping-Principles-the-Principles — embasa: princípios de retenção (período adequado considerando requisitos legais, regulatórios, fiscais, operacionais e históricos), disposição segura, conformidade e responsabilização.

**Fontes tentadas e não acessíveis** (não usadas como base): ico.org.uk (storage limitation), arma.org e gov.br/anpd (sem conteúdo útil ou acesso negado), sumário do livro de Bhajaria no Google Books (bloqueio de acesso).
