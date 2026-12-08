---
assunto: arquitetura-de-clientes
topico: acessibilidade
resumo: "Acessibilidade como requisito de arquitetura do cliente: critérios de conformidade, semântica nativa, nomes acessíveis, teclado e foco, conteúdo dinâmico, formulários, mobile nativo, testes e prevenção de regressão."
quando_ler: "ao projetar componentes interativos customizados, modais, navegação sem recarga, formulários, conteúdo dinâmico ou ao definir a estratégia de testes e conformidade de acessibilidade de um cliente web ou móvel"
relacionados: [arquitetura-de-clientes/02-componentizacao-e-composicao-de-interface, arquitetura-de-clientes/03-sistemas-de-design-e-bibliotecas-de-componentes, arquitetura-de-clientes/08-roteamento-e-navegacao-no-cliente, arquitetura-de-clientes/09-formularios-e-entrada-de-dados, arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede, arquitetura-de-clientes/20-internacionalizacao-de-texto, arquitetura-de-clientes/21-arquiteturas-de-clientes-moveis, testes-e-qualidade, produto-ux-e-processo, seguranca-por-design]
---
# Acessibilidade

## Conceitos

**Acessibilidade** é a propriedade de a interface poder ser percebida, operada e compreendida por pessoas com deficiências visuais, auditivas, motoras, cognitivas ou situacionais (tela sob sol, uma mão ocupada, rede lenta), usando tecnologia assistiva (TA) ou não. Não é camada visual: é requisito de arquitetura, porque depende de estrutura (marcação semântica, ordem de foco, contratos dos componentes) e não de ajustes de última hora.

**Quatro princípios (POUR)** organizam os critérios de sucesso da norma de referência (versão 2.2, recomendação de dezembro de 2024):

| Princípio | Significa | Exemplos de critério |
|---|---|---|
| Perceptível | Informação apresentável de formas que o usuário consiga receber | alternativa textual, legendas, contraste, redimensionamento, reflow |
| Operável | Todo controle acionável por meios variados | teclado, sem armadilha de foco, tempo suficiente, alvos de toque, sem arrastar obrigatório |
| Compreensível | Conteúdo e comportamento previsíveis | idioma declarado, identificação e sugestão de erros, navegação consistente |
| Robusto | Conteúdo interpretável por agentes de usuário e TA atuais e futuras | nome, papel e valor expostos programaticamente; mensagens de status |

**Níveis de conformidade:** A (mínimo, barreiras que bloqueiam totalmente), AA (alvo padrão de mercado e da maioria das leis), AAA (aprimorado; não exigido como meta global, aplicado por critério quando viável). Conformidade é por página/fluxo completo e por critério; não existe "meio AA".

**Árvore de acessibilidade.** O navegador (ou o sistema móvel) deriva da interface uma árvore paralela à visual, com nós que têm **nome**, **papel**, **estado/propriedades** e **valor**. TA consome essa árvore, não os pixels. Todo defeito de acessibilidade de componente é, no fundo, uma árvore errada: nó sem nome, papel que não corresponde ao comportamento, estado que não muda, nó ausente ou sobrando.

**Semântica nativa primeiro.** Elementos nativos (botão, link, campo, lista, tabela, cabeçalho, região de navegação, diálogo) já entregam papel, estado, teclado, foco e comportamento em TA sem código. Atributos de papel/estado da especificação WAI-ARIA só descrevem; **não criam comportamento**. Um papel é uma promessa: declarar "botão" em um contêiner genérico obriga a implementar foco, ativação por Enter e Espaço e estados.

**Nome acessível** é a string curta que identifica o controle. O cálculo segue ordem de precedência: referência a outro elemento como rótulo; rótulo explícito por atributo; rótulo nativo (rótulo de formulário, texto alternativo, legenda de tabela); conteúdo textual descendente (para papéis que permitem nome por conteúdo); por último, dica flutuante (`title`), de baixa qualidade. Elementos genéricos e apresentacionais **não podem** receber nome.

**Foco** é o ponteiro único do teclado e da TA. Ordem de foco, visibilidade do indicador e retorno do foco após mudanças são o núcleo da operabilidade.

**Tecnologias assistivas relevantes:** leitores de tela (desktop e móvel), ampliadores de tela, controle por voz, acesso por chaves (switch), teclado externo, ajustes de sistema (texto maior, alto contraste, menos movimento, inversão de cores). Levantamentos de uso mostram combinações dominantes de leitor + navegador no desktop e predominância de um leitor nativo no móvel; a distribuição muda, então a matriz de teste deve ser revisada periodicamente.

**Acessibilidade na web x móvel nativo.** Mesmos princípios, modelos diferentes: na web, marcação e atributos alimentam a árvore; no móvel nativo, cada componente expõe propriedades de semântica (rótulo, papel, estado, ações customizadas, título de painel, marca de cabeçalho) e o sistema gerencia foco e gestos de TA (deslizar para o próximo elemento, "toque duplo para ativar").

**Lei de Fitts.** O tempo para acertar um alvo cresce com a distância e diminui com o tamanho dele (Paul Fitts, 1954). Alvo maior e mais próximo é mais rápido e gera menos erros; alvos pequenos e vizinhos causam seleção errada. É a base do tamanho mínimo de alvo e do espaçamento.

## Regras

### Conformidade e processo

