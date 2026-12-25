---
assunto: identidade-e-acesso
topico: acesso-privilegiado-e-governanca-de-acessos
resumo: "Como controlar os acessos de maior poder (contas administrativas separadas, concessão temporária com justificativa e aprovação, acesso de emergência) e manter o menor privilégio ao longo do tempo (revisões, detecção de permissão não usada, evidências)."
quando_ler: "ao desenhar o acesso de administradores e operadores a produção ou a dados de clientes, ao definir acesso de emergência, ao planejar revisões periódicas de acesso ou ao decidir quais eventos de identidade registrar"
relacionados: [identidade-e-acesso/06-autenticacao-multifator, identidade-e-acesso/08-autenticacao-adaptativa-e-reautenticacao, identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis, identidade-e-acesso/21-organizacoes-grupos-e-administracao-delegada, identidade-e-acesso/22-identidade-de-cargas-de-trabalho, identidade-e-acesso/25-ciclo-de-vida-de-contas, identidade-e-acesso/26-provisionamento-e-desprovisionamento, identidade-e-acesso/28-antipadroes-e-criterios-de-escolha-em-identidade-e-acesso]
---
# Acesso privilegiado e governança de acessos

## Conceitos

**Acesso privilegiado** é qualquer acesso cujo mau uso causa dano desproporcional: alterar a própria autorização de outros, ler dados sensíveis em massa, apagar ou alterar dados e configuração de produção, acessar segredos e chaves criptográficas, operar a infraestrutura de identidade. O critério é o impacto da ação, não o cargo de quem a executa. Operadores de suporte que leem dados de clientes e integrações com permissão administrativa também são privilegiados.

**Privilégio permanente (standing privilege)** é o poder que a identidade possui o tempo todo, usado ou não. Ele cria autoridade ambiente: qualquer credencial roubada, erro de digitação ou ação maliciosa de um insider já nasce com o poder completo. O modelo oposto é **zero privilégio permanente** (zero standing privileges): a identidade tem acesso de leitura ou nenhum acesso por padrão e obtém o poder necessário, restrito à tarefa, por tempo limitado e com rastro.

**Vocabulário**

- **Acesso sob demanda (just-in-time, JIT):** concessão disparada por um pedido, com escopo, prazo e justificativa, que expira sozinha.
- **Acesso temporário agendado:** variante em que a concessão segue um calendário (ex.: escala de plantão, pertencimento a grupo com expiração).
- **Autorização por múltiplas partes (MPA):** uma segunda pessoa aprova a ação ou a concessão específica.
- **Acesso de emergência (break-glass):** caminho que contorna a autorização normal para o caso em que o controle normal falhou ou está indisponível. É uma porta dos fundos deliberada, por isso é restrita, monitorada e testada.
- **Governança de acessos:** conjunto de processos que mantém o menor privilégio no tempo: pedido, aprovação, concessão, revisão (recertificação), remoção e evidência.
- **Acúmulo de privilégio (privilege creep):** a pessoa muda de função, projeto ou equipe, ganha permissões novas e mantém as antigas. Acesso quase nunca diminui sozinho.
- **Recertificação:** um revisor confirma, entitlement a entitlement, que o acesso continua necessário, e o que não for confirmado é removido.

**Por que a técnica existe.** O menor privilégio aplicado uma só vez no desenho degrada: permissões são concedidas "por garantia", ninguém as remove e a base de acessos vira um registro histórico de tudo o que alguém um dia precisou. As técnicas deste tópico atacam três causas: poder concedido sem prazo, poder concedido sem segunda opinião e poder que permanece sem uso. Um quarto tema, a evidência, permite provar a terceiros quem tinha acesso a quê e quando.

**Premissa de projeto.** Projete para erro, credencial comprometida, phishing e insider malicioso. Não conte com comportamento perfeito. Aplique as restrições já no desenho de cada funcionalidade, porque excesso de privilégio fica caro de corrigir em sistema em operação.

**Limites deste tópico.** O desenho da trilha de auditoria, da detecção e da retenção dos registros está em [../seguranca-por-design/](../seguranca-por-design/) e [../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/). A impersonação auditada no backoffice está em [../componentes-comuns-de-produto/](../componentes-comuns-de-produto/). Frameworks de conformidade e menor privilégio de infraestrutura e de processos estão em [../seguranca-por-design/](../seguranca-por-design/). Aqui entra só o que é específico de identidade: quem pode obter poder, como, por quanto tempo e que eventos de identidade o sistema deve emitir.

## Regras

### Classificação e separação

