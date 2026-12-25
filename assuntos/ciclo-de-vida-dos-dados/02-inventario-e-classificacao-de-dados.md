---
assunto: ciclo-de-vida-dos-dados
topico: inventario-e-classificacao-de-dados
resumo: "Como saber que dados o sistema guarda, onde, para quê e com que sensibilidade: mapa de dados, registro de tratamento, classificação, marcação no schema e no código, descoberta automática e manutenção contínua do inventário."
quando_ler: "ao modelar tabelas ou campos novos, ao introduzir um armazenamento, fila, log ou terceiro que recebe dados, antes de definir retenção, exclusão, mascaramento ou atendimento ao titular, e ao revisar se o inventário ainda reflete o sistema"
relacionados: [ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados, ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/13-pseudonimizacao-tokenizacao-e-mascaramento, ciclo-de-vida-dos-dados/14-dados-de-producao-fora-de-producao, ciclo-de-vida-dos-dados/15-direitos-do-titular, engenharia-de-dados-e-analitica, seguranca-por-design]
---
# Inventário e classificação de dados

Este tópico trata do inventário e da classificação sob a ótica do ciclo de vida: o que existe, onde, para quê e por quanto tempo. Catálogo e linhagem para analítica ficam em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/). Classificação voltada a controle de acesso e criptografia fica em [seguranca-por-design](../seguranca-por-design/). Aqui a classificação existe para dirigir retenção, exclusão, mascaramento e atendimento ao titular.

## Conceitos

**Dado pessoal.** Informação sobre pessoa natural identificada ou identificável, direta ou indiretamente. A definição ampla é deliberada: serve para achar o máximo de fontes possíveis, inclusive informação que apenas pode ser vinculada à pessoa (saúde, finanças, emprego, identificadores de dispositivo, localização). Combinações de campos aparentemente inofensivos (data de nascimento, código postal e sexo) podem identificar indivíduos.

**Dado pessoal sensível.** Subconjunto de maior risco de dano discriminatório: origem racial ou étnica, convicção religiosa, opinião política, filiação sindical, saúde, vida sexual, dado genético e biométrico. Costuma exigir base legal mais estrita e tratamento mais restrito.

**Inventário de dados (mapa de dados).** Representação do que o sistema guarda e de como os dados fluem: categorias de dado, onde residem (armazenamentos primários, réplicas, caches, índices de busca, filas, logs, backups, exportações, analítica, ambientes não produtivos), quem os recebe (componentes internos e terceiros), de onde vêm e por quê. É o pré-requisito de toda ação de ciclo de vida: não se retém, exclui, mascara nem se atende a um titular sobre dado que não se sabe que existe.

**Registro de operações de tratamento.** Documento exigido por lei em vários regimes (UE: registro das atividades de tratamento; Brasil: registro das operações de tratamento). Conteúdo típico: finalidade, categorias de titulares, categorias de dados, destinatários, transferências internacionais, prazos previstos de eliminação por categoria, descrição geral das medidas de segurança. Organização por **atividade de tratamento** (ex.: "cobrança", "suporte ao cliente"), não por tabela. O inventário técnico (por campo e armazenamento) é a base para produzi-lo e mantê-lo exato.

**Duas camadas, uma verdade.**

- Camada de negócio: atividades de tratamento, finalidade, base legal, titulares, prazo.
- Camada técnica: sistemas, armazenamentos, entidades, campos, rótulos de classificação, proprietário, ligação com a atividade.
O elo entre as duas é a relação *campo → atividade de tratamento*. Sem ele, o registro vira documento solto e o inventário técnico perde o motivo de existir.

**Classificação.** Atribuição de rótulos a dados (campo, entidade, armazenamento) para que políticas sejam aplicadas por rótulo, não por exceção. Um esquema útil para ciclo de vida tem eixos independentes:

| Eixo | Pergunta | Exemplos de valores | Dirige |
|---|---|---|---|
| Categoria de identificabilidade | Identifica pessoa? | identificador direto, quase-identificador, pseudonimizado, anônimo, não pessoal | escopo de exclusão e de direitos do titular |
| Sensibilidade | Qual o dano em caso de abuso? | público, interno, confidencial, restrito (e sensível por categoria legal) | mascaramento, acesso a ambientes não produtivos |
| Categoria de retenção | Por quanto tempo e sob que gatilho? | sessão, operacional curta, contrato + prazo, obrigação legal, permanente | prazos e expurgo (ver [03](./03-politica-de-retencao.md)) |
| Origem/titular | De quem é? | cliente, funcionário, terceiro, menor | atendimento ao titular, regras de consentimento |
| Residência | Pode sair da região? | região fixa, livre | replicação e backups |

Identificador interno estável de pessoa (chave substituta, identificador de conta ou de dispositivo) é pseudonimizado, portanto dado pessoal, enquanto existir tabela ou chave que o ligue ao titular. Rotulá-lo como não pessoal tira do escopo de exclusão todas as tabelas e eventos que só carregam esse identificador.

Rótulos de eixos diferentes não se fundem em um só. Reduzir tudo a "baixo/médio/alto" apaga a distinção entre "sensível mas retida 30 dias" e "pouco sensível mas retida por obrigação legal por dez anos", e as duas exigem tratamentos opostos.

**Fatores de sensibilidade (impacto de confidencialidade).** Seis fatores recorrentes na literatura de proteção de informação pessoal: identificabilidade (quão fácil é apontar o indivíduo), quantidade (volume de titulares; nunca rebaixar o nível por haver poucos registros), sensibilidade do campo (e de combinações de campos), contexto de uso (o mesmo campo muda de nível conforme a finalidade), obrigação legal ou contratual de proteger e local/forma de acesso.

**Rótulos legíveis por máquina.** Rótulo só tem valor operacional quando está onde a automação o lê: no schema, nos metadados do armazenamento, nas anotações do código, no contrato de eventos. Rótulo em planilha é documentação; rótulo em metadado versionado é controle.

## Regras

