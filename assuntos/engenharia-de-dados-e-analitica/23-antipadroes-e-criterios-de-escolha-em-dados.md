---
assunto: engenharia-de-dados-e-analitica
topico: antipadroes-e-criterios-de-escolha-em-dados
resumo: "Critérios para escolher a menor arquitetura de dados que atende o requisito (lote, micro-lote, stream, réplica de leitura, banco analítico simples) e catálogo de antipadrões e sinais de alerta."
quando_ler: "ao decidir entre lote e stream, ao dimensionar uma plataforma de dados, ao aceitar um requisito de tempo real ou ao revisar um desenho de pipeline antes de construir"
relacionados: [engenharia-de-dados-e-analitica/01-fundamentos-de-engenharia-de-dados, engenharia-de-dados-e-analitica/05-pipelines-em-lote, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, engenharia-de-dados-e-analitica/08-data-warehouse-lake-e-lakehouse, engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams, engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream, engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, engenharia-de-dados-e-analitica/20-linhagem-de-dados, engenharia-de-dados-e-analitica/21-catalogo-metadados-e-propriedade-de-dados, engenharia-de-dados-e-analitica/22-camada-semantica-e-consumo-analitico]
---
# Antipadrões e critérios de escolha em engenharia de dados

## Conceitos

Este tópico é a síntese de decisão do assunto. Cada técnica (ingestão, transformação, lote, stream, qualidade, contratos, linhagem, catálogo, camada semântica) tem tópico próprio; aqui ficam o **quando usar**, o **quando não usar** e o que dá errado com frequência.

**Princípio central: a menor arquitetura que atende o requisito atual.** Toda peça de uma plataforma de dados (fila de eventos, motor de stream, lago, catálogo, orquestrador, camada semântica) cria custo de operação permanente, superfície de falha e carga cognitiva. A peça só se justifica quando um requisito mensurável não é atendido sem ela.

**Requisito de latência é de negócio, não técnico.** A pergunta útil é "qual o prejuízo se o dado chegar com uma hora de atraso?". Se a resposta for "nenhum relevante", lote basta. Streaming se justifica quando o resultado **dispara uma ação** e perde valor em minutos (bloqueio de fraude, alerta operacional, decisão automática), e não quando alguém "gostaria de ver mais rápido" um painel.

**Degraus de latência** (do mais simples ao mais caro):

| Degrau | Latência típica | Custo de operação |
|---|---|---|
| Consulta direta em réplica de leitura do banco operacional | segundos (dado atual) | mínimo, mas acopla consumo ao esquema operacional |
| Banco analítico simples (uma instância, carga periódica) | minutos a horas | baixo |
| Lote agendado em camadas (bruto, tratado, curado) | horas a dias | baixo a médio |
| Micro-lote (mesmo pipeline em intervalos curtos) | segundos a minutos | médio |
| Stream com estado | milissegundos a segundos | alto: estado, checkpoints, lag, plantão |

**Custos de streaming frequentemente subestimados**: gerenciamento de estado, semântica de entrega (exatamente uma vez de ponta a ponta), evolução de esquema, dados atrasados e fora de ordem, reprocessamento, computação sempre ligada e monitoramento de atraso. No lote, falha de esquema costuma ser visível e para o job; em stream pode produzir saída corrompida por dias sem ninguém notar.

**Dívida técnica de dados.** Sistemas de dados e de aprendizado de máquina acumulam dívida por erosão de fronteiras, emaranhamento, laços de realimentação ocultos, consumidores não declarados, dependências de dados instáveis e configuração frágil. Muitos antipadrões abaixo são instâncias disso.

**Lago sem curadoria.** Um lago de dados brutos sem proveniência, esquema comum, dono e governança degenera em "pântano": qualidade subjetiva, esquemas mudando sem aviso na origem e poucas pessoas capazes de extrair sentido. Também conflita com minimização de dados e amplia o alvo de vazamento.

