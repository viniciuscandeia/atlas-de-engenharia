---
assunto: "planejamento-e-requisitos"
topico: "atributos-de-qualidade/selecao-dos-atributos-prioritarios"
resumo: "Procedimento para escolher os três a cinco atributos de qualidade que dirigem a arquitetura: levantar candidatos, traduzir preocupações de negócio, extrair implícitos, cortar o que não muda estrutura, priorizar com os interessados e registrar o que ficou de fora."
quando_ler: "ao fechar a lista de drivers arquiteturais de um sistema novo, ao revisar a lista quando o contexto muda, ou quando \"tudo é prioridade\"."
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/18-priorizacao-de-escopo, arquitetura-e-estilos, decisoes-e-documentacao]
---
# Seleção dos atributos prioritários

Escopo: **escolher** quais atributos dirigem a arquitetura. Escrever cada um como cenário mensurável: [Cenários de atributos de qualidade](../03-cenarios-de-atributos-de-qualidade.md). Decidir entre os que conflitam: [Análise de trade-offs arquiteturais](../04-analise-de-trade-offs.md). Mapa de interações: [Conflitos e reforços entre atributos](./04-conflitos-e-reforcos-entre-atributos.md).

## Conceitos

**Driver arquitetural de qualidade** é um atributo (ou cenário) que, se mudado, muda a estrutura do sistema. Atributos que não alteram a estrutura (um limite de tamanho de campo, uma cor) viram decisões de projeto locais, não drivers. A distinção vem dos três critérios de característica arquitetural: preocupação não ligada ao domínio, influência estrutural e importância crítica para o sucesso.

**Por que poucos.** Cada atributo prioritário impõe restrições estruturais. Muitos atributos produzem arquitetura genérica, que não otimiza nenhum e custa mais. A literatura de prática recomenda manter a lista final **o mais curta possível**: aponta-se **três** como alvo e algo perto de **sete** como teto informal. O objetivo é a arquitetura **menos pior**, não a ótima. Tentar atender todos produz sistema forte no papel e fraco na prática (o padrão do navio de guerra que afundou por excesso de ambição).

**Onde os atributos nascem.** Três fontes:

1. **Preocupações do domínio e do negócio**, traduzidas em atributos. O gerente de produto fala em fusões, prazo, satisfação do usuário; o arquiteto traduz.
2. **Requisitos explícitos**: números e frases nos requisitos e histórias de usuário ("10 mil usuários simultâneos", "disponível em horário comercial").
3. **Atributos implícitos**: não escritos, mas exigidos pelo contexto. Normalmente segurança, disponibilidade, privacidade, operabilidade, implantabilidade. Aparecem por conhecimento de domínio e por exigências legais.

**Tradução de preocupações de negócio em atributos** (exemplos, não exaustivos):

| Preocupação de negócio | Atributos candidatos |
|---|---|
| Fusões e aquisições | interoperabilidade, escalabilidade, adaptabilidade, extensibilidade |
| Tempo de chegada ao mercado | agilidade, testabilidade, implantabilidade (juntos) |
| Satisfação do usuário | desempenho, disponibilidade, tolerância a falhas, usabilidade, segurança |
| Vantagem competitiva | agilidade, testabilidade, implantabilidade, escalabilidade, disponibilidade |
| Restrição de tempo e orçamento | simplicidade, viabilidade (custo e prazo como restrição) |
| Risco regulatório | segurança, privacidade, auditabilidade, conformidade, retenção |
| Operação 24 horas ou pico sazonal | disponibilidade, elasticidade, observabilidade, operabilidade |
| Dependência de fornecedor | portabilidade, substituibilidade, interoperabilidade |
| Vida útil longa do produto | manutenibilidade, modificabilidade, atualizabilidade |

**Uma preocupação costuma exigir vários atributos.** "Chegar ao mercado rápido" não se traduz em "agilidade" apenas: depende de testabilidade e implantabilidade também.

**Qualidades de negócio entram na conta.** Além dos atributos técnicos, pesam custo e cronograma, tempo de chegada, vida útil projetada, uso de legado e adequação à organização (disponibilidade de mão de obra, alocação de especialistas, alinhamento entre estrutura de equipe e de software). São restrições e metas que o arquiteto precisa explicitar.

