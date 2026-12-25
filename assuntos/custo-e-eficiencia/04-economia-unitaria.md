---
assunto: custo-e-eficiencia
topico: 04-economia-unitaria
resumo: "Como expressar custo por unidade de valor de negócio (requisição, transação, usuário, cliente, funcionalidade), construir a métrica a partir de dados de custo e uso, ler a curva e ligá-la a margem e preço."
quando_ler: "ao definir metas de custo de um sistema, ao precificar um produto, ao investigar custo total crescente ou ao decidir se uma arquitetura escala economicamente"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/03-modelagem-e-previsao-de-custo, custo-e-eficiencia/05-alocacao-e-atribuicao-de-custo, custo-e-eficiencia/06-visibilidade-orcamentos-e-anomalias-de-custo, custo-e-eficiencia/11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo, custo-e-eficiencia/15-padroes-de-arquitetura-orientada-a-custo, custo-e-eficiencia/18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia, multi-tenancy]
---
# Economia unitária e métricas de custo

## Conceitos

**Economia unitária** é o cálculo do custo de uma unidade de negócio, para mostrar o valor que o gasto em infraestrutura produz. O custo total responde "quanto gastamos"; o custo unitário responde "quanto custa entregar uma unidade de valor" e, comparado à receita por unidade, "ganhamos ou perdemos dinheiro em cada uma".

Vocabulário:

- **Unidade (métrica de negócio):** a atividade valiosa que se conta: requisição atendida, transação concluída, pedido, usuário ativo, cliente (tenant), documento processado, funcionalidade usada.
- **Custo unitário:** soma dos custos atribuídos a uma unidade. `custo_unitário = custo_atribuído_no_período / unidades_no_período`. Dividir todo o custo por todas as unidades dá o custo **médio** por unidade, totalmente carregado. O custo **marginal**, que decide se vale crescer, é o custo variável da unidade adicional mais o degrau de capacidade que ela provoca (ver [01](./01-fundamentos-de-custo-como-requisito-de-arquitetura.md)).
- **Custo de servir (cost to serve):** custo total para atender um cliente ou segmento: infraestrutura de execução, armazenamento, rede, serviços de terceiros, licenças e, quando o escopo permitir, suporte e operação.
- **Margem bruta:** `(receita − custo dos bens vendidos) / receita`. Em software, a infraestrutura de produção é a maior parte do custo dos bens vendidos. O custo unitário é o numerador de margem em nível de unidade: `margem_unitária = receita_por_unidade − custo_por_unidade`.
- **Piso de preço:** o custo unitário define o menor preço que não gera prejuízo por unidade.
- **Custo fixo vs. variável:** parte do custo não depende do volume (base mínima, ambientes não produtivos, plataforma compartilhada); parte escala com a carga. O custo unitário cai quando o volume dilui o fixo e sobe quando o variável tem retorno decrescente. Separar as duas partes é pré-condição para ler a curva.
- **Métrica de eficiência:** razão entre recurso pago e recurso usado ou entre custo e unidade técnica (utilização, custo por núcleo-hora, custo por byte armazenado). Mede a engenharia. A métrica de valor (custo por transação, por cliente) mede o negócio. As duas se complementam.

Por que existe: custo total crescente é ambíguo. Se o gasto sobe 40% e o volume sobe 60%, a arquitetura melhorou; se o volume sobe 10%, há desperdício. Sem o denominador de negócio, otimiza-se o número errado (cortar gasto em vez de aumentar valor por unidade monetária). A escala também pode deteriorar a margem: a margem bruta de empresas de software é sensível à fatia da infraestrutura no custo da receita, e esse peso cresce com a escala e a desaceleração do crescimento.

O custo unitário é um requisito de arquitetura mensurável: transforma a restrição "custo" (ver [01-fundamentos](./01-fundamentos-de-custo-como-requisito-de-arquitetura.md)) em meta com unidade de negócio, e alimenta a previsão ([03-modelagem](./03-modelagem-e-previsao-de-custo.md)).

## Regras

