---
assunto: engenharia-de-dados-e-analitica
topico: camada-semantica-e-consumo-analitico
resumo: "Como entregar dados curados a decisores e sistemas com uma única definição de métrica, pré-agregação com custo controlado, analítica embutida isolada por cliente e fluxo reverso seguro."
quando_ler: "ao definir onde vivem métricas e dimensões, ao expor dados curados a painéis, produtos ou sistemas operacionais, ou ao ver o mesmo indicador com números diferentes"
relacionados: [engenharia-de-dados-e-analitica/04-camadas-de-refinamento-de-dados, engenharia-de-dados-e-analitica/08-data-warehouse-lake-e-lakehouse, engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, engenharia-de-dados-e-analitica/20-linhagem-de-dados, engenharia-de-dados-e-analitica/21-catalogo-metadados-e-propriedade-de-dados, engenharia-de-dados-e-analitica/23-antipadroes-e-criterios-de-escolha-em-dados, banco-de-dados/22-modelagem-dimensional, banco-de-dados/21-oltp-olap-e-armazenamento-colunar, multi-tenancy, escalabilidade-e-performance, componentes-comuns-de-produto]
---
# Camada semântica e consumo analítico

## Conceitos

**Consumo analítico** é a última milha do pipeline: o ponto em que dados curados (ver [camadas de refinamento](./04-camadas-de-refinamento-de-dados.md)) viram número em painel, resposta a um analista, indicador dentro de um produto ou atributo gravado em um sistema operacional. Pipelines excelentes falham aqui quando duas pessoas perguntam "quanto faturamos?" e recebem valores diferentes. A causa raramente é dado errado; quase sempre é definição divergente.

**Camada semântica** (ou camada de métricas) é um componente entre o armazenamento analítico e todo consumidor, que guarda, em configuração versionada, três coisas:

- **Entidades e relacionamentos**: chaves de junção declaradas (quem é a chave primária de cada tabela de negócio, quais chaves estrangeiras ligam uma à outra). O caminho de junção deixa de ser escolhido por cada autor de consulta e passa a ser derivado do grafo declarado. Isso elimina junções que multiplicam linhas (fan-out) e somas infladas.
- **Dimensões**: formas de fatiar (data com granularidade, região, categoria, segmento), com a regra de cálculo definida uma vez (início da semana, fuso, o que é "região").
- **Métricas**: agregações nomeadas sobre colunas ou expressões, em tipos recorrentes: **simples** (soma, contagem, contagem distinta de uma expressão), **razão** (um numerador simples dividido por um denominador simples), **derivada** (expressão sobre outras métricas), **acumulada** (janela móvel ou acumulado até a data) e **conversão** (evento-base seguido de evento-alvo para a mesma entidade num prazo).

O consumidor pede "métrica M por dimensões D com filtro F"; a camada gera a consulta sobre o armazenamento. O autor da consulta não escreve junção nem agregação.

**Por que existe.** Sem ela, a lógica de métrica se espalha: fórmula dentro de cada painel, campo calculado em cada ferramenta de BI, consulta ad hoc de cada analista, tabela agregada de cada pipeline. Cada cópia nasce correta e diverge com o tempo (um filtro novo aplicado em um lugar só, outro fuso, outra definição de cliente ativo). Definições locais a uma ferramenta de visualização também não chegam a notebooks, pipelines nem a sistemas operacionais.

**Onde a definição pode viver** (decisão central do tópico):

| Local | Natureza | Limite |
|---|---|---|
| No painel / ferramenta de BI | Rápido para o autor; lógica presa à ferramenta | Não reutilizável fora dela; difícil de revisar e testar; diverge por cópia |
| Na transformação (tabela agregada materializada) | Número calculado uma vez, reutilizável por qualquer cliente SQL | Só cobre as combinações de dimensões pré-computadas; cada fatia nova exige novo modelo; razões e distintos não se recombinam |
| Em camada semântica própria | Definição única, consulta gerada por demanda, qualquer combinação de dimensões | Mais um componente a operar; exige disciplina de governança; pode não cobrir toda forma de cálculo |

