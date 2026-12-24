---
assunto: "arquitetura-e-estilos"
topico: "decomposicao-de-monolito-em-servicos"
resumo: "Como decidir, planejar e conduzir a migração incremental de um monolito para serviços: avaliar decomponibilidade, escolher a estratégia, ordenar extrações, dividir o banco, conviver com o legado e parar no estágio certo."
quando_ler: "ao avaliar se um monolito existente deve virar serviços, ao planejar a ordem de extração, ou ao dividir o banco de dados de um sistema que precisa continuar em produção"
relacionados: [arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/08-arquitetura-baseada-em-servicos-e-soa, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos, arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, banco-de-dados/15-migrations-de-schema, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/23-cdc-captura-de-mudancas, integracao-e-legado]
---
# Decomposição de monolito em serviços

## Conceitos

**Decomposição** é a transformação incremental de uma unidade única de implantação em um conjunto de unidades implantáveis de forma independente, preservando o comportamento observável e mantendo o sistema em produção durante todo o processo. É uma decisão de arquitetura com custo alto e retorno condicionado a um objetivo explícito. Não é um fim em si.

**Modelo mental central: costura (seam).** Costura é uma porção do código que pode ser tratada isoladamente, sem alterar o resto da base. Em decomposição, o objetivo é encontrar costuras que possam virar fronteiras de serviço. Bons candidatos são contextos delimitados (bounded contexts) do domínio, porque são coesos e fracamente acoplados por definição. Há costuras de código (pacotes, módulos, interfaces) e costuras de dados (tabelas, esquemas). As de dados são as mais difíceis.

**Duas estratégias de partida** para um monolito existente:

| Estratégia | Ideia | Pré-requisito |
|---|---|---|
| **Decomposição baseada em componentes** | Usa a estrutura interna existente (pacotes, módulos). Mede, limpa, agrupa em domínios e só então extrai serviços, um por vez. | Estrutura reconhecível; boa parte dos componentes com acoplamento sob controle. |
| **Bifurcação tática (tactical forking)** | Copia a base inteira uma vez por serviço pretendido e **apaga** o que não pertence a cada cópia. Remover é mecanicamente mais simples que religar chamadores. | Nenhum. Funciona em "bola de lama", mas duplica código e dívida técnica. |

**Alvo.** O destino costuma ser um ecossistema de serviços cada um encapsulando uma capacidade de negócio, construído, testado e liberado de forma independente, com times de vida longa donos de cada serviço. O tamanho do serviço importa menos que a autonomia. Ver [Microsserviços](./09-microsservicos.md) e [Arquitetura baseada em serviços](./08-arquitetura-baseada-em-servicos-e-soa.md).

**Estágios intermediários são destinos válidos.** Entre o monolito e muitos serviços pequenos existem: monolito modular ([07](./07-monolito-modular.md)), poucos serviços de grão grosso por domínio ([08](./08-arquitetura-baseada-em-servicos-e-soa.md)) e só depois serviços mais finos. Decompor "até onde o problema exige" é a regra; "até onde a moda manda" é o erro.

**Unidade atômica de migração.** Cada incremento deve (1) construir e implantar o novo serviço, (2) redirecionar **todos** os consumidores para ele e (3) aposentar o caminho antigo no monolito. Parar após o passo 2 deixa dois caminhos para a mesma função e dobra a complexidade.

**O banco é a parte difícil.** A base compartilhada é o acoplamento dominante. Dividir o código sem dividir os dados produz um monolito distribuído ([10](./10-granularidade-de-servicos-e-monolito-distribuido.md)). Perdem-se junções, chaves estrangeiras e transações atômicas entre os dados separados, e essa perda deve ser tratada como decisão de negócio, não só técnica.

**Fora do escopo deste tópico (apenas apontado):**

- Padrão strangler fig e camada anticorrupção como técnicas de integração com legado: ver [../integracao-e-legado/](../integracao-e-legado/).
- Migrations de schema, backfill e expand/contract: ver [../banco-de-dados/15-migrations-de-schema.md](../banco-de-dados/15-migrations-de-schema.md).
- Refatoração de código e code smells: ver [../design-de-codigo/](../design-de-codigo/).
- Implantação gradual e feature flags: ver [../entrega-continua/](../entrega-continua/).
- Reorganização de times durante a migração: ver [../sociotecnico/](../sociotecnico/).

## Regras

### Decidir se decompõe

