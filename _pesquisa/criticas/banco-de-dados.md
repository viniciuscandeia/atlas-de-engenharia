---
assunto: banco-de-dados
tipo: critica de conteudo
data: 2026-12-24
---
# Crítica: banco-de-dados

## Achados

### A01 · alta · [verificável] · `12-transacoes-e-niveis-de-isolamento.md` › Exemplo agnóstico 2 (b), Regra 4, Decisões (write skew)
- **Problema:** a correção "(b) Linha-guarda" (`SELECT * FROM grupo_plantao ... FOR UPDATE` seguido de `SELECT COUNT(*)`) é apresentada logo após o cenário "sob snapshot isolation", e a Regra 4 e a tabela de Decisões a oferecem como defesa geral contra write skew ("snapshot isolation e read committed deixam write skew passar"). Sob SI em que o instantâneo é fixado no primeiro comando da transação, a linha-guarda apenas **travada** (não alterada) não protege: T2 espera o lock, T1 commita sem ter modificado a linha-guarda, T2 obtém o lock sem erro e faz o `COUNT(*)` no instantâneo antigo, lê `qtd = 2` e desativa a outra linha. O write skew acontece igual. A técnica só funciona em read committed (o `COUNT` roda com instantâneo novo, depois do lock) ou se a transação **escrever** na linha-guarda (conflito materializado, que gera erro de serialização em SI).
- **Consequência:** quem usa repeatable read/SI e adota a linha-guarda como o texto manda acredita estar protegido e continua violando a invariante em silêncio.
- **Correção:** declarar o nível em (b): "válido em read committed. Em SI/repeatable read por instantâneo, a linha-guarda precisa ser **atualizada** (ex.: `UPDATE grupo_plantao SET versao = versao + 1 WHERE id = :g`) para que a segunda transação aborte com falha de serialização e repita; apenas travar não basta". Ajustar a Regra 4 e a linha de Decisões no mesmo sentido, e ligar à Regra 16, que já alerta para a mistura de leitura por instantâneo com leitura com lock.
- **Fonte:** https://www.postgresql.org/docs/current/transaction-iso.html — o instantâneo de repeatable read é "as of the start of the first non-transaction-control statement"; o erro de serialização só ocorre "if the first updater commits (and actually updated or deleted the row, not just locked it)".
- **Destino:** aplicado: exemplo (b) passa a atualizar a linha-guarda como primeiro comando, dentro do laço de nova tentativa, com o resultado explicado em read committed e em snapshot; Regra 4, Decisões, checklist e antipadrões alinhados; fonte conferida

### A02 · média · [verificável] · `12-transacoes-e-niveis-de-isolamento.md` › Conceitos (Níveis do padrão; Implementações) e Decisões
- **Problema:** o texto afirma que "SI impede ... lost update" e a tabela de Decisões manda "subir para nível com detecção (SI com first-committer-wins)". Falta o caso mais comum de engano: o "repeatable read" padrão do motor MVCC mais difundido com travamento de intervalo **não** detecta lost update em ler-calcular-escrever com leitura sem lock (não há first-committer-wins; a segunda escrita espera e sobrescreve). O bullet sobre repeatable read descreve três significados e nenhum deles é este ("em outro, bloqueio que impede lost update..." descreve o repeatable read de bloqueio clássico).
- **Consequência:** equipe em repeatable read desse motor conclui que está coberta contra lost update "porque é snapshot" e não aplica `FOR UPDATE`, versão ou atualização atômica.
- **Correção:** acrescentar ao bullet: "em outro, é leitura por instantâneo **sem** detecção de conflito de escrita: não impede lost update nem write skew em leituras sem lock; só as leituras com lock (`FOR UPDATE`/`FOR SHARE`) protegem". Na linha de Decisões, trocar "Subir para nível com detecção" por "...somente se o teste de P4 do banco confirmar que o nível aborta a segunda escrita".
- **Fonte:** https://github.com/ept/hermitage — tabela: MySQL/InnoDB repeatable read (default) não previne P4 (lost update) nem G2-item; PMP e G-single só para transações de leitura.
- **Destino:** aplicado: quarto significado de "repeatable read" acrescentado em Conceitos; Decisões condiciona a subida de nível ao teste de P4

### A03 · média · [julgamento] · `13-locks-e-contencao-no-banco.md` › Exemplo agnóstico 3 (fila) e Decisões ("Item de fila precisa de processamento longo")
- **Problema:** o padrão reivindicar-com-prazo + "recuperação de abandonados" faz com que um worker lento (além do prazo) tenha o item devolvido a `pendente` e processado por outro worker: execução duplicada. O `UPDATE tarefa SET status = 'concluida' WHERE id = :id AND dono = :worker` do worker original afeta 0 linhas e o exemplo não confere o resultado. Em nenhum ponto o tópico diz que o processamento precisa ser idempotente nem que o prazo precisa de folga/renovação.
- **Consequência:** efeito externo executado duas vezes (cobrança, e-mail) em qualquer pausa longa do worker.
- **Correção:** acrescentar regra "DEVE tornar o processamento do item idempotente (entrega ao menos uma vez) e conferir linhas afetadas ao concluir; prazo de reivindicação maior que o pior caso de processamento, ou renovado por heartbeat", com link para `../mensageria-e-processamento-assincrono/` e para leases/fencing em `../concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md`. No exemplo: `n = UPDATE ... AND dono = :worker; se n = 0: descartar resultado/registrar duplicidade`.
- **Fonte:** não se aplica
- **Destino:** aplicado: Regra 21 nova (idempotência, linhas afetadas, prazo ou batimento), Decisões e checklist; no exemplo, dono único por reivindicação, conferência de linhas afetadas e batimento

### A04 · alta · [verificável] · `15-migrations-de-schema.md` › Exemplo agnóstico (job de backfill)
- **Problema:** o lote é lido fora de transação (`SELECT id, nome_completo ... WHERE primeiro_nome IS NULL`) e depois gravado com `UPDATE cliente SET primeiro_nome=..., sobrenome=... WHERE id=linha.id`, sem repetir o predicado. Com dual write ativo (Deploy A), se a aplicação altera `nome_completo` (e grava os campos novos) entre o `SELECT` e o `UPDATE` do job, o backfill sobrescreve os campos novos com a divisão do nome **antigo**. O exemplo contradiz a Regra 38 do próprio tópico (predicado idempotente).
- **Consequência:** divergência silenciosa entre estrutura velha e nova em linhas alteradas durante o backfill; depois da contração o dado correto se perde.
- **Correção:** gravar com o predicado e calcular a partir do valor atual, num único comando por lote: `UPDATE cliente SET primeiro_nome = parte1(nome_completo), sobrenome = parte2(nome_completo) WHERE id > :ultima AND id <= :fim AND primeiro_nome IS NULL`; ou, se o cálculo for na aplicação, `... WHERE id = linha.id AND primeiro_nome IS NULL AND nome_completo = linha.nome_completo`.
- **Fonte:** não se aplica (acompanhamento passo a passo do pseudocódigo)
- **Destino:** aplicado: lote gravado por um único UPDATE por faixa, com `primeiro_nome IS NULL` e cálculo sobre o valor atual; Regra 38 exige o predicado no comando que grava. O SELECT foi mantido para definir o fim do lote e a parada

