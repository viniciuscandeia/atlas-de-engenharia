---
assunto: geoespacial-e-localizacao
topico: cercas-geograficas
resumo: "Áreas de interesse (círculo, polígono, corredor) e detecção de entrada, saída e permanência: índice por células, avaliação no dispositivo ou no servidor, supressão de oscilação, estado por objeto e cerca, eventos atrasados e versionamento das cercas."
quando_ler: "ao projetar detecção de entrada e saída de áreas, zonas de atendimento, preço ou restrição, ao testar posições contra muitas cercas em escala, ou ao investigar eventos falsos, duplicados ou perdidos"
relacionados: [geoespacial-e-localizacao/05-predicados-e-operacoes-espaciais, geoespacial-e-localizacao/06-indexacao-espacial-por-arvores, geoespacial-e-localizacao/07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco, geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial, geoespacial-e-localizacao/17-fontes-de-posicao-e-exatidao, geoespacial-e-localizacao/19-rastreamento-em-tempo-real-e-ingestao-de-posicoes, geoespacial-e-localizacao/24-privacidade-de-dados-de-localizacao, geoespacial-e-localizacao/03-sistemas-de-referencia-de-coordenadas-e-projecoes, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais, mensageria-e-processamento-assincrono, sistemas-distribuidos-e-consistencia, tempo-dinheiro-e-identificadores, componentes-comuns-de-produto, engenharia-de-dados-e-analitica]
---
# Cercas geográficas

## Conceitos

**Cerca geográfica** é uma região registrada (círculo, polígono ou **corredor**: faixa de largura fixa ao redor de uma polilinha, como a rota planejada) contra a qual posições de objetos móveis são avaliadas. Há dois usos distintos que não devem ser misturados:

- **Consulta pontual de pertinência**: "este ponto está em quais cercas agora?". Sem memória, sem histerese. Serve para zona de atendimento, zona de preço e zona de restrição na hora de cotar, aceitar ou bloquear.
- **Monitoramento por transição**: "este objeto entrou, saiu ou permaneceu?". Tem **estado por par (objeto, cerca)** e produz eventos. Serve para alertas, gatilhos de fluxo e auditoria de rota.

Evento não é propriedade de uma posição; é **mudança de estado confirmada** entre posições sucessivas do mesmo objeto. Três eventos: **entrada**, **saída** e **permanência** (o objeto ficou dentro por pelo menos um tempo mínimo). Estado do par: `FORA`, `DENTRO` ou `DESCONHECIDO` (início, lacuna longa, cerca recém-criada).

### Por que não basta "ponto em polígono"

Posição é uma estimativa com erro (ver [17](./17-fontes-de-posicao-e-exatidao.md)). Um objeto parado perto da borda produz amostras ora dentro, ora fora; testar cada amostra isoladamente gera pares de entrada/saída falsos. O problema se divide em três camadas:

1. **Pertinência rápida** (escala): decidir quais cercas contêm o ponto sem varrer todas.
2. **Estabilização** (qualidade): transformar pertinência ruidosa em transições confiáveis.
3. **Ciclo de vida** (correção): manter o estado correto com dados atrasados, fora de ordem, cercas editadas e reinícios.

O teste geométrico em si (ponto em polígono, borda inclusa ou não) está em [05](./05-predicados-e-operacoes-espaciais.md). Este tópico trata do que acontece em volta dele.

### Índice de cercas por células (pré-indexação)

A forma mais barata de testar um ponto contra milhares de cercas é inverter o problema: **cobrir cada cerca com células de uma grade hierárquica** (ver [07](./07-grades-hierarquicas-e-curvas-de-preenchimento-de-espaco.md)) e guardar, por célula, a lista de cercas que a tocam. Cada célula de cobertura é de um de dois tipos:

- **Célula interior**: totalmente dentro da cerca. Ponto nela é acerto garantido, sem teste geométrico.
- **Célula de fronteira**: cruza a borda. Ponto nela é **candidato** e exige teste exato (ou aceitação aproximada com erro limitado).

