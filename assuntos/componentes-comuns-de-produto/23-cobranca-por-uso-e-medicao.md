---
assunto: componentes-comuns-de-produto
topico: cobranca-por-uso-e-medicao
resumo: "Pipeline de medição para cobrança por consumo: evento de uso com identificador único, deduplicação, eventos tardios, agregação por janela, fechamento e correção do período, rating, créditos pré-pagos, visibilidade ao cliente e auditoria."
quando_ler: "ao projetar cobrança baseada em consumo (por requisição, token, GB, assento ativo), ao definir como eventos de uso viram valor em fatura, ou ao investigar divergência entre uso medido e valor cobrado"
relacionados: [componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas, componentes-comuns-de-produto/19-catalogo-precos-e-entitlements, componentes-comuns-de-produto/20-ciclo-de-vida-de-assinaturas, componentes-comuns-de-produto/21-faturamento-e-documentos-de-cobranca, componentes-comuns-de-produto/22-coleta-de-pagamentos-e-inadimplencia, componentes-comuns-de-produto/24-conciliacao-financeira-e-reconhecimento-de-receita, multi-tenancy, engenharia-de-dados-e-analitica, mensageria-e-processamento-assincrono, resiliencia-e-tolerancia-a-falhas]
---
# Cobrança por uso e medição

## Conceitos

**Cobrança por uso** (usage-based billing) cobra o cliente pelo consumo medido de um recurso, não por um valor fixo. O sistema precisa transformar fatos de consumo, emitidos por vários serviços, em valor monetário defensável. Como o resultado vira dinheiro e fatura, o pipeline tem exigência de exatidão que um pipeline de analytics não tem.

**Três estágios com responsabilidades separadas.** Misturá-los é a causa mais comum de sistemas impossíveis de corrigir:

| Estágio | Pergunta que responde | Entrada | Saída | Conhece preço? |
|---|---|---|---|---|
| Medição (metering) | "O que foi consumido, por quem, quando?" | Fatos emitidos pelo produto | Eventos de uso validados, únicos e imutáveis | Não |
| Agregação | "Quanto foi consumido por cliente, medida e janela?" | Eventos de uso | Quantidades por (cliente, medida, janela) | Não |
| Precificação (rating) | "Quanto isso custa pelas regras vigentes?" | Quantidades + plano/tarifa vigente | Linhas de cobrança com valor | Sim |

O faturamento (ver [21-faturamento-e-documentos-de-cobranca](./21-faturamento-e-documentos-de-cobranca.md)) consome as linhas de cobrança; a razão contábil (ver [18-razao-contabil-de-partidas-dobradas](./18-razao-contabil-de-partidas-dobradas.md)) registra o efeito financeiro. A medição nunca grava dinheiro; só o rating converte quantidade em valor.

**Unidade cobrável (medida).** É a grandeza que o cliente entende e que o produto consegue observar de forma objetiva e auditável: chamadas, minutos, GB-hora armazenados, tokens, mensagens, assentos ativos no mês. Boa medida: (a) correlaciona com valor percebido pelo cliente; (b) é observável sem ambiguidade no ponto de origem; (c) é explicável em uma frase; (d) não pode ser inflada pelo cliente de forma barata. Uma medida tem tipo de agregação:

- **Contador** (soma de incrementos): requisições, tokens. Soma por janela.
- **Valor distinto** (contagem de únicos): usuários ativos no mês. Exige conjunto de chaves, não soma.
- **Máximo/pico**: maior número de instâncias simultâneas no período.
- **Gauge/nível amostrado** (último valor vence por janela): armazenamento. O consumo (GB-hora) é derivado da evolução do nível ao longo do tempo.

**Tempo do evento versus tempo de processamento.** O evento carrega o instante em que o consumo ocorreu (`occurred_at`); o sistema registra separadamente quando o recebeu (`received_at`). A atribuição ao período de cobrança usa `occurred_at`. Esse é o modelo de "tempo de evento" da teoria de processamento de streams (ver [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/)), mas aqui a consequência é financeira: um evento tardio muda uma fatura.

**Cobrança antecipada versus postecipada.** Na postecipada (in arrear), cobra-se o consumo após o período; faixas e tarifas escalonadas só funcionam assim, pois o total só é conhecido ao final. Na antecipada, cobra-se um compromisso ou pacote no início, e o consumo é abatido de um saldo (créditos pré-pagos, ver abaixo).

**Exatidão: dinheiro versus aproximação.** Distinga dois usos dos mesmos dados:

- *Caminho de cobrança*: exige contagem exata e determinística, reprodutível. Erro de 0,1% é divergência de fatura.
- *Caminho de visibilidade* (painel de consumo, alertas): aceita aproximação e atraso de segundos a minutos, desde que o número final da fatura venha do caminho exato e a diferença seja explicada ao cliente ("estimativa, sujeita a fechamento").

"Exactly-once" de ponta a ponta não é uma propriedade que a infraestrutura entrega; é um resultado obtido por entrega pelo menos uma vez + deduplicação por identificador estável + processamento determinístico e idempotente. Ver também [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/) para deduplicação no consumidor de mensagens (fora do escopo deste tópico) e [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/) para janelas e marcas d'água como técnica.

