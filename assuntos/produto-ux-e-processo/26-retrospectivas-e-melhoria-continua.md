---
assunto: produto-ux-e-processo
topico: retrospectivas-e-melhoria-continua
resumo: "Como o time melhora o próprio processo: retrospectiva estruturada em fases, baseada em dados, que termina em poucas ações tratadas como experimentos com dono, prazo e critério de avaliação."
quando_ler: "ao desenhar ou reformular a retrospectiva de um time, ao propor mudança de processo, ou quando as mesmas queixas voltam retrospectiva após retrospectiva sem mudança"
relacionados: [produto-ux-e-processo/23-cadencias-e-ritos-do-time, produto-ux-e-processo/22-metricas-de-fluxo-de-trabalho, produto-ux-e-processo/21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso, produto-ux-e-processo/25-definicao-de-pronto-e-politicas-explicitas, produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/20-fundamentos-de-agilidade-e-pensamento-lean, produto-ux-e-processo/27-antipadroes-e-criterios-de-escolha-em-produto-e-processo, observabilidade-e-operacao, sociotecnico]
---
# Retrospectivas e melhoria contínua

## Conceitos

**Melhoria contínua** é a prática deliberada de mudar o próprio modo de trabalhar em pequenos passos, medir o efeito e manter ou descartar a mudança. Uma retrospectiva é o ponto de decisão recorrente desse ciclo: o time olha o período passado, entende o que aconteceu e escolhe o que mudar no próximo.

**Retrospectiva** é um encontro com tempo definido, dedicado a inspecionar o processo (não o produto) e sair com mudanças acionáveis. Duas fontes de rigor a distinguem de uma conversa de desabafo: uma estrutura em fases e uma saída verificável (ações com dono, prazo e critério de sucesso).

**Estrutura em cinco fases** (modelo dominante):

1. *Preparar o ambiente*: objetivo, agenda, combinados, check-in curto em que todos falam.
2. *Coletar dados*: fatos (eventos, decisões, métricas, artefatos) e percepções, para criar visão comum do período.
3. *Gerar entendimentos*: separar sintoma de causa, escolher os temas que mais importam.
4. *Decidir o que fazer*: poucas ações concretas.
5. *Encerrar*: registrar, agradecer, avaliar a própria retrospectiva.

Variante útil: inserir, depois da fase 1, uma fase *verificar hipóteses*, que revisa se os experimentos da retrospectiva anterior produziram o efeito esperado. Ela fecha o ciclo e é o que impede ações de desaparecerem.

**Diretriz básica** (premissa de segurança): partir da crença de que cada pessoa fez o melhor trabalho possível com o que sabia, com suas habilidades, recursos e a situação da época. A análise mira o sistema de trabalho, não pessoas. Sem essa premissa, as pessoas escondem informação e a fase de dados empobrece. Aprofundar cultura e segurança psicológica está fora deste tópico: ver [`../sociotecnico/`](../sociotecnico/).

**Ciclo PDCA** (planejar, executar, verificar, agir): ciclo de aprendizado em que uma mudança é planejada com uma previsão, executada em pequena escala, verificada contra a previsão e então padronizada, ajustada ou abandonada. Uma retrospectiva bem feita é um PDCA de duração igual ao intervalo entre retrospectivas: as fases 2 a 4 planejam, o período seguinte executa, a fase "verificar hipóteses" da retrospectiva seguinte verifica e age.

**Rotina de melhoria com condição-alvo** (kata de melhoria): padrão de quatro passos praticado até virar hábito:

1. Definir o desafio de longo prazo (de 6 meses a 3 anos), descrito de forma significativa.
2. Entender a condição atual com fatos e dados.
3. Definir a próxima condição-alvo: mensurável, com data de alcance entre uma semana e três meses.
4. Experimentar rumo à condição-alvo, em ciclos curtos (diários, quando o contexto permite), registrando cada experimento e perguntando após cada um: qual era o passo esperado, o que aconteceu, o que aprendemos, qual é o próximo obstáculo, qual o próximo passo.

A ideia central: o caminho até a condição-alvo não é previsível. Os obstáculos que aparecem indicam o que trabalhar. A "fronteira do conhecimento" é o ponto em que o time deixa de ter fatos; o próximo experimento deve ser feito ali.

