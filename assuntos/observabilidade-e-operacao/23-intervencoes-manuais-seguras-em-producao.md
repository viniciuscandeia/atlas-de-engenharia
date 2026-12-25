---
assunto: observabilidade-e-operacao
topico: intervencoes-manuais-seguras-em-producao
resumo: "Como agir à mão sobre um sistema vivo sem causar o próximo incidente: ferramentas com salvaguardas, raio de impacto limitado, revisão por segunda pessoa, acesso emergencial auditado, correção de dados, controles de parada e registro das ações como evento observável."
quando_ler: "ao projetar uma ferramenta administrativa, um comando de operação, um procedimento de correção de dados, um acesso emergencial ou os botões de parada de um sistema novo, e ao escrever runbooks que mexem em produção"
relacionados: [observabilidade-e-operacao/03-logs-estruturados, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/17-on-call, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/19-runbooks-e-automacao-operacional, observabilidade-e-operacao/20-debugging-em-producao, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, observabilidade-e-operacao/22-toil, observabilidade-e-operacao/24-revisao-de-prontidao-para-producao, entrega-continua, identidade-e-acesso, banco-de-dados]
---
# Intervenções manuais seguras em produção

## Conceitos

**Intervenção manual**: qualquer ação de um humano sobre o sistema vivo que não passa pelo caminho normal de entrega (pipeline com revisão, testes e implantação progressiva). Exemplos: comando de remoção de capacidade, reinício em massa, edição direta de dados, alteração de parâmetro em tempo real, concessão de acesso emergencial, execução de script avulso.

**Por que existe um tópico próprio**: a maior parte das interrupções vem de mudanças em um sistema em operação, não de falhas espontâneas. Intervenções manuais são as mudanças com menos proteção: não têm canary, não têm teste, são feitas sob pressão, muitas vezes durante um incidente, e o executor é o ponto único de falha. Os incidentes históricos de "erro de operador" repetem o mesmo padrão: um comando legítimo, seguido de um parâmetro errado, um alvo errado, um filtro vazio interpretado como "todos" ou um ambiente errado, e uma ferramenta que executou sem questionar.

**Modelo mental central**: erro humano é sintoma de um sistema que permitiu o erro, não causa-raiz. A pessoa agiu de boa-fé com a informação que tinha. A correção de engenharia é tornar o erro difícil (salvaguardas), pequeno (raio de impacto limitado), visível (registro e observabilidade) e reversível (desfazer, recuperação testada). Tornar o erro apenas "menos provável" por atenção ou treinamento não escala.

**Ironia da automação**: quanto mais se automatiza, mais a intervenção humana vira exceção rara, difícil e feita com menos prática. O operador herda justamente os casos que a automação não resolve, e as habilidades se degradam sem uso. Consequência de projeto: ferramentas e procedimentos de exceção precisam ser mais guiados, mais simples de usar corretamente e exercitados de propósito (ensaios), porque ninguém os usa todo dia.

**Vocabulário**

- **Raio de impacto (blast radius)**: o máximo de usuários, dados ou capacidade afetado se a ação sair errada.
- **Dry-run (simulação)**: execução que calcula e mostra o efeito sem aplicá-lo.
- **Acesso emergencial (break-glass)**: mecanismo para contornar controles normais em emergência, com uso raro, restrito, monitorado e revisado depois.
- **Autorização multipartes**: ação de risco só executa com aprovação explícita de segunda pessoa sobre uma operação específica.
- **Botão de parada (kill switch)**: controle operacional projetado de antemão para desligar, desviar, drenar ou limitar um comportamento sem implantar código.
- **Congelamento de mudanças (change freeze)**: período em que mudanças não urgentes são bloqueadas.

## Regras

### Salvaguardas de toda ferramenta operacional

