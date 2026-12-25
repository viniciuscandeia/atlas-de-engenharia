---
assunto: sociotecnico
topico: papeis-de-lideranca-tecnica
resumo: "Quem decide o quê em engenharia: liderança técnica de time, engenheiro sênior sem gestão de pessoas, arquiteto como papel versus atividade, delegação de autoridade e antipadrões."
quando_ler: "ao definir papéis técnicos de um time ou organização, distribuir autoridade de decisão, decidir se haverá arquiteto dedicado ou ao diagnosticar gargalo de decisão e falta de dono técnico"
relacionados: [sociotecnico/01-fundamentos-de-sistemas-sociotecnicos, sociotecnico/05-topologias-de-times, sociotecnico/06-ownership-de-codigo-e-servicos, sociotecnico/07-coordenacao-e-dependencias-entre-times, sociotecnico/11-cultura-de-engenharia-e-seguranca-psicologica, sociotecnico/17-distribuicao-de-conhecimento-em-times, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos, decisoes-e-documentacao, observabilidade-e-operacao]
---
# Papéis de liderança técnica e autoridade de decisão

## Conceitos

**Autoridade de decisão** é o direito reconhecido de tomar uma decisão e responder por ela. É distinta de influência (capacidade de mudar a decisão de outros sem direito formal de decidir) e de gestão (responsabilidade por pessoas: carreira, desempenho, contratação). Em um sistema sociotécnico, a arquitetura resultante reflete onde a autoridade de decisão está: decisão centralizada produz arquitetura uniforme e lenta; decisão distribuída produz arquitetura heterogênea e rápida. O trabalho de projeto organizacional é escolher conscientemente essa distribuição.

**Dois eixos independentes.** Direção técnica (o que construir, como, com que qualidade) e gestão de pessoas (quem faz, como cresce, como é avaliado) são trilhas diferentes. Uma organização saudável oferece caminho de carreira de alto nível nas duas, sem obrigar o bom engenheiro a virar gestor para ganhar escopo.

**Papéis (são conjuntos de responsabilidades, não degraus de carreira):**

| Papel | Escopo | Autoridade | Foco |
|---|---|---|---|
| Liderança técnica de time (tech lead) | Um time ou pequeno grupo de times | Delegada pelo gestor e pelo time; decide o que decidir sozinha, o que delegar a especialistas e o que levar ao time | Abordagem técnica, quebra do trabalho, desbloqueio, relações entre times, parceria com produto |
| Engenheiro de escopo amplo sem gestão de pessoas (staff-plus) | Vários times ou um domínio | Influência; autoridade emprestada de um dirigente quando necessário | Direção técnica, patrocínio de pessoas, exploração de problemas ambíguos, contexto de engenharia em decisões de alto risco |
| Arquiteto (papel) | Domínio técnico central e longevo (por exemplo, contratos de API, armazenamento, infraestrutura) | Influência por julgamento; consultivo | Direção e qualidade de um domínio, coerência entre decisões |
| Arquitetura (atividade) | Qualquer decisão com custo alto de reversão | De quem vai conviver com a consequência | Tomar decisões estruturais com aconselhamento amplo |
| Solucionador | Problema crítico identificado pela liderança | Prioridade já definida | Aprofundar até conter o problema e seguir adiante |
| Braço direito | Problemas de um dirigente sênior | Autoridade emprestada | Estender o alcance do dirigente |

**Arquétipos de engenheiro de escopo amplo.** Quatro formas recorrentes: líder técnico (mais comum, muitas vezes o primeiro papel nesse nível), arquiteto, solucionador e braço direito. O arquétipo adequado depende de a organização ter conceito forte de time (trabalho atribuído a times, com metas) ou fraco (trabalho conduzido por indivíduos e relações pessoais). Ser senior não é apenas título: é a interseção entre papel, comportamentos, impacto e reconhecimento da organização, e qualquer engenheiro pode agir segundo um arquétipo.

**Arquiteto como papel versus atividade.** Atividade: todo time toma decisões de arquitetura o tempo todo. Papel: pessoa(s) encarregada(s) de manter a coerência dessas decisões. A posição dominante moderna é que o papel não toma decisões pelos times: é consultor e facilitador de conversas, mantém princípios e uma visão de longo prazo, e ajuda quem assume nova responsabilidade. Decisões são melhor tomadas por quem vai conviver com as consequências.

**Escada de delegação por controle, competência e clareza.** Dar controle (autoridade) só funciona na velocidade em que competência técnica e clareza de propósito são construídas. Sem competência, o controle vira caos; sem clareza, vira divergência. Princípio guia: levar a autoridade até onde está a informação, em vez de levar a informação até quem tem a autoridade.

