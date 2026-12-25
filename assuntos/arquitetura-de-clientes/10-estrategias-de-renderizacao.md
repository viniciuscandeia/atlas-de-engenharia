---
assunto: arquitetura-de-clientes
topico: estrategias-de-renderizacao
resumo: "Estratégias para transformar a interface em marcação (cliente, servidor por requisição, estática, regeneração incremental, borda, fluxo progressivo, componentes só de servidor), seus efeitos em métricas, custo e frescor, e como escolher por rota e por trecho."
quando_ler: "ao definir como cada rota ou página de uma aplicação web será renderizada, ou ao diagnosticar tempo até conteúdo visível, indexação, custo de servidor ou conteúdo desatualizado"
relacionados: [arquitetura-de-clientes/08-roteamento-e-navegacao-no-cliente, arquitetura-de-clientes/11-hidratacao-e-interatividade-progressiva, arquitetura-de-clientes/12-fronteira-entre-cliente-e-back-end, arquitetura-de-clientes/13-interface-dirigida-pelo-servidor, arquitetura-de-clientes/17-performance-web, arquitetura-de-clientes/07-estado-de-servidor-e-busca-de-dados-no-cliente, escalabilidade-e-performance]
---
# Estratégias de renderização

## Conceitos

**Renderizar** é transformar componentes e dados em marcação (HTML) que o navegador exibe. As estratégias diferem em dois eixos: **onde** a marcação é produzida (navegador, servidor de origem, borda da rede, máquina de build) e **quando** (a cada visita, a cada requisição, uma vez no build, de forma periódica ou sob demanda).

Estratégias principais:

- **Renderização no cliente (CSR).** O servidor entrega um documento quase vazio e um pacote de código. O navegador executa o código, busca dados e monta a interface. Conteúdo visível só depois de baixar, analisar e executar código e de concluir as chamadas de dados (cascata). Depois disso, navegação interna é rápida e sem recarregar documento.
- **Renderização no servidor por requisição (SSR).** O servidor executa a interface, busca dados e responde com HTML completo. Conteúdo visível cedo; o custo é computação por requisição e tempo até o primeiro byte maior. O HTML é inerte até o código do cliente assumi-lo (hidratação, ver [11-hidratacao-e-interatividade-progressiva](./11-hidratacao-e-interatividade-progressiva.md)).
- **Geração estática (SSG).** O HTML de cada URL é produzido uma vez, no build, e servido como arquivo. Menor custo e maior cacheabilidade; frescor limitado ao último build e inviável quando o número de URLs é enorme ou imprevisível.
- **Regeneração incremental (ISR).** Páginas estáticas são recriadas depois do build, por tempo (revalidação periódica) ou sob demanda (invalidação por evento). Padrão de servir-velho-enquanto-revalida: a primeira requisição após expirar recebe a cópia antiga e dispara a regeneração em segundo plano; a seguinte recebe a nova. URLs não geradas no build podem ser geradas na primeira visita.
- **Renderização na borda.** O código de renderização roda em nós geograficamente próximos ao usuário, em ambiente com restrições (tempo, memória, APIs disponíveis). Reduz latência de rede; não reduz a distância até os dados se estes ficarem em uma única região.
- **Envio progressivo em fluxo (streaming).** O servidor envia o HTML em pedaços: primeiro a estrutura e o que já está pronto, depois trechos que dependiam de dados lentos, que substituem marcadores de espera no navegador. Desacopla o trecho lento do restante da página.
- **Componentes só de servidor.** Componentes executados exclusivamente no servidor (no build ou na requisição). Seu código e suas dependências não vão ao navegador, não são hidratados e acessam dados diretamente. Só enviam ao cliente o resultado serializado. Não têm estado nem eventos; a interatividade vem de componentes de cliente aninhados. As funções de servidor que o cliente chama a partir deles não são chamadas internas: cada uma é um endpoint público.
- **Pré-renderização parcial (casca estática + buracos dinâmicos).** A rota gera no build uma casca estática (estrutura e conteúdo comum) e deixa marcadores onde entra conteúdo por requisição, enviado em fluxo. A casca vem do cache de borda; o trecho personalizado chega depois.
- **Casca de aplicação (app shell).** Variante de CSR: estrutura mínima de interface é estática e cacheável (inclusive por service worker); o conteúdo é montado no cliente. Bom para repetição de visitas, fraco na primeira.
- **Renderização trissomórfica / híbrida com service worker.** Servidor em fluxo para a primeira carga; service worker renderiza as navegações seguintes reutilizando o mesmo código de templates e rotas.

