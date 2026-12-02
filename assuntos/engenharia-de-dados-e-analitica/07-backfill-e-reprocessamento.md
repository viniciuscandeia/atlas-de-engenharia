---
assunto: engenharia-de-dados-e-analitica
topico: backfill-e-reprocessamento
resumo: "Como recalcular o passado em pipelines em lote com segurança: partições imutáveis sobrescritas por inteiro, troca atômica, dados atrasados, propagação aos dependentes, versionamento de lógica, custo e comunicação."
quando_ler: "ao mudar a lógica de uma transformação que já tem histórico, ao corrigir um bug com efeito retroativo, ao receber correções da fonte ou registros após o fechamento da partição, ou ao projetar um pipeline que precisará ser reexecutado"
relacionados: [engenharia-de-dados-e-analitica/05-pipelines-em-lote, engenharia-de-dados-e-analitica/06-orquestracao-de-pipelines, engenharia-de-dados-e-analitica/04-camadas-de-refinamento-de-dados, engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados, engenharia-de-dados-e-analitica/20-linhagem-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, engenharia-de-dados-e-analitica/16-qualidade-de-dados]
---
# Backfill, reprocessamento e dados atrasados em lote

## Conceitos

**Backfill** é executar um pipeline sobre um intervalo histórico para produzir saídas que não existem (o pipeline é novo, ou a fonte foi carregada depois). **Reprocessamento** é recalcular saídas que já existem, porque a lógica mudou, houve bug, a fonte corrigiu dados ou chegaram registros atrasados. Os mecanismos são os mesmos: reexecutar a transformação por unidade de tempo (partição) e substituir o resultado.

**Modelo mental: partições imutáveis e tarefas puras.** Uma tarefa pura é determinística e idempotente: mesma partição de entrada, mesma lógica e mesmos parâmetros produzem a mesma partição de saída. Ela não faz `UPDATE`, inserção incremental nem `DELETE` linha a linha; ela **sobrescreve a partição inteira de destino**. Com isso, reexecutar é seguro por construção, e um backfill é apenas "rodar a mesma tarefa para N partições". A linhagem passa a ser um grafo de partições, não de tabelas.

**Duas dimensões de tempo.**

- *Tempo do evento*: quando o fato ocorreu no negócio.
- *Tempo de processamento (ou de chegada)*: quando o pipeline o recebeu.

**Dado atrasado** é o que chega depois que a partição de seu tempo de evento foi calculada e fechada. Duas estratégias de partição determinam como lidar com ele (ver Decisões):

- partição por tempo de processamento: a partição fecha na hora e nunca é reaberta; o atrasado cai na partição do dia em que chegou, e o filtro por tempo do evento fica para a leitura;
- partição por tempo do evento: consultas por data do negócio são eficientes, mas é preciso uma **janela de reabertura** (os últimos N períodos são recalculados a cada execução) ou reprocessamento sob demanda.

**Dado atrasado em modelagem dimensional.** Existem dois casos distintos:

- *fato atrasado*: o evento chega depois do período em que ocorreu; a linha precisa apontar para a versão da dimensão vigente no tempo do evento, não na data de carga;
- *dimensão atrasada (fato adiantado)*: o fato referencia um membro da dimensão que ainda não existe. Tratamentos conhecidos: reter o fato em área de suspensão; apontar para um membro "desconhecido" e corrigir depois; ou criar uma **linha provisória** na dimensão (só chave substituta e chave natural) e completá-la quando os atributos chegarem, o que evita alterar as chaves nos fatos.

**Propagação.** Mudar uma partição "suja" as partições derivadas que dependem dela. Recalcular o passado significa percorrer o grafo de dependências a jusante, na ordem, até as saídas consumidas.

**Versionamento.** Saída de backfill só é reproduzível se a lógica (código, parâmetros, dimensões de referência) for versionada e a entrada, preservada. Sem isso, "recalcular" produz resultado diferente do original por motivos que ninguém consegue explicar.

Este tópico trata de reprocessamento **em lote**. Não cobre:

- preenchimento de coluna em migração de esquema transacional: ver [../banco-de-dados/INDICE.md](../banco-de-dados/INDICE.md);
- reprocessamento de mensagens de fila morta: ver [../mensageria-e-processamento-assincrono/](../mensageria-e-processamento-assincrono/);
- atraso em fluxos contínuos com marca d'água: ver [11-janelas-watermarks-e-dados-atrasados.md](./11-janelas-watermarks-e-dados-atrasados.md).

