---
assunto: "planejamento-e-requisitos"
topico: "arquitetura-minima-viavel"
resumo: "Quanto de arquitetura decidir antes de validar um produto novo: o conjunto mínimo de escolhas fundamentais, o esqueleto ambulante (walking skeleton) como primeira fatia de ponta a ponta, o que decidir cedo e o que adiar, e os gatilhos para investir mais."
quando_ler: "ao iniciar um produto ou módulo novo, ao decidir o que entra na primeira entrega técnica, ao escolher entre \"projetar tudo antes\" e \"projetar nada\", ao ser tentado a construir infraestrutura para escala hipotética, ou ao decidir se é hora de rever a arquitetura depois do MVP."
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/02-atributos-de-qualidade, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, planejamento-e-requisitos/08-bounded-contexts, planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, planejamento-e-requisitos/17-estimativa, planejamento-e-requisitos/18-priorizacao-de-escopo, planejamento-e-requisitos/19-roadmap-incremental, arquitetura-e-estilos, decisoes-e-documentacao, entrega-continua, observabilidade-e-operacao, seguranca-por-design, testes-e-qualidade, multi-tenancy, tempo-dinheiro-e-identificadores, integracao-e-legado, sociotecnico, banco-de-dados]
---
# Arquitetura mínima viável e walking skeleton

## Conceitos

**Problema que resolve.** Um produto novo opera sob duas incertezas ao mesmo tempo: não se sabe se o mercado quer o produto, e não se sabe se a solução técnica sustenta o produto. Projetar tudo antes (big design up front) gasta esforço em decisões baseadas em palpites que o primeiro contato com usuários invalida. Não projetar nada produz um sistema que não pode ser mantido nem evoluído e que, ao dar certo, precisa ser reescrito. A arquitetura mínima viável (AMV) é a resposta intermediária: decidir cedo apenas o que é caro de reverter ou ameaça a viabilidade, e deixar o resto para quando houver evidência.

**Arquitetura mínima viável (AMV).** Par técnico do produto mínimo viável (MVP, ver [15-mvp-produto-minimo-viavel](./15-mvp-produto-minimo-viavel.md)). O MVP testa viabilidade de mercado; a AMV testa viabilidade técnica: o produto pode ser sustentado, mantido e adaptado ao longo do tempo. Diferente de um protótipo, o MVP não é descartado, então a AMV precisa ser fundação evolutiva. Existem duas leituras do termo:

| Leitura | Conteúdo | Uso |
|---|---|---|
| Conjunto mínimo de componentes | Só o que as funcionalidades pedem; decisões táticas; retrabalho esperado se o produto der certo | Rejeitada como definição: ignora requisitos de qualidade e gera reescrita |
| Conjunto pequeno de escolhas fundamentais | As poucas decisões que o time toma sobre a solução, testadas e evoluídas empiricamente, mais um mínimo de práticas que mantêm o produto viável | **Adotada** neste tópico |

**Teste de inclusão (o que entra na AMV).** Uma decisão entra se (a) afeta a viabilidade ou a sustentabilidade do produto, ou (b) revertê-la depois custaria dinheiro ou tempo a ponto de ser antieconômico, impraticável ou impossível. Fora disso, adia-se. A AMV cobre apenas os requisitos de qualidade (QARs) que o time conhece de fato, não os supostos. Fowler resume a mesma ideia em outra formulação: arquitetura é o conjunto dos elementos difíceis de mudar.

**Corda, não degrau.** A AMV acompanha o MVP de perto: não corre à frente (construiria para hipóteses não validadas) nem fica para trás (o produto deixa de ser sustentável). Cada incremento melhora um resultado para um grupo de usuários, e a AMV cresce só o necessário para sustentar esse resultado. Algum retrabalho é normal; a necessidade de reescrita completa indica que a arquitetura falhou.

**Esqueleto ambulante (walking skeleton).** Implementação minúscula do sistema que executa uma função pequena de ponta a ponta e liga os principais componentes arquiteturais. Não precisa usar a arquitetura final, mas precisa atravessar entrada, lógica, persistência e integrações principais, e ser construída, implantada e testada de forma automatizada. Seu valor é expor cedo incerteza de integração, de ambiente e de ferramental, que costuma ser a maior fonte de surpresas tardias. É a primeira coisa construída, antes das funcionalidades.

**Lei de Gall.** John Gall, em *Systemantics* (1975, publicado primeiro como *General Systemantics*): um sistema complexo que funciona é invariavelmente o resultado da evolução de um sistema simples que funcionava; um sistema complexo projetado do zero nunca funciona e não se conserta com remendos, e é preciso recomeçar de um sistema simples que funcione. O trecho vem precedido da ressalva de que um sistema simples pode ou não funcionar: a lei não diz que simples basta, diz que o funcionamento de ponta a ponta precede o crescimento. O esqueleto ambulante é a aplicação direta. Ressalva de fonte: o rótulo "lei de Gall" é posterior ao livro (o nome não consta da obra; a Wikipedia registra citações por Ken Orr em 1981 e por Grady Booch desde 1991) e a lei é aforismo observacional, não resultado medido; usar como heurística de partida, não como prova.

