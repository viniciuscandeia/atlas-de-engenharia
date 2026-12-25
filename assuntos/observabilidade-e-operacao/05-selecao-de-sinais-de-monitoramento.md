---
assunto: observabilidade-e-operacao
topico: selecao-de-sinais-de-monitoramento
resumo: "Método para decidir o que medir em serviços, filas, jobs e recursos: sinais dourados, taxa-erros-duração, utilização-saturação-erros, métricas de negócio, indicadores antecedentes e o que não medir."
quando_ler: "ao projetar a instrumentação de um serviço, fila, job ou recurso novo, ao montar o painel inicial de um componente ou ao revisar cobertura de monitoramento depois de um incidente"
relacionados: [observabilidade-e-operacao/01-fundamentos-de-observabilidade-e-operabilidade, observabilidade-e-operacao/02-instrumentacao-de-aplicacoes, observabilidade-e-operacao/04-metricas-tipos-modelo-e-cardinalidade, observabilidade-e-operacao/10-dashboards-e-visualizacao-operacional, observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta, observabilidade-e-operacao/16-observabilidade-de-dependencias-e-processamento-assincrono, observabilidade-e-operacao/25-metricas-operacionais-e-antipadroes, escalabilidade-e-performance, banco-de-dados/24-operacao-e-saude-do-banco]
---
# Seleção de sinais: o que medir em cada componente

## Conceitos

**Sinal** é uma medição escolhida por ter uma decisão ou uma hipótese de diagnóstico associada. Coletar é barato; olhar é caro. A seleção de sinais é o ato de decidir, por componente, o conjunto pequeno que responde a duas perguntas: **o que está quebrado** (sintoma) e **por quê** (causa possível).

**Sintoma versus causa.** Sintoma é o que o usuário ou o chamador percebe (erros, lentidão, dado errado). Causa é uma condição interna que pode produzir o sintoma (conexões recusadas por uma dependência, CPU saturada, perda de pacotes). Em sistemas em camadas, a causa de uma equipe é o sintoma de outra. Sinais de sintoma alimentam alertas e o painel de entrada; sinais de causa alimentam diagnóstico.

**Duas famílias de sinais, uma por tipo de componente:**

| Família | Aplica-se a | Pergunta | Sinais |
|---|---|---|---|
| Trabalho (work) | Serviços, endpoints, consumidores de fila, jobs | O sistema está entregando o que prometeu? | taxa, erros, duração |
| Recurso (resource) | CPU, memória, disco, rede, pools, filas, conexões, cotas | O recurso está limitando o trabalho? | utilização, saturação, erros |

**Sinais dourados.** Quatro sinais mínimos para qualquer sistema voltado a usuário:

- **Latência**: tempo para atender uma requisição, medido separadamente para sucesso e para falha (um erro lento é pior que um erro rápido, e erros rápidos puxam a média para baixo).
- **Tráfego**: demanda sobre o sistema, em unidade própria do sistema (requisições por segundo, sessões simultâneas, transações por segundo).
- **Erros**: taxa de requisições que falham, em três formas: explícitas (código de falha), implícitas (resposta de sucesso com conteúdo errado) e por política (resposta mais lenta que o limite acordado conta como erro).
- **Saturação**: quão cheio está o recurso mais restrito. Muitos sistemas degradam bem antes de 100% de utilização; latência de cauda crescente é frequentemente o primeiro sinal de saturação. Previsão de esgotamento ("disco enche em 4 horas") também é saturação.

**Método taxa-erros-duração (RED).** Para cada serviço: taxa de requisições por segundo, quantas falham, quanto demoram. É o subconjunto de trabalho dos sinais dourados, sem saturação. Valor principal: conjunto idêntico em todos os serviços, o que dá visão uniforme da arquitetura e permite que alguém esteja de plantão para código que não escreveu.