Pré-requisitos: [05-pipelines-em-lote.md](./05-pipelines-em-lote.md) (idempotência e partição como unidade de trabalho) e [06-orquestracao-de-pipelines.md](./06-orquestracao-de-pipelines.md) (intervalos de dados, concorrência, reexecução).

## Regras

1. **DEVE** projetar cada tarefa de lote como pura e idempotente: entradas imutáveis, saída gravada por sobrescrita da partição inteira. Porque: é isso que torna reexecução e backfill seguros e sem duplicatas.
2. **DEVE** parametrizar a tarefa pelo intervalo de dados da partição (início e fim), nunca pelo relógio atual. Porque: usar "agora" torna impossível recalcular uma data passada com o mesmo resultado.
3. **DEVE** gravar o resultado do reprocessamento em local temporário (partição sombra ou versão nova) e só então publicá-lo por troca atômica (metadado, ponteiro, visão ou renomeação). Porque: consumidores nunca devem ler partição meio escrita ou vazia durante a substituição.
4. **DEVE** preservar a camada bruta imutável e retida por tempo suficiente para o maior backfill previsto. Porque: sem a entrada original não há reprocessamento, e a fonte pode ter expirado ou limitado o acesso (ver [04-camadas-de-refinamento-de-dados.md](./04-camadas-de-refinamento-de-dados.md)).
5. **DEVE** registrar em cada partição de saída: versão da lógica, execução que a gerou, intervalo de entrada e data de geração. Porque: permite auditar, comparar versões e saber o que precisa ser refeito quando a lógica mudar.
6. **DEVE** propagar o recálculo a todos os dependentes a jusante, na ordem topológica, usando a linhagem declarada, e só liberar a troca quando o conjunto estiver consistente. Porque: recalcular só a tabela de origem deixa agregados e métricas divergentes entre si.
7. **DEVE** limitar a concorrência e o volume de um backfill (execuções simultâneas, bytes por janela, cota de recursos) e rodá-lo em pool ou fila separada da carga normal. Porque: um backfill sem limite compete com a carga diária e atrasa quem depende dela.
8. **DEVE** executar o backfill primeiro numa fatia pequena e reconciliar (contagens, somas, amostra de linhas, diferença contra a versão atual) antes de abrir o intervalo inteiro. Porque: o erro de lógica é mais barato de achar em 1 partição do que em 3 anos.
9. **DEVE** definir, para cada fonte, a política de dados atrasados: janela de reabertura (quantos períodos) ou partição por tempo de processamento, e o que acontece com o que chega depois da janela. Porque: sem política explícita, o atrasado é perdido em silêncio ou reabre partições sem controle.
10. **DEVE** tratar dimensão atrasada de forma explícita (linha provisória, membro desconhecido ou suspensão) e revalidar integridade referencial depois. Porque: carga de fato com chave não resolvida descarta linhas ou gera junções que somem dados.
11. **DEVERIA** preferir partições independentes entre si (cada uma depende de partições de origem, não de si mesma ou da anterior). Porque: dependência da própria saída anterior força backfill sequencial e impede paralelismo.
12. **DEVERIA** manter a janela de dependência de cada partição curta (poucas partições de origem). Porque: dependência de centenas de partições faz uma correção pequena virar recálculo enorme.
13. **DEVERIA** manter resultado antigo e novo lado a lado, rotulados por versão, quando a mudança altera números já divulgados, e só aposentar o antigo após validação e aviso. Porque: consumidores precisam comparar e migrar no seu ritmo.
14. **DEVERIA** comunicar aos consumidores, antes e depois: intervalo afetado, motivo, magnitude esperada da mudança, janela de troca e contato. Porque: números históricos que mudam sem aviso destroem a confiança.
15. **DEVERIA** acionar backfill por intervalo declarado e auditável (quem, o quê, por quê, versão), não por edição manual de tabelas. Porque: operação manual não deixa trilha e não é repetível.
16. **EVITAR** corrigir dados históricos com `UPDATE` ou `DELETE` direto na tabela de produção. Porque: não é idempotente, não é reversível e não deixa versão anterior.
17. **EVITAR** que a execução agendada do dia e o backfill escrevam a mesma partição ao mesmo tempo. Porque: a última escrita vence de forma não determinística; serialize por partição.
18. **EVITAR** gerar partições em granularidade muito fina só para facilitar reprocessamento. Porque: o excesso de arquivos pequenos degrada leitura e metadados.
19. **EVITAR** reabrir silenciosamente partições antigas sem sinalizar a quem consome. Porque: relatórios já enviados deixam de bater com a fonte da verdade.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A partição de saída é lida por consumidores durante a troca | Gravar em partição sombra e publicar por troca atômica de ponteiro ou visão | Sobrescrever in loco apenas se a escrita for atômica e a janela sem leitores |
| Dados atrasados são raros e o prazo máximo de atraso é conhecido | Particionar por tempo do evento com janela de reabertura dos últimos N períodos | Particionar por tempo de processamento e filtrar o evento na leitura |
| Dados atrasados podem chegar sem limite de prazo | Particionar por tempo de processamento (partição fecha na hora) e expor visão por tempo do evento | Reabrir por demanda com reprocessamento explícito e comunicado |
| O fato referencia dimensão que ainda não existe e a chave natural é confiável | Criar linha provisória na dimensão e completá-la depois | Se a chave não for confiável: membro "desconhecido" e corrigir fatos depois, ou suspensão |
| A dimensão tem histórico de versões e a linha provisória recebe nova versão | Planejar atualização das chaves dos fatos afetados e registrá-la | Se não há histórico: completar a linha provisória sem tocar nos fatos |
| Fato atrasado precisa da dimensão vigente no tempo do evento | Resolver a versão da dimensão por intervalo de vigência usando a data do evento | Se a dimensão só guarda o estado atual, documentar a limitação |
| O backfill altera números já divulgados | Manter versões lado a lado, validar, comunicar e depois migrar os consumidores | Se a mudança é correção de erro evidente e os consumidores concordam, trocar direto após aviso |
| O recálculo atinge muitas tabelas dependentes | Reprocessar por grafo de linhagem, em ordem, com publicação conjunta | Se são poucas e independentes, publicar por tabela |
| A lógica depende da própria saída anterior (acumulado) | Reescrever como função das partições de origem, ou aceitar backfill sequencial e dimensioná-lo | Paralelizar somente se não houver dependência cruzada |
| O intervalo é grande e o custo, relevante | Fatiar em lotes, limitar concorrência, rodar em horário ocioso e medir progresso | Se for pequeno, rodar de uma vez com o mesmo limite de concorrência |
| A fonte pode não estar mais disponível | Reprocessar a partir da camada bruta retida | Se o bruto não existe, o backfill só é possível com nova extração; registrar o risco |
| A mudança é só de apresentação, sem alterar o dado | Não reprocessar; ajustar na camada de consumo | Reprocessar se o dado materializado mudar |

