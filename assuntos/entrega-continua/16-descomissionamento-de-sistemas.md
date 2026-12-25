---
assunto: entrega-continua
topico: descomissionamento-de-sistemas
resumo: "Como retirar de produção um sistema, serviço ou funcionalidade com segurança: decidir, descobrir dependentes, migrar consumidores, reduzir uso, desligar de forma reversível, remover resíduos e encerrar com registro."
quando_ler: "ao planejar a retirada de um sistema, serviço, componente ou funcionalidade de produção, ou ao revisar um plano de desligamento que tem prazo, consumidores desconhecidos ou dados a destinar"
relacionados: [entrega-continua/07-feature-flags, entrega-continua/08-estrategias-de-implantacao, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/13-implantacao-declarativa-e-entrega-de-configuracao, entrega-continua/14-governanca-de-mudancas, apis-e-contratos, integracao-e-legado, ciclo-de-vida-dos-dados, decisoes-e-documentacao, observabilidade-e-operacao, seguranca-por-design]
---
# Descomissionamento de sistemas

## Conceitos

**Descomissionamento** é o processo de retirar de produção, de forma planejada e verificável, um sistema, serviço, componente ou funcionalidade, e remover tudo o que existia por causa dele. Não é apenas "desligar o servidor": inclui código, pipelines, flags, tarefas agendadas, entradas de nome, certificados, credenciais, regras de rede, painéis, alertas, contratos e dados.

**Por que existe.** Código e infraestrutura são passivo, não ativo: o valor está na funcionalidade entregue por unidade de código mantido. Sistema obsoleto que continua ligado custa manutenção, atenção, superfície de ataque e dinheiro, e obriga o sistema substituto a manter compatibilidade com ele. Manter dois sistemas para a mesma função tem custo crescente. A remoção é a etapa que realiza o benefício de uma migração; sem ela, a migração só acrescentou um sistema.

**Por que é difícil.**

- **Lei de Hyrum.** Com usuários suficientes, todo comportamento observável vira dependência de alguém, documentado ou não. Logo, a lista de consumidores declarada nunca é a lista real.
- **Cerca de Chesterton.** Princípio de G. K. Chesterton (*The Thing*, 1929, capítulo "The Drift from Domesticity", segundo a Wikipedia): quem encontra uma cerca atravessando a estrada e não vê utilidade nela não deve removê-la até descobrir por que foi erguida. Em retirada de sistemas, vale para componente, flag, verificação, regra ou integração de aparência inútil: o motivo original pode ter sido falho ou ter deixado de valer, mas é preciso conhecê-lo antes de remover. O princípio pede investigação, não deferência: com o motivo entendido e obsoleto, remove-se. É heurística de prudência, não regra que diga quanta investigação basta.
- O custo de manter o sistema antigo é pouco visível; o custo de migrar é concentrado em quem consome.
- O substituto raramente é equivalente um-para-um.
- Apego de quem criou o sistema e falta de dono explícito para a retirada.
- Migrações multiequipe trocam contribuição imediata por capacidade futura e por isso perdem prioridade, a menos que a liderança as priorize.

**Fases do ciclo de retirada** (modelo mental usado ao longo do tópico):

| Fase | Pergunta que responde | Reversível? |
|---|---|---|
| 1. Decisão | Vale retirar? Existe substituto comprovado? | Sim |
| 2. Descoberta | Quem usa, como, com que frequência? | Sim |
| 3. Migração | Cada consumidor saiu? | Sim |
| 4. Redução gradual | O que quebra quando o uso é restringido? | Sim |
| 5. Drenagem e desligamento reversível | Alguém reclama com o sistema desligado? | Sim, enquanto existir artefato e dado |
| 6. Remoção definitiva | O que ainda existe por causa dele? | Não |
| 7. Verificação e encerramento | Nada ficou órfão? Está registrado? | Não |

**Tipos de retirada.**

- **Consultiva:** aviso sem prazo nem recurso dedicado. Divulga o substituto, mas raramente produz migração completa. Esperança não é estratégia.
- **Compulsória:** tem prazo de remoção, mecanismo de aplicação e equipe dedicada até o fim. É o único tipo que termina.

**Escopo.** Este tópico trata do processo operacional de retirada. Deprecação e sunset de API como contrato com consumidores externos está em [apis-e-contratos](../apis-e-contratos/). Substituição incremental de legado (estrangulamento) está em [integracao-e-legado](../integracao-e-legado/). A política de retenção, arquivamento e exclusão de dados está em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/); aqui só aparece o ponto do processo em que essa decisão é acionada. Débito técnico como categoria está em [decisoes-e-documentacao](../decisoes-e-documentacao/). Remoção de flags obsoletas está em [07-feature-flags](./07-feature-flags.md).

## Regras

### Decisão e critérios

