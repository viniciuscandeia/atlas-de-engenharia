---
assunto: geoespacial-e-localizacao
topico: fontes-de-posicao-e-exatidao
resumo: "De onde vem uma posição, que exatidão esperar de cada fonte e ambiente, como interpretar o raio de exatidão, equilibrar amostragem e bateria, filtrar leituras ruins e detectar posição falsificada."
quando_ler: "ao consumir posições de dispositivos (satélite, rede sem fio, torre, endereço de rede) em decisões do sistema, ao escolher intervalo de amostragem e permissões, ou ao desenhar filtro de saltos e antifraude de localização"
relacionados: [geoespacial-e-localizacao/01-fundamentos-de-dados-geoespaciais, geoespacial-e-localizacao/04-distancia-e-geometria-na-esfera-e-no-plano, geoespacial-e-localizacao/09-cercas-geograficas, geoespacial-e-localizacao/12-geocodificacao-direta-e-reversa, geoespacial-e-localizacao/18-casamento-de-trajetoria-com-o-mapa, geoespacial-e-localizacao/19-rastreamento-em-tempo-real-e-ingestao-de-posicoes, geoespacial-e-localizacao/24-privacidade-de-dados-de-localizacao, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais]
---
# Fontes de posição e exatidão

## Conceitos

**Posição não é fato, é estimativa com incerteza.** Todo ponto recebido de um dispositivo é uma estimativa de onde ele está, produzida por um receptor com erro que varia de poucos metros a dezenas de quilômetros conforme a fonte e o ambiente. O sistema que trata a coordenada como verdade exata decide errado de modo silencioso: cerca geográfica que dispara na rua ao lado, entrega marcada no prédio vizinho, rota recalculada por um salto de 300 m. Este tópico trata de saber de onde a posição vem, quanto confiar nela e o que fazer com leituras ruins. O ajuste à malha viária fica em [casamento de trajetória com o mapa](./18-casamento-de-trajetoria-com-o-mapa.md); o transporte e a ingestão em [rastreamento em tempo real](./19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md).

**Fontes de posição**, da mais exata à mais grosseira:

| Fonte | Como estima | Exatidão típica | Ambiente em que brilha | Ambiente em que falha |
|---|---|---|---|---|
| Satélite (GNSS) com receptor de celular | Mede o tempo de viagem do sinal de ≥4 satélites e resolve pseudodistâncias | cerca de 5 m com céu aberto; 7 a 13 m medidos em área urbana densa; pior junto a prédios | Céu aberto, estrada, campo | Interior de edifícios, túneis, cânions urbanos, garagens |
| Satélite com dupla frequência ou aumentação | Corrige o atraso atmosférico com duas frequências ou correções externas | de decímetros a poucos metros; centímetros em uso profissional | Topografia, veículos autônomos, receptores dedicados | Mesmos bloqueios; custo e energia maiores |
| Redes sem fio locais (mapa de pontos de acesso conhecidos) | Compara os pontos de acesso visíveis e sua intensidade com uma base de posições | de 10 a 50 m, com boa cobertura; pior com base desatualizada | Centros urbanos densos, interior de prédios | Zona rural, pontos de acesso que mudam de lugar (móveis, roteadores de veículos) |
| Torres de celular | Identificador da célula servidora, às vezes com tempo ou ângulo de chegada | de centenas de metros a vários quilômetros | Cobertura onde nada mais existe, baixo consumo | Zona rural esparsa, célula com raio grande |
| Fusão de sensores no dispositivo | Combina as fontes acima com acelerômetro, giroscópio, magnetômetro e barômetro | melhor que cada fonte isolada; continua entre leituras de satélite | Transições (entrada em túnel, em garagem), movimento a pé | Deriva dos sensores inerciais cresce com o tempo sem correção |
| Endereço de rede (IP) | Consulta a uma base que associa blocos de endereços a regiões | país: alta; cidade: baixa e muito variável; operadora móvel: erro mediano de centenas de km | Decisão por país, conteúdo regional, sinal fraco de fraude | Rede móvel com tradução de endereços compartilhada, VPN, proxy, retransmissores de privacidade |

