---
assunto: apis-e-contratos
topico: schema-de-eventos-como-contrato
resumo: "Trata o evento publicado como uma API: quanto estado carregar, separar eventos internos de públicos, metadados de envelope, registro de schemas, compatibilidade e versionamento com consumidores desconhecidos."
quando_ler: "ao desenhar o payload de um evento novo, ao publicar um evento para outras equipes, ao alterar o schema de um evento existente ou ao escolher como catalogar e validar schemas de eventos"
relacionados: [apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/17-deprecacao-e-sunset, apis-e-contratos/19-webhooks-de-saida, apis-e-contratos/24-governanca-e-ciclo-de-vida-de-apis, mensageria-e-processamento-assincrono, sistemas-distribuidos-e-consistencia]
---
# Schema de eventos como contrato

## Conceitos

**Evento como API.** Um evento publicado é uma interface: o produtor se compromete com nomes, tipos, semântica e momento de emissão, e consumidores que ele não conhece passam a depender disso. A diferença em relação a uma API de requisição e resposta é que o produtor não vê quem consome, não recebe erro quando o consumidor quebra e não controla quando cada consumidor atualiza. Além disso, mensagens antigas continuam existindo (retidas em log ou fila, reprocessadas, armazenadas em auditoria), então o schema precisa ser legível por consumidores novos e antigos ao mesmo tempo, em dimensão temporal que a API síncrona não tem.

**Dados de fora versus dados de dentro.** O modelo mental dominante: dados dentro do serviço são mutáveis, protegidos por encapsulamento e vivem num "agora" transacional. Dados que cruzam a fronteira (a mensagem) são sempre "do passado": quando o receptor os lê, o original pode ter mudado. Consequências para o contrato: a mensagem é imutável, tem identidade única, tem esquema versionado e identificável, e nunca deve ser descrita como "o valor atual". O schema interno do serviço (tabelas, classes) e o schema do evento são coisas distintas, com ciclos de vida distintos.

**Espectro de payload.** Há dois polos e variações intermediárias:

- **Notificação de evento** (payload enxuto): carrega identificador, tipo, momento e talvez uma referência para consultar o recurso. O consumidor, se precisar de dados, chama o produtor de volta. Acoplamento de dados baixo, mas acoplamento de disponibilidade e de API síncrona alto, e o fluxo lógico fica implícito.
- **Transferência de estado carregada pelo evento** (payload gordo): carrega os dados necessários para o consumidor manter sua própria cópia sem consultar o produtor. Ganha resiliência, latência e menos carga no produtor; o preço é um contrato de dados maior, copiado para muitos consumidores, e consumidores que precisam gerenciar estado local.
- **Delta versus estado completo**: o evento descreve apenas o que mudou (campos alterados, ou a operação) ou o estado completo da entidade após a mudança. Delta é compacto, mas exige que o consumidor tenha o estado anterior e aplique na ordem certa; estado completo é autossuficiente, idempotente na aplicação ("último vence" por versão da entidade) e tolera perda de mensagens.
- **Evento de fato de negócio versus evento de mudança de dados**: o primeiro nomeia algo que aconteceu no domínio (pedido confirmado); o segundo espelha uma alteração de linha ou campo. O segundo vaza o modelo interno; ver [CDC](../mensageria-e-processamento-assincrono/) para captura de mudança e [eventos de domínio no código](../design-de-codigo/).

**Eventos internos versus públicos.** Evento interno circula dentro de um limite de propriedade (um serviço, um time) e pode mudar junto com o código. Evento público é consumido por quem está fora desse limite e passa a ser contrato com compromisso de compatibilidade. Tratar os dois como a mesma coisa leva a dois erros: congelar detalhes internos por acidente (todo evento vira público de fato) ou quebrar consumidores externos achando que o evento era interno.

**Envelope e payload.** Envelope é o conjunto de metadados que torna o evento interpretável sem conhecer o produtor: identidade, origem, tipo, momento, formato do dado, referência ao schema, assunto. Payload é o dado de negócio. Do ponto de vista do contrato, o envelope deve ser padronizado e estável entre todos os eventos da organização; o payload varia por tipo. Anatomia da mensagem no transporte e garantias de entrega estão em [mensageria](../mensageria-e-processamento-assincrono/).

