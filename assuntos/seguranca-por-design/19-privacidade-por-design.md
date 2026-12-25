---
assunto: seguranca-por-design
topico: privacidade-por-design
resumo: "Privacidade como requisito de arquitetura: princípios, minimização, finalidade, base legal, inventário, avaliação de impacto, ameaças de privacidade e padrões que reduzem exposição de dado pessoal."
quando_ler: "ao projetar qualquer funcionalidade que colete, derive, armazene ou compartilhe dado de pessoa natural, ao modelar tabelas com identificadores, ao integrar terceiro ou provedor em outra jurisdição, ou antes de iniciar um produto novo com dado pessoal"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/08-criptografia-aplicada, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/12-seguranca-da-camada-de-dados, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/20-frameworks-de-conformidade, ciclo-de-vida-dos-dados, identidade-e-acesso, multi-tenancy, engenharia-de-dados-e-analitica]
---
# Privacidade por design

## Conceitos

**Dado pessoal** é toda informação relativa a pessoa natural identificada ou identificável, direta (nome, documento) ou indiretamente (identificador de dispositivo, localização, combinação de atributos). A fronteira é a *identificabilidade*, não o campo: um conjunto de atributos inofensivos isolados pode identificar quando combinado. **Dado sensível** (categoria especial) é a subclasse cujo uso indevido gera discriminação ou dano grave: origem racial ou étnica, convicção religiosa ou política, filiação sindical, saúde, vida sexual, dado genético e biométrico. Tem base legal mais restrita e exige mais proteção.

**Privacidade não é segurança.** Segurança protege dado contra acesso não autorizado (confidencialidade, integridade, disponibilidade). Privacidade trata do que a organização *autorizada* faz com o dado: coleta demais, usa para fim diferente, combina, infere, expõe a quem não precisa, retém sem necessidade. Um sistema pode ser perfeitamente seguro e violar privacidade (o próprio operador perfila o usuário além do combinado). Segurança é condição necessária; não é suficiente. Daí a necessidade de análise própria de ameaças (seção Regras, itens 30 a 33).

**Privacidade por design** (também desde a concepção) é tratar privacidade como requisito de arquitetura, decidido antes e durante o projeto, não como camada ou política aplicada depois. Origem em Cavoukian (anos 1990), formalizada em sete princípios: proativo e não reativo; privacidade como padrão; privacidade embutida no design; funcionalidade total (soma positiva, não soma zero); segurança ponta a ponta durante todo o ciclo de vida; visibilidade e transparência; respeito pela privacidade do usuário. Hoje é obrigação legal em vários regimes: o regulamento europeu (art. 25) exige proteção de dados desde a concepção e por padrão, considerando estado da técnica, custo, natureza, escopo, contexto e finalidade do tratamento e riscos a direitos das pessoas; a lei brasileira (art. 46, par. 2) exige medidas de segurança desde a fase de concepção do produto ou serviço até a execução, e (art. 6) os princípios de finalidade, adequação, necessidade, livre acesso, qualidade dos dados, transparência, segurança, prevenção, não discriminação e responsabilização e prestação de contas.

**Privacidade por padrão**: sem nenhuma ação do titular, só o dado necessário para cada finalidade específica é tratado, em quantidade, extensão, prazo de guarda e acessibilidade. Configuração inicial permissiva demais (perfil público, compartilhamento ligado, coleta opcional ativa) viola o princípio.

**Princípios de tratamento** (comuns aos regimes, com nomes variando): licitude/base legal, lealdade e transparência, limitação de finalidade, minimização, exatidão, limitação de armazenamento, integridade e confidencialidade, responsabilização (provar conformidade). Cada um vira restrição de arquitetura (tabela abaixo).

| Princípio | Restrição de arquitetura resultante |
|---|---|
| Finalidade | Cada dado e cada fluxo ligados a uma finalidade registrada; uso novo exige nova análise |
| Minimização / necessidade | Coletar menos, derivar menos, expor menos, em menor granularidade |
| Base legal / consentimento | Estado de consentimento e base como dado de primeira classe, consultável a cada uso |
| Exatidão | Fonte única de verdade para dado pessoal, caminho de correção |
| Limitação de armazenamento | Prazo por categoria no modelo de dados (mecanismo em [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/)) |
| Integridade e confidencialidade | Controles técnicos em [segurança da camada de dados](./12-seguranca-da-camada-de-dados.md) e [menor privilégio](./11-menor-privilegio-e-isolamento.md) |
| Responsabilização | Registro de tratamento, trilha, avaliação de impacto, evidência (ver [trilha de auditoria](./16-trilha-de-auditoria-e-deteccao.md)) |
| Transparência | Aviso por finalidade, acesso do titular, visibilidade do que é compartilhado |

**Oito estratégias de design de privacidade** (Hoepman). Traduzem os princípios em decisões de projeto, em duas famílias:

- *Orientadas a dados*: **minimizar** (restringir ao mínimo a quantidade de dado tratado), **ocultar** (tirar dado e relações da vista: cifragem, pseudonimização, desvinculação), **separar** (processar em compartimentos distintos, impedindo perfil completo), **agregar** (tratar no nível mais grosso útil: soma por intervalo, localização aproximada). A literatura posterior chama a quarta de *abstrair*; é a mesma ideia.
- *Orientadas a processo*: **informar** (titular sabe quando e como é tratado), **controlar** (titular tem agência: ver, corrigir, apagar, consentir, retirar consentimento), **impor** (política compatível com a lei existe e é aplicada tecnicamente), **demonstrar** (provar conformidade com logs, auditoria, registros).
Uso: as estratégias entram na concepção e análise; padrões de projeto concretizam no design; tecnologias de reforço implementam. Para "separar" e "controlar" há menos padrões consolidados; exigem mais decisão original do projeto.

**Contextual integrity** (Nissenbaum): o fluxo de dado é adequado quando respeita as normas do contexto em que foi compartilhado (quem envia, recebe, sobre quem, que tipo de informação, sob que princípio de transmissão). Dado "público" ou "já fornecido" pode ainda assim ser violação se mudar de contexto. É o fundamento de "finalidade" e "expectativa razoável".

**Taxonomia de problemas de privacidade** (Solove): quatro grupos de atividade — coleta (vigilância, interrogatório), processamento (agregação, identificação, insegurança, uso secundário, exclusão do titular do processo), disseminação (quebra de confidencialidade, divulgação, exposição, aumento de acessibilidade, chantagem, apropriação, distorção) e invasão (intrusão, interferência decisória). Serve de vocabulário para enumerar o que pode dar errado além de vazamento.

**Papéis**: **controlador** decide finalidades e meios; **operador** (processador) trata em nome e sob instrução do controlador; **encarregado** (responsável pela proteção de dados) é o canal com titulares e autoridade. Quem define finalidade ou meios por conta própria torna-se controlador, mesmo contratado como operador. O papel de cada componente e fornecedor é decisão de arquitetura porque determina contratos, responsabilidade e fluxo de instruções.

**Pseudonimização**: substituir identificadores diretos por pseudônimo, mantendo a chave de reversão separada e protegida. O dado continua pessoal (re-identificável com a chave); reduz risco e ajuda a cumprir minimização e segurança. Não é anonimização (ver [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/)).

**Avaliação de impacto à proteção de dados** (AIPD; no Brasil, relatório de impacto, RIPD): análise documentada, feita *antes* do tratamento de alto risco, que descreve o tratamento, avalia necessidade e proporcionalidade, avalia riscos aos titulares e define medidas de mitigação. Conteúdo mínimo legal (regime europeu, art. 35): descrição sistemática do tratamento e finalidades; necessidade e proporcionalidade; riscos aos direitos e liberdades; medidas, salvaguardas e mecanismos de proteção. A lei brasileira (art. 38) prevê o RIPD com tipos de dado, metodologia de coleta e garantia de segurança, análise de medidas e mecanismos de mitigação, e a autoridade pode exigi-lo.

**Modelagem de ameaças de privacidade**: a ameaça de privacidade é do titular contra o tratamento, não do atacante contra o sistema. Método dedicado (LINDDUN) usa sete categorias: **L**inking (ligar itens ao mesmo titular), **I**dentifying (identificar), **N**on-repudiation (impossibilidade de negar ação quando deniability é desejável), **D**etecting (detectar existência/participação), **D**ata disclosure (divulgação), **U**nawareness (titular desinformado), **N**on-compliance (descumprimento). Opera sobre diagrama de fluxo de dados (DFD) ou, na versão leve, baralho de cartas de ameaças comuns, e é compatível com a modelagem de segurança rodando em paralelo (ver [modelagem de ameaças](./02-modelagem-de-ameacas.md)).

## Regras

### Princípios e requisitos

1. **DEVE** tratar privacidade como requisito não funcional com dono, critério de aceite e revisão, registrado na fase de requisitos. Porque: privacidade retrofitada exige mudar modelo de dados, fluxos e contratos, o mais caro de alterar.
2. **DEVE** registrar, para cada tratamento, a finalidade específica, a base legal, as categorias de dado, os titulares, os destinatários e o prazo de guarda antes de implementar. Porque: sem finalidade declarada não há como julgar necessidade, nem desvio, nem consentimento válido.
3. **DEVE** tratar privacidade por padrão: configuração inicial no modo mais protetor; coleta opcional desligada; visibilidade restrita ao titular; compartilhamento só por ação explícita. Porque: é exigência legal e porque usuários quase nunca alteram padrões.
4. **DEVE** definir os papéis (controlador, operador, controlador conjunto) de cada componente e fornecedor no desenho. Porque: o papel determina contrato, instrução, responsabilidade e fluxo de pedidos de titular.
5. **DEVERIA** aplicar as oito estratégias como checklist de desenho (minimizar, ocultar, separar, agregar, informar, controlar, impor, demonstrar) e registrar qual tática foi escolhida ou por que foi descartada. Porque: transforma princípio abstrato em decisão rastreável.

### Minimização e finalidade