**Raio de exatidão informado.** Receptores e camadas de localização do sistema operacional devolvem, junto da coordenada, um número em metros: o raio de um círculo em torno do ponto. A interpretação estatística importa e **não é uniforme**: a especificação aberta de geolocalização para navegadores e a API de localização de um dos principais sistemas móveis definem o raio ao nível de confiança de 68% (um desvio padrão), isto é, há 68% de chance de a posição verdadeira estar dentro do círculo; há textos e materiais que o descrevem como 95%. Consequência prática: com 68%, um terço das leituras tem erro **maior** que o raio informado, e o raio de 95% é cerca de 1,6 vez o informado (erro gaussiano bidimensional isotrópico: 68% cabem em 1,51 desvio padrão por eixo e 95% em 2,45; multiplicar por 2 cobre cerca de 99% e é conservador). Este tópico lê o raio como o círculo de 68%, não como desvio por eixo. O raio também é uma **estimativa do receptor**, não uma medição: em reflexão forte (multicaminho) o receptor pode reportar raio pequeno e estar errado em dezenas de metros.

**Fontes de erro principais.**
- **Multicaminho**: o sinal chega refletido em prédios e viaduto, o tempo de viagem parece maior e a posição desloca. Domina em área urbana; o estudo de campo citado em Referências associa o erro principalmente à proximidade de prédios, não à folhagem.
- **Bloqueio e atenuação**: sem visada de satélites o receptor perde fixações ou usa só poucos satélites com geometria ruim (diluição de precisão alta). Interior de edifício costuma cair para redes sem fio e torres, com exatidão pior.
- **Partida a frio**: sem efemérides e hora recentes, a primeira fixação demora de dezenas de segundos a minutos e vem imprecisa. Dados de assistência pela rede e a última posição conhecida reduzem a espera.
- **Atmosfera e relógio**: ionosfera e troposfera atrasam o sinal; receptores de frequência única corrigem por modelo, de dupla frequência pela medição.
- **Base desatualizada** (redes sem fio e torres): a posição estimada depende do cadastro; ponto de acesso movido produz salto para o lugar antigo.
- **Latência e idade da leitura**: uma leitura entregue em lote ou em cache pode ter segundos ou minutos de idade; a posição do alvo em movimento já mudou.

**Compromisso entre exatidão, frequência, latência e bateria.** Cada eixo custa energia: maior exatidão liga o receptor de satélite e sensores; maior frequência de amostragem mantém o receptor ligado; menor latência impede agrupar entregas. A camada do sistema operacional oferece níveis de prioridade (alta exatidão, equilibrado, baixo consumo, passivo) e parâmetros de intervalo e de atraso máximo de entrega; o padrão recomendado é o menor nível que satisfaça o caso de uso, intervalos longos em segundo plano e alta exatidão reservada a primeiro plano com necessidade de tempo real.

**Permissões de localização.** O usuário concede a aplicação: localização em **primeiro plano** (uso enquanto a tela do aplicativo está visível ou há serviço em primeiro plano declarado) ou em **segundo plano** (acesso contínuo sem interface visível), e em modo **preciso** ou **aproximado**. O modo aproximado entrega uma região da ordem de alguns quilômetros quadrados, e a escolha vale também para o segundo plano: conceder segundo plano com localização aproximada em primeiro plano resulta em aproximada no segundo plano. O sistema notifica o usuário sobre uso contínuo em segundo plano e limita a frequência de leituras ali. O desenho do consentimento como controle de privacidade é tratado em [privacidade de dados de localização](./24-privacidade-de-dados-de-localizacao.md) e em [identidade e acesso](../identidade-e-acesso/); aqui interessa apenas o efeito na exatidão disponível.

**Filtragem e suavização.** Sequências de leituras trazem ruído branco aproximado mais valores atípicos. Dois níveis de tratamento: (1) **descarte** de leituras inadmissíveis (regra de plausibilidade); (2) **estimação de estado**, tipicamente um filtro de Kalman, que mantém posição e velocidade estimadas com covariância, prevê o próximo estado por um modelo de movimento e corrige com cada medição ponderada pela incerteza (o raio informado vira a covariância da medição). O filtro supõe modelos lineares e ruído gaussiano; versões estendidas linearizam modelos não lineares; filtros de partículas lidam com distribuições multimodais (por exemplo, ambiguidade entre duas ruas).

