---
assunto: engenharia-de-dados-e-analitica
topico: camadas-de-refinamento-de-dados
resumo: "Como organizar dados em zonas de refinamento progressivo (bruto imutável, tratado e conformado, curado para consumo), com garantias, acesso, nomes e regras de promoção por camada."
quando_ler: "ao desenhar a organização de uma plataforma analítica, ao decidir onde aplicar limpeza e regra de negócio, ou ao definir quem pode ler o quê em cada zona"
relacionados: [engenharia-de-dados-e-analitica/01-fundamentos-de-engenharia-de-dados, engenharia-de-dados-e-analitica/02-ingestao-de-dados, engenharia-de-dados-e-analitica/03-etl-versus-elt-e-transformacao, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, engenharia-de-dados-e-analitica/08-data-warehouse-lake-e-lakehouse, engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, engenharia-de-dados-e-analitica/22-camada-semantica-e-consumo-analitico, banco-de-dados/22-modelagem-dimensional, ciclo-de-vida-dos-dados]
---
# Camadas de refinamento: bruto, tratado e curado

## Conceitos

**Camada (ou zona) de refinamento** é uma região lógica do armazenamento analítico que guarda o dado em um estágio definido de qualidade, forma e confiança. O dado percorre as camadas em sequência (bruto, tratado, curado) e cada passo melhora estrutura e confiabilidade. O padrão aparece com vários nomes: zonas de lago, arquitetura de múltiplos saltos, medalhão (bronze, prata, ouro), área de preparação mais área de apresentação. Os nomes mudam, a lógica é a mesma: **cada camada tem um contrato de garantias, um conjunto de leitores permitidos e uma lista fechada do que pode ser feito nela**.

Camadas canônicas e o que cada uma garante:

| Camada | Também chamada | Conteúdo | Garantia | Leitores permitidos |
|---|---|---|---|---|
| Área de pouso (opcional) | landing, preparação transitória | Arquivos ou lotes exatamente como chegaram da ingestão | Nenhuma além de "chegou"; tem ciclo de vida curto | Apenas o processo de ingestão e o de promoção |
| **Bruta** | raw, bronze, fonte | Cópia fiel da origem, só acrescentada, com metadados de carga (origem, instante, lote) | Fidelidade à origem e reprodutibilidade: tudo o que as camadas acima contêm pode ser recalculado a partir dela | Engenharia de dados, operação, auditoria. Nunca consumidores analíticos |
| **Tratada** | conformada, limpa, standardized, silver, staging lógico | Dado com tipos corretos, nomes padronizados, duplicatas removidas, chaves conformadas, validado; mesma granularidade da origem | Esquema imposto, qualidade verificada, sem regra de negócio de domínio | Engenharia de dados; analistas e cientistas avançados em modo exploratório e controlado |
| **Curada** | consumo, apresentação, gold, marts | Entidades e métricas de negócio modeladas para um uso (esquema dimensional, tabelas largas, agregados, conjuntos de atributos para modelos) | Semântica de negócio única, estável, documentada e com contrato; otimizada para consulta | Analistas, BI, aplicações, executivos, ciência de dados |

Pontos de modelo mental:

- **Bruto é o registro do que a origem disse; tratado é o dado limpo no formato da origem; curado é o dado reorganizado no formato do negócio.** A transição "orientado à origem" para "orientado ao negócio" acontece uma vez, entre tratado e curado.
- A **área de preparação** (staging) da tradição de data warehouse é o ancestral das camadas bruta e tratada: um espaço onde o time de ETL junta, limpa e conforma dados antes de publicar na **área de apresentação**. A regra clássica é que ela fica **fechada a clientes finais**: assim não há compromisso de disponibilidade de consulta, segurança por cliente, índices e agregados para usuários, nem conflito entre consulta e limpeza. As plataformas em lago relaxaram isso: a camada tratada pode ser lida por usuários avançados, mas continua sem contrato de consumo.
- Existem duas variações de área de preparação. A **transitória** é apagada antes ou depois de cada carga bem-sucedida. A **persistente** guarda o histórico completo de cada extração e é, na prática, a camada bruta.
- Na modelagem de cofre de dados, a divisão equivalente é: preparação (sem transformação, só chaves de hash e metadados), cofre bruto (dado como veio, por chave de negócio), cofre de negócio (regras aplicadas de forma aditiva, opcional) e marts de informação (estrela derivada dos dois cofres). Veja o modelo dimensional em [../banco-de-dados/22-modelagem-dimensional.md](../banco-de-dados/22-modelagem-dimensional.md).
- **Marts** (estruturas de consumo) são a ponta da camada curada: um mart representa uma entidade ou assunto de negócio em uma granularidade única. A camada intermediária entre tratado e mart existe só para simplificar junções e isolar lógica complexa e **não é exposta a consumidores**.