### A05 · média · [julgamento] · `15-migrations-de-schema.md` › Exemplo agnóstico (Deploy C) e Regras 22 e 26
- **Problema:** (1) "Deploy C: aplicação para de gravar nome_completo" não diz que a coluna velha precisa aceitar a ausência: se `nome_completo` for `NOT NULL` sem default, todo `INSERT` falha a partir do Deploy C. A sequência expand/contract do tópico nunca menciona "relaxar a constraint da estrutura velha antes de parar de escrever". (2) A Regra 26 ("rerodar o backfill depois da troca de escrita") e o "reexecutar backfill (pega a janela)" do Deploy C não têm efeito no exemplo: o dual write (Deploy A) começa antes do backfill e o CHECK já impede nulos; a janela real fica entre o início do backfill e o início do dual write, quando a ordem é a inversa.
- **Consequência:** indisponibilidade de escrita na contração; passo ritual que não cobre a janela que diz cobrir.
- **Correção:** inserir antes do Deploy C: "Migration: `ALTER COLUMN nome_completo DROP NOT NULL` (ou default) — a estrutura velha deixa de ser obrigatória antes de a aplicação parar de gravá-la". Reescrever a Regra 26: "DEVE iniciar o dual write antes do backfill; se a ordem for inversa, rerodar o backfill depois que todas as instâncias estiverem em dual write".
- **Fonte:** não se aplica
- **Destino:** aplicado: Migration 0104 relaxa a coluna velha antes do Deploy C (contração virou 0105); Regras 22 e 26, Decisões e exemplo corrigidos; backfill repetido no Deploy C removido

### A06 · média · [verificável] · `15-migrations-de-schema.md` › Conceitos (três famílias) e Regra 28
- **Problema:** "DDL ... online nativo" é apresentado como a família sem bloqueio, e a tabela sombra só é indicada "quando ... o motor não faz online nativo". Faltam duas propriedades do DDL online nativo: (a) ele ainda precisa de lock exclusivo de metadados curto no início e no fim, portanto entra na fila de locks e trava atrás de transação longa do mesmo jeito; (b) em replicação por comando, a réplica só aplica o DDL depois que ele termina na origem, e o DML concorrente fica atrás dele: DDL online de horas gera horas de atraso de réplica.
- **Consequência:** escolher DDL online nativo em tabela grande com réplicas de leitura ou failover dependente de réplica e descobrir o atraso em produção; rodar DDL "online" sem timeout de lock.
- **Correção:** acrescentar em Conceitos e em Decisões: "DDL online nativo ainda toma lock exclusivo breve de metadados (aplicar timeout de lock e checar transações longas) e pode atrasar réplicas pela duração inteira da operação; com réplicas de leitura ou RPO apertado, preferir tabela sombra com throttle por atraso mesmo quando o motor tem modo online".
- **Fonte:** https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-limitations.html — "Long running online DDL operations can cause replication lag. An online DDL operation must finish running on the source before it is run on the replica"; e "always requires [an exclusive metadata lock] in the final phase".
- **Destino:** aplicado: limites do DDL online em Conceitos, Regra 28 e linha nova em Decisões; fonte acrescentada

### A07 · baixa · [verificável] · `15-migrations-de-schema.md` › Catálogo de operações perigosas (`NOT NULL` direto)
- **Problema:** a única alternativa dada é "Check 'não nulo' sem validar → validar → `NOT NULL` → remover check". Desde a versão 18 do banco relacional de referência a própria constraint `NOT NULL` aceita ser criada sem validação e validada depois, sem o check auxiliar.
- **Consequência:** receita com quatro passos onde dois bastam; baixo risco.
- **Correção:** "Onde o motor aceitar `NOT NULL` não validado, registrar sem validar → validar; senão, check não validado → validar → `NOT NULL` → remover check".
- **Fonte:** https://www.postgresql.org/docs/18/release-18.html — "Allow ALTER TABLE to set the NOT VALID attribute of NOT NULL constraints".
- **Destino:** aplicado: catálogo e antipadrão oferecem `NOT NULL` não validado onde o motor aceita; fonte acrescentada

### A08 · baixa · [verificável] · `INDICE.md` › Bibliografia essencial
- **Problema:** "Andrew Stonebraker e Pavlo, What Goes Around Comes Around... And Around". Os autores são Michael Stonebraker e Andrew Pavlo.
- **Consequência:** citação atribuída a pessoa inexistente.
- **Correção:** "Stonebraker e Pavlo, What Goes Around Comes Around... And Around".
- **Fonte:** https://db.cs.cmu.edu/papers/2024/whatgoesaround-sigmodrec2024.pdf (autores: Michael Stonebraker, Andrew Pavlo) — conferir ao aplicar; nome não reaberto nesta sessão além do registro bibliográfico conhecido.
- **Destino:** aplicado: "Stonebraker e Pavlo" no INDICE; o PDF não abriu nesta sessão, nomes conferidos com a referência completa do tópico 19

### A09 · média · [julgamento] · `17-replicacao-e-replicas-de-leitura.md` › Exemplo agnóstico (`promover`)
- **Problema:** o pseudocódigo escolhe a candidata comparando posições (`posicao_recebida >= max(posicao_confirmada_pelo_quorum)`) e só **depois** executa `cercar(lider_antigo)`. Em falso positivo de detecção (líder vivo, caso que o próprio tópico lista), o líder continua confirmando commits com outras réplicas do quórum entre a medição e o cerco; a escolhida é promovida sem essas escritas confirmadas. Contradiz a Regra 7 ("cercado antes ou no mesmo ato da promoção").
- **Consequência:** perda de escrita confirmada mesmo em modo síncrono por quórum, exatamente o que o modo deveria impedir.
- **Correção:** mover `cercar(lider_antigo)` para a primeira linha de `promover` e só então ler posições e escolher a candidata; comentar "posições só valem depois que o líder antigo parou de confirmar".
- **Fonte:** não se aplica (acompanhamento do pseudocódigo em cenário de falha)
- **Destino:** aplicado: cerco é o primeiro passo de `promover`, com aborto se não confirmado; também em Conceitos, Regra 7, checklist e INDICE; escolha pela maior posição recebida e registrada para sobreviver a repetição

