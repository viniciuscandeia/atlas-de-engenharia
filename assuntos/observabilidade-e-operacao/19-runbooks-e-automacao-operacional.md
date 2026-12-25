---
assunto: observabilidade-e-operacao
topico: runbooks-e-automacao-operacional
resumo: "Como escrever, testar e manter runbooks por alerta e guias de serviço, e como subir a escada de automação (documento, roteiro assistido, botão, remediação automática) com salvaguardas."
quando_ler: "ao criar um alerta que acorda alguém, ao documentar a operação de um serviço novo, ao decidir automatizar um procedimento manual ou ao projetar uma remediação automática"
relacionados: [observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/17-on-call, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, observabilidade-e-operacao/22-toil, observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao, observabilidade-e-operacao/24-revisao-de-prontidao-para-producao]
---
# Runbooks e automação operacional

## Conceitos

**Runbook por alerta (playbook).** Documento curto, ligado a um alerta específico, que diz a quem foi acordado o que significa o sintoma, qual o impacto, como confirmar, o que fazer para mitigar, quando escalar e como desfazer. Lido sob estresse, de madrugada, por alguém que talvez não conheça o componente. Pergunta que responde: "recebi este alerta, o que faço agora?".

**Guia de serviço (run book no sentido amplo).** Documento por serviço, não por alerta: dono e canais de contato, visão geral e fluxo de dados, dependências, configuração, capacidade, acesso, backup e restauração, monitoramento, tarefas rotineiras e de manutenção, failover. Lido em horário comercial, na construção e na revisão de prontidão. Pergunta que responde: "como este serviço funciona e como é operado?". Também serve como roteiro de descoberta: lacunas ("não definido") revelam falhas de operabilidade do sistema, não só de documentação.

**Passo seguro.** Passo cujo efeito é conhecido, limitado, verificável e desfazível, ou cuja repetição não causa dano (idempotente).

**Escada de automação.** Sequência de maturidade de um mesmo procedimento:

1. Sem automação: conhecimento na cabeça de pessoas.
2. Documento: runbook com passos e comandos.
3. Roteiro assistido: script que apresenta cada passo e pede confirmação humana, sem executar nada (ou executando só consultas); depois cada passo vira ação real, um de cada vez.
4. Botão: ação executável sob demanda, com pré-condições, limites e registro, disparada por humano.
5. Remediação automática: o sistema detecta a condição e executa a ação sozinho, notificando.
6. Sistema que não precisa da automação externa: a propriedade passa a ser do próprio componente (autocorreção embutida), e o procedimento deixa de existir.

**Remediação automática.** Ação corretiva disparada por um sinal, sem decisão humana no momento. É um sistema em produção, com bugs, falhas de dependência e modos de falha próprios.

**Ironias da automação.** Quanto mais completa a automação, mais difícil e mais crítico o papel do humano que sobra: ele vira monitor de algo que raramente falha, perde prática manual e modelo mental, e é chamado justamente nos casos que a automação não resolveu, os mais incomuns e difíceis. Pessoas não sustentam vigilância sobre eventos raros; por isso a detecção precisa de alarmes automáticos, que por sua vez precisam ser monitorados.

**Runbook como sintoma.** Um runbook que lista sempre os mesmos comandos é um defeito do sistema ou uma automação ainda não escrita. O runbook é o estágio de transição, não o destino.

## Regras

### Existência e escopo

1. **DEVE** existir um runbook para cada alerta que acorda uma pessoa, e o alerta só entra em produção junto com ele. Porque: alerta sem orientação transfere o custo de descobrir tudo para o pior momento e aumenta o tempo de reparo e o risco de erro.
2. **DEVE** vincular o alerta ao runbook por link direto na própria notificação (um clique do alerta ao documento). Porque: procurar documento durante um incidente consome minutos e sofre com o cansaço.
3. **DEVE** manter guia de serviço com o mínimo operacional: dono e canal, dependências, como saber se está saudável, onde ficam logs, métricas e painéis, como escalar capacidade, como reiniciar, como fazer rollback, backup e restauração, como acessar, quem acionar. Porque: sem esse mínimo, nenhum runbook por alerta é utilizável por quem não construiu o serviço.
4. **DEVERIA** aceitar runbook geral (uma entrada para uma família de alertas, apoiada em diagrama de arquitetura) apenas quando a equipe de plantão for bem treinada; para equipe heterogênea, preferir passos explícitos. Porque: entradas gerais envelhecem devagar mas exigem conhecimento; passos explícitos reduzem variabilidade mas envelhecem rápido (ver nota minoritária).
5. **EVITAR** runbook para alerta que não exige ação humana imediata. Porque: o alerta é que está errado; ver [Princípios de alertas](./13-principios-de-alertas.md).