1. **DEVE** confirmar, antes de iniciar, que o sistema é obsoleto de fato e que existe substituto de funcionalidade comparável, ou que a funcionalidade não é mais necessária. Porque: idade não é critério; sistema antigo pode seguir útil e a retirada sem substituto só transfere custo.
2. **DEVERIA** comparar com evoluir o sistema no lugar, incluindo o custo total de desligamento (migração, comunicação, dados). Porque: evoluir costuma ser mais barato que substituir por completo.
3. **DEVE** registrar a decisão com motivo, escopo, critério de sucesso, dono, prazo e custo esperado de manter versus remover. Porque: sem registro, a retirada é reaberta a cada reclamação.
4. **DEVERIA** limitar a quantidade de retiradas simultâneas, tanto para a equipe executora quanto para os consumidores. Porque: excesso de avisos e de migrações paralelas dilui atenção e faz o prazo escorregar.
5. **DEVERIA** projetar novos sistemas já pensando na saída: fronteiras que permitam substituir partes de forma incremental e consumidores que consigam migrar com pouco esforço. Porque: a decisão de sustentar ou retirar começa na criação.

### Dono, equipe e prazo

6. **DEVE** ter um dono nomeado e, para retirada compulsória, uma equipe cujo objetivo principal seja a remoção até o fim. Porque: retirada sem dono não avança, e retirada sem equipe vira tarefa não financiada imposta aos consumidores.
7. **DEVE** definir marcos incrementais e mensuráveis (por exemplo, percentual de tráfego migrado, número de consumidores restantes, subcomponente removido), além da data de remoção final. Porque: marco intermediário mostra progresso e revela atraso cedo.
8. **DEVE** fixar prazo com data de desligamento e mantê-lo visível; prorrogação exige decisão explícita de quem prioriza, com motivo registrado. Porque: prazo excessivamente longo e flexível estimula procrastinação, e o prazo que escorrega sem custo nunca é cumprido.
9. **DEVE** obter patrocínio da liderança que prioriza o trabalho dos consumidores. Porque: se uma equipe consumidora não migra, em geral é porque sua liderança não priorizou.
10. **DEVERIA** acompanhar o andamento em painel único (consumidores, tráfego restante, risco) e divulgá-lo para as equipes e para a gestão. Porque: a visibilidade transfere a pressão para quem decide a prioridade.

### Inventário e descoberta de dependentes

11. **DEVE** partir do inventário declarado: donos, consumidores registrados, contratos, integrações, documentação, repositórios que referenciam o sistema, painéis de custo. Porque: é o ponto de partida barato, ainda que incompleto.
12. **DEVE** complementar o declarado com evidência empírica de uso: busca de código por referências (endereços, nomes de serviço, bibliotecas cliente), análise estática, logs de acesso, telemetria, rastreamento distribuído, tráfego de rede, consultas ao armazenamento de dados, contas de serviço autenticadas. Porque: pela Lei de Hyrum, os dependentes reais incluem uso acidental e não documentado.
13. **DEVE** identificar consumidores por identidade (credencial, cliente, origem) e não só por volume agregado. Porque: sem identidade é impossível avisar ou cobrar a migração de quem usa.
14. **DEVE** cobrir também dependentes não interativos: tarefas agendadas, relatórios mensais ou anuais, processos de fechamento, scripts manuais, planilhas conectadas, integrações sazonais. Porque: uma janela de observação curta não vê uso que ocorre uma vez por trimestre ou ano.
15. **DEVE** escolher a janela de observação pelo ciclo de uso mais longo conhecido (fechamento anual, sazonalidade), não por conveniência. Porque: ausência de chamadas em sete dias prova pouco.
16. **DEVERIA** instrumentar o sistema para registrar cada chamada com identidade do chamador antes de qualquer restrição, e manter essa instrumentação até o fim. Porque: a lista de dependentes só é confiável se for medida continuamente.
17. **DEVE** tratar a descoberta como contínua: o desligamento de teste e a redução gradual também são instrumentos de descoberta, e o inventário é atualizado a cada consumidor encontrado. Porque: nenhuma técnica sozinha encontra todos.

### Migração de consumidores

18. **DEVERIA** fazer a equipe retirante arcar com a maior parte do esforço de migração: ferramentas, documentação, guia passo a passo e, quando possível, alterações automatizadas em larga escala nos repositórios dos consumidores. Porque: o custo para o consumidor é a principal causa de atraso; automatizar cerca de 90% dos casos simples deixa a equipe retirante finalizar os casos difíceis.
19. **DEVE** validar o desenho do substituto e do caminho de migração primeiro com os consumidores mais difíceis, não com os mais fáceis. Porque: começar pelos fáceis gera falsa segurança e esconde o problema real.
20. **DEVERIA** tratar guia e ferramentas de migração como produto: observar uma equipe seguindo as instruções, corrigir os pontos de atrito e repetir. Porque: documentação não testada falha na hora de migrar.
21. **DEVE** impedir novos usos do sistema antigo desde o início da retirada (bloqueio de novas dependências por regra de revisão, lista de visibilidade em build, regra de análise estática, recusa de novas credenciais). Porque: sem estancar o sangramento, a lista de dependentes cresce enquanto se migra.
22. **DEVERIA** reduzir gradualmente a lista de dependentes permitidos conforme as migrações avançam, de modo que o número só caia. Porque: é um mecanismo de catraca que impede regressão.
23. **DEVE** emitir avisos acionáveis (dizem o que fazer e onde está o guia) e relevantes (aparecem no momento e no lugar em que o consumidor age). Porque: aviso genérico ou excessivo causa fadiga e é ignorado.
24. **DEVE** gerar chamados de acompanhamento por equipe consumidora, com dono e prazo, e escalar os atrasados à liderança. Porque: prioridade é decisão de gestão, não de engenharia.
25. **EVITAR** declarar a retirada concluída com 90% ou 95% dos consumidores migrados. Porque: o último trecho exige investigação de detalhes e é onde as retiradas morrem; a equipe responsável deve finalizá-lo.