Consulta: converter o ponto na célula mais fina, procurar a célula e seus ancestrais no índice (busca por prefixo do identificador), unir as listas e refinar só os candidatos. O custo depende do nível da grade, não do número de cercas. O refinamento pode ser eliminado: subdividindo as células de fronteira até que a diagonal da maior célula seja menor que o erro tolerado, todo acerto vira "verdadeiro dentro da precisão garantida", ao preço de mais memória. Árvores espaciais sobre caixas envolventes (ver [06](./06-indexacao-espacial-por-arvores.md)) com teste exato dos candidatos são a alternativa clássica: custo por consulta maior, índice menor, sem parâmetro de precisão.

Limitar o número de células por cobertura controla memória, mas cobertura com poucas células desperdiça área: o caso de pior ocorrência perto de quinas da grade chega a áreas muitas vezes maiores que a cerca. Fundir células irmãs reduz contagem sem mudar a área coberta.

### Hierarquia e sobreposição

Cercas se sobrepõem (zona de preço dentro de zona de atendimento dentro de cidade). A consulta devolve **um conjunto**, não uma cerca. Uma hierarquia de dois níveis (primeiro as cercas grandes, depois só as filhas da cerca grande que casou) reduz o universo de varredura de dezenas de milhares para centenas e dispensa índice sofisticado quando o negócio é organizado por região.

### Avaliação no dispositivo versus no servidor

| Aspecto | No dispositivo (monitoramento do sistema operacional) | No servidor |
|---|---|---|
| Formato de cerca | Quase sempre só círculo | Qualquer geometria, corredores |
| Quantidade | Limite pequeno por aplicação (da ordem de dezenas a uma centena, varia por plataforma) | Milhares a milhões |
| Raio útil | Mínimo recomendado de 100 a 150 m | Ditado pela exatidão da posição, pode ser bem menor |
| Latência | Minutos (média de 2 a 3 min com restrições de segundo plano; até 6 min com aparelho parado) | Segundos, dominada por envio e ingestão |
| Consumo | Muito baixo (usa posição por rede e hardware dedicado) | Exige enviar posições: bateria, dados, privacidade |
| Persistência | Perde registro em reinício, reinstalação ou limpeza de dados; exige recadastrar | Sob controle total |
| Auditoria | Evento sem a posição que o causou | Posição, versão da cerca e decisão registradas |

## Regras

