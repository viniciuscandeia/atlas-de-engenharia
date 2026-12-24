---
assunto: banco-de-dados
topico: operacao-e-saude-do-banco
resumo: Manutenção interna do banco em produção (limpeza de versões mortas, estatísticas, reindexação, esgotamento de IDs de transação), diagnóstico de carga, limites de conexão e memória, upgrade de versão maior e decisões de projeto que reduzem carga operacional.
quando_ler: ao projetar o banco de um sistema que vai rodar em produção por anos, ao investigar degradação gradual de desempenho, crescimento inexplicado de disco, ou ao planejar upgrade de versão maior
relacionados: [banco-de-dados/08-armazenamento-interno-e-motores, banco-de-dados/09-indices, banco-de-dados/10-otimizacao-de-consultas, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/15-migrations-de-schema, banco-de-dados/16-particionamento, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/23-cdc-captura-de-mudancas]
---
# Operação e saúde do banco em produção

Este tópico cobre o que o banco exige de manutenção por conta da sua própria mecânica interna. Não cobre observabilidade genérica, SLOs e alertas (ver `../observabilidade-e-operacao/`), backup, restore e retenção (ver `../ciclo-de-vida-dos-dados/`), DR, RTO e RPO (ver `../resiliencia-e-tolerancia-a-falhas/`), capacity planning como técnica geral e custo (ver `../escalabilidade-e-performance/` e `../custo-e-eficiencia/`), controle de acesso e segredos (ver `../seguranca-por-design/`) nem provisionamento e IaC (ver `../infraestrutura-e-runtime/`).

## Conceitos

**Por que o banco precisa de manutenção.** Bancos relacionais com controle de concorrência multiversão (MVCC) não sobrescrevem a linha em `UPDATE` e `DELETE`: criam uma nova versão e mantêm a antiga até que nenhuma transação possa mais enxergá-la. Versões antigas sem leitor são **versões mortas**. Alguém precisa reclamar o espaço delas. Esse processo (genericamente, "vacuum", "purge" ou "garbage collection de versões") roda em segundo plano e compete por I/O com a carga da aplicação. Ver mecânica de armazenamento em [08-armazenamento-interno-e-motores](./08-armazenamento-interno-e-motores.md).

**Horizonte de limpeza.** A limpeza só remove versões mais antigas que a transação aberta mais antiga (o "horizonte"). Qualquer coisa que mantenha um horizonte antigo congela a limpeza em toda a instância, não só na tabela envolvida: transação longa, sessão ociosa dentro de transação, transação preparada esquecida, consulta longa em réplica com feedback de horizonte ligado, slot de replicação (físico ou lógico) parado. Ver [12-transacoes-e-niveis-de-isolamento](./12-transacoes-e-niveis-de-isolamento.md) e [17-replicacao-e-replicas-de-leitura](./17-replicacao-e-replicas-de-leitura.md).

**Bloat.** Espaço ocupado por versões mortas e páginas parcialmente vazias em tabelas e índices. A limpeza comum marca o espaço como reutilizável, mas em regra não o devolve ao sistema operacional. O objetivo é um tamanho estável em regime, não o tamanho mínimo. Bloat degrada desempenho porque varreduras leem páginas cheias de lixo, o cache em memória guarda lixo, índices ficam maiores e menos eficientes, e backups e réplicas crescem junto. Em índices de árvore balanceada, páginas só são recuperadas quando ficam totalmente vazias: padrões em que a maioria, mas não todas, das chaves de uma faixa são apagadas desperdiçam espaço indefinidamente.

**Estatísticas do planejador.** O otimizador escolhe planos com base em estatísticas (cardinalidade, histogramas, valores mais frequentes) coletadas por amostragem. Estatística velha produz plano ruim, e plano ruim aparece como "consulta que ficou lenta sem mudança de código". Ver [10-otimizacao-de-consultas](./10-otimizacao-de-consultas.md).

