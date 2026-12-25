---
assunto: geoespacial-e-localizacao
topico: casamento-de-trajetoria-com-o-mapa
resumo: "Como transformar uma sequência ruidosa de posições nas vias realmente percorridas (modelo oculto de Markov, lote e tempo real, amostragem esparsa) e derivar distância percorrida defensável."
quando_ler: "ao precisar associar rastros de posição a vias, calcular distância percorrida a partir de rastros, ou projetar casamento com o mapa em lote ou em tempo real"
relacionados: [geoespacial-e-localizacao/14-grafos-viarios-e-calculo-de-rotas, geoespacial-e-localizacao/17-fontes-de-posicao-e-exatidao, geoespacial-e-localizacao/19-rastreamento-em-tempo-real-e-ingestao-de-posicoes, geoespacial-e-localizacao/20-armazenamento-e-analise-de-trajetorias, geoespacial-e-localizacao/08-consultas-de-proximidade-e-vizinhos-mais-proximos, geoespacial-e-localizacao/04-distancia-e-geometria-na-esfera-e-no-plano, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores]
---
# Casamento de trajetória com o mapa

## Conceitos

**Casamento com o mapa** (map matching) associa uma sequência temporal de posições medidas z1..zn às vias (arestas do grafo viário) que o objeto realmente percorreu, devolvendo uma rota conectada. A saída correta é uma **sequência de arestas conexas**, não uma lista de pontos "colados" na via. A posição exata sobre a via é inobservável; só o caminho percorrido é recuperável com confiança.

Por que existe: a posição medida tem erro (ver [fontes de posição e exatidão](./17-fontes-de-posicao-e-exatidao.md), que cobre a origem do erro e a filtragem) e a amostragem é discreta. Sem o grafo, o rastro é uma nuvem de pontos; com o grafo, vira um trajeto com semântica (via, sentido, classe, limite de velocidade) e uma distância confiável.

**Abordagens, da mais simples à mais robusta**

- **Ponto a ponto geométrico**: cada ponto vai para a via candidata mais próxima. Ignora conectividade e histórico. Produz saltos entre vias não conectadas, troca de via em cruzamentos e em vias paralelas, e trajetos fisicamente impossíveis.
- **Incremental (com memória curta)**: decide ponto a ponto, mas pondera proximidade, direção e conectividade com a decisão anterior. Não corrige decisões passadas; um erro em cruzamento persiste.
- **Global (caminho ótimo sobre toda a sequência)**: monta um **grafo de candidatos** (por ponto, as vias dentro de um raio) e escolhe o caminho de maior verossimilhança total. A variante dominante é o **modelo oculto de Markov (HMM)** decodificado por programação dinâmica (Viterbi). Uma variante alternativa (ST-Matching) combina análise espacial e temporal/de velocidade no grafo de candidatos, especificamente para amostragem esparsa.

**Modelo HMM (formulação dominante)**

- **Estados**: pares (ponto no tempo t, via candidata r_i). Candidatas são as vias a até um raio R do ponto medido (ordem de centenas de metros).
- **Observação**: a posição medida z_t.
- **Probabilidade de emissão** p(z_t | r_i): decresce com a distância d entre z_t e o ponto mais próximo x_{t,i} sobre a via. Modelo usual: gaussiana de média zero, `p = (1 / (sqrt(2π)·σ)) · exp(-0.5 · (d/σ)²)`, com σ o desvio-padrão do erro de medição.
- **Probabilidade de transição** p(r_i em t → r_j em t+1): baseada na **diferença absoluta entre a distância em linha reta (círculo máximo) entre z_t e z_{t+1} e a distância de rota (pelo grafo) entre x_{t,i} e x_{t+1,j}**. Modelo usual: exponencial, `p = (1/β) · exp(-Δ/β)`, com `Δ = |dist_reta(z_t, z_{t+1}) − dist_rota(x_{t,i}, x_{t+1,j})|`. Rota correta tem comprimento próximo ao da reta entre as medições; rotas erradas (desvios, voltas em quarteirão, saltos para via paralela) têm diferença grande e probabilidade baixa.
- **Decodificação**: Viterbi maximiza o produto das emissões e transições ao longo da sequência. Custo: O(n · k²) transições, cada uma exigindo uma consulta de caminho mínimo entre candidatos (k candidatos por ponto). O custo dominante é o roteamento, não o Viterbi.
- **Parâmetros σ e β** representam o equilíbrio entre confiar na medição (σ pequeno) e tolerar rotas indiretas (β grande). Podem ser estimados dos dados: σ por estimador robusto (1,4826 × mediana das distâncias ponto-via de casamentos corretos) e β por mediana das diferenças dividida por ln 2.