**Mudança de processo como hipótese**: toda mudança de processo tem a forma "se fizermos X, esperamos observar Y em Z tempo, medido por M". Sem Y e M, a mudança não é verificável e vira opinião. Detalhes de desenho experimental em [14-fundamentos-de-experimentacao-e-testes-a-b](./14-fundamentos-de-experimentacao-e-testes-a-b.md); aqui a versão leve, adequada a um time pequeno sem controle estatístico.

**Dados em vez de só opinião**: opiniões revelam o que as pessoas sentem; dados revelam o que ocorreu. Crenças de engenheiros tendem a se formar por experiência pessoal, não por evidência. A retrospectiva deve cruzar os dois: métricas de fluxo e qualidade apontam onde olhar, a conversa explica por quê.

**Por que existe**: processos degradam com o tempo, o contexto muda e os problemas do time só são visíveis a quem trabalha nele. Sem rotina de inspeção, a melhoria depende de crises.

## Regras

1. **DEVE** realizar retrospectiva em cadência fixa e curta (ao fim de cada iteração ou intervalo equivalente), com tempo proporcional ao período revisado (referência de partida: cerca de 30 minutos por semana revisada, teto prático de 1 a 2 horas). Porque: feedback tardio perde detalhe e a mudança chega depois que o problema passou.
2. **DEVE** seguir uma estrutura em fases (preparar, coletar dados, gerar entendimentos, decidir, encerrar) e reservar tempo para cada uma. Porque: sem estrutura o tempo vai quase todo para coleta e discussão, e a decisão fica para os últimos minutos.
3. **DEVE** terminar com no máximo 1 a 3 ações; o ideal é 1 ou 2 por iteração. Porque: o time só absorve poucas mudanças por vez, e listas longas deixam as difíceis para trás.
4. **DEVE** dar a cada ação um único responsável nominal, uma data e um critério de conclusão observável. Ação sem dono deve ser descartada de forma explícita. Porque: dono coletivo é nenhum dono, e descartar abertamente preserva a credibilidade do processo.
5. **DEVE** escrever cada ação como hipótese testável: mudança proposta, resultado esperado, medida e data de avaliação. Exemplo: em vez de "reduzir erros", "reduzir defeitos conhecidos abertos para dez ou menos até a data X". Porque: sem critério não há como decidir manter, ajustar ou abandonar.
6. **DEVE** abrir toda retrospectiva revendo as ações e hipóteses da anterior, com veredito: mantida, ajustada, abandonada ou concluída. Porque: é o passo "verificar" do PDCA; sem ele o ciclo não fecha.
7. **DEVE** colocar as ações no mesmo sistema de trabalho do time: no quadro de trabalho visível e no planejamento da iteração seguinte, com capacidade reservada. Porque: ação tratada como "extra" perde a disputa contra a entrega.
8. **DEVE** usar dados objetivos na fase de coleta (métricas de fluxo, tendência de defeitos, retrabalho, tempos de espera, eventos do período), junto com as percepções. Porque: reduz viés de memória recente e disputas de opinião. Métricas de fluxo: [22-metricas-de-fluxo-de-trabalho](./22-metricas-de-fluxo-de-trabalho.md).
9. **DEVE** analisar causa antes de propor solução (por exemplo, perguntas "por quê" encadeadas, diagrama de causa e efeito) para os temas escolhidos. Porque: pular a análise produz remendos de sintoma que reaparecem.
10. **DEVE** estabelecer a premissa de que o problema é do sistema de trabalho, e não de pessoas, e fazer valer isso na condução. Porque: culpa reduz a honestidade das informações e esvazia a coleta de dados.
11. **DEVERIA** variar o formato (atividades de coleta, de análise, de decisão) quando o encontro virar rotina cansada, mantendo as cinco fases e o propósito. Porque: o formato fixo vira piloto automático, mas trocar a estrutura inteira perde a disciplina.
12. **DEVERIA** acompanhar as ações no meio do período (ritual curto existente, quadro visível), não só na retrospectiva seguinte. Porque: ação esquecida por duas semanas raramente é retomada.
13. **DEVERIA** definir uma condição-alvo de médio prazo (semanas a poucos meses) e tratar as ações como experimentos em direção a ela. Porque: dá direção às ações e evita uma lista de ajustes sem fim.
14. **DEVERIA** equilibrar ganhos rápidos com problemas estruturais maiores. Porque: só consertar o pequeno e fácil deixa o gargalo real intacto.
15. **DEVERIA** avaliar a própria retrospectiva ao fim (nota de 1 a 5 de retorno do tempo investido, ou uma pergunta aberta). Porque: é o único dado direto sobre se o formato funciona.
16. **DEVERIA** facilitar com alguém que se abstém do conteúdo quando o tema é sensível ou o time está travado (pessoa de fora do time ou rodízio). Porque: facilitar e opinar ao mesmo tempo distorce a condução.
17. **DEVERIA** encerrar explicitamente um tema quando várias abordagens falharam e o grupo concorda que o fator não pode ser mudado pelo time. Uma ação intermediária válida é coletar dados. Porque: temas "eternos" consomem a energia das retrospectivas e geram descrença.
18. **EVITAR** usar a retrospectiva como avaliação de desempenho individual ou como relatório para a gestão. Porque: destrói a segurança necessária para falar de verdade.
19. **EVITAR** ações que dependem de decisão fora do alcance do time sem rota de escalonamento. Porque: o time não pode executá-las; transforme-as em um pedido com dono e prazo para quem decide.
20. **EVITAR** lista de ações vagas ("melhorar a comunicação"). Porque: não se pode concluir o que não tem forma observável.
21. **EVITAR** mudar várias coisas ao mesmo tempo sem forma de separar os efeitos. Porque: o resultado fica ininterpretável e não se aprende qual mudança funcionou.
22. **EVITAR** tratar incidentes graves dentro da retrospectiva regular. Porque: precisam de análise própria; ver [`../observabilidade-e-operacao/`](../observabilidade-e-operacao/).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O time tem retrospectiva mas as mesmas queixas voltam | Auditar o ciclo de ações (dono, prazo, revisão no início, visibilidade, capacidade reservada) antes de mudar o formato | Manter o formato e variar só a atividade de coleta |
| Há mais de 3 ações candidatas | Votar e ficar com 1 a 3; registrar o restante em um backlog de melhorias visível | Seguir com as escolhidas |
| A ação tem efeito mensurável | Escrever como hipótese com métrica, valor-alvo e data de avaliação | Definir um critério observável qualitativo (ex.: "a revisão de código é feita em menos de um dia útil na percepção da maioria, medido por pesquisa de 3 perguntas") |
| Há dados de fluxo e qualidade disponíveis | Levar de 2 a 4 gráficos para a fase de coleta e perguntar "o que vemos de surpresa?" | Começar com linha do tempo de eventos e coletar uma medida simples (tempo de espera) no período seguinte |
| O tema exige conversa difícil com alguém | Definir prazo, preparar a conversa, dividir com um par e agendar na agenda | Reformular como mudança de acordo de equipe, não de pessoa |
| O problema depende de outra equipe ou gestão | Criar ação "levar a questão" com dono, dado de apoio e data; reportar resultado na retrospectiva seguinte | Se for fora de alcance e já tentado, encerrar o tema explicitamente |
| O time está pequeno e maduro, com problemas poucos | Retrospectiva curta (30 a 45 min), foco em verificar hipóteses e escolher uma ação | Retrospectiva completa em cinco fases com atividades de análise |
| Intervalo longo (release, projeto, trimestre) | Retrospectiva longa com linha do tempo, análise de causas e várias horas | Cadência curta de iteração |
| Participação baixa, silêncio, respostas protocolares | Mudar atividade de coleta (anônima, escrita em silêncio, por pares) e revisar a premissa de segurança | Manter a atividade atual |
| O formato cansou | Trocar a atividade dentro de uma fase, mantendo as cinco fases | Manter e reduzir a duração |
| A mudança proposta é grande ou de alto risco | Fazer piloto de 1 a 2 iterações com um subgrupo ou um tipo de item de trabalho, com critério de saída | Executar para todo o time e avaliar na próxima retrospectiva |
| Há uma meta de melhoria de médio prazo | Adotar condição-alvo com data e rodar experimentos em ciclos curtos | Manter ações independentes por retrospectiva |