**Esgotamento do identificador de transação.** Em motores cujo ID de transação tem 32 bits comparado de forma circular, só metade do espaço (cerca de 2 bilhões) é "passado" visível. Antes de o contador dar a volta, linhas antigas precisam ser **congeladas** (marcadas como visíveis para sempre) pela limpeza. Se não forem, o motor se protege recusando qualquer escrita que consuma novo ID, e a recuperação exige limpeza completa com o banco indisponível para escrita, o que em tabelas grandes leva horas ou dias. Existe contador análogo para travas compartilhadas de linha (multixact). Esta é a falha operacional específica de banco de maior severidade e totalmente evitável.

**Visibilidade da carga.** Duas fontes complementares: (1) estatísticas agregadas por forma de consulta normalizada (constantes substituídas por parâmetros), com contagem, tempo total, linhas e blocos lidos; (2) log de consultas lentas com o texto, tempo e linhas examinadas de cada execução acima de um limiar. A primeira responde "quem consome mais no total"; a segunda responde "o que foi lento naquele momento". Complementam-se com a visão de sessões ativas e eventos de espera (onde o tempo está sendo gasto: I/O, trava, cliente, CPU).

**Conexões são recurso caro.** Cada conexão é um processo ou thread com memória própria, e cada operação de ordenação/hash pode usar a memória de trabalho por conta própria, várias vezes por consulta. Acima de certo ponto (o "joelho") mais conexões ativas reduzem a vazão por contenção de CPU, trava e cache. O número de conexões úteis é pequeno, da ordem de poucas vezes o número de núcleos.

## Regras