1. **DEVE** tornar toda ação destrutiva ou de escala (remover, reiniciar, drenar, apagar, revogar, reprocessar) executável em modo de simulação, e o **modo de simulação DEVE ser o padrão**; aplicar de verdade exige opção explícita. Porque: o operador não precisa lembrar de pedir segurança, só de escolher perigo conscientemente.
2. **DEVE** mostrar, antes de aplicar, o alvo resolvido e a contagem: "vai afetar N hosts de M (X%) em tal ambiente", com a lista ou uma amostra. Porque: o erro de parâmetro só é percebido quando o efeito concreto é mostrado.
3. **DEVE** pedir confirmação proporcional ao risco, e a confirmação **DEVE** exigir digitar algo específico da ação (nome do ambiente, número de alvos), não um "s/n" genérico. Porque: confirmação de um toque vira reflexo e deixa de proteger.
4. **DEVE** impor limite de alcance por invocação: teto absoluto e teto relativo de alvos (por exemplo, no máximo uma fração pequena da frota ou do conjunto de dados), com sobrescrita separada, nominal e registrada. Porque: um parâmetro errado por um fator de dez ou cem é o modo de falha mais documentado.
5. **DEVE** impor um piso de capacidade: recusar qualquer remoção que leve um componente abaixo do mínimo necessário para operar, independente do que o operador pediu. Porque: o sistema conhece seu mínimo; o operador no meio de um incidente não.
6. **DEVE** impor limite de velocidade: operações em lote avançam em ritmo máximo definido, com pausa para verificar saúde entre lotes e interrupção automática quando um sinal de saúde piorar. Porque: remoção lenta transforma um erro catastrófico em um erro recuperável e dá tempo de alguém perceber e abortar.
7. **DEVE** rejeitar entradas que tornam o filtro vazio, ausente ou ambíguo. Filtro vazio **NÃO PODE** significar "todos"; ausência de resultado ao resolver alvos **DEVE** ser erro, não "nenhum filtro". Porque: "zero às vezes significa tudo" já derrubou frotas inteiras.
8. **DEVE** exigir identificação inequívoca do ambiente e do alvo na própria ferramenta: o ambiente é parâmetro obrigatório, sem valor padrão que aponte para produção, e o prompt, a barra de título ou a saída **DEVEM** mostrar o ambiente em cor e texto distintos. Porque: erros de "estava no servidor errado" e "ambiente padrão" são recorrentes.
9. **DEVE** tornar ações idempotentes ou, quando não puderem ser, informar claramente o que acontece se forem repetidas ou interrompidas pela metade. Porque: operadores reexecutam comandos após timeouts.
10. **DEVE** permitir interrupção segura (abort) de operações longas e deixar o sistema em estado consistente documentado. Porque: de nada adianta perceber o erro no minuto dois se a ferramenta só para no minuto quarenta.
11. **DEVERIA** oferecer reversão (desfazer) como operação de primeira classe quando o efeito for reversível, e declarar de forma explícita quando não for. Porque: reverter costuma mitigar mais rápido que consertar à frente.
12. **DEVERIA** preferir ferramentas de alto nível, nomeadas pela intenção ("retirar nó do serviço"), a comandos genéricos de baixo nível (remover arquivos, matar processos) para operações recorrentes. Porque: a ferramenta de intenção carrega as salvaguardas; o comando genérico não.
13. **DEVERIA** auditar periodicamente todas as ferramentas operacionais com a mesma lista de salvaguardas depois de cada incidente de comando. Porque: o mesmo defeito costuma existir em várias ferramentas irmãs.
14. **EVITAR** apelidos que "adoçam" comandos perigosos como defesa principal. Porque: protegem só contra poucos erros e dão falsa sensação de segurança; a defesa real é recuperação testada.

### Limitar o raio de impacto

15. **DEVE** partir de mudanças pequenas e progressivas: um alvo, depois uma fração pequena, depois a maioria, observando um sinal de saúde entre etapas. Isso vale também para intervenção manual, não só para implantação. Porque: o erro encontrado na primeira etapa custa uma fração do erro encontrado no final.
16. **DEVE** particionar o sistema em células, zonas ou partições independentes e tratar a célula como a unidade máxima de uma ação manual por vez. Porque: um comando errado deve derrubar uma célula, não o serviço. Particionar é a defesa estrutural; os limites da ferramenta são a defesa operacional.
17. **DEVE** executar a ação primeiro sobre o escopo de menor valor (ambiente de teste, tenant interno, partição menos crítica) quando existir equivalente representativo. Porque: o ensaio com dados e topologia reais pega erros que o dry-run não vê.
18. **DEVE** definir condição de parada antes de começar: qual sinal, em qual limite, faz abortar e reverter. Porque: no meio do incidente, o julgamento "está piorando?" é o primeiro a falhar.
19. **DEVERIA** ter o plano de reversão testado antes de executar a mudança arriscada. Porque: reversões nunca ensaiadas falham quando mais se precisa delas e prolongam a interrupção.
20. **EVITAR** ações em escala feitas por uma única pessoa, de uma só vez, sem observar. Porque: velocidade humana de digitação é maior que velocidade humana de percepção.

### Revisão por segunda pessoa

21. **DEVE** exigir segunda pessoa para ações de alto risco ou irreversíveis (apagar dados, remover capacidade acima de um limiar, alterar controle de acesso, correção de dados em produção). Porque: dois pares de olhos reduzem erro de digitação e de entendimento.
22. **DEVE** fazer o revisor aprovar a operação concreta (comando resolvido, alvos, parâmetros, resultado do dry-run), não uma descrição genérica do plano. Porque: aprovar "o plano" não pega o parâmetro errado.
23. **DEVE** garantir que a aprovação possa ser negada na prática e que o aprovador tenha o contexto necessário (quem, o quê, em quais alvos). Porque: aprovação de carimbo é teatro.
24. **DEVERIA** reduzir a pressão social de negar: permitir escalonamento da aprovação depois do fato e auditar uma amostra das aprovações de forma independente. Porque: o revisor que teme atrapalhar aprova por reflexo.
25. **DEVERIA** usar o mesmo mecanismo para emergências, mas com revisão síncrona e rápida (par ao lado, em chamada), em vez de abolir a revisão. Porque: emergência é o momento de maior risco de erro, não o de menor.
26. **EVITAR** o par que só observa passivamente. O segundo participante lê o comando em voz alta ou na tela compartilhada e confirma alvo e ambiente antes do Enter. Porque: a revisão precisa acontecer antes da execução.