### A10 · baixa · [julgamento] · `17-replicacao-e-replicas-de-leitura.md` › Exemplo agnóstico (`ler`)
- **Problema:** (1) leituras monotônicas dependem só de `sessao.replica_fixa`; quando a réplica fixa sai de `candidatas`, a sessão cai em outra réplica que só precisa ter alcançado `ultima_posicao_escrita`, e pode estar atrás do que a sessão já leu. A Regra 4 exige monotonia; o exemplo não a entrega na troca de réplica. (2) `candidatas[0]` é usado sem checar lista vazia.
- **Consequência:** "item aparece e some" na troca de réplica; erro de execução quando todas as réplicas estão acima do limite.
- **Correção:** guardar também `sessao.ultima_posicao_lida = max(..., r.posicao_aplicada)` a cada leitura e exigir `r.posicao_aplicada >= max(ultima_posicao_escrita, ultima_posicao_lida)`; `se vazio(candidatas): retornar lider.executar(consulta)`.
- **Fonte:** não se aplica
- **Destino:** aplicado: exemplo guarda `ultima_posicao_lida`, exige o maior dos dois pisos e trata lista vazia; Regra 4 ajustada

### A11 · baixa · [verificável] · `17-replicacao-e-replicas-de-leitura.md` › Conceitos (Quórum; Promoção; Roteamento) e Notas
- **Problema:** os encaminhamentos para outros assuntos apontam para a raiz: "ver o assunto de sistemas distribuídos em [`../`](../)", "resiliência em [`../`](../)", "operação e continuidade em [`../`](../)", "redes e infraestrutura em [`../`](../)" (6 ocorrências). Os tópicos donos já existem (`../sistemas-distribuidos-e-consistencia/09-quoruns.md`, `10-conflitos-em-replicacao-multi-lider-e-sem-lider.md`, `08-garantias-de-sessao.md`, `12-consenso-e-maquina-de-estados-replicada.md`). Além disso, as seções "Quórum (sem líder)" e "Conflitos de escrita" repetem em detalhe o que a fronteira atribui ao assunto 7.
- **Consequência:** o agente não chega ao tópico dono; manutenção duplicada de quórum e conflitos em dois assuntos.
- **Correção:** trocar os links por caminhos de tópico; reduzir "Quórum" e "Conflitos de escrita" a um parágrafo cada com o efeito operacional e o link.
- **Fonte:** não se aplica (verificado na árvore de `assuntos/`)
- **Destino:** aplicado: links apontam para os tópicos donos; "Quórum" e "Conflitos de escrita" reduzidos a um parágrafo cada, títulos mantidos