**Lote versus tempo real**: lote vê a sequência inteira antes de decidir (máxima exatidão). Tempo real precisa emitir decisões antes de ver o futuro; a decisão sobre o ponto t só se estabiliza quando chegam pontos posteriores. Isso cria o compromisso **atraso × exatidão**.

**Distância percorrida** é o somatório dos comprimentos das arestas (e frações de aresta no início e no fim) da rota casada, não a soma de segmentos entre pontos crus. Pontos crus **superestimam** (ruído em zigue-zague, parado com deriva) ou **subestimam** (amostragem esparsa corta curvas).

## Regras

1. **DEVE** tratar a saída como rota conexa de arestas, com ponto de entrada e de saída em cada aresta. Porque: sem conectividade o resultado pode conter trajetos impossíveis e a distância perde sentido.
2. **DEVE** preferir casamento global (HMM ou equivalente) a "via mais próxima por ponto" sempre que a distância, a via ou a sequência de vias forem usadas para decisão, cobrança ou auditoria. Porque: a via mais próxima erra em cruzamentos, vias paralelas, viadutos e elevadas, e gera saltos entre vias desconectadas.
3. **DEVE** limitar candidatos por raio e por quantidade máxima por ponto, usando índice espacial ([árvores](./06-indexacao-espacial-por-arvores.md) e [vizinhos mais próximos](./08-consultas-de-proximidade-e-vizinhos-mais-proximos.md)). Porque: o custo cresce com o quadrado de candidatos por passo e o roteamento entre eles domina o tempo.
4. **DEVE** definir o raio de busca e σ a partir da exatidão informada pela fonte de posição e da qualidade real observada, não de constantes copiadas. Porque: σ pequeno demais descarta o casamento correto; grande demais deixa o modelo indeciso entre vias próximas.
5. **DEVE** limitar a busca de rota entre candidatos (distância máxima, teto de velocidade plausível, diferença máxima em relação à reta) e atribuir probabilidade zero ao que violar. Porque: sem teto, o roteamento entre candidatos distantes explode e rotas absurdas competem.
6. **DEVE** tratar quebras (nenhuma transição possível entre t e t+1) explicitamente: remover pontos vizinhos problemáticos para tentar reconectar e, se persistir, dividir o rastro em trechos casados separadamente. Porque: o HMM puro sempre acha um caminho, mas o HMM com podas pode não achar nenhum, e uma falha silenciosa gera distância errada.
7. **DEVE** tratar lacuna longa de tempo ou de distância como ruptura do trecho, e não interpolar uma rota pelo "caminho mais provável" como se fosse medida, a menos que a regra de negócio permita e a parcela seja marcada como inferida. Porque: túnel, perda de sinal e desligamento não são deslocamento observado.
8. **DEVE** calcular distância percorrida sobre a geometria das arestas casadas (fração inicial + arestas inteiras + fração final), com a mesma métrica de distância do grafo ([distância no plano e na esfera](./04-distancia-e-geometria-na-esfera-e-no-plano.md)). Porque: é a única forma reprodutível e independente do ruído dos pontos.
9. **DEVE** persistir, junto da distância, a versão do mapa, a versão do algoritmo e dos parâmetros, e as medidas de qualidade do casamento. Porque: sem isso a distância não é reproduzível nem auditável.
10. **DEVE** versionar e fixar o grafo usado para casar quando a distância tiver efeito financeiro ou contratual. Porque: mudança de mapa altera comprimento e geometria e pode reescrever resultados passados.
11. **DEVERIA** pré-processar: descartar pontos a menos de ~2σ do último ponto retido (parado ou com deriva) e descartar saltos fisicamente impossíveis. Porque: pontos parados geram vai-e-volta no grafo e inflam a distância.
12. **DEVERIA** usar o intervalo de tempo entre amostras para ponderar a transição ou para validar velocidade implícita (distância de rota / Δt contra a velocidade máxima da via). Porque: com amostragem esparsa a diferença de distâncias sozinha discrimina pouco e o tempo elimina rotas inviáveis.
13. **DEVERIA** expor confiança por trecho (e por ponto) e marcar pontos não casados (outliers), em vez de forçar um casamento. Porque: o consumidor decide o que fazer com trechos duvidosos; forçar esconde o erro.
14. **DEVERIA** usar, em tempo real, decodificação incremental com atraso limitado (janela deslizante ou decisão por convergência) e emitir primeiro uma posição provisória, depois a confirmada. Porque: esperar o fim da viagem inviabiliza uso em tela e alerta; emitir sem lookahead degrada a exatidão.
15. **DEVERIA** reutilizar caminhos mínimos entre candidatos vizinhos (cache de roteamento por par de arestas, roteamento de uma origem para vários destinos). Porque: cada passo repete consultas quase idênticas.
16. **DEVERIA** avaliar com rastros de verdade conhecida (rota anotada) e com degradação sintética (subamostragem e ruído adicionados). Porque: a sensibilidade a amostragem e ruído é o que decide a configuração em produção.
17. **EVITAR** somar distância reta entre pontos casados ou crus para obter quilometragem. Porque: o ruído infla trajetos parados e a esparsidade corta curvas; ambos os erros são sistemáticos e viesados.
18. **EVITAR** usar direção (rumo) calculada entre pontos como evidência com amostragem esparsa. Porque: o rumo entre pontos distantes no tempo é impreciso e pode contradizer o rumo real na via.
19. **EVITAR** reprocessar o rastro inteiro a cada novo ponto em tempo real. Porque: o custo vira quadrático na duração da viagem; mantenha o estado do decodificador e processe só o novo passo.
20. **EVITAR** tratar o resultado do casamento como verdade absoluta quando o mapa está incompleto (via nova, estacionamento, propriedade privada). Porque: o modelo só conhece as vias do grafo e vai forçar o ponto na via errada mais próxima.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Distância, via ou sequência de vias entram em cobrança, auditoria ou regra de negócio | Casamento global (HMM) em lote sobre o rastro completo; distância pela rota casada | Aproximação incremental basta para visualização leve |
| Amostragem densa (intervalo de poucos segundos) | Pré-filtrar pontos parados; HMM com σ pelo erro da fonte | Tratar como esparsa (linha abaixo) |
| Amostragem esparsa (dezenas de segundos a minutos) | Usar transição por distância de rota e validação por velocidade; aumentar raio e β; considerar variante com termo temporal | Se a esparsidade impedir decidir, marcar o trecho como incerto |
| Necessidade de resposta durante a viagem | Decodificação incremental com atraso limitado; saída provisória + confirmada | Lote ao fim da viagem se não houver exigência de tempo real |
| Atraso aceitável é fixo e curto | Janela deslizante de tamanho fixo (N pontos de lookahead) | Se o atraso pode variar conforme a ambiguidade, decisão por convergência (emite quando todos os caminhos sobreviventes concordam) |
| Ponto sem candidata no raio | Marcar como não casado e tratar como lacuna ou como via ausente no mapa | Aumentar raio só se houver motivo (erro conhecido alto) |
| Quebra do HMM (nenhuma transição viável) | Remover pontos vizinhos e tentar reconectar; se falhar, dividir em trechos | Descartar o trecho e registrar |
| Túnel ou perda de sinal com entrada e saída identificáveis | Se a regra permitir, inferir rota entre os dois casamentos e rotular como inferida | Manter ruptura e não contar distância |
| Vias paralelas ou viaduto/elevada | Usar rumo (se amostragem densa), velocidade implícita e coerência de transição; confiança baixa quando ambíguo | Aceitar ambiguidade e marcar |
| Mapa mudou depois do casamento | Reprocessar com o mapa novo apenas se a regra de negócio permitir; preservar o resultado anterior com versão | Fixar a versão do mapa por viagem |