Técnicas detalhadas ficam nos tópicos irmãos: [lote](./05-pipelines-em-lote.md), [streams](./10-fundamentos-de-processamento-de-streams.md), [unificação](./14-unificacao-de-lote-e-stream.md), [qualidade](./16-qualidade-de-dados.md), [contratos](./19-contratos-de-dados.md), [linhagem](./20-linhagem-de-dados.md). Antipadrões de mensageria estão em [mensageria](../mensageria-e-processamento-assincrono/) e os de banco de dados em [banco de dados](../banco-de-dados/INDICE.md); não são repetidos aqui.

## Regras

1. **DEVE** partir do requisito de atualidade do dado expresso em termos de negócio (prejuízo por hora de atraso, ação disparada) antes de escolher lote ou stream. Porque: latência é o fator que mais encarece a arquitetura e costuma ser pedida sem justificativa.
2. **DEVE** escolher o degrau mais simples da tabela de latência que cumpre o requisito e registrar por que os degraus acima foram descartados. Porque: cada degrau multiplica custo de construção e operação, e a decisão precisa ser revisável.
3. **DEVE** decidir por caso de uso, não por organização. Porque: o conjunto de casos sensíveis a tempo costuma ser pequeno; apenas esse subconjunto precisa de stream, o resto fica em lote.
4. **DEVE** tornar todo pipeline reexecutável e idempotente: mesma entrada e mesmo intervalo produzem a mesma saída, sem duplicar nem perder. Porque: sem isso, falha parcial, correção de lógica e backfill viram intervenção manual arriscada (ver [backfill](./07-backfill-e-reprocessamento.md)).
5. **DEVE** manter a lógica de negócio em uma só implementação, executável em lote e em stream, ou escolher só um modo. Porque: duas bases de código para a mesma regra divergem e geram números diferentes para a mesma pergunta (ver [unificação](./14-unificacao-de-lote-e-stream.md)).
6. **DEVE** ter dono nominal para cada conjunto de dados publicado (produtor, qualidade, esquema, ciclo de vida). Porque: lago ou tabela sem dono apodrece e ninguém responde por incidente (ver [propriedade](./21-catalogo-metadados-e-propriedade-de-dados.md)).
7. **DEVE** colocar verificações de qualidade na entrada de cada camada, não só no fim. Porque: erro detectado no consumo final já contaminou tudo a jusante e é caro de rastrear (ver [qualidade](./16-qualidade-de-dados.md)).
8. **DEVE** expor aos consumidores uma interface estável (contrato, tabela curada ou camada semântica), não as tabelas internas do sistema operacional. Porque: mudança de esquema na origem quebra consumidores não declarados (ver [contratos](./19-contratos-de-dados.md)).
9. **DEVERIA** definir métricas e regras de negócio na camada semântica ou na transformação versionada, não dentro de painéis. Porque: lógica em painel é invisível, não testada, duplicada e diverge entre painéis (ver [camada semântica](./22-camada-semantica-e-consumo-analitico.md)).
10. **DEVERIA** estimar capacidade operacional da equipe (plantão, domínio de estado e checkpoints) antes de adotar stream. Porque: stream em produção exige operação contínua, inclusive fora do horário comercial.
11. **DEVERIA** preferir micro-lote quando o requisito for "alguns minutos". Porque: atende a maioria dos pedidos de "tempo real" reutilizando o modelo de lote.
12. **DEVERIA** registrar linhagem e proveniência de cada conjunto (origem, momento, transformação). Porque: sem rastreio não há análise de impacto nem reconstrução após erro (ver [linhagem](./20-linhagem-de-dados.md)).
13. **EVITAR** que consumo analítico leia direto do banco operacional primário. Porque: consultas pesadas competem com a carga transacional e acoplam relatórios ao esquema interno; use réplica de leitura ou cópia analítica.
14. **EVITAR** adotar plataforma completa (lago, catálogo, orquestrador distribuído, stream) para volume e variedade que cabem em um banco analítico simples. Porque: o custo de operação supera o benefício enquanto o volume é pequeno.
15. **EVITAR** usar o lago ou o stream como canal de comunicação entre sistemas operacionais. Porque: isso é papel de serviços e mensageria dedicados, com garantias próprias (ver [mensageria](../mensageria-e-processamento-assincrono/)).
16. **EVITAR** backfill manual (scripts avulsos, edição direta de tabelas). Porque: não é auditável nem repetível; o reprocessamento deve ser parametrizado por intervalo no mesmo pipeline.

