---
assunto: custo-e-eficiencia
topico: fundamentos-de-custo-como-requisito-de-arquitetura
resumo: "Custo é atributo de qualidade e restrição de projeto: vocabulário (fixo, variável, marginal, TCO, capex/opex), direcionadores, custos fora da fatura e como escrever requisitos de custo verificáveis."
quando_ler: "ao iniciar o projeto de um sistema, ao escrever requisitos não funcionais, ao comparar alternativas de arquitetura ou ao justificar uma decisão que muda o gasto"
relacionados: [custo-e-eficiencia/02-modelos-de-cobranca-e-compromisso-de-capacidade, custo-e-eficiencia/03-modelagem-e-previsao-de-custo, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/05-alocacao-e-atribuicao-de-custo, custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade, custo-e-eficiencia/14-economia-de-modelos-de-execucao-e-servicos-gerenciados, custo-e-eficiencia/18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia, planejamento-e-requisitos, escalabilidade-e-performance]
---
# Fundamentos de custo como requisito de arquitetura

## Conceitos

**Custo como atributo de qualidade.** Custo é um requisito não funcional no mesmo nível de desempenho, disponibilidade, segurança e manutenibilidade. Ele tem estímulo (uso, crescimento, decisão de projeto), resposta (gasto) e medida (valor monetário por unidade de negócio ou por período). Se custo ficar fora da lista de requisitos, ele é decidido por omissão, pelas escolhas de cada time, e só aparece depois, na fatura. Quando o custo excede a receita, o negócio está em risco; por isso custo é restrição de projeto e não otimização opcional de fim de projeto.

**Toda decisão de arquitetura é decisão de gasto.** Escolher um estilo de arquitetura, um modelo de execução, um nível de redundância, uma retenção de dados ou um número de ambientes fixa uma curva de custo. Decisões de estrutura são caras de reverter; o custo embutido nelas também. O momento de maior alavancagem sobre custo é o projeto, não a operação.

**Vocabulário base**

| Termo | Definição operacional | Por que muda decisões |
|---|---|---|
| Custo fixo | Não varia com o volume de uso no período (equipe, licença anual, capacidade reservada, base mínima de ambiente). | Dilui com escala; é risco quando o volume não chega. |
| Custo variável | Cresce com o uso (requisições, armazenamento, tráfego, chamadas a serviços pagos por consumo). | Preserva margem em escala baixa, mas pode corroer margem em escala alta. |
| Custo semivariável (degrau) | Fixo até um limite, depois salta (nova instância, novo nível de plano, nova equipe de plantão). | Cria pontos de descontinuidade que devem ser mapeados no modelo. |
| Custo marginal | Custo de atender mais uma unidade de negócio (um pedido, um usuário ativo). | Define se crescer aumenta ou melhora a margem; deve ser conhecido por unidade. |
| Custo médio por unidade | Custo total do período dividido pelas unidades do período. | Mistura fixo e variável; engana se usado como se fosse marginal. |
| Despesa de capital (capex) | Compra antecipada de ativo, depreciada no tempo. | Exige prever demanda; desligar antes do fim da vida gera perda. |
| Despesa operacional (opex) | Pagamento por uso ou por período, sem desembolso inicial. | Reduz risco de prever errado, em troca de preço unitário potencialmente maior. |
| Custo total de propriedade (TCO) | Soma de todos os custos de ter e operar o sistema ao longo da vida: infraestrutura, licenças, pessoas, operação, treinamento, migração, saída. | É a base correta de comparação entre alternativas; a fatura de infraestrutura é só parte. |
| Custo de oportunidade | Valor da melhor alternativa abandonada ao se gastar tempo ou dinheiro numa opção. | Horas de engenharia gastas economizando infraestrutura não foram gastas em produto. |
| Custo de pessoas | Salários, plantão, contratação, treinamento. | Frequentemente supera a infraestrutura em sistemas pequenos e médios. |
| Custo de infraestrutura | Computação, armazenamento, rede, serviços de terceiros. | Domina em escala alta e em cargas intensivas em dados. |

