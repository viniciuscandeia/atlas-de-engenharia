---
assunto: observabilidade-e-operacao
topico: gestao-de-incidentes
resumo: "Resposta coordenada a incidentes: critério de declaração, severidade, papéis separados, mitigar antes de diagnosticar, canal e documento vivo, comunicação por público, passagem de comando, treinos e encerramento."
quando_ler: "ao definir o processo de resposta a incidentes, ao escrever critérios de severidade, ao desenhar papéis e canais de crise, ao preparar mitigações genéricas ou ao conduzir/treinar um incidente em andamento"
relacionados: [observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/12-slo-e-error-budget, observabilidade-e-operacao/17-on-call, observabilidade-e-operacao/19-runbooks-e-automacao-operacional, observabilidade-e-operacao/20-debugging-em-producao, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao]
---
# Gestão de incidentes: papéis, severidade e comunicação

## Conceitos

**Incidente.** Interrupção ou degradação não planejada do serviço que afeta, ou está prestes a afetar, usuários, e que pede resposta coordenada e não apenas o trabalho normal de uma pessoa de plantão. Um alerta que uma pessoa resolve sozinha em minutos é um evento operacional; vira incidente quando a coordenação passa a valer mais que a habilidade individual.

**Os três objetivos de qualquer processo de incidente.** Coordenar o esforço de resposta, comunicar (com responsáveis, organização e mundo externo) e manter o controle da resposta. O processo existe para impedir que dezenas de pessoas competentes trabalhem em paralelo, desfaçam o trabalho umas das outras e deixem os interessados no escuro.

**Prioridade durante o incidente.** Parar o dano, restaurar o serviço, preservar evidências. Entender as causas vem depois. O usuário sofre até o impacto cessar; a causa só interessa a ele indiretamente. A métrica que reflete isso é o **tempo até mitigar**: do reconhecimento do alerta até o usuário deixar de sentir o problema.

**Mitigação genérica.** Ação rápida e grosseira, aplicável sem saber a causa: reverter uma mudança recente, desviar tráfego de uma região, desligar uma funcionalidade por chave de configuração, reduzir carga, adicionar capacidade, reiniciar de forma escalonada. Pode causar efeitos colaterais, mas para o dano. Só funciona se as ferramentas existirem, estiverem testadas e forem conhecidas antes do incidente.

**Modelo de comando.** Derivado de sistemas de comando de incidentes usados em emergências físicas. Um comandante com visão do todo, papéis claramente delimitados, linha de comando única e registro contínuo. Os papéis são baseados em conhecimento e contexto do incidente, não na hierarquia da organização: um engenheiro júnior pode comandar com o diretor como observador.

**Papéis centrais.**

- **Comando do incidente (IC):** decide, delega, mantém o quadro geral e o documento vivo; assume implicitamente qualquer papel que não delegou. Não depura nem executa remediação.
- **Operações:** único grupo que altera o sistema durante o incidente; aplica mitigações e coordena subequipes técnicas.
- **Comunicação:** face da resposta; envia atualizações periódicas a responsáveis e interessados, recebe perguntas externas para poupar o comando.
- **Planejamento (ou registro/escriba):** trabalho de médio prazo para liberar operações: registrar a linha do tempo, abrir pendências, organizar trocas de turno, alimentação, acompanhar o desvio do estado normal para restaurar depois.
- Papéis auxiliares comuns: **vice-comando** (plenamente qualificado para assumir), **especialistas de domínio**, **ligação com clientes** e **ligação interna** (liderança, suporte).

**Separação recursiva de responsabilidades.** Cada responsável de papel pode delegar partes do sistema a outras pessoas ou criar subincidentes com líder próprio, que se reporta ao nível acima e é ponto único de contato do seu grupo. Cada pessoa conhece o papel e fica nele; isso dá autonomia porque ninguém precisa adivinhar o que o colega está fazendo.

**Ciclo de vida.** Detecção, triagem e declaração, mitigação, resolução, encerramento e transferência ao pós-incidente. A ordem recomendada com o incidente ativo: avaliar impacto, mitigar, só então investigar a causa; corrigir a causa e escrever a análise acontecem depois de o incidente terminar.

