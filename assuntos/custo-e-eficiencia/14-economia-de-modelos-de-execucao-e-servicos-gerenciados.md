---
assunto: custo-e-eficiencia
topico: economia-de-modelos-de-execucao-e-servicos-gerenciados
resumo: "Como comparar financeiramente recurso dedicado, plataforma compartilhada de contêineres, execução por invocação e serviço gerenciado: ponto de equilíbrio, sobrepreço versus custo de pessoas, granularidade da decomposição e amortização de plataforma interna."
quando_ler: "ao escolher ou reavaliar onde uma carga executa (dedicado, contêiner, função, serviço gerenciado), ao justificar internalizar ou terceirizar operação, ou ao ver a fatura crescer mais rápido que o tráfego"
relacionados: [custo-e-eficiencia/02-modelos-de-cobranca-e-compromisso-de-capacidade, custo-e-eficiencia/03-modelagem-e-previsao-de-custo, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo, custo-e-eficiencia/15-padroes-de-arquitetura-orientada-a-custo, custo-e-eficiencia/18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia, infraestrutura-e-runtime, arquitetura-e-estilos]
---
# Economia de modelos de execução e serviços gerenciados

## Conceitos

**Quatro formas de executar a mesma carga**, ordenadas do maior para o menor controle e, em geral, do menor para o maior preço unitário:

| Modelo | Você paga por | Custo ocioso | Custo operacional humano |
|---|---|---|---|
| Recurso dedicado sempre ligado | Tempo de reserva (por hora/mês, ou compra de hardware amortizada) | Total: paga-se o pico o tempo todo | Alto: sistema operacional, patches, escala, falhas |
| Plataforma compartilhada de contêineres | Tempo dos nós subjacentes (pagos por fração usada pelos contêineres) | Parcial: sobra de empacotamento e margem de folga | Médio: plataforma de orquestração, imagens, redes |
| Execução sob demanda por invocação | Invocações × duração × memória, mais serviços acessórios (orquestração, fila, API) | Quase zero em repouso | Baixo para operar, mas custo de modelagem e depuração distribuída |
| Serviço totalmente gerenciado | Unidade do serviço (requisição, GB, capacidade provisionada, licença implícita) | Depende: alguns cobram por uso, outros por capacidade reservada | Mínimo: o fornecedor opera |

**Utilidade versus capacidade fixa.** Seja `B` o custo unitário por tempo da capacidade fixa e `U` o **sobrepreço de utilidade** (razão entre o custo unitário pago por uso e o da capacidade fixa), os mesmos símbolos de [02](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md). Capacidade fixa é dimensionada para o pico e paga o tempo todo; cobrança por uso é proporcional ao consumo médio. Logo:

- Custo fixo ≈ `B × pico`.
- Custo por uso ≈ `U × B × média`.
- Por uso vence quando `pico / média > U` (razão pico-média maior que o sobrepreço). Equivalentemente, a **utilização média da capacidade fixa** abaixo de `1/U` favorece pagar por uso.
- Arranjo **híbrido** (base fixa + excedente por uso) é ótimo quando o tempo gasto no pico é menor que `1/U` do período total: a base cobre a demanda estável e o excedente curto vai para a modalidade por uso.

**Ponto de equilíbrio por volume.** Cobrança por invocação tem custo linear no volume: `custo_uso = V × (c_inv + t × m × c_gb_s)`, onde `V` é o número de execuções, `t` a duração, `m` a memória e `c_*` os preços unitários. Capacidade provisionada tem custo quase constante por degrau: `custo_prov = ceil(pico(V) / (capacidade_por_instância × ocupação_alvo)) × preço_instância`, mais custo operacional, com `pico(V) = V / segundos_do_mês × razão_pico_média`. O volume de equilíbrio `V*` é o menor `V` em que `custo_uso ≥ custo_prov`; por causa dos degraus, resolva por tabela, não por uma divisão única. Ele só existe se a razão pico-média for menor que o sobrepreço `U`: acima disso, o provisionado também cresce com o volume, e mais depressa que o uso. O sobrepreço da modalidade por uso é o preço de não ter ociosidade e de não escalar manualmente.

