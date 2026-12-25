---
assunto: arquitetura-de-clientes
topico: estados-de-interface-e-resiliencia-a-rede
resumo: "Projeto dos estados de tela além do sucesso (vazio, carregando, parcial, erro, offline, desatualizado), percepção de espera, contenção de falha por região e comportamento do cliente com rede lenta, limite de requisições, manutenção e sessão expirada."
quando_ler: "ao desenhar ou revisar qualquer tela que carrega dados remotos, ao definir indicadores de espera, fronteiras de erro, política de nova tentativa visível ao usuário ou o comportamento offline e de rede lenta"
relacionados: [arquitetura-de-clientes/06-gerencia-de-estado-no-cliente, arquitetura-de-clientes/07-estado-de-servidor-e-busca-de-dados-no-cliente, arquitetura-de-clientes/09-formularios-e-entrada-de-dados, arquitetura-de-clientes/15-persistencia-local-no-cliente, arquitetura-de-clientes/17-performance-web, arquitetura-de-clientes/19-acessibilidade, arquitetura-de-clientes/24-observabilidade-no-cliente, resiliencia-e-tolerancia-a-falhas, erros-e-validacao, sistemas-distribuidos-e-consistencia]
---
# Estados de interface e resiliência à rede no cliente

## Conceitos

**Tela como máquina de estados de dados.** Toda região da tela que depende de dado remoto está, a cada instante, em um de poucos estados. O caminho feliz é só um deles. Estados a projetar explicitamente:

| Estado | Significado | Pergunta que o usuário faz |
|---|---|---|
| Inicial/carregando | Primeira busca em andamento, nenhum dado disponível | "Está funcionando?" |
| Vazio (primeiro uso) | Busca concluída, nunca houve dado | "O que é isto e como preencho?" |
| Vazio (sem resultado) | Busca concluída, filtro não casou | "Mudo o filtro ou limpo?" |
| Sucesso | Dado completo e atual | — |
| Parcial | Parte das regiões ou parte da lista carregou | "O que falta e quando chega?" |
| Atualizando | Há dado exibido e nova busca em curso | "O que vejo é atual?" |
| Desatualizado (stale) | Dado exibido veio de cópia local ou a atualização falhou | "Há quanto tempo isto está assim?" |
| Erro | Busca falhou, sem dado utilizável | "O que faço agora?" |
| Erro com dado anterior | Atualização falhou, dado antigo permanece | "Posso confiar no que vejo?" |
| Sem conexão | Falha de transporte identificada | "O que ainda posso fazer?" |
| Indisponível/manutenção | Serviço declarou indisponibilidade | "Quando volta?" |
| Limitado (excesso de requisições) | Serviço pediu espera | "Preciso esperar?" |
| Sessão expirada | Credencial deixou de valer | "Perco o que fiz?" |
| Sem permissão | Acesso negado a esta região | "Peço acesso a quem?" |

A distinção entre **carregando**, **vazio** e **erro** é a mais frequentemente violada: uma região em branco é ambígua, e mostrar "nenhum registro" enquanto a busca ainda corre é informação falsa que corrói a confiança.

**Percepção de espera.** O tempo percebido, não o medido, define a qualidade. Três limiares de resposta orientam o feedback:

- Até ~0,1 s: percebido como instantâneo; nenhum indicador, só o resultado.
- Até ~1 s: o fluxo de pensamento do usuário não se rompe; atraso notado, sem necessidade de indicador especial. Acima de 1 s, é preciso sinalizar que o sistema trabalha.
- Até ~10 s: limite de atenção contínua. Acima disso é preciso indicador de progresso proporcional, estimativa de término e forma de cancelar; o usuário precisará se reorientar depois da espera.

**Indicadores de espera, por tipo.** Esqueleto de conteúdo (placeholder que imita o layout final) para cargas de região ou tela inteira de até ~10 s. Indicador indeterminado (giratório) para módulo isolado e espera curta (~2 a 10 s) de duração desconhecida. Indicador determinado (barra de percentual) para operações com progresso mensurável acima de ~10 s, como envio ou conversão de arquivo. Contador de itens processados quando o total é desconhecido.