**Severidade.** Escala curta (3 a 5 níveis) que mapeia impacto observável a uma resposta fixa: quem é acionado, se há comando, se há comunicação externa, qual a cadência. Severidade orienta a resposta; não é pré-requisito para declarar.

**Por que humanos e não só automação.** Sistemas complexos falham pela combinação de falhas pequenas e latentes; operadores resolvem ambiguidades e adaptam o sistema em tempo real, e cada ação sua é uma aposta sob incerteza. A estrutura de comando serve para dar a essas apostas coordenação, registro e recuo, não para eliminar julgamento.

## Regras

### Declaração e severidade

1. **DEVE** definir por escrito critérios de declaração baseados em fatos observáveis, derivados de interrupções passadas e áreas de maior risco. Critérios mínimos de partida: um segundo time precisa participar da correção; o problema é visível a clientes; o problema continua sem solução após cerca de uma hora de análise concentrada. Porque: decidir "isto é grave o bastante?" sob estresse é lento e enviesado para esperar.
2. **DEVE** declarar cedo e com frequência; na dúvida, declare. Porque: incidente declarado à toa fecha em minutos, enquanto estrutura montada horas depois de um problema crescente já encontrou responsáveis desorganizados e causas pisoteadas.
3. **DEVE** permitir que qualquer pessoa da organização acione o processo, inclusive suporte, e que o monitoramento acione automaticamente nas condições de maior gravidade. Porque: quem vê o impacto primeiro nem sempre é quem opera o sistema.
4. **DEVE** definir severidade com critérios específicos e mensuráveis (percentual de usuários ou contas afetados, funcionalidade crítica indisponível, risco de violar acordo de serviço, perda de dados), e vincular cada nível a uma resposta: quem é acionado, se há comando, se há comunicação pública e à liderança, cadência de atualização. Porque: severidade sem consequência é rótulo.
5. **DEVE** adotar a regra "na dúvida entre dois níveis, use o mais alto" e reavaliar a classificação depois. Porque: subestimar custa mais que sobrestimar, e a revisão corrige.
6. **DEVE** permitir que o comando promova ou rebaixe a severidade a qualquer momento e registre a mudança na linha do tempo. Porque: o impacto muda durante o incidente e os acionamentos devem acompanhá-lo.
7. **DEVERIA** tratar como incidente grande tudo que exige coordenação entre times, mesmo que fora das definições de severidade. Porque: a necessidade de coordenação é o que a estrutura resolve.
8. **EVITAR** definir severidade por causa técnica ("falha de banco") em vez de por impacto no usuário. Porque: a causa é desconhecida na hora em que a severidade é necessária.

### Papéis

9. **DEVE** designar um comando explícito, anunciado a todos os presentes, desde o início; quem declara costuma assumir até transferir. Porque: sem linha de comando única, ninguém sabe quem decide.
10. **DEVE** separar comando de operações: quem comanda não depura, não lê logs nem executa remediação. Porque: depurar consome a atenção cognitiva necessária para manter o quadro geral, e o comando que mergulha no problema deixa de coordenar e de ver o impacto crescer.
11. **DEVE** permitir que somente a função de operações altere o sistema durante o incidente. Porque: mudanças paralelas e não coordenadas desfazem progresso e agravam a queda.
12. **DEVE** dar ao comando a decisão final, inclusive sobre pessoas mais seniores, e a obrigação de pedir objeções fortes antes de seguir. Porque: uma decisão errada corrigível é melhor que nenhuma decisão.
13. **DEVE** delegar cada tarefa a uma pessoa nomeada, com prazo, e confirmar que entendeu; acompanhar o prazo e cobrar. Porque: pedidos como "alguém pode olhar isto?" caem no efeito espectador.
14. **DEVE** estabelecer cedo os fatos: sintomas, escopo, se outros serviços são afetados, se o impacto está crescendo, estável ou oscilando; obtidos de especialistas, não coletados pelo comando. Porque: toda decisão posterior depende desse quadro.
15. **DEVERIA** acionar vice-comando, comunicação e escriba assim que três ou mais pessoas trabalham no incidente. Porque: o comando implicitamente acumula os papéis não delegados e satura.
16. **DEVERIA** permitir que o comando seja transferido a quem tem mais experiência em resposta, mesmo fora do turno, e que o comandante original assuma operações. Porque: o papel vai para quem melhor serve ao incidente. A chegada de alguém mais sênior não toma o comando automaticamente: a transferência é explícita.
17. **DEVERIA** rodiziar os papéis nos treinos e incidentes pequenos entre toda a equipe. Porque: ninguém aprende a comandar durante uma crise grave.
18. **EVITAR** que a pessoa que escreveu o código com defeito acumule comando e correção. Porque: carga cognitiva e viés de investimento no diagnóstico.