> Nota (posição minoritária): parte da literatura usa a diferença de **tempo** (tempo de rota esperado × intervalo medido) na transição, em vez de distância. A posição dominante prefere distância porque tempo depende de trânsito e de como o roteador penaliza curvas e paradas. Abordagens temporais ajudam quando a velocidade é informativa e a amostragem é muito esparsa.

> Nota (posição minoritária): a emissão gaussiana pura não é universalmente aceita (o erro real de posição tem cauda pesada). Algumas implementações usam distribuições de cauda pesada ou adicionam termo de rumo. O modelo gaussiano continua o padrão por ser robusto na prática.

## Checklist

**Ao planejar**
- [ ] Definido o uso do resultado (visual, estatístico, cobrança, auditoria) e, portanto, o rigor exigido.
- [ ] Definido lote, tempo real ou ambos, e o atraso máximo aceito em tempo real.
- [ ] Conhecida a taxa de amostragem típica e a pior (percentis) e o erro típico por fonte de posição.
- [ ] Escolhido o grafo viário e a política de versão do mapa (um mapa por viagem, fixo).
- [ ] Definidos raio de busca, máximo de candidatos por ponto e σ/β iniciais com plano de calibração.
- [ ] Definidas as regras de quebra, lacuna, túnel e o rótulo de trecho inferido.
- [ ] Definidas as métricas de qualidade e os limiares para marcar um trecho como duvidoso.
- [ ] Definido o que se persiste: rota casada, distância, confiança, versões de mapa, algoritmo e parâmetros.
- [ ] Reservado um conjunto de rastros anotados para avaliação (inclusive com degradação sintética).

