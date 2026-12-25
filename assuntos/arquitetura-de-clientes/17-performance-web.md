---
assunto: arquitetura-de-clientes
topico: performance-web
resumo: "Desempenho percebido no navegador: métricas centradas no usuário, caminho crítico de renderização, priorização de recursos, custo de JavaScript, thread principal, mídia, fontes, terceiros e orçamentos calibrados para dispositivo e rede medianos."
quando_ler: "ao definir metas de desempenho de uma aplicação web, ao projetar o carregamento inicial, ao investigar lentidão de carregamento ou de interação, ou ao introduzir script de terceiros, lista longa ou trabalho pesado no cliente"
relacionados: [arquitetura-de-clientes/10-estrategias-de-renderizacao, arquitetura-de-clientes/11-hidratacao-e-interatividade-progressiva, arquitetura-de-clientes/16-build-empacotamento-e-compatibilidade-de-plataformas, arquitetura-de-clientes/18-performance-mobile, arquitetura-de-clientes/24-observabilidade-no-cliente, escalabilidade-e-performance/]
---
# Performance web

## Conceitos

**Desempenho percebido** é o tempo que o usuário sente, não o tempo que o servidor gasta. Três aspectos da experiência têm métrica própria, avaliadas no percentil 75 das visitas, separadamente para móvel e desktop. A página passa quando as três atingem a meta nesse percentil.

| Aspecto | Métrica | Meta "boa" | Fora da meta |
|---|---|---|---|
| Carregamento do conteúdo principal | LCP (maior elemento visível renderizado) | até 2,5 s | |
| Resposta à interação | INP (latência da pior interação típica até o próximo quadro) | até 200 ms | ruim acima de 500 ms |
| Estabilidade visual | CLS (soma ponderada de deslocamentos inesperados) | até 0,1 | |

**Caminho crítico de renderização**: bytes de HTML viram árvore do documento (construída de forma incremental); CSS vira árvore de estilos (não incremental); ambas formam a árvore de renderização (só o que é visível); depois vêm layout (tamanho e posição, dependente da largura da viewport) e pintura. Consequências:

- CSS bloqueia renderização: nada é pintado até todo o CSS aplicável ser recebido e processado, porque regras posteriores podem sobrescrever as anteriores. A página renderiza na velocidade da folha de estilo mais lenta.
- Script síncrono bloqueia o parsing do HTML e espera CSS pendente antes de executar.
- Quanto mais nós no documento, mais caros estilo, layout e pintura.

**Anatomia do LCP.** O LCP se divide em quatro partes sequenciais que somam o total: tempo até o primeiro byte (~40%), atraso para iniciar o recurso do LCP (<10%), duração do download do recurso (~40%) e atraso de renderização do elemento (<10%). Os dois atrasos devem tender a zero; o tempo deve ir para entregar HTML e recurso. Proporções são guia, não metas absolutas em ms.

**Anatomia do INP.** Latência da interação = atraso de entrada (thread ocupada antes do handler iniciar) + tempo de processamento (handlers) + atraso de apresentação (do fim dos handlers até o quadro seguinte ser exibido). Cada iframe tem sua própria thread principal.

**Tarefa longa** é qualquer tarefa na thread principal acima de 50 ms; o período de bloqueio é o tempo total menos 50 ms. Tarefas rodam até o fim: uma função que chama cinco outras é uma tarefa só, e a interface não atualiza até ela terminar. O orçamento de 50 ms vem do objetivo de responder a entrada em 100 ms: o trabalho ocioso enfileirado pode atrasar a entrada em até 50 ms.

**Latência, não banda, é o gargalo** da maioria das páginas: o tempo de ida e volta (RTT) domina porque o carregamento é uma cadeia de dependências (HTML, CSS, fonte, imagem). Propagação em fibra é limitada pela velocidade da luz; reduzir distância (borda, mesma origem) vale mais que aumentar banda. Cada elo descoberto tarde na cadeia custa um RTT inteiro.

**Custo de JavaScript.** Byte por byte, JavaScript custa muito mais que imagem ou HTML: além do download, há parse, compilação e execução, e o custo de CPU é multiplicado em aparelhos baixos (a mesma carga levou de 3 a 6 vezes mais em aparelhos de entrada que em topo de linha). Parse e compilação melhoraram e saem em parte da thread principal; download e execução dominam o custo atual.

