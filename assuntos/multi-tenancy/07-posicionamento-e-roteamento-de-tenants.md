---
assunto: multi-tenancy
topico: posicionamento-e-roteamento-de-tenants
resumo: "Catálogo de tenants como fonte da verdade do mapeamento tenant para unidade de implantação, critérios de posicionamento, roteamento com cache e movimentação viva de tenants entre unidades ou modelos."
quando_ler: "ao decidir onde um tenant novo vai morar, ao projetar o roteador e o catálogo de tenants, ao mover ou promover um tenant, ou ao atender residência de dados"
relacionados: [multi-tenancy/01-fundamentos-e-modelos-de-tenancy, multi-tenancy/02-modelos-de-isolamento-de-dados, multi-tenancy/03-resolucao-e-propagacao-do-contexto-de-tenant, multi-tenancy/05-noisy-neighbor, multi-tenancy/06-quotas-por-tenant, multi-tenancy/08-ciclo-de-vida-do-tenant, multi-tenancy/09-evolucao-de-schema-e-versoes-entre-tenants, multi-tenancy/12-criptografia-e-conformidade-por-tenant, banco-de-dados/18-sharding]
---
# Posicionamento, roteamento e movimentação de tenants

## Conceitos

**Unidade de implantação.** Conjunto de recursos que serve um subconjunto de tenants de forma independente: um banco, um shard, uma réplica completa da pilha (stamp) ou uma célula. Neste tópico, "unidade" designa qualquer um deles. Cada unidade tem capacidade finita, versão própria e, em geral, região própria.

**Posicionamento (placement).** Decisão de qual unidade hospeda cada tenant. Acontece no onboarding e pode ser revista depois (rebalanceamento, promoção, residência).

**Catálogo de tenants (directory, lookup, shard map).** Registro autoritativo do mapeamento `tenant -> unidade`, com os atributos que o governam: plano, região permitida, estado, versão da unidade, modelo (compartilhado ou dedicado). É a fonte da verdade. Todo o restante (cache, roteador, configuração do banco) é derivado dele.

**Roteamento.** Caminho de uma requisição até a unidade certa. Ocorre em dois lugares possíveis:

- *Na borda*: um roteador resolve o tenant (ver [resolução do tenant](./03-resolucao-e-propagacao-do-contexto-de-tenant.md)), consulta o catálogo e encaminha ou redireciona a requisição para a unidade.
- *Na camada de dados*: o código de acesso a dados escolhe a conexão do banco a partir do tenant do contexto (roteamento dependente do dado).

**Partição virtual (indireção).** Em vez de mapear tenant diretamente a uma máquina, mapeia-se tenant a uma partição lógica e partição lógica a uma unidade física. Mover carga passa a ser trocar a segunda ligação, sem tocar em código de aplicação nem recalcular o mapa inteiro. Escolher um número de partições lógicas com muitos divisores facilita crescer a frota em passos uniformes.

**Movimentação (migração viva de tenant).** Transferir os dados e a propriedade de um tenant de uma unidade a outra, ou de um modelo a outro (compartilhado para dedicado e o inverso), mantendo o serviço no ar. A forma canônica é: cópia de um instantâneo, sincronização iterativa das mudanças, corte curto e atômico, com caminho de reversão.

**Por que a técnica existe.** Uma instância única esbarra em limites de escala, custo não linear, isolamento, janelas de atualização distintas e restrições geográficas. Agrupar tenants em unidades independentes resolve isso, mas cria três problemas novos: saber onde cada tenant está (catálogo), chegar até lá (roteamento) e mudar de lugar sem parar (movimentação). Distribuições de tamanho entre tenants seguem em geral cauda pesada: poucos tenants concentram boa parte do volume, e o posicionamento precisa tratar esses casos.

Fora de escopo, com link: técnica de sharding, hash consistente e particionamento em [banco-de-dados](../banco-de-dados/18-sharding.md) e [escalabilidade-e-performance](../escalabilidade-e-performance/); arquitetura celular como padrão de resiliência e multi-região em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/); service discovery e DNS em [infraestrutura-e-runtime](../infraestrutura-e-runtime/).

## Regras

### Catálogo