**Termos vizinhos (não confundir).**

| Técnica | Pergunta que responde | Destino do código |
|---|---|---|
| Walking skeleton | Os componentes principais se conectam, constroem, implantam e testam de ponta a ponta? | Permanece: é a base do sistema |
| Tracer bullet (código traçante) | Como é um caminho fino, real e repetível do requisito ao resultado visível, no ambiente real? Ajuda a mirar com feedback | Permanece: código enxuto, porém completo, que forma o esqueleto |
| Protótipo | Uma pergunta específica (algoritmo, interface, desempenho) é viável? | Descartado por desenho |
| Spike | Quanto custa ou como funciona esta incerteza técnica pontual? | Descartado; o aprendizado é registrado |
| Dancing skeleton | O esqueleto pode ser usado por desenvolvedores para experimentar a arquitetura-alvo? Extensão do esqueleto com ponto de experimentação | Permanece |

A diferença operacional entre tracer e protótipo: se não for possível jogar o protótipo fora, ele deve ser escrito como código traçante desde o início. Um protótipo promovido a produção sem ter sido desenhado para isso é o caminho mais comum para dívida estrutural.

**Modelo de risco para dosar o projeto antecipado.** O esforço de arquitetura deve ser proporcional ao risco de falha. O ciclo: (1) identificar e priorizar riscos de engenharia, descritos como cenários de falha testáveis (ver [03-cenarios-de-atributos-de-qualidade](./03-cenarios-de-atributos-de-qualidade.md) e [05-riscos-premissas-e-incertezas](./05-riscos-premissas-e-incertezas.md)); (2) aplicar técnicas que mitigam os riscos mais altos; (3) avaliar se o risco foi reduzido o bastante para começar ou retomar a codificação. Esse trabalho costuma consumir de horas a poucos dias e cabe em uma iteração junto com entrega de funcionalidade. Modelos parciais bastam: por exemplo, só um modelo de vazão do servidor, se vazão é o risco dominante. Aplicar toda técnica disponível devolve ao big design up front.

**YAGNI e seus custos.** Capacidade construída para uma necessidade esperada e não confirmada é "funcionalidade presuntiva". Seus quatro custos: construção (esforço em algo que pode nunca ser usado), atraso (adia funcionalidades mais valiosas), carga (complexidade que desacelera toda mudança posterior) e reparo (suposições antigas que exigem retrabalho). Abstrações e parametrizações para casos hipotéticos também são funcionalidade presuntiva. YAGNI não é argumento contra refactoring nem contra saúde do código: ele só funciona quando há refactoring, testes automatizados e entrega contínua que mantenham a mudança barata. Sem essas práticas, adiar vira passivo.

**Reversibilidade como critério central.** Adiar o que for possível, tornar reversível o resto e prototipar a mudança futura para medir o quão difícil ela seria. Decisões difíceis de reverter (de mão única) merecem deliberação, evidência e experimento antes de serem tomadas; as reversíveis (de mão dupla) devem ser tomadas rápido e revistas com os dados.

**Momento da decisão.** Adiar até o último momento responsável evita comprometer cedo demais, mas o "momento" é difícil de identificar e esperar demais decide por omissão. Critério prático: decidir quando a decisão destrava o trabalho de outros ou quando o custo de adiar passa a superar o benefício de adiar; senão, aprender mais e manter a opção aberta.

**Erros de arquitetura que mais custam caro de corrigir depois do MVP** (síntese de prática, não ranking de uma fonte única; o critério é a reversão antieconômica): (1) dados sem dono por módulo e acesso cruzado a tabelas (regra 14); (2) identificadores, formatos de dinheiro e de tempo expostos ou persistidos sem decisão (regra 15); (3) isolamento entre clientes ausente do modelo de dados (regra 16); (4) modelo de dados e regime de consistência escolhidos por moda (regra 17); (5) modelo de domínio acoplado ao formato de sistema externo (regra 18); (6) segurança básica deixada para depois (regra 3); (7) ausência de observabilidade e de testes automatizados, que torna toda mudança arriscada (regras 11 e 20); (8) protótipo promovido a produção (regra 10); (9) separação precoce em muitos serviços com fronteiras erradas (regra 21).

**Quanto projeto antecipado.** Faixa útil entre os extremos: projeto antecipado iterativo e incremental, limitado a horas, dias ou poucas semanas, que termina quando se entendem os direcionadores arquiteturais (requisitos, atributos de qualidade, restrições), o contexto e o escopo, as decisões significativas (tecnologia, modularidade), quando se consegue comunicar a visão técnica, quando há confiança de que o projeto atende aos direcionadores e quando os riscos foram identificados e aceitos. "Decisões significativas" são definidas pelo custo de mudança, não pela granularidade. Detalhe fino (esquema de tabelas, assinaturas) não faz parte desse trabalho.

## Regras

