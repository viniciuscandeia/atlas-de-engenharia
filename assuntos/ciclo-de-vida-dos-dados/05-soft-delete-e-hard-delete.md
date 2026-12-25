---
assunto: ciclo-de-vida-dos-dados
topico: soft-delete-e-hard-delete
resumo: "Exclusão é decisão de projeto: exclusão lógica (marcação), física, tabela de excluídos, estado de ciclo de vida explícito e lixeira com prazo, com seus defeitos recorrentes e a transição programada para eliminação de fato."
quando_ler: "ao desenhar a operação de excluir de uma entidade, ao ouvir 'precisamos poder desfazer' ou 'não pode perder dado', ou ao revisar uma coluna de marcação de exclusão já existente"
relacionados: [ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados, ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte, ciclo-de-vida-dos-dados/06-expurgo-e-expiracao-em-escala, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/09-auditoria-de-dados, ciclo-de-vida-dos-dados/15-direitos-do-titular, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/09-indices]
---
# Soft delete × hard delete

## Conceitos

**Exclusão física (hard delete)**: a linha deixa de existir no armazenamento primário. Consultas, restrições de unicidade e integridade referencial voltam a se comportar como se o dado nunca tivesse existido. Qualquer cópia remanescente (réplicas, backups, logs, índices) é outro problema, tratado em [propagação da exclusão](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md).

**Exclusão lógica (soft delete)**: a linha permanece na tabela principal com uma marcação (um indicador booleano ou, melhor, um carimbo de data/hora de exclusão). A aplicação passa a tratar a linha como inexistente. A marcação é um mecanismo de implementação, não um conceito de negócio.

**Alternativas à marcação na tabela principal:**

- **Tabela de excluídos (arquivo de excluídos)**: ao excluir, na mesma transação, o conteúdo da linha é copiado como instantâneo (tabela espelho ou documento estruturado genérico com `tabela_origem`, `id_origem`, `excluido_em`, `dados`) para uma tabela separada, e a linha original é removida fisicamente. A tabela principal só contém dados vivos.
- **Estado de ciclo de vida explícito**: a "exclusão" do usuário é, no negócio, uma transição com nome e regras (cancelado, descontinuado, encerrado, revogado). O estado faz parte do modelo, é visível, validado e consultável por quem precisa. Não é um sinalizador técnico escondido.
- **Lixeira com prazo**: exclusão lógica deliberada, de curta duração e com expurgo automático (por exemplo 30 dias), exposta ao usuário como recurso de produto (ver e restaurar). O prazo é parte do contrato.
- **Trilha de auditoria / log de mudanças append-only**: o requisito "não perder o histórico" é atendido por um registro separado do que aconteceu, enquanto o dado vivo é excluído de fato.
- **Tombstone (marcador de exclusão)**: em armazenamentos imutáveis ou append-only, e em replicação entre nós, a exclusão é um registro que invalida versões anteriores até que um processo de compactação ou expiração o remova. É exclusão lógica imposta pela arquitetura de armazenamento: a eliminação física tem latência que o projeto precisa conhecer e limitar.

**Por que o assunto existe.** A exclusão lógica é o padrão por inércia: é fácil de explicar, rápida de construir e parece "não perder dado". Mas "excluir" nunca é uma operação sobre uma linha só: afeta unicidade, relacionamentos, consultas, índices, relatórios, retenção e obrigações de eliminação. Escolher exclusão lógica por padrão transfere um custo permanente para toda leitura e adia, sem resolver, a pergunta "quando isso é eliminado de verdade?".

**O que "excluir" significa para o negócio.** Pedidos de "excluir" costumam mascarar outra intenção: um produto "excluído" normalmente é descontinuado (some da busca do cliente, mas o estoque continua visível ao almoxarifado). Histórico não pode ser apagado por cascata: excluir um item de catálogo não deve apagar pedidos, faturas e demonstrativos passados. Descobrir a transição real, suas regras e quem enxerga cada estado é trabalho de modelagem, não de persistência.