**Capex versus opex não é o ponto principal.** A vantagem econômica do pagamento por uso é a elasticidade (ajustar recurso à demanda em escala fina e com prazo curto) e a transferência do risco de prever errado: superprovisionar desperdiça, subprovisionar perde usuários e receita. A conversão contábil de capex em opex é secundária. Pagar por uso pode custar mais por unidade de recurso do que comprar e depreciar; a elasticidade compensa quando a demanda varia muito.

**Exemplo numérico da elasticidade.** Demanda diária com pico de 500 unidades de capacidade e vale de 100, média de 300. Sem elasticidade, provisiona-se para o pico: 500 × 24 = 12.000 unidade-horas pagas contra 7.200 usadas, fator 1,7. O pagamento por uso compensa enquanto o preço por unidade-hora for menor que 1,7 vez o custo de posse equivalente. Além disso, a capacidade própria só é utilizável de forma segura até cerca de 60 % a 80 % da nominal, pois o tempo de resposta degrada quando a utilização se aproxima de 100 %; o custo efetivo de capacidade própria é o custo nominal dividido pela utilização real.

**Direcionadores de custo (cost drivers).** Grandezas que, ao variar, movem o gasto. Em sistemas em produção, tipicamente:

- Computação: horas de capacidade alocada (não consumida), tamanho e quantidade de unidades, taxa de ociosidade.
- Armazenamento: volume retido, classe de acesso, número de réplicas e cópias, retenção, snapshots.
- Rede: tráfego entre zonas, entre regiões, para a internet e para terceiros; geralmente o direcionador mais esquecido.
- Serviços por consumo: requisições, mensagens, tokens, execuções, linhas processadas, consultas escaneadas.
- Redundância: cada réplica, zona ou região adicional multiplica custo.
- Observabilidade: volume de logs, métricas de alta cardinalidade, traços retidos; frequentemente cresce mais rápido que o tráfego.
- Ambientes: desenvolvimento, homologação, testes de carga e recuperação de desastre, muitas vezes ligados o tempo todo.
- Licenças e suporte: por núcleo, por usuário ou por contrato.
- Pessoas: tamanho da equipe, plantão, complexidade operacional.

Um direcionador útil tem três propriedades: é mensurável em telemetria, é correlacionável a uma unidade de negócio e é controlável por uma decisão de projeto.

**Custos fora da fatura de infraestrutura.**

- Pessoas: construir, operar, manter e dar plantão.
- Complexidade: mais componentes, mais integrações, mais superfície a manter, mais tempo de onboarding. Complexidade é custo recorrente, pago em horas de engenharia.
- Operação: atualizações, patches, rotação de credenciais, resposta a incidentes.
- Treinamento e contratação para tecnologias não dominadas.
- Custo de falha: indisponibilidade, multas contratuais por descumprimento de nível de serviço, perda de clientes. Subinvestir em resiliência é uma forma de custo diferido.
- Custo de saída (aprisionamento): esforço e dinheiro para sair de um fornecedor, formato ou plataforma; inclui tarifas de transferência de dados e reescrita de integrações.
- Custo de migração e de descomissionamento.
- Custo de dado ocioso: dados retidos sem uso continuam gerando cobrança e risco.

**Peso do custo conforme a fase do produto.**

- Validação (produto sem demanda comprovada): o recurso escasso é tempo de aprendizado. Prefira opex, serviços prontos e capacidade sob demanda; aceite preço unitário maior; evite engenharia de otimização. O custo relevante é a taxa de consumo de caixa (burn), não a eficiência de cada recurso.
- Crescimento: o custo marginal importa; instrumente custo por unidade de negócio e mantenha as opções de saída abertas.
- Escala: infraestrutura pode virar parte relevante do custo de receita e comprimir a margem bruta; otimização, compromisso de capacidade e revisão de modelos de execução passam a ter retorno alto. O texto de Wang e Casado argumenta que a nuvem é excelente no início e pesa na margem em escala madura; a posição não é repatriar tudo, e sim tratar gasto de infraestrutura como métrica-chave, otimizar cedo e continuamente e preservar portabilidade.
- Maturidade/declínio: custo fixo vira o problema; descomissione, consolide e reduza retenção.

