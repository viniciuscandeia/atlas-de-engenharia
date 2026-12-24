---
assunto: banco-de-dados
topico: cdc-captura-de-mudancas
resumo: Como extrair do banco de origem o fluxo ordenado de alterações (preferencialmente lendo o log de transações) e entregá-lo a warehouse, índices de busca, caches e réplicas heterogêneas, com snapshot inicial, garantias, schema e operação.
quando_ler: ao propagar dados de um banco transacional para outros sistemas (warehouse, busca, cache, outro banco), ao escolher entre polling, triggers e leitura de log, ou ao operar um pipeline de captura de mudanças.
relacionados: [banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/15-migrations-de-schema, banco-de-dados/21-oltp-olap-e-armazenamento-colunar, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/24-operacao-e-saude-do-banco]
---
# CDC: captura de mudanças

## Conceitos

**CDC (change data capture)** é o conjunto de técnicas que identifica as inserções, atualizações e remoções confirmadas em um banco (a **origem**) e as entrega, em ordem, como um fluxo de **eventos de mudança** a outros sistemas (os **destinos** ou **consumidores**). O problema que resolve: manter cópias derivadas (warehouse, índice de busca, cache, banco de outro modelo, outro serviço) consistentes com a fonte de verdade sem exigir que a aplicação escreva em todos eles.

**Por que não escrita dupla.** Se a aplicação grava no banco e, separadamente, no destino (dual write), duas falhas são inevitáveis: (a) falha parcial, em que uma escrita tem êxito e a outra não, e (b) corrida, em que dois clientes escrevem a mesma chave e os dois armazenamentos aplicam as escritas em ordens diferentes, divergindo de forma permanente e silenciosa. Transação distribuída entre armazenamentos heterogêneos raramente existe. A alternativa: **uma única origem de verdade** que serializa as escritas, e o log dessa origem como fonte única de ordem para todos os derivados.

**Abordagens de captura**

| Abordagem | Mecanismo | Pontos fortes | Limites |
|---|---|---|---|
| Consulta por coluna de versão/timestamp (query-based) | Polling periódico: `WHERE atualizado_em > :marca` | Simples; sem privilégio especial; funciona em qualquer banco | Não vê remoções (exceto remoção lógica); perde estados intermediários entre polls; exige coluna confiável e indexada; sofre com transações longas que gravam timestamp anterior ao commit; carga de leitura na origem; latência = intervalo de polling |
| Triggers | Gatilho em cada tabela grava a mudança em tabela de log (shadow table) | Vê remoções; captura estado antes/depois; independe do log | Executa na transação de escrita (aumenta latência e contenção); acopla ao schema; manutenção por tabela; a tabela de log também precisa ser drenada e podada |
| Leitura do log de transações (log-based) | Lê o log físico/lógico que o banco já escreve para durabilidade e replicação e decodifica as mudanças | Captura tudo, incluindo remoções e todos os estados intermediários; ordem de commit; overhead baixo na transação; baixa latência; sem alterar a aplicação nem o schema | Depende de recursos do motor (nível de log, slot/posição, privilégios); formato e retenção do log são específicos do motor; DDL geralmente não aparece como evento; exige operação cuidadosa |
| Diff de snapshots | Compara cópias completas periodicamente | Independe de qualquer recurso | Custo proporcional ao volume total; sem ordem nem granularidade |

**Por que a baseada em log é preferida.** O log de transações já é o registro totalmente ordenado e durável de tudo que foi confirmado. Lê-lo não adiciona trabalho à transação de escrita, não perde remoções nem estados intermediários e preserva a ordem de commit. Polling e triggers só são a escolha certa quando o log não é acessível (serviço gerenciado restritivo, motor sem decodificação lógica) ou o volume e a latência tolerados são baixos.