1. **DEVE** declarar o resultado de negócio ou de engenharia que a decomposição busca, com métrica observável antes de começar (por exemplo: ritmo de mudança de uma área, escala diferenciada, autonomia de time, isolamento de segurança, tecnologia distinta). Porque: sem objetivo mensurável não há como saber se a migração funciona nem quando parar.
2. **DEVE** verificar que o problema é de fato de acoplamento ou de implantação e não de código ruim, processo de entrega lento ou falta de testes. Porque: serviços não consertam modularidade ruim; eles a espalham pela rede.
3. **DEVE** conferir a prontidão operacional antes da primeira extração: ambientes sob demanda, pipeline de entrega por serviço, observabilidade distribuída, capacidade de depurar e proteger chamadas remotas. Porque: sem isso o primeiro serviço vira um gargalo operacional.
4. **DEVERIA** tentar antes a alternativa mais barata: modularizar o monolito, melhorar a entrega, escalar o monolito. Porque: se o objetivo é atingível sem rede, a rede é custo sem retorno.
5. **EVITAR** decompor por imitação de empresas de outra escala. Porque: copiar a arquitetura sem a necessidade traz o custo sem o benefício.
6. **EVITAR** tratar a decomposição como programa separado do trabalho corrente do negócio. Porque: programas longos de substituição ficam obsoletos quando o negócio muda no meio e acabam abandonados ou empilhados sobre o legado, sem nada ser desligado.

### Avaliar decomponibilidade e escolher a estratégia

7. **DEVE** medir o acoplamento da base antes de escolher a estratégia: dependências entre componentes (aferentes e eferentes), ciclos, instabilidade e abstração. Porque: o custo da decomposição é proporcional ao acoplamento existente.
8. **DEVE** escolher decomposição baseada em componentes quando os pacotes refletem o domínio, a maior parte dos componentes está sob controle de acoplamento, o time conhece o código e o sistema precisa continuar rodando. Porque: cada passo é testável, reversível e mensurável.
9. **DEVERIA** escolher bifurcação tática quando a base é uma bola de lama (a maioria dos componentes com alta distância da sequência principal), o conhecimento estrutural se perdeu por rotatividade, a velocidade é crítica e há plano de reescrever as cópias depois. Porque: apagar é mais fácil que extrair quando não há estrutura a preservar.
10. **EVITAR** bifurcar sem plano de limpeza posterior. Porque: a dívida e o acoplamento ficam copiados em cada bifurcação e o resultado é duplicação de código com a mesma má qualidade.
11. **EVITAR** iniciar decomposição quando o sistema será substituído por produto pronto ou quando a base não tem nenhuma estrutura de pacotes a analisar. Porque: não há sinal estrutural para usar ou não há vida útil que pague o esforço.

### Preparar a base (decomposição baseada em componentes)

12. **DEVE** seguir a sequência: identificar e dimensionar componentes → reunir componentes comuns → achatar hierarquias → determinar dependências entre componentes → agrupar em domínios → criar serviços de domínio. Porque: cada passo prepara o seguinte e boundaries decididos sem medição viram palpite.
13. **DEVE** planejar ao menos duas passadas completas, voltando ao dimensionamento após achatar, e às dependências após quebrar ciclos. Porque: cada passo altera os números do anterior.
14. **DEVE** dimensionar cada componente pela fatia do código total (linhas, classes ou instruções), tratando como suspeito o componente muito grande (referência de resenha: acima de 10–15% do total) ou muito pequeno (abaixo de 1–2%). Porque: componente gigante esconde vários domínios e componente minúsculo costuma ser fragmento a absorver.
15. **DEVE** consolidar o código de infraestrutura comum (registro de logs, autenticação, acesso a dados, notificações, auditoria) em um domínio comum, decidindo entre biblioteca compartilhada (acoplamento de implantação) e serviço compartilhado (acoplamento de execução e ponto único de falha). Porque: sem isso cada serviço duplica ou acopla-se ao legado.
16. **DEVE** tratar lógica de **domínio** compartilhada por dois componentes como sinal de acoplamento a resolver, não como serviço comum. Porque: infraestrutura comum é legítima; regra de negócio comum disfarçada de utilitário é acoplamento.
17. **DEVE** achatar a hierarquia de pacotes até um nível uniforme de componente (referência de resenha: no máximo dois níveis abaixo da raiz), movendo classes órfãs da raiz. Porque: hierarquias profundas são empacotamento, não fronteira arquitetural.
18. **DEVE** montar a matriz de dependências entre componentes e eliminar **ciclos** antes da extração, por extração de um componente intermediário, inversão de dependência ou fusão dos componentes que formam um conceito só. Porque: ciclos impedem a extração limpa e são o achado mais perigoso.
19. **DEVERIA** ler a matriz assim: componente muito dependido (alta aferência) é núcleo ou candidato a comum e fica para o fim; bom primeiro candidato é o componente de que quase ninguém depende (pouco a religar) e que depende de pouco (pouco retorno ao monolito). Quando os dois critérios divergem, prevalece o da regra 25. Porque: extrair primeiro o que tem mais dependentes obriga a religar todos eles, e extrair o que mais depende dos outros prende o serviço ao monolito.
20. **DEVE** agrupar componentes em domínios por capacidade de negócio (equivalente a contextos delimitados), com chamadas diretas dentro do domínio e interfaces definidas entre domínios, e nomear por capacidade, não por tecnologia. Porque: o domínio é a fronteira candidata a serviço.
21. **DEVERIA** validar o agrupamento com dados de dependência e com teste de conceito compartilhado (mesma entidade principal, costumam ser implantados juntos, exigiriam chamadas síncronas constantes se separados). Porque: fronteira de domínio é subjetiva e os dados encerram a discussão.
22. **DEVERIA** governar a estrutura com verificações automatizadas rápidas e com limite: nenhum ciclo, nenhuma referência de componente não comum a utilitário compartilhado, limite de profundidade, razão de dependências entre domínios sobre internas. Porque: sem automação a estrutura regride durante os meses da migração.
23. **EVITAR** domínio com um único componente por reflexo. Porque: produz nanosserviços; agrupar demais, por outro lado, recria o monolito.