**Perfis típicos** (ponto de partida para hipóteses, nunca para decidir):

| Tipo de sistema | Atributos que costumam dominar |
|---|---|
| Transacional financeiro | segurança, confiabilidade, integridade, auditabilidade, disponibilidade |
| Plataforma de alto volume e picos | escalabilidade, elasticidade, desempenho, custo |
| Produto novo em mercado incerto | modificabilidade, implantabilidade, testabilidade, custo |
| Integração entre organizações | interoperabilidade, confiabilidade de entrega, segurança, observabilidade |
| Aplicativo de consumo | usabilidade, desempenho percebido, disponibilidade, privacidade |
| Dispositivo ou sistema crítico a pessoas | proteção (safety), confiabilidade, previsibilidade, certificabilidade |
| Sistema interno de longa vida | manutenibilidade, modificabilidade, operabilidade, custo de operação |

**Atributos devem ser escolhidos por componente quando o sistema é heterogêneo.** Em arquiteturas distribuídas, características não valem mais para o sistema inteiro: cada serviço ou módulo pode ter perfil próprio.

## Regras

1. **DEVE** produzir a lista de candidatos a partir de um modelo de qualidade usado como checklist ([Modelos de qualidade](./01-modelos-de-qualidade-e-classificacoes.md)). Porque: evita esquecer atributos que ninguém pediu.
2. **DEVE** traduzir cada preocupação de negócio em atributos, perguntando "que atributos juntos dão esse efeito". Porque: o negócio fala em resultado, não em atributo.
3. **DEVE** extrair atributos implícitos com conhecimento de domínio e requisitos legais. Porque: são os mais caros de descobrir tarde.
4. **DEVE** aplicar o filtro estrutural: manter como driver só o atributo que muda a estrutura. Porque: atributos sem efeito estrutural não dirigem a arquitetura e poluem a lista.
5. **DEVE** limitar a lista final a três a cinco drivers (teto informal sete), pedindo aos interessados que escolham os três mais importantes ou eliminem o menos importante. Porque: ordenar toda a lista é demorado e gera falsos empates; escolher poucos força a decisão.
6. **DEVE** registrar também o que ficou de fora e por quê, com o nível mínimo aceito para cada excluído. Porque: "fora da lista" não é "ignorado"; é "atendido a um nível mínimo sem dirigir a estrutura".
7. **DEVE** envolver quem paga, quem opera e quem usa na priorização. Porque: cada grupo vê atributos diferentes (negócio vê prazo e custo, operador vê operabilidade, usuário vê desempenho).
8. **DEVERIA** expressar cada driver como cenário antes de aceitá-lo ([Cenários](../03-cenarios-de-atributos-de-qualidade.md)). Porque: driver sem medida não permite decidir nem verificar.
9. **DEVERIA** usar a importância para o negócio e a dificuldade ou risco arquitetural como dois eixos de priorização (alta importância e alta dificuldade primeiro). Porque: o que é importante e difícil é o que mais condiciona a estrutura (método da árvore de utilidade da avaliação de arquitetura; não aberto: citado por conhecimento consolidado).
10. **DEVERIA** declarar o alcance (sistema inteiro ou componente) de cada driver. Porque: perfis diferentes por componente evitam pagar o custo do atributo onde ele não importa.
11. **DEVERIA** definir gatilhos de revisão (mudança de mercado, crescimento, incidente grave, nova obrigação legal). Porque: os drivers mudam com o contexto, e a arquitetura precisa acompanhar.
12. **EVITAR** declarar mais de cinco atributos como "críticos". Porque: se tudo é prioridade, nada é; surge arquitetura genérica e cara.
13. **EVITAR** escolher driver pela moda ou pelo estilo arquitetural desejado. Porque: a escolha de atributos precede a escolha de estilo; o contrário gera estrutura sem razão.
14. **EVITAR** priorizar só atributos de execução. Porque: sistemas morrem de custo de evolução e de operação tanto quanto de lentidão.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há mais de cinco candidatos "críticos" | Pedir aos interessados os três principais e rebaixar o resto a nível mínimo | Manter a lista |
| Interessados discordam na prioridade | Usar cenários concretos e custo da falha de cada atributo como desempate | Decisão do responsável de produto, registrada |
| Atributo tem efeito só em um fluxo | Declarar driver apenas para aquele componente | Driver global |
| Atributo não muda a estrutura | Tratar como decisão de projeto local | Manter como driver |
| Requisito legal obriga atributo | Tratar como restrição (obrigatória), não como prioridade negociável | Tratar como atributo negociável |
| Produto novo com mercado incerto | Priorizar modificabilidade, implantabilidade e custo; adiar escala | Priorizar escala e disponibilidade conforme medição |
| Sistema crítico a pessoas | Tratar proteção (safety) e confiabilidade como dominantes e como restrições | Seguir o procedimento comum |
| Contexto mudou (crescimento, incidente, nova lei) | Reabrir a lista de drivers e reavaliar os conflitos | Manter a lista até o próximo gatilho |

