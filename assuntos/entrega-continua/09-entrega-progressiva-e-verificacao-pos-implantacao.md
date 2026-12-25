---
assunto: entrega-continua
topico: entrega-progressiva-e-verificacao-pos-implantacao
resumo: "Como expor uma mudança em ondas, comparar canário e controle com dados, verificar logo após a troca e automatizar a promoção ou o aborto limitando o raio de impacto."
quando_ler: "ao desenhar as ondas e o tempo de observação de uma implantação, ao escolher indicadores e limiares para promover ou abortar, ou ao tornar o pipeline de produção sem intervenção humana"
relacionados: [entrega-continua/04-pipeline-de-implantacao, entrega-continua/07-feature-flags, entrega-continua/08-estrategias-de-implantacao, entrega-continua/10-compatibilidade-entre-versoes-durante-a-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/14-governanca-de-mudancas, entrega-continua/15-metricas-e-melhoria-do-fluxo-de-entrega, entrega-continua/17-antipadroes-e-criterios-de-escolha-em-entrega, observabilidade-e-operacao, testes-e-qualidade, resiliencia-e-tolerancia-a-falhas]
---
# Entrega progressiva e verificação pós-implantação

Este tópico trata de uma única decisão repetida: depois de aplicar a mudança a uma parcela da população, ela continua ou para? O mecanismo de cada estratégia (rolling, blue/green, canário como topologia) está em [Estratégias de implantação](./08-estrategias-de-implantacao.md). A definição de SLI, SLO e alertas está em [observabilidade e operação](../observabilidade-e-operacao/). Testes A/B de produto ficam em [produto, UX e processo](../produto-ux-e-processo/). Testes em produção como técnica de qualidade ficam em [testes e qualidade](../testes-e-qualidade/). Aqui entram apenas ondas, observação, comparação, decisão e automação.

## Conceitos

**Entrega progressiva.** Expor a mudança a grupos crescentes de usuários ou infraestrutura, medindo entre os grupos, e só ampliar quando os dados sustentam a decisão. Duas alavancas independentes: *onde* o código roda (implantação em ondas) e *para quem* o comportamento está ativo (flags, ver [Feature flags](./07-feature-flags.md)). Os dois controlam raio de impacto; a velocidade de entrega continua alta porque cada passo é pequeno e automático.

**Raio de impacto.** Fração de usuários, dados ou capacidade que uma mudança ruim pode atingir antes de ser contida. Exposição de erros é aproximadamente proporcional à fatia de tráfego servida pela versão defeituosa: um defeito que falha 20% das requisições numa fatia de 5% aparece como cerca de 1% no agregado do serviço. Esse é o modelo mental para dimensionar ondas e para entender por que métricas agregadas escondem o problema.

**Canário e controle.** O canário é o subconjunto que recebe a mudança; o controle é o restante. A avaliação é um experimento controlado: a pergunta é se o canário difere do controle de forma relevante. A população canária costuma ser muito menor que a de controle, o que afeta ruído e poder estatístico.

**Linha de base recém-criada.** Variante da comparação: além do canário e da produção existente, cria-se um terceiro grupo (linha de base) com a versão antiga, configuração idêntica e tempo de vida igual ao do canário. Compara-se canário contra essa linha de base, não contra instâncias antigas de longa vida. Isso elimina efeitos de aquecimento de cache, vazamento acumulado de memória e outras diferenças de idade.

**Onda.** Um grupo de alvos de implantação que recebe a mudança junto. Dimensões comuns de agrupamento: instância única, zona de disponibilidade, célula, região, segmento de clientes, grupo interno de funcionários. Cada onda tem tamanho, ordem e critérios de entrada e saída.

**Tempo de observação (bake time).** Intervalo obrigatório entre o fim de uma onda e o início da próxima, durante o qual os sinais são acompanhados. Existe porque muitas falhas só aparecem com carga de pico, com ciclos longos (rotinas diárias, expiração de credenciais, vazamentos lentos) ou com acúmulo de estado.

**Verificação pós-implantação.** Conjunto de checagens automáticas executadas logo após a troca de versão: prontidão do processo, teste de fumaça de caminhos críticos, transações sintéticas contínuas e comparação de indicadores. Responde "a versão nova está viva e fazendo o essencial?" antes de a análise estatística ter dados suficientes.