### Escolher o que extrair primeiro e em que ordem

24. **DEVE** começar por capacidade simples, de borda e fracamente acoplada (por exemplo, autenticação de usuário final, fachada de perfil). Porque: o raio de impacto é pequeno e o objetivo do primeiro serviço é validar entrega, operação e infraestrutura mínima, não ganhar escala.
25. **DEVE** priorizar candidatos com **menos dependências de volta para o monolito**: extrair antes a capacidade da qual outras dependem sem que ela dependa delas (promoções antes de compra, se compra depende de promoções). Porque: chamadas de retorno prendem o serviço ao ciclo de liberação do monolito.
26. **DEVE**, quando o retorno for inevitável, expor uma nova API no monolito e consumi-la por uma camada anticorrupção. Porque: impede que conceitos do legado vazem para o serviço novo (técnica detalhada em [../integracao-e-legado/](../integracao-e-legado/)).
27. **DEVERIA** quebrar cedo os conceitos pegajosos (por exemplo, sessão web) em conceitos de domínio bem definidos e extraí-los um a um. Porque: conceitos difusos de que muitas capacidades dependem bloqueiam o progresso.
28. **EVITAR** criar um serviço único para o conceito pegajoso (um "serviço de sessão") sem desmontá-lo. Porque: move o mesmo acoplamento para a rede e o piora.
29. **DEVERIA** priorizar o que mais importa ao negócio e muda com frequência, usando o histórico de commits para achar pontos quentes e cruzando com o roteiro de produto, validado com negócio e produto. Porque: o benefício de autonomia só aparece onde há mudança.
30. **DEVERIA** considerar, ao pesar candidatos, o motivo de separação: ritmo de mudança, estrutura de time, segurança e proteção de dados sensíveis, tecnologia alternativa. Porque: cada motivo muda qual costura rende mais.
31. **DEVE** decidir por capacidade entre **reaproveitar** e **reescrever**: reaproveitar quando a lógica é complexa, alinhada a um conceito claro e de alto valor intelectual; reescrever quando é majoritariamente código de apoio, mal alinhada ao domínio ou tóxica. Porque: times supervalorizam o código que construíram e a reescrita dirigida costuma ser melhor para código simples.
32. **DEVERIA** deixar a entidade mais central e mais dependida (o núcleo) para o final. Porque: muitos serviços dependem dela; extraída cedo, causa efeito cascata de religação.
33. **EVITAR** escolher como primeiro candidato o mais importante só por ser importante. Porque: o primeiro serviço serve para reduzir risco e ganhar confiança, não para entregar a parte mais crítica.

### Dimensionar fronteiras

34. **DEVERIA** começar com serviços **maiores** em torno de um conceito de domínio e dividir só quando a organização conseguir liberar, monitorar e operar de forma independente as partes adicionais ("macro primeiro, depois micro"). Porque: refatorar entre serviços custa muito mais que dentro do monolito e as fronteiras iniciais estão incertas.
35. **EVITAR** dividir pelas tabelas normalizadas. Porque: gera muitos serviços anêmicos de cadastro, com depuração distribuída e problemas de consistência.
36. **DEVERIA** usar mecanismos de descoberta por links (recursos que apontam para outros) nas APIs. Porque: permitem dividir serviços depois sem quebrar os chamadores.

### Dividir o banco de dados