## Decisões

**Árvore por latência, volume e maturidade**

| Se | Faça | Senão |
|---|---|---|
| Dado fresco em horas ou dias é aceitável | Lote agendado em camadas | Próxima linha |
| Precisa de minutos e a transformação é a mesma do lote | Micro-lote com o mesmo pipeline | Próxima linha |
| Resultado dispara ação automática perdendo valor em segundos ou minutos | Stream só para esse caso de uso, com dono e plantão | Reavaliar se o requisito é real |
| Volume pequeno, poucas fontes, poucos consumidores | Réplica de leitura ou banco analítico simples com carga periódica | Warehouse gerenciado ou lakehouse |
| Dados não estruturados, volume alto, múltiplos consumidores e equipe com governança | Lago ou lakehouse com camadas, catálogo e donos | Warehouse com camadas bem definidas |
| Equipe sem experiência operacional em stream | Lote ou micro-lote; contratar ou treinar antes de streaming | Stream gerenciado, com escopo mínimo |
| Reprocessar histórico é frequente (correção de regra) | Lote idempotente por partição, replay a partir de armazenamento durável | Stream com reprocessamento por replay do log |

**Sinais de que é hora de sair do lote para stream** (precisa de pelo menos um, medido):

- Existe decisão automática cujo valor cai em minutos (fraude, estoque, alerta).
- A janela de lote já não cabe no intervalo exigido mesmo com otimização e micro-lote.
- O consumidor final é um sistema, não uma pessoa olhando relatório.
- Padrões sobre janelas de tempo precisam ser detectados enquanto ocorrem.

**Perguntas antes de aceitar um requisito de tempo real**

1. Qual ação ou decisão muda com o dado chegando em segundos, e quem a executa?
2. Qual o prejuízo mensurável de uma hora de atraso? E de 15 minutos?
3. O consumidor olha o dado a todo momento ou uma vez por dia?
4. Quantos casos de uso precisam disso, ou apenas um subconjunto?
5. A equipe opera um sistema de estado contínuo, com plantão?
6. Qual o custo extra aceitável (computação sempre ligada, monitoramento, complexidade)?
7. Basta "mais frequente" (micro-lote) em vez de "contínuo"?

**Sinais de plataforma superdimensionada**

- Número de componentes da plataforma maior que o de conjuntos de dados em uso.
- Equipe de plataforma maior que a de consumidores.
- Volume que caberia em uma máquina processado em cluster distribuído.
- Latência entregue muito abaixo da consumida (stream alimentando relatório diário).
- Catálogo, contratos e orquestração adotados antes de existirem donos e casos de uso.
- Tempo gasto em operar a plataforma excede o gasto em entregar dado útil.

> Nota (posição minoritária): parte da literatura de arquitetura de dados defende unificar tudo em stream (reprocessar relendo o log) para evitar manter lote e stream em paralelo, apresentando a duplicação de lógica como o custo central da arquitetura em duas camadas. A posição dominante em guias de decisão é pragmática: stream só onde o valor exige; unificação é uma opção quando os dois modos já são necessários. Outra divergência: parte dos cientistas de dados prefere lago de dados brutos mesmo com qualidade imperfeita, para não perder informação; a posição dominante exige ao menos dono, proveniência e camada curada para consumo.

## Checklist

**Ao planejar**

- [ ] O requisito de atualidade está escrito em termos de negócio (ação disparada, prejuízo por atraso).
- [ ] Os degraus de latência foram percorridos do mais simples ao mais caro, com justificativa do descarte.
- [ ] O caso de uso foi decidido isoladamente, sem generalizar para a organização.
- [ ] Capacidade operacional da equipe (plantão, estado, checkpoints) avaliada.
- [ ] Todo conjunto de dados planejado tem dono, consumidor conhecido e contrato.
- [ ] Reexecução, backfill e correção de lógica estão desenhados antes do primeiro job.
- [ ] A lógica de negócio tem uma única implementação por regra.
- [ ] Consumo analítico não lê do banco operacional primário.
- [ ] Custo estimado inclui operação contínua, não só construção.