1. **DEVE** gerar eventos a partir de **transições de estado por par (objeto, cerca)**, nunca de "ponto atual está dentro". Porque: pertinência por amostra produz um evento por oscilação.
2. **DEVE** separar consulta pontual (sem estado) de monitoramento (com estado). Porque: zona de preço e de atendimento não precisam de histerese e não devem herdar o atraso dela.
3. **DEVE** pré-indexar as cercas (cobertura por células ou árvore de caixas) e nunca varrer todas por posição. Porque: custo por posição deve independer do total de cercas.
4. **DEVE** tratar célula interior como acerto direto e célula de fronteira como candidata a teste exato, ou refinar a fronteira até a precisão exigida. Porque: a maioria dos pontos cai em área interior ou fora de qualquer cobertura e não paga teste geométrico.
5. **DEVE** escolher a precisão do índice (ou o erro de aproximação) bem abaixo da margem de histerese. Porque: erro de aproximação do índice somado ao ruído da posição reabre a oscilação que a histerese fecha.
6. **DEVE** aplicar histerese: critério de entrada e de saída diferentes (margem assimétrica) em torno da borda. Porque: a mesma fronteira não pode ser limiar de entrada e de saída ao mesmo tempo.
7. **DEVE** dimensionar a margem com a exatidão informada pela amostra, com piso fixo: `margem = max(piso, k × exatidão)`. Porque: o erro real varia com ambiente; um valor fixo ou erra para cima (lento) ou para baixo (oscila). Trate `k` como ponto de partida a calibrar com dados reais, não como constante universal. Limite a margem de entrada a uma fração do raio inscrito da cerca (por exemplo, 1/3): amostra que exija margem maior é **inconclusiva** para aquela cerca, mantém o estado e soma em métrica, senão a cerca pequena nunca dispara e ninguém percebe.
8. **DEVE** descartar para fins de transição amostras com exatidão pior que um teto (por exemplo, maior que o raio da cerca ou que um limite absoluto), mantendo-as só para trilha. Porque: exatidão informada é otimista (costuma valer para céu aberto e confiança de 95%) e amostras muito ruins criam eventos falsos.
9. **DEVERIA** exigir tempo mínimo de permanência dentro antes de confirmar entrada e tempo mínimo fora antes de confirmar saída, com temporizador que confirme sem depender de nova amostra. Porque: filtra travessias e oscilações curtas; é debounce por estado.
10. **DEVE** guardar, no evento confirmado, o instante da **primeira amostra** que sustentou a transição, além do instante da confirmação. Porque: a latência do debounce não pode apagar quando a mudança de fato ocorreu.
11. **DEVE** ordenar a avaliação por objeto por **(sessão, sequência)** da leitura (ver [19](./19-rastreamento-em-tempo-real-e-ingestao-de-posicoes.md)), não pela chegada, e medir durações pelo tempo de medição corrigido; posição mais antiga que a última aplicada não altera o estado (fica na trilha, ou é reprocessada a partir do registro). Porque: posição atrasada aplicada por último inverte o estado.
12. **DEVE** particionar o processamento por identificador do objeto. Porque: a ordem que importa é por objeto; o estado de um objeto fica em um único trabalhador sem lock distribuído (ver [mensageria](../mensageria-e-processamento-assincrono/)).
13. **DEVE** tornar a emissão de evento idempotente com chave determinística (objeto, cerca, número de sequência da transição). Porque: reentrega e reprocessamento são normais; consumidores não podem ver eventos duplicados.
14. **DEVE** definir o estado `DESCONHECIDO` e a política de estado inicial (emitir entrada inicial, ou só registrar o estado sem evento). Porque: cerca nova e primeira posição de um objeto não são transições.
15. **DEVE** tratar lacuna longa entre amostras (maior que um limite) como perda de continuidade: voltar a `DESCONHECIDO`, reavaliar com a nova posição e marcar o evento resultante como **inferido**. Porque: não se sabe o que ocorreu na lacuna; afirmar permanência sem dados é inventar.
16. **DEVERIA** testar o **segmento** entre duas posições consecutivas contra cercas pequenas quando velocidade × intervalo de amostragem excede a largura da cerca. Porque: passagem relâmpago entre duas amostras nunca é vista por teste de ponto.
17. **DEVE** versionar cercas de forma imutável (identificador estável + número de versão + vigência) e guardar no estado e no evento a versão avaliada. Porque: sem versão não se explica nem reproduz uma decisão passada.
18. **DEVE** trocar o índice de forma atômica: construir a nova versão ao lado e substituir o ponteiro, sem editar o índice em uso. Porque: consultas concorrentes nunca podem ver índice meio atualizado.
19. **DEVE** definir, por tipo de cerca, a política para objetos dentro quando ela é editada ou removida (ver Decisões), e aplicá-la como comando na partição de cada objeto, nunca emitindo evento de fora dela. Porque: o silêncio padrão deixa estado órfão e consumidores achando que o objeto continua dentro.
20. **DEVE** definir regra de desempate determinística para cercas sobrepostas usadas como zona (prioridade explícita, depois a mais específica, depois identificador). Porque: duas zonas de preço para o mesmo ponto não pode ser resolvido por ordem de leitura.
21. **DEVE**, para zona de preço ou restrição, gravar na transação o identificador e a versão da cerca decididos. Porque: a cotação precisa ser reproduzível mesmo depois de edição da zona.
22. **DEVE**, no modelo híbrido, tratar o servidor como fonte de verdade e o evento do dispositivo como dica a confirmar. Porque: o dispositivo perde registro, atrasa e não explica a decisão.
23. **DEVERIA**, quando o dispositivo limita a quantidade de cercas, registrar nele apenas as mais próximas (janela de cercas ativas que rola com a posição) e recadastrar após reinício, reinstalação e falha de disponibilidade. Porque: o limite local é rígido e o registro some em vários eventos do sistema.
24. **DEVE** medir distâncias e larguras de corredor em unidade métrica (projeção local ou cálculo geodésico), nunca em graus (ver [03](./03-sistemas-de-referencia-de-coordenadas-e-projecoes.md)). Porque: margem e raio em graus variam com a latitude.
25. **EVITAR** raio menor que a incerteza típica da posição. Porque: o sinal dentro/fora passa a ser dominado por ruído; sem exatidão melhor, aumente a cerca. O limite inclui a margem: entrada só é observável com folga quando o raio inscrito passa de cerca de 3 vezes a margem típica; avise no cadastro quando não passar.
26. **EVITAR** testar todas as cercas de todos os clientes em cada posição sem atalho de "mesma célula". Porque: objetos parados ou em interior grande não mudam de estado; ver Exemplo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A pergunta é "em que zona está este ponto agora" (atendimento, preço, restrição) | Consulta pontual indexada, sem estado nem debounce | Se há necessidade de saber transições, use monitoramento por estado |
| Muitos polígonos grandes, estáveis, posições em alta taxa | Cobertura por células com interior/fronteira em memória, replicada inteira em cada nó de consulta | Poucas cercas (dezenas): varredura simples com pré-filtro por caixa envolvente basta |
| Cercas organizadas por região (cidade, depois zonas) | Índice de dois níveis (região, depois zonas da região) | Sem hierarquia natural: cobertura por células |
| Precisão exigida próxima ao ruído de posição (poucos metros) | Refinar a fronteira da cobertura até esse erro e dispensar teste exato | Precisão mais frouxa: células maiores na fronteira + teste exato dos candidatos |
| Memória do índice cresce demais | Aumentar o erro tolerado, limitar células por cerca, ou voltar a árvore de caixas + teste exato | Memória sobra: refinar mais |
| Baixo consumo no aparelho importa, cercas são círculos grandes (≥ 100 a 150 m), poucas, latência de minutos é aceitável | Monitoramento pelo sistema operacional, confirmado no servidor | Polígonos, corredores, muitas cercas, latência de segundos ou auditoria: avaliar no servidor |
| Há mais cercas do que o limite do dispositivo | Janela de cercas ativas ao redor da posição, atualizada pelo servidor | Todas cabem: registrar todas e recadastrar após reinício |
| Quer reduzir alertas por passagem rápida | Evento de permanência com tempo mínimo (em vez de entrada) | Entrada imediata só quando o tempo de reação é crítico e falsos eventos são baratos |
| Exatidão informada da amostra confiável | Margem proporcional à exatidão com piso | Exatidão ausente ou duvidosa: margem fixa conservadora e debounce maior |
| Objeto some do rastreamento por tempo maior que o limite | Estado vira `DESCONHECIDO`; ao voltar, reavaliar e marcar como inferido | Tempo curto: manter o estado e seguir |
| Posição chega fora de ordem | Descartar a mais antiga que a última aplicada | Precisa de resultado exato por reprocessamento: manter registro de posições e recomputar a janela afetada |
| Cerca de atendimento ou restrição é editada com objetos dentro | Política explícita: **silenciosa** (reavaliar e fixar estado novo sem evento) ou **sintética** (emitir saída/entrada pela diferença das áreas) | Para cobrança ou segurança, preferir sintética com motivo registrado |
| Cerca é removida com objetos dentro | Fechar todos os pares dentro com saída sintética marcada "cerca removida" | Só se nenhum consumidor depende de saída: fechar sem evento, mas registrar |
| Cerca nova é criada | Estado inicial `DESCONHECIDO` e uma avaliação por objeto na posição mais recente conhecida | Se o negócio exige entrada para quem já está dentro: emitir entrada inicial |
| Cercas se sobrepõem em preço | Prioridade explícita, depois mais específica, depois identificador | Sem prioridade definida: cadastro deve rejeitar sobreposição |
| Corredor ao longo de rota | Distância à polilinha ≤ meia largura, com meia largura de saída maior que a de entrada | Corredor curto e em rota estática: converter em polígono simplificado e indexar como as demais |
| Cerca recebe objetos aos milhões | Estado em armazenamento local por partição de objeto, índice de cercas replicado | Poucos objetos: um único processo basta |