37. **DEVE** mover a capacidade **verticalmente** com seus dados, lógica e interface, redirecionando os consumidores para a nova API. Porque: extrair só fachada ou só lógica mantendo dados compartilhados não produz serviço independente.
38. **DEVE** mapear quais partes do código leem e escrevem em quais tabelas, agrupando o código de acesso por contexto, e visualizar as restrições do próprio banco (chaves estrangeiras, visões, procedimentos, gatilhos) além do que o código mostra. Porque: o acoplamento escondido em restrições e lógica no banco só aparece com essa varredura.
39. **DEVE** seguir um processo em estágios: (a) criar domínios de dados e inventariar tabelas, visões e rotinas; (b) atribuir cada tabela a um único domínio dono, documentando as contestadas; (c) separar conexões por domínio (usuários ou esquemas distintos no mesmo servidor), corrigindo os acessos indevidos que isso revela; (d) mover os esquemas para servidores separados com execução em paralelo e validação, um domínio por vez; (e) confirmar que nada mais usa o banco antigo para as tabelas migradas e então removê-las. Porque: os estágios (a) a (c) são reversíveis e baratos e expõem as dependências enquanto reescrever junções ainda é fácil.
40. **DEVERIA** **separar o esquema antes de separar o código** do serviço (mesmo processo, esquemas distintos), e só depois extrair o código. Porque: permite reverter ou ajustar sem afetar consumidores e valida a divisão de dados enquanto o custo de erro é baixo. *(Posição minoritária e a ordem inversa: ver nota em Decisões.)*
41. **DEVE** substituir a junção entre dados de donos diferentes por chamada à API do dono, por referência apenas por identificador, por cópia desnormalizada de poucos campos ou por modelo de leitura alimentado por eventos. Porque: a junção deixa de existir ao dividir.
42. **DEVE** aceitar e tratar explicitamente a **perda da chave estrangeira** entre dados de donos diferentes: a restrição passa a ser responsabilidade dos serviços (verificação de consistência entre serviços, limpeza por evento, regra para referência inválida). Porque: a decisão sobre o que fazer com referência órfã é de negócio e deve ser respondida por quem define o comportamento do sistema.
43. **DEVE** resolver **dado compartilhado mutável** achando o conceito de domínio que está modelado só implicitamente no banco (por exemplo, "cliente" escrito por dois contextos), criando-o como componente e expondo-o por API. Porque: duas escritas na mesma tabela por contextos distintos revelam um conceito sem dono.
44. **DEVE** resolver **tabela compartilhada entre conceitos** dividindo-a em duas, cada uma com seu dono. Porque: a tabela genérica misturava conceitos que agora têm ciclos de vida distintos.
45. **DEVERIA** tratar **dados estáticos de referência** (códigos, tabelas de domínio pequeno) como configuração ou enumeração implantada com o serviço, duplicando por serviço; reservar serviço próprio de referência só se volume, complexidade e regras justificarem. Porque: o custo de consistência de uma cópia estática é menor que o de um serviço novo.
46. **DEVE** repensar toda transação que cruza donos de dados: perguntar se precisa mesmo ser atômica, preferir transações locais com consistência eventual, compensação ou saga, e, se o estado realmente exige consistência forte, evitar separá-lo. Porque: transação distribuída é difícil de acertar, trava recursos e limita escala.
47. **DEVERIA** dar nome de domínio ao processo transacional (por exemplo, "pedido em processamento") para ter onde ancorar compensações e monitoramento. Porque: o conceito concreto dá gancho para tratar exceções.
48. **DEVE** planejar **relatórios e análises** desde o começo: sem a base única, junções de relatório deixam de existir. Alternativas: leitura por chamadas de serviço (só para volumes pequenos), bomba de dados mantida pelo mesmo time do serviço e versionada com ele, bomba de dados por eventos (preferível quando os eventos já existem) ou réplica de leitura temporária. Porque: o esquema do monolito era API implícita para relatórios e o público deles continua sendo usuário.
49. **DEVERIA** começar a divisão pelos **caminhos de leitura** e só depois migrar os de escrita. Porque: leituras são mais simples de migrar e validar.
50. **DEVE** tratar a duplicação temporária de dados com sincronização (escrita dupla, gatilhos ou captura de mudanças), com política de reconciliação periódica e de versão. Porque: durante a convivência o dado existe nos dois lados e divergência silenciosa é o risco.
51. **EVITAR** gatilhos bidirecionais permanentes ou escrita dupla sem prazo. Porque: aumentam a complexidade e tornam a sincronização o novo acoplamento. Detalhes de captura de mudanças em [../banco-de-dados/23-cdc-captura-de-mudancas.md](../banco-de-dados/23-cdc-captura-de-mudancas.md); regras de integridade em [../banco-de-dados/04-chaves-e-integridade-referencial.md](../banco-de-dados/04-chaves-e-integridade-referencial.md); modelo de propriedade de dados em [11](./11-dados-em-arquiteturas-de-servicos.md).

### Conduzir a migração e manter o sistema entregando valor

