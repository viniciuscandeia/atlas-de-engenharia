---
assunto: seguranca-por-design
topico: testes-de-seguranca
resumo: "Técnicas para encontrar falhas de segurança (análise estática e dinâmica, composição de dependências, segredos, fuzzing, regressão, pentest, red team, recompensa por falhas), o que cada uma vê e não vê, e como compô-las em estratégia proporcional ao risco."
quando_ler: "ao definir como um sistema será testado quanto à segurança, ao introduzir análise estática ou fuzzing em um pipeline, ao contratar um teste de intrusão ou ao triar achados de ferramentas de segurança"
relacionados: [seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/03-owasp-top-ten-e-catalogos-de-riscos, seguranca-por-design/04-validacao-como-defesa-e-injecao, seguranca-por-design/10-gestao-de-segredos, seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos, seguranca-por-design/14-ciclo-de-desenvolvimento-seguro, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/17-gestao-de-vulnerabilidades-e-resposta-a-incidentes, testes-e-qualidade]
---
# Testes de segurança

## Conceitos

**Teste de segurança** é toda atividade que procura, de forma sistemática, comportamentos do sistema que violem uma propriedade de segurança (confidencialidade, integridade, disponibilidade, autorização). Difere de teste funcional em um ponto: o teste funcional verifica que o sistema faz o que deve com entradas legítimas; o teste de segurança procura o que o sistema faz com entradas, estados e atores que ninguém previu. A estratégia geral de testes, a pirâmide e os testes de contrato pertencem a [testes-e-qualidade](../testes-e-qualidade/); aqui só entra o que é específico de segurança.

Nenhuma técnica é completa. Cada uma é um **filtro com ponto cego próprio**. A estratégia consiste em empilhar filtros cujos pontos cegos não coincidem, no momento do ciclo em que cada um custa menos.

### Mapa das técnicas

| Técnica | Vê o código? | Executa o sistema? | Encontra bem | Não vê |
|---|---|---|---|---|
| Análise estática (SAST) | Sim | Não | Padrões inseguros, fluxo de dado contaminado até operação perigosa, erros de API, em todo o código, cedo | Falhas de lógica de negócio, configuração em execução, problemas que dependem de contexto externo; produz falsos positivos |
| Análise de fluxo de dados contaminados (taint) | Sim | Não | Entrada não confiável chegando a consulta, comando, caminho de arquivo, saída HTML sem sanitização | Sanitizadores não modelados (falso positivo), fluxos por reflexão ou armazenamento intermediário (falso negativo) |
| Análise de composição de dependências (SCA) | Manifesto e árvore de dependências | Não | Componentes com vulnerabilidade conhecida, licenças, versões fora de suporte | Vulnerabilidades ainda não catalogadas; se a função vulnerável é de fato alcançável |
| Varredura de segredos | Código e histórico | Não | Credenciais, chaves e tokens versionados | Segredos sem padrão reconhecível; segredos fora do repositório |
| Varredura de infraestrutura como código (IaC) | Definições declarativas | Não | Exposição pública indevida, criptografia desligada, privilégio excessivo na definição | Desvio entre o declarado e o que está de fato implantado |
| Análise dinâmica (DAST) | Não (caixa-preta) | Sim | Falhas visíveis pela interface: injeção refletida, cabeçalhos ausentes, configuração de transporte, erros expostos | Áreas não alcançadas pelo rastreamento, fluxos autenticados complexos, autorização por objeto, lógica de negócio |
| Análise interativa instrumentada (IAST) | Parcial (agente interno) | Sim | Liga requisição observada à linha de código; poucos falsos positivos | Só vê o código exercitado pelos testes ou tráfego; depende de cobertura de execução; sobrecarga e suporte por linguagem |
| Fuzzing guiado por cobertura | Instrumentação | Sim | Corrupção de memória, travamentos, exceções não tratadas, falhas de parsing | Falhas lógicas sem sinal observável (sem oráculo) |
| Fuzzing por gramática/estrutura | Gramática do formato | Sim | Falhas profundas em entradas estruturadas que a mutação cega não passa do validador | Exige gramática ou mutador escrito à mão |
| Fuzzing de interface (API) | Contrato da API | Sim | Falhas de tratamento de entrada em endpoints, códigos de erro inesperados, vazamento em erros | Falhas de autorização que dependem de papéis e de sequência de negócio |
| Teste baseado em propriedades | Sim | Sim | Invariantes violadas (idempotência, ida e volta, "nunca retorna dado de outro locatário") | Só detecta o que a propriedade expressa |
| Regressão de segurança | Sim | Sim | Reaparecimento de falha já corrigida, controle desativado por engano | Falhas novas |
| Teste de intrusão (pentest) | Variável | Sim | Cadeias de falhas, lógica e autorização, impacto real, validação humana | Cobertura ampla e contínua; é um retrato de um período |
| Exercício de equipe adversária (red team) | Não | Sim | Capacidade de detecção e resposta, caminhos até objetivos críticos, falhas de pessoas e processo | Lista exaustiva de vulnerabilidades |
| Programa de recompensa por falhas | Não | Sim | Diversidade de olhares, criatividade externa, falhas em superfícies expostas | Garantia de cobertura; qualidade e ritmo dependem de incentivo e triagem |

