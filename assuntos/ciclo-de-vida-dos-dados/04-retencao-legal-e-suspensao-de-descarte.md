---
assunto: ciclo-de-vida-dos-dados
topico: retencao-legal-e-suspensao-de-descarte
resumo: "Mecanismo de suspensão (legal hold) que impede expurgo e exclusão de dados sob litígio, investigação ou auditoria: modelo, escopo, precedência sobre retenção e exclusão, preservação comprovável, liberação e retomada do descarte."
quando_ler: "ao projetar qualquer processo que apaga dados (expurgo, exclusão a pedido do titular, rotação de backup) ou ao receber requisito de litígio, investigação ou auditoria"
relacionados: [ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete, ciclo-de-vida-dos-dados/06-expurgo-e-expiracao-em-escala, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/10-estrategia-de-backup, ciclo-de-vida-dos-dados/15-direitos-do-titular, seguranca-por-design/INDICE]
---
# Retenção legal e suspensão de descarte

## Conceitos

**Retenção legal (legal hold, litigation hold)**: obrigação de preservar informação potencialmente relevante para um litígio, investigação ou auditoria, que se sobrepõe a qualquer rotina de descarte. A obrigação nasce de um fato externo ao sistema (decisão jurídica), não de um prazo da política de retenção. A política de retenção responde "por quanto tempo guardar em condições normais" (ver [política de retenção](./03-politica-de-retencao.md)); a suspensão responde "o que impede o descarte agora, apesar do prazo vencido".

**Suspensão de descarte**: a forma técnica da retenção legal. Um registro de suspensão (hold) aplicado a um escopo faz todo processo que apaga, anonimiza, move para fora de alcance ou sobrescreve dados tratar esses dados como intocáveis até a liberação.

**Gatilho**: o dever de preservar surge quando o litígio é razoavelmente previsível (probabilidade crível de envolvimento em litígio, intenção séria de litigar ou ato concreto para iniciar), muitas vezes antes de qualquer ação formal. Citação, notificação de investigação, carta de cobrança ou de cessação, reclamação interna grave e incidente com dano são exemplos. A decisão de que o gatilho ocorreu é humana e jurídica; o sistema só materializa o resultado.

**Custodiante e escopo**: pessoas, contas, sistemas e conjuntos de dados que provavelmente contêm informação relevante. O escopo é delimitado por critérios (titular, conta, período, assunto, sistema), não por "tudo".

**Modelo mental**: o hold é um veto. Descarte é uma operação com precondição "nenhum hold ativo cobre este item". Quando o veto cai, o descarte devido volta a valer e o acúmulo é processado.

**Proporcionalidade**: a preservação deve ser razoável e de boa-fé, ponderando natureza das questões, acessibilidade, valor probatório e custo. Preservar demais gera custo, risco de privacidade e retenção indefinida; preservar de menos expõe a sanções por perda de evidência. A razoabilidade é avaliada com base no que se sabia no momento da decisão.

**Fora do escopo deste tópico**: definição de prazos (ver [política de retenção](./03-politica-de-retencao.md)), trilha de auditoria de segurança (ver [segurança por design](../seguranca-por-design/)) e armazenamento imutável como mecanismo de backup (ver [estratégia de backup](./10-estrategia-de-backup.md)).

## Regras