1. **DEVE** manter a limpeza automática de versões mortas ligada em todas as tabelas e nunca desabilitá-la para "ganhar desempenho". Porque: desligar apenas adia o custo e leva a bloat e a esgotamento de IDs de transação.
2. **DEVE** monitorar a idade do ID de transação mais antigo não congelado por banco e por tabela, com dois alertas: aviso quando a idade passar com margem do limite de congelamento forçado (por exemplo, 1,5 vez) e crítico quando consumir fração fixa do espaço total (por exemplo, 50% dos ~2 bilhões), o que vier primeiro. Porque: chegar perto do limite de congelamento forçado é rotina em tabela pouco alterada; ultrapassá-lo com folga indica que a limpeza forçada não conclui. O motor só avisa quando restam ~100 milhões de IDs e recusa escritas a ~3 milhões; a janela de reação já é curta.
3. **DEVE** monitorar o mesmo para o contador de travas compartilhadas de linha quando o motor o tiver. Porque: cargas com muita chave estrangeira e `SELECT ... FOR SHARE` esgotam esse contador de forma independente.
4. **DEVE** registrar em log cada execução da limpeza automática acima de uma duração mínima (verbosidade ligada) e alertar sobre tabelas cuja última limpeza é antiga. Porque: uma limpeza que falha ou trava em silêncio foi a causa de um dos incidentes públicos mais conhecidos de esgotamento de IDs.
5. **DEVE** limitar a duração de transações e de sessões ociosas dentro de transação por configuração (timeout de instrução, timeout de ociosidade em transação) e por política de aplicação. Porque: o horizonte de limpeza é global; uma sessão esquecida causa bloat em tudo.
6. **DEVE** monitorar slots de replicação e transações preparadas, com alerta por idade e por retenção de log, e remover os abandonados. Porque: retêm horizonte e log de transações até encher o disco.
7. **DEVE** ajustar a limpeza automática por tabela para tabelas grandes ou de alta rotatividade: reduzir o fator de escala proporcional (o padrão de ~20% de linhas mortas espera demais numa tabela de bilhões de linhas) e usar limiar fixo. Porque: o gatilho proporcional cresce com a tabela, e o trabalho acumulado fica maior e mais lento.
8. **DEVE** dimensionar o orçamento de I/O da limpeza (custo/atraso por página, número de trabalhadores, memória de manutenção) com medição, sabendo que o limite de custo é dividido entre os trabalhadores ativos. Porque: limpeza estrangulada demais não acompanha a carga; limpeza sem limite compete com a aplicação.
9. **DEVE** ter ativas, em toda instância de produção, a coleta de estatísticas por consulta normalizada e o log de consultas lentas com limiar definido, e reiniciar o histórico agregado em momentos conhecidos (ex.: após deploy relevante). Porque: sem linha de base não há como provar regressão nem achar o maior consumidor.
10. **DEVE** executar análise de estatísticas (atualização das estatísticas do otimizador) após carga em massa, grande mudança de distribuição e após upgrade de versão maior, e explicitamente nas tabelas pai de particionamento, que a rotina automática não cobre. Porque: estatísticas de tabelas particionadas e de tabelas estrangeiras não são atualizadas automaticamente em muitos motores.
11. **DEVE** usar pool de conexões entre aplicação e banco, com tamanho derivado de recursos do servidor (ponto de partida: 2 × núcleos físicos + discos efetivos, ajustado por medição) e limite de conexões do servidor um pouco acima do pool para manutenção administrativa. Porque: o banco rende mais com poucas conexões ativas e fila na frente. Ver [11-acesso-a-dados-pela-aplicacao](./11-acesso-a-dados-pela-aplicacao.md).
12. **DEVE** contar a memória no pior caso: memória compartilhada + conexões × operações simultâneas por consulta × memória de trabalho + trabalhadores de manutenção × memória de manutenção. Porque: memória de trabalho é por operação, não por conexão; a conta ingênua subestima o consumo em ordens de grandeza.
13. **DEVE** testar o upgrade de versão maior em cópia fiel dos dados antes de produção, com verificação prévia de compatibilidade, plano de rollback definido por modo de upgrade e regeneração de estatísticas ao final. Porque: o upgrade quebra por extensões, tipos não suportados e plano de execução alterado, e o rollback só é simples em alguns modos.
14. **DEVERIA** preferir limpeza frequente e leve a reescrita ocasional da tabela. Porque: reescrita completa exige trava exclusiva ou espaço duplo e só devolve espaço uma vez.
15. **DEVERIA** reindexar índices de árvore inchados com a variante online (sem trava exclusiva), monitorando o tamanho do índice ao longo do tempo em vez de usar agenda fixa. Porque: reindexar sem necessidade custa I/O; a variante com trava exclusiva bloqueia escritas.
16. **DEVERIA** usar truncamento em vez de `DELETE` mais limpeza quando uma tabela é esvaziada por completo periodicamente, ou particionamento com descarte de partição quando se apaga por faixa de tempo. Porque: evita gerar versões mortas e evita a limpeza. Ver [16-particionamento](./16-particionamento.md).
17. **DEVERIA** apagar e atualizar em lotes pequenos e com transações curtas, em vez de uma operação gigante. Porque: transação grande segura o horizonte, gera log enorme e atraso de réplica.
18. **EVITAR** limpeza completa com reescrita da tabela em produção como rotina. Porque: exige trava exclusiva ou espaço duplo; use só como correção pontual, de preferência na forma online.
19. **EVITAR** ajustar parâmetros "por receita" sem medir. Porque: o ajuste só se justifica quando o monitoramento mostra que a limpeza não acompanha o ritmo de linhas mortas.
20. **EVITAR** aumentar o limite de conexões do servidor como resposta a "too many connections". Porque: agrava contenção e memória; a resposta correta é pool e redução de conexões ociosas.
21. **EVITAR** projetar tabelas de fila ou de estado com atualização muito frequente da mesma linha no mesmo banco transacional sem plano de limpeza. Porque: geram bloat e contenção de limpeza (ver decisões de projeto abaixo).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Tabela com milhões de linhas e ritmo alto de `UPDATE`/`DELETE` | Fator de escala de limpeza e de análise baixos por tabela (ex.: 0,1–2% do tamanho) e limiar fixo | Mantenha o padrão global |
| Tabela só com inserções (log, eventos) | Gatilho de limpeza por inserção e congelamento mais cedo; particione por tempo | Padrão |
| Contagem de linhas mortas não cai após a limpeza | Procure horizonte preso: transação longa, ocioso em transação, transação preparada, slot, réplica com feedback | Ajuste de custo-e-eficiencia/trabalhadores/memória |
| Limpeza demora demais ou nunca termina | Reduza atraso de custo, eleve limite de custo, memória de manutenção e paralelismo de índices; confira se a tabela tem índices em excesso | Verifique conflito de trava (DDL frequente cancela limpeza) |
| Idade de ID de transação passa do 1º alerta | Investigue qual tabela está atrasada; rode limpeza manual com congelamento agressivo no horário de menor carga | Siga monitorando |
| Escritas recusadas por proteção de IDs | Remova horizontes presos (transações preparadas, longas, slots), execute limpeza simples no banco afetado, sem reescrita completa; depois reajuste a limpeza automática | — |
| Índice cresceu muito além do esperado | Reindexação online; revise o padrão de exclusão (apagar quase todas as chaves de uma faixa) | Mantenha |
| Bloat de tabela severo e espaço crítico | Ferramenta de reescrita online que só prende trava exclusiva na troca de arquivos; ou migre para partições | Limpeza frequente |
| Pico de conexões ao subir réplicas da aplicação | Pool com teto global e fila; reserve folga para deploy (que dobra conexões temporariamente) | Reduza o tamanho do pool por instância |
| Consulta lenta recorrente | Ordene o agregado por tempo total, depois por tempo médio e blocos lidos; analise o plano ([10](./10-otimizacao-de-consultas.md)) | Amplie a coleta com log de lentas |
| Upgrade de versão maior com pouca janela | Clone de arquivos, se o sistema de arquivos suportar: rápido e com o cluster antigo intacto | Ligação física ou troca de diretórios **somente** com backup validado, pois o cluster antigo fica inutilizável; ou modo de cópia (mais lento, rollback trivial) |
| Upgrade com zero ou quase zero downtime | Replicação lógica para cluster novo, com troca controlada | Janela curta com upgrade físico |
| Instância cresce em carga operacional sem fim | Revise decisões de projeto (próxima seção) | — |

