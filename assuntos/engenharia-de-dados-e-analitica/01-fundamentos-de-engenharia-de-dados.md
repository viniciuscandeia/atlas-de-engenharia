---
assunto: engenharia-de-dados-e-analitica
topico: fundamentos-de-engenharia-de-dados
resumo: "Mapa mental da engenharia de dados: plano analítico versus operacional, ciclo de vida do dado, dados limitados e ilimitados, propriedades de um pipeline e papéis de produtor, plataforma e consumidor."
quando_ler: "ao decidir se um sistema precisa de camada analítica, ao desenhar o primeiro pipeline de dados ou antes de ler qualquer outro tópico deste assunto"
relacionados: [engenharia-de-dados-e-analitica/02-ingestao-de-dados, engenharia-de-dados-e-analitica/03-etl-versus-elt-e-transformacao, engenharia-de-dados-e-analitica/04-camadas-de-refinamento-de-dados, engenharia-de-dados-e-analitica/05-pipelines-em-lote, engenharia-de-dados-e-analitica/06-orquestracao-de-pipelines, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, engenharia-de-dados-e-analitica/08-data-warehouse-lake-e-lakehouse, engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams, engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream, engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, engenharia-de-dados-e-analitica/23-antipadroes-e-criterios-de-escolha-em-dados, banco-de-dados/21-oltp-olap-e-armazenamento-colunar, banco-de-dados/22-modelagem-dimensional]
---
# Fundamentos de engenharia de dados e analítica

Este tópico é a porta de entrada do assunto. Ele dá o vocabulário e o mapa; o detalhe de cada técnica fica nos tópicos irmãos, linkados ao longo do texto.

## Conceitos

**Dois planos de dados.** O *plano operacional* guarda o estado corrente do negócio, atrás das aplicações que o executam: poucas linhas por operação, escrita frequente, baixa latência, consistência transacional. O *plano analítico* guarda uma visão histórica e agregada dos fatos do negócio, para relatórios, métricas, experimentos e treinamento de modelos: leituras que varrem muitas linhas, poucas escritas em grandes cargas, tolerância a latência de segundos a horas. As duas cargas disputam recursos e pedem layouts físicos diferentes (ver [OLTP, OLAP e armazenamento colunar](../banco-de-dados/21-oltp-olap-e-armazenamento-colunar.md) e [modelagem dimensional](../banco-de-dados/22-modelagem-dimensional.md)). Separá-las protege a aplicação de consultas pesadas e permite combinar dados de várias fontes, mas tem custo: cópias de dados, atraso entre o fato e a análise, um pipeline para operar e risco de divergência entre os dois planos.

**Engenharia de dados.** É a disciplina que constrói e opera o caminho do dado do plano operacional (e de fontes externas) até um estado confiável para consumo analítico. É mais próxima de engenharia de software do que de ciência de dados: entrega infraestrutura, frameworks, serviços e código versionado, não análises.

**Ciclo de vida do dado analítico.** Cinco etapas sob responsabilidade da engenharia de dados:

| Etapa | Pergunta que responde |
|---|---|
| Geração | Que sistema de origem produz o dado e que garantias dá (esquema, frequência, mudança)? |
| Ingestão | Como o dado sai da origem e chega ao plano analítico (por lote, por eventos, por captura de mudanças)? |
| Armazenamento | Onde e em que formato o dado fica, e por quanto tempo? |
| Transformação | Como o dado bruto vira dado útil (limpeza, integração, agregação, modelagem)? |
| Serviço | Como o dado chega a quem consome (relatório, consulta, modelo, devolução à aplicação)? |

O armazenamento atravessa as demais etapas: há armazenamento intermediário em cada passo.

**Correntes transversais.** Seis preocupações que não cabem em uma etapa e atravessam todas: segurança; gestão de dados (governança, linhagem, privacidade, ciclo de vida); DataOps (automação, observabilidade e qualidade aplicadas ao dado); arquitetura de dados; orquestração; engenharia de software. Custo é frequentemente tratado como sétima corrente, o que é uma posição em debate.

**Dados limitados e ilimitados.** Dado *limitado* é um conjunto finito, com início e fim conhecidos. Dado *ilimitado* é uma sequência sem fim previsível: nunca se sabe se todos os eventos já chegaram. Quase todo dado de negócio nasce ilimitado (eventos contínuos); vira limitado quando alguém decide cortá-lo (por dia, por arquivo). Lote e fluxo diferem menos pela natureza do dado que pelo corte e pelo ponto de latência escolhidos.