**Como escrever requisito de custo verificável.** Requisito de custo deve ter: unidade, limiar, condição de carga, janela de medição e método de medição. Formas úteis:

1. Teto absoluto: "O gasto mensal de infraestrutura do sistema não excede X sob carga de referência Y."
2. Custo por unidade de negócio: "O custo de infraestrutura por pedido concluído não excede X no mês fechado."
3. Margem alvo: "O custo de atender um usuário ativo não excede X% da receita média por usuário."
4. Teto de crescimento relativo: "Ao dobrar o volume, o custo cresce no máximo Z%" (elasticidade de custo).
5. Orçamento de ambiente: "Ambientes não produtivos custam no máximo X% do ambiente produtivo."
6. Razão de pessoas: "A operação exige no máximo N pessoas-hora por semana em regime estável."

Um requisito sem unidade, sem carga ou sem forma de medir é um desejo, não um requisito.

## Regras

1. **DEVE** registrar custo como requisito não funcional explícito, com unidade, limiar, carga de referência e método de medição. Porque: requisito não medido não é verificável e não restringe decisões.
2. **DEVE** identificar a unidade de negócio que gera receita (pedido, usuário ativo, transação, documento) e expressar custo por essa unidade. Porque: sistemas duráveis alinham custo ao modelo de negócio; o gasto total sozinho não diz se o sistema é saudável.
3. **DEVE** construir cedo um modelo de custo que segmente despesas em fixas, variáveis e em degrau e liste os direcionadores. Porque: o modelo permite prever o efeito de crescimento ou de mudança de projeto antes de construir (detalhes em [modelagem e previsão](./03-modelagem-e-previsao-de-custo.md)).
4. **DEVE** comparar alternativas por custo total de propriedade, incluindo pessoas, operação, treinamento, complexidade e saída, e não só pela fatura. Porque: a alternativa mais barata na fatura pode ser a mais cara em horas de engenharia.
5. **DEVE** registrar o custo estimado de cada decisão estrutural no registro da decisão, com as premissas de volume. Porque: sem premissas, ninguém sabe quando a decisão deve ser revisada.
6. **DEVE** tornar custo observável: telemetria de uso e gasto atribuível a produto, equipe ou unidade (ver [alocação e atribuição](./05-alocacao-e-atribuicao-de-custo.md) e [visibilidade, orçamentos e anomalias](./06-visibilidade-orcamentos-e-anomalias-de-custo.md)). Porque: sistema não observado tem custo desconhecido, e visibilidade por si só muda comportamento.
7. **DEVE** definir controles de custo no próprio projeto: limites superiores e inferiores de recursos, alertas por limiar de orçamento, travas contra provisionamento ilimitado. Porque: um erro de configuração ou um laço descontrolado pode gerar gasto sem teto.
8. **DEVE** considerar o custo de pessoas e o custo de oportunidade ao decidir sobre otimizar. Porque: economizar valor menor que o custo das horas gastas para economizá-lo é prejuízo.
9. **DEVERIA** classificar componentes por criticidade (essencial, importante, dispensável) e permitir controle de custo diferenciado por classe. Porque: permite reduzir temporariamente o que é dispensável sem afetar o essencial.
10. **DEVERIA** tratar ambientes não produtivos de forma diferente da produção (menor redundância, menos réplicas, ligados sob demanda, retenção menor). Porque: nem todo ambiente precisa reproduzir a produção.
11. **DEVERIA** dimensionar para o crescimento planejado, não para o hipotético. Porque: capacidade além do planejado reduz o retorno sobre o investimento.
12. **DEVERIA** reavaliar o peso do custo a cada mudança de fase do produto e registrar a mudança de postura. Porque: a postura correta em validação é errada em escala, e vice-versa.
13. **DEVERIA** revisar decisões de arquitetura quanto a custo em cadência fixa, desafiando premissas herdadas. Porque: custo deriva com demanda, preços e tecnologia; sucesso passado gera suposições não verificadas.
14. **EVITAR** perseguir crescimento sem olhar a margem. Porque: crescimento a qualquer custo cria dívida de margem que se paga depois, com aprisionamento já instalado.
15. **EVITAR** reduzir custo cortando resiliência, segurança ou operabilidade sem registrar o risco assumido. Porque: um sistema otimizado para custo não é necessariamente um sistema de baixo custo; escolhas arriscadas por serem mais baratas afetam o negócio.
16. **EVITAR** usar custo médio por unidade como se fosse custo marginal. Porque: o fixo dilui com o volume e esconde que o próximo cliente pode custar mais do que a média.
17. **EVITAR** otimização prematura de infraestrutura em produto não validado. Porque: o recurso escasso é aprendizado; otimizar algo que pode ser descartado é desperdício.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Produto em validação, demanda incerta | Priorize custo fixo baixo e capacidade sob demanda; aceite preço unitário maior; fixe um teto de gasto mensal | Se a demanda é estável e conhecida, avalie compromisso de capacidade ([modelos de cobrança](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md)) |
| Produto em escala, infraestrutura relevante na margem | Medie custo por unidade, otimize os maiores direcionadores, avalie compromisso e modelos de execução alternativos | Se a margem é confortável, mantenha monitoramento e foque em produto |
| Demanda com razão pico/média alta | Exija elasticidade como requisito e meça custo por unidade de negócio | Com demanda plana, capacidade fixa dimensionada costuma custar menos por unidade |
| Duas alternativas com fatura similar | Compare TCO com pessoas, operação, complexidade e saída | Se uma é claramente mais barata em todos os componentes, escolha-a e registre |
| Economia possível menor que o custo das horas para obtê-la | Não otimize; registre como descartada | Se a economia é recorrente e maior que o custo único, priorize ([retorno e priorização](./11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md)) |
| Custo marginal cai com volume | Aceite crescimento e acompanhe a economia de escala | Se o custo marginal sobe com volume, trate como risco de margem e reveja arquitetura |
| Requisito de custo conflita com disponibilidade ou desempenho | Resolva o trade-off explicitamente com o dono do negócio ([custo, desempenho e confiabilidade](./10-trade-off-custo-desempenho-e-confiabilidade.md)) | Nunca resolva em silêncio no código ou na configuração |
| Decisão estrutural difícil de reverter | Estime custo em três cenários de volume (baixo, esperado, alto) antes de decidir | Se reversível e barata, decida rápido e meça |
| Escolha entre construir e comprar | Trate em tópico próprio, mas leve o TCO daqui | — |