**Autoridade emprestada e influência sem autoridade formal.** Quem não tem autoridade formal influencia por relações, por julgamento demonstrado, por patrocínio de alguém com autoridade e por artefatos escritos (princípios, visão, registros de decisão). Quando o conceito de time é fraco, a influência interpessoal é a principal alavanca.

**Ciclo de feedback do papel transversal.** Papéis fora do time perdem contato com custo real de implementação e operação. A correção é compartilhar responsabilidade pelo resultado (revisão de código, participação em plantão, exploração prática), não aumentar a hierarquia.

## Regras

1. **DEVE** definir, por tipo de decisão, quem decide, quem é consultado e quem é informado, antes de criar qualquer papel transversal. Porque: papel sem direito de decisão explícito vira cargo decorativo ou gargalo informal.
2. **DEVE** atribuir um dono técnico nomeado a cada time, serviço e domínio relevante; é papel dentro do time dono, e o serviço continua sendo do time (ver [Ownership de código, serviços e dados](./06-ownership-de-codigo-e-servicos.md)). Porque: ausência de dono técnico faz decisões ficarem sem responsável e a dívida crescer sem ninguém para priorizá-la.
3. **DEVE** separar formalmente direção técnica e gestão de pessoas em carreira, avaliação e expectativas, mesmo quando a mesma pessoa acumula os dois papéis num time pequeno. Porque: misturar os dois sem declarar produz conflito de interesses e sobrecarga.
4. **DEVE** deixar a decisão com quem vai conviver com a consequência, dentro de princípios e restrições acordados. Porque: aproxima autoridade da informação e encurta o ciclo de feedback.
5. **DEVE** exigir que quem decide consulte os afetados e os especialistas relevantes antes de decidir, registre o conselho recebido e então decida sem obrigação de seguir o conselho (processo de conselho; formalização em [Decisões e documentação](../decisoes-e-documentacao/)). Porque: preserva velocidade e ainda captura conhecimento disperso.
6. **DEVE** fazer a liderança técnica de time decidir explicitamente quais decisões toma sozinha, quais delega a especialistas e quais leva ao time inteiro, e comunicar o resultado. Porque: sem essa triagem a liderança vira ditador técnico ou ponto único de espera.
7. **DEVE** manter o papel de arquitetura (quando existir) ancorado em entrega: participação em código, revisão, operação ou plantão. Porque: sem feedback das próprias decisões, elas persistem mesmo quando prejudiciais.
8. **DEVE** tratar a liderança técnica como conjunto de responsabilidades que se pode exercer em rodízio, e escolher o ocupante pelo interesse em desenvolver pessoas e coordenar, não apenas por ser o mais experiente. Porque: maior senioridade técnica não garante habilidade de coordenação e comunicação.
9. **DEVERIA** aumentar a delegação de controle de forma graduada, na velocidade em que competência e clareza são construídas: metas em vez de métodos, princípios como critério de decisão, declaração de intenção ("pretendo fazer X porque Y") em vez de pedido de permissão. Porque: transforma seguidores em decisores sem criar caos.
10. **DEVERIA** dar ao engenheiro de escopo amplo um patrocinador de nível executivo e um mandato escrito (escopo, problemas prioritários, direitos de decisão). Porque: influência sem autoridade formal tem teto; alinhamento com a cadeia de gestão evita trabalho sem apoio.
11. **DEVERIA** medir o engenheiro de escopo amplo pelo progresso, direção e alinhamento dos times que ele afeta, e valorizar patrocínio de pessoas mais que mentoria isolada. Porque: o valor está na multiplicação, não na produção individual.
12. **DEVERIA** ter, no máximo, um papel dedicado de arquitetura por domínio crítico e por escala justificada (organização grande ou emaranhada); em organizações menores, distribuir a atividade entre líderes de time. Porque: papel dedicado tem custo de coordenação e risco de afastamento do código.
13. **DEVERIA** tornar as decisões e o conselho recebido visíveis a todos (registros leves versionados junto ao código, fórum aberto recorrente). Porque: a trilha pública ensina como decidir e reduz arquitetura-sombra.
14. **EVITAR** que arquitetos ou líderes decidam por times em decisões locais. Porque: remove a responsabilidade de quem implementa e cria gargalo.
15. **EVITAR** "arquitetura-sombra", em que papéis transversais direcionam resultados nos bastidores fora do processo. Porque: mina a confiança e o processo de decisão declarado.
16. **EVITAR** tratar decisão tomada fora do processo como infração a punir. Porque: é oportunidade de aprendizado e sinal de que o processo está pesado demais ou desconhecido.
17. **EVITAR** que a liderança técnica de time acumule heroísmo e trabalho individual crítico no caminho. Porque: bloqueia o time quando a pessoa está ocupada; o obstáculo deve ser comunicado primeiro.
18. **EVITAR** que o engenheiro de escopo amplo escolha só trabalho confortável ou visível (petiscar tarefas fáceis, "exibir-se"). Porque: dilui o impacto; semanas puras de código frequentes podem indicar fuga do trabalho importante.
19. **DEVE** ampliar deliberadamente a participação de vozes quietas e de contribuidores sem hierarquia nas conversas de decisão. Porque: o conselho útil frequentemente vem de quem sofre a consequência e não tem cargo.
20. **DEVERIA** decidir cedo o que é irreversível e adiar o restante, preferindo opções que mantenham a capacidade de mudar de rumo. Porque: arquitetura é comprar opções; o valor sobe em ambientes voláteis.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Decisão é local a um time e reversível a baixo custo | Time decide, registra brevemente | Escale para a etapa abaixo |
| Decisão afeta outros times ou tem custo alto de reversão | Quem decide consulta afetados e especialistas, registra o conselho, decide | Se há conflito com princípios, exigir justificativa forte |
| Decisão exige expertise de domínio que o time não tem | Delegar a especialista ou arquiteto do domínio com mandato explícito | Time decide e pede revisão |
| Decisão tem consequência de negócio ou financiamento | Levar a dirigente e usar patrocínio do engenheiro de escopo amplo | Tratar dentro da engenharia |
| Organização pequena (poucos times) | Arquitetura como atividade distribuída entre líderes de time | Se há subdomínio núcleo complexo, considerar arquiteto de domínio |
| Organização grande, domínio longevo e transversal (contrato de API, armazenamento, infraestrutura) | Papel dedicado de arquiteto de domínio, consultivo e com presença em código | Distribuir a atividade e manter princípios compartilhados |
| Trabalho conduzido por times com metas claras (conceito forte de time) | Arquétipo líder técnico ou arquiteto de domínio | Em conceito fraco, solucionador e relações pessoais pesam mais |
| Problema crítico sem caminho claro, prioridade já definida pela liderança | Solucionador com tempo limitado, plano de transferência a quem mantém | Líder técnico absorve no time |
| Líder sênior precisa multiplicar sua capacidade (centenas de engenheiros) | Braço direito, com alinhamento estrito a valores do líder | Não criar o papel; usar líder técnico |
| Pessoa quer crescer sem gerir pessoas | Trilha de engenheiro de escopo amplo, com mandato e patrocinador | Se quer gerir, trilha de gestão |
| Autoridade não pode ser delegada ainda (falta competência ou clareza) | Construir competência (certificação, metas em vez de métodos) e clareza (princípios) antes de ceder controle | Delegar controle gradualmente por tipo de decisão |
| Time único e pessoa única acumula gestão e liderança técnica | Declarar os dois papéis e as expectativas | Separar quando o time crescer |