> Nota (posição minoritária): parte dos praticantes prefere atualizar linhas no destino (upsert por chave) em vez de sobrescrever a partição inteira, por custo de escrita. A posição dominante, adotada aqui, é a sobrescrita por partição, por ser idempotente e simples de raciocinar. Upsert por chave é aceitável quando a chave é estável, a tabela é grande demais para sobrescrever e a operação tem semântica de mesclagem determinística.

> Nota (posição minoritária): particionar só por tempo de processamento é defendido como o modo mais simples de manter partições imutáveis, mas alguns times preferem o tempo do evento e aceitam janela de reabertura, para manter o pruning por data de negócio. Escolha pelo padrão de consulta dominante.

## Checklist

**Ao planejar**

- [ ] Toda tarefa é idempotente e pura, parametrizada por intervalo, sem uso do relógio atual.
- [ ] O destino é sobrescrito por partição inteira; há mecanismo de troca atômica.
- [ ] A camada bruta é imutável e tem retenção maior que o maior backfill esperado.
- [ ] Cada partição de saída guarda versão da lógica, execução e data de geração.
- [ ] A política de dados atrasados está escrita: partição por evento ou processamento, janela de reabertura, destino do que passar do prazo.
- [ ] Há plano para dimensão atrasada (linha provisória, desconhecido ou suspensão) e revalidação.
- [ ] O grafo de dependências a jusante é conhecido (linhagem) e permite recalcular em ordem.
- [ ] Backfill tem pool ou fila próprios, limite de concorrência, de volume e de custo.
- [ ] A comunicação aos consumidores está definida: quem avisa, com quanta antecedência, por qual canal.

