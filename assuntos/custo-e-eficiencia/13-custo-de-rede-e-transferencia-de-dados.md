---
assunto: custo-e-eficiencia
topico: custo-de-rede-e-transferencia-de-dados
resumo: "Como mapear, prever e reduzir o custo de tráfego cobrado por volume (saída para a internet, entre zonas e regiões, intermediários) e como topologia, localização, padrão de comunicação e formato de dados o determinam."
quando_ler: "ao desenhar topologia de implantação, distribuir componentes por zonas ou regiões, escolher padrão de comunicação entre serviços, avaliar migração ou uso de mais de um fornecedor, ou investigar uma fatura de rede inesperada"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/03-modelagem-e-previsao-de-custo, custo-e-eficiencia/05-alocacao-e-atribuicao-de-custo, custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade, custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados, custo-e-eficiencia/15-padroes-de-arquitetura-orientada-a-custo, escalabilidade-e-performance, resiliencia-e-tolerancia-a-falhas, infraestrutura-e-runtime]
---
# Custo de rede e transferência de dados

## Conceitos

**Tráfego cobrado por volume.** Em nuvem pública, a maior parte do tráfego é tarifada em unidade de dados (por GB), não por capacidade de enlace. O fornecedor paga pelo trânsito em capacidade (Mbps contratados, geralmente com corte em percentil alto) e cobra do cliente por volume entregue. O preço por GB, portanto, não reflete o custo marginal do fornecedor e varia por região, por destino e por faixa de volume. Tratar a tarifa como dado de entrada do desenho, não como constante da física.

**Fronteiras de cobrança.** Cada fronteira que o dado cruza pode ter uma tarifa própria. A hierarquia típica, da mais barata à mais cara:

| Fronteira | Cobrança típica | Observação |
|---|---|---|
| Mesma máquina ou mesmo host | Nenhuma | Comunicação local |
| Mesma zona de disponibilidade, endereço privado | Nenhuma ou desprezível | Passar por endereço público pode transformar em tráfego cobrado |
| Entre zonas da mesma região | Por GB, geralmente nos dois sentidos (some os dois na tarifa do fluxo) | Tarifa pequena por GB, mas multiplicada por volume e por chamadas |
| Entre regiões | Por GB, varia por par de regiões | Pode diferir várias vezes entre pares de regiões |
| Saída para a internet | Por GB, em faixas de volume, varia por destino | Entrada da internet costuma ser gratuita |
| Saída para outro fornecedor ou rede corporativa | Como saída para a internet, ou tarifa reduzida via conexão dedicada | É o que torna a saída uma barreira de mudança |

**Assimetria entrada × saída.** Quase todos os fornecedores não cobram tráfego de entrada e cobram o de saída. Consequência de desenho: trazer dados para a nuvem é barato; tirá-los no uso corrente é caro. Isso cria um incentivo estrutural à permanência. A retirada definitiva é um caso à parte: pode estar isenta por programa do fornecedor ou por regulação (regra 14).

**Intermediários cobrados por volume.** Componentes de caminho cobram uma taxa de processamento por GB além da tarifa de transferência: tradução de endereços para saída de redes privadas, balanceadores, gateways de conexão privada, inspeção e proxies gerenciados. Eles não aparecem como "transferência" no diagrama, e sim como linhas de serviço. O custo é o do volume que os atravessa, tenha ou não utilidade.

**Gravidade dos dados.** Conjuntos grandes atraem aplicações, serviços e outros dados, porque mover o cômputo é mais barato que mover o dado e porque latência e largura de banda degradam com a distância. A gravidade tem uma parte natural (volume, latência) e uma parte artificial (tarifa de saída do tráfego recorrente, restrições contratuais, regulatória). O efeito econômico: quanto maior o conjunto, maior o custo de qualquer decisão que o deixe longe de quem o consome, e maior o custo de sair.

**Comunicação tagarela.** Alto número de chamadas pequenas entre componentes separados por fronteira cobrada multiplica volume por overhead de cabeçalho, de serialização e de confirmação. A fatura sobe com o produto (chamadas × bytes por chamada × fração que cruza fronteira cobrada).