> Nota (posição minoritária): parte da prática prefere ordenar todos os atributos por pontuação numérica (matriz de decisão ponderada). A posição dominante recomenda a escolha dos três principais pelos interessados, porque pontuações dão falsa precisão e longas listas diluem o foco. A ordenação numérica é útil como apoio quando há muitos interessados em desacordo.

## Checklist

**Ao planejar**

- [ ] Os candidatos vieram de um modelo de qualidade (checklist) e de entrevistas.
- [ ] Cada preocupação de negócio foi traduzida em atributos.
- [ ] Atributos implícitos (segurança, privacidade, disponibilidade, operabilidade, implantabilidade, custo, legal) foram perguntados.
- [ ] O filtro estrutural foi aplicado (muda a estrutura?).
- [ ] Negócio, operação e usuários participaram da priorização.
- [ ] Os três a cinco drivers estão escolhidos e cada um tem alcance declarado.
- [ ] Os excluídos têm nível mínimo aceito e justificativa.
- [ ] Os conflitos entre drivers foram identificados ([mapa](./04-conflitos-e-reforcos-entre-atributos.md)).
- [ ] Cada driver tem cenário mensurável (próximo passo).

**Ao revisar**

- [ ] A lista cabe em uma página e explica por que cada driver existe.
- [ ] Nenhum driver foi escolhido para justificar um estilo arquitetural previamente decidido.
- [ ] Atributos de evolução e de operação estão avaliados, não só os de execução.
- [ ] Os gatilhos de revisão estão registrados.
- [ ] A lista corresponde ao que o sistema de fato exige hoje (não ao de dois anos atrás).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Lista de dez atributos todos "alta prioridade" | Pedir aos interessados os três principais e rebaixar o resto |
| Drivers que nunca influenciaram uma decisão | Remover: não muda estrutura |
| Escolha de microsserviços "por escalabilidade" sem carga que a justifique | Escolher atributos primeiro e estilo depois |
| Requisito de disponibilidade copiado de sistema parecido | Derivar do custo de indisponibilidade do próprio negócio |
| Lista feita só por técnicos | Incluir negócio, operação e usuários |
| Atributos "do negócio" sem tradução técnica ("ser inovador") | Perguntar que efeito concreto e traduzir em atributos |
| Lista de drivers nunca revisada | Definir gatilhos e datas de revisão |
| Atributos implícitos aparecem só como incidente | Fazer checklist de implícitos no levantamento |

## Exemplo agnóstico

Registro de seleção de atributos (pseudo-esquema, valores ilustrativos):

