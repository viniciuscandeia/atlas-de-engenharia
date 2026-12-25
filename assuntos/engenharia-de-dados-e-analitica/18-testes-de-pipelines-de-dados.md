---
assunto: engenharia-de-dados-e-analitica
topico: testes-de-pipelines-de-dados
resumo: "Como testar código de pipelines e transformações antes de produção (unitário, regressão por diff, ambiente isolado por ramificação, tempo controlado em streams, schema em CI) e como isso se separa da verificação do dado em execução."
quando_ler: "ao criar ou alterar uma transformação, ao desenhar a integração contínua de um pipeline, ao testar jobs de stream com janelas e atraso, ou ao decidir onde cada verificação roda"
relacionados: [engenharia-de-dados-e-analitica/03-etl-versus-elt-e-transformacao, engenharia-de-dados-e-analitica/05-pipelines-em-lote, engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados, engenharia-de-dados-e-analitica/12-estado-checkpoints-e-exatamente-uma-vez, engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/17-observabilidade-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, testes-e-qualidade/, ciclo-de-vida-dos-dados/]
---
# Testes de pipelines e de transformações de dados

## Conceitos

**Dois objetos de teste distintos.** Um pipeline de dados (ETL/ELT, lote ou stream) tem duas coisas que podem estar erradas: o **código** (a lógica de transformação, junções, janelas, deduplicação) e o **dado** (o que chega da fonte e o que sai a cada execução). Cada uma exige uma técnica própria.

| | Teste do código (pré-produção) | Verificação do dado (em execução) |
|---|---|---|
| Pergunta | "A lógica produz a saída certa para esta entrada?" | "O dado que existe agora satisfaz o que se espera dele?" |
| Entrada | pequena, fixa, escrita à mão, com casos de borda | dado real da execução, imprevisível |
| Quando roda | desenvolvimento e integração contínua | a cada execução em produção (e também em ambientes de teste com dado real) |
| Determinismo | determinístico: mesma entrada, mesmo veredito | depende do dado do dia; pode falhar sem mudança de código |
| Falha significa | bug na lógica | fonte mudou, dado sujo, atraso, ou bug não coberto |
| Custo em produção | desperdício (entrada estática não muda) | necessário |
| Tópico responsável | este | [16 Qualidade de dados](./16-qualidade-de-dados.md) e [17 Observabilidade](./17-observabilidade-de-dados.md) |

Testar a lógica não prova que o dado de hoje está bom; verificar o dado de hoje não prova que a lógica está certa para casos que ainda não apareceram. Um pipeline maduro tem as duas camadas.

**Níveis de teste de código em dados** (do menor ao maior):

1. **Função/expressão isolada**: uma regra de negócio em função pura (parsing, normalização, cálculo de data).
2. **Transformação inteira**: uma consulta ou etapa executada sobre tabelas de entrada simuladas, com saída comparada a linhas esperadas.
3. **Pipeline ponta a ponta com fontes e destinos trocados**: leituras substituídas por dados estáticos, escritas substituídas por asserções.
4. **Execução em ambiente isolado com dado real ou amostra**: valida volume, desempenho, esquema real e compara com a versão em produção.

A estratégia geral de níveis, pirâmide e técnicas está em [testes-e-qualidade](../testes-e-qualidade/). Este tópico trata do que é específico de dados.

**Teste unitário de transformação.** A transformação é executada com tabelas de entrada simuladas (`given`) e a saída é comparada a um conjunto de linhas esperado (`expect`). Nenhuma tabela real é lida. O veredito é binário por caso de teste, não uma contagem de linhas inválidas.

**Teste de regressão por comparação (data diff).** Constrói-se a versão nova do dado a partir do código da mudança, em local isolado, e compara-se com a versão atual de produção, por chave primária, em nível de linha e coluna. O objetivo não é afirmar "correto", e sim tornar **visível o efeito** da mudança: o autor e o revisor confirmam que cada diferença é intencional.