**Atualidade versus custo.** Toda consulta analítica custa varredura e computação. Pré-computar (agregar antecipadamente) troca custo por consulta e latência por **custo de construção** e **defasagem**. Atualidade total custa mais; o desenho é escolher, por métrica, a defasagem tolerável.

**Fluxo reverso (reverse ETL).** Levar atributos calculados no repositório analítico (pontuação de lead, segmento, risco, previsão) de volta a sistemas operacionais (CRM, plataforma de campanha, sistema de atendimento) para que processos ajam sobre eles. Fecha um laço de realimentação: dado analítico influencia o sistema que gera os dados da próxima rodada. Os ganhos são reais; os riscos também (seção Regras).

**Analítica embutida.** Analítica voltada a clientes externos dentro de um produto. Difere do uso interno em três pontos: latência baixa esperada (subsegundo), alta concorrência (muitos usuários simultâneos) e controle de acesso estrito (cada cliente enxerga só o seu). O problema dominante deixa de ser "calcular certo" e passa a ser "isolar e dimensionar". Isolamento por tenant como arquitetura geral está em [multi-tenancy](../multi-tenancy/); aqui só o recorte analítico.

**Consistência entre fontes.** Números de fontes diferentes concordam quando compartilham: a mesma definição de métrica, a mesma versão de dimensões (por exemplo, o mesmo cadastro de região), o mesmo ponto de corte temporal e o mesmo tratamento de dados atrasados. Concordância não é automática nem entre duas tabelas derivadas do mesmo dado bruto.

**Fora do escopo.** Modelagem dimensional e OLAP: ver [modelagem dimensional](../banco-de-dados/22-modelagem-dimensional.md) e [OLTP, OLAP e armazenamento colunar](../banco-de-dados/21-oltp-olap-e-armazenamento-colunar.md). Relatórios e eventos de analytics de produto: ver [componentes comuns de produto](../componentes-comuns-de-produto/). Experimentação: ver [produto, UX e processo](../produto-ux-e-processo/). Cache: ver [escalabilidade e performance](../escalabilidade-e-performance/).

## Regras

### Definição única de métrica

1. **DEVE** existir exatamente uma definição autoritativa por métrica de negócio, em configuração versionada em repositório de código, com revisão por pares e aprovação de um dono de negócio. Porque: sem versionamento e dono, a definição vira opinião e volta a se copiar.
2. **DEVE** toda métrica ter nome canônico, descrição de negócio, unidade, fórmula, filtros embutidos, dimensões permitidas, granularidade temporal e dono. Porque: o consumidor precisa saber o que o número significa sem ler SQL.
3. **DEVE** a definição de métrica viver na camada semântica (ou, na ausência dela, em um único módulo de transformação compartilhado), nunca no painel. Porque: lógica no painel não se reutiliza, não se testa e diverge por cópia.
4. **DEVE** todo consumidor (painéis, notebooks, aplicações, exportações, fluxo reverso) obter a métrica pela camada, não recalcular a partir das tabelas. Porque: uma única exceção reintroduz a divergência que a camada existe para eliminar.
5. **DEVE** razões e médias serem definidas como razão de duas somas (numerador e denominador) e recombinadas a partir delas, nunca como média de médias já calculadas. Porque: razões e médias não são aditivas; recombinar resultados pré-calculados dá número errado.
6. **DEVE** as junções entre tabelas de negócio serem derivadas de entidades declaradas (chaves primárias, estrangeiras e cardinalidade), não escritas à mão por consulta. Porque: junção livre causa multiplicação de linhas e somas infladas, o erro mais comum e mais silencioso.
7. **DEVE** cada dimensão temporal declarar a granularidade, o fuso e o início de semana adotados. Porque: "semana" e "dia" divergem entre equipes que escolhem fusos diferentes.
8. **DEVE** mudança de definição de métrica ser tratada como mudança de contrato: versionada, comunicada, com data de vigência e decisão explícita sobre recalcular o histórico. Porque: número que muda sem aviso destrói a confiança; ver [contratos de dados](./19-contratos-de-dados.md).
9. **DEVERIA** a camada semântica ser acessível por interface que os consumidores já usam (consulta em linguagem de banco de dados, além de API), de modo que analistas combinem métricas governadas com SQL próprio. Porque: se a camada exigir abandonar as ferramentas habituais, as pessoas a contornam.
10. **DEVERIA** o modelo semântico se apoiar sobre tabelas da camada curada, já conformadas e testadas (ver [camadas de refinamento](./04-camadas-de-refinamento-de-dados.md) e [qualidade de dados](./16-qualidade-de-dados.md)), nunca sobre dado bruto. Porque: a camada semântica padroniza definição, não limpa dado sujo.
11. **DEVERIA** o catálogo expor as métricas com dono, descrição e linhagem até as tabelas de origem (ver [catálogo e propriedade](./21-catalogo-metadados-e-propriedade-de-dados.md) e [linhagem](./20-linhagem-de-dados.md)). Porque: descoberta e confiança dependem de saber quem responde pelo número.
12. **EVITAR** campos calculados e fórmulas de negócio dentro de ferramentas de visualização. Porque: criam definições paralelas invisíveis ao resto da organização.
13. **EVITAR** uma tabela agregada por pergunta como substituto da camada semântica. Porque: a combinação de dimensões cresce combinatoriamente e cada tabela nova vira mais uma cópia da regra.

