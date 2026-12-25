---
assunto: custo-e-eficiencia
topico: modelos-de-cobranca-e-compromisso-de-capacidade
resumo: "Como recursos são cobrados (uso, provisionado, compromisso, interruptível, por requisição, volume e tráfego), que arquitetura cada modelo incentiva e como decidir cobertura de compromisso, uso de capacidade interruptível e ponto de virada para infraestrutura própria."
quando_ler: "ao escolher o modelo de preço de um componente, ao dimensionar um compromisso de uso de longo prazo, ao desenhar carga em capacidade interruptível ou ao comparar nuvem com infraestrutura própria ou de custo fixo"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/03-modelagem-e-previsao-de-custo, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/08-dimensionamento-orientado-a-custo, custo-e-eficiencia/09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo, custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade, custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados, custo-e-eficiencia/13-custo-de-rede-e-transferencia-de-dados, custo-e-eficiencia/14-economia-de-modelos-de-execucao-e-servicos-gerenciados, custo-e-eficiencia/18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia, resiliencia-e-tolerancia-a-falhas, infraestrutura-e-runtime, ia-como-componente]
---
# Modelos de cobrança e compromisso de capacidade

## Conceitos

**Preço é parte da arquitetura.** O mesmo trabalho útil custa valores diferentes conforme a unidade cobrada e o contrato de capacidade. A unidade cobrada define o que otimizar. O contrato de capacidade define quanto risco de demanda o comprador assume. Escolher modelo de cobrança é escolher quem carrega o risco de ociosidade (comprador ou fornecedor) e a que preço.

**Modelos de cobrança usuais** e o comportamento de arquitetura que cada um incentiva:

| Modelo | Unidade cobrada | Quem carrega o risco de ociosidade | Comportamento incentivado |
|---|---|---|---|
| Pagamento por uso (sob demanda) | tempo de recurso alocado, por segundo, minuto ou hora | fornecedor | escalar para baixo, desligar o que não é usado, sem planejamento prévio |
| Capacidade provisionada | capacidade reservada (vazão, tamanho, instâncias), usada ou não | comprador | encaixar a carga na capacidade comprada, evitar picos acima dela |
| Compromisso de uso de longo prazo | gasto ou uso por hora comprometido por 1 a 3 anos, com desconto sobre a tarifa sob demanda | comprador | manter piso estável de consumo, evitar mudar de família de recurso ou região |
| Capacidade interruptível | tempo de recurso com preço muito menor, mas retomável pelo fornecedor com aviso curto | comprador (risco de interrupção, não de ociosidade) | cargas sem estado, idempotentes, com ponto de retomada |
| Por requisição ou invocação | número de chamadas e, às vezes, memória e duração | fornecedor | reduzir chamadas, agrupar em lotes, cachear |
| Por tempo de execução | duração × tamanho do recurso | fornecedor | encurtar execução, dimensionar memória e CPU pelo ponto de menor custo por tarefa |
| Por volume armazenado | GB-mês por classe de armazenamento, mais operações | misto | ciclo de vida de dados, camadas frias, compressão, retenção mínima |
| Por dado trafegado | GB transferidos, por direção, por fronteira (zona, região, internet) | fornecedor | manter tráfego dentro da fronteira barata, cache de borda, compressão |
| Faixas e descontos por volume | preço unitário decrescente conforme o consumo acumulado | fornecedor | consolidar consumo em uma conta ou contrato, negociar por piso de gasto |

**Tarifa vs. custo efetivo.** A tarifa é o preço de lista. O custo efetivo é o que se paga por unidade de trabalho útil depois de descontos, ociosidade e desperdício. Compromisso reduz a tarifa e pode aumentar o custo efetivo se parte dele não for usada.

**Eixos que separam os modelos.**

- *Flexibilidade de saída:* sob demanda é cancelável a qualquer momento; compromisso não é.
- *Flexibilidade de uso:* compromisso por gasto por hora aceita variar família, tamanho e região dentro de um escopo; compromisso por recurso específico dá desconto maior, mas só vale para aquele tipo, tamanho e localização. Especificidade compra desconto.
- *Garantia de capacidade:* sob demanda e compromisso de gasto em geral não garantem disponibilidade; reserva explícita de capacidade garante, ao custo de pagar mesmo sem uso. Confirmar na documentação do fornecedor.
- *Previsibilidade de preço:* capacidade provisionada e compromisso dão custo previsível; sob demanda e por requisição variam com a carga.