### A12 · média · [julgamento] · `18-sharding.md` › Exemplo agnóstico (mover shard lógico 17) e Regra 17
- **Problema:** o passo 5 ("pausar escritas do shard 17 por poucos segundos, esperar lag zero, publicar shard_map(17) = srv9") não bloqueia a escrita **na origem**. Um roteador com mapa em cache defasado (risco que a Regra 10 reconhece) continua gravando em `srv1.s017` depois do corte; com a replicação já invertida (passo 6, srv9 → srv1), essa escrita nunca chega ao srv9 e some quando a origem é apagada (passo 7).
- **Consequência:** perda silenciosa de escritas no resharding.
- **Correção:** passo 5: "tornar `srv1.s017` somente leitura no próprio banco (revogar escrita/negar a faixa) — não só pausar no roteador —, esperar lag zero, publicar o mapa com `versao+1`; a origem permanece negando escrita daí em diante; roteador que recebe 'shard movido' recarrega o mapa e repete". Acrescentar à Regra 17: "o corte de escrita é imposto na origem".
- **Fonte:** não se aplica (o fluxo de referência citado no tópico, https://vitess.io/docs/reference/vreplication/reshard/, não foi reaberto nesta sessão)
- **Destino:** aplicado: corte de escrita imposto na origem, com limite e desfazer; replicação reversa inicia antes de liberar o destino; Regra 17 ajustada; fluxo de referência reaberto e confirma origem somente leitura

### A13 · média · [verificável] · `23-cdc-captura-de-mudancas.md` › Exemplo agnóstico (consumidor idempotente)
- **Problema:** `versao_gravada[e.chave] = e.origem.posicao_log` é executado **incondicionalmente**, depois dos dois `SE`. Um evento repetido antigo (posição 90 quando o destino já aplicou 100) é corretamente ignorado, mas rebaixa a versão gravada para 90; o próximo repetido (95) passa no teste `95 >= 90` e regride o destino para o estado 95.
- **Consequência:** o destino volta no tempo durante todo reenvio pós-falha, e fica regredido se o reenvio for interrompido antes de reentregar o evento mais novo; o mecanismo de deduplicação do exemplo não deduplica.
- **Correção:** `se e.origem.posicao_log <= versao_gravada[e.chave]: ignorar` (retornar); caso contrário aplicar o efeito e gravar a versão, ambos na mesma transação do destino. Em remoção, manter a versão como lápide.
- **Fonte:** não se aplica (acompanhamento do pseudocódigo)
- **Destino:** aplicado: consumidor ignora posição menor ou igual sem tocar na versão; efeito e versão na mesma transação; lápide na remoção; linha do snapshot incremental recebe a posição da marca alta

### A14 · média · [verificável] · `23-cdc-captura-de-mudancas.md` › Conceitos (formato do evento, identidade de réplica) e Exemplo (consumidor)
- **Problema:** o texto diz que a identidade de réplica só afeta a imagem "antes". No motor de referência, valores grandes armazenados fora da linha que **não mudaram** também ficam fora da imagem "depois" (o captador põe um marcador no lugar), salvo identidade de linha inteira. O consumidor do exemplo faz `upsert destino[e.chave] = e.depois`, que gravaria o marcador sobre o valor real.
- **Consequência:** colunas de texto/JSON grandes corrompidas no destino a cada atualização de outra coluna.
- **Correção:** acrescentar em Conceitos e em Regras: "valor grande inalterado pode vir ausente/marcado em `depois`; o consumidor DEVE aplicar atualização parcial ignorando colunas marcadas como indisponíveis, ou a tabela usa identidade de linha inteira (com o custo de log)"; ajustar o upsert do exemplo.
- **Fonte:** https://debezium.io/documentation/reference/stable/connectors/postgresql.html (seção "Toasted values") — "any unchanged TOAST column value that is not part of the replica identity is not contained in the event ... the connector returns a placeholder value".
- **Destino:** aplicado: Conceitos, Regra 21 nova, checklist e upsert parcial no exemplo, com re-snapshot quando a linha não existe no destino

### A15 · baixa · [verificável] · `23-cdc-captura-de-mudancas.md` › Conceitos (Limites deste tópico)
- **Problema:** "Padrão outbox e saga: ver [../sistemas-distribuidos-e-consistencia/](../integracao-e-legado/)": o rótulo diz um assunto e o destino do link é outro. O dono é `../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md` e `15-saga.md`.
- **Consequência:** link leva ao assunto errado.
- **Correção:** `[escrita dupla e outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md)` e `[saga](../sistemas-distribuidos-e-consistencia/15-saga.md)`.
- **Fonte:** não se aplica
- **Destino:** aplicado: links para os tópicos 14 e 15 do assunto dono

### A16 · baixa · [verificável] · `01-fundamentos-do-modelo-relacional.md` › Decisões (linha "linhas de A com correspondente em B")
- **Problema:** "`IN` é equivalente seguro quando só há NULLs na lista". A frase diz o contrário do que quer: com lista só de NULLs, `IN` nunca é verdadeiro. O fato correto é que `IN` (positivo) continua equivalente a `EXISTS` no `WHERE` **mesmo quando** há NULLs na lista, porque desconhecido e falso descartam a linha do mesmo jeito.
- **Consequência:** leitura literal leva a crer que `IN` só é seguro em um caso degenerado, ou que lista com NULL é exigida.
- **Correção:** "`IN` é equivalente seguro mesmo quando há NULLs na lista (a armadilha é só do `NOT IN`)".
- **Fonte:** https://www.postgresql.org/docs/current/functions-comparison.html e a própria tabela-verdade do tópico (regra 5, exemplo 1).
- **Destino:** aplicado: frase corrigida como proposto

### A17 · baixa · [julgamento] · `03-modelagem-logica-e-normalizacao.md` › Regra 19 e Exemplo (caso `orientacao`)
- **Problema:** a Regra 19 manda "ficar em 3FN e proteger a DF não preservada por outro meio", mas ao ficar em 3FN nenhuma DF deixa de ser preservada; o que fica **sem garantia estrutural** é a DF cujo determinante não é superchave (`orientador → departamento`). O exemplo declara unicidade em `(aluno, departamento)` e trata a repetição de `departamento` como "aceita e registrada", sem nada que impeça o mesmo orientador aparecer com dois departamentos.
- **Consequência:** esquema em 3FN que aceita estado contraditório, justamente a anomalia que o tópico diz evitar.
- **Correção:** reescrever a Regra 19: "ao ficar em 3FN, proteger a DF de determinante não chave"; no exemplo acrescentar `orientador(orientador PK, departamento, UNIQUE (orientador, departamento))` e FK composta `orientacao(orientador, departamento) → orientador(orientador, departamento)`.
- **Fonte:** não se aplica
- **Destino:** aplicado: Regra 19 e Decisões falam da DF de determinante não chave; exemplo ganhou a tabela `orientador` e a FK composta

### A18 · baixa · [julgamento] · `05-modelagem-fisica-e-tipos-de-dados.md` › Regra 2
- **Problema:** "DEVE usar inteiro de 32 bits como padrão para contadores e identificadores com teto conhecido, e inteiro de 64 bits quando o crescimento puder passar de ~2 bilhões". O padrão fica invertido em relação a `../tempo-dinheiro-e-identificadores/11-identificadores-sequenciais.md`, Regra 3 ("DEVE usar largura de 64 bits (ou maior) para identificadores internos novos de tabelas que crescem") e ao tópico 24 ("64 bits para chaves de tabelas de alto volume"). Não é contradição direta, porque a regra ressalva "teto conhecido", mas nada define esse teto para uma chave primária, e o ganho de 4 bytes costuma ser anulado pelo alinhamento que o próprio tópico descreve.
- **Consequência:** agente lendo só o tópico 05 cria chaves de 32 bits por padrão; o estouro aparece anos depois, em produção.
- **Correção:** "DEVE usar 64 bits para chave primária substituta e para qualquer identificador gerado por sequência; 32 bits só para domínios fechados e pequenos (tabelas de domínio, contadores com teto de negócio)". Apontar para o tópico 11 do assunto 14.
- **Fonte:** divergência de padrão conferida em `assuntos/tempo-dinheiro-e-identificadores/11-identificadores-sequenciais.md` (linhas 33, 39, 60, 109).
- **Destino:** aplicado: Regra 2 com 64 bits como padrão de chave e link para o tópico 11 do assunto 14; pseudocódigo do próprio tópico e regra-núcleo 5 do INDICE alinhados

### A19 · média · [verificável] · `06-desnormalizacao-consciente.md` › Exemplo agnóstico (contador com acúmulo em lote)
- **Problema:** `UPDATE contador_visualizacao c SET valor = valor + (SELECT COUNT(*) FROM log_antigo l WHERE l.objeto_id = c.objeto_id)`: (1) objeto que ainda não tem linha em `contador_visualizacao` nunca é contado (as visualizações do log somem); (2) o comando reescreve **todas** as linhas do contador, inclusive as que somam zero; (3) a troca do log e o descarte de `log_antigo` não aparecem dentro da transação, então reexecutar após falha soma o mesmo delta duas vezes, contra a Regra 6 do próprio tópico.
- **Consequência:** contadores subcontados para objetos novos, dupla contagem em reexecução e escrita em massa a cada lote.
- **Correção:** `INSERT INTO contador_visualizacao (objeto_id, valor) SELECT objeto_id, COUNT(*) FROM log_antigo GROUP BY objeto_id ON CONFLITO (objeto_id) ATUALIZAR valor = valor + novo.valor; apagar/truncar log_antigo` — tudo na mesma transação; ou marcar o lote como aplicado por identificador de lote.
- **Fonte:** não se aplica (acompanhamento do pseudocódigo)
- **Destino:** aplicado: congelamento do log explícito, upsert e esvaziamento na mesma transação, retomada após queda, um executor por vez

### A20 · baixa · [verificável] · `08-armazenamento-interno-e-motores.md` › Exemplo agnóstico (LSM, `ler`)
- **Problema:** `v = memtable.achar(chave)` não é seguido de retorno; o laço sobre os arquivos sobrescreve `v` e devolve um valor **mais antigo** do disco, e se nenhum arquivo tiver a chave a função termina sem devolver o valor da memtable.
- **Consequência:** o exemplo descreve leitura que ignora a escrita mais recente, o oposto da regra "do mais novo ao mais velho" do próprio texto.
- **Correção:** `v = memtable.achar(chave); se v != nulo: retornar v` antes do laço; `retornar nulo` ao final.
- **Fonte:** não se aplica
- **Destino:** aplicado: retorno da memtable e `retornar nulo` acrescentados

### A21 · média · [verificável] · `16-particionamento.md` › Migração de tabela existente, Rota A (passos 1 a 3)
- **Problema:** o passo 1 cria a tabela particionada com a chave primária ajustada para `(id, chave_de_partição)`; o passo 3 anexa a tabela antiga em "transação curta". A tabela antiga só tem o índice da chave primária original (`id`). Ao anexar, o banco exige em cada partição um índice equivalente a cada índice da tabela pai; se não existe, ele o **constrói durante o anexo**, sob o bloqueio forte da operação. O roteiro só manda pré-validar a restrição de verificação, não pré-criar os índices.
- **Consequência:** a "transação curta" do passo 3 vira construção de índice único sobre a tabela inteira com a tabela bloqueada (minutos a horas em tabela grande), exatamente o que a rota promete evitar; com limite de espera por bloqueio, a troca simplesmente nunca conclui.
- **Correção:** acrescentar passo antes da troca: "criar na tabela antiga, de forma concorrente/online, um índice equivalente a cada índice (inclusive o único da nova chave primária) da tabela particionada; o anexo então só vincula os índices existentes". Citar no passo 5 que o tempo depende da restrição **e** dos índices.
- **Fonte:** https://www.postgresql.org/docs/current/sql-altertable.html (ATTACH PARTITION: "if a valid equivalent index already exists in the partition, it will be attached [...]; otherwise, a new corresponding index will be created").
- **Destino:** aplicado: passo novo na Rota A e Regra 9: índices equivalentes antes do anexo. Além da correção proposta, índice de chave primária ou unicidade precisa sustentar restrição do mesmo tipo (conferido no código-fonte do motor)

### A22 · baixa · [verificável] · `16-particionamento.md` › Regra 19
- **Problema:** "Porque: o roteamento ocorre depois do gatilho de linha em muitos bancos e a linha não muda de destino". A justificativa está invertida: se o roteamento ocorresse depois do gatilho, a alteração feita pelo gatilho mudaria o destino. A linha não muda de destino porque o roteamento acontece **antes** do gatilho de linha da partição.
- **Consequência:** a regra está certa, o motivo ensina o modelo mental errado (leitor conclui que um gatilho na tabela pai resolve).
- **Correção:** "Porque: a linha é roteada antes de o gatilho de linha da partição disparar; o gatilho não pode mudar a partição de destino (o banco rejeita ou ignora)".
- **Fonte:** https://www.postgresql.org/docs/current/ddl-partitioning.html, 5.13.2.3 Limitations ("BEFORE ROW triggers on INSERT cannot change which partition is the final destination for a new row"): sustenta a regra; a inversão do motivo decorre da lógica da própria frase do tópico.
- **Destino:** aplicado: motivo da Regra 19 corrigido

### A23 · baixa · [julgamento] · `16-particionamento.md` › Antipadrões ("FK de outra tabela apontando para a tabela particionada") e Decisões ("Particionar apenas tabelas folha")
- **Problema:** a Regra 16 condiciona ("quando o banco a restringe"), mas o antipadrão e a linha de decisão tratam toda chave estrangeira que entra em tabela particionada como sinal a corrigir trocando por "verificação na aplicação" ou removendo a FK. A restrição é de um motor específico (a referência citada é a de limitações do MySQL); o outro banco usado como fonte aceita FK de e para tabela particionada.
- **Consequência:** agente remove integridade declarativa onde o banco a oferece e a troca por checagem na aplicação, que o tópico 04 trata como exceção.
- **Correção:** condicionar o sinal: "FK para tabela particionada em banco que não a suporta"; na correção, pôr como primeira opção "manter a FK quando o banco a suporta, medindo o custo de verificação".
- **Fonte:** não se aplica (contradição interna entre Regra 16 e antipadrão; limitações em https://www.postgresql.org/docs/current/ddl-partitioning.html não listam FK).
- **Destino:** aplicado: antipadrão e Decisões condicionados ao banco que não suporta a FK; manter a FK é a primeira opção

### A24 · média · [verificável] · `20-modelagem-nao-relacional.md` › Exemplo agnóstico (tabela única) e "Decisões embutidas"
- **Problema:** o exemplo grava o mesmo pedido em dois itens, `CLIENTE#c1 / PEDIDO#2026-11-30#p9` e `PEDIDO#p9 / CAB`, ambos com `status` e `total`, e ainda mantém o item `ABERTO#<dia> / PEDIDO#p9` que "só existe se status=aberto". `status` é o campo que mais muda no pedido, mas o parágrafo "Decisões embutidas" classifica apenas `nome_cliente`, `nome_produto`, preço e endereço; não diz quem atualiza as duas cópias de `status` nem quem apaga o item `ABERTO#`. Isso contraria as Regras 13 ("classificar todo dado duplicado e decidir a política de atualização") e 14 ("EVITAR duplicar dado que muda com frequência") do próprio tópico.
- **Consequência:** quem copia o modelo passa a ter lista de pedidos do cliente (P2) com status diferente do detalhe (P3) e pedidos fechados que continuam aparecendo em P4, a cada falha entre as três escritas.
- **Correção:** ou manter um único item de cabeçalho (`PK=CLIENTE#c1, SK=PEDIDO#<data>#p9`) e atender "pedido por id" por índice secundário com chaves invertidas; ou declarar nas decisões embutidas: "toda mudança de status grava, na mesma transação curta, `PEDIDO#p9/CAB`, a cópia em `CLIENTE#c1/PEDIDO#…` e cria/remove `ABERTO#…`", contando esse custo de escrita tripla.
- **Fonte:** não se aplica (contradição interna com as Regras 13, 14 e 60)
- **Destino:** aplicado: cópias de `status` e `total` marcadas, com gravação na mesma transação condicionada e custo declarado; `criado_em` no `CAB` para localizar as cópias

### A25 · baixa · [verificável] · `11-acesso-a-dados-pela-aplicacao.md` › Regra 48 contra a própria tabela de Decisões
- **Problema:** a Regra 48 do tópico 11 é um DEVE com um único destino ("enviar ao primário toda leitura que acompanha uma escrita do mesmo fluxo"), enquanto a tabela de Decisões do mesmo tópico admite "réplica se há garantia de posição de replicação alcançada" e o tópico 17 (Regra 3) aceita três mecanismos (token de posição, janela de leitura no líder, espera pela réplica). `../sistemas-distribuidos-e-consistencia/08-garantias-de-sessao.md`, Regra 2, manda o oposto da Regra 48: "DEVE implementar RYW verificando que a réplica de leitura contém a escrita mais recente da sessão [...] e não lendo sempre do nó primário". Além disso, "mesmo fluxo" não cobre a requisição seguinte do mesmo usuário (salvar, recarregar), que é o caso do exemplo do tópico 17.
- **Consequência:** três tópicos dão três respostas para a mesma decisão; quem lê só o 11 fixa leitura no primário e perde a escala de leitura, quem lê só o SD/08 considera isso proibido.
- **Correção:** no 11, trocar a Regra 48 por "DEVE garantir que a leitura que precisa ver escrita recente do mesmo usuário (no mesmo fluxo ou nas requisições seguintes) seja servida por nó que já a contém: primário, ou réplica que alcançou a posição da escrita; mecanismos em [17](./17-replicacao-e-replicas-de-leitura.md)". Alinhar a redação do SD/08 Regra 2 para admitir leitura no líder por janela como opção simples (ajuste fora desta pasta).
- **Fonte:** contradição verificada em `assuntos/sistemas-distribuidos-e-consistencia/08-garantias-de-sessao.md` (linha 44) e `assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md` (linhas 103, 104, 123).
- **Destino:** aplicado: em assuntos/sistemas-distribuidos-e-consistencia/08-garantias-de-sessao.md, a Regra 2 admite leitura no primário por janela curta. Aqui: Regra 48, Decisões, checklist e antipadrão do tópico 11 aceitam primário ou réplica que alcançou a escrita, inclusive nas requisições seguintes

### A26 · média · [verificável] · `11-acesso-a-dados-pela-aplicacao.md` › Exemplo agnóstico (atualização em lotes por chave)
- **Problema:** os `ids` são selecionados com `status = 'ANTIGO'` fora da transação e depois o lote executa `UPDATE pedido SET status = 'ARQUIVADO' WHERE id IN (:ids)`, sem repetir o predicado. Entre a seleção e a atualização outra transação pode mudar o status de uma dessas linhas (pedido reaberto, pago, cancelado); o lote a sobrescreve com `ARQUIVADO`.
- **Consequência:** atualização perdida silenciosa em job que roda justamente com tráfego concorrente; mesma classe de defeito do A04, e contra a Regra 42 do próprio tópico (consulta-depois-escreve).
- **Correção:** `UPDATE pedido SET status = 'ARQUIVADO' WHERE id IN (:ids) AND status = 'ANTIGO'` (ou um único `UPDATE ... WHERE id > :cursor AND id <= :limite AND status = 'ANTIGO'`), mantendo o cursor por chave.
- **Fonte:** não se aplica (acompanhamento do pseudocódigo sob concorrência)
- **Destino:** aplicado: `AND status = 'ANTIGO'` no UPDATE

### A27 · baixa · [verificável] · `11-acesso-a-dados-pela-aplicacao.md` › Regra 42 e Decisões (linha do upsert)
- **Problema:** a regra trata "upsert atômico por chave única" como um recurso único que "garante um dos dois resultados". O comando padrão de fusão (`MERGE`) não dá essa garantia sob inserção concorrente; a documentação do PostgreSQL recomenda, para esse caso, a forma de inserção com tratamento de conflito.
- **Consequência:** quem implementa o upsert com `MERGE` mantém os erros esporádicos de duplicidade que a regra promete eliminar.
- **Correção:** acrescentar à Regra 42: "o comando de fusão genérico (`MERGE`) não equivale ao upsert por conflito em todos os motores; sob concorrência pode falhar por duplicidade e exige nova tentativa. Confirmar a garantia do motor".
- **Fonte:** https://www.postgresql.org/docs/current/sql-merge.html ("You may also wish to consider using INSERT ... ON CONFLICT as an alternative statement which offers the ability to run an UPDATE [...] if a concurrent INSERT occurs").
- **Destino:** aplicado: ressalva sobre `MERGE` na Regra 42; fonte acrescentada

### A28 · média · [julgamento] · `24-operacao-e-saude-do-banco.md` › Regra 2, Antipadrões e Exemplo (consulta 4)
- **Problema:** o alerta é definido como fração do "limite de congelamento forçado" (50% e 80%; `idade / limite_forcado` na consulta 4). Esse limite é a idade em que a limpeza automática é forçada a congelar, e é atingido rotineiramente por qualquer tabela pouco alterada: segundo a documentação, tabelas sem outra limpeza recebem a limpeza forçada "aproximadamente a cada" esse número de transações. Com o denominador escolhido, um banco saudável passa de 50% e chega perto de 100% o tempo todo.
- **Consequência:** alerta crônico e, por isso, ignorado, exatamente na falha que o tópico chama de mais grave; ou alguém "resolve" elevando o limite de congelamento forçado.
- **Correção:** medir a folga contra o ponto de recusa de escritas (cerca de 2 bilhões de transações): aviso quando a idade passar com margem do limite de congelamento forçado (por exemplo, 1,5 a 2 vezes esse limite, sinal de que a limpeza forçada não está concluindo) e crítico em fração fixa do espaço total (por exemplo, 50%). Ajustar a consulta 4 para `idade / 2_000_000_000` e para a razão `idade / limite_forcado > 1,5`.
- **Fonte:** https://www.postgresql.org/docs/current/routine-vacuuming.html ("autovacuum will be invoked on it approximately once every autovacuum_freeze_max_age minus vacuum_freeze_min_age transactions").
- **Destino:** aplicado: Regra 2, antipadrão e consulta 4 usam 1,5 vez o limite forçado (aviso) e 50% do espaço total (crítico), como exemplos

### A29 · baixa · [verificável] · `24-operacao-e-saude-do-banco.md` › Exemplo (roteiro de upgrade, passos 3 e 5)
- **Problema:** o passo 3 agrupa "ligação física/clone (rápido; rollback só por backup após subir)". O modo de clonagem de arquivos tem a velocidade da ligação física mas deixa o cluster antigo intacto, com rollback tão simples quanto o do modo de cópia; só a ligação física (e o modo de troca de diretórios, mais recente) inutiliza o antigo. No passo 5, "recriar slots" está defasado em parte: a partir da versão 17 os slots lógicos são levados pelo upgrade; os demais continuam a ser recriados.
- **Consequência:** a equipe descarta o modo que daria janela curta **e** rollback trivial, ou escolhe ligação física achando que não há alternativa rápida.
- **Correção:** passo 3 com três linhas: cópia (lento, rollback trivial); clone (rápido, antigo intacto, depende do sistema de arquivos); ligação física/troca (rápido, antigo inutilizável, rollback só por backup). Passo 5: "recriar slots que o upgrade não preserva (verificar por versão)". Ajustar também a linha de Decisões "Upgrade de versão maior com pouca janela".
- **Fonte:** https://www.postgresql.org/docs/current/pgupgrade.html (`--clone`: "giving the speed advantages of -k/--link while leaving the old cluster untouched"; "If the old primary is version 17.0 or later, then only logical slots on the primary are copied").
- **Destino:** aplicado: três modos separados no roteiro e em Decisões; slots "que o upgrade não preserva"

### A30 · baixa · [verificável] · `14-logica-no-banco.md` › Exemplo agnóstico (item 3, `v_pedido_com_desconto`)
- **Problema:** a view do exemplo é definida com `SELECT v.*`, enquanto o checklist do mesmo tópico exige "colunas explícitas (sem `SELECT *`)" e a tabela de antipadrões lista "`SELECT *` na definição de view: coluna nova na tabela muda o contrato".
- **Consequência:** o exemplo que o agente copia viola a regra que o tópico ensina; coluna nova em `v_pedido` muda o contrato de `v_pedido_com_desconto`.
- **Correção:** listar as colunas (`v.pedido_id, v.cliente_id, v.status, v.valor_bruto, ... AS valor_final`).
- **Fonte:** não se aplica (contradição interna)
- **Destino:** aplicado: colunas listadas na view

### A31 · baixa · [verificável] · `21-oltp-olap-e-armazenamento-colunar.md` › Exemplo agnóstico (extração incremental)
- **Problema:** `destino.anexar(lote)` vem antes de `destino.gravar_marcador(...)`, em passos separados. Queda entre os dois reanexa o mesmo lote na execução seguinte. As colunas `versao_origem` e `removido_em` permitem deduplicar, mas o exemplo não diz que a leitura (ou uma fusão) precisa escolher a versão mais recente por chave, e a consulta de receita mostrada soma tudo.
- **Consequência:** receita em dobro após qualquer falha do pipeline; o controle horário alerta, mas a correção não está descrita.
- **Correção:** gravar lote e marcador na mesma operação atômica do destino, ou declarar: "anexação é ao menos uma vez; o destino deduplica por (chave, `versao_origem`) na fusão ou na consulta".
- **Fonte:** não se aplica (acompanhamento do pseudocódigo sob falha)
- **Destino:** aplicado: lote e marcador atômicos, alternativa ao menos uma vez declarada e visão com a versão mais recente por item, usada também no controle

### A32 · baixa · [julgamento] · `22-modelagem-dimensional.md` › Conceitos (chave substituta) e Regra 5
- **Problema:** o texto admite chave substituta por "hash determinístico" e a Regra 5 manda gerar a chave da dimensão e a da fato "da mesma forma (mesmas colunas de origem, mesma função)". Em dimensão com histórico tipo 2 isso não fecha: o hash da chave natural é igual em todas as versões, e o hash que inclui o início de vigência não pode ser calculado do lado da fato sem consultar a dimensão.
- **Consequência:** dimensão tipo 2 com chave duplicada, ou fatos apontando sempre para a mesma versão.
- **Correção:** restringir a Regra 5: "vale para dimensões sem versões (tipos 0 e 1); com tipo 2, a fato obtém a chave por consulta à dimensão pela chave natural e pela data do evento (como no exemplo), e o hash, se usado, inclui o início de vigência".
- **Fonte:** não se aplica
- **Destino:** aplicado: Regra 5 e checklist restringem a função comum a dimensões sem versões

### A33 · baixa · [verificável] · `20-modelagem-nao-relacional.md` › Regra 19
- **Problema:** "a diretriz de um dos guias é da ordem de 100 mil valores e 100 MB por partição". A página de modelagem do guia citado nas referências, na parte que trata de tamanho de partição, fala do limite rígido de 2 bilhões de valores por partição e de como estimar o tamanho; os números 100 mil e 100 MB não aparecem nela. Não confirmado como erro: a diretriz circula em outros materiais, mas não está na fonte aberta.
- **Consequência:** número decisivo para o desenho de chave sem apoio rastreável.
- **Correção:** citar a fonte exata do número ou trocar por "manter partições na ordem de dezenas a poucas centenas de MB, conforme a recomendação corrente do produto; o limite rígido é de 2 bilhões de valores".
- **Fonte:** https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/data-modeling_refining.html (aberta; números ausentes). A URL citada pelo tópico é a introdução da mesma seção.
- **Destino:** rejeitado: a página que o tópico cita (https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/intro.html), aberta agora, traz a diretriz de menos de 100 mil valores e menos de 100 MB por partição; o crítico abriu outra página da seção. Texto mantido

## Cobertura

| Tópico | Lido por inteiro | Achados |
|---|---|---|
| `INDICE.md` | sim | A08 |
| `01-fundamentos-do-modelo-relacional.md` | sim | A16 |
| `02-modelagem-conceitual.md` | sim | sem achados |
| `03-modelagem-logica-e-normalizacao.md` | sim | A17 |
| `04-chaves-e-integridade-referencial.md` | sim | sem achados |
| `05-modelagem-fisica-e-tipos-de-dados.md` | sim | A18 |
| `06-desnormalizacao-consciente.md` | sim | A19 |
| `07-padroes-de-modelagem-recorrentes.md` | sim | sem achados |
| `08-armazenamento-interno-e-motores.md` | sim | A20 |
| `09-indices.md` | sim | sem achados |
| `10-otimizacao-de-consultas.md` | sim | sem achados |
| `11-acesso-a-dados-pela-aplicacao.md` | sim | A25, A26, A27 |
| `12-transacoes-e-niveis-de-isolamento.md` | sim | A01, A02 |
| `13-locks-e-contencao-no-banco.md` | sim | A03 |
| `14-logica-no-banco.md` | sim | A30 |
| `15-migrations-de-schema.md` | sim | A04, A05, A06, A07 |
| `16-particionamento.md` | sim | A21, A22, A23 |
| `17-replicacao-e-replicas-de-leitura.md` | sim | A09, A10, A11 |
| `18-sharding.md` | sim | A12 |
| `19-escolha-do-modelo-de-dados.md` | sim | sem achados |
| `20-modelagem-nao-relacional.md` | sim | A24, A33 |
| `21-oltp-olap-e-armazenamento-colunar.md` | sim | A31 |
| `22-modelagem-dimensional.md` | sim | A32 |
| `23-cdc-captura-de-mudancas.md` | sim | A13, A14, A15 |
| `24-operacao-e-saude-do-banco.md` | sim | A28, A29 |

Verificações feitas sem gerar achado: limiares de esgotamento de identificadores de transação do tópico 24 (100 milhões e 3 milhões) conferem com a documentação corrente do PostgreSQL; memória no pior caso do tópico 24 (40 × 3 × 32 MB ≈ 3,8 GB) confere; aritmética dos tópicos 01, 02, 03, 18 e 21 confere; a recomendação do tópico 12 sobre violação de unicidade em serializável confere com a documentação; a menção a skip scan do tópico 09 está atual. Vizinhos conferidos: `entrega-continua/11` (coerente com o tópico 15; o backfill de lá tem a guarda `IS NULL` que falta no daqui, ver A04), `tempo-dinheiro-e-identificadores/10` e `/11` (coerentes sobre identificador aleatório; divergência de padrão de largura em A18), `sistemas-distribuidos-e-consistencia/08` e `/14` (A25, A15), `concorrencia-e-estado/11` e `/12` (sem contradição; não tratam de isolamento por instantâneo). Os vizinhos foram consultados por busca dirigida e leitura das seções de regras, não lidos por inteiro.

## Conferência factual

| # | Afirmação | Tópico | URL aberta | Resultado |
|---|---|---|---|---|
| 1 | Em leitura repetível o instantâneo é fixado no primeiro comando, e o erro de serialização só ocorre se a outra transação atualizou ou removeu a linha (base da correção "linha de guarda") | 12 | https://www.postgresql.org/docs/current/transaction-iso.html | não sustenta o exemplo: linha apenas bloqueada não gera erro (A01) |
| 2 | Violação de unicidade em serializável deve ser tratada como falha de serialização a repetir | 12 | https://www.postgresql.org/docs/current/transaction-iso.html | sustenta |
| 3 | Isolamento por instantâneo impede atualização perdida | 12 | https://github.com/ept/hermitage | sustenta em parte: vale para um motor; a "leitura repetível" padrão de outro não impede (A02) |
| 4 | DDL online nativo não bloqueia escrita | 15 | https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-limitations.html | sustenta em parte: há bloqueio exclusivo de metadados breve e atraso de réplica (A06) |
| 5 | `NOT NULL` não pode ser criado sem validar; usar `CHECK` não validado como contorno | 15 | https://www.postgresql.org/docs/release/18.0/ | não sustenta na versão corrente (A07) |
| 6 | Varredura com salto em índice B-tree existe em versão recente | 09 | https://www.postgresql.org/docs/release/18.0/ | sustenta |
| 7 | Anexar tabela existente como partição é transação curta se a restrição estiver validada | 16 | https://www.postgresql.org/docs/current/sql-altertable.html | sustenta em parte: índices ausentes são construídos no anexo (A21) |
| 8 | Chave única em tabela particionada deve conter a chave de partição, sem expressão | 16 | https://www.postgresql.org/docs/current/ddl-partitioning.html | sustenta |
| 9 | Gatilho de linha não muda a partição de destino | 16 | https://www.postgresql.org/docs/current/ddl-partitioning.html | sustenta a regra; o motivo dado está invertido (A22) |
| 10 | Tabelas particionadas não aceitam chave estrangeira; teto de 8192 partições | 16 | https://dev.mysql.com/doc/refman/8.4/en/partitioning-limitations.html | sustenta para esse motor (generalização tratada em A23) |
| 11 | Commit assíncrono: janela de perda de até 3 vezes o intervalo do escritor de log | 08 | https://www.postgresql.org/docs/current/wal-async-commit.html | sustenta |
| 12 | Buffer pool na ordem de 25% da memória; pouco ganho acima de 40% | 08, 24 | https://www.postgresql.org/docs/current/runtime-config-resource.html | sustenta |
| 13 | Pool: `(núcleos × 2) + discos efetivos`; mínimo anti-deadlock `T × (C − 1) + 1`; redução de 2048 para 96 conexões | 11 | https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing | sustenta |
| 14 | Timeouts de comando, lock, transação ociosa, sessão ociosa e transação são desabilitados por padrão | 11 | https://www.postgresql.org/docs/current/runtime-config-client.html | sustenta |
| 15 | Aviso de esgotamento de identificadores a 100 milhões e recusa de escrita a 3 milhões do limite | 24 | https://www.postgresql.org/docs/current/routine-vacuuming.html | sustenta |
| 16 | Upgrade por ligação física ou clone: cluster antigo inutilizável, rollback só por backup | 24 | https://www.postgresql.org/docs/current/pgupgrade.html | sustenta em parte: vale para ligação física, não para clone (A29) |
| 17 | Valor grande não alterado não vem na imagem `depois` do evento de mudança | 23 | https://debezium.io/documentation/reference/stable/connectors/postgresql.html | sustenta o fato; o exemplo do tópico o ignora (A14) |
| 18 | Diretriz de 100 mil valores e 100 MB por partição | 20 | https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/data-modeling_refining.html | não sustenta na página aberta (A33, não confirmado como erro) |
| 19 | `MERGE` como upsert atômico sob concorrência | 11 | https://www.postgresql.org/docs/current/sql-merge.html | não sustenta (A27) |

## Temas ausentes do Atlas

Nenhum tema ausente firme. Os candidatos verificados por busca em `assuntos/` já têm dono: SQL distribuído (`18-sharding.md`), multilocação (assunto `multi-tenancy`), recuperação até um ponto no tempo e backup (`ciclo-de-vida-dos-dados`, citado no tópico 24), colação de texto (tópicos 05 e 09), busca textual, vetores e séries temporais (tópico 19 e assuntos apontados nele).

## Veredito

Qualidade geral alta: 6 dos 24 tópicos saem sem achados e a maioria dos demais só tem achados de severidade baixa, a estrutura é coerente e as referências sustentam o texto. Os problemas se concentram nos exemplos em pseudocódigo dos tópicos de concorrência e de mudança online (11, 12, 13, 15, 16, 17, 18, 23), onde o passo a passo sob falha ou concorrência não fecha, e não nas regras.

Os três problemas mais importantes:

1. **A01** (tópico 12): a "linha de guarda" apenas bloqueada não evita write skew sob isolamento por instantâneo; a correção ensinada só funciona em read committed ou se a linha de guarda for atualizada.
2. **A04** (tópico 15): o backfill do exemplo sobrescreve valores já gravados pela escrita dupla, por faltar a condição que restringe a linhas ainda não preenchidas; contradiz a Regra 38 do próprio tópico.
3. **A13 e A14** (tópico 23): o consumidor "idempotente" rebaixa a versão gravada ao receber evento antigo, e o upsert por imagem `depois` corrompe colunas grandes não alteradas que a captura não envia.

Em segundo plano: A21 (anexo de partição constrói índice sob bloqueio forte), A12 (corte de shard sem bloquear escrita na origem), A26 (lote que sobrescreve status alterado por outra transação) e A28 (alerta de idade de identificador de transação com denominador que dispara em banco saudável).
