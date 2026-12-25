---
assunto: observabilidade-e-operacao
topico: debugging-em-producao
resumo: "Método para diagnosticar sistemas vivos: delimitar, formular e refutar hipóteses, comparar casos bons e ruins por dimensão, inspecionar com baixo risco e decidir quando apenas mitigar."
quando_ler: "ao investigar um sintoma em produção sem causa conhecida, ao projetar o acesso de diagnóstico a um sistema, ou ao preparar um sistema para ser depurável sem reprodução local"
relacionados: [observabilidade-e-operacao/01-fundamentos-de-observabilidade-e-operabilidade, observabilidade-e-operacao/03-logs-estruturados, observabilidade-e-operacao/06-tracing-distribuido, observabilidade-e-operacao/07-propagacao-de-contexto-e-correlacao-de-sinais, observabilidade-e-operacao/08-amostragem-e-controle-de-volume-de-telemetria, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/19-runbooks-e-automacao-operacional, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao]
---
# Debugging em produção

## Conceitos

**Debugging em produção** é o diagnóstico de um sistema que está atendendo tráfego real, a partir de evidência coletada nele mesmo, sem depender de reproduzir o problema em outro ambiente. Existe porque parte dos defeitos só aparece com dados reais, carga real, topologia real e interação real entre serviços. Ambientes de teste cobrem os casos conhecidos; produção é onde os desconhecidos se manifestam.

**Modelo mental: método hipotético-dedutivo.** Observar, formular hipóteses sobre a causa, desenhar um teste que as separe, executar, repetir até restar uma causa. O teste pode comparar o estado observado com a teoria, ou tratar o sistema com uma mudança controlada e observar o efeito. Corrigir a causa próxima não precisa esperar a análise das demais condições que contribuíram.

**Diagnóstico e mitigação são atividades distintas.** Mitigar reduz o impacto no usuário (desviar tráfego, reverter uma mudança, desligar um recurso, reiniciar). Diagnosticar descobre por que aconteceu. Em incidente ativo a mitigação tem prioridade; o diagnóstico continua depois, ou em paralelo, desde que não atrase a mitigação. Condução e comunicação do incidente estão em [Gestão de incidentes](./18-gestao-de-incidentes.md).

**Dois estilos de investigação.**

- *Guiada por conhecimento do sistema:* alguém experiente reconhece o padrão e vai direto à causa provável. Rápida, não escala, falha diante de falhas novas.
- *Guiada por dados:* parte do sintoma, compara casos afetados e não afetados em todas as dimensões registradas e deixa os dados indicarem onde olhar. Mais lenta por passo, mas funciona para qualquer pessoa e para falhas inéditas. Depende de telemetria rica.

**Dimensão separadora.** Atributo de um evento (versão, região, tipo de cliente, rota, tamanho de payload, instância, versão de dependência, coorte de funcionalidade, hora) cuja distribuição difere de forma marcante entre os casos ruins e os bons. Achar essa dimensão é o núcleo da investigação guiada por dados. A telemetria que a permite é composta por eventos largos, com muitos campos e valores de alta cardinalidade (identificadores de usuário, de requisição, de instância), conforme [Logs estruturados](./03-logs-estruturados.md) e [Fundamentos](./01-fundamentos-de-observabilidade-e-operabilidade.md). Métricas agregadas descartam essas dimensões na gravação e só respondem perguntas previstas.

**Laço central de análise.** (1) Definir o gatilho: o que foi reportado, por quem, quando. (2) Visualizar: confirmar o problema nos dados e ver sua forma (degrau, rampa, pico, cauda). (3) Investigar: selecionar a região anômala, comparar com o restante, agrupar por dimensões. (4) Avaliar: a dimensão encontrada explica o sintoma? Se não, restringir a seleção e voltar ao passo 3. A comparação do passo 3 pode ser automatizada: calcular, para cada dimensão, a diferença entre a distribuição dentro e fora da região anômala e ordenar.

**Ordem de grandeza dos riscos.** Observar é quase sempre mais seguro que alterar, e alterar de forma reversível é mais seguro que alterar de forma irreversível. Toda técnica de diagnóstico tem custo: CPU, memória, I/O, pausa de processo, volume de dados, exposição de dados pessoais. O custo precisa ser conhecido antes do uso.

**Fora do escopo deste tópico** (apontado, não explicado): profiling e análise de desempenho em [Escalabilidade e performance](../escalabilidade-e-performance/); depuração em ambiente local e de desenvolvimento em [Testes e qualidade](../testes-e-qualidade/) e [Design de código](../design-de-codigo/); testes em produção em [Testes e qualidade](../testes-e-qualidade/); diagnóstico de consultas e locks em [Locks e contenção no banco](../banco-de-dados/13-locks-e-contencao-no-banco.md) e [Otimização de consultas](../banco-de-dados/10-otimizacao-de-consultas.md); política de acesso privilegiado em [Segurança por design](../seguranca-por-design/) e [Identidade e acesso](../identidade-e-acesso/); intervenções manuais em [Intervenções manuais seguras](./23-intervencoes-manuais-seguras-em-producao.md).