**Custo de rede é propriedade emergente do desenho.** Não há recurso "rede" a dimensionar: o gasto surge de onde cada componente é colocado e de quem fala com quem. Por isso a revisão de custo de rede é uma revisão de topologia e de fluxos, não de configuração de componente.

## Regras

1. **DEVE** mapear todos os fluxos de dados do desenho em um diagrama com origem, destino, volume estimado e fronteira cruzada (zona, região, internet, fornecedor), marcando a tarifa de cada fronteira. Porque: o custo de rede raramente aparece no desenho e só se controla o que foi enumerado.
2. **DEVE** estimar o volume mensal de cada fluxo cobrado antes de escolher a topologia e registrar a estimativa no modelo de custo ([03](./03-modelagem-e-previsao-de-custo.md)). Porque: decisão tomada sem volume não pode ser avaliada nem revisada.
3. **DEVE** tratar intermediários cobrados por volume (tradução de endereços, balanceadores, conexões privadas, inspeção) como fluxos do mapa, com tarifa de processamento somada à de transferência. Porque: são a fonte mais comum de fatura de rede inesperada.
4. **DEVE** manter acesso a serviços do próprio fornecedor (armazenamento de objetos, filas, bancos gerenciados) por caminho privado dedicado ao serviço, quando existir sem custo por volume, em vez de passar por intermediário tarifado ou por endereço público. Porque: o mesmo byte pode custar zero ou duas tarifas conforme o caminho.
5. **DEVE** colocar juntos, na mesma zona, os componentes de alto volume que conversam entre si, desde que a disponibilidade exigida permita ([10](./10-trade-off-custo-desempenho-e-confiabilidade.md)). Porque: tráfego intrazona costuma ser gratuito e tráfego entre zonas é cobrado.
6. **DEVE** decidir de forma explícita e registrada (decisão arquitetural) cada fluxo contínuo entre regiões, com volume e custo anual. Porque: a replicação entre regiões é cobrada por GB, continuamente, e escala com a taxa de escrita.
7. **DEVE** medir tráfego por fronteira com registros de fluxo de rede e relatório de custo desagregado por tipo de uso, e atribuir o custo a quem o gera ([05](./05-alocacao-e-atribuicao-de-custo.md)). Porque: sem medição por fronteira não se distingue tráfego útil de tráfego evitável.
8. **DEVERIA** colocar o processamento junto do dado de maior massa e mover o resultado agregado, não o dado bruto. Porque: gravidade de dados torna mover cômputo mais barato que mover volume.
9. **DEVERIA** reduzir bytes por fluxo cobrado: compressão de payload, formato binário com esquema quando o volume justificar, projeção de campos, paginação, requisições condicionais e entrega só de diferenças. Porque: o custo é linear em bytes e a redução é multiplicada em todo o tráfego.
10. **DEVERIA** reduzir o número de chamadas entre fronteiras cobradas: agrupar em lote, preferir contratos de granularidade grossa, evitar N+1 entre serviços e evitar chamadas síncronas encadeadas que atravessam zonas. Porque: o custo e a latência crescem com o número de travessias.
11. **DEVERIA** usar borda e cache para conteúdo repetido servido ao exterior, calculando a economia como `saída_direta − (entrega_borda + origem→borda × (1 − acerto) + requisições)`. Porque: a borda cobra a entrega ao usuário sobre 100% do volume; a taxa de acerto reduz a carga e o tráfego da origem, não o volume entregue, e a economia vem da diferença de tarifa. O desenho da técnica está em [escalabilidade-e-performance](../escalabilidade-e-performance/).
12. **DEVERIA** priorizar roteamento zonal, quando o ambiente de execução permitir, para que o cliente fale primeiro com instâncias da própria zona e use outra zona só em falha. Porque: elimina a fração de tráfego entre zonas sem reduzir a tolerância a falhas.
13. **DEVERIA** avaliar conexão dedicada, compromisso de volume ou tarifa negociada quando o tráfego de saída ou híbrido for alto e estável ([02](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md)). Porque: o preço por GB cai com previsibilidade e volume, mas só compensa acima de um ponto de equilíbrio calculado.
14. **DEVERIA** incluir o custo de retirada dos dados (volume total × tarifa de saída, mais custo de rede de transição e do período de operação em dobro) no caso de negócio de qualquer migração ou de adoção de um segundo fornecedor, verificando antes a isenção aplicável: programa do fornecedor, com suas condições, e regulação. Na União Europeia, o regulamento de dados vale desde 12/09/2025, limita os encargos de troca ao custo incorrido e os elimina, inclusive a saída de dados, a partir de 12/01/2027. Não estenda a isenção de troca ao acesso recorrente entre fornecedores nem à operação em dobro sem confirmar. A estratégia de saída em si está em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/) e nos tópicos de decisão do assunto, não aqui. Porque: a saída raramente é incluída no orçamento original.
15. **DEVERIA** definir alertas de anomalia sobre linhas de transferência e intermediários ([06](./06-visibilidade-orcamentos-e-anomalias-de-custo.md)). Porque: um laço de repetição, um erro de roteamento ou um download em massa gera custo em horas.
16. **EVITAR** chamar serviços do mesmo fornecedor por endereço público ou por nome que resolva para endereço público a partir de dentro da rede privada. Porque: o tráfego sai e volta pela internet e passa a ser cobrado como saída e por intermediário.
17. **EVITAR** replicar entre regiões "por segurança" sem requisito de recuperação que o justifique. Porque: pode dobrar o armazenamento e adicionar tráfego contínuo por GB sem ganho no objetivo de recuperação ([../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/)).
18. **EVITAR** registro de fluxo, de requisição e de logs em nível máximo, com envio entre zonas, sem amostragem. Amostre o detalhe gravando a taxa em cada item; o volume usado em rateio e no modelo vem de contadores exatos (bytes por interface ou balanceador, linha da fatura), e a amostra só distribui esse total entre pares de origem e destino. Porque: a própria telemetria é tráfego e armazenamento cobrados e pode superar o custo do que observa ([../observabilidade-e-operacao/](../observabilidade-e-operacao/)).
19. **EVITAR** projetar a dependência de um serviço crítico em um fornecedor com dados de alta massa fora dele sem calcular o custo de acesso recorrente. Porque: o volume de leituras cruzando fornecedores vira despesa permanente.
20. **EVITAR** comparar preços de fornecedores apenas por computação e armazenamento. Porque: a transferência pode ser a maior diferença entre desenhos equivalentes.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dois componentes de alto volume conversam continuamente | Coloque-os na mesma zona e roteie preferencialmente local | Aceite tráfego entre zonas e calcule o custo |
| Requisito de disponibilidade exige várias zonas | Distribua, mas com roteamento que prefira a zona local e réplicas de leitura locais | Use zona única só para cargas que toleram perda da zona |
| Serviço do próprio fornecedor é muito acessado de rede privada | Use caminho privado do serviço sem cobrança por volume | Use a conexão privada tarifada ou o intermediário, sabendo o custo por GB |
| Saída para a internet de conteúdo repetido | Sirva pela borda com cache quando a entrega da borda mais a origem custar menos que a saída direta | Comprima e use requisições condicionais na origem |
| Saída para a internet de conteúdo único (download pessoal, exportação) | Comprima, pagine, considere níveis de rede de menor custo se a latência tolerar | Aceite a tarifa e a modele por usuário |
| Replicação entre regiões é proposta | Calcule taxa de escrita × tarifa por GB × 12 e compare com o custo da perda evitada | Use cópia periódica de menor frequência ou de menos dados |
| Dados grandes ficam em um fornecedor e o consumo é em outro | Leve o processamento ao dado e transfira apenas resultados | Replique uma vez por carga (não por consulta) e meça |
| Tráfego híbrido ou de saída estável e alto | Calcule ponto de equilíbrio de conexão dedicada ou tarifa negociada | Mantenha tarifa por uso |
| Serviços internos tagarelas cruzam zonas | Agrupe chamadas, junte serviços no mesmo nó ou zona, ou use fila com lote | Meça o volume antes de refatorar |
| Migração ou segundo fornecedor em avaliação | Inclua custo de saída, de duplicidade e de acesso recorrente no caso | Não aprove sem esse número |
| Intermediário cobrado por volume é o maior item de rede | Remova do caminho o tráfego que não precisa dele (caminhos privados, resolução interna) | Considere múltiplos intermediários por zona para evitar tráfego entre zonas |