### Acesso emergencial com registro

27. **DEVE** existir um caminho de acesso emergencial projetado de antemão, restrito a poucos papéis responsáveis pelo serviço, com uso raro e monitorado de perto. Porque: se não existir, as pessoas improvisam contornos sem registro ou ficam paradas durante o incidente.
28. **DEVE** registrar cada uso com identidade, horário, justificativa estruturada (número do incidente, ticket ou caso) e ações executadas, em armazenamento à prova de adulteração. Porque: o uso sem justificativa verificável não é auditável; justificativas genéricas ("precisava de acesso") são sinal de alerta.
29. **DEVE** notificar de modo imediato e visível (canal da equipe, plantão de segurança) cada uso do acesso emergencial. Porque: uso raro e visível mantém a prática honesta.
30. **DEVE** testar o mecanismo regularmente, inclusive em exercício com a equipe de plantão. Porque: acesso emergencial que nunca foi usado costuma não funcionar no dia em que for necessário, e depende de ferramentas alternativas que ninguém lembra de manusear.
31. **DEVE** revisar todo uso depois do fato, diagnosticar por que o caminho normal não bastava e corrigir a causa. Porque: uso frequente indica que o caminho normal está quebrado; o objetivo é que o acesso emergencial seja raro.
32. **DEVERIA** registrar ações de granularidade fina ("publicou configuração com hash X"), e não só a sessão interativa; gravação de terminal é fraca porque pode ser contornada abrindo um editor ou subshell. Porque: o registro precisa dizer o que foi feito, não só que alguém entrou.
33. **DEVERIA** mediar ações administrativas sem controle granular por um ponto intermediário monitorado (proxy administrativo) que bloqueia ações perigosas, limita a taxa e grava detalhes. Porque: concentra salvaguardas e registro em um lugar. Modelo de acesso em si: ver [identidade-e-acesso](../identidade-e-acesso/).
34. **DEVERIA** expirar automaticamente o acesso elevado concedido em emergência. Porque: privilégio esquecido é risco permanente.

### Correções de dados em produção

35. **DEVE** tratar correção manual de dado como mudança de código: script versionado, revisado por segunda pessoa, testado em cópia de dados representativa, com plano de reversão. Porque: um comando de atualização sem filtro correto altera tudo, e o dado perdido não volta por reimplantação. Mecânica de migração e backfill: ver [banco-de-dados](../banco-de-dados/INDICE.md).
36. **DEVE** executar primeiro como leitura: a consulta de seleção com o mesmo filtro, a contagem de linhas esperada e uma amostra, conferidas com a expectativa antes de trocar para a escrita. Porque: a divergência entre "esperava 12 linhas" e "o filtro pegou 12 mil" é o aviso mais barato disponível.
37. **DEVE** capturar o estado anterior das linhas afetadas (cópia, tabela de salvamento, registro de valores antigos) **na mesma transação da mudança**, com as linhas bloqueadas, junto com o valor novo gravado. Porque: o que torna a correção reversível é o valor antigo guardado; salvo antes da transação, ele pode já não ser o anterior. A reversão só restaura a linha cujo valor atual ainda é o gravado pela correção: escrita posterior legítima não se sobrescreve.
38. **DEVE** usar transação com verificação da contagem afetada antes de confirmar; se a contagem divergir do esperado, desfazer. Em massa, a transação e a contagem são **por lote**, e a soma é conferida ao fim. Porque: dá um ponto de arrependimento explícito dentro da própria operação.
39. **DEVE** limitar o tamanho do lote e o ritmo de escrita, com pausas **entre transações**, nunca dentro de uma, conforme a saúde do banco e réplicas. Porque: uma correção em massa pode causar a próxima indisponibilidade por carga ou atraso de replicação, e pausa com transação aberta segura os bloqueios de todas as linhas já alteradas.
40. **DEVE** garantir backup recente restaurável antes da correção e saber o tempo de restauração. Porque: backup que nunca foi restaurado em teste não é backup; falhas silenciosas de rotina de backup já deixaram equipes sem recuperação quando precisaram.
41. **DEVE** rodar a correção sob conta com privilégio mínimo para aquela tarefa e a partir de ambiente identificado, não de console genérico com acesso total. Porque: reduz o que um erro pode atingir.
42. **DEVERIA** preferir corrigir pela aplicação (caminho que respeita regras de negócio, eventos e auditoria) a editar tabelas diretamente. Porque: edição direta contorna invariantes, caches, eventos derivados e trilhas de auditoria.
43. **DEVERIA** repetir a correção que se tornar recorrente como funcionalidade operacional com salvaguardas, em vez de script avulso. Porque: o que acontece duas vezes vai acontecer de novo; ver [22-toil](./22-toil.md).
44. **EVITAR** colar comandos de dados em console interativo de produção feito sob pressão. Prefira arquivo de script revisado. Porque: console interativo não deixa rastro revisável e um enter acidental executa.
45. **EVITAR** corrigir dado sem entender e corrigir a causa que o corrompeu. Porque: do contrário a corrupção volta e a correção vira rotina.