### Fluxo da investigação

1. **Relato do problema.** Esperado, observado, como reproduzir (se souber), desde quando, quem é afetado.
2. **Triagem.** Severidade e impacto decidem a resposta. Primeiro manter o sistema funcionando o melhor possível, preservando evidência. Se houver risco de corrupção de dados, congelar pode ser a ação correta.
3. **Exame.** Ler telemetria existente: sinais de saúde, logs, traços, estado exposto pelos componentes.
4. **Diagnóstico.** Delimitar, formular hipóteses, bisseção, comparação, correlação com mudanças.
5. **Teste e tratamento.** Testar a hipótese mais provável e de menor risco primeiro; aplicar a correção.
6. **Cura e aprendizado.** Confirmar que o problema sumiu *e* que foi a correção que o fez sumir; registrar; ver [Postmortem](./21-postmortem-e-aprendizado-com-incidentes.md).

### Delimitar o problema

Perguntas que reduzem o espaço de busca antes de qualquer hipótese:

- **O quê:** qual comportamento exato é errado? Erro, lentidão, resultado incorreto, ausência de efeito?
- **Quem e onde:** todos os usuários ou um subconjunto? Todas as instâncias, regiões, versões?
- **Quando:** início com precisão de minutos; degrau súbito (mudança) ou rampa (acúmulo, crescimento de carga); periódico (agendamento, expiração) ou aleatório.
- **Quanto:** fração de requisições afetadas. 100% sugere falha determinística; 1% sugere condição específica ou instância ruim.
- **Desde a última vez que funcionou:** o que mudou? Implantações, configurações, flags, dados, volume, dependências, certificados, quotas, calendário.

### Comparação de casos bons e ruins

A técnica de maior rendimento. Em vez de perguntar "por que isto falha?", perguntar "o que os que falham têm em comum que os que funcionam não têm?".

- Selecionar uma janela e um filtro que isolem os casos ruins; o conjunto de comparação são os demais, da mesma janela.
- Para cada dimensão, comparar a distribuição. Dimensão onde os ruins se concentram em um valor e os bons não é candidata. Dimensão onde tudo se distribui igual é descartada.
- Combinações importam: a falha pode exigir *duas* condições (versão nova e tipo de cliente específico).
- Variar o recorte de tempo: comparar com o mesmo período da semana anterior separa sazonalidade de regressão.
- Casos individuais confirmam o agregado: abrir exemplos concretos de eventos ruins e bons e ler campo a campo. Do sintoma agregado ao caso individual, e de volta.
- Em sistemas distribuídos, comparar *traços* completos de uma requisição lenta e de uma rápida: a diferença de estrutura (chamada extra, repetição, espera) localiza o serviço. Ver [Tracing distribuído](./06-tracing-distribuido.md).

### Bisseção

Dividir o espaço de busca ao meio e testar de que lado está o defeito. Aplica-se a:

- **Componentes na cadeia:** verificar a entrada e a saída no ponto médio da pilha de chamadas.
- **Versões:** entre a última versão boa e a primeira ruim.
- **Instâncias, shards, regiões:** metade afetada, metade não.
- **Mudanças:** reverter metade de um conjunto de mudanças simultâneas.
- **Entrada:** reduzir o caso de teste removendo partes enquanto o defeito persiste.

Exige que o teste de cada metade seja confiável e que o defeito seja determinístico no recorte escolhido.

### Técnicas de baixo risco para inspecionar produção

Em ordem crescente de custo e risco:

| Nível | Técnica | Custo/risco principal |
|---|---|---|
| 0 | Ler telemetria já coletada (logs, traços, métricas, eventos de implantação) | Nenhum sobre o serviço; custo de consulta no sistema de telemetria |
| 1 | Consultar estado exposto por pontos de inspeção do próprio componente (configuração efetiva, filas, conexões, caches, versão) | Baixo, se somente leitura e autenticado |
| 2 | Aumentar temporariamente o detalhe de registro, com escopo e prazo | Volume, latência, dados sensíveis |
| 3 | Amostragem de execução por fora do processo (pilhas, contadores do sistema operacional) | Baixo a moderado |
| 4 | Instrumentação dinâmica (sondas inseridas em processo vivo, rastreadores de kernel com buffer) | Moderado; depende do mecanismo |
| 5 | Captura de estado: despejo de memória, de pilhas, captura de pacotes | Pausa do processo, tamanho do arquivo, dados sensíveis no artefato |
| 6 | Espelhamento e reprodução de tráfego em instância isolada | Duplicação de efeitos colaterais se mal feito |
| 7 | Isolar uma instância do tráfego e depurar nela | Perda de capacidade; precisa de folga |
| 8 | Anexar depurador interativo com pontos de parada | Pausa o processo: só em instância já retirada do tráfego |