1. **DEVE** alinhar a unidade à dimensão pela qual o produto gera receita (pedido, assento, transação, volume). Porque: se custo e receita crescem em dimensões diferentes, a margem se deteriora sem que nenhuma métrica avise.
2. **DEVE** escolher a unidade como a que melhor correlaciona com o custo variável do sistema e que o negócio entende e controla. Porque: unidade sem correlação com custo gera métrica ruidosa; unidade sem significado de negócio não vira meta.
3. **DEVE** definir por escrito o escopo do custo unitário (quais custos entram, quais ficam fora, como o compartilhado é rateado) antes de acompanhar a série. Porque: escopo incompleto distorce o número e escopo que muda a cada mês invalida a tendência.
4. **DEVE** capturar uso por unidade na aplicação (contagem de eventos, tempo de execução, identificador de cliente ou de funcionalidade), em um repositório único e consistente. Porque: sem telemetria de uso não há denominador nem chave de rateio.
5. **DEVE** ratear custo compartilhado por um direcionador de consumo mensurável (requisições, CPU consumida, bytes, linhas), nunca por divisão igualitária quando o consumo é desigual. Porque: divisão igual penaliza clientes pequenos e esconde os grandes. O mecanismo de alocação está em [05-alocacao](./05-alocacao-e-atribuicao-de-custo.md).
6. **DEVE** separar custo fixo de variável e registrar o custo ocioso (capacidade paga e não usada) como linha própria. Porque: ocioso diluído no custo unitário esconde desperdício e distorce a margem por cliente.
7. **DEVE** tratar o custo não mapeável a nenhuma unidade de forma explícita: distribuir proporcionalmente ao uso conhecido ou mantê-lo como sobrecarga a minimizar separadamente. Porque: sempre sobra uso sem dono; ignorá-lo faz a soma das unidades não bater com a fatura.
8. **DEVE** reconciliar a soma do custo atribuído com o custo total do período (tolerância declarada). Porque: métrica que não fecha com o financeiro perde credibilidade.
9. **DEVE** acompanhar o custo unitário como série temporal com a mesma periodicidade da fatura, e comparar sempre contra a série de unidades. Porque: a tendência, não o valor pontual, revela saúde da arquitetura.
10. **DEVERIA** acompanhar poucas métricas: uma métrica de valor principal por produto, mais 3 a 5 de eficiência (utilização, custo por unidade técnica, fração ociosa, cobertura de compromisso). Porque: muitas métricas diluem a atenção e as metas se contradizem.
11. **DEVERIA** definir meta como redução ou teto de custo unitário a partir de uma linha de base histórica (por exemplo, queda de X% em um trimestre), e não como teto de gasto absoluto. Porque: teto absoluto pune o crescimento saudável.
12. **DEVERIA** calcular margem por cliente, por plano e por funcionalidade quando houver preço diferenciado. Porque: o plano mais caro não é necessariamente o mais lucrativo; só o custo por segmento mostra.
13. **DEVERIA** ampliar o escopo gradualmente: começar com custo de nuvem, depois licenças de terceiros, taxas de pagamento, custo operacional e mão de obra. Porque: perfeccionismo inicial paralisa; escopo incompleto, porém declarado, já orienta decisão.
14. **DEVERIA** publicar o custo unitário no mesmo painel dos indicadores de produto e de receita. Porque: custo só influencia decisão quando aparece onde ela é tomada.
15. **EVITAR** reduzir gasto total como objetivo. Porque: pode destruir valor; gasto subindo com custo unitário estável ou caindo é crescimento saudável.
16. **EVITAR** eliminar oferta ou cliente com margem baixa antes de tentar reduzir o custo unitário. Porque: o problema pode ser de arquitetura ou de preço, não de demanda.
17. **EVITAR** usar média global onde a distribuição é assimétrica. Porque: poucos clientes ou funcionalidades costumam concentrar a maior parte do custo; a média esconde esse viés. Use percentis e distribuição por segmento.
18. **EVITAR** tratar a métrica como exata. Porque: rateio é aproximação; precisão falsa leva a decisões de preço frágeis. Declare o erro esperado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O produto cobra por volume de operações | Unidade = operação (transação, pedido, requisição de negócio) | Veja as linhas seguintes |
| O produto cobra por assento ou por usuário | Unidade = usuário ativo no período; complemente com custo por tenant | Considere custo por cliente |
| Há multi-tenancy com planos e a receita é por cliente | Unidade principal = cliente (tenant); derive custo por usuário e por operação dentro dele | Unidade = operação |
| A requisição técnica não é uma unidade de valor (chamadas internas, polling, retentativas) | Use a unidade de negócio, não a requisição de infraestrutura; reporte a razão chamadas por unidade como métrica de eficiência | Requisição pode ser a unidade quando é o item cobrado |
| Duas unidades candidatas | Escolha a de maior correlação com o custo variável (regressão custo × unidade) e a mais próxima do preço | Mantenha as duas, uma principal e uma de apoio |
| Quase todo o custo está em poucos serviços | Instrumente consumo apenas neles | Instrumente o conjunto inteiro por etapas |
| Existe identificador de cliente em cada requisição | Rateie por consumo medido (eventos, CPU, bytes) | Use proxy: contagem de chamadas, armazenamento, linhas; declare o erro |
| Recurso é compartilhado e o consumo por cliente é desconhecido | Rateio proporcional a um proxy correlacionado | Mantenha como sobrecarga explícita, fora do custo unitário direto |
| Custo unitário cai com o volume | Escala saudável: preserve; confirme que o fixo está diluindo, não que há ociosidade crescente | Veja linhas seguintes |
| Custo unitário estável com o volume crescendo | Custo majoritariamente variável e linear; avalie ganhos de escala (compromisso de capacidade, ajuste de tamanho, cache) | — |
| Custo unitário sobe com o volume | Arquitetura com retorno decrescente: gargalo, consulta sem limite, amplificação de dados, custo por cliente crescendo com o histórico acumulado; priorize investigação ([11-retorno](./11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo.md)) | — |
| Custo unitário > preço unitário | Corrija preço, plano ou arquitetura; trate como incidente de negócio | Margem positiva: acompanhe a tendência |
| Margem de um segmento é baixa | Primeiro reduza custo unitário (armazenamento mais barato, lotes em capacidade interrompível, limites de uso); depois ajuste preço | Só então descontinue |
| Existe oferta gratuita | Calcule custo unitário × uso médio do usuário gratuito e trate como custo de aquisição | Sem oferta gratuita, ignore |
| O custo envolve IA generativa | Aplique o mesmo método, mas veja [ia-como-componente](../ia-como-componente/) | — |
| A empresa está no início da prática | Comece por métricas de eficiência sob controle da engenharia (utilização, custo por núcleo-hora) e adicione valor de negócio depois | Prática madura: metas de custo unitário por produto no planejamento |