> Nota (posição minoritária): parte da prática de campo recomenda desligar a limpeza automática em tabelas específicas e rodá-la por agenda própria em horário de baixa carga. A posição dominante (docs oficiais e relatos de incidentes) é manter a automática ligada e ajustá-la por tabela; agenda manual só complementa.

> Nota (posição minoritária): a fórmula 2 × núcleos + discos para tamanho de pool não foi validada para armazenamento em SSD/NVMe. Use como ponto de partida e meça.

**Decisões de projeto que reduzem carga operacional futura**

- Não use a mesma linha como contador ou estado atualizado centenas de vezes por segundo. Agregue em memória e grave em lote, ou use estrutura própria para contadores.
- Particione tabelas de eventos/log por tempo e descarte partições antigas em vez de apagar linhas. Reduz limpeza, bloat e custo de reindexação.
- Evite índices que não são usados: cada um aumenta custo de escrita, de limpeza e de reindexação. Ver [09-indices](./09-indices.md).
- Evite colunas largas atualizadas com frequência na mesma linha de dados estáveis; separe em tabela própria.
- Dimensione identificadores desde o início (64 bits para chaves de tabelas de alto volume). Ver [05-modelagem-fisica-e-tipos-de-dados](./05-modelagem-fisica-e-tipos-de-dados.md).
- Projete migrations para não segurar trava longa nem transação longa. Ver [15-migrations-de-schema](./15-migrations-de-schema.md).
- Mantenha poucas extensões e recursos não padrão: cada um é bloqueio potencial em upgrade.
- Consumidores de CDC e de réplica têm de ter monitoramento de atraso e de retenção de log, ou seus slots viram horizonte preso. Ver [23-cdc-captura-de-mudancas](./23-cdc-captura-de-mudancas.md).

