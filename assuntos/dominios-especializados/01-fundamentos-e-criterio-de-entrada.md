---
assunto: dominios-especializados
topico: fundamentos-e-criterio-de-entrada
resumo: "O que torna um domínio especializado (tempo real, embarcados e IoT, jogos e simulação, mídia, colaboração em tempo real), quais regras gerais deixam de valer, como reconhecer, isolar o núcleo e decidir se um caso é falso positivo."
quando_ler: "ao receber um requisito de prazo rígido, de recurso fixo, de dispositivo em campo, de simulação interativa, de áudio e vídeo em escala ou de edição simultânea, e antes de escolher estilo arquitetural ou técnicas de um desses domínios"
relacionados: [dominios-especializados/02-sistemas-de-tempo-real, dominios-especializados/03-embarcados-e-iot, dominios-especializados/04-jogos-e-simulacao, dominios-especializados/05-midia-e-streaming-de-audio-e-video, dominios-especializados/06-colaboracao-em-tempo-real, planejamento-e-requisitos, arquitetura-e-estilos, escalabilidade-e-performance, resiliencia-e-tolerancia-a-falhas, concorrencia-e-estado, infraestrutura-e-runtime]
---
# Fundamentos de domínios especializados e critério de entrada

## Conceitos

**Domínio especializado** é uma classe de problema em que uma restrição física, temporal ou de recurso é tão dominante que invalida premissas embutidas nas regras gerais de projeto de sistemas de informação. Não é "sistema difícil" nem "sistema rápido": é sistema em que a correção, a segurança ou a viabilidade dependem de uma propriedade que as regras gerais tratam como detalhe de operação.

As regras gerais (escalar horizontalmente, tentar de novo, reverter versão, tolerar pausas, confiar no servidor) assumem um mundo em que:

| Premissa geral | Onde deixa de valer |
|---|---|
| O que importa é a vazão média e a latência em percentis | Tempo real: importa o **pior caso** e o prazo garantido. Média boa com um estouro raro ainda é falha. |
| Recurso é elástico: falta capacidade, adiciona-se capacidade | Embarcados: memória, energia, ciclos e custo unitário são **fixos e pequenos**, definidos no projeto do hardware. |
| Falha é reversível: tentar de novo, reverter a versão, reiniciar o processo | Dispositivo em campo, físico, sem acesso ou com atuador: a falha pode ser **irreversível** ou o reparo exige visita. |
| Pausas são aceitáveis (coleta de lixo, bloqueio, espera de rede) | Tempo real e jogos: uma pausa **é** a falha (prazo perdido, quadro perdido). |
| O servidor é confiável e o cliente é uma tela | Jogos: o cliente é **hostil** (trapaça), tem relógio próprio e sofre latência perceptível. |
| O tempo é um dado como outro, registrado e consultado | Ciberfísico e simulação: o **tempo é parte do modelo** (relógio, passo, amostragem). |
| A conectividade existe | IoT: conectividade intermitente ou ausente é o caso normal. |

**Sistema ciberfísico** é a integração de computação com processos físicos; seus principais desafios de projeto decorrem dessa interação. O núcleo da dificuldade é gerenciar **tempo e concorrência** em sistemas computacionais em rede ligados ao mundo físico (Lee e Seshia).

**Tempo real** significa que a correção depende do resultado lógico **e** do instante em que ele é produzido; os prazos são ditados pelo ambiente, não pelo software. Classificação usual do prazo:

- **Rígido (hard)**: perder o prazo pode causar consequência catastrófica no ambiente controlado.
- **Firme (firm)**: resultado tardio não tem valor, mas uma perda ocasional e limitada não causa dano grave.
- **Brando (soft)**: resultado tardio ainda tem valor, que decai com o atraso; cumprir o prazo é desejável.

Um sistema com vários prazos é classificado como rígido se ao menos um prazo for rígido. Tempo real **não** é sinônimo de rápido: é previsibilidade comprovável do pior caso.

**Os cinco domínios cobertos nesta base.** Três são dominados por prazo, recurso ou laço de simulação:

| Aspecto | Tempo real | Embarcados e IoT | Jogos e simulação |
|---|---|---|---|
| Restrição dominante | Prazo garantido | Recurso fixo e dispositivo fora de alcance | Orçamento por quadro e cliente interativo |
| Atributo de qualidade prioritário | Previsibilidade temporal (pontualidade) | Eficiência de recurso, confiabilidade em campo, atualizabilidade segura | Responsividade percebida, fluidez, consistência da simulação |
| Custo do erro | De desconforto (brando) a dano físico ou perda de vida (rígido) | Recolha em massa, visita técnica, dano físico, brecha de segurança replicada em milhares de unidades | Experiência ruim, desequilíbrio da partida, trapaça; raramente dano físico |
| Fonte do tempo | Relógio do ambiente físico | Relógio local, deriva, amostragem de sensores | Relógio da simulação desacoplado do relógio real |
| Tolerância a pausa | Nenhuma além do prazo | Limitada pela energia e pelo prazo dos laços de controle | Menor que um quadro |

Os outros dois não têm prazo físico; o que os torna especializados é outra restrição:

| Aspecto | Mídia e streaming | Colaboração em tempo real |
|---|---|---|
| Restrição dominante | Volume de bytes e custo de saída de rede por minuto assistido | Edição local visível sem esperar a rede, com convergência entre réplicas |
| Atributo de qualidade prioritário | Reprodução contínua, medida no cliente | Convergência com a intenção de cada autor preservada |
| Custo do erro | Travamento, abandono e conta de rede que cresce com a audiência | Edição perdida ou documento divergente entre participantes |
| Premissa geral que cai | A latência de requisição medida no servidor resume a experiência | O servidor confirma antes de o usuário ver o efeito |

**Técnicas compartilhadas** (cada uma é detalhada nos tópicos irmãos):

1. **Orçamento por ciclo**: o trabalho é dimensionado para caber num período fixo (período de controle, ciclo de amostragem, quadro de 1/60 s). Estourar o orçamento é o defeito.
2. **Determinismo**: mesma entrada e mesmo estado produzem mesma saída no mesmo tempo. Habilita teste, repetição, depuração e verificação formal.
3. **Alocação controlada**: memória reservada na inicialização, tamanhos limitados, laços com limite superior provável; evitar alocador de comportamento imprevisível no caminho crítico.
4. **Estado amostrado no tempo**: o mundo é lido em instantes discretos e a lógica avança em passos; o sistema raciocina sobre "o estado no passo N", não sobre eventos contínuos.
5. **Laço de controle explícito**: ler entradas, atualizar estado, escrever saídas, repetir (laço de controle, ciclo de varredura, laço de jogo).
6. **Degradação planejada**: o que se corta quando o orçamento estoura (pular quadro, descartar amostra, reduzir qualidade) é decidido no projeto.

**Onde divergem** os três primeiros: o tempo real rígido exige garantia demonstrável e aceita sacrificar média por pior caso; o embarcado prioriza recurso e vida longa em campo; o jogo prioriza percepção e aceita perder fidelidade para manter fluidez, e tem o adversário (cliente hostil) que os outros dois normalmente não têm.

**Núcleo especializado** é a parte do sistema que sofre a restrição dominante. O restante (cadastro, relatório, painel, integração, armazenamento histórico) segue as regras gerais. O projeto decide **onde fica a fronteira** e o que a atravessa.

## Regras

