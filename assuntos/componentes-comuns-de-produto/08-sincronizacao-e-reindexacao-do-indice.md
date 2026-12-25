---
assunto: componentes-comuns-de-produto
topico: sincronizacao-e-reindexacao-do-indice
resumo: "Como manter o índice de busca, que é dado derivado, fiel à fonte da verdade: propagação por log de mudanças, versão contra regressão, atraso, exclusões, desnormalização, reconstrução sem parada e reparo de divergência."
quando_ler: "ao projetar como o índice de busca recebe dados do banco, ao planejar uma reindexação ou mudança de mapeamento, ou ao investigar documento ausente, velho ou fantasma na busca"
relacionados: [componentes-comuns-de-produto/06-fundamentos-de-busca-textual, componentes-comuns-de-produto/07-relevancia-e-avaliacao-de-busca, componentes-comuns-de-produto/09-recursos-de-experiencia-de-busca, banco-de-dados/23-cdc-captura-de-mudancas, banco-de-dados/06-desnormalizacao-consciente, sistemas-distribuidos-e-consistencia, mensageria-e-processamento-assincrono]
---
# Sincronização do índice com a fonte da verdade e reindexação

## Conceitos

**Índice como dado derivado.** O índice de busca é uma estrutura redundante calculada a partir da fonte da verdade (o banco transacional). Pode ser descartado e reconstruído sem perda de informação. Toda a disciplina deste tópico decorre disso: a fonte manda, o índice obedece, e deve existir sempre um caminho para recriá-lo do zero.

**Três famílias de propagação.**

- **Escrita dupla:** o código da aplicação grava no banco e, em seguida, no índice. Não há transação que cubra os dois sistemas.
- **Propagação por registro de mudanças:** a aplicação grava só no banco; as mudanças confirmadas são lidas (do log de transações, de uma tabela de eventos transacional ou de um log de eventos) e aplicadas ao índice por um consumidor.
- **Indexação em lote periódica:** um job varre a fonte (inteira ou por marca d'água de atualização) e regrava o índice.

**Por que a escrita dupla diverge.** Há dois modos de falha independentes. (1) Falha parcial: o banco confirma e o processo cai, ou a chamada ao índice falha, antes do segundo passo; o índice nunca recebe a mudança. Inverter a ordem apenas troca qual lado fica errado. (2) Corrida de ordem: dois escritores concorrentes podem aplicar suas atualizações ao banco numa ordem e ao índice em outra, e o índice termina com o valor perdedor. Nenhum tratamento de erro na aplicação elimina isso, porque o problema é ausência de ordem total e de atomicidade entre sistemas.

**Atraso de indexação.** Mecanismos de busca tornam documentos pesquisáveis em ciclos de atualização (segundos), e a propagação assíncrona soma o atraso do consumidor. O índice é, portanto, eventualmente consistente com a fonte. Documento recém-gravado pode não aparecer; documento excluído pode ainda aparecer.

**Versão e ordem.** Cada escrita no índice carrega uma versão monotônica derivada da fonte (número de versão da linha, posição no log, carimbo de atualização com resolução suficiente). O índice aceita a escrita só se a versão for maior que a armazenada. Isso torna a aplicação idempotente e imune a reordenação e a reentrega.

**Documento desnormalizado.** O documento de busca costuma reunir campos de várias entidades (item, autor, categoria, permissões). Mudar a entidade pai exige atualizar todos os documentos que a embutem (atualização em cascata). Ver [desnormalização consciente](../banco-de-dados/06-desnormalizacao-consciente.md).

**Geração de índice e apelido.** Reconstrução sem parada usa índices físicos versionados (geração N, N+1) e um nome lógico (apelido) que aponta para a geração ativa. A leitura sempre usa o apelido; a troca é uma operação atômica de reapontamento.

**Fora do escopo (ver irmãos).** O mecanismo de captura de mudanças está em [CDC](../banco-de-dados/23-cdc-captura-de-mudancas.md). Outbox e garantias de consistência estão em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Transporte e entrega de mensagens estão em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/). Backfill de schema está em [migrations de schema](../banco-de-dados/15-migrations-de-schema.md). Este tópico trata do que o consumidor do índice deve fazer com essas entregas.

## Regras