**Custos que o preço unitário esconde:**

1. **Serviços acessórios cobrados por operação**: orquestrador de fluxo (por transição de estado), fila (por requisição), armazenamento de objetos (por chamada de leitura/escrita), gateway (por requisição), registros de log (por GB). Em arquiteturas por invocação, esses itens frequentemente superam o custo da computação em si.
2. **Transferência de dados entre componentes**: em modelos de execução sem estado e sem endereçamento direto, o dado passa por armazenamento intermediário. Cada salto custa por operação e por latência. Ver [custo de rede e transferência](./13-custo-de-rede-e-transferencia-de-dados.md) e [custo de armazenamento](./12-custo-de-armazenamento-e-de-dados.md).
3. **Custo de pessoas**: o preço de um serviço gerenciado inclui a operação do fornecedor. Operar o equivalente por conta própria troca preço de lista por horas de engenharia, plantão, atualizações, segurança, capacidade e recuperação de desastre.
4. **Custo de plataforma interna**: construir uma plataforma compartilhada exige equipe fixa, e essa equipe é um custo fixo que só se paga quando dividido por muitas cargas.

**Granularidade e custo.** Cada fronteira de serviço introduz: chamada de rede em vez de chamada local, serialização, armazenamento ou fila intermediária, mais um artefato para implantar, monitorar e dimensionar com sua própria folga mínima. Se os componentes têm os mesmos requisitos de escala, desempenho e segurança e pertencem à mesma equipe, a fronteira é custo sem benefício. Consolidar pode reduzir a fatura em ordem de grandeza quando o custo dominante é por operação entre componentes (não por computação). O inverso vale: desagregar componentes com perfis de carga muito diferentes permite escalar e precificar cada um por seu padrão, economizando onde a parte pesada é rara. A escolha de fronteiras como decisão arquitetural está em [arquitetura e estilos](../arquitetura-e-estilos/); aqui só importa o efeito na fatura. Critérios técnicos (latência, partida a frio, limites) estão em [infraestrutura e runtime](../infraestrutura-e-runtime/).

## Regras