1. **DEVE** identificar a restrição dominante por escrito (prazo, recurso, conectividade, orçamento por quadro) com valor numérico e consequência da violação, antes de escolher estilo arquitetural. Porque: sem número e sem consequência não se distingue restrição real de desejo.
2. **DEVE** distinguir restrição real de requisito mal formulado perguntando "o que acontece, concretamente e com quem, se isso for violado uma vez?". Porque: "tem que ser instantâneo" costuma significar "o usuário percebe lentidão", que é meta de desempenho, não prazo.
3. **DEVE** tratar como domínio especializado apenas a parte do sistema afetada pela restrição, e delimitar essa parte explicitamente. Porque: aplicar as regras restritivas ao sistema inteiro encarece tudo sem benefício.
4. **DEVE** isolar o núcleo especializado atrás de uma fronteira estreita e assíncrona em relação ao resto: o núcleo publica estado ou eventos amostrados; o resto os consome sem poder atrasar o núcleo. Porque: uma dependência síncrona de uma parte elástica torna o prazo do núcleo refém da parte mais lenta.
5. **DEVE** definir, para cada prazo do núcleo, a classe (rígido, firme, brando) e a ação em caso de perda. Porque: a arquitetura de contenção depende da classe e a ação não pode ser improvisada em operação.
6. **DEVE** basear o dimensionamento no pior caso medido e analisado, mais folga declarada, e não na média. Porque: a falha acontece no pior caso, não na média.
7. **DEVE** fixar, no início, o orçamento (tempo por ciclo, memória, energia, banda) e medir o consumo contra ele em toda mudança. Porque: orçamento sem medição contínua é ignorado e a violação só aparece em campo.
8. **DEVE** usar tempo e relógio como entradas explícitas do núcleo (injetáveis), nunca como leitura global escondida. Porque: sem isso não há determinismo, teste repetível nem simulação acelerada.
9. **DEVE** prever o que o núcleo faz sem conectividade, sem o servidor e sem o operador. Porque: em dispositivo em campo e em tempo real, "esperar a rede" é indisponibilidade ou prazo perdido.
10. **DEVE** tratar a atualização remota, a reversão e a recuperação de dispositivo em campo como funcionalidade do projeto, com o caminho de volta garantido, quando o dispositivo for alcançável apenas pela rede. Porque: reversão trivial no servidor não existe no dispositivo; atualização falha sem retorno vira dispositivo inutilizado.
11. **DEVE** assumir cliente hostil e latência perceptível quando o estado do jogo ou da simulação for compartilhado, mantendo a autoridade sobre regras no lado confiável. Porque: o cliente é controlado por quem tem interesse em burlá-lo.
12. **DEVERIA** limitar os recursos do núcleo no projeto (laços com limite, filas limitadas, tamanhos máximos, sem alocação dinâmica depois da inicialização) quando o prazo ou a segurança dependerem de previsibilidade. Porque: sem limite superior, não há como demonstrar o pior caso.
13. **DEVERIA** manter o núcleo pequeno e com fluxo de controle simples (sem recursão, sem ciclos de chamada não analisáveis). Porque: simplicidade permite análise estática e prova de que tudo que deveria ser limitado é limitado.
14. **DEVERIA** escolher o menor conjunto de regras restritivas que a classe de risco justifica e verificá-las por ferramenta. Porque: poucas regras verificáveis mecanicamente são seguidas; centenas de regras de preferência são ignoradas.
15. **EVITAR** reaproveitar sem revisão as regras gerais dentro do núcleo (repetir tentativa, bloquear esperando recurso, escalar por réplica, reiniciar para curar). Porque: cada uma delas pode violar o prazo, o orçamento ou a segurança física.
16. **EVITAR** classificar como tempo real um sistema que só tem meta de latência de percentil sob carga variável. Porque: é problema de desempenho e capacidade, resolvido com as técnicas gerais (ver [escalabilidade e performance](../escalabilidade-e-performance/)).
17. **EVITAR** criar um domínio especializado "por precaução". Porque: o custo de rigor, ferramental e restrição só se paga com consequência real do erro.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Perder um prazo causa dano físico, perda de vida ou perda financeira grave e imediata | Tratar como tempo real rígido; garantir pior caso por análise; ver [sistemas de tempo real](./02-sistemas-de-tempo-real.md) | Seguir a regra seguinte |
| Resultado tardio perde valor, mas perda ocasional é tolerável (leitura de sensor, quadro descartado) | Tempo real firme ou brando: orçamento por ciclo e política de descarte explícita | Seguir a regra seguinte |
| A meta é "p99 abaixo de X ms" numa requisição e resposta, sem consequência física e com capacidade elástica | Não é tempo real. Tratar com orçamento de latência, filas e capacidade ([escalabilidade e performance](../escalabilidade-e-performance/)) | Seguir a regra seguinte |
| Memória, energia ou custo unitário são fixos pelo hardware e o dispositivo roda em campo sem operador | Tratar como embarcado/IoT; ver [embarcados e IoT](./03-embarcados-e-iot.md) | Seguir a regra seguinte |
| O sistema é interativo, avança em quadros, tem simulação com estado e jogadores adversários ou latência perceptível | Tratar como jogo e simulação; ver [jogos e simulação](./04-jogos-e-simulacao.md) | Seguir a regra seguinte |
| Áudio ou vídeo é o produto ou o maior item de custo | Ver [mídia e streaming](./05-midia-e-streaming-de-audio-e-video.md) | Seguir a regra seguinte |
| Duas ou mais pessoas editam o mesmo artefato ao mesmo tempo e veem a edição alheia em segundos | Ver [colaboração em tempo real](./06-colaboracao-em-tempo-real.md) | Sistema comum: arquitetura geral ([arquitetura e estilos](../arquitetura-e-estilos/)) |
| Parte do sistema sofre a restrição e o resto não | Isolar o núcleo; aplicar o domínio só nele; fronteira assíncrona com amostragem | Domínio inteiro: raro, justificar por escrito |
| O requisito diz "tempo real", "instantâneo" ou "sem atraso" | Levantar prazo numérico, consequência e frequência (checklist abaixo) | Registrar como meta de desempenho |
| O núcleo precisa enviar dados a um serviço comum | Publicar estado amostrado por fila limitada ou buffer; o serviço lê no seu ritmo | Nunca chamar o serviço de forma síncrona dentro do ciclo |
| O domínio candidato não está entre os cinco cobertos | Aplicar o critério de admissão (abaixo) | Usar os tópicos existentes |