6. **DEVE** justificar cada atributo coletado por uma finalidade concreta e remover o que não tiver. "Pode ser útil depois" não é finalidade. Porque: dado não coletado não vaza, não precisa ser protegido, apagado nem informado.
7. **DEVE** coletar na menor granularidade que cumpre a finalidade (faixa etária em vez de data de nascimento quando basta; região em vez de coordenada; maioridade booleana em vez de documento). Porque: reduz dano de vazamento e reidentificação.
8. **DEVE** vincular cada dado pessoal armazenado a uma ou mais finalidades no modelo de dados (metadado de finalidade e base legal, ou partição por finalidade) e checar a finalidade no ponto de uso. Porque: finalidade só como texto de política não é imposta (estratégia "impor").
9. **DEVE** tratar uso para finalidade nova como mudança de requisito: nova análise de compatibilidade, de base legal, de aviso e, se alto risco, de impacto. Porque: uso secundário é o desvio de privacidade mais comum e o menos visível.
10. **DEVERIA** preferir derivar e descartar (calcular o atributo necessário e não guardar a fonte bruta) quando o uso é pontual. Porque: elimina o dado da superfície de ataque e de pedidos de titular.
11. **EVITAR** campos de texto livre e anexos sem controle em fluxos que podem receber dado pessoal ou sensível. Porque: não há classificação nem minimização possível sobre o que não foi modelado.

### Base legal e consentimento

12. **DEVE** escolher a base legal por tratamento, antes da implementação, e refleti-la no sistema: consentimento (livre, específico, informado, inequívoco, revogável), execução de contrato, obrigação legal, legítimo interesse (com teste de balanceamento documentado) e as demais previstas. Porque: base errada invalida o tratamento inteiro e o que dependeu dele.
13. **DEVE**, quando a base for consentimento, modelá-lo como registro de primeira classe: titular, finalidade, versão do texto apresentado, momento, canal, estado atual e histórico de revogações; e consultar o estado em cada uso. Porque: provar consentimento é ônus do controlador e revogação precisa ter efeito técnico, não só administrativo.
14. **DEVE** permitir retirar consentimento tão facilmente quanto concedê-lo, com efeito propagado a todos os consumidores do dado, inclusive terceiros e cópias derivadas. Porque: consentimento que não se revoga na prática não é livre.
15. **DEVE** pedir consentimento granular por finalidade, sem agrupar finalidades nem condicionar serviço a consentimento desnecessário. Porque: consentimento agregado é inválido na maioria dos regimes e inviabiliza revogação seletiva.
16. **DEVE** usar base mais forte (consentimento específico e destacado, ou hipótese legal restrita) para dado sensível e para dado de crianças, e isolar tecnicamente esse dado. Porque: o risco de dano e o rigor legal são maiores.
17. **EVITAR** apoiar na base de consentimento quando houver desequilíbrio de poder entre as partes (relação de emprego, serviço essencial) ou quando outra base se aplica. Porque: consentimento ali tende a não ser livre e fica frágil.

### Inventário, mapa de fluxos e classificação

18. **DEVE** manter inventário de dados pessoais (o que, onde, por quê, quem acessa, para onde vai, por quanto tempo) e mapa de fluxos (origem, componentes, destinos), atualizados como parte do ciclo de entrega. Porque: não se protege, minimiza, apaga nem se informa o que não se sabe que existe; e o registro de operações é obrigação legal.
19. **DEVE** classificar dado por sensibilidade e risco ao titular (por exemplo: público, interno, pessoal, pessoal sensível/alto risco) e propagar a classificação como metadado legível por máquina, junto ao dado (coluna, campo de evento, atributo de esquema). Porque: sem etiqueta automatizável, controles dependem de memória humana.
20. **DEVERIA** automatizar a descoberta (varredura de armazenamentos, catálogo, análise de esquemas e de eventos) e comparar com o inventário declarado para achar o que ficou fora. Porque: inventário manual envelhece em semanas e subestima dado em logs, cópias e analytics.
21. **DEVERIA** construir o inventário em níveis crescentes (começar por ativos e finalidades, depois por campo, depois por fluxo e uso) em vez de exigir completude antes de usar. Porque: inventário perfeito adiado vale menos que inventário parcial vivo e medido.
22. **DEVE** incluir no inventário as cópias e derivações fora do armazenamento principal: logs, métricas, traces, caches, backups, filas, índices de busca, ambientes de teste, exportações e ferramentas de suporte. Porque: é onde dado pessoal costuma vazar e escapar de exclusão.
23. **DEVE** tornar o inventário verificável: um fluxo novo de dado pessoal que não esteja registrado deve falhar em revisão ou em verificação automatizada de esquema/contrato. Porque: inventário sem controle de mudança diverge da realidade.

### Avaliação de impacto