1. **DEVE** fixar o nível-alvo (AA da versão vigente da norma, no mínimo) e o escopo (fluxos críticos primeiro) como requisito não funcional do produto, na definição de pronto. Porque: requisito sem critério verificável vira "faremos depois".
2. **DEVE** tratar a regulação aplicável (por jurisdição e setor) como entrada de requisitos, citando a versão da norma que ela referencia. Porque: regimes legais variam, referenciam versões diferentes (2.0, 2.1, 2.2) e algumas têm perfis derivados; o texto legal, não a opinião da equipe, define a exigência.
3. **DEVE** publicar uma declaração de acessibilidade com limitações conhecidas e canal de contato quando o regime ou a boa prática exigir. Porque: transparência reduz risco e orienta o usuário.
4. **DEVERIA** avaliar cedo e continuamente (design, protótipo, código, produção), não só numa auditoria final. Porque: corrigir estrutura tarde custa muito mais que corrigir no desenho.

### Semântica e estrutura

5. **DEVE** usar elemento nativo quando existir (botão para ação, link para navegação, campo nativo para entrada, lista, tabela de dados com cabeçalhos, diálogo). Porque: entrega papel, estado, teclado e foco sem código nem divergência entre TA.
6. **DEVE** usar atributos de papel/estado apenas quando não houver elemento nativo equivalente, e **DEVE** implementar o contrato completo de teclado e estados do padrão adotado. Porque: papel declarado sem comportamento mente para a TA; páginas com muitos atributos desse tipo tendem a ter mais falhas, não menos.
7. **DEVE** declarar o idioma do documento e dos trechos em outro idioma. Porque: define pronúncia da voz sintética e hifenização; é falha frequente e trivial.
8. **DEVE** estruturar páginas com um título de nível 1, hierarquia de cabeçalhos sem saltos arbitrários e regiões de referência (cabeçalho, navegação, principal, rodapé) com nomes quando houver mais de uma do mesmo tipo. Porque: navegação por cabeçalhos é o método mais usado por usuários de leitor de tela para localizar informação; regiões são usadas por parte menor, mas decisiva.
9. **DEVE** oferecer mecanismo para pular blocos repetidos (link "ir ao conteúdo principal" no início, visível ao receber foco). Porque: sem ele, usuário de teclado percorre toda a navegação a cada página.
10. **EVITAR** conteúdo estrutural só visual (cabeçalho feito com fonte grande, tabela de layout, lista com quebras de linha). Porque: a árvore fica sem estrutura.

### Nomes, papéis e estados

11. **DEVE** garantir que todo controle interativo tenha nome acessível não vazio, curto, descrevendo função e não forma, sem repetir o nome do papel ("fechar", não "botão fechar"). Porque: botões, links e campos sem nome estão entre as falhas mais comuns da web e inutilizam o controle.
12. **DEVE** usar como nome o próprio texto visível sempre que possível, e quando o nome for diferente, **DEVE** incluir o texto visível no início dele. Porque: usuários de controle por voz pronunciam o que veem; divergência quebra o comando.
13. **DEVE** preferir a técnica nativa de rótulo (associação explícita rótulo-campo) e, quando houver rótulo visível mas não nativo, referenciá-lo; reservar rótulo oculto por atributo para controles sem texto visível. Porque: o rótulo referenciado acompanha traduções e edições do texto visível.
14. **EVITAR** dica flutuante e texto de exemplo (placeholder) como único nome. Porque: somem, não são confiáveis em TA, não são acessíveis por teclado e têm contraste fraco.
15. **DEVE** refletir todo estado visual na árvore: expandido/recolhido, selecionado, marcado, pressionado, ocupado, inválido, atual (página/etapa atual), desabilitado. Porque: quem não vê o estado só o recebe pela árvore.
16. **DEVE** fornecer alternativa textual a imagens informativas, vazia para decorativas (para a TA ignorar), e descrição equivalente para imagens complexas (gráficos: tabela ou resumo adjacente). Porque: ausência de alternativa é a segunda falha mais comum; decorativas com texto poluem a leitura.
17. **DEVE** dar nome único a itens repetidos em coleções quando o contexto não bastar ("excluir pedido 123", não "excluir" repetido sem contexto programático). Porque: TA lista controles fora do contexto visual.

### Teclado e foco

18. **DEVE** tornar toda funcionalidade operável só por teclado, sem armadilha: o foco entra e sai de qualquer componente por teclado. Porque: é base do uso por pessoas com deficiência motora, usuários de TA e de qualquer dispositivo sem ponteiro.
19. **DEVE** manter ordem de foco igual à ordem lógica de leitura, obtida pela ordem da estrutura (nunca por valores positivos de índice de tabulação). Porque: reordenar por índice positivo gera ordem frágil e inesperada.
20. **DEVE** exibir indicador de foco visível, com contraste mínimo de 3:1 contra o fundo e contra o estado sem foco, e que não seja coberto por barras fixas ou sobreposições. Porque: sem foco visível o usuário de teclado se perde (critérios de foco visível e foco não obscurecido).
21. **DEVE** implementar widgets compostos (abas, menus, listas selecionáveis, árvores, grades, grupos de opções) com **uma única parada de tabulação** e navegação interna por setas, usando uma de duas técnicas: foco que "roda" entre os itens (um item com índice 0, demais com -1) ou foco permanente no contêiner com referência ao item ativo. Porque: é o padrão esperado, evita dezenas de paradas de tabulação.
22. **DEVE** sincronizar ponteiro e teclado: clique/toque num item atualiza o item ativo da mesma forma que as setas. Porque: divergência causa estado de foco incoerente.
23. **DEVE** garantir que todo elemento que recebe foco programático seja focável (índice -1 em elemento estático) e que o foco nunca caia no corpo do documento após remover o elemento focado. Porque: foco perdido reinicia a navegação do topo da página.
24. **DEVERIA** usar o estado "desabilitado por atributo de acessibilidade" (que mantém o elemento focável) quando o controle precisa ser descoberto por TA; usar desabilitação nativa quando o controle deve sair da tabulação. Porque: o nativo remove o elemento da ordem de foco e da descoberta.
25. **DEVE** prover alternativa de clique/toque simples para qualquer interação por arrastar ou gesto de caminho. Porque: critério de movimentos de arrastar e usuários com tremor, voz ou chave.
26. **DEVE** garantir atalhos de tecla única desativáveis, remapeáveis ou ativos só com foco no componente. Porque: atalhos globais colidem com comandos de voz e de TA.

