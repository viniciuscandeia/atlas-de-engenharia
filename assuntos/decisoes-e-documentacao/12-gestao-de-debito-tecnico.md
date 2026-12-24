---
assunto: decisoes-e-documentacao
topico: gestao-de-debito-tecnico
resumo: "Como tornar o débito técnico visível, medi-lo com indicadores honestos, priorizá-lo por juros pagos, financiá-lo, negociá-lo com o negócio, preveni-lo e decidir entre reescrever, evoluir ou deixar como está."
quando_ler: "ao montar ou revisar o inventário de débito, ao decidir o que pagar no próximo ciclo, ao negociar capacidade com produto ou ao avaliar uma proposta de reescrita"
relacionados: [decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/08-arquitetura-evolutiva, decisoes-e-documentacao/09-fitness-functions, decisoes-e-documentacao/10-conformidade-e-erosao-arquitetural, decisoes-e-documentacao/11-debito-tecnico-conceito-e-taxonomia, decisoes-e-documentacao/15-ciclo-de-vida-e-atualizacao-de-dependencias]
---
# Gestão de débito técnico

Este tópico trata da gestão do débito: tornar itens visíveis, medir, priorizar, financiar, comunicar e prevenir. A definição do conceito e a taxonomia (deliberado × acidental, prudente × imprudente, tipos) estão em [Débito técnico: conceito e taxonomia](./11-debito-tecnico-conceito-e-taxonomia.md). Mecânica de refatoração e trabalho com código legado: [design-de-codigo](../design-de-codigo/). Métricas e análise estática como técnica: [design-de-codigo](../design-de-codigo/). Métricas de fluxo de entrega e descomissionamento: [entrega-continua](../entrega-continua/). Priorização de escopo de produto e roadmap: [planejamento-e-requisitos](../planejamento-e-requisitos/).

## Conceitos

**Modelo mental mínimo.** Débito técnico é deficiência de qualidade interna que torna mais difícil modificar e estender o sistema. Dois números governam toda decisão:

- **Principal**: custo único de eliminar a deficiência (esforço de correção).
- **Juros**: custo extra pago a cada vez que alguém trabalha na área afetada (custo de permanência), mais o risco de incidente que a deficiência mantém aberto.

Se uma mudança custaria 4 dias em código limpo e custa 6 no código atual, os juros são 2 dias por mudança. Se limpar custa 5 dias e só uma mudança está prevista, o total (5 + 4 = 9) é pior que pagar os juros (6). Com duas, ainda não compensa (5 + 2 × 4 = 13 contra 2 × 6 = 12). A partir de três, a atual e mais duas, limpar antes compensa (5 + 3 × 4 = 17 contra 3 × 6 = 18). Consequência central: **débito só custa quando se mexe na área, ou quando a área falha**. Código feio e estável não gera juros.

**Por que gerir.** Sem gestão, o débito não aparece como funcionalidade, afeta atributos de qualidade e perde toda disputa por capacidade contra entregas visíveis. Com acúmulo, os juros crescem até consumir a capacidade da equipe (singularidade do débito: o desenvolvimento praticamente para). Evidência empírica: em um estudo com 39 bases de código proprietárias, código de baixa saúde teve cerca de 15 vezes mais defeitos, mais que o dobro do tempo de implementação de tarefas equivalentes e variação muito maior no prazo (máximo até 9 vezes). A perda de previsibilidade é o dano que o negócio mais sente.

**Gestão = ciclo de cinco verbos.** Prevenir, identificar, registrar/medir, priorizar, tratar (eliminar, reduzir, mitigar ou aceitar). Cada verbo tem dono e artefato.

**Vocabulário do registro.**

- **Item de débito**: unidade registrável, com localização, consequência, custo de permanência, custo de correção.
- **Inventário/registro**: coleção de itens, visível separadamente, preferencialmente como itens do backlog existente marcados como débito (não um sistema paralelo).
- **Contagiosidade**: se o juro do item diminui, permanece ou aumenta com o tempo (item que se espalha por cópia de padrão ruim é mais urgente).
- **Ponto quente (hotspot)**: arquivo ou módulo que combina alta frequência de mudança com alta complexidade; é onde os juros são efetivamente pagos.
- **Frutas ao alcance**: itens de alta prioridade e baixo esforço.
- **Quitar × aceitar**: pagar o principal, ou conviver pagando os juros de propósito, com data de reavaliação.

