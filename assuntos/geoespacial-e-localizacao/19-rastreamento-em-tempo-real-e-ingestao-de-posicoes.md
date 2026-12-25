---
assunto: geoespacial-e-localizacao
topico: rastreamento-em-tempo-real-e-ingestao-de-posicoes
resumo: "Caminho de uma posição do dispositivo até quem a observa: amostragem adaptativa, envio em lote, tempo do dispositivo versus do servidor, duplicadas e fora de ordem, última posição com expiração separada do histórico, índice em memória, distribuição por interesse e detecção de posição obsoleta."
quando_ler: "ao projetar frota, entregadores, amigos próximos ou qualquer sistema em que muitos dispositivos enviam posições continuamente e outros usuários as veem ao vivo"
relacionados: [geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, geoespacial-e-localizacao/09-cercas-geograficas, geoespacial-e-localizacao/17-fontes-de-posicao-e-exatidao, geoespacial-e-localizacao/18-casamento-de-trajetoria-com-o-mapa, geoespacial-e-localizacao/20-armazenamento-e-analise-de-trajetorias, geoespacial-e-localizacao/22-mapas-interativos-no-cliente, geoespacial-e-localizacao/24-privacidade-de-dados-de-localizacao, mensageria-e-processamento-assincrono, arquitetura-de-clientes, escalabilidade-e-performance]
---
# Rastreamento em tempo real e ingestão de posições

## Conceitos

**Fluxo ponta a ponta.** Dispositivo colhe leituras (fonte de posição, ver [17](./17-fontes-de-posicao-e-exatidao.md)) → política de amostragem decide quais enviar → buffer local agrupa e reenvia → borda de ingestão autentica, valida e carimba → função de aceitação decide se a leitura é nova → duas saídas independentes: (a) **armazenamento de última posição** (estado atual, pequeno, volátil) e (b) **registro de histórico** (anexação, durável; tratado em [20](./20-armazenamento-e-analise-de-trajetorias.md)) → **índice em memória** de objetos em movimento para consultas de proximidade → **distribuição** de atualizações aos observadores interessados → cliente que exibe, suaviza e marca obsolescência.

**Estado versus evento.** Posição atual é *estado*: só o valor mais recente importa, o valor antigo é lixo. Histórico é *evento*: cada leitura importa, nunca se sobrescreve. Misturar os dois numa só tabela faz a consulta "onde está X agora" varrer histórico, e faz a escrita de alta frequência competir com leituras de produto. Separá-los permite escolher armazenamento, retenção e consistência diferentes para cada um.

**Três relógios por leitura.**
- *Tempo de medição* (`t_medicao`): quando o sensor obteve a posição; vem do dispositivo.
- *Tempo de recepção* (`t_recebido`): quando a borda do servidor recebeu; confiável, mas inclui atraso de rede e de lote.
- *Tempo de processamento*: quando o pipeline processou; só para diagnóstico.
Relógios de dispositivos derivam, são ajustados pelo usuário e saltam; o relógio de parede não serve para medir intervalo nem, sozinho, para ordenar eventos de máquinas diferentes. Por isso a ordenação confiável usa um contador por dispositivo, não só o relógio.

**Objeto em movimento.** Entidade cuja posição muda a cada poucos segundos. Um índice espacial em árvore ([06](./06-indexacao-espacial-por-arvores.md)) paga rebalanceamento a cada atualização; para taxa alta de atualização prefere-se estrutura baseada em grade ([07](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)): cada objeto pertence a exatamente uma célula, mover é remover da célula antiga e inserir na nova, e a consulta de proximidade ([08](./08-consultas-de-proximidade-e-vizinhos-mais-proximos.md)) lê a célula e as vizinhas.

**Distribuição por interesse.** Fan-out total (todo observador recebe toda atualização) escala com observadores × objetos. O caminho que escala é inscrição por interesse: o observador se inscreve em um *tema* (um objeto, um grupo de objetos ou uma célula da grade da região visível) e a atualização é publicada uma vez no tema do objeto e/ou da célula; quando o objeto muda de célula, a célula antiga recebe um aviso de saída.