**Escopo.** Este tópico cobre o pipeline para cobrança do cliente. Não cobre quotas e limites por tenant, nem medição de custo interno por tenant (ver [multi-tenancy](../multi-tenancy/) e [custo-e-eficiencia](../custo-e-eficiencia/)), nem algoritmos de rate limiting (ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/)). Teto de gasto contratual (cobrança) é coberto aqui; limite técnico de uso (proteção da plataforma) não.

## Regras

### Definição do evento e da medida

1. **DEVE** definir cada medida cobrável em um catálogo versionado: nome, unidade, tipo de agregação, granularidade mínima, propriedades permitidas como dimensão, fonte única de emissão. Porque: sem definição única, dois serviços emitem a mesma "chamada" com semânticas diferentes e a fatura não é explicável.
2. **DEVE** emitir eventos com: `event_id` único e estável, `customer_id` (identificador imutável, nunca nome ou e-mail), `measure`, `quantity` (decimal exato, nunca ponto flutuante binário), `occurred_at` (instante da ação, em UTC), `properties` (dimensões), `schema_version` e `correlation_id` para a requisição de origem. Porque: cada campo sustenta uma garantia posterior (deduplicação, período, auditoria, evolução).
3. **DEVE** gerar o `event_id` na origem de forma determinística a partir do fato (por exemplo, derivado do identificador da requisição + medida), e não no momento do envio. Porque: o reenvio da mesma operação precisa produzir o mesmo identificador; um identificador aleatório gerado a cada tentativa derrota a deduplicação.
4. **DEVE** registrar quantidades na granularidade atômica (entrada e saída separadas, não total) e deixar o rating compor. Porque: mudar a regra de preço depois não exige reemitir história.
5. **EVITAR** derivar a medida de logs de aplicação ou de métricas de observabilidade amostradas. Porque: logs perdem e duplicam linhas, e a amostragem é incompatível com cobrança exata. Emita evento de uso dedicado, no ponto da transação.
6. **EVITAR** medir o que o cliente não consegue verificar ou entender. Porque: contestação sem prova que o cliente reconheça vira perda de confiança e disputa.

### Ingestão e deduplicação

7. **DEVE** gravar o evento em fila ou log durável com entrega pelo menos uma vez antes de qualquer processamento, e confirmar ao emissor só após a gravação durável. Porque: perder um evento é receita perdida e não é detectável depois.
8. **DEVE** deduplicar por `event_id` (ou `idempotency_key` do lote) antes de contar, com restrição de unicidade no armazenamento ou em um registro de chaves vistas. Porque: pelo menos uma vez implica duplicatas por retentativa e replay.
9. **DEVE** gravar, na mesma transação, o registro do evento e a marca de idempotência (ou usar inserção única que falhe em duplicata). Porque: gravar em dois passos separados deixa janela em que uma queda duplica ou perde a contagem.
10. **DEVE** dimensionar a retenção do registro de chaves vistas para cobrir o atraso máximo aceito de entrega mais as retentativas (típico: dias, não horas), e tratar a janela de retenção como parâmetro explícito. Porque: evento duplicado que chega depois da expiração da chave é contado duas vezes.
11. **DEVE** validar na borda (campos obrigatórios, medida existente, cliente resolvido, `occurred_at` plausível: nem futuro distante, nem anterior ao início do cliente) e rejeitar com erro explícito ou encaminhar a uma fila de eventos inválidos com alerta. Porque: descarte silencioso é perda de receita invisível.
12. **DEVE** aplicar contrapressão quando o pipeline atrasa (resposta de "tente depois" com intervalo sugerido) em vez de aceitar sem limite. Porque: fila ilimitada esconde atraso e estoura fechamento.
13. **DEVERIA** particionar a fila por cliente para preservar ordem por cliente e permitir agregação local sem coordenação. Porque: simplifica a agregação incremental e reduz contenção.
14. **DEVERIA** aceitar lote de eventos com chave de idempotência do lote e resposta por evento (aceito, duplicado, rejeitado). Porque: o emissor sabe exatamente o que reenviar.

### Armazenamento bruto e imutabilidade

15. **DEVE** manter o armazenamento bruto de eventos somente de acréscimo (append-only), sem UPDATE nem DELETE de eventos. Porque: é a base de auditoria, replay e recálculo.
16. **DEVE** corrigir erro com evento de correção que referencia o original (`corrects_event_id`) e traz motivo, nunca editando o original nem reescrevendo agregados históricos. Porque: preserva a trilha; a correção aparece na fatura seguinte com explicação.
17. **DEVE** manter o armazenamento bruto separado das tabelas agregadas, tratando as agregadas como derivadas e reconstruíveis a partir do bruto. Porque: bug na agregação se corrige por reprocessamento, sem perda.
18. **DEVERIA** manter uma camada "fria" (histórico completo barato) e uma "quente" (agregados para consulta). Porque: serve auditoria e replay sem encarecer o painel.

