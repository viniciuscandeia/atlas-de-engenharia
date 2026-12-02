---
assunto: sociotecnico
topico: fundamentos-de-sistemas-sociotecnicos
resumo: "Software é um sistema sociotécnico: pessoas, estrutura, processos e tecnologia devem ser projetados em conjunto, e decisões de arquitetura são também decisões organizacionais."
quando_ler: "antes de propor ou revisar qualquer arquitetura, divisão de times ou reorganização; ao diagnosticar um problema técnico recorrente que resiste a correções técnicas"
relacionados: [sociotecnico/02-lei-de-conway, sociotecnico/03-alinhamento-entre-times-e-arquitetura, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/05-topologias-de-times, sociotecnico/06-ownership-de-codigo-e-servicos, sociotecnico/07-coordenacao-e-dependencias-entre-times, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos]
---
# Fundamentos de sistemas sociotécnicos

## Conceitos

**Sistema sociotécnico.** Sistema de trabalho em que um subsistema social (pessoas, grupos, papéis, incentivos, cultura, canais de comunicação) e um subsistema técnico (código, infraestrutura, ferramentas, processos automatizados) produzem resultado juntos. O desempenho é propriedade emergente da relação entre os dois, não de cada um isolado. Um sistema de software em produção, mais o time que o constrói e o opera, é um sistema sociotécnico, mesmo quando o desenho só descreve o lado técnico.

**Origem.** O conceito nasce nos estudos do Tavistock Institute sobre mineração de carvão no pós-guerra (Trist, Bamforth, depois Emery). Observou-se que a mecanização de um método de extração destruiu os pequenos grupos autogeridos do método anterior. Esses grupos sustentavam segurança e produtividade, e a mudança puramente técnica reduziu o desempenho global. Dessa observação saiu o princípio central.

**Otimização conjunta (*joint optimization*).** Projetar os subsistemas social e técnico em conjunto, sem subordinar um ao outro. Otimizar só o lado técnico (ou só o social) ignora a interdependência e degrada o todo. O objetivo é desempenho técnico e qualidade do trabalho das pessoas simultaneamente.

**Princípios derivados da tradição sociotécnica.**

- *Autonomia responsável*: o grupo, não o indivíduo, é a unidade de análise e de responsabilidade.
- *Tarefa completa*: um time pequeno responde por um ciclo completo de trabalho, o que dá sentido de fechamento e reduz transferências.
- *Especificação mínima crítica*: definir com precisão o que deve ser feito, deixar o como ao time.
- *Adaptabilidade*: a estrutura interna da organização pesa mais na capacidade de lidar com incerteza do que a incerteza externa em si.

**Arquitetura como produto de comunicação e incentivos.** A estrutura de um sistema tende a refletir a estrutura de comunicação da organização que o produz: integrar código de quem se fala com facilidade é barato, integrar com quem se fala pouco exige interface formal, e a distância (andar, cidade, fuso) reduz a comunicação. Incentivos completam o mecanismo: o que é medido, premiado e cobrado decide quais atalhos e quais cuidados o time toma. Detalhe do mecanismo em [Lei de Conway](./02-lei-de-conway.md); uso deliberado em [alinhamento entre times e arquitetura](./03-alinhamento-entre-times-e-arquitetura.md).

**Software como teoria compartilhada.** O principal produto da programação é a teoria que os programadores constroem: o mapeamento entre o mundo real e o código, incluindo por que certas soluções foram escolhidas e outras descartadas. Essa teoria só se transmite parcialmente por documento e se adquire praticando junto a quem a possui. Sem portadores da teoria, o programa passa a ser código "morto", caro de modificar. Consequência sociotécnica: o conhecimento é um ativo que mora nas pessoas, então rotatividade, terceirização sem transferência e divisão de times afetam a arquitetura. Ver [distribuição de conhecimento](./17-distribuicao-de-conhecimento-em-times.md).

**Vocabulário do assunto.**