**Definir o conteúdo**

1. **DEVE** derivar o conteúdo da AMV dos direcionadores conhecidos (requisitos de qualidade medidos, restrições, riscos priorizados), nunca de projeções de escala não validadas. Porque: a arquitetura é guiada por requisitos de qualidade, e requisito suposto gera sobreconstrução cara ou subconstrução frágil.
2. **DEVE** aplicar o teste de inclusão a cada decisão antes de tomá-la agora: afeta viabilidade ou sustentabilidade, ou é antieconômica de reverter? Se nenhum dos dois, adiar. Porque: separa o pouco que importa do muito que pode esperar.
3. **DEVE** tratar segurança básica (identidade, autorização, proteção de dados em trânsito e em repouso, gestão de segredos) como parte inegociável da primeira entrega, fora da barganha de escopo. Porque: retrofit de segurança em dados e fronteiras já em produção é caro e o incidente tem custo assimétrico. Ver [seguranca-por-design](../seguranca-por-design/).
4. **DEVE** escrever os requisitos de qualidade conhecidos como cenários mensuráveis e mantê-los no backlog ao lado das funcionalidades. Porque: sem isso a AMV não tem critério de "suficiente".
5. **DEVE** registrar cada decisão fundamental com motivo, alternativas descartadas e o gatilho que a reabre. Porque: a transparência permite adaptar depois sem arqueologia. Formato e processo em [decisoes-e-documentacao](../decisoes-e-documentacao/).
6. **DEVE** limitar o projeto antecipado por tempo (horas a poucas semanas) e encerrá-lo pelos critérios de parada do Conceitos. Porque: sem fim definido, o projeto antecipado se expande até virar big design up front.

**Construir o esqueleto**

7. **DEVE** construir o esqueleto como primeiro item da entrega, antes das funcionalidades, escolhendo a fatia de menor valor funcional que atravesse todos os componentes principais. Porque: expõe cedo a incerteza de integração e de ambiente quando corrigir ainda é barato.
8. **DEVE** fazer o esqueleto rodar em ambiente real ou equivalente (não só na máquina do desenvolvedor), com construção, implantação e pelo menos um teste de ponta a ponta automatizados. Porque: esqueleto que só funciona localmente não valida ferramental nem implantação, que são metade do risco. O desenho do pipeline em si fica em [entrega-continua](../entrega-continua/).
9. **DEVE** incluir no esqueleto a integração externa de maior risco (provedor, sistema legado, fila, serviço de identidade), mesmo que simulada de forma mínima porém real no contrato. Porque: integração é a principal causa de surpresa tardia.
10. **DEVE** escrever o esqueleto como código de produção (testado, versionado, revisado), não como protótipo. Porque: protótipo vira produção por inércia e carrega dívida estrutural.
11. **DEVE** incluir no esqueleto observabilidade mínima (log estruturado, uma métrica de saúde e correlação de requisição) e a verificação de pelo menos um requisito de qualidade. Porque: monitoramento é requisito de qualidade e é o sensor que detecta quando a AMV deixou de bastar. Ver [observabilidade-e-operacao](../observabilidade-e-operacao/).
12. **DEVERIA** tornar o esqueleto o ponto de partida de todos os desenvolvedores (clone, execute, teste em minutos) e mantê-lo sempre verde. Porque: serve de referência viva da arquitetura e de base para o fatiamento vertical (ver [13-historias-de-usuario-e-fatiamento](./13-historias-de-usuario-e-fatiamento.md)).
13. **DEVERIA** fazer cada funcionalidade seguinte ser uma fatia vertical sobre o esqueleto, uma por vez, validando o alinhamento com o alvo a cada uma. Porque: ajustes são mais baratos enquanto o sistema é pequeno.

**Decidir cedo o que é caro de reverter**

14. **DEVE** definir cedo as fronteiras de módulo e de propriedade dos dados (cada dado tem um módulo dono; ninguém lê as tabelas de outro módulo), mesmo com uma única unidade implantável. Porque: dividir depois só é viável se a modularidade já existe; dependências cruzadas de dados impedem a separação limpa. Ver [08-bounded-contexts](./08-bounded-contexts.md).
15. **DEVE** decidir cedo o que se torna contrato publicado para terceiros ou para dados persistidos: formato de identificadores, formato de eventos e de APIs externas, representação de dinheiro, de tempo e de zonas. Porque: depois que clientes externos e dados históricos dependem do formato, mudar exige migração coordenada. Ver [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/).
16. **DEVE** decidir cedo as dimensões estruturais que atravessam todos os dados quando o produto já as exige: isolamento entre clientes (tenant), propriedade de dados, requisitos regulatórios de residência e retenção. Porque: adicionar uma dimensão ortogonal a todas as tabelas e consultas depois do lançamento é uma das reformas mais caras. Ver [multi-tenancy](../multi-tenancy/).
17. **DEVE** escolher o modelo de dados primário e o regime de consistência das transações do núcleo com base nos acessos e invariantes reais, não em moda. Porque: dados persistidos são a parte mais difícil de migrar. Ver [banco-de-dados](../banco-de-dados/INDICE.md).
18. **DEVE** isolar o modelo do domínio do formato de sistemas externos por uma camada de tradução, quando há integração com legado ou terceiros. Porque: evita que o modelo próprio herde o desenho alheio. Ver [integracao-e-legado](../integracao-e-legado/).

