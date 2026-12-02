---
assunto: produto-ux-e-processo
topico: definicao-de-pronto-e-politicas-explicitas
resumo: "Acordos que tornam verificável o estado do trabalho: definição de pronto (saída), preparado (entrada), políticas explícitas por etapa, e a diferença entre pronto, implantado e validado em uso."
quando_ler: "ao definir ou revisar o que significa um item estar concluído, ao desenhar etapas e regras de movimentação do fluxo, ou ao decidir quais verificações de qualidade automatizar"
relacionados: [produto-ux-e-processo/21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso, produto-ux-e-processo/22-metricas-de-fluxo-de-trabalho, produto-ux-e-processo/24-gestao-e-refinamento-de-backlog, produto-ux-e-processo/26-retrospectivas-e-melhoria-continua, planejamento-e-requisitos, entrega-continua, testes-e-qualidade, observabilidade-e-operacao]
---
# Definição de pronto e políticas explícitas

## Conceitos

**Definição de pronto (DoD, *definition of done*)**: lista curta, acordada pelo time, de condições que **todo** item precisa satisfazer para contar como concluído. É um padrão de qualidade comum, escrito do ponto de vista de quem constrói, e vale para qualquer item, em qualquer ciclo. Sem ela, "pronto" significa coisas diferentes para cada pessoa (código escrito, testado, integrado, implantado) e o progresso reportado deixa de ser confiável. Um item que não a satisfaz não conta como incremento, não é demonstrado como concluído e volta ao backlog.

**Critérios de aceite**: condições específicas de **um** item, escritas do ponto de vista do usuário, descrevendo o comportamento esperado daquela funcionalidade. Item pronto = critérios de aceite do item **e** definição de pronto. A definição de pronto é inegociável item a item; o escopo (critérios de aceite) pode ser negociado. A redação de critérios e de cenários de comportamento está em [Planejamento e requisitos](../planejamento-e-requisitos/).

**Definição de preparado (DoR, *definition of ready*)**: critério de **entrada**: o que um item deve ter para ser puxado para execução (tamanho viável, dependências externas resolvidas, entendimento mínimo). É útil como guia e perigosa como portão rígido (ver Decisões).

**Política explícita**: regra de como o trabalho se move pelo fluxo, escrita e visível para quem o executa. Exemplos: critério de entrada e de saída por etapa, regra de reposição (quando novos itens entram), regra de priorização, regra de puxar o próximo item, tratamento de item bloqueado, limite de trabalho em progresso, expectativa de nível de serviço (prazo-alvo derivado de tempos de ciclo históricos). Boas políticas são poucas, simples, bem definidas, visíveis, sempre aplicadas e fáceis de mudar por quem faz o trabalho. A definição de pronto é um caso particular de política: a de saída da última etapa.

**Acordos de trabalho do time**: políticas sobre colaboração (como se decide, como se pede ajuda, horários de disponibilidade para revisão, como se trata incidente). Mesma natureza das políticas de fluxo: escritos, visíveis, revisados.

**Três degraus de "pronto"** (o termo sozinho é ambíguo; nomeie o degrau):

1. **Pronto para integrar**: código integrado, testes automáticos passando, revisado.
2. **Implantado/liberado**: o item está em produção (ou ambiente equivalente), ao alcance dos usuários, possivelmente atrás de uma chave de funcionalidade desligada.
3. **Validado em uso**: dados reais de uso ou feedback confirmam que o item produziu o efeito esperado (ver [Fundamentos de experimentação](./14-fundamentos-de-experimentacao-e-testes-a-b.md) e [Feedback contínuo em produção](./09-feedback-continuo-de-usuarios-em-producao.md)).

A declaração "pronto" feita só pelos desenvolvedores é evidência fraca; o mesmo item implantado em produção ou ambiente equivalente é evidência forte. A prática de entrega contínua resume isso como "pronto significa liberado" e "software sempre em estado liberável".

**Modelo mental**: a definição de pronto transforma uma opinião ("acho que terminei") em um predicado verificável. Quanto mais itens da lista forem verificação automática, menos a conclusão depende de memória e de boa vontade. Políticas explícitas fazem o mesmo para o resto do fluxo: expõem regras que, implícitas, geram surpresa, retrabalho e discussões repetidas.

## Regras