| Termo | Definição operacional |
|---|---|
| Time | Grupo pequeno e estável com objetivo comum e responsabilidade compartilhada, que trabalha como unidade. Não é lista de pessoas em um organograma. |
| Fronteira | Linha de responsabilidade entre times e entre componentes; onde a comunicação passa a ser por contrato em vez de conversa. |
| Ownership | Responsabilidade nomeada, contínua e única por código, serviço ou dado: quem decide, quem corrige, quem é acionado. Ver [ownership](./06-ownership-de-codigo-e-servicos.md). |
| Carga cognitiva | Esforço mental total que o time suporta para entender, mudar e operar o que possui. Tem limite; excedê-lo causa atraso, queda de qualidade e desmotivação. Ver [carga cognitiva](./04-carga-cognitiva-de-times.md). |
| Fluxo | Velocidade com que o trabalho vai da ideia ao valor entregue sem esperar em gargalos organizacionais. Dependências entre times são a principal causa de espera. |
| Acoplamento entre times | Grau em que um time precisa de outro para projetar, testar, implantar e liberar. Medido por aprovações externas, implantações coordenadas e horas de alinhamento. |
| Transferência (*handoff*) | Passagem de trabalho entre times; cada uma adiciona espera e perda de contexto. |

**Mapa dos demais tópicos.**

- Mecanismo e uso: [Lei de Conway](./02-lei-de-conway.md) → [alinhamento](./03-alinhamento-entre-times-e-arquitetura.md).
- Restrições de projeto sobre times: [carga cognitiva](./04-carga-cognitiva-de-times.md), [ownership](./06-ownership-de-codigo-e-servicos.md), [coordenação e dependências](./07-coordenacao-e-dependencias-entre-times.md).
- Formas de organizar: [topologias de times](./05-topologias-de-times.md), [plataforma interna](./08-plataforma-interna-como-produto.md), [evolução da estrutura](./09-evolucao-da-estrutura-de-times.md).
- Pessoas e cultura: [liderança técnica](./10-papeis-de-lideranca-tecnica.md), [cultura e segurança psicológica](./11-cultura-de-engenharia-e-seguranca-psicologica.md), [trabalho distribuído](./12-trabalho-distribuido-e-comunicacao-assincrona.md).
- Experiência do desenvolvedor: [fundamentos e medição](./13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md), [feedback rápido](./14-ciclos-de-feedback-rapido.md), [ambiente local](./15-ambiente-de-desenvolvimento-local.md), [onboarding](./16-onboarding-de-desenvolvedores.md), [conhecimento e fator ônibus](./17-distribuicao-de-conhecimento-em-times.md).
- Responsabilidade social do software: [ética](./18-etica-e-responsabilidade-profissional.md), [impacto e danos](./19-avaliacao-de-impacto-e-danos.md), [viés](./20-vies-e-discriminacao-em-sistemas-de-software.md), [design manipulativo](./21-padroes-enganosos-e-design-manipulativo.md).
- Síntese: [antipadrões e critérios de escolha](./22-antipadroes-e-criterios-de-escolha-sociotecnicos.md).
- Fora deste assunto: processo ágil, fluxo e cadência em [produto-ux-e-processo](../produto-ux-e-processo/); governança de decisões de arquitetura em [decisoes-e-documentacao](../decisoes-e-documentacao/); estilos de arquitetura em [arquitetura-e-estilos](../arquitetura-e-estilos/).

## Regras