Resolvem o problema de **acoplar três preocupações que mudam em ritmos diferentes**: a origem (muda sem aviso), a limpeza técnica (muda raramente) e o significado de negócio (muda por decisão). Separá-las em camadas localiza o impacto de cada mudança e permite reconstruir qualquer camada a partir da anterior. A relação com a ordem das operações (transformar antes ou depois de carregar) está em [./03-etl-versus-elt-e-transformacao.md](./03-etl-versus-elt-e-transformacao.md); a forma de trazer o dado até a camada bruta está em [./02-ingestao-de-dados.md](./02-ingestao-de-dados.md).

## Regras

1. **DEVE** definir, para cada camada, por escrito: finalidade, garantias, transformações permitidas e proibidas, leitores permitidos e responsável. Porque: camada sem contrato vira pasta; consumidores passam a assumir garantias que ninguém oferece.
2. **DEVE** manter a camada bruta como cópia fiel da origem, **somente de acréscimo** (sem atualização nem exclusão no lugar), com metadados de carga (identificador do lote, instante de ingestão, origem, nome do arquivo ou posição no log). Exceção: eliminação por direito do titular ou fim de prazo, feita por descarte de chave por titular, carga esquecível ou regravação das partições afetadas com expiração dos instantâneos dentro do prazo do pedido (ver [propagação da exclusão e eliminação definitiva](../ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva.md)). O reprocessamento aplica antes o registro de eliminações, para não trazer de volta o que foi eliminado. Porque: ela é a única base para auditoria, correção de erros de transformação e reprocessamento.
3. **DEVE** aplicar na camada bruta, no máximo, mudanças que não alterem o significado: envelope de metadados, particionamento por data de ingestão, compactação. Tipos fracos (texto, semiestruturado) são aceitáveis. Porque: qualquer correção ou coerção na entrada destrói a prova do que a origem enviou e pode rejeitar dado que depois seria útil.
4. **DEVE** definir um prazo de retenção explícito para o bruto, decidido por exigência de auditoria, custo e necessidade de reprocessamento histórico, e registrá-lo como política. Porque: "para sempre" e "sem decisão" têm o mesmo efeito, custo crescente sem dono. A política de retenção e expurgo em si está em [../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/).
5. **DEVE** tornar cada camada **reconstruível** a partir da anterior por código determinístico e reexecutável (mesma entrada, mesma saída). Porque: sem isso, correções e preenchimentos retroativos viram intervenção manual; veja [./07-backfill-e-reprocessamento.md](./07-backfill-e-reprocessamento.md).
6. **DEVE** restringir a leitura da camada bruta a processos de promoção e a um grupo pequeno de operação e auditoria, e **proibir consumo analítico direto** dela e de qualquer camada intermediária. Porque: quem lê uma camada interna passa a depender do seu formato, e cada ajuste interno vira quebra de consumidor.
7. **DEVE** aplicar na camada tratada apenas transformações **técnicas e independentes de domínio**: renomear colunas para um padrão, converter tipos, normalizar fusos e unidades, tratar nulos e sentinelas, remover duplicatas, decodificar campos, conformar chaves. Porque: isso é necessário para todo consumidor, então deve ser feito uma vez, no ponto mais baixo.
8. **DEVE** manter, na camada tratada, **correspondência um para um** com cada tabela ou entidade da origem e a **granularidade original**. Junções entre fontes e agregações não acontecem aqui. Porque: junção cria acoplamento e computação duplicada; agregação muda a granularidade e descarta detalhe que se pode precisar depois. Exceção controlada: reunir fontes simétricas (mesma estrutura, várias instâncias) ou anexar uma tabela de exclusões, em uma subcamada de base identificada.
9. **DEVE** concentrar a **regra de negócio** (definições de métrica, classificações de domínio, junção entre entidades, histórico dimensional) na transição para a camada curada, em um único ponto de definição por conceito. Porque: a mesma regra escrita em vários marts diverge e produz números diferentes para a mesma pergunta; veja [./22-camada-semantica-e-consumo-analitico.md](./22-camada-semantica-e-consumo-analitico.md).
10. **DEVE** tratar os dados que falham em verificação na promoção com um destino explícito (quarentena com motivo, contagem e alerta), nunca descartá-los em silêncio nem bloquear a camada toda sem decisão. Porque: perda silenciosa é invisível; veja [./16-qualidade-de-dados.md](./16-qualidade-de-dados.md).
11. **DEVE** promover dados entre camadas apenas por **processo automatizado e versionado** com checagens de entrada e saída (contagem de linhas, esquema, chaves únicas, frescor). Escrita manual em camada curada é proibida. Porque: promoção manual quebra reprodutibilidade e rastreabilidade.
12. **DEVE** publicar a camada curada com **contrato** (esquema, significado, granularidade, frescor, responsável, política de mudança) e tratá-la como a única interface para consumidores. Porque: o contrato é o que permite refatorar camadas internas sem quebrar ninguém; veja [./19-contratos-de-dados.md](./19-contratos-de-dados.md).
13. **DEVE** rastrear em cada linha das camadas tratada e curada a origem (lote e instante de carga) ou fornecer a linhagem por coluna e tabela. Porque: depurar um número errado exige chegar à linha bruta que o gerou.
14. **DEVERIA** adotar convenção de nomes que revele a camada e a origem: um prefixo ou esquema por camada (por exemplo `bruto_`, `tratado_`, `curado_` ou esquemas separados), subpastas por **sistema de origem** nas camadas bruta e tratada e por **área de negócio** na curada; padrão `<origem>__<entidade_no_plural>` na tratada; nomes de entidade em português simples na curada, sem sufixo de equipe. Porque: o nome é a primeira fiscalização de quem pode ler o quê.
15. **DEVERIA** separar camadas por permissão de acesso (esquemas, buckets ou projetos distintos com papéis distintos) e não apenas por convenção de nome. Porque: convenção sem controle de acesso é desrespeitada na primeira urgência.
16. **DEVERIA** materializar a camada tratada como visão (quando o custo permitir) ou tabela barata de reconstruir; a curada, como visão no início, tabela quando a consulta ficar lenta e incremental só quando a construção da tabela for o gargalo. Porque: complexidade incremental sem necessidade custa mais que reprocessar.
17. **DEVERIA** começar com o **menor número de camadas** que preserve as garantias acima (em geral três: bruta, tratada, curada) e acrescentar uma só quando houver critério distinto que a justifique (por exemplo, zona exploratória com governança própria, ou camada intermediária por complexidade de junção). Porque: cada camada acrescenta armazenamento, latência, código e um ponto de falha.
18. **DEVERIA** manter a camada intermediária (junções de 4 a 6 entradas, mudança de granularidade, isolamento de lógica complexa) com **várias entradas e preferencialmente uma saída**, e fora da área de consumo. Porque: muitas saídas de um nó intermediário indicam lógica de negócio que devia estar na curada ou em uma camada compartilhada.
19. **EVITAR** que um mart dependa de outro mart como hábito. Dependência pontual para reaproveitar um cálculo caro é aceitável; cadeias e ciclos não. Porque: marts viram fonte uns dos outros e a ordem de construção vira frágil.
20. **EVITAR** criar o mesmo conceito por equipe (por exemplo, "pedidos_financeiro" e "pedidos_marketing"). Se a lógica difere de fato, dê outro nome ao conceito. Porque: duplicar o conceito duplica a verdade.
21. **EVITAR** duplicar dados entre camadas só para fazer um caso de uso funcionar. Porque: a cópia diverge e vira camada paralela não governada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A origem é instável, sem contrato ou com histórico que não se reobtém | Preservar bruto completo, sem coerção de tipo, com retenção longa | Retenção curta no bruto, se a origem permitir reextração fiel |
| O dado só chega por arquivo ou lote | Área de pouso com ciclo curto, depois promoção ao bruto | Escrever direto no bruto |
| Há dado pessoal ou sensível | Aplicar mascaramento ou tokenização **na promoção ao tratado**, restringir o bruto a papel mínimo e dimensionar o prazo do bruto pelo menor período aceitável | Papéis de leitura normais na curada |
| Uma limpeza ou conversão será necessária a todos os consumidores | Fazer na camada tratada, uma vez | Fazer na camada curada, no mart que a usa |
| Há junção entre entidades, métrica de negócio ou classificação de domínio | Fazer na transição para a curada, em um ponto único | Na tratada nunca |
| Mais de 4 a 6 entradas em um mart ou lógica difícil de depurar | Criar modelo intermediário por área de negócio | Manter a junção no mart |
| Consumidores precisam de dado sem aguardar modelagem (exploração) | Zona exploratória separada, com governança e prazo próprios, ou acesso controlado à tratada | Obrigar uso da curada |
| Equipe pequena, poucos domínios, uma fonte | Três camadas, o mínimo de estrutura, sem intermediária formal | Subdividir por domínio e origem conforme o número de marts passar de cerca de 10 |
| Precisa de histórico completo e auditável de várias fontes com mudança frequente de esquema | Considerar modelagem em cofre de dados entre tratada e marts, com camada de negócio opcional | Modelo dimensional direto da tratada |
| Marts pesados ou com SLA de consulta | Materializar como tabela, particionar; agregados para os consumos frequentes | Visão |
| A mesma tabela tratada é pedida por consumidores externos à equipe | Promovê-la à curada com contrato (pode ser quase idêntica) | Recusar acesso direto |
| Preciso corrigir um erro de regra de negócio | Reprocessar da tratada (ou da bruta, se o erro for de limpeza) para a curada | Nunca editar a curada à mão |

