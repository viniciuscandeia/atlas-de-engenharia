---
assunto: seguranca-por-design
topico: trilha-de-auditoria-e-deteccao
resumo: "Como registrar eventos de segurança com campos mínimos, integridade verificável, separação de quem é auditado, prevenção de injeção e vazamento nos registros, e como transformar a trilha em detecção e investigação."
quando_ler: "ao definir quais eventos de segurança o sistema registra, ao projetar armazenamento de auditoria, ao escrever regras de alerta ou ao preparar o sistema para investigação forense"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/04-validacao-como-defesa-e-injecao, seguranca-por-design/08-criptografia-aplicada, seguranca-por-design/09-gestao-de-chaves-criptograficas, seguranca-por-design/10-gestao-de-segredos, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/12-seguranca-da-camada-de-dados, seguranca-por-design/17-gestao-de-vulnerabilidades-e-resposta-a-incidentes, seguranca-por-design/18-abuso-e-fraude, seguranca-por-design/19-privacidade-por-design, observabilidade-e-operacao, identidade-e-acesso]
---
# Trilha de auditoria de segurança e detecção

## Conceitos

**Trilha de auditoria de segurança** é o registro cronológico, atribuível e protegido de eventos que importam para responder "quem fez o quê, em qual objeto, quando, de onde e com qual resultado". Ela existe para quatro usos: detectar abuso em andamento, investigar depois do fato, prestar contas (a pessoas, a clientes, a reguladores) e dissuadir. Se um desses usos não for atendido, o evento provavelmente não pertence à trilha.

**Trilha de auditoria não é registro operacional.** Registro operacional serve a quem opera o sistema (depuração, desempenho, capacidade); pode ser amostrado, descartado e lido por muita gente. Trilha de auditoria serve a quem precisa de prova; não pode ser amostrada, tem integridade verificável, leitura restrita e autor do evento distinto de quem administra o armazenamento. Os dois podem compartilhar formato e transporte, mas não armazenamento nem permissões. Observabilidade genérica está em [../observabilidade-e-operacao/](../observabilidade-e-operacao/).

**Modelo mental de ameaça à trilha.** O atacante que ganha controle de um componente tentará (1) apagar ou alterar o que já foi registrado, (2) impedir novos registros, (3) forjar registros de outra pessoa, (4) injetar texto que confunda quem lê, (5) inundar a trilha para esconder o sinal ou esgotar o armazenamento. A trilha deve ser projetada contra o *insider* privilegiado, inclusive o administrador do próprio sistema, e não apenas contra o atacante externo.

**Resistência versus evidência de adulteração.** Nenhum método criptográfico impede que quem controla a máquina apague registros; o que se garante é que alteração, remoção ou reordenação de registros anteriores seja *detectável* por um verificador. Detecção exige que alguém verifique: sem auditoria periódica, a evidência de adulteração é decorativa.

**Encadeamento e compromissos.** Cada registro carrega um valor que depende do registro anterior (cadeia de resumos criptográficos). Alterar um registro quebra todos os valores seguintes. A cadeia simples tem dois limites: prova de pertinência custa tempo linear, e quem controla o gravador pode reescrever a cadeia inteira a partir do ponto alterado se não houver âncora externa. Soluções: (a) âncora periódica do último valor da cadeia em outro domínio de confiança; (b) árvore de histórico (estrutura em árvore de resumos) que produz provas de pertinência e de consistência de tamanho logarítmico; (c) autenticação com chave que evolui por função unidirecional, de modo que, após o comprometimento, o atacante não consegue forjar nem reescrever registros anteriores (integridade "para frente").

**Não repúdio e atribuição.** Atribuição é ligar o evento a uma identidade autenticada, com o método de autenticação e a sessão registrados. Não repúdio é a propriedade mais forte de impedir que o autor negue a ação; ela depende de assinatura com chave sob controle exclusivo do autor ou de testemunha independente, e de uma trilha cuja integridade o autor não controla. Na prática, a maioria dos sistemas entrega atribuição forte e prova de integridade da trilha, não não-repúdio criptográfico; declare qual dos dois foi entregue.

**Detecção.** Detecção é a transformação de eventos em sinais acionáveis. Quatro famílias: regras sobre eventos de alto sinal (ações administrativas fora de janela, desativação de registro), limiares e frequência (falhas repetidas, uso excessivo), correlação entre fontes (mesma identidade em dois lugares incompatíveis) e iscas (ativos sem uso legítimo, cujo toque já é sinal). Um catálogo público de táticas e técnicas de adversários serve de lista de cobertura: mapeie cada regra a uma técnica e identifique lacunas.

**Falha de registro e monitoramento como categoria de risco.** Registro insuficiente, ausência de alerta, injeção em registros e dados sensíveis dentro dos registros aparecem nos catálogos de risco de aplicação como uma categoria própria, porque o impacto é indireto: o atacante permanece por meses porque ninguém vê. Ver [./03-owasp-top-ten-e-catalogos-de-riscos.md](./03-owasp-top-ten-e-catalogos-de-riscos.md).

## Regras

### Quais eventos registrar

