---
assunto: dominios-especializados
topico: midia-e-streaming-de-audio-e-video
resumo: "Como projetar sistemas que ingerem, transcodificam, empacotam, protegem e entregam áudio e vídeo (sob demanda, ao vivo e de baixa latência) com streaming adaptativo, custo controlado e qualidade de experiência medida."
quando_ler: "ao projetar um produto cujo núcleo é reproduzir, transmitir ou processar vídeo e áudio, ou ao decidir escada de qualidades, tamanho de segmento, modo de latência, proteção de conteúdo e métricas de experiência"
relacionados: [dominios-especializados/01-fundamentos-e-criterio-de-entrada, dominios-especializados/02-sistemas-de-tempo-real, dominios-especializados/06-colaboracao-em-tempo-real, escalabilidade-e-performance, componentes-comuns-de-produto, apis-e-contratos, mensageria-e-processamento-assincrono, custo-e-eficiencia, seguranca-por-design, observabilidade-e-operacao, arquitetura-de-clientes]
---
# Mídia e streaming de áudio e vídeo

## Conceitos

**Critério de entrada.** Trate o sistema como "de mídia" quando vídeo ou áudio é o produto ou o maior item de custo, não um anexo (um avatar em vídeo de 10 s em uma rede social de texto não qualifica; uma plataforma de cursos, de transmissões ou de reuniões gravadas qualifica; a chamada ao vivo em si, não, ver modos de entrega). Nesse caso, mudam estas regras gerais:

- **Tamanho e custo.** O volume de bytes domina tudo: armazenamento de várias variantes de cada arquivo e, principalmente, saída de rede por minuto assistido. O custo cresce com horas assistidas, não com número de registros.
- **Trabalho assíncrono pesado e imprevisível.** Cada upload gera horas de CPU. A fila de transcodificação é parte do caminho crítico do produto, não um detalhe interno.
- **A experiência é contínua e medida no cliente.** O usuário percebe travamentos e demora de início, não latência de requisição. Observabilidade do servidor não basta: é preciso telemetria do player.
- **O cache é a arquitetura de entrega.** Mídia só escala porque é dividida em arquivos pequenos, imutáveis e cacheáveis. Qualquer coisa que torne a URL única por espectador (autorização, personalização) ameaça o cache.
- **O cliente toma decisões de rede.** Quem escolhe a qualidade a cada instante é o player, não o servidor.
- **Latência é um eixo de projeto com preço.** Reduzir o atraso do ao vivo reduz a margem de buffer e eleva custo e risco de travamento.

**Cadeia de valor.** Captura/upload → ingestão → validação e análise do arquivo → transcodificação em várias qualidades → empacotamento em segmentos + manifestos → armazenamento de origem → entrega via rede de distribuição de conteúdo (CDN) → player (decodificação, buffer, adaptação) → telemetria de volta.

**Vocabulário mínimo.**

- **Codec**: algoritmo de compressão (vídeo e áudio). **Contêiner**: formato do arquivo que empacota as faixas.
- **Transcodificar**: decodificar e recodificar (muda codec, resolução, taxa de bits). **Retaxar** (transrate): muda só a taxa de bits. **Redimensionar** (transsize): muda só a resolução. **Remultiplexar** (transmux): muda o contêiner sem recodificar (barato, sem perda).
- **Rendição / variante**: uma versão do conteúdo em uma qualidade (par resolução + taxa de bits + codec).
- **Escada de qualidades** (ladder): o conjunto de variantes oferecido.
- **Segmento**: pedaço do conteúdo (tipicamente de 2 a 10 s) servido como arquivo independente. **Manifesto/playlist**: arquivo de texto que lista variantes e segmentos. Os dois formatos dominantes são o de playlist em texto (família HLS, descrita na RFC 8216, informativa e não endossada pela IETF; a baixa latência está no guia de autoria do fabricante) e o de manifesto XML (família DASH, norma ISO/IEC 23009-1); ambos aceitam segmentos no formato de fragmentos comum (fMP4/CMAF), o que permite gerar os segmentos uma vez e publicar dois manifestos.
- **Quadro-chave (IDR)**: quadro decodificável sem depender de anteriores. **GOP**: grupo de quadros entre dois quadros-chave. Um segmento deve começar em quadro-chave para que o player possa trocar de variante sem decodificar o anterior.
- **Taxa de bits constante (CBR)**, **variável (VBR)** e **qualidade constante (CRF)**: modos de controle de taxa. VBR com teto (taxa de pico limitada) é o padrão para streaming.
- **Latência ponta a ponta** (glass-to-glass): do pixel captado ao pixel exibido.
- **Qualidade de experiência (QoE)**: o que o espectador sente (início, travamentos, qualidade, falhas). **Qualidade de serviço (QoS)**: métricas de rede/servidor.

**Streaming adaptativo por taxa de bits (ABR).** O servidor publica N variantes em segmentos alinhados (mesmos limites de tempo). O player baixa o manifesto, escolhe uma variante, baixa segmentos por HTTP comum, mede o que está acontecendo (vazão e ocupação do buffer) e, a cada segmento, decide se sobe, mantém ou desce de variante. Vantagens: usa infraestrutura HTTP e cache de CDN, tolera redes variáveis, não exige servidor com estado por espectador. O custo é latência: o player precisa acumular segmentos antes de tocar.