> Nota (posição minoritária): parte dos autores defende que, a partir de certa escala e com carga estável, o custo de nuvem pública compromete a margem a ponto de justificar repatriar parte das cargas (estimativas citadas: um terço a metade do custo em infraestrutura própria, com ressalvas de que são estimativas direcionais de 2021). A posição dominante nas práticas de gestão financeira é primeiro medir custo unitário e otimizar (compromisso, dimensionamento, arquitetura) e só então comparar modelos; a economia unitária é o instrumento dessa comparação ([14-economia-de-modelos](./14-economia-de-modelos-de-execucao-e-servicos-gerenciados.md)).

## Checklist

**Ao planejar**

- [ ] Qual é a dimensão de receita do produto e a unidade escolhida está alinhada a ela?
- [ ] A unidade correlaciona com o custo variável (verificado com dados, não presumido)?
- [ ] O escopo do custo está documentado (incluídos, excluídos, rateio de compartilhados)?
- [ ] Há telemetria de uso por unidade e por cliente, gravada em repositório único?
- [ ] Custo fixo, variável e ocioso estão separados no modelo?
- [ ] A soma dos custos atribuídos reconcilia com o custo total?
- [ ] Existe meta de custo unitário (linha de base + redução ou teto) e dono responsável?
- [ ] O custo unitário está no modelo de previsão ([03-modelagem](./03-modelagem-e-previsao-de-custo.md)) e no desenho de preço?
- [ ] O custo unitário-alvo foi comparado ao preço antes da decisão de arquitetura?

