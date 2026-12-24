---
assunto: planejamento-e-requisitos
topico: analise-de-trade-offs
resumo: Como comparar alternativas arquiteturais que trocam um atributo de qualidade por outro, calibrar o rigor pela reversibilidade da decisão e incluir custo e benefício na escolha.
quando_ler: ao escolher entre duas ou mais alternativas arquiteturais que melhoram um atributo e pioram outro, ao decidir se uma decisão deve ser tomada agora ou adiada, ou ao justificar investimento em flexibilidade.
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/02-atributos-de-qualidade, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, planejamento-e-requisitos/16-arquitetura-minima-viavel, planejamento-e-requisitos/18-priorizacao-de-escopo, decisoes-e-documentacao, arquitetura-e-estilos, sistemas-distribuidos-e-consistencia]
---
# Análise de trade-offs arquiteturais

## Conceitos

**Trade-off arquitetural.** Uma decisão de projeto cujo efeito melhora um atributo de qualidade e, pela mesma causa, piora outro. Quase toda decisão arquitetural relevante é assim: não existe alternativa que seja melhor em todos os atributos ao mesmo tempo. Analisar trade-offs é tornar explícito o que se ganha, o que se perde, para quem e com que confiança, antes de comprometer a estrutura do sistema. A taxonomia dos atributos está em [02-atributos-de-qualidade](./02-atributos-de-qualidade/INDICE.md); o formato de cenário que ancora cada comparação está em [03-cenarios-de-atributos-de-qualidade](./03-cenarios-de-atributos-de-qualidade.md).

**Decisão arquiteturalmente significativa.** Decisão que responde a um requisito arquiteturalmente significativo, é difícil de tomar, cara de mudar, ou as duas coisas. Problemas de arquitetura são "perversos" (wicked): raramente há uma resposta ótima única, e sim uma resposta defensável para um contexto. Por isso o objetivo da análise não é achar a "melhor" alternativa, e sim a alternativa cujas perdas o contexto consegue aceitar.

**Vocabulário do método de avaliação por trade-offs (ATAM).** O método estruturado de avaliação de arquitetura por trade-offs usa quatro conceitos de saída, com estas definições:

| Termo | Definição operacional |
|---|---|
| **Ponto de sensibilidade** | Propriedade de um ou mais componentes (ou de suas relações) que é crítica para alcançar uma resposta de atributo de qualidade. Funciona como um aviso amarelo: "cuidado ao mudar esta propriedade". Exemplo: o nível de confidencialidade de um canal depende do tamanho da chave; a latência de uma mensagem depende da prioridade do processo de menor prioridade na cadeia. |
| **Ponto de trade-off** | Propriedade que afeta mais de um atributo e é ponto de sensibilidade para mais de um deles. Exemplo: aumentar o nível de criptografia melhora a segurança prevista e consome tempo de processamento; se há requisito rígido de latência, o nível de criptografia é ponto de trade-off. São as decisões mais críticas da arquitetura. |
| **Risco** | Decisão potencialmente problemática: uma decisão importante que ainda não foi tomada, ou tomada sem que se entendam todas as consequências. |
| **Não-risco** | Decisão boa que repousa em premissas frequentemente implícitas. Só continua não-risco enquanto as premissas valerem; se mudarem, precisa ser rejustificada. |

Relação entre eles: o ponto de sensibilidade diz onde olhar; o ponto de trade-off diz onde dois atributos disputam o mesmo parâmetro; o valor concreto escolhido para um parâmetro sensível pode se tornar risco. Todo ponto de sensibilidade ou de trade-off deve acabar classificado como risco ou não-risco.

**Risco versus trade-off.** Um trade-off não é risco por padrão. Vira risco quando as partes interessadas nunca aprovaram explicitamente o sacrifício, ou quando a decisão não atende o cenário de maior prioridade. O trade-off deve ser apresentado às partes interessadas como uma escolha; a decisão tomada vira a justificativa do projeto.

**Reversibilidade.** Propriedade que mede quanto custa desfazer uma decisão. Duas categorias práticas: decisões de **mão única** (consequentes e quase irreversíveis, pedem deliberação lenta e consulta) e decisões de **mão dupla** (reversíveis, podem ser tomadas rápido por uma pessoa ou grupo pequeno com bom julgamento, e desfeitas se der errado). O rigor da análise deve ser proporcional à irreversibilidade, não à importância percebida.