### Modais e sobreposições

27. **DEVE** em diálogo modal: ao abrir, mover o foco para dentro (primeiro controle focável; elemento estático de título/introdução se o conteúdo for longo; o controle menos destrutivo em ações irreversíveis); confinar Tab e Shift+Tab ao diálogo em ciclo; fechar com Escape; ao fechar, devolver o foco ao elemento que o abriu (ou a um destino lógico se ele não existir mais). Porque: é o contrato do padrão de diálogo modal.
28. **DEVE** tornar o conteúdo fora do diálogo inerte (não focável, não lido, sem cliques) enquanto ele estiver aberto, preferindo o mecanismo nativo de inércia/diálogo da plataforma a armadilhas de foco manuais. Porque: confinar só o Tab não impede navegação por leitor de tela fora do diálogo.
29. **DEVE** dar ao diálogo papel, nome acessível (referência a título visível) e botão de fechar na ordem de tabulação. Porque: sem nome, o diálogo abre "mudo".
30. **DEVE** tratar menus de ações, listas suspensas e seletores com o padrão de teclado correspondente (setas, Home/End, Escape, tipo-ao-digitar quando aplicável) e devolver o foco ao botão disparador ao fechar. Porque: mesmo motivo do modal.
31. **EVITAR** dicas flutuantes com conteúdo interativo ou essencial. Porque: devem aparecer em foco e em hover, ser dispensáveis, persistentes enquanto houver foco/hover e nunca conter ações; informação essencial deve ser texto permanentemente visível. Para informação sob demanda, usar um botão que revela texto e anuncia o resultado por região anunciada.

### Navegação sem recarga e conteúdo dinâmico

32. **DEVE** em navegação de rota no cliente: atualizar o título do documento, mover o foco para um ponto estável do novo conteúdo (o cabeçalho principal da nova vista, tornado focável por programação) ou para um controle visível de "pular", e anunciar a mudança de página. Porque: sem recarga, a TA não percebe que a vista mudou e o foco fica em elemento que sumiu.
33. **DEVE** restaurar a posição de foco/rolagem ao voltar no histórico de forma coerente com o esperado do navegador. Porque: preservar o contrato do botão voltar é parte da operabilidade.
34. **DEVE** marcar o item de navegação atual com o estado "atual". Porque: o destaque visual não chega à TA.
35. **DEVE** anunciar mensagens de status (resultado de busca, item adicionado, salvo, erro assíncrono, progresso) por regiões anunciadas **sem mover o foco**: região educada (status) para informação, assertiva (alerta) só para erros urgentes. Porque: critério de mensagens de status; foco movido sem necessidade desorienta.
36. **DEVE** criar a região anunciada vazia e presente na marcação inicial, e só depois alterar seu conteúdo (com atraso curto se criada por script). Porque: regiões inseridas já preenchidas costumam não ser anunciadas; a exceção costuma ser o papel de alerta, e mesmo assim varia.
37. **DEVERIA** manter poucas regiões anunciadas, texto simples, e anunciar só o que importa (não cada quadro de carrossel ou cada tecla). Porque: anunciar tudo torna a TA inutilizável.
38. **DEVE** mover o foco (não apenas anunciar) quando o novo conteúdo exige ação (diálogo de confirmação, sessão expirando). Porque: mensagens que exigem resposta precisam ser alcançáveis pelo teclado.
39. **DEVE** em estados de carregamento, sinalizar "ocupado" e anunciar a conclusão; ao substituir conteúdo, não destruir o elemento que tem foco sem reposicioná-lo. Porque: o foco some e o usuário fica sem referência.
40. **DEVE** dar ao usuário controle sobre conteúdo que se move, pisca ou atualiza sozinho (pausar, parar, ocultar), limitar flashes a até três por segundo e estender/avisar limites de tempo. Porque: critérios de tempo, pausa e crises fotossensíveis.

### Formulários, erros e mídia

41. **DEVE** associar rótulo visível e persistente a cada campo; agrupar opções relacionadas (rádios, caixas) com grupo nomeado pela pergunta; marcar obrigatoriedade em texto, não só por cor ou símbolo. Porque: rótulos e instruções são critério de nível A; placeholder não substitui rótulo. Ver [formulários](./09-formularios-e-entrada-de-dados.md).
42. **DEVE** identificar erros em texto, vinculados ao campo (descrição acessível e estado "inválido"), dizendo o que está errado e como corrigir, e, ao enviar com erros, mover o foco para um resumo de erros com links para os campos ou para o primeiro campo inválido. Porque: erro só em cor ou longe do campo é invisível a TA.
43. **DEVE** declarar a finalidade dos campos de dados pessoais (autopreenchimento) e **EVITAR** pedir de novo informação já fornecida na mesma sessão. Porque: critérios de identificar finalidade de entrada e de entrada redundante reduzem carga cognitiva e motora.
44. **DEVE** em autenticação, permitir gerenciadores de credenciais e colagem, sem exigir teste cognitivo (memorizar, transcrever, resolver quebra-cabeça) sem alternativa. Porque: critério de autenticação acessível.
45. **DEVE** prover legendas sincronizadas e transcrição para áudio e vídeo com fala, descrição de áudio ou alternativa para informação só visual de vídeo, controles de mídia acessíveis por teclado e **EVITAR** reprodução automática com som. Porque: critérios de mídia temporal.
46. **DEVE** manter tabelas de dados com cabeçalhos associados (e legenda), e gráficos com alternativa textual ou tabela de dados. Porque: sem isso a TA lê células soltas.