**Quem decide a troca.** O algoritmo de adaptação **no player**. Há duas famílias: (a) baseada em **estimativa de vazão** (mede quão rápido o último segmento chegou e escolhe a maior variante abaixo disso); (b) baseada em **ocupação do buffer** (usa a quantidade de vídeo já baixado como variável de controle: buffer baixo, pede a menor variante; buffer alto, pede variantes maiores). A estimativa de vazão é ruidosa (a interação entre o controle do player, o servidor e o protocolo de transporte distorce a medida) e causa travamentos desnecessários; o controle por buffer evita-os usando uma reserva em que sempre se pede a variante mínima e uma faixa de transição em que a variante sobe linearmente com o buffer. Na fase de partida, com buffer vazio, a estimativa de vazão ainda é útil para subir rápido, de modo análogo à partida lenta de protocolos de transporte. Implementações modernas combinam as duas. O servidor influencia a decisão apenas por meio do que publica (escada, tamanhos, anotações de taxa de bits no manifesto).

**Quatro modos de entrega.**

| Modo | Atraso típico | Escala | Mecanismo |
|---|---|---|---|
| Sob demanda (VOD) | não se aplica (o conteúdo existe inteiro) | excelente (cache) | manifesto fixo e imutável; segmentos pré-gerados |
| Ao vivo padrão | cerca de 20 a 45 s com segmentos de 6 a 10 s | excelente (cache) | manifesto que cresce (janela deslizante); o player mantém cerca de três segmentos de buffer |
| Ao vivo de baixa latência | cerca de 2 a 6 s | excelente com CDN compatível | segmentos divididos em partes menores (centenas de ms) publicadas antes de o segmento fechar; requisições de manifesto que bloqueiam até haver novidade; encadeamento por transferência em pedaços (chunked) |
| Tempo real (sub-segundo) | cerca de 0,1 a 0,5 s | limitada (servidores de encaminhamento com custo por espectador) | transporte sem retransmissão ordenada, feedback de perdas e jitter, taxa adaptada pelo emissor. Este tópico só ajuda a escolher o modo: topologia da chamada, travessia de rede e buffer de jitter não são cobertos no Atlas |

O piso de latência é decidido pela escolha do modo, antes de qualquer ajuste fino. Cada redução de atraso troca margem de buffer por risco de travamento.

**Por que o transporte de tempo real não usa o mesmo caminho.** Protocolos de transporte confiável e ordenado, ao perder um pacote, retêm os seguintes até a retransmissão (bloqueio de cabeça de fila), o que aumenta o atraso. Para conversa interativa, chegar a tempo importa mais que chegar completo, porque codecs mascaram pequenas perdas. Para espectadores passivos o jogo inverte: atraso de alguns segundos é aceito e a entrega confiável via CDN é o que dá escala e custo baixo.

**Modelo de custo.** Três parcelas:

1. **Computação de transcodificação:** proporcional a (minutos de entrada × número de variantes × complexidade do codec). Codecs mais eficientes (menos bits para a mesma qualidade) custam várias vezes mais CPU por minuto.
2. **Armazenamento:** soma de todas as variantes e de todas as versões de codec, mantida enquanto o conteúdo existir.
3. **Saída de rede:** minutos assistidos × taxa de bits média entregue. Em serviços com audiência real, **domina** as outras duas, porque o armazenamento e a transcodificação são pagos uma vez por título, enquanto a saída é paga a cada visualização.

Consequência: economizar bits por visualização (escada ajustada ao conteúdo, codec mais eficiente nos títulos populares) rende mais que economizar CPU de transcodificação, desde que o título seja assistido muitas vezes. Para conteúdo de cauda longa (pouco assistido), o oposto vale: transcodifique o mínimo e adie o resto.

## Regras

**Ingestão e transcodificação**

