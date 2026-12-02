---
assunto: produto-ux-e-processo
topico: fundamentos-de-agilidade-e-pensamento-lean
resumo: "Princípios que sustentam o processo de desenvolvimento: controle empírico, iterativo versus incremental, ciclos curtos de feedback, valores ágeis, desperdícios lean, economia do fluxo e mapa dos métodos."
quando_ler: "ao escolher ou revisar o processo de um time, ao avaliar se uma prática adotada produz agilidade de fato, ou ao decidir entre Scrum, Kanban e XP"
relacionados: [produto-ux-e-processo/01-fundamentos-de-produto-e-processo, produto-ux-e-processo/21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso, produto-ux-e-processo/22-metricas-de-fluxo-de-trabalho, produto-ux-e-processo/23-cadencias-e-ritos-do-time, produto-ux-e-processo/24-gestao-e-refinamento-de-backlog, produto-ux-e-processo/25-definicao-de-pronto-e-politicas-explicitas, produto-ux-e-processo/26-retrospectivas-e-melhoria-continua, produto-ux-e-processo/27-antipadroes-e-criterios-de-escolha-em-produto-e-processo, produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b]
---
# Fundamentos de agilidade e pensamento lean

## Conceitos

**Problema que resolve.** Desenvolver software é trabalho de descoberta: requisitos, tecnologia e mercado mudam, e o custo de errar só aparece quando há algo funcionando nas mãos de alguém. Um processo que presume que tudo é conhecido de antemão (plano detalhado, fases sequenciais, entrega única no fim) acumula risco invisível até o final. Agilidade e lean são duas famílias de resposta convergentes: reduzir o tempo entre agir e aprender, e eliminar o que não contribui para valor.

**Controle empírico de processo.** Em vez de prever o resultado e executar o plano (controle definido), o time age em passos pequenos, observa o resultado real e ajusta (controle empírico). Três pilares, nomeados pelo guia do Scrum: *transparência* (o trabalho e o progresso são visíveis a quem decide), *inspeção* (o produto e o progresso são examinados com frequência suficiente para detectar desvio) e *adaptação* (o processo ou o plano muda assim que a inspeção revela desvio). Sem transparência a inspeção é ilusória; sem inspeção frequente a adaptação chega tarde; sem poder de adaptar, a inspeção é só relatório. O mesmo ciclo aparece, sem o vocabulário de método, em Dave Thomas: descobrir onde se está, dar um pequeno passo em direção ao objetivo, ajustar o entendimento com o que se aprendeu, repetir. Regra de desempate dele: entre alternativas de valor semelhante, escolher a que facilita a mudança futura.

**Quando o empirismo vence o plano.** Quanto maior a incerteza (do que o usuário quer, de como construir, de quanto custa), maior o valor de cada observação real e menor o valor de um plano detalhado de longo prazo. Plano continua útil como linha de base que se revisa conforme se aprende, não como contrato com o futuro. Quando a incerteza é baixa e a mudança é cara (trabalho repetitivo, requisito regulatório fixo), plano mais detalhado é razoável; o empirismo não proíbe planejar, proíbe tratar o plano como fato.

**Iterativo e incremental são coisas diferentes.**

| Eixo | Incremental | Iterativo |
|---|---|---|
| Ideia | Construir o produto em partes, cada uma entregue e integrada | Repetir ciclos revisitando o que já existe (retrabalho planejado, refatoração) |
| Pergunta que responde | "Conseguimos entregar tudo no prazo, por etapas?" | "Estamos construindo a coisa certa e do jeito certo?" |
| Risco que reduz | Risco de agenda e de integração tardia | Risco de construir algo que ninguém quer ou que está mal desenhado |
| Falha se usado sozinho | Entrega todas as partes de um desenho que nunca foi validado | Refina indefinidamente sem nunca fechar um produto utilizável |

Quase todo projeto ágil é as duas coisas; é possível ser iterativo sem ser incremental (protótipo descartável para colher feedback e depois construir o produto final). A distinção aparece em Alistair Cockburn: incremental é estratégia de escalonamento; iterativo é a correção contra construir o errado, e as duas podem ser alternadas em estratégias compostas.