24. **DEVE** fazer avaliação de impacto *antes* de iniciar tratamento com provável alto risco: perfilamento ou decisão automatizada com efeito relevante, tratamento em larga escala de dado sensível, monitoramento sistemático em larga escala, dado de crianças, uso de tecnologia nova, cruzamento de bases, localização contínua, biometria. Porque: é obrigatória em vários regimes e é o único ponto em que o risco ao titular é pesado antes de existir.
25. **DEVE** incluir na avaliação: descrição do tratamento e finalidades, necessidade e proporcionalidade (existe meio menos invasivo?), riscos ao titular (probabilidade e gravidade), medidas de mitigação e risco residual, parecer do encarregado e decisão de aceite com responsável nomeado. Porque: é o conteúdo mínimo legal e o que torna a decisão auditável.
26. **DEVE** tratar a avaliação como artefato vivo: reabrir quando mudar finalidade, categoria de dado, fornecedor, escala ou tecnologia. Porque: avaliação de um sistema que já mudou é falsa garantia.
27. **DEVERIA** fazer uma triagem curta (perguntas de gatilho) em todo projeto que toque dado pessoal e só escalar para avaliação completa quando houver gatilho. Porque: custo proporcional ao risco; triagem barata evita burocracia e evita esquecimento.
28. **DEVERIA** integrar a avaliação ao fluxo de design (revisão técnica de privacidade na proposta de arquitetura), não como formulário posterior. Porque: depois que o desenho está fixo, a avaliação só consegue documentar.
29. **DEVE** tratar o risco que mede como risco ao *titular* (discriminação, exclusão, perda de controle, exposição, dano financeiro ou psicológico), não ao negócio. Porque: perspectiva da organização subestima riscos que não geram custo imediato.

### Modelagem de ameaças de privacidade

30. **DEVE** fazer modelagem de ameaças de privacidade separada ou paralela à de segurança, sobre o mesmo diagrama de fluxo de dados, com as categorias de privacidade (ligação, identificação, deniability, detecção, divulgação, desinformação, não conformidade). Porque: ameaças como ligação de perfis, inferência e uso secundário não aparecem em análise voltada a atacantes externos.
31. **DEVE** incluir como adversário o próprio controlador e seus operadores internos, parceiros e provedores, além de atacantes externos e outros usuários. Porque: boa parte das violações de privacidade vem de acesso autorizado com finalidade indevida.
32. **DEVE** traduzir cada ameaça priorizada em mitigação ligada a uma estratégia (minimizar, ocultar, separar, agregar, informar, controlar, impor, demonstrar) e em critério de aceite verificável. Porque: ameaça sem mitigação rastreável vira lista morta.
33. **DEVERIA** usar a variante leve (cartas de ameaças em oficina com equipe multidisciplinar: engenharia, produto, jurídico/privacidade) em ciclos curtos e a sistemática sobre DFD em sistemas de alto risco. Porque: o método precisa caber no ritmo do time para ser usado.

### Padrões de arquitetura

34. **DEVE** separar identificadores diretos do restante dos atributos: armazenamento de identidade (nome, documento, contato) isolado, ligado ao restante por identificador interno opaco sem significado derivável, com acesso, auditoria e controles próprios. Porque: limita o que um acesso, consulta ou vazamento revela e permite revogar ou apagar sem tocar o resto.
35. **DEVE** usar identificadores internos aleatórios ou pseudônimos distintos por contexto quando o mesmo titular aparece em domínios que não devem se correlacionar; não reutilizar documento nacional, e-mail ou telefone como chave primária ou de junção entre sistemas. Porque: identificador universal é chave de ligação perfeita para perfilamento e propaga o dado a todo sistema que o referenciar.
36. **DEVE** guardar a chave ou tabela de reversão de pseudônimos em compartimento separado, com controle de acesso, de operadores e de custódia distintos do dado pseudonimizado. Porque: pseudonimização com a chave ao lado é só ofuscação.
37. **DEVERIA** aplicar o dado pessoal mais tarde e mais perto do uso: resolver a identidade no último componente que precisa dela, manter componentes intermediários (filas, processamento, cache, busca, análise) operando sobre referência opaca. Porque: reduz o número de sistemas dentro do perímetro de privacidade.
38. **DEVERIA** processar no dispositivo ou na borda quando o resultado, e não o dado bruto, é o necessário (validação local, inferência local, verificação de atributo sem revelar valor). Porque: o dado nunca chega ao servidor.
39. **DEVERIA** preferir prova de atributo a revelação de atributo (confirmar "maior de idade", "residente", "autorizado" sem transmitir o documento). Porque: atende a finalidade com dado mínimo.
40. **DEVERIA** agregar cedo quando a finalidade é estatística ou operacional: contadores, intervalos de tempo, localização grosseira, faixas de valor, em vez de eventos individuais. Porque: o dado agregado já não responde por um indivíduo. Técnicas de anonimização formal ficam em [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/) e privacidade analítica em [engenharia de dados e analítica](../engenharia-de-dados-e-analitica/).
41. **DEVE** manter dado pessoal fora de logs, métricas, traces, mensagens de erro, URLs, cabeçalhos, relatórios de falha e eventos de analytics; quando necessário, registrar referência opaca ou valor mascarado por política central. Porque: observabilidade é o maior vazador silencioso e tem retenção e acesso largos.
42. **DEVE** impedir que dado pessoal de produção seja copiado para ambientes de desenvolvimento, teste, demonstração ou treinamento sem tratamento prévio (dado sintético ou transformado); o mecanismo de transformação fica em [segurança da camada de dados](./12-seguranca-da-camada-de-dados.md). Porque: ambientes não produtivos têm controles fracos e muitos acessos.
43. **DEVERIA** concentrar acesso a dado pessoal em poucos serviços donos do dado, expostos por interface com finalidade explícita e retorno minimizado (campos pedidos, não registro inteiro), em vez de permitir leitura direta do armazenamento por todos os serviços. Porque: o ponto único de imposição permite checar finalidade, consentimento e registrar acesso.
44. **DEVERIA** devolver na interface somente os campos que o chamador precisa e mascarar por padrão na camada de apresentação (dado completo só sob justificativa e registro). Porque: reduz exposição em telas, relatórios e exportações; perfis de suporte são vetor frequente.
45. **DEVE** separar dado de titulares de contextos legais ou finalidades distintas quando as políticas de acesso ou retenção forem diferentes, e propagar a mesma separação para o isolamento por locatário ([multi-tenancy](../multi-tenancy/)). Porque: misturar impede aplicar política diferente a cada recorte.
46. **DEVERIA** registrar acesso a dado sensível com quem, quando, por que (finalidade) e qual registro, e revisar periodicamente acessos privilegiados. Porque: demonstrar e detectar uso indevido interno ([trilha de auditoria](./16-trilha-de-auditoria-e-deteccao.md)). Evitar que a própria trilha acumule dado pessoal além do necessário.
47. **EVITAR** perfilamento, inferência de atributos sensíveis e decisão automatizada com efeito relevante sem base, aviso, avaliação de impacto e caminho de contestação com revisão humana. Porque: são as classes de maior dano e maior exigência legal.