### Os dois eixos que explicam quase tudo

1. **Sinal versus ruído.** Falso positivo é alerta de falha inexistente; falso negativo é falha existente sem alerta. Reduzir um aumenta o outro. Ferramenta que gera ruído acima da tolerância é desligada, ignorada ou contornada, e o resultado prático é cobertura zero. Por isso a pergunta de adoção não é "quantas falhas a ferramenta acha", e sim "que fração dos alertas as pessoas corrigem".
2. **Quando e a que custo.** Quanto mais cedo o achado, mais barata a correção. Análise estática roda no editor e na revisão de código, em segundos. Análise dinâmica exige ambiente em execução. Pentest exige pessoas e calendário. Programa de recompensa exige operação permanente. Distribuir técnicas ao longo do ciclo ([14](./14-ciclo-de-desenvolvimento-seguro.md)) é distribuir custo.

### Análise estática e fluxo de dados contaminados

A análise estática lê código sem executá-lo. Há três famílias, em ordem crescente de custo e precisão: correspondência de padrões sintáticos (rápida, rasa), análise de fluxo de dados com **fontes** (onde dado não confiável entra), **sumidouros** (operações perigosas) e **sanitizadores** (onde o dado deixa de ser perigoso), e execução simbólica ou abstrata (profunda, lenta). A análise de contaminação (*taint*) responde: existe caminho de alguma fonte até algum sumidouro sem passar por sanitizador adequado a esse sumidouro? Ela mapeia diretamente as classes de injeção de [04](./04-validacao-como-defesa-e-injecao.md). A precisão depende de o modelo conhecer as fontes, sumidouros e sanitizadores do seu código e dos seus frameworks; regras genéricas não conhecem os seus sanitizadores próprios, e regras específicas escritas por quem entende o sistema são onde mais se ganha.

### Fuzzing

Fuzzing executa o programa repetidamente com entradas geradas, sintaticamente ou semanticamente malformadas, e observa falhas (travamento, violação de memória, exceção, estouro de tempo, violação de invariante). Três modos por visibilidade: caixa-preta (só entrada e saída), caixa-cinza (usa feedback leve, tipicamente cobertura) e caixa-branca (usa análise do programa para direcionar). O mais usado é o **guiado por cobertura**, que funciona como busca evolutiva:

1. Parte de um conjunto de entradas-semente (corpus).
2. Escolhe uma semente, ponderada por um **escalonador de energia** (sementes que exercitam caminhos raros recebem mais tentativas).
3. Aplica uma pilha de mutações aleatórias (inserir, remover, inverter bits, trocar fragmentos).
4. Executa e registra cobertura de ramos.
5. Se a entrada alcançou cobertura nova, entra no corpus. Repete.

O corpus cresce em direção a caminhos mais profundos sem que ninguém escreva casos. O **detector de erros** (sanitizadores de memória e de comportamento indefinido em linguagens sem segurança de memória; asserções e invariantes em linguagens seguras) transforma comportamento errado silencioso em falha visível. Sem detector, o fuzzer só acha travamentos óbvios.

Onde rende mais: código que processa entrada não confiável em formato estruturado (analisadores de formatos binários e de texto, decodificadores, protocolos, deserialização, motores de consulta), especialmente em linguagens sem segurança de memória. Onde rende menos: lógica de negócio sem oráculo, fluxos longos com estado externo, código dominado por E/S lenta.

**Por gramática e por estrutura.** Mutação cega é rejeitada cedo por validadores sintáticos, checksums e compressão: a cobertura estagna na porta. A saída é gerar entradas a partir de uma gramática do formato, ou usar mutadores que analisam a entrada em estrutura, mutam a estrutura e serializam de volta (inclusive recalculando checksum). Custo: escrever a gramática ou o mutador para cada formato. Para APIs, a gramática é o próprio contrato (esquema de requisições); para interfaces com estado, a entrada é uma **sequência de chamadas**, não uma chamada.

### Teste de intrusão e exercícios adversários

