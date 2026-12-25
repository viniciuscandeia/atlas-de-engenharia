---
assunto: custo-e-eficiencia
topico: alocacao-e-atribuicao-de-custo
resumo: "Como atribuir cada gasto de nuvem a quem o causa: hierarquia de contas, rótulos obrigatórios, rateio de custos compartilhados, medição por cliente ou funcionalidade, showback versus chargeback e cobertura de atribuição."
quando_ler: "ao definir contas, projetos e rótulos de recursos, ao ratear plataforma ou banco compartilhado, ao instrumentar consumo por cliente ou ao decidir entre mostrar e cobrar custo de um time"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/03-modelagem-e-previsao-de-custo, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/06-visibilidade-orcamentos-e-anomalias-de-custo, custo-e-eficiencia/07-pratica-e-governanca-de-finops, custo-e-eficiencia/09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo, multi-tenancy, observabilidade-e-operacao, infraestrutura-e-runtime, sociotecnico]
---
# Alocação e atribuição de custo

## Conceitos

**Alocação** é o processo de atribuir, designar e redistribuir custo e uso a quem os causa, usando contas, rótulos e outros metadados, para estabelecer responsabilidade entre times, produtos e clientes. Sem ela, o custo é uma fatura única e ninguém é dono dele: não há como otimizar, orçar, precificar nem calcular margem ([economia unitária](./04-economia-unitaria.md) depende de custo atribuído).

**Dimensões de atribuição.** Eixos pelos quais o custo é fatiado. Conjunto mínimo recomendado:

| Dimensão | Pergunta que responde | Exemplos de valor |
|---|---|---|
| Centro de custo / unidade de negócio | Quem paga financeiramente? | código contábil, departamento |
| Time / dono | Quem responde operacionalmente? | equipe, contato de plantão |
| Produto / aplicação / serviço | Que entrega consome? | nome do serviço, componente |
| Ambiente | Para que fase serve? | produção, homologação, desenvolvimento |
| Cliente / inquilino | Quem gera a receita desse uso? | identificador de inquilino |
| Finalidade técnica | Para que serve o recurso? | componente, camada |

**Custo direto** tem relação 1-1 entre recurso provisionado e objeto de custo (instância dedicada a um serviço) e pode ser rastreado. **Custo compartilhado** é consumido por vários objetos de custo (cluster comum, banco multi-inquilino, rede, observabilidade, suporte, licenças, descontos corporativos) e só pode ser atribuído por regra. Somente o custo direto é rastreável; o compartilhado é sempre uma convenção, e a escolha da convenção muda o resultado final.

**Mecanismos de atribuição, do mais estrutural ao mais fino:**

1. **Hierarquia de contas/projetos/assinaturas**: o recurso nasce dentro de um escopo que já o amarra a um dono. Não exige disciplina por recurso, mas é rígida (uma só árvore) e mais contas significam mais governança.
2. **Rótulos (tags/labels)**: pares chave-valor em cada recurso. Flexíveis e multidimensionais, dependem de disciplina e de enforcement. Rótulo só vale para recurso cuja unidade de cobrança é o próprio recurso.
3. **Herança de rótulos na camada de dados de cobrança**: copia rótulos de conta ou grupo para linhas de custo sem alterar o recurso.
4. **Regras de redistribuição**: movem ou dividem custo entre escopos (percentual fixo, proporcional a gasto de computação, rede ou armazenamento).
5. **Medição de consumo na aplicação**: eventos por requisição, funcionalidade ou inquilino, necessários quando o recurso é compartilhado e o rótulo não distingue quem o usa.

**Métodos de rateio de custo compartilhado:**

- **Proporcional**: divide pelo peso do custo direto de cada objeto (quem gasta mais direto paga mais do compartilhado). Simples e razoavelmente justo.
- **Divisão igual**: mesma fatia para todos. Só faz sentido com poucos consumidores de porte parecido.
- **Fixa**: coeficientes definidos pelo negócio, somando 100%, normalmente calibrados por gasto histórico. Previsível, porém envelhece.
- **Por consumo medido**: usa um direcionador real de uso (requisições, segundos de consulta, bytes, tempo de CPU reservado ou usado). Mais justo e mais caro de instrumentar.

O mesmo gasto compartilhado produz totais diferentes em cada método: com custo direto de 100 e compartilhado de 30 distribuído a três projetos, proporcional (50/30/20 por cento do direto) dá 15/9/6, igual dá 10/10/10 e fixa 3:2:1 dá 15/10/5. Por isso o método é decisão de governança, documentada e aprovada.