1. **DEVE** modelar a suspensão como entidade de primeira classe (hold) com identificador, escopo, motivo, autor, data de início, status e referência ao caso, e não como flag solta em cada registro. Porque: uma flag por registro não responde "por que está preso, quem decidiu e até quando", e multiplica pontos de inconsistência.
2. **DEVE** fazer todo caminho que apaga dados consultar o mecanismo de suspensão antes de apagar: expurgo agendado, exclusão a pedido do titular, destruição de chave, descarte de arquivo, expiração de cache persistente, rotação de backup, encerramento de conta, limpeza de ambiente. Expiração nativa do armazenamento não consulta nada: a aplicação do hold retira ou adia o vencimento dos itens cobertos. Porque: um único caminho que ignora o hold destrói a evidência e invalida a defesa de "passos razoáveis".
3. **DEVE** centralizar a decisão "posso apagar?" em um ponto único (serviço, biblioteca ou função de banco) que retorna permitido ou bloqueado com os holds que bloqueiam. Porque: verificação duplicada em cada job diverge com o tempo.
4. **DEVE** falhar fechado: se o serviço de holds estiver indisponível ou a consulta falhar, o descarte não executa. Porque: apagar na dúvida é irreversível; adiar é barato.
5. **DEVE** aplicar a regra "qualquer hold ativo bloqueia": o item é descartável somente se nenhum hold ativo o cobre. Porque: holds de casos distintos se sobrepõem e a liberação de um não pode liberar o item de outro.
6. **DEVE** delimitar o escopo por critérios explícitos e versionados (titular ou conta, período, assunto/categoria, sistemas) e registrar a justificativa de cada critério. Porque: escopo vago congela dados demais e escopo omisso perde evidência.
7. **DEVE** cobrir dados futuros quando o caso exigir (dados criados depois do gatilho que satisfazem o critério). Porque: o dever de preservar se estende à informação criada após a sua origem.
8. **DEVE** impedir alteração do dado preservado: bloqueio de escrita ou cópia preservada imutável, com resumo criptográfico (hash) e carimbo de data registrados na aplicação do hold. Porque: preservar é provar que o conteúdo não mudou; sem hash a preservação não é comprovável.
9. **DEVE** registrar, em trilha apendável, todo evento do hold: criação, alteração de escopo, consulta que bloqueou descarte, notificação, reconhecimento, reemissão, liberação e retomada, cada um com autor e momento. Porque: o processo de preservação pode ser questionado em juízo e a documentação é a defesa.
10. **DEVE** separar papéis: quem pode criar, alterar e liberar um hold (jurídico ou compliance) é distinto de quem opera expurgo (engenharia). Porque: a decisão de liberar é jurídica; engenharia não deve poder remover um veto sozinha.
11. **DEVE** exigir motivo e referência de caso para criar hold e exigir confirmação do jurídico para liberar. Porque: hold sem dono e sem motivo vira retenção indefinida.
12. **DEVE** tratar pedido de exclusão do titular durante hold ativo como "adiado e restrito": não apagar o dado coberto, restringir o uso aos fins do hold, registrar o motivo e responder ao titular conforme a regulação aplicável. Porque: a exceção de exercício e defesa de direitos em processo e a obrigação legal justificam a recusa temporária, mas só enquanto o hold for específico e documentado.
13. **DEVE** retomar a exclusão do titular pendente automaticamente quando o último hold que cobre o item for liberado. Porque: o direito do titular não desaparece, apenas é adiado.
14. **DEVE** exigir revisão periódica de cada hold ativo, com reconfirmação de necessidade por seu responsável. Porque: preservação além da necessidade é custo e risco de privacidade.
15. **DEVE** definir procedimento de liberação com checagem cruzada: antes de liberar um item, verificar se outro hold ou outra obrigação de preservação ainda o cobre. Porque: o fim de um caso não libera o dado de outro.
16. **DEVERIA** manter o dado preservado isolado (partição lógica ou área separada, acesso restrito, uso limitado ao fim do hold) em vez de deixá-lo em operação normal. Porque: reduz exposição e impede que o dado preso continue sendo modificado ou usado para outros fins.
17. **DEVERIA** pré-aprovar com o jurídico a política de abrangência dos holds sobre backups e arquivos, e documentá-la por caso. Porque: a regra geral é não estender o hold a cópias de recuperação de desastre inacessíveis, salvo se forem a única fonte do dado relevante.
18. **DEVERIA** gerar relatório de pendências de descarte retido por hold (volume, idade, caso) para o responsável do hold. Porque: torna visível o custo e a idade da preservação.
19. **EVITAR** hold por "tudo do sistema" ou sem limite de data. Porque: viola proporcionalidade e cria passivo de privacidade.
20. **EVITAR** depender de lembrar usuários de não apagar como única medida. Porque: preservação deve ser imposta pelo sistema; aviso a pessoas complementa, não substitui.
21. **EVITAR** liberar hold e apagar tudo em uma única operação síncrona. Porque: o acúmulo deve ser processado em lotes controlados (ver [expurgo e expiração em escala](./06-expurgo-e-expiracao-em-escala.md)).
22. **DEVE** tornar veto e exclusão indivisíveis em relação à criação do hold: cada lote obtém do ponto central uma licença de descarte antes de apagar e a encerra depois de confirmar; o hold bloqueia novas licenças assim que é gravado e só é declarado aplicado quando as licenças abertas sobre o seu escopo terminam. Porque: consultar e apagar depois deixa uma janela em que o item é destruído com o hold já ativo, sem erro e sem registro.
23. **DEVE** manter holds, escopos e licenças fora do domínio de restauração dos sistemas que eles protegem, e remontar os bloqueios sobre o dado restaurado antes de religar qualquer descarte (ver [restore testado](./11-restore-testado.md)). Porque: um hold criado depois do ponto restaurado sumiria com a restauração e o expurgo apagaria a prova.
24. **DEVE** registrar no mesmo ponto central a suspensão automática que preserva o dado de um pedido de acesso em aberto ([direitos do titular](./15-direitos-do-titular.md)), com tipo próprio: criada e encerrada pelo fluxo do pedido, com vencimento obrigatório, e bloqueando só o descarte por prazo. As regras 10 e 11 valem para o hold jurídico. Porque: ela não nasce de decisão jurídica e, sem vencimento, vira retenção indefinida de todo titular que já fez um pedido.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há litígio previsível, investigação ou auditoria formal e o jurídico decidiu preservar | Criar hold com escopo, motivo e caso; ativar bloqueio em todos os caminhos de descarte | Não criar hold; seguir a política de retenção |
| Os dados relevantes são de uma pessoa ou conta | Escopo por titular/conta + período + categoria | Escopo por assunto/categoria e período; evitar "sistema inteiro" |
| O escopo exato ainda é incerto | Começar conservador (um pouco amplo), com revisão curta agendada para estreitar | Escopo definido: aplicar já, sem margem extra |
| Chega pedido de exclusão e há hold ativo sobre o dado | Adiar apagamento do que o hold cobre, restringir uso, registrar motivo, apagar o que o hold não cobre, responder ao titular | Sem hold: seguir o fluxo de exclusão ([direitos do titular](./15-direitos-do-titular.md)) |
| Retenção por prazo vence em dado sob hold | Manter; o prazo continua contando, o descarte fica pendente | Sem hold: descartar conforme a política |
| O dado está em backup | Aplicar a política pré-aprovada: em regra não estender a backups de recuperação inacessíveis, mas preservar a mídia/cópia quando for a única fonte do dado relevante | Dado disponível em fonte ativa preservada: o backup segue a rotação normal |
| Mais de um hold cobre o item | Item só é liberado quando todos forem liberados | Um hold: liberar com a liberação dele |
| Hold exige preservar conteúdo sem alteração | Cópia imutável com hash e carimbo, ou bloqueio de escrita na fonte | Dado já é apêndice-somente (log): registrar hash do intervalo |
| Hold liberado e há descarte acumulado | Reabrir elegibilidade, reprocessar em lotes com limite de taxa e trilha | Nenhum acumulado: nada a fazer |
| Dados de pessoas em jurisdição com proteção de dados estrita | Envolver jurídico/privacidade antes de aplicar; minimizar escopo; restringir uso; documentar base legal | Jurisdição sem restrição específica: seguir o processo padrão |