**Ao revisar**

- [ ] A curva custo unitário × volume foi lida: caindo, estável ou subindo? Para cada caso há explicação?
- [ ] Custo total subiu junto com unidade? Se subiu mais, onde está a diferença?
- [ ] A margem por cliente, plano e funcionalidade foi recalculada neste ciclo?
- [ ] Os clientes ou funcionalidades no topo da distribuição de custo foram examinados?
- [ ] A parcela de custo sem unidade (sobrecarga) está dentro do limite aceito e acompanhada?
- [ ] O escopo mudou entre períodos? Se mudou, a série foi recalculada retroativamente?
- [ ] Alertas de variação de custo unitário existem ([06-visibilidade](./06-visibilidade-orcamentos-e-anomalias-de-custo.md))?
- [ ] As métricas de eficiência (utilização, fração ociosa, custo por unidade técnica) têm tendência acompanhada?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Apenas custo total é reportado | Dividir por unidades de negócio e publicar a série |
| Unidade é requisição técnica sem significado de negócio | Trocar por unidade de valor; manter requisições por unidade como métrica de eficiência |
| Rateio por divisão igual entre clientes | Direcionador de consumo mensurável |
| Soma dos custos atribuídos não fecha com a fatura | Rotular a diferença como sobrecarga, reconciliar mensalmente |
| Custo unitário calculado uma vez, sem série | Automatizar cálculo e armazenar histórico |
| Escopo muda a cada relatório | Congelar definição versionada; recalcular histórico quando mudar |
| Meta de gasto absoluto em produto em crescimento | Meta de custo unitário |
| Cliente grande com margem negativa descoberto só na renovação | Margem por cliente mensal, com alerta |
| Plano caro presumido lucrativo | Medir custo por plano e comparar com preço |
| Ociosidade somada ao custo unitário sem destaque | Linha separada de ocioso, com meta própria |
| Corte de oferta com margem baixa sem investigação | Investigar arquitetura e preço primeiro |
| Dados de uso e de custo em ferramentas sem chave comum | Definir chave de junção (tenant, serviço, período) e normalizar |
| Média única esconde cauda longa de custo | Reportar percentis e concentração (top N clientes) |
| Painel de custo que só a engenharia vê | Levar a métrica ao painel de produto e finanças |
| Custo unitário sobe e a causa é atribuída a "escala" sem teste | Segmentar por componente e funcionalidade até localizar o gargalo |

## Exemplo agnóstico

Pseudocódigo para custo unitário por cliente e por operação, com recurso compartilhado, ocioso e sobrecarga explícitos.