> Nota (posição minoritária): parte da literatura (por exemplo, a corrente de repatriação a partir de infraestrutura de terceiros) defende que o custo em escala justifica sair de capacidade por uso. A posição dominante nos guias de referência é não decidir em bloco: medir custo por unidade, otimizar continuamente e manter portabilidade, migrando de forma incremental se a conta mostrar ganho líquido após pessoas e custo de saída.

> Nota (terminologia): alguns guias chamam de "custo variável direto" apenas o que escala com uso, deixando o rateio de custos compartilhados fora da economia unitária. Este tópico usa TCO para comparação de alternativas e custo variável/marginal para decisões de engenharia no dia a dia.

## Checklist

**Ao planejar**

- [ ] Há ao menos um requisito de custo escrito com unidade, limiar, carga de referência, janela e método de medição.
- [ ] A unidade de negócio que gera receita está definida e o custo por essa unidade é calculável.
- [ ] Os direcionadores de custo do sistema estão listados, com a telemetria que os mede.
- [ ] O modelo de custo separa fixo, variável e em degrau, com premissas de volume em três cenários.
- [ ] O TCO inclui pessoas, operação, treinamento, complexidade, falha e saída.
- [ ] A fase do produto está declarada e a postura de custo correspondente (validação, crescimento, escala) está registrada.
- [ ] Há tetos e alertas de gasto definidos antes do primeiro ambiente.
- [ ] O trade-off entre custo e outros atributos está registrado com o responsável pela decisão.
- [ ] Ambientes não produtivos têm política própria de tamanho, retenção e desligamento.
- [ ] Existe dono nomeado para o orçamento do sistema.