**Método utilização-saturação-erros (USE).** Para cada recurso: **utilização** (fração do tempo ocupado ou da capacidade usada), **saturação** (trabalho extra que o recurso não consegue atender, tipicamente comprimento de fila) e **erros** (contagem de eventos de erro). Leitura: utilização de 100% indica gargalo e valores acima de ~70% já podem causar problemas, pois médias longas escondem rajadas a 100%; qualquer saturação diferente de zero merece atenção; erros diferentes de zero merecem investigação. Utilização baixa, sem saturação e sem erros elimina o recurso da suspeita.

**Relação entre os três.** Sinais dourados ≈ RED + saturação. RED é visão do serviço (orientada ao trabalho); USE é visão da máquina e dos recursos. São complementares: RED mostra o sintoma, USE aponta recurso candidato à causa. Este tópico usa os métodos para decidir o que expor e o que pôr no painel. O uso deles como roteiro de investigação de desempenho está em [escalabilidade-e-performance](../escalabilidade-e-performance/).

**Medição pelo cliente e pelo servidor.** O servidor vê o que chegou a ele; o cliente (ou um sonda externa) vê o que o usuário viveu, incluindo falhas antes do servidor (DNS, rede, balanceador, fila de conexão). Diferença entre as duas medições é diagnóstico em si. Detalhes de sondas em [15-monitoramento-sintetico-e-de-caixa-preta](./15-monitoramento-sintetico-e-de-caixa-preta.md).

**Indicador antecedente (leading).** Sinal que muda antes do impacto no usuário: profundidade e idade de fila, margem até um limite ou cota, taxa de crescimento de disco, dias até expirar um certificado, atraso de réplica, atraso de um pipeline. Contrasta com indicador de efeito (lagging): taxa de erro já visível ao usuário.

**Métrica de negócio como sinal de saúde.** Contagem ou taxa de eventos que representam valor entregue (pedidos concluídos, pagamentos aprovados, cadastros finalizados, mensagens entregues). Detecta falhas que sinais técnicos não veem, porque o sistema responde "com sucesso" sem produzir o resultado esperado.

**Escopo.** A formalização desses sinais como SLI está em [11-indicadores-de-nivel-de-servico](./11-indicadores-de-nivel-de-servico.md). Cardinalidade e tipos de métrica estão em [04-metricas-tipos-modelo-e-cardinalidade](./04-metricas-tipos-modelo-e-cardinalidade.md). Saúde específica de banco está em [banco-de-dados/24-operacao-e-saude-do-banco](../banco-de-dados/24-operacao-e-saude-do-banco.md). Planejamento de capacidade está em [escalabilidade-e-performance](../escalabilidade-e-performance/).

## Regras

### Mínimo por tipo de componente