**Pentest** é um engajamento com escopo, prazo e regras, em que especialistas tentam explorar falhas para demonstrar impacto, seguindo fases: planejamento (regras, aprovação, objetivos), descoberta (mapeamento e identificação de vulnerabilidades), ataque (explorar para confirmar, com laço de volta à descoberta ao ganhar acesso novo) e relatório. Difere de varredura automatizada porque o scanner só indica **possível existência**, e o pentest **explora para confirmar** e mede alcance. **Red team** muda a pergunta: em vez de "que falhas existem neste escopo", pergunta "um adversário realista alcança este objetivo sem ser detectado ou impedido". Mede detecção e resposta (pessoas e processo), não só código. **Purple team** é a variante cooperativa, em que ataque e defesa trabalham juntos, repetindo técnica e ajuste de detecção. **Programa de recompensa** convida pesquisadores externos a reportar falhas sob política pública, com ou sem pagamento (política de divulgação sem pagamento é o degrau anterior).

### Triagem

Achado bruto não é trabalho acionável. Triagem é converter alerta em decisão: é real? é alcançável? qual o impacto neste sistema? quem corrige e até quando? A gestão do achado depois de confirmado em produção, prazos de correção por severidade e divulgação ficam em [17](./17-gestao-de-vulnerabilidades-e-resposta-a-incidentes.md); este tópico cobre a triagem de saída das ferramentas e dos testes.

## Regras