**Registro (catálogo) de schemas.** Serviço ou repositório que guarda as versões de cada schema de evento, verifica compatibilidade a cada nova versão e permite que produtores serializem e consumidores desserializem por identificador de schema. Torna o contrato verificável por máquina e descobrível, e dá lugar a uma política explícita de compatibilidade por tipo de evento.

**Compatibilidade, na perspectiva do evento.** Os termos têm direção própria quando há mensagens retidas:

- **Retroativa**: consumidor com o schema novo lê dados escritos com o schema antigo. É a que permite reprocessar o histórico retido com consumidor atualizado.
- **Progressiva (forward)**: consumidor com o schema antigo lê dados escritos com o schema novo. É a que permite o produtor atualizar antes dos consumidores.
- **Total**: ambas, entre versões adjacentes.
- **Transitiva**: a verificação vale contra todas as versões anteriores, não só a última. Necessária quando mensagens de versões antigas continuam no log.

Mecânica geral de compatibilidade e evolução de schema (regras de campos opcionais, obrigatórios, enumerações) está em [14 compatibilidade e evolução de schema](./14-compatibilidade-e-evolucao-de-schema.md); este tópico cobre o que é específico de eventos.

**Descrição formal assíncrona.** Contratos de APIs de mensagens se descrevem em documento legível por máquina que lista canais (tópicos, filas, rotas), operações (publicar ou receber), mensagens (cabeçalhos, payload, tipo de conteúdo, exemplos) e schemas reutilizáveis. É o análogo assíncrono da descrição de APIs de requisição e resposta; ver [06 descrição formal de contratos](./06-descricao-formal-de-contratos.md).

## Regras

