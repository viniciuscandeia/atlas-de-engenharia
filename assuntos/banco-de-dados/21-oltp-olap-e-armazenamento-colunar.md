---
assunto: banco-de-dados
topico: oltp-olap-e-armazenamento-colunar
resumo: As duas cargas fundamentais (transacional e analítica), por que exigem arquiteturas distintas, como funciona o armazenamento colunar e como atender análise sem degradar o banco transacional.
quando_ler: ao receber pedido de relatório, dashboard ou agregação pesada sobre o banco da aplicação; ao escolher onde rodar análise; ao decidir entre réplica, extração para banco analítico, lakehouse ou HTAP.
relacionados: [banco-de-dados/08-armazenamento-interno-e-motores, banco-de-dados/09-indices, banco-de-dados/10-otimizacao-de-consultas, banco-de-dados/16-particionamento, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/19-escolha-do-modelo-de-dados, banco-de-dados/22-modelagem-dimensional, banco-de-dados/23-cdc-captura-de-mudancas, banco-de-dados/24-operacao-e-saude-do-banco]
---
# OLTP, OLAP e armazenamento colunar

## Conceitos

**OLTP (processamento transacional online).** Carga de muitas operações curtas e concorrentes que leem e escrevem poucas linhas por operação, normalmente localizadas por chave (um pedido, uma conta, um usuário). Exige baixa latência (milissegundos), alta taxa de operações por segundo, atomicidade, isolamento e durabilidade. O dado é o estado corrente do negócio. O usuário final é a aplicação, que executa um conjunto conhecido e estável de consultas.

**OLAP (processamento analítico online).** Carga de poucas consultas, longas e exploratórias, que leem muitas linhas mas poucas colunas e as reduzem por agregação (soma, contagem, média, percentil) agrupada por dimensões (tempo, região, produto). Escrita ocorre em lotes ou em fluxo de anexação, raramente por atualização pontual. O dado inclui histórico. O usuário é analista, painel ou rotina de relatório, e as consultas mudam o tempo todo.

| Aspecto | OLTP | OLAP |
|---|---|---|
| Unidade de acesso | poucas linhas, linha inteira | milhões a bilhões de linhas, poucas colunas |
| Localização do dado | por chave, via índice | varredura com filtro e agregação |
| Escrita | inserções e atualizações pontuais, concorrentes | carga em lote ou anexação em fluxo |
| Latência alvo | ms por operação | segundos a minutos por consulta |
| Concorrência | milhares de sessões curtas | dezenas de consultas pesadas |
| Esquema | normalizado | desnormalizado ou dimensional (ver [modelagem dimensional](./22-modelagem-dimensional.md)) |
| Horizonte | estado atual | histórico completo |
| Gargalo típico | contenção de locks, IOPS, latência de rede | largura de banda de leitura e CPU por valor |

**Por que uma consulta analítica degrada o banco transacional.** Três recursos são compartilhados:

1. **Memória de cache (buffer).** Uma varredura grande expulsa páginas quentes usadas pela aplicação, e o OLTP passa a ir ao disco.
2. **E/S e CPU.** A varredura consome a banda de leitura e os núcleos, aumentando a latência de cada consulta curta.
3. **Isolamento e manutenção.** Consultas longas mantêm versões antigas de linhas visíveis, atrasam a limpeza de versões obsoletas, inflam o armazenamento e podem prender locks ou recursos de transação (ver [transações e isolamento](./12-transacoes-e-niveis-de-isolamento.md) e [locks e contenção](./13-locks-e-contencao-no-banco.md)).

O resultado é aumento de latência em cauda para usuários, não só lentidão do relatório.

**Armazenamento por linha × por coluna.**

- Por linha: os valores de todas as colunas de uma linha ficam contíguos. Ler ou gravar uma linha inteira é uma operação de localidade perfeita. É o layout natural do OLTP (ver [armazenamento interno e motores](./08-armazenamento-interno-e-motores.md)).
- Por coluna: os valores de uma mesma coluna, de muitas linhas, ficam contíguos. Uma consulta que usa 3 colunas de uma tabela de 100 lê aproximadamente 3% dos bytes. Reconstruir uma linha exige juntar valores de várias colunas pela mesma posição ordinal.

**Por que o colunar é muito mais eficiente em agregações.** Quatro efeitos se multiplicam:

1. **Poda de colunas:** só as colunas referenciadas são lidas do armazenamento.
2. **Compressão:** valores da mesma coluna têm o mesmo tipo e distribuição parecida, então comprimem muito melhor que linhas heterogêneas. Técnicas comuns: codificação por dicionário (valores repetidos viram códigos pequenos), run-length (sequências repetidas viram par valor/contagem, forte em colunas ordenadas), delta e frame-of-reference (inteiros próximos viram diferenças pequenas), empacotamento de bits e bitmaps (booleanos e baixa cardinalidade), seguidos opcionalmente de compressão genérica por bloco. Menos bytes lidos significa menos E/S, e em muitos casos operar sobre dados comprimidos é mais rápido que descomprimir.
3. **Execução vetorizada:** operadores processam lotes de centenas a milhares de valores por chamada, em vez de uma linha por vez. Isso amortiza o custo de despacho por operador, mantém dados no cache da CPU e permite instruções SIMD (uma instrução aplicada a vários valores). Executar em lotes de colunas é a razão pela qual o motor colunar costuma ser limitado por memória e não por interpretação.
4. **Poda por metadados:** cada bloco guarda estatísticas (mínimo, máximo, contagem de nulos, às vezes filtros probabilísticos). Um filtro descarta blocos inteiros sem lê-los. Ordenar a tabela por colunas de filtro frequentes (por exemplo, data) torna essa poda muito eficaz. A regra é: a leitura mais rápida é a que não acontece.

**Custos do colunar.**

- Leitura de linha inteira, busca pontual por chave e atualização individual são caras: tocam todas as colunas, e blocos comprimidos não são alterados no lugar.
- Escrita é eficiente em lotes grandes: cada lote vira um bloco imutável ordenado e comprimido, e uma rotina em segundo plano funde blocos pequenos em maiores. Inserções unitárias frequentes geram muitos blocos pequenos e degradam leitura e metadados.
- Atualização e remoção são tratadas como anexação de nova versão ou marcação de exclusão, com reconciliação posterior.
- Transações multiestado e restrições de integridade fortes costumam ser limitadas ou ausentes.

**Formatos de arquivo colunares.** O mesmo princípio existe fora de servidores de banco, como arquivos autodescritivos: o arquivo é dividido em grupos de linhas (partição horizontal), cada grupo tem um bloco por coluna (partição vertical), cada bloco é dividido em páginas, que são a unidade de codificação e compressão, e o rodapé guarda esquema e estatísticas. Qualquer motor compatível lê o arquivo. Isso torna o formato um contrato de armazenamento aberto.

**Arquitetura de motores analíticos.**

- **MPP (processamento massivamente paralelo):** a tabela é distribuída (por hash de uma chave, ou replicada se pequena) entre nós; cada nó processa seu pedaço e um nó coordenador combina resultados. O custo central é a movimentação de dados entre nós em junções e agregações com chaves não alinhadas à distribuição.
- **Separação entre armazenamento e computação:** os dados residem em armazenamento de objetos barato e durável, e clusters de computação elásticos os leem e mantêm cache local. Vantagens: escalar e desligar computação independente do volume, vários clusters isolados sobre o mesmo dado. Custos: latência maior no primeiro acesso, dependência de cache, e custo de transferência e de requisições.
- **Motor embutido (em processo):** motor colunar vetorizado executado dentro da aplicação, lendo arquivos locais ou remotos. Adequado a volumes que cabem em uma máquina, sem servidor para operar.

**Data warehouse × data lake × lakehouse (nível conceitual).**

- *Data warehouse:* repositório analítico curado, com esquema imposto na escrita (schema-on-write), dados integrados de várias origens, modelado para consulta, com garantias transacionais e desempenho previsível. Custo: carga e modelagem prévias, formatos fechados e menor aptidão para dados não estruturados.
- *Data lake:* armazenamento barato de arquivos brutos em formatos abertos, esquema aplicado na leitura (schema-on-read). Flexível e barato, mas sem transações, sem imposição de qualidade e com leituras e anexações concorrentes inseguras. Sem governança vira repositório inutilizável.
- *Lakehouse:* arquivos colunares abertos em armazenamento de objetos, acrescidos de uma camada de metadados transacional (log de versões de arquivos, esquema, estatísticas) que dá atomicidade, isolamento por snapshot, evolução de esquema e viagem no tempo. Um único repositório atende BI, ciência de dados e fluxo contínuo, ao custo de maior complexidade operacional e de desempenho que depende da organização e compactação dos arquivos.