**Critério para admitir um novo domínio na base** (todos devem valer):

1. Há restrição física, temporal ou de recurso **dominante** e mensurável.
2. Pelo menos duas premissas gerais deixam de valer **por causa dela**, e não por falta de rigor.
3. As técnicas necessárias **não** se reduzem a combinar tópicos gerais já existentes com mais cuidado.
4. O custo do erro difere em ordem de grandeza do de um sistema de informação comum (dano físico, irreversibilidade, impossibilidade de reparo remoto, perda de fidelidade ou de trabalho do usuário que invalida o produto, custo unitário que inviabiliza a operação).
5. Existe corpo de conhecimento consolidado e independente (normas, livros, literatura revisada) com técnicas próprias.
6. Um agente que ignorar o domínio produz projeto **errado**, não apenas subótimo.

**Sinais de falso positivo** para tempo real, embarcados e jogos (o sistema só precisa das técnicas gerais com mais rigor). Não use esta lista para descartar mídia ou colaboração: nesses dois, vale o critério de entrada do próprio tópico.

- A meta é expressa em percentil de latência com consequência apenas de experiência de uso.
- O recurso "limitado" pode ser aumentado trocando a configuração, sem custo físico ou de recolha.
- Reiniciar, tentar de novo ou reverter versão resolve a falha sem consequência externa.
- O "prazo" vem de preferência de produto, não de processo físico ou de contrato verificável.
- Não há atuador, sensor, dispositivo em campo nem estado de simulação com relógio próprio.
- A atualização é uma implantação normal, sem dispositivo isolado.

> Nota (posição minoritária): parte da literatura de sistemas distribuídos trata latência de cauda como um problema de "tempo real brando" e propõe técnicas de tolerância a latência de cauda (redundância de requisição, limites de enfileiramento) como forma de obter um todo previsível a partir de partes imprevisíveis. A posição dominante adotada aqui é separá-los: essas técnicas pertencem a sistemas de requisição e resposta e **não** dão garantia de prazo; garantia exige análise de pior caso.

> Nota (posição minoritária): parte dos praticantes de jogos aceita passo de simulação variável por simplicidade. A posição dominante, adotada aqui, é preferir passo fixo na simulação quando houver física, rede ou repetição determinística, pois passo variável torna o comportamento dependente do tempo de quadro.

## Checklist

**Ao planejar**

- [ ] Prazo: qual evento físico ou contratual impõe cada prazo? Valor numérico? É por evento, periódico ou ambos?
- [ ] O que ocorre se o prazo for perdido uma vez? Dez vezes seguidas? Quem é afetado (pessoa, equipamento, receita)?
- [ ] O prazo é rígido, firme ou brando? Qual é a ação em caso de perda?
- [ ] Qual o pior caso do trabalho por ciclo e como foi medido ou analisado? Qual a folga?
- [ ] Quais recursos são fixos (memória, armazenamento, energia, banda, ciclos, custo unitário)? O hardware é escolhido pelo projeto ou herdado?
- [ ] O dispositivo ou núcleo continua operando sem rede, sem servidor, sem operador? Por quanto tempo? Com que comportamento seguro?
- [ ] Como se atualiza, reverte e recupera um dispositivo em campo? E se a atualização falhar no meio?
- [ ] Quem está do outro lado: ambiente físico, usuário humano, adversário? Quem tem a autoridade sobre o estado?
- [ ] Qual a fonte do tempo (relógio local, relógio sincronizado, relógio da simulação) e quanto ele deriva?
- [ ] Qual é a fronteira do núcleo? O que entra e sai, em que formato, a que taxa, com que política de descarte?
- [ ] O caso passa no critério de admissão? Foi checada a lista de falsos positivos?
- [ ] Que partes do sistema seguem as regras gerais e como o núcleo é protegido delas?