**Ambiente de dados isolado por ramificação.** Cada mudança ganha uma cópia lógica (ramificação ou esquema próprio) dos dados, barata porque compartilha o armazenamento imutável com a original (cópia sem duplicação física, via metadados). Escritas na ramificação não afetam produção. A mesma mecânica sustenta o padrão **escrever, auditar, publicar** (WAP): escreve-se em ramificação, auditam-se os dados, publica-se avançando a referência principal só se a auditoria passar.

**Tempo controlado em streams.** Lógica de janela, gatilho, estado e atraso depende de tempo do evento, marca-d'água (watermark) e tempo de processamento. Testes que esperam relógio real são lentos e instáveis. Faz-se o teste **roteirizar** o tempo: injetar elementos com timestamps explícitos, avançar a marca-d'água e o relógio de processamento por comando, e só então observar a saída. Conceitos de janela e atraso: [11 Janelas, watermarks e dados atrasados](./11-janelas-watermarks-e-dados-atrasados.md).

**Validação de schema em integração contínua.** O formato esperado (colunas, tipos, nulabilidade, chaves) é verificado antes de publicar, contra o esquema declarado. Isso detecta quebra de contrato por mudança de código. O contrato em si, seu ciclo e a negociação entre produtor e consumidor estão em [19 Contratos de dados](./19-contratos-de-dados.md); a técnica geral de teste de contrato está em [testes-e-qualidade](../testes-e-qualidade/).

## Regras