**Contenção de falha por região.** A tela é composta de regiões independentes (cabeçalho, lista, painel lateral, widget). Cada região tem seu próprio ciclo de estados e sua própria **fronteira de erro**: um limite que captura falha de renderização ou de dado dentro dela e exibe um substituto local, sem derrubar as regiões irmãs. É o princípio de compartimentação (bulkhead) aplicado à interface.

**Rede lenta versus ausente.** A rede ausente é detectável e inequívoca; a rede lenta ou intermitente ("lie-fi": a conexão aparenta existir, mas pacotes não fluem) é mais comum e mais danosa, porque a requisição fica pendurada até o limite de tempo sem sinal de falha. Uma estratégia "rede primeiro, cache como reserva" deixa o usuário esperando o timeout inteiro mesmo havendo cópia local utilizável.

**Conectividade é sinal fraco.** O indicador de conectividade fornecido pelo ambiente pode estar defasado, reportar "online" em rede local sem saída para a internet, ou reportar "offline" com acesso funcionando (firewalls, redes privadas virtuais, adaptadores virtuais). Ele serve de **dica**; a verdade é o resultado das requisições reais.

**Degradação de funcionalidade.** Princípio de aprimoramento progressivo: o núcleo (ler o conteúdo, concluir a tarefa essencial) funciona na condição mais pobre; o que é adicional (atualização em tempo real, pré-visualização, sugestões) é camada que pode falhar sem perder o núcleo. Decidir o que é núcleo e o que é aprimoramento é o desafio central de projeto.

**Escopo deste tópico.** Aqui trata-se do que o usuário vê e do que a camada de cliente decide. Os padrões genéricos de tempo-limite, nova tentativa com recuo exponencial, disjuntor e degradação graciosa em si pertencem a [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/); a classificação dos erros e a redação de mensagens por audiência pertencem a [erros e validação](../erros-e-validacao/); a reconciliação de escritas feitas offline pertence a [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/). Armazenamento local está em [persistência local no cliente](./15-persistencia-local-no-cliente.md) e o ciclo de busca e cache de servidor em [estado de servidor e busca de dados](./07-estado-de-servidor-e-busca-de-dados-no-cliente.md).

## Regras