1. **DEVE** existir uma definição de pronto única, escrita e visível, aplicável a todo item do produto. Porque: sem padrão comum, "pronto" varia por pessoa e o progresso medido é ficção.
2. **DEVE** tratar item que não cumpre a definição de pronto como não concluído: não entra em demonstração, não conta em métrica de capacidade, volta ao backlog. Porque: contar item parcial cria dívida invisível e infla a velocidade aparente.
3. **DEVE** manter a definição de pronto como lista de condições verificáveis (sim/não), cada uma com evidência observável. Porque: item vago ("código limpo") não pode ser auditado nem automatizado.
4. **DEVE** separar definição de pronto (padrão comum, qualidade) de critérios de aceite (escopo do item, perspectiva do usuário). Porque: misturar leva a repetir a mesma verificação em todo item ou a esquecer critérios funcionais.
5. **DEVE** quando houver vários times no mesmo produto, usar uma definição de pronto compartilhada; se a organização impõe uma base, ela é o piso e o time só pode acrescentar. Porque: incrementos de times diferentes só se integram se a qualidade mínima for a mesma.
6. **DEVE** escrever cada política de fluxo de forma que qualquer pessoa do time consiga aplicá-la sem perguntar a ninguém, e exibi-la no ponto de uso (coluna, etapa, painel). Porque: política conhecida por poucos não é política, é tradição oral.
7. **DEVE** definir ao menos um ponto de início e um de fim do fluxo, e as etapas entre eles, antes de medir tempos de ciclo. Porque: métricas de fluxo só têm significado relativo a pontos de início e fim declarados ([Métricas de fluxo](./22-metricas-de-fluxo-de-trabalho.md)).
8. **DEVERIA** definir o degrau de "pronto" que o time realmente controla e declará-lo: pelo menos "pronto para integrar", idealmente "implantado". Porque: parar em "revisado" empurra risco de integração e implantação para o fim.
9. **DEVERIA** incluir na definição de pronto a capacidade de reverter a mudança (desfazer a liberação, desligar a chave, plano de correção à frente) e a instrumentação mínima para observar o efeito. Porque: o medo de liberação irreversível trava a entrega e item sem observabilidade nunca chega a "validado".
10. **DEVERIA** endurecer a definição de pronto gradualmente: começar por um padrão que o time cumpre hoje com honestidade e acrescentar um item por vez, decidido em retrospectiva ([Retrospectivas](./26-retrospectivas-e-melhoria-continua.md)). Porque: uma lista aspiracional que ninguém cumpre é ignorada e destrói a confiança no próprio acordo.
11. **DEVERIA** transformar em verificação automática todo item da definição que seja mecânico (testes passando, análise estática sem violações novas, cobertura mínima em código novo, varredura de dependências, build reproduzível, migração aplicável). Porque: verificação automática é barata, consistente e não depende de lembrar; os portões do pipeline que as executam estão em [Entrega contínua](../entrega-continua/).
12. **DEVERIA** manter na definição de pronto só o que é verificável por item e de valor permanente; o que é por funcionalidade vai em critério de aceite, o que é por release vai na revisão de prontidão ([Observabilidade e operação](../observabilidade-e-operacao/)). Porque: lista longa vira cerimônia e perde poder de decisão.
13. **DEVERIA** tratar a definição de preparado como guia ("suficientemente avançado para começar") e não como portão. Porque: portão rígido de entrada recria a sequência análise → projeto → construção → teste e impede sobreposição de atividades.
14. **DEVERIA** versionar a definição de pronto e as políticas (data, motivo da mudança, quem decidiu). Porque: mudar a regra sem registro impede entender por que itens antigos foram aceitos sob outro padrão.
15. **EVITAR** alterar a definição de pronto no meio de um ciclo para fazer trabalho inacabado parecer concluído. Porque: é falsificar o termômetro; relaxar a regra esconde o problema que ela revelou.
16. **EVITAR** colocar na definição de pronto tarefas de projeto únicas, nomes de pessoas ou critérios subjetivos. Porque: não se repetem para todo item e não são auditáveis.
17. **EVITAR** políticas em excesso, ou não aplicadas. Porque: política sem aplicação ensina o time a ignorar as demais.
18. **EVITAR** definir "pronto" como "enviado para outra equipe testar" ou "aguardando homologação". Porque: transfere a conclusão para fora do controle do time e cria fila oculta.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Item cumpre a definição de pronto mas falha um critério de aceite | Não está pronto; corrija o item ou renegocie o escopo do critério com o responsável pelo produto | Item cumpre ambos: concluído |
| Item cumpre critérios de aceite mas falha um item da definição de pronto | Não está pronto; a definição de pronto não é negociável por item | Siga o fluxo normal |
| Time não possui definição de pronto | Crie com o que o time já cumpre hoje (integrado, testado, revisado) e evolua | Revise a existente em retrospectiva |
| Há padrão organizacional de qualidade (segurança, conformidade, acessibilidade) | Use-o como piso e acrescente itens do produto | Defina o piso você mesmo |
| Itens vão voltando do ambiente de homologação ou de produção com defeitos | Acrescente à definição de pronto a verificação que teria detectado o defeito (preferir automática) | Mantenha a definição e meça a taxa de retorno |
| Itens ficam parados esperando "estar preparados" | Troque o portão por guia: exigir apenas tamanho e dependências externas críticas | Mantenha a lista curta de entrada |
| Existem dependências externas lentas ou itens grandes demais que travam o ciclo | Mantenha uma regra de entrada mínima específica (limite de tamanho, dependência resolvida) | Não crie regra de entrada |
| O item exige análise parcial antes de começar | Use padrão "suficientemente avançado": começar a próxima atividade enquanto a anterior termina | Exigir completude antes de iniciar |
| O time só controla até a integração | Declare "pronto para integrar" e registre o que falta para "implantado"; planeje remover a restrição | Declare "implantado" |
| O item busca efeito mensurável (hipótese de produto) | Acrescente o degrau "validado em uso" com métrica, janela de observação e critério de sucesso definidos antes | Pare em "implantado" |
| Implantação é rotineira e segura (itens pequenos, reversíveis, chave de funcionalidade) | Defina "pronto = implantado em produção" | Defina "pronto = implantável e verificado em ambiente equivalente" |
| Item da definição pode ser verificado por máquina | Automatize e bloqueie a integração/implantação quando falhar | Mantenha a verificação manual com evidência registrada e reavalie a automação |
| Time tem várias etapas com tipos de trabalho muito distintos | Escreva uma definição de fluxo por tipo (ou faixa) com políticas próprias | Uma definição de fluxo basta |
| O time quer subir o padrão e a definição atual é cumprida de forma confortável | Adicione um item por ciclo, com data de vigência | Mantenha e observe |
| A nova exigência derrubaria a conclusão de quase todos os itens | Torne-a meta com prazo, automatize antes de torná-la obrigatória, ou aplique só a itens novos | Aplique imediatamente |