1. **DEVE** combinar técnicas de pontos cegos distintos em vez de apostar em uma. Porque: análise estática não vê configuração em execução, análise dinâmica não vê código não exercitado e nenhuma vê lógica de negócio; o pentest humano cobre o resto.
2. **DEVE** derivar o que testar da modelagem de ameaças ([02](./02-modelagem-de-ameacas.md)) e dos requisitos de segurança, e não da lista de recursos da ferramenta. Porque: teste sem alvo produz volume de alertas e nenhuma garantia sobre o que importa.
3. **DEVE** rodar análise estática, varredura de segredos, composição de dependências e varredura de IaC automaticamente no pipeline, em cada mudança. Porque: achado na revisão de código custa uma correção local; achado em produção custa incidente.
4. **DEVE** introduzir análise estática de forma incremental: começar com poucas regras de alta precisão, bloquear só achados novos introduzidos pela mudança, e ampliar as regras depois. Porque: ligar tudo de uma vez sobre código legado produz milhares de alertas e a equipe passa a ignorar a ferramenta.
5. **DEVE** tratar o conjunto existente de achados antigos como dívida registrada com data e dono, separada do bloqueio de novas mudanças. Porque: misturar os dois exige zerar o passado para entregar o futuro, e a ferramenta é desligada.
6. **DEVE** oferecer ao desenvolvedor, no lugar e momento da mudança (revisão de código, editor), o achado com explicação, trecho afetado e, quando possível, correção sugerida. Porque: alerta fora do fluxo de trabalho é ignorado; alerta com correção de um clique é aplicado.
7. **DEVE** medir a taxa de falsos positivos **efetivos** (alertas que o desenvolvedor julga inúteis ou incorretos) e desativar ou corrigir regras que a elevem acima do tolerável. Porque: confiança é o recurso escasso; cada regra ruidosa consome a confiança das boas.
8. **DEVE** dar ao desenvolvedor um modo barato de contestar um alerta (marcar como inútil, suprimir com justificativa escrita e revisável) e **DEVE** revisar as supressões periodicamente. Porque: sem válvula, a equipe contorna a ferramenta; sem revisão, supressão vira ponto cego permanente.
9. **DEVE** configurar e calibrar cada ferramenta ao sistema (fontes, sumidouros e sanitizadores próprios, caminhos de código de terceiros excluídos, severidades). Porque: configuração padrão raramente é otimizada e gera ruído que frustra mais do que ajuda.
10. **DEVE** tratar a saída de varredura de vulnerabilidades como candidata, não como veredito, e validar manualmente antes de priorizar. Porque: varreduras baseadas em assinatura têm taxa alta de falso positivo e também de falso negativo; usar uma segunda ferramenta repete muitos dos mesmos falsos positivos e só validação manual os elimina.
11. **DEVE** avaliar o risco de cada achado no contexto do sistema, não aceitar a severidade genérica da ferramenta. Porque: a mesma falha vale pouco em serviço público sem dado sensível e muito em serviço com dado regulado.
12. **DEVE** tratar segredo encontrado em repositório como **comprometido**: revogar e rotacionar, e só então remover do código. Porque: o histórico versionado e as cópias preservam o valor; remoção sem rotação não desfaz a exposição ([10](./10-gestao-de-segredos.md)).
13. **DEVE** bloquear a entrada de segredo antes do envio (verificação local ou no servidor remoto) além de varrer o histórico. Porque: detectar depois do envio já é incidente.
14. **DEVE** gerar para cada falha de segurança corrigida um teste automatizado de regressão que falha sem a correção. Porque: sem o teste a falha reaparece em refatoração, e correção de segurança é o tipo de mudança que mais se desfaz por engano.
15. **DEVE** testar os controles de segurança por seu **comportamento negativo**: o que deve ser negado e rejeitado, não só o que deve funcionar. Porque: autorização que permite tudo passa em todos os testes de caminho feliz.
16. **DEVE** testar autorização por objeto e por papel com pelo menos dois usuários e dois locatários, tentando acessar o recurso do outro por cada rota. Porque: é a classe de falha mais frequente e a que ferramentas automáticas menos veem.
17. **DEVE** executar análise dinâmica e testes ativos apenas contra ambiente de teste ou com autorização escrita para produção. Porque: tráfego de ataque em ambiente real pode corromper dados, disparar alarmes e derrubar serviço.
18. **DEVE** dar a alvos de fuzzing um ambiente de execução isolado, com limites de tempo, memória e rede. Porque: entradas malformadas travam, consomem recursos e podem executar código; o fuzzer deve falhar sem afetar o restante.
19. **DEVE** configurar fuzzing com detectores de erro ativos e preservar cada entrada que causou falha como caso de regressão. Porque: sem detector a maioria das falhas é silenciosa; sem preservar, o achado não é reproduzível.
20. **DEVERIA** escrever alvos de fuzzing estreitos, determinísticos e rápidos: aceitar qualquer sequência de bytes, nunca encerrar o processo, depender só da entrada e usar um alvo por formato. Porque: a taxa de execuções por segundo e a ausência de aleatoriedade externa determinam quanto espaço o fuzzer explora.
21. **DEVERIA** semear o corpus com entradas pequenas e representativas, acrescentar casos ao corrigir falhas e fornecer dicionário de tokens quando o formato usa palavras-chave ou valores mágicos. Porque: um bom corpus inicial leva a cobertura mais longe e mais rápido.
22. **DEVERIA** integrar fuzzing em duas camadas: execução curta em cada mudança (reproduzir o corpus e regressões) e campanha longa e contínua fora do caminho crítico, com o corpus persistido. Porque: o valor do fuzzing é cumulativo e não cabe em um pipeline de minutos.
23. **DEVERIA** priorizar fuzzing em código que analisa entrada não confiável, sobretudo em linguagens sem segurança de memória, e priorizar análise estática e revisão em lógica de negócio. Porque: é onde cada técnica tem melhor retorno.
24. **DEVERIA** expressar invariantes de segurança como propriedades testadas com geração aleatória de entradas e de estados (ex.: nenhuma consulta com identificador de outro locatário retorna linhas; escapar e desfazer o escape devolve o original; reaplicar a operação não duplica efeito). Porque: uma propriedade cobre milhares de casos que ninguém escreveria à mão.
25. **DEVERIA** usar um padrão aberto de requisitos de verificação de aplicações para delimitar o que cada teste cobre e com que rigor, citando identificadores de requisito. Porque: dá linguagem comum entre desenvolvimento, testador e contratante e permite comparar relatórios.
26. **DEVE** definir regras de engajamento por escrito antes de qualquer pentest ou exercício adversário: propósito, escopo (ativos, endereços, horários), o que é proibido (negação de serviço, engenharia social, acesso físico, dados reais), contatos de emergência, critério de parada, tratamento de dados encontrados e assinatura de quem tem autoridade. Porque: sem autorização formal o teste é indistinguível de ataque, e sem limites claros o teste causa dano.
27. **DEVE** exigir do pentest um relatório com cada achado reprodutível (passos, evidências, impacto, correção recomendada) e um reteste das correções. Porque: achado não reproduzível não é corrigível, e correção não verificada é suposição.
28. **DEVERIA** fornecer aos testadores de intrusão material de contexto (arquitetura, modelo de ameaças, contas de teste com papéis distintos, documentação da API) em vez de caixa-preta total, salvo quando o objetivo for medir exposição externa. Porque: o tempo pago é limitado, e gastá-lo redescobrindo o óbvio reduz a profundidade.
29. **DEVERIA** realizar pentest antes de lançamentos relevantes, após mudanças arquiteturais e em cadência periódica proporcional ao risco, e não como substituto de testes contínuos. Porque: é um retrato de um instante; entre retratos o sistema muda.
30. **EVITAR** exercício de equipe adversária antes de ter detecção, resposta e correção básicas funcionando. Porque: exercício caro que confirma "não detectamos nada" ensina menos que um pentest bem feito.
31. **DEVE** ter, antes de abrir programa de recompensa, canal de recebimento de relatórios, política publicada (escopo, regras de teste, proteção legal a pesquisadores de boa-fé), equipe de triagem com rodízio, donos identificados para correção e prazos de resposta definidos. Porque: sem capacidade de triagem e correção, o programa só gera fila, atrito com pesquisadores e divulgação pública não coordenada.
32. **DEVERIA** começar com política de divulgação sem pagamento e poucos ativos no escopo, e ampliar escopo e incentivo conforme o volume de relatórios e a capacidade de resposta. Porque: o volume inicial costuma ser dominado por duplicatas e relatos sem ação.
33. **DEVE** triar cada achado em quatro perguntas: é verdadeiro (reproduzível)? é alcançável por um atacante neste sistema? qual o impacto aqui? quem corrige e até quando? Porque: converte alerta em item de trabalho com dono.
34. **DEVE** rastrear cada achado confirmado em um sistema único com dono, severidade, prazo e estado, e fechar apenas após verificação da correção. Porque: achado em planilha solta ou em e-mail não é acompanhado.
35. **DEVERIA** usar um formato padronizado de resultados para trocar achados entre ferramentas, painéis e triagem. Porque: evita retrabalho de integração e permite classificar uma vez e compartilhar.
36. **EVITAR** tornar o bloqueio de entrega dependente de ferramenta cujos falsos positivos não foram medidos. Porque: bloqueio por ruído é contornado, e contorno vira cultura.
37. **EVITAR** aceitar "limpo na ferramenta" como "seguro". Porque: ausência de alerta mede o alcance da ferramenta, não a ausência de falha.
38. **DEVERIA** associar cada técnica a uma pergunta de decisão ("posso liberar esta mudança?", "este componente processa entrada hostil?", "o que um atacante alcança a partir de um erro?") e retirar técnicas que não alimentam decisão alguma. Porque: ferramenta sem decisão associada produz relatório que ninguém lê.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O sistema acaba de ganhar pipeline de entrega e não tem teste de segurança | Ligue primeiro varredura de segredos, composição de dependências e poucas regras estáticas de alta precisão, só para código novo | Se já há análise estática, meça falso positivo efetivo e poda regras antes de adicionar outras |
| Há milhares de achados em código legado | Registre como linha de base com dono e data, bloqueie só achados novos, reduza a base por prioridade de risco | Zerar tudo antes de entregar trava a equipe e leva ao abandono |
| A regra gera alerta que a equipe rejeita com frequência | Calibre (fontes, sanitizadores, exclusões) ou desative a regra | Manter regra ruidosa consome a confiança nas demais |
| O código analisa entrada não confiável em formato estruturado | Fuzzing guiado por cobertura com detector de erros e corpus persistido | Sem esse componente, priorize análise estática e revisão no restante |
| O formato tem checksum, compressão ou sintaxe rígida e a cobertura estagna | Fuzzing por gramática ou mutador consciente da estrutura | Mutação cega basta para formatos tolerantes |
| A interface tem estado e sequência de chamadas | Entrada do fuzzer como sequência de chamadas, com invariantes como oráculo | Chamada isolada só encontra falhas locais |
| Existe contrato de API formal | Gerar requisições a partir do esquema (fuzzing de interface) e verificar códigos e vazamentos de erro | Sem contrato, derive casos do código e do tráfego observado |
| A falha é de lógica ou de autorização por objeto | Testes automatizados com dois usuários e dois locatários, propriedades e pentest | Ferramentas automáticas isoladas não encontram |
| Há falha a verificar contra a aplicação em execução sem acesso ao código | Análise dinâmica em ambiente de teste, com fluxos autenticados configurados | Com acesso ao código, preferir análise instrumentada |
| Quer ligar achado a linha de código com poucos falsos positivos e já tem testes funcionais bons | Análise interativa instrumentada durante a suíte de testes | Sem cobertura de testes, ela só vê o que foi exercitado |
| Mudança arquitetural grande ou lançamento relevante | Pentest com escopo e regras definidas, com material de contexto | Em mudanças pequenas, testes contínuos bastam |
| Precisa medir detecção e resposta, não só falhas | Red team ou purple team, com objetivo e regras acordados, após ter detecção básica | Se detecção e resposta não existem, construa-as antes |
| Quer ampliar olhares sobre superfície exposta e já tem triagem e correção funcionando | Política de divulgação, depois programa de recompensa com escopo reduzido | Sem capacidade de triagem, não abra programa |
| Achado é segredo versionado | Revogar, rotacionar, depois limpar o histórico se necessário | Nunca apenas apagar o arquivo |
| A ferramenta e a equipe divergem sobre a severidade | Reclassificar pelo contexto do sistema e registrar a justificativa | Aceitar a severidade genérica leva a prioridade errada |
| Risco do sistema é baixo (dado público, sem autenticação) | Camada básica automatizada e revisão de dependências | Para risco alto (dados regulados, dinheiro, identidade), some pentest periódico, fuzzing e verificação por requisitos |