1. **DEVE** enumerar, para cada tela e para cada região com dado remoto, os estados carregando, vazio, erro, parcial e (quando houver cópia local) desatualizado, antes de implementar. Porque: estado não projetado vira região em branco, giratório eterno ou exceção não tratada.
2. **DEVE** modelar o estado de dado remoto como união exclusiva (inicial, carregando, sucesso, erro) mais campos ortogonais (há dado anterior? está atualizando? idade do dado), nunca como combinação de booleanos independentes. Porque: booleanos permitem combinações impossíveis (carregando e erro e vazio ao mesmo tempo) e telas inconsistentes.
3. **DEVE** distinguir "ainda não sei" de "sei que está vazio": o estado vazio só é exibido após a busca concluir com sucesso. Porque: "nenhum registro" durante a carga é afirmação falsa.
4. **DEVE** dar a todo estado vazio um propósito: explicar o que a área é, por que está vazia e oferecer o caminho para preenchê-la (ação primária) ou para limpar o filtro. Porque: vazio sem saída deixa o usuário sem próximo passo.
5. **DEVE** diferenciar vazio de primeiro uso, vazio por filtro e vazio por falta de permissão, cada um com mensagem e ação próprias. Porque: causas distintas exigem ações distintas.
6. **DEVE** mostrar indicador de espera conforme a faixa de tempo: nada abaixo de ~0,1 s a ~1 s; esqueleto ou giratório entre ~1 s e ~10 s; indicador determinado com estimativa e cancelamento acima de ~10 s. Porque: feedback fora de faixa pisca (curto demais) ou parece travamento (longo demais).
7. **DEVE** aplicar atraso de exibição do indicador (limiar de ~200 a 300 ms antes de aparecer) e tempo mínimo de permanência (algumas centenas de ms) para evitar piscadas em respostas rápidas. Porque: um indicador que aparece e some em instantes é pior que nenhum. (Valores de limiar são prática de mercado, ajustáveis por medição.)
8. **DEVE** fazer o esqueleto de conteúdo espelhar a estrutura final (mesmas dimensões e posições), reservando espaço para evitar deslocamento de layout na chegada do dado. Porque: esqueleto que só mostra moldura não comunica estrutura e pode ser lido como página quebrada; salto de layout irrita e prejudica a medição de performance.
9. **DEVE** manter o dado anterior visível durante atualização e sinalizar a atualização de forma discreta (indicador local, não troca por esqueleto). Porque: apagar conteúdo que já existe para recarregá-lo é regressão de percepção.
10. **DEVE** envolver cada região independente da tela em sua própria fronteira de erro, com substituto local que oferece "tentar de novo" e preserva as demais regiões. Porque: a falha de um trecho não pode derrubar a tela inteira.
11. **DEVE** colocar uma fronteira de erro de último recurso na raiz da aplicação (e por rota), com tela de recuperação que não depende do que falhou. Porque: falha de renderização não capturada deixa tela em branco sem saída.
12. **DEVE** reportar ao registro de observabilidade todo erro capturado por fronteira, com identificação da região, rota e versão do cliente. Porque: fronteira que engole erro esconde defeito; veja [observabilidade no cliente](./24-observabilidade-no-cliente.md).
13. **DEVE** lembrar que fronteiras de erro de renderização não capturam, em geral, falhas em manipuladores de evento nem em código assíncrono fora do ciclo de renderização; esses caminhos exigem tratamento explícito que alimente o mesmo estado de erro da região. Porque: assumir cobertura total deixa falhas silenciosas.
14. **DEVE** classificar a falha antes de decidir nova tentativa: tentar de novo automaticamente só falhas transitórias (transporte, tempo esgotado, indisponibilidade temporária) em operações idempotentes ou seguras; nunca automaticamente em erro de validação, autorização ou conflito. Porque: repetir erro determinístico só gera carga e demora.
15. **DEVE** limitar a nova tentativa automática visível ao usuário a poucas tentativas curtas (tipicamente até 2 ou 3, com recuo e variação aleatória) e, esgotadas, passar ao estado de erro com ação manual "tentar de novo". Porque: o usuário não deve olhar um giratório indefinidamente; o recuo em si é tratado em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/).
16. **DEVE** oferecer nova tentativa manual com um gesto, preservando o que o usuário digitou e o contexto (filtros, posição). Porque: refazer o trabalho por causa de uma falha de rede é custo que o sistema deve absorver.
17. **DEVE** exigir chave de idempotência (ou equivalente) em toda escrita que o cliente possa reenviar, e ignorar novos acionamentos por guarda de estado enquanto a requisição está em curso, com o botão ainda focável ([09](./09-formularios-e-entrada-de-dados.md), regra 31). Porque: nova tentativa sem idempotência duplica efeitos (pagamento, pedido).
18. **DEVE** limitar o tempo de toda requisição disparada pela interface e tratar o estouro como falha, com texto que diga o que aconteceu e o que fazer. Porque: sem limite, a rede intermitente produz espera infinita sem estado de erro.
19. **DEVE** tratar rede lenta como caso principal de projeto: priorizar exibição de dado local ou anterior, mostrar progresso real e só declarar "sem conexão" por evidência de falha de requisição. Porque: lentidão e perda parcial são mais frequentes que ausência total.
20. **DEVE** tratar o indicador de conectividade do ambiente como dica: usá-lo no máximo para exibir aviso discreto e antecipar comportamento, nunca para desabilitar funcionalidades ou bloquear requisições. Porque: ele produz falso positivo e falso negativo; a requisição real é a única prova.
21. **DEVE** reagir ao retorno da conectividade (evento de ambiente, retorno de foco, ou próxima requisição bem-sucedida) revalidando automaticamente o que está desatualizado, sem exigir ação do usuário. Porque: o usuário não sabe quando a rede voltou.
22. **DEVE** sinalizar quando o conteúdo exibido é cópia local ou desatualizado, com indicação de idade quando relevante ao domínio (preço, saldo, estoque), e desabilitar ou advertir ações que dependem de dado atual. Porque: dado velho apresentado como atual leva a decisão errada.
23. **DEVE** respeitar a instrução de espera enviada pelo servidor em respostas de limite de requisições (429) e de indisponibilidade (503), usando o cabeçalho padrão de espera quando presente, e exibir o estado correspondente com a previsão de retorno. Porque: ignorar a instrução prolonga a indisponibilidade e agrava o limite.
24. **DEVE** tratar sessão expirada (401) como estado próprio: preservar o trabalho em andamento (rascunho, formulário), levar o usuário à reautenticação e retomar a ação ao retornar, em vez de descartar dados ou exibir erro genérico. Revogação e conta desativada são outro caso, sem retomada: a regra 17 de [persistência local](./15-persistencia-local-no-cliente.md) diz o que preservar e o que apagar em cada um. Porque: perder o que foi digitado por expiração é falha grave de experiência; veja [formulários e entrada de dados](./09-formularios-e-entrada-de-dados.md).
25. **DEVE** garantir que várias requisições simultâneas que recebem sessão expirada disparem uma única renovação ou reautenticação, e que as demais aguardem seu resultado, também entre abas e processos que compartilham a credencial: uma trava entre contextos, com a credencial relida depois de obtê-la. Quando um intermediário no servidor mantém a sessão, é ele quem renova e serializa, e o cliente só trata o 401 final. Ver [renovação e revogação](../identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais.md), regras 19 e 21. Porque: tempestade de renovações causa corrida e estados inconsistentes.
26. **DEVE** exibir estado de manutenção declarado pelo servidor como tela ou faixa dedicada, com previsão quando conhecida, sem tentativas automáticas agressivas. Porque: o usuário precisa saber que é planejado, e repetir requisições atrapalha a retomada.
27. **DEVERIA** carregar em camadas: exibir a estrutura e o dado disponível primeiro, completando regiões à medida que chegam, em vez de bloquear a tela até tudo estar pronto. Porque: reduz a espera percebida e limita o impacto da região mais lenta.
28. **DEVERIA** definir a política de degradação por funcionalidade: o que continua (leitura, rascunho), o que muda (envio fica na fila, ação adiada) e o que fica indisponível, com texto explícito. Porque: degradação sem comunicação parece defeito.
29. **DEVERIA** usar estratégia de mostrar dado local imediatamente e atualizar quando a rede responder (servir o antigo enquanto revalida), inserindo novidades sem tirar o conteúdo de debaixo do usuário que está lendo. Porque: evita a espera em rede lenta e a perda de posição de leitura.
30. **DEVERIA** anunciar mudanças de estado de forma acessível (região de aviso para leitores de tela, foco gerenciado em erro e em conclusão), sem depender só de cor ou animação. Porque: estado só visual exclui parte dos usuários; veja [acessibilidade](./19-acessibilidade.md).
31. **DEVERIA** respeitar a preferência de movimento reduzido nos indicadores animados e preferir esqueleto estático ou com animação mínima. Porque: o brilho animado pode distrair e causar desconforto.
32. **DEVERIA** permitir cancelamento em operações longas e confirmação clara de conclusão ou falha ao final. Porque: o usuário deve poder sair de uma espera sem consequência.
33. **DEVERIA** testar os estados de forma sistemática: simular rede lenta, intermitente, offline, 401, 429, 503, resposta vazia e dado parcial, em testes de componente e de ponta a ponta. Porque: estados que nunca se vê não são projetados com cuidado e quebram em produção.
34. **EVITAR** giratório de tela cheia que bloqueia toda a interface para uma carga de região. Porque: transforma a falha ou lentidão de um trecho em falha da tela inteira.
35. **EVITAR** mensagens de erro genéricas ("Algo deu errado") sem ação, ou técnicas (códigos, rastros) para o usuário final. Porque: não ajudam a decidir; o conteúdo da mensagem por audiência é tema de [erros e validação](../erros-e-validacao/).
36. **EVITAR** diálogo modal ou notificação transitória como único canal de erro de uma região. Porque: some antes de ser lido e deixa a região sem estado persistente.
37. **EVITAR** esqueleto ou indicador para respostas que costumam chegar em menos de ~1 s. Porque: gera piscada; melhor atrasar o indicador (regra 7).
38. **EVITAR** repetir automaticamente sem limite ou sem recuo. Porque: prende o usuário em espera, sobrecarrega o servidor e amplifica incidentes.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Resposta típica < ~1 s | Sem indicador (ou indicador com atraso de exibição) | Ver próximas linhas |
| Carga de região ou tela entre ~1 s e ~10 s | Esqueleto estático que espelha o layout final | Se for módulo único pequeno, giratório indeterminado |
| Operação > ~10 s com progresso mensurável | Barra determinada, estimativa e cancelamento | Se o total é desconhecido, contador de itens processados; giratório só em último caso |
| Atualização com dado já exibido | Manter dado, sinal discreto de atualização | Esqueleto só quando não há dado |
| Busca concluída sem registros, primeiro uso | Vazio explicativo com ação primária | Vazio por filtro: mensagem + "limpar filtros" |
| Falha em uma região | Substituto local na fronteira da região, com "tentar de novo" | Falha na raiz: tela de recuperação global |
| Falha transitória em leitura | Poucas tentativas automáticas curtas com recuo, depois erro com ação manual | Falha determinística (validação, autorização): sem tentativa automática |
| Falha em escrita | Reenvio só com chave de idempotência; senão pedir ação do usuário | Sem chave: nunca reenviar sozinho |
| Servidor responde 429 ou 503 com instrução de espera | Respeitar a espera, exibir estado e previsão | Sem instrução: recuo conservador e estado "tente mais tarde" |
| Servidor responde 401 | Preservar trabalho, reautenticar, retomar; uma renovação única para requisições e abas concorrentes | Renovação recusada: tela de entrada com mensagem de sessão expirada. Renovação sem resposta: erro com "tentar de novo", sem encerrar a sessão |
| Há cópia local utilizável e a rede está lenta | Exibir a cópia e revalidar em segundo plano, marcando desatualizado | Sem cópia: esqueleto, depois erro com tentativa manual no limite de tempo |
| Ambiente reporta "offline" | Mostrar aviso discreto; continuar tentando requisições reais | Nunca bloquear funcionalidade só por esse sinal |
| Dado sensível a atualidade (preço, saldo) | Mostrar idade e bloquear ou advertir ação sobre dado velho | Dado tolerante a atraso: apenas indicador leve |
| Funcionalidade acessória falha | Ocultar ou degradar a camada acessória e manter o núcleo | Núcleo falhou: estado de erro da região com ação |