52. **DEVE** migrar em passos atômicos evolutivos (construir, redirecionar todos os consumidores, aposentar o caminho antigo). Porque: cada passo aproxima do alvo e, se parar ali, o sistema não fica pior.
53. **DEVE** manter o monolito liberável e as correções chegando durante a migração, com o código antigo e o novo convivendo por roteamento controlado (técnicas em [../integracao-e-legado/](../integracao-e-legado/) e [../entrega-continua/](../entrega-continua/)). Porque: a migração que congela o negócio não sobrevive.
54. **DEVERIA** priorizar entregar nova funcionalidade já como serviço, quando isso não exige extração, como forma de mostrar valor cedo e ganhar experiência. Porque: é mais fácil que extrair, mas sozinha não elimina o monolito; só a extração incremental de módulos o faz.
55. **DEVE** usar rede de segurança comportamental durante o movimento: testes que caracterizam o comportamento atual, execução em paralelo comparando resultados e implantação gradual. Porque: o objetivo é preservar o comportamento, e mudar comportamento junto com a arquitetura multiplica a causa de qualquer defeito.
56. **DEVERIA** evitar acoplar a migração à reescrita de requisitos (paridade total de funções como meta). Porque: perseguir paridade de funcionalidades empurra para corte único e grande.
57. **DEVE** investir em reduzir o custo de criar um serviço (modelos de projeto, bibliotecas leves, provisionamento autoatendido). Porque: serviços crescem demais quando dividir é caro.
58. **DEVERIA** ensaiar o desenho de fronteiras em quadro antes de investir em código, percorrendo casos de uso por cima das fronteiras propostas e procurando referências circulares e serviços muito tagarelas. Porque: o custo de errar é mínimo no quadro e máximo no banco e nas APIs publicadas.

### Medir e parar

59. **DEVE** acompanhar métricas de progresso e de resultado: porcentagem do código e das tabelas em domínios já extraídos; número de ciclos e de dependências entre domínios; tabelas acessadas por mais de um dono; parcela do tráfego servida pelo caminho novo; código antigo removido; quantidade de funções com dois caminhos vivos; e as métricas do objetivo declarado (frequência de implantação, tempo de entrega, incidentes por serviço). Porque: métricas só de estrutura podem melhorar sem que o objetivo avance.
60. **DEVE** definir critérios de parada por objetivo: parar quando o motivo que justificou a extração estiver atendido e o custo marginal da próxima extração superar o ganho. Porque: nenhuma fonte exige chegar a muitos serviços pequenos.
61. **DEVERIA** tratar como pontos de parada legítimos: monolito modular com fronteiras fiscalizadas; poucos serviços de grão grosso com o restante do monolito; serviços com esquemas logicamente separados (estágio c) enquanto a separação física não se justifica. Porque: cada um já entrega parte do benefício com custo operacional menor.
62. **DEVE** desligar o que foi substituído e tratar "declarar vitória" antes de remover o antigo como falha de migração. Porque: caminho duplo permanente é o pior resultado: custo dos dois mundos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A dor é ritmo de mudança, escala diferenciada, isolamento de segurança ou autonomia de times, e a modularização interna não resolve | Decomponha as capacidades que concentram a dor | Modularize o monolito e melhore a entrega; revisite com métricas |
| A base tem estrutura de pacotes alinhada ao domínio e o time a conhece | Decomposição baseada em componentes | Avaliar bifurcação tática (ver abaixo) |
| A maioria dos componentes tem acoplamento alto, conhecimento estrutural se perdeu e a velocidade pesa | Bifurcação tática com plano de limpeza | Se há tempo e estrutura mínima, componentes |
| Há ciclos entre componentes | Quebrar (componente intermediário, inversão de dependência ou fusão) antes de extrair | Se o ciclo é de um conceito só, fundir e tratá-lo como um serviço |
| Candidatos de extração disponíveis | Primeiro o de borda, pouco dependido e sem retorno ao monolito | Se nenhum é assim, quebrar conceito pegajoso ou criar camada de isolamento antes |
| A capacidade é complexa, alinhada ao domínio e de alto valor | Reaproveitar e extrair o código | Código de apoio, tóxico ou desalinhado: reescrever e aposentar |
| A capacidade compartilha tabela com outras | Dividir tabela, achar o conceito implícito ou atribuir um dono único e expor API | Se o estado exige consistência forte, manter junto |
| Dado de referência estático lido por muitos | Cópia por serviço como configuração | Serviço de referência só se a complexidade justificar |
| Operação hoje transacional abrange dois donos de dados | Local + consistência eventual ou saga; dar nome ao processo | Se a consistência é inegociável, não separar esses dados |
| Há tempo e o consumidor tolera dupla fonte durante a migração | Separar esquema (mesmo processo), validar, depois extrair o código | Código primeiro com dados ainda compartilhados, aceitando risco de monolito distribuído e prazo curto |
| Objetivo atendido com monolito modular ou poucos serviços grandes | Parar ali, medir e revisar periodicamente | Seguir para o próximo candidato só se houver nova dor mensurável |
| Divisão em serviços finos antes de o time operar os primeiros | Manter serviços de grão grosso | Dividir mais quando a operação independente estiver madura |

> Nota (posição minoritária 1, ordem código × dados): a posição dominante nas fontes consultadas é separar o esquema antes do código (esquemas distintos, processo único) para validar a divisão de dados enquanto reverter é barato. Há quem prefira extrair o código primeiro e deixar os dados para depois; é aceitável quando o dado é pouco compartilhado, mas mantém risco de monolito distribuído durante o intervalo.