### Pré-agregação e atualidade

14. **DEVE** a pré-agregação ser decisão por métrica e por padrão de consulta medido, não regra global. Porque: só vale materializar o que é consultado com frequência e é caro de calcular.
15. **DEVE** a pré-agregação conter todas as dimensões e filtros que as consultas-alvo usam, com granularidade temporal igual ou mais fina que a pedida. Porque: consulta que exige dimensão ausente não consegue ser atendida e cai no detalhe, sem ganho.
16. **DEVE** cada pré-agregação declarar a política de atualização (intervalo ou gatilho de mudança na origem) e a defasagem máxima tolerada, e a defasagem ser comunicada a quem consome. Porque: número antigo sem aviso gera divergência aparente entre telas.
17. **DEVE** medidas pré-agregadas ser aditivas (soma, contagem, mínimo, máximo) ou aproximações decomponíveis; contagem distinta exata e médias DEVEM ser reconstruídas a partir de componentes aditivos (soma e contagem) ou tratadas por aproximação declarada. Porque: não dá para somar distintos de fatias diferentes sem dupla contagem.
18. **DEVERIA** a pré-agregação ser particionada por tempo, com recomputação incremental apenas da janela em que dado ainda muda (dados atrasados, correções), e histórico fechado imutável. Porque: reconstruir tudo a cada ciclo custa caro e é desnecessário; ver [backfill e reprocessamento](./07-backfill-e-reprocessamento.md).
19. **DEVERIA** a camada semântica escolher automaticamente a pré-agregação aplicável e cair no detalhe quando nenhuma serve, de forma transparente ao consumidor. Porque: o consumidor não deve precisar saber que tabela usar; a escolha manual reintroduz divergência.
20. **DEVERIA** existir uma combinação "tempo quase real" para métricas que exigem atualidade: histórico materializado mais trecho recente calculado sobre o dado novo. Porque: reconcilia custo baixo para o passado com atualidade para o presente.
21. **EVITAR** pré-agregar sem medir: criar rollups especulativos por hábito. Porque: cada rollup é custo recorrente de construção, armazenamento e operação, e mais uma defasagem a explicar.
22. **EVITAR** que o tempo de atualização da pré-agregação seja o único controle de frescor. Porque: dado que chega atrasado na origem já fechou a janela; a política precisa considerar a janela de correção.

### Fluxo reverso (analítico para operacional)