**Último momento responsável.** Instante em que não decidir elimina uma alternativa importante. Adiar até lá permite decidir com mais informação; passar dele significa que a escolha foi feita por omissão, geralmente pior que uma escolha deliberada.

**Opção (analogia com opções reais).** Decidir adiar uma escolha, pagando agora para que mudar depois custe um valor conhecido, equivale a comprar uma opção: o direito, sem obrigação, de escolher mais tarde. O valor da opção vem de poder esperar por informação; o preço é o investimento em flexibilidade. Em ambiente de incerteza tecnológica alta, opções valem mais.

**Análise econômica (CBAM).** Método que parte dos cenários e dos resultados da avaliação por trade-offs e acrescenta valor (utilidade), custo, prazo e risco, ordenando estratégias arquiteturais por retorno (benefício dividido por custo). Não decide pelas partes interessadas: informa a decisão.

**Por que a técnica existe.** Sem análise explícita, três falhas se repetem: a primeira alternativa pensada vira a escolhida (ancoragem), o sacrifício aceito fica implícito e reaparece como surpresa em produção, e o rigor se distribui mal (muito esforço em decisões baratas de desfazer, pouco em decisões irreversíveis). Aplicar o processo pesado a decisões reversíveis gera lentidão, aversão a risco e poucos experimentos; aplicar o processo leve a decisões irreversíveis tende a produzir falhas caras.

## Regras

1. **DEVE** expressar cada alternativa e cada critério como cenário de atributo de qualidade mensurável (estímulo, ambiente, resposta com medida), nunca como adjetivo ("rápido", "flexível"). Porque: atributos abstratos são interpretados de modo inconsistente pelas partes interessadas e tornam a comparação impossível. Ver [03-cenarios-de-atributos-de-qualidade](./03-cenarios-de-atributos-de-qualidade.md).
2. **DEVE** comparar pelo menos duas alternativas reais, listando-as antes de escolher. Porque: sem alternativas explícitas, a primeira ideia ancora a decisão e a confirmação posterior só procura evidência a favor.
3. **DEVE** registrar, para cada alternativa, ao menos uma desvantagem (efeito certo sobre a solução) e ao menos um risco (efeito com probabilidade). Porque: desvantagem combate a ancoragem em vantagens; risco combate o otimismo; os dois são técnicas com efeito medido na redução desses vieses.
4. **DEVE** identificar, para cada decisão comparada, o parâmetro que a move (ponto de sensibilidade) e os atributos que ele afeta; quando afeta mais de um, marcá-lo como ponto de trade-off. Porque: é nesses parâmetros que a análise detalhada, o protótipo e a medição rendem mais.
5. **DEVE** declarar explicitamente o atributo sacrificado e obter aceite de quem responde por ele. Porque: trade-off não aprovado é risco; trade-off aprovado é justificativa de projeto.
6. **DEVE** classificar cada decisão como reversível ou irreversível e dimensionar o rigor por essa classe (ver Decisões). Porque: tratar tudo como irreversível paralisa; tratar tudo como reversível custa caro nas poucas decisões que não voltam.
7. **DEVE** escrever as premissas de cada não-risco e de cada estimativa usada na comparação (volume, taxa de mudança, custo de troca). Porque: um não-risco só vale enquanto suas premissas valerem, e premissa implícita não pode ser revalidada. Gestão de premissas e incerteza: [05-riscos-premissas-e-incertezas](./05-riscos-premissas-e-incertezas.md).
8. **DEVE** definir, antes da análise, o gatilho que faz a decisão ser reaberta (premissa que muda, métrica que cruza limite). Porque: sem gatilho, decisão revisável vira decisão eterna por inércia.
9. **DEVERIA** priorizar o escopo da análise por importância de negócio e dificuldade de atendimento do cenário (alta, média, baixa em cada eixo) e gastar o esforço nos cenários alto-importância e alta-dificuldade. Porque: o tempo de avaliação é o recurso escasso; o método só rende se concentrar nos pontos mais prováveis de revelar problema.
10. **DEVERIA** tratar o custo de adiar como custo de errar: comparar o custo de decidir agora com possível retrabalho contra o custo de esperar (alternativa que some, atraso, decisão tomada por omissão). Porque: adiar não é neutro; passado o último momento responsável a escolha é feita pelo acaso.
11. **DEVERIA** comprar flexibilidade (opção) só quando a incerteza é alta e o custo de exercê-la depois se mantém previsível, e escolher o nível de flexibilidade que minimiza o custo total esperado (investimento inicial mais probabilidade de troca vezes custo de troca). Porque: sem flexibilidade o risco de troca fica alto; flexibilidade total custa complexidade para proteger de eventos improváveis.
12. **DEVERIA** decompor uma decisão que parece binária em decisões menores, cada uma com seu leque de opções. Porque: o problema costuma ser composto (por exemplo, três escolhas independentes de integração em vez de "um padrão único"), e as combinações revelam soluções intermediárias.
13. **DEVERIA** buscar as decisões importantes escondidas atrás das visíveis: procurar alternativas reais, premissas não declaradas e a decisão anterior na árvore (escolher o melhor componente por função já decidiu "peças independentes em vez de produto integrado"). Porque: avaliar só a escolha final deixa a decisão estruturante sem análise.
14. **DEVERIA** usar análise quantitativa econômica (benefício/custo) apenas depois de ter cenários e estratégias candidatas, e limitar o esforço do próprio método a uma fração do que ele pode economizar. Porque: o método também tem custo; seu retorno é a qualidade da decisão menos o tempo gasto.
15. **DEVERIA** submeter a avaliação a quem não propôs a alternativa (revisor externo ao autor) quando a decisão é de mão única. Porque: viés de confirmação e otimismo são mais fortes em quem tem apego ao sistema ou à ideia.
16. **EVITAR** matriz ponderada com notas e pesos escolhidos sem teste de sensibilidade. Porque: os pesos determinam fortemente o ranking, são contestáveis e podem inverter o resultado.
17. **EVITAR** somar critérios em unidades diferentes sem normalizá-los para uma escala comum. Porque: soma só é válida entre grandezas comensuráveis.
18. **EVITAR** tratar qualidade interna como moeda de troca por velocidade de entrega. Porque: o custo da estrutura ruim aparece em semanas na velocidade de mudança; o "trade-off" costuma ser falso.
19. **EVITAR** construir generalidade para futuros não evidenciados. Porque: flexibilidade antecipada ajuda nas mudanças previstas e atrapalha nas imprevistas, e muitas vezes nunca é usada. Exceção: capacidades caras de acrescentar depois (por exemplo, suporte a vários idiomas) quando a equipe já domina o problema.
20. **EVITAR** declarar uma decisão "ainda não tomada" sem registrá-la como decisão pendente. Porque: decisões importantes ainda não tomadas são classe de risco; precisam de dono e de prazo.