**Métricas de um compromisso.**

- *Cobertura:* fração do consumo elegível que está protegida por compromisso. `cobertura = consumo_coberto / consumo_elegível_total`, com os dois medidos à tarifa sob demanda e sobre a demanda elegível, não sobre a fatura inteira.
- *Utilização:* fração do compromisso comprado que foi realmente consumida. `utilização = compromisso_consumido / compromisso_comprado`.
- *Taxa efetiva de economia:* redução percentual sobre a tarifa sob demanda depois de tudo. `economia_efetiva = 1 − custo_pago / custo_equivalente_sob_demanda`. Em função das outras duas: `cobertura × (1 − (1 − desconto) / utilização)`. Com 90% de utilização, 100% de cobertura e 50% de desconto, a economia é 44,4%. Só com utilização de 100% a conta se reduz a `cobertura × desconto`. Quando `utilização < 1 − desconto`, a economia é negativa: com desconto de 40% e utilização de 50%, a parte coberta custa 20% a mais que sob demanda.
- Cobertura sozinha incentiva comprar demais; utilização sozinha incentiva comprar de menos. As duas precisam ser lidas juntas, e a taxa efetiva as resume.

**Economia de longo prazo: posse vs. aluguel.** Capacidade própria ou de custo fixo precisa ser dimensionada para o pico e custa o pico o tempo todo. Capacidade paga por uso custa proporcionalmente à média. Sejam `P` o pico, `A` a média, `B` o custo unitário próprio e `U` o prêmio de utilidade (custo unitário por uso ÷ custo unitário próprio):

```
custo_próprio     = P × B × T
custo_por_uso     = A × U × B × T
por_uso é mais barato  <=>  P / A  >  U
```

Regra híbrida para demanda variável: a parcela de carga necessária durante mais de `1/U` do tempo deve sair da alternativa de custo fixo; a necessária por menos tempo deve ser paga por uso. `U` é próprio de cada alternativa, e os dois limites não se misturam:

- *Compromisso:* `U = 1/(1 − desconto)`, logo o limite é `1 − desconto`. Com desconto de 40%, `U = 1,67` e só compensa comprometer a camada usada em mais de 60% das horas do prazo.
- *Posse:* `U = tarifa por uso ÷ custo unitário próprio completo`. Com posse a um terço da tarifa, `U = 3` e o limite é 33% do tempo.

## Regras

