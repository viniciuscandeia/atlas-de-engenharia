---
assunto: arquitetura-de-clientes
tipo: registro-bruto-de-fontes
---
# Fontes abertas: arquitetura-de-clientes

Registro bruto das URLs abertas na pesquisa, sem duplicatas, agrupadas por tipo. Cada linha traz os tópicos que a usaram (número do tópico) e o que ela embasa. Livros marcados como "texto não aberto" tiveram só catálogo ou apresentação lida.

## Tópicos

| Nº | Tópico |
|---|---|
| 01 | Fundamentos |
| 02 | Componentização |
| 03 | Sistemas de design |
| 04 | Modularização |
| 05 | Front-ends independentes |
| 06 | Estado no cliente |
| 07 | Estado de servidor |
| 08 | Roteamento |
| 09 | Formulários |
| 10 | Renderização |
| 11 | Hidratação |
| 12 | Fronteira com back-end |
| 13 | Interface dirigida pelo servidor |
| 14 | Estados de interface e rede |
| 15 | Persistência local |
| 16 | Build e compatibilidade |
| 17 | Performance web |
| 18 | Performance mobile |
| 19 | Acessibilidade |
| 20 | Internacionalização de texto |
| 21 | Clientes móveis |
| 22 | Distribuição móvel |
| 23 | Versões antigas em campo |
| 24 | Observabilidade |
| 25 | Antipadrões e critérios |

## Livros (24)

- http://www.unicode.org/versions/Unicode18.0.0/core-spec/chapter-9/ | tópicos 20 | The Unicode Standard cap. 9: bidi, espelhamento de glifos, dígitos em RTL
- https://abookapart.com/products/responsible-javascript | tópicos 16, 25 | Responsible JavaScript: temas (build, terceiros); sumário não aberto; Responsible JavaScript: custo do JS, uso progressivo, terceiros
- https://atomicdesign.bradfrost.com/chapter-2/ | tópicos 02, 03 | modelo em níveis do Atomic Design como modelo mental; níveis atômicos como modelo mental, páginas como teste do sistema
- https://atomicdesign.bradfrost.com/chapter-5/ | tópicos 03 | sistema como produto vivo, governança, depreciação gradual, comunicação
- https://bitrise.io/blog/post/building-mobile-apps-at-scale-download-e-book | tópicos 22 | apresentação do livro de Orosz (capítulos não abertos)
- https://hpbn.co/ | tópicos 07, 17 | latência e idas e voltas como gargalo (só sumário aberto); índice do livro
- https://hpbn.co/brief-history-of-http/ | tópicos 17 | limites do HTTP/1.x e motivação do HTTP/2
- https://hpbn.co/mobile-networks/ | tópicos 18 | estados do rádio, cauda de energia, latência móvel, agrupamento de requisições
- https://hpbn.co/optimizing-for-mobile-networks/ | tópicos 01 | bateria, rajadas, evitar consultas periódicas, rede variável e falha como normal
- https://hpbn.co/primer-on-latency-and-bandwidth/ | tópicos 01, 17 | latência como gargalo, piso físico, limiares de percepção humana; latência como gargalo, componentes de latência
- https://inclusive-components.design/ | tópicos 02, 19 | acessibilidade como parte do contrato do componente; componentes inclusivos a partir de semântica nativa
- https://inclusive-components.design/notifications/ | tópicos 19 | regiões anunciadas
- https://inclusive-components.design/tooltips-toggletips/ | tópicos 19 | dica flutuante x botão revelador
- https://leanpub.com/learningpatterns | tópicos 10 | Learning Patterns: só a página de apresentação (texto não aberto)
- https://manning.com/books/micro-frontends-in-action | tópicos 05 | descrição oficial do livro de Geers (texto não aberto)
- https://resilientwebdesign.com/ | tópicos 08, 11, 14 | índice do livro; links e melhoria progressiva (apoio fraco); sumário do livro e camadas/resiliência (capítulos não abertos); índice e estrutura do livro Resilient Web Design
- https://resilientwebdesign.com/chapter2/ | tópicos 08 | tolerância a erros e elemento de link como base da web
- https://resilientwebdesign.com/chapter5/ | tópicos 01, 14, 25 | melhoria progressiva, camadas, detecção de recurso, essencial sobrevive à falha das melhorias; camadas, aprimoramento progressivo e núcleo versus aprimoramento; camadas e melhoria progressiva
- https://www.google.com/books/feeds/volumes?q=Building+Mobile+Apps+at+Scale+Orosz | tópicos 13 | metadados e escopo do livro de Orosz (capítulos não abertos)
- https://www.google.com/books/feeds/volumes?q=intitle:observability+engineering+inauthor:majors | tópicos 24 | catálogo de Observability Engineering (texto não aberto)
- https://www.google.com/books/feeds/volumes?q=isbn:9781492034025 | tópicos 12 | registro bibliográfico de Building Microservices (apenas metadados)
- https://www.mobileatscale.com/ | tópicos 04 | página oficial do livro de Orosz: lista de capítulos relevantes
- https://www.oreilly.com/library/view/building-micro-frontends/9781492082989/ch03.html | tópicos 05 | livro de Mezzalira (página 403, não aberto; conteúdo confirmado por outras fontes)
- https://www.smashingmagazine.com/printed-books/form-design-patterns | tópicos 09 | sumário de Form Design Patterns (Adam Silver): uma coisa por página, validação, formulários longos

