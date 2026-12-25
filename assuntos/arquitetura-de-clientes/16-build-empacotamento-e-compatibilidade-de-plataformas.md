---
assunto: arquitetura-de-clientes
topico: build-empacotamento-e-compatibilidade-de-plataformas
resumo: "Como transformar o código-fonte do cliente web em artefatos pequenos, cacheáveis e depuráveis, definir e fazer cumprir uma matriz de suporte de plataformas e implantar sem quebrar abas abertas com a versão anterior."
quando_ler: "ao configurar o pipeline de build do front-end, decidir pontos de divisão de código, escolher navegadores suportados, adicionar dependência de terceiros, publicar mapas de código-fonte ou desenhar a implantação de uma aplicação web que fica aberta por horas."
relacionados: [arquitetura-de-clientes/04-modularizacao-da-aplicacao-cliente, arquitetura-de-clientes/08-roteamento-e-navegacao-no-cliente, arquitetura-de-clientes/10-estrategias-de-renderizacao, arquitetura-de-clientes/11-hidratacao-e-interatividade-progressiva, arquitetura-de-clientes/17-performance-web, arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo, arquitetura-de-clientes/24-observabilidade-no-cliente, entrega-continua, escalabilidade-e-performance, seguranca-por-design, apis-e-contratos]
---
# Build, empacotamento e compatibilidade de plataformas

## Conceitos

**Artefato de cliente.** O que o navegador (ou outro runtime) efetivamente recebe: documento de marcação, scripts, estilos, fontes, imagens, mapas de código-fonte. O build é a função que transforma o repositório nesse conjunto. Decisões de build definem o custo de rede, de análise e execução, de cache e de depuração de produção. Isso vale mais do que escolhas de biblioteca.

**Custo de código enviado.** Um byte de script custa mais do que um byte de imagem: além do download, precisa ser decodificado, analisado, compilado e executado na thread principal. O custo de execução varia por ordem de grandeza entre um desktop recente e um aparelho barato de entrada (ver ordens de 3x a 6x ou mais entre classes de aparelho). Por isso o orçamento se define para o dispositivo de base, nunca para o de quem desenvolve.

**Empacotamento (bundling).** Combinar módulos em arquivos entregáveis, resolvendo dependências, minificando e comprimindo. Não existe mais um motivo universal para "um arquivo só": com multiplexação de requisições, muitos arquivos pequenos são viáveis. O objetivo passa a ser *enviar só o que a tela atual precisa* e *invalidar o mínimo possível a cada versão*.

**Divisão de código (code splitting).** Particionar o artefato em blocos (chunks) carregados sob demanda. Eixos de divisão:

- *por rota*: cada rota carrega apenas o seu bloco; é o ponto de partida padrão porque a navegação já é um limite natural.
- *por interação*: módulo carregado por importação dinâmica quando o usuário aciona algo (abrir editor, exportar, abrir modal pesado).
- *por visibilidade*: carregar quando o componente se aproxima da área visível.
- *por estabilidade (vendor)*: separar código de terceiros, que muda pouco, do código próprio, que muda a cada versão, para aproveitar cache entre versões.

**Eliminação de código não usado (tree shaking).** O empacotador remove exportações não referenciadas. Depende de módulos com importação estática analisável, de declaração correta de efeitos colaterais por pacote e de build de produção. Complementa a divisão de código, não a substitui.

**Nome com impressão digital de conteúdo (content hash).** O nome do arquivo inclui um resumo criptográfico truncado do conteúdo. Mudou o conteúdo, mudou o nome. Permite cache de longa duração e imutável, porque "invalidar" vira "publicar outra URL". O documento de entrada (que referencia os nomes) é o único ponto não versionado e precisa ser revalidado.

**Mapa de código-fonte (source map).** Arquivo que relaciona posições no código minificado às do original. Serve a depuração e à simbolização de erros capturados em produção. O mapa pode conter o texto integral dos fontes embutido; publicado sem critério, entrega o código original a qualquer um.

**Matriz de suporte.** Contrato explícito do que o produto atende: navegadores e versões, sistemas operacionais, classes de dispositivo, e o *nível de serviço* de cada combinação (suporte pleno, suporte degradado, sem suporte e sem garantia). É insumo de transpilação, de complementos de compatibilidade, de testes e de atendimento.