1. **DEVE** expor, em todo serviço que atende requisições, taxa, erros e duração por operação, com contagem registrada quando a requisição termina. Porque: contagem, erro e latência alinhados na mesma medição permitem calcular razões sem inconsistência.
2. **DEVE** expor saturação do recurso mais restrito de cada serviço (pool de threads ou conexões em uso, fila interna, memória, descritores) além de RED. Porque: RED só mostra o problema depois que ele chega ao usuário; saturação o antecipa.
3. **DEVE** medir, em toda fila ou canal assíncrono, profundidade, idade do item mais antigo (ou tempo de espera na fila), taxa de entrada, taxa de saída e itens em processamento. Porque: profundidade sozinha é ambígua (1.000 itens podem ser normais ou um dia de atraso); idade traduz fila em atraso percebido.
4. **DEVE** medir, em todo job em lote, o instante do último sucesso (como carimbo de data e hora, não como "tempo desde"), a duração da execução e o instante da última conclusão, com sucesso ou falha. Porque: job que para de rodar não emite erro; só a ausência de sucesso recente o revela. Carimbo permite calcular a idade no momento da consulta.
5. **DEVE** medir, em todo pipeline de processamento contínuo, por estágio: itens que entram, em processamento, que saem e instante do último item processado. **DEVERIA** passar um item-sentinela periódico e registrar seu carimbo em cada estágio. Porque: o atraso fim a fim é medido diretamente e o estágio travado aparece.
6. **DEVE** medir, em todo recurso físico ou lógico limitado (CPU, memória, disco, rede, pool, descritores, conexões, threads, cota), utilização, saturação e erros. Porque: é o roteiro mínimo para eliminar ou apontar gargalos sem conhecer as entranhas do software.
7. **DEVE** medir, para cada dependência chamada (outro serviço, banco, cache, broker, provedor externo), taxa, erros e duração do ponto de vista do chamador, por operação e por código de resposta. Porque: sem isso só se adivinha se a dependência causou a falha.
8. **DEVERIA** instrumentar a biblioteca cliente de chamadas uma única vez, de forma compartilhada, em vez de cada chamada. Porque: novas dependências ficam cobertas automaticamente e os nomes de métrica ficam consistentes.
9. **DEVERIA** contar com as mesmas métricas e nomes básicos em todos os serviços, via biblioteca comum ou camada de rede compartilhada. Porque: painéis e alertas padrão passam a servir para todo serviço novo.
10. **DEVE** registrar mudanças intencionais como sinal: versão do artefato em execução, estado de chaves de funcionalidade, versão de configuração dinâmica. Porque: a primeira pergunta em incidente é "o que mudou", e correlacionar sinal com mudança exige que a mudança seja um dado.
11. **DEVE** expor, em todo certificado, credencial ou licença com validade, o instante de expiração (ou dias restantes) e **DEVE** manter alerta separado para "já expirou". Porque: regra de "dias restantes" deixa de casar depois que o prazo passa e o certificado vencido some do alerta.
12. **DEVERIA** expor, para toda cota ou limite (do provedor, do contrato, de sistema operacional), uso corrente e limite como duas séries, e derivar margem. Porque: esgotamento de cota é falha previsível e evitável.

### Latência, erros e cardinalidade da medição

13. **DEVE** medir latência como distribuição (histograma ou percentis agregáveis), não só como média. **DEVERIA** acompanhar p50, p95 e p99, e p99.9 em serviços com muitas chamadas em cadeia. Porque: média de 100 ms pode conviver com 1% das requisições a 5 s, e o p99 de um backend vira a mediana de quem depende de vários backends.
14. **DEVE** medir latência de sucesso e de falha em separado. Porque: rejeições rápidas (validação, limitação de taxa) melhoram a média e escondem lentidão real.
15. **DEVERIA** separar latência por classe de tamanho de requisição ou resposta quando o custo varia muito com o tamanho. Porque: requisições grandes e pequenas misturadas borram a distribuição.
16. **DEVE** classificar erros por origem: erro do cliente (requisição inválida, não autorizada, não encontrada), erro do servidor (defeito, exceção, recurso esgotado, tempo esgotado interno) e erro de dependência (falha ao chamar terceiro). Porque: só erro do servidor e de dependência consomem confiabilidade do serviço; misturar origens faz o alerta disparar por culpa do chamador ou esconder defeito real.
17. **DEVE** contar erros implícitos e por política: resposta de sucesso com conteúdo inválido, resposta acima do limite acordado, resultado vazio onde se esperava dado. **DEVERIA** capturar os que não aparecem em código de status com sonda ponta a ponta ou verificação de negócio. Porque: contagem de falhas do balanceador só vê falha completa.
18. **DEVE** separar erros esperados de erros prováveis de defeito (ex.: falha de escrita condicional por concorrência versus requisição malformada vinda de código próprio). Porque: erro esperado alto é carga normal; erro inesperado baixo pode ser defeito.
19. **DEVE** emitir, para cada contador de falha, também o contador de tentativas. Porque: a razão de falha é o que importa, e ela não se reconstrói só com falhas.
20. **DEVE** inicializar com zero as séries que se sabe que existirão (cada código de resposta, cada motivo de erro). Porque: série que só nasce no primeiro evento faz "sem dados" parecer "sem problemas" e quebra a taxa na primeira ocorrência.
21. **DEVE** usar contadores monotonicamente crescentes para eventos e calcular taxas por janela na consulta. Contar também reinícios e términos anormais, medidos de fora do processo. Porque: contador tolera perda de coleta, mas no reinício perde o que ainda não foi coletado; em laço de reinício os erros que derrubam o processo somem e a taxa de erro interna tende a zero.
22. **EVITAR** rótulos de alta cardinalidade (identificador de usuário, de requisição, de pedido) em métricas. Porque: explode o custo e a lentidão de consulta; esse detalhe pertence a logs e rastros ([04-metricas-tipos-modelo-e-cardinalidade](./04-metricas-tipos-modelo-e-cardinalidade.md)).

