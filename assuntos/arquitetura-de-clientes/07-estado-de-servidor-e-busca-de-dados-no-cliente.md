---
assunto: arquitetura-de-clientes
topico: estado-de-servidor-e-busca-de-dados-no-cliente
resumo: "Dado remoto no cliente é uma cópia emprestada com prazo de validade: modelar estados, revalidação, deduplicação, cancelamento, invalidação, atualização otimista e eliminação de cascatas de requisições."
quando_ler: "ao projetar como uma tela busca, guarda, atualiza e invalida dados vindos do servidor, ou ao diagnosticar telas lentas, dados defasados e respostas fora de ordem"
relacionados: [arquitetura-de-clientes/06-gerencia-de-estado-no-cliente, arquitetura-de-clientes/08-roteamento-e-navegacao-no-cliente, arquitetura-de-clientes/10-estrategias-de-renderizacao, arquitetura-de-clientes/12-fronteira-entre-cliente-e-back-end, arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede, arquitetura-de-clientes/15-persistencia-local-no-cliente, arquitetura-de-clientes/17-performance-web, escalabilidade-e-performance, apis-e-contratos, sistemas-distribuidos-e-consistencia]
---
# Estado de servidor e busca de dados no cliente

## Conceitos

**Estado de servidor.** É o dado cuja fonte de verdade fica no servidor. O cliente guarda apenas uma cópia emprestada, que pode ficar desatualizada a qualquer instante sem que o cliente saiba. **Estado de interface** (aba aberta, modal visível, texto digitado ainda não enviado) pertence ao cliente, nasce e morre nele e nunca fica desatualizado. Tratar os dois com o mesmo mecanismo gera código que copia dado remoto para estado local, perde atualizações e reimplementa à mão carregamento, erro e repetição. Ver [gerência de estado no cliente](./06-gerencia-de-estado-no-cliente.md) para o estado de interface.

**Cópia com prazo de validade.** Cada entrada guardada no cliente tem: chave (identidade da consulta), valor, instante da última busca com sucesso, estado da busca em andamento e último erro. A cópia é **fresca** enquanto o prazo de frescor não vence e **velha** (stale) depois. Velha não significa descartada: significa "pode ser exibida, mas deve ser revalidada".

**Dois eixos independentes de estado.** Confundi-los é a falha de modelagem mais comum.

- Eixo do dado: *sem dado*, *com dado*.
- Eixo da busca: *ociosa*, *em andamento*, *falhou*.
- Combinações úteis: sem dado + em andamento (carregamento inicial, mostrar esqueleto); com dado + em andamento (revalidação em segundo plano, mostrar o dado, no máximo um indicador discreto); com dado + falhou (manter o dado antigo e avisar que a atualização falhou); sem dado + falhou (tela de erro com repetição).
- Um único booleano "carregando" ou um único campo de erro que apaga o dado ao falhar não representa essas quatro situações.

**Servir o velho enquanto revalida (stale-while-revalidate no cliente).** Ao pedir um dado já guardado, o cliente responde na hora com a cópia, mesmo velha, e dispara em segundo plano uma busca de confirmação; quando ela chega, a interface atualiza. Troca um pequeno risco de exibir dado defasado por resposta imediata. É o mesmo princípio que existe em cabeças de cache de rede; aqui ele é aplicado na camada da aplicação, com política própria. Cache de rede e CDN estão em [escalabilidade e performance](../escalabilidade-e-performance/).

**Deduplicação.** Vários consumidores (componentes, rotas) pedem a mesma chave quase ao mesmo tempo. O cliente faz **uma** requisição e entrega o resultado a todos. A deduplicação depende de a chave descrever completamente a consulta.

**Cancelamento e respostas fora de ordem.** Respostas podem chegar em ordem diferente da dos pedidos. Se o usuário digita "ab" e depois "abc", a resposta de "ab" pode chegar depois e sobrescrever a de "abc" (condição de corrida). Soluções: cancelar o pedido obsoleto com um sinal de cancelamento, ou descartar respostas que não correspondem mais à chave atual.

**Invalidação.** Após uma escrita bem-sucedida, as cópias afetadas ficam sabidamente velhas. Invalidar = marcá-las como velhas (e revalidar as que estão visíveis). É a forma barata de manter coerência sem o cliente reimplementar regras do servidor.