**Atenção ao escopo do termo.** Funcionalidade ainda não implementada não é débito. Defeito é defeito. Risco de segurança e requisito regulatório são risco. Rotular tudo como débito destrói a utilidade do inventário e a credibilidade perante o negócio. Um backlog saudável distingue quatro naturezas de item: funcionalidade, defeito, débito, risco.

## Regras

### Identificação e registro

1. **DEVE** identificar débito pela pergunta "quem sofre com isso e quem pagaria pela correção?". Se a resposta é "nós, a equipe", é candidato a débito; se é "o cliente", é defeito ou funcionalidade. Porque: separa débito de demanda de produto sem debate de definição.
2. **DEVE** registrar cada item com campos mínimos comparáveis (ver tabela abaixo). Porque: itens em texto livre não podem ser priorizados entre si.
3. **DEVE** escrever a consequência de não tratar em linguagem que o negócio entenda (prazo, custo, risco, atributo de qualidade afetado), usando "por quê?" encadeado até sair do jargão técnico. Porque: é o campo que decide se o item compete com funcionalidades.
4. **DEVE** registrar também a abordagem de remediação, com risco da correção e indicação de quebra de compatibilidade. Porque: item sem caminho de correção claro perde a disputa por capacidade e esconde risco.
5. **DEVE** registrar o item no momento em que é descoberto ou contraído, no mesmo sistema de trabalho da equipe. Porque: registro posterior perde contexto e nunca acontece.
6. **DEVERIA** começar com poucos campos obrigatórios e no máximo um ou dois opcionais. Porque: formulário pesado é abandonado e o inventário morre.
7. **DEVERIA** nomear um responsável pelo processo de gestão (papel, não cargo: coordena, lembra, mantém a visualização, representa o tema perante outras equipes). Porque: "todos cuidam" vira "ninguém cuida".
8. **EVITAR** usar preocupações transversais (testes, documentação, logging) como "componente afetado". Porque: o campo deve apontar a parte arquitetural, senão não permite agregar por área.
9. **EVITAR** classificar como débito itens que são trabalho de produto, defeitos ou riscos sem custo de permanência identificável. Porque: dilui o inventário.

**Campos mínimos de um item**

| Campo | Conteúdo | Observação |
|---|---|---|
| Título | verbo + objeto | termos como refatorar, atualizar, documentar, testar, converter indicam débito |
| Componente | parte arquitetural afetada | uma por item |
| Consequência de não pagar | linguagem de negócio | campo mais importante |
| Atributos de qualidade afetados | manutenibilidade, desempenho, segurança... | permite agregar e sobrepor prioridade |
| Esforço de correção | pessoa-dia ou pontos da equipe | estimado só por quem executa |
| Probabilidade de juros | frequência com que alguém paga (por dia a por ano) | ou mudanças/mês na área |
| Custo por ocorrência | tempo extra por vez (de minutos a dias) | estimativa grosseira basta |
| Contagiosidade | diminui, estável, aumenta | |
| Risco e quebra da correção | o que pode dar errado ao pagar | |
| Prioridade | escala já usada pela equipe | não inventar escala nova |
| Data de reavaliação | evento ou data | ver regra de aceitar |
| Origem | deliberado (com decisão registrada) ou acidental | liga ao registro de decisão |

### Medição