1. **DEVE** registrar todas as decisões de autenticação (sucesso e falha, método usado, motivo da falha em código interno) e de autorização negada. Porque: falhas repetidas e negações são o primeiro rastro de reconhecimento e de força bruta.
2. **DEVE** registrar mudanças de identidade, credenciais, fatores de autenticação, papéis, permissões e pertencimento a grupos, com valor anterior e novo (sem segredos). Porque: escalada de privilégio é o evento de maior valor investigativo.
3. **DEVE** registrar toda ação administrativa e todo uso de conta privilegiada, compartilhada, padrão ou de emergência. Porque: é o ponto onde o insider e o atacante com credencial roubada operam; conta de emergência deve gerar alerta ao ser usada.
4. **DEVE** registrar leitura, criação, alteração, exportação e exclusão de dados sensíveis, e importações e exportações em massa. Porque: acesso a dados sensíveis é o que reguladores e vítimas perguntam primeiro; sem registro de leitura não há como delimitar um vazamento.
5. **DEVE** registrar o uso, a criação, a rotação e a revogação de chaves e segredos (nunca o valor). Porque: permite reconstruir quem poderia ter decifrado o quê. Ver [./09-gestao-de-chaves-criptograficas.md](./09-gestao-de-chaves-criptograficas.md) e [./10-gestao-de-segredos.md](./10-gestao-de-segredos.md).
6. **DEVE** registrar eventos do ciclo de vida de sessões e tokens: criação, renovação, expiração, encerramento, revogação, reutilização de token revogado e uso após expiração. Porque: reutilização de credencial invalidada é sinal de roubo.
7. **DEVE** registrar falhas de validação de entrada e de saída, violações de protocolo, falhas de decodificação, falhas de desserialização e falhas de verificação de certificado em conexões de saída. Porque: são sondagens de ataque; severidade se avalia por repetição e contexto, e não por evento isolado.
8. **DEVE** registrar o ciclo de vida do próprio registro: início, parada, pausa, reconfiguração, falha de gravação, perda de conexão com o armazenamento e mudança de configuração de monitoramento. Porque: atacantes desligam o registro antes de agir; o silêncio precisa ser um evento.
9. **DEVE** registrar mudanças de configuração e de implantação com efeito de segurança (regras de rede, políticas, parâmetros de autenticação, versões implantadas). Porque: explica "o que mudou antes do incidente".
10. **DEVERIA** registrar violações de lógica de negócio suspeitas (passo fora de ordem, limite excedido, valores incoerentes, indícios de fraude). Porque: ataques de lógica não geram erro técnico; ver [./18-abuso-e-fraude.md](./18-abuso-e-fraude.md).
11. **DEVERIA** definir o conjunto de eventos a partir do modelo de ameaças, e não de um checklist genérico. Porque: checklist sem critério produz "fog de alarmes" que esconde os eventos que importam. Ver [./02-modelagem-de-ameacas.md](./02-modelagem-de-ameacas.md).
12. **EVITAR** registrar o que não tem uso definido (detecção, investigação, prestação de contas ou obrigação legal). Porque: volume sem uso custa armazenamento, aumenta a superfície de vazamento e afoga a análise.

### Campos mínimos de cada registro

13. **DEVE** incluir em todo registro: instante do evento e instante do registro (ambos em formato internacional com fuso explícito, UTC de preferência), identificador do evento com versão do esquema, tipo de evento de um vocabulário fechado, resultado (sucesso, falha, negado), severidade, identificador de correlação da interação ou transação, componente emissor com versão, e identidade do autor (humano ou máquina) com tipo. Porque: responde "quando, onde, quem, o quê" sem reconstrução manual.
14. **DEVE** incluir o objeto afetado (tipo e identificador), a ação, o motivo da decisão quando houver, origem de rede, agente do cliente e o identificador de sessão *derivado* (resumo, nunca o valor real). Porque: o valor da sessão em claro é credencial utilizável.
15. **DEVE** registrar, para ações em nome de outra pessoa (suporte, personificação, delegação), tanto o ator real quanto a identidade efetiva. Porque: sem os dois, a atribuição é falsa.
16. **DEVE** usar um vocabulário de eventos estável, com nomes e campos padronizados na organização (prefixo de categoria, verbo, objeto; por exemplo `authn_login_fail`), com comprimentos e formatos definidos. Porque: regras de detecção e consultas dependem de nomes que não mudam entre componentes.
17. **DEVERIA** registrar a confiança do relógio quando o emissor não é controlado (dispositivo do usuário): deslocamento medido ou nível de confiança. Porque: o instante informado por cliente não é prova.
18. **DEVERIA** gravar detalhes extensos (corpos de requisição, pilhas de erro) em campo ou tabela separados, com controle de acesso próprio. Porque: mantém o registro principal pequeno, consultável e livre de dados que exigem proteção maior.

### O que nunca registrar