### Visual: contraste, tamanho, movimento

47. **DEVE** garantir contraste de texto de pelo menos 4,5:1 (3:1 para texto grande: cerca de 18 pt ou 14 pt em negrito) e de 3:1 para componentes de interface e objetos gráficos necessários (bordas de campo, ícones, indicador de foco, estados). Porque: contraste insuficiente é de longe a falha mais frequente em auditorias em larga escala; AAA pede 7:1.
48. **DEVE** definir contraste e estados nos **tokens** do sistema de design, com pares de cor validados por teste automático, em todos os temas (claro, escuro, alto contraste). Porque: corrigir uma vez na origem evita regressão por tela. Ver [sistemas de design](./03-sistemas-de-design-e-bibliotecas-de-componentes.md).
49. **EVITAR** transmitir informação apenas por cor; **DEVE** somar texto, forma, ícone ou padrão. Porque: daltonismo e telas monocromáticas.
50. **DEVE** permitir texto 200% maior sem perda de conteúdo ou função, reflow sem rolagem em duas dimensões para largura equivalente a 320 px CSS (zoom de 400%), e espaçamento de texto ajustável pelo usuário (linha 1,5x, parágrafo 2x, letras 0,12x, palavras 0,16x) sem sobreposição. Porque: ampliação é a adaptação mais usada por baixa visão. Usar unidades relativas e layout fluido; **EVITAR** bloquear zoom.
51. **DEVE** respeitar a preferência do sistema por menos movimento: remover, reduzir ou substituir (por esmaecimento) animações de deslocamento, escala, rotação, paralaxe e rolagem automática de grandes áreas, mantendo feedback essencial. Porque: gatilho de distúrbios vestibulares; reduzir não significa eliminar toda animação.
52. **DEVERIA** respeitar também as preferências de contraste aumentado, redução de transparência, tema e cores forçadas. Porque: sistemas oferecem esses sinais e eles evitam telas paralelas "de acessibilidade".
53. **DEVE** usar alvos de ponteiro de pelo menos 24 x 24 px CSS na web (nível AA) e, em toque, preferir alvos maiores (referências de plataformas móveis: 44 a 48 unidades de densidade, com espaçamento entre alvos); exceções: alvos em texto corrido, espaçamento suficiente, equivalente disponível ou controle do navegador. Porque: motricidade e precisão variam; alvo pequeno é erro de toque. Pela lei de Fitts, dimensionar o alvo e o espaçamento (tamanho acompanha o rótulo clicável inteiro; alvos pequenos e colados favorecem erro) e posicionar perto da atenção do usuário os controles usados em sequência (confirmar junto do último campo). A vantagem de borda de tela (tamanho efetivamente infinito) vale para ponteiro de mouse, não para toque: em toque, alvos de borda foram mais lentos em estudo citado pelo NN/g.
54. **DEVE** exibir conteúdo que aparece por hover/foco de forma dispensável, persistente e alcançável pelo ponteiro. Porque: critério de conteúdo em hover ou foco.

### Componentes e sistema de design

55. **DEVE** embutir a acessibilidade no componente do sistema de design (papel, nome obrigatório por propriedade, teclado, foco, estados, contraste, alvo mínimo, movimento reduzido), de modo que consumir o componente sem conhecer a norma já resulte conforme. Porque: acessibilidade por consumo é a única que escala.
56. **DEVE** tornar propriedades de nome/rótulo **obrigatórias** na API de componentes sem texto visível (botão só com ícone, campo sem rótulo visível) e falhar em desenvolvimento quando ausentes. Porque: o erro passa a ser de compilação/teste, não de auditoria.
57. **DEVE** documentar em cada componente o contrato de teclado, o modelo de foco, o que é anunciado e quais combinações são proibidas. Porque: é o insumo do teste e da revisão.
58. **EVITAR** componentes customizados quando um nativo atende; ao customizar, **DEVE** partir do padrão publicado de referência para o widget e testar com TA reais. Porque: reimplementação de teclado e foco é fonte recorrente de defeitos.
59. **DEVE** encapsular em um único ponto a lógica compartilhada de acessibilidade (gerência de foco, região anunciada, inércia de modal, armadilhas de teclado), e não replicá-la por tela. Porque: uma correção atinge todos os usos.

### Móvel nativo