**Ao revisar**

- [ ] O custo real por unidade de negócio foi comparado ao requisito e a divergência foi explicada.
- [ ] Os maiores direcionadores reais coincidem com os previstos; se não, o modelo foi corrigido.
- [ ] Custos fora da fatura (horas de operação, plantão, incidentes) foram estimados e incluídos na conta.
- [ ] Nenhuma economia foi obtida removendo resiliência ou segurança sem risco aceito e registrado.
- [ ] A fase do produto mudou? A postura de custo foi atualizada?
- [ ] Decisões estruturais antigas foram reavaliadas contra volume e preços atuais.
- [ ] Recursos sem dono, sem uso ou sem etiqueta de atribuição foram tratados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Requisitos não funcionais listam desempenho e disponibilidade, e nenhum de custo | Acrescentar requisito de custo por unidade de negócio, com medição |
| Custo só é discutido quando a fatura chega ou quando há corte de orçamento | Modelo de custo no projeto, orçamento com alertas, revisão em cadência |
| Time compara alternativas só pelo preço de tabela | Comparar por TCO, com pessoas, operação, complexidade e saída |
| Custo médio por usuário usado para prever o próximo cliente | Medir e usar custo marginal; modelar degraus |
| Engenheiros gastam semanas para economizar valor menor que o custo das horas | Calcular retorno antes; priorizar só iniciativas com retorno líquido |
| Otimização agressiva de infraestrutura em produto ainda em validação | Priorizar aprendizado e fixar apenas um teto de gasto |
| Mesma arquitetura e redundância de produção em todos os ambientes | Política por ambiente; ambientes efêmeros e desligados fora do uso |
| Gasto total cresce mais rápido que a receita e ninguém sabe o direcionador | Instrumentar custo por unidade e por componente; investigar maiores direcionadores |
| Dado, ambiente e recurso "temporários" sem dono nem data de fim | Dono obrigatório, data de expiração, rotina de descomissionamento |
| Decisão estrutural tomada sem estimativa de custo em escala | Registrar custo em três cenários no registro da decisão |
| Custo de saída ignorado na escolha de fornecedor ou formato | Estimar saída e manter portabilidade onde o custo de reversão for alto |
| Corte de custo que removeu redundância e foi seguido de incidente | Registrar o risco aceito; reavaliar o trade-off com o dono do negócio |

## Exemplo agnóstico

Requisito de custo escrito de forma verificável, e modelo mínimo para checá-lo.