1. **DEVE** separar explicitamente teste de código (pré-produção, entrada fixa) de verificação de dado (em execução, entrada real) e rodar cada um no lugar certo. Porque: misturá-los gera testes que falham por dado do dia (instáveis) ou que nunca pegam bug de lógica.
2. **DEVE** testar com entradas pequenas, escritas à mão, que o revisor consiga ler por inteiro (poucas linhas por tabela de entrada). Porque: entrada que não cabe na cabeça do revisor não documenta a regra nem prova nada sobre ela.
3. **DEVE** incluir nas entradas os casos de borda que a regra de negócio define: nulo, vazio, duplicado, valor limite, fuso e virada de dia/mês, chave sem par na junção, linha órfã, valor fora do domínio, caractere especial. Porque: dado real de hoje raramente contém o caso de borda que vai quebrar amanhã.
4. **DEVE** especificar nas linhas de entrada apenas as colunas relevantes ao teste quando a ferramenta permitir, e declarar todas as tabelas/fontes que a transformação lê. Porque: colunas irrelevantes escondem a intenção; fonte omitida quebra a execução ou mascara dependência.
5. **DEVE** escrever teste unitário para lógica complexa: expressões regulares, aritmética de datas, funções de janela analítica, condicionais com muitos ramos, deduplicação, regras de arredondamento, lógica incremental, e para toda lógica que já teve bug reportado (o teste é a regressão do bug). Porque: é onde erros silenciosos nascem e onde o custo do teste é menor que o do incidente.
6. **EVITAR** teste unitário de função primitiva de plataforma (soma, mínimo, contagem) ou de cópia direta de coluna. Porque: a plataforma já é testada por quem a fornece; falha ali vem do dado, e o teste só acrescenta manutenção.
7. **DEVE** executar testes unitários de transformação em desenvolvimento e em integração contínua, e **NÃO** em cada execução de produção. Porque: a entrada é estática, rodá-los em produção gasta computação sem trazer informação nova.
8. **DEVE** executar verificações de dado em produção a cada execução, além de nos ambientes de teste. Porque: pressupostos sobre a fonte mudam sem aviso; só o dado real revela.
9. **DEVE** testar a lógica incremental nos dois modos: carga completa (sem estado anterior) e incremental (com conteúdo prévio do destino como entrada). Na carga incremental, a saída esperada é o conjunto de linhas a inserir ou mesclar, não a tabela final. Porque: o ramo incremental só roda a partir da segunda execução e esconde bugs de fronteira (linha repetida, linha perdida na borda da marca de corte).
10. **DEVE** testar idempotência: executar a mesma transformação duas vezes sobre a mesma entrada e confirmar que o destino fica igual. Porque: reprocessamento e reentrega são normais ([07 Backfill e reprocessamento](./07-backfill-e-reprocessamento.md)).
11. **DEVE** gerar um resultado de regressão (diff) entre a versão nova e a de produção para toda mudança que altere a lógica de tabela consumida por terceiros, e exigir que o autor classifique cada diferença como intencional ou não. Porque: teste unitário só cobre os casos que o autor imaginou; o diff cobre os casos que o dado real contém.
12. **DEVE** comparar por chave primária (ou chave natural estável) e relatar: linhas adicionadas, removidas, alteradas; colunas alteradas com contagem e exemplos; mudanças de esquema. Porque: comparar apenas contagens de linhas ou somas esconde trocas que se compensam.
13. **DEVERIA** acompanhar o diff do efeito em objetos a jusante (tabelas derivadas, painéis). Porque: mudança "local" correta pode quebrar consumidor que dependia do comportamento antigo.
14. **DEVE** construir a versão de teste em ambiente isolado por mudança (ramificação de dados ou esquema por pedido de integração), nunca sobrescrevendo produção nem um ambiente compartilhado de homologação. Porque: dois autores no mesmo ambiente contaminam os resultados um do outro.
15. **DEVERIA** preferir ramificação de dados por metadados (cópia sem duplicação física) a clonar tabelas inteiras. Porque: a clonagem física torna o ambiente por mudança caro e lento, e as pessoas passam a pular a etapa.
16. **DEVE** descartar ramificações e esquemas de teste automaticamente (prazo de expiração ou limpeza ao fechar a mudança). Porque: ambientes órfãos acumulam custo de armazenamento e retêm dado potencialmente sensível.
17. **DEVE** usar amostra **representativa** quando a execução completa for cara: amostrar por chave (todas as linhas de um subconjunto de entidades, mantendo junções íntegras), não por linhas aleatórias independentes por tabela, e incluir deliberadamente os casos raros conhecidos. Porque: amostra aleatória por tabela quebra as junções e não contém os casos de borda.
18. **DEVE** documentar a amostra (critério, tamanho, data) e tratá-la como código: reprodutível e versionada, ou derivada de forma determinística. Porque: amostra que muda entre execuções torna o diff irreproduzível.
19. **DEVE** usar controle de tempo roteirizado nos testes de stream: timestamps de evento explícitos, avanço manual da marca-d'água e do relógio de processamento. Porque: sem isso, atraso e janelas só são testáveis com esperas reais, instáveis e lentas.
20. **DEVE** cobrir em testes de janela os cinco cenários de chegada: no prazo, atrasado imperceptivelmente (antes do fim da janela), atrasado perceptível (depois da marca-d'água, dentro da tolerância, gera refinamento), atrasado descartável (além da tolerância, é descartado), e disparo antecipado por tempo de processamento quando houver gatilho assim. Porque: cada um produz saída diferente e cada um é um bug latente se não coberto.
21. **DEVE** testar a lógica com estado e temporizadores avançando tempo de evento e tempo de processamento separadamente e inspecionando saída principal e saídas laterais (descartes, atrasados). Porque: o estado só se revela quando o tempo passa.
22. **DEVERIA** testar jobs de stream também em execução integrada num ambiente de execução local com paralelismo maior que 1, fontes e destinos plugáveis, e reinício forçado após falha injetada com ponto de verificação habilitado ([12 Estado, checkpoints e exatamente-uma-vez](./12-estado-checkpoints-e-exatamente-uma-vez.md)). Porque: erros de particionamento, serialização e recuperação não aparecem em teste de função isolada nem com paralelismo 1.
23. **DEVE** tornar fontes e destinos substituíveis na estrutura do pipeline (leitura e escrita como pontos de injeção). Porque: é o que permite trocar a leitura por dados estáticos e a escrita por asserções sem copiar o pipeline.
24. **DEVE** validar esquema de saída e de entrada na integração contínua: nomes, tipos, nulabilidade e chaves contra o esquema declarado; falha bloqueia a publicação. Porque: quebra de esquema é a causa mais barata de detectar e mais cara de descobrir em produção.
25. **DEVE** classificar mudanças de esquema como compatíveis ou incompatíveis na integração contínua (remoção ou troca de tipo de coluna é incompatível). Porque: consumidores a jusante quebram em silêncio ([19 Contratos de dados](./19-contratos-de-dados.md)).
26. **DEVE** adotar o padrão escrever-auditar-publicar para publicação em tabelas consumidas: escrever o resultado em ramificação ou área de preparo, auditar com verificações de dado, e só então promover atomicamente. Porque: o consumidor nunca vê estado intermediário nem dado reprovado.
27. **DEVE** dar a cada teste de código um resultado binário e um nome que descreve o comportamento esperado ("deduplica por chave mantendo o evento mais recente"). Porque: o nome é a documentação da regra de negócio.
28. **DEVE** fazer a falha de teste bloquear a publicação (código) ou acionar a ação definida na política de severidade (dado: bloquear, alertar, colocar em quarentena). Porque: teste que não bloqueia vira ruído ([16 Qualidade de dados](./16-qualidade-de-dados.md)).
29. **EVITAR** usar dado real de produção em ambientes de teste sem tratamento de mascaramento e acesso. Porque: viola privacidade e retenção; a política está em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/).
30. **EVITAR** testes que dependem do relógio da máquina (hoje, agora) sem injetá-lo como parâmetro. Porque: o veredito muda com a data de execução.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A lógica é uma regra pura (cálculo, parsing, normalização) | Extrair em função e testar unitariamente com tabela de casos | Teste de transformação com entradas simuladas |
| A transformação lê várias tabelas | Teste de transformação com entrada fixa por tabela, só colunas relevantes | Teste de função isolada |
| A lógica é um repasse de colunas ou usa só primitivas da plataforma | Não escrever teste unitário; cobrir com verificação de dado (unicidade, não nulo, domínio) | Teste unitário quando houver regra própria |
| A transformação é incremental | Teste nos modos completo e incremental, mais teste de idempotência | Apenas modo completo |
| A mudança altera tabela com consumidores | Diff contra produção em ambiente isolado, revisado no pedido de integração | Teste unitário e verificações de dado bastam em tabela interna sem consumidor |
| A tabela é grande demais para construir inteira por mudança | Construir só os objetos alterados e seus dependentes, com amostra por chave | Construção completa em ramificação barata |
| O armazenamento suporta ramificação por metadados | Ramificação por mudança com expiração | Esquema por mudança com amostra e limpeza automática |
| O resultado precisa chegar ao consumidor só se aprovado | Escrever-auditar-publicar com promoção atômica | Publicação direta apenas se o consumo tolera dado reprovado |
| O pipeline é stream com janelas, gatilhos ou estado | Teste com tempo roteirizado (elementos, marca-d'água, relógio) | Teste unitário comum se a função for sem estado e sem tempo |
| O job tem estado gerenciado e temporizadores | Teste com ambiente de operador simulado, controlando tempo de evento e de processamento | Se faltar suporte, teste integrado local com tempo roteirizado |
| Precisa validar particionamento, serialização e recuperação | Execução integrada local com paralelismo maior que 1 e falha injetada | Teste de função isolada |
| Precisa saber se o dado de hoje está bom | Verificação de dado em produção ([16](./16-qualidade-de-dados.md)) | Não use teste de código para isso |
| A lógica depende da data atual | Injetar a data como parâmetro e testar com datas fixas | Nunca ler o relógio direto |
| Dado de produção é necessário para reproduzir um caso | Obter amostra tratada conforme a política de [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/) | Fabricar uma linha sintética que reproduza o caso |

> Nota (posição minoritária): parte das práticas de DataOps defende que o teste de código e a verificação de dado devem usar o mesmo conjunto de asserções, executado em ambos os contextos, para reduzir duplicação. A posição dominante (adotada aqui) separa os dois: entrada fixa para o código, dado real para a verificação, porque as falhas têm causas e donos diferentes.

> Nota (limite do diff): o diff acusa mudanças, não corretude. Uma diferença intencional pode estar errada e uma ausência de diferença pode significar que a mudança não foi exercitada pelos dados do ambiente. Por isso o diff complementa, e não substitui, os testes unitários.

## Checklist

**Ao planejar**

- [ ] Separei o que será teste de código (entrada fixa, pré-produção) do que será verificação de dado (execução real).
- [ ] Listei as regras de negócio complexas, as lógicas com histórico de bug e os casos de borda que precisam de teste unitário.
- [ ] A estrutura do pipeline tem pontos de injeção para fontes e destinos.
- [ ] Defini como cada mudança obtém um ambiente isolado e barato (ramificação por metadados ou esquema por mudança), e quem o remove.
- [ ] Defini a chave de comparação de cada tabela para o diff.
- [ ] Defini o critério de amostragem por chave e os casos raros que ela deve conter.
- [ ] Para stream, defini os cenários de tempo (no prazo, atrasado, descartável, antecipado) e o mecanismo de tempo roteirizado.
- [ ] Defini onde cada teste roda (desenvolvimento, integração contínua, produção) e o que bloqueia a publicação.

**Ao revisar**

- [ ] Cada teste unitário tem entrada legível por inteiro e nome que descreve o comportamento.
- [ ] Há caso para nulo, vazio, duplicado, valor limite, virada de período, chave sem par e valor fora do domínio.
- [ ] Transformação incremental testada nos dois modos e quanto à idempotência.
- [ ] Nenhum teste depende do relógio real nem de dado de produção.
- [ ] O diff foi gerado contra produção e cada diferença foi classificada como intencional.
- [ ] Mudança de esquema foi classificada como compatível ou incompatível.
- [ ] Testes unitários não rodam em produção; verificações de dado rodam.
- [ ] A publicação só acontece após a auditoria (escrever-auditar-publicar) em tabelas com consumidores.
- [ ] Testes de stream cobrem os cenários de atraso e inspecionam saídas laterais e estado.
- [ ] Ambientes de teste têm expiração e não contêm dado sensível sem tratamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Teste do pipeline só existe como verificação de dado em produção | Adicionar teste de lógica com entrada fixa antes da publicação |
| Teste de lógica usa uma extração real de produção como entrada | Substituir por linhas mínimas escritas à mão, com casos de borda explícitos |
| Teste unitário falha em dias diferentes sem mudança de código | Injetar o relógio como parâmetro; remover dependência de dado real |
| Teste unitário rodando em toda execução de produção | Excluir do conjunto de produção; manter em desenvolvimento e integração contínua |
| Testes unitários de somas, contagens e cópias de coluna | Remover; cobrir com verificação de dado |
| Teste de incremental só cobre carga completa | Adicionar caso com conteúdo prévio e conferir só as linhas a inserir |
| Mudança entra sem comparação com a versão atual | Exigir diff contra produção por chave, no pedido de integração |
| Diff compara só contagem de linhas e totais | Comparar por chave, em nível de coluna, com exemplos |
| Todos os autores usam um único ambiente de homologação | Ambiente isolado por mudança, com expiração |
| Ambiente por mudança clona tabelas inteiras e ninguém o usa | Ramificação por metadados ou construção só dos objetos alterados, com amostra |
| Ramificações e esquemas de teste acumulados há meses | Expiração automática e limpeza ao fechar a mudança |
| Amostra aleatória de linhas por tabela quebra as junções | Amostrar por chave de entidade, mantendo todas as linhas relacionadas |
| Teste de janela usa espera real (sleep) | Roteirizar elementos, marca-d'água e relógio de processamento |
| Só se testa o caso "tudo no prazo" em stream | Adicionar atrasado perceptível, descartável e antecipado |
| Teste de stream roda com paralelismo 1 | Rodar integrado com paralelismo maior que 1 |
| Publicação direta na tabela do consumidor, auditoria depois | Escrever em ramificação, auditar, promover atomicamente |
| Esquema validado só em produção, quando o consumidor quebra | Validar esquema na integração contínua com classificação de compatibilidade |
| Teste "passa" mas ninguém lê o diff e todas as diferenças são aceitas | Exigir classificação explícita de cada diferença |
| Dado de produção sem mascaramento copiado para ambiente de teste | Aplicar política de [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/) |

## Exemplo agnóstico

**1. Teste unitário de transformação (esquema neutro, dado em linhas mínimas).**

```text
transformação: clientes_validos
  regra: e-mail é válido se contém exatamente um "@", um "." depois dele,
         e o domínio existe na tabela de domínios permitidos

teste "e-mail_valido_cobre_bordas"
  dado clientes_brutos:
    | email                  | dominio       |
    | ana@exemplo.com        | exemplo.com   |   # válido
    | bia@desconhecido.com   | desconhecido.com |  # domínio não permitido
    | ruim.com               | exemplo.com   |   # sem "@"
    | sem@pontoexemplo       | exemplo.com   |   # sem "." depois do "@"
    | NULL                   | exemplo.com   |   # nulo
  dado dominios_permitidos:
    | dominio     |
    | exemplo.com |
  espera clientes_validos:
    | email                  | email_valido |
    | ana@exemplo.com        | verdadeiro   |
    | bia@desconhecido.com   | falso        |
    | ruim.com               | falso        |
    | sem@pontoexemplo       | falso        |
    | NULL                   | falso        |
```

**2. Teste de transformação incremental.**

```text
teste "incremental_grava_novos_e_alterados"
  modo: incremental, recuo = 2 dias, mesclagem por id se atualizado_em for maior
  dado eventos_origem:                 # marca = maior atualizado_em do destino = 2025-01-01
    | id | atualizado_em |
    | 1  | 2025-01-03    |   # existe no destino, alterada
    | 2  | 2025-01-02    |   # nova
    | 3  | 2025-01-01    |   # na borda: igual à marca e ausente do destino
    | 4  | 2024-12-31    |   # atrasada, dentro do recuo
    | 5  | 2025-01-01    |   # sem mudança
    | 6  | 2024-12-20    |   # atrasada além do recuo
  dado destino_atual:
    | id | atualizado_em |
    | 1  | 2025-01-01    |
    | 5  | 2025-01-01    |
  espera linhas_a_gravar:
    | id | atualizado_em |
    | 1  | 2025-01-03    |
    | 2  | 2025-01-02    |
    | 3  | 2025-01-01    |
    | 4  | 2024-12-31    |
  # a linha 6 fica de fora: o teste registra o limite, e a reconciliação periódica a encontra

teste "idempotencia"
  executa(transformação, entrada) = D1
  executa(transformação, entrada sobre D1) = D2
  afirma D2 == D1
```

**3. Teste de janela com tempo roteirizado (pseudocódigo).**

```text
pipeline: soma_por_equipe_em_janela_fixa(1h, tolerância_de_atraso=30min,
                                         acumulação=acumulativa)   # painel tardio traz o total, não a diferença

roteiro T:
  t=00:00 avança marca_dagua para 00:00
  adiciona (equipe=A, valor=6, tempo_evento=00:10)
  adiciona (equipe=A, valor=12, tempo_evento=00:50)
  avança marca_dagua para 01:00         # fecha a janela 00:00-01:00
  => espera painel "no prazo": A=18

roteiro T2 (atrasado perceptível):
  adiciona (A, 6, 00:10)
  avança marca_dagua para 01:00
  adiciona (A, 12, 00:50)               # chega depois da marca-d'água, dentro da tolerância
  avança marca_dagua para infinito
  => espera: painel no prazo A=6; painel final refinado A=18

roteiro T3 (atrasado descartável):
  adiciona (A, 6, 00:10)
  avança marca_dagua para 01:31         # passa fim da janela + tolerância
  adiciona (A, 12, 00:50)
  avança marca_dagua para infinito
  => espera: A=6 e o evento atrasado aparece na saída lateral de descartes
```

**4. Pipeline ponta a ponta com fontes e destinos trocados.**

```text
pipeline(leitura, escrita):
  dados = leitura()
  resultado = transforma(dados)
  escrita(resultado)

teste:
  entrada_fixa = [...linhas mínimas...]
  capturado = []
  pipeline(leitura = () => entrada_fixa,
           escrita = (r) => capturado.adicionar(r))
  afirma capturado == esperado     # comparação sem ordem
```

**5. Fluxo na integração contínua para uma mudança.**

```text
ao abrir pedido de integração P:
  1. validar_schema(código_de_P, contrato_declarado)          # bloqueia se incompatível
  2. rodar_testes_unitarios()                                  # entrada fixa
  3. ramo_P = criar_ramificacao_de_dados(origem=producao, expira=7d)
  4. construir(objetos_alterados(P) + dependentes, em=ramo_P, amostra=por_chave)
  5. verificar_dados(ramo_P)                                   # mesmas verificações de produção
  6. diff = comparar(ramo_P, producao, chave=pk, por=coluna)
  7. publicar_resumo(P, diff)                                  # linhas +/-/alteradas, colunas, impacto a jusante
  8. revisor classifica cada diferença como intencional
ao fechar P: apagar(ramo_P)

publicação em produção (escrever-auditar-publicar):
  escrever(resultado, em=ramo_staging)
  se verificar_dados(ramo_staging) passa: promover(ramo_staging -> principal)   # atômico
  senão: quarentena(ramo_staging) e alerta
```

## Referências

**Livros**

- Bas Harenslak e Julian de Ruiter, *Data Pipelines with Apache Airflow*, capítulo sobre testes (não aberto: citado por conhecimento consolidado; a página da editora foi aberta mas não traz o texto do capítulo) — https://www.manning.com/books/data-pipelines-with-apache-airflow — embasa: testar código de tarefas e pipelines separadamente da execução em produção, uso de ambiente local e dados controlados; confirmado pelas fontes abertas abaixo.
- Joe Reis e Matt Housley, *Fundamentals of Data Engineering*, capítulo sobre DataOps (não aberto: citado por conhecimento consolidado; página da editora devolveu acesso negado) — https://www.oreilly.com/library/view/fundamentals-of-data/9781098108298/ — embasa: testes como parte de DataOps, distinção entre testar código e monitorar dado; confirmado pelas fontes abertas abaixo.
- Fabian Hueske e Vasiliki Kalavri, *Stream Processing with Apache Flink* (não aberto: citado por conhecimento consolidado; testes de jobs de stream com tempo controlado e execução local) — embasa: o mesmo padrão confirmado na documentação aberta do Flink e do Beam abaixo.

**Artigos/papers**

- Apache Beam, "Testing Unbounded Pipelines in Apache Beam" (artigo do blog do projeto sobre TestStream) — https://beam.apache.org/blog/test-stream/ — embasa: roteirizar elementos, marca-d'água e tempo de processamento; cinco cenários de chegada (no prazo, atrasado imperceptível, observável, descartável, antecipado); quiescência.

**Blogs**

- Datafold, "How CI data diffs work" (documentação de teste de implantação) — https://docs.datafold.com/deployment-testing/how-it-works — embasa: construir versão de staging a partir do código do pedido de integração, comparar com produção em nível de valor, resumo no pedido de integração, impacto a jusante, escopo reduzido para projetos grandes.

**Sites/guias de referência**

- dbt, "Unit tests" — https://docs.getdbt.com/docs/build/unit-tests — embasa: entrada e saída esperada simuladas, só colunas relevantes, bons e maus candidatos, rodar em desenvolvimento e integração contínua e não em produção, testar modo incremental com conteúdo prévio, resultado binário por caso de teste.
- dbt, "Data tests" — https://docs.getdbt.com/docs/build/data-tests — embasa: verificações de dado como consultas que devolvem linhas violadoras, rodar em produção para confirmar pressupostos da fonte, severidade, distinção em relação a testes unitários.
- Apache Beam, "Test Your Pipeline" — https://beam.apache.org/documentation/pipelines/test-your-pipeline/ — embasa: três níveis (função, transformação, ponta a ponta), execução local, trocar leituras por dados estáticos e escritas por asserções.
- Apache Flink, "Testing" (DataStream) — https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/testing/ — embasa: função sem estado testada como classe comum, ambientes de operador para estado e temporizadores com controle de marca-d'água e tempo de processamento, teste integrado local com paralelismo maior que 1, fontes e destinos plugáveis, falha injetada com ponto de verificação.
- Apache Iceberg, "Branching and Tagging" — https://iceberg.apache.org/docs/latest/branching/ — embasa: ramificação de auditoria, escrever na ramificação, validar, promover a principal por avanço de referência, expiração de ramificações de teste.