### Terceiros, operadores e transferência internacional

48. **DEVE** tratar todo fornecedor que toca dado pessoal como operador ou controlador com contrato: objeto, duração, natureza e finalidade, tipos de dado e titulares, tratamento só sob instrução documentada, confidencialidade, segurança, auxílio em direitos do titular e avaliações, devolução ou exclusão no término, auditoria, cadeia de suboperadores autorizada. Porque: o controlador responde pelo que o operador faz com o dado; contrato é o controle.
49. **DEVE** manter o registro de operadores e suboperadores com localização do tratamento e dado compartilhado, e exigir aviso prévio de mudança. Porque: suboperador não declarado é transferência e risco não avaliados.
50. **DEVE** enviar ao terceiro apenas os campos necessários à finalidade contratada (projeção explícita), pseudonimizados quando possível, via contrato de dados versionado, e nunca o registro completo por conveniência. Porque: minimização vale também na saída.
51. **DEVE** identificar, no desenho, toda transferência a outra jurisdição (inclusive acesso remoto de suporte, replicação, backup e processamento por provedor) e ter um mecanismo legal válido para cada uma: decisão de adequação, cláusulas padrão ou específicas, normas corporativas globais, certificações ou, em último caso e quando admitido, consentimento específico informado. Porque: transferência sem mecanismo é infração mesmo sem vazamento. Mudanças nas garantias podem exigir comunicação à autoridade.
52. **DEVERIA** aplicar localização de dados (região de armazenamento e processamento por titular ou por locatário) como atributo do modelo de dados e do roteamento, e não apenas como configuração de infraestrutura. Porque: exigência de residência é restrição estrutural; descobrir tarde força migração de dados.
53. **DEVERIA** avaliar, na escolha do provedor, o risco de acesso por autoridade estrangeira e mitigar por cifragem com chave sob controle do controlador, minimização ou escolha de região. Porque: cláusula contratual não impede acesso compulsório; só controle técnico real impede.
54. **EVITAR** integrações que enviem dado pessoal a ferramentas de terceiros por padrão (rastreadores, relatórios de falha com contexto, ferramentas de suporte, serviços de IA) sem passar por inventário, base legal e avaliação. Porque: são a fonte mais comum de compartilhamento não previsto.

### Governança e evidência