**Log-based em detalhe.** O motor grava o log para recuperação de falha e replicação física, no nível de armazenamento. A **decodificação lógica** traduz esse log para tuplas/linhas de nível de aplicação, por meio de um **plugin de saída** que define o formato. O consumidor se registra por um **slot (ou posição nomeada)**: marcador persistente e durável a prova de falha que registra até onde aquele consumidor já leu e impede o motor de descartar o log ainda necessário. Cada slot pertence a um único banco lógico e tem um único consumidor ativo por vez.

**Formato do evento de mudança.** O formato dominante (envelope) contém:

- **chave**: colunas da chave primária da linha alterada;
- **antes** (`before`): estado da linha antes da mudança (nulo em inserção);
- **depois** (`after`): estado após a mudança (nulo em remoção);
- **operação**: inserção (`c`), atualização (`u`), remoção (`d`), leitura de snapshot (`r`), e opcionalmente truncamento;
- **origem** (`source`): banco, schema, tabela, posição no log, id da transação, indicador de snapshot e timestamp do commit;
- **timestamp de processamento**, distinto do timestamp de commit.

Quanto da imagem "antes" aparece depende da **identidade de réplica** da tabela (o que o motor registra sobre a linha antiga em atualizações e remoções): só a chave (padrão), chave de um índice único escolhido, linha inteira, ou nada. Sem chave nem identidade adequada, atualizações e remoções podem não ser capturáveis.

A imagem "depois" também pode vir incompleta: em motores que guardam valores grandes fora da linha, um valor grande que **não mudou** fica fora do log, e o captador põe um marcador de "valor indisponível" no lugar (exceto com identidade de linha inteira). Gravar o marcador no destino destrói o valor real.

**Tabela × domínio.** O CDC bruto publica **mudanças de armazenamento** (linha X da tabela Y passou de A para B). Eventos de domínio descrevem **fatos de negócio** ("pedido confirmado"). Publicar mudanças brutas torna o schema interno o contrato público: toda refatoração de tabela quebra consumidores. Quando o consumo é por outros serviços, o contrato deve ser um evento de domínio estável. O CDC pode servir apenas como **transporte** disso (por exemplo, capturando uma tabela dedicada de eventos gravada na mesma transação do dado de negócio — padrão detalhado em outro assunto, ver abaixo). Para alimentar cópias técnicas do mesmo domínio (warehouse, busca, cache), a mudança de tabela é adequada.

**Limites deste tópico.** Padrão outbox e saga: ver [escrita dupla e outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md) e [saga](../sistemas-distribuidos-e-consistencia/15-saga.md) (aqui só a menção de que CDC pode transportá-los). Brokers, streams e consumidores idempotentes: ver [../mensageria-e-processamento-assincrono/](../mensageria-e-processamento-assincrono/). Evolução do schema de eventos como contrato: ver [../apis-e-contratos/](../apis-e-contratos/). Replicação entre nós do mesmo banco: [./17-replicacao-e-replicas-de-leitura.md](./17-replicacao-e-replicas-de-leitura.md). ETL em lote com legado: ver [../integracao-e-legado/](../integracao-e-legado/). Trilha de auditoria: ver [../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/).

## Regras