1. **DEVE** existir um único catálogo autoritativo do mapeamento `tenant -> unidade`, com escrita controlada (plano de controle) e leitura barata. Porque: dois mapas divergentes mandam o mesmo tenant para unidades diferentes e geram escrita em dado errado.
2. **DEVE** o catálogo registrar, por tenant: unidade atual, modelo (compartilhado ou dedicado), região permitida, estado técnico (o conjunto de [ciclo de vida](./08-ciclo-de-vida-do-tenant.md)), plano e versão do mapeamento. Porque: o roteador e o processo de movimentação decidem com base nesses campos.
3. **DEVE** o catálogo ficar fora das unidades que ele descreve, ou ser replicado de modo que a queda de uma unidade não o derrube. Porque: o catálogo está no caminho de toda requisição e é o componente com maior raio de impacto.
4. **DEVE** o plano de dados (requisições) apenas ler o catálogo; só o plano de controle (onboarding, movimentação, suspensão) escreve. Porque: separa a disponibilidade do caminho quente da complexidade das operações administrativas.
5. **DEVERIA** o catálogo expor o mapeamento por tenant, não por faixa de identificadores, quando o objetivo for mover tenants individualmente. Porque: faixas e funções de hash limitam a movimentação por tenant e dificultam isolar um tenant grande.
6. **DEVERIA** o catálogo usar indireção por partição lógica quando houver muitos tenants pequenos. Porque: trocar a ligação partição→unidade move centenas de tenants sem reescrever o mapa deles.
7. **EVITAR** derivar a unidade apenas de uma função do identificador (hash módulo N) sem catálogo. Porque: mudar N reatribui a maior parte das chaves e inviabiliza exceções (tenant grande, residência, dedicado).

### Roteamento e cache

8. **DEVE** o roteador ser simples e horizontalmente escalável, sem lógica de negócio. Porque: é componente compartilhado entre unidades e seu defeito afeta todas.
9. **DEVE** o roteador continuar servindo as demais unidades quando uma estiver inacessível. Porque: preserva o isolamento de falhas entre unidades.
10. **DEVE** o roteamento fechar em falha (fail closed) quando o mapeamento for desconhecido, inconsistente ou o estado do tenant não permitir a operação: responder erro explícito, nunca escolher uma unidade padrão. Porque: um padrão silencioso grava dado de tenant em unidade errada.
11. **DEVE** toda unidade validar que o tenant da requisição é de fato seu (verificação de propriedade na ponta). Porque: cache obsoleto no roteador não pode produzir escrita fora do lugar; a unidade é a última barreira (ver [garantia de isolamento](./04-garantia-de-isolamento-e-prevencao-de-vazamento.md)).
12. **DEVERIA** o roteador manter cache local do mapeamento, com TTL curto mais invalidação ativa (evento de mudança publicado no corte) e versão do mapeamento enviada junto da requisição. Porque: o catálogo fica fora do caminho quente e a mudança de unidade se propaga em segundos.
13. **DEVERIA** o cache ser tratado como obsoleto por padrão após erro de "tenant não está aqui": reconsultar o catálogo uma vez e repetir. Porque: é a forma barata de convergir após um corte.
14. **DEVERIA** o catálogo ser replicado para cada região de entrada, aceitando consistência eventual para leitura e consistência forte apenas para escrita do plano de controle. Porque: roteamento global sem viagem intercontinental por requisição.
15. **EVITAR** que cada serviço consulte o catálogo por conta própria com regras próprias de cache. Porque: gera janelas de obsolescência diferentes e comportamento imprevisível no corte; centralize em biblioteca ou roteador.

### Indisponibilidade do catálogo

16. **DEVE** haver degradação definida e testada para queda do catálogo: servir o último mapeamento válido do cache (stale-while-error) para tenants já conhecidos, até uma idade máxima declarada, e recusar tenants desconhecidos. Suspensão e encerramento chegam por um segundo canal, uma lista de bloqueio empurrada às unidades, e a unidade recusa tenant bloqueado mesmo com o roteador em degradação. Porque: a queda do catálogo não pode virar queda de todos os tenants, nem manter no ar um tenant bloqueado por comprometimento.
17. **DEVE** operações que alteram o mapeamento (onboarding, movimentação, promoção) ficarem suspensas enquanto o catálogo de escrita estiver indisponível. Porque: sem a fonte da verdade não há como garantir exclusividade de propriedade.
18. **DEVERIA** o cache sobreviver a reinício do roteador (instantâneo local ou armazenamento de objetos replicado). Porque: reinício durante a queda do catálogo esvaziaria o único mapa disponível.
19. **DEVERIA** haver teste periódico (exercício de falha) que derrube o catálogo e verifique o comportamento de 16. Porque: degradação não exercitada costuma falhar.

### Posicionamento

