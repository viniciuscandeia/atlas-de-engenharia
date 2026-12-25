---
assunto: multi-tenancy
topico: noisy-neighbor
resumo: "Como a carga de um tenant degrada os demais em recursos compartilhados e como detectar, atribuir, limitar, isolar ou promover o tenant para recursos dedicados."
quando_ler: "ao projetar filas, workers, pools de conexão, caches ou bancos compartilhados entre tenants, ou ao investigar lentidão que atinge vários tenants ao mesmo tempo"
relacionados: [multi-tenancy/01-fundamentos-e-modelos-de-tenancy, multi-tenancy/06-quotas-por-tenant, multi-tenancy/07-posicionamento-e-roteamento-de-tenants, multi-tenancy/11-observabilidade-e-medicao-por-tenant, multi-tenancy/13-antipadroes-e-evolucao-da-arquitetura-multi-tenant, resiliencia-e-tolerancia-a-falhas, mensageria-e-processamento-assincrono, escalabilidade-e-performance]
---
# Noisy neighbor: contenção de recursos compartilhados e justiça entre tenants

## Conceitos

**Vizinho barulhento (noisy neighbor)**: situação em que a atividade de um tenant degrada o desempenho ou a disponibilidade de outro porque ambos usam o mesmo recurso finito. O problema é inerente ao compartilhamento: quem compartilha ganha eficiência de custo e aceita risco de interferência. Não se elimina em um recurso compartilhado, só se reduz probabilidade e raio de impacto.

**Duas formas de ocorrência**

- *Um tenant dominante*: um tenant consome quase tudo no pico e os demais recebem falhas ou lentidão. Quem chega primeiro tende a ser atendido; os outros sofrem.
- *Soma de muitos pequenos*: nenhum tenant é grande, mas padrões de uso coincidentes (picos sincronizados: fechamento mensal, início do expediente, rotinas agendadas no mesmo horário) somam demanda acima da capacidade.

**Na maioria dos casos o tenant não tem intenção** e muitas vezes não sabe que causa o problema. Um tenant malicioso (abuso deliberado ou ataque distribuído) é o mesmo problema com outra causa. Trate tudo como **governança de recursos**, não como falha de cliente.

**Recursos compartilhados por onde a interferência passa**

| Recurso | Como um tenant afeta os outros |
|---|---|
| CPU e memória de instâncias de aplicação | consulta, relatório ou serialização caros ocupam threads e pressionam coleta de lixo ou swap |
| Pool de threads/workers | tarefas lentas de um tenant ocupam todos os workers; as demais esperam |
| Pool de conexões com o banco | um tenant com consultas longas ou muitas requisições concorrentes segura todas as conexões |
| E/S de disco e rede | varredura completa, exportação ou importação saturam a banda |
| Banco de dados (CPU, buffer, locks, log) | consulta sem índice, transação longa, bloqueio de linhas ou tabela, escrita em massa |
| Cache compartilhado | um tenant com grande conjunto de dados expulsa as entradas quentes dos demais; chaves quentes concentram tráfego em um nó |
| Filas de mensagens | um lote grande de um tenant cria atraso para todos atrás dele |
| Dependências externas (APIs de terceiros, e-mail, pagamentos) | limite de taxa da dependência é consumido por um tenant |
| Limites de plataforma (descritores, portas, slots de execução simultânea) | esgotamento global por um tenant |

**Modelo mental de justiça**: o objetivo é cada tenant ter a experiência de um sistema dedicado, mesmo compartilhando. Na prática: cada tenant tem uma **parcela garantida**, pode **tomar emprestada** capacidade ociosa e **devolve-a quase instantaneamente** quando o dono precisa. Capacidade parada não beneficia ninguém; capacidade emprestada sem devolução vira interferência.

**Eficiência × previsibilidade**: quanto mais compartilhado, mais barato e mais exposto a interferência; quanto mais isolado, mais previsível e mais caro. Quotas e limites reduzem a disponibilidade percebida de um tenant mesmo quando há capacidade sobrando (paradoxo da quota): por isso a capacidade ociosa deve ser emprestável, com prioridade para quem a possui.