> Nota (posição minoritária): parte dos praticantes recomenda estender o hold a todos os backups "por segurança". A orientação dominante (e a da prática de proporcionalidade) é não estender a cópias de recuperação inacessíveis, salvo se forem a única fonte de informação relevante; o custo de restaurar e filtrar tende a superar o valor.

> Nota (divergência de jurisdição): em regimes de proteção de dados rigorosos, a obrigação de preservar imposta por litígio estrangeiro pode não ser aceita como "obrigação legal" que dispense a exclusão; a exceção de defesa de direitos em processo exige conexão concreta com a reivindicação. Trate holds que atravessam fronteiras como decisão do jurídico, não do código.

## Checklist

**Ao planejar**

- [ ] Existe entidade hold com escopo, motivo, autor, caso, status, datas e revisão.
- [ ] Inventário dos caminhos que apagam dados (expurgo, exclusão, rotação, limpeza, encerramento de conta, replicação de exclusão) e todos consultam o ponto central.
- [ ] A consulta falha fechada e a licença de descarte cobre o intervalo entre consultar e apagar.
- [ ] Holds sobrevivem à restauração de qualquer sistema protegido.
- [ ] Escopo expressável por titular/conta, período, categoria e sistema, inclusive dados futuros.
- [ ] Mecanismo de preservação do conteúdo (bloqueio de escrita ou cópia imutável) e registro de hash.
- [ ] Papéis separados: criar/liberar (jurídico) × operar (engenharia).
- [ ] Regra de precedência documentada: hold vence retenção e exclusão do titular; vários holds se somam.
- [ ] Política acordada com o jurídico para backups e arquivos.
- [ ] Fluxo de pedido de exclusão com hold: adiar, restringir uso, registrar, responder.
- [ ] Procedimento de liberação com checagem cruzada e retomada do descarte em lotes.
- [ ] Revisão periódica obrigatória de holds ativos.
- [ ] Trilha apendável de eventos do hold.