10. **DEVE** tratar toda medida como estimativa. Produtividade não é objetivamente mensurável; custo de permanência, custo da feature limpa e custo da limpeza são aproximações. Porque: precisão falsa leva a decisões erradas defendidas com planilhas.
11. **DEVE** calcular a carga de juros como (custo por ocorrência × ocorrências por mês) e o retorno do pagamento como esforço ÷ carga mensal, em meses. Porque: converte o inventário em ordem de pagamento comparável.
12. **DEVE** cruzar frequência de mudança (histórico de versionamento) com complexidade para localizar pontos quentes, usando um indicador simples de complexidade (tamanho ou profundidade de indentação costuma bastar). Porque: frequência de mudança aproxima a taxa de juros, e a maior parte da atividade se concentra em pequena fração do código.
13. **DEVERIA** acompanhar a tendência de complexidade dos pontos quentes ao longo do tempo, não só um retrato. Porque: tendência mostra se a área está degradando ou sendo recuperada.
14. **DEVERIA** acompanhar indicadores de atrito no fluxo de entrega ligados ao código: proporção de trabalho não planejado (correção de defeito, incidente), variação do prazo de tarefas similares, retrabalho em revisão. Porque: medem o efeito sobre o negócio, que é o que importa. Definições das métricas de fluxo: [entrega-continua](../entrega-continua/).
15. **DEVERIA** coletar a percepção dos desenvolvedores (dor por área) como complemento qualitativo. Porque: capta débito que métricas estáticas não veem (arquitetura, processo, conhecimento). Rodar sem validar com dados de mudança gera viés.
16. **EVITAR** indicadores de vaidade: contagem bruta de alertas de análise estática, número de itens no inventário, linhas "limpas", cobertura de testes isolada, soma de itens abertos exibida como se fosse carga de juros. Porque: não se ligam a custo pago e são manipuláveis; um gráfico que soma apenas itens abertos faz a carga parecer crescer quando itens são fechados.
17. **EVITAR** meta numérica única de indicador estático para a organização (zerar alertas, atingir percentual). Porque: a medida vira alvo e deixa de medir (lei de Goodhart); alertas em código estável não custam nada.
18. **EVITAR** converter o indicador estático em "horas de débito" e apresentar como orçamento. Porque: o número vem de regras genéricas, ignora se a área é tocada e superestima a dívida em código inerte.

### Priorização

19. **DEVE** priorizar por juros efetivamente pagos (carga mensal) e por retorno em meses, não por feiura, pureza técnica ou tamanho do alerta. Porque: item de juros zero não merece capacidade, mesmo que o código seja horrível.
20. **DEVE** dar prioridade a itens em áreas de mudança frequente (pontos quentes) e àqueles sobre os quais já se sabe que haverá mudança no próximo ciclo. Porque: é onde o principal pago se converte em economia.
21. **DEVE** deixar atributos de qualidade críticos (segurança, disponibilidade, conformidade) sobrepor a prioridade calculada. Porque: nesses casos o custo é risco, não esforço diário.
22. **DEVERIA** usar uma de três variantes, conforme maturidade: (a) julgamento conjunto da equipe sobre os dados registrados; (b) média de notas 1 a 5 por atributo; (c) retorno em meses mapeado a faixas de prioridade (por exemplo: menos de 1 mês muito alta, menos de 2 meses alta, menos de 1 ano média, menos de 3 anos baixa, 3 anos ou mais muito baixa; ajustar por organização). Porque: começar simples e só complicar se a disputa por capacidade exigir.
23. **DEVERIA** priorizar também o que reduz o custo dos próximos pagamentos: parar a contaminação (garantir que código novo use a abordagem boa) antes de limpar o legado. Porque: pagar sem estancar é encher balde furado.
24. **NÃO DEVE** colocar evento futuro dentro da nota de prioridade (por exemplo, "baixa porque o módulo será substituído"). Usar data de reavaliação. Porque: a prioridade deve refletir o estado atual e a premissa precisa de prazo de validade.

### Tratamento e alocação de capacidade