### Cliente, servidor e ponto de vista

23. **DEVE** medir tanto no servidor quanto no cliente (chamador, sonda externa ou navegador) os sinais de maior impacto para o usuário. Porque: a diferença entre as duas visões localiza o problema (rede, balanceador, fila de conexão, retries do cliente) e cobre falhas que o servidor nunca vê.
24. **DEVE** registrar, no servidor, a requisição no início do processamento, antes de validação, autenticação e limitação de taxa. Porque: se a medição só ocorre no caminho feliz, requisições rejeitadas e lentas ficam fora do tráfego e dos erros.
25. **DEVERIA** acompanhar o efeito de retries: tentativas por requisição lógica e razão retry/primeira tentativa. Porque: retries escondem falhas na taxa de erro final e amplificam carga sobre a dependência que já está ruim.

### Métricas de negócio

26. **DEVE** definir ao menos uma métrica de resultado de negócio por fluxo crítico (taxa de conclusão, valor processado por intervalo, volume de itens entregues). **DEVERIA** compará-la com a mesma hora e dia de semana anteriores. Porque: sinais técnicos não veem o sistema "saudável" que não entrega resultado, e o volume de negócio tem sazonalidade.
27. **DEVE** tratar queda abrupta de um evento de negócio normalmente contínuo como sintoma. Porque: queda de pedidos, pagamentos ou logins pode ser falha de integração, regra errada ou defeito de interface que gera zero erro técnico.
28. **DEVERIA** definir as métricas de negócio com o dono do produto, a partir de três perguntas: como o negócio ganha dinheiro, como sabemos que vai bem ou mal e quais são as metas. Porque: a equipe de engenharia sozinha escolhe o que é fácil de medir, não o que importa.
29. **DEVERIA** medir o funil por etapa (iniciado, validado, pago, confirmado) e a razão entre etapas. Porque: a etapa em que a razão cai localiza o defeito e separa abandono de usuário de falha de sistema.
30. **EVITAR** usar métrica de negócio como único sinal de alerta urgente em serviços de baixo volume. Porque: com poucos eventos, variação normal parece queda; use janela maior ou nível de confiança, ou combine com sonda sintética.

### Indicadores antecedentes

31. **DEVE** alertar esgotamento por previsão, não só por limiar fixo, para recursos que enchem de forma contínua (disco, banco de logs, fila, cota consumida). Porque: "100% em N horas" diz quanto tempo resta e o limiar fixo de 90% ou dispara cedo demais ou tarde demais conforme a taxa de enchimento.
32. **DEVE** alertar certificados em mais de um marco, proporcionais à validade e posteriores ao início da renovação automática (por exemplo, renovar com um terço restante, avisar com menos de um sexto, escalar com menos de um doze avos; ver [certificados](../infraestrutura-e-runtime/20-tls-e-gestao-de-certificados.md)). Marcos fixos em dias só servem a validade longa com renovação manual. Porque: cada marco é uma chance de renovar, e um aviso de 30 dias fica aceso quase metade da vida de um certificado curto e deixa de ser lido.
33. **DEVERIA** acompanhar idade do item mais antigo, tempo de espera e crescimento da fila, e atraso de consumidor em relação ao produtor. Porque: são os primeiros sinais de que consumo ficou abaixo da produção.
34. **DEVERIA** acompanhar latência de cauda e razão utilização/limite como proxy de saturação iminente. Porque: o p99 sobe antes da média e antes dos erros.
35. **DEVERIA** acompanhar sinais de limitação aplicada ao sistema: rejeições por cota ou limitação de taxa (própria e do provedor), descarte de carga, estouro de timeout. Porque: são esgotamentos já em curso que o RED agregado pode mascarar.
36. **DEVERIA** acompanhar atraso de réplica, de propagação de configuração, de sincronização de relógio e de entrega de logs e métricas (frescor da própria telemetria). Porque: dado obsoleto por mais que poucos minutos leva a conclusões erradas durante incidente.