> Nota (posição minoritária): parte das fontes de plataforma recomenda delegar tudo ao monitoramento do sistema operacional por poupar bateria. O consenso de sistemas de rastreamento profissionais é avaliar no servidor e usar o dispositivo apenas como atalho de baixo consumo, porque os limites de quantidade, formato, atraso e persistência do dispositivo não suportam polígonos, corredores nem auditoria.

> Nota (posição minoritária): refinar a cobertura até eliminar o teste exato é defendido para posições de alta taxa porque o erro de posição é maior que a precisão do índice. Quem precisa de resultado exato sobre a geometria (limite legal, cobrança) mantém o teste exato dos candidatos.

## Checklist

**Ao planejar**
- [ ] Definido, por caso de uso, se é consulta pontual ou monitoramento por transição.
- [ ] Definidos tipos de cerca aceitos (círculo, polígono, corredor) e limites (vértices, área, quantidade por cliente).
- [ ] Definida a incerteza típica da posição e o raio ou largura mínima de cerca decorrente.
- [ ] Definidos margem de histerese (piso e fator sobre a exatidão), tempos mínimos de permanência e teto de exatidão aceita.
- [ ] Definido o estado inicial e a política de estado `DESCONHECIDO` (cerca nova, primeira posição, lacuna).
- [ ] Definido onde se avalia (dispositivo, servidor ou híbrido) e quem é a fonte de verdade.
- [ ] Definido o índice (cobertura por células, árvore de caixas, hierarquia) e sua precisão frente à margem de histerese.
- [ ] Definido o particionamento por objeto e onde mora o estado por par.
- [ ] Definida a política para edição e remoção de cerca com objetos dentro, por tipo de uso.
- [ ] Definida a regra de desempate de cercas sobrepostas e a validação no cadastro.
- [ ] Definido o orçamento de latência (p95, p99) por consulta e o volume de posições por segundo.
- [ ] Definida a retenção e o tratamento de privacidade das posições e dos eventos (ver [24](./24-privacidade-de-dados-de-localizacao.md)).