**Adiar com responsabilidade**

19. **DEVE** adiar tudo que o requisito de qualidade atual não exige (cache, mensageria assíncrona, réplicas, particionamento, múltiplas regiões, divisão em serviços) e registrar o gatilho que reabrirá a decisão. Porque: o custo de carga é pago todos os dias, o benefício só aparece se a hipótese se confirmar.
20. **DEVE** preservar as práticas que mantêm a mudança barata: testes automatizados, integração contínua, refactoring contínuo, entrega frequente. Porque: são a precondição do YAGNI; sem elas, adiar é aposta sem rede.
21. **DEVERIA** começar com uma única unidade implantável modular quando o time não tem experiência com sistemas distribuídos, e só separar serviços quando as fronteiras estiverem estáveis. Porque: o custo operacional de muitos serviços atrasa times pequenos e as fronteiras corretas só se revelam com o uso.
22. **DEVERIA** preferir decisões reversíveis e, para as irreversíveis, gastar o esforço extra em evidência (experimento, prova de conceito, simulação de mudança). Porque: concentra deliberação onde o erro é caro.
23. **DEVERIA** instalar pontos de extensão apenas quando o custo é próximo de zero e a mudança é provável: interface estreita em torno de dependência externa, configuração externalizada, identificadores opacos, versão no contrato. Porque: é a preparação mínima que YAGNI admite, porque não acrescenta complexidade relevante.
24. **DEVERIA** copiar arquitetura e solução de terceiros de forma seletiva, adotando só o que o MVP exige, evitando amarração desnecessária ao fornecedor, e reavaliar quando o contexto diferir. Porque: acelera a partida, mas arquitetura herdada traz requisitos que não são os seus.

**Evitar**

25. **EVITAR** flexibilidade presumida: abstração, parâmetro ou camada para um caso hipotético que ninguém pediu. Porque: soma custo de carga e dificulta a leitura sem benefício comprovado.
26. **EVITAR** dimensionar infraestrutura para o sucesso projetado. Porque: patrocinadores tendem a superestimar a adoção, e o investimento fica sem retorno.
27. **EVITAR** usar YAGNI como justificativa para negligenciar qualidade do código, modelo de dados ou segurança. Porque: YAGNI vale para capacidade presuntiva, não para a saúde do que já existe.
28. **EVITAR** deixar a AMV muito à frente do MVP (constrói para hipótese não validada) ou muito atrás (produto insustentável). Porque: é o desvio de deriva que os gatilhos de revisão existem para detectar.
29. **EVITAR** reescrita completa como estratégia de evolução. Porque: reescritas raramente têm sucesso; é preferível partir dos resultados desejados e substituir por partes. Evolução contínua por fitness functions e a gestão formal de dívida técnica ficam em [decisoes-e-documentacao](../decisoes-e-documentacao/).
30. **EVITAR** esqueleto que atravessa só uma camada (interface com dados falsos) ou que omite implantação. Porque: não valida as conexões, que são o ponto da técnica.

**Crescer por evolução**

31. **DEVE** partir do sistema mais simples que funcione de ponta a ponta e fazê-lo crescer por incrementos que mantêm o conjunto funcionando, em vez de projetar o sistema complexo inteiro antes de existir algo executável. Porque: pela lei de Gall, sistema complexo projetado do zero não funciona e não se conserta por remendos; o que funciona descende de um simples que já funcionava. Se o simples não funcionar, corrigi-lo antes de acrescentar: crescer sobre base que não funciona repete o erro.

## Decisões

**Decidir agora ou adiar**

| Se a decisão... | Faça | Senão |
|---|---|---|
| é de mão única (dados persistidos, contrato publicado, isolamento entre clientes, identificadores) e o produto já depende dela | Decidir agora, com evidência e registro | Adiar com gatilho registrado |
| só pode ser reposta com migração de dados históricos | Decidir agora; prototipar a migração futura para medir o custo | Tratar como reversível |
| é segurança básica ou conformidade obrigatória | Incluir na primeira entrega | Não há "senão": não negociável |
| serve a requisito de qualidade medido e atual | Implementar o mínimo que cumpre o cenário | Adiar |
| serve só a escala ou uso projetado, não medido | Adiar; registrar o número que dispara a decisão | Implementar apenas se o custo de adiar superar o de fazer |
| é reversível por refactoring barato (nomes, estrutura interna, escolha de biblioteca atrás de interface) | Decidir rápido, o mais simples possível | Deliberar mais |
| bloqueia o trabalho de outras pessoas | Decidir agora, mesmo que provisoriamente | Manter aberta enquanto aprende |