**Análise automatizada de canário.** Componente que busca séries temporais de canário e controle, classifica cada indicador (equivalente, mais alto, mais baixo, sem dados), agrega num escore ponderado e devolve um veredito de três vias: promover, pedir decisão humana ou abortar. O veredito alimenta o pipeline.

**Implantação sem intervenção humana.** Pipeline em que merge aprovado chega a produção sem clique, porque cada barreira (testes, ondas, observação, alarmes, bloqueios) é automática e o caminho de recuperação também. A segurança vem das barreiras, não da vigilância humana.

## Regras

### Ondas e raio de impacto

1. **DEVE** começar cada onda de produção com a menor unidade observável (uma instância, ou uma fatia de poucos por cento do tráfego) antes de ampliar para a zona, célula ou região inteira. Porque: o dano máximo de uma mudança ruim fica limitado à fatia inicial.
2. **DEVE** ordenar as ondas por risco crescente: pré-produção com tráfego e alarmes reais, depois uma região de baixo tráfego, depois uma região de alto tráfego, depois grupos de regiões em paralelo, por fim o restante. Porque: o aprendizado barato acontece onde o erro custa pouco, e a região de alto tráfego exercita caminhos novos que a de baixo tráfego não exercita.
3. **DEVE** tocar no máximo uma zona de disponibilidade ou célula por região em cada passo. Porque: uma mudança ruim não pode derrubar duas zonas de uma mesma região nem várias regiões ao mesmo tempo.
4. **DEVE** manter capacidade suficiente durante troca em lotes (referência: pelo menos dois terços da capacidade saudável; lotes de até um terço, ou de 5% quando a velocidade de recuperação importa). Porque: a própria implantação não pode causar a indisponibilidade que deveria evitar.
5. **DEVERIA** dimensionar as ondas pelo risco do serviço, não por um padrão único: serviços sensíveis ou de infraestrutura levam dias e intercalam regiões distintas; serviços de usuário final grandes começam numa unidade e crescem de forma exponencial. Porque: o processo deve caber no perfil de risco.
6. **DEVERIA** definir a lista de regiões, zonas e células e o tamanho das ondas em configuração central herdada por todos os pipelines. Porque: evita pipelines divergentes e ondas esquecidas quando uma região é adicionada.
7. **DEVERIA** permitir ondas por segmento de clientes (internos, tolerantes a risco, por país ou regulação, por tipo de loja) quando a topologia não coincide com o negócio. Porque: regras de política e conformidade podem exigir ordem que a topologia não oferece.
8. **EVITAR** serializar tudo (uma unidade por vez em dezenas de regiões). Porque: é o mais seguro, mas leva semanas e faz mudanças se acumularem em lotes grandes, o que aumenta o risco de cada lote.
9. **DEVE** deixar a mudança seguinte entrar na primeira onda assim que a anterior for promovida dela, em vez de agrupar. Porque: lotes pequenos e contínuos facilitam atribuir a causa de uma regressão.

### Tempo de observação

10. **DEVE** definir o tempo de observação por onda e esperar também um volume mínimo de dados (por exemplo, número mínimo de chamadas de cada operação relevante), não só o relógio, com um tempo máximo: se ele vence sem o volume mínimo ou com o alarme sem dados, reverta a onda e acione o plantão, sem promover. Porque: tempo sem tráfego não prova nada; numa janela ociosa a onda passa sem ter sido testada.
11. **DEVE** ter observação mais longa após a primeira onda regional que após as intermediárias (ordem de grandeza útil: de uma hora após a unidade única, mais de uma dezena de horas após a primeira região, de duas a quatro horas nas ondas seguintes). Porque: a primeira região confirma comportamento sob carga real inteira; as demais repetem uma validação já feita.
12. **DEVE** cobrir ao menos um ciclo completo da unidade de trabalho nos sistemas não interativos (renderização, codificação, lotes). Porque: uma janela mais curta que o tempo de processamento de uma unidade não vê nenhum resultado final.
13. **DEVERIA** incluir um período de pico de carga na janela quando a regressão provável for de desempenho. Porque: defeitos de desempenho e contenção aparecem sob carga alta; uma observação só em horário ocioso deixa passar.
14. **DEVERIA** restringir o início de ondas a horários em que há pessoas disponíveis (excluir noites, feriados, fins de semana e, em muitas equipes, sextas e fins de tarde). Porque: o risco de um alarme sem resposta pesa mais que o atraso.
15. **EVITAR** encurtar a observação por urgência sem controle. Porque: o atalho vira padrão. Se existir, exija revisão sênior, poucas mudanças em voo e monitoramento humano ativo.

