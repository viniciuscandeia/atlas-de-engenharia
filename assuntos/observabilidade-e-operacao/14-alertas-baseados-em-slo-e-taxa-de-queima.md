---
assunto: observabilidade-e-operacao
topico: alertas-baseados-em-slo-e-taxa-de-queima
resumo: "Como derivar alertas de página e de chamado a partir do orçamento de erro: taxa de queima, janelas longa e curta combinadas, múltiplas taxas, cálculo de limiares, serviços de baixo tráfego e SLO de latência."
quando_ler: "ao transformar um SLO em regras de alerta, ao ajustar janelas e limiares de queima, ao alertar em serviço de pouco tráfego ou ao aposentar alertas de causa antigos"
relacionados: [observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, observabilidade-e-operacao/12-slo-e-error-budget, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta, observabilidade-e-operacao/17-on-call, observabilidade-e-operacao/19-runbooks-e-automacao-operacional]
---
# Alertas baseados em SLO e taxa de queima

Este tópico trata só da derivação de regras de alerta a partir do orçamento de erro. A definição de SLI está em [11-indicadores-de-nivel-de-servico](./11-indicadores-de-nivel-de-servico.md), a de SLO e orçamento em [12-slo-e-error-budget](./12-slo-e-error-budget.md), e os princípios gerais de alerta e roteamento em [13-principios-de-alertas](./13-principios-de-alertas.md).

## Conceitos

**Orçamento de erro.** Fração de eventos ruins tolerada na janela do SLO: `orcamento = 1 - meta`. Com meta de 99,9% o orçamento é 0,1% dos eventos da janela (ex.: 30 dias).

**Taxa de queima (burn rate).** Velocidade de consumo do orçamento relativa ao ritmo que o esgotaria exatamente no fim da janela do SLO.

```
taxa_de_queima = razao_de_erro_observada / (1 - meta)
```

Taxa 1 esgota o orçamento exatamente ao fim da janela do SLO. Taxa 14,4 esgota em `janela_SLO / 14,4` (30 dias viram 50 horas). Taxa abaixo de 1 deixa sobra.

**Orçamento consumido por um alerta.** Se o alerta dispara quando a taxa `T` se mantém por uma janela de alerta `J`:

```
fracao_do_orcamento_consumida = T * J / janela_do_SLO
T = fracao_desejada * janela_do_SLO / J
limiar_de_razao_de_erro = T * (1 - meta)
```

**Por que existe.** Alertar quando "a razão de erro ultrapassa a meta" tem boa revocação e péssima precisão: 0,1% de erro por 10 minutos gasta cerca de 0,02% do orçamento mensal e pode ocorrer dezenas de vezes por dia sem violar o SLO. O alerta por queima mede a gravidade pelo orçamento ameaçado, ligando página ao impacto no usuário.

**Quatro atributos para avaliar qualquer regra.**

| Atributo | Pergunta |
|---|---|
| Precisão | Que fração dos alertas disparados reflete evento significativo? |
| Revocação | Que fração dos eventos significativos dispara alerta? |
| Tempo de detecção | Quanto leva para notificar, em cada cenário de falha? |
| Tempo de reinício | Quanto o alerta continua disparado depois que o problema acabou? |

Esses atributos conflitam. Janela curta detecta rápido e gera ruído. Janela longa filtra ruído e demora a detectar e a reiniciar.

**Tempo de detecção** de uma regra de queima com taxa limiar `T` e janela `J`, sob razão de erro constante `e`:

```
tempo_de_deteccao ≈ J * T * (1 - meta) / e      (vale para e >= limiar)
```

Para falha total (`e = 1`), meta 99,9%, `T = 14,4`, `J = 1h`: cerca de 52 segundos. Abaixo do limiar a regra nunca dispara, por maior que seja o prejuízo acumulado.

**Evolução das abordagens (meta 99,9%, 30 dias).**