**Escolher o ponto de partida mais simples que não bloqueia o crescimento.** A comparação entre estilos arquiteturais (camadas, hexagonal, orientado a eventos, serviços) fica em [arquitetura-e-estilos](../arquitetura-e-estilos/); aqui só se decide o ponto de partida mais simples que não bloqueia o crescimento.

| Se | Faça | Senão |
|---|---|---|
| o time é pequeno, o domínio é novo e as fronteiras ainda são incertas | Unidade implantável única, modular, com fronteiras explícitas de código e de dados | Considerar separação em poucos serviços de grão grosso |
| o produto substitui um sistema existente e as fronteiras são conhecidas e estáveis | Poucos serviços de grão grosso alinhados às fronteiras conhecidas | Unidade única modular |
| o time tem experiência comprovada com sistemas distribuídos e há requisito que exige partes independentes | Serviços separados desde o início | Unidade única modular |
| há uma só necessidade de persistência com acesso relacional e transacional | Um armazenamento primário, esquema mínimo | Adicionar outro armazenamento só quando um cenário medido exigir |
| trabalho lento ou periódico atrapalha a resposta ao usuário | Mover esse trabalho para tarefa em segundo plano na mesma unidade | Não introduzir broker até haver cenário que o exija |
| a validação de mercado exige entregar em horas | Fatia fina de valor com fachada final e back-end substituível (ver nota minoritária) | Esqueleto completo antes do primeiro usuário |

> Nota (posição minoritária): começar com serviços independentes. Defende-se que o time ganha prática em equipes pequenas e separadas, que fronteiras de serviço ajudam a escalar o desenvolvimento e que serve a substituição de sistemas com fronteiras previsíveis. A posição dominante, adotada aqui, é começar com unidade única modular, porque o custo operacional de serviços atrapalha times pequenos e fronteiras corretas só se revelam com o uso. A fonte consultada só admite essa partida para times com experiência prévia em serviços.

> Nota (posição minoritária): "esqueleto sobre muletas". Em vez de ligar todos os componentes arquiteturais, entregar uma fatia ainda mais fina de valor, com a interface já na forma final e um back-end provisório e mais simples (serviços prontos de terceiros, arquivos), substituído por partes sem mudar a interface. Reduz o tempo até o primeiro valor, ao custo de qualidade menor (segurança, flexibilidade) no início. Use quando a pergunta dominante é de mercado e não de viabilidade técnica; não use quando o risco dominante é técnico ou de integração, pois adia exatamente o que o esqueleto expõe.

> Nota (posição minoritária): "momento mais responsável" em vez de "último momento responsável". Argumenta que decisões de impacto arquitetural devem ser tomadas cedo, para que os outros não fiquem bloqueados e para que o estilo inicial não seja fixado por acidente, desde que sejam examinadas e reabertas quando necessário. É compatível com esta base: decide-se cedo o que bloqueia terceiros ou é de mão única, e adia-se o resto.

**Gatilhos para investir mais em arquitetura**

| Se (sinal observável) | Faça | Senão |
|---|---|---|
| Monitoramento mostra violação repetida de um requisito de qualidade (latência, vazão, disponibilidade) | Reavaliar a AMV para esse atributo; aplicar o modelo de risco ao ponto e medir antes de redesenhar | Manter a AMV e continuar medindo |
| O feedback de usuários muda o MVP de forma relevante (pivô, novo MVP) | Reavaliar a AMV inteira; parte dela pode ser desnecessária | Manter a AMV; seguir com a validação |
| Escopo ou visão mudam, ou chega requisito de qualidade novo | Perguntar se a AMV continua mínima e viável; incluir trabalho arquitetural no backlog | Manter a AMV |
| Valor do produto foi confirmado | Quitar a dívida acumulada do MVP e reforçar o que foi diferido; tratar a próxima versão como novo MVP com AMV própria | Manter a dívida registrada e o que foi diferido |
| A dívida acumulada chega ao ponto em que o produto está em risco de ficar insustentável | Pagar dívida antes de acrescentar funcionalidade; ver [decisoes-e-documentacao](../decisoes-e-documentacao/) | Manter o ritmo e reavaliar na próxima revisão |
| A equipe reclama que mudar é difícil, ou o tempo de cada mudança cresce de forma contínua | Tratar como sinal de projeto: sessão de projeto, refactoring dirigido, extração de módulo | Manter a estrutura; observar a tendência |
| Equipes passam a se bloquear entre si na mesma unidade | Avaliar separação por fronteira estável; alinhar equipes à estrutura do sistema. Ver [sociotecnico](../sociotecnico/) | Manter a unidade única; evitar separação precoce |
| Arquitetura de outra aplicação é reutilizada em produto com requisitos diferentes | Revisar a AMV herdada contra os requisitos atuais | Manter a AMV herdada |
| Novo canal ou aplicação passa a ler ou gravar dados legados, mudando carga e segurança | Reavaliar se o legado atende; decidir entre estender, encapsular ou substituir | Manter o acesso mínimo ao legado e continuar medindo |