### Comunicação

26. **DEVE** comunicar cedo, repetidamente e por mais de um canal: anúncio com motivo, data, substituto, guia e contato; lembretes em marcos fixos; aviso individual a cada consumidor identificado; avisos dentro do próprio sistema (mensagem na resposta, banner, registro de aviso). Porque: um anúncio único nunca alcança todos.
27. **DEVE** incluir nas comunicações o cronograma completo, incluindo as indisponibilidades programadas de teste e a data de remoção definitiva. Porque: consumidor que conhece as datas planeja; quem não conhece reclama como incidente.
28. **DEVE** comunicar a todas as partes afetadas: donos de aplicações, usuários de negócio, equipes de sistemas dependentes e equipes de operação e suporte. Porque: suporte que não sabe da retirada abre incidente por engano.
29. **DEVERIA** comunicar o encerramento e o resultado (o que foi removido, o que mudou, onde estão os dados). Porque: fecha o ciclo e dá reconhecimento ao trabalho de manutenção, que sem isso desaparece da vista.

### Redução gradual e testes de desligamento

30. **DEVE** reduzir o uso em degraus, do menos ao mais restritivo: aviso, bloqueio de novos usos, somente leitura, indisponibilidades programadas de teste (brownouts) de duração crescente, desligamento total reversível. Porque: cada degrau revela dependências ocultas com impacto limitado e com tempo para corrigir.
31. **DEVE** anunciar as indisponibilidades programadas de teste com data, hora, duração e motivo, e escolher a janela de modo que consumidores possam reagir. Porque: o objetivo é descobrir quem não leu os avisos, não causar incidente.
32. **DEVERIA** variar a forma das indisponibilidades de teste: janelas fixas anunciadas, falha de um percentual das requisições, falha para consumidores não migrados identificados, resposta de erro com mensagem de migração. Porque: cada forma expõe um tipo diferente de consumidor e de tratamento de erro.
33. **DEVE** garantir, antes de qualquer desligamento de teste, que o religamento é rápido, ensaiado e executável por quem está de plantão. Porque: o teste de desligamento só é seguro se a reversão levar minutos.
34. **DEVE** verificar, antes do teste, que o monitoramento e o alerta funcionam e que alguém notaria se o sistema caísse sozinho. Porque: sem sinal confiável, o teste falha em silêncio e a ausência de reclamação não prova ausência de dependente.
35. **DEVE** tratar cada reclamação como dado: registrar o consumidor, o que dependia do sistema e o motivo, religar se necessário e adicionar o consumidor ao plano de migração. Porque: a reclamação é a descoberta que o teste procurava.
36. **DEVERIA** preferir observação passiva (registro de chamadas por semanas) quando o custo de uma falha for alto, e usar o desligamento de teste como confirmação, não como primeiro instrumento. Porque: aprender como o sistema funciona deve acontecer sob controle, não num incidente de madrugada.
37. **EVITAR** o teste de desligamento sem aviso em sistema cujos consumidores são externos, regulados ou críticos para vidas ou dinheiro. Porque: o dano de uma descoberta surpresa supera o benefício; nesses casos use somente avisos, observação passiva e janelas anunciadas.

### Drenagem e desligamento reversível