1. **DEVE** tratar o upload como evento que dispara trabalho assíncrono, nunca transcodificar dentro da requisição. Porque: um arquivo de mídia leva de segundos a horas de CPU e a requisição expira. Veja [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/) e, para upload retomável e pós-processamento genéricos, [componentes comuns de produto](../componentes-comuns-de-produto/).
2. **DEVE** validar e analisar a entrada antes de gastar CPU (contêiner legível, codecs aceitos, duração e resolução dentro dos limites, faixas de áudio presentes), em uma etapa barata de sondagem. Porque: arquivos corrompidos ou hostis são comuns, e decodificadores são superfície de ataque histórica.
3. **DEVE** executar o trabalho de mídia, inclusive a sondagem da regra 2, em processos isolados com limite de CPU, memória, tempo e sem acesso à rede interna. Porque: um arquivo malformado pode explorar o decodificador. Veja [segurança por design](../seguranca-por-design/).
4. **DEVE** dividir a transcodificação em jobs idempotentes com chave determinística (identificador do ativo + variante + versão da receita + intervalo de segmento) e gravar a saída em caminho derivado dessa chave, publicando atomicamente (grava em área temporária, depois move/registra). Porque: jobs são reexecutados após falha ou despejo de instância, e a reexecução não pode duplicar nem corromper saídas. Saída já existente dispensa só a codificação: a reexecução ainda precisa disparar a etapa seguinte, porque a queda pode ter ocorrido entre publicar e avançar.
5. **DEVERIA** paralelizar por segmento (dividir a entrada em trechos alinhados a quadro-chave, codificar em paralelo, concatenar) para títulos longos, e por variante para títulos curtos. Porque: reduz o tempo até a publicação de horas para minutos. Atenção: a divisão fora de limites de cena e o controle de taxa por trecho podem deixar emendas visíveis; mantenha trechos de poucos segundos a minutos e controle de taxa com buffer de verificação consistente.
6. **DEVERIA** publicar em estágios: primeiro uma ou duas variantes baratas (para o conteúdo ficar disponível), depois as demais. Porque: o tempo até o primeiro play é métrica de produto para o criador. O manifesto é atualizado de forma que o player nunca veja variante parcial.
7. **DEVE** versionar a receita de transcodificação e gravar com cada ativo qual receita o gerou. Porque: permite recodificar o catálogo seletivamente quando a receita muda e comprovar o que foi entregue.
8. **DEVE** separar o ativo original (mestre) das derivadas e mantê-lo imutável e com retenção definida. Porque: toda recodificação futura (novo codec, nova escada) parte do mestre; recodificar a partir de derivada perde qualidade.
9. **DEVERIA** usar fila com prioridades e cotas por tenant (ao vivo e conteúdo recente na frente; recodificações em lote atrás). Porque: uma importação em massa não pode atrasar a publicação de um conteúdo ao vivo.
10. **EVITAR** transcodificar tudo em todas as qualidades na chegada quando a maior parte do catálogo quase não é assistida. Porque: o custo de computação e de armazenamento é pago por conteúdo que ninguém verá. Alternativa: gerar o mínimo no upload e o resto sob demanda, ou após limiar de visualizações (ver Decisões).

**Escada, segmento e empacotamento**

11. **DEVE** gerar segmentos que começam em quadro-chave e têm duração alvo igual em todas as variantes e em áudio e vídeo, com limites alinhados no tempo. Porque: sem alinhamento, a troca de variante gera falha, salto ou áudio dessincronizado.
12. **DEVE** fixar o intervalo de quadros-chave em um divisor da duração do segmento (por exemplo, quadro-chave a cada 2 s com segmentos de 6 s) e desligar a detecção de mudança de cena que insere quadros-chave fora da grade. Porque: o alinhamento depende de grade regular.
13. **DEVERIA** adotar segmentos de cerca de 6 s para VOD e ao vivo padrão como ponto de partida, e de 2 a 4 s quando a latência importa. Porque: segmentos longos aumentam latência do ao vivo e atrasam a adaptação; segmentos curtos reduzem a eficiência de compressão (mais quadros-chave), multiplicam requisições e entradas de cache e custam mais por visualização.
14. **DEVERIA** usar passos maiores na base da escada e menores no topo. Como ponto de partida, a tabela de exemplo do guia de autoria citado dobra ou mais nos degraus baixos (até 2,5×) e fica em 1,3 a 1,5× nos altos; valide com medida de qualidade por título. Porque: degraus menores desperdiçam variantes sem diferença perceptível; maiores forçam saltos visíveis de qualidade e deixam o player sem opção intermediária numa rede limítrofe.
15. **DEVE** declarar no manifesto a taxa de bits **média e de pico** medidas de cada variante, os codecs, a resolução e a taxa de quadros, e manter o pico dentro de uma margem (por exemplo, até cerca de 2× a média) por controle de taxa com teto. Porque: o algoritmo de adaptação confia nesses números; números errados causam travamento (subestimado) ou subutilização (superestimado).
16. **DEVERIA** incluir variantes só de áudio na escada e áudio em faixas separadas das de vídeo. Porque: o áudio é barato, permite sobreviver a redes muito ruins e evita duplicar áudio por variante de vídeo (também facilita várias línguas).
    - **DEVE** tratar legendas, legendas ocultas, audiodescrição e áudio alternativo como faixas da receita, alinhadas aos segmentos e anunciadas no manifesto com idioma e função, e levantar no início a exigência legal de acessibilidade do mercado-alvo. Porque: acrescentar faixa depois obriga a reempacotar o catálogo. Ver [acessibilidade](../arquitetura-de-clientes/19-acessibilidade.md).
17. **DEVE** manter o mesmo formato de tela (proporção) em todas as variantes. Porque: troca de proporção durante a reprodução causa saltos de layout.
18. **DEVERIA** gerar a escada por título (por conteúdo) em vez de uma tabela fixa quando o catálogo é grande e assistido muitas vezes (ver Decisões). Porque: a complexidade varia muito; conteúdo simples alcança boa qualidade em poucos bits, e o complexo precisa de mais que o degrau fixo oferece.
19. **DEVERIA** escolher o codec de entrega pela cobertura de dispositivos, depois pela eficiência e pelo custo de licenciamento, levantado com o jurídico: manter uma variante em codec amplamente suportado como linha de base garantida, e acrescentar codecs mais eficientes como camada adicional, anunciados no manifesto para que só dispositivos compatíveis os escolham. Porque: um codec sem decodificador no aparelho produz tela preta, não degradação.
20. **DEVE** publicar segmentos e manifestos de VOD como imutáveis, com nomes derivados do conteúdo ou da versão. Porque: permite cache longo sem invalidação. O manifesto ao vivo, ao contrário, tem validade curta (da ordem da duração alvo de segmento).