1. **DEVE** comparar modelos de execução pelo custo total do ciclo de vida (preço de recursos + serviços acessórios + horas de pessoas + custo de migração e saída), nunca só pelo preço unitário de computação. Porque: o preço unitário omite os itens que costumam dominar a fatura e o orçamento de equipe.
2. **DEVE** modelar a curva de custo por volume de cada candidato (`custo(V)`) e calcular o volume de equilíbrio contra capacidade provisionada antes de escolher cobrança por invocação. Porque: com demanda plana, o custo linear por uso cruza o provisionado em algum volume, e acima dele a escolha vira perda crescente; com pico alto, pode nunca cruzar.
3. **DEVE** medir o perfil de demanda real: razão pico-média, fração do tempo no pico, taxa de ocupação da capacidade fixa. Porque: a regra de decisão de utilidade versus fixo depende dessas três quantidades, e estimativas por intuição erram em direção ao pico imaginado.
4. **DEVE** incluir no modelo de execução por invocação todos os serviços cobrados por operação que a arquitetura aciona (orquestração, fila, armazenamento intermediário, gateway, logs). Porque: a conta estoura por esses itens mesmo com computação barata.
5. **DEVE** converter o sobrepreço de serviço gerenciado em horas de equipe equivalentes e comparar com a capacidade real de operar (plantão 24x7, backup, atualização, segurança, ensaio de recuperação). Porque: o ganho só existe se a organização realmente evitaria contratar ou desviar essas pessoas; dividir uma pessoa por vários sistemas não elimina o custo de plantão.
6. **DEVERIA** preferir o modelo por uso (função ou serviço gerenciado por requisição) para cargas esporádicas, de baixo volume ou com pico curto, e capacidade provisionada ou compromissada para cargas estáveis e altas. Porque: é onde cada curva de custo é mínima.
7. **DEVERIA** adotar arranjo híbrido: capacidade provisionada ou comprometida cobrindo a base e modalidade por uso absorvendo excedentes. Porque: a análise de utilidade mostra que o híbrido é ótimo quando o pico dura pouco em relação ao período; veja [modelos de cobrança e compromisso](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md).
8. **DEVERIA** tratar a decisão de fronteira de serviço como decisão de custo: antes de separar dois componentes, estimar custo de chamadas, armazenamento intermediário e folga mínima por serviço. Porque: fragmentação com fluxo de dados volumoso entre componentes multiplica custo por operação.
9. **DEVERIA** só criar plataforma interna compartilhada com volume mínimo de cargas consumidoras e dono com orçamento, e medir a amortização (ver Decisões). Porque: plataforma sem massa crítica é custo fixo sem diluição.
10. **DEVERIA** registrar a hipótese que justificou o modelo (volume, razão pico-média, preço unitário, custo de equipe) e reavaliá-la em cada ordem de grandeza de crescimento e a cada mudança de tabela de preços. Porque: o ótimo muda com a escala; modelo certo no lançamento pode ser o errado depois.
11. **EVITAR** escolher serverless ou gerenciado por "não pagar ocioso" sem verificar o volume de equilíbrio. Porque: cargas constantes e altas pagam o sobrepreço continuamente.
12. **EVITAR** decompor em muitas funções ou serviços pequenos com passagem de dados volumosa entre eles por armazenamento intermediário. Porque: cada salto cobra por operação e acrescenta latência; o custo escala com o volume de dados e não com a computação.
13. **EVITAR** usar a economia de uma saída para infraestrutura própria como regra geral. Porque: ela depende de carga estável, escala suficiente para ter equipe de operação existente e disciplina de capacidade; é decisão por carga, não ideológica. Construir versus comprar e dependência de fornecedor estão em [antipadrões e critérios de decisão](./18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia.md) e no assunto de decisões de aquisição.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Razão pico-média da demanda > sobrepreço de utilidade (`U`) | Favoreça modalidade por uso (função, serviço gerenciado por requisição) | Capacidade provisionada ou comprometida |
| Pico ocupa menos que `1/U` do tempo | Híbrido: base provisionada + excedente por uso | Tudo provisionado (pico frequente) |
| Volume mensal `V` < `V*` (equilíbrio por invocação vs. provisionado), ou `V*` não existe com a razão pico-média medida | Cobrança por invocação | Provisionar, comprometer capacidade ou usar contêiner compartilhado |
| Carga constante, alta e previsível, com equipe de operação já existente | Dedicado ou contêiner com compromisso de capacidade | Manter modelo elástico |
| Carga esporádica, baixa, sem equipe de operação | Função por invocação ou serviço gerenciado | Contêiner compartilhado de plataforma existente |
| Sobrepreço do gerenciado < custo anual das horas de operação evitadas (incluindo plantão e risco) | Comprar o serviço gerenciado | Operar por conta própria só se a equipe e o plantão já existem e a diferença é grande |
| Custo dominante é por operação entre componentes (transições, leituras intermediárias, chamadas) | Consolidar componentes no mesmo processo; passar dados em memória | Manter fronteiras se os perfis de escala e dono divergem |
| Componentes têm perfis de escala muito distintos (um raro e pesado, outro constante) | Desagregar e precificar cada um pelo seu perfil | Manter junto |
| Há muitas cargas homogêneas (dezenas de serviços) e equipe de plataforma dimensionada | Plataforma compartilhada interna de contêineres | Usar execução gerenciada compartilhada de fornecedor |
| Poucas cargas (< limiar de amortização) | Não construir plataforma própria; usar serviço pronto | Construir quando o custo por carga cair abaixo do pronto |
| Sinal de reavaliação disparou (ver Checklist) | Refazer o modelo com dados reais e decidir migrar | Registrar a revisão e agendar a próxima |

