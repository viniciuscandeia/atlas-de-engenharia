---
assunto: ciclo-de-vida-dos-dados
resumo: Decisões de projeto sobre coleta, retenção, exclusão, arquivamento, backup, anonimização e direitos do titular, do nascimento do dado ao descarte provado.
quando_ler: Ao criar qualquer armazenamento, campo, log ou cópia de dados; ao definir prazo de retenção, exclusão, backup ou arquivamento; ao atender pedido de titular, encerrar conta ou usar dado de produção fora de produção.
---

# Ciclo de vida dos dados: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist, antipadrões e exemplo agnóstico. Segurança, governança analítica e modelagem aparecem só como link para os assuntos irmãos. Afirmações jurídicas ficam genéricas: valide com o jurídico.

## Regras-núcleo

1. DEVE definir finalidade, dono nomeado, classificação, prazo com gatilho de início, método de descarte e destino pós-retenção antes de criar qualquer conjunto de dados, porque dado é passivo: custo e risco são certos e o benefício é especulativo. Ver [01](01-fundamentos-do-ciclo-de-vida-dos-dados.md).
2. DEVE declarar finalidade para cada campo coletado e NÃO criar o campo sem ela, porque minimização e limitação de finalidade são a forma mais barata de reduzir risco. Ver [01](01-fundamentos-do-ciclo-de-vida-dos-dados.md), [02](02-inventario-e-classificacao-de-dados.md).
3. DEVE manter inventário legível por máquina e versionado, ligando atividade de tratamento a campo e mapeando todas as cópias (réplicas, caches, índices, filas, logs, backups, analítica, não produção, terceiros), porque o que não está no inventário não é governado. Ver [02](02-inventario-e-classificacao-de-dados.md).
4. DEVE classificar por eixos independentes e fazer o dado derivado herdar o rótulo mais restritivo da origem; o gate de CI DEVE falhar sem rótulo e finalidade, porque rótulo ausente vira política ausente. Ver [02](02-inventario-e-classificacao-de-dados.md).
5. DEVE expressar todo prazo como par (gatilho, duração), em política declarativa e versionada, adotando o maior piso legal ou o menor prazo defensável, declarando se ele é piso (nunca eliminar antes) ou teto (nunca manter além), porque sem gatilho a expiração não é calculável, "por precaução" não é base e folga aplicada a um piso elimina cedo demais. Ver [03](03-politica-de-retencao.md).
6. DEVE estender a política a cópias, derivados, logs e backups, com a defasagem máxima de sincronização, porque é nas cópias que o dado sobrevive à política. Ver [03](03-politica-de-retencao.md), [07](07-propagacao-da-exclusao-e-eliminacao-definitiva.md).
7. DEVE modelar suspensão de descarte como entidade (escopo, motivo, autor, revisão) consultada por ponto central que falha fechado em todo caminho de descarte, com licença que cobre do veto à confirmação do apagamento, porque flag por registro é esquecida por algum job e consulta solta perde a corrida com o hold recém-criado. Ver [04](04-retencao-legal-e-suspensao-de-descarte.md).
8. DEVE decidir o mecanismo de exclusão por entidade; exclusão lógica exige prazo e job de eliminação física, porque marcar sem eliminar é retenção indefinida. NUNCA tratar marcação como eliminação quando a obrigação é eliminar. Ver [05](05-soft-delete-e-hard-delete.md).
9. DEVE expurgar em escala com unidade inteira (partição, TTL) quando possível, ou lotes pequenos por faixa de chave, idempotentes e com controle de ritmo, e DEVE ter trava de volume contra exclusão em massa indevida, porque DELETE gigante derruba replicação e erro de critério apaga tudo. Ver [06](06-expurgo-e-expiracao-em-escala.md).
10. DEVE tratar a exclusão como processo rastreado com sub-tarefa por sistema, confirmação, prazo e evidência; em eventos imutáveis, DEVERIA usar carga esquecível ou cifra por escopo com descarte de chave, porque não se reescreve o log. DEVE destruir a chave na eliminação: só obrigação de reter adia, com essa parte segregada antes sob chave própria; a vida residual de backup não adia. Ver [07](07-propagacao-da-exclusao-e-eliminacao-definitiva.md).
11. DEVE verificar o arquivo antes de remover da origem, empacotá-lo com schema e dicionário em formato aberto e gravar a data de descarte no pacote, porque arquivo não é backup e dado ilegível no futuro é perda. Ver [08](08-arquivamento-de-dados.md).
12. DEVE auditar por entidade com registro mínimo (ator, tempo, antes/depois, origem), trilha append-only e dado pessoal fora do histórico ou cifrado por titular, porque a trilha também é dado sujeito a retenção. Ver [09](09-auditoria-de-dados.md).
13. DEVE derivar frequência e retenção de backup dos cenários de perda e manter cópia fora do domínio de falha e imutável; réplica NUNCA conta como backup, porque propaga corrupção. Ver [10](10-estrategia-de-backup.md).
14. DEVE testar restore real, automatizado e isolado, validar em cinco níveis, medir RTO e RPO e alertar pela ausência de heartbeat, porque backup não testado é hipótese. Ver [11](11-restore-testado.md).
15. DEVE manter o registro de eliminações e as suspensões de descarte fora do domínio restaurado e reaplicá-los após todo restore, antes de a aplicação subir, porque restaurar ressuscita dado já eliminado e apaga suspensão criada depois do backup. Ver [11](11-restore-testado.md), [07](07-propagacao-da-exclusao-e-eliminacao-definitiva.md), [16](16-encerramento-de-conta-e-devolucao-de-dados.md).
16. DEVE tratar pseudonimizado como dado pessoal e NUNCA usar hash sem chave sobre identificador previsível; anonimizar só vale se o resultado resistir a ataque de ligação com modelo de adversário explícito, com k contado em pessoas e não em linhas, porque reidentificação por ligação é o modo de falha comum. Ver [12](12-anonimizacao.md), [13](13-pseudonimizacao-tokenizacao-e-mascaramento.md).
17. DEVE, por padrão, NÃO usar dado pessoal real fora de produção; quando preciso, sanitizar antes de sair do perímetro, dar prazo e descarte automático à cópia e incluí-la no inventário, porque ambientes de teste acumulam dado real por anos. Ver [14](14-dados-de-producao-fora-de-producao.md).
18. DEVE implementar direitos do titular e encerramento de conta como workflow persistido com prazo, fan-out idempotente a todos os sistemas e terceiros, verificação proporcional de identidade e evidência sem conteúdo, porque o prazo legal corre mesmo com sistema lento. Ver [15](15-direitos-do-titular.md), [16](16-encerramento-de-conta-e-devolucao-de-dados.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos do ciclo de vida](01-fundamentos-do-ciclo-de-vida-dos-dados.md) | Seis estágios, dado como passivo, minimização, papéis, ficha de decisão | Antes de criar tabela, tópico, bucket, log ou campo novo |
| 02 | [Inventário e classificação](02-inventario-e-classificacao-de-dados.md) | Inventário em duas camadas, registro de tratamento, rótulos, descoberta contínua | Mapear onde há dado pessoal; criar gate de rótulo |
| 03 | [Política de retenção](03-politica-de-retencao.md) | Prazo (gatilho, duração), piso e teto, política declarativa, revisão | Definir ou revisar prazo de qualquer categoria |
| 04 | [Retenção legal e suspensão de descarte](04-retencao-legal-e-suspensao-de-descarte.md) | Hold como entidade, veto central, preservação com hash, liberação | Litígio, investigação, pedido de exclusão durante hold |
| 05 | [Soft delete × hard delete](05-soft-delete-e-hard-delete.md) | Mecanismos de exclusão, restauração, unicidade, tombstone | Escolher como "excluir" uma entidade |
| 06 | [Expurgo e expiração em escala](06-expurgo-e-expiracao-em-escala.md) | Partição, TTL, lotes, cópia-e-troca, ritmo, travas | Tabela grande com dado vencido; job de limpeza |
| 07 | [Propagação da exclusão](07-propagacao-da-exclusao-e-eliminacao-definitiva.md) | Mapa de derivação, eventos imutáveis, eliminação criptográfica, backups, evidência | Exclusão que precisa alcançar todas as cópias e terceiros |
| 08 | [Arquivamento](08-arquivamento-de-dados.md) | Arquivo × backup, camadas, pacote autodescritivo, fixidade, reidratação | Mover dado inativo para armazenamento barato |
| 09 | [Auditoria de dados](09-auditoria-de-dados.md) | Registro mínimo, completude, evidência de adulteração, retenção da trilha | Definir trilha de mudanças e prova em disputa |
| 10 | [Estratégia de backup](10-estrategia-de-backup.md) | Cenários de perda, PITR, 3-2-1, imutabilidade, retenção alinhada | Projetar ou revisar backup |
| 11 | [Restore testado](11-restore-testado.md) | Restore automatizado, validação, RTO/RPO, heartbeat, pós-restore | Provar recuperabilidade; restaurar dado |
| 12 | [Anonimização](12-anonimizacao.md) | k-anonimato, privacidade diferencial, ataques, avaliação de risco | Liberar dado para análise ou substituir exclusão por anonimização |
| 13 | [Pseudonimização, tokenização e mascaramento](13-pseudonimizacao-tokenizacao-e-mascaramento.md) | Separação de informação adicional, tokens, escopos de consistência | Reduzir exposição mantendo junções |
| 14 | [Dados de produção fora de produção](14-dados-de-producao-fora-de-producao.md) | Sintético, sanitizado, subconjunto, extrações avulsas, prazo de cópia | Popular homologação, teste ou desenvolvimento |
| 15 | [Direitos do titular](15-direitos-do-titular.md) | Catálogo de direitos, localização, workflow, prazos, exceções | Atender acesso, correção, eliminação, portabilidade |
| 16 | [Encerramento de conta](16-encerramento-de-conta-e-devolucao-de-dados.md) | Máquina de estados, carência, conteúdo compartilhado, devolução, tenant | Cancelamento de conta ou offboarding de cliente |