38. **DEVE** drenar o tráfego antes de desligar: retirar o sistema do roteamento gradualmente, acompanhar a queda de requisições por consumidor identificado e confirmar zero antes do passo seguinte. Porque: desligar sob tráfego causa erro para quem ainda usa.
39. **DEVE** desacoplar o sistema de seus vizinhos antes de desligá-lo (produtores que enviam mensagens, consumidores que o chamam, filas, assinaturas, webhooks), e desabilitar tarefas agendadas e reinícios automáticos. Porque: processos agendados ou supervisores ressuscitam o que foi desligado e geram falhas confusas.
40. **DEVE** fazer o desligamento reversível primeiro: parar a execução, mas manter código, artefatos, configuração, dados e infraestrutura como código restaurável. Credenciais, chaves e papéis são **desabilitados**, não apagados, e entram no plano de religamento. Porque: permite religar se aparecer dependente tardio.
41. **DEVE** definir previamente o período de espera em estado desligado e o critério objetivo de saída (nenhuma reclamação, nenhuma tentativa de acesso registrada, ciclo de uso mais longo coberto, aprovação dos donos). Porque: sem período e critério, o sistema fica desligado para sempre sem ser removido, ou é removido cedo demais.
42. **DEVERIA** dimensionar o período de espera pelo ciclo de uso mais longo (por exemplo, incluir um fechamento mensal, trimestral ou anual) e pelo tempo de reconstrução se for preciso religar. Porque: o dependente raro só aparece quando o seu ciclo ocorre.
43. **DEVERIA** manter o ponto de entrada (nome de rede, endereço) respondendo com erro claro e registrado durante o período de espera, em vez de deixá-lo sumir. Porque: tentativas de acesso viram evidência de dependentes tardios e o erro explicativo reduz o tempo de diagnóstico de quem o encontra.
44. **DEVE** registrar o plano de religamento: quem aciona, quais passos, quanto tempo leva, como validar. Porque: a reversibilidade só existe se for exercitável.

### Ordem de remoção

45. **DEVE** remover na ordem inversa da dependência: primeiro o que apenas consome o sistema (clientes, integrações), depois a camada de entrada e roteamento, depois o serviço, depois os dados e a infraestrutura de suporte. Porque: remover a base antes dos dependentes causa falha em cascata.
46. **DEVE** executar por completo, no dia da remoção definitiva, o que tem risco de segurança: revogar e apagar credenciais, chaves, clientes de autenticação, certificados e acessos (já desabilitados desde o desligamento reversível, regra 40), e remover cada entrada de nome **antes** de liberar o recurso para o qual ela aponta. Porque: credencial sem dono e nome pendente (dangling) são vetores de abuso, como aquisição de subdomínio abandonado.
47. **DEVERIA** tratar o restante da limpeza como lista de tarefas acompanhada nas semanas seguintes, com responsável e prazo. Porque: limpeza sem dono não acontece.
48. **DEVE** passar a remoção definitiva (destrutiva) pelo mesmo processo de mudança dos demais (ver [14-governanca-de-mudancas](./14-governanca-de-mudancas.md)), com aprovação dos donos do sistema e dos dados. Porque: a etapa é irreversível.
49. **DEVERIA** remover por meio de mudança declarativa versionada (infraestrutura como código), com visualização do plano de remoção antes da aplicação e proteção contra destruição de recursos críticos até o momento certo (ver [13-implantacao-declarativa-e-entrega-de-configuracao](./13-implantacao-declarativa-e-entrega-de-configuracao.md)). Porque: remoção por clique é difícil de revisar e de reproduzir.

### Remoção de resíduos

50. **DEVE** remover o código do sistema e de todos os pontos que o referenciam (clientes, adaptadores, configuração, testes, documentação), mantendo o histórico do repositório pesquisável. Porque: código morto continua custando leitura, build e vulnerabilidades, e o histórico basta para recuperá-lo.
51. **DEVE** remover ou arquivar: pipelines de build e implantação, repositórios, ambientes (incluindo teste e homologação), flags (ver [07-feature-flags](./07-feature-flags.md)), tarefas agendadas, filas e tópicos, assinaturas, regras de roteamento e balanceamento, entradas de nome, certificados, regras de rede, endereços reservados, contas de serviço, segredos e papéis de acesso. Porque: cada item é recurso pago, superfície de ataque ou fonte de falso alarme.
52. **DEVE** remover o sistema dos sistemas de operação: monitoramento, painéis, alertas, escalas de plantão, catálogo de serviços, gestão de configuração, gestão de patches, backups e inventário de ativos. Porque: alerta de sistema inexistente gera ruído, e backup de sistema extinto gera custo e falhas.
53. **DEVE** tratar licenças, contratos, contas em fornecedores e assinaturas: cancelar, transferir ou reatribuir, e comunicar terceiros. Porque: custo recorrente continua mesmo sem uso.
54. **DEVE** remover os dados do sistema retirado de repositórios derivados (armazém analítico, índices de busca, caches, cópias para relatórios) ou marcá-los como congelados. Porque: dado derivado deixado para trás envelhece e produz relatório incorreto.
55. **DEVERIA** aplicar marcação (tags) de proprietário, finalidade e data de revisão em todo recurso novo. Porque: inventário baseado em marcação é o que permite achar o resíduo depois.

### Destino dos dados

