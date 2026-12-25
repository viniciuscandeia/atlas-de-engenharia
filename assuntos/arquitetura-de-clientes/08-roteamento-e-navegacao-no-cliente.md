---
assunto: arquitetura-de-clientes
topico: roteamento-e-navegacao-no-cliente
resumo: "Como projetar navegação como parte da arquitetura: endereço como estado compartilhável, rotas aninhadas, carregamento de dados e código por rota, histórico, foco acessível e, no móvel, pilha, links profundos e restauração de estado."
quando_ler: "ao definir a estrutura de rotas de uma aplicação, ao decidir o que vai no endereço, ao tratar links profundos ou voltar/recarregar, ou ao implementar navegação sem recarga de página"
relacionados: [arquitetura-de-clientes/06-gerencia-de-estado-no-cliente, arquitetura-de-clientes/07-estado-de-servidor-e-busca-de-dados-no-cliente, arquitetura-de-clientes/10-estrategias-de-renderizacao, arquitetura-de-clientes/19-acessibilidade, arquitetura-de-clientes/21-arquiteturas-de-clientes-moveis, arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo, identidade-e-acesso, apis-e-contratos]
---
# Roteamento e navegação no cliente

## Conceitos

**Rota** é o mapeamento entre um endereço (caminho, parâmetros de consulta, fragmento) e uma configuração de tela: quais componentes montar, quais dados carregar, qual código baixar. **Navegação** é a transição entre rotas. Um **roteador** combina três funções: casar endereço com rota, orquestrar o que a rota precisa (dados, código, guardas) e sincronizar com o histórico do ambiente (navegador ou pilha da plataforma).

**Endereço como estado compartilhável.** Na web, o endereço é o único estado que sobrevive a recarregar, ser copiado, ser enviado a outra pessoa, ser favoritado e ser indexado. Tudo que o usuário espera reencontrar ao colar o link pertence ao endereço. O que é efêmero, sensível, volumoso ou específico de uma sessão não pertence.

**Endereços duráveis.** Um endereço é um contrato publicado com terceiros (favoritos, e-mails, buscadores, outros sistemas). Mudar um endereço sem redirecionar quebra esse contrato. Endereços devem identificar o recurso, não a tecnologia, o autor, o status ou a categoria transitória dele.

**Roteamento no servidor vs. no cliente.** No servidor, cada navegação é uma requisição que devolve um documento. No cliente, um roteador intercepta a navegação, atualiza o histórico e troca a parte afetada da interface sem recarregar o documento. A navegação sem recarga troca ganho de fluidez por responsabilidades que o navegador cobria de graça: restaurar rolagem, mover o foco, anunciar a nova página, atualizar o título, tratar cancelamento e voltar. Essas responsabilidades passam a ser da aplicação.

**Rotas aninhadas e leiautes.** A árvore de rotas espelha a árvore de interface: uma rota-pai renderiza um leiaute persistente (cabeçalho, menu lateral) e uma saída onde a rota-filha aparece. Trocar de filha não desmonta o pai, o que preserva estado de interface do leiaute e permite carregar dados de pai e filha em paralelo.

**Carregamento por rota.** A rota é a unidade natural para associar (a) código, via divisão em pedaços carregados sob demanda, e (b) dados, via funções de carga declaradas junto da rota e executadas na navegação, antes ou durante a renderização. Disparar a carga na navegação, e não dentro do componente já renderizado, evita **cachoeiras de rede** (cada requisição só começa depois que a anterior terminou).

**Guardas de rota.** São verificações executadas antes de entrar numa rota (autenticado? tem permissão? formulário sujo?). No cliente elas são **conveniência de experiência**, não controle de acesso: o código do cliente é controlado por quem o executa. A autorização real ocorre no servidor, por recurso e operação (ver [identidade-e-acesso](../identidade-e-acesso/)).

**Histórico.** Cada navegação pode **empilhar** uma entrada (voltar retorna a ela) ou **substituir** a atual (voltar pula). A pilha do navegador é linear e compartilhada por toda a aba; as plataformas móveis usam uma **pilha de destinos** por tarefa, com a tela inicial fixa na base e semântica própria de voltar e de "subir" na hierarquia.