25. **DEVE** escolher explicitamente uma estratégia por item (ver tabela de decisões), não deixar o item "no backlog". Porque: backlog sem estratégia é cemitério.
26. **DEVE** reservar capacidade previsível para débito (cota, junto ao trabalho de produto, ou iniciativa dedicada) e negociá-la com o responsável pelo produto. Porque: sem reserva, a urgência de entrega consome tudo; a cota é definida por quem desenvolve e negociável com produto e gestão.
27. **DEVERIA** pagar de forma contínua e incremental, junto de cada mudança: antes de implementar (preparar a área para a mudança), durante (eliminar duplicação criada) e antes de concluir (ajustar a interação com o resto). Regra do acampamento: deixar a área melhor do que encontrada. Porque: custo marginal baixo, contexto fresco, sem negociação de prioridade.
28. **DEVERIA** limitar a refatoração oportunista a poucos minutos ou horas por mudança, com testes verdes, e anotar o resto no inventário em vez de seguir o "buraco do coelho". Porque: evita estourar a mudança de produto e deixar a área pior do que estava.
29. **DEVERIA** reservar iniciativas dedicadas apenas para trechos muito problemáticos que atrapalham há meses, ou para itens que exigem coordenação entre várias equipes (migrações). Em equipes que refatoram bem, isso é raro. Porque: iniciativas grandes competem por prazo, geram risco e tendem a ser abandonadas.
30. **DEVE** concluir migrações iniciadas ou revertê-las, parando antes de tudo o crescimento do débito (código novo só na abordagem nova, com verificação automática), automatizando a maior parte da mudança, começando pelos casos difíceis e terminando os 100% com a equipe líder. Porque: migração abandonada deixa dois sistemas e perda de confiança, e gera mais débito do que havia.
31. **EVITAR** "sprints de limpeza" esporádicas como único mecanismo. Porque: tendem a ser as primeiras canceladas sob pressão e desconectam o pagamento do contexto de mudança.
32. **EVITAR** reconhecer ou premiar o início de migrações sem premiar a conclusão. Porque: estimula começar sem terminar.

### Aceitar e conviver

33. **DEVE** aceitar conscientemente itens com baixo retorno, de baixo juro ou em código estável ou prestes a ser descomissionado, registrando o motivo e uma data ou evento de reavaliação (sem evento concreto, data a pelo menos seis meses de distância). Porque: aceitar sem registro é negligência; aceitar com registro é decisão.
34. **DEVERIA** tratar o inventário como lista viva com poda: itens sem juros observados por vários ciclos são fechados como "aceitos". Porque: inventário gigante e inútil desmoraliza.

### Comunicação com o negócio

35. **DEVE** apresentar débito em termos de risco, prazo e custo: "cada mudança nesta área leva X a mais e tem Y% de chance de falhar; o próximo trimestre prevê N mudanças aqui; corrigir custa Z e devolve em M meses". Porque: negócio decide trocando entrega por entrega, não por pureza técnica.
36. **DEVE** mostrar dados: pontos quentes, tendência de trabalho não planejado, variação de prazo, defeitos por área. Porque: dados de mudança reais vencem opinião.
37. **DEVERIA** oferecer opções com preço (aceitar, pagar parcialmente, pagar tudo) e consequência de cada uma, e deixar o negócio escolher. Porque: transforma pedido em decisão compartilhada.
38. **DEVERIA** exibir carga de juros apenas como série temporal calculada corretamente, e separar itens por componente e por atributo de qualidade, com frutas ao alcance destacadas. Porque: gráfico enganoso corrói a confiança.
39. **DEVERIA** usar a analogia financeira (principal e juros) apenas como ponte de comunicação. Porque: a metáfora não carrega regra de cálculo; os números vêm do registro.
40. **EVITAR** pedir "tempo para refatorar" sem ligar a uma consequência ou a uma mudança de produto prevista. Porque: o pedido sem consequência perde para qualquer funcionalidade.
41. **EVITAR** esconder o débito dentro de estimativas de funcionalidade como regra permanente. Porque: o negócio perde visibilidade e começa a achar que a entrega "naturalmente" custa mais; vale para pagamento gradual pontual, não para ocultar o principal.

### Prevenção