1. **DEVE** classificar cada componente por padrão de uso antes de escolher o modelo: piso estável, variável previsível, variável imprevisível, em lote interrompível. Porque: o modelo certo depende da forma da curva de demanda, não do tipo de recurso.
2. **DEVE** cobrir com compromisso apenas o piso de consumo que persistirá durante todo o prazo, medido sobre histórico suficiente para incluir sazonalidade. Porque: o compromisso só economiza se o uso persiste pelo prazo inteiro; acima do piso, paga-se por capacidade ociosa.
3. **DEVE** deixar a parcela variável e imprevisível sob demanda, e a parcela interrompível em capacidade interruptível. Porque: sob demanda é o preço da flexibilidade, e interruptível é o preço mais baixo disponível para quem aceita perder o recurso.
4. **DEVE** dimensionar corretamente a carga antes de comprometer. Porque: comprometer sobre recurso superdimensionado trava o desperdício em contrato; reduzir o recurso depois deixa o compromisso subutilizado.
5. **DEVE** medir cobertura, utilização e taxa efetiva de economia de forma contínua e alertar quando a utilização cair abaixo de um limiar definido. Porque: o risco de compromisso só se materializa com o tempo, e sem medição ele é descoberto na fatura.
6. **DEVE** tratar a decisão de compromisso como processo com dono único (equipe central ou pessoa designada), com compras periódicas e escalonadas. Porque: compras por equipes isoladas fragmentam a cobertura e deixam compromissos sem uso em uma conta enquanto outra paga tarifa cheia.
7. **DEVERIA** começar com compras pequenas, de alta confiança, e crescer conforme a utilização observada. Porque: o erro de comprar de menos custa a diferença de desconto; o erro de comprar demais custa o compromisso inteiro.
8. **DEVERIA** preferir compromisso flexível (por gasto por hora, aplicável a uma família ampla de recursos) quando a arquitetura ainda muda, e compromisso específico (por tipo, tamanho e localização) só quando o uso é estável e conhecido. Porque: o desconto extra do compromisso específico não compensa a chance de ele ficar inaplicável.
9. **DEVERIA** escalonar vencimentos (compras em datas diferentes) em vez de concentrar tudo em uma data. Porque: concentra-se menos risco de renovação e de mudança de preço.
10. **DEVERIA** planejar renovação e saída de cada compromisso com antecedência, com data de vencimento visível. Porque: compromisso vencido sem renovação volta à tarifa cheia sem aviso.
11. **DEVE** exigir de qualquer carga em capacidade interruptível: ausência de estado local não reproduzível, tarefas idempotentes, ponto de retomada (checkpoint) ou fila com redelivery, tratamento do aviso de interrupção, e tolerância a períodos sem capacidade disponível. Porque: interrupção é parte do contrato do preço baixo, não uma falha excepcional.
12. **DEVE** diversificar capacidade interruptível por tipo de recurso e por zona de disponibilidade, e gerenciá-la como capacidade agregada (alvo total) em vez de instâncias individuais. Porque: cada combinação tipo-zona é um conjunto de capacidade independente, e um conjunto único tem mais chance de ser reclamado ou esgotar.
13. **EVITAR** capacidade interruptível para cargas com estado, tolerância zero a perda de capacidade, acoplamento forte entre nós ou latência sob SLA rígido; a fonte do fornecedor também desaconselha usar recuperação por capacidade sob demanda como plano de contingência. Porque: a recuperação em massa para sob demanda pode provocar novas interrupções e esgotar a capacidade sob demanda daquele conjunto.
14. **EVITAR** decidir por preço de lista sem custo total: incluir transferência, operações, armazenamento e pessoal. Porque: a unidade barata pode ser compensada por unidades cobradas em outro eixo (por exemplo, tráfego entre fronteiras).
15. **DEVE** modelar a economia de posse vs. aluguel com `P/A` e `U` calculados sobre dados reais, incluindo custo de pessoal, instalação, reposição, energia, rede e armazenamento, e custo de saída da nuvem depois de verificar a isenção aplicável (ver [13](./13-custo-de-rede-e-transferencia-de-dados.md), regra 14). Porque: a vantagem de posse some quando os custos operacionais omitidos entram na conta, e a vantagem do aluguel some quando a carga é plana.
16. **DEVERIA** preservar portabilidade onde o custo é pequeno (empacotamento padrão, dados em formatos abertos) se existir chance real de migrar. Porque: o poder de negociação e a opção de sair têm valor econômico. Estratégia de saída em si: ver `../infraestrutura-e-runtime/`.
17. **DEVERIA** consolidar consumo para atingir faixas de desconto por volume e negociar descontos contratuais sobre gasto total previsto. Porque: tarifa por volume é a única alavanca que não exige mudar a arquitetura.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Consumo mínimo estável durante o prazo inteiro (histórico longo, sem mudança planejada) | cubra esse piso com compromisso, preferindo o flexível se a arquitetura ainda muda | mantenha sob demanda e reavalie quando houver série histórica |
| Carga em reformulação, migração de arquitetura ou produto de futuro incerto | sob demanda; compromisso flexível pequeno só sobre o que é certo | compromisso específico sobre o piso confirmado |
| Utilização do compromisso abaixo do limiar definido por vários períodos | não compre mais; amplie o escopo de aplicação ou realoque carga; avalie revenda se existir mercado | siga com cobertura incremental |
| Cobertura baixa e utilização alta (perto de 100%) | aumente o compromisso em passos pequenos | mantenha |
| Cobertura alta e utilização baixa | compromisso excessivo: pare de comprar e use a carga variável para absorver o excesso | mantenha |
| Carga sem estado local, idempotente, com retomada, e atraso aceitável | capacidade interruptível, diversificada, gerenciada como grupo | sob demanda ou compromisso |
| Carga com estado, latência rígida ou nós fortemente acoplados | não use interruptível; use sob demanda ou compromisso | — |
| Carga de lote que aceita atraso | interruptível com checkpoint e fila de reentrega | sob demanda |
| Pico muito maior que a média (`P/A > U`, com o `U` da alternativa comparada) | aluguel por uso para a parcela de pico, compromisso para o piso | capacidade própria ou fixa para a parte plana |
| Demanda quase plana e alta (`P/A <= U`) e capacidade operacional disponível | avalie infraestrutura própria ou alugada de custo fixo, sobre o piso, com custo total | permaneça no modelo por uso com compromisso |
| Cada requisição é barata, mas o volume é muito alto | compare custo por requisição com custo de capacidade provisionada no ponto de equilíbrio | permaneça por requisição |
| Armazenamento volumoso com acesso raro | camada fria e política de ciclo de vida; ver `./12-custo-de-armazenamento-e-de-dados.md` | camada padrão |
| Tráfego entre fronteiras domina a fatura | reposicione componentes e cacheie; ver `./13-custo-de-rede-e-transferencia-de-dados.md` | mantenha |
| Gasto cresce e se aproxima de faixa de desconto por volume | consolide contas e contratos, negocie por piso de gasto | mantenha tarifa de lista |

