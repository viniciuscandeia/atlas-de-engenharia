---
assunto: componentes-comuns-de-produto
topico: conciliacao-financeira-e-reconhecimento-de-receita
resumo: "Como provar que o razão interno bate com o provedor de pagamento e o banco (conciliação em três pontas), tratar divergências, fechar períodos e reconhecer receita diferida de assinaturas."
quando_ler: "ao projetar a conciliação de pagamentos, o fechamento mensal, o cronograma de receita diferida ou a exportação contábil de um produto com cobrança e assinaturas"
relacionados: [componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas, componentes-comuns-de-produto/20-ciclo-de-vida-de-assinaturas, componentes-comuns-de-produto/21-faturamento-e-documentos-de-cobranca, componentes-comuns-de-produto/22-coleta-de-pagamentos-e-inadimplencia, componentes-comuns-de-produto/23-cobranca-por-uso-e-medicao, componentes-comuns-de-produto/27-correcao-manual-de-dados, integracao-e-legado, tempo-dinheiro-e-identificadores, engenharia-de-dados-e-analitica]
---
# Conciliação financeira e reconhecimento de receita

Este tópico fecha o ciclo de cobrança: cobrança, assinatura e razão registram o que o sistema acredita ter acontecido; a conciliação prova que isso coincide com o dinheiro real; o reconhecimento de receita converte o que foi cobrado em resultado contábil ao longo do tempo. O razão de partidas dobradas é tratado em [18-razao-contabil-de-partidas-dobradas](./18-razao-contabil-de-partidas-dobradas.md); assinaturas em [20-ciclo-de-vida-de-assinaturas](./20-ciclo-de-vida-de-assinaturas.md); faturas em [21-faturamento-e-documentos-de-cobranca](./21-faturamento-e-documentos-de-cobranca.md); coleta e disputas em [22-coleta-de-pagamentos-e-inadimplencia](./22-coleta-de-pagamentos-e-inadimplencia.md); uso medido em [23-cobranca-por-uso-e-medicao](./23-cobranca-por-uso-e-medicao.md).

Fora do escopo, com ponteiros: integração com APIs e arquivos de terceiros como técnica geral em [integracao-e-legado](../integracao-e-legado/); qualidade de dados em pipelines em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/); câmbio e arredondamento monetário em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/); normas contábeis em profundidade (aqui só o necessário para implementar).

## Conceitos

**Conciliação** é a comparação sistemática entre o que o sistema esperava que acontecesse (registros internos) e o que o mundo externo diz que aconteceu, com tratamento explícito de cada diferença. Compara-se movimento esperado com movimento real; o objetivo é confirmar que todo pagamento esperado ocorreu e que nenhum inesperado ocorreu.

**Três pontas.** Em produto com cobrança há três fontes independentes:

1. **Razão interno**: o que o produto registrou (cobranças, reembolsos, taxas estimadas, obrigações de repasse).
2. **Provedor de pagamento**: o que o provedor diz ter capturado, reembolsado, disputado, cobrado de taxa e repassado.
3. **Extrato bancário**: o dinheiro que de fato entrou ou saiu da conta.

Duas conciliações encadeadas cobrem as três: (A) razão × provedor, no nível da transação; (B) repasses do provedor × extrato bancário, no nível do depósito. Conciliação com apenas duas fontes (um passo) deixa de provar que o dinheiro chegou, ou que o provedor registrou o que o produto cobrou.

**Repasse líquido (payout).** O provedor agrupa muitas transações num único depósito: soma de capturas, menos reembolsos, disputas e taxas, em D+N. Uma linha de extrato corresponde a dezenas ou milhares de transações. O casamento é **muitos-para-um**: o conjunto de itens do relatório de liquidação deve somar exatamente ao depósito (equação de balanço: liquidado menos deduções igual ao valor repassado).

**Tipos de diferença:**

- **Diferença de tempo**: captura em um dia, liquidação em outro (inclusive em outro mês). Some sozinha; não é erro.
- **Registro ausente**: existe de um lado só.
- **Diferença de valor**: taxa, arredondamento, conversão, disputa não refletida.
- **Duplicidade**.

**Conta transitória (clearing/suspense).** Conta do razão que recebe valores em trânsito ou ainda sem dono e deve voltar a zero em regime estável. Saldo diferente de zero é o sinal observável de dinheiro não explicado; saldo antigo (envelhecido) é o sinal de problema persistente.