**Distribuição desigual de tamanho**: tenants quase sempre seguem cauda longa. Poucos tenants respondem por boa parte da carga. Projete para o tenant maior que o plano prevê, não para o tenant médio.

## Regras

1. **DEVE** identificar o tenant em cada requisição, tarefa e mensagem desde a entrada e propagá-lo até cada recurso compartilhado (ver [03](./03-resolucao-e-propagacao-do-contexto-de-tenant.md)). Porque: sem o identificador não há atribuição, medição nem limitação por tenant.
2. **DEVE** medir consumo por tenant dos recursos compartilhados (CPU, tempo de banco, conexões em uso, bytes, itens de fila, custo de requisição), não só o consumo agregado. Porque: o agregado mostra o sintoma; só o consumo por tenant mostra quem causa e quem sofre (ver [11](./11-observabilidade-e-medicao-por-tenant.md)).
3. **DEVE** medir a experiência do tenant afetado (latência, taxa de erro, idade da fila por tenant) e comparar com a linha de base do próprio tenant. Porque: falhas num tenant que não consome muito indicam que ele é vítima.
4. **DEVE** aplicar limite de concorrência e de taxa por tenant em todo recurso compartilhado com fila, pool ou capacidade finita, e não só na borda. Porque: sempre passa alguma carga pelo controle da entrada; cada camada precisa da própria proteção.
5. **DEVE** dar a cada tenant uma fila lógica própria (ou por classe) em filas e workers compartilhados e escalonar entre elas com algoritmo justo, nunca em FIFO global único. Porque: no FIFO global o lote de um tenant atrasa todos os que chegam depois dele.
6. **DEVE** impor teto de conexões de banco por tenant (ou por classe de tenant) abaixo do tamanho total do pool e reservar parcela do pool para cargas interativas. Porque: um único tenant pode esgotar o pool e parar todos os outros.
7. **DEVE** separar cargas interativas de cargas em lote (importações, exportações, relatórios, reprocessamentos) em pools de workers, filas e, quando possível, conexões distintos. Porque: lote tolera atraso e consome muito; interativo é sensível a latência.
8. **DEVE** impor limites de custo por operação (máximo de registros retornados, tempo máximo de consulta, tamanho máximo de lote, paginação obrigatória). Porque: o custo de uma requisição varia por ordens de grandeza; limitar só a contagem de requisições não protege.
9. **DEVE** cobrar quotas pelo custo real da operação quando o custo variar muito (cobrar o mínimo na admissão e debitar o custo real depois, permitindo saldo negativo temporário). Porque: um tenant com poucas requisições caras pode esgotar o recurso.
10. **DEVE** responder à violação de limite com sinal explícito de limite excedido por tenant (distinto de falha do servidor) e tornar os limites conhecidos do cliente. Porque: o cliente precisa distinguir "excedi meu limite" de "o serviço falhou" para recuar sem martelar.
11. **DEVERIA** permitir que um tenant use capacidade ociosa acima do seu limite e só rejeitar o excedente quando outros tenants passarem a precisar dessa capacidade. Porque: quota rígida com capacidade sobrando reduz disponibilidade sem benefício.
12. **DEVERIA** adotar limite com balde de fichas de dois níveis (reserva grande de recarga lenta + reserva pequena de recarga rápida) quando precisar de rajadas com taxa de pico limitada. Porque: rajada grande demais anula o controle de taxa.
13. **DEVERIA** priorizar por classe de criticidade e por plano (crítico, padrão, descartável, em lote), com a prioridade valendo só quando há pressão. Porque: sob sobrecarga o sistema deve rejeitar primeiro o que é adiável.
14. **DEVERIA** aplicar shuffle sharding (cada tenant mapeado a um pequeno subconjunto de workers, filas ou nós) quando houver muitos tenants e a falha de um precisar atingir poucos. Exige que cada tenant funcione com um worker a menos: cliente que tenta outro e folga de capacidade em cada um. Porque: poucos tenants dividem o subconjunto inteiro com o infrator; os que dividem só parte seguem atendidos pelo restante.
15. **DEVERIA** limitar a concorrência de cada tenant em cada pool com concessões que expiram (não contador que depende de decremento, ver [quotas](./06-quotas-por-tenant.md)), dimensionando pela lei de Little (concorrência = taxa de chegada × latência). Porque: com dependência lenta, a mesma taxa exige muito mais threads e esgota o pool.
16. **DEVERIA** definir critérios objetivos e automáticos de promoção de tenant para recursos dedicados (consumo sustentado acima de X% da capacidade do pool, violações recorrentes de limite, exigência contratual) (ver [07](./07-posicionamento-e-roteamento-de-tenants.md)). Porque: promover por reclamação é lento e injusto.
17. **DEVERIA** distribuir carga agendada com variação (jitter) e permitir que o tenant escolha janela de execução de lotes. Porque: rotinas agendadas no mesmo minuto geram picos sincronizados.
18. **DEVERIA** reordenar o atendimento da fila para processar dados recentes antes de acúmulos antigos quando houver backlog (separar tráfego antigo em fila de atraso), desde que o item perca valor com o tempo e o consumidor não dependa de ordem; em fluxo ordenado por chave, mantenha a ordem dentro da chave e desvie só chaves inteiras. Porque: um backlog de uma hora pode levar várias horas para esgotar sem essa separação.
19. **EVITAR** tratar o noisy neighbor só com mais capacidade. Porque: o consumo do tenant dominante cresce junto e o custo sobe para todos; a capacidade ociosa sem governança só adia o problema.
20. **EVITAR** limitar por contagem global ("N requisições por segundo no serviço") quando a causa é um tenant. Porque: o limite global rejeita tenants inocentes e deixa o culpado.
21. **EVITAR** rastrear contadores por tenant sem limite de memória quando a chave tem cardinalidade alta (por IP, por objeto, por linha). Porque: a memória cresce sem limite; use estruturas de memória limitada (maiores consumidores, filtros de contagem).
22. **EVITAR** retentativas ilimitadas em resposta a limite excedido. Porque: retentativa multiplica a carga; use no máximo 3 tentativas por requisição e orçamento de retentativas (cerca de 10% das requisições) e falhe rápido em sistemas síncronos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há muitos tenants e o número de combinações de subconjuntos (C(n,k)) excede o de tenants | Shuffle sharding: subconjunto fixo por tenant, escolha do menos carregado no subconjunto | Particionamento fixo por grupos |
| Poucos tenants (dezenas) com alto risco | Fila e pool dedicados por tenant | Pool fixo de filas com tenants mapeados por hash a um subconjunto |
| Centenas ou milhares de tenants em fila compartilhada | Fila lógica por tenant com escalonamento justo, limite de concorrência por tenant e desvio do excedente para fila de transbordo | Fila por classe (interativo, lote) com limites por tenant |
| Tenant excede o limite mas há capacidade ociosa | Admitir o excedente, sinalizar o tenant e a operação | Rejeitar com sinal de limite excedido |
| Tenant excede limite e outros precisam da capacidade | Rejeitar o excedente do infrator, preservando a parcela dos demais | Reduzir temporariamente a prioridade do infrator |
| Cargas interativas e em lote coexistem | Pools separados, lote com prioridade baixa e janela de execução | Reservar parcela mínima do pool para interativo e limitar lote |
| Tenant causa interferência sustentada, mesmo limitado | Promover a recursos dedicados (réplica, pool, partição, célula) | Subir o limite e a cobrança do plano |
| Tenant grande por contrato desde o início | Dedicado desde a entrada (modelo silo ou híbrido, ver [01](./01-fundamentos-e-modelos-de-tenancy.md)) | Compartilhado com limites e monitoramento |
| Dependência externa com limite próprio | Orçamento de chamadas por tenant dentro do limite da dependência, fila por tenant na saída | Limite global simples (risco de um tenant consumir todo) |
| Cache compartilhado sofre com um tenant | Reserva ou espaço de nomes com teto por tenant e política de expulsão por tenant | Cache dedicado ao tenant dominante |
| Custo por requisição varia muito | Quota por custo estimado, com débito do custo real | Quota por contagem de requisições |
| Violação vem de cliente mal escrito ou laço de retentativas | Regra reativa por atributo (cliente, rota, origem) com modo de avaliação antes de aplicar | Limite por tenant |
| Pico sincronizado de muitos tenants pequenos | Jitter, janelas de lote por tenant, capacidade para pico agregado | Autoescala por fila e backpressure |