**HTAP (processamento transacional e analítico híbrido).** O mesmo sistema atende OLTP e OLAP, normalmente mantendo dois layouts do mesmo dado (um por linha para transações, outro por coluna para análise) sincronizados internamente, com roteamento do otimizador por consulta. Elimina cópia e extração externas e dá análise sobre dados quase em tempo real. Limites: as duas cargas ainda competem por rede, memória e CPU a menos que haja nós separados para cada layout; a atualidade do layout colunar tem atraso; o repertório de otimizações analíticas é menor que o de sistemas dedicados; a técnica é menos madura e o acoplamento a um fornecedor é maior.

**Opções para servir análise sem prejudicar o OLTP.**

| Opção | Isolamento do OLTP | Atraso do dado | Modelo analítico próprio | Custo e complexidade |
|---|---|---|---|---|
| Consulta direta no primário | nenhum | zero | não | nenhum no início, risco alto |
| Réplica de leitura dedicada à análise | bom (recurso separado) | segundos, sem limite garantido | não, é o esquema OLTP | baixo; ainda layout por linha, não resolve volume grande |
| Views materializadas ou tabelas de resumo no próprio banco | parcial | conforme atualização | parcial | médio; consome o primário na atualização |
| Extração para banco analítico (carga em lote ou captura de mudanças) | total | minutos a horas, ou segundos com captura contínua | sim (ver [modelagem dimensional](./22-modelagem-dimensional.md)) | médio a alto: pipeline, monitoramento, reconciliação |
| Lakehouse sobre arquivos abertos | total | depende da ingestão | sim | alto: catálogo, compactação, governança |
| HTAP | parcial a bom | quase zero | limitado | médio; dependência do produto |

A alimentação contínua por captura de mudanças é tratada em [CDC](./23-cdc-captura-de-mudancas.md); a replicação para réplicas em [replicação e réplicas de leitura](./17-replicacao-e-replicas-de-leitura.md).

## Regras