**Ao revisar**
- [ ] Nenhum evento sai de "ponto dentro agora" sem confirmação por margem e permanência.
- [ ] Entrada e saída usam critérios diferentes (histerese assimétrica).
- [ ] Amostras com exatidão acima do teto não geram transição.
- [ ] Posição atrasada ou duplicada não altera estado nem duplica evento.
- [ ] A troca de índice é atômica e o evento registra a versão da cerca.
- [ ] Edição e remoção de cerca produzem o comportamento definido para objetos dentro.
- [ ] Cerca pequena e objeto rápido foram testados com teste de segmento ou raio mínimo.
- [ ] Precisão do índice foi medida contra a margem de histerese.
- [ ] Cercas sobrepostas retornam o mesmo vencedor em qualquer ordem de leitura.
- [ ] Objeto que entra e para (enviando ou em silêncio) gera a entrada; objeto que some dentro e volta fora gera saída inferida; primeira posição e exatidão ausente não quebram.
- [ ] Reinício do dispositivo e do serviço reconstrói estado sem eventos espúrios.
- [ ] Carga testada com a taxa de posições e o número de cercas de pico.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pares de entrada e saída a cada poucos segundos com objeto parado | Histerese assimétrica, tempo mínimo de permanência e teto de exatidão |
| Raio de 20 ou 30 m em cerca avaliada com posição por rede | Aumentar a cerca para acima da incerteza ou melhorar a fonte de posição |
| Latência por posição cresce com o número de cercas | Pré-indexar (células ou árvore); hierarquia por região |
| Evento de saída chega antes da entrada correspondente | Ordenar por (sessão, sequência) do objeto, em série; descartar posição antiga |
| Dois alertas de entrada para a mesma passagem | Chave idempotente (objeto, cerca, sequência) |
| Objeto "preso dentro" de zona removida | Saída sintética ao remover ou editar; reavaliar objetos afetados |
| Cobrança divergente após edição de zona de preço | Gravar identificador e versão da zona na transação |
| Mesmo ponto devolve zonas diferentes entre execuções | Prioridade determinística e rejeição de sobreposição ambígua |
| Cercas do dispositivo somem após reinício ou atualização | Recadastrar a partir do servidor em evento de inicialização e falha de disponibilidade |
| Evento do dispositivo tratado como verdade | Servidor confirma com posição e versão; dispositivo só dá a dica |
| Índice reconstruído no lugar durante consultas | Construir ao lado e trocar o ponteiro atomicamente |
| Corredor testado como polígono com milhares de vértices por segmento | Teste de distância à polilinha ou simplificação controlada |
| Estado por objeto compartilhado entre trabalhadores com lock distribuído | Particionar por objeto e manter estado local à partição |
| Passagem rápida por cerca pequena nunca detectada | Teste de segmento entre amostras ou aumento do raio |
| Margem de histerese fixa em ambiente com exatidão muito variável | Margem proporcional à exatidão informada, com piso |