56. **DEVE** decidir o destino dos dados antes do desligamento definitivo, não depois: migrar para o substituto, arquivar em local acessível e conforme, ou excluir. Porque: depois da remoção a decisão pode ser impossível.
57. **DEVE** acionar a política de retenção e exclusão da organização neste ponto do processo (detalhes em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/)), e confirmar obrigações legais, contratuais e de auditoria que exijam manter o dado e por quanto tempo. Porque: excluir cedo viola obrigação; manter sem decisão cria risco de privacidade.
58. **DEVE** quando arquivar: validar a restauração do arquivo (leitura de fato, não só a existência), documentar o esquema e o significado dos campos, definir dono, controle de acesso, criptografia e data de expiração. Porque: arquivo ilegível ou sem dono é exclusão disfarçada.
59. **DEVE** quando excluir: incluir réplicas, instâncias de recuperação de desastre, snapshots e backups, e apagar de forma segura conforme o padrão aplicável (mídia sanitizada ou chave de criptografia destruída). Porque: dado que sobrevive em cópia continua sujeito a vazamento e a pedidos de exclusão.
60. **DEVERIA** manter snapshot e configuração por um período limitado após o desligamento reversível, como garantia de religamento, e excluí-los ao fim do período, com registro. Porque: a garantia tem prazo; mantê-la indefinidamente é reter dados sem finalidade.

### Verificação e encerramento

61. **DEVE** verificar a ausência de tráfego para o ponto de entrada, de chamadas ao serviço, de acessos ao armazenamento e de execuções agendadas, em janela que cubra o ciclo de uso mais longo. Porque: é a prova de que ninguém depende mais.
62. **DEVE** varrer por resíduos com busca ativa e não só por lista: busca de código e de configuração pelos nomes e endereços do sistema, inventário de recursos por marcação e por faturamento, varredura de nomes pendentes, de credenciais e papéis sem uso, de volumes, snapshots, endereços e regras sem anexo, e de filas ou assinaturas sem consumidor. Porque: o resíduo é, por definição, o que não estava na lista.
63. **DEVE** conferir o custo: o gasto do sistema deve ir a zero, e o que sobrar deve ter explicação. Porque: custo remanescente é o indicador mais objetivo de recurso esquecido.
64. **DEVE** confirmar após a remoção que os sistemas vizinhos seguem saudáveis: APIs respondendo, desempenho, erros nos logs e retorno de usuários. Porque: algumas dependências só aparecem depois da remoção definitiva.
65. **DEVE** registrar o encerramento: data de cada etapa, o que foi removido, onde estão os dados arquivados e por quanto tempo, o que foi aprendido, custo realizado versus esperado, e atualizar inventários, catálogo de serviços e registro de ativos. Porque: o próximo investigador precisa saber que o sistema existiu, por que saiu e onde está o que restou.
66. **DEVERIA** realizar uma retrospectiva da retirada, incluindo dependentes que a descoberta não encontrou. Porque: calibra a descoberta, as janelas e os prazos das próximas retiradas.
67. **DEVE** só fechar a retirada quando os critérios acordados estiverem satisfeitos e o trabalho restante tiver dono e plano aceito. Porque: encerrar com pendência sem dono é abandonar a retirada pela metade e destrói a confiança das equipes na próxima.

### Entender antes de remover (cerca de Chesterton)

68. **DEVE** descobrir por que um componente, flag, verificação, regra ou integração existe antes de removê-lo: dono atual, histórico de mudanças e de incidentes, registro de decisão ou documento de design, tráfego e consumidores medidos. Quando o propósito continuar desconhecido depois dessa busca, **DEVE** removê-lo por passo reversível (desligar a flag, bloquear com aviso e observar, desligamento de teste anunciado, conforme as regras 30 a 44) e não apagar de imediato. Porque: ausência de justificativa encontrada não prova ausência de função; o passo reversível converte a dúvida em evidência (reclamação ou tentativa de acesso) com custo de religamento baixo, e a remoção definitiva só vem depois do período de espera.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O sistema é antigo mas atende e não há substituto | Não retire; evolua ou mantenha | Prossiga para a descoberta de dependentes |
| Existe substituto comprovado e o custo de manter supera o de migrar | Abra retirada compulsória com dono, equipe e prazo | Mantenha consultiva só para divulgar, sem prometer remoção |
| Os consumidores são poucos, todos internos e conhecidos | Migre em conjunto e desligue com janela curta e religamento ensaiado | Use descoberta empírica e redução gradual completa |
| Os consumidores são numerosos ou externos | Prazo longo com marcos, avisos individuais, bloqueio de novos usos e brownouts anunciados | Reduza para observação passiva e avisos |
| A falha de um dependente oculto é cara (dinheiro, segurança, regulação) | Observe passivamente por um ciclo completo antes de qualquer desligamento de teste; religamento em minutos | Faça o desligamento de teste direto, anunciado |
| O sistema tem uso raro (fechamento anual, sazonalidade) | Estenda o período de espera até cobrir o ciclo | Período curto, definido pelo prazo de reconstrução |
| Após os avisos ainda existem dependentes não migrados | Escale à liderança com lista nominal, ofereça migração feita pela equipe retirante ou aceite prorrogação formal com nova data | Siga o desligamento no prazo |
| O propósito de um componente, flag, verificação ou integração é desconhecido depois de consultar dono, histórico, decisões registradas e tráfego | Remova por passo reversível (flag desligada, bloqueio com aviso, desligamento de teste anunciado) e espere o ciclo de uso mais longo; só então remova de vez | Se o motivo foi entendido e está obsoleto, remova e registre o motivo |
| Surge reclamação durante o teste de desligamento | Religue, registre o dependente, planeje a migração e repita o teste | Avance de degrau |
| Obrigação legal exige manter dados | Arquive em local conforme, com acesso controlado e expiração | Exclua conforme a política |
| Dado é útil a outro sistema | Migre ou publique para o substituto antes do desligamento | Arquive ou exclua |
| Recurso tem risco de segurança (credencial, nome, certificado) | Desabilite credenciais no desligamento reversível; revogue e remova tudo no dia da remoção definitiva, nome antes do recurso | Agende a limpeza comum com dono e prazo |
| Infraestrutura é declarativa | Remova por mudança versionada com plano revisado e proteção contra destruição acidental | Remova manualmente com checklist e registro |
| Passou o período de espera sem reclamação nem acesso e os donos aprovaram | Remoção definitiva | Estenda o período e investigue os acessos registrados |