**Ciclo curto de feedback.** Menos tempo entre decisão e evidência do efeito. Existem feedbacks de escalas diferentes: compilação e testes (segundos a minutos), revisão por colegas (horas), entrega em produção e uso real (dias), resultado de negócio (semanas). Reduzir o ciclo reduz o custo de corrigir, o estoque de trabalho não validado e o apego a decisões erradas.

**Valores e princípios ágeis.** O manifesto (2001) declara quatro valores (indivíduos e interações sobre processos e ferramentas; software funcionando sobre documentação abrangente; colaboração com o cliente sobre negociação de contratos; responder a mudanças sobre seguir um plano) e doze princípios. Os valores à direita continuam importando; a preferência é de ênfase, não de exclusão. Os doze princípios, resumidos:

1. Satisfazer o cliente com entregas antecipadas e contínuas de software de valor.
2. Acolher mudança de requisitos, mesmo tardia, como vantagem competitiva.
3. Entregar software funcionando com frequência, preferindo o prazo mais curto (semanas a poucos meses).
4. Negócio e desenvolvimento trabalham juntos diariamente.
5. Construir em torno de pessoas motivadas, com ambiente, apoio e confiança.
6. A conversa direta é a forma mais eficiente de transmitir informação.
7. Software funcionando é a principal medida de progresso.
8. Ritmo sustentável, mantido indefinidamente.
9. Atenção contínua à excelência técnica e ao bom design aumenta a agilidade.
10. Simplicidade: maximizar o trabalho não feito.
11. As melhores arquiteturas, requisitos e designs emergem de equipes auto-organizadas.
12. Em intervalos regulares, o time reflete sobre como melhorar e ajusta o comportamento.

Leitura útil: quatro ideias sustentam os doze (feedback frequente, mudança bem-vinda, pessoas e colaboração, qualidade técnica como habilitador de velocidade). A síntese de Martin Fowler: agilidade é *adaptativa* (não preditiva) e *orientada a pessoas* (não a processo); o sucesso se mede em valor entregue.

**Pensamento lean aplicado a software.** Origem na manufatura enxuta (sistema Toyota de produção), adaptado a software por Mary e Tom Poppendieck. Sete princípios: eliminar desperdício; amplificar o aprendizado; decidir o mais tarde possível (sem paralisar: adiar decisões irreversíveis até haver informação, manter opções abertas); entregar o mais rápido possível; empoderar o time; construir integridade (qualidade conceitual e técnica desde o início); otimizar o todo. Cadeia de ideias lean: definir *valor* do ponto de vista de quem usa, mapear o *fluxo* de valor da ideia ao uso, fazer o trabalho fluir sem esperas, *puxar* trabalho conforme há capacidade em vez de empurrar, e buscar melhoria contínua.

**Mapa dos sete desperdícios** (tabela do livro dos Poppendieck, adaptando os sete desperdícios da manufatura):

| Manufatura | Software | Como aparece e custa |
|---|---|---|
| Estoque | Trabalho parcialmente feito | Código não integrado, especificação sem implementação, funcionalidade sem teste ou sem implantação: capital parado que envelhece, esconde defeitos e adia feedback |
| Processamento extra | Processos extras | Documentos, aprovações e relatórios que ninguém usa para decidir |
| Superprodução | Funcionalidades extras | Parte relevante do que se constrói é pouco ou nunca usada, e cada funcionalidade tem custo de manutenção, teste e complexidade |
| Transporte | Troca de tarefa | Dividir atenção entre várias frentes: custo de reentrada e fila em cada uma |
| Espera | Espera | Esperar revisão, ambiente, decisão, dependência de outro time |
| Movimento | Movimento (passagens de bastão) | Cada transferência entre pessoas perde contexto e cria fila |
| Defeitos | Defeitos | Quanto mais tarde achado, mais caro; defeito sem corrigir também é estoque |

**Economia do desenvolvimento de produto (fluxo).** Reinertsen reformula o problema em termos econômicos: o que se otimiza é o resultado econômico do conjunto, não a ocupação de pessoas ou o cumprimento de fases. Ideias centrais:

- *Custo do atraso*: quanto se perde por unidade de tempo de atraso de um item. Sem ele, priorização e decisão de fila são palpite. Detalhes de priorização: ver assunto de planejamento (`../planejamento-e-requisitos/`).
- *Filas*: trabalho esperando é estoque invisível; o custo da fila cresce com o tamanho dela e é raramente medido. Utilização perto de 100% de pessoas ou etapas faz as filas explodirem; folga é o que mantém o fluxo rápido.
- *Tamanho de lote*: o custo total tem forma de U, soma do custo de transação (preparar e liberar um lote) e do custo de manter (espera, risco, feedback atrasado). Reduzir o custo de transação (automação, cadência regular) torna lotes menores economicamente viáveis. Distinguir tamanho do item, tamanho do lote liberado junto, fila e trabalho em andamento: dividir itens sem reduzir o lote liberado não melhora o fluxo.
- *Variabilidade* não é sempre inimiga: em desenvolvimento há assimetria de retorno, e reduzi-la indiscriminadamente elimina também as opções de ganho.

Gestão de fluxo e limites de WIP: [21](./21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md). Métricas de fluxo: [22](./22-metricas-de-fluxo-de-trabalho.md).

**Origem acadêmica.** Takeuchi e Nonaka (1986) descreveram desenvolvimento de produto em que fases se sobrepõem e um time multifuncional percorre o trabalho junto, como rugby, em contraste com a corrida de revezamento em fases sequenciais. Daí o termo "scrum".

**Mapa comparativo dos métodos mais usados** (o que prescreve e o que deixa em aberto):

| Método | Prescreve | Deixa em aberto |
|---|---|---|
| Scrum | Papéis (dono do produto, desenvolvedores, responsável pelo método), eventos de duração fixa (Sprint de até um mês, planejamento, reunião diária, revisão, retrospectiva), artefatos com compromisso (Backlog do Produto com Meta do Produto; Backlog da Sprint com Meta da Sprint; Incremento com Definição de Pronto) | Práticas técnicas, como dividir itens, como medir fluxo, como escalar, quando liberar (pode ser mais de uma vez por Sprint) |
| Kanban | Visualizar o fluxo, limitar trabalho em andamento, gerir o fluxo, tornar políticas explícitas, ciclos de feedback, melhorar de modo evolutivo; sem iterações obrigatórias, sem papéis | Cadência de planejamento e entrega, práticas técnicas, estrutura do time |
| Extreme Programming (XP) | Práticas técnicas e de colaboração: programação em par, desenvolvimento orientado a testes, integração contínua, refatoração, design simples, releases pequenos, cliente presente, ritmo sustentável, valores (comunicação, simplicidade, feedback, coragem, respeito) | Gestão de backlog e priorização no nível do negócio, métricas de fluxo |
| Lean (princípios) | Princípios e desperdícios acima; é lente de análise, não rito | Qualquer rito ou papel concreto |
| Crystal (Cockburn) | Família de métodos calibrada por tamanho e criticidade; comunicação osmótica, entregas frequentes, reflexão; método como "jogo cooperativo" de invenção e comunicação | Conjunto fixo de práticas |

Os métodos se compõem: Scrum prescreve a gestão e deixa as práticas técnicas para XP; Kanban acrescenta limite de WIP e métricas de fluxo a qualquer um. Para escolher, ver [27](./27-antipadroes-e-criterios-de-escolha-em-produto-e-processo.md). Detalhe de ritos: [23](./23-cadencias-e-ritos-do-time.md); backlog: [24](./24-gestao-e-refinamento-de-backlog.md); definição de pronto: [25](./25-definicao-de-pronto-e-politicas-explicitas.md); retrospectivas: [26](./26-retrospectivas-e-melhoria-continua.md).

