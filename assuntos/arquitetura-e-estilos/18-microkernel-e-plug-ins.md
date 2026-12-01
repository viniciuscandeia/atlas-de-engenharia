---
assunto: arquitetura-e-estilos
topico: microkernel-e-plug-ins
resumo: Um núcleo mínimo e estável que só orquestra, estendido por plug-ins independentes ligados por pontos de extensão e contratos versionados, com registro, carga, isolamento e política de confiança explícitos.
quando_ler: ao projetar um produto com variações por cliente, região ou regra de negócio que mudam com frequência, ao abrir o sistema para extensões de terceiros, ou ao ver o núcleo acumular condicionais específicas de um caso.
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/03-arquitetura-hexagonal, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/17-estilo-pipeline, arquitetura-e-estilos/19-arquitetura-sem-servidor, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, design-de-codigo, apis-e-contratos, seguranca-por-design, multi-tenancy, entrega-continua]
---
# Estilo microkernel e arquitetura de plug-ins

## Conceitos

**Microkernel (também chamado de arquitetura de plug-ins)** é um estilo de duas partes: um **sistema central** (núcleo) com apenas a funcionalidade mínima necessária para o sistema funcionar, e **plug-ins** autônomos que acrescentam funcionalidade, regras ou comportamento customizado. O núcleo sozinho é um produto incompleto por construção; o produto útil nasce da composição núcleo mais plug-ins. A topologia é, por padrão, um único artefato de implantação (monolítica), embora os plug-ins possam ser carregados ou até executados fora do processo do núcleo.

**Problema que resolve.** Parte do sistema muda devagar e é igual para todos (o fluxo de processamento, o ciclo de vida, a persistência básica); outra parte muda rápido e varia por cliente, região, produto ou autor (regras fiscais por jurisdição, formatos de importação, validações específicas, integrações, painéis). Misturar as duas produz condicionais espalhadas no código estável. O estilo **isola a volatilidade**: o que varia vai para plug-ins; o que é invariante fica no núcleo.

**Vocabulário.**

| Termo | Significado |
|---|---|
| Núcleo (sistema central) | Código estável que define o fluxo geral, o ciclo de vida dos plug-ins e os pontos de extensão. Não contém regra específica de caso. |
| Plug-in | Unidade independente que implementa um contrato do núcleo e é descoberta e carregada por ele. |
| Ponto de extensão | Encaixe nomeado e tipado, declarado pelo hospedeiro, onde extensões se conectam. |
| Extensão | Contribuição concreta de um plug-in para um ponto de extensão. |
| Hospedeiro e extensor | Hospedeiro oferece o ponto de extensão; extensor define a extensão. Um plug-in pode ser os dois papéis. |
| Contrato | Acordo bilateral: o que o hospedeiro promete (quando chama, com quais dados, em que ambiente) e o que o extensor deve entregar (formato, comportamento, tempo, erros). |
| Registro | Estrutura que o núcleo consulta para saber quais plug-ins existem, o que declaram e como alcançá-los. |
| Retorno de chamada (callback) | Objeto ou função fornecida pelo extensor e invocada pelo hospedeiro em momentos definidos. |
| Adaptador | Camada que traduz o contrato de um plug-in estrangeiro para o contrato padrão do núcleo. |

**Modelo mental.** O núcleo é um sistema operacional miniatura: oferece serviços, impõe regras de convivência e chama os plug-ins; os plug-ins nunca chamam uns aos outros livremente. A direção de dependência é sempre **plug-in depende do contrato; núcleo depende só do contrato, nunca de um plug-in concreto**. Isso é a mesma inversão de dependência da [arquitetura hexagonal](./03-arquitetura-hexagonal.md), aplicada a todo o produto: o contrato do ponto de extensão é a porta, o plug-in é o adaptador.

**Duas variações de ligação.**

- **Em tempo de compilação ou de empacotamento:** plug-ins entram no artefato na construção. Mudar um plug-in exige reconstruir e reimplantar o sistema. Simples, rápido e verificável pelo compilador.
- **Em tempo de execução:** plug-ins são descobertos e carregados na inicialização ou depois, sem reimplantar o núcleo. Mais flexível e mais arriscado: erros de ligação aparecem tarde, e a carga dinâmica exige ciclo de vida, isolamento e política de versão.

**Duas variações de localização.**

- **Em processo:** plug-in executa no mesmo processo do núcleo. Chamada barata, simples; falha, vazamento ou laço infinito do plug-in derruba ou degrada o núcleo.
- **Fora de processo (ou remoto):** plug-in executa em processo separado, acessado por chamada remota ou mensageria. Isolamento forte de falha e de recursos; custo de latência, serialização, implantação e todas as falhas de [sistemas distribuídos](../sistemas-distribuidos-e-consistencia/). Mesmo com plug-ins remotos, toda requisição ainda passa pelo núcleo, então o sistema continua sendo um único quantum arquitetural no sentido de implantação e escala conjuntas; se cada plug-in passa a ser implantado e escalado de forma independente, o estilo está virando [serviços](./08-arquitetura-baseada-em-servicos-e-soa.md).

**Quando o estilo se encaixa.** Produto instalado ou configurado por muitos clientes; regras que variam por jurisdição, canal ou parceiro e que não devem ser tocadas no fluxo central; ecossistema de extensões de terceiros; ferramentas de desenvolvimento, navegadores, editores, plataformas de integração, motores de regras. Exemplo típico de negócio: processamento de sinistros em que o núcleo trata o fluxo padrão (abertura, análise, pagamento) e cada jurisdição contribui um plug-in com suas regras, adicionável ou removível sem mexer no resto.