**Motivações legítimas e o mecanismo adequado a cada uma:**

| Motivação | Mecanismo adequado |
|---|---|
| Desfazer erro do usuário em curto prazo | Lixeira com prazo (exclusão lógica limitada no tempo) |
| Preservar histórico de negócio (pedidos, contratos) | Estado de ciclo de vida explícito; nunca excluir |
| Auditoria e prova do que aconteceu | Trilha append-only separada |
| Suporte e depuração do que foi excluído | Tabela de excluídos com retenção |
| Obrigação legal de guardar por prazo | Retenção legal ([retenção legal](./04-retencao-legal-e-suspensao-de-descarte.md)), com prazo e fim definidos |
| Reativar conta ou item no futuro | Estado "inativo" no modelo, não "excluído" |
| Exclusão deve ser definitiva (pedido do titular, fim de retenção) | Exclusão física com prova, ver [direitos do titular](./15-direitos-do-titular.md) |

## Regras

1. **DEVE** tratar a escolha do mecanismo de exclusão como decisão registrada por entidade, respondendo: por que o dado precisa sobreviver à exclusão, por quanto tempo, quem pode vê-lo e como ele deixa de existir. Porque: sem essas respostas a exclusão lógica vira armazenamento permanente sem dono.
2. **DEVE** descobrir a intenção de negócio antes de modelar. Se "excluir" significa cancelar, descontinuar, encerrar ou revogar, modelar o estado e as transições com suas regras. Porque: sinalizador técnico invisível não carrega regra, não é consultável por perfil e esconde o significado.
3. **DEVE** dar prazo final a toda exclusão lógica: data de eliminação física calculada na marcação ou política que a determine. Porque: exclusão lógica sem fim é retenção indefinida, incompatível com política de retenção e com obrigações de eliminação ([política de retenção](./03-politica-de-retencao.md)).
4. **DEVE** usar carimbo de data/hora de exclusão (nulo = vivo) e, quando houver, o ator e o motivo, em vez de booleano. Porque: o carimbo permite calcular prazos, ordenar, auditar e restaurar em lote por janela de tempo.
5. **DEVE** garantir que toda leitura de dado vivo exclua marcados por um único ponto de acesso (visão, camada de repositório, política de linha), e que consultas manuais, relatórios, exportações e jobs passem por ele. Porque: um esquecimento do filtro expõe registro excluído a usuários, relatórios ou integrações.
6. **DEVE** definir a unicidade sobre registros vivos: a chave natural (e-mail, documento, apelido) precisa poder ser reutilizada após a exclusão, e a unicidade entre vivos continua garantida pelo banco (mecânica em [índices](../banco-de-dados/09-indices.md)). Porque: restrição de unicidade simples bloqueia recadastro e a verificação só na aplicação sofre condição de corrida.
7. **DEVE** definir explicitamente o que acontece com os dependentes ao excluir logicamente um pai: excluir junto (mesma operação, mesmo identificador de exclusão), impedir a exclusão enquanto houver dependentes vivos, ou desvincular. Porque: a restrição de chave estrangeira continua satisfeita com o pai marcado, então o banco não impede dependentes vivos apontando para pai "inexistente" ([integridade referencial](../banco-de-dados/04-chaves-e-integridade-referencial.md)).
8. **DEVE** registrar, na exclusão em cascata lógica, o evento de origem (identificador da operação que causou a exclusão) em cada registro afetado. Porque: sem ele, restaurar o pai não distingue dependentes excluídos pela cascata dos excluídos antes por outro motivo.
9. **DEVE** rodar a eliminação física por job programado com ordem de dependência explícita (filhos antes de pais) e coberto por teste que quebre quando uma tabela dependente nova for criada. Porque: a eliminação em dependências esquecidas só falha na primeira execução real, possivelmente um ano depois.
10. **DEVE** excluir fisicamente (não apenas marcar) quando a obrigação for eliminar: pedido legítimo do titular, fim de prazo de retenção sem base para guardar, dado sensível sem finalidade. A marcação não atende a essa obrigação. Porque: o dado continua acessível, replicável e recuperável por quem tem acesso direto.
11. **DEVE** definir restauração como operação com regras próprias, não como "limpar o carimbo": validar unicidade contra registros vivos criados desde então, restaurar dependentes pelo identificador de exclusão, reavaliar autorização, reemitir efeitos externos. Porque: exclusões geram efeitos externos (notificações, cobranças, recursos de infraestrutura removidos, cópias em outros sistemas) que a limpeza do carimbo não desfaz.
12. **DEVERIA** preferir tabela de excluídos (ou trilha separada) quando o requisito for retenção para suporte, auditoria ou obrigação, e a restauração for rara. Porque: mantém a tabela viva simples, a unicidade e a integridade nativas, e a eliminação física por prazo vira uma exclusão por data em uma única tabela.
13. **DEVERIA** reservar exclusão lógica no próprio registro para casos em que desfazer é recurso real e frequente do produto (lixeira, reativação de conta com curto prazo) e a tabela é de volume moderado. Porque: é onde o custo permanente sobre as leituras se paga.
14. **DEVERIA** capturar a exclusão na própria transação da operação (cópia para tabela de excluídos e remoção física atômicas, ou marcação dentro da transação do caso de uso). Porque: se a cópia e a remoção divergirem, a linha some sem cópia ou existe nos dois lugares.
15. **DEVERIA** medir a proporção de registros marcados por tabela e alertar quando ela crescer além do esperado. Porque: proporção alta de mortos degrada índices e estimativas do otimizador e indica expurgo que não roda.
16. **DEVERIA** restringir o acesso a registros excluídos a papéis definidos (suporte, auditoria) e registrar cada acesso. Porque: dado excluído é dado que o titular acredita que sumiu.
17. **DEVERIA** limitar o dado retido ao necessário para a finalidade. Se só a existência do registro importa (integridade de histórico, contagem), anonimizar os campos pessoais na exclusão e manter o esqueleto ([anonimização](./12-anonimizacao.md)). Porque: reduz o dano de vazamento e o alcance da obrigação de eliminar.
18. **EVITAR** exclusão lógica como política padrão genérica aplicada a todas as tabelas por framework ou convenção. Porque: espalha o filtro e a quebra de unicidade e integridade por entidades que nunca precisaram de restauração.
19. **EVITAR** cascata física automática de banco sobre dados de alto valor (financeiros, contratuais, de auditoria). Porque: uma exclusão acidental apaga o grafo inteiro de uma vez, sem janela de reversão. Prefira impedir a exclusão com dependentes ou excluir explicitamente em ordem.
20. **EVITAR** depender de restauração como plano de recuperação de erros operacionais. Porque: restaurar a linha raramente restaura o mundo; a recuperação de incidentes deve usar backup e restauração testados ([estratégia de backup](./10-estrategia-de-backup.md)) e, para o usuário, o recurso de lixeira com limites claros.
21. **EVITAR** excluir logicamente e, em seguida, reaproveitar a linha para outro registro (reciclar o identificador). Porque: referências antigas passam a apontar para uma entidade diferente.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| "Excluir" no negócio é uma transição (cancelar, descontinuar, encerrar) | Modelar estado de ciclo de vida explícito com regras e visibilidade por perfil | Seguir abaixo |
| Dado é privado de um único usuário, sem referência de terceiros nem histórico | Exclusão física direta | Seguir abaixo |
| Outras entidades ou histórico dependem do registro (pedidos, faturas, relatórios) | Estado de ciclo de vida; nunca excluir fisicamente enquanto o histórico precisar da referência | Seguir abaixo |
| Usuário precisa desfazer em curto prazo e o desfazer é recurso do produto | Lixeira com prazo, restauração com regras (regra 11) e expurgo automático | Seguir abaixo |
| Precisa reter para suporte, auditoria ou obrigação e restaurar é raro | Tabela de excluídos com retenção, mais trilha de auditoria se houver requisito de prova | Seguir abaixo |
| Requisito é "saber o que mudou e quem excluiu" | Trilha append-only separada; exclusão física do dado vivo | Exclusão física direta |
| Entidade com alta taxa de exclusão (fila, notificação, sessão, evento com validade) | Exclusão física ou descarte por partição de tempo; sem marcação | Marcação só se houver motivo comprovado |
| Há pedido de eliminação do titular ou fim de retenção | Exclusão física (e propagação, ver tópico 07); exceção só com base legal registrada | Seguir a política de retenção |
| Há suspensão de descarte (litígio, investigação) | Reter pelo ponto central de suspensões, não por marcação na linha; retomar o fluxo ao encerrar ([retenção legal](./04-retencao-legal-e-suspensao-de-descarte.md)) | Fluxo normal |
| Armazenamento é imutável (log, árvore de mesclagem, replicação) | Aceitar tombstone; medir e limitar a latência até a eliminação física (compactação forçada, janela máxima) | Exclusão física direta |
| Exclusão lógica já existe e precisa continuar | Aplicar regras 3 a 9 e 15: prazo, filtro único, unicidade entre vivos, cascata registrada, expurgo | Migrar para tabela de excluídos |

