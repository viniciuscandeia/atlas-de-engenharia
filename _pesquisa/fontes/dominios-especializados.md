# Fontes: dominios-especializados

Registro bruto das URLs abertas durante a escrita dos 4 tópicos, sem duplicatas. Cada linha traz a URL, os tópicos que a usaram (número do arquivo em assuntos/dominios-especializados) e o que ela embasa. Quando o mesmo endereço foi classificado com tipos diferentes em tópicos diferentes, ele aparece uma vez, no tipo mais forte, com a observação.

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

## Artigos

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://spinroot.com/gerard/pdf/P10.pdf | 01 | Holzmann, Power of Ten: poucas regras verificáveis, sem recursão, laços limitados, sem alocação dinâmica após a inicialização |
| https://research.google/pubs/the-tail-at-scale/ | 01, 02 | The Tail at Scale: latência de cauda em requisição e resposta distinta de garantia de prazo (só o abstract) |
| https://www.cs.unc.edu/~anderson/teach/comp790/papers/mars_pathfinder_long_version.html | 02 | Caso Mars Pathfinder: inversão de prioridade, vigilante de prazo, correção por herança |
| https://www.rfc-editor.org/rfc/rfc7228.html | 03 | Classes de dispositivos restritos, energia e estratégias de comunicação |
| https://www.rfc-editor.org/rfc/rfc9019.html | 03 | Arquitetura de atualização de firmware, manifesto, anti-retrocesso e recuperação |
| https://www.rfc-editor.org/rfc/rfc7252.html | 03 | Mensagens confirmáveis, retransmissão com recuo e cabeçalho curto (leitura parcial) |
| https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html | 03 | Níveis de garantia, sessão persistente e validade de mensagem (leitura parcial) |
| https://gafferongames.com/post/deterministic_lockstep/ | 04 | Lockstep, determinismo, entradas redundantes |
| https://gafferongames.com/post/floating_point_determinism/ | 04 | Ponto flutuante e determinismo entre máquinas |
| https://gafferongames.com/post/snapshot_compression/ | 04 | Quantização e delta |
| https://gafferongames.com/post/snapshot_interpolation/ | 04 | Buffer de interpolação e jitter |
| https://gafferongames.com/post/state_synchronization/ | 04 | Priorização por acumulador e suavização de erro |
| https://gafferongames.com/post/reliability_ordering_and_congestion_avoidance_over_udp/ | 04 | Confiabilidade sobre transporte não confiável |
| https://gdcvault.com/play/1024001 | 04 | ECS e determinismo em arquitetura de jogo em rede (só a descrição da sessão) |

## Blogs

| URL | Tópicos | Embasa |
|-----|---------|--------|
| https://gafferongames.com/post/fix_your_timestep/ | 01, 04 | Passo fixo, acumulador, espiral da morte, interpolação, determinismo |
| https://betterembsw.blogspot.com/ | 01, 03 | Análise estática, avisos de compilador, revisão por pares, dívida técnica e longevidade de produto em embarcados |
| https://groups.google.com/g/mechanical-sympathy/c/icNZJejUHfE/m/BfDekfBEs_sJ | 02 | Omissão coordenada: exemplo numérico e remédio |
| https://interrupt.memfault.com/blog/device-firmware-update-cookbook | 03 | DFU separado, bootloader imutável, marca de validade, contador de boot |
| https://interrupt.memfault.com/blog/firmware-watchdog-best-practices | 03 | Cão de guarda de hardware e software, causa de reinício |
| https://memfault.com/blog/ota-testing-101-the-ultimate-guide/ | 03 | Testes de OTA, falhas injetadas, ondas e critérios de promoção |
| https://memfault.com/blog/ota-update-checklist-for-embedded-devices/ | 03 | Coortes, monitoramento, reversão e delta |
| https://gafferongames.com/post/what_every_programmer_needs_to_know_about_game_networking/ | 04 | Três modelos de rede e quando usar cada um |
| https://www.gabrielgambetta.com/client-server-game-architecture.html | 04 | Servidor autoritativo e cliente não confiável |
| https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html | 04 | Predição no cliente e reconciliação |
| https://www.gabrielgambetta.com/entity-interpolation.html | 04 | Interpolação de entidades |
| https://www.gabrielgambetta.com/lag-compensation.html | 04 | Compensação de latência |
| https://www.gabrielgambetta.com/client-side-prediction-live-demo.html | 04 | Papel de cada técnica de rede |
| https://github.com/SanderMertens/ecs-faq | 04 | Definição, custos e benefícios de ECS |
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
| https://github.com/pond3r/ggpo | 04 | Rollback como execução especulativa de entradas previstas |
| https://en.wikipedia.org/wiki/Discrete-event_simulation | 04 | Lista de eventos, salto de relógio, réplicas, aquecimento |

## Problemas registrados por tópico

### 01 fundamentos-e-criterio-de-entrada
- Kopetz (Real-Time Systems) não foi aberto: a Springer redirecionou para autenticação; citado por conhecimento consolidado, com as classes hard, firm e soft confirmadas pelo material da TU Dresden.
- Livro de Lee e Seshia: só a página oficial, a estrutura e os slides foram lidos.
- Koopman (blog): a página inicial trouxe pouco sobre tempo real; usado só para análise estática e dívida técnica.
- Game Engine Architecture, Software Architecture in Practice, Mechanical Sympathy (palestra) e o livro Better Embedded System Software não foram abertos nem citados.
- O texto do PDF do Holzmann e da aula da TU Dresden foi extraído com pdftotext sobre o arquivo salvo pelo WebFetch.

### 02 sistemas-de-tempo-real
- Nenhum livro teve o texto aberto: Buttazzo só catálogo (Springer exigiu login); Liu, Kopetz e Burns e Wellings por conhecimento consolidado.
- PDFs de Liu e Layland e de Wilhelm et al. bloqueados (403) ou ilegíveis; Sha et al., Vestal e Liu e Layland por conhecimento consolidado, com confirmação parcial na Wikipedia.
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

### 04 jogos-e-simulacao
- Página da Valve Developer Community e PDF de Bernier (GDC 2001) retornaram 403; não citados.
- Livros de Gregory, Glazer e Madhav e Law não abertos nem citados; Fabian só com o índice lido.
- Palestra de Ford (GDC 2017) só com a descrição da sessão; detalhes numéricos de taxa de ciclo e ajuste de ritmo vêm de resumo secundário (Edgegap), indicativo.
- A página do GGPO não detalha requisitos (estado salvável, determinismo); essa parte vem de conhecimento consolidado.
- Valores de ajuste (teto de 200 a 250 ms de rebobinagem, taxas de ciclo de 20 a 30) são heurísticas sem fonte aberta direta.