> Nota (posição minoritária): parte da literatura de melhoria contínua enxerga a retrospectiva periódica como insuficiente e propõe prática diária de experimentação (ciclos curtos com registro e conversa de acompanhamento de poucos minutos), em vez de um encontro a cada duas semanas. A posição dominante em times de software mantém a retrospectiva por iteração e acrescenta acompanhamento curto no meio do período. Adote a variante diária quando o time tem uma condição-alvo clara e já domina a retrospectiva.

> Nota (posição minoritária): alguns autores defendem que a retrospectiva deve ser aberta a todo tipo de assunto (inclusive relacionamento); outros, que ela precisa ser focada em um tema por vez. Adote o foco em 1 a 3 temas; o que sobra vai ao backlog.

## Checklist

**Ao planejar**

- [ ] Data, duração e participantes fixos; evitar convidar quem inibe a fala (chefia direta) sem combinar antes.
- [ ] Objetivo da retrospectiva definido (iteração comum, tema específico, pós-release).
- [ ] Dados reunidos antes: métricas de fluxo, tendência de defeitos, eventos do período, estado das ações anteriores.
- [ ] Lista das ações e hipóteses da retrospectiva anterior com veredito a coletar.
- [ ] Atividade para cada fase escolhida (variar no máximo uma ou duas por vez).
- [ ] Facilitador definido; se for membro do time, combinar como ele participa do conteúdo.
- [ ] Ferramenta ou superfície para anotação e registro pronta, com acesso do time inteiro.
- [ ] Capacidade para ações reservada no planejamento da iteração seguinte.