> Nota (posição minoritária): há quem defenda a exclusão lógica como padrão seguro para sistemas pequenos e de baixo volume, por ser a opção que "não perde dado" e é reversível com uma atualização simples. A posição dominante nas fontes consultadas é que isso só vale quando o desfazer é realmente usado, a tabela é pequena e a unicidade, os dependentes e o prazo foram tratados; caso contrário o custo recorrente supera o benefício. Outra divergência: parte dos autores considera a tabela de excluídos preferível sempre; outros mostram que, com índices adequados e restauração frequente, a marcação na própria tabela é mais simples. O critério é a frequência de desfazer, o volume de excluídos e a necessidade de relatórios que misturem vivos e mortos.

## Checklist

**Ao planejar**

- [ ] A intenção de negócio de "excluir" foi descoberta e nomeada (estado, transição, regras, quem vê o quê)?
- [ ] Há motivo concreto (desfazer, histórico, auditoria, obrigação) que justifique reter após a exclusão, e o mecanismo escolhido corresponde a ele?
- [ ] Existe prazo e responsável pela eliminação física, com data calculável?
- [ ] A unicidade das chaves naturais vale só entre registros vivos?
- [ ] O destino dos dependentes está definido (excluir junto, impedir, desvincular) para cada relacionamento?
- [ ] Há lista de efeitos externos da exclusão (notificações, cobrança, recursos, cópias) e do que reverter na restauração?
- [ ] A obrigação legal de eliminar foi confrontada com o prazo da lixeira e do expurgo?
- [ ] Existe ponto único de acesso a dados vivos (e a registros excluídos, para papéis autorizados)?
- [ ] O volume esperado de excluídos e a taxa de exclusão foram estimados?