**Dispositivo e rede de referência.** O orçamento só faz sentido contra um alvo explícito. Referência global da edição de 2026: celular intermediário só com 4G, notebook com CPU de entrada, rede de 9 Mbps de descida, 3 Mbps de subida e 100 ms de RTT. A série é revista periodicamente: releia a edição vigente antes de fixar números. A referência histórica do modelo RAIL era celular intermediário em 3G lenta (400 ms de RTT, 400 kbps), hoje conservadora. A conexão efetiva costuma ser pior que o rótulo da rede.

## Regras

1. **DEVE** definir metas por LCP, INP e CLS no percentil 75, separadas para móvel e desktop. Porque: média esconde a cauda lenta, que é onde estão os usuários com pior experiência.
2. **DEVE** fixar dispositivo e rede de referência por escrito antes de definir orçamentos, e testar nele (ou em emulação throttled equivalente), nunca só na máquina do desenvolvedor. Porque: orçamento sem alvo vira número arbitrário e o hardware de desenvolvimento é de 3 a 10 vezes mais rápido que o usuário mediano.
3. **DEVE** tratar o orçamento como gate de build: falha de orçamento em CI bloqueia ou exige decisão explícita (otimizar, remover, recusar a funcionalidade). Porque: desempenho degrada por acréscimos pequenos, e sem gate ninguém é responsável por nenhum deles.
4. **DEVE** combinar orçamento de quantidade (bytes de JS, imagem, número de fontes, requisições de origens externas) com metas de usuário (LCP, INP, CLS). Porque: quantidade é fácil de medir e barrar cedo; métrica de usuário é o que de fato importa.
5. **DEVE** tornar o recurso do LCP descobrível no HTML inicial (não injetado por script nem referenciado só em CSS) e com prioridade de busca alta. Porque: o atraso de descoberta é a maior perda evitável do LCP.
6. **NUNCA** aplicar carregamento tardio ao elemento do LCP nem a qualquer imagem acima da dobra. Porque: o carregamento tardio adia a busca até o layout, anulando a priorização.
7. **DEVE** manter o CSS crítico pequeno e entregue cedo (inline no documento ou folha única mínima) e separar folhas não aplicáveis ao carregamento inicial por condição de mídia. Porque: CSS bloqueia pintura, e folha com condição que não corresponde não bloqueia.
8. **EVITAR** importação de CSS dentro de CSS e cadeias de recursos descobertos em sequência. Porque: cada elo da cadeia custa um RTT no caminho crítico.
9. **DEVE** marcar scripts como diferidos ou assíncronos, exceto os estritamente necessários para a primeira renderização. Porque: script síncrono interrompe o parsing do HTML.
10. **DEVE** reservar espaço para todo conteúdo que chega depois: largura e altura (ou razão de aspecto) em imagem e vídeo, altura mínima para anúncios, embeds e iframes, placeholders para banners. Porque: espaço não reservado é a principal causa de CLS.
11. **DEVE** animar apenas propriedades compostas (transformação e opacidade), nunca propriedades que disparam layout (posição, tamanho, margens). Porque: layout durante animação estoura o orçamento de ~10 ms por quadro.
12. **DEVE** manter handlers de eventos mínimos: executar só o necessário para a próxima atualização visual e ceder a thread antes do trabalho restante (persistência, telemetria, recálculos). Porque: o processamento do handler soma direto no INP.
13. **DEVE** quebrar tarefas acima de 50 ms ou mover o trabalho puramente computacional para thread auxiliar, e dar feedback visual imediato a toda ação que leve mais de 50 ms. Porque: a thread principal serve renderização e entrada ao mesmo tempo.
14. **DEVE** ceder a thread com API de prioridade quando disponível e com fallback por tarefa agendada quando não, e ceder por prazo (a cada ~50 ms de trabalho), não a cada item. Porque: ceder a cada item acrescenta sobrecarga sem ganho; não ceder trava a interface.
15. **EVITAR** ler layout logo após escrever estilo na mesma tarefa (layout thrashing); agrupar leituras e depois escritas. Porque: cada leitura força layout síncrono.
16. **DEVE** dividir o JavaScript por rota e por funcionalidade, carregando de início só o que a primeira tela usa; dividir pacotes que passem de ~50-100 kB comprimidos. Porque: custo de execução cresce com o código enviado, usado ou não.
17. **DEVE** servir imagens no tamanho de exibição vezes a densidade de pixels (limitada a 2x na prática), em formato moderno de boa compressão com fallback, e com variantes responsivas. Porque: imagem costuma ser o maior peso da página.
18. **DEVE** servir fontes em formato comprimido moderno, reduzidas aos glifos usados, com política de exibição escolhida (a que não troca layout para texto de corpo), com métricas do fallback ajustadas para igualar o espaço ocupado. Porque: texto invisível ou trocado causa atraso e CLS.
19. **DEVERIA** reduzir o número de famílias e pesos; preferir fonte do sistema ou fonte variável quando houver muitos pesos; substituir fontes de ícones por vetores. Porque: toda fonte é uma requisição na cadeia crítica.
20. **DEVE** virtualizar listas e tabelas que possam passar de centenas de linhas (renderizar só a janela visível), ou adiar renderização do que está fora da tela. Porque: DOM grande encarece estilo, layout, mutação e apresentação, e o carregamento por rolagem sozinho só adia o problema.
21. **DEVE** tratar script de terceiros como dependência com orçamento: dono nomeado, justificativa, carregamento assíncrono, nenhum no caminho crítico, medição do custo. Porque: terceiros adicionam requisições, trabalho na thread principal e bloqueio, e você não controla o código.
22. **DEVERIA** adiar embeds, vídeos e widgets pesados até interação ou proximidade da viewport (detecção por observador de interseção, não por ouvintes de rolagem), exibindo uma casca leve no lugar. Porque: evita custo de quem nunca usa o recurso.
23. **DEVE** remover listeners, timers, assinaturas, observadores e referências a nós removidos ao desmontar componentes, e limitar caches e coleções em memória. Porque: em sessões longas, vazamentos viram pausas de coleta de lixo, lentidão e falha por falta de memória.
24. **DEVERIA** tornar páginas elegíveis ao cache de navegação voltar/avançar. Porque: restaura a página instantaneamente e sem novos deslocamentos.
25. **EVITAR** otimizar por intuição: medir antes (perfil de desempenho, traço de tarefas, sub-partes do LCP e INP), mudar uma coisa, medir de novo. Porque: o gargalo real raramente é o suspeito óbvio.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| LCP alto e TTFB é ~40% ou mais do total | Ataque o servidor, redirecionamentos e cache de borda (ver [escalabilidade-e-performance](../escalabilidade-e-performance/)) | Passe para as sub-partes seguintes |
| LCP com grande atraso até iniciar o recurso | Torne o recurso visível no HTML, dê prioridade alta, pré-carregue se descoberto por CSS ou script | Passe para a duração do download |
| LCP com duração de download longa | Reduza bytes (formato, dimensões, compressão), sirva da mesma origem ou borda, retire concorrência de banda | Passe para o atraso de renderização |
| LCP com atraso de renderização alto | Reduza CSS bloqueante, adie JS não crítico, quebre tarefas longas, reavalie renderização no servidor ([estratégias de renderização](./10-estrategias-de-renderizacao.md)) | Revalide a medição |
| INP alto com atraso de entrada grande | Reduza trabalho na carga (tarefas longas de parse e execução), divida pacotes, remova terceiros | Veja processamento |
| INP alto com processamento grande | Encurte handlers, ceda a thread, mova computação para thread auxiliar | Veja apresentação |
| INP alto com atraso de apresentação grande | Reduza DOM, adie renderização fora da tela, evite renderizar HTML enorme por script | Verifique iframes e extensões |
| CLS alto | Reserve espaço (mídia, anúncios, banners), ajuste fallback de fonte, anime só transformação | Verifique inserções em resposta a rede |
| Computação pura e pesada (parsing, cálculo, filtragem) | Thread auxiliar com troca de mensagens | Quebre a tarefa em fatias na thread principal |
| Dados trocados entre threads acima de ~10 kB | Transfira buffers binários em vez de copiar objetos | Cópia estruturada é aceitável |
| Terceiro necessário para a primeira renderização | Carregue síncrono só com justificativa, hospede você mesmo e meça | Assíncrono, tardio ou em iframe isolado |
| Terceiro de teste A/B | Decida a variante no servidor ou aplique a amostra pequena | Evite esconder a página até o script carregar |
| Lista com milhares de itens | Virtualize | Para dezenas a poucas centenas de itens, deixe renderização adiada fora da tela resolver |
| Texto de corpo com fonte web | Política que evita troca de layout (aceita não exibir a fonte web) e fallback com métricas ajustadas | Para marca/título, troca imediata com fallback ajustado |
| Página de conteúdo (poucos scripts) | Orçamento orientado a marcação, JS mínimo | Se pesada em JS, orçamento total muito menor |
| Sem dados de audiência | Adote a referência global (celular intermediário, rede de percentil 75) | Calibre pela telemetria real ([observabilidade no cliente](./24-observabilidade-no-cliente.md)) |