**O que este tópico não explica.** Padrão Strategy e injeção de dependência como técnicas de código ficam em [design de código](../design-de-codigo/); isolamento e customização por inquilino em [multi-tenancy](../multi-tenancy/); ativação gradual por flag em [entrega contínua](../entrega-continua/); sandbox e defesa em profundidade em [segurança por design](../seguranca-por-design/); versionamento e depreciação de APIs públicas e desenho de SDK em [APIs e contratos](../apis-e-contratos/). Aqui aparece só o que é específico do estilo: o contrato de extensão e o ciclo de vida do plug-in.

**Características de qualidade.** Fortes: extensibilidade, customização por caso, isolamento da volatilidade, evolutividade do fluxo central, implantação simples quando ligado no empacotamento. Fracas: escalabilidade e elasticidade independentes (o núcleo é o gargalo comum), tolerância a falhas (depende do isolamento escolhido), desempenho quando há muitas chamadas de plug-in por operação, e simplicidade quando há muitos plug-ins com dependências entre si. O estilo raramente é a única estrutura do sistema: costuma ser aplicado a **uma parte** (o motor de regras de um módulo, o subsistema de importação) dentro de um [monolito modular](./07-monolito-modular.md) ou de um serviço. Veja [seleção e combinação de estilos](./21-selecao-combinacao-e-evolucao-de-estilos.md) e [fundamentos](./01-fundamentos-de-estilos-arquiteturais.md).

### O que pertence ao núcleo e o que deve ser plug-in

Critério prático em três perguntas, nesta ordem:

1. **O sistema funciona sem isso?** Se a ausência impede o fluxo básico de operar (carregar plug-ins, rotear requisições, persistir estado essencial, autenticar), é núcleo.
2. **Isso é igual para todos os casos?** Se toda variação (cliente, região, produto) usa o mesmo comportamento e ele muda raramente, é núcleo. Se existe mais de uma implementação plausível hoje, ou há expectativa concreta de nova variante, é plug-in.
3. **Quem muda e com que cadência?** Código que muda por motivos e ritmos diferentes do fluxo central, ou por equipes diferentes, é plug-in.

O núcleo deve conter: o **modelo de domínio compartilhado mínimo** exposto aos plug-ins, o **fluxo de orquestração**, o **registro e o ciclo de vida** dos plug-ins, os **pontos de extensão e seus contratos**, os **serviços transversais oferecidos** aos plug-ins (log, configuração, armazenamento, identidade do chamador) e a **política de isolamento**. Não deve conter: regra específica de cliente ou de região, ramos "se o cliente é X", formatos próprios de um parceiro, nem nomes de plug-ins concretos.

### Pontos de extensão estáveis sem prever todos os usos

Um ponto de extensão é uma promessa de longo prazo. Duas forças opostas: **cedo demais** (adivinhar usos que não existem) gera contratos largos, errados e caros de manter; **tarde demais** deixa o núcleo cheio de condicionais. Heurística dominante: **extrair o ponto de extensão a partir de variações reais**, depois de ao menos duas implementações concretas (ou uma implementação mais um caso de uso confirmado), mantendo o contrato **pequeno, centrado em um papel e orientado a dados**. Prever "pontos de extensão para o futuro" sem uso concreto é a forma mais comum de superengenharia do estilo.

Técnicas para estabilidade:

- **Contrato estreito:** poucas operações, entradas e saídas como estruturas de dados simples (sem expor tipos internos do núcleo).
- **Granularidade por papel:** um ponto por responsabilidade ("validar", "transformar", "calcular", "notificar"), não um ponto "faz tudo".
- **Contexto como objeto de dados extensível:** o hospedeiro passa um contexto versionado; campos novos entram sem quebrar quem não os usa.
- **Pontos de extensão do próprio hospedeiro como código de produção:** o núcleo usa os mesmos pontos para seus plug-ins embutidos; um ponto que o núcleo não consome é um ponto não testado.
- **Superfície pública mínima:** tudo que não está declarado como público é detalhe interno e pode mudar sem aviso.

## Regras