1. **DEVE** tratar todo evento consumido fora do limite de propriedade do produtor como contrato público, com dono nomeado, schema versionado e política de compatibilidade declarada. Porque: consumidores desconhecidos tornam qualquer mudança incompatível uma quebra silenciosa.
2. **DEVE** separar o schema do evento do modelo interno de persistência: o evento é projetado como interface, não serializado a partir de tabelas ou classes. Porque: serializar o modelo interno expõe cada refatoração como mudança de contrato.
3. **DEVE** incluir em todo evento um envelope padronizado com, no mínimo: identificador único do evento, origem (quem produziu), tipo, versão ou referência ao schema, e momento da ocorrência. Porque: sem isso o evento não é interpretável, deduplicável nem rastreável fora do produtor.
4. **DEVE** garantir que a combinação origem + identificador do evento seja única por evento distinto e que um reenvio do mesmo evento mantenha o mesmo identificador. Porque: o consumidor usa essa chave para deduplicar sob entrega ao-menos-uma-vez.
5. **DEVE** tratar a mensagem publicada como imutável: retentativas e reprocessamentos entregam exatamente o mesmo conteúdo. Porque: a mensagem representa um fato do passado; alterá-la depois quebra auditoria e reprodução.
6. **DEVE** declarar a política de compatibilidade de cada tipo de evento e verificá-la automaticamente (no registro ou no pipeline de entrega) antes de publicar uma nova versão do schema. Porque: verificação manual não escala com consumidores desconhecidos.
7. **DEVE** escolher a direção da compatibilidade pela ordem de atualização possível: se o produtor não controla os consumidores e há histórico retido a reprocessar, exigir compatibilidade total e transitiva; se os consumidores são atualizados antes do produtor e há reprocessamento do início, retroativa transitiva. Porque: a direção errada permite uma mudança que quebra exatamente quem não se pode coordenar.
8. **DEVE** nomear o tipo de evento no passado e pelo fato de negócio ocorrido, com prefixo de namespace do domínio dono (por exemplo `dominio.entidade.fato`). Porque: nome no passado deixa claro que é fato imutável e o namespace evita colisão e deixa clara a propriedade da semântica.
9. **DEVE** usar comando, e não evento, quando o produtor espera que um destinatário específico execute algo. Porque: evento que na prática ordena ação (comando disfarçado) cria acoplamento forte escondido e responsabilidade difusa.
10. **DEVERIA** incluir no payload de eventos públicos o estado necessário para os consumidores conhecidos agirem sem consultar o produtor, limitado ao que o domínio quer expor, e acrescentar uma referência canônica ao recurso. Porque: consultar o produtor de volta reintroduz acoplamento de disponibilidade e carga imprevisível.
11. **DEVERIA** preferir estado completo da entidade (com número de versão ou momento monotônico da entidade) a delta puro quando consumidores constroem cópia local. Porque: estado completo permite aplicar "último vence", tolera perda e reordenação e dispensa o consumidor de reconstruir o anterior.
12. **DEVERIA** carregar no evento os valores que eram verdadeiros no momento do fato (preço cobrado, endereço usado), e não só chaves para dados mutáveis. Porque: o consumidor que consulta depois vê o valor "agora", que pode divergir do fato que o evento descreve.
13. **DEVERIA** definir granularidade do tipo de evento por intenção de negócio, um evento por fato com semântica própria, e não um evento genérico "entidade atualizada" com campo livre de tipo. Porque: eventos genéricos forçam todo consumidor a interpretar e filtrar, e escondem mudanças semânticas.
14. **DEVERIA** não reutilizar identificadores (de entidade, de evento, de tipo) e não alterar o significado de um campo existente. Porque: dado estável tem interpretação inequívoca no tempo; reuso e mudança semântica não são detectáveis por verificador de schema.
15. **DEVERIA** publicar o schema por referência estável (identificador ou URI do schema no envelope) e mudar essa referência quando a mudança for incompatível. Porque: o consumidor decide como interpretar pela referência, sem inferir pelo conteúdo.
16. **DEVERIA** classificar cada tipo de evento (interno ou público) no catálogo e manter eventos internos em canais separados, com permissão de leitura restrita. Porque: a separação física impede que consumidores externos dependam de eventos que o produtor considera livres para mudar.
17. **DEVERIA** descrever os canais, mensagens e schemas públicos em documento formal assíncrono versionado junto com o código do produtor e publicado no catálogo. Porque: a descrição é a fonte de documentação, validação e geração de código, e evita contrato apenas "na cabeça".
18. **EVITAR** campos de payload com semântica "atual" ("estoque_atual", "status_corrente") sem momento de referência. Porque: tudo que chega por mensagem é do passado; "atual" é ambíguo e instável.
19. **EVITAR** remover ou renomear campos, mudar tipos, estreitar domínios de valores ou tornar obrigatório um campo em evento público existente. Porque: quebra consumidores desconhecidos e mensagens retidas; a evolução segura é adicionar campos opcionais com padrão definido.
20. **EVITAR** payloads abertos sem schema (mapa livre, texto serializado sem descrição) em eventos públicos. Porque: o significado dos campos deriva e cada produtor imita o anterior de forma diferente.
21. **EVITAR** colocar dados sensíveis ou internos no payload "porque o consumidor pode precisar". Porque: o evento é copiado para muitos consumidores e retido por tempo longo; a exposição é difícil de reverter. Ver [segurança por design](../seguranca-por-design/).
22. **EVITAR** que um mesmo schema sirva eventos de mais de um fato ("e" no nome do evento). Porque: um evento composto não pode evoluir um fato sem afetar o outro.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há poucos consumidores, todos sob o mesmo time, e dados mudam muito | Notificação enxuta com referência ao recurso | Estado carregado |
| Consumidores precisam funcionar com o produtor indisponível, ou precisam de baixa latência, ou a carga de consulta de volta seria alta | Estado carregado com o conjunto mínimo de campos de negócio | Notificação enxuta |
| O dado é grande, sensível ou raramente usado pelos consumidores | Notificação enxuta + consulta autorizada ao recurso | Incluir só o necessário no payload |
| Consumidores constroem cópia local e a entrega pode perder ou reordenar mensagens | Estado completo com versão monotônica da entidade | Delta, se a ordem e a entrega sem perda forem garantidas e o consumidor tiver o estado anterior |
| O consumidor só precisa reagir à operação (auditoria, alerta) | Delta ou evento de fato sem estado completo | Estado completo |
| Evento é consumido fora do limite de propriedade | Contrato público: registro, dono, compatibilidade total transitiva, deprecação formal | Evento interno: livre para mudar, canal restrito |
| Um evento interno passa a ter consumidor externo | Criar um evento público derivado, com schema próprio, e manter o interno livre | Promover o interno a público com todas as obrigações |
| Mudança é adicionar campo opcional com padrão | Publicar na mesma versão maior, verificar compatibilidade | Nova versão maior se qualquer verificação falhar |
| Mudança é incompatível (remoção, tipo, semântica) | Novo tipo ou nova versão maior de schema com nova referência; publicar as duas durante a migração; depreciar a antiga | Evitar a mudança: modelar como campo novo |
| Histórico retido precisa ser relido com consumidores novos | Compatibilidade retroativa transitiva (no mínimo) | Reescrever histórico (conversão em lote para a versão nova) só quando inevitável |
| Produtor atualiza antes dos consumidores | Compatibilidade progressiva (consumidores antigos leem o novo) | Atualizar consumidores primeiro, com retroativa |
| Produtores e consumidores atualizam em qualquer ordem | Compatibilidade total transitiva | Combinar ordem de atualização como parte da migração |
| Há muitas equipes e formatos de evento diferentes | Envelope padronizado único para a organização + payload por tipo | Cada equipe define o seu (e cada consumidor mapeia N formatos) |
| Várias equipes precisam trocar fatos sobre a mesma entidade | Modelo canônico do evento por entidade, publicado e com dono único | Cada produtor com seu formato e tradutores nos consumidores |
| Quebra incompatível é inevitável | Novo tópico ou canal para o novo schema, migrar consumidores, desligar o antigo | Quebra coordenada, só com todos os consumidores conhecidos |
| Canal tem consumidores externos à organização | Descrição formal assíncrona publicada + envelope aberto padronizado + política de deprecação | Descrição interna no catálogo |