Orçamentos de bytes comprimidos para a primeira carga, sob a referência global de rede e dispositivo (ordem de grandeza):

| Meta de carga | Perfil | Total | Marcação, imagens, fontes | JS |
|---|---|---|---|---|
| 3 s | Pesado em JS | ~1,2 MiB | ~0,6 MiB | ~0,6 MiB |
| 3 s | Centrado em marcação | ~2,0 MiB | ~1,7 MiB | ~0,3 MiB |
| 5 s | Pesado em JS | ~2,3 MiB | ~1,15 MiB | ~1,15 MiB |
| 5 s | Centrado em marcação | ~3,7 MiB | ~3,2 MiB | ~0,6 MiB |

Ponto de partida antigo e mais austero: até 170 KB comprimidos de recursos críticos, interativo em até 5 s em rede lenta.

> Nota (posição minoritária): o modelo RAIL (resposta em 100 ms, quadro em 10 ms, carga interativa em 5 s) é anterior às métricas atuais e foi superado por elas como definição de meta; permanece útil como orçamento de ações e animações. Outra divergência: a ênfase em ceder a thread por entrada pendente foi abandonada por falsos negativos; ceda sempre. Há ainda quem defenda que a referência global é pessimista demais para produtos de nicho (ferramentas internas em máquinas modernas); nesse caso, calibre pela telemetria própria e registre a decisão.