## Checklist

**Ao planejar**

- [ ] Limpeza automática ligada, com log de execuções longas e alerta de tabela sem limpeza há muito tempo.
- [ ] Alerta de idade de ID de transação por banco e por tabela (e de travas compartilhadas, se existir) com 2 níveis, muito antes do limiar do motor.
- [ ] Timeouts de transação longa e de ociosidade em transação definidos no servidor ou por papel de aplicação.
- [ ] Coleta de estatísticas por consulta normalizada e log de lentas habilitados, com limiar e retenção do log definidos.
- [ ] Pool de conexões dimensionado e teto de conexões com folga para manutenção e deploy.
- [ ] Conta de memória no pior caso feita e conferida contra a RAM.
- [ ] Alertas de slot de replicação parado, atraso de réplica e crescimento do log de transações.
- [ ] Tabelas de alto volume com plano de retenção (partição/descarte) e fatores de limpeza próprios.
- [ ] Rotina de reindexação online e de análise após carga em massa documentada.
- [ ] Runbook de esgotamento de IDs de transação (passos de recuperação) escrito e testado em ambiente de teste.
- [ ] Plano de upgrade de versão maior: cadência, ambiente de ensaio, modo de upgrade, rollback.
- [ ] Previsão de crescimento de disco por tabela e por índice, com alerta de espaço livre.

**Ao revisar**

- [ ] Alguma tabela cresce sem teto (log, fila, auditoria) sem partição ou retenção?
- [ ] Existem linhas atualizadas com frequência extrema (contadores, filas, estado)?
- [ ] Transações da aplicação abrem e ficam esperando chamada externa com a transação aberta?
- [ ] Jobs em lote operam em uma transação gigante?
- [ ] Algum consumidor (réplica, CDC, relatório) pode reter horizonte ou log indefinidamente?
- [ ] Migration nova pega trava exclusiva ou reescreve tabela grande?
- [ ] O limite de conexões foi aumentado para resolver erro de conexões?
- [ ] Extensões e tipos usados continuam suportados na próxima versão maior?
- [ ] As maiores consultas por tempo total têm dono e plano revisado?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Limpeza automática desligada "porque pesava" | Religar e ajustar custo, trabalhadores e fator de escala; investigar o que a fazia pesar |
| Tabela de 1 GB com 10 GB de espaço alocado | Achar horizonte preso, depois limpeza frequente; reescrita online se crítico |
| Linhas mortas estáveis em número alto, limpeza "roda" mas nada some | Procurar transação longa, ociosa em transação, preparada ou slot parado |
| Disco enche por log de transações | Slot de replicação ou consumidor de CDC parado: reativar ou remover |
| Escrita recusada por proteção de IDs | Ver Decisões; reforçar monitoramento e ajustar limpeza, sem esperar o limiar |
| Idade de ID só é verificada depois do alarme do motor | Alerta ao passar 1,5 vez o limite de congelamento forçado e a 50% do espaço total de IDs |
| Fila implementada como tabela com `UPDATE status` da mesma linha | Fila dedicada, ou estrutura de inserção/remoção com partição, ou limpeza muito agressiva nessa tabela |
| `max_connections` elevado para centenas ou milhares | Pool; reduzir conexões ativas; fila na frente do banco |
| Memória de trabalho global alta "porque ordenação estava em disco" | Aumentar só por papel/consulta que precisa; conferir pior caso |
| Reindexação com trava exclusiva em horário comercial | Variante online; checar índices inválidos remanescentes após falha |
| Estatísticas por consulta sem reinício e sem janela de comparação | Registrar linha de base e reiniciar em momentos conhecidos |
| Upgrade de versão maior feito direto em produção | Ensaio em cópia, verificação prévia, modo adequado, regeneração de estatísticas |
| Consulta de relatório de horas na instância primária | Réplica de leitura com cuidado ao feedback de horizonte, ou armazenamento analítico |
| Limpeza cancelada o tempo todo por DDL frequente | Agendar DDL fora da janela de limpeza; limpeza manual na tabela |