**Obsolescência.** Ausência de leitura não é "parado": pode ser app encerrado, sem rede, sem sinal, bateria ou usuário que desligou o compartilhamento. O sistema precisa distinguir *posição conhecida e recente*, *posição conhecida e velha* e *desconhecida*.

## Regras

### Coleta e envio
1. **DEVE** tornar a política de amostragem dependente de contexto (estado de movimento, velocidade, modo do aplicativo, bateria, observadores presentes), não uma constante. Porque: intervalo fixo curto drena bateria parado; intervalo fixo longo perde curvas em movimento.
2. **DEVE** combinar três gatilhos de envio: tempo máximo desde o último envio (batida de coração), distância mínima percorrida e mudança de estado de movimento (parado → andando, fim de viagem). Porque: tempo sozinho emite ruído parado; distância sozinha silencia o dispositivo parado e o torna indistinguível de morto.
3. **DEVE** pedir ao sistema operacional a menor exatidão e a menor frequência que o caso de uso aceita, e reservar a máxima só para uso em primeiro plano ou viagem ativa. Porque: exatidão, frequência e latência de entrega são os três botões de consumo de energia, e os três se pagam em bateria.
4. **DEVE** aceitar latência de entrega onde o produto permite, permitindo que o sistema operacional entregue leituras em lote. Porque: acordar o rádio e o processador menos vezes custa menos que reduzir a frequência de medição.
5. **DEVERIA** descartar localmente leituras com exatidão horizontal pior que um limiar ou fisicamente impossíveis (salto maior que a velocidade máxima plausível do tipo de objeto). Porque: poupa banda e evita poluir último estado e histórico (ver [17](./17-fontes-de-posicao-e-exatidao.md)).
6. **DEVERIA** reduzir a taxa quando ninguém observa o objeto (sem inscritos), com um canal de controle para voltar à taxa alta quando surgir observador. Porque: a maior parte da carga de escrita em geral não tem observador.
7. **EVITAR** serviço contínuo em segundo plano sem necessidade clara. Porque: é a causa dominante de bateria e de rejeição de permissão; prefira gatilhos por região ([09](./09-cercas-geograficas.md)) ou por atividade detectada para acordar a coleta.

### Lote e reenvio
8. **DEVE** gravar leituras em buffer local persistente (limitado em tamanho, descartando as mais antigas ou decimando) antes de enviar, e só remover do buffer após confirmação do servidor. Porque: sem rede, túnel e app encerrado são comuns; perder o trecho é perder a trajetória.
9. **DEVE** dar a cada leitura um identificador estável por dispositivo: `(dispositivo, sessão, seq)`, gerado no momento da medição. A sessão é um contador que **aumenta** a cada inicialização, gravado antes do primeiro envio (é a "época" de [embarcados e IoT](../dominios-especializados/03-embarcados-e-iot.md), regra 65); se o aparelho perde o contador (reinstalação), o servidor atribui a próxima sessão no registro. `seq` cresce dentro da sessão. Porque: torna o reenvio idempotente e dá ordem total por dispositivo sem depender de relógio.
10. **DEVE** enviar lotes em ordem cronológica, com limite de tamanho e idade, e reenvio com recuo exponencial e jitter. Porque: reconexão simultânea de uma frota inteira após queda é uma tempestade de escritas.
11. **DEVERIA** ao reconectar enviar primeiro a posição mais recente (para atualizar o estado atual rápido) e depois o atraso acumulado em segundo plano (para o histórico). Porque: o observador precisa do agora antes do passado.
12. **DEVERIA** comprimir lotes usando deltas (diferenças em relação à leitura anterior) e inteiros em escala fixa para coordenadas. Porque: reduz tamanho do pacote e, em redes móveis, energia de transmissão.