**Atualização otimista.** O cliente aplica o efeito esperado da escrita na cópia local antes da confirmação do servidor, para a interface responder instantaneamente. Se a escrita falhar, desfaz. Existem duas formas: (a) **na interface**: mostrar um item provisório derivado do estado da escrita em andamento, sem tocar na cópia; não exige reversão, só rotular o item como pendente e oferecer repetição em caso de falha; (b) **na cópia local**: gravar o valor esperado na cópia compartilhada, guardar o estado anterior e restaurá-lo no erro; todas as telas que leem aquela chave refletem a mudança.

**Cascata de requisições (waterfall).** Uma requisição só começa depois que outra termina. Cada degrau soma pelo menos uma ida e volta de rede. Origens típicas: dado dependente (o identificador vem da resposta anterior), componente pai que só desenha o filho depois de carregar, e carregamento tardio de código que só então dispara a busca. O custo cresce com a latência da rede, não com a largura de banda.

**Busca antecipada (prefetch).** Disparar a busca antes de o consumidor existir: ao passar o ponteiro sobre um link, ao iniciar a navegação, ao carregar a rota ou no servidor durante a renderização. O objetivo é transformar a espera em acerto de cópia local.

**Paginação e listas infinitas no cliente.** Do ponto de vista do cliente, uma lista paginada é uma coleção de páginas, cada uma com cursor ou deslocamento, guardada sob a mesma chave de consulta. O contrato de paginação em si pertence a [apis e contratos](../apis-e-contratos/).

**Assinatura de tempo real, do lado do consumo.** Eventos recebidos por uma conexão persistente não substituem o modelo de cópia: eles são mais uma forma de invalidar ou de gravar diretamente na cópia local. O transporte está em [apis e contratos](../apis-e-contratos/).

## Regras