1. **DEVE** classificar dados e ações por risco com um esquema pequeno e aplicado de forma uniforme (por exemplo: público, sensível, altamente sensível; para leitura, escrita e controle de infraestrutura). Porque: sem classificação não há critério para decidir quem recebe permanente, quem recebe temporário e quem passa por aprovação.
2. **DEVE** negar por padrão e não conceder acesso permanente a dados e ações da classe mais alta. Porque: o permanente é o que se transforma em dano quando uma credencial vaza.
3. **DEVE** separar a conta administrativa da conta de uso diário (e-mail, navegação, documentos). A conta administrativa só é usada para tarefas administrativas, a partir de estação ou caminho gerenciado, e não recebe e-mail nem acesso à internet geral. Porque: phishing e malware atingem a conta de uso diário; se ela for também administrativa, o atacante já nasce privilegiado.
4. **DEVE** separar funções incompatíveis: quem solicita, quem aprova e quem executa uma concessão privilegiada não podem ser a mesma pessoa; quem administra a plataforma de identidade não aprova os próprios pedidos nem apaga os próprios registros. Porque: separação de deveres impede que um único comprometimento complete a fraude.
5. **DEVE** exigir autenticação forte e resistente a phishing, com reautenticação recente, para qualquer elevação de privilégio (ver [06](./06-autenticacao-multifator.md) e [08](./08-autenticacao-adaptativa-e-reautenticacao.md)). Porque: a elevação é o ponto de maior valor para o atacante.
6. **DEVE** tratar identidades de máquina com poder administrativo (pipelines, automações, integrações) como contas privilegiadas: dono nomeado, escopo mínimo, credencial de vida curta e entrada na mesma revisão periódica (ver [22](./22-identidade-de-cargas-de-trabalho.md) e [24](./24-chaves-de-api-e-credenciais-de-maquina.md)). Porque: automações costumam acumular o maior poder e a menor supervisão.

### Redução da superfície de acesso humano

7. **DEVERIA** reduzir o acesso humano direto a produção por meio de automação, APIs pequenas e funcionais (uma ação por endpoint, com argumentos validados) e mudança por revisão e pipeline, em vez de sessões interativas abertas. Porque: shell e consoles genéricos são difíceis de restringir e de auditar, e o registro de sessão básico é fácil de burlar.
8. **DEVERIA** expor ações administrativas (preparação, desativação, manutenção, emergência) como APIs estreitas, cada uma com a própria permissão. Porque: assim a autorização, a aprovação e a auditoria incidem sobre a ação específica, e o aprovador vê exatamente o que autoriza.
9. **EVITAR** compartilhar contas administrativas ou credenciais entre pessoas. Porque: a atribuição individual é o que permite auditar e revogar.
10. **DEVERIA** rotear por um proxy ou bastião monitorado o acesso a sistemas que ainda não têm controle fino: aprovação por comando, alvos limitados, limitação de taxa e registro detalhado. Porque: é a contenção possível enquanto a API estreita não existe.

### Concessão sob demanda

11. **DEVE** conceder privilégio elevado por pedido com quatro campos obrigatórios: escopo (o que, onde, sobre quais recursos), prazo de expiração, justificativa verificável e identificação de quem pede. Porque: sem esses campos a concessão é permanente com outro nome.
12. **DEVE** fazer a concessão expirar por mecanismo do sistema, não por lembrete humano; a expiração remove a permissão e encerra sessões e tokens derivados (ver [11](./11-renovacao-e-revogacao-de-credenciais.md)). Porque: remoção manual é esquecida.
13. **DEVE** usar justificativa estruturada: referência a um chamado, incidente, mudança ou caso que o sistema consulte e valide (existe, está aberto, está atribuído ao solicitante). Texto livre não escala e vira "equipe X precisava". Porque: justificativa verificável impede o motivo genérico.
14. **DEVERIA** limitar o prazo ao tempo da tarefa (horas, não semanas) e exigir novo pedido para estender. Porque: prazos longos reproduzem o privilégio permanente.
15. **DEVERIA** conceder o papel mais estreito que resolve a tarefa, e não o papel administrativo completo, e registrar sobre quais recursos ele foi exercido. Porque: o escopo é a segunda dimensão do menor privilégio, além do prazo.
16. **DEVERIA** usar acesso agendado (escala de plantão, pertencimento com data de término) quando a necessidade é recorrente e previsível, com a mesma expiração obrigatória. Porque: cria pontos de auditoria claros e mostra onde o acesso temporário é mais usado, para reduzi-lo.
17. **DEVE** manter a latência do fluxo de pedido baixa para casos legítimos (aprovação em minutos, aprovadores suplentes, escalonamento por hierarquia, funcionamento fora do expediente). Porque: fluxo lento empurra a equipe para atalhos e justificativas genéricas.
18. **EVITAR** o papel "administrador" como único degrau entre usuário comum e poder total. Porque: sem degraus intermediários toda concessão é de risco máximo e as pessoas pedem o máximo.