**Ao revisar**

- [ ] A retrospectiva terminou com 1 a 3 ações, cada uma com dono, data e critério.
- [ ] Cada ação está escrita como hipótese (mudança, efeito esperado, medida, data de avaliação) ou tem critério observável.
- [ ] As ações estão no quadro visível do time e no planejamento da próxima iteração.
- [ ] Houve análise de causa para os temas escolhidos, não só lista de queixas.
- [ ] As ações da retrospectiva anterior receberam veredito explícito.
- [ ] A coleta usou dados objetivos, não só percepção.
- [ ] A premissa de segurança foi respeitada (sem culpa individual, sem exposição).
- [ ] A retrospectiva foi avaliada pelo time (nota ou pergunta aberta).
- [ ] Temas recorrentes sem progresso foram tratados: escalados, reformulados ou encerrados.
- [ ] O registro (ações, hipóteses, vereditos) é consultável pelo time depois.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Lista de 8 a 15 ações ao final | Limitar a 1 a 3 por votação; mover o resto para backlog de melhorias |
| Ações sem dono ou com dono "o time" | Dono nominal único; sem dono, descartar abertamente |
| Ações sem data ou critério ("melhorar a comunicação") | Reescrever com comportamento observável, data e medida |
| Ações feitas à parte do trabalho, em horário extra | Incluí-las no planejamento com capacidade reservada |
| Início da retrospectiva sem rever ações anteriores | Fase obrigatória de verificar hipóteses com veredito |
| Ações em documento esquecido ou na memória do facilitador | Quadro visível, revisão no meio do período, gatilho na agenda |
| Mesmo tema reaparece por 3 ou mais retrospectivas | Auditar o ciclo de ação; se esgotado, encerrar o tema explicitamente ou escalar |
| Retrospectiva só de queixas, sem análise | Reservar fase de entendimentos com análise de causa antes de decidir |
| Só opiniões, discussão de quem lembra melhor | Levar dados de fluxo, qualidade e linha do tempo à fase de coleta |
| Só ganhos pequenos e fáceis | Reservar uma ação por ciclo para o gargalo estrutural, ou desdobrá-lo em experimentos |
| Silêncio, participação desigual, domínio de uma pessoa | Coleta em silêncio e por escrito, rodadas curtas por pessoa, revisitar combinados |
| Culpa de pessoa ou da equipe vizinha | Reforçar a premissa; reformular como "o que no sistema levou a isso" |
| Gestão exige relatório ou usa a retrospectiva para avaliar pessoas | Separar o registro do time do que se comunica para fora; só publicar o que o time decidir |
| Formato idêntico por muitos meses, participação protocolar | Trocar atividades por fase e avaliar com nota; manter as fases |
| Mudança grande aplicada de uma vez, sem critério de saída | Piloto limitado, hipótese e data de decisão |
| Muitas mudanças simultâneas, impossível atribuir efeito | Uma ou duas mudanças por vez; as demais em fila |
| Ações dependem de quem não está na sala, sem plano | Ação "levar a questão" com dono, dado e data; dar retorno na retrospectiva seguinte |
| Retrospectiva substitui análise de incidente grave | Fazer a análise própria do incidente; levar à retrospectiva só as ações de processo |
| Time perde fé ("de nada adianta") | Fazer uma melhoria pequena e visível acontecer em um ciclo; mostrar o histórico de ações concluídas |