**Aumento temporário de detalhe.** Níveis de registro ajustáveis em tempo de execução, sem reiniciar, restritos a uma instância, rota, usuário ou requisição marcada; com expiração automática; com orçamento de volume. Registro verboso pode piorar a latência e o problema que se investiga: tratá-lo como intervenção com efeito colateral.

**Instrumentação dinâmica.** Inserir pontos de medição em código em execução, sem implantar. Útil quando a pergunta não foi prevista na instrumentação. Mecanismos que executam em ambiente verificado e com buffer em vez de enviar cada evento para fora do kernel têm sobrecarga e riscos menores; mecanismos que interceptam cada chamada e pausam o processo podem desacelerar o alvo em duas ordens de grandeza e, se interrompidos mal, deixá-lo parado. Antes de usar qualquer rastreador em produção: conhecer seu modelo de custo, testá-lo em ambiente não produtivo, limitar duração e escopo.

**Captura de estado.** Despejo de memória e de pilhas de threads respondem "o que o processo estava fazendo?" para travamentos, vazamentos e deadlocks. Preferir captura em instância já retirada do tráfego (ou réplica do mesmo estado). O artefato contém dados reais: aplica-se retenção curta, armazenamento restrito e acesso auditado.

**Espelhamento e reprodução de tráfego.** Duplicar requisições reais para uma instância candidata cujas respostas são descartadas, ou gravar e reproduzir contra ela. Pré-requisitos: efeitos colaterais externos neutralizados (escritas, e-mails, cobranças), dados pessoais mascarados se o destino tiver controle de acesso mais frouxo, e idempotência. Ver [Intervenções manuais seguras](./23-intervencoes-manuais-seguras-em-producao.md).

**Isolamento de uma instância.** Retirar uma instância suspeita (ou uma instância saudável para comparação) do balanceamento, preservando-a em execução, e inspecioná-la sem pressa e com ferramentas de maior impacto. Antes: verificar que a capacidade restante suporta a carga; marcar a instância para que a automação não a recicle e destrua a evidência.

### Problemas difíceis

**Intermitentes.** Quase sempre determinísticos em alguma condição oculta. Estratégia: capturar *todos* os atributos de cada ocorrência (versão, instância, hora, dados de entrada, estado de dependências), acumular ocorrências e procurar a dimensão comum. Condições candidatas: relógio e fusos, expiração de credenciais ou caches, corrida entre threads, ordem de chegada de mensagens, tamanho de lote, instância específica, vizinho ruidoso, pausas de coleta de memória, esgotamento de recursos (descritores, conexões, threads). Se o dado não foi coletado, instrumentar para a *próxima* ocorrência e documentar o gatilho para capturar estado automaticamente quando a condição for detectada.

**Só sob carga.** Candidatas: filas e saturação (a latência cresce de forma não linear perto da utilização máxima), contenção em recurso compartilhado, esgotamento de pools, limites de taxa, falhas em cascata, retentativas que amplificam carga. Verificar para cada recurso: utilização, saturação (fila) e erros. Considerar que a causa pode ser *a carga de retentativas* geradas pelo próprio incidente.

**Dependentes de dados.** O defeito ocorre com uma forma específica de entrada (tamanho, codificação, valor nulo, cardinalidade, usuário com histórico longo). Separar por atributos do dado, não do tráfego. Casos individuais anômalos são mais informativos que agregados.

**Entre serviços.** O sintoma aparece em um serviço, a causa em outro. Seguir o traço da requisição ruim até o ponto onde a duração ou o resultado diverge; verificar se a divergência é estrutural (chamada extra) ou temporal (espera). Correlação de identificadores entre componentes é pré-condição: ver [Propagação de contexto](./07-propagacao-de-contexto-e-correlacao-de-sinais.md). Dependências e filas: [Observabilidade de dependências](./16-observabilidade-de-dependencias-e-processamento-assincrono.md).

**Cauda de latência.** A média e a mediana escondem o problema. Em operações com ramificação (uma requisição dispara N sub-requisições), a latência da requisição é a do mais lento dos N: um evento raro por componente torna-se comum no total. Investigar: distribuição completa (histogramas, mapas de calor), os eventos acima do percentil alto comparados com os demais, e causas típicas de lentidão esporádica (pausas de coleta de memória, tarefas de fundo, compactação, retentativas, filas locais, manutenção). Técnicas de tolerância à cauda (requisições redundantes, partições pequenas) são de projeto, não de diagnóstico.

### Segurança e privacidade do acesso de diagnóstico

Diagnóstico concentra o acesso mais sensível do sistema: dados reais, capacidade de alterar estado, artefatos copiáveis. Princípios:

- Acesso mínimo, temporário e justificado; a política em si está em [Segurança por design](../seguranca-por-design/) e [Identidade e acesso](../identidade-e-acesso/).
- Toda sessão de diagnóstico é registrada (quem, quando, o que executou, que dados consultou).
- Telemetria não carrega segredos nem dados pessoais em claro; campos sensíveis são mascarados ou tokenizados na origem. Detalhe temporário aumentado herda a mesma regra.
- Artefatos de captura (despejos, pacotes, gravações de tráfego) são classificados como dados de produção: armazenamento restrito, criptografia, expiração, remoção ao fim.
- Preferir ferramentas de leitura com resultado agregado a acesso direto ao dado cru; quando o dado cru for necessário, consultar o mínimo de registros.
- Ações que alteram estado seguem o rito de [Intervenções manuais seguras](./23-intervencoes-manuais-seguras-em-producao.md).

### Quando parar de diagnosticar e apenas mitigar

Parar o diagnóstico e mitigar quando: o impacto ao usuário continua e existe mitigação conhecida, reversível e de baixo risco (reverter a última mudança, desativar a flag, desviar tráfego, adicionar capacidade); a investigação exige técnicas que ampliam o dano (reinício, captura pesada) em instância necessária; ou o tempo de diagnóstico estimado ultrapassa a tolerância do objetivo de nível de serviço (ver [SLO e error budget](./12-slo-e-error-budget.md)). Antes de mitigar, preservar evidência barata (copiar estado, marcar instâncias, salvar consultas e janelas de tempo). Depois de mitigar, a análise das causas continua devida: reabrir a investigação com o sistema estável.

### Vieses cognitivos que desviam a investigação

| Viés | Efeito | Contramedida |
|---|---|---|
| Confirmação | Só se procura evidência a favor da hipótese favorita | Desenhar o teste que *refutaria* a hipótese; ter ao menos duas hipóteses concorrentes |
| Ancoragem | A primeira explicação domina | Registrar a hipótese inicial como uma entre várias; revisitar ao surgir dado novo |
| Culpar o último que mudou | Toda regressão é atribuída à implantação mais recente | Verificar a linha do tempo: o sintoma começou depois da mudança, em todos os recortes? |
| Poste de luz | Procurar onde há telemetria, não onde está o problema | Listar o que *não* é observável e instrumentar |
| Correlação como causa | Séries que se movem juntas são tratadas como relação causal | Procurar causa comum; testar com mudança controlada |
| Navalha de Occam mal aplicada | Exigir causa única quando várias falhas leves se somam | Aceitar explicações compostas quando os dados as sustentam |
| Cavalos e zebras invertidos | Teorias improváveis antes das comuns | Testar primeiro o provável e barato |
| Custo afundado | Insistir na linha de investigação já longa | Marcar tempo máximo por hipótese |
| Visão de túnel em equipe | Todos seguem a mesma pista | Designar alguém para a pista alternativa; pedir olhar externo |
| "Já aconteceu antes" | Assumir recorrência da causa passada | Tratar a causa passada como hipótese, não como conclusão |

### Registro da investigação

Manter, em local compartilhado e com carimbo de tempo: sintoma e janela, hipóteses (com status: aberta, refutada, confirmada), cada teste executado e seu resultado (inclusive negativos), consultas e filtros usados, mudanças feitas no sistema (para poderem ser desfeitas), pessoas e decisões. Resultados negativos eliminam o espaço de busca e evitam repetição. O registro alimenta o postmortem e transforma a investigação em conhecimento reutilizável.

### Tornar o sistema depurável de antemão

Depurar em produção é limitado pelo que foi preparado antes:

- Eventos largos e estruturados por unidade de trabalho, com identificadores de alta cardinalidade e atributos de contexto (versão, instância, coorte, flags ativas).
- Identificador de requisição propagado por todas as chamadas; ver [Propagação de contexto](./07-propagacao-de-contexto-e-correlacao-de-sinais.md).
- Eventos de mudança (implantação, configuração, flag) no mesmo repositório de dados da telemetria, para sobreposição temporal.
- Níveis de registro ajustáveis em tempo de execução, com escopo e expiração.
- Pontos de inspeção de estado somente leitura em cada componente.
- Amostragem que preserve erros e casos lentos; ver [Amostragem](./08-amostragem-e-controle-de-volume-de-telemetria.md).
- Mudanças pequenas, controladas e registradas, para que "o que mudou" seja respondível.
- Documentação em [Runbooks](./19-runbooks-e-automacao-operacional.md) das consultas e técnicas já validadas.

## Regras