**Dinheiro sem dono.** Depósito no extrato sem expectativa interna correspondente. Fica em conta transitória com prazo e responsável até ser atribuído, devolvido ou baixado.

**Fechamento de período.** Marca um intervalo contábil como encerrado: nenhum lançamento novo pode ter data de competência dentro dele. Correções posteriores entram no período aberto como ajuste, com referência ao original.

**Receita diferida (passivo contratual).** Quando o cliente paga antes de receber o serviço (assinatura anual paga adiantado), o valor recebido é passivo, não receita. À medida que o serviço é prestado, o passivo é transferido para receita. Reconhecimento segue a prestação do serviço, não a emissão da fatura nem o recebimento do dinheiro.

**Modelo em cinco passos (padrão de contratos com clientes):** identificar o contrato; identificar as obrigações de desempenho; determinar o preço da transação; alocar o preço entre obrigações pelo valor de venda isolado; reconhecer a receita quando (ou conforme) cada obrigação é cumprida. Assinatura de software é obrigação cumprida ao longo do tempo, reconhecida de forma linear (pro rata temporis) no prazo; entregável distinto de implantação pode ser reconhecido em um ponto no tempo.

**Receita recorrente (MRR/ARR).** Métrica gerencial derivada do razão e das assinaturas: valor mensalizado dos contratos ativos. Não é receita contábil: não é reconhecimento, e não inclui itens únicos nem uso variável.

**Imutabilidade.** O razão é só de acréscimo. Correção é lançamento novo (estorno ou ajuste por diferença), nunca edição. Sem isso, conciliação e auditoria perdem sentido.

## Regras