**Ao revisar**

- [ ] Rodar o pipeline duas vezes para o mesmo intervalo não duplica nem altera o resultado.
- [ ] Verificações de qualidade existem na entrada de cada camada, com quarentena para o que falha.
- [ ] Nenhuma métrica de negócio é calculada só dentro de painel.
- [ ] Cada conjunto publicado tem dono nominal e esquema versionado.
- [ ] A latência entregue não é muito menor que a consumida.
- [ ] Não há duas implementações divergentes da mesma regra (lote e stream).
- [ ] Backfill é parametrizado e auditável, sem script avulso.
- [ ] Linhagem permite responder "quem consome isto?" antes de alterar.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pipeline que falha no meio e exige limpeza manual antes de rodar de novo; reexecução duplica linhas | Tornar idempotente: saída por partição de intervalo, sobrescrita atômica ou chave de deduplicação; tarefas puras sobre entradas imutáveis |
| Regras e métricas calculadas dentro de painéis; dois painéis mostram números diferentes | Mover para camada semântica ou transformação versionada e testada; painel só apresenta |
| Lago com tabelas sem dono, sem descrição, esquemas que mudam sem aviso, ninguém sabe o que apagar | Atribuir dono por conjunto, catálogo com descrição e proveniência, camada curada para consumo, política de retenção |
| Stream alimentando relatório consumido uma vez ao dia; plantão para um dado que ninguém lê em tempo real | Voltar a lote ou micro-lote; manter stream só onde a saída dispara ação |
| Relatórios e ferramentas analíticas consultando o banco operacional primário; lentidão no horário de relatório | Réplica de leitura ou cópia analítica com carga periódica; interface estável no lugar do esquema interno |
| Erros de qualidade descobertos por usuário final, rastreados manualmente por todas as camadas | Verificações na entrada de cada camada, quarentena, alerta no produtor, contrato de dados |
| Correção histórica feita com script avulso ou edição direta de tabelas | Backfill como execução parametrizada do mesmo pipeline sobre intervalo, registrada e repetível |
| Mesma regra implementada em lote e em stream; resultados divergentes | Uma implementação executável nos dois modos, ou escolher um modo só; reconciliação periódica enquanto coexistirem |
| Plataforma com mais componentes que casos de uso; equipe de plataforma sem consumidores | Reduzir ao menor conjunto que atende os casos reais; adotar peça nova só com requisito medido |
| Consumidores não declarados quebram quando a fonte muda o esquema | Contratos de dados, versionamento e linhagem para análise de impacto |
| Lago ou stream usado como canal entre sistemas operacionais | Usar serviço ou mensageria dedicados; dado analítico é consumido, não orquestra transações |
| Pipelines encadeados por dependências implícitas (arquivo aparece, outro job roda) | Orquestração explícita com dependências declaradas, retentativas e alertas |
| Saída corrompida em stream por dias após mudança de esquema, sem alerta | Validação de esquema na entrada, monitoramento de volume e distribuição, teste de contrato antes de publicar |

## Exemplo agnóstico

Árvore de decisão executável como revisão de requisito (pseudocódigo):

```text
função escolher_arquitetura(caso):
    se caso.acao_automatica_depende_do_dado e caso.valor_cai_em(minutos):
        se não equipe.opera_stream_com_plantao:
            registrar_risco("stream sem capacidade operacional")
        retornar STREAM_ESCOPO_MINIMO
    se caso.frescor_exigido <= 15 minutos e transformacao_igual_ao_lote:
        retornar MICRO_LOTE
    se caso.volume < capacidade_de_uma_instancia e caso.fontes <= 3:
        se caso.consumo_nao_pesado e esquema_estavel:
            retornar REPLICA_DE_LEITURA
        retornar BANCO_ANALITICO_SIMPLES_COM_CARGA_PERIODICA
    retornar LOTE_EM_CAMADAS_COM_DONOS_E_CONTRATOS
```

Pipeline reexecutável por intervalo (substitui backfill manual):