## Checklist

**Ao planejar**

- [ ] Os requisitos de qualidade conhecidos estão escritos como cenários mensuráveis e priorizados (ver [03-cenarios-de-atributos-de-qualidade](./03-cenarios-de-atributos-de-qualidade.md))?
- [ ] Os cinco ou seis maiores riscos de engenharia estão listados como cenários de falha, com a técnica de mitigação escolhida e a decisão de parar?
- [ ] Para cada decisão fundamental candidata, o teste de inclusão foi aplicado (viabilidade/sustentabilidade ou reversão antieconômica)?
- [ ] Cada decisão de mão única tem evidência, alternativas e dono?
- [ ] Cada item adiado tem um gatilho mensurável de reabertura?
- [ ] O esqueleto foi escolhido como a fatia mais fina que cruza todos os componentes principais e a integração de maior risco?
- [ ] O esqueleto inclui construção, implantação, teste de ponta a ponta e observabilidade mínima, em ambiente real ou equivalente?
- [ ] Segurança básica está dentro do escopo da primeira entrega?
- [ ] Fronteiras de módulo e propriedade dos dados estão definidas?
- [ ] Contratos publicados e formatos persistidos (identificadores, dinheiro, tempo) estão decididos?
- [ ] Há limite de tempo para o projeto antecipado e critério de parada?
- [ ] As práticas que mantêm a mudança barata (testes, integração contínua, refactoring) existem desde o primeiro dia?

**Ao revisar**

- [ ] O esqueleto está verde, implantável por automação e é o ponto de partida dos novos desenvolvedores?
- [ ] Algum código de protótipo ou spike foi promovido sem reescrita?
- [ ] Existe abstração ou parâmetro sem pedido concreto que o justifique?
- [ ] Algo está sendo construído para escala ou uso que nenhuma medida sustenta?
- [ ] Algum módulo lê dados de outro módulo sem passar pelo contrato dele?
- [ ] Os gatilhos registrados foram avaliados com dados atuais?
- [ ] A AMV está à frente ou atrás do MVP (deriva)?
- [ ] Os requisitos de qualidade reais (medidos em produção) ainda correspondem aos supostos na AMV?
- [ ] A dívida registrada do MVP foi quitada depois da validação do valor?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Semanas de diagramas e documentos sem uma linha de código implantada | Limitar o projeto antecipado por tempo; construir o esqueleto e aprender com ele |
| Primeira entrega "só com a interface", dados fixos, sem persistência nem implantação | Refazer a fatia atravessando todos os componentes e implantada em ambiente real |
| Esqueleto funciona só na máquina de quem o escreveu | Automatizar construção e implantação; incluir teste de ponta a ponta no pipeline |
| Protótipo promovido a produto porque "já funciona" | Reescrever como código traçante/produção antes de acrescentar funcionalidade, ou rotular e descartar na origem |
| Muitos serviços, fila, cache e réplicas antes do primeiro usuário | Consolidar em unidade modular; reintroduzir cada peça quando o cenário medido pedir |
| Camadas e interfaces genéricas "para quando precisarmos" | Remover a abstração sem uso; manter só pontos de extensão de custo quase zero |
| "Fazemos segurança depois" | Trazer o baseline de segurança para a primeira entrega |
| Todos os módulos leem e gravam as mesmas tabelas | Definir dono por dado e forçar acesso pelo contrato do módulo |
| Identificadores sequenciais ou formatos de dados expostos a clientes sem versão | Adotar identificadores opacos e versionar contratos antes da publicação |
| Dimensão de isolamento entre clientes ignorada porque "é só o primeiro cliente" | Incluir a dimensão no modelo agora, mesmo que só exista um cliente |
| Sem logs, métricas ou alertas porque "é só um MVP" | Instalar observabilidade mínima no esqueleto; sem ela não há como saber quando a AMV deixa de bastar |
| Dívida do MVP nunca entra no backlog depois da validação | Agendar a quitação como resposta ao gatilho "valor confirmado" |
| A equipe propõe "reescrever tudo" ao primeiro sinal de dor | Medir o gargalo, aplicar modelo de risco, substituir por partes |
| Decisões de mão única tomadas num e-mail ou conversa, sem registro | Registrar motivo, alternativas e gatilho de revisão |
| Todo requisito de qualidade tratado como "máximo" | Quantificar o necessário agora; o excedente vira item adiado com gatilho |

## Exemplo agnóstico

Produto fictício: sistema de agendamento de consultas para clínicas (multi-clínica, envia lembretes por mensageria de terceiros, cobra por consulta).

**1. Ficha da AMV (resultado do projeto antecipado, timebox de 3 dias).**