> Nota (posição minoritária): parte da indústria, e a análise de um fornecedor de borda, sustenta que a tarifa de saída dos grandes fornecedores está muito acima do custo de trânsito e funciona como retenção de clientes, e defende que ela seja eliminada. A isenção para quem troca de fornecedor deixou de ser só reivindicação (regra 14); segue em disputa a tarifa do tráfego normal. A posição dominante em práticas de gestão financeira é tratar a tarifa como dado fixo do desenho e otimizar o que se controla (topologia, formato, cache). Adote a segunda posição para projetar e a primeira só como argumento de negociação.

> Nota (posição minoritária): consolidar tudo em uma zona reduz o custo, mas fornecedores e guias de arquitetura alertam que contradiz disponibilidade. A posição dominante é manter a multizona onde a disponibilidade manda e reduzir tráfego entre zonas por roteamento e por desenho, não por remoção de zonas.

## Checklist

**Ao planejar**

- [ ] Diagrama de fluxos com fronteiras cobradas marcadas e volume por fluxo.
- [ ] Tarifa de cada fronteira e de cada intermediário anotada e com data da consulta.
- [ ] Modelo mensal de custo de rede (volume × tarifa) com faixas de volume e cenário de crescimento.
- [ ] Colocação de componentes de alto volume decidida em relação a zonas e regiões, com a justificativa de disponibilidade.
- [ ] Caminhos privados para serviços do fornecedor definidos.
- [ ] Fluxos entre regiões justificados por requisito, com custo anual.
- [ ] Estratégia de cache e de borda para saída de conteúdo repetido.
- [ ] Contratos entre serviços revisados quanto a granularidade, tamanho de payload e compressão.
- [ ] Custo de saída dos dados incluído em decisões de fornecedor e de migração, com a isenção de troca verificada.
- [ ] Marcação de custo e registros de fluxo habilitados desde o início, com amostragem de taxa gravada; volume cobrado lido de contador exato.