### Estrutura de runbook por alerta

6. **DEVE** abrir com: nome do alerta, gravidade, dono, data da última verificação e o que a condição significa em uma frase. Porque: o leitor decide em segundos se está no documento certo.
7. **DEVE** declarar o **impacto** em termos de usuário ou negócio (quem é afetado, o que não funciona) antes de qualquer comando. Porque: define urgência, escalonamento e comunicação.
8. **DEVE** trazer a seção **verificação**: como confirmar que o problema é real (consultas, painéis, resultado esperado de cada um) e como descartar falso positivo. Porque: o primeiro erro caro é agir sobre um alerta falso ou sobre o componente errado.
9. **DEVE** trazer a seção **mitigação** ordenada do mais seguro e mais rápido ao mais invasivo, com a mitigação genérica de menor risco primeiro (reverter mudança recente, desligar funcionalidade, drenar tráfego, adicionar capacidade). Porque: mitigar antes de diagnosticar as causas reduz o impacto; a causa se investiga depois.
10. **DEVE** trazer **escalonamento**: critério objetivo de quando acionar (tempo decorrido sem melhora, impacto acima de limiar), quem, por qual canal, e o que levar ao acionamento. Porque: o orgulho e a falta de critério atrasam pedidos de ajuda.
11. **DEVE** trazer **reversão**: como desfazer cada passo que altera estado. Porque: mitigação que piora precisa de saída.
12. **DEVERIA** trazer **causas conhecidas** e como distingui-las, e **o que não fazer** (ações que parecem óbvias e agravam). Porque: concentra a memória institucional do incidente anterior.
13. **DEVERIA** terminar com **pós-ação**: o que registrar, que ticket abrir, o que atualizar no documento. Porque: fecha o ciclo de manutenção.

### Qualidade dos passos

14. **DEVE** escrever cada passo como uma ação única, no imperativo, com o comando ou ação exata, o resultado esperado e o que fazer se o resultado for diferente. Porque: passo ambíguo ou sem verificação deixa o operador sem saber se avançou.
15. **DEVE** tornar passos de alteração **idempotentes** ou avisar explicitamente quando não são, e dizer se podem ser repetidos. Porque: sob estresse, operadores repetem passos sem saber se o anterior funcionou.
16. **DEVE** parametrizar com valores explícitos o escopo do alvo (qual instância, qual região, qual lote) e exigir confirmação do alvo antes de ação destrutiva. Porque: o erro clássico é agir no ambiente ou no conjunto errado.
17. **DEVE** indicar pré-requisitos (permissões, acessos, ferramentas) e como obtê-los fora do horário comercial, incluindo acesso de emergência. Porque: runbook que exige permissão que o plantonista não tem é inútil.
18. **DEVERIA** usar listas de verificação curtas nos pontos críticos: tipo "ler e executar" para sequências que precisam de ordem estrita e "executar e confirmar" para operadores experientes que agem de memória e conferem ao fim. Porque: listas funcionam quando são curtas e têm ponto de parada claro; listas longas viram ruído (ver nota minoritária).
19. **EVITAR** prosa longa, contexto histórico e explicações de design no corpo do runbook; mover para o guia de serviço e referenciar. Porque: o leitor está sob estresse e lê pouco.
20. **EVITAR** referenciar apenas a memória de quem escreveu ("peça ao fulano"). Porque: pessoas saem, dormem e estão fora de alcance.

### Armazenamento e acesso