## Exemplo agnóstico

Consultas de diagnóstico em SQL genérico (os nomes das visões variam por SGBD; mapeie para as equivalentes):

```
-- 1. Consumidores de carga: quem mais gasta tempo no total
SELECT forma_normalizada, execucoes, tempo_total_ms,
       tempo_total_ms / execucoes AS tempo_medio_ms,
       linhas, blocos_lidos_disco,
       100.0 * blocos_cache / NULLIF(blocos_cache + blocos_lidos_disco, 0) AS pct_cache
FROM estatisticas_por_consulta
ORDER BY tempo_total_ms DESC
LIMIT 20;

-- 2. Saúde de limpeza por tabela
SELECT tabela, linhas_vivas, linhas_mortas,
       linhas_mortas / NULLIF(linhas_vivas, 0) AS razao_bloat,
       ultima_limpeza_automatica, idade_id_transacao
FROM estatisticas_por_tabela
ORDER BY razao_bloat DESC NULLS LAST;

-- 3. Quem está segurando o horizonte
SELECT 'sessao' AS tipo, id, estado, inicio_transacao, idade(horizonte) FROM sessoes
  WHERE horizonte IS NOT NULL
UNION ALL
SELECT 'transacao_preparada', id, NULL, inicio, idade(horizonte) FROM transacoes_preparadas
UNION ALL
SELECT 'slot_replicacao', nome, ativo, NULL, idade(horizonte) FROM slots_replicacao
ORDER BY 5 DESC;

-- 4. Folga até a proteção contra esgotamento de IDs
SELECT banco, idade(id_congelado_mais_antigo) AS idade,
       1.0 * idade(id_congelado_mais_antigo) / limite_forcado AS razao_congelamento,
       1.0 * idade(id_congelado_mais_antigo) / 2000000000     AS fracao_do_espaco
FROM bancos;
-- razao_congelamento perto de 1 é rotina; > 1.5 = aviso (a limpeza forçada não está concluindo)
-- fracao_do_espaco >= 0.5 = crítico (a recusa de escrita ocorre perto de 1)
```

Parâmetros por tabela (pseudoconfiguração):

```
tabela eventos (inserções, 2 bi de linhas):
    gatilho_limpeza_por_insercao = fator 0.01
    congelamento_minimo_idade    = baixo
    particionamento              = por mês; descartar partição > 13 meses

tabela estado_sessao (atualizações intensas, 5 mi de linhas):
    fator_escala_limpeza  = 0.005 ; limiar_fixo = 1000
    fator_escala_analise  = 0.01
    atraso_custo_limpeza  = 0 (só nesta tabela)
```

Orçamento de memória no pior caso (exemplo numérico):

```
RAM total = 64 GB
memoria_compartilhada (buffers)            = 16 GB   (~25%)
pool: 40 conexões ativas × 3 operações/consulta × memoria_trabalho 32 MB = 3,8 GB
trabalhadores_limpeza 6 × memoria_manutencao 1 GB                      = 6 GB
restante: cache do SO, processos, margem                               ≈ 38 GB
-- se a conta passa de ~80% da RAM, reduza memoria_trabalho ou o pool
```

Roteiro de upgrade de versão maior:

```
1. inventariar extensões, tipos e parâmetros removidos; ler notas de incompatibilidade
2. restaurar backup recente em ambiente de ensaio; rodar a verificação prévia do upgrade
3. escolher modo:
     cópia: lento; cluster antigo intacto, rollback trivial
     clone de arquivos: rápido; antigo intacto, rollback trivial; depende do sistema de arquivos
     ligação física ou troca de diretórios: rápido; antigo inutilizável, rollback só por backup
4. ensaio completo com carga replay; comparar planos das 20 maiores consultas
5. produção: parar escritas, upgrade, subir, regenerar estatísticas (por estágios, em paralelo),
   recriar réplicas e os slots que o upgrade não preserva (verificar por versão), validar métricas contra a linha de base
6. manter o cluster antigo (ou o backup) até passar a janela de observação
```