```
sistema: "plataforma de cobrança recorrente"
entrevistados: [negócio, operação, atendimento, segurança, jurídico]

candidatos (de checklist de modelo de qualidade): 22
após filtro estrutural: 9

traduções:
  "não perder receita":
     -> confiabilidade (nenhuma cobrança duplicada ou perdida),
        disponibilidade (janela de cobrança), auditabilidade
  "lançar planos novos toda semana":
     -> modificabilidade (regras de plano), testabilidade, implantabilidade
  "lei de proteção de dados":
     -> privacidade, retenção, responsabilização   (restrição, não negociável)

drivers escolhidos (escolha dos interessados, top 3 + 2):
  1. confiabilidade/integridade da cobrança   alcance: núcleo de cobrança
  2. modificabilidade de regras de plano      alcance: módulo de planos
  3. implantabilidade                          alcance: sistema
  4. auditabilidade                            alcance: núcleo de cobrança
  5. disponibilidade em janela de fechamento  alcance: núcleo de cobrança

restrições:
  - privacidade e retenção conforme lei

fora da lista (nível mínimo aceito):
  desempenho:      p95 <= 2 s em tela administrativa
  escalabilidade:  x3 em 12 meses sem refatoração, resolvida por capacidade
  usabilidade:     auditoria básica de acessibilidade

conflitos a decidir: confiabilidade x disponibilidade (ver trade-offs)
gatilhos de revisão: >2x de clientes; incidente de cobrança; nova lei
```

## Referências

**Livros**

- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, prévia da editora com sumário (capítulo 5: extrair características de preocupações de domínio e de requisitos; explícitas e implícitas) — https://api.pageplace.de/preview/DT0400.9781492043423_A49444423/preview-9781492043423_A49444423.pdf — embasa: estrutura do tema (preocupações de domínio, requisitos, explícitas, implícitas, trade-offs e "menos pior"). O conteúdo dos capítulos vem das notas de leitura abaixo; o texto do capítulo não foi aberto (citado por conhecimento consolidado, confirmado por duas fontes abertas).
- Len Bass, Paul Clements, Rick Kazman, *Software Architecture in Practice*, 4ª ed., sumário (capítulo 19, "Gathering ASRs"; capítulo 21, avaliação de arquitetura) — https://www.pearson.com/en-us/subject-catalog/p/software-architecture-in-practice/P200000000111/9780137468218 — embasa: existência de capítulo próprio para requisitos arquiteturalmente significativos e de método de avaliação por cenários; qualidades de negócio vêm do material de aula do SEI abaixo (a árvore de utilidade é citada por conhecimento consolidado, não aberta).
- Bass, Clements, Kazman, *Software Architecture in Practice*, capítulo 4 (material de aula oficial do SEI) — https://people.computing.clemson.edu/~johnmc/courses/cpsc881/Chap04.pdf — embasa: qualidades de negócio (custo e cronograma, tempo de chegada, vida útil, uso de legado, adequação à organização) e qualidades da arquitetura.

**Artigos/papers**

- Mario Barbacci, *Software Quality Attributes and Architecture Tradeoffs*, material do SEI (2003) — https://ewh.ieee.org/r2/southern_nj/BarbacciOct03.pdf — embasa: qualidade, custo e cronograma como tríade de características do produto; qualidade ruim afeta custo e prazo; atributos relativos a contexto e ameaça.

**Blogs**

- Wiki de arquitetura de software, "Architecture Characteristics" — https://synchronium.github.io/software-architecture-wiki/concepts/architecture-characteristics.html — embasa: três critérios de característica arquitetural, lista curta (teto informal), três principais pelos interessados, explícitas e implícitas, anti-padrão do excesso de ambição, tradução de preocupação em vários atributos.
- Notas de leitura sobre Richards e Ford, capítulos 4 e 5 — https://github.com/pkardas/notes/blob/master/books/fundamentals-of-architecture.md — embasa: tabela de preocupação de domínio para características, escolha dos três principais, "menos pior".

**Sites/guias de referência**

- Modelo de qualidade arc42 — https://quality.arc42.org/ — embasa: catálogo de requisitos de qualidade como exemplos e abordagens associadas a cada qualidade, para consultar ao montar cenários.
- ISO/IEC 25010, iso25000.com — https://iso25000.com/index.php/en/iso-25000-standards/iso-25010 — embasa: lista de características usada como checklist de candidatos.
- Perfis típicos por tipo de sistema: síntese própria, consolidada de experiência geral da área (não aberta como fonte única); servem de hipótese inicial.