1. **DEVE** separar estado de servidor de estado de interface e gerenciar o primeiro com uma camada própria de cache de consulta (chave, frescor, revalidação, deduplicação, coleta de lixo). Porque: o dado remoto tem dono externo, pode ficar velho e precisa de política; estado de interface não.
2. **DEVE** tornar a chave da consulta um reflexo completo de tudo que influencia a resposta (identificadores, filtros, ordenação, página, locale, perfil). Porque: chave incompleta devolve dado de outra consulta e quebra a deduplicação; é o equivalente do array de dependências de um efeito.
3. **DEVE** modelar separadamente "tenho dado?" e "estou buscando?/falhou?". Porque: permite exibir dado antigo durante a revalidação e durante falha, sem piscar tela vazia.
4. **DEVE** manter a cópia exibida em erro de revalidação e sinalizar o erro de forma não destrutiva. Porque: um erro transitório de rede não deve apagar informação que o usuário já via.
5. **DEVE** tratar o cancelamento deliberado como fluxo normal: não exibir erro, não registrar como falha, não repetir automaticamente. Porque: cancelar é consequência de navegação ou de nova entrada do usuário.
6. **DEVE** impedir que resposta antiga sobrescreva resposta nova: cancelar a busca obsoleta e, além disso, validar na chegada que a chave ainda é a corrente. Porque: o cancelamento pode não interromper o servidor nem a leitura já em trânsito; a validação na chegada é a garantia final.
7. **DEVE** criar um controle de cancelamento por operação e propagar o sinal pela cadeia de chamadas. Porque: reutilizar um controle já cancelado faz as operações seguintes falharem na hora.
8. **DEVE** definir um prazo de frescor explícito por tipo de dado, em vez de aceitar o padrão (frescor zero, que revalida a cada uso). Porque: o padrão equilibra mal custo e frescor para dados que mudam raramente.
9. **DEVE** invalidar, após escrita bem-sucedida, todas as chaves que a escrita pode ter alterado (por prefixo/família de chaves quando houver), e revalidar as que estão ativas. Porque: sem invalidação a interface mostra o estado anterior à escrita.
10. **DEVE**, numa atualização otimista na cópia local, nesta ordem: cancelar buscas em andamento da mesma chave, guardar o estado anterior, aplicar o valor esperado, e ao falhar restaurar o estado anterior; ao terminar (sucesso ou erro) revalidar com o servidor. Porque: sem cancelar, uma busca em voo sobrescreve o valor otimista; sem a revalidação final, a cópia pode divergir do servidor.
11. **DEVE** usar atualização otimista apenas quando a escrita costuma ter sucesso, o efeito é previsível pelo cliente (sem cálculo, regra de negócio ou identificador gerados no servidor) e a falha é recuperável sem perda para o usuário. Porque: falha frequente ou efeito imprevisível faz a interface mentir e reverter com frequência.
12. **DEVE** buscar em paralelo tudo que for independente e disparar a busca o mais cedo possível (na rota, não no componente folha). Porque: cada degrau serial custa uma ida e volta.
13. **DEVERIA** eliminar dependências entre requisições na origem: o endpoint devolve o conjunto necessário à tela, ou a consulta do pai já inclui o dado do filho, ou a consulta sobe para um nível onde pai e filho são disparados juntos. Porque: é a única forma de remover o degrau em vez de apenas escondê-lo. A forma da API é tratada em [fronteira entre cliente e back-end](./12-fronteira-entre-cliente-e-back-end.md).
14. **DEVERIA** fazer busca antecipada por intenção (ponteiro sobre link, início de navegação, rota ao carregar) para dados cujo uso é provável, e dentro de um orçamento. Porque: troca banda por latência percebida, mas busca antecipada demais gasta rede e bateria.
15. **DEVERIA** deixar o dado velho e o dado em falha visíveis ao código de tela por flags distintas, e não por exceções. Porque: a tela precisa de decisões de apresentação (esqueleto, aviso, repetir), não de controle de fluxo.
16. **DEVERIA** limitar repetição automática (retry) a erros transitórios e idempotentes, com recuo exponencial e jitter, e nunca repetir escrita não idempotente sem chave de idempotência. Porque: repetir escrita pode duplicar efeitos. Ver [apis e contratos](../apis-e-contratos/).
17. **DEVERIA** definir um tempo máximo para cada busca (timeout) combinando-o com o cancelamento manual. Porque: busca pendurada deixa a tela em carregamento indefinido; distinguir expiração de cancelamento pelo usuário no tratamento do erro.
18. **DEVERIA** isolar a busca atrás de uma camada de acesso a dados (repositório/hook/serviço de consulta por tipo de dado) que centraliza chaves, transformações e política de frescor, e que é o único ponto de acesso às fontes remotas. Porque: evita chaves duplicadas e chamadas espalhadas, e permite trocar a fonte sem tocar nas telas.
19. **DEVERIA** expor ao consumidor modelos de dado reduzidos ao que a tela precisa, imutáveis, separados do formato bruto da resposta. Porque: reduz memória, desacopla da API e evita mutações acidentais na cópia compartilhada.
20. **EVITAR** copiar dado de consulta para estado local de componente. Porque: a cópia deixa de receber revalidações e fica velha; se for inevitável (formulário em edição), travar a revalidação daquela chave enquanto a edição durar.
21. **EVITAR** guardar o mesmo dado remoto em dois lugares (cache de consulta e uma loja global de estado). Porque: duas fontes divergem e exigem sincronização manual.
22. **EVITAR** disparar busca dentro de efeito de montagem escrito à mão sem tratamento de cancelamento, deduplicação e descarte de resposta obsoleta. Porque: reproduz, mal, todo o problema que a camada de cache já resolve.
23. **EVITAR** invalidar tudo (limpar o cache inteiro) após qualquer escrita. Porque: gera tempestade de requisições e piscadas; invalidar por família de chaves afetadas.
24. **EVITAR** atualização otimista sobre dados com restrições que só o servidor conhece (cota, estoque, permissão, unicidade). Porque: a reversão será frequente e confusa.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O dado vem do servidor e é lido em várias telas | Cache de consulta compartilhado por chave, com prazo de frescor | Estado local do componente se for lido só em um lugar e descartável |
| O dado muda raramente (catálogo, configuração) | Prazo de frescor longo; revalidar ao reabrir/reconectar | Frescor curto ou zero para dado volátil (saldo, status) |
| O dado muda sozinho no servidor e o usuário precisa ver | Revalidar ao voltar o foco/reconectar; ou assinatura de eventos que invalida a chave | Revalidação periódica só se não houver evento; com pausa quando a tela não está visível |
| O usuário digita e a consulta depende da entrada | Cancelar a busca anterior, aplicar atraso curto (debounce) e validar a chave na chegada | Se o servidor suporta, ainda assim descartar resposta obsoleta no cliente |
| Escrita com resultado previsível e falha rara (curtir, marcar, mover item, editar texto) | Atualização otimista | Aguardar a confirmação e mostrar estado "pendente" |
| O efeito otimista aparece em um único lugar da tela | Forma na interface (item provisório a partir do estado da escrita) | Forma na cópia local se vários pontos precisam refletir a mudança |
| Escrita com resultado calculado ou validado pelo servidor | Sem otimismo; indicar progresso e aplicar o resultado devolvido | Se a resposta traz o novo recurso, gravá-lo direto na cópia em vez de refazer a busca |
| A escrita alterou itens e agregados (lista, contagem, detalhe) | Invalidar a família de chaves afetadas | Gravar a resposta da escrita nas chaves que ela já descreve por completo |
| A consulta B depende do resultado de A | Primeiro tentar remover a dependência (API achatada, elevar a consulta, incluir dado do filho no pai) | Consulta condicionada à presença do valor de A, aceitando o degrau, e medir |
| A rota exige dados e código tardio | Disparar a busca na entrada/transição da rota, em paralelo ao carregamento do código | Aceitar a cascata se o impacto medido for baixo |
| Navegação provável (link visível, hover, próxima página de uma lista) | Busca antecipada por intenção | Nenhuma antecipação se a rede é medida/lenta ou a probabilidade de uso é baixa |
| Lista longa com rolagem | Lista infinita com páginas guardadas sob uma chave, limite de páginas em memória e revalidação página a página | Paginação por botões se o usuário precisa de posição estável e de retorno previsível |
| A busca falhou, mas há cópia local | Exibir a cópia, avisar discretamente, oferecer repetição | Tela de erro com repetição quando não há cópia |
| O usuário está offline | Servir a cópia local e pausar buscas até reconectar; escritas duráveis e conflitos seguem [persistência local no cliente](./15-persistencia-local-no-cliente.md) e [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/) | Mensagem clara de indisponibilidade |