## Decisões

### Quanto rigor aplicar

| Se | Faça | Senão |
|---|---|---|
| Decisão de mão dupla (desfazer custa pouco, é local, há como reverter) | Decida rápido, uma pessoa ou grupo pequeno; registre a premissa e o gatilho de revisão; use experimento ou protótipo de descarte | Trate como mão única |
| Decisão de mão única (custo alto de desfazer, afeta muitos componentes, dados ou contratos externos) | Liste alternativas, escreva cenários, identifique pontos de trade-off, obtenha aceite explícito, aplique revisão externa | Se a classificação é incerta, pergunte "qual é o custo de reverter em 6 meses?" e use a resposta |
| Dúvida se a decisão é reversível | Procure o ponto de maior acoplamento (dados persistidos, contratos publicados, fronteira de equipe) | Na dúvida entre as duas classes, trate como irreversível só a parte que prende dados ou contratos |
| Decisão aparentemente única, mas composta | Decomponha em decisões menores e classifique cada uma | Mantenha unida só se as partes não podem variar de modo independente |

### Quando decidir e quando adiar

| Se | Faça | Senão |
|---|---|---|
| Adiar não remove nenhuma alternativa e há informação nova a caminho | Adie até o último momento responsável; trabalhe em volta da decisão | Decida agora |
| Esperar elimina alternativa importante, ou a decisão trava o trabalho de várias equipes | Decida cedo, com a análise que couber no prazo, e registre o gatilho de revisão | Adie com prazo e dono |
| A decisão é cara de acrescentar depois (afeta dados persistidos, contratos públicos, segurança) e já se sabe que será necessária | Decida cedo; pague agora | Aplique a regra de adiar |
| A incerteza sobre o requisito é alta e há como isolar a escolha atrás de uma fronteira estável | Compre a opção: isole, adie, preserve o custo de troca previsível | Não pague por flexibilidade; escolha a alternativa mais simples |
| Adiar ficou sem prazo e sem dono | Marque a decisão como vencida e decida em uma reunião com prazo | Reabra apenas com fato novo |