## Checklist

**Ao planejar**

- [ ] Dispositivo, rede e percentil de referência registrados.
- [ ] Metas de LCP, INP e CLS definidas para móvel e desktop.
- [ ] Orçamento de bytes por tipo de página (JS, imagens, fontes, requisições externas) com gate em CI.
- [ ] Inventário de scripts de terceiros, cada um com dono, custo e plano de carregamento.
- [ ] Elemento provável do LCP por tipo de página identificado e descobrível no HTML.
- [ ] Listas longas e trabalho pesado no cliente identificados, com decisão entre virtualização, fatiamento e thread auxiliar.
- [ ] Estratégia de imagens (formatos, variantes, dimensões) e de fontes (subconjuntos, política, fallback) definida.

**Ao revisar**

- [ ] Nenhum carregamento tardio em imagem acima da dobra; recurso do LCP com prioridade alta.
- [ ] Todo script não crítico diferido ou assíncrono; nenhum importador de CSS dentro de CSS.
- [ ] Imagens, vídeos, anúncios e embeds com espaço reservado.
- [ ] Nenhuma tarefa acima de 50 ms no perfil da carga e das interações principais.
- [ ] Handlers só fazem o necessário para o próximo quadro.
- [ ] Animações usam propriedades compostas.
- [ ] Pacotes divididos por rota; nada de código de rota não visitada no carregamento inicial.
- [ ] Ciclo de montagem/desmontagem limpa listeners, timers, assinaturas e referências a nós removidos.
- [ ] Perfil de memória em sessão longa mostra linha de base estável após coletas.
- [ ] Orçamento respeitado no CI; regressão tem decisão registrada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Imagem principal com carregamento tardio, LCP alto | Remover o carregamento tardio, dar prioridade alta |
| Imagem principal definida em CSS ou injetada por script | Colocá-la no HTML inicial, ou pré-carregar com prioridade alta |
| Teste só em máquina de desenvolvimento rápida e rede local | Testar em dispositivo/emulação e rede de referência |
| Tela em branco até o pacote inteiro carregar | Dividir pacote, renderizar no servidor, entregar CSS crítico cedo |
| Pacote único de vários MB comprimidos | Dividir por rota e funcionalidade, remover código morto, auditar dependências |
| Biblioteca grande importada por uma função | Substituir por utilitário nativo ou importar só o necessário |
| Handler de clique que valida, persiste, envia telemetria e recalcula tudo antes de responder | Responder primeiro, ceder a thread, adiar o resto |
| Loop de milhares de itens em uma só tarefa | Fatiar por prazo, ceder entre fatias ou usar thread auxiliar |
| Ceder a thread a cada item | Ceder por prazo de ~50 ms |
| Leitura de medidas de layout intercalada com escritas de estilo | Agrupar leituras, depois escritas |
| Banner, anúncio ou imagem sem dimensões empurrando conteúdo | Reservar espaço e manter o placeholder se o conteúdo não vier |
| Troca de fonte visível, texto salta | Fallback com métricas ajustadas, política de exibição adequada, pré-carga de poucas fontes críticas |
| Fonte de ícones inteira para poucos símbolos | Vetores individuais |
| Dezenas de pesos e famílias | Reduzir; fonte variável se muitos pesos |
| Tabela com milhares de linhas no DOM | Virtualizar |
| Carregamento por rolagem que só acrescenta nós | Virtualizar ou reciclar nós |
| Tag de terceiro síncrona no topo da página | Assíncrona/diferida, tardia, isolada |
| Gerenciador de tags usado para inserir scripts sem revisão | Dono, revisão e orçamento por tag |
| Script de teste A/B escondendo a página até carregar | Decisão no servidor ou amostra pequena |
| Aplicação lenta após horas de uso, memória sobe a cada navegação | Perfil de heap, achar nós destacados e listeners órfãos, corrigir desmontagem |
| Coleção global que só cresce (logs, cache, histórico) | Limite de tamanho e política de descarte |
| Orçamento só de "nota" de ferramenta | Combinar bytes e métricas de usuário |
| Otimização sem medição prévia | Medir, hipótese, mudar uma coisa, medir de novo |
| Otimizar só a média | Olhar o percentil 75 (e cauda) |