### Ciclo de vida e mitigação

19. **DEVE** mitigar antes de diagnosticar, depois de capturar a evidência barata (marcar a instância, salvar a janela e as consultas) e de confirmar que a mitigação é reversível; só investigar as causas depois que o usuário deixou de sentir o problema, exceto quando a causa for necessária para mitigar. Reverter a versão só quando a mudança não alterou dados ou esquema de forma incompatível; caso contrário, desligar por chave ou corrigir para a frente (ver [rollback e roll-forward](../entrega-continua/12-rollback-e-roll-forward.md)). Porque: o tempo de impacto é o custo real, e diagnóstico durante a queda atrasa a restauração.
20. **DEVE** preparar mitigações genéricas antes de qualquer incidente: reversão de versão, redirecionamento de tráfego, chaves de desligamento de funcionalidade, redução controlada de carga, aumento de capacidade, e documentar o caminho de mitigação para cada alerta relevante. Porque: ferramenta construída durante o incidente chega tarde.
21. **DEVE** testar as mitigações genéricas regularmente em ambiente seguro. Porque: reversão nunca exercitada prolonga a queda quando falha.
22. **DEVERIA** congelar implantações e mudanças não relacionadas enquanto o incidente estiver aberto. Porque: mudanças continuadas confundem o diagnóstico e podem causar novo incidente.
23. **DEVERIA** perguntar logo à pessoa com mais contexto o que mudou recentemente. Porque: a maioria dos incidentes é induzida por mudança.
24. **EVITAR** mitigar sintoma repetidamente sem acompanhar a hipótese de causa. Porque: o mesmo problema volta e consome o time de novo.
25. **DEVE** usar ferramentas de comunicação e depuração independentes da infraestrutura afetada, e praticar seu uso. Porque: se o canal depende do sistema que caiu, a resposta fica cega.

### Canal, documento e linha do tempo

26. **DEVE** abrir um canal único e conhecido por incidente (virtual, sala física ou ponte de voz) para o comando, de modo que interessados saibam onde encontrá-lo. Porque: comunicação dispersa fragmenta a decisão.
27. **DEVE** manter um documento vivo do incidente, editável por várias pessoas ao mesmo tempo e hospedado fora da infraestrutura afetada, a partir de um modelo com as informações mais críticas no topo: estado atual, severidade, quem ocupa cada papel, hipóteses em teste, causas descartadas, ações com responsável e horário. Porque: o comando mantê-lo é a tarefa mais importante, e ele é a fonte para o pós-incidente e para quem chega depois.
28. **DEVE** registrar a linha do tempo em tempo real, com horários, ações, responsáveis e decisões; designar um escriba quando houver três ou mais pessoas. Porque: a memória sob estresse é falha e o registro posterior é pobre.
29. **DEVERIA** mover para o documento o detalhe de depuração quando o canal ficar denso, mantendo o canal para decisões e coordenação. Porque: o canal vira ruído e perde o papel de registro de decisão.
30. **DEVERIA** automatizar a abertura do canal, do documento e do registro de acionamentos. Porque: a primeira fricção do incidente não deve ser burocrática.

### Passagem de comando e duração prolongada

31. **DEVE** fazer a passagem de comando de forma explícita e ao vivo: o comando de saída informa o estado completo ao de entrada (voz ou vídeo), o de entrada confirma ("você agora é o comando, entendido?"), o de saída permanece até a confirmação firme e o novo comando é anunciado a todos. Porque: comando ambíguo por alguns minutos é o pior momento de decisões duplicadas ou nenhuma.
32. **DEVE** planejar rotação de responsáveis em incidentes longos, com horas de troca definidas (a cada poucas horas, por exemplo quatro), e dispensar quem já trabalhou muito. Porque: fadiga degrada o julgamento e novas pessoas trazem ideias novas.
33. **DEVERIA** monitorar o próprio estresse do comando e de cada responsável; quem estiver sobrecarregado pede mais gente, sem constrangimento. Porque: pânico atrapalha, e pedir ajuda precocemente é comportamento esperado.
34. **DEVERIA** cuidar da logística em incidentes longos (alimentação, descanso, limite de horas, remuneração de plantão fora do horário) pelo papel de planejamento. Porque: o sucesso não pode depender de heroísmo individual nem de tirar pessoas do descanso por falha de processo.
35. **DEVERIA** reavaliar periodicamente se a abordagem atual ainda faz sentido (ponto de decisão a cada intervalo fixo). Porque: túnel cognitivo mantém hipótese falsa por horas.