## Exemplo agnóstico

Modelo de registro e ciclo de uma retrospectiva de 60 minutos para um período de duas semanas (pseudocódigo).

```
RETROSPECTIVA <data> (duração: 60 min)

0. Preparar (5 min)
   check-in: cada pessoa diz uma palavra sobre o período
   lembrar a premissa e o objetivo do encontro

1. Verificar hipóteses (10 min)
   para cada experimento da retrospectiva anterior:
       esperado   = "tempo médio de revisão cai de 3 dias para 1 dia até <data>"
       observado  = <valor medido>
       veredito   = MANTER | AJUSTAR | ABANDONAR | CONCLUIR
       decisão    = <o que muda no processo por causa disso>

2. Coletar dados (15 min)
   painel de dados (levado pelo facilitador):
       tempo de ciclo (mediana e percentil 85), por semana
       itens bloqueados e tempo bloqueado
       defeitos abertos por origem
       retrabalho (itens reabertos)
   linha do tempo do período, preenchida em silêncio pela equipe
   pergunta: "o que nos surpreende nestes números e nesta linha do tempo?"

3. Gerar entendimentos (15 min)
   agrupar observações por tema; votar nos 2 temas de maior impacto
   para cada tema: encadear "por quê?" até uma causa dentro do alcance do time
   separar: dentro do alcance | depende de outro grupo | fora de alcance

4. Decidir (10 min)
   escolher no máximo 2 ações
   para cada uma:
       mudança     = "revisões são iniciadas em até 4 horas úteis após o pedido,
                      combinado em acordo de equipe"
       hipótese    = "tempo de espera em revisão cai de 3 para 1 dia"
       medida      = mediana semanal do tempo em "aguardando revisão"
       dono        = <uma pessoa>
       avaliar em  = <data da próxima retrospectiva>
       risco       = "queda de foco por interrupções"; critério de saída =
                      "se interrupções passarem de <limite>, rever o acordo"
   para temas "depende de outro grupo": criar ação "levar a questão"
       com dono, dado de apoio e data

5. Encerrar (5 min)
   registrar ações no quadro visível e no planejamento da iteração
   reservar capacidade (ex.: 10% do tempo) para as ações
   avaliar a retrospectiva: nota de 1 a 5 e uma frase sobre o que mudar

ENTRE RETROSPECTIVAS
   dono de cada ação atualiza o estado no ritual diário curto
   se uma ação não avançou por 3 dias úteis: dono pede ajuda ou renegocia o escopo
```

Esboço de condição-alvo para melhoria de médio prazo:

```
DESAFIO (6 a 12 meses): "entregar mudanças pequenas e seguras com frequência alta"
CONDIÇÃO ATUAL: mediana de tempo de ciclo = 9 dias; 20% dos itens voltam por defeito
PRÓXIMA CONDIÇÃO-ALVO (até <data, 6 semanas>): mediana <= 5 dias; reabertos <= 10%
EXPERIMENTOS (um por retrospectiva, registrados):
   # | mudança | esperado | observado | aprendizado | próximo obstáculo
   1 | limite de itens em andamento no estado de construção = 5 | espera cai | ... | ... | ...
   2 | revisão em até 4 h úteis | tempo em revisão cai | ... | ... | ...
(limite por estado ou global, não por pessoa: ver tópico 21)
perguntas após cada experimento:
   qual era o passo esperado? o que aconteceu? o que aprendemos?
   qual é o obstáculo agora? qual é o próximo passo?
```

## Referências

**Livros**