> Nota (posição minoritária): parte dos praticantes defende o desligamento sem aviso (scream test puro) como o instrumento principal de descoberta, porque o aviso não alcança quem não o lê. A posição dominante nas fontes consultadas é combinar descoberta empírica, avisos acionáveis e desligamentos anunciados de duração crescente, reservando o desligamento surpresa para sistemas internos de baixo risco e só com religamento rápido garantido.

> Nota (posição minoritária): há quem sustente que prazos longos dão tempo de migrar. A posição dominante é que prazo excessivo estimula procrastinação; o prazo deve ser firme, com marcos intermediários e esforço de migração subsidiado pela equipe retirante.

## Checklist

**Ao planejar**

- [ ] Existe decisão registrada com motivo, escopo, critério de sucesso, dono, prazo e custo esperado.
- [ ] O substituto cobre as funções realmente usadas (comparadas por uso medido, não pela especificação).
- [ ] Há equipe dedicada até a remoção e patrocínio de liderança.
- [ ] O inventário declarado foi montado (donos, contratos, integrações, repositórios, faturamento).
- [ ] A instrumentação registra cada chamada com identidade do chamador, e a janela de observação cobre o ciclo de uso mais longo.
- [ ] Dependentes não interativos (tarefas agendadas, relatórios, scripts) foram buscados.
- [ ] Existe guia de migração testado com uma equipe real e, quando possível, ferramenta de migração automatizada.
- [ ] Novos usos do sistema estão bloqueados.
- [ ] O cronograma tem marcos mensuráveis, datas dos degraus de redução e data de remoção.
- [ ] O plano de comunicação lista canais, públicos e marcos de lembrete, e inclui o suporte e a operação.
- [ ] O religamento está descrito, ensaiado e acionável pelo plantão; monitoramento e alerta foram verificados antes dos testes.
- [ ] O destino dos dados foi decidido e a política de retenção foi consultada.
- [ ] A lista de resíduos esperados foi montada por tipo (código, pipelines, flags, tarefas, nomes, credenciais, rede, painéis, alertas, backups, licenças).
- [ ] O período de espera em estado desligado e os critérios de saída estão definidos.

**Ao revisar**