**Ao revisar**

- [ ] Reexecutar o mesmo intervalo duas vezes produz exatamente a mesma saída, sem duplicatas.
- [ ] Nenhum `UPDATE` ou `DELETE` manual em tabela de produção para corrigir histórico.
- [ ] A troca não deixa consumidores lendo partição vazia ou parcial.
- [ ] Execução agendada e backfill não escrevem a mesma partição ao mesmo tempo.
- [ ] A reconciliação (contagem, soma, diferença contra a versão anterior) foi feita numa fatia antes do intervalo completo.
- [ ] Todos os dependentes foram recalculados, e agregados batem com o detalhe.
- [ ] A integridade referencial entre fatos e dimensões foi revalidada após o recálculo.
- [ ] Houve aviso aos consumidores, e a versão antiga seguiu disponível pelo prazo combinado.
- [ ] O backfill não atrasou a carga normal (conferir latência das execuções do dia).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tarefa usa a data de hoje para decidir o que processar | Receber o intervalo como parâmetro e derivar tudo dele |
| Reexecução de uma data duplica linhas | Trocar inserção incremental por sobrescrita da partição, ou mesclagem por chave determinística |
| Correção histórica feita com `UPDATE` direto em produção | Reprocessar a partição por pipeline e publicar por troca atômica |
| Consumidores veem a partição vazia ou pela metade durante o reprocessamento | Gravar em sombra e trocar de forma atômica |
| Backfill de 3 anos disparado de uma vez, e a carga diária atrasa | Fatiar, limitar concorrência e usar pool ou fila separados |
| Agregado diverge do detalhe depois do backfill | Propagar o recálculo pelo grafo completo e liberar tudo junto |
| Backfill sequencial lento porque cada partição lê a anterior | Reescrever a lógica a partir das partições de origem, ou reduzir a dependência |
| Registros atrasados somem ou aparecem só em alguns relatórios | Definir janela de reabertura ou partição por tempo de processamento e medir a taxa de atrasados |
| Fatos com chave desconhecida são descartados na junção | Linha provisória ou membro desconhecido, com revalidação posterior |
| Ninguém sabe qual lógica gerou determinada partição | Gravar versão da lógica e da execução em cada partição |
| Fonte expirou e não há como refazer o histórico | Reter a camada bruta; sem ela, backfill é impossível |
| Relatório divulgado muda sem aviso | Versões lado a lado, aviso prévio e prazo de migração |
| Janela de reabertura crescendo sem critério (reprocessa "tudo" toda noite) | Dimensionar pelo atraso real medido e tratar a cauda como exceção explícita |
| Backfill manual, sem registro de quem fez e por quê | Disparo por intervalo declarado, com trilha de auditoria |

## Exemplo agnóstico

Esquema neutro: tabela de fatos de pedidos, particionada pelo dia do evento, com saída agregada por dia e por região.

```text
-- parâmetros da tarefa (nunca o relógio): dia_inicio, dia_fim, versao_logica

tarefa calcular_pedidos_dia(dia, versao):
    -- 1. lê só partições imutáveis de origem
    origem  = ler(bruto.pedidos, particoes_de_chegada = [dia - janela_reabertura .. dia])
    dim     = ler(dim_cliente, vigente_em = pedido.data_evento)   -- versão da dimensão no tempo do evento
    -- 2. calcula de forma pura
    saida   = transformar(origem, dim, versao)
    -- 3. grava em partição sombra, sem tocar na publicada
    gravar(tratado.pedidos_dia, particao = (dia, versao, "sombra"), dados = saida, sobrescrever = true)

-- política de dados atrasados
janela_reabertura = 3 dias           -- recalcula o dia D, D-1, D-2 a cada execução
registro com data_evento < hoje - 3  -> vai para a partição do dia de chegada
                                        e sinaliza "atrasado_alem_da_janela" para reprocessamento explícito

-- dimensão atrasada
se fato.cliente_id nao existe em dim_cliente:
    inserir dim_cliente(chave_substituta = nova, cliente_id = fato.cliente_id, provisorio = true)
    -- completar atributos quando chegarem; chaves dos fatos não mudam

-- backfill de um intervalo após mudança de lógica
procedimento backfill(dia_inicio, dia_fim, versao_nova):
    dias = [dia_inicio .. dia_fim]
    -- 4. valida numa fatia antes de abrir o intervalo
    calcular_pedidos_dia(dias[0], versao_nova)
    reconciliar(contagem, soma_valor, diff_contra_versao_publicada)  -> abortar se fora da tolerância
    -- 5. executa com limite, em pool separado, na ordem do grafo
    para cada tabela em ordem_topologica(dependentes_de(tratado.pedidos_dia)):
        executar_em_lotes(tabela, dias, concorrencia_maxima = 4, pool = "backfill")
    -- 6. publica tudo junto
    trocar_atomicamente(ponteiro_publicado, de = versao_antiga, para = versao_nova, tabelas = todas)
    manter(versao_antiga, por = 30 dias)
    avisar(consumidores, intervalo = [dia_inicio .. dia_fim], motivo, impacto_esperado)
```