**Custo ocioso** (capacidade paga e não usada) é um tipo especial de custo compartilhado: em plataformas de contêineres, o custo de carga de trabalho costuma ser o maior entre o que foi reservado e o que foi usado, e o ocioso do cluster é custo do ativo menos custo das cargas. Ver [elasticidade e capacidade ociosa](./09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md).

**Showback e chargeback.** Showback mostra ao time o custo que ele gera, mantendo a despesa no orçamento central. Chargeback transfere a despesa para o resultado (P&L) do time ou unidade, recuperando o custo de quem consome. Normalmente evoluem na trajetória engatinhar-andar-correr: visibilidade, depois showback, depois chargeback.

**Qualidade da atribuição.** Fração do gasto atribuída a um dono válido (cobertura) e fração do gasto compartilhado ainda sem regra (não alocado compartilhado). São os KPIs do próprio processo de alocação.

## Regras

1. **DEVE** definir as dimensões de atribuição e o dicionário de rótulos (chaves, valores permitidos, obrigatoriedade) antes de provisionar em escala. Porque: alocação costuma virar retrabalho de limpeza quando adicionada depois, e dado retroativo fica ambíguo.
2. **DEVE** tornar obrigatórios, no mínimo, dono, centro de custo (ou produto), serviço e ambiente em todo recurso que gera custo. Porque: sem essas dimensões não há responsável nem como separar produção de não produção.
3. **DEVE** impor rótulos na criação do recurso (política de bloqueio ou auditoria no provisionamento, módulos de infraestrutura como código com rótulos obrigatórios, ver [infraestrutura como código](../infraestrutura-e-runtime/)), não por varredura posterior. Porque: rótulo corrigido depois não retroage no custo já cobrado.
4. **DEVE** usar valores controlados (lista fechada) e nomes canônicos de chave. Porque: variações de grafia fragmentam o custo em dimensões que ninguém consegue somar.
5. **DEVE** tratar o mapeamento de código de negócio (centro de custo, dono) em uma tabela mantida fora do recurso, referenciada por um identificador estável. Porque: reorganizações são frequentes e reescrever rótulos em milhares de recursos não escala.
6. **DEVE** medir e publicar a cobertura de atribuição (percentual do gasto com dono válido) e o percentual de custo compartilhado sem regra, com meta e tendência. Porque: é o único indicador de que a alocação está funcionando.
7. **DEVE** documentar cada custo compartilhado: o que é, quem o administra, método de rateio, direcionador, periodicidade de revisão. Porque: rateio sem regra escrita vira disputa a cada fechamento.
8. **DEVE** tornar visível o custo não alocável e atribuí-lo a um dono explícito (central ou plataforma), em vez de diluí-lo silenciosamente. Porque: custo órfão esconde ineficiência e distorce margens.
9. **DEVE** propagar o identificador de inquilino (ou cliente) em toda requisição, log, evento e mensagem quando o recurso é compartilhado entre clientes. Porque: sem ele não há consumo por cliente, e nenhum rótulo de recurso o substitui.
10. **DEVE** gravar eventos de consumo com o mesmo identificador estável de dimensão usado no custo (serviço, inquilino, funcionalidade), para permitir a junção entre uso e fatura, e medir a completude da coleta por período. Porque: evento que falta transfere a fatia de um consumidor aos demais sem aviso; a junção é o cálculo de custo por unidade de consumo.
11. **DEVE** normalizar os dados de cobrança de todas as fontes (nuvem, SaaS, local) para um esquema comum (custo cobrado, custo efetivo, conta, serviço, rótulos, período, tipo de cobrança) antes de alocar; há especificação aberta para isso (ver Referências). Alocar o custo **efetivo amortizado**, com compromissos e pagamentos adiantados distribuídos pelo prazo e atribuídos a quem usou a capacidade coberta, e reconciliar com a fatura pelo custo cobrado. Porque: regras de rateio sobre esquemas diferentes produzem totais incomparáveis e dupla contagem, e o custo de caixa joga uma compra anual inteira em um mês e em uma conta.
12. **DEVERIA** desenhar a hierarquia de contas/projetos pelo nível de isolamento e governança desejado (por time, por aplicação ou por ambiente) e usar rótulos para as demais dimensões. Porque: hierarquia dá atribuição gratuita e rótulos cobrem o que a árvore não representa.
13. **DEVERIA** começar de cima para baixo: primeiro custo por departamento ou produto, depois ambiente e componente. Porque: entrega valor cedo e deixa o refinamento para quando houver dado.
14. **DEVERIA** iniciar com um rateio simples (proporcional ou fixo) para custos compartilhados e migrar para consumo medido apenas nos custos de maior valor. Porque: instrumentar tudo raramente se paga.
15. **DEVERIA** concentrar a medição de consumo por inquilino nos componentes que dominam a fatura. Porque: medir um serviço que é 1% do gasto não retorna o esforço.
16. **DEVERIA** recalcular automaticamente percentuais de rateio conforme o uso muda, em vez de usar coeficientes estáticos por anos. Porque: coeficientes fixos desatualizados subsidiam consumidores que cresceram.
17. **DEVERIA** começar com showback e só adotar chargeback com dados confiáveis, catálogo de serviços e responsabilidade orçamentária clara. Porque: cobrar com base em atribuição contestável gera conflito, não comportamento.
18. **DEVERIA** executar ciclos periódicos de limpeza de rótulos depois que os times passam a enxergar o custo. Porque: muitos só percebem a lacuna ao ver o número.
19. **EVITAR** ratear por critério que o consumidor não controla. Porque: custo que não responde a uma ação do time não muda comportamento.
20. **EVITAR** redistribuir todo custo compartilhado. Porque: parte é melhor gerida como custo central da plataforma (financiado centralmente) do que dividida com reavaliação constante.
21. **EVITAR** usar contagem de chamadas como único direcionador de consumo quando o custo depende de volume de dados ou tempo de processamento. Porque: chamadas leves e pesadas pesam igual e a atribuição se distorce.
22. **EVITAR** rótulos com dados pessoais ou identificadores sensíveis de clientes. Porque: rótulos aparecem em faturas, exportações e ferramentas amplamente acessíveis.
23. **EVITAR** dimensões de rótulo de cardinalidade alta (um valor por cliente) em recursos compartilhados. Porque: o limite de rótulos por recurso e o custo de dados explodem; use eventos de consumo ([modelo de métricas](../observabilidade-e-operacao/)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Recurso é dedicado a um único dono | Atribua direto por conta/projeto e rótulos | Trate como compartilhado e escolha método de rateio |
| Custo compartilhado é pequeno, estável e sem direcionador claro | Rateio fixo ou igual, revisão semestral | Se relevante e variável, rateio por consumo medido |
| Custo compartilhado é grande (plataforma, banco multi-inquilino) e cresce com uso | Rateio por direcionador medido (requisições, tempo de consulta, bytes, reserva) | Proporcional ao custo direto como aproximação inicial |
| Poucos consumidores de porte parecido | Divisão igual | Proporcional |
| Plataforma de contêineres compartilhada | Aloque carga pelo maior entre reservado e usado; distribua ocioso e sobrecarga por proporção ou métrica própria | Se todo ocioso for do time de plataforma, reporte-o como custo central |
| Inquilinos compartilham recursos | Eventos de consumo por inquilino e junção com custo | Se recursos são isolados por inquilino, rótulo ou conta dedicados bastem |
| Time ainda não tem visibilidade ou dado confiável | Showback | Chargeback quando a cobertura for alta e o orçamento já estiver distribuído |
| Custo vai para o P&L e há incentivo a reduzi-lo, com serviços catalogados | Chargeback com base em consumo real | Showback com metas por time |
| Cobertura de rótulos abaixo da meta | Bloqueio na criação + herança de conta + limpeza em lote | Regra de alocação provisória por conta para o residual |
| Custo não pode ser atribuído nem rateado de forma defensável | Mantenha como "não alocável" com dono central e meta de redução | Nunca distribua por conveniência sem regra |
| Várias fontes de cobrança | Normalize para esquema comum antes das regras | Regras separadas por fonte, com reconciliação manual (provisório) |

> Nota (posição minoritária): parte das organizações evita custo compartilhado por completo, dando a cada conta um centro de custo padrão para que 100% seja alocável ao dono. Funciona quando a estrutura de contas é fina, mas desloca a complexidade para o número de contas. Outra corrente defende abandonar a dependência de rótulos (abordagem "sem rótulos") derivando atribuição de contexto de aplicação e telemetria, pois a manutenção de cobertura de rótulos fica mais cara com o crescimento. A posição dominante combina hierarquia, rótulos obrigatórios e medição de consumo onde necessário.

> Nota (posição minoritária): alguns autores tratam showback e chargeback como extremos de um espectro; outros consideram chargeback prerrequisito para responsabilidade real. A orientação dominante é progressão: showback primeiro, chargeback depois.

## Checklist

**Ao planejar**

- [ ] Dimensões de atribuição listadas (centro de custo, time, serviço, ambiente, cliente) e donos definidos.
- [ ] Hierarquia de contas/projetos desenhada: nível de provisionamento central escolhido (departamento, time, aplicação).
- [ ] Dicionário de rótulos: chaves, valores, obrigatórios, quem define, como muda.
- [ ] Mecanismo de enforcement na criação (política, módulo de infraestrutura como código, pipeline) escolhido.
- [ ] Inventário de serviços potencialmente compartilhados (plataforma, banco, rede, observabilidade, suporte, descontos) e seus responsáveis.
- [ ] Método de rateio e direcionador para cada custo compartilhado relevante, com data de revisão.
- [ ] Definição do que fica como custo central ou não alocável.
- [ ] Para recursos multi-inquilino: identificador de inquilino propagado e plano de eventos de consumo.
- [ ] Esquema normalizado de dados de cobrança e fontes incluídas.
- [ ] Meta de cobertura e de não alocado compartilhado, com periodicidade de relatório.
- [ ] Modelo de prestação de contas escolhido (showback ou chargeback) e critério de transição.

**Ao revisar**

- [ ] Todo recurso novo nasce com os rótulos obrigatórios e valores válidos.
- [ ] Cobertura de atribuição medida no último fechamento e comparada com a meta.
- [ ] Custo sem dono (órfão) listado e com responsável pela resolução.
- [ ] Regras de rateio refletem o uso atual; percentuais atualizados.
- [ ] Soma das partes alocadas igual ao total da fatura (sem perda nem dupla contagem).
- [ ] Custo por cliente/funcionalidade reconciliado com a fatura dentro de tolerância definida.
- [ ] Times recebem relatório próprio do que geram, em ritmo regular, com variação explicada.
- [ ] Mudanças organizacionais refletidas na tabela de mapeamento, não nos recursos.
- [ ] Rótulos sem dados sensíveis.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Grande parcela do gasto sob "sem rótulo" ou "desconhecido" | Impor rótulos na criação, herança de conta, mutirão de limpeza e KPI de cobertura |
| Mesmo time aparece como "pay", "Pay", "payments" | Lista fechada de valores e nomes canônicos de chave |
| Rótulos exigidos só por documento, sem bloqueio | Política automática de enforcement e conformidade como indicador |
| Rateio de plataforma dividido igualmente entre times de portes muito diferentes | Proporcional ou por consumo medido |
| Coeficientes fixos de anos atrás | Automatizar recálculo ou revisão trimestral |
| Banco ou cluster multi-inquilino sem custo por cliente | Eventos de consumo por inquilino com junção à fatura |
| Cobrança interna sem dado confiável | Voltar a showback até a cobertura e a confiança subirem |
| Time cobrado por custo que não controla | Mover custo para central ou usar direcionador que o time influencia |
| Tudo é "compartilhado" para evitar discussão | Separar direto de compartilhado; ratear só o residual com regra |
| Identificador de cliente como valor de rótulo de recurso compartilhado | Usar eventos de consumo, não rótulos |
| Reorganização exige reescrever rótulos de milhares de recursos | Mapeamento externo por identificador estável |
| Relatórios por time diferentes do relatório financeiro | Fonte única normalizada e reconciliada com a fatura |
| Alocação somente de computação, ignorando rede, armazenamento e suporte | Cobrir todos os tipos de custo ou declarar o que fica fora |
| Fatia de rateio muda de mês a mês sem explicação | Regra versionada, publicada, com variação comentada |

## Exemplo agnóstico

Esquema neutro de custo normalizado, regras de rateio e cobertura.

```
-- Linha de custo normalizada (uma por item de fatura por período)
custo(
  periodo, fonte, conta_id, servico_nome, tipo_cobranca,
  valor_cobrado, valor,                  -- valor = custo efetivo amortizado, o que se aloca
  rotulos MAP<texto,texto>
)

-- Dimensões resolvidas (rótulos + herança de conta + tabela de mapeamento)
atribuicao(
  custo_id, dono_id, centro_custo, servico, ambiente,
  classe  -- 'direto' | 'compartilhado' | 'nao_alocavel'
)

regra_rateio(
  custo_compartilhado_id, metodo,        -- proporcional | fixo | igual | consumo
  direcionador,                          -- ex.: 'requisicoes', 'segundos_consulta', 'bytes'
  coeficientes MAP<objeto,decimal>,      -- só para 'fixo' (soma = 1)
  vigencia_inicio, vigencia_fim
)

evento_consumo(
  periodo, inquilino_id, servico, funcionalidade,
  direcionador, quantidade
)
```

```
funcao ratear(custo_compartilhado, periodo):
    regra = regras vigentes no período para o custo    # exatamente uma; zero ou mais de uma: falhar
    provisoria = falso
    se regra.metodo == 'igual':
        pesos = {o: 1 para o em objetos_consumidores}
    senao se regra.metodo == 'fixo':
        pesos = regra.coeficientes               # validar soma == 1
    senao se regra.metodo == 'proporcional':
        pesos = custo_direto_por_objeto(periodo)
    senao:  # consumo
        pesos = soma(evento_consumo.quantidade
                     onde direcionador == regra.direcionador
                     agrupado por inquilino ou objeto)
        se cobertura_eventos(regra.direcionador, periodo) < LIMIAR:
            pesos = pesos do último período fechado    # sem ele: tudo em 'central'
            provisoria = verdadeiro

    pesos = {o: max(0, p) para o, p em pesos}          # crédito ou estorno não gera fatia negativa
    total = soma(pesos)
    se total == 0:
        retornar {'central': custo_compartilhado}, provisoria   # nunca perder o custo
    fatias = {o: arredondar(custo_compartilhado * pesos[o] / total) para o em pesos}
    fatias[maior consumidor] += custo_compartilhado - soma(fatias)   # resíduo de centavos
    retornar fatias, provisoria

-- Invariante 1: soma(alocado) + soma(nao_alocavel) == soma(valor efetivo) no período
-- Invariante 2: soma(valor_cobrado) == fatura; a diferença entre efetivo e cobrado é a amortização, explicada
-- Fechamento em data fixa: evento ou crédito tardio entra como ajuste do período seguinte, sem reabrir o fechado
```

```
-- Cobertura de atribuição
cobertura = soma(valor onde dono_id valido) / soma(valor)
compartilhado_sem_regra = soma(valor onde classe='compartilhado' e sem regra) / soma(valor)

-- Alerta se cobertura < meta ou invariante quebrada
```

Exemplo numérico (custo direto 100, compartilhado de rede 30, três projetos com diretos 50/30/20):

```
proporcional: 15 / 9 / 6
igual:        10 / 10 / 10
fixo 3:2:1:   15 / 10 / 5
```

Instrumentação por inquilino (pseudocódigo na borda da aplicação):

```
ao receber requisição:
    ctx.inquilino = extrair_do_token(requisicao)
    registrar_evento_consumo(inquilino=ctx.inquilino,
                             servico=nome_servico,
                             funcionalidade=rota,
                             direcionador='tempo_processamento_ms',
                             quantidade=duracao)
```

## Referências

**Livros**

- J.R. Storment e Mike Fuller, *Cloud FinOps* (2ª ed.), capítulos sobre alocação de custo, rótulos, showback e chargeback — https://www.google.com/books/feeds/volumes?q=isbn:9781492054627 (apenas metadados abertos) — embasa: alocação como base de responsabilidade, showback antes de chargeback (não aberto: citado por conhecimento consolidado; regras confirmadas pelas fontes abertas abaixo)

**Artigos/papers**

- Google Cloud, *Cloud FinOps: Shared Services Cost Allocation Whitepaper* — https://services.google.com/fh/files/misc/cloud_finops_shared_services_cost_allocation_whitepaper.pdf — embasa: showback versus chargeback, custo direto versus compartilhado, métodos proporcional/igual/fixo/consumo, exemplo numérico, categorias de rótulos

**Blogs**

- Nenhum blog aberto (ver problemas na execução).

**Sites/guias de referência**

- Microsoft Learn, *Allocation (FinOps Framework)* — https://learn.microsoft.com/en-us/cloud-computing/finops/framework/understand/allocation — embasa: definição de alocação, estratégia de hierarquia e rótulos, enforcement por política, herança de rótulos, KPIs de custo compartilhado não alocado, ciclos de limpeza
- FinOps Open Cost and Usage Specification (FOCUS), versão 1.5, dezembro de 2026 — https://github.com/FinOps-Open-Cost-and-Usage-Spec/FOCUS_Spec (lidas as definições das colunas de custo cobrado e custo efetivo no ramo principal) — embasa: esquema comum de custo e uso; distinção entre custo cobrado e custo efetivo, que distribui compras antecipadas e compromissos pelo uso coberto.
- OpenCost, *Specification* — https://www.opencost.io/docs/specification — embasa: custo de carga como máximo entre reservado e usado, custo ocioso, distribuição de custo compartilhado (igual, proporcional, métrica própria), dimensões de agregação
- AWS Well-Architected SaaS Lens, *Expenditure awareness* — https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/expenditure-awareness.html — embasa: medição de consumo por inquilino, captura mínima por chamadas, instrumentação por microsserviço, junção de percentual de consumo com custo, foco nos componentes dominantes