### Tempo, duplicadas e ordem
13. **DEVE** armazenar `t_medicao` e `t_recebido` em campos separados e nunca sobrescrever um com o outro. Porque: o primeiro descreve o mundo, o segundo descreve o sistema, e a diferença é um sinal de qualidade do dispositivo.
14. **DEVE** tratar `t_medicao` como dado de entrada não confiável: rejeitar ou corrigir valores no futuro além de uma tolerância e, para o **estado atual**, valores velhos além de uma janela máxima não maior que o TTL (vão só para o histórico). Porque: relógio de dispositivo errado produziria "última posição" eternamente no futuro e bloquearia todas as atualizações seguintes.
15. **DEVERIA** preferir como tempo de medição o carimbo do fix de posicionamento (vem da constelação de satélites) em vez do relógio do sistema do dispositivo, quando exposto. Porque: é monotonicamente coerente com a medição e imune a ajuste manual do relógio.
16. **DEVERIA** carimbar cada tentativa de envio com `t_envio`, no mesmo relógio de `t_medicao`, e estimar o desvio por `t_recebido − t_envio`. Quando passar da tolerância, gravar `t_medicao_corr = t_medicao + desvio` e a qualidade em campos próprios, sem tocar no original. Porque: aproveita leitura de aparelho com relógio ruim, inclusive em lote, e preserva os intervalos entre leituras; o atraso do lote não se confunde com desvio.
17. **DEVE** deduplicar por `(dispositivo, sessão, seq)` no histórico (inserção idempotente) e usar atualização condicional no último estado: aplicar somente se a leitura é mais nova que a armazenada (compare-and-set por `(sessão, seq)`, em operação atômica no armazenamento, nunca ler, decidir e gravar em passos separados). Porque: leituras repetidas por reenvio e leituras atrasadas fora de ordem não podem regredir o estado atual.
18. **DEVE** aceitar leitura atrasada no *histórico* mesmo quando ela é descartada para o *estado atual*. Porque: a trajetória precisa ser completa e cronológica mesmo que o agora já tenha avançado.
19. **EVITAR** "último a chegar vence" como regra do estado atual. Porque: o último a chegar é frequentemente o mais antigo (lote reenviado), e o objeto "volta no tempo".
20. **EVITAR** ordenar leituras de dispositivos distintos por relógio de dispositivo. Porque: relógios divergem em segundos ou mais; ordenação entre dispositivos só vale com tolerância explícita.

### Armazenamento de última posição
21. **DEVE** manter a última posição em armazenamento próprio, chaveado por objeto, com um registro por objeto (posição, exatidão, `t_medicao`, `t_recebido`, `seq`, estado de movimento, rumo, velocidade). Porque: leitura do agora é O(1) e independe do volume de histórico.
22. **DEVE** dar ao registro de última posição uma expiração (TTL) coerente com a regra de obsolescência do produto, renovada a cada escrita aceita. Porque: a expiração é o detector gratuito de dispositivo silencioso e evita crescimento sem limite.
23. **DEVE** tratar expiração como **perda de dado intencional**: a posição velha só existe no histórico. Porque: quem precisa "onde esteve por último" lê o histórico, não o estado.
24. **DEVERIA** manter o estado atual em memória (armazenamento chave-valor em memória, replicado) com persistência opcional, e reconstruí-lo a partir do fluxo de leituras recentes após falha. Porque: é uma projeção reconstruível, não fonte de verdade.
25. **DEVERIA** expirar membros do índice espacial junto com o registro de estado (varredura periódica ou fila de expiração por tempo). Porque: muitas estruturas de índice em memória não têm expiração por item; sem varredura, objetos fantasma permanecem em consultas.
26. **EVITAR** gravar a última posição como linha atualizada com frequência em banco relacional transacional usado para outras coisas. Porque: gera churn de versões e amplificação de escrita; isole em armazenamento próprio.