> Nota (posição minoritária): parte dos autores prefere isolamento estático (parcela fixa por tenant, sem empréstimo) para obter previsibilidade total e simplificar a lógica, aceitando ociosidade. A posição dominante adotada aqui é permitir empréstimo de capacidade ociosa com devolução imediata, pois a ociosidade anula o ganho econômico de compartilhar.

> Nota (divergência de acoplamento): em alguns sistemas, a admissão acoplada ao particionamento (limite por partição) causou rejeições mesmo com capacidade de tabela disponível; a evolução foi desacoplar o controle de admissão (controle global com baldes locais) mantendo limites por partição só como defesa em profundidade.

## Checklist

**Ao planejar**

- [ ] Mapeei os recursos compartilhados (aplicação, workers, pool de conexões, banco, cache, filas, dependências externas) e o que acontece quando um tenant os esgota.
- [ ] Identifiquei o tenant maior possível e a distribuição de tamanhos esperada (cauda longa).
- [ ] Cada requisição, tarefa e mensagem carrega o identificador do tenant até o recurso.
- [ ] Separei cargas interativas de cargas em lote em pools, filas e conexões.
- [ ] Defini limites por tenant (concorrência, taxa, custo por operação, tamanho de lote) em cada camada, não só na borda.
- [ ] Defini política de empréstimo de capacidade ociosa e de devolução.
- [ ] Defini classes de prioridade (por plano e por criticidade) e o que é rejeitado primeiro.
- [ ] Defini critério e procedimento para promover tenant a recurso dedicado.
- [ ] Defini métricas por tenant e alarmes (uso, saturação, idade de fila, rejeições).
- [ ] Documentei limites para os clientes e o sinal de limite excedido.
- [ ] Previ jitter e janelas para tarefas agendadas.