1. **DEVE** tratar toda decisão de arquitetura que altera fronteiras, dependências ou ownership como decisão organizacional, e registrar o impacto sobre times, comunicação e responsabilidade junto ao impacto técnico. Porque: a estrutura do sistema e a da organização se moldam mutuamente; mudar uma sem a outra gera atrito.
2. **DEVE** projetar o desenho técnico e o desenho de trabalho (times, papéis, processos, canais) em conjunto, na mesma proposta. Porque: otimizar só um lado ignora a interdependência e degrada o resultado global.
3. **DEVE** atribuir cada componente, serviço e conjunto de dados a um único time dono, nomeado, que decide, corrige e atende incidentes. Porque: ownership difuso produz decisões lentas, defeitos sem dono e conhecimento perdido.
4. **DEVE** avaliar, antes de propor um desenho, se o time dono consegue manter a carga cognitiva do que vai possuir. Porque: time acima do limite vira gargalo, com atraso, queda de qualidade e perda de motivação.
5. **DEVERIA** desenhar fronteiras técnicas para que cada time projete, teste, implante e libere sem coordenar com outros times. Porque: a independência de entrega está associada a melhor desempenho de entrega, menos falhas em cascata e mais satisfação no trabalho.
6. **DEVERIA** dar ao time a tarefa completa (do desenho à operação) e especificar o que, deixando o como ao time. Porque: reduz transferências e preserva autonomia responsável.
7. **DEVERIA** tratar conhecimento do sistema como ativo a distribuir: pareamento, rotação planejada, exposição de novos membros a quem detém a teoria. Porque: documento não substitui a teoria do programa, e a rotatividade aleatória gera teorias concorrentes.
8. **DEVERIA** examinar incentivos (métricas, metas, premiações, o que gera escalonamento) antes de culpar pessoas ou tecnologia por um comportamento recorrente. Porque: o comportamento observado é resposta previsível ao sistema de incentivos.
9. **DEVERIA** preferir ajustes pequenos e frequentes de estrutura a reorganizações grandes, e manter times estáveis. Porque: reorganização grande destrói a teoria acumulada e os canais de comunicação; ver [evolução da estrutura](./09-evolucao-da-estrutura-de-times.md).
10. **EVITAR** corrigir com ferramenta ou processo novo um problema cuja causa é fronteira, ownership ou comunicação. Porque: o sintoma volta, e a ferramenta soma carga cognitiva.
11. **EVITAR** dividir times por camada técnica ou por fase do ciclo de vida quando o objetivo é entregar funcionalidade de ponta a ponta. Porque: cria muitas dependências e transferências em cada mudança.
12. **EVITAR** terceirizar ou transferir desenvolvimento sem transferir a teoria (contato continuado, treinamento da equipe que fica com o sistema). Porque: o código chega sem quem o entenda e passa a ser caro de modificar.
13. **EVITAR** acrescentar responsabilidades a um time sem retirar outras. Porque: cada ferramenta, domínio ou responsabilidade nova consome capacidade finita.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Uma mudança de arquitetura move fronteira, dono ou dependência entre times | Faça a revisão sociotécnica: quem passa a decidir, quem é acionado, quem precisa conversar com quem | Revisão técnica comum basta |
| O problema técnico persiste após correções técnicas repetidas | Investigue causa organizacional (ownership, incentivos, comunicação, carga) antes de nova correção técnica | Siga o diagnóstico técnico |
| O sistema é pequeno e uma dezena ou duas de pessoas se comunicam bem | Aceite uma estrutura simples (um time, um módulo coeso); o efeito de estrutura é menor nessa escala | Projete fronteiras explícitas e contratos entre times |
| A arquitetura-alvo difere da estrutura de comunicação atual | Altere os padrões de comunicação e os times para induzir a arquitetura, em passos pequenos com feedback; ver [alinhamento](./03-alinhamento-entre-times-e-arquitetura.md) | Aceite que a arquitetura seguirá a estrutura atual e ajuste a meta |
| Um time excede sua carga cognitiva | Reduza escopo, mova responsabilidade ou ofereça serviço interno que absorva complexidade; ver [carga cognitiva](./04-carga-cognitiva-de-times.md) | Mantenha o escopo e monitore |
| Times dependem uns dos outros em quase toda mudança | Corrija os pontos de transferência (mude fronteira ou interface) em vez de tornar cada time mais eficiente | Mantenha a coordenação leve existente |
| Um conhecimento crítico mora em uma ou duas pessoas | Distribua por pareamento e rotação; ver [fator ônibus](./17-distribuicao-de-conhecimento-em-times.md) | Registre o risco e acompanhe |
| Tecnologia nova muda o trabalho das pessoas (automação, mecanização de processo) | Reprojete papéis, grupos e responsabilidades junto com a tecnologia | Só implante a ferramenta |

> Nota (posição minoritária): a tradição sociotécnica clássica foi criticada por conceitos pouco definidos (otimização conjunta, sistema de trabalho) e por métodos complicados e raramente aplicados na prática de sistemas de informação; há propostas de versões simplificadas. A posição adotada aqui é o princípio de projetar em conjunto, usado como critério de revisão, não como método formal.