**Ao revisar**

- [ ] Alguma consulta, relatório, exportação, integração ou job lê a tabela sem passar pelo ponto único?
- [ ] Existe teste que prova que registro excluído não aparece em listagens, buscas, contagens e totais?
- [ ] Existe teste do recadastro após exclusão (mesma chave natural)?
- [ ] Existe teste de que excluir um pai com dependentes vivos tem o comportamento decidido?
- [ ] O job de eliminação física tem teste de ordem de dependências, execução repetida (idempotência) e relatório do que foi removido?
- [ ] Restauração e expurgo concorrentes no limite do prazo têm um só vencedor, e o perdedor não informa sucesso?
- [ ] A restauração valida conflitos e restaura só os dependentes da mesma operação de exclusão?
- [ ] A proporção de registros marcados é monitorada e há alerta?
- [ ] O dado excluído é protegido (papéis, auditoria de acesso, mascaramento de campos sensíveis)?
- [ ] O pedido de eliminação do titular chega a registros marcados, não só aos vivos?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todas as tabelas têm coluna de exclusão por convenção, sem decisão por entidade | Decidir por entidade (árvore de Decisões); remover a marcação onde não há restauração nem retenção justificada |
| Marcação sem data de eliminação; registros "excluídos" há anos | Definir prazo, job de expurgo e relatório; migrar histórico para tabela de excluídos |
| Booleano `ativo`/`excluido` sem carimbo, sem ator, sem motivo | Trocar por carimbo, ator e motivo; backfill com a melhor data conhecida |
| Cadastro falha com "já existe" para chave de um registro excluído | Unicidade condicionada a vivos; fluxo explícito de reativar o excluído quando for o mesmo titular |
| Pai marcado como excluído e filhos vivos aparecendo em telas ou relatórios | Cascata lógica com identificador de operação, ou impedir exclusão com dependentes vivos |
| Referência desnormalizada (por exemplo "último pedido" do cliente) aponta para registro excluído | Inventariar referências por cópia e atualizá-las na exclusão; preferir derivar em vez de copiar |
| Relatório financeiro inclui valores de registros excluídos (ou os exclui quando deveria incluir) | Definir a regra por relatório, centralizada em visão; testar com massa que contenha excluídos |
| Busca ou autocompletar mostra dado excluído; índice de busca externo não foi atualizado | Tratar exclusão como evento propagado ([propagação](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)); remover do índice de busca |
| Job de eliminação quebra em chave estrangeira, ou ficou meses sem rodar | Ordem explícita por dependência, teste que falha ao criar tabela dependente nova, alerta de falha |
| Restauração limpa o carimbo e "funciona" em teste, mas deixa dependentes, cobranças e acessos inconsistentes | Restauração como caso de uso com validações e reemissão de efeitos; documentar o que não é reversível |
| Pedido do titular "atendido" marcando o registro como excluído | Exclusão física do dado pessoal, ou anonimização, com prova; propagar |
| Ferramenta de suporte ou analítica consulta o banco direto e vê registros excluídos | Visão única sem excluídos como acesso padrão; acesso a excluídos só por papel e com registro |
| Tabela com 60% de linhas marcadas, índices inchados, consultas lentas | Mover mortos para tabela de excluídos ou arquivo; expurgar; revisar índices |
| Cascata física configurada no banco apagou grafo inteiro por engano | Impedir exclusão com dependentes ou excluir em ordem explícita, com confirmação e janela de lixeira |
| Tombstone em armazenamento imutável nunca é compactado; dado "excluído" persiste por tempo indeterminado | Definir latência máxima de persistência da exclusão, forçar compactação ou rotação por janela e monitorar a idade do mais antigo |