### Aprovação por segunda pessoa

19. **DEVE** exigir aprovação de segunda pessoa para concessões e ações da classe mais alta (acesso a dados de clientes em massa, alteração de autorização, exclusão de dados, operação sobre chaves). Porque: previne erro, dissuade o agente malicioso, eleva o custo do ataque e gera evidência.
20. **DEVE** garantir que o aprovador veja a ação concreta (quem, o quê, onde, por quê, prazo) e que o sistema permita recusar sem fricção. Porque: aprovação sem contexto vira carimbo.
21. **DEVE** impedir autoaprovação e aprovação circular (A aprova B e B aprova A de forma sistemática para a mesma classe de ação). Porque: derrota o propósito da segunda pessoa.
22. **DEVERIA** aplicar a aprovação a ações pequenas e específicas, não a sessões inteiras. Porque: aprovar "acesso ao servidor" não diz nada; aprovar "aplicar esta configuração de hash H" diz.
23. **DEVERIA** fazer a aprovação em dispositivo separado e endurecido do que originou o pedido, com aprovação assinada que prove que o pedido foi mostrado e reconhecido (autorização em três fatores). Porque: aprovadores costumam trabalhar nas mesmas estações gerenciadas do solicitante, e o comprometimento da frota inteira aprovaria tudo.
24. **DEVERIA** oferecer escalonamento para a segurança e auditoria aleatória e independente de aprovações. Porque: a pressão social suprime recusas, e a auditoria revela aprovação de fachada.

### Acesso de emergência

25. **DEVE** definir, por escrito, quais modos de falha constituem emergência (por exemplo: provedor de identidade indisponível, configuração de federação quebrada ou expirada, negação incorreta em larga escala causada por atualização de política) e um procedimento distinto para cada um, com a indicação de quando não usar. Porque: um procedimento genérico para "qualquer emergência" é superusado.
26. **DEVE** garantir que o acesso de emergência não dependa dos mesmos sistemas do acesso normal (em especial, do mesmo provedor de identidade ou plano de controle). Porque: se ele cair junto com o acesso normal, a emergência não é atendida.
27. **DEVE** pré-criar tudo o que o procedimento precisa (contas, papéis, relações de confiança) antes da emergência, em ambiente reservado, em vez de criar durante a crise. Porque: a criação durante a crise depende de APIs que podem estar indisponíveis e sofre atrasos de propagação.
28. **DEVE** manter poucas contas de emergência, nominais sempre que possível, com credenciais fortes e fatores físicos guardados em cofre com autorização forte e fatores de recuperação (e-mail, telefone) controlados por lista monitorada da equipe de segurança. Porque: poucas contas reduzem a superfície e a atribuição individual permite saber quem as usou.
29. **DEVE** gerar alerta imediato a cada uso, correlacionar o uso com um incidente aberto e tratar uso sem incidente correspondente como suspeito. Porque: é o único sinal de que o atalho está sendo usado como rotina.
30. **DEVE** registrar tentativas bem-sucedidas e falhas com detalhe suficiente para reconstituir a ação, e revisar todo uso depois do evento (revisão de pares da equipe, e também por equipe central quando houver risco entre equipes). Porque: a revisão posterior é a contrapartida do contorno do controle.
31. **DEVE** rotacionar as credenciais de emergência após cada uso e notificar as equipes relevantes. Porque: a credencial foi exposta a um operador sob pressão e a uma estação possivelmente degradada.
32. **DEVE** testar o procedimento periodicamente, como parte de simulações de incidente e de recuperação de desastre, e medir o tempo até obter o acesso. Porque: procedimento nunca testado falha ou é improvisado quando é preciso.
33. **DEVERIA** restringir o uso a locais ou caminhos fisicamente protegidos e manter as instruções curtas e executáveis sob estresse. Porque: a emergência é o contexto em que as pessoas cometem mais erros.
34. **DEVERIA** tratar uso frequente como defeito do sistema: cada uso deve gerar uma ação corretiva (nova API estreita, nova permissão temporária, correção da política que negou indevidamente). Porque: acesso de emergência rotineiro significa que o caminho normal não funciona.
35. **EVITAR** reduzir o acesso de emergência a "conta administrativa com senha compartilhada em planilha" ou deixar a conta de emergência sem monitoramento por ser "só para crise". Porque: é uma porta dos fundos permanente sem rastro.