Métricas afetadas (definições detalhadas em [17-performance-web](./17-performance-web.md)):

- **Tempo até o primeiro byte (TTFB):** SSR por requisição o eleva; estático e cache de borda o minimizam.
- **Primeiro e maior conteúdo visível (FCP, LCP):** melhores com HTML pronto (SSR, estático, fluxo); piores em CSR.
- **Tempo até interatividade / responsividade (TTI, INP, TBT):** dominados pela quantidade de código executado no cliente; hidratação completa e CSR pioram; componentes de servidor e hidratação parcial melhoram.

Modelo mental: renderização é **cache de trabalho**. Quanto mais cedo e mais compartilhado o resultado (build > regeneração > borda > requisição > cliente), mais barato e rápido; quanto mais específico ao usuário e ao instante, mais tarde ele precisa ser produzido. A arquitetura é a escolha do ponto mais cedo possível para cada pedaço de conteúdo, e não uma estratégia única para o sistema.

## Regras

1. **DEVE** escolher a estratégia **por rota** (e, quando o framework permitir, por trecho da página), nunca uma única para a aplicação inteira. Porque: frescor, personalização e tráfego variam entre rotas, e uma estratégia global sacrifica as demais.
2. **DEVE** partir do conteúdo mais compartilhado e mais antigo aceitável: estático primeiro; regeneração se o frescor exigir; servidor por requisição só se o conteúdo depender de dados que mudam a cada visita ou do usuário. Porque: custo de servidor e latência crescem conforme o resultado se torna menos compartilhável.
3. **DEVE** definir, por rota, o **frescor máximo tolerado** (idade aceitável do dado) e derivar daí o intervalo de revalidação ou a invalidação por evento. Porque: sem esse número a escolha entre estático, regeneração e servidor vira palpite.
4. **DEVE** servir HTML com o conteúdo principal para rotas que precisam de indexação por buscadores ou de pré-visualização em redes sociais (estático, regeneração ou servidor). Porque: robôs de pré-visualização geralmente não executam código, e a indexação de páginas só de cliente é mais lenta e menos confiável.
5. **DEVE** manter conteúdo personalizado fora do HTML compartilhado e cacheável: servir casca comum cacheada e preencher o trecho personalizado por fluxo, por componente de servidor dinâmico ou por busca no cliente. Porque: HTML com dado do usuário em cache compartilhado vaza dados entre usuários e destrói a taxa de acerto.
6. **DEVE** tratar qualquer dado dependente de requisição (cookies, cabeçalhos, parâmetros de consulta, identidade) como marca de renderização dinâmica e isolá-lo em um trecho delimitado. Porque: um único acesso a dado de requisição no topo da árvore torna a rota inteira dinâmica.
7. **DEVE** posicionar a leitura de dados lentos ou dinâmicos o mais fundo possível na árvore, atrás de uma fronteira de espera (fallback). Porque: o que está acima da fronteira entra na casca estática ou no primeiro pedaço do fluxo.
8. **DEVE** definir fallbacks de espera com dimensões estáveis ao enviar em fluxo. Porque: a substituição do marcador não deve deslocar o layout (estabilidade visual).
9. **DEVE** garantir que o status HTTP e os cabeçalhos sejam decididos antes do primeiro pedaço do fluxo, ou aceitar que erros depois disso aparecem apenas no corpo. Porque: depois do envio do primeiro byte não se pode mudar o código de status.
10. **DEVE** usar componentes só de servidor para conteúdo que não exige estado nem eventos, e componentes de cliente apenas nas folhas interativas. Porque: cada módulo no lado do cliente entra no pacote e na hidratação.
11. **DEVE** passar do servidor para o cliente apenas dados serializáveis e mínimos, e impedir que módulos com segredos sejam importados no lado do cliente (marcação de módulo só de servidor). Porque: a fronteira serializa tudo que cruza e erros de importação expõem segredos.
12. **DEVE** compartilhar o estado inicial renderizado com o cliente (ou evitar nova busca) quando houver hidratação. Porque: refazer a busca dobra a carga e pode causar divergência visual.
13. **DEVE** em regeneração, manter a última versão válida quando a regeneração falha e tentar de novo na requisição seguinte. Porque: falha de dado de origem não pode derrubar página que já existia.
14. **DEVE** em regeneração com várias instâncias, usar cache de páginas compartilhado ou invalidação coordenada. Porque: com cache por instância, a invalidação sob demanda atinge só a instância que a recebeu e usuários veem versões diferentes.
15. **DEVERIA** preferir intervalos de revalidação longos combinados com invalidação sob demanda por evento de escrita, em vez de intervalos de segundos. Porque: intervalos curtos aproximam o custo do servidor por requisição sem entregar frescor garantido.
16. **DEVERIA** evitar valores não determinísticos (hora atual, aleatórios) em conteúdo estático, ou movê-los para um trecho dinâmico. Porque: eles congelam no build ou na regeneração e produzem inconsistência.
17. **DEVERIA** medir antes de trocar de estratégia (TTFB, LCP, INP em dados de campo por rota). Porque: o gargalo costuma estar em dados, código do cliente ou rede, não na estratégia.
18. **DEVERIA** usar renderização na borda para trechos com pouca dependência de dados (casca, redirecionamentos, personalização leve por cabeçalhos), mantendo a busca pesada de dados perto da fonte. Porque: borda distante do banco troca latência de usuário por latência de dados.
19. **DEVERIA** preferir CSR para áreas autenticadas e muito interativas sem requisito de indexação (painéis, editores), com divisão de código e carga preguiçosa agressivas. Porque: sem indexação nem primeira visita anônima, o ganho de HTML pronto é pequeno e o custo de servidor é evitável.
20. **EVITAR** SSR por requisição para conteúdo idêntico entre usuários e raramente alterado. Porque: paga computação a cada visita por um resultado que poderia ser servido de arquivo.
21. **EVITAR** hidratar a página inteira quando só pequenas ilhas são interativas. Porque: página aparenta pronta mas não responde ("uncanny valley"), e o código executado duplica a renderização (ver [11-hidratacao-e-interatividade-progressiva](./11-hidratacao-e-interatividade-progressiva.md)).
22. **EVITAR** geração estática integral de milhões de URLs no build. Porque: o tempo de build vira gargalo; gere os mais acessados e o restante sob demanda.
23. **EVITAR** deixar o robô de indexação receber um esqueleto sem metadados essenciais (título, descrição, dados estruturados, canônica). Porque: metadados enviados só por fluxo tardio podem não ser lidos por alguns robôs; renderize-os no primeiro pedaço ou renderize a página completa para esses agentes.
24. **EVITAR** diferenciar conteúdo entregue a robôs e a pessoas além do necessário (renderização dinâmica por agente de usuário). Porque: é solução de contorno que duplica caminhos e pode divergir; use-a só como transição para arquitetura dependente de cliente.
25. **DEVE** tratar toda função de servidor invocável pelo cliente como endpoint público: autenticar, autorizar o acesso ao recurso e validar os argumentos dentro da própria função, e manter atualizado o runtime que desserializa essas chamadas. Porque: quem controla o cliente chama a função direto, com qualquer argumento, sem passar pela tela que a esconde; e falha na desserialização já permitiu execução remota de código sem autenticação, inclusive em aplicações que não declaravam nenhuma dessas funções. Ver [fronteira entre cliente e back-end](./12-fronteira-entre-cliente-e-back-end.md) e [validação como defesa](../seguranca-por-design/04-validacao-como-defesa-e-injecao.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Conteúdo igual para todos, muda raramente, conjunto de URLs previsível | Geração estática, servida por rede de distribuição | Regeneração incremental |
| Conteúdo igual para todos, muda por edição editorial ou evento, muitas URLs | Regeneração incremental com invalidação sob demanda por evento de escrita | Revalidação por tempo, se um atraso fixo for aceitável |
| Conteúdo exige dado em tempo real ou muda a cada requisição | SSR por requisição, com fluxo e fronteiras de espera | CSR com casca estática, se não houver indexação |
| Página tem casca comum e um trecho personalizado | Casca estática/cacheada + trecho dinâmico em fluxo ou componente de servidor dinâmico | Busca do trecho no cliente depois do primeiro carregamento |
| Página tem trecho lento que bloqueia o resto | Fluxo: enviar o restante e deixar o trecho lento atrás de fronteira de espera | Paralelizar buscas ou cachear o dado lento |
| Área autenticada, muito interativa, sem indexação | CSR com divisão de código e casca cacheada | SSR somente da primeira tela, se o tempo até conteúdo visível for crítico |
| Indexação ou pré-visualização social é requisito | HTML com conteúdo e metadados no primeiro pedaço (estático, regeneração ou SSR) | CSR com renderização para robôs apenas como medida transitória |
| Usuários distribuídos globalmente e dados pouco variáveis | Estático ou regeneração em cache de borda; borda para personalização leve | SSR em região única, se os dados estão em uma região |
| Dados em uma só região e renderização exige várias consultas | Renderizar perto dos dados (região de origem) e cachear a saída na borda | Replicar dados para regiões, aceitando consistência eventual |
| Componente só exibe dados e não tem eventos ou estado | Componente só de servidor | Componente de cliente na folha interativa |
| Página majoritariamente estática com poucas ilhas interativas | Hidratação parcial ou progressiva (ver tópico 11) | Componentes de servidor + folhas de cliente |
| Instâncias múltiplas com regeneração incremental | Cache de páginas compartilhado ou plataforma que coordena invalidação | Invalidação por tempo curto, aceitando divergência |
| Nenhum requisito de indexação, mas primeira visita precisa ser rápida | SSR/estático da casca + dados no cliente | CSR puro, se o tempo de carga estiver dentro do orçamento |

> Nota (posição minoritária): parte da comunidade defende que, para a maioria dos sites orientados a conteúdo, a combinação mais simples e resiliente é estática pura mais pouca interatividade, e que SSR com hidratação completa "paga duas vezes" (renderiza no servidor e de novo no cliente). Outra parte afirma que a pré-renderização parcial elimina a necessidade de escolher entre estático e dinâmico por rota. A posição dominante nas fontes é a híbrida por rota, medindo antes de decidir; a pré-renderização parcial depende de suporte do framework e do host.

> Nota (posição minoritária): a documentação de plataformas descreve renderização na borda como ganho geral; o artigo de referência de renderização na web não define borda e só trata "cache de borda" de HTML estático. Trate borda como otimização de latência de rede condicionada à localização dos dados, não como estratégia independente.

## Custo operacional: servidor frente a arquivos estáticos

| Aspecto | Estático / regeneração | SSR por requisição | CSR |
|---|---|---|---|
| Computação por visita | Nenhuma (arquivo); regeneração ocasional | Uma renderização por requisição não cacheada | Nenhuma no servidor; computação no dispositivo do usuário |
| Capacidade necessária | Armazenamento e distribuição; escala quase linear em custo baixo | Dimensionada pelo pico de requisições e pelo tempo de renderização | Servidor de arquivos e de dados (API) |
| Latência até o primeiro byte | Baixa e previsível (cache de borda) | Soma de fila, busca de dados e renderização | Baixa (documento mínimo) |
| Falha de dependência | Servem cópia antiga; falha só atrasa atualização | Falha de dado vira erro de página, a menos que haja cache/fallback | Falha de dado aparece como estado de erro na interface |
| Cache | Natural, longo | Possível só para saídas compartilhadas; exige chave correta | Do pacote de código e dos dados no cliente |
| Frescor | Limitado a build/revalidação | Máximo | Máximo (busca ao carregar) |
| Operação | Pipeline de build e invalidação | Runtime de servidor, observabilidade, memória, controle de concorrência | Pipeline de build do pacote |

Orientações de custo:

- SSR cobra por requisição e transfere custo do dispositivo do usuário para o servidor. Vale quando o ganho de visibilidade e indexação supera esse custo, ou quando a saída é cacheada com boa taxa de acerto.
- Uma saída SSR sem variação por usuário deve receber cabeçalhos de cache compartilhado, tornando-a estática na prática.
- Regeneração em segundo plano consome computação adicional no servidor que a disparou; em plataformas cobradas por invocação, isso conta como custo.
- Cache por instância (comum em autohospedagem) multiplica o custo: cada instância regenera a sua cópia.

## Envio progressivo em fluxo e percepção de carregamento

- Sem fluxo, o servidor espera **todos** os dados da página antes do primeiro byte: o tempo até o primeiro byte vira o tempo do dado mais lento.
- Com fluxo, o servidor envia imediatamente o cabeçalho do documento, a estrutura e o que já está pronto; o navegador começa a baixar recursos e a pintar. Trechos lentos chegam depois e substituem os marcadores.
- Efeito: reduz tempo até conteúdo visível percebido e permite ao navegador paralelizar download de estilos e código com o trabalho do servidor. Não reduz o tempo total até o último trecho; apenas o torna não bloqueante.
- Cada fronteira de espera define uma unidade independente de entrega. Granularidade fina melhora a percepção, mas aumenta o número de marcadores e substituições; granularidade grossa reintroduz bloqueio.
- Ordem de chegada pode diferir da ordem visual; o layout deve ser estável com fallbacks do mesmo tamanho.
- Hidratação também pode ser seletiva por fronteira: trechos já chegados hidratam sem esperar os demais (ver tópico 11).
- Limitações: status e cabeçalhos ficam fixados no primeiro pedaço; intermediários que armazenam a resposta inteira em buffer anulam o benefício; metadados tardios podem não ser vistos por alguns robôs.

## Conteúdo personalizado e páginas cacheáveis

Padrões, do mais cacheável ao menos:

1. **Casca cacheada + dados do usuário no cliente.** A casca vem do cache; o cliente busca o trecho do usuário (estado de servidor, ver [07-estado-de-servidor-e-busca-de-dados-no-cliente](./07-estado-de-servidor-e-busca-de-dados-no-cliente.md)). Simples; o trecho personalizado aparece após a hidratação e uma ida à rede.
2. **Casca estática + trecho dinâmico em fluxo.** A casca sai da borda; o servidor completa o trecho personalizado no mesmo carregamento, sem segunda ida do cliente.
3. **Variações limitadas por chave de cache.** Para poucos segmentos (idioma, país, plano, grupo de teste), gere uma versão por segmento e escolha por chave de cache. Nunca use identificador do usuário como chave de uma página pública.
4. **Personalização leve na borda.** Reescrever rota ou escolher variante por cabeçalho/cookie antes do cache.
5. **Servidor por requisição, sem cache compartilhado.** Último recurso, para páginas totalmente individuais.

Regras de segurança: nenhuma resposta com dado de usuário em cache compartilhado sem variação de chave que o isole; cabeçalhos que impeçam o armazenamento compartilhado em respostas autenticadas; teste de regressão que verifica isso.

## Combinação por rota e por trecho

Exemplo de mapa por tipo de página:

| Tipo de página | Estratégia típica |
|---|---|
| Landing, institucional, documentação | Estática |
| Catálogo, artigos, páginas de produto com muitas URLs | Estática dos principais + regeneração incremental e sob demanda; trecho de preço/estoque dinâmico em fluxo |
| Resultados de busca com parâmetros | SSR ou casca + dados no cliente; cachear por consulta se repetida |
| Página inicial logada, feed | Casca + trecho personalizado em fluxo, ou CSR após login |
| Painel administrativo, editor | CSR (casca cacheada, divisão de código) |
| Fluxo de pagamento, formulário longo | SSR da primeira tela + interatividade no cliente; sem cache compartilhado |
| Página de status/tempo real | CSR com canal em tempo real, ou SSR curto + atualização no cliente |

Dentro de uma página: partes estáticas na casca; partes compartilhadas com frescor próprio (cache com tempo de vida por trecho); partes de requisição atrás de fronteira de espera; partes interativas como componentes de cliente.

## Checklist

**Ao planejar**

- [ ] Listei as rotas e classifiquei cada uma: indexável, personalizada, frescor tolerado, tráfego, número de URLs.
- [ ] Defini o frescor máximo por rota e o mecanismo (build, tempo, evento, requisição).
- [ ] Escolhi a estratégia por rota e justifiquei com os requisitos, não por preferência de ferramenta.
- [ ] Decidi onde mora o trecho personalizado e como ele não entra em cache compartilhado.
- [ ] Defini quais componentes são só de servidor e quais precisam de cliente.
- [ ] Listei as funções de servidor que o cliente invoca, com autenticação, autorização e validação dentro de cada uma.
- [ ] Defini a localização do código de renderização em relação aos dados (origem ou borda).
- [ ] Estimei custo de servidor para rotas por requisição (pico, tempo de renderização) e orçamento de TTFB/LCP/INP.
- [ ] Planejei o mecanismo de invalidação (eventos de escrita → rotas afetadas) e o comportamento em falha de regeneração.
- [ ] Defini a estratégia de robôs: metadados no primeiro pedaço, mapa do site, URLs canônicas.

**Ao revisar**

- [ ] Nenhuma resposta com dado de usuário é armazenável em cache compartilhado.
- [ ] Dados de requisição (cookies, cabeçalhos, parâmetros) são lidos dentro de fronteiras delimitadas, não no topo das rotas estáticas.
- [ ] Fallbacks de espera têm dimensões estáveis e não causam deslocamento de layout.
- [ ] Rotas indexáveis entregam conteúdo principal e metadados no HTML inicial.
- [ ] Componentes de cliente estão nas folhas; módulos com segredos não são importáveis pelo cliente.
- [ ] Dados passados de servidor para cliente são serializáveis e mínimos.
- [ ] Valores não determinísticos não estão congelados em páginas estáticas.
- [ ] Regeneração: em falha, mantém a última versão; com várias instâncias, há cache compartilhado ou invalidação coordenada.
- [ ] Medi TTFB, LCP e INP em dados de campo por rota após a mudança.
- [ ] O tempo de build é aceitável; URLs não geradas têm caminho sob demanda.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Toda a aplicação usa uma única estratégia (tudo SSR ou tudo CSR) | Classificar rotas e escolher por rota; manter páginas públicas estáticas e áreas logadas em CSR |
| Página pública com LCP alto e documento inicial quase vazio | Entregar HTML com o conteúdo principal (estático, regeneração ou SSR) |
| SSR de página idêntica para todos, com carga alta no servidor | Gerar estático ou cachear a saída com cabeçalhos compartilhados e regeneração |
| Leitura de cookie ou sessão na raiz de um layout, deixando todas as rotas dinâmicas | Mover a leitura para o menor trecho possível, atrás de fronteira de espera |
| Trecho lento bloqueia o primeiro byte | Enviar em fluxo e isolar o trecho lento em fronteira própria |
| Página aparece pronta, mas cliques não respondem por alguns segundos | Reduzir código executado no cliente: componentes de servidor, hidratação parcial/progressiva |
| Usuário vê dado de outro usuário | Remover o dado do cache compartilhado; variar a chave de cache ou buscar o trecho depois |
| Preço ou estoque desatualizado em página regenerada | Invalidação sob demanda por evento de escrita; trecho dinâmico separado da casca estática |
| Build de horas por milhões de páginas | Gerar os mais acessados e o restante sob demanda com regeneração |
| Alguns usuários veem versão antiga após invalidação com múltiplas instâncias | Cache compartilhado ou invalidação coordenada |
| Renderização na borda com consultas a banco em região distante | Renderizar perto dos dados ou replicar dados; cachear a saída na borda |
| Intervalo de revalidação de 1 segundo para "tempo real" | Trecho dinâmico por requisição ou busca no cliente; ou aumentar o intervalo + invalidação por evento |
| Metadados de indexação só aparecem depois do fluxo tardio | Incluir título, descrição e canônica no primeiro pedaço |
| Duplicação de busca de dados no servidor e no cliente | Serializar o estado inicial e reutilizá-lo; ver tópico 07 |
| Componente de cliente importa módulo com segredo | Marcar módulo como só de servidor para gerar erro em build; passar só dados |
| Renderização para robôs diferente da servida a pessoas, mantida indefinidamente | Migrar para HTML compartilhado (estático ou SSR) |
| Escolha de estratégia sem medição | Medir métricas de campo por rota e decidir conforme o gargalo |

## Exemplo agnóstico

Pseudocódigo de manifesto de rotas e de uma página com casca estática, trecho cacheado e trecho personalizado em fluxo.

```text
# Manifesto de renderização por rota (declarativo)
rotas:
  "/"                    : { modo: estatico }
  "/docs/*"              : { modo: estatico }
  "/produtos/:id"        : { modo: regeneravel,
                             pre_gerar: top_1000_ids,
                             desconhecidos: gerar_sob_demanda,
                             revalidar_apos: 1h,
                             invalidar_em: evento("produto.atualizado", id) }
  "/busca"               : { modo: servidor, cache: por_consulta(60s) }
  "/conta/*"             : { modo: cliente, casca: cacheavel }   # sem indexação
  "/checkout"            : { modo: servidor, cache: nenhum }

# Página de produto: casca + trecho cacheado + trecho por requisição
funcao PaginaProduto(id):
  retorna
    Layout(
      Cabecalho(),                                   # estático
      Detalhes(id),                                  # componente de servidor, cacheado (1h, tag "produto:"+id)
      Fronteira(espera = EsqueletoPreco(altura_fixa)):
        PrecoPersonalizado(id)                       # lê sessão: dinâmico, em fluxo
      ,
      Fronteira(espera = EsqueletoRecomendacoes(altura_fixa)):
        Recomendacoes(id)                            # dado lento: em fluxo
      ,
      BotaoComprar(id)                               # componente de cliente (única folha interativa)
    )

funcao Detalhes(id):                                 # só de servidor, sem estado
  produto = repositorio.buscar(id)                   # acesso direto a dados
  retorna Marcacao(produto.titulo, produto.descricao)

funcao PrecoPersonalizado(id):
  sessao = ler_dado_da_requisicao("sessao")          # torna este trecho dinâmico
  retorna Marcacao(calcular_preco(id, sessao))

# Fluxo de resposta (linha do tempo)
t0   cabeçalho HTTP + <head> com metadados  -> navegador começa a baixar estilos/código
t1   casca + Detalhes (do cache de borda)   -> conteúdo principal visível
t2   marcador de PrecoPersonalizado         -> substituído quando a sessão resolve
t3   marcador de Recomendacoes              -> substituído quando o dado lento chega
# Falha em t3: só a fronteira de Recomendacoes mostra erro; o restante permanece.

# Regeneração: ao receber "produto.atualizado"(id), marcar a cópia de "/produtos/id" como obsoleta;
# a próxima requisição recebe a cópia antiga e dispara regeneração em segundo plano;
# se a regeneração falhar, a última cópia válida continua servida.
```

## Referências

**Livros**

- Lydia Hallie e Addy Osmani, *Learning Patterns* (patterns.dev), seção de padrões de renderização — https://leanpub.com/learningpatterns — embasa: abrangência do livro (padrões de projeto, desempenho e renderização para web) e existência da seção sobre renderização. (não aberto: citado por conhecimento consolidado; abri apenas a página de apresentação, sem o texto dos capítulos) Capítulo: padrões de renderização (CSR, SSR, SSG, ISR, streaming, hidratação progressiva, ilhas). As regras sobre estratégias foram confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- Jason Miller e Addy Osmani, "Rendering on the Web", web.dev — https://web.dev/articles/rendering-on-the-web — embasa: definições de SSR, CSR, estática, pré-renderização, hidratação, fluxo, hidratação progressiva/parcial e trissomórfica; trade-offs de TTFB/FCP/TTI; regra de medir primeiro e combinar por página.
- Philip Walton e equipe, "Time to First Byte (TTFB)", web.dev — https://web.dev/articles/ttfb — embasa: definição e limiares de TTFB; efeito de SSR e CSR sobre o primeiro byte; envio antecipado de cabeçalho.

**Blogs**

- Nenhum blog foi aberto com sucesso (o domínio patterns.dev não resolveu a partir do ambiente de pesquisa). A seção fica vazia em vez de citar fonte não aberta.
- React, "Critical Security Vulnerability in React Server Components" (03/12/2025) — https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components — embasa: execução remota de código sem autenticação na desserialização das chamadas, inclusive em aplicação sem funções de servidor próprias.

**Sites/guias de referência**

- Documentação de componentes de servidor e cliente do Next.js — https://nextjs.org/docs/app/getting-started/server-and-client-components — embasa: o que roda onde, quando usar cada tipo, carga de serialização (payload), composição, provedores de contexto, fronteira só de servidor e prevenção de exposição de segredos.
- Documentação de regeneração incremental do Next.js — https://nextjs.org/docs/app/guides/incremental-static-regeneration — embasa: revalidação por tempo e sob demanda, servir-velho-enquanto-revalida, falha de regeneração mantém última versão, cache por instância, custo de segundo plano, intervalos longos preferíveis.
- Documentação de cache e pré-renderização parcial do Next.js — https://nextjs.org/docs/app/getting-started/caching — embasa: casca estática + trechos dinâmicos em fluxo, dado de requisição como marca de dinamismo, leitura de dados fundo na árvore, valores não determinísticos, comportamento para robôs.
- React, "Server Components" — https://react.dev/reference/rsc/server-components — embasa: componentes executados no build ou na requisição, ausência de hidratação para eles, limitações (sem estado/eventos), composição com componentes de cliente, props serializáveis e promessas, fim de cascatas e de endpoints extras.
- MDN, "SSR" (glossário) — https://developer.mozilla.org/en-US/docs/Glossary/SSR — embasa: definição de SSR, CSR e SSG, benefícios de acessibilidade, robôs e cascata de requisições, e a observação de que sites estáticos podem ser servidos por CDN.
- React, "use server" — https://react.dev/reference/rsc/use-server — embasa: funções de servidor são endpoints expostos, com argumentos controlados pelo cliente; validar e autorizar dentro delas.