> Nota (posição minoritária): parte da prática e da literatura defende que as ferramentas devem sempre priorizar **cobertura** (achar toda falha possível), aceitando triar muito ruído, em auditoria dedicada feita por especialistas. A posição dominante em desenvolvimento contínuo é o oposto: priorizar **precisão** no fluxo diário, e deixar a cobertura ampla e ruidosa para auditorias periódicas feitas por quem sabe triar.

> Nota (posição minoritária): há quem trate análise dinâmica e análise interativa como obsoletas diante de análise estática moderna e testes baseados em propriedades. A posição dominante é mantê-las para o que só a execução mostra (configuração real, integração entre componentes, comportamento sob tráfego).

## Checklist

**Ao planejar**

- [ ] As técnicas escolhidas derivam do modelo de ameaças e dos requisitos de segurança.
- [ ] Há ao menos uma técnica estática, uma de composição de dependências, uma varredura de segredos e uma de IaC no pipeline, ou justificativa para ausência.
- [ ] Cada técnica tem pergunta de decisão associada e um dono.
- [ ] A introdução da análise estática é incremental: regras de alta precisão, linha de base de legado, bloqueio apenas de achados novos.
- [ ] Existe um modo de contestar e suprimir alertas, com revisão periódica das supressões.
- [ ] A taxa de falsos positivos efetivos é medida e tem meta.
- [ ] Componentes que analisam entrada não confiável estão mapeados para fuzzing.
- [ ] Ambiente de execução isolado para fuzzing e para análise dinâmica está previsto.
- [ ] Há plano de autorização, escopo e regras de engajamento para qualquer teste ativo.
- [ ] A cadência de pentest é proporcional ao risco, e há orçamento para reteste.
- [ ] Antes de programa de recompensa: triagem, correção, política e canal existem.
- [ ] Os achados fluem para um sistema único de acompanhamento com dono, severidade e prazo.