**Adotar práticas não é ter agilidade.** Fowler descreve a "semântica diluída" do termo: organizações adotam nome e cerimônias e rejeitam valores e princípios ("faux-agile"), com consultorias e fornecedores impondo um método único ("complexo industrial ágil"). Dave Thomas propõe tratar agilidade como o que as pessoas fazem (o ciclo de aprender e ajustar) e não como rótulo que se compra. Fowler também alerta para o "Scrum flácido": cerimônias do método sem excelência técnica (testes, refatoração, integração contínua), de modo que o time perde velocidade quando o código degrada. Os princípios de excelência técnica e simplicidade são condição, não enfeite.

## Regras

1. **DEVE** tratar o processo como controle empírico: toda decisão de processo e de produto precisa de um ponto de inspeção definido (quem olha, o quê, quando) e de poder real de adaptar. Porque: transparência sem inspeção e inspeção sem adaptação não corrigem rumo.
2. **DEVE** entregar incrementos usáveis e integrados em ciclos curtos (de dias a poucas semanas) e inspecioná-los com quem usa ou decide. Porque: o princípio central é software funcionando como medida de progresso, e feedback sobre documento ou promessa é fraco.
3. **DEVE** combinar iteração e incremento de forma consciente: incremento para entregar valor por partes, iteração para revisitar decisão de desenho com base no feedback. Porque: só incremento entrega partes de um desenho não validado; só iteração nunca fecha um produto.
4. **DEVE** definir valor do ponto de vista de quem usa e mapear o fluxo da ideia ao uso antes de otimizar etapas isoladas. Porque: otimizar o local piora o todo.
5. **DEVE** tornar o trabalho em andamento visível e conhecer as filas. Porque: estoque de trabalho parcial é o desperdício dominante e é invisível por padrão.
6. **DEVE** ter excelência técnica (testes automatizados, refatoração contínua, integração e entrega frequentes, ver `../entrega-continua/` e `../testes-e-qualidade/`) como pré-requisito do processo ágil. Porque: sem ela, ciclo curto vira dívida acumulada e a capacidade de mudar cai.
7. **DEVERIA** reduzir tamanho de lote (itens e liberações) enquanto reduz o custo de transação (automação, cadência regular). Porque: lotes menores trazem feedback mais cedo, menos risco e diagnóstico mais fácil; o ótimo tem forma de U.
8. **DEVERIA** priorizar com custo do atraso e duração, não por ordem de chegada. Porque: em desenvolvimento a ordem de chegada quase nunca é economicamente ótima (priorização em `../planejamento-e-requisitos/`).
9. **DEVERIA** deixar folga de capacidade e limitar o trabalho em andamento. Porque: utilização próxima de 100% faz filas e tempos de espera crescerem sem limite.
10. **DEVERIA** adiar decisões difíceis de reverter até o último momento responsável e manter opções abertas, e tomar rápido as reversíveis. Porque: informação chega com o tempo e a decisão tardia usa mais dela, mas indecisão por sistema vira espera.
11. **DEVERIA** deixar o time escolher e evoluir o próprio método a partir dos princípios. Porque: o contexto muda e o método imposto de fora tende a virar ritual.
12. **DEVERIA** refletir regularmente sobre como trabalhar e ajustar (formato é secundário; o ato é o ponto). Porque: é o último princípio do manifesto e o mecanismo de adaptação do processo.
13. **EVITAR** adotar um método como pacote fechado sem entender qual princípio cada prática serve. Porque: prática sem princípio é ritual e se desfaz sob pressão.
14. **EVITAR** medir progresso por atividade (tarefas concluídas, horas, pontos) e usar métricas como meta individual. Porque: métricas usadas como alvo distorcem o comportamento; progresso é software funcionando e valor entregue.
15. **EVITAR** tratar agilidade como sinônimo de ausência de planejamento ou de documentação. Porque: os valores preferem, não eliminam; planejar adaptativamente e documentar o necessário continuam sendo trabalho.
16. **EVITAR** confundir velocidade de entrega com tamanho de iteração: encurtar o ciclo sem reduzir lote liberado ou custo de transação só gera pressa. Porque: o ganho vem do fluxo, não do calendário.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Incerteza alta sobre o que construir | Ciclos iterativos curtos com validação real (ver [07](./07-prototipacao-e-validacao-de-hipoteses.md), [14](./14-fundamentos-de-experimentacao-e-testes-a-b.md)) | Plano mais detalhado por incrementos, revisado a cada marco |
| Trabalho é fluxo contínuo de demandas de tamanhos e urgências variados (suporte, operação) | Kanban: limitar WIP, políticas explícitas, métricas de fluxo | Se o trabalho vem em ondas planejáveis e o time precisa de foco, Scrum com Meta da Sprint |
| Time precisa de cadência, foco e ritos de inspeção definidos | Scrum, mas com práticas técnicas de XP | Kanban com cadências opcionais de revisão e retrospectiva |
| Qualidade técnica é o gargalo (defeitos, medo de mudar) | Práticas de XP: testes, integração contínua, refatoração, programação em par | Ajustar só o processo de gestão (não resolve problema técnico) |
| Muito estoque de trabalho parcial e espera longa | Reduzir WIP e lote, medir fila | Se o custo de transação é alto, primeiro automatizar integração e entrega, depois reduzir lote |
| Liberação ocorre só ao fim da iteração, com itens acumulados | Liberar item a item quando pronto | Manter cadência de revisão separada da cadência de liberação |
| Requisito regulatório fixo ou mudança muito cara | Mais análise antecipada, ainda com incrementos | Empirismo pleno |
| Time adotou os ritos mas não muda de comportamento | Voltar aos princípios: o que cada rito decide? Medir ciclo de feedback real | Remover o rito que não gera decisão |
| Organização quer "ser ágil" por programa imposto de fora | Partir de resultados desejados e dos princípios; o time escolhe práticas | Aceitar que o rótulo e a agilidade podem divergir |