**Posição falsificada.** Onde há incentivo (entrega paga por distância, ponto de presença de funcionário, jogo, fraude em seguro, restrição geográfica de conteúdo), o dispositivo pode ser levado a mentir: provedor de localização simulada habilitado pelo usuário, aplicativo de falsificação, dispositivo com acesso privilegiado, emulador, retransmissão de sinal de satélite falso (spoofing de rádio) ou envio de coordenadas forjadas direto à API. A defesa é em camadas, nunca por um único sinal, e só contém o atacante casual: um invasor determinado com controle do dispositivo ou do canal derrota verificações locais.

## Regras

1. **DEVE** tratar toda posição como par (estimativa, incerteza) e armazenar o raio de exatidão, a fonte, a sessão e a sequência, o instante da medição pelo relógio do dispositivo e o instante de recebimento junto de cada ponto (contrato em [19](./19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md), regras 9 e 13). Porque: sem a incerteza não se decide quando agir, quando pedir nova leitura nem como filtrar depois.
2. **DEVE** conhecer a definição estatística do raio informado pela plataforma (68% ou 95%) e registrá-la no contrato dos dados. Porque: comparar limiares entre plataformas com semânticas diferentes gera taxas de erro desiguais sem que ninguém perceba.
3. **DEVE** descartar leituras sem raio de exatidão válido, com raio negativo ou zero, com coordenadas fora do domínio (latitude fora de ±90, longitude fora de ±180), ou exatamente em (0, 0) sem fonte plausível. Leitura mais antiga que a anterior **não é defeito**: não atualiza o estado atual nem o filtro em tempo real, mas entra no histórico; carimbo no futuro é corrigido e marcado, não descartado ([19](./19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md), regras 14 e 18). Porque: as primeiras são sinais de falha do receptor ou de dado forjado; a atrasada é o trecho do túnel, que só chega depois.
4. **DEVE** ordenar leituras de um aparelho por (sessão, sequência), com sessão nova e maior a cada inicialização, e usar o relógio monotônico só para medir intervalo e idade **dentro de uma sessão**. Porque: o relógio de parede pode ser ajustado e saltar, e o monotônico conta desde a inicialização; quem ordena por ele rejeita tudo o que chega depois de um reinício. Ver [tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/).
5. **DEVE** definir a exatidão mínima exigida por decisão, não por sistema: o que cabe em "mostrar no mapa" não cabe em "confirmar chegada ao endereço". Porque: o custo de erro varia entre decisões; exatidão exigida única sobrecarrega bateria ou dá falsos positivos.
6. **DEVE** tolerar permissão em modo aproximado e ausência de permissão de segundo plano, oferecendo degradação funcional. Porque: o usuário pode recusar ou reduzir a qualquer momento, e o funcionamento não pode depender de precisão que o sistema operacional não entrega.
7. **DEVE** usar o menor nível de exatidão e o maior intervalo de amostragem que satisfaçam o caso de uso, e relaxar ainda mais em segundo plano. Porque: exatidão, frequência e baixa latência custam bateria, e consumo excessivo leva o usuário a revogar a permissão ou o sistema a limitar o aplicativo.
8. **DEVE** parar as leituras contínuas assim que a necessidade acabar e liberar o registro de escuta. Porque: receptor ligado sem consumidor é desperdício puro de energia.
9. **DEVE** tratar localização por endereço de rede como sinal de país, nunca de cidade, e nunca como prova de presença. Porque: bases de endereços erram por centenas de quilômetros em redes móveis e apontam para o servidor de VPN ou proxy quando há intermediário.
10. **DEVE** filtrar saltos por plausibilidade cinemática: velocidade implícita entre duas leituras acima do máximo físico do meio de transporte esperado vira candidata a descarte, considerando as incertezas das duas leituras. Porque: um único ponto ruim distorce distância percorrida, tempo de parada e gatilhos de cerca.
11. **DEVERIA** usar um filtro de estimação de estado (Kalman ou equivalente) com covariância da medição derivada do raio informado, em vez de média móvel simples, quando há velocidade e direção de movimento. Porque: o filtro pondera cada leitura por sua qualidade e prediz entre leituras, enquanto a média móvel mistura bons e maus pontos com o mesmo peso e adiciona atraso.
12. **DEVERIA** usar limiar de rejeição baseado na distância de Mahalanobis (inovação normalizada pela covariância prevista) em vez de limiar fixo em metros. Porque: o mesmo desvio de 40 m é normal com raio de 50 m e absurdo com raio de 5 m.
13. **DEVERIA** combinar sinais independentes de posição falsificada: marca de localização simulada do sistema, integridade do aparelho e do aplicativo atestada por serviço da plataforma, consistência entre fontes (satélite versus rede sem fio versus país do endereço de rede), velocidade e aceleração implausíveis, trajetória "perfeita" (sem ruído, raio constante), e padrão de relógio do dispositivo. Porque: cada sinal isolado é contornável; a combinação eleva o custo do ataque.
14. **DEVERIA** decidir a ação diante de suspeita por pontuação de risco (aceitar, pedir nova prova, revisão humana, bloquear), não por proibição binária. Porque: o usuário pode ter motivo legítimo para simular localização (teste, privacidade) e falsos positivos custam clientes.
15. **EVITAR** consultar posição de alta exatidão em ciclo apertado "só para garantir". Porque: dispara partida a frio repetida, esgota bateria e raramente melhora a decisão.
16. **EVITAR** usar a posição em cache sem checar a idade em relação à velocidade do alvo. Porque: um ponto de 2 minutos atrás é adequado para um pedestre parado e inútil para um veículo a 80 km/h.
17. **EVITAR** confiar em coordenadas enviadas pelo cliente como prova quando existe incentivo à fraude e o aplicativo roda em dispositivo que o usuário controla. Porque: o canal inteiro é forjável; a prova só sai da correlação com sinais que o cliente não controla (rede, operadora, segundo dispositivo, presença física validada por terceiro).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa de exatidão de poucos metros e há céu aberto | Satélite com alta exatidão, intervalo de 1 a 5 s, só enquanto a tarefa durar | Aceite rede sem fio e torre; informe incerteza ao usuário |
| Está em interior de edifício ou garagem | Rede sem fio e fusão de sensores; exigir confirmação de local por QR, beacon ou usuário se a decisão for crítica | Se exatidão de rua basta, use torre e rede sem fio |
| Precisa só de cidade ou região (conteúdo regional, clima) | Localização aproximada ou baixo consumo; reaproveite leitura de outros consumidores | Use endereço de rede apenas para país |
| Decisão por endereço de rede | Use país com tolerância a erro; sinalize rede móvel e VPN como baixa confiança | Peça posição do dispositivo com consentimento |
| Rastreamento contínuo em segundo plano (frotas, entregadores) | Serviço em primeiro plano visível, intervalo adaptativo, entregas em lote, permissão de segundo plano explicada | Se o usuário recusar, funcione por eventos (check-in, chegada manual) |
| Alvo parado por longo período | Reduzir frequência e usar detecção de movimento por sensor inercial para reacordar | Mantenha intervalo fixo longo |
| Alvo em alta velocidade (veículo) | Frequência alta, filtro com modelo de movimento (velocidade constante ou aceleração constante), previsão entre leituras | Para pedestre, modelo mais ruidoso e frequência menor |
| Leitura chega com raio maior que o limiar da decisão | Aguardar próxima leitura até um tempo-limite; decidir por incerteza ("provavelmente aqui") | Se o tempo-limite expirar, decidir com a melhor leitura e marcar baixa confiança |
| Há incentivo financeiro à fraude de local | Atestação de integridade, correlação com sinais não controlados pelo cliente, pontuação de risco, auditoria por amostragem | Sem incentivo, apenas rejeite marcações de simulação explícitas quando essenciais |
| Precisa suavizar sem atraso perceptível | Filtro de estimação com predição (atraso zero na saída) e ganho adaptado pela incerteza | Média móvel curta (2 a 3 pontos) em UI não crítica |
| Sequência histórica (pós-processamento) | Suavizador bidirecional (usa leituras futuras também) ou casamento com o mapa | Em tempo real use o filtro causal |