**Amortização de plataforma interna.** Custo mensal por carga = `(equipe_plataforma + infraestrutura_base) / n_cargas + custo_marginal_por_carga`. Compare com `custo_por_carga` do serviço pronto equivalente. A plataforma compensa quando `n_cargas > (equipe + base) / (custo_pronto − custo_marginal)`. Inclua custo de oportunidade da equipe e o custo de migrar cargas existentes; sem isso o ponto de equilíbrio parece mais cedo que é.

**Sinais de que o modelo deixou de ser o mais econômico:**

- Custo unitário (por requisição, por usuário) sobe com o volume em vez de cair; ver [economia unitária](./04-economia-unitaria.md).
- Fração da fatura em serviços acessórios (orquestração, fila, armazenamento intermediário, logs) supera a da computação.
- Capacidade provisionada com utilização média estável abaixo de `1/U`, ou, no sentido inverso, carga por uso com utilização equivalente acima de `1/U` o mês inteiro.
- Atingimento repetido de limites de conta ou de serviço que forçam contorno caro.
- Tabela de preços ou compromisso mudou; ordem de grandeza de volume mudou.
- Custo de horas de operação do modelo atual passou a ser maior que o sobrepreço do alternativo, ou o contrário.

> Nota (posição minoritária): defensores da saída da nuvem para hardware próprio sustentam que, para empresas médias com crescimento estável, alugar é "(mais ou menos) um mau negócio" e que operar a infraestrutura não exige mais gente que operar a nuvem. A posição dominante na literatura de economia de nuvem é condicional: depende da razão pico-média e da escala, e os relatos de economia de custo de pessoas são afirmações não auditadas. Trate como hipótese a testar com o modelo de custo total, não como regra.

> Nota (posição minoritária): a visão acadêmica crítica de funções sob demanda aponta casos em que a mesma carga custa dezenas de vezes mais que instâncias provisionadas (por exemplo, passagem de dados por armazenamento e fila a taxas altas de mensagens). A visão dominante em levantamentos de uso é que o benefício de custo é real para cargas irregulares ou em rajadas e discutível em outros cenários. Ambas convergem na regra 2: modele a curva.

## Checklist

**Ao planejar**

- [ ] Perfil de demanda medido ou estimado com faixa: média, pico, razão pico-média, duração do pico.
- [ ] Curva `custo(V)` de cada candidato, com serviços acessórios por operação incluídos.
- [ ] Volume de equilíbrio `V*` entre uso e provisionado calculado com a razão pico-média, com folga para erro de previsão.
- [ ] Sobrepreço de gerenciado convertido em horas de operação, plantão e risco de incidente.
- [ ] Custo de migração e de saída (dados, reescrita, transferência) estimado.
- [ ] Fronteiras de serviço revisadas: fluxo de dados entre componentes e custo por operação nas fronteiras.
- [ ] Para plataforma interna: nº de cargas esperadas, custo fixo da equipe, ponto de amortização.
- [ ] Hipóteses de preço e volume registradas, com data e gatilho de reavaliação.

**Ao revisar**