**Detecção de capacidade (feature detection).** Testar se a API ou a propriedade existe e agir conforme o resultado. Contrasta com detecção por agente de usuário (UA sniffing), que infere a capacidade a partir da identificação do navegador. A segunda é frágil: identificações são falsificáveis, reformatadas pelos fabricantes e não correspondem a capacidades (versão igual, comportamento diferente por plataforma).

**Complemento de compatibilidade (polyfill) e servimento diferenciado.** Polyfill é código que implementa uma capacidade ausente. Servimento diferenciado entrega um artefato moderno (sem transpilação e sem complementos) a quem suporta o conjunto-alvo, e um artefato de compatibilidade aos demais. Evita que a maioria pague pelo custo da minoria.

**Defasagem de versão (version skew).** Estado em que partes do sistema rodam versões diferentes ao mesmo tempo. No cliente web, ocorre porque o usuário mantém uma aba aberta com artefatos da versão N enquanto o servidor já está na versão N+1. Sintomas típicos: o bloco de código referenciado pela página antiga foi removido (erro de carregamento de módulo dinâmico, 404 em bloco com hash) ou a página antiga envia ou espera dados em um formato que o servidor já mudou.

**Orçamento de desempenho.** Conjunto de limites numéricos (tamanho de script do caminho crítico, número de requisições de terceiros, métricas de experiência) verificados a cada mudança. Transforma desempenho em critério de aceite, não em esforço pontual.

## Regras