42. **DEVE** incluir na definição de pronto verificações automáticas que bloqueiem a contração acidental: testes, análise estática com limiar sobre código novo (e não sobre o legado inteiro), verificação de dependências e das regras arquiteturais. Ver [Fitness functions arquiteturais](./09-fitness-functions.md) e [Conformidade e erosão arquitetural](./10-conformidade-e-erosao-arquitetural.md). Porque: prevenção custa menos que correção e se aplica sem negociação.
43. **DEVE** registrar a decisão ao contrair débito deliberadamente: motivo, alternativas descartadas, riscos, qualidades afetadas, item de quitação criado, data de reavaliação. Ver [Registros de decisão de arquitetura (ADRs)](./03-registros-de-decisao-de-arquitetura.md). Porque: débito sem registro é acidental na prática e ninguém pode cobrá-lo depois.
44. **DEVERIA** acrescentar à descrição de cada mudança três perguntas: "falamos de débito?", "esta mudança cria débito?", "esta mudança quita débito?". Porque: transforma o tema em hábito de rotina.
45. **DEVERIA** quem causa paga: ao entregar uma mudança grande que gerou débito conhecido, criar o item de quitação e agendá-lo após a entrega. Porque: conecta responsabilidade a causa.
46. **DEVERIA** observar sinais de alerta de débito não intencional: escopo ainda incerto ao entrar no ciclo, estimativas feitas por quem não executa, "depois a gente arruma", critérios de aceitação ausentes. Porque: informação faltante produz soluções piores.
47. **EVITAR** contrair débito deliberado quando o prazo curto é a única justificativa e a área é de alta mudança. Porque: segundo a hipótese da resistência do design (ver [08](./08-arquitetura-evolutiva.md)), a vantagem do atalho se esgota em geral em semanas, e depois a equipe entrega mais devagar; é juízo de experiência, não medição.

### Reescrever × evoluir

48. **DEVE** tratar reescrita completa de sistema em produção como último recurso, justificada por escrito com custo, prazo, escopo de paridade funcional e critério de corte. Porque: o código antigo embute correções de casos reais que a reescrita descarta; o prazo costuma ser subestimado, e o sistema atual continua exigindo manutenção durante a reescrita.
49. **DEVERIA** preferir evolução incremental por substituição gradual: isolar uma fronteira, construir a parte nova ao lado, desviar tráfego por etapas, remover a antiga, com entregas de valor a cada etapa. Porque: permite parar a qualquer momento com o sistema funcionando. Ver [Arquitetura evolutiva](./08-arquitetura-evolutiva.md).
50. **DEVERIA** considerar reescrita (localizada) quando os critérios da tabela abaixo forem majoritariamente verdadeiros, e sempre escopada a um componente. Porque: componentes pequenos têm paridade verificável.
51. **EVITAR** reescrever por insatisfação estética ou porque o código "é difícil de ler". Porque: ler código alheio é mais difícil que escrever, e a impressão de bagunça muitas vezes é conhecimento acumulado.
52. **EVITAR** congelar funcionalidades do sistema antigo durante a reescrita sem acordo explícito do negócio. Porque: o mercado não espera e a paridade vira alvo móvel.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Juros zero ou desprezíveis (área estável, sem mudança prevista) | Aceitar e registrar, com data de reavaliação | Calcular retorno e priorizar |
| Retorno em poucos meses e esforço pequeno (fruta ao alcance) | Pagar já, sem negociação especial | Seguir a regra de prioridade |
| Há mudança de produto prevista na área | Pagar junto da mudança (baseado em evolução) e incluir no escopo | Cota ou item isolado |
| Área é ponto quente com juros altos e contínuos | Item prioritário, com prazo e dono, medindo tendência | Manter observação |
| Equipe sob forte pressão de entrega, sem espaço negociado | Cota fixa de capacidade acordada com produto | Pagamento oportunista junto das mudanças |
| Item exige mudança coordenada em várias equipes | Migração com responsável, fases (reduzir risco, habilitar, concluir) e acompanhamento por gestão | Item local resolvido pela equipe dona |
| Componente será substituído, comprado ou desligado em breve | Não pagar; registrar como aceito até o evento | Tratar como item normal |
| Atributo crítico afetado (segurança, disponibilidade, conformidade) | Sobrepor a prioridade calculada | Seguir cálculo |
| Débito foi gerado por mudança grande recente | Quem causa paga: item de quitação agendado após a entrega | Seguir o fluxo normal |
| Débito está sendo contraído deliberadamente agora | Registrar decisão e criar item de quitação com data | Se não há justificativa, não contrair |
| Negócio não aceita investimento sem prova | Medir um ponto quente (defeitos, prazo, não planejado) antes e depois de pagar | Apresentar com os dados que já existem |
| Pedido de reescrita total | Exigir justificativa por escrito e comparar com substituição gradual | Evoluir incrementalmente |