1. **DEVE** manter o inventário como fonte consultável por máquina (dados estruturados versionados), não apenas como documento. Porque: retenção, exclusão e atendimento ao titular são executados por automação que precisa ler o inventário.
2. **DEVE** registrar, para cada categoria de dado pessoal, ao menos: finalidade, titulares, campos e armazenamentos onde reside (incluindo cópias derivadas), destinatários internos e terceiros, origem, categoria de retenção e responsável nomeado. Porque: são os atributos que o registro de tratamento exige e que as ações de ciclo de vida consomem.
3. **DEVE** mapear **todas** as cópias: réplicas, caches, índices de busca, filas e tópicos com retenção, logs, trilhas de auditoria, exportações, arquivos, backups, ambientes não produtivos, armazéns analíticos e terceiros. Porque: exclusão e retenção que ignoram cópias deixam dado vivo.
4. **DEVE** ligar cada campo pessoal a uma atividade de tratamento com finalidade explícita; campo sem finalidade é candidato a remoção, não a inventário. Porque: o princípio da necessidade limita o tratamento ao mínimo para a finalidade.
5. **DEVE** classificar por eixos independentes (identificabilidade, sensibilidade, retenção, titular, residência) e derivar políticas dos rótulos. Porque: um eixo único não consegue dirigir retenção e mascaramento ao mesmo tempo.
6. **DEVE** manter o esquema de classificação pequeno e com definições decidíveis: cada rótulo tem critério objetivo e exemplos; dois revisores devem chegar ao mesmo rótulo. Porque: taxonomias grandes e ambíguas geram erro de marcação e abandono. Comece com poucos rótulos de sensibilidade (em geral 3 a 5) e acrescente granularidade só quando uma política exigir distinção.
7. **DEVE** marcar campos pessoais na fonte de verdade do schema (anotação, metadado ou comentário estruturado do modelo de dados) e nos contratos de eventos e APIs, com a mesma taxonomia. Porque: a automação deriva exclusão, mascaramento e inventário do rótulo; marcação separada do schema diverge.
8. **DEVE** tratar a classificação como propriedade herdada por derivação: dado derivado de campo pessoal herda o rótulo mais restritivo até prova em contrário. Porque: cópias, agregações e *features* derivadas carregam a identificabilidade da origem.
9. **DEVE** falhar a construção (gate de integração contínua) quando um campo novo ou alterado em schema, evento ou API não tiver rótulo de classificação e finalidade. Porque: sem gate, o inventário se desatualiza a cada funcionalidade.
10. **DEVE** atribuir um responsável (proprietário do dado) por conjunto de dados e por atividade de tratamento, com revisão periódica registrada. Porque: inventário sem dono apodrece.
11. **DEVE** combinar descoberta automática com revisão humana nos casos de baixa confiança, e registrar a decisão final. Porque: detecção automática tem falsos positivos e negativos; o inventário não pode depender só dela.
12. **DEVERIA** usar descoberta automática por amostragem de valores, nomes de coluna, tipos, comentários e contexto (tabela, banco, linhagem), combinando regras (dicionários, expressões regulares, validação de dígito verificador) e classificadores estatísticos, com limiares de confiança por rótulo. Porque: reduz custo e cobre armazenamentos não marcados.
13. **DEVERIA** executar a descoberta de forma contínua (por agenda e por evento de novo armazenamento ou alteração de schema) e comparar o resultado com as marcações existentes, abrindo item de correção para cada divergência. Porque: detectar *deriva* de rótulos é mais barato que auditorias esporádicas.
14. **DEVERIA** medir a qualidade da classificação automática contra um conjunto de referência rotulado por especialistas (precisão, revocação e F2, priorizando revocação para dados sensíveis). Porque: acurácia global engana quando colunas sensíveis são raras.
15. **DEVERIA** varrer logs, campos de texto livre, anexos, transcrições e armazenamentos não estruturados com detectores de padrões de dado pessoal, e tratar o resultado como alerta de projeto (corrigir a origem do vazamento) e não só como inventário. Porque: dado pessoal em campo livre não aparece no schema.
16. **DEVERIA** versionar o inventário junto ao código e registrar histórico de mudança de rótulo, finalidade e destinatário. Porque: permite responder "o que o sistema fazia com este dado em determinada data" e auditar.
17. **DEVERIA** incluir terceiros (operadores, subprocessadores, serviços de analítica, suporte) como nós do mapa, com as categorias que recebem, a finalidade e a existência de contrato. Porque: dado em terceiro continua sob a responsabilidade de quem o enviou.
18. **EVITAR** classificar só por tabela ou armazenamento. Porque: tabelas misturam campos de sensibilidade e retenção diferentes; o rótulo útil é por campo.
19. **EVITAR** inventário feito uma vez por projeto de conformidade e depois abandonado. Porque: o sistema muda a cada entrega; inventário sem processo de manutenção é ficção após poucos meses.
20. **EVITAR** deixar a marcação inteiramente a cargo de uma ferramenta de descoberta. Porque: descoberta infere o que o dado *parece*; só o dono sabe a finalidade e a categoria de retenção.
21. **EVITAR** rótulos que codificam decisão de infraestrutura ("vai para o cofre"). Porque: rótulo descreve o dado; a política que o consome pode mudar sem reclassificar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sistema novo ou sem inventário | Comece por atividades de tratamento (negócio) e levante as entidades principais com seus donos; depois desça ao campo, priorizando armazenamentos com dado pessoal | Se já há inventário, valide-o contra descoberta automática e corrija a divergência |
| Campo novo em schema, evento ou API | Exigir rótulo (identificabilidade, sensibilidade, retenção) e finalidade na mesma mudança, com gate de integração contínua | Sem gate, o campo entra sem dono; trate como defeito de processo |
| Coluna estruturada com nome e tipo claros | Marcar por regra e revisão do dono | Se a confiança for baixa, enviar à revisão humana com o rótulo proposto |
| Texto livre, logs, anexos | Descoberta por padrões, mascarar na ingestão e remover a causa na origem | Se não for possível alterar a origem, classificar o armazenamento inteiro como contendo dado pessoal e aplicar a retenção mais curta que a finalidade permitir |
| Dado derivado de campo pessoal | Herdar o rótulo da origem; reclassificar só com avaliação formal (agregação ou anonimização comprovada, ver [12](./12-anonimizacao.md)) | Se houver dúvida de reidentificação, manter como pessoal |
| Terceiro recebe dado | Registrar categorias, finalidade, base e prazo no mapa; vincular ao contrato | Se não há contrato, bloquear o envio até haver |
| Taxonomia não cobre um caso | Estender com rótulo novo documentado e com política associada | Se nenhuma política depende da distinção, não criar o rótulo |
| Volume de colunas torna revisão manual inviável | Rotular manualmente um conjunto de referência pequeno e usar automação para o resto, com revisão por amostra e por confiança | Em escala pequena, rotulagem manual completa é mais barata |
| Sistema legado sem schema anotado | Descoberta automática para criar o primeiro mapa e uma fila de revisão por dono | Não adie: o mapa aproximado já permite retenção e exclusão nos pontos de maior risco |
| Dado precisa existir por obrigação legal | Marcar a categoria de retenção legal e o prazo, e referenciar [04](./04-retencao-legal-e-suspensao-de-descarte.md) | Sem obrigação, aplicar a política de retenção comum |