1. **DEVE** priorizar mitigação reversível sobre diagnóstico quando o impacto ao usuário estiver em curso. Porque: tempo de dano ao usuário é o custo real; as causas podem ser buscadas depois.
2. **DEVE** delimitar o problema (o quê, quem, onde, quando, quanto, o que mudou) antes de formular hipóteses. Porque: reduz o espaço de busca e evita perseguir sintomas irrelevantes.
3. **DEVE** manter mais de uma hipótese concorrente e desenhar testes que as separem. Porque: uma só hipótese produz viés de confirmação.
4. **DEVE** olhar antes de consertar: coletar dados do comportamento real antes de alterar o sistema. Porque: palpites alterados sem observação criam novas variáveis.
5. **DEVE** alterar uma variável por vez e registrar cada alteração de forma que possa ser desfeita. Porque: mudanças simultâneas impedem atribuir efeito e restaurar o estado original.
6. **DEVE** comparar casos ruins com casos bons em todas as dimensões registradas antes de teorizar sobre a causa. Porque: encontra a dimensão separadora com menos suposições.
7. **DEVE** conhecer o custo e o risco de uma técnica de inspeção antes de usá-la em produção, e escolher a de menor impacto que responda à pergunta. Porque: ferramentas de captura podem desacelerar ou parar o alvo e ampliar o incidente.
8. **DEVE** restringir o aumento de detalhe de registro por escopo (instância, rota, requisição), duração e volume, com expiração automática. Porque: detalhe permanente custa dinheiro, exfiltra dados e degrada o serviço.
9. **DEVE** tratar despejos, capturas de rede e gravações de tráfego como dados de produção sensíveis. Porque: contêm dados reais e podem vazar segredos e dados pessoais.
10. **DEVE** registrar sessões de acesso de diagnóstico (quem, quando, o que, que dados). Porque: auditoria e reconstrução do que foi alterado.
11. **DEVE** manter linha do tempo cronológica da investigação com hipóteses, testes, resultados e mudanças. Porque: evita repetição, apoia trabalho em equipe e alimenta o postmortem.
12. **DEVE** confirmar que o problema desapareceu e que foi a correção que o fez desaparecer por comparação de coortes (parte com a correção, parte sem) ou reprodução em ambiente isolado. Reaplicar o defeito em produção só em recorte mínimo, reversível e sem impacto ao usuário. Porque: defeitos não desaparecem sozinhos; intermitentes parecem curados.
13. **DEVE** preservar evidência barata antes de reiniciar, reciclar ou reverter. Porque: depois da ação, o estado que explica a causa se perde.
14. **DEVERIA** dar preferência à análise guiada por dados sobre a guiada por intuição quando a falha for nova ou o investigador não conhecer o componente. Porque: a intuição só reconhece padrões já vistos.
15. **DEVERIA** verificar mudanças recentes (implantações, configuração, flags, dados, carga, dependências) como primeira linha do diagnóstico. Porque: sistemas continuam se comportando como antes até que algo mude.
16. **DEVERIA** usar bisseção sempre que houver ordenação do espaço (versões, componentes, instâncias, mudanças). Porque: converge em logaritmo do tamanho do espaço.
17. **DEVERIA** testar primeiro as hipóteses mais prováveis e de menor risco. Porque: otimiza o tempo até a resolução com o menor risco de dano.
18. **DEVERIA** limitar o tempo por hipótese e pedir segunda opinião ao ultrapassá-lo. Porque: contraria custo afundado e visão de túnel.
19. **DEVERIA** verificar as próprias ferramentas e suposições ("conferir a tomada"): dashboards com consulta correta, relógios sincronizados, filtro certo. Porque: parte relevante dos becos sem saída vem de leitura errada da evidência.
20. **DEVERIA** instrumentar para a próxima ocorrência quando o dado necessário não existir, em vez de insistir com os dados disponíveis. Porque: intermitentes só se resolvem com mais evidência.
21. **DEVERIA** relatar sintomas observados, não teorias, ao pedir ajuda. Porque: teorias contaminam o olhar do outro.
22. **EVITAR** reiniciar como primeira ação sem preservar evidência quando a causa for desconhecida e o impacto tolerável. Porque: destrói estado (memória, pilhas, filas) e o problema volta sem explicação.
23. **EVITAR** depuradores interativos com pausa em instâncias que atendem tráfego. Porque: congelam requisições e podem causar falha em cadeia.
24. **EVITAR** atribuir à "última mudança" sem verificar que o início do sintoma coincide em todos os recortes. Porque: correlação temporal sem verificação gera reversões inúteis e sensação falsa de resolução.
25. **EVITAR** explicações "é aleatório" ou "foi a rede" sem evidência. Porque: toda falha tem condição lógica; atribuir ao acaso interrompe a investigação.
26. **EVITAR** depender de acesso permanente e amplo a produção como método de diagnóstico. Porque: concentra risco e indica telemetria insuficiente.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Impacto ao usuário em curso e mitigação reversível conhecida | Mitigar agora, preservar evidência, diagnosticar depois | Diagnosticar com técnicas de baixo risco enquanto monitora o impacto |
| Sintoma sem hipótese | Delimitar, visualizar, comparar bons e ruins por dimensão, iterar | Testar a hipótese mais provável e barata |
| A telemetria tem eventos largos com alta cardinalidade | Fatiar por dimensões e comparar | Instrumentar o contexto que falta e usar bisseção por componente/versão |
| Degrau súbito no gráfico | Sobrepor eventos de mudança (implantação, configuração, flag, dependência) | Procurar acúmulo (vazamento, crescimento de dado) ou sazonalidade |
| Defeito em fração pequena das requisições | Procurar dimensão comum (instância, dado, coorte) nos casos ruins | Procurar causa global (recurso esgotado, dependência) |
| Defeito em todas as requisições, determinístico | Bisseção de componentes ou versões | Tratar como intermitente: capturar atributos |
| Conjunto de mudanças simultâneas | Reverter metade e observar | Reverter a mudança única |
| Pergunta não prevista na instrumentação | Aumentar detalhe com escopo e prazo, ou usar instrumentação dinâmica de baixo custo | Ler dados existentes e inferir |
| Instância suspeita e capacidade excedente | Retirar do tráfego, marcar, inspecionar a fundo | Inspecionar com técnicas de nível 0 a 4 sem retirar |
| Necessidade de reproduzir com tráfego real | Espelhar para instância isolada com efeitos colaterais neutralizados | Gravar casos individuais e reproduzir de forma manual e controlada |
| Intermitente, sem dado suficiente | Instrumentar para capturar estado automaticamente quando a condição for detectada | Se a condição for conhecida, forçá-la em ambiente isolado |
| Só sob carga | Verificar utilização, saturação e erros por recurso; checar retentativas | Verificar tamanho e dependência dos dados |
| Cauda de latência | Distribuição completa e comparação do traço lento com o rápido | Verificar efeito de ramificação e tarefas de fundo |
| Despejo ou captura de rede necessária | Fazê-lo em instância retirada; aplicar retenção e acesso restritos | Preferir amostragem de pilhas externa de baixo custo |
| Hipótese consumiu o tempo máximo | Descartar ou escalar; pedir olhar externo | Continuar com novo teste definido |
| Mitigação aplicada | Retomar a análise das causas com o sistema estável | Se a mitigação não funcionou, retomar o diagnóstico |