## Artigos (77)

- https://www.nngroup.com/articles/fitts-law/ | tópicos 19 | lei de Fitts: distância e tamanho, borda de tela em mouse x toque
- https://alistapart.com/article/inline-validation-in-web-forms/ | tópicos 09 | momento da validação inline, mensagens persistentes, limites do estudo
- https://alistapart.com/article/understandingprogressiveenhancement/ | tópicos 11 | camadas da melhoria progressiva e diferença para degradação elegante
- https://arxiv.org/abs/2411.19472 | tópicos 05 | catálogo de 12 antipadrões validado com profissionais (só o resumo)
- https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html | tópicos 04 | regra de dependência e fronteiras
- https://cldr.unicode.org/index/cldr-spec/plural-rules | tópicos 20 | categorias de plural
- https://curtclifton.net/papers/MoseleyMarks06a.pdf | tópicos 06 | estado essencial e acidental (Out of the Tar Pit; lido via pdftotext, parcial)
- https://developer.android.com/develop/background-work/background-tasks | tópicos 21 | categorias e critérios de trabalho em segundo plano
- https://developer.android.com/develop/background-work/background-tasks/broadcasts | tópicos 21 | receptores de eventos de vida curta, escopo de registro
- https://developer.android.com/develop/ui/compose/layouts/adaptive/window-size-classes | tópicos 21 | classes de tamanho de janela e dobráveis
- https://developer.android.com/guide/components/activities/state-changes | tópicos 21 | mudança de configuração versus morte do processo, restauração de estado
- https://developer.android.com/topic/architecture | tópicos 01, 21 | restrições de plataforma, fonte única de verdade, fluxo unidirecional, camadas; camadas, fonte única de verdade, fluxo unidirecional, não guardar estado em componentes
- https://developer.android.com/topic/performance/baselineprofiles/overview | tópicos 18 | perfis pré-compilados e perfis de partida
- https://developer.android.com/topic/performance/vitals/launch-time | tópicos 18 | partida fria/morna/quente, TTID/TTFD, causas e correções
- https://developer.android.com/training/permissions/requesting | tópicos 21 | permissões em contexto, recusa, degradação, uso único
- https://developer.apple.com/documentation/uikit/managing-your-app-s-life-cycle | tópicos 21 | estados do aplicativo e salvar ao entrar em segundo plano (extração parcial)
- https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM | tópicos 03 | encapsulamento de estilos e seus limites
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@layer | tópicos 03 | camadas de cascata e precedência
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/color-scheme | tópicos 03 | esquemas de cor e preferência do sistema
- https://developers.soundcloud.com/blog/quality-mobile-trains | tópicos 22 | trem quinzenal, corte de ramo, capitães, hotfix, rollout em etapas
- https://docs.aws.amazon.com/prescriptive-guidance/latest/micro-frontends-aws/composition-approaches.html | tópicos 05 | composição no cliente, na borda e no servidor, manifesto de descoberta
- https://firebase.google.com/docs/cloud-messaging/customize-messages/set-message-type | tópicos 21 | cargas de notificação e de dados por estado do aplicativo
- https://github.com/reactwg/react-18/discussions/37 | tópicos 11 | hidratação seletiva e SSR em fluxo
- https://github.com/tc39/proposal-signals | tópicos 06 | sinais, valores calculados, avaliação preguiçosa, memoização, push-pull (proposta, não norma)
- https://martinfowler.com/articles/headless-component.html | tópicos 02 | componente headless, APIs, vantagens e custos
- https://martinfowler.com/articles/micro-frontends.html | tópicos 05, 25 | definição, integração, estilo, comunicação, custos, quando adotar; quando front-ends independentes se justificam, custos e armadilhas
- https://martinfowler.com/articles/modularizing-react-apps.html | tópicos 02, 04 | camadas, apresentação pura, orquestração, gateway, sinais de problema; separar interface e lógica, domínio sem interface, camada anticorrupção
- https://martinfowler.com/bliki/PresentationDomainDataLayering.html | tópicos 01, 04 | camadas apresentação, domínio e dados; times por camada como antipadrão; três camadas, direção de dependência, fatiamento vertical
- https://remix.run/blog/lazy-loading-routes | tópicos 08 | cachoeiras e carga paralela de código e dados por rota
- https://samnewman.io/patterns/architectural/bff/ | tópicos 12 | quando usar BFF, propriedade, número de BFFs, agregação, armadilhas
- https://sentry.io/answers/chunk-load-errors-javascript | tópicos 16 | erros de carregamento de bloco após deploy
- https://unicode.org/reports/tr9/ | tópicos 20 | algoritmo bidirecional, isolamento, direção base
- https://v8.dev/blog/cost-of-javascript-2019 | tópicos 16, 17 | custo de JavaScript por classe de aparelho; custo de JS e divisão de pacotes
- https://web.dev/articles/apply-instant-loading-with-prpl | tópicos 16 | PRPL, divisão por rota
- https://web.dev/articles/content-visibility | tópicos 17 | renderização adiada
- https://web.dev/articles/fetch-priority | tópicos 17 | prioridade e pré-carga
- https://web.dev/articles/font-best-practices | tópicos 17 | fontes
- https://web.dev/articles/http-cache | tópicos 16 | URLs com hash e revalidação do documento
- https://web.dev/articles/identify-slow-third-party-javascript | tópicos 16 | medição de custo de terceiros
- https://web.dev/articles/lab-and-field-data-differences | tópicos 24 | divergência lab × campo e uso de cada um
- https://web.dev/articles/off-main-thread | tópicos 17 | threads auxiliares
- https://web.dev/articles/offline-cookbook | tópicos 14, 15 | estratégias de cache e rede, lie-fi e UX de dado desatualizado; estratégias de cache, momentos de armazenamento, versionamento e limpeza
- https://web.dev/articles/optimize-cls | tópicos 17 | causas e correções de CLS
- https://web.dev/articles/optimize-inp | tópicos 17 | fases do INP
- https://web.dev/articles/optimize-lcp | tópicos 17 | sub-partes do LCP
- https://web.dev/articles/optimize-long-tasks | tópicos 17 | tarefas longas e ceder a thread
- https://web.dev/articles/optimizing-content-efficiency-javascript-startup-optimization | tópicos 17 | custo de JS
- https://web.dev/articles/optimizing-content-efficiency-loading-third-party-javascript | tópicos 17 | terceiros
- https://web.dev/articles/performance-budgets-101 | tópicos 16, 17 | orçamento de desempenho e imposição no pipeline; orçamentos
- https://web.dev/articles/rail | tópicos 17 | orçamentos RAIL
- https://web.dev/articles/reduce-javascript-payloads-with-code-splitting | tópicos 16 | pontos de divisão de código
- https://web.dev/articles/reduce-javascript-payloads-with-tree-shaking | tópicos 16 | eliminação de código não usado
- https://web.dev/articles/rendering-on-the-web | tópicos 01, 10, 11, 25 | trade-offs de renderização, custo de script em aparelho fraco; definições de SSR, CSR, estática, hidratação, fluxo; trade-offs de TTFB, FCP e TTI; custo da hidratação, hidratação progressiva e parcial, trisomórfica; trade-offs de renderização e medir gargalos antes de escolher
- https://web.dev/articles/service-worker-lifecycle | tópicos 15 | instalação, espera, ativação, versionamento e limpeza de caches
- https://web.dev/articles/storage-for-the-web | tópicos 15 | mecanismos, cotas, persistência, despejo e estouro de cota
- https://web.dev/articles/ttfb | tópicos 10 | definição e limiares de TTFB; efeito de SSR e CSR
- https://web.dev/articles/virtualize-long-lists-react-window | tópicos 17 | virtualização
- https://web.dev/articles/vitals | tópicos 01, 17, 24 | limiares, percentil 75, campo versus laboratório; métricas e metas; percentil 75 por dispositivo e necessidade de RUM próprio
- https://web.dev/learn/performance/image-performance | tópicos 17 | imagens
- https://webaim.org/projects/million/ | tópicos 19 | falhas mais comuns e efeito de ARIA
- https://www.designtokens.org/tr/2025.10/format/ | tópicos 03 | versão 2025.10, relatório final do grupo comunitário, estável: formato de tokens, aliases, tipo herdável, marca de depreciação
- https://www.designtokens.org/tr/drafts/format/ | tópicos 03 | rascunho de edição da mesma especificação, ainda em mudança
- https://www.gatsbyjs.com/blog/2019-07-11-user-testing-accessible-client-routing/ | tópicos 19 | foco em navegação client-side
- https://www.industrialempathy.com/posts/version-skew/ | tópicos 16 | estratégias contra version skew
- https://www.infoq.com/presentations/mobile-server-driven-ui-scale | tópicos 13 | gerações de SDUI, esquema como árvore de expressões, cache offline, custos
- https://www.nngroup.com/articles/response-times-3-important-limits/ | tópicos 14 | limiares de 0,1 s, 1 s e 10 s e indicadores de progresso
- https://www.rfc-editor.org/rfc/rfc1122#section-1.2.2 | tópicos 12, 23 | princípio da robustez e enumerações desconhecidas; princípio da robustez e leitor tolerante
- https://www.rfc-editor.org/rfc/rfc5861 | tópicos 07 | semântica de stale-while-revalidate e stale-if-error
- https://www.w3.org/International/articles/article-text-size | tópicos 20 | expansão de texto por tamanho
- https://www.w3.org/International/articles/inline-bidi-markup/ | tópicos 20 | isolamento de texto dinâmico com marcação
- https://www.w3.org/International/questions/qa-html-language-declarations | tópicos 20 | declaração de idioma e direção
- https://www.w3.org/Provider/Style/URI | tópicos 08 | durabilidade e desenho de endereços
- https://www.w3.org/TR/WCAG22/ | tópicos 19 | POUR, níveis, critérios e valores numéricos
- https://www.w3.org/TR/accname-1.2/ | tópicos 19 | cálculo de nome acessível
- https://www.w3.org/TR/navigation-timing-2/ | tópicos 24 | marcos de tempo de navegação
- https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ | tópicos 03, 19 | foco, teclado e semântica de diálogo modal; contrato do diálogo modal
- https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/ | tópicos 03, 19 | papel semântico é promessa, teclado obrigatório; princípios ARIA