### Comunicação

36. **DEVE** nomear uma função de comunicação separada do comando, com público definido e conteúdo próprio para cada um: responsáveis técnicos (detalhe), liderança (impacto, risco, previsão, pedidos), clientes (efeito observável, contorno, próximo horário), suporte (texto para atender chamados). Porque: o mesmo texto serve mal a todos.
37. **DEVE** comunicar em cadência fixa e anunciada mesmo sem novidade ("sem mudança, próxima atualização às ..."), e emitir um comunicado explícito de normalização ao final. Porque: silêncio é lido como inação.
38. **DEVE** incluir em cada atualização: o que está afetado, qual a gravidade percebida, contorno disponível, o que está sendo feito e quando haverá a próxima atualização; evitar prometer horário de resolução sem base. Porque: consistência e nível de detalhe adequado constroem confiança.
39. **DEVE** usar linguagem de impacto para o cliente: o que ele não consegue fazer, desde quando, para quem; sem jargão interno, sem culpar terceiros, sem especular causa. Porque: o cliente decide a partir do efeito, não da causa.
40. **DEVE** manter uma página de estado pública (ou equivalente) como canal primário da comunicação externa, com canais de apoio (e-mail, notificação, rede social) que apontam para ela; manter uma versão interna separada quando necessário. Porque: fonte única evita versões divergentes.
41. **DEVERIA** preparar com antecedência lista de contatos para acionamento e e-mail, dois ou três modelos de comunicado (investigando, identificado, monitorando, resolvido) e um fluxo de aprovação de texto público (jurídico, relações públicas) que não atrase os primeiros avisos. Porque: improvisar texto público no meio da crise atrasa e erra.
42. **DEVERIA** acionar liderança conforme o nível de severidade e designar uma pessoa de ligação para ela. Porque: liderança que não tem fonte ligada a interromper o comando com perguntas.
43. **EVITAR** que o comando responda perguntas externas ou escreva comunicados. Porque: cada interrupção rouba atenção da decisão.

### Vários times e terceiros

44. **DEVE** manter um único comando para o incidente inteiro, com líderes de subequipe por componente ou por frente de trabalho (cada um ponto único de contato), em vez de comandos concorrentes. Porque: comandos paralelos geram decisões contraditórias.
45. **DEVE** envolver fornecedores e terceiros por contato de escalonamento previamente cadastrado, com uma pessoa de ligação do nosso lado e registro do chamado, estado e horário de cada contato. Porque: a dependência fora de controle é o ponto cego mais comum, e tempo de resposta do terceiro precisa ser medido, não presumido.
46. **DEVERIA** verificar se uma dependência externa é causa real antes de concentrar esforço nela. Porque: investigar a dependência errada consome tempo com distração.
47. **DEVERIA** convocar especialistas de outros times por canal de acionamento amplo e pré-definido, com lista de contatos mantida, em vez de pedir ajuda individualmente. Porque: especialistas de domínio localizam a causa e a mitigação mais rápido.

### Treinos