> Nota (posição minoritária): parte da literatura prática e de materiais comerciais descreve o raio informado como intervalo de 95%, e algumas plataformas de navegador e de dispositivo diferem na definição. A posição dominante nas especificações abertas de plataforma consultadas é 68%. Trate a semântica como propriedade da fonte e verifique na documentação da plataforma antes de fixar limiares.

> Nota (posição minoritária): alguns autores defendem rejeitar qualquer posição com marca de simulação. As diretrizes de plataforma, ao contrário, recomendam rejeitar localização simulada apenas quando for essencial ao caso de uso, pois o usuário pode ter razão legítima para simular. Adote a segunda e use pontuação de risco quando houver fraude.

## Checklist

**Ao planejar**
- [ ] Listar as decisões que dependem de posição e a exatidão mínima de cada uma.
- [ ] Escolher fonte e nível de exatidão por decisão, com intervalo e atraso máximo de entrega.
- [ ] Definir o comportamento em modo aproximado, sem permissão e sem permissão de segundo plano.
- [ ] Fixar o contrato do ponto: coordenada, raio e sua definição estatística, fonte, sessão, sequência, tempo de medição, tempo de recebimento.
- [ ] Estimar custo de bateria e orçamento de dados por hora de uso, com medição em dispositivos reais.
- [ ] Decidir o modelo de ameaça de localização falsificada e o incentivo do atacante.
- [ ] Definir o que se faz com leitura rejeitada (guardar com marca para auditoria, nunca apagar sem registro).
- [ ] Planejar partida a frio e o estado "ainda sem posição" na interface.