> Nota (posição minoritária): parte da literatura recente trata a camada bruta como **não imutável**, só acrescentada e com histórico retido. Adote "imutável por padrão", com a eliminação obrigatória da regra 2 como única exceção, documentada e auditada, e não "mutável por conveniência".

> Nota (posição minoritária): a tradição de data warehouse mais rígida defende a área de preparação como **totalmente fechada** a usuários; a prática de lago aberto permite leitura da camada tratada. A recomendação aqui é o meio-termo: bruto fechado; tratado só para engenharia e exploração controlada; consumo só pela curada.

> Nota (posição minoritária): alguns autores recomendam **muitas zonas** (pouso, bruta, padronizada, refinada, exploratória, consumo). A posição dominante em guias práticos é começar pequeno e acrescentar zona só com critério distinto; zonas em excesso prejudicam a interoperabilidade e duplicam dados.

## Checklist

**Ao planejar**

- [ ] Cada camada tem contrato escrito: finalidade, garantias, transformações permitidas, leitores, responsável.
- [ ] O número de camadas é o mínimo que satisfaz as garantias; cada camada extra tem justificativa registrada.
- [ ] A convenção de nomes mostra camada e origem; a separação é reforçada por permissão de acesso.
- [ ] O bruto é só de acréscimo, tem metadados de carga e política de retenção definida e aprovada.
- [ ] Existe tratamento para dado sensível (mascaramento na promoção ao tratado, acesso mínimo ao bruto) e mecanismo de eliminação por titular que alcança o bruto e seus instantâneos.
- [ ] A regra de promoção entre camadas está definida: quem executa, quais verificações, o que acontece em falha.
- [ ] Está decidido onde ficam limpeza (tratada), conformação de chaves (tratada), regra de negócio (curada) e histórico dimensional (curada).
- [ ] A camada curada tem contrato e é a única exposta a consumidores.
- [ ] Reprocessamento de cada camada a partir da anterior foi desenhado e testado.