### Eventos tardios e fora de ordem

19. **DEVE** atribuir o evento ao período por `occurred_at`, não por `received_at`. Porque: atrasos de rede e de fila não podem mover consumo de um mês para o seguinte.
20. **DEVE** definir uma política explícita de atraso aceito: o período fica **aberto** até seu fim, depois **em fechamento** por uma janela de tolerância (calibrada pelo atraso de entrega observado, por exemplo o percentil 99 mais margem), depois **fechado**. Eventos até o fechamento entram normalmente; depois, seguem a regra de pós-fechamento (regra 24). Porque: sem fronteira, a fatura nunca é estável.
21. **DEVE** tornar a agregação independente da ordem de chegada (soma é comutativa; "último vence" usa `occurred_at` com desempate determinístico, nunca ordem de chegada). Porque: a mesma entrada precisa dar o mesmo total em qualquer reprocessamento.
22. **DEVERIA** agregar em baldes pequenos de tempo (por exemplo, 15 minutos, que cobrem qualquer fuso horário) e somar baldes por janela de cobrança. Porque: evento tardio entra no balde original sem recalcular o período inteiro, e o recálculo fica barato.
23. **DEVERIA** monitorar a distribuição de atraso entre `occurred_at` e `received_at` por emissor e alertar quando o percentil exceder a janela de tolerância. Porque: indica emissor quebrado ou tolerância mal calibrada antes do fechamento.

### Fechamento do período e correções posteriores

24. **DEVE** decidir, por política escrita, o que fazer com evento que chega após o fechamento: **(a)** lançar em período corrente como ajuste rotulado com o período de origem (padrão para consumo pequeno e fatura já emitida); **(b)** emitir nota de crédito/débito e fatura complementar (quando o valor é relevante ou o contrato exige); **(c)** rejeitar e sinalizar (quando o contrato define corte rígido). Porque: a decisão é de negócio e contratual, e precisa ser determinística, não ad hoc.
25. **DEVE** tratar uma fatura emitida como imutável e corrigir por documento de ajuste (ver [21-faturamento-e-documentos-de-cobranca](./21-faturamento-e-documentos-de-cobranca.md)), nunca reescrevendo a fatura. Porque: obrigação fiscal e contábil.
26. **DEVE** congelar, no fechamento, um **snapshot do cálculo**: quantidades por medida, versão do plano e tabelas de preço usadas, regras de arredondamento, conjunto de eventos (por intervalo de sequência ou hash). Porque: permite reproduzir o valor e provar a origem sem depender do estado atual.
27. **DEVERIA** executar, no fechamento, uma reconciliação em lote: reprocessar todos os eventos do período a partir do bruto e comparar com a agregação em tempo real; divergência acima do limite bloqueia a emissão e abre investigação. Porque: o caminho incremental é rápido, mas o caminho em lote é a verdade.
28. **DEVERIA** gerar a fatura só depois do fechamento do período e de a reconciliação passar. Porque: fatura emitida com período aberto produz ajuste certo.

### Precificação (rating)

29. **DEVE** isolar o rating em componente que recebe quantidades e tabela de preços e devolve linhas com valor, sem acessar a ingestão. Porque: preço muda com frequência; medição não.
30. **DEVE** aplicar ao consumo a tabela de preços vigente **na data de ocorrência** (ou fixada pelo contrato para o ciclo), com a versão do preço registrada em cada linha. Porque: reprecificar história com preço novo gera valor indefensável. Mudança de tabela vale a partir do próximo ciclo, salvo regra contratual.
31. **DEVE** usar aritmética decimal ou inteiros na menor unidade monetária, com regra de arredondamento explícita (onde arredondar: por evento, por linha ou por fatura) e testada. Porque: arredondar por evento versus por total gera diferenças de centavos entre sistemas; ver [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).
32. **DEVE** suportar os esquemas de preço do catálogo (ver [19-catalogo-precos-e-entitlements](./19-catalogo-precos-e-entitlements.md)): por unidade, em pacotes (arredonda para cima ao bloco), graduado (cada faixa a sua tarifa), por volume (todo o consumo na tarifa da faixa atingida), percentual sobre valor transacionado com mínimo e máximo, e máximo entre compromisso e consumo. Porque: são os esquemas recorrentes; cada um exige o total do período, o que reforça a cobrança postecipada.
33. **DEVE** associar o evento à assinatura ativa **no `occurred_at`**, não na data de processamento. Porque: troca de plano no meio do período divide o consumo corretamente.
34. **EVITAR** preço embutido na medição ou na agregação. Porque: força reprocessar a ingestão a cada mudança comercial.
35. **EVITAR** que o painel em tempo real reimplemente o rating com lógica própria. Porque: divergência garantida com a fatura; reutilize o mesmo código de rating sobre as quantidades.

### Créditos pré-pagos e saldo