1. **DEVE** tratar a origem como única fonte de verdade e propagar para derivados por captura de mudanças, não por escrita dupla na aplicação. Porque: escrita dupla gera divergência permanente por falha parcial e corrida de ordem.
2. **DEVERIA** preferir CDC baseado em log de transações quando o motor o suportar. Porque: captura remoções e estados intermediários, preserva a ordem de commit e não adiciona custo à transação de escrita.
3. **DEVE** usar polling por timestamp somente se aceitar explicitamente que remoções e estados intermediários se perdem (ou se usar remoção lógica) e que a coluna de versão é confiável, monotônica e indexada. Porque: o polling é cego ao que não deixa rastro na linha.
4. **EVITAR** triggers como mecanismo principal de CDC em tabelas de alta escrita. Porque: executam dentro da transação de negócio, adicionando latência, contenção e acoplamento por tabela.
5. **DEVE** configurar o motor para registrar linhas, não instruções (formato de log por linha, imagem completa quando necessária), e conferir o nível de log que habilita decodificação lógica. Porque: log por instrução depende de reavaliação e não carrega os valores exatos.
6. **DEVE** definir a identidade de réplica de toda tabela capturada para que atualizações e remoções carreguem ao menos a chave (preferir chave primária; usar índice único ou linha inteira só como alternativa, sabendo do custo de volume do log). Porque: sem ela o evento não identifica a linha ou falha na origem.
7. **DEVE** fazer o snapshot inicial a partir de uma posição de log conhecida e emendar o fluxo contínuo exatamente nessa posição. Porque: qualquer folga perde mudanças e qualquer sobreposição sem tratamento duplica.
8. **DEVE** usar snapshot incremental com marcas d'água (chunks por chave primária entrelaçados com o log) para tabelas grandes ou para re-sincronização em produção. Porque: evita bloquear escritas e permite pausar, retomar e repetir sem reiniciar do zero.
9. **DEVE** projetar o consumidor para entrega **pelo menos uma vez** (duplicatas possíveis, sobretudo após falha e reinício, ou após snapshot) e tornar a aplicação do evento idempotente, usando a posição no log ou a chave+versão para descartar repetidos. Porque: o slot registra posição apenas em pontos de confirmação, e após falha o fluxo pode reenviar.
10. **DEVE** particionar o fluxo pela chave da linha ao distribuir por vários consumidores paralelos. Porque: a ordem só é garantida por chave/partição, não globalmente entre tabelas.
11. **DEVE** monitorar o atraso e o log retido de cada slot e **remover slots órfãos**. Porque: um slot sem consumo retém log e metadados do catálogo indefinidamente e pode encher o disco da origem até derrubá-la.
12. **DEVE** garantir tráfego de "batimento" (heartbeat) quando o banco capturado tem pouca escrita e compartilha o log com outros bancos movimentados. Porque: sem avanço do slot o log acumula mesmo com a origem ociosa.
13. **DEVE** definir política de mudança de schema na origem (ver Decisões): compatível por padrão (adicionar coluna anulável/com default; evitar renomear/remover/mudar tipo direto) e coordenada com o pipeline. Porque: a decodificação lógica em geral não emite DDL, então o pipeline só descobre a mudança pelo formato dos eventos.
14. **DEVERIA** tolerar colunas novas no consumidor e rejeitar com alarme (não ignorar em silêncio) mudança incompatível. Porque: falha silenciosa corrompe o destino sem sinal.
15. **DEVE** sobrar retenção de log na origem maior que o pior tempo de indisponibilidade do conector, e ter plano de re-snapshot automático ou manual quando a posição salva tiver sido descartada. Porque: sem a posição, o pipeline não retoma e precisa reler o estado completo.
16. **DEVE** conceder ao captador privilégios mínimos (leitura das tabelas, replicação, e escrita apenas na tabela de sinalização/heartbeat se usada), nunca superusuário. Porque: o captador lê todo o dado, inclusive sensível; limita o raio de dano.
17. **DEVE** filtrar ou mascarar colunas sensíveis antes de publicar, em lista de colunas/filtros na origem ou na transformação. Porque: o fluxo de CDC é uma cópia contínua de dados, inclusive PII.
18. **EVITAR** expor eventos de mudança de tabela a consumidores externos ao contexto do dono do dado. Porque: o schema interno vira contrato público e bloqueia refatoração. Publique eventos de domínio.
19. **EVITAR** consultar o destino assumindo leitura do que acabou de escrever na origem. Porque: o CDC dá consistência eventual; o destino fica atrás da origem por um atraso variável.
20. **DEVERIA** carregar nos eventos a posição de log, o id de transação e o indicador de snapshot, e preservar o limite de transação quando o consumidor precisar de atomicidade multi-linha. Porque: permite deduplicar, reconstruir ordem e aplicar transações inteiras.
21. **DEVE** aplicar atualização parcial no destino, ignorando colunas marcadas como indisponíveis em `depois`, ou capturar a tabela com identidade de linha inteira (pagando o volume de log). Porque: gravar a imagem como veio troca o valor grande não alterado pelo marcador.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O motor expõe decodificação lógica e você controla a configuração | CDC baseado em log | Use triggers (baixo volume) ou polling (aceitando perda de remoções) |
| Serviço gerenciado não permite acesso ao log | Use o recurso de replicação lógica gerenciado, ou polling com coluna de versão | Considere mudar o plano/instância ou migrar o mecanismo |
| Precisa ver remoções e estados intermediários | Log-based (ou trigger) | Polling só se remoção for lógica e estados intermediários forem irrelevantes |
| Latência tolerada de minutos/horas e poucas tabelas pequenas | Polling pode bastar | Log-based |
| Primeira carga e tabela de volume moderado | Snapshot inicial consistente + emenda por posição | Snapshot incremental por chunks |
| Tabela grande, não pode bloquear escrita ou precisa ressincronizar em produção | Snapshot incremental com marcas d'água, retomável | Snapshot bloqueante em janela de manutenção |
| Motor exporta snapshot consistente ligado à criação do slot | Use-o para a carga inicial e ligue o fluxo na mesma posição | Registre posição atual, leia em transação de isolamento consistente e emende depois dela |
| Posição salva já foi descartada pela origem | Novo snapshot (automático por política "quando necessário" ou manual) | Aumente retenção e alerte antes de chegar nisso |
| Tabela sem chave primária | Defina chave ou identidade de réplica por índice único; em último caso, linha inteira | Não capture a tabela; ela só publicará inserções |
| Consumidor precisa de ordem entre tabelas diferentes | Use metadados de transação e posição de log para reordenar/agrupar | Aceite ordem apenas por chave e modele o consumidor para tolerar chegada fora de ordem entre tabelas |
| Destino é de outro serviço/contexto | Evento de domínio (tabela de eventos transportada por CDC) | Mudança de tabela para cópias técnicas do mesmo domínio |
| Mudança de schema aditiva (coluna anulável) | Aplique na origem; consumidor ignora ou aceita campo novo | Siga expansão/contração abaixo |
| Mudança incompatível (renomear, remover, mudar tipo, mudar chave) | Padrão expandir-e-contrair: adicionar novo, duplicar, migrar consumidores, remover antigo; drenar o fluxo antes de mudar chave | Pausar o captador, esvaziar eventos pendentes, aplicar, retomar |
| Origem de baixo tráfego em instância que compartilha log | Heartbeat com atualização periódica de linha dedicada | Aceite crescimento de log e alarme de retenção |
| Origem em alta disponibilidade com failover | Slots sincronizados com o standby ou re-snapshot após failover | Planeje re-snapshot e janela de duplicatas |
| Falha do consumidor pode durar dias | Alarme de retenção + política de descarte do slot com re-snapshot | Aumente espaço e retenção e documente o ponto de não retorno |