- [ ] Custo unitário real versus modelo; diferença explicada.
- [ ] Fração da fatura por categoria (computação, orquestração, fila, armazenamento intermediário, rede, logs).
- [ ] Utilização média da capacidade provisionada versus `1/U`.
- [ ] Volume atual cruzou `V*` ou saiu da ordem de grandeza da decisão original?
- [ ] Preços, compromissos ou limites do fornecedor mudaram?
- [ ] Horas de operação reais versus as previstas na comparação.
- [ ] Plataforma interna: cargas atendidas versus ponto de amortização.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fatura de orquestração e armazenamento intermediário maior que a de computação | Consolidar etapas no mesmo processo e passar dados em memória; reduzir saltos |
| Carga constante e de alto volume em cobrança por invocação, com custo mensal crescendo linearmente com o tráfego | Migrar o caminho quente para capacidade provisionada ou compromissada; manter por uso só o excedente |
| Capacidade dedicada com utilização média baixa para tráfego com picos curtos | Reduzir base, mover pico para modalidade por uso ou autoescala |
| "Serviço gerenciado é caro" sem contar horas de operação, plantão e risco | Montar comparação de custo total com pessoas e disponibilidade |
| "Gerenciado elimina operação" sem custo de integração, limites e saída | Contabilizar integração, limites de serviço e custo de saída |
| Dezenas de funções minúsculas trocando dados volumosos via armazenamento | Agrupar em unidade maior com dados em memória |
| Plataforma interna construída para poucos consumidores, com equipe dedicada | Usar serviço pronto até o volume justificar; medir amortização |
| Decisão tomada uma vez e nunca reavaliada | Agendar revisão por ordem de grandeza de volume e a cada mudança de preços |
| Comparação baseada em preço de lista sem desconto por compromisso | Comparar preços efetivos, incluindo compromisso e descontos de volume |
| Escolha de modelo por moda (monólito ou serviços) sem dado de custo | Decidir por curva de custo e perfil de carga |
| Mesma tecnologia para cargas com perfis opostos (rajada e constante) | Escolher modelo de execução por carga, não por organização |

## Exemplo agnóstico

Comparar três modelos para uma carga com média de 2 requisições/s, pico de 40/s durante 1% do tempo. Preços e capacidades abaixo são hipóteses ilustrativas, não valores de mercado.

```
# Hipóteses (substituir por dados reais)
V_mes            = 2 req/s * 2.592.000 s = 5,18 milhões de execuções
t = 0,2 s; m = 0,5 GB
c_inv            = 0,0000002 por invocação
c_gb_s           = 0,0000167 por GB-segundo
acessórios_por_exec = 0,000004       # fila + gateway + logs por execução
instância        = 150 por mês; capacidade = 25 req/s por instância
operacao_pessoas = 0,10 FTE * 8000 = 800 por mês (dedicado/contêiner próprio)
razão pico/média = 40 / 2 = 20

custo_uso(V)  = V * (c_inv + t*m*c_gb_s + acessórios_por_exec)
              = 5,18M * (0,0000002 + 0,00000167 + 0,000004) = ~30 por mês
custo_dedicado = ceil(40/25) * 150 + 800 = 2*150 + 800 = 1.100 por mês
custo_gerenciado (por requisição, sobrepreço embutido) = ~60 por mês

# Regra de utilidade
custo_unit_uso  = 0,00000587
custo_unit_prov = 150 / (25 req/s * 2.592.000 s) = 0,0000023   # instância ocupada 100% do tempo
U               = 0,00000587 / 0,0000023 = ~2,5
razão pico/média (20) > U (2,5)  -> por uso vence o provisionado no pico
base fora do pico       = ~1,6 req/s = 6% de uma instância, abaixo de 1/U (40%) -> nem a base justifica instância; tudo por uso

# Volume de equilíbrio, com ceil(V/segundos * razão / 25) instâncias (ocupação-alvo de 100%, a favor do provisionado)
razão 20:                 não existe: cada execução a mais custa mais em instâncias que por uso
razão 1 (demanda plana):  ~26 milhões/mês sem pessoas (1 instância); ~239 milhões/mês com pessoas (4 instâncias)

# Sinais de reavaliação: razão pico/média medida abaixo de ~3, ou acessórios acima de 70% da conta
```