- Mike Rother, *Toyota Kata: Managing People for Improvement, Adaptiveness, and Superior Results*, partes sobre Improvement Kata e Coaching Kata — https://public.websites.umich.edu/~jmondisa/TK/KATA_Files/IK_Reference_Guide.pdf — embasa: quatro passos (desafio, condição atual, condição-alvo mensurável com data de uma semana a três meses, experimentação diária com registro e as cinco perguntas), fronteira do conhecimento. Fonte: guia de referência do próprio autor (material de apoio do livro).
- Esther Derby e Diana Larsen, *Agile Retrospectives: Making Good Teams Great*, caps. 1 a 3 (cinco fases) e cap. sobre catalisar mudança — https://www.informit.com/articles/article.aspx?p=2916288&seqNum=3 — embasa: fases, coleta de dados, geração de entendimentos, decisão de ações como experimentos com hipótese e dono. O livro em si não foi aberto; as regras sobre as cinco fases estão confirmadas pela fonte aberta e pelo artigo de Matthies e Dobrigkeit (abaixo).
- Norman Kerth, *Project Retrospectives: A Handbook for Team Review* (não aberto: citado por conhecimento consolidado), cap. sobre a Diretiva Primordial — confirmado em https://retrospectivewiki.org/index.php?title=The_Prime_Directive — embasa: premissa de que todos fizeram o melhor possível.
- W. Edwards Deming, *Out of the Crisis*, e Jeffrey Liker, *The Toyota Way* (não abertos: citados por conhecimento consolidado; capítulos sobre o ciclo planejar-executar-verificar-agir e sobre melhoria contínua) — embasam: origem do ciclo de aprendizado e do princípio de melhoria incremental; confirmados pelo guia do Improvement Kata acima, que adota o mesmo padrão científico (hipótese, experimento, verificação).

**Artigos/papers**

- Christoph Matthies e Franziska Dobrigkeit, "Towards Empirically Validated Remedies for Scrum Retrospective Headaches" — https://arxiv.org/pdf/1910.08763 — embasa: problemas recorrentes em retrospectivas (preparação fraca, baixa participação), uso de dados como ponto de partida ("start with the hard data"), efeito colateral de remédios gerando novos problemas, fases do modelo de Derby e Larsen.
- Norman Kerth, "The Prime Directive" (via Agile Retrospective Resource Wiki) — https://retrospectivewiki.org/index.php?title=The_Prime_Directive — embasa: texto e propósito da diretiva básica.
- "Ditch Unfinished Action Items", Scrum.org (autoria não verificada) — https://www.scrum.org/resources/blog/ditch-unfinished-action-items — embasa: causas de ações não concluídas e correções (limitar a 1 a 3, dono e data, revisar no início, quadro público, incluir no planejamento).

**Blogs**

- Retromat, "Retrospective fatigue? How to increase follow-through on action items" — https://retromat.org/blog/retrospective-fatigue-how-to-increase-follow-through-on-action-items/ — embasa: causas (ações vagas, sem dono, esquecidas, excesso), técnicas (gatilho, visibilidade, descartar ação sem dono, encerrar tema esgotado).
- InfoQ, "Retrospective Actions Done" — https://www.infoq.com/news/2014/02/retrospective-actions-done — embasa: acompanhamento no ritual diário, prazos em agenda, divisão de responsabilidade, ciclo aprender-aplicar-refletir.

**Sites/guias de referência**

- Agile Retrospective Resource Wiki — https://retrospectivewiki.org/ — embasa: catálogo e contexto da diretiva básica.
- Retromat — https://retromat.org/blog/retrospective-fatigue-how-to-increase-follow-through-on-action-items/ — embasa: catálogo de atividades por fase para variar o formato mantendo o propósito.
- Informit, artigo sobre modelo de seis fases de retrospectiva — https://www.informit.com/articles/article.aspx?p=2916288&seqNum=3 — embasa: fase de verificar hipóteses, definir experimentos com hipótese testável, no máximo três temas na iteração seguinte, encerramento com avaliação do retorno do tempo investido.

Tentativas sem sucesso (não citadas como fonte): página de Fowler sobre retrospectiva de iteração (HTTP 404), site pessoal de Esther Derby (página inicial sem conteúdo sobre o tema) e página do livro de Derby e Larsen em biblioteca digital (HTTP 403).