### Acesso de operadores a dados de clientes

36. **DEVE** bloquear por padrão o acesso de operadores (suporte, engenharia, dados) aos dados de clientes e concedê-lo somente com necessidade de negócio verificada (por exemplo, chamado aberto e atribuído).
37. **DEVERIA** estreitar o acesso com o tempo ao cliente específico, aos campos específicos e a um prazo, com aprovação do cliente quando fizer sentido contratual. Porque: reduz o raio de dano e sustenta a transparência.
38. **DEVE** tornar o acesso do operador visível: registro por cliente de quem acessou, quando, a quê e com qual justificativa, e disponível ao cliente quando o contrato ou a política prometerem transparência. Porque: transparência dissuade o abuso e responde a reclamações. O fluxo de impersonação em si está em [../componentes-comuns-de-produto/](../componentes-comuns-de-produto/).
39. **EVITAR** que a justificativa de acesso possa ser preenchida com qualquer texto. Porque: padrões de justificativas genéricas são, por si, um sinal para a auditoria.

### Revisão e recertificação

40. **DEVE** fazer revisão periódica orientada por risco: acesso privilegiado em ciclo curto (trimestral ou mais frequente), acesso moderado em semestral, acesso de baixo risco em anual ou tratado por regra; mais revisão por evento (mudança de função, transferência, desligamento, incidente). Porque: o risco, e não a uniformidade, define onde a atenção humana escassa vale a pena. Ciclo de vida de contas em [25](./25-ciclo-de-vida-de-contas.md).
41. **DEVE** escolher o revisor que sabe julgar: gestor para a equipe, dono do privilégio para papéis sensíveis, dono do sistema onde não há papéis estruturados. Porque: quem não entende o que o acesso permite aprova por padrão.
42. **DEVE** dar contexto ao revisor: o que a permissão faz, nível de risco, data e justificativa da concessão, último uso, comparação com pares, anomalias destacadas. Porque: lista crua de permissões gera carimbo.
43. **DEVE** fechar o ciclo: negação ou ausência de resposta resulta em remoção automática ou por tarefa rastreada, com prazo, e a conclusão da remoção é verificada. Porque: revisão que só documenta não reduz risco.
44. **DEVERIA** restringir ou bloquear "aprovar tudo" em lote, limitar o volume por revisor, treinar revisores antes de cada campanha e deixar o próprio titular confirmar o que ainda usa antes da decisão do gestor. Porque: volume e falta de contexto são as causas do carimbo, e o titular sabe o que usa.
45. **DEVERIA** medir a qualidade da revisão, não só a conclusão: taxa de remoção, tempo de resposta, aprovações idênticas em sequência, aprovação de permissão sem uso. Porque: 100% de conclusão com 0% de remoção indica formalidade.
46. **DEVERIA** acrescentar à revisão a visão entre aplicações (a mesma pessoa em vários sistemas), porque o acúmulo de privilégio aparece no conjunto, não em um sistema isolado.
47. **DEVERIA** preferir o desenho que dispensa revisão: pertencimento por regra derivada de atributos autoritativos (função, equipe) e concessão com expiração reduzem o volume a revisar a poucas exceções. Porque: o que expira sozinho não precisa ser recertificado.

### Detecção de permissões não usadas

48. **DEVERIA** medir o último uso de cada permissão e de cada concessão privilegiada, e alimentar a revisão e a remoção automática com esse dado. Porque: uso observado é evidência melhor do que a lembrança do gestor.
49. **DEVERIA** remover automaticamente permissões não usadas em janela de observação longa (de dezenas de dias), com salvaguardas: versionar a política anterior para reversão, excluir identidades marcadas, ignorar identidades novas até uma idade mínima e agendar a remoção com atraso para permitir objeção. Porque: tarefas raras mas legítimas (fechamento mensal, recuperação de desastre) seriam removidas por engano.
50. **DEVE** tratar a limitação da fonte: o registro de uso pode ser parcial (ações não registradas, granularidade por serviço e não por ação). Remoção automática exige confiança na cobertura do registro; onde ela for baixa, use o dado apenas como recomendação ao revisor. Porque: política gerada de dados incompletos pode remover o que é vital.
51. **DEVERIA** remover o poder de identidades inativas por inteiro (conta sem login ou uso por prazo definido: desabilitar, depois excluir). Porque: contas dormentes são alvo preferido de abuso. Ver [26](./26-provisionamento-e-desprovisionamento.md).