### Índice de objetos em movimento
27. **DEVE** indexar o estado atual em estrutura própria para atualização frequente (grade ou célula hierárquica como chave, conjunto de objetos por célula), não numa árvore espacial de dados estáticos. Porque: cada atualização é uma remoção e uma inserção de custo constante.
28. **DEVE** só mover o objeto de célula quando a nova posição cai em célula diferente; dentro da mesma célula, atualizar apenas o registro de estado. Porque: a maior parte das atualizações não muda de célula.
29. **DEVERIA** escolher a resolução da célula pelo raio típico de consulta (célula ≈ raio ou menor, consultando a célula e anéis vizinhos) e filtrar por distância exata no fim. Porque: a célula é filtro grosso; a distância correta vem de [04](./04-distancia-e-geometria-na-esfera-e-no-plano.md).
30. **DEVERIA** particionar o índice por região (célula de granularidade grossa) entre nós, de modo que o nó dono da região receba as atualizações e responda às consultas dela, tratando objetos perto da borda consultando partições vizinhas. Porque: mantém consultas locais e escala por adição de nós (ver [10](./10-juncoes-espaciais-e-particionamento-espacial.md)).

### Distribuição aos observadores
31. **DEVE** entregar a cada observador apenas atualizações dos temas inscritos (objeto, grupo ou células da região visível). Porque: fan-out total é quadrático e o cliente móvel não consegue absorvê-lo.
32. **DEVE** fazer inscrição por região usando o mesmo esquema de células do índice, atualizando as inscrições quando o mapa do observador se move (com debounce). Porque: reaproveita a partição e simplifica a correspondência atualização→observador.
33. **DEVE** tratar transporte em tempo real como *melhor esforço do último valor*: perder uma atualização é aceitável porque a próxima substitui, desde que haja snapshot inicial ao inscrever e ao reconectar. Porque: não há valor em reenviar posições antigas ao observador.
34. **DEVERIA** coalescer no servidor, por observador e por objeto, mantendo só a última atualização pendente quando o cliente é mais lento que a fonte. Porque: evita fila crescente e latência acumulada.
35. **DEVERIA** limitar a taxa por objeto na distribuição (ex.: no máximo uma atualização por intervalo mínimo por observador), independentemente da taxa de ingestão. Porque: a taxa útil para a tela é muito menor que a de medição.
36. **DEVERIA** descartar do envio ao observador qualquer atualização fora do raio de interesse dele (filtragem no servidor de borda). Porque: reduz tráfego no último trecho.
37. **EVITAR** inscrever um canal por objeto sem plano para o custo de assinaturas por conexão (listas de amigos grandes multiplicam inscrições). Porque: o custo de inscrições cresce com o grafo social, não com o número de usuários.
38. **EVITAR** usar a fila durável de mensagens como canal de entrega ao observador. Porque: garantias fortes de entrega custam latência e entregam estado velho; reserve a fila para o caminho do histórico ([mensageria](../mensageria-e-processamento-assincrono/)).

### Exibição e obsolescência
39. **DEVE** exibir idade da posição ("há X s/min") ou um estado visual (esmaecido, tracejado, ícone de aviso) quando a posição ultrapassa o limiar de obsolescência. Porque: o usuário decide com base no que vê; posição velha apresentada como atual causa decisão errada (esperar quem já saiu).
40. **DEVE** definir limiares como múltiplos do intervalo esperado de envio do objeto (por exemplo, atrasada acima de 2 a 3 intervalos; silenciosa após alguns minutos; offline após o TTL), e não valores universais. Porque: um objeto parado e economizando bateria envia raramente de propósito.
41. **DEVE** sinalizar separadamente "sem sinal recente" de "parado": a ausência de atualização depois de um último estado "em movimento" é suspeita; depois de "parado" é esperada. Porque: o estado de movimento reportado no último envio ajuda a interpretar o silêncio.
42. **DEVERIA** interpolar entre posições conhecidas (animação linear ou ao longo da rua, usando [18](./18-casamento-de-trajetoria-com-o-mapa.md)) com leve atraso deliberado (exibir o passado de poucos segundos), e **parar** de extrapolar além de um limite curto. Porque: animar entre dois pontos reais é suave e honesto; extrapolar indefinidamente inventa posição.
43. **DEVERIA** aplicar redução de taxa e suavização no cliente: ignorar ruído menor que a exatidão informada, agregar marcadores próximos em níveis de zoom baixos ([23](./23-agregacao-espacial-para-visualizacao.md)) e renderizar só o que está na janela do mapa ([22](./22-mapas-interativos-no-cliente.md)). Porque: milhares de marcadores animados saturam o cliente.
44. **EVITAR** "teleportar" marcador ao reconectar sem transição ou sinalização. Porque: o salto parece falha de dados; anime ou sinalize "atualizando".