```
produto: agendamento-de-consultas
mvp_hipotese: clínicas pequenas reduzem faltas em 20% com lembrete automático
direcionadores_conhecidos:
  - QAR1: criar agendamento em <= 500 ms no p95 com até 20 clínicas
  - QAR2: dados de paciente visíveis só à clínica dona (requisito legal)
  - QAR3: lembrete enviado até 5 min do horário programado
  - restrição: time de 3 pessoas, sem experiência com sistemas distribuídos
riscos_priorizados:
  - R1 (alto): integração com provedor de mensagens (limites, falhas) -> entra no esqueleto
  - R2 (alto): vazamento entre clínicas -> decisão cedo (isolamento) + teste automatizado
  - R3 (baixo): carga acima de 20 clínicas -> adiado; gatilho abaixo
decisoes_agora (mão única):
  - isolamento: todo registro tem clinica_id; toda consulta filtra por ele
  - identificadores: opacos, não sequenciais, expostos a clientes
  - dinheiro: inteiro em menor unidade + moeda; tempo: instante UTC + fuso da clínica
  - módulos: agenda, pacientes, cobrança, lembretes; cada um dono dos seus dados
  - implantação: uma unidade modular; um armazenamento relacional
  - segurança: autenticação e autorização por clínica desde a primeira entrega
adiado_com_gatilho:
  - cache de leitura          -> se p95 de leitura > 400 ms por 3 dias seguidos
  - broker de mensagens       -> se lembretes > 50 mil/dia ou tarefa em segundo plano ultrapassar a janela de QAR3
  - separar "lembretes" em serviço -> se duas equipes passarem a se bloquear no mesmo módulo
  - réplica de leitura        -> se CPU do primário > 70% sustentada
```

**2. Esqueleto (fatia mais fina que atravessa tudo).** Função: "uma clínica autenticada cria um agendamento e um lembrete é emitido ao provedor".

```
passos do esqueleto (ordem):
  1. repositório + pipeline: build -> testes -> implantação automática em ambiente de teste
  2. endpoint criar_agendamento(clinica, paciente, horario) com autenticação real
  3. persistência real: grava agendamento com clinica_id; migração versionada aplicada pelo pipeline
  4. tarefa em segundo plano: lê agendamentos pendentes e chama o provedor de mensagens (contrato real, conta de teste)
  5. observabilidade: log estruturado com id de correlação; métrica "agendamentos_criados"; verificação de saúde
  6. teste de ponta a ponta no ambiente implantado:
       dado clinica A autenticada
       quando cria agendamento
       então registro existe com clinica_id = A
        e a chamada ao provedor foi emitida
        e clinica B não enxerga o registro
```

**3. Primeiras fatias sobre o esqueleto (uma por vez, cada uma implantável):** cancelar agendamento, listar agenda do dia, lembrete duplo (24 h e 2 h antes), cobrança por consulta. A cada fatia, revisar a ficha: algum gatilho disparou? algum risco mudou?

**4. Critério de revisão após validar a hipótese.** Se o MVP atinge a meta de redução de faltas: quitar a dívida registrada, medir contra QAR1 a QAR3 com dados reais, reavaliar os itens adiados e tratar a próxima versão como novo MVP com sua própria ficha.

## Referências

**Livros**

- George Fairbanks, *Just Enough Software Architecture: A Risk-Driven Approach*, cap. 3 (modelo orientado a risco) — (não aberto: citado por conhecimento consolidado); o modelo foi confirmado por duas fontes abertas do próprio autor listadas em Artigos/papers — embasa: modelo orientado a risco, esforço proporcional ao risco, modelos parciais, projeto incompleto aceitável.
- Steve Freeman e Nat Pryce, *Growing Object-Oriented Software, Guided by Tests*, cap. 4 ("Kick-Starting the Test-Driven Cycle") e cap. 10 ("The Walking Skeleton") — sumário oficial: https://growing-object-oriented-software.com/toc.html — embasa: o esqueleto ambulante como primeiro passo, decidir sua forma, construir fontes de feedback, expor incerteza cedo (não aberto: citado por conhecimento consolidado; só o sumário foi aberto; a definição foi confirmada pela fonte aberta de Gojko Adzic em Blogs).
- Andrew Hunt e David Thomas, *The Pragmatic Programmer*, tópico sobre tracer bullets — (não aberto: citado por conhecimento consolidado); confirmado pela entrevista dos autores listada em Sites/guias de referência — embasa: tracer code como linha fina de execução de ponta a ponta, permanente, versus protótipo descartável; construir o esqueleto e acrescentar uma funcionalidade por vez.
- Murat Erder, Pierre Pureur e Eoin Woods, *Continuous Architecture in Practice*, princípios de arquitetura contínua — (não aberto: citado por conhecimento consolidado); os princípios foram confirmados no site oficial dos autores, listado em Sites/guias de referência — embasa: focar em atributos de qualidade, adiar decisões de projeto até serem necessárias, projetar para mudança, para construir/testar/implantar/operar e alinhar equipes ao sistema.
- John Gall, *Systemantics* (1975, como *General Systemantics*; edições posteriores *Systemantics* e *The Systems Bible*) — página de metadados da obra (edição de 2002, sem descrição ou trecho): https://openlibrary.org/works/OL5286183W — embasa: existência e histórico de edições do livro; o enunciado da lei foi lido nas fontes secundárias em Sites/guias de referência (livro não aberto: citado por conhecimento consolidado).