> Nota (posição minoritária): parte dos autores defende capturar sempre por **tabela de eventos transacional** (a aplicação grava o evento de domínio na mesma transação) e usar o CDC apenas para transportá-la, evitando totalmente a captura de tabelas de negócio. A posição dominante para cópias técnicas do mesmo domínio (warehouse, busca, cache) continua sendo capturar as próprias tabelas; a minoritária é a correta quando o consumidor é outro contexto de negócio.

> Nota (posição minoritária): alguns defendem snapshot sempre por tabela completa em janela de manutenção por ser mais simples de raciocinar. A posição dominante atual para tabelas grandes é o snapshot incremental por marcas d'água, que não bloqueia a origem.

## Checklist

**Ao planejar**

- [ ] Definido o problema: cópia técnica (warehouse, busca, cache, réplica heterogênea) ou integração de domínio entre serviços?
- [ ] Confirmado que o motor e o plano permitem leitura do log (nível de log lógico, privilégio, limite de slots/conexões de replicação).
- [ ] Escolhida a abordagem (log-based como padrão) e documentado o motivo se não for.
- [ ] Toda tabela capturada tem chave primária ou identidade de réplica adequada.
- [ ] Estratégia de snapshot inicial definida, com posição de emenda e tratamento de duplicatas na junção.
- [ ] Estratégia de re-snapshot definida (incremental, por tabela, por filtro).
- [ ] Garantia assumida: ordem por chave, entrega ao menos uma vez, consistência eventual.
- [ ] Política de mudança de schema acordada entre dono da origem e donos dos consumidores.
- [ ] Estimado volume de log gerado, impacto da identidade de réplica ampla e crescimento por slot parado.
- [ ] Definidos retenção de log na origem, alarmes de atraso/retenção e responsável pelo plantão.
- [ ] Definidas colunas sensíveis e como são filtradas ou mascaradas.
- [ ] Plano de failover da origem (slots sincronizados ou re-snapshot).
- [ ] Definido o formato dos eventos e se o contrato é de tabela ou de domínio.