## Exemplo agnóstico

Pseudocódigo: ceder a thread por prazo em processamento de lote, com fallback.

```
const PRAZO_MS = 50

async function ceder():
  if existe(agendador) e existe(agendador.ceder):
    await agendador.ceder()          // continuação priorizada
  else:
    await novaPromessa(r => agendarTarefa(r, 0))

async function processar(itens):
  inicio = agora()
  for item in itens:
    trabalhar(item)
    if agora() - inicio >= PRAZO_MS:
      await ceder()
      inicio = agora()

function aoClicarSalvar(evento):
  atualizarInterfaceImediatamente()   // feedback e próxima atualização visual
  await ceder()                       // deixa o quadro ser pintado
  persistir()                         // trabalho não visível
  enviarTelemetria()
```

Esquema neutro de orçamento (arquivo de configuração versionado, verificado no CI):

```
orcamento:
  referencia:
    dispositivo: "celular intermediário, só 4G"
    rede: { descida_mbps: 9, subida_mbps: 3, rtt_ms: 100 }   # edição de 2026; rever a cada edição
    percentil: 75
  metas:
    LCP_s: 2.5
    INP_ms: 200
    CLS: 0.1
  bytes_comprimidos_primeira_carga:
    js_total_kib: 630
    marcacao_imagens_fontes_kib: 630
    fontes_familias_max: 2
    requisicoes_origens_externas_max: 5
  terceiros:
    permitido_no_caminho_critico: nenhum
    exigir: [dono, justificativa, carregamento_assincrono]
  acao_ao_exceder: falhar_build_ou_registrar_decisao
```

Esquema de reserva de espaço e prioridade para o elemento do LCP:

```
<imagem principal>
  presente no HTML inicial
  dimensões declaradas (largura, altura) -> razão de aspecto reservada
  prioridade de busca: alta
  carregamento tardio: DESLIGADO
<demais imagens abaixo da dobra>
  carregamento tardio: LIGADO, dimensões declaradas
```

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking*, cap. 1 (Primer on Latency and Bandwidth) e cap. 9 (Brief History of HTTP) — https://hpbn.co/primer-on-latency-and-bandwidth/ e https://hpbn.co/brief-history-of-http/ (livro publicado abertamente pelo autor; índice em https://hpbn.co/) — embasa: latência como gargalo dominante, componentes de latência, limites do HTTP/1.x e motivação do HTTP/2, percepção do usuário por faixa de atraso.
- Steve Souders, *High Performance Web Sites* e *Even Faster Web Sites*; Jeremy Wagner, *Web Performance in Action*; Lara Hogan, *Designing for Performance* (não abertos: citados por conhecimento consolidado; a linha de regras de reduzir requisições, ordenar CSS e script e tratar desempenho como orçamento de design está confirmada pelas fontes abertas abaixo).