## Exemplo agnóstico

Esquema neutro: pedido (histórico, nunca excluído), cliente com ciclo de vida explícito, rascunho com lixeira e documento com tabela de excluídos.

```text
-- 1. Estado de ciclo de vida explícito (histórico preservado)
tabela produto
  id, nome, sku
  estado   ENUM(ativo, descontinuado, revogado)   -- transições validadas
  estado_em, estado_por
regras:
  ativo -> descontinuado : permitido se não há pedido em aberto sem estoque reservado
  descontinuado -> revogado : permitido quando estoque = 0
visibilidade:
  catálogo do cliente : estado = ativo
  almoxarifado        : estado IN (ativo, descontinuado)
  nenhum DELETE físico; pedidos antigos continuam referenciando produto

-- 2. Lixeira com prazo (desfazer como recurso de produto)
tabela rascunho
  id, dono_id, titulo, corpo
  excluido_em  TIMESTAMP NULL
  excluido_por, operacao_exclusao_id NULL
  eliminar_em  TIMESTAMP NULL          -- = excluido_em + 30 dias
unicidade: (dono_id, titulo) entre registros com excluido_em NULO
leitura  : visão rascunho_vivo = rascunho WHERE excluido_em IS NULL
função excluir(rascunho_id, ator):
  op = nova_operacao_id()
  BEGIN
    UPDATE rascunho SET excluido_em=agora, excluido_por=ator,
           operacao_exclusao_id=op, eliminar_em=agora+30d
      WHERE id=rascunho_id AND excluido_em IS NULL
    UPDATE anexo SET excluido_em=agora, operacao_exclusao_id=op
      WHERE rascunho_id=rascunho_id AND excluido_em IS NULL   -- cascata lógica
  COMMIT
função restaurar(rascunho_id, ator):
  BEGIN
    op = SELECT operacao_exclusao_id FROM rascunho WHERE id=rascunho_id FOR UPDATE
    n = UPDATE rascunho SET excluido_em=NULL, eliminar_em=NULL, operacao_exclusao_id=NULL
          WHERE id=rascunho_id AND excluido_em IS NOT NULL AND eliminar_em > agora_do_banco
    se n = 0: ROLLBACK; retornar "não excluído, prazo vencido ou já eliminado"
    UPDATE anexo SET excluido_em=NULL, operacao_exclusao_id=NULL
      WHERE operacao_exclusao_id=op                                -- só os da mesma operação
  COMMIT        -- violação da unicidade entre vivos: ROLLBACK e pedir novo título
job expurgar_rascunhos (diário, idempotente, por faixa de chave):
  para cada faixa:
    BEGIN
      lote = SELECT id FROM rascunho WHERE id na faixa
               AND excluido_em IS NOT NULL AND eliminar_em <= agora_do_banco FOR UPDATE
      lic = autorizar_descarte("rascunhos", faixa, lote, "prazo")   -- tópico 04; erro: ROLLBACK e parar
      DELETE FROM anexo WHERE rascunho_id IN lic.permitidos         -- filhos primeiro
      DELETE FROM rascunho WHERE id IN lic.permitidos
      INSERT INTO saida ("rascunho.eliminado", ids)                 -- caixa de saída: propagação, tópico 07
      registrar_na_trilha(contagem, faixa de ids, agora)            -- sem dados pessoais
    COMMIT
    encerrar_licenca(lic, executada ou desfeita)
  -- a trava de linha serializa com restaurar: quem confirma primeiro vence e o outro não encontra a linha

-- 3. Tabela de excluídos (retenção para suporte, restauração rara)
tabela excluido
  id, tabela_origem, id_origem, excluido_em, excluido_por, operacao_id
  dados   DOCUMENTO   -- instantâneo da linha, sem segredos
  eliminar_em
função excluir_documento(id, ator):
  BEGIN
    copia = SELECT * FROM documento WHERE id=id
    INSERT INTO excluido(... dados=serializar(copia), eliminar_em=agora+1 ano)
    DELETE FROM documento WHERE id=id        -- falha se houver filhos vivos: decisão explícita
  COMMIT                                      -- as duas escritas valem juntas ou nenhuma
job expurgar_excluidos: por faixa, com a mesma licença: DELETE FROM excluido WHERE id IN lic.permitidos
restauração (manual, via procedimento de suporte):
  validar unicidade e chaves estrangeiras; reinserir; reemitir efeitos externos

-- 4. Pedido de eliminação do titular
  localizar registros vivos E marcados E em tabela de excluídos E em trilha
  eliminar fisicamente ou anonimizar; propagar; registrar prova (sem o dado)
```