1. **DEVE** classificar cada carga como transacional ou analítica antes de escolher onde ela roda. Porque: as duas pedem layout, índices e recursos incompatíveis.
2. **DEVE** impedir consultas analíticas pesadas (varreduras amplas, agregações sobre histórico, exportações) no banco primário transacional em produção. Porque: elas expulsam o cache, consomem E/S e CPU e elevam a latência em cauda dos usuários.
3. **DEVE** aplicar limites (tempo máximo de consulta, memória, concorrência, usuário somente leitura) em qualquer acesso analítico que permaneça no banco transacional. Porque: um único relatório sem limite pode derrubar o serviço.
4. **DEVERIA** começar pela solução mais simples que isole a carga: réplica de leitura dedicada, depois extração para banco analítico, e só então lakehouse ou plataforma maior. Porque: cada degrau adiciona operação, custo e atraso.
5. **DEVE** tratar o dado analítico como derivado: o sistema transacional é a fonte da verdade e o analítico é reconstruível a partir dele. Porque: evita dupla escrita e divergência sem origem.
6. **DEVE** declarar a atualidade esperada (atraso máximo) de cada relatório e mostrá-la ao consumidor. Porque: decisões tomadas com dado defasado sem aviso geram erro de negócio.
7. **DEVE** carregar em armazenamento colunar em lotes grandes ou em micro-lotes, nunca com uma inserção por linha. Porque: inserções unitárias criam blocos minúsculos, degradam compressão e leitura e sobrecarregam a fusão em segundo plano.
8. **DEVERIA** ordenar e particionar a tabela analítica pelas colunas de filtro dominantes, tipicamente tempo (ver [particionamento](./16-particionamento.md)). Porque: habilita poda de blocos e partições e reduz drasticamente a leitura.
9. **DEVERIA** usar o tipo de dado menor que representa o valor e codificação por dicionário para colunas de texto de baixa cardinalidade. Porque: reduz bytes lidos e acelera comparações e agrupamentos.
10. **DEVERIA** selecionar apenas as colunas necessárias, nunca `SELECT *`, em consultas sobre armazenamento colunar. Porque: cada coluna extra é custo proporcional de leitura e descompressão.
11. **DEVE** manter o esquema de eventos e dimensões com chave estável e carimbo de tempo de origem para reconciliar atualizações e exclusões do sistema transacional. Porque: tabelas colunares tratam alteração como nova versão, e sem chave e tempo não há como resolver a versão corrente.
12. **DEVE** monitorar o atraso, a contagem de linhas e totais de controle entre origem e destino. Porque: pipelines de extração falham em silêncio e o analítico passa a mentir.
13. **DEVE** mover controle de acesso e mascaramento de dados sensíveis para o destino analítico. Porque: a cópia analítica amplia a superfície de exposição de dados pessoais.
14. **EVITAR** usar armazenamento colunar como banco transacional (busca por chave, atualizações pontuais, transações curtas multilinha). Porque: o layout é o inverso do padrão de acesso.
15. **EVITAR** índices adicionais no banco transacional só para acelerar relatórios. Porque: cada índice encarece cada escrita e raramente salva uma agregação sobre grande volume.
16. **EVITAR** adotar HTAP ou plataforma analítica distribuída antes de medir o problema. Porque: a maioria dos volumes iniciais cabe em uma réplica ou em um motor de máquina única.
17. **EVITAR** data lake sem camada transacional, catálogo e dono de dados para uso crítico. Porque: sem isolamento e qualidade imposta, leituras observam estados parciais e o lago degenera.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Relatório ocasional, poucos segundos de atraso aceitável, volume pequeno (cabe com folga no esquema OLTP) | réplica de leitura dedicada, com limites de consulta | extração para banco analítico |
| Consulta analítica afeta a latência do OLTP ou o volume da tabela passa de dezenas de milhões de linhas por varredura | extrair para armazenamento colunar separado | ajustar índices e consultas, ver [otimização de consultas](./10-otimizacao-de-consultas.md) |
| Dados de várias origens a integrar, histórico longo, modelagem própria | banco analítico modelado dimensionalmente ([modelagem dimensional](./22-modelagem-dimensional.md)) | réplica ou resumos |
| Dado precisa chegar em segundos ao analítico | extração contínua por captura de mudanças ([CDC](./23-cdc-captura-de-mudancas.md)) | carga em lote periódica |
| Dado analítico aceita atraso de horas e o volume é moderado | carga em lote noturna ou por hora | captura contínua |
| Volume cabe em uma máquina (até algumas centenas de GB comprimidos) e a equipe é pequena | motor analítico de nó único ou embutido sobre arquivos colunares | MPP distribuído |
| Volume muito grande, muitos consumidores concorrentes, picos de uso | MPP com separação armazenamento/computação | nó único |
| Mistura de dados estruturados e não estruturados, ciência de dados e BI no mesmo dado | lakehouse com camada transacional e formato aberto | warehouse |
| Só BI sobre dado estruturado curado, requisitos de desempenho previsível | data warehouse | lakehouse |
| Precisa de análise sobre dado fresco, volume moderado, equipe sem capacidade de operar pipeline | HTAP, com nós ou recursos separados por layout | extração + banco analítico |
| Resultados repetidos (mesmo painel) e consulta determinística | tabela de resumo ou view materializada no destino analítico | calcular na hora |
| Dados pessoais no destino analítico | mascarar, pseudonimizar ou excluir colunas sensíveis na extração | copiar integralmente (não recomendado) |
| Busca por chave e atualização pontual dominam | banco por linha (OLTP) | colunar não serve |

> Nota (posição minoritária): defensores de HTAP argumentam que a separação em dois sistemas é custo evitável e que a análise sobre dado fresco justifica um único sistema. A posição dominante na prática é manter OLTP e análise separados e só consolidar quando o requisito de atualidade em segundos for comprovado, porque o isolamento de recursos continua necessário mesmo em HTAP.

> Nota (posição minoritária): estudos recentes de formatos colunares abertos recomendam codificação por dicionário como padrão, priorizar velocidade de decodificação de inteiros sobre razão de compressão e tornar a compressão genérica por bloco opcional. A prática tradicional é ligar compressão genérica por padrão. Adote a configuração padrão do motor e meça antes de alterar.

## Checklist

**Ao planejar**