### Dimensionamento
45. **DEVE** calcular a carga de escrita como `dispositivos_ativos ÷ intervalo_medio_de_envio` (picos: horário de pico e reconexão em massa) e o volume como carga × bytes por leitura × fator de replicação. Porque: é a estimativa que decide armazenamento, partições e banda.
46. **DEVE** dimensionar separadamente (a) escrita do estado atual, (b) anexação ao histórico, (c) atualização do índice, (d) fan-out de saída. Porque: crescem com fatores diferentes e o gargalo muda com o produto.
47. **DEVERIA** estimar fan-out de saída como `escritas/s × observadores_medios_por_objeto × fração_que_passa_no_filtro`. Porque: sem o filtro por interesse o número é inviável; com ele cabe em poucos nós.
48. **DEVERIA** aplicar contrapressão e priorização em sobrecarga: descartar intermediárias do histórico por decimação antes de descartar o estado atual. Porque: o estado atual é o que o produto exibe; trajetória pode ser reconstruída com menos pontos.
49. **DEVERIA** monitorar atraso de ingestão (`t_recebido − t_medicao`), taxa de duplicadas e fora de ordem, fração de dispositivos silenciosos e tamanho de lote ([observabilidade](../observabilidade-e-operacao/)). Porque: são os sinais precoces de problema no dispositivo, na rede e no pipeline.
50. **DEVE** tratar posição como dado pessoal de alto risco (não é categoria especial por definição, mas permite inferi-la; ver [01](./01-fundamentos-de-dados-geoespaciais.md), regra 9): minimizar retenção do estado atual, restringir quem observa quem e permitir pausar o compartilhamento ([24](./24-privacidade-de-dados-de-localizacao.md)). Porque: rastreamento em tempo real é o caso de maior risco de vigilância.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Objeto em viagem ativa e observado | Intervalo curto (poucos segundos), exatidão alta, envio contínuo | Intervalo longo, exatidão balanceada, envio por lote |
| Dispositivo parado há tempo | Só batida de coração espaçada e gatilho de mudança de movimento | Mantém política de movimento |
| Produto tolera minutos de atraso | Lotes grandes (coleta frequente, entrega rara) | Entrega imediata com amostragem adaptativa |
| Só precisa saber que entrou ou saiu de uma região | Cerca geográfica gerenciada pelo sistema operacional ([09](./09-cercas-geograficas.md)) | Coleta contínua |
| Leitura chega com `(sessão, seq)` maior que a do estado | Aplicar ao estado atual e ao histórico | Se menor: só histórico |
| Sessão nova (reinstalação, reinício) | A sessão maior vence, sem olhar o relógio; leitura da sessão anterior vai só para o histórico | Mesma sessão: comparar por `seq` |
| `t_medicao` no futuro além da tolerância | Gravar `t_medicao_corr` pelo desvio do lote (no máximo `t_recebido`) e marcar a qualidade, mantendo `t_medicao` | Aceitar como está |
| Um observador acompanha poucos objetos específicos | Inscrição por objeto | Se acompanha uma região: inscrição por célula |
| Observadores muito numerosos por objeto | Inscrição por célula e distribuição em camadas (borda → observadores) | Publicação direta por objeto |
| Cliente mais lento que a fonte | Coalescer: manter só a última pendente | Entrega direta |
| Taxa de atualização do índice é alta | Grade ou célula hierárquica em memória | Árvore espacial se os objetos são quase estáticos |
| Precisa "onde esteve por último" além do TTL | Ler do histórico | Ler do estado atual |
| Posição obsoleta, objeto parado por último | Mostrar "parado há X" | Se último estado era "em movimento": mostrar "sem sinal" |
| Estado atual ainda muito pequeno e raro | Chave-valor simples | Chave-valor em memória particionado |

