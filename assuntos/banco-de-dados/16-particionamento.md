---
assunto: banco-de-dados
topico: particionamento
resumo: Divisão de uma tabela em partes dentro do mesmo banco (por intervalo, lista ou hash), com pruning, restrições de unicidade, automação do ciclo de vida e migração de tabela existente.
quando_ler: ao decidir se uma tabela grande deve ser particionada, ao escolher a chave de partição, ao projetar retenção por descarte de partições ou ao migrar uma tabela existente para particionada
relacionados: [banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/05-modelagem-fisica-e-tipos-de-dados, banco-de-dados/09-indices, banco-de-dados/10-otimizacao-de-consultas, banco-de-dados/15-migrations-de-schema, banco-de-dados/18-sharding]
---
# Particionamento de tabelas

## Conceitos

**Particionamento** divide uma tabela lógica em várias tabelas físicas menores (partições) dentro do mesmo servidor. A aplicação enxerga uma tabela só; o banco roteia cada linha para a partição correta com base na **chave de partição**. A tabela particionada em si não guarda dados: as partições são tabelas comuns, cada uma com seus próprios índices e armazenamento.

**Estratégias horizontais** (cada partição guarda um subconjunto de linhas):

- **Intervalo (range):** cada partição cobre uma faixa contígua da chave, com limite inferior inclusivo e superior exclusivo, sem sobreposição. Típico para datas e ids sequenciais.
- **Lista (list):** cada partição enumera explicitamente os valores da chave (região, status, categoria).
- **Hash:** `hash(chave) mod N` decide a partição. Espalha dados e carga de modo uniforme, ao custo de perder localidade para consultas por faixa.
- **Subparticionamento (composto):** uma partição é particionada de novo por outra chave (por exemplo, intervalo de data e depois hash de cliente). Serve sobretudo a organização e retenção; raramente traz ganho de desempenho adicional e multiplica o número de partições.

**Particionamento vertical:** separar colunas de uma tabela em tabelas distintas ligadas pela mesma chave (colunas quentes e estreitas de um lado, colunas largas ou raramente lidas de outro, como blobs e textos longos). Não é recurso declarativo dos bancos em geral: é decisão de modelagem, feita com tabelas 1:1. Ver [desnormalização consciente](./06-desnormalizacao-consciente.md) e [modelagem física](./05-modelagem-fisica-e-tipos-de-dados.md).

**Benefícios reais, em ordem de frequência:**

1. **Manutenção de ciclo de vida:** descartar ou desanexar uma partição inteira remove milhões de linhas sem `DELETE` linha a linha, sem inchar a tabela e sem custo de limpeza posterior.
2. **Localidade de dados quentes:** quando a escrita se concentra nas partições recentes, os índices e páginas quentes ficam pequenos e cabem em memória.
3. **Pruning:** consultas que filtram pela chave leem só as partições relevantes.
4. **Operações por partição:** reindexar, compactar, mover para armazenamento mais barato ou verificar uma partição por vez.

**Pruning (poda de partições):** o planejador exclui partições que, pelos limites declarados, não podem conter linhas do filtro. Acontece em três momentos: no planejamento (valores constantes), na inicialização da execução e durante a execução (valores conhecidos só em tempo de execução, como parâmetros de consulta preparada e resultados de subconsulta). A poda depende dos limites da partição e do filtro sobre a chave, não de índices.

**Índices em tabela particionada:** o padrão dos bancos relacionais é o índice **local**: cada partição tem seu índice, cobrindo só suas linhas. Consequências: consulta por coluna que não é a chave consulta o índice de todas as partições (scatter-gather); e unicidade só é garantida por partição. Índice **global** (um índice único cobrindo todas as partições) existe em alguns sistemas, mas a maioria dos bancos relacionais populares não o oferece; em sistemas distribuídos ele implica atualização de várias partições de índice por escrita, muitas vezes assíncrona.