55. **DEVE** produzir evidência contínua de conformidade de design: inventário, registros de tratamento, avaliações, decisões de arquitetura com justificativa de privacidade, testes de controles. Porque: o princípio de responsabilização exige demonstrar, não apenas cumprir.
56. **DEVERIA** automatizar verificações na entrega: bloqueio de campo pessoal não classificado em esquema, proibição de dado pessoal em log por análise estática, teste de que a revogação de consentimento tem efeito. Porque: controle manual não acompanha a frequência de mudança.
57. **DEVE** designar encarregado (ou função equivalente) com canal público e envolvê-lo nas avaliações e nas mudanças de tratamento. Porque: é exigência legal e dá a pergunta certa no momento certo.
58. **DEVE** tratar este material como engenharia, não como parecer jurídico: a escolha final de base legal, jurisdição e obrigação específica é validada por quem tem competência jurídica. Porque: os regimes divergem em detalhes relevantes e mudam.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O atributo não tem finalidade registrada | Não coletar | Registrar finalidade, base e prazo antes de coletar |
| A finalidade se cumpre com atributo derivado (faixa, booleano, resultado) | Guardar só o derivado, descartar a fonte | Guardar o dado bruto com acesso restrito e prazo curto |
| O dado é sensível ou de criança | Base mais restrita, isolamento próprio, avaliação de impacto | Fluxo padrão com classificação "pessoal" |
| Base legal é consentimento | Registro granular, revogável, consultado a cada uso | Escolher base mais adequada (contrato, obrigação legal, legítimo interesse documentado) |
| Há obrigação legal ou contrato que exige o dado | Usar essa base e não pedir consentimento decorativo | Consentimento só se for livre e retirável |
| Há perfilamento, larga escala sensível, monitoramento, tecnologia nova ou decisão automatizada relevante | Avaliação de impacto completa antes de construir | Triagem curta e registro da dispensa |
| Mudou finalidade, fornecedor, escala ou categoria de dado | Reabrir avaliação, aviso e base | Manter e revisar na próxima janela |
| Componente só precisa correlacionar, rotear ou contar | Operar sobre identificador opaco | Resolver identidade apenas no componente que precisa dela |
| Mesmo titular aparece em domínios que não devem se cruzar | Pseudônimo distinto por domínio | Identificador interno único, nunca documento nacional |
| É necessário reidentificar pseudônimos | Chave em compartimento, custódia e acesso separados | Pseudônimo irreversível (HMAC com segredo descartado) quando a reversão não for necessária |
| Resultado, não dado, interessa ao servidor | Processar no dispositivo ou provar atributo | Enviar o mínimo, cifrado, com prazo curto |
| A finalidade é estatística | Agregar na origem ou o quanto antes | Dado individual pseudonimizado em ambiente restrito |
| Fornecedor trata dado pessoal | Contrato de operador, projeção mínima, registro de suboperadores | Não integrar |
| Dado cruza fronteira ou é acessado por equipe fora da jurisdição | Mecanismo legal de transferência, avaliação de acesso e cifragem sob controle do controlador | Região local, processamento local, sem acesso remoto |
| Requisito de residência existe ou é provável | Região como atributo do titular/locatário desde o modelo | Documentar por que não e o plano de migração |
| Dado de produção é pedido para teste | Sintético ou transformado | Não copiar |
| Dúvida jurídica sobre base, jurisdição, papel | Escalar ao jurídico e ao encarregado antes de construir | Nunca decidir por suposição |

> Nota (posição minoritária): parte da literatura de engenharia de privacidade defende começar a análise por *danos e problemas* (taxonomia de Solove, risco subjetivo e objetivo) em vez de começar por princípios legais, porque conformidade formal não equivale a ausência de dano. A posição dominante em regulação e prática é partir dos princípios e do risco aos titulares, e usar a taxonomia de danos como apoio para enumerar ameaças. Aqui: princípios como base obrigatória; danos como lente de modelagem.

> Nota (posição minoritária): a versão antiga das estratégias de Hoepman chama a quarta estratégia de "agregar"; versões posteriores usam "abstrair" com definição um pouco mais estreita. O conteúdo prático é o mesmo.

> Nota (posição minoritária): alguns autores recomendam sempre separar consentimento de aceite de termos; outros aceitam fluxo unificado se a granularidade e a revogação forem preservadas. O requisito comum é que o titular entenda e possa recusar finalidades opcionais sem perder o essencial.

## Checklist

**Ao planejar**

- [ ] Todo dado pessoal do escopo foi listado, com finalidade, base legal, titulares, destinatários e prazo.
- [ ] Cada atributo foi desafiado ("o que quebra se não coletarmos?") e os sem finalidade foram removidos.
- [ ] Classificação de sensibilidade atribuída e dado sensível ou de criança identificado.
- [ ] Mapa de fluxos desenhado: origem, componentes, cópias (logs, cache, backup, busca, analytics), terceiros e jurisdições.
- [ ] Triagem de impacto feita; avaliação completa agendada antes da construção quando houver gatilho.
- [ ] Modelagem de ameaças de privacidade feita sobre o mesmo diagrama da de segurança, incluindo adversário interno.
- [ ] Papéis definidos (controlador, operador, suboperador) e contrato previsto para cada fornecedor.
- [ ] Mecanismo legal para transferência internacional definido, ou região local escolhida.
- [ ] Padrões escolhidos e justificados: separação de identidade, identificador opaco, agregação, processamento na borda, minimização de saída.
- [ ] Configuração padrão definida no modo mais protetor.
- [ ] Modelo de consentimento (quando aplicável) desenhado com granularidade, versão do texto, histórico e revogação propagável.
- [ ] Critérios de aceite de privacidade escritos e testáveis.

**Ao revisar**