> Nota (posição minoritária): parte da literatura de percepção de espera defende que esqueletos nem sempre superam giratórios simples em tempo percebido, e que animações de brilho podem piorar a experiência de alguns usuários. A posição dominante, adotada aqui, é: esqueleto estático para cargas de estrutura conhecida, giratório para módulos isolados; medir quando o ganho for crítico.

> Nota (posição minoritária): alguns guias aceitam o indicador de conectividade do ambiente como gatilho para modo offline. A posição dominante e mais segura é tratá-lo como dica e basear a decisão em falha real de requisição.

## Checklist

**Ao planejar**

- [ ] Cada tela tem a lista de regiões independentes e, por região, os estados previstos (carregando, vazio, erro, parcial, desatualizado, sem permissão).
- [ ] Os estados vazios (primeiro uso, filtro, sem permissão) têm texto e ação definidos.
- [ ] Faixas de tempo e indicadores definidos (nenhum, esqueleto, giratório, barra determinada) e limiares de atraso e permanência de exibição.
- [ ] Fronteiras de erro posicionadas por região, por rota e na raiz, com substituto e ação de nova tentativa.
- [ ] Política de nova tentativa: o que é automático (e quantas vezes) e o que exige ação do usuário; escritas com idempotência.
- [ ] Limites de tempo definidos para toda requisição da interface.
- [ ] Política de degradação por funcionalidade (núcleo versus acessório) e de dado desatualizado (idade exibida, ações bloqueadas).
- [ ] Comportamento definido para 401, 429, 503 e manutenção, incluindo preservação de rascunho.
- [ ] Plano de teste de condições de rede (lenta, intermitente, offline) e de respostas de erro.