### Como comparar

| Se | Faça | Senão |
|---|---|---|
| Poucas alternativas, critérios heterogêneos, decisão de mão dupla | Comparação qualitativa por cenário: quem vence em cada cenário e quanto custa a perda | Se há divergência entre pessoas, passe para a matriz ponderada |
| Várias alternativas e vários critérios, pesos negociáveis | Matriz ponderada em escala comum, com teste de sensibilidade dos pesos | Se o ranking inverte com pequena mudança de peso, a matriz não discrimina as alternativas: decida por restrição, por reversibilidade ou pelo atributo que o negócio aceita perder |
| Investimento relevante, estratégias concorrentes disputam orçamento | Análise de custo e benefício (utilidade por cenário, ponderada, dividida pelo custo) | Se não há como estimar utilidade, use comparação qualitativa e proteja a decisão com gatilho |
| Custo de flexibilidade em dúvida | Comparar custo total esperado: investimento inicial mais probabilidade de troca vezes custo de troca | Se não há estimativa de probabilidade, calcule o ponto de equilíbrio da probabilidade e julgue se é plausível |
| Decisão de mão única e sistema crítico | Avaliação completa por trade-offs com partes interessadas | Avaliação leve (abaixo) |

### Avaliação leve

Quando não há como reunir uma avaliação completa por trade-offs (que na literatura de referência leva em torno de três dias com equipe de avaliação e partes interessadas), uma avaliação leve preserva o núcleo do método. Esta seção é uma composição das etapas do método completo com o princípio de triagem da análise econômica; os passos são a forma mais curta que mantém as saídas essenciais.

| Passo | Conteúdo | Saída |
|---|---|---|
| 1. Direcionadores | Quem decide apresenta objetivos de negócio, restrições e atributos de qualidade dominantes em poucas linhas | Lista de direcionadores |
| 2. Arquitetura candidata | O arquiteto apresenta a(s) alternativa(s) no nível de detalhe necessário (visões, abordagens usadas, atributos atendidos) | Diagrama e lista de abordagens |
| 3. Árvore de utilidade reduzida | Atributos refinados em poucos cenários mensuráveis; cada cenário recebe importância de negócio e dificuldade (alta, média, baixa) | 5 a 10 cenários priorizados |
| 4. Análise por cenário | Para cada cenário alto-importância, percorrer como a alternativa o atende; anotar pontos de sensibilidade, pontos de trade-off, riscos e não-riscos | Registro estruturado |
| 5. Cenários de outros interessados | Uma rodada curta de cenários trazidos por quem opera, mantém ou usa; revisar com o mesmo método | Cenários adicionais |
| 6. Síntese | Agrupar riscos por tema (causa comum), ligar a objetivos de negócio, decidir | Decisão, riscos aceitos, gatilhos |

Regras da avaliação leve: raciocínio qualitativo ou de ordem de grandeza é suficiente, desde que seja explícito, previsível e repetível; todo ponto de sensibilidade ou de trade-off termina classificado como risco ou não-risco; avaliador deve ser alguém que não propôs a alternativa.

> Nota (posição minoritária sobre flexibilidade): uma corrente defende não construir flexibilidade antecipada e refatorar quando a necessidade aparecer, porque prever o que vai mudar é difícil e a complexidade extra dificulta toda mudança fora da prevista. A corrente oposta trata flexibilidade como opção com valor econômico em incerteza alta. As duas convergem em: pagar flexibilidade só com evidência de incerteza e custo de troca previsível, e dar preferência à simplicidade quando há dúvida. A posição dominante deste tópico é calcular o custo total esperado, não aplicar regra fixa em nenhum dos dois sentidos.