**Ao revisar**

- [ ] Toda correção de falha de segurança tem teste de regressão que falha sem ela.
- [ ] Controles de autenticação, autorização, validação e limitação de taxa têm testes negativos.
- [ ] Autorização por objeto foi testada com dois usuários e dois locatários.
- [ ] Segredo achado foi rotacionado, não apenas removido.
- [ ] Supressões têm justificativa escrita, dono e data de revisão.
- [ ] Alvos de fuzzing são estreitos, determinísticos, rápidos, com detector de erros ativo e corpus persistido.
- [ ] Entradas que causaram falha foram preservadas como casos de regressão.
- [ ] O relatório de pentest traz passos reproduzíveis, impacto e correção, e as correções foram retestadas.
- [ ] A severidade foi reavaliada no contexto do sistema.
- [ ] Achados antigos da linha de base reduzem ao longo do tempo, com prioridade por risco.
- [ ] Nenhum bloqueio de entrega depende de regra sem taxa de falso positivo medida.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A ferramenta foi ligada com todas as regras sobre o código legado e há milhares de alertas | Reiniciar com poucas regras precisas, registrar a linha de base e bloquear só achados novos |
| Equipe suprime alertas em massa ou ignora o relatório | Medir falso positivo efetivo, calibrar, retirar regras ruidosas, integrar ao fluxo de revisão |
| Painel de segurança mostra números crescentes e ninguém atua | Associar cada técnica a decisão e dono; reduzir a lista a achados acionáveis |
| Relatório de varredura é entregue como lista de pendências sem validação | Validar manualmente, avaliar no contexto e priorizar antes de abrir itens de correção |
| "Passou na ferramenta" é usado como prova de segurança | Registrar o que a técnica cobre e o que não cobre; compor com técnicas de ponto cego distinto |
| Segredo é removido do arquivo e o commit é considerado resolvido | Revogar e rotacionar; limpar o histórico apenas como complemento |
| Fuzzing sem detector de erros nem corpus preservado | Ativar detectores, persistir corpus e entradas que falharam, reproduzir como regressão |
| Alvo de fuzzing aceita só entradas válidas, encerra o processo ou usa aleatoriedade externa | Reescrever o alvo para aceitar qualquer entrada, retornar sempre e depender apenas da entrada |
| Cobertura do fuzzer estagna logo no início | Adicionar sementes, dicionário, dividir o alvo ou usar gramática/mutador estrutural |
| Pentest sem regras de engajamento escritas, ou executado contra produção sem aviso | Documentar escopo, proibições, contatos e critério de parada; assinar antes de iniciar |
| Pentest contratado como caixa-preta total para um sistema complexo, com prazo curto | Fornecer arquitetura, modelo de ameaças, contas de teste e documentação |
| Relatório de pentest sem passos reproduzíveis; correções nunca retestadas | Exigir reprodução e reteste como parte do contrato |
| Red team contratado em organização sem detecção nem resposta | Construir detecção e resposta; fazer pentest antes |
| Programa de recompensa aberto sem triagem e sem dono de correção | Começar com divulgação sem pagamento, escopo pequeno e rodízio de triagem |
| Teste de autorização só com um usuário | Testar com pelo menos dois usuários e dois locatários, cada rota |
| Correção de falha entregue sem teste | Escrever o teste que falha antes e passa depois, e mantê-lo na suíte |
| Achado sem dono, sem prazo e sem estado | Registrar em um sistema único, atribuir dono e prazo, fechar apenas após verificação |
| Severidade da ferramenta aceita sem análise | Reclassificar com base em alcance e impacto no sistema e registrar a razão |