### Pedidos de acesso por autosserviço

52. **DEVERIA** oferecer catálogo de acessos pedidos pelo próprio usuário, com descrição, risco, dono, prazo padrão e regra de aprovação por item; itens de baixo risco são aprovados por regra, os demais seguem o fluxo de aprovação. Porque: o autosserviço remove o gargalo da fila de chamados e torna o caminho correto o mais fácil.
53. **DEVERIA** dar ao solicitante resposta de negação com remediação proporcional ao seu privilégio: sem detalhes de política para quem tem pouco; token de negação ou abertura de pedido para quem tem algum; indicação do grupo necessário para quem tem muito. Porque: detalhes de política ajudam o engenheiro reverso.
54. **DEVE** garantir que o catálogo e as regras de aprovação sejam eles próprios dados governados (alterações com revisão e registro). Porque: quem altera a regra altera quem pode obter acesso.

### Evidência e eventos

55. **DEVE** conseguir responder, para qualquer data passada, quem tinha qual acesso a qual recurso, por qual concessão, aprovado por quem, com qual justificativa e até quando. Porque: é a pergunta central de uma auditoria ou investigação.
56. **DEVE** registrar os eventos de identidade e permissão listados na seção Exemplo agnóstico, com identidade do autor, identidade do alvo, ação, escopo, resultado, horário, origem, identificador de correlação e justificativa. Porque: sem esses campos não é possível reconstruir a cadeia concessão, uso, remoção.
57. **DEVE** registrar o *quê* com granularidade (a configuração aplicada, identificada por seu hash; o registro lido; a permissão específica), e não "alterou a configuração". Porque: registro vago não responde ao auditor.
58. **DEVE** proteger os registros de identidade contra alteração e contra apagamento por quem administra a identidade, e guardar também o estado das concessões em cada recertificação (instantâneo). Porque: o administrador privilegiado é o principal suspeito em um incidente.
59. **DEVERIA** guardar o resultado das revisões (revisor, itens, decisão, data, remoções concluídas) como evidência de primeira classe. Porque: o auditor verifica se as ações corretivas foram concluídas no prazo.

### Cultura e custo

60. **DEVE** assumir que o controle só funciona se a cultura sustentar: sem ela, a auditoria vira carimbo e o acesso de emergência vira rotina. Revisões por pares da equipe (por exemplo, rever os usos de emergência do último plantão) criam norma e revelam lacunas de API; revisões centrais detectam ataques entre equipes. Envolva as áreas jurídica e de pessoas quando o mecanismo de auditoria afetar funcionários.
61. **DEVERIA** relaxar o controle onde o ativo não é sensível (por exemplo, acesso amplo de leitura ao código-fonte), reservando o rigor para a classe alta. Porque: controle uniformemente rígido gera atalhos e reduz aprendizado.
62. **DEVE** ter ferramentas que respondam "a pessoa X acessa o serviço Y?" e "quem pode acessar o dado Z?". Porque: política granular sem essa visibilidade é inadministrável. Qualidade dos dados de contexto (papéis, grupos, atributos) determina a qualidade das decisões.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A necessidade é pontual e imprevisível | Concessão sob demanda com escopo, prazo curto, justificativa verificável | Se recorrente e previsível, acesso agendado com expiração |
| O dado ou ação é da classe mais alta | Sem acesso permanente; sob demanda mais aprovação de segunda pessoa | Classe média: sob demanda sem aprovação, com alerta e revisão posterior |
| Aprovadores usam as mesmas estações do solicitante | Aprovação assinada em dispositivo separado e endurecido | Aprovação por segunda pessoa na mesma estação e auditoria aleatória das aprovações |
| O sistema não tem controle fino de ação | Proxy monitorado com limites e registro detalhado | Criar API estreita e migrar o acesso para ela |
| O provedor de identidade está indisponível ou a federação quebrou | Acesso de emergência independente, pré-criado, nominal, com alerta e revisão | Falha só de autorização por política: acesso de emergência restrito ao grupo de operação, por local protegido, e correção da política |
| A conta de emergência foi usada | Rotacionar credencial, abrir revisão, corrigir a causa | Sem incidente correspondente: tratar como incidente de segurança |
| O acesso privilegiado muda pouco | Revisão trimestral por dono do privilégio com contexto de uso | Acesso de baixo risco: concessão por regra e revisão anual |
| A permissão não foi usada na janela de observação | Remover automaticamente com salvaguardas (reversão, idade mínima, exclusões) | Cobertura do registro baixa: apenas recomendar ao revisor |
| O volume de revisão supera a capacidade humana | Reduzir por regra e expiração, priorizar por risco, restringir lote | Dividir campanhas por risco e por revisor, e treinar antes |
| O operador precisa ver dados de um cliente | Chamado aberto e atribuído, escopo de cliente e prazo, registro visível ao cliente | Se o contrato exigir, aprovação do cliente |
| Mudança de função ou desligamento | Revisão por evento: remover o acesso anterior, conceder o novo | Sem gatilho de evento: ciclo periódico curto para privilegiados |