> Nota (posição minoritária): parte dos autores considera o prazo de frescor zero (revalidar sempre ao usar) o padrão mais seguro, por nunca exibir dado defasado por mais de uma ida e volta, e defende subir o prazo só com evidência de custo. A posição dominante em guias de camada de cache de consulta é, na prática, a mesma (padrão zero), mas recomenda ajustar o prazo por tipo de dado. Adote o ajuste explícito.

> Nota (posição minoritária): há quem prefira evitar cache de cliente próprio e deixar o servidor devolver a interface pronta, trocando a lógica de revalidação por renderização no servidor. Isso reduz o problema mas não o elimina para telas interativas. Ver [estratégias de renderização](./10-estrategias-de-renderizacao.md).

## Checklist

**Ao planejar**

- [ ] Cada dado da tela foi classificado como estado de servidor ou estado de interface.
- [ ] Cada tipo de dado remoto tem chave definida, prazo de frescor e política de revalidação (ao reabrir, ao voltar o foco, ao reconectar, periódica, por evento).
- [ ] Os quatro estados (sem dado carregando, com dado revalidando, com dado e falha, sem dado e falha) têm representação visual definida.
- [ ] Foi desenhado o grafo de dependências das requisições da tela e identificado o caminho crítico serial.
- [ ] Toda dependência entre requisições tem justificativa ou plano de remoção (API achatada, elevação, paralelismo).
- [ ] Para cada escrita foi decidido: otimista na interface, otimista na cópia, ou aguardar; e quais famílias de chaves invalida.
- [ ] Escritas repetíveis têm idempotência definida.
- [ ] Orçamento de busca antecipada definido (quais gatilhos, quanto dado, em que rede).
- [ ] Política de limite de memória e coleta de entradas sem consumidor definida.
- [ ] Contrato de paginação (cursor ou deslocamento) conhecido antes de desenhar a lista.

**Ao revisar**