**O que o particionamento não é:** não substitui índice bem desenhado e não é escalabilidade horizontal. Tudo continua no mesmo servidor, com o mesmo limite de CPU, memória e I/O. Para distribuir entre servidores, ver [sharding](./18-sharding.md). Retenção e arquivamento como política ficam fora deste tópico; aqui só a mecânica de descartar partições.

## Regras

1. **DEVE** justificar o particionamento por um objetivo mensurável (descarte barato, localidade de escrita, pruning em consulta dominante, manutenção por partição) antes de adotá-lo. Porque: sem o objetivo, o particionamento só adiciona custo de planejamento, restrições e operação.
2. **DEVE** medir antes e depois, com volume e distribuição de produção e com as consultas reais, inclusive junções. Porque: ganhos ficam invisíveis em teste pequeno e regressões (planos ruins, planejamento lento) só aparecem com muitas partições populadas.
3. **DEVE** escolher a chave de partição entre as colunas presentes na cláusula de filtro das consultas dominantes e que também alinham o que será descartado junto. Porque: sem a chave no filtro não há pruning e a consulta varre todas as partições.
4. **DEVE** incluir todas as colunas da chave de partição em toda chave primária e em todo índice único, e aceitar que a unicidade global só vale com a chave inclusa. Porque: cada partição só impõe unicidade localmente; a regra é exigência dos bancos relacionais para particionamento declarativo.
5. **DEVE** usar chave de partição como coluna simples, sem expressão ou chamada de função em chaves únicas, e aplicar o filtro sobre a coluna crua (`ts >= X and ts < Y`), não sobre a coluna dentro de função. Porque: expressão sobre a coluna impede o planejador de provar que partições podem ser ignoradas.
6. **DEVE** automatizar a criação de partições futuras com antecedência (várias à frente) e monitorar que a próxima existe. Porque: inserção sem partição de destino falha, ou cai na partição padrão e a engorda.
7. **DEVE** automatizar a rotação (descarte ou desanexação de partições expiradas) com a mesma ferramenta e o mesmo agendamento da criação. Porque: rotação manual é esquecida e o ganho de retenção barata se perde.
8. **DEVE** manter estatísticas atualizadas também no nível da tabela particionada, quando o banco não as atualiza automaticamente para a tabela pai. Porque: sem estatísticas do pai, o planejador estima mal junções e agregações e escolhe planos ruins.
9. **DEVE** pré-criar e validar a partição antes de anexá-la quando o banco permitir (restrição equivalente aos limites já validada e índices equivalentes aos da tabela particionada já criados na tabela a anexar). Porque: sem a restrição, o anexo varre a tabela inteira sob bloqueio forte; sem os índices, constrói-os sob o mesmo bloqueio.
10. **DEVERIA** manter o número de partições na casa de dezenas a poucas centenas para tabelas transacionais, e só ir além com pruning garantido e medição. Porque: planejamento, memória de metadados e bloqueios crescem com o número de partições, inclusive as podadas na inicialização.
11. **DEVERIA** preferir partições por intervalo de tempo (ou de id monotônico) quando o objetivo é retenção, e hash quando o objetivo é espalhar escrita ou evitar partições quentes sem relação com tempo. Porque: o intervalo casa com descarte e com localidade temporal; o hash casa com distribuição uniforme.
12. **DEVERIA** usar hash com número fixo e razoável de partições, em vez de lista por entidade (por exemplo, uma partição por cliente) quando o número de valores puder crescer. Porque: lista por entidade vira milhares de partições; mudar N do hash depois exige redistribuir dados.
13. **DEVERIA** manter uma partição padrão (default) apenas como rede de segurança com alerta de uso, e esvaziá-la rotineiramente. Porque: ela captura linhas fora dos limites, mas sua presença encarece o anexo de novas partições e esconde falha de automação.
14. **DEVERIA** definir os limites de partição no fuso e no tipo de dado da coluna (data, timestamp com ou sem fuso) de forma explícita e idêntica entre ambientes. Porque: limite em fuso diferente desloca linhas de fronteira para a partição errada.
15. **DEVERIA** desanexar antes de descartar quando houver dúvida sobre a retenção (desanexar, validar, arquivar, descartar). Porque: desanexar é reversível; descartar não.
16. **EVITAR** chave estrangeira entre tabelas particionadas, e para elas, quando o banco a restringe; garantir a integridade por outra via (aplicação, rotina de verificação, tabela de referência não particionada). Porque: alguns bancos proíbem FK em tabela particionada, e onde é permitida há custo de verificação em cada partição. Ver [chaves e integridade referencial](./04-chaves-e-integridade-referencial.md).
17. **EVITAR** particionar tabelas pequenas ou médias que cabem em memória e já têm índice adequado. Porque: o custo fixo do particionamento supera o ganho.
18. **EVITAR** subparticionamento e chaves de partição com várias colunas sem necessidade comprovada. Porque: o número de partições explode e o ganho de pruning é marginal.
19. **EVITAR** gatilhos que alterem a chave de partição da linha na inserção. Porque: a linha é roteada antes de o gatilho de linha da partição disparar, então ele não pode mudar o destino; o banco rejeita ou ignora a alteração.
20. **EVITAR** repartir tabela grande depois. Porque: reparticionar é caro e lento; decida cedo, com simulação de carga.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Objetivo é descartar dados antigos barato, e a tabela tem coluna temporal | Partição por intervalo de tempo, com granularidade que case com a retenção (dia, semana, mês) | Se não há retenção por tempo, reavaliar se particionar vale a pena |
| Consultas dominantes filtram por identificador de entidade, sem faixa | Hash na entidade, com N fixo moderado | Lista, só se o conjunto de valores for pequeno e estável |
| Cardinalidade pequena e fixa (região, tipo, status) e consultas filtram por ela | Lista | Hash ou intervalo, conforme o padrão de acesso |
| Escrita concentra-se na faixa recente de uma chave monotônica | Intervalo, para manter a partição quente pequena em memória | Hash, se o hot spot na última partição virar gargalo de contenção |
| Consulta dominante não usa a chave de partição | Não particionar por essa chave; considerar índice, outra chave ou nenhum particionamento | Aceitar scatter-gather só se o volume for pequeno |
| Existe chave única que não contém a coluna de partição | Incluir a coluna de partição na chave (e aceitar unicidade só por esse par), ou escolher outra chave | Não particionar, ou impor unicidade por tabela de referência não particionada |
| Há FKs entrando ou saindo da tabela | Verificar se o banco permite; se não, substituir por verificação externa ou manter a tabela sem particionar | Onde o banco não aceita FK para tabela particionada, particionar apenas tabelas folha (sem FK entrando) |
| Número de partições projetado passa de algumas centenas | Aumentar a granularidade (mês em vez de dia), usar hash com N menor ou reduzir a janela retida | Medir planejamento e memória com N real antes de aprovar |
| Colunas largas e raramente lidas inflam a linha | Particionamento vertical (tabela 1:1 para colunas frias) | Manter na mesma tabela se a coluna é lida quase sempre junto |
| Dado frio e quente têm vida e custo de armazenamento diferentes | Partições antigas em armazenamento mais barato, quando o banco permitir | Descartar ou arquivar (ver retenção em outro assunto) |
| Tabela existente grande precisa ser particionada | Ver "Migração de tabela existente" abaixo | Para tabela pequena, recriar offline em janela |
| Necessidade real é distribuir carga entre servidores | Sharding, não particionamento | Particionamento resolve só manutenção e localidade em um servidor |