- [ ] Inventário e mapa atualizados com as mudanças do diff.
- [ ] Nenhum campo pessoal novo sem classificação, finalidade e prazo.
- [ ] Nenhum dado pessoal em log, métrica, trace, URL, erro ou evento de analytics.
- [ ] Cada chamada a terceiro envia somente campos necessários, e o terceiro está no registro com contrato.
- [ ] Nenhuma replicação, backup ou suporte move dado para jurisdição sem mecanismo de transferência.
- [ ] Ambientes não produtivos não contêm dado real.
- [ ] Revogação de consentimento testada de ponta a ponta, inclusive derivados e terceiros.
- [ ] Padrões iniciais (visibilidade, compartilhamento, coleta opcional) estão no modo mais protetor.
- [ ] Acesso a dado sensível registra quem, quando, por quê; acesso é mínimo e revisado.
- [ ] Pseudônimo e chave de reversão em compartimentos separados.
- [ ] Avaliação de impacto reaberta se finalidade, escala, fornecedor ou tecnologia mudaram.
- [ ] Evidência (registros, decisões, testes) guardada onde um auditor possa achar.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Política de privacidade descreve um sistema, o código faz outro | Impor a finalidade tecnicamente (campo de finalidade, checagem no ponto de uso) e testar |
| Documento nacional, e-mail ou telefone como chave primária ou de junção em vários serviços | Identificador interno opaco; identidade em armazenamento separado |
| "Coletamos por precaução, pode servir depois" | Remover; nova finalidade, nova análise |
| Consentimento único em caixa pré-marcada para todos os usos | Consentimento granular, ação afirmativa, por finalidade |
| Consentimento guardado como booleano sem versão, data ou histórico | Registro versionado com texto apresentado, canal, estado e revogações |
| Revogação só atualiza a tabela do titular e os consumidores continuam usando | Evento de revogação propagado e verificado nos consumidores |
| Logs, traces e relatórios de erro com corpo da requisição | Política central de redução, lista de campos permitidos, teste que falha em PII |
| Cópia de produção em homologação "só para testar" | Dado sintético ou transformado; bloqueio de cópia |
| Todos os serviços leem direto o armazenamento de dados pessoais | Serviço dono do dado com interface por finalidade e campos mínimos |
| Chave de pseudonimização na mesma tabela ou no mesmo acesso do dado pseudonimizado | Compartimento, custódia e acesso separados |
| Chamamos de "anonimizado" o que só tem o nome removido | Chamar de pseudonimizado e tratar como pessoal; anonimização formal em [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/) |
| Avaliação de impacto feita depois de construir, para "regularizar" | Triagem na proposta; avaliação antes de implementar; reabertura em mudança |
| Avaliação de impacto que mede risco ao negócio | Reescrever sob a perspectiva do titular |
| Fornecedor integrado por conveniência sem contrato nem registro | Registro de operadores, contrato, projeção mínima; remover o que não passar |
| Suporte com acesso total e sem registro a dados de clientes | Mascaramento por padrão, acesso sob justificativa e registro, revisão |
| Réplica ou backup em região não prevista | Região como atributo, verificação em infraestrutura como código, mecanismo de transferência |
| Perfil público como padrão "para engajamento" | Padrão privado; ação explícita para publicar |
| Equipe de segurança considera "dado cifrado = privacidade resolvida" | Aplicar análise de privacidade (ligação, inferência, uso secundário) além de confidencialidade |
| Inventário em planilha sem dono nem controle de mudança | Catálogo vivo, descoberta automática, falha de revisão em fluxo não registrado |
| Retenção "indefinida por padrão" no esquema | Prazo por categoria no modelo (ver [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/)) |

## Exemplo agnóstico

Registro de tratamento, classificação em esquema e identidade separada, em esquema neutro.

```text
-- Inventário como dado versionado no repositório, verificado na entrega
processing_activity {
  id: "pa-checkout-entrega"
  purpose: "entregar o pedido ao destinatário"
  legal_basis: "contract"
  data_subjects: ["customer"]
  categories: ["contact", "delivery_address"]    # sem categoria sensível
  recipients: [{ party: "carrier-A", role: "processor", region: "local", fields: ["name", "address", "phone"] }]
  retention: "pedido concluído + prazo legal fiscal"   -- mecanismo: ciclo de vida dos dados
  dpia_required: false   dpia_trigger_check: "triagem-2026-03 (sem gatilho)"
  owner: "time-pedidos"  reviewed_at: "2026-03-01"
}

-- Identidade separada de atributos; ligação por identificador interno opaco
TABLE identity_store (            -- compartimento restrito, acesso e auditoria próprios
  subject_id      OPAQUE_ID PRIMARY KEY,   -- aleatório; não deriva de documento
  full_name       TEXT      CLASSIFIED(personal),
  national_id     TEXT      CLASSIFIED(personal_high_risk),
  email           TEXT      CLASSIFIED(personal),
  region          TEXT      -- residência de dados do titular
)

TABLE order_facts (               -- sem identificador direto
  order_id        OPAQUE_ID PRIMARY KEY,
  subject_ref     OPAQUE_ID,               -- pseudônimo por domínio (nunca reutilizado em outros domínios)
  amount          DECIMAL, status TEXT, created_at TIMESTAMP
)

TABLE pseudonym_map (             -- chave de reversão em outro compartimento, custódia separada
  domain TEXT, subject_ref OPAQUE_ID, subject_id OPAQUE_ID
)

-- Consentimento como registro de primeira classe: só acréscimo, uma linha por concessão ou revogação
TABLE consent_event (
  consent_id  OPAQUE_ID PRIMARY KEY,       -- vem do pedido; reenvio não cria evento novo nem desfaz revogação posterior
  subject_id  OPAQUE_ID, purpose TEXT,
  seq         INTEGER,                     -- atribuído pelo servidor na gravação; define a ordem
  kind        ENUM(grant, revoke),
  notice_version TEXT, channel TEXT, recorded_at TIMESTAMP,
  UNIQUE (subject_id, purpose, seq)
)

FUNCTION basis_valid(subject_id, purpose):      -- erro ou ausência de resposta => falso
  IF legal_basis(purpose) <> "consent": RETURN other_basis_applies(subject_id, purpose)   -- ex.: contrato ativo
  last = consent_event de maior seq para (subject_id, purpose)     -- lido da fonte, não de réplica atrasada
  RETURN last existe AND last.kind = grant
         AND last.notice_version IN versions_still_valid(purpose)  -- texto que mudou de sentido exige nova concessão

-- Imposição de finalidade no ponto de uso
FUNCTION read_personal(subject_id, fields, purpose, caller):
  REQUIRE purpose IN registered_purposes(caller)
  REQUIRE basis_valid(subject_id, purpose)
  REQUIRE fields ⊆ allowed_fields(purpose)        -- minimização de saída
  REQUIRE log_access(caller, subject_id, fields, purpose)   -- evidência sem repetir o dado; sem registro, sem leitura
  RETURN project(identity_store, subject_id, fields)

-- Verificação na entrega
CHECK schema_change:   toda coluna sem CLASSIFIED(...) reprova a revisão
CHECK log_statements:  campo com classificação >= personal em log reprova
CHECK consent_revoke:  teste e2e: revogar => consumidores deixam de ler em até N minutos;
                       conceder, revogar e reenviar a concessão antiga => continua revogado

-- Modelagem de ameaças de privacidade (fragmento sobre o fluxo "checkout -> transportadora")
THREAT linking:         transportadora cruza telefone com outras entregas  => mitigar: enviar só o necessário; contrato proíbe finalidade secundária
THREAT disclosure:      endereço completo em evento de rastreio              => mitigar: evento com referência opaca; endereço só no serviço de entrega
THREAT unawareness:     cliente não sabe que o transportador recebe o telefone => mitigar: aviso por finalidade no checkout
THREAT non_compliance:  transportadora subcontrata em outra região           => mitigar: registro de suboperador, aviso prévio, mecanismo de transferência
```