**Ao revisar**

- [ ] Nenhum job de descarte executa sem consultar holds (testar com hold ativo e ver o bloqueio; testar também hold criado no meio de um lote).
- [ ] Hold com escopo muito amplo, sem data ou sem motivo foi sinalizado.
- [ ] Exclusão do titular durante hold gera registro e resposta, e é retomada na liberação.
- [ ] Dado preso não pode ser alterado por usuários nem por rotinas de correção.
- [ ] Reidratar um backup não reintroduz dado já descartado nem ignora hold ativo.
- [ ] Hash registrado no início confere com o conteúdo atual.
- [ ] Liberação passa pela checagem cruzada e gera aviso a quem recebeu o hold.
- [ ] Relatório de pendências retidas existe e tem dono.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Job de expurgo apaga sem consultar holds; só o job "principal" consulta | Ponto central de decisão; teste de contrato por caminho de exclusão |
| Flag `em_litigio` por registro sem saber de qual caso | Entidade hold com escopo e vínculo registro-hold |
| Se o serviço de holds cai, o expurgo segue | Falhar fechado |
| Job consulta holds no início e apaga minutos depois | Licença por lote, encerrada após a confirmação; o hold espera as licenças abertas |
| Holds guardados só no banco que eles protegem | Mantê-los fora do domínio restaurado (regra 23) |
| Hold "geral" sem fim, dados congelados por anos | Data de revisão obrigatória, responsável, escopo estreito |
| Engenharia consegue remover hold direto no banco | Separar papéis; alteração só por fluxo auditado |
| Pedido de exclusão negado sem registro nem resposta | Fluxo de exclusão restrita: motivo, restrição de uso, resposta, retomada |
| Dado preso continua sendo editado por rotinas | Bloqueio de escrita ou cópia imutável com hash |
| Liberação apaga tudo de uma vez e derruba o banco | Retomada em lotes com limite de taxa |
| Liberação de um caso apaga dado ainda coberto por outro | Checagem cruzada antes de liberar |
| Backup restaurado traz de volta dado "excluído" durante o hold | Registro de exclusões a reaplicar após restauração (ver [propagação da exclusão](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)) |
| Preservação baseada apenas em e-mail pedindo para "não apagar" | Controle técnico imposto + aviso às pessoas com confirmação de leitura |
| Ninguém sabe quando o hold começou nem quem decidiu | Trilha apendável com autor, motivo e momento |
| Hold cobre dados pessoais em larga escala sem avaliação de privacidade | Revisão conjunta com privacidade, minimização e restrição de uso |