1. **DEVE** definir um orçamento de tamanho (script e total, comprimidos) para o caminho crítico e verificá-lo no pipeline, falhando a integração ao estourar. Porque: sem teto automatizado, o tamanho cresce em cada mudança pequena e ninguém é responsável pela soma.
2. **DEVE** calibrar o orçamento para o dispositivo e a rede de base do público real (percentil alto de lentidão), não para a máquina de desenvolvimento. Porque: o custo de execução de script em aparelho de entrada é várias vezes o de um aparelho recente.
3. **DEVE** dividir o código por rota como padrão, de modo que a primeira rota receba apenas o seu próprio código. Porque: a rota é o limite natural de navegação e o corte de maior retorno por menor custo.
4. **DEVE** carregar por importação dinâmica os módulos pesados usados apenas após interação (editores, gráficos, exportação, validadores grandes). Porque: o usuário que nunca aciona a função não deveria pagar por ela.
5. **DEVE** servir arquivos de ativos com nome contendo impressão digital de conteúdo e cabeçalho de cache de longa duração (ordem de um ano), marcados como imutáveis quando suportado. Porque: elimina revalidação e permite invalidar publicando outro nome.
6. **DEVE** servir o documento de entrada com revalidação obrigatória (validador de conteúdo) e nunca com cache de longa duração. Porque: ele referencia os nomes com hash; um documento antigo em cache aponta para blocos que podem não existir mais.
7. **DEVE** manter, durante uma janela de retenção, os ativos das versões anteriores disponíveis após uma implantação (implantar ativos novos *antes* do documento novo e não apagar os antigos de imediato). Porque: abas abertas com a versão N continuam pedindo blocos da versão N.
8. **DEVE** tratar falha de carregamento de bloco como erro esperado: capturar, tentar uma vez de novo e, persistindo, oferecer recarga da página (ou recarregar automaticamente no máximo uma vez, com guarda contra laço). Porque: mesmo com retenção, rede ruim e implantações rápidas produzem o caso.
9. **DEVE** garantir compatibilidade retroativa de contrato com o back-end durante a janela de retenção: nenhum campo novo obrigatório, nenhuma remoção, sem mudar semântica de campo existente, enquanto houver cliente antigo vivo. Porque: reter ativos não protege a página antiga de um servidor incompatível. Ver [../apis-e-contratos/](../apis-e-contratos/) e [convivência com versões antigas](./23-convivencia-com-versoes-antigas-em-campo.md).
10. **DEVE** ter uma matriz de suporte escrita, versionada com o código e derivada de dados de uso reais do próprio produto, com nível de serviço por célula. Porque: sem ela, cada pedido de "funciona em tal navegador" vira decisão ad hoc e a transpilação segue um padrão arbitrário.
11. **DEVE** expressar a matriz como configuração de máquina única (consulta de navegadores-alvo) lida por todas as ferramentas: transpilador, pós-processador de estilos, verificadores estáticos de compatibilidade. Porque: duas listas divergentes geram código que passa no build e falha em campo.
12. **DEVE** usar detecção de capacidade, nunca detecção por agente de usuário, para decidir entre caminho moderno e alternativa. Em CSS, preferir consulta condicional de suporte à propriedade. Porque: capacidade é o que importa e é testável; identificação é falsificável e envelhece.
13. **DEVE** publicar mapas de código-fonte apenas por um destes caminhos: (a) mapas ocultos (gerados, sem a referência no artefato público) enviados ao serviço de captura de erros e removidos do servidor público; (b) mapas atrás de autenticação da equipe; (c) mapas sem o conteúdo dos fontes embutido, aceitando rastros menos legíveis. Porque: mapa público com fontes embutidos entrega o código original; mapa ausente impede simbolizar erros de produção.
14. **DEVERIA** tratar o código-fonte do cliente como sempre inspecionável: segredos, regras de autorização e lógica sensível nunca ficam no cliente, com ou sem mapa. Porque: ocultar o mapa só aumenta o esforço de leitura, não o impede.
15. **DEVERIA** usar apenas importações nomeadas, declarar efeitos colaterais dos pacotes próprios e preferir dependências distribuídas em módulos estáticos analisáveis. Porque: sem isso o empacotador não consegue eliminar código morto.
16. **DEVERIA** separar dependências de terceiros em bloco próprio e estável. Porque: muda menos que o código próprio e sobrevive em cache entre versões. Contrapartida: em aplicações pequenas, um bloco de terceiros grande demais anula o ganho; meça.
17. **DEVE** exigir justificativa e medição de custo (tamanho comprimido, tempo de execução em aparelho de base, árvore de dependências transitivas) antes de adicionar dependência de terceiros ao cliente. Porque: cada dependência é custo permanente cobrado do usuário, e o custo transitivo costuma ser invisível na decisão.
18. **DEVE** carregar scripts de terceiros de rastreamento, anúncios e widgets de forma assíncrona, após o caminho crítico, com orçamento próprio e responsável nominal. Porque: são o maior fator de variação de desempenho fora do controle da equipe.
19. **DEVERIA** servir artefato moderno por padrão e entregar o de compatibilidade (transpilação mais complementos) apenas a quem o precisa, quando a fração de usuários que o exige for relevante. Porque: transpilar para o menor denominador comum dobra o custo de quem não precisa.
20. **DEVERIA** carregar complementos de compatibilidade somente para capacidades ausentes (decisão em tempo de execução) e não os embutir de forma incondicional. Porque: o complemento embutido pesa em todos os usuários.
21. **EVITAR** laços de importação dinâmica em cascata (bloco A só descobre B depois de executar). Porque: cria cadeia serial de requisições; pré-carregue os blocos previsíveis (próxima rota provável) com dica de pré-busca ou pré-carga.
22. **EVITAR** dividir em blocos pequenos demais. Porque: sobrecarga por requisição, perda de compressão e cascatas superam o ganho; critério prático é medir e consolidar blocos que quase sempre carregam juntos.
23. **EVITAR** nome de arquivo fixo para ativos mutáveis combinado com cache longo. Porque: usuários ficam presos à versão antiga sem forma de forçar atualização.
24. **DEVE** registrar a versão do artefato (identificador de build) em cada requisição do cliente ao back-end e na telemetria de erros. Porque: permite medir quantos clientes antigos estão vivos, decidir quando encerrar a retenção e correlacionar erros com versão. Ver [observabilidade no cliente](./24-observabilidade-no-cliente.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Primeira carga envia código de várias rotas | Dividir por rota e só entregar a rota inicial | Manter pacote único se a aplicação tem uma única tela e ela cabe no orçamento |
| Módulo grande é usado só após clique, envio ou abertura de painel | Importação dinâmica na interação, com pré-busca no hover, foco ou ociosidade | Embutir no bloco da rota se é usado em quase todas as sessões |
| Blocos A e B quase sempre carregam juntos | Consolidar | Manter separados se o uso conjunto é raro |
| Dependência de terceiros grande, usada em poucas telas | Isolar no bloco da rota ou da interação; avaliar alternativa menor ou implementação própria | Aceitar no bloco compartilhado só se for usada na maioria das rotas |
| Uma biblioteca só é usada para uma função pequena | Importação nomeada ou implementação local | Manter a biblioteca se a função for complexa e testada (criptografia, datas com fuso, parsing) |
| Aplicação de ciclo curto de sessão (segundos a minutos) | Recarga única em erro de bloco, retenção curta de ativos antigos | Aumentar retenção e travar versão (cliente e servidor da mesma versão) se a sessão é longa |
| Sessões longas (painéis, editores, fluxos de pagamento em várias etapas) | Travar versão por sessão no roteamento, retenção maior e aviso de nova versão disponível | Recarga automática somente se não houver estado local não salvo |
| Servidor muda formato de dado | Compatibilidade retroativa e futura, expansão e contração em duas implantações | Versionar a API explicitamente se não for possível manter compatibilidade |
| Fração de usuários em navegadores antigos é pequena (poucos pontos percentuais) | Servir moderno como padrão e avaliar suporte degradado ou mensagem de atualização | Servimento diferenciado se a fração é grande ou contratualmente obrigatória |
| Não há dados de uso do produto | Partir do indicador de interoperabilidade "amplamente disponível" (cerca de 30 meses após ficar interoperável nos navegadores principais) ou de um conjunto padrão da comunidade | Usar os dados do próprio produto assim que houver |
| Recurso novo da plataforma está disponível nos navegadores principais há pouco | Usar com detecção de capacidade e alternativa, ou esperar o estágio "amplamente disponível" | Usar direto se está dentro da matriz de suporte |
| Recurso é indetectável por teste de capacidade | Complemento de compatibilidade ou abandonar o recurso | Detecção por agente de usuário apenas como último recurso, isolada e documentada |
| Equipe usa captura de erros em produção | Mapas ocultos enviados no pipeline ao serviço de erros e removidos do público | Mapas privados atrás de autenticação se há ferramenta de depuração interna |
| Código sem segredo, propriedade intelectual pouco relevante, projeto aberto | Mapas públicos podem ser aceitáveis | Não publicar com fontes embutidos se há lógica de negócio proprietária |
| Documento de entrada servido por camada de cache intermediária | Garantir revalidação e invalidar a camada a cada implantação | Nunca deixar a camada ignorar o cabeçalho de revalidação |

> Nota (posição minoritária): parte da comunidade defende publicar mapas de código-fonte abertamente, porque o código do cliente já é inspecionável (rede, formatação de código, pontos de parada) e porque o envio privado exige ferramental extra e frágil. A posição dominante em ambientes com lógica proprietária é manter os mapas fora do alcance público e mover qualquer segredo para o servidor. As duas concordam num ponto: o mapa não é fronteira de segurança.

> Nota (posição minoritária): para a defasagem de versão, parte das plataformas resolve por trava de versão (o cliente só conversa com o servidor da mesma versão, exigindo roteamento por versão e retenção de implantações antigas). A posição dominante em desenho de API é compatibilidade retroativa e futura combinada com janelas de retenção, por não depender de infraestrutura específica e por servir também a clientes móveis.

## Checklist

**Ao planejar**

- [ ] Existe matriz de suporte escrita, com navegadores, versões, classes de dispositivo e nível de serviço, derivada de dados de uso reais?
- [ ] O dispositivo e a rede de base estão definidos e há aparelho ou perfil de teste correspondente?
- [ ] O orçamento de tamanho e de métricas está definido por tipo de página e numericamente?
- [ ] Os pontos de divisão estão desenhados: rota, interação, visibilidade, terceiros?
- [ ] Há estratégia de nomes com hash e política de cache por tipo de arquivo (ativo versionado, documento de entrada)?
- [ ] A política de implantação define quanto tempo os ativos antigos permanecem e como abas antigas são tratadas?
- [ ] O contrato com o back-end prevê a convivência de ao menos duas versões de cliente?
- [ ] A estratégia de mapas de código-fonte está decidida (oculto, autenticado ou sem fontes embutidos)?
- [ ] Há política para adicionar dependência de terceiros e para scripts de terceiros de terceiros?

**Ao revisar**

- [ ] O build de produção falha quando o orçamento estoura?
- [ ] O relatório de composição do pacote foi consultado (maiores módulos, duplicatas, dependências transitivas)?
- [ ] O bloco da rota inicial contém só o que a rota inicial usa?
- [ ] Há importações por espaço de nomes ou pacotes sem declaração de efeitos colaterais impedindo a eliminação de código?
- [ ] O documento de entrada é revalidado e os ativos têm cache imutável de longa duração?
- [ ] Os ativos da versão anterior sobrevivem à implantação? Testado abrindo uma aba antes e navegando depois?
- [ ] O erro de carregamento de bloco é capturado, recuperável e medido?
- [ ] Nenhum teste de capacidade foi substituído por checagem de agente de usuário?
- [ ] Os mapas de código-fonte não estão acessíveis em URL pública quando a política é privada? Conferido pela URL em produção?
- [ ] Cada nova dependência tem medição de custo registrada?
- [ ] A versão do artefato aparece em requisições e em telemetria?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Um único pacote com todas as rotas, tamanho cresce a cada versão | Divisão por rota e orçamento com falha de integração |
| Pico de erros de carregamento de módulo logo após cada implantação, com 404 em blocos com hash | Reter ativos antigos, publicar ativos antes do documento, recuperação com recarga única |
| Usuários "presos" na versão antiga por dias | Documento de entrada com revalidação; aviso de versão nova e atualização no próximo ponto seguro |
| Nome de ativo fixo com cache de um ano | Impressão digital de conteúdo no nome |
| Documento de entrada com cache longo ou camada intermediária ignorando revalidação | Revalidação por validador de conteúdo e invalidação na implantação |
| Bloqueio de bloco ou espera em cascata: bloco carrega bloco | Pré-carga dos blocos previsíveis; achatar dependências |
| Dezenas de blocos minúsculos | Consolidar blocos que carregam juntos |
| Importação do pacote inteiro por uma função | Importação nomeada, implementação local ou alternativa menor |
| Dependência adicionada sem medir; tamanho dobra após "pequena biblioteca" | Revisão de dependência com tamanho comprimido e custo de execução |
| Script de terceiros no caminho crítico, síncrono | Carga assíncrona após o caminho crítico, orçamento e dono nomeado |
| Várias ferramentas de rastreamento com função sobreposta | Manter uma e remover as redundantes |
| Detecção de navegador por agente de usuário para ativar recursos | Teste de capacidade; em CSS, consulta condicional |
| Transpilação para o menor denominador comum, complementos incondicionais | Matriz de suporte real, artefato moderno por padrão, complemento por capacidade ausente |
| Lista de navegadores-alvo diferente em cada ferramenta | Fonte única de configuração de alvos |
| Matriz de suporte nunca revisada ou "suportamos tudo" | Revisão periódica com dados de uso; níveis de serviço explícitos |
| Mapas de código-fonte com fontes embutidos servidos publicamente quando o código é proprietário | Mapas ocultos enviados ao serviço de erros e removidos do servidor |
| Mapas totalmente descartados e erros de produção ilegíveis | Envio privado de mapas na etapa de implantação |
| Segredo ou lógica de autorização no cliente "protegidos" por minificação | Mover para o servidor; minificação não é proteção |
| Orçamento definido uma vez, nunca verificado | Verificação em cada integração e medição com dados reais pós-lançamento |
| Servidor adiciona campo obrigatório logo após implantação; abas antigas falham ao enviar | Compatibilidade retroativa e expansão e contração em duas fases |

## Exemplo agnóstico

Pipeline de build e política de implantação, em pseudocódigo neutro.

```text
# 1. Matriz de suporte: fonte única, versionada
targets.config:
  include: "interoperável há >= 30 meses nos navegadores principais"
  include: "cobertura >= 98% do tráfego medido do produto (últimos 90 dias)"
  exclude: "navegadores sem manutenção há >= 24 meses"
  nivel_servico:
    pleno:     [matriz acima]
    degradado: [navegadores antigos ainda com > 1% de uso]   # sem recursos novos, funcional
    sem_suporte: [restante]                                  # mensagem de atualização

# 2. Build
build(source):
  graph = resolve_modules(source, imports = "estáticos analisáveis")
  graph = remove_unused_exports(graph)                  # eliminação de código não usado
  chunks = split(graph,
      entry_per_route = true,
      dynamic_import_points = marcados_no_código,       # interações pesadas
      vendor_chunk = estável_e_separado)
  for chunk in chunks:
      chunk.content = minify(transpile(chunk, targets.config))
      chunk.name = base(chunk) + "." + hash(chunk.content)[0:10] + ".js"
  entry_document = render_template(chunks.manifest, build_id = BUILD_ID)
  maps = emit_sourcemaps(chunks, embed_sources = false, reference_in_artifact = false)
  return chunks, entry_document, maps

# 3. Orçamento: falha a integração
check_budget(chunks):
  assert compressed_size(critical_path_scripts(chunks)) <= BUDGET_SCRIPT   # ex.: ~0,3 MiB (pouco código) a ~0,6 MiB (muito código) para 3 s; ver tópico 17
  assert count(third_party_requests(entry_document)) <= BUDGET_THIRD_PARTY
  assert no_chunk_grew_more_than(10%) or approved_exception

# 4. Implantação sem quebrar abas abertas (ordem importa)
deploy(chunks, entry_document, maps):
  upload(chunks, to = static_store, cache = "max-age=1ano, imutável")   # 1º: ativos novos
  keep(old_chunks, for = RETENCAO)                                      # RETENCAO >= maior sessão típica + folga
  upload_private(maps, to = error_tracking_service, build_id = BUILD_ID)
  publish(entry_document, cache = "revalidar sempre + validador")       # 2º: documento por último
  invalidate_intermediate_cache(entry_document)
  server.accept(clients = [BUILD_ID_atual, ..., BUILD_ID_atual - K])    # compatibilidade retroativa

# 5. Cliente: recuperação e detecção de versão nova
async load_chunk(name):
  for attempt in 1..2:                      # a segunda cobre falha passageira de rede
      try:
          module = await dynamic_import(name, bypass_failed_cache = attempt > 1)
          session.reloaded_for.remove(name)   # só o próprio pedaço libera a guarda dele
          return module
      catch LoadError: wait(short_backoff_with_jitter)
  if name not in session.reloaded_for and not has_unsaved_state():
      session.reloaded_for.add(name); reload_page(); return     # uma recarga por pedaço: guarda contra laço
  show("Não foi possível carregar esta parte.", actions = [retry, reload])   # avisa se há algo não salvo
  raise ChunkUnavailable                    # a fronteira de erro da região assume

on_interval_or_focus():
  latest = fetch("/version", cache = "no-store")
  if latest != BUILD_ID: banner("Atualização disponível", reload_at_next_safe_point = true)

every_request: header "x-client-build" = BUILD_ID    # medir clientes antigos vivos

# 6. Capacidade em vez de agente de usuário
if supports("api_x"): use_native_api_x()
else:                 lazy_import("fallback_api_x")           # complemento só para quem precisa
```

Expansão e contração para mudar o formato de um campo sem quebrar clientes antigos:

```text
Implantação 1 (expansão):  servidor passa a ler e escrever campo_novo E campo_antigo.
Implantação 2:             novo cliente passa a usar campo_novo.
Janela de retenção:        aguarda clientes antigos sumirem (medido por x-client-build).
Implantação 3 (contração): servidor deixa de escrever campo_antigo.
```

## Referências

**Livros**

- Jeremy Wagner, *Responsible JavaScript* (A Book Apart, 2021), partes sobre carregamento de JavaScript e ferramentas de build, controle de scripts de terceiros e resiliência — https://abookapart.com/products/responsible-javascript — embasa: tema do livro (custo de JavaScript, ferramentas de build, mitigação de terceiros) conforme a página oficial da editora. A página aberta não traz sumário nem texto dos capítulos (não aberto: citado por conhecimento consolidado, capítulos sobre carregamento de JavaScript e sobre terceiros); as regras de custo, divisão e terceiros foram confirmadas pelas outras fontes abertas abaixo.

**Artigos/papers**

- Web.dev, *Performance budgets 101* — https://web.dev/articles/performance-budgets-101 — embasa: definição de orçamento, tipos de métrica (quantidade, marcos, regras), referência inicial (menos de 170 KB de caminho crítico, TTI abaixo de 5 s em 3G), imposição em pipeline.
- Web.dev, *Apply instant loading with the PRPL pattern* — https://web.dev/articles/apply-instant-loading-with-prpl — embasa: pré-carga, divisão por rota, pré-cache, carga tardia.
- Web.dev, *Reduce JavaScript payloads with code splitting* — https://web.dev/articles/reduce-javascript-payloads-with-code-splitting — embasa: divisão por rota, por componente, por importação dinâmica na interação, separação de terceiros em bloco estável, passos para decidir pontos de divisão.
- Web.dev, *Reduce JavaScript payloads with tree shaking* — https://web.dev/articles/reduce-javascript-payloads-with-tree-shaking — embasa: requisitos de eliminação de código (módulos estáticos, declaração de efeitos colaterais, importação nomeada, build de produção).
- Web.dev, *Prevent unnecessary network requests with the HTTP Cache* — https://web.dev/articles/http-cache — embasa: URLs com impressão digital e cache de um ano, revalidação do documento de entrada por validador.
- Web.dev, *Identify slow third-party JavaScript* — https://web.dev/articles/identify-slow-third-party-javascript — embasa: medição do custo de terceiros (bloqueio de requisições, mediana de várias execuções, sob condições móveis) e remoção de redundâncias.
- Addy Osmani/equipe V8, *The cost of JavaScript in 2019* — https://v8.dev/blog/cost-of-javascript-2019 — embasa: custo de download e execução, diferença entre classes de aparelho, divisão de pacotes grandes e evitar scripts em linha grandes.
- Malte Ubl, *Version Skew* — https://www.industrialempathy.com/posts/version-skew/ — embasa: estratégias contra defasagem de versão (travar versão, compatibilidade retroativa e futura, janela de rollback, versionamento explícito).
- Vercel, *Skew Protection* — https://vercel.com/docs/concepts/deployments/skew-protection — embasa: exemplo concreto de trava de versão por identificador de implantação, não fixação de navegação de documento, idade máxima das implantações retidas e sessões longas (a política de idade é específica do produto; o princípio é geral).
- Sentry, *Fixing ChunkLoadErrors in JavaScript* — https://sentry.io/answers/chunk-load-errors-javascript — embasa: causa de erros de carregamento de bloco após implantação e opções de recuperação.

**Blogs**

- Alex Russell, *The Performance Inequality Gap, 2026* — https://infrequently.org/2025/11/performance-inequality-gap-2026/ — embasa: orçamento de script e total para a primeira carga por alvo de tempo, definição de dispositivo de base e rede de percentil alto.
- LaunchDarkly, *Your Source Maps Should Be Public* — https://launchdarkly.com/docs/tutorials/make-source-maps-public — embasa: posição minoritária favorável à publicação aberta de mapas e seus riscos (facilitam a leitura do código original).

**Sites/guias de referência**

- MDN Web Docs, *Feature detection* — https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Testing/Feature_detection — embasa: detecção de capacidade versus detecção por agente de usuário, consulta condicional de suporte em CSS, limites (recursos indetectáveis exigem complemento).
- web.dev, *Baseline* — https://web.dev/baseline — embasa: estágios de disponibilidade (limitada, recém-disponível, amplamente disponível após 30 meses) e uso como alvo da matriz de suporte.
- Browserslist (repositório e documentação) — https://github.com/browserslist/browserslist — embasa: fonte única de navegadores-alvo consumida por várias ferramentas, consultas por cobertura, por estatísticas próprias e por indicador de interoperabilidade, verificação de cobertura.
- Chrome for Developers, *Source maps* — https://developer.chrome.com/docs/devtools/javascript/source-maps — embasa: função do mapa de código-fonte (depuração do original sobre o código minificado, referência no artefato).
- Resultado de busca consolidado sobre publicação segura de mapas (mapas ocultos, envio e remoção, mapas sem fontes embutidos, mapas protegidos por autenticação), consultado por busca e não aberto página a página; as regras 13 e 14 se apoiam também no artigo do LaunchDarkly e no de Chrome acima.

**Fora de escopo, ver:** pipeline e versionamento de artefatos em [../entrega-continua/](../entrega-continua/); CDN e cache HTTP em [../escalabilidade-e-performance/](../escalabilidade-e-performance/); segurança da cadeia de suprimentos em [../seguranca-por-design/](../seguranca-por-design/); empacotamento e publicação móvel em [22-distribuicao-de-clientes-moveis](./22-distribuicao-de-clientes-moveis.md).