**Ao revisar**

- [ ] Nenhum consumidor (painel, aplicação, notebook de produção) lê bruto, tratado ou intermediário.
- [ ] Nenhuma junção entre fontes nem agregação na camada tratada.
- [ ] Nenhuma regra de negócio na camada tratada; nenhuma coerção destrutiva no bruto.
- [ ] Cada conceito de negócio é definido em um só lugar.
- [ ] Linhas rejeitadas vão para quarentena com motivo e alerta, não somem.
- [ ] Nenhuma escrita manual em camada curada ou tratada.
- [ ] Os marts não formam cadeia ou ciclo entre si; os modelos intermediários não têm muitas saídas.
- [ ] Permissões correspondem à tabela de leitores permitidos.
- [ ] Retenção do bruto está aplicada, não só documentada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Painéis e aplicações leem a camada tratada ou intermediária | Promover o que é necessário à curada com contrato; revogar leitura |
| Dado é limpo e corrigido na entrada do bruto, sem cópia fiel | Reingerir sem alterar; mover a limpeza para a promoção ao tratado |
| Tabelas do bruto são atualizadas ou apagadas no lugar | Restaurar acréscimo apenas; exceção só para eliminação obrigatória, por processo auditado (regra 2) |
| Regra de negócio espalhada em vários marts com resultados diferentes | Centralizar na camada curada ou na camada semântica; um ponto de definição por conceito |
| Camada tratada com junções e agregações | Mover para intermediário ou curada; manter a tratada uma a uma com a origem |
| Seis ou mais camadas com nomes parecidos e cópias entre elas | Colapsar para o mínimo; remover cópias sem consumidor; registrar critério de cada camada que fica |
| Camada "prata" que ninguém sabe se já tem regra de negócio | Escrever o contrato e auditar o código contra ele |
| Mesmo conceito por equipe (`vendas_equipe_a`, `vendas_equipe_b`) | Unificar, ou nomear conceitos realmente diferentes com nomes distintos |
| Bruto sem política de retenção e sem custo monitorado | Definir prazo, aplicar expurgo, medir volume por origem |
| Dado sensível em claro em todas as camadas | Mascarar/tokenizar na promoção ao tratado; restringir leitura do bruto |
| Pipeline que lê direto da origem e escreve na curada, pulando camadas | Passar por bruto e tratado; exceção só com justificativa |
| Marts que dependem de marts em cadeia com ciclos | Extrair a parte comum para intermediário ou curada compartilhada |
| Correção feita à mão numa tabela curada para "salvar" um relatório | Corrigir a causa na transformação e reprocessar; bloquear escrita manual |
| Consumidores de sistemas externos exigem acesso à camada tratada "temporariamente" | Recusar; criar mart com contrato (relatório apontando para staging "só por hoje" vira permanente) |