> Nota (posição minoritária): parte da prática ágil e de entrega contínua defende que "pronto" só se aplica quando o item está em produção para usuários ("pronto significa liberado"), tratando qualquer degrau anterior como estoque. A posição dominante nos guias de referência é mais permissiva: a definição de pronto descreve a qualidade mínima de um incremento potencialmente liberável, e a decisão de liberar pertence ao responsável pelo produto. Esta base adota o caminho do meio: nomear o degrau e perseguir "implantado" como meta onde o time tem controle sobre a implantação.

> Nota (posição minoritária): há quem recomende uma definição de preparado formal e rígida para estabilizar o planejamento. A posição dominante entre praticantes citados é tratá-la como guia, porque a rigidez recria etapas em cascata. Há também quem diga que a própria definição de pronto não deveria ser obsessivamente detalhada: deve conter só o mínimo para chegar a pronto.

## Checklist

**Ao planejar**

- [ ] A definição de pronto existe, está escrita, visível e cobre todo tipo de item do produto?
- [ ] Cada item da lista é verificável (sim/não) e tem evidência definida?
- [ ] Está declarado qual degrau de "pronto" o time controla (integrar, implantar, validar em uso)?
- [ ] Os itens mecânicos estão mapeados para verificação automática (testes, análise estática, cobertura de código novo, varredura de dependências, build reprodutível)?
- [ ] Padrões organizacionais (segurança, conformidade, acessibilidade) foram incorporados como piso?
- [ ] Há plano de reversão e instrumentação mínima para itens que alteram comportamento em produção?
- [ ] Para itens com hipótese de efeito: métrica, janela de observação e critério de sucesso estão definidos antes da construção?
- [ ] A definição de preparado, se existir, é curta, focada em tamanho e dependências externas, e tratada como guia?
- [ ] Cada etapa do fluxo tem política de entrada e de saída, regra de puxar, regra de bloqueio e limite de trabalho em progresso?
- [ ] Existe processo e dono para propor mudanças nas políticas (por exemplo na retrospectiva)?

**Ao revisar**