### O que não medir e como manter o conjunto enxuto

37. **DEVE** associar cada sinal a um uso declarado: alerta, painel de entrada, painel de diagnóstico ou análise de capacidade. Porque: sinal sem uso é custo de armazenamento, ruído visual e dívida de manutenção.
38. **DEVERIA** remover o sinal que não aparece em nenhum painel e não dispara nenhum alerta, e a coleta ou regra raramente exercitada (menos de uma vez por trimestre), exceto sinais de capacidade e de auditoria declarados. Porque: sistemas de monitoramento crescem frágeis se todo requisito é empilhado.
39. **DEVERIA** perguntar após cada incidente que sinal teria reduzido o tempo de diagnóstico, e adicionar só esse. Porque: a evidência de falha real orienta melhor do que a especulação.
40. **EVITAR** coletar métrica "porque é fácil de gerar". Porque: abundância sem pergunta associada produz o par "coletar tudo, olhar nada".
41. **EVITAR** resolução maior do que a decisão exige. Para disponibilidade de 99,9%, sondar status mais de uma ou duas vezes por minuto e disco mais de uma vez a cada um ou dois minutos raramente é necessário. Porque: resolução custa armazenamento e ruído; para rajadas curtas, amostre localmente em alta frequência e agregue em baixa.
42. **EVITAR** painel ou alerta sobre média de recurso quando o que importa é a rajada. Porque: média por minuto de CPU esconde picos que causam latência de cauda; exponha também máximo ou distribuição local.
43. **EVITAR** alertar causas prováveis (CPU alta, memória alta) em lugar de sintomas, exceto causa definitivamente iminente. Porque: causa sem sintoma gera alertas benignos; o plantonista aprende a ignorá-los ([13-principios-de-alertas](./13-principios-de-alertas.md)).
44. **EVITAR** usar logs como fonte principal de sinal de alerta quando uma métrica serve. Porque: pipelines de logs têm atraso e custo maiores; deixe logs para diagnóstico e métricas para detecção.
45. **EVITAR** métricas de vaidade (total acumulado de requisições desde sempre, número de servidores, contagem de linhas de log) como indicador de saúde. Porque: não mudam com a saúde e não sugerem ação.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Componente atende requisições (API, serviço, consumidor de requisição-resposta) | RED por operação + saturação do recurso mais restrito + sinais de dependência | Ver linha seguinte |
| Componente é fila, tópico ou buffer | Profundidade, idade do mais antigo, taxa de entrada e saída, atraso do consumidor, itens descartados ou em reentrega | Ver linha seguinte |
| Componente é job em lote ou agendado | Carimbo do último sucesso, duração, carimbo da última conclusão, itens processados e falhos | Se roda a intervalos menores que ~15 min, trate como processo contínuo com RED por item |
| Componente é recurso (máquina, disco, rede, pool, conexão, cota) | USE; para recurso lógico, utilização = em uso/limite e saturação = esperando por vaga | Recurso gerenciado por terceiro: meça uso e limite do seu lado e erros devolvidos |
| Componente é pipeline contínuo | Entrada/saída por estágio, carimbo do último item, atraso fim a fim com sentinela | — |
| Componente é dependência externa | RED do ponto de vista do chamador, por operação e por código de resposta; sonda própria se não houver medição do provedor | Se a API é estreita e opaca (uma só operação genérica), exporte métricas que desembrulhem a operação real |
| Erro precisa ser atribuído | Classifique por origem: cliente, servidor, dependência; só as duas últimas entram no orçamento de erro do serviço | Se não for possível distinguir, registre como "desconhecido" e trate como servidor até provar o contrário |
| Alerta urgente | Sintoma na entrada do usuário (RED/sinais dourados ou sonda) ou esgotamento definitivamente iminente | Causa vira painel ou aviso de baixa severidade |
| Sinal de diagnóstico | Painel de segundo nível, ligado ao de entrada | Se não aparece em nada, remova |
| Fluxo gera valor de negócio | Métrica de resultado + funil por etapa + comparação sazonal | Se o volume é baixo, janela longa ou sonda sintética |
| Recurso enche de forma contínua | Alerta de previsão de esgotamento | Se enche em saltos, limiar de margem fixa |
| Item expira (certificado, credencial, licença) | Instante de expiração, marcos proporcionais à validade, alerta de "já expirou" | Renovação automatizada ainda exige alerta de falha de renovação |
| Sinal dá dúvida de utilidade | Defina decisão associada; sem decisão, não colete | Se há dúvida por capacidade futura, guarde com retenção curta e reavalie |
| Dados de telemetria atrasam | Meça frescor da própria telemetria e alerte | Dados atrasados durante incidente induzem erro de diagnóstico |