## Referências

**Livros**

- Nishant Bhajaria, *Data Privacy: A Runbook for Engineers* (Manning, 2022), capítulos de classificação e inventário de dados — https://www.manning.com/books/data-privacy — embasa: escopo prático do trabalho de engenharia de privacidade (classificar por risco, catalogar e descobrir dado, revisão técnica de privacidade para acelerar avaliações de impacto, plataforma de consentimento, compartilhamento com controles técnicos) e o enquadramento de inventário em níveis. Abri apenas a página da editora; o texto do livro não foi acessado (outras páginas da editora bloquearam acesso automatizado).

**Artigos/papers**

- Jaap-Henk Hoepman, "Privacy Design Strategies" (2013/2014) — https://ar5iv.arxiv.org/html/1210.6621 — embasa: as oito estratégias, definições, origem nos princípios legais, divisão em orientadas a dados e a processo, mapeamento fase a padrão a tecnologia, ausência de padrões consolidados para separar e controlar.

**Blogs**

- (nenhum aberto)

**Sites/guias de referência**

- Privacy by design (verbete e histórico dos sete princípios) — https://en.wikipedia.org/wiki/Privacy_by_design — embasa: lista dos sete princípios, privacidade como padrão e linha do tempo regulatória.
- Regulamento Geral sobre a Proteção de Dados, art. 25 — https://gdpr-info.eu/art-25-gdpr/ — embasa: obrigação de proteção desde a concepção e por padrão, fatores de ponderação, padrões quanto a quantidade, extensão, prazo e acessibilidade.
- Regulamento Geral sobre a Proteção de Dados, art. 5 — https://gdpr-info.eu/art-5-gdpr/ — embasa: princípios de tratamento e responsabilização.
- Regulamento Geral sobre a Proteção de Dados, art. 35 — https://gdpr-info.eu/art-35-gdpr/ — embasa: gatilhos, conteúdo mínimo, parecer do encarregado e reavaliação da avaliação de impacto.
- Regulamento Geral sobre a Proteção de Dados, art. 28 — https://gdpr-info.eu/art-28-gdpr/ — embasa: obrigações do operador, conteúdo do contrato, suboperadores.
- Lei Geral de Proteção de Dados (Lei 13.709/2018) — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm — embasa: princípios do art. 6, bases legais do art. 7, dado sensível (art. 11), RIPD (art. 38), segurança desde a concepção (art. 46, par. 2), transferência internacional (arts. 33 a 36), papéis (arts. 37 a 41).
- LINDDUN — https://linddun.org/ — embasa: sete categorias de ameaça de privacidade, variantes leve (cartas) e sistemática (DFD), compatibilidade com análise de segurança.
- NIST Privacy Framework — https://www.nist.gov/privacy-framework — embasa: gestão de risco de privacidade como disciplina distinta, voluntária, para organizações (a página não detalha as funções do núcleo; elas não foram citadas aqui por fonte aberta).
- Guidelines 4/2019 do Comitê Europeu para a Proteção de Dados sobre o art. 25 (página de catálogo) — https://edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-42019-article-25-data-protection-design-and_en — embasa: existência e status final do guia; o conteúdo do PDF não foi lido.

Observações de fonte: a taxonomia de Solove, a integridade contextual de Nissenbaum, o livro de Cronk e os livros de Dennedy/Fox/Finneran são citados por conhecimento consolidado, sem página aberta (não aberto: citado por conhecimento consolidado); as regras que dependem deles (30 a 33) também estão sustentadas por Hoepman, LINDDUN e pelos artigos de lei abertos.