## Exemplo agnóstico

Fluxo de pedidos de uma origem transacional até um mart de consumo.

```text
ORIGEM: tabela pedidos (id, cliente, valor_centavos, moeda, criado_em_texto, status_codigo)

[ pouso ]  lote_2026-12-02_0300.arquivo            -- ciclo de vida curto, só processo de ingestão

[ bruto ]  esquema bruto_origem_a
  tabela pedidos
    payload_original   (cópia fiel, tipos fracos)
    lote_id, ingerido_em, arquivo_origem           -- metadados de carga
  regras: só INSERT, salvo eliminação obrigatória; nenhum leitor analítico; retenção N meses

[ tratado ] esquema tratado_origem_a
  tabela origem_a__pedidos                          -- 1 para 1 com a origem, mesma granularidade
    pedido_id       = cast(payload.id)
    cliente_id      = cast(payload.cliente)
    valor_centavos  = cast(payload.valor_centavos as inteiro)   -- nunca dividir: a divisão pode virar ponto flutuante
    moeda           = payload.moeda
    criado_em       = parse_utc(payload.criado_em_texto)
    status_codigo   = payload.status_codigo         -- sem tradução de negócio
    lote_id, ingerido_em
  regras: dedupe por (pedido_id, versão mais recente); sem junção; sem agregação
  falha de verificação -> tabela quarentena_origem_a__pedidos (motivo, lote_id)

[ intermediário ] esquema interno_financeiro        -- sem leitura de consumidores
  int_itens_somados_por_pedido = agregação de itens_tratados por pedido_id
  int_pedidos_com_pagamentos   = junção de 3 entradas tratadas

[ curado ] esquema curado_vendas
  tabela pedidos   (granularidade: 1 linha por pedido)
    pedido_id, cliente_id, criado_em
    status_negocio  = traduzir(status_codigo)       -- regra de negócio, definida AQUI uma vez
    valor_total_centavos, moeda, quantidade_itens, eh_pedido_pago
  contrato: esquema, significado, frescor <= 2h, responsável, aviso de mudança

CONSUMIDORES: leem somente curado_vendas.*
PROMOÇÃO: bruto -> tratado -> curado por tarefas determinísticas e reexecutáveis;
          cada passo verifica contagem, unicidade de pedido_id, esquema e frescor.
```

## Referências

**Livros**