### Controles operacionais projetados de antemão

46. **DEVE** projetar, antes do lançamento, controles para desligar ou degradar funcionalidades não essenciais, desviar ou drenar tráfego de uma célula ou instância, limitar taxa ou concorrência por cliente, pausar consumo de filas e jobs e entrar em modo somente leitura. Porque: no incidente, a ação mais valiosa costuma ser reduzir carga ou isolar a falha, e isso não se constrói durante a falha. Técnica de feature flag: ver [entrega-continua](../entrega-continua/); mecanismo de configuração em tempo de execução: ver [infraestrutura-e-runtime](../infraestrutura-e-runtime/).
47. **DEVE** garantir que cada botão de parada tenha: dono, documentação do efeito esperado, estado visível (ligado, desligado, desde quando, por quem) e caminho de retorno. Porque: botão sem estado visível vira causa de incidente semanas depois ("quem desligou isso?").
48. **DEVE** garantir que o botão funcione quando o sistema está degradado: sem depender da própria funcionalidade que se quer desligar, com padrão seguro quando o armazenamento de controle estiver inacessível, e com acesso alternativo (linha de comando, caminho fora de banda) ensaiado. Porque: controles dependentes do componente em falha ficam inalcançáveis justamente quando necessários.
49. **DEVE** exercitar os controles em ensaios regulares (dia de simulação, ensaio de falha), porque controle não exercitado apodrece. Porque: o que se descobre quebrado durante o incidente prolonga o incidente.
50. **DEVERIA** ter efeito graduado (desligar tudo, desligar para um percentual, desligar para um segmento) e não apenas liga/desliga total. Porque: permite agir cedo com custo menor.
51. **DEVERIA** definir, por controle, quem pode acioná-lo sem pedir permissão (por exemplo, o plantão), e descrever o gatilho no runbook. Porque: em incidente a hesitação por falta de autoridade custa minutos. Ver [19-runbooks-e-automacao-operacional](./19-runbooks-e-automacao-operacional.md).
52. **EVITAR** controles que não podem ser desfeitos sem reimplantação. Porque: a reversão do controle deve ser tão rápida quanto o acionamento.

### Registro de ações manuais como evento observável

53. **DEVE** emitir toda ação manual como evento estruturado e correlacionável: quem, quando, o quê (comando resolvido), alvos, parâmetros, motivo (identificador de incidente ou ticket), resultado e identificador de correlação. Porque: a primeira pergunta do diagnóstico é "o que mudou?", e a ação manual é a resposta mais omitida. Ver [03-logs-estruturados](./03-logs-estruturados.md).
54. **DEVE** publicar esses eventos em um local onde o diagnóstico já olha: marcadores nos painéis, linha do tempo de mudanças ao lado dos gráficos, canal do incidente. Porque: o evento que só existe em log distante não ajuda quem olha o gráfico. Ver [10-dashboards-e-visualizacao-operacional](./10-dashboards-e-visualizacao-operacional.md).
55. **DEVE** fazer a própria ferramenta registrar a ação, de forma automática e antes de executar (intenção) e ao terminar (resultado). Porque: registro manual por humano é esquecido justamente no momento de correria.
56. **DEVE** alimentar a linha do tempo do incidente com as ações manuais, para o postmortem poder reconstruir sequência e efeito. Ver [18-gestao-de-incidentes](./18-gestao-de-incidentes.md) e [21-postmortem-e-aprendizado-com-incidentes](./21-postmortem-e-aprendizado-com-incidentes.md).
57. **DEVERIA** correlacionar o início de degradação detectada por alerta com a última mudança, manual ou automática, no mesmo escopo. Porque: acelera a hipótese "foi a mudança" e a reversão. Ver [20-debugging-em-producao](./20-debugging-em-producao.md).
58. **DEVERIA** gravar o estado antes e depois (hash de configuração, contagem de capacidade, versão) em vez de só o comando. Porque: o comando diz a intenção; o estado diz o efeito.

### Congelamentos e janelas de mudança