**Ao revisar**

- [ ] Linhas de transferência e de intermediários separadas na fatura por tipo de uso.
- [ ] Maiores fluxos por fronteira identificados com registro de fluxo; fluxos inesperados investigados.
- [ ] Nenhum acesso a serviço do fornecedor passando por intermediário tarifado ou endereço público sem decisão.
- [ ] Fração de tráfego entre zonas medida e comparada com a esperada.
- [ ] Taxa de acerto do cache e volume na origem acompanhados.
- [ ] Alertas de anomalia de transferência ativos e testados.
- [ ] Custo unitário de rede (por usuário, por transação, por GB de produto) acompanhado ([04](./04-economia-unitaria.md)).
- [ ] Replicação entre regiões revista contra o requisito atual.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Linha de intermediário (tradução de endereços, balanceador) maior que a de computação das cargas atendidas | Desviar do intermediário o tráfego para serviços do fornecedor por caminho privado dedicado; colocar um intermediário por zona |
| Linha de transferência entre zonas alta sem requisito de alta disponibilidade correspondente | Roteamento zonal, co-localização de pares de alto volume |
| Serviços em zonas diferentes com banco ou cache em uma terceira, e leituras frequentes | Réplicas de leitura ou cache local por zona |
| Chamadas encadeadas síncronas com payloads grandes que ignoram campos não usados | Projeção de campos, contratos de granularidade grossa, compressão |
| Chamada por item em laço (N+1) entre serviços | Operação em lote, endpoint de consulta por conjunto |
| Réplica entre regiões sem leitor nem requisito de recuperação | Remover ou trocar por cópia periódica |
| Pipeline de dados que lê todo o conjunto em outra região a cada execução | Mover o processamento ao dado, ou replicar incrementalmente uma vez |
| Telemetria completa enviada entre zonas ou regiões, custo próximo ao da aplicação | Amostragem, agregação local, retenção menor, coletor por zona |
| Download repetido do mesmo objeto direto da origem | Cache de borda (com a entrega da borda na conta), cabeçalhos de validade, requisição condicional |
| Comparação de fornecedores sem custo de saída | Incluir o custo da retirada completa no cenário |
| Dados de alta massa em um fornecedor e cômputo em outro com leitura frequente | Realocar o cômputo, ou replicar o subconjunto necessário |
| Fatura de rede sem dono nem atribuição por equipe | Marcação, rateio por fluxo e responsável por fluxo cobrado |
| Custo de rede descoberto só na fatura do mês | Modelo no desenho e alertas por tipo de uso |