1. **DEVE** manter o núcleo mínimo: só fluxo geral, registro, ciclo de vida, pontos de extensão e serviços transversais. Porque: um núcleo que cresce com regras de caso perde a razão de existir do estilo e vira um monolito acoplado.
2. **DEVE** fazer o núcleo depender somente de contratos, nunca de um plug-in concreto, e fazer plug-ins dependerem do contrato e dos serviços públicos do núcleo. Porque: é a inversão de dependência que permite adicionar, remover e trocar plug-ins sem editar o núcleo.
3. **DEVE** declarar cada ponto de extensão com identificador único e qualificado, esquema de entrada e saída, cardinalidade (quantas extensões aceita), momento da chamada, garantias de ordem, tempo máximo e tratamento de erro. Porque: sem contrato explícito o extensor adivinha o comportamento e a evolução quebra tudo.
4. **DEVE** definir o que é API pública de extensão e o que é interno, de modo verificável (somente o declarado como exportado fica acessível ao plug-in). Porque: o que é visível acaba sendo usado, e o que é usado passa a ser promessa de compatibilidade.
5. **DEVE** versionar o contrato de extensão e exigir que cada plug-in declare a faixa de versões do contrato que suporta; o núcleo verifica a compatibilidade **no registro**, antes de carregar. Porque: incompatibilidade descoberta em execução, no meio de uma operação, é a falha mais cara e mais difícil de diagnosticar.
6. **DEVE** tratar mudanças compatíveis (acrescentar campo opcional, novo ponto de extensão, nova operação opcional) como evolução menor e mudanças incompatíveis (remover, renomear, mudar semântica, apertar pré-condição) como versão maior com período de convivência. Porque: o ecossistema só confia no núcleo enquanto plug-ins existentes continuam funcionando.
7. **DEVE** isolar falhas de plug-in: exceção, tempo excedido ou resposta inválida de um plug-in não pode derrubar o núcleo nem os demais plug-ins; o núcleo captura, registra com a identidade do plug-in e aplica uma política (ignorar, tentar de novo, desativar, falhar a operação). Porque: o plug-in é código menos confiável que o núcleo, mesmo quando escrito pela própria equipe.
8. **DEVE** impor limites de recurso e de tempo por chamada de plug-in (tempo, memória, e quando possível CPU e acessos), com valores padrão conservadores. Porque: um plug-in lento ou em laço degrada todas as operações que passam pelo núcleo.
9. **DEVE** aplicar menor privilégio aos plug-ins: cada um declara as capacidades de que precisa (ler dados X, chamar a rede, escrever em Y) e o núcleo concede só isso, a partir de uma lista fechada. Porque: sem permissão declarada, qualquer plug-in alcança tudo que o processo alcança.
10. **DEVE** tratar plug-ins de terceiros como não confiáveis: executá-los fora do processo ou em ambiente restrito, validar entradas e saídas no limite, exigir assinatura ou origem verificável e permitir revogação e desativação remota. Porque: carregar código de terceiros no processo do núcleo equivale a conceder-lhe todos os privilégios do núcleo (detalhes de defesa em [segurança por design](../seguranca-por-design/)).
11. **DEVE** manter o registro como fonte única da verdade sobre plug-ins instalados: identificador, versão, contratos implementados, dependências declaradas, estado do ciclo de vida e capacidades concedidas. Porque: descoberta ad hoc (varrer diretórios, nomes por convenção) produz carga inconsistente e impossibilita auditoria.
12. **DEVE** dar um ciclo de vida explícito ao plug-in (descoberto, resolvido, iniciado, ativo, parando, parado, removido) com hooks de inicialização e encerramento limitados no tempo. Porque: carga e descarga sem estados definidos deixam recursos presos e ordens de inicialização imprevisíveis.
13. **DEVE** documentar e testar o contrato com um **conjunto de testes de conformidade** que qualquer plug-in executa contra o ponto de extensão. Porque: o contrato só existe de fato se for verificável; documentação sozinha diverge do comportamento.
14. **DEVERIA** manter plug-ins independentes entre si: sem chamadas diretas de um plug-in a outro. Comunicação indireta passa pelo núcleo (serviço do núcleo, evento publicado pelo núcleo, contexto compartilhado). Porque: dependência entre plug-ins reintroduz o acoplamento que o estilo existe para evitar e torna a ordem de carga um problema.
15. **DEVERIA** declarar dependências entre plug-ins (quando inevitáveis) de forma explícita, com faixa de versões, resolvidas na **instalação ou no registro** e não em execução, e rejeitar ciclos. Porque: dependência implícita descoberta ao falhar é a origem de ordem de carga frágil e de falhas que dependem de quem foi carregado primeiro.
16. **DEVERIA** carregar plug-ins de forma preguiçosa: ler apenas os metadados na inicialização, montar o registro, e instanciar o código do plug-in no primeiro uso. Porque: reduz custo de partida e memória quando há muitos plug-ins, ao preço de descobrir erros de configuração tarde (mitigue validando a declaração no registro).
17. **DEVERIA** preferir **declaração estática** (manifesto) a descoberta por código para dizer o que um plug-in contribui. Porque: o núcleo consegue validar, ordenar, documentar e desativar sem executar código do plug-in.
18. **DEVERIA** definir o contrato com dados simples, serializáveis, e evitar passar objetos internos do núcleo. Porque: contratos orientados a dados funcionam igualmente em processo e fora de processo, o que deixa o isolamento uma decisão de implantação e não de redesenho.
19. **DEVERIA** envolver plug-ins com contrato estrangeiro em um adaptador que traduz para o contrato padrão. Porque: o núcleo continua conhecendo um único contrato por ponto de extensão.
20. **DEVERIA** oferecer ao plug-in uma API de serviços do núcleo estável e pequena (log, configuração, armazenamento próprio, relógio, identidade), e **não** acesso direto a bibliotecas e estruturas internas. Porque: acesso a internos congela o núcleo.
21. **DEVERIA** dar a cada plug-in seu próprio armazenamento (ou espaço isolado) em vez de acesso livre ao armazenamento do núcleo. Porque: evita que um plug-in corrompa estado compartilhado e viabiliza remover o plug-in sem resíduos.
22. **DEVERIA** observar cada plug-in: métricas por plug-in (tempo, taxa de erro, timeouts), logs com identidade do plug-in e versão, e um painel de saúde. Porque: sem atribuição por plug-in, a degradação aparece como lentidão do sistema inteiro (veja [observabilidade e operação](../observabilidade-e-operacao/)).
23. **DEVERIA** impor por verificação automática as fronteiras (plug-in não importa internos do núcleo, núcleo não importa plug-in). Porque: fronteiras sustentadas por convenção erodem.
24. **EVITAR** condicionais por cliente, região ou produto dentro do núcleo quando já existe um ponto de extensão para a variação. Porque: cada ramo "se X" no núcleo é uma extensão que não foi extraída.
25. **EVITAR** pontos de extensão sem consumidor real e contratos "genéricos" (mapas arbitrários de parâmetros, retorno livre). Porque: generalidade especulativa resulta em contrato impossível de validar e de evoluir.
26. **EVITAR** plug-ins que mantêm estado global ou singletons compartilhados com o núcleo. Porque: quebram o isolamento e inviabilizam descarregar ou substituir o plug-in em execução.
27. **EVITAR** transformar o estilo em serviços por acidente: ao tornar cada plug-in um processo remoto com implantação própria, sem ter decidido isso, o sistema ganha todos os custos distribuídos. Porque: a decisão entre em processo e fora de processo é explícita e se baseia em isolamento necessário, não em hábito.
28. **EVITAR** hierarquias profundas de plug-ins que estendem plug-ins que estendem plug-ins. Porque: o grafo de dependência vira uma árvore frágil, e uma mudança num plug-in base se propaga em cascata.
29. **EVITAR** recarregar ou atualizar plug-ins "a quente" sem necessidade comprovada. Porque: exige liberação de classes, conexões e estado, e raramente compensa quando um reinício controlado é aceitável.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há duas ou mais variantes reais da mesma responsabilidade, ou variação por cliente/região/produto esperada de forma concreta | Extraia um ponto de extensão e implemente cada variante como plug-in | Mantenha no núcleo como código simples, e extraia só quando a segunda variante aparecer |
| Existe apenas uma implementação e nenhuma outra prevista | Não crie plug-in; use uma interface interna se precisar de teste | Se aparecer a segunda, refatore para ponto de extensão |
| Todas as variantes mudam juntas com o fluxo central e são mantidas pela mesma equipe | Módulos internos do [monolito modular](./07-monolito-modular.md) | Se variam por ritmo ou dono, plug-ins |
| Plug-ins escritos pela própria equipe, mesmo ritmo de implantação do núcleo | Ligação em empacotamento, em processo | Ligação em execução só se houver necessidade de implantar sem reconstruir o núcleo |
| Variação precisa ser ativada ou trocada sem reimplantar o núcleo (por cliente em produto instalado, por exemplo) | Carga em execução a partir de pacotes verificados, com registro e verificação de versão | Ligação em empacotamento, escolhendo o conjunto por configuração |
| Plug-in é código confiável, com bom histórico de testes, e a latência importa | Em processo, com captura de exceção, limite de tempo e métricas por plug-in | Fora de processo se uma falha ou um laço infinito do plug-in for inaceitável |
| Plug-in é de terceiro, de origem externa ou aceita código arbitrário | Fora de processo (ou ambiente restrito), com permissões declaradas, assinatura e revogação | Nunca em processo com privilégios totais |
| Plug-ins precisam ser implantados, escalados ou versionados de forma independente do núcleo | Reavalie: pode ser [arquitetura baseada em serviços](./08-arquitetura-baseada-em-servicos-e-soa.md) ou [microsserviços](./09-microsservicos.md) | Se o fluxo central tem de continuar único, mantenha plug-ins remotos com adaptador e contrato de dados simples |
| Um plug-in precisa de dados ou ação de outro | Passe pelo núcleo (serviço, contexto ou evento) | Se a dependência for inevitável, declare-a no manifesto, resolva no registro e proíba ciclos |
| Contrato precisa mudar de forma incompatível | Publique nova versão maior do ponto de extensão, suporte as duas por um período e migre plug-ins | Se só acrescenta, evolua como menor com campos opcionais |
| Plug-in de terceiro traz contrato próprio | Adaptador que traduz para o contrato padrão | Se vários terceiros usam o mesmo contrato alheio, trate-o como outro ponto de extensão |
| Variação por cliente pode ser expressa apenas por dados (limiares, textos, mapeamentos) | Configuração, sem plug-in | Plug-in só quando há **comportamento** que varia, não só valores |
| A necessidade é ligar ou desligar uma funcionalidade por grupo de usuários, de forma temporária | Use [sinalizadores de funcionalidade](../entrega-continua/) | Plug-in quando a variação é permanente e estrutural |
| A necessidade é isolar dados e recursos de cada inquilino | Veja [multi-tenancy](../multi-tenancy/) | Use plug-ins para a **lógica** que varia por inquilino, não para isolar dados |
| O fluxo é uma sequência de transformações encadeadas | Considere o [estilo pipeline](./17-estilo-pipeline.md), em que filtros são trocáveis | Se o fluxo é um núcleo com pontos de variação pontuais, microkernel |
| A carga de trabalho é de baixa frequência, orientada a eventos e com cobrança por uso | Compare com [estilo sem servidor](./19-arquitetura-sem-servidor.md) | Microkernel serve melhor a produtos com extensão contínua e estado local |
| O núcleo acumula ramos específicos de caso | Extraia cada ramo para plug-in e mova o ponto de extensão para onde a decisão ocorre | Se o ramo é genuinamente invariante e comum, mantenha-o |