| Abordagem | Resultado |
|---|---|
| Razão de erro em janela curta >= orçamento | Revoca bem, precisão ruim (muitos alertas sem consequência). |
| Janela maior (ex.: 36 h) | Precisão melhor, reinício de até 36 h após a recuperação e consulta cara. |
| Cláusula de duração ("por N minutos") sobre taxa instantânea | Detecção lenta e revocação ruim: picos intermitentes nunca satisfazem a duração e ainda gastam orçamento. |
| Queima em janela única | Boa precisão e detecção, reinício ainda longo (~58 min para janela de 1 h) e revocação baixa para queima moderada. |
| Várias taxas, cada uma com janela própria | Boa revocação, reinício maior nas janelas longas, muitos parâmetros, notificações duplicadas. |
| **Várias janelas e várias taxas (recomendada)** | Cada regra exige janela longa e curta acima do limiar. Reinício em minutos. |

**Janela longa e janela curta.** A longa dá significância (já houve consumo relevante). A curta confirma que a queima continua agora. A regra dispara quando as duas excedem o limiar e se desfaz minutos após o fim do erro, quando a curta cai. A curta costuma ter 1/12 da longa.

**Queima rápida e lenta.**

- Rápida: taxa alta em janela curta. Esgotaria o orçamento em horas ou dias. Gera página.
- Lenta: taxa próxima de 1 em janela de dias. Esgotaria o orçamento antes do fim do período, sem urgência de minutos. Gera chamado (ticket) tratado em horário comercial.

**Parâmetros de partida (meta 99,9%, janela do SLO de 30 dias).**

| Severidade | Janela longa | Janela curta | Taxa de queima | Orçamento consumido ao disparar |
|---|---|---|---|---|
| Página | 1 h | 5 min | 14,4 | 2% |
| Página | 6 h | 30 min | 6 | 5% |
| Chamado | 3 dias | 6 h | 1 | 10% |
| Chamado (opcional) | 1 dia | 2 h | 3 | 10% |

Limiar de razão de erro = taxa × 0,001. Ex.: 14,4 → 1,44%; 6 → 0,6%; 1 → 0,1%.

Para janela de SLO de 28 dias (672 h), recalcule com `T = fração × 672 / J` (13,44; 5,6; 0,93; e 2,8 na opcional) ou mantenha 14,4/6/1/3 e registre o consumo real ao disparar (2,1%; 5,4%; 10,7%; 10,7%).

## Regras