60. **DEVE** expor em cada componente nativo rótulo, papel, estado/valor e, quando a ação não for óbvia, rótulo de ação ("abrir menu de contexto" em vez de "toque longo"). Porque: a TA anuncia ações genéricas que não dizem o efeito.
61. **DEVE** agrupar elementos relacionados em um único nó acessível (avatar, nome e data de um item) tornando interativo apenas o contêiner, com descrição curta e sem concatenar manualmente o texto dos filhos. Porque: reduz passos de navegação; descrição concatenada diverge do texto visível quando ele muda.
62. **DEVE** marcar cabeçalhos de seção e dar título único a painéis/telas com comportamento de janela (folhas, painéis laterais). Porque: navegação por cabeçalhos e anúncio de troca de painel; títulos genéricos repetidos causam comportamento imprevisível.
63. **DEVE** expor **ações de acessibilidade customizadas** para todo gesto (deslizar para excluir, arrastar para reordenar, toque longo). Porque: usuários de TA e de chaves não executam gestos arbitrários.
64. **DEVE** suportar escala de texto do sistema (tamanhos dinâmicos) até os maiores níveis de acessibilidade, com layouts que quebram linha e crescem em vez de truncar; usar unidades escaláveis para espaçamentos dependentes de texto. Porque: usuários de baixa visão ampliam o texto no sistema, não no aplicativo.
65. **DEVE** respeitar as configurações do sistema de menos movimento, contraste, negrito, inversão e orientação; **EVITAR** travar orientação. Porque: o sistema é a fonte de verdade das preferências.
66. **DEVE** gerenciar foco de TA ao abrir/fechar folhas, ao navegar entre telas e ao atualizar conteúdo, com anúncios de status programáticos quando algo muda sem foco. Porque: equivalente móvel de foco e regiões anunciadas.
67. **DEVERIA** priorizar componentes nativos do sistema de UI sobre desenho customizado; ao desenhar do zero, **DEVE** declarar semântica manualmente. Porque: componentes nativos já trazem semântica; desenho livre não tem nenhuma.
68. **DEVE** em webviews e interface híbrida, validar o comportamento de foco e TA na ponte entre o contêiner nativo e o conteúdo web. Porque: cada camada tem seu próprio modelo de foco e é fonte frequente de armadilhas.

### Testes, auditoria e regressão

69. **DEVE** combinar quatro camadas: (a) análise estática de código/lint de acessibilidade no editor e na integração contínua; (b) testes automatizados de regras sobre componentes e páginas renderizadas, como portão de pipeline; (c) verificação manual por teclado e leitor de tela nos fluxos críticos; (d) teste com usuários que usam TA. Porque: nenhuma camada sozinha basta.
70. **DEVE** tratar testes automáticos como **piso**, nunca como prova de conformidade. Porque: auditoria de ferramentas sobre barreiras plantadas mostrou que a melhor detectou perto de 40% de forma conclusiva e muitas ficaram entre 17% e 30%; estimativas de mercado variam, mas ficam bem abaixo da metade dos critérios.
71. **DEVE** saber o que a automação detecta bem (contraste calculável, falta de nome, de alternativa, de rótulo, idioma ausente, identificadores duplicados em referências, papéis inválidos) e o que exige humano (qualidade do nome e do texto alternativo, ordem lógica de foco, foco após mudança de vista, uso adequado de papel, clareza de erros, compreensão, tempo, comportamento real em TA). Porque: define onde gastar esforço manual.
72. **DEVE** executar a verificação manual mínima por release nos fluxos críticos: percorrer só com teclado (ordem, foco visível, sem armadilha, modais), ampliar texto a 200% e zoom a 400%, ativar menos movimento e alto contraste, e ouvir o fluxo com ao menos um par leitor de tela + navegador por plataforma-alvo. Porque: cobre o que a automação não vê.
73. **DEVE** escolher a matriz de TA a partir de dados de uso atuais (desktop: leitores dominantes com navegadores de maior participação; móvel: o leitor nativo de cada plataforma) e registrar a matriz como decisão. Porque: o suporte a atributos e a anúncios varia entre combinações; a documentação oficial pede teste por combinação antes de produção.
74. **DEVE** conduzir auditoria de conformidade com método definido (amostra representativa de páginas e fluxos, relatório por critério) antes de lançamentos grandes ou de beta público, e revisar após mudanças grandes de design. Porque: é o método usado em regimes e guias de serviços públicos.
75. **DEVE** envolver pessoas com deficiência em pesquisa e teste de usabilidade, inclusive usuários experientes em TA, mantendo recrutamento recorrente. Porque: revela problemas que nenhuma checagem técnica vê (por exemplo, o efeito do foco movido para usuários de ampliação). Ver [produto e UX](../produto-ux-e-processo/).
76. **DEVE** impedir regressão com: testes automatizados de acessibilidade por componente (história/exemplo de cada estado) e por rota crítica no pipeline; falha de build acima de limiar acordado (zero para novos defeitos, orçamento decrescente para o legado); testes de interação de teclado e foco em código (ordem de tabulação, foco ao abrir/fechar modal, anúncio de regiões); revisão de acessibilidade em pull request via checklist; e acompanhamento de métrica de defeitos abertos por gravidade. Porque: sem portão, qualquer refatoração reintroduz defeitos.
77. **DEVE** classificar defeitos de acessibilidade por gravidade (bloqueia tarefa, degrada, cosmético) e tratar bloqueadores como defeitos de produção com prazo. Porque: sem prioridade, o passivo cresce.
78. **DEVERIA** monitorar em produção indicadores de acessibilidade dos fluxos (varredura periódica automatizada das páginas públicas, relatório de erros por preferências ativas) e manter canal de feedback. Porque: conteúdo editorial e integrações de terceiros introduzem defeitos fora do código próprio.
79. **DEVE** exigir conformidade de código e conteúdo de terceiros (bibliotecas, incorporações, widgets de chat, pagamentos) por requisito de aquisição e teste de aceite. Porque: o produto responde pela experiência inteira.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Existe elemento nativo para o papel | Use-o e estilize | Construa componente customizado seguindo o padrão publicado do widget |
| Componente é só ícone ou sem texto visível | Nome obrigatório por propriedade de API | Use o texto visível como nome |
| Há rótulo visível para o controle | Referencie-o como nome | Use rótulo oculto por atributo |
| Widget com vários itens (abas, menu, lista, grade) | Uma parada de tabulação; setas internas | Itens independentes na tabulação normal |
| Lista longa/virtual ou combinação com campo de texto onde o foco precisa ficar no campo | Foco permanente no contêiner com referência ao item ativo | Foco que roda entre itens (mais simples e rola sozinho) |
| Conteúdo abre sobre a página e bloqueia o resto | Diálogo modal: foco dentro, inércia no fundo, retorno ao disparador | Painel não modal sem confinar foco |
| Mensagem informativa sem ação | Região educada, foco intocado | Se exige ação, mover foco para diálogo |
| Erro urgente que interrompe a tarefa | Região assertiva/alerta | Região educada |
| Mudança de rota sem recarga | Título atualizado + foco no cabeçalho da nova vista (ou "pular") + anúncio da página | Recarga completa nativa quando viável |
| Atualização parcial de conteúdo sem mudança de contexto | Região anunciada, foco fica | Foco no novo bloco apenas se ele for o próximo passo |
| Dica sobre ícone sem texto | Dica em hover e foco, dispensável, só texto | Texto visível permanente |
| Informação sob demanda | Botão que revela texto e anuncia | Texto permanentemente visível |
| Gesto de arrastar/deslizar | Alternativa por botão ou ação de acessibilidade | Não aplicável: gesto nunca é a única via |
| Interface densa em desktop | Alvo >= 24 px CSS ou espaçamento suficiente | Aumentar alvo; em toque, 44 a 48 unidades |
| Animação de deslocamento/escala/paralaxe | Versão reduzida (esmaecer) sob preferência de menos movimento | Remover se não for essencial |
| Desabilitar controle | Nativo se deve sair da tabulação | Atributo que mantém foco se precisa ser descoberto |
| Novo critério de AA da versão mais recente da norma | Adotar como meta (inclui alvos, foco não obscurecido, arrastar, autenticação) | Se a lei referencia versão anterior, cumprir a legal e planejar a nova |
| Cliente móvel nativo com gestos customizados | Ações de acessibilidade para cada gesto | Componente de sistema |
| Fluxo crítico (cadastro, pagamento, autenticação) | Teste manual com leitor de tela + usuários com deficiência | Automação + checklist para fluxos secundários |