**Artigos/papers**

- Pierre Pureur e Kurt Bittner, "A Minimum Viable Product Needs a Minimum Viable Architecture" (InfoQ) — https://www.infoq.com/articles/minimum-viable-architecture — embasa: duas leituras de AMV, relação MVP/AMV, teste de inclusão, QAR conhecidos, monitoramento como QAR.
- Pierre Pureur e Kurt Bittner, artigo sobre "enough architecture" no MVA (InfoQ) — https://www.infoq.com/articles/mva-enough-architecture — embasa: metáfora da corda, decidir cedo versus adiar, gatilhos de revisão, deriva da AMV, dívida do MVP.
- Pierre Pureur e Kurt Bittner, artigo das três perguntas para uma arquitetura melhor (InfoQ) — https://www.infoq.com/articles/three-questions-better-architecture — embasa: três perguntas (vale a pena a ideia? quanta performance e escala? quanta manutenibilidade?), segurança fora do trade-off.
- Pierre Pureur e Kurt Bittner, MVP e MVA com sistemas legados (InfoQ) — https://www.infoq.com/articles/mvp-mva-legacy/ — embasa: gatilhos em contexto de legado, suspeita contra reescrita total, tratar cada release como novo MVP com AMV.
- George Fairbanks, "A Risk-Driven Model for Agile Software Architecture" (Methods & Tools) — https://www.methodsandtools.com/archive/agilearchi.html — embasa: modelo orientado a risco em três passos, risco como probabilidade percebida vezes impacto, esforço proporcional ao risco, projeto incompleto aceitável.
- George Fairbanks, entrevista e trecho sobre o modelo de risco (InfoQ) — https://www.infoq.com/articles/fairbanks-jesa — embasa: exemplos de riscos, projeto antecipado de horas a dias, aplicar todas as técnicas leva de volta ao big design up front.
- Martin Fowler, "Is Design Dead?" — https://martinfowler.com/articles/designDead.html — embasa: projeto planejado versus evolutivo, práticas habilitadoras (testes, integração contínua, refactoring), arquitetura como o que é difícil de mudar, errar para o lado da simplicidade, adiar o que não é do primeiro lançamento.
- Martin Fowler, "Yagni" — https://martinfowler.com/bliki/Yagni.html — embasa: custos de construção, atraso, carga e reparo; funcionalidade presuntiva; YAGNI não contra refactoring; práticas habilitadoras.

**Blogs**

- Martin Fowler, "MonolithFirst" — https://martinfowler.com/bliki/MonolithFirst.html — embasa: começar com unidade única modular, fronteiras difíceis de acertar cedo, posição minoritária de começar com serviços.
- Gojko Adzic, "Forget the walking skeleton, put it on crutches" — https://gojko.net/2014/06/09/forget-the-walking-skeleton-put-it-on-crutches/ — embasa: definição do walking skeleton atribuída ao livro de Cockburn (pequena implementação ponta a ponta que liga os principais componentes), dancing skeleton, alternativa minoritária das muletas.
- Rebecca Wirfs-Brock, "Agile Architecture Myths #2: architecture decisions should be made at the last responsible moment" — https://wirfs-brock.com/rebecca/blog/2011/01/18/agile-architecture-myths-2-architecture-decisions-should-be-made-at-the-last-responsible-moment/ — embasa: "momento mais responsável", quais decisões tomar cedo, custo de atrasar.
- Simon Brown, "Software Architecture isn't about Big Design Up-Front" (artigo do autor; o livro dele, *Software Architecture for Developers*, não foi aberto) — https://dev.to/simonbrown/software-architecture-isn-t-about-big-design-up-front-4hol — embasa: nem projeto antecipado enorme nem nenhum; critérios de parada; decisões significativas definidas pelo custo de mudança; timebox de horas a semanas.

**Sites/guias de referência**

- Continuous Architecture (site dos autores) — https://continuousarchitecture.com/continuous-architecture-principles/ — embasa: seis princípios de arquitetura contínua usados nas regras de adiar e de projetar para mudança.
- Artima, "Tracer Bullets and Prototypes" (entrevista com Hunt e Thomas) — https://www.artima.com/articles/tracer-bullets-and-prototypes — embasa: tracer versus protótipo, esqueleto de ponta a ponta, uma funcionalidade por vez.
- Wikipedia, "John Gall (author)" — https://en.wikipedia.org/wiki/John_Gall_(author) — embasa: enunciado da lei de Gall em três frases e ressalva "um sistema simples pode ou não funcionar", nome não rotulado na obra original, citações por Orr (1981) e Booch (1991 em diante), publicação em 1975 como *General Systemantics*.
- dwmkerr, *hacker-laws* (seção Gall's Law) — https://github.com/dwmkerr/hacker-laws — embasa: segundo enunciado independente da lei, leitura de que sistemas complexos que funcionam evoluem de simples, exemplo da web (fonte secundária, coletânea de aforismos).