**Móvel.** A navegação é um grafo de destinos declarado, com argumentos tipados, uma pilha de retorno e pontos de entrada externos (**links profundos**: de notificações, de outros aplicativos, de endereços web verificados). O sistema pode encerrar o processo do aplicativo em segundo plano; ao retornar, o usuário espera ver a mesma tela, o que exige **restauração de estado** a partir de um conjunto mínimo de dados salvos.

## Regras

1. **DEVE** tratar o endereço como parte do modelo de estado da aplicação, com dono explícito: tela, filtros, ordenação, página, aba ativa, identificador do recurso e termo de busca compartilháveis vivem no endereço. Porque: é o único estado que sobrevive a recarregar, compartilhar e favoritar.
2. **DEVE** manter fora do endereço dados sensíveis (credenciais, tokens, documentos pessoais, dados de saúde ou financeiros), estado volumoso, rascunhos de formulário e estado puramente visual (menu aberto, foco, posição de arrasto). Porque: endereços vazam em históricos, registros de acesso, cabeçalhos de origem e ferramentas de análise, e têm limite de tamanho.
3. **DEVE** tratar o endereço como entrada não confiável: validar e converter cada parâmetro (tipo, faixa, lista fechada de valores) e ter valor padrão para ausente ou inválido. Porque: qualquer pessoa pode editar ou forjar o endereço, inclusive para exercer navegação a destinos externos.
4. **DEVE** ter uma única fonte da verdade para cada fatia de estado: se o filtro está no endereço, o componente lê dele e escreve nele, sem cópia paralela em estado local que possa divergir. Porque: duas fontes geram telas que contradizem o endereço.
5. **DEVE** usar âncoras reais (elemento de link com destino) para navegação entre rotas, e botões apenas para ações. Porque: preserva abrir em nova aba, copiar link, prefetch, leitores de tela e funcionamento sem o roteador.
6. **DEVE** preservar o comportamento esperado do navegador na navegação sem recarga: voltar e avançar funcionam, recarregar reconstrói a mesma tela a partir do endereço, abrir em nova aba funciona, cancelar uma navegação em andamento não deixa estado pela metade. Porque: o usuário julga a aplicação pelo comportamento do navegador, não pela arquitetura.
7. **DEVE** escolher empilhar ou substituir conscientemente: empilhar quando a mudança representa um novo "lugar" (outra tela, outro recurso); substituir em ajustes finos contínuos (digitação em busca, passos de um assistente já concluído, redirecionamentos). Porque: empilhar cada tecla ou cada redirecionamento torna voltar inutilizável ou cria laços de voltar.
8. **DEVE** tratar a rota inicial: o primeiro carregamento não dispara evento de navegação em todos os ambientes, então a inicialização deve resolver o endereço atual de forma explícita. Porque: sem isso a primeira tela fica vazia ou usa estado padrão em vez do endereço.
9. **DEVE** associar código e dados à rota e iniciar os dois em paralelo na navegação, a partir da definição da rota, e não depois da montagem do componente. Porque: carregar código, depois montar, depois buscar dados cria cachoeira com latência somada.
10. **DEVE** dividir o código por rota (pedaços carregados sob demanda) mantendo no pacote inicial apenas a rota de entrada e o roteador. Porque: reduz o custo de carga inicial sem mudar a experiência.
11. **DEVERIA** carregar dados de rotas-pai e rotas-filha em paralelo e só serializar quando um dado realmente depende do resultado de outro, deixando essa dependência explícita. Porque: aninhamento sem cuidado transforma a árvore de rotas em cadeia de requisições.
12. **DEVERIA** antecipar carga (prefetch) em sinal de intenção (foco ou passagem sobre o link, entrada do link na área visível) para rotas prováveis, respeitando economia de dados e conexão lenta. Porque: transforma latência percebida em zero na maioria das navegações, ao custo de banda que precisa ser limitada.
13. **DEVE** definir estado de transição explícito: indicador de navegação pendente global (mantém a tela atual visível) e estados de carga por região (esqueleto) para dados lentos, mais uma rota de erro por nível da árvore e uma rota de "não encontrado". Porque: evita tela em branco, piscadas e erros que derrubam o leiaute inteiro. Ver [estados de interface e resiliência à rede](./14-estados-de-interface-e-resiliencia-a-rede.md).
14. **DEVE** tratar guardas de rota como conveniência: redirecionar para entrada ou mostrar tela de acesso negado melhora a experiência, mas toda operação e todo dado continuam protegidos no servidor. Porque: ocultar ou bloquear rota no cliente não impede quem chama a API diretamente. Ver [identidade-e-acesso](../identidade-e-acesso/).
15. **DEVERIA** executar guardas antes de montar a tela e antes de iniciar cargas caras, e preservar o destino original (para retornar após login) sem aceitar destino de redirecionamento externo ao domínio da aplicação. Porque: evita flash de conteúdo restrito, trabalho desperdiçado e redirecionamento aberto.
16. **DEVE** restaurar a rolagem de forma coerente: ao voltar ou avançar, retornar à posição anterior (aguardando o conteúdo existir); ao navegar para frente, ir ao topo ou ao âncora do fragmento. Porque: é o comportamento que o navegador oferece em documentos e que usuários esperam.
17. **DEVE** mover o foco programaticamente a cada navegação sem recarga (exceto no carregamento inicial), normalmente para o título principal da nova tela ou para o contêiner principal, e atualizar o título do documento por rota. Porque: sem recarga, o foco permanece no link clicado e leitores de tela não percebem a troca de página. Ver [acessibilidade](./19-acessibilidade.md).
18. **DEVERIA** complementar o foco com anúncio em região viva educada quando a carga for demorada ("carregando", "página X carregada") e nunca anunciar cada pequena mudança da tela. Porque: alterar o título isoladamente não é anunciado de forma confiável, e excesso de anúncios atrapalha.
19. **DEVE** marcar o item de navegação ativo de forma semântica (atributo de página atual), não apenas por classe visual. Porque: tecnologias assistivas dependem da semântica.
20. **DEVE** manter endereços estáveis: ao renomear ou mover rota, manter redirecionamento permanente do endereço antigo; não incluir no endereço autor, status, categoria mutável, extensão de formato ou tecnologia de implementação. Porque: endereços são contratos de longo prazo com favoritos, buscadores e outros sistemas.
21. **EVITAR** representar estado do endereço como objeto serializado opaco (por exemplo, JSON codificado em um único parâmetro). Porque: dificulta leitura, depuração, compatibilidade e compartilhamento; prefira parâmetros nomeados e planos.
22. **EVITAR** lógica de roteamento espalhada em componentes (comparações manuais de caminho, concatenação de strings de endereço). Porque: gera endereços inconsistentes; centralize em uma tabela de rotas e em construtores de endereço tipados.
23. **EVITAR** modais que mudam o endereço sem entrada de histórico (ou o contrário) sem decisão consciente: se o modal é um "lugar" compartilhável (detalhe de item), deve ter endereço e entrada de histórico; se é uma confirmação efêmera, não. Porque: voltar deve fechar o modal quando ele é um lugar e não deve navegar para fora quando ele é efêmero.