1. **DEVE** conciliar em duas camadas encadeadas: razão × relatório do provedor por transação, e repasse do provedor × extrato bancário por depósito. Porque: cada camada falha por motivos diferentes e uma só não prova que o dinheiro chegou.
2. **DEVE** registrar a expectativa antes do evento externo (cobrança, repasse esperado, taxa estimada) no razão. Porque: sem expectativa, um depósito real não tem a que ser atribuído; "se não está no registro interno, não existe".
3. **DEVE** guardar, na criação de cada cobrança, uma referência determinística que o provedor devolve nos relatórios (identificador da transação do provedor e uma chave de correlação interna). Porque: casamento por chave exata resolve a maioria; heurística por valor e data é fallback.
4. **DEVE** ingerir relatórios do provedor de forma idempotente (chave natural do item, arquivo armazenado bruto, parser versionado) e normalizar para um evento canônico. Porque: relatórios são reentregues, corrigidos e têm formatos distintos; reprocessar não pode duplicar.
5. **DEVE** casar repasse líquido como muitos-para-um e verificar a equação de balanço: soma de capturas menos reembolsos, disputas e taxas igual ao depósito, em centavos inteiros. Porque: é a única prova de que o líquido recebido explica-se pelos itens.
6. **DEVE** lançar taxas do provedor no razão como despesa (ou redutora de receita, conforme a política) em conta própria, a partir do relatório do provedor, não de estimativa fixa. Porque: taxa estimada deixa resíduo permanente na transitória.
7. **DEVE** usar contas transitórias para valores em trânsito (capturado e ainda não repassado) e para diferenças não explicadas, com saldo monitorado, idade e responsável. Porque: o saldo residual é o detector de dinheiro sem dono.
8. **DEVE** tratar divergência por categoria (tempo, ausente, valor, duplicidade) com fila, responsável e prazo de resolução. Porque: exceção sem dono acumula até o fechamento do mês.
9. **DEVE** resolver divergência sem explicação por lançamento explícito: atribuição quando a causa é achada; baixa para conta de ajuste/perda por conciliação, com aprovação acima de limite, motivo e evidência, quando não é. Nunca por edição do registro original. Porque: preserva trilha de auditoria e mantém o razão balanceado.
10. **DEVE** tolerar diferença de tempo: item pendente no fim do período aparece como "em trânsito" e conciliado no período seguinte, não como erro. Porque: captura no dia 30 pode liquidar no dia 2.
11. **DEVE** bloquear lançamentos com data de competência em período fechado, na camada que grava o razão (não só na interface). Porque: relatórios já entregues e exportados não podem mudar silenciosamente.
12. **DEVE** exigir, para fechar um período, que as conciliações obrigatórias estejam concluídas ou com exceções documentadas e que o saldo das transitórias esteja explicado. Porque: fechar sobre dados não conciliados congela o erro.
13. **DEVE** corrigir erro em período fechado com ajuste datado no período aberto, referenciando o lançamento original; reabertura de período só com permissão especial, auditada e com janela curta. Porque: mantém imutabilidade e rastreabilidade.
14. **DEVE** gerar o cronograma de reconhecimento a partir do contrato/assinatura (valor, início, fim, obrigações) e produzir lançamentos periódicos determinísticos e idempotentes (débito em receita diferida, crédito em receita). Porque: reexecutar o job do mês não pode duplicar receita.
15. **DEVE** tratar eventos que alteram a assinatura (upgrade, downgrade, cancelamento, reembolso, pausa) como modificações classificadas: novo contrato separado, ajuste prospectivo ou ajuste cumulativo com data. Porque: a classificação define se o passado é tocado.
16. **DEVE** reconciliar mensalmente o subledger de receita diferida com o saldo da conta correspondente do razão geral (roll-forward: saldo inicial + faturado − reconhecido ± ajustes = saldo final). Porque: erro de cronograma se acumula todo mês.
17. **DEVERIA** rodar a conciliação diariamente para o que chega diariamente (relatórios do provedor, extrato), e o fechamento contábil mensalmente. Porque: descobrir divergência no dia seguinte é barato; no fim do mês é caro.
18. **DEVERIA** automatizar em camadas: casamento exato → regras com tolerância (janela de dias, arredondamento) → sugestão assistida com pontuação → fila humana. Auto-aprovar apenas itens de baixo valor e alta confiança. Porque: reduz fila sem aceitar casamento duvidoso em valor alto.
19. **DEVERIA** medir cada fluxo de dinheiro em três dimensões: compensação (transitória zerou?), pontualidade (dados chegaram no prazo?) e completude (todo evento da origem existe no razão?). Porque: separa "dinheiro sumiu" de "dado atrasou".
20. **DEVERIA** derivar MRR/ARR e relatórios de receita do razão e das assinaturas (fonte única), não de planilhas paralelas, e conciliar a métrica com o cronograma. Porque: duas fontes divergem.
21. **DEVERIA** exportar ao sistema contábil lançamentos agregados por período, conta, centro e moeda, com identificador de lote e idempotência, após o fechamento do período. Porque: o sistema contábil não deve receber o mesmo período duas vezes nem receber período ainda mutável.
22. **EVITAR** estimar taxas, repasses ou liquidações por fórmula fixa em vez de lançar o que o relatório informa. Porque: o resíduo vira ruído permanente.
23. **EVITAR** "plugs" (lançamento de diferença direto em receita para fechar o saldo). Porque: esconde defeito e contamina o resultado.
24. **EVITAR** reconhecer receita na emissão da fatura ou no recebimento quando o serviço é prestado ao longo do tempo. Porque: antecipa resultado e falha em auditoria.
25. **EVITAR** apagar ou editar lançamento conciliado ou em período fechado. Porque: invalida conciliações e relatórios entregues.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Item do provedor tem a referência interna | Casamento exato por referência, depois confirme valor e moeda | Regra com tolerância (valor, janela de dias, cliente); sem match, fila |
| Depósito do banco agrupa vários itens | Casamento muitos-para-um via relatório de liquidação; verifique a equação de balanço | Se o provedor não oferece relatório de itens por repasse, trate como risco alto: concilie só saldo e exija o relatório |
| Diferença de tempo dentro da janela esperada | Mantenha em trânsito (transitória) e concilie no período seguinte | Fora da janela: abra exceção "atrasado" com dono |
| Diferença de valor pequena e recorrente por arredondamento | Conta de ajuste de arredondamento com limite por item e por período | Acima do limite: exceção com aprovação |
| Depósito sem expectativa | Conta transitória de não identificado, com prazo de investigação | Passado o prazo: devolver ao remetente ou baixar com aprovação e evidência |
| Item do provedor sem registro interno | Investigar processo de origem (evento perdido); lançar o evento faltante por correção auditada | Se a origem é externa e legítima (ex.: disputa aberta pelo emissor), criar o lançamento da disputa |
| Duplicidade | Estorne a cópia por lançamento reverso e proteja a ingestão com chave natural | Se ambos reais, manter e registrar |
| Erro em período aberto | Ajuste (reversão ou diferença) com referência | Erro em período fechado: ajuste no período aberto; reabrir só com permissão, auditoria e janela curta |
| Ajuste de lançamento: preservar o histórico com poucos lançamentos | Ajuste por diferença | Mais simples e auditável: reversão total e relançamento |
| Assinatura paga por período adiantado | Passivo diferido no recebimento/faturamento; reconhecimento linear por dia ou por mês | Pagamento posterior ao serviço: receita a receber e receita reconhecida no serviço |
| Upgrade/adição de itens distintos a preço de tabela | Novo contrato separado, cronograma novo | Não é contrato separado: o teste são os serviços **restantes**. Distintos dos já prestados (caso comum da assinatura prestada ao longo do tempo, inclusive downgrade e adição abaixo da tabela): ajuste prospectivo. Não distintos (obrigação única já iniciada, como implantação em andamento): ajuste cumulativo na data |
| Cancelamento com reembolso parcial | Baixe o diferido restante contra o reembolso (passivo de reembolso), sem tocar na receita dos períodos já prestados | Sem reembolso: reconheça o saldo restante conforme a política contratual |
| Pacote com várias obrigações (assinatura, implantação, suporte) | Aloque o preço pelo valor de venda isolado de cada uma; reconheça cada uma conforme seu padrão | Se interdependentes e documentado, trate como uma obrigação |
| Uso variável | Reconheça conforme o uso ocorre, após medição fechada (ver [23-cobranca-por-uso-e-medicao](./23-cobranca-por-uso-e-medicao.md)) | Mínimo contratado: reconheça o mínimo ao longo do prazo e o excedente no uso |
| Prazo do contrato maior que 12 meses | Separe passivo circulante e não circulante e recalcule a cada modificação | Até 12 meses: tudo circulante |
| Volume baixo e poucos provedores | Casamento exato + fila manual com relatório diário | Volume alto: camadas automáticas e limiares de auto-aprovação |