## Exemplo agnóstico

Esquema neutro, no ponto central de suspensões, que não é restaurado junto com os sistemas protegidos (regra 23):

```
hold(
  id, tipo,         -- juridico | pedido_titular (regra 24)
  caso_ref, motivo, criado_por, criado_em,
  status            -- ativo | liberado
  aplicado_em,      -- nulo enquanto houver licença aberta ou item sem preservação
  revisar_em,       -- data obrigatória de reconfirmação
  vence_em,         -- obrigatório em pedido_titular; nulo em juridico
  liberado_por, liberado_em
)

hold_escopo(
  hold_id,
  tipo_criterio     -- titular | conta | categoria | sistema
  valor,
  periodo_inicio, periodo_fim,   -- nulo no fim = inclui dados futuros
  justificativa
)

hold_item_preservado(      -- opcional: materialização do preservado
  hold_id, entidade, entidade_id,
  hash_conteudo, hash_em
)

hold_evento(               -- apendável
  hold_id, tipo, autor, em, detalhe
)

licenca_descarte(
  id, executor, lote,      -- (executor, lote) único entre as abertas
  motivo,                  -- prazo | pedido_titular | encerramento
  itens, status            -- aberta | executada | desfeita
  aberta_em, encerrada_em
)
```

Precondição única de descarte:

```
funcao holds_que_cobrem(item, motivo) -> lista_de_holds:
    -- item traz tipo, id, titular, conta, categoria, sistema e o momento do dado
    retorne SELECT DISTINCT h.id
            FROM hold h JOIN hold_escopo e ON e.hold_id = h.id
            WHERE h.status = 'ativo'
              AND (h.tipo = 'juridico' OU (motivo = 'prazo' E h.vence_em > agora))
              AND cobre(e, item)
              AND item.momento >= e.periodo_inicio
              AND (e.periodo_fim É NULO OU item.momento <= e.periodo_fim)

funcao autorizar_descarte(executor, lote, itens, motivo) -> licenca:
    transacao sob a trava da central:            -- a mesma trava que criar_hold adquire
        se existe licenca aberta de (executor, lote): falhar     -- todo executor retoma primeiro, ver abaixo
        bloqueados = itens com holds_que_cobrem(item, motivo) nao vazio
        gravar licenca(executor, lote, motivo, itens - bloqueados, 'aberta')
        registrar_evento(holds, "descarte_bloqueado", bloqueados)
    qualquer erro ou tempo esgotado: propagar    -- falha fechada: sem licença, nada é apagado
    retorne licenca com permitidos e bloqueados

funcao encerrar_licenca(licenca, resultado)      -- 'executada' ou 'desfeita'; repetível
```

Expurgo e exclusão do titular usam a mesma função:

```
para cada lote de elegiveis_por_retencao():
    iniciar transacao no sistema
        itens = ler lote com trava de linha, reavaliando o critério
        lic = autorizar_descarte("expurgo", lote, itens, "prazo")     -- erro: desfazer e parar
        apagar(lic.permitidos)
    confirmar
    encerrar_licenca(lic, "executada")           -- se a transação foi desfeita: "desfeita"

-- pedido do titular: a parte bloqueada fica adiada, com uso restrito, e é retomada na liberação

ao retomar um executor que caiu:
    confirmar que a transação antiga terminou; conferir se os itens ainda existem
    encerrar_licenca(licenca aberta, "executada" ou "desfeita")
    -- licença aberta não vence sozinha: vencer com a transação ainda viva reabriria a corrida; alertar por idade

criar_hold(dados):
    transacao sob a trava da central:
        gravar hold com status 'ativo' e o escopo       -- a partir daqui nenhuma licença nova cobre esses itens
        abertas = licencas abertas com itens no escopo
    esperar que todas em abertas sejam encerradas (alertar se demorar)
    registrar_evento(hold, "eliminado_antes_da_aplicacao", itens das executadas)
    para cada item no escopo: gravar hash, bloquear escrita ou copiar para area imutavel,
                              retirar ou adiar a expiração nativa
    hold.aplicado_em = agora; registrar_evento(hold, "aplicado")
    -- só agora o jurídico recebe a confirmação; repetir após queda refaz só o que falta
```

Um lote que já tinha licença quando o hold chegou termina, e o que ele apagou consta como eliminado antes da aplicação. Nenhum item é apagado depois de `aplicado_em`.

Liberação e retomada:

```
liberar(hold_id, autor_juridico):                -- hold jurídico; o de pedido_titular é liberado pelo fluxo do pedido
    exige confirmacao do juridico e checagem cruzada
    hold.status = 'liberado'; registrar_evento
    notificar_destinatarios(hold_id, "liberado")
    enfileirar_reavaliacao(hold_id)    -- reprocessa em lotes com limite de taxa

reavaliacao em lotes:
    para cada item antes bloqueado por este hold:
        se elegivel por retencao ou com pedido adiado:
            reabrir a sub-tarefa adiada ou devolver o item ao expurgo
            -- a nova licença decide de novo: outro hold que ainda cubra o item mantém o bloqueio
```

## Referências

**Livros**

- Robert F. Smallwood, *Information Governance: Concepts, Strategies, and Best Practices*, cap. 8 (Information Governance and Legal Functions: legal hold notification, retenção e prontidão para e-discovery) — (não aberto: citado por conhecimento consolidado; o acesso à página do livro na biblioteca digital retornou 403) — embasa: o hold como processo jurídico distinto da política de retenção (confirmado pela fonte aberta da Sedona Conference abaixo).

**Artigos/papers**

- The Sedona Conference, *Commentary on Legal Holds, Second Edition: The Trigger & The Process* (Working Group 1) — https://www.thesedonaconference.org/sites/default/files/publications/Commentary%20on%20Legal%20Holds%20Second%20Edition%20extended%20PC%20period_0.pdf — embasa: gatilho (Guideline 1), proporcionalidade e escopo (Guideline 7), aviso com suspensão de autodeleção (Guideline 8), monitoramento (10), liberação com checagem cruzada (11), leis de proteção de dados (12), tratamento de backups inacessíveis.

**Blogs**

- Everlaw, *Data Preservation and Legal Holds* (guia de eDiscovery) — https://www.everlaw.com/guides/the-everlaw-guide-to-ediscovery/data-preservation-and-legal-holds/ — embasa: gatilho, escopo conservador e reduzido depois, suspensão de exclusão automática, reemissão, liberação com verificação de holds sobrepostos, documentação.

**Sites/guias de referência**

- EDRM, *EDRM Model* — https://edrm.net/edrm-model/ — embasa: preservação como proteção contra alteração ou destruição, ligação com governança da informação e disposição.
- Carnegie Mellon University, Information Security Office, práticas administrativas de e-discovery — https://www.cmu.edu/iso/compliance/e-discovery/admin-practice.html — embasa: suspensão de toda destruição automatizada de dados sob hold, incluindo volumes de backup; lista de sistemas com dados do custodiante; preservação de logs e configurações.