**Ao revisar**
- [ ] O raio de exatidão é usado nas decisões (cerca, chegada, proximidade) e não só exibido?
- [ ] A interpretação 68% versus 95% está documentada e os limiares a respeitam?
- [ ] Há limite superior de idade da leitura e comparação da idade com a velocidade do alvo?
- [ ] Leituras absurdas são descartadas por regra de plausibilidade e o descarte é registrado?
- [ ] O filtro usa a incerteza da medição e permite recuperar-se de perda de fixação sem divergir?
- [ ] O receptor é desligado quando não há consumidor?
- [ ] Endereço de rede não é usado para decisões abaixo do nível de país?
- [ ] Há combinação de ao menos dois sinais independentes contra falsificação quando existe incentivo?
- [ ] O fluxo funciona com localização aproximada e sem segundo plano?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cerca disparada por ponto isolado fora da região, com raio de 200 m | Exigir leituras consecutivas com raio compatível com a cerca e histerese; ver [cercas geográficas](./09-cercas-geograficas.md) |
| Coordenada tratada como exata e comparada por igualdade ou distância fixa | Comparar contra raio de incerteza combinada de ambas as posições |
| Trilha com "dentes" e saltos de centenas de metros entre ruas paralelas | Filtro de plausibilidade e estimação de estado; casamento com o mapa em [18](./18-casamento-de-trajetoria-com-o-mapa.md) |
| Bateria do aparelho do usuário cai rápido após instalar a versão nova | Reduzir prioridade e frequência, agrupar entregas, pausar receptor sem tarefa |
| Cidade do cliente decidida por endereço de rede | Usar país; para cidade, pedir posição do dispositivo com consentimento |
| Entregador "no local" em dois pontos a 20 km com 1 minuto de diferença | Regra de velocidade máxima plausível; marcar para revisão |
| Todas as posições de um grupo exatamente iguais, com raio idêntico e zero ruído | Padrão de simulação; pontuar risco e correlacionar com sinais da rede |
| Aplicativo recusa funcionar sem localização precisa | Funcionar em modo aproximado com precisão reduzida e oferecer elevar a permissão quando necessário |
| Primeira leitura após abrir o aplicativo tomada como definitiva | Aguardar a convergência do raio ou aceitar com marca de baixa confiança |
| Média móvel de 10 pontos para "suavizar" | Filtro de estimação com predição; a média cria atraso de vários segundos |
| Relógio de parede usado para ordenar pontos | Ordenar por (sessão, sequência); ponto atrasado vai só para o histórico |
| Aparelho "mudo" depois de reiniciar, com leituras rejeitadas como fora de ordem | Relógio monotônico comparado entre sessões; sessão nova começa ordem nova |
| Rejeição automática e definitiva de qualquer usuário com simulação marcada | Pontuação de risco com revisão; usuário de teste e privacidade são legítimos |

## Exemplo agnóstico

Pipeline de entrada de leitura, em pseudocódigo. A posição vira estado com covariância; leituras absurdas são rejeitadas pela inovação normalizada.