**Ao vivo**

21. **DEVE** definir o modo de latência pelo requisito de produto antes de projetar (ver Decisões) e orçar a latência por etapa (captura/codificador, primeira milha, ingestão, empacotamento, CDN, buffer do player). Porque: o buffer do player costuma ser a maior parcela e é a que se ajusta por política.
22. **DEVE** manter uma janela deslizante de manifesto longa o bastante para o player recuperar atraso (por exemplo, no mínimo vários segmentos e, para retroceder, dezenas de minutos), carimbar segmentos com horário absoluto e sinalizar descontinuidades. Porque: sem carimbo absoluto o player não sincroniza variantes nem permite retroceder; sem sinalização, falhas de fonte quebram a reprodução.
23. **DEVE** prever redundância na ingestão ao vivo (dois caminhos de entrada, emissor e receptor duplicados) e um comportamento definido para falta de fonte (cartela, repetição do último quadro). Porque: o ao vivo não admite reenvio; a falha acontece diante da audiência.
24. **DEVE** garantir, no modo de baixa latência, que cada elo da cadeia (origem, camada de cache, CDN) repassa partes antes de o segmento fechar e suporta manifesto bloqueante. Porque: um único elo que acumula o segmento inteiro elimina o ganho.
25. **DEVERIA** gravar o ao vivo durante a transmissão para virar VOD sem recodificação (remultiplexação dos mesmos segmentos). Porque: evita custo duplicado de computação.
26. **EVITAR** prometer latência abaixo de 1 s com entrega por segmentos e CDN. Porque: o piso de segmentação é de alguns segundos; sub-segundo exige tempo real, que muda escala e custo.

**Proteção de conteúdo**

27. **DEVE** separar "quem pode buscar o arquivo" (autorização de acesso) de "quem pode decifrar" (direitos digitais). Porque: são problemas distintos: o primeiro evita uso indevido de banda e vazamento de link; o segundo evita cópia utilizável.
28. **DEVE** autorizar o acesso com credencial de curta duração que cubra toda a sessão de reprodução (token no cookie ou em um prefixo de caminho assinado) em vez de assinar cada URL de segmento com valor único. Porque: um vídeo gera centenas ou milhares de requisições; assinaturas únicas por segmento tornam cada URL distinta e inutilizam o cache.
29. **DEVE** construir a chave de cache da CDN **sem** o token (ou com o prefixo normalizado), validando a assinatura na borda antes de consultar o cache. Porque: segmentos iguais devem ser um único objeto para todos os espectadores.
30. **DEVE** servir segmentos cifrados idênticos para todos e entregar a chave só por um serviço de licenças que autentica o espectador e aplica política (resolução máxima por nível de segurança do dispositivo, validade, simultaneidade). Porque: o cache só funciona com conteúdo igual para todos; o controle individual vai para a licença, que é pequena e fora do caminho de bytes.
31. **DEVERIA** usar cifragem de padrão comum a vários sistemas de DRM e, para cobrir todos os dispositivos, empacotar os dois modos de cifra exigidos (um é exigido por um grande fabricante de dispositivos e outro pelos demais), preferindo gerar um único conjunto de segmentos com o modo compatível com todos quando o suporte dos dispositivos-alvo permitir. Porque: sem isso, duplica-se armazenamento e cache.
32. **DEVERIA** colocar o serviço de licenças perto dos usuários e monitorar sua latência. Porque: a licença é pedida antes do primeiro quadro e entra direto no tempo de início.
33. **EVITAR** tratar cifragem simples de segmento com chave buscada por HTTPS como proteção forte. Porque: a chave fica na memória do aplicativo e é extraída com facilidade; serve contra acesso casual, não contra pirataria.
34. **EVITAR** assinar URLs com validade longa e sem vínculo à sessão. Porque: o link copiado continua funcionando.
35. **DEVE** tratar marca d'água por espectador como requisito separado, a ser decidido cedo. Porque: marca d'água por espectador exige variantes ou segmentos distintos por espectador, o que quebra o cache; só se aceita para conteúdo de alto valor e com abordagem A/B de dois conjuntos alternados.

**Qualidade de experiência**