## Blogs (39)

- https://lawsofux.com/teslers-law/ | tópicos 12 | lei de Tesler: complexidade inerente deslocada; crítica de Tognazzini
- https://adamsilver.io/blog/the-problem-with-disabled-buttons-and-what-to-do-instead/ | tópicos 09 | manter botão de envio habilitado
- https://alphagov.github.io/accessibility-tool-audit/ | tópicos 19 | limites das ferramentas automáticas
- https://baymard.com/blog/inline-form-validation | tópicos 09 | evitar validação prematura, erro atualizado a cada tecla, campos interdependentes
- https://bbc.github.io/gel/foundations/routing | tópicos 08 | foco, título, item ativo e histórico em SPAs
- https://bitrise.io/blog/post/q-and-a-on-building-apps-at-scale-part-1 | tópicos 23 | force upgrade no Uber (Orosz), janela suave, aposentar APIs antigas
- https://blog.pragmaticengineer.com/10-engineering-challenges-due-to-the-nature-of-mobile-applications/ | tópicos 21, 23, 25 | desafios móveis: estado, push como link profundo, versões, fragmentação; cauda longa, ausência de reversão, force upgrade, compatibilidade do backend; desafios móveis: versões antigas, irreversibilidade, acessibilidade, fragmentação
- https://blog.pragmaticengineer.com/shipping-to-production/ | tópicos 22 | rollout por etapas, critérios, interrupção automática, plano de reversão
- https://bradfrost.com/blog/post/design-system-versioning-single-library-or-individual-components/ | tópicos 03 | granularidade de versionamento
- https://csswizardry.com/2018/11/css-and-network-performance/ | tópicos 17 | CSS bloqueante
- https://engineering.careem.com/posts/app-engine-server-driven-ui | tópicos 13 | cliente como renderizador fino e ferramenta de autoria
- https://engineeringblog.yelp.com/2021/11/building-a-server-driven-foundation-for-mobile-app-development.html | tópicos 13 | tela, componentes, ações genéricos, versionamento por componente
- https://gomakethings.com/how-to-accessibly-disable-a-form-button-when-submitting-with-ajax-using-vanilla-js/ | tópicos 09 | guarda de envio e região de status
- https://hidde.blog/accessible-page-titles-in-a-single-page-app/ | tópicos 08 | título, foco e anúncio em SPAs
- https://infrequently.org/2025/11/performance-inequality-gap-2026/ | tópicos 16, 17 | orçamento e dispositivo de base; dispositivo/rede de referência e orçamentos em bytes
- https://infrequently.org/2024/11/if-not-react-then-what/ | tópicos 25 | regra de partida para SPA, escolha por tipo de app, dados de campo, reversibilidade
- https://jasonformat.com/islands-architecture/ | tópicos 11 | definição de ilhas e relação com hidratação progressiva e melhoria progressiva
- https://kentcdodds.com/blog/application-state-management-with-react | tópicos 02, 06 | colocation de estado, composição antes de contexto; colocalização, elevação de estado, cache de servidor separado de estado de interface
- https://launchdarkly.com/docs/tutorials/make-source-maps-public | tópicos 16 | posição minoritária sobre mapas públicos
- https://martinfowler.com/bliki/TolerantReader.html | tópicos 12 | leitor tolerante, centralização da leitura do payload
- https://martinfowler.com/eaaDev/uiArchs.html | tópicos 06 | apresentação separada, sincronização por observador, modelo de apresentação
- https://nathanacurtis.substack.com/p/naming-tokens-in-design-systems-9e86c7444676 | tópicos 03 | nomeação e promoção de tokens, tema separado de modo
- https://rtlstyling.com/posts/rtl-styling | tópicos 20 | o que espelhar, armadilhas RTL
- https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction | tópicos 02 | duplicar antes de abstrair
- https://tkdodo.eu/blog/practical-react-query | tópicos 07 | server state, frescor, chaves, revalidação
- https://webaim.org/projects/screenreadersurvey10/ | tópicos 19 | matriz de tecnologias assistivas
- https://www.builder.io/blog/hydration-is-pure-overhead | tópicos 11 | o que o servidor descarta, push versus pull, retomada
- https://www.figma.com/blog/design-systems-104-making-metrics-matter/ | tópicos 03 | métricas de adoção
- https://www.infoq.com/news/2025/04/microfrontend-best-practices | tópicos 05 | heurísticas, hospedeiro mínimo, antipadrões
- https://www.infoq.com/podcasts/microfrontends-heuristics-patterns-antipatterns | tópicos 05 | quando não usar, divisão por comportamento, migração, plataforma
- https://www.nngroup.com/articles/empty-state-interface-design/ | tópicos 14 | funções do estado vazio
- https://www.nngroup.com/articles/skeleton-screens/ | tópicos 14 | quando usar esqueleto, giratório e barra de progresso
- https://www.revenuecat.com/blog/engineering/server-driven-android-sdk | tópicos 13 | pipeline em três estágios, subárvore fallback, condição desconhecida
- https://www.thoughtworks.com/radar/techniques/micro-frontends | tópicos 05 | histórico de anéis do radar
- https://www.uber.com/blog/plugins | tópicos 04 | módulos de funcionalidade isolados, ponto de plug-in, ganhos de compilação
- https://www.uxpin.com/studio/blog/managing-teams-large-scale-design-systems/ | tópicos 03 | modelos central, federado e híbrido
- https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components | tópicos 10 | execução remota de código na desserialização de chamadas a funções de servidor
- https://tkdodo.eu/blog/concurrent-optimistic-updates-in-react-query | tópicos 07 | revalidar só quando termina a última escrita relacionada
- https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ | tópicos 15 | despejo em sete dias e contador próprio do aplicativo na tela inicial