1. **DEVE** derivar limiares a partir da meta e da janela do SLO, pela fórmula de orçamento consumido, e nunca escolhê-los por intuição. Porque: o limiar passa a expressar "quanto do orçamento aceito perder antes de acordar alguém" e recalcula-se ao mudar a meta.
2. **DEVE** usar regras multijanela (longa e curta combinadas por E) para toda regra de página. Porque: só a curta garante reinício rápido e evita página após a falha já ter sido mitigada.
3. **DEVE** usar ao menos uma regra de queima rápida (página) e uma de queima lenta (chamado). Porque: uma taxa só deixa lacuna de revocação (queima moderada nunca dispara a rápida e esgota o orçamento em dias).
4. **DEVE** associar severidade ao impacto no orçamento: página para o que exige ação em minutos ou horas, chamado para o que pode esperar. Porque: pagar com página uma queima lenta gera fadiga de alerta. Ver [13-principios-de-alertas](./13-principios-de-alertas.md) e [17-on-call](./17-on-call.md).
5. **DEVE** calcular a razão de erro como erros sobre total na mesma janela (razão de somas), nunca média de razões por instante. Porque: média de razões dá peso igual a minutos de tráfego pequeno e distorce o resultado.
6. **DEVE** pré-calcular a razão de erro por janela como série derivada (regra de gravação) e comparar os limiares sobre essas séries. Porque: janelas de dias recalculadas a cada avaliação são caras e inconsistentes entre regras.
7. **DEVE** tratar ausência de dados em regra própria, avaliada na janela **curta** contra o tráfego esperado (série vazia ou zero requisições onde deveria haver tráfego é página). Porque: sem tráfego a razão é indefinida e a regra de queima silenciosamente "não dispara" justo quando o serviço caiu; esperar a janela longa zerar atrasa o aviso em horas ou dias.
8. **DEVE** anexar a cada alerta o SLO afetado, a taxa de queima, o orçamento restante e o link para o runbook ([19-runbooks-e-automacao-operacional](./19-runbooks-e-automacao-operacional.md)). Porque: quem recebe precisa julgar a urgência sem abrir painéis.
9. **DEVE** suprimir ou agrupar notificações quando várias regras do mesmo SLO disparam pelo mesmo incidente (a de maior severidade inibe as demais). Porque: um incidente satisfaz várias regras e duplica notificações.
10. **DEVERIA** adotar um conjunto único de janelas e taxas para todos os serviços, ajustando só a meta e a classe de requisição. Porque: parâmetros por serviço viram dívida de manutenção e ninguém compara alertas entre equipes.
11. **DEVERIA** agrupar requisições em poucas classes de SLO (ex.: crítica, alta rápida, alta lenta, baixa, sem SLO) em vez de um SLO por endpoint. Porque: limita o número de regras e a toil.
12. **DEVERIA** medir o SLI no ponto mais próximo do usuário (borda, balanceador de entrada ou cliente) para alertas de página. Porque: assim o alerta reflete a experiência real e cobre falhas de qualquer camada interna.
13. **DEVERIA** revisar os limiares por simulação retroativa: aplicar as regras ao histórico e contar páginas, falsos positivos e incidentes perdidos. Porque: confirma precisão e revocação antes de ir para produção.
14. **DEVERIA** rotular o erro dos alertas por SLO com dimensões pequenas e estáveis (serviço, classe, região), sem identificador de usuário ou requisição. Porque: cardinalidade alta torna as séries por janela inviáveis ([04-metricas-tipos-modelo-e-cardinalidade](./04-metricas-tipos-modelo-e-cardinalidade.md)).
15. **EVITAR** cláusula de duração mínima ("por N minutos") como mecanismo principal de supressão de ruído. Porque: ela atrasa a detecção sem relação com o orçamento e perde falhas intermitentes. Admitir só uma duração curta (poucos minutos) como filtro de picos efêmeros, aceitando o atraso.
16. **EVITAR** alertar por razão de erro instantânea acima da meta. Porque: dispara por eventos que consomem fração ínfima do orçamento.
17. **EVITAR** alertas de página sobre taxa de queima em janela única longa sem a curta. Porque: o alerta continua disparado por até uma janela inteira depois da recuperação.
18. **EVITAR** copiar parâmetros de outra empresa sem checá-los contra sua meta, sua janela e seu tráfego. Porque: a precisão e o tempo de detecção dependem desses três valores.

### Orçamento perdido antes da detecção

A detecção custa orçamento. Partindo de zero erro, qualquer falha constante acima do limiar consome a mesma fração até o disparo, porque `e` se cancela:

```
gasto_antes_da_deteccao = e * tempo_de_deteccao / (janela_do_SLO * (1 - meta))
                        = T * J / janela_do_SLO        # 2% na 1 h/14,4; 5% na 6 h/6
```

O que muda com a gravidade é só o tempo: 52 s na falha total, 1 h com erro de 1,44%. Some o gasto durante o atraso de coleta, avaliação e notificação, que cresce com `e`.

Se 2% de orçamento por página for demais, reduza o produto `T × J`: janela longa menor (mais ruído) ou taxa limiar menor (mais páginas). Aumentar a taxa limiar faz o contrário: detecta mais tarde e gasta mais. O consumo pelas falhas que ficam abaixo da regra rápida (ex.: queima 5x) é pego pela regra lenta, ao custo de até 10% do orçamento antes de gerar chamado.

### Serviços de baixo tráfego

Com poucas requisições, uma falha isolada é razão de erro alta. A 10 requisições/hora, uma falha vale 10% na hora, cerca de 100 vezes a taxa de queima de uma meta de 99,9%, e a janela inteira de 30 dias admite só ~7 falhas. A regra dispararia por ruído estatístico.