> Nota (posição minoritária): argumenta-se que, passada a fase de crescimento, o custo da nuvem erode a margem bruta e que parte relevante da carga deveria voltar à infraestrutura própria, com custo de um terço a metade do equivalente na nuvem segundo os autores, que adotam 50% de redução na própria conta (os 30% a 50% de desconto que eles citam são de compromisso de uso, não de repatriação). A posição dominante nos guias de referência é cobrir o piso com compromisso, manter o variável por uso e repatriar só cargas grandes, estáveis e previsíveis, conservando uma parte na nuvem. Os números de repatriação vêm de estimativas dos próprios autores ou operadores, não de medições independentes, e dependem de já existir capacidade operacional interna. Tratar como hipótese a validar, não como regra.

> Nota (posição minoritária): parte da literatura de nuvem enfatiza a elasticidade como valor principal e trata o custo por unidade como secundário (pagar mais por unidade pode ser compensado por não superdimensionar para o pico). Ambas as posições são compatíveis com a regra `P/A > U`; a divergência é de ênfase, e a regra acima decide o caso concreto.

## Checklist

**Ao planejar**

- [ ] Cada componente foi classificado como piso estável, variável previsível, variável imprevisível ou interrompível.
- [ ] Existe histórico de consumo suficiente (incluindo sazonalidade) ou a decisão ficou sob demanda.
- [ ] O dimensionamento foi corrigido antes de qualquer compromisso.
- [ ] A unidade de cobrança de cada serviço escolhido foi identificada e seu efeito na arquitetura foi avaliado (por requisição, por duração, por volume, por tráfego).
- [ ] O custo de transferência, operações e armazenamento está no modelo, não só o preço de computação.
- [ ] O piso de consumo a comprometer e o prazo estão definidos, com percentual de cobertura-alvo abaixo de 100% e justificado.
- [ ] Há dono único do processo de compromisso e calendário de vencimentos escalonados.
- [ ] Cargas candidatas a capacidade interruptível satisfazem sem estado local, idempotência, retomada e tratamento de aviso.
- [ ] Para posse vs. aluguel, `P`, `A` e `U` foram calculados com dados reais e custo de pessoal e saída incluídos.
- [ ] A decisão de modelo está registrada junto com as premissas (ver `../decisoes-e-documentacao/`).

**Ao revisar**

- [ ] Cobertura, utilização e taxa efetiva de economia estão medidas por período e por escopo de aplicação.
- [ ] Há alerta para utilização abaixo do limiar e para vencimento próximo.
- [ ] Nenhuma equipe compra compromisso de forma isolada do processo central.
- [ ] Compromissos específicos não estão ligados a recursos que a arquitetura planeja substituir.
- [ ] Cargas interruptíveis foram testadas com interrupção real ou simulada, e não há dependência de recuperação em massa por capacidade sob demanda.
- [ ] A fatura de transferência e de operações não cresce sem relação com a carga.
- [ ] Há revisão periódica de preço, de tarifa e de modelo de cada componente relevante.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Compromisso comprado sobre o pico em vez do piso | recalcule o piso sobre o histórico e deixe o pico sob demanda; reduza o compromisso na renovação |
| Cobertura de 100% como meta | adote cobertura-alvo abaixo de 100% e meça a taxa efetiva |
| Utilização do compromisso abaixo do limiar por meses | amplie escopo de aplicação, realoque carga, revenda se possível, não compre mais |
| Compromisso específico sobre tipo de recurso que será migrado | passe a compromisso flexível; escalone vencimentos |
| Compromisso comprado antes de corrigir superdimensionamento | corrija o dimensionamento e só então recompre |
| Cada equipe compra seu compromisso | centralize a compra e distribua o benefício por alocação |
| Carga com estado local em capacidade interruptível | mova estado para armazenamento externo ou use sob demanda |
| Interruptível em um único tipo e zona | diversifique tipos e zonas; use grupo com alvo de capacidade agregada |
| Plano de contingência da carga interruptível é "subir tudo sob demanda" | prever tolerância a ausência de capacidade, fila e atraso, em vez de failover em massa |
| Decisão de nuvem vs. própria baseada só em preço de lista | calcule custo total com pessoal, energia, rede, reposição e saída |
| Repatriação decidida sem medir `P/A` | meça a forma da demanda; mantenha na nuvem a parte variável |
| Compromisso vence sem renovar e a tarifa volta ao preço cheio | calendário de vencimentos e renovação planejada |
| Provisionado "para sempre" sem revisão (capacidade comprada que ninguém usa) | revise a utilização do provisionado e reduza ou migre para por uso |
| Serviço por requisição usado em carga de volume altíssimo e contínuo sem comparar com capacidade provisionada | calcule o ponto de equilíbrio por requisição vs. capacidade |
| Economia medida só como desconto nominal | meça a taxa efetiva: 1 − custo pago ÷ custo equivalente sob demanda |