## Exemplo agnóstico

### 1. Política de pipeline em camadas (pseudocódigo)

```
em cada mudança (rápido, minutos):
    varrer_segredos(diff)                 -> bloqueia se achar
    analise_estatica(diff, regras=ALTA_PRECISAO)
        achados_novos = achados - linha_de_base
        bloqueia se achados_novos com severidade >= ALTA
    composicao_dependencias(manifesto)
        bloqueia se vulnerabilidade conhecida com severidade >= ALTA ou em catálogo de exploradas,
            salvo exceção registrada com análise de alcance, dono e expiração
        # a ferramenta não prova alcance: alcance desconhecido conta como alcançável
        # ferramenta fora do ar ou base de vulnerabilidades desatualizada também bloqueia
    iac(definicoes)                       -> bloqueia se exposição pública indevida
    testes_de_regressao_de_seguranca()    -> bloqueia se falhar
    fuzz_corpus_curto(alvos, 60 s cada)   -> reproduz corpus e entradas que já falharam

em cada versão candidata (ambiente de teste isolado):
    analise_dinamica(ambiente, fluxos_autenticados, perfis=[usuario_a, usuario_b])
    fuzz_de_interface(contrato_da_api)

contínuo (fora do caminho crítico):
    campanha_longa_de_fuzzing(alvos_de_parsing, corpus_persistido, detectores=ATIVOS)
    revisar_supressoes(vencidas)
    reduzir_linha_de_base(por_risco)

periódico / por evento:
    pentest(escopo, regras_de_engajamento, material_de_contexto)  # lançamento, mudança arquitetural
    exercicio_adversario(objetivo, detecção_existente)            # só com detecção básica pronta
```

### 2. Alvo de fuzzing

```
função alvo_de_fuzz(bytes entrada):
    # aceita qualquer entrada; nunca encerra o processo; sem aleatoriedade externa
    resultado = analisar(entrada)          # código sob teste
    se resultado.ok:
        invariante(serializar(resultado.valor) é reanalisável com mesmo valor)
    retorna 0                              # falha = violação detectada ou invariante quebrada
```

### 3. Teste de regressão de autorização

```
dado: locatario_A com usuario_a e recurso_a; locatario_B com usuario_b e recurso_b
para cada rota que recebe identificador de recurso:
    resposta = chamar(rota, id=recurso_b.id, credencial=usuario_a)
    afirmar resposta.estado em {403, 404}
    afirmar resposta.corpo não contém dado de recurso_b
    afirmar log_de_auditoria registrou negação
```

### 4. Teste baseado em propriedade

```
propriedade "isolamento de locatário":
    para qualquer (locatario, consulta_gerada, parametros_gerados):
        linhas = executar(consulta_gerada, parametros_gerados, contexto=locatario)
        afirmar todas(linha.locatario == locatario para linha em linhas)
```

### 5. Regras de engajamento (esqueleto)

```
propósito:        <o que o teste deve responder>
escopo:           <ativos, endereços, janelas de tempo>
fora de escopo:   <negação de serviço, engenharia social, acesso físico, dados reais>
abordagem:        <caixa-preta | cinza | branca; material fornecido>
contatos:         <responsável do alvo, contato 24 h, caminho de escalonamento>
critério de parada: <impacto inesperado, acesso a dado sensível, pedido do contato>
dados encontrados: <como guardar, quem acessa, quando destruir>
entregáveis:      <relatório reproduzível, reunião de devolutiva, reteste>
autoridade:       <assinatura de quem pode autorizar o teste>
```

## Referências

**Livros**

- Mark Dowd, John McDonald, Justin Schuh, *The Art of Software Security Assessment*, Parte I (processo de revisão de aplicações, revisão de design e operacional) e Parte II (classes de vulnerabilidade) — https://ieee-security.org/Cipher/BookReviews/2007/Dowd_by_Austin.html (resenha técnica detalhada; texto do livro não aberto) — embasa: necessidade de processo estruturado de revisão antes de ler código; tratar corrupção de memória como explorável até prova em contrário.
- Andreas Zeller, Rahul Gopinath, Marcel Böhme, Gordon Fraser, Christian Holler, *The Fuzzing Book*, capítulos "Greybox Fuzzing" e "Fuzzing with Grammars" — https://www.fuzzingbook.org/ e https://www.fuzzingbook.org/html/GreyboxFuzzer.html e https://www.fuzzingbook.org/html/GrammarFuzzer.html — embasa: laço de fuzzing guiado por cobertura (corpus, mutação, escalonador de energia), geração por gramática e seus limites.
- Brian Chess, Jacob West, *Secure Programming with Static Analysis*, e Michael Sutton, Adam Greene, Pedro Amini, *Fuzzing: Brute Force Vulnerability Discovery*, e Stuttard, Pinto, *The Web Application Hacker's Handbook* (não aberto: citado por conhecimento consolidado; capítulos sobre fluxo de dados contaminados, sumidouros e fontes; modos de fuzzing; metodologia de teste de aplicações web) — embasa: modelo de fontes, sumidouros e sanitizadores; confirmado por fontes abertas abaixo (guia de teste e manual de testes).

