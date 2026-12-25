---
assunto: engenharia-de-dados-e-analitica
topico: pipelines-em-lote
resumo: "Como desenhar jobs de lote reexecutáveis, determinísticos e com publicação atômica: tempo lógico, partições, estratégia de escrita, carga incremental, falha parcial, paralelismo e distorção de chaves."
quando_ler: "ao desenhar ou revisar um job que processa um intervalo de dados periodicamente (ETL, carga incremental, agregação diária) e precisa poder ser reexecutado sem duplicar nem perder dados"
relacionados: [engenharia-de-dados-e-analitica/03-etl-versus-elt-e-transformacao, engenharia-de-dados-e-analitica/04-camadas-de-refinamento-de-dados, engenharia-de-dados-e-analitica/06-orquestracao-de-pipelines, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, engenharia-de-dados-e-analitica/09-formatos-de-arquivo-e-de-tabela, engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream]
---
# Pipelines de dados em lote

## Conceitos

**Pipeline em lote.** Job (ou grafo de jobs) que lê um conjunto finito e delimitado de entrada, transforma e grava um conjunto finito de saída, sem resposta interativa. Otimiza vazão, não latência. É a forma básica de ETL: extrair de uma origem, transformar, carregar em um destino analítico. Para a escolha entre transformar antes ou depois da carga, ver [ETL versus ELT](./03-etl-versus-elt-e-transformacao.md). Para a posição do job nas camadas bruto, tratado e curado, ver [camadas de refinamento](./04-camadas-de-refinamento-de-dados.md).

**Modelo mental: tarefa como função pura.** Uma tarefa de lote deve se comportar como função: `saída(partição P) = f(entradas imutáveis de P, código versionado)`. Mesma entrada e mesmo código produzem a mesma saída, sem efeitos colaterais externos. Dessa propriedade decorrem reexecução segura, backfill, comparação entre execuções e depuração. É a ideia central do paradigma de "engenharia de dados funcional".

**Tempo lógico (intervalo de dados) versus instante de execução.**

- *Intervalo de dados*: janela `[início, fim)` dos dados que a execução deve processar. Exemplo: o dia 2026-03-14.
- *Data lógica*: identificador da execução, normalmente o início do intervalo. Não é o relógio.
- *Instante de execução*: quando o job de fato roda. Num agendamento por intervalo, a execução do dia D roda após o fim de D, então o instante de execução é posterior à data lógica.
- O código recebe o intervalo como parâmetro e nunca consulta o relógio para decidir o que processar.

**Particionamento por tempo.** A saída é organizada em partições (diretório, segmento de tabela) por intervalo. Cada execução é dona de exatamente uma partição de saída. Partição é a unidade de escrita, de reexecução e de publicação. (Particionamento físico de tabelas no banco transacional é outro assunto: ver [particionamento no banco](../banco-de-dados/16-particionamento.md).)

**Dois eixos de tempo.** *Tempo do evento* (quando o fato ocorreu) e *tempo de processamento ou de chegada* (quando o dado entrou no sistema). Particionar por tempo de chegada fecha a partição assim que o intervalo termina e a torna imutável, ao custo de perder poda por tempo do evento; particionar por tempo do evento favorece consulta, mas aceita dados atrasados reabrindo partições antigas. Tratamento de atrasados e reprocessamento: [backfill e reprocessamento](./07-backfill-e-reprocessamento.md).

**Estratégias de escrita no destino.**

- *Sobrescrita de partição*: substitui toda a partição pelo resultado recomputado. Idempotente por construção.
- *Anexação (append)*: adiciona linhas. Barata, mas reexecutar duplica, a menos que a entrada seja estritamente nova e a execução nunca repita.
- *Mesclagem (merge/upsert) por chave*: para cada chave, atualiza se existe, insere se não. Idempotente em reexecução sequencial, se a chave for única e a lógica determinística. Sob concorrência, exige um só escritor por destino, ou por faixa de chaves, ou conflito detectado na confirmação: duas mesclagens simultâneas podem inserir a mesma chave nova. Custo proporcional ao tamanho do destino lido para casar chaves.
- *Apagar e inserir por chave ou por intervalo*: equivale a uma mesclagem em duas etapas; só é seguro se as duas etapas forem atômicas (senão há janela com linhas ausentes).