**Lote versus fluxo como contínuo.** Um lote é o caso particular de um fluxo cujo conjunto é finito. O modelo geral separa quatro perguntas independentes: *o quê* é calculado, *onde no tempo do evento* (janelas), *quando* o resultado é emitido (gatilhos e marcas de progresso) e *como* resultados sucessivos do mesmo intervalo se relacionam (descartar, acumular, acumular e retratar). Nesse modelo a escolha entre lote, micro-lote e fluxo é decisão de latência e custo, não de semântica. Detalhes em [fundamentos de streams](./10-fundamentos-de-processamento-de-streams.md), [janelas e dados atrasados](./11-janelas-watermarks-e-dados-atrasados.md) e [unificação de lote e stream](./14-unificacao-de-lote-e-stream.md).

**Tempo do evento e tempo de processamento.** O primeiro é quando o fato ocorreu; o segundo, quando o sistema o viu. A defasagem entre os dois é variável. Qualquer resultado por intervalo de tempo precisa escolher qual dos dois usa.

**Pipeline de dados.** Cadeia de tarefas que move e transforma dados entre etapas do ciclo de vida, com dependências explícitas entre tarefas. ETL (extrair, transformar, carregar) é a forma clássica de pipeline para alimentar o armazenamento analítico; sua variação e o desenho das transformações estão em [ETL versus ELT](./03-etl-versus-elt-e-transformacao.md) e a ingestão em [ingestão de dados](./02-ingestao-de-dados.md).

**Propriedades de um pipeline de produção.**

- *Reprodutível*: mesma entrada e mesma versão da lógica produzem a mesma saída. Exige entrada imutável (ou versionada), lógica versionada e tarefas sem dependência do relógio ou de estado oculto.
- *Idempotente*: executar a mesma tarefa duas vezes deixa o mesmo estado que executá-la uma vez. Na prática, a tarefa substitui por inteiro a partição de saída do seu intervalo, em vez de acrescentar ou alterar linhas.
- *Recomputável*: dá para refazer um intervalo quando o dado de origem é corrigido ou a regra muda (ver [backfill e reprocessamento](./07-backfill-e-reprocessamento.md)).
- *Observável*: o pipeline informa frescor, volume, falhas e qualidade sem alguém olhar manualmente (ver [observabilidade de dados](./17-observabilidade-de-dados.md)).
- *Evolutivo*: tolera mudança de esquema, de regra e de volume sem reescrita (ver [contratos de dados](./19-contratos-de-dados.md)).
- *Orquestrado como código*: dependências, agendamento e novas tentativas vivem em definição versionada, não em cliques (ver [orquestração](./06-orquestracao-de-pipelines.md)).

**Papéis.**

- *Produtor*: a equipe que gera o dado na origem. É quem conhece seu significado e quem pode garantir qualidade mais barato, perto da fonte.
- *Plataforma*: a equipe ou capacidade que oferece infraestrutura, padrões e automação para publicar, armazenar, descobrir e proteger dados, escondendo a complexidade de baixo nível.
- *Consumidor*: analistas, cientistas, produtos e modelos que usam o dado; deve ser tratado como cliente, cujas necessidades definem a interface do dado publicado.

Há duas formas de organizar esses papéis. Na centralizada, uma equipe de dados extrai de todas as origens, limpa e integra: é simples no início e vira gargalo quando fontes e consumidores crescem, além de afastar quem entende o dado de quem o prepara. Na descentralizada (dado como produto, por domínio), o produtor publica dados analíticos com dono, interface e garantias, sobre uma plataforma comum e governança federada. As duas são pontos de um espectro; a escolha depende de escala e de maturidade das equipes.

**Quando não precisa de plataforma de dados.** Se poucas perguntas analíticas existem, o volume cabe com folga no banco operacional (ou numa réplica de leitura) e o atraso e a carga adicionais são aceitáveis, uma camada analítica separada é custo sem retorno. A separação se justifica quando a carga analítica degrada a operacional, quando é preciso integrar várias fontes, guardar histórico que a origem descarta ou servir muitos consumidores.

## Regras