**Ao revisar**

- [ ] Nenhuma região fica em branco em qualquer estado; nenhum "vazio" aparece durante a carga.
- [ ] A falha forçada de uma região não afeta as regiões irmãs.
- [ ] Atualização com dado existente não apaga o conteúdo.
- [ ] Esqueleto tem as mesmas dimensões do conteúdo final (sem salto de layout) e não pisca em respostas rápidas.
- [ ] Não há nova tentativa automática infinita nem sem recuo; o botão manual existe e preserva o contexto.
- [ ] Reenvio de escrita não duplica efeito; acionamentos repetidos durante a requisição são ignorados, com o botão focável.
- [ ] Sessão expirada preserva o que foi digitado; renovações concorrentes colapsam em uma, inclusive entre abas.
- [ ] O indicador de conectividade não bloqueia nenhuma funcionalidade.
- [ ] Erros capturados por fronteiras chegam à observabilidade com região, rota e versão.
- [ ] Mudanças de estado são anunciadas a tecnologias assistivas e respeitam movimento reduzido.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tela em branco por alguns segundos, depois conteúdo | Esqueleto ou estado de carga na região; estados explícitos |
| "Nenhum resultado" pisca antes da lista chegar | Vazio só após busca concluída com sucesso (união exclusiva de estados) |
| Um widget com erro derruba a página inteira | Fronteira de erro por região, substituto local |
| Giratório que gira para sempre em rede ruim | Limite de tempo, nova tentativa limitada, estado de erro com ação manual |
| Painel "Offline" aparece com rede funcionando (ou o contrário) | Usar o indicador de ambiente só como dica; decidir por falha real |
| Aplicação "rede primeiro" trava em conexão que só finge funcionar | Mostrar dado local e revalidar; limite de tempo curto na rede |
| Erro de rede apaga a lista já exibida | Manter dado anterior com aviso de falha na atualização |
| Cliente repete requisição a cada segundo após 503 ou 429 | Respeitar a instrução de espera; recuo com variação aleatória |
| Cada requisição concorrente tenta renovar a sessão | Renovação única compartilhada entre requisições e abas; demais aguardam |
| Usuário perde formulário ao reautenticar | Rascunho preservado e ação retomada após o retorno |
| Botão "Pagar" repetido gera duas cobranças | Mesma chave de idempotência em toda tentativa e guarda de estado contra duplo acionamento |
| Mensagem "Algo deu errado" sem saída | Mensagem acionável e botão de nova tentativa por região |
| Esqueleto que só mostra cabeçalho e rodapé | Esqueleto com a estrutura do conteúdo |
| Indicador pisca em respostas de 200 ms | Atraso de exibição e permanência mínima |
| Conteúdo de cópia local apresentado como atual | Rótulo de desatualizado e idade; bloqueio ou aviso em ações críticas |
| Erros de manipuladores de evento e assíncronos nunca aparecem | Tratamento explícito que alimenta o estado da região; relato à observabilidade |