**Publicação atômica (escrever, validar, publicar).** O consumidor nunca lê resultado parcial nem não validado. O job escreve em local invisível aos consumidores (área de preparo, partição temporária, ramo de tabela), valida e então publica com uma única operação de troca (renomear, trocar ponteiro de metadados, mesclar ramo, trocar versão de uma visão). Esse padrão é conhecido como *write-audit-publish* e é análogo a implantação azul-verde para dados. A operação de publicação deve ser atômica: ou o consumidor vê a versão antiga completa, ou a nova completa.

**Carga incremental.** Processar só o que mudou desde a última carga, em vez de recomputar tudo. Duas formas: (a) incremento por partição de tempo (recomputar só a partição do intervalo); (b) incremento por marca-d'água de linha (processar linhas com `atualizado_em > último valor processado`), geralmente combinado com mesclagem por chave. A forma (a) é determinística e reexecutável; a forma (b) depende de estado guardado (a marca) e é frágil a dados atrasados, relógios divergentes e reexecuções.

**Execução distribuída: o que afeta o desenho.** Jobs grandes rodam em muitos nós. Dados são divididos em partições de processamento; operações que juntam ou agrupam por chave exigem *embaralhamento (shuffle)*: reparticionar os dados pela chave pela rede, com ordenação e gravação intermediária. O embaralhamento é o custo dominante. Consequências para o desenho: (1) o tempo do job é ditado pela partição de processamento mais lenta; (2) chaves com volume desproporcional (chaves quentes) criam *distorção (skew)* e retardatárias (stragglers); (3) a tolerância a falha vem de reexecutar tarefas determinísticas, não de recuperar estado.

**Tolerância a falha por reexecução.** Tarefas determinísticas e com entradas imutáveis podem ser reexecutadas quando um nó falha ou fica lento. A tarefa grava a saída em arquivo temporário e a promove ao nome final por operação atômica de renomear; se a mesma tarefa rodar duas vezes, a promoção é idempotente e a saída final é a de uma única execução. Se a função for não determinística, execuções diferentes podem produzir saídas diferentes e a equivalência com a execução sequencial se perde.