> Nota (posição minoritária sobre o "último momento responsável"): há quem critique a ideia por sugerir um instante único e preciso, e quem a considere licença para adiar sem fim. O ponto prático adotado aqui é adiar com dono, prazo e gatilho, nunca "até alguém lembrar".

> Nota (posição minoritária sobre o rigor): o método completo de avaliação cobre atributos e partes interessadas em profundidade, mas o próprio custo é um trade-off; métodos leves existem justamente porque o completo raramente cabe no ritmo de times pequenos. Adote o leve por padrão e o completo para decisões de mão única de alto impacto.

## Checklist

**Ao planejar**

- [ ] A decisão está formulada como pergunta com alternativas (não como "usar X")?
- [ ] Há pelo menos duas alternativas reais, incluindo "não fazer nada" ou "adiar" quando cabível?
- [ ] Os atributos em disputa estão escritos como cenários mensuráveis, com medida e limite?
- [ ] A decisão foi classificada como mão única ou mão dupla, com justificativa de uma linha?
- [ ] Foi identificada a decisão estruturante escondida atrás da visível (zoom out na árvore de decisão)?
- [ ] Cada alternativa tem ao menos uma desvantagem e ao menos um risco com probabilidade?
- [ ] O parâmetro de cada ponto de sensibilidade foi nomeado, junto com os atributos que ele move?
- [ ] O atributo que será sacrificado está declarado e tem aceite de quem responde por ele?
- [ ] As premissas (volume, taxa de mudança, custo de troca, probabilidade de troca) estão listadas e datadas?
- [ ] O último momento responsável foi estimado e o gatilho de revisão definido?
- [ ] Se há flexibilidade em jogo, o custo total esperado foi comparado entre os níveis (nenhum, moderado, total)?
- [ ] O esforço da própria análise é proporcional ao custo de errar?

**Ao revisar**

- [ ] A recomendação aparece como resultado de cenários, não de preferência ou de moda?
- [ ] Houve alternativa descartada sem análise? Por quê?
- [ ] Cada trade-off aceito aparece como escolha aprovada, e não como efeito colateral descoberto depois?
- [ ] Em matriz ponderada: pesos negociados, escala comum, teste de sensibilidade mostrando se o ranking inverte?
- [ ] Em análise econômica: benefício calculado como ganho de utilidade sobre o estado atual, ponderado por cenário; intervalos ou faixas de incerteza nas estimativas?
- [ ] Os não-riscos listam as premissas que, se mudarem, os reabrem?
- [ ] Os riscos estão agrupados por causa comum (temas), e não como lista plana?
- [ ] O revisor é alguém que não propôs a alternativa vencedora?
- [ ] Há decisões "ainda não tomadas" registradas como pendentes com dono e prazo?
- [ ] O gatilho de revisão é observável (métrica, evento, data)?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A primeira solução pensada aparece como única; alternativas citadas só para descartar | Listar alternativas antes de avaliar; exigir desvantagem e risco para cada uma, inclusive a favorita (ancoragem e confirmação) |
| Documento só lista vantagens; riscos ausentes ou genéricos ("pode dar problema") | Exigir risco com probabilidade e consequência no cenário (otimismo) |
| "Depende" sem dizer de quê | Nomear o parâmetro e o atributo; escrever o cenário em que a resposta muda |
| Matriz com 12 critérios e pesos que somam o que o autor queria | Reduzir a critérios ligados a cenários; fazer teste de sensibilidade; remover critério que não discrimina |
| Pontuação soma latência em ms com custo em moeda e nota subjetiva | Normalizar em escala comum ou comparar por cenário |
| Toda decisão passa pelo mesmo comitê e pelo mesmo ritual | Classificar por reversibilidade; decidir as de mão dupla localmente |
| Decisão irreversível tomada em reunião de meia hora "para destravar" | Reclassificar como mão única; aplicar avaliação e revisão externa |
| Adiamento indefinido: "vamos ver depois" sem dono ou prazo | Definir último momento responsável, dono, gatilho; decidir no prazo |
| Camada de abstração "para trocar o componente quando quisermos" sem probabilidade de troca estimada | Comparar custo total esperado; remover se o ponto de equilíbrio da probabilidade é implausível |
| Comparação de produtos por planilha final de recursos | Voltar ao início da árvore de decisão: qual categoria, qual integração, quais cenários; a planilha final omite as escolhas anteriores |
| "Vamos cortar testes e estrutura para ir mais rápido" apresentado como trade-off | Tratar como falso trade-off: qualidade interna reduz custo de funcionalidades futuras; só trocar escopo ou prazo |
| Avaliação feita só pelo autor da arquitetura | Incluir revisor independente e partes interessadas com cenários próprios |
| Lista plana de 30 riscos sem priorização | Agrupar por tema, ligar a objetivos de negócio, priorizar por severidade (julgamento de negócio) e probabilidade (julgamento técnico) |
| Decisão registrada mas premissa mudou há meses | Rever não-riscos quando a premissa muda; acompanhar por gatilho |
| Escolha por "o que todo mundo usa" ou preferência pessoal sem cenário | Voltar aos cenários; avaliar contra os requisitos do contexto |