> Nota (posição minoritária): o efeito de estrutura sobre arquitetura é tratado por alguns como quase inevitável e por outros como tendência a ser contrabalançada. Adotada a posição dominante: aceitar o efeito e usá-lo de forma deliberada.

## Checklist

**Ao planejar**

- [ ] A proposta descreve o desenho técnico e o desenho de trabalho (times, papéis, canais) lado a lado.
- [ ] Cada componente, serviço e dado novo tem um único time dono nomeado.
- [ ] A carga cognitiva do time dono foi estimada; algo foi retirado se algo foi adicionado.
- [ ] Os pontos de transferência entre times foram listados e há plano para reduzi-los.
- [ ] Os incentivos que afetam o comportamento esperado (métricas, metas, escalonamento) foram examinados.
- [ ] Há plano de transferência de conhecimento (pareamento, onboarding, rotação) para quem herda o sistema.
- [ ] Quando há mudança de estrutura, ela é incremental, com ponto de verificação de feedback.

**Ao revisar**

- [ ] Existe sinal de que o problema tem causa organizacional (ver Antipadrões) antes de aceitar correção técnica?
- [ ] Alguma mudança comum exige coordenar com outro time? Medir: percentual de implantações coordenadas, aprovações externas, horas semanais de alinhamento.
- [ ] A fronteira técnica coincide com a fronteira de ownership e de comunicação?
- [ ] Alguém além de uma ou duas pessoas consegue explicar por que o sistema é como é?
- [ ] O novo processo ou ferramenta acrescenta carga sem retirar outra?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mesmo defeito ou lentidão reaparece após várias correções técnicas | Procurar causa em ownership, incentivos ou comunicação; tratar o ponto organizacional |
| Toda mudança pequena exige reuniões entre vários times ou aprovação externa | Redesenhar fronteira ou interface para independência de entrega; ver [coordenação](./07-coordenacao-e-dependencias-entre-times.md) |
| Times por camada técnica (interface, regras, dados) e cada funcionalidade atravessa todos | Reorganizar por fluxo de valor ou capacidade de negócio; ver [topologias](./05-topologias-de-times.md) |
| Componente "de todos": ninguém corrige, todos reclamam | Atribuir dono único com autoridade e responsabilidade operacional |
| Time competente com entregas lentas, erros e queda de motivação após novas responsabilidades | Reduzir escopo ou absorver complexidade em serviço interno; medir carga |
| Pós-saída de uma pessoa ou fornecedor, ninguém ousa mexer no código | Transferir teoria por pareamento e acesso a quem a possui; não confiar só em documento |
| Reorganizações grandes e frequentes, equipes dissolvidas e remontadas | Manter times estáveis; ajustar em passos pequenos |
| Métrica individual de volume de código ou de tickets e qualidade em queda | Alinhar métrica ao resultado do time e ao fluxo; ver [cultura e incentivos](./11-cultura-de-engenharia-e-seguranca-psicologica.md) |
| Arquitetura de serviços independentes, mas todos implantados em conjunto por coordenação | Corrigir testabilidade isolada, contratos e implantação independente; o desenho de serviços sozinho não gera independência |
| Mudança técnica grande (nova plataforma, automação) sem rever papéis e grupos | Reprojetar o trabalho junto com a tecnologia; avaliar efeito sobre coesão e segurança |

## Exemplo agnóstico

Revisão sociotécnica de uma proposta de dividir um sistema em dois serviços (pseudocódigo de uma ficha de decisão):

```text
proposta: separar "faturamento" do "pedido"

lado_tecnico:
  fronteira: contrato A (operações X, Y); dados de faturamento deixam o esquema do pedido
  implantação: independente (sim/não)
  teste isolado: com dublês de contrato (sim/não)

lado_social:
  dono_pedido: time T1
  dono_faturamento: time T2          # nomeado, único
  quem_decide_mudança_no_contrato: T2 propõe, T1 consome via versão compatível
  quem_é_acionado_em_incidente_de_faturamento: T2
  canal_de_comunicação: contrato versionado + pedido de mudança; colaboração temporária só na migração
  carga_estimada_T2: domínio fiscal + serviço + operação  -> cabe? (sim/não, o que sai de T2?)
  transferência_de_conhecimento: pareamento T1->T2 por N semanas

incentivos:
  T2 é cobrado por: disponibilidade e conformidade do faturamento
  T1 é cobrado por: conversão de pedido
  conflito: ninguém é cobrado por latência da integração -> definir meta compartilhada

indicadores_de_acoplamento_a_monitorar:
  % implantações coordenadas entre T1 e T2
  horas semanais de alinhamento
  mudanças upstream que exigem alteração não planejada

decisão: aprovar se carga_T2 cabe e se existe meta para a integração; senão rever escopo
```