36. **DEVE** modelar crédito como **concessões** (grants) com: valor, origem (compra, promoção, compensação), validade, prioridade de consumo, escopo (quais medidas) e status; o saldo é derivado, nunca um número editável. Porque: permite auditoria, expiração e explicar de qual concessão saiu cada consumo.
37. **DEVE** registrar cada consumo de crédito como lançamento imutável contra uma concessão, e refletir concessões e consumos na razão contábil como passivo (obrigação de entregar serviço) e reconhecimento (ver [18-razao-contabil-de-partidas-dobradas](./18-razao-contabil-de-partidas-dobradas.md) e [24-conciliacao-financeira-e-reconhecimento-de-receita](./24-conciliacao-financeira-e-reconhecimento-de-receita.md)). Porque: crédito pré-pago recebido não é receita até ser consumido ou expirar.
38. **DEVE** definir a ordem de consumo entre concessões (por exemplo: prioridade, depois a que expira primeiro, depois a mais antiga) e documentá-la. Porque: determina valor ao cliente, receita e disputa.
39. **DEVE** definir a política de esgotamento: bloquear uso (corte rígido), permitir saldo negativo até um teto, cobrar excedente no cartão, ou recarga automática. Porque: o comportamento no zero é decisão de produto com impacto de receita e de experiência.
40. **DEVERIA**, para consumo de custo imprevisível por operação (por exemplo, execuções longas), **reservar** crédito antes da operação e **liquidar** com o uso real depois, devolvendo a diferença. Porque: evita saldo negativo e permite corte antes do gasto.
41. **DEVE** tratar a atualização de saldo como idempotente por evento e resistente à corrida entre "chegou evento" e "agregado atualizado" (o saldo nunca deve ser calculado sobre um total que ainda não incorporou o evento que o disparou). Porque: a corrida deixa saldo incorreto sem correção até a próxima varredura.
42. **DEVERIA** reconciliar periodicamente o saldo derivado em tempo real com o recálculo a partir das concessões e eventos. Porque: detecta deriva do cache.

### Visibilidade ao cliente, alertas e tetos

43. **DEVE** mostrar ao cliente consumo por medida, período corrente, custo estimado e rótulo claro de "estimativa até o fechamento", com horário da última atualização. Porque: o cliente não deve ser surpreendido pela fatura, e o rótulo evita disputa por diferença de arredondamento ou eventos tardios.
44. **DEVERIA** tolerar atraso de segundos a poucos minutos nessa visão, alimentada por agregação incremental, mantendo o caminho de cobrança em lote como fonte final. Porque: tempo real estrito encarece e não é necessário para decisão do cliente.
45. **DEVE** oferecer alertas de gasto por cliente: limiares em porcentagem do orçamento/compromisso e por valor absoluto, disparados uma vez por limiar por período (com reset no ciclo). Porque: alerta repetido vira ruído e alerta ausente vira fatura-surpresa.
46. **DEVE** distinguir **teto flexível** (alerta) de **teto rígido** (bloqueio de novo consumo), configuráveis por cliente e por escopo (conta, projeto, ambiente de teste), e definir o que acontece com operações em andamento ao atingir o teto rígido. Porque: bloquear produção sem aviso causa incidente; não bloquear teste descontrolado causa fatura enorme.
47. **DEVERIA** detectar anomalia pela velocidade de consumo (taxa muito acima do histórico do cliente) e acionar pausa automática ou revisão humana. Porque: abuso ou laço infinito gera custo em horas.
48. **DEVE** notificar alertas pelos canais e preferências do cliente (ver [10-arquitetura-de-notificacoes](./10-arquitetura-de-notificacoes.md) e [11-preferencias-e-consentimento-de-notificacoes](./11-preferencias-e-consentimento-de-notificacoes.md)); alertas de cobrança são transacionais e não podem ser descadastrados por completo. Porque: obrigação de informar sobre cobrança.

### Auditoria e explicabilidade

49. **DEVE** permitir, para qualquer linha de fatura, navegar: linha → regra de preço e versão → quantidade agregada → baldes/eventos → evento bruto → `correlation_id` da requisição de origem. Porque: é a única forma de provar a origem do valor em contestação.
50. **DEVE** registrar, em cada linha rated, as entradas do cálculo: quantidade, faixa aplicada, tarifa, desconto, crédito consumido, arredondamento, versão do plano. Porque: o valor deve ser reproduzível sem reexecutar lógica antiga.
51. **DEVE** garantir determinismo: reexecutar o pipeline sobre o mesmo conjunto de eventos e versões de regras produz o mesmo resultado, byte a byte nos valores monetários. Porque: sem isso, recálculo e auditoria não são confiáveis.
52. **DEVERIA** disponibilizar ao cliente um extrato de uso detalhado (exportável) por período, no nível em que a privacidade permitir, que reconcilie com a fatura. Porque: reduz tickets de suporte e disputas (ver [15-exportacao-em-lote](./15-exportacao-em-lote.md)).
53. **DEVERIA** manter uma medição interna independente do sistema de cobrança como fonte de reconciliação (comparar uso medido na origem com o consumido na fatura). Porque: detecta perda sistemática de eventos.
54. **DEVE** registrar em trilha de auditoria toda intervenção manual (ajuste, crédito de cortesia, reprocessamento, abono) com autor, motivo e vínculo ao evento de correção; ver [27-correcao-manual-de-dados](./27-correcao-manual-de-dados.md). Porque: ajuste manual sem trilha é fraude indetectável.