> Nota (posição minoritária): parte da comunidade (Dave Thomas) defende abandonar o substantivo "ágil" e falar apenas de agilidade como prática, porque o rótulo foi capturado por consultorias. A posição dominante preserva o termo e tenta restaurar seu significado (Fowler). Outra divergência: o manifesto recomenda conversa presencial, mas trabalho remoto bem desenhado também atende ao princípio (o ponto é banda de comunicação, não local). Terceira: sobre redução de lote, uns defendem reduzir gradualmente (um terço a metade) e outros forçar entrega frequente para que a dor motive a automação; a escolha depende da fragilidade do sistema e do custo de transação.

## Checklist

**Ao planejar**

- [ ] O trabalho está em contexto de alta incerteza? Se sim, há ciclo curto de validação com usuário real, não só marco de entrega.
- [ ] Cada decisão relevante tem ponto de inspeção (quem, o quê, quando) e alguém com autoridade para adaptar.
- [ ] O fluxo da ideia ao uso está mapeado e o valor está definido do ponto de vista de quem usa.
- [ ] Os maiores desperdícios (trabalho parcial, espera, passagem de bastão, funcionalidade extra) estão identificados com sinal observável.
- [ ] O método escolhido tem a lacuna conhecida (o que ele não prescreve) coberta por outra prática, especialmente a técnica.
- [ ] Há política de lote e de liberação independente do calendário de iteração.
- [ ] Há capacidade de folga e limite de trabalho em andamento previstos.
- [ ] Práticas técnicas (testes, integração, entrega) estão no plano como pré-requisito, não como melhoria futura.

**Ao revisar**