1. **DEVE** tratar plano operacional e plano analítico como cargas distintas e só separá-los quando houver motivo medido (interferência de carga, integração de fontes, histórico, volume de consumidores). Porque: a separação cria cópias, atraso e um sistema a mais para operar.
2. **DEVE** nunca fazer o plano analítico ler diretamente as tabelas internas da aplicação como interface permanente. Porque: qualquer refatoração do esquema operacional quebra os consumidores sem aviso. Ingestão e contrato existem para isso.
3. **DEVE** modelar cada etapa do ciclo de vida (geração, ingestão, armazenamento, transformação, serviço) com dono e com saída verificável. Porque: sem dono por etapa a falha some entre equipes.
4. **DEVE** tornar cada tarefa do pipeline idempotente, de preferência substituindo por inteiro a partição de saída do intervalo processado. Porque: novas tentativas e reexecuções são rotina, e acrescentar linhas duplica dado.
5. **DEVE** manter o dado bruto de origem imutável e preservado pelo tempo que o reprocessamento exigir, salvo eliminação obrigatória ([camadas](./04-camadas-de-refinamento-de-dados.md), regra 2), e derivar tudo a partir dele. Porque: sem a entrada original não há recomputação nem reprodutibilidade.
6. **DEVE** versionar a lógica de transformação como código. Porque: reproduzir um resultado exige saber qual lógica o gerou.
7. **DEVE** definir, para cada conjunto de dados publicado, o que é o corte temporal (tempo do evento ou do processamento), a frequência e o atraso tolerado. Porque: lote e fluxo são escolhas de latência e custo e dependem desse requisito.
8. **DEVE** incluir desde o primeiro pipeline: alerta de falha, medida de frescor e verificação mínima de qualidade. Porque: pipeline mudo entrega dado errado sem que ninguém perceba.
9. **DEVERIA** decidir lote ou fluxo pela latência exigida pelo consumidor e pelo custo, não pela moda. Porque: o mesmo resultado lógico pode ser obtido pelos dois, e o fluxo custa mais em estado e operação.
10. **DEVERIA** escrever a lógica de forma que rode em lote e em fluxo sem mudança semântica quando os dois modos forem necessários. Porque: duas bases de código para o mesmo cálculo divergem.
11. **DEVERIA** mover a responsabilidade de qualidade e de significado para o produtor do dado, com contrato explícito. Porque: o produtor corrige na origem a custo menor do que a equipe de dados remenda adiante.
12. **DEVERIA** tratar os dados publicados como produtos: dono, documentação, esquema, garantias de frescor e qualidade, descobrível. Porque: dado sem dono vira dado que ninguém usa nem confia.
13. **DEVERIA** aplicar segurança, linhagem e controle de acesso em todas as etapas, não só no consumo. Porque: são correntes transversais; deixá-las para o fim torna a retroalimentação cara.
14. **EVITAR** criar plataforma de dados antes de haver caso de uso concreto. Porque: infraestrutura sem consumidor é custo fixo e dado que ninguém lê.
15. **EVITAR** pipelines cuja correção depende da ordem de execução manual ou de estado em memória de quem os roda. Porque: não são reprodutíveis nem operáveis por outra pessoa.
16. **EVITAR** assumir que dado ilimitado "se completa" em algum momento. Porque: chegadas tardias e correções existem sempre; o desenho precisa dizer o que acontece com elas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Poucas perguntas analíticas, volume pequeno, carga tolerada pelo banco operacional | Consulte uma réplica de leitura ou o próprio banco; adie a plataforma | Crie armazenamento analítico separado e um pipeline de ingestão |
| A carga analítica degrada a operacional ou é preciso histórico que a origem descarta | Separe os planos com ingestão para armazenamento analítico | Mantenha uma só base e monitore a interferência |
| Consumidor aceita atraso de horas ou mais | Pipeline em lote por intervalo, idempotente | Avalie fluxo ou micro-lote e compare custo e operação |
| Consumidor exige resultado em segundos ou minutos sobre eventos | Processamento de fluxo com tempo de evento, janelas e regra de atraso explícitas | Lote frequente costuma bastar e é mais simples |
| Mesma lógica precisa de histórico e de tempo quase real | Uma lógica que roda em ambos os modos (ver [unificação](./14-unificacao-de-lote-e-stream.md)) | Duas implementações apenas se a diferença de requisito for real, com testes de equivalência |
| Poucas equipes e poucas fontes | Equipe de dados centralizada com contratos com os produtores | Dado como produto por domínio, com plataforma de autoatendimento e governança federada |
| Fontes e consumidores crescem e a equipe central virou fila | Descentralize a propriedade para os domínios, mantendo plataforma comum | Mantenha o modelo centralizado e invista em automação |
| Uma tarefa precisa corrigir dado já publicado | Reprocesse o intervalo a partir do bruto imutável, substituindo a partição | Nunca edite o dado derivado manualmente |
| A origem muda o esquema sem aviso | Imponha contrato e verificação na entrada ([contratos](./19-contratos-de-dados.md)) | Aceite a quebra e trate como incidente de dados |