19. **DEVE NUNCA** registrar senhas (corretas ou tentadas), segredos de sessão, tokens de acesso, chaves criptográficas, cadeias de conexão, números completos de cartão ou conta, identificadores governamentais completos, nem código-fonte. Porque: a trilha tem mais leitores que o cofre de segredos; qualquer segredo gravado vira credencial vazada.
20. **DEVE** mascarar, resumir com hash com chave mantida em cofre ou cifrar dados que precisam ser correlacionáveis mas não legíveis (hash sem chave de CPF, telefone ou e-mail se desfaz por tentativa); usar pseudônimo estável quando a identidade real não é necessária ao propósito. Porque: preserva a correlação sem expor a pessoa. Ver [./19-privacidade-por-design.md](./19-privacidade-por-design.md).
21. **DEVE** classificar cada campo do esquema de registro (público, interno, restrito) e impedir, no código emissor, que campo de classe superior à do armazenamento seja gravado. Porque: a barreira deve ser estrutural, não depender de disciplina de cada desenvolvedor.
22. **DEVE** tratar a tentativa de login com nome de usuário digitado como dado não confiável: registrar, mas sem presumir que seja identidade válida (usuários digitam senha no campo de nome). Porque: é fonte frequente de vazamento de senha na trilha.
23. **EVITAR** descartar eventos de usuários "conhecidos" ou internos para reduzir ruído. Porque: o insider e a conta comprometida são justamente conhecidos; use sinalizador de classificação e filtre na análise, não na coleta.
24. **EVITAR** gravar dados pessoais sem base legal e finalidade definidas; retenção e direitos do titular estão em [../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/) e [./19-privacidade-por-design.md](./19-privacidade-por-design.md).

### Prevenção de injeção e abuso nos registros

25. **DEVE** emitir registros em formato estruturado com escape garantido pelo codificador (campos tipados), e não em texto livre concatenado. Porque: quebra de linha e delimitadores em entrada do usuário forjam registros falsos.
26. **DEVE** manter o modelo de mensagem constante e passar valores como parâmetros; valor do usuário nunca compõe o modelo. Porque: evita que o conteúdo do dado seja interpretado como formato ou expressão pelo emissor.
27. **DEVE** neutralizar quebras de linha, caracteres de controle e delimitadores do formato de saída, limitar o comprimento de cada campo e o tamanho total do evento, e codificar para o contexto de exibição (HTML, planilha, terminal) na hora da leitura. Porque: a trilha é lida por pessoas e ferramentas; o ataque pode visar o leitor. Ver [./04-validacao-como-defesa-e-injecao.md](./04-validacao-como-defesa-e-injecao.md).
28. **DEVE** tratar campos vindos de outras zonas de confiança como não confiáveis; quando malformados, substituir ou omitir o campo, registrar a falha com contexto limitado e manter o evento. Porque: descartar o evento inteiro deixa o atacante escolher o que some.
29. **DEVE** aplicar defesa contra injeção de consulta quando a trilha é gravada em banco (consulta parametrizada, conta de gravação restrita). Porque: a trilha herda todas as classes de injeção do destino.
30. **DEVE** impor cota e limitação de taxa por origem de evento, com alerta quando o volume sai do padrão, e garantir que a inundação de registros não esgote disco nem derrube o serviço. Porque: inundar é técnica de cobertura e de negação de serviço.
31. **DEVE** garantir que a falha do registro não vaze informação nem derrube silenciosamente a decisão de segurança: defina por evento se a falha de gravação bloqueia a operação (operações críticas: falhar fechado) ou enfileira localmente com alerta (demais: falhar aberto, com buffer durável). Porque: falhar aberto sem alerta deixa o atacante operar sem rastro; falhar fechado em tudo cria negação de serviço.
32. **EVITAR** ações automáticas disparadas por registro (bloqueio de conta, banimento) sem salvaguarda. Porque: o atacante forja entradas ou provoca falhas de terceiros para negar serviço a vítimas.

### Integridade, armazenamento e separação

33. **DEVE** enviar os registros de auditoria em tempo quase real para um destino que o emissor não consiga alterar nem apagar, em domínio administrativo e de credenciais distinto do sistema auditado. Porque: o atacante que toma o componente costuma apagar rastros locais; uma cópia remota o obriga a comprometer um segundo sistema.
34. **DEVE** usar, no armazenamento da trilha, modo somente de acréscimo: o emissor tem permissão de gravar e nunca de ler, alterar ou apagar; quem lê não grava; quem administra a infraestrutura não tem permissão sobre o conteúdo. Porque: separa o papel auditado do papel que garante a evidência. Ver [./11-menor-privilegio-e-isolamento.md](./11-menor-privilegio-e-isolamento.md).
35. **DEVE** separar em segmentos distintos de rede e de permissão o coletor, o armazenamento, o carregador e a interface de consulta, com aplicações e portas distintas para escrita e leitura. Porque: o comprometimento de um estágio não dá poder sobre os demais.
36. **DEVE** tornar adulteração detectável: cada registro carrega valor de encadeamento que depende do anterior (resumo criptográfico do registro mais o valor anterior), com numeração sequencial sem lacunas, e o último valor é periodicamente ancorado fora do alcance do gravador (outro domínio, mídia imutável, terceiro). Porque: sem âncora externa, quem controla o gravador reescreve a cadeia inteira; sem numeração, a remoção do final é invisível.
37. **DEVE** executar verificação automática e periódica da cadeia por um verificador independente do gravador, comparando o valor recalculado com cada âncora publicada (assinatura conferida), e alertar quando falhar, quando faltar âncora, quando houver lacuna de numeração ou quando um lote esperado não chegar. Porque: evidência de adulteração só funciona se alguém verifica, e uma cadeia reescrita por inteiro é coerente consigo mesma: só a âncora a denuncia.
38. **DEVERIA**, em volume alto ou com muitos emissores, usar estrutura em árvore de histórico com compromissos assinados e provas de consistência entre compromissos, e distribuir compromissos a mais de um auditor. Porque: provas de tamanho logarítmico permitem auditar com frequência; compromissos em mais de um auditor impedem que o gravador mostre visões diferentes do passado.
39. **DEVERIA**, em emissor que pode ser capturado, derivar a chave de autenticação de cada registro por função unidirecional a partir da anterior e destruir a anterior logo após o uso, com verificador confiável guardando a chave inicial. Porque: o atacante que chega depois não forja nem reescreve registros anteriores à captura.
40. **DEVE** gravar registros de fechamento e de início (marcador de encerramento normal, marcador de início com confirmação do verificador). Porque: sem marcadores, apagar o arquivo inteiro ou o final é indistinguível de "nunca existiu".
41. **DEVE** proteger a chave de assinatura ou de autenticação da trilha como chave de alto valor, fora do alcance de quem opera o sistema auditado. Porque: quem tem a chave refaz a cadeia com aparência válida. Ver [./09-gestao-de-chaves-criptograficas.md](./09-gestao-de-chaves-criptograficas.md).
42. **DEVE** registrar e monitorar todo acesso de leitura, exportação e administração à própria trilha e às suas configurações, e revisar periodicamente quem tem leitura. Porque: metadados de acesso também revelam dados sobre pessoas e a trilha é alvo.
43. **DEVE** proteger a trilha em trânsito com canal autenticado e cifrado, verificando a origem do emissor. Porque: sem autenticação do emissor, qualquer rede interna injeta eventos.
44. **DEVERIA** cifrar a trilha em repouso e, quando o risco justificar, usar cifra assimétrica na escrita (quem grava só consegue cifrar; a chave de leitura fica separada e é rotacionada por período). Porque: limita o acesso agregado e reduz o dano de acesso indevido ao armazenamento.
45. **DEVE** definir a política de retenção como decisão separada, com prazo mínimo para detecção e obrigações legais e prazo máximo por privacidade; este tópico não a define. Ver [../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/). Porque: apagar cedo destrói evidência e guardar demais amplia exposição.