23. **DEVE** todo fluxo reverso ter dono, contrato do que é enviado (campos, tipos, frequência, chave de destino) e destino idempotente (reenviar o mesmo lote não duplica nem corrompe). Porque: repetição e reprocesso são normais em pipelines; o destino operacional não pode sofrer com isso.
24. **DEVE** o sistema operacional receber o atributo derivado como dado **de leitura** que ele não recalcula nem edita, com a origem e a data de cálculo visíveis. Porque: duas fontes de verdade para o mesmo atributo geram conflito e correção manual.
25. **DEVE** o fluxo reverso passar por validação de qualidade antes de sair (completude, faixa de valores, volume esperado) e ter limites de segurança (limite de volume, de gasto quando dispara ação paga, parada automática em anomalia). Porque: dado ruim ou modelo defeituoso se propaga rápido a sistemas que agem sobre ele.
26. **DEVE** o fluxo reverso respeitar limites de taxa e de carga do sistema operacional de destino, em lotes e fora do pico, quando for o caso. Porque: o destino atende usuários em tempo real e não foi dimensionado para carga analítica.
27. **DEVERIA** a lógica de negócio que decide uma ação operacional permanecer no sistema operacional, com o repositório analítico fornecendo apenas insumos (pontuações, segmentos). Porque: levar regra de negócio para uma plataforma analítica central agrava os problemas de arquiteturas centralizadas e esconde a regra de quem opera o processo.
28. **DEVERIA** o fluxo reverso preferir dados agregados de várias fontes (que só o repositório central possui) a devolver cópia de dado que o sistema operacional já produz. Porque: devolver o que já existe cria laço inútil e risco de divergência.
29. **DEVERIA** o monitoramento acompanhar o laço de realimentação (o dado enviado altera o comportamento que gera o dado seguinte) e detectar autoamplificação. Porque: um modelo que influencia a própria população de treino ou de medição se deteriora sem alarme.
30. **EVITAR** fluxo reverso para sistemas transacionais críticos a partir de uma plataforma analítica grande e difusa. Porque: aumenta o acoplamento, a superfície de falha e a ambiguidade de propriedade.
31. **EVITAR** usar o fluxo reverso para sincronização bidirecional em tempo real de entidades de negócio. Porque: é integração operacional, com requisitos de consistência e latência que a cadeia analítica não oferece; ver [integração e legado](../integracao-e-legado/).

### Analítica embutida, isolamento e limites

32. **DEVE** a identidade do cliente chegar à camada de consulta por credencial assinada pelo backend e verificada pela camada, de modo que o cliente carregue a credencial mas não possa alterar suas afirmações (cliente, papel, escopo). Porque: filtro vindo do navegador ou do corpo da requisição é falsificável.
33. **DEVE** o filtro de isolamento ser aplicado na camada de consulta **antes** de a consulta ser gerada ou executada, e nunca na interface nem depois de os dados terem sido lidos. Porque: filtrar no cliente não protege nada; filtrar depois da leitura já expôs os dados ao processo.
34. **DEVE** restrição por linha e por coluna ficar em um lugar único e governado, que toda superfície (painel, API, exportação) herde. Porque: filtro por endpoint espalha segurança em lógica de aplicação e basta esquecer um.
35. **DEVE** atributos sensíveis proibidos ao cliente estar ausentes da resposta, não apenas ocultos na interface. Porque: o que chega ao navegador pode ser lido.
36. **DEVE** toda chave de cache e toda pré-agregação compartilhável incluir o contexto de isolamento (cliente, papel) ou ser particionada por ele. Porque: chave só por forma de consulta entrega o resultado de um cliente a outro.
37. **DEVE** haver limites por cliente: concorrência máxima, tempo máximo de consulta, volume máximo de linhas e de bytes varridos, com fila ou rejeição explícita. Porque: sem eles, um cliente com consulta pesada degrada todos (vizinho barulhento).
38. **DEVERIA** cargas de analítica externa rodarem em recursos computacionais separados das cargas internas e de pipelines (isolamento de carga), com dimensionamento por classe de cliente. Porque: concorrência interna de equipes e pipelines compete por computação com o produto.
39. **DEVERIA** a analítica embutida atender as consultas comuns por pré-agregação, deixando o detalhe para exploração limitada. Porque: subsegundo com alta concorrência exige consulta barata e previsível.
40. **DEVERIA** haver teste automatizado de vazamento: executar a mesma consulta como dois clientes em sequência e verificar que cada um recebe só os seus números, inclusive com cache quente. Porque: é o defeito mais grave e o mais fácil de introduzir sem perceber.
41. **EVITAR** um banco ou repositório separado por cliente como única estratégia. Porque: isolamento forte, mas migração, operação e analítica transversal custam caro; o modelo híbrido (compartilhado por padrão, isolado para quem exige) costuma ser melhor.
42. **EVITAR** expor ao cliente final consulta livre sobre o repositório analítico. Porque: custo imprevisível e superfície de abuso.