> Nota (posição minoritária): parte da literatura de depuração clássica enfatiza "fazer falhar" (reproduzir de forma confiável) como regra central e a reprodução em ambiente controlado como etapa de prova de causa. A posição dominante em sistemas vivos é que, para falhas que dependem de dados, carga e interação reais, a reprodução local frequentemente é impraticável; a prova de causa se faz por comparação de coortes, mudança controlada e reversão em produção, com reprodução isolada quando viável.

> Nota (posição minoritária): alguns defendem a investigação por intuição e experiência como mais eficiente que a metódica. Evidências de estudos sobre depuração indicam que especialistas simplesmente formam hipóteses mais corretas, o que apoia o método (hipóteses explícitas e refutáveis) como forma de ensinar e escalar essa competência.

## Checklist

**Ao planejar**

- [ ] Eventos largos por unidade de trabalho, com identificadores de alta cardinalidade e contexto de versão, instância e coorte.
- [ ] Identificador de requisição propagado e presente em todos os registros.
- [ ] Eventos de mudança (implantação, configuração, flag) disponíveis junto à telemetria.
- [ ] Níveis de registro ajustáveis em tempo de execução, por escopo, com expiração e orçamento de volume.
- [ ] Pontos de inspeção de estado somente leitura em cada componente, autenticados.
- [ ] Amostragem que retém erros e casos lentos.
- [ ] Mascaramento de dados sensíveis na origem da telemetria.
- [ ] Caminho documentado para retirar uma instância do tráfego sem reciclagem automática.
- [ ] Ferramentas de captura (pilhas, despejos, rastreadores) testadas em ambiente não produtivo, com custo conhecido.
- [ ] Acesso de diagnóstico mínimo, temporário e auditado.
- [ ] Modelo de registro da investigação e local compartilhado definidos.
- [ ] Mecanismo de reversão rápida para implantações, configuração e flags.

**Ao revisar**

