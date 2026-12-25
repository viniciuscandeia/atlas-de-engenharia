# Fontes: dominios-especializados

Registro bruto das URLs abertas durante a escrita dos 6 tópicos, sem duplicatas. Cada linha traz a URL, os tópicos que a usaram (número do arquivo em assuntos/dominios-especializados) e o que ela embasa. Quando o mesmo endereço foi classificado com tipos diferentes em tópicos diferentes, ele aparece uma vez, no tipo mais forte, com a observação.

Limites conhecidos da pesquisa: nenhum livro de referência teve o texto dos capítulos aberto (Lee e Seshia, Buttazzo, Kopetz, Liu, Burns e Wellings, White, Koopman, Gregory, Glazer e Madhav, Law); páginas de editora (Springer, O'Reilly) exigiram login ou retornaram 403; vários PDFs ficaram ilegíveis ou bloqueados; muitas fontes abertas são secundárias (Wikipedia, resumos). Os problemas por tópico estão na seção final.

## Livros

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://ptolemy.berkeley.edu/books/leeseshia/ | 01 | Lee e Seshia: definição de sistema ciberfísico e origem dos desafios na interação com o mundo físico (só a página oficial) |
| https://ptolemy.berkeley.edu/books/leeseshia/structure.html | 01 | Estrutura do livro de Lee e Seshia |
| https://ptolemy.berkeley.edu/projects/chess/eecs149/lectures/CyberPhysicalSystems.pdf | 01 | Slides dos autores: custo de falhas e escala de software embarcado |
| https://www.eyrolles.com/Loisirs/Livre/hard-real-time-computing-systems-9780387231372 | 02 | Buttazzo, Hard Real-Time Computing Systems: página de catálogo (texto não aberto) |
| https://pragprog.com/titles/jgade/test-driven-development-for-embedded-c/ | 03 | Grenning, TDD para C embarcado: dublês e camada de isolamento, teste fora do alvo (só sumário e descrição) |
| https://gameprogrammingpatterns.com/game-loop.html | 01, 04 | Passo fixo, acumulador, interpolação, limite de iterações, orçamento por quadro, tempo de simulação versus tempo real (classificada como site no tópico 01 e livro no 04) |
| https://gameprogrammingpatterns.com/object-pool.html | 04 | Pool de objetos, lista livre, pool cheio |
| https://gameprogrammingpatterns.com/data-locality.html | 04 | Localidade de cache, arrays de componentes, quente e frio |
| https://www.dataorienteddesign.com/dodbook/ | 04 | Princípio de projeto orientado a dados (só o índice lido) |
| https://hpbn.co/webrtc/ | 05 | Transporte de mídia em tempo real: UDP em vez de TCP, bloqueio de cabeça de fila, jitter e adaptação de taxa |
| https://dataintensive.net/ | 06 | Página oficial do DDIA (sem texto do capítulo 5); citado por conhecimento consolidado, concorrência por acontece-antes e última escrita vence |

## Artigos

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://spinroot.com/gerard/pdf/P10.pdf | 01 | Holzmann, Power of Ten: poucas regras verificáveis, sem recursão, laços limitados, sem alocação dinâmica após a inicialização |
| https://research.google/pubs/the-tail-at-scale/ | 01, 02 | The Tail at Scale: latência de cauda em requisição e resposta distinta de garantia de prazo (só o abstract) |
| https://www.math.unipd.it/~tullio/RTS/2009/SRL-1990.pdf | 02 | Sha, Rajkumar e Lehoczky (1990), texto aberto em 2026-12-25: herança bloqueia até min(n, m) seções críticas; teto, no máximo uma, sem deadlock |
| https://www.cs.unc.edu/~anderson/teach/comp790/papers/mars_pathfinder_long_version.html | 02 | Caso Mars Pathfinder: inversão de prioridade, vigilante de prazo, correção por herança; reinício visto antes do pouso e não reproduzido (reaberta em 2026-12-25) |
| https://www.rfc-editor.org/rfc/rfc7228.html | 03 | Classes de dispositivos restritos, energia e estratégias de comunicação |
| https://www.rfc-editor.org/rfc/rfc9019.html | 03 | Arquitetura de atualização de firmware, manifesto, anti-retrocesso e recuperação |
| https://www.rfc-editor.org/rfc/rfc7252.html | 03 | Mensagens confirmáveis, retransmissão com recuo e cabeçalho curto (leitura parcial) |
| https://www.rfc-editor.org/rfc/rfc7959.html | 03 | Transferência em blocos para o protocolo restrito |
| https://www.rfc-editor.org/rfc/rfc8613.html | 03 | Segurança de objeto fim a fim |
| https://www.rfc-editor.org/rfc/rfc9175.html | 03 | Frescor da requisição e proteção contra amplificação |
| https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html | 03 | Níveis de garantia, sessão persistente e validade de mensagem (leitura parcial) |
| https://gafferongames.com/post/deterministic_lockstep/ | 04 | Lockstep, determinismo, entradas redundantes |
| https://gafferongames.com/post/floating_point_determinism/ | 04 | Ponto flutuante e determinismo entre máquinas |
| https://gafferongames.com/post/snapshot_compression/ | 04 | Quantização e delta |
| https://gafferongames.com/post/snapshot_interpolation/ | 04 | Buffer de interpolação e jitter |
| https://gafferongames.com/post/state_synchronization/ | 04 | Priorização por acumulador e suavização de erro |
| https://gafferongames.com/post/reliability_ordering_and_congestion_avoidance_over_udp/ | 04 | Confiabilidade sobre transporte não confiável |
| https://gdcvault.com/play/1024001 | 04 | ECS e determinismo em arquitetura de jogo em rede (só a descrição da sessão) |
| https://www.rfc-editor.org/rfc/rfc8216 | 05 | Modelo de playlist, duração alvo, janela deslizante, regras entre variantes, cifragem de segmento |
| https://web.stanford.edu/class/cs244/papers/sigcomm2014-video.pdf | 05 | Adaptação por buffer (reserva e colchão), VBR, partida; o PDF veio binário e o conteúdo foi lido pela versão HTML do pré-impresso |
| https://arxiv.org/html/1401.2209 | 05 | Texto do algoritmo baseado em buffer e resultados do teste A/B |
| https://arxiv.org/abs/1905.01517 | 06 | Sun et al. (só o resumo): OT e CRDT seguem a mesma abordagem geral de transformação |
| https://www.inkandswitch.com/essay/local-first/ | 06 | Local-first: réplica primária, offline, conflito na mesma propriedade, histórico, limites |
| https://martin.kleppmann.com/2019/03/25/papoc-interleaving-anomalies.html | 06 | Anomalia de intercalação; convergência não basta; errata |
| https://martin.kleppmann.com/2020/04/27/papoc-list-move.html | 06 | Mover elementos em listas: duplicação ao remover e reinserir |

## Blogs

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://gafferongames.com/post/fix_your_timestep/ | 01, 04 | Passo fixo, acumulador, espiral da morte, interpolação, determinismo |
| https://betterembsw.blogspot.com/ | 01, 03 | Análise estática, avisos de compilador, revisão por pares, dívida técnica e longevidade de produto em embarcados |
| https://groups.google.com/g/mechanical-sympathy/c/icNZJejUHfE/m/BfDekfBEs_sJ | 02 | Omissão coordenada: exemplo numérico e remédio |
| https://interrupt.nordicsemi.com/blog/device-firmware-update-cookbook | 03 | DFU separado, bootloader imutável, marca de validade, contador de boot (lido no endereço antigo, interrupt.memfault.com; o novo respondeu 403 em 2026-12-25) |
| https://interrupt.nordicsemi.com/blog/firmware-watchdog-best-practices | 03 | Cão de guarda de hardware e software, causa de reinício (lido no endereço antigo; o novo respondeu 403 em 2026-12-25) |
| https://memfault.com/blog/ota-testing-101-the-ultimate-guide/ | 03 | Testes de OTA, falhas injetadas, ondas e critérios de promoção |
| https://memfault.com/blog/ota-update-checklist-for-embedded-devices/ | 03 | Coortes, monitoramento, reversão e delta |
| https://gafferongames.com/post/what_every_programmer_needs_to_know_about_game_networking/ | 04 | Três modelos de rede e quando usar cada um |
| https://www.gabrielgambetta.com/client-server-game-architecture.html | 04 | Servidor autoritativo e cliente não confiável |
| https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html | 04 | Predição no cliente e reconciliação |
| https://www.gabrielgambetta.com/entity-interpolation.html | 04 | Interpolação de entidades |
| https://www.gabrielgambetta.com/lag-compensation.html | 04 | Compensação de latência |
| https://www.gabrielgambetta.com/client-side-prediction-live-demo.html | 04 | Papel de cada técnica de rede |
| https://github.com/SanderMertens/ecs-faq | 04 | Definição, custos e benefícios de ECS |
| https://www.mux.com/blog/per-title-encoding-scale | 05 | Envoltório convexo, abordagens, custo computacional e limites da escada por título |
| https://www.mux.com/articles/low-latency-live-streaming-developers-guide-ll-hls-webrtc-cmaf | 05 | Faixas de latência e trade-offs de escala e custo por modo |
| https://www.mux.com/articles/low-latency-video-streaming-a-complete-guide-with-definitions-examples-and-more | 05 | Componentes da latência ponta a ponta e efeito de segmento e buffer |
| https://mux.com/articles/multi-drm-video-streaming-widevine-fairplay-playready | 05 | Sistemas de DRM, dois modos de cifra, serviço de licenças, níveis de segurança |
| https://www.mux.com/articles/qoe | 05 | Métricas de QoE e ações associadas |
| https://streamingmedia.com/Articles/Editorial/Featured-Articles/How-Netflix-Pioneered-Per-Title-Video-Encoding-Optimization-108547.aspx | 05 | Crítica à escada fixa e método por título |
| https://www.figma.com/blog/how-figmas-multiplayer-technology-works/ | 06 | Servidor autoritativo por documento, registrador por propriedade, posição fracionária, ciclos, offline, desfazer |
| https://www.figma.com/blog/realtime-editing-of-ordered-sequences/ | 06 | Posição em cadeia de precisão arbitrária; posição única para a segunda inserção no mesmo ponto |
| https://tiny.cloud/blog/real-time-collaboration-ot-vs-crdt | 06 | Comparação OT × CRDT em texto rico e escolha de produção |
| https://dev.to/beefedai/crdt-vs-ot-choosing-the-right-collaboration-algorithm-50io | 06 | Critérios de escolha, tombstones, instantâneos, presença separada, híbrido (fonte de prática, não primária) |
| https://edgegap.com/blog/game-backend-deep-dive-overwatch-2016-netcode-architecture-rollback | 04 | Resumo secundário: taxa de ciclo, relógio do cliente, ajuste de ritmo (indicativo) |

## Sites

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://os.inf.tu-dresden.de/Studium/RTS/SS2026/01-Introduction.pdf | 01 | Prazos ditados pelo ambiente, classes hard, firm e soft, pior caso no escalonamento |
| https://www.kernel.org/doc/html/latest/core-api/real-time/theory.html | 02 | Núcleo preemptivo: travas com herança, interrupções em threads |
| https://en.wikipedia.org/wiki/Rate-monotonic_scheduling | 02 | Limite de utilização do RM, teste hiperbólico, hipóteses |
| https://en.wikipedia.org/wiki/Earliest_deadline_first_scheduling | 02 | Otimalidade e limite U<=1 do EDF, sobrecarga, prazo restrito |
| https://en.wikipedia.org/wiki/Worst-case_execution_time | 02 | Métodos de WCET, efeitos de hardware, margem |
| https://en.wikipedia.org/wiki/Priority_inheritance | 02 | Inversão e herança de prioridade |
| https://en.wikipedia.org/wiki/Time-triggered_architecture | 02 | Contraste entre disparo por tempo e por evento |
| https://docs.aws.amazon.com/iot/latest/developerguide/device-shadow-document.html | 03 | Modelo desejado, reportado e delta; versionamento do documento de estado |
| https://uptane.org/learn-more/threat | 03 | Ataques de retrocesso, congelamento, mix-and-match e comprometimento de chave |
| https://en.wikipedia.org/wiki/The_Power_of_10:_Rules_for_Developing_Safety-Critical_Code | 03 | As dez regras de código crítico |
| https://en.wikipedia.org/wiki/Flash_memory | 03 | Resistência típica de 10 mil a 100 mil apagamentos, até 1 milhão |
| https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act | 03 | Datas de vigência do regulamento europeu |
| https://digital-strategy.ec.europa.eu/en/policies/cra-reporting | 03 | Prazos de notificação (24 h e 72 h) |
| https://www.gov.uk/government/publications/the-uk-product-security-and-telecommunications-infrastructure-product-security-regime | 03 | Regime britânico: vigência e três requisitos |
| https://webstore.iec.ch/en/publication/5515 | 03 | IEC 61508 (só a página do catálogo) |
| https://webstore.iec.ch/en/publication/22794 | 03 | IEC 62304 (só a página do catálogo) |
| https://webstore.iec.ch/en/publication/34421 | 03 | IEC 62443-4-2 (só a página do catálogo) |
| https://www.faa.gov/regulations_policies/advisory_circulars/index.cfm/go/document.information/documentID/1032046 | 03 | AC 20-115D, que cita a DO-178C |
| https://www.etsi.org/deliver/etsi_en/303600_303699/303645/ | 03 | Diretório de versões da ETSI EN 303 645 |
| https://misra.org.uk/ | 03 | MISRA C (só a página oficial) |
| https://github.com/pond3r/ggpo | 04 | Rollback como execução especulativa de entradas previstas |
| https://en.wikipedia.org/wiki/Discrete-event_simulation | 04 | Lista de eventos, salto de relógio, réplicas, aquecimento |
| https://developer.apple.com/streaming/hls-authoring-specification-for-apple-devices.html | 05 | Segmento de 6 s, quadro-chave a cada 2 s, tabela de exemplo de taxas (sem razão fixa entre degraus), margens de taxa, janela ao vivo, partes da baixa latência |
| https://howvideo.works/ | 05 | Vocabulário de processamento, papel de origem e CDN, multi-CDN, medição de qualidade |
| https://web.dev/articles/media-session | 05 | Integração do player com controles do sistema (uso marginal) |
| https://en.wikipedia.org/wiki/Operational_transformation | 06 | Fundamentos de OT, TP1/TP2, servidor central, desfazer em grupo, Ellis e Gibbs |
| https://crdt.tech/ | 06 | Definição de CRDT e merge automático sem servidor central |
| https://docs.yjs.dev/api/about-awareness | 06 | Presença efêmera, heartbeat e expiração de 30 s |

## Problemas registrados por tópico

### 01 fundamentos-e-criterio-de-entrada
- Kopetz (Real-Time Systems) não foi aberto: a Springer redirecionou para autenticação; citado por conhecimento consolidado, com as classes hard, firm e soft confirmadas pelo material da TU Dresden.
- Livro de Lee e Seshia: só a página oficial, a estrutura e os slides foram lidos.
- Koopman (blog): a página inicial trouxe pouco sobre tempo real; usado só para análise estática e dívida técnica.
- Game Engine Architecture, Software Architecture in Practice, Mechanical Sympathy (palestra) e o livro Better Embedded System Software não foram abertos nem citados.
- O texto do PDF do Holzmann e da aula da TU Dresden foi extraído com pdftotext sobre o arquivo salvo pelo WebFetch.

### 02 sistemas-de-tempo-real
- Nenhum livro teve o texto aberto: Buttazzo só catálogo (Springer exigiu login); Liu, Kopetz e Burns e Wellings por conhecimento consolidado.
- PDFs de Liu e Layland e de Wilhelm et al. bloqueados (403) ou ilegíveis; Vestal e Liu e Layland por conhecimento consolidado, com confirmação parcial na Wikipedia.
- PDF de Burns, Baruah e Guo (2016) baixado mas ilegível; criticidade mista apoiada em resultados de busca e conhecimento consolidado.
- Wiki de tempo real da Linux Foundation retornou 403; palestra de Gil Tene no YouTube falhou; substituídos pelo post do Mechanical Sympathy.
- The Tail at Scale: só o abstract; técnicas de tolerância à cauda (requisições com cobertura) não citadas por falta de texto aberto.
- Muitas fontes abertas são Wikipedia (secundárias). Só 1 livro com página aberta (catálogo, não conteúdo).
- O arquivo teve alteração externa em disco reportada após a escrita, não inspecionada.

### 03 embarcados-e-iot
- Livros de White e de Koopman não abertos (White só por descrição em feed de busca; Koopman só o blog); marcados como citados por conhecimento consolidado.
- Grenning só na página da editora; a página não menciona HAL nem dual targeting, então a regra de teste fora do alvo se apoia também nas demais fontes.
- PDF original de Holzmann e NISTIR 8259 ilegíveis; Holzmann confirmado só pela Wikipedia; NISTIR 8259 não citado.
- Padrão Uptane deu 404; só o modelo de ameaças foi aberto, sem detalhe de chaves offline e limiar de assinaturas (apoiado em conhecimento consolidado e no RFC 9019).
- Página do livro de White na O'Reilly deu 403; Interrupt "ota-for-embedded-systems" deu 404; MQTT v5 e RFC 7252 lidos só em parte por truncamento.

- Conferência de 2026-12-25: norma automotiva de segurança funcional (403) e texto do regulamento europeu no EUR-Lex não abriram; não citados como conferidos.

### 04 jogos-e-simulacao
- Página da Valve Developer Community e PDF de Bernier (GDC 2001) retornaram 403; não citados.
- Livros de Gregory, Glazer e Madhav e Law não abertos nem citados; Fabian só com o índice lido.
- Palestra de Ford (GDC 2017) só com a descrição da sessão; detalhes numéricos de taxa de ciclo e ajuste de ritmo vêm de resumo secundário (Edgegap), indicativo.
- A página do GGPO não detalha requisitos (estado salvável, determinismo); essa parte vem de conhecimento consolidado.
- Valores de ajuste (teto de rebobinagem de 200 ms, taxas de ciclo de 20 a 30) são heurísticas sem fonte aberta direta.

### 05 midia-e-streaming-de-audio-e-video
- O livro de Jan Ozer (Video Encoding by the Numbers) não foi aberto; citado por conhecimento consolidado, e o espaçamento dos degraus segue a tabela de exemplo do guia de autoria da Apple e as fontes sobre escada por título. O livro de Grigorik foi aberto (hpbn.co, gratuito pelo autor), cumprindo o mínimo de 1 livro sem depender do citado.
- O post original da Netflix sobre escada por título retornou 403; o método foi embasado pelo artigo da Streaming Media e pelo blog da Mux.
- O Google Books pediu CAPTCHA e não foi contornado.
- O PDF do paper de buffer (SIGCOMM 2014) veio como binário comprimido; o conteúdo foi lido pela versão HTML do pré-impresso no arXiv, que traz o mesmo núcleo. A versão do SIGCOMM pode ter diferenças de detalhe.
- A RFC 8216 foi lida só até a seção 6.2.4, porque a página foi truncada; as responsabilidades do cliente (6.3) ficaram sem leitura direta.
- A ISO/IEC 23009-1 (DASH) não foi aberta, por ser paga; o formato é citado só por conhecimento geral e pelo site howvideo.works. A página da Mux sobre assinatura de URL e DRM e as buscas por métricas de QoE retornaram 404 em algumas URLs. As regras de proteção de conteúdo e de cache se apoiam em resultado de busca e na página multi-DRM da Mux, sem confirmação em fonte primária aberta (a DASH-IF Security Guidelines apareceu na busca mas não foi aberta).
- Meta de QoE: só a de travamento (abaixo de 1%, melhores em 0,5% ou menos) está na fonte; as de falha e de saída antes do início saíram do texto em 2026-12-25 por falta de fonte.
- O texto cita HLS, DASH, CMAF e WebRTC como nomes de formatos padronizados do domínio, o que pode ser lido como tensão com a regra de agnosticismo; nomes de fornecedores e de DRM ficaram só em Referências.

### 06 colaboracao-em-tempo-real
- Texto do livro DDIA cap. 5 não acessível: Google Books bloqueou com CAPTCHA, o O'Reilly retornou 403 e os PDFs do ScyllaDB vieram em binário ilegível. Citado como não aberto, por conhecimento consolidado, com confirmação nas demais fontes.
- Papers de Ellis e Gibbs (1989) e Sun et al. (1998) não foram abertos diretamente; a Wikipedia sobre OT foi usada como confirmação, e as três propriedades seguem a literatura consolidada.
- PDFs do arXiv (Sun, OT × CRDT; em 2026-12-25 só o resumo foi lido), da Prakash e Knister (desfazer seletivo) e a FAQ de OT de Sun (HTTP 500) não puderam ser lidos. O desfazer seletivo foi redigido por conhecimento consolidado, pela Wikipedia e pelo Figma, sem citar essas URLs.
- Escala por documento quente, roteamento sticky e fencing de escritor não têm fonte aberta que detalhe o tema; o Figma só indica um processo por documento. O restante é conhecimento consolidado, sem fonte aberta própria.
- A fonte dev.to é de prática, não primária. Há 4 tipos de fonte (livro, artigo, blog, site), mas o livro não foi lido em texto.