## Exemplo agnóstico

Esquemas e fluxo neutros. Cobertura em duas faixas de nível: ancestrais da célula do ponto são consultados em ordem do mais grosso ao mais fino.

```text
-- Esquema
cerca(id, versao, tipo, geometria, vigencia_ini, vigencia_fim, prioridade)
cobertura(celula_id, cerca_id, versao, interior BOOLEAN)   -- índice por celula_id
estado_par(objeto_id, cerca_id,              -- par ausente = FORA (depois da 1a avaliação do objeto)
           versao,            -- versão da cerca avaliada por último
           estado,            -- FORA | DENTRO | DESCONHECIDO
           antes, antes_ts,   -- estado conhecido antes da lacuna; nulo = nunca avaliado
           candidato, candidato_desde_ts,   -- transição em debounce, ou nulo
           desde_ts, seq)     -- início do estado atual; número da última transição
estado_objeto(objeto_id, ultima_chave, ultima_celula, ultimo_ts, ultima_posicao)   -- da última amostra útil

-- Parâmetros por cerca
margem_entrada = max(piso_e, k_e * exatidao)
margem_saida   = max(piso_s, k_s * exatidao)   -- margem_saida >= margem_entrada
margem_maxima  = maior margem possível com exatidao = teto_exatidao
tempo_dentro, tempo_fora, teto_exatidao
lacuna_max                                      -- maior que a batida de coração do objeto parado

-- Consulta pontual (sem estado)
funcao cercas_do_ponto(p, indice):
    c = celula_mais_fina(p)
    candidatos = {}
    para anc em ancestrais_incluindo(c):
        para (cerca_id, interior) em indice[anc]:
            se interior: acertos.add(cerca_id)          -- sem teste geométrico
            senão:       candidatos.add(cerca_id)
    para id em candidatos:
        se cobre(geometria(id), p): acertos.add(id)     -- borda conta como dentro
    retornar ordenar(acertos, por prioridade desc, especificidade desc, id)

-- Monitoramento: tudo de um objeto (amostra, temporizador, edição de cerca) passa pela mesma partição, em série
funcao processar(objeto, p, chave, ts, exatidao, indice):       -- chave = (sessao, seq); ts = medição corrigida (ver 19)
    s = ler(estado_objeto, objeto)                              -- nulo na primeira posição
    se s existe e chave <= s.ultima_chave: retornar             -- atrasada ou repetida: só trilha
    ex = exatidao se presente, senão EXATIDAO_PADRAO_DA_FONTE   -- conservadora
    se ex > teto_exatidao: retornar                             -- só trilha; não conta como amostra útil

    lacuna = s existe e (ts - s.ultimo_ts) > lacuna_max
    se lacuna:
        para par em pares_gravados(objeto):
            se par.estado != DESCONHECIDO:
                par.antes = par.estado; par.antes_ts = s.ultimo_ts; par.estado = DESCONHECIDO
            limpar_candidato(par)

    c = celula_mais_fina(p)
    -- Atalho: mesma célula, longe de toda borda e nada pendente => nenhum estado pode mudar
    se s existe e c == s.ultima_celula e nao lacuna
       e nao tem_fronteira_a_menos_de(c, margem_maxima)
       e nao existe_par_pendente(objeto):                       -- com candidato ou DESCONHECIDO
        gravar(estado_objeto, objeto, chave, c, ts, p); retornar

    para cerca em (cercas_perto(p, margem_maxima, indice) ∪ cercas_com_par_gravado(objeto)):
        d = distancia_assinada(p, cerca)                        -- positiva dentro
        se d <= -margem_saida: classe = FORA
        senão se d >= margem_entrada e margem_entrada <= raio_inscrito(cerca) / 3: classe = DENTRO
        senão: classe = INCONCLUSIVA                            -- zona morta, ou exatidão ruim para esta cerca (métrica)

        par = ler(estado_par, objeto, cerca)
        se par ausente:
            se classe == FORA: continuar
            par = novo(estado = DESCONHECIDO, antes = nulo) se s é nulo
                  novo(estado = DESCONHECIDO, antes = FORA, antes_ts = s.ultimo_ts) se lacuna
                  novo(estado = FORA) nos demais casos
        se classe == INCONCLUSIVA ou classe == par.estado:
            limpar_candidato(par)                               -- mantém o estado (histerese)
        senão se par.candidato != classe:
            par.candidato = classe; par.candidato_desde_ts = ts
            agendar(ao_vencer(objeto, cerca, ts), em = ts + tempo_para(classe, cerca) + tolerancia_atraso)
        senão se ts - par.candidato_desde_ts >= tempo_para(classe, cerca):
            confirmar(par, classe, ts)
        gravar(par)
    gravar(estado_objeto, objeto, chave, c, ts, p)              -- por último: queda no meio reprocessa com a mesma chave

funcao confirmar(par, alvo, ts):
    se par.estado != DESCONHECIDO:      emitir_transicao(alvo, inferido = falso, ts_transicao = par.candidato_desde_ts)
    senão se par.antes é nulo:          aplicar_politica_inicial(par, alvo)       -- evento só se a política exigir
    senão se alvo != par.antes:         emitir_transicao(alvo, inferido = verdadeiro,
                                            ts_transicao = entre par.antes_ts e par.candidato_desde_ts)
    -- lacuna que termina no mesmo estado: nenhum evento, continuidade marcada como não observada
    par.estado = alvo; par.desde_ts = par.candidato_desde_ts; par.antes = nulo; limpar_candidato(par)
    -- emitir_transicao: chave idempotente (objeto, cerca, par.seq + 1), versão da cerca, ts_confirmacao = ts

-- Temporizador: confirma mesmo que o objeto pare de enviar. Permanência usa o mesmo mecanismo.
funcao ao_vencer(objeto, cerca, desde):
    par = ler(estado_par, objeto, cerca); s = ler(estado_objeto, objeto)
    se par.candidato existe e par.candidato_desde_ts == desde e (agora - s.ultimo_ts) <= lacuna_max:
        confirmar(par, par.candidato, agora); gravar(par)       -- a última posição útil ainda vale

-- Edição de cerca: não emite nada aqui, só publica um comando por objeto
funcao publicar_versao(cerca_id, geometria_nova, politica):     -- remoção = geometria vazia
    v = proxima_versao(cerca_id)
    trocar_atomicamente(indice_atual, construir_ao_lado(indice_atual, cerca_id, v, geometria_nova))
    para objeto em objetos_afetados(cerca_id):                  -- com par gravado, ou perto da geometria nova
        publicar_na_particao(objeto, cerca_alterada(cerca_id, v, politica))      -- repetível

funcao ao_receber(objeto, cerca_alterada(cerca_id, v, politica)):
    par = ler ou criar(estado_par, objeto, cerca_id)            -- criado: DESCONHECIDO se v é a 1a versão, senão FORA
    se par.versao >= v: retornar                                -- comando repetido
    s = ler(estado_objeto, objeto)
    classe = classificar com margens, como em processar, se (agora - s.ultimo_ts) <= lacuna_max; senão INCONCLUSIVA
    se geometria_vazia(v): classe = FORA
    se classe != INCONCLUSIVA:
        se par.estado == DESCONHECIDO e par.antes é nulo: aplicar_politica_inicial(par, classe)
        senão se politica == SINTETICA e classe != estado conhecido (par.estado, ou par.antes se DESCONHECIDO):
            emitir_transicao(classe, motivo = "cerca editada")  -- mesma chave (objeto, cerca, par.seq + 1)
        par.estado = classe; par.antes = nulo
    senão se par.estado != DESCONHECIDO:
        par.antes = par.estado; par.antes_ts = s.ultimo_ts; par.estado = DESCONHECIDO    -- a próxima amostra útil decide
    par.versao = v; limpar_candidato(par); gravar(par)
```