- [ ] O problema foi delimitado (o quê, quem, onde, quando, quanto, o que mudou)?
- [ ] Há pelo menos duas hipóteses e um teste que as separa?
- [ ] A comparação entre casos bons e ruins cobriu todas as dimensões disponíveis?
- [ ] A técnica de inspeção usada tinha custo e risco conhecidos e escopo limitado?
- [ ] Aumento de detalhe tinha escopo, prazo e foi revertido?
- [ ] Artefatos sensíveis foram armazenados com acesso restrito e removidos?
- [ ] Mudanças feitas durante a investigação foram uma por vez e registradas?
- [ ] Evidência foi preservada antes de reiniciar ou reverter?
- [ ] A cura foi confirmada com causalidade (não só sumiço do sintoma)?
- [ ] Resultados negativos foram registrados?
- [ ] Houve lacuna de observabilidade? Se sim, existe item de ação para fechá-la?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Investigação começa abrindo painéis agregados e tentando "sentir" a causa | Partir do gatilho, delimitar, depois comparar bons e ruins por dimensão |
| Só métricas agregadas; perguntas novas exigem nova implantação de instrumentação | Eventos largos com alta cardinalidade; ver [Logs estruturados](./03-logs-estruturados.md) |
| "Reiniciamos e passou" sem registro | Preservar evidência antes de reiniciar; registrar; abrir item de análise das causas |
| Várias mudanças aplicadas ao mesmo tempo "para ver se melhora" | Uma variável por vez; registro de cada mudança |
| Registro verboso ligado globalmente e esquecido | Escopo, prazo e expiração automática |
| Rastreador pesado executado em instância que atende tráfego crítico | Retirar instância do tráfego; usar técnica de menor custo; testar antes |
| Despejo de memória em diretório compartilhado, sem expiração | Armazenamento restrito, criptografia, retenção curta, remoção |
| Acesso de administrador amplo e permanente "para investigar" | Acesso mínimo, temporário, auditado; fechar a lacuna de telemetria |
| Toda regressão é atribuída à implantação mais recente | Verificar linha do tempo em todos os recortes antes de reverter |
| A hipótese favorita é defendida; dados contrários são ignorados | Teste de refutação; segunda hipótese; olhar externo |
| Investigação sem anotações; a pessoa de plantão seguinte recomeça | Registro com carimbo de tempo e status das hipóteses |
| Média e mediana usadas para investigar queixas de lentidão | Distribuição completa; foco nos casos acima do percentil alto |
| Falha intermitente declarada "não reproduzível" e arquivada | Capturar atributos de cada ocorrência; instrumentar para a próxima |
| Depurador interativo com pausa em instância com tráfego | Retirar a instância do tráfego antes |
| Espelhamento de tráfego que repete cobranças ou envia e-mails | Neutralizar efeitos colaterais no destino do espelho; verificar idempotência |
| Diagnóstico continua enquanto o usuário sofre e existe reversão simples | Reverter primeiro; diagnosticar com o sistema estável |
| Mitigado o sintoma, ninguém investiga a causa | Item obrigatório de análise das causas (fatores contribuintes) e revisão posterior |

## Exemplo agnóstico

Investigação de um aumento de lentidão sem hipótese, usando eventos largos (esquema neutro).

```
-- Evento por requisição (campos relevantes)
evento {
  carimbo, id_requisicao, rota, status, duracao_ms,
  versao_servico, id_instancia, regiao, tipo_cliente,
  id_cliente, tamanho_payload, resultado_dependencia_x,
  flags_ativas[], id_traco,
  sample_rate            -- quantos eventos este representa (ver tópico 08)
}

-- 1. Definir: alerta "p99 de duracao_ms acima do limite, desde 14:05"
-- 2. Visualizar: distribuição de duracao_ms por minuto; confirmar
--    degrau às 14:05 e que a mediana quase não mudou (problema na cauda).

-- 3. Investigar: separar casos ruins de bons na mesma janela
ruins  = SELECT * FROM evento
         WHERE carimbo BETWEEN '14:05' AND '14:30' AND duracao_ms > limite
bons   = SELECT * FROM evento
         WHERE carimbo BETWEEN '14:05' AND '14:30' AND duracao_ms <= limite

para cada dimensao em [rota, versao_servico, id_instancia, regiao,
                       tipo_cliente, resultado_dependencia_x, flags_ativas]:
    -- lentos e bons são amostrados a taxas diferentes: pesar cada evento
    dist_ruins = distribuicao(ruins, dimensao, peso = sample_rate)
    dist_bons  = distribuicao(bons,  dimensao, peso = sample_rate)
    -- evento sem sample_rate: excluir e contar quantos foram excluídos
    diferenca[dimensao] = distancia(dist_ruins, dist_bons)

ordenar diferenca decrescente
-- Saída hipotética:
--   versao_servico = 'v42'      -> 91% dos ruins, 8% dos bons
--   flags_ativas contém 'consulta_por_item' -> 90% dos ruins, 7% dos bons (ligada com v42)
--   tipo_cliente = 'atacado'    -> 64% dos ruins, 40% dos bons
--   id_instancia                -> distribuição uniforme (descartar)
--   regiao                      -> distribuição uniforme (descartar)

-- 4. Avaliar: hipótese H1 = "v42 introduz lentidão"; H2 = "atacado"
--    explica parte (confundido com a distribuição de v42).
--    Refinar: dentro de v42, comparar atacado vs. varejo.
--    Resultado: lentidão em v42 só quando tamanho_payload é grande.

-- Caso individual: abrir 3 traços ruins e 3 bons de v42; ver que o ruim
-- tem 40 chamadas repetidas à dependência (consulta por item, sem lote).

-- Teste de causalidade (baixo risco): desativar a flag 'consulta_por_item'
-- em 5% das instâncias (reversível); p99 desse recorte volta ao normal.
-- Mitigação: reverter a flag em 100%. Registro: hipóteses, consultas,
-- resultados, horário das mudanças. Fatores contribuintes e correção: item posterior.
```