36. **DEVE** instrumentar o player para medir: tempo até o primeiro quadro, razão de travamento (tempo parado ÷ tempo assistido), número e duração de travamentos, saídas antes do início, falhas de reprodução (na partida e durante), qualidade média entregue e trocas de variante. Porque: são as métricas que se correlacionam com abandono.
37. **DEVE** segmentar as métricas por dispositivo, versão do player, navegador, rede/ISP, CDN, região, variante e título. Porque: a causa quase sempre está em uma fatia (um dispositivo, uma CDN, um título), invisível na média.
38. **DEVERIA** acompanhar mediana e percentis altos (p90/p95) de tempo de início e a razão de travamento ponderada por tempo assistido, não por sessão. Porque: a média esconde a cauda e sessões curtas distorcem razões.
39. **DEVERIA** fixar metas explícitas por serviço (referência de mercado para razão de travamento: abaixo de 1% do tempo assistido, com as melhores plataformas em 0,5% ou menos). Para falhas de reprodução e saídas antes do início, parta da sua própria linha de base. Porque: sem meta não há alerta nem priorização.
40. **DEVE** ligar as métricas a ações: alta de tempo de início → origem lenta, manifesto grande, licença lenta, partida do player em variante alta demais; travamentos → escada sem degrau baixo, algoritmo de adaptação conservador/agressivo demais, CDN degradada, picos de taxa acima do declarado; falhas por dispositivo → codec ou perfil sem suporte, regressão de player; troca excessiva de variante → degraus próximos demais ou algoritmo instável. Porque: métrica sem ação é decoração.
41. **DEVERIA** permitir troca de CDN (multi-CDN) orientada por métricas reais de cliente, com fallback de URL no player. Porque: a degradação de uma CDN ou região é frequente e mensurável só no cliente.
42. **DEVE** enviar telemetria de forma leve, em lotes, tolerante a perda e sem bloquear a reprodução. Porque: o instrumento não pode causar o problema que mede. Ver [observabilidade e operação](../observabilidade-e-operacao/).

**Custo**

43. **DEVE** calcular o custo por hora assistida (computação amortizada + armazenamento + saída) por segmento de catálogo e acompanhá-lo. Porque: é o indicador que mostra onde cortar.
44. **DEVERIA** reduzir saída de rede com, em ordem de retorno: escada por título e teto de qualidade por dispositivo (não entregar 4K a tela de 6 pol.), codec mais eficiente nos títulos mais assistidos, taxa de bits limitada, camada de cache de origem para reduzir busca fora da CDN (blindagem de origem) e preferência por variante menor em redes móveis. Porque: a saída domina; cada ponto percentual de bits poupados multiplica por todas as visualizações.
45. **DEVERIA** aplicar ciclo de vida em variantes (descartar as raramente usadas, mover originais para armazenamento frio, apagar derivadas regeneráveis de conteúdo parado). Porque: cada codec e cada variante somam armazenamento enquanto o conteúdo existir. Calcule: soma das taxas da escada × duração × número de codecs; o total pode ficar abaixo ou acima do original, conforme a taxa dele. Veja [custo e eficiência](../custo-e-eficiencia/) e [escalabilidade e performance](../escalabilidade-e-performance/) para CDN e cache genéricos.
46. **EVITAR** reprocessar o catálogo inteiro a cada melhoria de receita. Porque: o retorno concentra-se nos títulos populares; reprocesse por popularidade decrescente com medição de ganho.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Conteúdo gravado, audiência grande, vários dispositivos | Streaming adaptativo por segmentos HTTP com escada de qualidades e CDN | Arquivo progressivo único só se a rede for estável e o conteúdo curto e raro |
| Atraso aceitável de 20 a 45 s (eventos, canais lineares) | Ao vivo padrão com segmentos de 6 s | Se precisa de 2 a 6 s, ao vivo de baixa latência |
| Atraso alvo de 2 a 6 s com muitos espectadores | Baixa latência por partes de segmento, com cadeia inteira compatível | Se a CDN não repassa partes, mantenha o padrão e reduza segmento para 2 a 4 s |
| Interação bidirecional ou atraso abaixo de 1 s (chamadas, leilões ao vivo, apostas) | Transporte de tempo real com servidor de encaminhamento; aceite custo por espectador e projete a chamada fora deste tópico | Híbrido: tempo real para poucos participantes e fluxo segmentado para a plateia |
| Catálogo grande, cauda longa, poucos plays por título | Escada fixa pequena na ingestão + transcodificação adicional sob demanda ou após limiar de plays | Catálogo pequeno e muito assistido: escada por título completa já na ingestão |
| Catálogo com títulos muito assistidos | Escada por título (busca do envoltório convexo qualidade × taxa de bits) | Escada fixa recomendada por plataforma, com passos maiores na base e menores no topo |
| Budget de computação limitado para achar a escada | Estimar o envoltório com poucas codificações de teste (ou modelo treinado), validar por amostragem | Força bruta (centenas de codificações por título) só quando o título será assistido milhões de vezes |
| Conteúdo gratuito ou sem valor de licenciamento | Autorização por token de sessão com validade curta | Conteúdo licenciado ou premium: DRM com licença por espectador + token |
| Precisa de HD/UHD em estúdios exigentes | DRM com nível de segurança por hardware e política por resolução | Sem exigência de estúdio: cifragem de padrão comum e licença simples |
| Alvo inclui os dispositivos desse fabricante e os demais | Empacotar nos dois modos de cifra, ou um conjunto único se o suporte permitir | Alvo só web/Android: um modo basta |
| Título assistido muitas vezes e codec novo economiza bits | Adicionar variantes no codec mais eficiente, anunciadas por compatibilidade | Se poucos dispositivos decodificam, não vale o custo de computação e armazenamento |
| Upload longo (horas) | Paralelizar por segmento, publicar em estágios | Upload curto: um job por variante basta |
| Marca d'água por espectador exigida | Dois conjuntos alternados de segmentos (A/B) e sequência por espectador | Sem exigência: não pague o custo |
| Audiência global | Multi-CDN com decisão por métricas de cliente | Audiência regional: uma CDN com cache de origem |