### Móvel

24. **DEVE** definir um destino inicial fixo, que é a base da pilha de retorno e a última tela vista antes de sair do aplicativo; telas condicionais (login, configuração inicial) não são destino inicial. Porque: dá previsibilidade ao voltar e à saída.
25. **DEVE** modelar a navegação como pilha de destinos: avançar empilha, voltar desempilha apenas o topo, e navegar entre abas de nível superior preserva a pilha de cada aba conforme o padrão da plataforma. Porque: é o modelo mental do usuário nas plataformas móveis.
26. **DEVE** passar entre telas apenas identificadores e argumentos pequenos e tipados (identificador do recurso, não o objeto inteiro) e recarregar o recurso no destino a partir da fonte de dados. Porque: argumentos grandes não sobrevivem à restauração de estado e criam cópias desatualizadas.
27. **DEVE** tratar links profundos como entrada externa e não confiável: validar o esquema, o domínio e cada argumento, exigir autorização real no servidor, e nunca executar ação destrutiva ou de pagamento apenas pela abertura do link. Porque: qualquer aplicativo ou página pode disparar o link.
28. **DEVE** montar uma pilha de retorno sintética para o link profundo (destino inicial mais ancestrais do destino no grafo) para que voltar e "subir" se comportem como numa navegação orgânica, substituindo a pilha existente da tarefa. Porque: abrir direto em uma tela de detalhe sem pilha leva o usuário a sair do aplicativo ao voltar.
29. **DEVERIA** preferir links web verificados (associação comprovada entre domínio e aplicativo) a esquemas personalizados para endereços do próprio domínio, com fallback para a versão web quando o aplicativo não está instalado. Porque: esquemas personalizados podem ser reivindicados por outros aplicativos e geram diálogo de escolha.
30. **DEVE** levar o usuário direto ao conteúdo do link profundo, sem telas intermediárias, solicitações ou login forçado quando o conteúdo permitir; quando exigir autenticação, preservar o destino e retomá-lo após o login. Porque: interstitials derrubam a conversão do link e frustram o usuário.
31. **DEVE** restaurar o estado de navegação e de interface após encerramento de processo pelo sistema, salvando o mínimo (pilha de destinos com argumentos, identificadores, posição de rolagem, texto digitado) em armazenamento próprio para estado salvo e recarregando os dados da fonte persistente. Porque: o usuário que volta de outro aplicativo espera a mesma tela, e o estado em memória foi perdido.
32. **DEVE** tratar modais (folhas, diálogos, fluxos de tarefa) como tarefas temporárias com saída explícita (concluir ou cancelar), separadas da pilha principal, e dar-lhes destino próprio no grafo quando precisam ser abertas por link. Porque: modal sem saída clara prende o usuário e confunde o voltar.
33. **DEVE** versionar o contrato de links profundos: manter compatibilidade dos formatos publicados, aceitar argumentos desconhecidos sem falhar, tratar argumento ausente com padrão e redirecionar destino removido para o ancestral mais próximo. Porque: links antigos permanecem em e-mails, notificações e páginas por anos, e versões diferentes do aplicativo coexistem. Ver [convivência com versões antigas em campo](./23-convivencia-com-versoes-antigas-em-campo.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O usuário esperaria reencontrar ou compartilhar a informação ao colar o link (filtro, página, aba, recurso) | Coloque no endereço, como parâmetro nomeado e validado | Mantenha em estado local de componente ou de aplicação |
| O dado é sensível, volumoso ou efêmero | Mantenha fora do endereço; use estado em memória, armazenamento local ou o servidor | Pode ir ao endereço se também for compartilhável e não sensível |
| Identifica o recurso (detalhe de pedido) | Segmento de caminho estável | Parâmetro de consulta para refinamentos opcionais (filtro, ordenação) |
| Mudança contínua de ajuste fino (digitação em busca, deslizar de faixa) | Substitua a entrada de histórico, com debounce | Empilhe quando a mudança representa um novo lugar |
| Há dados e código para a rota | Inicie carga de dados e de código em paralelo na navegação, declarados na rota | Se os dados dependem do código (raro), aceite a dependência e registre-a |
| Rota-filha depende de dado da rota-pai | Carregue em paralelo o que for independente; serialize só a dependência real | Se a dependência for total, considere buscar tudo em um único ponto de agregação no servidor (ver [fronteira entre cliente e back-end](./12-fronteira-entre-cliente-e-back-end.md)) |
| A rota é pesada e rara | Divida o código em pedaço sob demanda | Se é a rota de entrada ou quase sempre visitada, mantenha no pacote inicial |
| Navegação provável e barata de antecipar | Prefetch por intenção (foco, passagem, visibilidade) | Sem prefetch em conexão lenta, economia de dados ou rota cara e improvável |
| Precisa restringir acesso a tela | Guarda no cliente para experiência, mais autorização no servidor por recurso | Nunca só a guarda do cliente |
| Aplicação precisa de conteúdo indexável ou primeiro carregamento rápido | Resolva a rota também no servidor (ver [estratégias de renderização](./10-estrategias-de-renderizacao.md)) | Roteamento apenas no cliente quando for aplicação autenticada sem indexação |
| Escolha da estratégia de gestão do histórico na web | Use a API de navegação do navegador quando disponível (evento central, estado por entrada, promessas de conclusão) e camada de compatibilidade para os demais | Use a API de histórico clássica (empilhar, substituir, evento de volta) com captura manual de cliques em links |
| Modal é um lugar (detalhe, visualização de imagem) | Dê endereço e entrada de histórico; voltar fecha o modal | Modal efêmero (confirmação): sem endereço e sem histórico |
| Link profundo para endereço do próprio domínio no móvel | Link web verificado com fallback para a web | Esquema personalizado só para origens que você controla e sem alternativa verificada |
| Estado de tela a restaurar após encerramento do processo | Salve identificadores e entradas do usuário no estado salvo; recarregue dados da persistência | Para dados grandes ou complexos, persista localmente (ver [persistência local no cliente](./15-persistencia-local-no-cliente.md)) e salve só a chave |
| Rota removida ou renomeada | Redirecionamento permanente do endereço antigo (web) ou para o ancestral mais próximo (móvel) | Nunca devolver erro para endereço já publicado sem tentativa de redirecionar |

> Nota (posição minoritária): parte da comunidade defende guardar mais estado de interface no endereço (inclusive posição de rolagem, seleção e abas) para ter "tela totalmente reproduzível por link". A posição dominante, adotada aqui, é limitar o endereço ao que é útil compartilhar e manter o restante em estado local ou de sessão, porque endereço longo, ruidoso ou com dados pessoais piora compartilhamento, cache e privacidade.

> Nota (posição minoritária): alguns autores recomendam roteamento por fragmento (parte depois do caractere cerquilha) por funcionar sem configuração do servidor. A posição dominante é usar caminhos reais com o servidor devolvendo a aplicação para qualquer rota conhecida, porque fragmentos não chegam ao servidor, atrapalham indexação e conflitam com âncoras de página.

> Nota (posição minoritária): ao mover o foco, parte das fontes defende focar o contêiner principal e outras o título principal; ambas funcionam desde que o leitor de tela anuncie o novo contexto. Adote um padrão único em toda a aplicação.

## Checklist

**Ao planejar**

- [ ] Existe uma tabela de rotas central, com construtores de endereço tipados, em vez de strings espalhadas.
- [ ] Cada fatia de estado tem dono definido (endereço, estado local, sessão, servidor) e a regra de "o que vai no endereço" está registrada.
- [ ] Endereços identificam recursos e não tecnologia, autor, status ou categoria mutável; há política de redirecionamento ao mudar.
- [ ] Cada rota declara seus dados e seu código; cargas independentes iniciam em paralelo.
- [ ] A árvore de rotas define leiautes persistentes, saída para filhas, estado pendente, rota de erro por nível e rota de não encontrado.
- [ ] A divisão de código por rota está definida; o pacote inicial contém só o necessário.
- [ ] Guardas de rota estão classificadas como conveniência; a autorização real está no servidor.
- [ ] Estratégia de foco, título e anúncio por navegação está decidida e vale para toda a aplicação.
- [ ] Política de empilhar vs. substituir está definida por tipo de mudança de estado.
- [ ] No móvel: destino inicial, grafo, argumentos tipados, links profundos (verificados), pilha sintética e restauração após encerramento do processo estão desenhados.
- [ ] Há política de versão para links profundos publicados e para endereços web antigos.

**Ao revisar**

- [ ] Todo parâmetro do endereço é validado e tem padrão para ausente ou inválido.
- [ ] Nenhum dado sensível ou volumoso foi parar no endereço.
- [ ] Navegação entre telas usa âncoras reais; ações usam botões.
- [ ] Voltar, avançar, recarregar e abrir em nova aba funcionam em cada tela, inclusive com filtros aplicados.
- [ ] Voltar restaura rolagem; avançar leva ao topo ou ao âncora; a primeira carga não rouba o foco.
- [ ] A cada navegação sem recarga, o título do documento muda e o foco vai ao título ou ao contêiner principal; item ativo marcado semanticamente.
- [ ] Não existem cachoeiras de carga (verificar no painel de rede: código, depois dados, depois filhas).
- [ ] Estados de carregamento, erro e não encontrado existem em cada nível relevante.
- [ ] Redirecionamentos pós-login não aceitam destino externo ao domínio.
- [ ] Links profundos foram testados com aplicativo fechado, em segundo plano, com processo encerrado e sem login; o voltar leva a destinos coerentes.
- [ ] Versão antiga do aplicativo não quebra ao receber um link com argumento novo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Filtros e página só em estado local: recarregar ou compartilhar volta ao padrão | Mover para parâmetros nomeados no endereço, com leitura e escrita únicas |
| Endereço com token, e-mail ou documento do usuário | Remover do endereço; usar sessão ou identificador opaco de curta duração com validação no servidor |
| Botão com clique programático no lugar de link; abrir em nova aba não funciona | Usar âncora com destino real; roteador intercepta apenas cliques simples |
| Voltar não funciona ou precisa de dois cliques | Substituir em redirecionamentos e ajustes finos; empilhar apenas em mudança de lugar |
| Digitar na busca empilha uma entrada por tecla | Substituir a entrada com debounce |
| Tela pisca vazia ao navegar, ou carrega "em degraus" (código, depois dados, depois filhas) | Iniciar carga de dados e código em paralelo a partir da definição da rota; estado pendente que mantém a tela atual |
| Dados da rota buscados em efeito dentro do componente | Declarar função de carga na rota e iniciar na navegação |
| Pacote inicial contém todas as telas | Dividir por rota com carregamento sob demanda e prefetch por intenção |
| Guarda de rota é a única proteção de dados | Autorizar no servidor por recurso; guarda só melhora a experiência |
| Redirecionamento pós-login usa `destino` arbitrário do endereço | Aceitar apenas caminhos relativos internos de lista conhecida |
| Após navegar, leitor de tela não anuncia nada e o foco fica no link antigo | Atualizar título, mover foco para o título principal, anunciar quando houver espera |
| Título do documento igual em todas as rotas | Título por rota no formato "tela | aplicação" |
| Rolagem permanece no meio da tela nova, ou volta ao topo ao pressionar voltar | Restaurar posição no histórico após o conteúdo existir; topo em navegação nova |
| Rota renomeada devolve erro para links antigos | Redirecionamento permanente e mapa de endereços legados |
| Endereço contém extensão de formato, nome de tecnologia ou categoria que muda | Endereços semânticos e estáveis; formato por negociação de conteúdo |
| Link profundo no móvel abre a tela de detalhe e voltar sai do aplicativo | Pilha sintética com destino inicial e ancestrais |
| Objeto inteiro passado como argumento entre telas; tela vazia após processo encerrado | Passar identificador, recarregar da fonte, salvar apenas o mínimo no estado salvo |
| Link profundo executa ação (pagar, apagar) ao abrir | Abrir tela de confirmação; a ação exige gesto do usuário e autorização no servidor |
| Esquema personalizado disputado por outro aplicativo; diálogo de escolha aparece | Links web verificados para o domínio próprio |
| Modal abre sem entrada de histórico e voltar sai da tela inteira | Modal que é um lugar ganha endereço e entrada de histórico |
| Link profundo antigo quebra após atualização do aplicativo | Manter contrato versionado; ignorar argumentos desconhecidos; redirecionar destino removido |

## Exemplo agnóstico

Tabela de rotas com dados e código declarados na rota, parâmetros validados e histórico controlado (pseudocódigo):

```text
rotas = [
  rota("/",              leiaute=Principal, filhas=[
    rota("pedidos", 
         parametros = { pagina: inteiro(min=1, padrao=1),
                        situacao: um_de(["aberto","pago","cancelado"], padrao="aberto") },
         codigo  = importar_sob_demanda("tela_lista_pedidos"),
         dados   = (ctx) => api.listar_pedidos(ctx.parametros),
         erro    = TelaErroLista),
    rota("pedidos/:id",
         codigo  = importar_sob_demanda("tela_detalhe_pedido"),
         dados   = (ctx) => api.obter_pedido(ctx.id),
         erro    = TelaErroDetalhe,
         nao_encontrado = TelaNaoEncontrado),
  ]),
  rota("*", redirecionar_legado_ou(TelaNaoEncontrado))
]

entrada_exibida = nulo                   // entrada do histórico cuja tela está visível

// modo: "empilhar", "substituir" ou "manter" (voltar e avançar: o navegador já mudou a entrada)
funcao navegar(destino, modo, entrada_destino = nulo):
  se nao interno(destino): rejeitar      // sem redirecionamento aberto
  nav = casar(rotas, destino)            // a rota curinga garante que sempre há resultado
  desvio = guarda(nav.rota, sessao)      // antes de pedir código e dados
  se desvio: retornar navegar(desvio, modo == "empilhar" ? "empilhar" : "substituir")
  se entrada_exibida: salvar_rolagem(entrada_exibida.chave)   // a que sai, não a atual do histórico
  vez = cancelar_navegacao_pendente_e_abrir_nova()
  mostrar_pendente()                       // mantém a tela atual visível
  // código e dados iniciam juntos, a partir da definição da rota
  resultado = aguardar(em_paralelo(
     nav.cadeia.mapear(r => r.codigo()),                    // pais e filhas
     nav.cadeia.mapear(r => r.dados(contexto(r, destino)))  // independentes
  ), limite = 15s)
  se vez != navegacao_corrente: retornar   // substituída: a mais nova cuida do indicador e da tela
  ocultar_pendente()

  se modo == "empilhar":   historico.empilhar(destino)
  se modo == "substituir": historico.substituir(destino)
  entrada_exibida = entrada_destino ou historico.entrada_atual
  // endereço e tela mudam juntos também no erro: recarregar ou "tentar de novo" vale para o destino
  se resultado.falha == "nao_encontrado": renderizar(nav.rota.nao_encontrado)
  senao se resultado.falha:               renderizar(nav.rota.erro, tentar_de_novo = () => navegar(destino, "substituir"))
  senao:                                  renderizar(nav.cadeia, resultado)
  documento.titulo = titulo_da_tela() + " | Aplicação"
  se nao eh_carga_inicial: mover_foco(titulo_principal)
  se espera_longa: regiao_viva.anunciar(titulo_da_tela() + " carregada")
  se modo == "manter" e rolagem_salva(entrada_exibida.chave): restaurar_rolagem(entrada_exibida.chave)
  senao: rolar_para_topo_ou_ancora(destino)

// restauração automática de rolagem do navegador desligada; o aviso chega com o endereço já trocado
ao_voltar_ou_avancar(entrada): navegar(entrada.endereco, "manter", entrada)
ao_iniciar():                  navegar(endereco_atual, "substituir")   // primeira carga

guarda(rota, sessao):
  se rota.exige_login e nao sessao.autenticada:
     retornar redirecionar("/entrar", retorno=rota.endereco)   // conveniência; servidor autoriza
```

No móvel, grafo e link profundo (pseudocódigo):

```text
grafo = {
  inicio: Inicio,
  destinos: [ Inicio, Lista, Detalhe(id: texto), Perfil ],
  aninhados: { Pedidos: [ Lista, Detalhe ] }
}

ao_abrir_link(url):
  se url.dominio nao esta em dominios_verificados: ignorar
  destino = grafo.resolver(url)  ou  retornar Inicio
  argumentos = validar(destino.tipos, url.parametros)   // rejeita inválidos
  pilha = [ grafo.inicio, ...ancestrais_no_grafo(destino), destino(argumentos) ]
  substituir_pilha_da_tarefa(pilha)                     // pilha sintética

ao_salvar_estado(): estado_salvo = { pilha: ids_e_argumentos_pequenos, rolagem, texto_digitado }
ao_restaurar(estado_salvo): reconstruir_pilha(estado_salvo.pilha); cada tela recarrega seus dados pelo identificador
```

## Referências

**Livros**

- Jeremy Keith, *Resilient Web Design*, capítulos "Foundations" e "Materials" (abertos: índice e capítulo 2; o texto aberto trata de tolerância a erros, acoplamento fraco e do elemento de link como base da web, sem tratar roteamento diretamente) — https://resilientwebdesign.com/ e https://resilientwebdesign.com/chapter2/ — embasa: links como fundamento, melhoria progressiva e uso de âncoras reais; as regras de roteamento em si vêm das demais fontes.
- Lydia Hallie e Addy Osmani, *Learning Patterns*, capítulos sobre padrões de renderização e divisão de código (não aberto: citado por conhecimento consolidado; endereço do site do livro inacessível na pesquisa) — embasa: divisão de código por rota e carga sob demanda, confirmada pelo artigo sobre rotas preguiçosas abaixo.

**Artigos/papers**

- Tim Berners-Lee, *Cool URIs don't change*, W3C — https://www.w3.org/Provider/Style/URI — embasa: durabilidade de endereços; o que não incluir no endereço (autor, status, categoria, extensão, tecnologia); redirecionar ao mudar.
- Blog Remix, *A waterfall down a series of rocks shaped like a stairway* (carregamento preguiçoso de rotas) — https://remix.run/blog/lazy-loading-routes — embasa: cachoeira entre código, renderização e dados; carga de dados e código em paralelo a partir da definição da rota.

**Blogs**

- Hidde de Vries, *Accessible page titles in a Single Page App* — https://hidde.blog/accessible-page-titles-in-a-single-page-app/ — embasa: título por rota, foco, anúncio via região viva, mudança de título não é anunciada de forma confiável.
- BBC GEL, *Routing* — https://bbc.github.io/gel/foundations/routing — embasa: foco no título principal após navegação sem recarga (não na carga inicial), título "tela | aplicação", item ativo com atributo de página atual, preservar voltar e avançar, indicador de carga acessível.

**Sites/guias de referência**

- MDN Web Docs, *Navigation API* — https://developer.mozilla.org/en-US/docs/Web/API/Navigation_API — embasa: evento central de navegação, interceptação, controle de rolagem e foco, estado por entrada de histórico, promessas de conclusão, ausência de evento na carga inicial, limites (um quadro, sem reordenar histórico), disponibilidade recente.
- MDN Web Docs, *History API* — https://developer.mozilla.org/en-US/docs/Web/API/History_API — embasa: empilhar e substituir, evento de volta, estado serializável; (restauração manual de rolagem e limite de tamanho do estado vêm de conhecimento geral, não da página).
- Android Developers, *Principles of navigation* — https://developer.android.com/guide/navigation/principles — embasa: destino inicial fixo, pilha de destinos, voltar vs. subir, pilha sintética para links profundos.
- Android Developers, *Create deep links to app content* — https://developer.android.com/training/app-links/deep-linking — embasa: tipos de links profundos, links verificados vs. esquemas personalizados, levar direto ao conteúdo sem telas intermediárias, diálogo de escolha.
- Android Developers, *Save UI states* — https://developer.android.com/topic/libraries/architecture/saving-states — embasa: encerramento de processo pelo sistema, estado salvo mínimo (identificadores), persistência local para dados complexos, divisão entre memória, estado salvo e armazenamento.
- Apple Human Interface Guidelines, *Navigation and search* — https://developer.apple.com/design/human-interface-guidelines/navigation-and-search (página aberta, mas o conteúdo retornado foi apenas o título; usada somente como referência de hierarquia, modais e voltar, sem regra dependente dela).
- MDN, *Window: popstate event* — https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event — embasa: o evento chega com o endereço já trocado; a restauração do estado pelo navegador vem depois dele.