- [ ] Algum item foi dado como concluído sem cumprir a definição de pronto? (Se sim, reabrir.)
- [ ] A definição de pronto foi alterada durante o ciclo para acomodar trabalho inacabado?
- [ ] Defeitos encontrados depois de "pronto" apontam item faltante na lista?
- [ ] Algum item da lista é cumprido sempre sem esforço, ou nunca cumprido? (Remover ou tornar meta/automatizar.)
- [ ] Verificações manuais repetitivas podem virar portão automático?
- [ ] Itens parados esperando "preparados" indicam portão de entrada rígido demais?
- [ ] As políticas escritas coincidem com o que realmente acontece no quadro de trabalho?
- [ ] Há itens "prontos" mas não implantados há muito tempo (estoque)?
- [ ] A definição é a mesma entre os times do mesmo produto?
- [ ] Mudanças recentes estão registradas com data e motivo?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Pronto" significa coisas diferentes para desenvolvimento, teste e produto | Escrever uma definição única, acordada, visível; adotar nomes por degrau |
| Lista com dezenas de itens, ninguém consulta | Cortar para o essencial verificável por item; mover o resto para critério de aceite ou revisão de release |
| Itens subjetivos ("boa qualidade", "código limpo") | Reescrever como condição observável (análise estática sem violações novas, revisão feita) |
| Definição de pronto copia critérios funcionais de um item | Mover para critérios de aceite do item |
| Item "pronto, mas falta testar/homologar/documentar" | Esses passos fazem parte do pronto ou o item não está pronto; reabrir |
| Definição relaxada na véspera da demonstração | Congelar mudanças no meio do ciclo; propor ajuste na retrospectiva |
| Definição ambiciosa que nunca é cumprida | Reduzir ao que é cumprido de fato e endurecer por etapas |
| Portão de entrada exige especificação completa antes de qualquer trabalho | Trocar por "suficientemente avançado"; permitir sobreposição de atividades |
| Fila de itens "prontos" esperando janela de liberação | Tornar "implantado" parte do pronto ou tratar a fila como desperdício a eliminar |
| Pronto = código mergeado; ninguém observa o efeito | Acrescentar degrau "validado em uso" com métrica para itens com hipótese |
| Verificações manuais repetidas em todo item | Automatizar e bloquear a integração quando falhar |
| Políticas só na cabeça de quem está há mais tempo | Escrever no ponto de uso e testar com quem acabou de entrar |
| Políticas escritas mas violadas sem consequência | Aplicar sempre; se a política não serve, alterá-la formalmente |
| Várias definições conflitantes entre times do mesmo produto | Unificar sobre um piso comum |
| Correção urgente que pula a definição de pronto | Usar o mesmo caminho normal, tornado rápido por automação |
| Mudanças da definição sem registro | Versionar com data, motivo e responsável |

## Exemplo agnóstico

Definição de pronto em duas camadas, com verificação automática onde possível, e política de fluxo por etapa (pseudocódigo/estrutura neutra):

```yaml
definicao_de_pronto:
  versao: 4
  vigente_desde: 2026-09-01
  degrau_controlado: implantado          # integrar | implantado | validado_em_uso
  itens:
    - id: DP-01
      condicao: "testes automáticos do item passam"
      verificacao: automatica            # portão da integração
    - id: DP-02
      condicao: "análise estática sem violações novas"
      verificacao: automatica
    - id: DP-03
      condicao: "cobertura de código novo >= limiar do time"
      verificacao: automatica
    - id: DP-04
      condicao: "sem vulnerabilidade conhecida alta/crítica em dependências novas"
      verificacao: automatica
    - id: DP-05
      condicao: "mudança revisada por outra pessoa do time"
      verificacao: manual                # evidência = registro da revisão
    - id: DP-06
      condicao: "reversão testada (chave desligável ou rollback documentado)"
      verificacao: manual
    - id: DP-07
      condicao: "implantado em produção, atrás de chave se incompleto"
      verificacao: automatica
    - id: DP-08
      condicao: "métricas/alertas do item emitidos e visíveis"
      verificacao: manual
  em_adocao:                             # meta com prazo, ainda não obrigatória
    - id: DP-09
      condicao: "teste de desempenho do caminho crítico"
      obrigatoria_a_partir_de: 2026-12-01

item_concluido(item):
  return item.cumpre(criterios_de_aceite_do_item)
     and todos(item.cumpre(d) for d in definicao_de_pronto.itens)

fluxo:
  inicio: "item puxado para execução"
  fim: "item implantado"
  etapas:
    - nome: preparado
      entrada: "tamanho cabe em N dias, dependências externas críticas resolvidas"  # guia
    - nome: em_construcao
      limite_wip: 4
      saida: "DP-01..DP-03 verdes"
    - nome: em_revisao
      limite_wip: 3
      saida: "DP-05 registrado"
    - nome: pronto_para_implantar
      saida: "DP-04, DP-06 e DP-08 atendidos"
  politicas:
    reposicao: "novo item entra quando WIP da etapa cair abaixo do limite"
    priorizacao: "itens mais antigos e bloqueados primeiro"
    bloqueio: "item bloqueado por mais de 2 dias é sinalizado e discutido; conta no WIP"
    expectativa_de_servico: "85% dos itens implantados em até X dias (derivado do histórico)"
    mudanca_de_politica: "somente em retrospectiva; registrar versão e motivo"
```