### Tempo

46. **DEVE** sincronizar o relógio de todos os servidores e dispositivos sob controle com fontes de tempo confiáveis e monitorar o desvio como evento. Porque: correlacionar eventos entre componentes depende de relógios comparáveis; desvio é também sinal de adulteração.
47. **DEVE** registrar sempre o instante do evento e o do registro, e usar UTC com fuso explícito. Porque: a diferença entre os dois mede atraso e revela retroatividade.
48. **DEVERIA** ter ordem causal independente do relógio (numeração sequencial por emissor, identificador de correlação). Porque: relógio pode regredir ou ser manipulado; a sequência não.
49. **DEVE** tratar o instante informado por cliente como dado não confiável; o servidor carimba o próprio instante. Porque: o cliente pode mentir sobre quando agiu.

### Auditoria de ações administrativas e de acesso a dados sensíveis

50. **DEVE** gerar o registro administrativo no mesmo caminho de código (ou transação) da ação, de modo que a ação não ocorra sem o registro correspondente. Porque: registros geridos por rotina separada se perdem em falhas parciais.
51. **DEVE** exigir justificativa e identificador de chamado para acesso humano a dados sensíveis de produção (suporte, depuração, consulta direta ao banco) e registrar cada acesso. Porque: acesso sem registro é indistinguível de vazamento interno.
52. **DEVERIA** aplicar dupla autorização ou aprovação a ações administrativas de impacto alto (exclusão em massa, alteração de papéis privilegiados, desativação de registro). Porque: um comprometimento isolado não basta para a ação nem para apagar o rastro. Ver [./01-principios-de-design-seguro.md](./01-principios-de-design-seguro.md).
53. **DEVERIA** registrar leituras de dados sensíveis por padrão de acesso (quem, qual conjunto, quantos registros), e não apenas por consulta individual, quando o volume tornar o registro individual inviável. Porque: preserva a capacidade de delimitar escopo sem custo proibitivo.
54. **DEVE** garantir que o usuário titular veja, quando aplicável, o histórico de acessos e ações sobre a própria conta, derivado da trilha com campos filtrados. Porque: o titular detecta abuso que o sistema não vê.

### Detecção, iscas e alertas