20. **DEVE** o posicionamento ser uma função explícita e versionada de atributos do tenant (plano, região exigida, tamanho esperado, afinidade, requisitos de isolamento) e da capacidade livre das unidades. Porque: decisão ad hoc produz frota desbalanceada e impossível de auditar.
21. **DEVE** cada unidade ter capacidade declarada por uma métrica proxy medida em teste de carga (número de tenants, volume, taxa de operações) e alarme antes do limite. Porque: novos tenants só podem ser direcionados a unidades com folga; é preciso provisionar unidades novas antes de lotar.
22. **DEVE** residência de dados ser restrição rígida do posicionamento: o conjunto de unidades candidatas é filtrado pela região permitida antes de qualquer critério de densidade ou custo. Porque: violar residência não se compensa depois.
23. **DEVERIA** haver pelo menos duas unidades desde o início, mesmo que a segunda esteja quase vazia. Porque: com uma só unidade, suposições de "existe um único destino" entram em código e configuração e só aparecem na primeira expansão.
24. **DEVERIA** tenants grandes ou de alto valor ficarem em unidades pouco carregadas ou dedicadas, e tenants pequenos em unidades densas. Porque: tenant de pico alto em unidade densa é fonte de vizinho barulhento (ver [noisy neighbor](./05-noisy-neighbor.md)).
25. **DEVERIA** preferir muitas unidades pequenas (ou muitas partições lógicas) a poucas grandes. Porque: unidades pequenas migram mais rápido, balanceiam melhor e limitam o raio de impacto.
26. **DEVERIA** reservar folga de capacidade por unidade para absorver crescimento orgânico dos tenants já presentes, não apenas novos. Porque: o crescimento interno costuma superar o de novos tenants e força movimentação de emergência.
27. **EVITAR** posicionar por ordem de chegada em faixas contínuas de identificadores. Porque: os tenants mais recentes costumam ser os mais ativos e concentram carga em poucas unidades.
28. **EVITAR** esconder em código decisões de posicionamento por tenant ("o cliente X vai para a unidade Y"). Porque: exceções devem viver no catálogo, onde são visíveis, auditáveis e movíveis.

### Movimentação

29. **DEVE** toda movimentação seguir o ciclo: preparar destino, copiar instantâneo, sincronizar mudanças continuamente, verificar, cortar, manter caminho de reversão, só então limpar a origem. Porque: é a única sequência que combina baixa indisponibilidade e reversibilidade.
30. **DEVE** o corte ser atômico em relação à propriedade: em todo instante exatamente uma unidade aceita escritas do tenant. Porque: duas unidades aceitando escrita bifurcam o dado.
31. **DEVE** a verificação comparar origem e destino antes do corte (contagem, somas de verificação por faixa, amostragem de leituras duplicadas lidas dos dois lados) e ser escrita por quem não escreveu a cópia. Porque: erro na lógica de cópia e na de verificação costuma ser o mesmo erro se for da mesma pessoa.
32. **DEVE** existir caminho de reversão testado até o ponto de não retorno: depois do corte, replicar do destino de volta para a origem durante uma janela de observação, e só então apagar a origem. A replicação reversa começa antes de o destino aceitar escrita, e a volta usa o mesmo corte atômico da ida. Porque: problemas aparecem sob tráfego real, depois do corte.
33. **DEVE** a movimentação ser retomável e idempotente por etapa, com estado persistido no plano de controle. Porque: falha no meio de uma cópia de horas não pode exigir recomeço nem deixar o tenant em estado ambíguo.
34. **DEVE** a movimentação respeitar a residência: destino fora da região permitida é recusado pelo plano de controle, não apenas desencorajado. Porque: movimentação automática de rebalanceamento é o caminho clássico para violar residência sem perceber.
35. **DEVERIA** a movimentação ocorrer em janela de baixo uso do tenant e com limite de taxa de cópia. Porque: a cópia consome entrada e saída das duas unidades e degrada os vizinhos.
36. **DEVERIA** tolerar-se no corte, no máximo, uma pausa curta de escrita (da ordem de segundos) com requisições retidas e reenviadas, em vez de erro. Porque: clientes percebem erros; pausas curtas com retenção ficam invisíveis.
37. **DEVERIA** a movimentação de um tenant não coincidir com migração de schema ou implantação de versão naquele tenant ou nas unidades envolvidas (ver [evolução de schema](./09-evolucao-de-schema-e-versoes-entre-tenants.md)). Porque: duas mudanças simultâneas multiplicam as causas possíveis de falha.
38. **EVITAR** parar toda atividade do tenant, copiar e religar como estratégia padrão. Porque: só serve a tenants pequenos ou janelas de manutenção acordadas; escala mal com tamanho.
39. **EVITAR** mover vários tenants grandes ao mesmo tempo para a mesma unidade de destino. Porque: soma de cargas de cópia e de pós-corte satura o destino.