**Fora de escopo aqui.** O conceito geral de idempotência: [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Jobs em background da aplicação: [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/). Integração em lote com sistemas externos: [integração e legado](../integracao-e-legado/). Exportação e importação pelo usuário: [componentes comuns de produto](../componentes-comuns-de-produto/). Agendamento, dependências e novas tentativas entre jobs: [orquestração](./06-orquestracao-de-pipelines.md).

## Regras

1. **DEVE** parametrizar cada execução por um intervalo de dados explícito (início e fim), recebido de fora, e usar só ele para selecionar entrada e destino de saída. Porque: o resultado passa a depender só do intervalo e do código, não de quando a execução ocorre.
2. **DEVE** proibir o relógio do sistema (`agora()`, `hoje()`) em qualquer lógica que defina o que ler, o que escrever ou o valor de um campo de negócio. Porque: cada reexecução produziria saída diferente e quebraria o determinismo.
3. **DEVE** ler a entrada por partição ou intervalo fechado e imutável, nunca "o mais recente disponível". Porque: a entrada pode mudar entre execuções e a mesma partição de saída deixaria de ser reproduzível.
4. **DEVE** fazer cada execução escrever somente na sua partição de saída (ou em um conjunto de chaves disjunto das demais execuções). Porque: execuções paralelas e backfills não podem competir pelos mesmos dados.
5. **DEVE** tornar a escrita idempotente: sobrescrita de partição, ou mesclagem por chave única, ou substituição atômica. Porque: reexecução após falha, nova tentativa automática e backfill são operações normais, não exceções.
6. **DEVE** escrever primeiro em local não visível aos consumidores e publicar por uma única operação atômica. Porque: leitores não podem ver partição parcialmente escrita nem dados reprovados na validação.
7. **DEVE** validar a saída antes de publicar (contagem de linhas, nulos em campos obrigatórios, unicidade de chave, faixa de valores, comparação com o histórico). Porque: publicar e depois retratar é mais caro que bloquear; ver [qualidade de dados](./16-qualidade-de-dados.md).
8. **DEVE** garantir que o job vazio (sem dados no intervalo) produza partição vazia publicada, ou um marcador explícito, e não ausência de partição. Porque: consumidores precisam distinguir "sem dados" de "job não rodou".
9. **DEVE** escolher a chave de mesclagem de modo que ela seja única na entrada e no destino, e sem nulos. Porque: chave duplicada gera falha ou duplicidade silenciosa; chave nula nunca casa.
10. **DEVE** tornar determinística a escolha entre registros concorrentes da mesma chave (desempate por critério explícito: versão, tempo do evento, ordem de origem). Porque: ordem de chegada não determinística gera saídas diferentes a cada execução.
11. **DEVE** limpar ou isolar o estado intermediário de cada tentativa (diretório temporário por tentativa) e nunca depender de arquivo local de uma tentativa anterior. Porque: tentativas podem rodar em máquinas diferentes e tentativas concorrentes não podem se corromper.
12. **DEVERIA** preferir sobrescrita de partição a anexação sempre que o destino for particionado por tempo e a partição puder ser recomputada por inteiro. Porque: elimina a classe inteira de duplicidade por reexecução, sem exigir chave única.
13. **DEVERIA** preferir dependências "rasas" entre partições: cada partição de saída depende de poucas partições de entrada, e não da partição anterior da própria saída. Porque: dependência de si mesma ou do passado força execução sequencial e inviabiliza backfill paralelo.
14. **DEVERIA** manter uma área de entrada persistente e imutável (dados brutos append-only, salvo eliminação obrigatória: [camadas](./04-camadas-de-refinamento-de-dados.md), regra 2) e derivar todo o resto dela. Porque: toda saída pode ser reconstruída aplicando as tarefas puras de novo; ver [camadas de refinamento](./04-camadas-de-refinamento-de-dados.md).
15. **DEVERIA** versionar o código da transformação e registrar, junto à partição publicada, a versão do código, o intervalo e a quantidade de linhas. Porque: permite explicar e comparar saídas entre execuções.
16. **DEVERIA** usar carga incremental por marca-d'água de linha somente com janela de releitura (reprocessar os últimos N intervalos) e mesclagem por chave. Porque: sem a janela, dados que chegam atrasados com tempo antigo são perdidos.
17. **DEVERIA** evitar intervalos muito curtos (minutos) em armazenamento de objetos, ou compactar partições pequenas depois. Porque: milhares de arquivos pequenos degradam leitura e metadados.
18. **DEVERIA** dimensionar o número de partições de processamento para que cada tarefa trate um volume moderado e de tamanho parecido, e deixar o motor ajustar partições pequenas e grandes em tempo de execução quando disponível. Porque: tarefas minúsculas desperdiçam sobrecarga e tarefas enormes viram retardatárias.
19. **DEVERIA** tratar chaves quentes explicitamente antes de uma junção ou agregação grande (identificar, dividir com sal, ou tratar à parte). Porque: uma chave dominante prende o job inteiro em uma única tarefa.
20. **DEVERIA** usar junção por difusão (broadcast) quando um dos lados cabe em memória de cada nó, e junção por ordenação e embaralhamento quando nenhum lado cabe. Porque: a difusão elimina o embaralhamento do lado grande.
21. **EVITAR** `UPDATE`, `DELETE` e anexação in-place sobre partições já publicadas como forma de corrigir dados. Porque: tornam a saída dependente do histórico de execuções e não da função.
22. **EVITAR** que a publicação seja uma sequência de passos não atômicos (apagar partição antiga, depois copiar a nova). Porque: uma falha entre os passos deixa o consumidor sem dados ou com dados parciais.
23. **EVITAR** efeitos colaterais não idempotentes dentro de tarefas de dados (enviar notificação, chamar API que cobra, escrever em sistema externo sem chave de idempotência). Porque: novas tentativas os repetem.
24. **EVITAR** guardar estado de progresso só na memória do job ou em arquivo local. Porque: ao reiniciar em outra máquina o estado se perde e a carga repete ou pula dados.
25. **EVITAR** juntar dados de duas fontes com "último valor conhecido" lido no momento da execução (dimensão sem versão). Porque: reexecutar mais tarde produz outro resultado; use a versão da dimensão vigente no intervalo processado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Destino particionado por tempo e a partição é recomputável por inteiro a partir da entrada | Sobrescrever a partição (publicação atômica da partição) | Mesclar por chave |
| Registros do intervalo podem ser atualizados depois e o destino não é particionado pela data de alteração | Mesclar por chave única, com desempate determinístico | Sobrescrever as partições afetadas |
| Entrada é log imutável de eventos, cada evento entra uma única vez e há chave natural do evento | Anexar com deduplicação por chave do evento, ou mesclar | Sobrescrever partição |
| Entrada é log imutável, execução é estritamente uma vez por intervalo e a partição é nova | Anexar é aceitável, desde que a publicação por partição seja atômica e a partição seja limpa antes de reexecutar | Sobrescrever partição |
| Mesclagem é lenta porque lê o destino inteiro | Restringir o casamento às partições ou ao intervalo recente do destino | Particionar o destino pela mesma data usada na janela |
| Formato de destino suporta troca atômica de versão (ponteiro de metadados) | Publicar trocando o ponteiro; manter versão anterior para reversão | Escrever em diretório de versão novo e trocar a visão ou o alias lido pelos consumidores |
| Armazenamento só suporta renomear arquivo, não diretório | Escrever em local temporário e publicar com um arquivo marcador de sucesso ou manifesto; consumidores só leem partições com marcador | Usar tabela de manifesto que lista as partições visíveis |
| Dados chegam atrasados com tempo de evento antigo | Particionar por tempo de chegada e reprocessar partições de evento afetadas, ou usar janela de releitura | Aceitar corte: descartar ou enviar a quarentena após o limite de atraso |
| Job só precisa dos registros novos e não há atualização retroativa | Incremento por partição de tempo de chegada | Incremento por marca-d'água com janela de releitura |
| Um lado da junção cabe na memória de cada nó | Junção por difusão | Junção por ordenação e embaralhamento |
| Ambas as entradas já estão particionadas e ordenadas pela chave de junção | Junção local por partição, sem embaralhar | Embaralhar uma ou as duas entradas |
| Poucas chaves concentram grande parte das linhas em junção ou agregação | Identificar chaves quentes e salgar (repartir a chave com sufixo) ou tratá-las em caminho separado | Aumentar o número de partições de processamento e usar o balanceamento adaptativo do motor |
| Agregação com função associativa (soma, contagem, máximo) | Agregar parcialmente antes de embaralhar (pré-agregação local) | Embaralhar linhas brutas |
| Job precisa ler o estado de ontem para produzir hoje | Reformular como função de partições de entrada (soma acumulada recomputada de uma janela) | Aceitar dependência sequencial e documentar que o backfill é serial |
| Falha no meio do job | Descartar a saída temporária e reexecutar a partição inteira | Se a unidade for cara, dividir em subpartições independentes, cada uma publicada separadamente |
| Auditoria reprova a saída | Manter a versão anterior publicada, reter a tentativa para diagnóstico e alertar | Publicar com marcação de qualidade somente se o contrato com os consumidores permitir |

> Nota (posição minoritária): parte da prática prefere mesclagem por chave como padrão por ser mais flexível a dados atrasados e a tabelas não particionadas por tempo. A posição dominante em desenho de lote é sobrescrever partições quando possível, porque dispensa chave única e evita ler o destino. A mesclagem continua adequada para entidades mutáveis (cadastros, estado atual) sem partição natural por tempo.

> Nota (posição minoritária): a validação antes da publicação (escrever, validar, publicar) adiciona latência e custo de cálculo. Quando o consumidor tolera dado provisório, há quem publique primeiro e valide depois, marcando a partição com estado de qualidade. Para dados consumidos por relatórios financeiros, regulatórios ou por outros pipelines sem tratamento de qualidade, a posição dominante é bloquear antes de publicar.

## Checklist

**Ao planejar**

- [ ] O intervalo de dados de cada execução está definido (granularidade, fuso, limite aberto ou fechado) e é parâmetro explícito do job.
- [ ] Está decidido se a partição de saída usa tempo do evento ou tempo de chegada, e como dados atrasados serão tratados.
- [ ] A estratégia de escrita (sobrescrita, mesclagem, anexação) está escolhida e justificada para cada destino.
- [ ] Para mesclagem, a chave única, o desempate determinístico e o tratamento de nulos estão definidos.
- [ ] O mecanismo de publicação atômica disponível no armazenamento está identificado, com a área de preparo.
- [ ] As verificações de auditoria (contagens, unicidade, nulos, faixas, variação em relação ao histórico) e a ação em caso de reprovação estão especificadas.
- [ ] A entrada é imutável e identificável por partição; as dependências entre partições estão rasas e declaradas.
- [ ] Efeitos externos do job têm chave de idempotência ou foram removidos.
- [ ] Volume por partição, número de chaves e presença de chaves quentes estão estimados; a estratégia de junção está escolhida.
- [ ] O comportamento com intervalo vazio e com entrada atrasada está definido.
- [ ] O custo de reprocessar um intervalo e uma faixa de intervalos está estimado (ver [backfill](./07-backfill-e-reprocessamento.md)).

**Ao revisar**

- [ ] Nenhum uso de relógio do sistema determina entrada, saída ou valores de negócio.
- [ ] Executar duas vezes o mesmo intervalo produz saída idêntica (testado com a mesma entrada).
- [ ] Interromper o job no meio e reexecutar não deixa duplicidade, ausência nem partição parcial visível.
- [ ] Consumidores só leem após a publicação e nunca durante a escrita.
- [ ] A publicação é uma única operação atômica, ou há manifesto/marcador que a simula.
- [ ] Tentativas concorrentes do mesmo intervalo não escrevem no mesmo local temporário.
- [ ] A saída de cada execução registra intervalo, versão do código e contagem de linhas.
- [ ] O job não lê a própria saída anterior sem justificativa documentada.
- [ ] Distribuição de tamanho das tarefas verificada: nenhuma tarefa domina o tempo total.
- [ ] Junções grandes usam a estratégia correta e as chaves quentes foram tratadas.
- [ ] O estado de progresso (marca-d'água) é gravado no mesmo passo atômico que a publicação, ou é derivado da própria saída.
- [ ] Alertas existem para auditoria reprovada, partição ausente e atraso de publicação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Código lê `agora()` ou `hoje()` para escolher o dia a processar | Receber o intervalo de dados como parâmetro da execução |
| Reexecutar o job dobra o número de linhas da partição | Trocar anexação por sobrescrita de partição ou mesclagem por chave única |
| Job "carrega tudo desde a última marca" sem janela de releitura e perde registros atrasados | Releitura dos últimos N intervalos com mesclagem por chave |
| Marca-d'água salva depois da carga em passo separado; falha entre os dois repete ou pula dados | Gravar a marca na mesma transação/publicação, ou derivá-la do máximo da saída publicada |
| Etapa de publicação apaga a partição antiga e depois copia a nova | Escrever em local novo e trocar por operação atômica |
| Consumidor vê contagens que mudam durante a manhã porque o job escreve direto na tabela final | Escrever em área de preparo e publicar uma vez |
| Partição de hoje depende da de ontem e a de ontem da de anteontem, sem fim | Recomputar a partir de entradas imutáveis em janela limitada; reduzir profundidade de dependência |
| Job usa a dimensão "atual" ao reprocessar dados antigos e muda os números históricos | Usar a versão da dimensão vigente no intervalo, ou guardar o valor no fato |
| Mesclagem falha ou duplica porque a chave não é única na entrada | Deduplicar a entrada com desempate determinístico antes de mesclar |
| Uma tarefa leva 10 vezes mais que as outras e o job inteiro espera por ela | Detectar chave quente; salgar a chave, tratar à parte ou usar junção por difusão |
| Milhares de arquivos de poucos KB por partição | Compactar partições, aumentar o intervalo ou reduzir partições de escrita |
| Falha parcial exige limpeza manual para reexecutar | Reexecução limpa a própria saída temporária e sobrescreve; sem etapa manual |
| Job valida e publica na mesma operação, sem como reverter | Separar escrever, validar, publicar; manter versão anterior |
| Teste de idempotência inexistente: ninguém executou o mesmo intervalo duas vezes | Incluir teste automatizado que executa duas vezes e compara saídas (ver [testes de pipelines](./18-testes-de-pipelines-de-dados.md)) |
| Job com lógica não determinística (ordem de linhas, números aleatórios sem semente, `LIMIT` sem ordenação) | Ordenar explicitamente, fixar sementes, definir desempate |
| Execuções concorrentes do mesmo intervalo gravam no mesmo diretório temporário | Diretório temporário único por tentativa |

## Exemplo agnóstico

Agregação diária de pedidos, sobrescrevendo a partição do dia e publicando de forma atômica. A entrada é particionada pelo dia de chegada; a saída, pelo dia do pedido. A cada dia de chegada X completo, o orquestrador chama o job uma vez para cada dia de pedido de X − k a X (k = atraso tolerado), com `corte_chegada = X`.

```
# Parâmetros vêm do orquestrador; nada vem do relógio.
job agregar_pedidos_diarios(dia_pedido, corte_chegada, versao_codigo):

    particao = formatar_data(dia_pedido)                     # ex.: "2026-03-14"
    tentativa = novo_id_unico()
    local_preparo = "preparo/pedidos_diarios/" + particao + "/" + tentativa

    # 1) ESCREVER: leitura de entrada imutável e fechada; saída em local invisível
    #    o pedido do dia D pode chegar em D, D+1, ...: lê todas as chegadas de D até o corte
    entrada = ler_particoes("bruto/pedidos", chegada_de = dia_pedido, chegada_ate = corte_chegada)
    deduplicado = deduplicar(entrada, chave = id_pedido,
                             desempate = ordenar_por(versao_registro DESC, id_origem ASC))
                  |> filtrar(data_pedido == dia_pedido)      # só depois de escolher a versão
    saida = agrupar(deduplicado, por = [data_pedido, id_loja],
                    agregar = [soma(valor) AS total, contar() AS qtd])
    gravar(saida, destino = local_preparo)

    # 2) VALIDAR: auditoria sobre o preparo
    resultado = auditar(local_preparo, regras = [
        chave_unica([data_pedido, id_loja]),
        sem_nulos([id_loja, total]),
        faixa(total, minimo = 0),
        variacao_contagem_vs_media_7d(limite = 0.5),
        contagem_igual(soma(qtd), contar(versão mais recente de cada id_pedido da entrada, com data_pedido == dia_pedido))
            # recalculada à parte, direto da entrada, e não a partir de `deduplicado`
    ])
    se resultado.reprovado:
        reter(local_preparo)            # para diagnóstico, nunca visível ao consumidor
        falhar("auditoria reprovada: " + resultado.motivos)

    # 3) PUBLICAR: uma única operação atômica troca a versão visível da partição
    publicar_atomicamente(
        particao_publica = "curado/pedidos_diarios/dt=" + particao,
        origem = local_preparo,
        metadados = { dia: dia_pedido, corte: corte_chegada,
                      codigo: versao_codigo, linhas: contar(saida) },
        somente_se = corte_chegada >= corte publicado        # reexecução antiga não apaga chegada nova
    )
    # Reexecutar o mesmo dia com o mesmo corte repete 1-3 e termina com o mesmo conteúdo.
    # Falha antes do passo 3: o consumidor continua vendo a versão anterior.
    # Dia sem pedidos: saida vazia é validada e publicada como partição vazia.
```

Variante com mesclagem por chave (destino sem partição por tempo):

```
    # no passo 3, em vez de trocar partição:
    em transação única:
        mesclar(destino = "curado/clientes_estado_atual",
                origem = local_preparo,
                chave = id_cliente,
                quando_casa  = atualizar_se(origem.versao > destino.versao),
                quando_novo  = inserir)
        registrar_publicacao(particao, versao_codigo)
```

Junção grande com chave quente:

```
    chaves_quentes = chaves_com_mais_de(limite_linhas, tabela_fatos, chave = id_cliente)
    quentes  = juntar_por_difusao(fatos onde id_cliente em chaves_quentes, dimensao_filtrada)
    normais  = juntar_por_embaralhamento(fatos onde id_cliente fora de chaves_quentes, dimensao)
    resultado = unir(quentes, normais)
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 10 (Batch Processing): saídas imutáveis, reexecução segura, junções no lado do reduce e no lado do map, chaves quentes — (não aberto: citado por conhecimento consolidado; páginas da editora e do Google Books bloqueadas ao acesso automático). Conferido contra o resumo por capítulo de terceiros — https://stevesuave.github.io/ddia-wiki-quartz/joins — embasa: junção por ordenação e embaralhamento, junção por difusão, junção com partições idênticas, chaves quentes e retardatárias, mitigação por amostragem e replicação de chaves quentes.

**Artigos/papers**

- Jeffrey Dean, Sanjay Ghemawat, *MapReduce: Simplified Data Processing on Large Clusters* (OSDI 2004) — https://static.googleusercontent.com/media/research.google.com/en//archive/mapreduce-osdi04.pdf — embasa: tolerância a falha por reexecução de tarefas determinísticas, escrita em arquivo temporário e promoção por renomeação atômica, semântica equivalente à execução sequencial só com funções determinísticas, tarefas de reserva contra retardatárias, função combinadora (pré-agregação), ausência de commit atômico entre múltiplos arquivos de saída.

**Blogs**

- Maxime Beauchemin, *Functional Data Engineering: a modern paradigm for batch data processing* — https://maximebeauchemin.medium.com/functional-data-engineering-a-modern-paradigm-for-batch-data-processing-2327ec32c42a — (não aberto: acesso negado, HTTP 403). O conteúdo foi lido pelas notas de estudo https://de-learning-logs.gitbook.io/my-de-learning-logs/programming-paradigms/object-oriented-vs-functional-programming/functional-data-engineering (fonte secundária, aberta) — embasa: tarefas puras, sobrescrita de partição em vez de UPDATE/APPEND/DELETE, área de preparo imutável, particionamento por tempo de processamento versus tempo do evento, dependência rasa entre partições para backfill.
- lakeFS, *Data Engineering Patterns: Write-Audit-Publish* — https://lakefs.io/blog/data-engineering-patterns-write-audit-publish/ — embasa: fases escrever, auditar, publicar; analogia com implantação azul-verde; reversibilidade; custo de implementação dependente da plataforma.

**Sites/guias de referência**

- Documentação do Apache Airflow, *Best Practices* — https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html — embasa: tarefas devem produzir o mesmo resultado a cada reexecução, evitar INSERT simples em reexecução, nunca produzir resultado incompleto, ler e gravar por partição do intervalo de dados, evitar data-hora atual em cálculo crítico, não depender de arquivos locais entre tarefas.
- Documentação do Apache Airflow, *Timetables* — https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/timetable.html — embasa: diferença entre intervalo de dados, data lógica (início do intervalo) e instante de execução.
- Documentação do Apache Spark, *Performance Tuning* (SQL) — https://spark.apache.org/docs/latest/sql-performance-tuning.html — embasa: tratamento adaptativo de junções com distorção, coalescência de partições após embaralhamento, junção por difusão por limiar de tamanho, dicas de estratégia de junção.
- Documentação do dbt, *Incremental models* — https://docs.getdbt.com/docs/build/incremental-models — embasa: sem chave única o comportamento é de anexação, com chave única atualiza e insere, chave sem nulos, filtro incremental, filtro dos últimos dias para limitar a leitura. A janela de releitura para dado atrasado não está na página; vem de conhecimento consolidado. As estratégias append, merge, delete+insert e insert_overwrite e seus custos vêm de conhecimento consolidado sobre a página de estratégias, que não foi aberta.