## Exemplo agnóstico

### 1. Matriz ponderada com teste de sensibilidade

Três alternativas (X, Y, Z), três critérios em escala comum de 1 a 5 (maior é melhor), derivados de cenários mensuráveis.

```
criterios         peso_A  peso_B   X   Y   Z
latencia_p95       0.40    0.50    5   3   4
evolucao_do_modelo 0.35    0.25    2   4   3
operacao           0.25    0.25    3   4   2

pontuacao com pesos A:
  X = 0.40*5 + 0.35*2 + 0.25*3 = 3.45
  Y = 0.40*3 + 0.35*4 + 0.25*4 = 3.60   <- vence
  Z = 0.40*4 + 0.35*3 + 0.25*2 = 3.15

pontuacao com pesos B (latencia mais importante):
  X = 0.50*5 + 0.25*2 + 0.25*3 = 3.75   <- vence
  Y = 0.50*3 + 0.25*4 + 0.25*4 = 3.50
  Z = 0.50*4 + 0.25*3 + 0.25*2 = 3.25

leitura: o ranking inverte com mudança de peso de 0.10; a decisao NAO deve ser
tomada pela matriz. Voltar ao cenario: qual atributo o negocio aceita perder?
```

### 2. Custo de flexibilidade (opção) com ponto de equilíbrio

```
custo_base            = 100          # alternativa sem flexibilidade, sem troca
custo_flexivel        = 150          # alternativa preparada para trocar (+50%)
custo_troca_depois    = 250          # custo extra se trocar na alternativa sem flexibilidade
custo_troca_flex      = 0            # premissa: exercer a opção na alternativa flexível custa ~0
p_troca               = 0.10         # probabilidade estimada de precisar trocar

custo_esperado_sem_flex = custo_base + p_troca * custo_troca_depois   = 125
custo_esperado_flex     = custo_flexivel + p_troca * custo_troca_flex = 150
=> sem flexibilidade ganha (125 < 150)

ponto de equilibrio: p = (custo_flexivel - custo_base) / (custo_troca_depois - custo_troca_flex)
                       = (150 - 100) / (250 - 0) = 0.20
se a premissa cair e custo_troca_flex = 50:  p = 50 / 200 = 0.25
regra: so compre a flexibilidade se p_troca estimada for maior que 0.20
       (ou se o custo_troca_depois for muito maior que 250).
```

### 3. Benefício e retorno por estratégia (análise econômica)

```
cenarios (peso relativo ao mais votado = 1.0):
  S1: tempo de resposta sob pico        peso 1.0
  S2: tempo para trocar fornecedor      peso 0.5

utilidade (0 a 100) no estado atual e esperada por estratégia:
                      atual  esperada_A  esperada_B
  S1                    40       70          90
  S2                    50       60          50

beneficio(estrategia) = soma sobre cenarios de (util_esperada - util_atual) * peso
  A = (70-40)*1.0 + (60-50)*0.5 = 35
  B = (90-40)*1.0 + (50-50)*0.5 = 50

custo (pessoa-mes):    A = 5      B = 10
retorno = beneficio / custo:   A = 7.0     B = 5.0

ordem por retorno: A, depois B, ate esgotar orcamento e prazo.
validar com a intuicao: A realmente prioriza o que o negocio quer?
incerteza: se a utilidade esperada de B varia de 80 a 95 e o custo de 8 a 14,
           calcular a faixa de retorno e a probabilidade de a ordem A > B mudar.
```

### 4. Registro de ponto de trade-off no formato de avaliação