## Exemplo agnóstico

Modelo de custo mensal de rede a partir do mapa de fluxos. Valores de tarifa são parâmetros lidos da tabela de preços vigente, não constantes.

```text
fluxos = [
  # nome,                 origem,   destino,    fronteira,        GB_mes,  intermediarios
  ("api->cliente",        zonaA,    internet,   saida_internet,   4000,   [balanceador]),
  ("api->banco",          zonaA,    zonaB,      entre_zonas,      9000,   []),
  ("worker->objetos",     zonaA,    servico_ob, caminho_privado,  12000,  []),   # sem tarifa por volume
  ("worker->objetos(nat)",zonaA,    servico_ob, via_traducao,     DESCONHECIDO, [traducao_enderecos]),  # sem medição não é zero
  ("banco->replica_reg2", regiao1,  regiao2,    entre_regioes,    1500,   []),
]

# tarifa[entre_zonas] já é a soma dos dois sentidos cobrados
custo_fluxo(f) = f.GB_mes * (
    tarifa[f.fronteira] +
    soma(tarifa_proc[i] for i in f.intermediarios)
)

total = soma(custo_fluxo(f) for f in fluxos) + custo_fixo      # custo_fixo = 0 na base

# Cenários: cada decisão de topologia altera `fronteira` ou `intermediarios` de um fluxo
cenario("api e banco na mesma zona"):
    api->banco.fronteira = mesma_zona        # tarifa 0, mas reduz tolerância à perda de zona
cenario("replica de leitura por zona"):
    api->banco.GB_mes -= leituras_locais     # escritas continuam entre zonas
cenario("cache de borda 85% de acerto"):
    remover api->cliente
    incluir ("borda->cliente", borda, internet, entrega_borda,    4000,              [])   # todo byte entregue
    incluir ("api->borda",     zonaA, borda,    origem_para_borda, 4000 * (1 - 0.85), [balanceador])   # 600 GB
    custo_fixo += requisicoes_na_borda * tarifa_por_requisicao

# Regra de decisão
para cada cenario:
    se algum fluxo alterado pelo cenario tem GB_mes DESCONHECIDO: medir antes de decidir
    delta_custo_mensal = total(base) - total(cenario)
    delta_risco = requisito_disponibilidade_violado(cenario)
    aprovar se 12 * delta_custo_mensal > custo_de_implementar e not delta_risco
```

Com saída direta a 0,12 por GB, entrega da borda a 0,08 e origem para borda a 0,01 (tarifas ilustrativas), os 4.000 GB passam de 480 para 326 por mês antes das requisições: 320 de entrega e 6 de origem. Tratar os 85% de acerto como tráfego gratuito daria 72.

Saída esperada do exercício: tabela ordenada por custo mensal, com os três maiores fluxos destacados e a decisão (manter, reduzir, mover) registrada para cada um.

## Referências

**Livros**

- Manning (Practical FinOps), *Practical FinOps*, capítulo 9 "Network Optimization Strategies" (sumário e introdução do capítulo) — https://livebook.manning.com/book/practical-finops/chapter-9 — embasa: custos de rede se acumulam em transferência, tradução de endereços, balanceadores e serviços de borda; padrões caros (entre zonas, entre regiões, saída); caminhos privados em vez de tradução de endereços; compressão e agrupamento de transferências; co-localização de cargas dependentes; modelagem e previsão de custo de rede. Apenas sumário e introdução abertos; detalhes de preço não lidos.
- J.R. Storment e Mike Fuller, *Cloud FinOps*, capítulos sobre tarifas e visibilidade de custo — (não aberto: citado por conhecimento consolidado) — embasa: tratar transferência como fonte de gasto difícil de atribuir e exigir visibilidade por tipo de uso; confirmado em parte pelo capítulo do livro acima.
- Luiz André Barroso, Jimmy Clidaras e Urs Hölzle, *The Datacenter as a Computer*, capítulos sobre hardware de rede e custo — (não aberto: citado por conhecimento consolidado) — embasa: rede como parcela relevante e superdimensionada do custo, largura de banda decrescente com a distância hierárquica no data center; confirmado em parte pelo artigo de Greenberg et al. abaixo.