```
estrutura Leitura:
    lat, lon              # graus
    raio_m                # raio de exatidão informado (semântica: 68%)
    fonte                 # satelite | rede_sem_fio | torre | fusao | rede_ip
    sessao, seq           # ordem: sessão cresce a cada inicialização, seq cresce dentro dela (ver 19)
    t_medicao_ms          # relógio do dispositivo, como veio; nunca sobrescrito
    t_medicao_corr_ms     # corrigido na ingestão pelo desvio do lote (ver 19)
    t_recebido_ms         # relógio do servidor
    simulada              # marca do sistema operacional

constantes:
    RAIO_MAX_ACEITO_M  = 200      # por decisão, não global
    VEL_MAX_MS         = 70       # máximo físico do meio esperado
    LIMIAR_D2          = 11.6     # distância de Mahalanobis ao quadrado; cobre 99,7% com 2 eixos (9 cobriria 98,9%)
    LACUNA_MAX_S       = 120      # acima disso a predição não vale: reiniciar o filtro
    IDADE_MAX_MS       = 10_000

função validar(l, anterior):
    se l.raio_m <= 0 ou l.raio_m é nulo:         retornar REJEITAR("sem_raio")
    se não (-90 <= l.lat <= 90 e -180 <= l.lon <= 180): retornar REJEITAR("dominio")
    se l.lat == 0 e l.lon == 0:                  retornar REJEITAR("ponto_nulo")
    se l.fonte == rede_ip:                       retornar USAR_SO_PAIS
    # atrasada, repetida ou velha não é inválida: segue para o histórico, sem tocar no estado atual
    se anterior existe e (l.sessao, l.seq) <= (anterior.sessao, anterior.seq): retornar SO_HISTORICO
    se l.t_recebido_ms - l.t_medicao_corr_ms > IDADE_MAX_MS: retornar SO_HISTORICO
    retornar OK

função atualizar(estado, l):
    se estado vazio: retornar iniciar(l), OK
    dt = (l.t_medicao_corr_ms - estado.t_medicao_corr_ms) / 1000    # inclusive entre sessões
    se dt <= 0 ou dt > LACUNA_MAX_S: retornar iniciar(l), OK
    # predição com modelo de velocidade constante
    estado.x = F(dt) * estado.x
    estado.P = F(dt) * estado.P * transpor(F(dt)) + Q(dt)
    # medição com covariância derivada do raio informado
    z = projetar_para_plano_local(l.lat, l.lon)
    sigma = l.raio_m / 1.51                 # raio de 68% em 2 eixos = 1,51 desvio por eixo
    R = matriz_diagonal(sigma^2, sigma^2)
    inovacao = z - H * estado.x
    S = H * estado.P * transpor(H) + R
    d2 = transpor(inovacao) * inverter(S) * inovacao
    se d2 > LIMIAR_D2:
        estado.rejeicoes_seguidas += 1
        se estado.rejeicoes_seguidas >= 3:
            reiniciar(estado, z, R)     # salto real (túnel, teletransporte do receptor)
        retornar estado, REJEITAR("inovacao")
    K = estado.P * transpor(H) * inverter(S)
    estado.x = estado.x + K * inovacao
    estado.P = (I - K * H) * estado.P
    estado.rejeicoes_seguidas = 0
    retornar estado, OK

função pontuar_risco(l, contexto):
    r = 0
    se l.simulada:                                   r += 50
    se contexto.integridade_aparelho == falha:       r += 40
    se distancia(l, contexto.pais_por_rede_ip) > R_PAIS: r += 30
    se velocidade_implicita(l, contexto.anterior) > VEL_MAX_MS: r += 40
    se variancia_trilha(contexto.ultimas_10) < EPS:  r += 20   # trilha sem ruído
    retornar r         # >=70: revisão; >=100: bloquear
```

Regra de política de amostragem (adaptativa):

```
se estado.velocidade < 0.5 m/s por > 60 s: intervalo = 60 s, nível = equilibrado
senão se estado.velocidade < 3 m/s:         intervalo = 10 s, nível = equilibrado
senão:                                       intervalo = 2 s,  nível = alta
se app em segundo plano: intervalo = max(intervalo, 30 s), entrega em lote
```

## Referências