21. **DEVE** guardar runbooks sob controle de versão, com revisão como qualquer mudança, e mantê-los acessíveis mesmo se a infraestrutura de produção, o provedor de identidade ou a plataforma interna estiver fora do ar (cópia offline ou em local independente). Porque: runbook inacessível durante a falha que descreve é inútil.
22. **DEVERIA** manter o runbook próximo do código do serviço, versionado junto, e mudá-lo no mesmo pedido de mudança que altera o comportamento descrito. Porque: aproxima a documentação da mudança e reduz a deriva.

### Manutenção e teste

23. **DEVE** atribuir dono e data de última verificação a cada runbook e revisar em cadência definida (por exemplo, trimestral) e após cada mudança relevante de arquitetura. Porque: runbooks envelhecem na velocidade em que a produção muda; em liberações diárias, o detalhe pode estar errado em dias.
24. **DEVE** exigir que quem atende o alerta corrija o runbook durante ou logo após o uso, e que o pós-incidente liste atualizações de runbook como ação. Porque: a pessoa com a informação nova é a que acabou de usar o documento. Ver [Postmortem](./21-postmortem-e-aprendizado-com-incidentes.md).
25. **DEVE** testar runbooks: execução por alguém que não os escreveu (teste de leitura), em ambiente de ensaio ou em exercício de falha, antes de depender deles; registrar o resultado e corrigir lacunas. Porque: lacunas só aparecem na execução.
26. **DEVERIA** treinar plantonistas novos com simulação de incidentes que usam os runbooks reais. Porque: reduz a dependência da documentação escrita e compartilha habilidades de depuração.
27. **DEVERIA** medir saúde da documentação: runbooks sem verificação há mais de N dias, alertas sem runbook, runbooks nunca usados, passos que falham na execução. Porque: sem métrica a manutenção só acontece depois do incidente.
28. **DEVERIA** remover ou arquivar runbooks de alertas e componentes que não existem mais. Porque: documento obsoleto dá falsa segurança, pior que a ausência.

### Do runbook à automação

29. **DEVE** tratar cada runbook como candidato a eliminação: a cada uso, perguntar se o passo pode ser automatizado, se o alerta pode virar ticket ou se a causa pode ser corrigida no sistema. Porque: runbook repetitivo é toil; ver [Toil](./22-toil.md).
30. **DEVERIA** subir a escada por degraus, não de uma vez: começar por roteiro assistido que apenas guia, trocar um passo por vez por ação real, e só então oferecer botão e, por último, disparo automático. Porque: reduz a barreira de entrada, mantém o procedimento funcional durante a evolução e forma uma biblioteca de passos reutilizáveis.
31. **DEVE** priorizar para automação procedimentos frequentes, bem compreendidos, determinísticos e de baixo raio de dano. Porque: automatizar procedimento raro ou mal entendido gera automação frágil e nunca testada.
32. **DEVE** versionar, testar e revisar a automação como software de produção, com dono explícito, e executá-la com frequência suficiente para detectar deterioração. Porque: automação raramente executada e mantida fora do sistema apodrece.
33. **EVITAR** que o dono da automação seja quem nunca a executa. Porque: sem sofrer a dor, o incentivo para mantê-la desaparece.

### Remediação automática: salvaguardas

