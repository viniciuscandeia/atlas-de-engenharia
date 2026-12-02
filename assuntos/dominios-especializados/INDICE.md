---
assunto: "dominios-especializados"
resumo: "Quando e como tratar tempo real, embarcados e IoT, e jogos e simulação como domínios com restrição dominante que invalida regras gerais de projeto."
quando_ler: "Ao receber requisito de prazo rígido, de recurso fixo, de dispositivo em campo ou de simulação interativa; antes de escolher estilo arquitetural, escalonamento, estratégia de atualização remota ou modelo de rede; ao decidir se um caso é de fato um domínio especializado."
---

# Domínios especializados: índice

Este índice orienta agentes de IA. Leia as regras-núcleo primeiro, depois abra só os tópicos que o cenário exigir. O tópico 01 vem antes dos demais: decide se o domínio se aplica e como isolar o núcleo. Cada tópico traz as 7 seções do modelo, com regras numeradas, decisões, antipadrões e exemplo agnóstico.

## Regras-núcleo

1. DEVE identificar por escrito a restrição dominante (prazo, recurso, conectividade, orçamento por ciclo) com valor numérico e consequência da violação, antes de escolher estilo arquitetural. Porque "tem que ser instantâneo" costuma esconder um requisito mal formulado, e a arquitetura certa depende da consequência real. Ver [01](01-fundamentos-e-criterio-de-entrada.md).
2. DEVE tratar como especializada só a parte do sistema afetada pela restrição, isolando o núcleo atrás de fronteira assíncrona com buffer limitado e política de perda explícita. Porque aplicar o rigor ao sistema inteiro encarece tudo, e o resto não pode atrasar o núcleo. Ver [01](01-fundamentos-e-criterio-de-entrada.md).
3. DEVE dimensionar pelo pior caso medido e analisado, mais folga declarada, nunca pela média. Porque a falha ocorre no pior caso, e tempo real é previsibilidade, não velocidade. Ver [01](01-fundamentos-e-criterio-de-entrada.md) e [02](02-sistemas-de-tempo-real.md).
4. EVITAR classificar como tempo real um sistema com meta de latência em percentil, sem consequência física e com capacidade elástica, e EVITAR criar domínio especializado por precaução. Porque é problema de desempenho e capacidade, resolvido com as técnicas gerais, e o custo do rigor só se paga com consequência real do erro. Ver [01](01-fundamentos-e-criterio-de-entrada.md).
5. DEVE classificar cada requisito temporal como rígido, firme ou brando, registrando prazo, taxa de perda aceita e ação em caso de perda. Porque a classe define o nível de prova e o comportamento de contenção, que não se improvisa em operação. Ver [02](02-sistemas-de-tempo-real.md).
6. DEVE provar escalonabilidade por análise (utilização, tempo de resposta ou demanda, com bloqueio, interrupções e troca de contexto) e usar herança ou teto de prioridade em toda trava compartilhada entre prioridades diferentes. Porque testes não provam ausência de pior caso, e sem protocolo a inversão de prioridade é ilimitada. Ver [02](02-sistemas-de-tempo-real.md).
7. DEVE definir e testar a política de sobrecarga, isolar criticidades por orçamento de execução imposto e medir latência a partir do instante programado de envio. Porque sem política a falha surge onde a carga cai, e medir a partir do envio real esconde a cauda (omissão coordenada). Ver [02](02-sistemas-de-tempo-real.md).
8. DEVE definir orçamento de memória, energia e armazenamento no início, alocar tudo na inicialização, limitar laços, evitar recursão e tratar memória não volátil como recurso com desgaste e com escrita que sobrevive a queda de energia. Porque estouro de orçamento em campo só se corrige com troca de hardware, e fragmentação é imprevisível. Ver [03](03-embarcados-e-iot.md).
9. DEVE tornar a atualização remota funcionalidade central: imagens redundantes com troca atômica, marca de validade gravada por último, confirmação pós-inicialização feita só pela aplicação saudável, assinatura verificada, número de sequência anti-retrocesso e reversão garantida. Porque um dispositivo inalcançável que falha na atualização fica inutilizável. Ver [03](03-embarcados-e-iot.md).
10. DEVE implantar em ondas por coorte com critérios de promoção e pausa automática, e conviver com versões antigas na plataforma. Porque defeito em frota inteira, de uma vez, não tem reversão fisicamente viável. Ver [03](03-embarcados-e-iot.md).
11. DEVE projetar para conectividade intermitente: fila local limitada, recuo exponencial com jitter, mensagens idempotentes, estado desejado versionado que converge na reconexão e ingestão que deduplica e aceita fora de ordem. Porque a rede falha como regra, e entrega ao menos uma vez exige idempotência. Ver [03](03-embarcados-e-iot.md).
12. DEVE dar identidade e credencial únicas, revogáveis, a cada dispositivo, com ciclo de vida até o descarte, e alimentar o cão de guarda só quando todas as tarefas essenciais progridem. Porque credencial compartilhada expõe a frota inteira, e reinício sem causa registrada esconde defeito. Ver [03](03-embarcados-e-iot.md).
13. DEVE simular em passo fixo com acumulador, limitar tempo de quadro e passos por quadro, e interpolar na apresentação; tempo é dependência injetável e a simulação nunca lê relógio de parede. Porque passo variável quebra estabilidade numérica, determinismo e rede, e sem limite a espiral da morte trava o laço. Ver [04](04-jogos-e-simulacao.md) e [01](01-fundamentos-e-criterio-de-entrada.md).
14. DEVE não alocar no caminho quente (arena por quadro, pools com política de pool cheio) e medir o pior quadro por subsistema contra orçamento explícito. Porque alocadores gerais têm custo imprevisível e a média esconde o quadro perdido. Ver [04](04-jogos-e-simulacao.md).
15. DEVE tratar determinismo como decisão de arquitetura (ordem de iteração estável, fonte única de aleatoriedade com semente, ponto flutuante fixado ou ponto fixo, somas de verificação) e escolher o modelo de rede por estado, jogadores, latência e trapaça. Porque determinismo não se acrescenta depois, e cada modelo (lockstep, instantâneos, predição, rollback) tem custo distinto. Ver [04](04-jogos-e-simulacao.md).
16. DEVE manter o servidor autoritativo e tratar o cliente como não confiável, versionando formatos de salvamento, repetição e protocolo. Porque o cliente é controlado por quem o usa, e repetição só reproduz com a versão do código que a gravou. Ver [04](04-jogos-e-simulacao.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de domínios especializados e critério de entrada](01-fundamentos-e-criterio-de-entrada.md) | Premissas gerais que deixam de valer, mapa dos três domínios, técnicas compartilhadas, isolamento do núcleo, critério de admissão e falsos positivos. | Ao receber requisito de prazo, recurso fixo, campo ou simulação; antes de escolher estilo ou técnicas. |
| 02 | [Sistemas de tempo real](02-sistemas-de-tempo-real.md) | Classes de prazo, WCET, escalonamento e provas, inversão de prioridade, jitter, criticidade mista, sobrecarga, medição sem omissão coordenada. | Ao ter requisito de prazo, escolher escalonamento ou núcleo, eliminar jitter ou provar prazos. |
| 03 | [Sistemas embarcados e IoT](03-embarcados-e-iot.md) | Firmware sob restrição, interrupções, HAL, atualização remota segura, conectividade intermitente, identidade, robustez em campo, testes em níveis. | Ao projetar firmware, atualização remota, protocolo dispositivo-nuvem, provisionamento ou ingestão de frota. |
| 04 | [Jogos e simulação](04-jogos-e-simulacao.md) | Passo fixo, ECS e dados, memória por quadro, determinismo, modelos de rede, predição, anti-trapaça, persistência, eventos discretos. | Ao projetar jogo, mundo em rede, simulador ou sistema que precise reproduzir execução ou sincronizar estado contínuo. |