Condição de dimensionamento: seja `N_J` o número de requisições na janela longa e `t` o limiar de razão de erro. Uma única falha dispara a regra se `1 / N_J > t`. Para exigir ao menos `k` falhas, é necessário `N_J >= k / t`. Se esse tráfego não ocorre na janela, a regra não discrimina sinal de acaso.

Estratégias, da menos para a mais invasiva:

1. **Gerar tráfego sintético** (sondas) como fonte de um SLI próprio de sonda, ou somado ao tráfego real em proporção máxima declarada (regra 9 de [11-indicadores-de-nivel-de-servico](./11-indicadores-de-nivel-de-servico.md)). Limitação: cobertura parcial, e sondas bem-sucedidas somadas ao mesmo SLI mascaram erros de usuários reais. Ver [15-monitoramento-sintetico-e-de-caixa-preta](./15-monitoramento-sintetico-e-de-caixa-preta.md).
2. **Agregar serviços** que compartilham domínio de falha (mesmo banco, mesma infraestrutura) em um SLO e um alerta comuns. Limitação: a queda total de um deles pode não parecer significativa no agregado.
3. **Alargar as janelas** e usar limiares por contagem mínima de eventos ruins além da razão (ex.: razão acima do limiar E ao menos `k` falhas na janela). Limitação: detecção mais lenta.
4. **Tornar o cliente mais resiliente** (novas tentativas com recuo exponencial e jitter, caminho alternativo que enfileira a requisição para depois). Isso converte falhas visíveis em eventos recuperáveis e aumenta o que o orçamento absorve.
5. **Reduzir a meta ou ampliar a janela do SLO.** É decisão de produto, pois muda a expectativa do usuário e a política de orçamento.

### Alvos extremos

- **Meta baixa (ex.: 90%).** Falha total por 1 h consome ~1,4% do orçamento de 30 dias, menos que os 2% da regra de página rápida: ela nunca dispara. Recalcule os parâmetros para a janela e a meta, aumentando a janela longa ou usando fração de orçamento menor.
- **Meta muito alta (ex.: 99,999%).** Falha total esgota o orçamento de 30 dias em cerca de 26 s, menos que o atraso típico de coleta e notificação. Alerta não salva o orçamento: reduza a probabilidade e o raio de uma falha total por projeto (implantação gradual com canário, isolamento por célula).

### SLO de latência

Trate latência como razão de eventos bons: `bons = requisições mais rápidas que o limite`. O erro é `1 - bons/total`, e todo o mecanismo de queima se aplica sem mudanças. Defina dois ou mais limites por classe (ex.: 90% abaixo de X e 99% abaixo de Y), cada um com sua meta e sua regra multijanela. Percentil calculado por agregação (média de percentis entre instâncias) não serve como SLI de alerta. Use contagem de requisições em faixas (histograma) para somar entre instâncias. Ver [11-indicadores-de-nivel-de-servico](./11-indicadores-de-nivel-de-servico.md).

### Alertas de causa remanescentes

O alerta por SLO cobre o sintoma. Alertas de causa só continuam se forem acionáveis e não redundantes:

- Causa que ameaça o usuário e o SLO ainda não captou (disco prestes a encher, certificado perto do vencimento, esgotamento de cota): manter, com antecedência suficiente para ação, como chamado ou página conforme o prazo.
- Causa que o sistema tolera (um nó de frota redundante fora, CPU alta sem lentidão): rebaixar a painel ou chamado.
- Alerta de causa que quase sempre dispara junto com a página por SLO sem acrescentar informação: remover ou transformar em contexto anexado à página.
- Alerta que nunca precedeu impacto e sempre foi silenciado: remover.