## Referências

**Livros**

- Bill Karwin, *SQL Antipatterns* (capítulos sobre modelagem lógica e integridade, incluindo uso de chaves estrangeiras e tratamento de valores ausentes) — https://oreilly.com/library/view/sql-antipatterns/9781680500073 — (não aberto: página da editora recusou o acesso, 403; citado por conhecimento consolidado) — embasa: restrições declarativas de integridade referencial em vez de verificação só na aplicação (regras 6 e 7). Confirmado nesse ponto por Ayende e Brandur, abertos abaixo.
- Martin Kleppmann, Chris Riccomini, *Designing Data-Intensive Applications* (capítulo sobre armazenamento e recuperação; tombstones em log com mesclagem de segmentos) — https://www.google.com/books/feeds/volumes?q=%22Designing+Data-Intensive+Applications%22+tombstone — aberta apenas a entrada de catálogo com o trecho descritivo de que um tombstone marca uma chave excluída para que a mesclagem de segmentos descarte valores anteriores (texto do capítulo não aberto: citado por conhecimento consolidado) — embasa: tombstone como exclusão lógica imposta pela imutabilidade e eliminação física posterior pela compactação. Confirmado pelo artigo Lethe abaixo.

**Artigos/papers**

- Subhadeep Sarkar, Tarikul Islam Papon, Dimitris Staratzis, Manos Athanassoulis, *Lethe: A Tunable Delete-Aware LSM Engine*, SIGMOD 2020 — https://arxiv.org/pdf/2006.04777 — embasa: tombstone invalida versões anteriores; latência de persistência da exclusão potencialmente ilimitada em motores de mesclagem; relevância para direito ao esquecimento e compactação ciente de exclusão (regras 10 e decisão de armazenamento imutável).