55. **DEVE** começar com poucas detecções de alto valor e baixo ruído, medir a precisão de cada uma e só então ampliar. Porque: alerta que ninguém age é pior que nenhum: treina a ignorar.
56. **DEVE** implementar, no mínimo, as detecções: (a) parada, redução abrupta ou lacuna de eventos de uma fonte; (b) falha de verificação de integridade da trilha; (c) apagamento, rotação anormal ou alteração de configuração de registro; (d) uso de conta de emergência ou padrão; (e) criação ou elevação de conta privilegiada fora de processo conhecido; (f) alta taxa de falhas de autenticação por conta e por origem, e sucesso após muitas falhas; (g) reutilização de token revogado ou de sessão expirada; (h) uso de uma mesma credencial em localidades incompatíveis no tempo; (i) negações de autorização repetidas em objetos distintos (varredura); (j) exportação ou leitura em volume anormal de dados sensíveis; (k) toque em isca. Porque: cobrem as etapas de acesso inicial, escalada, evasão de defesa, coleta e exfiltração com poucos sinais.
57. **DEVE** associar cada regra a uma técnica de um catálogo de adversários, a um responsável, a uma severidade, a um procedimento de resposta e a um critério de teste. Porque: regra sem dono e sem resposta é decoração, e o mapeamento mostra o que não está coberto.
58. **DEVE** testar cada regra com um evento sintético ou exercício de simulação de ataque e repetir o teste periodicamente. Porque: regras silenciosamente quebram quando o esquema de eventos muda.
59. **DEVE** usar isca (credencial falsa, registro falso, arquivo, endereço, tabela ou conta que nenhum processo legítimo usa) onde um atacante com acesso passaria: cofre de segredos, repositórios, bancos, armazenamentos de arquivos, configurações. Qualquer toque gera alerta de severidade alta. Porque: não há uso legítimo, então o falso positivo tende a zero e a precisão é maior que a de qualquer regra estatística.
60. **DEVE** excluir as iscas de varreduras e inventários legítimos (varredores de segredos, indexadores, integrações contínuas) ou marcar essas origens, e hospedar o receptor do alerta onde o atacante não o reconheça nem o atinja. Porque: iscas visíveis às próprias ferramentas geram alarme falso, e iscas hospedadas em serviço reconhecível são identificadas pelo atacante.
61. **DEVERIA** variar e renovar as iscas, com aparência coerente com o ambiente (nomes, formatos, datas). Porque: iscas genéricas ou antigas são reconhecidas.
62. **DEVE** emitir alerta com contexto suficiente para decisão sem consulta adicional (regra, identidade, origem, objeto, instante, eventos relacionados, ação sugerida) e rotear ao responsável com prazo de atendimento por severidade. Porque: alerta acionável reduz o tempo de triagem.
63. **DEVERIA** correlacionar eventos por identidade, sessão, origem e objeto entre componentes, usando o identificador de correlação. Porque: um evento isolado raramente distingue erro de ataque; a sequência distingue.
64. **DEVE** definir quem faz a triagem dos alertas, com escala e capacidade realistas, antes de criar a regra. Porque: detecção sem pessoa para agir não reduz o tempo de exposição.
65. **DEVERIA** integrar alertas ao processo de resposta a incidentes e retroalimentar as regras com cada incidente. Ver [./17-gestao-de-vulnerabilidades-e-resposta-a-incidentes.md](./17-gestao-de-vulnerabilidades-e-resposta-a-incidentes.md).

### Investigação forense e requisitos regulatórios

66. **DEVE** projetar para o pior caso: "toda ação que leva a acesso a dados ou sistemas pode entrar no escopo de uma investigação futura". Porque: a pergunta do investigador só é conhecida depois do incidente.
67. **DEVE** conseguir responder, a partir da trilha e sem outras fontes, estas perguntas para qualquer conta ou objeto: o que esta identidade fez no período; quem acessou este dado; quando esta permissão foi concedida, por quem e por quê; de onde veio a sessão; o que mudou na configuração antes do evento. Porque: são as perguntas padrão de investigação e de obrigações regulatórias de notificação.
68. **DEVE** preservar a cadeia de custódia: copiar a trilha afetada para armazenamento de evidência somente de acréscimo, com resumo da cópia e registro de cada acesso do investigador. Porque: é preciso provar quais ações foram do atacante e quais dos investigadores.
69. **DEVE** exportar com prova de integridade (valores de encadeamento, compromissos e prova de consistência) quando a trilha for apresentada como evidência. Porque: a evidência vale pela verificabilidade.
70. **DEVERIA** manter credenciais de emergência fora de linha para o caso de a infraestrutura de identidade estar comprometida, e cada uso disparar alarme de alta confiança. Porque: permitem agir quando a identidade normal não é confiável sem criar uma porta sem rastro.
71. **EVITAR**, durante investigação em andamento, apagar ou modificar arquivos nos sistemas suspeitos; coletar cópia e agir sobre a cópia. Porque: alterações podem alertar o atacante e destruir prova.
72. **DEVERIA** testar o fluxo completo de investigação (da suspeita à linha do tempo) em exercício periódico. Porque: lacunas de campo e de retenção só aparecem quando alguém tenta responder às perguntas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O evento serve a detecção, investigação, prestação de contas ou obrigação legal | Registrar na trilha de auditoria | Registrar apenas em registro operacional, com amostragem se necessário |
| O emissor é o sistema auditado e pode ser comprometido | Enviar em tempo quase real a destino somente de acréscimo em outro domínio | Ao menos gravar em armazenamento local somente de acréscimo e sincronizar assim que possível |
| Volume baixo a médio e verificador único e confiável | Cadeia de resumos com numeração sequencial e âncora periódica externa | Se faltar âncora externa, tratar a cadeia como dissuasão e não como evidência |
| Volume alto, muitos emissores ou necessidade de provas rápidas por terceiros | Árvore de histórico com compromissos assinados distribuídos a mais de um auditor | Cadeia simples com verificação em lote noturna |
| O emissor pode ser capturado (dispositivo em campo, estação isolada) | Chave de autenticação evolutiva com verificador confiável | Cadeia com âncora externa em curto intervalo |
| Operação crítica (alteração de privilégio, exclusão de dados sensíveis) não consegue gravar a trilha | Falhar fechado: não executar | Enfileirar em buffer durável local e alertar; nunca descartar em silêncio |
| O campo pode conter dado sensível necessário para correlação | Resumo unidirecional com sal por finalidade ou pseudônimo estável | Omitir o campo |
| Precisa de não repúdio do usuário final | Assinatura com chave sob controle exclusivo do usuário, mais trilha íntegra | Entregar atribuição forte e declarar que não há não repúdio criptográfico |
| Ambiente tem ativos de alto valor (segredos, bancos, repositórios) | Isca em cada ponto, com alerta de severidade alta | Reforçar detecções de acesso anormal e de exportação |
| Regra gera muito ruído | Restringir por contexto, correlação ou limiar; medir precisão | Desativar a regra e registrar a lacuna de cobertura; não deixar a regra ligada e ignorada |
| Sistema multi-locatário | Trilha com isolamento por locatário e visão do locatário sobre seus próprios eventos | Trilha única com filtro por locatário aplicado no armazenamento, não só na interface |