**Artigos/papers**

- Albert Greenberg, James Hamilton, David Maltz e Parveen Patel, "The Cost of a Cloud: Research Problems in Data Center Networks", ACM SIGCOMM Computer Communication Review, 2009 (página e resumo; o PDF não foi aberto) — https://www.microsoft.com/en-us/research/publication/the-cost-of-a-cloud-research-problems-in-data-center-networks/ — embasa: rede de data center como custo relevante com baixa utilização por recursos encalhados e fragmentação; geo-distribuição melhora latência e confiabilidade mas pode elevar o custo sem projeto cuidadoso.

**Blogs**

- Cloudflare Blog, "AWS's Egregious Egress" — https://blog.cloudflare.com/aws-egregious-egress/ — embasa: cobrança por volume sobre custo de trânsito por capacidade (1 Mbps a 100% ≈ 0,33 TB/mês), markup estimado, assimetria entrada × saída, tarifa de saída como retenção de clientes, queda de preço de trânsito maior que a de tarifa de saída. Posição de um fornecedor concorrente: tratar como argumento, não como fato de custo.
- Google Cloud Blog, "Networking cost optimization best practices" — https://cloud.google.com/blog/products/networking/networking-cost-optimization-best-practices — embasa: registros de fluxo para ver tráfego entre regiões e zonas, tarifa de saída variável por região (sincronizar entre regiões caras pode custar cerca de cinco vezes mais), tráfego intrazona por endereço interno sem custo, zona única versus disponibilidade, conexão dedicada para volume alto e estável, níveis de rede, eliminação de desperdício em logs. Artigo de 2019: valores podem ter mudado.
- The Duckbill Group, "Understanding Data Transfer in AWS" — https://www.duckbillhq.com/blog/understanding-data-transfer-in-aws/ — embasa: complexidade do mapa de caminhos e de preços de transferência. A página aberta traz só a introdução; o detalhe está em infográfico não lido.

**Sites/guias de referência**

- Google Cloud, "Network pricing" — https://cloud.google.com/vpc/network-pricing — embasa: categorias de tarifa (intrazona, entre zonas, entre regiões, internet) e entrada geralmente gratuita; a página foi lida em forma truncada, valores não usados.
- AWS Well-Architected Framework, Cost Optimization Pillar, "Data transfer" — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/select-the-service-to-reduce-data-transfer-costs.html — embasa: orientação do pilar para reduzir custos de transferência. A página aberta trazia só título e resumo; as demais regras (modelagem de transferência, caminhos privados, tradução de endereços na mesma zona, decisão deliberada de multirregião) coincidem com as demais fontes e com resultados de busca da prática COST08-BP02, que não foi aberta.
- Google Cloud, "Cloud CDN pricing" — https://cloud.google.com/cdn/pricing — embasa: a borda cobra por GB a entrega ao usuário, tanto em acerto quanto em falta, mais o preenchimento a partir da origem e as consultas ao cache por requisição.
- Comissão Europeia, "Data Act explained" — https://digital-strategy.ec.europa.eu/en/factpages/data-act-explained — embasa: aplicação desde 12/09/2025; encargos de troca limitados ao custo incorrido até 12/01/2027 e eliminados, inclusive os de saída de dados, a partir dessa data. A página não trata da saída no uso paralelo de fornecedores.
- Google Cloud, "Exit Cloud" — https://cloud.google.com/exit-cloud — embasa: exemplo de programa de isenção de saída com condições (aviso prévio, retirada completa do serviço, prazo e encerramento).
- InfoQ, "Data Gravity Formula" — https://www.infoq.com/news/2012/06/datagravity-formula — embasa: conceito de gravidade de dados (massa de dados atrai aplicações; relativa à rede em que o dado está; fórmula tratada como trabalho em andamento).