```
decisao:           replicar escrita de forma sincrona em dois locais
cenario:           perda de um local não pode perder dado confirmado (resposta: 0 perdas)
atributos:         durabilidade (+), latencia de escrita (-)
parametro:         numero de réplicas que confirmam antes de responder
tipo:              ponto de trade-off (sensivel para dois atributos)
classificacao:     risco se latencia_p95 > 300 ms no cenario de pico; senão não-risco
premissas:         ligacao entre locais < 20 ms; pico de 500 escritas/s
gatilho_revisao:   latencia_p95 de escrita > 300 ms por 3 dias ou premissa de ligacao muda
aceite:            responsavel pelo produto aceita o acrescimo de latencia
```

## Referências

**Livros**

- Perera, Srinath, *Software Architecture and Decision-Making*, trecho "How to Design a System" (excerto oficial da editora) — https://www.informit.com/articles/article.aspx?p=3192420&seqNum=2 — embasa: opções têm custo e só valem às vezes; exemplo numérico de custo esperado de portabilidade (150% contra 125%) usado no exemplo 2; flexibilidade tem preço e o remédio não pode ser pior que o problema.
- Clements, Paul; Kazman, Rick; Klein, Mark, *Evaluating Software Architectures: Methods and Case Studies*, caps. sobre ATAM (não aberto: citado por conhecimento consolidado; as definições e etapas foram confirmadas no relatório técnico aberto abaixo) — embasa: vocabulário de pontos de sensibilidade, pontos de trade-off, riscos e não-riscos; árvore de utilidade; temas de risco.
- Bass, Len; Clements, Paul; Kazman, Rick, *Software Architecture in Practice*, capítulos de avaliação de arquitetura, seção de avaliação leve (não aberto: citado por conhecimento consolidado; a composição da avaliação leve deste tópico é síntese das etapas do relatório técnico aberto, e não reprodução do capítulo) — embasa: existência de variante leve de avaliação.
- Ford, Neal; Richards, Mark; Sadalage, Pramod; Dehghani, Zhamak, *Software Architecture: The Hard Parts*, cap. 15 "Build Your Own Trade-Off Analysis" (não aberto: citado por conhecimento consolidado; sem acesso ao texto) — embasa: premissa de que a arquitetura se decide por análise de trade-offs e não por respostas fixas; a regra aqui correspondente (declarar o que se sacrifica) está confirmada por fonte aberta (relatório técnico e guia aberto de ATAM).
- Hohpe, Gregor, *The Software Architect Elevator*, cap. 9 "Architecture Is Selling Options" (não aberto: citado por conhecimento consolidado; o argumento foi confirmado nos textos abertos do mesmo autor abaixo) — embasa: arquitetura como venda de opções.

**Artigos/papers**

- Kazman, Rick; Klein, Mark; Clements, Paul, *ATAM: Method for Architecture Evaluation*, CMU/SEI-2000-TR-004, Software Engineering Institute — https://www.sei.cmu.edu/documents/629/2000_005_001_13706.pdf (página da biblioteca: https://www.sei.cmu.edu/library/atam-method-for-architecture-evaluation) — embasa: definições de ponto de sensibilidade, ponto de trade-off, risco e não-risco; documentação de risco (decisão, resposta de atributo, justificativa); três tipos de cenário (uso, crescimento, exploratório); árvore de utilidade e prioridade (importância, dificuldade); tamanho dos grupos; raciocínio qualitativo que deve ser previsível e repetível; duração de cerca de três dias.
- Kazman, Rick; Asundi, Jai; Klein, Mark, *Making Architecture Design Decisions: An Economic Approach*, CMU/SEI-2002-TR-035 — https://www.sei.cmu.edu/documents/696/2002_005_001_14084.pdf (página: https://www.sei.cmu.edu/library/making-architecture-design-decisions-an-economic-approach) — embasa: passos da análise de custo e benefício, pesos por votação, utilidade de 0 a 100, benefício, retorno (benefício/custo), formato da curva de utilidade, tratamento de incerteza com faixas e probabilidade de inversão do ranking, triagem de cenários e custo do próprio método.
- Kazman, Rick; Klein, Mark; Barbacci, Mario; Longstaff, Thomas; Lipson, Howard; Carriere, Jeromy, *The Architecture Tradeoff Analysis Method*, CMU/SEI-98-TR-008 (página com resumo) — https://www.sei.cmu.edu/library/the-architecture-tradeoff-analysis-method/ — embasa: atributos de qualidade interagem e melhorar um piora outro; processo em espiral de arquitetura candidata, análise e mitigação de risco.
- Bezos, Jeff, carta aos acionistas de 2015 (anexo 99.1 ao relatório anual), U.S. Securities and Exchange Commission — https://www.sec.gov/Archives/edgar/data/1018724/000119312516530910/d168744dex991.htm — embasa: decisões Tipo 1 (mão única) e Tipo 2 (mão dupla); risco de aplicar o processo pesado a decisões reversíveis (lentidão, aversão a risco, poucos experimentos); aplicar o leve às irreversíveis falha.
- *Debiasing Architectural Decision-Making: An Experiment With Students and Practitioners* (arXiv 2502.04011) — https://arxiv.org/pdf/2502.04011 — embasa: vieses de ancoragem, confirmação e otimismo; técnicas de listar múltiplas alternativas, listar ao menos uma desvantagem e ao menos um risco; redução significativa de ancoragem e otimismo; profissionais mais suscetíveis que estudantes.