**Ao revisar**

- [ ] Todo prazo do núcleo tem classe, valor, consequência e ação de perda documentados.
- [ ] Nenhuma chamada síncrona do núcleo depende de componente elástico, rede ou armazenamento sem prazo.
- [ ] O caminho crítico não aloca memória nem usa laço sem limite provável.
- [ ] O tempo é injetável e o núcleo roda sob relógio simulado nos testes.
- [ ] O orçamento por ciclo é medido em teste automatizado e em operação.
- [ ] Retentativa, reinício e reversão foram reavaliados para o núcleo (não herdados do padrão geral).
- [ ] Atualização e recuperação em campo têm caminho de retorno testado.
- [ ] Autoridade sobre regras fica no lado confiável quando há cliente hostil.
- [ ] O núcleo é pequeno; o que não precisa do domínio está fora dele.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Requisito "tempo real" sem número de prazo nem consequência | Levantar prazo, classe e consequência; se não houver, reclassificar como meta de desempenho |
| Sistema inteiro, incluindo cadastro e relatórios, sob regras de núcleo crítico | Isolar o núcleo e devolver o resto às regras gerais |
| Núcleo chama serviço remoto, banco ou rede de forma síncrona dentro do ciclo | Trocar por buffer limitado ou estado amostrado lido no ritmo do consumidor |
| Dimensionamento pela média ("em média leva 2 ms") | Medir e analisar o pior caso; dimensionar pelo pior caso mais folga |
| "Tempo real" tratado como "o mais rápido possível" | Substituir por prazo explícito e previsibilidade; rápido na média não prova prazo |
| Tentar de novo indefinidamente dentro do ciclo de controle | Limitar tentativas ao orçamento do ciclo e definir estado seguro |
| Lançar atualização para toda a frota de uma vez, sem retorno | Implantação em ondas, imagem anterior preservada, confirmação após a atualização, retorno automático |
| Pausas imprevisíveis (alocação, coleta de memória, bloqueio) no caminho do prazo | Pré-alocar, limitar tamanhos, usar estruturas de tempo constante ou limitado |
| Passo de simulação igual ao tempo do último quadro, com resultados que mudam de máquina para máquina | Passo fixo com acumulador; relógio da simulação separado do relógio real |
| Servidor confia nos dados e nas decisões enviadas pelo cliente | Autoridade de regras no lado confiável; validar toda entrada |
| Leitura de relógio global espalhada pelo código | Tempo como dependência injetada; relógio simulado nos testes |
| Domínio especializado declarado "por segurança" sem consequência real do erro | Aplicar o critério de admissão e os sinais de falso positivo; usar técnicas gerais com mais rigor |
| Requisito de latência de percentil tratado como tempo real rígido | Usar orçamento de latência e capacidade; reservar tempo real para consequência física ou contratual |
| Sem plano de operação offline do dispositivo | Definir modo autônomo, fila local limitada e política de ressincronização |

## Exemplo agnóstico

Pseudocódigo do isolamento de um núcleo especializado e da fronteira com a parte geral. O núcleo roda em ciclo fixo, com orçamento, e só se comunica por um buffer limitado; a parte geral lê no seu ritmo.

```
// ----- Núcleo especializado -----
const PERIODO      = 10 ms          // vem do processo físico ou do quadro
const ORCAMENTO    = 6 ms           // 60% do período; o pior caso medido mais a margem cabe aqui
const MAX_AMOSTRAS = 256            // fila limitada, alocada na inicialização

// Fila sem espera, de um produtor (núcleo) e um consumidor (sincronizador).
// Só o núcleo move a ponta de escrita; só o sincronizador move a de leitura.
estado_publicado = fila_limitada(MAX_AMOSTRAS)   // pré-alocada
relogio          = entrada_injetada()            // real em produção, simulado em teste

procedimento ciclo_do_nucleo():
    proximo = relogio.agora(); seq = 0
    repita para sempre:
        entradas = ler_sensores_ou_entrada()          // amostragem
        estado   = atualizar(estado, entradas, PERIODO)  // passo fixo, determinístico
        saidas   = decidir(estado)                    // laços com limite fixo
        escrever_atuadores(saidas)

        // fronteira: nunca bloqueia, nunca espera a parte geral
        seq += 1
        se !estado_publicado.tentar_inserir({seq, resumo(estado)}):
            contador_descartes += 1                   // cheia: perde a amostra nova; política explícita

        gasto = relogio.agora() - proximo
        se gasto > ORCAMENTO:
            registrar_estouro(gasto)                  // métrica, não decisão ad hoc
            aplicar_degradacao()                      // ação planejada: pular, reduzir
        proximo += PERIODO
        se relogio.agora() > proximo:                 // passou do período: pula as ativações vencidas
            perdidos = teto((relogio.agora() - proximo) / PERIODO)
            registrar_perda(perdidos)                 // política de tarefa firme, sem rajada de atrasados
            proximo += perdidos * PERIODO
        esperar_ate(proximo)

// ----- Parte geral (regras comuns de sistemas de informação) -----
procedimento sincronizador():
    repita a cada intervalo qualquer:
        lote = estado_publicado.ler_sem_remover(ate = 100)
        tente:
            enviar_para_servico(lote)                  // pode repetir: o serviço deduplica por seq
            estado_publicado.liberar_ate(lote.ultima_seq)
            // salto em seq é amostra descartada: o serviço registra a lacuna, não inventa valor
        exceto indisponivel:
            esperar_com_recuo()                        // o núcleo nem percebe
```