**Blogs**

- Brandur Leach, *Soft Deletion Probably Isn't Worth It* — https://brandur.org/soft-deletion — embasa: filtro esquecido que vaza dados, chaves estrangeiras que não protegem dependentes de pai marcado, poda difícil por ordem de dependências, desfazer quase nunca usado e com efeitos externos, tabela de excluídos com instantâneo e remoção/cópia atômica, expurgo por prazo em uma tabela.
- Udi Dahan, *Don't Delete – Just Don't* — https://udidahan.com/2009/09/01/dont-delete-just-dont/ — embasa: "excluir" como transição de negócio (descontinuar, cancelar, revogar), estados explícitos e visibilidade por perfil, histórico que não pode ser apagado por cascata, ressalva de que dado privado de um usuário pode ser excluído e de que filas de alto volume exigem purga física.
- Oren Eini (Ayende Rahien), *Avoid Soft Deletes* — https://ayende.com/blog/4157/avoid-soft-deletes — embasa: exclusão afeta o modelo e não só uma linha, referências desnormalizadas que apontam para registro excluído, questionar o requisito (normalmente auditoria) e atendê-lo com trilha separada.
- gabrielanhaia (dev.to), *Soft Delete vs Archive Table: The Choice That Haunts Your Queries* — https://dev.to/gabrielanhaia/soft-delete-vs-archive-table-the-choice-that-haunts-your-queries-2n8k — embasa: custo da marcação pago em cada leitura, unicidade e índices restritos a vivos, critérios de escolha (taxa de exclusão, frequência de desfazer, relatórios com mortos), partição por tempo para dados que expiram.
- buchanae (dev.to), *The Challenges of Soft Delete* — https://dev.to/buchanae/the-challenges-of-soft-delete-dgl — embasa: acúmulo de dados mortos, expurgo esquecido, backups e migrações mais pesados, restauração como cópia parcial e frágil do fluxo de criação, arquivo por gatilho com registro da causa em cascatas.

**Sites/guias de referência**

- Martin Fowler, *Audit Log* — https://martinfowler.com/eaaDev/AuditLog.html — embasa: registro de "o que aconteceu e quando" como forma simples de rastrear mudanças, com data efetiva e data de registro, separado do dado vivo (a página não trata de exclusão; usada apenas para a trilha como alternativa).