### Comparação e indicadores

16. **DEVE** comparar canário contra controle no mesmo período, não contra o passado do mesmo serviço. Porque: o tempo é fonte de variação grande (dia da semana, horário, sazonalidade); comparar antes e depois confunde mudança de código com mudança de contexto.
17. **DEVE** segmentar os indicadores por população (canário, controle) e nunca decidir só sobre o agregado do serviço. Porque: o agregado dilui a falha da fatia pequena.
18. **DEVE** escolher poucos indicadores, ordenados por quão bem refletem problema percebido pelo usuário (taxa de erros do servidor, latência em percentis, resultado de transações críticas), partindo dos SLIs existentes. Porque: indicadores fracos (utilização de CPU isolada, por exemplo) geram ruído, as pessoas passam a ignorá-los ou desligá-los, e o processo perde credibilidade.
19. **DEVE** preferir medidas normalizadas por unidade de trabalho (tempo de CPU por requisição, bytes por operação) a medidas totais da máquina. Porque: isolam a mudança de processos vizinhos e de diferenças de carga entre os grupos.
20. **DEVE** excluir ou tratar erros causados pelo cliente (por exemplo, não encontrado por URL inválida) e complementar com verificações sintéticas das rotas críticas. Porque: erros de cliente variam sem relação com a versão.
21. **DEVE** usar medidas absolutas (objetivo de nível de serviço, limites fixos) junto com a comparação relativa. Porque: canário e controle compartilham dependências e clientes; uma falha de infraestrutura compartilhada degrada os dois e a diferença entre eles some.
22. **DEVE** escolher a janela de agregação de cada indicador menor que a duração da observação. Porque: um indicador agregado por hora não julga uma observação de meia hora; o passado contamina a janela.
23. **DEVERIA** usar etapas: nas primeiras ondas, só sinais claros e de ruído baixo (quedas do processo, falhas de requisição); nas ondas maiores, acrescentar indicadores mais ruidosos. Porque: sinais fracos agregam valor sem conduzir as decisões iniciais.
24. **DEVE** executar um único canário por vez no mesmo sistema (ou isolar bem os que coexistem). Porque: canários sobrepostos contaminam os sinais e dificultam saber de quem é a culpa.
25. **DEVERIA** mover para o mesmo grupo (canário ou controle) todas as etapas de uma unidade de trabalho em pipelines de várias fases. Porque: caso contrário os sinais se misturam.
26. **DEVE** manter a mesma fatia de tráfego com a mesma mistura de requisições: sem afinidade de sessão desbalanceada, sem região ou tipo de cliente enviesado. Porque: população não representativa produz diferença que não vem do código.

### Limiares e decisão

27. **DEVE** classificar a decisão em três vias (promover, humano decide, abortar), com dois limiares, e dar o poder de zerar o escore a indicadores críticos (por exemplo, erro de servidor em operação financeira). Porque: a via do meio absorve a incerteza sem forçar falso alarme nem falso aceite.
28. **DEVE** definir uma zona de tolerância em torno da diferença estimada (o menor efeito que importa ao usuário, fixado antes por indicador, na unidade dele) e exigir que o intervalo de confiança esteja inteiramente além dela antes de marcar um indicador como diferente. **EVITAR** tolerância calculada como fração da própria diferença observada. Porque: sem tolerância, cada pequena flutuação estatisticamente detectável vira alarme; e a tolerância proporcional à diferença encolhe junto com ela e não filtra nada.
29. **DEVE** tratar a ausência de dados como estado próprio: falha para indicadores de erro quando a ausência é suspeita (sem dados de erro pode significar coleta quebrada) e exclusão quando a ausência é esperada. Indicador **crítico** sem dados zera o escore, como se tivesse piorado. Zero erros em N chamadas é dado; zero chamadas é ausência de dado. Porque: o pior falso negativo é aprovar por não ter medido nada.
30. **DEVE** falhar a análise quando uma fração grande dos indicadores (ordem de metade) não tem dados, ou quando nenhum grupo de indicadores foi medido. Grupo inteiro sem dados sai da média junto com o peso dele. Porque: aprovação com maioria cega não é aprovação, e um grupo vazio leva a uma divisão por zero.
31. **DEVERIA** calibrar limiares e tolerâncias com o histórico de canários passados (taxa de falha, motivos dos abortos, casos de falso alarme) e revisá-los periodicamente. Porque: definições rígidas demais geram falsos positivos; frouxas demais deixam regressões passarem; o serviço muda e os limiares envelhecem.
32. **DEVERIA** usar o modelo mais simples que atenda ao negócio. Porque: modelagem excessiva leva a ajuste sem fim.
33. **DEVE** registrar, para cada decisão, o escore, os indicadores que pesaram e os dados brutos usados. Porque: sem isso não há como investigar falsos alarmes nem justificar aprovações.