> Nota (posição minoritária): parte da prática, representada por uma frase de orientação de projeto de instrumentação, defende "instrumentar tudo" e deixar a análise para depois, dado que o custo de adicionar métrica é baixo. A posição dominante em engenharia de confiabilidade é inversa para sinais de alerta e painéis (cada sinal com propósito declarado), e as duas se conciliam: instrumente bibliotecas e subsistemas amplamente, mas só promova a painel ou alerta o que tem uso.

> Nota (posição minoritária): o método USE foi desenhado para servidores físicos e é criticado por pouca adequação a recursos lógicos e a ambientes virtualizados, onde saturação é difícil de medir. Adote-o por analogia (em uso/limite, esperando por vaga) e preencha a lacuna com sinais de trabalho e de cauda de latência.

## Checklist

**Ao planejar**

- [ ] Listei os componentes e classifiquei cada um: serviço, fila, job, pipeline, recurso ou dependência.
- [ ] Para cada componente, apliquei o conjunto mínimo da regra correspondente (RED, USE, fila, job).
- [ ] Defini, por sinal, o uso: alerta, painel de entrada, diagnóstico ou capacidade.
- [ ] Escolhi, com o dono do produto, ao menos uma métrica de negócio por fluxo crítico e o funil por etapa.
- [ ] Defini a classificação de erros (cliente, servidor, dependência, esperado) e onde cada uma é decidida.
- [ ] Defini onde medir do ponto de vista do cliente (sonda externa, medição no chamador).
- [ ] Listei itens que expiram e limites/cotas, com instante de expiração e uso/limite expostos.
- [ ] Defini a resolução por sinal (não mais fina que a decisão exige) e o horizonte de retenção.
- [ ] Registrei versão, configuração e chaves de funcionalidade como sinais de mudança.
- [ ] Padronizei nomes e rótulos de sinais básicos em biblioteca compartilhada.

**Ao revisar**