> Nota (posição minoritária): parte da literatura descreve o estilo como invariavelmente monolítico e com plug-ins em processo; outra parte (e a prática de ferramentas de edição, navegadores e plataformas com extensões de terceiros) executa as extensões em processo separado e acessa o núcleo por protocolo. A posição adotada aqui é que **o estilo é definido pela relação núcleo mínimo e plug-ins por contrato**, e que a localização (em processo ou fora) é uma decisão de isolamento, tomada por plug-in conforme a confiança nele.

> Nota (posição minoritária): alguns autores recomendam dar pontos de extensão generosos desde o início, "porque depois não dá para mudar". A posição dominante, adotada aqui, é o oposto: pontos de extensão publicados são promessas de compatibilidade e devem nascer de variações reais; antes disso, use interfaces internas, que podem ser alteradas livremente.

### Registro, descoberta e carga: custo de cada forma

| Forma | Como funciona | Vantagem | Custo e risco |
|---|---|---|---|
| Lista fixa no código de montagem | O ponto de composição instancia os plug-ins conhecidos | Simples, verificável em compilação | Reconstruir para mudar; núcleo "conhece" os plug-ins no ponto de montagem |
| Configuração central | Um arquivo ou tabela de configuração lista plug-ins e ordem | Troca sem reconstruir; ponto único de auditoria | Erros de nome ou versão só aparecem ao carregar |
| Descoberta por convenção de diretório ou pacote | O núcleo varre um local e lê manifestos | Instalação por cópia; boa para produto instalado | Ordem não determinística, pacotes quebrados ou maliciosos, difícil auditar |
| Manifesto declarativo com registro em memória | Metadados lidos na partida, registro montado sem executar código | Valida dependências, versões e permissões antes da carga; permite carga preguiçosa | Exige formato de manifesto e esquema estável |
| Registro dinâmico por código | O plug-in se registra ao ser carregado | Flexível, serviços podem aparecer e sumir | Estado do registro depende de quem carregou; difícil raciocinar sobre conjunto final |
| Registro remoto (catálogo de serviços) | Plug-ins fora de processo anunciam-se a um catálogo | Plug-ins independentes, escaláveis | Custo distribuído: disponibilidade, latência, expiração de registros |