```text
tarefa ingerir(dia_chegada):                                -- única que lê a fonte
    gravar_bruto(particao = dia_chegada, ler(fonte, alterados_em = dia_chegada))   -- imutável

tarefa carregar_dia(dia, corte):                            -- dia do evento; corte = última chegada completa
    bruto            = ler(bruto, chegadas = [dia .. corte], data_evento = dia)
    aceitas, ruins   = separar(bruto, regras_de_entrada)
    quarentena(ruins)                                       -- só as aceitas seguem
    saida            = transformar(aceitas)                 -- função pura
    substituir_particao(tabela_curada, chave = dia, dados = saida,
                        somente_se = corte >= corte já publicado)       -- atômico; corte antigo não apaga chegada nova

-- a cada chegada X: ingerir(X); carregar_dia(D, corte = X) para D em [X - atraso_tolerado .. X]
-- reprocessar = chamar carregar_dia para cada dia do intervalo, sem reler a fonte, que já mudou
```

Registro de decisão de latência (esquema neutro):

```text
caso: alerta de estoque baixo
acao_disparada: reposição automática
prejuizo_por_hora_de_atraso: alto
degrau_escolhido: micro-lote 5 min
degraus_descartados: stream (sem exigência < 1 min), réplica (agrega várias fontes)
revisar_quando: exigência < 1 min ou volume 10x
dono: time de abastecimento
```

## Referências

**Livros**

- Joe Reis e Matt Housley, *Fundamentals of Data Engineering*, visão geral e Partes I a III (ciclo de vida, escolha de tecnologia, governança) — https://books.google.com.br/books?id=3qd2EAAAQBAJ&dq=Fundamentals+of+Data+Engineering+Reis+Housley&redir_esc=y — embasa: princípio de escolher tecnologia e arquitetura pelas necessidades da organização e não por marketing de fornecedor, e o enquadramento por ciclo de vida (somente a página de descrição foi aberta; o texto das regras vem de conhecimento consolidado do livro e é confirmado pelas fontes abertas abaixo).
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulos 10 e 11 (lote e stream; reprocessamento) (não aberto: citado por conhecimento consolidado) — embasa: reexecutabilidade e entradas imutáveis, reprocessamento por replay; confirmado por Beauchemin/Kreps como posição geral, não aberto nesta pesquisa.

**Artigos/papers**

- D. Sculley et al., *Hidden Technical Debt in Machine Learning Systems*, NeurIPS 2015 (abstract) — https://papers.nips.cc/paper_files/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html — embasa: dívida técnica por erosão de fronteiras, emaranhamento, laços de realimentação ocultos, consumidores não declarados, dependências de dados e antipadrões de nível de sistema.

**Blogs**

- Martin Fowler, *DataLake* (bliki) — https://martinfowler.com/bliki/DataLake.html — embasa: lago sem curadoria vira pântano, necessidade de proveniência e governança, risco de segurança e de minimização de dados, lago não é canal entre sistemas operacionais.
- Lucy, *Batch vs streaming pipelines: how I actually choose between them* (DEV Community) — https://dev.to/lucy1/batch-vs-streaming-pipelines-how-i-actually-choose-between-them-4fdn — embasa: stream só quando a saída dispara ação, micro-lote para a maioria dos "tempo real", perguntas antes de escolher, custos subestimados de estado, exatamente uma vez e evolução de esquema (blog de prática; valores de custo são ordem de grandeza, não padrão).

**Sites/guias de referência**

- Resultado de busca agregada sobre lote versus stream (síntese de guias de decisão e de documentação de arquitetura) — consultado via busca, sem página única aberta; embasa apenas a classificação por degraus de latência e a regra de decidir por caso de uso, e não é citado como fonte primária.

Fontes tentadas e não abertas por falha de acesso: Jay Kreps, *Questioning the Lambda Architecture*; Maxime Beauchemin, *The Downfall of the Data Engineer* e *Functional Data Engineering*; artigo de Towards Data Science sobre lote versus stream. Por isso a regra de lógica única em dois modos e a de reexecutabilidade se apoiam em conhecimento consolidado desses textos, não em leitura direta.