Leitura do exemplo: o atalho "mesma célula" só é válido com as três condições. Célula mais longe de toda borda do que a maior margem é inteiramente interior ou exterior a toda cerca; e, se há candidato ou estado desconhecido, a amostra seguinte ainda precisa contar para o debounce. Em escala, a maior parte das posições de objetos parados ou em áreas amplas encerra no atalho.

## Referências

**Livros**
- Regina Obe e Leo Hsu, *PostGIS in Action* (capítulo sobre análise de proximidade, edição 3; sumário e abertura do capítulo) — https://livebook.manning.com/book/postgis-in-action-third-edition/chapter-9 — embasa: consulta por distância apoiada em índice espacial seguida de teste exato, e escolha entre tipo geométrico e geográfico para distâncias em unidade métrica (a página aberta mostrou só abertura e sumário do capítulo; o conteúdo da regra é confirmado pelas demais fontes abertas e, no livro, é citado por conhecimento consolidado, capítulo de proximidade) (não aberto: citado por conhecimento consolidado)

**Artigos/papers**
- Andreas Kipf, Harald Lang, Varun Pandey, Raul Alexandru Persa, Peter Boncz, Thomas Neumann e Alfons Kemper, *Approximate Geospatial Joins with Precision Guarantees* — https://db.in.tum.de/~kipf/papers/approx.pdf — embasa: cobertura por células com células interiores e de fronteira, super-cobertura de muitos polígonos, índice em árvore de prefixos em memória, refinamento da fronteira até precisão garantida (de poucos metros), custos de memória e vazões medidas (acima de 180 milhões de pontos por segundo em uma thread para poucos polígonos, em torno de 25 milhões para dezenas de milhares)