- [ ] O número de consumidores identificados só diminui e cada atraso tem dono e data nova registrada.
- [ ] O tráfego por consumidor chegou a zero antes do desligamento.
- [ ] Cada reclamação virou registro e ação, e o dependente foi incluído no plano.
- [ ] Tarefas agendadas, filas e assinaturas foram desativadas antes do desligamento.
- [ ] O desligamento reversível precedeu a remoção definitiva e o período de espera foi cumprido.
- [ ] Credenciais, certificados e entradas de nome foram removidos no dia da remoção definitiva.
- [ ] Código, pipelines, ambientes, flags, painéis, alertas, escalas de plantão, backups e inventários foram removidos ou atualizados.
- [ ] Dados foram migrados, arquivados com restauração testada ou excluídos, incluindo réplicas e backups.
- [ ] A varredura por resíduos usou busca ativa por código, configuração, nomes, faturamento e marcação.
- [ ] O custo do sistema é zero ou o saldo está explicado.
- [ ] Sistemas vizinhos permanecem saudáveis após a remoção.
- [ ] O registro de encerramento existe e está acessível.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Aviso de retirada sem data, dono ou equipe | Converter em retirada compulsória com prazo, marcos e equipe dedicada |
| Prazo prorrogado várias vezes sem decisão de prioridade | Exigir decisão explícita da liderança, nova data fixa e escalonamento nominal |
| Lista de dependentes baseada só em quem respondeu ao anúncio | Medir uso por identidade e complementar com busca de código e brownouts |
| Janela de observação de poucos dias para sistema com ciclo mensal ou anual | Cobrir o ciclo de uso mais longo ou estender o período de espera |
| Desligamento de teste sem religamento ensaiado ou sem alerta funcionando | Ensaiar o religamento e validar o alerta antes; adiar o teste até estar pronto |
| Desligamento definitivo direto, sem fase reversível | Desligar, esperar o período combinado, depois remover |
| Sistema desligado há anos, mas nunca removido | Definir data de remoção com critérios de saída; remover ou justificar |
| 90% migrados e a retirada "pausada" | A equipe retirante finaliza os restantes ou escala o bloqueio por lista nominal |
| Equipe retirante só publica o aviso e espera a migração | Oferecer ferramentas, guia, alterações automatizadas e apoio direto |
| Novos consumidores continuam entrando durante a retirada | Bloquear novos usos por regra de revisão, visibilidade em build e recusa de credenciais |
| Avisos genéricos e frequentes ignorados | Torná-los acionáveis, relevantes e restritos a quem de fato usa |
| Credencial ou nome de rede mantidos "por segurança" depois da remoção | Revogar e remover no dia; mantê-los é o risco |
| Dados excluídos sem consultar retenção, ou mantidos sem decisão | Acionar a política de retenção antes e documentar o destino |
| Arquivo guardado sem teste de restauração e sem dono | Restaurar de fato, documentar o esquema, atribuir dono e expiração |
| Alertas e painéis do sistema extinto continuam ativos | Remover dos sistemas de operação como parte da retirada |
| Backups do sistema extinto seguem rodando e falhando | Desligar o backup e excluir cópias conforme a política |
| Retirada encerrada sem registro | Registrar etapas, destino dos dados, custo e lições |
| Componente ou verificação apagado porque "ninguém sabe para que serve" | Aplicar a cerca de Chesterton: pesquisar dono, histórico e tráfego; se o propósito seguir desconhecido, desligar de forma reversível e esperar antes de apagar |
| Migração iniciada em várias frentes e nenhuma concluída | Limitar a quantidade simultânea e terminar uma por vez |

## Exemplo agnóstico

Plano de retirada de um serviço interno `servico-legado`, substituído por `servico-novo`. O formato abaixo é pseudocódigo de um registro de retirada, não de uma ferramenta.