- [ ] O progresso é mostrado por software funcionando e por resultado, não por atividade?
- [ ] Cada rito do time produz decisão ou ajuste registrado? Quando foi o último?
- [ ] O tempo entre uma decisão e o primeiro feedback real está medido e decresce?
- [ ] O trabalho parcialmente feito (não integrado, não testado, não liberado) está contado e diminui?
- [ ] Mudança de requisito tardia é absorvida sem crise, ou o time a trata como ameaça?
- [ ] O time consegue explicar qual princípio cada prática atende e já removeu alguma que não atende?
- [ ] A qualidade interna (cobertura, tempo de mudança, defeitos escapados) está estável ou melhorando?
- [ ] Métricas estão sendo usadas para aprender, e não como meta de indivíduos?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Time executa todos os ritos, mas as decisões são tomadas fora deles e o plano não muda por feedback (adoção ritual) | Para cada rito, declarar qual decisão ele produz; remover o que não decide; reconectar a inspeção a poder de adaptar |
| Iteração é só sub-fase de cascata: "mini-cascata" de análise, desenvolvimento e teste em sequência, sem entrega usável | Fatiar verticalmente (pedaço pequeno de valor ponta a ponta) e fechar teste e integração dentro do ciclo |
| Todos os itens da iteração ficam prontos no último dia, liberação única ao fim | Reduzir lote: liberar item a item; limitar WIP; liberar sem esperar o fim do ciclo |
| Scrum flácido: cerimônias sem testes, refatoração ou integração contínua; a velocidade cai com o tempo | Introduzir práticas técnicas como parte da definição de pronto (ver [25](./25-definicao-de-pronto-e-politicas-explicitas.md)) |
| Método único imposto a todos os times por programa corporativo ("complexo industrial ágil") | Definir resultados esperados e princípios, deixar o time escolher e evoluir práticas |
| Progresso medido por tarefas ou pontos concluídos por pessoa; meta de velocidade | Medir software funcionando, tempo de ciclo e resultado; usar métricas para aprendizado do time |
| Todos ocupados o tempo todo, filas longas, tempo de espera cresce | Reduzir utilização planejada, limitar WIP, tornar filas visíveis |
| Backlog crescendo com funcionalidades nunca usadas e sem medição de uso | Tratar funcionalidade extra como desperdício: validar antes (ver [02](./02-descoberta-continua-e-mapeamento-de-oportunidades.md)) e medir uso depois |
| Muitas aprovações e documentos sem uso em decisão | Eliminar o processo extra ou ligar cada documento a uma decisão |
| Times separados por especialidade passando trabalho adiante (análise, dev, teste, operação) | Reduzir passagens de bastão; equipe com as competências do fluxo completo (ver `../sociotecnico/`) |
| Pessoas alocadas em várias frentes simultâneas | Limitar frentes por pessoa; custo de troca de contexto |
| "Ágil" usado como desculpa para não planejar, não documentar ou aceitar qualquer mudança sem custo | Restabelecer planejamento adaptativo e documentação suficiente; mudança é bem-vinda, mas é decisão econômica |
| Retrospectiva sem ação ou sem acompanhamento | Tomar poucas ações, com responsável e verificação no ciclo seguinte (ver [26](./26-retrospectivas-e-melhoria-continua.md)) |
| Discussão de nome do método ocupa mais tempo que a entrega | Voltar ao ciclo: onde estamos, qual o menor passo, o que aprendemos |

## Exemplo agnóstico

Diagnóstico de adoção ritual versus agilidade real, em pseudocódigo executável como roteiro de auditoria:

```
função auditar_agilidade(time):
    sinais = []

    # 1. ciclo de feedback real
    tempo_decisao_ate_feedback = mediana(time.itens, i => i.primeiro_uso_real - i.decisao_de_construir)
    se tempo_decisao_ate_feedback > limite_de_semanas:
        sinais.adicionar("feedback lento: ciclo curto só no calendário")

    # 2. lote liberado
    lote = média(time.liberacoes, l => contar(l.itens))
    se lote > 1 e time.custo_de_transacao_liberacao é alto:
        sinais.adicionar("lote grande por custo de transação alto: automatizar antes de reduzir")

    # 3. estoque de trabalho parcial
    parcial = contar(item em time.itens onde item.codigo_escrito e não item.em_producao)
    se parcial > capacidade_do_time:
        sinais.adicionar("estoque de trabalho parcial acima da capacidade")

    # 4. ritos que decidem
    para rito em time.ritos:
        decisoes = rito.decisoes_registradas(ultimos_90_dias)
        se decisoes está vazio:
            sinais.adicionar("rito sem decisão: " + rito.nome)

    # 5. qualidade técnica como pré-requisito
    se não time.tem(testes_automatizados, integracao_frequente, refatoracao):
        sinais.adicionar("prática de gestão sem excelência técnica")

    # 6. métricas
    se time.metricas_usadas_como_meta_individual:
        sinais.adicionar("métrica virou alvo e distorce comportamento")

    retorne sinais     # cada sinal aponta o princípio violado e o antipadrão correspondente
```