48. **DEVE** treinar a estrutura de resposta, não só o diagnóstico técnico: papéis, declaração, passagem, comunicação. Porque: pessoas acionadas raramente na vida real não formam intuição de comando.
49. **DEVERIA** realizar simulações de papéis sem impacto na produção: um mestre do cenário (engenheiro experiente) revela informação de forma realista, jogadores conduzem a investigação, debriefing no fim; comece por um alerta importante e seu roteiro de resposta. Porque: modelo mental só se forma por prática repetida de baixo risco.
50. **DEVERIA** executar exercícios controlados em produção ou em ambiente fiel, com plano de reversão para cada teste, começando por serviços isolados e ampliando; qualquer emergência real tem precedência sobre o exercício. Porque: só testes reais mostram dependências ocultas e falhas nas reversões.
51. **DEVERIA** tratar incidentes menores como maiores durante treinos e incidentes reais, para praticar a estrutura em baixo risco. Porque: a primeira vez de um comandante não deve ser numa queda grave.
52. **DEVE** produzir relatório de cada exercício (o que funcionou, o que não, melhorias) e acompanhar as pendências até o fim. Porque: o aprendizado é o objetivo do treino.
53. **DEVERIA** incluir todos que podem ser puxados para um incidente (operações, desenvolvimento, suporte, comunicação, liderança) e dar à liderança tempo para participar. Porque: liderança que desconhece o processo atrapalha no dia real.

### Encerramento e transferência

54. **DEVE** encerrar o incidente com critérios explícitos: impacto cessou e está estável por um período de observação definido, mitigações temporárias registradas, comunicado final enviado. Porque: encerramento por cansaço reabre o incidente.
55. **DEVE** registrar o desvio do estado normal (mitigações provisórias, chaves alteradas, capacidade extra, mudanças congeladas) e abrir pendências para restaurá-lo. Porque: mitigação esquecida vira risco permanente.
56. **DEVE** designar responsável pela análise pós-incidente e prazo antes de fechar, entregando o documento vivo e a linha do tempo, ver [Postmortem e aprendizado com incidentes](./21-postmortem-e-aprendizado-com-incidentes.md). Porque: o que não tem dono não acontece.
57. **DEVERIA** anunciar o fim da ponte de voz, direcionar discussões posteriores ao canal e agradecer a equipe. Porque: fecha o ciclo social e evita conversa solta de diagnóstico.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Um segundo time é necessário, o cliente vê o problema ou passou cerca de uma hora sem solução | Declare incidente e abra canal e documento | Trate como evento operacional e acompanhe |
| Em dúvida entre declarar ou não | Declare; encerre rápido se for simples | Registre a decisão de não declarar e o gatilho de revisão |
| Em dúvida entre dois níveis de severidade | Adote o mais alto e reveja depois | Siga o critério escrito |
| Existe mitigação genérica aplicável e segura (reversão, desvio, chave) | Aplique imediatamente, depois investigue | Mantenha tentativas de mitigação em ordem de risco crescente e preserve evidências |
| Impacto vindo de mudança recente | Reverta a mudança, se a versão anterior lê os dados já gravados; senão desligue por chave ou corrija para a frente. Congele novas | Procure mudança de configuração, dependência ou carga |
| Três ou mais pessoas trabalhando | Designe comunicação, operações e escriba | O comando pode acumular papéis pequenos |
| Comando está cansado, saturado ou sem experiência para o caso | Transfira com passagem explícita; o antigo vira operações ou sai | Mantenha e reforce com vice-comando |
| Incidente passou de poucas horas | Planeje rotação, logística e reavaliação periódica | Mantenha a equipe atual |
| Causa pode estar num terceiro | Acione pelo contato de escalonamento e meça o retorno, sem desviar toda a equipe | Concentre na hipótese interna enquanto aguarda |
| Incidente de segurança ou violação de dados | Siga [Segurança por design](../seguranca-por-design/) e o fluxo de notificação próprio; use este processo para coordenação | Use este processo integralmente |
| Impacto cessou | Observe por um período definido, comunique normalização e encerre | Mantenha severidade e cadência |

> Nota (posição minoritária): alguns processos não declaram incidente por severidade e sim por critério único ("coordenação entre times"), tratando severidade como atributo opcional. A posição dominante mantém severidade como ferramenta de dimensionamento da resposta, mas aceita declarar sem severidade quando a necessidade de coordenação é evidente.

> Nota (posição minoritária): equipes pequenas dispensam papéis separados e deixam o comando também operar. A posição dominante mantém a separação mesmo em incidentes pequenos como treino, e a abandona só quando há uma ou duas pessoas, registrando que o comando acumula papéis.

## Checklist

**Ao planejar**