> Nota (posição minoritária): parte das fontes defende que o arquiteto continue decidindo as questões estruturais de alto risco e que a autoridade central seja necessária para consistência (arquiteto como decisor). A posição dominante e adotada aqui é a de que o arquiteto é conselheiro e facilitador, e que a coerência vem de princípios e de transparência, não de aprovação central. Outra divergência: parte das fontes considera que liderança técnica é um cargo na carreira; a posição dominante é tratá-la como conjunto de responsabilidades, que quase todo engenheiro deveria exercer em algum momento. Há ainda divergência sobre se o arquiteto escreve código (varia por organização): adote ao menos participação regular em revisão, operação ou plantão.

## Checklist

**Ao planejar**

- [ ] Mapear tipos de decisão e atribuir, para cada um, quem decide, quem é consultado e quem é informado.
- [ ] Nomear dono técnico para cada time, serviço e domínio relevante.
- [ ] Escolher entre papel dedicado de arquitetura e atividade distribuída, com justificativa (escala, complexidade do domínio, organização).
- [ ] Definir mandato escrito do engenheiro de escopo amplo: escopo, patrocinador, problemas prioritários, direitos de decisão.
- [ ] Separar caminhos de carreira de direção técnica e de gestão de pessoas.
- [ ] Definir princípios técnicos e critérios de decisão que permitam delegar sem perder coerência.
- [ ] Definir o mecanismo de consulta (fórum aberto recorrente, registros leves de decisão) e onde ficam os registros.
- [ ] Planejar a ampliação gradual de controle junto com o aumento de competência e clareza.
- [ ] Definir como o papel transversal mantém contato com o código e a operação.