> Nota (posição minoritária): parte da comunidade afirma que poucos casos de uso ganham desempenho com particionamento em comparação a um bom índice na tabela não particionada, e que o benefício dominante é operacional (descarte e manutenção). A posição dominante nas fontes é a mesma na prática: priorizar o ganho de ciclo de vida e tratar pruning como bônus condicionado ao filtro.

> Nota (posição minoritária): a documentação de um dos bancos considera razoável chegar a milhares de partições se o pruning mantiver poucas ativas por consulta e a carga for analítica; outras fontes alertam para centenas como já arriscadas em carga transacional. Adote o limite conservador em OLTP.

### Escolha da chave a partir dos padrões de consulta

1. Liste as consultas dominantes (frequência e custo) e as colunas que aparecem nos seus filtros.
2. Liste o que será descartado ou arquivado junto (normalmente por tempo).
3. Verifique que a coluna candidata é `NOT NULL`, estável (não muda após inserção) e presente no filtro. Chave que muda força movimento de linha entre partições.
4. Verifique as chaves únicas existentes e se a coluna pode compor a chave primária.
5. Calcule o número de partições para a janela de retenção. Se passar do limite, mude granularidade.
6. Estime a distribuição: tamanho da maior partição, existência de partição quente, assimetria (skew).

### Skew e partições quentes