> Nota (posição minoritária): parte da literatura defende que a coleta em lote é resquício de processos manuais e que quase todo dado deveria ser tratado como fluxo contínuo desde a origem, com um registro ordenado e imutável de eventos como espinha dorsal de integração. A posição dominante na prática é mais pragmática: lote continua sendo a escolha de menor custo e menor complexidade quando a latência permite. Este texto adota a segunda e mantém a primeira como direção de desenho quando a latência exige.

> Nota (posição minoritária): a descentralização por domínio (dado como produto) é apresentada por alguns autores como substituto do modelo central, mas há quem a veja como adequada só a organizações grandes. Adote-a sob pressão de escala, não como ponto de partida.

## Checklist

**Ao planejar**

- [ ] Existe pergunta analítica concreta e consumidor identificado, ou a plataforma é especulativa?
- [ ] O volume e a carga justificam separar o plano analítico do operacional?
- [ ] Cada etapa do ciclo de vida tem dono, entrada e saída definidas?
- [ ] Cada conjunto publicado tem corte temporal, frequência e atraso tolerado definidos?
- [ ] A origem do dado tem contrato (esquema, significado, mudança) acordado com o produtor?
- [ ] O dado bruto será preservado de forma imutável e por quanto tempo?
- [ ] Lote ou fluxo foi escolhido por requisito de latência e custo?
- [ ] Segurança, linhagem, metadados e orquestração foram considerados em cada etapa?
- [ ] Quem opera o pipeline e quem é acionado quando ele falha?

**Ao revisar**

- [ ] Reexecutar qualquer tarefa duas vezes deixa o mesmo estado (idempotente)?
- [ ] Dá para refazer um intervalo passado a partir do bruto, com a mesma versão da lógica?
- [ ] Há alerta de falha, medida de frescor e verificação mínima de qualidade?
- [ ] A lógica de transformação está versionada e é testável isoladamente?
- [ ] Mudança de esquema na origem é detectada antes de chegar ao consumidor?
- [ ] Dado atrasado ou corrigido tem regra explícita de tratamento?
- [ ] Os consumidores acessam uma interface publicada, não tabelas internas da aplicação?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consultas analíticas pesadas rodando no banco que atende usuários | Separar planos: ingestão para armazenamento analítico ou, no mínimo, réplica de leitura |
| Plataforma de dados grande sem consumidor identificado | Começar pelo caso de uso e crescer sob demanda |
| Tarefa que acrescenta linhas e duplica dado quando reexecutada | Substituir a partição inteira do intervalo; chave de deduplicação quando for inevitável acrescentar |
| Alguém edita linhas do dado derivado à mão | Corrigir na origem ou na lógica e reprocessar o intervalo |
| Pipeline "funciona na minha máquina", sem versão de lógica nem de dado | Código e definição versionados; entrada imutável |
| Nenhuma pessoa sabe de quem é um conjunto de dados | Atribuir dono e documentar como produto |
| Equipe central de dados virou fila de pedidos de todo mundo | Contratos com produtores, autoatendimento e propriedade por domínio |
| Pipeline lê o esquema interno da aplicação sem contrato | Interface publicada pelo produtor com versão e aviso de mudança |
| Fluxo em tempo real para consumidor que só olha o relatório de manhã | Lote por intervalo; fluxo só quando a latência cobrar |
| Duas implementações do mesmo cálculo (histórico e tempo real) que divergem | Lógica única executável em ambos os modos, ou testes de equivalência |
| Falha de pipeline descoberta pelo usuário final dias depois | Alerta de frescor, volume e qualidade desde o primeiro dia |
| Resultado por intervalo de tempo sem dizer se usa tempo do evento ou de processamento | Escolher e documentar; tratar dado atrasado de modo explícito |
| Dado bruto sobrescrito ou descartado logo após a transformação | Preservar o bruto imutável; derivar a partir dele |

## Exemplo agnóstico

Pipeline diário idempotente, em pseudocódigo. A tarefa recebe o dia do evento e o corte de chegada, e substitui inteira a partição de saída desse dia.