**Ao revisar**
- [ ] A distância sai da rota casada, não da soma de segmentos entre pontos crus.
- [ ] Há pré-processamento de pontos parados e saltos impossíveis.
- [ ] Quebras e lacunas não são preenchidas silenciosamente.
- [ ] Pontos não casados e trechos inferidos aparecem explicitamente no resultado.
- [ ] Tempo real não reprocessa o rastro inteiro por ponto e tem atraso medido.
- [ ] Parâmetros e versão do mapa estão gravados com cada resultado.
- [ ] Há teste com vias paralelas, cruzamentos, retorno em U, túnel e amostragem esparsa.
- [ ] A avaliação reporta erro por rota e por distância, não só proporção de arestas corretas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Trajeto casado "salta" entre vias não conectadas ou atravessa quarteirões | Trocar via-mais-próxima por casamento global com transição baseada em rota |
| Distância cobrada difere sistematicamente da odometria do veículo | Calcular sobre arestas casadas; checar pontos parados e lacunas |
| Veículo parado no semáforo gera quilômetros | Descartar pontos a menos de ~2σ do último retido; ou colapsar paradas antes do casamento |
| Trajeto alterna entre duas vias paralelas | Aumentar peso de coerência de transição, usar velocidade implícita, marcar confiança baixa |
| Rastro curto some ou sai "NoMatch" | Verificar raio, σ e mapa; permitir ponto não casado em vez de falhar o rastro inteiro |
| Tempo real com atraso crescente em viagens longas | Decodificação incremental com estado persistente e janela limitada |
| Posição na tela "pula para trás" quando chega ponto novo | Separar saída provisória de confirmada; só confirmar após lookahead ou convergência |
| Resultado diferente a cada reprocessamento | Fixar versão de mapa e de parâmetros; tornar o desempate determinístico |
| Distância inclui túnel como se fosse medida | Rotular trecho inferido e aplicar a política contratual (contar ou não) |
| Parâmetros copiados de artigo sem calibração local | Estimar σ e β com rastros locais anotados; revisar por região e por fonte |
| Casamento com mapa antigo quebra em obras e vias novas | Medir taxa de pontos não casados por região e sinalizar o mapa para atualização |
| Qualidade medida só por "% de pontos casados" | Medir erro de rota e de distância contra verdade anotada |

## Exemplo agnóstico

Casamento em lote (HMM + Viterbi), pseudocódigo:

```
função casar(pontos, grafo, sigma, beta, raio, teto_extra_rota):
    pontos = filtrar(pontos, min_dist = 2*sigma, vel_max)
    camadas = []
    para cada ponto z em pontos:
        cands = vias_no_raio(grafo, z, raio)            // consulta espacial, k máx
        para cada c em cands:
            c.proj = ponto_mais_proximo_na_via(c.via, z)
            c.log_emissao = -0.5 * (dist(z, c.proj) / sigma)^2     // constante omitida
        camadas.adicionar(cands)

    para t de 0 até n-2:
        reta = dist_reta(pontos[t], pontos[t+1])
        para cada c1 em camadas[t]:
            para cada c2 em camadas[t+1]:
                rota = caminho_minimo(grafo, c1.proj, c2.proj, limite = reta + teto_extra_rota)
                se rota inexistente ou velocidade_implicita(rota, dt) > vel_max:
                    log_trans = -INF
                senão:
                    log_trans = -abs(reta - rota.comprimento) / beta

    // Viterbi
    score[0][c] = c.log_emissao
    para t de 1 até n-1:
        score[t][c2] = max sobre c1 (score[t-1][c1] + log_trans(c1,c2)) + c2.log_emissao
        ant[t][c2]   = argmax correspondente
        se todos score[t] == -INF:                   // quebra
            tratar_quebra(t)                         // remover vizinhos / dividir trecho
    caminho = retroceder(ant)

    arestas = concatenar(rota(c_t, c_t+1) para t consecutivos)
    distancia = comprimento_fracionado(arestas, c_0.proj, c_n.proj)
    devolver {arestas, distancia, confianca, pontos_nao_casados, versoes}
```