```
# Entradas do período (mês)
custo_linhas[]      : {recurso, tipo (direto_cliente | compartilhado | fixo_plataforma), cliente?, valor}
                      # valor = custo amortizado do período: compromisso e pagamento adiantado
                      # distribuídos pelo prazo, não o desembolso do mês
uso_eventos[]       : {cliente?, funcionalidade, operações, cpu_ms, bytes_armazenados, bytes_saida}
capacidade_paga[]   : por recurso, na unidade do direcionador (ausente se a cobrança já é por uso)
preço_cliente[]     : {cliente, plano, receita_mensal}

# 1. Direcionador por recurso compartilhado
direcionador = {
  "computação": cpu_ms,
  "armazenamento": bytes_armazenados,
  "rede": bytes_saida,
  "fila e banco": operações        # proxy declarado
}

# 2. Custo direto e rateio
custo_cliente = zeros; sobrecarga = 0; ocioso = 0
para cada linha com tipo == "direto_cliente":
    custo_cliente[linha.cliente] += linha.valor
para cada linha com tipo == "compartilhado":
    dir       = direcionador[linha.recurso]
    total_dir = soma(uso_eventos[*][dir])               # inclui eventos sem cliente
    se total_dir == 0:                                  # sem uso medido ou telemetria fora do ar
        sobrecarga += linha.valor; sinalizar; próxima   # o custo não some
    usado = linha.valor
    se existe capacidade_paga[linha.recurso]:           # a fatura não traz linha de ocioso: derivar
        usado = linha.valor * min(1, total_dir / capacidade_paga[linha.recurso])
    ocioso += linha.valor - usado
    para cada cliente c:
        custo_cliente[c] += usado * uso(c, dir) / total_dir
    sobrecarga += usado * uso(sem cliente, dir) / total_dir   # não autenticado, tarefa interna

# 3. Itens que não entram no unitário direto, e reconciliação
fixo_plataforma = soma(linhas tipo == "fixo_plataforma")
diferença       = custo_total - soma(custo_cliente) - fixo_plataforma - ocioso - sobrecarga
assert abs(diferença) <= LIMITE_RECONCILIAÇÃO * custo_total

# 4. Métricas
para cada cliente c:
    custo_por_operação[c] = SEM_OPERAÇÕES se operações(c) == 0 senão custo_cliente[c] / operações(c)
    margem_bruta[c]       = SEM_RECEITA se receita[c] == 0       # oferta gratuita: reportar o custo absoluto
                            senão (receita[c] - custo_cliente[c]) / receita[c]

custo_unitário_global = custo_total / soma(operações)            # médio, carregado; se há operações
fração_ociosa         = ocioso / custo_total

# 5. Leitura da curva (série dos últimos N meses)
ajuste = regressão(custo_total ~ operações)     # inclinação = custo variável; intercepto = fixo
custo_variável_unitário = ajuste.inclinação     # base da decisão de crescer; somar o degrau, se houver
se custo_unitário_global sobe com operações: investigar amplificação, gargalo, ociosidade
se margem_bruta[c] é número e < piso_de_margem: sinalizar plano ou arquitetura para revisão
```

Leitura de exemplo: se o custo total cresceu 40% e as operações 60%, o custo unitário caiu cerca de 12,5%: crescimento saudável. Se cresceu 40% com operações a +10%, o custo unitário subiu cerca de 27%: investigar antes de aprovar mais crescimento.

## Referências

**Livros**

- J.R. Storment, Mike Fuller, *Cloud FinOps*, capítulo sobre gestão por economia unitária ("Managing to Unit Economics") (não aberto: citado por conhecimento consolidado; página do editor retornou acesso negado) — embasa: custo unitário como métrica de valor, ligação a margem e a metas. Regras confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- Sarah Wang, Martin Casado, *The Cost of Cloud, a Trillion Dollar Paradox* (2021) — https://a16z.com/the-cost-of-cloud-a-trillion-dollar-paradox/ — embasa: peso da infraestrutura no custo da receita, efeito na margem bruta com a escala, estimativas de repatriação (nota minoritária).

**Blogs**

- Werner Vogels, *The Frugal Architect* (leis sobre custo alinhado ao negócio) — https://www.thefrugalarchitect.com/ e https://www.thefrugalarchitect.com/laws/ — embasa: alinhar custo à dimensão de receita, custo como requisito não funcional, trade-offs.
- Datadog, *Cloud unit economics* — https://www.datadoghq.com/blog/cloud-unit-economics.md — embasa: definições de unidade e custo unitário, uso como previsão, piso de preço, meta de redução, leitura de custo total crescente com custo unitário estável, armadilhas.

**Sites/guias de referência**

- Microsoft Learn, *Unit economics* (guia de implementação da capacidade do FinOps Framework) — https://learn.microsoft.com/en-us/cloud-computing/finops/framework/quantify/unit-economics — embasa: definição, mapeamento de unidade a serviços, rateio por utilização, telemetria de aplicação, tratamento de uso não mapeado, ampliação de escopo.
- AWS Well-Architected Framework, SaaS Lens, *Expenditure awareness* — https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/expenditure-awareness.html — embasa: modelo de consumo por tenant, custo por tenant por camada de plano, correlação com receita, granularidade proporcional ao peso do custo.