Chave por intervalo sobre valor monotônico concentra toda a escrita na última partição: aceitável quando ela cabe em memória e a contenção é baixa; senão combine com hash (subpartição ou chave composta) ou use hash. Hash distribui bem, mas uma chave com valores muito mais frequentes que outros ainda cria partição quente; o remédio é acrescentar um sufixo à chave quente, ao custo de ler várias partições e agregar.

### Migração de tabela existente

Na maioria dos bancos relacionais, uma tabela comum **não pode ser convertida in place** em particionada. Duas rotas:

**Rota A: anexar a tabela existente como partição.**

1. Criar a tabela particionada nova com a mesma estrutura (e a chave primária ajustada para conter a chave de partição).
2. Na tabela antiga, adicionar restrição de verificação equivalente aos limites da partição e validá-la (sem bloqueio forte, em duas fases quando o banco permitir).
3. Na tabela antiga, criar com construção concorrente/online um índice válido equivalente a cada índice da tabela particionada, inclusive o único da nova chave primária. Para índice que sustenta chave primária ou unicidade, alguns bancos só o aproveitam se a tabela anexada tiver restrição do mesmo tipo sobre ele: em transação curta, trocar a chave primária antiga pela nova usando o índice já construído (colunas já `NOT NULL`; FKs que apontam para a chave antiga precisam ser tratadas antes).
4. Em transação curta, com limite de tempo de bloqueio: renomear a antiga, renomear a nova para o nome original, anexar a antiga como partição cobrindo o intervalo existente.
5. Remover a restrição, agora redundante. Dividir a partição grande em partições menores aos poucos, em lotes, por movimento controlado.
6. Exige bloqueio forte breve no passo 4; o tempo depende de a restrição ter sido validada **e** de os índices equivalentes existirem. Faltando um índice, o anexo o constrói sobre a tabela inteira sob bloqueio.

**Rota B: cópia em lotes com troca.**

1. Criar a tabela intermediária particionada com as partições passadas e futuras necessárias.
2. Copiar os dados em lotes pequenos, com pausa entre lotes para não saturar I/O e replicação.
3. Atualizar estatísticas.
4. Trocar os nomes (tabela antiga vira aposentada; intermediária assume o nome) em transação curta com limite de bloqueio.
5. Copiar o resíduo inserido entre a primeira cópia e a troca.
6. Manter a tabela aposentada por um tempo para reverter; só depois fazer backup e descartar.
7. Escritas durante a cópia precisam ser capturadas (gatilho, captura de mudanças ou janela de escrita parada); ver [CDC](./23-cdc-captura-de-mudancas.md).

Em ambas: testar o tempo de bloqueio em cópia do banco, ter plano de reversão (desfazer a troca), conferir contagens e checksums por faixa antes de aposentar a antiga, e coordenar com [migrations de schema](./15-migrations-de-schema.md). Zero bloqueio absoluto não existe com particionamento nativo: há sempre um instante de renomeação.

### Automação do ciclo de vida