## Referências

**Livros**

- Matthew Skelton e Manuel Pais, *Team Topologies*, caps. 1 a 3 (Conway, carga cognitiva, times primeiro) — https://martinfowler.com/bliki/TeamTopologies.html (resenha técnica de Fowler; texto do livro não aberto: citado por conhecimento consolidado, confirmado pelas fontes abertas de teamtopologies.com e Fowler) — embasa: tipos de time, modos de interação, carga cognitiva como centro do modelo, plataforma que reduz carga dos times clientes.
- Frederick Brooks, *The Mythical Man-Month*, caps. 2 e 7 (não aberto: citado por conhecimento consolidado) — embasa: custo de comunicação cresce com o número de pessoas e molda a estrutura do produto; a regra sobre comunicação é confirmada por https://martinfowler.com/bliki/ConwaysLaw.html.
- Tom DeMarco e Timothy Lister, *Peopleware*, cap. 1 (não aberto: citado por conhecimento consolidado) — embasa: problemas de desenvolvimento são em grande parte sociais, não técnicos; usado só como apoio e não como regra isolada.
- Nicole Forsgren, Jez Humble e Gene Kim, *Accelerate* (não aberto: citado por conhecimento consolidado) — embasa: relação entre arquitetura, estrutura organizacional, cultura e desempenho de entrega; confirmado pela página de capacidades de https://dora.dev/capabilities/loosely-coupled-teams/.

**Artigos/papers**

- E. L. Trist e K. W. Bamforth, "Some Social and Psychological Consequences of the Longwall Method of Coal-Getting", *Human Relations* 4, 1951 — https://explore.psychsafety.com/n/trist-bamforth-1951.md (resumo interpretativo; o texto completo não foi aberto) — embasa: grupos pequenos autogeridos como base de segurança e produtividade, mudança técnica que os desfaz, princípio de otimização conjunta.
- Peter Naur, "Programming as Theory Building", 1985 — https://nrinaudo.github.io/articles/programming_as_theory_building.html (leitura de um terceiro; o PDF original em https://pages.cs.wisc.edu/~remzi/Naur.pdf foi aberto mas é imagem sem texto extraível) — embasa: programa como teoria dos programadores, morte do programa, rotatividade e terceirização.

**Blogs**

- Martin Fowler, "Conway's Law" — https://martinfowler.com/bliki/ConwaysLaw.html — embasa: arquitetura reflete a estrutura de comunicação, efeito da distância, times por camada, três respostas à lei, decomposição conjunta de sistema e organização.
- Martin Fowler, "Team Topologies" — https://martinfowler.com/bliki/TeamTopologies.html — embasa: Team Topologies como metamodelo, carga cognitiva e plataforma.

**Sites/guias de referência**

- Team Topologies, conceitos-chave — https://teamtopologies.com/key-concepts — embasa: quatro tipos de time, três modos de interação, carga cognitiva, fluxo, fronteiras flexíveis e times estáveis.
- DORA, capacidade "Loosely coupled teams" — https://dora.dev/capabilities/loosely-coupled-teams/ — embasa: definição e medidas de acoplamento entre times (aprovações externas, implantações coordenadas, horas de alinhamento).
- DORA, lista de capacidades — https://dora.dev/capabilities/ — embasa: associação entre cultura generativa, autonomia de times, arquitetura e desempenho.
- Wikipedia, "Sociotechnical system" — https://en.wikipedia.org/wiki/Sociotechnical_system — embasa: origem no Tavistock Institute, princípios (otimização conjunta, autonomia responsável, tarefa completa, especificação mínima crítica) e críticas.