### Verificação logo após a troca

34. **DEVE** executar, imediatamente após cada troca em cada onda, um teste de fumaça de caminhos críticos de ponta a ponta contra a versão nova (já exposta ou ainda por trás de acesso restrito). Porque: confirma em segundos o que a análise estatística levaria minutos ou horas para mostrar.
35. **DEVE** manter verificações sintéticas contínuas (transações de teste periódicas contra os endpoints reais) em produção e nos ambientes de pré-produção, com o mesmo conjunto de alarmes. Porque: dão sinal mesmo quando o tráfego real é baixo ou durante a madrugada.
36. **DEVE** marcar na telemetria o início e o fim de cada implantação, a versão e a onda (anotação em gráficos, dimensão de versão em métricas, rótulo em logs e traços). Porque: permite correlacionar mudanças de comportamento a implantações e separar canário de controle por versão.
37. **DEVERIA** acrescentar um teste de carga curto antes da produção para pegar regressões grosseiras de latência ou vazão. Porque: baixa o custo de achar o problema.
38. **DEVERIA** executar verificações de compatibilidade com consumidores reais de produção quando houver estágio para isso (ver [Compatibilidade entre versões](./10-compatibilidade-entre-versoes-durante-a-implantacao.md)). Porque: versões antigas e novas conviverão durante a onda.
39. **EVITAR** gerar carga artificial ou espelhar tráfego contra canário em sistemas com efeitos colaterais (cobrança, envio de mensagens, escrita em armazenamento compartilhado) sem isolar os efeitos. Porque: cobertura de código ganha-se, mas cobertura de estado não, e os efeitos colaterais são reais.

### Automação e bloqueios

40. **DEVE** ter um alarme agregado por equipe (soma dos alarmes de alta gravidade dos serviços e dos alarmes sintéticos) que, ao disparar, reverte todas as implantações em curso daquela equipe naquela região. Porque: uma falha em um serviço pode ser causada por uma mudança em outro; reverter só o suspeito é adivinhar.
41. **DEVE** bloquear automaticamente o início de qualquer nova onda (ou nova implantação) quando um alarme relevante não estiver **comprovadamente normal**: ativo ou sem dados bloqueia do mesmo modo. Só há sobrescrita explícita e auditada para recuperação de incidente. Porque: implantar durante um incidente aumenta o que está quebrado e destrói o sinal, e a condição "não há alarme" passa quando a coleta quebra.
42. **DEVE** ter alarmes específicos para a fatia pequena (canário de instância única), porque o tráfego da fatia é pequeno demais para mover o alarme do serviço inteiro. Porque: sem isso, a regressão existe mas ninguém a vê.
43. **DEVE** reverter para um artefato imutável da versão anterior, já verificado (soma de verificação), sem recompilar. Porque: a reversão precisa ser a operação mais testada e mais previsível ([Rollback e roll-forward](./12-rollback-e-roll-forward.md)).
44. **DEVE** exigir revisão de código aprovada antes de a mudança entrar na linha principal e bloquear commits não revisados no pipeline; a revisão checa testes, cobertura de monitoramento e segurança da reversão. Porque: a automação sem intervenção humana só é aceitável se a entrada é controlada.
45. **DEVERIA** tratar código, configuração, flags, infraestrutura e correções de sistema operacional como mudanças que passam por pipelines com as mesmas barreiras (ver [Implantação declarativa](./13-implantacao-declarativa-e-entrega-de-configuracao.md)). Porque: configuração ruim derruba tanto quanto código ruim.
46. **DEVERIA** manter pipelines independentes por componente (em torno de cinco por microsserviço típico: aplicação, infraestrutura, configuração, dependências, ferramentas). Porque: um pipeline bloqueado não para os outros.
47. **DEVERIA** atualizar dependências e imagens base com frequência (ao menos semanalmente) pelo mesmo pipeline, para a versão mais recente que já cumpriu a quarentena de idade mínima; correção de segurança com aviso publicado não espera ([ciclo de vida de dependências](../decisoes-e-documentacao/15-ciclo-de-vida-e-atualizacao-de-dependencias.md), regra 10). Porque: o pipeline sem intervenção é também o caminho das correções de segurança, e levaria à produção sem espera uma versão comprometida recém-publicada.