## Exemplo agnóstico

Cálculo do piso a comprometer e da taxa efetiva (pseudocódigo):

```
# série horária de consumo elegível BRUTO (antes de abater compromissos vigentes), 12 meses
serie = carregar_consumo_horario(janela = 12 meses)
serie = preencher_horas_sem_registro(serie, valor = 0)    # a fatura não traz linha para hora sem consumo
se a exportação tem lacuna de coleta: parar               # lacuna não é consumo zero

# piso: nível excedido em 95% das horas, hoje e no prazo que será comprado
piso = min(percentil(serie, 5),
           percentil(ultimos_3_meses(serie), 5),
           piso_previsto_apos_mudancas_planejadas)        # migração, redimensionamento, queda de uso
meta_total       = piso * 0.8                             # margem de segurança: cobertura-alvo < 100%
compra           = max(0, meta_total - compromisso_vigente)
se compra == 0: não comprar
compromisso      = compromisso_vigente + compra           # supõe o mesmo desconto nos dois

# preços (unitários, por unidade de capacidade-hora)
tarifa_sob_demanda = 1.00
desconto_nominal   = 0.40           # desconto do compromisso sobre a tarifa
tarifa_compromisso = tarifa_sob_demanda * (1 - desconto_nominal)

# simulação do período seguinte (consumo realizado)
consumo_total     = soma(realizado)
compromisso_pago  = compromisso * horas_no_periodo               # pago, usado ou não
consumo_coberto   = soma(min(realizado[h], compromisso) for h in horas)
consumo_excedente = consumo_total - consumo_coberto

custo_com_compromisso = compromisso_pago * tarifa_compromisso
                      + consumo_excedente * tarifa_sob_demanda
custo_sem_compromisso = consumo_total * tarifa_sob_demanda

se compromisso_pago == 0 ou consumo_total == 0: reportar custo pago, sem razões
cobertura   = consumo_coberto / consumo_total
utilizacao  = consumo_coberto / compromisso_pago
economia_efetiva = 1 - custo_com_compromisso / custo_sem_compromisso
                 # == cobertura * (1 - (1 - desconto_nominal) / utilizacao)

# ponto de virada de utilização: abaixo dele o compromisso custa mais que não ter
utilizacao_minima = 1 - desconto_nominal       # aqui, 60%

alertar_se(utilizacao < utilizacao_minima + margem)
```

Quando `utilizacao < 1 - desconto_nominal`, o compromisso custa mais que a tarifa sob demanda para a mesma carga; esse é o piso de segurança do compromisso.

Decisão por forma da demanda (híbrido posse/aluguel):

```
custo_compromisso = 1 - desconto_nominal                    # por hora do prazo, em fração da tarifa; ex.: 0.60
custo_posse       = custo_unitario_proprio_total / tarifa_sob_demanda   # 1/U de posse; ex.: 0.33
para cada camada de carga (ordenada do piso para o pico):
    f = horas_em_que_a_camada_sera_usada / horas_do_prazo_inteiro
    # custo por hora do prazo: por uso paga f; compromisso e posse pagam sempre
    modelo = o menor entre { por_uso: f, compromisso: custo_compromisso, posse: custo_posse se disponível }
```

Com desconto de 40%, a camada usada em 40% do tempo custa 0,60 comprometida e 0,40 por uso: fica por uso. Só acima de 60% das horas o compromisso compensa. Com posse a um terço da tarifa, a camada usada em mais de 33% do tempo vale própria, desde que o custo próprio inclua pessoal, energia, reposição e a ociosidade da folga. A fração é medida sobre o prazo inteiro: queda de demanda no meio do prazo conta como hora não usada.