**Blogs**
- Uber Engineering, *Go-Geofence: Uber's Highest Query per Second Service* — https://www.uber.com/blog/go-geofence-highest-query-per-second-service — embasa: consulta de cercas em alta taxa, índice em dois níveis (cidade e zonas) que reduz N de dezenas de milhares para centenas, réplica completa dos dados em cada instância, atualização em segundo plano com troca atômica de segmentos, latência abaixo de 5 ms (p95) e 50 ms (p99) com cerca de 170 mil consultas por segundo

**Sites/guias de referência**
- Documentação para desenvolvedores Android, *Create and monitor geofences* — https://developer.android.com/develop/sensors-and-location/location/geofencing — embasa: avaliação no dispositivo (círculos, limite por aplicação, raio mínimo de 100 a 150 m, tipo permanência para reduzir alertas, gatilho inicial, latência de minutos, perda de registro em reinício e reinstalação, dependência de posição por rede)
- Documentação do projeto s2geometry.io, *Region covering examples* — http://s2geometry.io/devguide/examples/coverings — embasa: cobertura de regiões por células, limite de número de células como parâmetro de compromisso, desperdício de área com poucas células, fusão de células para reduzir contagem sem mudar a área
- Documentação da biblioteca geo-stream, *Dwell Thresholds* — https://jamesholcombe.github.io/geo-stream/docs/dwell — embasa: tempo mínimo dentro e fora como debounce por estado, estado por entidade, valores práticos para posição de 1 a 5 Hz, limitação de que a página não trata posição atrasada ou fora de ordem (essa regra é desta base, derivada de ordenação por instante de evento)
- Fórum de desenvolvedores de plataforma, *LocationManager generates invalid geofence events* — https://developer.apple.com/forums/thread/113529 — embasa: relato (não oficial) de saídas espúrias com exatidão informada menor que o raio, evidência de que a exatidão informada pode ser otimista (uma resposta citada cita raio mínimo em torno de 200 m, afirmação não verificada)