### Consistência entre fontes

43. **DEVE** números que o negócio compara (financeiro, operacional, produto) vir da mesma definição e da mesma camada, com o mesmo ponto de corte temporal ("dados até") exibido junto. Porque: diferença de corte parece divergência de definição.
44. **DEVE** dimensões compartilhadas (cliente, região, produto) usar um único cadastro conformado, com a mesma chave em todos os modelos. Porque: dimensões duplicadas divergem e dividem o mesmo fato de formas diferentes.
45. **DEVERIA** existir reconciliação automática entre a métrica da camada e a fonte autoritativa (ex.: total do razão contábil), com tolerância e alerta. Porque: a camada só garante consistência interna; erro de origem precisa ser detectado.
46. **DEVERIA** consumidores com divergência reproduzirem a consulta pela camada antes de abrir incidente, com o rastro da definição e da linhagem. Porque: reduz o diagnóstico a comparar definição e corte.
47. **DEVERIA** a confiança ser tratada como requisito de primeira classe: validação, observabilidade e acordos de nível de serviço sobre a entrega dos números. Porque: o consumo analítico só funciona se quem decide confia no número; ver [observabilidade de dados](./17-observabilidade-de-dados.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Mais de uma ferramenta, equipe ou sistema consome a mesma métrica | Definir a métrica em camada semântica única, versionada | Uma única ferramenta e poucas métricas: manter definição centralizada na transformação e documentar |
| A métrica é consultada por poucas combinações fixas de dimensões | Tabela agregada na transformação | Muitas combinações ou fatiamento livre: camada semântica gerando consulta sob demanda |
| Consulta frequente, cara e tolerante a defasagem | Pré-agregar, com política de atualização declarada | Consulta rara ou barata: consultar o detalhe |
| Métrica exige atualidade de segundos ou minutos | Histórico pré-agregado mais trecho recente calculado sobre dado novo | Defasagem de horas aceita: atualização periódica simples |
| Medida não é aditiva (distinto exato, mediana, razão) | Armazenar componentes aditivos, ou usar aproximação decomponível declarada | Distinto exato indispensável: consultar o detalhe com orçamento e limite de custo |
| Atributo derivado agrega várias fontes e o processo operacional precisa dele | Fluxo reverso em lote, idempotente, validado, com dono | O dado já existe no sistema operacional: não devolver; compartilhar a leitura pela camada de consumo |
| O destino operacional é transacional e crítico | Evitar fluxo reverso direto; entregar por interface própria do destino, com limites, ou por consulta sob demanda | Destino de apoio (campanha, relacionamento) e atributo não crítico: fluxo reverso com guardas |
| Clientes externos consultam analítica | Credencial assinada, filtro na camada, limites por cliente, carga isolada | Só uso interno: controle de acesso por papel e isolamento entre equipes bastam |
| Poucos clientes exigem isolamento contratual | Híbrido: base compartilhada com restrição por linha; instância dedicada para quem exige | Muitos clientes homogêneos: compartilhado com restrição por linha |
| Número diverge entre duas telas | Comparar definição, versão de dimensões, corte e dados atrasados antes de investigar o dado | Definições idênticas e corte igual: investigar qualidade e pipeline |
| A camada semântica ainda não existe e a dor é a divergência | Começar pelas 5 a 10 métricas mais disputadas, com dono e teste | Não existe nenhuma métrica disputada: adiar |

> Nota (posição minoritária): parte da prática trata a camada semântica como funcionalidade da ferramenta de BI (modelo dentro da ferramenta), e a literatura mais ampla, incluindo capítulos de referência de engenharia de dados, aceita essa forma como camada semântica. A posição dominante adotada aqui é a camada independente da ferramenta, acessível por interface de banco de dados ou API, porque o objetivo é a mesma definição fora da visualização também. Outra nota minoritária: um relatório de tendências de tecnologia colocou o fluxo reverso na categoria de práticas a evitar, por receio de que fornecedores empurrem lógica de negócio para plataformas centralizadas; adotamos a posição de uso permitido com cautela (regras 23 a 31) porque o fluxo tem casos legítimos, como agregação de várias fontes, e o risco central, lógica de negócio na plataforma central, está tratado pela regra 27.

## Checklist

**Ao planejar**

- [ ] Listar as métricas que decisores comparam e que hoje têm mais de uma definição; escolher as mais disputadas para começar.
- [ ] Definir dono de negócio e dono técnico de cada métrica.
- [ ] Decidir onde a definição vive (camada semântica, transformação central) e proibir recálculo em painéis.
- [ ] Declarar entidades, chaves e cardinalidade; fuso, início de semana e granularidade temporal padrão.
- [ ] Levantar os padrões de consulta reais e a defasagem tolerada por métrica antes de pré-agregar.
- [ ] Classificar cada medida como aditiva ou não e escolher a estratégia (componentes, aproximação, detalhe).
- [ ] Para fluxo reverso: listar destino, campos, frequência, chave, idempotência, dono, limites e plano de parada.
- [ ] Para analítica externa: definir modelo de isolamento, credencial assinada, limites por cliente e metas de latência e concorrência.
- [ ] Definir a reconciliação com fontes autoritativas e o formato de exibição do corte de dados.

**Ao revisar**

- [ ] Nenhuma fórmula de negócio fora da camada (painéis, exportações, notebooks, serviços).
- [ ] Toda métrica tem nome, descrição, unidade, fórmula, dono e versão; mudança passou por revisão.
- [ ] Razões e médias recombinadas de componentes, não de resultados já calculados.
- [ ] Testes automatizados comparam a métrica da camada com um cálculo de referência e com a fonte autoritativa.
- [ ] Pré-agregações têm política de atualização, janela de correção e defasagem visível; não há rollup sem consulta que o use.
- [ ] Chaves de cache e pré-agregações compartilhadas incluem o contexto de isolamento.
- [ ] Teste de vazamento entre clientes passa com cache quente.
- [ ] Limites por cliente (concorrência, tempo, volume) estão ativos e há rejeição explícita.
- [ ] Fluxo reverso é idempotente, validado antes de sair, com limites e alarme de volume; o destino trata o dado como somente leitura.
- [ ] Divergência entre telas tem procedimento de diagnóstico documentado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duas telas mostram valores diferentes para a mesma métrica | Identificar a definição de cada uma; centralizar na camada; desativar a cópia |
| Fórmula de métrica dentro de campo calculado da ferramenta de BI | Mover para a camada semântica; o painel só consome |
| "Receita" tem três versões com nomes quase iguais | Um nome canônico, versões renomeadas ou aposentadas, dono único |
| Dezenas de tabelas agregadas, cada uma para uma pergunta | Camada semântica com pré-agregações selecionadas por medição |
| Média de médias ou soma de distintos entre fatias | Recombinar de componentes aditivos; aproximação declarada |
| Soma inflada após juntar duas tabelas de fatos | Declarar entidades e cardinalidade; junção derivada, com agregação antes da junção |
| Painel "lento" resolvido com pré-agregação para tudo | Medir; pré-agregar só o que é frequente e caro |
| Pré-agregação desatualizada sem aviso ao usuário | Política de atualização declarada e "dados até" exibido |
| Métrica que muda a definição sem aviso e quebra o histórico | Versionar a definição, decidir sobre recálculo, comunicar |
| Fluxo reverso grava direto em tabelas transacionais críticas | Entregar por interface própria do destino, em lote, com limites |
| Sistema operacional edita o atributo recebido e o próximo lote o sobrescreve | Atributo somente leitura no destino; correção na origem analítica |
| Fluxo reverso sem validação dispara campanha ou cobrança erradas | Validar antes de enviar; limite de volume e de gasto; parada automática |
| Filtro de cliente aplicado no front-end ou depois da consulta | Filtro na camada, a partir de credencial assinada |
| Cache serve o resultado de um cliente a outro | Chave com contexto de isolamento; teste de vazamento |
| Um cliente com consulta pesada derruba o painel de todos | Limites por cliente, fila, carga isolada |
| Consulta livre ao repositório analítico exposta ao cliente final | API de consultas governadas pela camada, com limites |
| A camada semântica sobre dado bruto, "para ganhar tempo" | Construir sobre a camada curada; a camada padroniza, não limpa |
| Métrica sem dono: ninguém responde quando diverge | Dono de negócio e dono técnico registrados no catálogo |

## Exemplo agnóstico

Definição de métricas em configuração declarativa neutra (pseudoconfiguração):

```
entidade pedido      chave_primaria: id_pedido
entidade cliente     chave_primaria: id_cliente
relacao  pedido -> cliente   (muitos para um, por id_cliente)

dimensao data_pedido     tipo: tempo   granularidade: dia   fuso: UTC   inicio_semana: segunda
dimensao tenant          origem: pedido.tenant       # isolamento da analítica embutida
dimensao regiao          origem: cliente.regiao_conformada
dimensao categoria       origem: pedido.categoria

metrica receita_bruta    tipo: simples   agregacao: soma   expr: pedido.valor_total
                         dono: financeiro   versao: 3   vigente_desde: 2026-01-01
metrica clientes_ativos  tipo: simples   agregacao: contagem_distinta   expr: pedido.id_cliente
metrica receita_por_cliente  tipo: razao
                         numerador: receita_bruta
                         denominador: clientes_ativos
```

Consulta do consumidor (a camada resolve junções e escolhe pré-agregação):

```
SELECIONAR METRICA receita_por_cliente
           POR regiao, data_pedido(mes)
           FILTRO categoria = "A"
           PERIODO 2026-01-01 .. 2026-06-30
```

Política de pré-agregação por consulta frequente:

```
pre_agregacao receita_diaria
    medidas:        receita_bruta                  # aditiva
    dimensoes:      tenant, regiao, categoria      # sem tenant, não serve a consulta isolada
    tempo:          data_pedido, granularidade dia
    particao:       mes
    atualizacao:    a cada 1 hora
    janela_de_correcao: 7 dias                     # só recompõe partições dessa janela
    defasagem_maxima: 2 horas
# clientes_ativos (distinto exato) não entra: guardar componentes ou usar aproximação declarada
```

Regra de escolha em tempo de consulta:

```
aplicar antes o predicado de isolamento do contexto     # ele conta como filtro no casamento abaixo
se todas as medidas da consulta forem aditivas
   e dimensoes_e_filtros da consulta forem subconjunto das da pre_agregacao
   e granularidade_pedida >= granularidade_da_pre_agregacao
   e fuso e janela forem compatíveis:
        usar pre_agregacao
senao:
        consultar o detalhe curado (com limite de custo)
# pré-agregação sem a dimensão de isolamento nunca é elegível em consulta com contexto
```

Isolamento em analítica embutida:

```
requisicao do cliente
  -> backend autentica e emite credencial assinada {tenant: T42, papel: leitor, validade: 15min}
  -> camada verifica assinatura; rejeita se alterada ou expirada
  -> camada acrescenta predicado "tenant = T42" antes de gerar a consulta e de escolher pré-agregação
  -> chave_de_cache = hash(forma_da_consulta, tenant, papel)
  -> executa em pool de computação "externo" com limites
        concorrencia_por_tenant: 5   tempo_maximo: 10s   linhas_maximas: 100000
  -> excedeu: rejeita ou enfileira com resposta explícita
```

Fluxo reverso seguro:

```
etapa 1  validar lote: volume dentro de ±30% da média; campos obrigatórios completos; valores em faixa
etapa 2  se falhar: parar, alertar o dono, não enviar
etapa 3  enviar em lotes pequenos, com chave de destino (upsert idempotente) e taxa limitada
etapa 4  gravar no destino em campos somente leitura, com origem e data_de_calculo,
         somente se data_de_calculo do lote > a gravada     # lote antigo reenviado não volta o valor
etapa 5  registrar o lote enviado; comparar total enviado e total aceito
```

## Referências

**Livros**

- Joe Reis e Matt Housley, *Fundamentals of Data Engineering*, cap. 9 (Serving Data for Analytics, Machine Learning, and Reverse ETL) — https://bookssummary.netlify.app/docs/books/fundamentals-of-data-engineering/fode_09 — embasa: confiança como critério central de servir dados, definição de lógica de métrica uma vez em camada semântica, analítica embutida (baixa latência, alta concorrência, acesso estrito), isolamento de carga e consulta federada sem sobrecarregar produção, fluxo reverso com laço de realimentação e guardas (resumo por capítulo; o texto integral do livro não foi aberto: a página da editora respondeu 403)
- Ralph Kimball e Margy Ross, *The Data Warehouse Toolkit* (não aberto: citado por conhecimento consolidado, cap. 4 e cap. 2 sobre dimensões conformadas e matriz de barramento) — embasa: dimensões conformadas e fatos compartilhados como base de números consistentes entre fontes; o conteúdo foi confirmado por outra fonte aberta (regras 43 e 44 apoiadas também pelo resumo de Reis e Housley acima)

**Artigos/papers**

- Não aplicável: nenhum artigo ou paper acadêmico foi aberto para este tópico.

**Blogs**

- Benn Stancil, texto sobre a camada de métricas — https://benn.substack.com/p/metrics-layer — embasa: ausência de repositório central de métricas como problema, definições presas em ferramentas de BI, limite das tabelas agregadas pré-computadas, camada que recebe pedido de métrica e devolve consulta, acesso como se fosse um banco de dados
- Cube, "How to secure multi-tenant embedded analytics" — https://cube.dev/articles/how-to-secure-multi-tenant-embedded-analytics — embasa: credencial assinada com o contexto do cliente, filtro aplicado antes da geração da consulta, restrições por linha e coluna na camada, chave de cache e pré-agregação com contexto de isolamento, modelo híbrido de isolamento (material de fornecedor; tratar como perspectiva)

**Sites/guias de referência**

- Documentação do dbt, "About MetricFlow" — https://docs.getdbt.com/docs/build/about-metricflow — embasa: grafo semântico, entidades, dimensões, tipos de métrica (simples, razão, derivada, acumulada, conversão), definição única em configuração versionada, junção derivada de entidades
- Documentação do Cube, visão geral da modelagem — https://docs.cube.dev/docs/data-modeling/overview — embasa: cubos, medidas, dimensões, medidas filtradas e calculadas, camada de visões como interface do consumidor que permite mudar o modelo sem quebrar consumidores
- Documentação do Cube, regras de correspondência de pré-agregações — https://docs.cube.dev/docs/pre-aggregations/matching-pre-aggregations.md — embasa: critérios para uma consulta usar uma pré-agregação (medidas aditivas, dimensões e filtros contidos, granularidade, fuso), queda para a fonte quando nada corresponde
- Documentação do Cube, referência de pré-agregações — https://docs.cube.dev/reference/data-modeling/pre-aggregations — embasa: tipos de rollup, medidas aditivas (contagem, soma, mínimo, máximo, distinto aproximado), política de atualização, particionamento por tempo, atualização incremental com janela, combinação de histórico e dado recente
- Thoughtworks Technology Radar, "Reverse ETL" — https://www.thoughtworks.com/radar/techniques/reverse-etl — embasa: posição minoritária cautelosa sobre fluxo reverso, risco de levar lógica de negócio a plataformas centralizadas, casos legítimos (agregação de várias fontes, arquiteturas de transição)