**Critérios para considerar reescrita localizada** (quanto mais "sim", mais justificada; poucos "sim" indicam evoluir):

| Critério | Reescrita favorecida se | Evolução favorecida se |
|---|---|---|
| Tamanho do componente | pequeno, fronteira clara | grande, entrelaçado |
| Cobertura de comportamento por testes | alta ou facilmente construída | baixa e comportamento implícito |
| Conhecimento do comportamento existente | bem documentado e dominado | acumulado só no código |
| Tecnologia/plataforma | sem suporte, sem como contratar ou atualizar | mantida e atualizável |
| Mudanças no componente | previstas e frequentes | raras |
| Possibilidade de convivência (fronteira para desviar tráfego) | existe | não existe sem grande trabalho |
| Defeito é de design essencial (modelo errado) | sim, não resolvível em passos | não, resolvível por refatoração |
| Capacidade de manter o antigo durante a transição | existe | não existe |

> Nota (posição minoritária): parte da literatura de design de código defende ações imediatas e agressivas de limpeza (zero tolerância a débito, refatoração contínua total). A posição dominante em gestão de débito, adotada aqui, é econômica: pague onde há juros e aceite o resto. Outra divergência: há quem trate a medição estática de "horas de débito" como orçamento confiável; a posição adotada trata-a como sinal auxiliar, validado contra dados de mudança e de atrito. Por fim, quem relata reescritas bem-sucedidas costuma ter componente pequeno, domínio bem compreendido e convivência prolongada com o sistema antigo; isso confirma, não contradiz, a regra.

## Checklist

**Ao planejar**

- [ ] Existe inventário único, no mesmo sistema de trabalho do backlog, com marcação de débito.
- [ ] Cada item tem componente, consequência em linguagem de negócio, esforço, juros e data de reavaliação.
- [ ] Os pontos quentes foram calculados com histórico de mudança e complexidade, e a tendência é acompanhada.
- [ ] A capacidade reservada para débito foi negociada e registrada (cota, junto da mudança ou iniciativa).
- [ ] A definição de pronto contém verificações automáticas contra novo débito.
- [ ] Há responsável pelo processo de gestão.
- [ ] Para cada item priorizado existe estratégia explícita (quitar, junto da mudança, cota, migração, aceitar, substituir).
- [ ] Para débito contraído de propósito existe decisão registrada e item de quitação.
- [ ] Para propostas de reescrita existe justificativa escrita com critério de corte e plano de convivência.

**Ao revisar**