### Sistemas com várias regiões e células

48. **DEVE** isolar regiões e células de forma que a mudança ruim fique contida na unidade onde foi aplicada: nada de estado ou plano de controle compartilhado que propague a falha entre unidades. Porque: ondas só limitam o raio de impacto se a unidade for realmente independente (ver [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/)).
49. **DEVE** tratar mudanças de plano de controle e de dados globais como as mais arriscadas e dar a elas ondas ainda menores e observação mais longa. Porque: afetam várias unidades de uma vez.
50. **DEVERIA** deixar as regiões de alto tráfego depois das de baixo tráfego, mas antes das paralelas, quando o objetivo é exercitar caminhos novos sob carga antes da massa. Porque: equilibra custo de erro e valor do aprendizado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O serviço tem tráfego alto e homogêneo | Canário de poucos por cento do tráfego com observação curta (minutos a poucas horas) e análise automatizada | Aumente a fatia ou a duração até haver volume representativo; ou use verificação sintética + ondas por segmento |
| O tráfego é heterogêneo ou de baixo volume | Fatia maior, janela maior, ondas por segmento (internos primeiro) e verificações sintéticas como sinal principal | Se nem assim houver volume, aceite que a análise estatística não decide e use ondas pequenas com alarmes absolutos e supervisão |
| A cadência é diária ou contínua | Canários curtos, automáticos, com indicadores de baixo ruído; uma mudança por vez na primeira onda | Para cadência baixa, canários longos de dias com mais indicadores |
| Há dependências compartilhadas entre canário e controle | Usar linha de base recém-criada e medidas absolutas; reler com cuidado um aborto | Se o controle é isolado, comparação relativa simples basta |
| O sistema é não interativo (lotes, filas, codificação) | Janela de pelo menos uma unidade de trabalho completa; indicadores de tempo de ponta a ponta e qualidade da saída | Para sistemas interativos, janelas curtas por requisição bastam |
| A regressão provável é de desempenho | Observação que inclua pico de carga e latência em percentis altos | Para regressão funcional, teste de fumaça e taxa de erro bastam na primeira onda |
| A mudança é de dados ou esquema, ou muda estado persistente | Combine com migração compatível e flag; ondas menores; reversão pode não existir ([Migrations](./11-migrations-sem-downtime-coordenadas-com-a-implantacao.md)) | Para mudança sem estado, reversão automática é segura |
| A fatia canária é pequena demais para mover o alarme do serviço | Alarme dedicado à fatia e/ou análise comparativa | Se a fatia é grande, o alarme do serviço serve |
| Escore na zona intermediária | Decisão humana com prazo e o padrão de aborto se ninguém decidir | Escore claro: automático |
| Alarme ativo em qualquer parte relevante | Bloquear o pipeline; reverter as implantações em curso | Alarme sem dados: não iniciar nem promover onda, e reverter se o tempo máximo vencer. Alarme em estado normal: prosseguir |
| Falta de dados em muitos indicadores | Falhar a análise e investigar a coleta | Dados completos: seguir a decisão do escore |
| Mudança urgente de correção | Atalho com revisão sênior, poucas mudanças em voo e vigilância humana | Mudança normal segue o tempo de observação padrão |

> Nota (posição minoritária): o texto de referência sobre entrega progressiva questiona se o termo é necessário e sugere que seja apenas uma reformulação de entrega contínua, e as fontes divergem sobre o grau de rigor estatístico. A orientação dominante em canários de grande escala é análise estatística automatizada com tolerância e intervalo de confiança; a orientação de simplicidade (modelo mais simples que atenda ao negócio, poucos indicadores, limiares ajustados pelo histórico) vale para equipes pequenas. Adote o mais simples que dê confiança e só então escale a sofisticação.