## Exemplo agnóstico

Estado de dado remoto por região, com política de nova tentativa e fronteira de erro (pseudocódigo):

```
tipo EstadoRegiao<T> = {
  fase:     "inicial" | "carregando" | "sucesso" | "erro" | "limitado" | "sessao_expirada"
  dado:     T ou nulo          // mantido durante atualização e erro
  obtidoEm: instante ou nulo   // alimenta "atualizado há N min"
  atualizando: booleano        // há dado e busca em curso
  erro:     { tipo, transitorio, liberadoEm? } ou nulo
  carga:    id ou nulo         // carga vigente; sair da tela ou encerrar a sessão grava nulo
}

função carregar(regiao, buscar):
  carga = regiao.carga = novoId()                        // a carga mais nova vence
  vigente = () => regiao.carga == carga
  se regiao.dado == nulo: regiao.fase = "carregando"   // esqueleto (após atraso de 250 ms)
  senão:                  regiao.atualizando = verdadeiro  // dado permanece visível
  renovou = falso

  tentativa = 1
  repetir:                                              // sai por retornar ou parar
    resultado = buscar(limiteDeTempo = 8s)
    se não vigente(): retornar                          // resposta atrasada: outra carga cuida da região
    se resultado.ok:
      regiao = { fase: "sucesso", dado: resultado.dado, obtidoEm: agora(), atualizando: falso, carga }
      retornar
    classe = classificar(resultado.falha)               // transitório? sessão? limite? permanente?
    se classe == "sessao_expirada":
      // com intermediário no servidor não há o que renovar aqui: o 401 já é final
      r = (renovou ou não CLIENTE_RENOVA) ? "recusada" : renovarSessaoUmaVez(resultado.versaoCredencial)
      se não vigente(): retornar
      renovou = verdadeiro
      se r == "ok": continuar                           // não gasta tentativa; só acontece uma vez
      se r == "recusada": encerrar(regiao, "sessao_expirada", resultado.falha); retornar   // o que apagar: tópico 15, regra 17
      parar                                             // renovação sem resposta: erro comum, sessão mantida
    se classe == "permanente" ou tentativa == MAX_TENTATIVAS_AUTOMATICAS: parar   // ex.: 3
    espera = resultado.instrucaoDeEspera ou recuoComVariacao(tentativa)
    se espera > 5s:                                     // longa demais para um giratório
      encerrar(regiao, "limitado", { ...resultado.falha, liberadoEm: agora() + espera }); retornar
    esperar(espera); tentativa += 1
    se não vigente(): retornar

  encerrar(regiao, "erro", resultado.falha)             // com dado anterior, se houver

função encerrar(regiao, fase, falha):
  regiao.fase = fase; regiao.erro = falha; regiao.atualizando = falso
  relatar(regiao.id, rota, versaoCliente, falha)

função renovarSessaoUmaVez(usada):                      // só no cliente que guarda a própria credencial
  retornar comTravaEntreContextos("renovar", prazo = 10s, () =>   // abas e processos; sem trava: "sem_resposta"
    credencial.reler().versao != usada ? "ok" : trocarCredencial())   // "ok" | "recusada" | "sem_resposta"

função renderizarRegiao(regiao):
  escolher regiao.fase:
    "inicial", "carregando" sem dado -> Esqueleto(estrutura da região)
    "sucesso" com lista vazia        -> Vazio(motivo: primeiroUso | filtro | semPermissao, acao)
    "sucesso"                        -> Conteudo(dado) + (atualizando ? IndicadorDiscreto : nada)
                                        + (idade(obtidoEm) > FRESCOR ? Rotulo("atualizado há " + idade) : nada)
    "erro" com dado anterior         -> Conteudo(dado) + Aviso("desatualizado há " + idade, [Tentar de novo])
    "erro" sem dado                  -> ErroDaRegiao(mensagem acionavel, [Tentar de novo])
    "limitado"                       -> (dado ou estrutura) + Aviso("volta às " + liberadoEm, [Tentar de novo] a partir daí)
    "sessao_expirada"                -> PedidoDeEntrada(ao voltar com a mesma conta: carregar de novo)

// Cada região fica em sua própria fronteira: falha de renderização cai no substituto local.
componente FronteiraDeRegiao(filhos, substituto):
  tentar renderizar(filhos)
  capturar erro:
    relatar(...)
    renderizar(substituto com botão "Tentar de novo" que reinicia o estado da fronteira)

// Estratégia de leitura em rede lenta: dado local primeiro, revalida em segundo plano
função lerComCopiaLocal(regiao, chave, buscar):
  local = armazenamentoLocal.ler(chave)
  se local: regiao.dado = local.dado; regiao.obtidoEm = local.obtidoEm; regiao.fase = "sucesso"
  carregar(regiao, buscar)                               // mesma carga, mesmos desfechos; falha mantém a cópia
  se regiao.fase == "sucesso" e a carga ainda é a vigente: armazenamentoLocal.gravar(chave, regiao.dado)
```