### Operação do pipeline

55. **DEVE** monitorar: taxa de eventos aceitos/duplicados/rejeitados por emissor, atraso de ingestão (`received_at - occurred_at`), lag de processamento, tamanho da fila de inválidos, divergência tempo real × lote. Porque: pipeline de cobrança falha em silêncio; ver [observabilidade-e-operacao](../observabilidade-e-operacao/).
56. **DEVE** ter procedimento testado de replay: reprocessar um intervalo a partir do bruto, em ambiente isolado, comparando resultado antes de substituir agregados. Porque: bug de agregação é questão de quando, não de se.
57. **DEVERIA** ter plano de recuperação com perda de eventos igual a zero (durabilidade antes da confirmação) e tempo de recuperação medido. Porque: o evento perdido não se reconstrói.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Valor do consumo vai direto para fatura | Caminho exato: log durável, dedupe por id estável, rating determinístico, reconciliação em lote | Se for só visibilidade ou estimativa interna, agregação aproximada basta |
| Medida é contável por requisição ou token | Contador (soma) por balde/janela | Se for nível (armazenamento), gauge com "último valor por janela" e derivar GB-hora; se for assentos distintos, conjunto de chaves; se for pico, máximo |
| Emissor pode reenviar a mesma operação | `event_id` determinístico na origem + registro de chaves com retenção ≥ atraso máximo | Se o emissor não tem identificador estável, atribua um na borda da ingestão por hash canônico do fato (e aceite risco de colisão documentado) |
| Evento chega dentro da janela de tolerância | Entra no período original | Se após o fechamento: aplicar política (ajuste no período corrente, fatura complementar ou rejeição) |
| Consumo tardio pós-fechamento é pequeno e contrato permite | Ajuste na próxima fatura, rotulado com o período de origem | Se relevante ou exigido por contrato/fiscal: nota de débito ou fatura complementar |
| Preço mudou no meio do ciclo | Versão do preço vigente na data do evento; nova tabela a partir do próximo ciclo | Se contrato exige preço vigente na fatura, registre a regra e aplique ao ciclo inteiro, nunca misture |
| Preço é escalonado (faixas, volume) | Cobrança postecipada sobre o total do período | Se precisa cobrar antes, use pacote/compromisso com crédito e cobre o excedente depois |
| Cliente paga adiantado | Concessões de crédito + consumo contra saldo + passivo na razão | Se cobra só depois, linhas rated direto na fatura |
| Custo da operação só é conhecido após terminar | Reservar crédito antes, liquidar depois | Se custo é conhecido de antemão, debitar direto |
| Cliente precisa ver consumo "agora" | Agregação incremental em baldes + rótulo "estimativa" | Se atraso de horas é aceitável, leitura do agregado do lote |
| Risco de gasto descontrolado | Teto rígido para ambientes de teste e contas novas; flexível com alerta para produção | Se bloqueio causa dano maior que o custo, só alerta com escalonamento humano |
| Reprocessar por bug | Replay a partir do bruto em isolamento, comparar, trocar agregados, gerar ajustes pelas diferenças | Nunca editar agregados à mão |
| Construir ou comprar o sistema de medição | Comprar/usar plataforma existente se o modelo de preço é padrão e o volume é moderado | Construir só se o preço é peculiar, o volume exige ingestão própria ou a restrição de dados impede terceiros |

> Nota (posição minoritária): parte dos fornecedores recomenda agregar apenas no fim do período (a plataforma soma tudo ao fechar), tratando eventos como fatos e sem estado em tempo real. A posição dominante em arquiteturas maduras é híbrida: agregação incremental para visibilidade e saldo, com recálculo em lote no fechamento como verdade. Outra divergência: janela de deduplicação. Alguns guias citam 24 a 72 horas; outros mantêm a chave por cerca de 30 dias para cobrir o ciclo. Adote o maior entre o atraso máximo aceito e a janela de retentativa do emissor.

> Nota (posição minoritária): alguns autores propõem calcular preço já na ingestão, por evento, para ter valor em tempo real. Funciona para tarifa linear sem faixas, mas quebra com faixas, descontos por volume e mudanças de tabela. Prefira quantidades em tempo real e rating sobre elas.

## Checklist

**Ao planejar**