> Nota (posição minoritária sobre comparação com o passado): comparar antes e depois da troca completa é "canário no tempo": detecta picos grandes rápido, mas a recuperação total pode demorar tanto quanto a de um canário pequeno e o ruído de contexto é alto. Só use quando não houver como manter um controle simultâneo.

### Dimensionamento do tamanho mínimo de amostra

Nenhuma das fontes lidas fixa números universais; a regra operacional é dimensionar pelo efeito que se quer detectar. Raciocínio, derivado de estatística elementar (não de fonte específica):

- Detectar um aumento absoluto d na taxa de erro com poder razoável exige da ordem de `16 * p * (1 - p) / d^2` requisições por grupo (aproximação para 95% de confiança e 80% de poder), em que p é a média das taxas dos dois grupos. Com controle em 0,1% e d = 0,1 ponto percentual (dobrar a taxa), p = 0,15% e são cerca de 24 mil requisições por grupo. Para detectar aumentos de 0,02 ponto percentual, são cerca de 440 mil, 18 vezes mais.
- Mínimos pequenos só pegam defeito grosseiro: 100 chamadas sem nenhum erro excluem, com 95% de confiança, apenas taxas acima de cerca de 3%.
- O grupo menor limita o poder. Se o canário recebe 1% do tráfego e o volume total é baixo, a janela precisa ser longa ou a fatia maior.
- Latência em percentis altos (p99) exige muito mais amostras que a média: um p99 só tem sentido com centenas de observações acima do corte. Prefira percentis intermediários nas primeiras ondas.
- Indicadores correlacionados (requisições da mesma sessão, retentativas) não contam como amostras independentes; o tamanho efetivo é menor.
- Em vez de calcular a cada vez, derive do histórico o piso de requisições por operação por onda e use-o como condição de término da observação (regra 10).

## Checklist

**Ao planejar**

- [ ] Definir as ondas (unidade, zona, célula, região, segmento) e a ordem por risco crescente; uma zona ou célula por região em cada passo.
- [ ] Definir o tamanho da primeira fatia e o tráfego que ela recebe; confirmar que o balanceamento a torna representativa.
- [ ] Definir o tempo de observação por onda e o volume mínimo de dados por operação como critério de saída.
- [ ] Escolher poucos indicadores a partir dos SLIs, normalizados por unidade de trabalho, segmentados por canário e controle.
- [ ] Definir limiares de promover, humano decide e abortar, tolerância, indicadores críticos e tratamento de ausência de dados.
- [ ] Definir alarme agregado da equipe, alarme específico da fatia pequena, bloqueio do pipeline com alarme ativo ou sem dados e tempo máximo de cada onda.
- [ ] Definir teste de fumaça pós-troca, transações sintéticas contínuas e marcação de implantações na telemetria.
- [ ] Definir janelas de horário permitidas para novas ondas e a política de exceção urgente.
- [ ] Confirmar que a reversão é automática, para artefato imutável, e que as mudanças de estado têm caminho compatível.
- [ ] Verificar o isolamento real entre regiões e células (sem estado ou plano de controle compartilhado que propague a falha).
- [ ] Decidir o que acontece com mudanças que chegam durante uma onda (fila, uma por vez na primeira onda).

**Ao revisar**