**Ao revisar**

- [ ] Existe algum FIFO global compartilhado entre tenants sem escalonamento justo?
- [ ] Algum tenant pode ocupar todas as conexões, threads ou slots do pool?
- [ ] Algum caminho executa consulta ou operação sem limite de registros, tempo ou tamanho?
- [ ] Os limites rejeitam o infrator e preservam os demais, sem afetar o agregado?
- [ ] Retentativas têm teto e orçamento; clientes recuam ao receber sinal de limite?
- [ ] Contadores por tenant têm memória limitada para chaves de alta cardinalidade?
- [ ] Há backlog por tenant observável (idade da mensagem mais antiga, não só profundidade total)?
- [ ] O limite foi testado com carga real de um tenant dominante (teste de interferência)?
- [ ] Regras novas de limitação passaram por modo de avaliação antes de valer?
- [ ] Há trilha de auditoria de mudanças de limite e de promoções?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Latência sobe para vários tenants no mesmo horário em que um tenant roda importação | Separar lote de interativo; fila e concorrência por tenant; janela de execução |
| Tenant pequeno recebe erros enquanto o consumo agregado está normal | Medir por tenant; verificar fila ou pool dedicado ao pequeno; reservar parcela mínima |
| Pool de conexões esgotado e todos os tenants em timeout | Teto de conexões por tenant; limite de duração de consulta; reserva para interativo |
| Fila única com backlog de horas depois de um lote de um tenant | Fila lógica por tenant, transbordo do excedente, tráfego antigo em fila separada |
| Autoescalar a cada pico de um tenant e custo explode | Limite por tenant e cobrança por uso; promoção a dedicado do tenant dominante |
| Limite global rejeita tenants inocentes | Limite por tenant com empréstimo de ociosidade |
| Cache com baixo acerto após importação de um tenant | Teto de espaço por tenant e política de expulsão por tenant |
| Retentativas em cascata multiplicam o tráfego | Máximo de 3 tentativas, orçamento de 10%, falha rápida, retentativa só na camada imediatamente acima |
| Cliente sem informação sobre limite recebe erros sem explicação | Sinal de limite excedido, documentação dos limites e visibilidade de consumo |
| Tenant dominante nunca é movido; todos reclamam | Critérios objetivos de promoção e monitoramento de tenants no topo da cauda |
| Cargas agendadas todas às 00:00 | Jitter, janelas por tenant |
| Limites só na borda, nada nas camadas internas | Limitação em cada camada compartilhada (worker, banco, cache) |
| Diagnóstico depende de adivinhar quem causou | Atribuição por tenant em métricas, traços e logs |