- [ ] Cada medida está no catálogo com unidade, tipo de agregação, granularidade e dono do emissor.
- [ ] A medida é observável na origem, explicável ao cliente e difícil de inflar.
- [ ] Schema do evento fechado (id determinístico, cliente imutável, `occurred_at`, quantidade decimal, dimensões, versão, correlação).
- [ ] Gravação durável (pelo menos uma vez) antes da confirmação ao emissor.
- [ ] Mecanismo e janela de retenção de deduplicação definidos (≥ atraso máximo + retentativas).
- [ ] Política de eventos tardios escrita: tolerância, fechamento, tratamento pós-fechamento (ajuste, complementar, rejeição).
- [ ] Separação medição, agregação e rating definida, com contratos entre eles.
- [ ] Versionamento de preços e vínculo evento → assinatura no `occurred_at`.
- [ ] Regra de arredondamento e tipo numérico decididos.
- [ ] Modelo de créditos: concessões, ordem de consumo, validade, comportamento no saldo zero, impacto na razão.
- [ ] Requisitos de exatidão separados: caminho de cobrança (exato) e de visibilidade (aproximado).
- [ ] Tetos e alertas: limiares, escopo, rígido versus flexível, notificação.
- [ ] Trilha de auditoria e navegação linha de fatura → evento bruto definidas.
- [ ] Plano de replay e de reconciliação em lote.

**Ao revisar**

- [ ] Reenviar o mesmo evento 2 vezes (e em lote) não altera total nem saldo.
- [ ] Evento tardio dentro da tolerância entra no período certo; após o fechamento segue a política.
- [ ] Reprocessar o período a partir do bruto reproduz exatamente os valores faturados.
- [ ] Nenhum UPDATE/DELETE em eventos; correções são eventos que referenciam o original.
- [ ] Rating não é feito na ingestão e o painel reusa o mesmo código de rating.
- [ ] Cada linha de fatura guarda versão de preço, faixa, arredondamento e crédito consumido.
- [ ] Saldo de crédito é derivado de concessões e consumos, com ordem determinística.
- [ ] Eventos rejeitados e inválidos geram alerta e ficam visíveis, nunca somem.
- [ ] Atraso de ingestão e divergência tempo real × lote monitorados.
- [ ] Alertas disparam uma vez por limiar por período; teto rígido testado.
- [ ] Todo ajuste manual tem autor, motivo e vínculo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Contagem de uso extraída de logs ou métricas amostradas | Evento de uso dedicado, gravado de forma durável no ponto da transação |
| `event_id` aleatório gerado a cada tentativa de envio | Derivar o identificador de forma determinística do fato na origem |
| Registro de chaves vistas expira em horas e duplicatas tardias são cobradas | Retenção ≥ atraso máximo + retentativas; reconciliação em lote como rede |
| Total do cliente atualizado com `UPDATE usage SET total = total + x` sem registro por evento | Registrar evento + marca de idempotência na mesma transação; total derivado |
| Período atribuído por `received_at` | Atribuir por `occurred_at` e aplicar política de fechamento |
| Fatura emitida com período aberto e depois "corrigida" por edição | Fechar com tolerância, reconciliar, emitir; corrigir por ajuste ou nota |
| Preço calculado e gravado no evento | Guardar só quantidade; rating separado com versão de preço |
| Reprecificar meses antigos com a tabela atual | Versão do preço vigente na data; nova tabela só para ciclos futuros |
| Float binário para quantidade e valor | Decimal exato ou inteiro na menor unidade, com arredondamento explícito |
| Painel de consumo calcula preço com lógica própria | Reusar o componente de rating sobre quantidades; rotular como estimativa |
| Saldo de crédito é um campo editável | Concessões + lançamentos imutáveis; saldo derivado e reconciliado |
| Crédito pré-pago reconhecido como receita no recebimento | Registrar como passivo e reconhecer no consumo ou expiração |
| Eventos inválidos descartados sem rastro | Fila de inválidos com alerta, motivo e reprocessamento |
| Ajuste manual no agregado "para fechar a conta" | Evento de correção com motivo e autor; replay se houver bug |
| Teto de gasto só no mês seguinte, via fatura | Alertas por limiar e teto rígido em tempo quase real |
| Atraso alto entre ocorrência e recebimento só é percebido no fechamento | Monitorar distribuição de atraso por emissor com alerta |
| Cliente contesta e ninguém consegue reconstruir o valor | Snapshot do cálculo no fechamento + navegação linha → evento bruto |
| Mesma medida emitida por dois serviços com definições distintas | Um emissor por medida, no catálogo, com contrato de schema |

## Exemplo agnóstico

Esquema neutro (SQL padrão) e pseudocódigo do núcleo: ingestão idempotente, agregação em baldes, fechamento e rating.