- [ ] Critérios de declaração escritos, com gatilhos mensuráveis e a regra "na dúvida, declare".
- [ ] Escala de severidade curta, com critérios por percentual de usuários/contas afetados e uma resposta atrelada a cada nível (acionamento, comando, comunicação, cadência).
- [ ] Papéis definidos (comando, operações, comunicação, planejamento/escriba, vice-comando) com guia de treinamento por papel.
- [ ] Lista de pessoas qualificadas para comando e regra de acionamento por rodízio.
- [ ] Mitigações genéricas existentes e testadas: reversão, desvio de tráfego, chaves de desligamento, redução de carga, capacidade extra.
- [ ] Canal e documento de incidente com modelo, fora da infraestrutura afetada, com abertura automatizada.
- [ ] Modelos de comunicado, lista de contatos, página de estado e fluxo de aprovação.
- [ ] Contatos de escalonamento de terceiros e fornecedores cadastrados.
- [ ] Rotação e limites de duração para incidentes longos.
- [ ] Calendário de simulações e exercícios, com relatório e acompanhamento.

**Ao revisar**

- [ ] Houve declaração cedo? Quanto tempo entre primeiro sinal e declaração?
- [ ] O comando foi explícito e sempre conhecido? O comando evitou depurar?
- [ ] Só operações alterou o sistema?
- [ ] Houve mitigação antes de diagnóstico? Quanto foi o tempo até mitigar?
- [ ] O documento vivo e a linha do tempo estavam atualizados?
- [ ] A cadência de comunicação foi cumprida e o comunicado final enviado?
- [ ] As passagens de comando foram explícitas e confirmadas?
- [ ] A severidade foi reavaliada durante o incidente?
- [ ] Terceiros foram acionados com o contato correto e foi medido o retorno?
- [ ] Pendências de restauração do estado normal e dono da análise foram registrados no encerramento?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todos depuram, ninguém coordena; várias pessoas alteram o sistema ao mesmo tempo | Nomear comando, restringir mudanças a operações, nomear escriba |
| O comando abre painéis e lê logs | Delegar a um responsável nomeado; o comando volta ao quadro geral |
| Incidente declarado horas depois do primeiro sinal | Critérios de declaração, "na dúvida, declare", acionamento por qualquer pessoa |
| Discussão sobre causa enquanto o usuário continua afetado | Mitigação genérica primeiro; investigação depois |
| Mitigações que só existem no papel ou nunca foram exercitadas | Testar reversão e desvio periodicamente |
| Pedidos vagos ("alguém pode olhar isto?") | Tarefa a pessoa nomeada, com prazo e confirmação |
| Silêncio de comunicação por horas | Cadência fixa, mesmo sem novidade |
| Comunicado público com jargão, causa especulada ou culpa de terceiro | Linguagem de impacto, fatos confirmados, próximo horário |
| Liderança e suporte interrompem o comando por informação | Função de comunicação e ligação interna |
| Passagem de turno por mensagem solta, sem confirmação | Passagem ao vivo, confirmação explícita, anúncio a todos |
| A mesma equipe por mais de 8 a 10 horas | Rotação planejada de comando e responsáveis |
| Comando assumido automaticamente por quem é mais sênior | Transferência explícita pelo comando atual |
| Documento do incidente hospedado no sistema que caiu | Ferramentas independentes, treinadas |
| Severidade definida pela causa técnica | Severidade por impacto no usuário |
| Incidente fechado sem dono para a análise nem restauração do estado | Critérios de encerramento e responsável definido antes de fechar |
| Só o diagnóstico é treinado; o primeiro comando é no incidente real | Simulações de papéis com rodízio de comando |
| Incidentes resolvidos por heroísmo fora do horário | Rotação paga, janelas de mudança em horário comercial |

## Exemplo agnóstico