Para um registro em processo, um mapa interno (identificador do ponto de extensão para lista de extensões) é suficiente; uma ferramenta de descoberta dedicada só se justifica quando há requisito real de escala ou de dinamismo.

### Isolamento: gradação de custo e proteção

| Nível | Contém | Não contém | Custo |
|---|---|---|---|
| Captura de exceção + limite de tempo no limite da chamada | Falha lógica, laço limitado por tempo | Corrupção de memória, consumo desmedido, acesso indevido | Baixo |
| Espaço de nomes e visibilidade controlados (só o API exportado é visível) | Dependência acidental em internos | Código malicioso | Baixo a médio |
| Execução em ambiente restrito dentro do processo (capacidades explícitas, limites) | Acesso indevido a recursos concedidos por capacidade; parte do consumo | Falhas do ambiente de execução | Médio |
| Processo separado, comunicação por protocolo | Falha, vazamento e laço do plug-in; privilégios menores por processo | Efeitos pelo canal (respostas maliciosas, DoS lógico) | Médio a alto (latência, serialização, ciclo de vida do processo) |
| Contêiner ou máquina virtual por plug-in | Falhas e privilégios em nível de sistema | Efeitos pelo canal | Alto |
| Serviço remoto de terceiro | Tudo no host | Dados enviados, disponibilidade, confiança | Alto, mais risco de dados |

Escolha o nível pela confiança no plug-in e pelo dano possível, não de forma uniforme: plug-ins próprios e testados podem ficar em processo; plug-ins de terceiros exigem pelo menos processo separado ou ambiente restrito. Mesmo isolado, valide tudo que **volta** do plug-in: o canal é uma superfície de ataque.

### Versionamento e compatibilidade do contrato de extensão

- **Duas versões independentes:** versão do **plug-in** e versão do **contrato** (ponto de extensão). O plug-in declara a faixa de contrato suportada; o núcleo declara as versões de contrato que oferece.
- **Regras de segmento:** maior quando há incompatibilidade; menor quando se acrescenta de forma compatível; correção quando não muda contrato. (O mesmo vale para o núcleo como fornecedor de serviços.)
- **Compatível para trás por padrão:** adicione campos opcionais e novas operações opcionais; nunca renomeie, nunca remova, nunca mude semântica na mesma versão maior.
- **Período de convivência:** ao publicar uma versão maior, mantenha a anterior funcionando por um prazo anunciado, com um adaptador do núcleo que traduz a antiga para a nova ou vice-versa.
- **Verificação no registro:** núcleo recusa (e registra o motivo) plug-ins cuja faixa não inclua o contrato oferecido, em vez de falhar dentro da operação.
- **Superfície minimal e interna protegida:** quanto menor a API pública, menos há para manter compatível. Em API grande, a maioria dos consumidores usa pequena parte dela: simplifique cedo.
- **Resolver restrições na instalação:** conflitos de versão entre plug-ins e núcleo devem ser resolvidos ao instalar ou registrar, não ao executar. Copiar pacote e reiniciar, deixando conflitos para a melhor tentativa, é frágil.
- Princípios gerais de evolução e depreciação de APIs públicas: [APIs e contratos](../apis-e-contratos/).

### Dependências e ordem entre plug-ins

- **Por padrão, nenhuma:** plug-ins independentes entre si; qualquer ordem de carga serve.
- **Quando inevitável, declarada:** manifesto lista pré-requisitos com faixa de versão; o registro resolve, ordena topologicamente e **rejeita ciclos**.
- **Ordem de execução de extensões do mesmo ponto:** defina explicitamente (prioridade numérica declarada, ou "ordem não garantida" documentada). Não dependa de ordem de carga.
- **Resultado dependente de ordem** é um sinal de que dois plug-ins deveriam ser um só, ou de que o contrato deveria ter fases ("antes", "durante", "depois") em vez de ordem implícita.
- **Dependência de plug-in sobre serviço do núcleo** é permitida e preferível a dependência de plug-in sobre plug-in; o serviço passa a fazer parte do contrato.
- **Falha de pré-requisito:** o dependente passa a "não resolvido" e não é ativado; o núcleo não deve cair.