```sql
-- Catálogo de medidas
CREATE TABLE measure (
  measure_code   VARCHAR(64) PRIMARY KEY,
  unit           VARCHAR(32) NOT NULL,
  aggregation    VARCHAR(16) NOT NULL,  -- SUM | COUNT_DISTINCT | MAX | LAST
  schema_version INT NOT NULL
);

-- Eventos brutos: append-only; unicidade garante deduplicação
CREATE TABLE usage_event (
  event_id         VARCHAR(128) PRIMARY KEY,   -- determinístico, gerado na origem
  customer_id      VARCHAR(64)  NOT NULL,
  measure_code     VARCHAR(64)  NOT NULL REFERENCES measure(measure_code),
  quantity         DECIMAL(24,8) NOT NULL,
  occurred_at      TIMESTAMP NOT NULL,         -- UTC, instante da ação
  received_at      TIMESTAMP NOT NULL,
  properties       TEXT,                        -- dimensões (documento estruturado)
  corrects_event_id VARCHAR(128),               -- preenchido só em correções
  correction_reason VARCHAR(255),
  correlation_id   VARCHAR(128),
  billed_period_id  VARCHAR(64) NOT NULL,       -- período que fatura o evento, decidido na ingestão
  adjusts_period_id VARCHAR(64)                 -- período original, se ele já estava fechado
);

-- Baldes agregados: derivados e reconstruíveis a partir de usage_event
CREATE TABLE usage_bucket (
  customer_id  VARCHAR(64) NOT NULL,
  measure_code VARCHAR(64) NOT NULL,
  bucket_start TIMESTAMP   NOT NULL,            -- ex.: múltiplos de 15 min
  quantity     DECIMAL(24,8) NOT NULL,
  PRIMARY KEY (customer_id, measure_code, bucket_start)
);

-- Período de cobrança e snapshot do fechamento
CREATE TABLE billing_period (
  period_id    VARCHAR(64) PRIMARY KEY,
  customer_id  VARCHAR(64) NOT NULL,
  starts_at    TIMESTAMP NOT NULL,
  ends_at      TIMESTAMP NOT NULL,
  status       VARCHAR(16) NOT NULL,            -- OPEN | CLOSING | CLOSED
  closes_at    TIMESTAMP NOT NULL,              -- ends_at + tolerância
  snapshot_hash VARCHAR(128)                    -- hash dos eventos e versões usadas
);

-- Linhas rated: guardam as entradas do cálculo
CREATE TABLE rated_line (
  line_id       VARCHAR(64) PRIMARY KEY,        -- hash(período, medida, segmento, período ajustado)
  period_id     VARCHAR(64) NOT NULL REFERENCES billing_period(period_id),
  measure_code  VARCHAR(64) NOT NULL,
  quantity      DECIMAL(24,8) NOT NULL,
  price_version VARCHAR(64) NOT NULL,
  tier_applied  VARCHAR(64),
  unit_rate     DECIMAL(24,8),
  credit_used   DECIMAL(24,8) NOT NULL DEFAULT 0,
  amount_minor  BIGINT NOT NULL,                -- menor unidade monetária
  adjusts_period_id VARCHAR(64)                 -- se for ajuste de período anterior
);

-- Créditos: concessões imutáveis + consumos
CREATE TABLE credit_grant (
  grant_id   VARCHAR(64) PRIMARY KEY,
  customer_id VARCHAR(64) NOT NULL,
  amount     DECIMAL(24,8) NOT NULL,
  expires_at TIMESTAMP,
  priority   INT NOT NULL,
  scope      VARCHAR(255)
);
CREATE TABLE credit_draw (
  draw_id   VARCHAR(128) PRIMARY KEY,           -- idempotente por evento/linha
  grant_id  VARCHAR(64) NOT NULL REFERENCES credit_grant(grant_id),
  amount    DECIMAL(24,8) NOT NULL,
  source_ref VARCHAR(128) NOT NULL
);
```

```text
// Ingestão: idempotente; confirma só depois da gravação durável
function ingest(event):
  validate(event)                       // campos, medida, cliente, occurred_at plausível
    or reject_with_reason(event)        // vai para fila de inválidos com alerta
  begin transaction
    period = period_of(event.customer_id, event.occurred_at) with shared lock
    if period.status == CLOSED:
      event.adjusts_period_id = period.period_id
      period = route_post_close(event)  // política: período aberto do ajuste ou da complementar
        or reject_with_reason(event)    // também com trava compartilhada
    event.billed_period_id = period.period_id
    inserted = insert_if_absent(usage_event, event)   // PK(event_id) deduplica
    if inserted:
      bucket = floor(event.occurred_at, 15min)
      if event.adjusts_period_id is null:
        upsert_bucket(event.customer_id, event.measure_code, bucket, event.quantity)
        mark_balance_refresh(event.customer_id, event.received_at)
  commit
  return {status: inserted ? "accepted" : "duplicate"}

// Fechamento: lote, determinístico, é a verdade. Uma transação: queda no meio não deixa nada
function close_period(period_id):
  begin transaction
    period = read period with exclusive lock            // espera ingestões em curso; as novas veem CLOSED
    if period.status == CLOSED: return                  // reentrante
    require now() >= period.closes_at
    events = select usage_event where billed_period_id = period_id order by event_id
    if abs(aggregate(events without adjustment) - sum_buckets(period)) > tolerance:
      rollback; block_and_alert(period)
    // segmento = assinatura e versão de preço vigentes no occurred_at de cada evento
    totals = aggregate(events, by (measure, segment, adjusts_period_id))
    for each (key, qty) in totals:
      line = rate(qty, key.segment.price.schedule[key.measure])   // faixas recomeçam em cada segmento
      line.line_id = hash(period_id, key)
      line.credit_used = draw_credits(customer, line, order = PRIORITY_THEN_EXPIRY)  // draw_id por line_id
      insert rated_line(line, price_version = key.segment.price.version)
    period.snapshot_hash = hash(events.ids, price versions, rounding_rule)
    period.status = CLOSED
  commit

// Correção: nunca edita o original
function correct(correction_id, original_id, delta_quantity, reason, author):   // id gerado uma vez pelo operador
  r = ingest(event{ event_id = hash("corr", original_id, correction_id),
                corrects_event_id = original_id,
                quantity = delta_quantity,          // pode ser negativa
                correction_reason = reason })
  if r.status == "accepted": audit_log(author, original_id, correction_id, delta_quantity, reason)
```