> Nota (posição minoritária 1): parte da literatura recomenda segmentos de 2 s para tudo, para acelerar a adaptação e a partida. A posição dominante em guias de plataformas de grande escala é manter cerca de 6 s para VOD e usar segmentos curtos só quando a latência importa, porque segmentos curtos pioram a compressão e aumentam o número de requisições.
>
> Nota (posição minoritária 2): a literatura de adaptação por buffer defende ignorar a estimativa de vazão após a partida; a prática dominante em players comerciais é combinar buffer e vazão, com o buffer como controle principal em regime e a vazão na partida e em quedas bruscas.
>
> Nota (posição minoritária 3): há quem proponha escada por cena (variar a escada dentro do título) em vez de por título. O ganho adicional existe (as fontes citam cerca de 20% por título e cerca de 30% por cena), mas o custo de computação e a complexidade de empacotamento só se justificam em grande escala.

## Checklist

**Ao planejar**
- [ ] O produto é de mídia pelo critério de entrada (vídeo/áudio é o produto ou o maior custo)? Se não, trate mídia como anexo e use [componentes comuns de produto](../componentes-comuns-de-produto/).
- [ ] Requisitos de latência definidos por caso de uso (VOD, ao vivo padrão, baixa latência, tempo real) e orçamento de latência por etapa.
- [ ] Dispositivos-alvo e codecs suportados listados; linha de base de codec garantida em todos.
- [ ] Escada de qualidades definida (fixa ou por título), com passos maiores na base e menores no topo, variante só de áudio e variante baixa para redes ruins.
- [ ] Legendas, audiodescrição e áudio alternativo na receita; exigência de acessibilidade e licença de codec levantadas.
- [ ] Duração de segmento e intervalo de quadro-chave decididos e coerentes entre si.
- [ ] Pipeline assíncrono com jobs idempotentes, chave determinística, publicação atômica e fila com prioridades e cotas.
- [ ] Isolamento dos processos de mídia (limites de recurso, sem rede interna).
- [ ] Política de proteção: autorização por sessão (cache preservado), DRM se for conteúdo licenciado, requisitos de estúdio levantados.
- [ ] Modelo de custo por hora assistida (computação, armazenamento, saída) e metas de redução.
- [ ] Metas de QoE e telemetria do player no escopo desde a primeira versão.
- [ ] Ciclo de vida de originais e derivadas e política de reprocessamento.
- [ ] Plano de redundância e de falha de fonte no ao vivo.

**Ao revisar**
- [ ] Segmentos começam em quadro-chave e têm limites alinhados entre variantes e entre áudio e vídeo.
- [ ] Taxas de bits declaradas no manifesto (média e pico) conferem com as medidas.
- [ ] Nenhuma URL de segmento é única por espectador; chave de cache não contém token.
- [ ] Manifesto de VOD e segmentos são imutáveis com cache longo; manifesto ao vivo tem validade curta.
- [ ] Reexecutar um job produz o mesmo resultado sem duplicar saída, e o ativo fica reproduzível mesmo com queda depois de publicar o último trecho.
- [ ] Duas variantes que terminam juntas aparecem as duas no manifesto.
- [ ] O original é preservado e a receita usada está registrada por ativo.
- [ ] Todos os elos do modo de baixa latência repassam partes antes do segmento fechar.
- [ ] A telemetria do player cobre início, travamento, falha, saída antes do início e troca de variante, com cortes por dispositivo e CDN.
- [ ] Alertas ligados a metas de QoE, não só a saúde de servidor.
- [ ] Custo por hora assistida acompanhado e variantes ociosas coletadas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Upload dispara transcodificação dentro da requisição; tempo limite em arquivos grandes | Mover para fila assíncrona com jobs idempotentes e estados visíveis ao cliente |
| Reexecução de job duplica ou mistura arquivos de saída | Chave determinística, gravação em área temporária e publicação atômica |
| Troca de qualidade gera salto, tela preta ou áudio dessincronizado | Alinhar segmentos, quadros-chave em grade fixa, mesma duração alvo em todas as variantes |
| Travamentos mesmo com banda sobrando | Escada sem degrau baixo, taxa de pico muito acima do declarado, algoritmo de adaptação agressivo; corrigir o declarado e adicionar degrau |
| Muitos degraus quase iguais; troca constante de variante | Alargar os passos, sobretudo na base, e remover variantes redundantes |
| Ativo preso em processamento com todos os trechos prontos | Reexecução também dispara a etapa seguinte; finalização em job próprio e idempotente |
| Mesma tabela de bitrates para todos os títulos; desenho animado gasta tanto quanto ação | Escada por título ou ao menos perfis de complexidade |
| URL assinada por segmento com valor único; taxa de acerto de cache da CDN despenca | Credencial por sessão (cookie ou prefixo assinado) e chave de cache sem token |
| Cifragem com chave por HTTPS tratada como proteção forte | Sistema de DRM com licença por espectador para conteúdo licenciado |
| Ao vivo "de baixa latência" que mantém 20 s | Verificar se todos os elos repassam partes; revisar buffer do player |
| Latência prometida de 1 s com segmentação | Mudar para tempo real, ou reduzir a promessa |
| Avaliar qualidade só por métricas de servidor (CPU, erro 5xx) | Telemetria de cliente: tempo de início, travamento, falha, por dispositivo |
| Média de tempo de início estável enquanto usuários reclamam | Mediana e p95 por fatia; razão de travamento ponderada por tempo assistido |
| Catálogo inteiro transcodificado em todas as variantes, a maioria nunca assistida | Escada mínima na ingestão e geração adicional por popularidade |
| Fila única: importação em massa atrasa conteúdo novo | Prioridades e cotas por tenant |
| Original apagado após gerar derivadas | Reter original imutável; derivadas são regeneráveis |
| Codec novo ativado para todos; tela preta em parte dos aparelhos | Variante de linha de base garantida e anúncio de compatibilidade no manifesto |
| Custo de saída cresce mais que a receita | Custo por hora assistida por segmento; escada por título, teto por dispositivo, codec eficiente nos populares |