> Nota (posição minoritária): parte da literatura de operações defende falhar aberto nos registros para preservar disponibilidade, e a de auditoria regulatória defende falhar fechado em tudo. A posição dominante adotada aqui é híbrida: fechado para operações críticas e aberto com buffer durável e alerta para as demais. Outra divergência: parte dos guias recomenda registrar o máximo possível "por precaução"; a posição dominante é registrar o que tem uso definido, para evitar ruído e exposição.

> Nota (posição minoritária): a cadeia de resumos simples é vista por alguns autores como suficiente porque o verificador pode auditar em lote; a literatura de estruturas eficientes mostra que o custo linear de auditoria faz com que na prática se audite pouco, e evidência não auditada não é evidência.

## Checklist

**Ao planejar**

- [ ] Os usos da trilha (detecção, investigação, prestação de contas, obrigação legal) estão listados e cada evento aponta para pelo menos um.
- [ ] O modelo de ameaças inclui ataques à trilha: apagar, alterar, impedir, forjar, injetar, inundar.
- [ ] Existe um vocabulário fechado de eventos com campos mínimos definidos e versão de esquema.
- [ ] A classificação de cada campo está decidida; segredos e dados proibidos são barrados no emissor.
- [ ] O armazenamento da trilha está em domínio administrativo distinto do sistema auditado, em modo somente de acréscimo.
- [ ] O mecanismo de integridade está escolhido (cadeia com âncora externa, árvore de histórico, chave evolutiva) e há verificador independente.
- [ ] A política de falha de gravação está decidida por evento: fechar ou enfileirar com alerta.
- [ ] A fonte de tempo e o monitoramento de desvio estão definidos.
- [ ] As detecções mínimas, as iscas e os responsáveis de triagem estão definidos antes da implantação.
- [ ] A retenção está decidida em outro tópico e referenciada; os requisitos regulatórios aplicáveis estão mapeados.
- [ ] As perguntas padrão de investigação foram escritas e a trilha as responde.

**Ao revisar**

- [ ] Toda ação administrativa e todo acesso a dado sensível geram registro no mesmo caminho da ação.
- [ ] Registros contêm quando, onde, quem e o quê, com instante do evento e do registro.
- [ ] Nenhum segredo, sessão, token, chave ou identificador completo aparece em registro (buscar por padrões em amostra real).
- [ ] Entrada do usuário é codificada por campo, sem concatenação em texto livre; limites de tamanho aplicados.
- [ ] O emissor não consegue ler, alterar nem apagar registros já enviados.
- [ ] A verificação de integridade roda sozinha e alerta; já foi testada com adulteração proposital.
- [ ] Há alerta quando uma fonte para de emitir ou quando a configuração de registro muda.
- [ ] Cada regra de detecção tem dono, severidade, resposta e teste; precisão medida.
- [ ] Iscas estão colocadas, alertam em severidade alta e não são tocadas por ferramentas legítimas.
- [ ] Acesso à trilha é registrado e a lista de leitores foi revisada recentemente.
- [ ] A cópia forense preserva integridade e registra o acesso do investigador.
- [ ] Ações automáticas disparadas por registro não permitem negar serviço a terceiros.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Trilha e registro operacional no mesmo armazenamento, com os mesmos leitores e retenção | Separar armazenamento, permissão e fluxo de escrita |
| O serviço auditado escreve na trilha com uma conta capaz de apagar | Conta de gravação somente de acréscimo; apagar fora do alcance do emissor |
| Registros só locais no próprio servidor | Envio quase em tempo real a destino remoto imutável |
| Cadeia de resumos sem verificador, sem âncora externa ou sem numeração | Adicionar verificador independente, âncora periódica e numeração sem lacunas |
| Assinatura de registros com chave guardada no mesmo host | Chave em domínio separado; avaliar chave evolutiva |
| Senha, token ou sessão aparecem em registros | Barreira estrutural no emissor, classificação por campo, revisão de amostra |
| Mensagem de registro montada por concatenação de entrada do usuário | Formato estruturado, modelo constante, escape e limite de tamanho |
| Usuário digita senha no campo de nome e ela é registrada | Tratar nome informado como dado não confiável; mascarar padrões de segredo |
| Só falhas são registradas; sucessos de ações sensíveis não | Registrar sucessos de ações administrativas, de leitura sensível e de mudança de privilégio |
| Ninguém é avisado quando o registro para | Alerta de ausência de eventos e de mudança de configuração do registro |
| Centenas de regras ligadas e todas ignoradas | Reduzir a poucas regras de alto valor, medir precisão, dar dono |
| Alerta sem contexto, sem dono e sem prazo | Alerta com campos de decisão, roteamento e severidade |
| Bloqueio automático de conta por falhas, explorável para negar serviço | Limiar por origem e por conta, com atraso progressivo e revisão |
| Relógios sem sincronização e sem registro do instante do evento | Fonte de tempo única, monitorar desvio, registrar os dois instantes |
| Iscas com nomes óbvios ou idênticas em todo ambiente, tocadas por varredores internos | Iscas coerentes, renovadas e excluídas de varreduras legítimas |
| Retenção curta demais para detectar intrusões que duram meses | Definir retenção por tipo de evento em decisão separada |
| Trilha só consultável por quem administra o sistema auditado | Leitura por papel independente e registro do acesso de leitura |
| Investigador reinicia, limpa ou altera o sistema suspeito | Copiar evidência e trabalhar sobre a cópia; registrar cada passo |