- Danil Zburivsky e Lynda Partner, *Designing Cloud Data Platforms*, cap. 3 (zonas e camadas de uma plataforma em nuvem) — https://www.oreilly.com/library/view/designing-cloud-data/9781617296444/OEBPS/Text/ch03.htm — (não aberto: página negou acesso; citado por conhecimento consolidado, capítulo 3) — embasa: separação em zonas landing, raw, clean e curated; confirmado por fontes abertas abaixo (zonas de lago, medalhão).
- Dan Linstedt e Michael Olschimke, *Building a Scalable Data Warehouse with Data Vault 2.0*, cap. 11 (preparação), 12 (carga do cofre bruto), 13–14 (negócio e marts) — https://shop.elsevier.com/books/building-a-scalable-data-warehouse-with-data-vault-2-0/linstedt/978-0-12-802510-9 — embasa: sumário oficial usado para a sequência preparação, cofre bruto, cofre de negócio, mart de informação e limpeza da preparação após carga.
- Ralph Kimball e Margy Ross, *The Data Warehouse Toolkit*, e Kimball et al., *The Data Warehouse ETL Toolkit*, cap. 2 (estruturas de dados do ETL) — (não aberto: citado por conhecimento consolidado, capítulo 2 do ETL Toolkit) — embasa: área de preparação fechada a clientes finais, confirmada pelo artigo aberto do Kimball Group abaixo.
- W. H. Inmon, *Building the Data Warehouse* — (não aberto: citado por conhecimento consolidado) — embasa: o warehouse como camada integrada e conformada entre sistemas operacionais e consumo; posição dominante coincidente com a separação tratado versus curado.

**Artigos/papers**

- Kimball Group, artigo sobre a área de preparação (cozinha do restaurante) — https://www.kimballgroup.com/?p=15324 — embasa: preparação fechada a clientes finais e motivos (disponibilidade, segurança, índices, conflito entre consulta e limpeza).
- Wikipedia, "Staging (data)" — https://en.wikipedia.org/wiki/Staging_(data) — embasa: área de preparação transitória versus persistente, funções (consolidação, detecção de mudança, limpeza, arquivo).

**Blogs**

- Capital One Tech, "Data lake architecture: zones explained" — https://www.capitalone.com/tech/cloud/data-lake-zones/ — embasa: zonas pouso, padronizada, consumo, exploratória; conselho de começar com poucas zonas e não duplicar dados entre zonas.
- Red Gate (Simple Talk), "Data Vault series: the Business Vault" — https://www.red-gate.com/blog/data-vault-series-the-business-data-vault/ — embasa: regras de negócio aplicadas uma vez em camada aditiva opcional e usuários consultando marts em vez da camada de negócio.

**Sites/guias de referência**

- Documentação do dbt, guia de estrutura de projeto, visão geral — https://docs.getdbt.com/best-practices/how-we-structure/1-guide-overview — embasa: staging, intermediate e marts; de orientado à origem para orientado ao negócio.
- Documentação do dbt, camada de staging — https://docs.getdbt.com/best-practices/how-we-structure/2-staging — embasa: correspondência 1 para 1 com a fonte, transformações permitidas (renomear, converter, cálculos simples), sem junção nem agregação, pastas por origem, nomes `stg_<origem>__<entidade>`, materialização como visão, modelos de base como exceção.
- Documentação do dbt, camada intermediária — https://docs.getdbt.com/best-practices/how-we-structure/3-intermediate — embasa: junção de 4 a 6 entradas, mudança de granularidade, isolamento de lógica, agrupamento por área de negócio, não exposta a usuários finais, várias entradas e poucas saídas.
- Documentação do dbt, camada de marts — https://docs.getdbt.com/best-practices/how-we-structure/4-marts — embasa: um mart por entidade em granularidade única, não duplicar conceito por equipe, materialização progressiva, marts dependentes com cautela.
- Documentação do Databricks, arquitetura medalhão — https://docs.databricks.com/aws/en/lakehouse/medallion — embasa: camadas bronze, prata e ouro, validação mínima no bruto, consumidores por camada, "multi-hop".
- AWS, guia de arquitetura lógica de plataformas analíticas centradas em lago — https://docs.aws.amazon.com/whitepapers/latest/aws-serverless-data-analytics-pipeline/logical-architecture-of-modern-data-lake-centric-analytics-platforms.html — embasa: apenas a nomenclatura bruta, curada e consumo; a página aberta devolveu conteúdo mínimo e a descrição detalhada não foi confirmada nela.