## Referências

**Livros**

- Jez Humble e David Farley, *Continuous Delivery*, caps. sobre o pipeline de implantação e testes — https://www.thoughtworks.com/en-us/insights/books/continuous-delivery — embasa: "pronto" como software sempre em estado liberável, automação do pipeline, pré-teste antes de liberar, correção urgente pelo mesmo caminho. (Página de apresentação; o texto do livro não foi aberto.) A frase "done means released" é atribuída a Humble em reportagem secundária; tratar como atribuição não confirmada no texto original.
- David J. Anderson, *Kanban: Successful Evolutionary Change for Your Technology Business*, cap. sobre políticas explícitas — https://blog.planview.com/make-process-policies-explicit/ — embasa: política explícita como propriedade central do método, visível e revisada. (Resumo de terceiro; livro não aberto: citado por conhecimento consolidado, e a regra está confirmada pelo Scrum.org e pelo Kanban Guide abaixo.)

**Artigos/papers**

- Ken Schwaber e Jeff Sutherland, *The Scrum Guide* — https://scrumguides.org/scrum-guide.html — embasa: definição de pronto como compromisso do incremento; item que não cumpre volta ao backlog; padrão organizacional como piso; definição compartilhada entre times do mesmo produto.
- Mike Cohn, *The Dangers of a Definition of Ready* — https://www.mountaingoatsoftware.com/blog/the-dangers-of-a-definition-of-ready — embasa: portão de entrada rígido empurra para cascata; manter só regras que previnem problemas reais; "suficientemente avançado" em vez de "completo".
- Scrum.org, *Definition of Done vs Acceptance Criteria Explained* — https://www.scrum.org/resources/blog/definition-done-vs-acceptance-criteria-explained — embasa: DoD comum a todos os itens (perspectiva de quem constrói) versus critérios de aceite do item (perspectiva do usuário); item deve cumprir ambos.
- Scrum.org, *Undone work / Definition of Done and undo* — https://www.scrum.org/node/14580 — embasa: evolução da definição de pronto do código para a liberação e a análise de dados de uso; reversibilidade como parte do pronto.

**Blogs**

- Mountain Goat Software, *Definition of Done* — https://www.mountaingoatsoftware.com/agile/scrum/artifacts/definition-of-done — embasa: exemplos de itens, quem define, começar com o que o time cumpre e endurecer, não alterar no meio do ciclo, usar retrospectiva.
- Scrum.org, *What should you include in your definition of workflow in Kanban?* — https://www.scrum.org/resources/blog/definition-workflow-kanban — embasa: exemplos de políticas explícitas (reposição, priorização, bloqueio, entrada/saída por coluna, limite de WIP, expectativa de nível de serviço), múltiplas definições de fluxo, mudanças de política na retrospectiva.
- Martin Fowler, *Continuous Delivery* — https://martinfowler.com/bliki/ContinuousDelivery.html — embasa: "pronto" declarado pelos desenvolvedores é menos crível do que o item implantado em produção ou ambiente equivalente.
- Planview, *Make Process Policies Explicit* — https://blog.planview.com/make-process-policies-explicit/ — embasa: políticas visíveis no quadro, incluindo definição de pronto por raia, revisadas com o aprendizado.

**Sites/guias de referência**

- Agile Alliance, *Glossary: Definition of Done* — https://www.agilealliance.org/glossary/definition-of-done/ — embasa: lista acordada e visível, "pronto" além de programar (dados de teste, teste, implantável, documentação), critérios próprios do item além da lista geral, aviso contra obsessão com a lista.
- kanbanguides.org (*The Kanban Guide*) — https://kanbanguides.org/ — embasa: existência do guia como referência mínima oficial (apenas a página inicial foi aberta). O conteúdo sobre definição de fluxo e políticas explícitas foi obtido por resumo de busca (não aberto no texto completo); a regra de pontos de início/fim e políticas por estado está confirmada pelo artigo do Scrum.org sobre definição de fluxo acima.