> Nota (posição minoritária): a literatura de event sourcing (Greg Young) trata o versionamento como problema de reescrita ou conversão no momento da leitura (conversão ascendente) e recomenda evitar tipos versionados quando possível. Para eventos de integração publicados em log com muitos consumidores, a posição dominante é política de compatibilidade verificada por registro de schema, e novo tipo só para quebras semânticas. Aplique a conversão ascendente dentro de um produtor que mantém o próprio log de eventos como fonte da verdade.

> Nota (posição minoritária): parte da literatura de dados defende compatibilidade progressiva ou total como padrão em fluxos de eventos. Há ferramentas que adotam retroativa não transitiva como padrão por permitir reler o tópico desde o início. Quando mensagens de várias versões coexistem no log, só a verificação transitiva garante a leitura de todas.

> Nota (posição minoritária): alguns autores preferem um único modelo canônico corporativo; outros alertam para o custo de governança e o risco de gerar o menor denominador comum. Adote modelo canônico por entidade ou domínio, com dono, e não um modelo universal.

## Checklist

**Ao planejar**

- [ ] Quem consome o evento hoje e quem pode vir a consumir? Está dentro ou fora do limite de propriedade?
- [ ] O evento é interno ou público? A classificação está registrada no catálogo?
- [ ] Qual fato de negócio o evento representa e qual é o nome no passado com namespace do domínio dono?
- [ ] Notificação enxuta ou estado carregado? Qual é o conjunto mínimo de campos para os consumidores conhecidos agirem sem chamar o produtor?
- [ ] Estado completo com versão da entidade ou delta? A entrega e a ordem sustentam a escolha?
- [ ] Quais valores precisam refletir o momento do fato (preços, endereços) e não o estado corrente?
- [ ] O payload exclui dados sensíveis ou internos desnecessários?
- [ ] O envelope padronizado está completo (id, origem, tipo, momento, referência do schema, formato do dado, assunto)?
- [ ] Quem é o dono do schema e como ele é revisado e aprovado?
- [ ] Qual política de compatibilidade vale para o tipo e qual é a ordem de atualização possível? O histórico retido será relido?
- [ ] Qual é a política de deprecação do evento e o prazo mínimo de convivência de versões?
- [ ] O contrato assíncrono (canais, mensagens, schemas, exemplos) está descrito em documento formal?

**Ao revisar**