Tempo real com atraso limitado (esboço):

```
estado: camada atual de scores e ponteiros, fila de camadas não confirmadas
ao receber ponto z:
    construir camada, estender Viterbi um passo
    emitir posição provisória = melhor estado atual
    se todos os caminhos sobreviventes convergem para o mesmo estado em t0:
        confirmar tudo até t0; descartar ponteiros anteriores
    senão se fila.tamanho > N_max ou atraso > D_max:
        confirmar até t - N_lookahead pelo melhor caminho atual   // aceita erro limitado
```

Distância defensável: `distancia = (1 − frac_entrada) · comp(aresta_inicial) + Σ comp(arestas internas) + frac_saida · comp(aresta_final)`; se entrada e saída estão na mesma aresta, sem arestas internas, `distancia = (frac_saida − frac_entrada) · comp(aresta)`. Some um relatório de trechos: casados, inferidos, não casados e rupturas.

Avaliação de qualidade (rastro com verdade conhecida):
- **Erro de rota**: (comprimento incorreto adicionado + comprimento omitido) / comprimento verdadeiro.
- **Erro de distância**: |distância calculada − distância verdadeira| / distância verdadeira.
- Por faixa de amostragem e de ruído; reportar percentis, não só a média.

## Referências

**Livros**
- Yu Zheng e Xiaofang Zhou (eds.), *Computing with Spatial Trajectories* (Springer, 2011), capítulos sobre pré-processamento e casamento de trajetórias (capítulo exato não verificado) — https://www.google.com/books/feeds/volumes?q=isbn:9781461416289 (aberto: apenas metadados e descrição; sem acesso ao texto; "não aberto: citado por conhecimento consolidado") — embasa: panorama de pré-processamento e casamento de trajetórias com o mapa; regras confirmadas pelas fontes abertas abaixo (Newson e Krumm; Lou e outros).

**Artigos/papers**
- Paul Newson e John Krumm, *Hidden Markov Map Matching Through Noise and Sparseness* (ACM SIGSPATIAL GIS, 2009) — https://www.microsoft.com/en-us/research/publication/hidden-markov-map-matching-noise-sparseness/ e texto integral em https://www.microsoft.com/en-us/research/wp-content/uploads/2016/12/map-matching-ACM-GIS-camera-ready.pdf — embasa: formulação HMM, emissão gaussiana, transição exponencial sobre diferença de distâncias, estimadores de σ e β, raio de candidatos, preprocessamento por 2σ, quebras e reparo, limites de velocidade e de rota, degradação por amostragem e ruído.
- Yin Lou e outros, *Map-Matching for Low-Sampling-Rate GPS Trajectories* (ACM SIGSPATIAL GIS, 2009) — https://www.microsoft.com/en-us/research/publication/map-matching-for-low-sampling-rate-gps-trajectories/ — embasa: casamento global com termos espacial e temporal para amostragem esparsa (2 a 5 minutos), grafo de candidatos e vantagem sobre incremental.
- Guanfeng Wang e Roger Zimmermann, *Eddy: An Error-bounded Delay-bounded Real-time Map Matching Algorithm Using HMM and Online Viterbi Decoder* (ACM SIGSPATIAL GIS, 2014) — https://ad-research.cs.uni-freiburg.de/proceedings/SIGSPATIAL%202014/paper_full_wang.pdf — embasa: casamento em tempo real, janela fixa, decisão por convergência de estado, compromisso atraso × exatidão, decodificação com atraso limitado.

**Blogs**
- (nenhum utilizado)

**Sites/guias de referência**
- Project OSRM, documentação da API, serviço de casamento — https://project-osrm.org/docs/v5.24.0/api/#match-service — embasa: raios por ponto como desvio-padrão, timestamps monotônicos, divisão por lacunas, pontos outlier nulos, confiança por trecho, número de alternativas para casamento incremental.
- GraphHopper, repositório de map matching — https://github.com/graphhopper/map-matching — embasa: implementação por candidatos em raio, Viterbi, distância ponto-candidato e distância de rota entre candidatos (segue Newson e Krumm).