> Nota (posição minoritária): parte das práticas sustenta que a conciliação pode ser só de saldo (diferença líquida diária entre razão e banco) em operações pequenas. A posição dominante em sistemas de pagamento é conciliar por item, porque diferenças de sinal oposto se anulam num saldo e escondem erros.

> Nota (posição minoritária): o ajuste por diferença é mais econômico em lançamentos, mas há quem prefira apenas reversão total + relançamento pela simplicidade de auditoria. Adote reversão total quando o time não tiver maturidade para provar o ajuste por diferença.

> Nota (limite do tópico): classificação de modificação contratual, alocação por valor de venda isolado e política de reembolso são decisões contábeis da empresa, validadas com a contabilidade e o auditor. O sistema implementa a política escolhida; não a inventa.

## Checklist

**Ao planejar**

- [ ] Listadas todas as fontes externas (provedores, bancos, meios de pagamento) e, para cada uma, formato, frequência e atraso típico de liquidação.
- [ ] Definida a referência determinística gravada em cada cobrança e devolvida pelo provedor.
- [ ] Definidas as contas transitórias (em trânsito, não identificado, diferença de taxa, arredondamento) com dono, limite e prazo.
- [ ] Definido o evento canônico do provedor e o parser versionado com armazenamento do arquivo bruto.
- [ ] Definidas categorias de exceção, fila, responsável, prazo e limites de auto-aprovação.
- [ ] Definido o calendário de fechamento (quem fecha, pré-requisitos, quando) e o mecanismo de bloqueio por data de competência.
- [ ] Definida a política de correção em período fechado (ajuste no período aberto; reabertura com auditoria).
- [ ] Definido o cronograma de reconhecimento por tipo de produto (linear por dia ou por mês, ponto no tempo, uso) e a classificação das modificações.
- [ ] Definido o roll-forward do diferido e sua conciliação com o razão geral.
- [ ] Definido o formato e o momento da exportação contábil, com idempotência por lote.
- [ ] Definido o que MRR/ARR inclui e exclui, e a fonte única.

**Ao revisar**