> Nota (posição minoritária): parte dos guias de governança trata classificação por sensibilidade como atividade única de segurança da informação, com níveis uniformes por sistema (como nas diretrizes de categorização de sistemas por impacto). Para dirigir ciclo de vida, a posição dominante em engenharia de privacidade é classificar por campo e por mais de um eixo. Os níveis por sistema continuam válidos como entrada para controles de acesso (ver [seguranca-por-design](../seguranca-por-design/)).

> Nota (posição minoritária): alguns autores defendem rotulagem totalmente manual com responsáveis por domínio, argumentando que descoberta automática gera ruído. Em escala, a posição dominante (e a adotada aqui) é híbrida: referência manual pequena, automação para a cobertura e revisão humana pela confiança.

## Checklist

**Ao planejar**

- [ ] Cada atividade de tratamento tem finalidade, base legal, titulares, categorias de dados, destinatários e prazo.
- [ ] Cada categoria está ligada a campos e armazenamentos, incluindo cópias derivadas (cache, índice, fila, log, backup, analítica, ambientes não produtivos).
- [ ] Terceiros que recebem dados estão no mapa, com finalidade e contrato.
- [ ] O esquema de classificação tem eixos independentes, critérios decidíveis e uma política associada a cada rótulo.
- [ ] Há dono nomeado por conjunto de dados e por atividade.
- [ ] A marcação do campo será feita no schema ou no código (não em documento separado) e há gate no pipeline.
- [ ] Há plano de descoberta automática para texto livre, logs e armazenamentos não estruturados.
- [ ] A origem de cada dado (coletado do titular, de terceiro, derivado) está registrada.
- [ ] Campos sem finalidade foram eliminados do desenho.

**Ao revisar**