```
# Esquema neutro
# bruto.pedidos          partições por dia de ingestão, imutáveis
# tratado.pedidos_dia    partição por dia do evento, substituída por inteiro

tarefa transformar_pedidos(dia, corte):                 # corte = último dia de ingestão completo
    entrada = ler(bruto.pedidos, partição_de_ingestão DE dia ATÉ corte)
              |> aplicar(registro_de_eliminações)         # reprocessar não ressuscita o eliminado
    limpo   = entrada
              |> desviar_para_quarentena(linhas sem chave_pedido)   # contadas, com motivo e limiar
              |> deduplicar(por chave_pedido, manter versão mais recente)
              |> filtrar(data_do_evento == dia)           # corte por tempo do evento
    bloquear_se(existe nulo em limpo.valor_total)
    bloquear_se(contagem(limpo) == 0 E o calendário espera movimento)   # dia sem venda é legítimo
    avisar_se(contagem(limpo) fora da faixa histórica do mesmo dia da semana)
    substituir_partição(tratado.pedidos_dia, dia, limpo, somente_se = corte >= corte já publicado)
    #   atômico; a condição impede que reexecução com corte antigo apague chegada mais nova
    publicar_métricas(dia, linhas=contagem(limpo), frescor=agora - max(limpo.hora_evento))

orquestrador:
    a cada ingestão concluída do dia X:                   # k = atraso tolerado (regra 7)
        para cada dia em [X - k .. X]:
            agendar(transformar_pedidos, dia, corte = X)
        dia com chegada mais atrasada que k: contar, alertar e reprocessar sob demanda
        em falha: tentar de novo (idempotente); após N falhas, alertar o dono
    reprocessar(intervalo): executar transformar_pedidos para cada dia do intervalo, com o último corte
```

Propriedades demonstradas: entrada imutável; saída substituída por partição (idempotência); corte pelo tempo do evento, com o dia refeito a cada nova chegada dentro do atraso tolerado; linha ruim contada, nunca descartada em silêncio; verificação antes de publicar; métrica de frescor; reprocessamento é só reexecução em intervalo.

## Referências

**Livros**

- Joe Reis e Matt Housley, *Fundamentals of Data Engineering*, caps. 1 a 3 (ciclo de vida, correntes transversais, arquitetura) — https://xebia.com/blog/fundamentals-of-data-engineering/ (resenha técnica aberta) e https://www.google.com/books/feeds/volumes?q=isbn:9781098108304 (ficha da editora/Google Books, só metadados) — embasa: as cinco etapas do ciclo de vida, as seis correntes transversais, bounded versus unbounded, lote como stream finito, princípios de arquitetura (texto do livro não aberto: citado por conhecimento consolidado, confirmado pela resenha e pelo blog do coautor abaixo).
- Martin Kleppmann, *Designing Data-Intensive Applications*, caps. 10 e 11 (não aberto: citado por conhecimento consolidado) — embasa: dados derivados a partir de entrada imutável, lote como base de reprocessamento; a regra de imutabilidade e recomputação também vem das fontes abertas de Beauchemin.

**Artigos/papers**

- Tyler Akidau et al., *The Dataflow Model*, VLDB 2015 — https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf (PDF aberto, mas sem texto extraível; o conteúdo foi lido pelo resumo abaixo) e https://blog.acolyer.org/2015/08/18/the-dataflow-model-a-practical-approach-to-balancing-correctness-latency-and-cost-in-massive-scale-unbounded-out-of-order-data-processing/ — embasa: dados limitados como caso particular de ilimitados, as quatro perguntas (o quê, onde, quando, como), tempo do evento versus de processamento, escolha de motor como decisão de latência e custo.

**Blogs**

- Joe Reis, *The Data Engineering Lifecycle and Undercurrents, 4 Years Later* — https://joereis.substack.com/p/the-data-engineering-lifecycle-and — embasa: etapas, seis correntes transversais, debate sobre custo e IA como corrente adicional.
- Maxime Beauchemin, *The Rise of the Data Engineer* — https://dev.to/freecodecamp/ep-37-the-rise-of-the-data-engineer — embasa: engenharia de dados mais próxima de engenharia de software, pipelines como código, ETL evolutivo, snapshots por partição.
- Maxime Beauchemin, *Functional Data Engineering: a modern paradigm for batch data processing* — https://jpt.spe.org/functional-data-engineering-modern-paradigm-batch-data-processing — embasa: tarefas puras, dados imutáveis com lógica versionada, reprodutibilidade, recomputação e backfill (idempotência por substituição de partição é inferência de síntese, apoiada em trecho citado em resultado de busca).
- Jay Kreps, *The Log: What every software engineer should know about real-time data's unifying abstraction* — https://www.cnblogs.com/fxjwind/p/3479853.html (espelho do texto; a URL original da editora não abriu) — embasa: integração de dados por registro ordenado, produtores responsáveis por dado limpo, streaming como processamento contínuo, crítica ao acoplamento de ETL com o warehouse.

**Sites/guias de referência**

- Zhamak Dehghani, *Data Mesh Principles and Logical Architecture*, martinfowler.com — https://martinfowler.com/articles/data-mesh-principles.html — embasa: divisão entre plano operacional e analítico, limites do pipeline centralizado, papéis de produtor, plataforma e consumidor, dado como produto, governança federada.