- [ ] Os indicadores usados ligam-se a custo pago (tempo, defeitos, não planejado) e não só a contagem.
- [ ] Itens aceitos têm motivo e data; itens vencidos foram reavaliados.
- [ ] A série de carga de juros exibida considera ocorrências, não só itens abertos.
- [ ] Migrações em curso têm dono, estado e crescimento de débito estancado.
- [ ] O trabalho não planejado e a variação de prazo nos pontos quentes baixaram depois dos pagamentos.
- [ ] O inventário foi podado de itens sem juros.
- [ ] As prioridades foram sobrepostas corretamente por atributos críticos.
- [ ] O negócio viu a situação (risco, prazo, custo) e decidiu com opções.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Backlog de débito com centenas de itens antigos, sem dono, sem estratégia | Podar por juros, fechar como aceito com data, manter só os priorizados |
| Painel de "horas de débito" ou contagem de alertas como meta | Trocar por indicadores de atrito: não planejado, variação de prazo, defeitos em pontos quentes |
| Priorização por feiura ou tamanho do alerta | Priorizar por carga de juros e frequência de mudança |
| Sprint de limpeza que é cancelada toda vez que há pressão | Cota fixa negociada, ou pagamento junto da mudança |
| "Vamos refatorar tudo" sem ligação com mudanças futuras | Limitar a pontos quentes e a áreas com mudança prevista |
| Débito contraído sem registro ("depois a gente vê") | Exigir decisão registrada e item de quitação no ato |
| Migração iniciada e parada com dois sistemas convivendo indefinidamente | Parar a contaminação, definir dono e conclusão, ou reverter |
| Reescrita total com paridade funcional "depois" | Substituição gradual por fronteiras, valor entregue a cada etapa |
| Pedido de tempo sem consequência de negócio | Reescrever o pedido em risco, prazo, custo e retorno |
| Desenvolvedores estimam e o produto altera a estimativa | Estimativa fica com quem executa; produto negocia escopo |
| Gráfico de soma de itens abertos mostra "queda de carga" ao abrir e "alta" ao fechar | Série temporal de carga calculada por ocorrência |
| Tratar toda dor como débito (funcionalidade faltando, defeito) | Separar funcionalidade, defeito, débito e risco |
| Um herói limpa sozinho e fora do horário | Capacidade formal, dono do processo, visibilidade para a gestão |
| Refatoração em ramo de longa duração | Mudanças pequenas e integradas com frequência |
| Aceitar tudo como "prioridade baixa" para sempre | Data de reavaliação obrigatória, com evento ou prazo |

## Exemplo agnóstico

Item no inventário (esquema neutro) e cálculo de prioridade:

```
item:
  id: DT-0142
  titulo: "Substituir montagem manual de relatório por módulo único"
  componente: "relatorios"
  consequencia: "Cada novo tipo de relatório leva 3 dias a mais e já gerou 2 incidentes
                 de valores divergentes neste trimestre; risco de divergência em auditoria."
  atributos: [manutenibilidade, corretude]
  esforco_correcao_dias: 8
  custo_por_ocorrencia_dias: 3
  ocorrencias_por_mes: 1.5      # fonte: histórico de mudanças na área nos últimos 6 meses
  contagiosidade: aumenta        # novos relatórios copiam o padrão
  risco_da_correcao: "baixo; cobertura de testes de regressão já existe"
  origem: acidental
  data_reavaliacao: "2027-03-01"

calculo:
  carga_juros_mes_dias = 3 * 1.5          # 4,5 dias por mês
  retorno_meses        = 8 / 4,5          # aproximadamente 1,8 mês
  prioridade           = "alta"           # faixa < 2 meses
  estrategia           = "junto da mudança" # há 2 relatórios novos previstos no trimestre

decisao_de_alocacao:
  se area_tem_mudanca_prevista: pagar_junto_da_mudanca (incluir 8 dias no escopo)
  senao se retorno_meses < 2:   usar_cota_de_capacidade
  senao se retorno_meses >= 36: aceitar_e_reavaliar
  senao:                        priorizar_no_backlog_pela_faixa   # 2 a 36 meses
```

Apresentação ao negócio (mesmo item):

```
Hoje: cada relatório novo leva 3 dias a mais e já causou 2 divergências.
Previsto: 2 relatórios no trimestre, ou seja, 6 dias extras e novo risco de divergência.
Opção A: aceitar. Custo: 6 dias/trimestre e o risco acima.
Opção B: pagar junto do primeiro relatório (+8 dias). Retorno em cerca de 2 meses.
Opção C: pagar antes (8 dias, sem funcionalidade nova). Mesmo retorno, mas adia a entrega.
Recomendação: B. Medição: tempo por relatório novo e divergências, antes e depois.
```

Política de capacidade (esquema neutro):

```
capacidade_por_ciclo:
  produto: 70%
  debito_junto_da_mudanca: 10%   # preparar a área, eliminar duplicação criada
  debito_priorizado: 10%         # frutas ao alcance e pontos quentes
  defeitos_e_incidentes: 10%     # reduzir com o tempo e medir
revisao: trimestral, com tendência de trabalho não planejado e variação de prazo nos pontos quentes
```

## Referências

**Livros**