**Blogs**

- Hohpe, Gregor, "Architecture is selling options" — https://architectelevator.com/architecture/architecture-options/ — embasa: opção como decisão adiada; valor da opção vem de decidir com mais informação; incerteza alta aumenta o valor; custo de exercer depois deve ser previsível.
- Hohpe, Gregor, "Architect's shades of gray" — https://architectelevator.com/architecture/architects-shades-of-gray/ — embasa: custo total = investimento inicial + probabilidade de troca vezes custo de troca; mínimo entre os extremos; opções discretas; modelo qualitativo ainda supera intuição; decomposição de decisão binária em várias.
- Hohpe, Gregor, "Important decisions" — https://architectelevator.com/architecture/important-decisions/ — embasa: decisão não trivial como escolha entre alternativas com trade-offs; premissas não declaradas; decisão estruturante oculta; limite de planilhas de comparação finais.
- Fowler, Martin, "Is Design Dead?" — https://martinfowler.com/articles/designDead.html — embasa: arquitetura como decisões difíceis de mudar; reversibilidade e adiamento; curva de custo de mudança; YAGNI e custo da flexibilidade antecipada; exceções para capacidades caras de acrescentar depois.
- Fowler, Martin, "Is High Quality Software Worth the Cost?" — https://martinfowler.com/articles/is-quality-worth-cost.html — embasa: qualidade interna não é troca por velocidade; custo da estrutura ruim aparece em semanas.
- Atwood, Jeff, "The Last Responsible Moment" — https://blog.codinghorror.com/the-last-responsible-moment/ — embasa: definição do último momento responsável (citando Poppendieck), riscos de decidir cedo e de adiar sem critério.
- Curso aberto *ATAM* (publicado em dmccreary.github.io; autoria não verificada) (capítulo 10, análise de risco e relatórios) — https://dmccreary.github.io/atam/chapters/10-risk-analysis-atam-reporting/ (índice: https://dmccreary.github.io/atam/) — embasa: trade-off que só é risco se não aprovado; risco com severidade (julgamento de negócio) e probabilidade (julgamento técnico); não-risco com mesma exigência de evidência; temas de risco; dívida arquitetural como risco aceito. (Material didático de terceiros; o índice não descreve variante leve.)

**Sites/guias de referência**

- Wikipedia, "Architecture tradeoff analysis method" — https://en.wikipedia.org/wiki/Architecture_tradeoff_analysis_method — embasa: nove etapas do ATAM, duas fases, uso cedo no ciclo quando mudar é barato, ciclo iterativo do geral ao específico.
- Wikipedia, "Architectural decision" — https://en.wikipedia.org/wiki/Architectural_decision — embasa: decisão arquitetural como difícil de tomar, cara de mudar ou ambos; problema perverso; lista de decisões pendentes; riscos de decisão em grupo (omissões, pensamento de grupo).
- Wikipedia, "Weighted sum model" — https://en.wikipedia.org/wiki/Weighted_sum_model — embasa: soma ponderada exige unidades comensuráveis; pesos difíceis e contestáveis que determinam o ranking.