Leitura: com os números dados, a cobrança por invocação vence em qualquer volume, porque o pico de 20 vezes a média obriga a pagar capacidade parada. O que muda a decisão é a forma da demanda: crescer 10 vezes com a mesma razão não muda nada; ficar plana muda. Uma ocupação-alvo realista, abaixo de 100%, afasta ainda mais o equilíbrio.

Segundo exemplo, consolidação: pipeline com 5 etapas ligadas por armazenamento intermediário e orquestrador por transição de estado. Para cada unidade de trabalho: 5 gravações + 5 leituras + ~5 transições de estado, com ~10 unidades por segundo de fluxo analisado por 24 h em milhares de fluxos. Os itens por operação dominam a fatura. Mover as 5 etapas para um único processo (dados em memória, orquestração local) elimina gravações, leituras e transições e reduz a fatura em ordem de grandeza; o custo passa a ser computação provisionada com folga e perda de escala independente por etapa.

## Referências

**Livros**

- Joe Weinman, *Cloudonomics: The Business Value of Cloud Computing*, cap. 5 e capítulos sobre preço por uso e variabilidade (não aberto: citado por conhecimento consolidado; regra pico-média versus sobrepreço confirmada pelo artigo do próprio autor abaixo) — embasa: sobrepreço de utilidade, razão pico-média e híbrido.
- Gregor Hohpe, *Cloud Strategy* (não aberto: citado por conhecimento consolidado; a regra "decida por trade-off, não por moda" é confirmada pelas fontes abertas de Vogels e Eismann) — embasa: tratar escolha de modelo como decisão de trade-off com custo explícito.

**Artigos/papers**

- Joe Weinman, "Mathematical Proof of the Inevitability of Cloud Computing" — https://www.asecib.ase.ro/cc/articole/Inevitability%20of%20Cloud.pdf — embasa: regra pico-média > sobrepreço, híbrido quando tempo de pico < 1/sobrepreço, premissa de pico dimensionado vs. média.
- Hellerstein et al., "Serverless Computing: One Step Forward, Two Steps Back" (CIDR 2019) — https://arxiv.org/pdf/1812.03651 — embasa: custos de passagem de dados por armazenamento e fila em funções, exemplo com custo muito superior a instâncias provisionadas em taxa alta de mensagens.
- Eismann et al., "Serverless Applications: Why, When, and How?" (IEEE Software, 2021) — https://arxiv.org/pdf/2009.08173 — embasa: 47% adotam por custo, 84% das aplicações com carga em rajadas, redução de custo contestada em alguns cenários.

**Blogs**

- InfoQ, "Prime Video Reduces Costs by 90% by Moving from Serverless to ECS/EC2 Monolith" — https://www.infoq.com/news/2023/05/prime-ec2-ecs-saves-costs/ — embasa: custos dominados por leitura/escrita em armazenamento intermediário e transições de orquestração; consolidação com dados em memória reduziu custo em 90%; números de fonte única, sem custos absolutos.
- David Heinemeier Hansson, "Why we're leaving the cloud" — https://world.hey.com/dhh/why-we-re-leaving-the-cloud-654b47e0 — embasa: posição minoritária (saída da nuvem para carga estável); afirmações de economia e de equipe de operação não auditadas.
- Werner Vogels, "Monoliths are not dinosaurs" — https://www.allthingsdistributed.com/2023/05/monoliths-are-not-dinosaurs.html — embasa: revisar arquitetura a cada ordem de grandeza; componentes com mesmos requisitos e mesma equipe podem ser combinados.

**Sites/guias de referência**

- AWS Well-Architected Framework, Cost Optimization Pillar (Serverless Applications Lens) — https://docs.aws.amazon.com/wellarchitected/latest/serverless-applications-lens/cost-optimization.html — embasa: trade-off entre velocidade e custo, risco de superprovisionamento por decisão sem dados, serverless tende a reduzir custo porque ocioso não é cobrado.