### Promoção e rebaixamento de modelo

40. **DEVE** a promoção (compartilhado para dedicado) ser tratada como movimentação entre unidades: o destino é uma unidade nova só do tenant, o catálogo passa a apontar para ela, e o dado do tenant é extraído da unidade compartilhada. Porque: reaproveita o mesmo ciclo, a mesma verificação e a mesma reversão.
41. **DEVE** a extração de dados do modelo compartilhado filtrar estritamente por identificador do tenant em todas as tabelas, inclusive as de relacionamento, filas, arquivos e índices externos. Porque: faltar uma tabela deixa dado do tenant (ou de outro) no lugar errado.
42. **DEVERIA** a promoção ser pensada no início como evolução natural: o código de aplicação não deve distinguir modelo compartilhado de dedicado; só a resolução da conexão muda. Porque: se a aplicação conhece o modelo, cada promoção vira projeto de código.
43. **DEVERIA** o rebaixamento (dedicado para compartilhado) exigir verificação de colisão de identificadores e de chaves de negócio antes de inserir no destino. Porque: identificadores únicos só dentro da unidade de origem colidem no destino compartilhado.
44. **DEVERIA** o isolamento de um tenant grande em partição própria dentro da mesma unidade ser o primeiro passo, e a mudança de máquina o segundo, separadamente. Porque: as duas etapas têm custos e riscos distintos e podem ser feitas em momentos diferentes.

### Residência de dados

45. **DEVE** a região permitida ser atributo do tenant no catálogo, definido no onboarding e imutável sem processo formal. Porque: é a fonte única que posicionamento, movimentação, backup e réplicas consultam.
46. **DEVE** a residência cobrir também cópias derivadas: backups, réplicas de leitura, logs, índices de busca, filas, caches e armazenamento de arquivos. Porque: residência vale para onde o dado repousa, não apenas para o banco principal.
47. **DEVERIA** o roteamento global entrar pela região mais próxima do usuário e encaminhar ao stamp do tenant na região correta, aceitando latência extra de ida e volta. Porque: usuário em trânsito deve ser atendido sem copiar o dado para fora da região.
48. **DEVERIA** consultas que cruzam regiões (relatórios globais) usarem agregados anonimizados ou publicados por unidade, não leitura direta entre regiões. Porque: evita que análise global vire canal de saída do dado residente.
49. **EVITAR** combinar posicionamento geográfico com um único critério: dentro de cada região, aplicar outro critério (tamanho, afinidade, hash) para balancear. Porque: geografia sozinha concentra carga onde há mais clientes.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há muitos tenants pequenos e uniformes | Pool com partições lógicas mapeadas a poucas unidades físicas, catálogo com indireção | Mapeie tenant direto a unidade se houver poucos tenants |
| O tenant exige isolamento forte, desempenho previsível ou contrato específico | Unidade dedicada (stamp ou banco próprio) registrada no catálogo | Mantenha em unidade compartilhada com quotas |
| A região é restrição legal | Filtre candidatos pela região antes de qualquer outro critério | Escolha por capacidade e custo |
| Um tenant domina o volume ou a carga da unidade | Isole em partição própria; depois mova a partição para unidade dedicada ou pouco carregada | Deixe na unidade compartilhada e monitore |
| A unidade está perto da capacidade proxy | Pare de alocar novos tenants nela; provisione unidade nova | Continue alocando |
| Tenant pequeno, janela de manutenção acordada | Movimentação com pausa total de escrita e cópia direta | Movimentação viva com sincronização iterativa |
| Tenant grande, sem janela | Movimentação viva: instantâneo, sincronização contínua, corte curto | Ver nota sobre banco com armazenamento compartilhado |
| Origem e destino compartilham o mesmo armazenamento persistente | Migre só estado de execução (cache, transações ativas) e propriedade; não copie dados | Copie dados (instantâneo mais mudanças) |
| Corte exige consistência com tráfego em andamento | Pausar e reter requisições por segundos, confirmar alcance da replicação, trocar o mapeamento, retomar | Aceite janela maior de indisponibilidade comunicada |
| Pausa de escrita não é tolerável e o banco permite modo duplo | Modo duplo (propriedade compartilhada por curto período, páginas puxadas sob demanda) | Corte com pausa curta |
| O catálogo está indisponível | Servir do cache para tenants conhecidos, até a idade máxima; recusar desconhecidos e bloqueados; suspender movimentações | Falhe fechado se não houver cache |
| O mapeamento no cache pode estar obsoleto | Versão do mapeamento na requisição, validação de propriedade na unidade, uma releitura | TTL curto apenas, aceitando erros transitórios |
| Número de unidades é pequeno e estável | Cache longo e invalidação por evento | Cache curto se movimentações são frequentes |
| Tenant precisa voltar ao modelo compartilhado | Rebaixamento com verificação de colisão de chaves | Mantenha dedicado e renegocie preço |