**Ao revisar**

- [ ] Há decisões à espera de uma única pessoa ou comitê por mais que o prazo aceitável?
- [ ] Algum domínio ou serviço está sem dono técnico nomeado?
- [ ] O arquiteto ou líder transversal decidiu algo que o time dono deveria decidir?
- [ ] O papel transversal ainda contribui com código, revisão ou plantão no último trimestre?
- [ ] Decisões recentes têm registro com contexto, opções, consequências e conselho recebido?
- [ ] O engenheiro de escopo amplo tem tempo gasto em trabalho de alto impacto, e não só em tarefas fáceis ou visíveis?
- [ ] A liderança técnica de time comunica quais decisões tomou, delegou ou levou ao time?
- [ ] Pessoas novas em responsabilidade estão recebendo apoio?
- [ ] Há decisões "fora do radar" tratadas como aprendizado, não como infração?
- [ ] Dependência de uma pessoa única para decisões críticas (fator ônibus; ver [Distribuição de conhecimento](./17-distribuicao-de-conhecimento-em-times.md))?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Arquiteto na torre de marfim: define regras sem construir software, decisões não são revisitadas e são defendidas como "já decididas" | Exigir presença em código, revisão e plantão; encurtar o ciclo de feedback; tornar decisões revisáveis com prazo de reavaliação |
| Decisão centralizada como gargalo: fila de aprovação em pessoa ou comitê; times aguardam semanas | Delegar a quem sofre a consequência; adotar processo de conselho em vez de aprovação; dividir decisões grandes em menores |
| Ausência de dono técnico: ninguém prioriza dívida ou responde por incidentes de um domínio | Nomear dono por time, serviço e domínio |
| Líder técnico ditador: todas as decisões passam por uma pessoa; time sem iniciativa | Triar decisões (sozinho, delegar, levar ao time); declarações de intenção; metas em vez de métodos |
| Líder técnico herói: assume o caminho crítico, faz horas extras, bloqueia o time quando fica indisponível | Delegar, comunicar obstáculos primeiro, não pegar trabalho individual que não consegue concluir |
| Líder técnico só no trabalho interessante (ou só no tedioso) | Equilibrar; assumir gestão de projeto mesmo quando for tediosa |
| Arquitetura-sombra: arquitetos direcionam resultados fora do processo | Submeter-se ao mesmo processo e convidar o time a apontar lapsos |
| Papel transversal sem mandato: pede e não decide, ou decide sem ser reconhecido | Mandato escrito, patrocinador, direitos de decisão explícitos |
| Promover o melhor engenheiro a gestor para dar escopo | Trilha técnica de alto nível independente da gestão |
| Escolher o líder técnico só por ser o mais experiente | Considerar interesse em desenvolver pessoas e coordenação |
| Engenheiro de escopo amplo "petisca" tarefas fáceis ou faz trabalho visível de baixo impacto | Medir tempo em trabalho de alto impacto; priorizar riscos existenciais e trabalho importante sem atenção |
| Líder novo impõe mudança de estratégia baseada no passado, sem entender o status quo | Entender os problemas reais antes de mudar |
| Solucionador some após resolver e deixa a equipe mantenedora sem contexto | Plano de transferência e toque suave com quem mantém |
| Decisão fora do processo punida | Tratar como aprendizado e revisar o processo |
| Delegação de controle sem competência ou clareza | Construir competência e princípios antes; delegar por etapas |
| Fórum de arquitetura virou comitê de aprovação | Manter dono da decisão; fórum só aconselha |

## Exemplo agnóstico

Matriz de direitos de decisão (pseudodados neutros):

```
tipo_decisao: escolha de biblioteca interna ao serviço
  decide: lider_tecnico_do_time_dono
  consultados: [time_dono, especialista_do_dominio_se_ha]
  informados: [times_vizinhos]
  reversivel: sim
  registro: nota curta no repositório

tipo_decisao: mudança no contrato público usado por outros times
  decide: dono_do_servico
  consultados: [consumidores_afetados, arquiteto_do_dominio, operacao]
  informados: [todos_os_times]
  reversivel: custoso
  registro: registro de decisão completo (contexto, opções, consequências, conselho recebido com nome e data)

tipo_decisao: estratégia técnica de longo prazo do domínio de armazenamento
  decide: lider_tecnico_do_time_dono_do_armazenamento
  consultados: [arquiteto_do_dominio, times_afetados, lideres_tecnicos, finanças_se_custo_relevante]
  informados: [patrocinador_executivo, engenharia_inteira]
  registro: documento de estratégia + princípios

processo de conselho(decisao):
  dono = qualquer_pessoa_que_assume_a_decisao
  afetados = checklist_de_consulta(decisao)   # quem sofre, quem sabe
  conselho = []
  para p em afetados + especialistas + [alguem_que_provavelmente_discorda]:
      conselho.adicionar(consultar(p))
  registrar(decisao, conselho)    # com nome e data
  decidir(dono)                   # não há obrigação de seguir o conselho
  publicar(registro)
  agendar_revisita(prazo)
```