Pontos a observar: a tarefa não depende de "agora"; a saída é sempre a partição inteira; a publicação é uma troca de ponteiro; os dependentes são recalculados em ordem e publicados juntos; a versão antiga fica disponível durante a migração.

## Referências

**Livros**

- Joe Reis e Matt Housley, *Fundamentals of Data Engineering*, cap. 7 (Ingestão: dados atrasados, extração por snapshot ou diferencial, idempotência) e cap. 8 (Consultas, modelagem e transformação) — (não aberto: citado por conhecimento consolidado; o texto completo não estava acessível por fonte legítima) — embasa: distinção entre tempo do evento e de ingestão, tratamento de dados atrasados e reexecução de ingestão e transformação; as regras de idempotência e sobrescrita por partição estão confirmadas nas fontes abertas abaixo.
- Bas Harenslak e Julian de Ruiter, *Data Pipelines with Apache Airflow*, cap. 3, seção "Using backfilling to fill in past gaps" — (não aberto: citado por conhecimento consolidado; confirmado pelos guias abertos abaixo) — embasa: backfill por intervalo de dados, execução de trabalho no passado e idempotência.
- Ralph Kimball e Joe Caserta, *The Data Warehouse ETL Toolkit*, capítulos sobre carga de fatos e dimensões (fatos atrasados e dimensões atrasadas) — (não aberto: citado por conhecimento consolidado; confirmado pela dica de projeto aberta abaixo) — embasa: linha provisória, membro desconhecido e correção de fatos.

**Artigos/papers**

- Kimball Group, *Design Tip #78: Late Arriving Dimension Rows* — https://decisionworks.com/2006/04/design-tip-78-late-arriving-dimension-rows/ — embasa: três tratamentos (suspensão, membro desconhecido, linha provisória) e o efeito de versões tipo 2 nas chaves dos fatos.

**Blogs**

- Maxime Beauchemin, *Functional Data Engineering: a modern paradigm for batch data processing* — o original não foi aberto (acesso negado); lido por meio de notas detalhadas de terceiros: https://de-learning-logs.gitbook.io/my-de-learning-logs/programming-paradigms/object-oriented-vs-functional-programming/functional-data-engineering — embasa: partições imutáveis, tarefas puras com sobrescrita, lineage de partições, tempo do evento versus tempo de processamento, backfill sequencial por auto-dependência. Obs.: esta é uma fonte secundária; as afirmações sobre o autor derivam dela.

**Sites/guias de referência**

- Documentação do Apache Airflow, *DAG Runs* (data interval, catchup, backfill, limpeza e reexecução de tarefas) — https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dag-run.html — embasa: intervalo de dados por execução, catchup apenas quando o trabalho é divisível por período, backfill por intervalo com limite de execuções simultâneas e ordem reversa opcional, reexecução por limpeza do estado.
- Astronomer, *DAG writing best practices in Apache Airflow* — https://astronomer.io/docs/airflow/2.x/dag-best-practices — embasa: idempotência como "mesma execução, mesmas entradas, mesmo efeito", evitar data atual dentro da lógica, armazenamento intermediário para reexecutar a carga sem reextrair, reexecutar só o que falhou.