### Uso do estilo para variações por cliente, região ou produto

O estilo é adequado quando **comportamento** (não apenas valores) varia e muda em ritmo diferente do fluxo central.

- Um plug-in por **variante** (jurisdição, cliente, canal, parceiro), selecionado no registro por uma chave: o núcleo pergunta "quem trata o contexto K?" e delega.
- **Plug-in padrão:** o núcleo traz uma implementação padrão (plug-in embutido) usada quando não há variante específica. Assim, a ausência de plug-in nunca é caso especial.
- **Seleção por dados:** a escolha da variante vem de configuração ou do contexto, não de condicional no núcleo.
- **Teste por variante:** cada plug-in roda a suíte de conformidade do ponto de extensão e seus testes próprios; o núcleo é testado com plug-ins de teste (duplos) e com o padrão.
- **Propriedade:** se uma equipe de cliente é dona de seu plug-in, o repositório, a cadência e o contrato de entrega precisam ser claros; a conformidade ao contrato é critério de aceite.
- **Fronteira com multi-tenancy:** o plug-in expressa a **lógica** que varia por inquilino; isolamento de dados, cotas e implantação por inquilino pertencem a [multi-tenancy](../multi-tenancy/).
- **Fronteira com sinalizadores:** sinalizador liga ou desliga uma capacidade de forma temporária e gradual; plug-in representa variação permanente de estrutura. Veja [entrega contínua](../entrega-continua/).

### Extensões escritas por terceiros: confiança e custo social

- **Contrato como produto:** o contrato de extensão é uma API pública. Precisa de documentação, exemplos, kit de testes de conformidade e política de compatibilidade e depreciação (veja [APIs e contratos](../apis-e-contratos/)).
- **Confiança em camadas:** plug-ins do **fabricante** (confiança alta), **homologados** (assinados e revisados), **de terceiros não revisados** (restritos, fora de processo, permissões mínimas).
- **Permissões declaradas e consentidas:** o plug-in declara capacidades; o operador (ou usuário) concede ou nega. Capacidade nova numa atualização exige novo consentimento.
- **Revogação:** o núcleo precisa de mecanismo para desativar remotamente um plug-in comprometido ou defeituoso.
- **Cadeia de suprimentos:** o plug-in traz suas próprias dependências; verifique origem, assinatura e versão. Código de terceiros é superfície de ataque (ver [segurança por design](../seguranca-por-design/)).
- **Compatibilidade como compromisso social:** quebrar o contrato quebra a confiança do ecossistema; quanto mais plug-ins de terceiros, mais caro o custo de cada mudança incompatível.
- **Documentação defasada** do contrato afasta autores; trate-a como parte do contrato.

### Sinais de que o núcleo está absorvendo lógica que deveria ser extensão

- Aparecem condicionais por cliente, região ou produto (`se cliente == X`) no código do núcleo.
- Cada pedido de uma variação nova significa editar e reimplantar o núcleo.
- O contrato de um ponto de extensão ganhou parâmetros "só para o cliente Y".
- O núcleo importa ou nomeia um plug-in concreto, ou tem listas de identificadores de plug-ins.
- O núcleo cresce em linhas, dependências e responsabilidades mais rápido que o número de plug-ins.
- Plug-ins pedem acesso a internos do núcleo porque o API público não basta.
- Há plug-ins "temporários" que viram permanentes dentro do núcleo para "ganhar velocidade".
- Testes do núcleo exigem preparar cenário de clientes específicos.

Resposta: extrair cada regra específica para plug-in, mover o ponto de extensão para o local correto da decisão, aumentar o contrato **apenas** com o que for necessário, e acrescentar **verificação automática** que impeça o núcleo de conhecer plug-ins.

## Checklist

**Ao planejar**

- [ ] Há variação real de comportamento (mais de uma variante, ou variante concreta esperada) que justifique o estilo? Caso contrário, a estrutura mais simples serve.
- [ ] O núcleo está definido por três critérios (necessário para operar, invariante, ritmo de mudança estável) e a lista do que fica fora do núcleo está escrita?
- [ ] Cada ponto de extensão tem papel único, contrato de dados, cardinalidade, momento de chamada, tempo máximo, tratamento de erro e ordem documentados?
- [ ] O contrato é pequeno e nasceu de variantes reais, e não de uso hipotético?
- [ ] O núcleo consome seus próprios pontos de extensão com plug-ins embutidos (incluindo o plug-in padrão)?
- [ ] Decidido: ligação em empacotamento ou execução, em processo ou fora, por plug-in e com justificativa de confiança?
- [ ] Definido o registro (formato do manifesto, campos, ciclo de vida, verificação de versão e de permissões)?
- [ ] Definida a política de falha por ponto de extensão (ignorar, repetir, desativar, falhar a operação)?
- [ ] Definidos limites de tempo e recursos por chamada, e permissões por plug-in a partir de lista fechada?
- [ ] Versionamento do contrato e do plug-in definido, com política de compatibilidade e período de convivência?
- [ ] Dependências entre plug-ins proibidas por padrão; exceções declaradas, sem ciclos, resolvidas no registro?
- [ ] Planejado kit de conformidade e documentação do contrato para os autores de plug-ins?
- [ ] Para terceiros: modelo de confiança, assinatura, consentimento de permissões e revogação definidos?
- [ ] Observabilidade por plug-in (métricas, logs com identidade e versão) prevista?