- [ ] Nenhum dado de consulta é copiado para estado local de componente sem justificativa.
- [ ] Toda variável que influencia a resposta está na chave.
- [ ] Buscas vinculadas a entrada do usuário são canceláveis e a resposta é validada contra a chave corrente.
- [ ] Cancelamento não aparece como erro para o usuário nem na telemetria de falhas.
- [ ] Toda busca tem tempo máximo.
- [ ] Após cada escrita, as chaves corretas são invalidadas; nenhuma invalidação total desnecessária.
- [ ] Atualização otimista cancela buscas em voo, guarda o estado anterior, reverte no erro e revalida no fim.
- [ ] A aba de rede da tela principal não mostra degraus seriais evitáveis nem requisições duplicadas.
- [ ] Erros transitórios têm repetição com recuo; erros de contrato ou autorização não são repetidos.
- [ ] O dado exibido em erro de revalidação não foi apagado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Componente copia o resultado da busca para estado local e a tela não atualiza depois | Ler direto da camada de cache; congelar a revalidação apenas durante edição |
| Tela pisca vazia ao trocar filtro ou ao falhar uma atualização | Manter o dado anterior como espaço reservado e separar eixos de dado e de busca |
| Resultado da busca "abc" é substituído por resultado de "ab" | Cancelar a busca anterior e validar a chave na chegada |
| Mensagem de erro aparece ao navegar rápido entre telas | Tratar cancelamento como não erro |
| A mesma chamada aparece 3 vezes na aba de rede ao abrir uma tela | Deduplicar por chave; elevar a consulta para um único dono |
| Lista de itens e detalhe só aparecem após duas ou três idas e voltas seriais | Achatar a API, elevar consultas, buscar na rota em paralelo |
| Pai exibe "carregando" e só então monta o filho, que dispara sua própria busca | Elevar a busca do filho ou antecipá-la na rota |
| Depois de salvar, a lista continua mostrando o valor antigo | Invalidar a família de chaves afetadas ou gravar a resposta na cópia |
| Após uma ação otimista falha, a interface mostra o valor errado indefinidamente | Guardar estado anterior, restaurar no erro e revalidar no fim |
| Curtir/mover é otimista, mas 30% das escritas falham e o item pula | Remover o otimismo; mostrar pendente |
| Invalidação total após qualquer escrita causa rajada de requisições | Invalidar por prefixo de chave afetado |
| Busca disparada a cada tecla | Atraso curto (debounce) e cancelamento |
| Busca antecipada de todo link visível consome banda e bateria | Antecipar só por intenção e dentro de orçamento |
| Toda tela refaz a busca ao reabrir mesmo com dado recente | Prazo de frescor por tipo de dado |
| Repetição automática de escrita causa duplicidade | Chave de idempotência; não repetir escrita não idempotente |
| Dado remoto em loja global e também em cache de consulta, divergentes | Uma única fonte: o cache de consulta |
| Lista infinita cresce sem limite e a aba consome memória | Limite de páginas em memória e descarte das mais distantes |

## Exemplo agnóstico

Pseudocódigo da camada de cache de consulta, com deduplicação, cancelamento, frescor, invalidação e atualização otimista.

```
cache: Mapa<ChaveSerializada, Entrada>
Entrada = { valor?, buscadoEm?, erro?, estadoBusca: ociosa|buscando|falhou,
            promessaEmVoo?, controleCancelamento?, frescorMs }

funcao ler(chave, opcoes):
    e = cache.obter(serializar(chave)) ou criarEntrada(chave, opcoes.frescorMs)
    se e.valor existe e agora() - e.buscadoEm < e.frescorMs:
        retornar e                          // fresca: nada de rede
    revalidar(chave)                        // velha ou sem dado
    retornar e                              // devolve já o dado velho, se houver

funcao revalidar(chave):
    e = cache.obter(serializar(chave))
    se e.promessaEmVoo existe: retornar e.promessaEmVoo      // deduplicação
    ctrl = novoControleCancelamento()
    e.controleCancelamento = ctrl
    e.estadoBusca = buscando
    p = buscar(chave, sinal=ctrl.sinal, tempoMax=5s)
    e.promessaEmVoo = p
    p.entao(valor):
        se ctrl.cancelado ou e.controleCancelamento != ctrl: retornar  // resposta obsoleta
        e.valor = valor; e.buscadoEm = agora(); e.erro = nulo; e.estadoBusca = ociosa
    p.aoFalhar(erro):
        se ctrl.cancelado: retornar                       // cancelamento nao e erro
        e.erro = erro; e.estadoBusca = falhou             // valor antigo permanece
    p.aoTerminar: e.promessaEmVoo = nulo

funcao cancelar(chave):
    e = cache.obter(serializar(chave))
    se e.controleCancelamento: e.controleCancelamento.cancelar()
    e.promessaEmVoo = nulo; e.estadoBusca = ociosa

funcao invalidarPrefixo(prefixo):
    para cada (k, e) em cache onde k comeca com prefixo:
        e.buscadoEm = nulo                                  // marca como velha
        se existeConsumidorAtivo(k): revalidar(k.chave)

funcao escrever(operacao, chaveAfetada, aplicarOtimista, aoDesfazer):
    cancelar(chaveAfetada)                                  // evita sobrescrever o otimista
    anterior = copiaProfunda(cache.obter(serializar(chaveAfetada)).valor)
    cache.obter(...).valor = aplicarOtimista(anterior)
    tentar:
        resposta = executar(operacao)
    falhar com erro:
        cache.obter(...).valor = anterior                   // reversao
        aoDesfazer(erro)                                    // avisar o usuario
    finalmente:
        invalidarPrefixo(prefixoDe(chaveAfetada))           // alinhar com o servidor

// Carregamento de tela sem cascata
funcao aoEntrarNaRota(rota):
    // dispara em paralelo, antes de montar qualquer componente
    paralelo(
        ler(["usuario", rota.usuarioId]),
        ler(["projetos", {usuarioId: rota.usuarioId, pagina: 1}]),  // nao depende da resposta do usuario
        carregarCodigoDaTela()
    )
```