**Livros**
- Pratap Misra e Per Enge, *Global Positioning System: Signals, Measurements, and Performance*, cap. sobre erros de medição, multicaminho e desempenho do receptor (não aberto: citado por conhecimento consolidado). Embasa: fontes de erro (multicaminho, atmosfera, geometria dos satélites) e dependência da exatidão do ambiente, confirmada pela página oficial de exatidão do sistema abaixo.
- Sebastian Thrun, Wolfram Burgard e Dieter Fox, *Probabilistic Robotics*, cap. 3 "Gaussian Filters" (não aberto: citado por conhecimento consolidado; a ficha do livro foi aberta apenas pela descrição da editora em https://www.google.com/books/feeds/volumes?q=isbn:9780262201629). Embasa: filtro de Kalman com predição e correção, pressupostos de linearidade e ruído gaussiano, extensão por linearização, confirmado nos pontos gerais por resumo de cursos citado na busca.

**Artigos/papers**
- James Saxon e Nick Feamster, *GPS-Based Geolocation of Consumer IP Addresses* (2021) — https://arxiv.org/abs/2105.13389 — embasa: bases de endereços são mais exatas em rede fixa que em móvel; erro mediano melhor que 3 km só em certos contextos; versões pagas pouco melhores que gratuitas; cautela em cidades densas.
- R. E. Kalman, *A New Approach to Linear Filtering and Prediction Problems* (1960) (não aberto: citado por conhecimento consolidado). Embasa: formulação original do estimador recursivo de estado linear com ruído gaussiano.
- Krista Merry e Pete Bettinger, *Smartphone GPS accuracy study in an urban environment* (2019) (não aberto no texto integral: dados conferidos apenas por resumo de busca, sem URL aberta). Embasa: erro horizontal médio de 7 a 13 m em ambiente urbano com reflexão, correlação do erro com prédios próximos e efeito não mensurável de folhagem e uso de rede sem fio.

**Blogs**
- Ipregistry, *Mobile IP Geolocation Really Is Worse: What CGNAT Does to Location Data in Africa and Asia* — https://ipregistry.co/blog/mobile-ip-geolocation-cgnat — embasa: erro mediano de 179 a 207 km em rede móvel contra 3 a 16 km em banda larga fixa; mecanismo da tradução de endereços compartilhada; decidir por país, não por cidade; tratar o tamanho do bloco como limite de exatidão.

**Sites/guias de referência**
- GPS.gov, *GPS Accuracy* (arquivo) — https://archive.gps.gov/systems/gps/performance/accuracy/ — embasa: celulares com céu aberto na faixa de 4,9 m de raio; piora junto a prédios, pontes e árvores; lista de fatores de degradação (geometria, bloqueio, atmosfera, interior, multicaminho); compromisso de erro de distância de sinal no espaço com 95%; dupla frequência e aumentação.
- W3C, *Geolocation API* — https://www.w3.org/TR/geolocation/ — embasa: exatidão ao nível de confiança de 68%; opções de alta exatidão, tempo-limite e idade máxima de cache; atualizações só com documento visível; consentimento expresso, minimização e descarte; seção de emulação para testes.
- Android Developers, *Location and battery* — https://developer.android.com/develop/sensors-and-location/location/battery — embasa: relação entre exatidão, frequência e latência com bateria; níveis de prioridade; limites de segundo plano; entrega em lote; fusão de satélite, rede sem fio, torre e sensores.
- Android Developers, *Request location permissions* — https://developer.android.com/about/versions/12/approximate-location — embasa: foreground versus background, preciso (cerca de 50 m) versus aproximado (cerca de 3 km²), o modo aproximado vale também em segundo plano, o aplicativo deve funcionar com aproximado.
- Android Developers, *Request background location* — https://developer.android.com/develop/sensors-and-location/location/permissions/background — embasa: escolha do usuário por localização aproximada vale para segundo plano; recusa não deve impedir o uso; lembrete do sistema.
- Android Developers, *Location (reference)* — https://developer.android.com/reference/android/location/Location — embasa: raio no percentil 68; marca de localização simulada e recomendação de rejeitá-la só quando essencial; relógio monotônico contado desde a inicialização do aparelho; sinais opcionais (velocidade, direção) com sua exatidão.
- MaxMind, *IP geolocation accuracy* — https://www.maxmind.com/en/geoip/ip-geolocation-accuracy — embasa: raio de exatidão como área provável, exatidão de cidade de 20% a 75%, e que VPN e proxy resolvem para o servidor intermediário.
- Apple Developer, documentação de Core Location, `horizontalAccuracy` — https://developer.apple.com/documentation/corelocation/cllocation/horizontalaccuracy (página aberta mas sem conteúdo renderizado: definição de raio e valor negativo como inválido citada por conhecimento consolidado).