**Ao revisar**

- [ ] Nenhum slot órfão; slots de ambientes extintos removidos.
- [ ] Alarmes em atraso do slot, bytes de log retidos e uso de disco do log.
- [ ] Heartbeat ativo para bancos de baixa escrita em instância compartilhada.
- [ ] Consumidor idempotente, deduplicando por posição ou chave+versão, sem rebaixar a versão gravada ao ignorar repetido.
- [ ] Colunas marcadas como indisponíveis não sobrescrevem o destino.
- [ ] Particionamento por chave, sem reordenação por paralelismo cego.
- [ ] Mudanças de schema recentes passaram pelo fluxo; nenhum evento descartado em silêncio.
- [ ] Teste de reconciliação periódico (contagem/checksum por faixa) entre origem e destino.
- [ ] Privilégios do captador mínimos; dados sensíveis tratados.
- [ ] Testado o cenário "conector parado por N horas" e "posição descartada".
- [ ] Documentado que o destino é eventualmente consistente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Aplicação grava no banco e, na sequência, no índice/cache/fila, sem mecanismo de reconciliação | Gravar só na origem e derivar por CDC (ou tabela de eventos + CDC) |
| Destino mostra valores que a origem já alterou e nunca converge | Escritas duplas em corrida; mover para fluxo único ordenado e reconciliar |
| Remoções na origem não aparecem no destino | Polling por timestamp; migrar para log-based ou adotar remoção lógica |
| Disco da origem cresce sem parar, o banco desliga | Slot sem consumo; alarmar retenção, remover slot órfão, definir limite de retenção por slot |
| Log da origem cresce mesmo com o banco capturado quase parado | Falta heartbeat em instância compartilhada |
| Consumidor falha com "posição já descartada" | Retenção menor que o pior apagão; aumentar retenção e usar re-snapshot automático |
| Linhas duplicadas no destino após reinício | Consumidor não idempotente; deduplicar por posição ou chave+versão e usar upsert |
| Evento de atualização sem valor anterior ou sem chave | Identidade de réplica inadequada; ajustar na origem |
| Atualização/remoção falha na origem após ligar a captura | Tabela sem chave e sem identidade de réplica; definir identidade |
| Consumidor quebra após renomear coluna | Mudança incompatível sem expandir-e-contrair; aplicar padrão de transição |
| Mudança de tipo/chave gera eventos mistos e corrompe destino | Drenar o fluxo antes da mudança; pausar captador |
| Snapshot inicial roda por horas travando escritas | Snapshot incremental por chunks com marcas d'água |
| Snapshot e fluxo geram lacuna ou valores antigos sobrescrevendo novos | Emendar na posição exata do snapshot; durante o incremental, mudança em fluxo prevalece sobre linha lida do chunk |
| Serviços externos acoplados ao schema interno das tabelas | Publicar eventos de domínio; CDC só como transporte |
| Dado sensível aparece em todos os destinos | Filtrar/mascarar colunas na captura |
| Captador roda com conta de superusuário | Conta dedicada com privilégio mínimo |
| Consumidor assume ordem global entre tabelas | Usar metadados de transação ou projetar para ordem por chave |
| Triggers de auditoria/CDC em tabelas quentes elevam latência | Trocar por captura no log |
| Pipeline "funciona" mas ninguém reconcilia | Rotina de comparação periódica e alarme de divergência |