Processo de aposentadoria: rodar os dois em paralelo por pelo menos uma janela de SLO, comparar em quais incidentes cada um disparou e só então desligar os redundantes. Ver [13-principios-de-alertas](./13-principios-de-alertas.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço com tráfego contínuo e meta entre 99% e 99,99% | Use os parâmetros de partida (1 h/5 min a 14,4, 6 h/30 min a 6, 3 d/6 h a 1) | Recalcule por `T = fração * janela_SLO / J` |
| Falha total deve acordar em poucos minutos | Janela longa 1 h com taxa 14,4: ≈52 s de dados ruins na falha total, mais os atrasos de coleta, avaliação e notificação (com erro logo acima do limiar, até 1 h) | A regra de 6 h basta: ≈2 min de dados ruins na falha total, mais os mesmos atrasos |
| Chamado de queima lenta precisa se desfazer em até 2 h após a recuperação | Acrescente a regra de 1 dia/2 h a 3 (não detecta antes: `T × J` é o mesmo da de 3 dias) | Só a de 3 dias/6 h a 1, que já cobre queima de 3x a 5x no mesmo prazo |
| Poucas requisições por hora | Combine sintético, agregação de serviços, contagem mínima e janelas maiores | Se nada resolve, reavalie meta ou janela |
| `N_J < k / t` na janela longa | Não confie na razão sozinha; exija `k` falhas ou aumente a janela | Mantenha só razão |
| Meta menor que ~99% | Reajuste a fração de orçamento por página (para que a regra possa disparar) | Parâmetros de partida |
| Meta de cinco noves | Prevenção por projeto e canário, alerta só como complemento | Alerta de queima padrão |
| SLO de latência | Razão de requisições acima do limite sobre o total, mesma regra multijanela | Usar histograma, nunca média de percentis |
| Dois alertas disparam pelo mesmo incidente | Inibir o de menor severidade enquanto o maior estiver ativo | Notificar ambos só se roteados a equipes diferentes |
| Alerta de causa dispara sem acompanhar sintoma | Rebaixar para painel ou chamado | Manter como página só se a causa for iminente e irreversível |
| Picos curtos após lançamento ou esvaziamento de cache geram página | Aceitar duração curta (poucos minutos) na regra de página, pagando o atraso | Manter sem duração |

> Nota (posição minoritária): a fonte principal desaconselha qualquer cláusula de duração em alerta por SLO. Há equipes que mantêm duração curta (minutos) nas páginas e mais longa (cerca de uma hora) nos chamados para filtrar valores atípicos, aceitando o atraso. A posição dominante é evitar duração e deixar a janela curta fazer o papel de confirmação.

> Nota (posição minoritária): parte das ferramentas de mercado oferece só uma janela de alerta limitada (ex.: até 24 h) e valores de partida como 10x para rápida e 2x para lenta. Servem como ponto de partida quando a ferramenta não suporta janelas de dias, mas a combinação longa mais curta com taxas 14,4, 6 e 1 segue como referência.

## Checklist

**Ao planejar**

- [ ] SLI, meta e janela do SLO definidos e aprovados ([12-slo-e-error-budget](./12-slo-e-error-budget.md)).
- [ ] Fração de orçamento aceita por página e por chamado decidida e registrada.
- [ ] Limiares calculados pela fórmula, com tabela de taxa, janelas, orçamento consumido e tempo de detecção para falha total.
- [ ] Ponto de medição do SLI próximo ao usuário.
- [ ] Série de razão de erro por janela pré-calculada (5 min, 30 min, 1 h, 2 h, 6 h, 1 d, 3 d).
- [ ] Tráfego por janela comparado a `k / t` para cada regra. Serviço de baixo tráfego tem estratégia definida.
- [ ] Ausência de dados com regra própria, na janela curta, contra tráfego esperado declarado por serviço e classe.
- [ ] Inibição entre regras do mesmo SLO e roteamento por severidade definidos.
- [ ] Inventário dos alertas de causa existentes, cada um classificado como manter, rebaixar ou remover.
- [ ] Plano de execução paralela por uma janela de SLO antes de desligar alertas antigos.

**Ao revisar**

- [ ] Toda regra de página usa janela longa e curta combinadas.
- [ ] Existe cobertura de queima lenta (chamado) além da rápida.
- [ ] Regra não depende de duração mínima longa.
- [ ] Alerta traz SLO, taxa de queima, orçamento restante e runbook.
- [ ] Simulação retroativa mostrou páginas por mês aceitáveis e nenhum incidente grande sem página.
- [ ] Meta muito baixa ou muito alta recebeu tratamento específico.
- [ ] SLI de latência usa contagem em faixas, não média de percentis.
- [ ] Nenhum alerta de causa duplica página por SLO sem acrescentar informação.
- [ ] Parâmetros uniformes entre serviços ou exceção documentada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Dezenas de páginas por dia sem queda de orçamento visível | Trocar razão instantânea por regra de queima multijanela |
| Alerta continua disparado por horas após a recuperação | Adicionar janela curta (1/12 da longa) à regra |
| Incidentes longos de erro moderado sem nenhum alerta | Adicionar regra de queima lenta (chamado) |
| Falha intermitente (picos curtos e repetidos) nunca dispara | Remover duração mínima e usar janelas sobre razão |
| Uma falha isolada em serviço pequeno acorda o plantão | Exigir `k` falhas mínimas, alargar janela, agregar ou usar sintético |
| Parâmetros diferentes em cada serviço | Conjunto único de janelas e taxas, variando só meta e classe |
| Página tem só o texto "erro alto" | Anexar SLO, taxa, orçamento restante e runbook |
| Uma mesma queda gera de três a cinco notificações | Inibição por severidade no mesmo SLO |
| Regra de página nunca dispara em serviço de meta baixa | Recalcular fração de orçamento por regra para o seu alvo |
| Alertas de causa antigos mantidos "por segurança" e sempre silenciados | Comparar com páginas por SLO por uma janela e remover |
| Média de percentis entre instâncias como SLI de latência | Contar requisições por faixa e somar entre instâncias |
| Consulta de janela de 3 dias lenta e cara em cada avaliação | Séries pré-calculadas por janela |

## Exemplo agnóstico

Meta 99,9%, janela do SLO 30 dias (720 h), orçamento 0,001. Séries pré-calculadas `razao_erro[J]` por janela `J`:

```
razao_erro[J](servico, classe) =
    soma(eventos_ruins nos últimos J) / soma(eventos_totais nos últimos J)
    # total zero ou série ausente -> indefinida; comparação com indefinido é falsa

ORCAMENTO = 1 - META            # 0.001

# taxa limiar, janela longa, janela curta, severidade
REGRAS = [
  (14.4, 1h,  5m,  PAGINA),     # consome 14.4 * 1/720  = 2%
  ( 6.0, 6h,  30m, PAGINA),     # consome  6.0 * 6/720  = 5%
  ( 3.0, 1d,  2h,  CHAMADO),    # consome  3.0 * 24/720 = 10%
  ( 1.0, 3d,  6h,  CHAMADO),    # consome  1.0 * 72/720 = 10%
]

para cada (servico, classe) em CATALOGO:        # lista declarada, não as séries que existem
  # 1. ausência: uma vez por (servico, classe), na janela curta
  total_5m = soma(eventos_totais nos últimos 5m)
  se (total_5m ausente OU total_5m == 0)
     E trafego_esperado(servico, classe, agora) > 0:
       disparar(PAGINA, servico, classe, "sem tráfego medido: serviço, borda ou coleta fora")
  # trafego_esperado: piso por faixa de horário declarado no CATALOGO; sem valor declarado,
  # o catálogo é recusado na validação. Onde zero em 5 min é normal, o piso é 0 e a
  # cobertura vem de sonda (tópico 15) e do batimento da coleta (tópico 13).

  # 2. queima
  para cada (T, longa, curta, sev) em REGRAS:
    limiar = T * ORCAMENTO
    ruins_longa = soma(eventos_ruins nos últimos longa)
    se razao_erro[longa] > limiar
       E razao_erro[curta] > limiar
       E ruins_longa >= MIN_FALHAS:            # protege serviço de baixo tráfego
         disparar(sev, servico, classe,
                  taxa = razao_erro[longa] / ORCAMENTO,
                  orcamento_restante = ..., runbook = ...)

# inibição: se há PAGINA ativa para (servico, classe), CHAMADO é suprimido

# tempo de detecção em falha total (e = 1) da primeira regra
detecção = 1h * 14.4 * 0.001 / 1 = 51.8 s

# latência: o mesmo código com
#   eventos_ruins = requisições com duração > LIMITE_DA_CLASSE
#   eventos_totais = todas as requisições da classe
```

Cenários (meta 99,9%): falha total dispara a primeira regra em ~52 s. Erro constante de 1% (queima 10) fica abaixo do limiar da primeira regra (1,44%) e dispara a segunda (limiar 0,6%) em `6h × 6 × 0,001 / 0,01 = 3,6 h`, com ~5% do orçamento consumido. Erro constante de 0,3% (queima 3) dispara a regra de 3 dias/6 h em `72h × 1 × 0,001 / 0,003 = 24 h`, com 10% do orçamento consumido; a opcional de 1 dia/2 h dispara no mesmo instante só para queima acima de 3 e acrescenta apenas reinício mais rápido. Tráfego que cessa de repente deixa a razão indefinida: as regras de queima calam, e a de ausência dispara em cerca de 5 min. Reinício de processo não gera falso erro porque as contagens vêm de taxa por instância, com ajuste de reinício, somada depois.

## Referências

**Livros**

- Beyer, Murphy, Rensin, Kawahara, Thorne (eds.), *The Site Reliability Workbook*, cap. 5 "Alerting on SLOs" — https://sre.google/workbook/alerting-on-slos/ — embasa: critérios de precisão, revocação, tempo de detecção e de reinício, fórmulas de taxa de queima e orçamento consumido, evolução das seis abordagens, tabela 14,4/6/1, janela curta de 1/12, serviços de baixo tráfego, alvos extremos, SLO de latência e classes de requisição.
- Mesmo livro, sumário (publicado pela O'Reilly, 2018) — https://sre.google/workbook/table-of-contents/ — embasa: localização do capítulo 5 na parte de Fundamentos, junto de "Implementing SLOs" e "Monitoring".
- Alex Hidalgo, *Implementing Service Level Objectives*, cap. 8 (monitoramento e alertas) — https://www.oreilly.com/library/view/implementing-service-level/9781492076803/ch08.html — (não aberto: citado por conhecimento consolidado). Embasa: o alerta como ponto prático de uso do SLO e a ligação entre taxa de queima e política de orçamento; as regras deste tópico estão confirmadas pelo capítulo 5 do Workbook, aberto.

**Artigos/papers**

- Nenhum aberto neste tópico.

**Blogs**

- SoundCloud Backstage, "Alerting on SLOs like Pros" — https://developers.soundcloud.com/blog/alerting-on-slos — embasa: implementação das quatro regras (1 h/5 min a 14,4, 6 h/30 min a 6, 1 d/2 h a 3, 3 d/6 h a 1), medição na borda com tráfego real, sintoma para página e causa para chamado ou painel, uso de duração curta como filtro (posição minoritária), rótulo de roteamento e runbook por alerta.
- Grafana Labs, "How to implement multi-window, multi-burn-rate alerts with Grafana Cloud" — https://grafana.com/blog/how-to-implement-multi-window-multi-burn-rate-alerts-with-grafana-cloud?pg=blog — embasa: estrutura de duas condições em pares combinadas por OU, limiar igual à taxa vezes o orçamento, SLI de latência como razão sobre faixas de histograma, geração de regras por modelo para escala.

**Sites/guias de referência**

- Google Cloud, documentação "Alerting on your burn rate" — https://docs.cloud.google.com/stackdriver/docs/solutions/slo-monitoring/alerting-on-budget-burn-rate — embasa: definição normalizada de taxa de queima, queima rápida (janela de 1 a 2 h, limiar ~10x) e lenta (24 h, ~2x) como ponto de partida, sensibilidade das janelas curtas e do baixo tráfego.