- [ ] Reprocessar o mesmo relatório do provedor não cria itens nem lançamentos duplicados.
- [ ] Todo repasse tem a lista de itens e a equação de balanço fecha em centavos inteiros.
- [ ] Saldo das contas transitórias é zero em regime estável; saldos antigos geram alerta.
- [ ] Nenhuma baixa de diferença é feita por edição, sem motivo, evidência e aprovação.
- [ ] Gravar com data de competência em período fechado falha na camada do razão.
- [ ] Executar o job de reconhecimento duas vezes no mesmo mês gera os mesmos lançamentos, uma vez.
- [ ] Cancelamento, upgrade e reembolso de assinatura anual produzem os lançamentos esperados e o diferido restante bate.
- [ ] Roll-forward do diferido fecha com o razão geral.
- [ ] Exportação contábil não envia período aberto e não reenvia período já exportado.
- [ ] Há teste com diferença de tempo na virada do mês e com depósito sem dono.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Conciliação só de saldo diário | Conciliar por item e por repasse; saldo é verificação adicional |
| Taxa do provedor lançada por percentual fixo; resíduo constante na transitória | Lançar taxa do relatório de liquidação |
| Conta de "diversos" ou receita absorvendo diferenças para fechar | Contas transitórias nomeadas, com dono e prazo; baixa só com aprovação |
| Equipe corrige divergência editando o registro original | Ajuste por lançamento referenciado |
| Fila de exceções cresce até o fechamento | Dono, prazo e conciliação diária |
| Receita igual ao valor faturado no mês do pagamento anual | Passivo diferido e reconhecimento linear |
| Job de reconhecimento sem idempotência (receita duplicada ao reexecutar) | Chave por assinatura, período e obrigação; unique constraint no lançamento |
| Período "fechado" apenas na interface | Bloqueio no serviço que grava o razão |
| Reabrir período para qualquer correção | Ajuste no período aberto; reabertura excepcional e auditada |
| MRR calculado por planilha própria divergente do razão | Derivar do razão e das assinaturas |
| Parser do provedor quebra silenciosamente em mudança de formato | Validar totais do arquivo e alertar por contagem e soma divergentes |
| Casamento por valor e data apenas, aceitando o primeiro candidato | Exigir referência; sem ela, pontuar e enviar à fila |
| Depósitos sem dono ficam anos na transitória | Prazo, devolução ou baixa com aprovação |
| Evento de origem perdido descoberto só pelo extrato | Verificação de completude entre produtor e razão |

## Exemplo agnóstico

Esquema neutro (SQL padrão simplificado; valores em unidade menor, inteiros).

```sql
-- Itens normalizados do relatório do provedor
provider_item(id, provider_ref, kind, amount, currency, occurred_on,
              settled_on, payout_id, source_file_id, UNIQUE(provider_ref, kind))
-- kind: capture | refund | dispute | fee | adjustment

provider_payout(id, expected_amount, currency, expected_on, bank_txn_id NULL)
bank_txn(id, amount, currency, booked_on, reference, matched_payout_id NULL)

recon_match(id, left_type, left_id, right_type, right_id, method, confidence,
            matched_at, matched_by)          -- exact | rule | assisted | manual
recon_exception(id, category, ref_type, ref_id, amount, opened_on, owner, due_on, status)
-- category: timing | missing | amount | duplicate | unidentified

period(id, starts_on, ends_on, status)        -- open | closed
```

Camada A (razão × provedor):

```
para cada provider_item i (capture/refund/dispute):
    e = razao.buscar_expectativa(i.provider_ref)
    se e existe e e.amount == i.amount e e.currency == i.currency:
        gravar recon_match(exact)
    senão se e existe:
        abrir recon_exception(category='amount', ...)
    senão:
        abrir recon_exception(category='missing', ...)
para cada fee: lançar no razão (despesa de taxa / transitória de taxa)

# sentido inverso: o que o razão tem e o provedor não
para cada expectativa e do razão sem recon_match e sem exceção aberta,
        mais velha que a janela de liquidação do meio de pagamento:
    abrir recon_exception(category='missing', ref = e, ...)      # produto liberado sem dinheiro
```

Camada B (repasse × banco):

```
para cada provider_payout p:
    itens = provider_item onde payout_id = p.id
    liquido = soma(capture) - soma(refund) - soma(dispute) - soma(fee) + soma(adjustment)
    se liquido != p.expected_amount: abrir exceção 'amount' (repasse inconsistente)
    b = bank_txn onde amount = p.expected_amount e reference casa com p.id
    se b existe: gravar match(payout, bank_txn)
    senão se hoje > p.expected_on + tolerancia: exceção 'timing'/'missing'
para cada bank_txn sem match: lançar em transitória 'não identificado' + exceção 'unidentified'
```

Lançamentos típicos (partidas dobradas):

```
fatura emitida:              D Contas a receber            C Receita ou Receita diferida
cobrança capturada:          D Recebível do provedor       C Contas a receber
taxa do provedor (relatório): D Despesa de taxas            C Recebível do provedor
repasse conciliado ao banco: D Caixa no banco              C Recebível do provedor
depósito sem expectativa:    D Caixa no banco              C Transitória não identificada
```

Receita diferida de assinatura anual de 12.000 (por mês, 1.000):