## Referências

**Livros**

- Laine Campbell, Charity Majors, *Database Reliability Engineering: Designing and Operating Resilient Database Systems*, O'Reilly — https://www.barnesandnoble.com/w/database-reliability-engineering-laine-campbell/1123868710 — embasa: enquadramento da operação de banco como disciplina de engenharia (público, escopo e abordagem do livro). Obs.: a página aberta é a descrição da editora/livraria, sem sumário; os capítulos não foram lidos.

**Artigos/papers**

- Nenhum artigo acadêmico foi aberto neste tópico.

**Blogs**

- David Cramer, "Transaction ID Wraparound in Postgres" (Sentry Engineering, 2015) — https://blog.sentry.io/transaction-id-wraparound-in-postgres — embasa: relato de incidente de esgotamento de IDs de transação, causas (limpeza frouxa, falha silenciosa sem log), recuperação e lições de configuração.
- Microsoft Azure Database for PostgreSQL Blog, "Debugging Postgres autovacuum problems: 13 tips" — https://techcommunity.microsoft.com/blog/adforpostgresql/debugging-postgres-autovacuum-problems-13-tips/3582930 — embasa: diagnóstico de limpeza que não dispara, é lenta ou não remove linhas mortas; horizonte preso por transação longa, ociosa, preparada, réplica e slot; fatores de escala.

**Sites/guias de referência**

- PostgreSQL Documentation, "Routine Vacuuming" — https://www.postgresql.org/docs/current/routine-vacuuming.html — embasa: objetivos da limpeza, bloat, estatísticas, esgotamento de IDs de transação e multixact (limiares de 100 milhões e 3 milhões), gatilhos e parâmetros da limpeza automática, recuperação.
- PostgreSQL Documentation, "Routine Reindexing" — https://www.postgresql.org/docs/current/routine-reindex.html — embasa: bloat de índice de árvore balanceada e reindexação online.
- PostgreSQL Documentation, "pg_stat_statements" — https://www.postgresql.org/docs/current/pgstatstatements.html — embasa: estatísticas por consulta normalizada, colunas, reinício, custo e parâmetros.
- PostgreSQL Documentation, "The Cumulative Statistics System" — https://www.postgresql.org/docs/current/monitoring-stats.html — embasa: visões de atividade, replicação, banco e eventos de espera.
- PostgreSQL Documentation, "Resource Consumption" — https://www.postgresql.org/docs/current/runtime-config-resource.html — embasa: memória compartilhada, memória de trabalho por operação, memória de manutenção.
- PostgreSQL Documentation, "pg_upgrade" — https://www.postgresql.org/docs/current/pgupgrade.html — embasa: upgrade de versão maior, modos (cópia, clone, ligação física, troca de diretórios), verificação prévia, rollback, regeneração de estatísticas, réplicas e slots.
- PostgreSQL Wiki, "Number Of Database Connections" — https://wiki.postgresql.org/wiki/Number_Of_Database_Connections — embasa: joelho de vazão, pool, fórmula de dimensionamento.
- MySQL Reference Manual 8.4, "The Slow Query Log" — https://dev.mysql.com/doc/refman/8.4/en/slow-query-log.html — embasa: log de consultas lentas, limiar, throttle, campos.
- MySQL Reference Manual 8.4, "OPTIMIZE TABLE Statement" — https://dev.mysql.com/doc/refman/8.4/en/optimize-table.html — embasa: reconstrução online de tabela, fragmentação em motor com MVCC.
- MySQL Reference Manual 8.4, "Performance Schema Quick Start" — https://dev.mysql.com/doc/refman/8.4/en/performance-schema-quick-start.html — embasa: instrumentação interna e tabelas-resumo para ranquear carga.