**Ao revisar**

- [ ] O núcleo contém alguma regra específica de cliente, região, produto ou nome de plug-in concreto?
- [ ] Algum plug-in acessa internos do núcleo ou de outro plug-in? A verificação automática de fronteira existe e passa?
- [ ] Todos os pontos de extensão têm consumidor real e testes de conformidade?
- [ ] Mudança de contrato recente: foi compatível (apenas acréscimos opcionais)? Se não, houve versão maior e convivência?
- [ ] O registro rejeita plug-in com faixa de contrato incompatível, ciclo de dependência ou permissão não concedida, **antes** de carregar?
- [ ] Falha, lentidão e saída inválida de plug-in são contidas e atribuídas ao plug-in (log, métrica)?
- [ ] Plug-in de terceiro está fora de processo ou restrito, com permissões mínimas e revogável?
- [ ] A ordem de execução de extensões do mesmo ponto está definida e não depende da ordem de carga?
- [ ] O custo de carga (preguiçosa ou ansiosa) e o tempo de partida com o número esperado de plug-ins foram medidos?
- [ ] Tamanho e dependências do núcleo estão estáveis ou crescendo mais que o número de plug-ins?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Núcleo com `se cliente == X` ou `switch` por região | Extrair cada ramo para plug-in; núcleo seleciona por chave e delega; manter plug-in padrão |
| Núcleo importa tipos ou nomes de plug-ins concretos | Inverter a dependência: núcleo conhece só o contrato; montagem fora do núcleo; verificação automática de importações |
| "Núcleo gordo": a cada versão o núcleo ganha regra de negócio de um caso | Revisão de arquitetura: tudo que não é fluxo, registro, ciclo de vida, pontos de extensão ou serviço transversal sai do núcleo |
| Pontos de extensão para o futuro, sem consumidor | Remover ou rebaixar para interface interna; recriar quando houver segunda variante |
| Contrato "universal" (mapa de parâmetros livres, retorno livre) | Dividir por papel e tipar entrada e saída; esquema validado no limite |
| Plug-in importa classes internas do núcleo | Expor serviço público mínimo que cubra a necessidade; bloquear acesso a internos |
| Plug-ins chamam-se entre si diretamente | Passar pelo núcleo (serviço, evento, contexto) ou fundir os plug-ins; se a dependência é legítima, declarar e resolver no registro |
| Resultado depende da ordem em que plug-ins foram carregados | Prioridade explícita ou fases no contrato; teste que embaralha a ordem de carga |
| Exceção de plug-in derruba o núcleo ou a operação inteira | Capturar no limite, registrar com identidade e aplicar política de falha por ponto de extensão |
| Plug-in lento degrada todo o sistema sem identificação | Tempo máximo por chamada, métricas por plug-in, desativação automática por orçamento de erro |
| Plug-in de terceiro em processo com todos os privilégios | Fora de processo ou ambiente restrito; capacidades declaradas e consentidas; assinatura; revogação |
| Incompatibilidade de versão só aparece em execução | Faixa de contrato no manifesto; verificação no registro; recusa com motivo |
| Mudança incompatível de contrato sem aviso | Versão maior com convivência, adaptador e prazo de depreciação anunciado |
| Descoberta por varredura de diretório sem validação, ordem aleatória | Manifesto declarativo, registro único, ordenação determinística, verificação antes da carga |
| Plug-in guarda estado global compartilhado com o núcleo | Armazenamento por plug-in; estado acessado por serviço; proibir singletons compartilhados |
| Plug-ins remotos por hábito, sem decisão de isolamento | Decidir por plug-in conforme confiança; para o resto, em processo; se todos precisam ser independentes, reavaliar o estilo |
| Hierarquia de plug-ins que estendem plug-ins em vários níveis | Achatar: poucos níveis, dependências declaradas, contratos próprios |
| Variação que é só valor tratada como plug-in | Configuração; plug-in só quando comportamento varia |
| Plug-in "temporário" copiado para o núcleo para ganhar velocidade | Corrigir o custo no ponto de extensão (carga preguiçosa, lote, cache); não internalizar |
| Teste de núcleo exige montar cenário de cliente real | Testar o núcleo com plug-ins de teste e o plug-in padrão; testes de cliente ficam no plug-in |

## Exemplo agnóstico

Cenário: sistema de processamento de sinistros. O núcleo conduz o fluxo (abrir, analisar, decidir, pagar); regras de elegibilidade e cálculo variam por jurisdição.

Contrato do ponto de extensão (esquema neutro, versão maior 1):

```text
PONTO DE EXTENSÃO  "sinistro.avaliacao"   contrato 1.x
  entrada  : AvaliacaoEntrada { versaoContexto, sinistroId, jurisdicao,
                                valorDeclarado, itens[], atributos{} }   // somente dados
  saida    : AvaliacaoSaida   { elegivel: bool, valorAprovado: decimal,
                                motivos[], avisos[] }
  cardinalidade : exatamente 1 extensão selecionada por jurisdição
  chamada  : uma vez por sinistro, na fase "analisar"
  tempo máx: 500 ms por chamada; erro de plug-in => política "falhar operação"
  compatibilidade: campos novos em entrada/saída são sempre opcionais em 1.x
```

Manifesto de um plug-in (declarativo, lido na partida sem executar código):