**Artigos/papers**

- Caitlin Sadowski et al., "Lessons from Building Static Analysis Tools at Google", *Communications of the ACM*, 2018 — https://research.google/pubs/lessons-from-building-static-analysis-tools-at-google/ (página com resumo; texto completo não aberto) — embasa: achados exibidos antes de o código entrar na base, corrigidos por escolha dos engenheiros, uso diário por quase todos.
- Valentin J. M. Manès et al., "The Art, Science, and Engineering of Fuzzing: A Survey" (*IEEE TSE*) — https://arxiv.org/abs/1812.00140 (resumo) — embasa: definição de fuzzing e modelo unificado.
- Bessey et al., "A Few Billion Lines of Code Later" (CACM, 2010) e Miller, Fredriksen, So, "An Empirical Study of the Reliability of UNIX Utilities" (1990): não abertos; citados por conhecimento consolidado, sem regra que dependa exclusivamente deles.

**Blogs**

- Trail of Bits, "Publishing Trail of Bits' CodeQL queries" — https://blog.trailofbits.com/2023/12/06/publishing-trail-of-bits-codeql-queries/ — embasa: consultas específicas ao projeto, fluxo de dados da fonte ao sumidouro, filtros e listas de exclusão contra falsos positivos.
- Trail of Bits, "Streamline your static analysis triage with SARIF Explorer" — https://blog.trailofbits.com/2024/03/20/streamline-the-static-analysis-triage-process-with-sarif-explorer/ — embasa: fluxo de triagem (filtrar ruído, classificar como falha, falso positivo ou pendência, compartilhar a classificação) e formato padronizado de resultados.
- Trail of Bits, Testing Handbook (introdução) — https://trailofbits.github.io/testing-handbook-preview/pr-preview/pr-12 — embasa: configuração de ferramenta raramente otimizada gera ruído; dificuldade de configurar em CI.
- PortSwigger Research — https://portswigger.net/research — embasa: pesquisa contínua de técnicas de ataque web que motivam testes dinâmicos e manuais.

**Sites/guias de referência**

- NIST SP 800-115, *Technical Guide to Information Security Testing and Assessment* — https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-115.pdf (aberto via download local e extração de texto) — embasa: fases do pentest (planejamento, descoberta, ataque, relatório), varreduras com alta taxa de falsos positivos e negativos, validação manual, modelo de regras de engajamento.
- OWASP Web Security Testing Guide — https://wstg.owasp.org/ — embasa: catálogo versionado de testes com identificadores citáveis.
- OWASP Application Security Verification Standard — https://asvs.owasp.org/ — embasa: padrão de requisitos para delimitar o que o teste cobre e especificar verificação em contrato.
- Google, *Creating Your VDP* — https://developers.google.com/android/play-protect/starting-a-vdp/docs/creating-your-vdp — embasa: política, escopo inicial pequeno, proteção legal a pesquisadores, rodízio de triagem e pré-requisitos antes de abrir o programa.
- Google, repositório de documentação de fuzzing, "What makes a good fuzz target" — https://github.com/google/fuzzing/blob/master/docs/good-fuzz-target.md — embasa: propriedades de um bom alvo, corpus, dicionário, taxa de execuções.
- Google, "Structure-aware fuzzing" — https://github.com/google/fuzzing/blob/master/docs/structure-aware-fuzzing.md — embasa: mutadores conscientes de estrutura e entradas como sequência de chamadas.

Tópicos relacionados: [modelagem de ameaças](./02-modelagem-de-ameacas.md), [catálogos de riscos](./03-owasp-top-ten-e-catalogos-de-riscos.md), [validação e injeção](./04-validacao-como-defesa-e-injecao.md), [gestão de segredos](./10-gestao-de-segredos.md), [cadeia de suprimentos](./13-seguranca-da-cadeia-de-suprimentos.md), [ciclo de desenvolvimento seguro](./14-ciclo-de-desenvolvimento-seguro.md), [trilha de auditoria e detecção](./16-trilha-de-auditoria-e-deteccao.md), [gestão de vulnerabilidades e resposta a incidentes](./17-gestao-de-vulnerabilidades-e-resposta-a-incidentes.md), [testes e qualidade](../testes-e-qualidade/).