> Nota (posição minoritária): parte dos especialistas defende **nenhum atributo ARIA sem teste em TA** e, em uso de diálogo, o elemento nativo de diálogo em vez de armadilhas de foco manuais; outra parte mantém o padrão de armadilha com Tab e Shift+Tab como especificado no guia de padrões. A posição dominante (adotada aqui): preferir nativo e inércia do fundo; cair no padrão manual só se a plataforma-alvo não suportar. Sobre foco ao mudar de rota, o guia mais citado aceita foco no cabeçalho ou em um controle de "pular"; um estudo com usuários mostrou que cabeçalho funcionou melhor para leitores de tela, mas gerou leitura duplicada em alguma TA; testar na matriz escolhida.

> Nota (alvo de toque): o mínimo AA da norma web (24 x 24 px CSS) é menor que as recomendações de plataformas móveis (48 unidades de densidade em um guia consultado; um segundo guia de plataforma recomenda 44, valor citado por conhecimento consolidado, não verificado em página aberta). Adote o maior valor da plataforma de entrega.

## Checklist

**Ao planejar**

- [ ] Nível-alvo, versão da norma, escopo e regime legal aplicável registrados como requisito (e decisão arquitetural).
- [ ] Matriz de TA e navegadores/plataformas definida com base em dados de uso.
- [ ] Sistema de design com componentes já conformes e propriedades de nome obrigatórias.
- [ ] Padrão de foco definido para: modais, menus, navegação de rota, mensagens de status, erros de formulário.
- [ ] Tokens de cor com pares de contraste validados em todos os temas.
- [ ] Estratégia de teste em quatro camadas e portão de CI definidos, com orçamento para legado.
- [ ] Plano de teste com usuários que usam TA.
- [ ] Gestos e interações só por ponteiro identificados, com alternativa prevista.
- [ ] Requisitos de acessibilidade em contratos com terceiros.

**Ao revisar**