> Nota (posição minoritária 2, começar com monolito ou com serviços): a posição dominante é "monolito primeiro", extrair serviços das bordas quando as fronteiras estiverem estáveis. Há defesa de que, em sistemas grandes e domínio bem conhecido (especialmente reescrita de sistema existente), partir já de partes independentes é melhor, porque monolitos existentes raramente se dividem bem. Para quem já tem o monolito, as duas linhas concordam: só decompor com fronteiras justificadas e de forma incremental.

> Nota (posição minoritária 3, reaproveitar × reescrever): a experiência relatada em uma das fontes é que reescrever é a melhor escolha na maioria dos cenários de decomposição; o texto de componentes privilegia reaproveitar e extrair por estrutura. Decida por capacidade, com revisão crítica do viés de apego ao código existente.

> Nota (métricas): limites numéricos como "10–15% do código por componente", "mais de 50% de importadores indica comum" e as faixas de distância da sequência principal vêm de resenha secundária do livro e são heurísticas para triagem, não regras. Calibre-os pela base.

## Checklist

**Ao planejar**

- [ ] O objetivo de negócio/engenharia está escrito com métrica observável e linha de base medida?
- [ ] Alternativas mais baratas (monolito modular, melhoria de entrega) foram descartadas com evidência?
- [ ] Prontidão operacional verificada (ambientes, pipeline por serviço, observabilidade, segurança entre serviços)?
- [ ] Acoplamento medido: componentes, dependências, ciclos, dados compartilhados?
- [ ] Estratégia escolhida e justificada (componentes × bifurcação tática), com registro da decisão ([../decisoes-e-documentacao/](../decisoes-e-documentacao/))?
- [ ] Componentes dimensionados, comuns reunidos, hierarquia achatada, ciclos resolvidos e domínios definidos?
- [ ] Ordem de extração derivada das dependências, do valor de negócio e do risco, com o primeiro candidato de borda?
- [ ] Decisão reaproveitar × reescrever registrada por capacidade?
- [ ] Inventário do banco: tabelas, visões, procedimentos, gatilhos e chaves estrangeiras que cruzam domínios?
- [ ] Dono único definido por tabela e plano para cada dado compartilhado, dado estático e transação que cruza donos?
- [ ] Plano de relatórios e análises sem a base única?
- [ ] Estratégia de convivência definida (roteamento, sincronização de dados, comparação em paralelo, reversão)?
- [ ] Métricas de progresso e critérios de parada definidos?
- [ ] Equipe e processo de entrega capazes de manter o monolito liberável durante a migração?

**Ao revisar**

- [ ] Cada incremento foi concluído de ponta a ponta (novo serviço, consumidores redirecionados, código antigo removido)?
- [ ] O serviço extraído não depende do monolito por chamadas de retorno (ou usa camada de isolamento)?
- [ ] Nenhum serviço lê ou escreve tabela de outro dono?
- [ ] Chaves estrangeiras removidas têm regra de negócio equivalente documentada e testada?
- [ ] Transações que viraram sagas/compensações têm tratamento de falha, reconciliação e monitoramento?
- [ ] Verificações automatizadas de estrutura (ciclos, acessos a dados, dependências entre domínios) rodam na integração contínua?
- [ ] A sincronização temporária de dados tem prazo e plano de desligamento?
- [ ] As métricas do objetivo melhoraram, e não só as estruturais?
- [ ] O serviço tem dono, observabilidade e contrato versionado?
- [ ] Reavaliado se vale seguir para o próximo candidato ou parar?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Programa de substituição de vários anos com paridade total de funções e corte único | Fatiar por capacidade, entregar incrementos pequenos com convivência e desligar por etapa |
| Novo serviço no ar, mas o caminho antigo continua no monolito | Redirecionar todos os consumidores e remover o código antigo; só então declarar concluído |
| Serviços com banco do monolito compartilhado | Atribuir dono por tabela, separar conexões, depois esquemas e servidores |
| Extração só da fachada ou só da lógica de negócio | Mover a capacidade verticalmente com dados e interface |
| Serviços por tabela (cadastros anêmicos) | Reagrupar por capacidade de domínio; macro primeiro |
| Serviço "de sessão" ou "de utilidades" que concentra conceito difuso | Desmontar o conceito em conceitos de domínio e extrair cada um |
| Serviço novo que chama o monolito de volta por vários caminhos | Mudar a ordem, expor API no monolito com camada de isolamento ou extrair a dependência junto |
| Começar pelo núcleo mais dependido | Começar pela borda, deixar o núcleo para o fim |
| Ciclos entre componentes ignorados na extração | Quebrá-los por componente intermediário, inversão de dependência ou fusão |
| Bifurcação tática sem plano de limpeza | Agendar limpeza e reescrita das cópias; medir duplicação |
| Reaproveitar tudo por apego ao código existente | Revisar capacidade a capacidade: reescrever o que é simples, tóxico ou desalinhado |
| Transação distribuída ou escrita dupla permanente para manter tudo igual | Redesenhar com consistência eventual, saga e reconciliação; prazo para dupla escrita |
| Relatórios quebrados após a divisão do banco | Planejar bomba de dados ou feed por eventos mantidos pelo time do serviço |
| Migração sem métrica de objetivo, continuando "porque começou" | Revisar o motivo; parar no estágio que já atende |
| Decompor para copiar arquitetura de outra empresa | Voltar ao objetivo e à medição; considerar monolito modular |
| Muitos serviços pequenos sem plataforma de operação | Consolidar em serviços de grão grosso até a operação amadurecer |