## Referências

**Livros**

- Jeremy Keith, *Resilient Web Design*, capítulos 5 (Layers) e 6 (Steps), índice e capítulo 5 abertos — https://resilientwebdesign.com/ e https://resilientwebdesign.com/chapter5/ — embasa: aprimoramento progressivo, camadas com acoplamento fraco, núcleo funcional versus aprimoramento, falha de script não pode perder o conteúdo (regra de degradação).
- Michael T. Nygard, *Release It!*, capítulos sobre padrões de estabilidade (compartimentação, tempo-limite, disjuntor) (não aberto: citado por conhecimento consolidado) — embasa: princípio de compartimentação aplicado à contenção de falha por região; a regra é confirmada pelo guia de fronteiras de erro abaixo.

**Artigos/papers**

- Jakob Nielsen, *Response Times: The 3 Important Limits*, Nielsen Norman Group — https://www.nngroup.com/articles/response-times-3-important-limits/ — embasa: limiares ~0,1 s, ~1 s e ~10 s, indicador percentual, estimativa e cancelamento acima de 10 s, contador para faixa de 2 a 10 s.
- Jake Archibald, *The Offline Cookbook*, web.dev — https://web.dev/articles/offline-cookbook — embasa: estratégias rede-primeiro, cache-primeiro, cache e depois rede, revalidação em segundo plano, fallback genérico, impacto de rede lenta (lie-fi) e implicações de UX (dado desatualizado, não tirar conteúdo debaixo do leitor).