> Nota (posição minoritária): parte das práticas recomenda manter uma pequena quantidade de contas de emergência com privilégio permanente, fortemente controladas (cofre, fatores físicos, rotação), porque o acesso sob demanda pode estar indisponível justamente na emergência. A posição dominante em guias de gestão de conta de emergência é remover o privilégio estático sempre que possível ou, onde não for, expirar e rotacionar as credenciais; adote a conta permanente apenas para o cenário em que o mecanismo sob demanda depende do componente que falhou.

> Nota (posição minoritária): alguns autores tratam o acesso de emergência como uma elevação sob demanda sem a aprovação normal, aplicada a contas existentes, em vez de uma conta separada. É aceitável quando o mecanismo de elevação é independente do provedor de identidade; senão, use contas pré-criadas e separadas.

## Checklist

**Ao planejar**

- [ ] Existe um esquema de classificação de dados e ações por risco, e cada classe tem regra de acesso (permanente, sob demanda, aprovação).
- [ ] A conta administrativa é separada da de uso diário e tem autenticação forte e resistente a phishing.
- [ ] Ações administrativas são APIs estreitas, e não sessões interativas genéricas; o que sobrar passa por proxy monitorado.
- [ ] Há fluxo de concessão sob demanda com escopo, prazo, justificativa validada contra chamado ou incidente, e expiração automática que também encerra sessões e tokens.
- [ ] A segunda pessoa aprova ações da classe alta, vê a ação concreta, não pode ser o solicitante, e há suplentes e escalonamento fora do expediente.
- [ ] Os modos de falha de emergência estão enumerados, cada um com procedimento próprio, independente do acesso normal, com recursos pré-criados.
- [ ] O acesso de emergência alerta a cada uso, é correlacionado a incidente, tem rotação pós-uso e plano de teste periódico.
- [ ] O acesso de operadores a dados de clientes é bloqueado por padrão, exige necessidade verificada e deixa rastro visível ao cliente quando prometido.
- [ ] O ciclo de revisão por risco está definido (trimestral, semestral, anual, por evento), com revisor, contexto e remoção como resultado.
- [ ] Há medição de último uso por permissão e política de remoção de não usadas com salvaguardas.
- [ ] A lista de eventos de identidade a registrar está definida e protegida contra alteração por administradores.
- [ ] Contas de máquina privilegiadas têm dono e entram na revisão.

**Ao revisar**