> Nota (posição minoritária): parte dos autores usa publicação/assinatura de baixa garantia (sem persistência) também no caminho de entrada, argumentando que a próxima posição substitui a perdida em poucos segundos. A posição dominante deste tópico é diferenciar: o caminho de *observação* pode perder atualizações, mas o caminho de *histórico* não deve.

> Nota (posição minoritária): alguns relatos defendem confiar no carimbo de tempo do dispositivo para ordenar. A posição dominante em fontes de sistemas distribuídos é não confiar em relógio de parede para ordenar eventos entre máquinas; o contador por dispositivo é mais robusto.

## Checklist

**Ao planejar**
- [ ] Definido o intervalo máximo, a distância mínima e os gatilhos de estado de movimento por modo de uso.
- [ ] Definido o que o observador precisa (objeto, grupo, região) e a latência aceita.
- [ ] Escolhido o esquema de célula da grade e a resolução, a partir do raio típico de consulta.
- [ ] Separados estado atual (volátil, com TTL) e histórico (anexação, durável).
- [ ] Definido o identificador de leitura `(dispositivo, sessão, seq)` e a regra de aceitação.
- [ ] Definidos limiares de obsolescência como múltiplos do intervalo esperado.
- [ ] Calculadas as quatro cargas (estado, histórico, índice, saída) e o pico de reconexão.
- [ ] Definida a política de privacidade: retenção do estado, quem pode observar, pausa.

**Ao revisar**
- [ ] Buffer local persiste e só apaga após confirmação; reenvio tem recuo e jitter.
- [ ] Atualização do estado atual é condicional (não regride com leitura antiga).
- [ ] Histórico aceita leitura atrasada e é idempotente.
- [ ] `t_medicao` e `t_recebido` armazenados separadamente; futuro inválido tratado.
- [ ] Expiração de estado remove também o objeto do índice espacial e avisa quem observa a célula.
- [ ] Testados: lote antigo e novo em paralelo, reenvio depois da expiração, reinício com relógio zerado e objeto que para de enviar logo após uma atualização retida.
- [ ] Observador recebe snapshot ao inscrever e ao reconectar.
- [ ] Há coalescência e limite de taxa por observador.
- [ ] Cliente mostra idade ou estado visual para posição obsoleta e não extrapola sem limite.
- [ ] Métricas de atraso de ingestão, duplicadas, fora de ordem e silenciosos existem.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Intervalo fixo de 1 s para todos | Política adaptativa por movimento e contexto |
| Marcador "volta no tempo" no mapa | Atualização condicional e atômica por `(sessão, seq)`; não usar "último a chegar vence" |
| Marcador permanece para sempre após app fechado | TTL no estado atual e remoção no índice |
| Um dispositivo com relógio adiantado bloqueia suas próprias atualizações | Rejeitar/corrigir tempo no futuro; ordenar por `seq` |
| Consulta "onde está agora" lenta e crescente | Separar estado atual do histórico |
| Banco transacional sob escrita contínua de posição | Armazenamento próprio em memória para estado atual |
| Todo observador recebe todas as posições | Inscrição por objeto ou célula e filtro por interesse |
| Latência cresce quando cliente é lento | Coalescer a última posição e limitar taxa |
| Queda de rede e reconexão simultânea derrubam a ingestão | Recuo exponencial com jitter, limite de lote, contrapressão |
| Histórico com buracos após túnel | Buffer local persistente, envio posterior em ordem |
| Duplicatas no histórico após reenvio | Inserção idempotente por `(dispositivo, sessão, seq)` |
| Mapa sem sinal "visto há" e usuário espera quem já saiu | Mostrar idade, esmaecer, parar de extrapolar |
| Bateria do aparelho cai rápido | Reduzir exatidão e frequência, usar lote, trocar por gatilho de região |
| Índice em árvore reconstruído a cada atualização | Grade/célula em memória |
| Mapa com milhares de marcadores animados travado | Agregar por zoom, limitar ao viewport |
| Posição de usuário visível a quem não deveria | Autorização por relação e pausa de compartilhamento ([24](./24-privacidade-de-dados-de-localizacao.md)) |