Fórum aberto recorrente (semanal, uma hora): pauta fixa com novas explorações, decisões propostas em rascunho, revisitas com prazo, métricas e custo, outros assuntos. Delegados dos times e conselheiros indicados no checklist participam. O fórum apenas aconselha; o dono mantém a decisão.

Intenção em vez de permissão:

```
antes:  "Posso fazer a migração do módulo X?"
depois: "Pretendo migrar X na próxima semana porque reduz tempo de build; risco: Y, mitigação: Z."
        (rationale incluído; lider so interrompe se houver risco que o decisor não viu)
```

## Referências

**Livros**

- Will Larson, *Staff Engineer: Leadership Beyond the Management Track*, guias "Staff archetypes", "What do Staff engineers actually do?", "Work on what matters" e página do livro — https://staffeng.com/book — embasa: arquétipos, expectativas, patrocínio, impacto, divergência sobre carreira técnica (livro aberto parcialmente: guias do autor publicados online).
- Tanya Reilly, *The Staff Engineer's Path* — https://www.google.com/books/feeds/volumes?q=isbn:9781098118730 — embasa: escopo do livro (entender o papel, tempo, pensamento estratégico, estabelecer o padrão); texto não aberto: citado por conhecimento consolidado, capítulos sobre o papel e escopo, confirmado por outras fontes abertas.
- Camille Fournier, *The Manager's Path*, capítulo sobre liderança técnica — https://rahuljha.github.io/2021/07/30/the-tech-lead-role-notes-from-The-Manager's-Path.html — embasa: tech lead como conjunto de responsabilidades; decidir o que decidir, delegar ou levar ao time; cuidados (heroísmo, trabalho individual); resumo detalhado do capítulo (não aberto: citado por conhecimento consolidado, capítulo 8).
- L. David Marquet, *Turn the Ship Around!*, resumo por capítulo — https://dev.to/danlebrero/book-notes-turn-the-ship-around-4l0c — embasa: controle, competência e clareza; intenção em vez de permissão; autoridade até onde está a informação (resenha técnica).
- Gregor Hohpe, *The Software Architect Elevator* — https://martinfowler.com/articles/architect-elevator.html — embasa: elevador do arquiteto, torre de marfim, decisões por quem convive com a consequência, opções (artigo do autor; livro não aberto: citado por conhecimento consolidado).

**Artigos/papers**

- Gregor Hohpe, "The Architect Elevator — Visiting the upper floors" — https://martinfowler.com/articles/architect-elevator.html — embasa: antipadrão da torre de marfim, equipe vertical, feedback de código e operação, adiar irreversíveis.
- Will Larson, "Staff archetypes" — https://staffeng.com/guides/staff-archetypes/ — embasa: quatro arquétipos, autoridade emprestada.

**Blogs**

- Andrew Harmel-Law, "Scaling the Practice of Architecture, Conversationally" — https://martinfowler.com/articles/scaling-architecture-conversationally.html — embasa: processo de conselho, fórum aberto de arquitetura, registros de decisão, papel do arquiteto como conselheiro e facilitador, arquitetura-sombra.
- Will Larson, "Staff engineer archetypes" — https://lethain.com/staff-engineer-archetypes/ — embasa: conceito forte versus fraco de time, influência do arquiteto sem mandato, líder técnico como arquétipo de entrada.

**Sites/guias de referência**

- StaffEng, "What do Staff engineers actually do?" — https://staffeng.com/guides/what-do-staff-engineers-actually-do/ — embasa: responsabilidades, tempo, patrocínio, expectativas de impacto.
- StaffEng, "Work on what matters" — https://staffeng.com/guides/work-on-what-matters/ — embasa: petiscar, exibir-se, perseguir fantasmas, priorização de risco.
- Intent-Based Leadership, site do autor — https://intentbasedleadership.com/ — embasa: modelo líder-líder e declaração de intenção (apenas visão geral).