Chave `["projetos", {usuarioId, pagina}]`: o prefixo `["projetos"]` permite invalidar todas as páginas de uma vez após criar um projeto.

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking*, sumário e capítulos de latência, TCP, HTTP/1.x, HTTP/2 e "Optimizing Application Delivery" — https://hpbn.co/ — embasa: a latência (idas e voltas), e não a largura de banda, domina o carregamento; cada degrau serial de requisição soma uma ida e volta; reduzir idas e voltas é a alavanca principal. Aberto apenas o sumário e a descrição; o texto dos capítulos (não aberto: citado por conhecimento consolidado) e a regra foi confirmada pelas fontes abertas de cascata abaixo.

**Artigos/papers**

- IETF, *RFC 5861: HTTP Cache-Control Extensions for Stale Content* — https://www.rfc-editor.org/rfc/rfc5861 — embasa: semântica de servir conteúdo velho enquanto se revalida de forma não bloqueante e de usar conteúdo velho em caso de erro, dentro de janelas limitadas; base conceitual da política de revalidação no cliente.

**Blogs**

- TkDodo (Dominik Dorfmeister), *Practical React Query* — https://tkdodo.eu/blog/practical-react-query — embasa: dado de servidor é emprestado e pertence ao servidor; prazo de frescor versus tempo de retenção; revalidação em segundo plano; chave de consulta como dependências; não copiar dado de consulta para estado local; consultas dependentes condicionadas.

**Sites/guias de referência**

- TanStack Query, *Optimistic Updates* — https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates — embasa: as duas formas de atualização otimista (pela interface e pela cópia), cancelamento de buscas em voo, snapshot, reversão no erro e revalidação ao final.
- TanStack Query, *Request Waterfalls* — https://tanstack.com/query/latest/docs/framework/react/guides/request-waterfalls — embasa: tipos de cascata (consultas seriais, componentes aninhados, código tardio), achatar a API, elevar consultas, busca antecipada na rota, paralelismo.
- TanStack Query, *Query Invalidation* — https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation — embasa: invalidação marca a cópia como velha, revalida as ativas, correspondência por prefixo de chave e por predicado.
- MDN Web Docs, *AbortController* (e AbortSignal, timeout e AbortError) — https://developer.mozilla.org/en-US/docs/Web/API/AbortController — embasa: cancelamento de requisição, tratar cancelamento como não erro, distinguir expiração, um controle por operação, propagar o sinal.
- web.dev, *Keeping things fresh with stale-while-revalidate* — https://web.dev/articles/stale-while-revalidate — embasa: equilíbrio entre imediatismo e frescor; adequação para dados que mudam em intervalos conhecidos.
- Android Developers, *Data layer* — https://developer.android.com/topic/architecture/data-layer — embasa: repositório como ponto de acesso único, fonte única de verdade, modelos expostos imutáveis e reduzidos, operações vinculadas à tela versus ao app, erros expostos pela camada de dados, cache em memória.