- [ ] A carga foi classificada (transacional ou analítica) e a forma dos acessos descrita: linhas por consulta, colunas lidas, frequência, concorrência.
- [ ] Volume atual e projeção de crescimento foram estimados em linhas e bytes por tabela.
- [ ] A atualidade máxima aceitável (atraso) foi acordada por relatório.
- [ ] O destino analítico foi escolhido pelo degrau mais simples que atende (réplica, extração, lakehouse, HTAP).
- [ ] O mecanismo de alimentação (lote ou captura de mudanças) e o tratamento de atualizações e exclusões foram definidos.
- [ ] A chave de ordenação e de particionamento da tabela analítica reflete os filtros dominantes.
- [ ] A política de dados pessoais no destino foi decidida.
- [ ] Custo de infraestrutura, de transferência e de operação do pipeline foi estimado.
- [ ] Existe plano de reconstrução do dado analítico a partir da origem.

**Ao revisar**

- [ ] Nenhuma consulta de relatório roda contra o primário em produção sem limites.
- [ ] Consultas analíticas listam colunas explícitas e filtram pela chave de ordenação ou partição.
- [ ] Cargas no colunar são em lote, sem inserções unitárias frequentes.
- [ ] Há alerta de atraso de pipeline e conferência de totais entre origem e destino.
- [ ] O consumidor do relatório vê a data de atualização do dado.
- [ ] Usuários analíticos têm perfil somente leitura, limite de tempo e de memória.
- [ ] A réplica usada para análise não é também alvo de failover crítico nem fonte de leitura que exige consistência imediata.
- [ ] Acesso e mascaramento no destino analítico estão equivalentes aos da origem.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Latência da aplicação sobe nos horários de fechamento ou de relatório | mover relatórios para réplica ou banco analítico; aplicar limites no primário |
| Índices criados em muitas colunas "para o relatório" e escrita ficou lenta | remover índices extras; extrair para armazenamento colunar |
| Exportações completas de tabela (dump) agendadas no primário em horário comercial | extração incremental pela captura de mudanças ou a partir da réplica |
| Relatório lê a réplica e exige ver a escrita que acabou de acontecer | ler do primário só nesse caso, ou aceitar e exibir o atraso |
| Inserções linha a linha no banco colunar, com milhares de blocos pequenos | agrupar em lotes grandes ou micro-lotes |
| Banco colunar usado para busca por chave e atualização frequente | manter essa carga no banco por linha |
| `SELECT *` em tabela colunar larga | listar apenas as colunas necessárias |
| Tabela analítica sem ordenação nem partição por tempo, toda consulta varre tudo | definir ordenação e partição pelos filtros dominantes |
| Pipeline de extração sem monitoramento e totais divergem sem ninguém perceber | métricas de atraso, contagem e checksum com alerta |
| Dois sistemas "fonte da verdade" com escrita em ambos | um sistema autoritativo; o outro derivado e reconstruível |
| Data lake com arquivos sem catálogo, sem esquema versionado e sem dono | camada transacional e catálogo, ou voltar a um warehouse |
| Plataforma analítica distribuída para algumas dezenas de GB | motor de nó único ou réplica |
| Cópia analítica com dados pessoais completos e acesso amplo | pseudonimizar ou excluir colunas; restringir acesso |
| Painel mostra números sem indicar de quando são | exibir carimbo de atualização |

## Exemplo agnóstico

Cenário: tabela transacional `pedido_item(pedido_id, produto_id, cliente_id, data, quantidade, valor)` e relatório "receita por produto por mês".

Consulta que degrada o OLTP (varredura de histórico no primário):

```sql
SELECT produto_id, date_trunc('mes', data) AS mes, SUM(valor)
FROM pedido_item
WHERE data >= DATE '2024-01-01'
GROUP BY produto_id, date_trunc('mes', data);
```

Layout por linha: para ler `produto_id`, `data` e `valor` o motor lê as 6 colunas de cada linha (100% dos bytes). Layout por coluna: lê só 3 colunas (cerca de 50% neste esquema, mais perto de 3% em uma tabela larga), comprimidas, e descarta blocos cuja `data` máxima é anterior ao filtro.

Destino analítico (pseudocódigo):