## Exemplo agnóstico

Pseudocódigo do pipeline de transcodificação idempotente por segmento e da publicação em estágios, mais a decisão de adaptação por buffer.

```text
// Receita versionada (parte do contrato com o catálogo)
receita v7:
  segmento_alvo_s = 6
  quadro_chave_a_cada_s = 2          // divisor de segmento_alvo_s
  escada = [ {res: 360,  taxa_media: 0.4M, pico_max: 2.0 x media},
             {res: 540,  taxa_media: 1.0M, ...},
             {res: 720,  taxa_media: 1.8M, ...},
             {res: 1080, taxa_media: 3.2M, ...} ]   // passos 2,5x, 1,8x e 1,8x (exemplo)
  audio = faixa separada, 2 qualidades
  texto_e_audio_alternativo = [legendas, legendas_ocultas, audiodescricao]   // por idioma

// Evento: ativo_enviado(ativo_id)
funcao ao_receber(ativo_id):
    info = em_sandbox(sondar, original(ativo_id), limites{cpu, mem, tempo, sem_rede})   // barato, valida limites
    se invalido(info): marcar(ativo_id, REJEITADO, motivo); retornar
    trechos = dividir_em_trechos(info, alinhado_a_quadro_chave, ~60s)
    para cada variante em [variante_base] + resto(receita.escada):
        para cada trecho em trechos:
            enfileirar(job{ chave = hash(ativo_id, variante, receita.versao, trecho.indice),
                            prioridade = prioridade_do_tenant(ativo_id) })

// Execução de job: entrega ao menos uma vez, com duas execuções possíveis ao mesmo tempo
funcao executar(job):
    se nao existe(saida(job.chave)):
        tmp = em_sandbox(codificar, job, limites{cpu, mem, tempo, sem_rede})   // tmp único por execução
        publicar_se_ausente(tmp -> saida(job.chave))                          // atômico; quem perde descarta o tmp
    // Sempre, também na reexecução: a queda pode ter ocorrido logo depois de publicar.
    se todos_trechos_prontos(job.ativo, job.variante):
        enfileirar(job_finalizar{ chave = hash(job.ativo, job.variante, receita.versao, "finalizar") })
    confirmar_entrega(job)                               // só agora sai da fila

funcao finalizar(job):                                   // pode chegar repetido: cada passo tolera
    se nao existe(saida(job.chave)):
        tmp = concatenar_e_segmentar(job.ativo, job.variante)
        publicar_se_ausente(tmp -> saida(job.chave))     // segmentos imutáveis sob o caminho da chave
    registrar_variante_pronta(job.ativo, job.variante, saida(job.chave))   // insere se ausente
    repita:
        versao = versao_do_manifesto(job.ativo)          // lê a versão ANTES do conjunto
        novo = montar_manifesto(variantes_prontas(job.ativo))              // função só do conjunto
    ate gravar_manifesto_se_versao(job.ativo, novo, versao)                // perdeu a corrida: refaz
    se novo contem variante_base: marcar(job.ativo, REPRODUZIVEL)          // idempotente
    confirmar_entrega(job)

// Manifesto (conceitual)
manifesto(ativo): para cada variante pronta:
    linha{ largura x altura, taxa_media_medida, taxa_pico_medida, codecs, quadros_por_s, url_lista }

// Autorização de acesso sem quebrar cache
funcao na_borda(requisicao):
    cred = requisicao.credencial_de_sessao            // assina: prefixo (termina em "/") e validade
    se !assinatura_valida(cred) ou cred.expirou(agora): negar 403
    se !normalizar(requisicao.caminho).comeca_com(cred.prefixo): negar 403
    chave_cache = requisicao.caminho                  // sem token
    retornar cache.obter_ou_buscar(chave_cache)

// Decisão de adaptação no player (família baseada em buffer, simplificada)
// Vale para VOD com buffer de dezenas de segundos ou mais. Em ao vivo e baixa latência o buffer
// é curto demais para servir de sinal: a vazão medida é o controle principal.
funcao escolher_variante(buffer_s, buffer_max_s, vazao, taxa_atual, estado):
    reserva = fracao_reserva * buffer_max_s           // piso: sempre variante mínima
    topo    = fracao_topo * buffer_max_s              // calibrar; exigir reserva < topo < buffer_max_s
    frac = limitar((buffer_s - reserva) / (topo - reserva), 0, 1)
    por_buffer = maior variante com taxa <= taxa_min + frac * (taxa_max_do_dispositivo - taxa_min)
    se estado == PARTIDA:
        se vazao desconhecida: retornar variante_inicial     // a mínima, ou a última boa neste aparelho e rede
        por_vazao = maior variante com taxa <= 0.8 * vazao, ou a mínima
        se taxa(por_buffer) < taxa(por_vazao): retornar por_vazao
        estado = REGIME                               // o buffer já sustenta a escolha: fim da partida
    // suavização: só sobe se a candidata se sustenta nos próximos segmentos
    retornar subir_com_cautela(por_buffer, taxa_atual)

// Telemetria do cliente (lote, não bloqueante)
evento{ sessao, ativo, variante, tempo_ate_primeiro_quadro_ms,
        tempo_parado_ms, tempo_assistido_ms, n_travamentos, falha?, dispositivo, cdn, regiao }
razao_travamento = soma(tempo_parado) / soma(tempo_assistido)   // por fatia
```