```
REQUISITO CUSTO-01
  unidade        : pedido concluído
  limiar         : custo de infraestrutura <= 0,004 por pedido
  carga ref.     : 200.000 pedidos/mês, pico 6x a média
  janela         : mês fechado
  medição        : (gasto atribuído ao sistema no mês) / (pedidos concluídos no mês)
  revisão        : trimestral, ou se pedidos/mês variar mais de 50 %

MODELO (valores ilustrativos)
  fixo_mensal      = base_minima_computacao + monitoramento_base + licencas
  variavel_unidade = (consumo_servicos + armazenamento_incremental + rede) / pedidos
  degrau           = custo_adicional_por_bloco_de_capacidade a cada N pedidos/mês
  pessoas_mensal   = horas_operacao * custo_hora          # fora da fatura, mas parte do TCO

  custo_infra(v)   = fixo_mensal + variavel_unidade * v + degraus(v)     # o que o requisito limita
  custo_total(v)   = custo_infra(v) + pessoas_mensal                     # só para o TCO
  custo_medio(v)   = custo_infra(v) / v
  Δ                = tamanho do bloco de capacidade                      # inclui o degrau, não depende da borda
  custo_marginal(v)= (custo_infra(v + Δ) - custo_infra(v)) / Δ

  para v em {50.000, 200.000, 800.000}:
      imprimir custo_medio(v), custo_marginal(v), custo_medio(v) <= limiar

REGRA DE DECISÃO
  se custo_marginal(800.000) > receita_marginal_por_pedido  -> margem em risco: reabrir arquitetura
  se custo_medio(50.000) > limiar e produto em validação    -> aceitar, desde que gasto_mensal <= teto_de_validação
```

## Referências

**Livros**

- Joe Weinman, *Cloudonomics* — (não aberto: citado por conhecimento consolidado) capítulos sobre elasticidade, demanda variável e economia de pagamento por uso — embasa: a vantagem da nuvem vem da variação de demanda e do risco, confirmada pelo artigo de Berkeley.
- J.R. Storment e Mike Fuller, *Cloud FinOps*, cap. 1 — (não aberto: citado por conhecimento consolidado; a página da editora recusou acesso e a prévia do Google Books foi bloqueada por verificação) — embasa: gasto variável com decisões descentralizadas por engenheiros; confirmado pelas fontes abertas abaixo. Metadados do livro: https://www.google.com/books/feeds/volumes?q=intitle:cloud+finops+storment
- Len Bass, Paul Clements e Rick Kazman, *Software Architecture in Practice*, cap. sobre atributos de qualidade e custo — (não aberto: citado por conhecimento consolidado) — embasa: atributo de qualidade como estímulo/resposta/medida, aplicado aqui a custo.

**Artigos/papers**

- Armbrust et al., *Above the Clouds: A Berkeley View of Cloud Computing* (2009), seção 6 — https://www2.eecs.berkeley.edu/Pubs/TechRpts/2009/EECS-2009-28.pdf — embasa: elasticidade, transferência de risco, fator 1,7 do exemplo de pico, utilização utilizável de 60 % a 80 %, capex versus pagar por uso.
- Sarah Wang e Martin Casado, *The Cost of Cloud, a Trillion Dollar Paradox* (2021) — https://a16z.com/the-cost-of-cloud-a-trillion-dollar-paradox/ — embasa: peso do custo por fase do produto, infraestrutura na margem bruta, métrica-chave e portabilidade.

**Blogs**

- Werner Vogels, *The Frugal Architect* (sete leis) — https://thefrugalarchitect.com/laws/ — embasa: custo como requisito não funcional, alinhar custo ao negócio, observabilidade de custo, controles de custo, camadas de criticidade.

**Sites/guias de referência**

- Microsoft, *Azure Well-Architected Framework: Cost Optimization design principles* — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/principles — embasa: modelo de custo, orçamento realista com pessoas, guardrails, ambientes diferenciados, monitoramento contínuo, trade-offs.
- AWS, *Well-Architected Framework: Cost Optimization Pillar* — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html — embasa: otimização de custo como melhor razão custo/valor e não só redução; quatro áreas de prática.
- Google Cloud, *Architecture Framework: Cost optimization* — https://docs.cloud.google.com/architecture/framework/cost-optimization — embasa: alinhar gasto a valor, cultura de custo, uso de recursos, otimização contínua.
- Microsoft, *Unit economics (FinOps Framework)* — https://learn.microsoft.com/en-us/cloud-computing/finops/framework/quantify/unit-economics — embasa: definição de unidade de negócio, mapeamento de serviços à unidade e tratamento de uso não atribuível.