- [ ] Os indicadores realmente separam canário e controle, e não só o agregado do serviço?
- [ ] A janela de agregação é menor que a duração da observação?
- [ ] Existe comparação simultânea, ou apenas "antes e depois"?
- [ ] A fatia canária chega a volume suficiente na janela? Houve pico de carga?
- [ ] Há exclusão de erros do cliente e verificações sintéticas das rotas críticas?
- [ ] Há dois canários ao mesmo tempo no mesmo sistema?
- [ ] A ausência de dados falha a análise em vez de aprovar?
- [ ] Cada aborto e cada falso alarme dos últimos meses foi analisado e ajustou limiar ou indicador?
- [ ] A implantação aparece na telemetria com versão e onda?
- [ ] O bloqueio por alarme funciona e a sobrescrita é auditada?
- [ ] As revisões de código bloqueiam commits não revisados?
- [ ] O atalho de urgência tem controle e é raro?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Decisão só sobre o painel agregado do serviço | Segmentar por canário e controle; alarme específico da fatia |
| Canário de minutos sem volume mínimo, que "sempre passa" | Critério de saída por dados mínimos, não só por tempo |
| Comparação do canário com instâncias de longa vida | Linha de base recém-criada com a versão antiga |
| Comparação com o dia anterior ou com a semana passada | Controle simultâneo; só use histórico como apoio |
| Dezenas de indicadores, muitos de CPU ou memória total da máquina | Poucos indicadores ligados ao usuário, normalizados por unidade de trabalho |
| Equipe desliga ou ignora o canário por ruído | Remover indicadores ruidosos das primeiras etapas, ajustar tolerância com o histórico |
| Limiar único sem zona intermediária | Três vias com decisão humana e padrão de aborto |
| Sem dados é tratado como "sem problema" | Ausência de dados falha a análise para indicadores críticos |
| Dois canários simultâneos no mesmo serviço | Fila: uma por vez, ou isolamento total |
| Janela de agregação do indicador maior que a observação | Janela de agregação menor que a observação |
| Pipeline implanta em meio a um incidente | Bloqueio automático enquanto o alarme não estiver em estado normal |
| Reversão que depende de recompilar | Artefato imutável anterior, verificado |
| Mudanças acumuladas em lotes grandes porque as janelas são curtas demais | Entrada na primeira onda assim que a anterior for promovida; janelas ajustadas ao ritmo |
| Janelas de horário amplas demais, com alarmes ignorados à noite | Excluir horários sem plantão e horários de alto risco |
| Onda em várias regiões ao mesmo tempo logo de início | Começar numa região de baixo tráfego, uma zona de cada vez |
| Carga artificial contra produção com cobrança real | Ambiente isolado ou efeitos colaterais desligados |
| Aborto por falha de infraestrutura compartilhada tratado como culpa do canário | Usar medidas absolutas e investigar dependências compartilhadas |
| Urgência vira regra e o tempo de observação é cortado | Controle explícito do atalho; reduzir a necessidade com mudanças menores |

## Exemplo agnóstico

Definição declarativa de uma implantação em ondas, com herança de configuração e regras de decisão (pseudocódigo neutro):

```
politica_ondas "servico-padrao":
  ondas:
    - nome: instancia-unica-pre-producao
      alvo: 1 instancia em pre-producao
      observacao: min_tempo=30min..1h, min_dados={criar_pedido: 100 chamadas}   # só defeito grosseiro
    - nome: instancia-unica-regiao-baixo-trafego
      alvo: 1 instancia (<=10% do trafego) na regiao R1
      observacao: min_tempo=1h, min_dados={criar_pedido: 100}
    - nome: regiao-baixo-trafego
      alvo: 1 zona/celula por vez na R1, lotes de ate 33%
      observacao: min_tempo=12h incluindo pico
    - nome: regiao-alto-trafego
      alvo: 1 zona/celula por vez na R2
      observacao: min_tempo=4h
    - nome: grupo-paralelo-1
      alvo: 3 regioes em paralelo, 1 zona/celula por regiao
      observacao: min_tempo=2h
    - nome: restante
      alvo: demais regioes, ate 12 em paralelo
      observacao: min_tempo=2h
  janelas_permitidas: dias_uteis, 10h-16h, excluir feriados
  # estado(alarme): OK, ALARME ou SEM_DADOS
  bloqueios:
    - estado(alarme_agregado(equipe, regiao)) != OK  -> bloquear inicio e promocao de onda
  reversao:
    gatilho: estado(alarme_servico) == ALARME OU estado(alarme_fatia) == ALARME OU veredito == ABORTAR
             OU tempo_maximo(onda) vencido sem min_dados ou com algum alarme em SEM_DADOS
    acao: reimplantar artefato_anterior (imutavel, verificado)

analise_canario(onda):
  controle = grupo simultaneo, mesma mistura de trafego
  canario  = grupo com a versao nova
  base     = grupo recem-criado com a versao antiga (opcional)
  para cada indicador i em indicadores:
      referencia = base se existe, senao controle
      se volume(i) < minimo(i) em canario ou referencia:      # inclui denominador zero e serie ausente
         classe[i] = FALHA se i e critico ou a ausencia e suspeita, senao SEM_DADOS
      senao:
         ic = intervalo_confianca(canario - referencia, nivel=0.98)
         # menor efeito que importa; a parte absoluta (> 0) vale quando a referencia e zero
         corte = max(corte_absoluto(i), 0.05 * valor(referencia, i))
         se limite_inferior(ic) > corte e subir e ruim para i:       classe[i] = PIOR
         senao se limite_superior(ic) < -corte e cair e ruim para i: classe[i] = PIOR
         senao: classe[i] = EQUIVALENTE

  se nao ha indicadores: escore = 0
  senao se algum indicador critico em PIOR ou FALHA: escore = 0
  senao se fracao(SEM_DADOS ou FALHA) >= 0.5: escore = 0
  senao:
     medidos = grupos com ao menos um indicador fora de SEM_DADOS
     se peso(medidos) <= 0.5 * peso(todos os grupos): escore = 0     # cobre "nenhum grupo medido"
     senao escore = 100 * media_ponderada em medidos de
                    equivalentes / (equivalentes + piores + falhas)  # denominador >= 1
  retorna PROMOVER se escore >= limiar_promover
          HUMANO   se escore >= limiar_marginal   (com prazo; sem resposta = ABORTAR)
          ABORTAR  caso contrario

pos_troca(onda):
  marcar_telemetria(versao, onda, inicio)
  executar teste_fumaca(caminhos_criticos)       # segundos
  verificar prontidao, taxa de erro absoluta, latencia p50/p99
  manter transacoes_sinteticas ativas durante toda a observacao
  ao fim: analise_canario(onda) -> decide, marca_telemetria(fim)

pipeline_sem_humano:
  merge_aprovado -> build -> testes -> pre-producao ->
  para cada onda em politica_ondas:
     esperar janela_permitida E estado(alarme_agregado) == OK
     aplicar; pos_troca; observar; decidir
  qualquer gatilho de reversao -> reversao automatica + pagina plantao + bloqueia fila
```