```
# Política de severidade (esquema neutro)
SEV1: perda de dados ou serviço crítico fora para a maioria dos clientes
      -> aciona: comando + operações + comunicação + ligação com liderança
      -> externo: sim, cadência 30 min
SEV2: função crítica degradada para muitos clientes
      -> aciona: comando + operações; externo: sim, cadência 60 min
SEV3: impacto parcial ou risco de escalar; aciona equipe do serviço com urgência alta
SEV4: impacto sem efeito para clientes; ticket com prioridade acima do normal
SEV5: cosmético; ticket
Incidente de segurança (qualquer nível): canal restrito; nenhum comunicado público antes do fluxo de
      notificação de seguranca-por-design; preservar máquinas e registros (não reiniciar nem recriar)
Regra: na dúvida entre dois níveis, usar o mais alto; revisar depois.

# Gatilhos de declaração
declarar SE (segundo_time_necessario) OU (visivel_ao_cliente) OU (horas_sem_solucao >= 1)
declarar SE qualquer_pessoa julgar necessária coordenação  # severidade não é pré-requisito

# Roteiro do comando
declarar(incidente, severidade_inicial)
abrir(canal_unico, documento_vivo)
designar(comando=eu, operacoes=X, comunicacao=Y, escriba=Z)
estabelecer_fatos(sintomas, escopo, tendencia_do_impacto)      # perguntando a especialistas
enquanto impacto_ativo:
    escolher_mitigacao_generica_segura()                       # reversão, desvio, chave, capacidade
    delegar(mitigacao, pessoa_nomeada, prazo=15min)
    cobrar_prazos()
    a_cada(cadencia): comunicar(afetado, gravidade, contorno, proxima_atualizacao)
    a_cada(1h): reavaliar(severidade, abordagem)
    se turno_do_comando > limite: passar_comando(ao_vivo, confirmacao_explicita)
observar(periodo_estavel)
comunicar(normalizacao)
registrar(desvios_do_estado_normal, pendencias)
designar(responsavel_pela_analise, prazo)
encerrar()

# Modelo de atualização
[hora] [estado: investigando|identificado|mitigando|monitorando|resolvido]
Afetado: <o que o cliente não consegue fazer>, <quem>, <desde quando>
Contorno: <existe? qual?>
Em curso: <ação>
Próxima atualização: <hora>
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (org.), *Site Reliability Engineering*, cap. 14 "Managing Incidents" — https://sre.google/sre-book/managing-incidents/ — embasa: papéis de comando, operações, comunicação e planejamento; separação recursiva; documento vivo; passagem explícita; critérios de declaração; práticas.
- Beyer, Jones, Petoff, Murphy (org.), *Site Reliability Engineering*, cap. 13 "Emergency Response" — https://sre.google/sre-book/emergency-response/ — embasa: não entrar em pânico, pedir ajuda, canais independentes da infraestrutura afetada, emergências induzidas por mudança e processo, histórico de interrupções.
- Beyer, Murphy, Rensin, Kawahara, Thorne (org.), *The Site Reliability Workbook*, cap. 9 "Incident Response" — https://sre.google/workbook/incident-response/ — embasa: princípios de comando e declaração precoce, três objetivos, mitigações genéricas, estudos de caso, duração prolongada e fadiga, treinos e exercícios.

**Artigos/papers**

- Richard Cook, *How Complex Systems Fail* — https://how.complexsystems.fail/ — embasa: falhas por combinação de falhas latentes, ausência de causa única, ações de operadores como apostas sob incerteza, viés retrospectivo, necessidade de experiência direta com falha.

**Blogs**

- Jesus Climent, Google Cloud blog, "Shrinking the time to mitigate production incidents — CRE life lessons" — https://cloud.google.com/blog/products/management-tools/shrinking-the-time-to-mitigate-production-incidents — embasa: definição de tempo até mitigar, estrutura de resposta, simulação de papéis e exercícios controlados, melhoria iterativa.

**Sites/guias de referência**

- PagerDuty, Incident Response Guide, página de severidade — https://docs.pagerduty.com/ops-guides/incident-response-guide/severity-levels — embasa: níveis, critérios, resposta atrelada, regra do nível mais alto, definições específicas por organização.
- PagerDuty, Incident Response Guide, página "O que é um incidente" — https://docs.pagerduty.com/ops-guides/incident-response-guide/what-is-an-incident — embasa: critérios de declaração, qualquer pessoa pode acionar, severidade não é pré-requisito, na dúvida acione.
- PagerDuty, Incident Response Guide, comandante do incidente — https://docs.pagerduty.com/ops-guides/incident-response-guide/incident-commander — embasa: comando não depura, decisão final, delegação nomeada com prazo, fatos iniciais, passagem de comando, subequipes, vice-comando, encerramento.
- Google SRE, Incident Management Guide — https://sre.google/resources/practices-and-processes/incident-management-guide/ — embasa: papéis por conhecimento e não por hierarquia, conteúdo das atualizações, confiança pela consistência.