## Exemplo agnóstico

Cenário: monolito de comércio com capacidades Catálogo, Estoque, Finanças e Recomendação. Objetivo declarado: reduzir o prazo de entrega de mudanças em Estoque (alvo: de 3 semanas para 3 dias) e isolar dados financeiros.

**1. Estrutura, medição e ordem (pseudocódigo)**

```
componentes = inventariar_pacotes_raiz()
para c em componentes: c.tamanho_pct = linhas(c) / linhas_total
achatar(componentes, profundidade_max = 2)
comuns = {c | importado_por_mais_de_metade(c) e c.infra}
matriz = dependencias(componentes - comuns)
ciclos = achar_ciclos(matriz)
enquanto ciclos nao vazio:
    quebrar(ciclo)          # componente intermediário, inversão ou fusão
    ciclos = achar_ciclos(dependencias(...))
dominios = agrupar_por_capacidade(componentes, matriz)
para d em dominios:
    d.entrada  = quantos_dominios_dependem_de(d)
    d.saida    = de_quantos_dominios_d_depende(d)
    d.tabelas  = tabelas_escritas_por(d)
    d.valor    = frequencia_de_mudanca(d) x prioridade_de_roteiro(d)
candidatos = {d em dominios | d atende ao objetivo declarado}   # Estoque (prazo), Finanças (isolamento)
ordem = ordenar(candidatos, por = [saida crescente, entrada crescente, valor decrescente])
# Resultado esperado: Estoque, depois Finanças
# Recomendação e Catálogo não têm dor mensurável: ficam no monolito
```

**2. Quebra de junção e chave estrangeira (esquema neutro)**

Antes (um esquema, uma transação):

```
catalogo_item(item_id PK, titulo, preco)
razao_financeiro(lancamento_id PK, item_id FK -> catalogo_item.item_id, valor, mes)

SELECT l.mes, c.titulo, SUM(l.valor)
FROM razao_financeiro l JOIN catalogo_item c ON c.item_id = l.item_id
GROUP BY l.mes, c.titulo
```

Passo A. O código de Finanças deixa de ler `catalogo_item`; passa a chamar `catalogo.obter_titulos(lista_item_id)` (ainda in-process, depois remoto). Duas consultas em vez de uma junção, o que é esperado.

Passo B. Separar conexões: usuário `financas` não enxerga `catalogo_item`; viola e corrige o que falhar (rotinas, visões).

Passo C. Remover a restrição `item_id FK`; manter `item_id` como identificador simples. Registrar a regra de negócio: referência a item removido aparece como "item descontinuado" no relatório e há evento `ItemRemovido` que marca lançamentos.

Passo D. Só então mover o esquema de Finanças para outro servidor, com execução em paralelo e comparação das saídas, depois cutover e remoção das tabelas antigas.

**3. Passo atômico de extração**

```
1. construir servico_estoque com banco proprio (esquema já separado)
2. sincronizar dados monolito -> estoque, enquanto o monolito é o único dono da escrita; reconciliação diária
3. rotear 1% das leituras para o novo caminho; comparar com o antigo; subir gradualmente
4. migrar as escritas e inverter a sincronização, no mesmo passo:
   a. bloquear por instantes a escrita de estoque no monolito
   b. esperar a cópia monolito -> estoque chegar ao fim e conferir; desligá-la
   c. ligar a cópia estoque -> colunas legadas (somente leitura no monolito), com reconciliação diária
   d. liberar a escrita só no servico_estoque
   # em nenhum momento há dois donos da escrita nem cópia nos dois sentidos
5. quando nenhum consumidor lê as tabelas antigas: desligar a cópia, remover código e tabelas de estoque do monolito
6. registrar métricas: prazo de entrega de mudanças em Estoque, linhas removidas, tabelas com dois donos = 0
```

**4. Parada.** Após Estoque e Finanças extraídos e a meta de prazo atingida, Catálogo e Recomendação permanecem no monolito modular. Reavaliar apenas quando surgir nova dor mensurável.

## Referências

**Livros**