## Exemplo agnóstico

Esquema neutro de origem e evento, e do algoritmo de emenda snapshot + fluxo.

```text
-- Origem
tabela pedido(id PK, cliente_id, status, total, atualizado_em)
identidade_de_replica(pedido) = chave primária
publicacao pub_pedido = { pedido; operações: inserir, atualizar, remover }

-- Evento de mudança (envelope)
{
  chave:  { id: 42 },
  antes:  { id: 42, status: "ABERTO", total: 100 },
  depois: { id: 42, status: "PAGO",   total: 100 },
  op: "u",
  origem: { tabela: "pedido", posicao_log: 90210, id_tx: 7781,
            snapshot: false, ts_commit: "2026-12-01T10:00:00Z" },
  ts_processamento: "2026-12-01T10:00:00.350Z"
}
```

Snapshot inicial emendado ao fluxo (carga única, sem perda nem lacuna):

```text
1. posicao0 = criar_slot(pub_pedido)          # exporta snapshot consistente em posicao0
2. em transação_consistente(posicao0):
     para cada linha de pedido:  emitir {op:"r", depois:linha, origem.snapshot:true, origem.posicao_log:posicao0}
3. fim_snapshot: gravar offset = posicao0
4. fluxo: ler log a partir de posicao0 em ordem de commit
     para cada transação confirmada:
        para cada mudança: emitir evento, atualizar offset = posicao(mudança)
```

Snapshot incremental por marcas d'água (re-sincronização sem parar o fluxo):

```text
para cada chunk de N linhas ordenadas por chave (a partir de ultima_chave):
    gravar marca_baixa no log (escrita em tabela de sinal)
    buffer = SELECT * FROM pedido WHERE id > ultima_chave ORDER BY id LIMIT N
    gravar marca_alta no log
    enquanto o fluxo entre marca_baixa e marca_alta:
        para cada evento de mudança cuja chave está em buffer:
            remover essa chave do buffer      # a mudança do log é mais nova que a linha lida
        emitir o evento normalmente
    ao ver marca_alta:
        emitir o que sobrou no buffer como {op:"r"}, com posicao_log = posição da marca_alta
    ultima_chave = maior chave do chunk; persistir progresso
```

Consumidor idempotente (destino com chave primária):

```text
-- posicao_log é a da própria mudança: única e crescente para cada chave
ao receber evento e:
   em uma transação do destino:
      se existe versao_gravada[e.chave] e e.origem.posicao_log <= versao_gravada[e.chave]:
           ignorar                              # repetido ou antigo: não toca dado nem versão
      senão se e.op == "d":
           remover destino[e.chave]
           versao_gravada[e.chave] = e.origem.posicao_log   # fica como lápide
      senão:                                    # c, u, r
           campos = colunas de e.depois não marcadas como indisponíveis
           se faltam colunas em campos e destino[e.chave] não existe:
                solicitar re-snapshot da chave  # não há valor real para preencher; não gravar versão
           senão:
                upsert destino[e.chave] com campos          # colunas ausentes mantêm o valor atual
                versao_gravada[e.chave] = e.origem.posicao_log
   confirmar offset após a transação            # queda antes daqui só repete eventos, que serão ignorados
-- a lápide só pode ser expurgada depois da maior janela de reenvio; sem ela, atualização antiga recria a linha
```