```
-- extração incremental (origem -> destino), a cada N minutos ou contínua
mudancas = origem.ler_mudancas(desde = ultimo_marcador)     -- ver captura de mudanças
para cada lote em agrupar(mudancas em ordem de posicao, tamanho = 100_000 linhas):
    em uma operação atômica do destino:
        anexar(tabela = fato_item, lote)                    -- nunca linha a linha
        gravar_marcador(max(lote.posicao))
-- sem operação atômica: anexar e só depois gravar o marcador (ao menos uma vez; queda entre os dois reanexa o lote)

-- consultas leem a visão, nunca a tabela anexada: ela guarda todas as versões de cada item
visao fato_item_atual = de cada item_id, tomar a linha de maior versao_origem; depois descartar as que têm removido_em

tabela fato_item
  armazenamento = colunar
  particionar por mes(data)
  ordenar por (data, produto_id)
  colunas: item_id     chave de origem
           produto_id  codificacao dicionario
           data        codificacao delta
           quantidade  inteiro pequeno
           valor       decimal fixo
           versao_origem, removido_em   -- posição da mudança e exclusão; deduplicam por (item_id, versao_origem)

-- controle
a cada hora: comparar contagem e soma(valor) por dia entre origem e fato_item_atual
alertar se atraso > limite_acordado ou divergência > 0
```

Decisão para este caso: relatório mensal ocasional e volume de poucos milhões de linhas, use réplica de leitura com limite de tempo; milhões de linhas por varredura e muitos relatórios, ou histórico longo, extraia para o destino colunar acima.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 3 (Storage and Retrieval: transactional × analytic, armazenamento colunar) — https://dataintensive.net/ — embasa: descrição oficial do livro e enquadramento do tema (conteúdo do capítulo não estava na página; o sumário da editora retornou acesso negado, então os detalhes do capítulo vêm de conhecimento geral e das demais fontes abaixo).
- Ralph Kimball e Margy Ross, *The Data Warehouse Toolkit*, 3ª ed. — https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/books/data-warehouse-dw-toolkit/ — embasa: página oficial do livro; ligação com o esquema analítico dimensional e com os subsistemas de ETL.

**Artigos/papers**

- Xinyu Zeng et al., *An Empirical Evaluation of Columnar Storage Formats* (VLDB 2023) — https://arxiv.org/abs/2304.05028 — embasa: dicionário como padrão, velocidade de decodificação sobre taxa de compressão, compressão em bloco opcional.
- Michael Armbrust et al., *Lakehouse: A New Generation of Open Platforms* (CIDR 2021) — https://www.cidrdb.org/cidr2021/papers/cidr2021_paper17.pdf — embasa: arquitetura lakehouse (PDF binário; o texto não pôde ser extraído, usado apenas como referência de existência e título; o conteúdo conceitual foi extraído do blog abaixo).

**Blogs**

- Databricks, *What is a Data Lakehouse?* — https://www.databricks.com/blog/2020/01/30/what-is-a-data-lakehouse.html — embasa: limitações de lake e warehouse, camada transacional, formatos abertos.
- DuckDB, *Why DuckDB* — https://duckdb.org/why_duckdb.html — embasa: motor analítico embutido, colunar-vetorizado, contraste com motores por linha.

**Sites/guias de referência**

- Apache Parquet, *Concepts* — https://parquet.apache.org/docs/concepts/ — embasa: hierarquia grupo de linhas, bloco de coluna e página como unidade de codificação e compressão.
- ClickHouse, *Why is ClickHouse so fast?* — https://clickhouse.com/docs/en/concepts/why-clickhouse-is-so-fast — embasa: poda de dados, inserção em lote com fusão em segundo plano, execução vetorizada e paralela, compressão.
- ClickHouse, *What is a columnar database?* — https://clickhouse.com/docs/faq/general/columnar-database — embasa: leitura apenas das colunas necessárias e custo de operações por linha.
- CMU 15-721, *Advanced Database Systems (cronograma, 2024)* — https://15721.courses.cs.cmu.edu/spring2024/schedule.html — embasa: mapa de leituras sobre formatos, codificação, compressão e execução vetorizada.
- Wikipedia, *Column-oriented DBMS* — https://en.wikipedia.org/wiki/Column-oriented_DBMS — embasa: vantagens do layout colunar, codificação por bitmap e run-length, associação OLTP/linha e OLAP/coluna.
- Wikipedia, *Online analytical processing* — https://en.wikipedia.org/wiki/Online_analytical_processing — embasa: diferenças OLTP × OLAP, agregações pré-computadas.
- Wikipedia, *Hybrid transactional/analytical processing* — https://en.wikipedia.org/wiki/Hybrid_transactional/analytical_processing — embasa: definição, vantagens e limitações de HTAP.