## Ordem de leitura sugerida

- Requisito novo que parece de prazo ou recurso (decidir se é especializado): 01, depois o tópico do domínio escolhido.
- Sistema com prazo rígido ou firme: 01, 02, 03 (se houver firmware), 04 (se houver laço de simulação).
- Jitter, cauda de latência ou perda de prazo em produção: 02, 01, 04.
- Firmware e dispositivo em campo (sistema novo): 01, 03, 02.
- Atualização remota, frota e conectividade intermitente: 03, 01, 02.
- Jogo ou mundo compartilhado em rede: 04, 01, 02.
- Simulador determinístico, repetição ou simulação por eventos: 04, 01.
- Revisão de um caso suspeito de falso positivo: 01 (critério de admissão e falsos positivos), 02 (classificação de prazos).
- Crescimento de frota ou de jogadores simultâneos: 03 (implantação em ondas, ingestão), 04 (gestão de interesse, servidor), 01.

## Bibliografia essencial

Livros e artigos mais citados entre os tópicos. Os livros de referência (Lee e Seshia, Buttazzo, Kopetz, Liu, Burns e Wellings, White, Koopman) não tiveram o texto aberto na pesquisa e foram citados por conhecimento consolidado, com apoio em fontes abertas.

- Lee, E. A.; Seshia, S. A. Introduction to Embedded Systems: A Cyber-Physical Systems Approach. https://ptolemy.berkeley.edu/books/leeseshia/
- Buttazzo, G. Hard Real-Time Computing Systems. Springer. https://www.eyrolles.com/Loisirs/Livre/hard-real-time-computing-systems-9780387231372
- Kopetz, H. Real-Time Systems: Design Principles for Distributed Embedded Applications. Springer.
- Holzmann, G. The Power of Ten: Rules for Developing Safety-Critical Code. https://spinroot.com/gerard/pdf/P10.pdf
- Relato do caso Mars Pathfinder (inversão de prioridade e correção por herança). https://www.cs.unc.edu/~anderson/teach/comp790/papers/mars_pathfinder_long_version.html
- Dean, J.; Barroso, L. The Tail at Scale. https://research.google/pubs/the-tail-at-scale/
- Lista Mechanical Sympathy: omissão coordenada, exemplo numérico e remédio. https://groups.google.com/g/mechanical-sympathy/c/icNZJejUHfE/m/BfDekfBEs_sJ
- Documentação do núcleo Linux: teoria de tempo real. https://www.kernel.org/doc/html/latest/core-api/real-time/theory.html
- IETF. RFC 9019 (arquitetura de atualização de firmware) https://www.rfc-editor.org/rfc/rfc9019.html, RFC 7228 (dispositivos restritos) https://www.rfc-editor.org/rfc/rfc7228.html e RFC 7252 (protocolo de aplicação restrito) https://www.rfc-editor.org/rfc/rfc7252.html
- OASIS. MQTT v5.0. https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html
- Memfault Interrupt: guia de atualização de firmware https://interrupt.memfault.com/blog/device-firmware-update-cookbook e boas práticas de cão de guarda https://interrupt.memfault.com/blog/firmware-watchdog-best-practices
- Uptane. Modelo de ameaças para atualização segura. https://uptane.org/learn-more/threat
- Grenning, J. Test Driven Development for Embedded C. Pragmatic Bookshelf. https://pragprog.com/titles/jgade/test-driven-development-for-embedded-c/
- Koopman, P. Better Embedded System Software (livro e blog). https://betterembsw.blogspot.com/
- Nystrom, R. Game Programming Patterns (laço de jogo, pool de objetos, localidade de dados). https://gameprogrammingpatterns.com/game-loop.html
- Fiedler, G. Gaffer On Games: Fix Your Timestep, lockstep determinístico, instantâneos e sincronização de estado. https://gafferongames.com/post/fix_your_timestep/ e https://gafferongames.com/post/deterministic_lockstep/
- Gambetta, G. Fast-Paced Multiplayer (servidor autoritativo, predição, reconciliação, interpolação, compensação de latência). https://www.gabrielgambetta.com/client-server-game-architecture.html
- Fabian, R. Data-Oriented Design. https://www.dataorienteddesign.com/dodbook/
- Dresden, TU. Material do curso de sistemas de tempo real (classes de prazo, pior caso). https://os.inf.tu-dresden.de/Studium/RTS/SS2026/01-Introduction.pdf
- Fontes brutas completas: [_pesquisa/fontes/dominios-especializados.md](../../_pesquisa/fontes/dominios-especializados.md)