- Sam Newman, *Building Microservices* (1ª ed.), amostra de capítulo "Splitting the Monolith" distribuída pela editora — https://www.thoughtworks.com/content/dam/thoughtworks/documents/books/bk_building-microservices-chapter-5_en.pdf — embasa: costuras e contextos delimitados, ordem por dependências, mapeamento de código e banco, chaves estrangeiras, dados estáticos, dado compartilhado mutável, tabela compartilhada, separar esquema antes do serviço, transações e consistência eventual, relatórios (bomba de dados, bomba de eventos), custo de mudança, desenho em quadro.
- Sam Newman, *Monolith to Microservices*, sumário e descrição do autor (capítulos 2 a 5) — https://samnewman.io/books/monolith-to-microservices/ — embasa: planejamento da migração, padrões de divisão do código, decomposição do banco (divisão de tabela, mover chave estrangeira para o código), transações e sagas. Texto dos capítulos não aberto: citado por conhecimento consolidado; as regras de banco e ordem foram confirmadas pela fonte aberta acima, pela do site de microsserviços e pela de orientação de nuvem.
- Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani, *Software Architecture: The Hard Parts*, caps. 4 a 6 — https://www.thoughtworks.com/en-us/insights/books/software-architecture-hard-parts — embasa: descrição dos capítulos de decomposição (padrões baseados em componentes e processo de cinco passos para dados). Texto não aberto (a editora bloqueou o acesso): conteúdo dos capítulos citado por conhecimento consolidado e conferido em resenhas por capítulo (abaixo).
- Resenha por capítulo (fonte secundária, não oficial) de *The Hard Parts*, cap. 4, decomposição arquitetural — https://study-notes-dge.pages.dev/system-design/software-architecture---the-hard-parts/chapters/ch04-architectural-decomposition — embasa: métricas de acoplamento, decomponibilidade, componentes × bifurcação tática, regras de decisão e ordem de extração. Limites numéricos são heurísticas da resenha.
- Resenha por capítulo (fonte secundária, não oficial) de *The Hard Parts*, cap. 5 — https://study-notes-dge.pages.dev/system-design/software-architecture---the-hard-parts/chapters/ch05-component-decomposition-patterns — embasa: sequência de seis padrões (dimensionar, reunir comuns, achatar, dependências, domínios, serviços), ciclos, ordem pela menor dependência, verificações automatizadas.
- Resenha por capítulo (fonte secundária, não oficial) de *The Hard Parts*, cap. 6 — https://study-notes-dge.pages.dev/system-design/software-architecture---the-hard-parts/chapters/ch06-pulling-apart-operational-data — embasa: forças a favor e contra dividir os dados, processo de cinco passos, chaves estrangeiras entre domínios, tabelas compartilhadas, separação lógica antes da física.

**Artigos/papers**

- Ian Cartwright, Rob Horn, James Lewis, "Patterns of Legacy Displacement" — https://martinfowler.com/articles/patterns-legacy-displacement/ — embasa: esteira de substituição inacabada, entender resultados antes, decompor por capacidade, entrega incremental, paridade de funções e corte único como risco, custo de arquitetura transitória.

**Blogs**

- Zhamak Dehghani, "How to break a Monolith into Microservices" — https://martinfowler.com/articles/break-monolith-into-microservices.html — embasa: critérios do primeiro candidato, dependências de volta ao monolito, conceitos pegajosos, reaproveitar × reescrever, divisão vertical com dados, macro antes de micro, passos atômicos, armadilhas.
- Martin Fowler, "MonolithFirst" — https://martinfowler.com/bliki/MonolithFirst.html — embasa: monolito primeiro, extração pelas bordas, serviços de grão grosso antes dos finos, limite de que nem todo sistema se divide, posição contrária.
- Stefan Tilkov, "Don't start with a monolith" — https://www.martinfowler.com/articles/dont-start-monolith.html — embasa: posição minoritária de começar com partes independentes, ressalva de que monolitos existentes raramente se dividem bem.

**Sites/guias de referência**

- Chris Richardson, microservices.io, "Refactoring a monolith to microservices" — https://microservices.io/refactoring/index.html — embasa: duas estratégias (nova funcionalidade como serviço; extrair módulos), extração incremental como único caminho para eliminar o monolito.
- microservices.io, "Extracting the Delivery Service, step 2: split the database" — https://microservices.io/refactoring/extract-service-delivery-service-step-2.html — embasa: separar o banco com migrações, cópia inicial, sincronização bidirecional temporária e suas lacunas.
- AWS Prescriptive Guidance, "Decoupling table relationships during database decomposition" — https://docs.aws.amazon.com/prescriptive-guidance/latest/database-decomposition/joins.html — embasa: desnormalização, referência por chave, modelo de leitura por eventos, começar pelas leituras, escrita dupla transitória, reconciliação.
- Thoughtworks Technology Radar, "Tactical forking" — https://www.thoughtworks.com/en-au/radar/techniques/tactical-forking — embasa: bifurcação tática como alternativa à modularização prévia, parte de um plano maior.