- [ ] Todo controle tem nome acessível, papel e estado corretos (nenhum botão/link/campo vazio).
- [ ] Nome contém o texto visível; nenhum placeholder/dica flutuante como único rótulo.
- [ ] Percorrer só com teclado: ordem lógica, foco sempre visível e não obscurecido, sem armadilha, sem foco perdido no corpo da página.
- [ ] Modais: foco dentro ao abrir, ciclo de Tab, Escape fecha, foco volta ao disparador, fundo inerte, nome do diálogo.
- [ ] Mudança de rota: título, foco e anúncio tratados.
- [ ] Regiões anunciadas presentes antes da mudança; sem anúncio excessivo; foco não movido por mensagens informativas.
- [ ] Erros em texto, associados ao campo, com resumo e foco coerente.
- [ ] Contraste 4,5:1 / 3:1 (texto, componentes, foco) verificado; informação não só por cor.
- [ ] Texto a 200%, reflow a 320 px CSS, espaçamento de texto ajustável sem perda.
- [ ] Menos movimento e alto contraste respeitados.
- [ ] Alvos >= 24 px CSS (ou valor da plataforma móvel); alternativa a arrastar.
- [ ] Idioma declarado, cabeçalhos coerentes, regiões de referência, mecanismo de pular.
- [ ] Mídia com legendas/transcrição; sem som automático; pausa para conteúdo em movimento.
- [ ] Teste automatizado passa e foi complementado por teste manual com leitor de tela nos fluxos críticos.
- [ ] Móvel: rótulos, papéis, estados, ações customizadas para gestos, agrupamento, cabeçalhos, títulos de painel, texto escalável.
- [ ] Testes de regressão (componente, rota, teclado/foco) cobrem o que foi alterado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Contêiner genérico clicável com papel declarado, sem foco nem tecla | Usar elemento nativo de botão/link; ou implementar foco, Enter/Espaço e estados |
| `outline: none` global sem substituto | Estilo de foco próprio com contraste 3:1, em todos os componentes |
| Índices de tabulação positivos | Reordenar a estrutura; usar 0 e -1 apenas |
| Botão só com ícone sem nome | Nome por propriedade obrigatória; lint/teste falha sem ele |
| Placeholder como rótulo | Rótulo visível associado; placeholder só como exemplo |
| Rótulo oculto diferente do texto visível | Nome contém o texto visível ("rótulo na marcação") |
| Muitos atributos de acessibilidade sobrescrevendo semântica nativa | Remover, usar nativo; regra: sem atributo é melhor que atributo errado |
| Modal que só confina Tab; fundo ainda lido pelo leitor | Tornar fundo inerte; foco dentro e retorno ao disparador |
| Foco permanece em botão que desapareceu | Mover foco explicitamente para destino lógico |
| Navegação de rota sem foco, título nem anúncio | Padrão de rota acessível no roteador compartilhado |
| Mensagem de sucesso/erro injetada em região recém-criada | Região presente e vazia no carregamento |
| Alerta assertivo para tudo | Educada por padrão; assertiva só para urgente |
| Foco movido para toda mensagem de status | Região anunciada; foco só quando há ação exigida |
| Dica flutuante só ao hover, com conteúdo essencial | Texto visível; toggle por clique para informação sob demanda |
| Erro de formulário só em vermelho abaixo da tela | Texto, associação ao campo, resumo com foco |
| Gesto de deslizar sem alternativa | Botão ou ação de acessibilidade equivalente |
| Zoom/escala de texto bloqueados | Remover bloqueio; layout fluido, unidades relativas |
| Animações ignoram menos movimento | Consulta à preferência; versão esmaecida |
| Seção "versão acessível" separada | Interface única conforme; versão paralela envelhece e exclui |
| Overlay/plugin que "conserta" acessibilidade automaticamente | Corrigir na origem; overlays não substituem estrutura e interferem na TA |
| Só ferramenta automática "verde" como aceite | Camadas manual e com usuários; automação é piso |
| Auditoria única no fim do projeto | Verificação contínua e portão de CI |
| Acessibilidade tratada como tarefa do QA | Responsabilidade do design, do componente e do desenvolvimento, com QA verificando |
| Componente de terceiro integrado sem teste | Teste de aceite de acessibilidade e plano de contorno |
| Contraste definido por tela e não por token | Tokens com par validado |
| Carrossel que anuncia cada slide ou avança sozinho | Controles de pausa; anúncio apenas por ação |
| Troca de idioma sem marcar trecho | Marcar idioma do trecho |

## Exemplo agnóstico

Pseudocódigo de contratos em um sistema de design (sem sintaxe de framework):

```text
componente Botao(props):
  exige: props.nomeAcessivel OU props.textoVisivel      # falha em dev se faltar
  elemento = ELEMENTO_NATIVO_BOTAO
  se props.textoVisivel: nome = textoVisivel
  senão:               nome = props.nomeAcessivel
  tamanhoMinimo = max(24 px CSS, tamanhoDoToqueDaPlataforma)
  estados: pressionado, desabilitado, ocupado → refletidos na árvore
  foco: indicador visível, contraste >= 3:1, nunca obscurecido

componente DialogoModal(props):
  papel = dialogo ; nome = referencia(props.tituloId)
  aoAbrir:
    disparador = elementoComFoco()
    tornarInerte(restoDoDocumento)
    focar(primeiroControleFocavel OU props.tituloFocavel)
      # ação irreversível → focar o controle menos destrutivo
  aoTeclar(Tab, ultimo)    → focar(primeiro)
  aoTeclar(Shift+Tab, primeiro) → focar(ultimo)
  aoTeclar(Escape)         → fechar()
  aoFechar:
    removerInercia(restoDoDocumento)
    se existe(disparador): focar(disparador) senão focar(destinoLogico)

regiao Anunciada:                       # existe no HTML inicial, vazia
  papel = status ; educada
  anunciar(texto): limpar(); aguardar(tick); definir(texto)   # sem mover o foco

roteador.aoMudarDeRota(novaRota):
  documento.titulo = novaRota.titulo
  carregar(novaRota.vista)
  focar(vista.cabecalhoPrincipal)       # tornado focável por programação
  Anunciada.anunciar("Página " + novaRota.titulo)
  menuDeNavegacao.marcarAtual(novaRota)

pipeline de CI:
  1. lint de acessibilidade no código
  2. teste de regras automatizado por componente (todos os estados) e por rota crítica
  3. testes de interação: ordem de tabulação, foco ao abrir/fechar modal, região anunciada
  4. orçamento de defeitos: novos = 0 ; legado decrescente
  release: roteiro manual (teclado, 200% texto, 400% zoom, menos movimento, leitor de tela)
```

Widget composto com foco que roda entre itens:

```text
grupoAbas.inicializar():
  itens[0].indiceTab = 0 ; demais = -1
aoTeclar(SetaDireita):
  atual.indiceTab = -1
  proximo = itens[(i+1) % n] ; proximo.indiceTab = 0 ; focar(proximo) ; selecionar(proximo)
aoClicar(item): mesma rotina (ponteiro e teclado sincronizados)
Tab fora do grupo: sai; ao voltar, entra no item com indiceTab = 0
```