```text
// Rating graduado (cada faixa na sua tarifa), aritmética decimal
function rate_graduated(qty, tiers):         // tiers: [(até, tarifa), ...]
  remaining = qty; amount = 0; floor = 0
  for (ceiling, rate) in tiers:
    in_tier = min(remaining, ceiling - floor)   // ceiling pode ser infinito na última faixa
    amount += in_tier * rate
    remaining -= in_tier; floor = ceiling
    if remaining == 0: break
  return round_to_minor_unit(amount, rule)       // regra explícita e única
```

Recomeçar as faixas em cada segmento é uma escolha de contrato; a alternativa é aplicar a faixa ao total do período e ratear entre os segmentos. Declare qual vale. O replay de um período filtra por `billed_period_id`, não por `occurred_at`: assim o evento que chegou depois do fechamento não muda o valor já faturado.

Explicação de um valor ao cliente (consulta de auditoria): `rated_line` → `price_version` e `tier_applied` → soma de `usage_bucket` do período → `usage_event` por `billed_period_id` e `measure_code` → `correlation_id` da requisição de origem.

## Referências

**Livros**

- Tyler Akidau, Slava Chernyak, Reuven Lax, *Streaming Systems*, cap. 2 (O quê, onde, quando e como), cap. 3 (marcas d'água), cap. 4 (janelamento avançado), cap. 5 (exatamente uma vez e efeitos colaterais) — https://www.google.com/books/feeds/volumes?q=isbn:9781491983874 (aberta apenas a ficha bibliográfica; texto do livro não aberto: citado por conhecimento consolidado) — embasa: tempo de evento versus tempo de processamento, janelas, dados tardios e a noção de que "exatamente uma vez" resulta de deduplicação e idempotência (confirmado pelas fontes abertas abaixo).

**Artigos/papers**

- Atlassian Engineering, "Engineering the Forge billing platform for reliability and scale" — https://www.atlassian.com/blog/atlassian-engineering/engineering-the-forge-billing-platform-for-reliability-and-scale — embasa: identificador único de uso para idempotência, janelamento por tempo de evento, gauges com último valor vence, camada bruta append-only e agregada, replay, determinismo e rastreabilidade do valor até o evento bruto.

**Blogs**

- Lago Blog, "Event Ingestion Architecture: Building Reliable Metering Pipelines" — https://getlago.com/blog/event-ingestion-architecture — embasa: `event_id` e chave de idempotência, retenção de deduplicação, timestamp de origem, contrapressão, particionamento por cliente, fila de inválidos, replay, entrega pelo menos uma vez com contagem exatamente uma vez.
- Lago Blog, "Rating Engine Architecture: From Raw Events to Billable Amounts" — https://getlago.com/blog/rating-engine-architecture — embasa: separação ingestão/agregação/rating, arquitetura híbrida (tempo real + lote), validação mensal em lote, registros de decisão de rating, esquemas de preço.
- Lago Blog, "How we made usage and credit balances real-time" — https://getlago.com/blog/how-we-made-usage-and-credit-balances-real-time — embasa: agregação incremental em baldes de 15 minutos, eventos tardios no balde original, deduplicação por chave retida, cálculo de saldo por prioridade de carteira e a corrida entre gatilho e agregado.
- Stripe, "AI companies and usage-based billing: a technical look at metering, events, and cost control" — https://stripe.com/resources/more/ai-companies-and-usage-based-billing — embasa: schema do evento, tempo da ação, fila durável, eventos de correção, versionamento de regras, janela de fechamento, tetos rígidos e flexíveis, reserva e liquidação de crédito, auditoria.
- Kill Bill Blog, "Usage billing" — https://blog.killbill.io/blog/usage-billing/ — embasa: cobrança antecipada versus postecipada, faixas só em cobrança postecipada, blocos, limites, rollover e compra automática de créditos.

**Sites/guias de referência**

- Stripe Docs, "Basic usage-based billing" — https://docs.stripe.com/billing/subscriptions/usage-based — embasa: modelo de medidores e eventos, créditos pré-pagos e alertas de uso como componentes de um sistema de cobrança por uso.
- Stripe Docs, "Record usage for billing" — https://docs.stripe.com/billing/subscriptions/usage-based/recording-usage — embasa: processamento assíncrono de eventos (o uso agregado e a prévia de fatura podem não refletir eventos recentes) e a distinção entre agregação ao fim do período e ingestão contínua.