34. **DEVE** exigir, antes de qualquer remediação automática, que a ação seja: limitada em escopo, idempotente, reversível ou de efeito conhecido, e precedida de verificação da condição de disparo. Porque: ação automática errada se repete na velocidade da máquina.
35. **DEVE** impor **limite de taxa e de raio de dano**: máximo de execuções por janela, máximo de alvos afetados por vez e por período (por exemplo, nunca mais que uma fração da frota), com parada ao atingir o teto. Porque: contém o erro de lógica ou de entrada.
36. **DEVE** tratar entrada vazia, ausente ou inesperada como "nenhum alvo" e abortar, nunca como "todos". Porque: conjuntos vazios interpretados como universais já apagaram frotas inteiras.
37. **DEVE** conferir mais de um sinal antes de agir sobre um estado "ausente" (por exemplo, "sem dados" não prova "sem recurso") e distinguir falha de coleta de falha do alvo. Porque: sinal implícito de segurança gera ação destrutiva sobre sistema saudável.
38. **DEVE** incluir **disjuntor da automação**: se a ação foi executada N vezes sem curar a condição, ou se a condição reaparece logo depois, parar, notificar um humano e não repetir indefinidamente. Porque: laços de reinício mascaram defeito e consomem capacidade.
39. **DEVE** ter **chave de desligamento** simples, documentada e acessível ao plantão, que suspende a remediação sem deploy. Porque: a primeira reação a automação em comportamento anômalo é pará-la.
40. **DEVE** registrar cada execução (gatilho, alvo, ação, resultado, horário) em trilha auditável, emitir métrica e notificar a equipe, mesmo quando a ação foi bem-sucedida. Porque: a automação que corrige em silêncio esconde a degradação e impede aprender com ela.
41. **DEVE** manter o alerta de causa ou sintoma ativo ou gerar ticket mesmo quando a remediação funciona, e acompanhar a taxa de disparo como indicador de defeito. Porque: a remediação não elimina o defeito; sem sinal, ninguém corrige a causa.
42. **DEVE** exigir confirmação humana para ações destrutivas, irreversíveis ou de grande raio de dano (apagar dados, remover capacidade, failover entre regiões). Porque: o custo do erro supera o ganho de velocidade. Ver [Intervenções manuais seguras](./23-intervencoes-manuais-seguras-em-producao.md).
43. **DEVE** garantir que a automação não concorra com humanos: bloqueio/trava de manutenção para que operador e automação não ajam ao mesmo tempo sobre o mesmo alvo, e modo de manutenção que a suspende. Porque: ações concorrentes produzem estados inconsistentes.
44. **DEVE** considerar a falha da própria automação (dependência indisponível, credencial expirada) e o que acontece quando a condição surge e a automação não roda: o runbook manual continua válido e testado. Porque: o humano é o fallback e o procedimento manual deve funcionar.
45. **DEVERIA** introduzir remediação em modo sombra ou "só notifica" primeiro, medir acertos e falsos disparos e só então habilitar a ação. Porque: valida a lógica de disparo sem risco.
46. **DEVERIA** limitar a remediação automática a ações que o sistema já deveria fazer sozinho por projeto (reiniciar processo travado, substituir instância não saudável, drenar nó), em vez de lógica de negócio. Porque: ações de infraestrutura têm efeitos mais previsíveis.

### Ironias e habilidade humana

47. **DEVE** manter a capacidade humana de executar manualmente o que foi automatizado: runbook manual atualizado, acesso de emergência e prática periódica (exercícios de execução manual, simulações). Porque: a automação falha nos casos difíceis, e é aí que o humano é chamado.
48. **DEVE** tornar visível o que a automação faz: painéis, logs legíveis, estado atual e histórico de ações, de modo que o operador saiba quais tarefas são da máquina e como ela as executa. Porque: sem modelo mental do que a automação fez, o humano não consegue diagnosticar quando ela falha.
49. **DEVERIA** monitorar a automação como qualquer serviço (taxa de sucesso, latência, filas, falhas silenciosas). Porque: "quem vigia os vigias" é a ironia central; automação sem monitoramento é falha latente.
50. **DEVERIA** evitar automação que mascara degradação gradual (compensa variação até o limite e só então falha de uma vez), alertando sobre a tendência e sobre o consumo da margem. Porque: a falha aparece já grande e sem sinal prévio.
51. **EVITAR** automatizar totalmente processo em que o custo de uma falha rápida é inaceitável e a resposta automática não é confiável; preferir projetar o sistema para desligar de forma segura ou degradar de modo visível. Porque: nenhum operador consegue reagir a tempo.

### Quando eliminar em vez de documentar

52. **DEVE** perguntar, antes de escrever um runbook, se o alerta deveria existir (sintoma de usuário? exige ação humana imediata? o sistema não pode agir sozinho?). Se não, eliminar, rebaixar a ticket ou automatizar. Porque: o melhor runbook é o que não precisa ser escrito.
53. **DEVE** abrir item de correção no sistema quando um runbook for acionado mais de algumas vezes com os mesmos passos, ou quando o passo é "reiniciar e ver se passa". Porque: o runbook documentou um defeito recorrente.
54. **DEVERIA** vincular cada disparo de alerta a um registro, e priorizar correções pelo número de disparos. Porque: dá base objetiva para a prioridade.