- [ ] Todo serviço tem taxa, erros e duração por operação, com latência em distribuição e sucesso separado de falha.
- [ ] Todo erro é classificado por origem e erros implícitos têm alguma verificação.
- [ ] Toda fila mostra idade do item mais antigo, não só profundidade.
- [ ] Todo job mostra carimbo do último sucesso e há alerta para ausência.
- [ ] Todo recurso limitado tem utilização, saturação e erros.
- [ ] Toda dependência tem medição do ponto de vista do chamador.
- [ ] Há ao menos um sinal de negócio por fluxo crítico, com comparação sazonal.
- [ ] Todo prazo de expiração tem marcos escalonados e alerta de "já expirou".
- [ ] Todo recurso que enche tem previsão de esgotamento.
- [ ] Séries conhecidas são inicializadas com zero e contadores de falha têm contador de tentativas.
- [ ] Nenhum sinal fica sem uso (painel ou alerta) e nenhum rótulo tem cardinalidade ilimitada.
- [ ] Depois do último incidente, os sinais faltantes de diagnóstico foram adicionados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Painel só com CPU, memória e disco dos servidores | Adicionar RED por serviço e sinais de dependência; manter USE como segundo nível |
| Latência exibida só como média | Histograma ou percentis; separar sucesso de falha |
| Taxa de erro "sobe" em campanha de testes do cliente ou por requisições inválidas | Classificar erros por origem; excluir erro do cliente do orçamento de erro do serviço |
| Todo código 4xx e 5xx vira um único contador "erros" | Contador por motivo e por origem, com erros esperados em série própria |
| Fila monitorada só por profundidade | Idade do mais antigo, tempo de espera e atraso do consumidor |
| Job noturno falhou por dias sem ninguém notar | Carimbo do último sucesso e alerta por ausência de sucesso além do período esperado |
| Certificado expirou em produção | Instante de expiração exposto, marcos escalonados e alerta de "já expirou" |
| Incidente de cota esgotada sem aviso | Uso e limite como séries; alerta por margem e por previsão |
| Zero erros técnicos e zero pedidos concluídos há horas | Métrica de resultado de negócio com alerta de queda abrupta e comparação sazonal |
| Dashboard com 80 gráficos que ninguém olha | Painel de entrada com 4 a 8 sinais (sinais dourados + negócio); resto em diagnóstico por componente |
| Métricas criadas "porque o framework já exporta" | Cada sinal com uso declarado; remover os sem painel nem alerta |
| Alerta de CPU alta toda noite sem impacto | Rebaixar a causa para painel; alertar sintoma ou saturação com impacto provável |
| Taxa de erro de 0% enquanto usuários reclamam | Medição do ponto de vista do cliente, erro implícito e métrica de negócio |
| Retries escondem falhas: servidor mostra 0,1% de erro, cliente 5% | Medir no cliente, contar tentativas por requisição lógica e comparar visões |
| Métrica aparece só depois do primeiro erro; "sem dados" lido como saudável | Inicializar séries conhecidas em zero; alertar por ausência de dados |
| Métricas por usuário ou por requisição em rótulo | Mover o detalhe para logs e rastros; manter agregados na métrica |
| Média por minuto esconde rajadas de saturação | Amostrar localmente em alta resolução e exportar máximo ou distribuição |
| Todos os serviços com nomes e rótulos diferentes | Biblioteca ou camada compartilhada que padroniza o conjunto básico |

## Exemplo agnóstico

Um serviço de pedidos que recebe requisições, publica eventos em uma fila, tem um job de conciliação noturno, depende de um banco e de um provedor de pagamento externo e usa um certificado de cliente para o provedor.

```
# 1. Serviço (trabalho) — por operação, contado ao terminar
requests_total{operacao, origem_erro="nenhum|cliente|servidor|dependencia"}
request_errors_total{operacao, motivo, origem_erro}        # inicializado com 0 por motivo
request_duration_seconds{operacao, resultado="sucesso|falha"}  # histograma, buckets exponenciais
requests_in_flight                                          # saturação do serviço
retries_total{dependencia}                                  # amplificação

# 2. Saturação / recursos (USE)
pool_conexoes_em_uso / pool_conexoes_limite                 # utilização
pool_conexoes_esperando                                     # saturação
pool_conexoes_erros_total                                   # erros
memoria_em_uso / memoria_limite ; descritores_em_uso / descritores_limite

# 3. Fila de eventos
fila_profundidade
fila_idade_item_mais_antigo_seconds                         # antecedente principal
fila_entrada_total ; fila_saida_total ; fila_em_processamento
fila_descartados_total

# 4. Job de conciliação
job_ultimo_sucesso_timestamp                                # criado na implantação do job, com o instante da criação
job_ultima_conclusao_timestamp{resultado}
job_duracao_seconds ; job_itens_processados_total ; job_itens_falhos_total

# 5. Dependências (do ponto de vista do chamador)
dep_requests_total{dependencia, operacao, codigo}
dep_duration_seconds{dependencia, operacao}                 # histograma

# 6. Negócio
pedidos_iniciados_total ; pedidos_pagos_total ; pedidos_confirmados_total
# razão pagos/iniciados e confirmados/pagos por janela, comparada à mesma hora da semana anterior

# 7. Itens que expiram e cotas
certificado_expira_timestamp{nome} ; certificado_emitido_timestamp{nome}
cota_uso{recurso} ; cota_limite{recurso}

# 8. Mudança
build_info{versao}  ; config_versao ; chave_funcionalidade_ativa{nome}

# Painel de entrada (sintomas): taxa, razão de erro (servidor+dependência), p99 de sucesso,
#   razão pagos/iniciados, resultado da sonda externa.
# Painel de diagnóstico: saturação, fila, dependências, mudanças.
# Alertas urgentes: razão de erro > limiar por janela; p99 acima do acordado; queda de razão pagos/iniciados;
#   idade do mais antigo > prazo ou ausente; ausente(job_ultimo_sucesso) OU (agora - job_ultimo_sucesso) > 1,5 × período;
#   certificado com menos de 1/12 da validade; já expirado; série de expiração ausente para certificado do inventário.
# Avisos de baixa severidade: certificado com menos de 1/6 da validade (a renovação já deveria ter ocorrido); previsão de enchimento de disco em 24 h; cota > 80%.
```