59. **DEVE** definir janelas em que mudanças manuais de risco são permitidas, evitando horários sem gente disponível para reagir (madrugadas, fins de semana, véspera de feriado, fim de expediente de sexta) e períodos de pico de negócio. Porque: um erro pequeno vira longo se ninguém está presente para tratar.
60. **DEVE** bloquear mudanças não urgentes durante alarme ativo ou incidente em andamento, com sobrescrita registrada para o próprio reparo. Porque: duas mudanças simultâneas tornam a causa indeterminada.
61. **DEVERIA** declarar congelamento nos períodos críticos conhecidos de negócio, com procedimento de exceção claro (aprovador, justificativa). Porque: o congelamento rígido sem exceção é contornado de modo informal e sem registro.
62. **DEVERIA** manter calendário público de mudanças operacionais planejadas. Porque: reduz colisões e ajuda o diagnóstico.
63. **EVITAR** tratar o congelamento como substituto de segurança de mudança. Porque: acumular mudanças para depois do congelamento cria lotes grandes e arriscados; a defesa é mudança pequena e segura sempre.

### Cultura e aprendizado

64. **DEVE** conduzir a revisão de incidentes de comando sem culpa individual e perguntar por que o sistema permitiu, não quem digitou. Porque: culpar esconde relatos e não corrige a ferramenta.
65. **DEVE** converter cada incidente causado por ação manual em mudança de ferramenta ou processo (salvaguarda adicionada, piso de capacidade, limite de velocidade, auditoria das ferramentas irmãs). Porque: a lição só protege se entrar no software.
66. **DEVERIA** manter a habilidade do operador por ensaios (jogos de simulação, exercícios de recuperação) para procedimentos raros, já que a automação reduz a prática. Porque: operador sem prática diante de procedimento raro é o cenário típico de falha.
67. **DEVERIA** manter procedimentos documentados para emergências, porque seguir um roteiro preparado recupera bem mais rápido do que improvisar. Ver [19-runbooks-e-automacao-operacional](./19-runbooks-e-automacao-operacional.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A ação é destrutiva, de escala ou irreversível | Dry-run padrão, alvo e contagem exibidos, limite de alcance, segunda pessoa | Se é leitura ou reversível e de alcance mínimo, uma pessoa basta, com registro |
| A ação afeta vários alvos | Lotes pequenos, ritmo limitado, verificação de saúde entre lotes, condição de parada | Um alvo apenas: execute, verifique, siga |
| O operador pede remover capacidade abaixo do piso | Recusar na ferramenta; sobrescrita só nominal, com aprovação e registro | Dentro do piso: prosseguir com limite de velocidade |
| O filtro resolve para vazio ou para o conjunto inteiro | Abortar e exigir confirmação explícita do escopo | Se o resultado é a contagem esperada, prosseguir |
| Precisa corrigir dado em produção | Script revisado, leitura primeiro, estado anterior salvo na mesma transação, contagem verificada; em massa, uma transação por lote, retomável | Se há caminho pela aplicação, use-o em vez de editar tabelas |
| O caminho normal está indisponível e há incidente | Acesso emergencial com justificativa estruturada, par ao lado, alerta à equipe, revisão depois | Se não há incidente, não use acesso emergencial: use o caminho normal e a fila de pedidos |
| É preciso reduzir carga ou isolar uma falha agora | Acionar o botão de parada projetado (graduado, com dono e estado visível) | Sem botão: registre a lacuna como ação do postmortem e escale; evite improvisar edição de código em produção |
| Há incidente ou alarme ativo | Congelar mudanças não relacionadas à mitigação | Sem alarme: seguir a janela normal de mudança |
| A mudança "parece de baixo risco" | Aplicar as mesmas salvaguardas, porque risco percebido não é risco medido | Nenhuma exceção por percepção; só por política escrita |
| O mesmo comando manual é executado várias vezes | Transformar em funcionalidade operacional com salvaguardas ([22-toil](./22-toil.md)) | Ocasional: manter como runbook revisado |
| O acesso emergencial é usado com frequência | Tratar como defeito do caminho normal e corrigir a causa | Uso raro e revisado: manter |

> Nota (posição minoritária): parte dos profissionais defende que o investimento deve ir quase todo em recuperação rápida (backups testados, reversão, restauração) e não em barreiras de prevenção, pois "atrito" demais empurra operadores a contornar a ferramenta. A posição dominante, adotada aqui, é combinar as duas: salvaguardas leves e padrão na ferramenta mais recuperação testada. Há consenso em que apelidos e avisos que dependem de atenção são a camada mais fraca, e que recuperação nunca testada não conta.

> Nota (posição minoritária): a autorização por segunda pessoa para toda ação pode gerar fadiga de aprovação e aprovação por carimbo. A prática dominante é exigi-la só para ações de risco e aprovar a operação concreta, com amostragem de auditoria independente.

## Checklist

**Ao planejar**

- [ ] Listei as ações manuais possíveis (comandos, scripts, edição de dados, acessos) e classifiquei por risco e reversibilidade.
- [ ] Cada ferramenta destrutiva tem dry-run padrão, alvo resolvido exibido, contagem, confirmação específica, limite de alcance, piso de capacidade e limite de velocidade.
- [ ] Filtro vazio ou ausente falha, e ambiente é parâmetro obrigatório sem padrão apontando para produção.
- [ ] O sistema é particionado em células, e o escopo máximo de uma ação manual é uma célula.
- [ ] Existem controles de parada projetados (desligar, degradar, drenar, limitar, pausar, somente leitura), com dono, estado visível, efeito graduado e caminho de retorno.
- [ ] Os controles funcionam com o sistema degradado e têm acesso alternativo ensaiado.
- [ ] Existe acesso emergencial restrito, registrado, com alerta e revisão obrigatória, e foi testado.
- [ ] Toda ação manual emite evento estruturado correlacionável e aparece na linha do tempo dos painéis e do incidente.
- [ ] Há política de janelas de mudança e de congelamento com procedimento de exceção.
- [ ] Há política de correção de dados: script revisado, estado anterior salvo, lotes, backup restaurável testado.
- [ ] Os ensaios de procedimentos raros (reversão, restauração, acesso emergencial, botões de parada) estão agendados.

**Ao revisar**

- [ ] A ação foi aprovada por segunda pessoa sobre a operação concreta (comando resolvido, alvos, parâmetros, resultado do dry-run)?
- [ ] O número de alvos afetados bate com o esperado? O que acontece se o parâmetro estiver errado por um fator de dez?
- [ ] Há condição de parada definida e plano de reversão testado?
- [ ] O backup é recente e foi restaurado em teste? O estado anterior foi guardado?
- [ ] A justificativa registrada é estruturada (incidente ou ticket), e não texto livre genérico?
- [ ] O uso de acesso emergencial no período foi revisado e as causas tratadas?
- [ ] Algum botão de parada está ligado sem dono ou sem motivo conhecido?
- [ ] Incidentes recentes de comando geraram mudança na ferramenta e auditoria das ferramentas irmãs?
- [ ] A revisão do incidente tratou o erro como falha do sistema, sem culpa individual?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Ferramenta aplica por padrão e só simula com opção especial | Inverter: simulação padrão, aplicação exige opção explícita |
| Comando aceita contagem ou percentual arbitrário de alvos sem teto | Teto absoluto e relativo, piso de capacidade, sobrescrita nominal |
| Filtro vazio seleciona todos | Rejeitar filtro vazio e resultado vazio na resolução de alvos |
| Confirmação genérica "tem certeza? (s/n)" | Exigir digitar o ambiente ou a contagem de alvos |
| Remoção de capacidade em massa em um único passo | Lotes, ritmo máximo, verificação de saúde, abort automático |
| Mesmo console, mesmo prompt para teste e produção | Identificação visual forte e ambiente obrigatório |
| Comandos de dados digitados à mão no console de produção sob pressão | Script versionado, revisado, com leitura primeiro e transação verificada |
| Atualização sem cláusula de filtro revisada nem contagem esperada | Contar antes, comparar, aplicar em transação e abortar se divergir |
| Backup nunca restaurado em teste; alerta de falha de backup que ninguém recebe | Restauração automatizada periódica, alerta que alcança humano, dono nomeado |
| Acesso emergencial usado como atalho no dia a dia | Medir frequência, corrigir o caminho normal, alerta a cada uso |
| Justificativa de acesso "precisava de acesso" | Exigir identificador de incidente ou ticket verificável |
| Gravação de terminal como única auditoria | Registrar ações granulares pela ferramenta |
| Botão de parada que depende do componente em falha | Caminho independente, padrão seguro, acesso alternativo |
| Controle desligado há semanas e ninguém sabe por quê | Dono, estado visível, expiração ou revisão periódica |
| Aprovação por segunda pessoa por carimbo | Aprovar operação concreta, contexto ao aprovador, amostragem de auditoria |
| Mudanças manuais às sextas à tarde ou durante alarme ativo | Janelas de mudança e bloqueio durante alarme, com sobrescrita registrada |
| Ações manuais invisíveis nos painéis durante o incidente | Evento automático e marcador na linha do tempo |
| Postmortem que conclui "erro humano" e treina a pessoa | Perguntar por que a ferramenta permitiu; corrigir a ferramenta |
| Reversão nunca ensaiada | Ensaiar reversão antes da mudança em escala |
| Mudança "de baixo risco" pula o canary ou a revisão | Mesmas salvaguardas, independentemente do risco percebido |

## Exemplo agnóstico

Pseudocódigo de uma ferramenta de remoção de capacidade com as salvaguardas principais.

```
funcao remover_capacidade(componente, filtro, opcoes):
    # 1. Entradas
    exigir opcoes.ambiente != nulo                    # sem padrão para produção
    exigir filtro não vazio                           # vazio nunca significa "todos"
    alvos = resolver_alvos(componente, filtro, opcoes.ambiente)
    se alvos vazio: erro("filtro não resolveu nenhum alvo")

    # 2. Limites (capacidade saudável, não total: parte da frota pode já estar fora)
    total = contar(componente, opcoes.ambiente)
    saudaveis = listar_saudaveis(componente, opcoes.ambiente)
    se total ausente ou total == 0 ou saudaveis desconhecido: erro("sem inventário ou sinal de saúde")
    restante = tamanho(saudaveis) - tamanho(alvos ∩ saudaveis)
    se tamanho(alvos) > TETO_ABSOLUTO ou tamanho(alvos)/total > TETO_RELATIVO:
        exigir sobrescrita_nominal_com_aprovacao(opcoes)
    se restante < PISO_CAPACIDADE[componente]:
        erro("recusado: abaixo do mínimo de operação")  # não sobrescrevível pelo operador

    # 3. Simulação é o padrão
    mostrar(ambiente, componente, alvos, tamanho(alvos), total, restante)
    se não opcoes.aplicar:
        registrar_evento(tipo="simulacao", ...)
        retornar

    # 4. Confirmação específica e segunda pessoa para o escopo grande
    exigir digitar(opcoes.ambiente + ":" + tamanho(alvos))
    se tamanho(alvos) > LIMIAR_REVISAO:
        exigir aprovacao_de_segunda_pessoa(operacao_resolvida=hash(alvos, opcoes))

    # 5. Execução em lotes com observação e abort
    se não adquirir_trava(componente, expira=PRAZO_LOTE): erro("outra intervenção em curso")
                                                          # mesma trava usada pela remediação automática
    id = registrar_evento(tipo="inicio", quem, motivo=opcoes.ticket, alvos, estado_antes)
    desfecho = "interrompido"
    tentar:
        para lote em dividir(alvos, TAMANHO_LOTE):
            se não renovar_trava(componente):            desfecho = "trava_perdida"; parar
            se usuario_pediu_abort():                    desfecho = "abortado"; parar
            se alarme_ativo(componente) e não opcoes.reparo_do_incidente:   # exige id do incidente, registrado
                                                         desfecho = "abortado_por_alarme"; parar
            saudaveis = listar_saudaveis(componente, opcoes.ambiente)       # relido a cada lote
            se saudaveis desconhecido:                   desfecho = "sem_sinal_de_saude"; parar
            se tamanho(saudaveis) - tamanho(lote ∩ saudaveis) < PISO_CAPACIDADE[componente]:
                                                         desfecho = "abortado_por_piso"; parar
            remover(lote)                                # idempotente: membro já removido é sucesso
            registrar_evento(tipo="lote", id, lote)
            estado = esperar_saude_estavel(componente, JANELA_OBSERVACAO)   # ritmo máximo imposto
            se estado em (piorou, desconhecido):         desfecho = "abortado_por_saude"; parar
        se todos os lotes concluídos: desfecho = "fim"
    finalmente:
        registrar_evento(tipo=desfecho, id, estado_depois)
        liberar_trava_se_ainda_dona(componente)   # expirada e tomada por outra execução: não soltar
```

Esquema neutro de correção de dados:

```
1. escrever script versionado: filtro, atualização, plano de reversão
2. revisão por segunda pessoa sobre o script e sobre o resultado da leitura
3. leitura: SELECT contagem e amostra com o mesmo filtro; comparar com o esperado
4a. poucas linhas (cabe em segundos): uma transação
     BEGIN
       selecionar as linhas do filtro com bloqueio de escrita
       INSERT na tabela de salvamento: chave, valor anterior, valor novo
       atualizar as linhas salvas
       contagem afetada == salva == esperada? senão ROLLBACK e parar
     COMMIT
4b. muitas linhas: UMA TRANSAÇÃO POR LOTE, por faixa de chave
     para cada faixa após a última registrada no progresso:
       BEGIN
         selecionar com bloqueio as linhas da faixa que AINDA satisfazem o filtro   # idempotente
         INSERT na tabela de salvamento: chave, valor anterior, valor novo, lote
         atualizar as linhas salvas; afetadas == salvas? senão ROLLBACK e parar
         acumulado (progresso + lote) > total esperado + tolerância? ROLLBACK e parar
         gravar progresso: última chave, acumulado
       COMMIT
       pausar conforme saúde do banco e atraso de réplica; sinal ausente = parar
     ao fim: conferir a soma dos lotes com o esperado e contar o que ainda satisfaz o filtro
5. registrar evento (quem, motivo, contagem, hash do script)
6. validar resultado por consulta e por sinal de negócio; manter tabela de salvamento por prazo definido

reversão depois do COMMIT, em 4a e 4b (não existe ROLLBACK global): script inverso, em lotes retomáveis
  com bloqueio, restaurar o valor anterior SÓ onde o valor atual ainda é o gravado pela correção
  (e a versão da linha não mudou, se houver coluna de versão);
  as demais receberam escrita legítima depois: listar para decisão, nunca sobrescrever
```

Percurso: queda no meio de um lote desfaz aquele lote inteiro (linhas, salvamento e progresso juntos) e a retomada continua da última chave confirmada. Se a confirmação do COMMIT se perder, o progresso gravado mostra que o lote entrou e a repetição não o reaplica. Mecânica de lotes: regras 36 e 38 de [migrations de schema](../banco-de-dados/15-migrations-de-schema.md) e regras 5 e 6 de [expurgo em escala](../ciclo-de-vida-dos-dados/06-expurgo-e-expiracao-em-escala.md).

## Referências

**Livros**

- Betsy Beyer et al. (orgs.), *Site Reliability Engineering*, cap. 1 Introduction — https://sre.google/sre-book/introduction/ — embasa: a maior parte das interrupções vem de mudanças em sistema vivo; intervenção humana aumenta latência; playbooks documentados aceleram a recuperação.
- Betsy Beyer et al. (orgs.), *Site Reliability Engineering*, cap. 13 Emergency Response — https://sre.google/sre-book/emergency-response/ — embasa: automação sem verificação de sanidade ("zero pode significar tudo"), canary para mudanças percebidas como baixas, rollback não testado e acesso alternativo ensaiado.
- Betsy Beyer et al. (orgs.), *Site Reliability Engineering*, cap. 15 Postmortem Culture — https://sre.google/sre-book/postmortem-culture/ — embasa: revisão sem culpa; corrigir sistemas e processos, não pessoas.
- Heather Adkins et al., *Building Secure and Reliable Systems*, cap. 5 Design for Least Privilege — https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html — embasa: autorização multipartes, break-glass, auditoria com justificativa estruturada, proxy administrativo, limitador de taxa independente da automação.
- Betsy Beyer et al. (orgs.), *The Site Reliability Workbook*, cap. Configuration Design and Best Practices — https://sre.google/workbook/configuration-design/ — embasa: mudança segura é gradual, reversível e com parada ou reversão automática; dry-run como padrão; versionamento e dono de configuração.
- Michael Nygard, *Release It!*, e Limoncelli, Chalup e Hogan, *The Practice of Cloud System Administration* — (não aberto: citado por conhecimento consolidado) — embasa: disjuntores e botões de parada projetados de antemão (Nygard, padrões de estabilidade); práticas de operação e janelas de mudança (Limoncelli et al., capítulos de gestão de mudança e operações). Não são fonte única de nenhuma regra acima; as regras relacionadas estão confirmadas nas fontes abertas.
- Ver também a ficha do livro Building Secure and Reliable Systems (ISBN, autores, ano) consultada em https://www.google.com/books/feeds/volumes?q=isbn:9781492083122 — embasa: identificação bibliográfica.

**Artigos/papers**

- Lisanne Bainbridge, *Ironies of Automation*, Automatica 19(6), 1983 — https://gwern.net/doc/sociology/technology/1983-bainbridge.pdf (PDF aberto, mas só metadados legíveis por ser digitalização; o conteúdo foi confirmado pelo resumo em https://en.wikipedia.org/wiki/Ironies_of_Automation, aberto) — embasa: perda de prática do operador, intervenção rara e difícil, necessidade de mais treinamento.
- Oppenheimer, Ganapathi e Patterson, *Why Do Internet Services Fail, and What Can Be Done About It?*, USITS 2003 — https://www.usenix.org/legacy/events/usits03/tech/full_papers/oppenheimer/oppenheimer.pdf (PDF aberto, mas ilegível pela extração; não usado como fonte de regra específica) — contexto: erro de operador como causa dominante de falhas em serviços de internet.

**Blogs**

- GitLab, *Postmortem of database outage of January 31* — https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/ — embasa: remoção de dados no host errado durante reparo sob pressão; backups falhando em silêncio; recuperação nunca testada; prompt que distingue hosts; foco em recuperar rápido e não em culpar.

**Sites/guias de referência**

- Amazon Web Services, *Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region* — https://aws.amazon.com/message/41926/ — embasa: comando de playbook com parâmetro errado removeu capacidade demais; correção: remoção mais lenta, piso de capacidade mínima, auditoria de outras ferramentas, particionamento em células.
- Amazon Builders' Library, *Automating safe, hands-off deployments* — https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments — embasa: ondas, células, one-box, bake time, bloqueio por alarme ativo, janelas que evitam noites, fins de semana e sextas à tarde, correções urgentes com escopo mínimo e revisão.
- Dan Luu, *post-mortems* (catálogo) — https://github.com/danluu/post-mortems — embasa: padrão recorrente de incidentes por comando de operador (reinício em massa sem restrição de alvo, ambiente padrão errado, exclusão de diretório errado, operação manual em produção sem verificação).