```
na emissão da fatura:         D Contas a receber             12.000  C Receita diferida   12.000
na captura do pagamento:      D Recebível do provedor        12.000  C Contas a receber    12.000
mês 1..12, job idempotente:   D Receita diferida              1.000  C Receita            1.000
                              (chave: assinatura, obrigação, mês)
cancelamento no fim do mês 4 com reembolso do restante (nota de crédito; meses 1 a 4 não mudam):
                              D Receita diferida              8.000  C Saldo credor do cliente (reembolso a pagar)  8.000
```

Bloqueio de período e fechamento:

```
funcao gravar_lancamento(l):
    em transação:
        p = period onde l.competencia entre starts_on e ends_on, com trava compartilhada
        se p.status == 'closed': rejeitar("período fechado; lance ajuste no período aberto")
        gravar(l)

funcao fechar_periodo(p):
    em transação:
        travar p em modo exclusivo      -- espera as gravações em curso; as próximas veem 'closed'
        exigir exceções críticas do período = 0 ou documentadas
        exigir saldo das transitórias explicado
        exigir roll-forward do diferido == saldo do razão geral
        p.status = 'closed'
        gravar evento de saída 'período fechado'
    exportar_contabil(p)            -- disparado pelo evento; lote idempotente
```

## Referências

**Livros**

- Martin Fowler, *Analysis Patterns: Reusable Object Models*, cap. 6 (Inventory and Accounting) — https://martinfowler.com/books/ap.html — embasa: padrões de conta, lançamento e posting no domínio contábil (acesso apenas à página do livro; o texto detalhado foi lido no artigo abaixo).
- Mike Piper, *Accounting Made Simple* (não aberto: citado por conhecimento consolidado), caps. sobre receita diferida e lançamentos de ajuste — embasa: débito/crédito, passivo de receita recebida adiantada; confirmado por Numeric e Accounting Coach (abaixo).

**Artigos/papers**

- Martin Fowler, "Patterns for Accounting" — https://www.martinfowler.com/eaaDev/AccountingNarrative.html — embasa: conta, lançamento, transação, lançamento orientado a eventos, imutabilidade e ajustes por substituição, reversão e diferença.
- Stripe, "Automated reconciliation: matching, exceptions, and faster closes" — https://stripe.com/resources/more/automated-reconciliation — embasa: casamento em camadas, muitos-para-um, diferença de tempo, categorias de exceção, limiares de auto-aprovação, reconciliação diária.

**Blogs**

- Stripe Engineering, "Ledger: Stripe's system for tracking and validating money movement" — https://stripe.dev/blog/ledger-stripe-system-for-tracking-and-validating-money-movement — embasa: razão imutável, contas de compensação (clearing) com saldo zero, completude, pontualidade, alertas por saldo envelhecido, explicabilidade.
- Uber Engineering, "Uber's advanced settlement accounting system" — https://www.uber.com/blog/ubers-advanced-settlement-accounting-system — embasa: ingestão e normalização de relatórios do provedor, referência determinística, equação de balanço do repasse, fila de falhas com reprocesso, motor de regras contábeis.
- Modern Treasury Journal, "The different types of reconciliation" — https://www.moderntreasury.com/journal/the-different-types-of-reconciliation — embasa: reconciliação de um passo e multi-passo, esperado × real.
- Modern Treasury Journal, "Recon diaries, entry 1: cash reconciliation explained" — https://www.moderntreasury.com/journal/recon-diaries-entry-1-cash-reconciliation-explained — embasa: registrar a expectativa antes do pagamento; depósito sem expectativa como pagamento não atribuível.
- Numeric, "Revenue recognition for SaaS" — https://www.numeric.io/blog/revenue-recognition-saas — embasa: cinco passos aplicados a SaaS, diferido anual, roll-forward do diferido, separação circulante e não circulante.

**Sites/guias de referência**

- *Pronunciamento Técnico CPC 47, Receita de Contrato com Cliente*, itens 20 e 21 (texto anexo à Resolução 116/2022) — https://www.normasbrasil.com.br/norma/resolucao-116-2022_431769.html — embasa: modificação que não é contrato separado é prospectiva quando os bens ou serviços restantes são distintos dos já transferidos, e cumulativa quando formam uma única obrigação parcialmente satisfeita.
- Resultados de pesquisa sobre o modelo de cinco passos de contratos com clientes (IFRS 15 / ASC 606) foram vistos apenas por meio do guia da Numeric acima; os textos oficiais da IFRS Foundation e da FASB não foram abertos. Validar políticas contábeis com a contabilidade e o auditor.