Perguntas de verificação: se o provedor externo ficar lento, o painel de entrada mostra o sintoma e o de diagnóstico mostra a causa? Se o job parar de rodar em silêncio, algum alerta dispara? Se o código do cliente envia requisições inválidas, o orçamento de erro do serviço é preservado? Se pedidos pararem de ser concluídos sem erro técnico, o alerta de negócio dispara?

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 6 "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: quatro sinais dourados, sintoma versus causa, caixa-preta versus caixa-branca, cauda de latência, resolução, simplicidade e perguntas antes de criar alerta.
- Beyer, Murphy, Rensin, Kawahara, Thorne (orgs.), *The Site Reliability Workbook*, cap. 4 "Monitoring" — https://sre.google/workbook/monitoring/ — embasa: instrumentação de mudanças e dependências, filas e pipelines, consistência de métricas entre serviços, propósito por métrica, retenção.
- Gregg, Brendan, *Systems Performance* (método USE, cap. 2) — https://www.brendangregg.com/usemethod.html — embasa: definições e leitura de utilização, saturação e erros, lista de recursos e limites do método.
- Julian, Mike, *Practical Monitoring* (cap. 5, "Monitoring the Business") — https://www.infoq.com/articles/practical-monitoring-mike-julian — embasa: monitorar da perspectiva do usuário e escolher métricas de negócio com o dono do produto (entrevista com o autor; o texto do capítulo não foi aberto, 403 na página da editora: citado por conhecimento consolidado quanto ao conteúdo do capítulo, e confirmado em parte pelas fontes abertas acima).

**Artigos/papers**

- Maurer, Ben, "Fail at Scale", ACM Queue, 2015 — https://queue.acm.org/detail.cfm?id=2839461 — (não aberto: 403; citado por conhecimento consolidado) embasa: tempo de espera em fila como sinal de sobrecarga. Não sustenta nenhuma regra isoladamente; as regras correspondentes estão confirmadas pelas fontes abertas.

**Blogs**

- Gregg, Brendan, "The USE Method" — https://www.brendangregg.com/usemethod.html — embasa: método USE.
- Wilkie, Tom, "The RED Method: How to Instrument Your Services" — https://grafana.com/blog/2018/08/02/the-red-method-how-to-instrument-your-services/ — embasa: RED como visão do serviço, complementar ao USE e ao quadro de sinais dourados.
- Prometheus, "Instrumentation" (boas práticas) — https://prometheus.io/docs/practices/instrumentation/ — embasa: o que instrumentar em serviços, processamento offline, jobs em lote e subsistemas; carimbo em vez de tempo decorrido; razão com tentativas; inicializar séries com zero.

**Sites/guias de referência**

- Amazon Builders' Library, "Instrumenting distributed systems for operational visibility" — https://builder.aws.com/content/3EuxPBdIiiUhB5IK47p3O3fxhy7/instrumenting-distributed-systems-for-operational-visibility — embasa: métricas por requisição, disponibilidade 1/0, erros por causa e esperados versus defeitos, latência de cauda, medição de dependências e de filas (profundidade e tempo na fila).