Gabarito para carga interruptível:

```
carga_interruptivel(tarefa):
    precondicoes:
        - tarefa idempotente
        - estado em armazenamento externo
        - fila com reentrega
    ao_receber_aviso_de_interrupcao():
        gravar_checkpoint()
        devolver_tarefa_a_fila()
        encerrar_graciosamente()
    grupo_de_capacidade:
        alvo_agregado = N unidades
        tipos_aceitos   >= 10 (quando a carga permitir)
        zonas_aceitas   = todas as disponíveis
```

## Referências

**Livros**

- Joe Weinman, *Cloudonomics: The Business Value of Cloud Computing*, capítulo sobre custo relativo e variabilidade de carga (utilidade vs. posse; o capítulo foi citado por busca, sem acesso ao texto na editora) — (não aberto: citado por conhecimento consolidado) — embasa: a regra `P/A > U` e a regra híbrida `1/U`, ambas confirmadas pelo artigo do mesmo autor aberto na seção Artigos/papers.
- J.R. Storment e Mike Fuller, *Cloud FinOps*, 2ª edição, capítulo 17 "Understanding Commitment-Based Discounts" — (não aberto: citado por conhecimento consolidado; a editora bloqueou o acesso automático) — embasa: definição de compromisso, cobertura e utilização; as métricas são confirmadas pelas fontes abertas da seção Sites.
- Gregor Hohpe, *Cloud Strategy*, capítulos sobre custo e opções de saída — (não aberto: citado por conhecimento consolidado) — embasa: apenas o princípio de tratar flexibilidade de saída como opção com valor econômico (regra 16), confirmado pelo artigo da Andreessen Horowitz sobre portabilidade.

**Artigos/papers**

- Joe Weinman, "Cloudonomics: A Rigorous Approach to Cloud Benefit Quantification" (CSIAC) — https://csiac.dtic.mil/articles/cloudonomics-a-rigorous-approach-to-cloud-benefit-quantification/2 — embasa: fórmula `P/A > U`, regra híbrida de comparar a fração do tempo com `1/U`.
- Armbrust et al., "Above the Clouds: A Berkeley View of Cloud Computing" (2009) — https://www2.eecs.berkeley.edu/Pubs/TechRpts/2009/EECS-2009-28.pdf — embasa: pagamento por uso como transferência de risco de superprovisionamento e subprovisionamento; utilização de 5% a 20% em centros de dados; pico de 2 a 10 vezes a média; exemplo de 500 vs. 300 servidores (fator 1,7); "cost associativity".
- Sarah Wang e Martin Casado (Andreessen Horowitz), "The Cost of Cloud, a Trillion Dollar Paradox" (2021) — https://a16z.com/the-cost-of-cloud-a-trillion-dollar-paradox/ — embasa: economia de repatriação (custo de um terço a metade do da nuvem, descontos de compromisso de cerca de 30% a 50% reduzindo a diferença, repatriação incremental de cargas intensivas), posição minoritária da nota; estimativas reconhecidas como aproximadas e de 2021.

**Blogs**

- 37signals, "Cloud exit" — https://basecamp.com/cloud-exit — embasa: caso de operador que saiu da nuvem sem ampliar equipe; economia projetada de cerca de 10 milhões em cinco anos, de metade a dois terços do custo (números do próprio operador); ressalva de que a nuvem não é para todos.

**Sites/guias de referência**

- Microsoft Learn, "Rate optimization" (FinOps Framework) — https://learn.microsoft.com/en-us/cloud-computing/finops/framework/optimize/rates — embasa: definição de otimização de taxa; compromisso por uso específico vs. por gasto por hora; risco de subutilização; começar pequeno; alertas de utilização; compra centralizada; renovação.
- AWS, "Best practices for Amazon EC2 Spot" — https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/spot-best-practices.html — embasa: perfil de carga adequado à capacidade interruptível (sem estado, tolerante a falha, flexível); aviso de interrupção; flexibilidade de tipos e zonas (regra prática de pelo menos 10 tipos); gestão de capacidade agregada; desaconselhamento de contingência para sob demanda.
- AWS, "Cost optimization pillar" (Well-Architected) — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html — embasa: a seleção do modelo de preço como parte da escolha de recursos eficientes em custo, ao lado de dimensionamento e ciclo de vida; página aberta apenas no índice, sem o texto da prática específica de modelo de preço.