## Exemplo agnóstico

Escalonamento justo com filas lógicas por tenant e limite de concorrência por tenant, em pseudocódigo.

```
estruturas:
  fila[tenant][classe]    // fila lógica por tenant e classe (ordem de chegada interna)
  concessoes[tenant]      // tarefas em execução: {tarefa_id, vence_em}; vencida não conta
  limite_conc[tenant]     // teto de concorrência (depende do plano)
  peso[tenant]            // peso para justiça (depende do plano)
  credito[tenant]         // déficit acumulado (round-robin ponderado por déficit)
  classe[tarefa]          // INTERATIVA | LOTE

enfileirar(tarefa):
  se tarefa.classe == LOTE e idade_atraso(tarefa.tenant) > LIMITE_ATRASO:   // só se a ordem não importa
      enviar para transbordo[tarefa.tenant]   // processado só com ociosidade
      retornar
  fila[tarefa.tenant][tarefa.classe].adicionar(tarefa)

proximo_trabalho(pool):                       // chamado por cada worker livre; seção atômica
  candidatos = tenants com fila[t][pool.classe] não vazia
               e concessoes_nao_vencidas(t) < limite_conc[t]
  se vazio: retornar nada
  para t em candidatos: credito[t] += peso[t]
  escolhido = argmax(credito[t] sobre candidatos)
  tarefa = fila[escolhido][pool.classe].retirar()     // volta à fila se a concessão vencer
  concessoes[escolhido].adicionar(tarefa.id, vence_em = agora + VALIDADE)
  credito[escolhido] = max(credito[escolhido] - custo_estimado(tarefa), -DIVIDA_MAXIMA)
  se filas de escolhido vazias: credito[escolhido] = min(credito[escolhido], 0)   // ocioso não acumula
  retornar tarefa

durante a execução:                           // worker que morre para de renovar e a vaga volta sozinha
  renovar a concessão antes de vencer; se a renovação falhar, interromper a tarefa

ao_terminar(tarefa, custo_real):
  se concessoes[tarefa.tenant].remover(tarefa.id) não removeu: retornar   // venceu ou já terminou
  credito[tarefa.tenant] -= (custo_real - custo_estimado(tarefa))  // débito do custo real
  registrar métricas (tenant, classe, custo_real, tempo_na_fila)

admissao(tenant, operacao):
  balde = baldes[tenant]                      // dois níveis: grande/lento e pequeno/rápido
  custo = custo_minimo(operacao)
  se balde.tem(custo): balde.debitar(custo); admitir
  senão se capacidade_ociosa_global() > margem: admitir_marcando_excedente
  senão: rejeitar com LIMITE_EXCEDIDO_POR_TENANT

atribuicao_periodica():                       // detecção
  para cada recurso: calcular participação de cada tenant
  se participação[t] > LIMIAR por N janelas: sinalizar t como candidato a limite ou promoção
  se latência_do_tenant[t] > linha_de_base[t] e participação[t] baixa: sinalizar t como vítima
```

Shuffle sharding de tenants em filas:

```
N = 16 filas, K = 2 por tenant → combinações = C(16,2) = 120
subconjunto(tenant) = escolhe K filas por permutação determinística de hash(tenant)
enfileirar(msg): entre as K filas do tenant, usar a menos carregada
resultado, com um tenant em pico enchendo as suas 2 filas:
  1 em 120 tenants (0,8%) tem as mesmas duas filas: impacto total
  28 em 120 (23%) dividem uma fila: seguem atendidos pela outra, se ela tiver folga para o desvio
  com 8 grupos fixos de 2 filas: 1 em 8 tenants (12,5%) sofre impacto total
```

## Referências

**Livros**

- Betsy Beyer et al., *Site Reliability Engineering*, cap. 21 "Handling Overload" — https://sre.google/sre-book/handling-overload/ — embasa: quotas por cliente que somam mais que a capacidade, throttling adaptativo no cliente, criticidade em quatro níveis, descarte de carga em lote primeiro, limite de 3 retentativas e orçamento de 10%.
- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024), capítulos sobre isolamento de recursos e noisy neighbor (não aberto: citado por conhecimento consolidado) — embasa: pooling versus silo e limitação por tenant; a regra correspondente foi confirmada pelas fontes abertas Azure Architecture Center e Amazon Builders' Library abaixo.

**Artigos/papers**

- Shue, Freedman, Shaikh, *Performance Isolation and Fairness for Multi-Tenant Cloud Storage* (OSDI 2012) — https://www.usenix.org/conference/osdi12/technical-sessions/presentation/shue — embasa: justiça ponderada (max-min) por tenant via colocação de partições, alocação de pesos, seleção de réplica e filas justas ponderadas; sobrecarga baixa. Só o resumo foi lido.
- Elhemali et al., *Amazon DynamoDB: A Scalable, Predictably Performant, and Fully Managed NoSQL Database Service* (USENIX ATC 2022) — https://www.usenix.org/system/files/atc22-elhemali.pdf — embasa: evolução do controle de admissão (baldes por partição, rajada, capacidade adaptativa, controle global de admissão com baldes locais e limites por partição como defesa em profundidade).

**Blogs**

- Amazon Builders' Library, *Fairness in multi-tenant systems* — https://builder.aws.com/content/3Eupj3d2bo4fEvlzYbICMZNhQ3B/fairness-in-multi-tenant-systems — embasa: justiça, descarte de carga, quotas, capacidade empilhada versus alocada, quota por custo, balde de fichas, controle de admissão distribuído, estruturas para alta cardinalidade, paradoxo da quota.
- Amazon Builders' Library, *Workload isolation using shuffle-sharding* — https://builder.aws.com/content/3F06NpJ8YeoIGP8VHTw4n81pFn8/workload-isolation-using-shuffle-sharding — embasa: matemática do raio de impacto (C(n,k)), requisitos (clientes tolerantes a falha, folga de capacidade, mapeamento virtual).
- Amazon Builders' Library, *Avoiding insurmountable queue backlogs* — https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs — embasa: fila por cliente versus conjunto de filas por subconjunto, transbordo, tráfego antigo em fila separada, limite de concorrência por carga, lei de Little, idade da fila como métrica.

**Sites/guias de referência**

- Azure Architecture Center, *Noisy Neighbor antipattern* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/noisy-neighbor/noisy-neighbor — embasa: duas formas de ocorrência, ações de cliente e de provedor, detecção por consumo por tenant, restrição de operações, QoS, balanceamento de tenants.

Tópicos relacionados: [quotas por tenant](./06-quotas-por-tenant.md), [posicionamento e roteamento](./07-posicionamento-e-roteamento-de-tenants.md), [observabilidade por tenant](./11-observabilidade-e-medicao-por-tenant.md), [antipadrões](./13-antipadroes-e-evolucao-da-arquitetura-multi-tenant.md), [bulkhead, rate limiting e load shedding](../resiliencia-e-tolerancia-a-falhas/), [justiça em filas](../mensageria-e-processamento-assincrono/), [capacity planning](../escalabilidade-e-performance/).