- [ ] Alguém tem acesso privilegiado permanente à classe mais alta? Se sim, há justificativa registrada e prazo para eliminá-la.
- [ ] Conta administrativa e conta diária continuam separadas, e não há credencial administrativa compartilhada.
- [ ] Toda concessão ativa tem data de término, escopo e justificativa válida.
- [ ] A taxa de uso do acesso de emergência é baixa; cada uso teve incidente e revisão, e cada revisão gerou ação corretiva.
- [ ] O procedimento de emergência foi testado dentro do último ciclo e o tempo de acesso foi medido.
- [ ] As revisões removem acesso (taxa de remoção maior que zero); não há aprovação em lote sem leitura; as ações corretivas foram concluídas no prazo.
- [ ] Há justificativas genéricas repetidas nos pedidos? Trate como sinal para a auditoria.
- [ ] A lista de permissões sem uso foi tratada e as remoções automáticas têm reversão.
- [ ] Consegue-se responder "quem tinha acesso a quê em data D" sem trabalho manual.
- [ ] Os eventos de identidade da seção de exemplo estão sendo emitidos com todos os campos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todos os engenheiros têm papel administrativo de produção "por garantia" | Retirar o permanente; sob demanda com prazo e justificativa; papéis intermediários |
| Mesma conta para e-mail e administração | Conta administrativa separada, em caminho gerenciado, sem e-mail |
| Concessão sem data de término | Expiração obrigatória por mecanismo do sistema |
| Justificativa em texto livre ("preciso para trabalhar") | Referência a chamado ou incidente validada pelo sistema |
| Aprovador que clica em "aprovar" sem ler | Mostrar ação concreta, permitir recusa, auditoria aleatória, aprovação em dispositivo separado |
| A mesma pessoa pede e aprova (diretamente ou em par recíproco) | Bloquear autoaprovação; designar aprovadores por classe de ação |
| Conta de emergência dependente do mesmo provedor de identidade que ela deveria contornar | Conta pré-criada, independente, em ambiente reservado |
| Credencial de emergência numa planilha ou compartilhada sem registro de quem a leu | Cofre com autorização forte e registro individual de retirada; rotação após o uso |
| Acesso de emergência usado semanalmente como atalho para evitar o pipeline | Corrigir o caminho normal; tratar cada uso como defeito; alertar quando não houver incidente |
| Procedimento de emergência nunca exercitado | Teste periódico em simulação, com medição do tempo |
| Revisão trimestral com 100% aprovado em 20 minutos | Reduzir volume por risco, dar contexto, bloquear lote, medir taxa de remoção |
| Revisão que só gera relatório, sem remoção | Remoção automática ou tarefa rastreada com prazo e verificação de conclusão |
| Pessoa transferida mantém acessos de três funções anteriores | Revisão por evento de transferência; acesso por regra derivada da função atual |
| Remoção automática de permissão rara que quebrou o fechamento anual | Janela de observação adequada, exclusões, atraso, reversão; usar como recomendação onde a cobertura for baixa |
| Conta de máquina administrativa sem dono e sem revisão | Dono nomeado, escopo mínimo, revisão periódica |
| Operador lê dados de qualquer cliente sem registro visível | Bloqueio por padrão, necessidade verificada, escopo por cliente, registro por cliente |
| Administrador de identidade consegue apagar os próprios registros | Registro protegido, fora do alcance de quem administra a identidade |
| Regra de aprovação alterada sem revisão | Tratar catálogo e regras como dados governados, com registro |
| Controle rígido igual para tudo, e engenheiros inventam atalhos | Rigor proporcional à classe de risco |

## Exemplo agnóstico

**Esquema neutro de concessão**

```
Grant {
  id, requester_id, role_or_permission, resource_scope,
  justification_ref   -- id de chamado/incidente/mudança, validado
  requested_at, approved_by[], approved_at,
  starts_at, expires_at,  -- obrigatório, teto por classe de risco
  state: requested | approved | active | expired | revoked | denied
  origin: on_demand | scheduled | emergency
}
```

**Fluxo sob demanda (pseudocódigo)**

```
function request_access(user, permission, scope, ref, duration):
    class = risk_class(permission, scope)
    require recent_strong_auth(user)                 -- reautenticação
    require duration <= max_duration(class)
    require ticket_valid(ref, assigned_to=user)      -- justificativa verificável
    grant = create_grant(user, permission, scope, ref, duration, state=requested)
    emit(event="access.requested", ...)
    if class.requires_approval:
        approvers = eligible_approvers(grant) excluding user and anyone who approved user's last request for same class
        notify(approvers, show=concrete_action(grant), escalate_after=T)
        approval = wait_for_approval(grant)           -- recusa é um resultado normal
        if approval.denied: emit("access.denied"); return
        emit("access.approved", by=approval.by)
    activate(grant)                                   -- cria vínculo com expires_at
    emit("access.activated", expires_at=grant.expires_at)

scheduler every minute:
    for g in active_grants where g.expires_at <= now:
        remove_binding(g); revoke_sessions_and_tokens(g.user, g.permission)
        emit("access.expired", grant=g.id)
```

**Acesso de emergência**

```
function break_glass(operator, failure_mode, incident_id):
    require failure_mode in DOCUMENTED_EMERGENCIES     -- cada modo tem procedimento próprio
    require strong_hardware_auth(operator)             -- independente do provedor normal
    expires_at = now + EMERGENCY_MAX                   -- curto; renovar exige novo uso registrado
    in transaction on emergency_log:                   -- armazenamento independente do sistema em crise
        use = append("emergency.used", operator, failure_mode, incident_id, expires_at)
        enqueue(alert(security_oncall, severity=(incident_id open ? HIGH : CRITICAL), use))
        schedule(at=expires_at, revoke_session + rotate_credentials(operator), use)
        schedule(at=expires_at, open_review(use, reviewers=peers + central_security))
    if the transaction failed: deny                    -- sem registro durável, sem sessão
    return open_session(emergency_account_of(operator), expires_at)
    -- alerta não entregue: a fila repete, a sessão não espera
    -- on_session_end: antecipa a rotação e a revisão já agendadas
```