1. **DEVE** tratar o índice como derivado e manter um procedimento testado de reconstrução completa a partir da fonte. Porque: sem ele, qualquer corrupção, bug de mapeamento ou perda de evento vira incidente sem saída.
2. **DEVE** evitar escrita dupla direta (banco e índice na mesma requisição, sem mecanismo de reparo) em produção onde a busca importa. Porque: falha parcial e corrida de ordem produzem divergência silenciosa e permanente.
3. **DEVE** propagar mudanças a partir de um registro ordenado e durável derivado do commit do banco (log de transações, outbox transacional ou log de eventos), com o consumidor lendo só dados confirmados. Porque: o commit passa a ser o único ponto de verdade, e a ordem vem do log.
4. **DEVE** gravar no índice com versão externa monotônica vinda da fonte e rejeitar versão menor ou igual à armazenada. A versão **DEVE** cobrir tudo o que entra no documento, inclusive campos de entidades pai. Porque: garante idempotência e impede que evento atrasado, reentrega ou backfill sobrescreva dado mais novo.
5. **DEVE** indexar o estado atual lido da fonte (ou o evento completo com versão), não deltas parciais cuja ordem importe. Porque: estado completo com versão é idempotente; delta parcial reordenado corrompe o documento.
6. **DEVE** propagar exclusões como evento próprio, com versão, e tratar a exclusão como lápide (marcador com versão) durante janelas de reconstrução. Porque: exclusão sem versão pode ser desfeita por um backfill ou evento antigo que recria o documento.
7. **DEVE** fazer o consumidor do índice idempotente e tolerante a reentrega e a reordenação limitada. Porque: entrega ao-menos-uma-vez é o padrão realista.
8. **DEVE** montar reconstruções em um índice novo, fora do caminho de leitura, e só promover após validação. Porque: o índice em serviço nunca fica em estado parcial.
9. **DEVE** durante a reconstrução manter as escritas correntes chegando ao índice novo (ou reprocessar o log a partir de um ponto anterior ao início da cópia), e fazer a carga histórica nunca sobrescrever dado mais novo (criar só se ausente, ou versão externa). Porque: escritas concorrentes à cópia se perdem de outro modo.
10. **DEVE** apontar leituras e escritas por apelido lógico, nunca pelo nome físico da geração. Porque: a troca de geração fica atômica e reversível sem mudar a aplicação.
11. **DEVE** definir o mapeamento (tipos, analisadores) do índice novo explicitamente antes da cópia, pois a cópia entre índices não herda configuração. Porque: mapeamento inferido pode diferir e quebrar a relevância.
12. **DEVE** executar verificação periódica de divergência (contagem, somas de controle por faixa, amostragem comparando versões) e reparo automático ou semiautomático. Porque: nenhum canal de propagação é perfeito; o reparo é a rede de segurança.
13. **DEVERIA** guardar a "geração ativa" como dado numa tabela da fonte transacional quando a troca do apelido precisar ser coerente com o resto do sistema, e promover por atualização condicional (geração lida ainda é a atual). Porque: troca de apelido é atômica dentro do mecanismo de busca, mas não em relação ao banco; um processo zumbi ou uma queda entre os dois passos deixa os dois discordando.
14. **DEVERIA** manter a geração anterior por um período de carência após a promoção. Porque: permite reversão imediata.
15. **DEVERIA** mover o carimbo de progresso do consumidor (marca d'água) só até a posição mais antiga de transação ainda aberta, ou ordenar o feed por posição de commit. Porque: identificadores atribuídos antes do commit podem ser pulados para sempre.
16. **DEVERIA** oferecer, onde a experiência exigir, leitura das próprias escritas para o autor (ver Decisões), em vez de tentar tornar o índice síncrono para todos. Porque: custo de consistência forte no índice é alto e desnecessário para a maioria dos leitores.
17. **DEVERIA** mover para o documento de busca só o que a busca precisa (campos pesquisáveis, filtros, ordenação, exibição mínima) e buscar o restante na fonte pelos identificadores retornados. Porque: reduz o raio de atualização em cascata e o volume reindexado.
18. **EVITAR** reindexar tudo para corrigir um subconjunto. Porque: reindexação por faixa de identificadores ou por entidade é mais barata e mais segura.
19. **EVITAR** usar o índice como fonte de leitura para fluxos que exigem consistência (checagem de permissão final, saldo, estado de pedido). Porque: pode estar atrasado; o índice filtra candidatos, a fonte autoriza.
20. **EVITAR** versão de tempo de relógio de parede sem tratamento de empate e deriva. Porque: relógios divergem entre nós e colisões regridem documentos; prefira versão de linha ou posição de log.
21. **EVITAR** troca de apelido sem verificação prévia da nova geração. Porque: promover índice incompleto equivale a perder dados para o usuário.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Busca é central e consistência importa | Propagação por log de mudanças ou outbox, consumidor idempotente com versão | Lote periódico, se atraso de minutos a horas for aceitável |
| Catálogo pequeno, atualização rara, tolerância a atraso alta | Lote periódico por marca d'água, mais reconstrução completa agendada | Log de mudanças |
| Equipe sem plataforma de log/CDC e prazo curto | Escrita dupla só como etapa inicial, com varredura de reconciliação e plano de migração | Log de mudanças desde o início |
| Autor precisa ver o que acabou de gravar | Ler do banco na tela pós-gravação (otimista), ou forçar atualização/aguardar visibilidade só nessa operação | Aceitar atraso e comunicar na interface |
| Usuário exclui conteúdo sensível ou jurídico | Exclusão síncrona no índice com espera de confirmação, mais filtro de visibilidade na leitura pela fonte | Exclusão por evento assíncrono |
| Mudança de campo da entidade pai afeta muitos documentos | Evento de mudança do pai dispara reindexação em lote dos filhos por identificador, com fila e limitação de taxa | Se poucos filhos, atualizar na hora |
| Pai muda com muita frequência e filhos são muitos | Não desnormalizar o campo: buscar na fonte por identificador após a busca | Desnormalizar |
| Mudança de mapeamento incompatível ou de analisador | Nova geração, cópia, promoção por apelido | Mudança compatível (campo novo): atualização in place seguida de reindexação parcial |
| Carga histórica grande e fonte tolera varredura | Cópia da fonte em blocos com checkpoint, escrita só-se-ausente/versionada, mais log reprocessado de antes do início | Cópia do índice antigo para o novo, apenas se o conteúdo do documento não mudar |
| Cópia entre índices demora demais | Gerar dados offline (snapshot do lake) e restaurar, depois recuperar o delta pelo log | Cópia direta com paralelismo |
| Preciso pausar o consumo durante reconstrução | Manter o consumidor ativo gravando nas duas gerações até a promoção | Gravar o delta em área temporária e fundir depois |
| Divergência detectada | Reindexar apenas o identificador/faixa afetado a partir da fonte | Reconstrução completa se divergência for ampla |

> Nota (posição minoritária): parte dos praticantes aceita escrita dupla com reconciliação periódica como solução permanente em sistemas pequenos, por evitar nova infraestrutura. A posição dominante é tratar a reconciliação como rede de segurança de um fluxo por log, não como substituta dele. Outra divergência: reconstruir a partir de cópia do índice antigo (rápido, mas herda erros) versus a partir da fonte (lento, mas autoritativo); a recomendação aqui é a fonte sempre que o conteúdo do documento mudou.

> Nota (posição minoritária): alguns defendem garantir a ordem por versão do próprio banco e não por log; ambos funcionam desde que a versão seja monotônica por documento. O essencial é que exista uma ordem derivada do commit.

## Checklist

**Ao planejar**

- [ ] A fonte da verdade e o índice estão declarados: o índice é reconstruível?
- [ ] Existe canal de propagação ordenado derivado do commit (log, outbox)? Sem escrita dupla direta?
- [ ] Cada documento tem versão monotônica vinda da fonte e o índice rejeita versão menor ou igual?
- [ ] Exclusões viajam como eventos versionados e há tratamento de lápide durante reconstrução?
- [ ] O atraso aceitável (objetivo de frescor) está definido e medido?
- [ ] Quais telas exigem leitura das próprias escritas? Como serão atendidas?
- [ ] Mapa de dependências: que entidades pai estão embutidas em quais documentos? Quem dispara a cascata?
- [ ] Apelidos de leitura e escrita definidos; índices físicos com geração no nome.
- [ ] Procedimento de reconstrução completa sem parada escrito, ensaiado e com estimativa de duração.
- [ ] Plano de reversão (geração anterior retida) e critério de promoção (contagem, amostra, comparação).
- [ ] Rotina de verificação de divergência e de reparo definida, com frequência e alerta.

**Ao revisar**

- [ ] Nenhum caminho de aplicação grava no índice e no banco sem passar pelo canal derivado do commit.
- [ ] O consumidor é idempotente; reentrega e reordenação não regridem documentos.
- [ ] A marca d'água do consumidor não ultrapassa transações abertas.
- [ ] Reindexação não sobrescreve dado mais novo (versão externa ou só-se-ausente).
- [ ] Exclusão feita durante a reconstrução não ressuscita.
- [ ] O novo índice tem mapeamento explícito e foi validado antes da troca.
- [ ] A troca de geração é atômica e há limpeza da geração antiga só após a carência.
- [ ] Métricas: atraso do consumidor, tamanho da fila, erros de indexação, divergência encontrada e reparada.
- [ ] Filas de reindexação em cascata têm limitação de taxa e deduplicação por documento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Código de requisição faz `salvar(banco)` seguido de `indexar(busca)` | Gravar só no banco; propagar por log/outbox para o consumidor |
| Documento some ou fica velho após erro transitório do índice, sem alerta | Fila com reentrega e fila de mensagens mortas, mais reconciliação |
| Documento novo regride para valor antigo depois de pico de tráfego | Versão externa monotônica e rejeição de versão menor ou igual |
| Item excluído reaparece na busca após reindexação | Lápides versionadas e reprocessamento do log; a carga histórica lê só o que existe, e o log aplica a exclusão |
| Reindexação completa fora do ar ou com resultados parciais para o usuário | Índice novo ao lado, promoção atômica por apelido |
| Reindexação perde as escritas feitas durante a cópia | Escritas correntes também no novo índice, ou reprocessar o log a partir de antes da cópia; cópia só-se-ausente |
| Índice novo com relevância pior após reconstrução | Mapeamento explícito e comparação de avaliação de busca antes de promover |
| Mudança de nome do pai exige varrer o índice inteiro | Índice reverso pai-para-filhos na fonte; reindexar só os filhos afetados |
| Evento de mudança do pai dispara milhares de gravações imediatas | Fila com agrupamento por documento, limitação de taxa e prioridade |
| Janela de transação longa faz eventos serem "pulados" pelo consumidor | Marca d'água atrás da transação aberta mais antiga; reconciliação periódica |
| Ninguém sabe se o índice bate com o banco | Verificação de divergência agendada, com métrica e alerta |
| Usuário grava, busca e não vê o próprio item, abre chamado | Leitura das próprias escritas na tela pós-gravação, ou atualização forçada nessa operação |
| Nome físico do índice codificado na aplicação | Apelido lógico |
| Troca de geração e registro "qual é a ativa" gravados em lugares diferentes, sem coerência | Ponteiro único de geração ativa com atualização condicional; leitores resolvem em tempo de consulta |

## Exemplo agnóstico

**Documento e versão.** O documento junta dados de várias entidades (item, autor, categoria), então a versão do item não basta: quando só a categoria muda, ela não sobe e a gravação seria recusada. A `versao` do documento é a posição, na ordem de commit da fonte, do evento que disparou a montagem, seja do item ou do pai. Ela vale desde que a leitura já enxergue essa posição.

```
documento_busca {
  id, versao, conteudo_hash, excluido(bool),
  titulo, corpo, autor_nome, categoria_nome, visibilidade[]
}
```

**Consumidor do log (idempotente, versionado).**

```
para cada evento do log, em ordem por partição(id):
    estado = fonte.ler(evento.id)                 # item, autor e categoria em um só snapshot
    se a leitura ainda não alcançou evento.posicao (réplica atrasada):
        reler do primário ou reenfileirar; não avançar a marca d'água
    se estado inexistente:
        doc = { id, versao: evento.posicao, excluido: true }   # lápide
    senão:
        doc = montar_documento(estado)            # inclui campos desnormalizados
        doc.versao = evento.posicao               # evento do item ou da cascata
    indice.gravar(doc, regra = "aceitar se doc.versao > armazenada.versao")
    avancar_marca_dagua(min(evento.posicao, posicao_transacao_aberta_mais_antiga))
```

A lápide é removida fisicamente por rotina própria, depois de tempo maior que o maior atraso possível do consumidor e de qualquer reconstrução em curso.

**Cascata de entidade pai.**

```
ao mudar categoria C:
    ids = fonte.listar_ids_por_categoria(C)
    para cada bloco de ids:
        enfileirar(reindexar, bloco, posicao = posicao do evento de C, deduplicar_por = id, mantendo a maior posicao)
                                                            # usa o mesmo consumidor
```

**Reconstrução sem parada.**

```
1. nova = criar_indice("itens_v" + (N+1), mapeamento_explicito)
2. T0 = posicao_atual_do_log()
3. # as escritas correntes passam a ir também para `nova` (consumidor grava nas duas gerações)
4. para cada bloco de ids da fonte (com checkpoint):
       p = posicao_atual_do_log()                             # antes de ler
       docs = montar_documentos(bloco, versao = p)
       nova.gravar(docs, regra = "criar só se ausente")      # nunca sobrescreve mais novo
5. reprocessar_log(a_partir_de = T0 - folga) em `nova`        # com regra de versão
6. validar(nova): contagem por faixa, amostra versão-a-versão, avaliação de busca
7. atomicamente: apelido "itens" aponta para nova; (registrar geração ativa no banco com condição de que a lida ainda é a atual)
8. manter geração N por período de carência; depois descartar
```

**Verificação e reparo.**

```
a cada ciclo, para cada faixa de ids:
    p = posicao_atual_do_log()               # antes de ler a fonte
    h_fonte  = hash(ids e conteudo_hash dos documentos montados agora da fonte(faixa))
    h_indice = hash(ids e conteudo_hash no índice(faixa))      # versão igual não prova conteúdo igual
    se h_fonte != h_indice:
        para cada id divergente:
            enfileirar(reindexar, id, posicao = p)   # fonte é a autoridade; p maior que a gravada, então é aceito
        registrar_metrica(divergencia, faixa)
```

**Leitura das próprias escritas.**

```
ao salvar item: resposta inclui o item completo; a tela o exibe/injeta no topo da lista
              (ou: gravação com "aguardar visibilidade" só quando o autor precisa buscar em seguida)
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 11 (Stream Processing: manter sistemas em sincronia, escrita dupla, captura de mudanças, compactação de log) e capítulo 12 (dados derivados, reprocessamento, reconstrução de visões) — https://dataintensive.net/ (apenas página de apresentação do livro aberta; o texto não foi aberto) — (não aberto: citado por conhecimento consolidado) — embasa: índice como dado derivado, falhas da escrita dupla, log como ordem total; confirmado pelo artigo do mesmo autor abaixo.

**Artigos/papers**

- Martin Kleppmann, "Turning the Database Inside-Out with Apache Samza" — https://www.confluent.io/blog/turning-the-database-inside-out-with-apache-samza/ — embasa: índice e cache como dados derivados; corrida de ordem entre escritores em atualização direta; log como fonte única; reconstrução por reprocessamento do log; novas visões ao lado das antigas.
- Andreas Andreakis, Ioannis Papapanagiotou, "DBLog: A Watermark Based Change-Data-Capture Framework" (resumo aberto em arXiv) — https://arxiv.org/abs/2010.12597 — embasa: escrita dupla e transações distribuídas como frágeis; captura por log não tem histórico completo, exigindo leituras de estado em blocos intercaladas com eventos do log, sem travas, com progresso retomável.

**Blogs**

- Ironclad Engineering, "Four ways a zero-downtime reindex can betray you" — https://ironcladapp.com/resources/articles/four-ways-a-zero-downtime-reindex-can-betray-you — embasa: nova geração construída ao lado a partir do mesmo feed ordenado, exclusão aguardando confirmação, marca d'água atrás de transações abertas, ponteiro de geração ativa no banco com atualização condicional, carência antes de apagar a geração antiga.
- Intercom Engineering, "A step-by-step guide to how we upgraded Elasticsearch with no downtime" — https://www.intercom.com/blog/upgrading-elasticsearch — embasa: escrita dupla temporária em dois clusters, exclusão convertida em marca de exclusão durante a migração, carga histórica só-se-ausente para não sobrescrever dado novo, verificação por comparação de leituras antes de trocar.
- Notion Engineering, "Rebuilding Notion's lexical search reindexer" — https://www.notion.com/en-gb/blog/rebuilding-notions-lexical-search-reindexer — embasa: versão externa vinda do pipeline, recuperação do delta por cópia com conflitos tolerados (mais novo vence), reconstrução offline por snapshot, troca atômica de apelidos de escrita, reversão por snapshot anterior.

**Sites/guias de referência**

- Documentação do Elasticsearch, "Aliases" — https://www.elastic.co/guide/en/elasticsearch/reference/current/indices-aliases.html — embasa: troca atômica de apelido (adicionar/remover em uma requisição), índice de escrita do apelido, resposta com erros parciais que deve ser verificada.
- Documentação do Elasticsearch, "Index API" — https://www.elastic.co/guide/en/elasticsearch/reference/current/docs-index_.html — embasa: controle otimista de concorrência, versão externa (aceita só versão maior), atualização/espera de atualização para visibilidade em busca, risco da variante "maior ou igual".
- Documentação do Elasticsearch, "Reindex API" — https://www.elastic.co/guide/en/elasticsearch/reference/current/docs-reindex.html — embasa: cópia entre índices não herda configuração/mapeamento, versão externa preserva a mais nova, modo "criar só se ausente", conflitos abortam por padrão e podem ser tolerados.