Verificação periódica (reconciliação):

```text
para cada faixa de chaves:
    h_origem  = hash_agregado(origem, faixa)
    h_destino = hash_agregado(destino, faixa)
    se h_origem != h_destino: disparar snapshot incremental filtrado nessa faixa
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo de processamento de fluxos, seção sobre captura de mudanças — https://dataintensive.net/ — embasa: página oficial do livro (autoria, escopo e edição); a posição sobre CDC, ordem de log e consistência eventual vem dos textos do autor listados em Blogs, pois a página não detalha o sumário.

**Artigos/papers**

- Andreas Andreakis, Ioannis Papapanagiotou, *DBLog: A Watermark Based Change-Data-Capture Framework* (Netflix, 2020) — https://arxiv.org/abs/2010.12597 — embasa: snapshot incremental por chunks entrelaçado com eventos do log por marcas d'água, sem locks e com impacto mínimo na origem.

**Blogs**

- Martin Kleppmann, *Using logs to build a solid data infrastructure (or: why dual writes are a bad idea)* — https://martin.kleppmann.com/2015/05/27/logs-for-data-infrastructure.html — embasa: problemas da escrita dupla (corrida, falha parcial), CDC como alternativa, consistência eventual, log totalmente ordenado e posição do consumidor.
- Martin Kleppmann, *Turning the database inside-out* (abstract da palestra) — https://martin.kleppmann.com/2015/11/05/database-inside-out-at-oredev.html — embasa: visão do banco como log de fatos imutáveis a partir do qual derivados são construídos.
- Debezium Blog, *Lessons learned running Debezium with PostgreSQL on RDS* — https://debezium.io/blog/2020/02/25/lessons-learned-running-debezium-with-postgresql-on-rds/ — embasa: acúmulo de log em bancos de baixo tráfego, heartbeat, monitoramento de atraso de slot e uso de disco do log.
- Debezium Blog, *Reliable Microservices Data Exchange With the Outbox Pattern* — https://debezium.io/blog/2019/02/19/reliable-microservices-data-exchange-with-the-outbox-pattern/ — embasa: schema interno vazando como contrato, eventos de domínio versus mudanças de tabela, CDC como transporte, entrega ao menos uma vez e deduplicação.

**Sites/guias de referência**

- Documentação do PostgreSQL, *Logical Decoding Concepts* — https://www.postgresql.org/docs/current/logicaldecoding-explanation.html — embasa: slots, retenção de log e catálogo por slots, persistência da posição apenas em checkpoints, snapshot exportado na criação do slot, plugins de saída, slots sincronizados em failover, identidade de réplica.
- Documentação do PostgreSQL, *Logical Replication — Publications* — https://www.postgresql.org/docs/current/logical-replication-publication.html — embasa: operações publicadas, requisito de identidade de réplica para atualização/remoção, DDL fora do escopo.
- Documentação do Debezium, *Connector for PostgreSQL* — https://debezium.io/documentation/reference/stable/connectors/postgresql.html — embasa: modos de snapshot, snapshot incremental por marcas d'água e chunks, envelope do evento (antes/depois/op/origem), metadados de transação, DDL não decodificado, troca de chave primária, ordem por posição de log e marcador para valor grande não alterado.
- Documentação do Debezium, *Connector for MySQL* — https://debezium.io/documentation/reference/stable/connectors/mysql.html — embasa: histórico de schema para DDL em origem que registra DDL no log, bloqueio durante snapshot, posição descartada e re-snapshot, requisito de identificadores globais de transação para snapshot incremental somente leitura.
- Documentação do MySQL, *The Binary Log* — https://dev.mysql.com/doc/refman/8.0/en/binary-log.html — embasa: log de transações como base de replicação e recuperação, formatos por linha/instrução/misto, retenção e expurgo.