- [ ] O schema do evento é distinto do modelo interno e foi desenhado como interface?
- [ ] Todo campo novo é opcional com padrão definido? Nada foi removido, renomeado, retipado ou estreitado?
- [ ] A verificação automática de compatibilidade rodou contra as versões exigidas pela política (transitiva se há histórico)?
- [ ] O identificador do evento é estável em reenvios e único dentro da origem?
- [ ] O tipo de evento descreve um fato no passado, sem "e" e sem campo livre que muda a semântica?
- [ ] Há campos com semântica "atual" sem momento de referência?
- [ ] Existe evento interno com consumidor externo, ou evento público sem dono?
- [ ] Mudança incompatível usa novo tipo ou nova referência de schema, com período de convivência e plano de desligamento da antiga?
- [ ] Consumidores toleram campos desconhecidos (leitor tolerante) e valores novos de enumeração?
- [ ] Exemplos e a descrição formal foram atualizados junto com o schema?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Evento é a serialização direta de uma tabela ou classe interna | Projetar o evento como interface própria; mapear explicitamente do modelo interno |
| Evento "entidade atualizada" com mapa livre de campos | Dividir em eventos por fato com schema fechado e tipo próprio |
| Todo consumidor chama o produtor ao receber o evento | Avaliar estado carregado para os campos de que todos precisam; manter referência apenas para o resto |
| Evento enorme com a entidade inteira "para o caso de precisar" | Reduzir ao necessário dos consumidores conhecidos; criar eventos específicos para casos novos |
| Evento que manda o consumidor fazer algo (nome no imperativo, resposta esperada) | Trocar por comando dirigido a um destinatário, ou renomear para o fato e deixar a reação ao consumidor |
| Campo removido ou renomeado em evento público sem versão nova | Restaurar o campo; adicionar o novo ao lado; depreciar o antigo com prazo |
| Verificação de compatibilidade só contra a última versão com histórico retido de várias | Usar verificação transitiva |
| Campos com significado diferente por produtor ou por época | Fixar semântica no schema; novo campo ou novo tipo para outro significado |
| Consumidores mapeiam N formatos de envelope diferentes | Envelope único padronizado; tradutores só nas bordas legadas |
| Schema "documentado" em wiki ou mensagem de chat | Schema em registro com versão, dono e verificação automática; documentação gerada dele |
| Evento interno com consumidores de outros times | Criar evento público derivado e migrar os consumidores; fechar a leitura do interno |
| Identificador do evento regenerado a cada retentativa | Identificador fixado na criação do evento e persistido junto com ele |
| Mudança de semântica sem mudança de estrutura (mesma coluna, outro significado) | Tratar como mudança incompatível: novo campo ou novo tipo |
| Consumidor falha ao receber campo ou valor de enumeração desconhecido | Leitor tolerante: ignorar campos extras; valor desconhecido tem tratamento padrão |
| Evento carrega só chave e consumidor lê estado atual, divergindo do fato | Incluir no evento os valores do momento do fato |
| Duas versões do evento publicadas indefinidamente | Prazo e plano de desligamento da versão antiga; acompanhar quem ainda lê |

## Exemplo agnóstico

Envelope padronizado mais payload de evento público, em pseudoesquema neutro.

```
# Envelope (igual para todos os tipos de evento da organização)
Envelope {
  id:             string      # único por evento dentro da origem; mantido em reenvio
  origem:         uri         # quem produziu: "//dominio-pedidos/servico-checkout"
  tipo:           string      # "dominio-pedidos.pedido.confirmado"  (fato, passado, namespace)
  versao_schema:  string      # "2"  ou referência estável ao schema: "schemas/pedido-confirmado/2"
  momento:        timestamp   # quando o fato ocorreu (UTC, formato padrão)
  assunto:        string?     # "pedido/84721"  (permite filtrar sem abrir o payload)
  tipo_conteudo:  string      # "application/json"
  correlacao:     string?     # liga a cadeia de causas
  dados:          Payload
}

# Payload de pedido.confirmado v2
Payload {
  pedido_id:        string     # identificador estável, nunca reutilizado
  versao_entidade:  int        # monotônico por pedido, permite "último vence"
  cliente_id:       string
  itens:            [ { sku: string, quantidade: int, preco_unitario: decimal, moeda: string } ]
  total:            decimal    # valor no momento da confirmação
  moeda:            string
  endereco_entrega: Endereco   # cópia do momento do fato
  canal:            string?    # NOVO na v2: opcional, padrão "desconhecido"
  link_recurso:     uri        # referência canônica para detalhes adicionais
}
```

Política de compatibilidade e evolução (pseudocódigo):

```
registro.definir_politica(tipo="dominio-pedidos.pedido.confirmado",
                          compatibilidade=TOTAL_TRANSITIVA)

# pipeline de entrega
para cada schema_novo em mudancas_de_schema:
    resultado = registro.verificar(schema_novo, contra=todas_as_versoes_anteriores)
    se resultado.incompativel:
        falhar_build("mudança incompatível: criar novo tipo ou nova versão maior",
                     resultado.diferencas)

# produtor
evento = Envelope(id=gerar_id_unico_persistido(), ...)
transação:
    mudar_estado(pedido)
    armazenar(evento)      # saída transacional: estado e evento juntos, ou nenhum
# publicador, em processo separado: parte do que foi armazenado
para cada evento armazenado e não publicado:
    publicar(canal_publico, serializar(evento, schema=evento.versao_schema))
    marcar_publicado(evento)   # se cair antes daqui, o evento sai de novo com o mesmo id

# consumidor (leitor tolerante)
envelope = desserializar(mensagem)
payload = envelope.dados
canal   = payload.canal ?? "desconhecido"     # campo opcional ausente em v1
ignorar campos desconhecidos
transação:
    se inserir_se_ausente(processados, (envelope.origem, envelope.id)):   # repetido: não fazer nada
        aplicar(payload) onde versao_local(payload.pedido_id) < payload.versao_entidade
                                                  # evento atrasado: zero linhas, sem efeito
confirmar(mensagem)        # só depois do commit
```