## Sites (123)

- https://lawsofux.com/fittss-law/ | tópicos 19 | lei de Fitts: origem 1954, tamanho e espaçamento de alvos de toque
- https://en.wikipedia.org/wiki/Law_of_conservation_of_complexity | tópicos 12 | conservação da complexidade e objeção de Tognazzini
- http://single-spa.js.org/docs/microfrontends-concept/ | tópicos 05 | ciclo de montagem, instância única, DOM não compartilhado
- https://almanac.httparchive.org/en/2024/javascript | tópicos 25 | dados de campo de peso de JS, terceiros e diferença móvel/desktop
- https://design-system.service.gov.uk/community/ | tópicos 03 | contribuição e proposta de componentes
- https://design-system.service.gov.uk/components/error-summary/ | tópicos 09 | resumo de erros, foco e links
- https://design-system.service.gov.uk/components/text-input/ | tópicos 09 | tipo numérico, teclado, autocomplete, spellcheck
- https://design-system.service.gov.uk/patterns/question-pages/ | tópicos 09 | uma pergunta por página, voltar, progresso
- https://design-system.service.gov.uk/patterns/validation/ | tópicos 09 | validar no envio, resumo de erros, posição minoritária
- https://developer.android.com/develop/ui/compose/mental-model | tópicos 02 | interface declarativa como função do estado
- https://developer.android.com/guide/navigation/principles | tópicos 08 | destino inicial, pilha de destinos, pilha sintética
- https://developer.android.com/guide/playcore/in-app-updates | tópicos 23 | fluxos de atualização flexível e imediato
- https://developer.android.com/guide/playcore/in-app-updates/kotlin-java | tópicos 23 | prioridade de atualização, dias de defasagem, retomada e recusa do fluxo
- https://developer.android.com/guide/topics/ui/accessibility/principles | tópicos 19 | acessibilidade móvel nativa
- https://developer.android.com/privacy-and-security/keystore | tópicos 15 | cofre de chaves protegido por hardware e uso com autenticação
- https://developer.android.com/studio/publish/app-signing | tópicos 22 | duas chaves, reset da chave de envio, custódia, validade
- https://developer.android.com/studio/publish/versioning | tópicos 22 | número de compilação monotônico, proteção contra rebaixamento
- https://developer.android.com/topic/architecture/data-layer | tópicos 07 | camada de dados, fonte única de verdade, tipos de operação
- https://developer.android.com/topic/architecture/domain-layer | tópicos 04 | domínio opcional e restrição de acesso a dados
- https://developer.android.com/topic/architecture/recommendations | tópicos 01 | recomendações como orientação adaptável, domínio opcional
- https://developer.android.com/topic/architecture/ui-layer/stateholders | tópicos 06 | estado de tela e de elemento, state holders, estado o mais baixo possível
- https://developer.android.com/topic/libraries/architecture/saving-states | tópicos 08 | restauração de estado após encerramento do processo
- https://developer.android.com/topic/modularization | tópicos 04 | definição, benefícios e armadilhas de granularidade
- https://developer.android.com/topic/modularization/patterns | tópicos 04 | tipos de módulo, mediador, inversão de dependência, mínima exposição
- https://developer.android.com/topic/performance/background-optimization | tópicos 18 | limites de segundo plano e agendador do sistema
- https://developer.android.com/topic/performance/memory-overview | tópicos 18 | memória, encerramento de processos em cache, pressão de memória
- https://developer.android.com/topic/performance/reduce-apk-size | tópicos 18 | redução de tamanho e distribuição por dispositivo
- https://developer.android.com/topic/performance/vitals | tópicos 24 | taxas de falha e travamento, limiares, lacunas entre relatório do sistema e SDK
- https://developer.android.com/topic/performance/vitals/render | tópicos 18 | orçamento de quadro, jank, listas, animações, imagens, GC
- https://developer.android.com/training/app-links/deep-linking | tópicos 08 | tipos de links profundos, links verificados
- https://developer.android.com/training/data-storage | tópicos 15 | tipos de armazenamento móvel e critérios de escolha
- https://developer.android.com/training/data-storage/room/migrating-db-versions | tópicos 15 | migração de esquema local, teste e recriação destrutiva
- https://developer.apple.com/app-store/review/guidelines/ | tópicos 22 | 2.1 completude, 2.5.2 código baixado
- https://developer.apple.com/distribute/app-review/ | tópicos 22 | prazos de revisão, revisão acelerada, rejeições, apelação
- https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/ | tópicos 22 | trilhas interna/externa, limites, expiração 90 dias
- https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases/ | tópicos 22 | phased release de 7 dias, pausa até 30 dias
- https://developer.apple.com/library/archive/documentation/FileManagement/Conceptual/FileSystemProgrammingGuide/FileSystemOverview/FileSystemOverview.html | tópicos 15 | diretórios do app, backup e limpeza de cache pelo sistema
- https://developer.apple.com/programs/enterprise/ | tópicos 22 | distribuição corporativa interna e requisitos
- https://developer.apple.com/support/app-store/ | tópicos 23 | adoção de versões do sistema entre aparelhos ativos
- https://developer.chrome.com/docs/devtools/javascript/source-maps | tópicos 16, 24 | função dos mapas de código-fonte; mapas de código-fonte
- https://developer.chrome.com/docs/devtools/memory-problems | tópicos 17 | vazamentos de memória
- https://developer.mozilla.org/en-US/docs/Glossary/Progressive_Enhancement | tópicos 01 | melhoria progressiva versus degradação elegante, detecção de recurso
- https://developer.mozilla.org/en-US/docs/Glossary/SSR | tópicos 10 | definições de SSR, CSR e SSG; benefícios para robôs e acessibilidade
- https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation | tópicos 09 | validação nativa e API de restrições
- https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Testing/Feature_detection | tópicos 16 | detecção de capacidade vs agente de usuário
- https://developer.mozilla.org/en-US/docs/Web/API/AbortController | tópicos 07 | cancelamento e timeout
- https://developer.mozilla.org/en-US/docs/Web/API/Beacon_API | tópicos 24 | envio não bloqueante na descarga
- https://developer.mozilla.org/en-US/docs/Web/API/History_API | tópicos 08 | empilhar/substituir e evento de volta
- https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB | tópicos 15 | versionamento de banco, bloqueio entre abas, durabilidade de transações
- https://developer.mozilla.org/en-US/docs/Web/API/Navigation_API | tópicos 08 | evento central de navegação, interceptação, foco e rolagem, estado por entrada
- https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine | tópicos 14 | limites do indicador de conectividade
- https://developer.mozilla.org/en-US/docs/Web/API/Reporting_API | tópicos 24 | relatórios gerados pelo navegador
- https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria | tópicos 15 | melhor esforço × persistente, despejo, cotas por navegador
- https://developer.mozilla.org/en-US/docs/Web/API/Web_components | tópicos 02 | encapsulamento, slots e API pública
- https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions | tópicos 19 | live regions
- https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values | tópicos 20 | propriedades lógicas
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion | tópicos 19 | menos movimento
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After | tópicos 14 | instrução de espera em 503 e 429
- https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path | tópicos 17 | caminho crítico de renderização
- https://docs.astro.build/en/concepts/islands/ | tópicos 11 | ilhas, estratégias de carregamento, ilhas de servidor
- https://docs.expo.dev/eas-update/introduction/ | tópicos 22 | o que vai pelo ar vs novo binário, versão de runtime
- https://feature-sliced.design/docs/get-started/overview | tópicos 04 | camadas, fatias e regra de importação só para baixo
- https://firebase.google.com/docs/remote-config/use-cases/minimum-version | tópicos 23 | versão mínima e recomendada, padrões embutidos, comparação numérica
- https://github.com/GoogleChrome/web-vitals | tópicos 24 | envio em lote, atribuição, deduplicação por id
- https://github.com/browserslist/browserslist | tópicos 16 | configuração única de navegadores-alvo
- https://guide.elm-lang.org/architecture/ | tópicos 06 | modelo, visão e atualização, mensagens, fluxo unidirecional
- https://kotlinlang.org/docs/multiplatform/kmp-overview.html | tópicos 04 | compartilhamento gradual entre plataformas
- https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer | tópicos 12 | camada de tradução entre modelos, sem regra de negócio na camada
- https://learn.microsoft.com/en-us/azure/architecture/patterns/backends-for-frontends | tópicos 12 | quando usar e não usar BFF, custos, transversais fora do BFF
- https://learn.microsoft.com/globalization/methodology/pseudolocalization | tópicos 20 | pseudolocalização
- https://learn.openapis.org/ | tópicos 12 | geração de clientes e tipos a partir do contrato
- https://legacy.reactjs.org/docs/composition-vs-inheritance.html | tópicos 02 | contenção, especialização, composição sobre herança
- https://micro-frontends.org/ | tópicos 05 | princípios, divisão vertical, integração e comunicação
- https://microservices.io/patterns/apigateway.html | tópicos 12 | agregação e variante BFF por tipo de cliente
- https://nextjs.org/docs/app/getting-started/caching | tópicos 10 | casca estática com trechos dinâmicos em fluxo, dado de requisição como marca de dinamismo
- https://nextjs.org/docs/app/getting-started/server-and-client-components | tópicos 10 | componentes de servidor e de cliente, serialização de props
- https://nextjs.org/docs/app/guides/incremental-static-regeneration | tópicos 10 | revalidação por tempo e sob demanda, falha de regeneração, cache por instância
- https://nx.dev/docs/features/enforce-module-boundaries | tópicos 04 | regras de dependência declarativas por etiqueta
- https://opentelemetry.io/docs/languages/js/getting-started/browser/ | tópicos 24 | propagação de contexto de rastro no navegador
- https://pro.codewithandrea.com/flutter-in-production/06-force-update/01-intro | tópicos 23 | argumentos para force update, janela móvel, mecanismo na primeira versão
- https://qwik.dev/docs/concepts/resumable/ | tópicos 11 | retomada e limites de serialização
- https://react.dev/learn/choosing-the-state-structure | tópicos 06 | agrupar estado, evitar contradição, redundância, duplicação e aninhamento profundo
- https://react.dev/learn/passing-data-deeply-with-context | tópicos 02 | prop drilling e alternativas
- https://react.dev/learn/sharing-state-between-components | tópicos 02 | controlado x não controlado, fonte única de verdade
- https://react.dev/learn/thinking-in-react | tópicos 02 | hierarquia, estado mínimo, dono do estado, fluxo inverso
- https://react.dev/reference/react-dom/client/hydrateRoot | tópicos 11 | divergência, supressão, duas passagens
- https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary | tópicos 14 | fronteiras de erro, o que não capturam e granularidade
- https://react.dev/reference/rsc/server-components | tópicos 10 | componentes de servidor no build e na requisição, limitações
- https://redux.js.org/style-guide/ | tópicos 06 | estado mínimo e derivado, normalização, imutabilidade, redutores puros, estados explícitos
- https://statecharts.dev/what-is-a-statechart.html | tópicos 06 | hierarquia, regiões paralelas, guardas, estados históricos
- https://styledictionary.com/info/architecture/ | tópicos 03 | fonte única de tokens e saídas por plataforma
- https://support.google.com/accessibility/android/answer/7101858 | tópicos 19 | alvo de toque 48dp
- https://support.google.com/googleplay/android-developer/answer/6346149 | tópicos 22 | staged rollout, halt não reverte
- https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates | tópicos 07 | atualização otimista e reversão
- https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation | tópicos 07 | invalidação por prefixo
- https://tanstack.com/query/latest/docs/framework/react/guides/request-waterfalls | tópicos 07 | cascatas e prefetch
- https://unicode-org.github.io/icu/userguide/format_parse/messages/ | tópicos 20 | formato de mensagem, plural, seleção, escape
- https://vercel.com/docs/concepts/deployments/skew-protection | tópicos 16 | exemplo de trava de versão e retenção
- https://web.dev/articles/stale-while-revalidate | tópicos 07, 14 | equilíbrio frescor/imediatismo; servir dado antigo e revalidar em segundo plano
- https://web.dev/baseline | tópicos 16 | estágios de disponibilidade e matriz de suporte
- https://web.dev/learn/forms/autofill | tópicos 09 | tokens de preenchimento automático
- https://web.dev/learn/pwa | tópicos 21 | HTTPS e limites de suporte entre navegadores
- https://web.dev/learn/pwa/installation | tópicos 21 | instalabilidade de PWA e diferenças por plataforma
- https://webpack.js.org/concepts/module-federation/ | tópicos 05 | compartilhamento por versão e riscos
- https://www.apollographql.com/docs/graphos/schema-design/guides/sdui/basics | tópicos 13 | princípios de desenho do esquema, texto pronto e anulável, adoção incremental
- https://www.gov.uk/service-manual/helping-people-to-use-your-service/testing-for-accessibility | tópicos 19 | estratégia de teste
- https://www.thoughtworks.com/en-us/radar/techniques/server-driven-ui | tópicos 13 | aplicar em partes dinâmicas, risco de protocolo-deus
- https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/ | tópicos 19 | gerência de foco em widgets compostos
- https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/ | tópicos 19 | nomes e descrições
- https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html | tópicos 09 | entrada redundante
- https://www.w3.org/WAI/policies/ | tópicos 19 | regimes legais e versões da norma
- https://www.w3.org/WAI/test-evaluate/ | tópicos 19 | abordagens de avaliação
- https://www.w3.org/WAI/tutorials/forms/notifications/ | tópicos 09 | notificações de erro acessíveis
- https://developer.apple.com/news/upcoming-requirements/ | tópicos 22 | ferramentas, SDK e alvo mínimo exigidos no envio
- https://developer.apple.com/tutorials/data/documentation/uikit/requesting-access-to-protected-resources.json | tópicos 21 | pedido único de permissão e conferência a cada acesso (dados da página de mesmo nome, que depende de script)
- https://developer.mozilla.org/en-US/docs/Web/API/IDBVersionChangeEvent/oldVersion | tópicos 15 | versão de origem 0 em banco inexistente
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API | tópicos 14 | trava entre abas da mesma origem
- https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event | tópicos 08 | endereço já trocado quando o evento chega
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/426 | tópicos 23 | troca de protocolo e cabeçalho exigido
- https://react.dev/reference/rsc/use-server | tópicos 10 | funções de servidor como endpoints, argumentos não confiáveis
- https://support.google.com/googleplay/android-developer/answer/11926878 | tópicos 22 | nível de API alvo exigido e prazos
- https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults | tópicos 07 | padrão de frescor zero
- https://www.apollographql.com/docs/react/data/queries | tópicos 07 | padrão cache primeiro

## Fontes citadas e não abertas

Citadas nos tópicos como "não aberto: citado por conhecimento consolidado"; não embasam regra sozinhas. Exemplos: Building Mobile Apps at Scale (Orosz), Learning Patterns (patterns.dev, domínio sem resolução), Release It! (Nygard), Building Micro-Frontends (Mezzalira), Micro Frontends in Action (Geers), Front-End Reactive Architectures (Mezzalira), Continuous Delivery (Humble e Farley), Building Microservices (Newman), Observability Engineering (Majors), Form Design Patterns (Silver, texto), Responsible JavaScript (texto).