O que o exemplo demonstra: o núcleo tem período, orçamento e política de perda definidos; não aloca nem espera nada elástico (inserir na fila cheia falha na hora, sem trava); o tempo é injetável; a parte geral mantém retentativa, recuo e escala sem poder atrasar o núcleo.

## Referências

**Livros**

- Edward A. Lee e Sanjit A. Seshia, *Introduction to Embedded Systems: A Cyber-Physical Systems Approach*, 2ª ed., MIT Press, 2017, página oficial do livro (visão geral, estrutura em três partes) — https://ptolemy.berkeley.edu/books/leeseshia/ e https://ptolemy.berkeley.edu/books/leeseshia/structure.html — embasa: definição de sistema ciberfísico (computação, redes e processos físicos) e a origem dos desafios de projeto na interação com o mundo físico. Complementar: slides do curso dos autores (Seshia, "Lecture 1: Motivation: Cyber Physical Systems") — https://ptolemy.berkeley.edu/projects/chess/eecs149/lectures/CyberPhysicalSystems.pdf — embasa: custo das falhas em sistemas críticos (recolhas, indenizações) e escala de software embarcado em veículos.
- Hermann Kopetz, *Real-Time Systems: Design Principles for Distributed Embedded Applications*, cap. 1 (classificação de sistemas de tempo real) — (não aberto: citado por conhecimento consolidado) — embasa: definição de sistema de tempo real e classes hard, firm e soft; a regra vem confirmada pela fonte aberta de material de curso listada em Sites/guias.

**Artigos/papers**

- Gerard J. Holzmann, "The Power of Ten: Rules for Developing Safety-Critical Code", IEEE Computer, 2006 — https://spinroot.com/gerard/pdf/P10.pdf — embasa: regras de poucas restrições verificáveis por ferramenta; fluxo de controle simples sem recursão; laços com limite superior; sem alocação dinâmica após inicialização.
- Jeffrey Dean e Luiz André Barroso, "The Tail at Scale", Communications of the ACM, 2013 (resumo oficial) — https://research.google/pubs/the-tail-at-scale/ — embasa: latência de cauda como problema de sistemas de requisição e resposta resolvido com técnicas de tolerância, distinto de garantia de prazo em tempo real; nota minoritária.

**Blogs**

- Glenn Fiedler, "Fix Your Timestep!", Gaffer On Games — https://gafferongames.com/post/fix_your_timestep/ — embasa: passo fixo com acumulador, espiral da morte, determinismo e interpolação.
- Philip Koopman, Better Embedded System Software (blog) — https://betterembsw.blogspot.com/ — embasa: avisos de compilador, análise estática e revisão por pares em software embarcado; dívida técnica de longa vida útil (ex.: estouro de contador de tempo).

**Sites/guias de referência**

- Robert Nystrom, "Game Loop", Game Programming Patterns — https://gameprogrammingpatterns.com/game-loop.html — embasa: orçamento por quadro, tempo de simulação versus tempo real, passo fixo e variável, acumulador.
- TU Dresden, curso de sistemas de tempo real, aula 01 "Introduction" — https://os.inf.tu-dresden.de/Studium/RTS/SS2026/01-Introduction.pdf — embasa: prazos ditados pelo ambiente, variantes hard, firm e soft de prazo, uso do pior caso na construção do escalonamento.