## Exemplo agnóstico

Esquema neutro de um registro de auditoria encadeado e das detecções mínimas.

```
-- Esquema do registro (armazenamento somente de acréscimo)
registro_auditoria(
  seq              inteiro  -- sem lacunas, por emissor
  emissor_id       texto
  evento_id        uuid
  esquema_versao   inteiro
  instante_evento  timestamp_utc
  instante_gravado timestamp_utc
  tipo             texto    -- vocabulário fechado, ex.: "authz_fail"
  severidade       enum(info, aviso, critico)
  resultado        enum(pendente, sucesso, falha, negado)   -- pendente: intenção de operação crítica
  ator_real        texto    -- identidade autenticada
  ator_efetivo     texto    -- igual a ator_real, exceto em delegação
  tipo_ator        enum(humano, maquina)
  sessao_resumo    texto    -- resumo unidirecional, nunca o valor
  origem_rede      texto
  agente_cliente   texto    (comprimento máximo)
  objeto_tipo      texto
  objeto_id        texto
  detalhe          mapa     -- campos tipados, sem segredos
  correlacao_id    texto
  valor_anterior   bytes    -- encadeamento
  valor_cadeia     bytes    -- = H(serializar_canonico(todos os campos acima, inclusive valor_anterior))
)

-- Emissão
funcao registrar(evento):
    evento = sanear(evento)               -- remove controle e delimitadores, limita tamanho
    evento = barrar_campos_proibidos(evento)  -- consulta a classificação do esquema
    em transação local, com exclusão por emissor:       -- seq e evento gravados juntos: queda não cria lacuna
        evento.seq = proximo_seq()
        fila_duravel.acrescentar(evento)                -- todo evento passa pela fila: a ordem se mantém na falha
    se a transação falhar ou a fila estiver cheia:
        alertar("falha de gravação da trilha")
        se evento.tipo em OPERACOES_CRITICAS: abortar_operacao()
        retornar
    se evento.tipo em OPERACOES_CRITICAS e não confirmado_pelo_destino(evento.seq, limite):
        abortar_operacao()                              -- o evento segue na fila; não reutilizar o seq
-- Operação crítica: registrar com resultado = pendente antes de executar e registrar o desfecho depois.

-- Um só remetente por emissor, conta só de acréscimo
funcao drenar_fila():
    enquanto evento = fila_duravel.primeiro():
        se enviar_ao_destino_remoto(evento) confirma: fila_duravel.retirar(evento)
        senão: alertar("destino da trilha indisponível"); esperar e reenviar o mesmo evento   -- mesmo seq e evento_id

-- No destino, ao acrescentar: transação com exclusão por emissor e unicidade em (emissor_id, seq)
funcao acrescentar(evento, emissor_autenticado):
    exigir evento.emissor_id == emissor_autenticado
    existente = ler(emissor_id, evento.seq) na trilha ou na espera
    se existente:
        se mesmo evento_id e mesmos campos enviados pelo emissor: confirmar; retornar   -- reenvio
        alertar("seq reutilizado com outro conteúdo"); recusar; retornar
    se evento.seq > ler_ultimo(emissor_id).seq + 1:
        espera.gravar(evento); alertar("lacuna na trilha"); confirmar; retornar         -- guardado, não descartado
    encadear(evento)
    enquanto proximo = espera.retirar(emissor_id, ler_ultimo(emissor_id).seq + 1): encadear(proximo)
    confirmar                                            -- só depois de a transação ser efetivada

funcao encadear(evento):
    evento.instante_gravado = agora_utc()
    evento.valor_anterior = ler_ultimo(evento.emissor_id).valor_cadeia   -- o marcador de início tem seq 0
    evento.valor_cadeia   = H(serializar_canonico(evento sem valor_cadeia))
    gravar(evento)

-- A cada hora, ancoragem externa
funcao ancorar():
    para cada emissor:
        publicar(emissor_id, seq_atual, valor_cadeia_atual, instante, assinatura)
        -- em outro domínio de confiança, só de acréscimo; seq e valor lidos do mesmo registro

-- Verificador independente, periódico
funcao verificar(emissor_id):
    tentar:
        ancoras = ler_todas_as_ancoras(emissor_id)
        se vazia(ancoras) ou a mais recente passou do intervalo esperado: alertar("âncora ausente ou atrasada")
        se alguma ancora com assinatura inválida: alertar("âncora forjada")
        valor = valor_do_marcador_de_inicio(emissor_id); seq = 0
        para cada registro r em ordem de seq, a partir de 1:
            se r.seq != seq + 1 ou r.valor_anterior != valor: alertar("integridade da trilha violada")
            valor = H(serializar_canonico(r sem valor_cadeia)); seq = r.seq
            se r.valor_cadeia != valor: alertar("integridade da trilha violada")
            para cada ancora com ancora.seq == seq:
                se ancora.valor_cadeia != valor: alertar("trilha reescrita")   -- a cadeia pode estar coerente
        se alguma ancora.seq > seq: alertar("trilha truncada")
        se há evento na espera além do limite: alertar("lacuna não preenchida")
    em erro: alertar("verificação da trilha não concluída")    -- nunca contar como verificada
-- O trecho posterior à última âncora só fica protegido quando a próxima for publicada.

-- Detecções mínimas (consultas sobre a trilha)
regra fonte_silenciosa:
    para cada emissor ativo: se nenhum evento nos últimos N minutos e média esperada > 0 -> alerta alto
regra conta_de_emergencia_usada:
    tipo = "authn_login_success" e ator_real em CONTAS_DE_EMERGENCIA -> alerta critico
regra sucesso_apos_muitas_falhas:
    contar(tipo="authn_login_fail", ator_real=X, janela=15min) >= 10 seguido de authn_login_success -> alerta alto
regra reuso_token_revogado:
    tipo = "authn_token_reuse" -> alerta alto
regra exportacao_anormal:
    soma(registros_lidos, ator_real=X, janela=1h) > 10 x percentil_99 do papel de X -> alerta alto
regra toque_em_isca:
    objeto_id em ISCAS -> alerta critico, qualquer origem

-- Isca
criar credencial_falsa("backup-prod") em local de alto valor, sem uso legítimo
registrar ISCAS = {credencial_falsa.id}
excluir ISCAS das varreduras e inventários internos
```