Aumento temporário de detalhe com expiração (pseudocódigo):

```
pedir_detalhe(escopo = {rota: '/pedidos', instancia: 'i-17'},
              nivel = 'depuracao', duracao = 15min,
              orcamento_volume = 50 MB, solicitante, motivo)
  -> registra auditoria
  -> aplica em tempo de execução, sem reiniciar
  -> ao expirar o prazo ou estourar o orçamento: reverte para o nível normal
  -> campos sensíveis seguem mascarados em qualquer nível
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 12 "Effective Troubleshooting" — https://sre.google/sre-book/effective-troubleshooting/ — embasa: método hipotético-dedutivo, armadilhas comuns, triagem, bisseção, "o que mudou por último", teste e tratamento, resultados negativos, identificadores de requisição para facilitar o diagnóstico.
- Agans, David J., *Debugging: The 9 Indispensable Rules for Finding Even the Most Elusive Software and Hardware Problems* (resumo das nove regras por resenha técnica) — https://dwheeler.com/essays/debugging-agans.html — embasa: olhar antes de consertar, dividir para conquistar, uma mudança por vez, registro de auditoria, conferir suposições e ferramentas, confirmar a cura.
- Zeller, Andreas, *Why Programs Fail: A Guide to Systematic Debugging* (página oficial do livro) — https://www.whyprogramsfail.com/ — embasa: depuração sistemática e o princípio de que técnicas podem ser automatizadas (detalhe do conteúdo por capítulo não aberto; citado por conhecimento consolidado: cap. 6 "Scientific Debugging" e cap. 13 "Isolating Failure Causes" — redução do caso de teste e isolamento de causas, confirmadas pelas demais fontes abertas).
- Majors, Fong-Jones, Miranda, *Observability Engineering*, cap. 8 (não aberto: citado por conhecimento consolidado, cap. 8 "Analyzing Events to Achieve Observability" na 1ª edição; a regra sobre laço central de análise foi confirmada na documentação aberta abaixo) — embasa: depuração guiada por dados, eventos largos e comparação de dimensões.

**Artigos/papers**

- Dean, Barroso, "The Tail at Scale", CACM 2013 (página com resumo) — https://research.google/pubs/the-tail-at-scale/ — embasa: picos de latência irrelevantes em sistemas pequenos dominam em sistemas grandes; a cauda cresce com escala e utilização (técnicas detalhadas do artigo não abertas).
- Facebook, "Scuba: Diving into Data at Facebook", VLDB 2013 (resumo) — https://research.facebook.com/publications/scuba-diving-into-data-at-facebook/ — embasa: análise interativa e em tempo quase real de eventos para depuração de desempenho, regressões de código e relatórios de defeito.

**Blogs**

- Julia Evans, "How I got better at debugging" — https://jvns.ca/blog/2015/11/22/how-i-got-better-at-debugging/ — embasa: observar o comportamento real, comparar com caso conhecido bom, escrever o que foi tentado, assumir causa lógica.
- Julia Evans, "A way to categorize debugging skills" — https://jvns.ca/blog/2022/08/30/a-way-to-categorize-debugging-skills/ — embasa: categorias de conhecimento de depuração e a evidência de que especialistas formam hipóteses mais corretas.
- Brendan Gregg, "strace Wow Much Syscall" — https://www.brendangregg.com/blog/2014-05-11/strace-wow-much-syscall.html — embasa: sobrecarga de rastreadores que pausam o processo por chamada (desaceleração acima de 100x, risco de deixar o alvo parado) e alternativas com buffer.
- Brendan Gregg, "Choosing a Linux Tracer" — https://www.brendangregg.com/blog/2015-07-08/choosing-a-linux-tracer.html — embasa: níveis de segurança e custo de rastreadores, testar em ambiente não produtivo antes, abordagem em camadas.
- Charity Majors, "Yes, I Test in Production (And So Do You)" (resumo da palestra) — https://www.honeycomb.io/blog/yes-i-test-in-production-and-so-do-you — embasa: instrumentação e observabilidade como pré-requisito para investigar produção.

**Sites/guias de referência**

- Honeycomb, "The Core Analysis Loop" — https://docs.honeycomb.io/concepts/core-analysis-loop/ — embasa: laço definir, visualizar, investigar, avaliar; eventos estruturados de alta cardinalidade; comparação automatizada de todas as dimensões dentro e fora da anomalia.
- Brendan Gregg, "The USE Method" — https://www.brendangregg.com/usemethod.html — embasa: utilização, saturação e erros por recurso; recursos de software e limites de nuvem; iterar porque pode haver vários problemas.