```text
plugin
  id          : "avaliacao.jurisdicao.XX"
  versao      : 2.3.0
  contribui   : [ { ponto: "sinistro.avaliacao", contrato: ">=1.0 <2.0",
                    chave: { jurisdicao: "XX" }, prioridade: 100 } ]
  requer      : []                         // nenhuma dependência de outro plug-in
  capacidades : [ "ler:tabela-de-taxas-XX" ]   // lista fechada
  ativacao    : "sob-demanda"
```

Registro e seleção (pseudocódigo):

```text
registro.mapa: Map<pontoDeExtensao, List<Extensao>>

na partida():
  para cada manifesto em fonteDeManifestos():
    se !esquemaValido(manifesto)                        : rejeitar(manifesto, "manifesto inválido")
    se !faixaContem(manifesto.contrato, nucleo.contrato): rejeitar(manifesto, "contrato incompatível")
    se !permitido(manifesto.capacidades, listaFechada)  : rejeitar(manifesto, "capacidade não concedida")
    registro.adicionar(manifesto)                       // não carrega o código ainda
  validarSemCiclos(registro.dependencias)

selecionar(ponto, contexto):
  candidatas = registro.mapa[ponto].filtrar(chave casa com contexto)
  se candidatas vazio : devolver pluginPadrao(ponto)    // padrão embutido, sem caso especial
  devolver maisPrioritaria(candidatas)

avaliar(sinistro):
  plugin = selecionar("sinistro.avaliacao", sinistro.contexto)
  instancia = carregarSeNecessario(plugin)              // carga preguiçosa, em processo ou fora
  tente
    saida = comLimiteDeTempo(500ms, () => instancia.avaliar(paraEntrada(sinistro)))
    validar(saida, esquemaDeSaida)                      // nunca confiar na saída
    devolver saida
  capture erro
    metricas.registrar(plugin.id, plugin.versao, erro)
    aplicarPolitica(plugin, erro)                       // falhar operação, repetir ou desativar
```

Por que está correto: o núcleo não nomeia nenhuma jurisdição; incluir uma nova é instalar um plug-in com manifesto próprio e passar na suíte de conformidade; um plug-in com falha não derruba o fluxo e é identificado por id e versão; a incompatibilidade de contrato é rejeitada na partida, não no meio de um sinistro; o plug-in padrão elimina o "caso sem plug-in".

## Referências

**Livros**

- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, capítulo "Microkernel Architecture Style" (não aberto: citado por conhecimento consolidado; o conteúdo das regras sobre núcleo mínimo, registro, contratos, adaptadores para contratos de terceiros, plug-ins em compilação ou em execução, acesso remoto como arquitetura distribuída e único quantum foi confirmado pela página abaixo) — embasa: definição do estilo, núcleo e plug-ins, registro, contratos, ligação em compilação e em execução, plug-ins fora de processo e sua consequência distribuída.
- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, resumo do capítulo — https://romerogabriel.github.io/mastering-software-architecture/arch_styles/microkernel_arch — embasa: núcleo × plug-ins, registro (mapa interno ou ferramenta de descoberta), contratos e adaptadores para terceiros, plug-ins independentes entre si, exemplo de regras por jurisdição, remotos como arquitetura distribuída de um só quantum.
- Amy Brown, Greg Wilson (org.), *The Architecture of Open Source Applications, Volume 1*, capítulo "Eclipse" — https://aosabook.org/en/v1/eclipse.html — embasa: "tudo é plug-in", manifesto declarativo, pontos de extensão e extensões, registro em memória, ativação preguiçosa, API pública × interna, regras de versionamento por segmentos, dependências com faixas de versão, resolução de restrições na instalação, custo e valor da compatibilidade, simplificação precoce da API.
- Erich Gamma, Kent Beck, *Contributing to Eclipse: Principles, Patterns, and Plug-Ins*, capítulos "Defining an Extension Point" e "Core Runtime: IAdaptable" (não aberto: citado por conhecimento consolidado) — embasa: criação de pontos de extensão a partir de necessidade concreta e evolução de interfaces sem quebrar as existentes; não é fonte única de nenhuma regra, cada uma aparece também nas fontes abertas.
- Frank Buschmann et al., *Pattern-Oriented Software Architecture, Volume 1*, padrão Microkernel (não aberto: citado por conhecimento consolidado) — embasa: origem do padrão (núcleo mínimo, servidores internos e externos, adaptadores) e a ideia de separar serviços estáveis de serviços variáveis; cada regra usada aqui aparece também nas fontes abertas.

**Artigos/papers**

- Azad Bolour, *Notes on the Eclipse Plug-in Architecture*, Eclipse Corner Article, 2003 — https://eclipse.org/articles/Article-Plug-in-architecture/plugin_architecture.html — embasa: papéis de hospedeiro e extensor, pontos de extensão tipados com esquema, contrato bilateral (obrigações do hospedeiro e do extensor), registro em memória, ativação preguiçosa por proxy, compromisso entre desempenho de partida e detecção tardia de erros de configuração, dependências em tempo de execução e de compilação, extensão do microkernel com plug-ins extensíveis.

**Blogs**

- Martin Fowler, *Plugin* (Patterns of Enterprise Application Architecture, cap. 18, de David Rice e Matt Foemmel) — https://martinfowler.com/eaaCatalog/plugin.html — embasa: ligação de implementações por configuração e não por compilação, centralização da configuração em um ponto, evitar condicionais espalhadas em fábricas por ambiente, interface separada como base do plug-in.

**Sites/guias de referência**

- The Architecture of Open Source Applications (índice) — https://aosabook.org/en/index.html — embasa: localização dos capítulos de projetos reais com arquitetura de extensão (Eclipse, LLVM, Mercurial, Selenium WebDriver).