## Referências

**Livros**

- Heather Adkins, Betsy Beyer, Paul Blankinship, Piotr Lewandowski, Ana Oprea, Adam Stubblefield (orgs.), *Building Secure and Reliable Systems*, cap. 15 "Investigating Systems" — https://google.github.io/building-secure-and-reliable-systems/raw/ch15.html — embasa: o que registrar e completude dentro da política, registro remoto e centralizado contra remoção de rastros, proteção e menor privilégio sobre registros e metadados, cifra assimétrica na escrita, retenção em camadas, falha de registro, credenciais de emergência fora de linha, registro de cada passo do investigador, ausência de apagamento durante investigação. Página do livro (leitura online gratuita): https://sre.google/books/building-secure-reliable-systems/

**Artigos/papers**

- Scott A. Crosby e Dan S. Wallach, *Efficient Data Structures for Tamper-Evident Logging*, USENIX Security 2009 — https://www.usenix.org/legacy/event/sec09/tech/full_papers/crosby.pdf — embasa: modelo de logger não confiável, clientes e auditores; provas de pertinência e de consistência incremental; compromissos assinados distribuídos; limite linear das cadeias simples; necessidade de auditoria frequente; visões divergentes (fork) detectadas por provas.
- Bruce Schneier e John Kelsey, *Secure Audit Logs to Support Computer Forensics* — https://www.schneier.com/academic/archives/1999/05/secure_audit_logs_to.html (página do artigo, com o texto completo lido em https://www.schneier.com/wp-content/uploads/2016/02/paper-auditlogs.pdf) — embasa: chave de autenticação evolutiva por função unidirecional, cadeia de resumos, impossibilidade de impedir (apenas detectar) apagamento, marcadores de início e de fechamento, remoção da cauda da trilha.

**Blogs**

- Lenny Zeltser, *Plant Honeytokens* — https://zeltser.com/plant-honeytokens — embasa: tipos e posicionamento de iscas, alerta com origem e agente, ruído de iscas tocadas por indexadores e integração contínua, atraso de alertas, risco de iscas reconhecíveis por hospedagem conhecida.

**Sites/guias de referência**

- OWASP, *Logging Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — embasa: eventos a registrar, atributos (quando, onde, quem, o quê), dados a excluir, prevenção de injeção, separação e proteção do armazenamento, sincronização de tempo, detecção de parada do registro, testes de falha do registro.
- OWASP, *Logging Vocabulary Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Logging_Vocabulary_Cheat_Sheet.html — embasa: vocabulário fechado de eventos por categoria, padrão de nomeação e campos comuns.
- OWASP, *Top 10:2025 A09 Security Logging and Alerting Failures* — https://top10.owasp.org/2025/A09_2025-Security_Logging_and_Alerting_Failures — embasa: formas de prevenção (registro com contexto, formato ingerível, codificação contra injeção, trilha com acréscimo somente, alertas, plano de resposta) e fraquezas associadas (registro insuficiente, neutralização incorreta, dado sensível no registro).
- NIST, *SP 800-92 Guide to Computer Security Log Management* (página oficial) — https://csrc.nist.gov/pubs/sp/800/92/final — embasa: escopo de gestão de registros de segurança e famílias de controle associadas (auditoria e responsabilização, resposta a incidentes, integridade); texto integral do guia não aberto.
- MITRE ATT&CK, *T1070 Indicator Removal* — https://attack.mitre.org/techniques/T1070/ — embasa: técnicas de remoção de rastros, mitigação por armazenamento remoto de dados e permissões restritas, e detecção de apagamento e alteração de registros após escalada de privilégio.