## Referências

**Livros**
- Ilya Grigorik, *High Performance Browser Networking*, capítulo sobre WebRTC (transporte de mídia em tempo real, UDP × TCP, bloqueio de cabeça de fila, jitter, controle de congestionamento) — https://hpbn.co/webrtc/ — embasa: por que o tempo real usa caminho de transporte distinto do streaming segmentado, e a adaptação de taxa no emissor.
- Jan Ozer, *Video Encoding by the Numbers* (capítulos sobre escadas de qualidade e métricas de qualidade) — (não aberto: citado por conhecimento consolidado) — embasa: espaçamento de degraus e escolha de escada, confirmados em parte nas fontes abertas (tabela de exemplo do guia de autoria da Apple e artigos sobre escada por título abaixo).

**Artigos/papers**
- IETF, RFC 8216, *HTTP Live Streaming* — https://www.rfc-editor.org/rfc/rfc8216 — embasa: modelo de playlist de mídia e mestre, duração alvo fixa, segmentos, janela deslizante, regras de consistência entre variantes, cifragem de segmento, frequência de recarga do manifesto ao vivo. É informativa (agosto de 2017, submissão independente, sem endosso da IETF) e não traz as partes da baixa latência.
- Huang, Johari, McKeown, Trunnell, Watson, *A Buffer-Based Approach to Rate Adaptation: Evidence from a Large Video Streaming Service*, SIGCOMM 2014 — https://web.stanford.edu/class/cs244/papers/sigcomm2014-video.pdf (texto binário; resumo lido via versão HTML do pré-impresso: https://arxiv.org/html/1401.2209) — embasa: adaptação por ocupação do buffer, reserva (90 s na versão simples; dinâmica, entre 8 e 140 s, na seguinte) sobre buffer de reprodução de 240 s, tratamento de VBR, fase de partida, redução de travamentos de 10 a 20% em teste A/B.

**Blogs**
- Mux, *Per-title encoding at scale* — https://www.mux.com/blog/per-title-encoding-scale — embasa: envoltório convexo, abordagens (força bruta, caminhada, modelo), custo computacional, limites.
- Mux, *Low-latency live streaming: developer's guide (LL-HLS, WebRTC, CMAF)* — https://www.mux.com/articles/low-latency-live-streaming-developers-guide-ll-hls-webrtc-cmaf — embasa: faixas de latência, trade-offs de escala e custo por modo.
- Mux, *Low-latency video streaming: a complete guide* — https://www.mux.com/articles/low-latency-video-streaming-a-complete-guide-with-definitions-examples-and-more — embasa: componentes de latência ponta a ponta, efeito de segmento e buffer. Nota: a fonte é inconsistente quanto à fronteira de "baixa latência".
- Mux, *Multi-DRM video streaming* — https://mux.com/articles/multi-drm-video-streaming-widevine-fairplay-playready — embasa: sistemas de DRM, dois modos de cifra, serviço de licenças, níveis de segurança.
- Mux, *Video QoE* — https://www.mux.com/articles/qoe — embasa: métricas de experiência e ações associadas; meta de travamento abaixo de 1%, com as melhores em 0,5% ou menos.
- Streaming Media, *How Netflix Pioneered Per-Title Video Encoding Optimization* — https://streamingmedia.com/Articles/Editorial/Featured-Articles/How-Netflix-Pioneered-Per-Title-Video-Encoding-Optimization-108547.aspx — embasa: crítica à escada fixa, método por título, passos de taxa de bits. (O post original da Netflix retornou 403 e não foi aberto.)

**Sites/guias de referência**
- Apple, *HLS Authoring Specification for Apple Devices* — https://developer.apple.com/streaming/hls-authoring-specification-for-apple-devices.html — embasa: segmento de 6 s, quadro-chave a cada 2 s, tabela de exemplo de taxas por variante (não fixa razão entre degraus), margens de taxa média e de pico, janela mínima ao vivo, partes da baixa latência.
- howvideo.works — https://howvideo.works/ — embasa: vocabulário (transcodificar, retaxar, redimensionar, remultiplexar), papel da origem e da CDN, multi-CDN, medição de qualidade.
- web.dev, *Media Session API* — https://web.dev/articles/media-session — embasa: apenas integração do player com controles do sistema (fora do núcleo deste tópico).