- **Criar à frente:** manter N partições futuras (por exemplo 4 ou mais) além da atual; a rotina deve ser idempotente (só cria o que falta), de modo que rodar com frequência seja seguro.
- **Rotacionar:** definir retenção por intervalo (tempo) ou por distância ao id máximo. Por padrão, desanexar em vez de descartar, mover para esquema de arquivo e descartar depois de validar o backup.
- **Agendar:** rotina agendada dentro do banco ou externa; ambas precisam de alerta quando falham ou quando a próxima partição não existe.
- **Partição padrão:** verificar periodicamente se contém linhas; se contiver, mover para as partições corretas (criando-as) e investigar a causa.
- **Propriedades herdadas:** índices únicos, permissões e opções não herdadas automaticamente devem vir de uma tabela-modelo, que só vale para partições novas. Reaplicar permissões e restrições nas antigas quando mudarem.
- **Remoção das partições:** o descarte exige bloqueio forte na tabela pai por instante; desanexar de forma concorrente reduz o bloqueio, mas não é transacional, e uma desanexação interrompida precisa ser finalizada explicitamente.
- **Verificar unicidade entre partições** quando a chave única não inclui a de partição (não aplicável quando a regra 4 é seguida).

## Checklist

**Ao planejar**

- [ ] Objetivo do particionamento escrito e mensurável (descarte, localidade, pruning, manutenção)
- [ ] Consultas dominantes listadas, com a chave de partição presente em seus filtros
- [ ] Linha de base medida (latência, planos, tamanho de índices) para comparar depois
- [ ] Chave: coluna simples, `NOT NULL`, imutável, incluída em toda chave primária e única
- [ ] FKs entrando e saindo mapeadas e compatíveis com o banco escolhido
- [ ] Número de partições calculado para a janela de retenção; abaixo do limite conservador
- [ ] Granularidade (dia, mês) casada com a retenção e com o tamanho desejado por partição
- [ ] Plano de criação antecipada, rotação, monitor de partição futura e alerta de partição padrão
- [ ] Plano de estatísticas para a tabela pai
- [ ] Plano de migração com reversão, tempo de bloqueio testado em cópia
- [ ] Teste de carga com muitas partições populadas e junções realistas

**Ao revisar**

- [ ] Plano de execução das consultas dominantes mostra só as partições esperadas (pruning efetivo)
- [ ] Consultas com parâmetros preparados ou subconsultas também podam em tempo de execução
- [ ] Nenhum filtro aplica função sobre a coluna de partição
- [ ] Tempo de planejamento e uso de memória não cresceram de forma relevante
- [ ] Consultas fora da chave foram medidas (scatter-gather aceitável) ou receberam índice/estrutura própria
- [ ] Restrições de unicidade verificadas e sem expectativa de unicidade global sem a chave
- [ ] Rotina de criação e rotação testada, idempotente e monitorada
- [ ] Partição padrão vazia ou com alerta ativo
- [ ] Anexos e descartes usam o caminho de bloqueio mínimo
- [ ] Backup, restauração e replicação testados com a tabela particionada

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Plano de execução varre todas as partições mesmo com filtro de data | Filtrar pela coluna crua da chave, com limites de tipo igual; remover função sobre a coluna; conferir parâmetros e tipos |
| Consultas por outra coluna ficaram muito mais lentas que antes | Chave de partição não corresponde ao acesso dominante; reavaliar a chave ou criar estrutura de busca auxiliar (tabela de mapeamento coluna → chave de partição) |
| Milhares de partições minúsculas, planejamento lento, uso alto de memória | Aumentar a granularidade, reduzir a janela ou usar hash com N menor |
| Inserção falha por falta de partição de destino | Criar partições com antecedência e monitorar a próxima |
| Partição padrão cresce sem parar | Automação parou; mover dados, corrigir a rotina e alertar |
| Tentativa de criar chave primária só com `id` em tabela particionada por data | Chave primária composta `(id, data)`; aceitar que unicidade de `id` sozinho não é imposta pelo banco, ou impô-la por outra via |
| FK apontando para tabela particionada em banco que não a suporta | Manter a FK quando o banco a suporta, medindo o custo de verificação; onde não suporta, substituir por verificação na aplicação, tabela de referência não particionada ou remover a FK com decisão registrada |
| Estimativas de linhas absurdas em junção com tabela particionada, picos de CPU | Atualizar estatísticas da tabela pai manualmente; incluir no agendamento |
| Teste de carga com uma partição só passou, produção degradou | Repetir o teste com muitas partições populadas, junções e volume real |
| Descarte de partição por `DELETE` linha a linha | Desanexar ou descartar a partição inteira |
| Descarte irreversível sem validação do backup | Desanexar, arquivar e validar antes de descartar |
| Subpartição por cliente dentro de intervalo por dia | Remover o nível extra; usar um nível só e índice local |
| Chave de partição atualizada com frequência | Escolher coluna imutável; linha que muda de partição é remoção e inserção |
| Particionamento usado como solução de escala quando o servidor já está saturado | Particionamento não adiciona capacidade; avaliar [réplicas de leitura](./17-replicacao-e-replicas-de-leitura.md) ou [sharding](./18-sharding.md) |
| Particionamento aplicado a todas as tabelas "por padrão" | Aplicar só onde há objetivo medido; reverter nas demais |