**Artigos/papers**

- web.dev, *Web Vitals* — https://web.dev/articles/vitals — embasa: LCP, INP, CLS, metas e regra do percentil 75.
- web.dev, *Optimize Largest Contentful Paint* — https://web.dev/articles/optimize-lcp — embasa: sub-partes do LCP e proporções, ordem de otimização.
- web.dev, *Optimize Interaction to Next Paint* — https://web.dev/articles/optimize-inp — embasa: fases do INP, limites, técnicas.
- web.dev, *Optimize Cumulative Layout Shift* — https://web.dev/articles/optimize-cls — embasa: reserva de espaço, fontes, animações, cache de navegação.
- web.dev, *Optimize long tasks* — https://web.dev/articles/optimize-long-tasks — embasa: tarefa longa de 50 ms, ceder a thread, fallback, ceder por prazo, abandono da checagem de entrada pendente.
- web.dev, *Measure performance with the RAIL model* — https://web.dev/articles/rail — embasa: orçamentos de resposta (100/50 ms), animação (10 ms), ociosidade e carga; rede e dispositivo históricos.
- web.dev, *Prioritize resources / Fetch Priority* — https://web.dev/articles/fetch-priority — embasa: prioridade de busca como dica, pré-carga afeta descoberta e não prioridade, prioridades padrão.
- web.dev, *Performance budgets 101* — https://web.dev/articles/performance-budgets-101 — embasa: tipos de orçamento, definição e imposição em build.
- web.dev, *Loading third-party JavaScript* — https://web.dev/articles/optimizing-content-efficiency-loading-third-party-javascript — embasa: async/defer, pré-conexão, carregamento tardio, auto-hospedagem, iframe isolado, A/B.
- web.dev, *Best practices for fonts* — https://web.dev/articles/font-best-practices — embasa: política de exibição, subconjunto, formato, métricas do fallback, ícones vetoriais.
- web.dev, *Image performance* — https://web.dev/learn/performance/image-performance — embasa: dimensão x densidade, imagens responsivas, formatos, compressão, carregamento tardio.
- web.dev, *Virtualize large lists* — https://web.dev/articles/virtualize-long-lists-react-window — embasa: janelamento e custo de DOM grande.
- web.dev, *content-visibility* — https://web.dev/articles/content-visibility — embasa: renderização adiada fora da tela e tamanho intrínseco reservado.
- web.dev, *Use web workers to run JavaScript off the browser's main thread* (off-main-thread) — https://web.dev/articles/off-main-thread — embasa: threads auxiliares, custo de comunicação, ~10 kB, trade-off de responsividade.
- web.dev, *JavaScript startup optimization* — https://web.dev/articles/optimizing-content-efficiency-javascript-startup-optimization — embasa: custo de parse, compilação e execução; JS custa mais que imagem do mesmo tamanho.
- Addy Osmani/equipe V8, *The Cost of JavaScript in 2019* — https://v8.dev/blog/cost-of-javascript-2019 — embasa: dominância de download e execução, fator multiplicador em aparelhos baixos, divisão de pacotes (50-100 kB).

**Blogs**

- Alex Russell, *The Performance Inequality Gap, 2026* — https://infrequently.org/2025/11/performance-inequality-gap-2026/ — embasa: dispositivo e rede de referência, tabela de orçamentos em bytes, JS custa mais por byte.
- Harry Roberts, *CSS and Network Performance* — https://csswizardry.com/2018/11/css-and-network-performance/ — embasa: CSS bloqueia renderização, CSS crítico, mídia, evitar importação, ordem de script e CSS.

**Sites/guias de referência**

- MDN Web Docs, *Critical rendering path* — https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path — embasa: etapas do caminho crítico, recursos bloqueantes, como encurtá-lo.
- Chrome DevTools, *Fix memory problems* — https://developer.chrome.com/docs/devtools/memory-problems — embasa: detecção de vazamentos, padrão dente de serra x linha de base crescente, nós destacados.