```
retirada "servico-legado":
  decisao:
    motivo: "substituído por servico-novo; custo de manutenção > custo de migração"
    dono: equipe-plataforma
    patrocinador: diretoria-engenharia
    prazo_desligamento_total: T0 + 22 semanas
    criterio_sucesso: [consumidores_restantes == 0, custo_servico == 0, dados_destinados == true]

  descoberta:                          # semanas 1-4, contínua depois
    fontes: [registro_de_chamadas_por_identidade, busca_de_codigo, trafego_de_rede,
             contas_de_servico, tarefas_agendadas, faturamento]
    janela_observacao: >= ciclo_de_uso_mais_longo   # inclui um fechamento mensal
    saida: tabela consumidores(identidade, equipe, uso/dia, ultimo_uso, estado_migracao)

  migracao:                            # semanas 2-14
    guia_testado_com: [equipe-mais-dificil-1, equipe-mais-dificil-2]
    ferramenta: alteracao_automatizada(repositorios_dos_consumidores)
    bloquear_novos_usos: [regra_de_revisao, visibilidade_em_build, recusa_de_credencial_nova]
    marcos: [30% em T0+6, 70% em T0+10, 100% em T0+14]
    atraso -> chamado(equipe) -> escalar(lideranca) apos 2 semanas

  reducao_gradual:                     # semanas 10-16, anunciada
    1. somente_leitura                 # duracao: 1 semana
    2. brownout: falhar(servico_legado) por 1h, 4h, 1 dia (datas no anuncio)
    3. falhar para consumidores nao migrados com mensagem de migracao
    antes_de_cada_passo: [religamento_ensaiado, alerta_verificado, plantao_avisado]
    reclamacao -> registrar(consumidor), religar_se_preciso, replanejar

  drenagem_e_desligamento_reversivel:  # semanas 16-18
    retirar_do_roteamento gradualmente; exigir requisicoes == 0
    desacoplar(produtores, assinaturas, webhooks); desativar(tarefas_agendadas)
    parar_execucao; manter(codigo, artefatos, config, snapshot_dados)
    ponto_de_entrada responde erro_registrado
    periodo_de_espera: 4 semanas, cobrindo um fechamento mensal
    criterio_de_saida: [sem_reclamacao, sem_acesso_registrado, donos_aprovaram]

  dados:                               # decidido antes da semana 16
    consultar(politica_de_retencao)
    arquivar(tabelas_X) -> restaurar_e_validar, dono, acesso, expiracao
    excluir(demais, replicas, snapshots, backups) apos periodo_de_espera
    remover_de(armazem_analitico, indices, caches)

  remocao_definitiva:                  # semana 22 (18 + 4 de espera), via processo de mudanca
    no_dia, em ordem: [remover(entradas_de_nome), revogar_e_apagar(credenciais, certificados, papeis), liberar(recursos)]
    nas_semanas_seguintes: lista_acompanhada[
      remover(codigo, pipelines, ambientes, flags, tarefas, filas, regras_de_rede,
              enderecos, paineis, alertas, escalas, backups, inventario, licencas)]

  verificacao_e_encerramento:
    varrer(busca_de_codigo, inventario_por_marcacao, faturamento, nomes_pendentes,
           credenciais_sem_uso, volumes_e_snapshots_sem_anexo, filas_sem_consumidor)
    exigir custo_servico == 0 ou saldo_explicado
    registrar(datas, removido, destino_dos_dados, custo, licoes); retrospectiva
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, capítulo 15 "Deprecation" — https://abseil.io/resources/swe-book/html/ch15.html — embasa: código como passivo, deprecação consultiva versus compulsória, dono e equipe dedicada, marcos, avisos acionáveis e relevantes, bloqueio de novas dependências, desligamentos parciais de duração crescente, remoção com histórico preservado.
- Marianne Bellotti, *Kill It with Fire*, capítulo 8 "Breaking Changes" e partes sobre desligar sistemas para investigar — https://understandlegacycode.com/blog/key-points-of-kill-it-with-fire — embasa: desligar para descobrir o que o sistema faz, garantir religamento rápido, observação por registro antes de desligar, perda de momentum como causa de falha, concluir o que se inicia (acesso por resenha técnica, não pelo texto do livro; a afirmação de que prazo excessivo estimula procrastinação vem de resenha do capítulo 8 e não foi confirmada no texto, por isso é tratada como posição dominante apoiada também por outras fontes).
- G. K. Chesterton, *The Thing* (1929), capítulo "The Drift from Domesticity" (não aberto: citado por conhecimento consolidado; obra e capítulo conforme o ensaio da Wikipedia em Sites/guias de referência) — embasa: a parábola da cerca e o princípio de entender o motivo antes de remover.

**Artigos/papers**

- Hyrum Wright, Lei de Hyrum — https://www.hyrumslaw.com/ — embasa: todo comportamento observável vira dependência; a lista declarada de consumidores é incompleta; mudanças restringidas por expectativas implícitas.
- Will Larson, "Migrations: the sole scalable fix to tech debt" — https://lethain.com/migrations/ — embasa: derisk, enable, finish; começar pelas equipes difíceis; automatizar a maior parte; estancar novos usos; equipe líder com autoridade; migração abandonada destrói confiança; liderança prioriza.

**Blogs**

- Wikipedia, "Brownout (software engineering)" — https://en.wikipedia.org/wiki/Brownout_(software_engineering) — embasa: uso de indisponibilidades temporárias e probabilísticas para revelar consumidores que ignoraram avisos (scream test) e dar tempo de remover dependências.
- Farnam Street, "Chesterton's Fence: A Lesson in Thinking" — https://fs.blog/chestertons-fence/ — embasa: formulação concisa do princípio (não remover uma cerca até saber por que foi erguida), descobrir a razão de existir, motivo possivelmente falho ou obsoleto mas que precisa ser conhecido, atenção a consequências não intencionais; a página não nomeia a obra de Chesterton.
- Hashicorp, Well-Architected Framework, "Decommission infrastructure" — https://developer.hashicorp.com/well-architected-framework/optimize-systems/lifecycle-management/decommission-infrastructure — embasa: inventário por marcação e faturamento, dependências antes da remoção, remoção em fases e drenagem, proteção contra destruição, backups antes de remover, verificação pós-remoção, recursos órfãos como risco de segurança.

**Sites/guias de referência**

- Wikipedia, "Chesterton's fence" (ensaio, sem status de política) — https://en.wikipedia.org/wiki/Wikipedia:Chesterton%27s_fence — embasa: origem em Chesterton, *The Thing* (1929), capítulo "The Drift from Domesticity"; princípio de entender o motivo antes de remover ou mudar; pesquisar o histórico e, se o motivo estiver obsoleto, dizê-lo e remover; a página não define quanta investigação basta nem quem carrega o ônus da prova.
- AWS Prescriptive Guidance, "Best practices" de aposentadoria de aplicações — https://docs.aws.amazon.com/prescriptive-guidance/latest/migration-app-retirement-best-practices/best-practices.html — embasa: captura de dependências e donos, comunicação a partes afetadas, desligamento controlado (desacoplar, desligar, remover agendamentos), desconexão de ferramentas operacionais, remoção de nomes, certificados e regras de balanceamento, banco de dados, armazenamento e backups, licenças e ativos.
- Microsoft, Cloud Adoption Framework, "Migration evaluation and decommissioning" — https://learn.microsoft.com/mt-mt/azure/cloud-adoption-framework/migrate/decommission-source-workload — embasa: critérios de descomissionamento (aceitação, fim do período de fallback, dependências remanescentes, preservação de dados, recuperação de recursos, documentação, aprovação dos donos) e realização de economia.