Convivência de uma quebra inevitável:

```
1. publicar tipo novo "…pedido.confirmado.v3" (ou schema de versão maior) em paralelo ao antigo
2. consumidores migram, cada um por conta própria, dentro do prazo anunciado
3. monitorar leituras do tipo antigo; avisar donos que ainda leem
4. encerrar a publicação do antigo no prazo; manter o schema antigo no registro para o histórico
```

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrões Canonical Data Model e Format Indicator (páginas oficiais dos padrões, com trecho) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/CanonicalDataModel.html e https://www.enterpriseintegrationpatterns.com/patterns/messaging/FormatIndicator.html — embasa: modelo canônico por entidade e seu custo/benefício, e indicador de formato (número de versão, chave estrangeira para documento de schema, documento embutido) como forma de identificar o schema no envelope.
- Greg Young, *Versioning in an Event Sourced System*, índice da obra publicado pelo autor — https://leanpub.com/esversioning/read — embasa: apenas a taxonomia de estratégias (esquema fraco, versionamento por tipo, negociação, copiar e substituir, "evitar o E"); o texto dos capítulos não foi aberto, só o índice.
- Adam Bellemare, *Building Event-Driven Microservices*, capítulos sobre contratos de dados e evolução de schema (não aberto: citado por conhecimento consolidado) — embasa: distinção entre evento enxuto e de estado carregado e a ideia de eventos como fonte única de verdade com schema explícito; confirmado de forma independente pelas fontes abertas abaixo (Fowler, Helland, documentação de registro de schemas).

**Artigos/papers**

- Pat Helland, *Data on the Outside versus Data on the Inside*, CIDR 2005 — https://www.cidrdb.org/cidr2005/papers/P12.pdf — embasa: dados que cruzam a fronteira são do passado, mensagens imutáveis e identificadas, schema versionado com identificador dependente de versão, não reutilizar identificadores, evitar "atual", dado de fora com schema aberto e dado de dentro encapsulado.
- Cloud Native Computing Foundation, *CloudEvents Specification v1.0.2* — https://github.com/cloudevents/spec/blob/ce@v1.0.2/cloudevents/spec.md — embasa: atributos de envelope (id, origem, versão da especificação, tipo, tipo de conteúdo do dado, referência de schema, assunto, momento), unicidade de origem + id, tipo com prefixo de namespace de domínio, referência de schema que muda em alteração incompatível, atributos de extensão.
- AsyncAPI Initiative, *AsyncAPI Specification 3.1.0* — https://www.asyncapi.com/docs/reference/specification/latest — embasa: descrição formal de APIs assíncronas (canais, operações de envio e recebimento, mensagens, schemas reutilizáveis em componentes, vínculos por protocolo).

**Blogs**

- Martin Fowler, *What do you mean by "Event-Driven"?* — https://martinfowler.com/articles/201701-event-driven.html — embasa: notificação de evento versus transferência de estado carregada pelo evento (acoplamento, callbacks, resiliência, latência, custo no receptor) e evitar comando disfarçado de evento.
- Confluent, artigo do blog sobre Avro e dados em Kafka (schemas em streams) — https://www.confluent.io/blog/avro-kafka-data/ — embasa: por que streams exigem schema (produtor não é o consumidor), campos documentados, enumerações em vez de texto livre, nomes consistentes e revisão de mudanças de schema.

**Sites/guias de referência**

- Confluent, documentação de registro de schemas, *Schema Evolution and Compatibility* — https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html — embasa: tipos de compatibilidade (retroativa, progressiva, total e variantes transitivas, nenhuma), ordem de atualização de produtores e consumidores por tipo, padrão retroativo não transitivo para permitir reler o tópico desde o início.