## Ordem de leitura sugerida

- Sistema ou armazenamento novo: 01, 02, 03, 05, 10, 14.
- Definir prazo de retenção: 03, 02, 04, depois 06.
- Implementar exclusão de ponta a ponta: 05, 07, 06, 11 (pós-restore), 09.
- Tabela crescendo com dado vencido: 06, 03, 05, 08.
- Pedido de titular: 15, 07, 04, 02.
- Encerramento de conta ou cliente: 16, 15, 07, 08.
- Litígio ou investigação: 04, 07, 09, 03.
- Backup e recuperação: 10, 11, 07, 03.
- Liberar dado para análise ou parceiro: 12, 13, 02, 14.
- Ambientes de teste e homologação: 14, 13, 12, 02.
- Trilha de auditoria: 09, 03, 12.
- Retomar dado antigo: 08, 03, 07.

## Bibliografia essencial

Livros:

- Kleppmann, Designing Data-Intensive Applications. https://dataintensive.net/ (tópicos 01, 05, 06, 07, 08, 09)
- Beyer et al., Site Reliability Engineering, cap. 26 (Data Integrity). https://sre.google/sre-book/data-integrity/ (06, 10, 11)
- Bhajaria, Data Privacy: A Runbook for Engineers. https://www.manning.com/books/data-privacy (02, 03, 07, 13, 14, 15, 16)
- DAMA International, DAMA-DMBOK. https://www.dama.org/cpages/body-of-knowledge (01, 02, 03)
- Dwork e Roth, The Algorithmic Foundations of Differential Privacy. https://www.cis.upenn.edu/~aaroth/Papers/privacybook.pdf (12)
- Karwin, SQL Antipatterns. https://pragprog.com/titles/bksap1/sql-antipatterns-volume-1/ (05)