> Nota (posição minoritária): parte da literatura sugere que, em frotas com poucos tenants e unidades por tenant, não vale manter um catálogo e roteador dinâmicos: basta nomear cada unidade por convenção (por exemplo, um subdomínio por unidade) e deixar o cliente conectar-se diretamente. É válido enquanto não houver ponto de entrada único nem movimentação frequente; assim que qualquer um dos dois aparecer, o catálogo se torna necessário.

> Nota (posição minoritária): a técnica de migração por cópia mais cache mais transferência de propriedade (shared storage) e a técnica de modo duplo (shared nothing) são resultados acadêmicos com protótipos; sistemas de produção documentados tendem a usar replicação lógica ou cópia com registro de mudanças, verificação e corte com pausa curta, por serem mais simples de operar. Adote a segunda família como padrão e use as primeiras como referência de conceito.

## Checklist

**Ao planejar**

- [ ] O catálogo é a única fonte do mapeamento, está fora das unidades e tem plano de alta disponibilidade e replicação por região de entrada.
- [ ] Estão definidos os atributos do tenant que governam o posicionamento (plano, região, tamanho esperado, afinidade, isolamento).
- [ ] Há métrica de capacidade por unidade, medida em teste de carga, com alarme e processo para provisionar unidade nova.
- [ ] Existem pelo menos duas unidades desde o início.
- [ ] O roteador não tem lógica de negócio; a unidade valida a propriedade do tenant.
- [ ] A política de cache define TTL, invalidação por evento, versão do mapeamento e releitura única após erro de propriedade.
- [ ] A degradação por queda do catálogo está desenhada (servir do cache até a idade máxima, recusar desconhecidos e bloqueados, suspender movimentações).
- [ ] O ciclo de movimentação define instantâneo, sincronização, verificação independente, corte atômico, janela de reversão e limpeza.
- [ ] O plano de controle guarda o estado de cada movimentação e permite retomar de cada etapa.
- [ ] A residência de dados é atributo do tenant e cobre backups, réplicas, logs, filas, índices e arquivos.
- [ ] A aplicação não sabe se o tenant está em modelo compartilhado ou dedicado.
- [ ] Há plano de tratamento para o tenant grande: isolamento em partição própria e depois mudança de máquina.

**Ao revisar**

- [ ] Nenhum serviço mantém mapeamento próprio fora do catálogo ou do roteador.
- [ ] Mapeamento desconhecido ou inconsistente gera erro, não unidade padrão.
- [ ] Requisição (leitura ou escrita) a unidade que não é dona do tenant é rejeitada pela própria unidade.
- [ ] Teste de falha derrubou o catálogo e confirmou o comportamento definido.
- [ ] Uma movimentação de ponta a ponta foi ensaiada em ambiente com volume realista, incluindo reversão.
- [ ] O corte garante que só uma unidade aceita escrita; requisições retidas são reenviadas sem duplicar efeitos (idempotência).
- [ ] Rebalanceamento automático respeita a residência.
- [ ] O destino de movimentação não será saturado por cópias simultâneas.
- [ ] Origem só é apagada depois da janela de observação e da confirmação do tenant ou da operação.
- [ ] Filas, tarefas agendadas, arquivos e índices externos do tenant foram incluídos na movimentação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mapeamento tenant→unidade em variável de ambiente, arquivo de configuração ou código | Mover para o catálogo com versionamento e escrita controlada |
| Cada serviço tem seu próprio cache do mapa, com TTLs diferentes | Centralizar em roteador ou biblioteca única, com invalidação por evento |
| Unidade padrão para tenants não encontrados | Falhar fechado com erro explícito |
| Catálogo hospedado dentro de uma das unidades de dados | Hospedar à parte e replicar |
| Queda do catálogo derruba todos os tenants | Servir do cache, recusar só desconhecidos, exercitar a falha |
| Hash módulo N sem catálogo, e N precisa crescer | Mapeamento explícito ou partições lógicas com indireção |
| Tenants atribuídos em faixas sequenciais e os mais novos concentram carga | Posicionamento por critério explícito e capacidade livre |
| Única unidade em produção, com suposições de destino único no código | Ao menos duas unidades desde o início |
| Movimentação por exportar, parar, importar, religar para qualquer tamanho | Cópia viva com sincronização e corte curto; pausa total só para tenants pequenos |
| Corte sem verificação independente | Comparação de contagens, somas e leituras duplicadas, por outra pessoa |
| Origem apagada logo após o corte | Manter replicação reversa por uma janela de observação |
| Dois rebalanceamentos movem tenants grandes ao mesmo tempo para o mesmo destino | Limitar concorrência e taxa de cópia por unidade |
| Promoção para dedicado exige alterar código de acesso a dados | Resolução de conexão por tenant atrás de uma interface única |
| Rebalanceador move tenant para fora da região permitida | Restrição de residência validada no plano de controle |
| Backup ou réplica de tenant residente em outra região | Residência declarada em todos os artefatos derivados |
| Roteador contém regras de negócio (descontos, planos, funcionalidades) | Roteador só resolve o destino; regras ficam nas unidades |
| Tenant grande degrada vizinhos de forma recorrente | Isolar em partição própria e mover para unidade pouco carregada ou dedicada |
| Estado de movimentação só em memória do script de migração | Persistir estado e etapa no plano de controle |