## Exemplo agnóstico

Pseudocódigo neutro do caminho de ingestão e distribuição.

```text
# --- Dispositivo ---
estado_movimento = classificar(velocidade, atividade)         # parado | andando | veiculo
politica = tabela[estado_movimento, modo_app, bateria]        # intervalo_max, dist_min, exatidao, atraso_max
ao receber leitura L:
    L.sessao = sessao ; L.seq = proxima_seq(sessao)           # sessao = contador que sobe a cada inicialização
    se L.exatidao > limiar ou salto_impossivel(L, ultima): descartar
    se (agora - ultimo_envio >= politica.intervalo_max)
       ou distancia(L, ultima_enviada) >= politica.dist_min
       ou mudou(estado_movimento):
        buffer.append(L)                                      # persistente, limitado
    se buffer.idade_mais_antiga >= politica.atraso_max ou rede_boa e buffer.tamanho >= N:
        enviar(buffer.lote_em_ordem, t_envio = relogio_do_aparelho())   # carimbo novo a cada tentativa; recuo + jitter
        # remove do buffer apenas as seq confirmadas

# --- Borda de ingestão ---
ao receber lote B de dispositivo D:
    agora = relogio_servidor()
    desvio = agora - B.t_envio                                # mesmo relógio de t_medicao
    para cada L em B (ordem por (sessao, seq)):
        L.t_recebido = agora                                  # t_medicao fica como veio
        L.t_medicao_corr = L.t_medicao
        se |desvio| > TOLERANCIA_RELOGIO: L.t_medicao_corr = L.t_medicao + desvio ; L.qualidade = "tempo_corrigido"
        se L.t_medicao_corr > agora:      L.t_medicao_corr = agora                ; L.qualidade = "tempo_incerto"
        historico.inserir_se_ausente(chave=(D, L.sessao, L.seq), L)   # idempotente, aceita atrasada

    N = maior de B por (sessao, seq)
    se agora - N.t_medicao_corr > JANELA_ESTADO: retornar     # só histórico; JANELA_ESTADO <= TTL_OBSOLESCENCIA
    N.celula = celula(N.posicao, RESOLUCAO)
    # uma operação atômica: compara, grava o estado e move o índice; devolve o que havia
    (aceita, anterior) = estado.gravar_se(D, N, expira_em = agora + TTL_OBSOLESCENCIA,
                             condicao = ausente OU (N.sessao, N.seq) > (gravado.sessao, gravado.seq))
    se aceita:
        se anterior existe e anterior.celula != N.celula:
            publicar(tema_celula(anterior.celula), saiu(D, N.sessao, N.seq))
        publicar(tema_objeto(D), N)
        publicar(tema_celula(N.celula), N)

# --- Expiração ---
a cada tick:
    para D em estado.com_expira_em(<= agora):
        removido = estado.remover_se(D, expira_em <= agora)   # atômica, tira do índice a célula gravada no registro
        se removido existe:                                   # nulo: chegou leitura nova no meio
            publicar(tema_objeto(D), "offline")
            publicar(tema_celula(removido.celula), saiu(D, removido.sessao, removido.seq))

# --- Entrega ao observador ---
ao inscrever(O, temas):
    registrar(O, temas)                                       # antes do snapshot: nada se perde no intervalo
    enviar_snapshot(O, estado_atual_de(temas))                # o cliente ignora mensagem com (sessao, seq) já superada
ao publicar(tema, msg):
    para cada O inscrito em tema:
        se msg é saiu ou "offline": descartar pendente[O][msg.objeto] ; enviar(O, msg) ; continuar
        pendente[O][msg.objeto] = msg                         # coalescência: só a última
        se agora - ultimo_envio[O][msg.objeto] >= INTERVALO_MIN_EXIBICAO: descarregar(O, msg.objeto)
        senão: agendar_uma_vez(descarregar(O, msg.objeto), em = ultimo_envio[O][msg.objeto] + INTERVALO_MIN_EXIBICAO)
descarregar(O, obj):
    se pendente[O][obj] existe:
        enviar(O, pendente[O][obj]) ; ultimo_envio[O][obj] = agora ; limpar pendente[O][obj]

# --- Cliente ---
ao receber msg: alvo = msg.posicao ; animar(da_posicao_exibida_para(alvo), duracao = dt_entre_leituras)
a cada quadro:
    idade = agora_corrigido - msg.t_medicao_corr
    se idade > 3 * msg.intervalo_esperado:        marcar("atrasada")
    se idade > LIMIAR_SILENCIOSO:                  marcar("sem sinal") ; parar_extrapolacao()
    se estado == "offline":                        remover_ou_esmaecer()
```