- Philippe Kruchten, Robert Nord, Ipek Ozkaya, *Managing Technical Debt: Reducing Friction in Software Development*, descrição geral e escopo (identificação, análise de custos, estratégias eliminar/reduzir/mitigar, práticas de prevenção) — https://www.sei.cmu.edu/library/managing-technical-debt-reducing-friction-in-software-development — embasa: ciclo de gestão, estratégias de tratamento, prevenção. (texto integral não aberto; regras de registro confirmadas pelas fontes abaixo)
- Murat Erder, Pierre Pureur, Eoin Woods, *Continuous Architecture in Practice*, capítulo sobre débito técnico (trecho público) — https://www.informit.com/articles/article.aspx?p=3128836&seqNum=4 — embasa: registro separado ou marcado no backlog, consequências em linguagem de negócio, abordagem de remediação, quatro tipos de item no backlog, reserva de parcela de cada release, singularidade do débito.
- Adam Tornhill, *Software Design X-Rays*, capítulo "Prioritize Technical Debt with Hotspots" — (não aberto: página da editora retornou 403; citado por conhecimento consolidado, capítulo sobre hotspots) — a regra de hotspot está confirmada por https://www.infoq.com/news/2017/04/tornhill-prioritise-tech-debt — embasa: frequência de mudança como proxy de juros, complexidade simples, acompanhar tendência.

**Artigos/papers**

- Tornhill, A.; Borg, M., *Code Red: The Business Impact of Code Quality* (ICTD 2022), resumo do estudo em https://www.infoq.com/articles/business-impact-code-quality — embasa: 15 vezes mais defeitos, mais que o dobro de tempo, 9 vezes o prazo máximo, imprevisibilidade como dano principal, trabalho não planejado como indicador, não eliminar todo débito. (o artigo original no repositório de preprints foi localizado por busca, mas a leitura do PDF não foi possível)
- Guia prático para estabelecer gestão de débito técnico (preprint), https://arxiv.org/html/2601.11430v2 — embasa: campos do registro, probabilidade e custo de juros, retorno em meses, três variantes de priorização, data de reavaliação, estratégias de alocação (ignorar, substituir, frutas ao alcance, cota, baseada em evolução, quem causa paga), prevenção por perguntas na descrição da mudança, gráfico de carga de juros correto, papel do coordenador.

**Blogs**

- Martin Fowler, "Technical Debt" — https://martinfowler.com/bliki/TechnicalDebt.html — embasa: principal, juros, pagar gradualmente, tolerância zero apenas em áreas de alta atividade, estimativas imprecisas, atalho só compensa por semanas (experiência do autor).
- Martin Fowler, "Opportunistic Refactoring" — https://martinfowler.com/bliki/OpportunisticRefactoring.html — embasa: refatorar antes, durante e ao concluir; testes verdes; evitar o buraco do coelho; iniciativas dedicadas apenas para casos extremos; evitar propriedade rígida e ramos longos.
- Joel Spolsky, "Things You Should Never Do, Part I" — https://www.joelonsoftware.com/2000/04/06/things-you-should-never-do-part-i/ — embasa: custo e risco da reescrita total, conhecimento embutido no código antigo, impressão de bagunça, alternativa de refatoração gradual.
- Will Larson, "Migrations: the sole scalable fix to tech debt" — https://lethain.com/migrations/ — embasa: migração como mecanismo para débito multiequipe, fases de reduzir risco, habilitar e concluir, estancar crescimento, risco de migração abandonada, incentivo à conclusão.

**Sites/guias de referência**

- Software Engineering Institute (Carnegie Mellon), biblioteca de débito técnico — https://www.sei.cmu.edu/library/managing-technical-debt-reducing-friction-in-software-development — embasa: escopo e objetivos da gestão de débito (página única aberta).
- Tornhill, "Prioritize technical debt" (cobertura de palestra) — https://www.infoq.com/news/2017/04/tornhill-prioritise-tech-debt — embasa: hotspots, concentração de mudanças em poucas áreas, repetição da análise ao longo do tempo, débito como questão também organizacional.