**Revisão periódica**

```
campaign(cycle):
    for each privileged_grant_or_membership m in snapshot(cycle):
        context = { what_it_allows, risk, granted_at, justification, last_used_at, peer_comparison, anomaly_flags }
        reviewer = privilege_owner(m) or manager(m.user) or system_owner(m.system)
        decision = reviewer.decide(m, context)         -- sem aprovar tudo em lote
        if decision != keep or no_response_after(deadline): schedule_removal(m, deadline)
    verify_removals_completed()
    store(campaign_result, snapshot)                   -- evidência
    metrics: removal_rate, median_time_per_item, identical_approval_runs, approvals_without_use
```

**Eventos de identidade e de permissão a registrar**

| Categoria | Eventos |
|---|---|
| Ciclo de vida de conta | criada, ativada, suspensa, reativada, desabilitada, excluída, transferida de função, dono alterado |
| Autenticação | sucesso, falha, bloqueio, fator inscrito ou removido, recuperação de conta, reautenticação para elevação |
| Credenciais e sessões | credencial emitida, rotacionada, revogada; sessão revogada; token de longa duração criado |
| Concessão | pedido, aprovação, recusa, ativação, extensão, expiração, revogação (com origem: sob demanda, agendada, emergência) |
| Estrutura de autorização | papel criado, alterado ou excluído; membro adicionado ou removido de grupo; política alterada; regra de aprovação alterada |
| Uso privilegiado | ação administrativa executada (com hash ou identificador do que mudou), acesso a dados de cliente (com justificativa e cliente) |
| Emergência | procedimento acionado, uso da conta, rotação pós-uso, revisão concluída |
| Governança | campanha iniciada, item decidido, remoção concluída, exceção concedida com prazo, permissão sem uso removida ou revertida |
| Configuração de identidade | federação alterada, provedor alterado, política de autenticação alterada, desativação de registro ou alerta |

Campos mínimos de cada evento: `event_type`, `time`, `actor_id`, `target_id`, `action`, `resource_scope`, `result`, `source` (origem, dispositivo), `correlation_id`, `justification_ref`, `grant_id` quando houver.

## Referências

**Livros**

- Heather Adkins et al., *Building Secure and Reliable Systems*, cap. 5 "Design for Least Privilege" — https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html — embasa: classificação de acesso por risco, APIs pequenas, autorização por múltiplas partes e em três fatores, justificativa de negócio, acesso temporário, proxies, auditoria com justificativa estruturada, breakglass, tradeoffs de cultura e produtividade.

**Artigos/papers**

- NIST, *SP 800-207 Zero Trust Architecture* — https://csrc.nist.gov/pubs/sp/800/207/final — embasa: ausência de confiança implícita, autorização por sessão e centrada no recurso (apenas o resumo da página foi lido).
- NIST, *SP 800-53 Rev. 5* — https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — embasa: existência da família de controles de acesso (AC) como referência de catálogo; o texto dos controles individuais não foi aberto.

**Blogs**

- Cloud Security Alliance, "Break Glass Account Management Best Practices" — https://cloudsecurityalliance.org/blog/2024/12/16/break-glass-account-management-best-practices — embasa: isolamento de contas de emergência, aprovação registrada, teste periódico, monitoramento contínuo, rotação onde há privilégio estático.

**Sites/guias de referência**

- AWS Well-Architected Security Pillar, SEC03-BP03 "Establish emergency access process" — https://docs.aws.amazon.com/wellarchitected/latest/security-pillar/sec_permissions_emergency_process.html — embasa: modos de falha de emergência, independência do acesso normal, recursos pré-criados, contas nominais, cofre, alerta e correlação com incidente, rotação pós-uso, testes.
- AWS Well-Architected DevOps Guidance, AG.SAD.5 "Implement break-glass procedures" — https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/ag.sad.5-implement-break-glass-procedures.html — embasa: papéis de emergência com MFA por hardware, alerta de uso, vínculo com resposta a incidente.
- IDPro, *Body of Knowledge*, artigo sobre certificação de acesso — https://bok.idpro.org/article/id/119/ — embasa: periodicidade por risco, tipos de revisor, contexto, armadilhas (fadiga, carimbo), remoção e evidência.
- Netflix, repositório Repokid — https://github.com/Netflix/repokid — embasa: remoção automática de permissões não usadas com idade mínima, atraso, exclusões e reversão; limites da detecção por uso.