## Referências

**Livros**

- Heydon Pickering, *Inclusive Components* (site oficial com os componentes do livro: notificações, dicas flutuantes e botões reveladores, menus, abas, tabelas, seções recolhíveis, alternador de tema, cartões) — https://inclusive-components.design/ — embasa: abordagem de construir componentes acessíveis a partir de semântica nativa, lista de componentes e princípios de região anunciada e dica flutuante.
- Heydon Pickering, *Inclusive Components*, capítulo "Notifications" — https://inclusive-components.design/notifications/ — embasa: região anunciada educada, foco não movido por mensagens informativas, região presente antes do conteúdo, evitar atomic e anunciar tudo.
- Heydon Pickering, *Inclusive Components*, capítulo "Tooltips & Toggletips" — https://inclusive-components.design/tooltips-toggletips/ — embasa: dica flutuante x botão revelador, nome x descrição, informação essencial visível, sem ações em dicas.

**Artigos/papers**

- Nielsen Norman Group, *Fitts's Law and Its Applications in UX* — https://www.nngroup.com/articles/fitts-law/ — embasa: tempo depende de distância e tamanho, efeito de borda em mouse, ausência da vantagem de borda em toque (estudo de Avrahami), alvos sequenciais próximos.
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2* — https://www.w3.org/TR/WCAG22/ — embasa: princípios POUR, níveis A/AA/AAA, novos critérios 2.2, contraste 4,5:1 e 3:1, redimensionamento 200%, reflow 320 px, espaçamento de texto, alvos de 24 px, mensagens de status, erros, nome-papel-valor, arrastar.
- W3C, *Accessible Name and Description Computation 1.2* — https://www.w3.org/TR/accname-1.2/ — embasa: ordem de precedência do cálculo de nome e descrição, papéis que proíbem nome.
- WebAIM, *The WebAIM Million* — https://webaim.org/projects/million/ — embasa: percentual de páginas com falhas detectáveis (95,9%), falhas mais comuns (contraste, alternativa de imagem, campo sem rótulo, links e botões vazios, idioma), efeito de ARIA na contagem de erros.
- Equipe Gatsby, *User testing accessible client-side routing techniques* — https://www.gatsbyjs.com/blog/2019-07-11-user-testing-accessible-client-routing/ — embasa: foco e anúncio em navegação sem recarga (cabeçalho x wrapper x controle de pular), efeito para ampliação, teclado, voz e chaves.

**Blogs**

- GOV.UK Accessibility Tool Audit (Government Digital Service) — https://alphagov.github.io/accessibility-tool-audit/ — embasa: limites das ferramentas automáticas (13 ferramentas, 142 barreiras plantadas, melhor cobertura conclusiva 40%, necessidade de verificação humana).
- WebAIM, *Screen Reader User Survey #10* — https://webaim.org/projects/screenreadersurvey10/ — embasa: matriz de TA por uso (leitores e navegadores dominantes, leitor móvel, uso de cabeçalhos e regiões de referência).

**Sites/guias de referência**

- Laws of UX, "Fitts's Law" — https://lawsofux.com/fittss-law/ — embasa: enunciado, origem (Paul Fitts, 1954), tamanho, espaçamento e posicionamento de alvos de toque.
- W3C WAI, *ARIA Authoring Practices Guide: Read Me First* — https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/ — embasa: "sem ARIA é melhor que ARIA ruim", papel como promessa, teste por combinação de TA.
- W3C WAI, *APG: Dialog (Modal)* — https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ — embasa: contrato de foco, Tab, Escape, retorno do foco e atributos do diálogo modal.
- W3C WAI, *APG: Developing a Keyboard Interface* — https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/ — embasa: uma parada de tabulação, índice 0/-1, foco que roda, foco no contêiner com item ativo, desabilitado x foco mantido, foco visível.
- W3C WAI, *APG: Providing Accessible Names and Descriptions* — https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/ — embasa: preferir texto visível, nativo, nomes curtos, referência x rótulo, elementos que não aceitam nome.
- W3C WAI, *Evaluating Web Accessibility* — https://www.w3.org/WAI/test-evaluate/ — embasa: avaliação preliminar e de conformidade, limites de ferramentas, envolvimento de usuários, avaliação contínua.
- W3C WAI, *Web Accessibility Laws & Policies* — https://www.w3.org/WAI/policies/ — embasa: regimes legais como exemplo e versões da norma referenciadas, perfis derivados, ressalva de não ser aconselhamento jurídico.
- MDN Web Docs, *ARIA live regions* — https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions — embasa: polite x assertive, status e alert, região existente antes da mudança, atomic, relevant, variação entre TA.
- MDN Web Docs, *prefers-reduced-motion* — https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion — embasa: remover, reduzir ou substituir movimento; gatilhos vestibulares.
- GOV.UK Service Manual, *Testing for accessibility* — https://www.gov.uk/service-manual/helping-people-to-use-your-service/testing-for-accessibility — embasa: automatizado + manual + TA + auditoria antes do beta + teste com pessoas com deficiência.
- Android Developers, *Principles for improving app accessibility* — https://developer.android.com/guide/topics/ui/accessibility/principles — embasa: rótulos, agrupamento, cabeçalhos, título de painel, ações customizadas, semântica de componentes customizados, cues além da cor, mídia.
- Google Accessibility Help (Android), tamanho de alvo de toque — https://support.google.com/accessibility/android/answer/7101858 — embasa: alvo mínimo de 48 unidades com 8 de espaçamento.