Valores numéricos acima são ordens de grandeza de ponto de partida, a serem calibrados pelo histórico do serviço.

## Referências

**Livros**

- Betsy Beyer, Niall Richard Murphy, David K. Rensin, Kent Kawahara, Stephen Thorne (orgs.), *The Site Reliability Workbook*, capítulo "Canarying Releases" — https://sre.google/workbook/canarying-releases/ — embasa: definição de canário e controle, exposição proporcional, tamanho e duração representativos, seleção de indicadores, comparação simultânea versus antes e depois, etapas graduais, isolamento e dependências, sistemas não interativos, janela de agregação menor que a duração.
- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy (orgs.), *Site Reliability Engineering*, capítulo "Release Engineering" — https://sre.google/sre-book/release-engineering/ — embasa: rollout gradual, começando numa unidade e expandindo, ajustado ao perfil de risco, intercalando regiões, monitoramento da implantação.

**Artigos/papers**

- Clare Liguori (AWS Builders' Library), "Automating safe, hands-off deployments" — https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments — embasa: ondas por região e zona/célula, instância única, lotes de até um terço, tempos de observação, volume mínimo de dados, alarme agregado, bloqueio por alarme, janelas de horário, pipelines como código, atalhos de urgência.
- Google Cloud Blog, "Introducing Kayenta: An open automated canary analysis tool from Google and Netflix" — https://cloud.google.com/blog/products/gcp/introducing-kayenta-an-open-automated-canary-analysis-tool-from-google-and-netflix — embasa: linha de base recém-criada, juiz estatístico, escore 0-100, veredito de três vias, problemas da análise manual.
- Spinnaker, "How canary judgment works" — https://spinnaker.io/docs/guides/user/canary/judge — embasa: teste não paramétrico, intervalo de confiança contra faixa de tolerância, indicadores críticos zerando o escore, tratamento de ausência de dados, limiares inclusivos, ressalva sobre pesos e tamanho de amostra não especificado.

**Blogs**

- James Governor (RedMonk), "Towards Progressive Delivery" — https://redmonk.com/jgovernor/towards-progressive-delivery/ — embasa: conceito de entrega progressiva como cesto de práticas (canário, flags, observabilidade), controle do raio de impacto, ondas por política ou região, ressalva do próprio autor sobre a necessidade do termo.

**Sites/guias de referência**

- Google SRE, sre.google — https://sre.google/workbook/canarying-releases/ — embasa: o mesmo conjunto de práticas do capítulo acima.
- A seção de dimensionamento de amostra do tópico é derivação estatística elementar do autor do tópico (não citada de fonte). As fontes "ACM Queue — Canary Analysis Service" e o blog de tecnologia da Netflix sobre análise automatizada de canário retornaram erro 403 e não foram abertas.