- [ ] Todo campo novo ou alterado tem rótulo e finalidade; o gate de integração contínua falha sem eles.
- [ ] O inventário técnico bate com a descoberta automática; divergências têm item de correção com dono e prazo.
- [ ] Nenhum armazenamento novo (fila, índice, exportação, planilha, ferramenta de terceiro) entrou sem registro.
- [ ] Logs e campos livres foram varridos e o dado pessoal encontrado foi tratado na origem.
- [ ] Dados derivados herdam o rótulo da origem.
- [ ] A qualidade da classificação automática é medida (precisão, revocação) contra conjunto de referência.
- [ ] A data da última revisão por dono está dentro do ciclo definido.
- [ ] O registro de operações de tratamento reflete as mudanças de finalidade, destinatário e retenção do período.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Inventário em planilha mantida por uma pessoa de conformidade, sem ligação com o código | Migrar para dados estruturados versionados, gerados em parte a partir do schema, com donos por domínio |
| Pedido de exclusão revela dado pessoal em cache, índice de busca, log ou backup que "ninguém sabia" | Mapear todas as cópias por entidade e incluir verificação de cobertura de cópias no gate de novos armazenamentos |
| Rótulo único "sensível/não sensível" usado para tudo | Separar eixos (sensibilidade, retenção, identificabilidade, titular) e derivar cada política do eixo certo |
| Taxonomia com dezenas de rótulos que os times aplicam de forma inconsistente | Reduzir ao que as políticas distinguem, escrever critério e exemplos por rótulo e medir concordância entre revisores |
| Campos novos entram sem rótulo e o inventário só é revisto em auditoria | Gate de integração contínua que bloqueia schema, evento ou API sem rótulo e finalidade |
| Descoberta automática roda uma vez e os resultados nunca são conferidos | Agendar e acionar por evento, comparar com marcações e abrir itens de divergência; medir precisão e revocação |
| Texto livre de suporte, anexos e logs de requisição guardam CPF, e-mail e documentos | Mascarar na ingestão, restringir o que se registra em logs e varrer periodicamente; corrigir a origem |
| Terceiros recebem dados completos "por conveniência" e não constam no mapa | Registrar no mapa, enviar só as categorias necessárias e vincular a contrato e prazo |
| Cada equipe usa nomes diferentes para o mesmo conceito (ex.: `doc`, `cpf`, `tax_id`) sem vínculo ao rótulo | Rótulo canônico no schema e vocabulário comum; descoberta por conteúdo, não só por nome |
| Dado analítico derivado perde o rótulo e escapa da retenção e da exclusão | Herança de rótulo por derivação e registro da origem do derivado |
| Inventário sem dono: ninguém sabe quem decide finalidade ou prazo | Dono nomeado por atividade e por conjunto de dados, com revisão agendada |
| Marcação "pessoal" aplicada por nome de coluna e ignorando combinações (data de nascimento + código postal) | Avaliar quase-identificadores em conjunto e documentar o risco de combinação |

## Exemplo agnóstico

Esquema neutro de inventário, com camadas de negócio e técnica ligadas por `activity_id`.

```text
# Camada de negócio: registro de atividades de tratamento
processing_activity {
  id: "act-billing"
  name: "Cobrança de assinatura"
  purpose: "executar contrato e emitir cobranças"
  legal_basis: "execução de contrato"
  data_subjects: ["cliente"]
  categories: ["identificação", "contato", "pagamento"]
  recipients: [ {id: "vendor-payments", role: "operador", contract: true, countries: ["BR"]} ]
  retention_category: "contrato+prazo_fiscal"
  retention_rule_ref: "ret-billing-v3"
  owner: "time-faturamento"
  last_review: 2026-09-14
}

# Camada técnica: campos com rótulos, no próprio schema
entity customer {
  id           uuid       @label(identifiability=pseudonymous, sensitivity=internal, retention="contrato+prazo_fiscal", activity="act-billing")
  full_name    text       @label(identifiability=direct, sensitivity=confidential, retention="contrato+prazo_fiscal", activity="act-billing")
  national_id  text       @label(identifiability=direct, sensitivity=restricted,   retention="contrato+prazo_fiscal", activity="act-billing", subject="cliente")
  birth_date   date       @label(identifiability=quasi,  sensitivity=confidential, retention="contrato",             activity="act-billing")
  notes        text_free  @label(identifiability=unknown, sensitivity=restricted,  retention="curta",                activity="act-support", scan="required")
}

# Mapa de cópias (cada entidade lista onde reside)
data_location {
  entity: "customer"
  stores: [ primary_db, read_replica, search_index, event_stream(retention=7d),
            analytics_warehouse(derived: customer_dim), backup(retention=35d), vendor-payments ]
}
```

Gate de integração contínua (pseudocódigo):

```text
for each changed schema/event/api definition:
    for each added or modified field:
        require field.label.identifiability and field.label.sensitivity
        require field.label.retention in allowed_retention_categories
        require field.label.activity exists in processing_activity registry
        if field is derived: require label >= max(label of sources)
        if field.type is free_text: require scan == "required"
fail the build on any violation; attach the list of missing labels to the report
```

Ciclo de manutenção contínua:

```text
every night and on every new data store or schema change:
    sample = sample_values(store, rate=small)
    for each column:
        score = combine(rules(name,type,values), classifier(context,values), lineage)
        proposed = label_if(score >= threshold(label))
        if column.label is missing or conflicts(proposed, column.label):
            open_review_item(owner(column), column, proposed, score)
        if proposed.sensitivity is high and score is low: route_to_human_review
publish metrics: coverage of labeled columns, open divergences, mean age of items,
                 precision and recall against the reference set
```

## Referências

**Livros**

- Nishant Bhajaria, *Data Privacy: A Runbook for Engineers*, caps. 3 (classificação de dados) e 4 (inventário de dados), Manning, 2022 — https://livebook.manning.com/book/data-privacy/part-2 — embasa: classificação como fundamento para medir risco e aplicar controles automáticos; inventário que indexa dados com categorização manual e automática (aberto: apenas a introdução da parte 2 e as descrições dos capítulos; o texto integral dos capítulos não foi aberto, e o conteúdo sobre rótulos legíveis por máquina e baseline segue conhecimento consolidado do livro, confirmado pelas fontes abertas abaixo).
- DAMA International, *DAMA-DMBOK: Data Management Body of Knowledge* (não aberto: citado por conhecimento consolidado), cap. de governança e segurança de dados, classificação e proprietários de dados — embasa: dono de dado (data owner/steward) e classificação como atividade de governança; a regra do dono por conjunto de dados é confirmada também por fonte aberta (Uber, Databricks) e pela lei.

**Artigos/papers**

- NIST SP 800-122, *Guide to Protecting the Confidentiality of Personally Identifiable Information (PII)*, seções 2.1 e 3.2 — https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-122.pdf — embasa: identificar toda PII (bancos, compartilhamentos, backups, sites de contratados), métodos de identificação (análise de limiar de privacidade, entrevistas, DLP), seis fatores de impacto (identificabilidade, quantidade, sensibilidade, contexto de uso, obrigação de proteger, local de acesso) e minimização.
- NIST SP 800-60 Vol. 1 Rev. 1, *Guide for Mapping Types of Information and Information Systems to Security Categories* — https://csrc.nist.gov/pubs/sp/800/60/v1/r1/final — embasa: apenas o resumo (categorização por tipo de informação para controles de segurança); a página aberta não traz os passos, usada para delimitar a fronteira com a classificação de segurança.
- Regulamento (UE) 2016/679 (GDPR), art. 30 — https://gdpr-info.eu/art-30-gdpr/ — embasa: conteúdo do registro das atividades de tratamento (finalidades, categorias, destinatários, transferências, prazos de eliminação, medidas de segurança), forma escrita, disponibilidade à autoridade e exceção para organizações com menos de 250 empregados (inaplicável quando o tratamento for não ocasional, de risco ou de categorias especiais).
- Lei nº 13.709/2018 (LGPD), arts. 5º, 6º e 37 — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm — embasa: definições de dado pessoal, sensível e anonimizado; princípios de finalidade e necessidade; obrigação de registro das operações de tratamento.

**Blogs**

- Uber Engineering, *Auto-categorizing data through AI/ML* — https://www.uber.com/ae/en/blog/auto-categorizing-data-through-ai-ml/ — embasa: inviabilidade da marcação manual em escala, conjunto de referência rotulado por especialistas, descoberta combinando regras, classificador e linhagem, limiares, reclassificação a cada mudança de schema, ciclo de feedback dos donos, métricas de precisão, revocação e F2.
- Databricks, *LogSentinel: how Databricks uses LLM-powered PII detection and governance* — https://www.databricks.com/en/blog/logsentinel-how-databricks-uses-databricks-llm-powered-pii-detection-and-governance — embasa: taxonomia hierárquica com rótulos granulares, hierárquicos e de residência, detecção de deriva entre anotações e conteúdo, tickets de remediação com dono, amostragem de valores com contexto.

**Sites/guias de referência**

- GDPR-info, art. 30 e planalto.gov.br (LGPD), listados acima, atuam como os sites de referência legal abertos. As páginas do ICO e do gov.br/ANPD retornaram 403 ou exigiram autenticação e não foram abertas.