Estimativa de carga (valores ilustrativos): 1 milhão de dispositivos ativos, envio médio a cada 10 s → 100 mil escritas/s no estado atual; 40 bytes por leitura → 4 MB/s; fan-out de saída = 100 mil × 3 observadores médios × 0,2 passando no filtro ≈ 60 mil entregas/s.

## Referências

**Livros**
- Alex Xu e Sahn Lam, *System Design Interview – An Insider's Guide: Volume 2*, cap. "Nearby Friends" (não aberto: citado por conhecimento consolidado) — embasa: armazenamento de última posição com TTL e histórico separado, publicação/assinatura por canal de usuário, filtragem por distância no servidor de borda, estimativa de carga (escritas = ativos ÷ intervalo; fan-out), cuidado com expiração que não gera evento.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 "The Trouble with Distributed Systems" (relógios não confiáveis) (não aberto: citado por conhecimento consolidado) — embasa: relógio de parede versus relógio monotônico, deriva e sincronização imperfeita, perigo de ordenar por carimbo de tempo (último a escrever vence perde dados quando um relógio está atrasado).

**Blogs**
- Uber Engineering, "Uber's Real-Time Push Platform" — https://www.uber.com/blog/real-time-push-platform/ — embasa: entrega por conexão persistente com número de sequência e reenvio ao reconectar, batida de coração e detecção de conexão perdida, TTL e deduplicação mantendo só a mensagem mais recente por tipo, abandono de polling.
- Uber Engineering, "H3: Uber's Hexagonal Hierarchical Spatial Index" — https://www.uber.com/blog/h3/ — embasa: agregação de oferta e demanda em células hexagonais, escolha de resolução, vizinhança por anéis (k-ring) para definir área de busca.

**Sites/guias de referência**
- Android Developers, "Optimize location for battery" — https://developer.android.com/develop/sensors-and-location/location/battery — embasa: exatidão, frequência e latência como os três eixos de consumo; intervalo grande em segundo plano; atraso máximo de entrega para receber leituras em lote.
- Android Developers, "Location and battery: scenarios" — https://developer.android.com/develop/sensors-and-location/location/battery/scenarios — embasa: escolha por cenário (primeiro plano em tempo real versus segundo plano passivo), uso de cerca geográfica e reconhecimento de atividade como gatilhos de coleta, lote com atraso (ex.: medir a cada 10 min e entregar a cada 30 a 60 min), serviço em primeiro plano para rastreamento contínuo.
- Android Developers, "Change location settings" — https://developer.android.com/develop/sensors-and-location/location/change-location-settings — embasa: intervalo de atualização e intervalo mínimo, prioridade como dica de fonte, aviso de que leituras podem vir mais rápidas, mais lentas ou ausentes.
- Redis, "Geospatial" e "GEOSEARCH" — https://redis.io/docs/latest/develop/data-types/geospatial/ e https://redis.io/docs/latest/commands/geosearch/ — embasa: índice de posições em memória com inserção em O(log N), busca por raio ou caixa com custo proporcional ao número de itens na área, e que o tipo simples é adequado a casos simples (sem expiração por item descrita).