### Documentação operacional mínima de um serviço

55. **DEVE** entregar, antes de ir a produção, o pacote mínimo: guia de serviço, runbook por alerta, mapa de dependências, procedimentos de rollback, backup e restauração, contatos e caminho de escalonamento, e localização de painéis e logs. Porque: é o que permite a outra equipe operar o serviço. Ver [Revisão de prontidão para produção](./24-revisao-de-prontidao-para-producao.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Alerta acorda alguém | Runbook por alerta com impacto, verificação, mitigação, escalonamento e reversão | Se não exige ação humana imediata, eliminar ou virar ticket |
| O runbook é uma lista fixa de comandos executados sempre | Automatizar (subir a escada) | Manter como documento e anotar o que impede a automação |
| Procedimento é raro, mal entendido ou de alto risco | Documento mais roteiro assistido com confirmação humana | Se frequente e determinístico, botão ou automação |
| Passo ainda exige julgamento humano | Roteiro assistido: cada passo vira função, o julgamento fica como pausa | Se é só espera, automatizar a espera |
| Ação é segura, idempotente, limitada e reversível | Remediação automática com disjuntor, limite de taxa e notificação | Botão com confirmação humana |
| Ação é destrutiva, irreversível ou de grande raio de dano | Confirmação humana obrigatória; ver [Intervenções manuais seguras](./23-intervencoes-manuais-seguras-em-producao.md) | Nunca automatizar sem salvaguardas e ensaio |
| Remediação dispara com frequência crescente | Tratar como defeito: corrigir causa, manter ticket | Manter e acompanhar a taxa |
| Mesmo runbook acionado várias vezes no trimestre | Item de correção no sistema ou alerta preventivo | Revisar apenas a cadência |
| Serviço novo vai para produção | Pacote de documentação mínima e runbook por alerta como critério de entrada | Bloquear a liberação ou aceitar com risco registrado e prazo |
| Equipe de plantão é nova ou heterogênea | Passos explícitos e simulações | Entradas gerais com diagrama, se equipe experiente |
| Sistema consegue corrigir o estado por projeto | Mover a lógica para dentro do componente e retirar a automação externa | Manter automação externa com dono claro |
| Automação cobre quase tudo | Investir em exercícios manuais, visibilidade e treino | Aceitar degradação de habilidade apenas com procedimento manual testado |

> Nota (posição minoritária): runbooks passo a passo versus entradas gerais. Uma corrente defende entradas gerais e pouco detalhadas, mais estáveis, apoiadas em plantonistas bem treinados e em diagramas de arquitetura; outra defende passos exatos para reduzir variabilidade e tempo de reparo. A recomendação dominante aqui é: campos estruturados obrigatórios (impacto, verificação, mitigação, escalonamento, reversão) em todos, passos exatos para as mitigações seguras e conhecidas, e investigação aberta apenas quando não há procedimento. Registre quando o documento acumula informação além do combinado.

> Nota (posição minoritária): o guia de serviço como "manual para suporte de menor qualificação". Uma leitura mais exigente afirma que run book não substitui automação nem monitoramento, e que seu valor está no processo de descoberta conjunta entre desenvolvimento e operação mais do que no documento final; documentos estáticos geram a "falácia da documentação". A posição dominante concilia: produzir o documento, mas tratá-lo como produto vivo e automatizar as verificações sempre que possível.

> Nota (posição minoritária): comprimento de listas de verificação. A literatura de listas em áreas de alto risco recomenda listas curtas com pontos de parada claros (cerca de um minuto de leitura no ponto de uso). Isso é uma orientação de projeto de lista, não um limite medido para runbooks; runbooks longos devem ser quebrados em seções com critério de entrada.

## Checklist

**Ao planejar**

- [ ] Cada alerta que acorda alguém tem runbook previsto, com dono, e o alerta não vai a produção sem ele.
- [ ] Antes do runbook, o alerta foi questionado: é sintoma de usuário, exige ação humana imediata e o sistema não pode agir sozinho?
- [ ] Guia de serviço com o mínimo operacional definido (dono, dependências, saúde, painéis, logs, escalar, reiniciar, rollback, backup, acesso, contatos).
- [ ] Runbooks versionados, com revisão por pares, acessíveis mesmo com a produção fora do ar.
- [ ] Acesso de emergência definido e testado para o plantão.
- [ ] Cada procedimento classificado na escada de automação, com meta e critério para subir um degrau.
- [ ] Para toda remediação automática planejada: escopo, limite de taxa, raio de dano, disjuntor, chave de desligamento, trilha de auditoria, notificação e alerta residual.
- [ ] Plano de modo sombra para a remediação antes de ativá-la.
- [ ] Exercício de execução manual do que será automatizado, com cadência definida.

**Ao revisar**

- [ ] Runbook abre com sintoma, gravidade, impacto, dono e data de verificação.
- [ ] Seções presentes: verificação, mitigação ordenada por risco, escalonamento com critério, reversão.
- [ ] Cada passo tem ação exata, resultado esperado e ramo de falha; passos de alteração são idempotentes ou avisam que não são.
- [ ] Alvo parametrizado e conferido antes de ação destrutiva.
- [ ] Alguém que não escreveu o runbook executou o teste de leitura e as lacunas foram corrigidas.
- [ ] O link do alerta chega direto ao runbook.
- [ ] Documento sem verificação recente, de alerta que não existe mais ou nunca usado foi atualizado ou removido.
- [ ] Runbooks acionados com frequência geraram item de correção no sistema.
- [ ] A remediação trata entrada vazia como "nenhum alvo", confere mais de um sinal e tem teto de ações.
- [ ] A remediação gera log, métrica e notificação mesmo quando funciona, e o alerta ou ticket residual permanece.
- [ ] O procedimento manual correspondente continua válido e testado.
- [ ] A automação tem dono que a executa, testes, monitoramento e execução frequente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Alerta dispara e o runbook é "investigar" ou não existe | Escrever runbook com sintoma, impacto, verificação e mitigação; se não há ação, remover o alerta |
| Runbook com 40 passos de prosa, sem resultado esperado | Dividir, reduzir a passos únicos com verificação e mover contexto para o guia de serviço |
| Comandos copiados de incidente antigo, nunca testados | Teste de leitura e execução em ensaio; registrar data da verificação |
| Runbook em wiki que depende da infraestrutura que caiu | Cópia offline ou em local independente, versionada |
| Runbook cita pessoa em vez de função ou canal | Trocar por função, escala e canal |
| "Reinicie e veja se passa" se repete toda semana | Abrir item de correção da causa; automatizar o reinício apenas como paliativo com limite e ticket |
| Script de remediação mantido no diretório de uma pessoa | Colocá-lo sob o time dono do serviço, com testes e revisão |
| Remediação automática sem teto de execuções | Limite de taxa, raio de dano e disjuntor |
| Lista de alvos vazia vira "todos" | Tratar vazio como erro e abortar; validar tamanho e proporção do conjunto |
| Remediação age porque "sem dados" foi lido como "sem recurso" | Exigir segundo sinal e distinguir falha de coleta |
| Automação corrige em silêncio e ninguém sabe | Log, métrica e notificação em cada execução e acompanhamento da taxa |
| Plantão não sabe o que a automação faz | Painel do estado e do histórico da automação; treino |
| Tudo automatizado e ninguém sabe operar sem a ferramenta | Exercícios manuais periódicos e runbook manual atualizado |
| Automação e operador agem ao mesmo tempo no mesmo alvo | Trava de manutenção e modo de manutenção |
| Automação raramente executada, falha no dia em que é necessária | Executar com frequência, em ensaio, ou rebaixar para roteiro assistido |
| Escrever o runbook em vez de decidir se o alerta deve existir | Passar pelas perguntas de [Princípios de alertas](./13-principios-de-alertas.md) antes |
| Quem recebe as páginas não mantém o runbook, quem mantém não recebe | Alinhar a posse do runbook, do alerta e da automação à equipe de plantão |
| Documentação só atualizada depois de auditoria | Atualização no uso e no pós-incidente; métrica de documentos vencidos |

## Exemplo agnóstico

Runbook por alerta, em estrutura neutra:

```
RUNBOOK  alerta: fila_de_pedidos_acumulando
dono: time-pedidos   verificado_em: 2026-11-20   gravidade: pagina
condicao: idade_da_mensagem_mais_antiga > 10 min por 5 min

IMPACTO
  Pedidos confirmados não chegam ao faturamento. Clientes veem "processando".

VERIFICAR
  1. Conferir mudança recente: lista_de_mudancas(servico=pedidos, ultimas=2h).
     Se há mudança e a versão anterior lê os dados atuais, vá a REVERTER antes de qualquer outro passo.
  2. Abrir painel "pedidos-fila". Esperado: consumidores_ativos >= 3.
     Se 0, vá a MITIGAR.A. Se 1 ou 2, MITIGAR.A só para os parados. Se >= 3, MITIGAR.B.
     Se o painel não mostra valor, a coleta falhou: conferir a lista de processos na plataforma.

MITIGAR (do menos para o mais invasivo)
  A. Consumidores parados:
     reiniciar_consumidores(servico=pedidos, lote=1 de cada vez)   # idempotente
     esperado: consumidores_ativos volta a >= 3 em 2 min
     se não: escalar
  B. Consumidores ativos, mas lentos:
     aumentar_capacidade(servico=pedidos, para=2x)                  # reversível
     esperado: idade_da_mensagem_mais_antiga cai em 10 min
  C. Mensagem venenosa (mesma mensagem falha repetidamente):
     mover_para_fila_morta(mensagem_id=<id do log>)                 # reversível
     NÃO apagar a mensagem.

REVERTER
  reverter_ultima_liberacao(servico=pedidos)
  desfazer A: nada a fazer. desfazer B: aumentar_capacidade(para=1x).
  desfazer C: reenfileirar(mensagem_id=<id>) depois da correção.

ESCALAR
  Sem melhora em 15 min, ou impacto em > 1% dos pedidos: acionar plantão_de_faturamento
  com: horario_de_inicio, idade_atual, passos_ja_executados.

POS-ACAO
  Registrar no ticket do alerta. Atualizar este runbook se um passo falhou.
  Se for a 3a vez no trimestre com o mesmo passo, abrir item de correção do sistema.
```

Roteiro assistido (degrau 3), que se transforma em ação passo a passo:

```
passos = [ConferirMudancaRecente, ConferirConsumidores, ReiniciarConsumidores, ConfirmarRecuperacao]
contexto = {}
para passo em passos:
    passo.executar(contexto)

classe ReiniciarConsumidores:
    executar(ctx):
        mostrar("Reinicie os consumidores, um por vez. Alvo: " + ctx.servico)
        esperar_confirmacao_do_operador()
        # evolução: trocar as 2 linhas acima por
        #   confirmar_alvo(ctx.servico); reiniciar_um_por_vez(ctx.servico)
```

Remediação automática com salvaguardas:

```
quando alerta "consumidor_travado" ativo por 5 min:
    se nao adquirir_trava(servico, expira=5min): encerrar("execução em curso")   # novo disparo não entra em paralelo
    resultado = "interrompida"               # parar(motivo) grava resultado = motivo e vai ao finalmente
    tentar:
        alvos = consumidores_sem_progresso()  # só com sinal presente; série ausente = desconhecido, não travado
        se alvos esta vazio:                  parar("nenhum alvo")     # vazio nunca vira "todos"
        se tamanho(alvos) > maximo(1, 10% da frota): escalar_para_humano(); parar("acima do teto")
        para cada alvo em alvos, um por vez:
            # tudo é relido a cada alvo: a chave acionada no meio interrompe
            se chave_de_desligamento ativa ou ilegivel
               ou em_modo_de_manutencao(servico):              parar("suspensa")
            se nao renovar_trava(servico):                     parar("trava perdida")
            se ativos_fora(alvo) < MINIMO_ATIVOS ou desconhecido:
                                                               escalar_para_humano(); parar("piso")
            se reinicios_na_ultima_hora(servico) >= 3 ou desconhecido:
                                                               escalar_para_humano(); parar("disjuntor")
                 # contagem lida da trilha de auditoria durável: sobrevive à queda do executor
            se nao registrar_auditoria(gatilho, alvo, acao="reiniciar"): parar("sem trilha")
            reiniciar(alvo)                    # idempotente
            se nao saudavel(alvo, em=2min):    escalar_para_humano(); parar("não recuperou")
        resultado = "concluida"
    finalmente:                                # também quando parou no meio
        emitir_metrica("remediacao.execucoes", servico, resultado)
        notificar(equipe, resumo, resultado)
        manter_ticket_aberto(servico, motivo="consumidor_travado")   # o defeito segue de pé
        liberar_trava_se_ainda_dona(servico)   # expirada e tomada por outra execução: não soltar
# executor morto no meio: a trava expira e o próximo disparo reavalia os alvos do zero
# frota de 3 com um travado: teto 1, MINIMO_ATIVOS = 2, a remediação age
```

## Referências

**Livros**

- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy (orgs.), *Site Reliability Engineering*, cap. 7 "The Evolution of Automation at Google" — https://sre.google/sre-book/automation-at-google/ — embasa: valor da automação (consistência, plataforma, reparos mais rápidos), escada do operador manual ao sistema autônomo, perda de habilidade, automação frágil por falta de uso, caso de remoção em massa por conjunto vazio interpretado como "todos", automação do failover do banco de anúncios.
- Betsy Beyer, Niall Richard Murphy, David K. Rensin, Kent Kawahara, Stephen Thorne (orgs.), *The Site Reliability Workbook*, cap. 8 "On-Call" — https://sre.google/workbook/on-call/ — embasa: entrada de playbook para cada alerta, alerta acionável, controvérsia entre entradas gerais e passos exatos, atualização no plantão, redução da necessidade de playbooks por automação, mitigação rápida, correção sistêmica e vínculo entre alerta e registro.
- Betsy Beyer et al. (orgs.), *Site Reliability Engineering*, cap. 5 "Eliminating Toil" — https://sre.google/sre-book/eliminating-toil/ — embasa: toil como trabalho manual, repetitivo e sem valor duradouro; executar um script ainda conta como toil.
- Matthew Skelton, Alex Moore, Rob Thatcher, *Team Guide to Software Operability*, cap. 3 "Use Run Book collaboration to increase operability and prevent operational issues" — https://leanpub.com/read/SoftwareOperability/chapter-run-book-collaboration — embasa: guia de serviço como processo de descoberta, seções típicas, colaboração entre desenvolvimento e operação, falácia da documentação, automação das verificações.
- Atul Gawande, *The Checklist Manifesto* (não aberto: citado por conhecimento consolidado; capítulos sobre tipos de lista e pontos de parada) — embasa: listas curtas, com ponto de parada, tipos "ler e executar" e "executar e confirmar". Regra confirmada em fonte aberta apenas indiretamente por resumo do livro nos resultados de busca; tratar como orientação e não como medição.

**Artigos/papers**

- Lisanne Bainbridge, "Ironies of Automation", *Automatica* 19(6), 1983, pp. 775-779 — resumo detalhado aberto em https://blog.acolyer.org/2020/01/08/ironies-of-automation/ (o PDF original em https://gwern.net/doc/sociology/technology/1983-bainbridge.pdf foi aberto, mas o texto não pôde ser extraído) — embasa: degradação de habilidade, limites da vigilância, humano como fallback nos casos mais difíceis, alarmes que precisam ser monitorados, automação que mascara degradação gradual, treino e visibilidade do que a automação faz.

**Blogs**

- Dan Slimmon, "Do-nothing scripting: the key to gradual automation" — https://blog.danslimmon.com/2019/07/15/do-nothing-scripting-the-key-to-gradual-automation/ — embasa: roteiro assistido que apresenta cada passo e aguarda confirmação, substituição passo a passo por ação real, biblioteca de passos reutilizáveis.

**Sites/guias de referência**

- PagerDuty, Incident Response Guide (índice, com seção de auto-remediação) — https://docs.pagerduty.com/ops-guides/incident-response-guide e https://docs.pagerduty.com/ops-guides/auto-remediation — embasa: objetivo de reduzir incidentes que exigem intervenção humana, automação gradual e manutenção contínua; a página é breve e não detalha salvaguardas, que aqui vêm das demais fontes.