## Exemplo agnóstico

Esquema neutro do catálogo (plano de controle) e do caminho de roteamento (plano de dados).

```text
tabela tenant_placement
  tenant_id          identificador, chave primária
  logical_partition  inteiro                 -- opcional, indireção
  unit_id            identificador da unidade
  model              'shared' | 'dedicated'
  allowed_region     texto                   -- residência
  tenant_state       estado técnico do tópico 08 ('ativo', 'migrando', 'suspenso', ...)
  mapping_version    inteiro crescente       -- incrementa a cada corte (época)
  plan               texto

tabela unit
  unit_id            identificador
  region             texto
  endpoint           texto
  capacity_limit     inteiro                 -- métrica proxy medida em teste
  tenants_assigned   inteiro                 -- vagas reservadas, inclusive de quem ainda está sendo criado
  state              'provisioning' | 'open' | 'full' | 'draining'

tabela movimento                             -- progresso persistido: a queda retoma da etapa gravada
  movimento_id, tenant_id, de, para, etapa, mapping_version_nova, atualizado_em
  no máximo um movimento aberto por tenant

tabela posse_local                           -- dentro de cada unidade: ela decide se é dona
  tenant_id, mapping_version
  modo               'dona' | 'congelada' | 'nao_dona'
  bloqueado          booleano                -- lista empurrada pelo plano de controle (segundo canal)

tabela partition_map                         -- usada quando há indireção
  logical_partition  inteiro
  unit_id            identificador
```

Posicionamento de tenant novo:

```text
função place(tenant):                                      -- repetível
  em uma transação do catálogo:
      se já existe tenant_placement(tenant): usar a unidade e a versão gravadas
      senão, se tenant.plan exige isolamento:
          unidade = inserir unit(state = 'provisioning', tenants_assigned = 1, capacity_limit = 1)
      senão:
          candidatas = unidades com region == tenant.allowed_region e state == 'open',
                       por menor carga e afinidade
          unidade = a primeira em que esta atualização afeta 1 linha:
              tenants_assigned += 1 ONDE unit_id = candidata E tenants_assigned < 0.8 * capacity_limit
          se nenhuma: disparar provisionamento de unidade; falhar com erro retentável
      se é novo: inserir tenant_placement(tenant, unidade, mapping_version = 1, tenant_state = 'provisionando')
  se unidade.state == 'provisioning':
      garantir_unidade_provisionada(unidade)              -- só depois de registrada: queda não deixa órfã
  unidade.criar_posse_se_ausente(tenant, versão gravada, modo = 'dona')
```

Roteamento com cache e validação na ponta:

```text
função rotear(requisição):
  tenant  = resolver_tenant(requisição)                   -- tópico 03
  entrada = cache.obter(tenant)
  se entrada ausente ou expirada: entrada = ler_do_catálogo(tenant)
  se entrada ausente: responder erro explícito            -- nunca unidade padrão
  se não permitido(entrada.tenant_state, requisição.operação): recusar   -- matriz do tópico 08
  resposta = unidade(entrada.unit_id).atender(requisição, tenant, entrada.mapping_version)
  se resposta == 'TENANT_NAO_E_MEU':                      -- cache obsoleto: uma releitura, uma repetição
      cache.invalidar(tenant)
      entrada = ler_do_catálogo(tenant)
      se entrada ausente: responder erro explícito
      resposta = unidade(entrada.unit_id).atender(requisição, tenant, entrada.mapping_version)
  retornar resposta

função ler_do_catálogo(tenant):
  se catálogo responde:
      cache.gravar_se_versão_maior_ou_igual(tenant, entrada, entrada.mapping_version)   -- atômico: leitura lenta não repõe o mapa antigo
      retornar entrada
  último = cache.último_valor(tenant)                     -- degradação
  se último existe e idade(último) < IDADE_MAXIMA: marcar métrica 'stale_served'; retornar último
  retornar nada                                           -- falha fechada

função unidade.atender(requisição, tenant, versão):
  em uma transação:
      p = posse_local(tenant), com trava compartilhada até o fim da transação
      se p ausente ou p.modo == 'nao_dona' ou p.mapping_version != versão: retornar 'TENANT_NAO_E_MEU'
      se p.bloqueado: recusar
      se p.modo == 'congelada' e requisição escreve: reter por segundos e repetir   -- corte em curso
      executar(requisição)
```

Movimentação viva de um tenant da unidade A para a unidade B. Cada etapa grava seu nome em `movimento` ao começar e pode ser reexecutada; depois de uma queda, o orquestrador continua da etapa gravada.

```text
função mover(tenant, A, B):
  etapa 'preparar':
      exigir B.region == tenant.allowed_region
      reservar vaga em B com a atualização condicional de place; transicionar(tenant, 'ativo' -> 'migrando')

  etapa 'copiar':
      B.carregar(A.criar_instantâneo(tenant))              -- A continua servindo; gravação por chave, repetir não duplica

  etapa 'sincronizar':
      aplicar em B as mudanças de A desde o último ponto gravado, até o atraso ficar pequeno

  etapa 'verificar':
      comparar contagens, somas por faixa e leituras duplicadas (A vs B)   -- por verificador independente
      se divergente: abortar: apagar o parcial em B, devolver a vaga, 'migrando' -> 'ativo'; A segue dona

  etapa 'cortar':
      cortar(tenant, de = A, para = B)

  etapa 'observar':
      monitorar erros e latência de B durante a janela
      se problema: cortar(tenant, de = B, para = A)        -- mesmo procedimento, com A já alcançada

  etapa 'limpar':                                          -- ponto de não retorno
      exigir que nenhuma requisição com a versão antiga chegue à origem há mais que a vida do cache
      parar a replicação reversa; remover os dados do tenant na unidade que não é dona; devolver a vaga dela
      transicionar(tenant, 'migrando' -> 'ativo')

função cortar(tenant, de, para):                           -- em nenhum instante as duas aceitam escrita
  versão = movimento.mapping_version_nova                  -- gerada e gravada uma vez por corte: repetir não incrementa
  de.posse_local(tenant).modo = 'congelada'                -- espera as transações em curso
  aplicar em 'para' o resto das mudanças; confirmar que alcançou 'de'
      se passar do limite de pausa ou divergir, e o catálogo ainda aponta para 'de':
          de.modo = 'dona'; abortar
  em uma transação do catálogo: unit_id = para, mapping_version = versão   -- decide a posse
  de.posse_local(tenant).modo = 'nao_dona'                 -- recusa leitura e escrita: 'TENANT_NAO_E_MEU'
  iniciar replicação reversa para -> de                    -- antes de qualquer escrita nova em 'para'
  para.posse_local(tenant) = (versão, 'dona', bloqueado = o do plano de controle)
  publicar 'mapeamento_mudou'(tenant); as requisições retidas são roteadas de novo
```

A promoção compartilhado→dedicado usa a mesma função: B é uma unidade nova do tenant, e a etapa "copiar" extrai das tabelas compartilhadas apenas as linhas filtradas por `tenant_id`.

## Referências

**Livros**

- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024), capítulos 5 (Tenant Management), 6 (Tenant Authentication and Routing) e 7 (Building Multi-Tenant Services) — https://www.oreilly.com/library/view/building-multi-tenant-saas/9781098140632/ — (não aberto: citado por conhecimento consolidado; as páginas da editora retornaram 403 ao acesso automatizado, e o sumário foi conferido apenas em resultados de busca) — embasa: catálogo/gestão de tenants como plano de controle e roteamento por tenant resolvido para a pilha; as regras de catálogo e roteamento são confirmadas pelas fontes abertas abaixo (padrões de stamps e roteador de células).
- Martin Kleppmann, *Designing Data-Intensive Applications* (O'Reilly, 2017), capítulo 6 (Partitioning: rebalanceamento, roteamento de requisições, número fixo de partições) — (não aberto: citado por conhecimento consolidado) — embasa: indireção por partições lógicas em número fixo, rebalanceamento sem reatribuir todas as chaves e serviço de coordenação como fonte do mapeamento; confirmado pelo padrão de sharding abaixo (partições virtuais) e pelo relato de 480 partições lógicas.

**Artigos/papers**

- Das, Nishimura, Agrawal, El Abbadi, *Albatross: Lightweight Elasticity in Shared Storage Databases for the Cloud using Live Data Migration* (VLDB 2011) — https://www.vldb.org/pvldb/vol4/p494-das.pdf — embasa: migração viva em três fases (instantâneo do cache, cópia iterativa de mudanças até estabilizar, transferência atômica de propriedade com protocolo de confirmação em duas fases e notificação ao roteador), janela de indisponibilidade da ordem de 300 ms, tolerância a falha antes e depois do corte.
- Elmore, Das, Agrawal, El Abbadi, *Zephyr: Live Migration in Shared Nothing Databases for Elastic Cloud Platforms* (SIGMOD 2011) — https://cs.brown.edu/courses/csci2270/archives/2012/papers/migration/zephyr.pdf — embasa: migração em modos init, dual e finish, com puxada de páginas sob demanda e empurrão assíncrono, sem indisponibilidade total e com poucos aborts; correção na presença de falhas.

**Blogs**

- Notion, *Herding elephants: Lessons learned from sharding Postgres at Notion* — https://www.notion.com/blog/sharding-postgres-at-notion — embasa: chave de partição por espaço de trabalho, 480 partições lógicas em 32 bancos (número com muitos divisores), roteamento na aplicação, escrita dupla, preenchimento retroativo, verificação por leituras sombra feita por pessoas diferentes, corte e caminho de reversão; lição de começar antes.
- Notion, *The Great Re-shard: adding Postgres capacity (again) with zero downtime* — https://www.notion.com/blog/the-great-re-shard — embasa: expansão de 32 para 96 bancos por replicação lógica, verificação por leituras sombra, corte por banco em quatro etapas (pausar tráfego, confirmar alcance da replicação, trocar o mapeamento e revogar acesso à origem, retomar), replicação reversa para reversão e pausa percebida de cerca de um segundo.
- Citus Data, *A Look at Isolating Tenants To Improve Database Performance* (2017) — https://www.citusdata.com/blog/2017/03/15/a-look-at-isolating-tenants/ — embasa: tenant grande como caso de cauda pesada, isolamento em partição própria como etapa separada da movimentação para nó dedicado.
- Citus Data, *Citus 11.1 shards your Postgres tables without interruption* (2022) — https://www.citusdata.com/blog/2022/09/19/citus-11-1-shards-postgres-tables-without-interruption/ — embasa: isolamento de tenant e rebalanceamento por replicação lógica sem bloquear escritas; rebalanceador em tarefas de fundo com retentativa e cancelamento.

**Sites/guias de referência**

- Microsoft, Azure Architecture Center, *Deployment Stamps pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/deployment-stamp — embasa: stamps como unidades que servem subconjunto de tenants, capacidade medida por proxy, mínimo de dois stamps, dificuldade de mover tenant entre stamps, serviço de roteamento tenant→stamp que precisa ser altamente disponível e replicado entre regiões, residência por região.
- Microsoft, Azure Architecture Center, *Sharding pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/sharding — embasa: estratégias de lookup, intervalo, hash e geográfica; partições virtuais; mapa de shards com cache e invalidação; passos de movimentação por tenant (suspender, mover, atualizar mapa, invalidar cache, retomar); tenants de alto valor em shards dedicados e de baixo valor em shards densos; preferência por shards pequenos.
- Microsoft, Azure Architecture Center, *Architectural approaches for a multitenant solution* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/overview — embasa: stamps de tenant único ou multitenant, custo e dificuldade de operar uma frota de stamps dedicados, necessidade de automação.
- AWS, *Reducing the Scope of Impact with Cell-Based Architecture*, seção Cell routing — https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/cell-routing.html — embasa: roteador simples, escalável, sem lógica de negócio, que mantém o mapeamento chave de partição→célula e continua operando quando uma célula fica inacessível.