**Blogs**

- Nielsen Norman Group, *Skeleton Screens 101* — https://www.nngroup.com/articles/skeleton-screens/ — embasa: esqueleto para cargas até ~10 s, giratório para módulos, barra determinada acima de 10 s, evitar esqueleto de moldura apenas, evitar indicador abaixo de ~1 s, ressalva sobre animação de brilho.
- Nielsen Norman Group, *Designing Empty States in Complex Applications* — https://www.nngroup.com/articles/empty-state-interface-design/ — embasa: três funções do estado vazio (status do sistema, ensinar, caminho adiante) e não exibir "sem registros" durante carga.

**Sites/guias de referência**

- React, documentação de componentes, seção de captura de erros de renderização (fronteiras de erro) — https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary — embasa: fronteira de erro captura falha de renderização da subárvore e mostra substituto; não captura manipuladores de evento nem código assíncrono; granularidade por região, não por componente.
- MDN Web Docs, `Navigator.onLine` — https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine — embasa: indicador de conectividade defasado, falso "online" em rede local, falso "offline" por firewall; usar apenas como dica e tratar a falha real da requisição.
- MDN Web Docs, cabeçalho `Retry-After` — https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After — embasa: instrução de espera em segundos ou data para 503 e 429; suporte inconsistente, portanto recuo conservador na ausência dela.
- web.dev, *Keeping things fresh with stale-while-revalidate* — https://web.dev/articles/stale-while-revalidate — embasa: servir cópia antiga e atualizar em segundo plano; janela de frescor, janela de tolerância e custo de mostrar dado levemente desatualizado.
- MDN, *Web Locks API* — https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API — embasa: trava entre abas e trabalhadores da mesma origem.