Esquema neutro de decisão de lote (custo em U):

```
custo_total(lote) = custo_transacao / lote + custo_manter * lote / 2
lote_otimo        = sqrt(2 * custo_transacao / custo_manter)
# reduzir custo_transacao (automação, cadência regular) desloca o ótimo para lotes menores
```

## Referências

**Livros**

- Mary e Tom Poppendieck, *Lean Software Development: An Agile Toolkit*, cap. 1 (sete princípios e tabela dos sete desperdícios) — (não aberto: citado por conhecimento consolidado; a tabela de desperdícios e os sete princípios foram confirmados na página https://en.wikipedia.org/wiki/Lean_software_development, que reproduz a Tabela 1.1) — embasa: princípios lean e mapa de desperdícios em software.
- Donald G. Reinertsen, *The Principles of Product Development Flow*, caps. sobre economia, filas e tamanho de lote — (não aberto: citado por conhecimento consolidado; resumos secundários abertos em https://www.scrum.org/resources/blog/batches-scrum) — embasa: custo do atraso, filas, curva em U do tamanho de lote.
- Kent Beck, *Extreme Programming Explained*, cap. sobre valores e práticas — (não aberto: citado por conhecimento consolidado; práticas e valores do XP também descritos nas fontes de Fowler abertas abaixo) — embasa: prescrição do XP.
- Alistair Cockburn, *Agile Software Development: The Cooperative Game* — (não aberto: citado por conhecimento consolidado; a distinção iterativo/incremental também confirmada em https://agilealliance.org/glossary/iterative-development/) — embasa: família Crystal e jogo cooperativo.

**Artigos/papers**

- Agile Manifesto, princípios — https://agilemanifesto.org/principles.html — embasa: os doze princípios.
- Ken Schwaber e Jeff Sutherland, *The Scrum Guide* — https://scrumguides.org/scrum-guide.html — embasa: pilares empíricos, valores, eventos, artefatos e compromissos do Scrum.
- Hirotaka Takeuchi e Ikujiro Nonaka, *The New New Product Development Game*, Harvard Business Review, 1986 — https://hbr.org/1986/01/the-new-new-product-development-game — embasa: origem do enquadramento (só a introdução da página foi aberta; o restante, a metáfora do rugby, vem de conhecimento consolidado).
- Martin Fowler, *The State of Agile Software in 2018* — https://martinfowler.com/articles/agile-aus-2018.html — embasa: semântica diluída, faux-agile, complexo industrial ágil, excelência técnica, times de produto.
- Dave Thomas, *Agile is Dead (Long Live Agility)* — https://pragdave.me/thoughts/active/2014-03-04-time-to-kill-agile.html — embasa: agilidade como ciclo de quatro passos e regra de desempate pela facilidade de mudança.
- Alistair Cockburn, *Using Both Incremental and Iterative Development* — https://www.se.rit.edu/~swen-256/resources/UsingBothIncrementalandIterativeDevelopment-AlistairCockburn.pdf — embasa: distinção incremental e iterativo (PDF aberto mas sem texto extraível; conteúdo confirmado por resumo de busca e pelo glossário abaixo).

**Blogs**

- Martin Fowler, página sobre agile — https://martinfowler.com/agile.html — embasa: agilidade adaptativa e orientada a pessoas, práticas técnicas, métricas, Scrum flácido.
- Scrum.org, *Batches in Scrum* — https://www.scrum.org/resources/blog/batches-scrum — embasa: item, lote, fila e WIP; custo de transação versus manter; redução gradual do lote.

**Sites/guias de referência**

- Agile Alliance, glossário: desenvolvimento iterativo — https://agilealliance.org/glossary/iterative-development/ — embasa: iterativo versus incremental e iterativo sem incremento.
- Wikipedia, *Lean software development* — https://en.wikipedia.org/wiki/Lean_software_development — embasa: sete princípios e tabela de desperdícios.