Artigos, normas e guias:

- NIST, Privacy Framework. https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.01162020.pdf (01)
- NIST SP 800-122, Guide to Protecting PII. https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-122.pdf (02, 14)
- NIST SP 800-88, Media Sanitization. https://csrc.nist.gov/pubs/sp/800/88/r2/final (07)
- NIST SP 800-188, De-Identifying Government Datasets. https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-188.pdf (12)
- Sedona Conference, Commentary on Legal Holds. https://www.thesedonaconference.org/sites/default/files/publications/Commentary%20on%20Legal%20Holds%20Second%20Edition%20extended%20PC%20period_0.pdf (04)
- Article 29 Working Party, WP216 Anonymisation Techniques. https://ec.europa.eu/justice/article-29/documentation/opinion-recommendation/files/2014/wp216_en.pdf (12)
- EDPB, Guidelines 01/2025 on Pseudonymisation. https://www.edpb.europa.eu/system/files/2025-01/edpb_guidelines_202501_pseudonymisation_en.pdf (13)
- EDPB, Guidelines 01/2022 on the right of access. https://www.edpb.europa.eu/system/files/2023-04/edpb_guidelines_202201_data_subject_rights_access_v2_en.pdf (15)
- Sweeney, k-anonymity. https://dataprivacylab.org/dataprivacy/projects/kanonymity/paper3.pdf (12)
- Crosby e Wallach, Efficient Data Structures for Tamper-Evident Logging. https://www.usenix.org/legacy/event/sec09/tech/full_papers/crosby.pdf (09)
- Sarkar et al., Lethe e exclusão em LSM. https://disc.bu.edu/papers/tods2023-sarkar (06, 07)
- Digital Preservation Coalition, Digital Preservation Handbook. https://www.dpconline.org/handbook (08)

Legislação:

- LGPD, Lei 13.709/2018. https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm (01, 02, 03, 07, 15)
- GDPR, texto consolidado. https://gdpr-info.eu/ (03, 07, 15, 16)

Registro completo das URLs abertas: [_pesquisa/fontes/ciclo-de-vida-dos-dados.md](../../_pesquisa/fontes/ciclo-de-vida-dos-dados.md).