## Exemplo agnóstico

Tabela de eventos com retenção de 90 dias, particionada por intervalo diário na coluna de criação.

```sql
-- Tabela particionada (pseudo-SQL padrão com extensão declarativa)
CREATE TABLE evento (
  id          BIGINT       NOT NULL,
  criado_em   TIMESTAMP    NOT NULL,
  entidade_id BIGINT       NOT NULL,
  tipo        VARCHAR(40)  NOT NULL,
  payload     TEXT,
  PRIMARY KEY (id, criado_em)            -- chave de partição dentro da PK
) PARTITION BY RANGE (criado_em);

-- Partições diárias: limite inferior inclusivo, superior exclusivo
CREATE PARTITION evento_20261201 OF evento
  FOR VALUES FROM ('2026-12-01') TO ('2026-12-02');

-- Índice por entidade: local em cada partição
CREATE INDEX evento_entidade_idx ON evento (entidade_id, criado_em);

-- Consulta que poda: filtro sobre a coluna crua da chave
SELECT * FROM evento
 WHERE entidade_id = ? AND criado_em >= '2026-12-01' AND criado_em < '2026-12-03';
-- Plano esperado: só evento_20261201 e evento_20261202

-- Consulta que NÃO poda: função sobre a chave
SELECT * FROM evento WHERE CAST(criado_em AS DATE) = '2026-12-01';  -- varre todas
```

Rotina diária (idempotente), em pseudocódigo:

```
para d em [hoje .. hoje + 7 dias]:
    se partição(evento, d) não existe: criar

para cada partição p de evento com limite_superior(p) < hoje - 90 dias:
    desanexar(p)                        # reversível
    exportar_para_arquivo(p)            # política de retenção: outro tópico
    se arquivo validado: descartar(p)

se linhas(partição_padrão) > 0: alertar
se não existe partição para amanhã: alertar
atualizar_estatísticas(evento)          # tabela pai
```

Troca na migração (Rota B), em pseudocódigo:

```
criar evento_novo (particionada) + partições
copiar evento -> evento_novo em lotes de 10 mil, pausa entre lotes
atualizar_estatísticas(evento_novo)
BEGIN
  definir timeout curto de espera por lock
  renomear evento -> evento_aposentada
  renomear evento_novo -> evento
COMMIT
copiar resíduo (linhas de evento_aposentada com id > último copiado)
# reversão: refazer os renomeios
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 6 (Partitioning) — https://dataintensive.net/ — embasa: página oficial do livro e do capítulo; conceitos de partição por intervalo e por hash, skew e partições quentes, índices secundários locais e globais. O detalhe do capítulo foi cruzado com a resenha técnica abaixo, pois a página do editor bloqueou leitura automática.

**Artigos/papers**

- Murat Demirbas, "DDIA: Chp 6. Partitioning" (resenha técnica detalhada do capítulo) — https://muratbuffalo.blogspot.com/2024/09/ddia-chp-6-partitioning.html — embasa: intervalo versus hash, skew e sufixo em chave quente, índices locais (scatter-gather) versus globais (escrita em várias partições, atualização assíncrona).

**Blogs**

- Peter Zaitsev, "MySQL Partitioning can save you or kill you", Percona — https://www.percona.com/blog/mysql-partitioning-can-save-you-or-kill-you/ — embasa: ganho de localidade de escrita, scatter-gather em consulta fora da chave, ausência de índice global, particionar só com objetivo claro.
- Percona, "The Ultimate Guide to MySQL Partitions" — https://www.percona.com/blog/what-is-mysql-partitioning/ — embasa: tipos de partição, pruning exige a chave no filtro, chave de partição na chave primária, descarte de partições para purga, riscos de skew.
- Hatchet, "Postgres partitioning" (relato de problemas reais) — https://hatchet.run/blog/postgres-partitioning — embasa: estatísticas da tabela pai não atualizadas automaticamente, desanexação concorrente e finalização, criação antecipada de partições, testes de carga realistas.
- Andrew Kane, pgslice (README) — https://github.com/ankane/pgslice — embasa: fluxo de migração com tabela intermediária (prep, preencher em lotes, analisar, trocar em transação curta, preencher resíduo, desfazer) e agendamento de partições futuras.

**Sites/guias de referência**

- Documentação do PostgreSQL, "Table Partitioning" — https://www.postgresql.org/docs/current/ddl-partitioning.html — embasa: métodos intervalo, lista e hash; limites inclusivo/exclusivo; restrição de unicidade e de exclusão com a chave de partição; pruning em planejamento e execução; anexo com restrição prévia; partição padrão; bloqueios de anexar, desanexar e descartar; limitações; boas práticas sobre número de partições.
- Documentação do PostgreSQL, "ALTER TABLE" — https://www.postgresql.org/docs/current/sql-altertable.html — embasa: no anexo, índice equivalente válido é vinculado e índice ausente é criado; bloqueio exclusivo na tabela anexada.
- Código-fonte do PostgreSQL, `tablecmds.c` (`AttachPartitionEnsureIndexes`) — https://raw.githubusercontent.com/postgres/postgres/REL_18_STABLE/src/backend/commands/tablecmds.c — embasa: índice que sustenta restrição só é aproveitado no anexo se a tabela anexada tiver restrição do mesmo tipo.
- Documentação do MySQL 8.4, "Partitioning" — https://dev.mysql.com/doc/refman/8.4/en/partitioning.html — embasa: visão geral dos tipos, gerenciamento, motores suportados.
- Documentação do MySQL 8.4, "Partitioning Keys, Primary Keys, and Unique Keys" — https://dev.mysql.com/doc/refman/8.4/en/partitioning-limitations-partitioning-keys-unique-keys.html — embasa: toda chave única deve conter as colunas da expressão de partição; casos sem solução; mesma regra ao particionar tabela existente.
- Documentação do MySQL 8.4, "Restrictions and Limitations on Partitioning" — https://dev.mysql.com/doc/refman/8.4/en/partitioning-limitations.html — embasa: ausência de FK em tabelas particionadas, limite de 8192 partições, subpartição só por hash ou chave, restrições de tipos e de busca de texto completo.
- Documentação do MySQL 8.4, "Partition Pruning" — https://dev.mysql.com/doc/refman/8.4/en/partitioning-pruning.html — embasa: condições que permitem pruning, comportamento de hash, faixas curtas, pruning em leitura, atualização e remoção.
- Documentação do pg_partman — https://github.com/pgpartman/pg_partman/blob/master/doc/pg_partman.md — embasa: criação antecipada (premake), retenção por desanexação ou descarte, tabela-modelo para propriedades não herdadas, partição padrão e verificação, subparticionamento com ganho limitado, agendador interno.
